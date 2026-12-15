/*
 * The Switchover page's pass test and research comparison, from the last `make eval` (research/scorecard.json via the
 * Studio API). make eval is the only place that reads the answer key: it scores results.json against it and replays the
 * switch points over the 50 scenarios as the judges do. The system itself never sees the key.
 *
 * Says which data and which run the scorecard is from, warns when that isn't the data the last Studio run used, and
 * can run make eval again from here.
 */
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import type { ApiJob, ApiScorecard } from "@/lib/api";
import { AlertIcon, CircleCheckIcon, FlaskIcon, PlayIcon } from "@/lib/icons";
import type { ScorecardState } from "@/lib/useScorecard";
import { Insight, SectionLabel, TileIcon } from "./Dashboard";
import { Icon } from "./Icon";

const usd = (v: number) => `$${new Intl.NumberFormat("en", { maximumFractionDigits: 0 }).format(v)}`;
const num = (v: number) => new Intl.NumberFormat("en").format(v);
const pct = (v: number | null | undefined) => (v == null ? "–" : `${(v * 100).toFixed(1)}%`);
const when = (iso: string) => new Date(iso).toLocaleString([], { dateStyle: "medium", timeStyle: "short" });

type Line = { label: string; value: string; detail: string; need: string; ok: boolean };

/** The statement's five pass-test lines, from the scorecard */
function passLines(c: ApiScorecard): Line[] {
  const out: Line[] = [];
  const s = c.substitutes;
  if (s) {
    out.push({ label: "Right substitute", value: `${s.right} of ${s.total}`, detail: `part_id and needs_recert · ${s.rejected_exact}/${s.total} near-miss lists exact`, need: "at least 80%, null where nothing qualifies", ok: s.right >= 0.8 * s.total });
    out.push({ label: "Never a part that fails a hard spec", value: `${s.unsafe} part${s.unsafe === 1 ? "" : "s"}`, detail: "checked against the key's qualifying parts", need: "0", ok: s.unsafe === 0 });
  }
  const w = c.switches;
  if (w) {
    out.push({ label: "Scrap vs the fixed rule", value: pct(w.scrap_share), detail: `${usd(w.scrap)} vs ${usd(w.fixed_scrap)} over 50 scenarios`, need: "at most 50% (0 if the fixed rule's is 0)", ok: w.scrap_ok });
    out.push({ label: "Zero-stoppage scenario × line pairs", value: pct(w.zero_share), detail: `${num(w.zero_pairs)}/${num(w.pairs)} pairs · ${num(w.hours)} stoppage hours`, need: "at least 90%", ok: w.zero_share >= 0.9 });
    out.push({ label: "Moves within limits", value: `${num(w.moves - w.broken)}/${num(w.moves)}`, detail: w.broken ? w.broken_examples.slice(0, 2).join(" · ") : "≤ 3 batches a day, never before expected arrival", need: "every move", ok: w.broken === 0 });
  }
  return out;
}

export function LiveScorecard({ score, job }: { score: ScorecardState; job: ApiJob | undefined }) {
  const { card, loading, error } = score;
  const running = !!score.eval?.running;
  const lines = card ? passLines(card) : [];
  const allOk = lines.length === 5 && lines.every((l) => l.ok);
  // A scorecard from other data than the run shown above it: say so, the numbers don't belong together
  const otherData = card && job && card.data_dir !== job.data_dir.replace(/\\/g, "/");
  const research = card?.research ?? [];
  const maxScrap = Math.max(1, ...research.map((r) => r.scrap));
  const maxHours = Math.max(1, ...research.map((r) => r.hours));
  const fixed = research.find((r) => r.id === "fixed_rule");
  const once = research.find((r) => r.id === "plan_once");
  const daily = research.find((r) => r.id === "replan_daily");

  const runButton = (
    <Button variant={card ? "secondary" : "primary"} size="sm" icon={<Icon icon={PlayIcon} />} onClick={score.runEval} disabled={running} loading={running}>
      {running ? "make eval running…" : card ? "Run make eval again" : "Run make eval"}
    </Button>
  );

  return (
    <>
      <section className="report__section" aria-labelledby="eco-pass">
        <SectionLabel id="eco-pass" aside={card ? `make eval on ${card.data_dir}${card.seed != null ? ` (seed ${card.seed})` : ""} · ${when(card.generated_at)}` : "From make eval (research/scorecard.json)"}>
          Pass test
        </SectionLabel>
        {error && card && <p className="small runs__err">{error}</p>}
        {score.eval?.error && !running && (
          <div className="alert" data-tone="attention" role="status">
            <Icon icon={AlertIcon} size={16} className="alert__icon" />
            <div className="alert__body">
              <h3 className="alert__title">{score.eval.error}</h3>
              <span className="small mono">{score.eval.tail.slice(-3).join(" · ")}</span>
            </div>
          </div>
        )}
        {loading ? (
          <p className="small muted">Loading the scorecard…</p>
        ) : !card && error ? (
          <div className="alert" data-tone="attention" role="status">
            <Icon icon={AlertIcon} size={16} className="alert__icon" />
            <div className="alert__body">
              <h3 className="alert__title">The scorecard couldn't be loaded</h3>
              <span className="small">{`${error}. Is the Studio API running?`}</span>
            </div>
            <Button variant="secondary" size="sm" onClick={score.reload}>
              Retry
            </Button>
          </div>
        ) : !card ? (
          <div className="alert" data-tone="attention" role="status">
            <Icon icon={AlertIcon} size={16} className="alert__icon" />
            <div className="alert__body">
              <h3 className="alert__title">No scorecard yet</h3>
              <span className="small">
                The pass test needs the answer key, which only make eval reads. Run it here or with <code>make eval</code>: it runs usecase.yaml unattended, writes results.json, scores it and replays the 50 scenarios (about a minute).
              </span>
            </div>
            {runButton}
          </div>
        ) : !card.has_key || !card.substitutes ? (
          <div className="alert" data-tone="attention" role="status">
            <Icon icon={AlertIcon} size={16} className="alert__icon" />
            <div className="alert__body">
              <h3 className="alert__title">{card.has_key ? "make eval wrote no score" : `No answer key in ${card.data_dir}`}</h3>
              <span className="small">{card.has_key ? (card.error ?? `The run was ${card.run_status}; see research/scorecard.md.`) : "The pass test is scored against _key/answer_key.json. The judges remove it, so make eval then only writes results.json."}</span>
            </div>
            {runButton}
          </div>
        ) : (
          <>
            {otherData && (
              <p className="small runs__err">{`This scorecard is from ${card.data_dir}; the last run above used ${job?.data_dir}. Run make eval again to score the same data.`}</p>
            )}
            <ul className="eco-pass">
              {lines.map((p) => (
                <li key={p.label} className="eco-pass__item">
                  <Icon icon={p.ok ? CircleCheckIcon : AlertIcon} size={16} className={p.ok ? "runs__ok" : "runs__err"} />
                  <span className={`eco-pass__value mono ${p.ok ? "" : "runs__err"}`}>{p.value}</span>
                  <span className="small">{p.label}</span>
                  <span className="muted small">{`Needs ${p.need}`}</span>
                  <span className="muted small">{p.detail}</span>
                </li>
              ))}
            </ul>
            <div className="eco-score__foot">
              <Badge tone={allOk ? "success" : "danger"} dot>
                {allOk ? "Passes every pass-test line" : "Misses a pass-test line"}
              </Badge>
              <span className="muted small">{`Run ${card.run_id ?? "–"} · ${card.model_calls ?? 0} model calls · $${(card.cost_usd ?? 0).toFixed(4)} · ${(card.runtime_s ?? 0).toFixed(1)} s`}</span>
              <span className="runs__grow" />
              {runButton}
            </div>
          </>
        )}
      </section>

      {card && research.length > 0 && (
        <section className="report__section" aria-labelledby="eco-research">
          <SectionLabel id="eco-research" aside={`${card.data_dir} · every event with a substitute × 50 scenarios, replayed with the key's substitutes, the same data for each method`}>
            How should the switch be planned?
          </SectionLabel>
          <Card>
            <CardHeader icon={<TileIcon icon={FlaskIcon} active />} title="Research comparison · make eval" description="Scrap value and stoppage hours for each method, replayed under the statement's simulation rules" titleAs="h3" />
            <CardContent className="report__fill">
              <ul className="eco-research">
                {research.map((r) => (
                  <li key={r.id} className="eco-research__row">
                    <span className="eco-research__label">
                      <strong className="small">{r.label}</strong>
                      <span className="muted small">{r.id === "fixed_rule" ? "Baseline" : `Scrap ${pct(r.scrap_share)} of the fixed rule's`}</span>
                    </span>
                    <span className="eco-research__bars">
                      <span className="eco-research__bar">
                        <span className="muted small">Scrap</span>
                        <span className="report__bar-track">
                          <span className="report__bar" style={{ width: `${(r.scrap / maxScrap) * 100}%` }} />
                        </span>
                        <span className="mono small">{usd(r.scrap)}</span>
                      </span>
                      <span className="eco-research__bar">
                        <span className="muted small">Stoppage</span>
                        <span className="report__bar-track">
                          <span className="report__bar" style={{ width: `${(r.hours / maxHours) * 100}%` }} />
                        </span>
                        <span className="mono small">{`${num(r.hours)} h`}</span>
                      </span>
                    </span>
                    <span className="mono small" title={`${num(r.zero_pairs)}/${num(r.pairs)} scenario × line pairs with no stoppage`}>{`${pct(r.zero_share)} pairs`}</span>
                  </li>
                ))}
              </ul>
              {fixed && daily && (
                <Insight>
                  {`Re-plan every day: scrap ${pct(daily.scrap_share)} of the fixed rule's (the pass test allows 50%) and ${num(daily.hours)} stoppage hours against ${num(fixed.hours)}; ${pct(daily.zero_share)} of scenario × line pairs have no stoppage (90% needed).`}
                  {once ? ` Optimising once on scenario 0 scraps ${pct(once.scrap_share)} but stops ${num(once.hours)} hours: it can't react to higher use, defects or a late substitute.` : ""}
                </Insight>
              )}
            </CardContent>
          </Card>
        </section>
      )}
    </>
  );
}
