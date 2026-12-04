# Sentra - Centralized Monitoring & Intelligence Platform

A full-stack host observability, diagnostics, and threshold alerting platform built with Java 21, Spring Boot, PostgreSQL, Flyway, OSHI, and React + TypeScript + Vite.

## Key Features
- **Live Host Telemetry:** Real-time CPU load, physical RAM allocation, JVM heap usage, host identity, and system uptime (/api/v1/system/status, /api/v1/system/metrics).
- **30-Second Historical Collector:** Scheduled snapshots persisted to PostgreSQL with 1h and 24h trend views (/api/v1/system/metrics/history).
- **Threshold Alert Engine:** WARNING and CRITICAL evaluation with acknowledgement (PATCH /api/v1/alerts/{id}/acknowledge) and recovery tracking.
- **OSHI Host Diagnostics (/api/v1/system/diagnostics):** Process Explorer, Storage volumes, and Network interfaces.

## Quick Start (Docker Compose)
Run PostgreSQL, Spring Boot backend, and React frontend on your machine:

``bash
docker compose up --build
``r

- **Dashboard UI:** http://localhost:5173
- **Backend API:** http://localhost:8080/api/v1/system/status
