"""Decide which events get drafts and hand the drafting blocks exactly what they
read.

A substitute event is drafted only when it has a substitute AND status "ok".
Events a person must still decide (status "needs_person": nothing qualified, a
flagged text, an agent stop, a limit break) get no notice and no order; they
are listed as "waiting for a person". This block only filters and projects:
every number (switch batch, need, buffer) comes from plan_switchover as is.

Inputs are upstream outputs, field for field:
  events:           $check.events              (check_switch_limits)
  planned_switches: $plan.planned_switches     (plan_switchover)
  plant_quantities: $plan.plant_quantities     (plan_switchover)
Outputs are draft_change_notice's and draft_purchase_order's input shapes.
"""

from decimal import Decimal
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field

from contract.block import Block, BlockContext, BlockResult, NoSettings
from contract.scoring import Evidence


# check_switch_limits' event shape, copied field for field (the agent summary is
# opaque: this block never reads it).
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


# plan_switchover's outputs for the drafting blocks, copied field for field.
class PlannedSwitch(BaseModel):
    model_config = ConfigDict(extra="forbid")

    event_id: str
    line_id: str
    planned_switch_batch: int | None


class PlantQuantity(BaseModel):
    model_config = ConfigDict(extra="forbid")

    event_id: str
    plant_id: str
    scenario_zero_need: int = Field(ge=0)
    safety_stock_buffer: int = Field(ge=0)


class PrepareDraftsInput(BaseModel):
    model_config = ConfigDict(extra="forbid")

    events: list[ChosenEvent]
    planned_switches: list[PlannedSwitch]
    plant_quantities: list[PlantQuantity]


# draft_change_notice's and draft_purchase_order's event shapes.
class NoticeEvent(BaseModel):
    event_id: str
    substitute: str
    needs_recert: bool
    evidence: list[Evidence]
    decided_by: Literal["code", "agent", "person"]


class PurchaseEvent(BaseModel):
    event_id: str
    substitute: str
    needs_recert: bool
    decided_by: Literal["code", "agent", "person"]


class PrepareDraftsOutput(BaseModel):
    notice_events: list[NoticeEvent]
    purchase_events: list[PurchaseEvent]
    planned_switches: list[PlannedSwitch]
    plant_quantities: list[PlantQuantity]
    waiting_for_person: list[str]  # event ids: status needs_person, nothing drafted
    no_substitute: list[str]  # event ids: status ok but no substitute
    summary: str


class PrepareDrafts(Block[PrepareDraftsInput, PrepareDraftsOutput]):
    name = "prepare_drafts"
    input_model = PrepareDraftsInput
    output_model = PrepareDraftsOutput
    settings_model = NoSettings

    def run(
        self, inputs: PrepareDraftsInput, ctx: BlockContext
    ) -> BlockResult[PrepareDraftsOutput]:
        drafted: list[tuple[ChosenEvent, str]] = []  # (event, its substitute)
        waiting: list[str] = []
        no_substitute: list[str] = []
        for e in inputs.events:
            if e.status == "needs_person":
                waiting.append(e.event_id)
                ctx.decide(
                    e.event_id,
                    "not drafted",
                    "Rule: status needs_person; waiting for a person, no notice "
                    "or order drafted",
                )
            elif e.substitute is None:
                no_substitute.append(e.event_id)
                ctx.decide(e.event_id, "not drafted", "Rule: no substitute")
            else:
                drafted.append((e, e.substitute))
                ctx.decide(
                    e.event_id,
                    "draft",
                    f"Rule: substitute {e.substitute}, status ok "
                    f"(decided by {e.decided_by})",
                )

        ids = {e.event_id for e, _ in drafted}
        planned = [p for p in inputs.planned_switches if p.event_id in ids]
        quantities = [q for q in inputs.plant_quantities if q.event_id in ids]
        unplanned = sorted(
            ids - {p.event_id for p in planned} | ids - {q.event_id for q in quantities}
        )
        if unplanned:
            raise ValueError(
                f"events to draft without plan rows from plan_switchover: "
                f"{', '.join(unplanned)}"
            )

        units = sum(
            (Decimal(q.scenario_zero_need + q.safety_stock_buffer) for q in quantities),
            Decimal(0),
        )
        summary = (
            f"{len(drafted)} event(s) to draft ({len(planned)} line notice(s), "
            f"{len(quantities)} plant order line(s), {units} units)"
        )
        if waiting:
            summary += (
                "; waiting for a person: no notice or order drafted: "
                + ", ".join(waiting)
            )
        if no_substitute:
            summary += "; no substitute: " + ", ".join(no_substitute)
        ctx.note(summary)
        return ctx.result(
            PrepareDraftsOutput(
                notice_events=[
                    NoticeEvent(
                        event_id=e.event_id,
                        substitute=substitute,
                        needs_recert=e.needs_recert,
                        evidence=e.evidence,
                        decided_by=e.decided_by,
                    )
                    for e, substitute in drafted
                ],
                purchase_events=[
                    PurchaseEvent(
                        event_id=e.event_id,
                        substitute=substitute,
                        needs_recert=e.needs_recert,
                        decided_by=e.decided_by,
                    )
                    for e, substitute in drafted
                ],
                planned_switches=planned,
                plant_quantities=quantities,
                waiting_for_person=waiting,
                no_substitute=no_substitute,
                summary=summary,
            )
        )
