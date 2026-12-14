"""Recommend reuse of usable old stock after replaying checked scenario-zero switches."""

from collections import Counter, defaultdict
from dataclasses import dataclass
from datetime import date, timedelta
from decimal import ROUND_HALF_EVEN, ROUND_HALF_UP, Decimal
from typing import Any, Literal, Self

from pydantic import BaseModel, ConfigDict, Field, TypeAdapter, model_validator

from contract.block import Block, BlockContext, BlockResult
from contract.scoring import Evidence

StockKey = tuple[str, str]  # (part, plant)
BatchKey = tuple[str, int]
DAY = timedelta(days=1)
HORIZON_DAYS = 90
SIX_PLACES = Decimal("0.000001")
CENTS = Decimal("0.01")
TABLE = "kpi.leftover_reuse_recommendations"


# Wire records copied from Block 8 and Block 11.
class RejectedCandidate(BaseModel):
    part_id: str
    failed_spec: str


class ChosenEvent(BaseModel):
    event_id: str
    substitute: str | None
    needs_recert: bool
    rejected: list[RejectedCandidate]
    evidence: list[Evidence]
    decided_by: Literal["code", "agent", "person"]
    status: Literal["ok", "needs_person"]
    reasons: list[str]
    agent: dict[str, Any] | None = None


class Move(BaseModel):
    date: date
    from_batch: int | None
    to_batch: int


class SwitchRecord(BaseModel):
    event_id: str
    line_id: str
    scenario_id: int
    switch_batch_no: int | None
    moves: list[Move]
    evidence: list[Evidence]


class TransferRoute(BaseModel):
    model_config = ConfigDict(extra="forbid")

    from_plant_id: str
    to_plant_id: str
    transit_days: int = Field(ge=0)


class ReuseInput(BaseModel):
    model_config = ConfigDict(extra="forbid")

    events: list[ChosenEvent]
    switches: list[SwitchRecord]
    transfer_routes: list[TransferRoute] = Field(default_factory=list)

    @model_validator(mode="after")
    def unique_routes(self) -> Self:
        pairs = {
            (route.from_plant_id, route.to_plant_id) for route in self.transfer_routes
        }
        if len(pairs) != len(self.transfer_routes):
            raise ValueError("duplicate directed transfer route")
        return self


class Recommendation(BaseModel):
    event_id: str
    old_part_id: str
    source_plant_id: str
    source_line_id: str
    destination_plant_id: str
    destination_line_id: str
    destination_batch_no: int
    release_date: date
    arrival_date: date
    recommended_units: int
    remaining_surplus_units: int
    reused_stock_value: Decimal
    evidence: list[Evidence]


class ReuseOutput(BaseModel):
    recommendations: list[Recommendation]
    count: int


class ReuseSettings(BaseModel):
    model_config = ConfigDict(extra="forbid")


@dataclass(frozen=True)
class Event:
    id: str
    part: str
    last_delivery: date
    substitute_arrival: date
    unit_cost: Decimal


@dataclass(frozen=True)
class Batch:
    day: date
    line: str
    number: int
    plant: str
    old_needs: dict[str, int]
    substitutes_ready: bool

    @property
    def key(self) -> BatchKey:
        return self.line, self.number


@dataclass(frozen=True)
class Source:
    batch: Batch
    event: Event


@dataclass
class World:
    days: list[date]
    batches: dict[date, list[Batch]]
    sources: dict[str, list[Source]]
    on_hand: dict[StockKey, int]
    deliveries: dict[date, Counter[StockKey]]


@dataclass
class Replay:
    ran: set[BatchKey]
    shortfalls: dict[BatchKey, dict[str, int]]
    surplus: dict[date, dict[StockKey, int]]
    releases_safe: bool


def _events(inputs: ReuseInput, ctx: BlockContext) -> dict[str, Event]:
    query = ctx.store.query
    selected = {
        event.event_id: event for event in inputs.events if event.substitute is not None
    }
    catalogue = {
        row["part_id"]: row
        for row in query(
            "SELECT part_id, lead_time_days, unit_cost FROM clean.parts_catalogue"
        )
    }
    result: dict[str, Event] = {}
    for row in query(
        "SELECT event_id, part_id, notice_date, last_delivery_date FROM clean.discontinuations"
    ):
        event_id = str(row["event_id"])
        if event_id not in selected:
            continue
        event = selected[event_id]
        lead = int(catalogue[event.substitute]["lead_time_days"])
        if event.needs_recert:
            lead += int(ctx.store.meta["params"]["recert_days"])
        part = str(row["part_id"])
        result[event_id] = Event(
            event_id,
            part,
            row["last_delivery_date"],
            row["notice_date"] + timedelta(days=lead),
            Decimal(catalogue[part]["unit_cost"]),
        )
    return result


def _world(inputs: ReuseInput, ctx: BlockContext) -> World:
    query = ctx.store.query
    events = _events(inputs, ctx)
    by_part = {event.part: event for event in events.values()}
    plants = {
        row["line_id"]: row["plant_id"]
        for row in query("SELECT line_id, plant_id FROM clean.lines")
    }
    checked = {
        (switch.event_id, switch.line_id): switch
        for switch in inputs.switches
        if switch.scenario_id == 0 and switch.event_id in events
    }
    points: dict[tuple[str, str], int | None] = {
        key: row["switch_batch_no"]
        for row in query(
            "SELECT event_id, line_id, switch_batch_no FROM kpi.switch_plan"
        )
        if (key := (row["event_id"], row["line_id"])) in checked
    }
    moves: dict[date, list[tuple[tuple[str, str], int]]] = defaultdict(list)
    events_by_line: dict[str, list[Event]] = defaultdict(list)
    for key, record in checked.items():
        if key not in points:
            raise ValueError(f"missing initial switch plan for {key}")
        event_id, line = key
        events_by_line[line].append(events[event_id])
        for move in record.moves:
            moves[move.date].append((key, move.to_batch))

    needs: dict[BatchKey, dict[str, int]] = defaultdict(dict)
    for row in query(
        "SELECT line_id, batch_no, part_id, base_need FROM kpi.batch_part_need"
    ):
        part = str(row["part_id"])
        if part in by_part:
            # Scenario zero uses base need. Round at six decimals, then ceil (Block 10).
            rounded = Decimal(row["base_need"]).quantize(
                SIX_PLACES, rounding=ROUND_HALF_EVEN
            )
            needs[row["line_id"], row["batch_no"]][part] = rounded.__ceil__()

    schedule: dict[date, list[dict[str, Any]]] = defaultdict(list)
    as_of = date.fromisoformat(str(ctx.store.meta["as_of_date"]))
    horizon_end = as_of + timedelta(days=HORIZON_DAYS)
    for row in query(
        "SELECT date, line_id, batch_no FROM clean.schedule ORDER BY date, line_id, batch_no"
    ):
        if as_of <= row["date"] < horizon_end:
            schedule[row["date"]].append(row)
    end = max(schedule, default=as_of)
    days = [as_of + timedelta(days=offset) for offset in range((end - as_of).days + 1)]

    batches: dict[date, list[Batch]] = defaultdict(list)
    sources: dict[str, list[Source]] = defaultdict(list)
    for day in days:
        for key, new_point in moves.get(day, []):
            points[key] = new_point
        for row in schedule.get(day, []):
            line, number = str(row["line_id"]), int(row["batch_no"])
            old_needs: dict[str, int] = {}
            ready = True
            for part, need in needs.get((line, number), {}).items():
                event = by_part[part]
                point = points.get((event.id, line))
                if point is None or number < point:
                    old_needs[part] = need
                else:
                    ready &= day >= event.substitute_arrival
            batch = Batch(day, line, number, plants[line], old_needs, ready)
            batches[day].append(batch)
            for event in events_by_line.get(line, []):
                # The statement defines the switch by the scheduled batch number.
                if points[event.id, line] == number:
                    sources[event.part].append(Source(batch, event))

    on_hand: dict[StockKey, int] = {}
    deliveries: dict[date, Counter[StockKey]] = defaultdict(Counter)
    for row in query(
        "SELECT part_id, plant_id, on_hand, quality_hold_qty, on_order FROM clean.stock"
    ):
        part = row["part_id"]
        if part in by_part:
            stock_key = part, row["plant_id"]
            on_hand[stock_key] = int(row["on_hand"]) - int(row["quality_hold_qty"])
            deliveries[by_part[part].last_delivery][stock_key] = int(row["on_order"])
    return World(days, batches, sources, on_hand, deliveries)


def _replay(world: World, recommendations: list[Recommendation]) -> Replay:
    arrivals: dict[date, Counter[StockKey]] = defaultdict(Counter)
    releases: dict[date, Counter[StockKey]] = defaultdict(Counter)
    for rec in recommendations:
        arrivals[rec.arrival_date][rec.old_part_id, rec.destination_plant_id] += (
            rec.recommended_units
        )
        releases[rec.release_date][rec.old_part_id, rec.source_plant_id] += (
            rec.recommended_units
        )

    future: Counter[StockKey] = Counter()
    for batches in world.batches.values():
        for batch in batches:
            for part, qty in batch.old_needs.items():
                future[part, batch.plant] += qty

    stock: Counter[StockKey] = Counter(world.on_hand)
    ran: set[BatchKey] = set()
    shortfalls: dict[BatchKey, dict[str, int]] = {}
    surplus: dict[date, dict[StockKey, int]] = {}
    safe = True
    for day in world.days:
        stock.update(world.deliveries.get(day, {}))
        stock.update(arrivals.get(day, {}))
        for key, units in releases.get(day, {}).items():
            safe &= units <= stock[key] - future[key]
            stock[key] -= units
        surplus[day] = {key: qty - future[key] for key, qty in stock.items()}

        for batch in world.batches.get(day, []):
            missing: dict[str, int] = {}
            for part, qty in batch.old_needs.items():
                key = part, batch.plant
                future[key] -= qty
                if qty > stock[key]:
                    missing[part] = qty - stock[key]
            if batch.substitutes_ready and not missing:
                ran.add(batch.key)
                for part, qty in batch.old_needs.items():
                    stock[part, batch.plant] -= qty
            elif batch.substitutes_ready:
                shortfalls[batch.key] = missing
    return Replay(ran, shortfalls, surplus, safe)


def _recommendations(
    world: World, routes: dict[tuple[str, str], int]
) -> list[Recommendation]:
    accepted: list[Recommendation] = []
    replay = _replay(world, accepted)
    for day in world.days:
        for batch in world.batches.get(day, []):
            missing = replay.shortfalls.get(batch.key, {})
            # A single old-part allocation cannot unblock a batch missing several parts.
            if len(missing) != 1:
                continue
            part, units = next(iter(missing.items()))
            candidates: list[tuple[date, str, str, date, Source, int]] = []
            for source in world.sources.get(part, []):
                supplier = source.batch
                # Same-plant stock already covers whatever is available to this batch.
                if supplier.plant == batch.plant:
                    continue
                transit = routes.get((supplier.plant, batch.plant))
                if transit is None or transit > (day - supplier.day).days:
                    continue
                for release in world.days:
                    if release <= supplier.day:
                        continue
                    if transit > (day - release).days:
                        break
                    available = replay.surplus[release].get((part, supplier.plant), 0)
                    if available >= units:
                        candidates.append(
                            (
                                release + timedelta(days=transit),
                                supplier.plant,
                                supplier.line,
                                release,
                                source,
                                available - units,
                            )
                        )
            for arrival, _, _, release, source, remaining in sorted(
                candidates, key=lambda candidate: candidate[:3]
            ):
                rec = _recommendation(batch, source, release, arrival, units, remaining)
                trial = _replay(world, [*accepted, rec])
                if (
                    trial.releases_safe
                    and batch.key in trial.ran
                    and replay.ran <= trial.ran
                ):
                    accepted.append(rec)
                    replay = trial
                    break
    return accepted


def _recommendation(
    destination: Batch,
    source: Source,
    release: date,
    arrival: date,
    units: int,
    remaining: int,
) -> Recommendation:
    batch, event = source.batch, source.event
    return Recommendation(
        event_id=event.id,
        old_part_id=event.part,
        source_plant_id=batch.plant,
        source_line_id=batch.line,
        destination_plant_id=destination.plant,
        destination_line_id=destination.line,
        destination_batch_no=destination.number,
        release_date=release,
        arrival_date=arrival,
        recommended_units=units,
        remaining_surplus_units=remaining,
        reused_stock_value=(units * event.unit_cost).quantize(
            CENTS, rounding=ROUND_HALF_UP
        ),
        evidence=[
            Evidence(source="discontinuations.csv", id=event.id),
            Evidence(source="parts_catalogue.csv", id=event.part),
            Evidence(source="stock.csv", id=f"{event.part}|{batch.plant}"),
            Evidence(source="schedule.csv", id=f"{batch.line}|{batch.number}"),
            Evidence(
                source="schedule.csv", id=f"{destination.line}|{destination.number}"
            ),
        ],
    )


def _write(ctx: BlockContext, rows: list[Recommendation]) -> None:
    columns = {
        "event_id": "VARCHAR",
        "old_part_id": "VARCHAR",
        "source_plant_id": "VARCHAR",
        "source_line_id": "VARCHAR",
        "destination_plant_id": "VARCHAR",
        "destination_line_id": "VARCHAR",
        "destination_batch_no": "BIGINT",
        "release_date": "DATE",
        "arrival_date": "DATE",
        "recommended_units": "BIGINT",
        "remaining_surplus_units": "BIGINT",
        "reused_stock_value": "DECIMAL(38,2)",
        "evidence": "JSON",
    }
    if not rows:
        fields = ", ".join(
            f"CAST(NULL AS {kind}) AS {name}" for name, kind in columns.items()
        )
        ctx.store.write_query(TABLE, f"SELECT {fields} WHERE false")
        return
    evidence = TypeAdapter(list[Evidence])
    ctx.store.write(
        TABLE,
        [
            {
                **row.model_dump(mode="json"),
                "evidence": evidence.dump_json(row.evidence).decode(),
            }
            for row in rows
        ],
    )
    fields = ", ".join(
        f"CAST({name} AS {kind}) AS {name}" for name, kind in columns.items()
    )
    ctx.store.write_query(TABLE, f"SELECT {fields} FROM {TABLE}")


class RecommendLeftoverStockReuse(Block[ReuseInput, ReuseOutput]):
    name = "recommend_leftover_stock_reuse"
    input_model = ReuseInput
    output_model = ReuseOutput
    settings_model = ReuseSettings

    def run(self, inputs: ReuseInput, ctx: BlockContext) -> BlockResult[ReuseOutput]:
        routes = {
            (route.from_plant_id, route.to_plant_id): route.transit_days
            for route in inputs.transfer_routes
        }
        if routes:
            plants = {
                row["plant_id"]
                for row in ctx.store.query("SELECT plant_id FROM clean.plants")
            }
            unknown = {plant for pair in routes for plant in pair} - plants
            if unknown:
                raise ValueError(
                    f"unknown transfer plant IDs: {', '.join(sorted(unknown))}"
                )
        rows = (
            _recommendations(_world(inputs, ctx), routes)
            if any(event.substitute is not None for event in inputs.events)
            else []
        )
        _write(ctx, rows)
        for row in rows:
            evidence = ", ".join(f"{ref.source}:{ref.id}" for ref in row.evidence)
            ctx.decide(
                f"{row.event_id}/{row.destination_line_id}|{row.destination_batch_no}",
                "recommend leftover stock reuse",
                f"Rule: {row.recommended_units} units arrive on {row.arrival_date} and cover "
                f"the shortfall without stopping any previously running batch. Evidence: {evidence}",
            )
        return ctx.result(ReuseOutput(recommendations=rows, count=len(rows)))
