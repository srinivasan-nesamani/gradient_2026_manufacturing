# `data/generate.py`: architecture

This document explains how the statement 4 (manufacturing) data generator works.
The judges' [SCHEMA.md](SCHEMA.md) (v1) is binding. It defines the tables and the
rules. This file explains how the code meets them. Line numbers refer to
`generate.py` as of this writing (about 2,110 lines).

```
python data/generate.py --seed 42 --out data/out
```

Building one seed takes 0.3 to 1.5 s. The output depends only on the seed, so the
same seed always gives byte-identical files.

---

## 1. What goes in, what comes out

| Input | Where |
|---|---|
| `--seed` (int, default 42) | CLI |
| `--out` (dir, default `data/out`) | CLI |
| Free-form phrase pool | `data/templates/spec_text_freeform.json` (team-owned, SCHEMA 5.3) |
| Vocabulary: families, units, materials, certs, ranges | hard-coded constants, copied from SCHEMA section 3 |

No model is called and there is no network access. Randomness comes only from
`random.Random(f"gradient-s4:{seed}:{attempt}")`.

| Output | Content |
|---|---|
| `plants.csv`, `lines.csv`, `products.csv` | 3 plants × 4 lines, 40 products |
| `bom.csv` | multi-level BOM; depth counts edges from the product (deepest part is at depth 3–4) |
| `parts_catalogue.csv` | 1,500 parts with `spec_text` (structured S1–S4 or free-form F1–F6) |
| `stock.csv` | on hand, on order, quality hold, safety stock |
| `schedule.csv` | 90-day batch plan per line |
| `discontinuations.csv` | the events (notice date, last delivery date, …) |
| `scenarios.csv`, `scenario_delays.csv` | 50 scenarios: demand multipliers, defect rates, supplier delays |
| `meta.json` | given to teams: `statement`, `seed`, `as_of_date`, `params.recert_days` |
| `_key/answer_key.json` | hidden from teams: per event the correct substitute, `needs_recert`, `rejected`, `tags` and `qualifying`; best cutoff per event and affected line (section 11) |

---

## 2. File layout (top to bottom)

| Lines | Section | What it holds |
|---|---|---|
| 1–40 | docstring, imports | `Decimal` with explicit rounding modes; no third-party libraries |
| 43–59 | constants | `HORIZON=90`, `N_SCENARIOS=50`, `RECERT_DAYS=30`, sizes, `MAX_ATTEMPTS=60`, `TAGS` |
| 61–228 | SCHEMA §3 vocabulary | `CERTS`, `UNITS` (unit → kind, factor), `UNIT_WORDS`, `BASE_RANGE`, `MATERIAL_ALIASES`, `PAIRS` (7 family pairs) → derived `FAMILY_PAIR`, `DISPLAY`, `FAMILIES` |
| 231–247 | lookups | `pair_of`, `kind_of`, `dim_names`, `sibling`, `class Retry` |
| 251–288 | numeric helpers | `fmt`, `places_of`, `q6`, `dec`, `money`, `scaled` |
| 290–396 | **parts** | `Part` dataclass, `hard_spec_failures`, `margin_ok`, `needs_recert`, `write_rating`, `random_dims`, `random_part` |
| 398–465 | **events** | `Event` dataclass, `plan_events` |
| 467–961 | **build pipeline** | `build` (retry loop) and `_build` (the 10 stages below) |
| 964–981 | build helpers | `pick_safety`, `far_apart` |
| 983–1236 | **planted parts** | `variant`, `apply_failure`, `to_other_unit`, `plant_event_parts`, `resolve_conflicts`, `push_away`, `rank_event` |
| 1238–1424 | **spec_text** | `S_TEMPLATES`, `structured_text`, `parse_structured`, `freeform_text`, `assign_freeform`, `freeform_states_truth` |
| 1426–1580 | **simulator** | `simulate`, `first_batch_on_or_after`, `compute_cutoffs` |
| 1582–1979 | **self-checks** | `run_checks`, `affected_lines` |
| 1981–2147 | **output** | `tables`, `CSV_TABLES`, `write_csv`, `generate`, `main` |

---

## 3. Control flow

```mermaid
flowchart TD
    main["main()<br/>parse --seed --out"] --> gen["generate(seed, out)"]
    gen --> build["build(seed)<br/>load free-form pool"]
    build --> loop{"attempt 0..59<br/>rng = Random('gradient-s4:seed:attempt')"}
    loop --> B["_build(rng, seed, pool)"]
    B -- "raise Retry(reason)" --> loop
    loop -- "60 failures" --> exit["SystemExit with the last reasons"]

    subgraph B_stages["_build stages"]
      direction TB
      s1["1 plants / lines / products"] --> s2["2 events: plan_events + families + products"]
      s2 --> s3["3 catalogue: originals, plant_event_parts,<br/>BOM + background parts, resolve_conflicts"]
      s3 --> s4["4 BOM tree + explode() depths and use"]
      s4 --> s5["5 schedule"]
      s5 --> s6["6 scenarios"]
      s6 --> s7["7 notice dates, last delivery, delays"]
      s7 --> s8["8 part ids + rank_event"]
      s8 --> s9["9 stock"]
      s9 --> s10["10 spec_text, compute_cutoffs,<br/>run_checks, tables"]
    end
    B --> s1
    s10 --> files["write 10 CSVs + meta.json + _key/answer_key.json"]
```

### The retry design

Many SCHEMA guarantees are hard to build directly. Examples: a cost tie decided by
at least 3 days, two events that share a line falling in different weeks, and stock
that runs out in every scenario. The generator does not use a constraint solver.
Each stage makes a plausible random choice and raises `Retry("reason")` when it
breaks a rule. `build()` then starts over with a new attempt number. The attempt
number is part of the RNG string, so the output is still a pure function of the seed.
In practice, of seeds 1–15, 7 and 42 all but one succeed on attempt 0; seed 14
fails attempt 0 (`stock cannot both last and run out`) and builds on a later
attempt. Retries are a safety net.

`run_checks` runs last and is the final gate. It collects every broken rule and
raises a single `Retry` that lists them. **A data folder is written only if every
check passed.**

---

## 4. Data model

### `Part` (L294)

| Field | Meaning |
|---|---|
| `key`, `part_id` | internal int key; public id `PRT` + 5 digits (e.g. `PRT00784`, SCHEMA §2) assigned in stage 8 |
| `family`, `dims`, `tol` | family name; `{dimension name: Decimal mm}`; ± tolerance in mm |
| `rating`, `unit` | rating as written, in `unit` (it may be an alternate unit of the same kind); `base_rating` converts it to the kind's base unit |
| `material`, `certs` | canonical material; set of certifications |
| `supplier`, `lead`, `cost`, `status` | supplier id, lead days, unit cost (0.50–500), `active` / `discontinued` |
| `role` | `background`, `original`, `substitute`, `qualifier`, `near_miss`, `lookalike` |
| `event`, `planned_fail` | the event the part was planted for; the single rule it is meant to fail |
| `in_bom`, `freeform`, `devices`, `spec_text` | placement and how its text was written |

### `Event` (L402)

There are 10 events, as the statement requires:
- 6 exact
- 2 needing recertification
- 1 with no qualifying part
- 1 more exact event on the same line, in the same Mon–Sun week as another

Each event has exactly 2 near-misses. Every other active part in the family either
qualifies (planted parts only) or fails two or more hard specs.

There is one `Event` per discontinuation. It holds:
- `kind`: exact substitute, recert substitute, or no substitute
- `tags` and `family`
- `orig`: the discontinued part
- the affected `products` and their `placements` (product, depth)
- the `required` certs
- `notice`, `last_delivery`, `sub_lead` (the winner's `lead_time_days`), `lead`
  (`sub_lead` + `recert_days` if needed; drives the expected arrival) and `delays`
- `event_id` and the affected `lines`
- planning flags: `tie`, `alt_unit`, `lookalike`
- results: `winner`, `winner_recert`, `qualifying`, `rejected`

`arrival(s)` gives the substitute's arrival day in scenario `s`.
`expected_arrival` is the arrival with no delays.

`plan_events(rng)` (L434) decides all of this before any part exists. It sets each
event's kind and tags, which event gets the "recert_shorter" cost tie and which gets
the same-status tie, and which 3 events write their rating in another unit (one of
them exactly equal).

---

## 5. The hard-spec rule (the core of the answer key)

`hard_spec_failures(o, c)` (L321) is the only place where the rule is coded. Every
other function that needs it calls this one: planting, ranking and checks.

1. **Family**: must be equal.
2. **Dimensions**: matched by name; `|c − o| ≤ o.tol` for each one.
3. **Rating**: converted to the original's unit and rounded to 6 decimals; must be `≥` the original. A different kind fails.
4. **Material**: exact canonical match.

`needs_recert(c, required)` (L351): a candidate that passes 1–4 but lacks a required
certification still qualifies. It needs recertification, which adds
`RECERT_DAYS = 30` to its effective lead time.

**Ranking** (`rank_event`, L1192): among qualifying parts, sort by lowest cost, then
by lead time including recert, then by `part_id`. The first one is `winner`.
`rank_event` also confirms the plan:
- the planted substitute won
- every near-miss failed exactly its planned rule
- a no-substitute event has no qualifier
- a cost tie is decided by at least 3 days
- every other qualifier costs at least 2% more

If any of these fails, it raises `Retry`.

`margin_ok` (L337) enforces SCHEMA 6 margins, so that rounding cannot flip a result:
- each dimension difference is either `≤ 0.5×tol` or `≥ 1.5×tol`
- the rating is either `≥` the original or `≤ 0.9×` the original

---

## 6. Planting the parts (L983–1236)

A purely random catalogue would almost never contain the tricky cases the statement
asks for. So each event gets a hand-built neighbourhood around its original:

| Function | Role |
|---|---|
| `variant(rng, o, required, recert=)` | Clones the original and nudges dims, rating, cost and lead *inside* the margins. Gives a qualifying part, with or without the required certs. |
| `apply_failure(rng, o, p, spec, taken)` | Turns a variant into a **near-miss** that fails exactly one rule: a dimension out of tolerance, rating too low, wrong material, or wrong family. Near-misses are made cheaper than the substitute, so "pick the cheapest" is a trap. |
| `to_other_unit(rng, p)` | Rewrites a rating in another unit of the same kind (for example kW → W), keeping the value exact to 3 decimals. |
| `plant_event_parts(rng, e, …)` | Builds one event's full set: original, substitute, extra qualifiers, near-misses, cost ties, alternate-unit ratings, and for some events one cheaper **discontinued look-alike** (`plan_events` gives one to about half the events and always to the no-substitute event; `run_checks` requires at least 3 events with a substitute to have one, SCHEMA 6). Checks everything against `BASE_RANGE`. |
| `far_apart(a, b)` | Keeps the two originals that share a family pair far enough apart that their neighbourhoods do not overlap. |
| `resolve_conflicts` / `push_away` | Background parts are random. If one accidentally qualifies for an event, it is pushed out of tolerance. If two events' planted parts clash, the attempt retries. |

---

## 7. Stage by stage (`_build`, L484)

| # | Lines | Stage | Key rules |
|---|---|---|---|
| 1 | 488 | Plants, lines, products | 3 plants × 4 lines; 40 products assigned to lines |
| 2 | 526 | Events | Kinds and tags from `plan_events`. Families spread over the 7 pairs (3 pairs host 2 events). Affected products prefer lines no other event uses yet. Each event gets placements and depths and its required certs. |
| 3 | 590 | Catalogue | Originals first, then `plant_event_parts`. 590 BOM background parts, balanced so each family keeps ≥ 60 active parts. Non-BOM background up to 1,500. 6–8.5% discontinued. Then `resolve_conflicts`. |
| 4 | 641 | BOM | L1/L2/L3 assemblies, some shared between products. Leaf parts filled in, then event parts placed at their planned depths. `explode()` computes use per product and depth. Each product's deepest part is at depth 3–4. Covers `multi_level`. |
| 5 | 745 | Schedule | Batches per line over 90 days |
| 6 | 764 | Scenarios | 50 scenarios. Scenario 0 is the base case (multipliers 1, no delays). |
| 7 | 796 | Notice dates | A `same_line` pair falls in one week. Any other two events that share an affected line fall in different weeks, so tags hold *exactly*. Also sets `last_delivery_date` and supplier delays. Expected arrival is ≤ day 70. |
| 8 | 827 | Ids and answer | Shuffled public ids, then `rank_event` for every event |
| 9 | 835 | Stock | Event stock is sized from demand across all scenarios, so it runs out in every scenario yet not before the substitute could arrive. Covers `on_order` (arrives at `last_delivery_date`), `quality_hold` and safety stock (`pick_safety`: 5–20 days of normal use). Every other BOM part gets normal-use rows. |
| 10 | 926 | Text, key, checks | `assign_freeform`, then each part's `spec_text`. Then the context dict `ctx`, `compute_cutoffs`, `run_checks`, `tables(ctx)`. |

### Demand arithmetic (used in stock, simulator and checks)

```
batch use = ceil( q6( batch_qty × use_per_product × use_multiplier × (1 + defect_rate) ) )
q6(x)     = x quantised to 0.000001, ROUND_HALF_EVEN
```

All of this is `Decimal`, never `float`, so the generator and a team's code get the
same integer.

---

## 8. `spec_text` (L1238–1424)

**Structured** (`S_TEMPLATES`, S1–S4): four fixed sentence layouts that state family,
dimensions, tolerance, rating with unit, material and certifications.
- `structured_fields(p)` fills a template from the part.
- `parse_structured(text, family)` uses `_template_regex` to parse the text back.

The checks require every structured text to parse back to the exact truth.

**Free-form** (`freeform_text`, L1331): built from the JSON pool, using the SCHEMA 5.3
devices.

| Device | How |
|---|---|
| F1 | each dimension named in words, often with a SCHEMA 5.4 synonym (`dimension_phrases`) |
| F2 | the unit written as a word (`UNIT_WORDS`); skipped when the word equals the symbol (`bar`) |
| F3–F6 | prose tolerance, prose certifications, reordered layouts, distractor sentences (pack size, weight, temperature) |

The devices a part uses are recorded in `p.devices`.

**Who gets free-form** (`assign_freeform`, L1385):
- 10–25% of each family
- originals are always structured
- at least 3 substitutes and at least 4 near-misses are free-form, so the hard cases cannot be solved with a regex

`freeform_states_truth(p)` (L1408) checks that the free-form text really states every
true value. The checks also confirm that S1–S4 cannot parse it.

---

## 9. Simulator and cutoffs (L1426–1580)

`simulate(ctx, s, policy, only=None)` is a joint, day-by-day simulation of scenario
`s` over 90 days, for all events at once (or only the one in `only`).

- **Supply** per event part: on hand + `on_order` arriving at `last_delivery_date`, **once per plant** (stock is per plant and shared by its lines, not added per affected line; `run_checks` self-tests this with `on_order_counted_once_per_plant()` on a hand-made two-line plant). Quality-hold stock is not usable. The substitute arrives at `arrival(s)` (lead + recert + scenario delay).
- **Policy**:
  - `never`: never switch.
  - `"fixed"` (the baseline): each affected line switches at its first batch on or after `notice_date` at whose start the plant's usable old stock is **at or below** `safety_stock` (`<=`); if that never happens, it never switches.
  - *explicit plan*: a switch batch per (event, line).
- **Per batch**: before the switch batch the batch takes the old part; from the switch batch on it needs the substitute to have arrived. If any tracked part it needs is short, the batch **stops**: it uses nothing and is not rescheduled.
- **Returns** `{"stopped": stopped batches per line, "usable": usable old stock per (event, plant) at the end of day 90, "switch": switch batch per (event, line)}`. It does not compute scrap or hours.
- **Scrap** (statement, computed by the caller): usable old-part units left at the end of day 90 × the old part's `unit_cost`, only at plants with at least one affected line, and only where every affected line at that plant has switched (switch batch ≤ its last `batch_no`). **Stoppage hours** = stopped batches × `batch_hours`. Events without a substitute are left out.

`compute_cutoffs(ctx)` (L1544) builds the answer key's best switch per event. It moves
one event at a time, in scenario 0. Candidates run from the first batch on or after
the expected arrival (`first_batch_on_or_after`) up to the last batch + 1 (never
switch). They are ranked by `(stopped > 0, scrap, k)`: no stoppage first, then least
scrap, then earliest.

Results for seed 42:

| Policy | Scrap | Stoppage | Zero-stoppage pairs |
|---|---|---|---|
| Fixed rule | 331M | 6,874 h | — |
| Planning once on scenario 0 | 62.7M | 3,110 h | 256/500 |
| Hindsight | — | — | 500/500 |

This is the gradient the statement asks for.

---

## 10. Self-checks (`run_checks`, L1585)

Every guarantee in the statement and in SCHEMA section 6 is re-checked from the
finished `ctx`, independently of how it was built:

| Block (line) | Checks |
|---|---|
| 1602 sizes | table sizes (≥ 3 plants, ≥ 12 lines, ≥ 3 lines per plant, ≥ 40 products), planted counts per event, ≥ 60 active parts per family, discontinued share; `as_of_date` is a Monday; BOM depth (deepest part 3–4, any part 1–4); scenario 0 is normal conditions (multiplier 1, no defects) and every scenario value is in range |
| 1688 spec_text | structured texts round-trip; free-form texts are not parseable by S1–S4 and state every truth; free-form shares per family; ≥ 3 substitutes and ≥ 4 near-misses free-form; devices recorded |
| 1732 traps | margins; ≥ 3 alternate-unit ratings, one exactly equal; ≥ 2 cost ties, one `recert_shorter`; near-misses cheaper than the substitute; ≥ 3 cheaper discontinued look-alikes |
| 1800 dates and tags | affected lines as planted and at most one per plant per event; notice and last-delivery order; expected arrival ≤ day 70; each of `multi_level`, `recert`, `late_substitute`, `quality_hold`, `same_line` set **exactly** when its condition holds |
| 1871 stock | stock rules; safety stock 5–20 days of normal use on every row |
| 1895 statement | the part runs out in every scenario; hindsight gives zero stoppage in ≥ 95% of (scenario, line) pairs; the fixed rule never switches before notice; cutoffs are consistent with the joint simulation |
| 1938 schedule and key | schedule integrity (`batch_no` gapless, batches inside the 90 days, each product on its own line, daily cap, products per line); `qty_per` range; unique `part_id` |

All failures are collected, then raised together as one `Retry`.

---

## 11. Output (`tables`, L1984)

`tables(ctx)` is the only function that knows the CSV column names in SCHEMA section 4.
It turns `Part`, `Event` and the schedule into rows. It also builds:

- **`answer_key`**: `{"statement": 4, "seed", "records": {"events", "cutoffs"}}`.
  - `events`, one per event: `event_id`, `correct_substitute` (`part_id` or `null`), `needs_recert` (`false` when there is no substitute), `rejected` (`[{part_id, failed_spec}]`, the 2 near-misses), `tags`, and `qualifying`: every qualifying `part_id`, a plain sorted list with no recert marking (SCHEMA §7).
  - `cutoffs`, from `compute_cutoffs`: `event_id`, `line_id`, `best_switch_batch_no`, one per event with a substitute and affected line.
- **`meta`**: `statement` (4), `seed`, `as_of_date`, and `params: {recert_days: 30}`.

`generate()` writes the 10 CSVs (in `CSV_TABLES` order), `meta.json` and
`_key/answer_key.json`. It returns the row counts, which `main()` prints.

---

## 12. How to change things

| You want to… | Edit |
|---|---|
| Change sizes (parts, products, scenarios) | constants at L43–59; `run_checks` reads the same constants |
| Add a unit, material alias or family | `UNITS` / `UNIT_WORDS` / `MATERIAL_ALIASES` / `PAIRS`; these must match SCHEMA section 3 |
| Add free-form phrasing | `templates/spec_text_freeform.json`, keeping the `{placeholders}` |
| Add a new trap type | plant it in `plant_event_parts`, confirm it in `rank_event`, and assert it in `run_checks` |
| Change the switching rules | `simulate` and `compute_cutoffs`; the statement checks at L1895 will tell you if a guarantee breaks |
| Debug a seed that won't build | `build()` exits (`SystemExit`) with the last 3 `Retry` reasons when it gives up |

**Rule of thumb:** every guarantee lives in three places. It is planted in a build
stage, confirmed locally (`rank_event` or a `Retry` in the stage), and re-checked
globally in `run_checks`. If you change one place, change the other two.
