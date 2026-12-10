"""Re-plan the switch point every simulated morning, within the daily limits.

For every scenario, event (with a substitute) and affected line, walks days
1..90. Each morning d, before day d's batches: it knows the stock left (the
days already run), forecasts use from the scenario rows dated BEFORE d (and the
supplier delay only from the expected arrival date on), finds the best switch
batch (fewest stopped batches, then least scrap, then earliest: the plan's
ranking) and moves the switch point toward it by at most `max_move_per_day`
batches. Every move is recorded (SCHEMA §8 / C5 conventions).

The ONE place scenario data reaches the day loop is `visible()`: it returns a
View that raises PeekError for a row dated on or after d and hides the delay
before the expected arrival date.

Copied, not imported (blocks never import blocks), from plan_switchover (block
9) and research/tools/check_gen.py: batch_need (same operations and rounding),
first_batch_on_or_after and the replay step (Checker.simulate); on_order arrives
once per plant (statement: stock is per plant). The real day step runs all events together, as the judges replay them;
the forecast plans each event on its own (DESIGN: same_line planned
independently).

Inputs, field for field from upstream:
  events:   $choose.events  (choose_substitute: substitute, needs_recert -> expected arrival)
  plans:    $plan.plans     (plan_switchover: kpi.switch_plan rows -> lines, plants)
  switches: $plan.switches  (plan_switchover: the start point per scenario)
"""

from __future__ import annotations

import math
import time
from collections import Counter, defaultdict
from collections.abc import Iterable, Mapping
from dataclasses import dataclass
from datetime import date, timedelta
from decimal import ROUND_HALF_EVEN, ROUND_HALF_UP, Decimal
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field

from contract.block import Block, BlockContext, BlockResult
from contract.scoring import Evidence

Q6 = Decimal("0.000001")
ROUNDING = {"ROUND_HALF_EVEN": ROUND_HALF_EVEN, "ROUND_HALF_UP": ROUND_HALF_UP}
NORMAL = (Decimal(1), Decimal(0))  # scenario 0 / no rows known: normal use

Plan = dict[tuple[str, str], int | None]  # (event_id, line_id) -> switch batch
Batch = tuple[int, int, str, int]  # (day, batch_no, product_id, batch_qty)
Rows = Mapping[
    tuple[str, int], tuple[Decimal, Decimal]
]  # (line, day) -> (mult, defect)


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


# plan_switchover's output records, copied field for field.
class LinePlan(BaseModel):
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


class ReplanSwitchoverInput(BaseModel):
    model_config = ConfigDict(extra="forbid")

    events: list[ChosenEvent]
    plans: list[LinePlan]
    switches: list[SwitchRecord]


# ---------------------------------------------------------------- output models
class LineFinal(BaseModel):
    """One kpi.switch_final row."""

    event_id: str
    line_id: str
    scenario_id: int
    planned_batch_no: int | None
    switch_batch_no: int | None
    moves: int
    moved_batches: int
    stopped_batches: int
    stopped_hours: int


class ReplanSwitchoverOutput(BaseModel):
    switches: list[SwitchRecord]
    finals: list[LineFinal]
    summary: str


class ReplanSwitchoverSettings(BaseModel):
    model_config = ConfigDict(extra="forbid")

    forecast_days: int = Field(default=7, ge=0)
    forecast_stat: Literal["mean", "max"] = "max"
    keep_off_floor: bool = False
    deadband_batches: int = Field(default=0, ge=0)
    max_move_per_day: int = Field(default=3, ge=1)
    horizon_days: int = Field(default=90, ge=1)
    rounding_mode: Literal["ROUND_HALF_EVEN", "ROUND_HALF_UP"] = "ROUND_HALF_EVEN"


# ---------------------------------------------------------------- the gate
class PeekError(RuntimeError):
    """A day-d decision asked for a scenario row dated on or after d."""


class View:
    """What a move dated day d may know: scenario rows dated before d, and each
    event's supplier delay from its expected arrival day on."""

    def __init__(
        self,
        rows: Rows,
        delays: Mapping[str, int],
        expected: Mapping[str, int],
        day: int,
    ) -> None:
        self._rows, self._delays, self._expected, self.day = rows, delays, expected, day

    def row(self, line: str, day: int) -> tuple[Decimal, Decimal]:
        if day >= self.day:
            raise PeekError(f"row of day {day} asked on day {self.day}")
        return self._rows.get((line, day), NORMAL)

    def delay(self, event: str) -> int | None:
        if self.day < self._expected[event]:
            return None
        return self._delays.get(event, 0)


def visible(w: World, s: int, d: int) -> View:
    """THE no-peeking gate: the only way the day loop sees scenario data."""
    return View(w.scen.get(s, {}), w.delays.get(s, {}), w.arrival, d)


def forecast(
    view: View, line: str, n: int, stat: Literal["mean", "max"]
) -> tuple[Decimal, Decimal]:
    """Use multiplier and defect rate for the rest of the horizon: mean or max of
    the line's last n known days; normal use for n = 0 or nothing known."""
    days = range(max(0, view.day - n), view.day)
    if not days:
        return NORMAL
    seen = [view.row(line, t) for t in days]
    if stat == "max":
        return max(m for m, _ in seen), max(r for _, r in seen)
    return (
        sum((m for m, _ in seen), Decimal(0)) / len(seen),
        sum((r for _, r in seen), Decimal(0)) / len(seen),
    )


def rollback(
    switches: Iterable[SwitchRecord],
    event_id: str,
    line_id: str,
    scenario_id: int,
    on: date,
) -> int | None:
    """The switch point as it stood at the end of date `on` (the plan before
    day 1 when no move is dated on or before it)."""
    key = (event_id, line_id, scenario_id)
    rec = next(
        (r for r in switches if (r.event_id, r.line_id, r.scenario_id) == key), None
    )
    if rec is None:
        raise ValueError(f"no switches record for {key}")
    point = rec.moves[0].from_batch if rec.moves else rec.switch_batch_no
    for m in rec.moves:
        if m.date <= on:
            point = m.to_batch
    return point


# ---------------------------------------------------------------- copied rules
def batch_need(
    qty: int, use: Decimal, mult: Decimal, defect: Decimal, mode: str
) -> int:
    """Statement: qty x use x multiplier x (1 + defect), 6 decimals, then up.
    Copied exactly from check_gen.batch_need."""
    return math.ceil((Decimal(qty) * use * mult * (1 + defect)).quantize(Q6, mode))


@dataclass
class World:
    as_of: date
    horizon: int
    mode: str
    sched: dict[str, list[Batch]]  # line -> batches in batch_no order
    use: dict[str, dict[str, Decimal]]  # product -> part -> use per unit
    plant_of: dict[str, str]
    hours_of: dict[str, int]
    stock: dict[tuple[str, str], dict[str, int]]
    orig: dict[str, str]  # event -> old part
    cost: dict[str, Decimal]  # event -> old part's unit cost
    last_delivery: dict[str, int]
    arrival: dict[str, int]  # event -> EXPECTED arrival day
    affected: dict[str, list[str]]  # event -> lines
    scen: dict[int, dict[tuple[str, int], tuple[Decimal, Decimal]]]
    delays: dict[int, dict[str, int]]

    def last_batch(self, lid: str) -> int:
        return self.sched[lid][-1][1]

    def first_batch_on_or_after(self, lid: str, d: int) -> int:
        return next(
            (b[1] for b in self.sched[lid] if b[0] >= d), self.last_batch(lid) + 1
        )


# ---------------------------------------------------------------- forecast walk
@dataclass
class Target:
    batch: int
    stops: int
    reason: str


def _needs(
    w: World, e: str, line: str, d: int, mult: Decimal, defect: Decimal
) -> list[tuple[int, int, int]]:
    """(day, batch_no, need) of the line's batches from day d that use the old part."""
    return [b for b in _all_needs(w, e, line, mult, defect) if b[0] >= d]


_NEED_CACHE: dict[
    tuple[int, str, str, Decimal, Decimal], list[tuple[int, int, int]]
] = {}


def _all_needs(
    w: World, e: str, line: str, mult: Decimal, defect: Decimal
) -> list[tuple[int, int, int]]:
    key = (id(w), w.orig[e], line, mult, defect)
    got = _NEED_CACHE.get(key)
    if got is None:
        got = [
            (day, bn, batch_need(qty, use, mult, defect, w.mode))
            for day, bn, product, qty in w.sched[line]
            if (use := w.use[product].get(w.orig[e])) is not None
        ]
        if len(_NEED_CACHE) > 4096:
            _NEED_CACHE.clear()
        _NEED_CACHE[key] = got
    return got


def _walk(
    w: World,
    e: str,
    x: str,
    d: int,
    left: int,
    plan: Plan,
    kx: int | None,
    merged: list[tuple[int, str, int, int]],
    arrival: int,
) -> tuple[int, int, list[tuple[int, int, int, bool]]]:
    """Forecast event e's lines at x's plant from day d; x switches at kx (None =
    never). Returns (stopped batches on x, usable old at the end, x's batches as
    (batch_no, day, need, ran))."""
    plant = w.plant_of[x]
    dd = w.last_delivery[e]
    pending = d <= dd < w.horizon
    add = w.stock[(w.orig[e], plant)]["on_order"]  # once per plant
    stops, recs = 0, []
    for day, y, bn, need in merged:
        if pending and day >= dd:
            left, pending = left + add, False
        k = kx if y == x else plan.get((e, y))
        if k is not None and bn >= k:
            ok = day >= arrival
        else:
            ok = left >= need
            if ok:
                left -= need
        if y == x:
            recs.append((bn, day, need, ok))
            stops += not ok
    if pending:
        left += add
    return stops, left, recs


def _target(
    w: World,
    e: str,
    x: str,
    d: int,
    lo: int,
    floor: int,
    usable: dict[tuple[str, str], int],
    cur: Plan,
    merged: list[tuple[int, str, int, int]],
    arrival: int,
    keep_off_floor: bool,
) -> Target:
    """Best switch batch for x from lo to last + 1 (= never): fewest stopped
    batches on x, then least scrap at its plant, then earliest (block 9's
    ranking). One walk with x never switching gives every candidate's stopped
    batches exactly; scrap is exact from it when x is the event's only line at
    the plant, else from one walk per fewest-stops candidate."""
    plant, last = w.plant_of[x], w.last_batch(x)
    left0 = usable[(e, plant)]
    _, left_never, recs = _walk(w, e, x, d, left0, cur, None, merged, arrival)
    n = len(recs)
    bad_before = [0] * (n + 1)
    for i, r in enumerate(recs):
        bad_before[i + 1] = bad_before[i] + (not r[3])
    early_from, used_from = [0] * (n + 1), [0] * (n + 1)
    for i in range(n - 1, -1, -1):
        early_from[i] = early_from[i + 1] + (recs[i][1] < arrival)
        used_from[i] = used_from[i + 1] + (recs[i][2] if recs[i][3] else 0)
    stops: dict[int, int] = {}
    left_if: dict[int, int] = {}
    i = 0
    for k in range(lo, last + 2):
        while i < n and recs[i][0] < k:
            i += 1
        stops[k] = bad_before[i] + early_from[i]
        left_if[k] = left_never + used_from[i]
    fewest = min(stops.values())
    best_ks = [k for k, v in stops.items() if v == fewest]
    alone = sum(w.plant_of[y] == plant for y in w.affected[e]) == 1
    cost = w.cost[e]

    def scrap(k: int) -> Decimal:
        if k > last:
            return Decimal(0)
        if alone:
            return left_if[k] * cost
        return _walk(w, e, x, d, left0, cur, k, merged, arrival)[1] * cost

    ranked = sorted((scrap(k), k) for k in best_ks)
    least = ranked[0][0]
    ties = [k for s, k in ranked if s == least]
    k = min(ties)
    why = f"best batch {k}: {fewest} stopped batch(es) expected, scrap ${least:,.2f}"
    if keep_off_floor and k == floor and fewest == 0 and len(ties) > 1:
        k = max(ties)
        why = f"best batch {k} (kept off the floor {floor}): no stoppage expected"
    return Target(k, fewest, why)


# ---------------------------------------------------------------- one scenario
@dataclass
class ScenarioResult:
    moves: dict[tuple[str, str], list[tuple[int, int | None, int, str]]]
    final: Plan
    stopped: Counter[str]


def replan_scenario(
    w: World, s: int, start: Plan, settings: ReplanSwitchoverSettings
) -> ScenarioResult:
    """Walk the horizon of scenario s: moves each morning, then the day's batches
    with the real rows (all events together, as the judges replay)."""
    evs = sorted(w.affected)
    usable: dict[tuple[str, str], int] = {}
    by_line: dict[str, list[str]] = defaultdict(list)
    for e in evs:
        for lid in w.affected[e]:
            st = w.stock[(w.orig[e], w.plant_of[lid])]
            usable[(e, w.plant_of[lid])] = st["on_hand"] - st["quality_hold_qty"]
            by_line[lid].append(e)
    todo: dict[int, list[tuple[str, int, str, int]]] = defaultdict(list)
    for day, lid, bn, product, qty in sorted(
        (b[0], y, b[1], b[2], b[3]) for y in by_line for b in w.sched[y]
    ):
        todo[day].append((lid, bn, product, qty))
    rows = w.scen.get(s, {})
    real_arrival = {e: w.arrival[e] + w.delays.get(s, {}).get(e, 0) for e in evs}
    cur: Plan = dict(start)
    moves: dict[tuple[str, str], list[tuple[int, int | None, int, str]]] = defaultdict(
        list
    )
    stopped: Counter[str] = Counter(dict.fromkeys(by_line, 0))
    for d in range(w.horizon):
        view = visible(w, s, d)
        for e in evs:
            _replan_event(w, e, d, view, usable, cur, moves, settings)
        for e in evs:  # on_order arrives at the start of last_delivery_date,
            if w.last_delivery[e] == d:  # once per plant (stock is per plant)
                for plant in sorted({w.plant_of[x] for x in w.affected[e]}):
                    usable[(e, plant)] += w.stock[(w.orig[e], plant)]["on_order"]
        for lid, bn, product, qty in todo.get(d, []):
            plant = w.plant_of[lid]
            ok, takes = True, []
            for e in by_line[lid]:
                use = w.use[product].get(w.orig[e])
                if use is None:
                    continue
                k = cur.get((e, lid))
                if k is not None and bn >= k:
                    ok &= d >= real_arrival[e]
                else:
                    m, dr = rows.get((lid, d), NORMAL)
                    n = batch_need(qty, use, m, dr, w.mode)
                    ok &= usable[(e, plant)] >= n
                    takes.append(((e, plant), n))
            if ok:
                for key, n in takes:
                    usable[key] -= n
            else:
                stopped[lid] += 1
    return ScenarioResult(dict(moves), cur, stopped)


def _replan_event(
    w: World,
    e: str,
    d: int,
    view: View,
    usable: dict[tuple[str, str], int],
    cur: Plan,
    moves: dict[tuple[str, str], list[tuple[int, int | None, int, str]]],
    settings: ReplanSwitchoverSettings,
) -> None:
    lines = w.affected[e]
    live = []
    for x in lines:
        last, first_unrun = w.last_batch(x), w.first_batch_on_or_after(x, d)
        k0 = cur.get((e, x))
        if first_unrun > last or (k0 is not None and k0 < first_unrun):
            continue  # nothing left to run, or the switch batch has run
        live.append(x)
    if not live:
        return
    delay = view.delay(e)
    arrival = w.arrival[e] + (delay or 0)
    fc = {
        y: forecast(view, y, settings.forecast_days, settings.forecast_stat)
        for y in lines
    }
    merged_by_plant: dict[str, list[tuple[int, str, int, int]]] = {}
    for x in live:
        plant = w.plant_of[x]
        if plant not in merged_by_plant:
            merged_by_plant[plant] = sorted(
                (day, y, bn, need)
                for y in lines
                if w.plant_of[y] == plant
                for day, bn, need in _needs(w, e, y, d, *fc[y])
            )
        last = w.last_batch(x)
        floor = w.first_batch_on_or_after(x, w.arrival[e])
        lo = max(floor, w.first_batch_on_or_after(x, d))
        t = _target(
            w,
            e,
            x,
            d,
            lo,
            floor,
            usable,
            cur,
            merged_by_plant[plant],
            arrival,
            settings.keep_off_floor,
        )
        k0 = cur.get((e, x))
        frm = last + 1 if k0 is None else k0
        gap = t.batch - frm
        if gap == 0 or abs(gap) <= settings.deadband_batches:
            continue
        step = max(-settings.max_move_per_day, min(settings.max_move_per_day, gap))
        to = max(frm + step, lo)
        if to == frm or abs(to - frm) > settings.max_move_per_day:
            continue
        m, dr = fc[x]
        known = (
            f"use x{m:.3f}, defects {dr:.4f} ({settings.forecast_stat} of "
            f"{min(settings.forecast_days, d)} day(s))"
            if settings.forecast_days and d
            else "normal use"
        )
        reason = (
            f"Rule: {known}; delay {'unknown' if delay is None else delay}; {t.reason}"
        )
        moves[(e, x)].append((d, k0, to, reason))
        cur[(e, x)] = to  # the rest of the way (if any) on later days


# ---------------------------------------------------------------- loading
def _day(as_of: date, value: Any) -> int:
    d = value if isinstance(value, date) else date.fromisoformat(str(value))
    return (d - as_of).days


def _world(
    ctx: BlockContext,
    events: list[ChosenEvent],
    affected: dict[str, list[str]],
    settings: ReplanSwitchoverSettings,
    scenario_ids: list[int],
) -> World:
    q = ctx.store.query
    as_of = date.fromisoformat(str(ctx.store.meta["as_of_date"]))
    recert_days = int(ctx.store.meta["params"]["recert_days"])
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
    cat = {
        r["part_id"]: r
        for r in q(
            "SELECT part_id, lead_time_days, unit_cost FROM clean.parts_catalogue"
        )
    }
    arrival = {}
    for e in events:
        assert e.substitute is not None
        days = int(cat[e.substitute]["lead_time_days"]) + (
            recert_days if e.needs_recert else 0
        )
        arrival[e.event_id] = _day(as_of, disc[e.event_id]["notice_date"]) + days
    scen: dict[int, dict[tuple[str, int], tuple[Decimal, Decimal]]] = defaultdict(dict)
    for r in q(
        "SELECT scenario_id, line_id, date, use_multiplier, defect_rate FROM clean.scenarios "
        "WHERE list_contains(?, line_id) AND list_contains(?, scenario_id)",
        [lines, scenario_ids],
    ):
        scen[int(r["scenario_id"])][(r["line_id"], _day(as_of, r["date"]))] = (
            Decimal(r["use_multiplier"]),
            Decimal(r["defect_rate"]),
        )
    delays: dict[int, dict[str, int]] = defaultdict(dict)
    for r in q(
        "SELECT scenario_id, event_id, supplier_delay_days FROM clean.scenario_delays"
    ):
        delays[int(r["scenario_id"])][r["event_id"]] = int(r["supplier_delay_days"])
    orig = {e.event_id: disc[e.event_id]["part_id"] for e in events}
    return World(
        as_of=as_of,
        horizon=settings.horizon_days,
        mode=ROUNDING[settings.rounding_mode],
        sched=dict(sched),
        use=dict(use),
        plant_of={lid: r["plant_id"] for lid, r in line_rows.items()},
        hours_of={lid: int(r["batch_hours"]) for lid, r in line_rows.items()},
        stock=stock,
        orig=orig,
        cost={e: Decimal(cat[p]["unit_cost"]) for e, p in orig.items()},
        last_delivery={
            e.event_id: _day(as_of, disc[e.event_id]["last_delivery_date"])
            for e in events
        },
        arrival=arrival,
        affected=affected,
        scen=dict(scen),
        delays=dict(delays),
    )


# ---------------------------------------------------------------- the block
class ReplanSwitchover(Block[ReplanSwitchoverInput, ReplanSwitchoverOutput]):
    name = "replan_switchover"
    input_model = ReplanSwitchoverInput
    output_model = ReplanSwitchoverOutput
    settings_model = ReplanSwitchoverSettings

    def run(
        self, inputs: ReplanSwitchoverInput, ctx: BlockContext
    ) -> BlockResult[ReplanSwitchoverOutput]:
        settings = ReplanSwitchoverSettings.model_validate(ctx.settings)
        started = time.perf_counter()
        events = [e for e in inputs.events if e.substitute is not None]
        affected: dict[str, list[str]] = defaultdict(list)
        planned: Plan = {}
        for p in inputs.plans:
            affected[p.event_id].append(p.line_id)
            planned[(p.event_id, p.line_id)] = p.switch_batch_no
        events = [e for e in events if e.event_id in affected]
        affected = {e.event_id: sorted(affected[e.event_id]) for e in events}
        start: dict[int, Plan] = defaultdict(dict)
        for r in inputs.switches:
            if r.event_id in affected:
                start[r.scenario_id][(r.event_id, r.line_id)] = r.switch_batch_no
        scenario_ids = sorted(start)
        switches: list[SwitchRecord] = []
        finals: list[LineFinal] = []
        move_rows: list[dict[str, Any]] = []
        per_scenario: list[float] = []
        if events and scenario_ids:
            w = _world(ctx, events, affected, settings, scenario_ids)
            for s in scenario_ids:
                t0 = time.perf_counter()
                plan0 = {k: start[s].get(k, planned[k]) for k in planned}
                res = replan_scenario(w, s, plan0, settings)
                per_scenario.append(time.perf_counter() - t0)
                for e in sorted(affected):
                    for x in affected[e]:
                        chain = res.moves.get((e, x), [])
                        final = res.final[(e, x)]
                        switches.append(
                            SwitchRecord(
                                event_id=e,
                                line_id=x,
                                scenario_id=s,
                                switch_batch_no=final,
                                moves=[
                                    Move(
                                        date=w.as_of + timedelta(days=d),
                                        from_batch=f,
                                        to_batch=t,
                                    )
                                    for d, f, t, _ in chain
                                ],
                                evidence=_evidence(w, e, x, s, final, chain),
                            )
                        )
                        last = w.last_batch(x)
                        finals.append(
                            LineFinal(
                                event_id=e,
                                line_id=x,
                                scenario_id=s,
                                planned_batch_no=plan0[(e, x)],
                                switch_batch_no=final,
                                moves=len(chain),
                                moved_batches=sum(
                                    abs(t - (last + 1 if f is None else f))
                                    for _, f, t, _ in chain
                                ),
                                stopped_batches=res.stopped[x],
                                stopped_hours=res.stopped[x] * w.hours_of[x],
                            )
                        )
                        move_rows += [
                            {
                                "event_id": e,
                                "line_id": x,
                                "scenario_id": s,
                                "date": (w.as_of + timedelta(days=d)).isoformat(),
                                "from_batch": f,
                                "to_batch": t,
                                "reason": why,
                            }
                            for d, f, t, why in chain
                        ]
        _write(ctx, "kpi.switch_moves", move_rows, _MOVE_TYPES)
        _write(ctx, "kpi.switch_final", [f.model_dump() for f in finals], _FINAL_TYPES)
        total = time.perf_counter() - started
        moved = sum(f.moves > 0 for f in finals)
        changed = sum(f.switch_batch_no != f.planned_batch_no for f in finals)
        summary = (
            f"{len(switches)} switches records ({len(scenario_ids)} scenarios); "
            f"{len(move_rows)} moves on {moved} records, {changed} final points differ "
            f"from the plan; run time {total:.1f} s "
            f"({(sum(per_scenario) / len(per_scenario)) if per_scenario else 0:.2f} s "
            f"per scenario)"
        )
        ctx.decide(
            "re-plan",
            f"{len(move_rows)} moves",
            f"Rule: forecast {settings.forecast_stat} of {settings.forecast_days} day(s), "
            f"keep_off_floor={settings.keep_off_floor}, "
            f"deadband={settings.deadband_batches}, <= {settings.max_move_per_day}/day",
        )
        ctx.note(summary)
        return ctx.result(
            ReplanSwitchoverOutput(switches=switches, finals=finals, summary=summary)
        )


def _evidence(
    w: World,
    e: str,
    x: str,
    s: int,
    final: int | None,
    chain: list[tuple[int, int | None, int, str]],
) -> list[Evidence]:
    """Stock row and event; the final batch; the scenario row each move used
    last (day d - 1) and the delay row once a move knew it."""
    ev = [
        Evidence(source="stock.csv", id=f"{w.orig[e]}|{w.plant_of[x]}"),
        Evidence(source="discontinuations.csv", id=e),
    ]
    if final is not None and final <= w.last_batch(x):
        ev.append(Evidence(source="schedule.csv", id=f"{x}|{final}"))
    for d in sorted({d for d, *_ in chain if d > 0}):
        prev = (w.as_of + timedelta(days=d - 1)).isoformat()
        ev.append(Evidence(source="scenarios.csv", id=f"{s}|{prev}|{x}"))
    if any(d >= w.arrival[e] for d, *_ in chain):
        ev.append(Evidence(source="scenario_delays.csv", id=f"{s}|{e}"))
    return ev


# ---------------------------------------------------------------- tables
_MOVE_TYPES = {
    "event_id": "VARCHAR",
    "line_id": "VARCHAR",
    "scenario_id": "BIGINT",
    "date": "DATE",
    "from_batch": "BIGINT",
    "to_batch": "BIGINT",
    "reason": "VARCHAR",
}
_FINAL_TYPES = {
    "event_id": "VARCHAR",
    "line_id": "VARCHAR",
    "scenario_id": "BIGINT",
    "planned_batch_no": "BIGINT",
    "switch_batch_no": "BIGINT",
    "moves": "BIGINT",
    "moved_batches": "BIGINT",
    "stopped_batches": "BIGINT",
    "stopped_hours": "BIGINT",
}


def _write(
    ctx: BlockContext, table: str, rows: list[dict[str, Any]], types: dict[str, str]
) -> None:
    """Typed table, also when empty (store.write types None as VARCHAR and
    skips empty writes: write text, then cast)."""
    if not rows:
        empty = ", ".join(f"CAST(NULL AS {sql}) AS {c}" for c, sql in types.items())
        ctx.store.write_query(table, f"SELECT {empty} WHERE false")
        return
    ctx.store.write(
        table,
        [{c: None if r[c] is None else str(r[c]) for c in types} for r in rows],
    )
    casts = ", ".join(f"CAST({c} AS {sql}) AS {c}" for c, sql in types.items())
    ctx.store.write_query(table, f"SELECT {casts} FROM {table}")
