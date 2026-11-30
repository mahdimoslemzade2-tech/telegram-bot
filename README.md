# G95 MESSAGE

Decentralized, resilient, multilingual messenger — **Modular Monolith + Clean Architecture**.

> Status: **Phase 1–3 in progress.** Architecture stabilized, data model designed,
> API core started with automated tests. No datacenter, VPS, domain, or paid
> service has been purchased. G95 CONTROL UI is **forbidden until explicit owner
> permission** (Phase 18).

## Quick start (Android-only friendly)

See [`docs/ANDROID_DEV_GUIDE.md`](docs/ANDROID_DEV_GUIDE.md) — the whole flow
works from an Android phone via GitHub Codespaces or Termux.

```bash
npm install
npm test          # run API tests (Vitest)
npm run dev:api   # run the API on :3000
```

Local infra (optional): `docker compose up -d` → PostgreSQL + Redis + MinIO.

## Docs

- [`docs/TECHNICAL_REPORT.md`](docs/TECHNICAL_REPORT.md) — full technical report (15 items)
- [`docs/DATA_MODEL.md`](docs/DATA_MODEL.md) — database model + RPO/RTO
- [`docs/ANDROID_DEV_GUIDE.md`](docs/ANDROID_DEV_GUIDE.md) — mobile-only dev workflow

## Structure

```
apps/api          NestJS core API (auth, audit, health) — runnable + tested
apps/message-web  PWA — Phase 17 (placeholder)
apps/control-web  PWA — Phase 18, DO NOT BUILD without permission
packages/*        shared, types, validation, config, security
```

## Security note

⚠️ The legacy Telegram bot token previously hardcoded in `bot.py` has been
moved to an environment variable. The old token is in git history and
**must be rotated in BotFather**.
