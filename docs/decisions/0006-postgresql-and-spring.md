# 0006 — PostgreSQL 16 and Spring Boot

The team stack runs Next.js, Spring Boot, FastAPI and PostgreSQL. Java exposes health and forwards AI GET and POST requests, preserving URI, JSON status and body. It does not forward browser cookies or authorization headers. Docker supports a bundled database and a separate external database configuration.

Flyway owns the schema. The local non-superuser role owns the application tables. Composite foreign keys ensure that branches, vehicles, customers, contracts and financial records refer to the same agency. These constraints do not provide read authorization. The application must enforce user access before adding agency endpoints.

Reservations and vehicle blocks occupy one calendar. The PostgreSQL btree_gist extension supports an exclusion constraint combining vehicle identity and half-open timestamp intervals. Pending, confirmed and active entries block overlaps even under concurrency. Expiry must be recorded as a status change. Back-to-back rentals can share a boundary.

The database stores MAD using fixed precision decimals, timestamps with time zones, image object keys and versioned analysis payloads. Training data stays separate from actual inventory. No accounts or reservations are seeded automatically.
