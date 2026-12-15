"""research/eval.py writes scorecard.json from the scorecard's markdown lines."""

from __future__ import annotations

from research.eval import scorecard_json

LINES = [
    "# Scorecard",
    "",
    "- Data: `data/out`",
    "- Run: ok, 16 steps",
    "",
    "| Record type | Measure | Value |",
    "|---|---|---|",
    "| events | coverage | 100.0% |",
    "| events | **pass test (substitutes)** | PASS |",
    "",
    "## Research: methods",
    "",
    "| Method | Scrap $ |",
    "|---|---|",
    "| fixed rule | $331 |",
    "",
    "## Techniques",
    "",
    "Result = the In short line.",
    "",
    "| Id | Result |",
    "|---|---|",
    "| R1 | present |",
    "",
    "O4, slowest steps: replan 2.64s.",
]


def test_summary_sections_and_rows_keyed_by_header() -> None:
    card = scorecard_json(LINES)
    assert card["title"] == "Scorecard"
    assert card["summary"] == ["Data: `data/out`", "Run: ok, 16 steps"]
    assert [s["title"] for s in card["sections"]] == [
        "Results",
        "Research: methods",
        "Techniques",
    ]
    results = card["sections"][0]["tables"][0]
    assert results["columns"] == ["Record type", "Measure", "Value"]
    # bold marks removed; the separator row is not a row
    assert results["rows"][1] == {
        "Record type": "events",
        "Measure": "pass test (substitutes)",
        "Value": "PASS",
    }
    assert len(results["rows"]) == 2
    techniques = card["sections"][2]
    assert techniques["notes"] == [
        "Result = the In short line.",
        "O4, slowest steps: replan 2.64s.",
    ]
    assert techniques["tables"][0]["rows"] == [{"Id": "R1", "Result": "present"}]


def test_failed_run_without_tables_still_gives_summary() -> None:
    card = scorecard_json(["# Scorecard", "", "- Run: failed, 3 steps", "- Error: x"])
    assert card["summary"] == ["Run: failed, 3 steps", "Error: x"]
    assert card["sections"] == []
