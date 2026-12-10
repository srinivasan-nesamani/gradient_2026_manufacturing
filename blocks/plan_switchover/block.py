"""Plan the switch batch per approved substitute and affected line, before day 1.

Uses normal use only (scenario 0: multiplier 1, no defects; nothing about the
scenarios is known before day 1). For each event with a substitute it replays
the old part's stock as the judges do and picks, per affected line, the batch
from which the line uses the substitute: the latest batch the old stock still
covers (least scrap, no stoppage), never before the first batch dated on or
after the substitute's EXPECTED arrival.

Copied, not imported, from research/tools/check_gen.py (the independent
checker; statement "Simulation rules"): batch_need (same operations and
rounding), first_batch_on_or_after, the replay (Checker.simulate) and the
scenario-0 cutoff search (also generate.compute_cutoffs). One deliberate change:
candidates rank by the NUMBER of stopped batches, not just "any stoppage". When a
stoppage-free batch exists this picks the same batch; when the substitute
arrives after the old stock runs out, it switches at the arrival batch (fewest
stopped batches) instead of never.

Inputs, field for field from upstream:
  events:     $choose.events      (choose_substitute; events without a substitute skipped)
  where_used: $where_used.events  (trace_where_used; the affected lines)
"""

from __future__ import annotations

import math
from collections import Counter, defaultdict
from dataclasses import dataclass
from datetime import date, timedelta
from decimal import ROUND_HALF_EVEN, ROUND_HALF_UP, Decimal
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field

from contract.block import Block, BlockContext, BlockResult
from contract.scoring import Evidence

Q6 = Decimal("0.000001")
ROUNDING = {"ROUND_HALF_EVEN": ROUND_HALF_EVEN, "ROUND_HALF_UP": ROUND_HALF_UP}
NORMAL_MULTIPLIER, NORMAL_DEFECTS = Decimal(1), Decimal(0)  # scenario 0

Plan = dict[tuple[str, str], int | None]  # (event_id, line_id) -> switch batch
Batch = tuple[int, int, str, int]  # (day, batch_no, product_id, batch_qty)


# ---------------------------------------------------------------- input models
# choose_substitute's output records, copied field for field.
class RejectedCandidate(BaseModel):
    part_id: str
    failed_spec: str


class AgentSummary(BaseModel):
    checked_parts: list[str]
    verdict: Literal["confirm", "concern"] | None
    concern_parts: list[str]
    stop: str
    steps: int
    tool_calls: list[str]
    cost_usd: float


class ChosenEvent(BaseModel):
    event_id: str
    substitute: str | None
    needs_recert: bool
    rejected: list[RejectedCandidate]
    evidence: list[Evidence]
    decided_by: Literal["code", "agent", "person"]
    status: Literal["ok", "needs_person"]
    reasons: list[str]
    agent: AgentSummary | None = None


# trace_where_used's event shape, copied field for field.
class ProductUse(BaseModel):
    product_id: str
    depth: int
    affected: bool


class AffectedLine(BaseModel):
    line_id: str
    plant_id: str
    first_batch_no: int
    batches: int


class EventTrace(BaseModel):
    event_id: str
    part_id: str
    from_date: date
    products: list[ProductUse]
    lines: list[AffectedLine]
    required_certifications: list[str]
    batches: int
    problems: list[str]


class PlanSwitchoverInput(BaseModel):
    model_config = ConfigDict(extra="forbid")

    events: list[ChosenEvent]
    where_used: list[EventTrace]


# ---------------------------------------------------------------- output models
class Move(BaseModel):
    date: date
    from_batch: int | None
    to_batch: int


class SwitchRecord(BaseModel):
    """One results.json switches record (SCHEMA §8)."""

    event_id: str
    line_id: str
    scenario_id: int
    switch_batch_no: int | None
    moves: list[Move]
    evidence: list[Evidence]


class LinePlan(BaseModel):
    """One kpi.switch_plan row."""

    event_id: str
    plant_id: str
    line_id: str
    switch_batch_no: int | None
    earliest_batch_no: int
    runout_batch_no: int | None
    runout_date: date | None
    expected_scrap_units: int
    expected_scrap_usd: Decimal
    expected_stopped_batches: int
    expected_stopped_hours: int
    days_of_cover: Decimal | None
    safe_window_batches: int
    reason: str


class PlannedSwitch(BaseModel):
    """The shape draft_change_notice (block 12) reads."""

    event_id: str
    line_id: str
    planned_switch_batch: int | None


class PlantQuantity(BaseModel):
    """The shape draft_purchase_order (block 13) reads."""

    event_id: str
    plant_id: str
    scenario_zero_need: int
    safety_stock_buffer: int


class PlanSwitchoverOutput(BaseModel):
    switches: list[SwitchRecord]
    plans: list[LinePlan]
    planned_switches: list[PlannedSwitch]
    plant_quantities: list[PlantQuantity]
    summary: str


class PlanSwitchoverSettings(BaseModel):
    model_config = ConfigDict(extra="forbid")

    margin_batches: int = Field(default=0, ge=0)
    horizon_days: int = Field(default=90, ge=1)
    rounding_mode: Literal["ROUND_HALF_EVEN", "ROUND_HALF_UP"] = "ROUND_HALF_EVEN"


# ---------------------------------------------------------------- copied rules
def batch_need(
    qty: int, use: Decimal, mult: Decimal, defect: Decimal, mode: str
) -> int:
    """Statement: qty x use x multiplier x (1 + defect), 6 decimals, then up.
    Copied exactly from check_gen.batch_need."""
    return math.ceil((Decimal(qty) * use * mult * (1 + defect)).quantize(Q6, mode))


@dataclass
class World:
    """Everything the replay needs, keyed like check_gen's Checker."""

    as_of: date
    horizon: int
    mode: str
    sched: dict[str, list[Batch]]  # line -> batches in batch_no order
    use: dict[str, dict[str, Decimal]]  # product -> part -> use per unit
    plant_of: dict[str, str]
    hours_of: dict[str, int]
    stock: dict[tuple[str, str], dict[str, int]]  # (part, plant) -> columns
    orig: dict[str, str]  # event -> old part
    notice: dict[str, int]  # event -> day
    last_delivery: dict[str, int]  # event -> day
    arrival: dict[str, int]  # event -> expected arrival day
    affected: dict[str, list[str]]  # event -> lines

    def last_batch(self, lid: str) -> int:
        return self.sched[lid][-1][1]

    def first_batch_on_or_after(self, lid: str, d: int) -> int:
        return next(
            (b[1] for b in self.sched[lid] if b[0] >= d), self.last_batch(lid) + 1
        )

    def date_of(self, lid: str, batch_no: int) -> date | None:
        day = next((b[0] for b in self.sched[lid] if b[1] == batch_no), None)
        return None if day is None else self.as_of + timedelta(days=day)


@dataclass
class Replay:
    stopped: Counter[str]  # line -> stopped batches
    first_stop: dict[str, int]  # line -> first stopped batch_no
    usable: dict[tuple[str, str], int]  # (event, plant) -> usable old at the end


def simulate(w: World, evs: list[str], plan: Plan) -> Replay:
    """Scenario 0 replay, copied from check_gen.Checker.simulate (no fixed rule,
    no delays: the plan uses the expected arrival). Also records each line's
    first stopped batch."""
    usable: dict[tuple[str, str], int] = {}
    by_line: dict[str, list[str]] = defaultdict(list)
    for e in evs:
        for lid in w.affected[e]:
            st = w.stock[(w.orig[e], w.plant_of[lid])]
            usable[(e, w.plant_of[lid])] = st["on_hand"] - st["quality_hold_qty"]
            by_line[lid].append(e)
    todo = sorted(
        (b[0], lid, b[1], b[2], b[3]) for lid in by_line for b in w.sched[lid]
    )
    stopped: Counter[str] = Counter(dict.fromkeys(by_line, 0))
    first_stop: dict[str, int] = {}
    i = 0
    for d in range(w.horizon):
        for e in evs:
            if w.last_delivery[e] == d:  # once per plant: stock is per plant
                for plant in sorted({w.plant_of[x] for x in w.affected[e]}):
                    usable[(e, plant)] += w.stock[(w.orig[e], plant)]["on_order"]
        while i < len(todo) and todo[i][0] == d:
            _, lid, bn, product, qty = todo[i]
            i += 1
            plant = w.plant_of[lid]
            ok, takes = True, []
            for e in by_line[lid]:
                use = w.use[product].get(w.orig[e])
                if use is None:
                    continue
                k = plan.get((e, lid))
                if k is not None and bn >= k:
                    ok &= d >= w.arrival[e]
                else:
                    n = batch_need(qty, use, NORMAL_MULTIPLIER, NORMAL_DEFECTS, w.mode)
                    ok &= usable[(e, plant)] >= n
                    takes.append(((e, plant), n))
            if ok:
                for k2, n in takes:
                    usable[k2] -= n
            else:
                stopped[lid] += 1
                first_stop.setdefault(lid, bn)
    return Replay(stopped, first_stop, usable)


def best_switch(
    w: World, e: str, x: str, others: Plan, cost: Decimal
) -> tuple[int, int]:
    """Scenario-0 cutoff search for line x (check_gen / generate.compute_cutoffs):
    batches from the first one on/after the expected arrival up to last + 1
    (= never); fewest stopped batches on x, then least scrap at its plant, then
    the earliest batch. `others` fixes the event's other lines. Returns
    (batch, stopped batches)."""
    last = w.last_batch(x)
    best: tuple[int, Decimal, int] | None = None
    for k in range(w.first_batch_on_or_after(x, w.arrival[e]), last + 2):
        plan = {**others, (e, x): k}
        r = simulate(w, [e], plan)
        scrap = r.usable[(e, w.plant_of[x])] * cost if k <= last else Decimal(0)
        rank = (r.stopped[x], scrap, k)
        if best is None or rank < best:
            best = rank
    assert best is not None
    return best[2], best[0]


# ---------------------------------------------------------------- loading
def _day(as_of: date, value: Any) -> int:
    d = value if isinstance(value, date) else date.fromisoformat(str(value))
    return (d - as_of).days


def _world(
    ctx: BlockContext,
    events: list[ChosenEvent],
    traces: dict[str, EventTrace],
    settings: PlanSwitchoverSettings,
) -> World:
    q = ctx.store.query
    as_of = date.fromisoformat(str(ctx.store.meta["as_of_date"]))
    recert_days = int(ctx.store.meta["params"]["recert_days"])
    affected = {
        e.event_id: sorted({x.line_id for x in traces[e.event_id].lines})
        for e in events
    }
    lines = sorted({x for ls in affected.values() for x in ls})
    sched: dict[str, list[Batch]] = defaultdict(list)
    products: set[str] = set()
    for r in q(
        "SELECT line_id, batch_no, date, product_id, batch_qty FROM clean.schedule "
        "WHERE list_contains(?, line_id) ORDER BY line_id, batch_no",
        [lines],
    ):
        sched[r["line_id"]].append(
            (
                _day(as_of, r["date"]),
                int(r["batch_no"]),
                r["product_id"],
                int(r["batch_qty"]),
            )
        )
        products.add(r["product_id"])
    use: dict[str, dict[str, Decimal]] = defaultdict(dict)
    for r in q(
        "SELECT product_id, part_id, use_per_unit FROM kpi.part_use "
        "WHERE list_contains(?, product_id)",
        [sorted(products)],
    ):
        use[r["product_id"]][r["part_id"]] = Decimal(r["use_per_unit"])
    line_rows = {
        r["line_id"]: r
        for r in q("SELECT line_id, plant_id, batch_hours FROM clean.lines")
    }
    stock = {
        (r["part_id"], r["plant_id"]): {
            k: int(r[k])
            for k in ("on_hand", "on_order", "quality_hold_qty", "safety_stock")
        }
        for r in q(
            "SELECT part_id, plant_id, on_hand, on_order, quality_hold_qty, safety_stock "
            "FROM clean.stock"
        )
    }
    disc = {
        r["event_id"]: r
        for r in q(
            "SELECT event_id, part_id, notice_date, last_delivery_date "
            "FROM clean.discontinuations"
        )
    }
    lead = {
        r["part_id"]: int(r["lead_time_days"])
        for r in q("SELECT part_id, lead_time_days FROM clean.parts_catalogue")
    }
    arrival = {}
    for e in events:
        assert e.substitute is not None
        days = lead[e.substitute] + (recert_days if e.needs_recert else 0)
        arrival[e.event_id] = _day(as_of, disc[e.event_id]["notice_date"]) + days
    return World(
        as_of=as_of,
        horizon=settings.horizon_days,
        mode=ROUNDING[settings.rounding_mode],
        sched=dict(sched),
        use=dict(use),
        plant_of={lid: r["plant_id"] for lid, r in line_rows.items()},
        hours_of={lid: int(r["batch_hours"]) for lid, r in line_rows.items()},
        stock=stock,
        orig={e.event_id: disc[e.event_id]["part_id"] for e in events},
        notice={
            e.event_id: _day(as_of, disc[e.event_id]["notice_date"]) for e in events
        },
        last_delivery={
            e.event_id: _day(as_of, disc[e.event_id]["last_delivery_date"])
            for e in events
        },
        arrival=arrival,
        affected=affected,
    )


# ---------------------------------------------------------------- planning
def _plan_event(
    w: World, e: str, cost: Decimal, margin: int
) -> tuple[Plan, dict[str, int]]:
    """Per plant, lines in line_id order; each line searched with the lines
    already decided fixed and the undecided ones at their earliest batch (so they
    keep the least old stock); lines at other plants never switch (as the key)."""
    lines = w.affected[e]
    earliest = {x: w.first_batch_on_or_after(x, w.arrival[e]) for x in lines}
    decided: Plan = {}
    for x in lines:
        others: Plan = {(e, y): w.last_batch(y) + 1 for y in lines if y != x}
        for y in lines:
            if y != x and w.plant_of[y] == w.plant_of[x]:
                others[(e, y)] = decided.get((e, y), earliest[y])
        k, _ = best_switch(w, e, x, others, cost)
        decided[(e, x)] = k
    plan: Plan = {}
    for x in lines:
        best = decided[(e, x)]
        assert best is not None
        if best > w.last_batch(x):
            plan[(e, x)] = None  # stock lasts (or no batch after arrival): no switch
        else:
            plan[(e, x)] = max(earliest[x], best - margin)
    return plan, earliest


def _need_from(w: World, e: str, lid: str, k: int | None) -> int:
    if k is None:
        return 0
    return sum(
        batch_need(qty, use, NORMAL_MULTIPLIER, NORMAL_DEFECTS, w.mode)
        for _, bn, product, qty in w.sched[lid]
        if bn >= k and (use := w.use[product].get(w.orig[e])) is not None
    )


class PlanSwitchover(Block[PlanSwitchoverInput, PlanSwitchoverOutput]):
    name = "plan_switchover"
    input_model = PlanSwitchoverInput
    output_model = PlanSwitchoverOutput
    settings_model = PlanSwitchoverSettings

    def run(
        self, inputs: PlanSwitchoverInput, ctx: BlockContext
    ) -> BlockResult[PlanSwitchoverOutput]:
        settings = PlanSwitchoverSettings.model_validate(ctx.settings)
        traces = {t.event_id: t for t in inputs.where_used}
        events = [e for e in inputs.events if e.substitute is not None]
        for chosen in inputs.events:
            if chosen.substitute is None:
                ctx.decide(
                    chosen.event_id,
                    "not planned",
                    "Rule: no substitute; nothing to plan",
                )
        missing = [c.event_id for c in events if c.event_id not in traces]
        if missing:
            raise ValueError(f"no where-used event for {', '.join(missing)}")
        plans: list[LinePlan] = []
        switches: list[SwitchRecord] = []
        planned: list[PlannedSwitch] = []
        quantities: list[PlantQuantity] = []
        if events:
            w = _world(ctx, events, traces, settings)
            cost = {
                r["part_id"]: Decimal(r["unit_cost"])
                for r in ctx.store.query(
                    "SELECT part_id, unit_cost FROM clean.parts_catalogue"
                )
            }
            scenario_ids = [
                int(r["scenario_id"])
                for r in ctx.store.query(
                    "SELECT DISTINCT scenario_id FROM clean.scenarios ORDER BY scenario_id"
                )
            ] or [0]
            for event in events:
                e = event.event_id
                old_cost = cost[w.orig[e]]
                plan, earliest = _plan_event(w, e, old_cost, settings.margin_batches)
                final = simulate(w, [e], plan)
                never = simulate(
                    w, [e], {(e, x): w.last_batch(x) + 1 for x in w.affected[e]}
                )
                for x in w.affected[e]:
                    plant = w.plant_of[x]
                    k = plan[(e, x)]
                    at_plant = [y for y in w.affected[e] if w.plant_of[y] == plant]
                    all_switched = all(plan[(e, y)] is not None for y in at_plant)
                    left = final.usable[(e, plant)] if all_switched else 0
                    stops = final.stopped[x]
                    runout = never.first_stop.get(x)
                    total_need = sum(_need_from(w, e, y, 1) for y in at_plant)
                    start = w.stock[(w.orig[e], plant)]
                    usable0 = start["on_hand"] - start["quality_hold_qty"]
                    cover = (
                        (Decimal(usable0) * w.horizon / total_need).quantize(
                            Decimal("0.1")
                        )
                        if total_need
                        else None
                    )
                    if k is None and stops == 0:
                        reason = "Old stock lasts the whole horizon: no switch needed"
                    elif k is None:
                        reason = (
                            "Substitute arrives after the last batch: line cannot "
                            f"switch; {stops} batch(es) stoppage expected"
                        )
                    elif stops:
                        reason = (
                            f"Substitute arrives after the old stock runs out: switch "
                            f"at the arrival batch {k}; {stops} batch(es) stoppage expected"
                        )
                    else:
                        reason = (
                            f"Last batch the old stock covers, from earliest batch "
                            f"{earliest[x]}"
                            + (
                                f", {settings.margin_batches} batch(es) margin"
                                if settings.margin_batches
                                else ""
                            )
                        )
                    plans.append(
                        LinePlan(
                            event_id=e,
                            plant_id=plant,
                            line_id=x,
                            switch_batch_no=k,
                            earliest_batch_no=earliest[x],
                            runout_batch_no=runout,
                            runout_date=None
                            if runout is None
                            else w.date_of(x, runout),
                            expected_scrap_units=left,
                            expected_scrap_usd=left * old_cost,
                            expected_stopped_batches=stops,
                            expected_stopped_hours=stops * w.hours_of[x],
                            days_of_cover=cover,
                            safe_window_batches=(
                                k - earliest[x] + 1
                                if k is not None and not stops
                                else 0
                            ),
                            reason=reason,
                        )
                    )
                    ctx.decide(
                        f"{e}/{x}",
                        str(k) if k is not None else "none",
                        f"Rule: {reason}",
                    )
                    evidence = [
                        Evidence(source="stock.csv", id=f"{w.orig[e]}|{plant}"),
                        Evidence(source="discontinuations.csv", id=e),
                    ]
                    if k is not None:
                        evidence.append(Evidence(source="schedule.csv", id=f"{x}|{k}"))
                    switches += [
                        SwitchRecord(
                            event_id=e,
                            line_id=x,
                            scenario_id=s,
                            switch_batch_no=k,
                            moves=[],
                            evidence=evidence,
                        )
                        for s in scenario_ids
                    ]
                    planned.append(
                        PlannedSwitch(event_id=e, line_id=x, planned_switch_batch=k)
                    )
                for plant in sorted({w.plant_of[x] for x in w.affected[e]}):
                    quantities.append(
                        PlantQuantity(
                            event_id=e,
                            plant_id=plant,
                            scenario_zero_need=sum(
                                _need_from(w, e, x, plan[(e, x)])
                                for x in w.affected[e]
                                if w.plant_of[x] == plant
                            ),
                            safety_stock_buffer=w.stock[(w.orig[e], plant)][
                                "safety_stock"
                            ],
                        )
                    )
        _write_switch_plan(ctx, plans)
        switches.sort(key=lambda s: (s.event_id, s.line_id, s.scenario_id))
        stopped_lines = sum(p.expected_stopped_batches > 0 for p in plans)
        summary = (
            f"{len(plans)} line plans for {len(events)} events "
            f"({sum(p.switch_batch_no is None for p in plans)} without a switch, "
            f"{stopped_lines} with expected stoppage); "
            f"expected scrap ${sum((p.expected_scrap_usd for p in plans), Decimal(0)):,.2f}; "
            f"{len(switches)} switches records"
        )
        ctx.note("Switch plan (scenario 0, before day 1):\n" + _table(plans))
        ctx.note(summary)
        return ctx.result(
            PlanSwitchoverOutput(
                switches=switches,
                plans=plans,
                planned_switches=planned,
                plant_quantities=quantities,
                summary=summary,
            )
        )


# ---------------------------------------------------------------- table, note
_COLUMNS = list(LinePlan.model_fields)


def _row(p: LinePlan) -> dict[str, object]:
    """All values as text (store.write types None and Decimal as VARCHAR);
    _write_switch_plan casts every column back to its type."""
    d = p.model_dump()
    return {k: None if d[k] is None else str(d[k]) for k in _COLUMNS}


_SQL_TYPES = {
    "event_id": "VARCHAR",
    "plant_id": "VARCHAR",
    "line_id": "VARCHAR",
    "switch_batch_no": "BIGINT",
    "earliest_batch_no": "BIGINT",
    "runout_batch_no": "BIGINT",
    "runout_date": "DATE",
    "expected_scrap_units": "BIGINT",
    "expected_scrap_usd": "DECIMAL(18,2)",
    "expected_stopped_batches": "BIGINT",
    "expected_stopped_hours": "BIGINT",
    "days_of_cover": "DECIMAL(10,1)",
    "safe_window_batches": "BIGINT",
    "reason": "VARCHAR",
}


def _write_switch_plan(ctx: BlockContext, plans: list[LinePlan]) -> None:
    """kpi.switch_plan with typed columns, also when there is nothing to plan."""
    if not plans:
        empty = ", ".join(
            f"CAST(NULL AS {sql}) AS {c}" for c, sql in _SQL_TYPES.items()
        )
        ctx.store.write_query("kpi.switch_plan", f"SELECT {empty} WHERE false")
        return
    ctx.store.write("kpi.switch_plan", [_row(p) for p in plans])
    casts = ", ".join(f"CAST({c} AS {sql}) AS {c}" for c, sql in _SQL_TYPES.items())
    ctx.store.write_query("kpi.switch_plan", f"SELECT {casts} FROM kpi.switch_plan")


def _table(plans: list[LinePlan]) -> str:
    rows = ["event | line | switch | earliest | run-out | stop h | scrap $"]
    for p in plans:
        rows.append(
            f"{p.event_id:5} | {p.line_id:4} | {str(p.switch_batch_no or 'none'):6} | "
            f"{p.earliest_batch_no:8} | {str(p.runout_batch_no or '-'):7} | "
            f"{p.expected_stopped_hours:6} | {p.expected_scrap_usd:,.2f}"
        )
    return "\n".join(rows)
