"""Tests for the Studio API: run with
    uv run --extra studio pytest demo/api -q
(demo/ is outside `make check`, so the judges' fresh copy doesn't need FastAPI.)
"""

from __future__ import annotations

import time

import pytest
from fastapi.testclient import TestClient

from demo.api.app import ROOT, app

client = TestClient(app)


def test_health_lists_the_ready_blocks_in_usecase_order() -> None:
    r = client.get("/api/health")
    assert r.status_code == 200
    body = r.json()
    assert body["statement"] == 4
    assert body["ready_blocks"][:3] == ["load_data", "explode_bom", "build_plant_graph"]


def test_blocks_come_from_the_manifests() -> None:
    blocks = {b["name"]: b for b in client.get("/api/blocks").json()}
    assert {
        "load_data",
        "explode_bom",
        "build_plant_graph",
        "trace_where_used",
        "screen_untrusted_text",
        "read_spec_text",
        "match_hard_specs",
    } <= set(blocks)
    explode = blocks["explode_bom"]
    assert explode["step_id"] == "bom"
    max_depth = next(s for s in explode["settings"] if s["key"] == "max_depth")
    assert max_depth["kind"] == "number"
    # Tables and mappings are not edited on the canvas
    tables = next(s for s in blocks["load_data"]["settings"] if s["key"] == "tables")
    assert tables["kind"] == "fixed"
    # A long word list stays in usecase.yaml; a switch is editable
    screen = {s["key"]: s for s in blocks["screen_untrusted_text"]["settings"]}
    assert screen["allowed_words"]["kind"] == "fixed"
    assert screen["enabled"]["kind"] == "bool"


@pytest.mark.parametrize("bad", ["../outside", "data/out/_key"])
def test_data_dir_outside_the_repo_or_the_key_is_refused(bad: str) -> None:
    r = client.post("/api/runs", json={"data_dir": bad})
    assert r.status_code == 400


def test_data_model_lists_the_tables_but_never_the_key() -> None:
    r = client.get("/api/data-model")
    if r.status_code == 404:
        pytest.skip("no data generated")
    body = r.json()
    names = {t["name"] for t in body["tables"]}
    assert {"plants", "lines", "products", "bom", "parts_catalogue", "stock"} <= names
    assert "answer_key" not in names
    plants = next(t for t in body["tables"] if t["name"] == "plants")
    assert plants["rows"] > 0 and plants["columns"][0]["name"] == "plant_id"
    assert body["meta"]["statement"] == 4
    assert client.get("/api/data-model", params={"data_dir": "data/out/_key"}).status_code == 400


def test_unknown_step_override_is_refused() -> None:
    r = client.post("/api/runs", json={"overrides": {"nope": {"x": 1}}})
    assert r.status_code == 400


@pytest.mark.skipif(not (ROOT / "data" / "out").is_dir(), reason="run make data first")
def test_a_dry_run_runs_every_ready_step_and_returns_its_outputs() -> None:
    r = client.post("/api/runs", json={"overrides": {"bom": {"max_depth": 6}}})
    assert r.status_code == 202
    job_id = r.json()["job_id"]
    for _ in range(1800):
        view = client.get(f"/api/runs/{job_id}").json()
        if view["status"] != "running":
            break
        time.sleep(0.1)
    assert view["status"] == "ok", view["error"]
    assert view["dry_run"] is True
    # Every block step runs; the approval step is recorded pending (dry run, never asked)
    assert {s["status"] for s in view["steps"] if s["block"]} == {"ok"}
    assert {s["status"] for s in view["steps"] if not s["block"]} <= {"pending"}
    assert "events" in view["outputs"]["where_used"]
    # match_hard_specs: one result per event; 1,500 parsed specs come back summarised
    assert len(view["outputs"]["candidates"]["events"]) == len(view["outputs"]["where_used"]["events"])
    specs = view["outputs"]["specs"]["specs"]
    assert specs["__summary__"] is True and specs["count"] > 200 and "style" in specs["counts"]
    # The switch plans: one digest row per planned event x line, and that line's records in full
    lines = view["digest"]["lines"]
    assert lines and all(row["scenarios"] > 0 for row in lines)
    first = lines[0]
    detail = client.get(f"/api/runs/{job_id}/lines/{first['event_id']}/{first['line_id']}").json()
    assert detail["plan"]["switch_batch_no"] == first["switch_batch_no"]
    assert len(detail["switches"]) == first["scenarios"] == len(detail["finals"])
    assert len(view["outputs"]["notices"]["notices"]) == len(lines)
    assert view["run_id"] in {r["run_id"] for r in client.get("/api/runs").json()["records"]}
    assert client.get(f"/api/records/{view['run_id']}").json()["status"] == "ok"
