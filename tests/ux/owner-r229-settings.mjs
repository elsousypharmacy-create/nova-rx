/* R229 — Settings screen acceptance (rushed cashier): real mouse, one run per width (FB_W/FB_H), preview only.
   SHOTS=<dir> NOVA_URL=http://127.0.0.1:8767/ FB_W=1920 FB_H=959 node tests/ux/owner-r229-settings.mjs */
import { createRequire } from 'node:module';
const req = createRequire(import.meta.url); let pw; try { pw = req('@playwright/test'); } catch { pw = req('playwright'); }
const BASE = process.env.NOVA_URL || 'http://127.0.0.1:8767/', W = +(process.env.FB_W || 1920), H = +(process.env.FB_H || 959), SHOTS = process.env.SHOTS || '/tmp';
const PH = W < 801;
const browser = await pw.chromium.launch({ args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: W, height: H }, isMobile: PH, hasTouch: PH, locale: 'ar-EG', serviceWorkers: 'block', deviceScaleFactor: 1 });
await ctx.route('**/*', r => { const u = r.request().url(); return u.startsWith(BASE.slice(0, -1)) || u.startsWith('data:') || u.startsWith('blob:') ? r.continue() : r.abort(); });
const page = await ctx.newPage(); const errs = [];
page.on('pageerror', e => errs.push(String(e))); page.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED/.test(m.text())) errs.push('console:' + m.text()); });
await page.addInitScript(() => {
  try { if (!sessionStorage.getItem('s')) { localStorage.clear(); sessionStorage.setItem('s', '1'); } if (!localStorage.getItem('nova-rx-language')) localStorage.setItem('nova-rx-language', 'ar'); } catch (e) {}
  window.__pc = 0; document.addEventListener('mousedown', () => { window.__pc++; }, true);
  window.__printed = 0; window.print = () => { window.__printed++; window.__printDoc = (document.getElementById('novaStmtDoc') || {}).innerText || ''; };
});
const sleep = ms => page.waitForTimeout(ms);
let pass = 0, fail = 0; const out = [];
const ck = (id, cond, detail = '') => { (cond ? pass++ : fail++); const l = `${cond ? 'PASS' : 'FAIL'} [${W}] ${id}${detail ? ' — ' + detail : ''}`; out.push(l); console.log(l); };
const shot = async n => { try { await page.screenshot({ path: `${SHOTS}/r229-${n}-${W}.png` }); } catch (e) {} };
const presses = () => page.evaluate(() => window.__pc);
const resetP = () => page.evaluate(() => { window.__pc = 0; });
let keys = 0; const key = async k => { keys++; await page.keyboard.press(k); };
const T = async sel => (await page.locator(sel).first().innerText().catch(() => '')).replace(/\s+/g, ' ').trim();
const vis = sel => page.locator(sel).first().isVisible().catch(() => false);

await page.goto(BASE + 'index.html'); await sleep(3200);
async function openSettings() {
  if (PH) await page.evaluate(() => window.novaSwitchPage('settings')); else await page.locator('.nova-tab[data-page="settings"]').first().click();
  await sleep(2200);
}
async function approve(name = 'هاني فتحي') {
  await page.locator('#novaSaUser').fill(name); await page.locator('#novaSaleApproval [data-sa-ok]').click(); await sleep(1600);
}
const secOn = () => page.evaluate(() => (document.querySelector('.nova-set-nav [aria-current]') || {}).textContent || '');
const goSec = async k => { await page.locator(`.nova-set-nav [data-set-sec="${k}"]`).click(); await sleep(500); };

/* ===== 0. The door opens without the modal; printers section is the landing section; the rest is locked ===== */
await openSettings();
ck('0.1 Settings door opens with no approval dialog', !(await vis('#novaSaleApproval')));
ck('0.2 lands on «الطابعات والأجهزة» when unapproved', /الطابعات/.test(await secOn()), await secOn());
ck('0.3 rail approval slot asks approval (one press)', /اعتماد/.test(await T('#nxSetAp')), await T('#nxSetAp'));
const hiddenCards = await page.evaluate(() => [...document.querySelectorAll('.nova-settings-grid .nova-setting-card')].filter(c => c.getClientRects().length && c.getAttribute('data-sec') !== 'devices').length);
ck('0.4 no other section content is visible before approval', hiddenCards === 0, 'visible non-device cards=' + hiddenCards);
await shot('0-devices-unapproved');

/* ===== 7. Printer journey (no approval) ===== */
await resetP(); keys = 0;
const first = await page.evaluate(() => { const c = document.querySelector('#novaDevicesCard .nova-devices-settings'); const k = [...c.querySelectorAll('label,button,select,input,h4,h3')].filter(e => e.getClientRects().length).map(e => e.id || e.tagName)[0]; return k; });
ck('7.1 first control in the devices card is the invoice printer (not fullscreen)', /novaInvoicePrinter|LABEL|H3/.test(first) && !(await page.evaluate(() => { const fs = document.getElementById('nxFullscreen'), sel = document.getElementById('novaInvoicePrinter'); return fs.getBoundingClientRect().top < sel.getBoundingClientRect().top; })), first);
await page.locator('#nxTestPrint').click(); await sleep(600);
const pr = await page.evaluate(() => ({ n: window.__printed, doc: window.__printDoc || '', prev: (document.getElementById('nxTestPrev') || {}).innerText || '', list: (document.getElementById('nxDvList') || {}).innerText || '' }));
ck('7.2 «طباعة تجريبية» prints a receipt labelled test (window.print called)', pr.n === 1 && /طباعة تجريبية/.test(pr.doc) && /مش فاتورة حقيقية/.test(pr.doc), JSON.stringify(pr.doc.slice(0, 80)));
ck('7.3 test receipt preview is shown in the card', /طباعة تجريبية/.test(pr.prev));
ck('7.4 device state rows show real state (sent ✓ for the printer, «غير مجرّب» for untested)', /اتبعتت للطباعة/.test(pr.list) && /غير مجرّب/.test(pr.list), pr.list.replace(/\s+/g, ' ').slice(0, 140));
ck('7.5 test print journey presses: 1 (after opening)', (await presses()) === 1, 'presses=' + (await presses()));
await shot('7-testprint');
/* scanner test */
await page.locator('#nxScanTest').click(); await page.keyboard.type('6221234567890', { delay: 5 });
ck('7.6 scanner test shows the code as it is read', /6221234567890/.test(await T('#nxScanOut')) && /بيتقرأ/.test(await T('#nxScanOut')), await T('#nxScanOut'));
await key('Enter'); await sleep(200);
ck('7.7 after Enter: code + «الماسح شغّال ✓» + state row updated', /6221234567890/.test(await T('#nxScanOut')) && /الماسح شغّال/.test(await T('#nxScanOut')) && /شغّال ✓/.test(await T('#nxDvList')), await T('#nxScanOut'));
/* device rows are not buttons */
const rows = await page.evaluate(() => [...document.querySelectorAll('#nxDvList li')].map(li => { const cs = getComputedStyle(li); return { cur: cs.cursor, bg: cs.backgroundColor, bd: cs.borderTopWidth, tag: li.tagName }; }));
ck('7.8 device rows do not look like buttons (default cursor, no fill)', rows.length >= 2 && rows.every(r => r.cur === 'default' && /rgba\(0, 0, 0, 0\)|transparent/.test(r.bg)), JSON.stringify(rows[0]));
/* printer change => undo toast */
const nopts = await page.evaluate(() => document.getElementById('novaInvoicePrinter').options.length);
if (nopts > 1) {
  await resetP();
  await page.selectOption('#novaInvoicePrinter', { index: 1 }); await sleep(400);
  ck('7.9 changing the printer shows a toast naming before → after with «تراجع»', /طابعة الفواتير/.test(await T('#nxSetToast')) && /←/.test(await T('#nxSetToast')) && (await vis('#nxSetToast .nx-st-u')), await T('#nxSetToast'));
  await page.locator('#nxSetToast .nx-st-u').click(); await sleep(400);
  ck('7.10 «تراجع» restores the previous printer', (await page.evaluate(() => document.getElementById('novaInvoicePrinter').value)) === '' && (await page.evaluate(() => window.novaDevicePrint.selectedPrinter())) === '');
} else ck('7.9 printer options (only browser printing present)', false, 'nopts=' + nopts);
/* fullscreen switch + auto-print locked */
const fsBox = await page.locator('#nxFullscreen').boundingBox();
ck('7.11 fullscreen switch press target ≥44px high', fsBox && fsBox.height >= 44 && fsBox.width >= 44, JSON.stringify(fsBox));
const fsBefore = await page.evaluate(() => document.getElementById('nxFullscreen').checked);
await page.locator('#nxFullscreen').click(); await sleep(400);
ck('7.12 fullscreen switch saves at once with a toast + «تراجع»', /شاشة كاملة/.test(await T('#nxSetToast')) && (await vis('#nxSetToast .nx-st-u')), await T('#nxSetToast'));
await key('Control+z'); await sleep(400);
ck('7.13 Ctrl+Z reverts the fullscreen switch', (await page.evaluate(() => document.getElementById('nxFullscreen').checked)) === fsBefore);
const ap = await page.evaluate(() => { const e = document.getElementById('nxAutoPrint'); e.closest('.nx-fs-row').click(); e.click(); return { dis: e.disabled, chk: e.checked, why: (document.getElementById('nxAutoWhy') || {}).innerText }; });
ck('7.14 auto-print is a locked, disabled switch with the written reason', ap.dis && !ap.chk && /مقفولة لحد تجربة طابعة الكاونتر/.test(ap.why), JSON.stringify(ap));
await shot('7-devices-full');

/* ===== 6 + approval: one-line compact bar, covers nothing ===== */
await page.locator('#nxSetAp [data-nx-ask]').click(); await sleep(800);
ck('6.0 approval dialog opens from the rail slot', await vis('#novaSaleApproval'));
await approve(); ck('6.1 approval closes; bar appears in the rail slot', /قفل/.test(await T('#nxSetAp')), await T('#nxSetAp'));

async function chipCheck(tag) {
  const r = await page.evaluate(() => {
    const chip = document.getElementById('nxScopeChip'); if (!chip) return { none: 1 };
    const cr = chip.getBoundingClientRect(), kids = [...chip.children].map(k => k.getBoundingClientRect());
    const cy = kids.map(k => Math.round((k.top + k.bottom) / 2));
    const over = [...document.querySelectorAll('#novaPageView button,#novaPageView a,#novaPageView input,#novaPageView select,#novaPageView h3,#novaPageView .nova-setting-card,.nova-tab,[data-bnav]')].filter(e => e.getClientRects().length && !chip.contains(e) && !e.contains(chip) && e.id !== 'nxSetAp').filter(e => { const b = e.getBoundingClientRect(); return b.width > 0 && b.height > 0 && !(b.right <= cr.left || b.left >= cr.right || b.bottom <= cr.top || b.top >= cr.bottom); }).map(e => (e.id || e.className || e.tagName).toString().slice(0, 30));
    return { h: Math.round(cr.height), w: Math.round(cr.width), right: Math.round(cr.right), cyMax: Math.max(...cy) - Math.min(...cy), over, txt: chip.innerText.replace(/\s+/g, ' ') };
  });
  ck(`6.2 bar is compact and whole (${tag}) [R232: name row + time/lock row, fixed height]`, !r.none && r.h <= 112, JSON.stringify({ h: r.h, w: r.w, cyMax: r.cyMax, txt: r.txt }));
  ck(`6.3 bar covers no content or button (${tag})`, !r.none && r.over.length === 0, JSON.stringify(r.over));
}
await chipCheck('general-after-approval');
await goSec('general'); await chipCheck('general'); await shot('6-chip-general');
for (const s of ['sale', 'devices', 'sync', 'accounts', 'backup', 'about']) { await goSec(s); await chipCheck(s); }

/* ===== 9. every press target ≥44px in every section ===== */
async function targets(tag) {
  const bad = await page.evaluate(() => [...document.querySelectorAll('#novaPageView button,#novaPageView a[href],#novaPageView select,#novaPageView input:not([type=hidden]),#novaPageView [role=switch],.nova-tab,[data-bnav],#nxSetToast button,#nxScopeChip button,#nxSetAp button')].filter(e => e.getClientRects().length && !e.disabled).map(e => { const b = e.getBoundingClientRect(); return { n: (e.id || e.className || e.tagName).toString().slice(0, 30) + ' ' + (e.textContent || '').trim().slice(0, 14), w: Math.round(b.width), h: Math.round(b.height) }; }).filter(x => x.h < 43.5 && x.h > 0));
  ck(`9.1 all press targets ≥44px high (${tag})`, bad.length === 0, JSON.stringify(bad.slice(0, 6)));
}
for (const s of ['devices', 'general', 'sale', 'sync', 'accounts', 'backup', 'about']) { await goSec(s); await targets(s); }
await page.locator('.nova-set-nav [data-set-sec="all"]').click(); await sleep(500); await targets('all'); await shot('9-all-sections');

/* ===== 10 misleading details ===== */
await goSec('general');
const ph = await page.evaluate(() => ({ p: document.getElementById('novaProfPhone').placeholder, t: document.getElementById('novaProfTaxId').placeholder }));
ck('10.1 phone/tax placeholders are clearly examples («مثال:»)', /^مثال/.test(ph.p) && /^مثال/.test(ph.t), JSON.stringify(ph));
await goSec('sync');
const sec = await page.evaluate(() => { const b = [...document.querySelectorAll('#novaPageView button[aria-disabled="true"]')].find(x => /إدارة الربط/.test(x.textContent)); const n = b && b.nextElementSibling; return { dis: !!b && b.disabled, why: n && n.classList.contains('nx-why') ? n.innerText : '' }; });
/* R230 (supersedes R229 10.2): the dead «إدارة الربط» button is removed until it works */
ck('10.2 «إدارة الربط» (nothing behind it) is no longer on the screen (R230)', !(await page.evaluate(() => [...document.querySelectorAll('#novaPageView button')].some(x => /إدارة الربط/.test(x.textContent) && x.getClientRects().length))), JSON.stringify(sec));
const pws = await page.evaluate(() => [...document.querySelectorAll('#novaPageView input')].filter(i => /pass|pw|كلمة/i.test(i.id + i.name + i.placeholder)).map(i => i.id + ':' + i.type));
ck('10.3 every password field is masked', pws.length > 0 && pws.every(x => /:password$/.test(x)), pws.join(','));

/* ===== 2 dead buttons: empty «إضافة باعتماد» ===== */
await goSec('general');
await page.locator('#novaApvAdd').click(); await sleep(300);
const hint = await page.evaluate(() => { const m = document.querySelector('#novaApproversCard .nx-apv-msg'); const r = m.getBoundingClientRect(); return { t: m.innerText, vis: r.height > 8 && r.width > 8, inv: document.getElementById('novaApvName').getAttribute('aria-invalid'), red: getComputedStyle(m).color }; });
ck('2.1 empty «إضافة» shows an immediate visible hint and marks the field', /اكتب اسم المعتمد/.test(hint.t) && hint.vis && hint.inv === 'true', JSON.stringify(hint));
await shot('2-apv-hint');

/* ===== 4 search ===== */
await goSec('sale'); await resetP(); keys = 0;
await page.locator('#novaSetSearch').click(); await page.keyboard.type('zzzxqq', { delay: 5 }); keys++; await sleep(300);
const sr = await page.evaluate(() => ({ empty: (document.getElementById('nxSetEmpty') || {}).innerText || '', q: (document.getElementById('nxSetQ') || {}).innerText || '', x: (() => { const b = document.getElementById('nxSetX'); return b && !b.hidden && b.getBoundingClientRect().height >= 43.5; })(), mark: (document.querySelector('.nova-set-nav [data-nx-res]') || {}).innerText || '', cur: document.querySelectorAll('.nova-set-nav [aria-current]').length, cards: [...document.querySelectorAll('.nova-settings-grid .nova-setting-card')].filter(c => c.getClientRects().length).length }));
ck('4.1 no results → «لا توجد نتائج لـ…» message (not a blank page)', /لا توجد نتائج لـ «zzzxqq»/.test(sr.q), JSON.stringify(sr.q));   /* R234: the message lives in the rail; the page content is not emptied while typing */
ck('4.2 clear action in the message + visible × (≥44px)', /×/.test(sr.q) && sr.x);
ck('4.3 the rail keeps exactly one section highlighted while searching (R234: no separate «نتائج البحث» row)', sr.cur === 1, ' cur=' + sr.cur);
ck('4.4 result count line', /لا توجد نتائج/.test(sr.q), sr.q);
await shot('4-search-empty');
await page.locator('#nxSetX').click(); await sleep(300);
ck('4.5 journey presses (search no results → back): mouse=' + (await presses()) + ' keyboard-groups=' + keys, (await presses()) <= 2 && /البيع والعروض/.test(await secOn()), 'section back=' + (await secOn()));
await page.locator('#novaSetSearch').click(); await page.keyboard.type('خصم', { delay: 5 }); await sleep(300);
const sh = await page.evaluate(() => ({ q: (document.getElementById('nxSetQ') || {}).innerText || '', marks: (window.CSS && CSS.highlights && CSS.highlights.has('nx-hl')) ? CSS.highlights.get('nx-hl').size : 0, res: (document.querySelector('[data-nx-res]') || {}).innerText }));
ck('4.6 matches: count + highlighted term', /نتيج|نتائج/.test(sh.q) && sh.marks > 0, JSON.stringify(sh));
await shot('4-search-hit');

/* ===== 1 language switch keeps place ===== */
// keep the search 'خصم' first: switch is done from the General card, so use a neutral scenario: section «البيع والعروض» + scroll
await page.locator('#nxSetX').click(); await sleep(200);
await goSec('sale');
const scBefore = await page.evaluate(() => { const v = document.getElementById('novaPageView'); v.scrollTop = 120; document.scrollingElement.scrollTop = 0; return Math.max(v.scrollTop, document.scrollingElement.scrollTop); });
await page.evaluate(() => { const b = document.querySelector('.nova-lang-btn[data-lang="en"]'); if (b) b.scrollIntoView({ block: 'nearest' }); });
const langEn = page.locator('.nova-lang-btn[data-lang="en"]');
if (!(await langEn.isVisible())) { await goSec('general'); }
const secBefore = await secOn(); await resetP();
await langEn.scrollIntoViewIfNeeded(); await langEn.click(); await sleep(2800);
const afterEn = await page.evaluate(() => ({ sec: (document.querySelector('.nova-set-nav [aria-current]') || {}).textContent || '', nav: [...document.querySelectorAll('.nova-tab,[data-bnav]')].map(e => e.textContent.trim()).filter(Boolean), rail: [...document.querySelectorAll('.nova-set-nav a')].map(e => e.textContent.trim()), sc: Math.max((document.getElementById('novaPageView') || {}).scrollTop || 0, document.scrollingElement.scrollTop), q: (document.getElementById('novaSetSearch') || {}).value }));
const ar = s => /[\u0600-\u06FF]/.test(s);
ck('1.1 after English: same section (translated), not a jump to General', (secBefore === 'البيع والعروض' && afterEn.sec === 'Sales & offers') || (secBefore === 'الصيدلية والعام' && afterEn.sec === 'Pharmacy & general'), secBefore + ' → ' + afterEn.sec);
ck('1.2 whole nav + rail in ONE language (no Arabic left)', !afterEn.nav.some(ar) && !afterEn.rail.some(ar), JSON.stringify(afterEn.nav.filter(ar).concat(afterEn.rail.filter(ar))));
ck('1.3 toast says language change with «تراجع»', /Language/.test(await T('#nxSetToast')) && (await vis('#nxSetToast .nx-st-u')), await T('#nxSetToast'));
await shot('1-english');
await page.locator('.nova-lang-btn[data-lang="ar"]').scrollIntoViewIfNeeded(); await page.locator('.nova-lang-btn[data-lang="ar"]').click(); await sleep(2800);
ck('1.4 back to Arabic in one press: same section', (await secOn()) === secBefore, (await secOn()));
ck('1.5 language + return journey presses = ' + (await presses()) + ' (2)', (await presses()) === 2);
/* English first, then the toast «Undo» returns to Arabic at the same place */
await page.locator('.nova-lang-btn[data-lang="en"]').scrollIntoViewIfNeeded(); await page.locator('.nova-lang-btn[data-lang="en"]').click(); await sleep(2800);
await page.locator('#nxSetToast .nx-st-u').click(); await sleep(2800);
ck('1.6 «Undo» on the language toast returns to Arabic, same section', !ar('') && (await secOn()) === secBefore && (await page.evaluate(() => document.documentElement.lang !== 'en' && localStorage.getItem('nova-rx-language') === 'ar')), await secOn());
/* search kept across a language switch */
await goSec('general'); await page.locator('#novaSetSearch').fill('عربي'); await sleep(300);
await page.locator('.nova-lang-btn[data-lang="en"]').click(); await sleep(2800);
/* R230 (supersedes R229 1.7): Nova decided the search text is cleared on a language switch, the section stays */
ck('1.7 search text cleared after the language switch (R230)', (await page.evaluate(() => document.getElementById('novaSetSearch').value)) === '');
await page.locator('#novaSetSearch').fill(''); await sleep(300);
await page.locator('.nova-lang-btn[data-lang="ar"]').click(); await sleep(2800);
await page.locator('#novaSetSearch').fill(''); await sleep(200);

/* ===== 3 + 5 save model, undo, Ctrl+Z ===== */
await goSec('sale'); await resetP(); keys = 0;
const disc0 = await page.evaluate(() => document.getElementById('nssDisc').value);
await page.locator('#nssDisc').click(); await page.keyboard.press('Control+a'); await page.keyboard.type('11'); keys++;
ck('5.1 edited card shows the «غير محفوظ» badge', /غير محفوظ/.test(await T('#novaSaleSettingsCard h3')), await T('#novaSaleSettingsCard h3'));
await key('Enter'); await sleep(500);
const sv = await page.evaluate(() => ({ disc: localStorage.getItem('nova-rx-discount-limit') || localStorage.getItem('nova-sale-discount-limit'), sd: window.novaSaleSettings.discountLimit(), badge: !!document.querySelector('#novaSaleSettingsCard .nx-dirty') }));
ck('5.2 Enter in «أقصى خصم» saves (value applied, badge gone)', sv.sd === 11 && !sv.badge, JSON.stringify(sv));
const tt = await T('#nxSetToast');
ck('3.1 save toast names the field with before ← after values and has «تراجع»', /أقصى خصم/.test(tt) && new RegExp(disc0 + '.*←.*11').test(tt) && (await vis('#nxSetToast .nx-st-u')), tt);
ck('3.2 max-discount journey presses = mouse ' + (await presses()) + ' + Enter ' + keys, true);
await page.locator('#nxSetToast .nx-st-x').click(); await sleep(200);
await page.locator('#nssDisc').focus(); await key('Control+z'); await sleep(500);
const undo1 = await page.evaluate(() => ({ v: document.getElementById('nssDisc').value, sd: window.novaSaleSettings.discountLimit() }));
ck('3.3 Ctrl+Z after the toast is gone undoes the LAST save', undo1.sd === +disc0 && undo1.v === disc0, JSON.stringify(undo1));
/* near-expiry corruption case (10 → 11, Ctrl+Z must never leave "1") */
await page.locator('#novaNearExpiryDays').click(); const ne0 = await page.evaluate(() => document.getElementById('novaNearExpiryDays').value);
await page.keyboard.press('Control+a'); await page.keyboard.type('11'); await key('Enter'); await sleep(400);
const ne1 = await page.evaluate(() => ({ v: document.getElementById('novaNearExpiryDays').value, s: window.novaStock.nearExpiryDays ? window.novaStock.nearExpiryDays() : null }));
await page.locator('#novaNearExpiryDays').focus(); await key('Control+z'); await sleep(400);
const ne2 = await page.evaluate(() => ({ v: document.getElementById('novaNearExpiryDays').value, s: window.novaStock.nearExpiryDays ? window.novaStock.nearExpiryDays() : null }));
ck('3.4 near-expiry 11 saved, Ctrl+Z returns the saved value — never half-erased text', ne1.v === '11' && ne2.v === ne0 && ne2.v !== '1', JSON.stringify({ ne0, ne1, ne2 }));
/* profile card: Enter saves, toast before ← after, Ctrl+Z */
await goSec('general');
const nm0 = await page.evaluate(() => document.getElementById('novaProfName').value);
await page.locator('#novaProfName').click(); await page.keyboard.press('Control+a'); await page.keyboard.type('صيدلية اختبار'); await key('Enter'); await sleep(500);
ck('5.3 profile: Enter saves + toast with before ← after', /اسم الصيدلية/.test(await T('#nxSetToast')) && /←/.test(await T('#nxSetToast')) && (await page.evaluate(() => window.novaPharmacyProfile.get().name)) === 'صيدلية اختبار', await T('#nxSetToast'));
await page.locator('#nxSetToast .nx-st-u').click(); await sleep(500);
ck('3.5 «تراجع» restores the pharmacy name', (await page.evaluate(() => window.novaPharmacyProfile.get().name)) === nm0 && (await page.evaluate(() => document.getElementById('novaProfName').value)) === nm0);
/* leave guard */
await goSec('sale');
await page.locator('#nssDisc').click(); await page.keyboard.press('Control+a'); await page.keyboard.type('13'); await sleep(200);
/* R244 (owner decision, Nova 8.5): switching SECTION with unsaved edits no longer opens a blocking dialog (text survives, nav link says «غير محفوظ»); the dialog stays only where the page is rebuilt (leaving Settings / language), so 5.4–5.7 now leave through another page tab */
const leaveTab = async () => { await page.evaluate(() => { const a = [...document.querySelectorAll('.nova-tab[data-page]')].find(x => !['settings', 'shift'].includes(x.getAttribute('data-page'))); if (a) a.click(); }); await sleep(400); };
const backToSettings = async () => { await page.evaluate(() => window.novaSwitchPage('settings')); await sleep(2200); };
await leaveTab();
ck('5.4 leaving Settings with unsaved edits asks (save / discard / back)', (await vis('#nxSetLeave')) && (await page.locator('#nxSetLeave button').count()) === 3, await T('#nxSetLeave'));
await shot('5-leave-dialog');
await page.locator('#nxSetLeave [data-lv="back"]').click(); await sleep(300);
ck('5.5 «ارجع للتعديل» keeps you in place with the edit', !(await vis('#nxSetLeave')) && /البيع/.test(await secOn()) && (await page.evaluate(() => document.getElementById('nssDisc').value)) === '13');
await leaveTab();
await page.locator('#nxSetLeave [data-lv="drop"]').click(); await sleep(700);
ck('5.6 «تجاهل» discards the edit and goes on', (await page.evaluate(() => window.novaSaleSettings.discountLimit())) === +disc0);
await backToSettings();
await goSec('sale'); await page.locator('#nssDisc').click(); await page.keyboard.press('Control+a'); await page.keyboard.type('14');
await leaveTab();
await page.locator('#nxSetLeave [data-lv="save"]').click(); await sleep(900);
ck('5.7 «حفظ وكمّل» saves then goes on', (await page.evaluate(() => window.novaSaleSettings.discountLimit())) === 14, String(await page.evaluate(() => window.novaSaleSettings.discountLimit())));
await backToSettings();
await goSec('sale'); await page.locator('#nssDisc').focus(); await key('Control+z'); await sleep(400); // restore 10

/* ===== 8 approval expiry / reload keeps place ===== */
await goSec('sale'); await page.locator('#novaSetSearch').fill('خصم'); await sleep(300);
await page.evaluate(() => window.__nxK.lock()); await sleep(1600);
const ex = await page.evaluate(() => ({ dlg: !!document.getElementById('novaSaleApproval'), sec: (document.querySelector('[data-nx-res]') || document.querySelector('.nova-set-nav [aria-current]') || {}).textContent, q: document.getElementById('novaSetSearch').value, page: document.body.dataset.activePage, lock: !!document.querySelector('#nxSetAp .nx-ap-lk') }));
ck('8.1 approval ends in place: still on Settings, search kept, lock panel offers re-approval', ex.page === 'settings' && ex.q === 'خصم' && ex.lock, JSON.stringify(ex));
await page.locator('#nxSetLock [data-nx-ask], #nxSetAp [data-nx-ask]').first().click(); await sleep(500); await approve('هاني فتحي');
const ex2 = await page.evaluate(() => ({ q: document.getElementById('novaSetSearch').value, shown: [...document.querySelectorAll('.nova-settings-grid .nova-setting-card')].filter(c => c.getClientRects().length).length, marks: (window.CSS && CSS.highlights && CSS.highlights.has('nx-hl')) ? CSS.highlights.get('nx-hl').size : 0 }));
ck('8.2 after re-approval the same search results are back (no jump to Sale/General)', ex2.q === 'خصم' && ex2.shown > 0 && ex2.marks > 0, JSON.stringify(ex2));
await page.locator('#nxSetX').click(); await sleep(200); await goSec('sale');
await page.reload(); await sleep(3500);
const rp = await page.evaluate(() => document.body.dataset.activePage);
if (rp !== 'settings') await openSettings(); await sleep(1500);
const rl = await page.evaluate(() => ({ sec: (document.querySelector('.nova-set-nav [aria-current]') || {}).textContent, lock: !!document.getElementById('nxSetLock') || !!document.querySelector('#nxSetAp .nx-ap-lk'), dlg: !!document.getElementById('novaSaleApproval') }));
ck('8.3 after a reload Settings returns to the same section (locked until re-approved)', /البيع والعروض/.test(rl.sec) && rl.lock, JSON.stringify(rl));
await page.locator('#nxSetLock [data-nx-ask], #nxSetAp [data-nx-ask]').first().click(); await sleep(400); await approve('هاني فتحي');
ck('8.4 re-approval shows the same section content', await vis('#novaSaleSettingsCard'));
await shot('8-after-reload');

ck('Z.0 no page errors', errs.length === 0, errs.slice(0, 3).join(' | '));
console.log(`\nSUMMARY [${W}x${H}] pass=${pass} fail=${fail}`);
await browser.close();
process.exit(fail ? 1 : 0);
