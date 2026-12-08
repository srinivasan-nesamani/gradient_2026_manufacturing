# graph/

The knowledge graph: the things in your domain and how they connect.
`contract/graph.py` loads it into networkx and gives blocks `neighbors`, `find`
and `path`, plus `as_tools()` to hand those to an agent.

## graph.json

```json
{
  "nodes": [
    {"id": "P010", "type": "product",  "props": {"name": "Oil Radiator J1", "category": "heating"}},
    {"id": "S07",  "type": "supplier", "props": {"name": "Brightline Components"}},
    {"id": "C:heating", "type": "category", "props": {"name": "heating"}}
  ],
  "edges": [
    {"source": "P010", "target": "S07", "type": "supplied_by"},
    {"source": "P010", "target": "C:heating", "type": "in_category"}
  ]
}
```

- `id` is unique across all nodes. Prefix ids when two types could clash (`C:heating`).
- `type` on nodes and edges is a short lower-case noun or verb phrase.
- `props` is optional, flat JSON values. Every edge must point at existing nodes.

## Where it lives

Point `graph:` in `usecase/usecase.yaml` at it:

- `graph: graph/graph.json` when the graph is fixed domain knowledge you write by hand
  (commit it here), or
- `graph: "{data_dir}/graph.json"` when your generator builds it with the data
  (the sample does this, because reviews are nodes too).

Careful with the second option: the judges also run your system on the other
team's data, and `graph.json` is not one of the files your statement requires, so
it may not be there. A missing graph file means the run has no graph
(`ctx.graph` is `None`), not a crash. The safe way for your use case is a block
that builds the graph from the statement's data files and passes it on (a
`GraphFile` output; the agent block wraps it with `Graph(...)`). Then it works on
anyone's data.

## Using it in a block

```python
suppliers = ctx.graph.neighbors("P010", edge_type="supplied_by")
heating = ctx.graph.find("product", category="heating")
route = ctx.graph.path("R00042", "S07")  # node ids, direction ignored
```

## Manufacturing Statement 4

From the repository root, export the graph from the current binding files or
generate a fresh dataset and its graph:

```bash
python -m graph.builder --data-dir data/out
python data/generate.py --seed 42 --out data/out
```

The first command reads the existing data and atomically replaces only
`graph.json`. The second writes the entire dataset. For Python callers,
`build_graph(Path(...))` returns a validated `GraphFile`, and
`write_graph(Path(...))` also saves it alongside the CSVs.

### CSV mapping

| Source | Node types and properties | Directed relationships |
| --- | --- | --- |
| `plants.csv` | `plant` with `plant_id` | Plant relationships come from lines and stock |
| `lines.csv` | `line` with `line_id`, `plant_id`, integer `batch_hours` and `setup_minutes` | Plant → `has_line` → Line |
| `products.csv` | `product` with `product_id`, `line_id` and a list of `required_certifications`. Derives `certification` nodes with `name` | Line → `produces` → Product. Product → `requires_certification` → Certification |
| `bom.csv` | `assembly` with `assembly_id`, derived from either endpoint | Product or Assembly → `contains` → Assembly or Part. Each edge carries numeric `qty_per` |
| `parts_catalogue.csv` | `part` with all catalogue fields, numeric `lead_time_days` and `unit_cost`, and verbatim `spec_text`. Derives `supplier`, `part_family` and `certification` nodes with `supplier_id`, `part_family` and `name`, respectively | Part → `supplied_by` → Supplier. Part → `belongs_to` → PartFamily. Part → `has_certification` → Certification for validated S1–S4 declarations |
| `stock.csv` | `stock` with `part_id`, `plant_id` and integer `on_hand`, `on_order`, `quality_hold_qty` and `safety_stock` | Plant → `has_stock` → Stock → `stock_of` → Part |
| `schedule.csv` | `batch` with ISO `date`, `line_id`, `product_id`, integer `batch_no` and `batch_qty` | Line → `has_batch` → Batch → `manufactures` → Product |
| `discontinuations.csv` | `discontinuation` with `event_id`, `part_id`, `notice_date` and `last_delivery_date` | Discontinuation → `affects` → Part |
| Statement 4, schema and `meta.json` | `kpi` with `name`, `unit`, `definition`, and `recert_days` on the lead-time definition | Definition nodes stand alone |

Business IDs remain unchanged. Composite graph IDs are
`stock:<part_id>|<plant_id>` and `batch:<line_id>|<batch_no>`. Families,
certifications and KPI definitions use `part_family:`, `certification:` and
`kpi:` prefixes. Each CSV-backed node and edge carries evidence in its
`props.source` (filename) and `props.id` (the record key from SCHEMA §8). For
shared derived nodes, the evidence points to one deterministic supporting row.
Each relationship keeps its own row's evidence.

The shared structured parser validates certification declarations against the
schema's templates, vocabulary and value ranges. Free-form text stays on the
part node for downstream review. Missing certification edges convey no finding
about a part whose text has not been validated.

### Runtime and validation

The `build_manufacturing_graph` block reads the binding files from the runner's
dataset directory, including a `--data-dir` override. The use case leaves
`graph: null` and passes the result as `$manufacturing_graph`. A downstream
block can accept that value as a `GraphFile` and call `Graph(inputs.graph)`.
The block builds in memory and works with other teams' binding data even when
`graph.json` is absent. The graph builder reads the eight structural CSVs and
`meta.json`. Scenario multipliers, defects and delays belong to time-aware
simulation, and scoring data is outside the builder's inputs.

Construction checks unique node IDs and relationships, binding CSV headers,
typed edge endpoints, reference existence, stock coverage by BOM part and
plant, batch/product line agreement and distinct discontinued BOM parts.
BOM quantities are numeric, within 0.25–8 and at most two decimal places. The
BOM subgraph must be acyclic, and each assembly must have a parent and child.
`GraphFile.model_validate()` and `Graph(...)` also validate the result. Stable
ordering makes the export deterministic, including when CSV rows are reordered.

BOM traversal follows directed `contains` edges. Shared assemblies keep all
incoming edges, so every distinct product-to-part path contributes to usage.
The framework's general `Graph.path()` is an undirected shortest-path lookup
and is unsuitable for BOM consumption. Walk the directed BOM or aggregate
quantities in topological order.

### KPI definitions

| KPI | Unit | Statement 4 definition |
| --- | --- | --- |
| Usable stock | Part units | Initially `on_hand - quality_hold_qty`. Safety stock is usable. Add `on_order` at the start of `last_delivery_date`. Holds are never released. |
| BOM part consumption | Part units per product unit, then whole part units per batch | Sum the products of `qty_per` along all directed paths to the part, ignoring assembly stock. Multiply by `batch_qty × use_multiplier × (1 + defect_rate)`, round to six decimals and then round up to a whole unit. Stopped batches consume nothing. |
| Effective substitute lead time | Days | `lead_time_days` plus `recert_days` only when re-certification is needed. Expected arrival adds this to `notice_date`. Actual arrival adds the scenario delay, known from expected arrival onward. |
| Scrap cost | USD | Sum end-of-day-90 usable old-part units × old-part `unit_cost` at plants with at least one affected line and where all affected lines have switched. Exclude events without a qualifying substitute. |
| Production stoppage | Hours | Sum stopped batches × `batch_hours` by line. Exclude events without a qualifying substitute. |
| Substitute selection accuracy | Correct events out of 10 | Both the substitute (including null) and `needs_recert` must match. The pass threshold is at least 8 correct events and no substitute failing a hard spec. |
| Schedule move compliance | Pass/fail for every move | Sum absolute batch displacement per event, line, scenario and day and cap it at three. An initial null `from_batch` counts as last batch + 1 for displacement. Exclude the pre-day-1 plan. Moves must target a different, non-null switch point no earlier than the first batch on or after expected arrival. They touch only unrun batches and can use only earlier days' observations and delays known on the move date. |

These nodes store definitions. Scenario calculation and scoring occur in
downstream workflows. Statement 4 defines scrap at the end of day 90, while
`data/GENERATOR.md` describes scrap at the switch. The graph uses Statement 4's
definition.
