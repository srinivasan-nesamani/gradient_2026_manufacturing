"""Draft purchase orders from substitute decisions and resolved plant quantities."""

from __future__ import annotations

from collections import defaultdict
from datetime import date, timedelta
from decimal import ROUND_HALF_UP, Decimal
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, TypeAdapter

from contract.block import Block, BlockContext, BlockResult, NoSettings

EventId = Annotated[str, Field(pattern=r"^EV[0-9]{2}$")]
PartId = Annotated[str, Field(pattern=r"^PRT[0-9]{5}$")]
PlantId = Annotated[str, Field(pattern=r"^PL[0-9]$")]
SupplierId = Annotated[str, Field(pattern=r"^SUP[0-9]{3}$")]
NonnegativeUnits = Annotated[int, Field(strict=True, ge=0)]

part_id_type = TypeAdapter(PartId)
supplier_id_type = TypeAdapter(SupplierId)
days_type = TypeAdapter(NonnegativeUnits)
date_type = TypeAdapter(date, config=ConfigDict(strict=True))
price_type = TypeAdapter(
    Annotated[Decimal, Field(strict=True, ge=0, allow_inf_nan=False)]
)
CENT = Decimal("0.01")

# Follow Block 12's fixed Markdown and structured-facts conventions.
PURCHASE_ORDER = """# Purchase order

- Event: {event_id}
- Part change: {original_part} → {substitute}
- Supplier: {supplier}
- Order date: {order_date}
- Expected arrival: {arrival}
- Needs recertification: {needs_recert}
- Additional recertification days: {recert_days}
- Evidence IDs: {evidence}
- Approval reference: {approval_reference}
- Decided by: {decided_by}

| Plant | Scenario 0 need | Buffer | Quantity | Line total (USD) |
| --- | ---: | ---: | ---: | ---: |
{lines}

- Total (USD): {total:.2f}
"""


class PurchaseEvent(BaseModel):
    model_config = ConfigDict(extra="forbid", strict=True)

    event_id: EventId
    substitute: PartId | None
    needs_recert: bool
    decided_by: Literal["code", "agent", "person"]


class PlantQuantity(BaseModel):
    """Already-resolved scenario-0 demand and safety-stock buffer for one plant."""

    model_config = ConfigDict(extra="forbid", strict=True)

    event_id: EventId
    plant_id: PlantId
    scenario_zero_need: NonnegativeUnits
    safety_stock_buffer: NonnegativeUnits


class DraftPurchaseOrderInput(BaseModel):
    model_config = ConfigDict(extra="forbid")

    events: list[PurchaseEvent]
    plant_quantities: list[PlantQuantity]
    approval_reference: Annotated[str, Field(pattern=r"^[A-Za-z0-9][A-Za-z0-9_.:/-]*$")]


class DraftPurchaseOrderOutput(BaseModel):
    orders: list[str]


class DraftPurchaseOrderSettings(NoSettings):
    pass


class DraftPurchaseOrder(Block[DraftPurchaseOrderInput, DraftPurchaseOrderOutput]):
    name = "draft_purchase_order"
    input_model = DraftPurchaseOrderInput
    output_model = DraftPurchaseOrderOutput
    settings_model = DraftPurchaseOrderSettings

    def run(
        self, inputs: DraftPurchaseOrderInput, ctx: BlockContext
    ) -> BlockResult[DraftPurchaseOrderOutput]:
        event_ids = {event.event_id for event in inputs.events}
        if len(event_ids) != len(inputs.events):
            raise ValueError("Expected one substitute decision per event")

        by_event: dict[str, dict[str, PlantQuantity]] = defaultdict(dict)
        for quantity in inputs.plant_quantities:
            if quantity.event_id not in event_ids:
                raise ValueError(f"Unknown quantity event {quantity.event_id}")
            plants = by_event[quantity.event_id]
            if quantity.plant_id in plants:
                raise ValueError(f"Duplicate plant quantity for {quantity.event_id}")
            plants[quantity.plant_id] = quantity

        drafts: list[tuple[str, str, str]] = []
        for event in sorted(inputs.events, key=lambda item: item.event_id):
            if event.substitute is None:
                continue
            plants = by_event[event.event_id]
            if not plants:
                raise ValueError(
                    f"Missing authoritative plant quantities for {event.event_id}"
                )
            drafts.append(self._draft(event, plants, inputs.approval_reference, ctx))

        if drafts and (ctx.outbox is None or ctx.outbox.dry_run != ctx.dry_run):
            raise ValueError("A runner outbox matching the run mode is required")
        for filename, text, reason in drafts:
            assert ctx.outbox is not None
            ctx.outbox.write(filename, text)
            ctx.decide(filename, "planned" if ctx.dry_run else "drafted", reason)
        return ctx.result(
            DraftPurchaseOrderOutput(orders=[name for name, _, _ in drafts])
        )

    @staticmethod
    def _draft(
        event: PurchaseEvent,
        plants: dict[str, PlantQuantity],
        approval_reference: str,
        ctx: BlockContext,
    ) -> tuple[str, str, str]:
        event_rows = ctx.store.query(
            "SELECT part_id, notice_date FROM clean.discontinuations WHERE event_id = ?",
            [event.event_id],
        )
        if len(event_rows) != 1:
            raise ValueError(f"Expected one discontinuation row for {event.event_id}")
        original_part = part_id_type.validate_python(event_rows[0]["part_id"])
        order_date = date_type.validate_python(event_rows[0]["notice_date"])
        catalogue = ctx.store.query(
            "SELECT supplier_id, lead_time_days, unit_cost FROM clean.parts_catalogue "
            "WHERE part_id = ?",
            [event.substitute],
        )
        if len(catalogue) != 1:
            raise ValueError(
                f"Expected one catalogue row for substitute {event.substitute}"
            )
        supplier = supplier_id_type.validate_python(catalogue[0]["supplier_id"])
        lead_time = days_type.validate_python(catalogue[0]["lead_time_days"])
        unit_cost = price_type.validate_python(catalogue[0]["unit_cost"])
        recert_days = (
            days_type.validate_python(ctx.store.meta["params"]["recert_days"])
            if event.needs_recert
            else 0
        )
        arrival = order_date + timedelta(days=lead_time + recert_days)
        evidence = [
            f"discontinuations.csv / {event.event_id}",
            f"parts_catalogue.csv / {event.substitute}",
        ]
        if event.needs_recert:
            evidence.append("meta.json / recert_days")

        stock_plants = {
            row["plant_id"]
            for row in ctx.store.query(
                "SELECT plant_id FROM clean.stock WHERE part_id = ?", [original_part]
            )
        }
        lines: list[str] = []
        total = Decimal(0)
        for plant_id, plant in sorted(plants.items()):
            if plant_id not in stock_plants:
                raise ValueError(f"Missing stock row for {original_part} at {plant_id}")
            evidence.append(f"stock.csv / {original_part}|{plant_id}")
            quantity = plant.scenario_zero_need + plant.safety_stock_buffer
            amount = (unit_cost * quantity).quantize(CENT, rounding=ROUND_HALF_UP)
            total += amount
            lines.append(
                f"| {plant_id} | {plant.scenario_zero_need} | {plant.safety_stock_buffer}"
                f" | {quantity} | {amount:.2f} |"
            )
        references = ", ".join(evidence)
        text = PURCHASE_ORDER.format(
            event_id=event.event_id,
            original_part=original_part,
            substitute=event.substitute,
            supplier=supplier,
            order_date=order_date,
            arrival=arrival,
            needs_recert="yes" if event.needs_recert else "no",
            recert_days=recert_days,
            evidence=references,
            approval_reference=approval_reference,
            decided_by=event.decided_by,
            lines="\n".join(lines),
            total=total,
        )
        return (
            f"purchase_order_{event.event_id}.md",
            text,
            f"Substitute decided by {event.decided_by}. Evidence: {references}",
        )
