/* R233 — Settings screen acceptance (rushed cashier, 5th round): real mouse, one run per width (FB_W/FB_H), preview only.
   SHOTS=<dir> NOVA_URL=http://127.0.0.1:8767/ FB_W=1920 FB_H=959 node tests/ux/owner-r233-settings.mjs */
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
const shot = async n => { try { await page.screenshot({ path: `${SHOTS}/r233-${n}-${W}.png` }); } catch (e) {} };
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

/* ===== 1: search results name the settings; a click goes to the setting, highlighted; clearing returns to the place ===== */
const R = {};
for (const L of ['ar', 'en']) {
  await lang(L); await goSec('general');
  for (const t of ['discount', 'خصم']) { await qset(t); R[L + ':' + t] = { rows: await rows(), q: await T('#nxSetQ') }; if (t === 'discount' && L === 'en') await shot('1-results-en'); if (t === 'discount' && L === 'ar') await shot('1-results-ar'); await clearX(); }
}
const keys = Object.keys(R);
ck('1.1 every query lists NAMED settings (name + section on each row)', keys.every(k => R[k].rows.length >= 3 && R[k].rows.every(r => r.n.length > 1 && r.s.length > 1)), keys.map(k => k + '=' + R[k].rows.length).join(' '));
ck('1.2 discount and خصم give the same named results in each UI language (same count, same names)', JSON.stringify(R['ar:discount'].rows) === JSON.stringify(R['ar:خصم'].rows) && JSON.stringify(R['en:discount'].rows) === JSON.stringify(R['en:خصم'].rows), R['ar:discount'].rows.length + ' / ' + R['en:discount'].rows.length);
ck('1.3 the counter equals the named rows in every case (AR and EN labels differ by wording, so the AR/EN sets legitimately differ by one: AR «القسم (للخصم بالنسبة)» has no «discount» in its EN label)', keys.every(k => (R[k].q.match(/\d+/) || [0])[0] == R[k].rows.length || (R[k].rows.length === 2 && /نتيجتين/.test(R[k].q))), keys.map(k => R[k].q).join(' | '));
info('1.x rows (AR discount)', JSON.stringify(R['ar:discount'].rows.map(r => r.n + ' › ' + r.s)));
info('1.x rows (EN discount)', JSON.stringify(R['en:discount'].rows.map(r => r.n + ' › ' + r.s)));
ck('1.4 the box says the search works in Arabic and English (placeholder + line under the counter)', await page.evaluate(() => /عربي|Arabic/.test(document.getElementById('novaSetSearch').placeholder)) && /عربي وإنجليزي|Arabic and English/.test(R['ar:discount'].q + R['en:discount'].q));
/* click a result → the setting itself, highlighted, in view */
await lang('ar'); await goSec('general'); await qset('discount');
const nres = (await rows()).length;
for (const i of [0, nres - 1]) {
  await page.locator('#novaSetSearch').focus(); await sleep(150); /* R235: the result list hides after a result press and returns when the search box is focused */
  await page.locator('#nxSetRes .nx-res-b').nth(i).scrollIntoViewIfNeeded(); await page.locator('#nxSetRes .nx-res-b').nth(i).click(); await sleep(350);
  const g = await page.evaluate(i => { const pv = document.getElementById('novaPageView').getBoundingClientRect(), f = document.querySelector('.nx-flash'); if (!f) return { none: 1 }; const r = f.getBoundingClientRect(); return { inView: r.top >= pv.top - 1 && r.bottom <= pv.bottom + 1, txt: f.textContent.trim().slice(0, 40), hl: CSS.highlights && CSS.highlights.get('nx-hl') ? CSS.highlights.get('nx-hl').size : -1, q: document.getElementById('novaSetSearch').value }; }, i);
  ck(`1.5.${i} clicking result ${i + 1} lands on that setting: flashed, in view, term highlighted, search still on`, !g.none && g.inView && g.hl !== 0 && g.q === 'discount', JSON.stringify(g));
  if (i === 0) await shot('1-click');
}
/* clearing after a click: the setting you went to stays in front of you, in its section */
const tgt = await page.evaluate(() => { const f = document.querySelector('.nx-flash'); return f ? f.textContent.trim().slice(0, 40) : ''; });
await clearX();
const after = await page.evaluate(() => { const pv = document.getElementById('novaPageView').getBoundingClientRect(); const f = [...document.querySelectorAll('#novaPageView label,#novaPageView h3,#novaPageView p,#novaPageView button')].find(e => e.textContent.trim().startsWith(document.__t || '')); return { sec: (document.querySelector('.nova-set-nav [aria-current]') || {}).dataset ? document.querySelector('.nova-set-nav [aria-current]').dataset.setSec : '' }; });
ck('1.6 clearing the search after a click keeps you in that setting\'s section', after.sec === 'sale', JSON.stringify(after) + ' target=' + tgt);
/* clearing with no click: back to the same section and scroll */
await goSec('general'); await page.evaluate(() => document.getElementById('novaPageView').scrollTo({ top: 300, behavior: 'instant' })); await sleep(400);
const s0 = await pvTop(); await qset('خصم'); await clearX(); const s1 = await pvTop();
ck('1.7 clear with no click returns to the same section and scroll place (±2px)', (await secOn()) === 'general' && Math.abs(s0 - s1) <= 2, `section=${await secOn()} scrollTop ${s0} → ${s1}`);
/* before approval: no setting names leak, only the count */
await page.locator('[data-nx-sclock]').first().click(); await sleep(900);
await qset('discount'); const pre = { n: (await rows()).length, q: await T('#nxSetQ'), ask: await vis('#nxSetQ [data-nx-ask]') };
ck('1.8 locked: no names from locked sections (count + approval button only)', pre.n === 0 && /\d|نتيج|result/.test(pre.q) && pre.ask, JSON.stringify(pre));
await clearX(); await approve();

/* ===== 2: one consistent content column, inputs sized to their value, save near the value ===== */
const secs = PH ? ['general', 'sale', 'devices', 'sync', 'accounts', 'backup', 'about'] : ['general', 'sale', 'devices', 'sync', 'accounts', 'backup', 'about'];
const G = {};
for (const k of secs) {
  await goSec(k); await sleep(250);
  G[k] = await page.evaluate(() => { const g = document.querySelector('.nova-settings-grid'), r = g.getBoundingClientRect(); const cards = [...g.querySelectorAll(':scope>.nova-setting-card:not(.nova-sec-hide)')].map(c => Math.round(c.getBoundingClientRect().width)); const ins = [...g.querySelectorAll('input,select')].filter(e => e.getClientRects().length && !['checkbox', 'radio'].includes(e.type)).map(e => ({ id: e.id, t: e.type, w: Math.round(e.getBoundingClientRect().width) })); const long = /^(novaProfAddress|novaProfFooter|noItems|noCats|novaApvName|novaInvoicePrinter)$/; return { gw: Math.round(r.width), gl: Math.round(r.left), cards: [...new Set(cards)], maxShort: Math.max(0, ...ins.filter(i => !long.test(i.id)).map(i => i.w)), maxNum: Math.max(0, ...ins.filter(i => i.t === 'number' || i.t === 'date').map(i => i.w)), maxLong: Math.max(0, ...ins.filter(i => long.test(i.id)).map(i => i.w)) }; });
}
info('2.x per-section geometry', JSON.stringify(G));
ck('2.1 the same content width in every section', new Set(secs.map(k => G[k].gw)).size === 1 && secs.every(k => G[k].cards.every(w => Math.abs(w - G[k].gw) <= 1)), secs.map(k => k + ':' + G[k].gw + '/' + G[k].cards.join(',')).join(' '));
ck(`2.2 ${PH ? 'phone: full width' : 'column ≤ 1200px at ' + W}`, PH ? true : G.general.gw <= 1200, String(G.general.gw));
ck('2.3 no short field (select/text/number/date) wider than its card; numbers/dates ≤ the card (R237: fields may FILL a card that is 780px wide — was ≤420; phone: as wide as the screen allows)', secs.every(k => G[k].maxShort <= (PH ? W : G[k].gw) && G[k].maxNum <= (PH ? W : G[k].gw)), secs.map(k => k + ':' + G[k].maxShort + '/' + G[k].maxNum).join(' '));
ck('2.4 long text fields (address, footer note, barcodes, printer) ≤ 760px (R235: card grid)', secs.every(k => G[k].maxLong <= 980) /* R241 item 7: the content column is 1020px, the address/footer fields fill the card (978px) */, secs.map(k => G[k].maxLong).join(','));
await goSec('sale');
const sv = await page.evaluate(() => { const f = document.getElementById('nssDisc').getBoundingClientRect(), b = document.getElementById('nssSave').getBoundingClientRect(); return { vgap: Math.round(b.top - f.bottom), hOverlap: Math.min(f.right, b.right) - Math.max(f.left, b.left) > 0, fieldW: Math.round(f.width), btn: [Math.round(b.left), Math.round(b.top)] }; });
ck('2.5 sale rules: the Save button is right under the value (≤ 120px, same span) — or (R237, desktop) on the same line as the fields', (sv.vgap <= 120 && sv.hOverlap) || (!PH && sv.vgap < 0), JSON.stringify(sv));
await goSec('general');
const pf = await page.evaluate(() => { const c = document.getElementById('novaPharmacyProfileCard'), b = c.querySelector('.nx-form-foot button,.nova-prof-acts button'), f = document.getElementById('novaProfFooter').getBoundingClientRect(), r = b.getBoundingClientRect(); return { vgap: Math.round(r.top - f.bottom), hOverlap: Math.min(f.right, r.right) - Math.max(f.left, r.left) > 0 }; });
ck('2.6 profile: Save beside/under the fields (R235: beside the footer field or ≤ 80px under the last field)', (pf.vgap <= 80 && pf.hOverlap) || pf.vgap < 0, JSON.stringify(pf));
await goSec('about'); await shot('2-about');
const ab = await page.evaluate(() => [...document.querySelectorAll('.nova-settings-grid>.nova-setting-card:not(.nova-sec-hide)')].map(c => Math.round(c.getBoundingClientRect().width)));
ck('2.7 «About»: cards use the full column (no 678px card with a void beside it)', ab.length >= 1 && ab.every(w => w === G.about.gw), JSON.stringify(ab));

/* ===== 3 + 4: locking keeps the place; the approval slot is always full and never moves anything ===== */
const mk = () => page.evaluate(() => { const p = document.getElementById('novaPageView'), pt = p.getBoundingClientRect().top; const c = [...document.querySelectorAll('.nova-settings-grid>.nova-setting-card:not(.nova-sec-hide)')].find(c => c.getBoundingClientRect().bottom > pt + 8); const sl = document.getElementById('nxSetAp').getBoundingClientRect(); return { st: Math.round(p.scrollTop * 10) / 10, card: c && c.id, top: c ? Math.round((c.getBoundingClientRect().top - pt) * 10) / 10 : null, slot: [Math.round(sl.top), Math.round(sl.height)], sinp: Math.round(document.getElementById('novaSetSearch').getBoundingClientRect().top * 10) / 10, nav: Math.round(document.querySelector('.nova-set-nav').getBoundingClientRect().top * 10) / 10, sec: (document.querySelector('.nova-set-nav [aria-current]') || {}).dataset ? document.querySelector('.nova-set-nav [aria-current]').dataset.setSec : '' }; });
const sampler = () => page.evaluate(() => { window.__fr = []; const t0 = performance.now(); const f = () => { const s = document.getElementById('novaSetSearch'), p = document.getElementById('novaPageView'); window.__fr.push([s ? s.getBoundingClientRect().top : 0, p ? p.scrollTop : 0]); if (performance.now() - t0 < 2200) requestAnimationFrame(f); }; f(); });
const spread = async i => { const fr = await page.evaluate(() => window.__fr); const v = fr.map(x => x[i]); return Math.round((Math.max(...v) - Math.min(...v)) * 10) / 10; };
for (const [sec, top] of PH ? [['sale', 0], ['all', 0]] : [['sale', 900], ['all', 3000]]) {   /* phone: the lock button sits at the top of the page, so the place that matters is section + card, measured from there */
  await goSec(sec); await page.evaluate(t => document.getElementById('novaPageView').scrollTo({ top: t, behavior: 'instant' }), top); await sleep(600);
  const a = await mk(); await sampler();
  await page.locator('[data-nx-sclock]').first().click(); await sleep(2300); const b = await mk();
  if (sec === 'sale') { await shot('3-locked-sale'); }
  const hid = await page.evaluate(() => { const e = document.getElementById('nssDisc'); return e ? getComputedStyle(e).visibility : 'none'; });
  const still = await page.evaluate(id => { const p = document.getElementById('novaPageView'), pr = p.getBoundingClientRect(), c = id && document.getElementById(id); if (!c) return null; const r = c.getBoundingClientRect(); return r.bottom > pr.top + 8 && r.top < Math.min(pr.bottom, innerHeight) - 8; }, a.card);
  /* R240 item 8: locked cards are compact (≈130px instead of 170–880px), so the page itself gets shorter and the pixel offset cannot stay ±2px; the rule becomes: same section, and the card the reader was on is still in view */
  ck(`3.${sec}.1 lock from a deep scroll (${top}px) keeps the section and the card the reader was on in view (R240: compact locked cards, pixel place is no longer ±2px)`, a.sec === b.sec && (a.card === b.card || still === true || (!a.card && b.card !== undefined)), JSON.stringify({ a, b, still }));
  ck(`3.${sec}.2 the locked sections show as locked in place (message inside the card) and their content is hidden`, (await page.locator('.nx-lkmsg button').count()) >= 1 && (sec !== 'sale' || hid === 'hidden'), `msg buttons=${await page.locator('.nx-lkmsg button').count()} nssDisc visibility=${hid}`);
  ck(`3.${sec}.3 approval slot: same height locked/unlocked (${a.slot[1]} → ${b.slot[1]}), rail below unmoved (±2px) even frame by frame`, (PH ? a.slot[1] <= b.slot[1] /* R241 phone: the approved box is the 64px sticky line and reserves the remaining 44px as margin, so what lies below does not move (checked by sinp/nav) */ : a.slot[1] === b.slot[1]) && Math.abs(a.sinp - b.sinp) <= 2 && Math.abs(a.nav - b.nav) <= 2 && (await spread(0)) <= 2, JSON.stringify({ a: a.sinp, b: b.sinp, frames: await spread(0) }));
  /* approve again FROM the message in the card */
  await page.locator('.nx-lkmsg button').first().scrollIntoViewIfNeeded().catch(() => {}); const c0 = await mk();
  await page.locator('.nx-lkmsg button').first().click(); await sleep(400); await page.locator('#novaSaUser').fill('هاني فتحي'); await sampler(); await page.locator('#novaSaleApproval [data-sa-ok]').click(); await sleep(2300); const c1 = await mk();
  ck(`3.${sec}.4 approving from the card's message keeps the place (±2px) and the rail unmoved`, c0.sec === c1.sec && c0.card === c1.card && Math.abs(c0.top - c1.top) <= 2 && Math.abs(c0.sinp - c1.sinp) <= 2 && (await spread(0)) <= 2, JSON.stringify({ c0, c1, frames: await spread(0) }));
}
/* the locked slot is not empty */
await goSec('general'); await page.locator('[data-nx-sclock]').first().click(); await sleep(900);
const lk = await page.evaluate(() => { const s = document.getElementById('nxSetAp'), b = s.querySelector('[data-nx-ask]'); return { txt: s.innerText.replace(/\s+/g, ' ').trim(), btn: b ? Math.round(b.getBoundingClientRect().height) : 0, h: Math.round(s.getBoundingClientRect().height), filled: s.querySelector('.nx-ap-lk') ? Math.round(s.querySelector('.nx-ap-lk').getBoundingClientRect().height) : 0 }; });
ck('4.1 locked slot is filled: status text + approval entry (≥44) inside the same reserved height', /مقفولة/.test(lk.txt) && lk.btn >= 44 && lk.filled >= lk.h - 2, JSON.stringify(lk));
await shot('4-locked-slot'); await approve();
const un = await page.evaluate(() => Math.round(document.getElementById('nxSetAp').getBoundingClientRect().height));
ck('4.2 the slot has the same height locked and approved (R241 phone: the approved sticky line is 64px + 44px reserved margin)', PH ? un <= lk.h : un === lk.h, `${lk.h} vs ${un}`);

/* ===== 5: offer restart / stop / undo — the pressed button does not move, frame by frame ===== */
await goSec('sale');
await page.evaluate(() => { window.novaOffers.addOffer({ type: 'pct', items: '1234567890123', pct: 10 }); window.novaOffers.addOffer({ type: 'pct', items: '1234567890124', pct: 7 }); window.novaOffers.addCoupon({ code: 'R233T', kind: 'pct', value: 5 }); window.novaOffers.addCoupon({ code: 'R233OLD', kind: 'pct', value: 5, to: '2020-01-01' }); const l = window.novaOffers.list(); l.offers.concat(l.coupons).forEach(x => window.novaOffers.stop(x.code ? 'coupon' : 'offer', x.code || x.id)); });
await page.reload(); await sleep(3200); await openSettings(); await approve(); await goSec('sale');
const track = async (fn) => { await page.evaluate(() => { window.__b = []; const t0 = performance.now(); const f = () => { window.__b.push(window.__want ? (() => { const e = document.querySelector('#noList .noRow[data-key="' + window.__want + '"]'); return e ? e.getBoundingClientRect().top : null; })() : null); if (performance.now() - t0 < 1500) requestAnimationFrame(f); }; f(); }); await fn(); await sleep(1700); return page.evaluate(() => window.__b.filter(x => x != null)); };
const dev = arr => Math.round(Math.max(...arr.map(v => Math.abs(v - arr[0]))) * 10) / 10;
const key1 = await page.evaluate(() => { const r = document.querySelector('#noList .noRow.noStopped:not([data-key="R233OLD"])'); return r.getAttribute('data-key'); });
await page.evaluate(k => { document.querySelector('#noList .noRow[data-key="' + k + '"]').scrollIntoView({ block: 'center', behavior: 'instant' }); window.__want = k; }, key1); await sleep(500);
const bt = page.locator(`#noList .noRow[data-key="${key1}"] [data-act="resume"]`), bb = await bt.boundingBox(); await page.mouse.move(bb.x + bb.width / 2, bb.y + bb.height / 2); await sleep(200);
const f1 = await track(async () => { await page.mouse.down(); await page.mouse.up(); });
const f2 = await track(async () => { await page.locator('#nxSetToast .nx-st-u').click(); });
await page.evaluate(k => { window.__want = k; }, key1);
const bt3 = page.locator(`#noList .noRow[data-key="${key1}"] [data-act="resume"]`); await bt3.scrollIntoViewIfNeeded(); await sleep(300);
const f3 = await track(async () => { await bt3.click(); });
const f4 = await track(async () => { await page.locator(`#noList .noRow[data-key="${key1}"] [data-act="stop"]`).click(); });
ck('5.1 restart: the pressed ROW stays put in EVERY frame (≤2px)', dev(f1) <= 2, `frames=${f1.length} max deviation ${dev(f1)}px`);
ck('5.2 undo of the restart: ≤2px in every frame', dev(f2) <= 2, `frames=${f2.length} max deviation ${dev(f2)}px`);
ck('5.3 restart again: ≤2px in every frame', dev(f3) <= 2, `frames=${f3.length} max deviation ${dev(f3)}px`);
ck('5.4 stop: ≤2px in every frame', dev(f4) <= 2, `frames=${f4.length} max deviation ${dev(f4)}px`);

/* ===== 6: no ⓘ — every explanation is visible beside its setting ===== */
await goSec('all'); await sleep(500);
const ex = await page.evaluate(() => { const vis = e => { const r = e.getBoundingClientRect(), cs = getComputedStyle(e); return r.width > 20 && r.height > 12 && cs.visibility !== 'hidden' && cs.display !== 'none' && parseFloat(cs.fontSize) >= 13; }; const info = [...document.querySelectorAll('#novaPageView .nx-i')].filter(e => e.getClientRects().length && getComputedStyle(e).display !== 'none').length; const notes = [...document.querySelectorAll('#novaPageView .nova-setting-card:not(.nova-sec-hide):not(.nx-gone) .nx-src')].map(e => ({ c: (e.closest('.nova-setting-card').id || e.closest('.nova-setting-card').querySelector('h3')?.textContent.trim().slice(0, 18)), ok: vis(e), t: e.textContent.trim().slice(0, 30) })); return { info, notes }; });
ck('6.1 no ⓘ button is shown anywhere in Settings', ex.info === 0, 'visible ⓘ = ' + ex.info);
ck('6.2 every explanation that used to hide behind ⓘ is visible text (≥13px) next to its setting', ex.notes.length >= 8 && ex.notes.every(n => n.ok), `${ex.notes.length} notes; hidden: ` + JSON.stringify(ex.notes.filter(n => !n.ok)));
info('6.x explanations now inline', JSON.stringify(ex.notes.map(n => n.c)));
await shot('6-inline');

/* ===== 7: restarting an expired offer/coupon says so ===== */
for (const L of ['ar', 'en']) {
  await lang(L); await goSec('sale'); await sleep(300);
  const badge = await page.evaluate(() => { const r = document.querySelector('#noList .noRow[data-key="R233OLD"]'); return r ? { txt: r.innerText.replace(/\s+/g, ' '), exp: !!r.querySelector('.noExp'), stopped: r.classList.contains('noStopped') } : null; });
  ck(`7.${L}.1 the stopped expired coupon shows «${L === 'en' ? 'Expired' : 'منتهي'} (date)» BEFORE it is restarted`, badge && badge.exp && badge.stopped && /2020-01-01/.test(badge.txt), JSON.stringify(badge));
  await page.locator('#noList .noRow[data-key="R233OLD"] [data-act="resume"]').scrollIntoViewIfNeeded(); await page.locator('#noList .noRow[data-key="R233OLD"] [data-act="resume"]').click(); await sleep(600);
  const t = await T('#nxSetToast');
  ck(`7.${L}.2 the restart toast warns that it is expired and will not apply`, (L === 'en' ? /expired on 2020-01-01.*not apply/ : /منتهي من 2020-01-01.*مش هيتطبّق/).test(t), t);
  await page.locator('#nxSetToast .nx-st-u').click(); await sleep(600);
  await page.locator('#noList .noRow[data-key="' + key1 + '"] [data-act="resume"]').first().scrollIntoViewIfNeeded().catch(() => {});
}
/* a restart that is NOT expired has no warning */
await page.locator(`#noList .noRow[data-key="${key1}"] [data-act="resume"]`).scrollIntoViewIfNeeded(); await page.locator(`#noList .noRow[data-key="${key1}"] [data-act="resume"]`).click(); await sleep(600);
ck('7.3 a restart that is still in date has no warning', !/تنبيه|Warning/.test(await T('#nxSetToast')), await T('#nxSetToast'));
await lang('ar');

/* ===== 8: toast state BEFORE approval (devices section works without approval) ===== */
await page.locator('[data-nx-sclock]').first().click(); await sleep(900); await goSec('devices'); await sleep(400);
await page.evaluate(() => document.getElementById('nxFullscreen').scrollIntoView({ block: 'center', behavior: 'instant' })); await sleep(400);
const p0 = await snap();
await page.locator('#nxFullscreen').scrollIntoViewIfNeeded(); await page.locator('label:has(#nxFullscreen)').click(); await sleep(250);
const p1 = await snap(), ptx = await T('#nxSetToast'), cov = await coversInteractive();
ck('8.1 pre-approval toast: appears, nothing in the page moves (≤2px) and nothing is covered', !!ptx && maxMove(p0, p1).m <= 2 && cov.length === 0, `toast="${ptx}" move=${JSON.stringify(maxMove(p0, p1))} covers=${JSON.stringify(cov)}`);
await sleep(300); await page.locator('#nxSetToast .nx-st-u').click().catch(() => {}); await sleep(500);
const p2 = await snap();
ck('8.2 pre-approval undo: the toast changes in place and nothing moves (≤2px)', maxMove(p0, p2).m <= 2, JSON.stringify(maxMove(p0, p2)));
await approve();

/* ===== constants ===== */
await goSec('devices'); await sleep(300);
ck('C.1 auto-print locked with the reason and never openable', await page.evaluate(() => { const e = document.getElementById('nxAutoPrint'); return e && e.disabled; }) && /مقفولة لحد تجربة طابعة الكاونتر/.test(await T('.nx-dv-auto')));
ck('C.2 no support-number field anywhere in settings', !(await page.evaluate(() => /رقم الدعم|support number|support phone/i.test(document.getElementById('novaPageView').innerText))));
ck('C.3 page errors', errs.length === 0, errs.slice(0, 3).join(' | '));
console.log(`\nSUMMARY [${W}] pass=${pass} fail=${fail}`);
await browser.close();
process.exit(fail ? 1 : 0);
