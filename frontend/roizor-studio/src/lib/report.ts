/*
 * What a use case produces, worked out from its spec and its flow: the report every run sends (KPIs with their
 * change, a trend, breakdowns, the checked narrative), what a decision or a change needs approved, and the runs
 * a live use case has made. There's no data behind this prototype, so the figures are sample figures – stable for
 * the same KPI and period, so the screen doesn't jump about – and the screen says so.
 */
import { allSubjectAreas, areaOf, kindOf } from "@/data/taxonomy";
import { defOf, runOrder, type FlowNode, type Graph } from "@/lib/flow";
import { kpisOf, type FlowKpi } from "@/lib/intake";
import type { Spec } from "@/lib/spec";

export type Period = "week" | "month" | "quarter";
export const periodLabel: Record<Period, string> = { week: "This week", month: "This month", quarter: "This quarter" };
const periodPoints: Record<Period, number> = { week: 12, month: 12, quarter: 8 };
const pointLabel = (p: Period, i: number, n: number) =>
  p === "week" ? `W${49 - (n - 1 - i)}` : p === "month" ? ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][i % 12] : `Q${(i % 4) + 1} ’${24 + Math.floor(i / 4)}`;

const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 11);
/** A stable number in [0, 1), well mixed so near-identical keys still land far apart */
const rand = (s: string) => {
  let h = hash(s);
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  h = Math.imul(h ^ (h >>> 16), 0x45d9f3b);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

/** How a KPI is shown, from its name */
export type Unit = "pct" | "money" | "ratio" | "days" | "weeks" | "hours" | "count";
export function unitOf(name: string): Unit {
  const n = name.toLowerCase();
  if (/%|rate|ctr|share|sell-through|margin vs|vs plan|vs forecast|vs budget|uplift|engagement|accuracy/.test(n)) return "pct";
  if (/hours/.test(n)) return "hours";
  if (/roas|multiplier/.test(n)) return "ratio";
  if (/sales|cac|clv|cost|spend|scrap|value/.test(n)) return "money";
  if (/days/.test(n)) return "days";
  if (/weeks/.test(n)) return "weeks";
  return "count";
}
/** KPIs where going down is the good news: a cost, a spend (spend vs budget going up is going over), a loss */
export const lowerIsBetter = (name: string) => /cac|bounce|unsubscribe|refund|churn|cost|spend|days in transit|weeks of cover|fatigue|scrap|stoppage|violation|lead time|hold|re-cert|defect|bom depth/i.test(name);

function baseOf(name: string, unit: Unit) {
  const r = rand(name);
  switch (unit) {
    case "pct":
      return /vs |uplift/i.test(name) ? (r - 0.5) * 6 : /accuracy|pairs|within limits/i.test(name) ? 88 + r * 10 : 8 + r * 50;
    case "ratio":
      return 1.4 + r * 3;
    case "money":
      return /scrap/i.test(name) ? 4e3 + r * 18e3 : /unit cost|per unit/i.test(name) ? 8 + r * 30 : /cost/i.test(name) ? 2e3 + r * 6e3 : 0.8e6 + r * 4e6;
    case "days":
      return 2 + r * 5;
    case "weeks":
      return 4 + r * 8;
    case "hours":
      return 4 + r * 30;
    default:
      return 200 + r * 9000;
  }
}

export function fmtValue(v: number, unit: Unit, name = "") {
  switch (unit) {
    case "pct":
      return /vs |uplift/i.test(name) ? `${v >= 0 ? "+" : "−"}${Math.abs(v).toFixed(1)} pts` : `${v.toFixed(1)}%`;
    case "ratio":
      return `${v.toFixed(2)}×`;
    case "money":
      return v >= 1e6 ? `$${(v / 1e6).toFixed(2)}M` : v >= 1e4 ? `$${(v / 1e3).toFixed(1)}K` : v < 100 ? `$${v.toFixed(2)}` : `$${new Intl.NumberFormat("en").format(Math.round(v))}`;
    case "days":
      return `${v.toFixed(1)} days`;
    case "weeks":
      return `${v.toFixed(1)} wks`;
    case "hours":
      return `${v.toFixed(1)} h`;
    default:
      return new Intl.NumberFormat("en").format(Math.round(v));
  }
}

export type KpiFigure = FlowKpi & {
  unit: Unit;
  value: string;
  /** The change against the comparison, in words: "+1.2 pts" or "−3.4%" */
  delta: string;
  /** Going down is the good news (CAC, spend vs budget): what decides the colour of a change */
  lowerIsBetter: boolean;
  good: boolean;
  direction: "up" | "down";
  series: number[];
  compare: number[];
  labels: string[];
};

function figureOf(k: FlowKpi, period: Period): KpiFigure {
  const unit = unitOf(k.name);
  const n = periodPoints[period];
  const base = baseOf(k.name, unit);
  const swing = unit === "pct" && /vs |uplift/i.test(k.name) ? 1.2 : Math.abs(base) * 0.08 + 0.4;
  const series = Array.from({ length: n }, (_, i) => base + Math.sin(i / 1.7 + rand(k.name + period) * 6) * swing * 0.6 + (rand(`${k.name}${period}${i}`) - 0.5) * swing);
  // A share can't pass 100%
  if (unit === "pct" && !/vs |uplift/i.test(k.name)) for (let i = 0; i < n; i++) series[i] = Math.min(99.9, Math.max(0, series[i]));
  const compare = series.map((v, i) => v - swing * 0.4 + (rand(`${k.name}c${i}`) - 0.5) * swing * 0.8);
  const now = series[n - 1];
  // Never a flat 0.0 change: a sample should show which way it went
  const before = Math.abs(series[n - 1] - compare[n - 1]) < swing * 0.08 ? compare[n - 1] - swing * 0.25 : compare[n - 1];
  const up = now >= before;
  const pctUnit = unit === "pct";
  const diff = pctUnit ? now - before : ((now - before) / Math.max(0.0001, Math.abs(before))) * 100;
  const delta = `${up ? "+" : "−"}${Math.abs(diff).toFixed(1)}${pctUnit ? " pts" : "%"}`;
  return {
    ...k,
    unit,
    value: fmtValue(now, unit, k.name),
    delta,
    direction: up ? "up" : "down",
    lowerIsBetter: lowerIsBetter(k.name),
    good: lowerIsBetter(k.name) ? !up : up,
    series,
    compare,
    labels: series.map((_, i) => pointLabel(period, i, n)),
  };
}

/** The values a breakdown splits by, for a believable bar list */
const members: Record<string, string[]> = {
  plant: ["Plant A · Pune", "Plant B · Chennai", "Plant C · Hosur"],
  line: ["L02", "L05", "L07", "L09", "L11"],
  event: ["EV-01", "EV-03", "EV-04", "EV-07", "EV-09"],
  "part family": ["Bearings", "Fasteners", "Seals", "Connectors", "Springs"],
  scenario: ["Scenario 0", "Scenario 12", "Scenario 27", "Scenario 41"],
  supplier: ["S-04", "S-09", "S-14", "S-21"],
  customer: ["Customer 118", "Customer 204", "Customer 331", "Customer 457"],
  product: ["PR-012", "PR-019", "PR-027", "PR-033", "PR-038"],
  week: ["W45", "W46", "W47", "W48", "W49"],
};

export type Breakdown = { by: string; kpi: string; rows: { label: string; value: string; share: number; delta: string; direction: "up" | "down"; good: boolean }[] };

function breakdownOf(by: string, k: KpiFigure, period: Period): Breakdown {
  const labels = members[by.toLowerCase()] ?? ["A", "B", "C", "D"].map((x) => `${by} ${x}`);
  const raw = labels.map((l) => 0.3 + rand(`${by}${l}${period}`));
  const max = Math.max(...raw);
  const rows = labels
    .map((label, i) => {
      const d = (rand(`${label}${k.name}${period}`) - 0.45) * 6;
      const good = lowerIsBetter(k.name) ? d < 0 : d >= 0;
      return { label, value: fmtValue(k.unit === "money" ? raw[i] * 0.6e6 : k.unit === "pct" && !/vs /i.test(k.name) ? 10 + raw[i] * 40 : raw[i] * 5, k.unit, k.name), share: raw[i] / max, delta: `${d >= 0 ? "+" : "−"}${Math.abs(d).toFixed(1)}${k.unit === "pct" ? " pts" : "%"}`, direction: d >= 0 ? ("up" as const) : ("down" as const), good };
    })
    .sort((a, b) => b.share - a.share);
  return { by, kpi: k.name, rows };
}

/** The flow's steps that make each part of the report, so the report can point back to them */
export type Sources = { read?: FlowNode; shape?: FlowNode; compare?: FlowNode; explain?: FlowNode; check?: FlowNode; output?: FlowNode; approval?: FlowNode; write?: FlowNode };

export function sourcesOf(graph: Graph): Sources {
  const on = runOrder(graph).filter((n) => !n.off);
  const find = (f: (n: FlowNode) => boolean) => on.find(f);
  const t = (n: FlowNode) => n.type;
  /** A subject-area block's own type: read, aggregate, compare… */
  const sub = (n: FlowNode) => allSubjectAreas.flatMap((a) => a.blocks).find((b) => b.id === n.type)?.type;
  return {
    read: find((n) => ["browse", "read-kpis", "upload", "connect"].includes(t(n)) || sub(n) === "read"),
    shape: find((n) => ["breakdown", "aggregate"].includes(t(n)) || sub(n) === "aggregate"),
    compare: find((n) => t(n) === "compare" || sub(n) === "compare"),
    explain: find((n) => defOf(n).kind === "ai"),
    // The check that holds the AI step to the data: the first one after it
    check: on.slice(Math.max(0, on.findIndex((n) => defOf(n).kind === "ai"))).find((n) => defOf(n).kind === "check"),
    // What sends the results: a delivery first, the report render only when nothing sends it
    output: find((n) => ["deliver", "flag", "dashboard"].includes(t(n))) ?? find((n) => t(n) === "render"),
    approval: find((n) => defOf(n).kind === "approval"),
    write: find((n) => t(n) === "outbox"),
  };
}

export type Recommendation = { id: string; title: string; detail: string; impact: string };

/** What a decision or a process use case puts in front of its approver each run */
function recommendationsOf(spec: Spec): Recommendation[] {
  const kind = kindOf(spec.kind);
  if (!kind.changesSystem) return [];
  const area = spec.area;
  const items: [string, string, string][] =
    area === "engineering-change" || area === "production-planning" || area === "procurement" || area === "quality"
      ? [
          ["EV-03 · Approve P-1187 as the substitute for P-0421", "Same family, dimensions within ±0.05 mm, rating 12 kN ≥ 10 kN, steel · lowest unit_cost of 2 qualifying parts", "No re-certification · 21 days lead time"],
          ["EV-05 · Approve P-0655 for P-0612 (needs re-certification)", "The only qualifying part, written free-form and read by the agent; lacks ISO-13485 that PR-027 requires · +30 recert days", "L05 switch held until it arrives"],
          ["EV-08 · No part qualifies for P-0918", "2 near-misses: P-0940 fails rating (A vs kN), P-0611 fails material (brass vs steel)", "Escalate: RFQ to approved suppliers"],
        ]
      : area === "sales-service"
        ? [
            ["Offer the retrofit kit to Customer 204", "14 installed units use P-0421; service contract renews in January", "+$18.6K offer value"],
            ["Reprice quote Q-3310 at the substitute's cost", "Unit cost +$1.20 on 4,000 units; margin stays above floor", "Keeps margin at 22%"],
          ]
        : [
            ["Hold the scrap write-off for EV-03", "Old stock is used up by batch 36 in every plant", "Avoids $12.4K of scrap"],
            ["Re-forecast the cost of change for Q1", "Substitute unit cost +4% on 3 events", "Plan accuracy back within 2%"],
          ];
  return items.map(([title, detail, impact], i) => ({ id: `rec-${i}`, title, detail, impact }));
}

export type Report = {
  title: string;
  areaName: string;
  subjects: string[];
  kpis: KpiFigure[];
  breakdowns: Breakdown[];
  narrative: string[];
  compareLabel: string;
  /** The one comparison label every change on the page uses: "vs period before" */
  vs: string;
  recipients: string[];
  channel: string;
  /** The trigger's schedule; null until it has one */
  schedule: string | null;
  /** The schedule the spec asks for, for when the trigger isn't set yet */
  planned: string | null;
  sources: Sources;
  recommendations: Recommendation[];
  /** What's missing for the flow to produce this report, each with where it's fixed (see the Studio's showFix) */
  gaps: { text: string; fix: string }[];
};

const list = (v: unknown) => (Array.isArray(v) ? (v as string[]) : []);
const str = (v: unknown) => (typeof v === "string" ? v : "");

export function reportOf(spec: Spec, graph: Graph, period: Period): Report {
  const area = areaOf(spec.area);
  const kind = kindOf(spec.kind);
  const subjects = (area?.subjectAreas ?? []).filter((s) => spec.subjects.includes(s.id));
  const kpis = kpisOf(spec).slice(0, 4).map((k) => figureOf(k, period));
  const by = list(spec.values.breakdowns).length ? list(spec.values.breakdowns) : (area?.breakdowns ?? ["week"]);
  const breakdowns = kpis[0] ? by.filter((b) => b !== "week").slice(0, 2).map((b) => breakdownOf(b, kpis[0], period)) : [];
  const sources = sourcesOf(graph);
  const trigger = graph.nodes.find((n) => defOf(n).kind === "trigger");
  const compareLabel = str(spec.values.compare) && str(spec.values.compare) !== "No comparison" ? str(spec.values.compare) : "Period before";

  const narrative: string[] = [];
  const [a, b] = kpis;
  if (a) {
    // The member that moved it most
    const top = [...(breakdowns[0]?.rows ?? [])].sort((x, y) => Math.abs(parseFloat(y.delta.replace("−", "-"))) - Math.abs(parseFloat(x.delta.replace("−", "-"))))[0];
    narrative.push(`${a.name} is ${a.value}, ${a.delta} against the ${compareLabel.toLowerCase()}${top ? `; ${top.label} moved it most (${top.delta})` : ""}.`);
  }
  if (b) narrative.push(`${b.name} ${b.good ? "improved" : "slipped"} to ${b.value} (${b.delta}).`);
  if (kind.changesSystem) narrative.push(`${recommendationsOf(spec).length} recommendations are waiting for approval; nothing is changed until they're approved.`);

  const gaps: Report["gaps"] = [];
  if (!kpis.length) gaps.push({ text: "No KPIs: add them to the spec or pick a subject area", fix: "spec:kpis" });
  if (!sources.read) gaps.push({ text: "Nothing reads data yet: add a source or a subject-area read block", fix: "blocks" });
  if (!sources.output && !sources.write) gaps.push({ text: "Nothing sends the report: add Deliver, Notify or Dashboard", fix: "blocks" });
  if (sources.explain && !sources.check) gaps.push({ text: "The AI narrative isn't checked: add a check after it", fix: "blocks" });

  return {
    title: spec.title,
    areaName: area?.name ?? "",
    subjects: subjects.map((s) => s.name),
    kpis,
    breakdowns,
    narrative,
    compareLabel,
    vs: `vs ${compareLabel.toLowerCase()}`,
    recipients: list(spec.values.recipients),
    channel: str(spec.values.channel) || (sources.output?.type === "dashboard" ? "Dashboard only" : "Email"),
    schedule: str(trigger?.config.when) || null,
    planned: str(spec.values.frequency) || str(spec.values.cadence) || null,
    sources,
    recommendations: recommendationsOf(spec),
    gaps,
  };
}

/* ---------- Sandbox runs ---------- */

export type SandboxRun = { id: string; slot: Date; status: "passed" | "held" | "waiting"; ms: number; note: string };

/** Promoting to sandbox replays the flow on the last six scheduled slots' real data. Nothing is sent and nothing is
 *  written: each run shows what it would have done. Newest first */
export function sandboxRunsOf(spec: Spec, graph: Graph, since: number | undefined): SandboxRun[] {
  if (!since) return [];
  const kind = kindOf(spec.kind);
  const sources = sourcesOf(graph);
  const r0 = reportOf(spec, graph, "week");
  const schedule = r0.schedule ?? r0.planned ?? "";
  const step = (/monday|week/i.test(schedule) ? 7 : /month/i.test(schedule) ? 30 : 1) * 86400000;
  const recipients = list(spec.values.recipients).join(", ") || "the recipients";
  return Array.from({ length: 6 }, (_, i) => {
    const slot = new Date(since - (i + 1) * step);
    slot.setHours(7, 0, 0, 0);
    const r = rand(`${spec.title}${i}`);
    const status: SandboxRun["status"] = sources.check && r < 0.17 ? "held" : kind.changesSystem ? "waiting" : "passed";
    const note =
      status === "held"
        ? "A figure in the narrative didn't match the data, so the report would have been held back"
        : status === "waiting"
          ? `${recommendationsOf(spec).length} recommendations would have gone for approval`
          : `Would have been sent to ${recipients}`;
    return { id: `sbx-${i}`, slot, status, ms: Math.round(28000 + r * 30000), note };
  });
}
