/*
 * research/scorecard.json through the Studio API: what the last `make eval` measured against the answer key (the pass
 * test and the research table), and starting `make eval` from the Studio. Polls while an eval it started runs.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { api, useBackend, type ApiEvalState, type ApiScorecard } from "@/lib/api";

export type ScorecardState = {
  card: ApiScorecard | null;
  eval: ApiEvalState | null;
  /** Loading the first time */
  loading: boolean;
  error: string | null;
  /** Runs make eval on usecase.yaml's data dir, then reloads the scorecard */
  runEval: () => void;
  /** Asks the API for the scorecard again */
  reload: () => void;
};

/** An error as a person can act on it. "Not Found" means the API process predates /api/scorecard and /api/eval:
 *  it was started without --reload before they were added, so it never loaded them */
function explain(e: unknown): string {
  const msg = e instanceof Error ? e.message : String(e);
  return /not found|^404/i.test(msg)
    ? "The Studio API that is running is older than this page: it has no /api/scorecard. Stop it and start it again (make studio-api, which also reloads on code changes)"
    : msg;
}

export function useScorecard(): ScorecardState {
  const up = useBackend().state === "up";
  const [card, setCard] = useState<ApiScorecard | null>(null);
  const [evalState, setEval] = useState<ApiEvalState | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const timer = useRef<number | undefined>(undefined);

  const load = useCallback(() => {
    window.clearTimeout(timer.current);
    api
      .scorecard()
      .then((r) => {
        setCard(r.scorecard);
        setEval(r.eval);
        setError(null);
        if (r.eval.running) timer.current = window.setTimeout(load, 2000);
      })
      .catch((e: unknown) => setError(explain(e)))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    if (up) load();
    return () => window.clearTimeout(timer.current);
  }, [up, load]);

  const runEval = useCallback(() => {
    setError(null);
    api
      .startEval()
      .then(() => load())
      .catch((e: unknown) => setError(explain(e)));
  }, [load]);

  return { card, eval: evalState, loading: up && loading, error, runEval, reload: load };
}
