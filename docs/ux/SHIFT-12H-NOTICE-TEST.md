# Shift open > 12 h notice — reproducible seeded test (no production back door)

The notice («الوردية مفتوحة من N ساعة و M دقيقة — الكاشير: X» + a «سلّم / اقفل الوردية دلوقتي» button ≥ 44 px) shows on the shift screen once the open shift is older than 12 hours.
There is **no seed link and no production switch**: the test changes only the browser's own `localStorage` on the machine it is run on. Nothing is written to the preview server.

## Automatic (harness) — `tests/ux/owner-r227-shift.mjs` (item 5), widths 1920 / 1366 / 390

`seedAge(ms)` in the test does exactly the steps below; the test runs two cases: 11 h 59 min → no notice, 12 h 01 min → notice with the cashier's name and the open duration, button height ≥ 44 px.

## By hand (for the reviewer) — on the preview link, in a PRIVATE window

A private/incognito window starts with empty storage and throws everything away when it is closed, so the preview is left clean.

1. Open the preview link in a private window → the shift tab → «افتح وردية جديدة» with any cashier name and an opening float (approve the custody step with any manager name).
2. Open the browser console (F12) on that page and run — **case B (12 h 01 min, notice expected)**:

```js
['nova-rx-shift-closings-v1','nova-rx-shift-opens-v1','nova-rx-shift-undo-v1','nova-rx-shift-countlock-v1'].forEach(k => localStorage.removeItem(k));
const s = JSON.parse(localStorage.getItem('nova-rx-shift-v1'));
s.openedAt = Date.now() - (12 * 36e5 + 60000);
localStorage.setItem('nova-rx-shift-v1', JSON.stringify(s));
location.reload();
```

3. Go to the shift tab: the notice reads «الوردية مفتوحة من 12 ساعة و1 دقيقة — الكاشير: <cashier>» with the «سلّم / اقفل الوردية دلوقتي» button.
4. **Case A (11 h 59 min, no notice):** run the same snippet with `(11 * 36e5 + 59 * 60000)` instead of `(12 * 36e5 + 60000)` → no notice.
5. Close the private window: the state is gone.

Why the four closing/open keys are removed: the app treats a shift that was opened *before* the last closing as already closed, so an old closing record would hide the seeded shift.
