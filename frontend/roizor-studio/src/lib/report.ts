/*
 * Report helpers: how a KPI is shown (its unit, which way is good) and which step on the canvas makes which part of a
 * report. The Report page itself shows real figures only (make eval and the last run, src/components/studio/ReportView.tsx).
 */
import { allSubjectAreas } from "@/data/taxonomy";
import { defOf, runOrder, type FlowNode, type Graph } from "@/lib/flow";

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
