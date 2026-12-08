"""Build the manufacturing graph for downstream Gradient blocks."""

from pydantic import BaseModel

from contract.block import Block, BlockContext, BlockResult
from contract.graph import GraphFile
from contract.record import StoreEvent
from graph.builder import COLUMNS, build_graph


class BuildGraphInput(BaseModel):
    """The dataset directory comes from the runner context."""


class BuildGraph(Block[BuildGraphInput, GraphFile]):
    name = "build_manufacturing_graph"
    input_model = BuildGraphInput
    output_model = GraphFile

    def run(self, inputs: BuildGraphInput, ctx: BlockContext) -> BlockResult[GraphFile]:
        if ctx.data_dir is None:
            raise ValueError("build_manufacturing_graph requires a dataset directory")
        graph = build_graph(ctx.data_dir)
        ctx.note(
            f"Built manufacturing graph with {len(graph.nodes)} nodes and {len(graph.edges)} edges"
        )
        result = ctx.result(graph)
        result.record.reads.extend(
            StoreEvent(kind="read", target=filename)
            for filename in (*COLUMNS, "meta.json")
        )
        return result
