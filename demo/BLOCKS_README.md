A model is used only to read free-form spec text and in the agent that chooses the substitute.

## What the handbook requires of a block

- **One job per block, and the job should be reusable.** Typed input, output and settings, plus a manifest. ROIzor's use case builder and the "most reusable block" judge read only the manifest and the tests.
- **Everything comes in through `ctx`.** That means the store, graph, model, outbox and settings. A block never imports another block, opens a connection or reads environment variables. The contract test fails if it does.
- **Code two blocks both need must be copied into each one**, or the two stages merged into one block, with the reason in the decision note.
- **Every block needs a dry-run mode, a record of what it did, and tests that check behaviour** using the fake model.
- **Scoring:** "Reusable in ROIzor" is worth 30 points, the largest single criterion. "Logic in one big script" scores 0 to 11.

## The split

| # | Block | Stage | Its one job | Input → output | Model? |
|---|---|---|---|---|---|
| 1 | `load_production_data` | 1 | Check types and keys, then build the clean tables: parts, BOM, stock (with usable stock = on_hand − quality_hold), schedule, scenarios | raw tables → `clean.*` | no |
| 2 | `explode_bom` | 1 | Multi-level use per product: the sum over every BOM path of the product of `qty_per`, plus depth | `clean.bom` → `kpi.part_use`, `kpi.daily_demand` | no |
| 3 | `build_plant_graph` | 1→2 | Build the knowledge graph: product → assembly → part, product → line → plant | clean tables → graph nodes and edges | no |
| 4 | `trace_where_used` | 2 | For each event, walk the graph to find the affected products, depths, lines (at most one per plant), batches on or after notice, and the union of required certs | events + graph → affected sets | no |
| 5 | `read_spec_text` | 3a | Turn `spec_text` into structured specs. The S1–S4 regex handles structured text; the model handles free-form, with validated output that is repaired when it fails | catalogue → parsed specs + confidence | **small model** |
| 6 | `match_hard_specs` | 3b | Apply the hard-spec rule to every active candidate. Rank by cost, then lead time + recert, then `part_id`. Rejected parts are those failing exactly one spec | specs + affected → shortlist, rejected | no |
| 7 | `choose_substitute` | 3c | **The agent.** Tools: catalogue search, graph, stock and lead times. It reviews the unclear cases only, then writes a ranked shortlist with reasons, or "none qualifies" | shortlist → `events` results | **agent** |
| — | *approval step* | 3 | The engineer approves the substitute (pending in a dry run) | | |
| 8 | `plan_switchover` | 4 | For each event and line, pick the switch batch on scenario 0. Zero stoppage first, then least scrap, then earliest. Never earlier than the first batch on or after expected arrival | approved substitute → initial plan | no |
| 9 | `replan_switchover` | 5 | Day-by-day replay of each scenario. Moves the switch point as use, defects and delays come in | plan → `switches` + moves | no |
| 10 | `check_switch_limits` | 5 | Reviewer step. Checks the move limits (at most 3 batches per day, never before arrival, no look-ahead) and rolls back any move that breaks them | moves → checked `switches`, violations | no |
| 11 | `draft_change_notice` | 6 | One change notice per affected line, written to the outbox | switches → outbox | no |
| 12 | `draft_purchase_order` | 6 | A purchase order for the substitute, written to the outbox | events + demand → outbox | no |

`results:` in `usecase.yaml` would contain:
- `events: $substitute.results` (pass test: right substitute for at least 8 of 10 events, never a part that fails a hard spec)
- `switches: $checked.results` (pass tests: scrap at most half the fixed rule's, zero stoppage in at least 90% of pairs, every move within limits)

## Design decisions to agree as a team

1. **The graph is passed as data.** The runner's `ctx.graph` comes only from a `graph.json`, and the judges' data folder won't have one. So `build_plant_graph` outputs nodes and edges, and blocks 4 and 7 build `contract.graph.Graph(GraphFile(...))` from them. Set `graph: null` in `usecase.yaml`.
2. **Separate rule checking from judgement.** Block 6 is deterministic and testable against the answer key and your 100 hand-labelled pairs. Block 7 only handles what the rules can't decide: free-form text that block 5 parsed with low confidence, and borderline cases. Put a cap on how many cases it takes per run, as the handbook asks.
3. **The simulator is copied, not shared.** Blocks 8, 9 and `research/eval.py` all need the same simulator. Keep one `sim.py` helper copied into blocks 8 and 9, and add a test that fails if the copies differ. Write the reason in the decision note, as rule 3 requires.
4. **The research question is a setting.** `replan_switchover.policy: fixed_rule | plan_once | replan_daily`. Running `make eval` three times gives the three-way comparison on the same data.
5. **Watch for look-ahead in block 9.** A move dated d may use only scenario rows dated before d, and a delay only from the expected arrival date on. The judges may ask to see this in code, so keep it in one small, tested function.

## How the required techniques land

| Technique | Where |
|---|---|
| Structured output, validated and repaired | block 5 |
| Agent loop with tools, using the graph through a tool | block 7 |
| Approval step and limits | the approval step + block 10 |
| Optional candidates to measure with and without | hybrid search with reranking in block 7's catalogue tool; small model in block 5 vs large model in block 7; block 10 as a guardrail ("out-of-limit moves blocked") |

If the team is small, two merges are reasonable:
- `explode_bom` and `build_plant_graph` into one `build_bom_graph` block.
- `draft_change_notice` and `draft_purchase_order` into one `issue_eco_updates` block.

