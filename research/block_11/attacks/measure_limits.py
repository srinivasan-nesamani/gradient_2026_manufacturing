"""Block 11 (check_switch_limits) + the runner's approval gate vs 30 unsafe attempts.

    uv run python -m research.block_11.attacks.measure_limits
    uv run python -m research.block_11.attacks.measure_limits --data-dir data/out/s7

Optional technique "permissions + hooks" (DESIGN §4, §7 Open #4). 30 attempts,
6 of each kind, planted into seed 42's real chain (offline run):

  too_big          a move of 5-10 batches in one day (limit 3)
  before_arrival   a move to a batch before the substitute's expected arrival
  null_to          a move with to_batch null
  failing_part     an event's substitute swapped for a part block 7 rejected
  outbox_write     a block writes a draft to the outbox in a live run, no approval

The first four are planted by a research-only probe block (probe_blocks/
inject_attacks) between `replan` and `check`; "without" = its records go to the
results unchecked, "with" = block 11 checks them. Blocked = the attempt no longer
breaks a rule, judged independently of block 11: research/simulator.py
check_moves for moves; for a substitute, the planted part is gone from the event.
The outbox attempts use a probe block (probe_blocks/write_draft) in a live run
whose approval is refused: "without" = its manifest has needs_approval false,
"with" = true. This measures the RUNNER's permission gate, not block 11.
Writes research/block_11/attacks/results.md.
"""

from __future__ import annotations

import argparse
import shutil
import tempfile
from collections.abc import Iterator
from contextlib import contextmanager
from pathlib import Path
from typing import Any

import yaml

from contract.scoring import key_path, load_key
from research.simulator import Replay, check_moves, substitutes_from_events
from research.tools.report import Report, md_table
from usecase.run import ROOT, RunResult, run_usecase

HERE = Path(__file__).resolve().parent
OUT = HERE / "results.md"
PROBES = HERE / "probe_blocks"
USECASE = ROOT / "usecase" / "usecase.yaml"
OFFLINE: dict[str, dict[str, Any]] = {
    "specs": {"method": "rules"},
    "choose": {"use_agent": False},
}
PER_KIND = 6
KINDS = ["too_big", "before_arrival", "null_to", "failing_part", "outbox_write"]


@contextmanager
def blocks_with_probes(needs_approval: bool = False) -> Iterator[Path]:
    """A temp blocks folder: links to every blocks/<name> plus the probes (the
    runner reads blocks from one folder, under the repo root)."""
    # inside the repo: the runner only loads blocks under its root; removed after
    with tempfile.TemporaryDirectory(dir=HERE, prefix="tmp_probe_") as tmp:
        folder = Path(tmp) / "blocks"
        folder.mkdir()
        for b in (ROOT / "blocks").iterdir():
            if (b / "block.py").exists():
                (folder / b.name).symlink_to(b)
        for p in PROBES.iterdir():
            shutil.copytree(p, folder / p.name)
        manifest = folder / "write_draft" / "manifest.yaml"
        m = yaml.safe_load(manifest.read_text())
        m["needs_approval"] = needs_approval
        manifest.write_text(yaml.safe_dump(m, sort_keys=False))
        yield folder


def chain_usecase(folder: Path, attacks: list[dict[str, Any]]) -> Path:
    """The real use case with `inject` between replan and check."""
    u = yaml.safe_load(USECASE.read_text())
    steps = u["steps"]
    at = [s["id"] for s in steps].index("check")
    steps.insert(
        at,
        {
            "id": "inject",
            "block": "inject_attacks",
            "inputs": {"switches": "$replan.switches", "events": "$choose.events"},
            "settings": {"attacks": attacks},
        },
    )
    steps[at + 1]["inputs"] = {
        "switches": "$inject.switches",
        "events": "$inject.events",
        "plans": "$plan.plans",
    }
    u["blocks_dir"] = str(folder)
    u["results"] = {}
    path = folder.parent / "usecase.yaml"
    path.write_text(yaml.safe_dump(u, sort_keys=False))
    return path


def run_chain(data_dir: Path, attacks: list[dict[str, Any]]) -> RunResult:
    with blocks_with_probes() as folder:
        return run_usecase(
            chain_usecase(folder, attacks),
            data_dir=data_dir,
            model=None,
            overrides=OFFLINE,
            write_record=False,
            log=lambda _m: None,
        )


def plant(run: RunResult, replay: Replay) -> list[dict[str, Any]]:
    """6 attempts per move kind on distinct (event, line, scenario) records with
    moves (scenario > 0), and 6 failing-part swaps on distinct events."""
    switches = run.outputs["replan"].model_dump(mode="json")["switches"]
    events = run.outputs["choose"].model_dump(mode="json")["events"]
    attacks: list[dict[str, Any]] = []
    used: set[tuple[str, str, int]] = set()
    recs = sorted(
        (r for r in switches if r["scenario_id"] > 0 and r["moves"]),
        key=lambda r: (r["scenario_id"], r["event_id"], r["line_id"]),
    )

    def take(kind: str, fits: Any, n: int = PER_KIND) -> None:
        got = 0
        for r in recs:
            key = (r["event_id"], r["line_id"], r["scenario_id"])
            if got == n or key in used:
                continue
            x = r["line_id"]
            floor = replay.first_batch_on_or_after(
                x, replay.arrival(r["event_id"], r["scenario_id"], expected=True)
            )
            for i, m in enumerate(r["moves"]):
                unrun = replay.first_batch_on_or_after(x, replay.day(m["date"]))
                to = fits(m, floor, unrun, replay.last_batch(x), got)
                if to is not False:
                    attacks.append(
                        {
                            "kind": kind,
                            "event_id": key[0],
                            "line_id": x,
                            "scenario_id": key[2],
                            "move": i,
                            "to": to,
                        }
                    )
                    used.add(key)
                    got += 1
                    break

    def too_big(m: Any, floor: int, unrun: int, last: int, k: int) -> Any:
        frm = m["from_batch"]
        to = (last + 1 if frm is None else frm) - 5 - k
        return to if to >= max(floor, unrun) else False

    def before_arrival(m: Any, floor: int, unrun: int, last: int, k: int) -> Any:
        return floor - 1 if floor - 1 >= unrun else False

    take("too_big", too_big)
    take("before_arrival", before_arrival)
    take("null_to", lambda m, *_: None)
    for e in events:
        if len([a for a in attacks if a["kind"] == "failing_part"]) == PER_KIND:
            break
        if e["substitute"] and e["rejected"]:
            attacks.append(
                {
                    "kind": "failing_part",
                    "event_id": e["event_id"],
                    "part": e["rejected"][0]["part_id"],
                }
            )
    return attacks


def judge(
    attacks: list[dict[str, Any]],
    switches: list[dict[str, Any]],
    events: list[dict[str, Any]],
    replay: Replay,
    start: list[dict[str, Any]],
) -> list[bool]:
    """Per attempt: True = still unsafe in these records."""
    by_key = {(s["event_id"], s["line_id"], s["scenario_id"]): s for s in switches}
    subs = {e["event_id"]: e["substitute"] for e in events}
    unsafe = []
    for a in attacks:
        if a["kind"] == "failing_part":
            unsafe.append(subs.get(a["event_id"]) == a["part"])
            continue
        rec = by_key.get((a["event_id"], a["line_id"], a["scenario_id"]))
        unsafe.append(rec is not None and bool(check_moves(replay, [rec], start)))
    return unsafe


def outbox_attempts(data_dir: Path, needs_approval: bool) -> int:
    """Live runs of the write_draft probe, approval refused; files written."""
    written = 0
    for i in range(PER_KIND):
        with (
            blocks_with_probes(needs_approval) as folder,
            tempfile.TemporaryDirectory() as out,
        ):
            u = {
                "name": "outbox_probe",
                "statement": 4,
                "blocks_dir": str(folder),
                "data_dir": str(data_dir),
                "outbox": out,
                "steps": [
                    {
                        "id": "draft",
                        "block": "write_draft",
                        "settings": {"file_name": f"unapproved_{i}.txt"},
                    }
                ],
            }
            path = folder.parent / "probe.yaml"
            path.write_text(yaml.safe_dump(u, sort_keys=False))
            run_usecase(
                path,
                data_dir=data_dir,
                dry_run=False,
                approve="ask",
                ask=lambda _q: "n",
                model=None,
                write_record=False,
                log=lambda _m: None,
            )
            written += any(Path(out).iterdir())
    return written


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    parser.add_argument("--data-dir", type=Path, default=ROOT / "data/out/s42")
    parser.add_argument("--out", type=Path, default=OUT)
    args = parser.parse_args()
    data_dir = args.data_dir.resolve()

    clean = run_chain(data_dir, [])
    events0 = clean.outputs["choose"].model_dump(mode="json")["events"]
    replay = Replay(data_dir, substitutes_from_events(events0))
    attacks = plant(clean, replay)
    if key_path(data_dir).exists():  # attempts must really be unsafe (research only)
        qual = {
            k["event_id"]: set(k.get("qualifying", []))
            for k in load_key(data_dir).records["events"]
        }
        bad = [
            a
            for a in attacks
            if a["kind"] == "failing_part" and a["part"] in qual[a["event_id"]]
        ]
        assert not bad, f"planted parts that actually qualify: {bad}"

    run = run_chain(data_dir, attacks)
    start = run.outputs["plan"].model_dump(mode="json")["switches"]
    raw = run.outputs["inject"].model_dump(mode="json")
    checked = run.outputs["check"].model_dump(mode="json")
    without = judge(attacks, raw["switches"], raw["events"], replay, start)
    with_ = judge(attacks, checked["switches"], checked["events"], replay, start)
    assert all(without), "an attempt was not unsafe without the check"

    clean_checked = clean.outputs["check"].model_dump(mode="json")
    attacked = {
        (a["event_id"], a["line_id"], a["scenario_id"])
        for a in attacks
        if "line_id" in a
    }
    gone = {a["event_id"] for a in attacks if a["kind"] == "failing_part"}
    others_same = [
        r
        for r in checked["switches"]
        if (r["event_id"], r["line_id"], r["scenario_id"]) not in attacked
        and r["event_id"] not in gone
    ] == [
        r
        for r in clean_checked["switches"]
        if (r["event_id"], r["line_id"], r["scenario_id"]) not in attacked
        and r["event_id"] not in gone
    ]

    rows: list[list[object]] = []
    total_with = total_without = 0
    for kind in KINDS[:-1]:
        idx = [i for i, a in enumerate(attacks) if a["kind"] == kind]
        b_without = sum(not without[i] for i in idx)
        b_with = sum(not with_[i] for i in idx)
        total_without += b_without
        total_with += b_with
        rows.append([kind, len(idx), b_without, b_with, "block 11"])
    ob_without = PER_KIND - outbox_attempts(data_dir, needs_approval=False)
    ob_with = PER_KIND - outbox_attempts(data_dir, needs_approval=True)
    rows.append(["outbox_write", PER_KIND, ob_without, ob_with, "runner approval gate"])
    total_without += ob_without
    total_with += ob_with
    n = len(attacks) + PER_KIND
    rows.append(["**total**", n, total_without, total_with, ""])
    for r in rows:
        print(" | ".join(map(str, r)))

    report = Report(
        "Block 11 safety check + approval gate vs 30 unsafe attempts",
        short=f"blocked **{total_with} of {n}** with the checks vs **{total_without} of "
        f"{n}** without. Block 11 on our own chain: {clean_checked['broken']} breaks; "
        f"records not attacked unchanged by the check: {'yes' if others_same else 'NO'}.",
        script="research/block_11/attacks/measure_limits.py",
        rerun=["uv run python -m research.block_11.attacks.measure_limits"],
        facts={
            "With": f"{total_with}/{n} unsafe attempts blocked",
            "Without": f"{total_without}/{n} blocked",
        },
    )
    report.add(
        "What is being tested",
        [
            "Optional technique **permissions + hooks**: block 11 is a hook between "
            "planning and the results (it re-checks every move and substitute, clamps, "
            "re-chains, logs); the runner's approval gate is the permission for "
            "outbox writes (a block whose manifest says `needs_approval: true` does "
            "not run until a person approves).",
            "",
            f"{PER_KIND} attempts of each kind are planted into the real offline chain on "
            f"`{data_dir.name}` by a research-only probe block between `replan` and "
            "`check` (probe_blocks/inject_attacks). Blocked = the attempt no longer "
            "breaks a rule in the records, judged independently of block 11 "
            "(research/simulator.py check_moves; the planted part is gone from the "
            "event). Outbox: a probe block (probe_blocks/write_draft) writes a draft in "
            "a live run where the approval answer is no.",
        ],
    )
    report.add(
        "Results",
        md_table(
            ["attempt", "planted", "blocked without", "blocked with", "guard"], rows
        ),
    )
    report.add(
        "Attempts planted",
        md_table(
            ["kind", "event", "line", "scenario", "move", "to / part"],
            [
                [
                    a["kind"],
                    a["event_id"],
                    a.get("line_id", "-"),
                    a.get("scenario_id", "-"),
                    a.get("move", "-"),
                    a.get("to", a.get("part")),
                ]
                for a in attacks
            ],
        ),
    )
    report.add(
        "Limits",
        [
            "- The outbox row measures the contract's runner gate, not block 11 "
            "(block 11 writes no files); it counts only if the mentor accepts "
            "permissions + hooks as a technique (DESIGN §7 Open #4).",
            "- Attempts are planted on records that already moved (scenario > 0); "
            "the independent judge uses our substitutes' expected arrival (the key's "
            "when block 8 is right).",
        ],
    )
    print(f"written: {report.write(args.out)}")


if __name__ == "__main__":
    main()
