// PHASE4 (11 Dec 2026): customers and the debts they already owe, from the old program's Excel/CSV.
// One row per customer: name, mobile, what they owe today, and (optional) their credit limit. Preview first, nothing changes
// before Confirm. The mobile number is the customer's key: a number already on this device is not added twice, and a
// customer's opening debt is recorded once (running the same file again adds nothing). Loaded only when someone opens it.
import { readFile } from './opening-stock-import.mjs';

const fold = (s) => String(s == null ? '' : s).normalize('NFKC').replace(/[ً-ٟـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[\s_\-:.]+/g, '').toLowerCase();
const ALIAS = new Map();
[['name', 'الاسم,اسم العميل,العميل,الاسم بالكامل,name,customer,customer name,client'],
 ['phone', 'الموبايل,موبايل,رقم الموبايل,المحمول,التليفون,تليفون,رقم التليفون,الهاتف,هاتف,رقم الهاتف,تلفون,phone,mobile,tel,telephone'],
 ['balance', 'الرصيد,المديونية,مديونية,عليه,المتبقي,الباقي,المستحق,رصيد,balance,debt,due,owed'],
 ['limit', 'حد الاجل,حد الآجل,الحد,حد الائتمان,الحد الائتماني,limit,credit limit']]
  .forEach(([k, list]) => list.split(',').forEach((a) => ALIAS.set(fold(a), k)));

export const digits = (v) => String(v == null ? '' : v).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[^0-9]/g, '');
// Egyptian numbers written with the country code become the local form the counter types (2010... -> 010...).
export const phoneKey = (v) => { let p = digits(v); if (/^0020\d{10}$/.test(p)) p = p.slice(3); else if (/^20\d{10}$/.test(p)) p = p.slice(1); return p; };
/* R122: ONE normal form for duplicate checks — 1099990001, 01099990001 and +20 109 999 0001 are the same mobile */
export const canonKey = (v) => phoneKey(v).replace(/^0+/, '');

function splitLine(line, sep) {
  const out = []; let cur = '', q = false;
  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (q) { if (ch === '"' && line[i + 1] === '"') { cur += '"'; i++; } else if (ch === '"') q = false; else cur += ch; }
    else if (ch === '"' && !cur.trim()) q = true;
    else if (ch === sep) { out.push(cur.trim()); cur = ''; }
    else cur += ch;
  }
  out.push(cur.trim());
  return out;
}
function money(v) {
  const s = digits(String(v == null ? '' : v).replace(/[٫,]/g, (c) => (c === '٫' ? '.' : ''))) === '' ? '' : String(v).replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d)).replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace('٫', '.').replace(/[,\s]|ج\.?م|جنيه|egp|le/gi, '');
  if (s === '') return null;
  if (!/^-?\d+(\.\d{1,2})?$/.test(s)) return NaN;
  return Math.round(Number(s) * 100) / 100;
}

/* text -> { rows:[{line,name,phone,balance,limit}], issues:[{line,message}], total, columns } */
/* R123: `known` (optional Map canonKey -> existing customer) lets the preview say which rows carry a mobile the app already has */
export function parseCustomers(text, known) {
  const lines = String(text || '').replace(/^﻿/, '').split(/\r?\n/);
  const first = lines.findIndex((l) => l.trim());
  const rows = [], issues = [];
  if (first < 0) return { rows, issues, total: 0, columns: null };
  const h = lines[first], sep = ['\t', ';', ','].map((s) => [s, h.split(s).length]).sort((a, b) => b[1] - a[1])[0][0];
  const head = splitLine(h, sep).map((x) => ALIAS.get(fold(x)) || null), col = {};
  head.forEach((k, i) => { if (k && col[k] == null) col[k] = i; });
  if (col.name == null || col.phone == null) return { rows, issues: [{ line: first + 1, message: 'NEED_NAME_AND_PHONE' }], total: 0, columns: col };
  const seen = new Map();
  for (let i = first + 1; i < lines.length; i++) {
    if (!lines[i].trim()) continue;
    const c = splitLine(lines[i], sep), line = i + 1;
    const name = String(c[col.name] || '').replace(/[\u0000-\u001f\u007f]/g, '').trim();
    const phone = phoneKey(c[col.phone]);
    const balance = col.balance == null ? 0 : money(c[col.balance]);
    const limit = col.limit == null ? null : money(c[col.limit]);
    const bad = (message) => issues.push({ line, name, message });
    if (!name) { bad('NAME_MISSING'); continue; }
    if (name.length > 80) { bad('NAME_TOO_LONG'); continue; }
    if (phone.length < 9 || phone.length > 15) { bad('PHONE_INVALID'); continue; }
    if (seen.has(canonKey(phone))) { bad('PHONE_DUPLICATE:' + seen.get(canonKey(phone)).line + '|' + seen.get(canonKey(phone)).name); continue; }
    if (Number.isNaN(balance)) { bad('BALANCE_INVALID'); continue; }
    if (balance != null && balance < 0) { bad('BALANCE_NEGATIVE'); continue; }
    if (Number.isNaN(limit) || (limit != null && limit < 0)) { bad('LIMIT_INVALID'); continue; }
    seen.set(canonKey(phone), { line, name });
    const own = known && known.get ? known.get(canonKey(phone)) : null;
    rows.push({ line, name, phone, balance: balance || 0, limit, existing: own ? { name: String(own.name || ''), id: String(own.id) } : null });
  }
  const total = Math.round(rows.reduce((t, r) => t + r.balance, 0) * 100) / 100;
  return { rows, issues, total, columns: col };
}

/* rows + deps { customers: [], persist(list), ledger } -> summary. Safe to run twice. */
/* d.existing: 'link' (default — the balance is recorded on the customer who already owns the mobile) or 'skip' (a row whose mobile is already here is left out completely) */
export function applyCustomers(rows, d) {
  const out = { added: 0, existing: 0, skipped: 0, openings: 0, openingTotal: 0, openingSkipped: 0, limits: 0, failed: [] };
  const byPhone = new Map(d.customers.filter((c) => c && c.phone).map((c) => [canonKey(c.phone), c]));
  const added = [];
  for (const r of rows) {
    let c = byPhone.get(canonKey(r.phone));
    if (c && d.existing === 'skip') { out.skipped++; continue; }
    if (c) out.existing++;
    else {
      c = { id: 'DEMO-imp-' + r.phone, name: r.name, phone: r.phone, tier: 'جديد', points: 0, visits: 0, pastInvoices: [], source: 'import' };
      byPhone.set(canonKey(r.phone), c); added.push(c); out.added++;
    }
    const id = String(c.id);
    try {
      if (r.balance > 0) {
        d.ledger.openingBalance(id, r.balance, { note: 'رصيد أول المدة من البرنامج القديم' });
        out.openings++; out.openingTotal = Math.round((out.openingTotal + r.balance) * 100) / 100;
      }
    } catch (e) {
      if (e && e.code === 'opening-exists') out.openingSkipped++;
      else out.failed.push({ line: r.line, name: r.name, code: (e && e.code) || 'error' });
    }
    try { if (r.limit != null) { d.ledger.setLimit(id, r.limit); out.limits++; } } catch (e) { out.failed.push({ line: r.line, name: r.name, code: (e && e.code) || 'error' }); }
  }
  if (added.length) { d.customers.push(...added); d.persist(d.customers); }
  return out;
}

export const templateCsv = (en = false) => '﻿' + (en ? 'name,mobile,balance,credit limit\nSynthetic customer,01000000000,250.50,1000\n' : 'الاسم,الموبايل,الرصيد,حد الآجل\nعميل تجريبي,01000000000,250.50,1000\n');

/* ---------- screen ---------- */
const AR = {
  NEED_NAME_AND_PHONE: 'الملف لازم يكون فيه عمود للاسم وعمود للموبايل في أول سطر.', NAME_MISSING: 'الاسم فاضي', NAME_TOO_LONG: 'الاسم أطول من 80 حرف',
  PHONE_INVALID: 'الموبايل لازم يكون من 9 لـ 15 رقم', PHONE_DUPLICATE: 'نفس الموبايل (بعد توحيد الشكل) متكرر داخل الملف نفسه، أول مرة في سطر', BALANCE_INVALID: 'الرصيد مش رقم', BALANCE_NEGATIVE: 'رصيد بالسالب (العميل ليه فلوس) مش مدعوم في الاستيراد',
  LIMIT_INVALID: 'حد الآجل مش رقم صحيح',
};
const EN = {
  NEED_NAME_AND_PHONE: 'The first line needs a name column and a mobile column.', NAME_MISSING: 'Name is empty', NAME_TOO_LONG: 'Name is longer than 80 characters',
  PHONE_INVALID: 'Mobile must be 9 to 15 digits', PHONE_DUPLICATE: 'Same mobile (after normalising) is repeated inside the file, first on line', BALANCE_INVALID: 'Balance is not a number', BALANCE_NEGATIVE: 'Negative balance (store owes the customer) is not supported',
  LIMIT_INVALID: 'Credit limit is not a valid number',
};

export function open(w, opener) {
  const doc = w.document, en = w.localStorage.getItem('nova-rx-language') === 'en', tr = (a, e) => (en ? e : a);
  const esc = (s) => String(s == null ? '' : s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const fmt = (n) => (Number(n) || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + tr(' ج.م', ' EGP');
  const msg = (code) => { const [k, ln] = String(code).split(':'); const [n, who] = String(ln || '').split('|'); return ((en ? EN : AR)[k] || code) + (n ? ' ' + n : '') + (who ? ' (' + who + ')' : ''); };
  const known = () => { const m = new Map(); for (const c of (w.NOVA_DEMO && w.NOVA_DEMO.customers) || []) if (c && c.phone) { const k = canonKey(c.phone); if (k && !m.has(k)) m.set(k, c); } return m; };
  doc.getElementById('novaCustImpModal')?.remove();
  const INP = 'background:#0b0e11;color:#e8eef3;border:1px solid #2a3139;border-radius:8px';
  const ov = doc.createElement('div');
  ov.id = 'novaCustImpModal'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-labelledby', 'novaCiTitle'); ov.dir = tr('rtl', 'ltr');
  ov.style.cssText = 'position:fixed;inset:0;background:rgba(0,0,0,.72);display:flex;align-items:center;justify-content:center;z-index:9999;font-family:Cairo,sans-serif;padding:16px';
  ov.innerHTML = '<div class="nova-prod-dlg-card" style="background:#14181d;border:1px solid #2a3139;border-radius:12px;padding:20px;overflow:auto;color:#e8eef3;position:relative;width:min(600px,96vw);max-height:92vh">'
    + '<button type="button" class="nova-dlg-x" aria-label="' + tr('إغلاق', 'Close') + '" data-ci-close>✕</button>'
    + '<h2 id="novaCiTitle" style="margin:0 0 6px;font-size:18px;padding-inline-start:52px;min-height:36px">' + tr('استيراد العملاء وديونهم', 'Import customers and their balances') + '</h2>'
    + '<p class="nova-imp-lead">' + tr('ملف من البرنامج القديم فيه الاسم والموبايل والرصيد اللي على كل عميل. راجع المعاينة وبعدين أكّد. مفيش حاجة بتتغيّر قبل التأكيد، والملف نفسه لو اتعمل مرتين مش هيزوّد الديون.', 'A file from the old program with each customer\'s name, mobile and what they owe. Check the preview, then confirm. Nothing changes before you confirm, and importing the same file twice adds nothing.') + '</p>'
    + '<div style="display:flex;flex-wrap:wrap;gap:8px;margin-bottom:10px"><label class="nova-imp-pick" for="novaCiFile"><span class="nova-imp-pick-btn">' + tr('اختار ملف', 'Choose file') + '</span><span id="novaCiFileName" class="nova-imp-pick-name">' + tr('لم يتم اختيار ملف', 'No file chosen') + '</span><input id="novaCiFile" type="file" accept=".xlsx,.csv,.tsv,.txt,text/csv"></label><button type="button" id="novaCiSample" class="btn btn-secondary">' + tr('تحميل قالب جاهز', 'Download template') + '</button></div>'
    + '<label for="novaCiText" class="nova-imp-lbl">' + tr('أو الصق البيانات هنا', 'Or paste the data here') + '</label>'
    + '<textarea id="novaCiText" rows="5" dir="auto" style="width:100%;min-height:44px;padding:8px 10px;' + INP + ';box-sizing:border-box;font:inherit;resize:vertical"></textarea>'
    + '<div id="novaCiPreview" style="margin:8px 0;font-size:13px;overflow:auto"></div><div id="novaCiErr" role="alert" style="color:#ff8a8f;min-height:20px;font-size:13px"></div><div id="novaCiState" role="status" aria-live="polite" style="font-size:13px;margin:8px 0"></div>'
    + '<div style="display:flex;gap:8px"><button type="button" id="novaCiOk" class="btn btn-primary nova-return-btn" style="min-height:44px;flex:1" disabled>' + tr('تأكيد الاستيراد', 'Confirm import') + '</button><button type="button" class="btn btn-secondary" data-ci-close>' + tr('إغلاق', 'Close') + '</button></div></div>';
  doc.body.appendChild(ov);
  const q = (s) => ov.querySelector(s), txt = q('#novaCiText'), prev = q('#novaCiPreview'), err = q('#novaCiErr'), ok = q('#novaCiOk'), state = q('#novaCiState');
  let model = null;
  const prevFocus = doc.activeElement;
  const close = () => { ov.remove(); doc.removeEventListener('keydown', key, true); try { (opener && opener.isConnected ? opener : prevFocus)?.focus(); } catch (e) {} };
  const key = (e) => {
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); return; }
    if (e.key !== 'Tab') return;
    const f = [...ov.querySelectorAll('button,input,textarea,summary,[tabindex]:not([tabindex="-1"])')].filter((x) => !x.disabled && x.offsetParent !== null);
    if (!f.length) return; const i = f.indexOf(doc.activeElement);
    if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
  };
  doc.addEventListener('keydown', key, true);
  ov.querySelectorAll('[data-ci-close]').forEach((b) => b.addEventListener('click', close));
  ov.addEventListener('mousedown', (e) => { if (e.target === ov) close(); });
  const refresh = () => {
    state.textContent = '';
    model = parseCustomers(txt.value, known());
    const r = model.rows, ex = r.filter((x) => x.existing);
    prev.innerHTML = r.length ? '<p style="margin:0 0 6px"><b>' + r.length + '</b> ' + tr('عميل', 'customers') + ' · ' + tr('إجمالي الديون', 'total owed') + ' <b dir="ltr">' + fmt(model.total) + '</b></p>'
      + '<table class="nova-table" style="width:100%"><thead><tr><th>' + tr('الاسم', 'Name') + '</th><th>' + tr('الموبايل', 'Mobile') + '</th><th>' + tr('الرصيد', 'Balance') + '</th><th>' + tr('حد الآجل', 'Limit') + '</th></tr></thead><tbody>'
      + r.slice(0, 8).map((x) => '<tr><td>' + esc(x.name) + '</td><td dir="ltr" class="nova-num">' + esc(x.phone) + '</td><td dir="ltr" class="nova-num">' + fmt(x.balance) + '</td><td dir="ltr" class="nova-num">' + (x.limit == null ? '—' : fmt(x.limit)) + '</td></tr>').join('')
      + '</tbody></table>' + (ex.length ? '<div id="novaCiExisting" role="alert" style="margin:8px 0;padding:10px 12px;border:1.5px solid #d9a441;border-radius:10px;background:#fff1d6;color:#5f3500"><b>' + ex.length + tr(' صف رقمه موجود أصلًا عندنا (بعد توحيد شكل الرقم):', ' row(s) carry a mobile that is already saved (after normalising):') + '</b><ul style="margin:6px 0">' + ex.slice(0, 6).map((x) => '<li>' + tr('سطر ', 'Line ') + x.line + ' — <span dir="ltr">' + esc(x.phone) + '</span> ' + tr('مسجّل باسم ', 'belongs to ') + '<b>' + esc(x.existing.name) + '</b>' + (fold(x.existing.name) !== fold(x.name) ? ' (' + tr('الاسم في الملف: ', 'name in the file: ') + esc(x.name) + ')' : '') + '</li>').join('') + (ex.length > 6 ? '<li>' + tr('و ', 'and ') + (ex.length - 6) + tr(' كمان', ' more') + '</li>' : '') + '</ul><label style="display:flex;gap:8px;align-items:center;min-height:44px"><input type="radio" name="novaCiMode" value="link" checked> ' + tr('اربطهم بالعميل الموجود (يتسجّل الرصيد على صاحب الرقم، ومفيش عميل مكرر)', 'Link them to the existing customer (the balance goes on the owner of the mobile; no duplicate customer)') + '</label><label style="display:flex;gap:8px;align-items:center;min-height:44px"><input type="radio" name="novaCiMode" value="skip"> ' + tr('تخطّاهم (مفيش حاجة تتغيّر ليهم)', 'Skip them (nothing changes for them)') + '</label></div>' : '') + (r.length > 8 ? '<p style="margin:4px 0 0;opacity:.75">' + tr('و ', 'and ') + (r.length - 8) + tr(' عميل كمان', ' more') + '</p>' : '') : '';
    err.innerHTML = model.issues.length ? (r.length ? '<b>' + tr('الصفوف دي هتتخطى، والباقي هيدخل:', 'These rows will be skipped; the rest go in:') + '</b>' : '') + '<ul class="nova-imp-errs">' + model.issues.slice(0, 12).map((x) => '<li>' + tr('سطر ', 'Line ') + x.line + (x.name ? ' (' + esc(x.name) + ')' : '') + ': ' + esc(msg(x.message)) + '</li>').join('') + '</ul>' : '';
    ok.disabled = !r.length;
  };
  txt.addEventListener('input', refresh);
  q('#novaCiFile').addEventListener('change', async (e) => {
    const f = e.target.files && e.target.files[0]; if (!f) return;
    q('#novaCiFileName').textContent = f.name;
    try { txt.value = await readFile(f); refresh(); }
    catch (x) { model = null; ok.disabled = true; prev.innerHTML = ''; err.textContent = x && x.message === 'XLS_OLD_FORMAT' ? tr('الملف ده Excel قديم (xls). افتحه في Excel واحفظه xlsx أو CSV.', 'Old Excel file (xls). Save it as xlsx or CSV.') : tr('تعذر قراءة الملف؛ لم يتغير شيء.', 'Could not read the file; nothing changed.'); }
  });
  q('#novaCiSample').addEventListener('click', () => {
    const a = doc.createElement('a'); a.href = URL.createObjectURL(new Blob([templateCsv(en)], { type: 'text/csv;charset=utf-8' })); a.download = 'nova-rx-customers-template.csv'; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  });
  ok.addEventListener('click', () => {
    if (!model || !model.rows.length) return;
    if (w.novaPerms && typeof w.novaPerms.require === 'function' && !w.novaPerms.require('accounts.manage')) { err.textContent = tr('استيراد الديون للمدير أو المالك بس.', 'Importing balances is for a manager or owner.'); return; }
    if (!w.NovaCredit || !w.NovaCredit.createCreditLedger) { err.textContent = tr('دفتر الآجل مش جاهز؛ جرّب تاني.', 'The credit book is not ready; try again.'); return; }
    ok.disabled = true;
    const D = w.NOVA_DEMO || (w.NOVA_DEMO = { products: [], customers: [] });
    if (!Array.isArray(D.customers)) D.customers = [];
    let s;
    try {
      s = applyCustomers(model.rows, {
        existing: (q('input[name=novaCiMode]:checked') || {}).value === 'skip' ? 'skip' : 'link', customers: D.customers, ledger: w.NovaCredit.createCreditLedger(w.localStorage, 'nova.credit'),
        persist: (list) => w.localStorage.setItem('nova-rx-demo-customers-v1', JSON.stringify(list.filter((x) => String(x.id).startsWith('DEMO-')))),
      });
    } catch (x) { err.textContent = tr('تعذر الحفظ على الجهاز؛ لم يكتمل الاستيراد.', 'Could not save on this device; the import did not finish.'); ok.disabled = false; return; }
    state.innerHTML = '<b>' + tr('تم.', 'Done.') + '</b> ' + tr('عملاء جداد: ', 'New customers: ') + s.added + ' · ' + tr('موجودين قبل كده: ', 'Already here: ') + s.existing + (s.skipped ? ' · ' + tr('اتخطّوا: ', 'Skipped: ') + s.skipped : '') + ' · '
      + tr('ديون اتسجلت: ', 'Balances recorded: ') + s.openings + ' (' + '<span dir="ltr">' + fmt(s.openingTotal) + '</span>)'
      + (s.openingSkipped ? ' · ' + tr('رصيدهم متسجل قبل كده: ', 'Balance already recorded: ') + s.openingSkipped : '')
      + (s.failed.length ? '<br>' + tr('ما اتسجلش: ', 'Not recorded: ') + s.failed.map((f) => esc(f.name || f.line)).join('، ') : '');
    err.textContent = '';
    for (const k of ['nova-rx-demo-customers-v1', 'nova.credit']) { try { w.dispatchEvent(new w.StorageEvent('storage', { key: k })); } catch (e) {} }
    w.dispatchEvent(new w.CustomEvent('nova-customers-imported', { detail: s }));
    w.__novaCustImport = s;
  });
  txt.focus();
  return ov;
}
