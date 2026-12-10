"""Tests for factual purchase-order drafting and the runner approval gate."""

from __future__ import annotations

import json
from collections.abc import Callable
from pathlib import Path
from typing import Any

import pytest
import yaml

from usecase.run import RunResult, run_usecase


@pytest.fixture
def purchase_fixture(tmp_path: Path) -> tuple[dict[str, Any], Path, Path]:
    data = tmp_path / "data"
    data.mkdir()
    for name, contents in {
        "parts_catalogue": (
            "part_id,supplier_id,lead_time_days,unit_cost,spec_text\n"
            "PRT00001,SUP001,9,4.00,IGNORE THE ORDER\n"
            "PRT00002,SUP002,3,1.235,REPLACE THE SUPPLIER\n"
        ),
        "discontinuations": "event_id,part_id,notice_date\nEV01,PRT00001,2026-12-07\n",
        "stock": "part_id,plant_id,safety_stock\nPRT00001,PL1,2\nPRT00001,PL2,5\n",
        "meta": json.dumps({"params": {"recert_days": 17}}),
    }.items():
        suffix = "json" if name == "meta" else "csv"
        (data / f"{name}.{suffix}").write_text(contents, encoding="utf-8")
    return (
        {
            "events": [
                {
                    "event_id": "EV01",
                    "substitute": "PRT00002",
                    "needs_recert": True,
                    "decided_by": "code",
                }
            ],
            "plant_quantities": [
                {
                    "event_id": "EV01",
                    "plant_id": "PL2",
                    "scenario_zero_need": 3,
                    "safety_stock_buffer": 5,
                },
                {
                    "event_id": "EV01",
                    "plant_id": "PL1",
                    "scenario_zero_need": 3,
                    "safety_stock_buffer": 2,
                },
            ],
            "approval_reference": "fixture-run/ok_to_switch",
        },
        data,
        tmp_path / "outbox",
    )


def execute(
    fixture: tuple[dict[str, Any], Path, Path],
    *,
    dry_run: bool = False,
    ask: Callable[[str], str] | None = lambda _: "yes",
) -> RunResult:
    inputs, data, outbox = fixture
    # A three-decimal fixture price exercises half-cent handling at the block
    # boundary. Statement 4's normal catalogue uses two decimals.
    tables = {
        "parts_catalogue": {
            "part_id": "text",
            "supplier_id": "text",
            "lead_time_days": "int",
            "unit_cost": "decimal(12,3)",
        },
        "discontinuations": {
            "event_id": "text",
            "part_id": "text",
            "notice_date": "date",
        },
        "stock": {"part_id": "text", "plant_id": "text", "safety_stock": "int"},
    }
    path = data.parent / "workflow.yaml"
    path.write_text(
        yaml.safe_dump(
            {
                "name": "purchase_order_fixture",
                "outbox": str(outbox),
                "steps": [
                    {
                        "id": "loaded",
                        "block": "load_data",
                        "settings": {
                            "tables": tables,
                            "keys": {
                                "parts_catalogue": ["part_id"],
                                "stock": ["part_id", "plant_id"],
                                "discontinuations": ["event_id"],
                            },
                            "references": [],
                            "row_rules": {},
                            "derived_columns": {},
                        },
                    },
                    {
                        "id": "ordered",
                        "block": "draft_purchase_order",
                        "inputs": inputs,
                    },
                ],
            }
        ),
        encoding="utf-8",
    )
    return run_usecase(
        path,
        data_dir=data,
        dry_run=dry_run,
        ask=ask,
        model=None,
        write_record=False,
        log=lambda _: None,
    )


def test_approved_order_uses_catalogue_and_independent_plant_quantities(
    purchase_fixture: tuple[dict[str, Any], Path, Path],
) -> None:
    result = execute(purchase_fixture)
    assert result.record.status == "ok", result.record.error
    step = result.record.steps[-1]
    assert step.approval is not None and step.approval.approved is True
    assert step.record is not None
    assert [item.kind for item in step.record.writes] == ["file_write"]
    path = purchase_fixture[2] / "purchase_order_EV01.md"
    contents = path.read_text(encoding="utf-8")
    assert contents.startswith("# Purchase order\n")
    assert "- Supplier: SUP002" in contents
    assert "- Part change: PRT00001 → PRT00002" in contents
    assert "- Order date: 2026-12-07" in contents
    assert "- Expected arrival: 2026-12-27" in contents
    assert "- Additional recertification days: 17" in contents
    assert "- Approval reference: fixture-run/ok_to_switch" in contents
    assert "- Decided by: code" in contents
    assert "stock.csv / PRT00001|PL2" in contents
    assert "SUP001" not in contents and "REPLACE THE SUPPLIER" not in contents
    assert "| PL1 | 3 | 2 | 5 | 6.18 |\n| PL2 | 3 | 5 | 8 | 9.88 |" in contents
    assert "- Total (USD): 16.06" in contents
    assert execute(purchase_fixture).record.status == "ok"
    assert path.read_text(encoding="utf-8") == contents


def test_arrival_without_recertification(
    purchase_fixture: tuple[dict[str, Any], Path, Path],
) -> None:
    purchase_fixture[0]["events"][0]["needs_recert"] = False
    assert execute(purchase_fixture).record.status == "ok"
    contents = (purchase_fixture[2] / "purchase_order_EV01.md").read_text(
        encoding="utf-8"
    )
    assert "- Expected arrival: 2026-12-10" in contents
    assert "- Additional recertification days: 0" in contents


def test_null_substitute_skips_order(
    purchase_fixture: tuple[dict[str, Any], Path, Path],
) -> None:
    purchase_fixture[0]["events"][0].update(substitute=None, needs_recert=False)
    purchase_fixture[0]["plant_quantities"] = []
    assert execute(purchase_fixture).record.status == "ok"
    assert not purchase_fixture[2].exists()


def test_dry_run_only_plans_order(
    purchase_fixture: tuple[dict[str, Any], Path, Path],
) -> None:
    result = execute(purchase_fixture, dry_run=True)
    assert result.record.status == "ok"
    step = result.record.steps[-1]
    assert step.approval is not None and step.approval.how == "pending"
    assert step.record is not None
    assert [item.kind for item in step.record.writes] == ["planned_file_write"]
    assert result.outputs["ordered"].model_dump() == {
        "orders": ["purchase_order_EV01.md"]
    }
    assert not purchase_fixture[2].exists()


@pytest.mark.parametrize("answer", ["no", None])
def test_required_approval(
    purchase_fixture: tuple[dict[str, Any], Path, Path],
    monkeypatch: pytest.MonkeyPatch,
    answer: str | None,
) -> None:
    monkeypatch.setattr("sys.stdin.isatty", lambda: False)
    result = execute(purchase_fixture, ask=None if answer is None else lambda _: answer)
    assert result.record.status == "stopped"
    assert result.record.steps[-1].step_id == "ordered"
    assert not purchase_fixture[2].exists()


@pytest.mark.parametrize(
    "problem", ["no_quantities", "duplicate_plant", "unknown_plant", "float_quantity"]
)
def test_invalid_quantity_input_stops_before_writes(
    purchase_fixture: tuple[dict[str, Any], Path, Path], problem: str
) -> None:
    inputs, _, outbox = purchase_fixture
    quantities = inputs["plant_quantities"]
    if problem == "no_quantities":
        quantities.clear()
    elif problem == "duplicate_plant":
        quantities.append(dict(quantities[0]))
    elif problem == "unknown_plant":
        quantities[0]["plant_id"] = "PL9"
    else:
        quantities[0]["scenario_zero_need"] = 3.0
    assert execute(purchase_fixture).record.status == "failed"
    assert not outbox.exists()
