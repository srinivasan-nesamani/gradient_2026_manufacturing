# Decision note: <one line: what you decided>

Team: <name>  |  Vertical: <vertical>  |  Date: <date>

## Question

What did you need to decide? One or two sentences, in the business's words.
Example: "Can a model tag review themes well enough to replace keyword rules?"

## Methods compared

| Method | How it works | Cost per run |
|---|---|---|
| A: <baseline> | <one line> | <$> |
| B: <candidate> | <one line> | <$> |

## Data

Seed(s), size, what is planted, what the decoys are. Link the answer key fields you
score against. Say if you also ran on another team's data.

## Results

From `research/scorecard.md` (`make eval DATA_DIR=...`).

| Measure | A | B |
|---|---|---|
| <main measure> | | |
| <second measure> | | |
| Cost (USD) | | |

## Decision

What you chose and why, in two or three sentences. Include the condition under
which you would choose differently (cost, data size, accuracy needed).

## What failed

What you tried that did not work, and what you learned from it. Failures are
useful to the next team; keep them.

## Open questions

What you would test next with another week.

## Simulator: copied, not shared

Blocks may not import each other, so the day-by-day switchover simulator has one
master, `blocks/_shared/sim.py`, which is copied byte for byte into
`blocks/plan_switchover/` and `blocks/replan_switchover/`.
`tests/test_sim_copies.py` fails if a copy differs from the master.

It matches the generator's own replay exactly on seed 42: the fixed rule in 50 of
50 scenarios, the cutoff plan in 50 of 50, and all 13 cutoffs are reproduced.

One deliberate difference: on-order stock arrives once per plant, as the
statement says. The generator adds it once per affected line. The two differ only
when two affected lines of one event share a plant, which the generator never
produces.
