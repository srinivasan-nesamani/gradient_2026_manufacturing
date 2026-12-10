"""Block 8 with vs without the agent (and block 6 with vs without the AI reader).

    uv run --env-file .env python -m research.block_8.agent.measure_agent
    uv run --env-file .env python -m research.block_8.agent.measure_agent --repeats 3
    uv run python -m research.block_8.agent.measure_agent --variants A     (free, offline)

Three variants on the same data (research/tools/with_without.py):

  A  rules only, code decides       block 6 rules; block 8 code (free baseline)
  B  AI reading, code decides       block 6 rules + model; block 8 code
  C  AI reading + agent             block 6 rules + model; block 8 agent on

A vs B measures block 6's model fallback (structured output, req. technique);
B vs C measures the agent (agent loop + stop conditions, req. technique). Every
variant sets both blocks explicitly, so local test settings in usecase.yaml do
not leak in. Scored against the answer key (research only; blocks never see it).

Costs (seed 42, placeholder price): A $0; B ~$0.90; C ~$0.90 + up to $0.10 per
unclear event. MODEL_BUDGET_USD in .env caps each run; set it to 3 for C.
Writes research/block_8/agent/results.md.
"""

from __future__ import annotations

import argparse
from pathlib import Path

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
    tracing_table,
    variants_table,
)
from usecase.run import ROOT, RunResult

OUT = Path(__file__).resolve().parent / "results.md"
AI_READ = {"method": "rules+model", "max_model_parts": 250}
VARIANTS = {
    "A": Variant(
        "A: rules, code",
        {
            "specs": {"method": "rules", "max_model_parts": 0},
            "choose": {"use_agent": False},
        },
        note="free baseline; what make eval does",
    ),
    "B": Variant(
        "B: AI reading, code",
        {"specs": AI_READ, "choose": {"use_agent": False}},
        uses_model=True,
        note="block 6 model fallback on",
    ),
    "C": Variant(
        "C: AI reading + agent",
        {"specs": AI_READ, "choose": {"use_agent": True}},
        uses_model=True,
        note="block 8 agent on unclear events",
    ),
}
NAMES = [
    "right",
    "unsafe",
    "rejected_exact",
    "unsure",
    "agent_events",
    "confirm",
    "concern",
    "stopped",
    "needs_person",
    "model_calls",
    "cost_usd",
]


def metrics(run: RunResult, key: AnswerKey | None) -> Metrics:
    cand = run.outputs["candidates"].model_dump(mode="json")["events"]
    chosen = run.outputs["choose"].model_dump(mode="json")["events"]
    agents = [c["agent"] for c in chosen if c.get("agent")]
    out: Metrics = {
        "unsure": sum(len(e["unsure"]) for e in cand),
        "agent_events": len(agents),
        "confirm": sum(a["verdict"] == "confirm" for a in agents),
        "concern": sum(a["verdict"] == "concern" for a in agents),
        "stopped": sum(a["verdict"] is None for a in agents),
        "needs_person": sum(c["status"] == "needs_person" for c in chosen),
        "model_calls": run.record.total_model_calls,
        "cost_usd": round(run.record.total_cost_usd, 4),
    }
    if key is not None:
        s = score_events(chosen, key.records["events"])
        out |= {
            "right": f"{s.right}/{s.total}",
            "unsafe": s.unsafe,
            "rejected_exact": f"{s.rejected_exact}/{s.total}",
        }
    return out


def per_event_table(trials: list[Trial]) -> list[str]:
    """First run of each variant, per event, next to the key."""
    first = {t.variant.name: t for t in reversed(trials)}  # earliest run wins
    names = list(dict.fromkeys(t.variant.name for t in trials))
    data_dir = trials[0].data_dir
    key_events: dict[str, dict[str, object]] = (
        {e["event_id"]: e for e in load_key(data_dir).records["events"]}
        if key_path(data_dir).exists()
        else {}
    )
    rows = []
    events = [
        e["event_id"]
        for e in first[names[0]].run.outputs["choose"].model_dump()["events"]
    ]
    for event_id in events:
        k = key_events.get(event_id, {})
        correct = k.get("correct_substitute") or "none"
        row: list[object] = [
            event_id,
            f"{correct}{' (recert)' if k.get('needs_recert') else ''}" if k else "-",
            ", ".join(k.get("tags", [])) if k else "",  # type: ignore[arg-type]
        ]
        for name in names:
            c = next(
                e
                for e in first[name]
                .run.outputs["choose"]
                .model_dump(mode="json")["events"]
                if e["event_id"] == event_id
            )
            ours = c["substitute"] or "none"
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
            extra = f", agent {agent['verdict'] or agent['stop']}" if agent else ""
            row.append(f"{ours}{mark} ({c['status']}{extra})")
        rows.append(row)
    return md_table(["event", "answer key", "tags", *names], rows)


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument(
        "--data-dirs", type=Path, nargs="+", default=[ROOT / "data/out/s42"]
    )
    parser.add_argument("--variants", default="ABC", help="which of A, B, C to run")
    parser.add_argument("--repeats", type=int, default=2, help="runs per model variant")
    parser.add_argument("--out", type=Path, default=OUT)
    args = parser.parse_args()
    variants = [VARIANTS[v] for v in args.variants.upper() if v in VARIANTS]

    trials = run_trials(variants, args.data_dirs, metrics, repeats=args.repeats)

    by_name = {t.variant.name: t for t in trials if t.repeat == 1}
    headline = "; ".join(
        f"{name}: {t.metrics.get('right', '?')} right, {t.metrics['unsure']} unsure, "
        f"${t.metrics['cost_usd']}"
        for name, t in by_name.items()
    )
    report = Report(
        "Block 8 agent and block 6 AI reader: with vs without",
        short=f"substitutes right out of the events (pass test: at least 80%, and 0 "
        f"unsafe), first run of each variant: {headline}.",
        script="research/block_8/agent/measure_agent.py",
        rerun=[
            "uv run python -m research.block_8.agent.measure_agent --variants A   # free",
            "uv run --env-file .env python -m research.block_8.agent.measure_agent",
        ],
    )
    report.add(
        "What is being tested",
        [
            "Block 7 checks hard specs only on parts block 6 could read. Offline, block "
            "6 reads the structured spec texts by rules and leaves the free-form ones "
            "unread, so block 7 marks those parts **unsure**: a cheaper qualifying part "
            "can hide among them and block 8 then picks a dearer one.",
            "",
            "- **Block 6's model fallback** reads the free-form texts (the model copies "
            "excerpts; code checks them, converts units and decides).",
            "- **Block 8's agent** runs only on unclear events (an unsure part is "
            "cheaper than the top choice). It reads those parts with id-only tools and "
            "confirms the top choice or raises a concern for a person. It can never "
            "change the substitute: a code check refuses anything but block 7's top "
            "choice.",
        ],
    )
    report.add(
        "What is compared (where it is switched on)",
        [
            *variants_table(variants),
            "",
            "In usecase/usecase.yaml these are step settings: `specs` (block 6) "
            "`method`, `max_model_parts`; `choose` (block 8) `use_agent`. Defaults are "
            "off, so make demo / make eval cost nothing.",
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
            "- **unsure**: parts block 7 could not judge, summed over events.",
            "- **agent_events / confirm / concern / stopped**: events the agent ran on "
            "and how they ended (stopped = step cap, budget, repeated call, refused "
            "twice or model error; a person checks).",
            "- Several runs are shown as mean (min-max): model replies vary.",
        ],
    )
    report.add("Per event (first run of each variant)", per_event_table(trials))
    report.add("Cost and time per step", tracing_table(trials))
    last = trials[-1]
    shown = [
        c["event_id"]
        for c in last.run.outputs["choose"].model_dump(mode="json")["events"]
        if c.get("agent") or c["status"] == "needs_person"
    ][:3] or ["EV01"]
    examples: list[str] = [
        f"From the last run ({last.variant.name}). Each table follows one event's "
        "parts through blocks 5 -> 6 -> 7 -> 8 (research/tools/lineage.py).",
        "",
    ]
    for event_id in shown:
        examples += [*event_lineage(last.run.outputs, event_id), ""]
    report.add("Examples: how upstream results reach block 8", examples)
    report.add(
        "Limits",
        [
            "- One generated data set unless more --data-dirs are given; judges use "
            "other seeds.",
            "- The agent cannot raise the score by itself (it never changes the "
            "substitute); its value is flagging events a person should check. Score "
            "gains come from block 6 reading more parts.",
            "- Costs use MODEL_PRICE_PER_MTOK; without it a placeholder price is used.",
        ],
    )
    print(f"written: {report.write(args.out)}")


if __name__ == "__main__":
    main()
