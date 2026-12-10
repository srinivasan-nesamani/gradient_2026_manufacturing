"""The safety inspector: re-check every switch-point move chain and every chosen
substitute before results; clamp what breaks a limit, re-chain, log everything.

Rules (statement "Approval and limits"; SCHEMA §8 / C5), checked per (event,
line, scenario) chain, moves replayed in date order from the plan made before
day 1:

  1_day_total       the sum of |to - from| over a date's moves <= max_move_per_day
                    (a null from counts as the line's last batch_no + 1)
  2_before_arrival  to >= the first batch on/after the substitute's EXPECTED
                    arrival (notice + lead time + recert days if needed)
  2_batch_has_run   to (and from when not null) >= the first batch dated on/after
                    the move's date: only batches that have not run
  3_from_chain      the first from = the plan before day 1 (null if none); each
                    later from = the previous to
  4_null_to         to_batch is never null (read as "never": last batch_no + 1)
  5_date            dates within days 1..horizon (several moves on one date are
                    allowed, SCHEMA §8; their total is check 1)
  6_substitute      the event's substitute is one of block 7's passing parts
  final             switch_batch_no = the last move's to (the plan if no moves)

A broken move is CLAMPED to the nearest allowed batch; when nothing is allowed,
or the clamp leaves no movement, the move is dropped. Later moves are re-chained
from the corrected point. Check 6: the event's switches are dropped and the event
goes to a person (substitute null). Every break is a kpi.limit_checks row and a
ctx.decide entry.

Copied ideas, not imported, from research/simulator.py check_moves (which only
reports); blocks never import research code or other blocks.

Inputs, field for field from upstream:
  switches: $replan.switches  (replan_switchover; to_batch may be null HERE so a
                               null can be caught, not rejected by validation)
  events:   $choose.events    (choose_substitute)
  plans:    $plan.plans       (plan_switchover: the plan before day 1)
"""

from __future__ import annotations

from collections import defaultdict
from datetime import date
from decimal import Decimal
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field

from contract.block import Block, BlockContext, BlockResult
from contract.scoring import Evidence


# ---------------------------------------------------------------- input models
# choose_substitute's output records, copied field for field.
class RejectedCandidate(BaseModel):
    part_id: str
    failed_spec: str


class AgentSummary(BaseModel):
    checked_parts: list[str]
    verdict: Literal["confirm", "concern"] | None
    concern_parts: list[str]
    stop: str
    steps: int
    tool_calls: list[str]
    cost_usd: float


class ChosenEvent(BaseModel):
    event_id: str
    substitute: str | None
    needs_recert: bool
    rejected: list[RejectedCandidate]
    evidence: list[Evidence]
    decided_by: Literal["code", "agent", "person"]
    status: Literal["ok", "needs_person"]
    reasons: list[str]
    agent: AgentSummary | None = None


# plan_switchover's kpi.switch_plan rows, copied field for field.
class LinePlan(BaseModel):
    event_id: str
    plant_id: str
    line_id: str
    switch_batch_no: int | None
    earliest_batch_no: int
    runout_batch_no: int | None
    runout_date: date | None
    expected_scrap_units: int
    expected_scrap_usd: Decimal
    expected_stopped_batches: int
    expected_stopped_hours: int
    days_of_cover: Decimal | None
    safe_window_batches: int
    reason: str


class UncheckedMove(BaseModel):
    date: date
    from_batch: int | None
    to_batch: int | None  # null is a break (4), so it must get through validation


class UncheckedSwitch(BaseModel):
    event_id: str
    line_id: str
    scenario_id: int
    switch_batch_no: int | None
    moves: list[UncheckedMove]
    evidence: list[Evidence]


class CheckSwitchLimitsInput(BaseModel):
    model_config = ConfigDict(extra="forbid")

    switches: list[UncheckedSwitch]
    events: list[ChosenEvent]
    plans: list[LinePlan]


# ---------------------------------------------------------------- output models
class Move(BaseModel):
    date: date
    from_batch: int | None
    to_batch: int


class SwitchRecord(BaseModel):
    """One results.json switches record (SCHEMA §8), checked."""

    event_id: str
    line_id: str
    scenario_id: int
    switch_batch_no: int | None
    moves: list[Move]
    evidence: list[Evidence]


CheckName = Literal[
    "1_day_total",
    "2_before_arrival",
    "2_batch_has_run",
    "3_from_chain",
    "4_null_to",
    "5_date",
    "6_substitute",
    "final",
]
Action = Literal["clamped", "dropped", "re-chained", "set", "to_person"]


class LimitCheck(BaseModel):
    """One kpi.limit_checks row: a break found and what was done."""

    event_id: str
    line_id: str | None
    scenario_id: int | None
    date: date | None
    check: CheckName
    before: str | None
    after: str | None
    action: Action


class CheckSwitchLimitsOutput(BaseModel):
    switches: list[SwitchRecord]
    events: list[ChosenEvent]
    checks: list[LimitCheck]
    checked: int  # switches records checked
    broken: int  # breaks found
    fixed: int  # breaks fixed in place (clamped, re-chained, final set)
    dropped_moves: int
    to_person: int  # events sent to a person (check 6)
    summary: str


class CheckSwitchLimitsSettings(BaseModel):
    model_config = ConfigDict(extra="forbid")

    max_move_per_day: int = Field(default=3, ge=1)
    horizon_days: int = Field(default=90, ge=1)


# ---------------------------------------------------------------- world
class Lines:
    """Batch days per line (from clean.schedule)."""

    def __init__(self, days: dict[str, list[tuple[int, int]]]) -> None:
        self.days = days  # line -> [(day, batch_no)] in batch_no order

    def last(self, line: str) -> int:
        return self.days[line][-1][1]

    def first_on_or_after(self, line: str, d: int) -> int:
        return next(
            (bn for day, bn in self.days[line] if day >= d), self.last(line) + 1
        )


def _txt(v: object) -> str | None:
    return None if v is None else str(v)


# ---------------------------------------------------------------- one chain
def check_chain(
    rec: UncheckedSwitch,
    plan: int | None,
    floor: int,
    lines: Lines,
    as_of: date,
    settings: CheckSwitchLimitsSettings,
) -> tuple[SwitchRecord, list[LimitCheck]]:
    """Replay one chain in date order from the plan before day 1; clamp, drop or
    re-chain broken moves; set the final point. Returns the checked record and
    the breaks found."""
    x, last = rec.line_id, lines.last(rec.line_id)
    found: list[LimitCheck] = []

    def log(
        check: CheckName,
        when: date | None,
        before: object,
        after: object,
        action: Action,
    ) -> None:
        found.append(
            LimitCheck(
                event_id=rec.event_id,
                line_id=x,
                scenario_id=rec.scenario_id,
                date=when,
                check=check,
                before=_txt(before),
                after=_txt(after),
                action=action,
            )
        )

    point = plan
    used: dict[int, int] = defaultdict(int)  # day -> batches moved so far
    kept: list[Move] = []
    for m in sorted(rec.moves, key=lambda m: m.date):  # stable: same-date order kept
        d = (m.date - as_of).days
        if not 0 <= d < settings.horizon_days:
            log("5_date", m.date, m.date, None, "dropped")
            continue
        if m.from_batch != point:
            log("3_from_chain", m.date, m.from_batch, point, "re-chained")
        frm = point
        unrun = lines.first_on_or_after(x, d)
        if frm is not None and frm < unrun:
            log("2_batch_has_run", m.date, frm, None, "dropped")
            continue  # the switch batch has run: the switch is done
        eff = last + 1 if frm is None else frm
        to = m.to_batch
        if to is None:
            log("4_null_to", m.date, None, last + 1, "set")
            to = last + 1
        budget = settings.max_move_per_day - used[d]
        lo = max(floor, unrun, eff - budget)
        hi = eff + budget
        if lo > hi:
            log("1_day_total", m.date, to, None, "dropped")
            continue
        new = min(max(to, lo), hi)
        if new != to:
            if to < floor:
                log("2_before_arrival", m.date, to, new, "clamped")
            elif to < unrun:
                log("2_batch_has_run", m.date, to, new, "clamped")
            else:
                log("1_day_total", m.date, to, new, "clamped")
        if new == eff:
            continue  # nothing left to move (already logged)
        kept.append(Move(date=m.date, from_batch=frm, to_batch=new))
        used[d] += abs(new - eff)
        point = new
    if rec.switch_batch_no != point:
        log("final", None, rec.switch_batch_no, point, "set")
    evidence = rec.evidence
    if point != rec.switch_batch_no:  # cite the corrected batch, not the old one
        old = f"{x}|{rec.switch_batch_no}"
        evidence = [e for e in evidence if (e.source, e.id) != ("schedule.csv", old)]
        if point is not None and point <= last:
            evidence.append(Evidence(source="schedule.csv", id=f"{x}|{point}"))
    return (
        SwitchRecord(
            event_id=rec.event_id,
            line_id=x,
            scenario_id=rec.scenario_id,
            switch_batch_no=point,
            moves=kept,
            evidence=evidence,
        ),
        found,
    )


# ---------------------------------------------------------------- the block
class CheckSwitchLimits(Block[CheckSwitchLimitsInput, CheckSwitchLimitsOutput]):
    name = "check_switch_limits"
    input_model = CheckSwitchLimitsInput
    output_model = CheckSwitchLimitsOutput
    settings_model = CheckSwitchLimitsSettings

    def run(
        self, inputs: CheckSwitchLimitsInput, ctx: BlockContext
    ) -> BlockResult[CheckSwitchLimitsOutput]:
        settings = CheckSwitchLimitsSettings.model_validate(ctx.settings)
        q = ctx.store.query
        checks: list[LimitCheck] = []
        events: list[ChosenEvent] = []
        to_person: set[str] = set()
        subs: dict[str, ChosenEvent] = {}
        if inputs.events or inputs.switches:
            passing: dict[str, set[str]] = defaultdict(set)
            for r in q(
                "SELECT event_id, part_id FROM clean.candidates WHERE verdict = 'pass'"
            ):
                passing[r["event_id"]].add(r["part_id"])
            for ev in inputs.events:
                if (
                    ev.substitute is not None
                    and ev.substitute not in passing[ev.event_id]
                ):
                    checks.append(
                        LimitCheck(
                            event_id=ev.event_id,
                            line_id=None,
                            scenario_id=None,
                            date=None,
                            check="6_substitute",
                            before=ev.substitute,
                            after=None,
                            action="to_person",
                        )
                    )
                    to_person.add(ev.event_id)
                    reason = (
                        f"Rule: block 11: substitute {ev.substitute} is not in block 7's "
                        "passing list; switches dropped, a person must decide"
                    )
                    ctx.decide(ev.event_id, "needs a person", reason)
                    ev = ev.model_copy(
                        update={
                            "substitute": None,
                            "needs_recert": False,
                            "status": "needs_person",
                            "reasons": [*ev.reasons, reason],
                        }
                    )
                elif ev.substitute is not None:
                    subs[ev.event_id] = ev
                events.append(ev)
        switches: list[SwitchRecord] = []
        keep = [r for r in inputs.switches if r.event_id in subs]
        if keep:
            as_of = date.fromisoformat(str(ctx.store.meta["as_of_date"]))
            recert_days = int(ctx.store.meta["params"]["recert_days"])
            line_ids = sorted({r.line_id for r in keep})
            days: dict[str, list[tuple[int, int]]] = defaultdict(list)
            for r in q(
                "SELECT line_id, batch_no, date FROM clean.schedule "
                "WHERE list_contains(?, line_id) ORDER BY line_id, batch_no",
                [line_ids],
            ):
                days[r["line_id"]].append(
                    ((_as_date(r["date"]) - as_of).days, int(r["batch_no"]))
                )
            lines = Lines(dict(days))
            notice = {
                r["event_id"]: (_as_date(r["notice_date"]) - as_of).days
                for r in q("SELECT event_id, notice_date FROM clean.discontinuations")
            }
            lead = {
                r["part_id"]: int(r["lead_time_days"])
                for r in q("SELECT part_id, lead_time_days FROM clean.parts_catalogue")
            }
            plan = {(p.event_id, p.line_id): p.switch_batch_no for p in inputs.plans}
            for rec in keep:
                ev = subs[rec.event_id]
                assert ev.substitute is not None
                arrival = (
                    notice[ev.event_id]
                    + lead[ev.substitute]
                    + (recert_days if ev.needs_recert else 0)
                )
                start = plan.get(
                    (rec.event_id, rec.line_id),
                    rec.moves[0].from_batch if rec.moves else rec.switch_batch_no,
                )
                checked, found = check_chain(
                    rec,
                    start,
                    lines.first_on_or_after(rec.line_id, arrival),
                    lines,
                    as_of,
                    settings,
                )
                switches.append(checked)
                checks += found
                for c in found:
                    ctx.decide(
                        f"{c.event_id}/{c.line_id}/s{c.scenario_id}",
                        f"{c.check}: {c.action}",
                        f"Rule: limit check {c.check}: {c.before} -> {c.after}",
                    )
        dropped_records = len(inputs.switches) - len(keep)
        _write_checks(ctx, checks)
        broken = len(checks)
        fixed = sum(c.action in ("clamped", "re-chained", "set") for c in checks)
        dropped = sum(c.action == "dropped" for c in checks)
        summary = (
            f"checked {len(switches)} switches records "
            f"({sum(len(s.moves) for s in switches)} moves) and {len(inputs.events)} "
            f"events: breaks found {broken}, fixed {fixed}, moves dropped {dropped}, "
            f"events to a person {len(to_person)} ({dropped_records} switches records "
            "dropped with them)"
        )
        ctx.note(summary)
        return ctx.result(
            CheckSwitchLimitsOutput(
                switches=switches,
                events=events,
                checks=checks,
                checked=len(switches),
                broken=broken,
                fixed=fixed,
                dropped_moves=dropped,
                to_person=len(to_person),
                summary=summary,
            )
        )


def _as_date(v: Any) -> date:
    return v if isinstance(v, date) else date.fromisoformat(str(v))


# ---------------------------------------------------------------- kpi table
_TYPES = {
    "event_id": "VARCHAR",
    "line_id": "VARCHAR",
    "scenario_id": "BIGINT",
    "date": "DATE",
    "check": "VARCHAR",
    "before": "VARCHAR",
    "after": "VARCHAR",
    "action": "VARCHAR",
}


def _write_checks(ctx: BlockContext, checks: list[LimitCheck]) -> None:
    """kpi.limit_checks with typed columns, also when there is no break."""
    if not checks:
        empty = ", ".join(f'CAST(NULL AS {t}) AS "{c}"' for c, t in _TYPES.items())
        ctx.store.write_query("kpi.limit_checks", f"SELECT {empty} WHERE false")
        return
    ctx.store.write(
        "kpi.limit_checks",
        [{c: _txt(v) for c, v in ch.model_dump().items()} for ch in checks],
    )
    casts = ", ".join(f'CAST("{c}" AS {t}) AS "{c}"' for c, t in _TYPES.items())
    ctx.store.write_query("kpi.limit_checks", f"SELECT {casts} FROM kpi.limit_checks")
