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
"""

from __future__ import annotations

import json
from collections import defaultdict
from collections.abc import Iterable, Mapping
from dataclasses import dataclass, field
from datetime import date
from decimal import Decimal
from pathlib import Path
from typing import Any

from research.tools.check_gen import (
    BINDING_COLUMNS,
    N_SCENARIOS,
    Answer,
    Checker,
    Plan,
)

SCRAP_SHARE_TO_PASS = Decimal("0.5")  # scrap <= half the fixed rule's
ZERO_SHARE_TO_PASS = 0.9  # zero stoppage in >= 90% of scenario x line pairs


@dataclass
class ReplayResult:
    scrap: Decimal = Decimal(0)
    hours: int = 0
    pairs: int = 0
    zero_pairs: int = 0
    per_scenario: dict[int, tuple[Decimal, int]] = field(default_factory=dict)

    @property
    def zero_share(self) -> float:
        return self.zero_pairs / self.pairs if self.pairs else 1.0

    def passes_against(self, fixed: ReplayResult) -> bool:
        scrap_ok = (
            self.scrap == 0
            if fixed.scrap == 0
            else self.scrap <= SCRAP_SHARE_TO_PASS * fixed.scrap
        )
        return scrap_ok and self.zero_share >= ZERO_SHARE_TO_PASS


class Replay(Checker):
    """Checker with data-only loading; simulate(), scrap(), hours() inherited."""

    def __init__(self, data_dir: Path, substitutes: Mapping[str, tuple[str, bool]]):
        super().__init__(data_dir)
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
    ) -> ReplayResult:
        """Replay every scenario with the plan(s); totals over scenarios."""
        result = ReplayResult()
        per_scenario = _per_scenario(plan)
        for s in scenarios:
            stopped, usable, switch = self.simulate(s, per_scenario(s))
            scrap, hours = self.scrap(usable, switch), self.hours(stopped)
            result.per_scenario[s] = (scrap, hours)
            result.scrap += scrap
            result.hours += hours
            result.pairs += len(stopped)
            result.zero_pairs += sum(v == 0 for v in stopped.values())
        return result

    def fixed_rule(self, scenarios: Iterable[int] = range(N_SCENARIOS)) -> ReplayResult:
        """Statement baseline: switch at the first batch on/after notice_date at
        whose start usable old stock <= safety_stock; else never."""
        result = ReplayResult()
        for s in scenarios:
            stopped, usable, switch = self.simulate(s, {}, fixed=True)
            scrap, hours = self.scrap(usable, switch), self.hours(stopped)
            result.per_scenario[s] = (scrap, hours)
            result.scrap += scrap
            result.hours += hours
            result.pairs += len(stopped)
            result.zero_pairs += sum(v == 0 for v in stopped.values())
        return result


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
