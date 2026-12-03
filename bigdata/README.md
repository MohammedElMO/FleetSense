# bigdata/ — Big data platform (placeholder)

**Owner:** Amine. **Status:** not started (features 8 and 9).

| Folder | Will contain |
|---|---|
| `spark/jobs/` | Spark batch/stream jobs. Must reuse the pure feature functions from `ml/src/fleetsense_ml/features/` so features are computed identically offline and in streaming. |
| `kafka/producers/` | Producers simulating/collecting market listings (feature 8, Market Pulse). |
| `airflow/dags/` | Orchestration of periodic jobs (retraining, data refresh). |
| `hive/ddl/` | Hive table definitions over `data/`. |
| `benchmarks/` | Performance measurements for the report. |

Services will be defined in `docker-compose.bigdata.yml` (documented placeholder
today). Shared rules: read config from `.env`, never commit data, write outputs
under `data/` or the warehouse — not in `ml/artifacts/` (that belongs to the
Python training pipeline).
