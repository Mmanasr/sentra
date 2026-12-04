# Architecture notes

- React consumes JSON REST APIs; Docker requests use a same-origin Nginx proxy.
- Spring MVC controllers delegate to services and Spring Data JPA repositories.
- OSHI supplies host telemetry and diagnostics; a scheduled collector stores snapshots every 30 seconds. The alert service evaluates thresholds and records alert state.
- PostgreSQL stores metrics and alerts; Flyway owns schema changes and Hibernate validates the schema.
- Actuator health checks the application and database connectivity; Nginx has a separate HTTP health endpoint. Compose waits for dependencies to become healthy at startup.
- The host PID namespace is shared deliberately for observability. It is a security trade-off and does not grant complete host filesystem/network visibility. The backend runs without root; access to some process details may be limited. Docker Desktop may observe its Linux VM rather than the Windows/macOS physical host.
- This is a single-host MVP. Authentication, authorization, TLS, retention, multi-host agents, cloud integrations and deployment monitoring remain future work. Do not expose its unauthenticated diagnostics or alert mutation APIs to the public internet.
- Vite variables are public, compile-time values. Keep credentials on the backend only.

## Persistence upgrade warning

The original Compose mounted `/var/lib/postgresql/data`, whereas PostgreSQL 18 images use version-specific storage below `/var/lib/postgresql`. Before switching an existing installation, identify the actual old data mount (`docker inspect`), take a verified logical backup, and plan restoration into the new layout. Do not run `docker compose down -v` or delete volumes to resolve an upgrade. PostgreSQL initialization environment variables do not change credentials in an existing initialized cluster; rotate credentials separately and match the .env settings to existing roles.
