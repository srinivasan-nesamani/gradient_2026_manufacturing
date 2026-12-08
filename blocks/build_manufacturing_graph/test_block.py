import pytest

from blocks.build_manufacturing_graph.block import BuildGraph, BuildGraphInput
from contract.block import make_context


def test_builder_requires_a_runtime_dataset() -> None:
    with pytest.raises(ValueError, match="requires a dataset directory"):
        BuildGraph().run(BuildGraphInput(), make_context())
