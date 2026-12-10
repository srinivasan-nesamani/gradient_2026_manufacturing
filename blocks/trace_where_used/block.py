"""trace_where_used: for each event's part, every product, line, plant and batch
that uses it from the event's notice date on.

A batch is affected when it is dated on or after the notice date and its product's
bill of materials contains the part (a row in kpi.part_use, which already sums
every BOM path). For every event in clean.discontinuations the block:
  1. writes kpi.affected_batches: one row per affected batch, with its plant, the
     evidence id batch_id = "line_id|batch_no" and base_need (batch_qty x use per
     unit, unrounded) joined from kpi.batch_part_need;
  2. summarises the event with trace_where_used(): every product containing the
     part (+ deepest BOM depth, + whether it has an affected batch), every affected
     line with its plant, and the required certifications = the union over ALL
     products containing the part, not only the affected ones;
  3. reports problems: the part is in no BOM, no batch on/after the date, or a
     plant with more than max_lines_per_plant affected lines.

trace_where_used(store, part_id, from_date, ...) is a plain function on purpose:
block 8 copies it and wraps it as the agent tool trace_where_used(part_id).
"""

from __future__ import annotations

from datetime import date

from pydantic import BaseModel, ConfigDict, Field

from contract.block import Block, BlockContext, BlockResult
from contract.store import Store

# Affected batches of every (event_id, part_id, notice_date) row in {events}.
_AFFECTED_SQL = (
    "SELECT e.event_id, e.part_id, l.plant_id, s.line_id, s.batch_no, "
    "s.line_id || '|' || CAST(s.batch_no AS VARCHAR) AS batch_id, s.date, "
    "s.product_id, n.base_need "
    "FROM {events} e "
    "JOIN kpi.part_use u ON u.part_id = e.part_id "
    "JOIN clean.schedule s ON s.product_id = u.product_id AND s.date >= e.notice_date "
    "JOIN clean.lines l ON l.line_id = s.line_id "
    "JOIN kpi.batch_part_need n ON n.line_id = s.line_id "
    "AND n.batch_no = s.batch_no AND n.part_id = e.part_id"
)
_ORDER = " ORDER BY event_id, line_id, batch_no"
_NEEDED = (
    "clean.discontinuations",
    "clean.schedule",
    "clean.products",
    "clean.lines",
    "kpi.part_use",
    "kpi.batch_part_need",
)


class TraceWhereUsedInput(BaseModel):
    """No inputs: reads the clean.* and kpi.* tables of blocks 1 and 2."""

    model_config = ConfigDict(extra="forbid")


class ProductUse(BaseModel):
    product_id: str
    depth: int  # deepest BOM path from the product to the part
    affected: bool  # has a batch on/after the date


class AffectedLine(BaseModel):
    line_id: str
    plant_id: str
    first_batch_no: int  # first affected batch on this line
    batches: int  # affected batches on this line


class WhereUsed(BaseModel):
    part_id: str
    from_date: date
    products: list[ProductUse]
    lines: list[AffectedLine]
    required_certifications: list[str]  # union over ALL products containing the part
    batches: int
    problems: list[str]


class EventTrace(WhereUsed):
    event_id: str


class TraceWhereUsedOutput(BaseModel):
    events: list[EventTrace]
    affected_batch_rows: int
    problem_count: int
    summary: str


class TraceWhereUsedSettings(BaseModel):
    max_lines_per_plant: int = Field(default=1, ge=1)


def trace_where_used(
    store: Store, part_id: str, from_date: date, *, max_lines_per_plant: int
) -> WhereUsed:
    """Every product, line and plant that uses `part_id` on/after `from_date`."""
    products = store.query(
        "SELECT u.product_id, u.depth, p.required_certifications AS certs "
        "FROM kpi.part_use u JOIN clean.products p ON p.product_id = u.product_id "
        "WHERE u.part_id = ? ORDER BY u.product_id",
        [part_id],
    )
    events = "(SELECT NULL AS event_id, ?::VARCHAR AS part_id, ?::DATE AS notice_date)"
    lines = store.query(
        "SELECT line_id, plant_id, min(batch_no) AS first_batch_no, "
        "count(*) AS batches, list(DISTINCT product_id) AS products FROM ("
        + _AFFECTED_SQL.format(events=events)
        + ") GROUP BY line_id, plant_id ORDER BY line_id",
        [part_id, from_date],
    )
    hit = {p for row in lines for p in row["products"]}
    certs = sorted({c for row in products for c in row["certs"] or []})

    problems: list[str] = []
    if not products:
        problems.append(f"{part_id} is in no product's bill of materials")
    elif not lines:
        problems.append(f"no batch uses {part_id} on or after {from_date}")
    per_plant: dict[str, list[str]] = {}
    for row in lines:
        per_plant.setdefault(row["plant_id"], []).append(row["line_id"])
    for plant, at_plant in sorted(per_plant.items()):
        if len(at_plant) > max_lines_per_plant:
            problems.append(
                f"plant {plant} has {len(at_plant)} affected lines "
                f"({', '.join(at_plant)}) > max_lines_per_plant={max_lines_per_plant}"
            )

    return WhereUsed(
        part_id=part_id,
        from_date=from_date,
        products=[
            ProductUse(
                product_id=r["product_id"],
                depth=int(r["depth"]),
                affected=r["product_id"] in hit,
            )
            for r in products
        ],
        lines=[
            AffectedLine(
                line_id=r["line_id"],
                plant_id=r["plant_id"],
                first_batch_no=int(r["first_batch_no"]),
                batches=int(r["batches"]),
            )
            for r in lines
        ],
        required_certifications=certs,
        batches=sum(int(r["batches"]) for r in lines),
        problems=problems,
    )


class TraceWhereUsed(Block[TraceWhereUsedInput, TraceWhereUsedOutput]):
    name = "trace_where_used"
    input_model = TraceWhereUsedInput
    output_model = TraceWhereUsedOutput
    settings_model = TraceWhereUsedSettings

    def run(
        self, inputs: TraceWhereUsedInput, ctx: BlockContext
    ) -> BlockResult[TraceWhereUsedOutput]:
        settings = TraceWhereUsedSettings.model_validate(ctx.settings)
        present = set(ctx.store.tables())
        for table in _NEEDED:
            if table not in present:
                raise ValueError(
                    f"missing table {table}: run load_data and explode_bom first"
                )

        rows = ctx.store.write_query(
            "kpi.affected_batches",
            _AFFECTED_SQL.format(events="clean.discontinuations") + _ORDER,
        )

        events: list[EventTrace] = []
        for event in ctx.store.query(
            "SELECT event_id, part_id, notice_date FROM clean.discontinuations "
            "ORDER BY event_id"
        ):
            found = trace_where_used(
                ctx.store,
                event["part_id"],
                event["notice_date"],
                max_lines_per_plant=settings.max_lines_per_plant,
            )
            trace = EventTrace(event_id=event["event_id"], **found.model_dump())
            events.append(trace)
            firsts = ", ".join(
                f"{line.line_id}|{line.first_batch_no}" for line in trace.lines
            )
            ctx.decide(
                trace.event_id,
                f"{len(trace.lines)} lines, {trace.batches} batches affected",
                f"rule check: batches on/after {trace.from_date} of products "
                f"containing {trace.part_id}; first affected batch per line: "
                f"{firsts or 'none'}",
            )
            for problem in trace.problems:
                ctx.decide(trace.event_id, "problem", f"rule check: {problem}")

        problem_count = sum(len(e.problems) for e in events)
        summary = (
            f"{len(events)} events: {rows} affected batches on "
            f"{sum(len(e.lines) for e in events)} event lines; "
            f"{problem_count} problems"
        )
        ctx.note(summary)
        return ctx.result(
            TraceWhereUsedOutput(
                events=events,
                affected_batch_rows=rows,
                problem_count=problem_count,
                summary=summary,
            )
        )
