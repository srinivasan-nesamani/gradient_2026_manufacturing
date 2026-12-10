# Team note: `on_order` now arrives once per plant (fixed)

**For:** the team, the generator owner and the mentor. Written 10 Dec 2026; updated the same day once the fix was made (approved by the team lead).

## The problem (now fixed)
The statement says stock is per plant and shared by its lines, so a plant's `on_order` arrives **once**, at the start of `last_delivery_date` (statement "Simulation", **Stock**).

Before the fix, the generator's `simulate()` (`data/generate.py`) added it once **per affected line**. Two affected lines of one event at the same plant would have counted the open order twice:

```python
if d == e.last_delivery:
    for lid in e.lines:  # once per line (old)
        usable[(e.idx, lp[lid])] += ctx["stock_ev"][(e.idx, lp[lid])]["on_order"]
```

## What changed (not committed yet)
- **`data/generate.py`:** `simulate()` now adds `on_order` once per plant. Every stock simulation in the generator goes through `simulate()`: the cutoff search (answer key `cutoffs`), the fixed rule, and the run-out and hindsight checks.
- **New generator check:** `run_checks` now runs a self-test, `on_order_counted_once_per_plant()`, on a hand-made two-line plant with an open order. The order must be counted once. The self-test fails on the old code, so it catches the bug.
- **`research/tools/check_gen.py`** (`Checker.simulate`, used by `research/simulator.py` and `make eval`): once per plant.
- **`blocks/plan_switchover` and `blocks/replan_switchover`:** once per plant, with one test each (75 on hand + 30 on order behaves like 105, not 135).
- **`data/GENERATOR.md`:** the Supply rule now says "once per plant" and names the self-test.

## Impact: none on our data
- **Generated data is byte-identical** on seeds 42, 7 and 14, answer key included. I compared each seed's files before and after with `diff -r`.
- **Why:** the generator already guarantees at most one affected line per plant for each event (`run_checks`, "dates and tags"). So generated data never hit the double count; the fix makes the rule follow the statement and protects against future changes.
- **The checker** still passes 37/37 on all three seeds, and the block 9 and 10 research numbers are unchanged.

## Nothing left to decide
No open decision remains. DESIGN.md has been updated by the team lead.
