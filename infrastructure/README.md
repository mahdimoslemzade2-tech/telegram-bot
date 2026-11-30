# Infrastructure

Docker, Nginx, CI/CD definitions.

- Local dev stack: `docker-compose.yml` at repo root (PostgreSQL + Redis + MinIO).
- Production (Phase 10+): Patroni + etcd for PostgreSQL HA, Nginx reverse proxy,
  coturn (TURN) and LiveKit (SFU) for calls — all self-hosted, no foreign CDN dependency.
- No infrastructure is purchased or provisioned without explicit owner approval.
