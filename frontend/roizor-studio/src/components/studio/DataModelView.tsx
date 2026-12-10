/*
 * Data model: the data dir's tables and how they join, as an ER diagram.
 *
 * - Tables, columns, types and row counts come live from GET /api/data-model (the data dir usecase.yaml runs on).
 * - Joins: a column joins the table that owns that id (KEY_OWNER), plus the BOM's two ends. A join is drawn only when
 *   both columns exist in the data, so a new or renamed table shows up without breaking the page.
 * - Click a table to see its joins, the ready blocks that read it, and the built graph's nodes it becomes.
 */
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { api, runUsecase, useBackend, type ApiDataModel, type ApiTable } from "@/lib/api";
import { AlertIcon, DatabaseIcon, NetworkIcon, PlayIcon, RotateCcwIcon, TableIcon } from "@/lib/icons";
import { Insight, SectionLabel, TileIcon } from "./Dashboard";
import { Icon } from "./Icon";

/** Which table owns each id: the "one" side of every join on that column */
const KEY_OWNER: Record<string, string> = {
  plant_id: "plants",
  line_id: "lines",
  product_id: "products",
  part_id: "parts_catalogue",
  event_id: "discontinuations",
  scenario_id: "scenarios",
};

/** Joins on columns with another name than the key they point to */
const EXTRA_JOINS: Join[] = [
  { from: "bom", fromCol: "parent_id", to: "products", toCol: "product_id", label: "parent is a product (or an assembly)" },
  { from: "bom", fromCol: "child_id", to: "parts_catalogue", toCol: "part_id", label: "child is a part (or an assembly)" },
];

/** Ids that have no table of their own: they only become nodes in build_plant_graph's graph */
const NO_TABLE: Record<string, { graphNode: string; why: string }> = {
  supplier_id: { graphNode: "supplier", why: "Suppliers have no table: each part names one." },
  part_family: { graphNode: "family", why: "Families have no table; sibling pairs are build_plant_graph's sibling_pairs setting." },
};

/** Where each table sits, left to right: the plant → line → product → BOM → part chain, with what hangs off each */
const COLUMNS = [
  ["plants", "scenarios"],
  ["lines", "scenario_delays"],
  ["products", "schedule"],
  ["bom", "stock"],
  ["parts_catalogue", "discontinuations"],
];

/** What each table is, in a few words */
const ABOUT: Record<string, string> = {
  plants: "The plants",
  lines: "Production lines, per plant",
  products: "Finished products and the line that makes each",
  bom: "Bill of materials, every level in one table",
  parts_catalogue: "Every part a supplier sells, with its spec text",
  stock: "Stock of each part at each plant",
  schedule: "Planned batches per line and day",
  discontinuations: "The events: a part's supplier stops making it",
  scenarios: "Daily use and defect rates per line, per scenario",
  scenario_delays: "Supplier delay per scenario and event",
};

/** Keys that aren't unique in the table that owns them */
const KEY_NOTES: Record<string, string> = {
  "scenarios.scenario_id": "scenario_id isn't unique here: there is one row per scenario, date and line.",
};

type Join = { from: string; fromCol: string; to: string; toCol: string; label?: string };

const num = (v: number) => new Intl.NumberFormat("en").format(v);
const shortType = (t: string) => t.toLowerCase().replace(/^varchar$/, "text").replace(/^decimal.*$/, "decimal").replace(/\[\]$/, " list");

function joinsOf(tables: ApiTable[]): Join[] {
  const byName = new Map(tables.map((t) => [t.name, t]));
  const hasCol = (t: string, c: string) => byName.get(t)?.columns.some((x) => x.name === c) ?? false;
  const joins: Join[] = [];
  for (const t of tables) {
    for (const c of t.columns) {
      const owner = KEY_OWNER[c.name];
      if (owner && owner !== t.name && hasCol(owner, c.name)) joins.push({ from: t.name, fromCol: c.name, to: owner, toCol: c.name });
    }
  }
  return [...joins, ...EXTRA_JOINS.filter((j) => hasCol(j.from, j.fromCol) && hasCol(j.to, j.toCol))];
}

type Path = { join: Join; d: string; a: [number, number]; b: [number, number] };

/** Measures the column rows and draws a curve per join: side to side between columns, out and back within one */
function useJoinPaths(box: React.RefObject<HTMLDivElement | null>, joins: Join[], deps: unknown[]) {
  const [paths, setPaths] = useState<Path[]>([]);
  const [size, setSize] = useState({ w: 0, h: 0 });
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const measure = () => {
      const o = el.getBoundingClientRect();
      const rect = (t: string, c: string) => el.querySelector<HTMLElement>(`[data-col="${t}.${c}"]`)?.getBoundingClientRect();
      const next: Path[] = [];
      for (const j of joins) {
        const s = rect(j.from, j.fromCol);
        const e = rect(j.to, j.toCol);
        if (!s || !e) continue;
        const sy = s.top + s.height / 2 - o.top;
        const ey = e.top + e.height / 2 - o.top;
        let a: [number, number];
        let b: [number, number];
        let d: string;
        if (Math.abs(s.left - e.left) < 4) {
          // Same column: leave and return on the right, bulging out into the gap
          a = [s.right - o.left, sy];
          b = [e.right - o.left, ey];
          const bulge = Math.max(a[0], b[0]) + 26;
          d = `M${a[0]},${a[1]} C${bulge},${a[1]} ${bulge},${b[1]} ${b[0]},${b[1]}`;
        } else {
          const rightward = s.left < e.left;
          a = [(rightward ? s.right : s.left) - o.left, sy];
          b = [(rightward ? e.left : e.right) - o.left, ey];
          const dx = Math.max(40, Math.abs(b[0] - a[0]) / 2) * (rightward ? 1 : -1);
          d = `M${a[0]},${a[1]} C${a[0] + dx},${a[1]} ${b[0] - dx},${b[1]} ${b[0]},${b[1]}`;
        }
        next.push({ join: j, d, a, b });
      }
      setPaths(next);
      setSize({ w: el.scrollWidth, h: el.scrollHeight });
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [box, joins, ...deps]);
  return { paths, size };
}

function TableCard({ table, joins, selected, dim, onSelect, onHover }: {
  table: ApiTable;
  joins: Join[];
  selected: boolean;
  dim: boolean;
  onSelect: () => void;
  onHover: (col: string | null) => void;
}) {
  const role = (col: string) => {
    if (KEY_OWNER[col] === table.name) return "PK";
    if (joins.some((j) => j.from === table.name && j.fromCol === col)) return "FK";
    if (NO_TABLE[col]) return "id";
    return "";
  };
  return (
    <div className="erd__table" data-selected={selected || undefined} data-dim={dim || undefined}>
      <button type="button" className="erd__head" onClick={onSelect} aria-pressed={selected}>
        <span className="erd__name mono">{table.name}</span>
        <span className="erd__rows muted small">{num(table.rows)}</span>
      </button>
      <ul className="erd__cols">
        {table.columns.map((c) => {
          const r = role(c.name);
          return (
            <li key={c.name} data-col={`${table.name}.${c.name}`} data-role={r || undefined} onMouseEnter={() => onHover(`${table.name}.${c.name}`)} onMouseLeave={() => onHover(null)}>
              <span className="erd__key small">{r}</span>
              <span className="mono small erd__col">{c.name}</span>
              <span className="muted small erd__type">{shortType(c.type)}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function DataModelView() {
  const b = useBackend();
  const [model, setModel] = useState<ApiDataModel | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [selected, setSelected] = useState<string | null>(null);
  const [hover, setHover] = useState<string | null>(null);
  const [running, setRunning] = useState(false);
  const box = useRef<HTMLDivElement>(null);

  const load = () => {
    setLoading(true);
    setError(null);
    api
      .dataModel()
      .then(setModel)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)))
      .finally(() => setLoading(false));
  };
  useEffect(() => {
    if (b.state === "up") load();
  }, [b.state]);

  const tables = useMemo(() => model?.tables ?? [], [model]);
  const joins = useMemo(() => joinsOf(tables), [tables]);
  const byName = useMemo(() => new Map(tables.map((t) => [t.name, t])), [tables]);
  const placed = new Set(COLUMNS.flat());
  const columns = [...COLUMNS.map((col) => col.filter((t) => byName.has(t))), tables.filter((t) => !placed.has(t.name)).map((t) => t.name)].filter((c) => c.length);
  const { paths, size } = useJoinPaths(box, joins, [tables, columns.length]);

  const linked = (j: Join) =>
    hover ? `${j.from}.${j.fromCol}` === hover || `${j.to}.${j.toCol}` === hover : selected ? j.from === selected || j.to === selected : false;
  const active = hover || selected;
  const near = new Set(joins.filter(linked).flatMap((j) => [j.from, j.to]));
  if (selected) near.add(selected);
  if (hover) near.add(hover.split(".")[0]);

  // The graph build_plant_graph made on the last run, if there is one
  const graphOut = b.lastJob?.outputs?.[b.blocks.build_plant_graph?.step_id ?? ""] as { node_counts?: Record<string, number> } | undefined;
  const sel = selected ? byName.get(selected) : undefined;
  const selJoins = sel ? joins.filter((j) => j.from === sel.name || j.to === sel.name) : [];
  const readers = sel ? Object.values(b.blocks).filter((blk) => blk.data_needed.some((d) => new RegExp(`\\b${sel.name}\\b`).test(d))) : [];
  const idsNoTable = sel ? sel.columns.filter((c) => NO_TABLE[c.name]) : [];
  const total = tables.reduce((t, x) => t + x.rows, 0);

  return (
    <ScrollArea className="view" fade>
      <div className="view__inner report erd-view">
        <header className="view__head">
          <div className="view__title">
            <h1>
              <TileIcon icon={DatabaseIcon} />
              Data model
            </h1>
            <p className="muted small">The tables the use case reads and the ids that join them</p>
          </div>
          <div className="view__actions">
            {model && <Badge tone="neutral">{`${model.data_dir} · ${tables.length} tables · ${num(total)} rows`}</Badge>}
            <Button variant="secondary" size="sm" icon={<Icon icon={RotateCcwIcon} />} onClick={load} disabled={b.state !== "up" || loading} loading={loading}>
              Reload
            </Button>
          </div>
        </header>

        {b.state !== "up" ? (
          <div className="alert" data-tone="attention" role="status">
            <Icon icon={AlertIcon} size={16} className="alert__icon" />
            <div className="alert__body">
              <h3 className="alert__title">The Studio API isn't running</h3>
              <span className="small">Start it with <code>make studio-api</code> and reload: this page reads the tables from your data dir.</span>
            </div>
          </div>
        ) : error ? (
          <div className="alert" data-tone="attention" role="status">
            <Icon icon={AlertIcon} size={16} className="alert__icon" />
            <div className="alert__body">
              <h3 className="alert__title">The tables couldn't be read</h3>
              <span className="small">{error}</span>
            </div>
          </div>
        ) : (
          <>
            <section className="report__section" aria-labelledby="erd-diagram">
              <SectionLabel id="erd-diagram" aside="Click a table, or point at a column, to follow its joins">
                Tables and joins
              </SectionLabel>
              <div className="erd__scroll">
                <div className="erd" ref={box} data-active={active ? "" : undefined}>
                  <svg className="erd__lines" width={size.w} height={size.h} aria-hidden="true">
                    {paths.map((p, i) => {
                      const on = linked(p.join);
                      return (
                        <g key={i} className="erd__join" data-on={on || undefined}>
                          <path d={p.d} fill="none" />
                          <circle cx={p.a[0]} cy={p.a[1]} r={3} />
                          <line x1={p.b[0]} y1={p.b[1] - 5} x2={p.b[0]} y2={p.b[1] + 5} />
                        </g>
                      );
                    })}
                  </svg>
                  {columns.map((col, i) => (
                    <div key={i} className="erd__column">
                      {col.map((name) => (
                        <TableCard
                          key={name}
                          table={byName.get(name)!}
                          joins={joins}
                          selected={selected === name}
                          dim={!!active && !near.has(name)}
                          onSelect={() => setSelected((s) => (s === name ? null : name))}
                          onHover={setHover}
                        />
                      ))}
                    </div>
                  ))}
                </div>
              </div>
              <p className="erd__legend muted small">
                <span><span className="erd__dot" /> many rows</span>
                <span><span className="erd__bar" /> one row (the table that owns the id)</span>
                <span><b className="erd__key">PK</b> owns the id · <b className="erd__key">FK</b> points at another table · <b className="erd__key">id</b> no table of its own</span>
              </p>
            </section>

            {sel ? (
              <Card>
                <CardHeader icon={<TileIcon icon={TableIcon} active />} title={sel.name} description={`${sel.file} · ${num(sel.rows)} rows · ${sel.columns.length} columns${ABOUT[sel.name] ? ` · ${ABOUT[sel.name]}` : ""}`} titleAs="h3" />
                <CardContent>
                  <div className="erd-detail">
                    <div>
                      <h4 className="small muted">Joins</h4>
                      {selJoins.length ? (
                        <ul className="erd-detail__list small">
                          {selJoins.map((j, i) => (
                            <li key={i}>
                              <span className="mono">{`${j.from}.${j.fromCol}`}</span> → <span className="mono">{`${j.to}.${j.toCol}`}</span>
                              <span className="muted">{j.label ? ` · ${j.label}` : ` · many ${j.from} rows to one ${j.to} row`}</span>
                            </li>
                          ))}
                          {sel.name === "bom" && (
                            <li>
                              <span className="mono">bom.child_id</span> → <span className="mono">bom.parent_id</span>
                              <span className="muted"> · an assembly is a child on one row and a parent on others: that's how the levels chain</span>
                            </li>
                          )}
                        </ul>
                      ) : (
                        <p className="small muted">No joins found.</p>
                      )}
                      {sel.columns.filter((c) => KEY_NOTES[`${sel.name}.${c.name}`]).map((c) => (
                        <p key={c.name} className="small muted">{KEY_NOTES[`${sel.name}.${c.name}`]}</p>
                      ))}
                      {idsNoTable.map((c) => (
                        <p key={c.name} className="small">
                          <span className="mono">{c.name}</span> <span className="muted">· {NO_TABLE[c.name].why}</span>
                        </p>
                      ))}
                    </div>
                    <div>
                      <h4 className="small muted">Read by the ready blocks</h4>
                      {readers.length ? (
                        <ul className="erd-detail__list small">
                          {readers.map((r) => (
                            <li key={r.name}>
                              <span className="mono">{r.name}</span>
                              <span className="muted"> · {r.data_needed.find((d) => new RegExp(`\\b${sel.name}\\b`).test(d))}</span>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="small muted">No block in usecase.yaml names it in its manifest's data_needed yet.</p>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ) : null}

            <section className="report__section" aria-labelledby="erd-graph">
              <SectionLabel id="erd-graph" aside={graphOut?.node_counts ? `From run ${b.lastJob?.run_id ?? b.lastJob?.job_id}` : "Run usecase.yaml to fill in the counts (about 20 s, a dry run)"}>
                From tables to the plant graph
              </SectionLabel>
              <Card>
                <CardHeader
                  icon={<TileIcon icon={NetworkIcon} />}
                  title="build_plant_graph"
                  description="Turns these tables into nodes and edges at run time: plant → line → product → assembly → part, part → family ↔ sibling family, part → supplier"
                  titleAs="h3"
                  action={
                    b.blocks.build_plant_graph && (
                      <Button variant="secondary" size="sm" icon={<Icon icon={PlayIcon} />} loading={running} disabled={running} onClick={() => {
                        setRunning(true);
                        runUsecase().catch(() => undefined).finally(() => setRunning(false));
                      }}>
                        {running ? "Running…" : graphOut ? "Run again" : "Run usecase.yaml"}
                      </Button>
                    )
                  }
                />
                <CardContent>
                  <table className="eco-table eco-table--compact">
                    <thead>
                      <tr>
                        <th>Graph node</th>
                        <th>Made from</th>
                        <th className="num">Nodes</th>
                      </tr>
                    </thead>
                    <tbody>
                      {[
                        ["plant", "plants.plant_id"],
                        ["line", "lines (has_line from its plant)"],
                        ["product", "products (runs from its line)"],
                        ["assembly", "bom: an id that is a parent and has children, and isn't a product"],
                        ["part", "bom children with no children, and parts_catalogue rows"],
                        ["family", "parts_catalogue.part_family · sibling_of from the block's settings"],
                        ["supplier", "parts_catalogue.supplier_id"],
                      ].map(([node, from]) => (
                        <tr key={node}>
                          <td className="mono">{node}</td>
                          <td className="small">{from}</td>
                          <td className="num mono">{graphOut?.node_counts?.[node] != null ? num(graphOut.node_counts[node]) : "–"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <Insight>stock, schedule, discontinuations and the scenario tables aren't in the graph: the where-used, matching and switch blocks read them as tables.</Insight>
                </CardContent>
              </Card>
            </section>
          </>
        )}
      </div>
    </ScrollArea>
  );
}
