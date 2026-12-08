# 2026-12-08 — SALE-APPLE + PAY-CALM (desktop ≥1200 only): review

Owner, 2026-12-08: Apple-standards map of the sale screen → «صلح كله ووريني» (SALE-APPLE); then «الدفع مش سلس… مش عايز
مبالغ جاهزة» → option A → «يلا» (PAY-CALM); after seeing it in the browser → «اعمله».
Files: `app/120-pos-core.js`, `app/110-sale-rail-held.js`, `app/140-ui-language.js`, `app/525-ux-std.css` (blocks «SALE-APPLE»,
«PAY-CALM»), `app/596-delivery.js`, `app/598-ux-hig.js`. Test `tests/ux/sale-apple.mjs` (1366×768, real price list
`data/emergency-stock.json`). Preview `uxsale39` from `uxsale38`, `walite2` pruned.

## What changed
- Search: «3*name» / «٣*name» sets the qty; results ranked by own sales (built on idle, not on the keystroke path).
- Tab from an empty search box focuses the qty of the last added line; the new line scrolls into view (rAF, after paint).
- Unit button on items whose name holds «N حبة/قرص/tabs…» opens a one-time packaging form (tablets prefilled, strips, live
  price preview, even-split check) saved in `nova-rx-packaging-v1`; «1.5» in qty points to the unit button.
- Box qty ≥20 with unknown stock → «كمية كبيرة» toast with undo. Light oversell box. Qty field accepts Arabic digits.
- Discount kind inside the field; with a discount the summary sits by the total. No «الفاتورة الجديدة جاهزة» over the card.
- Pay window: 400px over the rail, amount first, methods one sticky 40px row at the bottom (DOM moved too: Tab = visual
  order), no ready amounts, «الباقي» only when change is due (space kept), amber «الوردية مقفولة / افتح الوردية» line,
  light delivery switch below everything.

## Reviews (3 independent sessions, measured on 127.0.0.1)
- Design: High — packaging form unstyled + a second green button. FIXED (styled form, soft button). Spacing/wording FIXED.
- Engineering: first search after a sale +20 ms (sales count) FIXED (idle rebuild); name regex hit «25/5 حبة» FIXED
  (lookbehind, 1199 matches on the real list); BIG_QTY boxes only; delivery move ≥1200 only; Tab in PRODUCT mode only.
- QA: big-qty warned with known stock FIXED; delivery select clipped at 1280×720 FIXED; Arabic digits FIXED; strips = tablets
  rejected; Esc returns focus to search.
- PAY-CALM pass: split mode hid the methods row FIXED (sticky); cash field jumped 79px FIXED; Tab order FIXED; credit hint
  contrast + switch track contrast FIXED; delivery label stacked.

## Measured (fake data, CPU 4x, median of 7, both orders, old 428d78fe vs new)
search 33→36, add line 33→33 (a sync scrollIntoView had made it 145; fixed), open pay 481→500, confirm 845→787 ms → noise.
41 UX tests old vs new: no regressions; 22 fail on both (pre-existing). Size ratchet PASS (+2.32% HTML, +4.21% JS/CSS).

## Not done / not measured
Tablet / phone (parked by the owner), English layout, touch. Enter on the delivery switch toggles it (does not confirm the
sale). Credit hint shows in split mode without a credit amount (pre-existing, Low). Selling with a closed shift still allowed
(info line only). Ingredient search and stock in results need data the price list lacks (no generic name, no stock column);
meaning of the price list `units` field unverified.
