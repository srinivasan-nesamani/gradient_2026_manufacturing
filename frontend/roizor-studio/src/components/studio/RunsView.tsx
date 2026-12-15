/*
 * Runs: every time the use case has run, all real.
 *
 * - Studio runs: started with Run in this browser session (Design or here). With the Studio API up each runs
 *   usecase.yaml for real; their step-by-step outputs are in the run panel.
 * - Dry runs: the runner's records (runs/*.json) of runs that wrote nothing: make eval, make demo and the Studio's dry
 *   runs. Normal runs: the records of runs that stopped at the approval and wrote approved drafts to outbox/.
 *
 * Laid out like Report (affectUI's Metrics Dashboard block): the stat cards are tabs and pick what the panel shows: how
 * long each run took, what that means in plain words, and the runs themselves. Under it, where the time goes in the
 * latest run, step by step, with the slowest step called out, then every run record.
 */
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { ScrollArea } from "@/components/ui/scroll-area";
import { areaOf } from "@/data/taxonomy";
import type { ApiRecordSummary } from "@/lib/api";
import type { Graph } from "@/lib/flow";
import { ActivityIcon, AlertIcon, ArrowRightIcon, FlaskIcon, PlayIcon, RocketIcon, ShieldCheckIcon } from "@/lib/icons";
import type { Spec } from "@/lib/spec";
import { fmtMs, type TestRun } from "@/lib/useTestRuns";
import { Insight, SectionLabel, StatTabs, TileIcon, TrendChart, tabIdOf } from "./Dashboard";
import { Icon } from "./Icon";
import { RunRow } from "./RunPanel";
import { originOf, RunRecords, useRunRecords } from "./RunRecords";

type Tab = "test" | "dry" | "normal";

const when = (iso: string) => new Date(iso).toLocaleString([], { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
const pct = (a: number, b: number) => Math.round((Math.abs(a - b) / Math.max(1, b)) * 100);
/** A record's run time: its steps' seconds, in ms */
const msOf = (r: ApiRecordSummary) => Math.round(r.steps.reduce((t, s) => t + (s.seconds ?? 0), 0) * 1000);

/** One kind of run record (dry or normal): a run-time chart, a plain-words line and the list */
function RecordList({ records, empty, onReport }: { records: ApiRecordSummary[]; empty: { title: string; text: string }; onReport: () => void }) {
  if (!records.length) return <EmptyState bare icon={FlaskIcon} title={empty.title} text={empty.text} />;
  const oldest = records.slice().reverse();
  const ok = records.filter((r) => r.status === "ok").length;
  const avg = Math.round(records.reduce((t, r) => t + msOf(r), 0) / records.length);
  const calls = records.reduce((t, r) => t + (r.total_model_calls ?? 0), 0);
  const cost = records.reduce((t, r) => t + (r.total_cost_usd ?? 0), 0);
  return (
    <>
      {records.length > 1 && <TrendChart name="Run time" series={oldest.map(msOf)} labels={oldest.map((r) => when(r.started_at))} fmt={fmtMs} type="bars" ariaLabel={`How long each of the ${records.length} runs took`} />}
      <Insight>{`${records.length} runs, ${fmtMs(avg)} on average: ${ok} ok${records.length - ok ? `, ${records.length - ok} stopped or failed` : ""}. ${calls} model calls in all, $${cost.toFixed(4)}.`}</Insight>
      <ul className="runpanel__list runsview__list">
        {records.map((r) => (
          <li key={r.file} className="runpanel__item">
            {r.status === "ok" ? <Badge tone="success" dot>Ok</Badge> : r.status === "stopped" ? <Badge tone="warning" dot>Stopped</Badge> : <Badge tone="danger" dot>Failed</Badge>}
            <span className="runpanel__name">{when(r.started_at)}</span>
            <span className="muted small">{`${originOf(r)} · ${r.steps.length} steps · ${r.total_model_calls ?? 0} model calls · ${r.model}`}</span>
            <span className="runs__grow" />
            <span className="muted small mono runs__ms">{fmtMs(msOf(r))}</span>
            <Button variant="secondary" size="sm" onClick={onReport}>
              Report
            </Button>
          </li>
        ))}
      </ul>
    </>
  );
}

export function RunsView({ spec, runs, running, onStart, onShowStep, onReport }: {
  spec: Spec;
  graph: Graph;
  runs: TestRun[];
  running: boolean;
  onStart: () => void;
  onShowStep: (id: string) => void;
  onReport: () => void;
  onManage: () => void;
}) {
  const [tab, setTab] = useState<Tab>("test");
  const [opened, setOpened] = useState<Record<number, boolean>>({});
  const isOpen = (r: TestRun, i: number) => opened[r.n] ?? i === 0;
  const area = areaOf(spec.area);
  const subject = area?.subjectAreas.find((x) => x.id === spec.subjects[0])?.name;
  const { up, records, error } = useRunRecords(runs.length);
  const dry = (records ?? []).filter((r) => r.dry_run);
  const normal = (records ?? []).filter((r) => !r.dry_run);
  const okOf = (rs: ApiRecordSummary[]) => rs.filter((r) => r.status === "ok").length;

  // Oldest first, for the chart
  const finished = runs.filter((r) => r.status !== "running" && r.ms != null).slice().reverse();
  const clean = finished.filter((r) => r.status === "passed").length;
  const avg = finished.length ? Math.round(finished.reduce((t, r) => t + (r.ms ?? 0), 0) / finished.length) : null;
  const panelId = "runs-panel";

  /** The latest finished test run, step by step: where its time went */
  const latest = finished[finished.length - 1];
  const timed = latest?.steps.filter((s) => s.status === "done" && (s.ms ?? 0) > 0) ?? [];
  const total = timed.reduce((t, s) => t + (s.ms ?? 0), 0);
  const slowest = timed.reduce<(typeof timed)[number] | undefined>((m, s) => (!m || (s.ms ?? 0) > (m.ms ?? 0) ? s : m), undefined);
  const skipped = latest?.steps.filter((s) => s.status === "skipped") ?? [];

  const testInsight = () => {
    if (!latest) return null;
    const prev = finished[finished.length - 2];
    const vs = prev?.ms ? ` – ${latest.ms! <= prev.ms ? `${pct(latest.ms!, prev.ms)}% faster` : `${pct(latest.ms!, prev.ms)}% slower`} than the one before` : "";
    const steps = latest.status === "passed" ? "Every step ran." : `${skipped.length} ${skipped.length === 1 ? "step was" : "steps were"} skipped, so set ${skipped.length === 1 ? "it" : "them"} up and run it again.`;
    return `The latest run took ${fmtMs(latest.ms!)}${vs}. ${steps}`;
  };

  return (
    <ScrollArea className="view" fade>
      <div className="view__inner">
        <header className="view__head">
          <div className="view__title">
            <h1>
              <TileIcon icon={ActivityIcon} />
              Runs
            </h1>
            <p className="muted small">{[area?.name, subject].filter(Boolean).join(" · ") || "Every run of this use case"}</p>
          </div>
          {/* While the empty state is showing, its button is the one Start test run */}
          {!(tab === "test" && !runs.length) && (
            <div className="view__actions">
              <Button variant="primary" size="sm" icon={<Icon icon={PlayIcon} />} loading={running} onClick={onStart}>
                {running ? "Running" : "Run"}
              </Button>
            </div>
          )}
        </header>

        <StatTabs
          label="Runs"
          panelId={panelId}
          value={tab}
          onChange={(id) => setTab(id as Tab)}
          items={[
            {
              id: "test",
              label: "Studio runs",
              icon: FlaskIcon,
              value: String(runs.length),
              spark: finished.map((r) => r.ms ?? 0),
              note: finished.length ? (
                <>
                  <Badge tone={clean === finished.length ? "success" : "warning"}>{`${clean} of ${finished.length} clean`}</Badge>
                  <span className="muted small">{avg != null ? `${fmtMs(avg)} on average` : ""}</span>
                </>
              ) : (
                <span className="muted small">None in this session yet</span>
              ),
            },
            {
              id: "dry",
              label: "Dry runs",
              icon: ShieldCheckIcon,
              value: records ? String(dry.length) : "–",
              spark: dry.slice().reverse().map(msOf),
              note: dry.length ? (
                <>
                  <Badge tone={okOf(dry) === dry.length ? "success" : "warning"}>{`${okOf(dry)} of ${dry.length} ok`}</Badge>
                  <span className="muted small">Nothing written</span>
                </>
              ) : (
                <span className="muted small">{up ? "make eval, make demo, Studio dry runs" : "Needs the Studio API"}</span>
              ),
            },
            {
              id: "normal",
              label: "Normal runs",
              icon: RocketIcon,
              value: records ? String(normal.length) : "–",
              spark: normal.slice().reverse().map(msOf),
              note: normal.length ? (
                <>
                  <Badge tone={okOf(normal) === normal.length ? "success" : "warning"}>{`${okOf(normal)} of ${normal.length} ok`}</Badge>
                  <span className="muted small">Approved drafts to outbox/</span>
                </>
              ) : (
                <span className="muted small">None yet: switch Run to Normal run</span>
              ),
            },
          ]}
        />

        <Card className="report__trend" id={panelId} role="tabpanel" aria-labelledby={tabIdOf(panelId, tab)}>
          {tab === "test" && (
            <>
              <CardHeader icon={<TileIcon icon={FlaskIcon} active />} title="Studio runs" description="Started with Run in this browser session, on Design or here. Each runs usecase.yaml for real through the Studio API; open a run for each step's output. Every one is also kept under Dry runs or Normal runs." titleAs="h2" />
              <CardContent className="report__trend-body">
                {finished.length > 0 && (
                  <>
                    {finished.length > 1 && <TrendChart name="Run time" series={finished.map((r) => r.ms ?? 0)} labels={finished.map((r) => `#${r.n}`)} fmt={fmtMs} type="bars" ariaLabel={`How long each of the ${finished.length} runs took`} />}
                    <Insight>{testInsight()}</Insight>
                  </>
                )}
                {runs.length ? (
                  <ol className="runs runsview__list">
                    {runs.map((r, i) => (
                      <RunRow key={r.n} run={r} open={isOpen(r, i)} onToggle={() => setOpened((o) => ({ ...o, [r.n]: !isOpen(r, i) }))} onShowStep={onShowStep} />
                    ))}
                  </ol>
                ) : (
                  <EmptyState
                    bare
                    icon={PlayIcon}
                    title="No runs yet: Run walks every step and times each."
                    action={
                      <Button variant="primary" size="sm" icon={<Icon icon={PlayIcon} />} loading={running} onClick={onStart}>
                        {running ? "Running" : "Run"}
                      </Button>
                    }
                  />
                )}
              </CardContent>
            </>
          )}

          {(tab === "dry" || tab === "normal") && (
            <>
              <CardHeader
                icon={<TileIcon icon={tab === "dry" ? ShieldCheckIcon : RocketIcon} active />}
                title={tab === "dry" ? "Dry runs" : "Normal runs"}
                description={
                  tab === "dry"
                    ? "The runner's records (runs/*.json) of runs that wrote nothing: make eval, make demo and the Studio's dry runs. Approvals are recorded pending; drafts are planned, never written."
                    : "The runner's records of normal runs: each stopped at the approval step, and wrote the approved change notices and purchase orders to outbox/ (never sent)."
                }
                titleAs="h2"
              />
              <CardContent className="report__trend-body">
                {!up ? (
                  <Insight>Start the Studio API (make studio-api): the run records come from it.</Insight>
                ) : error ? (
                  <p className="small runs__err">{error}</p>
                ) : !records ? (
                  <p className="small muted">Loading the run records…</p>
                ) : (
                  <RecordList
                    records={tab === "dry" ? dry : normal}
                    empty={
                      tab === "dry"
                        ? { title: "No dry runs yet", text: "Run make eval or make demo, or Run here with Dry run selected." }
                        : { title: "No normal runs yet", text: "Pick Normal run next to Run on Design: the run stops at the approval and asks here, then writes the approved drafts to outbox/." }
                    }
                    onReport={onReport}
                  />
                )}
              </CardContent>
            </>
          )}
        </Card>

        {latest && (
          <section aria-labelledby="runs-time">
            <SectionLabel id="runs-time" aside={`The latest run (#${latest.n}), step by step.`}>
              Where the time goes
            </SectionLabel>
            {timed.length > 0 ? (
              <Card>
                <CardContent className="flowtime">
                  <ol className="flowtime__steps">
                    {latest.steps.map((s, i) => (
                      <li key={s.id} className="flowtime__step" data-slowest={s.id === slowest?.id || undefined} data-skipped={s.status === "skipped" || undefined}>
                        <span className="flowtime__n" aria-hidden>{i + 1}</span>
                        <span className="flowtime__ms">{s.status === "skipped" ? "Skipped" : fmtMs(s.ms ?? 0)}</span>
                        <span className="flowtime__title small">{s.title}</span>
                      </li>
                    ))}
                  </ol>
                  <p className="flowtime__total small">
                    <span className="muted">Total</span> <strong>{fmtMs(latest.ms ?? total)}</strong>
                    {skipped.length > 0 && <span className="muted">{` · ${skipped.length} skipped`}</span>}
                  </p>
                  {slowest && (
                    <div className="flowtime__callout">
                      <Icon icon={AlertIcon} size={16} className="flowtime__callout-icon" />
                      <span className="small">
                        <strong>{`Slowest step: ${slowest.title}`}</strong>
                        {` – ${Math.round(((slowest.ms ?? 0) / Math.max(1, total)) * 100)}% of the run's time. ${slowest.kind === "ai" ? "AI steps take longest; on real data the reads usually catch up." : "Worth a look if live runs need to be faster."}`}
                      </span>
                      <span className="runs__grow" />
                      <Button variant="secondary" size="sm" iconRight={<Icon icon={ArrowRightIcon} />} onClick={() => onShowStep(slowest.id)}>
                        Show this step
                      </Button>
                    </div>
                  )}
                </CardContent>
              </Card>
            ) : (
              <Insight>No step in the latest run took any time: every step was skipped. Set them up and run it again.</Insight>
            )}
          </section>
        )}

        <RunRecords refresh={runs.length} />
      </div>
    </ScrollArea>
  );
}
