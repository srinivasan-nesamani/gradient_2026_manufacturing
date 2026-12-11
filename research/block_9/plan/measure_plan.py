"""Block 9 "optimise once" vs the fixed rule, over the 50 scenarios (offline, free).

    uv run python -m research.block_9.plan.measure_plan
    uv run python -m research.block_9.plan.measure_plan --data-dirs data/out/s42 data/out/s7

Runs the use case (no model) once per block 9 setting margin_batches = 0, 1, 2
(research/tools/with_without.py), takes block 9's switches records, and replays
all 50 scenarios with research/simulator.py (the independent checker's simulator):

  fixed rule      statement baseline: switch at the first batch on/after the
                  notice date at whose start usable old stock <= safety stock
  block 9, m      the scenario-0 plan, the same in every scenario (no re-planning)
  key cutoffs     reference: the answer key's scenario-0 best switch per line,
                  replayed the same way (research only)

Pass-test lines (statement): total scrap <= half the fixed rule's, zero stoppage
in >= 90% of scenario x line pairs. Replays use our block 8 substitutes (the
judges use the key's; the eval scorecard shows whether they agree).
Writes research/block_9/plan/results.md.
"""

from __future__ import annotations

import argparse
from pathlib import Path
from typing import Any

from contract.scoring import AnswerKey, key_path, load_key
from research.simulator import (
    Replay,
    ReplayResult,
    plan_from_switches,
    substitutes_from_events,
)
from research.tools.report import Report, md_table
from research.tools.with_without import (
    Metrics,
    Trial,
    Variant,
    run_trials,
    shown,
    tracing_table,
    variants_table,
)
from usecase.run import ROOT, RunResult

OUT = Path(__file__).resolve().parent / "results.md"
OFFLINE: dict[str, dict[str, Any]] = {
    "specs": {"method": "rules"},
    "choose": {"use_agent": False},
}
MARGINS = (0, 1, 2)
VARIANTS = [
    Variant(f"block 9, margin {m}", {**OFFLINE, "plan": {"margin_batches": m}})
    for m in MARGINS
]

_replays: dict[Path, Replay] = {}


def _replay(run: RunResult) -> Replay:
    data_dir = Path(run.record.data_dir)
    if data_dir not in _replays:
        events = run.outputs["choose"].model_dump(mode="json")["events"]
        _replays[data_dir] = Replay(data_dir, substitutes_from_events(events))
    return _replays[data_dir]


def _numbers(r: ReplayResult, fixed: ReplayResult | None) -> Metrics:
    out: Metrics = {
        "scrap_usd": f"{r.scrap:,.2f}",
        "stoppage_h": r.hours,
        "zero_stop_pairs": f"{r.zero_share:.1%} ({r.zero_pairs}/{r.pairs})",
    }
    if fixed is not None:
        share = r.scrap / fixed.scrap if fixed.scrap else 0
        out["scrap_vs_fixed"] = f"{share:.1%}"
        out["pass_test"] = "PASS" if r.passes_against(fixed) else "FAIL"
    return out


def metrics(run: RunResult, key: AnswerKey | None) -> Metrics:
    replay = _replay(run)
    fixed = replay.fixed_rule()
    switches = run.outputs["plan"].model_dump(mode="json")["switches"]
    out = _numbers(replay.replay(plan_from_switches(switches)), fixed)
    if key is not None:
        cutoffs = {
            (c["event_id"], c["line_id"]): c["best_switch_batch_no"]
            for c in key.records.get("cutoffs", [])
        }
        ours = {
            (s["event_id"], s["line_id"]): s["switch_batch_no"]
            for s in switches
            if s["scenario_id"] == 0
        }
        same = sum(ours.get(k) == v for k, v in cutoffs.items())
        out["same_as_key_cutoffs"] = f"{same}/{len(cutoffs)}"
    return out


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument(
        "--data-dirs", type=Path, nargs="+", default=[ROOT / "data/out/s42"]
    )
    parser.add_argument("--out", type=Path, default=OUT)
    args = parser.parse_args()

    trials: list[Trial] = run_trials(VARIANTS, args.data_dirs, metrics)
    names = [
        "scrap_usd",
        "scrap_vs_fixed",
        "stoppage_h",
        "zero_stop_pairs",
        "pass_test",
        "same_as_key_cutoffs",
    ]
    rows: list[list[object]] = []
    for data_dir in args.data_dirs:
        data_dir = data_dir.resolve()
        group = [t for t in trials if t.data_dir.resolve() == data_dir]
        replay = _replays[data_dir]
        fixed = replay.fixed_rule()
        rows.append(
            [shown(data_dir), "fixed rule (baseline)"]
            + [_numbers(fixed, None).get(n, "-") for n in names]
        )
        rows += [
            [shown(data_dir), t.variant.name] + [t.metrics.get(n, "-") for n in names]
            for t in group
        ]
        if key_path(data_dir).exists():
            key = load_key(data_dir)
            plan = {
                (c["event_id"], c["line_id"]): c["best_switch_batch_no"]
                for c in key.records.get("cutoffs", [])
            }
            rows.append(
                [shown(data_dir), "key cutoffs (reference)"]
                + [_numbers(replay.replay(plan), fixed).get(n, "-") for n in names]
            )
        print(*(" | ".join(map(str, r)) for r in rows[-len(group) - 2 :]), sep="\n")

    best = min(
        (t for t in trials),
        key=lambda t: (t.metrics["pass_test"] != "PASS", t.metrics["stoppage_h"]),
    )
    report = Report(
        "Block 9 plan (optimise once) vs the fixed rule, 50 scenarios",
        short=f"best variant: **{best.variant.name}**: scrap {best.metrics['scrap_usd']} "
        f"({best.metrics['scrap_vs_fixed']} of the fixed rule's), "
        f"{best.metrics['stoppage_h']} stoppage hours, zero stoppage in "
        f"{best.metrics['zero_stop_pairs']} scenario x line pairs: pass test "
        f"{best.metrics['pass_test']}.",
        script="research/block_9/plan/measure_plan.py",
        rerun=["uv run python -m research.block_9.plan.measure_plan"],
    )
    report.add(
        "What is being tested",
        [
            "Block 9 plans one switch batch per line before day 1, from normal use "
            "(scenario 0). The 50 scenarios then vary use (multiplier, defects) and "
            "supplier delays; this replays all of them with the plan unchanged "
            "(research method **optimise once**) and compares with the statement's "
            "**fixed rule**. Block 10 (re-plan daily) is the third method, later.",
            "",
            "`margin_batches` switches that many batches earlier than the last "
            "covered batch: more scrap, less risk of running out when use is high.",
        ],
    )
    report.add(
        "What is compared (where it is switched on)",
        [
            *variants_table(VARIANTS),
            "",
            "`margin_batches` is the `plan` step setting in usecase/usecase.yaml "
            "(default 0). The fixed rule and the key cutoffs are replayed directly.",
        ],
    )
    report.add(
        "Results",
        [
            *md_table(["data", "plan", *names], rows),
            "",
            "- **scrap_usd**: usable old stock left at day 90 x unit cost, at plants "
            "where all affected lines switched, summed over 50 scenarios.",
            "- **stoppage_h**: stopped batches x batch hours, over 50 scenarios.",
            "- **zero_stop_pairs**: scenario x line pairs with no stopped batch "
            "(pass: >= 90%).",
            "- **pass_test**: scrap <= 50% of the fixed rule's AND zero-stop pairs "
            ">= 90%.",
            "- **same_as_key_cutoffs**: block 9's scenario-0 batch equals the answer "
            "key's best batch (margin 0 should match).",
        ],
    )
    report.add("Cost and time per step", tracing_table(trials))
    report.add(
        "Limits",
        [
            "- Replays use our substitutes (block 8); the judges replay with the "
            "key's. Check the eval scorecard (substitute right) before trusting the "
            "numbers.",
            "- One plan for every scenario: delays and high-use days are not reacted "
            "to; that is block 10's job.",
        ],
    )
    print(f"written: {report.write(args.out)}")


if __name__ == "__main__":
    main()
