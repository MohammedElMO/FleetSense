# Phase report — Phase 5 storefront
2026-12-25 · Delivered locally · / · /api/public/vehicles

## 1. What was asked
Connect the Moroccan market data to an illustrated demo fleet and redesign the public and authenticated journeys. This is an application change with no training run or champion change.


## 2. Data and limits
The offline exporter reads the 87,542-row merged Moroccan listing snapshot. All rows are private market observations. Twenty sample cars per city represent Renault Clio, Dacia Duster, Peugeot 208, Hyundai Tucson and Volkswagen Golf 8. Five model illustrations and six destination photos are credited in frontend/public/maroc/CREDITS.txt. Agency uploads take precedence.

All 120 sample rows missed exact rental model coverage by make, model, year and transmission. Initial demo rates use Casablanca, Marrakech and Agadir benchmarks. Rabat, Tanger and Fès use Casablanca. Asking prices are demo acquisition assumptions. Plates, seats, doors and branch allocation are synthetic. The admin handles these agency requests.

## 3. Delivery and validation
The shared storefront serves anonymous visitors and customers. A vehicle and its dates survive authentication through URL parameters. Personal documents, plate and acquisition data stay outside the public API. Ratings are aggregates for completed rentals. Existing staff tools use shared visual tokens and navigation, with English retained in several operational and AI screens.

The import ran twice with 127 vehicles and four existing reservations after both runs. A disposable stack verified public data filtering, role checks and a three-day booking in Rabat from a 390px browser through login to pending approval. The production build, 24 frontend tests, ESLint, TypeScript, 71 Python tests, Ruff and mypy passed using the Makefile recipes in Docker. GNU Make was absent on Windows.
