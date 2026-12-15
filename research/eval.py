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
from collections.abc import Callable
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
    SCRAP_SHARE_TO_PASS,
    ZERO_SHARE_TO_PASS,
    Checkpoints,
    Replay,
    ReplayResult,
    check_moves,
    plan_from_switches,
    substitutes_from_key,
)
from research.techniques import Measured, Mode, read_facts, run_techniques
from research.tools.statement4_scores import RIGHT_SHARE_TO_PASS, score_events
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
        "before: seed 2027 hard set, agent max_steps 10, $0.15 per event (the "
        "trace showed get_part 43 calls; 3 events stopped at the step cap)",
        "block 8 agent trace",
        "block_8/agent/results_C_seed2027_steps10.md",
    ),
    (
        "O4",
        "after the fix: max_steps 20, $0.50 per event (usecase.yaml), same set",
        "block 8 agent trace",
        "block_8/agent/results_C_seed2027_steps20.md",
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
    header: list[str] = []  # under the title: run line, errors
    passes: list[str] = []  # section 1 rows: line | need | got | ok
    details: list[str] = []  # section 1 details: measure | value
    research: list[str] = []  # section 2
    seed = "?"
    run_line = (
        f"Run {run.record.status} · {sum(s.status != 'failed' for s in run.record.steps)}"
        f"/{len(run.record.steps)} steps"
    )
    if run.record.error:
        header.append(f"- Error: {run.record.error}")
    if not args.results_out.exists():
        header.append(
            "- No results.json: the run failed or usecase.yaml has no results"
        )
    elif not key_path(data_dir).exists():
        header.append(
            "- No answer key at _key/answer_key.json: write it in data/generate.py"
        )
    else:
        results = load_results(args.results_out)
        key = load_key(data_dir)  # only after the run, and only here
        seed = str(key.seed)
        card.update(
            statement=key.statement,
            seed=key.seed,
            cost_usd=results.cost_usd,
            model_calls=results.model_calls,
            runtime_s=results.runtime_s,
        )
        run_line += (
            f" · {results.model_calls} model calls · ${results.cost_usd:.4f} · "
            f"{results.runtime_s:.1f} s · statement {key.statement}"
        )
        if not results.complete:
            header.append(
                "- PARTIAL results (a step failed): " + "; ".join(results.errors)
            )
        for record_type, key_records in key.records.items():
            if record_type in KEY_ONLY_RECORDS:
                continue
            got = as_dicts(results.records.get(record_type, []))
            ids = ID_FIELDS.get(record_type)
            if not ids:
                details.append(
                    f"| {record_type}: not scored (set ID_FIELDS[{record_type!r}] in "
                    "research/eval.py) | - |"
                )
                continue
            joined = join(key_records, got, ids)
            details.append(
                f"| {record_type}: matched to the key | {joined.coverage:.1%} |"
            )
            if got and joined.coverage == 0:
                details.append(
                    f"| {record_type}: WARNING no result matched a key record on "
                    f"{ids} | - |"
                )
            details.append(
                f"| {record_type}: with evidence | {evidence_rate(joined.results):.1%} |"
            )
            skip = set(ids) | KEY_ONLY_FIELDS.get(record_type, set())
            expected = (
                [f for f in key_records[0] if f not in skip] if key_records else []
            )
            predicted = {f for r in got for f in r}
            for field_name in expected:
                value = (
                    f"{accuracy(joined, field_name):.1%}"
                    if field_name in predicted
                    else "not predicted"
                )
                details.append(f"| {record_type}: {field_name} right | {value} |")
        if "events" in key.records:
            s = score_events(
                as_dicts(results.records.get("events", [])), key.records["events"]
            )
            passes += [
                _pass_row(
                    "substitute right (part and needs_recert)",
                    f"≥ {RIGHT_SHARE_TO_PASS:.0%}",
                    f"{s.right}/{s.total}",
                    s.total > 0 and s.right / s.total >= RIGHT_SHARE_TO_PASS,
                ),
                _pass_row(
                    "substitute failing a hard spec", "0", str(s.unsafe), s.unsafe == 0
                ),
            ]
            details.append(
                f"| events: rejected list exact | {s.rejected_exact}/{s.total} |"
            )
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
            sw_pass, sw_details, research = switches_rows(
                data_dir,
                key.records["events"],
                as_dicts(results.records["switches"]),
                run,
                checkpoints,
                card,
            )
            passes += sw_pass
            details += sw_details

    measured, not_measured = measure_techniques(
        run.record.status != "failed" and args.results_out.exists(),
        data_dir,
        args.techniques,
    )
    by_id = {m.id: m for m in measured}

    lines = [
        f"# Scorecard: seed {seed} (`{shown}`)",
        "",
        f"Main run: {run_line}  ",
        f"Technique measures (§3-§5): {techniques_line(measured, not_measured)}  ",
        f"Generated {datetime.now(UTC):%Y-%m-%d %H:%M} UTC by `make eval`.",
        *header,
        "",
        "## 1. Pass test (Result, 15 points)",
        "",
    ]
    if passes:
        all_ok = all(row.endswith("✅ |") for row in passes)
        lines += [
            "| Line | Need | Got | |",
            "|---|---|---|---|",
            *passes,
            "",
            f"**Pass test: {'PASS' if all_ok else 'FAIL'}**",
        ]
    else:
        lines.append("Not scored: no results or no answer key (see above).")
    if details:
        lines += ["", "Details:", "", "| Measure | Value |", "|---|---|", *details]
    lines += [
        "",
        "## 2. Research: three methods on the same 50 scenarios (Research, 25 points)",
        "",
        *(research or ["Not replayed: no switches results or no answer key."]),
        "",
        "Decision and what failed: `research/decision_note.md`.",
    ]
    lines += required_rows(run, by_id, not_measured)
    lines += optional_rows(run, by_id, not_measured)
    lines += agent_rows(run, by_id, not_measured)
    lines += saved_rows()
    args.out.write_text("\n".join(lines) + "\n", encoding="utf-8")
    print(f"wrote {args.out}")
    # The same numbers as data, for the Studio's Switchover page.
    json_out = args.out.with_suffix(".json")
    json_out.write_text(json.dumps(card, indent=1) + "\n", encoding="utf-8")
    print(f"wrote {json_out}")
    if run.record.status == "failed":
        raise SystemExit(1)


def measure_techniques(
    run_ok: bool,
    data_dir: Path,
    mode: Mode,
    measure: Callable[[Path, Mode], list[Measured]] = run_techniques,
) -> tuple[list[Measured], str]:
    """Measure the techniques on data_dir, only when the main run worked (a
    failed run means no data or a broken chain: measuring it would only add
    failure rows). Returns the rows and, when there are none, why."""
    if not run_ok:
        return [], (
            "not measured: the main run failed (fix the run first; see the error above)"
        )
    rows = measure(data_dir, mode)
    return rows, "" if rows else "not measured (make eval TECHNIQUES=off)"


def techniques_line(measured: list[Measured], not_measured: str) -> str:
    """One header line: which technique sides ran, their model cost and time."""
    if not measured:
        return not_measured
    reasons = sorted({m.not_run for m in measured if m.not_run})
    sides = (
        "free sides only; AI sides " + "; ".join(reasons)
        if reasons
        else "free and AI sides measured (model key set)"
    )
    cost = sum(_dollars(m.facts.get("Cost", "")) for m in measured)
    seconds = sum(m.seconds for m in measured)
    return f"{sides} · ${cost:.4f} model cost · {seconds / 60:.1f} min"


def _dollars(text: str) -> float:
    try:
        return float(text.lstrip("$"))
    except ValueError:
        return 0.0


def _pass_row(line: str, need: str, got: str, ok: bool) -> str:
    return f"| {line} | {need} | {got} | {'✅' if ok else '❌'} |"


def _cell(text: str) -> str:
    return text.replace("|", "/").replace("**", "")


def _with(m: Measured | None, not_measured: str) -> str:
    if m is None:
        return not_measured or "not measured"
    if m.error:
        return m.error
    return m.facts.get("With") or m.not_run or "-"


def _without(m: Measured | None, not_measured: str) -> str:
    if m is None:
        return not_measured or "not measured"
    if m.error:
        return m.error
    return m.facts.get("Without", "-")


def _proven(m: Measured | None) -> str:
    if m is None or m.error:
        return "❌ not measured"
    if "With" in m.facts and "Without" in m.facts:
        return "✅"
    return "⚠️ only without (see §6 for the saved with-run)"


def _step(run: RunResult, step_id: str) -> Any:
    return next((s for s in run.record.steps if s.step_id == step_id), None)


def required_rows(
    run: RunResult, by_id: dict[str, Measured], not_measured: str
) -> list[str]:
    """Section 3: the six required techniques, with evidence from this run."""
    r1, r3, o2 = by_id.get("R1"), by_id.get("R3"), by_id.get("O2")
    graph_out = run.outputs.get("plant_graph")
    graph = graph_out.model_dump(mode="json") if graph_out is not None else {}
    nodes = (
        f"graph built: {sum(graph['node_counts'].values()):,} nodes, "
        f"{sum(graph['edge_counts'].values()):,} edges; "
        if "node_counts" in graph
        else ""
    )
    approvals = [s for s in run.record.steps if s.kind == "approval"]
    approval = (
        ", ".join(f"{s.step_id} {s.status}" for s in approvals) or "no approval step"
    )
    rows = [
        (
            "R1",
            "structured output, validated + repaired",
            "block 6 read_spec_text (model reply checked by a schema; 1 retry)",
            f"with the model: {_with(r1, not_measured)} · rules only: "
            f"{_without(r1, not_measured)}",
        ),
        (
            "R2",
            "labelled test set + methods compared",
            "answer key in _key/ · §1 and §2",
            "3 methods replayed on the same 50 scenarios (§2), scored against the "
            "answer key (§1)",
        ),
        (
            "R3",
            "agent loop with tools and stop conditions",
            "block 8 choose_substitute",
            f"with the agent: {_with(r3, not_measured)} · without: "
            f"{_without(r3, not_measured)}",
        ),
        (
            "R4",
            "knowledge graph used through a tool + raw / clean / kpi layers",
            "blocks 1-4 build it · block 8 agent tool trace_where_used",
            f"{nodes}data loaded raw -> clean -> kpi tables in this run",
        ),
        (
            "R5",
            "approval step + limits",
            "step ok_to_switch · block 11 check_switch_limits",
            f"this run: {approval} · unsafe attempts: {_with(o2, not_measured)}",
        ),
        ("R6", "scorecard written by make eval", "this file", "written now"),
    ]
    out = [
        "",
        "## 3. Required techniques (gate: every one present)",
        "",
        "| Id | Technique | Where | Evidence on this data | |",
        "|---|---|---|---|---|",
    ]
    run_ok = run.record.status != "failed"
    for tid, name, where, evidence in rows:
        if not run_ok:
            evidence = "the main run failed: nothing to show"
        ok = "❌" if "failed" in evidence else "✅"
        out.append(f"| {tid} | {name} | {where} | {_cell(evidence)} | {ok} |")
    return out


def optional_rows(
    run: RunResult, by_id: dict[str, Measured], not_measured: str
) -> list[str]:
    """Section 4: the optional techniques, with vs without, on this data."""
    out = [
        "",
        "## 4. Optional techniques, with vs without (Agentic, 4 points each, max 16)",
        "",
        "| Id | Technique | Test on this data | With | Without | Proven |",
        "|---|---|---|---|---|---|",
    ]
    for tid in ("O1", "O2", "O3"):
        m = by_id.get(tid)
        name = m.technique if m else tid
        test = m.test_set if m else "-"
        out.append(
            f"| {tid} | {name} | {test} | {_cell(_with(m, not_measured))} | "
            f"{_cell(_without(m, not_measured))} | {_proven(m)} |"
        )
    steps = sorted(run.record.steps, key=lambda s: s.seconds, reverse=True)[:3]
    slowest = ", ".join(f"{s.step_id} {s.seconds:.1f} s" for s in steps)
    r3 = by_id.get("R3")
    trace = r3.facts.get("Trace", "") if r3 else ""
    out.append(
        f"| O4 | tracing with cost and latency per step | this run's trace "
        f"(runs/*.json) + the agent's trace on the R3 set | slowest steps: "
        f"{slowest}{'; agent ' + _cell(trace) if trace else ''} | no trace: a "
        "problem stays hidden | ✅ problem found and fixed: §6 O4 |"
    )
    return out


def agent_rows(
    run: RunResult, by_id: dict[str, Measured], not_measured: str
) -> list[str]:
    """Section 5: how the agent checks itself and stops or asks (+4 points)."""
    choose = _step(run, "choose")
    limits = (
        ", ".join(
            f"{k} {choose.settings[k]}"
            for k in ("max_steps", "budget_usd_per_event", "max_agent_events")
            if k in choose.settings
        )
        if choose is not None
        else "-"
    )
    r3 = by_id.get("R3")
    stops = (
        r3.facts.get("Stops") or r3.not_run or r3.error
        if r3
        else not_measured or "not measured"
    )
    return [
        "",
        "## 5. The agent checks its own work, stops or asks (Agentic, +4 points)",
        "",
        "| Check | On this data |",
        "|---|---|",
        "| Its readings are re-checked by code: each quoted value and unit must "
        "occur exactly once in the spec text, then code converts units and "
        "re-applies the hard-spec rule | rejected readings go to a person |",
        f"| It stops at its limits (usecase.yaml) | {limits} |",
        f"| How the agent's events ended (R3 set) | {_cell(stops)} |",
        "| Unclear, flagged or stopped -> a person decides, with a reason | "
        "`person_reason` on every needs_person event |",
    ]


def saved_rows() -> list[str]:
    """Section 6: the saved research runs (our seeds), short form."""
    out = [
        "",
        "## 6. Saved research runs (for reference)",
        "",
        "Rerun a research script to update its file; this table is read now.",
        "",
        "| Id | Run | With | Without | Source |",
        "|---|---|---|---|---|",
    ]
    for tid, name, _where, rel in TECHNIQUES:
        if not rel:
            continue
        facts = read_facts(RESEARCH / rel)
        if "With" in facts or "Without" in facts:
            with_, without = facts.get("With", "-"), facts.get("Without", "-")
        else:
            with_, without = facts.get("In short", "not measured yet"), "-"
        out.append(
            f"| {tid} | {name} | {_cell(with_)} | {_cell(without)} | `research/{rel}` |"
        )
    return out


def switches_rows(
    data_dir: Path,
    key_events: list[dict[str, Any]],
    switches: list[dict[str, Any]],
    run: RunResult,
    checkpoints: Checkpoints | None,
    card: dict[str, Any] | None = None,
) -> tuple[list[str], list[str], list[str]]:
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
    pass_rows = [
        _pass_row(
            "total scrap vs the fixed rule",
            f"≤ {SCRAP_SHARE_TO_PASS:.0%}",
            f"{_share(ours, fixed)} ({_money(ours.scrap)} vs {_money(fixed.scrap)})",
            ours.scrap_ok(fixed),
        ),
        _pass_row(
            "zero stoppage, scenario x line pairs",
            f"≥ {ZERO_SHARE_TO_PASS:.0%}",
            f"{ours.zero_share:.1%} ({ours.zero_pairs}/{ours.pairs})",
            ours.zero_share >= ZERO_SHARE_TO_PASS,
        ),
        _pass_row(
            "moves breaking a limit", "0", f"{len(broken)} of {moves:,}", not broken
        ),
    ]
    detail_rows = [
        f"| switches: stoppage hours, all 50 scenarios | {ours.hours:,} |",
        f"| switches: replay | key's substitutes; {seconds:.1f} s; {replayed} "
        f"scenarios replayed, {restored} from checkpoints |",
        *(f"| switches: limit break | {b} |" for b in broken[:10]),
    ]
    rows = [
        "| Method | Scrap $ | vs fixed rule | Stoppage h | Zero-stoppage pairs |",
        "|---|---|---|---|---|",
        _method("fixed rule (statement baseline)", fixed, fixed),
    ]
    if once is not None:
        rows.append(_method("optimise once (block 9: $plan.switches)", once, fixed))
    rows.append(_method("**re-plan daily (our answer: results.json)**", ours, fixed))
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
                # Each scenario's own figures, in scenario order: the Studio's Report charts them
                "scenarios": [
                    {
                        "scenario_id": s,
                        "scrap": float(r.per_scenario[s][0]),
                        "hours": r.per_scenario[s][1],
                        "pairs": r.per_scenario_pairs.get(s, (0, 0))[0],
                        "zero_pairs": r.per_scenario_pairs.get(s, (0, 0))[1],
                    }
                    for s in sorted(r.per_scenario)
                ],
            }
            for method, label, r in methods
        ]
    return pass_rows, detail_rows, rows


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
