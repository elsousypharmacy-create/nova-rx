# 2026-12-07 — Top bar + one second row + left rail: reviews and fixes

Owner decisions: «اعمل المناسب ويفضل لو كله» (top-bar plan), then «اعمل الافضل» on the rail side → the rail is on the LEFT by default
(`localStorage['nova-rail-side']='right'` brings it back). Two independent reviewers (design Ive, engineering Torvalds) on the uncommitted diff.

## Design (Ive) — FIX FIRST → fixed
1. Orders «سجل الفواتير» with no invoices: the empty card covered the rail column under the strip → card now starts after the rail (294px, 14px edges), both rail sides. FIXED.
2. tb-1024/1200/1366/390 shots were from the right-rail build → the left-rail shots are `docs/ux/fix-all/left-*.png`. Tablet (768–1199) and phone keep their own bars (not part of this change). NOTED.
3. الوردية and الحسابات pages have no search row (their content starts at y60). Kept: those pages have nothing to search; the row rule is "same height/border when there is a row". NOTED for the Core.
4. Orders strip was 44px next to a 48px row → 48px; rails start 60px under it (needs, history, receive). FIXED.
5. Receive rail: grey background + boxed inputs inside field cards — pre-existing (same in the right-rail build). NOT FIXED.
6. Closed-shift dot too close to danger red → amber `#d97706`. FIXED.

## Engineering (Torvalds) — FIX FIRST (#1 only) → fixed
1. `purchases.css` saved with CRLF (whole-file diff) → back to LF, diff is the real lines only. FIXED.
2. Shift clock `render()`: `data-open` written every tick → guarded; the tab dot is updated before the sale-header early return. FIXED.
3. `525` sale `#novaWaBtn{display:none}` overridden later by the same selector → old rule and its override deleted. FIXED.
4. `higMoreLabels` marked `phone:true` though CSS shows it only ≥1200 → `phone:false`. FIXED.
5. `min-width:1200px` inside the purchases/receive iframes is the iframe width: the iframes are full window width on desktop, so it matches the parent. Not measured at 1280. NOTED.
