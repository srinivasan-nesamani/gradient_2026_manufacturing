/*
 * The Switchover page's live part: what usecase/usecase.yaml's ready blocks produce on the repo's data, through the
 * Studio API. load_data's clean tables, explode_bom's BOM figures and trace_where_used's events – each discontinued
 * part with the products that use it (and the BOM level), the affected lines and batches, and the certifications
 * those products need. It fills from the latest real test run, or from Run usecase.yaml here.
 */
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { runUsecase, useBackend, type WhereUsedEvent } from "@/lib/api";
import { AlertIcon, NetworkIcon, PlayIcon } from "@/lib/icons";
import { Insight, SectionLabel, TileIcon } from "./Dashboard";
import { Icon } from "./Icon";

const num = (v: unknown) => (typeof v === "number" ? new Intl.NumberFormat("en").format(v) : "–");

export function LiveWhereUsed() {
  const b = useBackend();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const job = b.lastJob;
  const out = job?.outputs ?? {};
  // Outputs are keyed by step id; find each by its block, so renaming a step in usecase.yaml doesn't break it
  const stepOf = (block: string) => b.blocks[block]?.step_id ?? "";
  const loaded = out[stepOf("load_data")] as Record<string, unknown> | undefined;
  const bom = out[stepOf("explode_bom")] as Record<string, unknown> | undefined;
  const where = out[stepOf("trace_where_used")] as { events?: WhereUsedEvent[]; affected_batch_rows?: number; problem_count?: number } | undefined;
  const events = where?.events ?? [];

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
      <SectionLabel id="eco-live" aside={b.state === "up" ? `Real output of ${Object.keys(b.blocks).join(" → ")} · dry run` : "Needs the Studio API"}>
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
        <Card>
          <CardHeader
            icon={<TileIcon icon={NetworkIcon} active />}
            title={events.length ? `${events.length} discontinuation events traced` : "Where-used, on your data"}
            description={
              job
                ? `Run ${job.run_id ?? job.job_id} on ${job.data_dir} · ${job.ms != null ? `${(job.ms / 1000).toFixed(1)} s` : ""}${b.usecase && !b.usecase.data_ready ? " · no data yet: run make data" : ""}`
                : `Runs ${b.usecase?.name ?? "usecase.yaml"} on ${b.usecase?.data_dir ?? "data/out"}; nothing is written.`
            }
            titleAs="h3"
            action={
              <Button variant={job ? "secondary" : "primary"} size="sm" icon={<Icon icon={PlayIcon} />} onClick={run} disabled={busy} loading={busy}>
                {job ? "Run again" : "Run usecase.yaml"}
              </Button>
            }
          />
          <CardContent className="report__fill">
            {(error || (job && job.status !== "ok")) && (
              <p className="small runs__err">{error ?? job?.error}</p>
            )}
            {job ? (
              <>
                <ul className="eco-pass eco-live__stats">
                  <li className="eco-pass__item">
                    <span className="eco-pass__value mono">{num((loaded?.tables as unknown[] | undefined)?.length)}</span>
                    <span className="small">clean tables</span>
                    <span className="muted small">{`load_data · ${num(loaded?.issue_count)} problem rows`}</span>
                  </li>
                  <li className="eco-pass__item">
                    <span className="eco-pass__value mono">{num(bom?.parts)}</span>
                    <span className="small">{`purchased parts in ${num(bom?.products)} products`}</span>
                    <span className="muted small">{`explode_bom · deepest ${num(bom?.deepest)} · ${num(bom?.multi_path_pairs)} multi-path`}</span>
                  </li>
                  <li className="eco-pass__item">
                    <span className="eco-pass__value mono">{num(where?.affected_batch_rows)}</span>
                    <span className="small">affected batches</span>
                    <span className="muted small">{`trace_where_used · ${num(where?.problem_count)} problems`}</span>
                  </li>
                </ul>
                {events.length > 0 && (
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
                )}
                <Insight>Substitutes, switch plans and moves aren't produced yet: those blocks aren't in usecase.yaml. Until they are, the sections below show sample data.</Insight>
              </>
            ) : (
              <p className="muted small">No real run yet. Run it here, or use Test run on the Design canvas.</p>
            )}
          </CardContent>
        </Card>
      )}
    </section>
  );
}
