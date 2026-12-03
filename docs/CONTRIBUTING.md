# docs/ — how agents write documentation

This file is the entry point for any agent (or human) writing or updating
FleetSense documentation. Read it before touching any file in `docs/`.

## Folder structure

```
docs/
├── CONTRIBUTING.md              ← this file — read first
├── architecture.md              ← system overview, services diagram, data flow
├── design-system.md             ← front-end component contract
├── adding-a-model.md            ← step-by-step: add a submodel or task
├── adding-a-feature-screen.md   ← step-by-step: add a Model Lab page
├── decisions/                   ← Architecture Decision Records (ADRs)
│   └── NNNN-<slug>.md           ← one per irreversible/non-obvious decision
└── reports/
    ├── TEMPLATE.md              ← copy this for every new feature report
    └── feature-<N>-<slug>.md   ← one per feature, updated as it evolves
```

`docs/setup/` contains original agent briefs — do not modify them; they are
historical.

## Which file to write when

| Situation | Write to |
|---|---|
| You made a non-obvious architectural decision | `docs/decisions/NNNN-<slug>.md` (increment N) |
| You added/changed a reusable UI component | Update `docs/design-system.md` |
| You added a new data source, model or screen | Update the relevant how-to (`adding-a-model.md` etc.) if the process changed |
| A feature milestone is reached (data ready, v1 trained, v2 trained, served) | Update `docs/reports/feature-<N>-<slug>.md` |
| The overall architecture changed | Update `docs/architecture.md` |
| Any structural change | Update `AGENTS.md` |

**Rule:** `AGENTS.md` documents structure and conventions. `docs/reports/` documents
results and history. Never put benchmark numbers only in `AGENTS.md`.

## How to write a phase report

Copy `docs/reports/TEMPLATE.md` and name it `feature-<N>-<slug>.md` (e.g.
`feature-2-depreciation.md`). Update sections in order as milestones land:

1. **Data** — fill the source table as soon as `make data` runs successfully.
2. **Models → v1** — fill after the first training run; include the champion run_id.
3. **Serving** — fill after the endpoint passes its contract tests.
4. **Models → v2** — add a new sub-section when you retrain on more data.
5. **What the model learned** — fill after SHAP runs (happens inside `make train`).

Do not leave `<!-- PLACEHOLDER -->` comments in a delivered report.

## Keeping docs current

- After any `make train`: update `docs/reports/feature-<N>-*.md` with the new
  champion, run_id, and metric table. Update SHAP section.
- After adding a dataset: update `docs/reports/feature-<N>-*.md` data table +
  write `docs/decisions/NNNN-*.md` explaining why the source was chosen.
- After any structural change to `ml/` or `frontend/src/`: update `AGENTS.md`
  section 8 (code structure guide).

## Makefile — the one entry point for all operations

Every operation has a `make` target. Never call `uv run python -m …` or
`pnpm …` by hand when a target exists.

```
make setup          Install uv deps + pnpm deps (run once after clone)
make data           Download all sources → clean → merged_clean.parquet
make train          Tune + fit all submodels → promote champion
make train SUBMODELS=lightgbm TRIALS=20
                    Retrain one submodel with a custom trial budget
make promote RUN=<id> SUBMODEL=<name>
                    Override the automatic champion choice by hand
make api            Start the FastAPI dev server on :8000
make front          Start the Next.js dev server on :3000
make gen-api        Regenerate frontend/src/lib/api/schema.d.ts from running API
make test           pytest + vitest (must stay green)
make lint           ruff + mypy + eslint + tsc (must stay green)
make up             Full stack in Docker (api + frontend)
make down           Stop the Docker stack
```

The `UV` variable lets you override the uv binary path:
```bash
UV=/home/user/.local/bin/uv make train
```

uv is NOT in the system PATH in some CI environments — always use the full path
or set the `UV` variable.

## ADR format

```markdown
# NNNN — Short decision title

**Status:** accepted (<date>)

## Context
Why did this choice come up?

## Decision
What was decided, in one or two sentences.

## Consequences
What it enables and what it constrains.
```

Keep ADRs short (one screen). They record the *why*, not the *what* (the code
records the what).
