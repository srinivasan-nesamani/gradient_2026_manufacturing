"""Durable eval replay: forced stop at scenario 25, then a rerun, with vs without checkpoints.

    uv run python -m research.eval_checkpoints.measure_checkpoints
    uv run python -m research.eval_checkpoints.measure_checkpoints --data-dirs data/out/s42 data/out/s7

What eval replays (research/eval.py): the fixed rule, optimise once and the
re-plan daily switches, 50 scenarios each, with research/simulator.py. Here the
re-plan daily replay (block 10's switches from an offline run) is stopped by a
forced error right after its 25th scenario, as a crash or Ctrl-C would, and then
run again in a fresh Replay (like a new process):

  without  every scenario is replayed again (50)
  with     Checkpoints(folder): the 25 saved scenarios are restored, 25 replayed

Measured per data dir, 3 repeats (spread shown): scenarios redone on the rerun,
rerun seconds, total seconds (stopped attempt + rerun), and the overhead of
writing checkpoints on a full run without a stop. Checks the rerun's totals equal
an uninterrupted replay. Checkpoints go to a temporary folder.
Writes research/eval_checkpoints/results.md.
"""

from __future__ import annotations

import argparse
import contextlib
import tempfile
import time
from pathlib import Path
from typing import Any

from research.simulator import (
    Checkpoints,
    Replay,
    ReplayResult,
    plan_from_switches,
    substitutes_from_events,
)
from research.tools.report import Report, md_table
from research.tools.with_without import shown
from usecase.run import ROOT, run_usecase

OUT = Path(__file__).resolve().parent / "results.md"
OFFLINE: dict[str, dict[str, Any]] = {
    "specs": {"method": "rules"},
    "choose": {"use_agent": False},
}
STOP_AFTER = 25  # scenarios finished before the forced stop
REPEATS = 3


class ForcedStop(RuntimeError):
    pass


def _stop_after(n: int) -> Any:
    done = 0

    def after_each(_s: int) -> None:
        nonlocal done
        done += 1
        if done == n:
            raise ForcedStop(f"forced stop after {n} scenarios")

    return after_each


def one_trial(
    data_dir: Path,
    subs: dict[str, tuple[str, bool]],
    plan: Any,
    use_checkpoints: bool,
    reference: ReplayResult,
) -> dict[str, Any]:
    with tempfile.TemporaryDirectory() as tmp:
        ckpt = Checkpoints(Path(tmp)) if use_checkpoints else None
        t0 = time.perf_counter()
        with contextlib.suppress(ForcedStop):
            Replay(data_dir, subs).replay(
                plan, checkpoints=ckpt, after_each=_stop_after(STOP_AFTER)
            )
        stopped_s = time.perf_counter() - t0
        t1 = time.perf_counter()
        rerun = Replay(data_dir, subs).replay(plan, checkpoints=ckpt)
        rerun_s = time.perf_counter() - t1
    same = (rerun.scrap, rerun.hours, rerun.zero_pairs) == (
        reference.scrap,
        reference.hours,
        reference.zero_pairs,
    )
    return {
        "redone": len(rerun.computed),
        "restored": len(rerun.restored),
        "stopped_s": stopped_s,
        "rerun_s": rerun_s,
        "total_s": stopped_s + rerun_s,
        "same": same,
    }


def full_run_seconds(
    data_dir: Path, subs: dict[str, tuple[str, bool]], plan: Any, use: bool
) -> float:
    with tempfile.TemporaryDirectory() as tmp:
        ckpt = Checkpoints(Path(tmp)) if use else None
        t0 = time.perf_counter()
        Replay(data_dir, subs).replay(plan, checkpoints=ckpt)
        return time.perf_counter() - t0


def _spread(values: list[float]) -> str:
    return f"{min(values):.2f}-{max(values):.2f}"


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument(
        "--data-dirs", type=Path, nargs="+", default=[ROOT / "data/out/s42"]
    )
    parser.add_argument("--out", type=Path, default=OUT)
    args = parser.parse_args()

    rows: list[list[object]] = []
    overhead: list[list[object]] = []
    all_same = True
    for data_dir in (d.resolve() for d in args.data_dirs):
        run = run_usecase(
            ROOT / "usecase" / "usecase.yaml",
            data_dir=data_dir,
            model=None,
            overrides=OFFLINE,
            write_record=False,
            log=lambda _m: None,
        )
        events = run.outputs["choose"].model_dump(mode="json")["events"]
        switches = run.outputs["replan"].model_dump(mode="json")["switches"]
        subs = substitutes_from_events(events)
        plan = plan_from_switches(switches)
        reference = Replay(data_dir, subs).replay(plan)
        for use in (False, True):
            trials = [
                one_trial(data_dir, subs, plan, use, reference) for _ in range(REPEATS)
            ]
            all_same &= all(t["same"] for t in trials)
            rows.append(
                [
                    shown(data_dir),
                    "with checkpoints" if use else "without",
                    f"{trials[0]['redone']} of 50",
                    trials[0]["restored"],
                    _spread([t["rerun_s"] for t in trials]),
                    _spread([t["total_s"] for t in trials]),
                    "yes" if all(t["same"] for t in trials) else "NO",
                ]
            )
            print(" | ".join(map(str, rows[-1])))
        plain = [full_run_seconds(data_dir, subs, plan, False) for _ in range(REPEATS)]
        saved = [full_run_seconds(data_dir, subs, plan, True) for _ in range(REPEATS)]
        overhead.append([shown(data_dir), _spread(plain), _spread(saved)])

    with_rows = [r for r in rows if r[1] == "with checkpoints"]
    report = Report(
        "Durable eval replay: checkpoints vs none after a forced stop",
        short=f"after a forced stop at scenario {STOP_AFTER}, the rerun replays "
        f"{with_rows[0][2]} scenarios with checkpoints vs 50 of 50 without; "
        f"rerun totals equal an uninterrupted replay: {'yes' if all_same else 'NO'}. "
        "One scenario takes well under a second here, so the seconds saved are small; "
        "the gain grows with slower replays (more scenarios or model steps).",
        script="research/eval_checkpoints/measure_checkpoints.py",
        rerun=["uv run python -m research.eval_checkpoints.measure_checkpoints"],
        facts={
            "With": f"{with_rows[0][2]} scenarios redone after the stop",
            "Without": "50 of 50 redone",
        },
    )
    report.add(
        "What is being tested",
        [
            "Optional technique **durable workflow**, at eval level: research/eval.py "
            "replays results.json over 50 scenarios (research/simulator.py). With "
            "`Checkpoints`, each finished scenario is saved as a small JSON file "
            "(written atomically: tmp file, then rename); a rerun restores the saved "
            "ones and replays only the rest. `make eval` uses research/.checkpoints/; "
            "`python -m research.eval --no-checkpoint` turns it off.",
            "",
            f"Here: block 10's switches are replayed, stopped by a forced error after "
            f"{STOP_AFTER} scenarios (as a crash or Ctrl-C), then rerun in a fresh "
            f"Replay. {REPEATS} repeats; times as min-max.",
        ],
    )
    report.add(
        "Results",
        [
            *md_table(
                [
                    "data",
                    "replay",
                    "redone on rerun",
                    "restored",
                    "rerun s",
                    "total s (stop + rerun)",
                    "totals = uninterrupted",
                ],
                rows,
            ),
            "",
            "Full replay without a stop (cost of writing checkpoints):",
            "",
            *md_table(
                ["data", "without checkpoints s", "with checkpoints s"], overhead
            ),
        ],
    )
    report.add(
        "Limits",
        [
            "- The fingerprint (data files' names, sizes and mtimes, substitutes, "
            "plan) means a changed input is replayed again; it is not a content "
            "hash of the data, so a file rewritten with the same size and mtime "
            "would reuse old results (make data always changes the mtime).",
            "- Replay seconds include loading the data (a new process would too).",
        ],
    )
    print(f"written: {report.write(args.out)}")


if __name__ == "__main__":
    main()
