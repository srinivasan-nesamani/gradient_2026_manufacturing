"""research/techniques.py: which measures run in each mode, and failures reported
as rows (make eval never stops). A fake runner stands in for the scripts."""

from __future__ import annotations

from pathlib import Path

import pytest

from research import techniques
from research.techniques import has_model_key, run_techniques


@pytest.fixture(autouse=True)
def _work(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(techniques, "WORK", tmp_path / "work")
    monkeypatch.setattr(techniques, "PLANTED", tmp_path / "planted")


def _out_of(cmd: list[str]) -> Path | None:
    return Path(cmd[cmd.index("--out") + 1]) if "--out" in cmd else None


class FakeRunner:
    """Writes an In short line to each measure's --out; fails on `fail_on`."""

    def __init__(self, fail_on: str = "") -> None:
        self.calls: list[list[str]] = []
        self.fail_on = fail_on

    def __call__(self, cmd: list[str]) -> tuple[int, str]:
        self.calls.append(cmd)
        if self.fail_on and any(self.fail_on in part for part in cmd):
            return 1, "Traceback ...\nAssertionError: the screen flagged ['PRT1']"
        out = _out_of(cmd)
        if out is not None and out.suffix == ".md":
            out.write_text(f"# x\n\n**In short:** measured {out.stem}.\n")
        return 0, "ok"

    def variants(self, module: str) -> str:
        cmd = next(c for c in self.calls if module in c)
        return cmd[cmd.index("--variants") + 1]


def test_off_runs_nothing(tmp_path: Path) -> None:
    runner = FakeRunner()
    assert run_techniques(tmp_path, "off", runner=runner, log=print) == []
    assert runner.calls == []


def test_without_a_key_free_measures_run_and_model_rows_say_why(
    tmp_path: Path,
) -> None:
    runner = FakeRunner()
    rows = run_techniques(tmp_path, "auto", runner=runner, paid=False, log=print)
    by = [(r.id, r.result) for r in rows]
    assert ("O1", "measured O1.") in by
    assert ("O2", "measured O2.") in by
    assert ("O3", "measured O3.") in by
    assert ("R3", "measured R3.") in by
    assert ("R1", "measured R1.") in by
    assert by.count(("R3", "not run: no model key (MODEL_PROVIDER unset)")) == 1
    assert by.count(("R1", "not run: no model key (MODEL_PROVIDER unset)")) == 1
    # only the free variants
    assert runner.variants("research.block_8.agent.measure_agent") == "A"
    assert runner.variants("research.block_6.measure_model_read") == "A"
    # every test set is built from the eval's data folder
    sources = [c[c.index("--src") + 1] for c in runner.calls if "--src" in c]
    assert sources and set(sources) == {str(tmp_path)}


def test_with_a_key_the_model_variants_run(tmp_path: Path) -> None:
    runner = FakeRunner()
    rows = run_techniques(tmp_path, "auto", runner=runner, paid=True, log=print)
    assert runner.variants("research.block_8.agent.measure_agent") == "AC"
    assert runner.variants("research.block_6.measure_model_read") == "AB"
    assert not any(r.result.startswith("not run") for r in rows)


def test_a_failed_build_is_a_row_not_a_crash(tmp_path: Path) -> None:
    runner = FakeRunner(fail_on="make_hard_data")
    rows = run_techniques(tmp_path, "free", runner=runner, paid=False, log=print)
    r3 = next(r for r in rows if r.id == "R3" and "hard set" in r.test_set)
    assert r3.result == "failed: AssertionError: the screen flagged ['PRT1']"
    # the agent measure is not run on a set that was never built
    assert not any("research.block_8.agent.measure_agent" in c for c in runner.calls)
    # the other techniques are still measured
    assert {r.id for r in rows if r.result.startswith("measured")} == {
        "O1",
        "O2",
        "O3",
        "R1",
    }


@pytest.mark.parametrize(
    ("provider", "expected"),
    [("", False), ("none", False), ("offline", False), ("anthropic", True)],
)
def test_model_key_follows_model_provider(provider: str, expected: bool) -> None:
    assert has_model_key({"MODEL_PROVIDER": provider}) is expected
