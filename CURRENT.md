# NOVA Rx — CURRENT (snapshot, 60 lines max; read this, not all of HANDOFF.md)
Last updated: 2026-12-09 (sale-bar rounds 41-53 wallet/customer/Enter/receipt/sticker; rail right + sale-bar trial local; sale screen Apple pass + calm pay window; receiving + «طلب» rails as rows + shift back row, desktop only; sale clean + top bar + left rail; 26/26 complete + post-audit Design/QA Critical+High fixes & prominent WhatsApp pill verified locally; pushed 2026-12-06 `51214f9`, production NOT deployed). GitHub `main` wins; old log: `docs/archive/current-history/CURRENT-until-2026-11-23.md`.

## Boot order
1. `AGENTS.md`  2. `CURRENT.md`  3. Relevant section of `HANDOFF.md` + Issue #87  4. `docs/skills/nova/SKILL.md`  5. `docs/ERP_MASTER_PLAN.md` & `reports/erp-roadmap.json` for scope/acceptance. Related: `docs/procurement/SUPPLIER_OPERATION_RECONCILIATION_DESIGN.md`, `.github/workflows/deploy-worker.yml`, `tests/unit/worker-gemini-route.check.mjs`.

## Priorities
1. Core pharmacy operational reliability (POS, credit, discount limits, inventory/lots, catalog CRUD, receiving, customers, shifts, reports, RBAC, encrypted backup, offline `/emergency-sales.html`).
2. Commercial readiness for selling NOVA Rx to other pharmacies: white-label pharmacy profile (`nova-rx-pharmacy-profile-v1`), multi-tenant onboarding behind `NOVA_ONBOARDING` / `novaOnboarding`, clean operator/buyer deployment docs (`docs/product/GO-LIVE.md`).

## Team (from 2026-12-01)
10 department personas in `docs/team/` (09 accounting Pacioli + 10 pharmacy Cohen added 2026-12-01: money changes add 09, item/stock/dispensing changes add 10) (README = who reviews what; `RUN.md` = how to run them, ready prompts). **Jobs (product) is the manager**: work questions go to him, the owner only for push / production / reversing his decisions. Every reviewer is an independent session (paper reviews: one session, up to 3 lenses; token rules in `RUN.md`, Jobs 2026-02); app runtime speed is the top rule. **Jobs Batches 2, 3 & 4 complete (all Critical/High fixed & re-probed; Batch 5 next: `shift.close` RBAC permission per `2026-12-02-batch4-decisions-jobs.md`).**

## Who is on what
- **Antigravity:** Lead manager and primary implementer on `main` (batches reviewed independently before push).
- **Claude sessions:** Secondary implementer/reviewer on request only; QA loop disabled manually by owner.

## Merged to main
- PR `#584` (`ff80d56`): slimmed `CURRENT.md`; `4ab71bf`: governance update (`AGENTS.md`).
- `e5e5a97` + `4839998` (`rcv31`): Batch 1 fixes (shift double-close guard, async autoPrint, live stock/customer refresh, lazy receiving embed, receiving mouse click, settings card layout) deployed to preview; `Non-WhatsApp UX checkout and page regression checks`, `Perf budget`, `Secret scan` green.
- Batches 2–7 (`rcv32`–`rcv37`): catalog CRUD, pharmacy profile, light mode, setup wizard, settings/tools/reports declutter, unified sale header + rail, purchases/receiving/inventory UX (details: `HANDOFF.md`).
- Claude 2026-11-29..12-01 (`8ed7544`, pushed, CI green, production NOT deployed): tour fixes, tools «بحث» hub, stock shelf-label button.

## Pushed 2026-12-06 (`51214f9`, CI: perf/backend/secret green, preview uxsale32 deployed, production NOT deployed; Playwright only fails the old ux-batch1 EN-mode Arabic text check)
- `2b6f812` the Core (design system, renamed from "design bible") `docs/ux/DESIGN-SYSTEM.md`; `9c0c9a9`..`8e24896` team personas + reviews (`docs/team/`).
- `218121f`, `9287c4c`, `3020e88` sale/payment: fast Enter, scanner-safe payment window, Esc cancels while opening, customer Enter (single/exact match), grey disabled checkout, lazy labels-panel CSS (`app/211`), receipt stickers button removed. Test: `tests/ux/checkout-fast-keys.mjs`.
- Batch 2 (`19dc2d0`, `3bf5831`): drawer SSOT `novaDrawerExpected` (`المتوقع في الدرج`) & `novaStockNow` parity (`395,516.06` / `20` shortages), Invoices `HEAVY=1` `278ms` 1x / `2,847ms` 4x (default `اليوم`), Shift `298ms` warm 1x / `1,781ms` 4x + open/closed state, loyalty UI hidden + Stock cols gated. Reviews: `docs/team/reviews/2026-12-01-batch2-*.md`.
- Batch 3 (`118f92f`, `0ac0202` + recheck): `/purchases#needs` 20/20 cold+warm parity + `tracked` zero + «الوردية», Accounts lazy cards + `HEAVY=1` `242ms` 1x / `1,781ms` 4x (`inc` `1,718ms` 4x) + 1 green btn/tab, Invoices 11 els/row + Light `نسخة` `15.11:1`, decision settings removed + `#novaExpensesSection` SSOT (cashier+owner), Purchases/Profit contrast `>=5:1`. Size ratchet `+1.73%` HTML / `+3.23%` JS/CSS. Test: `tests/ux/jobs-batch3.mjs`; reviews+recheck: `docs/team/reviews/2026-12-01-batch3-*.md`.
- Batch 4 (`53bcddf`..`2dfcc3a`): Shift shared frame, top bar order + WA in `⋯`, Stock column, `return-once`, Accounts vertical list (`tests/ux/accounts-phone-sections.mjs`), full 9-dept audit (`d5de1ae`).
- Batch 5 (`71604b5`..`5fd40e0`): money atomicity, dispensing/FEFO/dispName, SW offline/backup, shift/fawry/suppliers, light contrast & 2-tab sync.
- Batch 6 (`8bfe4fc`, `b7a8504`, `144d712`): (6A) 300ms lookup, i18n, lazy prefetch; (6B) `/purchases` unified, Core tokens, `-2,493 B`, CSV copy (`batch6b-design-purchases.mjs`); (6C) decimals, exact strip pricing, item card packaging/recall, `0.5` adjust/destruct, controlled returns, lot warn (`batch6c-pharmacy.mjs`).
- Batch 7 (`650ae5a`, `e842aac`, `9139e85`, `b521c97`, `dee7605`): Egypt in `SUPPORTED-MATRIX.md`, white-label defaults + `/sticker-studio.html` dynamic profile + no GitHub link, honest local-auth/`#novaAboutCard` copy, optional `taxId` & honest receipt title, silent `/api/suppliers/status` offline + «مسح بيانات التجربة» (`batch7-commercial.mjs`).
- Post-audit & Prominent WA (2026-12-02): `RKEY` checkout fix, `#novaWaBtn` non-green pill on `/` & `/purchases` (no dup in `⋯`/`المزيد`), SVG icons on `#load`/`#tileDraftsBtn`, `/purchases` nav order & embed no-dup bar, `#novaRepMoney` share & active rail contrast, mobile held-bar wrap, `/sticker-studio.html` Light theme + `#15803d` CTA + local Cairo font, `470` fast `place()` (`803ms` CPU x4) (`post-audit-fixes.mjs`).
- Sale screen v2 (2026-12-06, Claude): HCI pass — expiry in search results, full debt on rail card, undo for add (Ctrl+Z), green new row, one discount field, look-alike/strength warning, «آخر مرة» hint, customer field in the rail (search box = products only), light quick-register. Report `docs/ux/SALE-V2-2026-12-06.md`.
- Sale screen v3 layout (2026-12-06, Claude): one top bar (WhatsApp once), full-width search, one-line results with chips, rail with open discount field + 36px total + 72px «ادفع F9», undo scoped to page. v3.1: discount rows only with a discount, segmented qty, receipt footer. Report `docs/ux/SALE-V3-2026-12-06.md`.
- Pages round 1 (2026-12-06, Claude): «الطلبيات» gets the rail frame, list pages share one search/table rhythm, invoices/accounts period buttons unified, return window light colours. Report `docs/ux/PAGES-1-2026-12-06.md`; 3 reviews + fixes in `docs/team/reviews/2026-12-06-sale-v3-pages1-*.md` (364a4f8). Size: owner chose «قلّل» — PERF-08 build drops leading indentation (`tools/strip-comments.mjs`), ratchet +6.56% → +1.52% with the limit unchanged. Fix-all batch (owner «صلحهم كلهم»): QA 6 double scan, QA 7, design leftovers, EN text; 3 reviews + fixes in `docs/team/reviews/2026-12-06-fixall-*.md`.
- Top bar round (2026-12-07, Claude): one top bar on every page (WhatsApp green, stickers in «⋯», shift state = dot on «الوردية»), one 48px second row on every desktop page, orders sub-tabs in the rail, rail on the LEFT by default (`nova-rail-side=right` restores). 11 hidden CI tests updated + 2 real fixes (language buttons, printer chip 44px). Reviews: `docs/team/reviews/2026-12-07-topbar-reviews.md`; preview `uxsale34`. FULLSCREEN default (2026-12-09, owner «يلا حطها مافتراضي», desktop ≥1200): lazy `app/604-fullscreen.js` — first tap/key after opening goes full screen, Esc locked (hold Esc to leave), not forced back after leaving; ⚙ → الطابعات والأجهزة «شاشة كاملة تلقائي» (`nova-fullscreen=off`); automated browsers only with `nova-fullscreen=on`; test `tests/ux/fullscreen-default.mjs`, preview uxfs01. APP-ICON (same day, «ايوه و انشره»): pharmacy «S» navy icon (Google Flow, from delivery/icon-512.png) → `icons/nova-rx-{32,180,192,512}.png`, manifest + tab/touch icons; `icon.svg` kept (stickers use it).
- Sale clean (2026-12-07, Claude): rail = customer, shift note when closed, discount, total, pay; table item | total | qty | ✕; no logo/search icon/«الوردية» tab on wide screens («الوردية» first in الحسابات); search results trimmed. Review: `docs/team/reviews/2026-12-07-sale-clean-review.md`.
- RCV-WHITE + SHIFT-BACK (2026-12-07, Claude, local only, owner: desktop ≥1200 only until he says): «الطلبيات › استلام» rail white with field rows + total/button at the bottom; «الحسابات» back row on the shift rail. Test `tests/ux/rcv-white-shift-back.mjs`; preview `uxsale37`; review `docs/team/reviews/2026-12-07-rcv-white-shift-back-review.md`. NEEDS-ROWS: «طلب» rail the same (filter rows, «الموردين» row, «تكفي» 158px field; `purchases.css`), test `tests/ux/needs-rows.mjs`, preview `uxsale38`, review `docs/team/reviews/2026-12-07-needs-rows-review.md`.
- SALE-APPLE + PAY-CALM (2026-12-08, Claude, local only, desktop ≥1200): «3*name» qty, Tab to qty, sales-ranked search, packaging form on the unit button, big-qty undo, discount kind in field; pay window 400px over the rail, amount first, no ready amounts, shift-closed line. Test `tests/ux/sale-apple.mjs`; preview `uxsale39`; review `docs/team/reviews/2026-12-08-sale-apple-review.md`.

- SALE NEW-ONLY (2026-12-09, owner «انا عايز الجديد بس الشكل القديم مش عايزه»): desktop ≥1200 = the new sale layout only (`app/600` wanted() = mq.matches; `nova-sale-layout` key and `?layout=` gone); below 1200 the old pay window stays. Panel pay now waits while a step's window is open (controlled-drug data, manager approval) and a cancel brings the rows back with «البيع ما اتمش» (was: invisible window blocked the screen). Tests that check the old window run at 1180; new `tests/ux/sale-bar-steps.mjs`. Open owner Q: panel wallet has no transaction-number box. Held list «⋯ → الفواتير المعلقة» opens again (was dead in this layout); English words for the panel. Preview uxnew03. (History: SALE-BAR trial rounds 1-59 in docs/team/reviews/2026-12-08-sale-bar-review.md.)

## Open PRs
- Check GitHub for legacy draft PRs (`#553`, `#566`) and issues (`#545`, `#550`) before acting.

## Known breakages
- Fail locally on main before 2026-12-01 work too (not regressions): catalog-load timeouts, commercial-readiness, customer-debt-payment, settings-copy, oversell-inline, checkout-polish («focus add customer»), ux-batch3, lazy-css (Receiving 480), sale-sticker-modal, issue-2/issue-4 (Linux chromium path).
- CI `Playwright POS smoke` previously failed on `ux413-wa-voice.mjs` (`Send a photo... + 24 h note`); physical phone, thermal printer, and live second-device restore still require the owner.
- `worker/live` holds >10 preview artifacts (pruning is owner-only). Local print agent / cash drawer pulse is not installed yet.
- Perf budget: `index.html` must stay <= +5%; keep new screens in lazy modules or modals.

## Waiting on the owner
Physical phone + thermal printer go-live check (`docs/product/GO-LIVE.md`), D1/Cloudflare production deploy decision, billing/payment provider choice (`NEEDS-OWNER.md`), commercial pricing/legal review (`docs/backend/legal/`), pruning `worker/live`.

## Never without specific owner approval
Production deploy (`deploy-backend-production.yml`), real supplier cart writes/orders/payments, reading/changing secrets or PINs, editing `.github/workflows/*`, destructive DB deletes, unlocking unknown supplier operations, spending money.

## Update rule
Edit this file in the same reviewed batch/PR as the change (max 60 lines). Full history stays in `HANDOFF.md` and `docs/archive/current-history/`.
