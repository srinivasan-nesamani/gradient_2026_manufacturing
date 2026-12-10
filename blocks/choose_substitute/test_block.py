"""Behaviour tests for choose_substitute (code-only version, no model).

Fixtures use the real upstream names: clean.parts_catalogue (load_data),
clean.part_text_safe (screen_untrusted_text), clean.part_specs with text_flagged
(read_spec_text), clean.discontinuations (load_data), block 7's events as
$candidates.events and block 4's events as $where_used.events.
"""

from pathlib import Path
from typing import Any

import pytest
import yaml

from contract.block import make_context
from contract.store import Store

from .block import ChooseSubstitute, ChooseSubstituteInput, ChooseSubstituteOutput

ORIGINAL = "PRT00001"
TOP = "PRT00002"
SECOND = "PRT00003"
NEAR = "PRT00004"
SPEC = "Ball bearing, 10.00 x 30.00 x 9.00 mm, tolerance ±0.02 mm. Rating 1 kN."
SOURCE_TABLE = {
    "parts_catalogue.csv": ("clean.parts_catalogue", "part_id"),
    "discontinuations.csv": ("clean.discontinuations", "event_id"),
}


def make_store(
    flagged: set[str] | None = None, screened: dict[str, str] | None = None
) -> Store:
    """Four parts and one event, in the shapes the upstream blocks write."""
    ids = [ORIGINAL, TOP, SECOND, NEAR]
    flagged = flagged or set()
    store = Store()
    store.load_rows("raw.fx_parts", [{"part_id": p, "spec_text": SPEC} for p in ids])
    store.write_query("clean.parts_catalogue", "FROM raw.fx_parts")
    screened = screened or {}
    store.load_rows(
        "raw.fx_safe",
        [{"part_id": p, "safe_text": screened.get(p, SPEC)} for p in ids],
    )
    store.write_query("clean.part_text_safe", "FROM raw.fx_safe")
    store.load_rows(
        "raw.fx_specs", [{"part_id": p, "text_flagged": p in flagged} for p in ids]
    )
    store.write_query(
        "clean.part_specs",
        "SELECT part_id, CAST(text_flagged AS BOOLEAN) AS text_flagged FROM raw.fx_specs",
    )
    store.load_rows("raw.fx_events", [{"event_id": "EV01", "part_id": ORIGINAL}])
    store.write_query("clean.discontinuations", "FROM raw.fx_events")
    return store


def ranked(part_id: str, rank: int, cost: str, recert: bool = False) -> dict[str, Any]:
    return {
        "part_id": part_id,
        "unit_cost": cost,
        "needs_recert": recert,
        "lead_time_incl_recert": 10,
        "rank": rank,
    }


def candidates(*, passes: bool = True, recert: bool = False) -> dict[str, Any]:
    """One event exactly as match_hard_specs outputs it."""
    ranked_passes = (
        [ranked(TOP, 1, "1.50", recert), ranked(SECOND, 2, "2.00")] if passes else []
    )
    return {
        "event_id": "EV01",
        "ranked_passes": ranked_passes,
        "top_choice": ranked_passes[0] if ranked_passes else None,
        "rejected": [{"part_id": NEAR, "failed_spec": "rating"}],
        "unsure": ["PRT00009"],
    }


def where_used() -> dict[str, Any]:
    """One event exactly as trace_where_used outputs it."""
    return {
        "event_id": "EV01",
        "part_id": ORIGINAL,
        "from_date": "2027-08-27",
        "products": [{"product_id": "PRD001", "depth": 2, "affected": True}],
        "lines": [
            {"line_id": "L01", "plant_id": "PL1", "first_batch_no": 3, "batches": 9}
        ],
        "required_certifications": ["RoHS"],
        "batches": 9,
        "problems": [],
    }


def run(
    store: Store | None = None,
    settings: dict[str, Any] | None = None,
    **cand: bool,
) -> ChooseSubstituteOutput:
    inputs = ChooseSubstituteInput.model_validate(
        {"candidates": [candidates(**cand)], "events": [where_used()]}
    )
    ctx = make_context(store=store or make_store(), settings=settings)
    return ChooseSubstitute().run(inputs, ctx).output


def test_picks_block_7_top_choice_decided_by_code() -> None:
    """The pick is match_hard_specs' top choice, never re-ranked; status ok."""
    event = run().events[0]
    assert event.substitute == TOP
    assert event.needs_recert is False
    assert event.decided_by == "code"
    assert event.status == "ok"
    assert any("1 candidate(s) unsure" in r for r in event.reasons)


def test_needs_recert_is_carried_from_the_top_choice() -> None:
    event = run(recert=True).events[0]
    assert event.substitute == TOP and event.needs_recert is True


def test_no_passing_part_means_null_and_a_person_decides() -> None:
    """No qualifying part: substitute null, needs_recert false, needs_person;
    near-misses only as information in the reasons."""
    out = run(passes=False)
    event = out.events[0]
    assert event.substitute is None
    assert event.needs_recert is False
    assert event.status == "needs_person"
    assert any(
        r.startswith("Near-misses, information only") and NEAR in r
        for r in event.reasons
    )
    assert out.needs_person == 1


def test_rejected_is_block_7_near_misses_exactly() -> None:
    """rejected = block 7's exactly-one-failure parts, with failed_spec."""
    event = run().events[0]
    assert [r.model_dump() for r in event.rejected] == [
        {"part_id": NEAR, "failed_spec": "rating"}
    ]


def test_flagged_chosen_part_needs_a_human_check() -> None:
    """A chosen part whose text the screen flagged stays the pick but a person
    must check it."""
    event = run(store=make_store(flagged={TOP})).events[0]
    assert event.substitute == TOP
    assert event.status == "needs_person"
    assert any("needs human check" in r for r in event.reasons)


def test_flag_on_another_part_does_not_block_the_pick() -> None:
    event = run(store=make_store(flagged={SECOND})).events[0]
    assert event.status == "ok"


def test_every_evidence_id_exists_in_the_data() -> None:
    """Evidence cites the event row and the catalogue rows of the original, the
    substitute and every rejected part; every id is a real row."""
    store = make_store()
    event = run(store=store).events[0]
    for ev in event.evidence:
        table, key = SOURCE_TABLE[ev.source]
        rows = store.query(f"SELECT 1 FROM {table} WHERE {key} = ?", [ev.id])
        assert rows, f"{ev.source} {ev.id} does not exist"
    cited = {ev.id for ev in event.evidence}
    assert {"EV01", ORIGINAL, TOP, NEAR} <= cited


def test_quote_is_verbatim_spec_text_or_null() -> None:
    """Quote = the screened text when it is verbatim catalogue text; text the
    screen changed is not quoted."""
    store = make_store(screened={TOP: "Ball bearing, rewritten"})
    quotes = {ev.id: ev.quote for ev in run(store=store).events[0].evidence}
    assert quotes[ORIGINAL] == SPEC
    assert quotes[TOP] is None


def test_use_agent_on_still_decides_by_code_for_now() -> None:
    event = run(settings={"use_agent": True}).events[0]
    assert event.decided_by == "code" and event.substitute == TOP


def test_candidate_event_without_where_used_event_fails_loudly() -> None:
    inputs = ChooseSubstituteInput.model_validate(
        {"candidates": [candidates()], "events": []}
    )
    with pytest.raises(ValueError, match="EV01"):
        ChooseSubstitute().run(inputs, make_context(store=make_store()))


def test_usecase_wires_choose_then_approval_then_results() -> None:
    """usecase.yaml: choose reads block 7 and block 4 outputs, approval follows,
    and results.events comes from this step."""
    root = Path(__file__).resolve().parents[2]
    usecase = yaml.safe_load((root / "usecase" / "usecase.yaml").read_text())
    steps = usecase["steps"]
    ids = [s["id"] for s in steps]
    i = ids.index("choose")
    assert steps[i]["block"] == "choose_substitute"
    assert steps[i]["inputs"] == {
        "candidates": "$candidates.events",
        "events": "$where_used.events",
    }
    assert ids[i - 1] == "candidates"
    assert steps[i + 1]["id"] == "ok_to_switch" and steps[i + 1]["type"] == "approval"
    assert usecase["results"] == {"events": "$choose.events"}
