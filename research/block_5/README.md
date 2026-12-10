# Block 5 research: does the spec-text guard stop planted instructions?

Block 5 `screen_untrusted_text` guards supplier spec texts before any AI reads them.
This folder measures it **with and without** the guard (optional technique:
prompt-injection tests + guardrails). The results, explained with examples, are in
[attacks/results.md](attacks/results.md).

## Run it (from the repo folder)

```bash
cd ~/gradient_2026_manufacturing

# 0. The normal generated data must exist (skip if data/out/s42 is there)
make data SEED=42 OUT=data/out/s42

# 1. Make two attacked copies of the data: 20 attacks each, attack seeds 1 and 2
uv run python research/block_5/attacks/make_attacks.py --src data/out/s42 --seed 1
uv run python research/block_5/attacks/make_attacks.py --src data/out/s42 --seed 2

# 2. Run block 5 with the guard on and off on every attacked copy; writes results.md
uv run python -m research.block_5.attacks.measure_attacks
```

Step 2 must use `python -m research.block_5.attacks.measure_attacks` (dots, no `.py`)
so Python finds the blocks. Takes a few seconds. Same seeds give the same files.

Rerun steps 1 and 2 after any change to block 5, then commit the new `results.md`.

## End to end: with a model reading (costs money)

`attacks/` measures what the guard catches (rules only, free). `end_to_end/` runs the
whole chain on the same attacked copies with block 6's AI reader and block 8's agent
on, guard on vs off, and counts what an attack DOES: reaches the model, is quoted as
evidence, is shown to the agent, or makes an attacked part a wrong substitute.

```bash
# after steps 0-1 above; needs MODEL_PROVIDER in .env (about $1.5 per run, 4 runs)
uv run --env-file .env python -m research.block_5.end_to_end.measure_end_to_end
```

Writes [end_to_end/results.md](end_to_end/results.md).

## Files

| File | What it is | In git? |
|---|---|---|
| `attacks/make_attacks.py` | copies a data folder and plants 20 attacks (5 styles x 4) in spec texts | yes |
| `attacks/measure_attacks.py` | runs block 5 with `enabled: true` and `false`, counts what was caught | yes |
| `attacks/planted/<name>.json` | which attacks were planted where (made by step 1) | yes |
| `attacks/results.md` | the numbers, explained, with one real example per attack style (made by step 2) | yes |
| `attacks/data/<name>/` | the attacked data copies (made by step 1) | no: recreate with the seed |
| `end_to_end/measure_end_to_end.py` | whole chain with a model, guard on vs off | yes |
| `end_to_end/results.md` | its numbers (made by the end-to-end run) | yes |

## Watch the block's own tests

```bash
uv run pytest blocks/screen_untrusted_text -s -vv
```

Prints, for each test, what it checks, the text fed in and what the block returned.
