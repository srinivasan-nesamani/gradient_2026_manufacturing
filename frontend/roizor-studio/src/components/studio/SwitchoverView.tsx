/*
 * Switchover: statement 4's loop on one page, for the production planner and the engineering change coordinator.
 * Everything on it is real: the last run of usecase/usecase.yaml through the Studio API, and the last make eval.
 *
 * - From usecase.yaml: every ready block's output on your data (LiveWhereUsed): the substitutes, where-used, switch
 *   plans across the scenarios, the drafts and leftover-stock reuse.
 * - Pass test and research comparison: from make eval (research/scorecard.json), the only place that reads the answer
 *   key; can be re-run from here (LiveScorecard).
 * - One event in depth: where it is used, its shortlist and near-misses with their spec text, the decision, and each
 *   line's switch plan per scenario with its moves and a rollback what-if (LiveEventDetail).
 *
 * Each part names the step on the canvas that makes it.
 */
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { api, useBackend, type ChosenEvent, type EventMatch, type WhereUsedEvent } from "@/lib/api";
import type { Graph } from "@/lib/flow";
import { DownloadIcon, ReplaceIcon } from "@/lib/icons";
import { useScorecard } from "@/lib/useScorecard";
import { TileIcon } from "./Dashboard";
import { Icon } from "./Icon";
import { LiveEventDetail } from "./LiveEventDetail";
import { LiveScorecard } from "./LiveScorecard";
import { LiveWhereUsed } from "./LiveWhereUsed";

export function SwitchoverView({ graph, onShowStep }: { graph: Graph; onShowStep: (id: string) => void }) {
  const b = useBackend();
  const score = useScorecard();
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const job = b.lastJob;
  const out = job?.outputs ?? {};
  // Outputs are keyed by step id; find each by its block, so renaming a step in usecase.yaml doesn't break it
  const of = <T,>(block: string) => out[b.blocks[block]?.step_id ?? ""] as T | undefined;
  const where = of<{ events?: WhereUsedEvent[] }>("trace_where_used")?.events ?? [];
  const matches = of<{ events?: EventMatch[] }>("match_hard_specs")?.events ?? [];
  // The decision per event: after the limit check when it ran (a substitute that didn't pass goes to a person)
  const decided = of<{ events?: ChosenEvent[] }>("check_switch_limits")?.events ?? of<{ events?: ChosenEvent[] }>("choose_substitute")?.events ?? [];
  const waiting = decided.filter((d) => d.status === "needs_person").length;
  // The answer key's verdict per event, only when make eval scored the same data this run used
  const sameData = !!score.card && !!job && score.card.data_dir === job.data_dir.replace(/\\/g, "/");
  const keyScores = sameData ? (score.card?.substitutes?.events ?? null) : null;
  const node = (type: string) => graph.nodes.find((n) => n.type === type && !n.off);

  const exportResults = () => {
    if (!job) return;
    setExporting(true);
    setExportError(null);
    api
      .results(job.job_id)
      .then((results) => {
        const url = URL.createObjectURL(new Blob([JSON.stringify(results, null, 2)], { type: "application/json" }));
        const a = document.createElement("a");
        a.href = url;
        a.download = "results.json";
        a.click();
        URL.revokeObjectURL(url);
      })
      .catch((e: unknown) => setExportError(e instanceof Error ? e.message : String(e)))
      .finally(() => setExporting(false));
  };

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
            {waiting > 0 && <Badge tone="warning">{`${waiting} waiting for a person`}</Badge>}
            <Button
              variant="secondary"
              size="sm"
              icon={<Icon icon={DownloadIcon} />}
              onClick={exportResults}
              disabled={!job || job.status !== "ok" || exporting}
              loading={exporting}
              title={job ? `results.json of run ${job.run_id ?? job.job_id}, as make eval writes it` : "Run usecase.yaml first"}
            >
              Export results.json
            </Button>
          </div>
        </header>
        {exportError && <p className="small runs__err">{exportError}</p>}

        <div className="view__note" role="note">
          <Badge tone="info">Real data</Badge>
          <span className="small">
            {job
              ? `Every section is from the last run of usecase.yaml (${job.run_id ?? job.job_id} on ${job.data_dir}) and the last make eval. Dry run: change notices and purchase orders are planned, never sent.`
              : "Run usecase.yaml (below, or Run on the Design canvas) to fill this page from your data; the pass test comes from make eval."}
          </span>
        </div>

        <LiveWhereUsed />

        <LiveScorecard score={score} job={job} />

        {job && where.length > 0 && <LiveEventDetail job={job} where={where} matches={matches} decided={decided} keyScores={keyScores} node={node} onShowStep={onShowStep} />}
      </div>
    </ScrollArea>
  );
}
