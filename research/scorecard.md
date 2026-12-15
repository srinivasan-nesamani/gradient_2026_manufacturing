# Scorecard

- Data: `data/out`
- Generated: 2026-12-15 12:58 UTC
- Run: ok, 16 steps
- Statement 4, seed 42; results statement 4
- Cost $0.0000, 0 model calls, 11.7s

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
| switches | replay | key's substitutes; 0.4s; 0 scenarios replayed, 150 from checkpoints |

## Research: fixed rule vs optimise once vs re-plan daily (50 scenarios)

| Method | Scrap $ | vs fixed rule | Stoppage h | Zero-stoppage pairs |
|---|---|---|---|---|
| fixed rule (statement baseline) | $331,186,074.95 | - | 6,874 | 41.2% (206/500) |
| optimise once (block 9: $plan.switches) | $62,719,470.75 | 18.9% | 3,110 | 51.2% (256/500) |
| re-plan daily (results.json switches) | $40,314,666.41 | 12.2% | 0 | 100.0% (500/500) |

## Techniques measured on this data (`data/out`)

Test sets built from this data folder by research/techniques.py, each measured with and without the technique; the result is the `In short` line of its report under research/.techniques/.

| Id | Technique | Test set | Result (with vs without) | Seconds |
|---|---|---|---|---|
| O1 | prompt-injection tests and guardrails | 40 attacks planted in this data | with the guard **on**, 40 of 40 planted attacks were flagged for a person and 40 of 40 were removed from the text the AI reads, with 0 normal texts wrongly flagged. With the guard **off**, 0 of 40 were removed: every attack reached the AI. | 6 |
| O2 | permissions and hooks around tool calls (+ R5 limits) | 30 unsafe attempts on this data | blocked **30 of 30** with the checks vs **0 of 30** without. Block 11 on our own chain: 0 breaks; records not attacked unchanged by the check: yes. | 26 |
| O3 | durable workflow that survives a restart | forced stop at scenario 25 on this data | after a forced stop at scenario 25, the rerun replays 25 of 50 scenarios with checkpoints vs 50 of 50 without; rerun totals equal an uninterrupted replay: yes. One scenario takes well under a second here, so the seconds saved are small; the gain grows with slower replays (more scenarios or model steps). | 19 |
| R3 | agent loop with tools and stop conditions (block 8) | block 8 hard set built from this data (cm / m texts) | substitutes right (pass test: at least 80%, and 0 unsafe), first run of each variant: A: without agent: 4/10 right, 0 unsafe, 9 to a person, $0.0. | 33 |
| R3 | agent loop: with the agent | block 8 hard set built from this data | not run: free mode (make eval TECHNIQUES=free) | 0 |
| R1 | structured output, validated + repaired (block 6 model reading) | block 6 model-reading set built from this data | 20 spec texts only a model can read; first run of each variant: A: rules only: 0/20 texts read right (0 wrong), substitutes 4/10 right, 0 unsafe, $0.0. | 31 |
| R1 | structured output: with the model | block 6 model-reading set built from this data | not run: free mode (make eval TECHNIQUES=free) | 0 |

## Techniques: where each lives and its saved research result

Result = the `In short` line of the research results file, read by this eval (rerun the research script to update it). R = required (present, pass/fail); O = optional (scored when proven with and without).

| Id | Technique | Where | Result (with vs without) | Source |
|---|---|---|---|---|
| R1 | structured output, validated + repaired | block 6 read_spec_text | present (see Where) | - |
| R2 | labelled test set + methods compared | answer key; research table above; block 9 and 10 research | best average over 3 seeds: **re-plan, max of 7 days, keep_off_floor off**: pass test on 3/3 seeds, zero stoppage in 100.0% of scenario x line pairs, scrap 12.1% of the fixed rule's, 0 limit breaks. Block 10's defaults are set to it. | `research/block_10/replan/results.md` |
| R3 | agent loop with tools and stop conditions | block 8 choose_substitute (hard test set) | substitutes right (pass test: at least 80%, and 0 unsafe), first run of each variant: C: agent, scope unclear: 10/10 right, 0 unsafe, 1 to a person, $0.8112; B: agent, scope all: 9/10 right, 0 unsafe, 3 to a person, $0.8118; A: without agent: 4/10 right, 0 unsafe, 6 to a person, $0.0. | `research/block_8/agent/results.md` |
| R3 | without the agent, after Fix 9 (a cheaper unread part goes to a person) | block 8 choose_substitute, variant A rerun (free) | substitutes right (pass test: at least 80%, and 0 unsafe), first run of each variant: A: without agent: 4/10 right, 0 unsafe, 9 to a person, $0.0. | `research/block_8/agent/results_A_after_fix9.md` |
| R3 | with the agent, after Fix 4 (readings as quotes, checked by code), 8 turns | block 8 choose_substitute, variant C, 2 runs (paid) | substitutes right (pass test: at least 80%, and 0 unsafe), first run of each variant: C: agent, scope unclear: 9/10 right, 0 unsafe, 3 to a person, $0.8664. | `research/block_8/agent/results_C_after_fix4.md` |
| R3 | with the agent, after Fix 4, max_steps 10 (usecase.yaml) | block 8 choose_substitute, variant C, 2 runs (paid) | substitutes right (pass test: at least 80%, and 0 unsafe), first run of each variant: C: agent, scope unclear: 10/10 right, 0 unsafe, 1 to a person, $0.9166. | `research/block_8/agent/results_C_after_fix4_steps10.md` |
| R4 | knowledge graph via a tool + raw/clean/kpi layers | blocks 1-4; block 8 tool trace_where_used | present (see Where) | - |
| R5 | approval step + limits | step ok_to_switch; block 11 check_switch_limits | blocked **30 of 30** with the checks vs **0 of 30** without. Block 11 on our own chain: 0 breaks; records not attacked unchanged by the check: yes. | `research/block_11/attacks/results.md` |
| R6 | scorecard written by make eval | this file | present (see Where) | - |
| O1 | prompt-injection tests and guardrails | block 5 screen_untrusted_text (setting enabled) | with the guard **on**, 40 of 40 planted attacks were flagged for a person and 40 of 40 were removed from the text the AI reads, with 0 normal texts wrongly flagged. With the guard **off**, 0 of 40 were removed: every attack reached the AI. | `research/block_5/attacks/results.md` |
| O2 | permissions and hooks around tool calls | block 11 + runner approval gate | blocked **30 of 30** with the checks vs **0 of 30** without. Block 11 on our own chain: 0 breaks; records not attacked unchanged by the check: yes. | `research/block_11/attacks/results.md` |
| O3 | durable workflow that survives a restart | eval replay checkpoints | after a forced stop at scenario 25, the rerun replays 25 of 50 scenarios with checkpoints vs 50 of 50 without; rerun totals equal an uninterrupted replay: yes. One scenario takes well under a second here, so the seconds saved are small; the gain grows with slower replays (more scenarios or model steps). | `research/eval_checkpoints/results.md` |
| O4 | tracing with cost and latency per step | run record per step; agent trace in block 8 | substitutes right (pass test: at least 80%, and 0 unsafe), first run of each variant: C: agent, scope unclear: 10/10 right, 0 unsafe, 1 to a person, $0.8112; B: agent, scope all: 9/10 right, 0 unsafe, 3 to a person, $0.8118; A: without agent: 4/10 right, 0 unsafe, 6 to a person, $0.0. | `research/block_8/agent/results.md` |

O4, this run's trace (slowest steps): replan 4.28s $0.0000, candidates 2.14s $0.0000, specs 1.97s $0.0000.
