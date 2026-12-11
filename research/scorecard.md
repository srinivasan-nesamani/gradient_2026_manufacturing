# Scorecard

- Data: `data/out/s42`
- Generated: 2026-12-10 16:43 UTC
- Run: ok, 15 steps
- Statement 4, seed 42; results statement 4
- Cost $0.0000, 0 model calls, 12.9s

| Record type | Measure | Value |
|---|---|---|
| events | coverage | 100.0% |
| events | with evidence | 100.0% |
| events | needs_recert accuracy | 100.0% |
| events | rejected accuracy | 100.0% |
| cutoffs | key only, not a results record (research on blocks 9-10) | - |
| events | substitute right (part_id AND needs_recert) | 10/10 (pass: >= 80%) |
| events | substitute failing a hard spec | 0 (pass: 0) |
| events | rejected list exact | 10/10 |
| events | **pass test (substitutes)** | PASS |
| switches | total scrap vs fixed rule | $40,314,666.41 vs $331,186,074.95 = 12.2% (pass: <= 50%) ok |
| switches | zero stoppage, scenario x line pairs | 500/500 = 100.0% (pass: >= 90%) |
| switches | stoppage hours (50 scenarios) | 0 |
| switches | moves within limits | 2552/2552 (0 broken; pass: 0) |
| switches | **pass test (switches)** | PASS |
| switches | replay | key's substitutes; 0.3s; 0 scenarios replayed, 150 from checkpoints |

## Research: fixed rule vs optimise once vs re-plan daily (50 scenarios)

| Method | Scrap $ | vs fixed rule | Stoppage h | Zero-stoppage pairs |
|---|---|---|---|---|
| fixed rule (statement baseline) | $331,186,074.95 | - | 6,874 | 41.2% (206/500) |
| optimise once (block 9: $plan.switches) | $62,719,470.75 | 18.9% | 3,110 | 51.2% (256/500) |
| re-plan daily (results.json switches) | $40,314,666.41 | 12.2% | 0 | 100.0% (500/500) |
