# Deployment guide

Statement 4 (Manufacturing): switch to a substitute part without scrap or stoppage.

This guide takes you from an empty cloud account to the whole solution running: the
use case on the command line, the evaluation with its scorecard, and the ROIzor
Studio web UI. It works the same on **AWS, Azure and Google Cloud** (or any Linux
machine). Part B explains each of the 15 blocks the use case is built from.

- [Part A: deploy and run](#part-a-deploy-and-run)
  1. [What you are deploying](#1-what-you-are-deploying)
  2. [Create the virtual machine](#2-create-the-virtual-machine)
  3. [Install the tools](#3-install-the-tools-once)
  4. [Get the code](#4-get-the-code)
  5. [Configure the model](#5-configure-the-model-optional)
  6. [Install and check](#6-install-and-check)
  7. [Run the use case and the evaluation](#7-run-the-use-case-and-the-evaluation)
  8. [Open the Studio (web UI)](#8-open-the-studio-web-ui)
  9. [Keep it running, update, stop](#9-keep-it-running-update-stop)
  10. [Security rules](#10-security-rules)
  11. [Troubleshooting](#11-troubleshooting)
- [Part B: the blocks](#part-b-the-blocks)

---

# Part A: deploy and run

## 1. What you are deploying

| Part | Where in the repo | How it runs |
|---|---|---|
| The use case: 15 blocks chained by a spec | `blocks/`, `usecase/usecase.yaml`, runner `usecase/run.py` | `make demo`, `make eval`, a live run, or the Studio's Run button |
| Data generator | `data/generate.py` | `make data` |
| Simulator (50 what-if scenarios) | `research/simulator.py` | inside `make eval` |
| Evaluation and scorecard | `research/eval.py`, `research/techniques.py` | `make eval` |
| Studio API (back end for the UI) | `demo/api/` (FastAPI) | `make studio-api`, 127.0.0.1:8000 |
| Studio web UI | `frontend/roizor-studio/` (React, Vite) | `make studio-web`, port 5173 |

```
 your laptop                        cloud VM (Linux)
 ───────────                        ─────────────────────────────────────────────
 browser ── SSH tunnel :5173 ──►  Studio web (Vite) ──/api──► Studio API :8000
                                                                  │ runs
 terminal ── SSH ─────────────►  make demo / make eval ──►  usecase/usecase.yaml
                                                                  │ 15 blocks
                                   data/out/*.csv ──► blocks ──► results.json,
                                                      │          scorecard, runs/*.json,
                                                      │          outbox/ (drafts only)
                                                      └──► model endpoint (optional):
                                                           AWS Bedrock / Azure AI / Foundry
```

No database, container or managed service is needed: the data store is an in-run
DuckDB, and every output is a file. The model is reached through the cloud
provider's model endpoint. Without a model everything still runs: rules and code
decide everywhere, and the parts the model would have handled go to a person.

## 2. Create the virtual machine

The same VM shape works on every cloud:

| Setting | Value |
|---|---|
| Image | Ubuntu 22.04 or 24.04 LTS |
| Size | 2 vCPU, 8 GB RAM |
| Disk | 20 GB |
| Inbound ports | **22 (SSH) only.** The Studio is reached through an SSH tunnel (step 8). Its API listens on 127.0.0.1 only, on purpose: it can run the use case and write drafts. |

Pick your cloud. Each block creates the VM with the cloud's own command-line tool
(the web console works too: use the values in the table above).

**AWS (EC2)**

```bash
aws ec2 create-key-pair --key-name roizor --query KeyMaterial --output text > roizor.pem
chmod 600 roizor.pem
aws ec2 create-security-group --group-name roizor-ssh --description "SSH only"
aws ec2 authorize-security-group-ingress --group-name roizor-ssh \
  --protocol tcp --port 22 --cidr <your-ip>/32
aws ec2 run-instances --instance-type t3.large --key-name roizor \
  --security-groups roizor-ssh \
  --image-id resolve:ssm:/aws/service/canonical/ubuntu/server/24.04/stable/current/amd64/hvm/ebs-gp3/ami-id \
  --block-device-mappings 'DeviceName=/dev/sda1,Ebs={VolumeSize=20}'
# connect (user ubuntu):  ssh -i roizor.pem ubuntu@<public-ip>
```

The model for this cloud: Claude on **AWS Bedrock** (`MODEL_PROVIDER=bedrock`).

**Azure (Virtual Machines)**

```bash
az group create --name roizor-rg --location eastus
az vm create --resource-group roizor-rg --name roizor-vm \
  --image Ubuntu2404 --size Standard_B2ms --os-disk-size-gb 30 \
  --admin-username azureuser --generate-ssh-keys
# az vm create opens only port 22 for a Linux VM; nothing else to open.
# connect:  ssh azureuser@<public-ip>
```

The model for this cloud: GPT on **Azure AI** (`MODEL_PROVIDER=azure`) or Claude on
**Microsoft Foundry** (`MODEL_PROVIDER=foundry`).

**Google Cloud (Compute Engine)**

```bash
gcloud compute instances create roizor-vm --zone us-central1-a \
  --machine-type e2-standard-2 --boot-disk-size 20GB \
  --image-family ubuntu-2404-lts-amd64 --image-project ubuntu-os-cloud
# The default network opens SSH (and RDP and ping) only; nothing else to open. Connect:
gcloud compute ssh roizor-vm --zone us-central1-a
```

Google Cloud has no model connector in this repo; use any of the others from the
VM (they are reached over HTTPS), or run offline.

**Any other Linux machine** (on-premises, another cloud, WSL): start at step 3.

## 3. Install the tools (once)

On the VM:

```bash
sudo apt-get update && sudo apt-get install -y git make curl tmux
curl -LsSf https://astral.sh/uv/install.sh | sh        # Python package manager
source ~/.local/bin/env                                 # or open a new shell
# Node 22, only for the Studio web UI
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt-get install -y nodejs
node --version                                          # must be 20.19 or newer
```

`uv` installs a suitable Python (3.11 or newer) by itself.

## 4. Get the code

```bash
git clone https://github.com/srinivasan-nesamani/gradient_2026_manufacturing.git
cd gradient_2026_manufacturing
git checkout main            # or the submission tag, e.g. git checkout final
```

## 5. Configure the model (optional)

```bash
cp .env.example .env
nano .env
```

Fill in **one** provider block, as described in `.env.example`:

| Provider | Set in `.env` |
|---|---|
| Azure AI (GPT) | `MODEL_PROVIDER=azure`, `AZURE_OPENAI_ENDPOINT`, `AZURE_OPENAI_API_KEY` |
| AWS Bedrock (Claude) | `MODEL_PROVIDER=bedrock`, `AWS_REGION`, and credentials (`AWS_SHARED_CREDENTIALS_FILE`, or the `AWS_*` key lines). On EC2 an instance role with Bedrock access also works. |
| Microsoft Foundry (Claude) | `MODEL_PROVIDER=foundry`, `ANTHROPIC_FOUNDRY_RESOURCE`, `ANTHROPIC_FOUNDRY_API_KEY` |
| None (offline) | leave `MODEL_PROVIDER` empty |

Also useful:

| Setting | Meaning | Default |
|---|---|---|
| `MODEL_ID` | which model of the provider | Bedrock: Claude Sonnet 5.5; Azure: gpt-6.2-sol |
| `MODEL_BUDGET_USD` | spending cap for one whole run | 2.00 |
| `MODEL_PRICE_PER_MTOK` | `in,out` dollars per million tokens, so cost figures are exact | a placeholder price, flagged |
| `MODEL_TIMEOUT_S` | seconds per model request (one retry) | 60 |

Plain `KEY=value` lines only: no quotes, no comment on the same line. `.env` is
git-ignored: never commit it. Every `make` target reads it, and so do the runner
(`python -m usecase.run`) and the Studio API, so the command line and the Studio
always use the same model.

Where the model is used, and why it is usually cheap: rules and code settle the
clear cases. The model only reads spec texts the rules cannot read (block 6, at most
50 parts a run), and the agent only checks events where a part nobody could read is
cheaper than the chosen one (block 8, at most 10 events a run, $0.50 and 20 turns
per event). On data where everything is readable a run makes 0 model calls.

## 6. Install and check

```bash
make setup        # installs all Python packages into .venv (incl. the Studio API)   ~1 min
make check        # format, lint, type checks and all tests (no model is called)      ~1 min
```

`make check` must pass before anything else: it also runs the contract test that
proves every block follows the block contract.

## 7. Run the use case and the evaluation

Use `tmux` so a run survives a dropped SSH connection (`tmux new -s run`; detach with
Ctrl-b d; come back with `tmux attach -t run`).

```bash
make data SEED=2027          # generate a data set into data/out/ (any seed)
make demo                    # the use case as a dry run
make eval                    # full run + scoring + simulator + technique measures
```

| Command | What it does | Time | Model cost |
|---|---|---|---|
| `make data SEED=n` | writes made-up data and the answer key (`data/out/_key/`) | seconds | $0 |
| `make demo` | runs the 16-step use case as a dry run: approvals shown as pending, nothing written | about 1 min | $0 to a few cents |
| `make eval` | runs the use case unattended, scores it against the answer key, replays the switch plans over the 50 scenarios with the simulator, then measures each AI technique with and without it | ~2 min without a model; ~6 min with one | $0 without a model; about $1.3 with one |

Run on other data with `DATA_DIR`, for example `make eval DATA_DIR=data/judges`.
`make eval TECHNIQUES=free` skips the paid model measures; `TECHNIQUES=off` skips all
technique measures. When the data folder has no `_key/`, `make eval` still writes
`results.json` and skips the scoring (that is how the judges run it).

Outputs:

| File | Contents |
|---|---|
| `research/results.json` | the results records: one `events` record per event (substitute, needs_recert, rejected, evidence), one `switches` record per event x line x scenario (switch_batch_no and every move) |
| `research/scorecard.md` | the scorecard: pass test, research comparison, every technique with vs without |
| `research/scorecard.json` | the same numbers as data (read by the Studio) |
| `runs/*.json` | the trace of each run: every step's time, cost, reads, writes and decisions |
| `outbox/` | drafts from a live run only: change notices and purchase orders (never sent) |

**Live run with the approval step.** This is the run that asks a person and
writes the drafts:

```bash
uv run python -m usecase.run usecase/usecase.yaml --no-dry-run --approve ask
```

It stops and asks on the terminal three times. Type `y` to go on, anything else
to stop:

1. `ok_to_switch`, after the substitute table: the engineer approves the
   substitutes. After this the switch points are tuned with no one watching,
   within the limits.
2. Before `draft_change_notice` writes `outbox/change_notice_<event>_<line>.md`.
3. Before `draft_purchase_order` writes `outbox/purchase_order_<event>.md`.

A "no" stops the run there; nothing after it runs or writes. The drafts are
files only: nothing is ever emailed or sent.

## 8. Open the Studio (web UI)

On the VM, in two tmux windows:

```bash
make studio-api      # window 1: API on 127.0.0.1:8000 (reads .env)
make studio-web      # window 2: web UI on port 5173 (npm install on the first run)
```

On your own computer, open an SSH tunnel and keep it open:

```bash
ssh -L 5173:127.0.0.1:5173 <user>@<vm-address>
# AWS:          ssh -i roizor.pem -L 5173:127.0.0.1:5173 ubuntu@<public-ip>
# Google Cloud: gcloud compute ssh roizor-vm --zone us-central1-a -- -L 5173:127.0.0.1:5173
```

Then browse to **http://localhost:5173**. The web UI forwards its `/api` calls to
the API on the VM, so the one tunnel is enough. The top bar shows
**API · 15 blocks ready** and **Model · <provider:model>** (or *Model · offline*)
when everything is connected.

What to do in the Studio:

| Page | What it shows |
|---|---|
| Design | the 15 blocks on a canvas, with their settings from `usecase.yaml`. **Run** runs `usecase.yaml` for real. |
| Switchover | the last run's output: affected lines, the substitute per event with every rejected near-miss, switch plans per line and scenario, moves and rollback what-ifs, the drafts |
| Data model | the tables the use case reads and how they join |
| Report | the KPIs from the last `make eval` (scrap, stoppage, zero-stoppage pairs, substitute accuracy) per scenario; **Run make eval** starts one |
| Runs | every Studio run, with each step's status and time |

**Dry run or normal run.** Next to Run on the canvas toolbar:

- **Dry run** (default): the same as `make demo`. Approvals are recorded as
  pending and nothing is written.
- **Normal run**: the same as the live run above. The run stops at each of the
  three approvals, and an **Approval needed** card appears at the top right of
  every page, with the question, what the step before found, an optional note,
  and **Approve and continue** / **Deny and stop**. The card survives a page reload.
  If a run is waiting, pressing Run shows that run instead of starting another one:
  only one run goes at a time. An approval nobody answers within an hour counts as
  a denial. Approved drafts go to `outbox/` on the VM.

## 9. Keep it running, update, stop

| Task | Command |
|---|---|
| Leave the Studio running after you log out | run `make studio-api` and `make studio-web` inside `tmux`, then detach (Ctrl-b d) |
| Update to a newer version | `git pull`, then `make setup` and restart both Studio windows |
| Stop the Studio | Ctrl-c in each tmux window |
| Start over | `make clean` (removes `runs/`, `outbox/` and caches), then `make data` again |
| Save money | stop the VM when you are not using it (`aws ec2 stop-instances`, `az vm deallocate`, `gcloud compute instances stop`) |

## 10. Security rules

- **Port 22 only.** Never open 5173 or 8000 to the internet: the API can start runs
  and write drafts, so it listens on 127.0.0.1 and is reached through the tunnel.
- **Keys stay in `.env`** on the VM, which git ignores. The Studio never shows a key:
  only the provider and model name.
- **Nothing is sent.** Change notices and purchase orders are Markdown drafts in
  `outbox/`. `make demo` and `make eval` never write there.
- **The answer key is for scoring only.** No block reads `data/out/_key/`; the data
  store and the graph loader refuse it, and the Studio API never serves it.
- **Spend is capped** per run by `MODEL_BUDGET_USD`, per event by the agent's budget,
  and per run by the model and agent caps in `usecase.yaml`.

## 11. Troubleshooting

| Symptom | Fix |
|---|---|
| `Data ... has no data files` | run `make data SEED=n` first, or pass `DATA_DIR=<folder>` |
| `Model: none configured ... Running offline` | `MODEL_PROVIDER` is empty in `.env` |
| Top bar says *Model · check .env* | the provider is set but a value is missing or wrong; hover the badge for the reason, fix `.env`, restart `make studio-api` |
| `price for ... is not set` | set `MODEL_PRICE_PER_MTOK=in,out` in `.env`; only the cost figures change |
| Scorecard rows say `not run: no model key` | expected without a model; the free with/without measures are still shown |
| Top bar says *API offline · sample data* | `make studio-api` isn't running, or crashed: look at its window. The UI keeps retrying and switches to real data once the API answers. |
| Run says *a run is already going* | a normal run is waiting for an approval: answer the Approval card, or restart `make studio-api` to end it |
| `npm` errors in `make studio-web` | `node --version` must be 20.19 or newer |
| The browser can't open localhost:5173 | the SSH tunnel is closed, or `make studio-web` isn't running |
| On Windows, techniques O2 and R5 fail in `make eval` with `WinError 1314` | their attack tests create symlinks: turn on Windows Developer Mode, or run on Linux |

More reading: `research/decision_note.md` (the research and the decision),
`usecase/usecase.yaml` (the 16 steps and their settings), `blocks/*/manifest.yaml`
(what each block does, needs and writes), `data/SCHEMA.md` (the data layout).

---

# Part B: the blocks

The use case is a chain of 15 blocks and one approval step, in
`usecase/usecase.yaml`. Every block follows the same contract:

- One function with typed input, output and settings, in `blocks/<name>/block.py`.
- A manifest, `blocks/<name>/manifest.yaml`: what it does, when to use it and when
  not, what data it needs, what it writes, its settings, whether it needs approval.
- Tests in `blocks/<name>/test_block.py` that check behaviour and run with no model.
- It never connects to anything itself. The data store, graph, model and outbox are
  handed in. It reads no environment variables, and it imports no other block.
- It has a dry-run mode, and returns a record of its reads, writes, model calls,
  cost and decisions.

Data moves through three layers in the run's data store: **raw** (the CSVs as
generated), **clean** (typed and checked) and **kpi** (the business measures).

```
Stage 1 Load              1 load_data ─► 2 explode_bom
Stage 2 Find affected     3 build_plant_graph ─► 4 trace_where_used
Stage 3 Choose substitute 5 screen_untrusted_text ─► 6 read_spec_text ─► 7 match_hard_specs ─► 8 choose_substitute
        Approval          ok_to_switch  (the engineer approves the substitutes, once)
Stage 4 Plan              9 plan_switchover
Stage 5 Re-plan           10 replan_switchover ─► 11 check_switch_limits
Stage 6 Updates           12 prepare_drafts ─► 13 draft_change_notice ─► 14 draft_purchase_order
Extension                 15 recommend_leftover_stock_reuse
```

| # | Block | Stage | Uses AI | Writes outside the run |
|---|---|---|---|---|
| 1 | load_data | 1 | no | no |
| 2 | explode_bom | 1 | no | no |
| 3 | build_plant_graph | 2 | no | no |
| 4 | trace_where_used | 2 | no | no |
| 5 | screen_untrusted_text | 3 | no (guards the AI) | no |
| 6 | read_spec_text | 3 | model, as a fallback | no |
| 7 | match_hard_specs | 3 | no | no |
| 8 | choose_substitute | 3 | agent with tools, only for unclear events | no |
| – | ok_to_switch | approval | – | – |
| 9 | plan_switchover | 4 | no | no |
| 10 | replan_switchover | 5 | no | no |
| 11 | check_switch_limits | 5 | no | no |
| 12 | prepare_drafts | 6 | no | no |
| 13 | draft_change_notice | 6 | no | yes: `outbox/`, needs approval |
| 14 | draft_purchase_order | 6 | no | yes: `outbox/`, needs approval |
| 15 | recommend_leftover_stock_reuse | extension | no | no |

### 1. load_data

**What it does:** loads the raw CSV tables (plants, lines, products, bill of
materials, parts catalogue, stock, schedule, discontinuations, scenarios, scenario
delays) into typed, checked clean tables.

**How:** casts every column to its declared type: exact decimals, never floats,
and pipe-separated cells become lists. It drops or stops on rows with a bad value,
an empty or duplicate key, a reference to a missing row, or a failed row rule, and
lists the problem rows. It also adds derived columns such as usable stock
(on hand minus quality hold).

**Reads → writes:** `raw.<table>` → `clean.<table>` for all 10 tables.

**Settings:** `tables`, the layout (columns and types per table), so the same
block loads any set of CSVs.

### 2. explode_bom

**What it does:** works out how many of each purchased part one unit of each
product needs, and what each scheduled batch needs.

**How:** walks the multi-level bill of materials and, per product and part, sums
the product of `qty_per` along every path (stock of intermediate assemblies is
ignored, as the statement says). Then multiplies by the schedule to get each
batch's base need, left unrounded so later blocks apply the scenario multipliers,
defect rates and rounding. Stops on a cycle, or on a bill of materials deeper than
`max_depth`, rather than write wrong totals.

**Reads → writes:** `clean.products`, `clean.bom`, `clean.schedule` →
`kpi.part_use`, `kpi.batch_part_need`.

**Settings:** `max_depth` (6).

### 3. build_plant_graph

**What it does:** builds the knowledge graph of the manufacturing network.

**How:** nodes for plants, lines, products, assemblies, purchased parts, part
families and suppliers. Bill-of-materials links carry `qty_per`, and sibling
families are linked. Assembly versus part is read from the bill of materials'
shape, not from id prefixes. Catalogue parts no product uses (possible substitutes)
are included. The graph gives the agent in block 8 three tools:
`graph_find`, `graph_neighbors` and `graph_path`. No AI, and free-text spec texts
are never copied into the graph.

**Reads → writes:** clean plants, lines, products, bom, parts_catalogue → the graph
(about 1,900 nodes and 4,100 edges), passed to block 8.

**Settings:** `sibling_pairs` (related families, for example spur and helical
gears), `include_unused_parts` (true).

### 4. trace_where_used

**What it does:** for every discontinuation event, finds everything the
discontinued part affects (stage 2).

**How:** every product whose bill of materials contains the part at any depth, and
every line, plant and scheduled batch that uses it on or after the notice date.
Per event it lists the products with their BOM depth, the affected lines and
plants, the certifications any of those products require (block 7 uses them for
re-certification), and problems such as a part in no BOM or nothing scheduled. Every
affected batch carries its evidence id `line_id|batch_no`. The lookup is also a
plain function, which the agent in block 8 uses as a tool.

**Reads → writes:** clean discontinuations, schedule, products, lines and the kpi
tables from block 2 → `kpi.affected_batches`, plus the events for later steps.

**Settings:** `max_lines_per_plant` (1: the statement plants at most one affected
line per plant).

### 5. screen_untrusted_text

**What it does:** guards the supplier spec texts before any AI reads them, using
rules only. This is the prompt-injection guardrail.

**How:** splits each text into pieces and checks every word against the spec
vocabulary, a blocklist of instruction words, and a part-id pattern. Suspicious
pieces that carry no fact are removed. A piece next to a fact is cut back to the
fact. An instruction between two facts is kept word for word. Facts (numbers with
units, materials, certifications) are never changed. Every suspicious part is
flagged with coded reasons, so later blocks keep the model away from it, and none
is dropped. If a removed piece held a number, the part is marked
`possible_fact_lost` so a person checks it.

**Reads → writes:** `clean.parts_catalogue.spec_text` → `clean.part_text_safe`.

**Settings:** `enabled`, `allowed_words`, the blocklist and the id pattern.

### 6. read_spec_text

**What it does:** reads each part's specifications from its screened spec text:
dimensions in mm, tolerance, rating with unit and kind, material, certifications.
It cites the source row.

**How:** rules read the structured layouts (S1 to S4) and the free-form texts
written with the agreed vocabulary. Anything ambiguous is left unread, never
guessed. With `method: rules+model`, the model reads only what the rules couldn't,
at most `max_model_parts` per run, and never a text the screen flagged. Its reply
is validated against a schema and repaired once when it fails; this is the
structured-output technique. Unreadable parts are marked `failed`, so later
blocks know nobody could judge them.

**Reads → writes:** `clean.part_text_safe` → `clean.part_specs` (one row per part,
with `read_by` = rules, ai or failed).

**Settings in usecase.yaml:** `method: rules+model`, `max_model_parts: 50`.

### 7. match_hard_specs

**What it does:** applies the statement's hard-spec rule and ranks the
substitutes.

**How:** candidates are active parts other than the original. A part qualifies when:
- it is in the same `part_family`
- every dimension is within ± the original's tolerance (the boundary counts)
- its rating is at least the original's, after unit conversion and rounding to 6
  decimals; a rating of another kind fails
- its material is exactly the same

A part missing a certification that an affected product requires still qualifies,
but needs re-certification, which adds `recert_days` to its lead time. Qualifying
parts are ranked by unit cost, then lead time including re-certification, then part
id. Parts failing exactly one spec are listed as near-misses with that spec
(family, dimension, rating or material). Parts the reader couldn't read are listed
as uncertain.

**Reads → writes:** `clean.part_specs`, `clean.parts_catalogue`, `meta.json`
`recert_days` → `clean.candidates`, plus per event the top choice, near-misses
and uncertain parts.

**Settings:** `rounding_dp` (6).

### 8. choose_substitute

**What it does:** confirms one substitute per event, or none, with evidence.
This is the agent stage ("where judgement is needed").

**How:** by default it takes block 7's top choice and writes the `events` result:
- the substitute, or null when nothing qualifies
- `needs_recert`
- the near-misses, each with its failed spec
- evidence ids: the event row, plus the catalogue rows of the original, the
  substitute and every near-miss

An event is marked `needs_person` when:
- nothing qualifies
- the chosen part's text was flagged by the screen
- a part nobody could read is cheaper than the pick

The **agent** (`use_agent: true`, needs a model) takes the unclear events
(`agent_scope: unclear`). Its tools are:
- `get_candidates`: block 7's result
- `get_part`: a catalogue row, its reading and its screened text
- `trace_where_used`
- the graph tools from block 3

The agent reads the parts that matter, confirms or questions the pick, and writes
short reasons with evidence ids. For a part the rules couldn't read, it proposes
the spec fields in a fixed schema, each number given as exact quotes from the
part's text. Code checks that the quotes are really in the text, converts the units,
re-applies the hard-spec rule and re-ranks. It refuses any substitute that is not
the code's top choice: the agent gets one retry, then a person decides. The agent
stops on an answer, the step cap, the per-event budget, a repeated call or a failed
self-check. Its caps: `max_steps` turns and `budget_usd_per_event` per event, and
`max_agent_events` per run. A capped or failed agent falls back to the code's
decision or a person; the run never stops. The text of a part the screen flagged is
never shown to the agent.

**Reads → writes:** clean parts_catalogue, part_text_safe, part_specs; the graph →
the `events` records (in `research/results.json`) and the list of events
needing a person. It prints the table the engineer approves.

**Settings in usecase.yaml:** `use_agent: true`, `agent_scope: unclear`,
`max_steps: 20`, `budget_usd_per_event: 0.50`, `max_agent_events: 10`.

### Approval: ok_to_switch

The engineer approves the substitutes once, after seeing block 8's table. In a dry
run (`make demo`, `make eval`, the Studio's Dry run) it is recorded as pending and
the run goes on. In a live run it asks on the terminal, or in the Studio's
Approval card. After it, the switch points are tuned with no one watching, within
the limits.

### 9. plan_switchover

**What it does:** plans, before day 1, the batch at which each affected line
switches from the old part to the substitute (stage 4).

**How:** replays the old part's plant stock under normal use, following the
statement's simulation rules:
- batches run in (line, batch) order
- usable stock = on hand − quality hold
- open orders arrive on the last delivery date
- a batch's need is rounded to 6 decimals, then up to a whole unit

Per line it picks the latest batch the old stock still covers (least scrap, no
stoppage), never before the first batch on or after the substitute's expected
arrival (lead time + re-certification). If the substitute arrives after the stock
runs out, it switches at the arrival batch and reports the expected stoppage. Lines
sharing a plant's stock are planned in line order. The result is the "optimise once"
method of the research question. It also works out how much substitute each plant
must order.

**Reads → writes:** clean schedule, lines, stock, discontinuations,
parts_catalogue, `kpi.part_use` → `kpi.switch_plan` and a `switches` record per
event × line × scenario.

**Settings:** `margin_batches` (0), `horizon_days` (90).

### 10. replan_switchover

**What it does:** re-plans every simulated morning, in each of the 50 scenarios
(stage 5, "re-plan every day").

**How:** starts from block 9's plan. Each morning it replays the days already run
to know the stock left, and forecasts use only from scenario rows dated **before**
that day (the max of the last 7 days). It uses the supplier delay only from the
expected arrival date on, so it never peeks at the future. It finds the best
switch batch: fewest stopped batches, then least scrap, then earliest. Then it moves
the switch point toward that batch by at most `max_move_per_day` batches. It never
moves it earlier than the first batch on or after the expected arrival, and only to
batches that haven't run. Every move is recorded as `{date, from_batch, to_batch}`.
A `rollback` function restores the switch point as it was on any date.

**Reads → writes:** the plan, scenarios, scenario delays → `kpi.switch_moves`,
`kpi.switch_final`, and the `switches` records with their moves.

**Settings:** `forecast_days` (7), `forecast_stat` (max), `max_move_per_day` (3),
`deadband_batches` (0), `keep_off_floor` (false). Block 10's defaults were chosen
by the research in `research/block_10/`.

### 11. check_switch_limits

**What it does:** the safety inspector. Before results are written, it re-checks
everything against the limits, independently of block 10.

**How:** for every event, line and scenario it walks the move chain in date order,
starting from the plan before day 1, and checks:
- at most 3 batches of movement per day
- never before the first batch on or after the expected arrival
- only batches that haven't run
- each move starts where the last one ended
- no null target, and every date inside the horizon

It also checks that every chosen substitute is one of block 7's passing parts. A
broken move is clamped to the nearest allowed batch, or dropped when no batch is
allowed, and later moves are re-chained. A substitute that didn't pass is removed,
and its event goes to a person with its switches dropped. Every break is logged with
the value before and after. This is the limits and permissions technique:
it blocks unsafe attempts in tests.

**Reads → writes:** the switches, events and plans; `clean.candidates` →
`kpi.limit_checks`, plus the checked `events` and `switches`. These are what
`results.json` contains.

**Settings:** `max_move_per_day` (3), `horizon_days` (90).

### 12. prepare_drafts

**What it does:** decides which events get documents drafted, and gives the two
drafting blocks exactly the fields they need.

**How:** an event is drafted only when it has a substitute and status ok. An event a
person must still decide gets no notice and no order, and is listed as "waiting for
a person". It filters the planned switches and per-plant order quantities to the
drafted events. It computes nothing: every number comes from block 9 as is.

**Reads → writes:** checked events, planned switches, plant quantities → the
notice and order inputs.

### 13. draft_change_notice

**What it does:** drafts one Markdown change notice per event and affected line
for the production planner. It covers the old part and the substitute, the planned
switch batch and date, re-certification, the evidence ids, the approval it rests on,
and the daily move limit ("the switch batch may move up to 3 batches a day").

**Writes:** `outbox/change_notice_<event>_<line>.md`. **Needs approval.** In a dry
run the files are only planned and recorded, never written.

**Settings:** `max_move_per_day` (3, for the limit stated in the notice).

### 14. draft_purchase_order

**What it does:** drafts one Markdown purchase order per substitute for
purchasing. It covers the supplier, the order date and expected arrival,
re-certification, and per plant the scenario-0 need, a safety-stock buffer, the
quantity and the line total (all from block 9), with evidence ids.

**Writes:** `outbox/purchase_order_<event>.md`. **Needs approval.** In a dry run
nothing is written.

### 15. recommend_leftover_stock_reuse (extension)

**What it does:** after a plant's line switches, recommends moving that plant's
leftover usable old parts to another plant whose batch would otherwise stop for lack
of the same part, so the parts are used instead of scrapped.

**How:** replays scenario 0 with the checked switch moves. It recommends releasing
surplus only along a supplied transfer route (`from_plant_id` → `to_plant_id`), and
only when the exact old part covers the receiving batch's whole shortfall. It
protects the source plant's own demand and every batch that already ran.

**Reads → writes:** the events, checked switches, stock and schedule →
`kpi.leftover_reuse_recommendations` (recommendations only; nothing is moved).

**Inputs:** `transfer_routes`, the plant pairs parts may move between. The current
`usecase.yaml` gives none, so the block runs but recommends nothing. Add
`transfer_routes` to its `inputs:` to use it.

### How a block is added or changed

1. Copy an existing block folder under `blocks/`.
2. Write `block.py`, `manifest.yaml` and behaviour tests in `test_block.py`.
3. Add it as a step in `usecase/usecase.yaml`, with `inputs:` naming earlier
   outputs (`$<step id>.<output>`) and any `settings:`.
4. Run `make check`. The contract test fails if the block connects to anything,
   reads environment variables or imports another block.

The Studio API reads `usecase.yaml` and the manifests on every request
(`GET /api/usecase`, `GET /api/blocks`), so a new step appears in the Studio after a
page reload. Add a node for it in the canvas template
(`frontend/roizor-studio/src/data/taxonomy.ts`) to show it on the canvas.
