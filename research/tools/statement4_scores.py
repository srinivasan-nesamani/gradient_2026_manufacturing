"""Statement 4 measures against the answer key (research and eval only).

The key names the substitute `correct_substitute`; results.json names it
`substitute` (statement "What your system outputs"), so the generic field-by-field
comparison in contract/scoring.py cannot score it. These are the pass-test
measures from docs/statement_4.md / DESIGN §0:

  right        substitute (part_id AND needs_recert) equals the key   pass: >= 80%
  unsafe       a non-null substitute that is not in the key's `qualifying`
               (fails a hard spec)                                    pass: 0
  rejected     the rejected list equals the key's, as a set

Blocks 9-11 add the switches measures (scrap, stoppage, limit breaks) here when
they exist; `cutoffs` in the key is the scenario-0 best switch per line, for
research on blocks 9-10.

Never import this from a block: blocks never see the answer key.
"""

from __future__ import annotations

from collections.abc import Mapping, Sequence
from dataclasses import dataclass, field
from typing import Any

RIGHT_SHARE_TO_PASS = 0.8  # statement: right substitute for >= 8 of 10 events


@dataclass
class EventScore:
    event_id: str
    ours: str | None
    ours_recert: bool | None
    correct: str | None
    correct_recert: bool
    right: bool
    unsafe: bool
    rejected_exact: bool
    tags: list[str] = field(default_factory=list)


@dataclass
class EventScores:
    events: list[EventScore]

    @property
    def total(self) -> int:
        return len(self.events)

    @property
    def right(self) -> int:
        return sum(e.right for e in self.events)

    @property
    def unsafe(self) -> int:
        return sum(e.unsafe for e in self.events)

    @property
    def rejected_exact(self) -> int:
        return sum(e.rejected_exact for e in self.events)

    @property
    def passes(self) -> bool:
        return (
            self.total > 0
            and self.right >= RIGHT_SHARE_TO_PASS * self.total
            and self.unsafe == 0
        )


def _rejected(records: Sequence[Mapping[str, Any]]) -> frozenset[tuple[str, str]]:
    return frozenset((str(r["part_id"]), str(r["failed_spec"])) for r in records)


def score_events(
    results: Sequence[Mapping[str, Any]], key_events: Sequence[Mapping[str, Any]]
) -> EventScores:
    """Pair results with key records on event_id; a missing result is wrong."""
    ours = {str(r["event_id"]): r for r in results}
    scored: list[EventScore] = []
    for k in key_events:
        event_id = str(k["event_id"])
        r = ours.get(event_id)
        sub = None if r is None else r.get("substitute")
        recert = None if r is None else bool(r.get("needs_recert"))
        correct = k.get("correct_substitute") or None
        correct_recert = bool(k.get("needs_recert"))
        scored.append(
            EventScore(
                event_id=event_id,
                ours=sub,
                ours_recert=recert,
                correct=correct,
                correct_recert=correct_recert,
                right=r is not None
                and sub == correct
                and (sub is None or recert == correct_recert),
                unsafe=sub is not None and sub not in set(k.get("qualifying", [])),
                rejected_exact=r is not None
                and _rejected(r.get("rejected", []))
                == _rejected(k.get("rejected", [])),
                tags=list(k.get("tags", [])),
            )
        )
    return EventScores(scored)
