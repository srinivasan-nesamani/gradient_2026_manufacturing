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
import { blockTypes, type FieldDef } from "@/data/studio-mock";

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
};

export type ApiStepStatus = "queued" | "running" | "ok" | "failed" | "denied" | "pending" | "skipped";
export type ApiJobStep = { step_id: string; block: string | null; status: ApiStepStatus; seconds: number | null; error?: string | null };

export type ApiJob = {
  job_id: string;
  run_id: string | null;
  status: "running" | "ok" | "stopped" | "failed";
  error: string | null;
  started_at: string;
  ms: number | null;
  data_dir: string;
  dry_run: boolean;
  steps: ApiJobStep[];
  log?: string[];
  outputs?: Record<string, Record<string, unknown>>;
};

export type ApiRecordSummary = {
  file: string;
  run_id: string;
  usecase: string;
  started_at: string;
  finished_at: string | null;
  status: "ok" | "stopped" | "failed";
  dry_run: boolean;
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
  startRun: (body: { data_dir?: string; overrides?: Record<string, Record<string, unknown>> }) => call<{ job_id: string }>("/runs", { method: "POST", body: JSON.stringify(body) }),
  run: (jobId: string) => call<ApiJob>(`/runs/${jobId}`),
  runs: () => call<{ jobs: ApiJob[]; records: ApiRecordSummary[] }>("/runs"),
};

/* ---------- The backend as the Studio sees it ---------- */

export type Backend = {
  state: "checking" | "up" | "down";
  error?: string;
  usecase?: ApiUseCase;
  /** The blocks usecase.yaml runs, in its order, by block name */
  blocks: Record<string, ApiBlock>;
  /** The last real run's outputs, by step id (from a test run) */
  lastJob?: ApiJob;
};

let backend: Backend = { state: "checking", blocks: {} };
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

/** A ready block: one usecase.yaml runs, so a test run runs it for real */
export const isReady = (type: string) => backend.state === "up" && type in backend.blocks;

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
      const choices = s.key === "on_issue" ? ["drop_row", "fail"] : null;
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

/** Asks the API once, at start-up. Never waits more than `timeoutMs`: the Studio opens either way */
export async function loadBackend(timeoutMs = 1500) {
  const timeout = new Promise<never>((_, reject) => setTimeout(() => reject(new Error("no answer")), timeoutMs));
  try {
    const [usecase, blocks] = await Promise.race([Promise.all([api.usecase(), api.blocks()]), timeout]);
    applyBlocks(blocks);
    set({ state: "up", usecase, blocks: Object.fromEntries(blocks.map((b) => [b.name, b])), error: undefined });
  } catch (e) {
    set({ state: "down", error: e instanceof Error ? e.message : String(e) });
  }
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
  const { job_id } = await api.startRun({ overrides });
  for (;;) {
    const job = await api.run(job_id);
    if (job.status !== "running") {
      setLastJob(job);
      return job;
    }
    await new Promise((r) => setTimeout(r, 300));
  }
}
