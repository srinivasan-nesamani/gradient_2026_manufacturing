/*
 * Runs page: the runner's own records (runs/*.json in the repo), through the Studio API. Every `make demo`,
 * `make eval` and real test run writes one, so this is the team's run history: status, each block's time, model and cost.
 */
import { useEffect, useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { api, useBackend, type ApiRecordSummary } from "@/lib/api";

// useRunRecords and originOf are shared with RunsView: one fetch rule, one wording
import { HistoryIcon } from "@/lib/icons";
import { SectionLabel, TileIcon } from "./Dashboard";

const when = (iso: string) => new Date(iso).toLocaleString(undefined, { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

/** The runner's records (runs/*.json, newest first), fetched again after each run */
export function useRunRecords(refresh: number) {
  const b = useBackend();
  const [records, setRecords] = useState<ApiRecordSummary[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (b.state !== "up") return;
    api
      .runs()
      .then((r) => {
        setRecords(r.records);
        setError(null);
      })
      .catch((e: unknown) => setError(e instanceof Error ? e.message : String(e)));
  }, [b.state, refresh, b.lastJob]);
  return { up: b.state === "up", records, error };
}

/** Where a record came from, from how it ran */
export const originOf = (r: ApiRecordSummary) =>
  !r.dry_run ? (r.status === "ok" ? "normal run · approved drafts to outbox/" : `normal run · ${r.status}: nothing past the approval`) : r.unattended ? "make eval or a Studio dry run" : "make demo";

export function RunRecords({ refresh }: { refresh: number }) {
  const { up, records, error } = useRunRecords(refresh);
  if (!up) return null;
  return (
    <section aria-labelledby="runs-records">
      <SectionLabel id="runs-records" aside="runs/*.json, newest first: make demo, make eval and Studio runs">
        Run records
      </SectionLabel>
      <Card>
        <CardHeader icon={<TileIcon icon={HistoryIcon} />} title={records ? `${records.length} recent runs in runs/` : "Loading…"} titleAs="h3" />
        <CardContent>
          {error && <p className="small runs__err">{error}</p>}
          {records && records.length === 0 && <p className="muted small">No runs yet. Run make demo, or Run on Design.</p>}
          {records && records.length > 0 && (
            <table className="eco-table">
              <thead>
                <tr>
                  <th scope="col">Started</th>
                  <th scope="col">Status</th>
                  <th scope="col">Steps</th>
                  <th scope="col" className="num">Time</th>
                  <th scope="col" className="nowrap">Model</th>
                  <th scope="col" className="num">Cost</th>
                </tr>
              </thead>
              <tbody>
                {records.map((r) => (
                  <tr key={r.file}>
                    <td className="small nowrap">
                      {when(r.started_at)}
                      <span className="muted mono eco-sub">{r.run_id}</span>
                    </td>
                    <td>
                      <Badge tone={r.status === "ok" ? "success" : r.status === "failed" ? "danger" : "warning"} dot>
                        {r.status}
                      </Badge>
                      <span className="muted small eco-sub">{originOf(r)}</span>
                    </td>
                    <td>
                      <span className="eco-chips">
                        {r.steps.map((s) => (
                          <span key={s.step_id} className="eco-chip small" title={`${s.step_id}: ${s.status}`}>
                            <span className={s.status === "ok" ? "mono" : "mono runs__err"}>{s.block ?? s.step_id}</span>
                            <span className="muted">{`${(s.seconds ?? 0).toFixed(2)}s`}</span>
                          </span>
                        ))}
                      </span>
                    </td>
                    <td className="num mono small">{`${r.steps.reduce((t, s) => t + (s.seconds ?? 0), 0).toFixed(2)}s`}</td>
                    <td className="small nowrap">{r.model}</td>
                    <td className="num mono small">{`$${(r.total_cost_usd ?? 0).toFixed(4)}`}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </CardContent>
      </Card>
    </section>
  );
}
