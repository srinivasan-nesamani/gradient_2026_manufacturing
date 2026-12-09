from __future__ import annotations

from decimal import Decimal
from typing import Any

import pytest
from pydantic import ValidationError

from contract.block import make_context
from contract.store import Store

from .block import ExplodeBom, ExplodeBomInput, ExplodeBomOutput, ExplodeBomSettings

Row = dict[str, Any]


def bom_row(parent: str, child: str, qty: str) -> Row:
    return {"parent_id": parent, "child_id": child, "qty_per": qty}


def multi_level_bom() -> list[Row]:
    """PRD001 reaches PRT00001 by three paths at depths 1, 2 and 3:
    direct x1; ASM0001 (x2) x 0.25; ASM0002 (x3) -> ASM0001 (x2) x 0.25.
    Use = 1 + 0.5 + 1.5 = 3.00. PRT00002 sits only under ASM0002 (x3 x 0.33)."""
    return [
        bom_row("PRD001", "PRT00001", "1"),
        bom_row("PRD001", "ASM0001", "2"),
        bom_row("PRD001", "ASM0002", "3"),
        bom_row("ASM0001", "PRT00001", "0.25"),
        bom_row("ASM0002", "ASM0001", "2"),
        bom_row("ASM0002", "PRT00002", "0.33"),
        bom_row("PRD002", "ASM0001", "4"),
    ]


def store_with(
    bom: list[Row],
    products: list[str] | None = None,
    schedule: list[Row] | None = None,
) -> Store:
    """clean.* tables typed the way load_data writes them (qty_per DECIMAL(10,2))."""
    store = Store()
    products = products if products is not None else ["PRD001", "PRD002", "PRD003"]
    schedule = schedule if schedule is not None else []
    store.load_rows("raw.products", [{"product_id": p} for p in products])
    store.load_rows("raw.bom", bom)
    store.write_query("clean.products", "SELECT product_id FROM raw.products")
    store.write_query(
        "clean.bom",
        "SELECT parent_id, child_id, CAST(qty_per AS DECIMAL(10,2)) AS qty_per "
        "FROM raw.bom",
    )
    if schedule:
        store.load_rows("raw.schedule", schedule)
        sql = (
            "SELECT CAST(date AS DATE) AS date, line_id, product_id, "
            "CAST(batch_no AS BIGINT) AS batch_no, "
            "CAST(batch_qty AS BIGINT) AS batch_qty FROM raw.schedule"
        )
    else:
        sql = (
            "SELECT DATE '2027-01-04' AS date, 'L01' AS line_id, 'PRD001' AS "
            "product_id, 1::BIGINT AS batch_no, 1::BIGINT AS batch_qty WHERE false"
        )
    store.write_query("clean.schedule", sql)
    return store


def batch(line: str, no: int, product: str, qty: int, day: str = "2027-01-04") -> Row:
    return {
        "date": day,
        "line_id": line,
        "product_id": product,
        "batch_no": no,
        "batch_qty": qty,
    }


def run(store: Store, settings: dict[str, Any] | None = None) -> ExplodeBomOutput:
    ctx = make_context(store=store, settings=settings)
    return ExplodeBom().run(ExplodeBomInput(), ctx).output


def uses(store: Store) -> dict[tuple[str, str], tuple[Decimal, int]]:
    rows = store.query("SELECT * FROM kpi.part_use")
    return {
        (r["product_id"], r["part_id"]): (r["use_per_unit"], r["depth"]) for r in rows
    }


def test_use_per_unit_sums_every_bom_path_exactly() -> None:
    store = store_with(multi_level_bom())
    out = run(store)

    found = uses(store)
    # 1 + 2 x 0.25 + 3 x 2 x 0.25, exact; depth is the deepest path (3).
    assert found[("PRD001", "PRT00001")] == (Decimal("3"), 3)
    assert found[("PRD001", "PRT00002")] == (Decimal("0.99"), 2)
    assert found[("PRD002", "PRT00001")] == (Decimal("1"), 2)
    # Assemblies are not purchased parts and never appear.
    assert not any(part.startswith("ASM") for _, part in found)
    assert out.part_use_rows == 3 and out.products == 2 and out.parts == 2
    assert out.deepest == 3 and out.multi_path_pairs == 1


def test_base_need_per_batch_is_left_unrounded() -> None:
    sched = [
        batch("L01", 1, "PRD001", 7),
        batch("L01", 2, "PRD002", 3, "2027-01-05"),
        batch("L02", 1, "PRD001", 1),
    ]
    store = store_with(multi_level_bom(), schedule=sched)
    out = run(store)

    rows = store.query("SELECT * FROM kpi.batch_part_need")
    need = {(r["line_id"], r["batch_no"], r["part_id"]): r["base_need"] for r in rows}
    assert need[("L01", 1, "PRT00002")] == Decimal("6.93")  # 7 x 0.99, not 7
    assert need[("L02", 1, "PRT00002")] == Decimal("0.99")  # not rounded up to 1
    assert need[("L01", 1, "PRT00001")] == Decimal("21")
    assert need[("L01", 2, "PRT00001")] == Decimal("3")
    assert out.batch_need_rows == len(rows) == 5
    day = {(r["line_id"], r["batch_no"]): str(r["date"]) for r in rows}
    assert day[("L01", 2)] == "2027-01-05"
    assert set(rows[0]) == {
        "line_id",
        "batch_no",
        "date",
        "product_id",
        "part_id",
        "base_need",
    }


def test_deep_small_quantities_stay_exact() -> None:
    # 0.01 x 0.01 x 0.01 x 0.01 = 0.00000001: floats or a short DECIMAL would lose it.
    bom = [
        bom_row("PRD001", "ASM0001", "0.01"),
        bom_row("ASM0001", "ASM0002", "0.01"),
        bom_row("ASM0002", "ASM0003", "0.01"),
        bom_row("ASM0003", "PRT00009", "0.01"),
    ]
    store = store_with(
        bom, products=["PRD001"], schedule=[batch("L01", 1, "PRD001", 3)]
    )
    run(store)
    assert uses(store)[("PRD001", "PRT00009")] == (Decimal("0.00000001"), 4)
    need = store.query("SELECT base_need FROM kpi.batch_part_need")[0]["base_need"]
    assert need == Decimal("0.00000003")


def chain(levels: int) -> list[Row]:
    """PRD001 -> ASM0001 -> ... -> PRT00001, the part `levels` below the product."""
    nodes = ["PRD001"] + [f"ASM{i:04d}" for i in range(1, levels)] + ["PRT00001"]
    return [bom_row(a, b, "2") for a, b in zip(nodes, nodes[1:], strict=False)]


def test_bom_exactly_max_depth_deep_passes() -> None:
    store = store_with(chain(3), products=["PRD001"])
    out = run(store, {"max_depth": 3})
    assert uses(store)[("PRD001", "PRT00001")] == (Decimal("8"), 3)
    assert out.deepest == 3


def test_bom_deeper_than_max_depth_stops() -> None:
    store = store_with(chain(4), products=["PRD001"])
    with pytest.raises(ValueError, match="max_depth=3"):
        run(store, {"max_depth": 3})


def test_cycle_stops_instead_of_looping() -> None:
    bom = [
        bom_row("PRD001", "ASM0001", "1"),
        bom_row("ASM0001", "ASM0002", "1"),
        bom_row("ASM0002", "ASM0001", "1"),
    ]
    store = store_with(bom, products=["PRD001"])
    with pytest.raises(ValueError, match="cycle"):
        run(store)


def test_product_without_bom_is_reported_and_needs_nothing() -> None:
    sched = [batch("L01", 1, "PRD003", 10), batch("L01", 2, "PRD002", 1)]
    store = store_with(multi_level_bom(), schedule=sched)
    ctx = make_context(store=store)
    result = ExplodeBom().run(ExplodeBomInput(), ctx)

    assert result.output.products_without_parts == ["PRD003"]
    rows = store.query("SELECT DISTINCT product_id FROM kpi.batch_part_need")
    assert [r["product_id"] for r in rows] == ["PRD002"]
    assert any(d.subject == "PRD003" for d in result.record.decisions)
    assert {w.target for w in result.record.writes} == {
        "kpi.part_use",
        "kpi.batch_part_need",
    }


def test_float_qty_per_is_refused() -> None:
    store = store_with(multi_level_bom())
    store.write_query(
        "clean.bom",
        "SELECT parent_id, child_id, CAST(qty_per AS DOUBLE) AS qty_per FROM raw.bom",
    )
    with pytest.raises(ValueError, match="not an exact DECIMAL"):
        run(store)


def test_missing_table_stops_with_a_clear_error() -> None:
    store = Store()
    with pytest.raises(ValueError, match="clean.products"):
        run(store)


def test_settings_reject_a_zero_depth() -> None:
    assert ExplodeBomSettings().max_depth == 6
    with pytest.raises(ValidationError):
        ExplodeBomSettings(max_depth=0)
