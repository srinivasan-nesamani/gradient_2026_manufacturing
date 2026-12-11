"""Run the use case under several variants and compare them: the with/without
harness every experiment uses (blocks 5, 6, 8 now; 9, 10, 11 later).

A variant is a name plus settings overrides per step id, exactly what you would
put under `settings:` in usecase/usecase.yaml. Same data, same chain, only the
named settings differ, so the comparison is fair. Each experiment supplies one
`metrics(run, key)` function; the harness adds cost, model calls and seconds per
step from the run record (the tracing numbers) to every report.

    variants = [
        Variant("A: rules, code"),
        Variant("B: AI reading", {"specs": {"method": "rules+model",
                                            "max_model_parts": 250}}, uses_model=True),
    ]
    trials = run_trials(variants, [Path("data/out/s42")], my_metrics, repeats=2)
    report.add("Results", results_table(trials, ["right", "unsure"]))
    report.add("Cost and time per step", tracing_table(trials))

Blocks 9-10 (research question: fixed rule vs optimise once vs re-plan daily over
the 50 scenarios) use the same thing: one Variant per method (e.g.
{"replan": {"mode": "fixed_rule"}}), several seeds in data_dirs, and a metrics
function that returns scrap value and stoppage hours from the step outputs.

Model variants: a fresh model per trial from .env (its own MODEL_BUDGET_USD), run
`repeats` times because replies vary (AGENTS §3: report the spread). Offline
variants are deterministic and run once. The answer key is loaded here, after
the run, and only handed to `metrics`; blocks never see it.
"""

from __future__ import annotations

import time
from collections.abc import Callable, Sequence
from dataclasses import dataclass, field
from pathlib import Path
from typing import Any

from contract.model import make_model
from contract.scoring import AnswerKey, key_path, load_key
from usecase.run import ROOT, RunResult, run_usecase

from .report import md_table

USECASE = ROOT / "usecase" / "usecase.yaml"

Metrics = dict[str, float | int | str | None]
MetricFn = Callable[[RunResult, AnswerKey | None], Metrics]


@dataclass(frozen=True)
class Variant:
    name: str
    overrides: dict[str, dict[str, Any]] = field(default_factory=dict)
    uses_model: bool = False
    note: str = ""


@dataclass
class Trial:
    variant: Variant
    data_dir: Path
    repeat: int
    run: RunResult
    metrics: Metrics
    seconds: float


def shown(path: Path) -> str:
    path = path.resolve()
    return str(path.relative_to(ROOT)) if path.is_relative_to(ROOT) else str(path)


def run_trials(
    variants: Sequence[Variant],
    data_dirs: Sequence[Path],
    metrics: MetricFn,
    *,
    repeats: int = 1,
    usecase: Path = USECASE,
    log: Callable[[str], None] = print,
) -> list[Trial]:
    trials: list[Trial] = []
    for data_dir in data_dirs:
        key = load_key(data_dir) if key_path(data_dir).exists() else None
        for variant in variants:
            for repeat in range(1, (repeats if variant.uses_model else 1) + 1):
                model = make_model() if variant.uses_model else None
                if variant.uses_model and model is None:
                    raise SystemExit(
                        f"variant {variant.name!r} needs a model: set MODEL_PROVIDER "
                        "in .env and run with `uv run --env-file .env ...`"
                    )
                start = time.perf_counter()
                run = run_usecase(
                    usecase,
                    data_dir=data_dir,
                    model=model,
                    overrides=variant.overrides,
                    write_record=False,
                    log=lambda _line: None,
                )
                seconds = time.perf_counter() - start
                if run.record.status == "failed":
                    raise SystemExit(f"{variant.name}: run failed: {run.record.error}")
                result = metrics(run, key)
                trials.append(Trial(variant, data_dir, repeat, run, result, seconds))
                log(
                    f"{shown(data_dir)} | {variant.name} | run {repeat} | "
                    f"{seconds:.0f}s ${run.record.total_cost_usd:.4f} | {result}"
                )
    return trials


def _spread(values: list[float | int | str | None]) -> str:
    """One value as is; several numbers as 'mean (min-max)'."""
    if len(values) == 1 or len(set(values)) == 1:
        return "-" if values[0] is None else str(values[0])
    numbers = [v for v in values if isinstance(v, int | float)]
    if len(numbers) != len(values):
        return " / ".join(str(v) for v in values)
    mean = sum(numbers) / len(numbers)
    return f"{mean:.4g} ({min(numbers):.4g}-{max(numbers):.4g})"


def _groups(trials: Sequence[Trial]) -> dict[tuple[str, str], list[Trial]]:
    groups: dict[tuple[str, str], list[Trial]] = {}
    for t in trials:
        groups.setdefault((shown(t.data_dir), t.variant.name), []).append(t)
    return groups


def variants_table(variants: Sequence[Variant]) -> list[str]:
    def settings(v: Variant) -> str:
        if not v.overrides:
            return "usecase.yaml defaults"
        return "; ".join(
            f"{step}: " + ", ".join(f"{k}={val}" for k, val in s.items())
            for step, s in v.overrides.items()
        )

    return md_table(
        ["variant", "settings changed", "model", "note"],
        [
            [v.name, settings(v), "yes" if v.uses_model else "no", v.note]
            for v in variants
        ],
    )


def results_table(trials: Sequence[Trial], names: Sequence[str]) -> list[str]:
    """One row per (data, variant); several runs shown as mean (min-max)."""
    rows = []
    for (data, variant), group in _groups(trials).items():
        rows.append(
            [data, variant, len(group)]
            + [_spread([t.metrics.get(n) for t in group]) for n in names]
        )
    return md_table(["data", "variant", "runs", *names], rows)


def tracing_table(trials: Sequence[Trial]) -> list[str]:
    """Seconds, model calls and cost per step, averaged over a variant's runs:
    shows which step is slow or costly (the tracing technique)."""
    rows = []
    for (data, variant), group in _groups(trials).items():
        per_step: dict[str, list[tuple[float, int, float]]] = {}
        for t in group:
            for s in t.run.record.steps:
                calls = len(s.record.model_calls) if s.record else 0
                cost = s.record.cost_usd if s.record else 0.0
                per_step.setdefault(s.step_id, []).append((s.seconds, calls, cost))
        for step, values in per_step.items():
            n = len(values)
            avg_secs = sum(v[0] for v in values) / n
            avg_calls = sum(v[1] for v in values) / n
            avg_cost = sum(v[2] for v in values) / n
            if avg_secs >= 0.5 or avg_calls:
                rows.append(
                    [
                        data,
                        variant,
                        step,
                        f"{avg_secs:.1f}",
                        f"{avg_calls:g}",
                        f"${avg_cost:.4f}",
                    ]
                )
        total = sum(t.run.record.total_cost_usd for t in group) / len(group)
        secs = sum(t.seconds for t in group) / len(group)
        rows.append(
            [data, variant, "**whole run**", f"{secs:.1f}", "", f"${total:.4f}"]
        )
    return [
        *md_table(["data", "variant", "step", "seconds", "model calls", "cost"], rows),
        "",
        "Steps under 0.5 s without model calls are left out. Costs use "
        "MODEL_PRICE_PER_MTOK from .env (a placeholder price if it is not set).",
    ]
