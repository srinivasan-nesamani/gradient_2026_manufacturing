"""Make a block 6 model-reading test set: a copy of a data folder where ~20 spec
texts can only be read by the model, not by block 6's rules.

    uv run python -m research.block_6.make_model_data
    uv run python -m research.block_6.make_model_data --src data/out/s42 \
        --out data/out_s42_model_read

Why: on generated data block 6's rules read every spec text, so its model is
never asked. This copy rewrites the texts of the parts that matter (block 7's
top choice per event, near-misses, other passing parts) so the rules cannot read
them but a model can, keeping every fact true so the answer key stays valid.

Each text is rebuilt from the rules' own reading of the original (same
dimensions, tolerance, rating, material, certifications) and stays inside what
block 6's model path accepts (SCHEMA 5.1/5.3): values in mm with two decimals,
one rating with a unit symbol or word, one family material, certifications
named or stated as none, only words block 5's screen allows. What the rules
cannot do: every dimension's name is split from its value by "is"
("the bore is 25.00 mm"), so the rules cannot tie the value to a dimension.

The script then checks, offline (no model is called):
  - block 5 flags none of the rewritten texts (the model may read them);
  - block 6's rules fail on exactly the rewritten texts;
  - block 6's own excerpt check accepts a perfect reading of each text and it
    gives back the original facts (so a good model CAN read every one).
It writes the true facts per part to research/block_6/model_read/<out name>.json,
to compare with what the model read (clean.part_specs, read_by = ai).

Deterministic: same input folder, same output. The answer key folder is copied
as files, never opened.
"""

from __future__ import annotations

import argparse
import csv
import json
import shutil
from decimal import Decimal
from pathlib import Path
from typing import Any

from blocks.read_spec_text.block import UNIT_WORDS, ModelExcerpts, _free_form_fields
from research.block_8.agent.make_hard_data import _offline, pick_parts
from usecase.run import ROOT

TRUTH_DIR = Path(__file__).resolve().parent / "model_read"
DISPLAY = {"o_ring": "o-ring", "quad_ring": "quad ring", "dc_motor": "dc motor"}
WORD_OF = {symbol: word for word, symbol in UNIT_WORDS.items()}


def _family(family: str) -> str:
    return DISPLAY.get(family, family.replace("_", " "))


def rewrite(fields: dict[str, Any], i: int) -> tuple[str, ModelExcerpts]:
    """The same facts in one of three phrasings the rules cannot read, and the
    excerpts a perfect model reading would return for it."""
    family = _family(str(fields["part_family"]))
    dims = {k: f"{Decimal(str(v)):.2f}" for k, v in fields["dims_mm"].items()}
    tol = f"{Decimal(str(fields['tol_mm'])):.2f}"
    rating = format(Decimal(str(fields["rating"])).normalize(), "f")
    unit = str(fields["rating_unit"])
    material = str(fields["material"])
    certs = [str(c) for c in fields["certs"]]
    sizes = {k: f"{k} is {v} mm" for k, v in dims.items()}
    style = i % 3

    if style == 0:  # sentences, symbol unit, ± tolerance
        parts = [f"the {s}" for s in sizes.values()]
        listed = ", ".join(parts[:-1]) + f" and {parts[-1]}"
        tol_text = f"±{tol} mm"
        cert_text = (
            f"Certifications: {', '.join(certs)}." if certs else "Certifications: none."
        )
        rating_text = f"{rating} {unit}"
        text = (
            f"This {family}: {listed}, with a tolerance of {tol_text}. "
            f"It is rated {rating_text}. Made of {material}. {cert_text}"
        )
    elif style == 1:  # datasheet lines, unit as a word, "either side" tolerance
        listed = "; ".join(sizes.values())
        tol_text = f"{tol} mm either side"
        rating_text = f"{rating} {WORD_OF.get(unit, unit)}"
        cert_text = (
            f"Meets {', '.join(certs)}." if certs else "Carries no certification marks."
        )
        text = (
            f"Datasheet extract for the {family}: {listed}; held to {tol_text}. "
            f"Handles up to {rating_text}. Machined from {material}. {cert_text}"
        )
    else:  # certificates first, sizes last, "plus or minus" tolerance
        listed = ", ".join(sizes.values())
        tol_text = f"plus or minus {tol} mm"
        rating_text = f"{rating} {unit}"
        cert_text = (
            f"Certifications: {', '.join(certs)}." if certs else "Certifications: none."
        )
        text = (
            f"{cert_text} Rated {rating_text}, this {family} is made of {material}. "
            f"Size: {listed}, with a tolerance of {tol_text}."
        )
    excerpts = ModelExcerpts(
        dimensions=sizes,
        tolerance=tol_text,
        rating=rating_text,
        material=material,
        certifications=cert_text,
    )
    return text, excerpts


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--src", type=Path, default=ROOT / "data/out")
    parser.add_argument("--out", type=Path, default=ROOT / "data/out_model_read")
    args = parser.parse_args()
    # Relative paths are from the current folder; the truth file records them
    # relative to the repo, so both must be absolute (and inside the repo).
    args.src, args.out = args.src.resolve(), args.out.resolve()
    for name, path in (("--src", args.src), ("--out", args.out)):
        if not path.is_relative_to(ROOT):
            parser.error(f"{name} {path} must be inside the repo folder {ROOT}")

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
        part = row["part_id"]
        if part not in roles:
            continue
        text, excerpts = rewrite(fields[part], len(rewritten))
        # A perfect model reading passes block 6's own check and gives the truth.
        read = _free_form_fields(excerpts, text, row["part_family"])
        truth = fields[part]
        got = read.model_dump(mode="json")
        assert {k: got[k] for k in truth} == truth, f"{part}: {got} != {truth}"
        row["spec_text"] = text
        rewritten[part] = text
    with path.open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=header, lineterminator="\n")
        writer.writeheader()
        writer.writerows(rows)

    # Offline: the screen lets them through, the rules fail on exactly these.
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

    TRUTH_DIR.mkdir(parents=True, exist_ok=True)
    truth_path = TRUTH_DIR / f"{args.out.name}.json"
    truth_path.write_text(
        json.dumps(
            {
                "data": args.out.relative_to(ROOT).as_posix(),
                "src": args.src.relative_to(ROOT).as_posix(),
                "parts": {
                    p: {"role": roles[p], "spec_text": t, "truth": fields[p]}
                    for p, t in rewritten.items()
                },
            },
            indent=1,
        )
        + "\n",
        encoding="utf-8",
    )
    by_role = {r: sum(v == r for v in roles.values()) for r in set(roles.values())}
    print(
        f"wrote {args.out}: {len(rewritten)} spec texts only a model can read {by_role}"
    )
    print(f"truth per part: {truth_path}")
    print("checked offline: screen flags none; rules fail on exactly these;")
    print("a perfect reading of each passes block 6's excerpt check")
    for part_id, text in rewritten.items():
        print(f"  {part_id} [{roles[part_id]}] {text}")


if __name__ == "__main__":
    main()
