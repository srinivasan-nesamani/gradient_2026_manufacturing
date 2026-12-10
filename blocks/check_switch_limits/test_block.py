"""Behaviour tests for check_switch_limits (block 11), one planted break per check.

The world: as_of 2027-01-04 (day 0). Line L01 at PL1 runs one batch a day, days
0-19 (batch_no 1-20; last batch 20, so "never" = 21). Event EV01 (notice day 0)
has substitute PRT00002 with a lead time of 3 days: expected arrival day 3, so
the earliest allowed batch is 4. Block 7 passed PRT00002 and rejected PRT00003.
A move dated day d may only touch batches dated on or after d (batch d + 1).
"""

from datetime import date, timedelta
from pathlib import Path
from typing import Any

import yaml

from contract.block import make_context
from contract.store import Store

from .block import (
    CheckSwitchLimits,
    CheckSwitchLimitsInput,
    CheckSwitchLimitsOutput,
    CheckSwitchLimitsSettings,
)

AS_OF = date(2027, 1, 4)
OLD, NEW, BAD = "PRT00001", "PRT00002", "PRT00003"


def day(d: int) -> date:
    return AS_OF + timedelta(days=d)


def make_store() -> Store:
    store = Store()
    store.meta = {"as_of_date": AS_OF.isoformat(), "params": {"recert_days": 30}}
    tables: dict[str, list[dict[str, Any]]] = {
        "schedule": [
            {
                "date": day(d).isoformat(),
                "line_id": "L01",
                "product_id": "P1",
                "batch_no": d + 1,
                "batch_qty": 10,
            }
            for d in range(20)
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
            {"part_id": OLD, "lead_time_days": 5},
            {"part_id": NEW, "lead_time_days": 3},
            {"part_id": BAD, "lead_time_days": 1},
        ],
        "candidates": [
            {"event_id": "EV01", "part_id": NEW, "verdict": "pass"},
            {"event_id": "EV01", "part_id": BAD, "verdict": "rejected"},
        ],
    }
    for name, table in tables.items():
        store.load_rows(f"raw.fx_{name}", table)
    store.write_query(
        "clean.schedule",
        "SELECT CAST(date AS DATE) AS date, line_id, product_id, "
        "CAST(batch_no AS BIGINT) AS batch_no, CAST(batch_qty AS BIGINT) AS batch_qty "
        "FROM raw.fx_schedule",
    )
    store.write_query(
        "clean.discontinuations",
        "SELECT event_id, part_id, CAST(notice_date AS DATE) AS notice_date, "
        "CAST(last_delivery_date AS DATE) AS last_delivery_date FROM raw.fx_discontinuations",
    )
    store.write_query(
        "clean.parts_catalogue",
        "SELECT part_id, CAST(lead_time_days AS BIGINT) AS lead_time_days "
        "FROM raw.fx_parts_catalogue",
    )
    store.write_query("clean.candidates", "SELECT * FROM raw.fx_candidates")
    return store


def chosen(substitute: str | None = NEW) -> dict[str, Any]:
    return {
        "event_id": "EV01",
        "substitute": substitute,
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


def line_plan(start: int | None) -> dict[str, Any]:
    return {
        "event_id": "EV01",
        "plant_id": "PL1",
        "line_id": "L01",
        "switch_batch_no": start,
        "earliest_batch_no": 4,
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


Mv = tuple[int, int | None, int | None]  # (day, from_batch, to_batch)


def switch(moves: list[Mv], final: int | None, scenario: int = 1) -> dict[str, Any]:
    return {
        "event_id": "EV01",
        "line_id": "L01",
        "scenario_id": scenario,
        "switch_batch_no": final,
        "moves": [
            {"date": day(d).isoformat(), "from_batch": f, "to_batch": t}
            for d, f, t in moves
        ],
        "evidence": [{"source": "stock.csv", "id": f"{OLD}|PL1", "quote": None}],
    }


def run(
    moves: list[Mv],
    final: int | None,
    plan: int | None = 12,
    substitute: str | None = NEW,
    store: Store | None = None,
) -> tuple[CheckSwitchLimitsOutput, Store]:
    store = store or make_store()
    inputs = CheckSwitchLimitsInput.model_validate(
        {
            "switches": [switch(moves, final)],
            "events": [chosen(substitute)],
            "plans": [line_plan(plan)],
        }
    )
    out = CheckSwitchLimits().run(inputs, make_context(store=store))
    return out.output, store


def chain(out: CheckSwitchLimitsOutput) -> list[tuple[date, int | None, int]]:
    return [(m.date, m.from_batch, m.to_batch) for m in out.switches[0].moves]


def checks(out: CheckSwitchLimitsOutput) -> list[str]:
    return [c.check for c in out.checks]


# ---------------------------------------------------------------- clean


def test_a_clean_chain_passes_untouched() -> None:
    out, store = run([(1, 12, 9), (2, 9, 6)], final=6)
    assert chain(out) == [(day(1), 12, 9), (day(2), 9, 6)]
    assert out.switches[0].switch_batch_no == 6
    assert (out.broken, out.fixed, out.checks) == (0, 0, [])
    assert out.checked == 1 and out.events[0].substitute == NEW
    assert store.query("SELECT count(*) AS n FROM kpi.limit_checks")[0]["n"] == 0


def test_several_moves_on_one_date_are_allowed_within_3_in_total() -> None:
    """SCHEMA §8: several moves on one date, in the order they happen."""
    out, _ = run([(1, 12, 10), (1, 10, 9)], final=9)
    assert chain(out) == [(day(1), 12, 10), (day(1), 10, 9)]
    assert out.broken == 0


# ---------------------------------------------------------------- one break each


def test_1_a_day_total_above_3_is_clamped() -> None:
    out, _ = run([(1, 12, 6)], final=6)
    assert chain(out) == [(day(1), 12, 9)]
    assert checks(out) == ["1_day_total", "final"]  # the final follows the fix
    c = out.checks[0]
    assert (c.before, c.after, c.action) == ("6", "9", "clamped")


def test_1_same_date_moves_summing_above_3_clamp_the_second() -> None:
    out, _ = run([(1, 12, 10), (1, 10, 8)], final=8)
    assert chain(out) == [(day(1), 12, 10), (day(1), 10, 9)]
    assert checks(out) == ["1_day_total", "final"]


def test_2_a_move_before_the_expected_arrival_batch_is_clamped() -> None:
    out, _ = run([(1, 6, 3)], final=3, plan=6)
    assert chain(out) == [(day(1), 6, 4)]
    assert checks(out) == ["2_before_arrival", "final"]


def test_2_a_move_to_a_batch_that_has_run_is_clamped() -> None:
    """Day 10: batches 1-10 have run; to 9 becomes 11."""
    out, _ = run([(10, 12, 9)], final=9)
    assert chain(out) == [(day(10), 12, 11)]
    assert checks(out) == ["2_batch_has_run", "final"]


def test_2_a_move_after_the_switch_batch_ran_is_dropped() -> None:
    """Plan 5 ran on day 4: a move on day 10 cannot change it."""
    out, _ = run([(10, 5, 12)], final=12, plan=5)
    assert chain(out) == []
    assert out.switches[0].switch_batch_no == 5
    assert checks(out) == ["2_batch_has_run", "final"]
    assert out.checks[0].action == "dropped"


def test_3_a_from_that_is_not_the_current_point_is_rechained() -> None:
    out, _ = run([(1, 11, 9)], final=9)
    assert chain(out) == [(day(1), 12, 9)]
    assert checks(out) == ["3_from_chain"]
    assert (out.checks[0].before, out.checks[0].after) == ("11", "12")


def test_3_the_first_from_is_null_when_there_was_no_plan() -> None:
    """No plan (null): from must be null; it counts as 21 for the limit."""
    out, _ = run([(1, 21, 18)], final=18, plan=None)
    assert chain(out) == [(day(1), None, 18)]
    assert checks(out) == ["3_from_chain"]


def test_4_a_null_to_means_never_and_is_clamped_within_the_day() -> None:
    """Null to = last batch + 1 (21): from 12, at most 3 later: 15."""
    out, _ = run([(1, 12, None)], final=None)
    assert chain(out) == [(day(1), 12, 15)]
    assert checks(out) == ["4_null_to", "1_day_total", "final"]


def test_5_a_date_outside_the_90_days_is_dropped() -> None:
    out, _ = run([(1, 12, 9), (95, 9, 10)], final=10)
    assert chain(out) == [(day(1), 12, 9)]
    assert out.switches[0].switch_batch_no == 9
    assert checks(out) == ["5_date", "final"]
    out, _ = run([(-1, 12, 9)], final=9)
    assert chain(out) == [] and checks(out) == ["5_date", "final"]


def test_6_a_substitute_not_in_block_7s_passing_list_goes_to_a_person() -> None:
    out, store = run([(1, 12, 9)], final=9, substitute=BAD)
    assert out.switches == []
    ev = out.events[0]
    assert (ev.substitute, ev.needs_recert, ev.status) == (None, False, "needs_person")
    assert any("block 7" in r for r in ev.reasons)
    assert checks(out) == ["6_substitute"]
    assert out.to_person == 1
    rows = store.query("SELECT * FROM kpi.limit_checks")
    assert rows[0]["check"] == "6_substitute" and rows[0]["before"] == BAD


# ---------------------------------------------------------------- re-chaining


def test_after_a_fix_later_moves_are_rechained_and_the_final_follows() -> None:
    """12 -> 5 is clamped to 9; the next move's from (5) becomes 9 and its
    to (4, 5 away) is clamped to 6; the final is the last to."""
    out, _ = run([(1, 12, 5), (2, 5, 4)], final=4)
    assert chain(out) == [(day(1), 12, 9), (day(2), 9, 6)]
    assert out.switches[0].switch_batch_no == 6
    assert checks(out) == ["1_day_total", "3_from_chain", "1_day_total", "final"]
    moves = out.switches[0].moves
    assert all(
        b.from_batch == a.to_batch for a, b in zip(moves, moves[1:], strict=False)
    )


def test_a_wrong_final_is_set_to_the_last_to() -> None:
    out, _ = run([(1, 12, 9)], final=7)
    assert out.switches[0].switch_batch_no == 9
    assert checks(out) == ["final"]


def test_counts_and_typed_kpi_table() -> None:
    out, store = run([(1, 12, 5), (2, 5, 4)], final=4)
    assert (out.checked, out.broken) == (1, 4)
    assert out.fixed == 4 and out.dropped_moves == 0
    rows = store.query("SELECT * FROM kpi.limit_checks ORDER BY date")
    assert rows[0]["scenario_id"] == 1 and rows[0]["date"] == day(1)


def test_empty_input_writes_a_typed_empty_table() -> None:
    store = make_store()
    inputs = CheckSwitchLimitsInput.model_validate(
        {"switches": [], "events": [], "plans": []}
    )
    out = CheckSwitchLimits().run(inputs, make_context(store=store)).output
    assert (out.switches, out.broken) == ([], 0)
    assert store.query("SELECT count(*) AS n FROM kpi.limit_checks")[0]["n"] == 0


# ---------------------------------------------------------------- manifest, wiring


def test_manifest_settings_match_the_settings_model() -> None:
    manifest = yaml.safe_load((Path(__file__).parent / "manifest.yaml").read_text())
    defaults = {k: v["default"] for k, v in manifest["settings"].items()}
    assert defaults == CheckSwitchLimitsSettings().model_dump()


def test_usecase_checks_after_replan_and_scores_its_records() -> None:
    root = Path(__file__).resolve().parents[2]
    usecase = yaml.safe_load((root / "usecase" / "usecase.yaml").read_text())
    ids = [s["id"] for s in usecase["steps"]]
    assert ids.index("check") == ids.index("replan") + 1
    step = usecase["steps"][ids.index("check")]
    assert step["inputs"] == {
        "switches": "$replan.switches",
        "events": "$choose.events",
        "plans": "$plan.plans",
    }
    assert usecase["results"]["switches"] == "$check.switches"
    assert usecase["results"]["events"] == "$check.events"


def test_agent_summary_passes_through_to_results_unchanged() -> None:
    """results.events comes from this block: block 8's agent summary (new
    shape) must reach it exactly as given."""
    event = {**chosen(), "decided_by": "agent", "agent": AGENT_RAN}
    inputs = CheckSwitchLimitsInput.model_validate(
        {
            "switches": [switch([], 12)],
            "events": [event],
            "plans": [line_plan(12)],
        }
    )
    out = CheckSwitchLimits().run(inputs, make_context(store=make_store())).output
    assert out.events[0].agent == AGENT_RAN
    assert out.events[0].decided_by == "agent"
