# Research: how experiments are laid out

One folder per block, one sub-folder per experiment, the same shape every time:

```
research/block_<N>/README.md                 what is measured, how to run it, files
research/block_<N>/<experiment>/measure_*.py the script (run with python -m, from the repo folder)
research/block_<N>/<experiment>/results.md   its output, committed (the evidence for the scorecard)
research/block_<N>/<experiment>/data/        generated inputs, git-ignored (recreate with a seed)
```

Shared tools (research may share code; blocks may not):

| Tool | Use it for |
|---|---|
| `tools/with_without.py` | run the use case under several variants (settings overrides per step), repeat model variants, collect metrics; tables for variants, results (mean (min-max)), and cost / time per step (tracing) |
| `tools/report.py` | the one results.md layout: In short · rerun commands · what is tested · what is compared · results · cost and time · examples · limits |
| `tools/statement4_scores.py` | pass-test measures vs the answer key (substitute right, unsafe, rejected); blocks 9-11 add switches measures here |
| `tools/lineage.py` | follow one event through blocks 4 -> 5 -> 6 -> 7 -> 8 (used in reports and by show_run --event) |
| `tools/show_run.py` | print step outputs, or one event's lineage, from one run |
| `tools/check_gen.py` | independent check of the data generator |

Experiments now:

| Block | Experiment | Technique | Cost |
|---|---|---|---|
| 5 | `block_5/attacks/` guard on/off, rules only | prompt-injection guard (optional) | free |
| 5 | `block_5/end_to_end/` guard on/off with AI reading and agent on | same, end to end | ~$6 |
| 6, 8 | `block_8/agent/` A rules+code · B AI reading · C AI reading + agent | structured output, agent loop (required) | ~$6 for 2 repeats |
| all | cost / time per step in every report above | tracing (optional) | - |

Next: blocks 9-10, research question (fixed rule vs optimise once vs re-plan daily
over the 50 scenarios, scrap value and stoppage hours): one `Variant` per method,
several seeds in `data_dirs`, a metrics function from the block outputs; the
answer key's `cutoffs` is the scenario-0 reference.

Model runs: `uv run --env-file .env ...`; each run has its own MODEL_BUDGET_USD;
model variants run `--repeats` times and report the spread (AGENTS §3).
