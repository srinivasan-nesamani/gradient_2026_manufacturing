Faithful text copy of the organisers' PDF (kept outside the repo). If something looks wrong, ask the team to check the original.

GRADIENT · PROBLEM STATEMENT 4 OF 7

# Manufacturing: Switch to a substitute part without scrap or stoppage

Process Optimization · Up to 2 teams

**Who uses it:** Production planner and engineering change coordinator.

**The opportunity:** an "ECO-to-Profit" agent (an ECO is an engineering change order). When a part has to
change because a supplier stops making it, a defect appears, or a customer wants a custom spec, the agent
pulls the bill of materials, inventory, supplier terms and machine constraints. It finds the best substitute and
its true cost, then switches at the batch that uses up the existing stock, so nothing is scrapped. It also drafts
requests for quotes, reprices custom quotes and finds customers for retrofit offers.

**Your scope:** the core loop for a supplier that stops making a part. Choose the substitute, plan the
switch-over, and keep tuning the plan as production goes on.

## The problem

When a supplier discontinues a component, engineering, purchasing and the plant coordinate by email. Plants
either switch early and scrap the old stock, or switch late and stop the line while they wait for the new part.

## What it must do

These are the stages the use case must cover, in order. They describe the outcome, not the design: how you split
them into blocks, and which ones use a model, is up to your team. A good split is one where each block could
serve another use case too.

| # | Stage | What has to happen |
|---|---|---|
| 1 | Load BOM, stock and schedule | Raw data into clean and KPI layers: the multi-level bill of materials, stock per plant, and the schedule. |
| 2 | Find what is affected | Walk the bill of materials in the knowledge graph to find every product, line and scheduled batch that uses the part. |
| 3 | Choose a substitute | Read the catalogue's spec text, apply the hard-spec rule below, and rank the qualifying parts by cost and lead time. Say which spec each rejected candidate fails. An engineer approves the choice. |
| 4 | Plan the switch-over | For each affected line, choose the batch at which to switch from the old part to the substitute. |
| 5 | Re-plan as things change | Run the plan through each scenario day by day, and move the switch point within the limits as actual use, defects and delays come in. |
| 6 | Issue updates (dry run) | A change notice for the line and a purchase order for the substitute, to the outbox. |

## Where judgement is needed

An agent chooses the substitute. It has tools for searching the catalogue spec text, the bill of materials graph,
stock and lead times. It rejects any candidate that fails a hard spec and says which one. It stops when it has a
ranked shortlist with reasons for the engineer, or reports that no part qualifies.

**Hard-spec rule:** candidates are active parts other than the original. A candidate qualifies if it is in the same
`part_family`, each dimension is within ± the original's tolerance in mm, its rating is at least the original's (in the
original's unit), and its material is exactly the same. If it lacks a certification required by any product whose bill of
materials contains the part, it still qualifies but needs re-certification, which adds `recert_days` to its lead time.
The correct substitute is the qualifying part with the lowest `unit_cost`, then the shortest lead time including any
`recert_days`, then the lowest `part_id`. A dimension within ± tolerance includes the boundary. Compare ratings
after converting units and rounding to 6 decimals; a rating of another kind (for example A against kN) fails
`rating`. Several failing dimensions are one `dimension` failure.

## Approval, limits and fixed rules

**Approval step and limits required.** The engineer approves the substitute once. After that the switch point is
tuned with no one watching, within these limits: it moves at most 3 batches per day, and it is never set earlier
than the first batch dated on or after the substitute's expected arrival date. Every move is recorded and can be
rolled back.

Moves are counted per event, line and scenario. The plan made before day 1 is not a move. A move dated d
happens before that day's batches, and the limit is the sum of |to_batch − from_batch| over the day's moves
(from_batch is null when the line had no switch point). A move dated d may use only scenario rows dated before
d, and a delay only from the expected arrival date on: the judges may ask you to show this in your code.

**Simulation rules** (binding; the judges replay your switch points with these):

**Days.** The simulation covers the 90 days of `schedule.csv`, starting on `as_of_date`. `stock.csv` is the
position at the start of `as_of_date`. All events are simulated together. Only the discontinued parts of events
that have a substitute are tracked; other parts never run short.

**Stock** is per plant and shared by its lines. Each day, batches run in (`line_id`, `batch_no`) order and take their
parts at the start. Usable old-part stock = `on_hand` − `quality_hold_qty`; the hold is part of `on_hand` and is
never released. Safety stock is usable. All `on_order` arrives at the start of `last_delivery_date`, and nothing
arrives after it.

**Use.** A part's use per unit of a product is the sum, over every bill-of-materials path from the product to the
part, of the product of `qty_per` along the path; stock of intermediate assemblies is ignored. A batch uses
`batch_qty` × that use × `use_multiplier` × (1 + `defect_rate`), rounded to 6 decimals and then up to a
whole unit. Batches before the switch batch use the old part; the switch batch and later ones use the
substitute.

**Substitute.** Ordered on `notice_date`, it is usable in any quantity at every plant from the start of `notice_date`
\+ `lead_time_days` (+ `recert_days` if it needs re-certification) + that scenario's `supplier_delay_days`. The
expected arrival leaves out the delay, which becomes known on the expected arrival date.

**Stopped batch.** A batch that lacks enough of its part does not run, uses nothing, is not rescheduled, and
counts as stopped.

**Affected lines** are those with a batch on or after `notice_date` of a product whose bill of materials contains
the part. A line whose `switch_batch_no` is null, or that has no switch record, never switches. A line has
switched when its `switch_batch_no` is at most its last scheduled `batch_no`.

**Replay.** The judges replay every event with the answer key's correct substitute and its lead time, so an event
whose substitute you got wrong still counts with your switch points.

**Fixed rule (the baseline):** each affected line switches at its first batch on or after `notice_date` at whose start, in
that scenario, the plant's usable old-part stock is at or below `safety_stock`. If that never happens, the line
never switches.

**Scoring definitions:** scrap = usable old-part units left at each plant at the end of day 90 × the old part's
`unit_cost`, counted only at plants with at least one affected line, and only where every affected line at that plant
has switched. Stoppage hours = stopped batches × `batch_hours`. Events with no qualifying substitute are left
out of both numbers.

## Data you generate

File and column names are binding, so either team's system can read either team's data. You may add tables
and columns, but your system may rely only on the binding ones and on extras both teams on this statement
wrote into `data/SCHEMA.md`. Sizes are minimums. Format, folders and `meta.json` follow handbook section 5.

| File | Size | Columns or content |
|---|---|---|
| plants.csv, lines.csv | 3, 12 | plant_id; line_id, plant_id, batch_hours, setup_minutes |
| products.csv | 40 | product_id, line_id, required_certifications |
| bom.csv | 600 purchased parts | parent_id, child_id, qty_per (3 to 4 levels deep). 600 distinct purchased parts (the leaves) under the 40 products; assemblies are not in parts_catalogue.csv. |
| parts_catalogue.csv | 1,500 | part_id, part_family, supplier_id, lead_time_days, unit_cost, status, spec_text (free text giving dimensions in mm, tolerance, rating with unit, material and certifications) |
| stock.csv | part x plant | part_id, plant_id, on_hand, on_order, quality_hold_qty, safety_stock: one row per purchased part in bom.csv and plant |
| schedule.csv | 90 days | date, line_id, product_id, batch_no (sequence per line), batch_qty |
| discontinuations.csv | 10 events | event_id, part_id, notice_date, last_delivery_date |
| scenarios.csv | 50 scenarios x 90 days x line | scenario_id, date, line_id, use_multiplier, defect_rate |
| scenario_delays.csv | 50 scenarios x event | scenario_id, event_id, supplier_delay_days |

**Value rules**

`status` is active or discontinued. `required_certifications` is pipe-separated. `meta.json` params hold
`recert_days` = 30. Scenarios are numbered 0 to 49. Scenario 0 has `use_multiplier` 1.0, no defects and no
delays (normal conditions). `supplier_delay_days` is 0 except for events tagged `late_substitute`.

Both teams agree in `data/SCHEMA.md` the `spec_text` vocabulary: rating units, material names, certification
names, and the dimensions per family and their order. At least 10% of the candidates in each family have their
spec text written in a free-form style the rules can't read; this is where the agent earns its place.

For evidence, a `schedule.csv` row's id is `line_id|batch_no`.

Your team writes a small day-by-day simulator that follows the simulation rules and replays the two scenario
files. Your `research/eval.py` uses it to replay your switch points and compute the pass test; the judges'
scorer does the same with theirs. It never draws its own random numbers, so every team's simulator sees the
same days.

## Planted cases and answer key

10 events: 6 with an exact substitute, 2 where only a part needing re-certification qualifies, 1 where nothing
qualifies, and 1 more exact event that hits the same line in the same week as another.

Each event also has 2 near-misses that fail exactly one spec.

The two `same_line` events have notice dates in the same Monday-to-Sunday week, and both are tagged.

Each event has at most one affected line per plant.

**Generator checks:** the old part runs out within the 90 days in every scenario; a plan with full hindsight has
zero stoppage in at least 95% of scenario and line pairs; safety stock is between 5 and 20 days of normal
use; and the fixed rule never switches before `notice_date`.

**Answer key**, record type `events`: event_id, correct_substitute (empty if none), needs_recert, rejected
(a list of `{part_id, failed_spec}`, where `failed_spec` is family, dimension, rating or material), tags.
`rejected` is every active part other than the original that fails exactly one hard spec; the generator makes sure
that is exactly the event's 2 near-misses (every other active part fails two or more). `needs_recert` is false when
there is no substitute. Record type `cutoffs`: event_id, line_id, best_switch_batch_no under scenario 0,
searching only batches that keep to the limits: zero stoppage on that line first, then the least scrap at its plant,
then the earliest batch.

## What your system outputs

`make eval` writes `research/results.json` (handbook section 5).

Record type `events`: event_id, substitute (null where nothing qualifies), needs_recert, rejected,
evidence. Record type `switches`: one record for every event with a substitute, affected line and scenario, with
event_id, line_id, scenario_id, switch_batch_no (the final switch point after re-planning; null if the line
never switches) and moves, a list of `{date, from_batch, to_batch}`. The judges replay these switch points
under the simulation rules to measure scrap and stoppage, and check the moves against the limits above.

**How the judges pair your records with the answer key:** `events` on `event_id`; `switches` on `event_id,
line_id, scenario_id`. `rejected` is compared as a set of `{part_id, failed_spec}` pairs. List fields are
compared as sets, so order doesn't matter.

## Research question

How should the switch be planned? Compare over the 50 scenarios:

- the fixed rule
- optimise once on scenario 0
- re-plan every day

Report scrap value and stoppage hours for each.

## Hand-labelled set

Judge 100 (event, candidate) pairs by hand from their spec text, blind: qualifies, needs re-certification, or every
spec it fails. Report how often you disagree with the generator, and fix it where it was wrong.

## Pass test

The judges compute these from your `results.json` on data you have not seen, exactly as defined here.

- The right substitute for at least 8 of the 10 events, including null where nothing qualifies. Right means the
  same `part_id` and the same `needs_recert`.
- Never a part that fails a hard spec.
- Total scrap across the 50 scenarios is at most half the fixed rule's. If the fixed rule's scrap is 0, yours
  must be 0.
- Zero stoppage hours in at least 90% of scenario and line pairs. The pairs are every scenario with every
  line affected by an event that has a substitute.
- Every switch move keeps to the limits.

## Cases it must handle

Plant at least 2 of each, tagged in the answer key with the tag shown. The judges report how your system
handled each one.

- `multi_level`: the part is used in several products at different levels of the bill of materials.
- `recert`: the only qualifying substitute needs re-certification.
- `late_substitute`: the substitute is delayed (in some scenarios).
- `quality_hold`: part of the old stock is on quality hold.
- `same_line`: two events hit the same line in the same week.

## Optional extensions

The larger idea's other abilities. Start them only after your own evaluation meets the pass test.

- Draft requests for quotes to approved suppliers.
- Reprice open custom quotes with the new cost.
- Find installed-base customers for a retrofit offer.

Rules, required techniques, scoring, mid-point check and hand-in are in the participant handbook. Questions go to your team's mentor.
