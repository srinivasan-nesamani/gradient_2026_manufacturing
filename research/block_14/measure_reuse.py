"""Measure Block 14 against controlled, in-memory scenario-zero fixtures."""

from collections.abc import Sequence
from dataclasses import dataclass, replace
from datetime import date, timedelta
from decimal import Decimal
from math import ceil

from blocks.recommend_leftover_stock_reuse.block import (
    ChosenEvent,
    Move,
    Recommendation,
    RecommendLeftoverStockReuse,
    ReuseInput,
    SwitchRecord,
    TransferRoute,
)
from contract.block import make_context
from contract.store import Store

OLD = "PRT00001"
NEW = "PRT00002"
EVENT = "EV01"
NOTICE = date(2027, 1, 4)
DELIVERY = date(2027, 1, 6)
SUBSTITUTE_LEAD_DAYS = 1
BASE_NEED = Decimal("4.000001")
BatchId = tuple[str, int]


@dataclass(frozen=True, order=True)
class Batch:
    day: date
    line: str
    number: int

    @property
    def id(self) -> BatchId:
        return self.line, self.number


SOURCE = (Batch(NOTICE, "L01", 1), Batch(NOTICE + timedelta(days=1), "L01", 2))
RECEIVER = Batch(date(2027, 1, 7), "L02", 1)
NEXT_RECEIVER = replace(RECEIVER, number=2)
FUTURE_SOURCE = Batch(date(2027, 1, 8), "L03", 1)
ON_TIME = TransferRoute(from_plant_id="PL1", to_plant_id="PL2", transit_days=1)
LATE = TransferRoute(from_plant_id="PL1", to_plant_id="PL2", transit_days=2)
REVERSE = TransferRoute(from_plant_id="PL2", to_plant_id="PL1", transit_days=1)


@dataclass(frozen=True)
class Fixture:
    receiving_plant: str = "PL2"
    receiving_stock: int = 2
    held: int = 0
    receiver_switch: int | None = None
    additional_batches: tuple[Batch, ...] = ()

    @property
    def batches(self) -> tuple[Batch, ...]:
        return (*SOURCE, RECEIVER, *self.additional_batches)

    @property
    def plants(self) -> dict[str, str]:
        return {"L01": "PL1", "L02": self.receiving_plant, "L03": "PL1"}

    @property
    def stock(self) -> dict[str, tuple[int, int, int]]:
        """Opening on-hand, quality hold, and on-order units by plant."""
        return {"PL1": (7, self.held, 3), "PL2": (self.receiving_stock, 0, 0)}

    def build(self, route: TransferRoute | None) -> tuple[Store, ReuseInput]:
        store = Store()
        store.meta = {"as_of_date": NOTICE.isoformat(), "params": {"recert_days": 30}}
        store.write("clean.plants", [{"plant_id": plant} for plant in self.stock])
        store.write(
            "clean.lines",
            [
                {"line_id": line, "plant_id": plant}
                for line, plant in self.plants.items()
            ],
        )
        schedule = [
            {
                "date": batch.day,
                "line_id": batch.line,
                "batch_no": batch.number,
                "product_id": "PRD001",
                "batch_qty": 5,
            }
            for batch in reversed(self.batches)
        ]
        store.write("clean.schedule", schedule)
        store.write(
            "kpi.batch_part_need",
            [{**row, "part_id": OLD, "base_need": BASE_NEED} for row in schedule],
        )
        store.write(
            "clean.stock",
            [
                {
                    "part_id": OLD,
                    "plant_id": plant,
                    "on_hand": on_hand,
                    "quality_hold_qty": held,
                    "on_order": on_order,
                }
                for plant, (on_hand, held, on_order) in self.stock.items()
            ],
        )
        store.write(
            "clean.discontinuations",
            [
                {
                    "event_id": EVENT,
                    "part_id": OLD,
                    "notice_date": NOTICE,
                    "last_delivery_date": DELIVERY,
                }
            ],
        )
        store.write(
            "clean.parts_catalogue",
            [
                {"part_id": OLD, "lead_time_days": 0, "unit_cost": Decimal("1.25")},
                {
                    "part_id": NEW,
                    "lead_time_days": SUBSTITUTE_LEAD_DAYS,
                    "unit_cost": Decimal("2.00"),
                },
            ],
        )
        store.write(
            "kpi.switch_plan",
            [
                {"event_id": EVENT, "line_id": line, "switch_batch_no": point}
                for line, point in (("L01", 1), ("L02", self.receiver_switch))
            ],
        )
        inputs = ReuseInput(
            events=[
                ChosenEvent(
                    event_id=EVENT,
                    substitute=NEW,
                    needs_recert=False,
                    rejected=[],
                    evidence=[],
                    decided_by="code",
                    status="ok",
                    reasons=[],
                )
            ],
            switches=[
                SwitchRecord(
                    event_id=EVENT,
                    line_id="L01",
                    scenario_id=0,
                    switch_batch_no=2,
                    moves=[Move(date=NOTICE, from_batch=1, to_batch=2)],
                    evidence=[],
                ),
                SwitchRecord(
                    event_id=EVENT,
                    line_id="L02",
                    scenario_id=0,
                    switch_batch_no=self.receiver_switch,
                    moves=[],
                    evidence=[],
                ),
            ],
            **({"transfer_routes": [route]} if route else {}),
        )
        return store, inputs


def replay(
    fixture: Fixture,
    points: dict[str, int | None],
    switches: Sequence[SwitchRecord],
    allocations: Sequence[Recommendation] = (),
) -> set[BatchId]:
    """Independent single-part ledger for these controlled fixtures."""
    stock = {
        plant: on_hand - held for plant, (on_hand, held, _) in fixture.stock.items()
    }
    dates = {batch.day for batch in fixture.batches} | {DELIVERY}
    dates.update(rec.release_date for rec in allocations)
    dates.update(rec.arrival_date for rec in allocations)
    need = ceil(round(BASE_NEED, 6))
    assert need == 5
    ran: set[BatchId] = set()
    for day in sorted(dates):
        if day == DELIVERY:
            for plant, (_, _, on_order) in fixture.stock.items():
                stock[plant] += on_order
        for rec in allocations:
            if day == rec.arrival_date:
                stock[rec.destination_plant_id] += rec.recommended_units
        for rec in allocations:
            if day == rec.release_date:
                stock[rec.source_plant_id] -= rec.recommended_units
                assert stock[rec.source_plant_id] >= 0
        for batch in sorted(item for item in fixture.batches if item.day == day):
            point = points.get(batch.line)
            for record in switches:
                if record.line_id == batch.line:
                    effective = [
                        move.to_batch for move in record.moves if move.date <= day
                    ]
                    if effective:
                        point = effective[-1]
                    break
            if point is not None and batch.number >= point:
                if (day - NOTICE).days >= SUBSTITUTE_LEAD_DAYS:
                    ran.add(batch.id)
            else:
                plant = fixture.plants[batch.line]
                if stock[plant] >= need:
                    stock[plant] -= need
                    ran.add(batch.id)
    return ran


@dataclass(frozen=True)
class Trial:
    name: str
    fixture: Fixture
    route: TransferRoute | None
    expected_units: int
    expected_receivers: tuple[bool, ...]


def measure(trial: Trial) -> None:
    store, inputs = trial.fixture.build(trial.route)
    plan_query = "SELECT * FROM kpi.switch_plan ORDER BY event_id, line_id"
    initial_plan = store.query(plan_query)
    switches_before = [record.model_dump() for record in inputs.switches]
    points = {row["line_id"]: row["switch_batch_no"] for row in initial_plan}
    before = replay(trial.fixture, points, inputs.switches)
    result = RecommendLeftoverStockReuse().run(inputs, make_context(store=store)).output
    records = result.recommendations
    assert result.count == len(records) == int(trial.expected_units > 0)
    units = sum(rec.recommended_units for rec in records)
    assert units == trial.expected_units
    stored = store.query("SELECT * FROM kpi.leftover_reuse_recommendations")
    assert len(stored) == result.count
    assert sum(row["recommended_units"] for row in stored) == units
    for rec in records:
        assert trial.route is not None
        assert (rec.source_plant_id, rec.destination_plant_id) == (
            trial.route.from_plant_id,
            trial.route.to_plant_id,
        )
        assert (rec.destination_line_id, rec.destination_batch_no) == RECEIVER.id
        assert rec.release_date == DELIVERY
        assert rec.arrival_date == RECEIVER.day

    after = replay(trial.fixture, points, inputs.switches, records)
    receivers = [
        batch for batch in sorted(trial.fixture.batches) if batch.line == "L02"
    ]
    expected_before = (
        (False,) * len(receivers) if trial.expected_units else trial.expected_receivers
    )
    assert tuple(batch.id in before for batch in receivers) == expected_before
    assert tuple(batch.id in after for batch in receivers) == trial.expected_receivers
    assert all(
        batch.id in before and batch.id in after
        for batch in trial.fixture.batches
        if batch.line != "L02"
    )
    newly_stopped = sorted(before - after)
    assert not newly_stopped
    same_plan = store.query(plan_query) == initial_plan
    same_switches = [
        record.model_dump() for record in inputs.switches
    ] == switches_before
    assert same_plan and same_switches
    outcomes = ", ".join(
        f"`{batch.line}|{batch.number}` {'runs' if batch.id in before else 'stops'}"
        f" → {'runs' if batch.id in after else 'stops'}"
        for batch in receivers
    )
    # Escape the pipe inside each batch ID so the printed rows can go into Markdown.
    outcomes = outcomes.replace("|", r"\|")
    print(f"| {trial.name} | {units} | {outcomes} | {len(newly_stopped)} | Yes | Yes |")


def main() -> None:
    positive = Fixture()
    route_check = replace(positive, receiving_stock=1)
    trials = [
        Trial("Cross-plant, confirmed", positive, ON_TIME, 3, (True,)),
        Trial("Cross-plant, no route", positive, None, 0, (False,)),
        Trial("Cross-plant, late route", positive, LATE, 0, (False,)),
        Trial(
            "Shared stock covers demand",
            replace(positive, receiving_plant="PL1"),
            None,
            0,
            (True,),
        ),
        Trial(
            "Quality hold limits surplus",
            replace(route_check, held=2),
            ON_TIME,
            0,
            (False,),
        ),
        Trial(
            "Future source demand",
            replace(positive, additional_batches=(FUTURE_SOURCE,)),
            ON_TIME,
            0,
            (False,),
        ),
        Trial("Route check, late route", route_check, LATE, 0, (False,)),
        Trial("Route check, reverse-only route", route_check, REVERSE, 0, (False,)),
        Trial(
            "Receiver already switched",
            replace(positive, receiver_switch=1),
            ON_TIME,
            0,
            (True,),
        ),
        Trial(
            "Two batches compete",
            replace(positive, additional_batches=(NEXT_RECEIVER,)),
            ON_TIME,
            3,
            (True, False),
        ),
    ]
    print(
        "| Trial | Units | Receiving batches (baseline → allocation) | Newly stopped | Checked switches unchanged | Initial plan unchanged |"
    )
    print("|---|---:|---|---:|---|---|")
    for trial in trials:
        measure(trial)


if __name__ == "__main__":
    main()
