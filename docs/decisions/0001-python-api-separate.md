# 0001 — The AI API is a separate Python service, behind one path contract

**Status:** accepted (2026-12-03)

## Context
FleetSense will eventually have a Spring Boot backend (agency management, auth).
The AI features are Python (pandas/sklearn/LightGBM/CatBoost).

## Decision
One FastAPI app (`fleetsense_api`) serves all AI features under
`/api/ai/<feature>/...`. The browser never calls it directly: the Next.js proxy
forwards `/api/*` to `API_BASE_URL` read at runtime. When Spring Boot arrives it
exposes the same paths and forwards `/api/ai/**` to the Python API.

## Consequences
- The front end never changes its paths; switching backends is a one-line env
  change (`API_BASE_URL`), no rebuild, no CORS.
- The proxy is the single place to add auth headers later.
- Champions load once at API startup; a missing champion yields 503, not a crash.
