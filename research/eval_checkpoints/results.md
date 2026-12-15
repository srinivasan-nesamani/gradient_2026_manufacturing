# Durable eval replay: checkpoints vs none after a forced stop

**In short:** after a forced stop at scenario 25, the rerun replays 25 of 50 scenarios with checkpoints vs 50 of 50 without; rerun totals equal an uninterrupted replay: yes. One scenario takes well under a second here, so the seconds saved are small; the gain grows with slower replays (more scenarios or model steps).

**With:** 25 of 50 scenarios redone after the stop  
**Without:** 50 of 50 redone  

Made by `research/eval_checkpoints/measure_checkpoints.py`. To rerun (from the repo folder):

```bash
uv run python -m research.eval_checkpoints.measure_checkpoints
```

## What is being tested

Optional technique **durable workflow**, at eval level: research/eval.py replays results.json over 50 scenarios (research/simulator.py). With `Checkpoints`, each finished scenario is saved as a small JSON file (written atomically: tmp file, then rename); a rerun restores the saved ones and replays only the rest. `make eval` uses research/.checkpoints/; `python -m research.eval --no-checkpoint` turns it off.

Here: block 10's switches are replayed, stopped by a forced error after 25 scenarios (as a crash or Ctrl-C), then rerun in a fresh Replay. 3 repeats; times as min-max.

## Results

| data | replay | redone on rerun | restored | rerun s | total s (stop + rerun) | totals = uninterrupted |
|---|---|---|---|---|---|---|
| data/out/s42 | without | 50 of 50 | 0 | 0.20-0.22 | 0.37-0.41 | yes |
| data/out/s42 | with checkpoints | 25 of 50 | 25 | 0.17-0.19 | 0.34-0.36 | yes |
| data/out/s7 | without | 50 of 50 | 0 | 0.20-0.24 | 0.37-0.45 | yes |
| data/out/s7 | with checkpoints | 25 of 50 | 25 | 0.18-0.19 | 0.34-0.38 | yes |
| data/out/s14 | without | 50 of 50 | 0 | 0.19-0.20 | 0.33-0.38 | yes |
| data/out/s14 | with checkpoints | 25 of 50 | 25 | 0.16-0.17 | 0.32-0.33 | yes |

Full replay without a stop (cost of writing checkpoints):

| data | without checkpoints s | with checkpoints s |
|---|---|---|
| data/out/s42 | 0.21-0.23 | 0.21-0.23 |
| data/out/s7 | 0.23-0.25 | 0.23-0.24 |
| data/out/s14 | 0.20-0.23 | 0.22-0.23 |

## Limits

- The fingerprint (data files' names, sizes and mtimes, substitutes, plan) means a changed input is replayed again; it is not a content hash of the data, so a file rewritten with the same size and mtime would reuse old results (make data always changes the mtime).
- Replay seconds include loading the data (a new process would too).
