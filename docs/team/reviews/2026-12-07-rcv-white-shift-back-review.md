# 2026-12-07 — RCV-WHITE + SHIFT-BACK (desktop ≥1200 only): review and fixes

Owner, 2026-12-07: «سيبك من الموبايل و التابلت اتعامل علي الكمبيوتر بس» → the two open desktop items, «ابدأ».
1. «الطلبيات › استلام» rail was grey, each field (المورد / رقم الفاتورة / تاريخ الفاتورة) a box with a box inside → white rail like
   the sale rail, the fields are rows of one group split by a thin line (label right, one 158px field left), total + «استلام الفاتورة»
   at the bottom.
2. Shift page rail had no way back to الحسابات → «الحسابات» row with a back chevron on top of the rail.
Code: `app/525-ux-std.css` block «RCV-WHITE + SHIFT-BACK», `app/130-pages-nav.js` shiftRail(). Below 1200 nothing changes.
Commits: `928230fb` (change) + the fix commit after it. Test `tests/ux/rcv-white-shift-back.mjs` (fails on `69c0540a` and on
`928230fb`, passes now). Preview `uxsale37` from `uxsale36`, `uxsale33` pruned.

## Reviews (3 independent sessions, Sonnet, measured on 127.0.0.1)
- Design (Ive): OK, no Critical/High. Fields x10..168 all rows, rows 52–57px, line #e3e8ee, label 6.8:1, link 7.0:1, 1024 unchanged.
  - Medium: «+ مورد جديد» row in the old style + a second green button «إضافة». FIXED (white 38px field, grey «إضافة»).
  - Medium: supplier select had no caret and cut long names silently. FIXED (caret on the end side, ellipsis).
  - Low: back row 40px < 44 list row. FIXED (44).
- QA (Hamilton): PASS, no Critical/High. Tab order sup → inv → date → ok, focus ring visible, resize across 1200 both ways OK.
  - Medium: 1280×480 + «مورد جديد» pushed «استلام الفاتورة» out of a rail that could not scroll. FIXED (rail scrolls).
  - Low: back row decided once (role change could leave it stale). FIXED (re-checked on `nova-nav-roles`).
  - Low: a role with the tab but without `reports.view` bounces from #reports back to the shift page (dead click). FIXED (hidden).
- Engineering (Torvalds): approve, no Critical/High. Rules are scoped (receiving iframe / `.nx-shift-back`, ≥1200) and do not leak.
  - Medium: ~17 new `!important` with `:not(#ux…)` (same layering habit as the rest of 525). NOT CHANGED: matches the file it
    lives in; moving the rail to a clean CSS file without `!important` is the Core refactor, not this task.
  - Low: test did not cover 1200–1319 or role change. FIXED (1240 + roles + short window added).

## Measured (fake data)
- CPU 4x, median of 5, both orders: shift switch 247→263 / 247→233 ms, receiving open 6190→6112 / 6325→6078 ms → noise.
- Size ratchet PASS: index.html +2.32%, JS/CSS +2.95% (limit +5%).
- Same 6 old UX tests fail before and after with the same error (receiving-price, receiving-resume, purchases-receive-link,
  shift-close, shift-close-once, sale-rail): stale tests, not this change.

## Not done / not measured
Tablet 1024 and phone (owner parked them), real touch screen and screen reader, the «طلب» rail fields (still white boxes, not asked),
English receiving page mixes Arabic words (old, not this change), `artifact-walite1` check now points at the pruned `uxsale33`.
