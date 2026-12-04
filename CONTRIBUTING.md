# Contributing to Sentra

1. Fork or create a branch from `main`.
2. Follow the local development setup in [README.md](README.md).
3. Keep changes focused; add tests for behavior changes and a new Flyway migration for schema changes. Do not edit migrations already applied to deployed databases.
4. Run `./mvnw test` in `backend` and `npm ci && npm run build` in `frontend`.
5. Open a pull request explaining the problem, solution, validation and any migration implications.

Never commit real credentials, `.env`, generated builds, logs or host diagnostics containing private information. Report security issues privately to the maintainer rather than publishing credentials in issues.

See [architecture notes](docs/architecture.md) for deployment limitations.
