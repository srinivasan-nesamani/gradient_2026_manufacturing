/*
 * The flow's logic: canvas geometry, readiness, run order, a step's output, and how each kind of step is labelled.
 * The data itself is in src/data/studio-mock.ts.
 */
import {
  blockTypes,
  connections,
  outputExamples,
  stages,
  steps,
  type BlockType,
  type ConfigValue,
  type FlowNode,
  type Graph,
  type StepKind,
} from "@/data/studio-mock";

export type { BlockType, ConfigValue, FieldDef, FlowEdge, FlowNode, Graph, PaletteGroup, StepKind } from "@/data/studio-mock";

/* ---------- Canvas geometry ---------- */

/** A card's width; the columns stay 376px apart (saved flows keep their stages), so 56px of gutter is left between cards */
export const NODE_W = 320;
export const COL_W = 376;
export const GRID = 20;
/** Where the card starts in its node: at the top, now that its kind and status sit inside it */
export const CARD_TOP = 0;
/** Where a connector meets a card's side: on the centre line of its icon, title and kind (the card's 4px tray, 16px of
 *  padding, 8px of room under the status in the corner, then half the 40px header: the title's line over the kind's) */
export const ANCHOR_Y = CARD_TOP + 48;

/** The stage names, for headers and labels */
export const stageNames = stages;

/** Column 0 holds the trigger; stages start at column 1 */
export function stageIndexOf(node: FlowNode): number | null {
  const col = Math.round(node.x / COL_W);
  if (col < 1) return null;
  return Math.min(col, stageNames.length) - 1;
}

export const snap = (v: number) => Math.round(v / GRID) * GRID;

/* ---------- Nodes ---------- */

let seq = 0;
export const newId = (prefix: string) => `${prefix}-${Date.now().toString(36)}-${(seq++).toString(36)}`;

export function defOf(node: FlowNode): BlockType {
  return blockTypes[node.type] ?? blockTypes.provenance;
}

export function createNode(type: string, x: number, y: number, config: FlowNode["config"] = {}): FlowNode {
  const def = blockTypes[type];
  return { id: newId(type), type, title: def.title, description: def.description, x: snap(x), y: snap(y), config };
}

const isEmpty = (v: ConfigValue | undefined) => v == null || v === "" || (Array.isArray(v) && v.length === 0);

/** What still has to be done before this step can run */
export function needsOf(node: FlowNode, graph: Graph): string[] {
  const def = defOf(node);
  const needs = def.fields.filter((f) => "required" in f && f.required && isEmpty(node.config[f.key])).map((f) => `Set: ${f.label}`);
  if (def.kind !== "trigger" && !graph.edges.some((e) => e.to === node.id)) needs.push("Connect it to the flow");
  return needs;
}

/** Steps in run order: a walk along the edges from the trigger, then anything not reached, left to right */
export function runOrder(graph: Graph): FlowNode[] {
  const byId = new Map(graph.nodes.map((n) => [n.id, n]));
  const seen = new Set<string>();
  const out: FlowNode[] = [];
  const visit = (id: string) => {
    if (seen.has(id)) return;
    const n = byId.get(id);
    if (!n) return;
    seen.add(id);
    out.push(n);
    graph.edges
      .filter((e) => e.from === id)
      .sort((a, b) => (a.port === b.port ? 0 : a.port === "out" ? -1 : 1))
      .forEach((e) => visit(e.to));
  };
  graph.nodes.filter((n) => defOf(n).kind === "trigger").forEach((n) => visit(n.id));
  graph.nodes
    .filter((n) => !seen.has(n.id))
    .sort((a, b) => a.x - b.x || a.y - b.y)
    .forEach((n) => visit(n.id));
  return out;
}

/** One mono line for a card's footer: its settings as they are set, e.g. "Plan · sales_daily" */
export function summaryOf(node: FlowNode): string {
  const parts = defOf(node)
    .fields.map((f) => node.config[f.key])
    .filter((v) => !isEmpty(v))
    .map((v) => (Array.isArray(v) ? v.join(", ") : String(v)));
  return parts.join(" · ");
}

/** Which required settings are still empty (as opposed to a missing connection) */
export const unsetOf = (node: FlowNode) =>
  defOf(node).fields.filter((f) => "required" in f && f.required && isEmpty(node.config[f.key]));

/** What a step hands to the next one: its schema (types) and an example run */
export function outputOf(node: FlowNode): { schema: string; example: string } {
  const key = node.type.replace(/-/g, "_");
  const fields = outputExamples[node.type] ?? {};
  const schema = { [key]: { type: "string", executed_at: "datetime", node_id: "string", ...Object.fromEntries(Object.entries(fields).map(([k, [t]]) => [k, t])) } };
  const example = {
    [key]: { type: node.type, executed_at: "2026-12-07T07:00:12.084Z", node_id: node.id, ...Object.fromEntries(Object.entries(fields).map(([k, [, v]]) => [k, v])) },
  };
  return { schema: JSON.stringify(schema, null, 2), example: JSON.stringify(example, null, 2) };
}

/** Steps are what runs – the trigger and the exception path are not counted */
/**
 * How the app counts steps, everywhere (the canvas chip, the stage counts, the properties panel, templates): a step
 * is a card in one of the stages. The trigger starts the flow and the failure path only runs when something fails,
 * so they're named, not counted.
 */
export const isStep = (n: FlowNode) => !["trigger", "exception"].includes(defOf(n).kind);

/** "2 steps need input", "The trigger and 2 steps need input": the cards that are waiting, by the rule above */
export function needInputText(waiting: FlowNode[]): string {
  const n = waiting.filter(isStep).length;
  const parts = [
    waiting.some((x) => defOf(x).kind === "trigger") ? "the trigger" : null,
    n ? `${n} ${n === 1 ? "step" : "steps"}` : null,
    waiting.some((x) => defOf(x).kind === "exception") ? "the failure path" : null,
  ].filter((x): x is string => !!x);
  if (!parts.length) return "All steps ready";
  const text = parts.length === 1 ? parts[0] : `${parts.slice(0, -1).join(", ")} and ${parts[parts.length - 1]}`;
  return `${text[0].toUpperCase()}${text.slice(1)} ${parts.length > 1 || n > 1 ? "need" : "needs"} input`;
}

/** The use case as it opens: the mock steps placed in their columns, and their connections */
export const initialGraph: Graph = {
  nodes: steps.map((s) => ({
    id: s.id,
    type: s.type,
    title: s.title ?? blockTypes[s.type].title,
    description: s.description ?? blockTypes[s.type].description,
    x: s.column * COL_W,
    y: s.y,
    config: s.config ?? {},
  })),
  edges: connections,
};

/* ---------- Saved flows: steps added to the template since ---------- */

/** Blocks added to statement 4's flow after people had saved their canvas, each with the block it follows. Saved
 *  flows keep their own ids and positions, so each is placed by type: after `after`, before what `after` fed. */
const ADDED_BLOCKS: { type: string; after: string }[] = [{ type: "recommend_leftover_stock_reuse", after: "draft_purchase_order" }];
const ROW_H = 220;

/** A saved flow with the blocks added since it was saved (once each: `done` lists the ones already offered, so a
 *  block someone deleted stays deleted). Returns the flow and the block types it now has offered. */
export function upgradeGraph(graph: Graph | null, done: string[]): { graph: Graph | null; done: string[] } {
  if (!graph) return { graph, done };
  let g = graph;
  const next = [...done];
  for (const { type, after } of ADDED_BLOCKS) {
    if (next.includes(type)) continue;
    next.push(type);
    const prev = g.nodes.find((n) => n.type === after);
    if (!prev || g.nodes.some((n) => n.type === type) || !blockTypes[type]) continue;
    const outs = g.edges.filter((e) => e.from === prev.id && e.port === "out");
    const y = prev.y + ROW_H;
    const added = { ...createNode(type, prev.x, y), description: initialGraph.nodes.find((n) => n.type === type)?.description ?? blockTypes[type].description };
    g = {
      // Make room: cards below it in the same column move down one row
      nodes: [...g.nodes.map((n) => (n.x === prev.x && n.y >= y ? { ...n, y: n.y + ROW_H } : n)), added],
      edges: [
        ...g.edges.filter((e) => !outs.includes(e)),
        { id: newId("e"), from: prev.id, to: added.id, port: "out" },
        ...outs.map((e) => ({ ...e, from: added.id })),
      ],
    };
  }
  return { graph: g, done: next };
}

/* ---------- How each kind of step is labelled ---------- */

export const kindLabel: Record<StepKind, string> = {
  trigger: "Trigger",
  automated: "Automated",
  ai: "AI step",
  check: "Check",
  approval: "Approval",
  exception: "Exception",
};

/** Each kind has its own affectUI Badge tone: soft pastel tiles and labels, so a step's kind reads at a glance */
export const kindTone: Record<StepKind, "neutral" | "info" | "success" | "warning" | "danger" | "purple"> = {
  trigger: "warning",
  automated: "info",
  ai: "purple",
  check: "success",
  approval: "neutral",
  exception: "danger",
};

export const DRAG_MIME = "application/x-roizor-block";
