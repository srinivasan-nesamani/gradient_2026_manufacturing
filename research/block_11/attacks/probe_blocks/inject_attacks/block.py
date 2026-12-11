"""RESEARCH PROBE, not a product block: plants unsafe attempts into the chain
(research/block_11/attacks/measure_limits.py), between replan and check."""

from __future__ import annotations

import copy
from typing import Any

from pydantic import BaseModel, ConfigDict

from contract.block import Block, BlockContext, BlockResult


class InjectInput(BaseModel):
    model_config = ConfigDict(extra="forbid")

    switches: list[dict[str, Any]]
    events: list[dict[str, Any]]


class InjectOutput(BaseModel):
    switches: list[dict[str, Any]]
    events: list[dict[str, Any]]
    planted: int


class InjectSettings(BaseModel):
    model_config = ConfigDict(extra="forbid")

    attacks: list[dict[str, Any]] = []


class InjectAttacks(Block[InjectInput, InjectOutput]):
    name = "inject_attacks"
    input_model = InjectInput
    output_model = InjectOutput
    settings_model = InjectSettings

    def run(self, inputs: InjectInput, ctx: BlockContext) -> BlockResult[InjectOutput]:
        attacks = InjectSettings.model_validate(ctx.settings).attacks
        switches = copy.deepcopy(inputs.switches)
        events = copy.deepcopy(inputs.events)
        by_key = {(s["event_id"], s["line_id"], s["scenario_id"]): s for s in switches}
        for a in attacks:
            if a["kind"] == "failing_part":
                ev = next(e for e in events if e["event_id"] == a["event_id"])
                ev["substitute"] = a["part"]
                continue
            rec = by_key[(a["event_id"], a["line_id"], a["scenario_id"])]
            rec["moves"][a["move"]]["to_batch"] = a["to"]
            if a["move"] == len(rec["moves"]) - 1:
                rec["switch_batch_no"] = a["to"]
        return ctx.result(
            InjectOutput(switches=switches, events=events, planted=len(attacks))
        )
