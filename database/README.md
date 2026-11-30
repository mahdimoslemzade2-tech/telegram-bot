# Database

- Schema: `apps/api/prisma/schema.prisma` (PostgreSQL 16 + Prisma).
- Multi-DC design (Phase 10): Patroni + etcd, Streaming Replication,
  Sync only for critical writes. See `docs/TECHNICAL_REPORT.md` §10 and
  `docs/DATA_MODEL.md` for RPO/RTO per data type.
- Backups must be restore-tested regularly; an untested backup is not a backup.
