"""Draft manufacturing change notices from structured switchover facts."""

from __future__ import annotations

from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, TypeAdapter

from contract.block import Block, BlockContext, BlockResult
from contract.scoring import Evidence

EventId = Annotated[str, Field(pattern=r"^EV[0-9]{2}$")]
LineId = Annotated[str, Field(pattern=r"^L[0-9]{2}$")]
PartId = Annotated[str, Field(pattern=r"^PRT[0-9]{5}$")]
PositiveBatch = Annotated[int, Field(strict=True, gt=0)]
CataloguePartId = TypeAdapter(PartId)
RecertDays = TypeAdapter(Annotated[int, Field(strict=True, ge=0)])

# SCHEMA §8 defines these source names and composite keys.
EVIDENCE_KEYS = {
    "plants.csv": ("plants", "plant_id"),
    "lines.csv": ("lines", "line_id"),
    "products.csv": ("products", "product_id"),
    "bom.csv": ("bom", "parent_id, child_id"),
    "parts_catalogue.csv": ("parts_catalogue", "part_id"),
    "stock.csv": ("stock", "part_id, plant_id"),
    "schedule.csv": ("schedule", "line_id, batch_no"),
    "discontinuations.csv": ("discontinuations", "event_id"),
    "scenarios.csv": ("scenarios", "scenario_id, date, line_id"),
    "scenario_delays.csv": ("scenario_delays", "scenario_id, event_id"),
}

NOTICE = """# Change notice

- Event: {event_id}
- Part change: {part_id} → {substitute}
- Affected line: {line_id}
- Needs recertification: {needs_recert}
- Additional recertification days: {recert_days}
- Planned switch batch: {batch}
- Planned switch date: {date}
- Evidence IDs: {evidence}
- Approval reference: {approval_reference}
- Decided by: {decided_by}

The switch batch may move up to {max_move_per_day} batches a day as stock changes.
"""


class NoticeEvent(BaseModel):
    """Projection of the structured substitute decision."""

    model_config = ConfigDict(extra="forbid", strict=True)

    event_id: EventId
    substitute: PartId | None
    needs_recert: bool
    evidence: list[Evidence]
    decided_by: Literal["code", "agent", "person"]


class PlannedSwitch(BaseModel):
    """Projection of the affected line and its pre-simulation plan."""

    model_config = ConfigDict(extra="forbid", strict=True)

    event_id: EventId
    line_id: LineId
    planned_switch_batch: PositiveBatch | None


class DraftChangeNoticeInput(BaseModel):
    model_config = ConfigDict(extra="forbid")

    events: list[NoticeEvent]
    planned_switches: list[PlannedSwitch]
    approval_reference: Annotated[str, Field(pattern=r"^[A-Za-z0-9][A-Za-z0-9_.:/-]*$")]


class DraftChangeNoticeOutput(BaseModel):
    notices: list[str]


class DraftChangeNoticeSettings(BaseModel):
    model_config = ConfigDict(extra="forbid")

    # The daily move limit the re-planner and the limit checker enforce; set it
    # to the same value as theirs in usecase.yaml so the notice tells the truth.
    max_move_per_day: int = Field(default=3, ge=1)


def evidence_reference(evidence: Evidence, ctx: BlockContext) -> str:
    # Never render quotes or interpolate unvalidated source names into SQL.
    if evidence.source == "meta.json":
        exists = evidence.id in ctx.store.meta.get("params", {})
    elif evidence.source in EVIDENCE_KEYS:
        table, columns = EVIDENCE_KEYS[evidence.source]
        exists = bool(
            ctx.store.query(
                f"SELECT 1 FROM clean.{table} WHERE concat_ws('|', {columns}) = ?",
                [evidence.id],
            )
        )
    else:
        exists = False
    if not exists or not all(c.isalnum() or c in "|_-" for c in evidence.id):
        raise ValueError("Notice evidence must identify an existing source record")
    return f"{evidence.source} / {evidence.id}"


class DraftChangeNotice(Block[DraftChangeNoticeInput, DraftChangeNoticeOutput]):
    name = "draft_change_notice"
    input_model = DraftChangeNoticeInput
    output_model = DraftChangeNoticeOutput
    settings_model = DraftChangeNoticeSettings

    def run(
        self, inputs: DraftChangeNoticeInput, ctx: BlockContext
    ) -> BlockResult[DraftChangeNoticeOutput]:
        settings = DraftChangeNoticeSettings.model_validate(ctx.settings)
        events = {event.event_id: event for event in inputs.events}
        if len(events) != len(inputs.events):
            raise ValueError("Expected one substitute decision per event")

        plans: dict[tuple[str, str], int | None] = {}
        for plan in inputs.planned_switches:
            key = (plan.event_id, plan.line_id)
            if (
                plans.setdefault(key, plan.planned_switch_batch)
                != plan.planned_switch_batch
            ):
                raise ValueError(f"Conflicting planned batches for {key}")

        evidence_by_event: dict[str, str] = {}
        drafts: list[tuple[str, str, str]] = []
        for (event_id, line_id), batch in sorted(plans.items()):
            event = events[event_id]
            if event.substitute is None:
                continue
            if event_id not in evidence_by_event:
                if not ctx.store.query(
                    "SELECT 1 FROM clean.parts_catalogue WHERE part_id = ?",
                    [event.substitute],
                ):
                    raise ValueError(f"Unknown substitute for {event_id}")
                evidence_by_event[event_id] = ", ".join(
                    evidence_reference(item, ctx) for item in event.evidence
                )
                if not evidence_by_event[event_id]:
                    raise ValueError(f"Missing evidence for {event_id}")
            evidence = evidence_by_event[event_id]
            rows = ctx.store.query(
                "SELECT part_id FROM clean.discontinuations WHERE event_id = ?",
                [event_id],
            )
            if not rows:
                raise ValueError(f"Unknown discontinuation event {event_id}")
            part_id = CataloguePartId.validate_python(rows[0]["part_id"])
            switch_date = "Unscheduled"
            if batch is not None:
                schedule = ctx.store.query(
                    "SELECT date FROM clean.schedule WHERE line_id = ? AND batch_no = ?",
                    [line_id, batch],
                )
                if not schedule or schedule[0]["date"] is None:
                    raise ValueError(f"No schedule date for {line_id} batch {batch}")
                switch_date = str(schedule[0]["date"])
            elif not ctx.store.query(
                "SELECT 1 FROM clean.lines WHERE line_id = ?", [line_id]
            ):
                raise ValueError(f"Unknown affected line {line_id}")
            recert_days = (
                RecertDays.validate_python(ctx.store.meta["params"]["recert_days"])
                if event.needs_recert
                else 0
            )
            filename = f"change_notice_{event_id}_{line_id}.md"
            text = NOTICE.format(
                event_id=event_id,
                part_id=part_id,
                substitute=event.substitute,
                line_id=line_id,
                needs_recert="yes" if event.needs_recert else "no",
                recert_days=recert_days,
                batch=batch if batch is not None else "Unscheduled",
                date=switch_date,
                evidence=evidence,
                approval_reference=inputs.approval_reference,
                decided_by=event.decided_by,
                max_move_per_day=settings.max_move_per_day,
            )
            drafts.append(
                (
                    filename,
                    text,
                    f"Substitute decided by {event.decided_by}. Evidence: {evidence}",
                )
            )

        if drafts and (ctx.outbox is None or ctx.outbox.dry_run != ctx.dry_run):
            raise ValueError("A runner outbox matching the run mode is required")
        for filename, text, reason in drafts:
            assert ctx.outbox is not None
            ctx.outbox.write(filename, text)
            ctx.decide(filename, "planned" if ctx.dry_run else "drafted", reason)
        return ctx.result(
            DraftChangeNoticeOutput(notices=[name for name, _, _ in drafts])
        )
