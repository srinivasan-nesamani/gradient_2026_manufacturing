"""Block 8 with vs without the agent, on the hard test set.

    uv run python -m research.block_8.agent.make_hard_data          (once, free)
    uv run python -m research.block_8.agent.measure_agent --variants A   (free)
    uv run --env-file .env python -m research.block_8.agent.measure_agent

Three variants on the same data (research/tools/with_without.py). Block 6 reads
by rules only in all three, so the only difference is block 8:

  A  without agent            code's choice (what make eval does)
  B  agent, scope all         agent on every event with something to check
  C  agent, scope unclear     agent only where an unsure part is cheaper

The hard set (make_hard_data.py) rewrites ~20 spec texts of correct
substitutes, near-misses and other passing parts in phrasings the rules cannot
read, so block 7 marks them unsure. Without the agent a cheaper correct part can
hide among them; with it, the agent reads them and proposes fields that CODE
re-checks and re-ranks. Scored against the answer key (research only; blocks
never see it). Model variants run --repeats times (default 2); spread shown.
Writes research/block_8/agent/results.md.
"""

from __future__ import annotations

import argparse
from collections import Counter
from pathlib import Path
from typing import Any

from contract.scoring import AnswerKey, key_path, load_key
from research.tools.lineage import event_lineage
from research.tools.report import Report, md_table
from research.tools.statement4_scores import score_events
from research.tools.with_without import (
    Metrics,
    Trial,
    Variant,
    results_table,
    run_trials,
    shown,
    tracing_table,
    variants_table,
)
from usecase.run import ROOT, RunResult

OUT = Path(__file__).resolve().parent / "results.md"
HARD = ROOT / "data/out/s42_b8_hard"
RULES = {"method": "rules", "max_model_parts": 0}
VARIANTS = {
    "A": Variant(
        "A: without agent",
        {"specs": RULES, "choose": {"use_agent": False}},
        note="code's choice; free",
    ),
    "B": Variant(
        "B: agent, scope all",
        {"specs": RULES, "choose": {"use_agent": True, "agent_scope": "all"}},
        uses_model=True,
        note="agent on every event (option)",
    ),
    "C": Variant(
        "C: agent, scope unclear",
        {"specs": RULES, "choose": {"use_agent": True, "agent_scope": "unclear"}},
        uses_model=True,
        note="block 8 default: only events with a cheaper unsure part",
    ),
}
NAMES = [
    "right",
    "unsafe",
    "rejected_exact",
    "needs_person",
    "unsure",
    "agent_events",
    "answered",
    "stopped",
    "proposals",
    "steps_per_event",
    "model_calls",
    "cost_usd",
    "seconds",
]


def _events(run: RunResult) -> list[dict[str, Any]]:
    events: list[dict[str, Any]] = run.outputs["choose"].model_dump(mode="json")[
        "events"
    ]
    return events


def metrics(run: RunResult, key: AnswerKey | None) -> Metrics:
    cand = run.outputs["candidates"].model_dump(mode="json")["events"]
    chosen = _events(run)
    agents = [c["agent"] for c in chosen if c.get("agent")]
    ran = [a for a in agents if a["steps"]]
    choose_step = next(s for s in run.record.steps if s.step_id == "choose")
    out: Metrics = {
        "unsure": sum(len(e["unsure"]) for e in cand),
        "agent_events": len(agents),
        "answered": sum(a["stop"] == "answer" for a in agents),
        "stops": ", ".join(
            f"{stop} {n}" for stop, n in Counter(a["stop"] for a in agents).items()
        ),
        "stopped": sum(a["stop"] != "answer" for a in agents),
        "proposals": sum(len(a["proposals_used"]) for a in agents),
        "steps_per_event": (
            round(sum(a["steps"] for a in ran) / len(ran), 2) if ran else 0
        ),
        "needs_person": sum(c["status"] == "needs_person" for c in chosen),
        "model_calls": run.record.total_model_calls,
        "cost_usd": round(run.record.total_cost_usd, 4),
        "seconds": round(choose_step.seconds, 1),
    }
    if key is not None:
        s = score_events(chosen, key.records["events"])
        out |= {
            "right": f"{s.right}/{s.total}",
            "unsafe": s.unsafe,
            "rejected_exact": f"{s.rejected_exact}/{s.total}",
        }
    return out


def _short(m: Metrics) -> str:
    return (
        f"{m.get('right', '?')} right, {m.get('unsafe', '?')} unsafe, "
        f"{m['needs_person']} to a person, ${m['cost_usd']}"
    )


def _facts(by_name: dict[str, Trial]) -> dict[str, str]:
    """Headline numbers for the scorecard: with (C) / without (A) the agent, how
    the agent's events ended, and its busiest tool (the trace)."""
    facts: dict[str, str] = {}
    with_agent = by_name.get(VARIANTS["C"].name)
    if with_agent is not None:
        facts["With"] = _short(with_agent.metrics)
    if VARIANTS["A"].name in by_name:
        facts["Without"] = _short(by_name[VARIANTS["A"].name].metrics)
    if with_agent is not None:
        m = with_agent.metrics
        facts["Stops"] = (
            f"{m['agent_events']} agent events: {m['stops'] or 'none'}; "
            f"{m['needs_person']} to a person; {m.get('unsafe', '?')} unsafe"
        )
        calls: Counter[str] = Counter()
        cost: Counter[str] = Counter()
        for c in _events(with_agent.run):
            for step in (c.get("agent") or {}).get("trace", []):
                calls[step["tool"]] += 1
                cost[step["tool"]] += step["cost_usd"]
        if calls:
            tool, n = calls.most_common(1)[0]
            facts["Trace"] = (
                f"busiest tool {tool}: {n} calls, ${cost[tool]:.4f} "
                f"({sum(calls.values())} agent steps in all)"
            )
    return facts


def per_event_table(trials: list[Trial]) -> list[str]:
    """First run of each variant, per event, next to the key."""
    first = {t.variant.name: t for t in reversed(trials)}  # earliest run wins
    names = list(dict.fromkeys(t.variant.name for t in trials))
    data_dir = trials[0].data_dir
    key_events: dict[str, dict[str, Any]] = (
        {e["event_id"]: e for e in load_key(data_dir).records["events"]}
        if key_path(data_dir).exists()
        else {}
    )
    rows = []
    for event_id in [e["event_id"] for e in _events(first[names[0]].run)]:
        k = key_events.get(event_id, {})
        correct = k.get("correct_substitute") or "none"
        row: list[object] = [
            event_id,
            f"{correct}{' (recert)' if k.get('needs_recert') else ''}" if k else "-",
        ]
        for name in names:
            c = next(e for e in _events(first[name].run) if e["event_id"] == event_id)
            mark = ""
            if k:
                ok = (c["substitute"] or None) == (
                    k.get("correct_substitute") or None
                ) and (
                    c["substitute"] is None
                    or c["needs_recert"] == k.get("needs_recert")
                )
                mark = " ✓" if ok else " ✗"
            agent = c.get("agent")
            extra = ""
            if agent:
                extra = f", {agent['stop']} in {agent['steps']} step(s)"
                if agent["proposals_used"]:
                    extra += f", read {len(agent['proposals_used'])}"
            row.append(f"{c['substitute'] or 'none'}{mark} ({c['status']}{extra})")
        rows.append(row)
    return md_table(["event", "answer key", *names], rows)


def agent_step_table(trials: list[Trial]) -> list[str]:
    """The agent's own trace: per tool, steps per run, seconds and cost each."""
    rows = []
    groups: dict[tuple[str, str], list[Trial]] = {}
    for t in trials:
        groups.setdefault((shown(t.data_dir), t.variant.name), []).append(t)
    for (data, variant), group in groups.items():
        per_tool: dict[str, list[tuple[float, float]]] = {}
        for t in group:
            for c in _events(t.run):
                for s in (c.get("agent") or {}).get("trace", []):
                    per_tool.setdefault(s["tool"], []).append(
                        (s["seconds"], s["cost_usd"])
                    )
        for tool, values in sorted(per_tool.items()):
            n = len(values)
            rows.append(
                [
                    data,
                    variant,
                    tool,
                    f"{n / len(group):g}",
                    f"{sum(v[0] for v in values) / n:.1f}",
                    f"${sum(v[1] for v in values) / n:.4f}",
                ]
            )
    if not rows:
        return ["No agent steps (no model variant run)."]
    return md_table(
        ["data", "variant", "tool", "steps per run", "seconds/step", "cost/step"],
        rows,
    )


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--data-dirs", type=Path, nargs="+", default=[HARD])
    parser.add_argument("--variants", default="ABC", help="which of A, B, C to run")
    parser.add_argument("--repeats", type=int, default=2, help="runs per model variant")
    parser.add_argument("--out", type=Path, default=OUT)
    args = parser.parse_args()
    for d in args.data_dirs:
        if not d.exists():
            raise SystemExit(
                f"{d} is missing: run `uv run python -m "
                "research.block_8.agent.make_hard_data` first"
            )
    variants = [VARIANTS[v] for v in args.variants.upper() if v in VARIANTS]

    trials = run_trials(variants, args.data_dirs, metrics, repeats=args.repeats)

    by_name = {t.variant.name: t for t in reversed(trials)}
    headline = "; ".join(
        f"{name}: {t.metrics.get('right', '?')} right, "
        f"{t.metrics.get('unsafe', '?')} unsafe, "
        f"{t.metrics['needs_person']} to a person, ${t.metrics['cost_usd']}"
        for name, t in by_name.items()
    )
    report = Report(
        "Block 8 agent: with vs without, on the hard test set",
        facts=_facts(by_name)
        | {"Cost": f"${sum(t.run.record.total_cost_usd for t in trials):.4f}"},
        short=f"substitutes right (pass test: at least 80%, and 0 unsafe), first "
        f"run of each variant: {headline}.",
        script="research/block_8/agent/measure_agent.py",
        rerun=[
            "uv run python -m research.block_8.agent.make_hard_data   # free",
            "uv run python -m research.block_8.agent.measure_agent --variants A",
            "uv run --env-file .env python -m research.block_8.agent.measure_agent",
        ],
    )
    report.add(
        "What is being tested",
        [
            "On generated data block 6's rules read every spec text, so block 7 has "
            "no unsure part and the agent can only confirm. The hard set "
            "(`make_hard_data.py`, from a fresh `make data` folder) rewrites 20 spec "
            "texts (6 correct substitutes, 8 near-misses, 6 other passing parts) in "
            "three phrasings the rules have never seen, some with the rating in "
            "another unit (kN -> N). The facts stay true, so the answer key is "
            "unchanged; the script asserts the rules fail on exactly those 20.",
            "",
            "- **Without the agent** block 7 marks them unsure and block 8 picks the "
            "best part code could read: a dearer one when the correct part is hidden.",
            "- **With the agent** it reads the unsure parts through id-only tools and "
            "proposes their spec fields in a fixed schema. Code re-checks them with "
            "the hard-spec rule and re-ranks; a self-check refuses any substitute "
            "that is not code's top choice. Cheaper unsure parts left unread, "
            "flagged texts and any stop (step cap, budget, repeated call, refused "
            "twice) go to a person.",
        ],
    )
    report.add(
        "What is compared (where it is switched on)",
        [
            *variants_table(variants),
            "",
            "Block 8 settings in usecase/usecase.yaml step `choose`: `use_agent` "
            "(default off, so make demo / make eval cost nothing) and `agent_scope` "
            "(all | unclear).",
        ],
    )
    report.add(
        "Results",
        [
            *results_table(trials, NAMES),
            "",
            "- **right**: substitute (part_id and needs_recert) equals the answer key.",
            "- **unsafe**: a substitute that fails a hard spec (must be 0).",
            "- **rejected_exact**: the near-miss list equals the key's.",
            "- **needs_person**: events sent to a person.",
            "- **unsure**: parts block 7 could not judge, summed over events.",
            "- **agent_events / answered / stopped**: events the agent ran on and how "
            "they ended. **proposals**: unsure parts whose agent-read fields code "
            "re-checked. **steps_per_event**: mean agent steps.",
            "- **seconds**: the choose step. Model variants: mean (min-max) over runs.",
        ],
    )
    report.add("Per event (first run of each variant)", per_event_table(trials))
    report.add("Agent tracing: time and cost per step", agent_step_table(trials))
    report.add("Cost and time per pipeline step", tracing_table(trials))
    last = trials[-1]
    examples_for = [
        e["event_id"]
        for e in _events(last.run)
        if (e.get("agent") or {}).get("proposals_used")
    ][:2] or ["EV01"]
    examples: list[str] = [
        f"From the last run ({last.variant.name}). Each table follows one event's "
        "parts through blocks 5 -> 6 -> 7 -> 8 (research/tools/lineage.py).",
        "",
    ]
    for event_id in examples_for:
        examples += [*event_lineage(last.run.outputs, event_id), ""]
    report.add("Examples: how upstream results reach block 8", examples)
    report.add(
        "Limits",
        [
            "- One hard set built from seed 42 unless more --data-dirs are given; "
            "the rewrites are ours, so real supplier texts may be harder.",
            "- On generated data the rules read everything, so the agent only "
            "confirms code's pick there; its value shows only where rules fail.",
            "- Costs use MODEL_PRICE_PER_MTOK; without it a placeholder price is used.",
        ],
    )
    print(f"written: {report.write(args.out)}")


if __name__ == "__main__":
    main()
