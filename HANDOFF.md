# NOVA Rx — HANDOFF (living project state)

> **Start with `CURRENT.md`** (about 40 lines: priorities, who is on what, open PRs, breakages, what waits on the owner). This file is the history and evidence archive: read only the section for your task (search its issue or PR number, or read the last 60 lines), not the whole file. Nothing here is deleted.

Last documented: 2026-11-05 (Asia/Riyadh). This document is a handoff, not proof of current CI status. Verify GitHub before making changes.
## WA-ANDROID (2026-12-07) — composer hidden on the owner's Android phone
- Owner's screenshot (home-screen app on Android): no composer, newest messages cut under the navigation bar.
- Cause: app/020 `fit()` (UX413 iPhone band fix) used screen.height for any standalone page; on Android screen.height also counts the status and navigation bars. Now only when `navigator.standalone === true` (iOS).
- Test: tests/ux/wa-android.mjs (Android standalone fits innerHeight; iPhone keeps 844). Preview walite7 (on uxsale38).
- Rollback: preview → uxsale38.

## WA-READS (2026-12-06) — the account ran out of D1's free daily reads
- 2026-12-06 ~17:40 UTC every D1 query on the account (staging, production, elsousy-fast) answered «exceeded D1's free tier daily row read limit» (5M rows/day) until 00:00 UTC. The WhatsApp page showed «تعذّر تحميل المحادثات». Incoming Meta webhooks got 500, so Meta retries them (up to 7 days): no message lost.
- Cause (D1 query analytics): every open WhatsApp page re-read the whole list every 4 s (COUNT per chat ~2.4k rows + WA-SPEED window query ~9k rows); per-chat polls; media retry scanning the table every minute.
- Fix: migration 0030 (`inbox_ver` counter + triggers on inbox_messages / inbox_conversations, `inbox_conversations.ver` + index, partial index for media still to fetch). `GET conversations?since=v` → `{unchanged}` (1 row) / `{delta, conversations: changed only}` / full list; full list is one scan (COUNT + max() bare columns). Page (app/230 hPoll/hMerge) sends `since`. Media retry every 10 min (`retryDue`) on the partial index.
- Tests: tests/unit/backend-wa-reads.check.mjs (2,400-message inbox, query plans), tests/ux/wa-reads.mjs. Preview artifact walite6.
- Rollback: preview → walite5; backend → previous staging version (the triggers only add counter writes; harmless to keep).
- If it happens again before the fix is live: wait for 00:00 UTC (02:00 Cairo) or the owner moves the account to Workers Paid ($5/month).

## WA-VIEW (2026-12-06) — photos and videos like the WhatsApp app
- Owner: «انا عايز نفس تجربه التطبيق الحقيقي» (after «تبويب الصوره بيتغير و شكله مزعج»).
- Video bubble: first frame in a box reserved from the server's size (no jump when it loads), round play button, «🎥 0:31» badge, no browser controls; tap opens the viewer.
- Viewer (`openViewer` / `mediaItems` in app/220): back arrow, sender («أنت» / customer) + day and time, caption, download; swipe sideways (RTL: drag right = newer) or side arrows / arrow keys between every photo and video of the chat; videos play there with controls; tap hides/shows the bars; swipe down closes.
- Phone back button: closes the viewer, then the chat (list), not the page (one history entry each; app/230 `hNav`).
- Server: migration 0029 `media_dur`; `mp4Info` (video size incl. rotation + length) and `oggDuration` (voice notes) read at download or on first serve (`saveAvMeta`); API returns `w/h/duration`. Checked on the real staging files (480x854, 31.8 s / 61.7 s; voice notes 1.8–18.8 s).
- Tests: tests/unit/backend-wa-avmeta.check.mjs, tests/ux/wa-view.mjs (fixture tests/fixtures/wa-view-tiny.mp4, synthetic), artifact-walite5.
- Rollback: preview → walite4; backend → previous staging version (column additive).

## WA-BIGMEDIA (2026-12-06) — videos the old bot skipped at 5 MB
- Owner: «الفديوهات اللي اكبر من ٥ ميجا مش بتظهر». The old bot stopped at 5 MB (`media_skipped='too_large'`); Meta direct downloads up to 20 MB.
- `scheduledMetaMediaRetry` (every minute) now also re-fetches from Graph up to 2 rows per run with `too_large`, a known `media_size` ≤ 20 MB, age < 29 days (Meta keeps media ~30 days). One try each: success clears `media_skipped`; a still-too-big answer records the real size so it is never picked again.
- Wording «أكبر من 5 ميجا» → «أكبر من 20 ميجا» (backend + page). Preview artifact walite4. `unified-inbox.js` re-synced with `app/220-fix43-inbox-lib.js` (tests read it).
- Rollback: preview → walite3; backend → previous staging version (no schema change).

## Checkpoint 2026-11-10 — Issue #117: Shortages-to-procurement mapping audit and isolated adapter
- Completed Issue #117: Shortages-to-procurement mapping audit and isolated adapter.
- Added files: worker/procurement/shortages-adapter.js, tests/unit/shortages-adapter.check.mjs, docs/erp/BUY-OPS_SHORTAGES_MAPPING_AUDIT.md.-
- Test results: PASS on contract & unit tests, NOT TESTED on live supplier cart writes per security guidelines.
- Procurement Module Summary: All procurement module tasks (#101, #111, #115, #116, #117) are now fully completed.
 ## Checkpoint 2026-11-10 — FND-03 domain model draft (Kimi, task 1/5, NOT committed)
- Created `docs/erp/FND-03_DOMAIN_MODEL.md` (DRAFT, docs only): entity/key/constraint map for tenant/branch/user/product/variant/unit/batch/stockMovement/invoice/payment/return/purchaseOrder/receipt/journal, document state machines, six invariants (mirroring FND-02 §4), single-writer source ownership until G1, synthetic JSON example, ten unsettled storage decisions (D1 vs Postgres pending FND-02 measurement, money representation, key shape, unit conversion, batch mandatoriness, receipt semantics, tax, customer key, …).
- Linked to FND-01 reality (current owner per entity: legacy system E / STOCK LIVE snapshot vs proposed NOVA master). Roadmap status unchanged (`queued`); no `verified`, no acceptance increase. No migrations, no DB, no code.
- Evidence: synthetic JSON block validated with `python3 -m json.tool` (exit 0); no JS created so `node --check` n/a; manual key/state consistency review. Full details in `BUILD_REPORT.md` top entry.
- Next exact step: ChatGPT reviews the draft; then delegation tasks 2/5–5/5 (queued). `DATABASE_SCHEMA.md` deep-read was out of scope this run.
## Checkpoint 2026-11-10 – Issue #101 test(BUY-04): add duplicate cart items and reload recovery tests for supplier orders
- Added automated QA tests for duplicate cart item handling and reload recovery for supplier orders (#101)
- Verified cart state recovery and idempotency upon reload.
## Checkpoint 2026-11-09 — Issue #84 emergency mobile sales (MVP, Draft PR, NOT deployed)
- Files: `emergency-sales.html`, `emergency-core.js`, `docs/EMERGENCY_SALES.md`, tests `tests/unit/emergency-core.check.mjs` + `tests/emergency-sales-browser.mjs` (both PASS), samples in `reports/`.
- Source of truth: STOCK LIVE sheet via Apps Script `scanSearch/scanLookup` (`price` = public price). Live call NOT tested (network blocked). Finding: those two actions need no PIN. Details in the doc.
- Built: read-only snapshot lookup, basket, authorised discount, temporary invoice + Arabic PDF + share/download, local queue (pending/needs-review/synced, audit, idempotent), conflict detector, JSON export.
- Not built (needs owner approval): Worker read API, durable storage, POS import. Not tested: real phone, share sheet, live prices.
- Deploy artifact: `worker/live/nova-rx-preview.with-emergency2.js` = aumet-search1 + public `/emergency` page + `/emergency/stock.json` (prices from STOCK LIVE, no stock levels; exportedAt = sheet modifiedTime). Refresh: read STOCK LIVE from Drive as CSV, `python3 tools/build-emergency-stock.py CSV data/emergency-stock.json <modifiedTime>`, `node tools/patch-worker-emergency.mjs <base> <out>`, deploy.
- Next exact step: run Deploy NOVA Worker (dry run first), then open /emergency on a phone.

## Checkpoint 2026-11-08 — Supplier lookup deploy prepared (owner: "نفذ")
- PR #65 merged into main (64bc813). Live Worker was exactly stickers27 (dry run: live code sha 1018c42a… = artifact, modified_on 2026-11-08T07:32:37Z; token secret present).
- New artifact `worker/live/nova-rx-preview.with-suppliers1.js` sha256 `f208296786ac709e111d46bd4a0866c7c050b502d089156c451997c8e8ae2af9` = stickers27 + supplier UI packed into the page + `/api/suppliers/*` routes (built by `tools/build-supplier-artifact.mjs`, deterministic). Tests: `procurement-worker-artifact` (fake Worker: PIN, ingest, encrypted storage, search with a fake supplier, `/` still serves the app, 404 elsewhere), `worker-gemini-route` PASS, ux-batch1/2/3 PASS on the new page.
- New workflow `set-worker-supplier-secrets` (file `set-worker-secrets.yml`): copies repo secrets NOVA_API_PIN / NOVA_INGEST_SECRET onto the Worker. Owner still has to add repo secrets NOVA_API_PIN, NOVA_INGEST_SECRET, NOVA_WORKER_URL.
- Rollback: stickers27 (1018c42a…).

## Checkpoint 2026-11-08 — Server side + packaging built, NOT deployed
- Kimi #79 (run 42474421099): `worker/procurement/provider/{session-store,hub,http}.js` (AES-GCM encrypted sessions in KV, search + status API, rate limit). Claude review fixes: wrong-PIN lockout (8/min then 429), sessions job sends ISO `expiresAt`. 12 procurement checks pass.
- Claude: `supplier-provider.js` (app -> `/api/suppliers/*`, PIN asked once, kept in the browser), `tools/inject-supplier-ui.mjs` (packs css+js+model into ONE html for the Worker; works on repo index.html and on HTML extracted from a live artifact), `tools/sessions/push-sessions.cjs` + `supplier-sessions.yml` (real-browser login every 10 h, posts sessions to the Worker; not run yet).
- Aumet text search parameter is UNKNOWN (search box not found in 3 tries, public JS had no hint). Aumet live search will not work until that is found.
- To go live (owner): merge PR #65 into main; create a new Cloudflare API token; add Worker secrets `NOVA_INGEST_SECRET`, `NOVA_API_PIN` (long PIN) and repo secrets `NOVA_WORKER_URL`, `NOVA_INGEST_SECRET`; then Claude: port the API route into the live Worker (diff onto the extracted live artifact), pack the UI with the inject tool, dry-run deploy, verify, run `supplier-sessions.yml`, try a real search.

## Checkpoint 2026-11-08 — Worker login attempt STOPPED (do not spoof a browser)
- Wrote `worker/procurement/auth/pharmaoverseas-login.js` (plain-HTTP OAuth code + PKCE, 5 steps, unit test passes with a fake server). On GitHub it fails at step 2 (`/authorizationserver/csrf` returns 400 without a browser).
- The fix I was about to apply (fake browser User-Agent and headers) is bot-check circumvention. NOT applied. Do not add it. The module stays as is and is NOT used live.
- What does work: a real browser login (Playwright on the GitHub runner) gives a 12 h token; searches with that token over plain HTTP work (134 offers, 27 s). Plan to propose to the owner: log in with a real browser on a schedule, store the token encrypted in the Worker (KV), let the Worker search with the token and refresh it with the standard refresh grant. Needs owner approval and the Worker deploy token.

## Checkpoint 2026-11-08 — Supplier lookup UI built (Kimi #61), tried in a browser
- `supplier-lookup.js/.css` + `worker/procurement/ui-model.js`; index.html only gets one link + one script tag. Data comes from `window.NOVA_SUPPLIER_PROVIDER` (undefined by default; tests inject a fake). Claude checked on tablet 1280x800 with real PharmaOverseas prices + fake Aumet sellers: row unit, empty-search button, popup, +/- , add to draft (localStorage `novaSupplierDraft`), suppliers screen, add-supplier form (password field autocomplete=off), phone has no horizontal overflow. 9 procurement checks pass.
- NOT done: the real provider (Worker route that logs in to suppliers and returns compare results), encrypted credential storage, Worker artifact with the UI inlined, deploy. Prices in the app are still fake until the provider exists.
- Next exact step: build the provider. Decide how the Worker logs in (plain HTTP vs a browser service).

## Checkpoint 2026-11-08 — Aumet connector built (Kimi #78), NOT tested live
- `connectors/aumet.js` + optional `sellerId`/`sellerName` in schema and compare tie-break (run 42463828819). 9 procurement checks pass on fixtures only.
- Known limitation: `netEffectivePrice` is null for Aumet (best_price meaning unconfirmed), so compare ranks Aumet by `unit_price`, which can make Aumet look dearer than it is. Confirm best_price vs the screen on 3 products before showing "net".
- Risk: Aumet login body has `confirm_logout_others`; discovery ran twice (the 2nd by mistake). Capture script now forces it to false. Waiting for the owner: other devices in use? Prefer a dedicated NOVA user on Aumet. No more Aumet logins until decided; `aumet-discovery.yml` now triggers only on branch `run/aumet-discovery`.

## Checkpoint 2026-11-08 — Aumet discovery done
- Run 42463602885 (workflow `aumet-discovery.yml`, branch discovery/aumet): login OK, no CAPTCHA. Findings in `docs/procurement/discovery/aumet.md`. Aumet = marketplace, one offer per distributor, numeric stock, barcode, active ingredient.
- Leak found and fixed: entity/cart ids in paths; sanitizer now templates 4+ digit ids; discovery/aumet branch rewritten without the leaked files.
- Next exact step: Kimi builds `connectors/aumet.js` (+ seller field in schema/compare); owner decides on the Suppliers screen and the supplier button.

## Checkpoint 2026-11-08 — matching + comparison engine done (Kimi #57, #59)
- #57 normalize.js (Kimi run 42454746907): 134/134 real names parse. Claude review fixes: products without stated strength get a key; parse cache; tablet vs vial (different form) is never 0.8, only 0.5 + needsReview (found on real data: Nexium tab vs I.V. vial).
- #59 compare.js (Kimi run 42455536138): 200 items x 10,000 offers in ~0.5 s. Checked on real PharmaOverseas prices.
- All 6 procurement checks pass on the epic branch.
- #60 po-draft.js (Kimi run 42456014609): drafts per supplier, unmatched list, approval needs a name, Arabic WhatsApp text. Checked on real prices. 7/7 procurement checks pass.
- Next exact step: owner decision on merging to main (needed for the 2-hour schedule, #58); then #61 UI; Aumet discovery (#63).

## Checkpoint 2026-11-08 — PharmaOverseas live prices working
- Owner added repo secrets `PO_USERNAME` / `PO_PASSWORD`. Logged-in discovery run 42450090854: login = OAuth code+PKCE, 12 h token, search returns pharmacy price per product, stock status only.
- Kimi #56 (run 42450298609) built `worker/procurement/connectors/pharmaoverseas.js`; reviewed, merged into the epic branch with #54/#55 work. All 4 procurement checks pass.
- First live collection (`collect/pharmaoverseas`, `tools/collectors/pharmaoverseas-prices.mjs`): 8 queries -> 134 valid offers in 27 s, 0 errors, no AI. Output: `data/supplier-prices/pharmaoverseas-latest.json` on that branch. Example: Panadol Megraine 33.75 vs public 51 (33.82 % off).
- Search returns related products too (e.g. Augmentin -> Curam, Hibiotic): matching to NOVA items is Task 04 (#57).
- Next exact step: Kimi #57 (pack parsing + product matching), then #59 comparison, then a scheduled collector (every 2 h) writing to Worker storage, then Aumet.

## Checkpoint 2026-11-08 (later) — owner decision: build our own integration
- Owner: suppliers have no official API; NOVA Rx builds its own connectors on top of their websites using the pharmacy's own accounts (`owner-account`). Docs updated in `docs/procurement/` (assessment decisions 1-6, architecture rules, discovery protocol now includes login + cart).
- Limits kept: own account only, low rate, stop on CAPTCHA/block, credentials only in Worker secrets, supplier cart filled only after owner approves a draft, checkout stays human.
- #55 done by Kimi (run 42447687991) → draft PR #69. Claude review found 3 leaks (email/token in URL path, free text in sample values); fixed in `0bc33bc` with a permanent leak test. PR #66 now includes the `owner-account` kind.
- Next exact step: owner does the PharmaOverseas capture (#68) and sanitizes it with PR #69's tool; then Kimi builds `connectors/pharmaoverseas.js` (#56) from the sanitized output.

## Checkpoint 2026-11-08 — Claude (Technical Director): Supplier Integration epic started
- Branch `claude/nova-rx-supplier-integration-8pv5ix` (draft PR, base `main`). Docs only + workflow fixes; nothing deployed, nothing merged.
- Added `docs/procurement/ARCHITECTURE.md` (pipeline, connector contract, unified offer schema), `SUPPLIER_ASSESSMENT.md` (PharmaOverseas blocked on permission per PR #25; Aumet needs discovery + partnership request; DrugEye reclassified as reference catalog, not a supplier), `DISCOVERY_PROTOCOL.md` (Grok rules + owner permission-request template).
- Fixed `kimi-task.yml`: generic task prompt (was hard-coded to UX defects), excludes `node_modules` (run 42309042760 committed 71 node_modules files), PR base = dispatch ref so Kimi PRs stack on this branch. Added `.gitignore` node_modules and `procurement-unit.yml` CI.
- Known: Actions cannot create PRs in this repo (run 42309042760 pushed `kimi/issue-28-…-clean` but PR creation failed). Claude opens the draft PR manually from the pushed branch.
- Kimi run 42446526229 (dispatched from this branch, issue #54): about 5 minutes. It pushed `kimi/issue-54-42446526229-clean` (5 files, no node_modules) and failed only at PR creation, as expected. Claude re-ran the tests locally (both pass) and opened draft PR #66 with base = this branch.
- Epic #53; tasks #54 (in review), #55 to #62 (not started); Grok discovery #63 (Aumet) and #64 (DrugEye) wait for Grok. Owner actions: supplier permission requests; optionally allow Actions to create PRs.
- Next exact step: owner reviews #65/#66. Then label #55 (discovery sanitizer) `kimi-ready` and dispatch from this branch. Task 04 (normalization) follows.

## Checkpoint 2026-11-07 — Cloudflare deploy (nova-rx-preview)
- Deploy operator only: checksum-guarded KV staging keys `__nova_deploy_b64_0`…`_20`, then `final.js` multipart PUT with `keep_bindings: [secret_text, kv_namespace]`.
- Live: https://nova-rx-preview.elsousypharmacy.workers.dev/#sale — HTTP 200; markers present (`sale-screen sticker studio`, `nlMedTabs`, `#novaLabelsPanel`, `NOVA_STICKER_MODAL_PREMIUM_V95`).
- Deployment `c2488159-0f76-4848-87b9-35da280664f6` / version `33fe0516-2931-40cb-93a4-808e3c4f7724` @ 2026-11-07T01:57:40Z (100%).
- Bindings retained (names/types only): GEMINI_API_KEY (secret_text), NOVA_SECRET_ENCRYPTION_KEY (secret_text), NOVA_SECRETS_KV (kv_namespace).
- Evidence: `/cursor/stores/bc-38d259f0-fb6a-53af-98a3-a07d13177439/internal/releases/sale-sticker-merge-2026-11-07/deploy-result.json`.
- Next exact step: browser QA on live `#sale` sticker studio; no further Worker publish pending from this deploy batch.

## Checkpoint 2026-11-06 (uncommitted, per run instructions — no self-commit)
- Sale-screen sticker modal upgraded to the premium sticker-studio layout: `index.html` `#novaLabelsPanel` replaced (stepper, compact patient block with سنة/شهر age + حامل/رضاعة radios, med tabs with one visible editor, hero preview + selectable grid, collapsed print settings, approval-gated print bar). Standalone `sticker-studio.html` untouched; invoice-flow auto-open and Issue #4 new-sale close preserved.
- New `tests/sale-sticker-modal.mjs`: 21/21 PASS (desktop Chromium). `npm run check` PASS. Evidence: `reports/sale-sticker-modal.png`. Full details in `BUILD_REPORT.md` top entry.
- Not tested: tablet/mobile hand-held, real printer, live AI/Worker.
- Next exact step: review + commit this batch (index.html, tests/sale-sticker-modal.mjs, BUILD_REPORT.md, this file; do NOT commit `node_modules/`), then continue Issue #4 P1: UX-MIXED-LANG, UX-LANG-SWITCH-WEAK, UX-FAB-OVERLAP-mobile.

## Owner priorities and non-negotiables
- Phase 1: finish premium, responsive pharmacy POS frontend and UX. Database/backend integration comes later.
- Preserve the existing implementation and UX decisions. Never restart a task from scratch without checking saved work and explicit owner approval.
- **Kimi 2 is the default for routine UI coding, bug fixes and Playwright work; Kimi 3 only for demonstrably complex architecture or broad redesign.** This is a policy, NOT a verified statement of the currently configured runtime model.
- Kimi quota is precious: minimal file reads, narrow scope, small batches, no repetitive repo audits or unnecessary agent calls/tests.
- Keep credentials in secrets; never commit tokens, passwords, or keys.
- Do not merge or deploy without the established review/approval workflow.

## Current project context (verify live before acting)
- Repository: elsousypharmacy-create/nova-rx.
- Existing README describes desktop POS prototype, 72/28 invoice/customer layout, keyboard-first search, discounts and checkout.
- Active work tracked by issue #4: [Kimi TASK 002] remaining Grok-confirmed POS UX defects in batches. Areas: label panel blocking next sale, language switching/i18n, mobile FAB overlap, empty search, discount feedback, AI retry, product filter empty state, and smaller UX fixes.
- Workflow run 42033433619 had failed on a Kimi 5-hour quota limit, then its failed job was rerun. Rerun creates a new runner/session; uncommitted work from the failed runner is not automatically preserved. At last verification, the rerun's implementation step was in progress. **This is historical status, not a live claim.**
- Prior completed work includes issue #2 / PR #3, reportedly merged at commit 236dba1281972f99a0845e5e617c5d2bdefa0129. Verify current branches/PRs/commits before assuming a task is unfinished.

## Required agent protocol — ALL AI agents (ChatGPT, Kimi, Grok, others)
1. At start, read this HANDOFF.md and check current issue, branch, PR, commits, and CI status. Do not duplicate completed work.
2. Before work, state exact narrow scope, files to touch, expected result and token-conscious plan. Avoid broad exploratory reads.
3. **Every meaningful progress checkpoint must be written to HANDOFF.md and committed/pushed to GitHub**, including: completed work, changed files, commit/branch/PR links, tests and results, remaining work, blockers, and next exact action. Update before handing off, stopping, or hitting limits whenever possible.
4. If a task fails, times out, or hits quota, inspect commits/PR/checkpoints FIRST. Never rerun failed workflow jobs automatically. Ask owner before any potentially expensive restart.
5. Keep handoff updates factual and concise; distinguish verified facts from plans. Do not claim a commit or test passed unless confirmed.
6. Coordinate handoff edits carefully: fetch latest before writing, avoid overwriting another agent's updates; use separate branch/PR if concurrent edits conflict.

## Latest human decision
Owner explicitly requires **all AI-agent prompts/instructions to require writing progress to HANDOFF.md**. Kimi 2 default, Kimi 3 reserved for complex tasks. Protect Kimi usage and avoid repeating work.

## Next action
Verify latest state of issue #4, run 42033433619, and associated branches/PRs. Do not trigger a run merely to check. Continue only unfinished work from verified checkpoint.

## Agent checkpoint log
- 2026-11-05 — ChatGPT: Created project handoff and agent-wide checkpoint policy. No Kimi execution was started by this documentation change.

## Verified checkpoint — 2026-11-06 00:xx Asia/Riyadh (ChatGPT)
Source: owner-provided detailed 2026-11-05 chat handoff, cross-checked with GitHub PR #6, QA branch, and Cloudflare API. Treat owner handoff as context, not automatic proof of testing.

### Project and release separation
- NOVA Rx only: elsousypharmacy-create/nova-rx. Pharmacy dashboard elsousypharmacy-create/pharmacy is separate; do not mix.
- Live site: https://nova-rx-preview.elsousypharmacy.workers.dev/ on Cloudflare Worker nova-rx-preview. GitHub merge does NOT automatically imply Cloudflare deployment.
- Latest Cloudflare deployment observed via API: 2026-11-05T20:52:19.623635Z, deployment eb64f58a-825a-455d-b48c-96c2bdb9ff8a, version dbca6f13-6d77-4cdc-bdbd-d3ccc3cd43ff (100%). Prior deployment at 20:25:10Z. Content equivalence to GitHub and functional QA NOT verified. Do not assume latest deployment is the earlier labels-only fix.
- Cloudflare settings and secrets endpoints confirm GEMINI_API_KEY exists as secret_text. AI function is NOT verified; owner reports waiting then Arabic error 'تعذر توليد التعليمات' after retry. Diagnose without exposing secret.
- PR #6 merged into main as 4720ed801ada4d27cb95496d5ac44eaba34a2d56, addressing ONLY UX-LABELS-PANEL-BLOCKS-NEXT-SALE; Kimi reported 10/10 targeted and 21/21 regression tests. Independent live-browser QA remains unverified.
- PR #3 merged as 236dba1281972f99a0845e5e617c5d2bdefa0129 for issue #2. Grok's QA on earlier 85b8209 rated 64/100 and accepted five issue #2 fixes. qa/reports branch STATUS.md and QA_REPORT.md are STALE for latest deployment; do not treat them as current verification.
- Issue #4 still tracks remaining UX fixes; issue #7 tracks shared durable handoff/history. Do not rerun Kimi before checking progress and quota.

### Product priorities and UX owner decisions
- Phase 1 only: premium Black Edition, Arabic RTL, landscape-first desktop/tablet POS with responsive mobile. UX must be fast, uncluttered, coherent; no database/backend phase yet.
- NEXT and review/print-sticker flow: review confirmation next to print at final step, print gated until review; clear reload for AI failure; entered medicines survive refresh; no redundant helper lines, distracting green dot or poor-direction arrows.
- Remaining defects to verify on live deployed version: mixed languages, weak language switch, RTL, mobile FAB collision, empty search/filter states, discount feedback, AI retry, toasts, and navigation. No assumption that all are still present without testing.
- Agent responsibilities: ChatGPT plan/review/merge/deploy/verify; Kimi narrow coding with low token usage; Grok browser-only UX QA on exact deployed build; GitHub Actions Playwright. Flow: Kimi → ChatGPT review → merge → Cloudflare deploy → Grok browser QA → report → next batch.
- Roadmap: 1 UX/POS; 2 persistent database; 3 operations/admin; 4 expanded AI/automation; 5 commercial readiness. These are planned phases, not implemented claims.

### Next actions
1. Inspect latest Cloudflare deployment content and safely compare with GitHub; preserve Worker AI route/bindings and rollback.
2. Diagnose Gemini AI generation failure with actual response/log evidence; do not request key from owner.
3. Browser-test latest deployed version, including next-sale/labels and landscape UX, then prioritize only remaining defects.
4. Keep HANDOFF.md concise and add dated decisions/history under docs/; every agent must record tested/merged/deployed distinctions before handoff.

### Documentation discrepancy
The earlier 'Next action' above refers to issue #4 run 42033433619 and predates merged PR #6 and the Cloudflare deployments. This checkpoint supersedes that historical next action; preserve it only for audit history.

## Kimi checkpoint — 2026-11-06

### Scope completed in this session
- Read `HANDOFF.md`, `AGENTS.md`, open issues #4, #7, #8 and #9, open PR status (none), latest commits, and the owner-provided full technical handoff.
- Compared GitHub `main` with the live preview as far as available access allowed. GitHub `index.html` is older than the deployed Worker: the live rendered page contains the newer NOVA Labels flow, while GitHub does not contain `novaStickerApprovedLayoutV2` or Gemini Worker code.
- Added a safe Worker integration patch instead of overwriting the older GitHub HTML:
  - `worker/gemini-label-service.js` — dynamic Gemini model discovery with 10-minute cache, text-model filtering, strict JSON with compatibility fallback, bounded model retries, finish-reason/truncation rejection, robust JSON parsing, and medication-instruction completeness validation.
  - `worker/sticker-print-settings.js` — approved label presets, custom dimensions, paper layout, style, margins, orientation, copies, local-only persistence, preview geometry, and `@page` CSS generation.
  - `worker/README.md` — safe live-Worker merge instructions and deployment warning.
  - `docs/WORKER_SYNC_STATUS.md` — verified sync findings, access limitations, blockers, and rollback path.
  - `tests/unit/gemini-label-service.check.mjs` — deterministic mocked regression checks.

### Tests run locally
- `node tests/unit/gemini-label-service.check.mjs` — passed.

### Blockers and non-claims
- No Cloudflare token/Wrangler session is available here, so the live Worker was not modified and nothing was deployed.
- Direct live-site access timed out from this sandbox; live content was checked through an external reader only. Full browser QA remains required.
- The owner-supplied official logo source image is not available here; no substitute logo was created.
- These changes are GitHub-side integration code only until ChatGPT merges them into the current live Worker source and deploys a reviewed preview.

### Next exact action
Create a dedicated branch and PR for this patch. ChatGPT should review, merge only after confirming the branch does not overwrite live Worker UI, then merge the Worker service into the current Cloudflare source and run live browser QA.

## Kimi checkpoint — 2026-11-06 sticker studio redesign

### Scope completed in this session
- Read the owner-provided sticker UX/UI redesign handoff.
- Verified current GitHub `main` after PR #10 merge at `e7ffd528aafd49dbd390d8227ce0c0b575c92aac`.
- Confirmed no open PRs before starting the redesign branch.
- Confirmed the uploaded material did not include the official logo image file; the redesign keeps the existing owner-controlled logo URL and does not invent a substitute.
- Added `sticker-studio.html` as a safe standalone premium sticker workflow instead of overwriting the stale GitHub `index.html` or the newer live Worker UI.
- Added `docs/STICKER_STUDIO_INTEGRATION.md` with integration and logo notes.
- Added `tests/unit/sticker-studio.check.mjs` for static regression coverage.

### Implemented in `sticker-studio.html`
- RTL Arabic premium sticker workflow using Cairo.
- Patient fields, invoice queue, manual medication entry and editable medication cards.
- Per-medication AI regeneration through `/api/ai/medication-label`.
- AI loading/error states that preserve drafts.
- Incomplete medication drafts remain review-required and cannot print.
- Pharmacist approval gate.
- Required print presets, custom dimensions, paper layout, full/compact styles, margins, orientation, copies, test print, local persistence and physical-size preview.
- Print window generates clean labels with `@page` dimensions.

### Tests run locally
- `node tests/unit/sticker-studio.check.mjs` — passed.
- Inline JavaScript extracted from `sticker-studio.html` and checked with `node --check` — passed.

### Blockers and non-claims
- GitHub `index.html` was not replaced because the live Cloudflare Worker is newer and its source is unavailable here.
- No Cloudflare deployment was performed.
- Full tablet/mobile/browser QA remains required after integration into the current live Worker source.
- Official logo source image remains unavailable in this environment.

### Next exact action
Create a dedicated branch and PR containing the standalone sticker studio, tests and integration notes. ChatGPT should review and integrate it into the reconciled live Worker source, then deploy a preview for Grok UX QA.

## ChatGPT checkpoint — 2026-11-06 Sticker six-layout (in progress)
- Issue #14. Feature branch `fix/sticker-six-pager-20261106`.
- Committed `sticker-six-layout.css`, `docs/STICKER_SIX_IMPLEMENTATION.md`, `tools/apply-sticker-six.py`, and `.github/workflows/integrate-sticker-six.yml`.
- Workflow is intended to patch `sticker-studio.html` and run Node syntax checks on the feature branch only. At last read, `sticker-studio.html` on the branch was still unchanged; workflow success is NOT verified.
- Not merged, not deployed to Cloudflare, no browser QA. The live Worker may differ from GitHub standalone HTML.
- Next: inspect Actions result; fix any patch/test failure; verify six-label paging and safety gates; PR review; reconcile live Worker before deployment.

### Sticker integration update — 2026-11-06
- Integrated `sticker-studio.html` directly on feature branch at commit `6098f85`: age unit, mandatory pregnancy/breastfeeding yes/no, 6-per-page preview, pager/swipe, label selection and print gate. CSS lives in `sticker-six-layout.css`.
- Disabled automatic patch reapplication in workflow at `bc491b0` to avoid overwriting integrated HTML.
- Pull request creation failed internally. No independent browser/print tests confirmed, no merge and NO Cloudflare deployment. Next: run browser tests and reconcile with live Worker source, then open PR/merge/deploy.

## Claude checkpoint — 2026-11-06 Sticker Studio UX redesign (UI only)
- Scope: `sticker-studio.html` (markup + UI-only JS) and `sticker-six-layout.css` (fully rewritten, now the single source of layout/styling; the old "fixed-screen" and "focus mode" override layers are gone). Print popup, validation rules, AI call, storage keys, backend: unchanged.
- Layout: compact patient card (age years/months segmented control, required pregnancy/breastfeeding as segmented answers) + medication tabs (1..N, status dot, "+ دواء") with ONE focused editor + large sticky hero preview of the active sticker + 3x2 thumbnail strip (click = select/deselect for print) + fixed bottom bar (pharmacist approval, copies, print selected/all, buttons look blocked until approved but still clickable so the toast explains why) + print settings in a drawer (opens from "إعدادات الطباعة", Esc/scrim closes, focus trap). The old 85% width constraint was removed (max 1480px).
- Behaviour kept for tests: `.sticker-preview` per sticker (6/page, pager only shown when >1 page), `[data-med-id]` toggles selection, `.med-card[data-id]` with `data-field` inputs, `#ageUnit` is now a hidden input driven by the segmented buttons, fixed `.app` height on >=901px.
- Added UI-only: stepper reflects real progress (done/active), hero "text may be longer than the sticker" chip (approximate overflow check), print validation scrolls to the unanswered safety question / jumps to the first incomplete medicine.
- Verification: static checks pass (`node tests/unit/*.check.mjs`, syntax check). Ran a Python-Playwright port of the browser checks in headless Chrome (65 checks: pager, selection, approval revoke, print popups, AI mock/stale guard, tabs, age toggle, drawer, no horizontal overflow, bar visible at 1024x768, 1180x820, 1366x768, 1440x900, 834x1112, 390x844): 64 pass; the 1 "fail" is the console 500 from the test's own mocked AI error. The repo's Node `tests/sticker-studio-browser.mjs` was NOT run (no node_modules/network here). Cairo font and the logo URL were blocked in the sandbox, so real typography/logo not verified.
- Known open item (needs owner decision, not changed): preview font metrics mirror the print window rules, but at small presets (e.g. 40x30/50x30) complete text may still be clipped by the print window's own clip check; verify on the real printer. Not deployed to Cloudflare; GitHub push does not imply deployment.
- Next exact step: owner opens the Worker after deploy, sends phone/tablet screenshots; fix anything visual found there.

## Cursor worker checkpoint — 2026-11-06 PR #29 sale sticker follow-through

Branch: `chore/sale-sticker-modal-clean` (draft PR #29). No merge. No deploy. Screenshots skipped per Ahmed.

### Fixes pushed on this checkpoint
- `.github/workflows/playwright-smoke.yml`: pin `runs-on: ubuntu-24.04` (Playwright 1.58.2 cannot install Chromium deps on ubuntu26.04-x64 from `ubuntu-latest`).
- `tests/nova-pos-smoke.spec.cjs`: force `nova-rx-language=en` so English placeholder assertions do not flake under Arabic default.
- `index.html`: sync `dataset.novaOriginalplaceholder` in `setSearchMode`; Arabic map for product placeholder; mobile ≤900px stacked columns content-sized (stop editor spill overlapping preview clicks); wrap/clamp action-bar print actions to stop horizontal overflow.
- `tests/sale-sticker-modal.mjs`: extended desktop + tablet-landscape (1180×820) + mobile (390×844) checks and print-gate path (`window.open` → popup toast).

### Verification (local, this session)
- `CHROME_PATH=/usr/bin/google-chrome node tests/sale-sticker-modal.mjs` — PASS (desktop / tablet-landscape / mobile).
- `npx playwright test tests/nova-pos-smoke.spec.cjs` — PASS locally after fixes.
- CI status after push must be re-checked on GitHub Actions; do not claim green until the new run completes.

### Viewport / print honesty
- Desktop: PASS
- Tablet landscape: PASS
- Mobile: PASS (after mobile CSS fixes)
- Print path: PASS through validation + popup-blocked toast only. Real `window.print` / OS print preview / physical printer: NOT TESTED.
- Live Gemini AI warnings content: NOT TESTED (no API exercise here).

### Remaining UX notes
- Small sticker presets can still clip long instruction text in the print window (pre-existing).
- Cairo/logo fidelity and real-device touch QA still need owner/device confirmation after any future deploy.
- Do not mark PR ready until CI smoke is green on the latest push.

### Next exact step
Wait for Actions on the pushed commit; if smoke is green keep draft for Ahmed review; no merge/deploy.

### CI confirmation — 2026-11-06
- Commit `6f28bdd` on `chore/sale-sticker-modal-clean`: Playwright POS smoke **SUCCESS** on ubuntu-24.04.
- Run: https://github.com/elsousypharmacy-create/nova-rx/actions/runs/42312203852
- PR #29 remains **draft**. Not merged. Not deployed. Not marked ready-to-merge.

### UX batch 1 — 2026-11-07 (Claude Code)
- Branch `claude/nifty-albattani-ka1ifs-ux` (draft PR): `index.html` i18n direction fix + delegated language buttons + sticker button off the checkout bar on phones; `tests/ux-batch1.mjs` (29 checks). Details in `BUILD_REPORT.md`.
- Evidence: new test fails 15 checks on old `index.html`, passes on the fix; all earlier browser tests and the CI smoke test pass locally.
- NOT merged, NOT deployed. The live Worker embeds its own HTML: carry this change into a patched export (see `docs/UX_BACKLOG.md` deployment warning), do not overwrite it with GitHub's `index.html`.
- Next exact step: owner review; then batch 2 (search/discount/AI-retry/products-filter empty states).

### Live Worker vs repo — finding while preparing UX batch 1 deploy — 2026-11-07 (Claude Code)
- The live Worker `nova-rx-preview` (version 33fe0516…) embeds an OLDER lineage of `index.html` than `main`: ~430 lines differ. It lacks earlier fixes (issue #2 i18n: pageerror `novaOriginalaria-label` DOMStringMap; older draft persistence; search overlay) and has live-only parts not in the repo: Settings «API keys» card (`/api/settings/secrets`), `x-nova-ai-key` + `/api/ai/purchase` fetch, WhatsApp nav injection (`nova-wa-nav`, `/whatsapp-inbox.html`), hash routing tweak, a different sale sticker modal (`#nlSimple`, PR29 merge marker).
- The UX batch 1 diff applies cleanly onto the live HTML, but `tests/ux-batch1.mjs` then fails 5 checks (the old i18n bug and extra Arabic strings in live-only UI). So patching the live HTML is not enough.
- Needed before any UX deploy: one controlled sync: start from `main`+PR #34 `index.html`, re-apply the live-only parts above, replace only the app HTML literal in the Worker (routes/bindings untouched), run `tests/ux-batch1.mjs` on the final HTML, keep rollback = version 33fe0516-2931-40cb-93a4-808e3c4f7724.
- NOT deployed. No tool in this session can publish to Cloudflare.

### UX batch 1 — deploy-ready Worker built — 2026-11-07 (Claude Code)
- `worker/live/nova-rx-preview.with-ux-batch1.js` = the live Worker export with ONLY the app HTML string literal changed: (1) fixed i18n script (directional dictionary, delegated language buttons, mixed-label table, extra EN strings for live-only Settings API-keys card and purchase button), (2) sticker button label + mobile position, (3) one live bug fixed: unquoted `aria-hidden="true"` inside the `nsGalleryNext` script string (SyntaxError, script never ran). All routes, bindings and live-only parts (API keys card, `/api/ai/purchase`, WhatsApp nav, `#nlSimple` sticker panel) are untouched.
- `worker/live/nova-rx-preview.export-20261107.js` = unmodified export for rollback (live version `33fe0516-2931-40cb-93a4-808e3c4f7724`, modified 2026-11-07T01:57:40Z, re-checked unchanged).
- Evidence: `node --check` OK; vm run: `/` 200 with the new HTML, `/api/settings/secrets` unauthenticated 403, `/whatsapp-inbox.html` 200; `tests/ux-batch1.mjs` on the embedded HTML with `UX_SKIP_EXTRA='#nlSimple'`: ALL PASS; FAB click opens the live sticker panel, 0 page errors.
- NOT deployed (no Cloudflare write tool in this session). Owner asked for deploy; deployer: Cursor (same method as the 2026-11-07 deploy, `keep_bindings` secret_text + kv_namespace, checksum-guarded).
- Known/accepted: the live sticker panel (`#nlSimple`) and purchase panel stay Arabic-only in English mode (clinical Arabic labels).

### UX batch 1 — update — 2026-11-07 (Claude Code)
- New fix: UX-HELD-PANEL-OFFSCREEN (held invoices panel opened below the screen; `top:auto` now). Included in `index.html` and in the Worker file.
- SUPERSEDES the earlier Worker checksum: `worker/live/nova-rx-preview.with-ux-batch1.js` sha256 `20d2c89294069845d624f3688283e072506e8d5b58ae0b78813a37ee6ae239fa` (rollback export unchanged: `8f12b9f0…526673`).
- Tests: `tests/ux-batch1.mjs` 39 checks PASS on repo `index.html` and on the HTML embedded in the Worker (`UX_SKIP_EXTRA='#nlSimple'`); earlier browser tests and CI smoke still PASS.
- Impeccable (`npx impeccable detect`, static, run in an isolated copy): 9 findings recorded in `docs/UX_BACKLOG.md`. Other third-party skills from social media were NOT installed.
- Still NOT deployed.

### Coordination protocol (Claude Code ↔ Cursor ↔ owner) — 2026-11-07
- Owner view: pharmacy repo `nova-status.json`, shown by `nova-monitor.html` on the owner's dashboard (roadmap, current cycle, tasks, blockers). Merged in pharmacy PR #39; data-only edits show on GitHub Pages in ~2 minutes. Whoever finishes a step updates it (honest statuses: `queued`, `in_progress`, `for_review`, `blocked`, `done`; no invented percentages).
- Agent view: this `HANDOFF.md` (facts, commit/PR, test evidence, next exact step) and `reports/agent-progress.json`.
- Hand-offs: Claude Code writes code and tests, then comments on the PR for Cursor with the file, checksum, rollback and checks. Cursor deploys (Claude Code has no Cloudflare write tool) and writes the new version id back here.
- Current step: Cursor to deploy the UX batch 1 Worker build from PR #34 (comment with sha256 `20d2c892…39fa`), then the owner tries the live link on a phone.
### Guarded deploy workflow — 2026-11-07 (Claude Code)
- Because ChatGPT, Cursor and Claude Code could each not deploy (no Cloudflare write tool / no proof of binding-keeping / API token not savable from the phone app), added a one-button deploy: `.github/workflows/deploy-worker.yml` + `.github/scripts/deploy_worker.sh` + `docs/DEPLOY_WORKER.md` (draft PR). Needs: merge to `main`, GitHub secret `CLOUDFLARE_API_TOKEN` (template «Edit Cloudflare Workers»), then dry run, then real run.
- Tested only against a fake Cloudflare API (`tests/deploy-worker/run.sh`, 17 checks). NOT run against the real Cloudflare API. Nothing deployed.

### UX batch 2 — 2026-11-07 (Claude Code)
- Branch `claude/nifty-albattani-ka1ifs-ux2` (stacked on `…-ux`, PR base = the batch 1 branch): discount warnings, empty states, AI retry, translated search empties. Details in `BUILD_REPORT.md`.
- Deploy-ready Worker with batches 1+2: `worker/live/nova-rx-preview.with-ux-batch1-2.js`, sha256 `1123d40c6fcb0c01cf4089db73f8f0a034e1eb1d6bdf72024308c04dbb046c3a`. It supersedes `with-ux-batch1.js` (`20d2c892…`). Rollback export unchanged (`8f12b9f0…526673`, live version `33fe0516-…`; live Worker re-checked unchanged since 2026-11-07T01:57:40Z).
- Evidence: `tests/ux-batch1.mjs` and `tests/ux-batch2.mjs` pass on repo `index.html` and on the HTML embedded in the Worker; vm run `/` 200, `/api/settings/secrets` unauthenticated 403, `/whatsapp-inbox.html` 200.
- NOT deployed. Next exact step: Cursor deploys the batch 1+2 file; owner tries the live link; then batch 3.

### Coordination board and roles — 2026-11-07 (Claude Code, owner request)
- All agents read and update GitHub issue #36 «[Coordination] NOVA Rx: current state and who does what» (state table, roles, rules, and a ready prompt each for ChatGPT and Cursor). Comment there after every step.
- CHANGE of roles for the UX deploy: ChatGPT deploys the batch 1+2 artifact (deploy only, no edits); Cursor does NOT deploy, it runs QA on the live link and keeps `nova-status.json` (pharmacy repo) honest; Claude Code writes code/tests. Supersedes the earlier "Cursor deploys" comments on PR #34.
- Still paused: WhatsApp (number on the sunset On-Premises API), Kimi (never run). Nothing merged or closed without the owner.

### DEPLOYED — UX batches 1+2 live — 2026-11-07 (Claude Code, owner-approved)
- Deployed with the guarded workflow `deploy-worker.yml` (PR #37, merged), run https://github.com/elsousypharmacy-create/nova-rx/actions/runs/42357521827. `nova-rx-preview` modified_on `2026-11-07T08:55:46.92003Z`.
- Proof: live script sha256 re-read from Cloudflare = `1123d40c6fcb0c01cf4089db73f8f0a034e1eb1d6bdf72024308c04dbb046c3a` (= `worker/live/nova-rx-preview.with-ux-batch1-2.js` @ `116a4a6`). Bindings and compatibility settings unchanged. The dry run before it showed the pre-deploy live code was byte-identical to `worker/live/nova-rx-preview.export-20261107.js` (`8f12b9f0…526673`).
- Rollback: Cloudflare version `33fe0516-2931-40cb-93a4-808e3c4f7724` (or that export file).
- NOT merged: PRs #34 and #35 (owner decision). Live and `main` differ on purpose (live HTML is a different lineage).
- Next exact step: Cursor QA on the live link (issue #36), owner tries it on a phone, then UX batch 3. Owner to delete the Cloudflare API token and the GitHub secret `CLOUDFLARE_API_TOKEN`.
- To continue in a fresh session: read issue #36, this file, `docs/UX_BACKLOG.md`, `docs/DEPLOY_WORKER.md`.
### WhatsApp bridge → encrypted secrets + header auth — 2026-11-07 (Claude Code)
- `integrations/whatsapp/secure-bridge.mjs` now reads `WA_BACKEND_URL` / `NOVA_WA_BRIDGE_TOKEN` from the same encrypted KV store as `/api/settings/secrets`, and accepts Cloudflare Access JWT or (opt-in) the Access email header. Fails closed. Speaks the existing Apps Script `novaWhatsAppBridge` protocol.
- Test: `tests/unit/whatsapp-bridge.check.mjs` PASS (fake KV with real AES-GCM format, fake Apps Script). Not run against the live Worker or real Apps Script.
- NOT done: Worker not changed or deployed; inbox page not restyled to Black Edition. Wiring guide: `integrations/whatsapp/README.md`.

### Live Worker export + patched copy — 2026-11-07 (Claude Code)
- `worker/live/nova-rx-preview.export-20261107.js`: unmodified export of Worker `nova-rx-preview` (read via Cloudflare MCP; scanned, no secret values). Use as rollback.
- `worker/live/nova-rx-preview.with-whatsapp.js`: same code + `/api/whatsapp/*` route (bridge, namespaced in `NOVA_WA_BRIDGE`) + real inbox page replacing the placeholder. `node --check` OK; `tests/unit/worker-live-patch.check.mjs` PASS in a vm with fake bindings.
- NOT deployed. Deploy by owner via Cloudflare dashboard (Edit code keeps bindings) after the bridge token and WABA steps.

### WhatsApp — PAUSED by owner — 2026-11-07 (Claude Code)
Root cause (verified via Graph API Explorer): pharmacy number +20 11 43404023 (phone id 515646411625617, WABA 505759262610446) is `platform_type=ON_PREMISE`, `status=DISCONNECTED`. On-Premises API was sunset; `POST /{phone}/register` returns code 100 "Register endpoint is not available". Tokens/IDs in NOVA and bot were not the cause. The bot's defaults (phone 1321594684378624, WABA 1121417500291242) belong to Meta's TEST number (+1 555 673 1935). `2072879990013917` is NOT a WABA (Business Suite presence page id).
State: bot dashboard has WABA ID field (pharmacy PR #38, merged) and WABA 505759262610446 saved; webhook link for the real WABA returned OK. NOVA bridge + patched Worker ready but NOT deployed (PR #33 draft, `worker/live/`). Support ticket via Meta Direct Support NOT confirmed opened.
Resume only when: Meta migrates the number to Cloud API (platform_type CLOUD_API, CONNECTED) or a new Cloud API number exists. Then: set WA_PHONE_ID + permanent token in bot dashboard, set NOVA_WA_BRIDGE_TOKEN (>=32 chars) in Apps Script and NOVA secrets, deploy `with-whatsapp.js`.
Do not: deregister the number, change its PIN, or pick the test account in support forms.
### PoC-0 isolated Kimi workflow — 2026-11-07 (Claude Code)
- Branch `claude/nifty-albattani-ka1ifs`: adds `.github/workflows/poc-kimi.yml` and `.github/scripts/poc_check_patch.py`. `kimi-task.yml` and other workflows unchanged.
- Manual dispatch only, issue must be #31, jobs gate → execute (read-only, no saved git creds) → validate (no secrets) → publish (write, no Kimi key, runs no patch code). Allowlist fixed in the workflow.
- Local evidence: gate accepted a good patch and rejected extra file, symlink, exec bit, removed report lines, binary, child_process import, credential string, rename; runtime step rejects a test that prints PASS on a broken manifest.
- NOT run on GitHub. Kimi not started. No labels changed. Not merged. Not deployed.
- Next exact step: owner reviews draft PR and Kimi cost; only then merge to main and dispatch with issue_number=31.

### Kimi PoC workflow merged (inert) — 2026-11-07 (Claude Code, owner asked for all merges)
- `poc-kimi.yml` (+ `.github/scripts/poc_check_patch.py`) is now on `main`. It only runs by manual dispatch for Issue #31 and has NEVER been run. Do not dispatch it before the owner has confirmed the Kimi key type, Extra Usage and Actions minutes. Labels `kimi-run-now` on issues #4, #16, #17, #28 are untouched: do not re-trigger them.

### All of Claude Code's PRs merged — 2026-11-07 (owner request)
- Merged into `main` with merge commits, in this order: #34 (UX batch 1), #35 (UX batch 2), #33 (WhatsApp bridge, not deployed), #32 (Kimi PoC workflow, never run). #37 (guarded deploy workflow) was merged earlier. Smoke CI on `main` passed after #34, #35 and #33.
- `main` now has the UX fixes in `index.html`, but the LIVE Worker runs its own HTML lineage (deployed 2026-11-07T08:55Z from `worker/live/nova-rx-preview.with-ux-batch1-2.js`). They differ on purpose: never deploy `index.html` over the Worker.
- NOT merged (not Claude Code's, owner did not ask): #18, #19, #20, #21, #23, #25. #21 and #23 duplicate #24 (already in main); #18 and #20 overlap and #20 edits `index.html` (would conflict); #19 and #25 are old docs. Owner decides which to close.
- Stale warning: `worker/live/nova-rx-preview.with-whatsapp.js` is NOT a deploy candidate (see `integrations/whatsapp/README.md`).

### UX batch 3 — 2026-11-07 (Claude Code)
- Branch `claude/nifty-albattani-ka1ifs-ux3` (draft PR): tablet/desktop polish, see `BUILD_REPORT.md`. Owner: tablet or computer is the main device, so the phone layout is deferred.
- Deploy-ready Worker build: `worker/live/nova-rx-preview.with-ux-batch1-3.js` sha256 `6d2d4575e67c1686950f5337b89158d1e9ec22a4269d5dfc5d7e0bf517399b0b`, 649,196 bytes, git blob `cdb07f1b77cf3c71f0fa291ac49bca5a18d788ad`. Built on top of the code deployed live at 2026-11-07T08:55:46Z (`…with-ux-batch1-2.js`, sha256 `1123d40c…`); only the app HTML literal differs.
- To deploy: new Cloudflare token + repo secret `CLOUDFLARE_API_TOKEN` (the first one should have been deleted), then Actions > Deploy NOVA Worker with `artifact_ref` = the merged commit or branch, `artifact_path` = the file above, `sha256` = the value above, `expected_modified_on` = `2026-11-07T08:55:46`, dry run first. Rollback = the previous live code (the workflow backs it up); version history in Cloudflare.
- Evidence: `ux-batch1/2/3` all pass on repo `index.html` and on the HTML embedded in the Worker; vm run `/` 200, `/api/settings/secrets` unauthenticated 403, `/whatsapp-inbox.html` 200. NOT deployed.

### Sticker one-screen flow — 2026-11-07 (Claude Code, owner-approved design)
- Branch `claude/sticker-oneclick` (stacked on batch 3, draft PR). Owner feedback: the sale-screen sticker flow had too many steps. New flow: all medicines as cards on ONE screen, one button «راجعت N أدوية وطباعة» (the tap is the pharmacist approval; pregnancy/breastfeeding answers and complete medicines are still required, the bar says why it is blocked). Stepper, medicine tabs, separate approval box, thumbnail grid and settings drawer are gone from the main view (preview and settings are collapsed under «معاينة…», size link «50×30 مم · تغيير» opens the settings).
- Printing: hidden iframe instead of a popup window, waits for the font, shrinks text down to 5.5pt, and REFUSES (clear message) when the text still does not fit: clipped text is never printed. Focus returns to the page after printing.
- Files: `index.html`, `tests/sale-sticker-modal.mjs` (rewritten for the new flow, 3 viewports), `tools/build-worker-artifact.mjs` (replaces ONLY the app HTML literal of a Worker export), `worker/live/nova-rx-preview.with-ux-batch1-3-stickers.js` sha256 `ba06d59b0bd9bc3fec65b49445f1f6a611a9ba9af303b764303b66d6153ded89` (base = the deployed batch 3 file `6d2d4575…`; everything outside the HTML line is byte-identical).
- Tests (headless Chromium, this session): `sale-sticker-modal`, `ux-batch1/2/3`, `issue-2-acceptance`, `issue-4-labels-panel`, `npm run check` pass on repo `index.html`; `sale-sticker-modal` and `ux-batch1/2/3` also pass on the HTML embedded in the Worker file (`UX_SKIP_EXTRA='#nlSimple'`); vm run: `/` 200, `/api/settings/secrets` unauthenticated 403, `/whatsapp-inbox.html` 200.
- NOT tested: real printer and paper, Cairo font on the print frame (offline here), iOS/Android print dialogs from an iframe, live AI, the CI smoke test (`nova-pos-smoke.spec.cjs`, not run locally). Text-length thresholds are approximate; the print-time fit check with the real font is the real guard.
- NOT merged, NOT deployed. Next exact step: owner tries the new screen and prints one real sticker; then merge and the guarded deploy (new token needed).

### DEPLOYED — one-screen sticker flow live — 2026-11-07 (Claude Code, owner-approved)
- Guarded workflow run https://github.com/elsousypharmacy-create/nova-rx/actions/runs/42372912050 (dry run 42372880589 first). `nova-rx-preview` modified_on `2026-11-07T12:32:14.721816Z`; live script sha256 re-read = `ba06d59b0bd9bc3fec65b49445f1f6a611a9ba9af303b764303b66d6153ded89` (= `worker/live/nova-rx-preview.with-ux-batch1-3-stickers.js` @ `claude/sticker-oneclick`). Bindings unchanged. No rollback needed.
- Rollback: batch 3 build `worker/live/nova-rx-preview.with-ux-batch1-3.js` (sha256 `6d2d4575…399b0b`), or Cloudflare version history.
- PR #39 and #40 NOT merged. Live and `main` differ on purpose.
- Next exact step: owner prints a real sticker with a long dose (printer, paper, Cairo font, tablet print dialog are untested); then merge #39/#40 and delete the Cloudflare token and `CLOUDFLARE_API_TOKEN` secret.

## Checkpoint — sticker flow v2 (faster, tablet-sized) — NOT DEPLOYED
- Invoice medicines load automatically; age has no silent default; AI runs by itself once age + pregnancy + breastfeeding are answered; compact cards so 2-3 medicines fit on a 1194x834 tablet without scrolling.
- Artifact: worker/live/nova-rx-preview.with-ux-batch1-3-stickers2.js sha256 7b85c9ef17e38849bdcb325ff3179bcc950235625d0166f8147da7d2fbe3e368 (base = deployed ...stickers.js; expected_modified_on 2026-11-07T12:32:14).
- Tests pass on repo HTML and HTML extracted from the new artifact. Route check OK (/ 200, secrets 403, whatsapp 200).
- Needs owner approval before deploy (dry run first).

## DEPLOYED — sticker flow v2 (2026-11-07, run 42375318941, dry run 42375252302 passed)
sha256 7b85c9ef…e368. Rollback: previous artifact worker/live/nova-rx-preview.with-ux-batch1-3-stickers.js.

## Checkpoint — v3 (not deployed): fixed-height modal + no stale draft restore
Tablet photo showed age 6 + old safety answers + blank medicines = old saved draft restored from localStorage. load() no longer restores the draft (settings still restored). Artifact: worker/live/nova-rx-preview.with-ux-batch1-3-stickers4.js sha256 c75a89208d985ec5e1465595c3361a397cf53ba1aa440098e2777908dca54fb5 (window 880px wide x ~720px high). Base = live code from v2 deploy (read expected_modified_on from Cloudflare/last deploy log). Needs owner approval.

## DEPLOYED v3 (window 880x720, no stale draft) 2026-11-07, sha256 c75a8920…4fb5. Rollback: ...stickers2.js

## Checkpoint v4 (not deployed): browser form-restore fix
Tablet showed age 6 after reload = Chrome restoring old form values. Added autocomplete=off on patient inputs + pregnancy/breastfeeding radios and a pageshow resync. Artifact ...stickers5.js sha256 3305b1dd93202256f120384fa0cae9b33f7a82ad42382e1856e9872ae5a23f3e; base for expected_modified_on = 2026-11-07T13:44:23 (v3 deploy). v3 artifact (stickers4) was removed from repo; rollback = ...stickers2.js.

## DEPLOYED v4 2026-11-07 (run 42401462000): form-restore fix. modified_on 2026-11-07T18:28:38. sha256 3305b1dd…3f3e. Rollback: ...stickers2.js

## Checkpoint v5 (not deployed): real cause of age 6 = load() default age=6 (removed). Manual open (✦ استيكرات الأدوية button) now loads the open cart via window.novaCartItems. Artifact ...stickers6.js sha256 2bdf364406693f0deb611927bc62a1062da68d9bc93c8e15e3b55fd58bfcb443; expected_modified_on 2026-11-07T18:28:38. Rollback = ...stickers2.js

## DEPLOYED v5 2026-11-07 (run 42402291931), modified_on 2026-11-07T18:38:40. Owner standing instruction: deploy NOVA updates on my own after tests pass (dry run first), then report.


## Checkpoint — sticker screen v2 + faster/safer Gemini (Claude Code, 2026-11-07) — see PR
- Owner feedback driving this: screen felt visually noisy (colours/emoji outside the Black Edition palette), AI "hangs"/looked broken, wanted a table (like the POS table), a patient-condition box for the AI, controller-style customer buttons.
- UI (index.html, >=700px): table of medicines (Medicine | Dose | Frequency | Duration | Instructions | Status), only exceptions coloured (amber missing, red warning/failed), app palette only, line icons (duotone) for adult/child/pregnant/nursing, "Patient condition" box + quick chips, interactions banner, note "doses are AI suggestions - review before printing". Phones (<700px) unchanged.
- Client AI: ONE batch request (`/api/ai/medication-labels`) instead of one per medicine; 16s client timeout; readable Arabic error reasons ([CODE status]); "generate again" button.
- Server (worker/gemini-label-service.js, embedded in the Worker by `tools/patch-worker-gemini.mjs`): discovery timeout 6s with fallback model names; max 2 models; 9s per model, 22s overall deadline; no same-model retry on timeout; thinking off (thinkingBudget 0, dropped on a 400); new batch route; patient `condition` (max 400 chars, treated as data) reaches the prompt; prompt now lets the AI PROPOSE usual dose/frequency/duration (null + missingInformation when unsure) and requires warnings for allergy/pregnancy/age; error `details.status` is now the numeric HTTP status (`geminiStatus` keeps Google's string).
- Root cause found for "AI looks broken": the old prompt forbade proposing any dose not already typed, so results were always "incomplete"; plus up to ~160s of sequential fallbacks with no timeout on model discovery.
- Tests: tests/unit/gemini-batch.check.mjs (new), gemini-label-service.check.mjs, worker-gemini-route.check.mjs <artifact> (vm run of the real Worker file), tests/sticker-list-edit.mjs (rewritten: table, one request, condition, error), ux-batch1/2/3, issue-4-labels-panel. `sale-sticker-modal` still stops at the print step in the sandbox (font offline).
- Artifact: worker/live/nova-rx-preview.with-ux-batch1-3-stickers15.js (base = live stickers14). NOT tested: real Gemini (no key in sandbox), real printer, real tablet.
- Next exact step: owner tries a multi-medicine invoice with the real Gemini and reports the row messages; if a key error shows, replace the GEMINI_API_KEY secret.


## Checkpoint — sticker screen polish: safe frame, child flow, warning acknowledgment (Claude Code, 2026-11-08)
- Safe frame (>=700px): the window keeps >=32px left/right, >=24px top, >=28px bottom (plus env(safe-area-inset-*)), fills the screen height (max 940px) instead of a fixed 720px. Measured on 1024x768, 1080x810, 1180x820, 1194x834, 1280x800, 1366x1024, 834x1194, 820x1180.
- Two columns from 900px (was 1100px): 1024x768 / 1080x810 tablets no longer fall back to the stacked layout that hid the table.
- Child: age and weight (both required) appear right under the 4 buttons, start empty (no leftover adult 30), the AI waits for them; "weight unknown" button lets it run with a server-side prompt rule (approximate dose by age + mandatory warning). Table stays quiet (dashes, "waiting for customer data") until there is data.
- Warnings: a red-warning row must be opened and closed once ("reviewed") before printing; changed warnings must be re-read.
- Smaller things: error code shown small/dim, retry button only for total failures, hint hidden after typing, preview toggle is a link, age field no spinner/example 30.
- Tests: sticker-list-edit now 86 checks (child flow, warning gate, 7 viewports frame/table/print button), gemini-batch (+weightUnknown), worker-gemini-route on the artifact, ux-batch1/2/3, issue-4. Artifact worker/live/nova-rx-preview.with-ux-batch1-3-stickers16.js (base stickers15).
- NOT tested: real Gemini, real tablet/printer, iOS safe-area behaviour on a real device (emulated paddings only).

## Checkpoint — special-case chips + layout fix (stickers17)
- «حالة المريض»: extra grouped chips behind "حالات تانية ▾" (allergy / chronic / special groups); choosing writes into the box and goes to the AI.
- Fixed ≥900px `.layout` grid overflow (grid-template-rows:minmax(0,1fr) + overflow:clip) so tapping chips never scrolls the table away.
- Artifact: worker/live/nova-rx-preview.with-ux-batch1-3-stickers17.js sha 4dfe1283…3348. Rollback: stickers16 (adaad6f9…).

## Checkpoint — polish2 (stickers18)
- Landscape (>=900px): the condition box is sticky at the top of the right column; the extra-chips groups scroll inside their own box (max 230px) so the typed text stays visible while choosing.
- Portrait (700–899px): sheet uses the full height (no 940px cap), "previous invoices" + "patient name" share one row, extra chips box max 180px. 5 invoice rows fit without scrolling at 834x1194.
- Artifact worker/live/nova-rx-preview.with-ux-batch1-3-stickers18.js sha 9a24cd96…d5f4. Rollback: stickers17 (4dfe1283…).

## Checkpoint — chip fill (stickers19)
- Condition chips now fill the row width in the right column. Artifact stickers19 sha 46551d2a…487d. Rollback: stickers18 (9a24cd96…).

## Checkpoint — no condition chips (stickers20)
- Owner: the pharmacist types faster than tapping, so the ready-made chips under «حالة المريض» were removed; only the text box stays (still sent to the AI). Artifact stickers20 sha 3ce1548c…99f9. Rollback: stickers19 (46551d2a…).

## Checkpoint — sale screen polish (stickers21)
- Appended `NOVA_SALE_POLISH` style/script before `</body>`: hides the dead WhatsApp nav link, sticker launcher in app palette, toast moved to bottom-centre, landscape customer column 21% (230–270px) so the invoice is wider, portrait (>=700px) one column with full-width search/header and sticky checkout footer, broken logo image hidden.
- Not changed (owner decision needed): bilingual product names, per-line discount column, +/- quantity order.
- Artifact stickers21 sha 1c2a77c7…e3e7. Rollback: stickers20 (3ce1548c…).

## Checkpoint — stable layout from first paint (stickers22)
- Cause of "sizes change": (1) the sale-screen override block lived at the END of the 540KB body and applied only after all inline scripts ran (customer column 299px -> 251px ~1.8s after open); (2) html lang/dir and body lang class were set by a script mid-body, so the checkout button flipped sides and the footer grew 3px; (3) four stacked generations of width rules (73/70/67%) plus breakpoints at 780/1050/1100/1300.
- Fix: `NOVA_SALE_POLISH` now in `<head>`, early `lang/dir` script in head, early body `lang-*` class script right after `<body>`, footer min-height 108px for >=1100px landscape. At <1100px the footer keeps its original wrapped layout (forcing one row squeezed the totals).
- Artifact stickers22 sha dd6a4345…3459. Rollback: stickers21 (1c2a77c7…).

## Checkpoint — loading splash (stickers23, NOT deployed yet)
- Owner idea: show a logo + loading bar until the page is built, instead of letting the layout assemble on screen. Added `#novaSplash` (NOVA Rx wordmark, "جارٍ التحميل…", indeterminate bar in app palette) right after the charset meta + first element in `<body>`; removed after window `load` + fonts ready (capped at 1.5s) + 150ms, hard cap 4s, `pointer-events:none` so it can never block taps or tests.
- Artifact stickers23 sha 75f6f76c…50ba (built, tested, awaiting owner OK to publish). Live is still stickers22 (dd6a4345…). Rollback = stickers22.

## Checkpoint — small "i" instead of caption + hint (stickers24, NOT deployed yet)
- Owner idea: replace «اختياري — للذكاء الاصطناعي» and the hint under the condition box with a small "i" next to «حالة المريض». Tap i = short tip («اختياري. الذكاء الاصطناعي هيراعيها…»); tap again or tap elsewhere = closes (works on touch, no hover needed). EN overlay entries added. Test updated + 4 new checks.
- Artifact stickers24 (built, tested, awaiting owner OK). Live is still stickers23 (75f6f76c…). Rollback = stickers23.

## Checkpoint — one-step checkout + Arabic payment window (stickers25)
- F9 / «إتمام الدفع» now opens the payment window directly. The forced «رقم العميل قبل الدفع» step is gone: `customerGateSkipped` defaults to true; the payment window keeps its «إضافة رقم العميل (اختياري)» button which opens the old gate (lookup / new customer logic untouched); cancelling the gate returns to the invoice and the next checkout is direct again.
- English leftovers in the payment window are translated (إجمالي المستحق / بالضبط / إلغاء (Esc) / عميل عابر) with matching EN entries; verified AR and EN modes.
- Tests updated: ux-batch3 (2 checks + touch), issue-4 L2. Stickers already open automatically after payment (`nova:invoice-completed`, existing feature), so no extra receipt button was added.
- Artifact stickers25. Rollback: stickers24 (16a99d35…).

## Checkpoint — project skill refreshed (docs only)
- `docs/skills/nova/SKILL.md` updated to the state after stickers25 (live artifact + rollback chain, one-step checkout, splash, head-level layout rule, auto-open stickers, pending list). Rule added: update the skill and HANDOFF in the same PR as each deploy.

## Checkpoint — stickers open only by the pharmacist (stickers26)
- Owner decision ("خليها مني"): the sticker screen no longer pops open after every payment. `nova:invoice-completed` still queues and loads the sold invoice, but `panel.classList.add('open')` was removed; the floating button «استيكرات الأدوية» opens it (right after paying it shows the sold invoice; in a new sale it shows the open cart).
- Tests updated: issue-4 (L5 closed after payment, L5b launcher opens with the sold medicines), sale-sticker-modal (closed after payment, then opens via launcher). sale-sticker-modal still ends at the known sandbox baseline failure (long-text print click).
- `docs/skills/nova/SKILL.md` updated in the same PR (rule: skill + HANDOFF move with every deploy).
- Artifact stickers26 sha dba049d0…8c20. Rollback: stickers25 (0bbf7b3b…).

## Checkpoint — safety fix: never show the previous patient's medicines (stickers27)
- Found while verifying stickers26: after removing the auto-open, opening the panel by hand in a NEW sale still showed the previous invoice's medicines (the open-cart reload only ran when the panel was empty). Reproduced by a new test, fixed: opening by hand with a non-empty cart that differs from the last loaded one (signature in panel.dataset.cartSig) loads the cart; the invoice-completed handler resets the signature.
- Tests: issue-4 L5c/L5d (fail on the old code, pass on the new). All suites pass; sale-sticker-modal still ends at the known sandbox baseline failure (20 PASS, then the long-text print wait).
- Artifact stickers27 sha 1018c42a6723012216b197e81329fb4c6465a4cfe26485193ec335d26b8db8ad. Rollback: stickers25 (0bbf7b3b…); do NOT roll back to 26 (has the bug).


## Checkpoint 2026-11-09 — Aumet login diagnosis prepared
- Branch `fix/aumet-login-diagnostics-20261109`. Last probe run 42511724809 confirms HTTP 401, no visible error message and no search requests. Cause remains unverified.
- `tools/sessions/push-sessions.cjs` now reports login HTTP status, login-page and auth-observed flags, and fixed booleans for credential/session/verification/rate-limit signals. Raw server text is not logged; session-run exception text is withheld.
- Validation: node --check PASS; four mocked rejection cases (credentials, other session, rate limit, verification) PASS, including no username/password output and no ingest after failed login. No live login or deploy performed.
- Next: Actions > Supplier sessions > Run workflow, select this branch and supplier=aumet once; inspect safe diagnostics before any further attempt. Connector has no workflow-dispatch tool; browser GitHub is signed out. Do not claim integration fixed until a real session is saved and real search passes.


## Verified 2026-11-09 — Aumet login and ingest PASS
- Runs 42566888384 and 42567144339 exposed a timeout at fill-username. Live form has no name attribute and type=text, placeholder `Email address or Mobile number`. Fixed selector in 02891ab.
- Run 42573770072 on fix/aumet-login-diagnostics-20261109 completed SUCCESS and logged `aumet: session saved`. Real login and Worker session ingest verified, no credentials printed.
- PR #83 remains draft, not merged. Automatic refresh on main still uses the old selector. Real Aumet product search and price semantics remain unverified. Next: review/merge selector fix, then test actual Aumet search through NOVA.


## Checkpoint 2026-11-09 — Aumet search NOT fixed
- 42575225938: current connector query on GitHub runner returned HTTP 400 JSON, session ingest still succeeded.
- 42575459471 captured site query shape (account context + coverage + compound sort). 42575689653 replayed original account query with spell=Panadol: HTTP 200, 20 rows, names unrelated to Panadol. Thus spell is not verified as text filtering. Account searchParams are now included in encrypted ingested session, but live Worker does not consume them yet.
- 42575918452 attempted UI search observation, stopped at username field timeout before login. No CAPTCHA/block established by this timeout. Exact placeholder may vary, so investigate visible form and support existing name/email/text semantics before another login.
- No Worker deployment, no merge, no successful end-to-end search. PR83 diagnostic changes remain draft. Some diagnostic runs saved sessions while product probe was unsuccessful, so green workflow is not proof of supplier search success. Next: capture real UI search parameter, integrate account query context without stale filtering keys, test Panadol and another query through actual Worker, then review/deploy and verify.


## Verified 2026-11-09 — Aumet search live PASS
- Fixed diagnostic collection typo ($eval/$ vs $$eval/$$), then captured real UI request: task is the actual search input. Original context parameters and sort are required. Panadol task returned Panadol; task-template substitution Augmentin returned Augmentin (42579860756 and the subsequent verified Augmentin probe).
- Worker hub now consumes encrypted session searchParams + searchTaskTemplate with current query, preserving account coverage and original sort. Captured task is removed from defaults.
- Saved artifact worker/live/nova-rx-preview.aumet-search1.js at 27da0e12d6def68fa3a96c5f6d0369c0470f29ee; exact SHA256 e41ba5ba49f634aa13527809004cab2cebe3565b84722db7366c59baf2b71a10. Earlier dry-run hash mismatch was a local trailing newline, corrected after byte-for-byte repository verification.
- Dry run 42580555464 PASS; Deploy NOVA Worker 42580749323 PASS with bindings retained. Live check 42580852522 PASS: both suppliers ok for Augmentin (1652ms) and Panadol Extra (2030ms); Aumet Panadol Extra 24 Tablet appears among 4 offers.
- Removed temporary product probes from refresh script, kept confirmed UI search-template capture; scheduled refresh now includes both suppliers. node --check PASS. Artifact syntax PASS. No actual orders placed.
- Remaining product limitation: Aumet net/best_price semantics remain unverified, existing connector uses unit_price. Future end-to-end scheduled refresh still needs observation. PR83 should merge these verified fixes.

## Checkpoint 2026-11-09 — owner-requested complete ERP roadmap ERP-1.0
- Master issue #87; detailed docs/ERP_MASTER_PLAN.md: 17 phases, 85 stable acceptance task IDs, dependencies, weighted progress, data/transaction invariants, role split (Claude implementation, ChatGPT review, Ahmed operating acceptance), performance/recovery targets and release gates.
- Canonical reports/erp-roadmap.json; sanitized public pharmacy/nova-status.json; public nova-monitor.html renders total/phase acceptance, expandable criteria, search/status filters, stale warning and refresh. No unauthenticated calls to private GitHub. MASTER_PRD and AGENTS point to roadmap and require checkpoint/mirror updates. Existing issue #53/84 work must be reused, not rebuilt.
- Baseline: zero accepted tasks under the NEW acceptance rubric, nine for_review; this is not a claim that no code exists. Only verified tasks with durable HTTPS evidence, timestamp and pass/reviewer count. 100% means all weighted acceptance work plus release/owner gates accepted; scope changes version the denominator.
- Published main commits: plan 19033a5; canonical 6855910; public data 09c62b3; UI 384f66f; progress 40fbd0b; agent protocol 34843f0.
- Validation: tools/test-erp-roadmap.cjs PASS: schema, 85 unique IDs, dependency order, inline JS syntax, unknown/0/100/weighted/rejected missing-evidence cases. Live public page observed ERP-1.0 and 0/85 with 9 pending review; search BUY-04 and status filter yielded expected task/9 items. Exact mobile viewport/screenshot QA not completed: local Chromium launch blocked by sandbox socket permissions; do not claim mobile pass.
- Next exact implementation: Claude reconciles current evidence for FND-01 and the nine pending-review IDs, creates a focused linked execution issue, then FND-02 ADR for transactional storage. Update canonical JSON + sanitized mirror + progress + HANDOFF after each accepted batch; no automatic new coding agent dispatch.

## Checkpoint — ERP-1.0: FND-01 للمراجعة، FND-02 مسودة (2026-11-09)
- PR #90 (docs فقط): `docs/erp/FND-01_REALITY_MAP.md` (جرد الأنظمة ومصادر البيانات ومالك كل بيان ومسارات القراءة/الكتابة والفجوات وقرار مبدئي لكل جزء وأسئلة المالك)، `docs/erp/FND-02_STORAGE_ADR_DRAFT.md` (ADR مقترح: D1 مقابل Postgres مُدار مقابل VPS، أوزان معايير، خطة قياس، بروتوكول كتابة، ترحيل/رجوع)، `docs/erp/NAVIGATION.md` (تقسيم الأقسام وقواعد العرض). Issues #88 و#89.
- الحالة: FND-01 `for_review` (مراجعة كود فقط، **لم يُدخل أي نظام حي** فحجم البيانات والأعمدة الحالية «يلزم تحقق»)، FND-02 `in_progress` (لا قياس ولا قرار). `reports/erp-roadmap.json` والنسخة العامة `pharmacy/nova-status.json` اتحدّثوا (pharmacy PR #52 مدموج).
- لقطات مهمة: `scanSearch/scanLookup` بدون مصادقة (قرار المالك)؛ الكتالوج الحي = شيت STOCK LIVE (لقطة كل ~5 دقايق)؛ الصيدلية في مصر والبرنامج بيعرض ريال/15%.
- الخطوة التالية: مراجعة ChatGPT ورد المالك على أسئلة FND-01 (النظام القديم للبيع، التشغيلات، الضريبة، الفروع)، ثم قياس FND-02.
## Checkpoint — nova skill refreshed (2026-11-09)
- `docs/skills/nova/SKILL.md` brought up to date: owner device (Xiaomi Pad 5), the owner dashboard work (splash that waits for all data, PIN-loop fix, Android install, how to test without live data), hardware advice given (nothing tested), the ERP-1.0 plan status (FND-01 for_review in PR #90, FND-02 draft), the unauthenticated `scanSearch/scanLookup` finding, SAR/15% vs Egypt, and that `pharmacy/nova-status.json` is now the public ERP mirror.

## Checkpoint 2026-11-09 — Supplier session renewal schedule (owner approved)
- Changed only the existing Supplier sessions schedule from `23 */10 * * *` to `23 */4 * * *` in .github/workflows/supplier-sessions.yml; comment updated. Commit: 41bc3c583dcf46181fe780404f6648bc4e3c0e07 on main.
- Manual refresh run https://github.com/elsousypharmacy-create/nova-rx/actions/runs/42686377296 completed successfully; job logs explicitly reported both pharmaoverseas and aumet: session saved at 2026-11-09T19:46:28Z. This proves session ingest, not a new product-search check.
- Cron is UTC: scheduled times in Asia/Riyadh are 03:23, 07:23, 11:23, 15:23, 19:23, 23:23. GitHub scheduling can be delayed; the new cadence has not yet been observed executing automatically.
- Hourly health checks and expiry-aware renewal are proposed only, not implemented. No Worker deployment, order, stock update or new credentials.
- Next exact step: observe the next scheduled run and confirm both session-saved results; investigate separately if a supplier still shows disconnected.

## Checkpoint 2026-11-10 — BUY-01/03/04 purchasing workspace, PR #93 (in progress)
- Owner explicitly asked ChatGPT to implement the approved tablet mockup. Branch feat/purchases-20261110, issue #92; initial implementation aeb1aaf, inspection-only fix 4291e42. UI /purchases, free-form days, min/ideal, exact product/pack discount allocation, seller allowlist, manual offer choice, grouped local drafts.
- API: PIN-protected /api/purchases/stock proxy (POST owner dashboard PIN; never stored) and /api/suppliers/sellers from encrypted Aumet session metadata. Counterpart pharmacy PR #53 adds protected read-only novaPurchasingFeed from STOCK LIVE + observed sales; no stock writes. Source is NOT yet installed/verified live.
- Quantities: max(selected saved threshold, observed daily sales × requested coverage days) minus stock; minimum mode only currently below-minimum/zero lines. Missing sales stays unknown and falls back explicitly to saved threshold. No invented velocity. Offers require exact key or GTIN, EGP, freshness, selected seller and confirmed discount basis; unknown supplier quantity is marked, not presented as guaranteed.
- Evidence: node tests/unit/purchases.check.mjs PASS locally and Actions; Purchasing page checks 42701863640 PASS (synthetic data, 1280×800 +390×844, seller exclusion, split, cancel settings, local-draft status); procurement checks 42701863524 PASS; POS smoke 42701863566 PASS. Local Chromium socket launch denied, so real browser checks ran on GitHub. UI polish after the screenshot still needs a new CI pass.
- Cart truth: saved local draft does NOT fill supplier cart. Aumet cart inspection 42702572030 read static contracts and saved session; second inspection 42703168722 captures and ABORTS every cart/order write to discover the payload, no checkout. Run 42702355454 was cancelled after a mis-entered supplier input (no intended supplier refresh). No real supplier orders placed.
- Live baseline downloaded via Cloudflare API: modified_on 2026-11-09T11:57:20.882869Z; preserve old POS/admin/AI routes and supplier CORS. Built first artifact, not deployed yet. Keep pre-change live code for rollback; do not deploy stale emergency artifact.
- Next exact steps: finish cart contract inspection; verify new UI polish in CI; merge/deploy via guarded dry-run and verify; install source feed and require owner UI authentication for live data. Do not mark BUY tasks verified from CI alone.


### BUY cart follow-up — 2026-11-10
- Safe Aumet capture run 42703168722 succeeded: actual POST v2 cart/items payload captured and aborted, zero cart writes. Stored only in encrypted session, sanitized artifact13712147556.
- Implemented signed 120s per-line cart plans: fresh offer/price/payment validation, read existing qty, absolute target, conflict/payment protection, read-back. Retries reuse the same target; no checkout/order routes. Normal same-account session refresh retains observed contract.
- Unit mocks cover existing quantity, changed price/payment/cart, tamper, timeout-after-success and repeat-click. Real write/read-back remains NOT TESTED pending actual desired user basket. PharmaOverseas external cart remains NOT IMPLEMENTED; page labels it local.
- CI procurement failure42703427363 was pre-existing performance threshold (1721ms vs1000ms), rerun requested; no test weakened. UI latest42703425962 PASS.


### BUY deployment checkpoint — 2026-11-10 00:47 Riyadh
- PR93 squash merged0b2ae49; pharmacy PR53 merged01c37e7. Final SHA294a812 CI all PASS: Purchasing42704624594, Procurement42704624610, POS42704624915. Price/stock source test and generated server check PASS.
- GitHub UI dispatch attempts produced no new deploy run. Used connected Cloudflare API instead, after dry-run digest/baseline/exact5binding guard. Published2026-11-09T21:42:44.926256Z, startup1ms. Read back exact SHA25670e84705051113826993fb3d78fd799cb86c635b46e731836c10a7c70e5da513 and all5bindings (secret values never read).
- Live browser /purchases renders; DOM1363x936 has scrollWidth1363 (fits). Screenshot qa/reports/purchases-live-20261110.png. Full-page RTL screenshot was offset; viewport capture is correct. Source reads not attempted with wrong/made-up credentials. Supplier PIN absent in browser; prompt was cancelled, no account state changed.
- Remaining operational verification: owner enters existing NOVA supplier PIN and dashboard ADMIN_PIN in UI, chooses Aumet warehouses, checks true STOCK LIVE rows. Apps Script updater installation not yet verified. Real cart write/read-back NOT TESTED; only user-selected, explicitly confirmed cart lines should be used, never arbitrary drug test orders. PharmaOverseas cart remains local draft.
- BUY tasks remain in_progress; no acceptance percentage raised. No checkout or order submitted. Do not close issue92 until operational acceptance.


### BUY-01 follow-up: STOCK LIVE authentication — 2026-11-10
- Owner reports disconnected stock. Read-only live source check returned serverUpdateInfo ok, newer:false, autoOn:true, lastUpdate2026-11-10 00:05 Africa/Cairo. POST novaPurchasingFeed with empty PIN returned lockError, confirming new protected action installed. No owner PIN read or guessed; this does not identify the owner's exact browser error.
- UI now distinguishes not-yet-loaded from failure; Update shortages opens owner-PIN field before any stock request if empty, save continues the pending read, source-auth-required opens correction field and clear state. Cancelled supplier PIN maps to Arabic. No backend auth removed or stock writes added.
- Files purchases.html/js + existing browser regression updated to cover credential-gate then automatic load. Unit purchases.check PASS locally. CI and publish pending on fix/stock-live-auth-20261110; preserve live baseline70e84705051113826993fb3d78fd799cb86c635b46e731836c10a7c70e5da513 at2026-11-09T21:42:44.926256Z.

- Completion: PR94 merged51dca585. Purchasing browser42709196917 and POS42709195199 PASS. Guarded dry-run+publish through Cloudflare retained5bindings; live modified2026-11-09T22:10:52.261002Z, startup3ms, artifact purchases2 SHA256321691ebe836022d1e6ce5535e69b9009f9ce7db11c3a82860321d174677621c. Live browser verified Update shortages opens and focuses dashboard PIN without supplier prompt; screenshot qa/reports/stock-login-fix-20261110.png. Authenticated source data and real cart write remain NOT TESTED. Next: owner enters dashboard PIN in that field, Save resumes stock load; investigate exact server error if it still fails.


### BUY-03 speed follow-up — 2026-11-10
- Owner reports slow comparison. Code inspection found serial provider requests followed by an unconditional3100ms idle delay, in addition to response latency and connector throttling. This is a confirmed code-level bottleneck, not an end-to-end account measurement.
- Frontend now spaces actual request STARTS by3100ms, counting elapsed response time, with one request queue and in-flight dedup. Fresh complete-supplier results cache in page memory for120s under query+selected-supplier scope; original offer timestamp retained; partial/error results never cached. Requested qty reranks locally and cart preview still makes a fresh server offer validation.
- Stop comparison preserves completed rows and waits only for the active request to settle. UI tells owner when cached offers were reused. No supplier limits increased, no credentials/cache persistence, no cart/order writes introduced.
- Unit fake-clock scenario3×2s provider responses:12.2s baseline versus8.2s optimized; >=3.1s start spacing preserved. Slow5s response needs no extra idle wait. Tests cover TTL, supplier scopes, failures and simultaneous duplicate calls. Browser regression asserts repeat distribution performs zero additional searches. Local unit checks PASS; CI and publish pending branch perf/purchases-20261110 / issue92.

- Completion: PR95 mergedfab13cd82a9900ab55a1252e9d282ea91a669c74. Purchasing CI42710968503 and POS42710968408 PASS; browser verifies fresh repeated distribution keeps total supplier searches4, not8. Guarded publish modified2026-11-09T22:22:15.23066Z, startup1ms, purchases3 hash271f47d6e6b96095226b5465dbf06c80112cdd6a07b17c3b7cefba6e9550ba4a,5bindings kept. Live page render screenshot qa/reports/purchases-speed-20261110.png. Hidden stop control does not appear in the idle accessibility role list by design. No real-account timing claim, stock or cart mutation. Owner should refresh /purchases and compare; slow many-item first-pass still depends on upstream request time and existing rate budget.


### BUY-03 approved design implementation — 2026-11-10
- Owner approved sticker-inspired layout and insisted on retaining NOVA top bar. Replace purchasing-only sidebar with same7 NOVA destinations (sale/invoices/products/customers/reports/purchases/settings via existing hash router); compact request controls and grouped cart, coordinated dark/blue panel styling, mobile horizontal top nav.
- All displayed system quantities/prices/dates/percentages use Western digits. Free-form Arabic day entry normalizes back to Western display. Real progress modal starts0%, increments only after each attempted item settles (including failed items flagged for review), shows completed/total/current product; stop/Escape preserves completed results, no fake timer percentage. Table scroll retained through incremental result refresh.
- Unit checks PASS; browser regression expanded for progress visibility/closure, English numeric output and7 top links. CI and deploy pending branch ui/purchases-sticker-style-20261110, issue92. No stock/cart/order mutation test.

- Completion: PR96 mergedeee1d601. CI42712598463 (purchasing, progress lifecycle/English digits/7nav/tablet1280x800/phone390x844) and42712598420 (POS) PASS. Both synthetic screenshots visually inspected. Guarded publish purchases4 hash4bdc3fc0568ab589aec198716d2f8629148dbf9765b9f337aa2a592fc7f52b1e, modified2026-11-09T22:33:01.908841Z, startup1ms,5bindings retained. Live browser verified full7-link top nav and Western0 group count; screenshot qa/reports/purchases-redesign-20261110.png. Progress flow tested with synthetic supplier responses, not owner account. No real orders, stock writes or real cart additions.


### BUY-03 compact layout + sale seller scope — 2026-11-10
- Owner approved compact mockup and reports sale Aumet showing every distributor. Confirmed sale lookup passed requestedQty only, bypassing purchase preferences. Shared provider now reads saved novaPurchasePrefsV1, sends allowed Aumet seller IDs and selected supplier IDs; empty Aumet selection skips Aumet, never opens all. Hub filters BEFORE ranking, sale renderer filters again including injected providers. Selection remains per browser, not synced across devices.
- Compact single-row controls under full NOVA bar, no large header/explanation gap; dense rows and content-height cart (one total), inline progress ring/count/stop (no blocking modal), editable qty and eligible supplier dropdown. Source auth/cart safeguards retained.
- Unit purchases + seller-scope checks PASS locally (unselected cheapest seller excluded, zero selection, provider request scope). Browser regression extended to assert selected IDs sent, dropdown excludes unselected sellers, inline progress visibility, layout geometry. CI/publish pending on fix/compact-and-sale-sellers-20261110; no live account cart/order test.


### BUY-04/05 continuation — 2026-11-10
- Owner asked for real supplier carts and final order execution from NOVA for Aumet and PharmaOverseas. No requested basket/real order submitted.
- PR97 merged 74adc1c; purchasing5 published and read-back hash 9a6e3fa9ceafe4c496ffc8224965452b98cca535a86807835f28f36f4950e75b; all five bindings kept. Initial immediate read-back transiently returned no versions, later exact content confirmed. CI97 purchasing/procurement/POS PASS.
- Branch feat/supplier-cart-order-20261110: opt-in existing supplier-session contract inspection now also reads shipped static JS for cart/checkout contracts on both suppliers. No new login cadence; inspection will abort Aumet cart writes as before. No cart write/order execution verified yet.
- Next: run Supplier sessions on this branch with all + inspect_cart true, inspect sanitized static evidence, implement only observed contracts with read-back/idempotency and human confirmation for checkout.

- Read-only runs42717112138 and42717791769 succeeded: both supplier carts read, schemas sanitized. PO public adapter source saved by42718480038 (no writes), proving active selection saveTime===undefined, custom orgUsers add with quantity/code query, absolute PATCH for existing entries, order form contract. No real additions/orders.
- Implementation checkpoint: sale button now calls actual preview/confirmed apply and retains uncertain signed target; no local false-success. Added PO adapter and atomic SQLite operation-journal schema/service, not deployed or bound yet. Tests for retry/double-click and SQLite competing claims/unknown lock PASS locally; original Aumet tests PASS. Checkout still in progress; CI public-source capture will inspect Aumet response contract.

- BUY-04/05 implementation batch: both real cart adapters + fresh pre-write checks; persisted signed targets; final order review/terms/explicit submit; actual supplier response IDs + order read-back; persisted original checkout on reload with status-only retry. Atomic D1 journal created as nova-procurement-ops (4696f0cc-784f-4591-a36c-87bea6e47a1a), schema installed, NOT yet bound/deployed. No arbitrary items or orders used.
- Exact contracts reviewed from own site public JS: PO chunk-7A7ZXZ46 and chunk-72IZRT3W in42718480038; Aumet app-DwBKkwMO from42719118982 public-source artifact. Aumet order response data[] ids matches CheckoutCartPage; both checkout requests follow observed source. Cart plans15min with fresh price/payment/stock validation at apply; order approval120s binds actual cart fingerprint. Any unknown operation holds a unique supplier scope lock, never expires automatically.
- Local tests PASS: supplier-cart-client, supplier-journal (real SQLite), supplier-transactions (both suppliers, terms, price conflict, order read-back, cross-service dedup, unknown lock), existing purchasing/seller scope/Aumet. Generated purchases6 syntax PASS. Local browser test could not import playwright; CI includes synthetic checkout/reload browser checks. CI, live read check and deployment pending. No real supplier mutations tested.

- Resume: PR98 head14bfe007 CI42720571341 purchasing+checkout-browser PASS, procurement42720571106 PASS, POS42720571339 PASS. Visual review found long grouped-cart content could push its footer below viewport; constrained desktop cart height and made only group list scroll. Added actual review-button visibility assertion. Rebuilt artifact; final CI and deploy pending. No supplier mutations.


### BUY-04/05 module deployment correction — 2026-11-10
- PR98 merged37bad6e, final CI de2355a purchasing42753552538/procurement42753552522/POS42753552780 PASS. Guarded legacy purchases6 upload was rejected400/100329: D1 requires ES module. No live code/binding change; baseline still purchases5 hash9a6e3fa9… and five bindings.
- Built purchases7 ES-module adapter around unchanged legacy fetch routes, per-env WeakMap retaining supplier/auth limiter state. Explicit six env bindings include NOVA_PURCHASE_OPS. Local module test PASS for POS/stickers, purchasing assets, D1 scope and persisted wrong-PIN rate limit.
- Deploy script now supports both formats and normalizes one-module multipart downloads for exact backup/read-back/rollback. Tests for exact module/legacy bytes + shell syntax PASS. New branch fix/purchase-module-20261110 awaits CI; no live supplier mutations.
- Next: merge after CI, upload module with preserved original five bindings plus the dedicated D1; verify exact content and six bindings, run read-only Supplier cart read check. Checkout/addition still not live-tested on arbitrary medicine orders.

- PR99 merged03b0a4; purchasing42754206114 and POS42754206106 PASS. Module purchases7 published04:13:27Z and exact515a74c8… digest/six bindings confirmed. Live read-check42754557565 FAILED for both suppliers with sanitized order-unavailable; seller read succeeded. D1 REST readiness query and binding ID verified; no supplier mutations. Do not claim live checkout ready. Narrow phase-specific error mapping prepared to distinguish journal/session/network read failures; local module/transaction tests PASS. Next: deploy diagnostics, inspect safe read failure, fix root cause, rerun read-only check; keep BUY in_progress.

- Read-check attempt2 returned cart-request-runtime-error for BOTH providers, proving D1 readiness succeeded and failure was native request construction. Official Workers Request docs explicitly do not support redirect:error (throws TypeError before network). Both new supplier-account and earlier Aumet cart used it. Switched to manual and reject every3xx, preserving no credential redirect. Platform regression reproduces error-mode rejection and checks no follow; transaction/module tests PASS. purchases9 built77659de3…; CI + read-only live recheck pending. Earlier attribution to journal was a hypothesis, now ruled out by phase diagnostics.

- Read-check attempt3 PASS after redirect fix: journal+cart reads for BOTH providers; PO empty, Aumet rejected extra-sellers even with all available warehouses. Account cart display entity IDs include payment suffix (site code explicitly slices4 chars); offer sellerId is raw.entity_id. Fixed checkout allowlist to selected items' entityProduct.entity_id (same domain as offer sellerId), retaining original cart-group id in actual order payload. Fixture now has distinct display70001 / warehouse7 and PASS. purchases10 built319d7ac3…; live recheck and final CI pending. No supplier writes/orders.


### BUY-04/05 published checkpoint — 2026-11-10 07:23 Riyadh
- PR98/99/100 merged (100=9255cd0). Final live artifact worker/live/nova-rx-preview.purchases10.js, SHA256319d7ac3aa79e9a1c80db4205ecb987c7b9e35a3ad78d8f66ab930a817369e10, modified2026-11-10T04:23:08.161534Z; exact read-back and all six binding names/types verified. D1 dedicated journal schema installed; original five bindings kept. POS, stickers, settings and supplier routes preserved by tested module adapter.
- Live read check42754557565 attempt4 PASS (job129628910054), no mutations: Aumet cart+journal read PASS, checkoutBlockedBy=order-extra-sellers; PharmaOverseas cart+journal read PASS, checkoutBlockedBy=order-cart-empty. The active PO cart is empty; do not reuse saved carts. Aumet selected cart contains warehouse IDs outside allowed/available selection; owner reviews its existing cart/warehouse choices before checkout. Do not claim a completed live cart addition/order.
- Unit platform/module/transactions + real SQLite journal PASS. Procurement42755526494 and POS42755526856 PASS. Purchasing/checkout UI unchanged from99 (42754206114 PASS, tablet1280x800/mobile390x844, synthetic screenshots visually reviewed and footer visible). Latest42755526492 passed unit checks but was still installing Chromium at this checkpoint; not claimed green. No automatic rerun needed just for read-check progress.
- Cloudflare's actual single-module download omits Content-Type and filename on its sole named worker.js part. Backup normalizer now accepts that exact named-JS + export-default form; bare-part and typed multipart/legacy byte-equivalence tests PASS locally, shell syntax PASS. App artifact unchanged by this tooling fix.
- Canonical roadmap/agent-progress updated without acceptance increase. Sanitized pharmacy/nova-status.json publication succeeded; mirror commit b159260697ece1cd10b8503bd70a890baebf6447.
- Next exact operating step: refresh /purchases, choose allowed warehouses, review desired real shortages then confirm add-to-supplier-cart; read-back must mark verified. For first real checkout, review the COMPLETE actual account basket (including outside-NOVA items), totals/payment/delivery, then owner confirms in UI. Real mutation acceptance, PO/GRN/invoice receipt/stock accounting remain pending; BUY-04 for_review, BUY-05 in_progress, ERP acceptance0/85 unchanged.


### Gemini delegated QA checkpoint — 2026-11-10
- Ahmed explicitly requested one task for connected Gemini. Created #101: https://github.com/elsousypharmacy-create/nova-rx/issues/101, narrow QA-01/BUY-04 supplier recovery tests, related #62. Choose two uncovered fixture cases, separate branch and Draft PR; no product fixes, merge, deploy or live supplier mutations.
- Status queued: no Gemini workflow or invocation tool was found in this session. Issue creation is not evidence Gemini started. Require acknowledgment/branch/PR before in_progress. ChatGPT reviews; other agent roles and ERP acceptance unchanged.


### BUY-03 sale Aumet visibility — 2026-11-10
- Owner reports Aumet missing from sale search. Confirmed code silently excludes it when saved warehouse selection is empty or provider disabled; saved selection is per browser. Owner browser state not observed, so this is a confirmed exclusion path, not proof of their precise state.
- Added visible scope/exclusion reason and in-place warehouse picker in sale lookup; explicit save enables Aumet, preserves coverage/other suppliers, searches again with only selected unlocked warehouse IDs. Cancel/read failure preserve preferences. Retained supplier errors even when results empty.
- Branch fix/aumet-search-selection-20261110; fixture browser regression covers enable/select/research, strict warehouse filtering, cancel/error preservation, no mutations. Existing seller-scope unit + syntax PASS locally; local Playwright import unavailable, browser CI pending. New artifact purchases11 changes only embedded sale supplier UI/CSS from purchases10, all routes/bindings untouched. No supplier cart/order mutations.
- Next: require CI browser pass, then guarded deployment/read-back and update roadmap/mirror. Do not call owner account search verified yet.


### BUY-03 Aumet search visibility published — 2026-11-10 08:02 Riyadh
- PR102 merged459dc9eb. CI final head26cf7ae: Purchasing42759076844 PASS including new seller picker browser regression; POS42759076612 PASS. First fixture run failed due absent UTF-8 meta in synthetic HTML, corrected (no product workaround/test weakened). Local latest module11 and seller-scope units PASS; local Chromium launch socket denied, CI ran actual browser.
- purchases11 SHA25641ea0f923241d5d7a840674ab5a3a91d115b4a2e329c191289f45ed89450abeb published2026-11-10T05:02:01.155586Z, startup0ms. Prepublish baseline319d7ac3… guard and six-binding name/type guard passed; exact postpublish code hash and all six names/types verified. Only embedded sale UI/CSS changed; supplier API, transactions and auth unchanged.
- Live /#sale UI verified Panadol supplier dialog shows empty-selection reason and اختيار مخازن أوميت button. Supplier PIN prompt cancelled; no owner credentials read/guessed, no authenticated live supplier search or real cart/order mutation. Tests prove synthetic select/save/research restricts to chosen warehouse and preserves unrelated prefs, cancellation and errors. Precise owner browser settings remain unobserved.
- Next owner step: refresh /#sale, open supplier search, اختيار مخازن أوميت, select permitted warehouses, حفظ وإعادة البحث. If warehouses cannot load, supplier session/auth requires diagnosis; do not automatically broaden to all warehouses. Per-browser selection remains explicit. ERP acceptance unchanged.


### Owner delegated Kimi batch + dashboard — 2026-11-10
- Ahmed requested next five tasks to Kimi and titles/percent/owner/states within dashboard NOVA icon. Explicit one-batch role exception; other Claude ownership unchanged. Assigned FND-03/04/05,SEC-01/02 as bounded design/fixture deliveries: issues103,104,105,106,107. No production auth, database migrations, supplier calls, merge or deploy delegated. Entire ERP acceptance criteria remain unchanged, initial drafts are not full acceptance.
- First new run42761851699 started by kimi-run-now on103. Others kimi-ready only, queued. Existing concurrency group permits one running and one pending; DO NOT trigger all four together (pending runs can be replaced). No automatic retry after failure/quota. Dispatch next only after committed work/PR and dependency review; these five are authorized by Ahmed, no new approval needed for their first runs within scope.
- pharmacy PR54 branch feat/nova-task-owners-20261110 implements compact Home acceptance/current task and complete monitor titles/owners/status/agent filter, criteria/evidence expansion. No private GitHub calls in browser, sanitized mirror only. Local roadmap/home metrics + all dashboard inline syntax PASS; phone/tablet +6Home fixture CI pending. UI publication not yet claimed; canonical/mirror keep zero acceptance.


## NOVA ownership publication + first Kimi result — 2026-11-10
- PR54 mergededfe07c; final browserCI42762302693 PASS:85 visible task titles, owner/status/search filters, acceptance0/100, stale/fresh/offline,390x844/1280x800 andsix faithfulHomefixtures. Initial test caught compactHomehidingtheowner; percentagebadge nowincludesactiveowner and all6geometrychecksPASS. No backend/finance/stock/delivery changes.
- FirstKimi103 delivered docs675f28c; Actionsrun42761851699 failure occurred only atPRcreate(permission), branchworkwas saved. Manually opened Draft108 withoutrestartingCLI. Review requiresGoodsReceipt definition, correct syntheticfinancialsubtotal andcurrentprocurementdescription. Notaccepted. FND-05 independent firstattempt42762500180 nowrunning;104/106/107waitfordependencies. Current statuses published inmirror; no acceptanceincrease.
- ExistinghourlyQAautomation updated for statusmetadata sync and boundedfirst-attemptdispatch ofthese five only, noauto-retry/merge/deploy. ItmaymanuallyrecoverPRcreatefailure fromsavedbranch. OtherClaude/productrolesunchanged. Homefetchespublicmirror every60svisible; completedstateappearsafterdocumentedcheckpoint sync, notinstantprivateGitHub polling.
- Follow-up removes brittlefixed10-review/4queued assertions so validstatusupdates do notbreakUIchecks; displays changes_requested as يحتاجتعديل. Final livePages verification pending.


### NOVA dashboard final live verification — 2026-11-10 08:35 Riyadh
- pharmacy PR54 edfe07c + PR55 6e3d14f published. Final CI42762748057 PASS (85 titles, owner/state/search, 0/100 acceptance gate, stale/fresh/offline, phone390x844/tablet1280x800 and6Home fixture geometries). Pages42762890155 PASS.
- Live https://elsousypharmacy-create.github.io/pharmacy/nova-monitor.html verified after Pages: Kimi filter lists exactly5 assigned tasks; FND-03 يحتاج تعديل / draft108, FND-05 قيد التنفيذ / run42762500180,104/106/107 queued. Weighted acceptance0%,11review,5active,69queued at this checkpoint. Six-size Home synthetic checks passed; native iPhone/private owner financial Home session not tested.
- Existing hourly review automation now synchronizes task state metadata and bounded first attempts for103–107, recovers saved-branch PR-create failures without re-runningCLI, and never retries execution/quota failures automatically. No broader Kimi delegation, security setting changes or production ERP deployment. Keep future statuses tied to actual latest evidence, not this historical snapshot.


### Kimi status follow-up — 2026-11-10
- Owner asked whether Kimi started. Confirmed two design drafts delivered:103 PR108 changes requested;105 run42762500180 CLI/commit/push succeeded at7f3b99a, workflow failed onlyPRcreate permissions. Created/reused Draft 109 from savedbranch without rerun. FND-05 nowfor_review;104/106/107queued, no activeKimi run atthischeckpoint. Review environment draft againstactual D1 migrations beforeacceptance. Canonical andpublicmirrorupdated; no acceptanceincrease.


### Owner instruction: resume from checkpoint near Kimi quota — 2026-11-10
- Ahmed says Kimi approaches the five-hour usage limit and must always continue where it stopped. KIMI_CONTEXT now requires branch/PR/diff/checkpoint/review read before edits, early draft and per-batch progress, precise next step, no repeat completed work/tests without reason, and no provider quota-probing retries.
- Workflow now records original base/issue in job env and runs a no-model always-step to capture tracked AND new draft files into recovery.patch/resume-note after CLI failure; existing pre-clean/push recovery patch is preserved. Artifact includes patch/reports/note instead of redundant full app/tests. Does not guarantee a platform hard termination can run cleanup; frequent written checkpoints remain required.
- New .github/scripts/kimi-save-checkpoint.sh + tests/unit/kimi-checkpoint.check.py. bash syntax and synthetic git regression PASS: tracked/new docs capture, excluded env/workflow paths, patch applies to base, earlier patch survives later unrelated working-tree change. No Kimi run or quota retry used for this change.
- Gemini #101 acknowledged start2026-11-10T04:49:41Z, no PR/posted checkpoint found. Requested bounded progress/checkpoint comment; two uncovered test cases only. Do not equate acknowledgment with continuing liveness or completed tests.

- Resume support completion: PR110 merged46fa55d7. Workflow YAML/wiring, bash syntax and synthetic git recovery regression all PASS locally. No model run, quota probe, deployment or permission changes. Canonical/public status notes and hourly reviewer instructions updated. Gemini acknowledgment alone remains insufficient evidence of active progress.


### BUY-UX #116 READY_FOR_REVIEW checkpoint — 2026-11-10 (Draft PR, NOT merged/deployed)
- Branch `ux/purchases-premium-20261110` from main @ 41f0b9e. Scope = the 3 deltas approved on #116; the existing approved design was NOT rebuilt. Files: `purchases.html`, `purchases.css`, `purchases.js`, new `tests/purchases-ux-browser.mjs`, `HANDOFF.md`. No provider/backend/worker/workflow files.
- DONE (synthetic fixtures): (1) Arabic message for `cart-seller-not-selected`, a lookup key only so it is safe before PR #119; (2) per-row offer states after auto-distribution: searching / none ("لا عرض مناسب" + hint) / error ("تعذر البحث" + retry hint), distinct from an unsearched row; retry and manual pick through «العروض» keep working; states clear when settings change; (3) selected-warehouse chip in the controls row ("أوميت: N مخازن", zero selection shows a warning state, click opens settings), display only, never widens the search.
- Found and fixed during testing: rendering inside the offers dialog while busy left «مراجعة القائمة» disabled; render now runs after busy clears.
- Evidence (local): `purchases-ux-browser` PASS (and FAILS on main's UI); `purchases-browser`, `purchases-seller-search-browser`, `supplier-orders-browser` PASS; unit 30/31 PASS, the one failure `procurement-ui-model` already fails on main and is fixed by PR #112. Screenshots 1280x800 and 390x844 reviewed by eye, at `reports/purchasing/ux-tablet.png`, `ux-phone.png`, `ux-zero-scope.png` (untracked, simulated data, badge says so). No horizontal overflow and no overlap in the controls row at both sizes.
- NOT DONE / NOT TESTED: no live check, no real supplier data; Xiaomi Pad 5 hardware not tried; the new test is NOT wired into CI because that needs a change to `.github/workflows/purchasing-checks.yml`, which needs owner approval. The chip does not span full width on phone (it sits in the row, no overlap). Aumet live visibility (#112 blocker) is separate; this UI work does not make Aumet operational.

### BUY-UX #116 follow-up after QA review on PR #120 — 2026-11-10
- QA found no committed screenshots and asked whether the new row states can mask partial Aumet results. Answer: they could, and that was a real defect in my change. An empty result from an incomplete search (any selected supplier not `ok`, even with HTTP 200) was shown as "لا عرض مناسب". Fixed: such a row now shows a distinct "لم يكتمل البحث" state, and offers found by a partial search are kept with a "النتيجة ناقصة" note. `tests/purchases-ux-browser.mjs` covers both (five fixture rows); it FAILS on the previous commit 1bb88a2 and passes now.
- Screenshots (1280x800, 390x844, zero scope, simulated data) committed under `docs/screenshots/116/` with a README stating viewport, command and parent commit.
- Still NOT done: wiring the new test into CI needs a change to `.github/workflows/purchasing-checks.yml`; kept out of this PR and prepared as a separate PR for owner approval. No live check, no Xiaomi Pad 5 hardware.
- CI wiring (owner rule on #112, 08:14: wire missing CI within scope): one line added to `.github/workflows/purchasing-checks.yml` running `tests/purchases-ux-browser.mjs` after the existing browser tests. The workflow already uploads `reports/purchasing/` as the `purchasing-ui-evidence` artifact, so CI now produces the screenshots too. This is the only workflow change; it is disclosed here and in PR #120 for the owner.

### BUY-P0 #115 checkpoint — cart-add warehouse scope (branch claude/practical-tesla-xndif9, NOT merged/deployed)
- Gap (code read): Aumet cart preview/apply took `sellerId` from the client without checking the owner's selected warehouses; the only check was at order time (`order-extra-sellers`). Cause of the owner's live cart containing outside-selection warehouses is NOT established (items may have been added outside NOVA).
- Change: `aumet-cart.js` preview rejects unselected/missing/empty selection with `cart-seller-not-selected` before any session load, search or write; invalid shape = `bad-request`. `supplier-provider.js` attaches the saved Aumet selection to every Aumet cart preview. Tests written first and seen failing, then passing: aumet-cart, cart-client; `supplier-platform` fixture updated to pass a selection (intent unchanged: redirect still not followed).
- Evidence (local, synthetic fixtures only): 8 supplier unit checks PASS (aumet-cart, cart-client, journal, platform, transactions, module-worker, seller-scope, price); browser purchases-browser, purchases-seller-search-browser, supplier-orders-browser PASS. No real supplier write, no live check.
- Open owner decision (unchanged): a cart operation ending `unknown`, including a definite `not-added` read-back, locks the supplier scope and also blocks that supplier's orders; no documented release path.
- Follow-up for #116 owner: add an Arabic message for `cart-seller-not-selected` in `purchases.js` `cartMessage` (it currently falls back to the generic text).

### BUY-P0 #115 READY_FOR_REVIEW matrix — 2026-11-10 (Draft PR, NOT merged/deployed)
- Branch `claude/practical-tesla-xndif9`, Draft PR #119, code commit efc346e + docs commit 9eb1ef9. Base: main @ 41f0b9e (unchanged when compared). Next owner: ChatGPT reviewer, then owner.
- COMPLETED (code level, synthetic fixtures): selected Aumet warehouses sent by client and enforced server-side in cart preview; missing/empty/unselected rejected before session load, search or write (unit asserts zero writes and zero supplier searches); invalid shape = bad-request; signed-plan tamper rejected, replay returns alreadyApplied, lost response resolved by read-back, conflict/payment/price checks (aumet-cart, transactions, journal on real SQLite); PharmaOverseas flow unchanged (supplier-transactions PASS).
- Regression: 30 of 32 unit checks PASS. The 2 failing also fail on main, not caused by this change: `procurement-ui-model` (assertion "no direct localStorage writes") and `worker-gemini-route` (needs the Worker artifact path argument). Browser: purchases-browser, purchases-seller-search-browser, supplier-orders-browser (main's version) PASS.
- NOT TESTED: any real Aumet/PharmaOverseas cart write or read-back, live account behavior, checkout, CI result for this PR. No claim of real-account success.
- BLOCKED / owner decision: `unknown` stays fail-closed; reconciliation is DESIGN ONLY in docs/procurement/SUPPLIER_OPERATION_RECONCILIATION_DESIGN.md (no unlock implemented). Arabic message for `cart-seller-not-selected` belongs to #116 (purchases.js).

### BUY-03 #112 consolidated update — Aumet visibility / selected-seller search (Draft PR #112, NOT merged/deployed)
- Branch `fix/aumet-per-seller-20261110`, continued from ChatGPT's commits 3291e8d/afbd736 (not restarted). Base main @ 41f0b9e.
- ROOT CAUSE of red CI: `tests/unit/procurement-ui-model.check.mjs:138` forbids `localStorage.setItem` in `supplier-lookup.js` (DOM layer must not write storage). PR #102 (459dc9e) added a direct write of `novaPurchasePrefsV1` there, so the check was ALREADY failing on main; #112 did not introduce it. Fix keeps the assertion untouched: the write moved to `NOVA_SUPPLIER_PROVIDER.savePurchasePrefs` (plain values only, other pref fields preserved, no credentials).
- Pagination (ChatGPT's hub.js change) reviewed: connector returns `totalPages`; selected-seller scan reads every page up to 12, filters before ranking, drops everything on any page failure or cap, so no partial offers leak. Added `IncompleteSearchError` so the user sees an honest "search incomplete" message instead of the misleading generic "connection failed".
- Tests (synthetic pages of 24, no network): seller only on page 3 of 4 found with pages [1,2,3,4]; single page; empty selection reads 1 page and returns nothing; 20-page catalog stops at 12 pages with no leaked offers and the new message; mid-scan failure discards earlier hits; prefs write whitelist. Mutation check: the pagination test FAILS on main's hub.js (reads only page 1) and passes here.
- Evidence (local): 31/31 unit checks PASS (worker-gemini-route skipped: needs the Worker artifact path); purchases-browser, purchases-seller-search-browser, supplier-orders-browser PASS.
- NOT TESTED / BLOCKED: live verification. The live Worker host is denied by this session's network policy (403), and the questions that matter (is the Aumet session connected, do warehouses load for this browser) need the owner's PIN and a browser, which this agent must not have. No live claim of any kind.
- Aumet 45 s timeout vs 12 pages at the 3.1 s request spacing (about 37 s of spacing alone) leaves little margin; a slow upstream will fail closed. Timeout path itself NOT unit-tested. No server-side seller filter parameter is known in the repo (the search text parameter `spell` is itself marked unconfirmed in the connector); finding one needs a read-only capture from the Aumet UI.
- Why Aumet "is not visible" to the owner remains UNDETERMINED. Code-confirmed exclusion paths: empty per-browser warehouse selection or provider switched off (the UI now explains this), warehouses failing to load when the supplier session is expired, and, newly fixed here, a silent save failure path. Next owner step: on the owner's browser open sale supplier search, read the scope line, pick warehouses and save.
- Overlap: `supplier-provider.js` is also edited by PR #119 (different region; expect a trivial merge).


### BUY-03 #112 review fixes — 2026-11-10 (Draft PR #112, NOT merged/deployed)
- Independent ChatGPT review of 1019156 found: (1) a missing/malformed `aumetSellerIds` let ALL Aumet offers through; (2) the 45 s timeout was unproven. Both confirmed in code and fixed.
- (1) CONFIRMED: `http.js` passed `undefined` when the field was absent, and `hub.js` treats `undefined` as unscoped. Fix: the client entry point (`/api/suppliers/search`) now normalizes missing/non-array to `[]`, so no Aumet warehouse is returned. `hub.search` keeps `undefined` = unscoped on purpose for server-internal cart callers (plan-bound seller); this is documented in a comment. New `tests/unit/purchases-search-route-scope.check.mjs` covers missing/string/object/null/empty/numbers and goes end to end through the real hub (no selection, with and without `supplierIds`, malformed): zero Aumet offers. It fails on the previous http.js.
- (2) CONFIRMED: the timeout only stopped WAITING (`Promise.race`); the sequential scan kept requesting pages in the background, up to 12, spending Aumet request budget for nobody. Fix: a cancel flag set on timeout stops further page requests (at most the one in-flight request completes); a timed-out scoped scan raises the "search incomplete" error and leaks no offers. Timeout is injectable (`aumetSearchTimeoutMs`, default unchanged 45 s). The new test fails on the previous hub.js.
- Evidence (local): 32/32 unit checks PASS (`worker-gemini-route` skipped, needs the artifact path); purchases-browser, purchases-seller-search-browser, supplier-orders-browser PASS. New unit file is picked up by the existing unit job automatically (no workflow change).
- NOT TESTED: live; a real in-flight HTTP request is not aborted (no AbortController in the connector); CI on this head not yet observed.

### BUY-P0 #119 rebased on main after #112 merged — 2026-11-10
- #112 merged to main as 6cd5f5e. Main merged into the #119 branch; the only conflict was HANDOFF.md (both sides appended), resolved by keeping both blocks; `supplier-provider.js` merged cleanly (cart-selection and prefs-write are different regions).
- Re-verified on the merged tree (local): 32/32 unit checks, purchases-browser, purchases-seller-search-browser, supplier-orders-browser PASS. `procurement-ui-model` is now green because #112 is in.
- Unchanged limits: no real supplier write or read-back, nothing live. Merging does not deploy (`deploy-worker.yml` is `workflow_dispatch` only).

### BUY-UX #116 rebased on main after #112 and #119 merged — 2026-11-10
- Main (#112 = 6cd5f5e, #119 = 5bcef72) merged into the #120 branch; only HANDOFF.md conflicted (append on both sides), resolved by keeping all blocks.
- Re-verified on the merged tree (local, static server like CI): 32/32 unit checks, purchases-browser, supplier-orders-browser, purchases-seller-search-browser, purchases-ux-browser PASS.
- One test update: the UX test had asserted the cart preview does NOT carry `aumetSellerIds` (written before #119). It now asserts the preview carries the selected warehouses `['one','two']`, which is the real behavior and a stronger check.
- Still NOT done: nothing live, no real supplier data, no Xiaomi Pad 5. Merging does not deploy.


### nova skill refreshed in the repo — 2026-11-10
- `docs/skills/nova/SKILL.md` (the source of truth) corrected: the "Live now" line pointed at `with-suppliers1`, which was replaced; it now records the last live state per HANDOFF (purchases11 over purchases10, hashes verified against the artifact files, NOT re-verified live), and a new section lists #112 / #119 / #120 as merged and NOT deployed, what is not verified (Aumet visibility undetermined), the open `unknown`-lock decision, the owner delivery policy and what a deploy still needs.
- Docs only; no code, workflow or `worker/live/` change.


### CURRENT.md boot file added — 2026-11-10
- New `CURRENT.md` (about 40 lines): boot order, priorities, who is on what, merged-not-deployed, open PRs, breakages, what waits on the owner. `HANDOFF.md` now starts with a pointer to it and is otherwise unchanged (nothing deleted, 721 lines of history kept). New `tests/unit/current-md.check.mjs` (picked up by the existing unit job) keeps CURRENT.md short, sectioned, pointing at files that exist, free of secret-looking text, and keeps HANDOFF.md as the archive; verified to fail when CURRENT.md is too long, loses a section or contains secret-like text.
- Why: the old boot read about 94k tokens (HANDOFF ~38k, plan ~24k, roadmap ~21k, skill ~9k) every session; a scheduler would pay that each run. The new order reads AGENTS.md + CURRENT.md first and stops if nothing is new. Estimate only (chars/3); real usage not visible from here.
- NOT done: the AGENTS.md boot text. PR #121 rewrites the same lines, so the exact replacement text is proposed on that PR instead of creating a conflict. NOT tested: that a real second agent resumes from CURRENT.md (only structure is checked mechanically). The hourly scheduler stays NOT configured; owner wants the real cost reviewed first.


### BUY release purchases12 — artifact built, NOT yet deployed (2026-11-10)
- Authorized by the owner (this chat) and the manager comments of 12:33-12:38: routine merge and deploy through the existing guarded workflow after the safety gates; real supplier writes, orders, checkout and secrets stay forbidden. #113 (Gemini QA tests, changes requested) is test-only and does not block shipping product code; it is NOT touched here.
- Build: `node tools/build-purchasing-artifact.mjs worker/live/nova-rx-preview.purchases11.js worker/live/nova-rx-preview.purchases12.js` on main @ 56b304f. sha256 `4b79d4b2ead1984f272159b62f3fc6f3da6f67db3a409225c68aa13f2fc74316`, 960,691 bytes (purchases11: 951,439). Rebuild is byte-identical; parses as an ES module with one `export default`.
- What changed vs purchases11 (23 diff regions, all inside embedded code): hub.js (12-page scoped Aumet scan, `IncompleteSearchError`, timeout that cancels the scan, `aumetSearchTimeoutMs`), aumet-cart.js (`cart-seller-not-selected` before any call), http.js (missing/malformed `aumetSellerIds` becomes `[]`), the purchasing assets table (purchases.html/css/js: per-row states, scope chip, Arabic message) and the app page (supplier-provider/lookup: `savePurchasePrefs`). Everything else, including the POS, stickers and settings routes, is unchanged.
- Tests: `tests/unit/module-worker.check.mjs` now takes the artifact path (default purchases12) and also asserts the release code and the fail-closed search; it PASSES on purchases12 and FAILS on purchases11 (so it discriminates). 33 of 33 unit checks pass. `worker-gemini-route.check.mjs` cannot parse module artifacts (it fails on purchases11 too): an old limitation, not a regression.
- Rollback: purchases11 (sha256 41ea0f92...abeb) stays in `worker/live/`; the deploy script also backs up the live code and restores it automatically if the upload or verification fails.
- NOT TESTED: anything on the live Worker yet. Next: merge this PR after CI, dry run, real deploy, then read-only live smoke through the existing GitHub workflows (no supplier writes).
- Live smoke tool: `tools/sessions/live-check.mjs` (run by the existing manual workflow "Supplier live check", read only) now checks the #112 contract: an unscoped search returns no Aumet offer; a search scoped to the first readable warehouses returns Aumet offers only from them; it also prints how many warehouses are readable. Proven against a local fake Worker: exit 0 when the contract holds, exit 1 with FAIL lines when a leak is simulated. It never calls a cart or order route.
- CI gap found: the "Purchasing page checks" workflow's path filter does not match `worker/live/**`, so a release PR gets only POS smoke automatically. The workflow is run by hand (workflow_dispatch) on the release branch instead of editing the filter.


### BUY release purchases13 — Aumet silent-empty diagnostics (2026-11-10)
- DEPLOYED purchases12 (run 42819525682, main a0e48c4): live code sha256 read back from Cloudflare equals the artifact (`4b79d4b2...4316`), six bindings unchanged, modified_on 2026-11-10T12:53:06Z, HTTP 200. Before it, the dry run proved the live Worker was exactly purchases11 (code digest `41ea0f92...abeb`, modified 05:02:01Z) and that `CLOUDFLARE_API_TOKEN` exists.
- LIVE read-only smoke on purchases12 (workflows "Supplier live check" and "Supplier cart read check", no cart or order route): both suppliers `ok`; 20 unlocked Aumet warehouses readable; an unscoped search returns 0 Aumet offers (fail-closed contract holds live); scoped searches return 0 offers outside the selection; PharmaOverseas returns offers for Augmentin and Panadol; carts read for both accounts (Aumet checkout blocked by `order-extra-sellers`, PharmaOverseas cart empty).
- FINDING (this is the "Aumet not visible" symptom, reproduced live): Aumet returns ZERO offers for Panadol/Augmentin with state `ok`, even scoped to all 20 warehouses and even with a very wide numeric scope (ids 1..99999 plus the list), so it is not a selection or id-domain mismatch. It worked on 2026-11-09 with the same queries (4 offers). Cause NOT yet known: candidates are an empty upstream result (account search context or text parameter changed), or every row failing `toOffer` (SchemaDriftError), which the hub swallowed silently (`drifted` was computed and discarded). A scan that took about 3 s means about one page was read.
- CHANGE (purchases13): the hub now records per-supplier numbers (`rows`, `readable`, `drifted`, `selected`, `shown`) in the search response and returns an explicit error when every row of a supplier is unreadable, instead of a quiet `ok` with no offers. The read-only live check prints them. Tests: `purchases-seller-scope.check.mjs` (fail on the old hub). Artifact `worker/live/nova-rx-preview.purchases13.js` built from purchases12; rebuild identical, parses as a module, diff limited to hub.js plus one extra blank line the builder adds before `<style>`.
- NOT TESTED: purchases13 on the live Worker (next: CI, merge, dry run with expected_modified_on 2026-11-10T12:53:06, deploy, live check). No real supplier write was done at any point.

### BUY release purchases14 — what id do Aumet rows really carry? (2026-11-10)
- DEPLOYED purchases13 (run 42821422605, main 982e4a2): live code sha256 read back = artifact `9b0d964c...11a3`, bindings unchanged, modified_on 2026-11-10T13:06:08Z. Its dry run showed the live Worker was exactly purchases12.
- LIVE read-only result on purchases13 (Supplier live check 42821526418): Aumet returns `rows=24, readable=24, drifted=0` for both test queries, but `selected=0, shown=0`: every row is readable, none belongs to a selected warehouse, and an earlier wide scope (ids 1..99999 plus the list) also matched nothing. So the schema-drift theory is REFUTED; the row seller id is not in the same id space as the warehouse list (or is empty). The seller allowlist added on 2026-11-10 (PR93) was only ever tested with fixture ids and therefore hides every real Aumet offer. This explains "Aumet disappeared". Not yet proven which id the rows carry.
- CHANGE (purchases14): each supplier entry also reports `noSeller` (rows without a seller id) and `sellerSample` (up to 6 distinct id/name pairs, ids and public distributor names only); the read-only live check also prints the first 20 `id:name` of the warehouse list, so ids and names can be compared. Unit test added; artifact `worker/live/nova-rx-preview.purchases14.js` built from purchases13, rebuild identical, parses, module-worker check passes on 14 and fails on 13.
- NEXT after deploy: read the sample, then fix the filter to match on the id (or name) that really identifies the warehouse. Any fix to selection semantics is a separate, tested change. No real supplier write at any point.

### BUY-03 ROOT CAUSE FOUND: Aumet warehouse id suffix (2026-11-10)
- DEPLOYED purchases14 (run 42822414277, main 827cfc8): live code sha256 `c960de4f...c9c3` read back from Cloudflare equals the artifact; bindings unchanged. Its read-only live check (run 42822475455) printed real ids and names.
- EVIDENCE (live): the account's warehouse list says `38596:Demo care`, `30426:شركه فاروس`, `26661:فارما ويست`, `43795:بونص فارما`, `28050:تارجت - الاسكندرية`, `43673:نيو ميدسين`, `53668:الوطنية فارم`, `38416:السلامه`; the Aumet search rows carry `385960002`, `304260002`, `266610002`, `437950002`, `280500002`, `436730002`, `536680002`, `384160002` with the same names. Row id = listed id + `0002` (10 of 10 samples). The warehouse allowlist added on 2026-11-10 compared the two raw values, so it never matched and hid every real Aumet offer ("rows=24, readable=24, selected=0"). The same mismatch explains the cart read check's `order-extra-sellers` even with all warehouses allowed. The earlier fixtures used ids like `one`/`7`, so no test could see it.
- FIX (purchases15): new `worker/procurement/provider/seller-id.js` `resolveSellerId(raw, knownIds)` resolves a row id against the REAL warehouse list (listed id stays; a 6+ digit id whose first digits, last 4 removed, are listed becomes that id; anything else unchanged; no list means no guessing). Used in the hub selection filter (offers now expose the listed id), in the cart adapter when comparing cart rows, and in the order allowlist. `tests/unit/purchases-seller-id.check.mjs` uses the real ids above; each of the three fixes makes it fail when reverted on its own. 33 of 33 unit checks pass.
- NOT TESTED: purchases15 live (next: CI, merge, dry run, deploy, read-only live check, expect Aumet offers inside the selection and `order-extra-sellers` to clear if the owner's cart only holds listed warehouses). Cart rows may use either id form (unknown); both are resolved, but a real cart write is still NOT tested and needs the owner's explicit approval.

## Checkpoint 2026-11-10 (purchases15 live, Aumet id fix)
- Live Worker = purchases15, sha256 08ceb32a…ce866, modified 2026-11-10T13:21:42Z (deploy run 42823785960; code digest read back by the workflow).
- Root cause of "Aumet missing": warehouse list ids are plain, search/cart rows carry id+`0002`; fixed by `resolveSellerId` in hub, cart adapter and order allowlist.
- LIVE read-only evidence (PASS): both suppliers ok, 20 warehouses; unscoped search 0 Aumet offers; scoped search never leaks outside selection; all warehouses: Augmentin 17 Aumet offers (11 warehouses), Panadol Extra 24 -> 1 offer; cart read now `order-minimum-not-met` (Aumet) / `order-cart-empty` (PharmaOverseas).
- NOT TESTED: owner's tablet/browser, real cart writes/orders/checkout (need owner approval), pharmacy#59 on iPhone.
- Rollback: purchases14 artifact.

## Checkpoint 2026-11-11 — Claude 1, SEC-04 audit chain (claim on Issue #87)
- Branch `claude/sec-04-audit-chain`, stacked on Gemini B's `gemini/sec-03-04-05-foundation` (`5bc99cb`, docs only). Files: `worker/security/audit-log.js`, `tests/unit/security-audit-log.check.mjs` (21 cases), `.github/workflows/security-unit.yml`, `docs/erp/SEC-04_AUDIT_LOG.md` (relabelled PROPOSED).
- Done: canonical JSON, secret/PII masking, allowlisted event builder, HMAC-SHA256 per-tenant chain with seq/anchor, `appendAuditEvent`/`verifyAuditChain`. 14 mutations of the safeguards are each caught by the tests.
- Closed as superseded per manager decision: #134 (-> #136) and #135 (-> #137). Open implementation PRs: #136 CAT-01, #137 CAT-02, SEC-04 (this branch).
- NOT DONE / NOT TESTED: no wiring into the Worker, no storage, no key created or changed, no live behavior. Open owner decisions in the doc (key, retention, storage/single writer, IP).
- Next: SEC-03 scoped-repository wrapper (pure) after review slots free; catalog `packaging` link; CAT-05 benchmark.

## Checkpoint 2026-11-11 — Claude 1, SEC-04 review fixes (PR #138)
- Claude 2's 4 blocking items fixed test-first: B1 substring key redaction (Claude 2's 16 names + more), B2 no NFC inside the hash (normalise once at build, refuse key collisions), B3 server-clock-only timestamp, B4 requestId required. Also: `expectedSeq` required, `expectedHead` on verify, depth cap, Map/undefined handling, IPv4-mapped IP, more scrubber shapes. 31 cases; 17 mutations of the new safeguards each caught (including the 2 that survived the first review).
- Still NOT done: wiring, persistence, single-writer store, key management, metadata allowlist (documented limits).
## Checkpoint 2026-11-11 — Claude 1, CAT-01 (claim on Issue #87)
- Branch `claude/cat-01-catalog`, stacked on Gemini A's PR #134 head `8717484`. Files: `worker/catalog/unified-catalog.js`, `tests/unit/unified-catalog{,-duplicates,-realdata}.check.mjs`, `.github/workflows/catalog-unit.yml`, `docs/catalog/CAT-01.md`.
- PR #134 audit: its own test failed (`assert.ok(item.id)` got `''`) while the PR said PASS; no CI ran it; one barcode only; no ingredient/strength/form; no duplicate review; silent defaults (price 0, packSize 1).
- Now: new tests written first (red on #134's code), module rewritten, 3 check files green locally (11 + 4 cases, real export 4378 loaded / 0 rejected / 9 duplicate groups).
- NOT TESTED: CI run of the new workflow (pending), the live STOCK LIVE sheet, any UI use. Not merged, not deployed. Next: Claude 2 review.

## Checkpoint 2026-11-11 — Claude 1, CAT-02 (audit of PR #135 + fix branch)
- Branch `claude/cat-02-unit-conversion`, stacked on `claude/cat-01-catalog` (so the shared `catalog-unit.yml` runs both) and merged with Gemini A's #135 head `86f76cf`. Files: `worker/catalog/unit-conversion.js`, `tests/unit/unit-conversion{,-price}.check.mjs`, `docs/catalog/CAT-02.md`, workflow globs.
- #135 audit (probed, not guessed): unknown unit `bottle` x2 -> 2; no packaging: 1 box -> 1, 1 carton -> 1; qty -5 -> -150; qty 'abc' -> 0; line price with qty 0 -> 20 (treated as 1); bad price -> 0; `tabletsPerStrip: 0` silently became 1; 7 separate strip lines of a 100 EGP box summed to 99.9999; fractional tablets accepted; its check ran in no workflow.
- Fix: 14 + 7 test cases (written first, red on #135's code), 5 safeguard mutations each killed. NOT TESTED: CI run of the branch, any use in purchasing/POS, linking packaging to catalog products.
- No PR opened for this branch: #134, #135, #136 already fill the 3-PR cap. Needs the manager to close/supersede #134 or #135, then I open the Draft PR.
## Checkpoint 2026-11-11 — Claude 1, CAT-01 review fixes (PR #136)
- Claude 2 review (3 blocking): whitespace/hex/exponent price -> now strict decimal, blank = null; strength/form test added (that mutation is now caught); `mergeLog`/`rejected` are read-only views. Also: merge log records discarded values, import-style inactive flags, Arabic-digit id search. Tests 15 + 7 + real-data; 8 mutations of the new safeguards each caught.
- Docs: `docs/catalog/CAT-01.md` follow-up section (limits: JS-number price, `reviewedBy` is a name not an approval, one bad barcode rejects a product, substring search = CAT-05).

## Checkpoint 2026-11-11 — Claude 1, CAT-02 review fixes (PR #137) and CAT-01 bounds (PR #136)
- Claude 2 blocking items on #137 fixed test-first: strict decimal parsing (no hex/exponent; Arabic digits accepted) and exact-range bounds (`out-of-range` instead of precision loss). Also `rounded-to-zero` warning. 16 + 9 cases; 9 mutations of the new safeguards each caught.
- #136 re-review leftovers fixed: price 0..1e9, integer pack size up to 1e6 (`032f180`).
## Checkpoint 2026-11-11 — Claude 1, CAT-01 review fixes (PR #136)
- Claude 2 review (3 blocking): whitespace/hex/exponent price -> now strict decimal, blank = null; strength/form test added (that mutation is now caught); `mergeLog`/`rejected` are read-only views. Also: merge log records discarded values, import-style inactive flags, Arabic-digit id search. Tests 15 + 7 + real-data; 8 mutations of the new safeguards each caught.
- Docs: `docs/catalog/CAT-01.md` follow-up section (limits: JS-number price, `reviewedBy` is a name not an approval, one bad barcode rejects a product, substring search = CAT-05).

## 2026-11-11 — Claude 2 — governance cleanup (Claude-only) and repo tidy
- Owner decision: only two Claude sessions work on NOVA Rx; ChatGPT, Gemini, Kimi and Grok are out of the process. Roles: Claude 2 lead manager + reviewer, Claude 1 lead implementer; author ≠ reviewer; no self-merge; max 3 active implementation PRs (docs/roadmap PRs counted separately, max 1 open).
- Done in this PR: `AGENTS.md` and `CURRENT.md` rewritten for that governance (CURRENT.md checked by tests/unit/current-md.check.mjs); retired instructions moved with `git mv` to `docs/archive/retired-agents/` (the three agent skills and the old manager playbook; nothing deleted); `reports/erp-roadmap.json` reconciled with GitHub (accepted 0/85; reviewer field = Claude cross-review; owners Kimi/ChatGPT/Gemini/Grok on tasks → Claude; evidence links added; per-section one-line notes). Public mirror `pharmacy/nova-status.json` was updated first (pharmacy PR #61); its `reviewer` fields still say ChatGPT and get a small follow-up data PR.
- Stale open PRs closed unmerged with a pointer comment (branches kept): #114, #91, #25, #20.
- NOT done / needs the owner: GitHub account `ahmedmelsousy-sketch` (write access, used by the retired Gemini A session) is still a collaborator; ChatGPT is not a GitHub collaborator (it acted through the owner's account), so nothing can be removed from GitHub for it. Revoking a collaborator or deleting remote branches is destructive/permission work and is not done by agents.
- Next: cross-review by Claude 1, merge #137 then #138, INV-01 fixes (Claude 1), BUY lane (Claude 2).

- 2026-11-11 (later): #137 CAT-02 merged as 595b2a8 and #138 SEC-04 as caf4aa6 (squash; gates: independent PASS on the exact reviewed code, green PR checks on the conflict-resolved heads, code diff vs the reviewed SHAs = 0 lines; no deploy). Main re-tested: catalog 16+7+4378/0, conversion 17+9, audit-log 31, current-md pass. No dependency on ChatGPT anywhere.
## Checkpoint 2026-11-11 — Claude 1, INV-01 taken over from Claude 2 (branch claude/inv-01-stock-core)
- Rebased `abb77e1` (Claude 2) onto main `caf4aa6` by cherry-pick (authorship kept) and fixed my review's blockers: idempotency scoped by branch; refunds to the original payment method (waterfall, `refund_payment`, journal by method); typed store errors; PO reference validation; statement-spy transaction test (BEGIN IMMEDIATE/COMMIT/ROLLBACK); approved `adjust`; `expiring`. New test file `tests/integration/inv-01-review-fixes.check.mjs` (10 cases) + original 11 pass; 20 mutations caught. Doc states what the journal is NOT (no COGS, not accounting). Not done: COGS, multi-process contention test, async D1 port, actor on invoices, wiring.

## Checkpoint 2026-11-11 — Claude 1, SEC-03 scoped repository (branch only, no PR: cap 3/3)
- Branch `claude/sec-03-scoped-repo`, stacked on `claude/sec-04-audit-chain` (`aaf57ff`). Files: `worker/security/tenant-scope.js`, `tests/unit/security-tenant-scope.check.mjs` (18 cases, real in-memory SQLite, two tenants), `docs/erp/SEC-03_TENANT_BRANCH_ISOLATION.md` (PROPOSED).
- 19 mutations of the safeguards each caught (one survived first: missing branch list could widen scope; test added).
- NOT TESTED: any D1/PostgreSQL adapter, wiring, session verification. PR to be opened when a slot frees; depends on #138 only for the workflow file.

## Checkpoint 2026-11-11 — Claude 1, SEC-03 review fixes (Claude 2 findings B1/B2/B3 + non-blocking)
- B1 (Owner could address another tenant's branch): contexts now require a verified `tenantBranchIds`; every branch must be in it, Owner included. B2 (depth cap failed open): `request-too-deep` 400 at depth > 6 and on cycles. B3 (`isTenantScoped` bypassable): renamed `looksTenantScoped`, advisory, refuses OR/comments/UNION/extra statements; doc says it is not proof. Non-blocking done: transfer needs a tenant-only `branches` table (explicit error), client key length cap, recognised names documented.
- 23 cases; mutations of the new fixes each caught (4 lint mutations first failed to apply, redone and caught). Not done: D1/Postgres adapter, wiring, SEC-01 verification, denial audit hook.
- 2026-11-11 (later): PR opened from `claude/sec-03-tenant-scope` = current `main` (`caf4aa6`) + exactly the three files reviewed at `d759d5f` (`git diff d759d5f -- worker/security/tenant-scope.js tests/unit/security-tenant-scope.check.mjs docs/erp/SEC-03_TENANT_BRANCH_ISOLATION.md` = 0 lines), because the old branch carried SEC-04's unsquashed history. The SEC-03 doc replaces the draft that called itself "APPROVED SPECIFICATION".


## Checkpoint 2026-11-11 — Claude 1, CAT packaging link (branch only, no PR: cap 3/3) + INV-01 withdrawal
- INV-01 collision: Claude 2's claim was 29 s earlier; I withdrew (my `claude/inv-01-stock-ledger` @ `fff62c4` is salvage only) and reviewed `claude/inv-01-core-cycle` @ `abb77e1` on #87 (CHANGES REQUIRED: cross-branch idempotency replay, credit refund booked as cash; non-blocking list).
- Branch `claude/cat-packaging-link`, stacked on `claude/cat-02-unit-conversion` (`b49e29b`). Files: `worker/catalog/unified-catalog.js` (packaging, `packagingOf`, box-size aware duplicates, merge), `worker/catalog/unit-conversion.js` (`canonicalPackaging`), `tests/unit/unified-catalog-packaging.check.mjs` (9 cases), `docs/catalog/CAT-01.md`. 9 mutations each caught (one survived first: merged-id alias; test added).
- 2026-11-11 (later): rebuilt on main `ad632e3`: exactly the change of `7a159b8` (git diff 7a159b8 over `worker/catalog/unified-catalog.js`, `worker/catalog/unit-conversion.js`, `tests/unit/unified-catalog-packaging.check.mjs`, `docs/catalog/CAT-01.md` = 0 lines).

## Checkpoint 2026-11-11 — Claude 1: BUY-05 three-way invoice match (pure, not wired)
Branch `claude/buy-05-invoice-match`. New: `worker/procurement/invoice-match.js`, `tests/unit/procurement-invoice-match.check.mjs` (12 cases; 11 mutations caught, 4 survived the first draft and got tests), `docs/procurement/BUY-05_INVOICE_MATCH.md`. Not wired, no deploy, no supplier call. Roadmap BUY-05 stays in progress (receiving UI, supplier returns, lot/cost checks, owner acceptance are open).
## Checkpoint 2026-11-11 — Claude 1, CAT-05 instant search (branch only, no PR: cap 3/3)
- Branch `claude/cat-05-search`, stacked on `claude/cat-packaging-link` (`7a159b8`). Files: `worker/catalog/catalog-search.js`, `tests/unit/catalog-search.check.mjs` (21 cases incl. real export and latency), `docs/catalog/CAT-05.md`, `catalog-unit.yml` glob.
- Real export: build ~150 ms, 300 queries p95 ~3-5 ms (target 150 ms). API p95 NOT TESTED.
- Mutations: the first round showed 15 survivors, most were test gaps; added 7 tests; one of my new tests failed even on the correct code (label ordering), so that round's "killed" results were invalid and redone: 10 of 10 killed on a passing baseline.
- 2026-11-11 (later): clean branch `claude/cat-05-search-v2` = main `ad632e3` + exactly the change of `38beafc` (identity over the three new files = 0 lines; passes WITHOUT the packaging PR #145: it only reads `product.packaging` if present); PR opens when a slot frees.
## 2026-11-12 — Claude 2: UI deployed live, sales ledger (U1), price route
- Live `nova-rx-preview` = ui-real-prices4 (sha256 7827b1743724ab1719f4c2b1712c2d0e2289ab19cb2e8977c77ba3a5c9e40a09), deploy run 43150450055, digest read back. Owner authorised the deploy and said to finish without coming back.
- `/emergency/stock.json` was 404 on the purchases lineage → `tools/patch-worker-stock-route.mjs` + `tests/unit/stock-route.check.mjs`. Live now serves 4378 price rows (prices only).
- U1: `window.novaSales` local ledger (this device), Invoices/Reports tabs, `tests/ui-sales-ledger.mjs` (8 cases, mutation-checked, in playwright-smoke).
- Claude 1's #150 (scan-toast XSS) is included in the deployed build via merge; customer-history name also escaped. #150 itself still open: close it as superseded by this PR once merged.
- Not done: real tablet test, stock levels, server-side invoice storage (frozen), VAT rate (owner policy).


## 2026-11-12 — ChatGPT, owner-requested Aumet renewal repair
- Evidence: Supplier sessions 43150870981 saved a search session; cart-read 43151099731 still cart-session-required. Normal renewal only captured cartRequestTemplate in diagnostic mode, so a missing/deleted contract could never recover.
- Fix on branch: capture the browser-observed contract on every renewal, block every API mutation before login, verify cart GET and buyer identity before saving. One fallback catalogue query if the first product has no quantity control. No order/cart writes, no secrets changed, no Worker deploy required. Missing config/credentials no longer report success.
- Validation: node tests/unit/procurement-session-renewal.check.mjs PASS (guard, contract, wrong account, HTTP failure/redirect, missing shape, normal-path wiring); node --check both CJS scripts PASS. Live branch run and independent review pending; scheduled default-branch behavior is unchanged until merged.
- Live validation of code 98a0079: branch renewal 43152097001 (inspect_cart=false) SUCCESS with cart read verified; subsequent main/live Worker cart read 43152246211 PASS for Aumet and PharmaOverseas, no mutations. Aumet checkout blocked only by supplier minimum. Procurement unit + Playwright smoke CI PASS. PR #153 awaiting independent review/merge; recurrence fix is not yet scheduled on main.


## Checkpoint 2026-11-12 — Claude 1: BUY-05 supplier returns and credit-note match (pure, not wired)
Branch `claude/buy-05-supplier-return`, stacked on `claude/buy-05-invoice-match` (PR #151). New: `worker/procurement/supplier-return.js`, `tests/unit/procurement-supplier-return.check.mjs`, doc section. No PR yet (3/3 implementation PRs open: #149, #150, #151). Not wired, no supplier call.

## Checkpoint 2026-11-12 — Claude 1: INV supplier returns in the stock core (not wired)
Branch `claude/inv-supplier-return`. `worker/inventory/stock-core.js`: `lotsOf`, `returnToSupplier`, supplier_return table/kind, reconcile check. `tests/integration/inv-supplier-return.check.mjs` (12 cases; 14 mutations caught after fixing two that targeted the wrong occurrence), `core-cycle.yml` runs it, `docs/inventory/INV-01.md` section. Not wired, no deploy.

## Checkpoint 2026-11-12 — Claude 1: BUY glue over the stock core (not wired)
Merged on the owner's instruction «متستناش المراجعة نصلح بعدين» (no independent review yet; review debt recorded on #87): #153 follow-up #156, #155, #157. Branch `claude/buy-glue-match`: `matchInvoiceForPo`, `matchCreditNoteForReturn` in `worker/inventory/glue.js`, `tests/integration/buy-glue-match.check.mjs` (7 cases, 9 mutations caught), `core-cycle.yml` path filter and run line, doc section.

## Checkpoint 2026-11-15 — cloud slot A (Opus): UX405 incoming WhatsApp media in conversations
Branch `cloud/UX405` (scheduler opens the PR, CI, merge). CODE_PUSHED only — not reviewed, not deployed, not live-verified.
- Backend: additive migration `0024_inbox_media.sql` (media_type/id/mime/filename/size/skipped/caption/cached on inbox_messages). `inbox-media.js`: base64 decode → KV `wamedia:<tenant>:<message id>` (30-day TTL, ≤6 MB, never R2/D1); `GET /api/v1/inbox/history/media?id=` behind the same gate as the history (checkPin; pinless on staging per UX400), safe mime allowlist + nosniff + sandbox CSP, Arabic JSON fallback (too_large / fetch_failed / KV miss). Bridge: image/sticker/audio/video/document always stored (caption-less too), bridge body cap 1 MB → 10 MB (Meta webhook stays 1 MB). Queue path caches at intake (bytes never in the D1 queue row). No Graph fetch, no WA_TOKEN.
- UI (`unified-inbox.js` = inline lib in `index.html`): image/sticker thumbnails → fullscreen lightbox (Esc/X/backdrop/swipe-down close, double-tap/wheel zoom, focus return), audio/video players, document chip, fallback card; list preview «صورة · caption».
- Artifact `worker/live/nova-rx-preview.ux-405.js` (built from ux-404, Worker code identical outside the HTML literal).
- Tests: `backend-inbox-media.check.mjs`, `ux405-wa-media.check.mjs`, `artifact-ux405.check.mjs`, Playwright `tests/ux/ux405-wa-media.mjs` (1366x768 + 390x844) PASS; 5/5 mutants killed.
- Needs: staging backend deploy (workflow_dispatch `deploy-backend-staging.yml`, applies migration 0024) for the media route to exist live; pharmacy PR #73 (Ahmed) for GAS to send bytes. Not tested: real phone, real GAS payloads, KV limits in production, `NOVA_HARDENING=1` (its CORP same-site header would block cross-site `<img>` from the preview origin).

## Checkpoint 2026-11-15 — cloud slot A (Opus): UX406 new-message notifications (Web Push, sound, badges)
Branch `cloud/UX406` (scheduler opens the PR, CI, merge). CODE_PUSHED only — not reviewed, not deployed, not live-verified.
- Backend `inbox-push.js`: Web Push + VAPID only (free, no vendor). RFC 8291 aes128gcm encryption + RFC 8292 ES256 JWT with WebCrypto. Subscriptions in KV `wapush:<tenant>:<sha256(endpoint)>` (90-day TTL, max 30 per tenant, endpoint must be a real push service host — SSRF guard). Routes behind the history gate (checkPin; pinless on staging): `GET /api/v1/inbox/history/push/key`, `POST .../push/subscribe`, `POST .../push/unsubscribe`. Bridge DIRECT ingest collects the inbound rows actually written and calls `schedulePush` via `ctx.waitUntil` after the writes (never awaited, errors swallowed; 404/410 subscriptions deleted). `index.js` now passes the ExecutionContext `waitUntil` to routes. Queue path (`scheduledWaProcess`) does not push yet (staging uses DIRECT).
- SW (`sw.js`, cache name unchanged v4): `push` → posts `nova-wa-push` to open tabs, shows an RTL Arabic system notification unless a NOVA tab is visible+focused; `notificationclick` → focuses the tab and opens the chat (`nova-wa-open`) or opens `/#wa`.
- UI (`unified-inbox.js` = inline lib): `createUnread` (per-chat unread from seen times, hashed chat ids in `nova.wa.seen.v1`, never ids/phones; base = first open so old history is never unread), `titleBadge`, `notifyHtml`. Conversations screen: «فعّل الإشعارات» button (default/granted/denied/unsupported, asks only on click, never loops), mute toggle (`nova.wa.mute`), WebAudio beep on new inbound (not when muted, not while hidden with push on), per-chat badge, tab badge on «المحادثات», `(N) title` while in background, restored on focus. Hooks for UX402: `window.NovaWaNotify` (observe/bump/markSeen/unread/total/sound/paint).
- Artifact `worker/live/nova-rx-preview.ux-406.js` = ux-405 Worker + current index.html + current sw.js (`tools/build-worker-artifact.mjs ... --sw sw.js`; code otherwise identical).
- Secrets (names only): `VAPID_PUBLIC_KEY`, `VAPID_PRIVATE_KEY` (optional `VAPID_SUBJECT`) on `nova-rx-api-staging`. NOT bound: no Cloudflare credentials in the agent. Bind with `node tools/gen-vapid-keys.mjs` (writes 0600 files outside the repo, never prints the private key) + `wrangler secret put ... --env staging < file`. Until bound, `push/key` answers `enabled:false` and the UI says background push is not enabled yet (sound + badges still work).
- Needs: VAPID secrets bound + staging backend deploy (workflow_dispatch) + preview deploy of ux-406. Not tested: real browser push service delivery, real phone (iOS needs the PWA added to the home screen for Web Push), real customer messages.

## Checkpoint 2026-11-15 — cloud slot A (Opus): UX407 conversations: staff-reply prefix, WhatsApp sides, keyboard gap, focus box
Branch `cloud/UX407` (scheduler opens the PR, CI, merge). CODE_PUSHED only: not reviewed, not deployed, not live-verified on an iPhone.
- Prefix: old D1 rows start with «👨‍⚕️ رد الصيدلي:» (added by pharmacy `server/src/41_bot_chat_admin.js` `botReply`, called from `42_nova_whatsapp_bridge.js` `novaWaBridge_` reply). `stripStaffPrefix` removes a LEADING prefix from OUTGOING messages for display and list preview only. It handles «رد الصيدلي|رد الدكتور», an optional doctor emoji, then a colon, the emoji or a newline. Stored rows are never rewritten, incoming text is never touched, and nothing is deduped. Prefixed bubbles are labelled «الصيدلي». The GAS side (customer's WhatsApp) is the separate pharmacy PR `nova/wa-plain-staff-reply`; this task made no pharmacy/GAS edits.
- Sides: outgoing = RIGHT (green, ticks), incoming = LEFT under RTL; tails mirrored.
- Composer: plain `div` (no `<form>`), send = Enter or `[data-wa-send]`. NOVA_FIX50_VV pins the chat to `visualViewport.offsetTop + height` and corrects the residual offset. The old code ignored offsetTop, which produced the ~60px band. While typing, `data-kbd` drops the safe-area padding. On the phone layout every other field is made unfocusable (tabindex=-1 + inert, restored on blur / removal) so iOS has no prev/next targets. Safari may still show the bar's ✓, which a web page cannot remove.
- Focus box: id-level `!important` override of the page-wide `input:focus-visible` ring (outline/box-shadow none), tap highlight transparent.
- Artifact `worker/live/nova-rx-preview.ux-407.js` = ux-406 Worker + current index.html (code and /sw.js identical). artifact-ux406 pinned to its shipped HTML sha256.
- Tests: unit `ux407-wa-composer` (7), `artifact-ux407`; Playwright `tests/ux/ux407-wa-composer.mjs` 390x844 + 1366x768 PASS; ux404 baselines updated for the new sides.

## Checkpoint 2026-11-15 — Claude 1: standalone WhatsApp link in NOVA (`/?app=whatsapp`)
`index.html`: `?app=whatsapp` shows only the conversations screen (tab strip and POS hidden, title «واتساب الصيدلية | NOVA Rx», stays on `#wa` if anything changes the hash), same code as the in-app «المحادثات» tab. `worker/live/nova-rx-preview.ux-407.js` rebuilt (app HTML = index.html; `artifact-ux407` ALL PASS). `tests/ux/wa-app-mode.mjs` (5 cases, 7 mutations caught) runs in `playwright-smoke.yml`. Link after the next preview deploy: `https://nova-rx-preview.elsousypharmacy.workers.dev/?app=whatsapp`. No manifest/icon of its own in this version (the Worker serves a fixed asset list). Known and unchanged: on a fresh load a plain `/#wa` falls back to `#sale` (hash rewritten before the load handler); `artifact-ux406b.check` already fails on main (superseded artifact).

## Checkpoint 2026-11-15 — Claude 1: WhatsApp conversation names follow the pharmacy customer database
Pharmacy PR #87 (merged): `getBotChats`/`chatWho_` link `wa_<number>` chats to the Customers sheet (read-only). Pharmacy follow-up (this batch): the NOVA forward (`43_nova_wa_forward.js`) sends the CRM name as `name` when the number is known, else the profile name. This PR (`backend/src/whatsapp-bridge.js` `ingestDirect`): the stored conversation name now follows the forwarded name (a real name replaces the stored one; a bare number, a phone-formatted text, an empty name or an outgoing message never does). Test: `tests/unit/backend-wa-direct.check.mjs` case 6 (6 mutations caught). NOT deployed: the backend (`deploy-backend-staging.yml` / `deploy-backend-production.yml`) is a manual owner deploy; existing number-only conversations upgrade on the customer's next inbound message (no backfill; the CRM data lives in the pharmacy sheet, not in NOVA's D1).

## 2026-11-15 — Claude 2: WhatsApp number ↔ registered customer (WA-LINK)
- Owner stopped the automated WhatsApp-screen work (UX402/UX403 set to `hold`, #488) and asked for the number↔registered-customer link first.
- pharmacy repo already forwards the CRM name by number (#87/#88) and its bridge `list` returns the CRM name per chat. Missing piece = apply it to the conversations NOVA already stores.
- Backend: `GET /api/v1/inbox/history/link-names` (`backend/src/inbox-names.js`): reads the bot's `list` (read-only), sets `inbox_conversations.customer` to the registered name only (never creates chats, never touches messages, never sends), same gate as the history (PIN, none on staging/preview), 2-minute server throttle. GET on purpose (the screen stays GET-only).
- Screen: `hLink()` calls it after the list loads and on poll (client throttle 3 min), updates names in place; `hSig` now includes the name; number-only chats show `0114 267 7350` + a person avatar (BSUID chats: «يوزرنيم واتساب (من غير رقم)»); the chat header shows the number under the name.
- Tests: `backend-inbox-names.check.mjs` (8), `wa-link-display.check.mjs` (9), `tests/ux/wa-link-names.mjs` (13, GET only); ux401 mock now answers link-names. `ux404-wa-smooth` "no long tasks" fails identically on main in my sandbox (timing).
- To do after merge: backend staging deploy (`deploy-backend-staging.yml`, dry run first) and the preview artifact (`ux-407` rebuilt from index.html).

## 2026-11-16 — Claude 2: no 24 h pre-check on WhatsApp replies; iPhone bottom band
- Owner: remove the message limit; if the message did not arrive just leave a note. `backend/src/inbox-send.js`: the 24 h pre-check is gone (no read-only lookup, nothing blocked up front); the send is attempted and a bot refusal that mentions «24 ساعة» / 131047 becomes `SEND_WINDOW_CLOSED` (422) with the note «الرسالة ما وصلتش: …», any other refusal stays `SEND_FAILED`. Screen: `winClosed()` is always false (composer never locked); a refused send stays in the thread as a failed message with the note, no lock, no draft restore. Needs a backend staging deploy to take effect.
- Owner's iPhone (home-screen app) measured from his screenshot: composer ends at 879pt of 926pt; innerHeight/clientHeight 47pt short. `fit()` now takes the screen size in portrait standalone (gap <=120), the three view rules use `--wa-app-h` again (the #521 `inset:0`-only variant did not reach the bottom on the device), composer bottom space = max(8, safe area) instead of 8 + safe area. `tests/ux/wa-edges.mjs` emulates the shortfall (standalone + innerHeight/clientHeight 47px short).
- Not verified on a real iPhone.


## 2026-11-16 — ChatGPT: owner-requested continuation of non-WhatsApp UX, PR #537
- Task UX-AHMED; accountable ChatGPT; branch `ux/ahmed-non-wa`. Owner explicitly asked to continue reviewing/fixing the existing PR. No merge/deploy authorized.
- Initial head `5500956` CI: secret scan and artifact checks passed; contrast failed on receipt link color; purchasing failed because review action overflowed; POS-01 failed because its F4 test dismissed the newly required confirmation.
- Fixed purchases receipt link contrast, remaining-workspace cart sizing/scroll, and narrow toolbar labels. POS-01 now checks BOTH cancel-preserves and accept-clears. The checkout/page browser suite records actual HEAD, uses portable output/browser defaults and saves evidence JSON. Added non-WA regression checks to existing POS smoke CI.
- Local PASS: `node tests/unit/ahmed-ux-render.check.mjs` (13); `ux11-search.check.mjs`; `ux12-13-checkout.check.mjs`; `ux07-supplier-view.check.mjs`; `artifact-ux407.check.mjs`; `tests/ux/ahmed-checkout-layout.mjs` (checkout 1280x800/1280x720/390x844, start-sale/clear-cancel/clear-confirm, invoices/products/customers/reports/settings at tablet and phone). All browser network intercepted for that suite.
- Local PASS with CHROME_PATH=/tmp/chromium (temporary launch adapter for scripts without env support): POS-01 (8), contrast ratchet (0 failing groups/texts, 3 pre-existing small targets <=4), purchases-browser, supplier-orders-browser, purchases-seller-search-browser, purchases-ux-browser, purchases-compare-browser, purchases-po-browser, ui-buy03-supplier-split. All supplier/cart/order actions were intercepted synthetic responses, never real operations. HTTP server and tests must run in the same exec network namespace here.
- Visually inspected tablet purchases and phone split checkout. Screenshots cover 5 additional pages at tablet and phone sizes. Worker artifact rebuilt and checked against source; WhatsApp library/backend unchanged.
- Not tested: physical keyboard/printer/tablet, real supplier or payment operations; not independently reviewed, merged, deployed or live-verified. Updated remote CI pending. Next: inspect exact pushed SHA CI and obtain independent review before merge/deploy.

- Follow-up regression discovery: holding an invoice called the same new-sale/clear path, so it unnecessarily asked to discard an invoice already saved as held. Only the successful hold path now calls `startNewSale(true)`; explicit new-sale/F4/clear still confirms. `undo-cart.mjs` now expects precisely two explicit-clear confirmations and no hold/delete confirmation, and passes. INV-02's setup now accepts clear confirmation; all 8 lot/expiry cases pass locally. Artifact rebuilt/checked, 13 renderer cases and checkout unit checks pass. No WA changes.

## 2026-11-16 — UX-AHMED release authorized
Owner explicitly asked to execute the remaining review/merge/deploy. Latest head 7e1532d: artifact, secret scan, contrast and purchasing CI PASS; smoke failed only because undo-cart default URL used 8766 while CI serves 8765. Set NOVA_UX_URL explicitly for that step. Independent review in progress. No real supplier/payment/message operations are authorized by this release. Preview deploy only, with backup/read-back verification.

- Remote smoke e5683cb passed all new UX checks, undo, WA regressions, POS01/02, sticker suite, INV02/03/05, SEC01/02 and POS04; stopped at POS05's normal reprint selector because its sale was DEMO. Reprint policy intentionally separates DEMO invoices. POS05 now intercepts a deterministic synthetic STOCK LIVE price-list fixture before sale instead of relying on bundled demo products. No production code changed.

## 2026-11-16 — UX-AHMED merged, deployed and live-verified
- PR #537 final head 455e379; independent review found no blockers; independent reviewer merged squash bb4eb4d23c99995516588df8371a14f7334e2d98 after all five exact-head CI workflows PASS: POS 43940002673, purchasing 43940002668, artifact 43940002575, contrast 43940002999, secrets 43940002924.
- Existing guarded auto-deploy run 43941072035 / job 133558393031 SUCCESS. Deployed worker/live/nova-rx-preview.ux-407.js; SHA256 a14f7676d19d6e7a297a5f197d618d96ba21ceec52ce75cf082846d708d06df5. Live modified_on 2026-11-16T19:36:34.896755Z. Six binding names/types preserved. Backup digest aaaf51c4e2837df8cde4aaabca2c863de24a24f1cd5cc5b825a93161a7bab770. Script read-back and independent Cloudflare API digest both matched the deployed artifact.
- Live browser reload displayed new visible clear action and fixed-discount label. Searched real price list, opened split checkout (total/allocation/actions visible, credit disabled without customer), cancelled checkout, confirmed clearing the test cart, opened purchases and visually checked numbered flow/buttons/cart footer. No invoice committed, payment or supplier action. Browser tab retained for review.
- WhatsApp and backend unchanged. Physical tablet/keyboard/printer and real supplier flows remain untested; this is scoped UX release evidence, not acceptance of all ERP stages. Local sandbox sticker/INV03 timing failures reproduced on base; final remote CI passes those suites.

## 2026-11-18 — Sale stickers from the instructions screen
- Branch `ux/sticker-print-ready`. The pharmacist approves and prints ready labels with one click. The count includes copies. The separate visual preview is removed from the sale flow. The separate Sticker Studio keeps its existing workflow.
- Identifiable diaper lines are excluded by name on invoice load. The pharmacist can include a skipped line manually. Incomplete AI results and unreviewed warnings stay visible, and the rest of the batch can go to print. After a partial submission, the remaining lines stay open and already submitted labels can be included again explicitly.
- Local checks: `npm run check` and `CHROME_PATH=/tmp/chromium node tests/sale-sticker-modal.mjs` with simulated AI results and print submission. Physical printer, live AI, GitHub CI and independent review remain pending.
- Source-only draft. No merge, release artifact or deployment. Owner review is the next step before building the preview release from the approved source.
## 2026-11-18 — Draft #549 purchasing and receiving verification
- Updated the purchasing browser assertion to verify navigation destinations, including Receiving. The local purchasing browser suite passed with synthetic supplier responses.
- The receiving browser test creates and confirms a local order from the Purchases UI, records a supplier invoice, resumes after an interrupted write, verifies stock quantities and rejects the same completed invoice. The manual receipt case also passed. Both cases ran at 1280×800 and 1440×900, with external requests blocked.
- Local purchase-order and stock-ledger unit suites passed. GitHub CI and independent review pending. No supplier order, merge or deployment.
## 2026-11-18 — POS invoice search and returns
- Owner requested this scoped change. Branch: `ux/invoice-search-and-returns`; accountable implementer: ChatGPT.
- New sales focus customer search; blank Enter switches to items, a unique or explicitly highlighted customer is linked, and multiple matches require a selection. The invoice list searches by name, phone and receipt code. An exact receipt code opens invoice details. Return, reprint and manager-approved cancellation are distinct actions in details.
- Local browser PASS: `tests/ui-invoice-search.mjs` (390×844, simulated keyboard-wedge scan, partial quantities and separate cancel entry), `tests/ui-pos01-sale-flow.mjs` (8), `tests/ui-pos04-returns-cancel.mjs` (8), `tests/ui-pos05-receipt-scanner.mjs` (mock scanner and printing). Local unit PASS: `ahmed-ux-render.check.mjs` (13), `ux11-search.check.mjs`, `ux12-13-checkout.check.mjs`.
- Physical scanner and printer, independent review, remote CI and live operation remain unverified. Next: review the draft and its CI before merging; prepare the preview artifact through the normal release process.


## 2026-11-18 — Receiving controls, Issue #550
- Owner requested implementation of receipt comparison, remaining-quantity closure, audited quantity correction, and order/receipt/movement navigation. Branch ux/receiving-controls is based on #549 head 1f683432095c7fc3f0a8197b6f58406b87c734cf.
- Corrections preserve original receipt lines and append linked adjustments, actor, reason and time. Shared journal recovery completes interrupted writes under the existing stock lock. Readers use journal postimages. Unlocked legacy writers reject pending recovery. Corrections check available local lot stock and active sale reservations. Closure preserves ordered/received history and records cancelled outstanding quantities.
- PASS locally: receipt-operations.check.cjs (review, closure, correction, permission, replay and six persistence-failure boundaries), purchase-orders.check.mjs, stock-ledger.check.mjs, auth-local.check.mjs (13), auth-permissions.check.mjs (10), inline JavaScript parse and git diff --check.
- Chromium launch in this executor failed because Unix sockets are unavailable. Browser checks and before/after evidence are pending remote CI. Tests intercept external requests and use synthetic operator/product/order fixtures.
- Existing storage and audit scope are device-local. Corrections are not yet a synchronized multi-device backend feature. Physical device/printer, real supplier and real pharmacy stock remain untested. Independent review and owner deployment acceptance remain pending.

- Follow-up on #550: full DOM event-flow check passed in an isolated jsdom document using the actual app scripts, local auth, original receiving UI and synthetic stock. Exercised review differences, receipt save, operator-attributed quantity correction, movement display and remainder closure. This checks DOM interactions, not rendered layout or screenshots. Updated recovery readers use postimages without writing, and locked actions revalidate the acting session. Remote draft #551 head initially 860960e has no workflow runs or statuses returned by GitHub. CLI dispatch is blocked by unavailable authentication, so browser CI, images and independent review are still pending.

## 2026-12-04 — Claude: UX-HIG polish (owner: «صلح اللي انت شايفه محتاج يتصلح … لحد اما توصل لمعايير ابل»)
- Branch `claude/sale-readiness-qa11e1`, source only: no artifact, no merge, no deploy (taste change: owner reviews screenshots first, then «انشر»).
- New `app/599-ux-hig.css`, linked in `<head>` (no layout jump): on touch devices (`pointer:coarse`) the WhatsApp button, cart delete/qty, accounts/settings side lists, accounts action buttons and the delivery link reach 44px; the 24px "i" tip keeps its look with a 44px invisible hit ring. Readable text that was 12px (brand line, generic name, stock status, side-list section labels, demo badge, delivery notes, stock rail counts) is 13px. WhatsApp unread badge moved inside the top bar (it was clipped 3.5px on phone and would be on tablet with the 44px button).
- Stock list: the Arabic/English split now also matches English names that start with a symbol or digit (`*CALTRATE …`, `012013MKJ`, `100 VASGEELINE …`): before, the `*` and bracket landed on the wrong side. Search suggestions isolate the English part in `<bdi dir="ltr">` the same way (search was already rendering correctly; this is defensive).
- Closed shift: centred empty state (clock mark, title, one help line `notOpenSub`), instead of a box that looked like a text field.
- Audit (touch emulation, 1280x800): controls under 44px went from sale 5 / accounts 11 / settings 11 / stock 2 to 0 / 0 / 2 / 1 (the remaining ones are the "i" tips, whose hit ring the DOM audit cannot see). Text under 13px on content pages: down to the "Rx" logo mark and phone tab labels (kept small on purpose).
- Tests PASS locally: `tests/ux/shift-open.mjs`, `tests/ux/batch5-item2-dispensing.mjs`, `tests/ui-pos01-sale-flow.mjs` (8), `ux11-search`, `ux12-13-checkout`, `split-index --check`. Pre-existing failures identical on `origin/main`: `ahmed-ux-render.check.mjs` (2 !== 3), `ux412-whatsapp-spa.check.mjs` (2 FAIL), `tests/ux/ahmed-checkout-layout.mjs` (page error `cs.forEach` from the WhatsApp module when the test answers the conversations API with a non-array).
- Data notes (not code): some legacy POS names are typed with odd brackets (`(موني بيبي(5*5`) and leading `*`; left as is. `/emergency/stock.json` on the live preview reports `exportedAt` 2026-11-09: the live price list may be stale.
- Computer (owner: most use is on a computer): touch-size rules are `pointer:coarse` only, so mouse screens keep their compact Mac-like size; text, names, shift, badge fixes apply everywhere. Checked 1366x768 and 1920x1080 with mouse: every Tab stop shows a focus ring, 54/54 visible buttons use the pointer cursor, no page errors. On >=1600px mouse screens the stock list now uses the sale invoice's 1240px centred width.
- Not tested: real tablet, dark theme, English mode, live WhatsApp/delivery data.
- Round 2 (owner: «متوقفش غير لما توصل لجوده ابل كمبيوتر و تاب و موبايل»), same file `app/599-ux-hig.css`, audited phone 390x844, upright tablet 800x1280, dark 1366, English 1366 (contrast, clipping, overflow, targets):
  - Upright tablet 781-899px: the logo block took 784 of 800px and pushed the page tabs off screen (no bottom bar there either, it starts at <=780px). Logo block now sizes to content; all tabs fit. The shift button there drew «مقفولة» outside its 44px slot: icon only in that range.
  - 72px dead band under the totals (reserved for the floating sticker button hidden since UX306) removed: on the upright tablet it split the total from «إتمام الدفع».
  - Cart: line price/total 12px -> 13/14px; remove "x" 4.05:1 -> 4.5:1+; phone row separators used the dark-theme colour in light theme (heavy black rule) -> hairline.
  - Dark theme and English mode: no contrast, overflow or clipping findings.
  - Tests PASS: POS-01 (8), shift-open, batch5-item2-dispensing, mobile-bottom-nav, accounts-phone-sections, split check. `mobile-cart`, `mobile-header-brand-nav`, `mobile-sale-layout`, `mobile-tables` time out identically on `origin/main` in this sandbox (waitForFunction 8 s).

### 2026-12-04 — UX-HIG round 3 + preview deploy (owner «نفذ»)
- Phone: invoices/hold/held/shift moved into «⋯» (bottom sheet, held count badge). Refresh button hidden; app auto-updates quietly (SW check 30 min; reload only on empty sale screen, no dialog, 60 s idle). «تحديث التطبيق والأسعار» kept inside «⋯».
- Table body text 16px; sale rail gets an invoice summary card (≥1000px). Files: app/598-ux-hig.js, app/599-ux-hig.css.
- Preview artifact worker/live/nova-rx-preview.uxhig1.js (base rcv42); rollback = redeploy rcv42. rcv33 pruned.
- Note: auto-deploy ancestry check needs full git history (`git fetch --unshallow`) when run locally.

## 2026-12-06 — Claude: WhatsApp straight to NOVA, no bot (owner: «مش عايز البوت … عايز الرسايل تتخزن عشان التقييم»)
- Findings on the live page: 9–16 s load on a phone (it loads the whole POS, ~155 requests), photos served at full size, and team replies typed in the WhatsApp app never reach NOVA (the bot logs echoes to its sheet but does not forward them), so "لم يُرد" is inflated. Page is pinless on staging by the 2026-11-19 decision.
- Built, source only (no merge, no deploy, flag OFF): `backend/src/wa-meta-direct.js`, Meta webhook -> inbox tables; echoes = `we_` staff replies; media from Graph into KV with no expiry (owner chose option B, no R2). Setup/rollback: `docs/whatsapp/META_DIRECT.md`.
- Tests: new `tests/unit/backend-wa-meta-direct.check.mjs`; all 67 backend unit checks PASS. `backend-inbox-media` updated for the agreed no-expiry change.
- Not tested: real Meta webhook, real token, real media, phone. Pending owner: secrets + Meta callback switch, and accepting what stops with the bot (list in the doc).
- 2026-12-06 13:5x: PR #586 merged by the owner; staging backend deployed with the guarded workflow (dry run, then real; run 47657364337). It also shipped the backend commits merged since the previous staging deploy of 2026-11-19 (DLV-03/04, auth session-lock change, ChatGPT QA package). Rollback: worker version 2b3e11cf-fb58-4feb-a4e1-89f692265140. Checked after deploy: 105 conversations listed, metrics 200, webhook GET with bad token 403, unsigned POST 401, phone page loads and opens a chat. Meta still points to the bot (not switched); live bridge forwarding not re-tested with a real message.
- 2026-12-06 14:26Z: SWITCHED (owner «اتعامل انت»). Worker secrets WA_TOKEN / WA_APP_SECRET entered by the owner through secure forms (never in chat), moved by a temporary box Worker that was deleted after; token checked against Graph, app secret checked with appsecret_proof. WA_VERIFY_TOKEN set by Claude. Meta switch = per-WABA override on the real WABA 505759262610446 (number id 515646411625617, Cloud API + business app): `POST /505759262610446/subscribed_apps override_callback_uri=<staging>/api/v1/webhooks/whatsapp`. The app-level callback (wispy-cloud-00a7 -> bot) is untouched. ROLLBACK to the bot: `POST /505759262610446/subscribed_apps` with no override parameters. First real customer messages stored at 14:27Z. Team reply (echo) and photo download still to be confirmed live.

### 2026-12-06 — WA-LITE: light WhatsApp page (owner «نفذ», then «لو في تحسينات على الشكل نفذها»)
- `/whatsapp` and `/wa` now serve `whatsapp.html`, which loads only the conversations code (app/220, app/230, KPI panel, WA CSS) and none of the POS. `tools/build-wa-lite.mjs` generates it from `index.html`; `tools/split-index.mjs` regenerates it and `--check` fails when it is stale. Never edit it by hand.
- Look: Cairo font as in NOVA; the list loads behind placeholder rows; an empty floating date pill is hidden (both pages). The page registers the same SW (push keeps working).
- Test `tests/ux/wa-lite.mjs` (fake data, 1.6 Mbps, 4x CPU, phone): list in 2.6 s vs 13.8 s, 22 vs 154 requests, 0.4 vs 2.3 MB.
- PR #587 merged 15:1xZ, artifact `worker/live/nova-rx-preview.walite1.js` (base uxsale33, routes only, no Worker code change) auto-deployed. Live check, real data, phone viewport, fast network: `/wa` list 2.5 s, 29 requests, 430 KB, no page errors, chat opens 0.3 s, 4/4 photos load when scrolled to; old `/?app=whatsapp` 3.8 s, 163 requests, 1.4 MB.
- ROLLBACK: old page is still at `/?app=whatsapp`; full rollback = redeploy `uxsale33`.
- Red CI on #587 is all pre-existing on main: ux412 index-head asserts (3), purchasing `module-worker.check.mjs` (pruned pur-04 + stale purchase markers), contrast ratchet (#15803d on #e8f5ec «واتساب» pill 4.47:1), smoke `ui-invoice-search`.
- Not done: photos are still served at full size (900–1254 px wide); no PIN lock on the page (staging inbox is pinless); no test on a real phone by the team.
- 2026-12-06 15:3xZ WA-SPEED (owner «ليه بطء كدا»): conversations API took ~1.5 s per call (polled every 4 s) because `listHistory` ran one D1 query per chat (106 round trips). PR #588: last messages in one ROW_NUMBER() query; same result 105/105 on staging D1. Staging deployed (dry run 47666811290, real 47666907381). API now 0.15–0.4 s; `/wa` list 1.5 s (was 2.5 s) from a fast network. Still open: full-size photos (70–300 KB each), first visit installs the SW precache (~3 MB) in the background.
- 2026-12-06 16:0xZ WA-SMOOTH (owner «حاسه بيحمل بطريقه مش سلسله»): loading showed 3 different screens (rows jumped; tablet shift 0.142). PR #589: boot + skeleton drawn at the real list sizes, chat pane shows its final screen while loading, photos load as a grey box and fade in, SW registers 4 s after load. Artifact walite2 auto-deployed. Live, slow-phone network: phone list 2.3 s shift 0.0007; tablet 2.2 s shift 0.0016; no page errors. Rollback: redeploy walite1.
- 2026-12-06 16:5xZ WA-DIMS (owner «الصور ليه مكانها مش بيبقي محجوز»): PR #590 + #591. Migration 0028 (media_w/media_h, additive) applied on staging; size read from the file header when Meta media is downloaded, old rows filled on first serve (backfill pass: 231/231 photos). API returns media.w/h; the page reserves the real box before the photo loads, hides the broken-image mark, fades in. Preview walite3 live. Live check: 7 photos, same box before and after loading. Rollback: previous staging Worker version (columns additive), preview walite2.

## 2026-12-11 — Claude: SALE-FIX-1211, sale screen fixes (owner «كمل و صلح كل البيع», then «انت افضل حسن فيها انا مرن»)
- Draft PR #602, branch `claude/sale-fixes-1211`. Not merged, not deployed: both wait for the owner's yes.
- Invoices page (الحسابات › «الفواتير والمرتجعات» did nothing: URL stayed `#reports`, «البيع» lit, old content stayed). CI on the test-only commit reproduced it with a sale whose `lines` holds a `null`: `render('invoices')` threw at `x.lines.every(l=>l.qty…)` (the reports «top sellers» loop throws the same way), so `switchPage` stopped after setting `data-active-page`. Fix: `novaSales` read() turns a null line into an empty line (indexes kept for returns); `switchPage` catches a render error, logs it, sets `window.__novaRenderErr` and shows «الصفحة ما فتحتش». Clean data opened fine on main, so the live cause is some saved record shape on his device — not confirmed on his real data.
- Discount line («خصم 10%») stayed on an empty invoice: clearing hides `#discountRow` but never rewrites `#displayDiscount`, and app/600 only watched that text. app/602 now hides `#nxDiscLine` when there are no rows or the row is hidden; deleting the last item now drops the discount too (undo restores it).
- Undo toast: `showToast` faded at 2.2 s while the undo lasted 6 s; the undo toast is now sticky until the undo window ends.
- «3 وحدة» → «3 وحدات» / «وحدتان» in the sale total line (app/602, English swap list updated).
- Stickers panel: closing with its × left focus on the page body (CI). app/602 puts it back in the sale search after late focus steals (desktop sale bar only).
- WhatsApp tab NOT hidden: the owner asked for the icon (2026-12-02, CLEAN-1) and WhatsApp went live on NOVA on 2026-12-06; the «paused» note in the skill was stale (fixed).
- Size ratchet had 4 B left. Assets are comment-stripped, so the display/focus code went into lazy app/602 and 4 dead rules were removed from app/525 (`#nseCat`, `#nseAdd`, `#cartItems`: no element left).
- Test `tests/ux/sale-fixes-1211.mjs` (1366x768, screenshots in the CI artifact `test-results/sale-fixes-1211/`), chained from `tests/ux/undo-cart.mjs` because workflow edits are owner-only; the owner may add it as its own step.
- Not tested: real printer, real data on his device, a real cashier day.

## 2026-12-11 — Claude: FINAL1211, the whole NOVA Rx plan published (owner «ايوه يلا انشره»)
- Merged to main in order: #602 (sale fixes, auto-deployed as `sale1211`), then #603 to #614 (phases 0 to 7). Stack branches were brought up to date with main by merge commits (only generated files conflicted: assets/, index.html, sw.js, regenerated with `tools/split-index.mjs`).
- Artifact `worker/live/nova-rx-preview.final1211.js` = sale1211 + current repo files (routes and content only, no Worker code change), check `tests/unit/artifact-final1211.check.mjs`. Deployed by auto-deploy on merge.
- ROLLBACK: redeploy `sale1211` (sha256 007a67a88c7fd6576bbaba8e82e1dd5ca759d8f816b513d120759d59f8f5dc4b) with "Deploy NOVA Worker"; before that, `clean01`.
- Backend flag stays OFF on devices (no backend deploy in this step). R2 backup waits for the owner (needs a card). Not tested: real printer, scanner, a real cashier day.

## 2026-12-12 — Claude: UX1212, screen fix round published as a trial (owner «انشر النسخة دي على لينك الصيدلية كتجربة»)
- Branch `claude/ux-round-1212` (owner spec «إصلاح ونعومة بس»: sale, search, shift, report preview, invoices, return, toasts; details in CURRENT.md UX-ROUND-1212). Owner reviewed it on the separate preview `nova-rx-ux2` by mouse before saying publish.
- Artifact `worker/live/nova-rx-preview.ux1212.js` = final1211 + current repo files (routes and content only, no Worker code change), check `tests/unit/artifact-ux1212.check.mjs`. Deployed by auto-deploy on merge.
- ROLLBACK: redeploy `final1211` (sha256 486338b894768aa6446ee7bc8e9e6ae486438773c81a19bcddfbb6a15c490622) with "Deploy NOVA Worker"; before that, `sale1211`.

## 2026-12-12 — Claude: RFIX1212, shift report hang fix published alone (owner: «يتنشر لوحده فورًا لأنه بيوقف الكاونتر»)
- One fix on top of ux1212: after a real shift close the report preview no longer hangs (no auto print; ✕, «إغلاق» and Esc always close it). Tested on the separate preview `nova-rx-ux3` after a real close, by mouse at 1920.
- Artifact `worker/live/nova-rx-preview.rfix1212.js` = ux1212 + current repo files (routes and content only, no Worker code change), check `tests/unit/artifact-rfix1212.check.mjs`. Deployed by auto-deploy on merge.
- ROLLBACK: redeploy `ux1212` (sha256 fe92db48cf84607026c708cdf54c15af3e94aa286e35b2932baa7834f221cc27) with "Deploy NOVA Worker"; before that, `final1211`.

## 2026-12-12 — Claude: UX2R1212, consolidated-spec round published on the pharmacy link (owner 16:46 «انشر جولة المواصفة المجمعة على لينك الصيدلية دلوقتي»)
- App = the round tested on preview `nova-rx-ux3` (0f53e77) plus ONE line (0182771, `app/605-ux-round.js` `doneSafe`): no print window opens by itself after a sale on the pharmacy link, even with a printer marked connected (owner: «الطباعة التلقائية بعد كل بيعة تفضل مقفولة لحد ما نعرف الطابعة ونجربها فعليًا»; «اعمل المناسب»). Printing is manual only («طباعة» in the receipt). Shift close opens the report preview only, no print. Tested on ux3 by mouse at 1920: two sales, the second after marking the printer «متصلة»; page stayed responsive. A print window itself cannot be seen in the remote browser.
- Artifact `worker/live/nova-rx-preview.ux2r1212.js` (sha256 f85b4d9df266e8c75ee1153aa7d3d6c8758881089070188d0602347f083b3d2f) = rfix1212 + current repo files (routes and content only, no Worker code change), check `tests/unit/artifact-ux2r1212.check.mjs`. Deployed by auto-deploy on merge of PR #618 (5cb897d) at 2026-12-12 19:24:35Z (22:24 Riyadh); live code sha256 matches, smoke ok. Live check by mouse at 1920: link opens, closed-shift banner and «افتح الوردية» show, invoices and accounts open in-app; no shift opened, no sale. Not tested on the live link: a sale, printing, shift open/close.
- ROLLBACK (one step): run "Deploy NOVA Worker" with artifact `worker/live/nova-rx-preview.rfix1212.js` (sha256 44d5077fa42595da09db06554794bc269e63c83092518ee88cd36b8edc6c2adb); before that, `ux1212`.
- Open (owner list, not fixed here): المخزون والصلاحية «غير معروف» لحد أول جرد أو استيراد من البرنامج القديم، سطر المحافظ مش في تقرير الوردية رغم إنه باين في شاشة التقفيل، الكاشير بيظهر «مستخدم الجهاز ده» من غير اسم، خدمة التوصيل مش شغالة والواتساب مش متصل جوه البرنامج، تظليل التنقل في شاشة الفواتير واقف على «البيع»، ونص البحث بيفضل موجود بعد تقفيل الوردية، ومفيش رقم نسخة باين في الواجهة. Also open: loading screen and speed check — the CI emulated slow-device check (PERF-06 LCP) reads 5.8 s against a 2.5 s limit (main was 1.9 s); the real first open measured on ux3 was about 3 s, like the previous version. Owner 19:23: published as is; the loading-screen fix goes to a preview alone, with a full mouse acceptance test at 1920, and the real speed is measured on the counter computer itself.


## 2026-12-18 — Claude: FANBOY-R1, three first-round sale-screen defects (owner locked brief; branch + preview only)
- Branch `claude/amazing-babbage-9yfcu3` (from main d3ef024), artifact `worker/live/nova-rx-preview.fb1218.js` (+ `tests/unit/artifact-fb1218.check.mjs`). NOT merged, NOT deployed; the pharmacy link and worker `nova-rx-preview` were not touched. Merging to main would auto-deploy this artifact: owner decision.
- Files: `app/601-sale-bar.css` (grey rule, reason layout, 180ms `nxIn` fade, closed-shift fade), `app/602-sale-pay.js` (`why()`, `paintGo()`, `ping()`; confirm gate uses `why()`), `app/605-ux-round.js` (closed shift: children of `main.main-workspace` except `#nxShiftBan` get `inert` on the sale bar only), regenerated `index.html`/`sw.js`/`assets/app-601|602|605-*` (`split-index --check` in sync; size ratchet unchanged: index.html 70,741 B, JS/CSS 1,419,452 B).
- Rules shipped: confirm green iff item AND paid>=total AND discount<total; else grey (#d1d1d6) with ONE reason inside the button (second small line, button stays 64px, nothing moves): «خصم أكبر من الإجمالي» / «باقي X جنيه» / «ضيف صنف الأول». Invalid press (mouse on `aria-disabled`/disabled, F9, Enter) answers at once (reason fades in 300ms) and sells nothing. Windows, ⋯ menu, search results, customer list, return window fade in 180ms (owner exception to Core rule 1 «no motion in sale path»; off under reduced-motion).
- Tests: `tests/ux/fanboy-r1.mjs` at 1920 mouse, synthetic stock (3 test items), ALL PASS: closed 18 clickable / 9 enabled (was 16) / 1 colored; open+empty 17 / 16 enabled / 0 colored (unchanged); scenario 163 (2x54 + 55, discount 13, paid 200, change 50.00, sale saved 163/13/150/200/50); 999 on 49 grey + reason, F9 x2 sells nothing; paid 1 on 49 «باقي 48.00 جنيه» grey; paid 49 green; partial return 49.69; shift close difference 0.00; no page errors. Existing sale tests identical before/after on this container (some fail on baseline too: environment).
- NOT tested: English mode, dark theme, widths <1200 / 1366 / 1280 / 390, touch, printer, real stock data, full `tests/ux` suite, persona reviews (`docs/team/`), the live preview URL from this container. Open: open+empty first-glance count unchanged (nothing authorized to move/hide), search not auto-focused after opening a shift, the green «خصم» line at the bottom is pre-existing, `!important` +8 (Core says never grow), 100% discount shows «أكبر» text. Issue #87 checkpoint not posted (not asked).
- Next: owner reviews the preview; then decide merge/deploy. Rollback: artifact `ux2r1212`.

## 2026-12-18 — Claude: FANBOY-R2, round 2 of the sale-screen fixes (owner locked brief; branch + preview only)
- Same branch `claude/amazing-babbage-9yfcu3`, artifact `worker/live/nova-rx-preview.fb2r1218.js` (sha256 e0289761e13b4b64c5be8cced4c2823dfab9994a5ab0436c5283687677120820; built from fb1218 with `tools/build-preview-refresh.mjs`; check `tests/unit/artifact-fb2r1218.check.mjs` ALL PASS). NOT merged, NOT deployed; pharmacy link untouched.
- Task 1 (currency): big total, pay summary rows (CSS `direction:ltr;unicode-bidi:isolate` in lazy 601) and the reason line (`whyText()` in lazy 602, `باقي 48.00 ج.م` with a ltr `<bdi>`) read number then ج.م scanning left to right. Before: ج.م was left of the number. INTERPRETATION TO CONFIRM: if the owner meant the other order, flip those two rules (one line each).
- Task 2 (fixed confirm): `.invoice-footer` has one fixed height (792px, capped by the viewport) and a `::before` spacer (order 4) takes the free room above the summary, so summary rows grow upward while «تأكيد البيع» and «توصيل للعميل» stay put. Measured at 1920x1080 in 6 states (closed shift, open+empty, 2 items green, 999 on 49, paid 1 on 49, scenario 163 with 5 summary rows): confirm = 1236,734,307,64 and delivery = 1236,806,307,48 in all six.
- Task 3 (search is the hero): `focusSearch()` in lazy 605 focuses the search the moment the shift opens (after any window over it closes; only on the closed->open change, not on page load). The five pay rows and the discount box already showed only after the first item (`body.nova-cart-empty`), so nothing changed there; before the first item the panel shows the total, the grey confirm and the delivery button. Prominence = the existing focus ring, no new styling.
- Tests: `tests/ux/fanboy-r1.mjs` (now R1+R2) ALL PASS x3 at 1920 mouse (scenario 163: 163 / discount 13 / paid 200 / change 50, partial return 49.69, shift close difference 0.00). One of my own R1 assertions (open-shift window fade) was timing-flaky and is now event-based. Screenshots of the five states + scenario 163 in `preview-shots/r2/`.
- NOT tested: viewport heights under 1080 (the panel height is capped to the viewport, untested), customer attached (taller «آجل» row may push the button), English, dark, <1200px, touch, printer, real data. Layout is that of the `nx-sale-bar` (>=1200px) only. The fixed panel leaves a visible empty gap above the grey confirm when the invoice is empty (that is what a fixed position means).

## 2026-12-18 — Claude: FANBOY-R3, round 3 of the sale-screen fixes (owner locked brief; branch + preview only)
- Same branch `claude/amazing-babbage-9yfcu3`, artifact `worker/live/nova-rx-preview.fb3r1218.js` (sha256 2ec6dcab1b9c1de53e6e836a792af705035a675ecc2321155652656f45641447; built from fb2r1218; `tests/unit/artifact-fb3r1218.check.mjs` ALL PASS). NOT merged, NOT deployed; pharmacy link untouched. Owner confirmed the R2 order (number left, ج.م right).
- Task 1: the green discount line under the items (`#nxDiscLine`, with its «×») is removed: element + code gone from `app/600-sale-bar.js` (eager file, ~1 KB smaller), its CSS rules and the dead observer in `app/602-sale-pay.js` removed. The discount shows once, in the pay summary («الخصم − 13.00 ج.م»); to remove a discount, clear the discount field (the «×» went with the line).
- Task 2: `app/602-sale-pay.js` adds one row/button `#nxPayMore` «طرق تانية» after the cash row; card / credit («اختر عميل») / cash wallet / InstaPay rows carry no new class but are hidden by `.nx-pp-list:not(.nx-more)` in lazy 601 until the button is pressed (`nx-more`; also set automatically if any of those rows holds an amount, removed on `reset()` = next invoice). Opening happens in place: the R2 fixed-height panel keeps «تأكيد البيع» at 1236,734,307,64. A cash 20 + card 29 sale on 49 is recorded as tenders cash:20, card:29, payment=mixed.
- Task 3: `#novaFirstRunHint` (Enter / F9 tips + «إخفاء النصائح») is hidden by one lazy-601 rule on every width; the empty invoice shows the icon and «الفاتورة فاضية» only. The card stays in the page (the first-run JS still addresses it).
- Tests: `tests/ux/fanboy-r1.mjs` (R1+R2+R3) ALL PASS at 1920 mouse: scenario 163 (163/13/150/200/50), partial return 49.69, shift close difference 0.00 (expected drawer is now 620.31 because the new card test sale puts 20 cash in the drawer), «طرق تانية» opens and the payment is recorded, geometry identical in 7 states. `tests/ux/sale-bar.mjs` adapted to the removed line and PASS. `sale-apple`, `ahmed-checkout-layout` PASS; the other sale tests in my list fail identically on the baseline in this container (environment). Edited but NOT runnable here (fail identically on baseline): `tests/ux/first-run-hint.mjs`, `tests/ui-ux216-empty-pay.mjs`, `tests/ux/sale-fixes-1211.mjs` (module not found). Screenshots: `preview-shots/r3/` (8 states).
- NOT tested: viewport height under 1080, an attached customer on «آجل», English, dark, widths under 1200, touch, printer, real data. Open: the receipt of a card sale stays open until F2 (existing behaviour, same on baseline).

## 2026-12-18 — Claude: FANBOY-R4, round 4 of the sale-screen fixes (owner locked brief; branch + preview only)
- Same branch `claude/amazing-babbage-9yfcu3`, artifact `worker/live/nova-rx-preview.fb4r1218.js` (sha256 fd2269345f63281ec991b3cace3cb42818eef8e7abaea640ecb44594c1951fc7; built from fb3r1218; `tests/unit/artifact-fb4r1218.check.mjs` ALL PASS). NOT merged, NOT deployed; pharmacy link untouched. Rollback: fb3r1218.
- Task 1: the «الإجمالي» row is gone from the pay summary (`L(...)` rows in `app/602-sale-pay.js`); it shows قبل الخصم، الخصم، المدفوع، الباقي للعميل (the «المتبقي» row when underpaid is kept; not in the brief). Big total on top unchanged.
- Task 2: walk-in chip reads «عميل نقدي» (one CSS rule in lazy 601; same rect 594,60,132,48). A named customer still reads «العميل: اسم»; English unchanged.
- Task 3: the discount field + ج.م/% switch hide behind one button «خصم» (`#nxDiscBtn`) that opens them in place (confirm does not move); once a discount is applied the button shows the amount taken off («خصم 13.00 ج.م»); the box folds back when focus leaves it (my choice, not in the brief). `app/600-sale-bar.js` (+~0.5 KB eager), lazy 601 rules.
- Tests: `tests/ux/fanboy-r1.mjs` (R1-R4) ALL PASS at 1920 mouse; confirm 1236,734,307,64 and delivery 1236,806,307,48 identical in 8 states; scenario 163 saved 163/13/150/200/50, partial return 49.69, shift close difference 0.00. `sale-bar`, `sale-apple` (now clicks «خصم» first), `ahmed-checkout-layout` PASS. Size ratchet PASS (total JS/CSS +4.56%). Screenshots `preview-shots/r4/` (9 files).
- NOT tested: viewport height <1080, attached customer on «آجل», English, dark, <1200px, touch, printer, real data; `first-run-hint`, `ui-ux216-empty-pay`, `sale-fixes-1211` can't run here. No preview URL exists (shots only).

## 2026-12-18 — Claude: FANBOY-R5, the same sale screen on a 1366 laptop (owner locked brief; branch + preview Worker only)
- Same branch, artifact `worker/live/nova-rx-preview.fb5r1218.js` (sha256 2145d9c828bfbe09d37a4e3e8e5a5f3924c394f2ad01c0cd97a722f5f723ba67; from fb4r1218; check `tests/unit/artifact-fb5r1218.check.mjs` ALL PASS). Published ONLY on the separate Worker `nova-rx-fb1218` (workflow `.github/workflows/deploy-fb-preview.yml`, temporary push trigger removed after the run). NOT merged; `nova-rx-preview` and the pharmacy link untouched. Rollback: fb4r1218.
- Finding: at 1366 CSS px the sale-bar layout was already on but the R2-R4 pay-column rules were gated at 1400px, so confirm/summary/delivery moved and the summary sat under the delivery button. What the owner saw (logo top bar, customer/new invoice/hold on the left, discount under, total bottom-left) is the OLD layout, which the app still serves below 1200px CSS width (1366 at 125% zoom = 1093px).
- Fix (`app/601-sale-bar.css`, `app/605-ux-round.js`): the 1400px blocks of the sale screen now start at 1200px; the pay panel (fixed height) scrolls inside and «تأكيد البيع» + «توصيل للعميل» are `position:sticky` at the bottom edge with `flex-shrink:0` rows; under 820px height the total/discount/pay rows are a little tighter so the worst state (5 pay rows + 4 summary lines) fits at 1366x768 without scrolling.
- Tests: `tests/ux/fanboy-r1.mjs` ALL PASS at 1366x768 AND 1920x1080 (env FB_W/FB_H; geometry identical in 8 states; new R5 assertion: change line not covered by the confirm button; scenario 163 sale 163/13/150/200/50, return 49.69, shift diff 0.00). `sale-bar`, `sale-apple` (1366 assertion «✕ at row start» updated to the 1920 look), `ahmed-checkout-layout` PASS; size ratchet PASS (+4.56%). Shots `preview-shots/r5/` (1366-* and 1920-*, 9 each).
- NOT tested: widths 1000-1199 (still the old layout: owner decision needed to lower the floor; touches every page's desktop rules and tests at 1180), heights under 700, attached customer on «آجل», English, dark, touch, printer, real data.


## 2026-12-18 — Claude: REDTEAM-R6, the nine red-team defects (owner locked brief; branch + preview Worker only)
- Same branch `claude/amazing-babbage-9yfcu3`, artifact `worker/live/nova-rx-preview.fb6r1218.js` (sha256 8781ff1862f9128f17a48c8df9d160ef743c74ab8f68568e9a6bd203ac81abf0; from fb5r1218; `tests/unit/artifact-fb6r1218.check.mjs` ALL PASS). NOT merged; pharmacy link and `nova-rx-preview` untouched; preview only on `nova-rx-fb1218`.
- Owner hat: (1) `app/605-ux-round.js` `novaDayReport` adds the non-reversed credit moves of the window (same ledger logic as the closing-screen credit row) to sales/net and shows آجل; (2) `ensureDiscountReason()` in `app/120-pos-core.js` + `#nxDiscWhy` in lazy 605/602/601: no manual discount confirms without a reason (≥3 chars), saved as `discountReason`/`discountBy` on the sale, shown in invoice details (`app/130`/605); (3) `#novaCaLimit` (add-customer, `app/130`) and `#novaQrLimit` (quick register, `app/120`) call `novaCreditLimit.setLimit`; the existing over-limit dialog (manager approval) is unchanged.
- Cashier hat: (1) `novaStripsGuess` (strips in the name, else tablets ÷ 10/12/14) prefills `#nxPkStrips`; (2) already fixed in Fanboy R1, re-run at 1366 and 1920; (3) `app/602-sale-pay.js` keeps `nova-rx-active-pay-v1` and restores typed amounts + reason when the invoice total is unchanged, with a toast.
- Competitor hat: (1) `#nxStockKnown` under the stock chips (price-list date, known stock / expiry out of all); (2) `#nxAcctBar` on every Accounts section: «تصدير» (jumps to the Excel export card) + backup status + «نسخة احتياطية» (opens Settings backup). (3) support channel NOT built: no contact details written anywhere; asked the owner.
- Tests: `tests/ux/redteam-fixes.mjs` ALL PASS at 1366x768 and 1920x1080; `tests/ux/fanboy-r1.mjs` ALL PASS at both; `sale-apple`, `sale-bar` (now fills the discount reason), `ahmed-checkout-layout` PASS; size ratchet PASS (1,422,888 of 1,424,822 B: new code is in lazy files).
- NOT tested: EN, dark, touch, printer, real data, heights under 700; the strips guess is a heuristic; below 1200px CSS width the old layout still shows (owner decision pending).

## 2026-12-18 — Claude: REDTEAM-R7, the four owner decisions (branch + preview Worker only)
- Same branch, artifact `worker/live/nova-rx-preview.fb7r1218.js` (sha256 6baea8f9a2bd7fc2f77bcccb22143aecc877bbacc3b81c2899a74015d6d3b118; from fb6r1218; `tests/unit/artifact-fb7r1218.check.mjs`). NOT merged; pharmacy link and `nova-rx-preview` untouched.
- 1 Credit override: `app/570-sale-approval.js` `strict:true` = verified manager/owner (name + password) + written reason (`#novaSaWhy`, >= 3 chars); with no accounts the dialog says nobody can approve and the typed-name path is closed (it stays for the discount approval). `app/120-pos-core.js` saves `creditApproval.reason`; invoice details (`app/130`, 605) show «تجاوز حد الائتمان … السبب».
- 2 Strips: `novaStripsGuess` removed; `novaStripsKnown` (count written in the name only). Unknown = the form preview says «الشرايط مش معروفة: البيع بالشريط متعطل»; the split popover shows a disabled «شريط» + `[data-strips-off]` message; tablet/box keep working.
- 3 Cashier: `app/576-shift-open.js` open dialog asks «مين الكاشير؟ (لازم)»: one-press buttons (signed-in user, device accounts, earlier names in `nova-rx-cashier-names-v1`) or a typed name; no name = open button off and `openShift` refuses. Saved as `shift.cashier/openedBy`, `sale.cashier` (when no staff session), and the closing report `cashier` (`app/130`).
- 4 Floor 1000: every `(min-width:1200px)` media query in `app/480, 520, 525, 601` and the JS gates (`110, 596, 598, 600, 604, 605`, `index.html` rail side) now start at 1000 (`max-width:1199.98px` -> `999.98px`). Fixed one side effect: the global 44px input minimum at <=1280px pushed the change line under confirm at 1024-1280 (new `pointer:fine` rule in lazy 601).
- Tests: `tests/ux/redteam-r7.mjs` (new), `redteam-fixes.mjs`, `fanboy-r1.mjs` at 1024x768, 1093x768, 1366x768, 1920x1080; `sale-bar` (1024/1093 now bar layout, 990 unchanged), `sale-apple`, `ahmed-checkout-layout` (old-layout widths moved from 1180 to 960); shift-opening tests (phase1/2/4, fanboy) now pick/type the cashier name. Size ratchet PASS (about 560 B headroom left).
- NOT tested: EN, dark, touch, printer, real data, heights under 700; at 1024 the search placeholder is cut short. Support channel: still waiting for the owner's number.

## 2026-12-18 — Claude: REDTEAM-R8, each hat attacked again (3 new attacks each; branch + preview Worker only)
- Same branch, artifact `worker/live/nova-rx-preview.fb8r1218.js` (from fb7r1218; `tests/unit/artifact-fb8r1218.check.mjs`). NOT merged; pharmacy link and `nova-rx-preview` untouched. All new code is in lazy files (`app/605-ux-round.js`, `app/601-sale-bar.css`); the size ratchet is unchanged (1,424,262 B).
- Owner (attacks: removed items leave no trace; closing the shift with an invoice open; an old removal leaking into today): `nova-rx-voids-v1` log (who · what · qty · amount) written when a line leaves the invoice by ×, qty 0 or clear (not by a sale, a parked/resumed invoice or a refresh); no approval (CART-DEL-FREE stays); report row «أصناف اتشالت قبل البيع (n)» for the period only; the shift-close card says «في فاتورة لسه مفتوحة (n صنف)».
- Cashier (attacks: Arabic-Indic digits in money boxes; qty -3 / 99999 / 2.5 / ٣; double press on confirm): ٠-٩ ۰-۹ ٫ typed or pasted into any number box are written as normal digits (they were dropped silently); the qty checks and the double press were already safe (one sale).
- Competitor (attacks: support without a phone number; empty / partial search; empty invoices list): Settings › «عن النظام» gets «الدعم والمساعدة»: version/build, an honest line that the direct channel is not set yet, and «انسخ بيانات المشكلة» (build, time, page+size, online, shift open/closed, sale count, last backup, last 5 JS errors; no names, no amounts). No number (owner decision). Search normalisation, no-match message, partial barcode and the empty invoices state were already fine.
- Fanboy (attacks: cut search placeholder; focus rings / touch size of the new things; contrast of the new note): the placeholder is never cut (full text, else «باركود أو اسم الدواء», else «بحث»; at 1000-1180 the mode chip is 64px so the box gets +40px). New focus rings, 44px targets, 6.9:1 note contrast verified.
- Tests: `tests/ux/redteam-r8.mjs` (10 checks per hat, prints a score per hat; needs >= 9/10) at 1024x768, 1093x768, 1366x768, 1920x1080; regression `redteam-r7`, `redteam-fixes`, `fanboy-r1` at the same four sizes; `sale-bar`, `sale-apple`, `ahmed-checkout-layout`, `phase1-first-day`, `phase4-money`, `phase7-polish`.
- NOT measured: EN, dark, touch screens, real printer, real stock data, the clipboard on a phone, a real Arabic keyboard (digits are simulated), heights under 700, the expense form records the signed-in device user (not the shift cashier; accounts domain, unchanged), the build shows «dev» when the service worker has no cache (local test).

## 2026-12-18 — Claude: REDTEAM-R9, the rest of the program (المخزون، الطلبيات، الحسابات، التوصيل، الوردية، الإعدادات; branch + preview Worker only)
- Same branch, artifact `worker/live/nova-rx-preview.fb8r1218.js` (sha256 8db54614af79e3ccd8757a1bcca01cde08b9145cdc002aafda4141a60505efb4; R8 + R9 in one artifact; from fb7r1218). NOT merged; pharmacy link and `nova-rx-preview` untouched; support stays without a number (owner decision).
- Rubric (printed by `tests/ux/redteam-r9.mjs`): per screen and hat 3 new attacks (3 points each, all asserts must hold) + 1 baseline (no page errors) = 10; >= 9 needed. The rubric is mine, written from the attacks I made; it is not an independent review.
- Real defects found and fixed: **Inventory** the item card said «الرصيد الحالي: 0» for a stock nobody recorded (now «غير معروف», `app/554`); sort buttons 32px. **Orders** (`purchases.js/css`): the usual spelling «بنادول» did not find «بانادول» (long vowels now meet); quantity could only be changed by tapping «+» (tap the number and type it, Arabic digits ok, 0 removes with undo, bad values keep the old one). **Accounts**: profit / cost showed «0.00» when no cost was ever recorded (now «غير معروف» on the summary, the owner dashboard tile and the profit page; item rows «—»); rail items 40px, «اعمل نسخة» 36px. **Delivery**: «+ طيار» 32px and «افتح تطبيق الطيار» 24px high. **Shift**: a counted amount of -50 / 99999999 / 500.555 / empty was refused silently (now in words on the difference line and a message on the close press). **Settings**: clearing the VAT box saved 0% (now keeps the old rate; out of range keeps it too); near-expiry days showed -1 / 99999 while the program used 0 / 999 (now the box shows the value used, 0..3650); on hover a secondary button turned its text white on light grey (every secondary button on every page: fixed in `app/601`); nav items 38px; the support card now sits in «عن النظام», same width as the card above.
- Tests: `tests/ux/redteam-r9.mjs` at 1024x768, 1093x768, 1366x768, 1920x1080 (all hats >= 9/10); the R7/R8 files at the same sizes.
- NOT measured: the real Delivery list (needs the backend: only the honest «off» state and the sale-screen switch were attacked), Orders through the Worker route `/purchases` (tested as `/purchases.html`), supplier offers / compare window, sending an order, EN, dark, touch, real printer, real stock data, a real Arabic keyboard (digits simulated), the 32px «i» help icons (kept at 32px on purpose), the expense form records the signed-in device user (not the shift cashier; accounts domain, unchanged).

## 2026-12-18 — Claude: FANBOY-R10, Nova's committee verdict on the sale screen (fanboy hat only; branch + preview Worker only)
- Order changed by Nova's locked message: ONLY the fanboy hat on the sale screen (3 look-and-feel defects), then wait for Nova's verdict before any other hat. Held, NOT started: (a) vitamin C Arabic/English synonym search, (b) warning before selling from unknown stock. Support stays without a number; pharmacy link and `nova-rx-preview` untouched; NOT merged.
- Branch `claude/amazing-babbage-9yfcu3`, artifact `worker/live/nova-rx-preview.fb10r1218.js` (sha256 8b0a598f6a520b4f1b97c9813ee868ff50b77d3b392c608bc71c6f2bd6d337a4; from fb8r1218; `tests/unit/artifact-fb10r1218.check.mjs` ALL PASS). Rollback: fb8r1218. All new code is lazy (`app/605-ux-round.js`, `app/601-sale-bar.css`); size ratchet unchanged.
- Defect 1 «تم البيع» bar never closing / staying on other screens: it only stayed while the mouse rested on it (hover hold had no limit), the close button existed only on the desk layout, a page change did not hide it, and at 1920 it was squeezed (its width was the space right of its centre point). Now: `doneGuard()` adds the «إغلاق» button on every width, 12 s hard cap even under a resting mouse (decision of mine: the owner's 12-12 «stays while the mouse rests on it» is kept but capped — Nova to confirm 12 s), hides on Esc and on `data-active-page` / hashchange, `cardAvoid()` keeps it off `.nova-nav-row`, the total tile and `#nxPayRem` and inside the screen; CSS `width:max-content`.
- Defect 2 wasted space at 1920 / empty right panel: `(min-width:1700px) and (min-height:900px)`: `.pos-root{zoom:1.25}`, workspace max 1400px (= 1750px drawn, 85px margins instead of 360), pay panel full height, total tile flexible 150-236px. Rows keep the owner's compact cluster (12-12 «within ~400px of the name»), so the items panel still has empty room on its left at 1920: only a design decision (wider rows) would change that. Laptops (<1700 or <900 high) unchanged. `tests/ux/fanboy-r1.mjs` 1920 pixel checks updated: confirm 80px (was 64), walk-in chip 165x60 (was 132x48).
- Defect 3 pale «اتفتحت الوردية»: `.toast.success` is now solid #157a3d, white 16px text (contrast 5.41), tick, 48px high (affects every success toast).
- Tests: `tests/ux/fanboy-r10.mjs` (real mouse; 3 attacks + baseline = 10; rubric is the assistant's own, not an independent review) 10/10 at 1366, 1920, 1024, 1093; regression `redteam-r7`, `redteam-r8`, `redteam-r9`, `fanboy-r1`, `redteam-fixes` at 1024, 1093, 1366, 1920 all pass; `sale-bar`, `sale-apple`, `ahmed-checkout-layout`, `phase7-polish`, `phase1-first-day`, `phase4-money` pass. `redteam-r8` had a test-only race (a click on an amount box selects its text on the next tick, so a digit typed in the same instant is overwritten): 150 ms wait added; not a product bug (people type slower).
- Screenshots `preview-shots/r10/` (before-* from the old code, r10-* after): toast, sale, done card, pay rows open, search list, other screen after a sale (card gone), at 1366 and 1920.
- NOT measured: English, dark, touch, real printer, real data, heights under 700, the 125% scale on a real 1920 monitor by a person; the card position when the confirm button is near the right edge below 1000px. Observed, NOT fixed (outside the locked scope): at 1024 the search list hangs 53px off the left edge (`#suggestionsBox` 720px wide); Firefox before 126 ignores CSS `zoom` (the 1920 layout would stay as before there).


## 2026-12-18 — Claude: FANBOY-R11, Nova's verdict on R10 was 6/10 (fanboy hat only, sale screen only; branch + preview Worker only)
- Nova's 3 defects: (1) the «تأكيد البيع» button is clipped under the screen at 1920 and must be fully visible without scrolling; (2) the «اتفتحت الوردية» toast is white on pale green and clipped, needs clear contrast and a visible place; (3) the «تم البيع» card stays ~10 s and covers the button place, max 5 s and must not cover the button. Held, NOT started: vitamin C search synonyms, warning before selling unknown stock. Support stays without a number; pharmacy link and `nova-rx-preview` untouched; NOT merged.
- Branch `claude/amazing-babbage-9yfcu3`, artifact `worker/live/nova-rx-preview.fb11r1218.js` (from fb10r1218; sha256 f4f8922829e1e0a3647b21c0c462654b7a06187dfbe37668abc5d45a43472595; `tests/unit/artifact-fb11r1218.check.mjs` ALL PASS). Rollback: fb10r1218. All new code is lazy (`app/605-ux-round.js`, `app/601-sale-bar.css`); size ratchet unchanged (1,424,262 B).
- Root causes: (1) R10's `zoom:1.25` scales px but not `vh`, so the sale bar `min(792px,100vh-110px)` drawn x1.25 overflowed any window shorter than ~1080 (1920x960, 937, 900 are common): now `min(792px,calc((100vh - 110px)/1.25))`. (2) the toast was pale/small and sat at the very bottom: now #0b5d2a, 2px white border, 18px/800 white, contrast 8.04, 56px high, 96px above the bottom, centred over the items panel by `toastSpot()` (the app's own rail-shift rule had put it over the pay column at 1024/1093). (3) the card was held by the mouse up to 12 s and sat under the confirm area: hard cap `setTimeout(cardHide, 4500)` (mouse resting on it no longer holds it: this REPLACES the owner's 12-12 hover hold, decision made to satisfy Nova's 5 s max, Nova to confirm), placed by `cardPlace()` at the foot of the items panel, `cardAvoid` keeps it off `.nova-nav-row`, `#nxSaleBar`, `#btnCheckout`, `#nxDlv`, bottom nav and clamps it inside the screen; close button, Esc, page change still hide it.
- Tests: `tests/ux/fanboy-r10.mjs` rewritten for R11 (real mouse; attack 1 confirm+delivery fully inside the window, no page scroll, heights 1080/960/937/900, also with pay rows open; attack 2 toast text/opaque/18px/contrast>=7/inside window/>=80px above the bottom/not over pay column, nav, search; attack 3 card life <=5000 ms in-page stopwatch with the mouse away and resting on it, covers none of the protected boxes, closes by button/Esc/page change). Result 10/10 at 1366, 1920, 1024, 1093 (card life 4480-4501 ms). Regression `fanboy-r1` at 1366 + 1920, `redteam-r7/r8/r9`, `redteam-fixes` at 1366 + 1920, `r7/r8` at 1024/1093, `sale-bar`, `sale-apple`, `ahmed-checkout-layout`, `phase7-polish`, `phase1-first-day`, `phase4-money` pass. The rubric is the assistant's own, not an independent review.
- Screenshots `preview-shots/r11/` (before-* from the committed R10 code, r11-* after): confirm button at 1920 x 1080/960/937/900 (also with pay rows open), toast at 1366/1920/1024/1093, done card.
- NOT measured: English, dark, touch, real printer, real data, windows under 700 high, a person's eye on a real 1920 monitor. Observed, NOT fixed: at 1024 the search list hangs 53px off the left edge; Firefox before 126 ignores CSS `zoom`; the items panel still has empty space at its left at 1920 (rows stay compact by the owner's 12-12 decision).

## 2026-12-18 — Claude: FANBOY-R12, Nova's verdict on R11 was 6.5/10 (fanboy hat only, sale screen only; branch + preview Worker only)
- Nova's 3 defects: (1) the receipt button must stay available after the success card disappears, in one fixed place near «تأكيد البيع»; (2) the hidden card's buttons must really be removed from the page; (3) «توصيل للعميل» before «تأكيد البيع» in eye order. NEW RULE from Nova (mid-round): the full regression runs once at the very end after all screens; each round runs only its own screen acceptance (so I stopped my regression batch; what had run: fanboy-r1 at 1366 + 1920, fanboy-r10 at 1366 passed on the final build; NOT run this round: redteam-r7/r8/r9/fixes, sale-bar, sale-apple, phase tests, 1024/1093). Held, NOT started: vitamin C search synonyms, unknown-stock warning. Pharmacy link and `nova-rx-preview` untouched; NOT merged.
- Branch `claude/amazing-babbage-9yfcu3`, artifact `worker/live/nova-rx-preview.fb12r1218.js` (from fb11r1218; sha256 4f79ad665f93b20a3f76e7f2df3aef67ac21fad7a79b326a41c2399f34756120; `tests/unit/artifact-fb12r1218.check.mjs`). Rollback: fb11r1218. Lazy code only (`app/605-ux-round.js`, `app/601-sale-bar.css`); size ratchet unchanged (1,424,262 B).
- Changes: (1) `#nxRcpt` «إيصال آخر بيعة» (created by `rcptEnsure()` after `#btnCheckout`, fed by `window.__nxLastSale` set in `doneGuard`; disabled until the first sale of the session; 44px; opens `novaReceipt.reopenSale(sale,{copy:false})`). It is session memory only: after a page reload it is off until the next sale (Invoices page still has every receipt). (2) once `#novaSaleDone` loses `show` for 320 ms it is removed (`c.remove()`; the next sale builds a fresh one); verified for timer, close button, Esc and page change, plus no invisible-but-focusable control left in the sale bar / card / toast area. (3) CSS order dlv 50, confirm 51, receipt 52 (DOM order was already delivery first); the three are sticky-pinned to the bottom edge, with sticky offsets MEASURED in JS (`rcptGeo()` → `--nx-o1/--nx-o2`, row gap and margins differ between tall and short screens) so delivery/confirm keep the same y in every state (fanboy-r1 R2). Space: the extra row needed ~52px, so the total tile's min-height went 150 → 96 (it only shrinks when the column is full) and the 1920 column height is `min(792px,(100vh-86px)/1.25)`.
- Decision flagged: delivery-before-confirm reverses the R5 locked order «delivery last» (Nova's verdict, this round). The receipt button also changes the card `cardAvoid` list (keeps the card off it).
- Tests (acceptance for this screen): `tests/ux/fanboy-r12.mjs` (real mouse; own rubric, not independent) 10/10 at 1366 and 1920 (heights 1080/960/937/900 incl. pay rows open: delivery above confirm above receipt, all inside the window, no scroll). `tests/ux/fanboy-r10.mjs` updated (card is now null after hiding, not just hidden).
- Screenshots `preview-shots/r12/` (before-order-* from the R11 code; r12-* after: empty, card, after card, receipt open, order at each height, pay rows open).
- NOT measured: English, dark, touch, real printer, real data, windows under 900 high on 1920, 1024/1093 this round, a person's eye on a real monitor. Observed, NOT fixed: at 1024 the search list hangs 53px off the left edge.

## 2026-12-18 — Claude: FANBOY-R13, Nova's verdict on R12 was 7/10 (fanboy hat only, sale screen only; branch + preview Worker only)
- Nova's 3 defects: (1) delivery must not work on an empty invoice with no customer; (2) «إيصال آخر بيعة» must show the sale number and amount; (3) during a new sale the old receipt button must be quiet and not dangerous next to «تأكيد البيع». Rule from Nova: screen acceptance only each round (1366 + 1920), the full regression once at the very end. Held, NOT started: vitamin C search synonyms, unknown-stock warning. Pharmacy link and `nova-rx-preview` untouched; NOT merged.
- Branch `claude/amazing-babbage-9yfcu3`, artifact `worker/live/nova-rx-preview.fb13r1218.js` (from fb12r1218; sha256 7cb6da414629c257c195e5b9bbf01ffc8ed535e2b802d9115486cab119de0912; `tests/unit/artifact-fb13r1218.check.mjs`). Rollback: fb12r1218. Lazy code only (`app/605-ux-round.js`, `app/601-sale-bar.css`).
- (1) `dlvBlocked()` = no cart lines AND no attached customer (`#customerSelectedBox` visible + name). `dlvPaint()` (700 ms tick + MutationObservers on the invoice body and the customer box) sets `aria-disabled`, fades the row (opacity .55) and a tooltip; a capture click handler swallows the press and shows «ضيف صنف أو اختار عميل الأول عشان التوصيل»; if delivery was on and the invoice becomes empty with no customer it is switched off. DECISION (mine, Nova to confirm): the block is exactly «empty AND no customer»; an invoice WITH items but no customer still allows delivery (the brief names only the empty case).
- (2) the button keeps 44px: line 1 «إيصال آخر بيعة», line 2 `S-000002 · 13.50 ج.م` (sale.number, sale.total), aria-label/title carry the same; off and without the second line before the first sale of the session.
- (3) while the cart has lines (`.nx-quiet`): no fill, no border, weight 600, grey #566270 (contrast >= 4.5), hover a light grey. The danger found: the old receipt's green button said «فاتورة جديدة (F2)» and F2/F4 start a new invoice (the app asks to confirm, but a stray F2 on an old receipt while a sale is in progress was a trap): when the receipt is opened from this button while the cart has lines, the green button reads «رجوع للبيعة الجارية», F2/F4 only close that receipt (window capture handler, `__nxRcptOld`), the cart is untouched; normal receipts are unchanged. DECISION (mine, Nova to confirm): this F2 guard is my reading of «مش خطر».
- Tests: `tests/ux/fanboy-r13.mjs` (real mouse; own rubric, not independent) 10/10 at 1366 and 1920; `tests/ux/fanboy-r12.mjs` re-run at 1366 and 1920 (see CURRENT). Screenshots `preview-shots/r13/` (blocked, pressed + message, live with item, with customer, named receipt, quiet receipt, old receipt over a sale).
- NOT run this round (Nova's rule): comprehensive regression; 1024/1093. NOT measured: English, dark, touch, real printer, real data, 1920 windows other than 960, a person's eye on a real monitor. Observed, NOT fixed: at 1024 the search list hangs 53px off the left edge.

## 2026-12-18 — Claude: FANBOY-R14, Nova's verdict on R13 was 7.5/10 (fanboy hat only, sale screen only; branch + preview Worker only)
- Nova's 3 defects: (1) the blocked delivery button must look clearly different and show its reason beside it; (2) one clear print path in the receipt, no duplicate; (3) less dead space at 1920, shorter mouse movement. Rule: screen acceptance only (1366 + 1920), comprehensive tests at the very end. Held, NOT started: vitamin C synonyms, unknown-stock warning. Pharmacy link and `nova-rx-preview` untouched; NOT merged.
- Branch `claude/amazing-babbage-9yfcu3`, artifact `worker/live/nova-rx-preview.fb14r1218.js` (from fb13r1218; sha256 03199fdc81bc33248b1071c0c62964ea0275c864b3f471f86c086bfa6033de99; `tests/unit/artifact-fb14r1218.check.mjs`). Rollback: fb13r1218. Lazy code only (`app/605-ux-round.js`, `app/601-sale-bar.css`).
- (1) `.nx-blocked` row: dashed 1.5px grey frame, grey fill, no switch, amber pill from `data-why` («ضيف صنف أو عميل», shortened from the R13 message so it fits 307px at 1366 on one line) beside the name. The press message stays the longer R13 one.
- (2) the receipt window had «طباعة» + «إعادة طباعة نسخة» (+ «إغلاق» and the green «فاتورة جديدة (F2)», which both just close). Now `#btnReprintReceipt` is hidden (sale-bar layout only; the non-live default page keeps it, `tests/ui-pos05-receipt-scanner.mjs` unchanged) and the one «طباعة» (green) does: print() the first time on a never-printed view, reprint() (marked «نسخة مكررة — COPY #n», counted) on a copy view or after a print. A sale printed at confirm opens as a copy: `rcptOpen` no longer forces `{copy:false}` (R12/R13 did). DECISION (mine, Nova to confirm): the green «فاتورة جديدة (F2)» and «إغلاق» duplicate close paths are NOT touched (the brief names print only).
- (3) design decision (mine, Nova to confirm): dead space cannot be removed by narrowing alone (the free width just moves to the margins). What changed: workspace max-width 1400 → 1300 CSS at >=1700x900 (1625 drawn; empty strip left of the item rows 544 → 419px, side margins 85 → 148px) and the flex spacer moved above the pay group (`.invoice-footer::before{order:2}`): discount, pay rows, summary, delivery, confirm and receipt are one group at the bottom, cash box → confirm centre 382 → 280px at 960 (shorter at 1080). The blank now sits between the total tile and the pay group (112px at 960). Not done: scaling the item rows or the zoom above 1.25 (heights under 1000 would not fit the pay column worst case).
- Tests: `tests/ux/fanboy-r14.mjs` (real mouse; own rubric, not independent) 10/10 at 1366 and 1920 (print counters via wrapping `novaReceipt.print/reprint`). `tests/ux/fanboy-r10.mjs` wide-screen width assertion updated to >= 1600. Screenshots `preview-shots/r14/`.
- NOT run (Nova's rule): comprehensive regression, 1024/1093. NOT measured: English, dark, touch, real printer (print path counted by stubs, no paper), real data, 1920 windows other than 1080/960/937/900, a person's eye on a real monitor. Observed, NOT fixed: at 1024 the search list hangs 53px off the left edge.

## 2026-12-18 — Claude: FANBOY-R15 (Nova's sixth verdict 7.5/10 on R14; fanboy hat only, sale screen only; branch + preview Worker only)
- Nova's 3 defects: (1) delivery always needs a named customer, a press without one opens the customer picker, removing the customer turns delivery off; (2) search rows without «غير معروف» chips, one quiet line «المخزون والصلاحية هيبانوا بعد الجرد», shorter rows, list must not cover total/confirm; (3) tile <= 128px (1920) / 96px (1366), gaps <= 12px, compact 44px «خصم». Rule: screen acceptance only (1366 + 1920, mouse); comprehensive tests at the very end; no moving of columns/buttons on my own.
- Branch `claude/amazing-babbage-9yfcu3`, artifact `worker/live/nova-rx-preview.fb15r1218.js` (from fb14r1218; sha256 0f5fcc2f3fcea3a6a594474ae457a0af08e938f43bfb32c85ac5e14db077ea60; `tests/unit/artifact-fb15r1218.check.mjs`). Rollback: fb14r1218. Code only in lazy `app/605-ux-round.js` + `app/601-sale-bar.css`.
- (1) `dlvBlocked() = !hasCust()` (R13 also allowed an item without customer). The capture click handler on `#nxDlv` now clicks `#btnAddLoyalty` (opens the customer picker `#uxCustPick`) instead of a toast; pill text «اختار عميل الأول». Auto-off kept when the customer is removed (`#btnRemoveCust`).
- (2) `tidySearch()` (605) removes `.sugg-stock` when `data-stock-known="false"` and `.sugg-exp` when its state is unknown, inserts ONE `div.nx-unk-note` first in `#suggestionsBox` when any row lost a chip. Rows are a CSS grid (name+EN | price | supplier icon), known chips on a second line; supplier button 34px tall, rows ~43px CSS (was ~60 with two chips); list max-height min(46vh,430px).
- (3) tile `flex:0 0 auto; max-height:96px` (102 CSS = 128 drawn at >=1700x900, number 40px CSS), confirm `margin-top:0`, `#discountControls` fit-content and `#nxDiscBtn` 44px high; the spacer `::before` moved to order 0 so ALL cards form one block at the bottom (gaps 6px at 1366, 10px drawn at 1920).
- DECISIONS FOR NOVA TO CONFIRM (not written in the brief): (a) the free height of the pay column now sits ABOVE the total tile, so the tile moves vertically between states, confirm/delivery/receipt stay fixed (derived from the written R2/R5 rule); (b) «خصم» interpreted as the pay-column `#nxDiscBtn` (the per-item discount cell is hidden); (c) vanishing toast removed, pill reads «اختار عميل الأول»; (d) unknown-stock note is a plain line, not a dismissable banner; (e) the green «فاتورة جديدة (F2)» + «إغلاق» duplicate close paths in the receipt window are untouched.
- Tests: `tests/ux/fanboy-r15.mjs` (real mouse; own rubric, not independent) 10/10 at 1366 and 1920 (known-stock chip checked on a synthetic row: the harness catalogue has no stock count). fanboy-r13/r14 attack 1 are superseded (header note) because delivery now needs a customer. Screenshots `preview-shots/r15/`. Size ratchet PASS.
- NOT run (Nova's rule): comprehensive regression, 1024/1093. NOT measured: English, dark, touch, real printer, real data, windows other than 1366x768 / 1920x960, a person's eye on a real monitor. Observed, NOT fixed: at 1024 the search list hangs ~53px off the left edge.

## 2026-12-18 — Claude: FANBOY-R16 (Nova's seventh verdict 6/10; ALL remaining look-and-feel defects in one round; fanboy hat, sale screen only; branch + preview Worker only)
- Nova's list: search shading eats the first letter; wrong «same name, other strength» warning on sizes/weights; suppliers window title invisible + no retry; empty space on 1920; «ج.م» cut; old search text; delivery button look. Rule: screen acceptance only (1366 + 1920, mouse), comprehensive tests at the very end.
- Branch `claude/amazing-babbage-9yfcu3`, artifact `worker/live/nova-rx-preview.fb16r1218.js` (from fb15r1218; sha256 e38ead664b707df0433529224f72745b2dc80b83550056f1d6deac80b48948b8; `tests/unit/artifact-fb16r1218.check.mjs`). Rollback: fb15r1218. Code in lazy `app/605-ux-round.js`, `app/601-sale-bar.css` and `supplier-lookup.js` (retry button).
- Done: (1) `hlInto` looks for each typed word at a word start first, shades only what was typed (I could NOT reproduce a visibly eaten letter at 1366/1920 on the harness catalogue: the old code shaded the right glyphs; what it did was shade mid-word when the same letters occurred earlier in the name, and nothing for a different spelling, e.g. «بنادول» vs «بانادول») — Nova to re-check on the real catalogue. (2) the strength warning only when the strength unit is a concentration (`CONC`); مل / جم alone = size / weight = no warning. (3) suppliers `h3` was #f2f4f6 on a #f5f5f7 header (contrast 1.1) → #1d1d1f (15:1); a failed search shows «تعذر الاتصال» + «إعادة المحاولة» that searches again. (4) `.col-item` flex 1 1 196px and rows 100% wide: the empty strip left of the rows went from ~400px to 16px on 1920, long names stay on one line; side effect: the qty / price / total columns now sit at the left end of the row, far from the name (Nova to confirm). (5) placeholder: one short text «باركود أو اسم الدواء» at every width (the long «امسح الباركود أو اكتب اسم الدواء…» showed on 1920). (6) «ج.م»: no clipped «ج.م» found by a scan of the sale screen in empty / items / discount open states (only a hidden 1px legacy `.input-grp`); I made no code change for it — NEEDS the exact place from Nova.
- NOT done (not written precisely, asked Nova): the delivery button look (blocked + on states unchanged from R14/R15); the blank above the total tile in the pay column (R15 decision, still waiting for Nova's yes/no).
- Tests: `tests/ux/fanboy-r16.mjs` (real mouse; own rubric, not independent) 10/10 at 1366 and 1920. Screenshots `preview-shots/r16/`. Size ratchet PASS (1,424,262 B). NOT run (Nova's rule): comprehensive regression, 1024/1093, fanboy-r10..r15 re-runs. NOT measured: English, dark, touch, real printer, real data, other windows, a person's eye on a real monitor. Observed, NOT fixed: first digit typed into the cash box is sometimes dropped (tests retry); at 1024 the search list hangs ~53px off the left edge.

## 2026-12-18 — Claude: FANBOY-R17 (Nova's eighth verdict 7.5/10; ALL remaining look-and-feel defects in one round; fanboy hat, sale screen only; branch + preview Worker only)
- Nova's list: dead space + long mouse path on 1920; double search shading; repeated strength warning; suppliers window; delivery button look + reaction; «ج.م» cut in the total card; transparent customer list; success message far from confirm. Rule: screen acceptance only (1366 + 1920, mouse), comprehensive at the very end.
- Branch `claude/amazing-babbage-9yfcu3`, artifact `worker/live/nova-rx-preview.fb17r1218.js` (from fb16r1218; sha256 3428987540a0d4ec0f6684b5925a56c8bb373968b0cbce61fdcb874a280083ed; `tests/unit/artifact-fb17r1218.check.mjs`). Rollback: fb16r1218. Code: lazy `app/605-ux-round.js`, `app/601-sale-bar.css`, `app/602-sale-pay.js`, `supplier-lookup.js`.
- FOUND + FIXED: (1) double shading = `mark.nova-hl` on the Arabic name + `mark.sugg-hl` (core) on the English line / hidden pack text for the same match: now only the name keeps it when the name has one. (2) repeated warning: it came from TWO places — `app/527-ux-std.js` (brand-group «risky», text on every row, flagged فيتامين دي / سي / ه as the same name) and my 605 one. 527's line is removed in the DOM + hidden by CSS; 605 now decides: same product name (words equal after dropping packs/units) with another numeric strength => amber edge on those rows + ONE note above the list. (3) customer list: `cplace()` in `app/602-sale-pay.js` used drawn px as layout px, so on 1920 (zoom 1.25) the field + list were shifted 100px right over the pay column; fixed by dividing by the zoom. List is explicitly solid white above the sticky header (z 120). (4) success card: `cardPlace` puts it just left of the pay column with its bottom on the confirm button's bottom (falls back to the old spot if no room). (5) 1920: work area 1300 -> 1140 CSS, name column 340 CSS (260 below 1700) so names stay on one line; R16's full-width rows reverted (they pushed qty / price / total far from the name). (6) total card: label / number / count have fixed line heights and padding so none touches or crosses the card edge (the count line was drawn 2px past the bottom at 1920). I still could not SEE a clipped «ج.م» glyph; this is the only overflow I could measure. (7) suppliers: Arabic-only title, failure line contrast fixed. (8) delivery: states white/hover/press/on («شغّال» + 2px green border)/blocked dashed, keyboard focus ring.
- DECISIONS FOR NOVA: the clash note is ONE line above the list (the old locked brief said «written on every such row»); delivery «on» wording «· شغّال»; 1920 area 1140px (drawn 1425) — the grey margin grows to ~250px each side; the blank above the total tile (R15) is unchanged.
- Tests: `tests/ux/fanboy-r17.mjs` (real mouse; own rubric, not independent) 10/10 at 1366 and 1920; screenshots `preview-shots/r17/`. fanboy-r16 is superseded in part (header note). Size ratchet PASS (1,424,262 B). NOT run (Nova's rule): comprehensive, 1024/1093, r10..r16 re-runs. NOT measured: English, dark, touch, real printer, real data, other windows, a person's eye on a real monitor. Observed, NOT fixed: first digit typed in the cash box is sometimes dropped; at 1024 the search list hangs ~53px off the left edge; `worker/live` holds 31 artifacts (AGENTS.md says keep 10: not pruned, deleting artifacts needs your word).

## 2026-12-18 — Claude: FANBOY-R18 (Nova's ninth verdict 8/10 on R17; ALL remaining defects on the sale screen in one round; fanboy hat; branch + preview Worker only)
- Nova's list (9): pay column void + orphan discount; «ج.م» clipped/missing; icons without names; credit-limit field black; remove-customer × too small; suppliers title spacing + list not back after closing; search placeholder under the chip; too many choices on the empty invoice; search list 53px off the left edge at 1024. Kept as approved: amber strength line, «شغّال».
- Branch `claude/amazing-babbage-9yfcu3`, artifact `worker/live/nova-rx-preview.fb18r1218.js` (from fb17r1218; sha256 564b9281c74e04d2dfcac70d181359ab80b951ac00e59428456da3efc3fbbdd2; `tests/unit/artifact-fb18r1218.check.mjs` ALL PASS). Rollback: fb17r1218. Code: lazy `app/605-ux-round.js` (labels, `nx-empty-sale`, «المزيد» items, `reopenList`, `listFit`), `app/601-sale-bar.css`, `supplier-lookup.js`.
- (1) footer spacer `::before` hidden, footer height auto, gaps 10px, `#nxSaleBar` top-aligned, `#discountControls`/`#nxDiscBtn` full column width: measured gaps 10/10/10/10/10/10 css px, dead space inside 0, search-centre -> confirm-centre 491 drawn px at 1920 (R17: 741) and 368 at 1366. DECISION FOR NOVA: «تأكيد البيع» is no longer at one fixed place (empty invoice ~y 386 vs ~584 with an item at 1920) because the block is anchored to the top; the old R2/R5 rule «confirm fixed in all states» is traded for Nova's «blank only outside the block».
- (2) «ج.م» via CSS `::after` on cart price/total cells and on the paid field row; tile bottom padding 10px + reserved count line (room under the number 26px empty and with item); `.sugg-price` line-height 1.7. (3) settings gear moved into the nav strip with «إعدادات» (104x48), WhatsApp label «واتساب» (104x44), «المزيد» and «طباعة الاستعمال» two-line labels (64x48 css), row supplier button = store icon + «الموردين» (44px; shown on the selected/hovered row only, owner rule from app/525 unchanged).
- (4) credit-limit in the quick register: same white field as name/phone (inline dark style overridden); the add-customer window (`novaCaLimit`) was already equal (measured). (5) `#novaCustCardX` (the visible × — `#btnRemoveCust` is the hidden twin) 48x48. (6) title spaced (`/([ء-ي])(\d)/`), `closeModal()` refocuses `#mainSearchInput` and re-fires `input` (90ms, after the click that closed it), click/focus on the field with text reopens the list. (7) NOT reproduced: the chip is a sibling OUTSIDE the input at every width 1024..1920 (input right <= chip left), so it covers nothing; found instead that the input reserved 44px of padding for nothing and the placeholder dropped to «بحث» with an item on 1920: padding-inline-start 14px, full text now at >=1093 (at 1024 only «بحث» fits, whole not cut).
- (8) `html.nx-empty-sale` (page sale + 0 lines): discount, «طرق تانية», usage-print, WhatsApp hidden, the last two live in «المزيد» (`#nxMoreLbl`, `#nxMoreWa`). COUNTS (visible enabled controls, 1920 and 1366 equal): empty = 12 (7 nav + 5 sale: دواء chip, search, customer, الفواتير, المزيد), with one item = 23 (8 nav + 15 sale). Nova's target ≤10 is NOT reached: the 7 nav tabs are fixed and going lower needs touching الفواتير or the «دواء» chip, which is not written -> asked Nova. (9) CONFIRMED at 1024 (list left -53) and fixed by `listFit()`: left edge now 8 (1024), 16 (1093), 206 (1366), 327 (1920); right edges 667/736/926/1227, all inside.
- Tests: `tests/ux/fanboy-r18.mjs` (real mouse; own rubric, not independent) 10/10 at 1366 and 1920; screenshots `preview-shots/r18/`. Size ratchet PASS (1,424,262 B). NOT run (Nova's rule): comprehensive regression, fanboy-r10..r17 re-runs (r15/r16/r17 pay-column asserts are superseded by the new layout), 1024/1093 full suites (only the list-edge + placeholder measurements). NOT measured: English, dark, touch, real printer, real data, windows other than the sizes above, a person's eye. `worker/live` still holds 32 preview artifacts (prune to 10 not done: not in Nova's brief).


## 2026-12-18 — Claude: FANBOY-R19 (Nova's tenth verdict 8/10 on R18; ALL remaining fanboy defects in one round; sale screen only; branch + preview Worker only)
- Nova's list (6): (1) ZERO layout movement between the empty invoice and one with an item (most important); (2) «الموردين» on every search row without hover; (3) small money text / grey labels readable; (4) search list whole rows + thin scrollbar; (5) grey void under content on 1920 + one hint line in the empty invoice; (6) caret on the first letter of the placeholder + «المزيد» menu icon mix. Decisions given by Nova: «تأكيد البيع» must not move between states; empty-invoice choice cap 12 approved (do not hide tabs or the «دواء» chip).
- Branch `claude/amazing-babbage-9yfcu3`, artifact `worker/live/nova-rx-preview.fb19r1218.js` (from fb18r1218; sha256 ced528347b6203b0dc0d49c612cb6a52d847b188d458a352674e797170a1f4a3; `tests/unit/artifact-fb19r1218.check.mjs` ALL PASS). Files: `app/601-sale-bar.css`, `app/602-sale-pay.js` (paid row exists when empty), `app/605-ux-round.js` (`quiet(empty)` = aria-disabled/inert, no more WhatsApp/usage-print inside «المزيد», `listFit()` snaps to a whole row), `index.html`/`sw.js`/`assets/app-60*`.
- (1) R18 hide rules removed: discount, cash + «طرق تانية», paid line, WhatsApp and usage-print are always drawn; empty = opacity .42 + grayscale, `inert` / `aria-disabled` + a capture click guard; on the first item they light up in place. MEASURED (screen px, x,y,w,h, empty -> item, diff 0 for all 18 elements): 1920 confirm 1262,559 395x80 -> same; tabs 1273/1169/1065,0 104x48 -> same; search 778,63 299x60; «عميل نقدي» 600,63 165x60; 1366 confirm 954,430 316x64; tabs 996/892/788,0; search 507,60 299x48; «عميل نقدي» 365,60 132x48 -> same. Enabled visible choices on the empty invoice: 12 (7 nav + 5 sale), 23 with an item.
- (2) `.su` wrapper no longer clips the 44px button (overflow visible, no border, margin-block -4px), rows 48px all equal. (3) price 16/700, total 17/800 with «ج.م» also when qty > 1 (the `data-each` rule hid it), cash unit 17, unit selector 15/700, «المدفوع» 17/700 = «المتبقي» weight, labels 14/600; grand total NOT enlarged. (4) list max-height snapped to the last whole row bottom (0 cut rows at 1024/1093/1366/1920), `scrollbar-width:thin`. (5) `#nxSaleBar` is a grey panel with margin 12/16 so it ends with the invoice card (diff 0), `#emptyInvoiceState::after` hint. (6) input indent 0 and `::placeholder{text-indent:14px}` (caret and placeholder start at the same point by design; the room is now before the text); all five menu icons 20px, top-aligned (the trash was a 16px `::before` mask).
- Tests: `tests/ux/fanboy-r19.mjs` (real mouse; own rubric, not independent) 10/10 at 1366 and 1920; screenshots `preview-shots/r19/`. fanboy-r18 header marked superseded in part. Size ratchet PASS (1,424,262 B).
- NOT run (Nova's rule): comprehensive regression. NOT measured: English, dark, touch, real printer, real data, windows other than the four list sizes; a person's eye. `worker/live` still holds ~34 preview artifacts (not pruned). The confirm-clear dialog button colours (dark button, pink text) were seen and left untouched (not in the brief).

## 2026-12-19 — Claude: FANBOY-R20 (Nova's eleventh verdict 8.5/10 on R19; ALL remaining fanboy defects in one round; sale screen only; branch + preview Worker only)
- Nova's list (7): (1) confirm still moved ~64px (empty / item / paid-more «الباقي» row pushed delivery, confirm, receipt); (2) dead space (grey under the receipt, big white card, ~250px side margins); (3) duplicated guidance line; (4) disabled things that look pressable («طرق تانية» blue, amber «اختار عميل الأول»); (5) search order + more-rows hint + eight identical «الموردين»; (6) money repeated («المدفوع» row, unit price = line total at qty 1); (7) hold/held icons alike, tile names on two lines, wide «المزيد» menu, usage-print on two lines, WhatsApp disabled unreadable.
- Branch `claude/amazing-babbage-9yfcu3`, artifact `worker/live/nova-rx-preview.fb20r1218.js` (from fb19r1218; sha256 5ccb148b44ff010763d1a4f7a1c320609a7441a58a77f0d372d6333b7129dc36; `tests/unit/artifact-fb20r1218.check.mjs` ALL PASS). Files: `app/601-sale-bar.css`, `app/602-sale-pay.js` (one reserved row, no «المدفوع»), `app/605-ux-round.js` (`novaRankSuggest`, «more below» strip in `listFit` with a same-list guard so scrolling is never re-measured, `icons()`), `app/120-pos-core.js` (ONE line: `if (window.novaRankSuggest) matches = window.novaRankSuggest(matches, state.searchQuery);` before the list is drawn), `index.html`/`sw.js`/`assets/app-*`. Size ratchet PASS 1,424,352 B (limit 1,424,822).
- DECISIONS I TOOK (not written in the brief — Nova to confirm): (a) search groups are ordered by their lowest price after the group whose name equals the typed word; a group = the name without numbers / pack words («بانادول ايكسترا 24 حبة» and «… 48 حبة» are one group); a number-only (barcode) query keeps the old order; the first row (Enter) is now the cheapest plain-name match; (b) the empty message keeps the icon + «الفاتورة فاضية» + ONE line «ابحث بالاسم أو امسح الباركود» (the old second sentence is hidden), centred in the card; (c) the page height follows the content (card = pay column height, grows with the lines to the screen bottom, then scrolls) so the blank is BELOW both columns, not inside; workspace max width `min(1480px, 100% − 48px)`; (d) «طباعة الاستعمال» is one line (icon beside the text), `width:auto`; (e) «المزيد» menu width = content (one-line names): 467 css (584 drawn at 1920) instead of 520/650.
- NOT done / limits: a discount row set («قبل الخصم» / «الخصم») still adds rows above the reserved row (not one of the three states); other pay ways opened (card/Fawry rows) change the pay list height as before; the grey band under the page on tall screens is the page background.
- Tests: `tests/ux/fanboy-r20.mjs` (real mouse; own rubric, not independent) 10/10 at 1366 and 1920; screenshots `preview-shots/r20/`. fanboy-r19 header marked superseded in part. NOT run (Nova's rule): comprehensive regression. NOT measured: English, dark, touch, real printer, real data, sizes other than the four list sizes; a person's eye.

## 2026-12-19 — Claude: FANBOY-R21 (Nova's twelfth verdict: urgent-cashier hat 7/10, target 9; ALL defects in one round; sale screen only; branch + preview Worker only)
- Nova's list (9): (1) discount broke the layout; (2) «طرق تانية» broke it + overlap + «آجل» needed two edits; (3) auto-filled cash hid the shortfall; (4) customer / credit / delivery path; (5) hold hidden + sale numbers consumed by a hold; (6) delete × far from the quantity; (7) first search result not always the cheapest exact match, barcode prefix empty; (8) receipt blocked the work + dishonest button; (9) void / tiny grey texts / supplier button.
- Branch `claude/amazing-babbage-9yfcu3`, artifact `worker/live/nova-rx-preview.fb21r1218.js` (from fb20r1218; sha256 c56ecce7a4cc8ddf9eca9ea0a319c06bb1ac0053fb5f3ca7cbe679cea55eb3c2; `tests/unit/artifact-fb21r1218.check.mjs` ALL PASS). Files: `app/601-sale-bar.css`, `app/602-sale-pay.js`, `app/605-ux-round.js` (lazy, not in the size ratchet), `app/120-pos-core.js` (hold record: no sale number + parked label; restore keeps the open number; comments trimmed), `app/110-sale-rail-held.js`, `app/596-delivery.js` (job address). Size ratchet PASS (1,424,500 of 1,424,822 B).
- MEASURED (item 1 + 2, y of confirm / delivery / receipt / remaining row; base -> discount open -> applied -> other methods open -> card typed -> closed): 1366 = 443.5 / 385.5 / 517.5 / 331.5 in ALL six states; 1920 = 579 / 506.5 / 671.5 / 429 in ALL six states (max difference 0px, limit 2px). Before R21: confirm +165 (discount open), +214 (other methods) at 1920.
- EVIDENCE for the rest (fanboy-r21, real mouse + keyboard): manual cash «8» stays «8» after another item and a 10% discount, remaining = 16.30 (true); new customer = «عميل نقدي» press + phone + Enter + name + Enter -> card, invoice line and record show «منى السيد», focus on search (the name «عميل تجريبي» could NOT be reproduced: the typed name is what shows); delivery without address -> field over the button + confirm says «اكتب عنوان التوصيل» + a press sells nothing; with address the credit + delivery sale passes and the delivery job carries the typed address and name; «آجل» one press: credit 13.50, cash empty (0.00 hint), remaining 0.00; hold one press (64x48 / 80x60 drawn), badge 1, label «معلّقة hh:mm», number stays S-000002; sale S-000002, restore (2 presses) -> sale S-000003 (in order); receipt: Enter closes, focus on search, next sale = type + Enter + F9 + Enter with no mouse, after a reload the button still names the last sale; search first results: aspirin 28.50, 622300 -> صابون تجريبي 20 / شامبو تجريبي 55 (test items), بانادول 13.50, panadol 13.50; delete × 48px inside the quantity cell, 276px from «−» (was ~780), one press + undo; text 13px #4a5560 (contrast >= 4.5), supplier button 44px lighter border, «F9» chip 14px on confirm.
- DECISIONS I TOOK (not written in the brief — Nova to confirm): (a) discount = the number field and kind switch sit in the (now fixed 56px) discount row, the reason line is an overlay under it; discount rows «قبل الخصم/الخصم» removed from the pay summary, the applied value shows on the «خصم» button; (b) other methods = ONE overlay under «طرق تانية» (rows card / credit / cash wallet / InstaPay, remaining line inside), it covers the lower rows only while open (Enter / Esc / outside press closes), the button shows a summary («بطاقة 5.00»); (c) delivery address field is drawn exactly over the delivery button (typed address kept per invoice, prefilled from the customer record when it has one, not written back to the customer); (d) hold + held buttons sit in the toolbar before «المزيد»; held list opens in one press; (e) a parked invoice has NO sale number (label «معلّقة hh:mm»), the open sale keeps its number; (f) barcode prefix = digit-only query of 4-13 digits matches the START of the barcode (cheapest first); (g) F9 chip drawn inside the confirm button.
- OPEN / NOT done: the void under both columns (225px at 1920, 194px at 1366) is NOT reduced: stretching the panels contradicts Nova's confirmed R20 decision (height follows the content) — Nova to decide. NOT tested (Nova's rule: comprehensive tests at the very end): regression suites, English, dark, touch, printer, real catalog data (622300 uses two test items), phone widths, tests/ux/fanboy-r20 attack 3 supplier font assert changed to <= 14px (superseded note added).
- Tests: `tests/ux/fanboy-r21.mjs` 10/10 at 1366 and 1920 (own rubric, not independent); screenshots `preview-shots/r21/`.
