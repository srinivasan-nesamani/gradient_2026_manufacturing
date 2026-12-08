# DESIGN.md: Statement 4 system design

Status: **DRAFT v0.3 (Tue 8 Dec)**, to be confirmed at the team call. Items marked
**TBD** are not decided: don't build on them without asking. When the team changes
anything here, bump the version and add a line to §7 Decisions.

Rules live in `AGENTS.md`; data, ids and answer key in `data/SCHEMA.md` (wins over this
file). This file says **what we build**: the blocks, what each takes and returns, and
how they chain, the statement rules they implement (§0), and the decisions so far
(§7). Ids below use SCHEMA §2 formats (`PRT00784`, `EV03`, `L07`, `PL1`, `PRD014`).

## 0. Statement 4 binding rules (implement EXACTLY; judges replay with these)

Condensed from `docs/statement_4.md` (it wins on any doubt).

**Hard-spec rule.** Candidates = active parts other than the original. Qualifies if:
same `part_family` · every dimension within ± original's tolerance in mm (boundary
included) · rating ≥ original's, compared after converting to the original's unit
and rounding to 6 decimals (a rating of another kind, e.g. A vs kN, fails `rating`) ·
material exactly the same. Missing a certification required by any product whose
BOM contains the part → still qualifies but `needs_recert`, adding `recert_days` to
lead time. Several failing dimensions = one `dimension` failure.
Reading specs (canonical names, missing dimension, own tolerance ignored): SCHEMA
§5.4–5.5. Sibling-family near-misses can fail `family` alone, so `rejected` scans the
sibling family: SCHEMA §3.
Pick: lowest `unit_cost` → shortest lead time incl. recert → lowest `part_id`.
`failed_spec` values: family, dimension, rating, material.

**Approval and limits.** Engineer approves the substitute once. Then the switch point
is tuned unattended: per (event, line, scenario) the sum of |to_batch − from_batch|
over a day's moves ≤ 3; never earlier than the first batch dated on/after the
substitute's EXPECTED arrival. The plan made before day 1 is not a move. A move
dated d happens before day d's batches and may use only scenario rows dated before
d, and a delay only from the expected arrival date on (no peeking at future data). Every move recorded; rollback supported.
Move conventions (null `from_batch` = last batch_no + 1, `to_batch` never null, move
chaining, only unrun batches, limits checked with the answer key's substitute):
SCHEMA §8 and C5.

**Simulation** (90 days from `as_of_date`; `stock.csv` = start of as_of_date):
- All events simulated together; only discontinued parts of events with a substitute
  are tracked.
- Stock per plant, shared by its lines. Each day batches run in (line_id, batch_no)
  order, taking parts at the start.
- Usable old stock = on_hand − quality_hold_qty (hold never released; safety stock
  is usable). All on_order arrives at the start of last_delivery_date; nothing after.
- Use per product unit = sum over every BOM path of the product of qty_per
  (ignore intermediate stock). Batch need = batch_qty × use × use_multiplier ×
  (1 + defect_rate), rounded to 6 decimals (mode open, §7 Open #8; generator uses
  ROUND_HALF_EVEN), then UP to a whole unit.
- Batches before switch batch use the old part; switch batch and later use the
  substitute.
- Substitute ordered on notice_date; usable in any quantity at every plant from
  notice_date + lead_time_days (+ recert_days if needed) + scenario
  supplier_delay_days. Expected arrival excludes the delay (known on that date).
- A batch without enough parts doesn't run, uses nothing, isn't rescheduled, and
  counts as stopped.
- Affected lines: lines with a batch on/after notice_date of a product whose BOM
  contains the part. Null or missing switch → never switches. Switched = switch
  batch ≤ last scheduled batch_no.
- Simulator never draws random numbers.
- Fixed rule (baseline): switch at the first batch on/after notice_date at whose start
  the plant's usable old stock ≤ safety_stock; else never.
- Scrap = usable old units left at end of day 90 × old unit_cost, only at plants with
  ≥ 1 affected line where ALL affected lines switched. Stoppage hours = stopped
  batches × batch_hours. Events without a substitute excluded.
- Judges replay every event with the answer key's substitute and its lead time. An
  event we answer null has no switch records, so its lines never switch (stoppage
  once the old part runs out, which happens in every scenario).

**Output (`research/results.json`).**
`events`: event_id, substitute (null if none), needs_recert, rejected
[{part_id, failed_spec}], evidence. `switches`: one per event-with-substitute ×
affected line × scenario: event_id, line_id, scenario_id, switch_batch_no (final;
null = never), moves [{date, from_batch, to_batch}]. Every record carries
`evidence: [{source, id, quote}]` with ids that really exist.
ID_FIELDS: events → event_id; switches → event_id, line_id, scenario_id.
Field conventions, minimum evidence and evidence ids: SCHEMA §8.

**Pass test (on unseen data):** right substitute (part_id AND needs_recert) for ≥ 8/10
events incl. null · never a part failing a hard spec · total scrap over 50 scenarios
≤ ½ fixed rule's (0 if fixed rule's is 0) · zero stoppage in ≥ 90% of scenario×line
pairs · every move within limits.

**Tagged cases to handle:** multi_level, recert, late_substitute, quality_hold,
same_line.

**Research question.** Fixed rule vs optimise once on scenario 0 vs re-plan daily,
over the 50 scenarios; report scrap value and stoppage hours for each. Model-based
comparisons run 2–3× with the spread reported. Hand-labelled set: report the human
vs generator disagreement rate and fix the generator where it was wrong.

**Required techniques (gate, handbook §7).**
- Structured output, validated and repaired when it fails.
- Labelled test set with ≥ 2 methods compared on it (the research question).
- Agent loop with tools and stop conditions, for `choose_substitute`.
- Knowledge graph used by the agent through a tool; raw / clean / KPI layers.
- Approval step + limits, with every move recorded and rollback supported.
- Scorecard written by `make eval`.

**Optional techniques (≥ 2, each measured with vs without; up to 4 points each).**
Hybrid search with reranking (5) · tools served over MCP (8) · context management and
long-term memory (9) · permissions and hooks around tool calls (10) · durable
workflow that survives a restart (11) · orchestrator with subagents (12) · tracing
with cost and latency per step (13) · prompt-injection tests and guardrails (14) ·
small model for simple steps, large for hard ones (15). A technique counts only with
a measured result on a pass-test number, cost, speed or robustness test, reported
honestly. Something the statement already requires counts only if we go beyond it;
the research comparison is not a technique; each technique counts once.

## 1. Data flow

```
DATA_DIR/*.csv ──► raw.* (runner loads them)
   load_tables ──► clean.*            (typed, checked, joined)
   parse_spec_text ──► clean.part_specs   (rules first, AI for free-form)
   compute_part_usage ──► kpi.*       (use per product unit, usable stock, daily need)
   build_bom_graph ──► graph          (agent tool + find_affected)
   find_affected ──► affected lines/batches per event
   check_hard_specs ──► per event: qualifying + rejected candidates (exact code)
   choose_substitute ──► per event: substitute / null, shortlist, reasons  [AI agent]
   [approval: engineer approves substitutes]
   plan_switchover ──► initial switch batch per (event, line)
   replan_switchover ──► per (event, line, scenario): final switch batch + moves
   issue_updates ──► outbox: change notice + purchase order per event
results.json: events ← choose_substitute · switches ← replan_switchover
```

## 2. Blocks (draft)

Types are indicative; owners fix exact pydantic models in their PR and update this table.

| # | Block | Stage | Job (reusable wording) | Inputs | Outputs | Key settings | AI |
|---|---|---|---|---|---|---|---|
| 1 | `load_tables` | 1 | Load and type-check raw tables into clean tables | – (reads raw.*) | table row counts; writes clean.* | – | no |
| 2 | `parse_spec_text` | 1/3 | Turn free-text part specs into structured fields; rules first, model for text rules can't read | parts (part_id, part_family, spec_text) | specs: part_id, part_family, style (S1–S4 / free_form), dims_mm{canonical dimension name: value}, tol_mm, rating, rating_unit, rating_kind, rating_base (kind's base unit), material (canonical, aliases mapped per SCHEMA §5.4), certs (SCHEMA §3 names), parsed_by (rule/model/failed) | method: rules / rules+model; max_model_parts | yes |
| 3 | `build_bom_graph` | 1/2 | Build product ↔ assembly ↔ part ↔ line ↔ plant graph from tables | – (reads clean.*) | node/edge counts; graph | – | no |
| 4 | `compute_part_usage` | 1 | Parts needed per product unit over all BOM paths; usable stock per plant | – (reads clean.*) | writes kpi.part_use_per_unit, kpi.usable_stock | – | no |
| 5 | `find_affected` | 2 | Given a part, find every product, line and batch that uses it from a date | events (event_id, part_id, notice_date, last_delivery_date) | affected: event_id, product_ids, line_ids (≤ 1 per plant), plant_ids, batches (line_id, batch_no, date; evidence id `line_id\|batch_no`), required_certs | – | no |
| 6 | `check_hard_specs` | 3 | Test candidates against a reference spec; name the failed spec | events + specs + required_certs | per event: qualifying [{part_id, needs_recert, lead_time_total, unit_cost}], rejected [{part_id, failed_spec}] (scans own + sibling family, SCHEMA §3/§5.5) | recert_days (from meta), rounding_dp = 6 | no |
| 7 | `choose_substitute` | 3 | Agent: rank qualifying replacements with reasons, or report none | check results + tools (catalogue search, graph, stock, lead times) | events results: event_id, substitute (part_id/null), needs_recert (false if null), rejected (list, never null), evidence (SCHEMA §8 minimum), plus shortlist, reasons (extra fields, not scored) | max_steps, max_events_to_agent, method: rules / agent | yes |
| – | approval step | 3 | Engineer approves substitutes | – | – | – | – |
| 8 | `plan_switchover` | 4 | Choose the initial switch batch per affected line | substitutes + affected + kpi | plans: event_id, line_id, switch_batch_no, expected_arrival | method: fixed_rule / optimise_scenario0 | no |
| 9 | `replan_switchover` | 5 | Adjust switch points day by day within limits; record moves; support rollback | plans + scenarios + delays | switches results: event_id, line_id, scenario_id (int), switch_batch_no (int/null; > last = not switched), moves[{date, from_batch (int/null), to_batch (int, never null)}], evidence (≥ stock row `part_id\|plant_id`) | max_batches_per_day = 3, method: none / daily | no |
| 10 | `issue_updates` | 6 | Write change notices and purchase orders to the outbox | substitutes + plans | planned files; summary | – | optional |

`results:` in usecase.yaml → `events: $choose.results`, `switches: $replan.results`.

## 3. Shared pieces

- **Simulator**: day-by-day replay per §0. Needed by
  `plan_switchover`, `replan_switchover` and `research/eval.py`.
  **TBD**: copy into each (handbook rule for shared code) vs. one `simulate_plan`
  block. Until decided, the sim owner writes it as one pure-Python module with tests;
  it gets copied where needed.
- **Unit conversion + rounding** (N/kN etc.): needed by `parse_spec_text` and
  `check_hard_specs` → copied into each.
- **Reference implementation**: `research/tools/check_gen.py` (independent of
  `data/generate.py`; agrees with the answer key on seeds 42, 7, 14). Start from its
  code when building these blocks, then add the block contract, settings and tests:
  - block 2 `parse_spec_text`: `parse_structured` (S1–S4) and `parse_free_form`
    (rules for the SCHEMA §5.3 devices; reads all 1,500 texts on those seeds, so the
    model is a fallback, not the main path);
  - block 6 `check_hard_specs`: `hard_spec_failures` and the ranking in
    `Checker.check_answers` (cost → lead incl. recert → part_id);
  - blocks 8 and 9: `Checker.simulate` (joint day-by-day replay, fixed rule),
    `Checker.scrap`, `batch_need`, `first_batch_on_or_after`, and the scenario-0
    cutoff search in `Checker.check_answer_key` (= "optimise once on scenario 0").

## 3a. Answer key and hand labels (SCHEMA §7, §9)

`_key/answer_key.json` fields: SCHEMA §7 (may be absent → eval still writes results).
Pairing: events on event_id; switches on (event_id, line_id, scenario_id); lists as sets.

Hand-labelled set (binding, C6): `research/make_hand_label_sheet.py --seed 42` writes
`research/hand_label_sheet.csv` (committed; the labeller fills `human_label` blind) and
`research/hand_label_key.csv` (generator labels; git-ignored until labelling is done).
Then merge both into `research/hand_labels.csv` (columns and label format: SCHEMA §9).

## 4. Open design questions (answers go to §7)

1. Simulator: copy vs. block.
2. `check_hard_specs` separate from the agent (draft: yes; agent calls exact code).
3. `plan` + `replan` as one block with a method setting? (draft: two blocks)
4. Merge `load_tables` + `compute_part_usage`? (draft: separate)
5. ~~Near-misses failing `family`~~: answered, scan the sibling family (SCHEMA §3, §5.5).
6. Agent scope: per-event agent (10 runs) vs. per-part model calls (cost/time).
7. Optional techniques: which 2+.

## 5. Owners (TBD at the call)

| Area | Owner |
|---|---|
| Generator, SCHEMA.md (mentor sign-off), `research/hand_labels.csv` | |
| Simulator, research/eval.py | |
| Blocks 1, 3, 4 | |
| Blocks 5, 6 | |
| Blocks 2, 7 (AI) | |
| Blocks 8, 9 | |
| Block 10, usecase.yaml, demo, CI | |
| Techniques, research runs, decision note | |

## 6. Future scope (not this week; shows reusability)

| Future use case | Reuses | New block |
|---|---|---|
| Defect recall | 3, 4, 5, 6, 7, simulator | quarantine_stock |
| Custom customer spec | 2, 6, 7 | read_customer_spec |
| RFQ to suppliers | 7 | draft_rfq |
| Reprice custom quotes | 4, 7 | reprice_quotes |
| Retrofit offers | 3, 5 | find_installed_base |
| Cost-down / dual sourcing | 2, 6, 7 | – |

## 7. Decisions

Newest first. Format: date · decision or answer · who decided / source. Add a line
whenever the team or mentor settles something; AI tools read this before assuming.

### Decided

- 2026-12-08 · Docs slimmed for AI token use: `AGENTS.md` keeps only rules for every
  task and says which file to read when; statement rules moved to DESIGN §0;
  `docs/DECISIONS.md` merged into this §7. AI tools never commit or push; the human
  commits after reviewing the diff. · team
- 2026-12-08 · Generator verified independently: 37/37 checks pass on seeds 42, 7
  and 14 (`research/tools/check_gen.py`: own spec_text parser, hard-spec rule,
  ranking, simulator and cutoff search; never imports `data/generate.py`). · team
- 2026-12-08 · `run_checks` extended with size, Monday `as_of_date`, BOM-depth,
  scenario (scenario 0 normal, value ranges) and schedule (inside 90 days, product on
  its line) checks. Generated data byte-identical before and after (seeds 42, 7). · team
- 2026-12-08 · Rounding mode of "rounded to 6 decimals" in batch need: half-even and
  half-up gave the same batch need in every case on seeds 42 and 7, but the data does
  not guarantee it, so the question stays **open for the mentor** (Open #8). · team
- 2026-12-08 · Hand-labelling sheet for seed 42 committed
  (`research/hand_label_sheet.csv`); the generator's labels
  (`research/hand_label_key.csv`) stay git-ignored until hand labelling is done. · team
- 2026-12-08 · We are the only team on Statement 4: SCHEMA.md is signed off by our
  mentor; judges run only our generator with their own seeds; the mid-point trial
  data comes from the mentor. · team; handbook ("Where a statement has one team…")
- 2026-12-08 · Precedence: `docs/statement_4.md` (+ `docs/handbook.md`) > `data/SCHEMA.md` > `data/GENERATOR.md` >
  `AGENTS.md` / `docs/DESIGN.md`. · team
- 2026-12-08 · (was Open #1) A near-miss can fail `family` alone (sibling family);
  `rejected` scans the sibling family; other pairs fail family + dimension. ·
  SCHEMA §3 (family pairs), §5.5
- 2026-12-08 · (was Open #2) A move from null counts as from last batch_no + 1. ·
  SCHEMA §8, C5
- 2026-12-08 · (was Open #3) A move never sets null: to_batch is an integer ≠
  from_batch; "not switched" = last batch_no + 1. · SCHEMA §8, §10 (fixed by organisers)
- 2026-12-08 · (was Open #7) spec_text vocabulary: certs, units, 7 family pairs,
  dimension order, materials/aliases, templates S1–S4, devices F1–F6. · SCHEMA §3, §5
- 2026-12-08 · Rules for humans and AI tools live in `AGENTS.md`; Claude Code loads
  it via `CLAUDE.md`. · team
- 2026-12-08 · Workflow: one block per branch/PR, `make check` before every push,
  one review before merge. · team
- 2026-12-08 · New packages only via `uv add`, commit `pyproject.toml` + `uv.lock`. · team

### Pending (mentor)

- SCHEMA.md sign-off by mentor: **pending** (SCHEMA §11 table is empty).
- SCHEMA §10 deadline (Tue 8 Dec 12:00) passed: confirm with mentor whether choices
  C1–C9 are frozen at their defaults.

### Open (do not assume an answer)

| # | Question | Ask whom | Answer |
|---|---|---|---|
| 4 | Does Permissions/hooks count as an optional technique, given limits are required? (handbook lists it as technique 10) | mentor | |
| 5 | Simulator: copy into each block, or one block? | team | |
| 6 | Which 2+ optional techniques? | team | |
| 8 | Rounding mode of "rounded to 6 decimals" in batch need (generator: ROUND_HALF_EVEN; SCHEMA silent; no difference on seeds 42 and 7). Our simulator must match the judges' scorer. | mentor | |

## 8. Plan and strategy notes

**Phases.** Tue: setup, generator, simulator, block skeletons. Wed AM: dumb end to end
(rules only, fixed rule, no moves) so `make eval` runs. Wed: agent + re-planning.
Thu: research runs, techniques with/without, decision note. Fri AM: freeze, video,
tag `final`. Critical path: skeleton interfaces → dumb end to end → simulator →
replan → research numbers. Working chain first, smarter second.

**Agent scope.** An agent case costs ~25–60 s and $0.05–0.10; `make eval` must take
< 30 min. So rules parse spec_text (`check_gen.py` already reads all 1,500 texts on
seeds 42, 7, 14) and the model is a fallback for unread text. The agent runs per
event (≤ 10) to rank code-qualified parts and explain, with a cap.

**Seed 42 baselines** (50 scenarios): fixed rule $331.2M scrap / 6,874 h; optimise
once $62.7M / 3,110 h with zero stoppage in 256/500 pairs (51%). Daily re-planning
must reach ≥ 90%.

**Hard case: `late_substitute`.** The delay is known only on the expected arrival
date and moves are ≤ 3 batches/day, so long delays risk stoppage. The re-plan
strategy must address this.

**Techniques (decide at the call).** Preferred: prompt-injection tests (spec_text is
untrusted) + one of permissions/hooks (counts only if beyond the required limits:
ask the mentor), tracing, durable workflow.
