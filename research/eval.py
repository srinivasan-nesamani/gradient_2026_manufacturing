"""Run your use case unattended, write results.json, score it, write scorecard.md.

    make eval DATA_DIR=data/out     runs: python -m research.eval --data-dir data/out

1. Runs usecase/usecase.yaml unattended on DATA_DIR: a dry run, approval steps
   recorded as "pending approval", no input, no outbox writes. The runner writes
   research/results.json from the `results:` mapping in usecase.yaml.
2. Scores results.json against DATA_DIR/_key/answer_key.json with
   contract/scoring.py and writes research/scorecard.md.

Judges run this on other teams' data dirs and score results.json with their own
scorer, so read everything from --data-dir and make results.json right. The
generic measures below work for any statement; add your own under TODO.
See examples/sample_reviews/research/eval.py for a complete one.

Exits with code 1 when the run failed (missing data dir, or a failed step). A
failed step still leaves a results.json marked "complete": false.
"""

from __future__ import annotations

import argparse
from datetime import UTC, datetime
from pathlib import Path

from contract.scoring import (
    accuracy,
    as_dicts,
    evidence_rate,
    join,
    key_path,
    load_key,
    load_results,
)
from research.tools.statement4_scores import score_events
from usecase.run import ROOT, run_usecase

USECASE = ROOT / "usecase" / "usecase.yaml"
RESULTS = ROOT / "research" / "results.json"
SCORECARD = ROOT / "research" / "scorecard.md"

# Id fields per record type: the ones your statement page names under "Answer key"
# (for example {"deductions": ["deduction_id"]}). Records are paired on these, the
# same way the judges' scorer pairs them. A record type missing here is not scored.
# Statement 4: events on event_id; switches on event_id, line_id, scenario_id.
ID_FIELDS: dict[str, list[str]] = {
    "events": ["event_id"],
    "switches": ["event_id", "line_id", "scenario_id"],
}
# Key fields that are not results fields: correct_substitute is scored as
# `substitute` by score_events (different name); tags and qualifying are used by
# the judges only (SCHEMA §7).
KEY_ONLY_FIELDS: dict[str, set[str]] = {
    "events": {"correct_substitute", "tags", "qualifying"},
}
# Key record types that are not results records: cutoffs = best switch batch per
# line under scenario 0, for research on blocks 9-10 (statement "Answer key").
KEY_ONLY_RECORDS = {"cutoffs"}


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--data-dir", type=Path, default=ROOT / "data" / "out")
    parser.add_argument("--results-out", type=Path, default=RESULTS)
    parser.add_argument("--out", type=Path, default=SCORECARD)
    args = parser.parse_args()
    data_dir = args.data_dir.resolve()

    run = run_usecase(
        USECASE, data_dir=data_dir, unattended=True, results_out=args.results_out
    )
    shown = data_dir.relative_to(ROOT) if data_dir.is_relative_to(ROOT) else data_dir
    lines = [
        "# Scorecard",
        "",
        f"- Data: `{shown}`",
        f"- Generated: {datetime.now(UTC):%Y-%m-%d %H:%M} UTC",
        f"- Run: {run.record.status}, {len(run.record.steps)} steps",
    ]
    if run.record.error:
        lines.append(f"- Error: {run.record.error}")
    if not args.results_out.exists():
        lines.append("- No results.json: the run failed or usecase.yaml has no results")
    elif not key_path(data_dir).exists():
        lines.append(
            "- No answer key at _key/answer_key.json: write it in data/generate.py"
        )
    else:
        results = load_results(args.results_out)
        key = load_key(data_dir)  # only after the run, and only here
        lines += [
            f"- Statement {key.statement}, seed {key.seed}; results statement "
            f"{results.statement}",
            f"- Cost ${results.cost_usd:.4f}, {results.model_calls} model calls, "
            f"{results.runtime_s:.1f}s",
            *(
                []
                if results.complete
                else ["- PARTIAL results (a step failed): " + "; ".join(results.errors)]
            ),
            "",
            "| Record type | Measure | Value |",
            "|---|---|---|",
        ]
        for record_type, key_records in key.records.items():
            if record_type in KEY_ONLY_RECORDS:
                lines.append(
                    f"| {record_type} | key only, not a results record (research on "
                    "blocks 9-10) | - |"
                )
                continue
            got = as_dicts(results.records.get(record_type, []))
            ids = ID_FIELDS.get(record_type)
            if not ids:
                lines.append(
                    f"| {record_type} | not scored: set ID_FIELDS[{record_type!r}] "
                    "in research/eval.py | - |"
                )
                continue
            joined = join(key_records, got, ids)
            lines.append(f"| {record_type} | coverage | {joined.coverage:.1%} |")
            if got and joined.coverage == 0:
                lines.append(
                    f"| {record_type} | WARNING: no result matched a key record on "
                    f"{ids}; check the id fields and their values | - |"
                )
            lines.append(
                f"| {record_type} | with evidence | {evidence_rate(joined.results):.1%} |"
            )
            skip = set(ids) | KEY_ONLY_FIELDS.get(record_type, set())
            expected = (
                [f for f in key_records[0] if f not in skip] if key_records else []
            )
            predicted = {f for r in got for f in r}
            for field_name in expected:
                if field_name not in predicted:
                    lines.append(f"| {record_type} | {field_name} | not predicted |")
                    continue
                score = accuracy(joined, field_name)
                lines.append(f"| {record_type} | {field_name} accuracy | {score:.1%} |")
        if "events" in key.records:
            s = score_events(
                as_dicts(results.records.get("events", [])), key.records["events"]
            )
            lines += [
                f"| events | substitute right (part_id AND needs_recert) | "
                f"{s.right}/{s.total} (pass: >= 80%) |",
                f"| events | substitute failing a hard spec | {s.unsafe} (pass: 0) |",
                f"| events | rejected list exact | {s.rejected_exact}/{s.total} |",
                f"| events | **pass test (substitutes)** | "
                f"{'PASS' if s.passes else 'FAIL'} |",
            ]
        # TODO (blocks 9-11): switches measures: scrap vs fixed rule, stoppage,
        # limit breaks, in research/tools/statement4_scores.py.
    args.out.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"wrote {args.out}")
    if run.record.status == "failed":
        raise SystemExit(1)


if __name__ == "__main__":
    main()
