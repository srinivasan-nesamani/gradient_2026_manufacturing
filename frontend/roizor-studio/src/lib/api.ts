/*
 * The Studio API (demo/api in the repo): the blocks usecase.yaml runs, their manifests, and real dry runs.
 *
 * In development Vite forwards /api to http://127.0.0.1:8000 (vite.config.ts), so start the API with
 * `make studio-api`. When it isn't running, the Studio works as before on its sample data and says so.
 *
 * Only the blocks listed in usecase/usecase.yaml are "ready": they take their settings and descriptions from their
 * manifest.yaml, and a test run runs them for real. Every other block on the canvas stays a design-only step until
 * the team adds it to usecase.yaml.
 */
import { useSyncExternalStore } from "react";
import { blockTypes, type ConfigValue, type FieldDef } from "@/data/studio-mock";
import { initialGraph } from "@/lib/flow";

/* ---------- What the API returns ---------- */

export type SettingKind = "number" | "text" | "bool" | "tags" | "fixed";
export type ApiSetting = { key: string; kind: SettingKind; default: unknown; value: unknown; description: string };
export type ApiPort = { name: string; type: string; description: string };

export type ApiBlock = {
  name: string;
  step_id: string;
  version: string;
  description: string;
  use_when: string[];
  not_for: string[];
  inputs: ApiPort[];
  outputs: ApiPort[];
  data_needed: string[];
  writes: string[];
  needs_approval: boolean;
  use_case_types: string[];
  settings: ApiSetting[];
  has_tests: boolean;
};

export type ApiUseCase = {
  name: string;
  statement: number;
  description: string;
  data_dir: string;
  data_ready: boolean;
  steps: { id: string; type: "block" | "approval"; block: string | null; settings: Record<string, unknown>; inputs: Record<string, unknown>; message: string }[];
  results: Record<string, string>;
  /** The model a run uses, from .env (provider:model and budget; never a key) */
  model?: ApiModel;
};

export type ApiModel = { configured: boolean; label?: string; budget_usd?: number; error: string | null };

export type ApiStepStatus = "queued" | "running" | "waiting" | "ok" | "failed" | "denied" | "pending" | "skipped";

/** An approval a normal run is waiting at (usecase.yaml's approval step, or a block that writes) */
export type ApiApproval = { id: string; question: string; step_id: string | null; block: string | null; asked_at: string; context?: string[] };
export type ApiApprovalAnswered = ApiApproval & { approved: boolean; by: string; note: string; answered_at: string };
export type ApiJobStep = { step_id: string; block: string | null; status: ApiStepStatus; seconds: number | null; error?: string | null };

/** What one block did in a run (contract/record.py BlockRecord): its reads and writes, model calls, decisions and notes */
export type ApiStoreEvent = { kind: string; target: string; rows?: number | null; detail: string };
export type ApiBlockRecord = {
  block?: string;
  dry_run?: boolean;
  reads?: ApiStoreEvent[];
  writes?: ApiStoreEvent[];
  model_calls?: { purpose?: string; input_tokens: number; output_tokens: number; cost_usd: number }[];
  cost_usd?: number;
  decisions?: { subject: string; decision: string; reason: string }[];
  notes?: string[];
};
/** One step of a run record (contract/record.py StepRecord) */
export type ApiStepRecord = {
  step_id: string;
  kind?: "block" | "approval";
  block: string | null;
  settings?: Record<string, unknown>;
  status: string;
  seconds?: number;
  record?: ApiBlockRecord | null;
  approval?: { question: string; approved: boolean | null; how: string } | null;
  error?: string | null;
};

export type ApiJob = {
  job_id: string;
  run_id: string | null;
  /** waiting: a normal run stopped at an approval until someone answers */
  status: "running" | "waiting" | "ok" | "stopped" | "failed";
  error: string | null;
  started_at: string;
  pending_approval?: ApiApproval | null;
  approvals?: ApiApprovalAnswered[];
  ms: number | null;
  data_dir: string;
  dry_run: boolean;
  steps: ApiJobStep[];
  log?: string[];
  outputs?: Record<string, Record<string, unknown>>;
  /** The run record (steps with their decisions and planned writes) */
  record?: { model?: string; total_model_calls?: number; total_cost_usd?: number; steps?: ApiStepRecord[] } | null;
  /** One row per event x line: the plan and what re-planning did across the scenarios */
  digest?: { lines: SwitchLine[] } | null;
};

export type SwitchLine = {
  event_id: string;
  plant_id: string;
  line_id: string;
  switch_batch_no: number | null;
  earliest_batch_no: number;
  runout_batch_no: number | null;
  runout_date: string | null;
  expected_scrap_units: number;
  expected_scrap_usd: string;
  expected_stopped_batches: number;
  expected_stopped_hours: number;
  days_of_cover: string;
  safe_window_batches: number;
  reason: string;
  scenarios: number;
  zero_stoppage: number;
  stopped_batches: number;
  stopped_hours: number;
  moves: number;
  moved_scenarios: number;
  final_min: number | null;
  final_max: number | null;
};

export type SwitchMove = { date: string; from_batch: number | null; to_batch: number };
export type LineDetail = {
  event_id: string;
  line_id: string;
  plan: SwitchLine | null;
  finals: { scenario_id: number; planned_batch_no: number; switch_batch_no: number | null; moves: number; moved_batches: number; stopped_batches: number; stopped_hours: number }[];
  switches: { scenario_id: number; switch_batch_no: number | null; moves: SwitchMove[] }[];
  checks: { scenario_id: number; date: string; check: string; before: string; after: string; action: string }[];
};

/** recommend_leftover_stock_reuse: one accepted cross-plant allocation of the old part's usable surplus */
export type LeftoverReuse = {
  event_id: string;
  old_part_id: string;
  source_plant_id: string;
  source_line_id: string;
  destination_plant_id: string;
  destination_line_id: string;
  destination_batch_no: number;
  release_date: string;
  arrival_date: string;
  recommended_units: number;
  remaining_surplus_units: number;
  reused_stock_value: string;
  evidence: { source: string; id: string; quote: string | null }[];
};

export type ChosenEvent = {
  event_id: string;
  substitute: string | null;
  needs_recert: boolean;
  rejected: { part_id: string; failed_spec: string }[];
  evidence: { source: string; id: string; quote: string | null }[];
  decided_by: string;
  status: string;
  reasons: string[];
  /** What choose_substitute's agent did for this event; null when it didn't run */
  agent?: { checked_parts: string[]; verdict: "confirm" | "question" | null; proposals_used: string[]; stop: string; steps: number; tool_calls: string[]; cost_usd: number } | null;
};

export type ApiRecordSummary = {
  file: string;
  run_id: string;
  usecase: string;
  started_at: string;
  finished_at: string | null;
  status: "ok" | "stopped" | "failed";
  dry_run: boolean;
  /** make eval and the Studio's dry runs: never waited for input */
  unattended?: boolean;
  model: string;
  steps: { step_id: string; block: string | null; status: string; seconds: number }[];
  total_cost_usd: number;
  total_model_calls: number;
};

/** One event from trace_where_used's `events` output */
export type WhereUsedEvent = {
  event_id: string;
  part_id: string;
  from_date: string;
  products: { product_id: string; depth: number; affected: boolean }[];
  lines: { line_id: string; plant_id: string; first_batch_no: number; batches: number }[];
  required_certifications: string[];
  batches: number;
  problems: string[];
};

/* ---------- Calls ---------- */

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const r = await fetch(`/api${path}`, { headers: { "content-type": "application/json" }, ...init });
  if (!r.ok) {
    let detail = `${r.status} ${r.statusText}`;
    try {
      const body = (await r.json()) as { detail?: string };
      if (body.detail) detail = body.detail;
    } catch {
      /* not JSON */
    }
    throw new Error(detail);
  }
  return (await r.json()) as T;
}

export const api = {
  health: () => call<{ ok: boolean; usecase: string; statement: number; ready_blocks: string[] }>("/health"),
  usecase: () => call<ApiUseCase>("/usecase"),
  blocks: () => call<ApiBlock[]>("/blocks"),
  startRun: (body: { data_dir?: string; overrides?: Record<string, Record<string, unknown>>; dry_run?: boolean }) => call<{ job_id: string }>("/runs", { method: "POST", body: JSON.stringify(body) }),
  /** Answer the approval a normal run is waiting at: approved, it goes on; denied, it stops there */
  answerApproval: (jobId: string, approvalId: string, body: { approved: boolean; by?: string; note?: string }) =>
    call<{ ok: boolean }>(`/runs/${jobId}/approvals/${approvalId}`, { method: "POST", body: JSON.stringify(body) }),
  run: (jobId: string) => call<ApiJob>(`/runs/${jobId}`),
  runs: () => call<{ jobs: ApiJob[]; records: ApiRecordSummary[] }>("/runs"),
  /** The run going now (running, or a normal run waiting at an approval), or null */
  activeRun: () => call<{ job: ApiJob | null }>("/runs/active"),
  dataModel: () => call<ApiDataModel>("/data-model"),
  line: (jobId: string, eventId: string, lineId: string) => call<LineDetail>(`/runs/${jobId}/lines/${eventId}/${lineId}`),
  /** The newest run on the API, in full (shown again after a reload), or null */
  latestRun: () => call<{ job: ApiJob | null }>("/runs/latest"),
  /** results.json of a run, as make eval writes it, unclipped */
  results: (jobId: string) => call<Record<string, unknown>>(`/runs/${jobId}/results`),
  /** research/scorecard.json from the last make eval, and whether the Studio's own eval is running */
  scorecard: () => call<{ scorecard: ApiScorecard | null; eval: ApiEvalState }>("/scorecard"),
  startEval: (body: { data_dir?: string } = {}) => call<{ running: boolean; data_dir: string }>("/eval", { method: "POST", body: JSON.stringify(body) }),
};

/** research/scorecard.json: what make eval measured against the answer key (research/eval.py) */
export type ApiEventScore = {
  event_id: string;
  ours: string | null;
  ours_recert: boolean | null;
  correct: string | null;
  correct_recert: boolean;
  right: boolean;
  unsafe: boolean;
  rejected_exact: boolean;
  tags: string[];
};
export type ApiScenarioScore = { scenario_id: number; scrap: number; hours: number; pairs: number; zero_pairs: number };
export type ApiMethod = {
  id: string;
  label: string;
  scrap: number;
  scrap_share: number | null;
  hours: number;
  zero_pairs: number;
  pairs: number;
  zero_share: number;
  /** Each scenario's figures, in scenario order (a scorecard from before this field has none) */
  scenarios?: ApiScenarioScore[];
};
export type ApiScorecard = {
  data_dir: string;
  generated_at: string;
  run_id: string | null;
  run_status: string;
  error: string | null;
  has_results: boolean;
  has_key: boolean;
  statement: number | null;
  seed: number | null;
  cost_usd: number | null;
  model_calls: number | null;
  runtime_s: number | null;
  substitutes: { right: number; total: number; unsafe: number; rejected_exact: number; passes: boolean; events: ApiEventScore[] } | null;
  switches: {
    scrap: number;
    fixed_scrap: number;
    scrap_share: number | null;
    scrap_ok: boolean;
    hours: number;
    zero_pairs: number;
    pairs: number;
    zero_share: number;
    moves: number;
    broken: number;
    broken_examples: string[];
    passes: boolean;
  } | null;
  research: ApiMethod[];
};
export type ApiEvalState = { running: boolean; data_dir: string | null; started_at: string | null; error: string | null; tail: string[] };

/** The data dir's tables as GET /api/data-model reads them: columns with DuckDB's types, row counts, meta.json */
export type ApiTable = { name: string; file: string; rows: number; columns: { name: string; type: string }[] };
export type ApiDataModel = { data_dir: string; tables: ApiTable[]; meta: Record<string, unknown> | null };

/* ---------- The backend as the Studio sees it ---------- */

export type Backend = {
  state: "checking" | "up" | "down";
  error?: string;
  usecase?: ApiUseCase;
  /** The blocks usecase.yaml runs, in its order, by block name */
  blocks: Record<string, ApiBlock>;
  /** The last real run's outputs, by step id (from a test run) */
  lastJob?: ApiJob;
  /** What Run does: a dry run (nothing written, approvals recorded pending) or a normal run
   *  (stops at each approval until someone answers here; approved drafts go to outbox/) */
  runMode: RunMode;
  /** The run going now on the API, from any page or tab (a normal run may be waiting at an approval) */
  activeJob?: ApiJob | null;
};

export type RunMode = "dry" | "normal";
const RUN_MODE_KEY = "roizor.runMode";
const savedRunMode = (): RunMode => {
  try {
    return localStorage.getItem(RUN_MODE_KEY) === "normal" ? "normal" : "dry";
  } catch {
    return "dry";
  }
};

let backend: Backend = { state: "checking", blocks: {}, runMode: savedRunMode() };
const listeners = new Set<() => void>();
const set = (next: Partial<Backend>) => {
  backend = { ...backend, ...next };
  listeners.forEach((l) => l());
};

export const useBackend = () =>
  useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => backend,
  );

export const backendNow = () => backend;
export const setLastJob = (job: ApiJob) => set({ lastJob: job });
export const setRunMode = (runMode: RunMode) => {
  try {
    localStorage.setItem(RUN_MODE_KEY, runMode);
  } catch {
    /* private mode: the choice lasts until reload */
  }
  set({ runMode });
};

/** A ready block: one usecase.yaml runs, so a test run runs it for real */
export const isReady = (type: string) => backend.state === "up" && type in backend.blocks;

/** Text settings whose manifest names a fixed set of values: a select on the canvas */
const textChoices: Record<string, string[]> = {
  on_issue: ["drop_row", "fail"],
  method: ["rules", "rules+model"],
  agent_scope: ["unclear", "all"],
  forecast_stat: ["max", "mean"],
  rounding_mode: ["ROUND_HALF_EVEN", "ROUND_HALF_UP"],
};

/** The canvas fields for a ready block's plain settings; tables and mappings stay in usecase.yaml */
function fieldsOf(b: ApiBlock): FieldDef[] {
  const out: FieldDef[] = [];
  for (const s of b.settings) {
    const hint = `${s.description ? `${s.description} ` : ""}Default: ${JSON.stringify(s.default)} (manifest.yaml).`.trim();
    if (s.kind === "number") out.push({ key: s.key, label: s.key, type: "number", hint, min: 0, step: Number.isInteger(s.default) ? 1 : 0.1 });
    else if (s.kind === "bool") out.push({ key: s.key, label: s.key, type: "select", options: ["true", "false"], hint });
    else if (s.kind === "tags") out.push({ key: s.key, label: s.key, type: "tags", hint });
    else if (s.kind === "text") {
      // A text setting whose description names its choices ("drop_row ... or fail") becomes a select
      const choices = textChoices[s.key] ?? null;
      out.push(choices ? { key: s.key, label: s.key, type: "select", options: choices, hint } : { key: s.key, label: s.key, type: "text", hint, placeholder: String(s.default ?? "") });
    }
  }
  return out;
}

/** Ready blocks take their settings from their manifest; their name stays the block's folder name */
function applyBlocks(blocks: ApiBlock[]) {
  for (const b of blocks) {
    const def = blockTypes[b.name];
    if (!def) continue; // a block the Studio has no card for yet: it still runs, and shows in the run's results
    def.fields = fieldsOf(b);
  }
}

/** A setting's usecase.yaml value as the canvas holds it: true/false are a select's text */
function canvasValue(s: ApiSetting): ConfigValue | undefined {
  if (s.kind === "fixed" || s.value == null) return undefined;
  if (s.kind === "bool") return s.value ? "true" : "false";
  return s.value as ConfigValue;
}

/** The canvas opens with usecase.yaml's settings, not the template's: so the Studio shows what the
 *  command line runs, and a test run sends only what someone changed on the canvas */
function syncTemplate(blocks: ApiBlock[]) {
  const byName = Object.fromEntries(blocks.map((b) => [b.name, b]));
  for (const node of initialGraph.nodes) {
    const b = byName[node.type];
    if (!b) continue;
    const config = (node.config = { ...node.config });
    for (const s of b.settings) {
      const v = canvasValue(s);
      if (v === undefined) delete config[s.key];
      else config[s.key] = v;
    }
  }
}

/** Checks which run is going on the API now. The Studio keeps doing this, so an approval a normal
 *  run waits at shows on every page, after a reload and in another tab too */
export async function refreshActiveJob(): Promise<ApiJob | null> {
  try {
    const { job } = await api.activeRun();
    const was = backend.activeJob;
    if (JSON.stringify(was ?? null) !== JSON.stringify(job)) set({ activeJob: job });
    return job;
  } catch {
    return backend.activeJob ?? null;
  }
}

/** After a reload: the API's newest finished run, so the pages show its real outputs again without a new run */
async function restoreLastJob() {
  if (backend.lastJob) return;
  try {
    const { job } = await api.latestRun();
    if (job && job.status !== "running" && job.status !== "waiting" && !backend.lastJob) set({ lastJob: job });
  } catch {
    /* an older API without /runs/latest: run again to see outputs */
  }
}

let watching: number | undefined;
function watchActiveJob() {
  void restoreLastJob();
  if (watching !== undefined) return;
  const tick = () => {
    void refreshActiveJob().finally(() => {
      // Quicker while a run is going, so an answer or the next approval shows soon
      watching = window.setTimeout(tick, backend.activeJob ? 1500 : 4000);
    });
  };
  tick();
}

/** Asks the API once, at start-up. Never waits more than `timeoutMs`: the Studio opens either way */
export async function loadBackend(timeoutMs = 1500) {
  const timeout = new Promise<never>((_, reject) => setTimeout(() => reject(new Error("no answer")), timeoutMs));
  try {
    const [usecase, blocks] = await Promise.race([Promise.all([api.usecase(), api.blocks()]), timeout]);
    applyBlocks(blocks);
    syncTemplate(blocks);
    set({ state: "up", usecase, blocks: Object.fromEntries(blocks.map((b) => [b.name, b])), error: undefined });
    watchActiveJob();
  } catch (e) {
    set({ state: "down", error: e instanceof Error ? e.message : String(e) });
    retryBackend();
  }
}

/** The API was slow or not started yet: keep asking in the background and switch to it once it answers
 *  (its first answer after a restart can take longer than the start-up wait) */
let retrying: number | undefined;
function retryBackend() {
  if (retrying !== undefined) return;
  retrying = window.setTimeout(async () => {
    retrying = undefined;
    try {
      const [usecase, blocks] = await Promise.all([api.usecase(), api.blocks()]);
      applyBlocks(blocks);
      syncTemplate(blocks);
      set({ state: "up", usecase, blocks: Object.fromEntries(blocks.map((b) => [b.name, b])), error: undefined });
      watchActiveJob();
    } catch {
      retryBackend();
    }
  }, 3000);
}

/** The settings a test run sends: each ready step's plain settings that differ from usecase.yaml's */
export function overridesFor(nodes: { type: string; off?: boolean; config: Record<string, unknown> }[]) {
  const out: Record<string, Record<string, unknown>> = {};
  for (const n of nodes) {
    const b = backend.blocks[n.type];
    if (!b || n.off) continue;
    for (const s of b.settings) {
      if (s.kind === "fixed" || !(s.key in n.config)) continue;
      let v = n.config[s.key];
      if (v == null || v === "") continue;
      if (s.kind === "bool") v = v === "true" || v === true;
      if (JSON.stringify(v) === JSON.stringify(s.value)) continue;
      (out[b.step_id] ??= {})[s.key] = v;
    }
  }
  return out;
}

/** Runs usecase.yaml once (a dry run) and waits for it: what the Switchover page's Run button does */
export async function runUsecase(overrides: Record<string, Record<string, unknown>> = {}): Promise<ApiJob> {
  // One run at a time: one already going (perhaps waiting at an approval) is followed, not refused
  const active = await refreshActiveJob();
  const { job_id } = active ? { job_id: active.job_id } : await api.startRun({ overrides });
  for (;;) {
    const job = await api.run(job_id);
    if (job.status !== "running" && job.status !== "waiting") {
      setLastJob(job);
      void refreshActiveJob();
      return job;
    }
    await new Promise((r) => setTimeout(r, 300));
  }
}

/** One event from match_hard_specs's `events` output */
export type MatchPass = { part_id: string; unit_cost: string; needs_recert: boolean; lead_time_incl_recert: number; rank: number };
export type EventMatch = {
  event_id: string;
  ranked_passes: MatchPass[];
  top_choice: MatchPass | null;
  rejected: { part_id: string; failed_spec: string }[];
  /** Candidates the rules couldn't read (free-form text with no model): for the agent */
  unsure: string[];
};

/** A long output list as the API sends it: how many, a sample, and value counts of its short text fields */
export type ListSummary<T = Record<string, unknown>> = { __summary__: true; count: number; sample: T[]; counts: Record<string, Record<string, number>> };
export const isSummary = (v: unknown): v is ListSummary => typeof v === "object" && v !== null && (v as { __summary__?: unknown }).__summary__ === true;

/** A list output's length and value counts, whether it came whole or summarised */
export function listStats(v: unknown): { count: number; counts: Record<string, Record<string, number>> } {
  if (isSummary(v)) return { count: v.count, counts: v.counts };
  if (!Array.isArray(v)) return { count: 0, counts: {} };
  const counts: Record<string, Record<string, number>> = {};
  for (const row of v as Record<string, unknown>[])
    for (const [k, x] of Object.entries(row ?? {}))
      if (typeof x === "string" || typeof x === "boolean" || x === null) ((counts[k] ??= {})[String(x)] = (counts[k]?.[String(x)] ?? 0) + 1);
  return { count: v.length, counts };
}
