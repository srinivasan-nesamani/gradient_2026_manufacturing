"""Prepare the blind hand-labelling set (data/SCHEMA.md section 9).

    uv run python -m research.make_hand_label_sheet --seed 42

Picks 100 (event, candidate part) pairs, 10 per event: the event's correct
substitute (if any), both near-misses, every other qualifying part, and the
rest from active parts in the original's family or its sibling family. At least
30 of the 100 candidates have free-form spec text. Writes two files:

- research/hand_label_sheet.csv: what the labeller sees (SCHEMA 9: the two spec
  texts, part_family, the required certifications of the products that use
  the original) and an empty `human_label` column. No generator answer.
- research/hand_label_key.csv: the generator's label and the text style for the
  same rows, for comparing later. The labeller must not open it.

A label is `qualifies`, `needs_recert`, or the failed specs pipe-separated in
the order family|dimension|rating|material. The generator's label comes from
the generator's own truth values (its hard_spec_failures / needs_recert), not
from re-reading the text. Same seed -> same files. No model is called.
"""

from __future__ import annotations

import argparse
import csv
import random
import sys
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "data"))
import generate as gen  # noqa: E402  (data/generate.py, not a package)

PER_EVENT = 10
MIN_FREE_FORM = 30
FREE_FORM_PER_EVENT = 4  # aim per event; 10 events x 4 > MIN_FREE_FORM
SPEC_ORDER = ["family", "dimension", "rating", "material"]
SHEET_COLUMNS = [
    "event_id",
    "part_id",
    "original_family",
    "original_spec_text",
    "candidate_family",
    "candidate_spec_text",
    "required_certifications",
    "human_label",
]
KEY_COLUMNS = ["event_id", "part_id", "style", "generator_label"]


def build_context(seed: int) -> dict[str, Any]:
    """Run the generator for `seed` and keep its internal context (parts with
    their true specs, events with their answers). Patches `gen.tables` for the
    duration of the call only; generated data is not written."""
    captured: dict[str, Any] = {}
    original = gen.tables

    def capture(ctx: dict[str, Any]) -> dict[str, Any]:
        captured["ctx"] = ctx
        return original(ctx)

    gen.tables = capture
    try:
        gen.build(seed)
    finally:
        gen.tables = original
    return captured["ctx"]


def generator_label(event: Any, part: Any) -> str:
    failed = gen.hard_spec_failures(event.orig, part)
    if failed:
        return "|".join(s for s in SPEC_ORDER if s in failed)
    return "needs_recert" if gen.needs_recert(part, event.required) else "qualifies"


def pick(event: Any, parts: list[Any], rng: random.Random) -> list[Any]:
    by_id = {p.part_id: p for p in parts}
    chosen = [by_id[pid] for pid in event.qualifying]  # includes the substitute
    chosen += [by_id[pid] for pid, _ in event.rejected]  # the 2 near-misses
    if len(chosen) > PER_EVENT:
        raise SystemExit(f"{event.event_id}: more than {PER_EVENT} planted parts")
    pair = {event.orig.family, gen.sibling(event.orig.family)}
    taken = {p.part_id for p in chosen} | {event.orig.part_id}
    pool = sorted(
        (
            p
            for p in parts
            if p.status == "active" and p.family in pair and p.part_id not in taken
        ),
        key=lambda p: p.part_id,
    )
    free = [p for p in pool if p.freeform]
    structured = [p for p in pool if not p.freeform]
    rng.shuffle(free)
    rng.shuffle(structured)
    need_free = max(0, FREE_FORM_PER_EVENT - sum(p.freeform for p in chosen))
    room = PER_EVENT - len(chosen)
    chosen += free[: min(need_free, room)]
    chosen += structured[: PER_EVENT - len(chosen)]
    if len(chosen) < PER_EVENT:  # not enough structured parts: top up with free-form
        chosen += free[need_free : need_free + PER_EVENT - len(chosen)]
    rng.shuffle(chosen)  # planted parts must not sit at a fixed position
    return chosen


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument("--out-dir", type=Path, default=ROOT / "research")
    args = parser.parse_args()

    ctx = build_context(args.seed)
    parts: list[Any] = ctx["parts"]
    events = sorted(ctx["events"], key=lambda e: e.event_id)
    rng = random.Random(f"hand-labels:{args.seed}")

    sheet: list[dict[str, str]] = []
    key: list[dict[str, str]] = []
    for e in events:
        required = "|".join(sorted(e.required, key=gen.CERTS.index))
        for p in pick(e, parts, rng):
            sheet.append(
                {
                    "event_id": e.event_id,
                    "part_id": p.part_id,
                    "original_family": e.orig.family,
                    "original_spec_text": e.orig.spec_text,
                    "candidate_family": p.family,
                    "candidate_spec_text": p.spec_text,
                    "required_certifications": required,
                    "human_label": "",
                }
            )
            key.append(
                {
                    "event_id": e.event_id,
                    "part_id": p.part_id,
                    "style": "free_form" if p.freeform else "structured",
                    "generator_label": generator_label(e, p),
                }
            )

    n_free = sum(r["style"] == "free_form" for r in key)
    if len(key) != PER_EVENT * len(events) or n_free < MIN_FREE_FORM:
        raise SystemExit(f"bad set: {len(key)} pairs, {n_free} free-form")
    for name, columns, rows in (
        ("hand_label_sheet.csv", SHEET_COLUMNS, sheet),
        ("hand_label_key.csv", KEY_COLUMNS, key),
    ):
        with (args.out_dir / name).open("w", newline="", encoding="utf-8") as f:
            writer = csv.DictWriter(f, fieldnames=columns)
            writer.writeheader()
            writer.writerows(rows)
    print(
        f"seed {args.seed}: {len(key)} pairs, {n_free} free-form -> "
        f"{args.out_dir / 'hand_label_sheet.csv'}, {args.out_dir / 'hand_label_key.csv'}"
    )


if __name__ == "__main__":
    main()
