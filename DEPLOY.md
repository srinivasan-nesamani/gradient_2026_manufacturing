# Deploying and running the solution in the cloud

Statement 4 (Manufacturing): switch to a substitute part without scrap or stoppage.

This guide runs the whole solution on one Linux virtual machine in any cloud
(AWS EC2, Azure Virtual Machines, Google Compute Engine or similar):

| Part | Where in the repo | How it runs |
|---|---|---|
| Back end: the agent and its blocks | `blocks/`, `usecase/usecase.yaml` | `make demo`, `make eval`, live run |
| Simulator (50 what-if scenarios) | `research/simulator.py` | inside `make eval` |
| Evaluation + scorecard | `research/eval.py`, `research/techniques.py` | `make eval` |
| Studio API (back end for the UI) | `demo/api/` | `make studio-api`, port 8000 |
| Studio front end | `frontend/roizor-studio/` | `make studio-web`, port 5173 |

No database, container or managed service is needed. The model is reached through
the cloud provider's model endpoint (AWS Bedrock, Azure AI or Microsoft Foundry);
without one, everything still runs, using rules instead of the model.

## 1. Create the virtual machine

| Setting | Value |
|---|---|
| Image | Ubuntu 22.04 or 24.04 LTS |
| Size | 2 vCPU, 8 GB RAM (e.g. AWS `t3.large`, Azure `Standard_B2ms`, GCP `e2-standard-2`) |
| Disk | 20 GB |
| Inbound ports | **22 (SSH) only.** The Studio is reached through an SSH tunnel (step 7); its API is built to listen on 127.0.0.1 only, because it can run the use case. |

Connect: `ssh <user>@<vm-address>`.

## 2. Install the tools (once)

```bash
sudo apt-get update && sudo apt-get install -y git make curl tmux
curl -LsSf https://astral.sh/uv/install.sh | sh        # Python package manager
source ~/.local/bin/env                                 # or open a new shell
# Node 22, only for the Studio front end
curl -fsSL https://deb.nodesource.com/setup_22.x | sudo -E bash -
sudo apt-get install -y nodejs
```

`uv` installs a suitable Python (3.11 or newer) by itself.

## 3. Get the code

```bash
git clone https://github.com/srinivasan-nesamani/gradient_2026_manufacturing.git
cd gradient_2026_manufacturing
git checkout main            # or the submission tag, if one is named
```

## 4. Configure the model (optional)

```bash
cp .env.example .env
nano .env
```

Fill in **one** provider block, as described in `.env.example`:

| Provider | Set in `.env` |
|---|---|
| Azure AI (GPT) | `MODEL_PROVIDER=azure`, `AZURE_OPENAI_ENDPOINT`, `AZURE_OPENAI_API_KEY` |
| AWS Bedrock (Claude) | `MODEL_PROVIDER=bedrock`, `AWS_REGION`, and credentials (`AWS_SHARED_CREDENTIALS_FILE` or the `AWS_*` key lines) |
| Microsoft Foundry (Claude) | `MODEL_PROVIDER=foundry`, `ANTHROPIC_FOUNDRY_RESOURCE`, `ANTHROPIC_FOUNDRY_API_KEY` |
| None (offline) | leave `MODEL_PROVIDER` empty |

Optional: `MODEL_BUDGET_USD` (spending cap per run, default 2.00) and
`MODEL_PRICE_PER_MTOK` (`in,out` dollars per million tokens, for exact cost figures).
`.env` is git-ignored: never commit it.

## 5. Install and check

```bash
make setup        # installs all Python packages into .venv          (~1 min)
make check        # format, lint, types and 400+ tests                (~1 min)
```

## 6. Run the solution

Use `tmux` so a run survives a dropped SSH connection (`tmux new -s run`; detach with
Ctrl-b d; come back with `tmux attach -t run`).

```bash
make data SEED=2027          # generate a data set; any seed number   (~2 s)
make eval                    # full run, scoring, simulator, techniques
make demo                    # the use case as a dry run               (~15 s)
```

| Command | What it does | Time | Model cost |
|---|---|---|---|
| `make data SEED=n` | writes made-up data and the answer key to `data/out/` | ~2 s | $0 |
| `make eval` | runs the 16-step use case, scores it against the answer key, replays the switch plans over 50 scenarios with the simulator, then measures each AI technique with and without it on test sets built from the same data | ~2 min without a model; ~6 min with one | $0 without a model; about $1.3 with one |
| `make demo` | the same use case as a dry run: approvals shown as pending, nothing written | ~15 s | $0 |

Results:

| File | Contents |
|---|---|
| `research/scorecard.md` | the scorecard: pass test, research comparison, every technique with vs without |
| `research/scorecard.json` | the same numbers as data (read by the Studio) |
| `research/results.json` | the results records (substitute per event, switch plans) |
| `runs/*.json` | the trace of each run: every step's time, cost and decisions |

`make eval TECHNIQUES=free` skips the paid model measures; `TECHNIQUES=off` skips all
technique measures.

**Live run with the approval step** (asks on the terminal, then writes drafts):

```bash
uv run --env-file .env python -m usecase.run usecase/usecase.yaml --no-dry-run --approve ask
```

Answer `y` at the approval prompt; the change notices and purchase orders are written
as drafts (never sent) to `outbox/`.

## 7. Open the Studio (web UI)

On the VM, in two tmux windows:

```bash
make studio-api      # window 1: API on 127.0.0.1:8000
make studio-web      # window 2: front end on 127.0.0.1:5173 (npm install on first run)
```

On your own computer, open an SSH tunnel and keep it open:

```bash
ssh -L 5173:127.0.0.1:5173 <user>@<vm-address>
```

Then browse to **http://localhost:5173**. The front end forwards its `/api` calls to
the API on the VM, so only the one tunnel is needed. The Switchover page shows the
scorecard of the last `make eval`.

## 8. Troubleshooting

| Symptom | Fix |
|---|---|
| `Data ... has no data files` | run `make data SEED=n` first, or pass `make eval DATA_DIR=<folder>` |
| `Model: none configured ... Running offline` | `MODEL_PROVIDER` is empty in `.env`; outside `make`, add `--env-file .env` to `uv run` |
| `price for ... is not set` | set `MODEL_PRICE_PER_MTOK=in,out` in `.env`; only the cost figures change |
| Scorecard rows say `not run: no model key` | expected without a model; the free with/without measures are still shown |
| `npm` errors in `make studio-web` | check `node --version` is 20.19 or newer |
| The Studio page cannot reach the API | check `make studio-api` is running on the VM and the SSH tunnel is open |

## Where to read more

- `research/decision_note.md`: the research question, results, decision and what failed
- `usecase/usecase.yaml`: the 16 steps and their settings
- `blocks/*/manifest.yaml`: what each block does, needs and writes
