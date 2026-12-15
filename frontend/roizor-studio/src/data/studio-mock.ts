/*
 * All the Studio's mock data, in one typed file: the block catalog and library groups, the stages, the steps
 * and connections of the use case as it opens, its KPIs, the signed-in user and the notifications.
 * Nothing here is fetched or saved; edit this file to change what the Studio shows.
 */
import {
  SparklesIcon,
  AlertIcon,
  CalendarIcon,
  ListChecksIcon,
  DatabaseIcon,
  DashboardIcon,
  FileTextIcon,
  GitCompareIcon,
  GitMergeIcon,
  PlugIcon,
  ShieldCheckIcon,
  SendIcon,
  SigmaIcon,
  TableIcon,
  UploadIcon,
  UserCheckIcon,
  InboxIcon,
} from "@/lib/icons";
import { allSubjectAreas, ecoTemplate, subjectBlockKinds, type SubjectArea, type SubjectBlock, type SubjectBlockType } from "./taxonomy";
import type { IconData } from "@/lib/icons";
import type { Notice } from "@/components/ui/notification-stack";

export type StepKind = "trigger" | "automated" | "ai" | "check" | "approval" | "exception";

export type FieldDef =
  | { key: string; label: string; type: "select"; options: string[]; required?: boolean; placeholder?: string; hint?: string }
  | { key: string; label: string; type: "tags"; required?: boolean; placeholder?: string; hint?: string }
  | { key: string; label: string; type: "number"; unit?: string; min?: number; max?: number; step?: number; hint?: string }
  | { key: string; label: string; type: "text"; required?: boolean; placeholder?: string; hint?: string };

export type BlockType = {
  type: string;
  kind: StepKind;
  title: string;
  description: string;
  icon: IconData;
  fields: FieldDef[];
};

const audiences = ["Production planners", "Engineering change coordinator", "Quality engineers", "Account managers", "Plant leadership"];
const scheduleOptions = ["On each discontinuation notice", "Every day, 06:00", "Every weekday, 07:00", "Every Monday, 07:00", "First of the month, 07:00", "On demand"];

export const blockTypes: Record<string, BlockType> = {
  /* Trigger */
  trigger: {
    type: "trigger",
    kind: "trigger",
    title: "Trigger",
    description: "Starts the flow",
    icon: CalendarIcon,
    fields: [
      { key: "when", label: "When it runs", type: "select", options: scheduleOptions, required: true, placeholder: "Choose a schedule" },
      { key: "tz", label: "Time zone", type: "select", options: ["Europe/London", "Asia/Kolkata", "America/New_York"], placeholder: "Choose a time zone" },
    ],
  },
  schedule: {
    type: "schedule",
    kind: "automated",
    title: "Runs",
    description: "Monday mornings, unattended",
    icon: CalendarIcon,
    fields: [{ key: "mode", label: "Mode", type: "select", options: ["Unattended", "Ask before each run"] }],
  },

  /* Sources */
  browse: {
    type: "browse",
    kind: "automated",
    title: "Browse existing data",
    description: "Tables already in ROIzor",
    icon: DatabaseIcon,
    fields: [{ key: "table", label: "Table", type: "select", options: [...new Set(allSubjectAreas.flatMap((a) => a.goldTables))], required: true, placeholder: "Choose a table" }],
  },
  "read-kpis": {
    type: "read-kpis",
    kind: "automated",
    title: "Reads 2 KPIs",
    description: "Read-only, already computed",
    icon: DatabaseIcon,
    fields: [
      { key: "kpis", label: "KPIs", type: "tags", placeholder: "Add a KPI id", hint: "From the KPI registry." },
      { key: "window", label: "Window", type: "select", options: ["Last 7 days", "Last 30 days", "Last 90 days"] },
    ],
  },
  upload: {
    type: "upload",
    kind: "automated",
    title: "Upload a file",
    description: "CSV or Excel file",
    icon: UploadIcon,
    fields: [{ key: "file", label: "File name", type: "text", required: true, placeholder: "plan-2026.xlsx" }],
  },
  connect: {
    type: "connect",
    kind: "automated",
    title: "Connect a source",
    description: "Drive, SharePoint, DB",
    icon: PlugIcon,
    fields: [{ key: "source", label: "Source", type: "select", options: ["Google Drive", "SharePoint", "Postgres", "Snowflake"], required: true, placeholder: "Choose a source" }],
  },

  /* Understand */
  breakdown: {
    type: "breakdown",
    kind: "automated",
    title: "Computes the breakdown",
    description: "By plant and line",
    icon: TableIcon,
    fields: [{ key: "by", label: "Break down by", type: "tags", placeholder: "Add a dimension", hint: "Press Enter after each one." }],
  },
  compare: {
    type: "compare",
    kind: "automated",
    title: "Compares",
    description: "Actuals against a baseline",
    icon: GitCompareIcon,
    fields: [{ key: "baseline", label: "Compare with", type: "select", options: ["Plan", "Last year", "Last 4 weeks"], required: true, placeholder: "Choose a baseline" }],
  },
  aggregate: {
    type: "aggregate",
    kind: "automated",
    title: "Aggregate",
    description: "Totals by plant, line or week",
    icon: SigmaIcon,
    fields: [{ key: "grain", label: "Total by", type: "select", options: ["Plant", "Line", "Week", "Plant × part"], required: true, placeholder: "Choose a grain" }],
  },
  join: {
    type: "join",
    kind: "automated",
    title: "Join sources",
    description: "Link tables on a key",
    icon: GitMergeIcon,
    fields: [{ key: "key", label: "Join key", type: "text", required: true, placeholder: "part_id" }],
  },

  /* AI */
  explain: {
    type: "explain",
    kind: "ai",
    title: "Explains",
    description: "What moved and why. Never decides.",
    icon: SparklesIcon,
    fields: [
      { key: "audience", label: "Written for", type: "select", options: audiences },
      { key: "length", label: "Length", type: "number", unit: "words", min: 50, max: 600, step: 50, hint: "The AI explains; it never decides or changes data." },
    ],
  },

  /* Check and approve */
  "check-narrative": {
    type: "check-narrative",
    kind: "check",
    title: "Checks the narrative",
    description: "Every figure must be in the numbers",
    icon: ShieldCheckIcon,
    fields: [{ key: "tolerance", label: "Rounding tolerance", type: "number", unit: "%", min: 0, max: 5, step: 0.5 }],
  },
  threshold: {
    type: "threshold",
    kind: "check",
    title: "Threshold rule",
    description: "Flag rows over a limit",
    icon: ListChecksIcon,
    fields: [{ key: "limit", label: "Flag when change is over", type: "number", unit: "%", min: 0, max: 100, step: 1 }],
  },
  freshness: {
    type: "freshness",
    kind: "check",
    title: "Freshness guard",
    description: "Stop on stale data",
    icon: ShieldCheckIcon,
    fields: [{ key: "hours", label: "Stop if data is older than", type: "number", unit: "hours", min: 1, max: 168, step: 1 }],
  },
  approval: {
    type: "approval",
    kind: "approval",
    title: "Approval",
    description: "A person signs off",
    icon: UserCheckIcon,
    fields: [{ key: "approver", label: "Approver", type: "text", required: true, placeholder: "Name or team" }],
  },
  exception: {
    type: "exception",
    kind: "exception",
    title: "If a figure isn't in the numbers",
    description: "The narrative is held back and the report goes out with the numbers only.",
    icon: AlertIcon,
    fields: [],
  },

  /* Report */
  provenance: {
    type: "provenance",
    kind: "automated",
    title: "Records provenance",
    description: "What was read, computed and said",
    icon: FileTextIcon,
    fields: [],
  },
  render: {
    type: "render",
    kind: "automated",
    title: "Renders the report",
    description: "Report plus a dashboard",
    icon: FileTextIcon,
    fields: [
      { key: "format", label: "Format", type: "select", options: ["PDF and dashboard", "Dashboard only", "PDF only"] },
      { key: "name", label: "Report title", type: "text", placeholder: "Weekly gross margin" },
    ],
  },
  deliver: {
    type: "deliver",
    kind: "automated",
    title: "Delivers the report",
    description: "Email to the people you choose",
    icon: SendIcon,
    fields: [{ key: "recipients", label: "Recipients", type: "tags", required: true, placeholder: "name@company.com", hint: "Press Enter after each address." }],
  },
  flag: {
    type: "flag",
    kind: "automated",
    title: "Send a flag",
    description: "Email or Teams",
    icon: SendIcon,
    fields: [
      { key: "channel", label: "Channel", type: "select", options: ["Email", "Microsoft Teams"], required: true, placeholder: "Choose a channel" },
      { key: "to", label: "Send to", type: "tags", required: true, placeholder: "Name, team or address" },
    ],
  },
  dashboard: {
    type: "dashboard",
    kind: "automated",
    title: "Dashboard",
    description: "Live view of results",
    icon: DashboardIcon,
    fields: [{ key: "name", label: "Dashboard name", type: "text", required: true, placeholder: "Weekly margin" }],
  },
};

/* Writes: only for kinds whose side effect changes a target system, and always after an approval */
blockTypes.outbox = {
  type: "outbox",
  kind: "automated",
  title: "Write to target system",
  description: "Dry run first; nothing is written without approval",
  icon: InboxIcon,
  fields: [
    { key: "target", label: "Target system", type: "select", options: ["Outbox", "ERP", "MES"], required: true, placeholder: "Choose a system" },
    { key: "dryRun", label: "Mode", type: "select", options: ["Dry run first", "Write for real"] },
  ],
};

/* Every subject area's own blocks, from src/data/taxonomy.ts, as block types the canvas can hold */
const subjectIcon: Record<SubjectBlockType, IconData> = {
  read: DatabaseIcon,
  aggregate: SigmaIcon,
  compare: GitCompareIcon,
  check: ShieldCheckIcon,
  ai: SparklesIcon,
  approval: UserCheckIcon,
  deliver: SendIcon,
};

function subjectFields(b: SubjectBlock, area: SubjectArea): FieldDef[] {
  switch (b.type) {
    case "read":
      return [{ key: "table", label: "Table", type: "select", options: area.goldTables, required: true, placeholder: "Choose a table" }];
    case "aggregate":
      return [{ key: "grain", label: "Total by", type: "select", options: ["Plant", "Line", "Week", "Plant × part"], required: true, placeholder: "Choose a grain" }];
    case "compare":
      return [{ key: "baseline", label: "Compare with", type: "select", options: ["Plan", "Last year", "Period before", "Control group"], required: true, placeholder: "Choose a baseline" }];
    case "check":
      return [{ key: "limit", label: "Flag when over", type: "number", min: 0, max: 100, step: 1, hint: "The limit this check holds every row to." }];
    case "ai":
      return [{ key: "audience", label: "Written for", type: "select", options: audiences, hint: "It recommends and explains; it never writes." }];
    case "approval":
      return [{ key: "approver", label: "Approver", type: "text", required: true, placeholder: "Name or role" }];
    case "deliver":
      return [{ key: "recipients", label: "Recipients", type: "tags", required: true, placeholder: "name@company.com" }];
  }
}

for (const area of allSubjectAreas)
  for (const b of area.blocks)
    blockTypes[b.id] = { type: b.id, kind: subjectBlockKinds[b.type], title: b.name, description: b.description, icon: subjectIcon[b.type], fields: b.fields ?? subjectFields(b, area) };

export type PaletteGroup = { id: string; title: string; types: string[] };

/** The library: blocks grouped under a heading */
export const libraryGroups: PaletteGroup[] = [
  { id: "sources", title: "Sources", types: ["browse", "upload", "connect"] },
  { id: "understand", title: "Understand", types: ["compare", "aggregate", "join"] },
  { id: "ai", title: "AI", types: ["explain"] },
  { id: "check", title: "Check and approve", types: ["threshold", "freshness", "approval"] },
  { id: "report", title: "Report", types: ["flag", "dashboard"] },
];

/** Library descriptions read as what the block does; once on the canvas a step can say more */
export const paletteDescription: Record<string, string> = {
  compare: "Actuals vs plan",
  explain: "Says why, never decides",
};


/* ---------- The flow ---------- */

export type ConfigValue = string | string[] | number | null;

export type FlowNode = {
  id: string;
  type: string;
  title: string;
  description: string;
  /** Top-left corner in canvas pixels */
  x: number;
  y: number;
  config: Record<string, ConfigValue>;
  /** Off steps stay on the canvas but are skipped when the flow runs */
  off?: boolean;
};

/** "fail" is the exception path out of a check */
export type FlowEdge = { id: string; from: string; to: string; port: "out" | "fail" };

export type Graph = { nodes: FlowNode[]; edges: FlowEdge[] };

/** The stages, left to right; a step's stage is the column it sits in (column 0 holds the trigger) */
export const stages = ["Intake", "Understand", "Check", "Report"] as const;

/** A step as the use case opens: its block type, its column and its height on the canvas, and its settings */
export type MockStep = { id: string; type: string; column: number; y: number; config?: Record<string, ConfigValue>; title?: string; description?: string };

/** The sample use case opens with statement 4's flow: the ECO template (src/data/taxonomy.ts) */
export const steps: MockStep[] = ecoTemplate.steps.map((s) => ({ ...s }));

export const connections: FlowEdge[] = ecoTemplate.edges.map(([from, to, port], i) => ({ id: `e${i + 1}`, from, to, port: port ?? "out" }));

/** The step that's selected when the Studio opens */
export const initialSelection = "agent";

/** What each block hands to the next step in an example run (field: [type, example value]) */
export const outputExamples: Record<string, Record<string, [string, unknown]>> = {
  trigger: { scheduled_for: ["datetime", "2026-12-07T07:00:00Z"] },
  schedule: { mode: ["string", "unattended"] },
  "read-kpis": { kpis: ["array<kpi>", [{ id: "abb__k03_gross_margin_pct_weekly", value: 0.384 }, { id: "abb__k04_margin_vs_plan_weekly", value: -0.009 }]] },
  browse: { table: ["string", "sales_daily"], rows: ["number", 18240] },
  upload: { file: ["string", "plan-2026.xlsx"], rows: ["number", 1204] },
  connect: { source: ["string", "Snowflake"], tables: ["number", 12] },
  breakdown: { by: ["array<string>", ["category", "channel"]], cells: ["number", 48] },
  compare: { baseline: ["string", "Plan"], deltas: ["array<delta>", [{ kpi: "gross_margin_pct", change: -0.009 }]] },
  aggregate: { grain: ["string", "Store"], rows: ["number", 312] },
  join: { key: ["string", "store_id"], matched: ["number", 18190] },
  explain: { narrative: ["string", "Gross margin fell 0.9 pts against plan, mostly from deeper discounts on Outerwear online."], figures: ["number", 6] },
  "check-narrative": { passed: ["boolean", true], unmatched: ["array<string>", []] },
  threshold: { flagged: ["number", 3] },
  freshness: { age_hours: ["number", 6], fresh: ["boolean", true] },
  approval: { approved_by: ["string", "Finance lead"], approved: ["boolean", true] },
  exception: { held_back: ["boolean", true] },
  provenance: { record_id: ["string", "prov_7f3a2c"] },
  render: { report_url: ["string", "https://studio.roizor.com/r/weekly-margin"], format: ["string", "PDF and dashboard"] },
  deliver: { sent_to: ["array<string>", ["finance@company.com"]], sent: ["boolean", true] },
  flag: { channel: ["string", "Email"], sent: ["boolean", true] },
  dashboard: { url: ["string", "https://studio.roizor.com/d/switchover-risk"] },
  outbox: { written: ["array<string>", ["outbox/ECO-03/change_notice_L07.md", "outbox/ECO-03/po_P-1187.md"]], dry_run: ["boolean", true] },
  /* Statement 4's blocks */
  load_data: { tables: ["array<string>", ["clean.bom", "clean.stock", "clean.schedule", "clean.scenarios"]], rows: ["number", 182400] },
  explode_bom: { part_use: ["array<use>", [{ product_id: "PR-012", part_id: "P-0421", use_per_unit: 6, depth: 3 }]] },
  build_plant_graph: { nodes: ["number", 1284], edges: ["number", 2310] },
  trace_where_used: { event_id: ["string", "EV-03"], products: ["array<string>", ["PR-012", "PR-027"]], lines: ["array<string>", ["L02", "L07"]], batches: ["number", 41] },
  screen_untrusted_text: { checked: ["number", 1500], flagged: ["number", 3], flagged_part_ids: ["array<string>", ["PRT00412"]], segments_removed: ["number", 4] },
  read_spec_text: { parsed: ["number", 1500], free_form: ["number", 162], repaired: ["number", 4], low_confidence: ["number", 7] },
  match_hard_specs: { qualifying: ["array<string>", ["P-1187", "P-0952"]], rejected: ["array<reject>", [{ part_id: "P-1203", failed_spec: "rating" }, { part_id: "P-0866", failed_spec: "material" }]] },
  choose_substitute: { events: ["array<choice>", [{ event_id: "EV01", substitute: "PRT00104", needs_recert: false, decided_by: "code", status: "ok" }]], needs_person: ["number", 1] },
  substitute_approval: { approved_by: ["string", "Engineering change coordinator"], approved: ["boolean", true] },
  plan_switchover: { plans: ["array<plan>", [{ event_id: "EV01", line_id: "L09", switch_batch_no: 53, expected_scrap_units: 858 }]], planned_switches: ["array<switch>", [{ event_id: "EV01", line_id: "L09", planned_switch_batch: 53 }]] },
  replan_switchover: { finals: ["array<final>", [{ event_id: "EV01", line_id: "L09", scenario_id: 3, planned_batch_no: 53, switch_batch_no: 51, moves: 2 }]] },
  check_switch_limits: { checked: ["number", 650], broken: ["number", 0], fixed: ["number", 0], to_person: ["number", 0] },
  prepare_drafts: { notice_events: ["array<event>", [{ event_id: "EV01", substitute: "PRT00104" }]], waiting_for_person: ["array<string>", ["EV07"]] },
  draft_change_notice: { notices: ["array<string>", ["change_notice_EV01_L09.md"]] },
  draft_purchase_order: { orders: ["array<string>", ["purchase_order_EV01.md"]] },
  recommend_leftover_stock_reuse: {
    recommendations: ["array<recommendation>", [{ event_id: "EV03", old_part_id: "PRT00784", source_plant_id: "PL1", destination_plant_id: "PL2", destination_line_id: "L07", destination_batch_no: 58, recommended_units: 120, reused_stock_value: "1430.40" }]],
    count: ["number", 1],
  },
};

/* ---------- The use case ---------- */

export const useCase = {
  title: "Discontinued part: substitute & switchover",
  goal: "When a supplier discontinues a part, choose a substitute an engineer approves, and switch every affected line at the batch that uses up the old stock – no scrap, no stoppage.",
  owner: "",
};

export const kpis = [
  { id: "abb__scrap_value", title: "Scrap value · by plant · per event" },
  { id: "abb__stoppage_hours", title: "Stoppage hours · by line · per scenario" },
];

/* ---------- The person and their notifications ---------- */

/** A placeholder person */
export const user = { name: "Priya Sharma", email: "priya.sharma@roizor.com" };

/** Sample notices for the bell */
export const notices: Notice[] = [
  {
    id: "eco",
    badge: "ECO",
    title: "EV-03: supplier discontinues P-0421",
    text: "2 lines at 2 plants use it. A substitute shortlist is waiting for the engineer's approval.",
    pattern: "grid",
  },
  {
    id: "move",
    badge: "Move",
    title: "Switch point moved on L07",
    text: "Batch 34 → 36 after higher use on 17 Dec; within the 3-batch daily limit, and it can be rolled back.",
    pattern: "orbit",
  },
  {
    id: "run",
    badge: "Eval",
    title: "Last eval passed every line",
    text: "9 of 10 substitutes right, scrap 18% of the fixed rule's, zero stoppage in 96% of scenario × line pairs.",
    pattern: "rays",
  },
];
