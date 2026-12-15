/*
 * The Switchover page's live part: what usecase/usecase.yaml's ready blocks produce on the repo's data, through the
 * Studio API. It fills from the latest real test run, or from Run usecase.yaml here.
 *
 * - One figure per ready block: load_data's clean tables, explode_bom's BOM, build_plant_graph's graph,
 *   trace_where_used's affected batches, screen_untrusted_text's guard, read_spec_text's parsed specs, and
 *   match_hard_specs's substitutes.
 * - Where-used: each discontinued part with the products that use it (BOM level), lines, batches and certifications.
 * - Substitutes: each event's top choice ranked by cost, lead time + recert and part_id, the near-misses with the one
 *   spec they fail, and the candidates the rules couldn't read (free-form text, for the agent).
 *
 * A figure only shows when its block is in usecase.yaml, so adding a block lights up its part without a code change.
 */
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { listStats, runUsecase, useBackend, type ChosenEvent, type EventMatch, type WhereUsedEvent } from "@/lib/api";
import { AlertIcon, NetworkIcon, PlayIcon, RulerIcon } from "@/lib/icons";
import { Insight, SectionLabel, TileIcon } from "./Dashboard";
import { Icon } from "./Icon";
import { LiveLeftoverReuse, reuseRows } from "./LiveLeftoverReuse";
import { LiveSwitchPlans } from "./LiveSwitchPlans";

const num = (v: unknown) => (typeof v === "number" ? new Intl.NumberFormat("en").format(v) : "–");
const money = (v: string) => `$${Number(v).toFixed(2)}`;
type Out = Record<string, unknown> | undefined;

function Stat({ value, label, detail, tone }: { value: string; label: string; detail: string; tone?: "ok" | "warn" }) {
  return (
    <li className="eco-pass__item">
      <span className={`eco-pass__value mono ${tone === "warn" ? "runs__err" : ""}`}>{value}</span>
      <span className="small">{label}</span>
      <span className="muted small">{detail}</span>
    </li>
  );
}

export function LiveWhereUsed() {
  const b = useBackend();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const job = b.lastJob;
  const out = job?.outputs ?? {};
  // Outputs are keyed by step id; find each by its block, so renaming a step in usecase.yaml doesn't break it
  const has = (block: string) => block in b.blocks;
  const of = (block: string): Out => out[b.blocks[block]?.step_id ?? ""] as Out;
  const loaded = of("load_data");
  const bom = of("explode_bom");
  const graph = of("build_plant_graph") as { node_counts?: Record<string, number>; edge_counts?: Record<string, number> } | undefined;
  const where = of("trace_where_used") as { events?: WhereUsedEvent[]; affected_batch_rows?: number; problem_count?: number } | undefined;
  const screen = of("screen_untrusted_text") as { checked?: number; flagged?: number; segments_removed?: number; flagged_part_ids?: string[] } | undefined;
  const specs = of("read_spec_text") as { specs?: unknown } | undefined;
  const match = of("match_hard_specs") as { events?: EventMatch[] } | undefined;
  const choose = of("choose_substitute") as { events?: ChosenEvent[]; needs_person?: number } | undefined;
  const check = of("check_switch_limits") as { events?: ChosenEvent[]; checked?: number; broken?: number; fixed?: number; to_person?: number } | undefined;
  const prepare = of("prepare_drafts") as { waiting_for_person?: string[]; no_substitute?: string[] } | undefined;
  const notices = (of("draft_change_notice") as { notices?: string[] } | undefined)?.notices;
  const orders = (of("draft_purchase_order") as { orders?: string[] } | undefined)?.orders;
  const reuseOut = of("recommend_leftover_stock_reuse");
  const reuse = reuseRows(reuseOut);
  // Confirmed transfer routes are a step input in usecase.yaml (not a setting); without any the block can't recommend
  const reuseStep = b.usecase?.steps.find((s) => s.block === "recommend_leftover_stock_reuse");
  const routes = Array.isArray(reuseStep?.inputs?.transfer_routes) ? reuseStep.inputs.transfer_routes.length : 0;
  const lines = job?.digest?.lines ?? [];
  // The decision per event: after the limit check when it ran (a substitute that didn't pass goes to a person)
  const decided = check?.events ?? choose?.events ?? [];
  const decisionOf = (id: string) => decided.find((d) => d.event_id === id);
  const pairs = lines.reduce((t, l) => t + l.scenarios, 0);
  const zeroStop = lines.reduce((t, l) => t + l.zero_stoppage, 0);
  const scrapUsd = lines.reduce((t, l) => t + Number(l.expected_scrap_usd), 0);

  const events = where?.events ?? [];
  const matches = match?.events ?? [];
  const sum = (r?: Record<string, number>) => Object.values(r ?? {}).reduce((t, x) => t + x, 0);
  const specStats = listStats(specs?.specs);
  const parsedBy = specStats.counts.parsed_by ?? {};
  const styles = specStats.counts.style ?? {};
  const found = matches.filter((m) => m.top_choice);
  const recert = found.filter((m) => m.top_choice?.needs_recert).length;
  const unsure = matches.reduce((t, m) => t + m.unsure.length, 0);

  const run = () => {
    setBusy(true);
    setError(null);
    runUsecase()
      .then((j) => j.status !== "ok" && setError(j.error ?? `The run ${j.status}`))
      .catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)))
      .finally(() => setBusy(false));
  };

  return (
    <section className="report__section" aria-labelledby="eco-live">
      <SectionLabel id="eco-live" aside={b.state === "up" ? `Real output of the ${Object.keys(b.blocks).length} blocks usecase.yaml runs · dry run` : "Needs the Studio API"}>
        From usecase.yaml
      </SectionLabel>
      {b.state !== "up" ? (
        <div className="alert" data-tone="attention" role="status">
          <Icon icon={AlertIcon} size={16} className="alert__icon" />
          <div className="alert__body">
            <h3 className="alert__title">The Studio API isn't running</h3>
            <span className="small">Start it with <code>make studio-api</code> and reload, to see what the ready blocks find in your data. The sections below are sample data.</span>
          </div>
        </div>
      ) : (
        <>
          <Card>
            <CardHeader
              icon={<TileIcon icon={NetworkIcon} active />}
              title={job ? `${Object.keys(b.blocks).join(" → ")}` : "The ready blocks, on your data"}
              description={
                job
                  ? `Run ${job.run_id ?? job.job_id} on ${job.data_dir}${job.ms != null ? ` · ${(job.ms / 1000).toFixed(1)} s` : ""}${b.usecase && !b.usecase.data_ready ? " · no data yet: run make data" : ""}`
                  : `Runs ${b.usecase?.name ?? "usecase.yaml"} on ${b.usecase?.data_dir ?? "data/out"}; nothing is written. Takes about 15 s.`
              }
              titleAs="h3"
              action={
                <Button variant={job ? "secondary" : "primary"} size="sm" icon={<Icon icon={PlayIcon} />} onClick={run} disabled={busy} loading={busy}>
                  {busy ? "Running…" : job ? "Run again" : "Run usecase.yaml"}
                </Button>
              }
            />
            <CardContent className="report__fill">
              {(error || (job && job.status !== "ok")) && <p className="small runs__err">{error ?? job?.error}</p>}
              {job ? (
                <ul className="eco-pass eco-live__stats">
                  {has("load_data") && <Stat value={num((loaded?.tables as unknown[] | undefined)?.length)} label="clean tables" detail={`load_data · ${num(loaded?.issue_count)} problem rows`} />}
                  {has("explode_bom") && <Stat value={num(bom?.parts)} label={`purchased parts in ${num(bom?.products)} products`} detail={`explode_bom · deepest ${num(bom?.deepest)} · ${num(bom?.multi_path_pairs)} multi-path`} />}
                  {has("build_plant_graph") && graph && <Stat value={num(sum(graph.node_counts))} label={`graph nodes · ${num(sum(graph.edge_counts))} edges`} detail={`build_plant_graph · ${Object.entries(graph.node_counts ?? {}).map(([k, v]) => `${num(v)} ${k}`).slice(0, 4).join(", ")}`} />}
                  {has("trace_where_used") && <Stat value={num(where?.affected_batch_rows)} label="affected batches" detail={`trace_where_used · ${num(events.length)} events · ${num(where?.problem_count)} problems`} />}
                  {has("screen_untrusted_text") && screen && <Stat value={num(screen.flagged)} label={`flagged of ${num(screen.checked)} spec texts`} detail={`screen_untrusted_text · ${num(screen.segments_removed)} pieces removed`} tone={screen.flagged ? "warn" : undefined} />}
                  {has("read_spec_text") && specStats.count > 0 && (
                    <Stat
                      value={num(parsedBy.rule ?? 0)}
                      label={`of ${num(specStats.count)} specs read by rules`}
                      detail={`read_spec_text · ${num(styles.free_form ?? 0)} free-form · ${num(parsedBy.failed ?? 0)} unread${parsedBy.model ? ` · ${num(parsedBy.model)} by model` : ""}`}
                    />
                  )}
                  {has("match_hard_specs") && matches.length > 0 && <Stat value={`${found.length} of ${matches.length}`} label="events with a substitute" detail={`match_hard_specs · ${recert} need recert · ${num(unsure)} unsure`} />}
                  {has("choose_substitute") && decided.length > 0 && (
                    <Stat
                      value={`${decided.filter((d) => d.substitute).length} of ${decided.length}`}
                      label="substitutes confirmed"
                      detail={`choose_substitute · ${num(choose?.needs_person ?? 0)} to a person · ${decided.filter((d) => d.decided_by === "agent").length ? `${decided.filter((d) => d.decided_by === "agent").length} by the agent` : "decided by code"}`}
                    />
                  )}
                  {has("plan_switchover") && lines.length > 0 && <Stat value={num(lines.length)} label="line switch plans" detail={`plan_switchover · expected scrap $${num(Math.round(scrapUsd))} on scenario 0`} />}
                  {has("replan_switchover") && pairs > 0 && (
                    <Stat
                      value={`${((zeroStop / pairs) * 100).toFixed(1)}%`}
                      label="scenario × line pairs with zero stoppage"
                      detail={`replan_switchover · ${num(lines.reduce((t, l) => t + l.moves, 0))} moves in ${num(pairs)} pairs · pass test ≥ 90%`}
                      tone={zeroStop / pairs < 0.9 ? "warn" : undefined}
                    />
                  )}
                  {has("check_switch_limits") && check?.checked != null && (
                    <Stat value={num(check.broken ?? 0)} label={`limit breaks in ${num(check.checked)} records`} detail={`check_switch_limits · ${num(check.fixed ?? 0)} fixed · ${num(check.to_person ?? 0)} to a person`} tone={check.broken ? "warn" : undefined} />
                  )}
                  {(notices || orders) && (
                    <Stat
                      value={`${num(notices?.length ?? 0)} + ${num(orders?.length ?? 0)}`}
                      label="change notices + purchase orders planned"
                      detail={`prepare_drafts · ${prepare?.waiting_for_person?.length ? `${prepare.waiting_for_person.join(", ")} waiting for a person` : "none waiting"} · dry run, nothing written`}
                    />
                  )}
                  {has("recommend_leftover_stock_reuse") && reuseOut && (
                    <Stat
                      value={num(reuse.count)}
                      label="leftover stock transfers recommended"
                      detail={`recommend_leftover_stock_reuse · ${num(reuse.rows.reduce((t, r) => t + r.recommended_units, 0))} units · ${routes ? `${num(routes)} routes` : "no transfer routes set"}`}
                    />
                  )}
                </ul>
              ) : (
                <p className="muted small">No real run yet. Run it here, or use Run on the Design canvas.</p>
              )}
            </CardContent>
          </Card>

          {job && matches.length > 0 && (
            <Card>
              <CardHeader icon={<TileIcon icon={RulerIcon} />} title="Substitutes · match_hard_specs" description="Ranked by unit_cost, then lead time including re-certification, then part_id. Near-misses fail exactly one hard spec." titleAs="h3" />
              <CardContent className="report__fill">
                <table className="eco-table">
                  <thead>
                    <tr>
                      <th scope="col">Event</th>
                      <th scope="col">Part</th>
                      <th scope="col">Substitute</th>
                      <th scope="col" className="num">Unit cost</th>
                      <th scope="col" className="num">Lead time</th>
                      <th scope="col" className="num">Qualify</th>
                      <th scope="col">Near-misses</th>
                      <th scope="col" className="num">Unsure</th>
                      {decided.length > 0 && <th scope="col">Decision</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {matches.map((m) => {
                      const t = m.top_choice;
                      const part = events.find((e) => e.event_id === m.event_id)?.part_id;
                      return (
                        <tr key={m.event_id}>
                          <td className="mono">{m.event_id}</td>
                          <td className="mono">{part ?? "–"}</td>
                          <td>
                            {t ? (
                              <>
                                <span className="mono">{t.part_id}</span> {t.needs_recert && <Badge tone="warning">recert</Badge>}
                              </>
                            ) : (
                              <Badge>none qualifies</Badge>
                            )}
                          </td>
                          <td className="num mono">{t ? money(t.unit_cost) : "–"}</td>
                          <td className="num mono">{t ? `${t.lead_time_incl_recert} d` : "–"}</td>
                          <td className="num mono">{m.ranked_passes.length}</td>
                          <td>
                            <span className="eco-chips">
                              {m.rejected.map((r) => (
                                <span key={r.part_id} className="eco-chip small">
                                  <span className="mono">{r.part_id}</span>
                                  <span className="runs__err">{r.failed_spec}</span>
                                </span>
                              ))}
                              {!m.rejected.length && <span className="muted small">none</span>}
                            </span>
                          </td>
                          <td className="num mono small" title={m.unsure.join(", ")}>{m.unsure.length}</td>
                          {decided.length > 0 && (
                            <td className="small" title={decisionOf(m.event_id)?.reasons.join(" · ")}>
                              {(() => {
                                const d = decisionOf(m.event_id);
                                if (!d) return <span className="muted">–</span>;
                                if (d.status === "needs_person") return <Badge tone="warning">a person decides</Badge>;
                                return (
                                  <>
                                    <span className="mono">{d.substitute ?? "none"}</span> <span className="muted">{`by ${d.decided_by}`}</span>
                                  </>
                                );
                              })()}
                            </td>
                          )}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
                {unsure > 0 && (
                  <Insight>
                    {`${num(unsure)} candidates are "unsure": their spec text is free-form, and with method "rules" (or no model configured) read_spec_text leaves them unread. They can hide a cheaper substitute or a near-miss. choose_substitute's agent reviews them when use_agent is on and a model is set in .env; otherwise code keeps the top choice, and events it can't settle go to a person.`}
                  </Insight>
                )}
              </CardContent>
            </Card>
          )}

          {job && events.length > 0 && (
            <Card>
              <CardHeader icon={<TileIcon icon={NetworkIcon} />} title="Where-used · trace_where_used" description="Each discontinued part: the products that use it (BOM level), affected lines and batches, and the certifications they need" titleAs="h3" />
              <CardContent className="report__fill">
                <table className="eco-table">
                  <thead>
                    <tr>
                      <th scope="col">Event</th>
                      <th scope="col">Part</th>
                      <th scope="col">From</th>
                      <th scope="col">Products (BOM level)</th>
                      <th scope="col">Lines</th>
                      <th scope="col" className="num">Batches</th>
                      <th scope="col">Certifications</th>
                    </tr>
                  </thead>
                  <tbody>
                    {events.map((e) => (
                      <tr key={e.event_id}>
                        <td className="mono">{e.event_id}</td>
                        <td className="mono">{e.part_id}</td>
                        <td className="mono small">{e.from_date}</td>
                        <td>
                          <span className="eco-chips">
                            {e.products.map((p) => (
                              <span key={p.product_id} className="eco-chip small">
                                <span className="mono">{p.product_id}</span>
                                <span className="muted">{`L${p.depth}`}</span>
                              </span>
                            ))}
                          </span>
                          {new Set(e.products.map((p) => p.depth)).size > 1 && <Badge tone="purple">multi_level</Badge>}
                        </td>
                        <td>
                          <span className="eco-chips">
                            {e.lines.map((l) => (
                              <span key={l.line_id} className="eco-chip small" title={`First affected batch #${l.first_batch_no}, ${l.batches} batches`}>
                                <span className="mono">{l.line_id}</span>
                                <span className="muted">{`${l.plant_id} · from #${l.first_batch_no}`}</span>
                              </span>
                            ))}
                          </span>
                        </td>
                        <td className="num mono">{e.batches}</td>
                        <td className="small">
                          {e.required_certifications.join(", ") || <span className="muted">none</span>}
                          {e.problems.length > 0 && <span className="runs__err eco-sub">{e.problems.join("; ")}</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </CardContent>
            </Card>
          )}

          {job && lines.length > 0 && <LiveSwitchPlans job={job} decisionOf={decisionOf} waiting={prepare?.waiting_for_person ?? []} />}

          {job && has("recommend_leftover_stock_reuse") && reuseOut && <LiveLeftoverReuse out={reuseOut} routes={routes} />}
        </>
      )}
    </section>
  );
}
