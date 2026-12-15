# FleetSense backend and PostgreSQL 16

## Team setup

Run from the repository root with Docker Compose 2.24.4 or newer.

```sh
docker compose up -d --build --wait
docker compose ps
```

Docker builds Java 21 with Maven, runs the gateway unit test and packages Spring Boot. Compose obtains the official PostgreSQL 16 image and starts an isolated named volume. Neither PostgreSQL nor a JDK is required on the host. The database has no published host port. An existing PostgreSQL instance can keep port 5432.

- [Application](http://localhost:3000/lab) sends API requests to Spring Boot through the Next.js proxy.
- [Database health](http://localhost:3000/api/health) should return `UP`. [AI health](http://localhost:3000/api/ai/health) checks the Python service separately.
- The Java gateway listens on localhost port 8080. FastAPI listens on localhost port 8000. To avoid conflicts, set BACKEND_PORT, ML_PORT or FRONTEND_PORT in a private root .env before starting.
- Run `docker compose logs --tail=80 postgres backend` to investigate startup failures.
- Stop with `docker compose down`. The named volume persists. Do not use the volume removal option unless you intend to erase database records.

Local development defaults work without an environment file. Set strong, distinct POSTGRES_ADMIN_PASSWORD and DB_PASSWORD values before initializing any shared installation. Changing the environment later does not rotate passwords inside an existing PostgreSQL volume.

## Existing PostgreSQL or managed service

Use a dedicated, empty FleetSense database or a previously migrated FleetSense database. Avoid pointing Flyway at an unrelated database. Provide a non-superuser migration account with schema creation rights. Install the btree_gist extension in that database in advance if the role cannot create it.

Create a private `.env.external` in the project root. Supply actual credentials separately from Git.

```dotenv
DB_URL=jdbc:postgresql://host.docker.internal:5432/fleetsense
DB_USER=fleetsense
DB_PASSWORD=replace-with-your-database-password
```

The host must accept connections from Docker. For a managed service, use its private hostname, configure provider CA trust and use JDBC TLS verification with `sslmode=verify-full`. The external Compose override omits the bundled database and requires all three settings.

```sh
docker compose --env-file .env.external -f docker-compose.yml -f docker-compose.external.yml up -d --build --wait
```

Use the same flags for subsequent commands. If switching from the default setup, stop it first with `docker compose down`. No data moves automatically. Use a PostgreSQL dump and restore for migrations between hosts.

## Migrations and tests

Flyway applies the three [versioned migrations](src/main/resources/db/migration) on startup. Hibernate uses validation mode. Add new migrations for future changes. The init script creates the local application role on first startup only. Flyway runs as that role.

```sh
docker compose exec postgres psql -U fleetsense -d fleetsense
```

To test the booking constraints on the local stack, run the following from PowerShell.

```powershell
Get-Content -Raw backend/tests/calendar.sql | docker compose exec -T postgres psql -U fleetsense -d fleetsense -v ON_ERROR_STOP=1
```

On Linux or macOS use `docker compose exec -T postgres psql -U fleetsense -d fleetsense -v ON_ERROR_STOP=1 < backend/tests/calendar.sql`. The test finishes with ROLLBACK.

## Backups and deployment

For a local custom-format backup, use a unique file name and keep the resulting dump private.

```sh
docker compose exec -T postgres pg_dump -U postgres -d fleetsense -Fc -f /tmp/fleetsense.dump
docker compose cp postgres:/tmp/fleetsense.dump ./fleetsense.dump
```

Test restoration in an isolated database before moving production data. Use separate runtime and migration permissions in production. Restrict network access, add TLS and authentication and arrange off-host backups before accepting real customer data. The current release supplies the database structure and AI gateway. Sign-in and agency business APIs remain future work.
