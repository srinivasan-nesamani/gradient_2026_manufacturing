# Block 8 agent: with vs without, on the hard test set

**In short:** substitutes right (pass test: at least 80%, and 0 unsafe), first run of each variant: C: agent, scope unclear: 10/10 right, 0 unsafe, 1 to a person, $0.9166.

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
| C: agent, scope unclear | specs: method=rules, max_model_parts=0; choose: use_agent=True, agent_scope=unclear | yes | block 8 default: only events with a cheaper unsure part |

Block 8 settings in usecase/usecase.yaml step `choose`: `use_agent` (default off, so make demo / make eval cost nothing) and `agent_scope` (all | unclear).

## Results

| data | variant | runs | right | unsafe | rejected_exact | needs_person | unsure | agent_events | answered | stopped | proposals | steps_per_event | model_calls | cost_usd | seconds |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| data/out/s42_b8_hard | C: agent, scope unclear | 2 | 10/10 / 9/10 | 0 | 10/10 | 1.5 (1-2) | 32 | 8 | 7.5 (7-8) | 0.5 (0-1) | 25 (24-26) | 6.94 (6.88-7) | 55.5 (55-56) | 0.9479 (0.9166-0.9792) | 146.8 (146.3-147.2) |

- **right**: substitute (part_id and needs_recert) equals the answer key.
- **unsafe**: a substitute that fails a hard spec (must be 0).
- **rejected_exact**: the near-miss list equals the key's.
- **needs_person**: events sent to a person.
- **unsure**: parts block 7 could not judge, summed over events.
- **agent_events / answered / stopped**: events the agent ran on and how they ended. **proposals**: unsure parts whose agent-read fields code re-checked. **steps_per_event**: mean agent steps.
- **seconds**: the choose step. Model variants: mean (min-max) over runs.

## Per event (first run of each variant)

| event | answer key | C: agent, scope unclear |
|---|---|---|
| EV01 | PRT00104 | PRT00104 ✓ (ok, answer in 7 step(s), read 4) |
| EV02 | PRT00627 | PRT00627 ✓ (ok, answer in 6 step(s), read 3) |
| EV03 | PRT01152 | PRT01152 ✓ (ok, answer in 7 step(s), read 4) |
| EV04 | PRT00935 | PRT00935 ✓ (ok, answer in 9 step(s), read 5) |
| EV05 | PRT00827 | PRT00827 ✓ (ok, answer in 7 step(s), read 2) |
| EV06 | PRT01434 | PRT01434 ✓ (ok, answer in 6 step(s), read 2) |
| EV07 | none | none ✓ (needs_person) |
| EV08 | PRT01029 (recert) | PRT01029 ✓ (ok) |
| EV09 | PRT01137 (recert) | PRT01137 ✓ (ok, answer in 9 step(s), read 5) |
| EV10 | PRT00676 | PRT00676 ✓ (ok, answer in 4 step(s), read 1) |

## Agent tracing: time and cost per step

| data | variant | tool | steps per run | seconds/step | cost/step |
|---|---|---|---|---|---|
| data/out/s42_b8_hard | C: agent, scope unclear | final_answer | 11 | 5.6 | $0.0368 |
| data/out/s42_b8_hard | C: agent, scope unclear | get_candidates | 8 | 2.0 | $0.0090 |
| data/out/s42_b8_hard | C: agent, scope unclear | get_part | 34.5 | 1.8 | $0.0128 |
| data/out/s42_b8_hard | C: agent, scope unclear | trace_where_used | 2 | 2.3 | $0.0157 |

## Cost and time per pipeline step

| data | variant | step | seconds | model calls | cost |
|---|---|---|---|---|---|
| data/out/s42_b8_hard | C: agent, scope unclear | screened | 0.6 | 0 | $0.0000 |
| data/out/s42_b8_hard | C: agent, scope unclear | specs | 1.3 | 0 | $0.0000 |
| data/out/s42_b8_hard | C: agent, scope unclear | candidates | 1.4 | 0 | $0.0000 |
| data/out/s42_b8_hard | C: agent, scope unclear | choose | 146.7 | 55.5 | $0.9479 |
| data/out/s42_b8_hard | C: agent, scope unclear | replan | 2.4 | 0 | $0.0000 |
| data/out/s42_b8_hard | C: agent, scope unclear | **whole run** | 153.2 |  | $0.9479 |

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
Agent: given 4 cheaper unsure part(s), verdict question, stop answer, 8 step(s), $0.1461; tools: get_candidates EV01, get_part PRT00708, get_part PRT00104, get_part PRT00904, get_part PRT01093, get_part PRT01348
- Code: top choice of 1 passing part(s) (unit cost 126.81, lead time incl. recert 6 days)
- Code re-check of agent-read PRT00104: pass
- Code re-check of agent-read PRT00904: fail (dimension, rating, material)
- Code re-check of agent-read PRT01093: rejected (rating)
- Code re-check of agent-read PRT01348: rejected (family)
- Code re-ranked: PRT00104 is now the top choice (agent-read part)
- Agent question after 8 step(s)
- Agent reason: The initial check found no passing part and left four candidates unread. (evidence: EV01)
- Agent reason: PRT00104 matches the original’s family, nominal dimensions, and material, meets its voltage rating, and lists CE. (evidence: PRT00104, PRT00708)
- Agent reason: PRT00904 differs in dimensions and material. Both it and PRT01093 have lower voltage ratings than the original. (evidence: PRT00904, PRT01093, PRT00708)
- Agent reason: PRT01348 is listed as a capacitor, not a snubber capacitor. (evidence: PRT01348, PRT00708)

**EV02**: original PRT00684 (quad_ring) · lines L07, L10 · required certs CE, IATF 16949, REACH (block 4)

Block 7: 0 pass, 0 rejected, 3 unsure; 0 unsure part(s) flagged by block 5.

| part | block 5 screen | block 6 read | block 7 verdict | block 8 |
|---|---|---|---|---|
| PRT00627 | clean | failed: Free-form extraction requires an enabled model ( | unsure | SUBSTITUTE (ok, agent); agent: fields read, re-checked by code |
| PRT01011 | clean | failed: Free-form extraction requires an enabled model ( | unsure | agent: fields read, re-checked by code |
| PRT01054 | clean | failed: Free-form extraction requires an enabled model ( | unsure | agent: fields read, re-checked by code |

Block 8: substitute **PRT00627**, status ok, decided by agent.
Agent: given 3 cheaper unsure part(s), verdict question, stop answer, 6 step(s), $0.0857; tools: get_candidates EV02, get_part PRT00684, get_part PRT00627, get_part PRT01054, get_part PRT01011
- Code: top choice of 1 passing part(s) (unit cost 177.98, lead time incl. recert 14 days)
- Code re-check of agent-read PRT00627: pass
- Code re-check of agent-read PRT01011: rejected (dimension)
- Code re-check of agent-read PRT01054: rejected (dimension)
- Code re-ranked: PRT00627 is now the top choice (agent-read part)
- Agent question after 6 step(s)
- Agent reason: The initial check returned no substitute because all three candidate readings were unresolved. (evidence: EV02, PRT00627, PRT01011, PRT01054)
- Agent reason: PRT00627's nominal dimensions are within the original's tolerance. Its pressure rating exceeds the original's, and it matches the material and includes both original certifications. (evidence: PRT00627, PRT00684)
- Agent reason: PRT01011's cross section is outside the original's tolerance; PRT01054 is outside it on both dimensions. (evidence: PRT01011, PRT01054, PRT00684)


## Limits

- One hard set built from seed 42 unless more --data-dirs are given; the rewrites are ours, so real supplier texts may be harder.
- On generated data the rules read everything, so the agent only confirms code's pick there; its value shows only where rules fail.
- Costs use MODEL_PRICE_PER_MTOK; without it a placeholder price is used.
