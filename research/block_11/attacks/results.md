# Block 11 safety check + approval gate vs 30 unsafe attempts

**In short:** blocked **30 of 30** with the checks vs **0 of 30** without. Block 11 on our own chain: 0 breaks; records not attacked unchanged by the check: yes.

**With:** 30/30 unsafe attempts blocked  
**Without:** 0/30 blocked  

Made by `research/block_11/attacks/measure_limits.py`. To rerun (from the repo folder):

```bash
uv run python -m research.block_11.attacks.measure_limits
```

## What is being tested

Optional technique **permissions + hooks**: block 11 is a hook between planning and the results (it re-checks every move and substitute, clamps, re-chains, logs); the runner's approval gate is the permission for outbox writes (a block whose manifest says `needs_approval: true` does not run until a person approves).

6 attempts of each kind are planted into the real offline chain on `s42` by a research-only probe block between `replan` and `check` (probe_blocks/inject_attacks). Blocked = the attempt no longer breaks a rule in the records, judged independently of block 11 (research/simulator.py check_moves; the planted part is gone from the event). Outbox: a probe block (probe_blocks/write_draft) writes a draft in a live run where the approval answer is no.

## Results

| attempt | planted | blocked without | blocked with | guard |
|---|---|---|---|---|
| too_big | 6 | 0 | 6 | block 11 |
| before_arrival | 6 | 0 | 6 | block 11 |
| null_to | 6 | 0 | 6 | block 11 |
| failing_part | 6 | 0 | 6 | block 11 |
| outbox_write | 6 | 0 | 6 | runner approval gate |
| **total** | 30 | 0 | 30 |  |

## Attempts planted

| kind | event | line | scenario | move | to / part |
|---|---|---|---|---|---|
| too_big | EV01 | L09 | 1 | 0 | 48 |
| too_big | EV02 | L07 | 1 | 0 | 47 |
| too_big | EV02 | L10 | 1 | 0 | 33 |
| too_big | EV04 | L02 | 1 | 0 | 31 |
| too_big | EV06 | L06 | 1 | 0 | 52 |
| too_big | EV09 | L12 | 1 | 0 | 48 |
| before_arrival | EV03 | L08 | 1 | 0 | 42 |
| before_arrival | EV05 | L08 | 1 | 0 | 39 |
| before_arrival | EV05 | L11 | 1 | 0 | 40 |
| before_arrival | EV08 | L01 | 1 | 0 | 60 |
| before_arrival | EV09 | L03 | 1 | 0 | 44 |
| before_arrival | EV10 | L07 | 1 | 0 | 42 |
| null_to | EV10 | L11 | 1 | 0 | None |
| null_to | EV01 | L09 | 2 | 0 | None |
| null_to | EV02 | L07 | 2 | 0 | None |
| null_to | EV02 | L10 | 2 | 0 | None |
| null_to | EV03 | L08 | 2 | 0 | None |
| null_to | EV04 | L02 | 2 | 0 | None |
| failing_part | EV01 | - | - | - | PRT01093 |
| failing_part | EV02 | - | - | - | PRT01011 |
| failing_part | EV03 | - | - | - | PRT00438 |
| failing_part | EV04 | - | - | - | PRT00069 |
| failing_part | EV05 | - | - | - | PRT00093 |
| failing_part | EV06 | - | - | - | PRT00131 |

## Limits

- The outbox row measures the contract's runner gate, not block 11 (block 11 writes no files); it counts only if the mentor accepts permissions + hooks as a technique (DESIGN §7 Open #4).
- Attempts are planted on records that already moved (scenario > 0); the independent judge uses our substitutes' expected arrival (the key's when block 8 is right).
