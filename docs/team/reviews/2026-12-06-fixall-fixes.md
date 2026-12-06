# Fixes after the 3 reviews of f51537a (Hamilton / Torvalds / Ive) — 2026-12-06

| Finding | Severity | Fix | Re-checked by |
|---|---|---|---|
| Enter typed in the search box with the pay window open reached the window handler and confirmed the sale without the item (Torvalds 1, Hamilton 1) | High | only a scanner Enter (novaScanEnter) is left to CHK-SCAN; any other Enter stops there and adds the exact-barcode item, never pays | m4/p-fx-rv.mjs: slow typing → 2 lines, pay still open; fast scan → qty 1; text + Enter → no receipt |
| ar → en → ar left hidden dialogs (customer gate …) English until reload (Torvalds 2, Hamilton 2: 63 nodes) | High | once English was shown, Arabic passes walk hidden elements too (everEn); plain Arabic start keeps the fast skip | m4/p-qa2-lang-wt.mjs: 63 → 2, both the printer alert now Arabic |
| typed digits lost if CHK-SCAN missed the burst (Hamilton 3) | Medium | same fix: the search box adds the exact barcode itself | p-fx-rv.mjs |
| «سداد» invisible but tappable on touch (Torvalds 3) | Medium | hide only under @media (hover:hover); touch screens always show it | stress 155 invoices 0 findings |
| discount rows never showed in the rail summary (Hamilton 4, older) | Medium | summary checks the row's own on/off, not the CSS-hidden display | p-fx-disc.mjs: «قبل الخصم 120.00 / الخصم -12.00» |
| receipt + orders log put «ج.م» before the number in reading order (Ive 8 + new) | Low | amounts rtl like the rest of the app | p-fx-money.mjs: receipt 3/3, orders 3/3 currency after number |
| «الأصناف · القطع» numbers reversed (Ive new, Medium) | Medium | the value follows the page direction | p-fx-money.mjs: lines on the right |
| hour axis «2 ص · 13 · 23 م» (Ive 7, Hamilton 5, Torvalds 7) | Low | 12-hour labels, 0 → «12 ص» | «2 ص · 1 م · 11 م» |
| hiding the unknown printer status removed the only printer toggle (Torvalds 4); a test needs the text | Low | reverted: «الطابعة غير معروفة» shows again | — |
| partly typed date vanished on blur (Torvalds 8, Hamilton 6) | Low | hide only when the empty box is :valid | — |
| indentation after a whole-line comment kept (Torvalds 5) | Low | dropComment skips the next line's indentation; template test added | strip-comments.check ALL PASS, node --check 60/60 |
| double-click «مرتجع للمورد» opened and closed (Hamilton 7, older) | Low | backdrop ignores clicks in the first 500 ms | p-qa2-misc-wt.mjs 2c: dialog stays |
| «Reconnect & Retry» English in the Arabic printer alert (found while checking) | Low | text set with the alert's message | p-fx-rv3.mjs |
| purchases.html started data-theme="dark" (Ive new 3) | Low | starts light | — |

Not fixed (listed for Jobs): dead CSS duplicates of #activeSaleNumber order and #btnSaleLabels colours in 520 (Torvalds 6); stickers pill weight 700 vs 600 and border shade (Ive 4); debt 680px from the name (Ive 5); stock table dot + chip double coding (Ive 6); «الكل» chip 36px in the orders log (Ive new 2); «(80mm)» stays (tests).
Checks after fixes: tour 44 screens ERRS [], stress 155 invoices 0 findings, units same list, tests/ux-batch1 ALL PASS, speed A/B vs pushed main equal both orders.
Not measured: real scanner and cashier, phone/tablet, English-mode summary and chart, receipt-printer-status and ui-pos05 tests (fail the same on main from before today).
