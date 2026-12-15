/*
 * Report: what the use case produced, from real data only.
 *
 * - KPIs and the trend: the last `make eval` (research/scorecard.json through the Studio API). It replays the switch
 *   points over the 50 scenarios as the judges do, so every KPI has a real comparison: the statement's fixed rule, or
 *   optimising once on scenario 0. Substitute accuracy is scored against the answer key, which only make eval reads.
 * - Breakdowns, the waiting decisions and the drafts: the last run of usecase.yaml (Studio API).
 * - Summary: written by code from those figures (no model), so every number in it is one shown on the page.
 *
 * Laid out like affectUI's Metrics Dashboard block (StatTabs, TrendChart, ChangeSummary). Each part names the step on
 * the canvas that makes it.
 */
import { useMemo, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { ChangeSummary } from "@/components/ui/change-summary";
import { ScrollArea } from "@/components/ui/scroll-area";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { Switch } from "@/components/ui/switch";
import { useBackend, type ApiJob, type ApiMethod, type ApiScorecard, type ChosenEvent, type SwitchLine } from "@/lib/api";
import { defOf, type FlowNode, type Graph } from "@/lib/flow";
import { AlertIcon, ArrowRightIcon, ChartColumnIcon, CircleCheckIcon, DownloadIcon, FileCogIcon, PlayIcon, SparklesIcon, TrendingDownIcon, TrendingUpIcon, UserCheckIcon, WorkflowIcon } from "@/lib/icons";
import { kpiIcon } from "@/lib/kpiIcon";
import type { Spec } from "@/lib/spec";
import { useScorecard } from "@/lib/useScorecard";
import { Insight, SectionLabel, StatTabs, TileIcon, TrendChart, tabIdOf } from "./Dashboard";
import { Icon } from "./Icon";

const num = (v: number) => new Intl.NumberFormat("en").format(Math.round(v));
const usd = (v: number) => (Math.abs(v) >= 1e6 ? `$${(v / 1e6).toFixed(2)}M` : Math.abs(v) >= 1e4 ? `$${(v / 1e3).toFixed(1)}K` : `$${num(v)}`);
const pct = (v: number) => `${v.toFixed(1)}%`;
const when = (iso: string) => new Date(iso).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });

/** A link to the step that makes a part of the report */
function From({ node, onShowStep, label = "From" }: { node?: FlowNode; onShowStep: (id: string) => void; label?: string }) {
  if (!node) return null;
  return (
    <button type="button" className="report__from small" onClick={() => onShowStep(node.id)} title="Show this step on the canvas">
      <span className="muted">{label}</span> {node.title}
    </button>
  );
}

type KpiId = "scrap" | "hours" | "zero" | "accuracy";
type Kpi = {
  id: KpiId;
  name: string;
  value: string;
  /** "−89.6%" or "+50.5 pts": against `vs` */
  delta: string;
  vs: string;
  good: boolean;
  direction: "up" | "down";
  lowerIsBetter: boolean;
  hint: string;
  /** Per scenario, scenario order: ours and the comparison method's (none for accuracy) */
  series: number[];
  compare: number[];
  fmt: (v: number) => string;
};

/** One figure of a method in a scenario, for a KPI */
const figure = (id: KpiId, s: { scrap: number; hours: number; pairs: number; zero_pairs: number }) =>
  id === "scrap" ? s.scrap : id === "hours" ? s.hours : s.pairs ? (s.zero_pairs / s.pairs) * 100 : 100;

/** The statement's four measures, from the scorecard: ours (re-plan daily, results.json) against `base` */
function kpisOf(card: ApiScorecard, base: ApiMethod | undefined): Kpi[] {
  const ours = card.research.find((r) => r.id === "replan_daily");
  const sw = card.switches;
  const sub = card.substitutes;
  const out: Kpi[] = [];
  const perScenario = (id: KpiId, m: ApiMethod | undefined) => (m?.scenarios ?? []).map((s) => figure(id, s));
  const change = (now: number, before: number, points: boolean) => {
    const d = points ? now - before : before ? ((now - before) / Math.abs(before)) * 100 : 0;
    return { delta: `${d >= 0 ? "+" : "−"}${Math.abs(d).toFixed(1)}${points ? " pts" : "%"}`, up: d >= 0 };
  };
  const vs = base ? `vs ${base.label.replace(/ \(.*\)$/, "").toLowerCase()}` : "";
  if (sw && ours && base) {
    const scrap = change(sw.scrap, base.scrap, false);
    out.push({ id: "scrap", name: "Scrap value", value: usd(sw.scrap), delta: scrap.delta, vs, good: !scrap.up || sw.scrap === base.scrap, direction: scrap.up ? "up" : "down", lowerIsBetter: true, hint: "Usable old-part stock left at day 90 × its unit cost, over the 50 scenarios. Pass line: at most half the fixed rule's.", series: perScenario("scrap", ours), compare: perScenario("scrap", base), fmt: usd });
    const hours = change(sw.hours, base.hours, false);
    out.push({ id: "hours", name: "Stoppage hours", value: `${num(sw.hours)} h`, delta: base.hours || sw.hours ? hours.delta : "0%", vs, good: sw.hours <= base.hours, direction: hours.up ? "up" : "down", lowerIsBetter: true, hint: "Stopped batches × batch_hours, over the 50 scenarios.", series: perScenario("hours", ours), compare: perScenario("hours", base), fmt: (v) => `${num(v)} h` });
    const zero = change(sw.zero_share * 100, base.zero_share * 100, true);
    out.push({ id: "zero", name: "Zero-stoppage pairs %", value: pct(sw.zero_share * 100), delta: zero.delta, vs, good: sw.zero_share >= base.zero_share, direction: zero.up ? "up" : "down", lowerIsBetter: false, hint: `${num(sw.zero_pairs)}/${num(sw.pairs)} scenario × line pairs with no stopped batch. Pass line: at least 90%.`, series: perScenario("zero", ours), compare: perScenario("zero", base), fmt: pct });
  }
  if (sub) {
    const acc = (sub.right / Math.max(1, sub.total)) * 100;
    const line = change(acc, 80, true);
    out.push({ id: "accuracy", name: "Substitute accuracy %", value: pct(acc), delta: line.delta, vs: "vs the 80% pass line", good: acc >= 80 && sub.unsafe === 0, direction: line.up ? "up" : "down", lowerIsBetter: false, hint: `${sub.right} of ${sub.total} events right (part_id and needs_recert) against the answer key; ${sub.unsafe} unsafe.`, series: [], compare: [], fmt: pct });
  }
  return out;
}

type Bar = { label: string; value: number; detail?: string };

/** A top list: each row's bar against the largest, with its share of the total */
function Bars({ rows, fmt, by, what }: { rows: Bar[]; fmt: (v: number) => string; by: string; what: string }) {
  const max = Math.max(1e-9, ...rows.map((r) => r.value));
  const total = rows.reduce((t, r) => t + r.value, 0) || 1;
  return (
    <ul className="report__bars" aria-label={`${what} by ${by}`}>
      <li className="report__bar-row report__bar-head small muted" aria-hidden>
        <span>{by}</span>
        <span />
        <span className="report__bar-value">{what}</span>
        <span className="report__bar-delta">share</span>
      </li>
      {rows.map((r) => (
        <li key={r.label} className="report__bar-row" title={r.detail}>
          <span className="report__bar-label mono">{r.label}</span>
          <span className="report__bar-track">
            <span className="report__bar" style={{ width: `${Math.round((r.value / max) * 100)}%` }} />
          </span>
          <span className="mono small report__bar-value">{fmt(r.value)}</span>
          <span className="mono small report__bar-delta muted">{`${Math.round((r.value / total) * 100)}%`}</span>
        </li>
      ))}
    </ul>
  );
}

/** Sums a figure of the run's switch plans by a key, largest first */
function sumBy(lines: SwitchLine[], key: (l: SwitchLine) => string, value: (l: SwitchLine) => number): Bar[] {
  const m = new Map<string, number>();
  for (const l of lines) m.set(key(l), (m.get(key(l)) ?? 0) + value(l));
  return [...m.entries()].map(([label, v]) => ({ label, value: v })).sort((a, b) => b.value - a.value);
}

/** The drafts a run planned (dry run) or wrote, from its record */
function draftsOf(job: ApiJob | undefined) {
  let notices = 0;
  let orders = 0;
  let written = false;
  for (const s of job?.record?.steps ?? []) {
    const writes = s.record?.writes ?? [];
    if (s.block === "draft_change_notice") notices += writes.length;
    if (s.block === "draft_purchase_order") orders += writes.length;
    if (s.block?.startsWith("draft_") && writes.some((w) => !w.kind.startsWith("planned"))) written = true;
  }
  return { notices, orders, written };
}

function narrativeOf(card: ApiScorecard | null, kpis: Kpi[], decided: ChosenEvent[], lines: SwitchLine[], job: ApiJob | undefined): string[] {
  const out: string[] = [];
  const fixed = card?.research.find((r) => r.id === "fixed_rule");
  const sw = card?.switches;
  if (sw && fixed) {
    out.push(`Over the 50 scenarios, re-planning every day leaves ${usd(sw.scrap)} of scrap: ${pct((sw.scrap_share ?? 0) * 100)} of the fixed rule's ${usd(fixed.scrap)} (the pass test allows 50%), with ${num(sw.hours)} stoppage hours against the fixed rule's ${num(fixed.hours)}.`);
    out.push(`${pct(sw.zero_share * 100)} of scenario × line pairs run with no stoppage (${num(sw.zero_pairs)}/${num(sw.pairs)}; 90% needed), and ${num(sw.moves - sw.broken)} of ${num(sw.moves)} switch moves keep to the limits.`);
  }
  const sub = card?.substitutes;
  if (sub) out.push(`The substitute is right for ${sub.right} of ${sub.total} events against the answer key, ${sub.unsafe} chosen part${sub.unsafe === 1 ? "" : "s"} fail${sub.unsafe === 1 ? "s" : ""} a hard spec, and ${sub.rejected_exact} of ${sub.total} near-miss lists are exact.`);
  if (kpis.length) {
    const missed = kpis.filter((k) => (k.id === "scrap" ? (sw ? !sw.scrap_ok : false) : k.id === "zero" ? (sw ? sw.zero_share < 0.9 : false) : k.id === "accuracy" ? !k.good : false));
    out.push(missed.length ? `It misses the pass line on ${missed.map((k) => k.name.toLowerCase()).join(" and ")}.` : "It meets every pass-test line.");
  }
  if (job) {
    const events = new Set(lines.map((l) => l.event_id)).size;
    const person = decided.filter((d) => d.status === "needs_person").map((d) => d.event_id);
    out.push(`The last run planned ${lines.length} line switch${lines.length === 1 ? "" : "es"} for ${events} event${events === 1 ? "" : "s"}${person.length ? `; ${person.join(", ")} wait${person.length === 1 ? "s" : ""} for a person` : ""}.`);
  }
  return out;
}

export function ReportView({ spec, graph, onShowStep }: { spec: Spec; graph: Graph; onShowStep: (id: string) => void }) {
  const b = useBackend();
  const score = useScorecard();
  const card = score.card;
  const job = b.lastJob;
  const [focus, setFocus] = useState<KpiId>("scrap");
  const [chart, setChart] = useState<"area" | "bars">("bars");
  const [compare, setCompare] = useState(true);
  const [baseId, setBaseId] = useState<"fixed_rule" | "plan_once">("fixed_rule");
  const base = card?.research.find((r) => r.id === baseId) ?? card?.research.find((r) => r.id === "fixed_rule");
  const kpis = useMemo(() => (card ? kpisOf(card, base) : []), [card, base]);
  const k = kpis.find((x) => x.id === focus) ?? kpis[0];
  const panelId = "report-trend";

  const of = <T,>(block: string) => job?.outputs?.[b.blocks[block]?.step_id ?? ""] as T | undefined;
  const decided = of<{ events?: ChosenEvent[] }>("check_switch_limits")?.events ?? of<{ events?: ChosenEvent[] }>("choose_substitute")?.events ?? [];
  const lines = job?.digest?.lines ?? [];
  const scrapByEvent = sumBy(lines, (l) => l.event_id, (l) => Number(l.expected_scrap_usd));
  const scrapByPlant = sumBy(lines, (l) => l.plant_id, (l) => Number(l.expected_scrap_usd));
  const movesByLine = sumBy(lines, (l) => l.line_id, (l) => l.moves);
  const drafts = draftsOf(job);
  const narrative = narrativeOf(card, kpis, decided, lines, job);
  const sameData = !!card && !!job && card.data_dir === job.data_dir.replace(/\\/g, "/");
  const approval = job?.steps.find((s) => !s.block);
  const node = (type: string) => graph.nodes.find((n) => n.type === type && !n.off);
  const trigger = graph.nodes.find((n) => defOf(n).kind === "trigger");
  const schedule = typeof trigger?.config.when === "string" ? trigger.config.when : null;
  const recipients = Array.isArray(spec.values.recipients) ? (spec.values.recipients as string[]) : [];

  const exportCsv = () => {
    const rows: (string | number)[][] = [["KPI", "Value", "Change", "Against"], ...kpis.map((x) => [x.name, x.value, x.delta, x.vs])];
    if (card) rows.push([], ["Source", `make eval on ${card.data_dir}`, card.generated_at, card.run_id ?? ""]);
    for (const m of card?.research ?? []) {
      rows.push([], [`${m.label} per scenario`, "Scrap $", "Stoppage h", "Zero-stoppage pairs"]);
      for (const s of m.scenarios ?? []) rows.push([s.scenario_id, s.scrap.toFixed(2), s.hours, `${s.zero_pairs}/${s.pairs}`]);
    }
    if (lines.length) {
      rows.push([], ["Expected scrap by event (scenario 0, last run)", "$"], ...scrapByEvent.map((r) => [r.label, r.value.toFixed(2)]));
      rows.push([], ["Expected scrap by plant (scenario 0, last run)", "$"], ...scrapByPlant.map((r) => [r.label, r.value.toFixed(2)]));
    }
    const csv = rows.map((row) => row.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = `${spec.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-report.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  /** The trend's one annotation: where it's worst across the scenarios */
  const annotation = (() => {
    if (!k || !k.series.length) return "";
    const worst = k.lowerIsBetter ? Math.max(...k.series) : Math.min(...k.series);
    const at = k.series.indexOf(worst);
    const sid = base?.scenarios?.[at]?.scenario_id ?? at;
    return `Worst scenario: ${sid} (${k.fmt(worst)}${k.compare.length ? `; ${base?.label.toLowerCase().replace(/ \(.*\)$/, "")} ${k.fmt(k.compare[at])}` : ""}). Scenario 0 is normal use, no defects and no delay.${k.lowerIsBetter ? ` Lower is better for ${k.name.toLowerCase()}.` : ""}`;
  })();

  /** The flow, as the report reads it: which step makes which part */
  const made: [string, FlowNode | undefined][] = [
    ["Reads", node("load_data")],
    ["Traces", node("trace_where_used")],
    ["Checks specs", node("match_hard_specs")],
    ["Decides", node("choose_substitute")],
    ["Approves", graph.nodes.find((n) => defOf(n).kind === "approval")],
    ["Plans", node("plan_switchover")],
    ["Re-plans", node("replan_switchover")],
    ["Checks limits", node("check_switch_limits")],
    ["Drafts", node("draft_change_notice")],
  ];

  return (
    <ScrollArea className="view" fade>
      <div className="view__inner report">
        <header className="view__head">
          <div className="view__title">
            <h1>
              <TileIcon icon={ChartColumnIcon} />
              {spec.title}
            </h1>
            <p className="muted small">{card ? `make eval on ${card.data_dir}${card.seed != null ? ` (seed ${card.seed})` : ""} · ${when(card.generated_at)}` : "From make eval and the last run of usecase.yaml"}</p>
          </div>
          <div className="view__actions">
            <Button variant="secondary" size="sm" icon={<Icon icon={PlayIcon} />} onClick={score.runEval} disabled={!!score.eval?.running || b.state !== "up"} loading={!!score.eval?.running}>
              {score.eval?.running ? "make eval running…" : "Run make eval"}
            </Button>
            <Button variant="secondary" size="sm" icon={<Icon icon={DownloadIcon} />} onClick={exportCsv} disabled={!kpis.length}>
              Export
            </Button>
          </div>
        </header>

        <div className="view__note" role="note">
          <Badge tone="info">Real data</Badge>
          <span className="small">
            {`KPIs and the trend from make eval${card ? ` (${card.data_dir}, run ${card.run_id ?? "–"})` : ""}; breakdowns, decisions and drafts from the last run${job ? ` (${job.run_id ?? job.job_id} on ${job.data_dir.replace(/\\/g, "/")})` : ""}. Dry run: nothing is sent.`}
          </span>
        </div>

        {b.state !== "up" ? (
          <div className="alert" data-tone="attention" role="status">
            <Icon icon={AlertIcon} size={16} className="alert__icon" />
            <div className="alert__body">
              <h2 className="alert__title">The Studio API isn't running</h2>
              <span className="small">Start it with <code>make studio-api</code> and reload: every figure here comes from it.</span>
            </div>
          </div>
        ) : score.loading ? (
          <p className="small muted">Loading the scorecard…</p>
        ) : !card || !card.switches || !card.substitutes ? (
          <div className="alert" data-tone="attention" role="status">
            <Icon icon={AlertIcon} size={16} className="alert__icon" />
            <div className="alert__body">
              <h2 className="alert__title">{score.error ? "The scorecard couldn't be loaded" : !card ? "No scorecard yet" : card.has_key ? "make eval wrote no score" : `No answer key in ${card.data_dir}`}</h2>
              <span className="small">{score.error ?? "The KPIs come from make eval: it scores results.json against the answer key and replays the 50 scenarios. Run it here or with make eval."}</span>
            </div>
          </div>
        ) : null}
        {card && job && !sameData && <p className="small runs__err">{`The KPIs are from ${card.data_dir}, the breakdowns from the last run on ${job.data_dir.replace(/\\/g, "/")}: run make eval again to report one data set.`}</p>}

        {kpis.length > 0 && (
          <section className="report__section" aria-labelledby="report-kpis">
            <SectionLabel
              id="report-kpis"
              aside={
                <SegmentedControl<"fixed_rule" | "plan_once">
                  aria-label="Compare with"
                  size="sm"
                  value={baseId}
                  onChange={setBaseId}
                  options={[
                    { value: "fixed_rule", label: "vs fixed rule" },
                    ...(card?.research.some((r) => r.id === "plan_once") ? [{ value: "plan_once" as const, label: "vs optimise once" }] : []),
                  ]}
                />
              }
            >
              KPIs · re-plan every day
            </SectionLabel>
            <StatTabs
              label="KPIs"
              panelId={panelId}
              titleAs="h3"
              value={k?.id ?? ""}
              onChange={(id) => setFocus(id as KpiId)}
              items={kpis.map((x) => ({
                id: x.id,
                label: x.name,
                icon: kpiIcon(x.name),
                value: x.value,
                hint: `${x.hint} ${x.lowerIsBetter ? "Lower is better." : "Higher is better."}`,
                spark: x.series.length ? x.series : undefined,
                note: (
                  <>
                    <Badge tone={x.good ? "success" : "danger"} icon={x.direction === "up" ? TrendingUpIcon : TrendingDownIcon}>
                      {x.delta}
                    </Badge>
                    <span className="muted small">{x.vs}</span>
                  </>
                ),
              }))}
            />
          </section>
        )}

        {k && card && (
          <section className="report__section" aria-labelledby="report-trend-label">
            <SectionLabel id="report-trend-label">Across the 50 scenarios</SectionLabel>
            <Card className="report__trend" id={panelId} role="tabpanel" aria-labelledby={tabIdOf(panelId, k.id)}>
              <CardHeader
                icon={<TileIcon icon={kpiIcon(k.name)} active />}
                title={k.id === "accuracy" ? "Substitute per event · against the answer key" : `${k.name} per scenario`}
                description={k.id === "accuracy" ? "make eval pairs each event with the key: right means the same part_id and needs_recert" : `Re-plan every day (results.json)${compare && base ? ` against ${base.label.toLowerCase().replace(/ \(.*\)$/, "")}` : ""}, replayed with the key's substitutes`}
                titleAs="h3"
                action={
                  k.id === "accuracy" ? undefined : (
                    <span className="report__chart-controls">
                      <SegmentedControl<"area" | "bars">
                        aria-label="Chart type"
                        size="sm"
                        value={chart}
                        onChange={setChart}
                        options={[
                          { value: "bars", label: "Bars" },
                          { value: "area", label: "Area" },
                        ]}
                      />
                      <Switch size="sm" label="Compare" checked={compare} onChange={(e) => setCompare(e.target.checked)} />
                    </span>
                  )
                }
              />
              <CardContent className="report__trend-body">
                {k.id === "accuracy" ? (
                  <table className="eco-table eco-table--compact">
                    <thead>
                      <tr>
                        <th scope="col">Event</th>
                        <th scope="col">Ours</th>
                        <th scope="col">Answer key</th>
                        <th scope="col">Right</th>
                        <th scope="col">Near-misses</th>
                        <th scope="col">Tags</th>
                      </tr>
                    </thead>
                    <tbody>
                      {card.substitutes?.events.map((e) => (
                        <tr key={e.event_id}>
                          <td className="mono">{e.event_id}</td>
                          <td className="mono">{`${e.ours ?? "none"}${e.ours_recert ? " (recert)" : ""}`}</td>
                          <td className="mono">{`${e.correct ?? "none"}${e.correct_recert ? " (recert)" : ""}`}</td>
                          <td className={e.right ? "runs__ok" : "runs__err"}>{e.right ? "yes" : e.unsafe ? "no · fails a hard spec" : "no"}</td>
                          <td className={e.rejected_exact ? "small" : "small runs__err"}>{e.rejected_exact ? "exact" : "differ"}</td>
                          <td className="small muted">{e.tags.join(", ") || "–"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : k.series.length ? (
                  <>
                    <TrendChart
                      name={k.name}
                      series={k.series}
                      labels={(card.research.find((r) => r.id === "replan_daily")?.scenarios ?? []).map((s) => `S${s.scenario_id}`)}
                      compare={compare && k.compare.length ? k.compare : undefined}
                      compareLabel={base?.label.replace(/ \(.*\)$/, "") ?? ""}
                      fmt={k.fmt}
                      type={chart}
                      ariaLabel={`${k.name} in each of the ${k.series.length} scenarios`}
                    />
                    <Insight>{annotation}</Insight>
                  </>
                ) : (
                  <p className="small muted">This scorecard has no per-scenario figures: run make eval again.</p>
                )}
                <span className="report__froms">
                  <From node={node("replan_switchover")} onShowStep={onShowStep} label="Re-planned by" />
                  <From node={node("check_switch_limits")} onShowStep={onShowStep} label="Checked by" />
                </span>
              </CardContent>
            </Card>
          </section>
        )}

        {lines.length > 0 && (
          <section className="report__section" aria-labelledby="report-breakdowns">
            <SectionLabel id="report-breakdowns" aside="The last run's switch plans: expected scrap on scenario 0, moves across all scenarios">
              Breakdowns
            </SectionLabel>
            <div className="g12">
              <Card className="span-6">
                <CardHeader icon={<TileIcon icon={ChartColumnIcon} />} title="Expected scrap by event" description="Scenario 0, the plan made before day 1" titleAs="h3" />
                <CardContent className="report__fill">
                  <Bars rows={scrapByEvent} fmt={usd} by="Event" what="Scrap" />
                  <From node={node("plan_switchover")} onShowStep={onShowStep} label="Planned by" />
                </CardContent>
              </Card>
              <Card className="span-6">
                <CardHeader icon={<TileIcon icon={ChartColumnIcon} />} title="Expected scrap by plant" description="Scenario 0, the plan made before day 1" titleAs="h3" />
                <CardContent className="report__fill">
                  <Bars rows={scrapByPlant} fmt={usd} by="Plant" what="Scrap" />
                  <From node={node("plan_switchover")} onShowStep={onShowStep} label="Planned by" />
                </CardContent>
              </Card>
              <Card className="span-12">
                <CardHeader icon={<TileIcon icon={ChartColumnIcon} />} title="Switch moves by line" description="Every scenario: how often daily re-planning moved the switch point" titleAs="h3" />
                <CardContent className="report__fill">
                  <Bars rows={movesByLine} fmt={num} by="Line" what="Moves" />
                  <From node={node("replan_switchover")} onShowStep={onShowStep} label="Re-planned by" />
                </CardContent>
              </Card>
            </div>
          </section>
        )}

        {(narrative.length > 0 || kpis.length > 0) && (
          <section className="report__section" aria-labelledby="report-narrative">
            <SectionLabel id="report-narrative">Summary</SectionLabel>
            <div className="g12">
              <Card className={`report__summary ${kpis.length ? "span-7" : "span-12"}`}>
                <CardHeader icon={<TileIcon icon={SparklesIcon} />} title="Summary" titleAs="h3" action={<Badge tone="success" icon={CircleCheckIcon}>Written by code from the figures</Badge>} />
                <CardContent className="report__fill">
                  {narrative.map((p) => (
                    <p key={p} className="report__para">
                      {p}
                    </p>
                  ))}
                </CardContent>
              </Card>
              {kpis.length > 0 && <ChangeSummary className="span-5" period={base ? `vs ${base.label.replace(/ \(.*\)$/, "").toLowerCase()}` : undefined} changes={kpis.map((x) => ({ label: x.name, change: `${x.delta} ${x.vs}`, tone: x.good ? "good" : "bad", direction: x.direction }))} />}
            </div>
          </section>
        )}

        {decided.length > 0 && (
          <section className="report__section report__decisions" aria-labelledby="report-approvals">
            <SectionLabel id="report-approvals" aside={`The engineer approves the substitutes once (usecase.yaml's ${approval?.step_id ?? "approval"} step); a dry run records it as ${approval?.status ?? "pending"}`}>
              Waiting for approval
            </SectionLabel>
            <Card>
              <CardHeader
                icon={<TileIcon icon={UserCheckIcon} />}
                title={`${decided.filter((d) => d.status === "ok" && d.substitute).length} substitutes to approve · ${decided.filter((d) => d.status === "needs_person").length} for a person to decide`}
                description="From the last run. Approve them in a Normal run: it stops at the approval step and asks in the Studio."
                titleAs="h3"
              />
              <CardContent className="report__fill">
                <table className="eco-table eco-table--compact">
                  <tbody>
                    {decided.map((d) => {
                      const ls = lines.filter((l) => l.event_id === d.event_id);
                      return (
                        <tr key={d.event_id}>
                          <td className="mono">{d.event_id}</td>
                          <td>{d.status === "needs_person" ? <Badge tone="warning" dot>A person decides</Badge> : d.substitute ? <Badge tone="info" dot>{`Approve ${d.substitute}`}</Badge> : <Badge dot>No substitute</Badge>}</td>
                          <td className="small">{d.needs_recert ? "needs re-certification" : ""}</td>
                          <td className="small muted">{ls.length ? `${ls.length} line${ls.length === 1 ? "" : "s"}: ${ls.map((l) => `${l.line_id} at #${l.switch_batch_no ?? "–"}`).join(", ")}` : "no line switches"}</td>
                          <td className="small muted">{d.reasons[0] ?? ""}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                <span className="report__froms">
                  <From node={node("choose_substitute")} onShowStep={onShowStep} label="Decided by" />
                  <From node={graph.nodes.find((n) => defOf(n).kind === "approval")} onShowStep={onShowStep} label="Approved in" />
                </span>
              </CardContent>
            </Card>
          </section>
        )}

        <section className="report__section" aria-labelledby="report-delivery">
          <SectionLabel id="report-delivery">Delivery &amp; provenance</SectionLabel>
          <div className="g12">
            <Card className="span-6">
              <CardHeader icon={<TileIcon icon={FileCogIcon} />} title="Where it goes" titleAs="h3" />
              <CardContent className="report__fill">
                <dl className="report__facts">
                  <dt className="muted small">Outbox</dt>
                  <dd>{job ? `${num(drafts.notices)} change notices + ${num(drafts.orders)} purchase orders ${drafts.written ? "written to outbox/ (never sent)" : "planned (dry run: nothing written)"}` : <span className="muted">No run yet</span>}</dd>
                  <dt className="muted small">Sent to</dt>
                  <dd>{recipients.join(", ") || <span className="muted">No recipients set in the spec</span>}</dd>
                  <dt className="muted small">Schedule</dt>
                  <dd>{schedule ?? <span className="muted">The trigger has no schedule</span>}</dd>
                  <dt className="muted small">Compared with</dt>
                  <dd>{base?.label ?? "–"}</dd>
                </dl>
                <From node={node("draft_purchase_order")} onShowStep={onShowStep} label="Orders by" />
              </CardContent>
            </Card>
            <Card className="span-6">
              <CardHeader icon={<TileIcon icon={WorkflowIcon} />} title="How the flow makes it" description="Each part of this report comes from a step on the canvas" titleAs="h3" />
              <CardContent>
                <ol className="report__made">
                  {made.map(([verb, n]) => (
                    <li key={verb}>
                      <span className="muted small report__made-verb">{verb}</span>
                      {n ? (
                        <Button variant="ghost" size="sm" iconRight={<Icon icon={ArrowRightIcon} />} onClick={() => onShowStep(n.id)}>
                          {n.title}
                        </Button>
                      ) : (
                        <span className="muted small">Not on the canvas</span>
                      )}
                    </li>
                  ))}
                </ol>
              </CardContent>
            </Card>
          </div>
        </section>
      </div>
    </ScrollArea>
  );
}
