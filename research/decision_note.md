# Decision note: Accept the generated specification labels for research evaluation

Team: 4 | Vertical: Manufacturing — Statement 4 | Date: 9 December 2026

## Question

Are the manufacturing specification texts and generator-derived labels consistent with the agreed substitute qualification rules?

Can the generated labels be used as a reliable reference for evaluating specification-matching methods?

## Methods compared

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

The dataset validation is complete. However, `research/scorecard.md` is not currently available.

The separate comparison of two specification-matching methods against the hand-labelled set and generator answer key has not been verified. Method accuracy, runtime and cost must be recorded after the research evaluation is available.

The 100% agreement reported above measures label consistency, not the accuracy of the manufacturing agent or its specification-matching methods.

## Decision

Accept the seed-42 hand-labelled dataset and its generator labels as the reference dataset for subsequent specification-matching research.

The decision is supported by 100% agreement and 0% disagreement across all 100 sampled candidates, including both structured and free-form specifications.

No generator or template changes are justified by the observed comparison results. This decision should be reconsidered if validation on fresh seeds reveals disagreements or specification inconsistencies.

### Initial evaluation limitations

The `make eval` command was executed on the Statement 4 dataset generated with seed 42.

The command generated a scorecard with a runtime of 1.3 seconds, zero workflow steps, zero model calls and $0.00 model API cost. Neither event nor cutoff records were scored.

Inspection of both the `hand_label` branch and the latest `origin/main` confirmed that:

- `usecase/usecase.yaml` retains statement number `0`, an empty workflow step list and an empty results mapping.
- `research/eval.py` retains an empty `ID_FIELDS` dictionary.
- Statement-specific scoring metrics have not yet been configured.

These limitations are unrelated to the completed hand-label validation.

The independent label comparison achieved 100% agreement and 0% disagreement across 100 candidate records, including 60 structured and 40 free-form specifications.

The final specification-matching research comparison and scorecard will require integration of the manufacturing blocks and implementation of the statement-specific evaluation metrics.

## What failed

- The initial replacement of the completed hand-labelled CSV through WSL encountered a file permission error. Windows PowerShell was used to complete the replacement, and file equality was verified.
- The generator key was not present in the repository because it was intentionally Git-ignored. It was regenerated deterministically using seed 42 in a separate temporary directory.
- No label disagreements, generator defects or specification template inconsistencies were identified within the sampled records.
- The research scorecard is currently unavailable, preventing verification of the separate specification-matching method comparison.

## Open questions

- Does generator label consistency remain at the same level across fresh seeds?
- How reliably do the specification-matching methods interpret free-form dimensions, material aliases and rating units?
- Which method provides the best accuracy, runtime and cost trade-off?
- Does the selected method generalize to the mentor-provided dataset?
- Would an additional independent human review without AI assistance confirm the same labels?
