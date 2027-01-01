# Shift open > 12 h notice — verify it with the mouse (preview-only parameter)

The notice («الوردية مفتوحة من N ساعة و M دقيقة — الكاشير: X» + a «سلّم / اقفل الوردية دلوقتي» button ≥ 44 px) shows on the shift screen once the open shift is older than 12 hours.

## The preview parameter (R228) — no console, no hand-edited storage

Works **only** on the preview host (`nova-rx-fb1218.*`) and on localhost / 127.0.0.1. On any other host (the real pharmacy link) the parameter does nothing at all, and without the parameter the code never runs.

| Link | What happens |
|---|---|
| `<preview>/?demo-old-shift=1` | The open shift becomes 13 h 01 min old (a demo shift «معاينة» / «كاشير المعاينة» is opened when none is open). The page reloads once **without** the parameter and lands on the shift screen (`#shift`) with the notice. |
| `<preview>/?demo-old-shift=0` | Puts back **exactly** what the browser held before the first `=1` (the two shift keys, byte for byte) and removes the backup. |
| `<preview>/` (no parameter) | Nothing changes, no backup key exists. |

Steps, word for word (the reviewer, with the mouse):

1. Open `https://nova-rx-fb1218.elsousypharmacy.workers.dev/?demo-old-shift=1` (a private window keeps the preview clean; a normal window is also fine because step 4 restores it).
2. The address becomes `…/#shift` (the parameter is gone). On the shift screen the notice reads «الوردية مفتوحة من 13 ساعة و1 دقيقة — الكاشير: <name>. سلّم / اقفل الوردية دلوقتي» with a button ≥ 44 px high.
3. Press the button once to see what it does, or just look at it.
4. Open `…/?demo-old-shift=0` → the shift is exactly what it was before step 1 and the notice is gone.

Where it lives: `app/616-shift-r221.js` (one IIFE near the top). It writes only `nova-rx-shift-v1` and (when a closing is newer than the seeded open time) `nova-rx-shift-closings-v1` in the browser's own `localStorage`, and keeps the previous values once under `nova-rx-demo-old-shift-bak`. Nothing is written to the server.

## Automatic — `tests/ux/owner-r228-shift.mjs` (item 7) at 1920 / 1366 / 390

`=1` → lands on the shift screen, age 13 h 01 min, notice with the name and a ≥ 44 px button; `=0` → the two keys are identical to the snapshot taken before; a plain visit leaves the keys untouched and no backup key exists. `tests/ux/owner-r224-shift.mjs` (item 2) also proves that on another host the parameter does nothing.

## The two-boundary proof by hand (R227 method, still valid)

In a private window, open a shift and run in the console:

```js
['nova-rx-shift-closings-v1','nova-rx-shift-opens-v1','nova-rx-shift-undo-v1','nova-rx-shift-countlock-v1'].forEach(k => localStorage.removeItem(k));
const s = JSON.parse(localStorage.getItem('nova-rx-shift-v1'));
s.openedAt = Date.now() - (12 * 36e5 + 60000);   // 11 * 36e5 + 59 * 60000 for the 11 h 59 min case (no notice)
localStorage.setItem('nova-rx-shift-v1', JSON.stringify(s));
location.reload();
```

`tests/ux/owner-r227-shift.mjs` (item 5) runs both boundaries (11 h 59 min → no notice, 12 h 01 min → notice).
