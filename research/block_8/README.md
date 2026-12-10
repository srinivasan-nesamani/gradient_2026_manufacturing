# Block 8 research: does the agent (and block 6's AI reader) help?

Block 8 `choose_substitute` takes block 7's top choice per event. Block 7 can only
judge parts block 6 could read; offline, the free-form spec texts stay unread and
those parts are **unsure**, so a cheaper correct part can be missed. This folder
compares three variants on the same data (required techniques: structured output
in block 6; agent loop + stop conditions in block 8):

| variant | block 6 `specs` | block 8 `choose` | cost (seed 42) |
|---|---|---|---|
| A | rules only | code | free |
| B | rules + model | code | ~$0.90 |
| C | rules + model | agent on unclear events | ~$0.90 + up to $0.10 per unclear event |

Results with a per-event table next to the answer key and one block 4 -> 8 trace
per example event: [agent/results.md](agent/results.md).

## Run it (from the repo folder)

```bash
# free baseline only
uv run python -m research.block_8.agent.measure_agent --variants A

# all three, model runs twice each (replies vary); set MODEL_BUDGET_USD=3 in .env
uv run --env-file .env python -m research.block_8.agent.measure_agent

# more seeds
uv run --env-file .env python -m research.block_8.agent.measure_agent \
    --data-dirs data/out/s42 data/out/s7
```

## See one event end to end

```bash
uv run python -m research.tools.show_run data/out/s42 --event EV05             # free
uv run --env-file .env python -m research.tools.show_run data/out/s42 --event EV05 --model
```

`--model` uses the settings in usecase/usecase.yaml (the model is used only where
those settings allow it).

## Files

| File | What it is | In git? |
|---|---|---|
| `agent/measure_agent.py` | runs variants A/B/C, scores against the answer key | yes |
| `agent/results.md` | the numbers, per event, examples, cost per step | yes |
