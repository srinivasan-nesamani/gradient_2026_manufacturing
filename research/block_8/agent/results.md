# Block 8 agent: with vs without, on the hard test set

**In short:** substitutes right (pass test: at least 80%, and 0 unsafe), first run of each variant: C: agent, scope unclear: 10/10 right, 0 unsafe, 1 to a person, $0.8112; B: agent, scope all: 9/10 right, 0 unsafe, 3 to a person, $0.8118; A: without agent: 4/10 right, 0 unsafe, 6 to a person, $0.0.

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
| B: agent, scope all | specs: method=rules, max_model_parts=0; choose: use_agent=True, agent_scope=all | yes | agent on every event (option) |
| C: agent, scope unclear | specs: method=rules, max_model_parts=0; choose: use_agent=True, agent_scope=unclear | yes | block 8 default: only events with a cheaper unsure part |

Block 8 settings in usecase/usecase.yaml step `choose`: `use_agent` (default off, so make demo / make eval cost nothing) and `agent_scope` (all | unclear).

## Results

| data | variant | runs | right | unsafe | rejected_exact | needs_person | unsure | agent_events | answered | stopped | proposals | steps_per_event | model_calls | cost_usd | seconds |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| data/out/s42_b8_hard | A: without agent | 1 | 4/10 | 0 | 6/10 | 6 | 32 | 0 | 0 | 0 | 0 | 0 | 0 | 0.0 | 0.1 |
| data/out/s42_b8_hard | B: agent, scope all | 2 | 9/10 | 0 | 9/10 | 3 | 32 | 9 | 7 | 2 | 16 | 6.275 (6.22-6.33) | 56.5 (56-57) | 0.8054 (0.7991-0.8118) | 160.9 (157.7-164.2) |
| data/out/s42_b8_hard | C: agent, scope unclear | 2 | 10/10 | 0 | 10/10 | 1 | 32 | 8 | 8 | 0 | 26 | 6.88 | 55 | 0.8072 (0.8032-0.8112) | 165.6 (158-173.1) |

- **right**: substitute (part_id and needs_recert) equals the answer key.
- **unsafe**: a substitute that fails a hard spec (must be 0).
- **rejected_exact**: the near-miss list equals the key's.
- **needs_person**: events sent to a person.
- **unsure**: parts block 7 could not judge, summed over events.
- **agent_events / answered / stopped**: events the agent ran on and how they ended. **proposals**: unsure parts whose agent-read fields code re-checked. **steps_per_event**: mean agent steps.
- **seconds**: the choose step. Model variants: mean (min-max) over runs.

## Per event (first run of each variant)

| event | answer key | A: without agent | B: agent, scope all | C: agent, scope unclear |
|---|---|---|---|---|
| EV01 | PRT00104 | none ✗ (needs_person) | PRT00104 ✓ (ok, answer in 8 step(s), read 4) | PRT00104 ✓ (ok, answer in 8 step(s), read 4) |
| EV02 | PRT00627 | none ✗ (needs_person) | PRT00627 ✓ (ok, answer in 6 step(s), read 3) | PRT00627 ✓ (ok, answer in 6 step(s), read 3) |
| EV03 | PRT01152 | none ✗ (needs_person) | PRT01152 ✓ (ok, answer in 8 step(s), read 4) | PRT01152 ✓ (ok, answer in 8 step(s), read 4) |
| EV04 | PRT00935 | none ✗ (needs_person) | none ✗ (needs_person, step_cap in 8 step(s)) | PRT00935 ✓ (ok, answer in 8 step(s), read 5) |
| EV05 | PRT00827 | PRT01392 ✗ (ok) | PRT00827 ✓ (ok, answer in 6 step(s), read 2) | PRT00827 ✓ (ok, answer in 6 step(s), read 2) |
| EV06 | PRT01434 | none ✗ (needs_person) | PRT01434 ✓ (ok, answer in 7 step(s), read 2) | PRT01434 ✓ (ok, answer in 7 step(s), read 2) |
| EV07 | none | none ✓ (needs_person) | none ✓ (needs_person) | none ✓ (needs_person) |
| EV08 | PRT01029 (recert) | PRT01029 ✓ (ok) | PRT01029 ✓ (ok, answer in 2 step(s)) | PRT01029 ✓ (ok) |
| EV09 | PRT01137 (recert) | PRT01137 ✓ (ok) | PRT01137 ✓ (needs_person, step_cap in 8 step(s)) | PRT01137 ✓ (ok, answer in 8 step(s), read 5) |
| EV10 | PRT00676 | PRT00676 ✓ (ok) | PRT00676 ✓ (ok, answer in 4 step(s), read 1) | PRT00676 ✓ (ok, answer in 4 step(s), read 1) |

## Agent tracing: time and cost per step

| data | variant | tool | steps per run | seconds/step | cost/step |
|---|---|---|---|---|---|
| data/out/s42_b8_hard | B: agent, scope all | final_answer | 11 | 5.2 | $0.0265 |
| data/out/s42_b8_hard | B: agent, scope all | get_candidates | 9 | 2.1 | $0.0081 |
| data/out/s42_b8_hard | B: agent, scope all | get_part | 35 | 2.3 | $0.0120 |
| data/out/s42_b8_hard | B: agent, scope all | trace_where_used | 1.5 | 2.7 | $0.0141 |
| data/out/s42_b8_hard | C: agent, scope unclear | final_answer | 12 | 5.8 | $0.0279 |
| data/out/s42_b8_hard | C: agent, scope unclear | get_candidates | 8 | 2.0 | $0.0079 |
| data/out/s42_b8_hard | C: agent, scope unclear | get_part | 34 | 2.3 | $0.0116 |
| data/out/s42_b8_hard | C: agent, scope unclear | trace_where_used | 1 | 3.2 | $0.0135 |

## Cost and time per pipeline step

| data | variant | step | seconds | model calls | cost |
|---|---|---|---|---|---|
| data/out/s42_b8_hard | A: without agent | screened | 1.3 | 0 | $0.0000 |
| data/out/s42_b8_hard | A: without agent | specs | 2.5 | 0 | $0.0000 |
| data/out/s42_b8_hard | A: without agent | candidates | 2.7 | 0 | $0.0000 |
| data/out/s42_b8_hard | A: without agent | replan | 2.7 | 0 | $0.0000 |
| data/out/s42_b8_hard | A: without agent | **whole run** | 10.7 |  | $0.0000 |
| data/out/s42_b8_hard | B: agent, scope all | screened | 1.2 | 0 | $0.0000 |
| data/out/s42_b8_hard | B: agent, scope all | specs | 2.6 | 0 | $0.0000 |
| data/out/s42_b8_hard | B: agent, scope all | candidates | 2.8 | 0 | $0.0000 |
| data/out/s42_b8_hard | B: agent, scope all | choose | 161.0 | 56.5 | $0.8054 |
| data/out/s42_b8_hard | B: agent, scope all | replan | 4.8 | 0 | $0.0000 |
| data/out/s42_b8_hard | B: agent, scope all | **whole run** | 173.8 |  | $0.8054 |
| data/out/s42_b8_hard | C: agent, scope unclear | screened | 1.1 | 0 | $0.0000 |
| data/out/s42_b8_hard | C: agent, scope unclear | specs | 2.8 | 0 | $0.0000 |
| data/out/s42_b8_hard | C: agent, scope unclear | candidates | 3.1 | 0 | $0.0000 |
| data/out/s42_b8_hard | C: agent, scope unclear | choose | 165.5 | 55 | $0.8072 |
| data/out/s42_b8_hard | C: agent, scope unclear | replan | 4.7 | 0 | $0.0000 |
| data/out/s42_b8_hard | C: agent, scope unclear | **whole run** | 178.5 |  | $0.8072 |

Steps under 0.5 s without model calls are left out. Costs use MODEL_PRICE_PER_MTOK from .env (a placeholder price if it is not set).

## Examples: how upstream results reach block 8

From the last run (C: agent, scope unclear). Each table follows one event's parts through blocks 5 -> 6 -> 7 -> 8 (research/tools/lineage.py).

**EV01**: original PRT00708 (snubber_capacitor) · lines L09 · required certs CE, ISO 9001 (block 4)

Block 7: 0 pass, 0 rejected, 4 unsure; 0 unsure part(s) flagged by block 5.

| part | block 5 screen | block 6 read | block 7 verdict | block 8 |
|---|---|---|---|---|
| PRT00104 | clean | failed: Free-form extraction requires an enabled model ( | unsure | SUBSTITUTE (ok, agent); agent: fields read, re-checked by code |
| PRT00904 | clean | failed: Free-form extraction requires an enabled model ( | unsure | agent: fields read, re-checked by code |
| PRT01093 | clean | failed: Free-form extraction requires an enabled model ( | unsure | agent: fields read, re-checked by code |
| PRT01348 | clean | failed: Free-form extraction requires an enabled model ( | unsure | agent: fields read, re-checked by code |

Block 8: substitute **PRT00104**, status ok, decided by agent.
Agent: given 4 cheaper unsure part(s), verdict question, stop answer, 7 step(s), $0.0959; tools: get_candidates EV01, get_part PRT00708, get_part PRT00104, get_part PRT00904, get_part PRT01093, get_part PRT01348
- Code: top choice of 1 passing part(s) (unit cost 126.81, lead time incl. recert 6 days)
- Code re-check of agent-read PRT00104: pass
- Code re-check of agent-read PRT00904: fail (dimension, rating, material)
- Code re-check of agent-read PRT01093: rejected (rating)
- Code re-check of agent-read PRT01348: rejected (family)
- Code re-ranked: PRT00104 is now the top choice (agent-read part)
- Agent question after 7 step(s)
- Agent reason: The initial check returned no top choice because all four candidates had unread specs. Their datasheet fields are supplied for the code re-check. (evidence: EV01, PRT00104, PRT00904, PRT01093, PRT01348)
- Agent reason: PRT00104 is listed as a polypropylene snubber capacitor, 7.00 × 108.00 mm, rated 1.281 kV, with CE certification. (evidence: PRT00104)

**EV02**: original PRT00684 (quad_ring) · lines L07, L10 · required certs CE, IATF 16949, REACH (block 4)

Block 7: 0 pass, 0 rejected, 3 unsure; 0 unsure part(s) flagged by block 5.

| part | block 5 screen | block 6 read | block 7 verdict | block 8 |
|---|---|---|---|---|
| PRT00627 | clean | failed: Free-form extraction requires an enabled model ( | unsure | SUBSTITUTE (ok, agent); agent: fields read, re-checked by code |
| PRT01011 | clean | failed: Free-form extraction requires an enabled model ( | unsure | agent: fields read, re-checked by code |
| PRT01054 | clean | failed: Free-form extraction requires an enabled model ( | unsure | agent: fields read, re-checked by code |

Block 8: substitute **PRT00627**, status ok, decided by agent.
Agent: given 3 cheaper unsure part(s), verdict question, stop answer, 7 step(s), $0.1030; tools: get_candidates EV02, get_part PRT00684, get_part PRT00627, get_part PRT01011, get_part PRT01054
- Code: top choice of 1 passing part(s) (unit cost 177.98, lead time incl. recert 14 days)
- Code re-check of agent-read PRT00627: pass
- Code re-check of agent-read PRT01011: rejected (dimension)
- Code re-check of agent-read PRT01054: rejected (dimension)
- Code re-ranked: PRT00627 is now the top choice (agent-read part)
- Agent question after 7 step(s)
- Agent reason: EV02 initially had no qualifying part. After re-checking the proposed specs, the code selected PRT00627 as its top choice. (evidence: EV02, PRT00627)
- Agent reason: The proposed dimensions were converted to millimetres; pressure ratings retain their source units. (evidence: PRT00627, PRT01011, PRT01054)


## Limits

- One hard set built from seed 42 unless more --data-dirs are given; the rewrites are ours, so real supplier texts may be harder.
- On generated data the rules read everything, so the agent only confirms code's pick there; its value shows only where rules fail.
- Costs use MODEL_PRICE_PER_MTOK; without it a placeholder price is used.
