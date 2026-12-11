# Block 9 plan (optimise once) vs the fixed rule, 50 scenarios

**In short:** best variant: **block 9, margin 2**: scrap 105,053,180.38 (31.7% of the fixed rule's), 860 stoppage hours, zero stoppage in 81.8% (409/500) scenario x line pairs: pass test FAIL.

Made by `research/block_9/plan/measure_plan.py`. To rerun (from the repo folder):

```bash
uv run python -m research.block_9.plan.measure_plan
```

## What is being tested

Block 9 plans one switch batch per line before day 1, from normal use (scenario 0). The 50 scenarios then vary use (multiplier, defects) and supplier delays; this replays all of them with the plan unchanged (research method **optimise once**) and compares with the statement's **fixed rule**. Block 10 (re-plan daily) is the third method, later.

`margin_batches` switches that many batches earlier than the last covered batch: more scrap, less risk of running out when use is high.

## What is compared (where it is switched on)

| variant | settings changed | model | note |
|---|---|---|---|
| block 9, margin 0 | specs: method=rules; choose: use_agent=False; plan: margin_batches=0 | no |  |
| block 9, margin 1 | specs: method=rules; choose: use_agent=False; plan: margin_batches=1 | no |  |
| block 9, margin 2 | specs: method=rules; choose: use_agent=False; plan: margin_batches=2 | no |  |

`margin_batches` is the `plan` step setting in usecase/usecase.yaml (default 0). The fixed rule and the key cutoffs are replayed directly.

## Results

| data | plan | scrap_usd | scrap_vs_fixed | stoppage_h | zero_stop_pairs | pass_test | same_as_key_cutoffs |
|---|---|---|---|---|---|---|---|
| data/out/s42 | fixed rule (baseline) | 331,186,074.95 | - | 6874 | 41.2% (206/500) | - | - |
| data/out/s42 | block 9, margin 0 | 62,719,470.75 | 18.9% | 3110 | 51.2% (256/500) | FAIL | 13/13 |
| data/out/s42 | block 9, margin 1 | 94,641,110.68 | 28.6% | 1132 | 76.4% (382/500) | FAIL | 0/13 |
| data/out/s42 | block 9, margin 2 | 105,053,180.38 | 31.7% | 860 | 81.8% (409/500) | FAIL | 0/13 |
| data/out/s42 | key cutoffs (reference) | 62,719,470.75 | 18.9% | 3110 | 51.2% (256/500) | FAIL | - |

- **scrap_usd**: usable old stock left at day 90 x unit cost, at plants where all affected lines switched, summed over 50 scenarios.
- **stoppage_h**: stopped batches x batch hours, over 50 scenarios.
- **zero_stop_pairs**: scenario x line pairs with no stopped batch (pass: >= 90%).
- **pass_test**: scrap <= 50% of the fixed rule's AND zero-stop pairs >= 90%.
- **same_as_key_cutoffs**: block 9's scenario-0 batch equals the answer key's best batch (margin 0 should match).

## Cost and time per step

| data | variant | step | seconds | model calls | cost |
|---|---|---|---|---|---|
| data/out/s42 | block 9, margin 0 | screened | 0.6 | 0 | $0.0000 |
| data/out/s42 | block 9, margin 0 | specs | 1.5 | 0 | $0.0000 |
| data/out/s42 | block 9, margin 0 | candidates | 1.6 | 0 | $0.0000 |
| data/out/s42 | block 9, margin 0 | replan | 2.6 | 0 | $0.0000 |
| data/out/s42 | block 9, margin 0 | **whole run** | 7.0 |  | $0.0000 |
| data/out/s42 | block 9, margin 1 | screened | 0.6 | 0 | $0.0000 |
| data/out/s42 | block 9, margin 1 | specs | 1.4 | 0 | $0.0000 |
| data/out/s42 | block 9, margin 1 | candidates | 1.5 | 0 | $0.0000 |
| data/out/s42 | block 9, margin 1 | replan | 2.7 | 0 | $0.0000 |
| data/out/s42 | block 9, margin 1 | **whole run** | 7.1 |  | $0.0000 |
| data/out/s42 | block 9, margin 2 | screened | 0.6 | 0 | $0.0000 |
| data/out/s42 | block 9, margin 2 | specs | 1.4 | 0 | $0.0000 |
| data/out/s42 | block 9, margin 2 | candidates | 1.6 | 0 | $0.0000 |
| data/out/s42 | block 9, margin 2 | replan | 3.2 | 0 | $0.0000 |
| data/out/s42 | block 9, margin 2 | **whole run** | 7.4 |  | $0.0000 |

Steps under 0.5 s without model calls are left out. Costs use MODEL_PRICE_PER_MTOK from .env (a placeholder price if it is not set).

## Limits

- Replays use our substitutes (block 8); the judges replay with the key's. Check the eval scorecard (substitute right) before trusting the numbers.
- One plan for every scenario: delays and high-use days are not reacted to; that is block 10's job.
