"""Behaviour tests for prepare_drafts. No model, no store: inputs are
check_switch_limits' events and plan_switchover's planned_switches and
plant_quantities, exactly as those blocks output them."""

from pathlib import Path
from typing import Any

import pytest
import yaml

from contract.block import make_context

from .block import PrepareDrafts, PrepareDraftsInput, PrepareDraftsOutput

EVIDENCE = [{"source": "discontinuations.csv", "id": "EV01", "quote": None}]


def event(
    event_id: str,
    substitute: str | None = "PRT00002",
    status: str = "ok",
    agent: dict[str, Any] | None = None,
) -> dict[str, Any]:
    """One event as check_switch_limits (block 11) outputs it."""
    return {
        "event_id": event_id,
        "substitute": substitute,
        "needs_recert": True,
        "rejected": [{"part_id": "PRT00004", "failed_spec": "rating"}],
        "evidence": [{**EVIDENCE[0], "id": event_id}],
        "decided_by": "agent" if agent else "code",
        "status": status,
        "reasons": ["Code: top choice"],
        "agent": agent,
    }


def planned(event_id: str, line: str = "L01", batch: int | None = 8) -> dict[str, Any]:
    return {"event_id": event_id, "line_id": line, "planned_switch_batch": batch}


def quantity(event_id: str, plant: str = "PL1") -> dict[str, Any]:
    return {
        "event_id": event_id,
        "plant_id": plant,
        "scenario_zero_need": 30,
        "safety_stock_buffer": 5,
    }


def run(
    events: list[dict[str, Any]],
    planned_switches: list[dict[str, Any]] | None = None,
    plant_quantities: list[dict[str, Any]] | None = None,
) -> tuple[PrepareDraftsOutput, list[str]]:
    ids = [e["event_id"] for e in events]
    inputs = PrepareDraftsInput.model_validate(
        {
            "events": events,
            "planned_switches": (
                [planned(i) for i in ids]
                if planned_switches is None
                else planned_switches
            ),
            "plant_quantities": (
                [quantity(i) for i in ids]
                if plant_quantities is None
                else plant_quantities
            ),
        }
    )
    result = PrepareDrafts().run(inputs, make_context())
    return result.output, result.record.notes


def test_ok_event_becomes_a_notice_event_and_a_purchase_event() -> None:
    """Only the fields blocks 12 and 13 read, values unchanged."""
    out, _ = run([event("EV01")])
    assert [e.model_dump(mode="json") for e in out.notice_events] == [
        {
            "event_id": "EV01",
            "substitute": "PRT00002",
            "needs_recert": True,
            "evidence": EVIDENCE,
            "decided_by": "code",
        }
    ]
    assert [e.model_dump() for e in out.purchase_events] == [
        {
            "event_id": "EV01",
            "substitute": "PRT00002",
            "needs_recert": True,
            "decided_by": "code",
        }
    ]
    assert [p.model_dump() for p in out.planned_switches] == [planned("EV01")]
    assert [q.model_dump() for q in out.plant_quantities] == [quantity("EV01")]
    assert out.waiting_for_person == [] and out.no_substitute == []


def test_needs_person_event_is_skipped_and_listed_as_waiting() -> None:
    """A substitute a person must still check: no notice, no order, no plan
    rows passed on; the summary says it is waiting for a person."""
    out, notes = run([event("EV01"), event("EV02", status="needs_person")])
    assert [e.event_id for e in out.notice_events] == ["EV01"]
    assert [e.event_id for e in out.purchase_events] == ["EV01"]
    assert [p.event_id for p in out.planned_switches] == ["EV01"]
    assert [q.event_id for q in out.plant_quantities] == ["EV01"]
    assert out.waiting_for_person == ["EV02"]
    assert "waiting for a person: no notice or order drafted: EV02" in out.summary
    assert any("EV02" in n and "waiting for a person" in n for n in notes)


def test_null_substitute_event_is_skipped() -> None:
    """No substitute: nothing to notify or order. A null event normally also
    needs a person (block 8), so it is listed as waiting."""
    out, _ = run([event("EV01"), event("EV07", substitute=None, status="needs_person")])
    assert [e.event_id for e in out.notice_events] == ["EV01"]
    assert out.waiting_for_person == ["EV07"]


def test_null_substitute_with_status_ok_is_listed_as_no_substitute() -> None:
    out, _ = run([event("EV03", substitute=None)])
    assert out.notice_events == [] and out.purchase_events == []
    assert out.no_substitute == ["EV03"]
    assert "no substitute: EV03" in out.summary


def test_line_without_a_switch_is_still_passed_to_the_notice() -> None:
    """planned_switch_batch null (stock lasts) is block 12's to word, not ours."""
    out, _ = run(
        [event("EV01")],
        planned_switches=[planned("EV01", "L01", 8), planned("EV01", "L02", None)],
    )
    assert [(p.line_id, p.planned_switch_batch) for p in out.planned_switches] == [
        ("L01", 8),
        ("L02", None),
    ]


def test_agent_summary_is_not_needed_and_any_shape_is_accepted() -> None:
    out, _ = run([event("EV01", agent={"verdict": "question", "trace": []})])
    assert out.notice_events[0].decided_by == "agent"


def test_drafted_event_without_plan_rows_fails_loudly() -> None:
    """An event to draft must have plan rows; silently ordering nothing is
    worse than stopping."""
    with pytest.raises(ValueError, match="EV01"):
        run([event("EV01")], planned_switches=[], plant_quantities=[])


def test_usecase_wires_prepare_then_notices_then_orders_after_check() -> None:
    root = Path(__file__).resolve().parents[2]
    usecase = yaml.safe_load((root / "usecase" / "usecase.yaml").read_text())
    steps = usecase["steps"]
    ids = [s["id"] for s in steps]
    i = ids.index("prepare")
    assert ids[i - 1] == "check" and ids[i + 1 : i + 3] == ["notices", "orders"]
    assert steps[i]["inputs"] == {
        "events": "$check.events",
        "planned_switches": "$plan.planned_switches",
        "plant_quantities": "$plan.plant_quantities",
    }
    assert steps[i + 1]["block"] == "draft_change_notice"
    assert steps[i + 1]["inputs"] == {
        "events": "$prepare.notice_events",
        "planned_switches": "$prepare.planned_switches",
        "approval_reference": "usecase:ok_to_switch",
    }
    assert steps[i + 2]["block"] == "draft_purchase_order"
    assert steps[i + 2]["inputs"] == {
        "events": "$prepare.purchase_events",
        "plant_quantities": "$prepare.plant_quantities",
        "approval_reference": "usecase:ok_to_switch",
    }
