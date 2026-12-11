# Phase 0 backlog triage (11 Dec 2026)

Part of phase 0 of the NOVA completion plan (Claude Doc «خطة إكمال نوفا Rx», approved by Ahmed on 11 Dec 2026).
Goal: one clear list of what is still open, so each later phase starts from real work, not from November notes.

Nothing below was closed yet. Closing these items is a bulk change on the owner's repo, so it waits for Ahmed's yes.
The plan doc is the single roadmap from now on; issue #87 and `reports/erp-roadmap.json` (last updated 11 Nov, 0/85 accepted) are kept as history.

## Keep open (live work)

| # | What | Plan phase |
|---|------|-----------|
| 602 | Sale-screen fixes (SALE-FIX-1211), waiting for the owner's merge yes | 0 |
| 603 | This phase-0 PR (invoices list layout, dead CSS) | 0 |
| 566 | Deferred purchases plan (PO partial receipt, GS1 DataMatrix), needs the owner's approval | 3 |
| 550 | Receiving: review differences, remaining quantities, receipt corrections | 3 |
| 545 | Aumet supplier missing from the purchases screen | 3 |
| 92 | Purchases page umbrella (shortages, coverage days, suppliers) | 3 |
| 53 | Supplier integration epic (kept as the one procurement umbrella) | 3 |
| 87 | ERP master roadmap (history; the plan doc replaces it as the working roadmap) | all |

## Propose to close: done, superseded or stale

| # | Why |
|---|-----|
| 553 | Item movements PR edits the old single-file `index.html` (before the PERF-02 split) and cannot merge; `app/554-item-card.js` on main shows item details and movements |
| 88 | FND-01 reality map is written (`docs/erp/FND-01_REALITY_MAP.md`) |
| 89 | FND-02 storage ADR overtaken: the backend Worker with D1 and 30 migrations exists |
| 111, 115, 116, 117 | BUY tasks from 10 Nov; the purchases screen, Aumet seller search and cart code are on main; what is left moves into phase 3 under #92 |
| 54, 55, 56, 57, 58, 59, 60, 61, 62, 78, 79 | Procurement sub-tasks; connectors, hub, compare and drafts are on main; remaining gaps go under #53 |
| 63, 64, 68 | Supplier discovery tasks; finished or no longer planned |
| 8, 9, 12, 13, 14, 28 | Sticker studio tasks from early November; stickers are built and frozen until phase 5 |
| 1, 2, 4, 5, 7, 16, 17, 26, 30, 31 | Early agent pilots and Kimi tasks from 5-8 Nov; the code moved on |
| 36, 122, 123, 124, 133 | Agent coordination notes from November; replaced by the plan doc and the current owner decision on who leads |

## Notes

- Counts: 50 open items on 11 Dec, #603 included. Keep 8, close 42 after the owner says yes.
- Closing is reversible (an issue can be reopened). Branches of closed PRs stay.
