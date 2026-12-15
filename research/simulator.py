"""The 50-scenario replay, shared by research (block 9, block 10) and eval.

Reuses the independent checker's simulator (research/tools/check_gen.py:
Checker.simulate / scrap / hours, statement "Simulation rules") unchanged. Only
the loading differs: Replay reads the data tables, NOT the answer key, and takes
the substitutes to replay with from the caller (our block 8 events, or the key's
substitutes when eval scores like the judges do).

    replay = Replay(Path("data/out/s42"), substitutes_from_events(choose_events))
    fixed = replay.fixed_rule()                       # baseline
    ours = replay.replay(plan_from_switches(switch_records))
    ours.scrap, ours.hours, ours.zero_share, ours.passes_against(fixed)

A plan is {(event_id, line_id): switch_batch_no or None}; pass one plan for every
scenario ("optimise once") or {scenario_id: plan} for per-scenario plans (block 10's
re-planned switch points).

Durable replay: pass `checkpoints=Checkpoints(folder)` and each finished scenario
is saved; a rerun restores those and replays only the rest (eval: --no-checkpoint
turns it off). check_moves() is the independent move-limit check (eval and
research/block_10).
"""

from __future__ import annotations

import hashlib
import json
from collections import Counter, defaultdict
from collections.abc import Callable, Iterable, Mapping
from dataclasses import dataclass, field
from datetime import date
from decimal import Decimal
from pathlib import Path
from typing import Any, cast

from research.tools.check_gen import (
    BINDING_COLUMNS,
    HORIZON,
    N_SCENARIOS,
    Answer,
    Checker,
    Plan,
)

MAX_MOVE_PER_DAY = 3  # statement: per (event, line, scenario), per day
SCRAP_SHARE_TO_PASS = Decimal("0.5")  # scrap <= half the fixed rule's
ZERO_SHARE_TO_PASS = 0.9  # zero stoppage in >= 90% of scenario x line pairs


@dataclass
class ReplayResult:
    scrap: Decimal = Decimal(0)
    hours: int = 0
    pairs: int = 0
    zero_pairs: int = 0
    per_scenario: dict[int, tuple[Decimal, int]] = field(default_factory=dict)
    # (scenario x line pairs, of them with zero stoppage) per scenario
    per_scenario_pairs: dict[int, tuple[int, int]] = field(default_factory=dict)
    computed: list[int] = field(default_factory=list)  # replayed now, not restored
    restored: list[int] = field(default_factory=list)  # taken from a checkpoint

    @property
    def zero_share(self) -> float:
        return self.zero_pairs / self.pairs if self.pairs else 1.0

    def passes_against(self, fixed: ReplayResult) -> bool:
        return self.scrap_ok(fixed) and self.zero_share >= ZERO_SHARE_TO_PASS

    def scrap_ok(self, fixed: ReplayResult) -> bool:
        if fixed.scrap == 0:
            return self.scrap == 0
        return self.scrap <= SCRAP_SHARE_TO_PASS * fixed.scrap

    def add(self, s: int, scrap: Decimal, hours: int, pairs: int, zero: int) -> None:
        self.per_scenario[s] = (scrap, hours)
        self.per_scenario_pairs[s] = (pairs, zero)
        self.scrap += scrap
        self.hours += hours
        self.pairs += pairs
        self.zero_pairs += zero


class Checkpoints:
    """Durable replay: one small JSON file per finished scenario, so a stopped
    replay resumes where it stopped. Files live under
    <folder>/<fingerprint>/s<n>.json; the fingerprint hashes the data files
    (name, size, mtime), the substitutes, the plan and the label, so a changed
    input never reuses an old result."""

    def __init__(self, folder: Path) -> None:
        self.folder = folder

    def place(self, replay: Replay, label: str, plan: object) -> Path:
        data = sorted(
            (p.name, p.stat().st_size, p.stat().st_mtime_ns)
            for p in replay.data_dir.glob("*")
            if p.is_file()
        )
        blob = json.dumps(
            [str(replay.data_dir), data, sorted(replay.subs.items()), label, plan],
            default=str,
            sort_keys=True,
        )
        return self.folder / hashlib.sha256(blob.encode()).hexdigest()[:20]

    @staticmethod
    def load(place: Path, s: int) -> tuple[Decimal, int, int, int] | None:
        path = place / f"s{s}.json"
        if not path.exists():
            return None
        d = json.loads(path.read_text(encoding="utf-8"))
        return Decimal(d["scrap"]), int(d["hours"]), int(d["pairs"]), int(d["zero"])

    @staticmethod
    def save(
        place: Path, s: int, scrap: Decimal, hours: int, pairs: int, zero: int
    ) -> None:
        place.mkdir(parents=True, exist_ok=True)
        tmp = place / f"s{s}.json.tmp"
        tmp.write_text(
            json.dumps(
                {"scrap": str(scrap), "hours": hours, "pairs": pairs, "zero": zero}
            ),
            encoding="utf-8",
        )
        tmp.replace(place / f"s{s}.json")  # atomic: a stop never leaves half a file


AfterEach = Callable[[int], None]


class Replay(Checker):
    """Checker with data-only loading; simulate(), scrap(), hours() inherited."""

    def __init__(self, data_dir: Path, substitutes: Mapping[str, tuple[str, bool]]):
        super().__init__(data_dir)
        self.data_dir = data_dir.resolve()
        self.subs = dict(substitutes)
        self.t = {name: self.read(name)[1] for name in BINDING_COLUMNS}
        meta: dict[str, Any] = json.loads(
            (data_dir / "meta.json").read_text(encoding="utf-8")
        )
        self.as_of = date.fromisoformat(meta["as_of_date"])
        self.recert_days = int(meta["params"]["recert_days"])
        self.check_sizes()  # builds lines, products, catalogue, use, schedule, events
        self.stock = {
            (r["part_id"], r["plant_id"]): {
                k: int(v) for k, v in r.items() if k not in ("part_id", "plant_id")
            }
            for r in self.t["stock"]
        }
        self.delays: dict[str, dict[int, int]] = defaultdict(dict)
        for r in self.t["scenario_delays"]:
            self.delays[r["event_id"]][int(r["scenario_id"])] = int(
                r["supplier_delay_days"]
            )
        self.affected = {}  # same rule as Checker.check_answers
        for eid, e in self.events.items():
            prods = self.products_with(e["part_id"])
            notice = self.day(e["notice_date"])
            self.affected[eid] = sorted(
                lid
                for lid, bs in self.sched.items()
                if any(b[0] >= notice and b[2] in prods for b in bs)
            )
        self.ans = {}
        for eid, (sub, recert) in substitutes.items():
            lead = int(self.cat[sub]["lead_time_days"]) + (
                self.recert_days if recert else 0
            )
            qual = (Decimal(self.cat[sub]["unit_cost"]), lead, sub, recert)
            self.ans[eid] = Answer(self.events[eid]["part_id"], set(), [qual], set(), 0)
        self.with_sub = sorted(self.ans)

    def replay(
        self,
        plan: Plan | Mapping[int, Plan],
        scenarios: Iterable[int] = range(N_SCENARIOS),
        checkpoints: Checkpoints | None = None,
        after_each: AfterEach | None = None,
    ) -> ReplayResult:
        """Replay every scenario with the plan(s); totals over scenarios."""
        per_scenario = _per_scenario(plan)
        label = _plan_label(plan)
        return self._run(
            label,
            lambda s: self.simulate(s, per_scenario(s)),
            scenarios,
            checkpoints,
            after_each,
        )

    def fixed_rule(
        self,
        scenarios: Iterable[int] = range(N_SCENARIOS),
        checkpoints: Checkpoints | None = None,
        after_each: AfterEach | None = None,
    ) -> ReplayResult:
        """Statement baseline: switch at the first batch on/after notice_date at
        whose start usable old stock <= safety_stock; else never."""
        return self._run(
            "fixed rule",
            lambda s: self.simulate(s, {}, fixed=True),
            scenarios,
            checkpoints,
            after_each,
        )

    def _run(
        self,
        label: str,
        simulate: Callable[
            [int], tuple[Counter[str], dict[tuple[str, str], int], Plan]
        ],
        scenarios: Iterable[int],
        checkpoints: Checkpoints | None,
        after_each: AfterEach | None,
    ) -> ReplayResult:
        """after_each(s) runs after each scenario REPLAYED now (not restored)."""
        result = ReplayResult()
        place = None if checkpoints is None else checkpoints.place(self, label, None)
        for s in scenarios:
            got = None if place is None else Checkpoints.load(place, s)
            if got is not None:
                result.add(s, *got)
                result.restored.append(s)
                continue
            stopped, usable, switch = simulate(s)
            scrap, hours = self.scrap(usable, switch), self.hours(stopped)
            zero = sum(v == 0 for v in stopped.values())
            result.add(s, scrap, hours, len(stopped), zero)
            result.computed.append(s)
            if place is not None:
                Checkpoints.save(place, s, scrap, hours, len(stopped), zero)
            if after_each is not None:
                after_each(s)
        return result


def _plan_label(plan: Plan | Mapping[int, Plan]) -> str:
    """A stable text of the plan(s), for the checkpoint fingerprint."""
    return json.dumps(
        sorted((str(k), str(v)) for k, v in _flat(plan)), separators=(",", ":")
    )


def _flat(plan: Plan | Mapping[int, Plan]) -> list[tuple[object, object]]:
    if plan and all(isinstance(k, int) for k in plan):
        by_s = cast(Mapping[int, Plan], plan)
        return [((s, *k), v) for s, p in by_s.items() for k, v in p.items()]
    return list(cast(Plan, plan).items())


def _per_scenario(plan: Plan | Mapping[int, Plan]) -> Any:
    if plan and all(isinstance(k, int) for k in plan):
        by_s: Mapping[int, Plan] = plan  # type: ignore[assignment]
        return lambda s: by_s.get(s, {})
    return lambda _s: plan


def substitutes_from_events(
    events: Iterable[Mapping[str, Any]],
) -> dict[str, tuple[str, bool]]:
    """{event_id: (substitute, needs_recert)} from results events records."""
    return {
        str(e["event_id"]): (str(e["substitute"]), bool(e["needs_recert"]))
        for e in events
        if e.get("substitute")
    }


def plan_from_switches(
    switches: Iterable[Mapping[str, Any]],
) -> dict[int, Plan]:
    """{scenario_id: {(event_id, line_id): switch_batch_no}} from switches records."""
    plans: dict[int, Plan] = defaultdict(dict)
    for r in switches:
        plans[int(r["scenario_id"])][(str(r["event_id"]), str(r["line_id"]))] = r[
            "switch_batch_no"
        ]
    return dict(plans)


def check_moves(
    replay: Replay,
    records: Iterable[Mapping[str, Any]],
    start: Iterable[Mapping[str, Any]] | None = None,
) -> list[str]:
    """Independent limit check of switches records (statement "Approval and
    limits" + SCHEMA §8 / C5). Per record: the first from = the plan before day 1
    (when `start`, the switches records before re-planning, is given); each later
    from = the previous to; to never null and != from; dates in days 1-90, in
    order; per date the sum of |to - from| <= 3 (null from = last batch_no + 1);
    to >= the first batch on/after the substitute's EXPECTED arrival; to (and from
    when not null) >= the first batch dated on/after the move date; final = the
    last to. Arrival uses the Replay's substitutes (the key's in eval, as the
    judges do); records of events without one are not replayed, so not checked.
    Returns one line per broken rule (empty = all moves within limits)."""
    plan = (
        None
        if start is None
        else {
            (r["event_id"], r["line_id"], r["scenario_id"]): r["switch_batch_no"]
            for r in start
        }
    )
    broken = []
    for r in records:
        e, x, s = r["event_id"], r["line_id"], r["scenario_id"]
        if e not in replay.ans or x not in replay.sched:
            continue
        last = replay.last_batch(x)
        floor = replay.first_batch_on_or_after(x, replay.arrival(e, s, expected=True))
        moves = r["moves"]
        point = (
            plan.get((e, x, s))
            if plan is not None
            else (moves[0]["from_batch"] if moves else r["switch_batch_no"])
        )
        per_day: dict[int, int] = defaultdict(int)
        prev_day = -1
        for m in moves:
            d = replay.day(str(m["date"]))
            frm, to = m["from_batch"], m["to_batch"]
            unrun = replay.first_batch_on_or_after(x, d)
            eff = last + 1 if frm is None else frm
            per_day[d] += abs(to - eff) if to is not None else 0
            problems = [
                (frm != point, "from is not the current point"),
                (to is None or to == frm, "to null or equal to from"),
                (not 0 <= d < HORIZON or d < prev_day, "date out of range/order"),
                (per_day[d] > MAX_MOVE_PER_DAY, "more than 3 batches in a day"),
                (to is not None and to < floor, "before the expected-arrival batch"),
                (to is not None and to < unrun, "to a batch that has run"),
                (frm is not None and frm < unrun, "from a batch that has run"),
            ]
            broken += [
                f"{e}/{x}/s{s} {m['date']}: {why}" for bad, why in problems if bad
            ]
            point, prev_day = to, d
        if r["switch_batch_no"] != point:
            broken.append(f"{e}/{x}/s{s}: final is not the last move's to")
    return broken


def substitutes_from_key(
    key_events: Iterable[Mapping[str, Any]],
) -> dict[str, tuple[str, bool]]:
    """{event_id: (correct_substitute, needs_recert)} from the answer key's events:
    what the judges replay with (research and eval only, never in a block)."""
    return {
        str(e["event_id"]): (str(e["correct_substitute"]), bool(e["needs_recert"]))
        for e in key_events
        if e.get("correct_substitute")
    }
