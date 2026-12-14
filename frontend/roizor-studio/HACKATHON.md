# ROIzor Studio front end: guide for Gradient 2026 teams

This folder is the ROIzor Studio front end. It's where use cases are set up and designed as a flow of blocks. Use it to see how your team's work will look inside ROIzor: the blocks you build for your statement are the kind of blocks that appear on this canvas, and the best ones go into ROIzor's block library.

**What it is, and isn't:** a front-end prototype that runs in your browser. Everything you see is sample data. There's no backend, no AI model and no connection to your team's pipeline. Validate, Test run, the report and Go live all work on sample figures. Your work is saved only in your own browser.

## 1. Run it

You need Node 20.19 or newer.

```bash
cd roizor-studio
npm install
npm run dev
```

Then open http://localhost:5173.

## 2. Sign in

Enter your work email and select **Sign in**. There's no password: the email only names your account in this browser. **Log out** is in the account menu at the bottom of the left rail.

## 3. Set up a use case

You land on the setup screen. It has four steps, listed on the left.

1. **Pick a kind.** The kind decides what the use case is allowed to do:
   - **Analytics Automation** reports and changes nothing.
   - **Decision Intelligence** recommends, and a person approves.
   - **Process Automation** and **Process Optimization** change records within limits.

   Most statements are Decision Intelligence: an agent decides, a person approves, and actions go to an outbox as a dry run.
2. **Define it.** Pick the **business area**, the function that owns the outcome (for example Merchandising). Then fill in the fields the kind needs: goal, the decision, cadence, guardrails, approver and so on. Each field is marked *needed*, *proposed* (select **Accept**), *default* or *set*. You can also type the use case in a sentence under **Describe it in one go**, and the fields it recognises are filled in for you.
3. **Continue to the Studio.** The canvas starts from what you entered.

Want to look around first? **Skip – open the sample use case** opens a finished example.

## 4. Pick a subject area

In the Studio, the left panel lists your business area's **subject areas**. A subject area is a data domain: its tables, its KPIs and the blocks that work on them. Select one to see its tables and KPIs, then use **→** to see its blocks.

**Statement 1 (Retail) example:** business area **Merchandising**. Its subject areas are Sales & stock cover, Transfers & logistics, Pricing & promotions, and Demand context. There's also a ready-made template, **Stuck stock: transfer, discount or wait**, under **Templates** at the top right of the canvas.

## 5. Build the flow on the canvas

- **Add a block:** drag it from the left panel onto the canvas, or double-click it.
- **Connect blocks:** drag from the dot on one block's right edge onto the next block.
- **Set up a block:** select it. The panel on the right shows its settings. Gold means a setting is still needed.
- **Check the flow:** **Validate** finds steps that still need input. **Test run** walks the flow with sample data and times each step.
- **Undo:** ⌘Z (Ctrl+Z on Windows and Linux).

The canvas's columns are the kind's stages. For Decision Intelligence they are **Sense → Decide → Approve → Act**. Any flow that writes to a system needs an approval step before the write.

The keyboard button in the canvas's bottom-left corner lists every shortcut.

## 6. Explore the other pages

The four modes at the top of the Studio:
- **Design:** the canvas.
- **Report:** what the flow produces each run.
- **Runs:** your test runs and where the time goes.
- **Manage:** lifecycle, readiness checks, owner and history.

## 7. Ask the Assistant

Every page has an **Assistant** (the sparkle button at the top right). Ask it in your own words, for example:
- "What's still needed?"
- "Which kind fits my case?"
- "Add an approval after this step"
- "Can we go live?"

It suggests changes as buttons. It never changes your flow on its own, and ⌘Z undoes anything you apply. The Assistant runs in your browser and works from the flow on screen, not from an AI model.

## Statement 4 (Manufacturing): this team's workspace

The Studio is set up as a **Manufacturing** workspace for statement 4, "Switch to a substitute part without scrap or stoppage".

- **Skip – open the sample use case** opens the ECO flow: a Process Optimization use case whose canvas stages are **Sense → Choose → Approve → Tune & act**. Its steps are the team's blocks (`load_data`, `explode_bom`, `build_plant_graph`, `trace_where_used`, `read_spec_text`, `match_hard_specs`, `choose_substitute`, the engineer's approval, `plan_switchover`, `replan_switchover`, `check_switch_limits`, `draft_change_notice`, `draft_purchase_order`, then the outbox). The same flow is the **Discontinued part: substitute & switchover** template.
- **Business areas:** Engineering change, Production planning, Procurement, Quality, Sales & service (retrofit and quotes, the optional extensions), Maintenance and Finance. Their subject areas list the statement's tables (`bom`, `parts_catalogue`, `stock`, `schedule`, `scenarios`…) and KPIs (scrap value, stoppage hours, zero-stoppage pairs, moves within limits).
- **Switchover** (a mode next to Design, for Engineering change and Production planning use cases) shows the loop on one page: the pass test; the 10 events with their tagged cases; each event's where-used, ranked shortlist and rejected near-misses with the spec they fail; the engineer's one-time approval; each line's switch plan replayed batch by batch on a scenario under the fixed rule, optimise-once or re-plan-daily policy; the move log checked against the limits, with rollback; the research comparison; and what goes to the outbox. **Export results.json** downloads the sample in the `events` and `switches` record shape.
- The events are sample data (`src/data/eco-mock.ts`), and the batch-by-batch replay is a front-end copy of the simulation rules (`src/lib/switchSim.ts`). The judges replay `research/results.json` with their own simulator.

### Connected to the team's blocks (Studio API)

`demo/api` is a small FastAPI server that connects the Studio to `usecase/usecase.yaml`. Run each command in its own terminal, from the repo root:

```bash
make studio-api   # 127.0.0.1:8000 – needs `uv sync --all-extras` (or make setup) once
make studio-web   # http://localhost:5173 – forwards /api to the API
```

- **Ready blocks** are the ones `usecase.yaml` runs: all 14, from `load_data` to `draft_purchase_order`. On the canvas they read "in usecase.yaml" and have a purple edge. Their settings and details come from their `manifest.yaml`.
- **Run** runs `usecase.yaml` for real. Pick the mode beside the button (the choice is remembered):
  - **Dry run** (default): approvals are recorded pending (never asked) and the drafts are planned; nothing is written. Same as `make demo`.
  - **Normal run**: the run stops at each approval and waits for you in the run panel. That is `ok_to_switch`, and then `draft_change_notice` and `draft_purchase_order`, which each ask before they write. The card shows the question and what the step before printed (the substitutes table). **Approve and continue** carries on; **Deny and stop** stops the run there, and the later steps are skipped. Approved drafts are written to `outbox/`; nothing is ever sent. Each answer, with who gave it and the note, shows on its step and in the run's log. An approval nobody answers within an hour counts as denied.
  - Each ready step shows its real status and time. The whole chain takes about 40–75 s (plus the time you take to answer). A setting you change on a ready step is sent as an override for that run only; `usecase.yaml` itself isn't changed.
- **Switchover → From usecase.yaml** shows the real output: a figure per block, the substitutes and the decision per event, where-used, the switch plan per event × line (click one for its scenarios and every move), and the planned change notices and purchase orders. **Data model** shows the data dir's tables and how they join. **Runs → Run records** lists `runs/*.json`.
- **AI model:** `usecase.yaml` turns the model on: `read_spec_text` (`method: rules+model`, up to `max_model_parts: 50` parts) and `choose_substitute` (`use_agent: true`). The runner reads the model from `.env` (`make demo`, `python -m usecase.run`, `make studio-api` and `python -m demo.api` all load it); blocks never see the keys.
  - The top bar shows **Model · provider:model** (or **Model · offline** / **check .env**); each test run shows its model calls and cost.
  - The canvas opens with `usecase.yaml`'s settings, so a test run sends only what you change there.
  - The model is asked only when it's needed: free-form spec text the rules can't read, and (with `agent_scope: unclear`) events with unclear parts. On `data/out` the rules read everything, so a run can make 0 calls. Set `agent_scope: all` to have the agent check every event.
  - `make studio-test` and `make check` stay offline (`MODEL_PROVIDER` empty).
- **When a block is ready:** add it to `usecase.yaml`, restart the API, and reload the Studio. It needs no frontend change if its card already exists in `taxonomy.ts`.
- **Without the API:** the top bar says "API offline · sample data", and the Studio works on sample data as before.
- **Safety:** the API writes only after a person approves in the Studio (normal runs) and never sends anything; it never reads `_key/`, and listens on 127.0.0.1 only. Its tests run with `make studio-test`.

## Adding your own blocks (optional)

To see your team's blocks in the Studio, add them as a subject area's blocks in `src/data/taxonomy.ts`. To add a new block type with its own settings, use `blockTypes` in `src/data/studio-mock.ts`. The **Adding a block type** section of the README explains how.

Please don't edit `src/components/ui`. Those files are pulled in from affectUI and get overwritten.

## Questions

Ask in the hackathon channel.
