# backend/ — Spring Boot (placeholder, later)

**Owner:** unassigned. **Status:** not started.

Will contain the Spring Boot backend. Contract it must respect when it arrives:

- Expose `/api/**` to the front end.
- Forward `/api/ai/**` to the Python API (`fleetsense_api`) **without changing
  paths**, so the front end never notices the switch (flip `API_BASE_URL` from
  `http://localhost:8000` to `http://localhost:8080` and rebuild nothing).
- Own agency management, auth and persistence; AI features stay in Python.

Until then the front end talks to the Python API directly through the Next.js
proxy (`frontend/src/app/api/[...path]/route.ts`).
