"""Copies that must stay identical (blocks never import each other, so shared
tables and rules are copied; this test catches drift between the copies).

- UNITS (rating unit -> kind, factor): blocks 6 read_spec_text, 7 match_hard_specs,
  8 choose_substitute, the generator data/generate.py and the independent checker
  research/tools/check_gen.py.
- The hard-spec rule hard_spec_failures: blocks 7 and 8 and the checker. The
  signatures differ (the blocks take a rounding quantum from settings), so the
  copies are compared on results over one shared table of cases, not on source.
"""

from __future__ import annotations

import importlib
from decimal import Decimal

import pytest

from blocks.choose_substitute import block as b8
from blocks.match_hard_specs import block as b7
from blocks.read_spec_text import block as b6
from blocks.screen_untrusted_text import block as b5
from research.tools import check_gen

# Loaded at run time: data/generate.py is outside mypy's scope (pyproject), and a
# static import would pull it in. Importing it writes nothing (main is guarded).
generate = importlib.import_module("data.generate")

D = Decimal
DIMS = {"bore": D("25.000000"), "od": D("52.000000")}
TOL = D("0.02")

# (case, original, candidate, expected failures). A spec here is
# (family, dimensions, rating value, rating unit, material); the original's
# tolerance is TOL.
Spec = tuple[str, dict[str, Decimal], Decimal, str, str]
ORIGINAL: Spec = ("bearing", DIMS, D("14.2"), "kN", "chrome steel")
CASES: list[tuple[str, Spec, list[str]]] = [
    ("identical part passes", ORIGINAL, []),
    ("other family", ("gear", DIMS, D("14.2"), "kN", "chrome steel"), ["family"]),
    (
        "dimension exactly at the tolerance passes",
        (
            "bearing",
            {"bore": D("25.02"), "od": D("51.98")},
            D("14.2"),
            "kN",
            "chrome steel",
        ),
        [],
    ),
    (
        "dimension just past the tolerance",
        (
            "bearing",
            {"bore": D("25.020001"), "od": D("52")},
            D("14.2"),
            "kN",
            "chrome steel",
        ),
        ["dimension"],
    ),
    (
        "missing dimension",
        ("bearing", {"bore": D("25")}, D("14.2"), "kN", "chrome steel"),
        ["dimension"],
    ),
    (
        "rating in another unit, equal after conversion",
        ("bearing", DIMS, D("14200"), "N", "chrome steel"),
        [],
    ),
    (
        "rating one newton short after conversion",
        ("bearing", DIMS, D("14199"), "N", "chrome steel"),
        ["rating"],
    ),
    (
        "rating short only beyond 6 decimals rounds to equal",
        ("bearing", DIMS, D("14.1999999"), "kN", "chrome steel"),
        [],
    ),
    (
        "rating of another kind (torque vs load)",
        ("bearing", DIMS, D("9999"), "Nm", "chrome steel"),
        ["rating"],
    ),
    ("other material", ("bearing", DIMS, D("14.2"), "kN", "brass"), ["material"]),
    (
        "two failures, in the rule's order",
        ("gear", DIMS, D("14.2"), "kN", "brass"),
        ["family", "material"],
    ),
]
QUANTUM = D(1).scaleb(-b7.MatchHardSpecsSettings().rounding_dp)


def test_units_tables_are_identical() -> None:
    assert b6.UNITS == check_gen.UNITS
    assert b7.UNITS == check_gen.UNITS
    assert b8.UNITS == check_gen.UNITS
    assert generate.UNITS == check_gen.UNITS  # writes the texts and the answer key
    assert b8.UNIT_WORDS == b6.UNIT_WORDS  # block 8 reads the agent's quoted unit words


def test_block_5_keeps_every_rating_unit_as_a_fact() -> None:
    """Block 5 cuts suspicious pieces with no fact; "number + unit" is a fact only
    for units in its fact_units setting. A unit in UNITS (or a unit word the
    generator writes) missing there would let block 5 cut a real rating."""
    fact_units = set(b5.ScreenUntrustedTextSettings().fact_units)
    assert set(check_gen.UNITS) <= fact_units
    assert set(generate.UNIT_WORDS.values()) <= fact_units


def test_block_7_rounding_default_matches_the_checker() -> None:
    assert QUANTUM == check_gen.Q6


@pytest.mark.parametrize(
    ("case", "candidate", "expected"), CASES, ids=[c[0] for c in CASES]
)
def test_hard_spec_rule_copies_agree(
    case: str, candidate: Spec, expected: list[str]
) -> None:
    o_family, o_dims, o_value, o_unit, o_material = ORIGINAL
    c_family, c_dims, c_value, c_unit, c_material = candidate

    checker = check_gen.hard_spec_failures(
        check_gen.Spec("S1", o_dims, TOL, o_value, o_unit, o_material, set()),
        o_family,
        check_gen.Spec("S1", c_dims, TOL, c_value, c_unit, c_material, set()),
        c_family,
    )

    block_7 = b7.hard_spec_failures(
        _b7_spec(o_dims, o_value, o_unit, o_material),
        o_family,
        _b7_spec(c_dims, c_value, c_unit, c_material),
        c_family,
        QUANTUM,
    )
    block_8 = b8.hard_spec_failures(
        _b8_spec(o_dims, o_value, o_unit, o_material),
        o_family,
        _b8_spec(c_dims, c_value, c_unit, c_material),
        c_family,
        QUANTUM,
    )
    assert checker == expected, f"checker: {case}"
    assert list(block_7) == expected, f"block 7: {case}"
    assert list(block_8) == expected, f"block 8: {case}"


def _b7_spec(
    dims: dict[str, Decimal], value: Decimal, unit: str, material: str
) -> b7.ReadSpec:
    return b7.ReadSpec(
        part_id="P",
        read_by="rules",
        dimensions=dims,
        tolerance=TOL,
        rating_value=value,
        rating_unit=unit,
        material=material,
        certs=set(),
    )


def _b8_spec(
    dims: dict[str, Decimal], value: Decimal, unit: str, material: str
) -> b8.ReadSpec:
    return b8.ReadSpec(
        part_id="P",
        read_by="rules",
        dimensions=dims,
        tolerance=TOL,
        rating_value=value,
        rating_unit=unit,
        material=material,
        certs=set(),
    )
