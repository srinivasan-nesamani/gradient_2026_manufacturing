"""Build the Statement 4 graph from the binding manufacturing dataset."""

from __future__ import annotations

import argparse
import csv
import json
import re
from collections.abc import Iterator
from datetime import date
from decimal import Decimal
from pathlib import Path
from tempfile import TemporaryDirectory
from typing import Any

import networkx as nx

from contract.graph import EdgeSpec, Graph, GraphFile, NodeSpec
from contract.scoring import is_key_path
from data.generate import (
    BASE_RANGE,
    CERTS,
    FAMILIES,
    UNITS,
    kind_of,
    pair_of,
    parse_structured,
)

COLUMNS = {
    "plants.csv": "plant_id",
    "lines.csv": "line_id plant_id batch_hours setup_minutes",
    "products.csv": "product_id line_id required_certifications",
    "bom.csv": "parent_id child_id qty_per",
    "parts_catalogue.csv": "part_id part_family supplier_id lead_time_days unit_cost status spec_text",
    "stock.csv": "part_id plant_id on_hand on_order quality_hold_qty safety_stock",
    "schedule.csv": "date line_id product_id batch_no batch_qty",
    "discontinuations.csv": "event_id part_id notice_date last_delivery_date",
}

BUSINESS_IDS = {
    "plant": r"PL[0-9]",
    "line": r"L[0-9]{2}",
    "product": r"PRD[0-9]{3}",
    "assembly": r"ASM[0-9]{4}",
    "part": r"PRT[0-9]{5}",
    "supplier": r"SUP[0-9]{3}",
    "discontinuation": r"EV[0-9]{2}",
}

ENDPOINTS = {
    "has_line": ({"plant"}, {"line"}),
    "produces": ({"line"}, {"product"}),
    "contains": ({"product", "assembly"}, {"assembly", "part"}),
    "supplied_by": ({"part"}, {"supplier"}),
    "belongs_to": ({"part"}, {"part_family"}),
    "has_stock": ({"plant"}, {"stock"}),
    "stock_of": ({"stock"}, {"part"}),
    "has_batch": ({"line"}, {"batch"}),
    "manufactures": ({"batch"}, {"product"}),
    "affects": ({"discontinuation"}, {"part"}),
    "requires_certification": ({"product"}, {"certification"}),
    "has_certification": ({"part"}, {"certification"}),
}

KPI_DEFINITIONS = {
    "usable_stock": (
        "part units",
        "Initial usable old-part stock = on_hand - quality_hold_qty. Safety stock is usable. "
        "All on_order arrives at the start of last_delivery_date. Holds are never released.",
    ),
    "bom_part_consumption": (
        "part units per product unit; whole part units per batch",
        "Per product unit, sum the products of qty_per along every directed BOM path to the part. "
        "Ignore assembly stock. Batch use = ceil(round(batch_qty × use per product unit × "
        "use_multiplier × (1 + defect_rate), 6)). A stopped batch consumes nothing.",
    ),
    "effective_substitute_lead_time": (
        "days",
        "lead_time_days + recert_days if re-certification is required, otherwise lead_time_days. "
        "Expected arrival = notice_date + effective lead time. Actual arrival also adds the "
        "scenario supplier delay, which becomes known on the expected arrival date.",
    ),
    "scrap_cost": (
        "USD",
        "Sum end-of-day-90 usable old-part units × old-part unit_cost at plants with at least "
        "one affected line and where every affected line has switched. Exclude events with "
        "no qualifying substitute.",
    ),
    "production_stoppage_hours": (
        "hours",
        "Sum stopped batches × batch_hours by line. Exclude events with no qualifying substitute.",
    ),
    "substitute_selection_accuracy": (
        "correct events out of 10",
        "Count events matching both the correct substitute (including null) and needs_recert. "
        "Pass requires at least 8 of 10 and every selected part passing the hard-spec rule.",
    ),
    "schedule_move_compliance": (
        "pass/fail for every move",
        "Per event, line, scenario and day, sum abs(to_batch - from_batch) across moves; "
        "the sum must be at most 3. For this limit, null from_batch counts as the line's last "
        "batch_no + 1. The pre-day-1 plan is excluded. Moves precede the day's batches, "
        "touch only unrun batches, and cannot set a point earlier than the first batch on or "
        "after expected arrival. to_batch must be non-null and differ from from_batch. "
        "Moves use only earlier days' scenario rows and delays known by that date.",
    ),
}


def _dataset_file(dataset_dir: Path, filename: str) -> Path:
    path = (dataset_dir / filename).resolve()
    if is_key_path(path):
        raise ValueError("Graph input and output paths must be outside scoring data")
    return path


def _rows(dataset_dir: Path, filename: str) -> Iterator[dict[str, str]]:
    columns = COLUMNS[filename].split()
    with _dataset_file(dataset_dir, filename).open(
        encoding="utf-8-sig", newline=""
    ) as handle:
        reader = csv.DictReader(handle)
        if reader.fieldnames != columns:
            raise ValueError(f"{filename}: expected columns {columns}")
        rows = []
        for row in reader:
            if None in row or any(row[column] is None for column in columns):
                raise ValueError(
                    f"{filename}:{reader.line_num}: incorrect number of fields"
                )
            rows.append(row)
    yield from sorted(rows, key=lambda row: tuple(row[column] for column in columns))


def _catalogue_certifications(text: str, family: str) -> list[str]:
    """Use the shared structured parser and validate the binding value ranges."""
    parsed = parse_structured(text, family)
    if parsed is None:
        return []
    kind, factor = UNITS[parsed["unit"]]
    low, high = BASE_RANGE[kind]
    certs: list[str] = parsed["certs"]
    if (
        kind != kind_of(family)
        or not low <= parsed["rating"] * factor <= high
        or parsed["tol"] not in {Decimal(tol) for tol in pair_of(family)["tols"]}
        or any(not 1 <= value <= 400 for value in parsed["dims"].values())
        or len(set(certs)) != len(certs)
    ):
        return []
    return certs


def _bom_quantity(text: str, row_id: str) -> float:
    if not re.fullmatch(r"[0-9]+(?:\.[0-9]{1,2})?", text):
        raise ValueError(f"bom.csv {row_id}: invalid qty_per {text!r}")
    value = Decimal(text)
    if not Decimal("0.25") <= value <= 8:
        raise ValueError(f"bom.csv {row_id}: invalid qty_per {text!r}")
    return float(value)


class _Builder:
    def __init__(self) -> None:
        self.nodes: dict[str, NodeSpec] = {}
        self.edges: dict[tuple[str, str, str], EdgeSpec] = {}

    def node(
        self,
        node_id: str,
        kind: str,
        evidence: dict[str, str],
        *,
        derived: bool = False,
        **props: Any,
    ) -> None:
        pattern = BUSINESS_IDS.get(kind)
        if pattern and not re.fullmatch(pattern, node_id):
            raise ValueError(f"{evidence}: invalid {kind} ID {node_id!r}")
        if node_id in self.nodes:
            if derived and self.nodes[node_id].type == kind:
                return
            raise ValueError(f"{evidence}: duplicate node ID {node_id!r}")
        self.nodes[node_id] = NodeSpec(
            id=node_id, type=kind, props={**props, **evidence}
        )

    def edge(
        self,
        source: str,
        target: str,
        kind: str,
        evidence: dict[str, str],
        **props: Any,
    ) -> None:
        key = (source, target, kind)
        if key in self.edges:
            raise ValueError(f"{evidence}: duplicate edge {key}")
        self.edges[key] = EdgeSpec(
            source=source, target=target, type=kind, props={**props, **evidence}
        )

    def finish(self) -> GraphFile:
        bom: nx.MultiDiGraph[str] = nx.MultiDiGraph()
        for edge in self.edges.values():
            allowed_sources, allowed_targets = ENDPOINTS[edge.type]
            for endpoint, allowed in (
                (edge.source, allowed_sources),
                (edge.target, allowed_targets),
            ):
                if endpoint not in self.nodes:
                    raise ValueError(
                        f"{edge.props}: {edge.type} points at unknown node {endpoint!r}"
                    )
                if self.nodes[endpoint].type not in allowed:
                    raise ValueError(
                        f"{edge.props}: invalid {edge.type} endpoint {endpoint!r}"
                    )
            if edge.type == "contains":
                bom.add_edge(edge.source, edge.target, qty_per=edge.props["qty_per"])
        if not nx.is_directed_acyclic_graph(bom):
            raise ValueError(f"BOM contains a cycle: {nx.find_cycle(bom)}")
        for node_id in bom:
            if self.nodes[node_id].type == "assembly" and (
                not bom.in_degree(node_id) or not bom.out_degree(node_id)
            ):
                raise ValueError(
                    f"bom.csv: assembly {node_id} must be both a parent and a child"
                )
        self._validate_relationships(bom)
        data = GraphFile.model_validate(
            {
                "nodes": [self.nodes[key].model_dump() for key in sorted(self.nodes)],
                "edges": [self.edges[key].model_dump() for key in sorted(self.edges)],
            }
        )
        Graph(data)
        return data

    def _validate_relationships(self, bom: nx.MultiDiGraph[str]) -> None:
        plants = {node.id for node in self.nodes.values() if node.type == "plant"}
        bom_parts = {node_id for node_id in bom if self.nodes[node_id].type == "part"}
        expected_stock = {(part, plant) for part in bom_parts for plant in plants}
        actual_stock = set()
        event_parts = set()
        for node in self.nodes.values():
            props = node.props
            if node.type == "stock":
                actual_stock.add((props["part_id"], props["plant_id"]))
            elif node.type == "batch":
                product = self.nodes[props["product_id"]]
                if product.props["line_id"] != props["line_id"]:
                    raise ValueError(
                        f"schedule.csv {props['id']}: product belongs to another line"
                    )
            elif node.type == "discontinuation":
                part = props["part_id"]
                if (
                    part in event_parts
                    or part not in bom_parts
                    or self.nodes[part].props["status"] != "discontinued"
                ):
                    raise ValueError(
                        f"discontinuations.csv {props['id']}: expected a distinct, discontinued BOM part"
                    )
                event_parts.add(part)
        if actual_stock != expected_stock:
            missing = sorted(expected_stock - actual_stock)[:3]
            extra = sorted(actual_stock - expected_stock)[:3]
            raise ValueError(
                f"stock.csv: expected one row per BOM part and plant (missing {missing}, extra {extra})"
            )


def build_graph(dataset_dir: Path) -> GraphFile:
    """Read the binding CSVs and metadata and return a validated manufacturing graph."""
    builder = _Builder()
    for filename in COLUMNS:
        for row in _rows(dataset_dir, filename):
            _add_row(builder, filename, row)

    meta = json.loads(
        _dataset_file(dataset_dir, "meta.json").read_text(encoding="utf-8")
    )
    recert_days = meta["params"]["recert_days"]
    if meta["statement"] != 4 or type(recert_days) is not int or recert_days != 30:
        raise ValueError("meta.json: expected Statement 4 and recert_days = 30")
    for name, (unit, definition) in KPI_DEFINITIONS.items():
        evidence = {"source": "Statement 4", "id": name}
        metadata = {}
        if name == "effective_substitute_lead_time":
            evidence = {"source": "meta.json", "id": "recert_days"}
            metadata["recert_days"] = recert_days
        builder.node(
            f"kpi:{name}",
            "kpi",
            evidence,
            name=name,
            unit=unit,
            definition=definition,
            **metadata,
        )

    return builder.finish()


def _add_row(builder: _Builder, filename: str, row: dict[str, str]) -> None:
    node, edge = builder.node, builder.edge
    record_key = {
        "plants.csv": ("plant_id",),
        "lines.csv": ("line_id",),
        "products.csv": ("product_id",),
        "bom.csv": ("parent_id", "child_id"),
        "parts_catalogue.csv": ("part_id",),
        "stock.csv": ("part_id", "plant_id"),
        "schedule.csv": ("line_id", "batch_no"),
        "discontinuations.csv": ("event_id",),
    }[filename]
    row_id = "|".join(row[key] for key in record_key)
    evidence = {"source": filename, "id": row_id}

    if filename == "plants.csv":
        node(row_id, "plant", evidence, **row)
    elif filename == "lines.csv":
        node(
            row_id,
            "line",
            evidence,
            line_id=row_id,
            plant_id=row["plant_id"],
            batch_hours=int(row["batch_hours"]),
            setup_minutes=int(row["setup_minutes"]),
        )
        edge(row["plant_id"], row_id, "has_line", evidence)
    elif filename == "products.csv":
        certs = (
            row["required_certifications"].split("|")
            if row["required_certifications"]
            else []
        )
        node(row_id, "product", evidence, **{**row, "required_certifications": certs})
        edge(row["line_id"], row_id, "produces", evidence)
        for cert in certs:
            _add_certification(
                builder, row_id, cert, "requires_certification", evidence
            )
    elif filename == "bom.csv":
        parent, child = row["parent_id"], row["child_id"]
        for node_id in (parent, child):
            if node_id.startswith("ASM"):
                node(node_id, "assembly", evidence, derived=True, assembly_id=node_id)
        edge(
            parent,
            child,
            "contains",
            evidence,
            qty_per=_bom_quantity(row["qty_per"], row_id),
        )
    elif filename == "parts_catalogue.csv":
        family, supplier = row["part_family"], row["supplier_id"]
        if family not in FAMILIES:
            raise ValueError(f"{evidence}: unknown part family {family!r}")
        if row["status"] not in {"active", "discontinued"}:
            raise ValueError(f"{evidence}: invalid part status {row['status']!r}")
        node(
            row_id,
            "part",
            evidence,
            **{
                **row,
                "lead_time_days": int(row["lead_time_days"]),
                "unit_cost": float(row["unit_cost"]),
            },
        )
        family_id = f"part_family:{family}"
        node(family_id, "part_family", evidence, derived=True, part_family=family)
        node(supplier, "supplier", evidence, derived=True, supplier_id=supplier)
        edge(row_id, supplier, "supplied_by", evidence)
        edge(row_id, family_id, "belongs_to", evidence)
        for cert in _catalogue_certifications(row["spec_text"], family):
            _add_certification(builder, row_id, cert, "has_certification", evidence)
    elif filename == "stock.csv":
        stock_id = f"stock:{row_id}"
        part, plant = row["part_id"], row["plant_id"]
        quantities = {
            key: int(value) for key, value in row.items() if key not in record_key
        }
        if (
            min(quantities.values()) < 0
            or quantities["quality_hold_qty"] > quantities["on_hand"]
        ):
            raise ValueError(f"{evidence}: invalid stock quantities")
        node(stock_id, "stock", evidence, part_id=part, plant_id=plant, **quantities)
        edge(plant, stock_id, "has_stock", evidence)
        edge(stock_id, part, "stock_of", evidence)
    elif filename == "schedule.csv":
        line, product = row["line_id"], row["product_id"]
        batch_no = int(row["batch_no"])
        batch_id = f"batch:{line}|{batch_no}"
        node(
            batch_id,
            "batch",
            evidence,
            line_id=line,
            product_id=product,
            date=date.fromisoformat(row["date"]).isoformat(),
            batch_no=batch_no,
            batch_qty=int(row["batch_qty"]),
        )
        edge(line, batch_id, "has_batch", evidence)
        edge(batch_id, product, "manufactures", evidence)
    elif filename == "discontinuations.csv":
        node(row_id, "discontinuation", evidence, **row)
        edge(row_id, row["part_id"], "affects", evidence)


def _add_certification(
    builder: _Builder,
    source: str,
    name: str,
    kind: str,
    evidence: dict[str, str],
) -> None:
    if name not in CERTS:
        raise ValueError(f"{evidence}: unknown certification {name!r}")
    cert_id = f"certification:{name}"
    builder.node(cert_id, "certification", evidence, derived=True, name=name)
    builder.edge(source, cert_id, kind, evidence)


def write_graph(dataset_dir: Path) -> GraphFile:
    """Write graph.json beside the binding data and return its model."""
    graph = build_graph(dataset_dir)
    destination = _dataset_file(dataset_dir, "graph.json")
    with TemporaryDirectory(dir=destination.parent) as staging:
        temporary = Path(staging) / destination.name
        temporary.write_text(
            graph.model_dump_json() + "\n", encoding="utf-8", newline="\n"
        )
        temporary.replace(destination)
    return graph


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--data-dir", type=Path, default=Path("data/out"))
    args = parser.parse_args()
    graph = write_graph(args.data_dir)
    print(
        f"Wrote {args.data_dir / 'graph.json'} ({len(graph.nodes)} nodes, {len(graph.edges)} edges)"
    )


if __name__ == "__main__":
    main()
