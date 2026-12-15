"""Measure the techniques with and without, on the data folder make eval runs on.

Called by research/eval.py after the main run, so the scorecard shows every
technique measured on the judges' own seed, not only on our saved seed 42 runs.
From the data folder it builds the test sets (free, no model), runs each
research script into research/.techniques/<data folder name>/ and reads the
short facts each script writes under its "In short" line ("**With:** ...",
"**Without:** ...", research/tools/report.py):

  O1  attacks planted in spec_text (2 lists)   guard on vs off            free
  O2  30 unsafe attempts                        checks on vs off           free
  O3  forced stop at scenario 25                checkpoints on vs off      free
  R3  block 8 hard set (cm / m texts)           without the agent          free
                                                with the agent             model
  R1  block 6 model-reading set                 rules only                 free
                                                rules + model              model

mode: "off" runs nothing; "free" runs only what needs no model; "auto" also
runs the model parts when MODEL_PROVIDER is set (1 run each, capped by
MODEL_BUDGET_USD). A step that fails becomes a row with `error`; it never stops
make eval. The scripts that keep a side file in the repo (attack lists, block 6
truth file) have it moved into the work folder.
"""

from __future__ import annotations

import os
import shutil
import subprocess
import sys
import time
from collections.abc import Callable
from dataclasses import dataclass, field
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
    facts: dict[str, str] = field(default_factory=dict)  # With, Without, ...
    not_run: str = ""  # why the model ("with") side was not run, if it was not
    error: str = ""  # why the measure failed, if it did
    seconds: float = 0.0


def has_model_key(env: dict[str, str] | None = None) -> bool:
    """MODEL_PROVIDER set to a provider (the runner's own test, contract/model.py)."""
    provider = (os.environ if env is None else env).get("MODEL_PROVIDER", "")
    return provider.strip().lower() not in ("", "none", "offline")


def _subprocess(cmd: list[str]) -> tuple[int, str]:
    done = subprocess.run(
        [sys.executable, *cmd], cwd=ROOT, capture_output=True, text=True, check=False
    )
    return done.returncode, (done.stdout + done.stderr).strip()


def read_facts(path: Path) -> dict[str, str]:
    """The "**<name>:** <value>" lines a research report has, In short included.

    {"In short": ..., "With": ..., "Without": ...}; {} when the file is missing.
    Only the lines before the first "## " section are read."""
    facts: dict[str, str] = {}
    if not path.exists():
        return facts
    for line in path.read_text(encoding="utf-8").splitlines():
        if line.startswith("## "):
            break
        if line.startswith("**") and ":**" in line:
            name, _, value = line[2:].partition(":**")
            facts[name.strip()] = value.strip()
    return facts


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
    not_run = ""
    if not paid:
        not_run = (
            "not run: free mode (make eval TECHNIQUES=free)"
            if mode == "free"
            else "not run: no model key (MODEL_PROVIDER unset)"
        )
    rows: list[Measured] = []

    def step(
        id_: str,
        technique: str,
        test_set: str,
        cmds: list[list[str]],
        out: Path,
        model_side: bool = False,
    ) -> None:
        log(f"techniques: {id_} {technique} ...")
        start = time.perf_counter()
        error = ""
        for cmd in cmds:
            code, output = runner(cmd)
            if code != 0:
                error = f"failed: {_last_line(output)}"
                break
        facts = {} if error else read_facts(out)
        if not error and not facts:
            error = f"failed: no facts in {out.name}"
        rows.append(
            Measured(
                id_,
                technique,
                test_set,
                facts,
                not_run if model_side else "",
                error,
                time.perf_counter() - start,
            )
        )

    # O1: plant attacks (2 seeds), move the lists into the work folder, measure.
    lists = [work / f"attacks_seed{s}.json" for s in ATTACK_SEEDS]
    log("techniques: O1 building attack sets ...")
    built = True
    for s, dest in zip(ATTACK_SEEDS, lists, strict=True):
        cmd = [
            "research/block_5/attacks/make_attacks.py",
            "--src",
            src,
            "--seed",
            str(s),
            "--out",
            str(work / f"attacks_seed{s}"),
        ]
        built &= runner(cmd)[0] == 0
        listing = PLANTED / f"attacks_seed{s}.json"
        if listing.exists():
            shutil.move(listing, dest)
    o1 = ("O1", "prompt-injection tests and guardrails", "40 attacks planted")
    if built:
        out = work / "O1.md"
        step(
            *o1,
            [
                [
                    "-m",
                    "research.block_5.attacks.measure_attacks",
                    *map(str, lists),
                    "--out",
                    str(out),
                ]
            ],
            out,
        )
    else:
        rows.append(Measured(*o1, error="failed: could not build the attack sets"))

    out = work / "O2.md"
    step(
        "O2",
        "permissions and hooks around tool calls",
        "30 unsafe attempts",
        [
            [
                "-m",
                "research.block_11.attacks.measure_limits",
                "--data-dir",
                src,
                "--out",
                str(out),
            ]
        ],
        out,
    )

    out = work / "O3.md"
    step(
        "O3",
        "durable workflow that survives a restart",
        "forced stop at scenario 25",
        [
            [
                "-m",
                "research.eval_checkpoints.measure_checkpoints",
                "--data-dirs",
                src,
                "--out",
                str(out),
            ]
        ],
        out,
    )

    # R3: block 8 hard set; without the agent always, with it only if paid.
    hard = work / "b8_hard"
    out = work / "R3.md"
    step(
        "R3",
        "agent loop with tools and stop conditions",
        "block 8 hard set: 20 texts in cm / m",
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
                str(out),
            ],
        ],
        out,
        model_side=True,
    )

    # R1: block 6 model-reading set; the builder writes inside the repo and
    # keeps its truth file under research/block_6/model_read/: move it here.
    model_set = work / "b6_model_read"
    truth = work / "b6_model_read.json"
    out = work / "R1.md"
    step(
        "R1",
        "structured output, validated + repaired",
        "block 6 set: 20 texts only a model can read",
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
                str(out),
            ],
        ],
        out,
        model_side=True,
    )
    return rows


def _move_cmd(src: Path, dest: Path) -> str:
    """A python -c line that moves a file (run as a step, so a failure shows)."""
    return f"import shutil; shutil.move({str(src)!r}, {str(dest)!r})"
