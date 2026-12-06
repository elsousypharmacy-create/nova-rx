# Fixes after the 3 reviews (Hamilton / Torvalds / Ive) — 2026-12-06

| Finding | Severity | Fix | Re-checked by |
|---|---|---|---|
| Ctrl+Z / «تراجع» with the pay window open emptied the cart → invoice of 0 | Critical (QA) | opening the pay window settles the cart (expireUndo); undo refused while pay or receipt window is open | m4/p-qa-undo-pay.mjs A: cart stays 1 line, pay records the real total |
| undo still live after the sale / on the receipt | High (QA, Eng) | an undo carries its invoice number; renderSaleNumber voids it when the number moves (sold / held / new / restored) | m4/p-qa-undo-receipt2.mjs, ux-std/p-undo.mjs |
| purchases + sticker studio turned dark at night | High (Design) | resolved() returns light (same as index.html since 05/12) | screenshots |
| unknown stock showed no chip | High (Design) | grey «الرصيد غير معروف» chip; zero red, stock green | screenshot |
| hand edit within 6 s wiped by the add's undo | Medium (Eng) | +/−/delete/unit/typed qty void the pending undo | ux-std/p-undo.mjs (qty 2 kept) |
| body :has() rule for the held row | Medium (Eng) | class hig-has-held set by 598 instead | — |
| selected result price moved 2px | Medium (Design) | all rows carry the same 2px side border | p-selrow: 130/130/130 |
| picker: «Enter فاضي = بيع نقدي» wrong with a customer; Enter took the first of 7 | Medium (QA) | hint «رجوع للأصناف»; with several matches Enter waits for an arrow pick | m4/p-qa-custpick2.mjs |
| barcode scanned into the customer field was lost | Medium (QA) | exact product barcode with no customer match is handed to the main search and added | m4/p-qa-custpick.mjs (rows 1 → 2) |
| «1,000»→1, «10%5»→100%, «1e2», «-5» | Low (QA) | strict reading: number with optional % at either end; otherwise no discount and a red field | m4/p-qa-disc.mjs |
| dedupe hid «10» because the name had «100» | Low (Eng) | whole-number match | — |

Behaviour note: opening the pay window and cancelling it also drops the 6-second add undo (safe side).

Not fixed (listed for Jobs): size ratchet +6.5% (limit 5%, owner decision); QA 6 (empty Enter then first scan adds 2 — old, same on 979903e);
QA 7 (rail «مرتجع للمورد» during a re-render, not reachable by hand); design Mediums: 4 coloured pills in the empty sale top bar,
30 identical «سداد» buttons, stock filters vs customer filters, hourly chart axis 8–23 hides a 02:59 sale; Lows: receipt amount order,
English date in the orders log, «تراجع» button 24px.
Checks after fixes: tour 44 screens clean (1 known flag), stress 155 invoices 0 findings, units same 91, speed A/B equal (add 37 vs 39 ms).
