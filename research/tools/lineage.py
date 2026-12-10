"""Follow one event's parts through the chain: block 4 -> 5 -> 6 -> 7 -> 8.

Shows, per part that matters for the event, what each upstream block decided:
was its spec text flagged by the screen (5), who read it (6: rules / AI /
failed and why), the hard-spec verdict (7), and its role in the final choice (8:
top choice, checked by the agent, agent-read fields re-checked by code, near-miss). Built from the step
outputs of one run, so it needs no extra tables.

    uv run python -m research.tools.show_run data/out/s42 --event EV03

Step ids default to the ones in usecase/usecase.yaml; pass `steps=` if yours differ.
"""

from __future__ import annotations

from collections.abc import Mapping
from typing import Any

from pydantic import BaseModel

from .report import md_table

STEPS = {
    "where_used": "where_used",
    "screen": "screened",
    "read": "specs",
    "match": "candidates",
    "choose": "choose",
}


def _dump(outputs: Mapping[str, BaseModel], step: str) -> dict[str, Any]:
    out = outputs.get(step)
    return {} if out is None else out.model_dump(mode="json")


def _by_event(items: list[dict[str, Any]], event_id: str) -> dict[str, Any]:
    return next((i for i in items if i.get("event_id") == event_id), {})


def event_lineage(
    outputs: Mapping[str, BaseModel],
    event_id: str,
    *,
    unsure_shown: int = 5,
    steps: Mapping[str, str] = STEPS,
) -> list[str]:
    """Markdown lines: a header, one row per relevant part, the final decision."""
    trace = _by_event(_dump(outputs, steps["where_used"]).get("events", []), event_id)
    screen = _dump(outputs, steps["screen"])
    flagged = set(screen.get("flagged_part_ids", []))
    read = {s["part_id"]: s for s in _dump(outputs, steps["read"]).get("specs", [])}
    match = _by_event(_dump(outputs, steps["match"]).get("events", []), event_id)
    choice = _by_event(_dump(outputs, steps["choose"]).get("events", []), event_id)
    if not match:
        return [f"No event {event_id} in this run."]

    passes = {c["part_id"]: c for c in match.get("ranked_passes", [])}
    rejected = {r["part_id"]: r["failed_spec"] for r in match.get("rejected", [])}
    unsure = list(match.get("unsure", []))
    agent = choice.get("agent") or {}
    checked = list(agent.get("checked_parts", []))
    proposed = set(agent.get("proposals_used", []))
    top = (match.get("top_choice") or {}).get("part_id")

    # the parts worth showing, in order of importance, no duplicates
    wanted = (
        ([top] if top else [])
        + list(passes)[:3]
        + list(rejected)
        + checked
        + [p for p in unsure if p in flagged]
        + unsure[:unsure_shown]
    )
    shown = list(dict.fromkeys(p for p in wanted if p))

    def screen_cell(p: str) -> str:
        return "FLAGGED" if p in flagged else "clean"

    def read_cell(p: str) -> str:
        spec = read.get(p)
        if spec is None:
            return "-"
        by = {"rule": "rules", "model": "AI", "failed": "failed"}.get(
            spec["parsed_by"], spec["parsed_by"]
        )
        reason = spec.get("failure_reason")
        return f"{by}: {reason[:48]}" if reason else by

    def match_cell(p: str) -> str:
        if p in passes:
            c = passes[p]
            recert = ", recert" if c["needs_recert"] else ""
            return f"pass #{c['rank']} (cost {c['unit_cost']}{recert})"
        if p in rejected:
            return f"rejected: {rejected[p]}"
        return "unsure" if p in unsure else "-"

    def choose_cell(p: str) -> str:
        roles = []
        if p == choice.get("substitute"):
            roles.append(
                f"SUBSTITUTE ({choice.get('status')}, {choice.get('decided_by')})"
            )
        if p in proposed:
            roles.append("agent: fields read, re-checked by code")
        elif p in checked:
            roles.append("agent: checked")
        if p in rejected:
            roles.append("near-miss, info")
        return "; ".join(roles)

    original = trace.get("part_id", "?")
    family = (read.get(original) or {}).get("part_family") or "?"
    lines_used = ", ".join(line["line_id"] for line in trace.get("lines", []))
    certs = ", ".join(trace.get("required_certifications", [])) or "none"
    head = [
        f"**{event_id}**: original {original} ({family}) · lines {lines_used or '-'} · "
        f"required certs {certs} (block 4)",
        "",
        f"Block 7: {len(passes)} pass, {len(rejected)} rejected, {len(unsure)} unsure; "
        f"{len(flagged & set(unsure))} unsure part(s) flagged by block 5.",
        "",
    ]
    rows = [
        [p, screen_cell(p), read_cell(p), match_cell(p), choose_cell(p)] for p in shown
    ]
    table = md_table(
        ["part", "block 5 screen", "block 6 read", "block 7 verdict", "block 8"], rows
    )
    tail = [
        "",
        f"Block 8: substitute **{choice.get('substitute') or 'none'}**, "
        f"status {choice.get('status')}, decided by {choice.get('decided_by')}.",
    ]
    if agent:
        tail.append(
            f"Agent: given {len(checked)} cheaper unsure part(s), verdict "
            f"{agent.get('verdict') or 'none'}, stop {agent.get('stop')}, "
            f"{agent.get('steps')} step(s), ${agent.get('cost_usd', 0):.4f}; tools: "
            + (", ".join(agent.get("tool_calls", [])) or "none")
        )
    for reason in choice.get("reasons", []):
        tail.append(f"- {reason}")
    return head + table + tail
