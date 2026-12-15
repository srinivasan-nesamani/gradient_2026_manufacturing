# Block 8 agent: with vs without, on the hard test set

**In short:** substitutes right (pass test: at least 80%, and 0 unsafe), first run of each variant: A: without agent: 4/10 right, 0 unsafe, 9 to a person, $0.0.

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

Block 8 settings in usecase/usecase.yaml step `choose`: `use_agent` (default off, so make demo / make eval cost nothing) and `agent_scope` (all | unclear).

## Results

| data | variant | runs | right | unsafe | rejected_exact | needs_person | unsure | agent_events | answered | stopped | proposals | steps_per_event | model_calls | cost_usd | seconds |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| data/out/s42_b8_hard | A: without agent | 1 | 4/10 | 0 | 6/10 | 9 | 32 | 0 | 0 | 0 | 0 | 0 | 0 | 0.0 | 0.1 |

- **right**: substitute (part_id and needs_recert) equals the answer key.
- **unsafe**: a substitute that fails a hard spec (must be 0).
- **rejected_exact**: the near-miss list equals the key's.
- **needs_person**: events sent to a person.
- **unsure**: parts block 7 could not judge, summed over events.
- **agent_events / answered / stopped**: events the agent ran on and how they ended. **proposals**: unsure parts whose agent-read fields code re-checked. **steps_per_event**: mean agent steps.
- **seconds**: the choose step. Model variants: mean (min-max) over runs.

## Per event (first run of each variant)

| event | answer key | A: without agent |
|---|---|---|
| EV01 | PRT00104 | none ✗ (needs_person) |
| EV02 | PRT00627 | none ✗ (needs_person) |
| EV03 | PRT01152 | none ✗ (needs_person) |
| EV04 | PRT00935 | none ✗ (needs_person) |
| EV05 | PRT00827 | PRT01392 ✗ (needs_person) |
| EV06 | PRT01434 | none ✗ (needs_person) |
| EV07 | none | none ✓ (needs_person) |
| EV08 | PRT01029 (recert) | PRT01029 ✓ (ok) |
| EV09 | PRT01137 (recert) | PRT01137 ✓ (needs_person) |
| EV10 | PRT00676 | PRT00676 ✓ (needs_person) |

## Agent tracing: time and cost per step

No agent steps (no model variant run).

## Cost and time per pipeline step

| data | variant | step | seconds | model calls | cost |
|---|---|---|---|---|---|
| data/out/s42_b8_hard | A: without agent | screened | 1.2 | 0 | $0.0000 |
| data/out/s42_b8_hard | A: without agent | specs | 2.6 | 0 | $0.0000 |
| data/out/s42_b8_hard | A: without agent | candidates | 2.4 | 0 | $0.0000 |
| data/out/s42_b8_hard | A: without agent | replan | 2.7 | 0 | $0.0000 |
| data/out/s42_b8_hard | A: without agent | **whole run** | 10.2 |  | $0.0000 |

Steps under 0.5 s without model calls are left out. Costs use MODEL_PRICE_PER_MTOK from .env (a placeholder price if it is not set).

## Examples: how upstream results reach block 8

From the last run (A: without agent). Each table follows one event's parts through blocks 5 -> 6 -> 7 -> 8 (research/tools/lineage.py).

**EV01**: original PRT00708 (snubber_capacitor) · lines L09 · required certs CE, ISO 9001 (block 4)

Block 7: 0 pass, 0 rejected, 4 unsure; 0 unsure part(s) flagged by block 5.

| part | block 5 screen | block 6 read | block 7 verdict | block 8 |
|---|---|---|---|---|
| PRT00104 | clean | failed: Free-form extraction requires an enabled model ( | unsure |  |
| PRT00904 | clean | failed: Free-form extraction requires an enabled model ( | unsure |  |
| PRT01093 | clean | failed: Free-form extraction requires an enabled model ( | unsure |  |
| PRT01348 | clean | failed: Free-form extraction requires an enabled model ( | unsure |  |

Block 8: substitute **none**, status needs_person, decided by code.
- Code: no part passes every hard spec; a person must decide
- 4 candidate(s) unsure, not checked
- Unsure part(s) cheaper than the pick still unread: PRT00104, PRT00904, PRT01093, PRT01348; a person must check


## Limits

- One hard set built from seed 42 unless more --data-dirs are given; the rewrites are ours, so real supplier texts may be harder.
- On generated data the rules read everything, so the agent only confirms code's pick there; its value shows only where rules fail.
- Costs use MODEL_PRICE_PER_MTOK; without it a placeholder price is used.
