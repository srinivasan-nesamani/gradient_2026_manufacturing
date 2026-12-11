# Block 8 research: does the agent help?

Block 8 `choose_substitute` takes block 7's top choice per event. Block 7 can only
judge parts block 6 could read; parts it could not read are **unsure**, so a
cheaper correct part can be missed. With `use_agent` on, the agent reads the
unsure parts through id-only tools and proposes their spec fields; **code**
re-checks those fields with the hard-spec rule and re-ranks, and a self-check
refuses any substitute that is not code's top choice (required technique: agent
loop with stop conditions; also tracing and self-checking).

On generated data block 6's rules read every text (0 unsure on seeds 42, 7 and
14), so the agent can only confirm. The **hard test set** rewrites 20 spec texts
in phrasings the rules have never seen (facts unchanged, answer key still valid):

| variant | block 6 `specs` | block 8 `choose` | model |
|---|---|---|---|
| A | rules | code (no agent) | no |
| B | rules | agent, `agent_scope: all` | yes |
| C | rules | agent, `agent_scope: unclear` | yes |

Results, per event next to the answer key, agent tracing (time and cost per
step) and one block 4 -> 8 trace per example event:
[agent/results.md](agent/results.md).

## Run it (from the repo folder)

```bash
make data SEED=42 OUT=data/out/s42                       # if missing
uv run python -m research.block_8.agent.make_hard_data   # free -> data/out/s42_b8_hard

uv run python -m research.block_8.agent.measure_agent --variants A    # free
uv run --env-file .env python -m research.block_8.agent.measure_agent # A, B, C; model runs x2
```

`make_hard_data.py` takes `--src` (a fresh `make data` folder) and `--out`; it
copies `_key/` as files without opening it and asserts block 6's rules fail on
exactly the rewritten texts.

## See one event end to end

```bash
uv run python -m research.tools.show_run data/out/s42_b8_hard --event EV05     # free
```

## Files

| File | What it is | In git? |
|---|---|---|
| `agent/make_hard_data.py` | builds the hard test set from a `make data` folder | yes |
| `agent/measure_agent.py` | runs variants A/B/C, scores against the answer key | yes |
| `agent/results.md` | the numbers, per event, tracing, examples | yes |
| `data/out/s42_b8_hard/` | the hard test set (rebuild with the script) | no |
