"""One layout for every research results.md (blocks 5, 6, 8, 9, 10, ...).

Every report reads the same way:

    # <title>
    **In short:** <one paragraph with the headline numbers>
    Made by <script>. To rerun: <commands>
    ## <sections the experiment adds, usually in this order>
       What is being tested · What is compared (where it is switched on/off) ·
       Results · Cost and time per step · Examples · Limits

    report = Report("Block 8 agent: with vs without", short="...",
                    script="research/block_8/agent/measure_agent.py",
                    rerun=["uv run --env-file .env python -m research.block_8.agent.measure_agent"])
    report.add("Results", md_table(["variant", "right"], rows))
    report.write(Path("research/block_8/agent/results.md"))
"""

from __future__ import annotations

from collections.abc import Sequence
from dataclasses import dataclass, field
from pathlib import Path


def md_table(headers: Sequence[str], rows: Sequence[Sequence[object]]) -> list[str]:
    """A Markdown table; cells are str()-ed and '|' is escaped."""

    def cell(value: object) -> str:
        return str(value).replace("|", "\\|").replace("\n", " ")

    return [
        "| " + " | ".join(headers) + " |",
        "|" + "---|" * len(headers),
        *("| " + " | ".join(cell(c) for c in row) + " |" for row in rows),
    ]


@dataclass
class Report:
    title: str
    short: str
    script: str
    rerun: list[str]
    sections: list[tuple[str, list[str]]] = field(default_factory=list)
    # Short headline numbers, one "**<name>:** <value>" line each under In short,
    # e.g. {"With": "40/40 removed", "Without": "0/40 removed"}. make eval's
    # scorecard reads them (research/techniques.py, read_facts).
    facts: dict[str, str] = field(default_factory=dict)

    def add(self, heading: str, lines: Sequence[str]) -> None:
        self.sections.append((heading, list(lines)))

    def text(self) -> str:
        lines = [
            f"# {self.title}",
            "",
            f"**In short:** {self.short}",
            "",
            *(f"**{name}:** {value}  " for name, value in self.facts.items()),
            *([""] if self.facts else []),
            f"Made by `{self.script}`. To rerun (from the repo folder):",
            "",
            "```bash",
            *self.rerun,
            "```",
            "",
        ]
        for heading, body in self.sections:
            lines += [f"## {heading}", "", *body, ""]
        return "\n".join(lines)

    def write(self, path: Path) -> Path:
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(self.text(), encoding="utf-8")
        return path
