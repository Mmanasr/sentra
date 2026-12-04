# Sentra — Centralized Monitoring & Intelligence

![Java 21](https://img.shields.io/badge/Java-21-ED8B00) ![Spring Boot](https://img.shields.io/badge/Spring%20Boot-Backend-6DB33F) ![PostgreSQL](https://img.shields.io/badge/PostgreSQL-18-4169E1) ![Flyway](https://img.shields.io/badge/Flyway-Migrations-CC0200) ![OSHI](https://img.shields.io/badge/OSHI-Telemetry-555555) ![React](https://img.shields.io/badge/React-Frontend-61DAFB) ![TypeScript](https://img.shields.io/badge/TypeScript-UI-3178C6) ![Docker](https://img.shields.io/badge/Docker-Compose-2496ED) ![CI](https://github.com/Mmanasr/sentra/actions/workflows/ci.yml/badge.svg) ![License](https://img.shields.io/badge/License-MIT-green)

## Project overview

Sentra is a full-stack, single-host observability and diagnostics MVP. It collects CPU and RAM utilization, JVM heap metrics and host identity, records historical samples, provides process/storage/network diagnostics, and evaluates warning and critical thresholds. Alerts can be acknowledged and recovered. Historical views cover one hour or 24 hours.

## System architecture

```mermaid
flowchart LR
    Browser[React dashboard] -->|HTTP /api/v1| Nginx[Nginx reverse proxy]
    Nginx -->|REST :8080| API[Spring MVC controllers]
    API --> Services[Metrics, diagnostics and alert services]
    Collector[Scheduled collector every 30s] --> Services
    Services --> OSHI[OSHI host telemetry]
    Services --> JPA[Spring Data JPA]
    JPA --> DB[(PostgreSQL)]
    Flyway[Flyway migrations] --> DB
```

## Technology stack

| Layer | Technology |
| --- | --- |
| Backend | Java 21, Spring Boot, Spring MVC, Maven Wrapper |
| Observability | OSHI, scheduled collection, Spring Boot Actuator |
| Data | PostgreSQL 18, Spring Data JPA, Flyway |
| Frontend | React, TypeScript, Vite, Lucide |
| Deployment | Docker Compose, Nginx |
| CI | GitHub Actions; Java 21 and Node 20 |

## REST API endpoints

| Method | Path | Description |
| --- | --- | --- |
| GET | `/api/v1/system/status` | Service identity, OS and JVM uptime |
| GET | `/api/v1/system/metrics` | Current CPU, RAM and JVM heap metrics |
| GET | `/api/v1/system/metrics/history?range=1h` | Historical samples; `1h` or `24h` |
| GET | `/api/v1/system/diagnostics` | Process, storage and network diagnostics |
| GET | `/api/v1/alerts` | Recorded alerts |
| PATCH | `/api/v1/alerts/{id}/acknowledge` | Acknowledge an alert |
| GET | `/actuator/health` | Backend/database health, via backend port |
| GET | `/healthz` | Nginx health, via frontend port |

## Environment variables

Copy `.env.example` to `.env` for Compose. Never commit `.env`. A root `.env` is read by Compose; it is not automatically loaded by the local Java or Vite processes.

| Variable | Example | Purpose |
| --- | --- | --- |
| `DB_URL` | `jdbc:postgresql://postgres:5432/sentra` | JDBC URL; use localhost for local backend |
| `DB_USERNAME` | `sentra` | Database role |
| `DB_PASSWORD` | Set a unique private password | Database credential; required |
| `VITE_API_BASE_URL` | `/api/v1` | Public frontend build-time API base; local fallback `http://localhost:8080/api/v1` |

## Quick start (Docker Compose)

Requires Docker Engine/Desktop and the Compose plugin. For a new database:

```sh
git clone https://github.com/Mmanasr/sentra.git
cd sentra
cp .env.example .env
# Windows PowerShell: Copy-Item .env.example .env
# Edit .env and replace the password placeholder before starting.
docker compose up --build
```

Dashboard: <http://localhost:5173>. Backend: <http://localhost:8080/api/v1/system/status>.

```sh
docker compose ps
curl -fsS http://localhost:8080/actuator/health
curl -fsS http://localhost:5173/api/v1/system/status
docker compose down
```

The named `sentra_pgdata` volume persists data across ordinary restarts and `down`. **Existing PostgreSQL 18 installations:** read the [persistence upgrade warning](docs/architecture.md#persistence-upgrade-warning) and verify a backup before changing the mount. Do not delete volumes.

## Local development

Prerequisites: Java 21, PostgreSQL, Git, and Node 20.19+ (or Node 22.12+ or a newer supported release). Create the `sentra` database and a login role with schema creation privileges; use a private password.

Run the backend in PowerShell:

```powershell
$env:DB_URL = 'jdbc:postgresql://localhost:5432/sentra'
$env:DB_USERNAME = 'sentra'
$env:DB_PASSWORD = Read-Host 'Database password'
Set-Location backend
.\mvnw.cmd spring-boot:run
```

In a separate terminal from the repository root:

```powershell
Set-Location frontend
npm.cmd ci
npm.cmd run dev -- --port 5173 --strictPort
```

Open <http://localhost:5173>. The existing backend CORS policy allows that origin. Leave `VITE_API_BASE_URL` unset locally to use the direct localhost fallback, or set it to the same backend URL. In Docker Compose use the same-origin proxy. Rebuild the frontend when its API base changes.

## Tests and CI

With a dedicated PostgreSQL test database and its environment variables configured, run `./mvnw test` in `backend` (Windows: `.\mvnw.cmd test`). Run `npm ci` and `npm run build` in `frontend`. GitHub Actions runs these checks for pushes and pull requests targeting `main`, with an isolated PostgreSQL service for the backend.

## Deployment scope and limitations

Sentra is an unauthenticated single-host MVP, not yet a multi-cloud SaaS. Compose binds ports to loopback for local use. Host PID sharing increases visibility and security exposure; Docker Desktop may report its Linux VM. Do not expose the app publicly without authentication, authorization and TLS. See [architecture notes](docs/architecture.md).

## Contributing and license

See [CONTRIBUTING.md](CONTRIBUTING.md). Distributed under the [MIT License](LICENSE).
