from datetime import date
from decimal import Decimal

import pytest

from contract.block import make_context
from contract.store import Store

from .block import RecommendLeftoverStockReuse, ReuseInput, ReuseOutput

OLD = "PRT00001"
NEW = "PRT00002"


def run(
    *,
    route_days: int | None = 1,
    source_stock: int = 7,
    held: int = 0,
    destination_stock: int = 2,
    same_plant: bool = False,
    source_demand: bool = False,
    destination_switch: bool = False,
    compete: bool = False,
) -> ReuseOutput:
    store = Store()
    store.meta = {"as_of_date": "2027-01-04", "params": {"recert_days": 30}}
    store.write("clean.plants", [{"plant_id": plant} for plant in ("PL1", "PL2")])
    receiving_plant = "PL1" if same_plant else "PL2"
    store.write(
        "clean.lines",
        [
            {"line_id": "L01", "plant_id": "PL1"},
            {"line_id": "L02", "plant_id": receiving_plant},
            {"line_id": "L03", "plant_id": "PL1"},
        ],
    )
    batches = [("L01", 1, 4), ("L01", 2, 5), ("L02", 1, 7)]
    if source_demand:
        batches.append(("L03", 1, 8))
    if compete:
        batches.append(("L02", 2, 7))
    schedule = [
        {
            "line_id": line,
            "batch_no": number,
            "date": date(2027, 1, day),
            "product_id": "PRD001",
            "batch_qty": 5,
        }
        for line, number, day in reversed(batches)
    ]
    store.write("clean.schedule", schedule)
    store.write(
        "kpi.batch_part_need",
        [
            {**batch, "part_id": OLD, "base_need": Decimal("4.000001")}
            for batch in schedule
        ],
    )
    store.write(
        "clean.stock",
        [
            {
                "part_id": OLD,
                "plant_id": plant,
                "on_hand": on_hand,
                "quality_hold_qty": hold,
                "on_order": 3 if plant == "PL1" else 0,
                "safety_stock": 2,
            }
            for plant, on_hand, hold in (
                ("PL1", source_stock, held),
                ("PL2", destination_stock, 0),
            )
        ],
    )
    store.write(
        "clean.discontinuations",
        [
            {
                "event_id": "EV01",
                "part_id": OLD,
                "notice_date": date(2027, 1, 4),
                "last_delivery_date": date(2027, 1, 6),
            }
        ],
    )
    store.write(
        "clean.parts_catalogue",
        [
            {"part_id": OLD, "lead_time_days": 0, "unit_cost": Decimal("1.25")},
            {"part_id": NEW, "lead_time_days": 1, "unit_cost": Decimal("2.00")},
        ],
    )
    store.write(
        "kpi.switch_plan",
        [
            {"event_id": "EV01", "line_id": line, "switch_batch_no": point}
            for line, point in (("L01", 1), ("L02", 1 if destination_switch else None))
        ],
    )
    inputs = ReuseInput.model_validate(
        {
            "events": [
                {
                    "event_id": "EV01",
                    "substitute": NEW,
                    "needs_recert": False,
                    "rejected": [],
                    "evidence": [],
                    "decided_by": "code",
                    "status": "ok",
                    "reasons": [],
                }
            ],
            "switches": [
                {
                    "event_id": "EV01",
                    "line_id": "L01",
                    "scenario_id": 0,
                    "switch_batch_no": 2,
                    "moves": [{"date": "2027-01-04", "from_batch": 1, "to_batch": 2}],
                    "evidence": [],
                },
                {
                    "event_id": "EV01",
                    "line_id": "L02",
                    "scenario_id": 0,
                    "switch_batch_no": 1 if destination_switch else None,
                    "moves": [],
                    "evidence": [],
                },
            ],
            **(
                {
                    "transfer_routes": [
                        {
                            "from_plant_id": "PL1",
                            "to_plant_id": "PL2",
                            "transit_days": route_days,
                        }
                    ]
                }
                if route_days is not None
                else {}
            ),
        }
    )
    result = RecommendLeftoverStockReuse().run(inputs, make_context(store=store))
    rows = store.query("SELECT * FROM kpi.leftover_reuse_recommendations")
    assert len(rows) == result.output.count == len(result.output.recommendations)
    if rows:
        assert (
            rows[0]["reused_stock_value"]
            == result.output.recommendations[0].reused_stock_value
        )
        assert result.record.decisions
    return result.output


def test_cross_plant_arrives_on_batch_date() -> None:
    output = run()
    assert output.count == 1
    rec = output.recommendations[0]
    assert (rec.source_plant_id, rec.destination_plant_id) == ("PL1", "PL2")
    assert rec.release_date == date(2027, 1, 6)
    assert rec.arrival_date == date(2027, 1, 7)
    assert rec.recommended_units == 3
    assert rec.remaining_surplus_units == 2
    assert rec.reused_stock_value == Decimal("3.75")
    assert {ref.id for ref in rec.evidence if ref.source == "schedule.csv"} == {
        "L01|2",
        "L02|1",
    }
    assert run(route_days=None).count == 0


def test_shared_stock_already_covers_demand() -> None:
    assert run(same_plant=True, route_days=None).count == 0


def test_held_stock_is_unusable() -> None:
    assert run(destination_stock=1).count == 1
    assert run(held=2, destination_stock=1).count == 0


def test_future_source_demand_is_reserved() -> None:
    assert run(source_demand=True).count == 0


@pytest.mark.parametrize("days", [2, None])
def test_late_or_unknown_route(days: int | None) -> None:
    assert run(route_days=days).count == 0


def test_receiving_batch_has_switched() -> None:
    assert run(destination_switch=True).count == 0


def test_competing_batches_share_surplus_in_schedule_order() -> None:
    output = run(compete=True)
    assert output.count == 1
    assert output.recommendations[0].destination_batch_no == 1
