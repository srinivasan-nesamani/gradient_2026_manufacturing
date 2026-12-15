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


@pytest.fixture(autouse=True)
def offline(monkeypatch: pytest.MonkeyPatch) -> None:
    """Tests never call the model: `make studio-test` exports .env, so turn it off here.
    usecase.yaml asks for the model (rules+model, use_agent); without one, code decides."""
    monkeypatch.setenv("MODEL_PROVIDER", "")


def test_health_lists_the_ready_blocks_in_usecase_order() -> None:
    r = client.get("/api/health")
    assert r.status_code == 200
    body = r.json()
    assert body["statement"] == 4
    assert body["ready_blocks"][:3] == ["load_data", "explode_bom", "build_plant_graph"]


def test_health_says_which_model_runs_use_but_no_key() -> None:
    model = client.get("/api/health").json()["model"]
    assert model == {"configured": False, "error": None}
    assert client.get("/api/usecase").json()["model"] == model


def test_env_file_sets_only_unset_names(tmp_path, monkeypatch: pytest.MonkeyPatch) -> None:
    from usecase.run import load_env_file

    env = tmp_path / ".env"
    env.write_text(
        "# comment\nSTUDIO_T_A=one\nexport STUDIO_T_B=\"two words\"\nSTUDIO_T_C=three # note\nSTUDIO_T_D=kept\n",
        encoding="utf-8",
    )
    for name in ("STUDIO_T_A", "STUDIO_T_B", "STUDIO_T_C"):
        monkeypatch.delenv(name, raising=False)
    monkeypatch.setenv("STUDIO_T_D", "shell")
    assert load_env_file(env) == ["STUDIO_T_A", "STUDIO_T_B", "STUDIO_T_C"]
    import os

    assert (os.environ["STUDIO_T_A"], os.environ["STUDIO_T_B"], os.environ["STUDIO_T_C"]) == ("one", "two words", "three")
    assert os.environ["STUDIO_T_D"] == "shell"
    for name in ("STUDIO_T_A", "STUDIO_T_B", "STUDIO_T_C"):
        monkeypatch.delenv(name)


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
    # The values are usecase.yaml's: the Studio opens with what the command line runs
    specs = {s["key"]: s for s in blocks["read_spec_text"]["settings"]}
    assert specs["method"]["value"] == "rules+model"
    choose = {s["key"]: s for s in blocks["choose_substitute"]["settings"]}
    assert choose["use_agent"]["value"] is True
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
    records = {r["run_id"]: r for r in client.get("/api/runs").json()["records"]}
    assert view["run_id"] in records
    # A Studio dry run never waits for input: the Runs page files it under Dry runs
    assert records[view["run_id"]]["dry_run"] is True and records[view["run_id"]]["unattended"] is True
    assert client.get(f"/api/records/{view['run_id']}").json()["status"] == "ok"
    # After a page reload the Studio asks for the newest run again, in full
    latest = client.get("/api/runs/latest").json()["job"]
    assert latest["job_id"] == job_id and latest["outputs"]
    # results.json as make eval writes it: usecase.yaml's `results:`, unclipped (no summaries)
    results = client.get(f"/api/runs/{job_id}/results").json()
    assert results["statement"] == 4 and results["complete"] is True
    switches = results["records"]["switches"]
    assert isinstance(switches, list) and len(switches) == sum(row["scenarios"] for row in lines)
    assert len(results["records"]["events"]) == len(view["outputs"]["where_used"]["events"])


def test_results_of_an_unknown_run_is_404() -> None:
    assert client.get("/api/runs/nope/results").status_code == 404


def test_scorecard_reads_what_make_eval_wrote(tmp_path, monkeypatch: pytest.MonkeyPatch) -> None:
    import demo.api.app as api_app

    path = tmp_path / "scorecard.json"
    monkeypatch.setattr(api_app, "SCORECARD_JSON", path)
    # Before make eval: no scorecard, nothing running
    body = client.get("/api/scorecard").json()
    assert body["scorecard"] is None and body["eval"]["running"] is False
    path.write_text('{"data_dir": "data/out", "substitutes": {"right": 9, "total": 10}}', encoding="utf-8")
    assert client.get("/api/scorecard").json()["scorecard"]["substitutes"]["right"] == 9


def test_only_one_make_eval_at_a_time() -> None:
    import demo.api.app as api_app

    assert api_app._Eval.lock.acquire(blocking=False)  # as if an eval were running
    try:
        assert client.post("/api/eval", json={}).status_code == 409
    finally:
        api_app._Eval.lock.release()


def test_eval_refuses_a_data_dir_outside_the_repo() -> None:
    assert client.post("/api/eval", json={"data_dir": "../../etc"}).status_code == 400


def _wait(job_id: str, until: set[str], polls: int = 1800) -> dict:
    for _ in range(polls):
        view = client.get(f"/api/runs/{job_id}").json()
        if view["status"] in until:
            return view
        time.sleep(0.1)
    raise AssertionError(f"run {job_id} never reached {until}")


def test_a_normal_run_waits_for_each_approval_and_stops_when_denied() -> None:
    outbox = ROOT / "outbox"
    before = {p.name: p.stat().st_mtime for p in outbox.glob("*")} if outbox.is_dir() else {}
    job_id = client.post("/api/runs", json={"dry_run": False}).json()["job_id"]

    # 1. It stops at usecase.yaml's approval step and waits for a person
    view = _wait(job_id, {"waiting", "ok", "failed", "stopped"})
    assert view["status"] == "waiting" and view["dry_run"] is False
    pending = view["pending_approval"]
    assert pending["step_id"] == "ok_to_switch"
    # Any page (or a reloaded one) finds it, and a second run is refused while it waits
    active = client.get("/api/runs/active").json()["job"]
    assert active["job_id"] == job_id and active["pending_approval"]["id"] == pending["id"]
    assert client.post("/api/runs", json={}).status_code == 409
    # The substitutes to approve, as choose_substitute printed them
    assert any("EV01" in line for line in pending["context"])
    assert next(s for s in view["steps"] if s["step_id"] == "ok_to_switch")["status"] == "waiting"
    assert client.post(f"/api/runs/{job_id}/approvals/wrong", json={"approved": True}).status_code == 409
    r = client.post(f"/api/runs/{job_id}/approvals/{pending['id']}", json={"approved": True, "by": "test"})
    assert r.status_code == 200

    # 2. Approved: the run goes on, then asks again before the first block that writes drafts
    view = _wait(job_id, {"waiting", "ok", "failed", "stopped"})
    assert view["status"] == "waiting", view.get("error")
    pending = view["pending_approval"]
    assert pending["block"] == "draft_change_notice"
    assert next(s for s in view["steps"] if s["step_id"] == "plan")["status"] == "ok"
    client.post(f"/api/runs/{job_id}/approvals/{pending['id']}", json={"approved": False, "by": "test", "note": "not now"})

    # 3. Denied: the run stops there and writes nothing
    view = _wait(job_id, {"ok", "failed", "stopped"})
    assert view["status"] == "stopped"
    steps = {s["step_id"]: s["status"] for s in view["steps"]}
    assert steps["ok_to_switch"] == "ok" and steps["notices"] == "denied" and steps["orders"] == "skipped"
    assert [a["approved"] for a in view["approvals"]] == [True, False]
    after = {p.name: p.stat().st_mtime for p in outbox.glob("*")} if outbox.is_dir() else {}
    assert after == before
    assert client.get("/api/runs/active").json()["job"] is None
