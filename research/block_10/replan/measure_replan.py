"""Fixed rule vs optimise once (block 9) vs re-plan daily (block 10), 50 scenarios.

    uv run python -m research.block_10.replan.measure_replan
    uv run python -m research.block_10.replan.measure_replan --data-dirs data/out/s42

Runs the use case offline (no model) once per block 10 setting variant
(research/tools/with_without.py) on seeds 42, 7 and 14, and replays all 50
scenarios with research/simulator.py (the independent checker's simulator):

  fixed rule        statement baseline (switch when usable old stock <= safety stock)
  optimise once     block 9's scenario-0 plan in every scenario ($plan.switches)
  re-plan daily     block 10's final switch point per scenario ($replan.switches)

Variants: forecast_days 0 (normal use) / 3 / 7, forecast_stat mean / max,
keep_off_floor off / on. Every move chain is also checked against the statement's
limits, independently of the block (research/simulator.py check_moves). The defaults are the
variant with the best AVERAGE over the seeds: pass test on most seeds, then no
moves in scenario 0 (DESIGN: normal use needs no moves), then the highest mean
zero-stoppage share, then the lowest mean scrap share.
Writes research/block_10/replan/results.md.
"""

from __future__ import annotations

import argparse
import re
from pathlib import Path
from statistics import mean
from typing import Any

from research.simulator import (
    Replay,
    ReplayResult,
    check_moves,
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
    variants_table,
)
from usecase.run import ROOT, RunResult

OUT = Path(__file__).resolve().parent / "results.md"
SEEDS = [ROOT / "data/out/s42", ROOT / "data/out/s7", ROOT / "data/out/s14"]
OFFLINE: dict[str, dict[str, Any]] = {
    "specs": {"method": "rules"},
    "choose": {"use_agent": False},
}


def _variant(days: int, stat: str, floor: bool) -> Variant:
    label = "normal use" if days == 0 else f"{stat} of {days} days"
    return Variant(
        f"re-plan, {label}, keep_off_floor {'on' if floor else 'off'}",
        {
            **OFFLINE,
            "replan": {
                "forecast_days": days,
                "forecast_stat": stat,
                "keep_off_floor": floor,
            },
        },
    )


VARIANTS = [
    _variant(days, stat, floor)
    for days, stats in ((0, ("mean",)), (3, ("mean", "max")), (7, ("mean", "max")))
    for stat in stats
    for floor in (False, True)
]

_replays: dict[Path, Replay] = {}
_once: dict[Path, ReplayResult] = {}
_fixed: dict[Path, ReplayResult] = {}


def _replay(run: RunResult) -> Replay:
    data_dir = Path(run.record.data_dir).resolve()
    if data_dir not in _replays:
        events = run.outputs["choose"].model_dump(mode="json")["events"]
        replay = Replay(data_dir, substitutes_from_events(events))
        _replays[data_dir] = replay
        _fixed[data_dir] = replay.fixed_rule()
        once = run.outputs["plan"].model_dump(mode="json")["switches"]
        _once[data_dir] = replay.replay(plan_from_switches(once))
    return _replays[data_dir]


def _numbers(r: ReplayResult, fixed: ReplayResult | None) -> Metrics:
    out: Metrics = {
        "scrap_usd": f"{r.scrap:,.2f}",
        "stoppage_h": r.hours,
        "zero_stop_pairs": f"{r.zero_share:.1%} ({r.zero_pairs}/{r.pairs})",
        "zero_share": r.zero_share,
    }
    if fixed is not None:
        share = r.scrap / fixed.scrap if fixed.scrap else 0
        out["scrap_vs_fixed"] = f"{share:.1%}"
        out["scrap_share"] = float(share)
        out["pass_test"] = "PASS" if r.passes_against(fixed) else "FAIL"
    return out


def metrics(run: RunResult, key: Any) -> Metrics:
    replay = _replay(run)
    data_dir = Path(run.record.data_dir).resolve()
    out_10 = run.outputs["replan"].model_dump(mode="json")
    start = run.outputs["plan"].model_dump(mode="json")["switches"]
    switches = out_10["switches"]
    result = replay.replay(plan_from_switches(switches))
    out = _numbers(result, _fixed[data_dir])
    broken = check_moves(replay, switches, start)
    out["moves"] = sum(len(r["moves"]) for r in switches)
    out["limit_breaks"] = len(broken)
    out["s0_moves"] = sum(len(r["moves"]) for r in switches if r["scenario_id"] == 0)
    found = re.search(
        r"run time ([\d.]+) s \(([\d.]+) s per scenario\)", out_10["summary"]
    )
    out["run_s"] = float(found.group(1)) if found else "-"
    out["per_scenario_s"] = float(found.group(2)) if found else "-"
    if broken:
        print("  limit breaks:", *broken[:5], sep="\n    ")
    return out


SHOWN = [
    "scrap_usd",
    "scrap_vs_fixed",
    "stoppage_h",
    "zero_stop_pairs",
    "pass_test",
    "moves",
    "limit_breaks",
    "s0_moves",
    "run_s",
    "per_scenario_s",
]


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--data-dirs", type=Path, nargs="+", default=SEEDS)
    parser.add_argument("--out", type=Path, default=OUT)
    args = parser.parse_args()
    data_dirs = [d.resolve() for d in args.data_dirs]

    trials: list[Trial] = run_trials(VARIANTS, data_dirs, metrics)
    rows: list[list[object]] = []
    for data_dir in data_dirs:
        fixed, once = _fixed[data_dir], _once[data_dir]
        rows.append(
            [shown(data_dir), "fixed rule (baseline)"]
            + [_numbers(fixed, None).get(n, "-") for n in SHOWN]
        )
        rows.append(
            [shown(data_dir), "optimise once (block 9, margin 0)"]
            + [_numbers(once, fixed).get(n, "-") for n in SHOWN]
        )
        rows += [
            [shown(data_dir), t.variant.name] + [t.metrics.get(n, "-") for n in SHOWN]
            for t in trials
            if t.data_dir.resolve() == data_dir
        ]
        print(*(" | ".join(map(str, r)) for r in rows[-len(VARIANTS) - 2 :]), sep="\n")

    averages: list[list[object]] = []
    ranked = []
    for v in VARIANTS:
        group = [t for t in trials if t.variant.name == v.name]
        passes = sum(t.metrics["pass_test"] == "PASS" for t in group)
        zero = mean(float(t.metrics["zero_share"]) for t in group)
        scrap = mean(float(t.metrics["scrap_share"]) for t in group)
        hours = mean(float(t.metrics["stoppage_h"]) for t in group)
        breaks = sum(int(t.metrics["limit_breaks"]) for t in group)
        secs = mean(float(t.metrics["run_s"]) for t in group)
        s0 = sum(int(t.metrics["s0_moves"]) for t in group)
        ranked.append(
            (
                (-passes, s0 > 0, -zero, scrap),
                v,
                passes,
                zero,
                scrap,
                hours,
                breaks,
                secs,
                s0,
            )
        )
    ranked.sort(key=lambda r: r[0])
    for _, v, passes, zero, scrap, hours, breaks, secs, s0 in ranked:
        averages.append(
            [
                v.name,
                f"{passes}/{len(data_dirs)}",
                f"{zero:.1%}",
                f"{scrap:.1%}",
                f"{hours:,.0f}",
                breaks,
                s0,
                f"{secs:.1f}",
            ]
        )
    best = ranked[0][1]
    print("best average:", best.name)

    report = Report(
        "Re-plan daily (block 10) vs optimise once vs the fixed rule, 50 scenarios",
        short=f"best average over {len(data_dirs)} seeds: **{best.name}**: "
        f"pass test on {ranked[0][2]}/{len(data_dirs)} seeds, zero stoppage in "
        f"{ranked[0][3]:.1%} of scenario x line pairs, scrap {ranked[0][4]:.1%} of "
        f"the fixed rule's, {ranked[0][6]} limit breaks. Block 10's defaults are set to it.",
        script="research/block_10/replan/measure_replan.py",
        rerun=["uv run python -m research.block_10.replan.measure_replan"],
    )
    report.add(
        "What is being tested",
        [
            "The statement's research question: **fixed rule** vs **optimise once** "
            "(block 9: one plan from normal use, kept in every scenario) vs **re-plan "
            "daily** (block 10: each morning, from the rows dated before that day and "
            "the delay from its expected arrival date on, move the switch point "
            "toward the new best batch by <= 3 batches).",
            "",
            "Block 10 levers: `forecast_days` (0 = normal use), `forecast_stat` "
            "(mean / max of those days), `keep_off_floor` (ties at the first allowed "
            "batch go to the latest equally good batch).",
        ],
    )
    report.add(
        "What is compared (where it is switched on)",
        [
            *variants_table(VARIANTS),
            "",
            "Settings of the `replan` step in usecase/usecase.yaml. The fixed rule "
            "and optimise once are replayed from the same runs.",
        ],
    )
    report.add(
        "Average over the seeds (ranked; the first one is the default)",
        md_table(
            [
                "variant",
                "pass test",
                "zero-stop pairs",
                "scrap vs fixed",
                "stoppage h",
                "limit breaks",
                "scenario-0 moves",
                "block 10 run s",
            ],
            averages,
        ),
    )
    report.add(
        "Results per seed",
        [
            *md_table(["data", "method", *SHOWN], rows),
            "",
            "- **scrap_usd / stoppage_h / zero_stop_pairs / pass_test**: as in "
            "research/block_9/plan/results.md (pass: scrap <= 50% of the fixed rule's "
            "AND >= 90% zero-stop pairs).",
            "- **moves**: all recorded moves over 50 scenarios; **s0_moves**: in "
            "scenario 0 (normal use; should be 0).",
            "- **limit_breaks**: moves breaking a statement limit, found by this "
            "script's own check (research/simulator.py check_moves), not the block's.",
            "- **run_s / per_scenario_s**: block 10's own run time.",
        ],
    )
    report.add(
        "Limits",
        [
            "- Replays and limit checks use our substitutes (block 8); the judges use "
            "the key's (same when block 8 is right: see the eval scorecard).",
            "- Defaults are tuned on seeds 42, 7 and 14, the judges use other seeds.",
            "- `keep_off_floor` on moves in scenario 0 where block 9's plan sits on "
            "the first allowed batch only by a tie (normal use, nothing new known): "
            "ranked below the same variant with it off, which DESIGN asks for "
            "(scenario 0 needs no moves).",
        ],
    )
    print(f"written: {report.write(args.out)}")


if __name__ == "__main__":
    main()
