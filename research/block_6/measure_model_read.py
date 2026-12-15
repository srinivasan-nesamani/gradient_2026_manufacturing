"""Block 6 with vs without the model, on the model-reading test set.

    uv run python -m research.block_6.make_model_data --src data/out/s42 \
        --out data/out_s42_model_read                                  (free)
    uv run python -m research.block_6.measure_model_read \
        --data-dir data/out_s42_model_read --variants A                (free)
    uv run --env-file .env python -m research.block_6.measure_model_read \
        --data-dir data/out_s42_model_read

Two variants on the same data (research/tools/with_without.py); block 8's agent
is off in both, so the only difference is block 6:
  A  rules only        block 6 reads by rules; the ~20 rewritten texts fail
  B  rules + model     block 6's model reads the texts the rules cannot
Per run, over the rewritten parts (the truth file make_model_data.py wrote):
  read_right   the reading equals the true facts exactly
  read_wrong   a reading was kept but differs from the truth (the risk)
  failed       no reading (the part stays unsure for block 7)
plus substitutes right / unsafe against the answer key (the pass-test number),
model calls and cost. Model variants run --repeats times; spread shown.
Writes research/block_6/results.md unless --out is given.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any

from contract.scoring import AnswerKey
from research.tools.report import Report
from research.tools.statement4_scores import score_events
from research.tools.with_without import (
    Metrics,
    Variant,
    results_table,
    run_trials,
    tracing_table,
    variants_table,
)
from usecase.run import RunResult

OUT = Path(__file__).resolve().parent / "results.md"
TRUTH_DIR = Path(__file__).resolve().parent / "model_read"
NO_AGENT = {"use_agent": False}
VARIANTS = {
    "A": Variant(
        "A: rules only",
        {"specs": {"method": "rules", "max_model_parts": 0}, "choose": NO_AGENT},
        note="free",
    ),
    "B": Variant(
        "B: rules + model",
        {"specs": {"method": "rules+model", "max_model_parts": 50}, "choose": NO_AGENT},
        uses_model=True,
        note="block 6's model reads what the rules cannot",
    ),
}
NAMES = [
    "read_right",
    "read_wrong",
    "failed",
    "right",
    "unsafe",
    "needs_person",
    "model_calls",
    "cost_usd",
]


def make_metrics(truth: dict[str, dict[str, Any]]) -> Any:
    """metrics(run, key) over the rewritten parts in `truth` (part_id -> facts)."""

    def metrics(run: RunResult, key: AnswerKey | None) -> Metrics:
        specs = {
            s["part_id"]: s
            for s in run.outputs["specs"].model_dump(mode="json")["specs"]
        }
        right = wrong = failed = 0
        for part_id, facts in truth.items():
            got = specs[part_id]["fields"]
            if got is None:
                failed += 1
            elif {k: got[k] for k in facts} == facts:
                right += 1
            else:
                wrong += 1
        chosen = run.outputs["choose"].model_dump(mode="json")["events"]
        out: Metrics = {
            "read_right": f"{right}/{len(truth)}",
            "read_wrong": wrong,
            "failed": failed,
            "needs_person": sum(c["status"] == "needs_person" for c in chosen),
            "model_calls": run.record.total_model_calls,
            "cost_usd": round(run.record.total_cost_usd, 4),
        }
        if key is not None:
            s = score_events(chosen, key.records["events"])
            out |= {"right": f"{s.right}/{s.total}", "unsafe": s.unsafe}
        return out

    return metrics


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--data-dir", type=Path, required=True)
    parser.add_argument(
        "--truth", type=Path, help="default: model_read/<data dir name>.json"
    )
    parser.add_argument("--variants", default="AB", help="which of A, B to run")
    parser.add_argument("--repeats", type=int, default=2, help="runs per model variant")
    parser.add_argument("--out", type=Path, default=OUT)
    args = parser.parse_args()
    truth_path = args.truth or TRUTH_DIR / f"{args.data_dir.resolve().name}.json"
    if not args.data_dir.exists() or not truth_path.exists():
        raise SystemExit(
            f"{args.data_dir} or {truth_path} is missing: run `uv run python -m "
            "research.block_6.make_model_data` first"
        )
    parts = json.loads(truth_path.read_text(encoding="utf-8"))["parts"]
    truth = {p: info["truth"] for p, info in parts.items()}
    variants = [VARIANTS[v] for v in args.variants.upper() if v in VARIANTS]

    trials = run_trials(
        variants, [args.data_dir], make_metrics(truth), repeats=args.repeats
    )

    by_name = {t.variant.name: t for t in reversed(trials)}  # first run wins
    headline = "; ".join(
        f"{name}: {t.metrics['read_right']} texts read right "
        f"({t.metrics['read_wrong']} wrong), substitutes "
        f"{t.metrics.get('right', '?')} right, {t.metrics.get('unsafe', '?')} "
        f"unsafe, ${t.metrics['cost_usd']}"
        for name, t in by_name.items()
    )
    report = Report(
        "Block 6 model reading: with vs without, on the model-reading test set",
        short=f"{len(truth)} spec texts only a model can read; first run of each "
        f"variant: {headline}.",
        script="research/block_6/measure_model_read.py",
        facts={
            name: f"{t.metrics['read_right']} texts read right "
            f"({t.metrics['read_wrong']} wrong), substitutes "
            f"{t.metrics.get('right', '?')} right, {t.metrics.get('unsafe', '?')} "
            f"unsafe, ${t.metrics['cost_usd']}"
            for name, t in (
                ("With", by_name.get(VARIANTS["B"].name)),
                ("Without", by_name.get(VARIANTS["A"].name)),
            )
            if t is not None
        }
        | {"Cost": f"${sum(t.run.record.total_cost_usd for t in trials):.4f}"},
        rerun=[
            "uv run python -m research.block_6.make_model_data --src data/out/s42 "
            "--out data/out_s42_model_read   # free",
            "uv run --env-file .env python -m research.block_6.measure_model_read "
            "--data-dir data/out_s42_model_read",
        ],
    )
    report.add("Variants", variants_table(variants))
    report.add("Results", results_table(trials, NAMES))
    report.add("Cost and time per step", tracing_table(trials))
    args.out.write_text(report.text(), encoding="utf-8")
    print(f"written: {args.out}")


if __name__ == "__main__":
    main()
