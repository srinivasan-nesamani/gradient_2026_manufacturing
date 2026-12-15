# Block 14 leftover-stock reuse on controlled fixtures

The confirmed route recovered one stopped batch with three units of old stock. Omitting the route or making it late left that batch stopped. Across seven fixture cases and ten trials, no previously running batch stopped, and the checked switch records and initial switch plan stayed the same.

## Reproduce

From the repository root in WSL, using the existing virtual environment:

```sh
PYTHONDONTWRITEBYTECODE=1 .venv/bin/python -m research.block_14.measure_reuse
```

The script creates each fixture in an in-memory store and supplies routes as Block 14 inputs. An independent single-part ledger replays the same fixture before and after the recommendations, using the initial switch points, dated moves, usable stock, deliveries, and batch order. It asserts the recommendation count and units, the receiving batch outcomes, preservation of previously running batches, and equality of the checked switch records and initial plan before and after the block runs.

## Cases and observed results

The three cross-plant trials share the same fixture. The source switches on January 5, 2027, and can release stock on January 6. The January 7 receiving batch needs five units and has two on hand. The one-day route arrives on the batch date. The two-day route arrives January 8.

| Trial | Units | Receiving batches (baseline → allocation) | Newly stopped | Checked switches unchanged | Initial plan unchanged |
|---|---:|---|---:|---|---|
| Cross-plant, confirmed | 3 | `L02\|1` stops → runs | 0 | Yes | Yes |
| Cross-plant, no route | 0 | `L02\|1` stops → stops | 0 | Yes | Yes |
| Cross-plant, late route | 0 | `L02\|1` stops → stops | 0 | Yes | Yes |
| Shared stock covers demand | 0 | `L02\|1` runs → runs | 0 | Yes | Yes |
| Quality hold limits surplus | 0 | `L02\|1` stops → stops | 0 | Yes | Yes |
| Future source demand | 0 | `L02\|1` stops → stops | 0 | Yes | Yes |
| Route check, late route | 0 | `L02\|1` stops → stops | 0 | Yes | Yes |
| Route check, reverse-only route | 0 | `L02\|1` stops → stops | 0 | Yes | Yes |
| Receiver already switched | 0 | `L02\|1` runs → runs | 0 | Yes | Yes |
| Two batches compete | 3 | `L02\|1` stops → runs, `L02\|2` stops → stops | 0 | Yes | Yes |

The future source batch still ran. In the competition fixture, the first receiving batch consumed three of the five surplus units, leaving two. The second batch needed five units after the first consumed the destination stock, so it remained stopped.
