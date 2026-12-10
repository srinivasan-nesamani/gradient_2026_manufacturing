"""Confirm one substitute per event from a hard-spec checker's ranked passes.

Code-only version: the pick is match_hard_specs' top choice (it already ranks by
cost, lead time including recert, part_id); this block never re-ranks. It adds
the people-facing part: evidence ids, reasons, and a status that says when a
person must decide (no qualifying part, or the chosen part's text was flagged by
screen_untrusted_text).

Inputs are upstream outputs, field for field:
  candidates: $candidates.events  (match_hard_specs)
  events:     $where_used.events  (trace_where_used; gives the original part_id)
"""

from datetime import date
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from contract.block import Block, BlockContext, BlockResult
from contract.scoring import Evidence

HardCheck = Literal["family", "dimension", "rating", "material"]
CATALOGUE = "parts_catalogue.csv"
DISCONTINUATIONS = "discontinuations.csv"


# match_hard_specs' output models, copied field for field (blocks never import
# each other).
class RankedCandidate(BaseModel):
    part_id: str
    unit_cost: Decimal
    needs_recert: bool
    lead_time_incl_recert: int
    rank: int


class RejectedCandidate(BaseModel):
    part_id: str
    failed_spec: HardCheck


class EventMatch(BaseModel):
    event_id: str
    ranked_passes: list[RankedCandidate] = Field(default_factory=list)
    top_choice: RankedCandidate | None = None
    rejected: list[RejectedCandidate] = Field(default_factory=list)
    unsure: list[str] = Field(default_factory=list)


# trace_where_used's event shape, copied field for field.
class ProductUse(BaseModel):
    model_config = ConfigDict(extra="forbid")

    product_id: str
    depth: int
    affected: bool


class AffectedLine(BaseModel):
    model_config = ConfigDict(extra="forbid")

    line_id: str
    plant_id: str
    first_batch_no: int
    batches: int


class EventTrace(BaseModel):
    model_config = ConfigDict(extra="forbid")

    event_id: str
    part_id: str
    from_date: date
    products: list[ProductUse]
    lines: list[AffectedLine]
    required_certifications: list[str]
    batches: int
    problems: list[str]


class ChooseSubstituteInput(BaseModel):
    model_config = ConfigDict(extra="forbid")

    candidates: list[EventMatch]
    events: list[EventTrace]


class SubstituteChoice(BaseModel):
    """One results.json events record (SCHEMA §8) plus who decided and why."""

    event_id: str
    substitute: str | None
    needs_recert: bool
    rejected: list[RejectedCandidate]
    evidence: list[Evidence]
    decided_by: Literal["code", "agent", "person"]
    status: Literal["ok", "needs_person"]
    reasons: list[str]


class ChooseSubstituteOutput(BaseModel):
    events: list[SubstituteChoice]
    needs_person: int
    summary: str


class ChooseSubstituteSettings(BaseModel):
    model_config = ConfigDict(extra="forbid")

    use_agent: bool = False


class PartInfo(BaseModel):
    part_id: str
    spec_text: str
    safe_text: str | None
    text_flagged: bool


def _evidence(part: PartInfo) -> Evidence:
    """Catalogue row; quote = screened text only if it is verbatim spec_text
    (so text the screen removed never appears in evidence), else null."""
    quote = (
        part.safe_text if part.safe_text and part.safe_text in part.spec_text else None
    )
    return Evidence(source=CATALOGUE, id=part.part_id, quote=quote)


def _choose(
    match: EventMatch, trace: EventTrace, parts: dict[str, PartInfo]
) -> SubstituteChoice:
    """Code's choice: match_hard_specs' top choice, or none."""
    reasons: list[str] = []
    status: Literal["ok", "needs_person"] = "ok"
    top = match.top_choice
    if top is None:
        reasons.append("Code: no part passes every hard spec; a person must decide")
        if match.rejected:
            near = ", ".join(f"{r.part_id} ({r.failed_spec})" for r in match.rejected)
            reasons.append(f"Near-misses, information only: {near}")
        status = "needs_person"
    else:
        reasons.append(
            f"Code: top choice of {len(match.ranked_passes)} passing part(s) "
            f"(unit cost {top.unit_cost}, lead time incl. recert "
            f"{top.lead_time_incl_recert} days"
            + (", needs recertification)" if top.needs_recert else ")")
        )
        if parts[top.part_id].text_flagged:
            reasons.append(
                "Chosen part's spec text was flagged by screen_untrusted_text: "
                "needs human check"
            )
            status = "needs_person"
    if match.unsure:
        reasons.append(f"{len(match.unsure)} candidate(s) unsure, not checked")

    cited = [trace.part_id]
    if top is not None:
        cited.append(top.part_id)
    cited += [r.part_id for r in match.rejected]
    evidence = [Evidence(source=DISCONTINUATIONS, id=match.event_id, quote=None)]
    evidence += [_evidence(parts[p]) for p in dict.fromkeys(cited)]
    return SubstituteChoice(
        event_id=match.event_id,
        substitute=None if top is None else top.part_id,
        needs_recert=False if top is None else top.needs_recert,
        rejected=list(match.rejected),
        evidence=evidence,
        decided_by="code",
        status=status,
        reasons=reasons,
    )


def _table(choices: list[SubstituteChoice]) -> str:
    rows = ["event | substitute | recert | status       | decided by"]
    for c in choices:
        rows.append(
            f"{c.event_id:5} | {c.substitute or '(none)':10} | "
            f"{'yes' if c.needs_recert else 'no':6} | {c.status:12} | {c.decided_by}"
        )
    return "\n".join(rows)


class ChooseSubstitute(Block[ChooseSubstituteInput, ChooseSubstituteOutput]):
    name = "choose_substitute"
    input_model = ChooseSubstituteInput
    output_model = ChooseSubstituteOutput
    settings_model = ChooseSubstituteSettings

    def run(
        self, inputs: ChooseSubstituteInput, ctx: BlockContext
    ) -> BlockResult[ChooseSubstituteOutput]:
        settings = ChooseSubstituteSettings.model_validate(ctx.settings)
        traces = {t.event_id: t for t in inputs.events}
        missing = [m.event_id for m in inputs.candidates if m.event_id not in traces]
        if missing:
            raise ValueError(f"no where-used event for {', '.join(missing)}")
        parts = {
            p.part_id: p
            for p in map(
                PartInfo.model_validate,
                ctx.store.query(
                    "SELECT c.part_id, c.spec_text, s.safe_text, "
                    "COALESCE(CAST(p.text_flagged AS BOOLEAN), false) AS text_flagged "
                    "FROM clean.parts_catalogue c "
                    "LEFT JOIN clean.part_text_safe s ON s.part_id = c.part_id "
                    "LEFT JOIN clean.part_specs p ON p.part_id = c.part_id"
                ),
            )
        }
        if settings.use_agent:
            ctx.note("use_agent is on but the agent is not built yet; code decides")

        choices: list[SubstituteChoice] = []
        for match in inputs.candidates:
            choice = _choose(match, traces[match.event_id], parts)
            # AGENT LOOP GOES HERE (next session): when settings.use_agent and
            # ctx.model, let the agent settle unsure parts and explain; its pick
            # must be in match.ranked_passes (else one retry, then needs_person),
            # and on any stop/error keep `choice` (decided_by stays "code").
            choices.append(choice)
            ctx.decide(
                match.event_id, choice.substitute or "none", "; ".join(choice.reasons)
            )

        needs_person = sum(c.status == "needs_person" for c in choices)
        chosen = sum(c.substitute is not None for c in choices)
        summary = (
            f"{len(choices)} events: {chosen} with a substitute, "
            f"{needs_person} need a person"
        )
        ctx.note(f"Substitutes to approve:\n{_table(choices)}")
        ctx.note(summary)
        return ctx.result(
            ChooseSubstituteOutput(
                events=choices, needs_person=needs_person, summary=summary
            )
        )
