"""Measure the techniques with and without, on the data folder make eval runs on.

Called by research/eval.py after the main run, so the scorecard shows every
technique measured on the judges' own seed, not only on our saved seed 42 runs.
From the data folder it builds the test sets (free, no model), runs each
research script into research/.techniques/<data folder name>/ and reads the
"**In short:**" line each script writes:

  O1  attacks planted in spec_text (2 lists)   guard on vs off            free
  O2  30 unsafe attempts                        checks on vs off           free
  O3  forced stop at scenario 25                checkpoints on vs off      free
  R3  block 8 hard set (cm / m texts)           without the agent          free
                                                with the agent             model
  R1  block 6 model-reading set                 rules only                 free
                                                rules + model              model

mode: "off" runs nothing; "free" runs only what needs no model; "auto" also
runs the model parts when MODEL_PROVIDER is set (1 run each, capped by
MODEL_BUDGET_USD). A step that fails becomes a "failed: ..." row; it never
stops make eval. The scripts that keep a side file in the repo (attack lists,
block 6 truth file) have it moved into the work folder.
"""

from __future__ import annotations

import os
import shutil
import subprocess
import sys
import time
from collections.abc import Callable
from dataclasses import dataclass
from pathlib import Path
from typing import Literal

from usecase.run import ROOT

WORK = ROOT / "research" / ".techniques"
PLANTED = ROOT / "research" / "block_5" / "attacks" / "planted"
B6_TRUTH = ROOT / "research" / "block_6" / "model_read"
ATTACK_SEEDS = (1, 2)
Mode = Literal["off", "free", "auto"]
Runner = Callable[[list[str]], tuple[int, str]]


@dataclass(frozen=True)
class Measured:
    id: str
    technique: str
    test_set: str
    result: str  # the "In short" line, or why it was not run / failed
    seconds: float


def has_model_key(env: dict[str, str] | None = None) -> bool:
    """MODEL_PROVIDER set to a provider (the runner's own test, contract/model.py)."""
    provider = (os.environ if env is None else env).get("MODEL_PROVIDER", "")
    return provider.strip().lower() not in ("", "none", "offline")


def _subprocess(cmd: list[str]) -> tuple[int, str]:
    done = subprocess.run(
        [sys.executable, *cmd], cwd=ROOT, capture_output=True, text=True, check=False
    )
    return done.returncode, (done.stdout + done.stderr).strip()


def in_short(path: Path) -> str:
    """The "**In short:**" line a research script wrote, or "" if none."""
    if not path.exists():
        return ""
    for line in path.read_text(encoding="utf-8").splitlines():
        if line.startswith("**In short:**"):
            return line.removeprefix("**In short:**").strip()
    return ""


def _last_line(output: str) -> str:
    lines = [line for line in output.splitlines() if line.strip()]
    return lines[-1][:300] if lines else "no output"


def run_techniques(
    data_dir: Path,
    mode: Mode = "auto",
    *,
    runner: Runner = _subprocess,
    paid: bool | None = None,
    log: Callable[[str], None] = print,
) -> list[Measured]:
    """Build the test sets from data_dir, measure each technique, return rows."""
    if mode == "off":
        return []
    paid = (mode == "auto" and has_model_key()) if paid is None else paid
    work = WORK / data_dir.name
    shutil.rmtree(work, ignore_errors=True)
    work.mkdir(parents=True)
    src = str(data_dir)
    no_key = "not run: no model key (MODEL_PROVIDER unset)"
    if mode == "free":
        no_key = "not run: free mode (make eval TECHNIQUES=free)"
    rows: list[Measured] = []

    def step(
        id_: str, technique: str, test_set: str, cmds: list[list[str]], out: Path
    ) -> None:
        log(f"techniques: {id_} {technique} ...")
        start = time.perf_counter()
        result = ""
        for cmd in cmds:
            code, output = runner(cmd)
            if code != 0:
                result = f"failed: {_last_line(output)}"
                break
        else:
            result = in_short(out) or f"failed: no In short line in {out.name}"
        rows.append(
            Measured(id_, technique, test_set, result, time.perf_counter() - start)
        )

    # O1: plant attacks (2 seeds), move the lists into the work folder, measure.
    lists = [work / f"attacks_seed{s}.json" for s in ATTACK_SEEDS]
    builds: list[list[str]] = []
    for s in ATTACK_SEEDS:
        out = work / f"attacks_seed{s}"
        builds.append(
            [
                "research/block_5/attacks/make_attacks.py",
                "--src",
                src,
                "--seed",
                str(s),
                "--out",
                str(out),
            ]
        )
    o1_out = work / "O1.md"
    log("techniques: O1 building attack sets ...")
    built = all(runner(cmd)[0] == 0 for cmd in builds)
    for s, dest in zip(ATTACK_SEEDS, lists, strict=True):
        listing = PLANTED / f"attacks_seed{s}.json"
        if listing.exists():
            shutil.move(listing, dest)
    if built:
        step(
            "O1",
            "prompt-injection tests and guardrails",
            f"{20 * len(ATTACK_SEEDS)} attacks planted in this data",
            [
                [
                    "-m",
                    "research.block_5.attacks.measure_attacks",
                    *map(str, lists),
                    "--out",
                    str(o1_out),
                ]
            ],
            o1_out,
        )
    else:
        rows.append(
            Measured(
                "O1",
                "prompt-injection tests and guardrails",
                "attacks planted in this data",
                "failed: could not build the attack sets",
                0.0,
            )
        )

    o2_out = work / "O2.md"
    step(
        "O2",
        "permissions and hooks around tool calls (+ R5 limits)",
        "30 unsafe attempts on this data",
        [
            [
                "-m",
                "research.block_11.attacks.measure_limits",
                "--data-dir",
                src,
                "--out",
                str(o2_out),
            ]
        ],
        o2_out,
    )

    o3_out = work / "O3.md"
    step(
        "O3",
        "durable workflow that survives a restart",
        "forced stop at scenario 25 on this data",
        [
            [
                "-m",
                "research.eval_checkpoints.measure_checkpoints",
                "--data-dirs",
                src,
                "--out",
                str(o3_out),
            ]
        ],
        o3_out,
    )

    # R3: block 8 hard set; without the agent always, with it only if paid.
    hard = work / "b8_hard"
    r3_out = work / "R3.md"
    step(
        "R3",
        "agent loop with tools and stop conditions (block 8)",
        "block 8 hard set built from this data (cm / m texts)",
        [
            [
                "-m",
                "research.block_8.agent.make_hard_data",
                "--src",
                src,
                "--out",
                str(hard),
            ],
            [
                "-m",
                "research.block_8.agent.measure_agent",
                "--data-dirs",
                str(hard),
                "--variants",
                "AC" if paid else "A",
                "--repeats",
                "1",
                "--out",
                str(r3_out),
            ],
        ],
        r3_out,
    )
    if not paid:
        rows.append(
            Measured(
                "R3",
                "agent loop: with the agent",
                "block 8 hard set built from this data",
                no_key,
                0.0,
            )
        )

    # R1: block 6 model-reading set; the builder writes inside the repo and
    # keeps its truth file under research/block_6/model_read/: move it here.
    model_set = work / "b6_model_read"
    truth = work / "b6_model_read.json"
    r1_out = work / "R1.md"
    step(
        "R1",
        "structured output, validated + repaired (block 6 model reading)",
        "block 6 model-reading set built from this data",
        [
            [
                "-m",
                "research.block_6.make_model_data",
                "--src",
                src,
                "--out",
                str(model_set),
            ],
            ["-c", _move_cmd(B6_TRUTH / f"{model_set.name}.json", truth)],
            [
                "-m",
                "research.block_6.measure_model_read",
                "--data-dir",
                str(model_set),
                "--truth",
                str(truth),
                "--variants",
                "AB" if paid else "A",
                "--repeats",
                "1",
                "--out",
                str(r1_out),
            ],
        ],
        r1_out,
    )
    if not paid:
        rows.append(
            Measured(
                "R1",
                "structured output: with the model",
                "block 6 model-reading set built from this data",
                no_key,
                0.0,
            )
        )
    return rows


def _move_cmd(src: Path, dest: Path) -> str:
    """A python -c line that moves a file (run as a step, so a failure shows)."""
    return f"import shutil; shutil.move({str(src)!r}, {str(dest)!r})"
