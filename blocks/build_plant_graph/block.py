"""build_plant_graph: clean tables -> a knowledge graph of the plant (GraphFile).

A graph is two lists: nodes (things, each with an id, a type and props) and edges
(typed links source -> target). This block builds them from the clean tables:

  plant --has_line--> line --runs--> product --bom--> assembly --bom--> part
  part --in_family--> family --sibling_of-- family      part --supplied_by--> supplier

Assembly vs part comes from the BOM's shape, not from id prefixes: a BOM node that
is not a product and has children is an assembly; one with no children is a part.
Catalogue parts in no BOM (possible substitutes) are added too unless
include_unused_parts is false. Sibling families come from the sibling_pairs setting
(no data table holds them); a pair naming a family not in the data is skipped and
recorded. Each pair gets ONE sibling_of edge: Graph.neighbors and Graph.path look in
both directions, so two edges would list each sibling twice.

spec_text is never copied into the graph (untrusted free text; block 6 reads it).
Exact decimals stay exact: qty_per and unit_cost are kept as text ("0.25").
Nodes are sorted by (type, id) and edges by (source, target, type), so the same
data always gives the same graph.
The block writes no tables: the graph is its output, and contract.graph.Graph(...)
turns it into find / neighbors / path lookups (Graph.as_tools() for an agent).
"""

from __future__ import annotations

from collections import Counter
from typing import Any

from pydantic import BaseModel, ConfigDict, Field, field_validator

from contract.block import Block, BlockContext, BlockResult
from contract.graph import EdgeSpec, GraphFile, NodeSpec

# Node and edge types, in the order they are listed in the output.
NODE_TYPES = ["plant", "line", "product", "assembly", "part", "family", "supplier"]
EDGE_TYPES = ["has_line", "runs", "bom", "in_family", "sibling_of", "supplied_by"]

# Statement 4 default: the 7 sibling family pairs of data/SCHEMA.md section 3.
DEFAULT_SIBLING_PAIRS: list[list[str]] = [
    ["ball_bearing", "roller_bearing"],
    ["hex_bolt", "dowel_pin"],
    ["relay", "contactor"],
    ["o_ring", "quad_ring"],
    ["spur_gear", "helical_gear"],
    ["capacitor", "snubber_capacitor"],
    ["dc_motor", "gear_motor"],
]


class BuildPlantGraphInput(BaseModel):
    """No inputs: the block reads clean.* from the store."""

    model_config = ConfigDict(extra="forbid")


class BuildPlantGraphOutput(BaseModel):
    graph: GraphFile
    node_counts: dict[str, int]
    edge_counts: dict[str, int]
    summary: str


class BuildPlantGraphSettings(BaseModel):
    sibling_pairs: list[list[str]] = Field(
        default_factory=lambda: [list(p) for p in DEFAULT_SIBLING_PAIRS]
    )
    include_unused_parts: bool = True

    @field_validator("sibling_pairs")
    @classmethod
    def _two_different_families(cls, pairs: list[list[str]]) -> list[list[str]]:
        for pair in pairs:
            if len(pair) != 2 or pair[0] == pair[1]:
                raise ValueError(
                    f"sibling pair {pair!r} must name two different families"
                )
        return pairs


def _text(value: Any) -> str:
    """Exact text for a DECIMAL (no float rounding)."""
    return str(value)


class BuildPlantGraph(Block[BuildPlantGraphInput, BuildPlantGraphOutput]):
    name = "build_plant_graph"
    input_model = BuildPlantGraphInput
    output_model = BuildPlantGraphOutput
    settings_model = BuildPlantGraphSettings

    def run(
        self, inputs: BuildPlantGraphInput, ctx: BlockContext
    ) -> BlockResult[BuildPlantGraphOutput]:
        settings = BuildPlantGraphSettings.model_validate(ctx.settings)
        nodes: dict[str, NodeSpec] = {}
        edges: list[EdgeSpec] = []

        def add_node(
            node_id: str, kind: str, props: dict[str, Any] | None = None
        ) -> None:
            if node_id not in nodes:
                nodes[node_id] = NodeSpec(id=node_id, type=kind, props=props or {})

        def add_edge(source: str, target: str, kind: str, **props: Any) -> None:
            edges.append(EdgeSpec(source=source, target=target, type=kind, props=props))

        # Plants and lines.
        for row in ctx.store.query("SELECT plant_id FROM clean.plants"):
            add_node(row["plant_id"], "plant")
        for row in ctx.store.query(
            "SELECT line_id, plant_id, batch_hours FROM clean.lines"
        ):
            add_node(
                row["line_id"],
                "line",
                {"plant_id": row["plant_id"], "batch_hours": int(row["batch_hours"])},
            )
            add_edge(row["plant_id"], row["line_id"], "has_line")

        # Products, and the line that runs each one.
        products: set[str] = set()
        for row in ctx.store.query(
            "SELECT product_id, line_id, required_certifications FROM clean.products"
        ):
            products.add(row["product_id"])
            add_node(
                row["product_id"],
                "product",
                {
                    "line_id": row["line_id"],
                    "required_certifications": list(
                        row["required_certifications"] or []
                    ),
                },
            )
            add_edge(row["line_id"], row["product_id"], "runs")

        # Bill of materials: assembly = has children; part = has none.
        bom = ctx.store.query("SELECT parent_id, child_id, qty_per FROM clean.bom")
        parents = {r["parent_id"] for r in bom}
        children = {r["child_id"] for r in bom}
        bom_parts: set[str] = set()
        for node_id in sorted(parents | children):
            if node_id in products:
                continue
            if node_id in parents:
                add_node(node_id, "assembly")
            else:
                bom_parts.add(node_id)
        for node_id in sorted(parents - products - children):
            ctx.note(
                f"{node_id}: BOM parent that is no product nor child; kept as assembly"
            )

        # Parts from the catalogue, their families and suppliers.
        catalogue = ctx.store.query(
            "SELECT part_id, part_family, supplier_id, status, lead_time_days, "
            "unit_cost FROM clean.parts_catalogue"
        )
        families: set[str] = set()
        for row in catalogue:
            part = row["part_id"]
            if part not in bom_parts and not settings.include_unused_parts:
                continue
            if part in nodes:
                ctx.note(
                    f"{part}: catalogue part already a {nodes[part].type}; skipped"
                )
                continue
            add_node(
                part,
                "part",
                {
                    "part_family": row["part_family"],
                    "supplier_id": row["supplier_id"],
                    "status": row["status"],
                    "lead_time_days": int(row["lead_time_days"]),
                    "unit_cost": _text(row["unit_cost"]),
                },
            )
            families.add(row["part_family"])
            add_node(row["part_family"], "family")
            add_edge(part, row["part_family"], "in_family")
            add_node(row["supplier_id"], "supplier")
            add_edge(part, row["supplier_id"], "supplied_by")
        for part in sorted(bom_parts - nodes.keys()):
            add_node(part, "part")
            ctx.decide(
                part,
                "part without catalogue row",
                "rule: a BOM part missing from clean.parts_catalogue is kept as a "
                "node with no family, supplier or props",
            )
        for row in bom:
            add_edge(
                row["parent_id"], row["child_id"], "bom", qty_per=_text(row["qty_per"])
            )

        # Sibling families: one edge per pair whose two families are both present.
        for first, second in settings.sibling_pairs:
            missing = [f for f in (first, second) if f not in families]
            if missing:
                ctx.decide(
                    f"{first}|{second}",
                    "sibling pair skipped",
                    f"rule: family {', '.join(missing)} not in the parts catalogue",
                )
                continue
            add_edge(first, second, "sibling_of")

        # Safety net: Graph(...) refuses an edge to an unknown node.
        kept: list[EdgeSpec] = []
        for edge in edges:
            if edge.source in nodes and edge.target in nodes:
                kept.append(edge)
            else:
                ctx.note(
                    f"dropped {edge.type} edge {edge.source} -> {edge.target}: "
                    "unknown node"
                )

        # Same data -> same graph, in the same order: nodes by (type, id), edges by
        # (source, target, type). Note: Graph.path() can still pick a different
        # route among equally short ones from run to run (contract/graph.py walks
        # an undirected networkx view whose neighbour order follows Python's
        # hash seed), so callers must not rely on which tied route comes back.
        node_rank = {t: i for i, t in enumerate(NODE_TYPES)}
        graph = GraphFile(
            nodes=sorted(nodes.values(), key=lambda n: (node_rank[n.type], n.id)),
            edges=sorted(kept, key=lambda e: (e.source, e.target, e.type)),
        )
        node_count = Counter(n.type for n in graph.nodes)
        edge_count = Counter(e.type for e in graph.edges)
        node_counts = {t: node_count[t] for t in NODE_TYPES}
        edge_counts = {t: edge_count[t] for t in EDGE_TYPES}
        summary = f"{len(graph.nodes)} nodes, {len(graph.edges)} edges: " + ", ".join(
            f"{n} {t}" for t, n in node_counts.items()
        )
        ctx.note(summary)
        return ctx.result(
            BuildPlantGraphOutput(
                graph=graph,
                node_counts=node_counts,
                edge_counts=edge_counts,
                summary=summary,
            )
        )
