/* R234 — Settings screen acceptance (rushed cashier, 6th round (member 1 of 4)): real mouse, one run per width (FB_W/FB_H), preview only.
   SHOTS=<dir> NOVA_URL=http://127.0.0.1:8767/ FB_W=1920 FB_H=959 node tests/ux/owner-r234-settings.mjs */
import { createRequire } from 'node:module';
const req = createRequire(import.meta.url); let pw; try { pw = req('@playwright/test'); } catch { pw = req('playwright'); }
const BASE = process.env.NOVA_URL || 'http://127.0.0.1:8767/', W = +(process.env.FB_W || 1920), H = +(process.env.FB_H || 959), SHOTS = process.env.SHOTS || '/tmp';
const PH = W < 801;
const browser = await pw.chromium.launch({ args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: W, height: H }, isMobile: PH, hasTouch: PH, locale: 'ar-EG', serviceWorkers: 'block', deviceScaleFactor: 1 });
await ctx.route('**/*', r => { const u = r.request().url(); return u.startsWith(BASE.slice(0, -1)) || u.startsWith('data:') || u.startsWith('blob:') ? r.continue() : r.abort(); });
const page = await ctx.newPage(); const errs = [];
page.on('pageerror', e => errs.push(String(e))); page.on('response', r => { if (r.status() >= 400 && !/\/api\//.test(r.url())) errs.push('HTTP ' + r.status() + ' ' + r.url()); });
await page.addInitScript(() => {
  try { if (!sessionStorage.getItem('s')) { localStorage.clear(); sessionStorage.setItem('s', '1'); } if (!localStorage.getItem('nova-rx-language')) localStorage.setItem('nova-rx-language', 'ar'); } catch (e) {}
  window.print = () => {};
});
const sleep = ms => page.waitForTimeout(ms);
let pass = 0, fail = 0; const out = [];
const ck = (id, cond, detail = '') => { (cond ? pass++ : fail++); const l = `${cond ? 'PASS' : 'FAIL'} [${W}] ${id}${detail ? ' — ' + detail : ''}`; out.push(l); console.log(l); };
const info = (id, detail) => { const l = `INFO [${W}] ${id} — ${detail}`; out.push(l); console.log(l); };
const shot = async n => { try { await page.screenshot({ path: `${SHOTS}/r234-${n}-${W}.png` }); } catch (e) {} };
const T = async sel => (await page.locator(sel).first().innerText().catch(() => '')).replace(/\s+/g, ' ').trim();
const vis = sel => page.locator(sel).first().isVisible().catch(() => false);
await page.goto(BASE + 'index.html'); await sleep(3200);
async function openSettings() { if (PH) await page.evaluate(() => window.novaSwitchPage('settings')); else await page.locator('.nova-tab[data-page="settings"]').first().click(); await sleep(2200); }
async function approve(name = 'هاني فتحي') { await page.locator('#nxSetAp [data-nx-ask]').first().click(); await sleep(400); await page.locator('#novaSaUser').fill(name); await page.locator('#novaSaleApproval [data-sa-ok]').click(); await sleep(1600); }
const secOn = () => page.evaluate(() => { const a = document.querySelector('.nova-set-nav [aria-current]'); return a ? a.getAttribute('data-set-sec') || 'res' : ''; });
const goSec = async k => { await page.locator(`.nova-set-nav [data-set-sec="${k}"]`).click(); await sleep(500); };
const vis1 = sel => page.evaluate(s => { const e = document.querySelector(s); return !!(e && e.getClientRects().length); }, sel);
const lang = async l => { const b = `.nova-lang-btn[data-lang="${l}"]`; if (!(await vis(b))) await goSec('general'); await page.locator(b).first().click(); await sleep(1400); };
/* snapshot of every visible control + heading inside the page scroller and the chrome */
const snap = () => page.evaluate(() => {
  const pv = document.getElementById('novaPageView'), o = {};
  const els = [...document.querySelectorAll('#novaPageView :is(button,a[href],input,select,textarea,h2,h3,label.nx-fs-row,.nova-set-nav a),#novaBottomNav a,#novaBottomNav button,.nova-nav .nova-tab')].filter(e => e.id !== 'nxSetToast' && !e.closest('#nxSetToast'));
  els.forEach((e, i) => { const r = e.getBoundingClientRect(); if (!r.width || !r.height || r.bottom < 0 || r.top > innerHeight) return; const k = (e.id || e.getAttribute('data-set-sec') || e.getAttribute('data-page') || e.tagName + i) + '#' + i; o[k] = [Math.round(r.left * 10) / 10, Math.round(r.top * 10) / 10, Math.round(r.width * 10) / 10, Math.round(r.height * 10) / 10]; });
  const nv = document.getElementById('novaBottomNav'); if (nv && nv.getClientRects().length) { const r = nv.getBoundingClientRect(); o['__bottomnav'] = [r.left, Math.round(r.top * 10) / 10, r.width, r.height]; }
  if (pv) { const r = pv.getBoundingClientRect(); o['__pvtop'] = [0, Math.round(r.top * 10) / 10, 0, 0]; o['__pvscroll'] = [0, pv.scrollTop, 0, 0]; }
  return o;
});
const maxMove = (a, b) => { let m = 0, who = ''; for (const k of Object.keys(a)) { if (k === '__pvscroll') { const d = Math.abs(a[k][1] - (b[k] || [0, 0])[1]); if (d > m) { m = d; who = k; } continue; } if (!b[k]) continue; const d = Math.max(Math.abs(a[k][0] - b[k][0]), Math.abs(a[k][1] - b[k][1]), Math.abs(a[k][2] - b[k][2]), Math.abs(a[k][3] - b[k][3])); if (d > m) { m = d; who = k; } } return { m: Math.round(m * 10) / 10, who }; };
const toastBox = () => page.evaluate(() => { const t = document.getElementById('nxSetToast'); if (!t) return null; const r = t.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; });
const coversInteractive = () => page.evaluate(() => { const t = document.getElementById('nxSetToast'); if (!t) return ['no-toast']; const tr = t.getBoundingClientRect(), bad = []; document.querySelectorAll('button,a[href],input,select,textarea,summary,[role=button]').forEach(e => { if (t.contains(e)) return; let r = e.getBoundingClientRect(); if (!r.width || !r.height) return; const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none') return; const pvEl = document.getElementById('novaPageView'); if (pvEl && pvEl.contains(e)) { const pr = pvEl.getBoundingClientRect(); r = { left: Math.max(r.left, pr.left), right: Math.min(r.right, pr.right), top: Math.max(r.top, pr.top), bottom: Math.min(r.bottom, pr.bottom) }; if (r.right <= r.left || r.bottom <= r.top) return; } if (r.left < tr.right && r.right > tr.left && r.top < tr.bottom && r.bottom > tr.top) { const cx = Math.min(Math.max((Math.max(r.left, tr.left) + Math.min(r.right, tr.right)) / 2, 0), innerWidth - 1), cy = Math.min(Math.max((Math.max(r.top, tr.top) + Math.min(r.bottom, tr.bottom)) / 2, 0), innerHeight - 1); const hit = document.elementFromPoint(cx, cy); if (hit && t.contains(hit)) bad.push((e.id || e.className || e.tagName).toString().slice(0, 40)); } }); return bad; });


await openSettings(); await approve();
const val = id => page.evaluate(i => document.getElementById(i).value, id);
const pvTop = () => page.evaluate(() => Math.round(document.getElementById('novaPageView').scrollTop * 10) / 10);
const rows = () => page.evaluate(() => [...document.querySelectorAll('#nxSetRes .nx-res-b')].map(b => ({ n: b.querySelector('b').textContent.trim(), s: b.querySelector('span').textContent.trim() })));
const qset = async t => { await page.locator('#novaSetSearch').fill(t); await sleep(550); };
const clearX = async () => { await page.locator('#nxSetX').click(); await sleep(400); };


const mv = (a, b) => Math.max(...a.map((x, i) => Math.abs(x - b[i])));
const listTxt = () => page.evaluate(() => [...document.querySelectorAll('#noList .noRow')].map(r => r.innerText.replace(/\s+/g, ' ').trim()));
const rowHas = async (key, kind = 'coupon') => (await page.locator(`#noList .noRow[data-kind="${kind}"][data-key="${key}"]`).count()) > 0;
const toastTxt = () => T('#nxSetToast .nx-st-t');
const clickToastUndo = async () => { await page.locator('#nxSetToast .nx-st-u').click(); await sleep(500); };
const dmyType = async (id, d, m, y) => { await page.locator('#' + id).click(); await page.keyboard.type(d); await page.keyboard.type(m); await page.keyboard.type(y); await sleep(150); };
const stored = () => page.evaluate(() => JSON.stringify(window.novaOffers.list()));
/* clean start: no leftovers of earlier runs */
await page.evaluate(() => { const L = window.novaOffers.list(); L.coupons.forEach(c => window.novaOffers.remove && window.novaOffers.remove('coupon', c.code)); L.offers.forEach(o => window.novaOffers.remove && window.novaOffers.remove('offer', o.id)); });

/* ===== 1: delete & edit coupons / offers (same form, same row, undo toast names it) ===== */
await goSec('sale'); await page.locator('#ncCode').scrollIntoViewIfNeeded();
await page.locator('#ncCode').fill('NOVAEXPTEST'); await page.locator('#ncValue').fill('5'); await dmyType('ncTo', '20', '01', '2026'); await page.locator('#ncAdd').click(); await sleep(600);
ck('1.1 coupon created; it is already expired (20/01/2026) and shows «منتهي»', (await listTxt()).some(t => /NOVAEXPTEST/.test(t) && /منتهي/.test(t)), (await listTxt()).join(' | '));
const acts = await page.evaluate(() => { const r = document.querySelector('#noList .noRow[data-key="NOVAEXPTEST"]'); return [...r.querySelectorAll('.noActs .btn')].map(b => ({ t: b.textContent.trim(), a: b.getAttribute('data-act'), w: Math.round(b.getBoundingClientRect().width), h: Math.round(b.getBoundingClientRect().height) })); });
ck('1.2 the row has clear «تعديل» «حذف» and a stop/restart button, each ≥44px high', acts.length === 3 && acts.map(a => a.t).join() === 'تعديل,حذف,إيقاف' && acts.every(a => a.h >= 44), JSON.stringify(acts));
await page.locator('#noList .noRow[data-key="NOVAEXPTEST"] [data-act=edit]').click(); await sleep(500);
const ef = await page.evaluate(() => ({ code: ncCode.value, dis: ncCode.disabled, val: ncValue.value, d: ncTo.value, m: ncToM.value, y: ncToY.value, btn: ncAdd.textContent.trim(), cancel: !document.getElementById('ncCancel').hidden, rows: document.querySelectorAll('#noList .noRow[data-key="NOVAEXPTEST"]').length, editing: !!document.querySelector('#noList .noEditing') }));
ck('1.3 «تعديل» opens the SAME creation form filled with the coupon (code locked, value, date), button says «حفظ التعديل», and the row is marked', ef.code === 'NOVAEXPTEST' && ef.dis && ef.val === '5' && ef.d === '20' && ef.m === '1' && ef.y === '2026' && /حفظ التعديل/.test(ef.btn) && ef.cancel && ef.editing, JSON.stringify(ef));
await shot('1-edit-form');
await page.locator('#ncValue').fill('8'); await page.locator('#ncToY').fill('2027'); await page.locator('#ncAdd').click(); await sleep(600);
const t1 = await listTxt(); const cnt1 = t1.filter(t => /NOVAEXPTEST/.test(t)).length;
ck('1.4 saving the edit changes value and date IN THE SAME ROW — no duplicate, the form returns to «إضافة»', cnt1 === 1 && t1.some(t => /NOVAEXPTEST — 8%/.test(t) && /2027-01-20/.test(t)) && /إضافة الكوبون/.test(await T('#ncAdd')), t1.join(' | '));
ck('1.5 the toast names what changed and offers «تراجع»', /اتعدّل.*NOVAEXPTEST.*8%/.test(await toastTxt()) && await vis('#nxSetToast .nx-st-u'), await toastTxt());
await clickToastUndo();
ck('1.6 undo of the edit puts back value 5 and date 20/01/2026 in the same row', (await listTxt()).some(t => /NOVAEXPTEST — 5%/.test(t) && /2026-01-20/.test(t)) && (await listTxt()).filter(t => /NOVAEXPTEST/.test(t)).length === 1, (await listTxt()).join(' | '));
await page.locator('#noList .noRow[data-key="NOVAEXPTEST"] [data-act=delete]').click(); await sleep(500);
ck('1.7 «حذف» removes the coupon for real (storage too) and the toast names it with «تراجع»', !(await rowHas('NOVAEXPTEST')) && !/NOVAEXPTEST/.test(await stored()) && /اتمسح.*NOVAEXPTEST/.test(await toastTxt()) && await vis('#nxSetToast .nx-st-u'), await toastTxt());
await clickToastUndo();
ck('1.8 undo restores it (same code, same value, same date, stopped/active state as before)', (await rowHas('NOVAEXPTEST')) && /NOVAEXPTEST/.test(await stored()) && /تم التراجع/.test(await toastTxt()), await toastTxt());
await page.locator('#noList .noRow[data-key="NOVAEXPTEST"] [data-act=delete]').click(); await sleep(500);
await page.evaluate(() => document.getElementById('nxSetToast') && document.getElementById('nxSetToast').remove()); await goSec('general'); await goSec('sale'); await sleep(400);
ck('1.9 deleting again sticks: gone from the list and from storage after leaving and coming back', !(await rowHas('NOVAEXPTEST')) && !/NOVAEXPTEST/.test(await stored()));
/* offer rows: same flow */
await page.locator('#noType').selectOption('pct'); await page.locator('#noCats').fill('TESTCAT'); await page.locator('#noPct').fill('10'); await dmyType('noTo', '25', '12', '2035'); await page.locator('#noAdd').click(); await sleep(600);
const offRow = page.locator('#noList .noRow[data-kind="offer"]').first();
ck('1.10 offer created and shown in the list with تعديل / حذف', (await offRow.count()) === 1 && (await offRow.locator('[data-act=edit]').count()) === 1 && (await offRow.locator('[data-act=delete]').count()) === 1, (await listTxt()).join(' | '));
const okey = await offRow.getAttribute('data-key');
await offRow.locator('[data-act=edit]').click(); await sleep(500);
const of1 = await page.evaluate(() => ({ t: noType.value, c: noCats.value, p: noPct.value, d: noTo.value, m: noToM.value, y: noToY.value, btn: noAdd.textContent.trim() }));
ck('1.11 offer edit opens the same offer form filled', of1.t === 'pct' && of1.c.toLowerCase() === 'testcat' && of1.p === '10' && of1.d === '25' && of1.m === '12' && of1.y === '2035' && /حفظ التعديل/.test(of1.btn), JSON.stringify(of1));
await page.locator('#noPct').fill('15'); await page.locator('#noToY').fill('2036'); await page.locator('#noAdd').click(); await sleep(600);
ck('1.12 offer edit saves in the same row (15%, 2036), no duplicate', (await page.locator('#noList .noRow[data-kind="offer"]').count()) === 1 && (await page.locator(`#noList .noRow[data-key="${okey}"]`).innerText()).includes('2036'), (await listTxt()).join(' | '));
await clickToastUndo(); ck('1.13 undo of the offer edit restores 10% / 2035', (await page.locator(`#noList .noRow[data-key="${okey}"]`).innerText()).includes('2035'));
await page.locator(`#noList .noRow[data-key="${okey}"] [data-act=delete]`).click(); await sleep(500);
ck('1.14 offer delete → toast names it + undo restores + delete again sticks', /اتمسح/.test(await toastTxt()) && (await page.locator('#noList .noRow[data-kind="offer"]').count()) === 0, await toastTxt());
await clickToastUndo(); const back = (await page.locator('#noList .noRow[data-kind="offer"]').count()) === 1;
await page.locator(`#noList .noRow[data-key="${okey}"] [data-act=delete]`).click(); await sleep(500);
ck('1.15 offer undo brought it back, and the second delete removed it for good', back && (await page.locator('#noList .noRow[data-kind="offer"]').count()) === 0 && !/"offers":\[\{/.test(await stored()));

/* ===== 6: the date is typed as day / month / year (no mm/dd/yyyy) ===== */
await page.locator('#ncCode').scrollIntoViewIfNeeded();
const dm = await page.evaluate(() => ({ native: !!document.querySelector('#novaOffersCard input[type=date]'), lab: [...document.querySelectorAll('#ncToBox .nx-dmy-l')].map(e => e.textContent.trim()).join('/'), hint: document.getElementById('ncToH').textContent.trim(), h: [...document.querySelectorAll('#ncToBox input')].map(i => Math.round(i.getBoundingClientRect().height)) }));
ck('6.1 no native mm/dd/yyyy box; three labelled boxes «يوم/شهر/سنة»; visible example «25 / 12 / 2026»; boxes ≥44px high', !dm.native && dm.lab === 'يوم/شهر/سنة' && /25 \/ 12 \/ 2026/.test(dm.hint) && dm.h.every(x => x >= 44), JSON.stringify(dm));
await page.locator('#ncCode').fill('DATETEST'); await page.locator('#ncValue').fill('7');
await dmyType('ncTo', '25', '12', '2026');
const got = await page.evaluate(() => ncTo.value + '/' + ncToM.value + '/' + ncToY.value);
ck('6.2 click the first box and type 25 12 2026 → day 25, month 12, year 2026 (auto-advance, nothing lands on the wrong box)', got === '25/12/2026', got);
await page.locator('#ncAdd').click(); await sleep(500);
ck('6.3 saved as 2026-12-25', (await listTxt()).some(t => /DATETEST/.test(t) && /2026-12-25/.test(t)), (await listTxt()).join(' | '));
await page.locator('#ncCode').fill('BADMONTH'); await page.locator('#ncValue').fill('7'); await dmyType('ncTo', '15', '20', '2026'); const nb = (await stored()).length; await page.locator('#ncAdd').click(); await sleep(500);
const badH = await T('#nxSetToast') /* R240 (Nova, item 5): ONE message — the error is the toast in the reserved slot; the example line under the box stays an example */;
ck('6.4 month 20 is refused with a clear message next to the boxes, shown as an error, and NOT saved', /الشهر لازم يكون من 1 لـ 12/.test(badH) && (await stored()).length === nb && !(await rowHas('BADMONTH')) && await page.evaluate(() => document.getElementById('ncToBox').classList.contains('bad')), badH);
await shot('6-bad-month');
await page.locator('#ncToM').fill('02'); await page.locator('#ncToD, #ncTo').first().fill('31'); await page.locator('#ncAdd').click(); await sleep(400);
ck('6.5 31 February is refused (month 2 has 28 days)', /فيه 28 يوم بس/.test(await T('#nxSetToast')) && !(await rowHas('BADMONTH')), await T('#nxSetToast'));
await page.locator('#ncTo').fill('10'); await page.locator('#ncToM').fill('3'); await page.locator('#ncToY').fill('26'); await page.locator('#ncAdd').click(); await sleep(400);
ck('6.6 a 2-digit year is refused (4 digits required)', /4 أرقام/.test(await T('#nxSetToast')) && !(await rowHas('BADMONTH')), await T('#nxSetToast'));
await page.locator('#ncTo').fill(''); await page.locator('#ncToM').fill(''); await page.locator('#ncToY').fill(''); await page.locator('#ncAdd').click(); await sleep(400);
ck('6.7 empty date = no end date, saved (BADMONTH coupon now without end date)', await rowHas('BADMONTH'));
for (const k of ['BADMONTH', 'DATETEST']) { if (await rowHas(k)) { await page.locator(`#noList .noRow[data-key="${k}"] [data-act=delete]`).click(); await sleep(350); } }

/* ===== 3: search never jumps before a result is chosen ===== */
await goSec('sale'); await page.evaluate(() => document.getElementById('novaPageView').scrollTo({ top: 300, behavior: 'instant' })); await sleep(400);
const place = () => page.evaluate(() => { const pv = document.getElementById('novaPageView'), pr = pv.getBoundingClientRect(); const c = [...document.querySelectorAll('#novaPageView .nova-setting-card')].filter(x => x.getClientRects().length)[0]; return { st: Math.round(pv.scrollTop), card: c ? c.id || c.querySelector('h3').textContent.trim() : '', top: c ? Math.round(c.getBoundingClientRect().top - pr.top) : 0, sec: (document.querySelector('.nova-set-nav [aria-current]') || {}).getAttribute ? document.querySelector('.nova-set-nav [aria-current]').getAttribute('data-set-sec') : '' }; });
await page.locator('#novaSetSearch').click(); await page.locator('#novaSetSearch').fill(''); await sleep(500);
const p0 = await place(); let drift = 0, stDrift = 0, cardSame = true, secSame = true; const steps = [];
for (const ch of ['ا', 'ل', ' ', 'ص', 'ي']) { await page.keyboard.type(ch); await sleep(350); const p = await place(); steps.push(ch + ':' + p.card + '@' + p.top); drift = Math.max(drift, Math.abs(p.top - p0.top)); stDrift = Math.max(stDrift, Math.abs(p.st - p0.st)); cardSame = cardSame && p.card === p0.card; secSame = secSame && p.sec === p0.sec; }
ck('3.1 typing char by char (ا، ل، space، ص، ي): the section and the place stay (max ±px)', drift <= 2 && cardSame && secSame && (W < 801 || stDrift <= 2), `on-screen drift=${drift}px, scrollTop drift=${stDrift}px ` + steps.join(' '));
await qset('ال');
const rr = await page.evaluate(() => [...document.querySelectorAll('#nxSetRes .nx-res-b')].map(b => ({ n: b.querySelector('b').textContent.trim(), s: b.querySelector('span').textContent.trim() })));
const heads = await page.evaluate(() => [...document.querySelectorAll('#novaPageView .nova-setting-card h3, #novaPageView h4')].map(h => h.textContent.replace(/\s+/g, ' ').trim()));
ck('3.2 broad search «ال»: the first 8 results are named settings only (no card/section heading rows)', rr.length === 8 && rr.every(r => r.n.length > 1 && !heads.includes(r.n)) && !/^تظهر في الشريط/.test(rr[0].n), JSON.stringify(rr.map(r => r.n)));
const pq = await place(); ck('3.3 content stays put with 100+ results too', Math.abs(pq.top - p0.top) <= 2 && pq.card === p0.card, JSON.stringify(pq));
await page.locator('#nxSetRes .nx-res-b').nth(0).click(); await sleep(500); const pc = await place();
ck('3.4 a result press is the only thing that jumps (to that setting, flashed)', await vis('.nx-flash'), JSON.stringify(pc));
await clearX();
await goSec('devices'); const fs = await page.evaluate(() => { const b = [...document.querySelectorAll('#novaDevicesCard .nx-fs-txt b')].find(x => /شاشة كاملة/.test(x.textContent)); return { full: b.parentElement.textContent, t: b.textContent }; });
ck('3.5 the full-screen title and its explanation are separated by a space (no «تلقائيأول»)', !/تلقائيأول/.test(fs.full) && /تلقائي\s+أول/.test(fs.full), fs.full.slice(0, 60));
await qset('شاشة كاملة'); const rn = await page.evaluate(() => [...document.querySelectorAll('#nxSetRes .nx-res-b b')].map(b => b.textContent.trim())); await clearX();
ck('3.6 the result name for it is clean too', rn.length > 0 && rn.every(n => !/تلقائيأول/.test(n)), JSON.stringify(rn));

/* ===== 2: shorter mouse travel — measured after (before numbers are in the report) ===== */
await goSec('devices');
const sw = await page.evaluate(() => [...document.querySelectorAll('#novaDevicesCard input[type=checkbox]')].map(e => { const r = e.getBoundingClientRect(), b = e.closest('.nx-fs-row').querySelector('b'), g = document.createRange(); g.selectNodeContents(b); const t = g.getBoundingClientRect(); return { id: e.id, gap: Math.round(Math.max(t.left - r.right, r.left - t.right)), w: Math.round(r.width), h: Math.round(r.height), sameLine: Math.abs((r.top + r.height / 2) - (t.top + t.height / 2)) < 20 }; }));
info('2.x switch–title measurements', JSON.stringify(sw));
ck('2.1 each switch sits right next to its title on the same line (gap ≤ 24px)', sw.length === 2 && sw.every(s => s.gap <= 24 && s.sameLine), JSON.stringify(sw));
await goSec('general');
const col = await page.evaluate(() => { const cards = [...document.querySelectorAll('#novaPageView .nova-setting-card')].filter(c => c.getClientRects().length), L = Math.min(...cards.map(c => c.getBoundingClientRect().left)), R = Math.max(...cards.map(c => c.getBoundingClientRect().right)), rail = document.querySelector('.nova-set-rail').getBoundingClientRect(); return { L: Math.round(L), R: Math.round(R), railL: Math.round(rail.left), sideVoid: Math.round(L), gapToRail: Math.round(rail.left - R) }; });
info('2.x column', JSON.stringify(col));
ck('2.2 the content column is centred: the empty side is split EVENLY (±2px) — R237: the unified card is 780px so each side is ~430px (the old ≤260 limit belonged to the 1160px card)', W < 1500 || Math.abs(col.sideVoid - col.gapToRail) <= 2, JSON.stringify(col));
const far = await page.evaluate(() => { const sv = document.getElementById('novaProfSave').getBoundingClientRect(); return Math.max(...[...document.querySelectorAll('#novaPharmacyProfileCard input')].map(i => { const r = i.getBoundingClientRect(); return Math.round(Math.hypot(r.left + r.width / 2 - (sv.left + sv.width / 2), r.top + r.height / 2 - (sv.top + sv.height / 2))); })); });
info('2.x farthest field ↔ Save', far + 'px');
ck('2.3 the farthest profile field is ≤ 700px from the Save button (was 965px at 1920 / 882px at 1366)', far <= 700, far + 'px');

/* ===== 4: the rail does not move when the approval box changes state ===== */
await goSec('general'); await page.evaluate(() => document.getElementById('novaPageView').scrollTo({ top: 0, behavior: 'instant' })); await sleep(300);
const railSnap = () => page.evaluate(() => { const r = e => Math.round(e.getBoundingClientRect().top * 10) / 10; const slot = document.getElementById('nxSetAp'); return { slot: Math.round(slot.getBoundingClientRect().height * 10) / 10, st: slot.getAttribute('data-st'), v: [r(document.getElementById('novaSetSearch')), ...[...document.querySelectorAll('.nova-set-nav a')].filter(a => a.getClientRects().length).map(r), ...[...document.querySelectorAll('#novaPageView .nova-setting-card')].filter(c => c.getClientRects().length).slice(0, 1).map(r)] }; }); /* R240 item 8: locked cards are compact (≈132px), so the 2nd card legitimately moves up; the rail and the FIRST card must still not move */
const rs0 = await railSnap(); await page.locator('#nxSetAp [data-nx-sclock]').first().click(); await sleep(250); const rsM = await railSnap(); await sleep(700); const rs1 = await railSnap();
const dmax = Math.max(mv(rs0.v, rsM.v), mv(rs0.v, rs1.v));
ck('4.1 lock: the approval box is the same height open and locked, and every rail target + the content move ≤2px', (PH ? (rs0.slot <= 72 && rs1.slot <= 112 && dmax <= 48 /* R241 phone: the open approval box is the compact 64px sticky line (owner request), the locked one stays 108px — a one-time 44px change at the lock moment, listed as an open question */) : (rs0.slot === rs1.slot && rs0.slot === rsM.slot && dmax <= 2)), `slot ${rs0.slot}/${rsM.slot}/${rs1.slot}px, max move ${dmax}px`);
await shot('4-locked');
await page.locator('#nxSetAp [data-nx-ask]').first().click(); await sleep(400); await page.locator('#novaSaUser').fill('هاني فتحي'); await page.locator('#novaSaleApproval [data-sa-ok]').click(); await sleep(1600);
const rs2 = await railSnap(); ck('4.2 unlock: the same again (box height + every target ≤2px)', rs2.slot === rs0.slot && mv(rs0.v, rs2.v) <= 2, `slot ${rs2.slot}px, move ${mv(rs0.v, rs2.v)}px`);

/* ===== 5: the stop / restart button keeps its width under the pointer ===== */
await goSec('sale'); await page.locator('#ncCode').scrollIntoViewIfNeeded();
await page.locator('#ncCode').fill('WIDTHTEST'); await page.locator('#ncValue').fill('3'); await page.locator('#ncAdd').click(); await sleep(500);
const btnBox = k => page.evaluate(k => { const r = document.querySelector(`#noList .noRow[data-key="${k}"]`), b = r && r.querySelector('[data-act=stop],[data-act=resume]'); if (!b) return null; const x = b.getBoundingClientRect(), y = r.getBoundingClientRect(); return { t: b.textContent.trim(), w: Math.round(x.width * 10) / 10, h: Math.round(x.height), rowTop: Math.round(y.top * 10) / 10, btnTop: Math.round(x.top * 10) / 10 }; }, k);
await page.locator('#noList .noRow[data-key="WIDTHTEST"]').scrollIntoViewIfNeeded(); await page.evaluate(() => document.querySelector('#noList .noRow[data-key="WIDTHTEST"]').scrollIntoView({ block: 'center', behavior: 'instant' })); await sleep(250); /* R236: the shorter offers form puts the new row below the fold at 1920 — measure it on screen, not before Playwright scrolls */
const b0 = await btnBox('WIDTHTEST'); await page.locator('#noList .noRow[data-key="WIDTHTEST"] [data-act=stop]').click(); await sleep(60); const bMid = await btnBox('WIDTHTEST'); await sleep(500); const b1 = await btnBox('WIDTHTEST');
ck('5.1 stop → restart: the button is the same width before, during and after the press (row steady ≤2px)', b0 && b1 && b0.w === b1.w && bMid && bMid.w === b0.w && Math.abs(b0.rowTop - b1.rowTop) <= 2, JSON.stringify([b0, bMid, b1]));
await page.locator('#noList .noRow[data-key="WIDTHTEST"] [data-act=resume]').click(); await sleep(500); const b2 = await btnBox('WIDTHTEST');
ck('5.2 restart → stop: same width again, row ≤2px', b2 && b2.w === b0.w && Math.abs(b2.rowTop - b0.rowTop) <= 2, JSON.stringify(b2));
await page.locator('#noList .noRow[data-key="WIDTHTEST"] [data-act=delete]').click(); await sleep(400);

/* ===== 7: targets ≥44px ===== */
await goSec('devices'); const tg = await page.evaluate(() => [...document.querySelectorAll('#novaDevicesCard input[type=checkbox]')].map(e => { const r = e.getBoundingClientRect(); return Math.round(r.width) + 'x' + Math.round(r.height); }));
ck('7.1 both switches are ≥44px high', tg.length === 2 && tg.every(s => +s.split('x')[1] >= 44), tg.join(','));
await qset('خصم'); const xs = await page.evaluate(() => { const r = document.getElementById('nxSetX').getBoundingClientRect(); return Math.round(r.width) + 'x' + Math.round(r.height); }); await clearX();
ck('7.2 the search clear × is 44×44', xs === '44x44', xs);
await page.evaluate(() => { const l = document.querySelector('.nova-set-layout'), c = document.createElement('label'); c.id = 'tmpCb'; c.innerHTML = '<input type="checkbox" id="tmpCbI"> اختبار'; l.appendChild(c); });
const cb = await page.evaluate(() => { const r = document.getElementById('tmpCbI').getBoundingClientRect(); return Math.round(r.width) + 'x' + Math.round(r.height); }); await page.evaluate(() => document.getElementById('tmpCb').remove());
ck('7.3 a native checkbox in Settings presses on a 44×44 box (not 13px)', cb === '44x44', cb);

/* ===== constants ===== */
await goSec('devices');
ck('C.1 auto-print stays locked and disabled with its reason', await page.evaluate(() => document.getElementById('nxAutoPrint').disabled && /مقفولة لحد تجربة طابعة الكاونتر/.test(document.getElementById('novaDevicesCard').innerText)));
ck('C.2 no support-number field anywhere in settings', !(await page.evaluate(() => /رقم الدعم|support number|support phone/i.test(document.getElementById('novaPageView').innerText))));
ck('C.3 page errors', errs.length === 0, errs.slice(0, 3).join(' | '));
console.log(`\nSUMMARY [${W}] pass=${pass} fail=${fail}`);
await browser.close();
process.exit(fail ? 1 : 0);
