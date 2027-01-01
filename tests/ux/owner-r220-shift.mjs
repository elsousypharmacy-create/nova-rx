// R220 acceptance (shift screen, pharmacy owner member 2 of 4): only this round, real mouse, at 1366x768, 1920x959 and a phone (FB_W=390 FB_H=844).
// Run: NOVA_URL=http://127.0.0.1:8767/ FB_W=1920 FB_H=959 node tests/ux/owner-r220-shift.mjs
// The server must map /purchases -> purchases.html like the Worker does (tools/delivery-dev-server.mjs does; python's http.server does not).
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const req = createRequire(import.meta.url); let pw; try { pw = req('@playwright/test'); } catch { pw = req('playwright'); }
const BASE = (process.env.NOVA_URL || 'http://127.0.0.1:8767/').replace(/\/?$/, '/');
const snap = JSON.parse(readFileSync(new URL('../../data/emergency-stock.json', import.meta.url), 'utf8'));
const W = +(process.env.FB_W || 1920), H = +(process.env.FB_H || 959), SHOTS = process.env.SHOTS || '';
const browser = await pw.chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox'] });
const ctx = await browser.newContext({ viewport: { width: W, height: H }, isMobile: W < 801, hasTouch: W < 801, locale: 'ar-EG', serviceWorkers: 'block' });
await ctx.route('**/*', r => { const u = r.request().url(); return u.startsWith(BASE.slice(0, -1)) || u.startsWith('data:') || u.startsWith('blob:') ? r.continue() : r.abort(); });
const page = await ctx.newPage(); const errors = []; page.on('pageerror', e => errors.push(String(e.message || e)));
await ctx.route('**/emergency/stock.json', r => r.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(snap) }));
await page.addInitScript(() => { try { if (!sessionStorage.getItem('s')) { localStorage.clear(); sessionStorage.setItem('s', '1'); } localStorage.setItem('nova-rx-language', 'ar'); localStorage.setItem('nova-ux1212', 'on'); localStorage.setItem('nova-fullscreen', 'off'); } catch {} window.print = () => {}; window.NOVA_STOCK_PROBE = true; });
const sleep = ms => page.waitForTimeout(ms);
const ev = (body, arg) => page.evaluate(new Function('arg', body), arg);
let fails = 0, passes = 0;
const K = (item, name, ok, d = '') => { if (ok) passes++; else fails++; console.log((ok ? 'PASS ' : 'FAIL ') + `[item ${item}] ` + name + (ok || !d ? '' : '  ' + String(typeof d === 'string' ? d : JSON.stringify(d)).slice(0, 800))); };
const M = (k, v) => console.log('  MEASURED ' + k + ': ' + (typeof v === 'string' ? v : JSON.stringify(v)));
const shot = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/r220-${n}-${W}.png` }); };
const txtOf = sel => ev(`const e=document.querySelector(arg); return e? e.innerText.replace(/\\s+/g,' ').trim() : null;`, sel);
const approvalUp = () => page.locator('#novaSaleApproval').isVisible().catch(() => false);
const approve = async (who, why) => { await page.locator('#novaSaUser').waitFor({ timeout: 5000 }); await page.locator('#novaSaUser').fill(who); if (why != null && await page.locator('#novaSaWhy').count()) await page.locator('#novaSaWhy').fill(why); await page.locator('#novaSaleApproval [data-sa-ok]').click(); await sleep(1000); };
const lsj = k => ev(`try { return JSON.parse(localStorage.getItem(arg)); } catch (e) { return null; }`, k);
const gotoTab = async p => { await page.locator(`.nova-tab[data-page="${p}"], [data-page="${p}"]`).first().click(); await sleep(1100); };
/* what the eye sees of an element: it is laid out, not hidden, and the element on top at its centre is itself (nothing covers it) */
const seen = sel => ev(`const e=document.querySelector(arg); if(!e||!e.getClientRects().length) return {ok:false,why:'absent'}; const cs=getComputedStyle(e); const r=e.getBoundingClientRect(); if(cs.visibility==='hidden'||cs.display==='none'||r.width<2||r.height<2) return {ok:false,why:'hidden'}; const x=r.left+r.width/2,y=r.top+r.height/2; const t=document.elementFromPoint(x,y); return {ok: !!t&&(t===e||e.contains(t)), why: t&&(t.id||t.className)||'none', r:[Math.round(r.left),Math.round(r.top),Math.round(r.right),Math.round(r.bottom)]};`, sel);
const frameInfo = () => ev(`const f=document.getElementById('novaPurFrame'); const cs=f&&getComputedStyle(f); const r=f&&f.getBoundingClientRect(); let txt=''; try{ txt=f&&f.contentDocument? f.contentDocument.body.innerText.replace(/\\s+/g,' ').slice(0,200):'' }catch(e){} const lk=document.documentElement.classList.contains('nx-locked'); return {has:!!f, shown: !!f&&cs.visibility!=='hidden'&&cs.display!=='none'&&r.width>10&&!lk, locked:lk, open: !!(window.novaPurShell&&window.novaPurShell.isOpen()), txt};`);
const topBody = () => ev(`return document.body.innerText.replace(/\\s+/g,' ')`);
const PHONE = W < 801;
const DATA = /النواقص|أرخص مورد|جهّز طلبية|خلصانين|تحت الحد|سعر الشراء/;
const tapNav = async p => { if (PHONE) { await page.locator(`[data-bnav="${p}"]`).first().click(); await sleep(1200); } else await gotoTab(p); };
const openShiftFirst = async () => {
  await tapNav('shift');
  await page.locator('#nxShOpenNewS, #novaShiftOpenBtn').first().click(); await sleep(700);
  await page.locator('#nsoWho').fill('منى علي'); await page.locator('#nxShdAmt').fill('100'); await page.locator('#nxShOpenDlg .go').click(); await sleep(1500);
  if (await approvalUp()) { await approve('هاني فتحي', 'تسليم الدرج'); await sleep(1500); }
};
/* what a person (and an accessibility tree) meets: laid out, not hidden */
const COUNT = `
const acc = e => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(e).display !== 'none' && !e.hidden && e.getAttribute('aria-hidden') !== 'true' && !e.closest('[hidden],[aria-hidden=true]');
const name = e => (e.textContent || '').replace(/\\s+/g, ' ').trim() || e.getAttribute('aria-label') || '';
const btns = [...document.querySelectorAll('button,[role=button],a.btn')];
const prn = btns.filter(e => /طباعة تقرير الوردية|Print the shift report/.test(e.textContent) || /^(novaShiftPrintAfter|nxShPrintRep)$/.test(e.id) || e.hasAttribute('data-nx-print'));
const opn = btns.filter(e => /افتح وردية جديدة|Open (a )?new shift/i.test(e.textContent));
const sm = document.getElementById('novaShiftSummary');
return { printAcc: prn.filter(acc).length, printDom: document.querySelectorAll('[data-nx-print],#novaShiftPrintAfter,#nxShPrintRep').length, printIds: prn.map(e => e.id + (acc(e) ? '+' : '-')).join(','), unnamed: sm ? [...sm.querySelectorAll('button,[role=button]')].filter(e => acc(e) && !name(e)).length : 0, sumBtns: sm ? [...sm.querySelectorAll('button')].filter(acc).length : 0, openAcc: opn.filter(acc).length, openDom: document.querySelectorAll('#nxShOpenNewS,#nxShBigOpen,#novaShiftOpenNew').length, openIds: opn.map(e => e.id + (acc(e) ? '+' : '-')).join(','), openInCard: opn.filter(acc).every(e => sm && sm.contains(e)), prnDisabled: prn.filter(acc).every(e => e.disabled) };`;
const cnt = () => ev(COUNT);
const blindClose = async (count, note) => { if (note) await page.locator('#novaShiftNote').fill(note); await page.locator('#novaShiftCount').fill(String(count)); await sleep(300); await page.locator('#novaShiftDo').click(); await sleep(700); await page.locator('#nxShConfirm [data-ok]').click(); await sleep(1800); };
const away = async () => { await tapNav('sale'); await tapNav('shift'); await sleep(1300); };
const toReports = async () => { if (PHONE) { const b = page.locator('[data-bnav="reports"]'); if (await b.count()) await b.first().click(); else await ev(`window.novaSwitchPage('reports'); return 1`); } else await gotoTab('reports'); await sleep(1000); if (await approvalUp()) await approve('هاني فتحي', null); await sleep(1000); };
const openExpenses = async () => { await ev(`window.novaTools.open('novaExpensesSection'); return 1`); await sleep(1500); };
const cashOuts = () => ev(`return (window.novaCashOut&&window.novaCashOut.list?window.novaCashOut.list():[]).length`);
const expCount = () => ev(`return window.novaExpenses.list().length`);
const OPENC = `const acc = e => e.getClientRects().length > 0 && getComputedStyle(e).visibility !== 'hidden' && getComputedStyle(e).display !== 'none' && !e.hidden && e.getAttribute('aria-hidden') !== 'true' && !e.closest('[hidden],[aria-hidden=true]'); const all = [...document.querySelectorAll('#nxShOpenNewS,#nxShBigOpen,#novaShiftOpenNew,#novaShiftOpenBtn')]; const txt = [...document.querySelectorAll('button,[role=button],a.btn')].filter(e => /افتح وردية جديدة|افتح الوردية/.test(e.textContent) && acc(e)); return { dom: all.length, ids: all.map(e => e.id).join(','), visible: txt.length };`;
const logText = async () => { await toReports(); await ev('const b=[...document.querySelectorAll("#novaPageView button")].find(x=>/الفواتير والمرتجعات/.test(x.innerText)); if(b) b.click(); return 1'); await sleep(1200); if (await approvalUp()) await approve('هاني فتحي', null); await sleep(800); await ev(`const b=document.getElementById('nxActLogBtn') || [...document.querySelectorAll('#novaPageView button')].find(x=>x.getClientRects().length&&/^سجل النشاط/.test(x.textContent.trim())); if(b) b.click(); return !!b`); await sleep(900); const t = await ev(`const e=document.getElementById('nxActLog'); return e? e.innerText.replace(/\\s+/g,' ') : null`); await page.keyboard.press('Escape'); await sleep(400); await ev(`const e=document.getElementById('nxActLog'); if(e){const x=e.querySelector('[data-al-x]'); if(x) x.click();} return 1`); return t; };
/* ---- R220 helpers ---- */
const MASK = (t, names = []) => { let x = String(t || ''); names.forEach(n => { x = x.split(n).join('NAME'); }); return x.replace(/[\d٠-٩][\d٠-٩.,٬٫:]*/g, '#').replace(/\s+/g, ' ').trim(); };
const CLIP2 = `const vw=innerWidth; const bad=[]; const out={vw, docSW:document.scrollingElement.scrollWidth};
const vis=e=>{const cs=getComputedStyle(e); if(cs.display==='none'||cs.visibility==='hidden'||cs.opacity==='0') return false; const r=e.getBoundingClientRect(); return r.width>=2&&r.height>=2;};
const lab=e=>(e.id?'#'+e.id:'')+'.'+String(e.className&&e.className.baseVal!==undefined?e.className.baseVal:e.className).slice(0,32)+' '+e.tagName;
for(const e of document.querySelectorAll('body *')){ if(!vis(e)||(e.closest('svg')&&e.tagName!=='svg')) continue; if(e.closest('[hidden],[aria-hidden=true]')) continue; const r=e.getBoundingClientRect();
  if(r.right>vw+1||r.left<-1){ bad.push('OFFSCREEN '+lab(e)+' L'+Math.round(r.left)+' R'+Math.round(r.right)+' '+(e.innerText||'').replace(/\\s+/g,' ').slice(0,30)); continue; }
  let p=e.parentElement; while(p&&p!==document.body){ const cs=getComputedStyle(p); if(/hidden|clip/.test(cs.overflowX)){ const q=p.getBoundingClientRect(); if(r.left<q.left-2||r.right>q.right+2){ bad.push('CLIPPED-BY '+lab(p)+' child '+lab(e)+' L'+Math.round(r.left)+' R'+Math.round(r.right)+' box '+Math.round(q.left)+'-'+Math.round(q.right)+' '+(e.innerText||'').replace(/\\s+/g,' ').slice(0,24)); } break; } p=p.parentElement; } }
const tw=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT); let n; while(n=tw.nextNode()){ if(!n.textContent.trim()) continue; const e=n.parentElement; if(!e||e.closest('script,style,svg,[hidden],[aria-hidden=true],.nx-g,.nx-src')) continue; /* .nx-g = an icon drawn by a mask: its glyph text is pushed away on purpose */ const cs=getComputedStyle(e); if(cs.display==='none'||cs.visibility==='hidden') continue; const rg=document.createRange(); rg.selectNodeContents(n); const tr=rg.getBoundingClientRect(); if(tr.width<1) continue; if(tr.left<-1||tr.right>vw+1) bad.push('TEXT-OFFSCREEN '+lab(e)+' L'+Math.round(tr.left)+' R'+Math.round(tr.right)+' '+n.textContent.trim().slice(0,24)); else { const er=e.getBoundingClientRect(); if(er.width>2&&(tr.left<er.left-3||tr.right>er.right+3)&&/hidden|clip/.test(cs.overflowX)) bad.push('TEXT-CLIPPED '+lab(e)+' text '+Math.round(tr.left)+'-'+Math.round(tr.right)+' box '+Math.round(er.left)+'-'+Math.round(er.right)+' '+n.textContent.trim().slice(0,24)); } }
for(const e of document.querySelectorAll('body *')){ if(!vis(e)||e.closest('.nx-g,.nx-src,svg,.nova-demo-wm')) continue; /* .nova-demo-wm: the demo banner whose faded «DEMO» watermark is a decorative pseudo-element wider than its box (its text wraps and is fully shown) */ const cs=getComputedStyle(e); if(/hidden|clip/.test(cs.overflowX)&&e.clientWidth>8&&e.scrollWidth>e.clientWidth+1&&(e.innerText||'').trim()&&e.tagName!=='BODY'&&e.tagName!=='HTML'&&!/^(INPUT|TEXTAREA|SELECT)$/.test(e.tagName)) bad.push('TRUNCATED '+lab(e)+' sw'+e.scrollWidth+' cw'+e.clientWidth+' '+(e.innerText||'').replace(/\\s+/g,' ').slice(0,30)); }
for(const e of document.querySelectorAll('body *')){ if(!vis(e)) continue; const cs=getComputedStyle(e); if(/auto|scroll/.test(cs.overflowX)&&e.scrollWidth>e.clientWidth+2&&e.clientWidth>0) bad.push('HSCROLL '+lab(e)+' sw'+e.scrollWidth+' cw'+e.clientWidth); }
out.n=bad.length; out.bad=bad.slice(0,20); return out;`;
/* phone: no element/text left of 0 or right of the width, none cut by its own box, no sideways scroll anywhere. desktop: the page itself never scrolls sideways */
const clipCheck = async (item, name) => { const r = await ev(CLIP2); const ok = PHONE ? (r.docSW <= r.vw + 1 && r.n === 0) : (r.docSW <= r.vw + 1); K(item, `${name} — vw ${r.vw}, page scroll-width ${r.docSW}${PHONE ? ', clipped elements ' + r.n : ''}`, ok, r); return r; };
const blindNow = () => ev(`return document.documentElement.classList.contains('nx-blind')`);
const lockApproval = async () => { await ev(`window.__nxK && window.__nxK.lock && window.__nxK.lock(); return 1`); await sleep(1500); if (await approvalUp()) { await page.locator('#novaSaleApproval [data-sa-cancel]').click().catch(() => {}); await sleep(800); } };
const actLen = async () => ((await lsj('nova-rx-activity-v1')) || []).length;
const shotAll = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/r219-${n}-${W}.png` }); };
const closeAny = async () => { for (let i = 0; i < 5 && await page.locator('#nxShFin').count(); i++) { await page.locator('#nxShFinWhy').fill('عجز طفيف راجعناه'); await page.locator('#nxShFin [data-ok]').click(); await sleep(1200); if (await approvalUp()) await approve('هاني فتحي', null); await sleep(600); } };
const shiftTexts = () => ev(`const g=s=>{const e=document.querySelector(s); return e? e.innerText.replace(/\\s+/g,' ').trim() : '';}; return { toast:g('#nxShToasts'), card:g('#novaShiftSummary'), hint:g('#nxShHint'), printW:g('#nxShPrW'), page:g('#novaPageView') };`);

/* R220: before the approval the cashier meets none of these words anywhere */
const BAN = /الفرق|فرق|المتوقع|عجز|زيادة|زياده|Difference|Expected/;
const NEUTRAL = /التقفيل مستني اعتماد صاحب \/ مدير/;
const DETAILS = /التفاصيل مستنية اعتماد صاحب \/ مدير/;
const names = ['منى علي', 'سلمى خالد', 'هاني فتحي'];
const logLines = async since => ((await lsj('nova-rx-activity-v1')) || []).slice(0, Math.max(0, ((await lsj('nova-rx-activity-v1')) || []).length - since));
const newLog = async n0 => { const L = (await lsj('nova-rx-activity-v1')) || []; return L.slice(0, Math.max(0, L.length - n0)); }; /* the log is newest-first */
const expLines = L => L.filter(x => /^exp/.test(x.kind));
const openNew = async (who, amt) => {
  await page.locator('#nxShOpenNewS, #novaShiftOpenBtn').first().click(); await sleep(800);
  await page.locator('#nsoWho').fill(who); const pre = await page.locator('#nxShdAmt').inputValue().catch(() => ''); if (amt != null) await page.locator('#nxShdAmt').fill(String(amt)); await page.locator('#nxShOpenDlg .go').click(); await sleep(1800);
  if (await approvalUp()) { await approve('هاني فتحي', 'تسليم الدرج'); await sleep(1500); }
  return pre;
};
const closeBlind = async count => {
  await page.locator('#novaShiftCount').fill(String(count)); await sleep(300); await page.locator('#novaShiftDo').click(); await sleep(700);
  if (!(await page.locator('#nxShConfirm [data-ok]').count())) { await shot('closeblind-debug'); console.log('DEBUG no confirm; blind=' + await blindNow() + ' approval=' + await approvalUp() + ' page=' + (await pageText()).slice(0, 500)); } const dlg = await txtOf('#nxShConfirm'); await page.locator('#nxShConfirm [data-ok]').click({ timeout: 8000 }); await sleep(1500); return dlg;
};
const pageText = () => ev(`return document.body.innerText.replace(/\\s+/g,' ')`);

await page.goto(BASE + 'index.html#sale');
await page.waitForFunction(() => window.novaCatalog && window.novaCatalog.source === 'STOCK LIVE' && window.novaSales, null, { timeout: 30000 });
await sleep(1500);

/* ============ shift 1 opens; no closing is waiting yet → no notice (item 4, negative case) ============ */
await tapNav('shift'); await sleep(1000);
await openNew('منى علي', 100);
await lockApproval(); await tapNav('sale'); await tapNav('shift'); await sleep(1300);
K(0, 'shift 1 (منى علي) is open and the cashier is blind', (await lsj('nova-rx-shift-v1'))?.cashier === 'منى علي' && await blindNow());
K(4, 'no earlier closing waits for an approval → the notice is NOT there', (await page.locator('[data-prevpend]').count()) === 0, await txtOf('#nxShiftUnlock'));
if (PHONE) await clipCheck(3, 'shift screen, open shift, blind (no notice): nothing clipped');

/* ============ shift 1 closes WITH a difference (counted − 7); capture everything the cashier meets, before any approval ============ */
const expA = await ev(`return window.__novaRepData && window.__novaRepData.expected`);
const countA = (expA != null ? Math.round(expA) : 100) - 7;
const dlgD = await closeBlind(countA);
const D = await shiftTexts(); D.dlg = dlgD; D.full = await pageText();
await shot('1-diff-before');
/* the approval window the cashier opens for the details */
await page.locator('#nxShSumAp').click(); await sleep(900);
const apTxtD = await txtOf('#novaSaleApproval') || '';
await page.locator('#novaSaleApproval [data-sa-cancel]').click().catch(() => {}); await sleep(500);
M('WITH difference, before approval', { dlg: dlgD, toast: D.toast, card: D.card, hint: D.hint, printW: D.printW, approvalWindow: apTxtD.slice(0, 200) });

/* ============ shift 2 would close WITHOUT a difference — first finish shift 1: approve and give the reason (after approval only) ============ */
await page.locator('#nxShSumAp').click(); await sleep(700); await approve('هاني فتحي', null); await sleep(1800);
const aft = await ev(`return { fin: !!document.getElementById('nxShFin'), card: (document.getElementById('novaShiftSummary')||{innerText:''}).innerText.replace(/\\s+/g,' ') }`);
M('after approval', aft.card.slice(0, 400));
K(1, 'AFTER the approval: the expected cash (المتوقع) appears with its number', /المتوقع/.test(aft.card) && /\d/.test(aft.card), aft.card.slice(0, 400));
K(1, 'AFTER the approval: the difference appears with its sign and number (−7.00 / short)', /الفرق/.test(aft.card) && /(−|-)\s*7\.00/.test(aft.card), aft.card.slice(0, 400));
K(1, 'AFTER the approval: a reason for the difference is requested', aft.fin, aft.fin);
await shot('1-reason-asked');
if (aft.fin) {
  await page.locator('#nxShFin [data-ok]').click(); await sleep(700);
  K(1, 'an EMPTY reason is refused (the request stays)', (await page.locator('#nxShFin').count()) === 1);
  await page.locator('#nxShFinWhy').fill('عجز طفيف راجعناه'); await page.locator('#nxShFin [data-ok]').click(); await sleep(1300); if (await approvalUp()) await approve('هاني فتحي', null); await sleep(800);
}
const Lr = ((await lsj('nova-rx-shift-closings-v1')) || []).slice(-1)[0] || {};
K(1, 'the reason is recorded on the closing', Lr.reason === 'عجز طفيف راجعناه', { reason: Lr.reason });
await lockApproval();
await sleep(2200);
K(4, 'the first closing counts as approved once its details were unlocked (it is no longer «waiting»)', ((await lsj('nova-rx-shift-apd-v1')) || []).length >= 1, await lsj('nova-rx-shift-apd-v1'));

/* ============ shift 2 opens: nothing waits (the first closing was approved) ============ */
const preAmt = await openNew('سلمى خالد', null);
await lockApproval(); await tapNav('sale'); await tapNav('shift'); await sleep(1300);
M('opening amount pre-filled in the open dialog (the counted of the closing before)', preAmt);
K(4, 'a new shift opens after an APPROVED closing → no notice', (await page.locator('[data-prevpend]').count()) === 0, await txtOf('#nxShiftUnlock'));

/* ============ shift 2 closes WITHOUT a difference ============ */
const expB = await ev(`return window.__novaRepData && window.__novaRepData.expected`);
const countB = expB != null ? Math.round(expB * 100) / 100 : 100;
const dlgE = await closeBlind(countB);
const E = await shiftTexts(); E.dlg = dlgE; E.full = await pageText();
await shot('1-nodiff-before');
await page.locator('#nxShSumAp').click(); await sleep(900);
const apTxtE = await txtOf('#novaSaleApproval') || '';
await page.locator('#novaSaleApproval [data-sa-cancel]').click().catch(() => {}); await sleep(500);
M('WITHOUT difference, before approval', { dlg: dlgE, toast: E.toast, card: E.card, hint: E.hint, printW: E.printW });

/* item 1 — acceptance: identical text, word «الفرق» nowhere */
K(1, 'WITH a difference, before approval: no «الفرق / المتوقع / عجز / زيادة» in the confirm dialog, toast, card, hint, print reason, approval window or the whole page', !BAN.test([D.dlg, D.toast, D.card, D.hint, D.printW, apTxtD, D.full].join(' ')), { dlg: BAN.exec(D.dlg), toast: BAN.exec(D.toast), card: BAN.exec(D.card), hint: BAN.exec(D.hint), pw: BAN.exec(D.printW), ap: BAN.exec(apTxtD), full: (BAN.exec(D.full) || {}).index != null ? D.full.slice(Math.max(0, BAN.exec(D.full).index - 60), BAN.exec(D.full).index + 60) : null });
K(1, 'WITHOUT a difference, before approval: the same — none of those words anywhere', !BAN.test([E.dlg, E.toast, E.card, E.hint, E.printW, apTxtE, E.full].join(' ')), { full: (BAN.exec(E.full) || {}).index != null ? E.full.slice(Math.max(0, BAN.exec(E.full).index - 60), BAN.exec(E.full).index + 60) : null });
K(1, 'the card says the neutral lines «التفاصيل مستنية اعتماد صاحب / مدير» and «التقفيل مستني اعتماد صاحب / مدير»; the button is just «اعتماد صاحب / مدير»', DETAILS.test(D.card) && NEUTRAL.test(D.card) && (await ev(`return document.getElementById('nxShSumAp').innerText.trim()`)) === 'اعتماد صاحب / مدير');
K(1, 'confirm-close dialog: IDENTICAL text with and without a difference (numbers masked)', MASK(D.dlg, names) === MASK(E.dlg, names) && D.dlg.length > 0, { d: MASK(D.dlg, names), e: MASK(E.dlg, names) });
K(1, 'toast: IDENTICAL', MASK(D.toast, names) === MASK(E.toast, names) && D.toast.length > 0, { d: D.toast, e: E.toast });
K(1, 'card: IDENTICAL', MASK(D.card, names) === MASK(E.card, names), { d: MASK(D.card, names), e: MASK(E.card, names) });
K(1, 'hint and the disabled-print reason: IDENTICAL', MASK(D.hint, names) === MASK(E.hint, names) && MASK(D.printW, names) === MASK(E.printW, names), { dh: D.hint, eh: E.hint, dp: D.printW, ep: E.printW });
K(1, 'approval window text: IDENTICAL', MASK(apTxtD, names) === MASK(apTxtE, names) && apTxtD.length > 0, { d: MASK(apTxtD, names).slice(0, 200), e: MASK(apTxtE, names).slice(0, 200) });
K(1, 'whole shift page text: IDENTICAL', MASK(D.page, names) === MASK(E.page, names), { d: MASK(D.page, names).slice(0, 300), e: MASK(E.page, names).slice(0, 300) });
await clipCheck(3, 'shift screen, shift CLOSED, before approval: nothing clipped');

/* ============ item 4: shift 3 opens while the closing of shift 2 still waits ============ */
await lockApproval();
await tapNav('shift'); await sleep(1000);
await openNew('منى علي', null);
await lockApproval(); await tapNav('sale'); await tapNav('shift'); await sleep(1500);
K(0, 'shift 3 (منى علي) is open and the cashier is blind', (await lsj('nova-rx-shift-v1'))?.cashier === 'منى علي' && await blindNow());
M('debug notice state', await ev(`const su=document.getElementById('nxShiftUnlock'); return { su: !!su, suHTML: su? su.innerText.slice(0,120):null, open: (document.getElementById('novaShiftClose')||{dataset:{}}).dataset.shiftState, blind: document.documentElement.classList.contains('nx-blind'), apd: localStorage.getItem('nova-rx-shift-apd-v1'), cl: JSON.parse(localStorage.getItem('nova-rx-shift-closings-v1')||'[]').map(x=>x.id) }`));
const nt = await txtOf('[data-prevpend]');
M('the notice', nt);
K(4, 'a closing before it is not approved → the notice IS on the new shift screen and says so', !!nt && /مستني اعتماد صاحب \/ مدير/.test(nt) && /سلمى خالد/.test(nt), nt);
K(4, 'the notice has NO number and none of the words «الفرق / المتوقع / عجز / زيادة»', !!nt && !/[\d٠-٩]/.test(nt) && !BAN.test(nt), nt);
K(4, 'the notice is visible to the eye (laid out, not covered, inside the card)', (await seen('[data-prevpend]')).ok, await seen('[data-prevpend]'));
K(4, 'the opening float stays tied to the counted: the open dialog pre-filled the previous counted amount', Number(preAmt) === Number(countA), { prefilled: preAmt, counted: countA });
await shot('4-notice');
await clipCheck(3, 'shift screen, open shift with the pending-closing notice: nothing clipped');
/* it stays while pending even after navigating away and back, then goes after the approval */
await tapNav('sale'); await tapNav('shift'); await sleep(1300);
K(4, 'it stays after leaving the screen and coming back (still pending)', (await page.locator('[data-prevpend]').count()) === 1);
await page.locator('#nxShiftUnlock button').first().click(); await sleep(800);
const apTxtN = await txtOf('#novaSaleApproval') || '';
K(4, 'the approval window opened from the notice carries none of the banned words', apTxtN.length > 0 && !BAN.test(apTxtN), apTxtN.slice(0, 200));
await approve('هاني فتحي', null); await sleep(3200);
K(4, 'after the approval the notice is gone', (await page.locator('[data-prevpend]').count()) === 0 && ((await lsj('nova-rx-shift-apd-v1')) || []).length >= 2, { n: await page.locator('[data-prevpend]').count(), apd: await lsj('nova-rx-shift-apd-v1') });
await lockApproval(); await tapNav('sale'); await tapNav('shift'); await sleep(1300);
K(4, 'and it does not come back after the approval session ends (blind again)', (await blindNow()) && (await page.locator('[data-prevpend]').count()) === 0);

/* ============ item 2: one log line per drawer expense — shift screen ============ */
await ev(`document.getElementById('novaPageView').scrollTop=0; return 1`);
const a2 = await actLen(), c2 = await cashOuts();
await page.locator('#novaShiftExpGo').click(); await sleep(500); await page.locator('#nxShExpAmt').fill('7'); await page.locator('#nxShExpWhy').fill('سكر'); await page.locator('#nxShExpGo').click(); await sleep(700); await approve('هاني فتحي', null); await sleep(1500);
const nl2 = await newLog(a2); const el2 = expLines(nl2);
M('shift-screen payment: new log lines', nl2.map(x => [x.kind, x.ref, x.amount, x.ap, x.by]));
K(2, 'shift screen: paying a 7.00 drawer expense writes exactly ONE log line (no «expense» + «expaypay» pair)', el2.length === 1 && nl2.length === 1, nl2.map(x => x.kind));
K(2, 'that line carries the amount (7), the description (سكر), the approver (هاني فتحي) and a time', el2.length === 1 && Number(el2[0].amount) === 7 && /سكر/.test(el2[0].ref || '') && el2[0].ap === 'هاني فتحي' && Date.parse(el2[0].at) > 0, el2[0]);
K(2, 'the money moved once (one drawer line of 7)', (await cashOuts()) === c2 + 1, { was: c2, now: await cashOuts() });
/* the cancellation (approved by a different person than the cashier/recorder) stays logged, once */
const a2b = await actLen();
await ev(`[...document.querySelectorAll('#nxShToasts button')].find(b=>/إلغاء المصروف/.test(b.innerText)).click(); return 1`); await sleep(1100);
await approve('هاني فتحي', 'اتسجل بالغلط'); await sleep(1600);
const nl2b = await newLog(a2b);
M('cancellation: new log lines', nl2b.map(x => [x.kind, x.ref, x.amount, x.ap]));
K(2, 'cancelling it stays logged: exactly one cancellation line, the original line is still there', nl2b.filter(x => /void|cancel/.test(x.kind)).length === 1 && ((await lsj('nova-rx-activity-v1')) || []).some(x => x.kind === 'expense' && Number(x.amount) === 7), nl2b.map(x => x.kind));

/* ============ item 2 + 3 (open shift): accounts — the add button works; each payment is ONE line ============ */
await toReports(); await openExpenses(); await page.locator('#novaExpensesSection [data-nsa-filter="all"]').click().catch(() => {}); await sleep(700);
const a3 = await actLen(), c3 = await cashOuts();
await page.locator('#novaExpensesSection [data-nsa-act="addexp"]:visible').first().click({ force: true }); await sleep(900);
K(3, 'shift OPEN: pressing «+ إضافة مصروف» opens the dialog as before', (await page.locator('#nsaExpAmt').count()) === 1);
await page.locator('#nsaExpAmt').fill('7'); await page.locator('#nsaExpDoc').fill('سكر'); await sleep(300); await page.locator('#nsaExpGo').click(); await sleep(1500);
const nl3 = await newLog(a3); M('accounts quick payment: new log lines', nl3.map(x => [x.kind, x.ref, x.amount, x.ap]));
K(2, 'accounts: adding and paying a 7.00 drawer expense writes exactly ONE log line', expLines(nl3).length === 1 && nl3.length === 1, nl3.map(x => x.kind));
K(2, 'that line carries amount, description and time (and who recorded it)', nl3.length === 1 && Number(nl3[0].amount) === 7 && /سكر/.test(nl3[0].ref || '') && Date.parse(nl3[0].at) > 0, nl3[0]);
K(2, 'the money moved once from accounts too', (await cashOuts()) === c3 + 1, { was: c3, now: await cashOuts() });
await shot('2-accounts-line');
/* an approved draft paid later (250): the approval is one step, the payment is one line */
await ev(`const p=window.__novaSupplierProvider; window.__origCU=p.currentUser; window.__origVA=p.verifyApprover; p.currentUser=function(){ return { id:'u-seed', name:'مدير الاختبار', role:'manager' }; }; p.verifyApprover=async function(){ return { id:'u-approver', name:'هاني فتحي' }; }; return 1`);
await page.locator('#novaExpensesSection [data-nsa-act="addexp"]:visible').first().click({ force: true }); await sleep(800);
await page.locator('#nsaExpAmt').fill('250'); await page.locator('#nsaExpDoc').fill('فاتورة صيانة'); await sleep(300); await page.locator('#nsaExpGo').click(); await sleep(1300);
await page.locator('#novaExpensesSection [data-nsa-filter="all"]').click().catch(() => {}); await sleep(600);
await page.locator('#novaExpensesSection [data-nsa-act="approve"]:visible').first().click(); await sleep(1000);
await page.locator('#nsaAppUser').fill('هاني فتحي'); await page.locator('#nsaAppPass').fill('x'); await page.locator('[data-nsa-submit]').click(); await sleep(1400);
await ev(`const p=window.__novaSupplierProvider; p.currentUser=window.__origCU; p.verifyApprover=window.__origVA; return 1`);
const a4 = await actLen(), c4 = await cashOuts();
await page.locator('#novaExpensesSection [data-nsa-act="payexp"]').first().scrollIntoViewIfNeeded(); await page.locator('#novaExpensesSection [data-nsa-act="payexp"]').first().click(); await sleep(1500);
const nl4 = await newLog(a4); M('approved 250 paid from accounts: new log lines', nl4.map(x => [x.kind, x.ref, x.amount, x.ap]));
K(2, 'accounts: paying an approved 250 expense writes exactly ONE log line (amount, description, time)', nl4.length === 1 && Number(nl4[0].amount) === 250 && /فاتورة صيانة/.test(nl4[0].ref || '') && Date.parse(nl4[0].at) > 0, nl4.map(x => [x.kind, x.amount]));
K(2, 'and the money moved once', (await cashOuts()) === c4 + 1, { was: c4, now: await cashOuts() });
if (PHONE) { await shot('2-accounts-after'); await clipCheck(3, 'accounts › expenses after the payments: nothing clipped'); }

/* ============ item 3 (closed shift): close shift 3, then the add button itself refuses ============ */
await lockApproval(); await tapNav('shift'); await sleep(1000);
{ const e3 = await ev(`return window.__novaRepData && window.__novaRepData.expected`); await closeBlind(e3 != null && e3 > 0 ? Math.round(e3 * 100) / 100 : 0); /* the real expected after the 250 payment is below zero in this test drawer; the count can only be 0 or more */ }
K(0, 'shift 3 is closed before the item-3 check', (await lsj('nova-rx-shift-v1'))?.closedAt != null || !(await page.locator('#novaShiftClose[data-shift-state=open]').count()));
await toReports(); await openExpenses(); await page.locator('#novaExpensesSection [data-nsa-filter="all"]').click().catch(() => {}); await sleep(600);
const addBtn = page.locator('#novaExpensesSection [data-nsa-act="addexp"]:visible').first();
const b3 = { exp: await expCount(), cash: await cashOuts(), act: await actLen() };
let had = await addBtn.count();
if (!had) { await ev(`const b=document.querySelector('#novaExpensesSection [data-nsa-act="addexp"]'); return b? 1:0`); }
K(3, 'the «+ إضافة مصروف» button is on the screen while the shift is closed', had >= 1 || (await page.locator('#novaExpensesSection [data-nsa-act="addexp"]').count()) >= 1, had);
if (had) await addBtn.click({ force: true }); else await page.locator('#novaExpensesSection [data-nsa-act="addexp"]').first().click({ force: true }); await sleep(1000);
const msg3 = await ev(`const s=document.getElementById('novaExpensesSection'); const pt=document.getElementById('nx221pt'); const t=((s? s.innerText:'')+' '+(pt? pt.innerText:'')).replace(/\\s+/g,' '); const m=/الوردية مقفولة[^.]*\\.[^.]*\\./.exec(t); return m? m[0] : ''`);
K(3, 'pressing it shows exactly the approved message «الوردية مقفولة — مصروف الدرج مش بيتصرف غير في وردية مفتوحة. افتح وردية الأول.»', msg3.replace(/\s+/g, ' ').includes('الوردية مقفولة — مصروف الدرج مش بيتصرف غير في وردية مفتوحة. افتح وردية الأول.'), msg3);
K(3, 'NO dialog opened (no amount field, no dialog element)', (await page.locator('#nsaExpAmt').count()) === 0 && (await page.locator('#novaExpensesSection ~ [role=dialog], [role=dialog]:visible').count()) === 0, { amt: await page.locator('#nsaExpAmt').count(), dlgs: await page.locator('[role=dialog]:visible').count() });
K(3, 'no approval window and nothing recorded (expenses / drawer lines / activity log unchanged)', !(await approvalUp()) && (await expCount()) === b3.exp && (await cashOuts()) === b3.cash && (await actLen()) === b3.act, { ap: await approvalUp(), exp: await expCount(), cash: await cashOuts(), act: await actLen(), b3 });
await shot('3-refused');
if (PHONE) await clipCheck(3, 'accounts › expenses showing the refusal: nothing clipped');
const apiRes = await ev(`window.__nxExpOk=1; const r=window.novaExpenses.addFromDrawer(30,'سكر','other'); window.__nxExpOk=0; return r;`);
K(3, 'the API path is still refused too (ok:false, same message) — nothing recorded', apiRes && apiRes.ok === false && /الوردية مقفولة/.test(apiRes.error || '') && (await expCount()) === b3.exp, apiRes);

console.log(errors.length ? 'console/page errors: ' + JSON.stringify(errors) : 'console/page errors: []');
console.log(fails ? `FAILS ${fails} (passes ${passes})` : `ALL PASS ${passes}`);
await browser.close(); process.exit(fails ? 1 : 0);
