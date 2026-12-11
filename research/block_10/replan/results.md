# Re-plan daily (block 10) vs optimise once vs the fixed rule, 50 scenarios

**In short:** best average over 3 seeds: **re-plan, max of 7 days, keep_off_floor off**: pass test on 3/3 seeds, zero stoppage in 100.0% of scenario x line pairs, scrap 12.1% of the fixed rule's, 0 limit breaks. Block 10's defaults are set to it.

Made by `research/block_10/replan/measure_replan.py`. To rerun (from the repo folder):

```bash
uv run python -m research.block_10.replan.measure_replan
```

## What is being tested

The statement's research question: **fixed rule** vs **optimise once** (block 9: one plan from normal use, kept in every scenario) vs **re-plan daily** (block 10: each morning, from the rows dated before that day and the delay from its expected arrival date on, move the switch point toward the new best batch by <= 3 batches).

Block 10 levers: `forecast_days` (0 = normal use), `forecast_stat` (mean / max of those days), `keep_off_floor` (ties at the first allowed batch go to the latest equally good batch).

## What is compared (where it is switched on)

| variant | settings changed | model | note |
|---|---|---|---|
| re-plan, normal use, keep_off_floor off | specs: method=rules; choose: use_agent=False; replan: forecast_days=0, forecast_stat=mean, keep_off_floor=False | no |  |
| re-plan, normal use, keep_off_floor on | specs: method=rules; choose: use_agent=False; replan: forecast_days=0, forecast_stat=mean, keep_off_floor=True | no |  |
| re-plan, mean of 3 days, keep_off_floor off | specs: method=rules; choose: use_agent=False; replan: forecast_days=3, forecast_stat=mean, keep_off_floor=False | no |  |
| re-plan, mean of 3 days, keep_off_floor on | specs: method=rules; choose: use_agent=False; replan: forecast_days=3, forecast_stat=mean, keep_off_floor=True | no |  |
| re-plan, max of 3 days, keep_off_floor off | specs: method=rules; choose: use_agent=False; replan: forecast_days=3, forecast_stat=max, keep_off_floor=False | no |  |
| re-plan, max of 3 days, keep_off_floor on | specs: method=rules; choose: use_agent=False; replan: forecast_days=3, forecast_stat=max, keep_off_floor=True | no |  |
| re-plan, mean of 7 days, keep_off_floor off | specs: method=rules; choose: use_agent=False; replan: forecast_days=7, forecast_stat=mean, keep_off_floor=False | no |  |
| re-plan, mean of 7 days, keep_off_floor on | specs: method=rules; choose: use_agent=False; replan: forecast_days=7, forecast_stat=mean, keep_off_floor=True | no |  |
| re-plan, max of 7 days, keep_off_floor off | specs: method=rules; choose: use_agent=False; replan: forecast_days=7, forecast_stat=max, keep_off_floor=False | no |  |
| re-plan, max of 7 days, keep_off_floor on | specs: method=rules; choose: use_agent=False; replan: forecast_days=7, forecast_stat=max, keep_off_floor=True | no |  |

Settings of the `replan` step in usecase/usecase.yaml. The fixed rule and optimise once are replayed from the same runs.

## Average over the seeds (ranked; the first one is the default)

| variant | pass test | zero-stop pairs | scrap vs fixed | stoppage h | limit breaks | scenario-0 moves | block 10 run s |
|---|---|---|---|---|---|---|---|
| re-plan, max of 7 days, keep_off_floor off | 3/3 | 100.0% | 12.1% | 0 | 0 | 0 | 3.7 |
| re-plan, max of 3 days, keep_off_floor off | 3/3 | 99.8% | 11.6% | 7 | 0 | 0 | 5.1 |
| re-plan, mean of 3 days, keep_off_floor off | 3/3 | 98.8% | 11.0% | 56 | 0 | 0 | 4.7 |
| re-plan, mean of 7 days, keep_off_floor off | 3/3 | 98.8% | 11.0% | 53 | 0 | 0 | 4.3 |
| re-plan, normal use, keep_off_floor off | 3/3 | 93.2% | 11.6% | 341 | 0 | 0 | 2.2 |
| re-plan, max of 7 days, keep_off_floor on | 3/3 | 100.0% | 12.1% | 0 | 0 | 3 | 3.6 |
| re-plan, max of 3 days, keep_off_floor on | 3/3 | 99.7% | 11.5% | 11 | 0 | 3 | 4.6 |
| re-plan, mean of 3 days, keep_off_floor on | 3/3 | 98.7% | 11.0% | 58 | 0 | 3 | 5.6 |
| re-plan, mean of 7 days, keep_off_floor on | 3/3 | 98.7% | 11.0% | 55 | 0 | 3 | 4.5 |
| re-plan, normal use, keep_off_floor on | 3/3 | 93.2% | 11.6% | 341 | 0 | 3 | 2.4 |

## Results per seed

| data | method | scrap_usd | scrap_vs_fixed | stoppage_h | zero_stop_pairs | pass_test | moves | limit_breaks | s0_moves | run_s | per_scenario_s |
|---|---|---|---|---|---|---|---|---|---|---|---|
| data/out/s42 | fixed rule (baseline) | 331,186,074.95 | - | 6874 | 41.2% (206/500) | - | - | - | - | - | - |
| data/out/s42 | optimise once (block 9, margin 0) | 62,719,470.75 | 18.9% | 3110 | 51.2% (256/500) | FAIL | - | - | - | - | - |
| data/out/s42 | re-plan, normal use, keep_off_floor off | 37,608,765.46 | 11.4% | 374 | 92.2% (461/500) | PASS | 988 | 0 | 0 | 2.0 | 0.02 |
| data/out/s42 | re-plan, normal use, keep_off_floor on | 37,608,765.46 | 11.4% | 374 | 92.2% (461/500) | PASS | 990 | 0 | 0 | 2.1 | 0.02 |
| data/out/s42 | re-plan, mean of 3 days, keep_off_floor off | 36,086,741.77 | 10.9% | 88 | 98.2% (491/500) | PASS | 3325 | 0 | 0 | 4.2 | 0.05 |
| data/out/s42 | re-plan, mean of 3 days, keep_off_floor on | 36,086,741.77 | 10.9% | 94 | 98.0% (490/500) | PASS | 3285 | 0 | 0 | 4.5 | 0.05 |
| data/out/s42 | re-plan, max of 3 days, keep_off_floor off | 38,617,695.76 | 11.7% | 8 | 99.8% (499/500) | PASS | 3707 | 0 | 0 | 4.1 | 0.04 |
| data/out/s42 | re-plan, max of 3 days, keep_off_floor on | 38,259,822.88 | 11.6% | 20 | 99.6% (498/500) | PASS | 3613 | 0 | 0 | 3.9 | 0.04 |
| data/out/s42 | re-plan, mean of 7 days, keep_off_floor off | 36,071,002.07 | 10.9% | 66 | 98.6% (493/500) | PASS | 2164 | 0 | 0 | 3.9 | 0.05 |
| data/out/s42 | re-plan, mean of 7 days, keep_off_floor on | 36,071,002.07 | 10.9% | 72 | 98.4% (492/500) | PASS | 2138 | 0 | 0 | 4.0 | 0.05 |
| data/out/s42 | re-plan, max of 7 days, keep_off_floor off | 40,314,666.41 | 12.2% | 0 | 100.0% (500/500) | PASS | 2552 | 0 | 0 | 3.9 | 0.04 |
| data/out/s42 | re-plan, max of 7 days, keep_off_floor on | 40,314,666.41 | 12.2% | 0 | 100.0% (500/500) | PASS | 2478 | 0 | 0 | 3.4 | 0.04 |
| data/out/s7 | fixed rule (baseline) | 1,944,183,989.36 | - | 15594 | 35.7% (214/600) | - | - | - | - | - | - |
| data/out/s7 | optimise once (block 9, margin 0) | 369,756,548.06 | 19.0% | 4674 | 54.3% (326/600) | FAIL | - | - | - | - | - |
| data/out/s7 | re-plan, normal use, keep_off_floor off | 240,689,249.27 | 12.4% | 418 | 93.5% (561/600) | PASS | 1350 | 0 | 0 | 2.4 | 0.03 |
| data/out/s7 | re-plan, normal use, keep_off_floor on | 240,689,249.27 | 12.4% | 418 | 93.5% (561/600) | PASS | 1356 | 0 | 0 | 2.8 | 0.03 |
| data/out/s7 | re-plan, mean of 3 days, keep_off_floor off | 222,074,441.03 | 11.4% | 58 | 98.8% (593/600) | PASS | 4234 | 0 | 0 | 5.3 | 0.06 |
| data/out/s7 | re-plan, mean of 3 days, keep_off_floor on | 222,074,441.03 | 11.4% | 58 | 98.8% (593/600) | PASS | 4194 | 0 | 0 | 7.1 | 0.08 |
| data/out/s7 | re-plan, max of 3 days, keep_off_floor off | 231,101,163.12 | 11.9% | 6 | 99.8% (599/600) | PASS | 4425 | 0 | 0 | 6.8 | 0.07 |
| data/out/s7 | re-plan, max of 3 days, keep_off_floor on | 231,101,163.12 | 11.9% | 6 | 99.8% (599/600) | PASS | 4387 | 0 | 0 | 5.8 | 0.06 |
| data/out/s7 | re-plan, mean of 7 days, keep_off_floor off | 220,757,247.47 | 11.4% | 62 | 98.7% (592/600) | PASS | 2824 | 0 | 0 | 4.9 | 0.06 |
| data/out/s7 | re-plan, mean of 7 days, keep_off_floor on | 220,757,247.47 | 11.4% | 62 | 98.7% (592/600) | PASS | 2798 | 0 | 0 | 5.6 | 0.07 |
| data/out/s7 | re-plan, max of 7 days, keep_off_floor off | 246,594,936.45 | 12.7% | 0 | 100.0% (600/600) | PASS | 3083 | 0 | 0 | 4.0 | 0.04 |
| data/out/s7 | re-plan, max of 7 days, keep_off_floor on | 246,594,936.45 | 12.7% | 0 | 100.0% (600/600) | PASS | 3041 | 0 | 0 | 4.0 | 0.04 |
| data/out/s14 | fixed rule (baseline) | 414,069,922.13 | - | 8600 | 43.8% (219/500) | - | - | - | - | - | - |
| data/out/s14 | optimise once (block 9, margin 0) | 76,405,886.74 | 18.5% | 2972 | 60.0% (300/500) | FAIL | - | - | - | - | - |
| data/out/s14 | re-plan, normal use, keep_off_floor off | 46,386,003.30 | 11.2% | 232 | 94.0% (470/500) | PASS | 1222 | 0 | 0 | 2.1 | 0.02 |
| data/out/s14 | re-plan, normal use, keep_off_floor on | 46,386,003.30 | 11.2% | 232 | 94.0% (470/500) | PASS | 1363 | 0 | 3 | 2.2 | 0.02 |
| data/out/s14 | re-plan, mean of 3 days, keep_off_floor off | 44,648,746.20 | 10.8% | 22 | 99.4% (497/500) | PASS | 4086 | 0 | 0 | 4.5 | 0.05 |
| data/out/s14 | re-plan, mean of 3 days, keep_off_floor on | 44,648,746.20 | 10.8% | 22 | 99.4% (497/500) | PASS | 4143 | 0 | 3 | 5.1 | 0.06 |
| data/out/s14 | re-plan, max of 3 days, keep_off_floor off | 46,290,366.11 | 11.2% | 6 | 99.8% (499/500) | PASS | 4210 | 0 | 0 | 4.3 | 0.04 |
| data/out/s14 | re-plan, max of 3 days, keep_off_floor on | 46,290,366.11 | 11.2% | 6 | 99.8% (499/500) | PASS | 4284 | 0 | 3 | 4.2 | 0.04 |
| data/out/s14 | re-plan, mean of 7 days, keep_off_floor off | 44,524,531.08 | 10.8% | 30 | 99.0% (495/500) | PASS | 2712 | 0 | 0 | 4.0 | 0.05 |
| data/out/s14 | re-plan, mean of 7 days, keep_off_floor on | 44,524,531.08 | 10.8% | 30 | 99.0% (495/500) | PASS | 2798 | 0 | 3 | 3.9 | 0.05 |
| data/out/s14 | re-plan, max of 7 days, keep_off_floor off | 47,172,685.69 | 11.4% | 0 | 100.0% (500/500) | PASS | 2963 | 0 | 0 | 3.3 | 0.03 |
| data/out/s14 | re-plan, max of 7 days, keep_off_floor on | 47,046,357.46 | 11.4% | 0 | 100.0% (500/500) | PASS | 3054 | 0 | 3 | 3.3 | 0.03 |

- **scrap_usd / stoppage_h / zero_stop_pairs / pass_test**: as in research/block_9/plan/results.md (pass: scrap <= 50% of the fixed rule's AND >= 90% zero-stop pairs).
- **moves**: all recorded moves over 50 scenarios; **s0_moves**: in scenario 0 (normal use; should be 0).
- **limit_breaks**: moves breaking a statement limit, found by this script's own check (research/simulator.py check_moves), not the block's.
- **run_s / per_scenario_s**: block 10's own run time.

## Limits

- Replays and limit checks use our substitutes (block 8); the judges use the key's (same when block 8 is right: see the eval scorecard).
- Defaults are tuned on seeds 42, 7 and 14, the judges use other seeds.
- `keep_off_floor` on moves in scenario 0 where block 9's plan sits on the first allowed batch only by a tie (normal use, nothing new known): ranked below the same variant with it off, which DESIGN asks for (scenario 0 needs no moves).
