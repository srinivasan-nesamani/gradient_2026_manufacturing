# Scorecard

- Data: `data\out`
- Generated: 2026-12-15 10:34 UTC
- Run: ok, 16 steps
- Statement 4, seed 410; results statement 4
- Cost $0.0000, 0 model calls, 35.3s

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
| switches | total scrap vs fixed rule | $42,544,683.87 vs $409,283,182.83 = 10.4% (pass: <= 50%) ok |
| switches | zero stoppage, scenario x line pairs | 600/600 = 100.0% (pass: >= 90%) |
| switches | stoppage hours (50 scenarios) | 0 |
| switches | moves within limits | 3239/3239 (0 broken; pass: 0) |
| switches | **pass test (switches)** | PASS |
| switches | replay | key's substitutes; 3.5s; 0 scenarios replayed, 150 from checkpoints |

## Research: fixed rule vs optimise once vs re-plan daily (50 scenarios)

| Method | Scrap $ | vs fixed rule | Stoppage h | Zero-stoppage pairs |
|---|---|---|---|---|
| fixed rule (statement baseline) | $409,283,182.83 | - | 7,412 | 49.5% (297/600) |
| optimise once (block 9: $plan.switches) | $72,252,216.54 | 17.7% | 4,142 | 52.2% (313/600) |
| re-plan daily (results.json switches) | $42,544,683.87 | 10.4% | 0 | 100.0% (600/600) |
