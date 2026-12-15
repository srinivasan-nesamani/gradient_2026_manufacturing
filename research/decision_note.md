# Decision note: Re-plan the switch point daily

Team: 4 | Vertical: Manufacturing, Statement 4 | 9 December 2026, updated 15 December 2026

## Question

When should each affected line switch to the substitute part, so that scrap of the old
part and production stoppage are both minimised, when demand and defects change every
day and suppliers can be late?

## Methods compared

All three are replayed over the same 50 scenarios by `research/simulator.py`, as the
judges do, with the same substitutes (the answer key's).

| Method | What it does |
|---|---|
| Fixed rule (statement baseline) | switch at the first batch on or after the notice date when usable old stock is at or below safety stock |
| Optimise once (block 9) | plan the best switch batch once, before day 1, from the schedule and stock |
| Re-plan daily (block 10) | every morning, move the switch point toward the new best batch: at most 3 batches a day, never before the substitute arrives, no peeking at future days |

## Results

Source: `research/scorecard.md`, written by `make eval`. Pass test: scrap at most 50%
of the fixed rule's, zero stoppage in at least 90% of scenario x line pairs, every
move within limits.

| Seed | Method | Scrap vs fixed rule | Stoppage h | Zero-stoppage pairs | Pass |
|---|---|---:|---:|---:|---|
| 42 | Optimise once | 18.9% | 3,110 | 51.2% | FAIL |
| 42 | **Re-plan daily** | **12.2%** | **0** | **100.0%** | **PASS** |
| 7 | Re-plan daily | 12.7% | 0 | 100.0% | PASS |
| 14 | Re-plan daily | 11.4% | 0 | 100.0% | PASS |
| 2027 (never used for tuning) | Optimise once | 20.6% | 3,620 | 54.9% | FAIL |
| 2027 (never used for tuning) | **Re-plan daily** | **11.7%** | **8** | **99.8%** | **PASS** |

Seeds 7 and 14: `research/block_10/replan/results.md`. Optimise once fails on every
seed (51-60% zero stoppage).

## Decision

**Re-plan daily (block 10), forecasting each line's use with the maximum of the last 7
days.** Ten re-plan settings were compared on 3 seeds and all pass. Mean forecasts give
slightly less scrap (about 11.0% vs 12.1%) but leave 53-58 stoppage hours; the maximum
of 7 days gives 0 stoppage hours on all 3 seeds. The statement's goal is no stoppage,
so we accept about 1 point more scrap for it. Block 10's defaults are set to this.

**Substitutes (stages 3-4), same runs:** 10/10 right, 0 failing a hard spec, on seeds
42 and 2027. The rules read every generated text, so the AI is not needed there; it
is measured on hard sets that `make eval` builds from any data folder:

| Test set (seed 2027) | Without AI | With AI |
|---|---|---|
| Block 6: 20 texts only a model can read | 0/20 read, substitutes 4/10 | 20/20 read, 0 wrong, substitutes 10/10, $0.09 |
| Block 8: 20 texts in cm / m | 4/10 right, 0 unsafe | 9/10 right, 0 unsafe, $1.23 |

The techniques and their with/without numbers are in the scorecard (§3-§6).

## What failed

- **Optimising once** fails the pass test on every seed: a plan made before day 1
  cannot follow daily changes in use, defects and delays. This is why re-plan daily
  was built.
- **Seed 2027: 8 stoppage hours** on one line in one scenario (549/550 pairs at zero).
  Still a pass; on seeds 42, 7 and 14 it was 0.
- **The agent ran out of steps (found through tracing).** On seed 2027's hard set, with
  10 steps and $0.15 per event, the agent got 6/10: the trace showed `get_part` called
  43 times and 3 events stopped at the step cap, 1 at the budget. We raised the limits
  to 20 steps and $0.50 per event (`usecase.yaml`): 9/10, 0 stops at a limit, $1.23 per
  run (`research/block_8/agent/results_C_seed2027_steps*.md`). All misses went to a
  person; none was unsafe.
- **Quotes cost steps.** Since 15 December the agent gives each number as exact quotes
  that code checks and converts (a misreading such as "4000 Nm" for "4000 newton
  centimetres" is refused). With 8 steps this fell from 10/10 to 9/10; more steps
  fixed it.
- **The agent on every event** (`agent_scope: all`) lost events to the step cap at the
  same cost (9/10 vs 10/10); the default is `unclear`.
- **Without the agent, a cheaper unreadable part was ignored** (EV05: a dearer wrong
  part with status ok). Now such an event goes to a person (4/10 right, 0 unsafe, 9 to
  a person), and every `needs_person` event carries a `person_reason`.
- **A test-set builder crashed on seed 7**: it wrote "o ring", which the injection
  screen flags. Found by running on a new seed; fixed.

## Known limits

- Block 6 reads lengths in mm only (generated data is always mm); other units go to
  block 8's agent, or to a person when the agent is off.
- Block 5 needs a closed word list, passed as settings; a fact in an unknown unit can be
  cut, and the part is then marked `possible_fact_lost`.
- Any screen flag keeps a part away from every AI: safe, but more work for a person.
- Shared tables (rating units, hard-spec rule) are copied into blocks 6, 7, 8, the
  generator and the checker; `tests/test_shared_copies.py` fails if they drift.
- One approval covers all events, as the statement asks; per-event approval is future
  work.
- Block 14 (`recommend_leftover_stock_reuse`) gives no recommendation on generated data:
  it needs transfer routes between plants, which the data does not have. Future scope.

## Label check (9 December)

Before the research, we checked that the generated labels are a reliable answer key.
All 100 candidates of seed 42 (60 structured, 40 free-form texts) were labelled
independently, with AI help, before the generator's labels were seen: **100% agreement,
0 mismatches**, $0. Decision: accept the generated labels as the reference. Evidence:
`research/hand_label_sheet.csv`, `research/results/hand_label_summary.json`,
`comparison_results.csv`, `mismatch_report.csv` (no rows). `research/tools/check_gen.py`
re-checks the key on every seed (37 checks pass on seed 2027).

## Open questions

- How does the agent behave with another model provider? Replies vary; we report 1-2
  runs per setting.
- Does the method hold on the mentor's dataset?
