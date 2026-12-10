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
    assert body["ready_blocks"][:3] == ["load_data", "explode_bom", "trace_where_used"]


def test_blocks_come_from_the_manifests() -> None:
    blocks = {b["name"]: b for b in client.get("/api/blocks").json()}
    assert {"load_data", "explode_bom", "trace_where_used"} <= set(blocks)
    explode = blocks["explode_bom"]
    assert explode["step_id"] == "bom"
    max_depth = next(s for s in explode["settings"] if s["key"] == "max_depth")
    assert max_depth["kind"] == "number"
    # Tables and mappings are not edited on the canvas
    tables = next(s for s in blocks["load_data"]["settings"] if s["key"] == "tables")
    assert tables["kind"] == "fixed"


@pytest.mark.parametrize("bad", ["../outside", "data/out/_key"])
def test_data_dir_outside_the_repo_or_the_key_is_refused(bad: str) -> None:
    r = client.post("/api/runs", json={"data_dir": bad})
    assert r.status_code == 400


def test_unknown_step_override_is_refused() -> None:
    r = client.post("/api/runs", json={"overrides": {"nope": {"x": 1}}})
    assert r.status_code == 400


@pytest.mark.skipif(not (ROOT / "data" / "out").is_dir(), reason="run make data first")
def test_a_dry_run_runs_every_ready_step_and_returns_its_outputs() -> None:
    r = client.post("/api/runs", json={"overrides": {"bom": {"max_depth": 6}}})
    assert r.status_code == 202
    job_id = r.json()["job_id"]
    for _ in range(600):
        view = client.get(f"/api/runs/{job_id}").json()
        if view["status"] != "running":
            break
        time.sleep(0.1)
    assert view["status"] == "ok", view["error"]
    assert view["dry_run"] is True
    assert [s["status"] for s in view["steps"]] == ["ok"] * len(view["steps"])
    assert "events" in view["outputs"]["where_used"]
    assert view["run_id"] in {r["run_id"] for r in client.get("/api/runs").json()["records"]}
    assert client.get(f"/api/records/{view['run_id']}").json()["status"] == "ok"
