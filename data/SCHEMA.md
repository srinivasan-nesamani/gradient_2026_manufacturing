# data/SCHEMA.md: Statement 4 (Manufacturing), agreed layout

Both Manufacturing teams commit this exact file as `data/SCHEMA.md`. The judges score with it. It covers only what the statement leaves open, plus the `spec_text` vocabulary the statement asks both teams to agree here. Anything the statement fixes (files, columns, sizes, the hard-spec rule, limits, moves, simulation rules, the fixed rule, scoring, planted counts, pass test) still applies and cannot be changed here. Where this file and the statement disagree, the statement wins.

Version 1\. The file is binding as written. Both teams may switch a "Choice made for you" (last sections) to its listed alternative together, by Tuesday 8 Dec, 12:00. After that it is frozen.

---

## 1\. General formats (from the handbook, restated)

- CSV: UTF-8, header row, comma-separated, text containing commas in double quotes.  
- Dates `YYYY-MM-DD`. Weeks run Monday to Sunday.  
- Lists inside a cell are pipe-separated (`a|b|c`). Booleans `true` / `false`. Empty cell \= no value.  
- Money is in US dollars, no currency symbol. `unit_cost` has two decimals.  
- `meta.json`: `{"statement": 4, "seed": n, "as_of_date": "YYYY-MM-DD", "params": {"recert_days": 30}}`. No other params. `as_of_date` is a Monday.  
- Day 1 is `as_of_date`; day 90 is `as_of_date` \+ 89 days.  
- No extra columns in any file. Columns appear in the order the statement lists them.  
- There is no document folder. The only free text is `spec_text` (section 5).

## 2\. Ids

All ids are zero-padded, so string order equals numeric order ("lowest `part_id`" is a plain string comparison).

| Entity | Format | Example |
| :---- | :---- | :---- |
| Plant | `PL` \+ 1 digit | `PL1` |
| Line | `L` \+ 2 digits | `L07` |
| Product | `PRD` \+ 3 digits | `PRD014` |
| Assembly (bom.csv only) | `ASM` \+ 4 digits | `ASM0213` |
| Purchased part | `PRT` \+ 5 digits | `PRT00784` |
| Supplier | `SUP` \+ 3 digits | `SUP042` |
| Event | `EV` \+ 2 digits | `EV03` |
| Scenario | integer 0 to 49 | `17` |

## 3\. Value lists

All names below are generic industry terms. No supplier, brand, real part number or person appears anywhere in the data.

- `status`: `active`, `discontinued`.

- `failed_spec`: `family`, `dimension`, `rating`, `material`.

- Tags: `multi_level`, `recert`, `late_substitute`, `quality_hold`, `same_line`.

- **Certifications (6), exact spelling, case and spaces:** `ISO 9001`, `IATF 16949`, `RoHS`, `REACH`, `CE`, `ATEX`.

- **Rating kinds and units.** Unit symbols are case-sensitive. Every factor is a power of ten. The base unit of each kind is the one with factor 1\.

| Kind | Units (factor to the base unit) | Unit words allowed in free-form text |
| :---- | :---- | :---- |
| load | `N` (1), `kN` (1000) | newtons, kilonewtons |
| current | `mA` (0.001 A), `A` (1) | milliamps, amps |
| pressure | `kPa` (1), `bar` (100), `MPa` (1000) | kilopascals, bar, megapascals |
| torque | `Ncm` (0.01 Nm), `Nm` (1) | newton centimetres, newton metres |
| voltage | `V` (1), `kV` (1000) | volts, kilovolts |
| power | `W` (1), `kW` (1000) | watts, kilowatts |

- **Part families (14), in 7 sibling pairs.** Siblings share their dimension list, rating kind and materials, so a part in the sibling family can fail `family` alone. No two pairs share a dimension list.

| Pair | `part_family` (display name) | Dimensions, in this order | Rating kind | Materials |
| :---- | :---- | :---- | :---- | :---- |
| 1 | `ball_bearing` (Ball bearing), `roller_bearing` (Roller bearing) | bore, outer diameter, width | load | chrome steel, stainless steel 304, stainless steel 316 |
| 2 | `hex_bolt` (Hex bolt), `dowel_pin` (Dowel pin) | diameter, length | load | carbon steel, stainless steel 304, stainless steel 316, brass |
| 3 | `relay` (Relay), `contactor` (Contactor) | length, width, height | current | PA66, PBT, polycarbonate |
| 4 | `o_ring` (O-ring), `quad_ring` (Quad ring) | inner diameter, cross section | pressure | NBR, FKM, EPDM, silicone |
| 5 | `spur_gear` (Spur gear), `helical_gear` (Helical gear) | pitch diameter, face width, bore | torque | alloy steel, brass, POM |
| 6 | `capacitor` (Capacitor), `snubber_capacitor` (Snubber capacitor) | diameter, height | voltage | polypropylene, polyester, ceramic |
| 7 | `dc_motor` (DC motor), `gear_motor` (Gear motor) | frame diameter, length, shaft diameter | power | aluminium, cast iron, rolled steel |

- **Tolerances** (mm, one per part): pairs 1, 5: `0.01`, `0.02`, `0.05`. Pairs 2, 6: `0.05`, `0.10`, `0.20`. Pairs 3, 4, 7: `0.10`, `0.20`, `0.50`.

- **Ranges:** every dimension is between 1.00 and 400.00 mm. Ratings, in the kind's base unit: load 200 to 80,000 N; current 0.1 to 100 A; pressure 100 to 40,000 kPa; torque 0.5 to 500 Nm; voltage 25 to 3,000 V; power 5 to 15,000 W.

## 4\. Files: agreed details per column

**plants.csv, lines.csv**

- At least 3 plants and 12 lines (the statement's sizes are minimums). Each plant has at least 3 lines.  
- `batch_hours`: whole number, one of 4, 6, 8, 12\. `setup_minutes`: whole number, 15 to 120\. The simulation does not use `setup_minutes`.

**products.csv**

- Each line makes 2 to 5 products. `required_certifications`: 0 to 3 names from the list, pipe-separated; empty means none.

**bom.csv**

- `parent_id` is a product or an assembly. `child_id` is an assembly or a purchased part.  
- A (parent\_id, child\_id) pair appears once. No cycles. Every assembly appears as both a parent and a child. Assemblies may be shared between products.  
- `qty_per`: greater than 0, at most 2 decimals, 0.25 to 8\.  
- Depth counts edges from the product. Every product's deepest part is at depth 3 or 4\. A purchased part sits at depth 1 to 4\.

**parts\_catalogue.csv**

- At least 1,500 rows: every purchased part in bom.csv (at least 600\) plus parts not in the bill of materials.  
- `status`: the 10 event parts are `discontinued`. Every other bom.csv part is `active`. In all, 5% to 10% of the catalogue is `discontinued`.  
- Every family has at least 60 active parts.  
- `lead_time_days`: whole number, 5 to 60\. `unit_cost`: 0.50 to 500.00.  
- `spec_text`: section 5\. Never contains `|` or a line break.

**stock.csv**

- One row for every bom.csv purchased part at every plant, zeros included. Parts not in bom.csv have no rows.  
- All four quantities are whole numbers \>= 0\. `quality_hold_qty` \<= `on_hand`.  
- `on_order` is 0 except for event parts.  
- `quality_hold_qty` is 0 except for event parts tagged `quality_hold`.  
- "A day of normal use" (for the statement's safety-stock check) \= the plant's scenario-0 use of the part over the 90 days, with every batch running and no switch, divided by 90\. Where that is zero, `safety_stock` is 0\.

**schedule.csv**

- Dates cover day 1 to day 90 only. A line may have days with no batches.  
- A line runs 0 to 24 / `batch_hours` batches a day. `batch_no` starts at 1 on each line and goes up by 1 with no gaps, in date order.  
- `product_id` is always a product made on that `line_id` (products.csv). `batch_qty`: whole number, 20 to 500\.

**discontinuations.csv**

- One event per part. `as_of_date` \<= `notice_date` \<= `as_of_date` \+ 28 days. `notice_date` \<= `last_delivery_date` \<= `notice_date` \+ 21 days.

**scenarios.csv**

- A row for every scenario, every one of the 90 days and every line, batches or not.  
- `use_multiplier`: 0.700 to 1.400, three decimals. `defect_rate`: a fraction, 0.0000 to 0.0800, four decimals.

**scenario\_delays.csv**

- A row for every scenario and all 10 events. `supplier_delay_days`: whole number \>= 0\.  
- For an event tagged `late_substitute`, the delay is 3 to 21 days in at least 10 and at most 25 of scenarios 1 to 49, and 0 in the rest.

## 5\. spec\_text format

The structured style is shared word for word, so either team's rules can read either team's structured text. The free-form style is each team's own wording, within the closed list in 5.3.

### 5.1 What every spec\_text states

- Each of the family's dimensions once, in mm.  
- One tolerance in mm, symmetric, applying to every dimension.  
- One rating: a number and a unit of the family's rating kind.  
- One material, from the family's list (canonical name, or in free-form text an alias from 5.4).  
- The part's certifications, or that it has none.

Nothing else in the text uses mm or a rating unit. Digits inside certification and material names (`ISO 9001`, `stainless steel 316`, `nylon 66`) are part of the name. Other numbers allowed only in free-form text: weight in `g`, operating temperature in `°C`, pack size as a bare count.

**Numbers:** digits, `.` as the decimal point, no thousands separators. Dimensions always have two decimals (`25.00`). Tolerances have two decimals (`0.05`). Ratings have 0 to 3 decimals (`1500`, `1.5`, `12.25`).

### 5.2 Structured templates (closed list)

| Id | Template |
| :---- | :---- |
| S1 | `{Family}, {dims_x} mm, tolerance ±{tol} mm. Rating {rating} {unit}. Material: {material}. Certifications: {certs}.` |
| S2 | `{Family} / {dims_named} / ±{tol} mm / {rating} {unit} / {material} / certs: {certs}` |
| S3 | `{material} {family}; size {dims_x} mm (+/-{tol} mm); rated {rating} {unit}; certified: {certs}.` |
| S4 | `Dimensions: {dims_named}. Tol. {tol} mm. Rated {rating} {unit}. Made of {material}. {certs_sentence}` |

Fields:

- `{Family}`: display name from section 3\. `{family}`: the same in lower case (`ball bearing`).  
- `{dims_x}`: values in family order joined by `x` (`25.00 x 52.00 x 15.00`).  
- `{dims_named}`: `<name> <value> mm` in family order joined by `,`  (`bore 25.00 mm, outer diameter 52.00 mm, width 15.00 mm`).  
- `{unit}`: a unit symbol. `{material}`: the canonical name only.  
- `{certs}`: names joined by `,` , or `none`. `{certs_sentence}`: `Certified to ISO 9001, RoHS.` or `No certifications.`

Example (S1): `Ball bearing, 25.00 x 52.00 x 15.00 mm, tolerance ±0.02 mm. Rating 14.2 kN. Material: chrome steel. Certifications: ISO 9001, RoHS.`

### 5.3 Free-form style (closed list of devices)

A free-form text matches none of S1 to S4 and uses at least two of these devices:

| Id | Device | Example fragment |
| :---- | :---- | :---- |
| F1 | Specs in sentences, in any order; dimensions named, by name or synonym (5.4), never as `a x b x c` | `It is 15.00 mm wide, with a 25.00 mm bore and 52.00 mm OD.` |
| F2 | Unit written as a word from section 3 | `handles up to 14.2 kilonewtons` |
| F3 | Material written as an alias (5.4) | `machined from 316 stainless` |
| F4 | Certifications in prose; names still spelled exactly | `Carries the CE mark and meets RoHS.` / `No third-party approvals.` |
| F5 | Tolerance in prose | `held to 0.02 mm either side` / `plus or minus 0.02 mm` |
| F6 | Distractors from 5.1 (weight, temperature, pack size) | `Sold in packs of 10, 38 g each, for -20 to 120 °C.` |

Rules:

- A free-form text states every spec in 5.1 exactly once, with no negations, ranges or hedges on a spec (never `not rated above 24 V`, never `about 25 mm`).  
- Each team writes its own free-form templates (at least 12\) in `data/templates/`, and never shares them. The generator fills them from the structured truth; it never calls a model.

Example (free-form, o\_ring family): `Nitrile rubber ring with an inside diameter of 24.60 mm and a 3.53 mm cord, plus or minus 0.10 mm. Good for 25 bar. Meets RoHS and REACH. Packs of 50.`

### 5.4 Dimension synonyms and material aliases (free-form only)

| Dimension | Synonyms |
| :---- | :---- |
| bore | inner bore |
| outer diameter | OD, outside diameter |
| inner diameter | ID, inside diameter |
| cross section | cord, section |
| width / length / height | wide / long / high, tall |
| diameter | dia. |
| pitch diameter | pitch circle |
| face width | face |
| frame diameter | frame |
| shaft diameter | shaft |

&nbsp;

| Canonical material | Aliases |
| :---- | :---- |
| chrome steel | bearing steel, chromium steel |
| carbon steel | plain carbon steel |
| stainless steel 304 | 304 stainless, A2 stainless |
| stainless steel 316 | 316 stainless, A4 stainless |
| alloy steel | low-alloy steel |
| rolled steel | sheet steel |
| brass | yellow brass |
| PA66 | nylon 66, polyamide 66 |
| PBT | polybutylene terephthalate |
| polycarbonate | PC |
| NBR | nitrile rubber, nitrile |
| FKM | fluoroelastomer, fluorocarbon rubber |
| EPDM | ethylene propylene rubber |
| silicone | silicone rubber, VMQ |
| POM | acetal, polyoxymethylene |
| polypropylene | PP film |
| polyester | PET film |
| ceramic | ceramic dielectric |
| aluminium | aluminum |
| cast iron | grey iron |

An alias names its canonical material. "Exactly the same material" compares canonical names.

### 5.5 How a spec\_text is read against the hard-spec rule

- A dimension is matched by its canonical name. A candidate that does not state one of the original's dimensions fails `dimension` for it. So a part from another pair always fails `family` and `dimension`.  
- Every part's rating is of its family's kind.  
- The tolerance used is the original's (statement); a candidate's own tolerance is ignored.

### 5.6 How many free-form texts

- In every family, at least 10% (rounded up) and at most 25% of active parts are free-form.  
- Event parts (the originals) always use a structured template.  
- At least 3 of the 9 correct substitutes and at least 4 of the 20 near-misses are free-form.

## 6\. Planted cases: what the generator guarantees

Sizes and planted counts are the statement's. On top of them, the generator checks each of these and fails the run if one does not hold.

**Spec text**

- Every structured text parses back, by the S1 to S4 templates, to exactly its truth.  
- Every free-form text matches none of S1 to S4, and contains each truth value as written in 5.1 (the number strings, the unit symbol or word, the canonical material or an alias, each certification name).

**Safety margins around the hard-spec rule.** These hold for every active part in the same pair as an event's original, measured against that original, on the values as written:

- Each dimension differs from the original's by at most 0.5 x tolerance, or by at least 1.5 x tolerance. The boundary never decides an answer.  
- Each rating is at least the original's (exactly equal is allowed, also in another unit) or at most 0.9 x the original's.  
- At least 3 events have a qualifying part or near-miss whose rating is in a different unit from the original's, and at least 1 of those is exactly equal after conversion.

**Substitutes and near-misses**

- Correct substitutes and near-misses are not in bom.csv, and no part is planted for two events.  
- The 7 exact events (including the `same_line` one): the correct substitute holds every required certification. The 2 `recert` events: every qualifying part lacks at least one.  
- Every other qualifying part costs at least 2% more than the correct substitute, except planted cost ties: at least 2 events have another qualifying part with the same `unit_cost`. In at least one, the tied part needs re-certification and has a shorter `lead_time_days` but a longer lead time once `recert_days` is added. On every tie, lead times including `recert_days` differ by at least 3 days, so `part_id` never decides.  
- Each near-miss has a lower `unit_cost` than its event's correct substitute.  
- At least 3 events have a discontinued part, not in bom.csv, that would otherwise qualify and is cheaper than the correct substitute.

**Dates and arrival**

- The correct substitute's expected arrival is at most `as_of_date` \+ 70 days.  
- In scenario 0, every affected line has a batch, within the limits, at which switching gives zero stoppage on that line.

**Tags.** A tag is set exactly when its condition holds:

| Tag | Condition | Minimum |
| :---- | :---- | :---- |
| `multi_level` | the part is in 2 or more products, at 2 or more different depths | 3 events |
| `recert` | the correct substitute needs re-certification | exactly 2 |
| `late_substitute` | some scenario has `supplier_delay_days` \> 0 | 2 events with a substitute |
| `quality_hold` | `quality_hold_qty` is 10% to 40% of `on_hand` at every plant with an affected line | 2 events |
| `same_line` | two events share an affected line and have notice dates in the same Monday-to-Sunday week; the partner is one of the events with a substitute | exactly 2 |

- `make data` runs in under 10 minutes.

## 7\. Answer key details

- `events`: `correct_substitute` is a `part_id` or `null` (the statement's "empty"); `tags` and `rejected` are lists.  
- `events` also carries one extra field, `qualifying`: every active part other than the original that passes the hard-spec rule for that event, as a list of `part_id` (empty if none). The judges use it for "never a part that fails a hard spec": a non-null `substitute` that is not in `qualifying` fails. It is not one of the pairing fields and is not compared with results.  
- `cutoffs`: one record per event with a substitute and affected line. `best_switch_batch_no` is always a whole number. It is computed one event at a time, with only that event's part tracked. The generator then replays all cutoffs together in scenario 0 and checks zero stoppage on every affected line, so the two ways of computing it agree.  
- The answer key is `_key/answer_key.json` only (handbook). There is no other file in `_key/`.

## 8\. System output conventions (results.json)

- **events:**

  - `substitute` is a `part_id` or `null`. `needs_recert` is `false` when `substitute` is `null`.  
  - `rejected` is a list of `{part_id, failed_spec}`, empty if none, never `null`.  
- **switches:**

  - `scenario_id` is an integer. `switch_batch_no` is an integer or `null`. A value above the line's last `batch_no` is allowed and means the line has not switched.  
  - `moves` is a list in date order, empty if none. Several moves on one date are listed in the order they happen. `date` is `YYYY-MM-DD`, from day 1 to day 90\.  
  - `from_batch` is an integer or `null`; `to_batch` is always an integer, different from `from_batch`.  
  - For the 3-batch limit, a `from_batch` of `null` counts as the line's last `batch_no` \+ 1 (a line with no switch point never switches, like any value above its last batch). Every other value counts as written, so "not switched" is best written as the last `batch_no` \+ 1\.  
  - The first move's `from_batch` is the plan made before day 1 (`null` if there was none). Each later move's `from_batch` is the previous move's `to_batch`. `switch_batch_no` is the last move's `to_batch`, or the plan made before day 1 when there are no moves.  
  - A move dated d touches only batches that have not run: `to_batch`, and `from_batch` when not null, are each at least the line's first `batch_no` dated on or after d (its last `batch_no` \+ 1 if there is none).  
  - The limits (expected arrival, and when a delay becomes known) use the answer key's correct substitute and its lead time, as the replay does.  
- **Evidence:** `events` cite at least the catalogue rows of the original, the substitute and every rejected part. `switches` cite at least the `stock.csv` row of the part at the line's plant. For `parts_catalogue.csv`, `quote` is a verbatim piece of `spec_text` or `null`.

- **Evidence ids:**

| Source | id |
| :---- | :---- |
| `plants.csv` | `plant_id` |
| `lines.csv` | `line_id` |
| `products.csv` | `product_id` |
| `bom.csv` | `parent_id|child_id` |
| `parts_catalogue.csv` | `part_id` |
| `stock.csv` | `part_id|plant_id` |
| `schedule.csv` | `line_id|batch_no` (statement) |
| `discontinuations.csv` | `event_id` |
| `scenarios.csv` | `scenario_id|date|line_id` |
| `scenario_delays.csv` | `scenario_id|event_id` |
| `meta.json` | the param name, e.g. `recert_days` |

## 9\. Hand-labelled set

100 (event, candidate) pairs, 10 per event. They include every event's correct substitute and both near-misses, and at least 30 free-form texts. The rest are active parts from the original's family or its sibling. The labeller sees only the two spec texts, `part_family`, the required certifications of the products that use the original, and the hard-spec rule.

File: `research/hand_labels.csv` with `event_id, part_id, style, human_label, generator_label, agree, cause`. A label is `qualifies`, `needs_recert`, or the failed specs pipe-separated in the order `family|dimension|rating|material`. `style` is `structured` or `free_form`.

## 10\. Choices made for you

The statement can be read more than one way on the points below, so this file picks one: the **Default**. Build to the default.

- To switch a choice to its **Alternative**, both teams on this statement must agree. Write the change into this file, in every section it touches, raise the version number, and both teams commit the same file by **Tuesday 8 Dec, 12:00**. Tell your mentor.  
- If the two teams don't both agree, the default stays.  
- Only the listed alternative can be chosen. For anything else, ask your mentor.  
- A statement with only one team: that team may switch on its own, and writes the change here by the same deadline.  
- After the deadline this file is frozen, and the judges score with it.

**C1. Free-form planted parts**

- Default: at least 3 of the 9 correct substitutes and 4 of the 20 near-misses have free-form spec text.  
- Alternative: no minimum; planted parts are free-form at the family rate.

**C2. Material aliases**

- Default: free-form text may name a material by an alias listed in this file.  
- Alternative: canonical material names everywhere.

**C3. Dimensions**

- Default: matched by name; a missing dimension fails `dimension`.  
- Alternative: compared by position.

**C4. Cutoffs**

- Default: computed one event at a time, then checked together.  
- Alternative: a joint search across events that share a line.

**C5. A move from `null`**

- Default: counts as moving from the last `batch_no` \+ 1\.  
- Alternative: counts as 0 (the first placement is free).

**C6. Hand-labelled set**

- Default: binding as section 9 describes.  
- Alternative: a suggestion only.

**C7. Ratings**

- Default: exactly equal ratings are planted on purpose (the statement fixes their rounding).  
- Alternative: ratings are also kept off the boundary.

**C8. A day of normal use**

- Default: scenario-0 use over 90 days, divided by 90\.  
- Alternative: per day with batches.

**C9. Certification names**

- Default: real standard names (ISO 9001, IATF 16949, RoHS, REACH, CE, ATEX).  
- Alternative: invented names.

**Fixed by the organisers** (how the judges score; not open to change):

- The answer key carries the extra field `qualifying`; the judges use it for "never a part that fails a hard spec".  
- No move touches a batch that has already run, and `to_batch` is never null. A move that breaks this counts as a move outside the limits.  
- The limits are checked with the answer key's substitute and its expected arrival, as the replay is.

## 11\. Sign-off

| Role | Name | Date |
| :---- | :---- | :---- |
| Manufacturing team A |  |  |
| Manufacturing team B |  |  |
| Mentor (told of any change) |  |  |

&nbsp;