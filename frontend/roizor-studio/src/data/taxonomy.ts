/*
 * What a use case is made of, from the Studio's concept doc: its kind (what it's allowed to do), the business area
 * that owns the outcome, and the subject areas (data domains) it draws on. Each subject area unlocks its own
 * blocks; the core blocks are always there. Templates are sample flows that fill the canvas.
 *
 * Seed data for a manufacturing workspace, built around Gradient statement 4: switch to a substitute part without
 * scrap or stoppage. Engineering change, Production planning, Procurement, Quality and Sales & service have their
 * subject areas, and their blocks are the team's blocks (blocks/<name> in the repo); the other business areas follow
 * the same shape once their content lands.
 */
import {
  BotIcon,
  BoxesIcon,
  CalendarClockIcon,
  ChartColumnIcon,
  FactoryIcon,
  FileCogIcon,
  GaugeIcon,
  LandmarkIcon,
  LightbulbIcon,
  NetworkIcon,
  ReplaceIcon,
  RulerIcon,
  ShieldAlertIcon,
  TruckIcon,
  UsersIcon,
  WalletIcon,
  WrenchIcon,
  type IconData,
} from "@/lib/icons";
import type { FieldDef } from "./studio-mock";

/* ---------- Kinds ---------- */

export type KindId = "analytics" | "decision" | "process-automation" | "process-optimization";

/** needed: must be filled before the use case validates · proposed: the system suggested it, accept or edit ·
 *  default: a sensible preset */
export type FieldState = "needed" | "proposed" | "default";

export type IntakeValue = string | string[];

export type IntakeField = {
  key: string;
  label: string;
  type: "text" | "textarea" | "select" | "tags";
  state: FieldState;
  options?: string[];
  placeholder?: string;
  hint?: string;
  /** Values offered one click away, for a tags field */
  suggestions?: string[];
  /** The line above those suggestions */
  suggestLabel?: string;
  /** The proposed or default value, for a business area */
  value?: (area: BusinessArea | null) => IntakeValue;
};

export type Kind = {
  id: KindId;
  title: string;
  oneLiner: string;
  sideEffect: string;
  switchOn: string;
  icon: IconData;
  /** The canvas's columns, left to right, after the trigger */
  stages: string[];
  /** Its side effect changes a target system: the flow gets an approval step and a write step */
  changesSystem: boolean;
  fields: IntakeField[];
};

const goal = (placeholder: string): IntakeField => ({ key: "goal", label: "Goal", type: "textarea", state: "needed", placeholder });
const guardrails = (value: string[]): IntakeField => ({
  key: "guardrails",
  label: "Guardrails",
  type: "tags",
  state: "proposed",
  hint: "Limits every run stays inside. Press Enter after each one.",
  value: () => value,
});
const changeLimit: IntakeField = { key: "changeLimit", label: "Change limit per run", type: "text", state: "needed", placeholder: "e.g. at most 50 records per run" };
const rollback: IntakeField = { key: "rollback", label: "Rollback plan", type: "textarea", state: "needed", placeholder: "How a run's changes are undone, and who does it" };

export const kinds: Kind[] = [
  {
    id: "analytics",
    title: "Analytics Automation",
    oneLiner: "Analyse, monitor and explain – changes nothing",
    sideEffect: "A report or a notification",
    switchOn: "The author",
    icon: ChartColumnIcon,
    stages: ["Intake", "Understand", "Check", "Report"],
    changesSystem: false,
    fields: [
      goal("e.g. Every morning, report scrap risk and stoppage risk per plant to the planners"),
      { key: "kpis", label: "KPIs", type: "tags", state: "needed", placeholder: "Add a KPI" },
      { key: "breakdowns", label: "Analyse by", type: "tags", state: "proposed", suggestions: ["plant", "line", "event", "part family", "scenario", "week"], suggestLabel: "Also split by", value: (a) => a?.breakdowns ?? ["plant", "week"] },
      { key: "compare", label: "Compare with", type: "select", state: "default", options: ["No comparison", "Period before", "Same period last year"], value: () => "Period before" },
      { key: "recipients", label: "Recipients", type: "tags", state: "needed", placeholder: "name@company.com or a team" },
      { key: "channel", label: "Channel", type: "select", state: "default", options: ["Email", "Microsoft Teams", "Dashboard only"], value: () => "Email" },
      { key: "frequency", label: "Frequency", type: "select", state: "default", options: ["Every Monday, 07:00", "Every weekday, 07:00", "First of the month, 07:00", "On demand"], value: () => "Every Monday, 07:00" },
      { key: "condition", label: "Alert condition", type: "text", state: "proposed", hint: "Optional: also send an alert as soon as this happens, between the scheduled runs.", value: () => "Change of more than 10% against the comparison" },
    ],
  },
  {
    id: "decision",
    title: "Decision Intelligence",
    oneLiner: "Recommends; your team decides",
    sideEffect: "A change to a target system, after approval",
    switchOn: "Someone other than the author",
    icon: LightbulbIcon,
    stages: ["Sense", "Decide", "Approve", "Act"],
    changesSystem: true,
    fields: [
      goal("e.g. Every week, recommend installed-base customers for a retrofit offer"),
      { key: "decision", label: "The decision", type: "text", state: "needed", placeholder: "per customer × installed product: offer retrofit · wait", hint: "The unit it decides for, and the choices." },
      { key: "cadence", label: "Cadence", type: "select", state: "default", options: ["Every Monday, 07:00", "Every weekday, 07:00", "First of the month, 07:00"], value: () => "Every Monday, 07:00" },
      guardrails(["Only approved suppliers", "Never quote below cost", "Max 8 agent steps"]),
      { key: "approver", label: "Approver", type: "text", state: "needed", placeholder: "Name or role", hint: "Someone other than the author." },
      { key: "noResponse", label: "If no response", type: "select", state: "default", options: ["Remind after 24 h, then skip this run", "Escalate to the business area lead", "Hold until answered"], value: () => "Remind after 24 h, then skip this run" },
      { key: "target", label: "Target system", type: "select", state: "proposed", options: ["Outbox · dry run first", "ERP · dry run first", "MES · dry run first"], value: () => "Outbox · dry run first" },
    ],
  },
  {
    id: "process-automation",
    title: "Process Automation",
    oneLiner: "Executes a defined action within limits",
    sideEffect: "A change, unattended",
    switchOn: "Admin",
    icon: BotIcon,
    stages: ["Sense", "Check", "Approve", "Act"],
    changesSystem: true,
    fields: [
      goal("e.g. Raise a purchase order when usable stock drops below safety stock"),
      { key: "action", label: "The action", type: "text", state: "needed", placeholder: "Which parameter or record it changes" },
      changeLimit,
      guardrails(["Only approved suppliers", "Stop on stale stock data"]),
      rollback,
    ],
  },
  {
    id: "process-optimization",
    title: "Process Optimization",
    oneLiner: "Tunes a process towards a KPI target",
    sideEffect: "A change, unattended, within limits",
    switchOn: "Admin",
    icon: GaugeIcon,
    stages: ["Sense", "Choose", "Approve", "Tune & act"],
    changesSystem: true,
    fields: [
      goal("e.g. When a supplier discontinues a part, switch every affected line to a substitute without scrap or stoppage"),
      { key: "objective", label: "Objective", type: "text", state: "proposed", hint: "The KPI target the switch point is tuned towards.", value: () => "Zero stoppage, then the least scrap at each plant" },
      { key: "scope", label: "Scope of records", type: "text", state: "proposed", value: () => "Every affected line × scheduled batch, all plants, 90-day schedule" },
      { key: "approver", label: "Approver", type: "text", state: "needed", placeholder: "Name or role", hint: "Approves the substitute once; after that the switch point is tuned with no one watching, within the limits." },
      { key: "changeLimit", label: "Change limit per run", type: "text", state: "proposed", hint: "Sum of |to − from| over a day's moves, per event, line and scenario.", value: () => "Switch point moves at most 3 batches per day" },
      guardrails(["Never before the first batch on or after expected arrival", "A move uses only data dated before its day", "Never a part that fails a hard spec"]),
      { key: "rollback", label: "Rollback plan", type: "textarea", state: "proposed", value: () => "Every move is recorded (date, from batch, to batch); any move can be rolled back to the one before it." },
    ],
  },
];

export const kindOf = (id: KindId | null | undefined) => kinds.find((k) => k.id === id) ?? kinds[0];

/* ---------- Business areas and subject areas ---------- */

/** read · aggregate · compare · check · ai · approval · deliver */
export type SubjectBlockType = "read" | "aggregate" | "compare" | "check" | "ai" | "approval" | "deliver";

/** `fields` overrides the settings its type would get, for a block whose job needs its own */
export type SubjectBlock = { id: string; name: string; type: SubjectBlockType; description: string; fields?: FieldDef[] };

export type SubjectArea = {
  id: string;
  name: string;
  icon: IconData;
  goldTables: string[];
  kpis: string[];
  blocks: SubjectBlock[];
};

export type BusinessArea = {
  id: string;
  name: string;
  icon: IconData;
  approverRole: string;
  /** Breakdowns proposed for the intake */
  breakdowns?: string[];
  subjectAreas: SubjectArea[];
};

const sb = (id: string, name: string, type: SubjectBlockType, description: string, fields?: FieldDef[]): SubjectBlock => ({ id, name, type, description, fields });

export const industry = "Manufacturing";

export const businessAreas: BusinessArea[] = [
  {
    id: "engineering-change",
    name: "Engineering change",
    icon: FileCogIcon,
    approverRole: "Engineering change coordinator",
    breakdowns: ["event", "part family", "plant"],
    subjectAreas: [
      {
        id: "bom-where-used",
        name: "BOM & where-used",
        icon: NetworkIcon,
        goldTables: ["bom", "products", "lines", "plants", "discontinuations"],
        kpis: ["Affected lines", "Affected batches", "BOM depth"],
        blocks: [
          // Ready: in usecase/usecase.yaml. Its fields mirror its manifest.yaml settings (the Studio API refreshes them)
          sb("load_data", "load_data", "read", "Raw CSVs into typed, checked clean tables", [
            { key: "on_issue", label: "on_issue", type: "select", options: ["drop_row", "fail"], hint: "drop_row keeps loading without the bad rows; fail stops at the first bad row." },
            { key: "max_issues_listed", label: "max_issues_listed", type: "number", min: 0, max: 1000, step: 1, hint: "How many problem rows to return and record." },
          ]),
          sb("explode_bom", "explode_bom", "aggregate", "Use per unit over every BOM path", [
            { key: "max_depth", label: "max_depth", type: "number", min: 1, max: 12, step: 1, hint: "Most BOM levels below a product; the statement's BOMs are 3 to 4 deep." },
          ]),
          sb("build_plant_graph", "build_plant_graph", "aggregate", "Product → assembly → part, product → line → plant", [
            { key: "include_unused_parts", label: "include_unused_parts", type: "select", options: ["true", "false"], hint: "Also add catalogue parts no product uses (possible substitutes)." },
          ]),
          sb("trace_where_used", "trace_where_used", "compare", "Every product, line and batch that uses the part", [
            { key: "max_lines_per_plant", label: "max_lines_per_plant", type: "number", min: 1, max: 10, step: 1, hint: "Most affected lines an event may have in one plant; more is reported as a problem." },
          ]),
        ],
      },
      {
        id: "parts-specs",
        name: "Parts catalogue & specs",
        icon: RulerIcon,
        goldTables: ["parts_catalogue", "discontinuations"],
        kpis: ["Substitute accuracy %", "Hard-spec violations", "Free-form specs read"],
        blocks: [
          sb("screen_untrusted_text", "screen_untrusted_text", "check", "Guards supplier spec text before any AI reads it", [
            { key: "enabled", label: "enabled", type: "select", options: ["true", "false"], hint: "false copies every text unchanged: the 'without guard' run for the prompt-injection measurement." },
            { key: "max_quote_chars", label: "max_quote_chars", type: "number", min: 10, max: 400, step: 10, hint: "Longest quote of screened text kept in a reason." },
          ]),
          sb("read_spec_text", "read_spec_text", "ai", "Spec text into dimensions, rating, material, certs", [
            { key: "method", label: "method", type: "select", options: ["rules", "rules+model"], hint: "S1–S4 layouts are read by rules; free-form text goes to the model from .env (usecase.yaml: rules+model). With no model in .env, it is left unread." },
            { key: "max_model_parts", label: "max_model_parts", type: "number", min: 0, max: 500, step: 1, hint: "Most free-form parts sent to the model per run." },
          ]),
          sb("match_hard_specs", "match_hard_specs", "check", "Family, dimensions ± tol, rating, material", [
            { key: "rounding_dp", label: "rounding_dp", type: "number", min: 0, max: 10, step: 1, hint: "Decimal places for both ratings after converting to the original's unit." },
          ]),
          sb("choose_substitute", "choose_substitute", "ai", "One substitute per event with evidence, or a person decides", [
            { key: "use_agent", label: "use_agent", type: "select", options: ["false", "true"], hint: "Run the agent with the model from .env (usecase.yaml: true). The code re-checks and re-ranks what it says; with no model in .env, the code decides." },
            { key: "agent_scope", label: "agent_scope", type: "select", options: ["unclear", "all"], hint: "unclear: only events where an unsure part is cheaper than the top choice; all: every event." },
            { key: "max_steps", label: "max_steps", type: "number", min: 1, max: 30, step: 1, hint: "Agent steps per event; then it stops and a person checks." },
            { key: "budget_usd_per_event", label: "budget_usd_per_event", type: "number", unit: "$", min: 0, max: 5, step: 0.01, hint: "Model spend allowed per event." },
            { key: "max_agent_events", label: "max_agent_events", type: "number", min: 0, max: 50, step: 1, hint: "Most events sent to the agent per run." },
          ]),
          sb("substitute_approval", "Engineer approves substitute", "approval", "Once per event; then tuned within limits"),
        ],
      },
    ],
  },
  {
    id: "production-planning",
    name: "Production planning",
    icon: FactoryIcon,
    approverRole: "Production planner",
    breakdowns: ["plant", "line", "scenario"],
    subjectAreas: [
      {
        id: "switchover",
        name: "Switchover & schedule",
        icon: CalendarClockIcon,
        goldTables: ["schedule", "stock", "scenarios", "scenario_delays"],
        kpis: ["Scrap value", "Stoppage hours", "Zero-stoppage pairs %", "Moves within limits %"],
        blocks: [
          sb("plan_switchover", "plan_switchover", "aggregate", "Switch batch per line on scenario 0", [
            { key: "margin_batches", label: "margin_batches", type: "number", min: 0, max: 20, step: 1, hint: "Switch this many batches before the last covered batch (never before arrival): a buffer against higher use." },
            { key: "horizon_days", label: "horizon_days", type: "number", unit: "days", min: 1, max: 365, step: 1, hint: "Simulated days from as_of_date." },
          ]),
          sb("replan_switchover", "replan_switchover", "compare", "Moves the switch point as use, defects and delays come in", [
            { key: "forecast_days", label: "forecast_days", type: "number", unit: "days", min: 0, max: 30, step: 1, hint: "Forecast use from the line's last N known days; 0 = normal use." },
            { key: "forecast_stat", label: "forecast_stat", type: "select", options: ["max", "mean"], hint: "max plans for the worst recent day: more scrap, less stoppage." },
            { key: "deadband_batches", label: "deadband_batches", type: "number", min: 0, max: 10, step: 1, hint: "Don't move when the best batch is within this many batches of the current point." },
            { key: "max_move_per_day", label: "max_move_per_day", type: "number", min: 1, max: 3, step: 1, hint: "Statement limit: 3 batches a day." },
            { key: "keep_off_floor", label: "keep_off_floor", type: "select", options: ["false", "true"], hint: "On a tie at the arrival batch, take the latest equally good batch instead." },
          ]),
          sb("check_switch_limits", "check_switch_limits", "check", "≤ 3 batches a day, never before arrival", [
            { key: "max_move_per_day", label: "max_move_per_day", type: "number", min: 1, max: 3, step: 1, hint: "Most batches of movement per date, per event, line and scenario." },
            { key: "horizon_days", label: "horizon_days", type: "number", unit: "days", min: 1, max: 365, step: 1, hint: "Moves must be dated within this many days of as_of_date." },
          ]),
        ],
      },
      {
        id: "stock-supply",
        name: "Stock & supply",
        icon: BoxesIcon,
        goldTables: ["stock", "parts_catalogue", "discontinuations"],
        kpis: ["Usable stock days", "Quality hold units", "Substitute lead time days"],
        blocks: [
          sb("usable_stock", "Usable stock", "aggregate", "on_hand − quality_hold, plus on_order by last delivery"),
          sb("recommend_leftover_stock_reuse", "recommend_leftover_stock_reuse", "compare", "Moves a switched plant's old-part surplus to another plant's short batch", []),
          sb("arrival_guard", "Expected-arrival guard", "check", "No switch before the substitute can arrive", [
            { key: "limit", label: "Arrival buffer", type: "number", unit: "days", min: 0, max: 14, step: 1 },
          ]),
        ],
      },
    ],
  },
  {
    id: "procurement",
    name: "Procurement",
    icon: TruckIcon,
    approverRole: "Buyer",
    breakdowns: ["supplier", "part family"],
    subjectAreas: [
      {
        id: "orders-notices",
        name: "Orders & change notices",
        icon: ReplaceIcon,
        goldTables: ["parts_catalogue", "discontinuations", "lines"],
        kpis: ["Substitute unit cost", "Purchase orders drafted", "Change notices drafted"],
        blocks: [
          sb("prepare_drafts", "prepare_drafts", "check", "Drafts only events with a substitute and status ok", []),
          sb("draft_change_notice", "draft_change_notice", "deliver", "One per affected line, to the outbox", [
            { key: "max_move_per_day", label: "max_move_per_day", type: "number", min: 1, max: 3, step: 1, hint: "Written into the notice; keep it the same as replan_switchover's." },
          ]),
          sb("draft_purchase_order", "draft_purchase_order", "deliver", "One per event: plant demand plus safety stock", []),
          sb("draft_rfq", "Draft RFQs (extension)", "deliver", "Requests for quotes to approved suppliers"),
        ],
      },
    ],
  },
  {
    id: "quality",
    name: "Quality",
    icon: ShieldAlertIcon,
    approverRole: "Quality engineer",
    breakdowns: ["plant", "part family"],
    subjectAreas: [
      {
        id: "certifications",
        name: "Certifications & holds",
        icon: ShieldAlertIcon,
        goldTables: ["products", "parts_catalogue", "stock"],
        kpis: ["Re-certifications needed", "Quality hold units", "Defect rate %"],
        blocks: [
          sb("recert_check", "Re-certification check", "check", "Certs every product on the BOM needs", [
            { key: "limit", label: "Re-certification days", type: "number", unit: "days", min: 0, max: 90, step: 1 },
          ]),
          sb("hold_aggregate", "Quality-hold aggregate", "aggregate", "Held units by part and plant"),
        ],
      },
    ],
  },
  {
    id: "sales-service",
    name: "Sales & service",
    icon: UsersIcon,
    approverRole: "Account manager",
    breakdowns: ["customer", "product"],
    subjectAreas: [
      {
        id: "quotes-retrofit",
        name: "Quotes & retrofit",
        icon: WrenchIcon,
        goldTables: ["custom_quotes", "installed_base"],
        kpis: ["Open custom quotes", "Retrofit candidates", "Quote margin %"],
        blocks: [
          sb("reprice_quotes", "Reprice custom quotes", "compare", "Open quotes at the substitute's cost"),
          sb("find_retrofit", "Find retrofit customers", "ai", "Installed base that could take the new part"),
        ],
      },
    ],
  },
  { id: "maintenance", name: "Maintenance", icon: WrenchIcon, approverRole: "Maintenance lead", subjectAreas: [] },
  {
    id: "finance",
    name: "Finance",
    icon: LandmarkIcon,
    approverRole: "Plant controller",
    breakdowns: ["plant", "event"],
    subjectAreas: [
      {
        id: "cost-of-change",
        name: "Cost of change",
        icon: WalletIcon,
        goldTables: ["parts_catalogue", "stock"],
        kpis: ["Scrap value", "Cost delta per unit"],
        blocks: [sb("change_cost", "Cost of change", "aggregate", "Scrap avoided and the substitute's cost delta")],
      },
    ],
  },
];

export const areaOf = (id: string | null | undefined) => businessAreas.find((a) => a.id === id) ?? null;
export const allSubjectAreas = businessAreas.flatMap((a) => a.subjectAreas);

/** Block types for every subject area's blocks, keyed by the block's id */
export const subjectBlockKinds: Record<SubjectBlockType, "automated" | "check" | "ai" | "approval"> = {
  read: "automated",
  aggregate: "automated",
  compare: "automated",
  check: "check",
  ai: "ai",
  approval: "approval",
  deliver: "automated",
};

/** Always on offer, whatever the subject areas: sources, the core blocks, and where results go */
export const coreGroups = [
  { id: "sources", title: "Sources", types: ["browse", "upload", "connect"] },
  { id: "core", title: "Core blocks", types: ["compare", "aggregate", "join", "threshold", "approval", "explain"] },
  { id: "output", title: "Output", types: ["deliver", "flag", "dashboard"] },
];

/* ---------- Templates ---------- */

export type TemplateStep = { id: string; type: string; column: number; y: number; config?: Record<string, string | string[] | number>; title?: string; description?: string };

export type Template = {
  id: string;
  title: string;
  description: string;
  kind: KindId;
  area: string;
  subjectAreas: string[];
  steps: TemplateStep[];
  /** [from, to] or [from, to, "fail"] */
  edges: [string, string, ("fail" | undefined)?][];
};

const chain = (...ids: string[]) => ids.slice(1).map((id, i): [string, string] => [ids[i], id]);

/** Statement 4's six stages as one flow: Sense (stages 1–2), Choose (3), Approve, then Tune & act (4–6) */
export const ecoTemplate: Template = {
  id: "eco-switchover",
  title: "Discontinued part: substitute & switchover",
  description: "Finds every line a discontinued part hits, chooses a substitute an engineer approves, then tunes the switch batch day by day so nothing is scrapped and no line stops.",
  kind: "process-optimization",
  area: "engineering-change",
  subjectAreas: ["parts-specs"],
  steps: [
    { id: "trigger", type: "trigger", column: 0, y: 40, config: { when: "On each discontinuation notice" } },
    { id: "load", type: "load_data", column: 1, y: 40, config: { on_issue: "drop_row", max_issues_listed: 50 }, description: "Stage 1 · BOM, stock per plant and the schedule into clean and KPI tables." },
    { id: "explode", type: "explode_bom", column: 1, y: 260, config: { max_depth: 6 } },
    { id: "graph", type: "build_plant_graph", column: 1, y: 480, config: { include_unused_parts: "true" } },
    { id: "trace", type: "trace_where_used", column: 1, y: 700, config: { max_lines_per_plant: 1 }, description: "Stage 2 · Every product, line and scheduled batch that uses the part." },
    { id: "screen", type: "screen_untrusted_text", column: 2, y: 40, config: { enabled: "true", max_quote_chars: 80 }, description: "Stage 3 · Rules-only guard on supplier text, before any model reads it." },
    { id: "read", type: "read_spec_text", column: 2, y: 260, config: { method: "rules+model", max_model_parts: 0 } },
    { id: "match", type: "match_hard_specs", column: 2, y: 480, config: { rounding_dp: 6 }, description: "Stage 3 · Says which spec each rejected candidate fails." },
    { id: "agent", type: "choose_substitute", column: 2, y: 700, config: { use_agent: "true", agent_scope: "unclear", max_steps: 8, budget_usd_per_event: 0.1, max_agent_events: 10 }, description: "Stage 4 · Confirms one substitute per event with evidence; unclear ones go to a person." },
    { id: "approve", type: "substitute_approval", column: 3, y: 40, config: { approver: "Engineering change coordinator" } },
    { id: "rejected", type: "exception", column: 3, y: 280, title: "If the engineer rejects", description: "Back to Choose with the reason; the next qualifying part is offered." },
    { id: "plan", type: "plan_switchover", column: 4, y: 40, config: { margin_batches: 0, horizon_days: 90 }, description: "Stage 5 · The batch each affected line switches at, before day 1." },
    { id: "replan", type: "replan_switchover", column: 4, y: 260, config: { forecast_days: 7, forecast_stat: "max", deadband_batches: 0, max_move_per_day: 3, keep_off_floor: "false" }, description: "Stage 5 · Moves the switch point every morning as actual use, defects and delays come in." },
    { id: "limits", type: "check_switch_limits", column: 4, y: 480, config: { max_move_per_day: 3, horizon_days: 90 }, description: "Stage 6 · Re-checks every move chain; clamps and logs any break." },
    { id: "rollback", type: "exception", column: 4, y: 720, title: "If a move breaks a limit", description: "The move is clamped back within the limits, re-chained and recorded." },
    { id: "prepare", type: "prepare_drafts", column: 5, y: 40, config: {}, description: "Stage 6 · Events a person must decide get no drafts." },
    { id: "notice", type: "draft_change_notice", column: 5, y: 260, config: { max_move_per_day: 3 }, description: "Stage 6 · A change notice for each affected line." },
    { id: "po", type: "draft_purchase_order", column: 5, y: 480, config: {} },
    { id: "reuse", type: "recommend_leftover_stock_reuse", column: 5, y: 700, config: {}, description: "After the switch · Recommends moving usable old-part surplus to another plant's batch that would stop; needs transfer routes." },
    { id: "write", type: "outbox", column: 5, y: 920, config: { target: "Outbox", dryRun: "Dry run first" }, title: "Write to the outbox", description: "Dry run: drafts are planned, nothing is written." },
  ],
  edges: [
    ...chain("trigger", "load", "explode", "graph", "trace", "screen", "read", "match", "agent", "approve", "plan", "replan", "limits", "prepare", "notice", "po", "reuse", "write"),
    ["approve", "rejected", "fail"],
    ["limits", "rollback", "fail"],
  ],
};

export const templates: Template[] = [
  ecoTemplate,
  {
    id: "switch-watch",
    title: "Daily switchover watch",
    description: "Every morning, reports scrap and stoppage risk per plant for every open engineering change, and explains what moved.",
    kind: "analytics",
    area: "production-planning",
    subjectAreas: ["switchover"],
    steps: [
      { id: "trigger", type: "trigger", column: 0, y: 40, config: { when: "Every weekday, 07:00" } },
      { id: "read", type: "browse", column: 1, y: 40, config: { table: "schedule" }, title: "Reads the schedule" },
      { id: "stock", type: "usable_stock", column: 2, y: 40 },
      { id: "explain", type: "explain", column: 2, y: 260, config: { audience: "Production planners", length: 150 } },
      { id: "check", type: "check-narrative", column: 3, y: 40, config: { tolerance: 0.5 } },
      { id: "fallback", type: "exception", column: 3, y: 280 },
      { id: "dashboard", type: "dashboard", column: 4, y: 40, config: { name: "Switchover risk" } },
    ],
    edges: [...chain("trigger", "read", "stock", "explain", "check", "dashboard"), ["check", "fallback", "fail"]],
  },
  {
    id: "recert-plan",
    title: "Re-certification watch",
    description: "Flags substitutes that need re-certification and how many days it adds to their lead time.",
    kind: "analytics",
    area: "quality",
    subjectAreas: ["certifications"],
    steps: [
      { id: "trigger", type: "trigger", column: 0, y: 40, config: { when: "Every Monday, 07:00" } },
      { id: "read", type: "browse", column: 1, y: 40, config: { table: "products" }, title: "Reads products and certs" },
      { id: "recert", type: "recert_check", column: 2, y: 40, config: { limit: 30 } },
      { id: "explain", type: "explain", column: 2, y: 260, config: { audience: "Quality engineers", length: 120 } },
      { id: "flag", type: "flag", column: 4, y: 40, config: { channel: "Microsoft Teams" } },
    ],
    edges: chain("trigger", "read", "recert", "explain", "flag"),
  },
  {
    id: "retrofit-offer",
    title: "Retrofit offer to installed base",
    description: "Finds installed-base customers who could take the substitute and reprices open custom quotes, for an account manager to approve.",
    kind: "decision",
    area: "sales-service",
    subjectAreas: ["quotes-retrofit"],
    steps: [
      { id: "trigger", type: "trigger", column: 0, y: 40, config: { when: "Every Monday, 07:00" } },
      { id: "read", type: "browse", column: 1, y: 40, config: { table: "installed_base" }, title: "Reads the installed base" },
      { id: "reprice", type: "reprice_quotes", column: 2, y: 40, config: { baseline: "Plan" } },
      { id: "find", type: "find_retrofit", column: 2, y: 260, config: { audience: "Account managers" } },
      { id: "verify", type: "check-narrative", column: 2, y: 480, config: { tolerance: 0.5 }, title: "Checks every figure" },
      { id: "approve", type: "approval", column: 3, y: 40, config: { approver: "Account manager" } },
      { id: "rejected", type: "exception", column: 3, y: 280, title: "If rejected", description: "Goes back to Decide with the approver's reason." },
      { id: "write", type: "outbox", column: 4, y: 40, config: { target: "Outbox", dryRun: "Dry run first" } },
    ],
    edges: [...chain("trigger", "read", "reprice", "find", "verify", "approve", "write"), ["approve", "rejected", "fail"]],
  },
];
