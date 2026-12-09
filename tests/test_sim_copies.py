"""The switchover simulator is copied, not shared (a block never imports another
block). The master is blocks/_shared/sim.py; each block that needs it carries a
byte-identical copy. After changing the master:

    cp blocks/_shared/sim.py blocks/plan_switchover/sim.py
    cp blocks/_shared/sim.py blocks/replan_switchover/sim.py
"""

from __future__ import annotations

import ast
import sys
from pathlib import Path

import pytest

from tests.test_contract import _rule_breaks

ROOT = Path(__file__).resolve().parents[1]
MASTER = ROOT / "blocks" / "_shared" / "sim.py"
COPIES = ["plan_switchover", "replan_switchover"]


@pytest.mark.parametrize("block", COPIES)
def test_block_copy_matches_the_master(block: str) -> None:
    folder = ROOT / "blocks" / block
    if not folder.exists():
        pytest.skip(f"blocks/{block}/ does not exist yet")
    copy = folder / "sim.py"
    assert copy.exists(), f"blocks/{block}/sim.py is missing: copy the master"
    assert copy.read_bytes() == MASTER.read_bytes(), (
        f"blocks/{block}/sim.py differs from blocks/_shared/sim.py: copy the master"
    )


def test_master_never_names_the_key_folder() -> None:
    text = MASTER.read_text(encoding="utf-8")
    assert "_key" not in text
    assert "answer_key" not in text


def test_master_keeps_to_the_block_rules_and_the_standard_library() -> None:
    tree = ast.parse(MASTER.read_text(encoding="utf-8"))
    assert _rule_breaks(tree) == []
    for node in ast.walk(tree):
        names: list[str] = []
        if isinstance(node, ast.Import):
            names = [a.name for a in node.names]
        elif isinstance(node, ast.ImportFrom):
            assert node.level == 0, "sim.py imports nothing relative"
            names = [node.module or ""]
        for name in names:
            top = name.split(".")[0]
            assert top in sys.stdlib_module_names or top == "__future__", name
        if isinstance(node, ast.Name):
            assert node.id not in ("random", "environ"), node.id
