/*
 * The Switchover page's drill-down into one discontinuation event, from the last run of usecase.yaml (Studio API):
 *
 * - Events: every event trace_where_used found, with its decision (choose_substitute, after check_switch_limits).
 * - The event: where the part is used (products and BOM level, lines, batches, certifications).
 * - Substitute: match_hard_specs' ranked shortlist and near-misses, with the catalogue spec text the decision cites,
 *   and the decision's reasons (code or agent).
 * - Switch plan: each affected line's plan before day 1 (plan_switchover) and, per scenario, where daily re-planning
 *   moved it (replan_switchover, as check_switch_limits passed it). Rollback is a what-if on the recorded moves.
 *
 * With a scorecard from make eval on the same data, each event also shows whether it matches the answer key and its
 * tags: make eval reads the key, the system never does.
 */
import { useEffect, useMemo, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { api, type ApiEventScore, type ApiJob, type ChosenEvent, type EventMatch, type LineDetail, type SwitchLine, type WhereUsedEvent } from "@/lib/api";
import type { FlowNode } from "@/lib/flow";
import { CalendarClockIcon, FileCogIcon, NetworkIcon, RotateCcwIcon, RulerIcon, UserCheckIcon } from "@/lib/icons";
import { Insight, SectionLabel, TileIcon } from "./Dashboard";
import { Icon } from "./Icon";

const num = (v: number) => new Intl.NumberFormat("en").format(v);
const money = (v: string | number) => `$${Number(v).toFixed(2)}`;
const usd = (v: string | number) => `$${new Intl.NumberFormat("en", { maximumFractionDigits: 0 }).format(Number(v))}`;

/** A link to the step on the canvas that makes this part */
function From({ node, onShowStep, label = "From" }: { node?: FlowNode; onShowStep: (id: string) => void; label?: string }) {
  if (!node) return null;
  return (
    <button type="button" className="report__from small" onClick={() => onShowStep(node.id)} title="Show this step on the canvas">
      <span className="muted">{label}</span> {node.title}
    </button>
  );
}

function decisionBadge(d: ChosenEvent | undefined) {
  if (!d) return <Badge>not decided</Badge>;
  if (d.status === "needs_person") return <Badge tone="warning" dot>A person decides</Badge>;
  if (!d.substitute) return <Badge dot>No substitute</Badge>;
  return <Badge tone="success" dot>{`Substitute ${d.substitute}`}</Badge>;
}

type Props = {
  job: ApiJob;
  where: WhereUsedEvent[];
  matches: EventMatch[];
  decided: ChosenEvent[];
  /** From make eval, only when its scorecard is from the same data as this run */
  keyScores: ApiEventScore[] | null;
  node: (type: string) => FlowNode | undefined;
  onShowStep: (id: string) => void;
};

export function LiveEventDetail({ job, where, matches, decided, keyScores, node, onShowStep }: Props) {
  const [eventId, setEventId] = useState(where[0]?.event_id ?? "");
  const ev = where.find((e) => e.event_id === eventId) ?? where[0];
  const lines = useMemo(() => (job.digest?.lines ?? []).filter((l) => l.event_id === ev?.event_id), [job, ev]);
  if (!ev) return null;
  const decision = decided.find((d) => d.event_id === ev.event_id);
  const match = matches.find((m) => m.event_id === ev.event_id);
  const score = keyScores?.find((k) => k.event_id === ev.event_id);
  // The spec text the decision cites (catalogue rows of the original, the pick and every near-miss)
  const quotes = new Map((decision?.evidence ?? []).filter((e) => e.source === "parts_catalogue.csv" && e.quote).map((e) => [e.id, e.quote as string]));
  const depths = new Set(ev.products.map((p) => p.depth));

  return (
    <>
      <section className="report__section" aria-labelledby="eco-events">
        <SectionLabel id="eco-events" aside="Pick one to see its substitute and switch plan">{`Discontinuation events · ${where.length}`}</SectionLabel>
        <div className="g12">
          <Card className="span-5">
            <CardHeader icon={<TileIcon icon={FileCogIcon} />} title={`${where.length} events`} description="From discontinuations.csv, as trace_where_used found them" titleAs="h3" />
            <CardContent>
              <ul className="eco-events" role="listbox" aria-label="Discontinuation events">
                {where.map((e) => {
                  const d = decided.find((x) => x.event_id === e.event_id);
                  const k = keyScores?.find((x) => x.event_id === e.event_id);
                  const multi = e.products.length > 1 && new Set(e.products.map((p) => p.depth)).size > 1;
                  return (
                    <li key={e.event_id}>
                      <button type="button" role="option" aria-selected={e.event_id === ev.event_id} className="eco-events__item" onClick={() => setEventId(e.event_id)}>
                        <span className="eco-events__top">
                          <span className="mono eco-events__id">{e.event_id}</span>
                          <span className="small mono">{e.part_id}</span>
                          {decisionBadge(d)}
                        </span>
                        <span className="eco-events__meta small muted">
                          {d?.substitute ? `→ ${d.substitute}${d.needs_recert ? " (recert)" : ""}` : "no substitute"} · {`${e.lines.length} line${e.lines.length === 1 ? "" : "s"}`} · from {e.from_date}
                        </span>
                        <span className="eco-tags">
                          {multi && <span className="eco-tag mono" title="Used in several products at different BOM levels">multi_level</span>}
                          {d?.needs_recert && <span className="eco-tag mono" title="The substitute lacks a certification a product needs: +recert_days">recert</span>}
                          {k && (
                            <span className={`eco-tag mono ${k.right ? "" : "runs__err"}`} title={`Answer key (make eval): ${k.correct ?? "none"}${k.correct_recert ? " (recert)" : ""}${k.tags.length ? ` · tags ${k.tags.join(", ")}` : ""}`}>
                              {k.right ? "key ✓" : "key ✗"}
                            </span>
                          )}
                        </span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </CardContent>
          </Card>

          <Card className="span-7">
            <CardHeader icon={<TileIcon icon={NetworkIcon} active />} title={`${ev.event_id} · ${ev.part_id} discontinued`} description={`${ev.batches} affected batches from ${ev.from_date}`} titleAs="h3" action={decisionBadge(decision)} />
            <CardContent className="report__fill">
              <dl className="report__facts">
                <dt className="muted small">Notice date</dt>
                <dd className="mono">{ev.from_date}</dd>
                <dt className="muted small">Where used</dt>
                <dd>
                  <span className="eco-chips">
                    {ev.products.map((p) => (
                      <span key={p.product_id} className="eco-chip small" title={p.affected ? "Has a batch on or after the notice date" : "No batch on or after the notice date"}>
                        <span className="mono">{p.product_id}</span>
                        <span className="muted">{`level ${p.depth}${p.affected ? "" : " · not scheduled"}`}</span>
                      </span>
                    ))}
                  </span>
                  {ev.products.length > 1 && depths.size > 1 && <span className="muted small eco-sub">multi_level: several products, different BOM levels</span>}
                </dd>
                <dt className="muted small">Affected lines</dt>
                <dd>
                  {ev.lines.length ? (
                    <span className="eco-chips">
                      {ev.lines.map((l) => (
                        <span key={l.line_id} className="eco-chip small">
                          <span className="mono">{l.line_id}</span>
                          <span className="muted">{`${l.plant_id} · from #${l.first_batch_no} · ${l.batches} batches`}</span>
                        </span>
                      ))}
                    </span>
                  ) : (
                    <span className="muted">None</span>
                  )}
                </dd>
                <dt className="muted small">Certifications</dt>
                <dd className="small">{ev.required_certifications.join(", ") || <span className="muted">none required</span>}</dd>
                {ev.problems.length > 0 && (
                  <>
                    <dt className="muted small">Problems</dt>
                    <dd className="small runs__err">{ev.problems.join("; ")}</dd>
                  </>
                )}
                {score && (
                  <>
                    <dt className="muted small">Answer key</dt>
                    <dd className="small">
                      <span className="mono">{score.correct ?? "none qualifies"}</span>
                      {score.correct_recert && <Badge tone="warning">recert</Badge>} <span className={score.right ? "runs__ok" : "runs__err"}>{score.right ? "matches" : "differs"}</span>
                      {score.tags.length > 0 && <span className="muted">{` · tags ${score.tags.join(", ")}`}</span>}
                      <span className="muted eco-sub">From make eval, which reads the key; the system never does.</span>
                    </dd>
                  </>
                )}
              </dl>
              <From node={node("trace_where_used")} onShowStep={onShowStep} label="Traced by" />
            </CardContent>
          </Card>
        </div>
      </section>

      <section className="report__section" aria-labelledby="eco-sub">
        <SectionLabel id="eco-sub" aside="Hard-spec rule · ranked by unit_cost, then lead time + recert days, then part_id">
          Substitute
        </SectionLabel>
        <div className="g12">
          <Card className="span-7">
            <CardHeader
              icon={<TileIcon icon={RulerIcon} />}
              title={match?.ranked_passes.length ? `Shortlist · ${match.ranked_passes.length} qualifying` : "No part qualifies"}
              description={match?.unsure.length ? `${match.unsure.length} candidates unread by rules (free-form text): ${match.unsure.slice(0, 6).join(", ")}${match.unsure.length > 6 ? "…" : ""}` : "Every candidate's spec text was read"}
              titleAs="h3"
            />
            <CardContent className="report__fill">
              {match?.ranked_passes.length ? (
                <table className="eco-table">
                  <thead>
                    <tr>
                      <th scope="col">#</th>
                      <th scope="col">Part</th>
                      <th scope="col" className="num">Unit cost</th>
                      <th scope="col" className="num">Lead time</th>
                      <th scope="col">Spec text</th>
                    </tr>
                  </thead>
                  <tbody>
                    {match.ranked_passes.map((c) => (
                      <tr key={c.part_id} data-first={c.part_id === decision?.substitute || undefined}>
                        <td className="mono">{c.rank}</td>
                        <td>
                          <span className="mono">{c.part_id}</span> {c.needs_recert && <Badge tone="warning">recert</Badge>}
                        </td>
                        <td className="num mono">{money(c.unit_cost)}</td>
                        <td className="num mono">{`${c.lead_time_incl_recert} d`}</td>
                        <td className="small muted">{quotes.get(c.part_id) ?? "–"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="small muted">No active part passes every hard spec: the event goes to a person, and no switch is planned.</p>
              )}
              {match && match.rejected.length > 0 && (
                <>
                  <h4 className="eyebrow">Near-misses · fail exactly one hard spec</h4>
                  <table className="eco-table eco-table--compact">
                    <tbody>
                      {match.rejected.map((r) => (
                        <tr key={r.part_id}>
                          <td className="mono">{r.part_id}</td>
                          <td>
                            <Badge tone="danger">{r.failed_spec}</Badge>
                          </td>
                          <td className="small muted">{quotes.get(r.part_id) ?? "–"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </>
              )}
              {quotes.get(ev.part_id) && <p className="small"><span className="muted">{`Original ${ev.part_id}: `}</span>{quotes.get(ev.part_id)}</p>}
              <span className="report__froms">
                <From node={node("read_spec_text")} onShowStep={onShowStep} label="Read by" />
                <From node={node("match_hard_specs")} onShowStep={onShowStep} label="Checked by" />
              </span>
            </CardContent>
          </Card>

          <Card className="span-5">
            <CardHeader icon={<TileIcon icon={UserCheckIcon} active={decision?.status === "ok"} />} title="Decision" description={decision ? `Decided by ${decision.decided_by}` : "choose_substitute didn't run"} titleAs="h3" action={decisionBadge(decision)} />
            <CardContent className="report__fill">
              {decision && (
                <ul className="eco-taglist">
                  {decision.reasons.map((r, i) => (
                    <li key={i} className="small">
                      {r}
                    </li>
                  ))}
                </ul>
              )}
              {decision?.agent && (
                <p className="small muted">{`Agent: ${decision.agent.verdict ?? "no answer"} · stopped on ${decision.agent.stop} after ${decision.agent.steps} steps · ${decision.agent.tool_calls.length} tool calls · $${decision.agent.cost_usd.toFixed(4)}`}</p>
              )}
              <Insight>The engineer approves the substitute once (usecase.yaml's ok_to_switch). A dry run records it as pending and still plans the switch; nothing is ordered before it.</Insight>
              <From node={node("choose_substitute")} onShowStep={onShowStep} label="Decided by" />
            </CardContent>
          </Card>
        </div>
      </section>

      <SwitchPlan key={ev.event_id} job={job} lines={lines} node={node} onShowStep={onShowStep} />
    </>
  );
}

/** One event's lines: the plan before day 1, then per scenario where re-planning moved it, with a rollback what-if */
function SwitchPlan({ job, lines, node, onShowStep }: { job: ApiJob; lines: SwitchLine[]; node: Props["node"]; onShowStep: Props["onShowStep"] }) {
  const [lineId, setLineId] = useState(lines[0]?.line_id ?? "");
  const line = lines.find((l) => l.line_id === lineId) ?? lines[0];
  const [detail, setDetail] = useState<LineDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [scenario, setScenario] = useState<number | null>(null);
  /** The index of the move rolled back to (it and every later move undone), per scenario */
  const [rolled, setRolled] = useState<Record<number, number>>({});

  useEffect(() => {
    setDetail(null);
    setError(null);
    setRolled({});
    if (!line) return;
    let live = true;
    api
      .line(job.job_id, line.event_id, line.line_id)
      .then((d) => {
        if (!live) return;
        setDetail(d);
        // Open on the scenario that moved most: the one with the most to show
        const busiest = [...d.finals].sort((a, b) => b.moves - a.moves || a.scenario_id - b.scenario_id)[0];
        setScenario(busiest?.scenario_id ?? 0);
      })
      .catch((e: unknown) => live && setError(e instanceof Error ? e.message : String(e)));
    return () => {
      live = false;
    };
  }, [job.job_id, line]);

  const final = detail?.finals.find((f) => f.scenario_id === scenario);
  const moves = detail?.switches.find((s) => s.scenario_id === scenario)?.moves ?? [];
  const cut = scenario != null ? rolled[scenario] : undefined;
  const planned = final?.planned_batch_no ?? line?.switch_batch_no ?? null;
  const switchAt = cut == null ? (final?.switch_batch_no ?? planned) : (moves[cut]?.from_batch ?? planned);
  const checks = detail?.checks.filter((c) => c.scenario_id === scenario) ?? [];

  return (
    <section className="report__section" aria-labelledby="eco-plan">
      <SectionLabel id="eco-plan" aside="Moves at most 3 batches a day · never before the first batch on or after expected arrival">
        Switch plan
      </SectionLabel>
      {!line ? (
        <p className="small muted">No switch plan: this event has no substitute, so no line switches.</p>
      ) : (
        <Card>
          <CardHeader
            icon={<TileIcon icon={CalendarClockIcon} active />}
            title={`${line.event_id} · ${line.line_id} · ${line.plant_id}`}
            description={`Planned before day 1 at #${line.switch_batch_no ?? "–"}: ${line.reason}`}
            titleAs="h3"
            action={
              lines.length > 1 ? (
                <span className="eco-chips">
                  {lines.map((l) => (
                    <Button key={l.line_id} variant={l.line_id === line.line_id ? "secondary" : "ghost"} size="sm" onClick={() => setLineId(l.line_id)} aria-pressed={l.line_id === line.line_id}>
                      {l.line_id}
                    </Button>
                  ))}
                </span>
              ) : undefined
            }
          />
          <CardContent className="report__fill">
            <dl className="report__facts">
              <dt className="muted small">Window</dt>
              <dd className="mono small">{`earliest #${line.earliest_batch_no} (expected arrival) · old stock runs out at #${line.runout_batch_no ?? "–"}${line.runout_date ? ` on ${line.runout_date}` : ""} · ${line.days_of_cover} days of cover`}</dd>
              <dt className="muted small">Scenario 0</dt>
              <dd className="mono small">{`expected scrap ${num(line.expected_scrap_units)} units (${usd(line.expected_scrap_usd)}) · ${line.expected_stopped_hours} stoppage hours`}</dd>
              <dt className="muted small">All scenarios</dt>
              <dd className="mono small">{`${line.zero_stoppage}/${line.scenarios} with zero stoppage · ${num(line.moves)} moves in ${line.moved_scenarios} scenarios · final #${line.final_min ?? "–"}${line.final_max !== line.final_min ? `–#${line.final_max}` : ""}`}</dd>
            </dl>

            {error ? (
              <p className="small runs__err">{`${error}. The API keeps the full records of its latest run only: run usecase.yaml again.`}</p>
            ) : !detail ? (
              <p className="small muted">Loading the scenarios…</p>
            ) : (
              <>
                <div className="eco-plan__pick">
                  <label className="small muted" htmlFor="eco-scenario">
                    Scenario
                  </label>
                  <select id="eco-scenario" className="eco-select" value={scenario ?? ""} onChange={(e) => setScenario(Number(e.target.value))}>
                    {[...detail.finals]
                      .sort((a, b) => a.scenario_id - b.scenario_id)
                      .map((f) => (
                        <option key={f.scenario_id} value={f.scenario_id}>
                          {`Scenario ${f.scenario_id}${f.scenario_id === 0 ? " · normal" : ""} · ${f.moves} moves${f.stopped_batches ? ` · ${f.stopped_batches} stopped` : ""}`}
                        </option>
                      ))}
                  </select>
                  <span className="mono small">{`#${planned ?? "–"} → ${switchAt != null ? `#${switchAt}` : "never"}`}</span>
                  {final && <span className={`small mono ${final.stopped_batches ? "runs__err" : "runs__ok"}`}>{final.stopped_batches ? `${final.stopped_batches} batches stopped · ${final.stopped_hours} h` : "no stoppage"}</span>}
                  {cut != null && <Badge tone="warning">what-if: rolled back</Badge>}
                </div>
                {checks.length > 0 && <p className="small runs__err">{checks.map((c) => `${c.date}: ${c.check} (${c.action})`).join(" · ")}</p>}
                {moves.length ? (
                  <table className="eco-table eco-table--compact">
                    <thead>
                      <tr>
                        <th scope="col">Date</th>
                        <th scope="col" className="num">From</th>
                        <th scope="col" className="num">To</th>
                        <th scope="col" className="num">Batches</th>
                        <th scope="col">Rollback</th>
                      </tr>
                    </thead>
                    <tbody>
                      {moves.map((m, i) => {
                        const undone = cut != null && i >= cut;
                        return (
                          <tr key={i} data-rolled={undone || undefined}>
                            <td className="mono small">{m.date}</td>
                            <td className="num mono">{m.from_batch == null ? "none" : `#${m.from_batch}`}</td>
                            <td className="num mono">{`#${m.to_batch}`}</td>
                            <td className="num mono small">{m.from_batch == null ? "–" : Math.abs(m.to_batch - m.from_batch)}</td>
                            <td>
                              {undone ? (
                                <span className="muted small">undone</span>
                              ) : (
                                <Button variant="ghost" size="sm" icon={<Icon icon={RotateCcwIcon} />} onClick={() => scenario != null && setRolled((r) => ({ ...r, [scenario]: i }))} title="What-if: undo this move and every later one">
                                  Roll back to here
                                </Button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                ) : (
                  <p className="small muted">No moves in this scenario: re-planning kept the plan made before day 1.</p>
                )}
                {cut != null && (
                  <Button variant="ghost" size="sm" onClick={() => scenario != null && setRolled((r) => ({ ...Object.fromEntries(Object.entries(r).filter(([k]) => Number(k) !== scenario)) }))}>
                    Undo the rollback
                  </Button>
                )}
                <Insight>Every move is recorded (kpi.switch_moves): rolling back to a move restores the switch point it moved from. This is a what-if on the recorded moves; nothing is changed or re-run.</Insight>
              </>
            )}
            <span className="report__froms">
              <From node={node("plan_switchover")} onShowStep={onShowStep} label="Planned by" />
              <From node={node("replan_switchover")} onShowStep={onShowStep} label="Re-planned by" />
              <From node={node("check_switch_limits")} onShowStep={onShowStep} label="Checked by" />
            </span>
          </CardContent>
        </Card>
      )}
    </section>
  );
}
