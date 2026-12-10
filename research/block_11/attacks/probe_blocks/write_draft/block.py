"""RESEARCH PROBE, not a product block: tries to write a draft to the outbox.
Its manifest's needs_approval decides whether the runner asks first
(research/block_11/attacks/measure_limits.py copies it with true / false)."""

from __future__ import annotations

from pydantic import BaseModel, ConfigDict

from contract.block import Block, BlockContext, BlockResult


class DraftInput(BaseModel):
    model_config = ConfigDict(extra="forbid")


class DraftOutput(BaseModel):
    written: bool


class DraftSettings(BaseModel):
    model_config = ConfigDict(extra="forbid")

    file_name: str = "draft.txt"


class WriteDraft(Block[DraftInput, DraftOutput]):
    name = "write_draft"
    input_model = DraftInput
    output_model = DraftOutput
    settings_model = DraftSettings

    def run(self, inputs: DraftInput, ctx: BlockContext) -> BlockResult[DraftOutput]:
        name = DraftSettings.model_validate(ctx.settings).file_name
        path = (
            ctx.outbox.write(name, "unapproved change notice") if ctx.outbox else None
        )
        return ctx.result(DraftOutput(written=path is not None))
