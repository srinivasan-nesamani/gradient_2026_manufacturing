"""Behaviour tests for build_plant_graph.

How every test works:
  1. store_with() builds a tiny hand-made factory (drawn below) as clean.* tables,
     typed exactly the way load_data writes them, inside an in-memory store.
  2. run() runs the block on it, with NO model in the context (none is needed).
  3. The test checks the graph that comes out: which nodes and edges exist, their
     props, and that contract.graph.Graph can load it and answer find / neighbors /
     path, the three lookups the block 8 agent gets through Graph.as_tools().

Graph words used below:
  node = a thing (plant, line, product, assembly, part, family, supplier)
  edge = a typed arrow between two nodes, source -> target (e.g. bom, runs)
  path = the chain of nodes linking two nodes (Graph.path ignores arrow direction)
"""

from __future__ import annotations

from typing import Any, cast

import pytest
from pydantic import ValidationError

from contract.block import make_context
from contract.graph import FindArgs, Graph, NeighborsArgs, PathArgs
from contract.store import Store

from .block import (
    BuildPlantGraph,
    BuildPlantGraphInput,
    BuildPlantGraphOutput,
    BuildPlantGraphSettings,
)

Row = dict[str, Any]  # one table row, as store.load_rows expects
Nodes = list[dict[str, Any]]  # what graph_find / graph_neighbors return

# The small hand-made factory every test uses (expected counts are worked out
# from this picture, by hand):
#   PL1 has L01, L02; PL2 has L03.
#   L01 runs PRD001, L02 runs PRD002, L03 runs PRD003.
#   PRD001 -> ASM0001 (x2) -> ASM0002 (x3) -> PRT00001 (x0.25)   (three levels)
#   PRD001 -> PRT00002 (x1);  PRD002 -> ASM0002 (x1) (shared assembly)
#   ASM0002 -> PRT00003 (x0.5);  PRD003 -> PRT00004 (x4)
#   Catalogue: PRT00001..4 plus PRT00009, in no BOM (a possible substitute).
#   Families: ball_bearing (PRT00001, PRT00009), roller_bearing (PRT00002),
#   relay (PRT00003, PRT00004). ball_bearing and roller_bearing are siblings.
#   Suppliers: SUP001 (PRT00001, PRT00002, PRT00009), SUP002 (PRT00003, PRT00004).

PLANTS = ["PL1", "PL2"]
LINES = [("L01", "PL1", 8), ("L02", "PL1", 6), ("L03", "PL2", 12)]
PRODUCTS = [
    ("PRD001", "L01", "ISO 9001|CE"),
    ("PRD002", "L02", ""),
    ("PRD003", "L03", ""),
]
BOM = [
    ("PRD001", "ASM0001", "2"),
    ("ASM0001", "ASM0002", "3"),
    ("ASM0002", "PRT00001", "0.25"),
    ("PRD001", "PRT00002", "1"),
    ("PRD002", "ASM0002", "1"),
    ("ASM0002", "PRT00003", "0.5"),
    ("PRD003", "PRT00004", "4"),
]
CATALOGUE = [
    ("PRT00001", "ball_bearing", "SUP001", "discontinued"),
    ("PRT00002", "roller_bearing", "SUP001", "active"),
    ("PRT00003", "relay", "SUP002", "active"),
    ("PRT00004", "relay", "SUP002", "active"),
    ("PRT00009", "ball_bearing", "SUP001", "active"),
]


def store_with(
    bom: list[tuple[str, str, str]] = BOM,
    catalogue: list[tuple[str, str, str, str]] = CATALOGUE,
) -> Store:
    """An in-memory store holding the factory above as clean.* tables, typed the
    way load_data writes them (ints, exact decimals, certifications as a list).
    Rows go into raw.* first, then SQL casts them into clean.*. A test may pass
    its own bom or catalogue to add an odd case."""
    store = Store()
    store.load_rows("raw.plants", [{"plant_id": p} for p in PLANTS])
    store.load_rows(
        "raw.lines",
        [{"line_id": li, "plant_id": p, "batch_hours": h} for li, p, h in LINES],
    )
    store.load_rows(
        "raw.products",
        [
            {"product_id": p, "line_id": li, "required_certifications": c}
            for p, li, c in PRODUCTS
        ],
    )
    store.load_rows(
        "raw.bom", [{"parent_id": a, "child_id": b, "qty_per": q} for a, b, q in bom]
    )
    store.load_rows(
        "raw.parts_catalogue",
        [
            {
                "part_id": p,
                "part_family": f,
                "supplier_id": s,
                "lead_time_days": 10,
                "unit_cost": "12.50",
                "status": st,
                "spec_text": "untrusted text, never copied",
            }
            for p, f, s, st in catalogue
        ],
    )
    store.write_query("clean.plants", "SELECT plant_id FROM raw.plants")
    store.write_query(
        "clean.lines",
        "SELECT line_id, plant_id, CAST(batch_hours AS BIGINT) AS batch_hours "
        "FROM raw.lines",
    )
    store.write_query(
        "clean.products",
        "SELECT product_id, line_id, list_filter(string_split("
        "CAST(required_certifications AS VARCHAR), '|'), lambda s: s <> '') "
        "AS required_certifications FROM raw.products",
    )
    store.write_query(
        "clean.bom",
        "SELECT parent_id, child_id, CAST(qty_per AS DECIMAL(10,2)) AS qty_per "
        "FROM raw.bom",
    )
    store.write_query(
        "clean.parts_catalogue",
        "SELECT part_id, part_family, supplier_id, "
        "CAST(lead_time_days AS BIGINT) AS lead_time_days, "
        "CAST(unit_cost AS DECIMAL(12,2)) AS unit_cost, status, spec_text "
        "FROM raw.parts_catalogue",
    )
    return store


def run(
    store: Store | None = None, settings: dict[str, Any] | None = None
) -> BuildPlantGraphOutput:
    """Run the block and return only its output.

    No model in the context: this block never needs one, so every test also
    proves it works without a model key."""
    ctx = make_context(store=store or store_with(), settings=settings)
    return BuildPlantGraph().run(BuildPlantGraphInput(), ctx).output


def edges_of(out: BuildPlantGraphOutput, kind: str) -> set[tuple[str, str]]:
    """Every (source, target) pair joined by an edge of one type."""
    return {(e.source, e.target) for e in out.graph.edges if e.type == kind}


def test_node_and_edge_counts_on_a_small_factory() -> None:
    """Normal case: one node per thing and one edge per link, counted by type.
    The numbers are counted by hand from the factory picture at the top."""
    out = run()
    assert out.node_counts == {
        "plant": 2,
        "line": 3,
        "product": 3,
        "assembly": 2,
        "part": 5,  # 4 in the BOM + 1 catalogue-only
        "family": 3,
        "supplier": 2,
    }
    assert out.edge_counts == {
        "has_line": 3,
        "runs": 3,
        "bom": 7,
        "in_family": 5,
        "sibling_of": 1,
        "supplied_by": 5,
    }
    assert len(out.graph.nodes) == 20 and len(out.graph.edges) == 24
    assert "20 nodes, 24 edges" in out.summary


def test_nodes_get_the_right_type_and_useful_props() -> None:
    """Each node gets the right type and the facts (props) the agent needs;
    exact decimals stay exact and untrusted spec_text is never copied."""
    out = run()
    nodes = {n.id: n for n in out.graph.nodes}
    # Assembly vs part comes from the BOM's shape, not from the id prefix.
    assert nodes["ASM0002"].type == "assembly"
    assert nodes["PRT00001"].type == "part"
    assert nodes["PRD001"].props["required_certifications"] == ["ISO 9001", "CE"]
    assert nodes["L03"].props == {"plant_id": "PL2", "batch_hours": 12}
    part = nodes["PRT00001"].props
    assert part["part_family"] == "ball_bearing" and part["status"] == "discontinued"
    assert part["unit_cost"] == "12.50"  # exact decimal kept as text
    assert "spec_text" not in part  # untrusted free text stays out of the graph


def test_multi_level_bom_path_product_assembly_assembly_part() -> None:
    """Multi-level BOM: PRD001 reaches PRT00001 through two assemblies, and every
    bom edge carries its qty_per. The BOM route is walked along bom edges only."""
    out = run()
    bom = {
        (e.source, e.target): e.props["qty_per"]
        for e in out.graph.edges
        if e.type == "bom"
    }
    assert bom[("PRD001", "ASM0001")] == "2.00"
    assert bom[("ASM0001", "ASM0002")] == "3.00"
    assert bom[("ASM0002", "PRT00001")] == "0.25"

    graph = Graph(out.graph)

    def down(node_id: str) -> set[str]:
        """Children of a node: one step down the BOM, following arrows."""
        return {
            n["id"] for n in graph.neighbors(node_id, edge_type="bom", direction="out")
        }

    assert "ASM0001" in down("PRD001")
    assert "ASM0002" in down("ASM0001")
    assert "PRT00001" in down("ASM0002")


def test_path_finds_a_shortest_link_but_ties_may_route_differently() -> None:
    """Graph.path ignores arrow direction and returns ONE shortest chain. Here two
    3-step chains tie: through the assemblies, or through the shared supplier
    (PRD001 -> PRT00002 -> SUP001 -> PRT00001). Which one comes back can change
    from run to run (contract/graph.py), so only the length is checked: path()
    means "linked", never "used in"."""
    path = Graph(run().graph).path("PRD001", "PRT00001")
    assert len(path) == 4 and path[0] == "PRD001" and path[-1] == "PRT00001"
    assert path in (
        ["PRD001", "ASM0001", "ASM0002", "PRT00001"],
        ["PRD001", "PRT00002", "SUP001", "PRT00001"],
    )


def test_sibling_link_only_between_paired_families() -> None:
    """Sibling families: one sibling_of edge for a pair whose two families are
    both in the data; a family whose partner is absent gets none."""
    out = run()
    assert edges_of(out, "sibling_of") == {("ball_bearing", "roller_bearing")}
    graph = Graph(out.graph)
    # One edge, found from either end.
    assert [
        n["id"] for n in graph.neighbors("roller_bearing", edge_type="sibling_of")
    ] == ["ball_bearing"]
    # relay's sibling (contactor) is not in the data: no link.
    assert graph.neighbors("relay", edge_type="sibling_of") == []


def test_pair_with_a_missing_family_is_skipped_and_recorded() -> None:
    """Edge case: relay's sibling (contactor) has no parts here, so that pair is
    skipped, and the skip is recorded with ctx.decide for a reviewer."""
    ctx = make_context(store=store_with())
    result = BuildPlantGraph().run(BuildPlantGraphInput(), ctx)
    skipped = [
        d for d in result.record.decisions if d.decision == "sibling pair skipped"
    ]
    assert any(d.subject == "relay|contactor" for d in skipped)


def test_as_tools_find_neighbors_and_path_work_on_the_output() -> None:
    """The block's output works with the three agent tools of Graph.as_tools():
    find parts of a family, list a part's neighbours, and find a path."""
    tools = {t.name: t for t in Graph(run().graph).as_tools()}

    # A tool returns plain `object` to the agent; here we know the shape.
    found = cast(
        Nodes,
        tools["graph_find"].fn(
            FindArgs(type="part", props={"part_family": "ball_bearing"})
        ),
    )
    assert [n["id"] for n in found] == ["PRT00001", "PRT00009"]  # incl. substitute

    near = cast(Nodes, tools["graph_neighbors"].fn(NeighborsArgs(node_id="PRT00009")))
    assert {(n["id"], n["edge"]) for n in near} == {
        ("ball_bearing", "in_family"),
        ("SUP001", "supplied_by"),
    }

    # Here the only shortest path is the where-used route (part -> product
    # -> line -> plant). On real data path() may shortcut through a family node,
    # so it means "linked", not "used at": see DESIGN.md section 2, block 3.
    path = tools["graph_path"].fn(PathArgs(source="PRT00004", target="PL2"))
    assert path == ["PRT00004", "PRD003", "L03", "PL2"]


def test_unused_parts_can_be_left_out() -> None:
    """Setting include_unused_parts = false drops catalogue parts no product
    uses (PRT00009) but keeps every BOM part."""
    out = run(settings={"include_unused_parts": False})
    ids = {n.id for n in out.graph.nodes}
    assert "PRT00009" not in ids and "PRT00001" in ids
    assert out.node_counts["part"] == 4


def test_bom_part_missing_from_catalogue_is_still_a_node() -> None:
    """Edge case: a BOM part with no catalogue row still becomes a part node
    (empty props, no family or supplier link), is recorded with ctx.decide,
    and the graph still loads."""
    bom = [*BOM, ("PRD003", "PRT00077", "1")]
    ctx = make_context(store=store_with(bom=bom))
    result = BuildPlantGraph().run(BuildPlantGraphInput(), ctx)
    nodes = {n.id: n for n in result.output.graph.nodes}
    assert nodes["PRT00077"].type == "part" and nodes["PRT00077"].props == {}
    assert ("PRD003", "PRT00077") in edges_of(result.output, "bom")
    linked = edges_of(result.output, "in_family") | edges_of(
        result.output, "supplied_by"
    )
    assert not any(source == "PRT00077" for source, _ in linked)
    assert any(d.subject == "PRT00077" for d in result.record.decisions)
    Graph(result.output.graph)  # every edge still points at a real node


def test_same_data_gives_the_same_graph() -> None:
    """Nodes are sorted by (type, id) and edges by (source, target, type), so
    two runs on the same data give identical output."""
    out = run()
    assert out.model_dump() == run().model_dump()
    rank = {t: i for i, t in enumerate(out.node_counts)}  # node types, in order
    node_keys = [(rank[n.type], n.id) for n in out.graph.nodes]
    edge_keys = [(e.source, e.target, e.type) for e in out.graph.edges]
    assert node_keys == sorted(node_keys) and edge_keys == sorted(edge_keys)


def test_bad_sibling_pair_setting_is_refused() -> None:
    """Boundary: a sibling pair must name exactly two different families."""
    with pytest.raises(ValidationError):
        BuildPlantGraphSettings(sibling_pairs=[["relay"]])
    with pytest.raises(ValidationError):
        BuildPlantGraphSettings(sibling_pairs=[["relay", "relay"]])
