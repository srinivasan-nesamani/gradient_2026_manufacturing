"""Behaviour tests for plan_switchover (block 9), on small hand-made tables.

The world: as_of 2027-01-04 (day 0). Plant PL1 has lines L01 and L02 (8 h
batches). Each line runs one batch a day, days 0-9 (batch_no 1-10), of a product
using the old part PRT00001 once per unit, 10 units a batch: 10 parts a batch.
Event EV01 discontinues PRT00001 (notice day 0); the substitute PRT00002 has a
lead time of 3 days, so it is expected on day 3: the earliest switch is batch 4.
With 75 usable parts and only L01 affected, batches 1-7 use 70; batch 8 would
need 10 with 5 left, so the plan is batch 8 (no stoppage, 5 parts scrapped).

Tables use the real upstream names: clean.* (load_data), kpi.part_use
(explode_bom), meta.json (as_of_date, params.recert_days), block 8's events
($choose.events) and block 4's events ($where_used.events).
"""

from datetime import date, timedelta
from decimal import ROUND_HALF_EVEN, ROUND_HALF_UP, Decimal
from pathlib import Path
from typing import Any

import pytest
import yaml

from contract.block import make_context
from contract.store import Store

from .block import (
    PlanSwitchover,
    PlanSwitchoverInput,
    PlanSwitchoverOutput,
    batch_need,
)

AS_OF = date(2027, 1, 4)
OLD, NEW = "PRT00001", "PRT00002"


def make_store(
    *,
    on_hand: int = 75,
    hold: int = 0,
    on_order: int = 0,
    last_delivery_day: int = 0,
    lead: int = 3,
    use: str = "1",
    lines: tuple[str, ...] = ("L01", "L02"),
    batches: int = 10,
    scenario_ids: tuple[int, ...] = (0,),
) -> Store:
    store = Store()
    store.meta = {"as_of_date": AS_OF.isoformat(), "params": {"recert_days": 30}}
    rows: dict[str, list[dict[str, Any]]] = {
        "lines": [
            {"line_id": lid, "plant_id": "PL1", "batch_hours": 8, "setup_minutes": 30}
            for lid in lines
        ],
        "schedule": [
            {
                "date": (AS_OF + timedelta(days=d)).isoformat(),
                "line_id": lid,
                "product_id": f"P{lid}",
                "batch_no": d + 1,
                "batch_qty": 10,
            }
            for lid in lines
            for d in range(batches)
        ],
        "stock": [
            {
                "part_id": OLD,
                "plant_id": "PL1",
                "on_hand": on_hand,
                "on_order": on_order,
                "quality_hold_qty": hold,
                "safety_stock": 5,
            }
        ],
        "discontinuations": [
            {
                "event_id": "EV01",
                "part_id": OLD,
                "notice_date": AS_OF.isoformat(),
                "last_delivery_date": (
                    AS_OF + timedelta(days=last_delivery_day)
                ).isoformat(),
            }
        ],
        "parts_catalogue": [
            {"part_id": OLD, "lead_time_days": 5, "unit_cost": "2.00"},
            {"part_id": NEW, "lead_time_days": lead, "unit_cost": "3.00"},
        ],
        "scenarios": [
            {"scenario_id": s, "line_id": lines[0], "date": AS_OF.isoformat()}
            for s in scenario_ids
        ],
    }
    for name, table in rows.items():
        store.load_rows(f"raw.fx_{name}", table)
    store.write_query(
        "clean.lines",
        "SELECT * REPLACE (CAST(batch_hours AS BIGINT) AS batch_hours) FROM raw.fx_lines",
    )
    store.write_query(
        "clean.schedule",
        "SELECT CAST(date AS DATE) AS date, line_id, product_id, "
        "CAST(batch_no AS BIGINT) AS batch_no, CAST(batch_qty AS BIGINT) AS batch_qty "
        "FROM raw.fx_schedule",
    )
    store.write_query(
        "clean.stock",
        "SELECT part_id, plant_id, CAST(on_hand AS BIGINT) AS on_hand, "
        "CAST(on_order AS BIGINT) AS on_order, "
        "CAST(quality_hold_qty AS BIGINT) AS quality_hold_qty, "
        "CAST(safety_stock AS BIGINT) AS safety_stock, "
        "CAST(on_hand - quality_hold_qty AS BIGINT) AS usable_qty FROM raw.fx_stock",
    )
    store.write_query(
        "clean.discontinuations",
        "SELECT event_id, part_id, CAST(notice_date AS DATE) AS notice_date, "
        "CAST(last_delivery_date AS DATE) AS last_delivery_date FROM raw.fx_discontinuations",
    )
    store.write_query(
        "clean.parts_catalogue",
        "SELECT part_id, CAST(lead_time_days AS BIGINT) AS lead_time_days, "
        "CAST(unit_cost AS DECIMAL(12,2)) AS unit_cost FROM raw.fx_parts_catalogue",
    )
    store.write_query(
        "clean.scenarios",
        "SELECT CAST(scenario_id AS BIGINT) AS scenario_id, line_id, "
        "CAST(date AS DATE) AS date FROM raw.fx_scenarios",
    )
    store.load_rows(
        "raw.fx_use",
        [
            {"product_id": f"P{lid}", "part_id": OLD, "use_per_unit": use}
            for lid in lines
        ],
    )
    store.write_query(
        "kpi.part_use",
        "SELECT product_id, part_id, CAST(use_per_unit AS DECIMAL(38,6)) AS "
        "use_per_unit, 1 AS depth FROM raw.fx_use",
    )
    return store


def chosen(substitute: str | None = NEW, recert: bool = False) -> dict[str, Any]:
    """One event as choose_substitute (block 8) outputs it."""
    return {
        "event_id": "EV01",
        "substitute": substitute,
        "needs_recert": recert,
        "rejected": [],
        "evidence": [{"source": "discontinuations.csv", "id": "EV01", "quote": None}],
        "decided_by": "code",
        "status": "ok" if substitute else "needs_person",
        "reasons": ["Code: top choice"],
        "agent": None,
    }


# choose_substitute's agent summary as it is today (any shape must pass through)
AGENT_RAN = {
    "checked_parts": ["PRT00009"],
    "verdict": "question",
    "proposals_used": ["PRT00009"],
    "stop": "answer",
    "steps": 2,
    "tool_calls": ["get_part PRT00009"],
    "cost_usd": 0.0217,
    "trace": [{"step": 1, "tool": "get_part", "seconds": 2.1, "cost_usd": 0.01}],
}


def traced(lines: tuple[str, ...] = ("L01",)) -> dict[str, Any]:
    """The same event as trace_where_used (block 4) outputs it."""
    return {
        "event_id": "EV01",
        "part_id": OLD,
        "from_date": AS_OF.isoformat(),
        "products": [
            {"product_id": f"P{x}", "depth": 1, "affected": True} for x in lines
        ],
        "lines": [
            {"line_id": x, "plant_id": "PL1", "first_batch_no": 1, "batches": 10}
            for x in lines
        ],
        "required_certifications": [],
        "batches": 10 * len(lines),
        "problems": [],
    }


def run(
    store: Store | None = None,
    *,
    affected: tuple[str, ...] = ("L01",),
    settings: dict[str, Any] | None = None,
    substitute: str | None = NEW,
    recert: bool = False,
) -> tuple[PlanSwitchoverOutput, Store]:
    store = store or make_store()
    inputs = PlanSwitchoverInput.model_validate(
        {"events": [chosen(substitute, recert)], "where_used": [traced(affected)]}
    )
    out = PlanSwitchover().run(inputs, make_context(store=store, settings=settings))
    return out.output, store


def plan_of(out: PlanSwitchoverOutput, line: str = "L01") -> Any:
    return next(p for p in out.plans if p.line_id == line)


# ---------------------------------------------------------------- batch need


@pytest.mark.parametrize(
    ("qty", "use", "mult", "defect", "expected"),
    [
        # seed 42 rows, values from research/tools/check_gen.py batch_need
        (177, "4", "0.990", "0.0155", 712),  # L01|6 PRT00541 scenario 7
        (124, "16", "0.963", "0.0235", 1956),  # L01|24 PRT00785 scenario 23
        (225, "2.25", "1.000", "0.0000", 507),  # L01|37 PRT00138 scenario 0
        (170, "2", "0.997", "0.0059", 341),  # L01|35 PRT00192 scenario 7
        (196, "2", "1.001", "0.0440", 410),  # L01|33 PRT00092 scenario 7
        (201, "24", "0.960", "0.0167", 4709),  # L01|3 PRT00630 scenario 7
    ],
)
def test_batch_need_equals_the_checker_on_seed_42_rows(
    qty: int, use: str, mult: str, defect: str, expected: int
) -> None:
    got = batch_need(qty, Decimal(use), Decimal(mult), Decimal(defect), ROUND_HALF_EVEN)
    assert got == expected


def test_batch_need_rounds_to_6_decimals_then_up() -> None:
    """10 x 1.05 = 10.5 -> 11; a value that rounds to a whole number at 6
    decimals is not pushed up (2.0000004 -> 2.000000 -> 2)."""
    assert (
        batch_need(10, Decimal("1.05"), Decimal(1), Decimal(0), ROUND_HALF_EVEN) == 11
    )
    tiny = Decimal("0.20000004")
    assert batch_need(10, tiny, Decimal(1), Decimal(0), ROUND_HALF_EVEN) == 2
    # half-even vs half-up differ on an exact half at the 7th decimal:
    # 10 x 0.10000005 = 1.0000005 -> half-even 1.000000 -> 1; half-up 1.000001 -> 2
    half = Decimal("0.10000005")
    assert batch_need(10, half, Decimal(1), Decimal(0), ROUND_HALF_EVEN) == 1
    assert batch_need(10, half, Decimal(1), Decimal(0), ROUND_HALF_UP) == 2


def test_fractional_use_is_rounded_up_per_batch_in_the_plan() -> None:
    """use 1.05: each batch needs 11, not 10.5; 75 parts cover 6 batches (66)."""
    out, _ = run(make_store(use="1.05"))
    assert plan_of(out).switch_batch_no == 7


# ---------------------------------------------------------------- the plan


def test_single_line_switches_at_the_last_batch_stock_covers() -> None:
    out, _ = run()
    p = plan_of(out)
    assert (p.switch_batch_no, p.earliest_batch_no, p.runout_batch_no) == (8, 4, 8)
    assert p.expected_stopped_batches == 0
    assert (p.expected_scrap_units, p.expected_scrap_usd) == (5, Decimal("10.00"))
    assert p.safe_window_batches == 5  # batches 4..8 all switch without stoppage


def test_two_lines_share_plant_stock_in_run_order() -> None:
    """Days 0-2 both lines use 60 of 75. L01 (searched first) keeps the stock
    while L02 switches at its earliest batch 4; L01 covers batch 4 (15 -> 5) and
    switches at 5. Nothing stops."""
    out, _ = run(make_store(), affected=("L01", "L02"))
    assert plan_of(out, "L01").switch_batch_no == 5
    assert plan_of(out, "L02").switch_batch_no == 4
    assert all(p.expected_stopped_batches == 0 for p in out.plans)


def test_arrival_after_run_out_switches_at_arrival_and_reports_stoppage() -> None:
    """Lead time 8: substitute on day 8 (batch 9); stock runs out at batch 8.
    Switch at the arrival batch; batch 8 stops (8 h)."""
    out, _ = run(make_store(lead=8))
    p = plan_of(out)
    assert (p.switch_batch_no, p.earliest_batch_no) == (9, 9)
    assert (p.expected_stopped_batches, p.expected_stopped_hours) == (1, 8)
    assert "stoppage" in p.reason


def test_stock_lasting_all_90_days_means_no_switch() -> None:
    out, _ = run(make_store(on_hand=1000))
    p = plan_of(out)
    assert p.switch_batch_no is None
    assert p.expected_stopped_batches == 0
    assert all(s.switch_batch_no is None for s in out.switches)


def test_quality_hold_is_never_used() -> None:
    """95 on hand with 20 on hold = 75 usable: the same plan as 75 on hand."""
    out, _ = run(make_store(on_hand=95, hold=20))
    assert plan_of(out).switch_batch_no == 8


def test_on_order_arrives_at_the_start_of_last_delivery_date() -> None:
    """45 on hand + 30 on order. Arriving day 3: days 0-2 use 30, +30 -> 45,
    batches 4-7 use 40, batch 8 is short -> 8. Arriving day 9: 45 covers 4
    batches, batch 5 is short -> 5."""
    early, _ = run(make_store(on_hand=45, on_order=30, last_delivery_day=3))
    late, _ = run(make_store(on_hand=45, on_order=30, last_delivery_day=9))
    assert plan_of(early).switch_batch_no == 8
    assert plan_of(late).switch_batch_no == 5


def test_on_order_arrives_once_per_plant_not_once_per_line() -> None:
    """Statement: stock is per plant. Two affected lines at PL1: 75 on hand + 30
    on order arriving day 0 plans exactly like 105 on hand (not like 135)."""
    lines = ("L01", "L02")
    ordered, _ = run(make_store(on_hand=75, on_order=30), affected=lines)
    on_hand, _ = run(make_store(on_hand=105), affected=lines)
    twice, _ = run(make_store(on_hand=135), affected=lines)

    def key(out: PlanSwitchoverOutput) -> list[tuple[Any, ...]]:
        return [
            (p.switch_batch_no, p.expected_stopped_batches, p.expected_scrap_units)
            for p in out.plans
        ]

    assert key(ordered) == key(on_hand)
    assert key(ordered) != key(twice)


def test_recert_adds_recert_days_to_the_expected_arrival() -> None:
    """Lead 3 + recert 30 = day 33: after the last batch (day 9). The line can
    never switch; the batches after run-out stop."""
    out, _ = run(recert=True)
    p = plan_of(out)
    assert p.earliest_batch_no == 11  # last batch_no + 1: no batch on/after day 33
    assert p.switch_batch_no is None
    assert p.expected_stopped_batches == 3  # batches 8, 9, 10


def test_margin_switches_earlier_but_never_before_arrival() -> None:
    two, _ = run(settings={"margin_batches": 2})
    many, _ = run(settings={"margin_batches": 10})
    assert plan_of(two).switch_batch_no == 6
    assert plan_of(many).switch_batch_no == 4  # the earliest allowed batch


def test_event_without_a_substitute_is_not_planned() -> None:
    out, store = run(substitute=None)
    assert out.plans == [] and out.switches == []
    assert store.query("SELECT count(*) AS n FROM kpi.switch_plan")[0]["n"] == 0


# ---------------------------------------------------------------- outputs


def test_switches_for_every_scenario_with_the_same_plan_and_no_moves() -> None:
    """Optimise once: the same switch batch in every scenario, moves []."""
    out, _ = run(make_store(scenario_ids=(0, 1, 2)))
    assert [(s.scenario_id, s.switch_batch_no, s.moves) for s in out.switches] == [
        (0, 8, []),
        (1, 8, []),
        (2, 8, []),
    ]


def test_switch_evidence_ids_exist() -> None:
    out, store = run()
    tables = {
        "stock.csv": ("clean.stock", "part_id || '|' || plant_id"),
        "discontinuations.csv": ("clean.discontinuations", "event_id"),
        "schedule.csv": (
            "clean.schedule",
            "line_id || '|' || CAST(batch_no AS VARCHAR)",
        ),
    }
    record = out.switches[0]
    assert {e.source for e in record.evidence} >= {"stock.csv"}
    for ev in record.evidence:
        table, key = tables[ev.source]
        assert store.query(f"SELECT 1 FROM {table} WHERE {key} = ?", [ev.id]), ev


def test_switch_plan_table_has_the_design_columns() -> None:
    _, store = run()
    row = store.query("FROM kpi.switch_plan")[0]
    assert set(row) == {
        "event_id",
        "plant_id",
        "line_id",
        "switch_batch_no",
        "earliest_batch_no",
        "runout_batch_no",
        "runout_date",
        "expected_scrap_units",
        "expected_scrap_usd",
        "expected_stopped_batches",
        "expected_stopped_hours",
        "days_of_cover",
        "safe_window_batches",
        "reason",
    }
    assert row["runout_date"] == AS_OF + timedelta(days=7)


def test_outputs_for_change_notice_and_purchase_order_blocks() -> None:
    """planned_switches / plant_quantities in the shapes blocks 12 and 13 read.
    Need from the switch (batch 8) to the end: batches 8-10 = 30; buffer = the
    old part's safety stock."""
    out, _ = run()
    assert [s.model_dump() for s in out.planned_switches] == [
        {"event_id": "EV01", "line_id": "L01", "planned_switch_batch": 8}
    ]
    assert [q.model_dump() for q in out.plant_quantities] == [
        {
            "event_id": "EV01",
            "plant_id": "PL1",
            "scenario_zero_need": 30,
            "safety_stock_buffer": 5,
        }
    ]


def test_usecase_runs_plan_after_the_approval_and_scores_its_switches() -> None:
    root = Path(__file__).resolve().parents[2]
    usecase = yaml.safe_load((root / "usecase" / "usecase.yaml").read_text())
    ids = [s["id"] for s in usecase["steps"]]
    i = ids.index("plan")
    assert ids[i - 1] == "ok_to_switch"
    assert usecase["steps"][i]["block"] == "plan_switchover"
    assert usecase["steps"][i]["inputs"] == {
        "events": "$choose.events",
        "where_used": "$where_used.events",
    }
    # scored directly, or after replan_switchover (block 10) re-plans them
    assert usecase["results"]["switches"] in (
        "$plan.switches",
        "$replan.switches",
        "$check.switches",
    )


def test_event_with_the_agent_summary_filled_is_planned() -> None:
    """Block 8's agent summary is opaque here: a filled one (new shape) is
    accepted and the plan is the same as without it."""
    event = {**chosen(), "decided_by": "agent", "agent": AGENT_RAN}
    inputs = PlanSwitchoverInput.model_validate(
        {"events": [event], "where_used": [traced()]}
    )
    with_agent = PlanSwitchover().run(inputs, make_context(store=make_store()))
    assert with_agent.output.plans == run()[0].plans
