from __future__ import annotations

import csv
from pathlib import Path

import networkx as nx
import pytest

from contract.graph import Graph, GraphFile
from graph.builder import COLUMNS, build_graph, write_graph
from usecase.run import ROOT, run_usecase


@pytest.fixture
def dataset(tmp_path: Path) -> Path:
    """Two products share ASM0001, and PRD001 reaches the part twice."""
    tables = {
        "plants.csv": "PL1\n",
        "lines.csv": "L01,PL1,4,30\nL02,PL1,6,30\n",
        "products.csv": "PRD001,L01,RoHS\nPRD002,L02,\n",
        "bom.csv": (
            "PRD001,PRT00001,0.5\nPRD001,ASM0001,2\nPRD002,ASM0001,3\n"
            "ASM0001,ASM0002,1.25\nASM0002,PRT00001,4\n"
        ),
        "parts_catalogue.csv": (
            "PRT00001,ball_bearing,SUP001,10,1.50,discontinued,"
            '"Ball bearing, 25.00 x 52.00 x 15.00 mm, tolerance ±0.02 mm. '
            'Rating 14.2 kN. Material: chrome steel. Certifications: RoHS."\n'
            "PRT00002,ball_bearing,SUP001,10,2.50,active,"
            '"Free-form material and dimensions. No guarantee of RoHS."\n'
        ),
        "stock.csv": "PRT00001,PL1,20,2,4,5\n",
        "schedule.csv": "2027-08-16,L01,PRD001,1,20\n2027-08-16,L02,PRD002,1,20\n",
        "discontinuations.csv": "EV01,PRT00001,2027-08-16,2027-08-18\n",
    }
    for name, rows in tables.items():
        (tmp_path / name).write_text(
            COLUMNS[name].replace(" ", ",") + "\n" + rows, encoding="utf-8"
        )
    (tmp_path / "meta.json").write_text(
        '{"statement":4,"seed":123,"as_of_date":"2027-08-16","params":{"recert_days":30}}',
        encoding="utf-8",
    )
    return tmp_path


def test_current_dataset_graph() -> None:
    dataset_dir = ROOT / "data/out"
    if not (dataset_dir / "plants.csv").is_file():
        pytest.skip("Local generated manufacturing dataset is absent")
    data = build_graph(dataset_dir)
    assert GraphFile.model_validate(data.model_dump()) == data
    by_id = {node.id: node for node in data.nodes}
    assert len(by_id) == len(data.nodes) == len(Graph(data))
    assert all(edge.source in by_id and edge.target in by_id for edge in data.edges)

    with (dataset_dir / "parts_catalogue.csv").open(
        encoding="utf-8", newline=""
    ) as handle:
        for row in csv.DictReader(handle):
            assert by_id[row["part_id"]].props["spec_text"] == row["spec_text"]

    bom_edges = {
        edge.props["id"]: edge for edge in data.edges if edge.type == "contains"
    }
    with (dataset_dir / "bom.csv").open(encoding="utf-8", newline="") as handle:
        for row in csv.DictReader(handle):
            edge = bom_edges.pop(f"{row['parent_id']}|{row['child_id']}")
            assert edge.props["qty_per"] == float(row["qty_per"])
            assert (edge.source, edge.target) == (row["parent_id"], row["child_id"])
    assert not bom_edges


def test_shared_assembly_keeps_every_directed_bom_path(dataset: Path) -> None:
    data = build_graph(dataset)
    bom: nx.MultiDiGraph[str] = nx.MultiDiGraph()
    for edge in data.edges:
        if edge.type == "contains":
            bom.add_edge(edge.source, edge.target, **edge.props)
    assert set(bom.predecessors("ASM0001")) == {"PRD001", "PRD002"}
    assert set(map(tuple, nx.all_simple_paths(bom, "PRD001", "PRT00001"))) == {
        ("PRD001", "PRT00001"),
        ("PRD001", "ASM0001", "ASM0002", "PRT00001"),
    }
    quantities = bom.edges
    assert quantities["PRD001", "PRT00001", 0]["qty_per"] == 0.5
    assert quantities["ASM0001", "ASM0002", 0]["qty_per"] == 1.25
    assert {
        (edge.source, edge.target, edge.props["id"])
        for edge in data.edges
        if edge.type == "has_certification"
    } == {("PRT00001", "certification:RoHS", "PRT00001")}


def test_runtime_build_and_file_export_without_scenario_or_scoring_data(
    dataset: Path,
) -> None:
    path = dataset / "graph.json"
    assert not path.exists()
    result = run_usecase(
        ROOT / "usecase/usecase.yaml",
        data_dir=dataset,
        model=None,
        write_record=False,
        log=lambda _: None,
    )
    assert result.record.status == "ok"
    assert result.record.total_model_calls == 0
    assert not path.exists()
    built = write_graph(dataset)
    assert result.outputs["manufacturing_graph"] == built
    assert (
        Graph.load(path).neighbors("EV01", edge_type="affects")[0]["id"] == "PRT00001"
    )

    first_export = path.read_bytes()
    bom = dataset / "bom.csv"
    header, *rows = bom.read_text(encoding="utf-8").splitlines()
    bom.write_text("\n".join([header, *reversed(rows)]) + "\n", encoding="utf-8")
    assert write_graph(dataset) == built
    assert path.read_bytes() == first_export
    assert all(
        edge.props["source"] in COLUMNS and edge.props["id"] for edge in built.edges
    )


@pytest.mark.parametrize(
    ("filename", "old", "new", "message"),
    [
        ("bom.csv", "ASM0002,PRT00001,4", "ASM0002,ASM0001,4", "BOM contains a cycle"),
        ("bom.csv", "ASM0002,PRT00001,4", "ASM0002,PRT99999,4", "unknown node"),
        ("bom.csv", "1.25", "NaN", "invalid qty_per"),
        ("bom.csv", "1.25", "0.251", "invalid qty_per"),
        ("products.csv", "PRD001,L01", "PRD001,L02", "product belongs to another line"),
        ("products.csv", "PRD002", "PRD001", "duplicate node ID"),
        ("stock.csv", "PRT00001,PL1", "PRT00002,PL1", "one row per BOM part and plant"),
        (
            "discontinuations.csv",
            "EV01,PRT00001",
            "EV01,PRT00002",
            "discontinued BOM part",
        ),
    ],
)
def test_invalid_graph_inputs(
    dataset: Path, filename: str, old: str, new: str, message: str
) -> None:
    path = dataset / filename
    path.write_text(
        path.read_text(encoding="utf-8").replace(old, new), encoding="utf-8"
    )
    with pytest.raises(ValueError, match=message):
        build_graph(dataset)
