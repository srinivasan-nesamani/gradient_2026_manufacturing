"""explode_bom: how many of each purchased part one product unit needs.

The bill of materials (clean.bom: parent_id, child_id, qty_per) is a tree of
products -> assemblies -> parts; the same part can sit on several branches and at
several depths. For every product in clean.products the block:
  1. walks every BOM path down from the product, multiplying qty_per along the path
     (a recursive SQL query; exact DECIMAL, never floats);
  2. stops with an error if a path is still going at `max_depth` levels (a cycle,
     or a BOM deeper than the use case allows), since the totals would be wrong;
  3. sums the path products per (product, purchased part): a purchased part is a
     node with no children of its own. Intermediate stock is ignored;
  4. writes kpi.part_use (product_id, part_id, use_per_unit, depth = the deepest
     path that reaches the part);
  5. joins the schedule to it and writes kpi.batch_part_need (line_id, batch_no,
     date, product_id, part_id, base_need = batch_qty x use_per_unit), left
     UNROUNDED: scenario multipliers, defects and rounding are applied later.

Exactness: qty_per has s decimals, so a path of d levels has at most s x d
decimals. Every step is cast to DECIMAL(38, s x max_depth), which is lossless for
every path the block accepts.
"""

from __future__ import annotations

import re

from pydantic import BaseModel, ConfigDict, Field

from contract.block import Block, BlockContext, BlockResult

_DECIMAL = re.compile(r"^DECIMAL\((\d+),(\d+)\)$")
_MAX_SCALE = 30  # DECIMAL(38, s) keeps 38 - s integer digits; 8 is plenty for counts


class ExplodeBomInput(BaseModel):
    """No inputs: reads clean.products, clean.bom and clean.schedule from the store."""

    model_config = ConfigDict(extra="forbid")


class ExplodeBomOutput(BaseModel):
    part_use_rows: int  # rows in kpi.part_use
    batch_need_rows: int  # rows in kpi.batch_part_need
    products: int  # products with at least one purchased part
    parts: int  # distinct purchased parts used by any product
    deepest: int  # deepest BOM path found (levels below the product)
    multi_path_pairs: int  # (product, part) pairs reached by more than one path
    products_without_parts: list[str]  # in clean.products but with no BOM rows
    summary: str


class ExplodeBomSettings(BaseModel):
    max_depth: int = Field(default=6, ge=1)


def _qty_scale(ctx: BlockContext) -> int:
    """Decimals of clean.bom.qty_per; it must be an exact DECIMAL."""
    columns = {
        r["column_name"]: str(r["column_type"])
        for r in ctx.store.query("DESCRIBE clean.bom")
    }
    for needed in ("parent_id", "child_id", "qty_per"):
        if needed not in columns:
            raise ValueError(f"clean.bom is missing column {needed!r}")
    match = _DECIMAL.match(columns["qty_per"].replace(" ", ""))
    if not match:
        raise ValueError(
            f"clean.bom.qty_per is {columns['qty_per']}, not an exact DECIMAL: "
            "load it through a typed loader (e.g. load_data)"
        )
    return int(match.group(2))


def _walk_sql(scale: int, max_depth: int) -> str:
    """A WITH query: `walk` holds one row per BOM path prefix from each product."""
    mult = f"DECIMAL(38,{scale})"
    return (
        "WITH RECURSIVE walk(product_id, node, mult, depth) AS ("
        f"SELECT product_id, product_id, CAST(1 AS {mult}), 0 FROM clean.products "
        "UNION ALL "
        f"SELECT w.product_id, b.child_id, CAST(w.mult * b.qty_per AS {mult}), "
        "w.depth + 1 FROM walk w JOIN clean.bom b ON b.parent_id = w.node "
        f"WHERE w.depth < {max_depth}"
        "), "
        "parents AS (SELECT DISTINCT parent_id FROM clean.bom) "
    )


class ExplodeBom(Block[ExplodeBomInput, ExplodeBomOutput]):
    name = "explode_bom"
    input_model = ExplodeBomInput
    output_model = ExplodeBomOutput
    settings_model = ExplodeBomSettings

    def run(
        self, inputs: ExplodeBomInput, ctx: BlockContext
    ) -> BlockResult[ExplodeBomOutput]:
        settings = ExplodeBomSettings.model_validate(ctx.settings)
        present = set(ctx.store.tables())
        for table in ("clean.products", "clean.bom", "clean.schedule"):
            if table not in present:
                raise ValueError(f"missing table {table}: run load_data first")

        scale = _qty_scale(ctx) * settings.max_depth
        if scale > _MAX_SCALE:
            raise ValueError(
                f"qty_per decimals x max_depth = {scale} > {_MAX_SCALE}: "
                "lower max_depth or the decimals of qty_per"
            )
        walk = _walk_sql(scale, settings.max_depth)

        # A node at max_depth that still has children: a cycle or too deep a BOM.
        too_deep = ctx.store.query(
            walk + "SELECT DISTINCT product_id, node FROM walk "
            f"WHERE depth = {settings.max_depth} "
            "AND node IN (SELECT parent_id FROM parents) "
            "ORDER BY product_id, node LIMIT 5"
        )
        if too_deep:
            where = ", ".join(f"{r['product_id']} at {r['node']}" for r in too_deep)
            ctx.decide(
                "clean.bom",
                "stopped",
                f"rule check: BOM path deeper than max_depth={settings.max_depth} "
                f"(cycle or too deep): {where}",
            )
            raise ValueError(
                f"BOM goes deeper than max_depth={settings.max_depth} "
                f"(a cycle, or raise max_depth): {where}"
            )

        leaves = (
            "FROM walk WHERE depth > 0 AND node NOT IN (SELECT parent_id FROM parents) "
            "GROUP BY product_id, node"
        )
        part_use_rows = ctx.store.write_query(
            "kpi.part_use",
            walk + "SELECT product_id, node AS part_id, "
            f"CAST(sum(mult) AS DECIMAL(38,{scale})) AS use_per_unit, "
            f"max(depth) AS depth {leaves} ORDER BY product_id, part_id",
        )
        stats = ctx.store.query(
            walk + ", uses AS (SELECT product_id, node AS part_id, "
            f"max(depth) AS depth, count(*) AS paths {leaves}) "
            "SELECT count(DISTINCT product_id) AS products, "
            "count(DISTINCT part_id) AS parts, COALESCE(max(depth), 0) AS deepest, "
            "count(*) FILTER (WHERE paths > 1) AS multi FROM uses"
        )[0]

        batch_need_rows = ctx.store.write_query(
            "kpi.batch_part_need",
            "SELECT s.line_id, s.batch_no, s.date, s.product_id, u.part_id, "
            f"CAST(s.batch_qty * u.use_per_unit AS DECIMAL(38,{scale})) AS base_need "
            "FROM clean.schedule s JOIN kpi.part_use u ON u.product_id = s.product_id "
            "ORDER BY s.line_id, s.batch_no, u.part_id",
        )

        without = [
            r["product_id"]
            for r in ctx.store.query(
                "SELECT product_id FROM clean.products WHERE product_id NOT IN "
                "(SELECT product_id FROM kpi.part_use) ORDER BY product_id"
            )
        ]
        for product in without:
            ctx.decide(
                product,
                "no purchased parts",
                "rule check: product has no BOM rows; it needs no parts",
            )
        ctx.decide(
            "kpi.part_use",
            f"{part_use_rows} (product, part) uses",
            "rule check: use per unit = sum over every BOM path of the product of "
            f"qty_per; {int(stats['multi'])} pairs reached by more than one path",
        )

        summary = (
            f"{part_use_rows} part uses for {int(stats['products'])} products "
            f"({int(stats['parts'])} parts, deepest {int(stats['deepest'])}); "
            f"{batch_need_rows} batch needs"
        )
        ctx.note(summary)
        return ctx.result(
            ExplodeBomOutput(
                part_use_rows=part_use_rows,
                batch_need_rows=batch_need_rows,
                products=int(stats["products"]),
                parts=int(stats["parts"]),
                deepest=int(stats["deepest"]),
                multi_path_pairs=int(stats["multi"]),
                products_without_parts=without,
                summary=summary,
            )
        )
