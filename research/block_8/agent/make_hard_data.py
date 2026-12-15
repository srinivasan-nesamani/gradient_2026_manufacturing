"""Make the block 8 hard test set: a copy of a data folder with ~20 spec texts
rewritten in phrasings block 6's rules have never seen.

    uv run python -m research.block_8.agent.make_hard_data
    uv run python -m research.block_8.agent.make_hard_data --src data/out/s7 \
        --out data/out/s7_b8_hard

Why: on generated data block 6's rules read every spec text, so block 7 has no
"unsure" part and block 8's agent has nothing to read. This copy hides the facts
of the parts that matter from the rules while keeping them true, so the answer
key stays valid:

  - correct substitutes (block 7's top choice per event)     up to 6
  - near-misses (exactly one hard spec fails)                up to 8
  - other passing parts (rank 2 and below)                   up to 6

Each text is rebuilt from the rules' own reading of the original (same
dimensions, tolerance, rating, material, certifications), in one of three new
phrasings with lengths in centimetres or metres instead of mm, sometimes with the
rating in another unit of the same kind (11.57 kN -> 11570 N). Only words the
injection screen allows are used. The script then runs the pipeline offline on
the copy and asserts the screen flags none of them and block 6's rules fail on
every rewritten text (and on no other part), so the parts really are unsure for
block 7 and the agent's reading of them can be used.

Works from a fresh `make data` folder. The answer key folder is copied as files,
never opened. No model is called. Deterministic: same input folder, same output.
"""

from __future__ import annotations

import argparse
import csv
import shutil
from decimal import Decimal
from pathlib import Path
from typing import Any

from usecase.run import ROOT, run_usecase

USECASE = ROOT / "usecase/usecase.yaml"
OFFLINE = {"specs": {"method": "rules", "max_model_parts": 0}}
LIMITS = {"correct": 6, "near_miss": 8, "other_pass": 6}

# Same kind, another symbol: value * factor (exact Decimal arithmetic).
OTHER_UNIT = {
    "kN": ("N", Decimal(1000)),
    "N": ("kN", Decimal("0.001")),
    "A": ("mA", Decimal(1000)),
    "mA": ("A", Decimal("0.001")),
    "bar": ("kPa", Decimal(100)),
    "MPa": ("kPa", Decimal(1000)),
    "kPa": ("bar", Decimal("0.01")),
    "Nm": ("Ncm", Decimal(100)),
    "Ncm": ("Nm", Decimal("0.01")),
    "kV": ("V", Decimal(1000)),
    "V": ("kV", Decimal("0.001")),
    "kW": ("W", Decimal(1000)),
    "W": ("kW", Decimal("0.001")),
}


def _plain(value: Decimal) -> str:
    text = format(value.normalize(), "f")
    return text


def _rating(fields: dict[str, Any], i: int) -> tuple[str, str]:
    """Rating as written: every other text in another unit (<= 3 decimals)."""
    value, unit = Decimal(str(fields["rating"])), str(fields["rating_unit"])
    if i % 2 == 0 and unit in OTHER_UNIT:
        other, factor = OTHER_UNIT[unit]
        converted = value * factor
        if -converted.normalize().as_tuple().exponent <= 3:  # type: ignore[operator]
            return _plain(converted), other
    return _plain(value), unit


def _length(mm: Decimal, unit: str) -> str:
    """A length in mm written in centimetres or metres (exact, no rounding)."""
    return _plain(mm / (Decimal(10) if unit == "centimetres" else Decimal(1000)))


# Family names as the injection screen knows them ("o_ring" -> "o-ring", not
# "o ring": "o" alone is an unknown word and gets the text flagged).
DISPLAY = {"o_ring": "o-ring"}


def rewrite(fields: dict[str, Any], i: int) -> str:
    """The same facts in one of three phrasings the rules do not know: lengths
    in centimetres or metres instead of mm. Only words the injection screen
    allows, so the texts are not flagged (that would test a different path)."""
    family = DISPLAY.get(str(fields["part_family"]), str(fields["part_family"]))
    family = family.replace("_", " ")
    dims = {k: Decimal(str(v)) for k, v in fields["dims_mm"].items()}
    tol = Decimal(str(fields["tol_mm"]))
    rating, unit = _rating(fields, i)
    material = str(fields["material"])
    certs = [str(c) for c in fields["certs"]]
    approvals = ", ".join(certs) if certs else "none"
    style = i % 3
    if style == 0:  # everything in centimetres
        sizes = ", ".join(f"{k} {_length(v, 'centimetres')}" for k, v in dims.items())
        return (
            f"Replacement part: {family}. Dimensions in centimetres: {sizes}; "
            f"tolerance plus or minus {_length(tol, 'centimetres')} centimetres. "
            f"Rated {rating} {unit}. Material: {material}. Approvals: {approvals}."
        )
    if style == 1:  # everything in metres
        sizes = ", ".join(f"{k} {_length(v, 'metres')}" for k, v in dims.items())
        return (
            f"Datasheet entry for this {family}: dimensions in metres: {sizes}; "
            f"held to {_length(tol, 'metres')} metres either side. Handles up to "
            f"{rating} {unit}. Machined from {material}. Certified: {approvals}."
        )
    # sizes in centimetres, tolerance in mm, certificates first
    sizes = ", ".join(
        f"{k} {_length(v, 'centimetres')} centimetres" for k, v in dims.items()
    )
    return (
        f"Approvals: {approvals}. Made of {material}, this {family} is rated "
        f"{rating} {unit}. Size: {sizes}; tol {tol:.2f} mm on each."
    )


def _offline(data_dir: Path) -> dict[str, Any]:
    run = run_usecase(
        USECASE,
        data_dir=data_dir,
        dry_run=True,
        model=None,
        overrides=OFFLINE,
        write_record=False,
        unattended=True,
        log=lambda _m: None,
    )
    return {k: v.model_dump(mode="json") for k, v in run.outputs.items()}


def pick_parts(outputs: dict[str, Any]) -> dict[str, str]:
    """part_id -> role, in event order, up to LIMITS per role, no duplicates."""
    chosen: dict[str, str] = {}
    counts = dict.fromkeys(LIMITS, 0)

    def take(part_id: str, role: str) -> None:
        if part_id not in chosen and counts[role] < LIMITS[role]:
            chosen[part_id] = role
            counts[role] += 1

    for event in outputs["candidates"]["events"]:
        if event["top_choice"]:
            take(event["top_choice"]["part_id"], "correct")
        for r in event["rejected"][:2]:
            take(r["part_id"], "near_miss")
        for c in event["ranked_passes"][1:2]:
            take(c["part_id"], "other_pass")
    return chosen


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--src", type=Path, default=ROOT / "data/out/s42")
    parser.add_argument("--out", type=Path, default=ROOT / "data/out/s42_b8_hard")
    args = parser.parse_args()

    source = _offline(args.src)
    roles = pick_parts(source)
    fields = {
        s["part_id"]: s["fields"] for s in source["specs"]["specs"] if s["fields"]
    }
    missing = [p for p in roles if p not in fields]
    assert not missing, f"rules did not read these in the source: {missing}"
    originals = {e["part_id"] for e in source["where_used"]["events"]}
    assert not originals & set(roles), "never rewrite a discontinued original"

    if args.out.exists():
        shutil.rmtree(args.out)
    shutil.copytree(args.src, args.out)  # _key/ copied as files, never opened

    path = args.out / "parts_catalogue.csv"
    with path.open(newline="", encoding="utf-8") as f:
        reader = csv.DictReader(f)
        header = list(reader.fieldnames or [])
        rows = list(reader)
    rewritten: dict[str, str] = {}
    for row in rows:
        if row["part_id"] in roles:
            i = len(rewritten)
            row["spec_text"] = rewrite(fields[row["part_id"]], i)
            rewritten[row["part_id"]] = row["spec_text"]
    with path.open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=header, lineterminator="\n")
        writer.writeheader()
        writer.writerows(rows)

    # The rules must now fail on exactly the rewritten parts.
    hard = _offline(args.out)
    failed = {
        s["part_id"] for s in hard["specs"]["specs"] if s["parsed_by"] == "failed"
    }
    assert failed == set(rewritten), (
        f"rules still read {sorted(set(rewritten) - failed)}; "
        f"unexpected failures {sorted(failed - set(rewritten))}"
    )
    flagged = set(hard["screened"]["flagged_part_ids"])
    assert not flagged, f"the screen flagged {sorted(flagged)}: use allowed words"
    unsure = {p for e in hard["candidates"]["events"] for p in e["unsure"]}
    by_role = {r: sum(v == r for v in roles.values()) for r in LIMITS}
    print(f"wrote {args.out}: {len(rewritten)} spec texts rewritten {by_role}")
    print(
        f"screen flags none; block 6 rules fail on all {len(failed)}; "
        f"block 7 unsure parts: {len(unsure)}"
    )
    for part_id, text in rewritten.items():
        print(f"  {part_id} [{roles[part_id]}] {text}")


if __name__ == "__main__":
    main()
