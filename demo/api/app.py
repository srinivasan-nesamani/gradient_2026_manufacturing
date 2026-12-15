# - It listens on 127.0.0.1 only.

from __future__ import annotations

import json
import re
import subprocess
import sys
import threading
import time
import traceback
import uuid
from datetime import UTC, datetime
from pathlib import Path
from typing import Any

from fastapi import FastAPI, HTTPException
from pydantic import BaseModel, Field

from contract.manifest import load_manifest
from contract.model import ModelError, make_model
from usecase.run import ROOT, load_usecase, run_usecase

USECASE_PATH = ROOT / "usecase" / "usecase.yaml"
RUNS_DIR = ROOT / "runs"
MAX_LIST = (
    200  # a longer output list is sent as a summary (count, sample, value counts)
)
SAMPLE = 25  # rows of a summarised list sent as its sample
MAX_DISTINCT = 12  # a text field with at most this many values gets value counts
MAX_TAGS = (
    20  # a longer word list is a setting kept in usecase.yaml, not edited on the canvas
)

app = FastAPI(title="ROIzor Studio API", version="0.1.0")


# ---------- usecase.yaml and the manifests ----------


def _usecase() -> Any:
    try:
        return load_usecase(USECASE_PATH)
    except Exception as e:  # a broken yaml must show up in the Studio, not crash it
        raise HTTPException(500, f"usecase.yaml can't be read: {e}") from e


def _setting_kind(default: Any) -> str:
    """How the Studio can edit a setting: plain values are editable on the canvas;
    tables, mappings and the like stay in usecase.yaml."""
    if isinstance(default, bool):
        return "bool"
    if isinstance(default, int | float):
        return "number"
    if isinstance(default, str):
        return "text"
    if (
        isinstance(default, list)
        and len(default) <= MAX_TAGS
        and all(isinstance(x, str) for x in default)
    ):
        return "tags"
    return "fixed"


def _block_info(step: Any, blocks_dir: Path) -> dict[str, Any]:
    folder = blocks_dir / step.block
    manifest = load_manifest(folder / "manifest.yaml")
    settings = []
    for key, spec in manifest.settings.items():
        value = step.settings.get(key, spec.default)
        settings.append(
            {
                "key": key,
                "kind": _setting_kind(spec.default),
                "default": spec.default,
                "value": value,
                "description": spec.description,
            }
        )
    return {
        "name": manifest.name,
        "step_id": step.id,
        "version": manifest.version,
        "description": manifest.description.strip(),
        "use_when": manifest.use_when,
        "not_for": manifest.not_for,
        "inputs": [p.model_dump() for p in manifest.inputs],
        "outputs": [p.model_dump() for p in manifest.outputs],
        "data_needed": manifest.data_needed,
        "writes": manifest.writes,
        "needs_approval": manifest.needs_approval,
        "use_case_types": list(manifest.use_case_types),
        "settings": settings,
        "has_tests": (folder / "test_block.py").exists(),
    }


def _data_dir(requested: str | None, default: str) -> Path:
    path = (ROOT / (requested or default)).resolve()
    if ROOT.resolve() not in path.parents and path != ROOT.resolve():
        raise HTTPException(400, "data_dir must be inside the repo")
    if "_key" in path.parts:
        raise HTTPException(400, "the answer key folder is never read")
    return path


def _model_info() -> dict[str, Any]:
    """The model a run would use, from the environment (.env): provider, model and budget.
    Never a key or an endpoint. Building the client makes no call."""
    try:
        model = make_model()
    except (
        ModelError,
        ValueError,
    ) as e:  # e.g. a missing key: the message names it, never a value
        return {"configured": False, "error": str(e)}
    except Exception as e:  # a missing SDK and the like
        return {"configured": False, "error": f"{type(e).__name__}: {e}"}
    if model is None:
        return {"configured": False, "error": None}
    return {
        "configured": True,
        "label": model.label,
        "budget_usd": model.budget.cap_usd,
        "error": None,
    }


@app.get("/api/health")
def health() -> dict[str, Any]:
    uc = _usecase()
    return {
        "ok": True,
        "usecase": uc.name,
        "statement": uc.statement,
        "ready_blocks": [s.block for s in uc.steps if s.type == "block"],
        "model": _model_info(),
    }


@app.get("/api/usecase")
def usecase() -> dict[str, Any]:
    uc = _usecase()
    data_dir = _data_dir(None, uc.data_dir)
    return {
        "name": uc.name,
        "statement": uc.statement,
        "description": uc.description,
        "data_dir": uc.data_dir,
        "data_ready": data_dir.is_dir() and any(data_dir.glob("*.csv")),
        "steps": [s.model_dump() for s in uc.steps],
        "results": uc.results,
        "model": _model_info(),
    }


# ---------- The data dir's tables (the Data model page) ----------

_TABLE_READERS = {".csv": "read_csv_auto", ".parquet": "read_parquet"}
_tables_cache: dict[tuple[str, float], dict[str, Any]] = {}


def _describe_tables(data_dir: Path) -> dict[str, Any]:
    """Each top-level table file's columns (with DuckDB's type) and row count. Never descends into folders, so _key/
    and the document folders are never read; meta.json is returned as is (it is not the answer key)."""
    import duckdb

    files = sorted(
        p
        for p in data_dir.iterdir()
        if p.is_file() and p.suffix.lower() in _TABLE_READERS
    )
    stamp = max((p.stat().st_mtime for p in files), default=0.0)
    key = (str(data_dir), stamp)
    if key in _tables_cache:
        return _tables_cache[key]
    con = duckdb.connect()
    tables = []
    try:
        for path in files:
            src = f"{_TABLE_READERS[path.suffix.lower()]}('{str(path).replace(chr(39), chr(39) * 2)}')"
            columns = [
                {"name": r[0], "type": r[1]}
                for r in con.execute(f"DESCRIBE SELECT * FROM {src}").fetchall()
            ]
            rows = con.execute(f"SELECT count(*) FROM {src}").fetchone()
            tables.append(
                {
                    "name": path.stem,
                    "file": path.name,
                    "rows": int(rows[0]) if rows else 0,
                    "columns": columns,
                }
            )
    finally:
        con.close()
    meta_path = data_dir / "meta.json"
    meta = (
        json.loads(meta_path.read_text(encoding="utf-8"))
        if meta_path.is_file()
        else None
    )
    result = {"tables": tables, "meta": meta}
    _tables_cache.clear()
    _tables_cache[key] = result
    return result


@app.get("/api/data-model")
def data_model(data_dir: str | None = None) -> dict[str, Any]:
    uc = _usecase()
    path = _data_dir(data_dir, uc.data_dir)
    if not path.is_dir():
        raise HTTPException(
            404,
            f"{path.relative_to(ROOT.resolve()).as_posix()} has no data yet: run make data",
        )
    return {
        "data_dir": path.relative_to(ROOT.resolve()).as_posix(),
        **_describe_tables(path),
    }


@app.get("/api/blocks")
def blocks() -> list[dict[str, Any]]:
    uc = _usecase()
    blocks_dir = ROOT / uc.blocks_dir
    out = []
    for step in uc.steps:
        if step.type != "block":
            continue
        try:
            out.append(_block_info(step, blocks_dir))
        except Exception as e:
            raise HTTPException(
                500, f"block {step.block!r}: manifest can't be read: {e}"
            ) from e
    return out


# ---------- Runs ----------

_SUMMARY = re.compile(r"^\[(\d+)/(\d+)\]\s+(\S+)\s+(\S+)\s+(\S+)(?:\s+([\d.]+)s)?")


class RunRequest(BaseModel):
    data_dir: str | None = None
    #: {step_id: {setting: value}}, applied on top of usecase.yaml
    overrides: dict[str, dict[str, Any]] = Field(default_factory=dict)
    #: True: nothing is written and approvals are recorded pending. False (a normal run):
    #: the run stops at each approval until a person answers in the Studio, and the
    #: approved drafts are written to outbox/ (never sent anywhere).
    dry_run: bool = True


class ApprovalAnswer(BaseModel):
    approved: bool
    #: who answered (shown in the run and its log)
    by: str = Field(default="", max_length=120)
    note: str = Field(default="", max_length=500)


APPROVAL_TIMEOUT_S = (
    60 * 60
)  # a normal run waits this long for an answer, then counts it as denied


def _summarise(items: list[Any]) -> dict[str, Any]:
    """A long list (1,500 parsed specs, a graph's edges) as what a screen can use: how
    many, a sample, and for each short text field of its rows, how often each value occurs
    (style S1..free_form, parsed_by rule/failed...)."""
    counts: dict[str, dict[str, int]] = {}
    rows = [r for r in items if isinstance(r, dict)]
    if rows:
        for key in rows[0]:
            values = [r.get(key) for r in rows]
            if all(v is None or isinstance(v, str | bool) for v in values):
                seen: dict[str, int] = {}
                for v in values:
                    seen[str(v)] = seen.get(str(v), 0) + 1
                if len(seen) <= MAX_DISTINCT:
                    counts[key] = seen
    return {
        "__summary__": True,
        "count": len(items),
        "sample": items[:SAMPLE],
        "counts": counts,
    }


def _clip(value: Any) -> Any:
    if isinstance(value, list):
        if len(value) > MAX_LIST:
            return _summarise(value)
        return [_clip(v) for v in value]
    if isinstance(value, dict):
        return {k: _clip(v) for k, v in value.items()}
    return value


class Job:
    def __init__(self, req: RunRequest, data_dir: Path, steps: list[Any]) -> None:
        self.id = uuid.uuid4().hex[:12]
        self.req = req
        self.data_dir = data_dir
        self.started_at = datetime.now(UTC)
        self.status = "running"  # running | waiting | ok | stopped | failed
        self.dry_run = req.dry_run
        # A normal run's approvals: the one waiting for an answer, and every answer so far
        self.pending: dict[str, Any] | None = None
        self.approvals: list[dict[str, Any]] = []
        self._answer: ApprovalAnswer | None = None
        self._answered = threading.Event()
        self.error: str | None = None
        self.log: list[str] = []
        self.ms: int | None = None
        self.run_id: str | None = None
        self.record: dict[str, Any] | None = None
        self.outputs: dict[str, Any] = {}
        # Unclipped outputs (server side only: per-line switch records are read from here)
        self.full: dict[str, Any] = {}
        # results.json as the runner builds it from usecase.yaml's `results:` (newest run only, like `full`)
        self.results: dict[str, Any] | None = None
        self.digest: dict[str, Any] | None = None
        self.blocks = {s.block: s.id for s in steps if getattr(s, "block", None)}
        # Live progress, from the runner's one summary line per step
        self.steps: list[dict[str, Any]] = [
            {"step_id": s.id, "block": s.block, "status": "queued", "seconds": None}
            for s in steps
        ]
        if self.steps:
            self.steps[0]["status"] = "running"

    def on_log(self, line: str) -> None:
        self.log.append(line)
        m = _SUMMARY.match(line.strip())
        if not m:
            return
        index = int(m.group(1)) - 1
        if 0 <= index < len(self.steps):
            self.steps[index]["status"] = m.group(5)
            self.steps[index]["seconds"] = float(m.group(6)) if m.group(6) else 0.0
            if index + 1 < len(self.steps):
                self.steps[index + 1]["status"] = "running"

    def ask(self, prompt: str) -> str:
        """The runner's question at an approval (a normal run only): wait for the Studio's answer."""
        question = (
            prompt.strip().removeprefix("APPROVAL:").removesuffix("[y/N]").strip()
        )
        step = next((s for s in self.steps if s["status"] == "running"), None)
        # What to decide on: the lines the step before printed (choose_substitute prints the
        # substitutes table to approve), i.e. the log between the last two step summaries
        marks = [i for i, line in enumerate(self.log) if _SUMMARY.match(line.strip())]
        context = (
            self.log[marks[-2] + 1 if len(marks) > 1 else 0 : marks[-1]]
            if marks
            else []
        )
        context = [line.removeprefix("    ") for line in context if line.strip()][-60:]
        self._answer = None
        self._answered.clear()
        self.pending = {
            "id": uuid.uuid4().hex[:8],
            "question": question,
            "step_id": step["step_id"] if step else None,
            "block": step["block"] if step else None,
            "asked_at": datetime.now(UTC).isoformat(),
            "context": context,
        }
        if step:
            step["status"] = "waiting"
        self.status = "waiting"
        self.log.append(f"    waiting for approval: {question}")
        got = self._answered.wait(APPROVAL_TIMEOUT_S)
        answer = (
            self._answer
            if got and self._answer
            else ApprovalAnswer(approved=False, note="no answer in time")
        )
        self.approvals.append(
            {
                **self.pending,
                "approved": answer.approved,
                "by": answer.by,
                "note": answer.note,
                "answered_at": datetime.now(UTC).isoformat(),
            }
        )
        who = f" by {answer.by}" if answer.by else ""
        self.log.append(
            f"    {'approved' if answer.approved else 'denied'} in the Studio{who}{f': {answer.note}' if answer.note else ''}"
        )
        if step:
            step["status"] = "running"
        self.pending = None
        self.status = "running"
        return "y" if answer.approved else "n"

    def answer(self, approval_id: str, answer: ApprovalAnswer) -> None:
        if self.pending is None or self.pending["id"] != approval_id:
            raise HTTPException(409, "this run isn't waiting for that approval")
        self._answer = answer
        self._answered.set()

    def view(self, full: bool = True) -> dict[str, Any]:
        out: dict[str, Any] = {
            "job_id": self.id,
            "run_id": self.run_id,
            "status": self.status,
            "error": self.error,
            "started_at": self.started_at.isoformat(),
            "ms": self.ms,
            # forward slashes on every OS, the same as make eval's scorecard writes it
            "data_dir": self.data_dir.relative_to(ROOT).as_posix(),
            "dry_run": self.dry_run,
            "steps": self.steps,
            "pending_approval": self.pending,
            "approvals": self.approvals,
        }
        if full:
            out["log"] = self.log
            out["record"] = self.record
            out["outputs"] = self.outputs
            out["digest"] = self.digest
        return out

    def of(self, block: str) -> dict[str, Any]:
        """A step's full output, found by its block (step ids are the use case's to rename)."""
        return self.full.get(self.blocks.get(block, ""), {}) or {}


def _switch_digest(job: Job) -> dict[str, Any] | None:
    """One row per event x affected line: the plan made before day 1 and what re-planning did to it across every
    scenario (from replan_switchover's finals and check_switch_limits's checked records). Lets a screen show 13
    lines instead of 650 records."""
    plans = job.of("plan_switchover").get("plans")
    finals = job.of("replan_switchover").get("finals")
    if plans is None or finals is None:
        return None
    by_line: dict[tuple[str, str], list[dict[str, Any]]] = {}
    for f in finals:
        by_line.setdefault((f["event_id"], f["line_id"]), []).append(f)
    lines = []
    for p in plans:
        rows = by_line.get((p["event_id"], p["line_id"]), [])
        finals_at = [
            r["switch_batch_no"] for r in rows if r["switch_batch_no"] is not None
        ]
        lines.append(
            {
                **p,
                "scenarios": len(rows),
                "zero_stoppage": sum(1 for r in rows if not r["stopped_batches"]),
                "stopped_batches": sum(r["stopped_batches"] for r in rows),
                "stopped_hours": sum(r["stopped_hours"] for r in rows),
                "moves": sum(r["moves"] for r in rows),
                "moved_scenarios": sum(1 for r in rows if r["moves"]),
                "final_min": min(finals_at) if finals_at else None,
                "final_max": max(finals_at) if finals_at else None,
            }
        )
    return {"lines": lines}


@app.get("/api/runs/{job_id}/lines/{event_id}/{line_id}")
def run_line(job_id: str, event_id: str, line_id: str) -> dict[str, Any]:
    """One event x line in full: each scenario's final (replan) and its checked switch record with every move."""
    job = _jobs.get(job_id)
    if job is None:
        raise HTTPException(404, "no such run on this server")

    def pick(rows: list[dict[str, Any]] | None) -> list[dict[str, Any]]:
        return [
            r
            for r in rows or []
            if r.get("event_id") == event_id and r.get("line_id") == line_id
        ]

    switches = job.of("check_switch_limits").get("switches") or job.of(
        "replan_switchover"
    ).get("switches")
    return {
        "event_id": event_id,
        "line_id": line_id,
        "plan": next(iter(pick(job.of("plan_switchover").get("plans"))), None),
        "finals": pick(job.of("replan_switchover").get("finals")),
        "switches": pick(switches),
        "checks": pick(job.of("check_switch_limits").get("checks")),
    }


_jobs: dict[str, Job] = {}
_lock = threading.Lock()


def _run(job: Job) -> None:
    started = time.perf_counter()
    try:
        result = run_usecase(
            USECASE_PATH,
            data_dir=job.data_dir,
            # A dry run never asks; a normal run asks the Studio (job.ask) at every approval
            dry_run=job.dry_run,
            unattended=job.dry_run,
            approve="ask",
            ask=None if job.dry_run else job.ask,
            overrides=job.req.overrides,
            log=job.on_log,
            runs_dir=RUNS_DIR,
        )
        record = result.record
        job.run_id = record.run_id
        job.record = record.model_dump(mode="json")
        job.full = {
            step_id: out.model_dump(mode="json")
            for step_id, out in result.outputs.items()
        }
        job.outputs = {step_id: _clip(out) for step_id, out in job.full.items()}
        job.results = result.results.model_dump(mode="json") if result.results else None
        job.digest = _switch_digest(job)
        # The record is the truth once the run is over
        by_id = {s.step_id: s for s in record.steps}
        for s in job.steps:
            done = by_id.get(s["step_id"])
            if done is None:
                s["status"] = "skipped" if record.status != "ok" else s["status"]
                continue
            s["status"] = done.status
            s["seconds"] = done.seconds
            s["error"] = done.error
        job.status = record.status
        job.error = record.error
    except Exception as e:
        job.status = "failed"
        job.error = f"{type(e).__name__}: {e}"
        job.log.append(traceback.format_exc())
        for s in job.steps:
            if s["status"] in ("queued", "running"):
                s["status"] = "skipped"
    finally:
        job.ms = round((time.perf_counter() - started) * 1000)
        _lock.release()


@app.post("/api/runs", status_code=202)
def start_run(req: RunRequest) -> dict[str, Any]:
    uc = _usecase()
    data_dir = _data_dir(req.data_dir, uc.data_dir)
    known = {s.id for s in uc.steps}
    unknown = sorted(set(req.overrides) - known)
    if unknown:
        raise HTTPException(
            400, f"no step with id {', '.join(unknown)} in usecase.yaml"
        )
    if not _lock.acquire(blocking=False):
        raise HTTPException(409, "a run is already going; wait for it to finish")
    for (
        old
    ) in _jobs.values():  # keep full outputs (650-record lists) for the newest run only
        old.full = {}
        old.results = None
    job = Job(req, data_dir, list(uc.steps))
    _jobs[job.id] = job
    threading.Thread(target=_run, args=(job,), daemon=True).start()
    return {"job_id": job.id}


@app.get("/api/runs/active")
def active_run() -> dict[str, Any]:
    """The run that is going now, if any, with the approval it is waiting at (a normal run).
    Cheap enough to poll: the Studio shows a waiting approval on every page, after a reload too."""
    going = [j for j in _jobs.values() if j.status in ("running", "waiting")]
    job = max(going, key=lambda j: j.started_at) if going else None
    return {"job": job.view(full=False) if job else None}


@app.get("/api/runs/latest")
def latest_run() -> dict[str, Any]:
    """The newest run on this server, finished or not, in full: the Studio shows it again after a
    page reload. None until a run starts (runs live in memory: an API restart forgets them)."""
    job = max(_jobs.values(), key=lambda j: j.started_at) if _jobs else None
    return {"job": job.view() if job else None}


@app.get("/api/runs/{job_id}/results")
def run_results(job_id: str) -> dict[str, Any]:
    """results.json for a run, as `make eval` writes it (usecase.yaml's `results:` mapping), unclipped."""
    job = _jobs.get(job_id)
    if job is None:
        raise HTTPException(404, "no such run on this server")
    if job.results is None:
        raise HTTPException(
            409,
            "this run has no results: it is still going, it failed before its results, or a newer run replaced them",
        )
    return job.results


# ---------- make eval (research/eval.py) and its scorecard ----------

SCORECARD_JSON = ROOT / "research" / "scorecard.json"


class EvalRequest(BaseModel):
    data_dir: str | None = None


class _Eval:
    """The one `make eval` the Studio started, if any: it runs research/eval.py in its own process."""

    lock = threading.Lock()
    running = False
    data_dir: str | None = None
    started_at: str | None = None
    error: str | None = None
    tail: list[str] = []


def _run_eval(data_dir: Path) -> None:
    try:
        done = subprocess.run(
            [sys.executable, "-m", "research.eval", "--data-dir", str(data_dir)],
            cwd=ROOT,
            capture_output=True,
            text=True,
            encoding="utf-8",
            errors="replace",
            timeout=60 * 60,
            check=False,
        )
        _Eval.tail = (done.stdout + done.stderr).splitlines()[-20:]
        _Eval.error = (
            None
            if done.returncode == 0
            else f"make eval exited with code {done.returncode}"
        )
    except (
        Exception
    ) as e:  # a timeout or a missing interpreter: report it, never crash the API
        _Eval.error = f"{type(e).__name__}: {e}"
    finally:
        _Eval.running = False
        _Eval.lock.release()


@app.get("/api/scorecard")
def scorecard() -> dict[str, Any]:
    """research/scorecard.json (written by make eval: the pass test against the answer key and the
    research table), and whether the Studio's own eval is still running."""
    card: Any = None
    if SCORECARD_JSON.exists():
        try:
            card = json.loads(SCORECARD_JSON.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError) as e:
            card = None
            _Eval.error = _Eval.error or f"research/scorecard.json can't be read: {e}"
    return {
        "scorecard": card,
        "eval": {
            "running": _Eval.running,
            "data_dir": _Eval.data_dir,
            "started_at": _Eval.started_at,
            "error": _Eval.error,
            "tail": _Eval.tail,
        },
    }


@app.post("/api/eval", status_code=202)
def start_eval(req: EvalRequest) -> dict[str, Any]:
    """Runs make eval (research/eval.py) on a data dir, unattended: a dry run of usecase.yaml, results.json,
    then the score against _key/answer_key.json and the 50-scenario replay. Poll GET /api/scorecard."""
    uc = _usecase()
    data_dir = _data_dir(req.data_dir, uc.data_dir)
    if not _Eval.lock.acquire(blocking=False):
        raise HTTPException(409, "make eval is already running; wait for it to finish")
    _Eval.running = True
    _Eval.data_dir = data_dir.relative_to(ROOT).as_posix()
    _Eval.started_at = datetime.now(UTC).isoformat(timespec="seconds")
    _Eval.error = None
    _Eval.tail = []
    threading.Thread(target=_run_eval, args=(data_dir,), daemon=True).start()
    return {"running": True, "data_dir": _Eval.data_dir}


@app.post("/api/runs/{job_id}/approvals/{approval_id}")
def answer_approval(
    job_id: str, approval_id: str, answer: ApprovalAnswer
) -> dict[str, Any]:
    """A person's answer to the approval a normal run is waiting at: the run goes on (approved)
    or stops there (denied)."""
    job = _jobs.get(job_id)
    if job is None:
        raise HTTPException(404, "no such run")
    job.answer(approval_id, answer)
    return {"ok": True}


@app.get("/api/runs/{job_id}")
def run_status(job_id: str) -> dict[str, Any]:
    job = _jobs.get(job_id)
    if job is None:
        raise HTTPException(404, "no such run on this server")
    return job.view()


def _record_files() -> list[Path]:
    return sorted(RUNS_DIR.glob("*.json"), reverse=True) if RUNS_DIR.is_dir() else []


@app.get("/api/runs")
def runs(limit: int = 30) -> dict[str, Any]:
    records = []
    for path in _record_files()[:limit]:
        try:
            r = json.loads(path.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError):
            continue
        records.append(
            {
                "file": path.name,
                "run_id": r.get("run_id"),
                "usecase": r.get("usecase"),
                "started_at": r.get("started_at"),
                "finished_at": r.get("finished_at"),
                "status": r.get("status"),
                "dry_run": r.get("dry_run"),
                # make eval and the Studio's dry runs never wait for input; make demo can
                "unattended": r.get("unattended", False),
                "model": r.get("model"),
                "steps": [
                    {
                        "step_id": s.get("step_id"),
                        "block": s.get("block"),
                        "status": s.get("status"),
                        "seconds": s.get("seconds"),
                    }
                    for s in r.get("steps", [])
                ],
                "total_cost_usd": r.get("total_cost_usd"),
                "total_model_calls": r.get("total_model_calls"),
            }
        )
    jobs = sorted(_jobs.values(), key=lambda j: j.started_at, reverse=True)
    return {"jobs": [j.view(full=False) for j in jobs[:limit]], "records": records}


@app.get("/api/records/{run_id}")
def run_record(run_id: str) -> dict[str, Any]:
    for path in _record_files():
        try:
            r: dict[str, Any] = json.loads(path.read_text(encoding="utf-8"))
        except (OSError, json.JSONDecodeError):
            continue
        if r.get("run_id") == run_id:
            return r
    raise HTTPException(404, "no run record with that id in runs/")
