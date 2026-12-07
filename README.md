# NOVA Rx

نظام تشغيل صيدلية كامل (كاشير + مشتريات + مخزون + حسابات + واتساب) — اتعمل لصيدلية د. أحمد السوسي في مصر، ومجهّز يتباع لصيدليات تانية (white-label).

A full pharmacy operating system for Egyptian pharmacies: point of sale, purchasing and receiving, lot/expiry stock (FEFO), customer and supplier credit, shifts, reports, WhatsApp inbox, clinical warnings and an offline emergency sale page.

## Where it runs

| Part | What | Where | How it deploys |
|---|---|---|---|
| App (front end) | `index.html`, `purchases.*`, `whatsapp.html`, `app/`, `sw.js` | Cloudflare Worker `nova-rx-preview` | Automatic: a new `worker/live/nova-rx-preview.<task>.js` on `main` → `auto-deploy-preview.yml` |
| API staging | `backend/` | Worker `nova-rx-api-staging` + D1 `nova-rx-staging` | `deploy-backend-staging.yml` (manual) |
| API production | `backend/` | Worker `nova-rx-api` + D1 `nova-rx-production` | `deploy-backend-production.yml` — **owner-approved only**, dry run first, backup + additive migrations + smoke + auto rollback |

Details: `docs/backend/ENVIRONMENTS.md`, `docs/DEPLOY_WORKER.md`, `docs/product/GO-LIVE.md`.

## Map of the repo

| Path | Contents |
|---|---|
| `index.html`, `*.js` at the root | The app: sale screen and the domain modules (pricing, credit ledger, stock ledger, shifts, reports, RBAC…) |
| `app/` | Numbered style/script layers loaded in order by the app |
| `purchases.*`, `supplier-*` | Orders, receiving, suppliers |
| `emergency-sales.html` | Offline sale page when everything else is down |
| `backend/` | API Worker, D1 migrations (additive only) |
| `worker/` | Built Worker artifacts (`worker/live/`, newest 10 kept) |
| `tests/` | Unit checks (`tests/unit/*.check.mjs`), browser/UX checks (`tests/ux/`), Playwright smoke |
| `tools/`, `scripts/` | Build, artifact, perf and dev scripts |
| `docs/` | Plans, design system, ops runbooks, team reviews; old material in `docs/archive/` |
| `.nova/` | Agent queue and QA reports (screenshots are not committed) |

## Working on it

```bash
npm run dev            # local dev server
node tests/unit/<name>.check.mjs   # any single unit check
```

Agents and contributors: start with `AGENTS.md`, then `CURRENT.md` (current state, 60 lines), then the relevant part of `HANDOFF.md`.
