from __future__ import annotations

from datetime import date
from decimal import Decimal
from typing import Any

import pytest
from pydantic import ValidationError

from contract.block import make_context
from contract.store import Store

from .block import (
    TraceWhereUsed,
    TraceWhereUsedInput,
    TraceWhereUsedOutput,
    TraceWhereUsedSettings,
    trace_where_used,
)

Row = dict[str, Any]


def batch(line: str, no: int, day: str, product: str, qty: int = 10) -> Row:
    return {
        "date": day,
        "line_id": line,
        "product_id": product,
        "batch_no": no,
        "batch_qty": qty,
    }


def tiny() -> dict[str, list[Row]]:
    """PRT00001 is used by PRD001 (3 levels deep, L01 at PL1), PRD002 (L03 at PL2)
    and PRD003 (L02 at PL1, but only before the notice date). Notice: 2027-01-05."""
    return {
        "lines": [
            {"line_id": "L01", "plant_id": "PL1"},
            {"line_id": "L02", "plant_id": "PL1"},
            {"line_id": "L03", "plant_id": "PL2"},
        ],
        "products": [
            {"product_id": "PRD001", "required_certifications": "CE|UL"},
            {"product_id": "PRD002", "required_certifications": "RoHS"},
            {"product_id": "PRD003", "required_certifications": "ATEX|CE"},
            {"product_id": "PRD004", "required_certifications": ""},
        ],
        "part_use": [
            {"product_id": "PRD001", "part_id": "PRT00001", "use": "3", "depth": 3},
            {"product_id": "PRD002", "part_id": "PRT00001", "use": "0.5", "depth": 1},
            {"product_id": "PRD003", "part_id": "PRT00001", "use": "1", "depth": 2},
            {"product_id": "PRD004", "part_id": "PRT00002", "use": "2", "depth": 1},
        ],
        "schedule": [
            batch("L01", 1, "2027-01-04", "PRD001"),  # the day before notice
            batch("L01", 2, "2027-01-05", "PRD001"),  # on the notice date
            batch("L01", 3, "2027-01-06", "PRD001", qty=7),
            batch("L02", 1, "2027-01-04", "PRD003"),  # before notice only
            batch("L02", 2, "2027-01-06", "PRD004"),  # product without the part
            batch("L03", 1, "2027-01-04", "PRD002"),
            batch("L03", 2, "2027-01-07", "PRD002"),
        ],
        "discontinuations": [
            {"event_id": "EV01", "part_id": "PRT00001", "notice_date": "2027-01-05"}
        ],
    }


def store_with(t: dict[str, list[Row]]) -> Store:
    """clean.* and kpi.* typed the way load_data and explode_bom write them."""
    store = Store()
    for name, rows in t.items():
        store.load_rows(f"raw.{name}", rows)
    store.write_query("clean.lines", "SELECT line_id, plant_id FROM raw.lines")
    store.write_query(
        "clean.products",
        "SELECT product_id, list_filter(string_split(COALESCE("
        "required_certifications, ''), '|'), lambda s: s <> '') "
        "AS required_certifications FROM raw.products",
    )
    store.write_query(
        "clean.schedule",
        "SELECT CAST(date AS DATE) AS date, line_id, product_id, "
        "CAST(batch_no AS BIGINT) AS batch_no, CAST(batch_qty AS BIGINT) AS batch_qty "
        "FROM raw.schedule",
    )
    store.write_query(
        "clean.discontinuations",
        "SELECT event_id, part_id, CAST(notice_date AS DATE) AS notice_date "
        "FROM raw.discontinuations",
    )
    store.write_query(
        "kpi.part_use",
        "SELECT product_id, part_id, CAST(use AS DECIMAL(38,12)) AS use_per_unit, "
        "CAST(depth AS BIGINT) AS depth FROM raw.part_use",
    )
    store.write_query(
        "kpi.batch_part_need",
        "SELECT s.line_id, s.batch_no, s.date, s.product_id, u.part_id, "
        "CAST(s.batch_qty * u.use_per_unit AS DECIMAL(38,12)) AS base_need "
        "FROM clean.schedule s JOIN kpi.part_use u ON u.product_id = s.product_id",
    )
    return store


def run(store: Store, settings: dict[str, Any] | None = None) -> TraceWhereUsedOutput:
    ctx = make_context(store=store, settings=settings)
    return TraceWhereUsed().run(TraceWhereUsedInput(), ctx).output


def affected(store: Store) -> list[Row]:
    return store.query("SELECT * FROM kpi.affected_batches")


def test_only_batches_on_or_after_notice_date() -> None:
    store = store_with(tiny())
    out = run(store)

    rows = affected(store)
    # L01|1 is the day before notice; L02|1 too; L02|2 makes a product without it.
    assert [r["batch_id"] for r in rows] == ["L01|2", "L01|3", "L03|2"]
    assert out.affected_batch_rows == 3
    ev = out.events[0]
    assert [(x.line_id, x.plant_id, x.first_batch_no, x.batches) for x in ev.lines] == [
        ("L01", "PL1", 2, 2),
        ("L03", "PL2", 2, 1),
    ]
    assert ev.batches == 3 and ev.problems == [] and out.problem_count == 0


def test_multi_level_part_found_with_depth_and_base_need() -> None:
    store = store_with(tiny())
    out = run(store)

    products = {p.product_id: (p.depth, p.affected) for p in out.events[0].products}
    assert products == {
        "PRD001": (3, True),  # three BOM levels down
        "PRD002": (1, True),
        "PRD003": (2, False),  # contains the part, but no batch after notice
    }
    need = {r["batch_id"]: r["base_need"] for r in affected(store)}
    assert need["L01|3"] == Decimal("21")  # 7 x 3, unrounded
    assert need["L03|2"] == Decimal("5")  # 10 x 0.5


def test_certs_are_the_union_over_all_products_containing_the_part() -> None:
    store = store_with(tiny())
    out = run(store)
    # ATEX comes from PRD003, which has no batch after the notice date.
    assert out.events[0].required_certifications == ["ATEX", "CE", "RoHS", "UL"]


def test_more_than_one_line_per_plant_is_reported() -> None:
    t = tiny()
    t["schedule"].append(batch("L02", 3, "2027-01-08", "PRD003"))
    store = store_with(t)
    ctx = make_context(store=store)
    result = TraceWhereUsed().run(TraceWhereUsedInput(), ctx)

    problems = result.output.events[0].problems
    assert len(problems) == 1 and "PL1" in problems[0] and "L01, L02" in problems[0]
    assert result.output.problem_count == 1
    assert any(d.decision == "problem" for d in result.record.decisions)
    # The run continues: the extra line's batch is still written.
    assert "L02|3" in {r["batch_id"] for r in affected(store)}

    # A use case that allows two lines per plant gets no problem.
    assert run(store_with(t), {"max_lines_per_plant": 2}).problem_count == 0


def test_evidence_id_is_line_id_pipe_batch_no_and_exists() -> None:
    store = store_with(tiny())
    ctx = make_context(store=store)
    result = TraceWhereUsed().run(TraceWhereUsedInput(), ctx)

    scheduled = {
        f"{r['line_id']}|{r['batch_no']}"
        for r in store.query("SELECT line_id, batch_no FROM clean.schedule")
    }
    ids = {r["batch_id"] for r in affected(store)}
    assert ids <= scheduled
    assert all(i.count("|") == 1 for i in ids)
    decision = next(d for d in result.record.decisions if d.subject == "EV01")
    assert "L01|2" in decision.reason and "L03|2" in decision.reason


def test_part_in_no_bom_is_a_problem_with_no_rows() -> None:
    t = tiny()
    t["discontinuations"] = [
        {"event_id": "EV02", "part_id": "PRT00009", "notice_date": "2027-01-05"}
    ]
    store = store_with(t)
    out = run(store)
    assert affected(store) == []
    assert out.events[0].products == [] and out.events[0].lines == []
    assert "no product's bill of materials" in out.events[0].problems[0]


def test_plain_function_traces_from_any_date() -> None:
    store = store_with(tiny())
    found = trace_where_used(store, "PRT00001", date(2027, 1, 6), max_lines_per_plant=1)
    assert [(x.line_id, x.first_batch_no) for x in found.lines] == [
        ("L01", 3),
        ("L03", 2),
    ]
    late = trace_where_used(store, "PRT00001", date(2027, 2, 1), max_lines_per_plant=1)
    assert late.lines == [] and "no batch uses PRT00001" in late.problems[0]


def test_missing_kpi_table_stops_with_a_clear_error() -> None:
    store = Store()
    with pytest.raises(ValueError, match="explode_bom"):
        run(store)


def test_settings_reject_zero_lines_per_plant() -> None:
    assert TraceWhereUsedSettings().max_lines_per_plant == 1
    with pytest.raises(ValidationError):
        TraceWhereUsedSettings(max_lines_per_plant=0)
