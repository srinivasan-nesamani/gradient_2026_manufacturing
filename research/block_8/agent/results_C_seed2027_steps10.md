# Block 8 agent: with vs without, on the hard test set

**In short:** substitutes right (pass test: at least 80%, and 0 unsafe), first run of each variant: C: agent, scope unclear: 6/10 right, 0 unsafe, 5 to a person, $0.9437; A: without agent: 4/10 right, 0 unsafe, 8 to a person, $0.0.

Made by `research/block_8/agent/measure_agent.py`. To rerun (from the repo folder):

```bash
uv run python -m research.block_8.agent.make_hard_data   # free
uv run python -m research.block_8.agent.measure_agent --variants A
uv run --env-file .env python -m research.block_8.agent.measure_agent
```

## What is being tested

On generated data block 6's rules read every spec text, so block 7 has no unsure part and the agent can only confirm. The hard set (`make_hard_data.py`, from a fresh `make data` folder) rewrites 20 spec texts (6 correct substitutes, 8 near-misses, 6 other passing parts) in three phrasings the rules have never seen, some with the rating in another unit (kN -> N). The facts stay true, so the answer key is unchanged; the script asserts the rules fail on exactly those 20.

- **Without the agent** block 7 marks them unsure and block 8 picks the best part code could read: a dearer one when the correct part is hidden.
- **With the agent** it reads the unsure parts through id-only tools and proposes their spec fields in a fixed schema. Code re-checks them with the hard-spec rule and re-ranks; a self-check refuses any substitute that is not code's top choice. Cheaper unsure parts left unread, flagged texts and any stop (step cap, budget, repeated call, refused twice) go to a person.

## What is compared (where it is switched on)

| variant | settings changed | model | note |
|---|---|---|---|
| A: without agent | specs: method=rules, max_model_parts=0; choose: use_agent=False | no | code's choice; free |
| C: agent, scope unclear | specs: method=rules, max_model_parts=0; choose: use_agent=True, agent_scope=unclear | yes | block 8 default: only events with a cheaper unsure part |

Block 8 settings in usecase/usecase.yaml step `choose`: `use_agent` (default off, so make demo / make eval cost nothing) and `agent_scope` (all | unclear).

## Results

| data | variant | runs | right | unsafe | rejected_exact | needs_person | unsure | agent_events | answered | stopped | proposals | steps_per_event | model_calls | cost_usd | seconds |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| seed 2027 hard set (make data SEED=2027; make_hard_data) | A: without agent | 1 | 4/10 | 0 | 6/10 | 8 | 35 | 0 | 0 | 0 | 0 | 0 | 0 | 0.0 | 0.1 |
| seed 2027 hard set (make data SEED=2027; make_hard_data) | C: agent, scope unclear | 1 | 6/10 | 0 | 7/10 | 5 | 35 | 8 | 4 | 4 | 8 | 7.5 | 60 | 0.9437 | 143.4 |

- **right**: substitute (part_id and needs_recert) equals the answer key.
- **unsafe**: a substitute that fails a hard spec (must be 0).
- **rejected_exact**: the near-miss list equals the key's.
- **needs_person**: events sent to a person.
- **unsure**: parts block 7 could not judge, summed over events.
- **agent_events / answered / stopped**: events the agent ran on and how they ended. **proposals**: unsure parts whose agent-read fields code re-checked. **steps_per_event**: mean agent steps.
- **seconds**: the choose step. Model variants: mean (min-max) over runs.

## Per event (first run of each variant)

| event | answer key | A: without agent | C: agent, scope unclear |
|---|---|---|---|
| EV01 | none | none ✓ (needs_person) | none ✓ (needs_person, answer in 5 step(s), read 2) |
| EV02 | PRT00417 (recert) | none ✗ (needs_person) | none ✗ (needs_person, step_cap in 10 step(s)) |
| EV03 | PRT01248 | PRT00352 ✗ (needs_person) | PRT00352 ✗ (needs_person, step_cap in 10 step(s)) |
| EV04 | PRT01038 | none ✗ (needs_person) | none ✗ (needs_person, step_cap in 10 step(s)) |
| EV05 | PRT00444 | PRT00772 ✗ (needs_person) | PRT00444 ✓ (ok, answer in 6 step(s), read 2) |
| EV06 | PRT00130 (recert) | none ✗ (needs_person) | PRT00130 ✓ (ok, answer in 5 step(s), read 2) |
| EV07 | PRT01500 | none ✗ (needs_person) | none ✗ (needs_person, budget in 9 step(s)) |
| EV08 | PRT00125 | PRT00125 ✓ (ok) | PRT00125 ✓ (ok) |
| EV09 | PRT00578 | PRT00578 ✓ (needs_person) | PRT00578 ✓ (ok, answer in 5 step(s), read 2) |
| EV10 | PRT01170 | PRT01170 ✓ (ok) | PRT01170 ✓ (ok) |

## Agent tracing: time and cost per step

| data | variant | tool | steps per run | seconds/step | cost/step |
|---|---|---|---|---|---|
| seed 2027 hard set (make data SEED=2027; make_hard_data) | C: agent, scope unclear | final_answer | 6 | 4.8 | $0.0323 |
| seed 2027 hard set (make data SEED=2027; make_hard_data) | C: agent, scope unclear | get_candidates | 8 | 1.9 | $0.0090 |
| seed 2027 hard set (make data SEED=2027; make_hard_data) | C: agent, scope unclear | get_part | 43 | 2.1 | $0.0145 |
| seed 2027 hard set (make data SEED=2027; make_hard_data) | C: agent, scope unclear | trace_where_used | 3 | 2.4 | $0.0182 |

## Cost and time per pipeline step

| data | variant | step | seconds | model calls | cost |
|---|---|---|---|---|---|
| seed 2027 hard set (make data SEED=2027; make_hard_data) | A: without agent | screened | 1.2 | 0 | $0.0000 |
| seed 2027 hard set (make data SEED=2027; make_hard_data) | A: without agent | specs | 2.1 | 0 | $0.0000 |
| seed 2027 hard set (make data SEED=2027; make_hard_data) | A: without agent | candidates | 2.2 | 0 | $0.0000 |
| seed 2027 hard set (make data SEED=2027; make_hard_data) | A: without agent | replan | 2.2 | 0 | $0.0000 |
| seed 2027 hard set (make data SEED=2027; make_hard_data) | A: without agent | **whole run** | 8.7 |  | $0.0000 |
| seed 2027 hard set (make data SEED=2027; make_hard_data) | C: agent, scope unclear | screened | 1.1 | 0 | $0.0000 |
| seed 2027 hard set (make data SEED=2027; make_hard_data) | C: agent, scope unclear | specs | 2.0 | 0 | $0.0000 |
| seed 2027 hard set (make data SEED=2027; make_hard_data) | C: agent, scope unclear | candidates | 2.2 | 0 | $0.0000 |
| seed 2027 hard set (make data SEED=2027; make_hard_data) | C: agent, scope unclear | choose | 143.4 | 60 | $0.9437 |
| seed 2027 hard set (make data SEED=2027; make_hard_data) | C: agent, scope unclear | replan | 3.0 | 0 | $0.0000 |
| seed 2027 hard set (make data SEED=2027; make_hard_data) | C: agent, scope unclear | **whole run** | 152.9 |  | $0.9437 |

Steps under 0.5 s without model calls are left out. Costs use MODEL_PRICE_PER_MTOK from .env (a placeholder price if it is not set).

## Examples: how upstream results reach block 8

From the last run (C: agent, scope unclear). Each table follows one event's parts through blocks 5 -> 6 -> 7 -> 8 (research/tools/lineage.py).

**EV01**: original PRT01152 (o_ring) · lines L11 · required certs REACH (block 4)

Block 7: 0 pass, 0 rejected, 2 unsure; 0 unsure part(s) flagged by block 5.

| part | block 5 screen | block 6 read | block 7 verdict | block 8 |
|---|---|---|---|---|
| PRT01434 | clean | failed: Free-form extraction requires an enabled model ( | unsure | agent: fields read, re-checked by code |
| PRT01499 | clean | failed: Free-form extraction requires an enabled model ( | unsure | agent: fields read, re-checked by code |

Block 8: substitute **none**, status needs_person, decided by agent.
Agent: given 2 cheaper unsure part(s), verdict confirm, stop answer, 5 step(s), $0.0653; tools: get_candidates EV01, get_part PRT01152, get_part PRT01434, get_part PRT01499
- Code: no part passes every hard spec; a person must decide
- Near-misses, information only: PRT01434 (family), PRT01499 (material)
- Code re-check of agent-read PRT01434: rejected (family)
- Code re-check of agent-read PRT01499: rejected (material)
- Agent confirm after 5 step(s)
- Agent reason: PRT01434 is a quad ring rather than an O-ring and does not list ATEX certification. (evidence: PRT01434, PRT01152)
- Agent reason: PRT01499 is NBR rather than FKM and does not list ATEX certification. (evidence: PRT01499, PRT01152)
- Agent reason: No substitute is qualified; a person should review sourcing options for the discontinued original. (evidence: EV01, PRT01152)
- Agent asks for a person to check

**EV05**: original PRT00907 (contactor) · lines L03, L10 · required certs none (block 4)

Block 7: 1 pass, 2 rejected, 2 unsure; 0 unsure part(s) flagged by block 5.

| part | block 5 screen | block 6 read | block 7 verdict | block 8 |
|---|---|---|---|---|
| PRT00772 | clean | rules | pass #1 (cost 98.69) |  |
| PRT00748 | clean | rules | rejected: dimension | near-miss, info |
| PRT00942 | clean | rules | rejected: rating | near-miss, info |
| PRT00444 | clean | failed: Free-form extraction requires an enabled model ( | unsure | SUBSTITUTE (ok, agent); agent: fields read, re-checked by code |
| PRT00913 | clean | failed: Free-form extraction requires an enabled model ( | unsure | agent: fields read, re-checked by code |

Block 8: substitute **PRT00444**, status ok, decided by agent.
Agent: given 2 cheaper unsure part(s), verdict question, stop answer, 6 step(s), $0.0869; tools: get_candidates EV05, get_part PRT00444, get_part PRT00913, get_part PRT00907, trace_where_used PRT00907
- Code: top choice of 3 passing part(s) (unit cost 84.35, lead time incl. recert 10 days)
- Code re-check of agent-read PRT00444: pass
- Code re-check of agent-read PRT00913: pass
- Code re-ranked: PRT00444 is now the top choice (agent-read part)
- Agent question after 6 step(s)
- Agent reason: Both lower-cost candidates have readable dimensions, current ratings, materials, and approvals in their screened catalogue text. The proposals let code recheck them against the original. (evidence: EV05, PRT00444, PRT00913, PRT00907)
- Agent reason: The where-used trace lists no required certifications for the affected uses. (evidence: PRT00907)


## Limits

- One hard set built from seed 42 unless more --data-dirs are given; the rewrites are ours, so real supplier texts may be harder.
- On generated data the rules read everything, so the agent only confirms code's pick there; its value shows only where rules fail.
- Costs use MODEL_PRICE_PER_MTOK; without it a placeholder price is used.
