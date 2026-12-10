"""Behaviour tests for replan_switchover (block 10), on small hand-made tables.

The world (as in plan_switchover's tests): as_of 2027-01-04 (day 0). Plant PL1,
line L01 (8 h batches) runs one batch a day, days 0-19 (batch_no 1-20), of a
product using the old part PRT00001 once per unit, 10 units a batch: 10 parts a
batch at normal use. Event EV01 discontinues PRT00001 (notice day 0); the
substitute PRT00002 has a lead time of 3 days: expected on day 3, so the earliest
switch is batch 4. With 75 usable parts the plan before day 1 is batch 8.

Scenario rows: every scenario x day x line, normal (1.000, 0.0000) unless a test
sets them. A move dated d may only use rows dated before d.
"""

from datetime import date, timedelta
from decimal import Decimal
from pathlib import Path
from typing import Any

import pytest
import yaml

from contract.block import make_context
from contract.store import Store

from .block import (
    PeekError,
    ReplanSwitchover,
    ReplanSwitchoverInput,
    ReplanSwitchoverOutput,
    View,
    forecast,
    rollback,
)

AS_OF = date(2027, 1, 4)
OLD, NEW = "PRT00001", "PRT00002"
Rows = dict[int, dict[int, tuple[str, str]]]  # scenario -> day -> (mult, defect)


def day(d: int) -> date:
    return AS_OF + timedelta(days=d)


def make_store(
    *,
    on_hand: int = 75,
    on_order: int = 0,
    lead: int = 3,
    lines: tuple[str, ...] = ("L01",),
    batches: int = 20,
    rows: Rows | None = None,
    delays: dict[int, int] | None = None,
) -> Store:
    rows = rows if rows is not None else {0: {}}
    delays = delays or {}
    store = Store()
    store.meta = {"as_of_date": AS_OF.isoformat(), "params": {"recert_days": 30}}
    tables: dict[str, list[dict[str, Any]]] = {
        "lines": [
            {"line_id": lid, "plant_id": "PL1", "batch_hours": 8} for lid in lines
        ],
        "schedule": [
            {
                "date": day(d).isoformat(),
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
                "quality_hold_qty": 0,
                "safety_stock": 5,
            }
        ],
        "discontinuations": [
            {
                "event_id": "EV01",
                "part_id": OLD,
                "notice_date": AS_OF.isoformat(),
                "last_delivery_date": AS_OF.isoformat(),
            }
        ],
        "parts_catalogue": [
            {"part_id": OLD, "lead_time_days": 5, "unit_cost": "2.00"},
            {"part_id": NEW, "lead_time_days": lead, "unit_cost": "3.00"},
        ],
        "scenarios": [
            {
                "scenario_id": s,
                "date": day(d).isoformat(),
                "line_id": lid,
                "use_multiplier": by_day.get(d, ("1.000", "0.0000"))[0],
                "defect_rate": by_day.get(d, ("1.000", "0.0000"))[1],
            }
            for s, by_day in rows.items()
            for lid in lines
            for d in range(90)
        ],
        "scenario_delays": [
            {
                "scenario_id": s,
                "event_id": "EV01",
                "supplier_delay_days": delays.get(s, 0),
            }
            for s in rows
        ],
    }
    for name, table in tables.items():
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
        "CAST(safety_stock AS BIGINT) AS safety_stock FROM raw.fx_stock",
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
        "SELECT CAST(scenario_id AS BIGINT) AS scenario_id, CAST(date AS DATE) AS date, "
        "line_id, CAST(use_multiplier AS DECIMAL(8,3)) AS use_multiplier, "
        "CAST(defect_rate AS DECIMAL(8,4)) AS defect_rate FROM raw.fx_scenarios",
    )
    store.write_query(
        "clean.scenario_delays",
        "SELECT CAST(scenario_id AS BIGINT) AS scenario_id, event_id, "
        "CAST(supplier_delay_days AS BIGINT) AS supplier_delay_days "
        "FROM raw.fx_scenario_delays",
    )
    store.load_rows(
        "raw.fx_use",
        [
            {"product_id": f"P{lid}", "part_id": OLD, "use_per_unit": "1"}
            for lid in lines
        ],
    )
    store.write_query(
        "kpi.part_use",
        "SELECT product_id, part_id, CAST(use_per_unit AS DECIMAL(38,6)) AS "
        "use_per_unit, 1 AS depth FROM raw.fx_use",
    )
    return store


def chosen() -> dict[str, Any]:
    """EV01 as choose_substitute (block 8) outputs it."""
    return {
        "event_id": "EV01",
        "substitute": NEW,
        "needs_recert": False,
        "rejected": [],
        "evidence": [{"source": "discontinuations.csv", "id": "EV01", "quote": None}],
        "decided_by": "code",
        "status": "ok",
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


def line_plan(line: str, start: int | None, earliest: int = 4) -> dict[str, Any]:
    """A kpi.switch_plan row as plan_switchover (block 9) outputs it."""
    return {
        "event_id": "EV01",
        "plant_id": "PL1",
        "line_id": line,
        "switch_batch_no": start,
        "earliest_batch_no": earliest,
        "runout_batch_no": None,
        "runout_date": None,
        "expected_scrap_units": 0,
        "expected_scrap_usd": "0",
        "expected_stopped_batches": 0,
        "expected_stopped_hours": 0,
        "days_of_cover": None,
        "safe_window_batches": 0,
        "reason": "test",
    }


def run(
    store: Store,
    starts: dict[str, int | None] | None = None,
    settings: dict[str, Any] | None = None,
) -> ReplanSwitchoverOutput:
    """Block 9's outputs for the start points, then block 10."""
    starts = starts if starts is not None else {"L01": 8}
    scenarios = [
        int(r["scenario_id"])
        for r in store.query(
            "SELECT DISTINCT scenario_id FROM clean.scenarios ORDER BY 1"
        )
    ]
    switches = [
        {
            "event_id": "EV01",
            "line_id": line,
            "scenario_id": s,
            "switch_batch_no": k,
            "moves": [],
            "evidence": [{"source": "stock.csv", "id": f"{OLD}|PL1", "quote": None}],
        }
        for line, k in starts.items()
        for s in scenarios
    ]
    inputs = ReplanSwitchoverInput.model_validate(
        {
            "events": [chosen()],
            "plans": [line_plan(x, k) for x, k in starts.items()],
            "switches": switches,
        }
    )
    out = ReplanSwitchover().run(inputs, make_context(store=store, settings=settings))
    return out.output


def record(out: ReplanSwitchoverOutput, s: int, line: str = "L01") -> Any:
    return next(r for r in out.switches if r.scenario_id == s and r.line_id == line)


def every_day(
    mult: str, defect: str = "0.0000", start: int = 0
) -> dict[int, tuple[str, str]]:
    return {d: (mult, defect) for d in range(start, 90)}


# ---------------------------------------------------------------- the gate


def test_view_hides_rows_dated_on_or_after_d() -> None:
    rows = {("L01", t): (Decimal("1.2"), Decimal("0.01")) for t in range(10)}
    view = View(rows, delays={"EV01": 4}, expected={"EV01": 3}, day=5)
    assert view.row("L01", 4) == (Decimal("1.2"), Decimal("0.01"))
    with pytest.raises(PeekError):
        view.row("L01", 5)


def test_delay_is_seen_only_from_the_expected_arrival_date() -> None:
    before = View({}, delays={"EV01": 4}, expected={"EV01": 3}, day=2)
    on = View({}, delays={"EV01": 4}, expected={"EV01": 3}, day=3)
    assert before.delay("EV01") is None
    assert on.delay("EV01") == 4


def test_forecast_mean_or_max_of_the_last_n_days_and_normal_use_for_0() -> None:
    rows = {
        ("L01", 0): (Decimal("1.0"), Decimal("0.00")),
        ("L01", 1): (Decimal("1.2"), Decimal("0.04")),
        ("L01", 2): (Decimal("1.4"), Decimal("0.02")),
    }
    view = View(rows, delays={}, expected={}, day=3)
    assert forecast(view, "L01", 2, "mean") == (Decimal("1.3"), Decimal("0.03"))
    assert forecast(view, "L01", 3, "max") == (Decimal("1.4"), Decimal("0.04"))
    assert forecast(view, "L01", 0, "mean") == (Decimal(1), Decimal(0))
    day0 = View(rows, delays={}, expected={}, day=0)
    assert forecast(day0, "L01", 3, "mean") == (Decimal(1), Decimal(0))


# ---------------------------------------------------------------- moves


def test_scenario_0_needs_no_moves() -> None:
    out = run(make_store())
    r = record(out, 0)
    assert (r.switch_batch_no, r.moves) == (8, [])


def test_no_peeking_rows_dated_on_or_after_d_do_not_change_day_d_moves() -> None:
    """Days 0-2 high use in both; from day 3 on, 1.4 in one and 0.7 in the other.
    Moves dated up to day 3 use rows of days 0-2 only, so they are equal."""
    early = {d: ("1.400", "0.0000") for d in range(3)}
    high = run(make_store(rows={1: {**early, **every_day("1.400", start=3)}}))
    low = run(make_store(rows={1: {**early, **every_day("0.700", start=3)}}))

    def upto_day3(out: ReplanSwitchoverOutput) -> list[Any]:
        return [m for m in record(out, 1).moves if m.date <= day(3)]

    assert upto_day3(high) == upto_day3(low)
    assert upto_day3(high)  # it did move on what it knew
    assert record(high, 1).moves != record(low, 1).moves  # later days differ


def test_higher_use_than_planned_moves_the_switch_earlier_within_limits() -> None:
    """Use x1.4 (14 parts a batch): 75 parts cover batches 1-5, so batch 6 is the
    best. Day 0 knows no rows (normal use: batch 8), so 12 -> 9; day 1 sees day
    0's row: 9 -> 6."""
    out = run(make_store(rows={1: every_day("1.400")}), starts={"L01": 12})
    r = record(out, 1)
    assert [(m.date, m.from_batch, m.to_batch) for m in r.moves] == [
        (day(0), 12, 9),
        (day(1), 9, 6),
    ]
    assert r.switch_batch_no == 6


def test_movement_per_day_is_at_most_3_and_one_move_a_day() -> None:
    out = run(make_store(rows={1: every_day("1.400")}), starts={"L01": 20})
    moves = record(out, 1).moves
    assert len(moves) >= 4
    assert len({m.date for m in moves}) == len(moves)
    assert all(abs(m.to_batch - m.from_batch) <= 3 for m in moves)


def test_never_earlier_than_the_first_batch_on_or_after_expected_arrival() -> None:
    """Lead 6: expected day 6, earliest batch 7. With x1.4 use the stock runs out
    at batch 4, but the switch never goes below 7."""
    out = run(make_store(lead=6, rows={1: every_day("1.400")}), starts={"L01": 12})
    r = record(out, 1)
    assert r.moves and all(m.to_batch >= 7 for m in r.moves)
    assert r.switch_batch_no == 7


def test_first_move_from_null_and_only_unrun_batches() -> None:
    """205 parts outlast the 20 batches at normal use (no plan: null). At x1.4
    they cover 14 batches: from null (counted as 21) to 18, then 15."""
    out = run(
        make_store(on_hand=205, rows={1: every_day("1.400")}), starts={"L01": None}
    )
    moves = record(out, 1).moves
    assert (moves[0].from_batch, moves[0].to_batch) == (None, 18)
    assert (moves[1].from_batch, moves[1].to_batch) == (18, 15)
    for m in moves:
        first_unrun = (m.date - AS_OF).days + 1  # one batch a day from batch 1
        assert m.to_batch >= first_unrun
        assert m.from_batch is None or m.from_batch >= first_unrun
        assert m.to_batch is not None and m.to_batch != m.from_batch


def test_no_moves_once_the_switch_batch_has_run() -> None:
    """Low use from day 8 would argue for switching later, but batch 8 ran on
    day 7: the switch is done."""
    out = run(make_store(rows={1: every_day("0.500", start=8)}))
    assert record(out, 1).moves == []


def test_delay_changes_nothing_before_the_expected_arrival_date() -> None:
    """Same use, delay 5 vs 0: moves dated before day 3 are equal."""
    rows = {1: every_day("1.400"), 2: every_day("1.400")}
    out = run(make_store(rows=rows, delays={1: 5}), starts={"L01": 12})

    def before(s: int) -> list[Any]:
        return [m for m in record(out, s).moves if m.date < day(3)]

    assert before(1) == before(2) and before(1)


def test_deadband_skips_small_moves() -> None:
    assert [m.to_batch for m in record(run(make_store(), {"L01": 7}), 0).moves] == [8]
    held = run(make_store(), {"L01": 7}, settings={"deadband_batches": 1})
    assert record(held, 0).moves == []


def test_on_order_arrives_once_per_plant_not_once_per_line() -> None:
    """Statement: stock is per plant. Two lines at PL1, x1.4 use: 75 on hand + 30
    on order arriving day 0 re-plans exactly like 105 on hand, not like 135."""
    lines = ("L01", "L02")
    starts: dict[str, int | None] = {"L01": 12, "L02": 12}
    rows = {1: every_day("1.400")}

    def finals(on_hand: int, on_order: int = 0) -> list[Any]:
        store = make_store(lines=lines, rows=rows, on_hand=on_hand, on_order=on_order)
        out = run(store, starts=starts)
        return [(f.line_id, f.switch_batch_no, f.stopped_batches) for f in out.finals]

    assert finals(on_hand=75, on_order=30) == finals(on_hand=105)
    assert finals(on_hand=75, on_order=30) != finals(on_hand=135)


def test_two_lines_sharing_stock_keep_block_9s_plan_in_scenario_0() -> None:
    """Block 9's plan for two lines sharing 75 parts: L01 at 5, L02 at 4."""
    out = run(make_store(lines=("L01", "L02")), starts={"L01": 5, "L02": 4})
    assert record(out, 0, "L01").moves == [] and record(out, 0, "L02").moves == []


# ---------------------------------------------------------------- rollback, outputs


def test_rollback_restores_the_switch_point_as_on_a_date() -> None:
    out = run(make_store(rows={0: {}, 1: every_day("1.400")}), starts={"L01": 12})
    assert rollback(out.switches, "EV01", "L01", 1, day(-1)) == 12  # the plan
    assert rollback(out.switches, "EV01", "L01", 1, day(0)) == 9
    assert rollback(out.switches, "EV01", "L01", 1, day(30)) == 6
    assert rollback(out.switches, "EV01", "L01", 0, day(30)) == 8  # normal use
    with pytest.raises(ValueError):
        rollback(out.switches, "EV01", "L01", 7, day(30))


def test_records_for_every_scenario_with_evidence_and_kpi_tables() -> None:
    store = make_store(rows={0: {}, 1: every_day("1.400")})
    out = run(store, starts={"L01": 12})
    assert [(r.scenario_id, r.line_id) for r in out.switches] == [
        (0, "L01"),
        (1, "L01"),
    ]
    ids = {(e.source, e.id) for e in record(out, 1).evidence}
    assert ("stock.csv", f"{OLD}|PL1") in ids
    assert ("schedule.csv", "L01|6") in ids
    assert ("scenarios.csv", f"1|{day(0).isoformat()}|L01") in ids
    moves = store.query(
        "SELECT * FROM kpi.switch_moves WHERE scenario_id = 1 ORDER BY date"
    )
    assert [(m["from_batch"], m["to_batch"]) for m in moves] == [(12, 9), (9, 6)]
    assert all(m["reason"] for m in moves)
    finals = {
        r["scenario_id"]: r for r in store.query("SELECT * FROM kpi.switch_final")
    }
    assert (finals[1]["planned_batch_no"], finals[1]["switch_batch_no"]) == (12, 6)
    assert finals[1]["moves"] == 2 and finals[1]["moved_batches"] == 6
    assert finals[0]["stopped_batches"] == 0


def test_empty_input_writes_typed_empty_tables() -> None:
    store = make_store()
    inputs = ReplanSwitchoverInput.model_validate(
        {"events": [], "plans": [], "switches": []}
    )
    out = ReplanSwitchover().run(inputs, make_context(store=store)).output
    assert out.switches == []
    assert store.query("SELECT count(*) AS n FROM kpi.switch_moves")[0]["n"] == 0
    assert store.query("SELECT count(*) AS n FROM kpi.switch_final")[0]["n"] == 0


# ---------------------------------------------------------------- manifest, wiring


def test_manifest_settings_match_the_settings_model() -> None:
    from .block import ReplanSwitchoverSettings

    manifest = yaml.safe_load((Path(__file__).parent / "manifest.yaml").read_text())
    defaults = {k: v["default"] for k, v in manifest["settings"].items()}
    assert defaults == ReplanSwitchoverSettings().model_dump()


def test_usecase_replans_after_plan_and_scores_its_switches() -> None:
    root = Path(__file__).resolve().parents[2]
    usecase = yaml.safe_load((root / "usecase" / "usecase.yaml").read_text())
    ids = [s["id"] for s in usecase["steps"]]
    assert ids.index("replan") == ids.index("plan") + 1
    assert usecase["results"]["switches"] in ("$replan.switches", "$check.switches")


def test_event_with_the_agent_summary_filled_is_accepted() -> None:
    """Block 8's agent summary is opaque here: a filled one (new shape) is
    accepted and the moves are the same as without it."""
    store = make_store()
    inputs = ReplanSwitchoverInput.model_validate(
        {
            "events": [{**chosen(), "decided_by": "agent", "agent": AGENT_RAN}],
            "plans": [line_plan("L01", 8)],
            "switches": [
                {
                    "event_id": "EV01",
                    "line_id": "L01",
                    "scenario_id": 0,
                    "switch_batch_no": 8,
                    "moves": [],
                    "evidence": [
                        {"source": "stock.csv", "id": f"{OLD}|PL1", "quote": None}
                    ],
                }
            ],
        }
    )
    out = ReplanSwitchover().run(inputs, make_context(store=store)).output
    assert out.switches[0].switch_batch_no == record(run(store), 0).switch_batch_no
