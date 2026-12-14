/*
 * The approval a normal run is waiting at (usecase.yaml's approval step, or a block that writes drafts).
 * It comes from the API (GET /api/runs/active), not from the page, so it shows on every page, after a
 * reload and in another tab: the run waits on the server until someone answers here.
 */
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { TextField } from "@/components/ui/text-field";
import { api, refreshActiveJob, useBackend, type ApiApproval } from "@/lib/api";
import { CircleCheckIcon, ClockIcon, XIcon } from "@/lib/icons";
import { useSession } from "@/lib/session";
import { Icon } from "./Icon";

/** Approve and the run goes on; deny and it stops there (the later steps are skipped) */
export function ApprovalCard({ jobId, pending }: { jobId: string; pending: ApiApproval }) {
  const session = useSession();
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState<"approve" | "deny" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const answer = (approved: boolean) => {
    setBusy(approved ? "approve" : "deny");
    setError(null);
    api
      .answerApproval(jobId, pending.id, { approved, by: session?.email ?? "", note: note.trim() })
      .then(() => refreshActiveJob())
      .catch((e: unknown) => {
        setError(e instanceof Error ? e.message : String(e));
        setBusy(null);
        void refreshActiveJob();
      });
  };
  return (
    <div className="runs__approval" role="group" aria-label="Approval needed">
      <div className="runs__approval-head">
        <Icon icon={ClockIcon} className="runs__wait" />
        <strong>Approval needed</strong>
        {pending.step_id && <span className="muted small mono">{pending.block ?? pending.step_id}</span>}
      </div>
      <p className="runs__approval-q">{pending.question}</p>
      {pending.context && pending.context.length > 0 && <pre className="runs__approval-ctx mono small">{pending.context.join("\n")}</pre>}
      <TextField size="sm" label="Note" optional placeholder="Why (kept in the run's log)" value={note} onChange={(e) => setNote(e.target.value)} maxLength={500} />
      {error && <p className="small runs__err">{error}</p>}
      <div className="runs__approval-actions">
        <Button variant="primary" size="sm" icon={<Icon icon={CircleCheckIcon} />} loading={busy === "approve"} disabled={busy !== null} onClick={() => answer(true)}>
          Approve and continue
        </Button>
        <Button variant="secondary" size="sm" icon={<Icon icon={XIcon} />} loading={busy === "deny"} disabled={busy !== null} onClick={() => answer(false)}>
          Deny and stop
        </Button>
      </div>
    </div>
  );
}

/** Floats over every page while a normal run waits for an answer */
export function ApprovalDock() {
  const { activeJob } = useBackend();
  const pending = activeJob?.pending_approval;
  if (!activeJob || !pending) return null;
  return (
    <aside className="approval-dock surface" aria-label="A run is waiting for your approval">
      <ApprovalCard key={pending.id} jobId={activeJob.job_id} pending={pending} />
    </aside>
  );
}
