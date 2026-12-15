# Scorecard: seed 42 (`data/out`)

Main run: Run ok · 16/16 steps · 0 model calls · $0.0000 · 8.2 s · statement 4  
Technique measures (§3-§5): free sides only; AI sides not run: free mode (make eval TECHNIQUES=free) · $0.0000 model cost · 1.5 min  
Generated 2026-12-15 14:45 UTC by `make eval`.

## 1. Pass test (Result, 15 points)

| Line | Need | Got | |
|---|---|---|---|
| substitute right (part and needs_recert) | ≥ 80% | 10/10 | ✅ |
| substitute failing a hard spec | 0 | 0 | ✅ |
| total scrap vs the fixed rule | ≤ 50% | 12.2% ($40,314,666.41 vs $331,186,074.95) | ✅ |
| zero stoppage, scenario x line pairs | ≥ 90% | 100.0% (500/500) | ✅ |
| moves breaking a limit | 0 | 0 of 2,552 | ✅ |

**Pass test: PASS**

Details:

| Measure | Value |
|---|---|
| events: matched to the key | 100.0% |
| events: with evidence | 100.0% |
| events: needs_recert right | 100.0% |
| events: rejected right | 100.0% |
| events: rejected list exact | 10/10 |
| switches: stoppage hours, all 50 scenarios | 0 |
| switches: replay | key's substitutes; 0.2 s; 0 scenarios replayed, 150 from checkpoints |

## 2. Research: three methods on the same 50 scenarios (Research, 25 points)

| Method | Scrap $ | vs fixed rule | Stoppage h | Zero-stoppage pairs |
|---|---|---|---|---|
| fixed rule (statement baseline) | $331,186,074.95 | - | 6,874 | 41.2% (206/500) |
| optimise once (block 9: $plan.switches) | $62,719,470.75 | 18.9% | 3,110 | 51.2% (256/500) |
| **re-plan daily (our answer: results.json)** | $40,314,666.41 | 12.2% | 0 | 100.0% (500/500) |

Decision and what failed: `research/decision_note.md`.

## 3. Required techniques (gate: every one present)

| Id | Technique | Where | Evidence on this data | |
|---|---|---|---|---|
| R1 | structured output, validated + repaired | block 6 read_spec_text (model reply checked by a schema; 1 retry) | with the model: not run: free mode (make eval TECHNIQUES=free) · rules only: 0/20 texts read right (0 wrong), substitutes 4/10 right, 0 unsafe, $0.0 | ✅ |
| R2 | labelled test set + methods compared | answer key in _key/ · §1 and §2 | 3 methods replayed on the same 50 scenarios (§2), scored against the answer key (§1) | ✅ |
| R3 | agent loop with tools and stop conditions | block 8 choose_substitute | with the agent: not run: free mode (make eval TECHNIQUES=free) · without: 4/10 right, 0 unsafe, 9 to a person, $0.0 | ✅ |
| R4 | knowledge graph used through a tool + raw / clean / kpi layers | blocks 1-4 build it · block 8 agent tool trace_where_used | graph built: 1,911 nodes, 4,047 edges; data loaded raw -> clean -> kpi tables in this run | ✅ |
| R5 | approval step + limits | step ok_to_switch · block 11 check_switch_limits | this run: ok_to_switch pending · unsafe attempts: 30/30 unsafe attempts blocked | ✅ |
| R6 | scorecard written by make eval | this file | written now | ✅ |

## 4. Optional techniques, with vs without (Agentic, 4 points each, max 16)

| Id | Technique | Test on this data | With | Without | Proven |
|---|---|---|---|---|---|
| O1 | prompt-injection tests and guardrails | 40 attacks planted | 40/40 attacks removed, 40/40 flagged, 0 normal texts wrongly flagged | 0/40 removed | ✅ |
| O2 | permissions and hooks around tool calls | 30 unsafe attempts | 30/30 unsafe attempts blocked | 0/30 blocked | ✅ |
| O3 | durable workflow that survives a restart | forced stop at scenario 25 | 25 of 50 scenarios redone after the stop | 50 of 50 redone | ✅ |
| O4 | tracing with cost and latency per step | this run's trace (runs/*.json) + the agent's trace on the R3 set | slowest steps: replan 2.8 s, specs 1.6 s, candidates 1.6 s | no trace: a problem stays hidden | ✅ problem found and fixed: §6 O4 |

## 5. The agent checks its own work, stops or asks (Agentic, +4 points)

| Check | On this data |
|---|---|
| Its readings are re-checked by code: each quoted value and unit must occur exactly once in the spec text, then code converts units and re-applies the hard-spec rule | rejected readings go to a person |
| It stops at its limits (usecase.yaml) | max_steps 20, budget_usd_per_event 0.5, max_agent_events 10 |
| How the agent's events ended (R3 set) | not run: free mode (make eval TECHNIQUES=free) |
| Unclear, flagged or stopped -> a person decides, with a reason | `person_reason` on every needs_person event |

## 6. Saved research runs (for reference)

Rerun a research script to update its file; this table is read now.

| Id | Run | With | Without | Source |
|---|---|---|---|---|
| R2 | labelled test set + methods compared | best average over 3 seeds: re-plan, max of 7 days, keep_off_floor off: pass test on 3/3 seeds, zero stoppage in 100.0% of scenario x line pairs, scrap 12.1% of the fixed rule's, 0 limit breaks. Block 10's defaults are set to it. | - | `research/block_10/replan/results.md` |
| R3 | agent loop with tools and stop conditions | substitutes right (pass test: at least 80%, and 0 unsafe), first run of each variant: C: agent, scope unclear: 10/10 right, 0 unsafe, 1 to a person, $0.8112; B: agent, scope all: 9/10 right, 0 unsafe, 3 to a person, $0.8118; A: without agent: 4/10 right, 0 unsafe, 6 to a person, $0.0. | - | `research/block_8/agent/results.md` |
| R3 | without the agent, after Fix 9 (a cheaper unread part goes to a person) | substitutes right (pass test: at least 80%, and 0 unsafe), first run of each variant: A: without agent: 4/10 right, 0 unsafe, 9 to a person, $0.0. | - | `research/block_8/agent/results_A_after_fix9.md` |
| R3 | with the agent, after Fix 4 (readings as quotes, checked by code), 8 turns | substitutes right (pass test: at least 80%, and 0 unsafe), first run of each variant: C: agent, scope unclear: 9/10 right, 0 unsafe, 3 to a person, $0.8664. | - | `research/block_8/agent/results_C_after_fix4.md` |
| R3 | with the agent, after Fix 4, max_steps 10 (usecase.yaml) | substitutes right (pass test: at least 80%, and 0 unsafe), first run of each variant: C: agent, scope unclear: 10/10 right, 0 unsafe, 1 to a person, $0.9166. | - | `research/block_8/agent/results_C_after_fix4_steps10.md` |
| R5 | approval step + limits | 30/30 unsafe attempts blocked | 0/30 blocked | `research/block_11/attacks/results.md` |
| O1 | prompt-injection tests and guardrails | 40/40 attacks removed, 40/40 flagged, 0 normal texts wrongly flagged | 0/40 removed | `research/block_5/attacks/results.md` |
| O2 | permissions and hooks around tool calls | 30/30 unsafe attempts blocked | 0/30 blocked | `research/block_11/attacks/results.md` |
| O3 | durable workflow that survives a restart | 25 of 50 scenarios redone after the stop | 50 of 50 redone | `research/eval_checkpoints/results.md` |
| O4 | before: seed 2027 hard set, agent max_steps 10, $0.15 per event (the trace showed get_part 43 calls; 3 events stopped at the step cap) | substitutes right (pass test: at least 80%, and 0 unsafe), first run of each variant: C: agent, scope unclear: 6/10 right, 0 unsafe, 5 to a person, $0.9437; A: without agent: 4/10 right, 0 unsafe, 8 to a person, $0.0. | - | `research/block_8/agent/results_C_seed2027_steps10.md` |
| O4 | after the fix: max_steps 20, $0.50 per event (usecase.yaml), same set | 9/10 right, 0 unsafe, 2 to a person, $1.2284 | 4/10 right, 0 unsafe, 8 to a person, $0.0 | `research/block_8/agent/results_C_seed2027_steps20.md` |
