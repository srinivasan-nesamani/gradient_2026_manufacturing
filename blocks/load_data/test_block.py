from __future__ import annotations

from decimal import Decimal
from typing import Any

import pytest
from pydantic import ValidationError

from contract.block import make_context
from contract.store import Store

from .block import (
    LoadData,
    LoadDataInput,
    LoadDataOutput,
    LoadDataSettings,
)


def tiny_tables() -> dict[str, list[dict[str, Any]]]:
    """A small, valid Statement 4 data set: 1 plant, 1 line, 2 products."""
    return {
        "plants": [{"plant_id": "PL1"}],
        "lines": [
            {"line_id": "L01", "plant_id": "PL1", "batch_hours": 8, "setup_minutes": 30}
        ],
        "products": [
            {
                "product_id": "PRD001",
                "line_id": "L01",
                "required_certifications": "CE|RoHS",
            },
            {"product_id": "PRD002", "line_id": "L01", "required_certifications": None},
        ],  # fmt: skip
        "bom": [
            {"parent_id": "PRD001", "child_id": "ASM0001", "qty_per": 2.0},
            {"parent_id": "ASM0001", "child_id": "PRT00001", "qty_per": 0.25},
        ],
        "parts_catalogue": [
            {
                "part_id": f"PRT0000{i}",
                "part_family": "o_ring",
                "supplier_id": "SUP001",
                "lead_time_days": 10,
                "unit_cost": 1.1,
                "status": "discontinued" if i == 1 else "active",
                "spec_text": "NBR o-ring; ID 10.00 x CS 2.00 mm (+/-0.10 mm)",
            }
            for i in (1, 2)
        ],
        "stock": [
            {
                "part_id": "PRT00001",
                "plant_id": "PL1",
                "on_hand": 100,
                "on_order": 20,
                "quality_hold_qty": 30,
                "safety_stock": 10,
            }
        ],
        "schedule": [
            {
                "date": "2027-01-04",
                "line_id": "L01",
                "product_id": "PRD001",
                "batch_no": 1,
                "batch_qty": 50,
            }
        ],
        "discontinuations": [
            {
                "event_id": "EV01",
                "part_id": "PRT00001",
                "notice_date": "2027-01-05",
                "last_delivery_date": "2027-01-10",
            }
        ],
        "scenarios": [
            {
                "scenario_id": s,
                "date": "2027-01-04",
                "line_id": "L01",
                "use_multiplier": 1.0 if s == 0 else 1.15,
                "defect_rate": 0.0 if s == 0 else 0.07,
            }
            for s in (0, 1)
        ],
        "scenario_delays": [
            {"scenario_id": s, "event_id": "EV01", "supplier_delay_days": 0}
            for s in (0, 1)
        ],
    }


def store_with(tables: dict[str, list[dict[str, Any]]]) -> Store:
    store = Store()
    for name, rows in tables.items():
        store.load_rows(f"raw.{name}", rows)
    return store


def run(store: Store, settings: dict[str, Any] | None = None) -> LoadDataOutput:
    ctx = make_context(store=store, settings=settings)
    return LoadData().run(LoadDataInput(), ctx).output


def test_loads_every_table_typed_and_exact() -> None:
    store = store_with(tiny_tables())
    ctx = make_context(store=store)
    result = LoadData().run(LoadDataInput(), ctx)
    out = result.output

    assert out.issue_count == 0 and out.issues == []
    assert {t.table for t in out.tables} == {f"clean.{name}" for name in tiny_tables()}
    assert all(t.raw_rows == t.clean_rows for t in out.tables)

    # Floats in raw become exact decimals: 0.07 stays 0.0700, never 0.07000000000000001.
    rows = store.query("SELECT * FROM clean.scenarios ORDER BY scenario_id")
    assert rows[1]["defect_rate"] == Decimal("0.0700")
    assert rows[1]["use_multiplier"] == Decimal("1.150")
    bom = store.query("SELECT qty_per FROM clean.bom ORDER BY qty_per")
    assert [r["qty_per"] for r in bom] == [Decimal("0.25"), Decimal("2.00")]
    cost = store.query("SELECT unit_cost FROM clean.parts_catalogue LIMIT 1")
    assert cost[0]["unit_cost"] == Decimal("1.10")

    # Derived column: usable stock = on_hand - quality_hold_qty.
    stock = store.query("SELECT usable_qty FROM clean.stock")
    assert stock[0]["usable_qty"] == 70

    # Dates are dates; the record shows the writes.
    sched = store.query("SELECT date FROM clean.schedule")
    assert str(sched[0]["date"]) == "2027-01-04"
    assert {w.target for w in result.record.writes} >= {"clean.stock", "clean.bom"}


def test_certifications_become_lists_and_empty_means_none() -> None:
    store = store_with(tiny_tables())
    run(store)
    rows = store.query(
        "SELECT product_id, required_certifications AS certs FROM clean.products "
        "ORDER BY product_id"
    )
    assert rows[0]["certs"] == ["CE", "RoHS"]
    assert rows[1]["certs"] == []


def test_quality_hold_equal_to_on_hand_passes_above_is_dropped() -> None:
    tables = tiny_tables()
    tables["plants"].append({"plant_id": "PL2"})
    tables["stock"][0]["quality_hold_qty"] = 100  # == on_hand: allowed
    tables["stock"].append(
        {
            "part_id": "PRT00001",
            "plant_id": "PL2",
            "on_hand": 5,
            "on_order": 0,
            "quality_hold_qty": 6,  # more than on hand
            "safety_stock": 0,
        }
    )
    store = store_with(tables)
    out = run(store)

    stock = store.query("SELECT plant_id, usable_qty FROM clean.stock")
    assert stock == [{"plant_id": "PL1", "usable_qty": 0}]
    assert out.issue_count == 1
    assert out.issues[0].table == "stock"
    assert out.issues[0].row_id == "PRT00001|PL2"
    assert "quality_hold_qty <= on_hand" in out.issues[0].problem


def test_duplicate_key_and_missing_reference_are_dropped() -> None:
    tables = tiny_tables()
    tables["schedule"].append(dict(tables["schedule"][0]))  # same line_id|batch_no
    tables["scenario_delays"].append(
        {"scenario_id": 0, "event_id": "EV99", "supplier_delay_days": 0}
    )
    store = store_with(tables)
    out = run(store)

    problems = {(i.table, i.row_id): i.problem for i in out.issues}
    assert problems[("schedule", "L01|1")] == "duplicate key"
    assert (
        "no such discontinuations.event_id" in problems[("scenario_delays", "0|EV99")]
    )
    assert store.query("SELECT count(*) AS n FROM clean.schedule")[0]["n"] == 0
    assert out.issue_count == 3  # both schedule copies + the orphan delay


def test_a_dropped_parent_drops_its_children() -> None:
    tables = tiny_tables()
    tables["lines"][0]["batch_hours"] = 0  # breaks the rule batch_hours > 0
    store = store_with(tables)
    out = run(store)
    dropped = {t.table: t.dropped_rows for t in out.tables}
    # The line goes, so do the products, schedule and scenarios on it.
    assert dropped["clean.lines"] == 1
    assert dropped["clean.products"] == 2
    assert dropped["clean.schedule"] == 1
    assert dropped["clean.scenarios"] == 2


def test_bad_values_and_silent_rounding_are_caught() -> None:
    tables = tiny_tables()
    tables["schedule"] = [
        {**tables["schedule"][0], "batch_qty": "50"},
        {**tables["schedule"][0], "batch_no": "2", "batch_qty": "lots"},
        {**tables["schedule"][0], "batch_no": "3", "batch_qty": "3.5"},
        {**tables["schedule"][0], "batch_no": "4", "date": "4 Jan 2027"},
    ]
    tables["schedule"][0]["batch_no"] = "1"
    store = store_with(tables)
    out = run(store)

    problems = {i.row_id: i.problem for i in out.issues if i.table == "schedule"}
    assert problems["L01|2"] == "batch_qty: not a int"
    assert problems["L01|3"] == "batch_qty: more decimals than int"
    assert problems["L01|4"] == "date: not a date"
    rows = store.query("SELECT batch_no, batch_qty FROM clean.schedule")
    assert rows == [{"batch_no": 1, "batch_qty": 50}]


def test_on_issue_fail_stops_the_run() -> None:
    tables = tiny_tables()
    tables["bom"][0]["qty_per"] = -1.0
    with pytest.raises(ValueError, match="raw.bom: 1 bad rows"):
        run(store_with(tables), {"on_issue": "fail"})


def test_missing_table_or_column_fails_with_its_name() -> None:
    tables = tiny_tables()
    del tables["scenario_delays"]
    with pytest.raises(ValueError, match=r"missing table raw\.scenario_delays"):
        run(store_with(tables))

    tables = tiny_tables()
    for row in tables["stock"]:
        del row["safety_stock"]
    with pytest.raises(ValueError, match=r"missing columns \['safety_stock'\]"):
        run(store_with(tables))


def test_issue_list_is_capped_but_every_issue_is_counted() -> None:
    tables = tiny_tables()
    tables["scenario_delays"] = [
        {"scenario_id": s, "event_id": "EV99", "supplier_delay_days": 0}
        for s in range(5)
    ]
    out = run(store_with(tables), {"max_issues_listed": 2})
    assert out.issue_count == 5
    assert len(out.issues) == 2


def test_settings_reject_an_inconsistent_layout() -> None:
    with pytest.raises(ValidationError, match="list 'plants' before 'lines'"):
        LoadDataSettings(
            tables={"lines": {"line_id": "text", "plant_id": "text"},
                    "plants": {"plant_id": "text"}},
            keys={}, references=["lines.plant_id -> plants.plant_id"],
            row_rules={}, derived_columns={},
        )  # fmt: skip
    with pytest.raises(ValidationError, match="is not text, int, date"):
        LoadDataSettings(tables={"t": {"x": "float"}}, keys={})
    with pytest.raises(ValidationError, match="not allowed"):
        LoadDataSettings(
            tables={"t": {"x": "int"}}, keys={}, references=[],
            row_rules={"t": ["x > 0; DROP TABLE clean.t"]}, derived_columns={},
        )  # fmt: skip


def test_any_layout_can_be_loaded() -> None:
    """Reuse: a different use case loads its own tables with settings only."""
    store = Store()
    store.load_rows(
        "raw.orders",
        [
            {"order_id": "O-2", "amount": 10.5, "tags": "rush|gift"},
            {"order_id": "O-1", "amount": 3.25, "tags": ""},
        ],
    )
    out = run(
        store,
        {
            "tables": {"orders": {"order_id": "text", "amount": "decimal(10,2)",
                                  "tags": "list"}},
            "keys": {"orders": ["order_id"]},
            "references": [],
            "row_rules": {"orders": ["amount > 0"]},
            "derived_columns": {"orders": {"amount_x2": "amount * 2"}},
        },
    )  # fmt: skip
    assert out.issue_count == 0
    rows = store.query("SELECT * FROM clean.orders")
    assert [r["order_id"] for r in rows] == ["O-1", "O-2"]  # written in key order
    assert rows[0]["tags"] == [] and rows[1]["tags"] == ["rush", "gift"]
    assert rows[1]["amount_x2"] == Decimal("21.00")
