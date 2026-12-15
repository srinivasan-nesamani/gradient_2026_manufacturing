/*
 * Test runs: walk the flow's steps in run order with sample data, one after another, timing each.
 *
 * With the Studio API up (src/lib/api.ts), a test run is real: it runs usecase/usecase.yaml as a dry run and shows each
 * ready block's actual status and time. Steps whose block isn't in usecase.yaml yet are skipped and say so.
 * Nothing real runs: each step takes a believable time for its kind (an AI step longest), and a step that's off,
 * still needs input, or is the failure path is skipped. Every run is kept, newest first, for the run panel.
 */
import { useEffect, useRef, useState } from "react";
import { api, backendNow, overridesFor, refreshActiveJob, setLastJob, type ApiApproval, type ApiApprovalAnswered, type ApiJob, type ApiStepRecord } from "@/lib/api";
import { defOf, needsOf, runOrder, type FlowNode, type Graph, type StepKind } from "@/lib/flow";

export type StepRunStatus = "queued" | "running" | "waiting" | "done" | "skipped" | "failed";

export type StepRun = {
  id: string;
  title: string;
  kind: StepKind;
  status: StepRunStatus;
  /** When it started, in ms from the start of the run */
  at?: number;
  /** How long it took, in ms */
  ms?: number;
  /** Why it was skipped */
  reason?: string;
  /** usecase.yaml's step id, when the Studio API ran it: its output and record are keyed by it */
  stepId?: string;
};

export type TestRun = {
  n: number;
  startedAt: number;
  /** stopped: a normal run that someone denied at an approval (it stops there; nothing after it runs) */
  status: "running" | "passed" | "skipped" | "failed" | "stopped";
  /** Set when the run ran usecase.yaml for real through the Studio API */
  backend?: {
    jobId: string;
    /** A dry run writes nothing and never asks; a normal run stops at each approval */
    dryRun: boolean;
    /** The approval a normal run is waiting at, until someone answers it */
    pending?: ApiApproval | null;
    approvals?: ApiApprovalAnswered[];
    runId: string | null;
    dataDir: string;
    error: string | null;
    /** From the run record once it ends: the model it used ("offline" without one), its calls and cost */
    model?: { label: string; calls: number; costUsd: number };
    /** Once the run ends: each step's output (long lists summarised by the API) and its run record, by step id */
    outputs?: Record<string, Record<string, unknown>>;
    records?: Record<string, ApiStepRecord>;
  };
  steps: StepRun[];
  /** Total time, once done */
  ms?: number;
};

/** A stable number from a step's id, so a step takes about the same time on every run */
const hash = (s: string) => [...s].reduce((h, c) => (h * 31 + c.charCodeAt(0)) >>> 0, 7);

function durationOf(n: FlowNode): number {
  const k = defOf(n).kind;
  const wobble = (hash(n.id) % 100) / 100;
  if (k === "trigger") return 11;
  if (k === "ai") return Math.round(1300 + wobble * 300);
  if (k === "check") return Math.round(180 + wobble * 160);
  if (k === "approval") return Math.round(520 + wobble * 200);
  return Math.round(90 + wobble * 330);
}

function skipReason(n: FlowNode, g: Graph): string | null {
  if (n.off) return "Switched off";
  if (defOf(n).kind === "exception") return "Only runs on failure";
  // A test run starts from the sample payload, so the trigger fires even before its schedule is set
  if (defOf(n).kind === "trigger") return null;
  const needs = needsOf(n, g);
  return needs.length ? needs[0].replace(/^Set: /, "Needs ").replace(/^Connect it to the flow$/, "Not connected") : null;
}

export const fmtMs = (ms: number) => (ms < 1000 ? `${ms}ms` : `${(ms / 1000).toFixed(2)}s`);

export function useTestRuns(graph: Graph) {
  const [runs, setRuns] = useState<TestRun[]>([]);
  const timer = useRef<number | undefined>(undefined);
  /** The flow the last run ran on: once it changes, the canvas stops showing that run's results */
  const [ranOn, setRanOn] = useState<Graph | null>(null);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const running = runs[0]?.status === "running";

  const update = (n: number, f: (r: TestRun) => TestRun) => setRuns((rs) => rs.map((r) => (r.n === n ? f(r) : r)));

  /** A real dry run of usecase.yaml through the Studio API, polled until it ends */
  const startReal = (g: Graph, order: FlowNode[], n: number) => {
    const fail = (error: string) =>
      update(n, (r) => ({ ...r, status: "failed", ms: 0, backend: { jobId: "", dryRun: backendNow().runMode === "dry", runId: null, dataDir: "", error }, steps: r.steps.map((x) => (x.status === "queued" ? { ...x, status: "skipped", reason: "The run didn't start" } : x)) }));
    /** Each canvas step's state from the job: ready blocks from the runner, the rest by the rules above */
    const apply = (job: ApiJob) => {
      const ready = backendNow().blocks;
      let clock = 0;
      const steps: StepRun[] = order.map((s) => {
        const base: Pick<StepRun, "id" | "title" | "kind" | "stepId"> = { id: s.id, title: s.title, kind: defOf(s).kind };
        if (defOf(s).kind === "trigger") return { ...base, status: "done", at: 0, ms: 0 };
        if (defOf(s).kind === "exception") return { ...base, status: "skipped", reason: "Only runs on failure" };
        // The approval step is usecase.yaml's own (no block); the outbox is the runner's: both follow their step
        const kind = defOf(s).kind;
        const js =
          kind === "approval"
            ? job.steps.find((x) => !x.block)
            : s.type === "outbox"
              ? [...job.steps].reverse().find((x) => x.block?.startsWith("draft_"))
              : ready[s.type]
                ? job.steps.find((x) => x.block === s.type)
                : undefined;
        if (!js && !ready[s.type] && kind !== "approval" && s.type !== "outbox") return { ...base, status: "skipped", reason: "Not in usecase.yaml yet" };
        if (!js) return { ...base, status: "skipped", reason: "Not in usecase.yaml" };
        // The outbox card shows the runner's last draft step; its output is that step's
        base.stepId = js.step_id;
        const at = clock;
        const ms = js.seconds != null ? Math.round(js.seconds * 1000) : undefined;
        if (ms != null) clock += ms;
        // A normal run's answer for this step (usecase.yaml's approval step, or a block that writes)
        const answered = [...(job.approvals ?? [])].reverse().find((a) => a.step_id === js.step_id);
        const who = answered?.by ? ` by ${answered.by}` : "";
        const note =
          kind === "approval" && js.status === "pending"
            ? "Recorded pending: a dry run never asks, and the steps after it still run"
            : answered && js.status !== "waiting"
              ? `${answered.approved ? "Approved" : "Denied"}${who}${answered.note ? `: ${answered.note}` : ""}`
              : s.type === "outbox" && js.status === "ok"
                ? job.dry_run
                  ? "Dry run: the drafts are planned, nothing is written to outbox/"
                  : "Written to outbox/ (drafts: nothing is sent)"
                : s.off
                ? "Off on the canvas; usecase.yaml still runs it"
                : undefined;
        switch (js.status) {
          case "queued":
            return { ...base, status: "queued" };
          case "running":
            return { ...base, status: "running", at };
          case "waiting":
            return { ...base, status: "waiting", at, reason: "Waiting for your approval" };
          case "ok":
          case "pending":
            return { ...base, status: "done", at, ms: ms ?? 0, reason: note };
          case "denied":
            return { ...base, status: "failed", at, ms: ms ?? 0, reason: note ?? "Denied: the run stopped here" };
          case "failed":
            return { ...base, status: "failed", at, ms: ms ?? 0, reason: js.error ?? job.error ?? "Failed" };
          default:
            return { ...base, status: "skipped", at, ms: 0, reason: job.status === "stopped" ? "Not reached: the run stopped at a denied approval" : "Not reached: an earlier step failed" };
        }
      });
      const over = job.status !== "running" && job.status !== "waiting";
      const skips = steps.some((x) => x.status === "skipped" && x.kind !== "exception");
      update(n, (r) => ({
        ...r,
        steps,
        backend: {
          jobId: job.job_id,
          dryRun: job.dry_run,
          pending: job.pending_approval ?? null,
          approvals: job.approvals ?? [],
          runId: job.run_id,
          dataDir: job.data_dir,
          error: job.error,
          model: job.record?.model ? { label: job.record.model, calls: job.record.total_model_calls ?? 0, costUsd: job.record.total_cost_usd ?? 0 } : undefined,
          outputs: job.outputs,
          records: job.record?.steps ? Object.fromEntries(job.record.steps.map((s) => [s.step_id, s])) : undefined,
        },
        ...(over ? { status: job.status === "ok" ? (skips ? "skipped" : "passed") : job.status === "stopped" ? "stopped" : "failed", ms: job.ms ?? clock } : {}),
      }));
      return over;
    };
    const follow = (job_id: string) => {
      const poll = () =>
        api
          .run(job_id)
          .then((job) => {
            if (apply(job)) {
              setLastJob(job);
              void refreshActiveJob();
            } else timer.current = window.setTimeout(poll, 300);
          })
          .catch((e: unknown) => fail(e instanceof Error ? e.message : String(e)));
      poll();
    };
    // One run at a time on the API: a run that is already going (a normal run waiting at an approval,
    // perhaps started before a reload or in another tab) is followed here instead of starting a new one
    void refreshActiveJob().then((active) => {
      if (active) return follow(active.job_id);
      api
        .startRun({ overrides: overridesFor(g.nodes), dry_run: backendNow().runMode === "dry" })
        .then(({ job_id }) => {
          void refreshActiveJob();
          follow(job_id);
        })
        .catch((e: unknown) => fail(e instanceof Error ? e.message : String(e)));
    });
  };

  const start = () => {
    if (running) return;
    const g = graph;
    const order = runOrder(g);
    const n = (runs[0]?.n ?? 0) + 1;
    const startedAt = Date.now();
    setRanOn(g);
    setRuns((rs) => [{ n, startedAt, status: "running", steps: order.map((s) => ({ id: s.id, title: s.title, kind: defOf(s).kind, status: "queued" })) }, ...rs]);
    if (backendNow().state === "up") return startReal(g, order, n);
    let clock = 0;
    let skipped = 0;
    const step = (i: number) => {
      if (i >= order.length) {
        update(n, (r) => ({ ...r, status: skipped ? "skipped" : "passed", ms: clock }));
        return;
      }
      const s = order[i];
      const reason = skipReason(s, g);
      if (reason) {
        if (defOf(s).kind !== "exception") skipped++;
        update(n, (r) => ({ ...r, steps: r.steps.map((x, j) => (j === i ? { ...x, status: "skipped", at: clock, ms: 0, reason } : x)) }));
        timer.current = window.setTimeout(() => step(i + 1), 120);
        return;
      }
      const ms = durationOf(s);
      const at = clock;
      update(n, (r) => ({ ...r, steps: r.steps.map((x, j) => (j === i ? { ...x, status: "running", at } : x)) }));
      // Real time, a little shorter for the long ones, so a run takes a few seconds
      timer.current = window.setTimeout(() => {
        clock += ms;
        update(n, (r) => ({ ...r, steps: r.steps.map((x, j) => (j === i ? { ...x, status: "done", ms } : x)) }));
        step(i + 1);
      }, Math.min(1200, Math.max(140, ms)));
    };
    step(0);
  };

  const latest = runs[0];
  const current = latest && (latest.status === "running" || ranOn === graph) ? latest : null;
  /** Each step's state in the run the canvas shows */
  const stepState: Record<string, { status: StepRunStatus; ms?: number }> = {};
  for (const s of current?.steps ?? []) if (s.status !== "queued") stepState[s.id] = { status: s.status, ms: s.ms };

  return { runs, running, start, current, stepState, tested: !!current && current.status !== "running" };
}
