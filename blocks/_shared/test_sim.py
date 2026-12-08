"""Tests for sim.py: small hand-made cases, then cross-checks against the data
generator's own simulate() on real seeds (skipped if data/generate.py is gone)."""

from __future__ import annotations

import csv
import importlib.util
import json
import sys
from collections.abc import Iterator
from dataclasses import dataclass
from datetime import date
from decimal import Decimal
from pathlib import Path
from types import ModuleType
from typing import Any

import pytest

from contract.store import Store

from .sim import (
    HORIZON,
    TABLES,
    Batch,
    Event,
    Line,
    ScenarioResult,
    SimData,
    Simulation,
    StockPos,
    Substitute,
    affected_lines,
    arrival_day,
    batch_use,
    build_sim_data,
    expected_arrival_day,
    first_batch_on_or_after,
    fixed_rule,
    has_switched,
    last_batch_no,
    part_use,
    pre_notice_only_lines,
    simulate,
    summarise,
    to_bool,
)

ROOT = Path(__file__).resolve().parents[2]
GENERATOR = ROOT / "data" / "generate.py"
AS_OF = date(2027, 1, 4)
ONE, ZERO = Decimal(1), Decimal(0)

# ------------------------------------------------------------ hand-made data


def make_data(
    *,
    batches: list[tuple[str, int, int, int]],  # (line, batch_no, day, qty)
    stock: dict[tuple[str, str], StockPos],
    events: list[Event],
    lines: tuple[tuple[str, str, int], ...] = (("L01", "PL1", 8),),
    use: dict[str, dict[str, Decimal]] | None = None,
    scenarios: int = 1,
    delays: dict[tuple[int, str], int] | None = None,
    recert_days: int = 30,
) -> SimData:
    """Every batch makes PRD1, which uses 1 x PRT1 unless `use` says otherwise.
    Multiplier 1 and defect rate 0 everywhere, so batch use = qty."""
    line_map = {lid: Line(lid, plant, hours) for lid, plant, hours in lines}
    grouped: dict[str, list[Batch]] = {lid: [] for lid in line_map}
    for lid, bn, day, qty in batches:
        grouped[lid].append(Batch(lid, bn, day, "PRD1", qty))
    return SimData(
        as_of=AS_OF,
        recert_days=recert_days,
        lines=line_map,
        batches={
            lid: tuple(sorted(bs, key=lambda b: b.batch_no))
            for lid, bs in grouped.items()
        },
        use=use if use is not None else {"PRD1": {"PRT1": ONE}},
        stock=stock,
        events={e.event_id: e for e in events},
        factors={
            (s, lid, d): (ONE, ZERO)
            for s in range(scenarios)
            for lid in line_map
            for d in range(HORIZON)
        },
        delays={
            (s, e.event_id): (delays or {}).get((s, e.event_id), 0)
            for s in range(scenarios)
            for e in events
        },
    )


def event(
    *,
    notice: int = 0,
    last_delivery: int = 0,
    lead: int = 50,
    recert: bool = False,
    cost: str = "2.50",
    part: str = "PRT1",
    event_id: str = "EV01",
) -> Event:
    return Event(
        event_id=event_id,
        part_id=part,
        notice_day=notice,
        last_delivery_day=last_delivery,
        unit_cost=Decimal(cost),
        substitute=Substitute("PRT9", lead, recert),
    )


def pos(on_hand: int, on_order: int = 0, hold: int = 0, safety: int = 0) -> StockPos:
    return StockPos(on_hand, on_order, hold, safety)


# ------------------------------------------------------------- the rules


def test_batch_use_rounds_to_6_places_half_even_then_up() -> None:
    assert batch_use(100, ONE, ONE, ZERO) == 100
    assert batch_use(100, Decimal("1.5"), Decimal("1.001"), ZERO) == 151  # 150.15
    assert batch_use(200, Decimal("0.5"), Decimal("1.000"), Decimal("0.0500")) == 105
    # 7th decimal exactly 5: half-even keeps 10.000000 (half-up would give 11)
    assert batch_use(1, Decimal("10.0000005"), ONE, ZERO) == 10
    assert batch_use(1, Decimal("10.0000015"), ONE, ZERO) == 11  # 10.000002


def test_to_bool_accepts_only_bools_and_true_false_text() -> None:
    assert to_bool(True) is True and to_bool(False) is False
    assert to_bool("true") is True and to_bool(" FALSE ") is False
    assert to_bool("True") is True
    for bad in ("yes", "1", "", None, 1):
        with pytest.raises(ValueError):
            to_bool(bad)


def test_part_use_sums_every_bom_path() -> None:
    bom = [
        {"parent_id": "PRD1", "child_id": "ASM1", "qty_per": "2"},
        {"parent_id": "ASM1", "child_id": "PRT1", "qty_per": "3"},
        {"parent_id": "PRD1", "child_id": "PRT1", "qty_per": "0.5"},
        {"parent_id": "PRD1", "child_id": "ASM2", "qty_per": "1"},
        {"parent_id": "ASM2", "child_id": "ASM1", "qty_per": "1.25"},
        {"parent_id": "ASM2", "child_id": "PRT2", "qty_per": "4"},
    ]
    use = part_use(bom, ["PRD1", "PRD2"])
    assert use == {
        "PRD1": {"PRT1": Decimal("10.25"), "PRT2": Decimal("4")},
        "PRD2": {},
    }


def test_arrival_and_batch_helpers() -> None:
    ev = event(notice=3, lead=10, recert=True)
    assert expected_arrival_day(ev, 30) == 43
    assert arrival_day(ev, 30, 5) == 48
    bs = (Batch("L01", 1, 2, "PRD1", 1), Batch("L01", 2, 5, "PRD1", 1))
    assert first_batch_on_or_after(bs, 0) == 1
    assert first_batch_on_or_after(bs, 3) == 2
    assert first_batch_on_or_after(bs, 6) == 3
    assert last_batch_no(bs) == 2 and last_batch_no(()) == 0
    assert has_switched(2, 2) and not has_switched(3, 2) and not has_switched(None, 2)


def test_quality_hold_is_never_usable() -> None:
    data = make_data(
        batches=[("L01", 1, 0, 7), ("L01", 2, 0, 6), ("L01", 3, 5, 1)],
        stock={("PRT1", "PL1"): pos(10, hold=4)},
        events=[event()],
    )
    r = simulate(data, 0)
    assert r.stopped == {"L01": 2}  # batch 1 (needs 7 of 6) and batch 3 (none left)
    assert r.end_usable == {("EV01", "PL1"): 0}
    assert r.usable_at_batch == {
        ("EV01", "L01", 1): 6,
        ("EV01", "L01", 2): 6,
        ("EV01", "L01", 3): 0,
    }


def test_on_order_arrives_at_start_of_last_delivery_date_only() -> None:
    data = make_data(
        batches=[("L01", 1, 1, 5), ("L01", 2, 2, 5), ("L01", 3, 3, 1)],
        stock={("PRT1", "PL1"): pos(0, on_order=5)},
        events=[event(last_delivery=2)],
    )
    r = simulate(data, 0)
    assert r.usable_at_batch[("EV01", "L01", 1)] == 0
    assert r.usable_at_batch[("EV01", "L01", 2)] == 5
    assert r.stopped == {"L01": 2}  # batches 1 and 3
    assert r.stopped_by_pair == {("EV01", "L01"): 2}


def test_stopped_batch_uses_nothing_and_is_not_rescheduled() -> None:
    data = make_data(
        batches=[("L01", 1, 0, 12), ("L01", 2, 1, 8)],
        stock={("PRT1", "PL1"): pos(10)},
        events=[event()],
    )
    r = simulate(data, 0)
    assert r.stopped == {"L01": 1}
    assert r.stoppage_hours == {"L01": 8}
    assert r.end_usable == {("EV01", "PL1"): 2}  # only batch 2 took parts


def test_two_lines_share_one_plants_stock_in_line_order() -> None:
    data = make_data(
        lines=(("L01", "PL1", 8), ("L02", "PL1", 6)),
        batches=[("L02", 1, 0, 6), ("L01", 1, 0, 6)],  # listed L02 first
        stock={("PRT1", "PL1"): pos(10)},
        events=[event()],
    )
    r = simulate(data, 0)
    assert r.stopped == {"L01": 0, "L02": 1}  # L01 runs first and takes 6
    assert r.stoppage_hours == {"L01": 0, "L02": 6}
    assert r.usable_at_batch[("EV01", "L02", 1)] == 4


def test_switch_batch_uses_the_substitute_from_its_arrival() -> None:
    batches = [("L01", n, n - 1, 1) for n in range(1, 5)]  # batch n on day n-1
    ev = event(notice=0, lead=2)
    data = make_data(
        batches=batches,
        stock={("PRT1", "PL1"): pos(100)},
        events=[ev],
        scenarios=2,
        delays={(1, "EV01"): 1},
    )
    on_time = simulate(data, 0, {("EV01", "L01"): 3})  # arrival day 2
    assert on_time.stopped == {"L01": 0}
    assert on_time.end_usable == {("EV01", "PL1"): 98}  # batches 1, 2 only
    late = simulate(data, 1, {("EV01", "L01"): 3})  # arrival day 3
    assert late.stopped == {"L01": 1}  # batch 3 on day 2
    assert late.end_usable == {("EV01", "PL1"): 98}
    # recert adds recert_days: lead 2 + recert 1 -> day 3, batch 3 stops
    recert = make_data(
        batches=batches,
        stock={("PRT1", "PL1"): pos(100)},
        events=[event(notice=0, lead=2, recert=True)],
        recert_days=1,
    )
    assert simulate(recert, 0, {("EV01", "L01"): 3}).stopped == {"L01": 1}


def test_old_part_runs_out_before_the_switch_batch_stops_batches() -> None:
    data = make_data(
        batches=[("L01", n, n - 1, 5) for n in range(1, 5)],
        stock={("PRT1", "PL1"): pos(5)},
        events=[event(notice=0, lead=0)],  # substitute there from day 0
    )
    r = simulate(data, 0, {("EV01", "L01"): 4})
    assert r.stopped == {"L01": 2}  # batches 2 and 3: no early switch


def test_scrap_only_when_every_affected_line_at_the_plant_switched() -> None:
    data = make_data(
        lines=(("L01", "PL1", 8), ("L02", "PL1", 8), ("L03", "PL2", 8)),
        batches=[("L01", 1, 0, 1), ("L01", 2, 1, 1), ("L02", 1, 0, 1)],
        stock={("PRT1", "PL1"): pos(100), ("PRT1", "PL2"): pos(50)},
        events=[event(notice=0, lead=0, cost="2.50")],
    )
    one = simulate(data, 0, {("EV01", "L01"): 2, ("EV01", "L02"): None})
    assert one.scrap == {("EV01", "PL1"): Decimal(0)}
    assert one.scrap_by_plant == {"PL1": Decimal(0)}  # PL2 has no affected line
    beyond = simulate(data, 0, {("EV01", "L01"): 2, ("EV01", "L02"): 2})
    assert beyond.scrap == {("EV01", "PL1"): Decimal(0)}  # L02's last batch is 1
    both = simulate(data, 0, {("EV01", "L01"): 2, ("EV01", "L02"): 1})
    assert both.end_usable == {("EV01", "PL1"): 99}  # only L01 batch 1 took one
    assert both.scrap == {("EV01", "PL1"): Decimal("247.50")}


def test_fixed_rule_switches_at_safety_stock_never_before_notice() -> None:
    batches = [("L01", n, n - 1, 1) for n in range(1, 11)]
    data = make_data(
        batches=batches,
        stock={("PRT1", "PL1"): pos(8, safety=5)},
        events=[event(notice=2)],
    )
    # usable at the start of batches 1..4: 8, 7, 6, 5 -> switches at batch 4
    assert fixed_rule(data, 0).switches == {("EV01", "L01"): 4}
    low = make_data(
        batches=batches,
        stock={("PRT1", "PL1"): pos(3, safety=5)},  # below safety from day 1
        events=[event(notice=2)],
    )
    assert fixed_rule(low, 0).switches == {("EV01", "L01"): 3}  # first on day 2
    high = make_data(
        batches=batches,
        stock={("PRT1", "PL1"): pos(100, safety=5)},
        events=[event(notice=2)],
    )
    r = fixed_rule(high, 0)
    assert r.switches == {("EV01", "L01"): None}
    assert r.scrap == {("EV01", "PL1"): Decimal(0)}


def test_events_without_a_substitute_are_not_tracked() -> None:
    no_sub = Event("EV02", "PRT2", 0, 0, Decimal("1.00"), None)
    data = make_data(
        batches=[("L01", 1, 0, 5)],
        stock={("PRT1", "PL1"): pos(10), ("PRT2", "PL1"): pos(0)},
        events=[event(), no_sub],
        use={"PRD1": {"PRT1": ONE, "PRT2": ONE}},
    )
    r = simulate(data, 0)
    assert r.stopped == {"L01": 0}
    assert set(r.switches) == {("EV01", "L01")}
    assert affected_lines(data, "EV02") == ["L01"]


def test_missing_none_and_late_switch_all_mean_never() -> None:
    data = make_data(
        batches=[("L01", n, n - 1, 1) for n in range(1, 4)],
        stock={("PRT1", "PL1"): pos(10)},
        events=[event(notice=0, lead=0)],
    )
    base = simulate(data, 0, {})
    for plan in ({("EV01", "L01"): None}, {("EV01", "L01"): 4}):
        r = simulate(data, 0, plan)
        assert (r.stopped, r.end_usable, r.scrap) == (
            base.stopped,
            base.end_usable,
            base.scrap,
        )
    with pytest.raises(ValueError, match="not affected"):
        simulate(data, 0, {("EV01", "L09"): 1})


def test_affected_and_pre_notice_only_lines() -> None:
    data = make_data(
        lines=(("L01", "PL1", 8), ("L02", "PL1", 8), ("L03", "PL1", 8)),
        batches=[("L01", 1, 5, 1), ("L02", 1, 1, 1), ("L03", 1, 9, 1)],
        stock={("PRT1", "PL1"): pos(10)},
        events=[event(notice=4)],
        use={"PRD1": {"PRT1": ONE}},
    )
    assert affected_lines(data, "EV01") == ["L01", "L03"]
    assert pre_notice_only_lines(data, "EV01") == ["L02"]


def test_clone_is_independent_of_the_original() -> None:
    data = make_data(
        batches=[("L01", n, n - 1, 2) for n in range(1, 11)],
        stock={("PRT1", "PL1"): pos(12)},
        events=[event(notice=0, lead=3)],
    )
    plan = {("EV01", "L01"): 8}
    sim = Simulation(data, 0, plan)
    sim.run_until(3)
    assert sim.next_day == 3 and sim.next_batch_no("L01") == 4
    twin = sim.clone()
    twin.set_switch("EV01", "L01", 4)
    twin.run_to_end()
    assert sim.next_day == 3 and sim.usable("EV01", "PL1") == 6
    assert sim.switches == {("EV01", "L01"): 8}
    sim.run_to_end()
    assert sim.result() == simulate(data, 0, plan)
    assert twin.result() != sim.result()
    assert twin.result().end_usable == {("EV01", "PL1"): 6}
    with pytest.raises(ValueError, match="in order"):
        Simulation(data, 0).run_day(1)
    with pytest.raises(ValueError, match="run all 90 days"):
        Simulation(data, 0).result()


def test_clone_can_assume_another_scenario_and_arrival() -> None:
    data = make_data(
        batches=[("L01", n, n - 1, 1) for n in range(1, 6)],
        stock={("PRT1", "PL1"): pos(100)},
        events=[event(notice=0, lead=1)],
        scenarios=2,
        delays={(1, "EV01"): 3},  # really arrives day 4 in scenario 1
    )
    sim = Simulation(data, 1, {("EV01", "L01"): 2})
    sim.run_until(1)
    guess = sim.clone(scenario_id=0, arrival_days={"EV01": 1})
    guess.run_to_end()
    assert guess.result().stopped == {"L01": 0}  # expected arrival, no delay
    sim.run_to_end()
    assert sim.result().stopped == {"L01": 3}  # batches 2-4 wait for day 4


def test_summarise_counts_pairs_and_compares_scrap() -> None:
    data = make_data(
        lines=(("L01", "PL1", 8), ("L02", "PL2", 6)),
        batches=[("L01", 1, 0, 1), ("L01", 2, 5, 1), ("L02", 1, 0, 20)],
        stock={("PRT1", "PL1"): pos(10, safety=10), ("PRT1", "PL2"): pos(10)},
        events=[event(notice=0, lead=3, cost="1.00")],
        scenarios=2,
    )
    plan = {("EV01", "L01"): 2, ("EV01", "L02"): None}
    plan_runs = [simulate(data, s, plan) for s in range(2)]
    fixed_runs = [fixed_rule(data, s) for s in range(2)]
    # fixed: L01 switches at batch 1 (usable 10 <= 10) before arrival -> stops
    assert fixed_runs[0].switches[("EV01", "L01")] == 1
    s = summarise(plan_runs, fixed_runs)
    assert (s.scenarios, s.pairs, s.zero_stop_pairs) == (2, 4, 2)  # L02 stops
    assert (s.event_pairs, s.event_zero_stop_pairs) == (4, 2)
    assert s.scrap_plan == Decimal(18) and s.scrap_fixed == Decimal(20)
    assert not s.scrap_ok and not s.stoppage_ok and not s.passed
    assert s.stoppage_hours_plan == 12 and s.stoppage_hours_fixed == 2 * (8 + 6)
    with pytest.raises(ValueError, match="different scenarios"):
        summarise(plan_runs, fixed_runs[:1])


# ------------------------------------------------- the generator cross-check


@dataclass
class Generated:
    gen: ModuleType
    ctx: dict[str, Any]
    data_dir: Path
    tables: dict[str, list[dict[str, str]]]
    meta: dict[str, Any]
    key: dict[str, Any]
    data: SimData


def load_generator() -> ModuleType:
    if not GENERATOR.exists():
        pytest.skip("data/generate.py is missing: no generator to cross-check")
    spec = importlib.util.spec_from_file_location("s4_generate", GENERATOR)
    assert spec is not None and spec.loader is not None
    module = importlib.util.module_from_spec(spec)
    sys.modules["s4_generate"] = module  # dataclasses look the module up
    spec.loader.exec_module(module)
    return module


def generate(gen: ModuleType, seed: int, out: Path) -> dict[str, Any]:
    """Run the generator, capturing its internal state (build() returns only
    the output tables)."""
    seen: list[dict[str, Any]] = []
    original = gen.tables

    def spy(ctx: dict[str, Any]) -> Any:
        seen.append(ctx)
        return original(ctx)

    with pytest.MonkeyPatch.context() as mp:
        mp.setattr(gen, "tables", spy)
        gen.generate(seed, out)
    return seen[-1]


def read_tables(data_dir: Path) -> dict[str, list[dict[str, str]]]:
    out = {}
    for name in TABLES:
        with (data_dir / f"{name}.csv").open(encoding="utf-8", newline="") as f:
            out[name] = list(csv.DictReader(f))
    return out


def key_substitutes(
    key: dict[str, Any], tables: dict[str, list[dict[str, str]]]
) -> dict[str, Substitute | None]:
    lead = {r["part_id"]: int(r["lead_time_days"]) for r in tables["parts_catalogue"]}
    return {
        r["event_id"]: Substitute(
            r["correct_substitute"],
            lead[r["correct_substitute"]],
            to_bool(r["needs_recert"]),
        )
        if r["correct_substitute"]
        else None
        for r in key["records"]["events"]
    }


@pytest.fixture(scope="module")
def seed42(tmp_path_factory: pytest.TempPathFactory) -> Iterator[Generated]:
    gen = load_generator()
    out = tmp_path_factory.mktemp("seed42")
    ctx = generate(gen, 42, out)
    tables = read_tables(out)
    meta = json.loads((out / "meta.json").read_text(encoding="utf-8"))
    key = json.loads((out / "_key" / "answer_key.json").read_text(encoding="utf-8"))
    data = build_sim_data(tables, meta, key_substitutes(key, tables))
    yield Generated(gen, ctx, out, tables, meta, key, data)
    sys.modules.pop("s4_generate", None)


def gen_events(g: Generated) -> dict[str, Any]:
    """event_id -> the generator's Event, for events with a substitute."""
    return {e.event_id: e for e in g.ctx["events"] if e.winner is not None}


def compare(g: Generated, ours: ScenarioResult, theirs: dict[str, Any]) -> list[str]:
    """Differences between our ScenarioResult and the generator's simulate()."""
    idx = {e.idx: e.event_id for e in g.ctx["events"]}
    diffs = []
    if ours.stopped != theirs["stopped"]:
        diffs.append(f"stopped {ours.stopped} != {theirs['stopped']}")
    usable = {(idx[i], plant): n for (i, plant), n in theirs["usable"].items()}
    if ours.end_usable != usable:
        diffs.append(f"usable {ours.end_usable} != {usable}")
    switched = {(idx[i], lid): bn for (i, lid), bn in theirs["switch"].items()}
    ours_switched = {k: v for k, v in ours.switches.items() if v is not None}
    if ours_switched != {k: v for k, v in switched.items() if v is not None}:
        diffs.append(f"switches {ours_switched} != {switched}")
    return diffs


def test_affected_lines_and_arrival_match_the_generator(seed42: Generated) -> None:
    events = gen_events(seed42)
    assert set(events) == {
        eid for eid, e in seed42.data.events.items() if e.substitute is not None
    }
    for eid, e in events.items():
        ours = seed42.data.events[eid]
        assert affected_lines(seed42.data, eid) == e.lines
        assert expected_arrival_day(ours, seed42.data.recert_days) == e.expected_arrival
        for s in seed42.data.scenario_ids:
            assert arrival_day(
                ours, seed42.data.recert_days, seed42.data.delays[(s, eid)]
            ) == e.arrival(s)


def test_fixed_rule_matches_the_generator_in_every_scenario(seed42: Generated) -> None:
    scenarios = seed42.data.scenario_ids
    bad = {}
    for s in scenarios:
        diffs = compare(
            seed42,
            fixed_rule(seed42.data, s),
            seed42.gen.simulate(seed42.ctx, s, "fixed"),
        )
        if diffs:
            bad[s] = diffs
    print(f"\nfixed rule: {len(scenarios) - len(bad)}/{len(scenarios)} scenarios match")
    assert len(scenarios) == 50
    assert not bad, bad


def test_cutoff_plan_matches_the_generator_in_every_scenario(seed42: Generated) -> None:
    cutoffs = seed42.key["records"]["cutoffs"]
    plan = {(c["event_id"], c["line_id"]): c["best_switch_batch_no"] for c in cutoffs}
    idx = {e.event_id: e.idx for e in seed42.ctx["events"]}
    gen_plan = {(idx[eid], lid): bn for (eid, lid), bn in plan.items()}
    scenarios = seed42.data.scenario_ids
    bad = {}
    for s in scenarios:
        ours = simulate(seed42.data, s, plan)
        diffs = compare(seed42, ours, seed42.gen.simulate(seed42.ctx, s, gen_plan))
        if diffs:
            bad[s] = diffs
        if s == 0:
            assert all(n == 0 for n in ours.stopped.values())
    print(f"\ncutoffs: {len(scenarios) - len(bad)}/{len(scenarios)} scenarios match")
    assert not bad, bad


def best_switch(data: SimData, event_id: str, line_id: str) -> int:
    """The cutoff search (SCHEMA 7, C4 default), one event at a time in
    scenario 0: zero stoppage on the line, then least scrap, then earliest."""
    ev = data.events[event_id]
    bs = data.batches[line_id]
    first = first_batch_on_or_after(bs, expected_arrival_day(ev, data.recert_days))
    plant = data.lines[line_id].plant_id
    best: tuple[tuple[bool, Decimal, int], int] | None = None
    for k in range(first, last_batch_no(bs) + 2):
        r = simulate(data, 0, {(event_id, line_id): k}, only=[event_id])
        rank = (r.stopped[line_id] > 0, r.scrap[(event_id, plant)], k)
        if best is None or rank < best[0]:
            best = (rank, k)
    assert best is not None
    return best[1]


def test_all_cutoffs_are_reproduced(seed42: Generated) -> None:
    cutoffs = seed42.key["records"]["cutoffs"]
    got = {
        (c["event_id"], c["line_id"]): best_switch(
            seed42.data, c["event_id"], c["line_id"]
        )
        for c in cutoffs
    }
    want = {(c["event_id"], c["line_id"]): c["best_switch_batch_no"] for c in cutoffs}
    same = sum(got[k] == want[k] for k in want)
    print(f"\ncutoffs reproduced: {same}/{len(want)}")
    assert len(want) == 13
    assert got == want


def test_store_rows_and_csv_rows_build_the_same_simdata(seed42: Generated) -> None:
    store = Store()
    store.load_dir(seed42.data_dir)
    rows = {name: store.query(f"SELECT * FROM raw.{name}") for name in TABLES}
    assert isinstance(rows["schedule"][0]["date"], date)  # DuckDB typed it
    subs = key_substitutes(seed42.key, seed42.tables)
    from_store = build_sim_data(rows, store.meta, subs)
    assert from_store == seed42.data
    assert repr(from_store) == repr(seed42.data)  # same Decimal digits, same order


@pytest.mark.parametrize("seed", [42, 7, 123])
def test_report_lines_using_the_part_only_before_notice(
    seed: int, tmp_path: Path
) -> None:
    gen = load_generator()
    try:
        generate(gen, seed, tmp_path)
    finally:
        sys.modules.pop("s4_generate", None)
    tables = read_tables(tmp_path)
    meta = json.loads((tmp_path / "meta.json").read_text(encoding="utf-8"))
    data = build_sim_data(tables, meta, {})
    found = {eid: pre_notice_only_lines(data, eid) for eid in data.events}
    found = {eid: lids for eid, lids in found.items() if lids}
    print(f"\nseed {seed}: {len(found)} events with pre-notice-only lines {found}")
    for eid, ev in data.events.items():
        using = {
            lid
            for lid, bs in data.batches.items()
            if any(ev.part_id in data.use[b.product_id] for b in bs)
        }
        assert set(affected_lines(data, eid)) | set(found.get(eid, [])) == using
