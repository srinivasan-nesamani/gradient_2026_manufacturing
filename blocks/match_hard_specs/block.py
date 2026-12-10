"""Match and rank substitute parts using the Statement 4 hard-spec rules.

Reads clean.parts_catalogue (family, status, cost, lead time) and clean.part_specs
(written by read_spec_text). Its `events` input is trace_where_used's output
`events`, field for field: wire it as `events: $where_used.events`.
"""

from datetime import date
from decimal import ROUND_HALF_EVEN, Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

from contract.block import Block, BlockContext, BlockResult

HardCheck = Literal["family", "dimension", "rating", "material"]

# SCHEMA §3. Siblings share the same dimension names and rating kind.
FAMILY_PAIRS = (
    ("ball_bearing", "roller_bearing"),
    ("hex_bolt", "dowel_pin"),
    ("relay", "contactor"),
    ("o_ring", "quad_ring"),
    ("spur_gear", "helical_gear"),
    ("capacitor", "snubber_capacitor"),
    ("dc_motor", "gear_motor"),
)
SIBLINGS = {
    a: b for left, right in FAMILY_PAIRS for a, b in ((left, right), (right, left))
}

# Copied from the independent checker: symbol -> (kind, factor to base unit).
UNITS = {
    "N": ("load", Decimal(1)),
    "kN": ("load", Decimal(1000)),
    "mA": ("current", Decimal("0.001")),
    "A": ("current", Decimal(1)),
    "kPa": ("pressure", Decimal(1)),
    "bar": ("pressure", Decimal(100)),
    "MPa": ("pressure", Decimal(1000)),
    "Ncm": ("torque", Decimal("0.01")),
    "Nm": ("torque", Decimal(1)),
    "V": ("voltage", Decimal(1)),
    "kV": ("voltage", Decimal(1000)),
    "W": ("power", Decimal(1)),
    "kW": ("power", Decimal(1000)),
}


# The event shape trace_where_used outputs, copied field for field (blocks never
# import each other). Only event_id, part_id and required_certifications are used.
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


class MatchEvent(BaseModel):
    model_config = ConfigDict(extra="forbid")

    event_id: str
    part_id: str
    from_date: date
    products: list[ProductUse]
    lines: list[AffectedLine]
    required_certifications: list[str]  # union over all products using the part
    batches: int
    problems: list[str]


class MatchHardSpecsInput(BaseModel):
    model_config = ConfigDict(extra="forbid")

    events: list[MatchEvent]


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


class MatchHardSpecsOutput(BaseModel):
    events: list[EventMatch]


class MatchHardSpecsSettings(BaseModel):
    model_config = ConfigDict(extra="forbid")

    rounding_dp: int = Field(default=6, ge=0)


class Part(BaseModel):
    part_id: str
    part_family: str
    status: Literal["active", "discontinued"]
    unit_cost: Decimal
    lead_time_days: int


class ReadSpec(BaseModel):
    part_id: str
    read_by: Literal["rules", "ai", "failed"]
    confidence: float | None = Field(default=None, ge=0, le=1)
    dimensions: dict[str, Decimal] | None
    tolerance: Decimal | None
    rating_value: Decimal | None
    rating_unit: str | None
    material: str | None
    certs: set[str] | None


class CandidateRow(BaseModel):
    event_id: str
    part_id: str
    family: bool | None = None
    dimension: bool | None = None
    rating: bool | None = None
    material: bool | None = None
    certs: bool | None = None
    needs_recert: bool | None = None
    lead_time_incl_recert: int | None = None
    rank: int | None = None
    verdict: Literal["pass", "rejected", "fail", "unsure"] = "unsure"


def hard_spec_failures(
    original: ReadSpec,
    original_family: str,
    candidate: ReadSpec,
    candidate_family: str,
    quantum: Decimal,
) -> list[HardCheck]:
    """Copied from the checker, with the rounding quantum supplied by settings."""
    assert original.dimensions is not None and original.tolerance is not None
    assert candidate.dimensions is not None
    assert original.rating_unit is not None and original.rating_value is not None
    assert candidate.rating_unit is not None and candidate.rating_value is not None

    failures: list[HardCheck] = []
    if original_family != candidate_family:
        failures.append("family")
    if any(
        name not in candidate.dimensions
        or abs(candidate.dimensions[name] - value) > original.tolerance
        for name, value in original.dimensions.items()
    ):
        failures.append("dimension")
    original_kind, original_factor = UNITS[original.rating_unit]
    candidate_kind, candidate_factor = UNITS[candidate.rating_unit]
    converted = (candidate.rating_value * candidate_factor / original_factor).quantize(
        quantum, ROUND_HALF_EVEN
    )
    if original_kind != candidate_kind or converted < original.rating_value.quantize(
        quantum, ROUND_HALF_EVEN
    ):
        failures.append("rating")
    if original.material != candidate.material:
        failures.append("material")
    return failures


def _write_candidates(ctx: BlockContext, rows: list[CandidateRow]) -> None:
    # Store.write infers types from the first row. Explicit casts keep the schema
    # stable when a nullable check is missing in that row or there are no rows.
    if rows:
        ctx.store.write("clean.candidates", rows)
        source = "FROM clean.candidates"
        event_id, part_id, verdict = "event_id", "part_id", "verdict"
        family, dimension, rating, material, certs = (
            "family",
            "dimension",
            "rating",
            "material",
            "certs",
        )
        needs_recert, lead, rank = "needs_recert", "lead_time_incl_recert", "rank"
    else:
        source = "WHERE FALSE"
        event_id = part_id = verdict = "NULL"
        family = dimension = rating = material = certs = "NULL"
        needs_recert = lead = rank = "NULL"
    ctx.store.write_query(
        "clean.candidates",
        f"""SELECT {event_id}::VARCHAR AS event_id, {part_id}::VARCHAR AS part_id,
            {family}::BOOLEAN AS family, {dimension}::BOOLEAN AS dimension,
            {rating}::BOOLEAN AS rating, {material}::BOOLEAN AS material,
            {certs}::BOOLEAN AS certs, {needs_recert}::BOOLEAN AS needs_recert,
            {lead}::BIGINT AS lead_time_incl_recert, {rank}::BIGINT AS rank,
            {verdict}::VARCHAR AS verdict {source}""",
    )


class MatchHardSpecs(Block[MatchHardSpecsInput, MatchHardSpecsOutput]):
    name = "match_hard_specs"
    input_model = MatchHardSpecsInput
    output_model = MatchHardSpecsOutput
    settings_model = MatchHardSpecsSettings

    def run(
        self, inputs: MatchHardSpecsInput, ctx: BlockContext
    ) -> BlockResult[MatchHardSpecsOutput]:
        settings = MatchHardSpecsSettings.model_validate(ctx.settings)
        quantum = Decimal(1).scaleb(-settings.rounding_dp)
        recert_days = int(ctx.store.meta["params"]["recert_days"])
        catalogue = [
            Part.model_validate(row)
            for row in ctx.store.query(
                "SELECT part_id, part_family, status, unit_cost, lead_time_days "
                "FROM clean.parts_catalogue ORDER BY part_id"
            )
        ]
        parts = {part.part_id: part for part in catalogue}
        specs = {
            spec.part_id: spec
            for spec in map(
                ReadSpec.model_validate, ctx.store.query("FROM clean.part_specs")
            )
        }
        results: list[EventMatch] = []
        rows: list[CandidateRow] = []
        for event in inputs.events:
            original_part = parts[event.part_id]
            family = original_part.part_family
            original = specs.get(event.part_id)
            required = set(event.required_certifications)
            result = EventMatch(event_id=event.event_id)
            # Same tuple ordering as the independent checker.
            qualifying: list[tuple[Decimal, int, str, bool]] = []
            passing_rows: dict[str, CandidateRow] = {}
            for part in catalogue:
                if (
                    part.status != "active"
                    or part.part_id == event.part_id
                    or part.part_family not in (family, SIBLINGS.get(family))
                ):
                    continue
                row = CandidateRow(event_id=event.event_id, part_id=part.part_id)
                rows.append(row)
                candidate = specs.get(part.part_id)
                if (
                    original is None
                    or original.read_by == "failed"
                    or candidate is None
                    or candidate.read_by == "failed"
                ):
                    result.unsure.append(part.part_id)
                    ctx.decide(
                        f"{event.event_id}/{part.part_id}",
                        row.verdict,
                        "Rule: original or candidate spec reading is missing or failed",
                    )
                    continue
                failures = hard_spec_failures(
                    original, family, candidate, part.part_family, quantum
                )
                assert candidate.certs is not None
                row.family = "family" not in failures
                row.dimension = "dimension" not in failures
                row.rating = "rating" not in failures
                row.material = "material" not in failures
                row.certs = required <= candidate.certs
                row.needs_recert = not row.certs
                lead = part.lead_time_days + (recert_days if row.needs_recert else 0)
                row.lead_time_incl_recert = lead
                if not failures:
                    row.verdict = "pass"
                    qualifying.append(
                        (part.unit_cost, lead, part.part_id, row.needs_recert)
                    )
                    passing_rows[part.part_id] = row
                elif len(failures) == 1:
                    row.verdict = "rejected"
                    result.rejected.append(
                        RejectedCandidate(part_id=part.part_id, failed_spec=failures[0])
                    )
                else:
                    row.verdict = "fail"
                reason = ", ".join(failures) if failures else "all hard specs pass"
                if row.needs_recert:
                    reason += "; missing required certifications"
                ctx.decide(
                    f"{event.event_id}/{part.part_id}", row.verdict, f"Rule: {reason}"
                )

            qualifying.sort()
            for rank, (cost, lead, part_id, recert) in enumerate(qualifying, start=1):
                passing_rows[part_id].rank = rank
                result.ranked_passes.append(
                    RankedCandidate(
                        part_id=part_id,
                        unit_cost=cost,
                        needs_recert=recert,
                        lead_time_incl_recert=lead,
                        rank=rank,
                    )
                )
            if result.ranked_passes:
                result.top_choice = result.ranked_passes[0]
            results.append(result)

        _write_candidates(ctx, rows)
        return ctx.result(MatchHardSpecsOutput(events=results))
