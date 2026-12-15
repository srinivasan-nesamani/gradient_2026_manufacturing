"""research/techniques.py and its use in make eval: which measures run in each
mode, facts read from the reports, failures reported as rows (make eval never
stops), and no measures when the main run failed. A fake runner stands in for
the research scripts."""

from __future__ import annotations

from pathlib import Path

import pytest

from research import techniques
from research.eval import measure_techniques
from research.techniques import Measured, has_model_key, read_facts, run_techniques
from research.tools.report import Report


@pytest.fixture(autouse=True)
def _work(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(techniques, "WORK", tmp_path / "work")
    monkeypatch.setattr(techniques, "PLANTED", tmp_path / "planted")


def _out_of(cmd: list[str]) -> Path | None:
    return Path(cmd[cmd.index("--out") + 1]) if "--out" in cmd else None


class FakeRunner:
    """Writes a report with With/Without facts to each measure's --out (With
    only when the command asks for a model variant); fails on `fail_on`."""

    def __init__(self, fail_on: str = "") -> None:
        self.calls: list[list[str]] = []
        self.fail_on = fail_on

    def __call__(self, cmd: list[str]) -> tuple[int, str]:
        self.calls.append(cmd)
        if self.fail_on and any(self.fail_on in part for part in cmd):
            return 1, "Traceback ...\nAssertionError: the screen flagged ['PRT1']"
        out = _out_of(cmd)
        if out is not None and out.suffix == ".md":
            variants = cmd[cmd.index("--variants") + 1] if "--variants" in cmd else ""
            facts = {"Without": f"{out.stem} without"}
            if variants in ("", "AC", "AB"):
                facts = {"With": f"{out.stem} with", **facts}
            Report("t", short="s", script="x", rerun=[], facts=facts).write(out)
        return 0, "ok"

    def variants(self, module: str) -> str:
        cmd = next(c for c in self.calls if module in c)
        return cmd[cmd.index("--variants") + 1]


def _by_id(rows: list[Measured]) -> dict[str, Measured]:
    return {r.id: r for r in rows}


def test_report_facts_are_read_back(tmp_path: Path) -> None:
    path = Report(
        "Title",
        short="40 of 40 | removed",
        script="x.py",
        rerun=["cmd"],
        facts={"With": "40/40 removed", "Without": "0/40 removed"},
    ).write(tmp_path / "r.md")
    assert read_facts(path) == {
        "In short": "40 of 40 | removed",
        "With": "40/40 removed",
        "Without": "0/40 removed",
    }
    assert read_facts(tmp_path / "missing.md") == {}


def test_off_runs_nothing(tmp_path: Path) -> None:
    runner = FakeRunner()
    assert run_techniques(tmp_path, "off", runner=runner, log=print) == []
    assert runner.calls == []


def test_without_a_key_free_sides_run_and_model_sides_say_why(tmp_path: Path) -> None:
    runner = FakeRunner()
    rows = _by_id(
        run_techniques(tmp_path, "auto", runner=runner, paid=False, log=print)
    )
    assert set(rows) == {"O1", "O2", "O3", "R3", "R1"}
    assert rows["O1"].facts["With"] == "O1 with"
    assert rows["O1"].not_run == ""
    for model_side in ("R3", "R1"):
        assert "With" not in rows[model_side].facts
        assert rows[model_side].facts["Without"] == f"{model_side} without"
        assert (
            rows[model_side].not_run == "not run: no model key (MODEL_PROVIDER unset)"
        )
    assert runner.variants("research.block_8.agent.measure_agent") == "A"
    assert runner.variants("research.block_6.measure_model_read") == "A"
    # every test set is built from the eval's data folder
    sources = [c[c.index("--src") + 1] for c in runner.calls if "--src" in c]
    assert sources and set(sources) == {str(tmp_path)}


def test_with_a_key_the_model_variants_run(tmp_path: Path) -> None:
    runner = FakeRunner()
    rows = _by_id(run_techniques(tmp_path, "auto", runner=runner, paid=True, log=print))
    assert runner.variants("research.block_8.agent.measure_agent") == "AC"
    assert runner.variants("research.block_6.measure_model_read") == "AB"
    assert rows["R3"].facts["With"] == "R3 with"
    assert not any(r.not_run or r.error for r in rows.values())


def test_a_failed_build_is_a_row_not_a_crash(tmp_path: Path) -> None:
    runner = FakeRunner(fail_on="make_hard_data")
    rows = _by_id(
        run_techniques(tmp_path, "free", runner=runner, paid=False, log=print)
    )
    assert rows["R3"].error == "failed: AssertionError: the screen flagged ['PRT1']"
    # the agent measure is not run on a set that was never built
    assert not any("research.block_8.agent.measure_agent" in c for c in runner.calls)
    # the other techniques are still measured
    assert {i for i, r in rows.items() if not r.error} == {"O1", "O2", "O3", "R1"}


def test_no_measures_when_the_main_run_failed(tmp_path: Path) -> None:
    calls: list[Path] = []

    def measure(data_dir: Path, mode: str) -> list[Measured]:
        calls.append(data_dir)
        return [Measured("O1", "t", "s", {"With": "w", "Without": "wo"})]

    rows, why = measure_techniques(False, tmp_path, "auto", measure)
    assert rows == [] and calls == []
    assert why.startswith("not measured: the main run failed")

    rows, why = measure_techniques(True, tmp_path, "auto", measure)
    assert [r.id for r in rows] == ["O1"] and why == ""


@pytest.mark.parametrize(
    ("provider", "expected"),
    [("", False), ("none", False), ("offline", False), ("anthropic", True)],
)
def test_model_key_follows_model_provider(provider: str, expected: bool) -> None:
    assert has_model_key({"MODEL_PROVIDER": provider}) is expected


def test_header_line_says_which_sides_ran_and_their_cost() -> None:
    from research.eval import techniques_line

    paid = [
        Measured("R3", "t", "s", {"With": "w", "Cost": "$1.2284"}, seconds=180),
        Measured("R1", "t", "s", {"With": "w", "Cost": "$0.0939"}, seconds=60),
    ]
    assert techniques_line(paid, "") == (
        "free and AI sides measured (model key set) · $1.3223 model cost · 4.0 min"
    )
    free = [Measured("R3", "t", "s", {"Without": "wo"}, not_run="not run: no key")]
    assert techniques_line(free, "").startswith(
        "free sides only; AI sides not run: no key · $0.0000"
    )
    assert techniques_line([], "not measured: the main run failed") == (
        "not measured: the main run failed"
    )
