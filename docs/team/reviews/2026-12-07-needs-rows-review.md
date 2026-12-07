# 2026-12-07 — NEEDS-ROWS (desktop ≥1200 only): review

Owner, 2026-12-07: «أعمل عمود صفحة «طلب» بنفس الشكل؟» → «اعمله».
«الطلبيات › طلب» rail like the receiving rail: خلصانين / نواقص are filter rows (dot + name right, count left, 44px, pressed =
light blue) instead of two 98px tiles; «الموردين» a list row that opens its window; «تكفي» label + one 158px field; rows split by
a thin line. CSS only: `purchases.css` block «NEEDS-ROWS». Below 1200 unchanged. Commit `388d12da`.
Test `tests/ux/needs-rows.mjs` (fails on `fff7fd67`, passes now). Preview `uxsale38` from `uxsale37`, `walite1` pruned.

## Reviews (3 independent sessions, Sonnet, measured on 127.0.0.1)
- QA (Hamilton): PASS, no defects. Filters by mouse / Space / Enter, focus ring 2px #0071a4, supplier window opens + Esc closes,
  «تكفي» 7/14/21/30, 1280×560 both buttons in view, resize across 1200 both ways clean, no page errors.
  Info only: supplier row 52px vs filter rows 44px; test checks pressed colour on نواقص only.
- Engineering (Torvalds): PASS. New rules win over the older layers (98px tiles, `needs-same`); 1024 / 500 / 390 unchanged;
  `/purchases.css` reaches users (sw.js network-first, preview route is the repo file).
  - Low: also applies to standalone `/purchases?standalone=1` at ≥1200 (same rail, wanted).
  - Low: 18 new `!important` with `:not(#ux…)` — the file's existing pattern; NOT CHANGED (Core refactor, not this task).
  - Info: the test waits 150–200 ms after clicks.
- Design (Ive): ship, no Critical/High.
  - Medium: «طلب» rows sat 8px inside the receiving grid (field x18, labels end 261). FIXED: field x10..168, counts x10, rows
    x10..269 like receiving; the hover / pressed fill reaches 8px past the text by a side shadow, the lines stay on the grid.
  - Low: pressed counts red 4.30 / amber 4.47 on the light-blue fill. FIXED (#b91c1c / #92400e on pressed rows).
  - Low: «الموردين» shows «▾» not «‹», labels keep «:». NOT CHANGED (text / old cue, owner did not ask).

## Measured (fake data)
- CPU 4x, median of 5, both orders: open «طلب» 3959→3926 / 3909→3925 ms, filter click 45→35 / 32→34 ms → noise.
  Engineering's own run: 4455→4219 ms, 33→27 ms.
- Size ratchet PASS (`purchases.css` is outside index.html's budget). Same 3 old UX tests fail before and after with the same
  error (batch6b-design-purchases, jobs-batch3, purchases-history).

## Not done / not measured
Tablet / phone (parked by the owner), touch, the locked state (not reachable with fake data), English layout, «تكفي» recompute
with a long list, the «:» after «الموردين» / «تكفي» (text not changed), «إضافة صنف» stays a grey button,
`artifact-walite2..6` checks now point at the pruned `walite1`.
