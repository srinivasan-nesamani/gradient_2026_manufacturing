# Team note: `on_order` is counted once per affected line in the generator

**For:** whoever owns `data/generate.py` (and the mentor, for a yes/no). Written 10 Dec 2026.

## The problem
The statement says stock is per plant, so a plant's `on_order` should arrive **once** on `last_delivery_date` (statement "Simulation", **Stock**).

The generator's replay adds it once **per affected line** instead. When two affected lines of an event sit at the same plant, the open order is counted twice. Here is the loop, in `simulate()`, `data/generate.py` around line 1465:

```python
if d == e.last_delivery:
    for lid in e.lines:  # once per line ...
        usable[(e.idx, lp[lid])] += ctx["stock_ev"][(e.idx, lp[lid])]["on_order"]
```

## What is already fixed (not committed yet)
- `research/tools/check_gen.py` (`Checker.simulate`, which `research/simulator.py` and `make eval` use): now once per plant.
- `blocks/plan_switchover` and `blocks/replan_switchover`: now once per plant, with a test each (two lines at one plant, 75 on hand + 30 on order behaves like 105, not 135).
- `data/` is untouched.

## Does it matter?
- **On seeds 42, 7 and 14: no.** No event has two affected lines at one plant with `on_order > 0`. The checker passes 37/37 on all three, and block 9 and 10 research numbers are identical before and after the fix.
- **On the judges' seeds: possibly.** If such a case occurs, the generator's answer key (`cutoffs`) and its own planted-case checks would use too much stock. Our blocks and eval would follow the statement instead, so they would disagree with the key on those lines. I have not checked whether the generator's rules make that case impossible.

## Proposed fix
1. In `data/generate.py`, add `on_order` once per plant:
   ```python
   for plant in sorted({lp[lid] for lid in e.lines}):
       usable[(e.idx, plant)] += ctx["stock_ev"][(e.idx, plant)]["on_order"]
   ```
2. Run `make data` for seeds 42, 7 and 14, then `uv run python research/tools/check_gen.py data/out/sNN`: it should still pass 37/37, and the files should be byte-identical on these seeds.
3. Note the change in `data/GENERATOR.md` and in `docs/DESIGN.md` §7 (Decided).

**Decision needed:** OK to change the generator (precedence: the statement wins over GENERATOR.md)? Owner and mentor, please answer here or in the decision log.
