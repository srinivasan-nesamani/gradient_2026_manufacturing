/*
 * One block's output in a real run of usecase.yaml (Studio API): what it reported, what it read and wrote, its model
 * calls and decisions, and the output it handed to the next step.
 *
 * The API sends a list of more than 200 rows as a summary (count, a sample of rows and how often each short text value
 * occurs), so 1,500 parsed specs or 650 switch records stay readable; the run record keeps every decision.
 */
import { useState } from "react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { CodeBlock } from "@/components/ui/code-block";
import { isSummary, type ApiStepRecord } from "@/lib/api";

const num = (v: number) => new Intl.NumberFormat("en").format(v);
const DECISIONS_SHOWN = 8;

/** A field's value in a line: a number or short text as is, a list by its length, a summary by its count */
function describe(v: unknown): string {
  if (v == null) return "null";
  if (isSummary(v)) return `${num(v.count)} rows · showing ${num(v.sample.length)}`;
  if (Array.isArray(v)) return `${num(v.length)} item${v.length === 1 ? "" : "s"}`;
  if (typeof v === "object") return `${num(Object.keys(v).length)} fields`;
  const s = String(v);
  return s.length > 80 ? `${s.slice(0, 80)}…` : s;
}

export function StepOutput({ output, step }: { output?: Record<string, unknown>; step?: ApiStepRecord }) {
  const [json, setJson] = useState(false);
  const [allDecisions, setAllDecisions] = useState(false);
  const rec = step?.record ?? null;
  const decisions = rec?.decisions ?? [];
  const planned = (rec?.writes ?? []).filter((w) => w.kind.startsWith("planned")).length;
  const written = (rec?.writes ?? []).length - planned;
  const calls = rec?.model_calls?.length ?? 0;

  if (!output && !step) return <p className="small muted">No output for this step in the last run.</p>;

  return (
    <div className="stepout">
      {step?.error && <p className="small runs__err">{step.error}</p>}
      {step?.approval && (
        <p className="small">
          {`${step.approval.question} · `}
          <span className="muted">{step.approval.approved == null ? "pending (dry run, not asked)" : step.approval.approved ? `approved (${step.approval.how})` : `denied (${step.approval.how})`}</span>
        </p>
      )}

      {rec && (
        <div className="stepout__stats">
          <Badge>{`${num(rec.reads?.length ?? 0)} reads`}</Badge>
          {written > 0 && <Badge tone="info">{`${num(written)} writes`}</Badge>}
          {planned > 0 && <Badge tone="warning">{`${num(planned)} planned (dry run)`}</Badge>}
          <Badge>{`${num(decisions.length)} decisions`}</Badge>
          <Badge tone={calls ? "purple" : "neutral"}>{calls ? `${num(calls)} model calls · USD ${(rec.cost_usd ?? 0).toFixed(4)}` : "no model calls"}</Badge>
          {step?.seconds != null && <span className="muted small mono">{`${step.seconds.toFixed(2)} s`}</span>}
        </div>
      )}

      {rec?.notes?.length ? (
        <ul className="stepout__notes">
          {rec.notes.map((n, i) => (
            <li key={i} className="small mono">
              {n}
            </li>
          ))}
        </ul>
      ) : null}

      {output && (
        <>
          <dl className="stepout__fields">
            {Object.entries(output).map(([k, v]) => (
              <div key={k} className="stepout__field">
                <dt className="mono small">{k}</dt>
                <dd className="small">
                  {describe(v)}
                  {isSummary(v) && Object.keys(v.counts).length > 0 && (
                    <span className="eco-chips stepout__counts">
                      {Object.entries(v.counts).flatMap(([field, values]) =>
                        Object.entries(values).map(([value, n]) => (
                          <span key={`${field}=${value}`} className="eco-chip small">
                            <span className="muted">{`${field}=`}</span>
                            <span className="mono">{value}</span>
                            <span className="muted">{num(n)}</span>
                          </span>
                        )),
                      )}
                    </span>
                  )}
                </dd>
              </div>
            ))}
          </dl>
          <Button variant="ghost" size="sm" onClick={() => setJson((x) => !x)} aria-expanded={json}>
            {json ? "Hide output JSON" : "Show output JSON"}
          </Button>
          {json && <CodeBlock code={JSON.stringify(output, null, 2)} language="json" wrap maxHeight={360} />}
        </>
      )}

      {decisions.length > 0 && (
        <details className="stepout__decisions">
          <summary className="small">{`Decisions (${num(decisions.length)})`}</summary>
          <ul>
            {(allDecisions ? decisions : decisions.slice(0, DECISIONS_SHOWN)).map((d, i) => (
              <li key={i} className="small">
                <span className="mono">{d.subject}</span> <Badge>{d.decision}</Badge> <span className="muted">{d.reason}</span>
              </li>
            ))}
          </ul>
          {decisions.length > DECISIONS_SHOWN && (
            <Button variant="ghost" size="sm" onClick={() => setAllDecisions((x) => !x)}>
              {allDecisions ? "Show fewer" : `Show all ${num(decisions.length)}`}
            </Button>
          )}
        </details>
      )}
    </div>
  );
}
