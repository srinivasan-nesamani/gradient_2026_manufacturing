# Decision note: Re-plan the switch point daily; accept the generated labels as reference

Team: 4 | Vertical: Manufacturing — Statement 4 | Date: 9 December 2026, updated 15 December 2026

## Main research decision (15 December 2026)

**Question (statement 4):** when should each affected line switch to the substitute, so
that scrap of the old part and production stoppage are both minimised, when demand and
defects change every day and suppliers can be late?

**Methods compared** (50 scenarios each, replayed by `research/simulator.py` as the
judges do; same substitutes):

| Method | What it does |
|---|---|
| Fixed rule (statement baseline) | switch at the first batch on or after the notice date when usable old stock is at or below safety stock |
| Optimise once (block 9) | plan the best switch batch once, before day 1, from the schedule and stock |
| Re-plan daily (block 10) | every simulated morning, move the switch point toward the new best batch, at most 3 batches a day, never before the substitute arrives, no peeking at future days |

**Results, seed 42** (source: `research/scorecard.md`, written by `make eval`):

| Method | Scrap | vs fixed rule | Stoppage h | Zero-stoppage pairs |
|---|---:|---:|---:|---:|
| Fixed rule | $331,186,074.95 | - | 6,874 | 41.2% (206/500) |
| Optimise once | $62,719,470.75 | 18.9% | 3,110 | 51.2% (256/500) |
| Re-plan daily | $40,314,666.41 | 12.2% | 0 | 100.0% (500/500) |

Pass test (scrap at most 50% of the fixed rule's, zero stoppage in at least 90% of
scenario x line pairs, every move within limits): re-plan daily **PASS** (2,552 of
2,552 moves within limits); optimise once **FAIL** (51.2% zero stoppage).

**Seeds 7 and 14** (source: `research/block_10/replan/results.md`): re-plan daily with
the chosen setting passes on 3/3 seeds: seed 7 12.7% scrap, 100.0% zero stoppage;
seed 14 11.4%, 100.0%. Optimise once fails on all three (54.3% and 60.0% zero stoppage).

**Decision: re-plan daily (block 10), forecasting each line's use with the maximum of
the last 7 days.** Ten re-plan settings were compared on 3 seeds; all pass. Forecasts
using the mean (3 or 7 days) give slightly less scrap (about 11.0% vs 12.1% of the fixed
rule's) but leave 53-58 stoppage hours; the maximum of 7 days gives 0 stoppage hours
on all 3 seeds. The statement's goal is no stoppage, so we accept about 1 percentage
point more scrap for zero stoppage. Block 10's defaults are set to it.

**Substitutes** (stage 3-4, same run): 10/10 right, 0 failing a hard spec, rejected
lists 10/10 exact: pass test PASS. On the hard test set (20 spec texts the rules cannot
read) the agent raises this from 4/10 (code only) to 10/10, 0 unsafe
(`research/block_8/agent/results.md`). Techniques with/without: `research/scorecard.md`.

The sections below record the earlier check (9 December) that the generated labels
are a reliable answer key for this research.

## Label check (9 December): question

Are the manufacturing specification texts and generator-derived labels consistent with the agreed substitute qualification rules?

Can the generated labels be used as a reliable reference for evaluating specification-matching methods?

## Label check: methods compared

| Method | How it works | Cost per run |
|---|---|---|
| A: Independent labeling | Evaluate original and candidate specifications against the agreed qualification rules, with AI assistance and without viewing generator labels. | Not measured |
| B: Generator labeling | Derive expected labels from the generator's underlying structured specification values and certification requirements. | $0.00 API cost |

This comparison validates the dataset and generator consistency. It is separate from the required research comparison of two specification-matching methods.

## Data

| Parameter | Value |
|---|---|
| Problem statement | 4 — Manufacturing |
| Generator | `data/generate.py` |
| Seed | 42 |
| Total candidate records | 100 |
| Discontinuation events | 10 |
| Candidates per event | 10 |
| Structured specifications | 60 |
| Free-form specifications | 40 |
| Matching keys | `event_id`, `part_id` |

The dataset includes qualifying substitutes, planted near-misses and additional active candidates from the original or sibling part families.

Each candidate was independently evaluated against the following qualification rules:

- **Family:** Candidate must belong to the required part family.
- **Dimension:** All required dimensions must satisfy the original tolerances.
- **Rating:** Candidate rating must meet or exceed the required rating using compatible units.
- **Material:** Candidate material must satisfy the required material specification.
- **Certification:** Candidates satisfying all hard specifications but missing required certifications are labelled `needs_recert`.

Multiple hard specification failures are recorded in the order `family|dimension|rating|material`. Candidates satisfying all requirements are labelled `qualifies`.

Evaluation on another team's dataset is not verified as part of this validation.

### Blind labeling and answer key generation

The `research/hand_label_key.csv` file is intentionally excluded from version control through `.gitignore` to prevent generator answer leakage during independent labeling.

All 100 candidate records were labelled with AI assistance before generating and inspecting the generator labels. The completed labels were committed and pushed before comparison.

The answer key was subsequently regenerated using:

```bash
uv run python -m research.make_hand_label_sheet \
  --seed 42 \
  --out-dir /tmp/gradient_hand_label_validation
```

The purpose of executing `make_hand_label_sheet.py` was to reproduce the same 100 candidate records and obtain their generator-derived labels for independent validation.

The script generates:

- `hand_label_sheet.csv`: Candidate specifications with empty human labels.
- `hand_label_key.csv`: Expected generator labels and specification text styles.

A separate temporary directory was used to prevent overwriting the completed hand-labelled dataset.

Before comparing labels, the record identifiers and specification fields were verified against the regenerated dataset. Both labels were then compared using exact matching.

## Results

### Hand-label validation

Source: `research/results/hand_label_summary.json`.

| Measure | Overall | Structured | Free-form |
|---|---:|---:|---:|
| Total records | 100 | 60 | 40 |
| Matching labels | 100 | 60 | 40 |
| Mismatched labels | 0 | 0 | 0 |
| Agreement rate | 100% | 100% | 100% |
| Disagreement rate | 0% | 0% | 0% |

The independent labels matched the generator labels for every candidate in the sampled dataset.

No disagreements were identified. Therefore, no generator or specification template corrections were required based on this validation sample.

Answer key regeneration and label comparison consumed zero live model API requests and incurred $0.00 in model API costs.

### Validation evidence

| File | Purpose |
|---|---|
| `research/hand_label_sheet.csv` | Completed independent labels |
| `research/results/comparison_results.csv` | Record-level comparison of both labels |
| `research/results/mismatch_report.csv` | Disagreement records; zero data rows |
| `research/results/hand_label_summary.json` | Overall and text-style-specific validation metrics |

The original `hand_label_key.csv` remains Git-ignored.

### Specification-matching research results

The dataset validation is complete. Update 15 December: `research/scorecard.md` is written by every `make eval`; on seed 42 the substitute pass test is met (10/10 right, 0 unsafe) and the switch-point methods are compared above. The rules-only reader against the agent on texts the rules cannot read: `research/block_8/agent/results.md`.

The 100% agreement reported above measures label consistency, not the accuracy of the manufacturing agent or its specification-matching methods.

## Label check: decision

Accept the seed-42 hand-labelled dataset and its generator labels as the reference dataset for subsequent specification-matching research.

The decision is supported by 100% agreement and 0% disagreement across all 100 sampled candidates, including both structured and free-form specifications.

No generator or template changes are justified by the observed comparison results. This decision should be reconsidered if validation on fresh seeds reveals disagreements or specification inconsistencies.

### Initial evaluation limitations (resolved)

On 9 December `make eval` ran an empty use case (no steps, no results mapping, no
scoring fields), so nothing was scored. Since then all blocks are joined in
`usecase/usecase.yaml` (15 steps), `research/eval.py` scores events and switches, and
the scorecard holds the results above. The hand-label validation was not affected.

## What failed

- The initial replacement of the completed hand-labelled CSV through WSL encountered a file permission error. Windows PowerShell was used to complete the replacement, and file equality was verified.
- The generator key was not present in the repository because it was intentionally Git-ignored. It was regenerated deterministically using seed 42 in a separate temporary directory.
- No label disagreements, generator defects or specification template inconsistencies were identified within the sampled records.
- Optimising the switch point once (block 9) fails the pass test on all 3 seeds (51-60% zero stoppage): a plan made before day 1 cannot follow daily changes in use, defects and delivery delays. This is why re-plan daily was built.
- Running the agent on every event (`agent_scope: all`) lost 2 of 10 hard-set events to the step cap (9/10 vs 10/10 with `unclear`), at the same cost; the default was changed to `unclear`.
- Without the agent, a cheaper unreadable part did not stop the pick (EV05 on the hard set: a dearer wrong part with status ok). Fixed on 15 December (see Known limits).

## Known limits (15 December 2026)

Blocks 5 to 8 (screen, read, check, choose). The designed fixes for the limits
below are in `docs/REDESIGN_5_TO_8.md` (issue letters in brackets).

- **Agent readings are grounded in exact quotes (15 Dec, Fix 4) [D, E].** For parts
  the rules cannot read, block 8's agent now gives each number as two exact quotes
  from the part's text (value and unit); code checks both occur in the text, takes
  the number, converts the unit (setting `length_units`: mm, cm, m, inch) and
  re-checks. A misreading such as "4000 Nm" for "4000 newton centimetres" is refused
  (test). Cost: quotes take about one more agent turn. Hard test set, agent on, 2 runs
  each: before Fix 4 10/10 and 10/10; with quotes and 8 turns 9/10 and 9/10 (EV04 and
  EV09 hit the step cap); with 10 turns and $0.15 per event (`usecase.yaml`) 10/10 and
  9/10; 0 unsafe in every run; about $0.95 per run
  (`research/block_8/agent/results_C_after_fix4*.md`). We keep Fix 4: every number the
  agent reads is now checked by code, at the cost of half an event on average.
- **Block 6 reads lengths in mm only [F].** Generated data is always in mm (SCHEMA 5),
  so scoring is not affected. Text in cm, m or inches goes to block 8's agent, whose
  quotes code converts (or to a person when the agent is off). Block 6 reading any
  unit is future work (Fix 3).
- **Block 5 can cut a fact written in an unknown unit or word [A]**, e.g. "Rating 11
  horsepower." Such a part is now marked `possible_fact_lost` (15 Dec). A new unit
  or word is a settings change (`allowed_words`, `fact_units`), not a code change.
- **Block 5 needs a closed vocabulary.** Another use case passes its own word lists as
  settings; open prose would be flagged almost everywhere (stated in the manifest).
- **Any screen flag keeps a part away from every AI [B] (15 Dec, Fix 2a).** Block 6
  no longer sends a part flagged only `unknown_words` (new wording) to the model, and
  block 8's `get_part` tool withholds flagged text. One rule, but harmless new wording
  now also goes to a person (more human work on real data, never a wrong pick;
  generated data has no flags). Another use case can let the model read new wording
  by removing `unknown_words` from block 6's `no_model_reason_codes`. Next step: now that block 8's readings are grounded (Fix 4), let the AI read new
  wording again (Fix 2b), measured first.
- **Shared tables are copies [F].** Blocks never import each other, so the rating
  units and the hard-spec rule are copied into blocks 6, 7, 8, the generator and the
  checker. `tests/test_shared_copies.py` (15 Dec) fails `make check` if the copies
  drift; a single units table is future work.
- **One approval for all events.** The engineer approves all substitutes once, as the
  statement asks; per-event approval is future work.

Fixed on 15 December, measured: without the agent, an unreadable part cheaper than
the pick now sends the event to a person (Fix 9). Hard test set without the agent:
4/10 right, 0 unsafe, 9 to a person (was 6; the wrong pick on EV05 no longer goes
ahead unchecked), `research/block_8/agent/results_A_after_fix9.md`. Every
`needs_person` event now carries a `person_reason` code.

## Open questions

- Does generator label consistency remain at the same level across fresh seeds?
- How reliably do the specification-matching methods interpret free-form dimensions, material aliases and rating units?
- Answered for the switch point (re-plan daily, above). Open: how the agent behaves with a different model provider (model replies vary; 2 runs reported).
- Does the selected method generalize to the mentor-provided dataset?
- Would an additional independent human review without AI assistance confirm the same labels?
