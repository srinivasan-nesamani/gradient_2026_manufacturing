/*
 * Switchover: statement 4's loop on one page, for the production planner and the engineering change coordinator.
 *
 * - The pass test, as research/eval.py computes it.
 * - The discontinuation events, each with its tagged cases (multi_level, recert, late_substitute, quality_hold, same_line).
 * - For the picked event: what it hits (products and their BOM level, lines, plants), the substitute shortlist ranked by
 *   cost then lead time (+ recert days) then part_id, and every rejected near-miss with the one spec it fails.
 * - The engineer's approval, once per event. Only then is the switch point tuned, with no one watching.
 * - Each affected line's switch plan, replayed day by day on a scenario under a policy, with the move log: every move
 *   is checked against the limits and can be rolled back.
 * - The research question (fixed rule · optimise once · re-plan daily) and what goes to the outbox (dry run).
 *
 * Sample data (src/data/eco-mock.ts) and a front-end replay of the simulation rules (src/lib/switchSim.ts). Each part
 * names the step on the canvas that makes it.
 */
import { Fragment, useMemo, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { SegmentedControl } from "@/components/ui/segmented-control";
import { events as allEvents, passTest, research, scenarios, tagHint, type EcoEvent, type EventStatus } from "@/data/eco-mock";
import type { FlowNode, Graph } from "@/lib/flow";
import {
  AlertIcon,
  CalendarClockIcon,
  CircleCheckIcon,
  DownloadIcon,
  FileCogIcon,
  FlaskIcon,
  InboxIcon,
  NetworkIcon,
  ReplaceIcon,
  RotateCcwIcon,
  RulerIcon,
  SparklesIcon,
  UserCheckIcon,
  XIcon,
} from "@/lib/icons";
import { checkMoves, dateOf, planFor, policyLabel, simulate, usableStart, actualArrival, type Policy } from "@/lib/switchSim";
import { Insight, SectionLabel, TileIcon } from "./Dashboard";
import { Icon } from "./Icon";
import { LiveWhereUsed } from "./LiveWhereUsed";

const money = (v: number) => (v >= 1e3 ? `$${(v / 1e3).toFixed(1)}K` : `$${v.toFixed(2)}`);
const n0 = (v: number) => new Intl.NumberFormat("en").format(Math.round(v));

/** A link to the step on the canvas that makes this part */
function From({ node, onShowStep, label = "From" }: { node?: FlowNode; onShowStep: (id: string) => void; label?: string }) {
  if (!node) return null;
  return (
    <button type="button" className="report__from small" onClick={() => onShowStep(node.id)} title="Show this step on the canvas">
      <span className="muted">{label}</span> {node.title}
    </button>
  );
}

const statusBadge: Record<EventStatus | "rejected", { tone: "warning" | "success" | "neutral" | "danger"; text: string }> = {
  awaiting: { tone: "warning", text: "Awaiting approval" },
  approved: { tone: "success", text: "Approved" },
  none: { tone: "neutral", text: "None qualifies" },
  rejected: { tone: "danger", text: "Rejected" },
};

/** The results.json records this page shows, for the Export button */
function resultsOf(events: EcoEvent[], status: Record<string, EventStatus | "rejected">) {
  const normal = scenarios[0];
  return {
    statement: 4,
    records: {
      events: events.map((e) => ({
        event_id: e.id,
        substitute: e.substitute,
        needs_recert: e.needsRecert,
        rejected: e.rejected.map((r) => ({ part_id: r.part, failed_spec: r.failed })),
        evidence: [{ source: "parts_catalogue.csv", id: e.substitute ?? e.rejected[0]?.part ?? e.part, quote: e.shortlist[0]?.spec ?? e.rejected[0]?.spec ?? null }],
        status: status[e.id],
      })),
      switches: events.flatMap((e) =>
        e.substitute
          ? e.lines.flatMap((l) =>
              scenarios.map((s) => {
                const p = planFor("replan_daily", e, l, s, normal);
                return { event_id: e.id, line_id: l.line, scenario_id: s.id, switch_batch_no: p.switchAt == null ? null : l.firstBatch + p.switchAt, moves: p.moves.map((m) => ({ date: m.date, from_batch: m.from == null ? null : l.firstBatch + m.from, to_batch: l.firstBatch + m.to })) };
              }),
            )
          : [],
      ),
    },
    note: "Sample figures from the Studio's Switchover page (4 of the 50 scenarios).",
  };
}

export function SwitchoverView({ graph, onShowStep }: { graph: Graph; onShowStep: (id: string) => void }) {
  const [eventId, setEventId] = useState(allEvents[0].id);
  const [status, setStatus] = useState<Record<string, EventStatus | "rejected">>(() => Object.fromEntries(allEvents.map((e) => [e.id, e.status])));
  const ev = allEvents.find((e) => e.id === eventId) ?? allEvents[0];
  const [lineId, setLineId] = useState<string>(ev.lines[0]?.line ?? "");
  const [scenarioId, setScenarioId] = useState<string>("27");
  const [policy, setPolicy] = useState<Policy>("replan_daily");
  /** Rolled-back moves, per event · line · scenario: the index of the earliest one rolled back */
  const [rollback, setRollback] = useState<Record<string, number>>({});

  const line = ev.lines.find((l) => l.line === lineId) ?? ev.lines[0];
  const scenario = scenarios.find((s) => String(s.id) === scenarioId) ?? scenarios[0];
  const normal = scenarios[0];
  const st = status[ev.id];
  const approved = st === "approved";
  const key = `${ev.id}|${line?.line}|${scenario.id}`;

  const byType = (t: string) => graph.nodes.find((n) => n.type === t && !n.off);
  const node = {
    trace: byType("trace_where_used"),
    match: byType("match_hard_specs"),
    agent: byType("choose_substitute"),
    approve: byType("substitute_approval") ?? graph.nodes.find((n) => n.type === "approval"),
    plan: byType("plan_switchover"),
    replan: byType("replan_switchover"),
    limits: byType("check_switch_limits"),
    notice: byType("draft_change_notice"),
    po: byType("draft_purchase_order"),
  };

  const plan = useMemo(() => {
    if (!line) return null;
    const p = planFor(policy, ev, line, scenario, normal);
    const cut = rollback[key];
    const moves = p.moves.map((m, i) => ({ ...m, rolledBack: cut != null && i >= cut }));
    const live = moves.filter((m) => !m.rolledBack);
    const switchAt = policy === "replan_daily" ? (cut != null ? (p.moves[cut]?.from ?? p.switchAt) : p.switchAt) : p.switchAt;
    const sim = simulate(ev, line, scenario, switchAt);
    const outOfStock = simulate(ev, line, scenario, null).cells.indexOf("stopped");
    return { switchAt, moves: checkMoves(moves, line), live, sim, outOfStock };
  }, [ev, line, scenario, normal, policy, rollback, key]);

  /** The three policies on this line, across the showcase scenarios */
  const compare = useMemo(() => {
    if (!line) return [];
    return (["fixed_rule", "plan_once", "replan_daily"] as Policy[]).map((p) => {
      const rows = scenarios.map((s) => {
        const r = simulate(ev, line, s, planFor(p, ev, line, s, normal).switchAt);
        return { s, scrap: r.scrap, hours: r.stoppageHours };
      });
      return { policy: p, rows, scrap: rows.reduce((a, r) => a + r.scrap, 0), hours: rows.reduce((a, r) => a + r.hours, 0) };
    });
  }, [ev, line, normal]);

  const pick = (id: string) => {
    const next = allEvents.find((e) => e.id === id)!;
    setEventId(id);
    setLineId(next.lines[0]?.line ?? "");
  };

  const exportResults = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(resultsOf(allEvents, status), null, 2)], { type: "application/json" }));
    const a = document.createElement("a");
    a.href = url;
    a.download = "results.sample.json";
    a.click();
    URL.revokeObjectURL(url);
  };

  const awaiting = allEvents.filter((e) => status[e.id] === "awaiting").length;
  const outbox = allEvents.filter((e) => status[e.id] === "approved" && e.substitute);
  const maxScrap = Math.max(...research.map((r) => r.scrap));
  const maxHours = Math.max(...research.map((r) => r.stoppage));

  return (
    <ScrollArea className="view" fade>
      <div className="view__inner report eco">
        <header className="view__head">
          <div className="view__title">
            <h1>
              <TileIcon icon={ReplaceIcon} />
              Switchover
            </h1>
            <p className="muted small">Engineering change · a supplier stops making a part: choose the substitute, plan the switch, keep tuning it</p>
          </div>
          <div className="view__actions">
            {awaiting > 0 && <Badge tone="warning">{`${awaiting} waiting for the engineer`}</Badge>}
            <Button variant="secondary" size="sm" icon={<Icon icon={DownloadIcon} />} onClick={exportResults}>
              Export results.json
            </Button>
          </div>
        </header>

        <div className="view__note" role="note">
          <Badge tone="info">Preview</Badge>
          <span className="small">"From usecase.yaml" is the real output of every block in usecase.yaml, from choosing the substitute to the drafts. The sections after it are an interactive sample to explore policies and rollback by hand: sample events replayed with the statement's simulation rules. Dry run: change notices and purchase orders are planned, never sent.</span>
        </div>

        <LiveWhereUsed />

        {/* ---------- Pass test ---------- */}
        <section className="report__section" aria-labelledby="eco-pass">
          <SectionLabel id="eco-pass" aside="As research/eval.py computes it on the last run">Pass test</SectionLabel>
          <ul className="eco-pass">
            {passTest.map((p) => (
              <li key={p.label} className="eco-pass__item">
                <Icon icon={p.ok ? CircleCheckIcon : AlertIcon} size={16} className={p.ok ? "runs__ok" : "runs__err"} />
                <span className="eco-pass__value mono">{p.value}</span>
                <span className="small">{p.label}</span>
                <span className="muted small">{`Needs ${p.need}`}</span>
              </li>
            ))}
          </ul>
        </section>

        {/* ---------- Events ---------- */}
        <section className="report__section" aria-labelledby="eco-events">
          <SectionLabel id="eco-events" aside="Pick one to see its substitute and switch plan">Discontinuation events</SectionLabel>
          <div className="g12">
            <Card className="span-5">
              <CardHeader icon={<TileIcon icon={FileCogIcon} />} title={`${allEvents.length} events`} description="From discontinuations.csv" titleAs="h3" />
              <CardContent>
                <ul className="eco-events" role="listbox" aria-label="Discontinuation events">
                  {allEvents.map((e) => {
                    const b = statusBadge[status[e.id]];
                    return (
                      <li key={e.id}>
                        <button type="button" role="option" aria-selected={e.id === ev.id} className="eco-events__item" onClick={() => pick(e.id)}>
                          <span className="eco-events__top">
                            <span className="mono eco-events__id">{e.id}</span>
                            <span className="small">{`${e.part} · ${e.family}`}</span>
                            <Badge tone={b.tone} dot>{b.text}</Badge>
                          </span>
                          <span className="eco-events__meta small muted">
                            {e.substitute ? `→ ${e.substitute}${e.needsRecert ? " (recert)" : ""}` : "no substitute"} · {`${e.lines.length} line${e.lines.length === 1 ? "" : "s"}`} · notice {e.notice}
                          </span>
                          {e.tags.length > 0 && (
                            <span className="eco-tags">
                              {e.tags.map((t) => (
                                <span key={t} className="eco-tag mono" title={tagHint[t]}>{t}</span>
                              ))}
                            </span>
                          )}
                        </button>
                      </li>
                    );
                  })}
                </ul>
              </CardContent>
            </Card>

            <Card className="span-7">
              <CardHeader
                icon={<TileIcon icon={NetworkIcon} active />}
                title={`${ev.id} · ${ev.part} discontinued`}
                description={`${ev.family} · old unit cost ${money(ev.oldUnitCost)}`}
                titleAs="h3"
                action={<Badge tone={statusBadge[st].tone} dot>{statusBadge[st].text}</Badge>}
              />
              <CardContent className="report__fill">
                <dl className="report__facts">
                  <dt className="muted small">Notice date</dt>
                  <dd className="mono">{ev.notice}</dd>
                  <dt className="muted small">Last delivery</dt>
                  <dd className="mono">{ev.lastDelivery}</dd>
                  <dt className="muted small">Where used</dt>
                  <dd>
                    <span className="eco-chips">
                      {ev.products.map((p) => (
                        <span key={p.id} className="eco-chip small" title={`Certifications: ${p.certs.join(", ")}`}>
                          <span className="mono">{p.id}</span>
                          <span className="muted">{`level ${p.depth} · ${p.usePerUnit} per unit`}</span>
                        </span>
                      ))}
                    </span>
                  </dd>
                  <dt className="muted small">Affected lines</dt>
                  <dd>
                    {ev.lines.length ? (
                      <span className="eco-chips">
                        {ev.lines.map((l) => (
                          <span key={l.line} className="eco-chip small">
                            <span className="mono">{l.line}</span>
                            <span className="muted">{l.plant}</span>
                          </span>
                        ))}
                      </span>
                    ) : (
                      <span className="muted">Left out of scrap and stoppage: nothing qualifies</span>
                    )}
                  </dd>
                  <dt className="muted small">Cases</dt>
                  <dd>
                    {ev.tags.length ? (
                      <ul className="eco-taglist">
                        {ev.tags.map((t) => (
                          <li key={t} className="small">
                            <span className="eco-tag mono">{t}</span> {tagHint[t]}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <span className="muted small">None tagged</span>
                    )}
                  </dd>
                </dl>
                <From node={node.trace} onShowStep={onShowStep} label="Traced by" />
              </CardContent>
            </Card>
          </div>
        </section>

        {/* ---------- Substitute ---------- */}
        <section className="report__section" aria-labelledby="eco-sub">
          <SectionLabel id="eco-sub" aside={`Hard-spec rule on ${ev.checked} active candidates · ranked by unit_cost, then lead time + recert days, then part_id`}>
            Substitute
          </SectionLabel>
          <div className="g12">
            <Card className="span-7">
              <CardHeader icon={<TileIcon icon={RulerIcon} />} title={ev.shortlist.length ? `Shortlist · ${ev.shortlist.length} qualifying` : "No part qualifies"} titleAs="h3" />
              <CardContent className="report__fill">
                {ev.shortlist.length ? (
                  <table className="eco-table">
                    <thead>
                      <tr>
                        <th scope="col">#</th>
                        <th scope="col">Part</th>
                        <th scope="col" className="num">Unit cost</th>
                        <th scope="col" className="num">Lead time</th>
                        <th scope="col">Why</th>
                      </tr>
                    </thead>
                    <tbody>
                      {ev.shortlist.map((c, i) => (
                        <tr key={c.part} data-first={i === 0 || undefined}>
                          <td className="mono">{i + 1}</td>
                          <td>
                            <span className="mono">{c.part}</span>
                            <span className="muted small eco-sub">{c.supplier}</span>
                            {c.freeForm && (
                              <Badge tone="purple" icon={SparklesIcon}>
                                read by agent
                              </Badge>
                            )}
                          </td>
                          <td className="num mono">{money(c.unitCost)}</td>
                          <td className="num mono">
                            {c.recert ? `${c.leadDays} + 30 d` : `${c.leadDays} d`}
                            {c.recert && <span className="muted small eco-sub">needs recert</span>}
                          </td>
                          <td className="small">
                            {c.reason}
                            <span className="muted eco-quote">“{c.spec}”</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                ) : (
                  <p className="small">Every active part fails at least one hard spec. The agent reports “none qualifies” and stops; the event is left out of scrap and stoppage.</p>
                )}
                <Insight>{ev.agentNote}</Insight>
                <span className="report__froms">
                  <From node={node.match} onShowStep={onShowStep} label="Checked by" />
                  <From node={node.agent} onShowStep={onShowStep} label="Ranked by" />
                </span>
              </CardContent>
            </Card>

            <Card className="span-5">
              <CardHeader icon={<TileIcon icon={XIcon} />} title="Rejected near-misses" description="Each fails exactly one hard spec" titleAs="h3" />
              <CardContent className="report__fill">
                <ul className="eco-rejects">
                  {ev.rejected.map((r) => (
                    <li key={r.part}>
                      <span className="eco-rejects__head">
                        <span className="mono">{r.part}</span>
                        <Badge tone="danger">{`fails ${r.failed}`}</Badge>
                      </span>
                      <span className="small">{r.why}</span>
                      <span className="muted small eco-quote">“{r.spec}”</span>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>

            {ev.substitute && (
              <Card className="span-12 eco-approve" data-state={st}>
                <CardHeader
                  icon={<TileIcon icon={UserCheckIcon} active={st === "awaiting"} />}
                  title={st === "approved" ? `${ev.substitute} approved` : st === "rejected" ? `${ev.substitute} rejected` : `Approve ${ev.substitute} for ${ev.part}?`}
                  description={
                    st === "approved"
                      ? "Approved once. From here the switch point is tuned with no one watching, within the limits, and every move is recorded."
                      : st === "rejected"
                        ? "Back to Choose with the reason: the next qualifying part is offered, or none."
                        : `The engineer approves the substitute once per event${ev.needsRecert ? "; it needs re-certification, which adds 30 days to its lead time" : ""}. Nothing is planned or ordered before that.`
                  }
                  titleAs="h3"
                  action={
                    st === "awaiting" ? (
                      <span className="eco-approve__actions">
                        <Button variant="secondary" size="sm" onClick={() => setStatus((s) => ({ ...s, [ev.id]: "rejected" }))}>
                          Reject
                        </Button>
                        <Button variant="primary" size="sm" icon={<Icon icon={CircleCheckIcon} />} onClick={() => setStatus((s) => ({ ...s, [ev.id]: "approved" }))}>
                          Approve
                        </Button>
                      </span>
                    ) : (
                      <Button variant="ghost" size="sm" icon={<Icon icon={RotateCcwIcon} />} onClick={() => setStatus((s) => ({ ...s, [ev.id]: "awaiting" }))}>
                        Undo
                      </Button>
                    )
                  }
                />
                <CardContent>
                  <From node={node.approve} onShowStep={onShowStep} label="Approved in" />
                </CardContent>
              </Card>
            )}
          </div>
        </section>

        {/* ---------- Switch plan ---------- */}
        {line && plan && (
          <section className="report__section" aria-labelledby="eco-plan">
            <SectionLabel id="eco-plan" aside="Moves at most 3 batches a day · never before the first batch on or after expected arrival">
              Switch plan
            </SectionLabel>
            {!approved && (
              <div className="alert" data-tone="attention" role="status">
                <Icon icon={AlertIcon} size={16} className="alert__icon" />
                <div className="alert__body">
                  <h3 className="alert__title">Proposed only</h3>
                  <span className="small">The switch point is tuned only after the engineer approves {ev.substitute}. This is what it would do.</span>
                </div>
              </div>
            )}
            <div className="eco-controls">
              {ev.lines.length > 1 && (
                <SegmentedControl<string> aria-label="Line" size="sm" value={line.line} onChange={setLineId} options={ev.lines.map((l) => ({ value: l.line, label: l.line }))} />
              )}
              <SegmentedControl<string> aria-label="Scenario" size="sm" value={scenarioId} onChange={setScenarioId} options={scenarios.map((s) => ({ value: String(s.id), label: `S${s.id}` }))} />
              <SegmentedControl<Policy>
                aria-label="Policy"
                size="sm"
                value={policy}
                onChange={setPolicy}
                options={(["fixed_rule", "plan_once", "replan_daily"] as Policy[]).map((p) => ({ value: p, label: policyLabel[p] }))}
              />
            </div>

            <Card className="eco-timeline-card">
              <CardHeader
                icon={<TileIcon icon={CalendarClockIcon} active={approved} />}
                title={`${line.line} · ${line.plant}`}
                description={`${scenario.label}${ev.tags.includes("late_substitute") && scenario.delay ? ` · substitute ${scenario.delay} batches late` : ""} · ${policyLabel[policy]}`}
                titleAs="h3"
                action={
                  <span className="eco-kpis">
                    <span>
                      <span className="muted small">Switch batch</span>
                      <strong className="mono">{plan.switchAt == null ? "never" : `#${line.firstBatch + plan.switchAt}`}</strong>
                    </span>
                    <span>
                      <span className="muted small">Scrap</span>
                      <strong className={`mono ${plan.sim.scrap > 0 ? "runs__err" : "runs__ok"}`}>{money(plan.sim.scrap)}</strong>
                    </span>
                    <span>
                      <span className="muted small">Stoppage</span>
                      <strong className={`mono ${plan.sim.stoppageHours > 0 ? "runs__err" : "runs__ok"}`}>{`${plan.sim.stoppageHours} h`}</strong>
                    </span>
                  </span>
                }
              />
              <CardContent className="report__fill">
                <div className="eco-timeline" style={{ ["--n" as string]: line.batches }}>
                  <div className="eco-timeline__marks" aria-hidden>
                    <span className="eco-mark" data-mark="order" style={{ left: `${(line.onOrderAt / line.batches) * 100}%` }}>on_order in</span>
                    <span className="eco-mark" data-mark="arrival" style={{ left: `${(line.arrivalAt / line.batches) * 100}%` }}>expected arrival</span>
                    {actualArrival(ev, line, scenario) !== line.arrivalAt && (
                      <span className="eco-mark" data-mark="late" style={{ left: `${(actualArrival(ev, line, scenario) / line.batches) * 100}%` }}>actual arrival</span>
                    )}
                    {plan.switchAt != null && (
                      <span className="eco-mark" data-mark="switch" style={{ left: `${(plan.switchAt / line.batches) * 100}%` }}>switch</span>
                    )}
                  </div>
                  <ol className="eco-timeline__cells" aria-label={`Batches on ${line.line}: which part each uses`}>
                    {plan.sim.cells.map((c, i) => (
                      <li key={i} className="eco-cell" data-cell={c} data-floor={i === line.arrivalAt || undefined} title={`Batch #${line.firstBatch + i} · ${dateOf(ev, i)} · ${c === "old" ? `old part (${n0(plan.sim.startStock[i])} usable at start)` : c === "sub" ? "substitute" : "stopped"}`} />
                    ))}
                  </ol>
                  <div className="eco-timeline__axis small muted" aria-hidden>
                    <span>{`#${line.firstBatch} · ${dateOf(ev, 0)}`}</span>
                    <span>{`#${line.firstBatch + line.batches - 1} · ${dateOf(ev, line.batches - 1)}`}</span>
                  </div>
                </div>
                <div className="eco-legend small">
                  <span><i data-cell="old" />Old part</span>
                  <span><i data-cell="sub" />Substitute</span>
                  <span><i data-cell="stopped" />Stopped batch</span>
                  <span className="muted">{`Usable at start ${n0(usableStart(line))} (on hand ${n0(line.onHand)}${line.qualityHold ? ` − ${n0(line.qualityHold)} on quality hold` : ""}) · safety ${n0(line.safety)} · +${n0(line.onOrder)} on order`}</span>
                </div>
                <Insight>
                  {plan.sim.stopped
                    ? `${plan.sim.stopped} batch${plan.sim.stopped === 1 ? "" : "es"} stopped (${plan.sim.stoppageHours} h): ${plan.switchAt == null ? "the line never switches and runs out of the old part" : plan.sim.cells.slice(0, plan.switchAt).includes("stopped") ? "the old part ran out before the switch" : "the substitute wasn't there yet at the switch"}.`
                    : plan.sim.scrap > 0
                      ? `No stoppage; ${n0(plan.sim.leftover)} old parts are left at the end and become scrap (${money(plan.sim.scrap)}).`
                      : `No stoppage and no scrap: the switch uses up the old stock.`}
                  {plan.outOfStock >= 0 ? ` Without a switch the old part runs out at batch #${line.firstBatch + plan.outOfStock}.` : ""}
                </Insight>
                <span className="report__froms">
                  <From node={node.plan} onShowStep={onShowStep} label="Planned by" />
                  <From node={node.replan} onShowStep={onShowStep} label="Re-planned by" />
                </span>
              </CardContent>
            </Card>

            <div className="g12">
              <Card className="span-7">
                <CardHeader
                  icon={<TileIcon icon={RotateCcwIcon} />}
                  title="Move log"
                  description={policy === "replan_daily" ? "Every move is recorded and checked against the limits. Rolling one back undoes it and every move after it." : "Only re-planning moves the switch point; the plan made before day 1 is not a move."}
                  titleAs="h3"
                />
                <CardContent className="report__fill">
                  {plan.moves.length ? (
                    <table className="eco-table">
                      <thead>
                        <tr>
                          <th scope="col">Date</th>
                          <th scope="col">Batch</th>
                          <th scope="col" className="num">Day total</th>
                          <th scope="col">Why (data dated before the move)</th>
                          <th scope="col" />
                        </tr>
                      </thead>
                      <tbody>
                        {plan.moves.map((m, i) => (
                          <tr key={`${m.day}-${i}`} data-rolled={m.rolledBack || undefined}>
                            <td className="mono">{m.date}</td>
                            <td className="mono">{`#${m.from == null ? "–" : line.firstBatch + m.from} → #${line.firstBatch + m.to}`}</td>
                            <td className="num">
                              <Badge tone={m.rolledBack ? "neutral" : m.ok ? "success" : "danger"}>{m.rolledBack ? "rolled back" : `${m.dayTotal} / 3`}</Badge>
                            </td>
                            <td className="small">{m.reason}</td>
                            <td className="num">
                              {m.rolledBack ? (
                                i === rollback[key] && (
                                  <Button variant="ghost" size="sm" onClick={() => setRollback((r) => { const { [key]: _, ...rest } = r; return rest; })}>
                                    Restore
                                  </Button>
                                )
                              ) : (
                                <Button variant="ghost" size="sm" icon={<Icon icon={RotateCcwIcon} />} onClick={() => setRollback((r) => ({ ...r, [key]: i }))} disabled={!approved}>
                                  Roll back
                                </Button>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  ) : (
                    <p className="muted small">{policy === "replan_daily" ? "No moves: the plan held on this scenario." : `${policyLabel[policy]} never moves the switch point.`}</p>
                  )}
                  <From node={node.limits} onShowStep={onShowStep} label="Limits checked by" />
                </CardContent>
              </Card>

              <Card className="span-5">
                <CardHeader icon={<TileIcon icon={FlaskIcon} />} title={`Policies on ${line.line}`} description={`Scrap · stoppage over the ${scenarios.length} sample scenarios`} titleAs="h3" />
                <CardContent className="report__fill">
                  <table className="eco-table eco-table--compact">
                    <thead>
                      <tr>
                        <th scope="col">Policy</th>
                        {scenarios.map((s) => (
                          <th key={s.id} scope="col" className="num">{`S${s.id}`}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {compare.map((c) => (
                        <tr key={c.policy} data-first={c.policy === policy || undefined}>
                          <th scope="row" className="small">{policyLabel[c.policy]}</th>
                          {c.rows.map((r) => (
                            <td key={r.s.id} className="num mono small">
                              <span className={r.hours ? "runs__err" : undefined}>{`${r.hours} h`}</span>
                              <span className="muted eco-sub">{money(r.scrap)}</span>
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </CardContent>
              </Card>
            </div>
          </section>
        )}

        {/* ---------- Research ---------- */}
        <section className="report__section" aria-labelledby="eco-research">
          <SectionLabel id="eco-research" aside="All 10 events × 50 scenarios, the same data for each method">How should the switch be planned?</SectionLabel>
          <Card>
            <CardHeader icon={<TileIcon icon={FlaskIcon} active />} title="Research comparison" description="Scrap value and stoppage hours for each method" titleAs="h3" />
            <CardContent className="report__fill">
              <ul className="eco-research">
                {research.map((r) => (
                  <li key={r.id} className="eco-research__row">
                    <span className="eco-research__label">
                      <strong className="small">{r.label}</strong>
                      <span className="muted small">{r.note}</span>
                    </span>
                    <span className="eco-research__bars">
                      <span className="eco-research__bar">
                        <span className="muted small">Scrap</span>
                        <span className="report__bar-track">
                          <span className="report__bar" style={{ width: `${(r.scrap / maxScrap) * 100}%` }} />
                        </span>
                        <span className="mono small">{money(r.scrap)}</span>
                      </span>
                      <span className="eco-research__bar">
                        <span className="muted small">Stoppage</span>
                        <span className="report__bar-track">
                          <span className="report__bar" style={{ width: `${(r.stoppage / maxHours) * 100}%` }} />
                        </span>
                        <span className="mono small">{`${r.stoppage} h`}</span>
                      </span>
                    </span>
                    <span className="mono small">{`${Math.round(r.zeroPairs * 100)}% pairs`}</span>
                  </li>
                ))}
              </ul>
              <Insight>
                {`Decision: re-plan every day. Its scrap is ${Math.round((research[2].scrap / research[0].scrap) * 100)}% of the fixed rule's (the pass test allows 50%), and ${Math.round(research[2].zeroPairs * 100)}% of scenario × line pairs have no stoppage (90% needed).`}
              </Insight>
            </CardContent>
          </Card>
        </section>

        {/* ---------- Outbox ---------- */}
        <section className="report__section" aria-labelledby="eco-outbox">
          <SectionLabel id="eco-outbox" aside="Dry run: written to the outbox folder, never sent">Issue updates</SectionLabel>
          <Card>
            <CardHeader icon={<TileIcon icon={InboxIcon} />} title={`${outbox.reduce((a, e) => a + e.lines.length, 0)} change notices · ${outbox.length} purchase orders`} description="Only for approved substitutes" titleAs="h3" />
            <CardContent className="report__fill">
              {outbox.length ? (
                <ul className="eco-outbox">
                  {outbox.map((e) => (
                    <Fragment key={e.id}>
                      {e.lines.map((l) => (
                        <li key={`${e.id}-${l.line}`} className="small">
                          <span className="mono">{`outbox/${e.id}/change_notice_${l.line}.md`}</span>
                          <span className="muted">{`${l.line} switches from ${e.part} to ${e.substitute} at batch #${l.firstBatch + (planFor("plan_once", e, l, scenarios[0], scenarios[0]).switchAt ?? 0)}`}</span>
                        </li>
                      ))}
                      <li className="small">
                        <span className="mono">{`outbox/${e.id}/po_${e.substitute}.md`}</span>
                        <span className="muted">{`${e.substitute} from ${e.shortlist[0]?.supplier}, ordered on ${e.notice}`}</span>
                      </li>
                    </Fragment>
                  ))}
                </ul>
              ) : (
                <p className="muted small">Nothing yet: approve a substitute first.</p>
              )}
              <span className="report__froms">
                <From node={node.notice} onShowStep={onShowStep} label="Notices by" />
                <From node={node.po} onShowStep={onShowStep} label="Orders by" />
              </span>
            </CardContent>
          </Card>
        </section>
      </div>
    </ScrollArea>
  );
}
