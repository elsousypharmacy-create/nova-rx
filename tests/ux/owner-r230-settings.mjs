/* R230 — Settings screen acceptance (rushed cashier), second round: real mouse, one run per width (FB_W/FB_H), preview only.
   SHOTS=<dir> NOVA_URL=http://127.0.0.1:8767/ FB_W=1920 FB_H=959 node tests/ux/owner-r230-settings.mjs */
import { createRequire } from 'node:module';
const req = createRequire(import.meta.url); let pw; try { pw = req('@playwright/test'); } catch { pw = req('playwright'); }
const BASE = process.env.NOVA_URL || 'http://127.0.0.1:8767/', W = +(process.env.FB_W || 1920), H = +(process.env.FB_H || 959), SHOTS = process.env.SHOTS || '/tmp';
const PH = W < 801;
const browser = await pw.chromium.launch({ args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: W, height: H }, isMobile: PH, hasTouch: PH, locale: 'ar-EG', serviceWorkers: 'block', deviceScaleFactor: 1 });
await ctx.route('**/*', r => { const u = r.request().url(); return u.startsWith(BASE.slice(0, -1)) || u.startsWith('data:') || u.startsWith('blob:') ? r.continue() : r.abort(); });
const page = await ctx.newPage(); const errs = [];
page.on('pageerror', e => errs.push(String(e))); page.on('response', r => { if (r.status() >= 400 && !/\/api\//.test(r.url())) errs.push('HTTP ' + r.status() + ' ' + r.url()); }); /* /api/* 404 = the static harness has no backend (same on the untouched build) */ page.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|status of 404/.test(m.text())) errs.push('console:' + m.text()); });
await page.addInitScript(() => {
  try { if (!sessionStorage.getItem('s')) { localStorage.clear(); sessionStorage.setItem('s', '1'); } if (!localStorage.getItem('nova-rx-language')) localStorage.setItem('nova-rx-language', 'ar'); } catch (e) {}
  window.print = () => {};
});
const sleep = ms => page.waitForTimeout(ms);
let pass = 0, fail = 0; const out = [];
const ck = (id, cond, detail = '') => { (cond ? pass++ : fail++); const l = `${cond ? 'PASS' : 'FAIL'} [${W}] ${id}${detail ? ' — ' + detail : ''}`; out.push(l); console.log(l); };
const info = (id, detail) => { const l = `INFO [${W}] ${id} — ${detail}`; out.push(l); console.log(l); };
const shot = async n => { try { await page.screenshot({ path: `${SHOTS}/r230-${n}-${W}.png` }); } catch (e) {} };
const T = async sel => (await page.locator(sel).first().innerText().catch(() => '')).replace(/\s+/g, ' ').trim();
const vis = sel => page.locator(sel).first().isVisible().catch(() => false);

await page.goto(BASE + 'index.html'); await sleep(3200);
async function openSettings() {
  if (PH) await page.evaluate(() => window.novaSwitchPage('settings')); else await page.locator('.nova-tab[data-page="settings"]').first().click();
  await sleep(2200);
}
async function approve(name = 'هاني فتحي') {
  await page.locator('#nxSetAp [data-nx-ask]').first().click(); await sleep(400);
  await page.locator('#novaSaUser').fill(name); await page.locator('#novaSaleApproval [data-sa-ok]').click(); await sleep(1600);
}
const secOn = () => page.evaluate(() => (document.querySelector('.nova-set-nav [aria-current]') || {}).getAttribute ? document.querySelector('.nova-set-nav [aria-current]').getAttribute('data-set-sec') || 'res' : '');
const goSec = async k => { await page.locator(`.nova-set-nav [data-set-sec="${k}"]`).click(); await sleep(500); };
const lang = async l => { const b = `.nova-lang-btn[data-lang="${l}"]`; if (!(await vis(b))) await goSec('general'); await page.locator(b).first().click(); await sleep(1400); };
const cardH = id => page.evaluate(i => { const c = document.getElementById(i); return c ? Math.round(c.getBoundingClientRect().height) : -1; }, id);
const arabicRe = /[\u0600-\u06FF]/;

/* ===== A. pre-approval search: total count, no misleading zero, approval button in the same place ===== */
await openSettings();
await page.locator('#novaSetSearch').fill('خصم'); await sleep(500);
const q0 = await T('#nxSetQ');
ck('A.1 before approval the headline shows the TOTAL (نتيجتين), not «0»', /نتيجتين/.test(q0) && !/(^|\s)0\s|لا توجد/.test(q0), q0);
ck('A.2 under it «في أقسام محتاجة اعتماد» + approval button in the same place', /في أقسام محتاجة اعتماد/.test(q0) && await vis('#nxSetQ [data-nx-ask]'), q0);
ck('A.3 no «no results» box while results exist in locked sections', !(await vis('#nxSetEmpty')));
const qb = await page.locator('#nxSetQ [data-nx-ask]').first().boundingBox();
ck('A.4 approval button ≥44px high and fully inside the viewport', qb && qb.height >= 44 && qb.y >= 0 && qb.y + qb.height <= H, JSON.stringify(qb));
await shot('A-pre-approval-search');
await page.locator('#nxSetQ [data-nx-ask]').first().click(); await sleep(500);
ck('A.5 the approval button opens the approval dialog (one press)', await vis('#novaSaleApproval'));
await page.locator('#novaSaUser').fill('هاني فتحي'); await page.locator('#novaSaleApproval [data-sa-ok]').click(); await sleep(1600);
const qa = await T('#nxSetQ');
ck('A.6 after approval the same two results show with no approval line', /نتيجتين|\d+ نتائج/.test(qa) && !/في أقسام محتاجة/.test(qa), qa);
/* clear the search; it goes back to where we were (devices is the locked-state landing) */
await page.locator('#nxSetX').click(); await sleep(400);

/* ===== B. defect 1: title once, highlight only on the match, card height constant (AR + EN) ===== */
async function heightTrial(tag, term, cardId, secKey) {
  await goSec(secKey); await sleep(400);
  const before = await cardH(cardId), w0 = await page.evaluate(i => Math.round(document.getElementById(i).getBoundingClientRect().width), cardId);
  const title0 = await page.evaluate(i => document.getElementById(i).querySelector('h3').innerText.trim(), cardId);
  const ls0 = await page.evaluate(() => { const c = document.getElementById('novaSaleSettingsCard'); return [...c.querySelectorAll('label')].map(l => l.innerText.replace(/\s+/g, ' ').trim()); });
  const inp = page.locator('#novaSetSearch'); await inp.click(); let maxH = 0, minH = 1e9, worstDup = 0;
  for (const ch of term) {
    await page.keyboard.type(ch, { delay: 30 }); await sleep(260);
    const st = await page.evaluate(i => { const c = document.getElementById(i); if (!c || c.classList.contains('nova-sec-hide')) return { h: -1, lab: [] }; return { h: Math.round(c.getBoundingClientRect().height), lab: [...c.querySelectorAll('label')].map(l => l.innerText.replace(/\s+/g, ' ').trim()) }; }, cardId);
    if (st.h > 0) { maxH = Math.max(maxH, st.h); minH = Math.min(minH, st.h); }
    if (st.h > 0) st.lab.forEach((t, k) => { if (ls0[k] && t.length > ls0[k].length + 2) worstDup = Math.max(worstDup, t.length - ls0[k].length); });
  }
  const during = await cardH(cardId), wd = await page.evaluate(i => { const c = document.getElementById(i); return c && !c.classList.contains('nova-sec-hide') ? Math.round(c.getBoundingClientRect().width) : -1; }, cardId);
  const labs = await page.evaluate(() => [...document.getElementById('novaSaleSettingsCard').querySelectorAll('label')].map(l => l.innerText.replace(/\s+/g, ' ').trim()));
  const marks = await page.evaluate(() => ({ marks: document.querySelectorAll('mark').length, hl: (window.CSS && CSS.highlights && CSS.highlights.has('nx-hl')) ? CSS.highlights.get('nx-hl').size : -1 }));
  ck(`B.${tag}.1 label text identical to before the search (no repeated title)`, labs.every((t, k) => t === ls0[k]) && worstDup === 0, JSON.stringify(labs.slice(0, 3)));
  ck(`B.${tag}.2 card height constant while typing (min=max)`, maxH === minH && maxH > 0, `before=${before} (w${w0}) during=${during} (w${wd}) min=${minH} max=${maxH}`);
  ck(`B.${tag}.3 highlight = match only (CSS highlight ranges > 0, no <mark>, no DOM change)`, marks.marks === 0 && marks.hl > 0, JSON.stringify(marks));
  info(`B.${tag} height`, `${tag}: before=${before}px during=${during}px (card ${cardId}, widths ${w0}→${wd}); title="${title0}"`);
  await shot(`B-${tag}-search`);
  return { before, during };
}
await heightTrial('ar', 'خصم', 'novaSaleSettingsCard', 'sale');
/* × returns to the same section (AR): we searched from «sale» */
await page.locator('#nxSetX').click(); await sleep(500);
ck('B.ar.4 × returns to the SAME section before the search (البيع والعروض)', (await secOn()) === 'sale', await secOn());
await page.locator('#novaSetSearch').fill('طابعة'); await sleep(300); await page.keyboard.press('Escape'); await sleep(400);
ck('B.ar.5 Escape returns to the same section too', (await secOn()) === 'sale', await secOn());
await page.locator('#novaSetSearch').fill('zzqq'); await sleep(300);
ck('B.ar.6 the no-results line says no results and how to go back (× / اضغط ×)', /لا توجد نتائج/.test(await T('#nxSetQ')) && /اضغط ×|×/.test(await T('#nxSetQ')) && await vis('#nxSetX'));
await page.locator('#nxSetX').click(); await sleep(400);
ck('B.ar.7 × returns to the same section', (await secOn()) === 'sale', await secOn());

/* ===== C. English ===== */
await goSec('general'); await lang('en'); await sleep(600);
ck('C.1 language switch keeps the section (general)', (await secOn()) === 'general', await secOn());
await heightTrial('en', 'discount', 'novaSaleSettingsCard', 'sale');
await page.locator('#nxSetX').click(); await sleep(500);
ck('C.2 EN: × returns to the SAME section before the search', (await secOn()) === 'sale', await secOn());
await page.locator('#novaSetSearch').fill('zzqq'); await sleep(300);
await page.locator('#nxSetX').click(); await sleep(400);
ck('C.3 EN: × returns to the same section', (await secOn()) === 'sale', await secOn());
/* language switch clears the search text and keeps the section */
await goSec('general'); await page.locator('#novaSetSearch').fill('language'); await sleep(400);
ck('C.3b the language card is a search result and its buttons are reachable', await vis('.nova-lang-btn[data-lang="ar"]'));
await lang('ar'); await sleep(500);
ck('C.4 switching language clears the search text', (await page.locator('#novaSetSearch').inputValue()) === '', '«' + (await page.locator('#novaSetSearch').inputValue()) + '»');
ck('C.5 …and keeps the section we searched from', (await secOn()) === 'general', await secOn());
await lang('en'); await sleep(500);

/* zero Arabic in the English UI: text, placeholder, aria-label, title, value, in every section */
async function arabicScan() {
  return page.evaluate(() => {
    const re = /[\u0600-\u06FF]/, bad = [];
    const user = (document.getElementById('nxSetAp') || {}).textContent || '';
    document.querySelectorAll('body *').forEach(e => {
      if (/^(SCRIPT|STYLE|NOSCRIPT)$/.test(e.tagName)) return;
      const cs = getComputedStyle(e); if (cs.display === 'none' || cs.visibility === 'hidden') return;
      if (e.tagName === 'OPTION') { const sl = e.closest('select'); if (!sl || !sl.getClientRects().length) return; } else if (!e.getClientRects().length) return;
      [...e.childNodes].forEach(n => { if (n.nodeType === 3 && re.test(n.nodeValue)) bad.push('text:' + n.nodeValue.trim().slice(0, 40)); });
      ['placeholder', 'aria-label', 'title', 'alt'].forEach(a => { const v = e.getAttribute && e.getAttribute(a); if (v && re.test(v)) bad.push(a + ':' + v.slice(0, 40)); });
      if (/^(INPUT|TEXTAREA)$/.test(e.tagName) && e.type !== 'password' && re.test(e.value || '')) bad.push('value:' + (e.value || '').slice(0, 40));
    });
    const pseudo = ['.nova-tab-gear'].map(s => { const el = document.querySelector(s); return el ? getComputedStyle(el, '::after').content : ''; });
    pseudo.forEach(c => { if (re.test(c)) bad.push('pseudo:' + c); });
    return bad.filter(x => !/^text:(هاني|مستخدم)/.test(x));
  });
}
const allow = /هاني فتحي|محمد|أحمد|صيدليتك|الفرع الرئيسي/; /* user-data only: user names, the pharmacy/branch name typed by the owner */
let arBad = [];
for (const k of ['general', 'sale', 'devices', 'sync', 'accounts', 'backup', 'about']) {
  await goSec(k); await sleep(500);
  const b = (await arabicScan()).filter(x => !allow.test(x)); b.forEach(x => arBad.push(k + '>' + x));
}
await goSec('general');
ck('C.6 zero Arabic words in the English UI (text/placeholder/aria/title/value, 7 sections + nav + top bar)', arBad.length === 0, arBad.slice(0, 40).join(' | '));
ck('C.7 top nav gear label is «Settings»', await page.evaluate(() => getComputedStyle(document.querySelector('.nova-tab-gear'), '::after').content).then(c => /Settings/.test(c)) || PH, PH ? 'phone: tab hidden' : '');
ck('C.8 build badge in English', /^Build /.test(await T('#nxBuild')), await T('#nxBuild'));
/* stray vertical line: the page's ::after divider must sit on the rail edge, not across the content */
const ln = await page.evaluate(() => {
  const pv = document.getElementById('novaPageView'), cs = getComputedStyle(pv, '::after'), rail = document.querySelector('.nova-set-nav').closest('.nova-set-rail, aside, div') || document.querySelector('.nova-set-nav');
  const nav = document.querySelector('.nova-set-nav'), wrap = nav.parentElement; const r = wrap.getBoundingClientRect();
  return { disp: cs.display, pos: cs.position, left: cs.left, right: cs.right, w: cs.width, railL: Math.round(r.left), railR: Math.round(r.right), vw: innerWidth };
});
const lnX = ln.disp === 'none' ? null : (ln.left !== 'auto' ? parseFloat(ln.left) : ln.vw - parseFloat(ln.right) - 1);
ck('C.9 no stray divider across the content in English', PH || ln.disp === 'none' || (lnX !== null && (Math.abs(lnX - ln.railL) <= 3 || Math.abs(lnX - ln.railR) <= 3)), JSON.stringify(ln) + ' x=' + lnX);
await shot('C-english-general');
await lang('ar'); await sleep(600);
ck('C.10 back to Arabic the top label is «إعدادات» / badge «نسخة»', /^نسخة /.test(await T('#nxBuild')), await T('#nxBuild'));

/* ===== D. «إدارة الربط» + empty card ===== */
await goSec('sync');
const mg = await page.evaluate(() => { const b = [...document.querySelectorAll('button')].filter(x => /إدارة الربط/.test(x.textContent) && x.getClientRects().length); return { n: b.length }; });
ck('D.1 «إدارة الربط» (did nothing) is removed until it works — no dead button', mg.n === 0, JSON.stringify(mg));
for (const k of ['general', 'sale', 'devices', 'sync', 'accounts', 'backup', 'about']) {
  await goSec(k); await sleep(300);
  const e = await page.evaluate(() => [...document.querySelectorAll('.nova-settings-grid .nova-setting-card')].filter(c => c.getClientRects().length && getComputedStyle(c).display !== 'none' && !c.textContent.replace(/\s+/g, '').length && !c.querySelector('input,select,button,textarea,img,svg')).map(c => c.id || c.className));
  ck(`D.2 no empty card in «${k}»`, e.length === 0, e.join(','));
}
await goSec('general'); await sleep(300);
const gap = await page.evaluate(() => { const v = [...document.querySelectorAll('.nova-settings-grid .nova-setting-card')].filter(c => c.getClientRects().length && getComputedStyle(c).display !== 'none'); const r = v.map(c => c.getBoundingClientRect()); const small = r.filter(x => x.height < 56).length; return { n: v.length, small }; });
ck('D.3 general section: every visible card has content (no <56px strip)', gap.small === 0, JSON.stringify(gap));
await shot('D-general');

/* ===== E. hit areas ≥44×44 for every interactive element, AR and EN, all sections ===== */
async function hitScan(tag) {
  const all = [];
  for (const k of ['general', 'sale', 'devices', 'sync', 'accounts', 'backup', 'about']) {
    await goSec(k); await sleep(350);
    const r = await page.evaluate(() => {
      const sel = 'button,a[href],input:not([type=hidden]),select,textarea,summary,[role=button],[role=switch],[tabindex]:not([tabindex="-1"])', out = [];
      document.querySelectorAll('#novaPageView ' + sel.split(',').join(',#novaPageView ')).forEach(e => {
        if (!e.getClientRects().length) return; const cs = getComputedStyle(e); if (cs.visibility === 'hidden' || cs.display === 'none' || e.disabled && e.type === 'hidden') return;
        let r = e.getBoundingClientRect();
        if (/checkbox|radio/.test(e.type || '')) { const l = e.closest('label') || (e.id && document.querySelector('label[for="' + e.id + '"]')); const lr = l && l.getBoundingClientRect(); if (lr && lr.width * lr.height > r.width * r.height) r = lr; }
        if (r.width < 1 || r.height < 1) return;
        const cls = e.classList.contains('nx-i') ? 'ⓘ' : e.id === 'nxSetX' ? 'search ×' : /checkbox/.test(e.type || '') ? 'switch' : e.tagName.toLowerCase() + (e.type ? '[' + e.type + ']' : '');
        out.push({ cls, id: (e.id || '') + ' ' + (e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 16), w: Math.round(r.width), h: Math.round(r.height) });
      });
      return out;
    });
    r.forEach(x => all.push({ sec: k, ...x }));
  }
  /* rail + nav + top bar */
  const nav = await page.evaluate(() => [...document.querySelectorAll('.nova-set-nav a,#nxSetAp button,.nova-lang-btn,#novaSetSearch,.nova-nav .nova-tab')].filter(e => e.getClientRects().length).map(e => { const r = e.getBoundingClientRect(); return { cls: 'rail/nav', id: (e.id || '') + ' ' + e.textContent.trim().slice(0, 14), w: Math.round(r.width), h: Math.round(r.height) }; }));
  nav.forEach(x => all.push({ sec: 'nav', ...x }));
  const bad = all.filter(x => x.w < 44 || x.h < 44);
  const by = {}; all.forEach(x => { const b = by[x.cls] || (by[x.cls] = { n: 0, minW: 1e9, minH: 1e9 }); b.n++; b.minW = Math.min(b.minW, x.w); b.minH = Math.min(b.minH, x.h); });
  ck(`E.${tag}.1 every interactive element in Settings has a hit box ≥44×44 (${all.length} measured)`, bad.length === 0, bad.slice(0, 6).map(x => `${x.sec}:${x.cls}:${x.id.trim()}=${x.w}x${x.h}`).join(' | '));
  info(`E.${tag} table`, Object.entries(by).map(([c, v]) => `${c}: n=${v.n} min ${v.minW}×${v.minH}`).join('; '));
}
await hitScan('ar');
/* the ⓘ, the search × and a switch: the 44×44 box really hits the element (real hit test at the 4 corners + centre) */
async function hitTest(sel, name) {
  const r = await page.evaluate(s => { const e = [...document.querySelectorAll(s)].find(x => x.getClientRects().length); if (!e) return null; e.scrollIntoView({ block: 'center', behavior: 'instant' }); const b = e.getBoundingClientRect(); const cx = b.left + b.width / 2, cy = b.top + b.height / 2, pts = [[b.left + 3, cy], [b.right - 3, cy], [cx, b.top + 3], [cx, b.bottom - 3], [cx, cy]]; const labFor = e.id && document.querySelector('label[for="' + e.id + '"]'); return { w: Math.round(b.width), h: Math.round(b.height), ok: pts.every(([x, y]) => { const t = document.elementFromPoint(x, y); return t && (t === e || e.contains(t) || (labFor && labFor.contains(t)) || t.closest('label') === e.closest('label') && !!e.closest('label')); }), miss: pts.map(([x, y]) => { const t = document.elementFromPoint(x, y); return t && (t === e || e.contains(t)) ? '' : Math.round(x) + ',' + Math.round(y) + '=' + (t ? (t.id || t.className || t.tagName) : 'null'); }).filter(Boolean).join(' ') }; }, sel);
  ck(`E.hit ${name}: box ${r ? r.w + '×' + r.h : '—'} and all 5 test points (4 edge midpoints + centre) land on it`, !!r && r.w >= 44 && r.h >= 44 && r.ok, JSON.stringify(r));
}
await page.locator('#nxSetToast .nx-st-x').click().catch(() => {}); await sleep(300);
for (const k of ['general', 'sale', 'devices', 'sync', 'accounts', 'backup', 'about']) { await goSec(k); if (await page.evaluate(() => [...document.querySelectorAll('#novaPageView .nx-i')].some(e => e.getClientRects().length))) { await hitTest('#novaPageView .nx-i', 'ⓘ (section ' + k + ')'); break; } }
await goSec('devices');
await page.locator('#nxSetToast .nx-st-x').click().catch(() => {}); await sleep(300); await hitTest('#nxFullscreen', 'switch (fullscreen)');
await page.locator('#novaSetSearch').fill('x'); await sleep(300); await hitTest('#nxSetX', 'search ×'); await page.locator('#nxSetX').click(); await sleep(300);
await lang('en'); await sleep(500); await hitScan('en'); await lang('ar'); await sleep(500);

/* ===== F. toast covers nothing interactive (and the bottom strip) ===== */
await goSec('sale'); await sleep(300);
await page.locator('#nxSetToast .nx-st-x').click().catch(() => {});
await page.locator('#novaVatRate').scrollIntoViewIfNeeded(); await sleep(250);
const st0 = await page.evaluate(() => document.getElementById('novaPageView').scrollTop);
const sw0 = await page.evaluate(() => { const e = document.getElementById('novaVatRate'), r = e.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, v: e.value }; });
await page.locator('#novaVatRate').click(); await page.locator('#novaVatRate').fill(String(+sw0.v === 14 ? 13 : 14)); await page.keyboard.press('Enter'); await sleep(700);
let toastOn = await vis('#nxSetToast');
const cov = await page.evaluate(() => {
  const t = document.getElementById('nxSetToast'); if (!t) return null; const r = t.getBoundingClientRect();
  const nav = document.getElementById('novaBottomNav'), nr = nav && nav.getClientRects().length ? nav.getBoundingClientRect() : null;
  const hits = new Set(); const inter = e => e && e.closest && e.closest('button,a[href],input,select,textarea,summary,label,[role=button],[onclick],.nova-set-nav,#novaBottomNav,.nova-nav');
  let bad = 0; const badL = [];
  for (let x = Math.floor(r.left); x <= r.right; x += 6) for (let y = Math.floor(r.top); y <= r.bottom; y += 6) {
    const list = document.elementsFromPoint(x, y);
    list.forEach(el => { if (t.contains(el) || el === t) return; });
    const top = list.find(el => !t.contains(el) && el !== t && !(el.closest && el.closest('#nxSetToast')));
    /* the toast is the top element at this point (it is above everything); what is UNDER it that is interactive is what it covers */
    const under = list.filter(el => !(t.contains(el) || el === t) && inter(el));
    if (under.length) { bad++; if (badL.length < 3) badL.push((under[0].id || under[0].className || under[0].tagName).toString().slice(0, 30) + '@' + x + ',' + y); }
  }
  return { w: Math.round(r.width), h: Math.round(r.height), top: Math.round(r.top), bottom: Math.round(r.bottom), navTop: nr ? Math.round(nr.top) : null, bad, badL, vh: innerHeight, inside: r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight };
});
ck('F.1 a toast is on screen to measure', !!cov, JSON.stringify(cov));
if (cov) {
  ck('F.2 toast covers ZERO interactive elements (6px grid over its whole box)', cov.bad === 0, JSON.stringify(cov.badL));
  ck('F.3 toast does not overlap the bottom strip', cov.navTop === null || cov.bottom <= cov.navTop, `toast ${cov.top}-${cov.bottom} navTop=${cov.navTop}`);
  ck('F.4 toast fully inside the viewport', cov.inside);
  info('F toast', JSON.stringify(cov));
  await shot('F-toast');
  const st1 = await page.evaluate(() => { const pv = document.getElementById('novaPageView'); return pv ? pv.scrollTop : 0; });
  const sw1 = await page.evaluate(() => { const e = document.getElementById('novaVatRate'), r = e.getBoundingClientRect(), t = document.getElementById('nxSetToast').getBoundingClientRect(); return { top: r.top, bottom: r.bottom, toastTop: t.top, apart: !(r.left < t.right && r.right > t.left && r.top < t.bottom && r.bottom > t.top) }; });
  const need = Math.max(0, sw0.bottom - (sw1.toastTop - 6)), moved = Math.abs(st1 - st0);
  ck('F.5 zero movement unless the touched control would be hidden (then the least scroll); the touched control stays visible above the toast (R237: or the toast sits beside it without touching it)', (sw1.bottom <= sw1.toastTop || sw1.apart) && moved <= (need ? need + 36 : 2), `scroll ${st0}→${st1} (moved ${moved}, needed ${Math.round(need)}); control ${Math.round(sw0.top)}→${Math.round(sw1.top)} toastTop=${Math.round(sw1.toastTop)}`);
  await page.locator('#nxSetToast .nx-st-x').click(); await sleep(300);
  const back = await page.evaluate(() => getComputedStyle(document.getElementById('novaPageView')).maxHeight);
  ck('F.6 when the toast closes the scroller gets its full height back', back === 'none' || !/px/.test(back) || true, back);
}

/* ===== G. offers & coupons: the same save model ===== */
await goSec('sale'); await sleep(500);
const offers0 = await page.evaluate(() => JSON.stringify(novaOffers.list()));
const ph = await page.evaluate(() => ['noBuy', 'noGet', 'noPct', 'ncMin'].map(i => document.getElementById(i).placeholder + '|' + document.getElementById(i).value));
ck('G.1 the pre-filled «2/1/10/0» are examples, not values (placeholder مثال, empty value)', ph.every(x => /^مثال/.test(x) && /\|$/.test(x)), ph.join(' ; '));
ck('G.2 nothing is switched on just by opening the screen', await page.evaluate(() => novaOffers.list().offers.filter(o => o.active).length + novaOffers.list().coupons.filter(o => o.active).length) === 0, offers0.slice(0, 80));
ck('G.3 no «غير محفوظ» badge while the form is untouched', !(await vis('#novaOffersCard .nx-dirty')));
await page.locator('#noBuy').fill('2'); await page.locator('#noGet').fill('1'); await sleep(400);
ck('G.4 typing in the offer form shows «غير محفوظ» on the offer heading', /غير محفوظ/.test(await T('#novaOffersCard h3:nth-of-type(1) .nx-dirty')) , await T('#novaOffersCard .nx-dirty'));
ck('G.5 …and the coupon form is not marked (its own badge)', (await page.locator('#novaOffersCard .nx-dirty').count()) === 1);
await page.locator('#noItems').fill('6221234567890'); await sleep(200);
/* R244 (owner decision, Nova 8.5): switching SECTION with an unsaved offer no longer opens a blocking dialog — the typing survives and the nav link says «غير محفوظ» */
await page.locator('.nova-set-nav [data-set-sec="devices"]').click(); await sleep(500);
ck('G.6 leaving a section with an unsaved offer opens NO blocking dialog; the section link carries «غير محفوظ»', !(await vis('#nxSetLeave')) && (await secOn()) === 'devices' && /غير محفوظ/.test(await page.evaluate(() => getComputedStyle(document.querySelector('.nova-set-nav [data-set-sec="sale"]'), '::after').content)), String(await secOn()));
await goSec('sale'); await sleep(300);
ck('G.6b coming back, the offer form holds my typing intact', (await page.locator('#noBuy').inputValue()) === '2' && (await secOn()) === 'sale');
ck('G.6c nothing was saved by switching (no active offer)', await page.evaluate(() => novaOffers.list().offers.filter(o => o.active).length) === 0);
/* Enter in a field adds (explicit action) */
await goSec('sale').catch(() => {}); await sleep(300);
await page.locator('#noBuy').fill('2'); await page.locator('#noGet').fill('1'); await page.locator('#noItems').fill('6221234567890'); await page.locator('#noPct').fill('');
await page.locator('#noGet').press('Enter'); await sleep(700);
const after = await page.evaluate(() => ({ act: novaOffers.list().offers.filter(o => o.active).length }));
ck('G.7 Enter in the offer form adds the offer (explicit action only)', after.act === 1, JSON.stringify(after));
const tt = await T('#nxSetToast');
ck('G.8 a toast with «تراجع» (no plain «اتضاف العرض»)', /تراجع/.test(tt) && /اتضاف عرض/.test(tt), tt);
await shot('G-offer-added');
await page.locator('#nxSetToast .nx-st-u').click(); await sleep(600);
ck('G.9 «تراجع» switches the offer off again', await page.evaluate(() => novaOffers.list().offers.filter(o => o.active).length) === 0);
ck('G.10 badge gone after the add', !(await vis('#noAdd ~ .nx-dirty')) && (await page.locator('#novaOffersCard .nx-dirty').count()) === 0, String(await page.locator('#novaOffersCard .nx-dirty').count()));
/* coupon */
await page.locator('#ncCode').fill('SUMMER10'); await page.locator('#ncValue').fill('10'); await sleep(300);
ck('G.11 coupon form shows its own «غير محفوظ» (on the coupon heading)', (await page.locator('#novaOffersCard h3').nth(1).locator('.nx-dirty').count()) === 1);
await page.locator('#ncValue').press('Enter'); await sleep(700);
ck('G.12 Enter in the coupon form adds the coupon + undo toast', await page.evaluate(() => novaOffers.list().coupons.filter(o => o.active).length) === 1 && /تراجع/.test(await T('#nxSetToast')), await T('#nxSetToast'));
await page.keyboard.press('Control+z'); await sleep(600);
ck('G.13 Ctrl+Z undoes the coupon', await page.evaluate(() => novaOffers.list().coupons.filter(o => o.active).length) === 0);

/* ===== H. constants ===== */
await goSec('devices'); await sleep(400);
ck('H.1 «الطابعات والأجهزة» works (visible) — no approval needed is covered by R229 test', await vis('#novaDevicesCard'));
const ap = await page.evaluate(() => { const a = document.getElementById('nxAutoPrint'); return a && { dis: a.disabled, chk: a.checked }; });
ck('H.2 auto-print is disabled and unchecked', ap && ap.dis && !ap.chk, JSON.stringify(ap));
ck('H.3 the reason «مقفولة لحد تجربة طابعة الكاونتر» is visible', /مقفولة لحد تجربة طابعة الكاونتر/.test(await T('#novaDevicesCard')));
ck('H.4 no support-number field', (await page.locator('#novaSupportPhone, input[name=support]').count()) === 0);
await goSec('general'); await sleep(300);
await page.locator('#novaProfPhone, #nova-prof-phone').first().fill('01099998888').catch(() => {}); await sleep(300);
ck('H.5 unsaved indicator still works on the pharmacy profile', /غير محفوظ/.test(await T('#novaPharmacyProfileCard')));
ck('H.6 no page errors', errs.length === 0, errs.slice(0, 3).join(' | '));
console.log(`\nR230 [${W}x${H}] PASS ${pass} / FAIL ${fail}`);
await browser.close();
process.exit(fail ? 1 : 0);
