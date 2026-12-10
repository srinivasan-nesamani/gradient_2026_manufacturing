"""Run the use case once (dry run) and print what each step produced.

`make demo` prints one line per step and the run record in runs/*.json keeps only
decisions. This script shows the outputs themselves, which are otherwise lost
when the in-memory store is discarded at the end of a dry run.

Run from the repo root:

    uv run python -m research.tools.show_run data/out/s42
        every step's output, summarised (lists cut to --limit items)
    uv run python -m research.tools.show_run data/out/s42 --step candidates
        one step's full output as JSON
    uv run python -m research.tools.show_run data/out/s42 --step specs --limit 3
    uv run python -m research.tools.show_run data/out/s42 --event EV03
        one event followed through blocks 4 -> 5 -> 6 -> 7 -> 8 (research/tools/lineage.py)
    uv run --env-file .env python -m research.tools.show_run data/out/s42 --event EV03 --model
        the same with the model from .env (blocks use it only where usecase.yaml's
        settings allow: block 6 method rules+model, block 8 use_agent: true)

Step ids (from usecase/usecase.yaml): loaded, bom, plant_graph, where_used,
screened, specs, candidates, choose (ok_to_switch is an approval, no output).
Without --model the run is offline and free.

Why `uv run python` and not plain `python`: uv runs the script inside the
project's own environment (.venv, built from pyproject.toml + uv.lock), so
pydantic, duckdb, networkx etc. are the exact pinned versions. Plain `python`
uses whatever interpreter is on PATH, which may lack those packages or have
different versions. `-m` (module form) makes the repo root importable, so
`from usecase.run import ...` works; `python research/tools/show_run.py` would not.

Nothing is written: no run record, no outbox, no results.json.
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any

from research.tools.lineage import event_lineage
from usecase.run import run_usecase

ROOT = Path(__file__).resolve().parents[2]


def _cut(value: Any, limit: int) -> Any:
    """Shorten long lists (recursively) so a summary fits on screen."""
    if isinstance(value, list):
        head = [_cut(v, limit) for v in value[:limit]]
        if len(value) > limit:
            head.append(f"... {len(value) - limit} more (total {len(value)})")
        return head
    if isinstance(value, dict):
        return {k: _cut(v, limit) for k, v in value.items()}
    return value


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("data_dir", type=Path, help="e.g. data/out/s42")
    parser.add_argument(
        "--usecase", type=Path, default=ROOT / "usecase" / "usecase.yaml"
    )
    parser.add_argument("--step", help="print only this step id (full output)")
    parser.add_argument(
        "--limit", type=int, default=3, help="list items shown per field"
    )
    parser.add_argument("--event", help="follow one event through blocks 4 to 8")
    parser.add_argument(
        "--model", action="store_true", help="use the model from .env (costs money)"
    )
    args = parser.parse_args()

    run = run_usecase(
        args.usecase,
        data_dir=args.data_dir,
        model="from_env" if args.model else None,
        write_record=False,
        log=lambda _msg: None,
    )
    if run.record.status == "failed":
        raise SystemExit(f"run failed: {run.record.error}")
    if args.event:
        print("\n".join(event_lineage(run.outputs, args.event)))
        print(
            f"\nmodel calls {run.record.total_model_calls}, ${run.record.total_cost_usd:.4f}"
        )
        return

    steps = [args.step] if args.step else list(run.outputs)
    for step_id in steps:
        if step_id not in run.outputs:
            raise SystemExit(f"no step {step_id!r}; steps: {', '.join(run.outputs)}")
        out = run.outputs[step_id].model_dump(mode="json")
        # Summary view cuts lists; --step shows everything unless --limit is given.
        if not args.step or args.limit != parser.get_default("limit"):
            out = _cut(out, args.limit)
        print(f"\n===== {step_id} =====")
        print(json.dumps(out, indent=2, default=str))


if __name__ == "__main__":
    main()
