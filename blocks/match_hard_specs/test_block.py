"""Behaviour tests for match_hard_specs.

The fixtures use the real upstream shapes: clean.parts_catalogue as load_data
writes it, clean.part_specs as read_spec_text writes it, and an event exactly as
trace_where_used outputs it (passed in the use case as $where_used.events).
"""

from decimal import Decimal
from typing import Any, Literal

import pytest
from pydantic import ValidationError

from blocks.match_hard_specs.block import (
    EventMatch,
    MatchHardSpecs,
    MatchHardSpecsInput,
)
from contract.block import make_context
from contract.store import Store

ORIGINAL = "PRT00001"
FIRST = "PRT00002"
SECOND = "PRT00003"
THIRD = "PRT00004"


def part(
    part_id: str,
    *,
    family: str = "ball_bearing",
    status: str = "active",
    cost: str = "2.00",
    lead: int = 10,
) -> dict[str, str | int]:
    return {
        "part_id": part_id,
        "part_family": family,
        "supplier_id": "SUP001",
        "lead_time_days": lead,
        "unit_cost": cost,
        "status": status,
        "spec_text": "not read by this block",
    }


def spec(
    part_id: str,
    *,
    bore: str = "10.00",
    tolerance: str = "0.02",
    value: str = "1",
    unit: str = "kN",
    certs: str = "RoHS",
    read_by: Literal["rules", "failed"] = "rules",
) -> dict[str, str | float]:
    return {
        "part_id": part_id,
        "part_family": "ball_bearing",
        "layout": "S1",
        "bore": bore,
        "tolerance": tolerance,
        "rating_value": value,
        "rating_unit": unit,
        "rating_kind": "load",
        "material": "chrome steel",
        "certs": certs,
        "read_by": read_by,
        "confidence": 1.0,
    }


def where_used_event(required: list[str]) -> dict[str, Any]:
    """One event exactly as trace_where_used outputs it (all its fields)."""
    return {
        "event_id": "EV01",
        "part_id": ORIGINAL,
        "from_date": "2027-08-27",
        "products": [{"product_id": "PRD001", "depth": 2, "affected": True}],
        "lines": [
            {"line_id": "L01", "plant_id": "PL1", "first_batch_no": 3, "batches": 9}
        ],
        "required_certifications": required,
        "batches": 9,
        "problems": [],
    }


def run(
    parts: list[dict[str, str | int]],
    specs: list[dict[str, str | float]],
    *,
    orig_spec: dict[str, str | float] | None = None,
) -> tuple[EventMatch, Store]:
    store = Store()
    store.meta = {"params": {"recert_days": 30}}
    store.load_rows(
        "raw.fixture_parts", [part(ORIGINAL, status="discontinued"), *parts]
    )
    store.load_rows("raw.fixture_specs", [orig_spec or spec(ORIGINAL), *specs])
    store.write_query(
        "clean.parts_catalogue",
        "SELECT * REPLACE (unit_cost::DECIMAL(12,2) AS unit_cost, "
        "lead_time_days::BIGINT AS lead_time_days) FROM raw.fixture_parts",
    )
    # The columns read_spec_text writes (it uses DECIMAL(10,2) and DECIMAL(18,3);
    # wider types here let the boundary tests use finer values).
    store.write_query(
        "clean.part_specs",
        """SELECT part_id, part_family, layout,
            MAP {'bore': bore::DECIMAL(18,8), 'outer diameter': 20, 'width': 5}
                AS dimensions,
            tolerance::DECIMAL(18,8) AS tolerance,
            rating_value::DECIMAL(18,12) AS rating_value, rating_unit, rating_kind,
            material, string_split(certs, '|') AS certs, read_by,
            confidence::DOUBLE AS confidence, []::VARCHAR[] AS missing_fields,
            NULL::VARCHAR AS failure_reason, false AS text_flagged
            FROM raw.fixture_specs""",
    )
    inputs = MatchHardSpecsInput.model_validate(
        {"events": [where_used_event(["RoHS"])]}
    )
    result = MatchHardSpecs().run(inputs, make_context(store=store, dry_run=True))
    return result.output.events[0], store


def test_boundary_passes() -> None:
    result, store = run(
        [part(FIRST), part(SECOND)],
        [spec(FIRST, bore="10.02", tolerance="0.01"), spec(SECOND, bore="10.02000001")],
    )
    assert result.top_choice is not None and result.top_choice.part_id == FIRST
    assert [(x.part_id, x.failed_spec) for x in result.rejected] == [
        (SECOND, "dimension")
    ]
    assert store.query(
        "SELECT family, dimension, rating, material, certs, rank, verdict "
        "FROM clean.candidates ORDER BY part_id"
    ) == [
        dict(
            family=True,
            dimension=True,
            rating=True,
            material=True,
            certs=True,
            rank=1,
            verdict="pass",
        ),
        dict(
            family=True,
            dimension=False,
            rating=True,
            material=True,
            certs=True,
            rank=None,
            verdict="rejected",
        ),
    ]


def test_newtons_and_kilonewtons() -> None:
    for original_unit, original_value, unit, value in (
        ("kN", "1", "N", "999.9996"),
        ("N", "1000", "kN", "0.9999999996"),
    ):
        result, _ = run(
            [part(FIRST)],
            [spec(FIRST, value=value, unit=unit)],
            orig_spec=spec(ORIGINAL, value=original_value, unit=original_unit),
        )
        assert result.top_choice is not None and result.top_choice.part_id == FIRST


def test_amperes_cannot_satisfy_kilonewton_rating() -> None:
    result, _ = run([part(FIRST)], [spec(FIRST, value="10000", unit="A")])
    assert result.top_choice is None
    assert [(x.part_id, x.failed_spec) for x in result.rejected] == [(FIRST, "rating")]


def test_cheaper_recert_beats_exact() -> None:
    result, store = run(
        [part(FIRST, cost="1.99"), part(SECOND, cost="2.00")],
        [spec(FIRST, certs="CE"), spec(SECOND)],
    )
    assert [
        (x.part_id, x.needs_recert, x.lead_time_incl_recert, x.rank)
        for x in result.ranked_passes
    ] == [
        (FIRST, True, 40, 1),
        (SECOND, False, 10, 2),
    ]
    assert result.top_choice == result.ranked_passes[0]
    assert result.top_choice.unit_cost == Decimal("1.99")
    assert result.rejected == []
    assert store.query(
        "SELECT certs, verdict FROM clean.candidates ORDER BY part_id"
    ) == [
        {"certs": False, "verdict": "pass"},
        {"certs": True, "verdict": "pass"},
    ]


def test_sibling_near_miss() -> None:
    result, store = run(
        [
            part(FIRST, family="roller_bearing"),
            part(SECOND, family="roller_bearing"),
            part(THIRD, family="relay"),
        ],
        [spec(FIRST, certs="CE"), spec(SECOND, bore="11"), spec(THIRD)],
    )
    assert result.top_choice is None
    assert [(x.part_id, x.failed_spec) for x in result.rejected] == [(FIRST, "family")]
    assert store.query(
        "SELECT part_id, verdict FROM clean.candidates ORDER BY part_id"
    ) == [
        {"part_id": FIRST, "verdict": "rejected"},
        {"part_id": SECOND, "verdict": "fail"},
    ]


def test_discontinued_look_alike_is_excluded() -> None:
    result, store = run(
        [part(FIRST, status="discontinued", cost="1.00")],
        [spec(FIRST)],
    )
    assert result.top_choice is None
    assert store.query("SELECT * FROM clean.candidates") == []


def test_cost_tie_uses_adjusted_lead_then_part_id() -> None:
    result, _ = run(
        [part(THIRD, lead=15), part(SECOND, lead=15), part(FIRST, lead=5)],
        [spec(FIRST, certs="CE"), spec(SECOND), spec(THIRD)],
    )
    assert [x.part_id for x in result.ranked_passes] == [SECOND, THIRD, FIRST]


def test_failed_readings_are_unsure() -> None:
    for original_failed in (False, True):
        result, store = run(
            [part(FIRST)],
            [spec(FIRST, read_by="rules" if original_failed else "failed")],
            orig_spec=spec(ORIGINAL, read_by="failed" if original_failed else "rules"),
        )
        assert result.unsure == [FIRST]
        assert result.top_choice is None and result.rejected == []
        assert store.query("SELECT rating, rank, verdict FROM clean.candidates") == [
            {"rating": None, "rank": None, "verdict": "unsure"},
        ]


def test_event_must_have_trace_where_used_fields() -> None:
    """The input is trace_where_used's event shape: the old short form with
    required_certs is refused, and unknown extra fields are refused too."""
    good = where_used_event(["RoHS"])
    assert MatchHardSpecsInput.model_validate({"events": [good]})
    old = {"event_id": "EV01", "part_id": ORIGINAL, "required_certs": ["RoHS"]}
    with pytest.raises(ValidationError):
        MatchHardSpecsInput.model_validate({"events": [old]})
    with pytest.raises(ValidationError):
        MatchHardSpecsInput.model_validate({"events": [{**good, "surprise": 1}]})
