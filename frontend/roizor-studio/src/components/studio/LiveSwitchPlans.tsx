/*
 * The Switchover page's real switch plans and drafts, from the last run of usecase.yaml (Studio API):
 *
 * - Switch plans: one row per event x affected line. plan_switchover's batch before day 1 (and why), then what
 *   replan_switchover did to it across every scenario: zero-stoppage scenarios, moves, where the final points landed.
 *   check_switch_limits's breaks show per line.
 * - Click a line for its scenarios: planned -> final batch and every move, as check_switch_limits passed them.
 * - Drafts: the change notices and purchase orders the run planned (dry run: nothing is written), and the events
 *   waiting for a person, which get none.
 */
import { useEffect, useMemo, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { api, type ApiJob, type ChosenEvent, type LineDetail, type SwitchLine } from "@/lib/api";
import { CalendarClockIcon, FileCogIcon, ShieldAlertIcon } from "@/lib/icons";
import { Insight, TileIcon } from "./Dashboard";

const num = (v: number) => new Intl.NumberFormat("en").format(v);
const usd = (v: string | number) => `$${new Intl.NumberFormat("en", { maximumFractionDigits: 0 }).format(Number(v))}`;
const SHOWN = 12;

type Draft = { file: string; kind: "notice" | "order"; event: string; line?: string; size: string; why: string };

/** The drafts the run planned, from the run record: each draft block's planned writes and its decision per file */
function draftsOf(job: ApiJob): Draft[] {
  const out: Draft[] = [];
  for (const step of job.record?.steps ?? []) {
    const kind = step.block === "draft_change_notice" ? "notice" : step.block === "draft_purchase_order" ? "order" : null;
    if (!kind || !step.record) continue;
    for (const w of step.record.writes ?? []) {
      const file = w.target.split(/[\\/]/).pop() ?? w.target;
      const m = file.match(/_(EV\d+)(?:_(L\d+))?\.md$/);
      const why = step.record.decisions?.find((d) => d.subject === file)?.reason ?? "";
      out.push({ file, kind, event: m?.[1] ?? "", line: m?.[2], size: w.detail, why });
    }
  }
  return out;
}

export function LiveSwitchPlans({ job, decisionOf, waiting }: { job: ApiJob; decisionOf: (id: string) => ChosenEvent | undefined; waiting: string[] }) {
  const lines = job.digest?.lines ?? [];
  const [pick, setPick] = useState<SwitchLine | null>(null);
  const [detail, setDetail] = useState<LineDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [all, setAll] = useState(false);
  const drafts = useMemo(() => draftsOf(job), [job]);

  useEffect(() => {
    setDetail(null);
    setError(null);
    setAll(false);
    if (!pick) return;
    let live = true;
    api
      .line(job.job_id, pick.event_id, pick.line_id)
      .then((d) => live && setDetail(d))
      .catch((e: unknown) => live && setError(e instanceof Error ? e.message : String(e)));
    return () => {
      live = false;
    };
  }, [job.job_id, pick]);

  // Scenarios that moved first (most moves), then by id
  const scenarios = useMemo(() => {
    if (!detail) return [];
    const moves = new Map(detail.switches.map((s) => [s.scenario_id, s.moves]));
    return detail.finals
      .map((f) => ({ ...f, chain: moves.get(f.scenario_id) ?? [] }))
      .sort((a, b) => b.moves - a.moves || b.stopped_batches - a.stopped_batches || a.scenario_id - b.scenario_id);
  }, [detail]);

  return (
    <>
      <Card>
        <CardHeader
          icon={<TileIcon icon={CalendarClockIcon} active />}
          title="Switch plans · plan_switchover → replan_switchover → check_switch_limits"
          description="Per event and affected line: the batch planned before day 1 on scenario 0, then where daily re-planning moved it across every scenario. Click a line for its scenarios."
          titleAs="h3"
        />
        <CardContent className="report__fill">
          <table className="eco-table">
            <thead>
              <tr>
                <th scope="col">Event</th>
                <th scope="col">Substitute</th>
                <th scope="col">Line</th>
                <th scope="col" className="num">Planned batch</th>
                <th scope="col" className="num">Window</th>
                <th scope="col" className="num">Expected scrap</th>
                <th scope="col" className="num">Zero stoppage</th>
                <th scope="col" className="num">Final batches</th>
                <th scope="col" className="num">Moves</th>
              </tr>
            </thead>
            <tbody>
              {lines.map((l) => {
                const d = decisionOf(l.event_id);
                const on = pick?.event_id === l.event_id && pick.line_id === l.line_id;
                const allZero = l.zero_stoppage === l.scenarios;
                return (
                  <tr key={`${l.event_id}|${l.line_id}`} data-first={on || undefined}>
                    <td className="mono">{l.event_id}</td>
                    <td>
                      <span className="mono">{d?.substitute ?? "–"}</span> {d?.needs_recert && <Badge tone="warning">recert</Badge>}
                    </td>
                    <td>
                      <Button variant="ghost" size="sm" onClick={() => setPick(on ? null : l)} aria-pressed={on}>
                        <span className="mono">{`${l.line_id} · ${l.plant_id}`}</span>
                      </Button>
                    </td>
                    <td className="num mono" title={l.reason}>
                      {l.switch_batch_no != null ? `#${l.switch_batch_no}` : "no switch"}
                    </td>
                    <td className="num mono small" title={`Earliest allowed batch #${l.earliest_batch_no} (expected arrival); old stock runs out at #${l.runout_batch_no ?? "–"}${l.runout_date ? ` on ${l.runout_date}` : ""}; ${l.days_of_cover} days of cover`}>
                      {`#${l.earliest_batch_no}–#${l.runout_batch_no ?? "–"}`}
                    </td>
                    <td className="num mono small">
                      {`${num(l.expected_scrap_units)} u`}
                      <span className="muted eco-sub">{usd(l.expected_scrap_usd)}</span>
                    </td>
                    <td className={`num mono ${allZero ? "" : "runs__err"}`}>{`${l.zero_stoppage}/${l.scenarios}`}</td>
                    <td className="num mono small">{l.final_min == null ? "–" : l.final_min === l.final_max ? `#${l.final_min}` : `#${l.final_min}–#${l.final_max}`}</td>
                    <td className="num mono small">
                      {num(l.moves)}
                      <span className="muted eco-sub">{`in ${l.moved_scenarios} scenarios`}</span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
          <Insight>
            {`Planned batch: the latest batch the old part's usable stock covers on normal use, never before the substitute's expected arrival. Re-planning then moves it each morning from that day's forecast, at most ${3} batches a day; the pass test wants zero stoppage in at least 90% of scenario × line pairs. Scrap against the fixed rule and the right-substitute score need the answer key: make eval reports them.`}
          </Insight>
        </CardContent>
      </Card>

      {pick && (
        <Card>
          <CardHeader
            icon={<TileIcon icon={ShieldAlertIcon} />}
            title={`${pick.event_id} · ${pick.line_id} · ${pick.scenarios} scenarios`}
            description={`Planned #${pick.switch_batch_no ?? "–"} before day 1 (${pick.reason.toLowerCase()}). Each scenario's moves as check_switch_limits passed them: date, from → to.`}
            titleAs="h3"
            action={
              <Button variant="ghost" size="sm" onClick={() => setPick(null)}>
                Close
              </Button>
            }
          />
          <CardContent className="report__fill">
            {error ? (
              <p className="small runs__err">{`${error}. The API keeps the full records of its latest run only: run usecase.yaml again.`}</p>
            ) : !detail ? (
              <p className="small muted">Loading the scenarios…</p>
            ) : (
              <>
                {detail.checks.length > 0 && (
                  <div className="alert" data-tone="attention" role="status">
                    <div className="alert__body">
                      <h3 className="alert__title">{`${detail.checks.length} limit checks fired on this line`}</h3>
                      <span className="small">{detail.checks.slice(0, 3).map((c) => `scenario ${c.scenario_id} ${c.date}: ${c.check} (${c.action})`).join(" · ")}</span>
                    </div>
                  </div>
                )}
                <table className="eco-table eco-table--compact">
                  <thead>
                    <tr>
                      <th scope="col" className="num">Scenario</th>
                      <th scope="col" className="num">Planned → final</th>
                      <th scope="col">Moves</th>
                      <th scope="col" className="num">Stopped</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(all ? scenarios : scenarios.slice(0, SHOWN)).map((s) => (
                      <tr key={s.scenario_id}>
                        <td className="num mono">{s.scenario_id}</td>
                        <td className="num mono nowrap">{`#${s.planned_batch_no} → ${s.switch_batch_no != null ? `#${s.switch_batch_no}` : "never"}`}</td>
                        <td>
                          <span className="eco-chips">
                            {s.chain.map((m, i) => (
                              <span key={i} className="eco-chip small">
                                <span className="muted">{m.date.slice(5)}</span>
                                <span className="mono">{`#${m.from_batch ?? "–"}→#${m.to_batch}`}</span>
                              </span>
                            ))}
                            {!s.chain.length && <span className="muted small">kept the plan</span>}
                          </span>
                        </td>
                        <td className={`num mono small ${s.stopped_batches ? "runs__err" : ""}`}>{s.stopped_batches ? `${s.stopped_batches} batches · ${s.stopped_hours} h` : "0"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {scenarios.length > SHOWN && (
                  <Button variant="ghost" size="sm" onClick={() => setAll((v) => !v)}>
                    {all ? "Show fewer" : `Show all ${scenarios.length} scenarios`}
                  </Button>
                )}
              </>
            )}
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader
          icon={<TileIcon icon={FileCogIcon} />}
          title="Drafts · prepare_drafts → draft_change_notice, draft_purchase_order"
          description={`${drafts.filter((d) => d.kind === "notice").length} change notices (one per event × line) and ${drafts.filter((d) => d.kind === "order").length} purchase orders (one per event). Dry run: planned only, nothing is written to outbox/.`}
          titleAs="h3"
        />
        <CardContent className="report__fill">
          <table className="eco-table eco-table--compact">
            <thead>
              <tr>
                <th scope="col">Draft</th>
                <th scope="col">Event</th>
                <th scope="col">Line</th>
                <th scope="col" className="num">Size</th>
                <th scope="col">Why</th>
              </tr>
            </thead>
            <tbody>
              {drafts.map((d) => (
                <tr key={d.file}>
                  <td className="mono small">{d.file}</td>
                  <td className="mono">{d.event}</td>
                  <td className="mono">{d.line ?? <span className="muted">all</span>}</td>
                  <td className="num mono small nowrap">{d.size}</td>
                  <td className="small muted">{d.why.replace(/ Evidence: .*$/, "")}</td>
                </tr>
              ))}
              {waiting.map((id) => (
                <tr key={id}>
                  <td>
                    <Badge tone="warning">waiting for a person</Badge>
                  </td>
                  <td className="mono">{id}</td>
                  <td className="muted">–</td>
                  <td className="num muted">–</td>
                  <td className="small muted">{decisionOf(id)?.reasons.join(" · ") || "No notice or order is drafted until a person decides."}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <Insight>Both draft blocks need approval: the run records ok_to_switch as pending and plans the drafts. A live run, once approved, writes them to outbox/ – they are never sent.</Insight>
        </CardContent>
      </Card>
    </>
  );
}
