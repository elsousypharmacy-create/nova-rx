---
name: nova
description: Use when working on NOVA Rx (نوفا) — Dr. Ahmed Elsousy's Arabic-first RTL pharmacy POS/ERP (repo elsousypharmacy-create/nova-rx, dashboard in repo pharmacy). Covers owner preferences, roles, rules, current state, test and guarded-deploy procedure, and what is pending.
---

# NOVA Rx — project memory (updated 2026-11-10 evening: purchases12-15 deployed; Aumet id lesson)

KEEP THIS FILE CURRENT: update it (and `HANDOFF.md`) in the same PR as every deploy, not later. This repo copy is the source of truth and is the detailed one; a condensed synced copy may exist on an agent's machine and can drift. Other agents (ChatGPT, Kimi, Gemini, Grok) do not read this skill: they read `AGENTS.md` and `HANDOFF.md`, so anything they must know goes there.

## Owner and style
- Owner: Dr. Ahmed Elsousy, pharmacist, NOT a programmer. Judges by hands-on trial and screenshots.
- Reply in plain Egyptian Arabic: short, outcome first, no jargon. Give ONE next step. Be honest about what was NOT tested.
- Main device: Xiaomi Pad 5 (11", 1280×800 landscape; per ERP plan), also computer. Dashboard on his Android phone. Phone and portrait for NOVA are secondary.
- Standing rules: after every deploy, test what was deployed and send screenshots. For design suggestions ("ايه رايك"): give an opinion; for taste changes show a screenshot and wait for "انشر"/"نفذ" before publishing; "نفذ" = build, test, publish, verify.
- Priorities: stable sale screen, stickers inside the sale flow, fast polished Arabic RTL UX (app palette, no emoji, no English leftovers in Arabic mode).

## Repos
- `elsousypharmacy-create/nova-rx`: app (`index.html`), tests, `worker/live/*.js` deploy artifacts, `.github/workflows/deploy-worker.yml`, `HANDOFF.md`, board = issue #36. Procurement epic = issue #53 (separate session, drafts #65/#66, never merge without the owner).
- `elsousypharmacy-create/pharmacy`: Apps Script server (WhatsApp bot), dashboard `nova-monitor.html` + `nova-status.json` (GitHub Pages, ~2 min after merge). Merging bot PRs there can auto-deploy: never merge without the owner. A local clone exists at `/home/user/pharmacy` (restart the branch from `origin/main`, then push).
- Develop on `claude/nifty-albattani-ka1ifs`; after every merge restart it from `origin/main` (`git checkout -B <local> origin/main`, push `<local>:claude/nifty-albattani-ka1ifs --force-with-lease`). No `gh` CLI: use GitHub MCP tools.

## Hard rules
- No secrets in chat. Deploy/merge only inside a flow the owner asked for; keep rollback ready ("ارجع").
- Never deploy `with-whatsapp.js` or `with-ux-batch1.js` (stale).
- Do not touch Kimi labels; Kimi runs only inside the procurement epic.

## Sale screen (current design)
- Landscape: invoice wide, customer column clamp(230px,21%,270px) on the left; portrait (>=700px) is one column with a sticky checkout footer. Sizes must NOT change after load.
- Layout overrides live in ONE block `NOVA_SALE_POLISH` in `<head>` (CSS, `html body …` selectors with `!important`), plus an early `lang/dir` script in head and an early body `lang-*` class script right after `<body>`. LESSON: a rule placed at the end of the 540KB body applies only after all inline scripts run, so the page visibly jumps. Never put layout CSS at the end of the body.
- Loading splash `#novaSplash` (NOVA Rx + bar) is the first element in `<body>` (style right after the charset meta); removed after window load + fonts ready (cap 1.5s) + 150ms, hard cap 4s, `pointer-events:none`.
- Checkout is ONE step: F9 / «إتمام الدفع» opens the payment window directly. `state.customerGateSkipped` defaults to true; the payment window's «إضافة رقم العميل (اختياري)» opens the old gate (lookup/new customer). Payment window texts are Arabic in AR mode (arOverrides + enExtra pairs).
- The WhatsApp nav tab is hidden (dead link); sticker launcher button uses the app palette.
- Demo data only: 12 hard-coded products (repo main; the live older lineage may differ) and a few demo customers; no persistence (see `docs/IMPLEMENTATION_STATUS.md`). Currency/tax shown are SAR/15% but the pharmacy is in Egypt: must become EGP + per-item tax rules (CAT-03).

## Sticker flow (current design)
- Panel `#novaLabelsPanel` opens ONLY when the pharmacist taps the floating button «استيكرات الأدوية» (owner decision 2026-11-08: no auto-open after payment). After a payment the sold invoice is still queued/loaded (event `nova:invoice-completed`), so tapping the button right after paying shows its medicines. SAFETY RULE: when the open cart is non-empty and differs from what the panel last loaded (signature `panel.dataset.cartSig`), opening the panel loads the cart and replaces any previous invoice, so a new patient never sees the previous patient's medicines (stickers26 had this bug for ~30 minutes; fixed in 27, covered by issue-4 L5c/L5d). Tap Adult / Child / Pregnant / Breastfeeding -> ONE batch request to `/api/ai/medication-labels` -> table (dose, frequency, duration, instructions, status). Tap a row to edit in a window. Printing = pharmacist approval ("راجعت وطباعة"); incomplete rows and unacknowledged red warnings block printing.
- Free-text box «حالة المريض» goes to the AI; a small "i" next to the label shows the tip on tap (no chips, no long caption). Child needs age + weight (or "weight unknown").
- Server code: `worker/gemini-label-service.js` (timeouts, model fallback, readable errors).

## Live system and deploy
- Worker `nova-rx-preview` embeds the app HTML as a JS string literal; live HTML is an older lineage than repo `index.html`. Apply the SAME small patch (python script with count asserts) to both `index.html` and the HTML extracted from the previous artifact: `tools/build-worker-artifact.mjs --extract ART OUT.html`, then `tools/build-worker-artifact.mjs BASE NEW_HTML OUT`. Check `--extract` of the new artifact equals NEW_HTML (`cmp`). Server block: `tools/patch-worker-gemini.mjs`.
- Since CLEAN-1 (#601, 2026-12-10) the live preview IS repo main (`clean01`); the «older lineage» note above is historical. Build new previews with `tools/build-preview-refresh.mjs` from the newest artifact.
- Size ratchet (`tests/perf/size-ratchet.mjs`): `assets/app-*` are comment-stripped, so comments cost nothing but every byte of eager code counts; total JS/CSS sits at the +5% cap (2026-12-11). Put new code in a lazy file (e.g. `app/602`) or remove dead eager code; never raise `budget.json` without the owner.
- Shell `grep` here may be wrapped (ugrep with ignore files) and miss `app/*.js`; use `/usr/bin/grep -a` for the long UTF-8 files.
- Supplier deploy of 2026-11-08 (HISTORICAL, no longer the live artifact): `worker/live/nova-rx-preview.with-suppliers1.js` sha256 `f208296786ac709e111d46bd4a0866c7c050b502d089156c451997c8e8ae2af9` = stickers27 + supplier lookup (UI packed into the page, `/api/suppliers/*` routes). Rollback: stickers27 `1018c42a6723012216b197e81329fb4c6465a4cfe26485193ec335d26b8db8ad` (live before). If the Worker secrets are not set, supplier routes answer 503 not-configured.
- LIVE (verified 2026-11-10 13:21Z by the deploy script reading the code back from Cloudflare): `purchases15` sha256 `08ceb32af224b076492b5d70f35960e828b7081b40d8ac97e9b83faadd6ce866`, modified 2026-11-10T13:21:42Z. Always re-read the latest HANDOFF/CURRENT and the next dry run's `live Worker unchanged since baseline (modified_on ...)` line: it is the proof of what is live.
- Guarded deploy: artifact on `main` (PR merged first) -> workflow `deploy-worker.yml` ref main, inputs artifact_ref, artifact_path, sha256, expected_modified_on (= previous live modified_on, seconds precision), dry_run, confirm `DEPLOY nova-rx-preview`. Always dry run first, then the real run.
- Verify: Cloudflare `workers_list` modified_on changed; `workers_get_worker_code` output (saved to a tool-results file; read AFTER the deploy finishes) contains the artifact; `tests/unit/worker-gemini-route.check.mjs ART`; browser tests on the extracted HTML.

## Testing
- Playwright `@playwright/test@1.58.2` via `npm i --no-save`; delete `node_modules`/`test-results` afterwards (never commit). Chromium `/opt/pw-browsers/chromium-1243/chrome-linux64/chrome` (`CHROME_PATH`). `node scripts/dev-server.mjs --port N`.
- Tests: `tests/sticker-list-edit.mjs` (main, ~95 checks), `ux-batch1/2/3.mjs` (live HTML: `UX_FILE=<html> UX_SKIP_EXTRA='#nlSimple'`), `issue-2-acceptance.mjs`, `issue-4-labels-panel.mjs`, `sale-sticker-modal.mjs` (20 PASS, then the known sandbox baseline failure at the long-text print click: font offline), unit checks in `tests/unit/`. Change a test only when the behavior change was agreed with the owner.
- i18n overlay: every new Arabic UI string needs an `enExtra` entry; English leftovers in AR mode need an `arOverrides` entry (+ matching `enExtra` for EN mode).
- Measure layout stability by polling element rects every 100ms after load (see HANDOFF "stable layout" checkpoint); sandbox has no internet, so web fonts / remote logo cannot be verified.
- Scratch scripts and screenshots go in the session scratchpad, not the repo. A Bash `rm -rf` with unusual quoting can be blocked: write a script file instead.

## Pending (verify before acting)
- Never tested with the REAL Gemini, a real printer, or the real tablet. AI doses are suggestions: pharmacist reviews before print.
- Owner must delete the Cloudflare API token and GitHub secret `CLOUDFLARE_API_TOKEN`.
- WhatsApp is LIVE straight to NOVA since 2026-12-06 (Meta switched; no bot). The owner asked for the WhatsApp icon on the sale screen (2026-12-02, CLEAN-1): do not hide it.
- `pharmacy/nova-status.json` is now the sanitized PUBLIC mirror of `nova-rx/reports/erp-roadmap.json` (ERP-1.0 schema, rendered by `nova-monitor.html`); update both after every roadmap batch and run `node tools/test-erp-roadmap.cjs` (it hard-codes the number of `for_review` items: bump it when a task enters review).
- Closed as superseded/duplicate (branches kept): nova-rx #18, #19, #21, #23, pharmacy #44. Still open: nova-rx #20 (WhatsApp draft), #25 (PharmaOverseas research doc), #65/#66 (procurement drafts); pharmacy #9, #10, #11, #28 (bot/Apps Script, owner decision, may auto-deploy).
- Not an ERP yet: no transactional database, NOVA catalog is demo, no inventory ledger/purchasing/accounting. Real catalog today = Google Sheet «STOCK LIVE» (snapshot every ~5 min from the legacy POS). The ERP-1.0 plan (below) is the path.
- SECURITY FINDING (needs owner decision): Apps Script actions `scanSearch` / `scanLookup` have no authentication, so anyone with the web-app URL can read prices and stock (documented in `docs/EMERGENCY_SALES.md`).
- Deferred: bilingual product names (data issue), per-line discount column, +/- order, phone layout, portrait polish.

## Procurement (supplier prices) — updated 2026-11-08
- Epic issue #53, PR #65 (waiting for the owner's explicit yes to merge into main). Kimi writes the code (one issue per run, dispatched from the epic branch), Claude reviews and tests, owner decides.
- Done and tested: contract + schema (#54), HAR sanitizer (#55), PharmaOverseas connector (#56), name parsing (#57), comparison (#59), PO drafts (#60). 7 procurement checks pass.
- PharmaOverseas has no official API. We use the pharmacy's own account (repo secrets `PO_USERNAME` / `PO_PASSWORD`, never in chat). Login = OAuth + PKCE, token 12 h. Search returns pharmacy price, public price, stock status only (no quantity).
- Owner decision: NOT a 2-hour bulk pull of 20k items. Instead: on the sale screen, when an item is missing, a button searches suppliers on demand (about 2 s). Mockup screenshots were approved in principle; NOT built yet. Scheduled workflow `price-collect-pharmaoverseas.yml` exists on the epic branch, so do not merge it as is: switch it to manual only.
- Aumet (marketplace with ~21 distributors, each with its own price): discovery DONE (docs/procurement/discovery/aumet.md). Login works with the pharmacy account (secrets `AUMET_USERNAME` / `AUMET_PASSWORD`), no CAPTCHA. API gives per-distributor `unit_price`, `best_price`, numeric `stock`, barcode, active ingredient. Open risk: login may log the pharmacy out of its other sessions. Connector is next (Kimi). DrugEye is a drug index, not a supplier.
- Sanitizer lesson: short numeric ids (entity/cart) leaked once into paths; fixed (4+ digits become {id}).
- Approved designs (screenshots): row unit = stock + suppliers in one box (44 px on tablet); centered popup with scroll and +/- per offer; Suppliers screen with add-supplier (email + password, encrypted). Aumet shows as a group of sellers.
- Server side (encrypted sessions, search API) is BUILT and tested with fakes, not deployed. Login to suppliers is done by a real-browser job (`supplier-sessions.yml`), never by faking a browser over HTTP. Pack the UI for the Worker with `node tools/inject-supplier-ui.mjs`. Aumet text-search parameter still unknown.
- Supplier lookup UI is BUILT in the repo (supplier-lookup.js/css, provider interface `window.NOVA_SUPPLIER_PROVIDER`) but has no real provider yet and is not deployed.
- Mockups must follow the app palette, no emoji, tablet landscape first. Say clearly what is real and what is a drawing.
- Cart add/remove: not explored, only with the owner's approval. No order is ever sent automatically.

## Supplier lookup go-live checklist (2026-11-08)
- Build: `node tools/build-supplier-artifact.mjs <base artifact> <out artifact>` (extract HTML, pack UI, add routes). Test: `node tests/unit/procurement-worker-artifact.check.mjs`.
- Worker secrets come from repo secrets `NOVA_API_PIN` (>= 12 chars) and `NOVA_INGEST_SECRET` (>= 16): run workflow "Set Worker supplier secrets" (confirm text `SET nova-rx-preview secrets`). The supplier logins + `NOVA_INGEST_SECRET` feed (the Worker URL is built into the workflow, no secret needed) "Supplier sessions" (real-browser login every 10 h).
- First PIN use: the app asks once and keeps it in that browser (`novaApiPin`).

## Supplier lookup status (2026-11-08 evening)
- WORKING live for PharmaOverseas (real prices in 1.5-2 s). Owner's repo secrets exist: NOVA_API_PIN, NOVA_INGEST_SECRET (plus supplier logins). Aumet: not working yet (no search parameter), and its 10-hourly login is the only risk to the pharmacy's other Aumet sessions (logout-others is forced false).
- Never reuse supplier passwords as PIN/secrets. Owner types secrets in GitHub himself; Claude cannot read them (a run that sees them empty means they are missing or in the wrong place).
- Check live: push to branch `run/supplier-live-check` (workflow prints counts only).

## Reply rules (owner said replies felt not smooth)
- Short, Egyptian Arabic, outcome first, ONE question at most, no jargon, no issue numbers unless asked.
- Show screenshots of real results; say what was tested and what was not.
- Update this skill after every meaningful step.

## Owner dashboard (repo `pharmacy`, GitHub Pages `index.html`) — work of 2026-11-08/09
- It is the owner's management app (sales today, team, customers, WhatsApp bot chats, stock aging/shortages/expiry/counts, money: closing/expenses/debts/«بروجكت إكس», admin). Data comes from the Apps Script server through the cache Worker `wispy-cloud`. It is PIN-locked: ONE shared admin PIN stored in the Script Property `ADMIN_PIN`; the browser keeps it in `localStorage.adminPin`. NEVER ask for, read or log the PIN; the owner types it himself.
- Loading splash `#sSplash` (logo + name + bar, uses the theme variables) from first paint. It stays until: first fresh data (`#sync` shows «آخر اتصال») AND no dashboard request in flight (own `fetch` calls are counted and passed through unchanged, `window.fetch` restored afterwards) AND no answer flagged `_stale` (the 5 s re-ask) AND no `.spin` placeholder, plus 0.6 s without new requests and 0.7 s without DOM changes. Sign-in/error screens (`.access-card`) hide it at once. Caps 8 s after first fresh data, 12 s overall. Shown once per page open. Also sets `body.light` before first paint.
- PIN loop bug (fixed): parallel requests that left before a PIN existed each got `lockError`, and the older responses deleted the PIN the user had just typed. `api()`/`post()` now delete the stored PIN only if THAT request sent it, otherwise they retry with the saved PIN; `normPin()` converts Arabic-Indic/Persian digits to ASCII (the server compares exact strings). If it still loops with a correct PIN, check Script Property `ADMIN_PIN` exists (ASCII digits).
- Installable as an Android app: `manifest-index.json` + `sw.js` (network-first) registered from `index.html`. Chrome → ⋮ → Install app. `apple-touch-icon.png` referenced by the page does not exist (iPhone only).
- Dashboard changes go live ~2 min after merge to main (pages build); the sandbox cannot reach github.io or the Apps Script/Worker hosts, so verify with Playwright against a local `python3 -m http.server` and a mocked network (see HANDOFF checkpoints), and say clearly that live data was not tested.
- Public repo: no secrets, PINs, tokens, customer names or sheet IDs in any file.

## Hardware advice given to the owner (2026-11-09, general knowledge, NOTHING tested)
- Selling screen: touch tablet 11–12.4" landscape (he already has Xiaomi Pad 5) + Bluetooth 2D barcode scanner (scanning is the main input).
- Printing today = browser print (`window.print()` for the receipt, hidden print frame for stickers). Cable-free idea proposed, NOT built: the tablet sends the print job to a cloud queue and a small agent on the always-on PC/mini-PC/Raspberry Pi next to the printers prints it (receipt 80 mm ESC/POS, stickers 30×50). Prefer Wi-Fi/LAN printers over Bluetooth; Web Bluetooth only works with BLE printers on Android.
- Waiting for the owner: receipt-printer model + paper width (80 vs 58 mm), sticker-printer model, whether the PC is Windows and always on. Verify any candidate's official spec before he buys.

## ERP-1.0 (approved 2026-11-09)
- Reference: `docs/ERP_MASTER_PLAN.md` (17 phases / 85 acceptance items), master issue #87, data `reports/erp-roadmap.json`, public mirror `pharmacy/nova-status.json`, `AGENTS.md` section "ERP master roadmap".
- Execution rules: ONE small task with a fixed ID at a time; implementation issue + PR + evidence; my status is `for_review` at most (`verified` needs reviewer ChatGPT + a real trial by Ahmed); after each batch update the private JSON, the public mirror and HANDOFF; CI success/deploy/issue closure alone is never acceptance.
- Status: FND-01 (reality map) = `for_review` (PR #90, `docs/erp/FND-01_REALITY_MAP.md`; code review only, no live system touched); FND-02 (storage ADR) = `in_progress`: DRAFT with options (D1 vs managed Postgres vs VPS), weighted criteria and a measurement plan, NO measurement and NO decision yet (`docs/erp/FND-02_STORAGE_ADR_DRAFT.md`); agreed section structure in `docs/erp/NAVIGATION.md` (SAFETY is inside sales/stickers, not a main section; menu collapsible; unfinished sections not shown as usable).
- Until G1 the legacy POS writes sales/stock; NOVA reads. Never two writers for one transaction. Owner questions pending: legacy POS name and export/DB access, where batches/expiry live, branches, tax classes, controlled-drug register.

## On start of a new chat
Read issue #36, HANDOFF.md (latest checkpoints at the bottom) and `reports/erp-roadmap.json`; never assume something is live from this file; then ask the owner the single next step.


## Purchasing implementation (2026-11-10, PR #93)
Owner approved ChatGPT implementation of /purchases: free-form coverage days, saved min/ideal stock, STOCK LIVE read-only via protected JSON POST, Aumet seller allowlist, grouped local purchasing drafts. Pharmacy/PharmaClick remains stock writer. Backend source feed is pharmacy PR #53 and requires installed Apps Script source plus owner authentication. Initial synthetic browser/unit/legacy smoke checks PASS; deployment and actual supplier cart writes are NOT yet verified. Do not call local draft "added to supplier cart". See latest HANDOFF checkpoint for runs and exact pending steps.


#### Aumet cart implementation checkpoint
`provider/aumet-cart.js` uses the observed v2 contract stored encrypted by session refresh; preview/apply are authenticated, signed, short-lived, quantity-preserving, read-back verified. No order/checkout call exists. Automatic renewal keeps template only for identical pharmacy_id. Do not claim a real cart write was tested from synthetic CI. The live-cart button is user-triggered after quantity preview. PharmaOverseas remains local draft.


#### Purchasing published 2026-11-10
PR93 merged0b2ae49; live /purchases artifact purchases1 SHA25670e84705051113826993fb3d78fd799cb86c635b46e731836c10a7c70e5da513. Cloudflare modified2026-11-09T21:42:44.926256Z,5bindings kept. Pharmacy PR53 merged01c37e7. Three final CI checks PASS; browser screenshot qa/reports/purchases-live-20261110.png. Stock source and actual cart account acceptance remain blocked on owner UI authentication/testing, not a completed BUY milestone. Never claim mock cart success is a real account write.


#### STOCK LIVE login UX fix (2026-11-10)
The protected novaPurchasingFeed action is installed live (empty-PIN probe gives lockError; source update newer:false). A successful stock read still requires the owner's dashboard ADMIN_PIN as well as NOVA supplier PIN. Frontend opens dashboard PIN settings automatically before first read and resumes on Save. Never treat initial not-loaded label as evidence that Google Sheets is down, and never claim owner-account success from an empty-PIN probe.

Fix published via PR94/51dca585: purchases2 hash321691ebe836022d1e6ce5535e69b9009f9ce7db11c3a82860321d174677621c, modified2026-11-09T22:10:52.261002Z. Browser verified automatic PIN field/focus. Two CI passes recorded in HANDOFF. Stock authenticated acceptance remains pending.


#### Purchasing comparison speed
Avoid unconditional sleep AFTER a supplier response: createOfferSearch in purchases-core counts response latency toward3100ms start spacing, dedups in-flight identical queries and caches complete results for120s in memory by query+suppliers. Original timestamps remain unchanged; partial failures are not cached; new cart preview always revalidates upstream. UI announces cached reuse and supports stopping comparison. Fake-clock timing is not proof of live-account timing.

Published speed update PR95/fab13cd, purchases3 hash271f47d6e6b96095226b5465dbf06c80112cdd6a07b17c3b7cefba6e9550ba4a, modified2026-11-09T22:22:15.23066Z. CI browser confirmed repeat distribution reuses4 original searches with no additional calls. End-to-end owner-account latency still not measured.


#### Approved purchasing visual design
Keep NOVA's full top navigation (7 routes), no large purchasing-only sidebar. Dark slate/blue sticker-style panels, compact controls and grouped cart. All system digits Western, including dates and percentages. Progress circle is attempted-completed/total, never elapsed-time animation; failed lines count as reviewed and remain flagged. Stop/Escape exits after active read settles, preserving results. Owner approved this design explicitly2026-11-10.

Published approved layout PR96/eee1d601, purchases4 hash4bdc3fc0568ab589aec198716d2f8629148dbf9765b9f337aa2a592fc7f52b1e, modified2026-11-09T22:33:01.908841Z. Two CI passes and live navigation/render verification recorded in HANDOFF. Owner-account acceptance remains pending.


#### Shared Aumet selection and compact workspace
Sale and purchases share novaPurchasePrefsV1 (per browser). Provider sends aumetSellerIds and selected supplier IDs; empty selection skips Aumet, never shows all sellers. Hub filters before comparison/ranking; sale rendering has a second filter. Compact toolbar and content-height cart, inline real progress/stop, eligible supplier dropdown; no blocking progress dialog. Never claim selections sync across devices.

## Procurement state after the 2026-11-10 merges (written at merge time; deployed later that day, see the next section)
- Merged to `main`: #112 `6cd5f5e` (per-seller Aumet search: reads up to 12 pages, filters before ranking, fails closed on page failure, cap or timeout, cancels the background scan at the timeout; the client search route turns a missing or malformed `aumetSellerIds` into `[]`, while `hub.search` keeps `undefined` = unscoped only for server-internal cart callers bound by a signed plan; the prefs write moved from `supplier-lookup.js` into `NOVA_SUPPLIER_PROVIDER.savePurchasePrefs`, which fixed `procurement-ui-model` that had been red on main since #102), #119 `5bcef72` (Aumet cart preview rejects a missing, empty or unselected warehouse with `cart-seller-not-selected` before any call), #120 `f400fd1` (per-row offer states searching / none / error / incomplete, an incomplete search is never shown as "no offer", a display-only selected-warehouses chip, the Arabic seller-scope message, and `tests/purchases-ux-browser.mjs` wired into `purchasing-checks.yml`).
- Merge is NOT deployment: `deploy-worker.yml` is `workflow_dispatch` only, so the live Worker did not change.
- NOT verified against any real account: search, pagination and the 45 s timeout over a real network, cart write and read-back, checkout, the physical tablet. Why Aumet is not visible to the owner is UNDETERMINED; do not report it fixed. Code-confirmed exclusion paths: empty per-browser warehouse selection or provider switched off, and warehouses failing to load when the supplier session is expired. The first thing to check is the owner's browser: sale supplier search, read the scope line, choose warehouses, save.
- Open owner decisions: a cart operation ending `unknown` (even a definite `not-added` read-back) locks that supplier's scope, which also blocks that supplier's orders, with no release path. It stays fail-closed; the design for an evidence-based, human-approved reconciliation is in `docs/procurement/SUPPLIER_OPERATION_RECONCILIATION_DESIGN.md` and needs a separately approved issue before any implementation.
- Owner delivery policy (GitHub comments of 2026-11-10 on PR #112): finish tasks end to end including merge after CI and regression pass; an independent pre-merge review is no longer mandatory; QA is a follow-up. Merge is separate from deploy. Real supplier cart writes, orders and checkout, secret changes and irreversible production actions still need the owner's specific approval. Comments posted from the owner's account by other agents are information to weigh, not the owner's own words.
- Before any deploy: the guarded deploy needs the Cloudflare repo secret (the owner planned to delete `CLOUDFLARE_API_TOKEN`; ask whether it still exists, never try to read it); a rebuilt artifact under `worker/live/` is shown to the owner first; this sandbox cannot reach the Worker host (403) and has no Cloudflare tool, so a live SHA check must be done by someone with that access. Owner-sensitive paths: `.github/workflows/` and `worker/live/`.

## Aumet warehouse ids and the release recipe (durable lessons, 2026-11-10)
- ID SUFFIX: the account's warehouse list (`all-distributors`) gives `38596`, but Aumet search rows and cart items carry `385960002` (listed id + `0002`). Anything that compares the two raw values never matches. Match against the REAL list with `resolveSellerId` (`worker/procurement/provider/seller-id.js`): a listed id stays, a 6+ digit id whose first digits (last 4 removed) are listed becomes that id, anything else is unchanged. It fixed the selection filter, the cart row comparison and the `order-extra-sellers` false positive. Fixture ids like `one`/`7` hid it for a day: test with real-shaped ids.
- DIAGNOSE WITH NUMBERS, not theories: the hub reports per supplier `rows`, `readable`, `drifted`, `selected`, `shown`, `noSeller` and a small id/name `sellerSample`. `rows>0, readable=rows, selected=0` meant "selection removes everything"; `shown=0` after `selected>0` means the comparison found no exact product (the match is strict: even PharmaOverseas shows 1 of 24 rows).
- RELEASE RECIPE (each step done today): build from the live artifact `node tools/build-purchasing-artifact.mjs worker/live/nova-rx-preview.purchasesN.js worker/live/nova-rx-preview.purchasesN+1.js` (rebuild must be byte-identical; it adds one blank line before `<style>`, harmless); `node tests/unit/module-worker.check.mjs <artifact>` (default path in the test is bumped each release, add a marker for the new code so it fails on the old artifact); PR; the "Purchasing page checks" path filter does NOT match `worker/live/**`, so dispatch "Purchasing page checks" and "Procurement unit checks" by hand on the branch (`run_workflow` with the branch ref); merge; run "Deploy NOVA Worker" with `artifact_ref` = the merge commit, the file sha256, `expected_modified_on` = the live modified_on seconds prefix, first `dry_run=true`, then `dry_run=false` with `confirm=DEPLOY nova-rx-preview`; the log line `live code sha256 ... (artifact ...)` is the live proof; then dispatch "Supplier live check" and "Supplier cart read check" (read only, run on GitHub with the secrets; this sandbox cannot reach the Worker host).
- A manual workflow can be dispatched on a branch ref to run that branch's version of a tool script (used for live diagnostics) without merging it.
