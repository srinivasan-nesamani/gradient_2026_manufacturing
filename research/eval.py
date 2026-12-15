"""Run your use case unattended, write results.json, score it, write scorecard.md.

    make eval DATA_DIR=data/out     runs: python -m research.eval --data-dir data/out

1. Runs usecase/usecase.yaml unattended on DATA_DIR: a dry run, approval steps
   recorded as "pending approval", no input, no outbox writes. The runner writes
   research/results.json from the `results:` mapping in usecase.yaml.
2. Scores results.json against DATA_DIR/_key/answer_key.json with
   contract/scoring.py and writes research/scorecard.md.
3. Statement 4: replays the switches in results.json over the 50 scenarios with
   research/simulator.py, as the judges do (the key's substitutes and lead
   times): the pass-test lines (scrap <= half the fixed rule's, zero stoppage in
   >= 90% of scenario x line pairs, every move within limits) and the research
   table: fixed rule vs optimise once ($plan.switches) vs re-plan daily (results).
   Each replayed scenario is checkpointed under research/.checkpoints/ (a rerun
   after a stop replays only the rest); --no-checkpoint turns that off.

Judges run this on other teams' data dirs and score results.json with their own
scorer, so read everything from --data-dir and make results.json right. The
generic measures below work for any statement; add your own under TODO.
See examples/sample_reviews/research/eval.py for a complete one.

Exits with code 1 when the run failed (missing data dir, or a failed step). A
failed step still leaves a results.json marked "complete": false.
"""

from __future__ import annotations

import argparse
import json
import time
from dataclasses import asdict
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

from contract.scoring import (
    accuracy,
    as_dicts,
    evidence_rate,
    join,
    key_path,
    load_key,
    load_results,
)
from research.simulator import (
    Checkpoints,
    Replay,
    ReplayResult,
    check_moves,
    plan_from_switches,
    substitutes_from_key,
)
from research.techniques import Measured, run_techniques
from research.tools.statement4_scores import score_events
from usecase.run import ROOT, RunResult, run_usecase

USECASE = ROOT / "usecase" / "usecase.yaml"
RESULTS = ROOT / "research" / "results.json"
SCORECARD = ROOT / "research" / "scorecard.md"
# Techniques section (handbook §7): where each technique lives and its measured
# with/without result, read at eval time from the "**In short:**" line that each
# research script writes into its results.md. Rerun a research script, then
# `make eval`, and the scorecard shows the new numbers.
# (id, technique, where it lives, results.md under research/ or "")
TECHNIQUES: list[tuple[str, str, str, str]] = [
    ("R1", "structured output, validated + repaired", "block 6 read_spec_text", ""),
    (
        "R2",
        "labelled test set + methods compared",
        "answer key; research table above; block 9 and 10 research",
        "block_10/replan/results.md",
    ),
    (
        "R3",
        "agent loop with tools and stop conditions",
        "block 8 choose_substitute (hard test set)",
        "block_8/agent/results.md",
    ),
    (
        "R3",
        "without the agent, after Fix 9 (a cheaper unread part goes to a person)",
        "block 8 choose_substitute, variant A rerun (free)",
        "block_8/agent/results_A_after_fix9.md",
    ),
    (
        "R3",
        "with the agent, after Fix 4 (readings as quotes, checked by code), 8 turns",
        "block 8 choose_substitute, variant C, 2 runs (paid)",
        "block_8/agent/results_C_after_fix4.md",
    ),
    (
        "R3",
        "with the agent, after Fix 4, max_steps 10 (usecase.yaml)",
        "block 8 choose_substitute, variant C, 2 runs (paid)",
        "block_8/agent/results_C_after_fix4_steps10.md",
    ),
    (
        "R4",
        "knowledge graph via a tool + raw/clean/kpi layers",
        "blocks 1-4; block 8 tool trace_where_used",
        "",
    ),
    (
        "R5",
        "approval step + limits",
        "step ok_to_switch; block 11 check_switch_limits",
        "block_11/attacks/results.md",
    ),
    ("R6", "scorecard written by make eval", "this file", ""),
    (
        "O1",
        "prompt-injection tests and guardrails",
        "block 5 screen_untrusted_text (setting enabled)",
        "block_5/attacks/results.md",
    ),
    (
        "O2",
        "permissions and hooks around tool calls",
        "block 11 + runner approval gate",
        "block_11/attacks/results.md",
    ),
    (
        "O3",
        "durable workflow that survives a restart",
        "eval replay checkpoints",
        "eval_checkpoints/results.md",
    ),
    (
        "O4",
        "tracing with cost and latency per step",
        "run record per step; agent trace in block 8",
        "block_8/agent/results.md",
    ),
]
CHECKPOINTS = ROOT / "research" / ".checkpoints"
RESEARCH = ROOT / "research"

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
    parser.add_argument(
        "--no-checkpoint",
        action="store_true",
        help="replay every scenario again (no durable checkpoints)",
    )
    parser.add_argument(
        "--techniques",
        choices=["auto", "free", "off"],
        default="auto",
        help="measure the techniques on this data: auto = free ones, plus the "
        "model ones when MODEL_PROVIDER is set; free = no model; off = none",
    )
    args = parser.parse_args()
    data_dir = args.data_dir.resolve()

    run = run_usecase(
        USECASE, data_dir=data_dir, unattended=True, results_out=args.results_out
    )
    shown = data_dir.relative_to(ROOT) if data_dir.is_relative_to(ROOT) else data_dir
    # The same numbers as scorecard.md, as data: the Studio's Switchover page reads it
    card: dict[str, Any] = {
        "data_dir": Path(shown).as_posix(),
        "generated_at": datetime.now(UTC).isoformat(timespec="seconds"),
        "run_id": run.record.run_id,
        "run_status": run.record.status,
        "error": run.record.error,
        "has_results": args.results_out.exists(),
        "has_key": key_path(data_dir).exists(),
        "statement": None,
        "seed": None,
        "cost_usd": None,
        "model_calls": None,
        "runtime_s": None,
        "substitutes": None,
        "switches": None,
        "research": [],
    }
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
        card.update(
            statement=key.statement,
            seed=key.seed,
            cost_usd=results.cost_usd,
            model_calls=results.model_calls,
            runtime_s=results.runtime_s,
        )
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
            card["substitutes"] = {
                "right": s.right,
                "total": s.total,
                "unsafe": s.unsafe,
                "rejected_exact": s.rejected_exact,
                "passes": s.passes,
                "events": [asdict(e) for e in s.events],
            }
        if "events" in key.records and "switches" in results.records:
            checkpoints = None if args.no_checkpoint else Checkpoints(CHECKPOINTS)
            lines += switches_rows(
                data_dir,
                key.records["events"],
                as_dicts(results.records["switches"]),
                run,
                checkpoints,
                card,
            )
    if data_dir.exists():
        lines += measured_rows(run_techniques(data_dir, args.techniques), shown)
    lines += techniques_rows(run)
    args.out.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"wrote {args.out}")
    # The same scorecard as JSON, for a UI: summary bullets, then each section's
    # notes and tables (rows keyed by the table's header).
    json_out = args.out.with_suffix(".json")
    json_out.write_text(
        json.dumps(scorecard_json(lines), indent=1) + "\n", encoding="utf-8"
    )
    print(f"wrote {json_out}")
    if run.record.status == "failed":
        raise SystemExit(1)


def measured_rows(rows: list[Measured], data: object) -> list[str]:
    """The techniques measured with and without on this eval's data folder."""
    if not rows:
        return []
    out = [
        "",
        f"## Techniques measured on this data (`{data}`)",
        "",
        "Test sets built from this data folder by research/techniques.py, each "
        "measured with and without the technique; the result is the `In short` "
        "line of its report under research/.techniques/.",
        "",
        "| Id | Technique | Test set | Result (with vs without) | Seconds |",
        "|---|---|---|---|---|",
    ]
    out += [
        f"| {r.id} | {r.technique} | {r.test_set} | {r.result.replace('|', '/')} "
        f"| {r.seconds:.0f} |"
        for r in rows
    ]
    return out


def _cells(row: str) -> list[str]:
    """Cells of one markdown table row, without bold marks."""
    return [c.strip().replace("**", "") for c in row.strip().strip("|").split("|")]


def scorecard_json(lines: list[str]) -> dict[str, Any]:
    """The scorecard's markdown lines as JSON: {"title", "summary": [bullet text],
    "sections": [{"title", "notes": [text], "tables": [{"columns", "rows"}]}]}.
    Lines before the first "## " heading form the section "Results"."""
    title = ""
    summary: list[str] = []
    sections: list[dict[str, Any]] = []
    section: dict[str, Any] = {"title": "Results", "notes": [], "tables": []}
    columns: list[str] | None = None
    for line in lines:
        if line.startswith("# "):
            title = line[2:].strip()
        elif line.startswith("## "):
            if section["notes"] or section["tables"]:
                sections.append(section)
            section = {"title": line[3:].strip(), "notes": [], "tables": []}
            columns = None
        elif line.startswith("|"):
            cells = _cells(line)
            if columns is None:
                columns = cells
                section["tables"].append({"columns": columns, "rows": []})
            elif not all(set(c) <= {"-", ":"} for c in cells):
                section["tables"][-1]["rows"].append(
                    dict(zip(columns, cells, strict=False))
                )
        else:
            columns = None
            if line.startswith("- ") and not sections and not section["tables"]:
                summary.append(line[2:].strip())
            elif line.strip():
                section["notes"].append(line.strip())
    if section["notes"] or section["tables"]:
        sections.append(section)
    return {"title": title, "summary": summary, "sections": sections}


def switches_rows(
    data_dir: Path,
    key_events: list[dict[str, Any]],
    switches: list[dict[str, Any]],
    run: RunResult,
    checkpoints: Checkpoints | None,
    card: dict[str, Any] | None = None,
) -> list[str]:
    """Pass-test rows for switches and the research table (statement "Research
    question"), replayed with the key's substitutes like the judges. With `card`,
    the same numbers also go into it as data (scorecard.json)."""
    started = time.perf_counter()
    replay = Replay(data_dir, substitutes_from_key(key_events))
    fixed = replay.fixed_rule(checkpoints=checkpoints)
    ours = replay.replay(plan_from_switches(switches), checkpoints=checkpoints)
    plan_out = run.outputs.get("plan")
    start = (
        plan_out.model_dump(mode="json")["switches"] if plan_out is not None else None
    )
    once = (
        None
        if start is None
        else replay.replay(plan_from_switches(start), checkpoints=checkpoints)
    )
    broken = check_moves(replay, switches, start)
    moves = sum(len(r["moves"]) for r in switches)
    seconds = time.perf_counter() - started
    restored = (
        len(fixed.restored) + len(ours.restored) + (len(once.restored) if once else 0)
    )
    replayed = (
        len(fixed.computed) + len(ours.computed) + (len(once.computed) if once else 0)
    )
    passes = ours.passes_against(fixed) and not broken
    rows = [
        f"| switches | total scrap vs fixed rule | {_money(ours.scrap)} vs "
        f"{_money(fixed.scrap)} = {_share(ours, fixed)} "
        f"(pass: <= 50%) {'ok' if ours.scrap_ok(fixed) else 'NOT ok'} |",
        f"| switches | zero stoppage, scenario x line pairs | "
        f"{ours.zero_pairs}/{ours.pairs} = {ours.zero_share:.1%} (pass: >= 90%) |",
        f"| switches | stoppage hours (50 scenarios) | {ours.hours:,} |",
        f"| switches | moves within limits | {moves - len(broken)}/{moves} "
        f"({len(broken)} broken; pass: 0) |",
        f"| switches | **pass test (switches)** | {'PASS' if passes else 'FAIL'} |",
        f"| switches | replay | key's substitutes; {seconds:.1f}s; {replayed} "
        f"scenarios replayed, {restored} from checkpoints |",
        "",
        "## Research: fixed rule vs optimise once vs re-plan daily (50 scenarios)",
        "",
        "| Method | Scrap $ | vs fixed rule | Stoppage h | Zero-stoppage pairs |",
        "|---|---|---|---|---|",
        _method("fixed rule (statement baseline)", fixed, fixed),
    ]
    if once is not None:
        rows.append(_method("optimise once (block 9: $plan.switches)", once, fixed))
    rows.append(_method("re-plan daily (results.json switches)", ours, fixed))
    rows += [f"- limit break: {b}" for b in broken[:10]]
    if card is not None:
        card["switches"] = {
            "scrap": float(ours.scrap),
            "fixed_scrap": float(fixed.scrap),
            "scrap_share": float(ours.scrap / fixed.scrap) if fixed.scrap else None,
            "scrap_ok": ours.scrap_ok(fixed),
            "hours": ours.hours,
            "zero_pairs": ours.zero_pairs,
            "pairs": ours.pairs,
            "zero_share": ours.zero_share,
            "moves": moves,
            "broken": len(broken),
            "broken_examples": broken[:10],
            "passes": passes,
        }
        methods = [("fixed_rule", "Fixed rule (statement baseline)", fixed)]
        if once is not None:
            methods.append(("plan_once", "Optimise once on scenario 0", once))
        methods.append(("replan_daily", "Re-plan every day (results.json)", ours))
        card["research"] = [
            {
                "id": method,
                "label": label,
                "scrap": float(r.scrap),
                "scrap_share": float(r.scrap / fixed.scrap) if fixed.scrap else None,
                "hours": r.hours,
                "zero_pairs": r.zero_pairs,
                "pairs": r.pairs,
                "zero_share": r.zero_share,
            }
            for method, label, r in methods
        ]
    return rows


def techniques_rows(run: RunResult) -> list[str]:
    """Techniques table: each row's result is the "In short" line of its research
    results.md, read now; O4 also shows this run's own trace (slowest steps)."""
    rows = [
        "",
        "## Techniques: where each lives and its saved research result",
        "",
        "Result = the `In short` line of the research results file, read by this "
        "eval (rerun the research script to update it). R = required (present, "
        "pass/fail); O = optional (scored when proven with and without).",
        "",
        "| Id | Technique | Where | Result (with vs without) | Source |",
        "|---|---|---|---|---|",
    ]
    for tid, name, where, rel in TECHNIQUES:
        result = _in_short(RESEARCH / rel) if rel else "present (see Where)"
        source = f"`research/{rel}`" if rel else "-"
        rows.append(f"| {tid} | {name} | {where} | {result} | {source} |")
    steps = sorted(run.record.steps, key=lambda s: s.seconds, reverse=True)[:3]
    trace = ", ".join(
        f"{s.step_id} {s.seconds:.2f}s ${s.record.cost_usd if s.record else 0:.4f}"
        for s in steps
    )
    rows.append(f"\nO4, this run's trace (slowest steps): {trace}.")
    return rows


def _in_short(path: Path) -> str:
    """The "**In short:**" line of a research results.md, or why it is missing."""
    if not path.exists():
        return "not measured yet (results file missing)"
    for line in path.read_text(encoding="utf-8").splitlines():
        if line.startswith("**In short:**"):
            return line.removeprefix("**In short:**").strip().replace("|", "/")
    return "no 'In short' line in the results file"


def _money(x: object) -> str:
    return f"${x:,.2f}"


def _share(r: ReplayResult, fixed: ReplayResult) -> str:
    return f"{r.scrap / fixed.scrap:.1%}" if fixed.scrap else "-"


def _method(name: str, r: ReplayResult, fixed: ReplayResult) -> str:
    share = "-" if r is fixed else _share(r, fixed)
    return (
        f"| {name} | {_money(r.scrap)} | {share} | {r.hours:,} | "
        f"{r.zero_share:.1%} ({r.zero_pairs}/{r.pairs}) |"
    )


if __name__ == "__main__":
    main()
