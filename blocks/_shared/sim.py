"""Day-by-day switchover simulator for statement 4 (manufacturing).

One helper file. The master is blocks/_shared/sim.py; it is copied byte for byte
into blocks/plan_switchover/ and blocks/replan_switchover/ (a block may not
import another block) and imported by research/eval.py. tests/test_sim_copies.py
fails if a copy differs from the master.

Standard library only: no block imports, no environment variables, no network,
no randomness. Every quantity is an int or a Decimal, so results match the data
generator's own replay exactly.

The rules (statement page 2):

- 90 days from as_of_date (day index 0 to 89); stock.csv is the position at the
  start of day 1. All events are simulated together; only the discontinued parts
  of events that have a substitute are tracked.
- Stock is per plant, shared by that plant's affected lines. Each day, batches
  run in (line_id, batch_no) order and take their parts at the start.
- Usable old stock = on_hand - quality_hold_qty; the hold is never released.
  Safety stock is usable. All on_order arrives at the start of
  last_delivery_date, once per plant; nothing arrives after.
- Use per product unit = sum over every BOM path of the product of qty_per.
  Batch use = ceil(q6(batch_qty x use x use_multiplier x (1 + defect_rate))),
  q6 rounding to 6 decimals half-even, as the generator does.
- Batches before switch_batch_no use the old part; the switch batch and later
  ones use the substitute, which is usable from notice + lead_time_days
  (+ recert_days if needed) + that scenario's supplier_delay_days. Expected
  arrival leaves out the delay. The substitute has no quantity limit.
- A batch lacking enough of any tracked part does not run, uses nothing, is not
  rescheduled, and counts as stopped. Stoppage hours = stopped x batch_hours.
- Affected lines = lines with a batch on or after notice_date of a product
  whose BOM contains the part. switch_batch_no None or missing = never
  switches; a line has switched when switch_batch_no <= its last batch_no.
- Scrap = usable old units left at the end of day 90 x old unit_cost, counted
  per (event, plant) only when every affected line of that event at that plant
  has switched.
- Fixed rule (baseline): each affected line switches at its first batch on or
  after notice_date at whose start, in that scenario, the plant's usable old
  stock <= safety_stock; otherwise it never switches.
"""

from __future__ import annotations

import copy
import math
from collections.abc import Collection, Iterable, Mapping, Sequence
from dataclasses import dataclass, field
from datetime import date, datetime
from decimal import ROUND_HALF_EVEN, Decimal

HORIZON = 90
Q6 = Decimal("0.000001")

Row = Mapping[str, object]
Pair = tuple[str, str]
Plan = Mapping[tuple[str, str], int | None]

TABLES = (
    "lines",
    "products",
    "bom",
    "schedule",
    "stock",
    "parts_catalogue",
    "discontinuations",
    "scenarios",
    "scenario_delays",
)


# ------------------------------------------------------------------ inputs


@dataclass(frozen=True)
class Line:
    line_id: str
    plant_id: str
    batch_hours: int


@dataclass(frozen=True)
class Batch:
    line_id: str
    batch_no: int
    day: int  # 0 = as_of_date
    product_id: str
    qty: int


@dataclass(frozen=True)
class StockPos:
    on_hand: int
    on_order: int
    quality_hold_qty: int
    safety_stock: int

    @property
    def usable(self) -> int:
        return self.on_hand - self.quality_hold_qty


@dataclass(frozen=True)
class Substitute:
    part_id: str
    lead_time_days: int
    needs_recert: bool


@dataclass(frozen=True)
class Event:
    event_id: str
    part_id: str
    notice_day: int
    last_delivery_day: int
    unit_cost: Decimal  # of the old (discontinued) part
    substitute: Substitute | None  # None: not tracked


@dataclass(frozen=True)
class SimData:
    as_of: date
    recert_days: int
    lines: dict[str, Line]
    batches: dict[str, tuple[Batch, ...]]  # per line, by batch_no
    use: dict[str, dict[str, Decimal]]  # product -> part -> use per unit
    stock: dict[tuple[str, str], StockPos]  # (part_id, plant_id)
    events: dict[str, Event]
    factors: dict[tuple[int, str, int], tuple[Decimal, Decimal]]  # (s, line, day)
    delays: dict[tuple[int, str], int]  # (scenario_id, event_id)

    @property
    def scenario_ids(self) -> list[int]:
        return sorted({s for s, _ in self.delays})


# ------------------------------------------------------- value conversions


def to_str(value: object) -> str:
    return str(value).strip()


def to_decimal(value: object) -> Decimal:
    """Exact Decimal from a CSV string, an int or a float a query returned.
    Canonical form, so "1", "1.0" and 1.0 give the same Decimal('1')."""
    if isinstance(value, bool):
        raise TypeError(f"not a number: {value!r}")
    d = value if isinstance(value, Decimal) else Decimal(to_str(value))
    if d == d.to_integral_value():
        return d.quantize(Decimal(1))
    return d.normalize()


def to_int(value: object) -> int:
    if isinstance(value, bool):
        raise TypeError(f"not a whole number: {value!r}")
    if isinstance(value, int):
        return value
    d = Decimal(to_str(value))
    if d != d.to_integral_value():
        raise ValueError(f"not a whole number: {value!r}")
    return int(d)


def to_date(value: object) -> date:
    if isinstance(value, datetime):
        return value.date()
    if isinstance(value, date):
        return value
    return date.fromisoformat(to_str(value))


def to_bool(value: object) -> bool:
    if isinstance(value, bool):
        return value
    text = to_str(value).lower()
    if text not in ("true", "false"):
        raise ValueError(f"not a boolean: {value!r}")
    return text == "true"


def day_index(as_of: date, value: object) -> int:
    """0 for as_of_date (day 1), 89 for day 90."""
    return (to_date(value) - as_of).days


# --------------------------------------------------------------- the rules


def part_use(
    bom: Iterable[Row], product_ids: Iterable[str]
) -> dict[str, dict[str, Decimal]]:
    """Use per product unit: the sum over every BOM path of the product of
    qty_per. A child that is never a parent is a purchased part."""
    children: dict[str, list[tuple[str, Decimal]]] = {}
    for r in bom:
        children.setdefault(to_str(r["parent_id"]), []).append(
            (to_str(r["child_id"]), to_decimal(r["qty_per"]))
        )
    memo: dict[str, dict[str, Decimal]] = {}

    def leaves(node: str, path: frozenset[str]) -> dict[str, Decimal]:
        if node in memo:
            return memo[node]
        if node in path:
            raise ValueError(f"BOM cycle through {node}")
        out: dict[str, Decimal] = {}
        for child, qty in children.get(node, []):
            if child in children:
                for part, u in leaves(child, path | {node}).items():
                    out[part] = out.get(part, Decimal(0)) + qty * u
            else:
                out[child] = out.get(child, Decimal(0)) + qty
        memo[node] = out
        return out

    return {
        p: {k: to_decimal(v) for k, v in sorted(leaves(p, frozenset()).items())}
        for p in sorted(set(product_ids))
    }


def batch_use(qty: int, use: Decimal, multiplier: Decimal, defect_rate: Decimal) -> int:
    """ceil(q6(batch_qty x use x use_multiplier x (1 + defect_rate)))."""
    raw = Decimal(qty) * use * multiplier * (1 + defect_rate)
    return math.ceil(raw.quantize(Q6, rounding=ROUND_HALF_EVEN))


def expected_arrival_day(event: Event, recert_days: int) -> int:
    """notice + lead_time_days (+ recert_days if needed); no supplier delay."""
    sub = event.substitute
    if sub is None:
        raise ValueError(f"{event.event_id} has no substitute")
    return (
        event.notice_day + sub.lead_time_days + (recert_days if sub.needs_recert else 0)
    )


def arrival_day(event: Event, recert_days: int, delay_days: int) -> int:
    """The day the substitute is usable from in one scenario."""
    return expected_arrival_day(event, recert_days) + delay_days


def first_batch_on_or_after(batches: Sequence[Batch], day: int) -> int:
    """batch_no of the line's first batch dated on or after day; the last
    batch_no + 1 if there is none."""
    for b in batches:
        if b.day >= day:
            return b.batch_no
    return last_batch_no(batches) + 1


def last_batch_no(batches: Sequence[Batch]) -> int:
    return batches[-1].batch_no if batches else 0


def has_switched(switch_batch_no: int | None, last: int) -> bool:
    return switch_batch_no is not None and switch_batch_no <= last


def _uses_part(data: SimData, b: Batch, part_id: str) -> bool:
    return part_id in data.use.get(b.product_id, {})


def affected_lines(data: SimData, event_id: str) -> list[str]:
    """Lines with a batch on or after notice_date of a product using the part."""
    ev = data.events[event_id]
    return sorted(
        lid
        for lid, bs in data.batches.items()
        if any(b.day >= ev.notice_day and _uses_part(data, b, ev.part_id) for b in bs)
    )


def pre_notice_only_lines(data: SimData, event_id: str) -> list[str]:
    """Lines that use the part only before notice_date. They are not affected,
    so (as in the generator) they never draw on the tracked stock."""
    ev = data.events[event_id]
    out = []
    for lid, bs in sorted(data.batches.items()):
        days = [b.day for b in bs if _uses_part(data, b, ev.part_id)]
        if days and max(days) < ev.notice_day:
            out.append(lid)
    return out


# ------------------------------------------------------- building SimData


def _rows(tables: Mapping[str, Sequence[Row]], name: str) -> Sequence[Row]:
    if name not in tables:
        raise KeyError(f"build_sim_data needs table {name!r}; got {sorted(tables)}")
    return tables[name]


def build_sim_data(
    tables: Mapping[str, Sequence[Row]],
    meta: Mapping[str, object],
    substitutes: Mapping[str, Substitute | None],
) -> SimData:
    """SimData from table rows: csv.DictReader rows (all strings) or
    ctx.store.query rows (ints, floats, dates) give the same result.

    tables: the TABLES above, by name. meta: meta.json (as_of_date,
    params.recert_days). substitutes: event_id -> the chosen substitute; an
    event missing here or mapped to None is not tracked."""
    as_of = to_date(meta["as_of_date"])
    params = meta.get("params")
    if not isinstance(params, Mapping):
        raise ValueError("meta has no params")
    recert_days = to_int(params["recert_days"])

    lines = {
        to_str(r["line_id"]): Line(
            to_str(r["line_id"]), to_str(r["plant_id"]), to_int(r["batch_hours"])
        )
        for r in _rows(tables, "lines")
    }
    grouped: dict[str, list[Batch]] = {lid: [] for lid in lines}
    for r in _rows(tables, "schedule"):
        b = Batch(
            line_id=to_str(r["line_id"]),
            batch_no=to_int(r["batch_no"]),
            day=day_index(as_of, r["date"]),
            product_id=to_str(r["product_id"]),
            qty=to_int(r["batch_qty"]),
        )
        grouped.setdefault(b.line_id, []).append(b)
    batches = {
        lid: tuple(sorted(bs, key=lambda b: b.batch_no))
        for lid, bs in sorted(grouped.items())
    }

    products = [to_str(r["product_id"]) for r in _rows(tables, "products")]
    use = part_use(_rows(tables, "bom"), products)

    stock = {
        (to_str(r["part_id"]), to_str(r["plant_id"])): StockPos(
            on_hand=to_int(r["on_hand"]),
            on_order=to_int(r["on_order"]),
            quality_hold_qty=to_int(r["quality_hold_qty"]),
            safety_stock=to_int(r["safety_stock"]),
        )
        for r in _rows(tables, "stock")
    }

    disc = _rows(tables, "discontinuations")
    event_parts = {to_str(r["part_id"]) for r in disc}
    cost = {
        to_str(r["part_id"]): to_decimal(r["unit_cost"])
        for r in _rows(tables, "parts_catalogue")
        if to_str(r["part_id"]) in event_parts
    }
    events: dict[str, Event] = {}
    for r in disc:
        eid, part = to_str(r["event_id"]), to_str(r["part_id"])
        events[eid] = Event(
            event_id=eid,
            part_id=part,
            notice_day=day_index(as_of, r["notice_date"]),
            last_delivery_day=day_index(as_of, r["last_delivery_date"]),
            unit_cost=cost[part],
            substitute=substitutes.get(eid),
        )
    unknown = set(substitutes) - set(events)
    if unknown:
        raise ValueError(f"substitutes for unknown events: {sorted(unknown)}")

    factors = {
        (
            to_int(r["scenario_id"]),
            to_str(r["line_id"]),
            day_index(as_of, r["date"]),
        ): (to_decimal(r["use_multiplier"]), to_decimal(r["defect_rate"]))
        for r in _rows(tables, "scenarios")
    }
    delays = {
        (to_int(r["scenario_id"]), to_str(r["event_id"])): to_int(
            r["supplier_delay_days"]
        )
        for r in _rows(tables, "scenario_delays")
    }
    return SimData(
        as_of=as_of,
        recert_days=recert_days,
        lines=dict(sorted(lines.items())),
        batches=batches,
        use=use,
        stock=dict(sorted(stock.items())),
        events=dict(sorted(events.items())),
        factors=dict(sorted(factors.items())),
        delays=dict(sorted(delays.items())),
    )


# ------------------------------------------------------------- simulation


@dataclass
class ScenarioResult:
    scenario_id: int
    switches: dict[Pair, int | None]  # (event, line): the plan as run
    stopped: dict[str, int]  # per affected line
    stoppage_hours: dict[str, int]  # per affected line
    stopped_by_pair: dict[Pair, int]  # (event, line): stops where this part was short
    end_usable: dict[Pair, int]  # (event, plant) after day 90
    scrap: dict[Pair, Decimal]  # (event, plant)
    scrap_by_plant: dict[str, Decimal]
    usable_at_batch: dict[tuple[str, str, int], int] = field(repr=False)
    # (event, line, batch_no): the plant's usable old stock at that batch's start


class Simulation:
    """One scenario, stepped a day at a time, so a replanner can change switch
    points between days (set_switch) and try what-ifs on a clone().

    A clone run forward reads that scenario's future rows and real arrival.
    For a what-if with no look-ahead, clone(scenario_id=0, arrival_days=...)
    replays the future days from scenario 0 with the arrivals you know."""

    def __init__(
        self,
        data: SimData,
        scenario_id: int,
        plan: Plan | None = None,
        *,
        fixed_rule: bool = False,
        only: Collection[str] | None = None,
    ) -> None:
        if only is not None:
            missing = set(only) - set(data.events)
            if missing:
                raise ValueError(f"unknown events in only: {sorted(missing)}")
        self.data = data
        self.scenario_id = scenario_id
        self.fixed_rule = fixed_rule
        self._events = tuple(
            e
            for eid, e in sorted(data.events.items())
            if e.substitute is not None and (only is None or eid in only)
        )
        self._lines_of = {
            e.event_id: affected_lines(data, e.event_id) for e in self._events
        }
        self._plants_of = {
            eid: sorted({data.lines[lid].plant_id for lid in lids})
            for eid, lids in self._lines_of.items()
        }
        on: dict[str, list[Event]] = {}
        for e in self._events:
            for lid in self._lines_of[e.event_id]:
                on.setdefault(lid, []).append(e)
        self._events_on = {lid: tuple(es) for lid, es in sorted(on.items())}
        todo: dict[int, list[Batch]] = {}
        for lid in self._events_on:
            for b in data.batches[lid]:
                todo.setdefault(b.day, []).append(b)
        self._todo = {
            d: tuple(sorted(bs, key=lambda b: (b.line_id, b.batch_no)))
            for d, bs in todo.items()
        }
        self._arrival = {
            e.event_id: arrival_day(
                e, data.recert_days, data.delays[(scenario_id, e.event_id)]
            )
            for e in self._events
        }

        self.switches: dict[Pair, int | None] = {
            (eid, lid): None for eid, lids in self._lines_of.items() for lid in lids
        }
        for pair, bn in (plan or {}).items():
            if pair in self.switches:
                self.switches[pair] = bn
            elif pair[0] in self._lines_of:
                raise ValueError(f"plan names {pair}, but {pair[1]} is not affected")
        self._usable = {
            (eid, plant): data.stock[(data.events[eid].part_id, plant)].usable
            for eid, plants in self._plants_of.items()
            for plant in plants
        }
        self._stopped = dict.fromkeys(self._events_on, 0)
        self._stopped_by_pair = dict.fromkeys(self.switches, 0)
        self._usable_at_batch: dict[tuple[str, str, int], int] = {}
        self._day = 0

    # ----------------------------------------------------------- stepping

    @property
    def next_day(self) -> int:
        """The next day to run (0 to 89); HORIZON when finished."""
        return self._day

    @property
    def finished(self) -> bool:
        return self._day >= HORIZON

    @property
    def events(self) -> list[str]:
        return [e.event_id for e in self._events]

    def lines_of(self, event_id: str) -> list[str]:
        return list(self._lines_of[event_id])

    def run_day(self, day: int) -> None:
        if day != self._day:
            raise ValueError(f"days run in order: next is {self._day}, not {day}")
        if self.finished:
            raise ValueError("all 90 days have run")
        for e in self._events:
            if day == e.last_delivery_day:
                for plant in self._plants_of[e.event_id]:
                    self._usable[(e.event_id, plant)] += self.data.stock[
                        (e.part_id, plant)
                    ].on_order
        for b in self._todo.get(day, ()):
            self._run_batch(b)
        self._day += 1

    def run_until(self, day: int) -> None:
        """Run every day before `day`."""
        while self._day < min(day, HORIZON):
            self.run_day(self._day)

    def run_to_end(self) -> None:
        self.run_until(HORIZON)

    def _run_batch(self, b: Batch) -> None:
        plant = self.data.lines[b.line_id].plant_id
        events = self._events_on[b.line_id]
        for e in events:
            pos = (e.event_id, plant)
            if (
                self.fixed_rule
                and self.switches[(e.event_id, b.line_id)] is None
                and b.day >= e.notice_day
                and self._usable[pos]
                <= self.data.stock[(e.part_id, plant)].safety_stock
            ):
                self.switches[(e.event_id, b.line_id)] = b.batch_no
            self._usable_at_batch[(e.event_id, b.line_id, b.batch_no)] = self._usable[
                pos
            ]
        uses = self.data.use.get(b.product_id, {})
        takes: list[tuple[Pair, int]] = []
        short: list[str] = []
        for e in events:
            u = uses.get(e.part_id)
            if u is None:
                continue
            sw = self.switches[(e.event_id, b.line_id)]
            if sw is not None and b.batch_no >= sw:
                if b.day < self._arrival[e.event_id]:
                    short.append(e.event_id)
                continue
            m, dr = self.data.factors[(self.scenario_id, b.line_id, b.day)]
            q = batch_use(b.qty, u, m, dr)
            if self._usable[(e.event_id, plant)] < q:
                short.append(e.event_id)
            else:
                takes.append(((e.event_id, plant), q))
        if short:
            self._stopped[b.line_id] += 1
            for eid in short:
                self._stopped_by_pair[(eid, b.line_id)] += 1
            return
        for pos, q in takes:
            self._usable[pos] -= q

    # ------------------------------------------------- state and changes

    def usable(self, event_id: str, plant_id: str) -> int:
        """Usable old stock at the plant now (start of next_day)."""
        return self._usable[(event_id, plant_id)]

    def next_batch_no(self, line_id: str) -> int:
        """The line's first batch that has not run (last + 1 if none)."""
        return first_batch_on_or_after(self.data.batches[line_id], self._day)

    def set_switch(self, event_id: str, line_id: str, batch_no: int | None) -> None:
        """Change a switch point. Whether the move is allowed (limits, no
        batch that has run) is the caller's check, not the simulator's."""
        if (event_id, line_id) not in self.switches:
            raise KeyError(f"({event_id}, {line_id}) is not a tracked pair")
        self.switches[(event_id, line_id)] = batch_no

    def clone(
        self,
        *,
        scenario_id: int | None = None,
        arrival_days: Mapping[str, int] | None = None,
    ) -> Simulation:
        """An independent copy of the current state. Optionally run the days
        still to come from another scenario's rows (e.g. 0, the base case)
        and with assumed substitute arrival days."""
        other = copy.copy(self)
        other.switches = dict(self.switches)
        other._usable = dict(self._usable)
        other._stopped = dict(self._stopped)
        other._stopped_by_pair = dict(self._stopped_by_pair)
        other._usable_at_batch = dict(self._usable_at_batch)
        other._arrival = dict(self._arrival)
        if scenario_id is not None:
            other.scenario_id = scenario_id
        for eid, d in (arrival_days or {}).items():
            if eid not in other._arrival:
                raise KeyError(f"{eid} is not tracked")
            other._arrival[eid] = d
        return other

    # ------------------------------------------------------------ result

    def result(self) -> ScenarioResult:
        if not self.finished:
            raise ValueError(f"run all 90 days first (next day is {self._day})")
        last = {lid: last_batch_no(self.data.batches[lid]) for lid in self._events_on}
        scrap: dict[Pair, Decimal] = {}
        for e in self._events:
            for plant in self._plants_of[e.event_id]:
                here = [
                    lid
                    for lid in self._lines_of[e.event_id]
                    if self.data.lines[lid].plant_id == plant
                ]
                switched = all(
                    has_switched(self.switches[(e.event_id, lid)], last[lid])
                    for lid in here
                )
                units = self._usable[(e.event_id, plant)]
                scrap[(e.event_id, plant)] = (
                    Decimal(units) * e.unit_cost if switched else Decimal(0)
                )
        by_plant: dict[str, Decimal] = {}
        for (_, plant), value in scrap.items():
            by_plant[plant] = by_plant.get(plant, Decimal(0)) + value
        return ScenarioResult(
            scenario_id=self.scenario_id,
            switches=dict(self.switches),
            stopped=dict(self._stopped),
            stoppage_hours={
                lid: n * self.data.lines[lid].batch_hours
                for lid, n in self._stopped.items()
            },
            stopped_by_pair=dict(self._stopped_by_pair),
            end_usable=dict(self._usable),
            scrap=scrap,
            scrap_by_plant=dict(sorted(by_plant.items())),
            usable_at_batch=dict(self._usable_at_batch),
        )


def simulate(
    data: SimData,
    scenario_id: int,
    plan: Plan | None = None,
    *,
    only: Collection[str] | None = None,
) -> ScenarioResult:
    """Run one scenario's 90 days with a fixed switch plan."""
    sim = Simulation(data, scenario_id, plan, only=only)
    sim.run_to_end()
    return sim.result()


def fixed_rule(
    data: SimData, scenario_id: int, *, only: Collection[str] | None = None
) -> ScenarioResult:
    """The baseline. result.switches holds the switch points it chose."""
    sim = Simulation(data, scenario_id, fixed_rule=True, only=only)
    sim.run_to_end()
    return sim.result()


# --------------------------------------------------------------- pass test


@dataclass(frozen=True)
class PassSummary:
    scenarios: int
    scrap_plan: Decimal
    scrap_fixed: Decimal
    scrap_ok: bool  # plan scrap <= half the fixed rule's, summed over scenarios
    pairs: int  # (scenario, line) over the affected lines
    zero_stop_pairs: int
    stoppage_ok: bool  # zero stoppage in >= 90% of pairs
    stoppage_hours_plan: int
    stoppage_hours_fixed: int
    event_pairs: int  # diagnostic: (event, line, scenario)
    event_zero_stop_pairs: int

    @property
    def passed(self) -> bool:
        """Scrap and stoppage only; the move limits are checked elsewhere."""
        return self.scrap_ok and self.stoppage_ok


def summarise(
    plan_runs: Sequence[ScenarioResult], fixed_runs: Sequence[ScenarioResult]
) -> PassSummary:
    """The pass test over a set of scenarios (normally all 50)."""
    plan_ids = sorted(r.scenario_id for r in plan_runs)
    if plan_ids != sorted(r.scenario_id for r in fixed_runs):
        raise ValueError("plan and fixed-rule runs cover different scenarios")
    pairs = sum(len(r.stopped) for r in plan_runs)
    zero = sum(n == 0 for r in plan_runs for n in r.stopped.values())
    event_pairs = sum(len(r.stopped_by_pair) for r in plan_runs)
    event_zero = sum(n == 0 for r in plan_runs for n in r.stopped_by_pair.values())
    scrap_plan = sum((v for r in plan_runs for v in r.scrap.values()), Decimal(0))
    scrap_fixed = sum((v for r in fixed_runs for v in r.scrap.values()), Decimal(0))
    return PassSummary(
        scenarios=len(plan_ids),
        scrap_plan=scrap_plan,
        scrap_fixed=scrap_fixed,
        scrap_ok=scrap_plan * 2 <= scrap_fixed,
        pairs=pairs,
        zero_stop_pairs=zero,
        stoppage_ok=zero * 10 >= pairs * 9,
        stoppage_hours_plan=sum(sum(r.stoppage_hours.values()) for r in plan_runs),
        stoppage_hours_fixed=sum(sum(r.stoppage_hours.values()) for r in fixed_runs),
        event_pairs=event_pairs,
        event_zero_stop_pairs=event_zero,
    )
