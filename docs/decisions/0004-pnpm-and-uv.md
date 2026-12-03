# 0004 — pnpm for the front end, uv for Python

**Status:** accepted (2026-12-03)

## Decision
The front end uses **pnpm** (lockfile `frontend/pnpm-lock.yaml` committed);
Python uses **uv** (`ml/uv.lock` committed). No npm/pip/conda anywhere.

## Consequences
- Makefile, Dockerfile, docs and scripts call `pnpm` (`pnpm install`, `pnpm dev`,
  `pnpm test`, `pnpm gen:api`).
- pnpm's strict node_modules surfaced one hidden dependency
  (`@eslint/eslintrc`, previously hoisted by npm) — now declared explicitly.
- Docker builds use corepack pnpm with a store cache mount.
