/* AUDIT-03 (Gemini Neon draft + follow-up, reviewed and integrated by Claude): supplier accounts and expenses screen on the
   reports page. Logic: supplier-accounts.js (FIN-04). Data: window.__novaSupplierProvider (app/548-nova-providers.js). */
/* NOVA Rx — Supplier Accounts & Expenses Screen (UI for window.NovaSupplierAccounts)
   Self-contained IIFE, ES2018, no imports, no framework, no build step.
   Mounts after #novaRetReasons (or its closest .nova-panel) via MutationObserver. */
(function () {
  'use strict';

  const SECTION_ID = 'novaSupplierAccountsSection';
  const EXP_ID = 'novaExpensesSection'; // q17: expenses live in the «الوردية» reports tab (everyone who sells); approval flow unchanged (#76)
  const STYLE_ID = 'novaSupplierAccountsStyles';
  const DIALOG_HOST_ID = 'novaSupplierAccountsDialogHost';
  const PRINT_HOST_ID = 'novaSupplierAccountsPrintHost';
  const ANCHOR_ID = 'novaRetReasons';
  /* R130: ids the app makes itself (a blank reference falls back to them) — not a name a person gave */
  const rawRef = (v) => /^(?:pay|rev|rcp|rcv|rv|co|ch|po|exp|sret|crd|cr|inv|mv|seed|tmp)-[A-Za-z0-9._-]*$/.test(String(v == null ? '' : v)) || /^[a-z]{2,6}-\d{8,}/.test(String(v == null ? '' : v));
  const STORAGE_KEY = 'nova.supplierAccounts';
  const CATEGORIES = ['rent', 'utilities', 'salaries', 'cleaning', 'transport', 'maintenance', 'other'];

  const en = () => {
    try {
      return localStorage.getItem('nova-rx-language') === 'en';
    } catch (e) {
      return false;
    }
  };

  const t = (ar, enText) => (en() ? enText : ar);

  const CAT_LABELS = {
    rent: () => t('إيجار', 'Rent'),
    utilities: () => t('كهرباء', 'Electricity / Utilities'),
    salaries: () => t('مرتبات', 'Salaries'),
    cleaning: () => t('نظافة', 'Cleaning'),
    transport: () => t('مواصلات', 'Transport'),
    maintenance: () => t('صيانة', 'Maintenance'),
    other: () => t('أخرى', 'Other')
  };

  const STATUS_LABELS = {
    draft: () => t('مستني اعتماد', 'Pending Approval'),
    approved: () => t('معتمد (جاهز للصرف)', 'Approved (Ready to Pay)'),
    rejected: () => t('مرفوض', 'Rejected'),
    paid: () => t('اتصرف', 'Paid'),
    voided: () => t('ملغي', 'Cancelled')
  };

  const ERR_LABELS = {
    'bad-amount': () => t('المبلغ مش مظبوط — اكتب رقم موجب بحد أقصى قرشين.', 'Invalid amount — enter a positive number (max 2 decimals).'),
    'missing-supplier': () => t('اختار المورد الأول.', 'Select a supplier first.'),
    'unknown-supplier': () => t('المورد ده مش متسجل.', 'Supplier not found.'),
    'missing-key': () => t('في رقم مرجعي ناقص.', 'Missing reference ID.'),
    'overpayment': () => t('المبلغ أكبر من الرصيد المستحق على الصيدلية للمورد ده.', 'Amount exceeds the open balance owed to this supplier.'),
    'missing-document': () => t('لازم تكتب رقم المستند أو الفاتورة.', 'Document reference is required.'),
    'missing-category': () => t('اختار بند المصروف.', 'Select an expense category.'),
    'bad-category': () => t('بند المصروف غير مسموح به.', 'Invalid expense category.'),
    'missing-user': () => t('لازم يكون في مستخدم مسجل دخول.', 'A logged-in user is required.'),
    'needs-approval': () => t('المبلغ أكبر من 200 ج.م — محتاج اعتماد مدير.', 'Over 200 EGP — needs a manager approval.'),
    'self-approval': () => t('ماينفعش اللي سجّل المصروف هو نفسه اللي يعتمده.', 'Creator cannot approve or reject their own expense.'),
    'not-draft': () => t('المصروف ده اتاخد فيه قرار قبل كده.', 'This expense has already been decided.'),
    'not-approved': () => t('ماينفعش تصرف مصروف قبل ما يتعتمد.', 'Expense must be approved before payment.'),
    'store-corrupt': () => t('بيانات الحسابات فيها مشكلة — راجع التخزين المحلي.', 'Account storage is corrupted.'),
    'store-write-failed': () => t('فشل حفظ البيانات في المتصفح.', 'Failed to save data to local storage.')
  };

  function errMsg(err) {
    const code = err && err.code ? err.code : '';
    if (ERR_LABELS[code]) return ERR_LABELS[code]();
    return t('حصلت مشكلة غير متوقعة. جرّب تاني.', 'Unexpected error. Please try again.');
  }

  function esc(val) {
    return String(val == null ? '' : val)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function fmtMoney(n) {
    const num = Number(n) || 0;
    const formatted = num.toLocaleString('en-US',   /* Western digits like the rest of the app */ {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
    return formatted + ' ' + t('ج.م', 'EGP');
  }

  function fmtDate(ts) {
    if (!ts) return '—';
    try {
      return new Date(ts).toLocaleDateString('en-GB', { year: 'numeric', month: '2-digit', day: '2-digit' });
    } catch (e) {
      return String(ts);
    }
  }

  /* R118 (Nova): every payment / expense entered here can be taken back in ONE press (toast «تراجع» + Ctrl+Z); the log keeps the entry and an opposite line */
  function accUndo() { return window.novaAccUndo || null; }
  /* R133 (owner Nova 4): THE supplier total — real suppliers only, test invoices out; the Accounts screen and the owner summary both read it, so they can never disagree */
  window.__nsaRealTotal = function () {
    try {
      const a = getAcct(), p = getProvider(); if (!a || !p || typeof p.suppliers !== 'function') return null;
      const L = p.suppliers() || [], isT = (x) => /test|تجريب|[اإأآ]ختبار/i.test(x.name), tv = testView((sid) => L.some((x) => String(x.id) === String(sid) && isT(x))), ac = tv ? tv.acct : a;
      return Math.round(L.filter((x) => !isT(x)).reduce((q, x) => q + ac.balance(String(x.id)), 0) * 100) / 100;
    } catch (e) { return null; }
  };
  /* R133 (owner Nova 2): money actions inside the accounts session show WHO approved the session, in the dialog itself (typed names are marked «غير متحقق منه») */
  function sessApHtml() {
    try {
      const K = window.__nxK, a = K && K.apOf ? K.apOf('reports') : null; let n = a && a.n, u = a && a.u;
      if (!n && K && K.who) { n = K.who(); u = true; }
      if (!n) return '';
      return `<p class="nsa-sess-ap" data-nsa-sess-ap>${esc(t('معتمد الجلسة:', 'Session approved by:'))} <strong dir="auto">${esc(n)}</strong>${u ? ` <small>${esc(t('— غير متحقق منه (اعتماد بالاسم)', '— not verified (approved by name)'))}</small>` : ''}</p>`;
    } catch (e) { return ''; }
  }
  function cashRemove(id) { try { return !!(id && window.novaCashOut && typeof window.novaCashOut.remove === 'function' && window.novaCashOut.remove(id)); } catch (e) { return false; } }
  /* R123: which drawer line paid which expense, so cancelling a paid expense can give the money back */
  const EXP_CASH_KEY = 'nova-rx-exp-cash-v1';
  function expCashMap() { try { const m = JSON.parse(localStorage.getItem(EXP_CASH_KEY) || '{}'); return m && typeof m === 'object' ? m : {}; } catch (e) { return {}; } }
  /* R124 (Nova 3): an expense paid BEFORE the drawer line was recorded per expense is matched to its drawer line by amount + wording (and the nearest time), so it can be cancelled with the money returned */
  function expCashFind(x) {
    try {
      const known = expCashMap(); if (known[x.id]) return known[x.id];
      const used = new Set(Object.keys(known).map((k) => known[k]));
      const catText = CAT_LABELS[x.category] ? CAT_LABELS[x.category]() : x.category;
      const notes = ['مصروف: ' + catText + ' (' + x.document + ')', 'Expense: ' + catText + ' (' + x.document + ')'];
      const when = Number(x.paidAt || x.updatedAt || x.at) || 0;
      const hits = (window.novaCashOut && window.novaCashOut.list ? window.novaCashOut.list() : []).filter((c) => c && c.kind === 'expense' && !used.has(c.id) && Math.abs(Number(c.amount) - Number(x.amount)) < 0.005 && notes.indexOf(String(c.note || '')) >= 0);
      hits.sort((a, b) => Math.abs((a.at || 0) - when) - Math.abs((b.at || 0) - when));
      return hits.length ? hits[0].id : null;
    } catch (e) { return null; }
  }
  function expCashSet(eid, cid) { try { const m = expCashMap(); if (cid) m[eid] = cid; else delete m[eid]; localStorage.setItem(EXP_CASH_KEY, JSON.stringify(m)); } catch (e) { /* kept */ } }
  function cashLast() { try { return window.novaCashOut && window.novaCashOut.lastId || null; } catch (e) { return null; } }
  function parseAmount(raw) {
    const cleaned = String(raw == null ? '' : raw).replace(/,/g, '').trim();
    if (!cleaned) return NaN;
    const n = Number(cleaned);
    if (!isFinite(n) || n <= 0) return NaN;
    return Math.round(n * 100) / 100;
  }

  function genId(prefix) {
    return prefix + '-' + Date.now() + '-' + Math.floor(Math.random() * 10000);
  }

  /* ---- Provider & Module Access ---- */
  function getProvider() {
    return window.__novaSupplierProvider || null;
  }

  let acctInstance = null;
  function getAcct() {
    if (acctInstance) return acctInstance;
    if (!window.NovaSupplierAccounts || typeof window.NovaSupplierAccounts.createSupplierAccounts !== 'function') {
      return null;
    }
    acctInstance = window.NovaSupplierAccounts.createSupplierAccounts(localStorage, STORAGE_KEY, {
      categories: CATEGORIES
    });
    return acctInstance;
  }

  function readRawLedger() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return { suppliers: {}, moves: [], expenses: [], bank: [] };
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : { suppliers: {}, moves: [], expenses: [], bank: [] };
    } catch (e) {
      return { suppliers: {}, moves: [], expenses: [], bank: [] };
    }
  }

  function syncSuppliers(acct, provider) {
    const list = provider && typeof provider.suppliers === 'function' ? provider.suppliers() || [] : [];
    const raw = readRawLedger();
    list.forEach((s) => {
      if (!s || !s.id) return;
      const existing = raw.suppliers && raw.suppliers[s.id];
      if (!existing || existing.name !== s.name) {
        try {
          acct.setSupplier(String(s.id), {
            name: String(s.name || s.id),
            termDays: existing ? existing.termDays : 30,
            discount: existing ? existing.discount : null
          });
        } catch (e) {
          /* ignore malformed supplier entry */
        }
      }
    });
    return list;
  }

  /* ---- UI State ---- */
  const state = {
    tab: 'suppliers', // 'suppliers' | 'expenses'
    expFilter: 'all', // 'all' | 'draft' | 'approved' | 'paid' | 'rejected'
    flash: null,      // { kind: 'ok' | 'err', text: string }
    supQ: ''          // R120: supplier search text (kept across redraws)
  };

  let activeDialogCleanup = null;

  /* ---- Styles ---- */
  function ensureStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent = (`
      /* R217: on a phone the undo toast sits centred above the bottom bar (the desktop offset squeezed it to a 24px sliver) */
      @media (max-width: 800px) { html body[data-active-page="reports"] #nxAccToast:not(#a#a#a#a#a#a#a#a#a#a), html body[data-active-page="customers"] #nxAccToast:not(#a#a#a#a#a#a#a#a#a#a) { left: 50%; right: auto; bottom: 72px; transform: translateX(-50%); width: max-content; max-width: 94vw; } }
      #${SECTION_ID} {
        background: #14181d;
        border: 1px solid #2a313a;
        border-radius: 12px;
        padding: 18px;
        margin-top: 18px;
        color: #f1f3f5;
        font-family: inherit;
      }
      #${SECTION_ID} * { box-sizing: border-box; }
      #${SECTION_ID} .nsa-header {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        margin-bottom: 14px;
        border-bottom: 1px solid #2a313a;
        padding-bottom: 12px;
      }
      #${SECTION_ID} .nsa-title {
        margin: 0;
        font-size: 1.15rem;
        color: #f1f3f5;
      }
      #${SECTION_ID} .nsa-tabs {
        display: flex;
        gap: 8px;
        flex-wrap: wrap;
      }
      #${SECTION_ID} .nsa-tab {
        min-height: 44px;
        padding: 0 16px;
        border-radius: 8px;
        border: 1px solid #343b44;
        background: #0b0d10;
        color: #aab1bb;
        cursor: pointer;
        font-size: 0.95rem;
        font-weight: 600;
      }
      #${SECTION_ID} .nsa-tab[aria-selected="true"] {
        background: #387e9e;
        border-color: #79c9eb;
        color: #f1f3f5;
      }
      #${SECTION_ID} .nsa-tab:focus-visible,
      #${SECTION_ID} button:focus-visible,
      #${SECTION_ID} input:focus-visible,
      #${SECTION_ID} select:focus-visible,
      #${DIALOG_HOST_ID} button:focus-visible,
      #${DIALOG_HOST_ID} input:focus-visible,
      #${DIALOG_HOST_ID} select:focus-visible,
      #${DIALOG_HOST_ID} textarea:focus-visible {
        outline: 2px solid #79c9eb;
        outline-offset: 2px;
      }
      #${SECTION_ID} .btn,
      #${DIALOG_HOST_ID} .btn {
        min-height: 44px;
        min-width: 44px;
        padding: 8px 14px;
        border-radius: 8px;
        cursor: pointer;
        font-weight: 600;
      }
      #${SECTION_ID} .nsa-flash {
        padding: 10px 14px;
        border-radius: 8px;
        margin-bottom: 12px;
        font-size: 0.92rem;
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 10px;
      }
      #${SECTION_ID} .nsa-flash-ok {
        background: rgba(121, 201, 235, 0.14);
        border: 1px solid #387e9e;
        color: #79c9eb;
      }
      #${SECTION_ID} .nsa-flash-err {
        background: rgba(255, 155, 155, 0.14);
        border: 1px solid #ff9b9b;
        color: #ff9b9b;
      }
      #${SECTION_ID} [data-nsa-count] { display: inline-block; min-width: 7.5ch; text-align: start; }
      #${SECTION_ID}::after, #${EXP_ID}::after { content: ''; display: block; height: 12px; } /* R123: the page itself now ends 66px above the screen bottom (chip, stamp and undo toast live in that strip), so only a small gap is left under the last row */
      #${SECTION_ID} .nsa-sup-find { position: relative; flex: 1 1 260px; max-width: 420px; }
      #${SECTION_ID} .nsa-sup-q { width: 100%; min-height: 44px; padding: 0 44px 0 14px; border-radius: 12px; border: 1.5px solid #8a96a3; background: #fff; color: #1d1d1f; font: 600 15px Cairo, sans-serif; box-sizing: border-box; }
      #${SECTION_ID} .nsa-sup-q::-webkit-search-cancel-button { display: none; }
      #${SECTION_ID} .nsa-sup-clr { position: absolute; inset-inline-end: 4px; top: 0; width: 44px; height: 44px; border: 0; background: transparent; color: #4a5560; font-size: 18px; cursor: pointer; }
      #${SECTION_ID} .nsa-noresult td { padding: 18px; text-align: center; color: #4a5560; font-weight: 700; }
      #${SECTION_ID} tr[hidden] { display: none; }
      #${SECTION_ID} .nsa-toolbar {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        margin-bottom: 12px;
      }
      #${SECTION_ID} .nsa-summary {
        display: flex;
        flex-wrap: wrap;
        gap: 12px;
        color: #aab1bb;
        font-size: 0.92rem;
      }
      #${SECTION_ID} .nsa-summary strong { color: #f1f3f5; }
      #${SECTION_ID} .nsa-table-wrap {
        overflow-x: auto;
        border: 1px solid #2a313a;
        border-radius: 8px;
        background: #0b0d10;
      }
      #${SECTION_ID} table {
        width: 100%;
        border-collapse: collapse;
        font-size: 0.92rem;
      }
      #${SECTION_ID} th,
      #${SECTION_ID} td {
        padding: 10px 12px;
        border-bottom: 1px solid #2a313a;
        text-align: start;
        vertical-align: middle;
      }
      #${SECTION_ID} th {
        color: #aab1bb;
        background: #14181d;
        font-weight: 600;
        white-space: nowrap;
      }
      #${SECTION_ID} tr:last-child td { border-bottom: none; }
      #${SECTION_ID} .nsa-actions {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }
      #${SECTION_ID} .nsa-sup-actions { align-items: center; gap: 8px; }
      #${SECTION_ID} .nsa-sup-actions > .btn, #${SECTION_ID} .nsa-sup-actions summary.btn { min-height: 44px; }
      #${SECTION_ID} .nsa-pay-primary { min-width: 96px; font-weight: 800; }
      #${SECTION_ID} .nsa-pay-primary[disabled] { opacity: 1; background: #2a3139 !important; color: #9aa6b2 !important; border: 1px dashed #66727f !important; cursor: not-allowed; }
      html[data-nova-theme=light] #${SECTION_ID} .nsa-pay-primary[disabled] { background: #e8ecf0 !important; color: #5b6773 !important; border-color: #8b97a4 !important; }
      #${SECTION_ID} .nsa-more { position: relative; }
      #${SECTION_ID} .nsa-more > summary { list-style: none; cursor: pointer; display: inline-flex; align-items: center; }
      #${SECTION_ID} .nsa-more > summary::-webkit-details-marker { display: none; }
      #${SECTION_ID} details.nsa-more:not([open]) > .nsa-more-menu { display: none !important; }
      #${SECTION_ID} .nsa-more-menu { position: fixed; inset: auto; left: 0; top: 0; z-index: 9000; max-width: calc(100vw - 16px); min-width: 190px; display: flex; flex-direction: column; gap: 6px; padding: 8px; border-radius: 12px; background: #fff; border: 1px solid #c5d0db; box-shadow: 0 10px 28px rgba(16,24,40,.22); }
      html[data-nova-theme=dark] #${SECTION_ID} .nsa-more-menu { background: #1b2027; border-color: #343b44; }
      #${SECTION_ID} .nsa-more-menu .btn { min-height: 44px; justify-content: flex-start; text-align: start; width: 100%; }
      #${SECTION_ID} .nsa-more-menu hr { margin: 2px 0; border: 0; border-top: 1px solid #d5dde6; }
      #${SECTION_ID} .nsa-more-menu .btn.nsa-danger { color: #b42318 !important; font-weight: 800; }
      html[data-nova-theme=dark] #${SECTION_ID} .nsa-more-menu .btn.nsa-danger { color: #ff8a80 !important; }
      #${SECTION_ID} .nsa-badge {
        display: inline-block;
        padding: 3px 8px;
        border-radius: 999px;
        font-size: 0.8rem;
        font-weight: 600;
        border: 1px solid #343b44;
      }
      #${SECTION_ID} .nsa-badge-draft { color: #f0d9a0; border-color: #f0d9a0; }
      #${SECTION_ID} .nsa-badge-approved { color: #79c9eb; border-color: #79c9eb; }
      #${SECTION_ID} .nsa-badge-paid { color: #9be8b0; border-color: #3a7d52; }
      #${SECTION_ID} .nsa-badge-rejected { color: #ff9b9b; border-color: #ff9b9b; }
      #${SECTION_ID} .nsa-ic { margin-inline-end: 6px; }
      #${SECTION_ID} .nsa-1l { display: block; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 100%; }
      #${SECTION_ID} [data-nsa-noact] { display: block; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
      #${SECTION_ID} .nsa-badge-voided { color: #6b7683; border-color: #9aa4b0; }
      #${SECTION_ID} tr[data-nsa-voided] td:not(:last-child) strong { text-decoration: line-through; }
      #${SECTION_ID} .nsa-muted { color: #aab1bb; font-size: 0.85rem; }
      #${SECTION_ID} details.nsa-testnames { display: inline-block; vertical-align: middle; }
      #${SECTION_ID} details.nsa-testnames > summary { display: inline-flex; align-items: center; min-height: 44px; padding: 0 10px; cursor: pointer; text-decoration: underline; list-style: none; }
      #${SECTION_ID} details.nsa-testnames > summary::-webkit-details-marker { display: none; }
      #${SECTION_ID} details.nsa-testnames > .nsa-tn-body { display: none; }
      #${SECTION_ID} details.nsa-testnames[open] > .nsa-tn-body { display: block; padding: 4px 10px 8px; }
      #${SECTION_ID} .nsa-tn-body > span { display: block; padding: 2px 0; }
      #${SECTION_ID} .nsa-empty {
        padding: 24px;
        text-align: center;
        color: #aab1bb;
      }
      #${SECTION_ID} .nsa-filters {
        display: flex;
        flex-wrap: wrap;
        gap: 6px;
      }
      #${SECTION_ID} .nsa-filter-btn {
        min-height: 44px;
        padding: 0 12px;
        border-radius: 8px;
        border: 1px solid #343b44;
        background: #0b0d10;
        color: #aab1bb;
        cursor: pointer;
        font-size: 0.85rem;
      }
      #${SECTION_ID} .nsa-filter-btn[aria-pressed="true"] {
        border-color: #79c9eb;
        color: #f1f3f5;
        background: #1d2730;
      }
      /* Dialog */
      #${DIALOG_HOST_ID} {
        position: fixed;
        inset: 0;
        z-index: 9999;
        background: rgba(0, 0, 0, 0.72);
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 16px;
      }
      #${DIALOG_HOST_ID} .nsa-dialog {
        background: #14181d;
        border: 1px solid #343b44;
        border-radius: 12px;
        color: #f1f3f5;
        width: 100%;
        max-width: 560px;
        max-height: 90vh;
        overflow-y: auto;
        padding: 18px;
      }
      #${DIALOG_HOST_ID} .nsa-dialog-wide { max-width: 780px; }
      #${DIALOG_HOST_ID} .nsa-dialog-head {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        border-bottom: 1px solid #2a313a;
        padding-bottom: 10px;
        margin-bottom: 14px;
      }
      #${DIALOG_HOST_ID} .nsa-dialog-head h3 { margin: 0; font-size: 1.08rem; }
      #${DIALOG_HOST_ID} .nsa-field { margin-bottom: 12px; }
      #${DIALOG_HOST_ID} .nsa-field label {
        display: block;
        margin-bottom: 5px;
        color: #aab1bb;
        font-size: 0.9rem;
      }
      #${DIALOG_HOST_ID} .nsa-field input,
      #${DIALOG_HOST_ID} .nsa-field select,
      #${DIALOG_HOST_ID} .nsa-field textarea {
        width: 100%;
        min-height: 44px;
        padding: 8px 10px;
        border-radius: 8px;
        border: 1px solid #343b44;
        background: #0b0d10;
        color: #f1f3f5;
        font-size: 0.95rem;
      }
      #${DIALOG_HOST_ID} .nsa-check {
        display: flex;
        align-items: center;
        gap: 8px;
        min-height: 44px;
        cursor: pointer;
        color: #f1f3f5;
      }
      #${DIALOG_HOST_ID} .nsa-check input { width: 20px; height: 20px; min-height: 20px; }
      #${DIALOG_HOST_ID} .nsa-dialog-err {
        color: #ff9b9b;
        background: rgba(255, 155, 155, 0.12);
        border: 1px solid #ff9b9b;
        border-radius: 8px;
        padding: 8px 10px;
        margin-bottom: 12px;
        font-size: 0.9rem;
      }
      #${DIALOG_HOST_ID} .nsa-dialog-foot {
        display: flex;
        justify-content: flex-end;
        gap: 8px;
        margin-top: 14px;
        flex-wrap: wrap;
      }
      #${DIALOG_HOST_ID} .nsa-why { flex: 1 1 auto; align-self: center; min-width: 140px; font: 700 14px/1.4 Cairo, sans-serif; color: #f0c674; }
      #${DIALOG_HOST_ID} .nsa-dialog-foot button[disabled] { opacity: 1; background: #2a3139 !important; color: #9aa6b2 !important; border: 1px dashed #66727f !important; cursor: not-allowed; }
      html[data-nova-theme=light] #${DIALOG_HOST_ID} .nsa-why { color: #8a4b00; }
      html[data-nova-theme=light] #${DIALOG_HOST_ID} .nsa-dialog-foot button[disabled] { background: #e8ecf0 !important; color: #5b6773 !important; border-color: #8b97a4 !important; }
      #${DIALOG_HOST_ID} .nsa-confirm-name { font-weight: 800; }
      #${DIALOG_HOST_ID} .btn-danger-solid { background: #b42318 !important; color: #fff !important; border: 1px solid #b42318 !important; font-weight: 800; }
      html[data-nova-theme=light] table[data-nsa-stmt-table] tr[data-nsa-fold-row] td { color: #44525f; } /* R133 (owner Nova 6): the folded-line explanations were faint grey on white (2.5:1) */
      html[data-nova-theme=light] #${DIALOG_HOST_ID} .nsa-fold-ctl { color: #3d4b58; }
      html body button.nsa-pay-primary[disabled]:not(#a#a#a#a#a#a) { color: #34424f !important; background: #e5e8ec !important; border: 1px dashed #5d6b79 !important; opacity: 1 !important; } /* R134 (owner Nova 4): the disabled «سداد» reads at 7:1 (it was 3:1) */
      html[data-nova-theme=dark] body button.nsa-pay-primary[disabled]:not(#a#a#a#a#a#a) { color: #c9d1da !important; background: #2a3139 !important; border-color: #8a97a4 !important; }
      table[data-nsa-stmt-table].nsa-folded tr[data-nsa-pair] { display: none; }
      table[data-nsa-stmt-table].nsa-unfolded tr[data-nsa-fold-row] { display: none; }
      table[data-nsa-stmt-table] tr[data-nsa-fold-row] td { color: #7a8794; font-size: 13px; text-align: center; background: rgba(127,140,155,.08); }
      #${DIALOG_HOST_ID} .nsa-fold-ctl { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; margin: 6px 0 8px; color: #9aa6b2; font: 600 13px Cairo, sans-serif; }
      #${DIALOG_HOST_ID} .nsa-fold-ctl button { min-height: 44px; flex: none; }
      #${SECTION_ID} .nsa-tchip { display: inline-block; margin-inline-start: 6px; padding: 1px 8px; border: 1px solid #c9a54a; border-radius: 999px; background: #fff7e6; color: #5c3b00; font: 700 12px/1.6 Cairo, sans-serif; }
      #${DIALOG_HOST_ID} .nsa-sess-ap { margin: 0 0 10px; padding: 8px 12px; border: 1px solid #c9a54a; border-radius: 10px; background: #fff7e6; color: #5c3b00; font: 700 14px/1.6 Cairo, sans-serif; } #${DIALOG_HOST_ID} .nsa-sess-ap small { font-weight: 600; }
      #${DIALOG_HOST_ID} .nsa-fold-ctl { box-sizing: border-box; max-width: 100%; padding-inline: 2px; overflow-wrap: anywhere; } /* R132: the explanation line never reaches (or passes) the edge of the window, at any width or zoom */
      #${DIALOG_HOST_ID} .nsa-fold-ctl [data-nsa-fold-txt] { flex: 1 1 260px; min-width: 0; }
      #${DIALOG_HOST_ID} .nsa-aging-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
        gap: 8px;
        margin-bottom: 12px;
      }
      #${DIALOG_HOST_ID} .nsa-aging-card {
        background: #0b0d10;
        border: 1px solid #2a313a;
        border-radius: 8px;
        padding: 8px 10px;
      }
      #${DIALOG_HOST_ID} .nsa-aging-card span { display: block; font-size: 0.8rem; color: #aab1bb; }
      #${DIALOG_HOST_ID} .nsa-aging-card strong { font-size: 0.95rem; }
      #${DIALOG_HOST_ID} .nsa-aging-card strong { color: #f1f3f5; } /* R133 (owner Nova 6): the numbers on the dark cards were dark blue on near-black */
      #${DIALOG_HOST_ID} .nsa-aging-card span { color: #c9d1da; }
      html[data-nova-theme=light] #${DIALOG_HOST_ID} .nsa-aging-card { background: #f3f6f9; border-color: #cfd8e1; }
      html[data-nova-theme=light] #${DIALOG_HOST_ID} .nsa-aging-card strong { color: #14202c; }
      html[data-nova-theme=light] #${DIALOG_HOST_ID} .nsa-aging-card span { color: #41505f; }
      #${DIALOG_HOST_ID} table {
        width: 100%;
        border-collapse: collapse;
        font-size: 0.88rem;
      }
      #${DIALOG_HOST_ID} th, #${DIALOG_HOST_ID} td {
        padding: 8px;
        border-bottom: 1px solid #2a313a;
        text-align: start;
      }
      #${PRINT_HOST_ID} { display: none; }
      @media print {
        body.nsa-printing > *:not(#${PRINT_HOST_ID}) { display: none !important; }
        body.nsa-printing #${PRINT_HOST_ID} {
          display: block !important;
          color: #000;
          background: #fff;
          padding: 16px;
          font-family: sans-serif;
        }
        body.nsa-printing #${PRINT_HOST_ID} table {
          width: 100%;
          border-collapse: collapse;
          margin-top: 12px;
        }
        body.nsa-printing #${PRINT_HOST_ID} th,
        body.nsa-printing #${PRINT_HOST_ID} td {
          border: 1px solid #333;
          padding: 6px 8px;
          text-align: start;
        }
      }
    `).split('#' + SECTION_ID).join(':is(#' + SECTION_ID + ',#' + EXP_ID + ')');
    document.head.appendChild(style);
  }

  /* ---- Accessible Dialog Helper ---- */
  function openDialog(opts) {
    closeDialog();
    const opener = document.activeElement;
    const dir = en() ? 'ltr' : 'rtl';
    const host = document.createElement('div');
    host.id = DIALOG_HOST_ID;
    host.setAttribute('dir', dir);

    const titleId = 'nsaDlgTitle-' + Date.now();
    const wideClass = opts.wide ? ' nsa-dialog-wide' : '';

    host.innerHTML = `
      <div class="nsa-dialog${wideClass}" role="dialog" aria-modal="true" aria-labelledby="${titleId}">
        <div class="nsa-dialog-head">
          <h3 id="${titleId}">${esc(opts.title)}</h3>
          <button type="button" class="btn btn-secondary" data-nsa-close aria-label="${esc(t('إغلاق', 'Close'))}">✕</button>
        </div>
        <div class="nsa-dialog-body">${opts.bodyHtml}</div>
      </div>
    `;

    document.body.appendChild(host);
    const dialogEl = host.querySelector('.nsa-dialog');

    const getFocusable = () =>
      Array.prototype.slice.call(
        dialogEl.querySelectorAll('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')
      );

    function onKeyDown(e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeDialog();
        return;
      }
      if (e.key === 'Tab') {
        const nodes = getFocusable();
        if (!nodes.length) return;
        const first = nodes[0];
        const last = nodes[nodes.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    }

    function onClick(e) {
      if (e.target === host || e.target.closest('[data-nsa-close]')) {
        closeDialog();
      }
    }

    document.addEventListener('keydown', onKeyDown);
    /* R122 (Nova 3): Esc is taken at the WINDOW capture phase, so a focused field or any other handler can never swallow it — every window of this screen closes the same way */
    const onEsc = (e) => { if (e.key !== 'Escape' || e.defaultPrevented || document.getElementById('novaSaleApproval')) return; if (!document.getElementById(DIALOG_HOST_ID)) return; e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); closeDialog(); };
    window.addEventListener('keydown', onEsc, true);
    host.addEventListener('click', onClick);

    activeDialogCleanup = () => {
      document.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keydown', onEsc, true);
      host.removeEventListener('click', onClick);
      if (host.parentNode) host.parentNode.removeChild(host);
      activeDialogCleanup = null;
      /* R123 (Nova 2): Esc / close gives the keyboard back to EXACTLY the control that opened the window — a row button goes back to that row's button (the «المزيد» menu items go back to that row's «المزيد»); when the screen was redrawn (after a payment) the same kind of control of the same row is found again, never the search field or the page body */
      const oAct = opener && opener.getAttribute ? opener.getAttribute('data-nsa-act') : null, oSid = opener && opener.getAttribute ? opener.getAttribute('data-sid') : null, oEid = opener && opener.getAttribute ? opener.getAttribute('data-eid') : null;
      const inMore = !!(opener && opener.closest && opener.closest('details.nsa-more'));
      const find = () => {
        const R = document.getElementById('novaPageView') || document;
        const q = (sel) => R.querySelector(sel + ':not([disabled])');
        const visible = (el) => el && el.getClientRects().length ? el : null;
        if (inMore && oSid) { const b = R.querySelector('[data-sid="' + oSid + '"]'); const row = b && b.closest('tr'); const sm = row && row.querySelector('details.nsa-more > summary'); if (visible(sm)) return sm; }
        if (opener && document.contains(opener) && visible(opener)) return opener;
        /* R126 (Nova 1): never fall back to ANOTHER row's button of the same kind (it could be «إلغاء المصروف» / «حذف») — only the same row's, else the section's own «إضافة» */
        return (oAct && oSid && visible(q('[data-nsa-act="' + oAct + '"][data-sid="' + oSid + '"]'))) || (oAct && oEid && visible(q('[data-nsa-act="' + oAct + '"][data-eid="' + oEid + '"]'))) || visible(q('[data-nsa-act="addexp"]')) || visible(document.querySelector('#novaPageView .nsa-title'));
      };
      const give = () => { if (window.__nxUndoFocusUntil > Date.now()) return true; const el = find(); if (el) { if (/^H\d$/.test(el.tagName)) el.setAttribute('tabindex', '-1'); try { el.focus({ preventScroll: true }); } catch (e) { el.focus(); } return true; } return false; };
      give();
      setTimeout(() => { const ae = document.activeElement; if (ae && ae !== document.body && document.contains(ae) && ae.getClientRects().length && !/^(nsaSupSearch)$/.test(ae.id || '')) return; give(); }, 80);
    };

    const focusables = getFocusable();
    const firstInput = dialogEl.querySelector('input, select, textarea');
    if (firstInput) firstInput.focus();
    else if (focusables[0]) focusables[0].focus();

    if (typeof opts.onMount === 'function') {
      opts.onMount(dialogEl, closeDialog);
    }
  }

  function closeDialog() {
    if (activeDialogCleanup) activeDialogCleanup();
  }

  function showDialogErr(dialogEl, msg) {
    let box = dialogEl.querySelector('.nsa-dialog-err');
    if (!box) {
      box = document.createElement('div');
      box.className = 'nsa-dialog-err';
      box.setAttribute('role', 'alert');
      const body = dialogEl.querySelector('.nsa-dialog-body');
      body.insertBefore(box, body.firstChild);
    }
    box.textContent = msg;
  }

  /* ---- Supplier Dialogs ---- */
  function openInvoiceDialog(supplier) {
    const acct = getAcct();
    if (!acct) return;
    openDialog({
      title: t('إضافة فاتورة شراء — ', 'Add Purchase Invoice — ') + supplier.name,
      bodyHtml: `
        <form data-nsa-form>
          <div class="nsa-field">
            <label for="nsaInvAmt">${esc(t('مبلغ الفاتورة (ج.م)', 'Invoice Amount (EGP)'))}</label>
            <input id="nsaInvAmt" name="amount" type="number" step="0.01" min="0.01" required />
          </div>
          <div class="nsa-field">
            <label for="nsaInvRef">${esc(t('رقم الفاتورة / المرجع', 'Invoice / Reference #'))}</label>
            <input id="nsaInvRef" name="ref" type="text" placeholder="${esc(t('مثال: INV-1024', 'e.g. INV-1024'))}" />
          </div>
          <div class="nsa-dialog-foot">
            <button type="button" class="btn btn-secondary" data-nsa-close>${esc(t('إلغاء', 'Cancel'))}</button>
            <button type="submit" class="btn btn-primary">${esc(t('حفظ الفاتورة', 'Save Invoice'))}</button>
          </div>
        </form>
      `,
      onMount: (dlg, close) => {
        dlg.querySelector('[data-nsa-form]').addEventListener('submit', (e) => {
          e.preventDefault();
          const amt = parseAmount(dlg.querySelector('#nsaInvAmt').value);
          if (isNaN(amt)) {
            showDialogErr(dlg, ERR_LABELS['bad-amount']());
            return;
          }
          const ref = dlg.querySelector('#nsaInvRef').value.trim();
          const id = ref || genId('inv');
          try {
            acct.addInvoice({ id: id, supplierId: String(supplier.id), amount: amt, ref: ref || id });
            state.flash = { kind: 'ok', text: t('اتسجلت فاتورة الشراء بنجاح.', 'Purchase invoice recorded.') };
            close();
            renderSection();
          } catch (err) {
            showDialogErr(dlg, errMsg(err));
          }
        });
      }
    });
  }

  /* R119 (Nova 2): ONE source of truth for a supplier's balance — the one the row shows. While test records are hidden the row counts only the real invoices, so the payment window, the toast, the log and the undo text read that same view and a payment is allocated only to the invoices on screen (never to a hidden test invoice). */
  function viewNow() {
    const acct = getAcct(), provider = getProvider();
    if (!acct) return null;
    let tv = null;
    try {
      const L = provider && typeof provider.suppliers === 'function' ? provider.suppliers() || [] : [];
      const isT = (x) => /test|تجريب|[اإأآ]ختبار/i.test(x.name);
      tv = testView((sid) => L.some((x) => String(x.id) === String(sid) && isT(x))); /* R133 (owner Nova 4): test invoices never move a real supplier's balance, whatever the show-test switch says */
    } catch (e) { tv = null; }
    return { acct: tv ? tv.acct : acct, skip: tv ? Array.from(tv.bi) : [] };
  }
  function openPaymentDialog(supplier) {
    const acct = getAcct();
    const provider = getProvider();
    if (!acct) return;
    const vw0 = viewNow();
    const bal = vw0.acct.balance(String(supplier.id));
    openDialog({
      title: t('سداد لمورد — ', 'Pay Supplier — ') + supplier.name,
      bodyHtml: `
        <p class="nsa-muted" style="margin-top:0">${esc(t('الرصيد المستحق حالياً:', 'Current balance owed:'))} <strong>${esc(fmtMoney(bal))}</strong></p>
        ${sessApHtml()}
        <form data-nsa-form>
          <div class="nsa-field">
            <label for="nsaPayAmt">${esc(t('مبلغ السداد (ج.م)', 'Payment Amount (EGP)'))}</label>
            <input id="nsaPayAmt" name="amount" type="number" step="0.01" min="0.01" max="${esc(bal > 0 ? bal : '')}" value="${esc(bal > 0 ? bal : '')}" required />
          </div>
          <div class="nsa-field">
            <label for="nsaPayRef">${esc(t('رقم الإيصال / المرجع', 'Receipt / Reference #'))}</label>
            <input id="nsaPayRef" name="ref" type="text" placeholder="${esc(t('اختياري', 'Optional'))}" />
          </div>
          <label class="nsa-check">
            <input id="nsaPayCash" type="checkbox" checked />
            <span>${esc(t('خصم المبلغ من الدرج (صرف نقدي)', 'Deduct from cash drawer'))}</span>
          </label>
          <div class="nsa-dialog-foot">
            <button type="button" class="btn btn-secondary" data-nsa-close>${esc(t('إلغاء', 'Cancel'))}</button>
            <button type="submit" class="btn btn-primary">${esc(t('تأكيد السداد', 'Confirm Payment'))}</button>
          </div>
        </form>
      `,
      onMount: (dlg, close) => {
        // AUDIT-03 review: no double submit; the drawer step can never cause a duplicate payment on retry
        const form = dlg.querySelector('[data-nsa-form]');
        const submitBtn = form.querySelector('button[type="submit"]');
        let submitting = false;
        form.addEventListener('submit', (e) => {
          e.preventDefault();
          if (submitting) return;
          const amt = parseAmount(dlg.querySelector('#nsaPayAmt').value);
          if (isNaN(amt) || !(amt > 0)) {
            showDialogErr(dlg, ERR_LABELS['bad-amount']());
            return;
          }
          const ref = dlg.querySelector('#nsaPayRef').value.trim();
          const fromCash = dlg.querySelector('#nsaPayCash').checked;
          if (fromCash && (!provider || typeof provider.cashOut !== 'function')) {
            showDialogErr(dlg, t('مش قادر أخصم من الدرج دلوقتي.', 'Cannot deduct from the cash drawer right now.'));
            return;
          }
          const id = ref || genId('pay');
          submitting = true;
          if (submitBtn) submitBtn.disabled = true;
          try {
            acct.pay({ id: id, supplierId: String(supplier.id), amount: amt, ref: ref || id, skipInvoices: viewNow().skip });
          } catch (err) {
            submitting = false;
            if (submitBtn) submitBtn.disabled = false;
            showDialogErr(dlg, errMsg(err));
            return;
          }
          let cashId = null;
          if (fromCash) {
            try {
              window.novaCashOut && (window.novaCashOut.lastId = null);
              provider.cashOut(amt, t('سداد مورد: ', 'Supplier payment: ') + supplier.name + (ref ? ' (' + ref + ')' : ''), 'supplier');
              cashId = cashLast();
            } catch (err) {
              state.flash = { kind: 'err', text: t('اتسجل السداد بس الخصم من الدرج فشل — ما تعيدش السداد، راجع الدرج.', 'Payment recorded but the drawer deduction failed — do not pay again; check the drawer.') };
              close();
              renderSection();
              return;
            }
          }
          state.flash = null;
          close();
          renderSection();
          const U = accUndo();
          if (U) {
            U.log('spay', { item: t('سداد للمورد ', 'Payment to supplier ') + supplier.name + (ref ? ' (' + ref + ')' : ''), amount: amt, chg: t('المتبقي ', 'Remaining ') + fmtMoney(viewNow().acct.balance(String(supplier.id))) + t(' · الطريقة: ', ' · method: ') + (fromCash ? t('نقدي من الدرج', 'cash from the drawer') : t('بدون خصم من الدرج (تحويل/شيك)', 'no drawer deduction (transfer / cheque)')) });
            U.push({
              focus: '[data-nsa-act="pay"][data-sid="' + String(supplier.id).replace(/"/g, '') + '"]',
              text: t('تم سداد ', 'Paid ') + fmtMoney(amt) + t(' للمورد ', ' to supplier ') + supplier.name + t(' — المتبقي ', ' — remaining ') + fmtMoney(viewNow().acct.balance(String(supplier.id))),
              undo: () => {
                acct.reverse(id, t('تراجع من شاشة الحسابات', 'Undone from the accounts screen'));
                if (cashId) cashRemove(cashId);
                renderSection();
                return { text: t('اتراجع عن سداد ', 'Undone: payment of ') + fmtMoney(amt) + t(' للمورد ', ' to supplier ') + supplier.name + t(' — الرصيد رجع ', ' — the balance is back to ') + fmtMoney(viewNow().acct.balance(String(supplier.id))), log: { kind: 'spayundo', item: t('تراجع عن سداد للمورد ', 'Undo payment to supplier ') + supplier.name, amount: amt, chg: t('الرصيد رجع ', 'Balance back to ') + fmtMoney(viewNow().acct.balance(String(supplier.id))) } };
              }
            });
          } else { state.flash = { kind: 'ok', text: t('اتسجل السداد بنجاح.', 'Supplier payment recorded.') }; renderSection(); }
        });
      }
    });
  }

  function openStatementDialog(supplier) {
    const hv = state.view, acct = hv ? hv.acct : getAcct();
    if (!acct) return;
    const sid = String(supplier.id);
    const bal = acct.balance(sid);
    const aging = acct.aging(sid);
    const raw = readRawLedger();
    const moves = (raw.moves || []).filter((m) => m.supplierId === sid && !(hv && (hv.bi.has(m.id) || (m.type === 'reversal' && hv.bi.has(m.target))))).sort((a, b) => (a.at || 0) - (b.at || 0));

    /* R123 (Nova 7): ONE rule for the running balance — each row moves it by exactly what it did to the open invoices; a reversal gives back what its target had taken, so the last row always equals the header balance (acct.balance) */
    const byId = {}; moves.forEach((m) => { byId[m.id] = m; });
    /* R130 (Nova A): a machine id (pay-…, rev-…) is never shown — a row is named by its kind and its number in this statement */
    const ordN = {}, hum = {}; moves.forEach((m) => { ordN[m.type] = (ordN[m.type] || 0) + 1; hum[m.id] = ordN[m.type]; });
    const kindN = (m) => (m.type === 'payment' ? t('سداد', 'Payment') : m.type === 'credit' ? t('مرتجع للمورد', 'Supplier return') : m.type === 'reversal' ? t('عكس', 'Reversal') : t('فاتورة شراء', 'Invoice'));
    const humRef = (m) => (rawRef(m.ref || m.id) ? kindN(m) + t(' رقم ', ' #') + hum[m.id] : (m.ref || m.id));
    const effect = (m) => {
      const amt = (m.cents || 0) / 100;
      if (m.type === 'invoice') return amt;
      if (m.type === 'payment') return -(amt + (m.allocations || []).reduce((q, a) => q + (a.discount || 0), 0) / 100);
      if (m.type === 'credit') return -(amt - (m.leftover || 0) / 100);
      return 0;
    };
    /* R131 (Nova 2): a payment that was reversed and its reversal cancel each other (net 0 on the balance). The statement folds such pairs by default — one summary row — and a button shows them again; nothing is deleted or changed in the ledger, and the balance is the same in both views. */
    const pairIds = new Set(); const foldGroups = {};
    moves.forEach((m) => { const tg = m.type === 'reversal' ? byId[m.target] : null; if (tg && tg.type !== 'reversal' && !pairIds.has(tg.id)) { pairIds.add(tg.id); pairIds.add(m.id); const k = tg.type + '|' + (tg.cents || 0); (foldGroups[k] = foldGroups[k] || { type: tg.type, cents: tg.cents || 0, n: 0 }).n++; } });
    const foldN = Object.keys(foldGroups).reduce((q, k) => q + foldGroups[k].n, 0);
    const foldFirst = foldN ? moves.find((m) => pairIds.has(m.id)).id : null;
    const foldSummary = () => foldN + t(foldN === 1 ? ' حركة معكوسة (هي وعكسها) مطوية — ' : ' حركات معكوسة (كل حركة وعكسها) مطوية — ', foldN === 1 ? ' reversed transaction (it and its reversal) folded — ' : ' reversed transactions (each with its reversal) folded — ')
      + Object.keys(foldGroups).map((k) => { const g = foldGroups[k]; return (g.type === 'payment' ? t('سداد', 'Payment') : g.type === 'credit' ? t('مرتجع للمورد', 'Supplier return') : t('فاتورة شراء', 'Invoice')) + ' ' + fmtMoney(g.cents / 100) + ' × ' + g.n; }).join(' · ') + t(' — صافي الأثر على الرصيد ', ' — net effect on the balance ') + fmtMoney(0);
    let running = 0, runningC = 0, lastRun = 0;
    const rowsHtml = moves.length
      ? moves
          .map((m) => {
            const amt = (m.cents || 0) / 100;
            let typeLabel = m.type, delta = 0, inCol = '—', outCol = '—', note = '';
            if (m.type === 'invoice') { typeLabel = t('فاتورة شراء', 'Invoice'); delta = amt; inCol = fmtMoney(amt); }
            else if (m.type === 'payment') { typeLabel = t('سداد', 'Payment'); delta = effect(m); outCol = fmtMoney(amt); }
            else if (m.type === 'credit') { typeLabel = t('مرتجع للمورد', 'Supplier return'); delta = effect(m); outCol = fmtMoney(amt); if (m.leftover) note = t(' (منه ' + fmtMoney(m.leftover / 100) + ' رصيد دائن للمورد)', ' (' + fmtMoney(m.leftover / 100) + ' stays as supplier credit)'); }
            else if (m.type === 'reversal') {
              const tg = byId[m.target]; delta = tg ? -effect(tg) : 0;
              typeLabel = t('عكس حركة', 'Reversal') + (tg ? ' — ' + kindN(tg) + (rawRef(tg.ref || tg.id) ? t(' رقم ', ' #') + hum[tg.id] : ' ' + (tg.ref || tg.id)) : '');
              if (delta > 0) inCol = fmtMoney(delta); else if (delta < 0) outCol = fmtMoney(-delta);
            }
            running = Math.round((running + delta) * 100) / 100; lastRun = running;
            const folded = pairIds.has(m.id); if (!folded) runningC = Math.round((runningC + delta) * 100) / 100;
            const foldRow = m.id === foldFirst ? `<tr data-nsa-fold-row class="nsa-fold-row"><td colspan="6">${esc('⋯ ' + foldN + t(' حركات معكوسة مطوية (صافي 0.00) — الزر فوق بيظهرها', ' reversed transactions folded (net 0.00) — the button above shows them'))}</td></tr>` : '';
            return foldRow + `
              <tr data-nsa-stmt-row${folded ? ' data-nsa-pair="1"' : ''}>
                <td>${esc(fmtDate(m.at))}</td>
                <td>${esc(typeLabel)}${esc(note)}</td>
                <td>${esc(humRef(m))}</td>
                <td>${esc(inCol)}</td>
                <td>${esc(outCol)}</td>
                <td data-nsa-run="${folded ? running : runningC}" data-nsa-run-c="${folded ? '' : runningC}" data-nsa-run-f="${running}">${esc(fmtMoney(folded ? running : runningC))}</td>
              </tr>
            `;
          })
          .join('')
      : `<tr><td colspan="6" style="text-align:center;color:#aab1bb">${esc(t('مفيش حركات متسجلة للمورد ده لسه.', 'No transactions yet for this supplier.'))}</td></tr>`;
    const stmtOk = Math.abs(lastRun - bal) < 0.005 || !moves.length;

    const tableHtml = `
      <table data-nsa-stmt-table class="${foldN ? 'nsa-folded' : ''}">
        <thead>
          <tr>
            <th>${esc(t('التاريخ', 'Date'))}</th>
            <th>${esc(t('النوع', 'Type'))}</th>
            <th>${esc(t('المرجع', 'Ref'))}</th>
            <th>${esc(t('فواتير (+)', 'Invoices (+)'))}</th>
            <th>${esc(t('سداد (-)', 'Payments (-)'))}</th>
            <th>${esc(t('الرصيد', 'Balance'))}</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    `;

    openDialog({
      title: t('كشف حساب مورد — ', 'Supplier Statement — ') + supplier.name,
      wide: true,
      bodyHtml: `
        <div class="nsa-aging-grid">
          <div class="nsa-aging-card"><span>${esc(t('الرصيد الحالي', 'Current Balance'))}</span><strong>${esc(fmtMoney(bal))}</strong></div>
          <div class="nsa-aging-card"><span>${esc(t('جاري', 'Current'))}</span><strong>${esc(fmtMoney(aging.current))}</strong></div>
          <div class="nsa-aging-card"><span>${esc(t('متأخر 1-30 يوم', '1-30 Days'))}</span><strong>${esc(fmtMoney(aging.d1_30))}</strong></div>
          <div class="nsa-aging-card"><span>${esc(t('متأخر 31-60 يوم', '31-60 Days'))}</span><strong>${esc(fmtMoney(aging.d31_60))}</strong></div>
          <div class="nsa-aging-card"><span>${esc(t('متأخر +60 يوم', '60+ Days'))}</span><strong>${esc(fmtMoney(aging.d61_plus))}</strong></div>
        </div>
        ${foldN ? `<p class="nsa-fold-ctl" data-nsa-fold-ctl><span data-nsa-fold-txt>${esc(foldSummary())}</span> <button type="button" class="btn btn-secondary" data-nsa-fold-toggle aria-pressed="false">${esc(t('إظهار الحركات المعكوسة', 'Show reversed transactions'))} (${foldN * 2})</button></p>` : ''}
        ${tableHtml}
        <p class="nsa-muted" data-nsa-stmt-sum data-nsa-stmt-ok="${stmtOk ? 1 : 0}">${esc(t('آخر رصيد في الكشف', 'Last balance in the statement'))} ${esc(fmtMoney(lastRun))} ${stmtOk ? '= ' + esc(t('الرصيد الحالي', 'Current Balance')) : '≠ ' + esc(t('الرصيد الحالي (راجع الحركات)', 'Current Balance (check the movements)'))} ${esc(fmtMoney(bal))}</p>
        <div class="nsa-dialog-foot">
          <button type="button" class="btn btn-secondary" data-nsa-close>${esc(t('إغلاق', 'Close'))}</button>
          <button type="button" class="btn btn-primary" data-nsa-print>${esc(t('طباعة كشف الحساب', 'Print Statement'))}</button>
        </div>
      `,
      onMount: (dlg) => {
        const tbl = dlg.querySelector('[data-nsa-stmt-table]');
        const setFold = (show) => {
          if (!tbl || !foldN) return;
          tbl.classList.toggle('nsa-folded', !show); tbl.classList.toggle('nsa-unfolded', show);
          tbl.querySelectorAll('[data-nsa-stmt-row]').forEach((tr) => { const td = tr.querySelector('[data-nsa-run]'); const v = show ? td.getAttribute('data-nsa-run-f') : (td.getAttribute('data-nsa-run-c') || td.getAttribute('data-nsa-run-f')); td.setAttribute('data-nsa-run', v); td.textContent = fmtMoney(Number(v)); });
          const b = dlg.querySelector('[data-nsa-fold-toggle]'); if (b) { b.setAttribute('aria-pressed', show ? 'true' : 'false'); b.textContent = (show ? t('طيّ الحركات المعكوسة', 'Fold reversed transactions') : t('إظهار الحركات المعكوسة', 'Show reversed transactions')) + ' (' + foldN * 2 + ')'; }
        };
        const tb = dlg.querySelector('[data-nsa-fold-toggle]');
        if (tb) tb.addEventListener('click', () => setFold(tb.getAttribute('aria-pressed') !== 'true'));
        setFold(false);
        dlg.querySelector('[data-nsa-print]').addEventListener('click', () => {
          const shown = !!tbl && tbl.classList.contains('nsa-unfolded');
          printStatement(supplier.name, bal, shown || !foldN ? tbl.outerHTML : tbl.outerHTML + `<p>${esc(foldSummary())}</p>`);
        });
      }
    });
  }

  function printStatement(supplierName, balance, tableHtml) {
    let host = document.getElementById(PRINT_HOST_ID);
    if (!host) {
      host = document.createElement('div');
      host.id = PRINT_HOST_ID;
      document.body.appendChild(host);
    }
    host.setAttribute('dir', en() ? 'ltr' : 'rtl');
    host.innerHTML = `
      <h2>${esc(t('كشف حساب مورد — ', 'Supplier Statement — ') + supplierName)}</h2>
      <p>${esc(t('تاريخ الطباعة: ', 'Printed: ') + fmtDate(Date.now()))} | ${esc(t('الرصيد المستحق: ', 'Balance Owed: ') + fmtMoney(balance))}</p>
      ${tableHtml}
    `;
    document.body.classList.add('nsa-printing');
    const cleanup = () => {
      document.body.classList.remove('nsa-printing');
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    window.print();
    setTimeout(cleanup, 1500);
  }

  /* ---- Add / rename supplier (Gemini follow-up, reviewed) ---- */
  function normalizeName(name) {
    return String(name == null ? '' : name).trim().toLowerCase();
  }

  function hasDuplicateSupplierName(provider, name, excludeId) {
    const target = normalizeName(name);
    if (!target) return false;
    const list = provider && typeof provider.suppliers === 'function' ? provider.suppliers() || [] : [];
    return list.some((s) => s && String(s.id) !== String(excludeId || '') && normalizeName(s.name) === target);
  }

  function openAddSupplierDialog() {
    const provider = getProvider();
    if (!provider || typeof provider.addSupplier !== 'function') {
      state.flash = { kind: 'err', text: t('إضافة الموردين مش متفعّلة في النظام حالياً.', 'Adding suppliers is not available.') };
      renderSection();
      return;
    }

    openDialog({
      title: t('إضافة مورد جديد', 'Add New Supplier'),
      bodyHtml: `
        <form data-nsa-form>
          <div class="nsa-field">
            <label for="nsaSupName">${esc(t('اسم المورد', 'Supplier Name'))}</label>
            <input id="nsaSupName" type="text" required placeholder="${esc(t('مثال: شركة المتحدة للأدوية', 'e.g. United Pharma'))}" />
          </div>
          <div class="nsa-field">
            <label for="nsaSupPhone">${esc(t('رقم التليفون (اختياري)', 'Phone (optional)'))}</label>
            <input id="nsaSupPhone" type="tel" placeholder="${esc(t('مثال: 01012345678', 'e.g. 01012345678'))}" />
          </div>
          <div class="nsa-dialog-foot">
            <button type="button" class="btn btn-secondary" data-nsa-close>${esc(t('إلغاء', 'Cancel'))}</button>
            <button type="submit" class="btn btn-primary">${esc(t('حفظ المورد', 'Save Supplier'))}</button>
          </div>
        </form>
      `,
      onMount: (dlg, close) => {
        dlg.querySelector('[data-nsa-form]').addEventListener('submit', (e) => {
          e.preventDefault();
          const name = dlg.querySelector('#nsaSupName').value.trim();
          const phone = dlg.querySelector('#nsaSupPhone').value.trim();
          if (!name) {
            showDialogErr(dlg, t('لازم تكتب اسم المورد.', 'Supplier name is required.'));
            return;
          }
          if (hasDuplicateSupplierName(provider, name)) {
            showDialogErr(dlg, t('في مورد متسجل بنفس الاسم ده قبل كده.', 'A supplier with this name already exists.'));
            return;
          }
          try {
            const created = provider.addSupplier({ name: name, phone: phone || undefined });
            const acct = getAcct();
            if (acct && created && created.id) {
              acct.setSupplier(String(created.id), { name: String(created.name || name) });
            }
            state.flash = { kind: 'ok', text: t('اتضاف المورد بنجاح.', 'Supplier added.') };
            close();
            renderSection();
          } catch (err) {
            showDialogErr(dlg, errMsg(err));
          }
        });
      }
    });
  }

  function handleReconcileSupplier(sup) { /* R94: the balance is rebuilt from the supplier's REAL invoices (cancelled ones out) with a fresh approval from another person; matching already → says so, no change */
    const K = window.novaR90;
    if (!K || typeof K.reconcileSupplier !== 'function') {
      state.flash = { kind: 'err', text: t('مطابقة الرصيد مش متفعّلة حالياً.', 'Reconcile is not available.') };
      renderSection();
      return;
    }
    Promise.resolve(K.reconcileSupplier({ id: String(sup.id), name: sup.name })).then((r) => {
      state.flash = { kind: r && r.ok ? 'ok' : 'err', text: (r && r.msg) || t('الرصيد ما اتغيرش.', 'Not changed.') };
      renderSection();
    }).catch(() => {
      state.flash = { kind: 'err', text: t('حصل خطأ، الرصيد ما اتغيرش.', 'Error — the balance was not changed.') };
      renderSection();
    });
  }

  function handleRemoveSupplier(sup) { /* R93: a zero-balance supplier with no invoices / orders is removed with a fresh approval from another person (logged); any other supplier stays and the reason is shown */
    const K = window.novaR90;
    if (!K || typeof K.removeSupplier !== 'function') {
      state.flash = { kind: 'err', text: t('حذف المورد مش متفعّل حالياً.', 'Removing suppliers is not available.') };
      renderSection();
      return;
    }
    Promise.resolve(K.removeSupplier({ id: String(sup.id), name: sup.name })).then((r) => {
      state.flash = { kind: r && r.ok ? 'ok' : 'err', text: (r && r.msg) || t('المورد ما اتشالش.', 'Supplier not removed.') };
      renderSection();
    }).catch(() => {
      state.flash = { kind: 'err', text: t('حصل خطأ، المورد ما اتشالش.', 'Error — the supplier was not removed.') };
      renderSection();
    });
  }

  function openRenameSupplierDialog(supplier) {
    const provider = getProvider();
    if (!provider || typeof provider.renameSupplier !== 'function') {
      state.flash = { kind: 'err', text: t('تعديل اسم المورد مش متفعّل حالياً.', 'Renaming suppliers is not available.') };
      renderSection();
      return;
    }

    openDialog({
      title: t('تعديل اسم المورد', 'Rename Supplier'),
      bodyHtml: `
        <form data-nsa-form>
          <div class="nsa-field">
            <label for="nsaRenameSup">${esc(t('الاسم الجديد', 'New Name'))}</label>
            <input id="nsaRenameSup" type="text" required value="${esc(supplier.name)}" />
          </div>
          <div class="nsa-dialog-foot">
            <button type="button" class="btn btn-secondary" data-nsa-close>${esc(t('إلغاء', 'Cancel'))}</button>
            <button type="submit" class="btn btn-primary">${esc(t('حفظ الاسم', 'Save Name'))}</button>
          </div>
        </form>
      `,
      onMount: (dlg, close) => {
        dlg.querySelector('[data-nsa-form]').addEventListener('submit', (e) => {
          e.preventDefault();
          const newName = dlg.querySelector('#nsaRenameSup').value.trim();
          if (!newName) {
            showDialogErr(dlg, t('لازم تكتب اسم المورد.', 'Supplier name is required.'));
            return;
          }
          if (hasDuplicateSupplierName(provider, newName, supplier.id)) {
            showDialogErr(dlg, t('في مورد تاني متسجل بنفس الاسم ده.', 'Another supplier already has this name.'));
            return;
          }
          try {
            provider.renameSupplier(String(supplier.id), newName);
            state.flash = { kind: 'ok', text: t('اتعدّل اسم المورد بنجاح.', 'Supplier renamed.') };
            close();
            renderSection();
          } catch (err) {
            showDialogErr(dlg, errMsg(err));
          }
        });
      }
    });
  }

  /* ---- Expense Dialogs ---- */
  function openAddExpenseDialog() {
    const acct = getAcct();
    const provider = getProvider();
    if (!acct) return;
    /* R220 3: with the shift closed the refusal comes at the «+ إضافة مصروف» press itself — no dialog opens, nothing is recorded */
    { const shut = drawerShut(); if (shut) { state.flash = { kind: 'err', text: shut }; renderSection(); try { if (typeof window.novaToast === 'function') window.novaToast(shut, 'error'); } catch (e) { /* the flash line stays */ } return; } } /* R221: the refusal also shows where the press happened */
    const user = (provider && typeof provider.currentUser === 'function' ? provider.currentUser() : null) || (provider && typeof provider.deviceOwner === 'function' ? provider.deviceOwner() : null);
    if (!user || !user.id) {
      state.flash = { kind: 'err', text: ERR_LABELS['missing-user']() };
      renderSection();
      return;
    }
    const quickMax = typeof acct.addQuickExpense === 'function' ? acct.QUICK_MAX || 200 : 0;

    const catOptions = CATEGORIES.map((c) => `<option value="${esc(c)}">${esc(CAT_LABELS[c]())}</option>`).join('');

    openDialog({
      title: t('مصروف من الدرج', 'Drawer expense'),
      bodyHtml: `
        <form data-nsa-form>
          <div class="nsa-field">
            <label for="nsaExpAmt">${esc(t('المبلغ (ج.م)', 'Amount (EGP)'))}</label>
            <input id="nsaExpAmt" type="number" step="0.01" min="0.01" required />
            <div class="nsa-muted" id="nsaExpHint" style="font-size:12px;margin-top:4px">${esc(quickMax ? t('لحد ' + quickMax + ' ج.م بيتصرف من الدرج على طول. أكتر من كده محتاج اعتماد مدير.', 'Up to ' + quickMax + ' EGP is paid from the drawer at once. More needs a manager approval.') : '')}</div>
          </div>
          <div class="nsa-field">
            <label for="nsaExpCat">${esc(t('البند', 'Category'))}</label>
            <select id="nsaExpCat" required>${catOptions}</select>
          </div>
          <div class="nsa-field">
            <label for="nsaExpDoc">${esc(t('السبب / رقم الإيصال', 'Reason / receipt ref'))}</label>
            <input id="nsaExpDoc" type="text" required placeholder="${esc(t('مثال: إيصال كهرباء 441', 'e.g. Receipt #441'))}" />
          </div>
          <div class="nsa-field">
            <label for="nsaExpNote">${esc(t('ملاحظة (اختياري)', 'Note (optional)'))}</label>
            <input id="nsaExpNote" type="text" />
          </div>
          <div class="nsa-dialog-foot">
            <span class="nsa-why" id="nsaExpWhy" role="status" aria-live="polite"></span>
            <button type="button" class="btn btn-secondary" data-nsa-close>${esc(t('إلغاء', 'Cancel'))}</button>
            <button type="submit" class="btn btn-primary" id="nsaExpGo" disabled>${esc(t('اصرف من الدرج', 'Pay from the drawer'))}</button>
          </div>
        </form>
      `,
      onMount: (dlg, close) => {
        const amtEl = dlg.querySelector('#nsaExpAmt'), goEl = dlg.querySelector('#nsaExpGo');
        const docEl = dlg.querySelector('#nsaExpDoc'), whyEl = dlg.querySelector('#nsaExpWhy');
        const syncGo = () => { const a = parseAmount(amtEl.value); goEl.textContent = !quickMax || (!isNaN(a) && a > quickMax) ? t('تسجيل للاعتماد', 'Submit for Approval') : t('اصرف من الدرج', 'Pay from the drawer');
          /* R118 (Nova): the confirm button is disabled until the entry is valid, with the reason beside it — not an error after the press */
          const why = isNaN(a) || !(a > 0) ? t('اكتب المبلغ', 'Enter the amount') : !String(docEl.value || '').trim() ? t('اكتب السبب أو رقم الإيصال', 'Enter the reason or receipt number') : '';
          goEl.disabled = !!why; goEl.setAttribute('aria-disabled', why ? 'true' : 'false'); if (whyEl) whyEl.textContent = why; };
        amtEl.addEventListener('input', syncGo); docEl.addEventListener('input', syncGo); syncGo();
        dlg.querySelector('[data-nsa-form]').addEventListener('submit', (e) => {
          e.preventDefault();
          const amt = parseAmount(dlg.querySelector('#nsaExpAmt').value);
          if (isNaN(amt)) {
            showDialogErr(dlg, ERR_LABELS['bad-amount']());
            return;
          }
          const cat = dlg.querySelector('#nsaExpCat').value;
          const doc = dlg.querySelector('#nsaExpDoc').value.trim();
          const note = dlg.querySelector('#nsaExpNote').value.trim();
          if (quickMax && amt <= quickMax) {
            const shut = drawerShut(); if (shut) { showDialogErr(dlg, shut); return; } /* R219 2: refused BEFORE anything is recorded */
            // one step: record + approve (same person, logged) + pay from the drawer
            let id = '';
            try {
              id = acct.addQuickExpense({ id: genId('exp'), amount: amt, category: cat, document: doc, createdBy: String(user.id), note: note });
            } catch (err) { showDialogErr(dlg, errMsg(err)); return; }
            close();
            const x = acct.expenses().find((v) => v.id === id);
            if (x) handlePayExpense(x); else renderSection();
            return;
          }
          if (!(provider && typeof provider.currentUser === 'function' && provider.currentUser())) { showDialogErr(dlg, ERR_LABELS['missing-user']()); return; }
          try {
            const newId = genId('exp');
            acct.addExpense({
              id: newId,
              amount: amt,
              category: cat,
              document: doc,
              createdBy: String(user.id),
              note: note
            });
            state.flash = { kind: 'ok', text: t('اتسجل المصروف ومستني اعتماد مدير.', 'Expense submitted and awaiting manager approval.') };
            close();
            renderSection();
            const U = accUndo();
            if (U) {
              const cLbl = CAT_LABELS[cat] ? CAT_LABELS[cat]() : cat;
              U.log('expadd', { item: t('مصروف مستني اعتماد: ', 'Expense awaiting approval: ') + cLbl + ' (' + doc + ')', amount: amt });
              U.push({
                focus: '[data-nsa-act="addexp"]',
                text: t('اتسجل مصروف ', 'Recorded expense ') + fmtMoney(amt) + ' (' + cLbl + t(') — مستني اعتماد مدير', ') — awaiting manager approval'),
                undo: () => { acct.voidExpense(newId, t('تراجع من شاشة الحسابات', 'Undone from the accounts screen')); renderSection(); return { text: t('اتراجع عن تسجيل المصروف ', 'Undone: expense ') + fmtMoney(amt) + ' (' + cLbl + ')', log: { kind: 'expundo', item: t('تراجع عن مصروف: ', 'Undo expense: ') + cLbl + ' (' + doc + ')', amount: amt } }; }
              });
            }
          } catch (err) {
            showDialogErr(dlg, errMsg(err));
          }
        });
      }
    });
  }

  function openDecideExpenseDialog(expense, approve) {
    const acct = getAcct();
    const provider = getProvider();
    if (!acct || !provider || typeof provider.verifyApprover !== 'function') return;

    openDialog({
      title: approve ? t('اعتماد مصروف', 'Approve Expense') : t('رفض مصروف', 'Reject Expense'),
      bodyHtml: `
        <p class="nsa-muted" style="margin-top:0">
          ${esc(CAT_LABELS[expense.category] ? CAT_LABELS[expense.category]() : expense.category)} —
          <strong>${esc(fmtMoney(expense.amount))}</strong> (${esc(expense.document)})
        </p>
        <form data-nsa-form>
          <div class="nsa-field">
            <label for="nsaAppUser">${esc(t('اسم المدير المُعتمد', 'Approver Username'))}</label>
            <input id="nsaAppUser" type="text" autocomplete="username" required />
          </div>
          <div class="nsa-field">
            <label for="nsaAppPass">${esc(t('كلمة المرور', 'Password'))}</label>
            <input id="nsaAppPass" type="password" autocomplete="current-password" required />
          </div>
          ${
            approve
              ? ''
              : `<div class="nsa-field">
                  <label for="nsaAppReason">${esc(t('سبب الرفض', 'Rejection Reason'))}</label>
                  <input id="nsaAppReason" type="text" required />
                </div>`
          }
          <div class="nsa-dialog-foot">
            <button type="button" class="btn btn-secondary" data-nsa-close>${esc(t('إلغاء', 'Cancel'))}</button>
            <button type="submit" class="btn ${approve ? 'btn-primary' : 'btn-danger'}" data-nsa-submit>
              ${esc(approve ? t('تأكيد الاعتماد', 'Confirm Approval') : t('تأكيد الرفض', 'Confirm Rejection'))}
            </button>
          </div>
        </form>
      `,
      onMount: (dlg, close) => {
        dlg.querySelector('[data-nsa-form]').addEventListener('submit', async (e) => {
          e.preventDefault();
          const submitBtn = dlg.querySelector('[data-nsa-submit]');
          const name = dlg.querySelector('#nsaAppUser').value.trim();
          const pass = dlg.querySelector('#nsaAppPass').value;
          const reason = approve ? '' : dlg.querySelector('#nsaAppReason').value.trim();
          submitBtn.disabled = true;
          try {
            const approver = await provider.verifyApprover(name, pass);
            if (!approver || !approver.id) {
              showDialogErr(dlg, t('بيانات المدير مش صحيحة.', 'Invalid approver credentials.'));
              submitBtn.disabled = false;
              return;
            }
            if (approve) {
              acct.approveExpense(expense.id, String(approver.id));
              state.flash = { kind: 'ok', text: t('تم اعتماد المصروف — تقدر تصرفه من الدرج دلوقتي.', 'Expense approved — ready to pay from drawer.') };
            } else {
              acct.rejectExpense(expense.id, String(approver.id), reason);
              state.flash = { kind: 'ok', text: t('تم رفض المصروف.', 'Expense rejected.') };
            }
            close();
            renderSection();
          } catch (err) {
            showDialogErr(dlg, errMsg(err));
            submitBtn.disabled = false;
          }
        });
      }
    });
  }

  /* R217 (owner 1): cancelling an approved / paid expense needs a WRITTEN reason (never empty), a fresh approval window (the approver's name is recorded) and shows the amount that goes back to the drawer BEFORE the confirm; the activity log, the shift report line and the undo all carry the approver + the reason */
  const CXV = 'nova-rx-expvoid-v1', DEXK = 'nova-rx-drawer-exp-v1';
  function cxJ(k, d0) { try { const v = JSON.parse(localStorage.getItem(k)); return v == null ? d0 : v; } catch (e) { return d0; } }
  function cxApprove(o) { return (window.novaSaleApproval ? Promise.resolve() : (window.novaLazy ? window.novaLazy.load() : Promise.resolve())).then(() => window.novaSaleApproval ? window.novaSaleApproval.request(o) : null); }
  function cxMark(eid, v) { /* v = {by, why, at, unv} or null (undo) — kept beside the expense and on its shift-report line */
    try { const m = cxJ(CXV, {}); if (v) m[eid] = v; else delete m[eid]; localStorage.setItem(CXV, JSON.stringify(m)); } catch (e) { /* best effort */ }
    try { const L = cxJ(DEXK, []); if (Array.isArray(L) && L.some((x) => x && String(x.expId) === String(eid))) localStorage.setItem(DEXK, JSON.stringify(L.map((x) => x && String(x.expId) === String(eid) ? Object.assign({}, x, { voided: v || undefined }) : x))); } catch (e) { /* best effort */ }
  }
  function openCancelExpenseDialog(expense) {
    const acct = getAcct(), provider = getProvider();
    if (!acct) return;
    const catText = CAT_LABELS[expense.category] ? CAT_LABELS[expense.category]() : expense.category;
    const wasPaid = expense.status === 'paid', cashId = wasPaid ? expCashFind(expense) : null;
    openDialog({
      title: t('إلغاء المصروف؟', 'Cancel this expense?'),
      bodyHtml: `
        <p style="margin:0 0 8px;line-height:1.7">${esc(t('هتلغي مصروف\u00a0', 'You are cancelling the expense\u00a0'))}<b>${esc(fmtMoney(expense.amount))}</b> — <b>${esc(catText)}</b> (${esc(expense.document)}) ${esc(t('بتاريخ ', 'of '))}${esc(fmtDate(expense.at))}.</p>
        ${wasPaid && cashId ? `<p id="nsaCxBack" style="margin:0 0 8px;font-weight:700">${esc(t('الراجع للدرج: ', 'Goes back to the drawer: '))}<bdi>${esc(fmtMoney(expense.amount))}</bdi></p>` : ''}
        <p class="nsa-muted" style="margin:0 0 12px">${esc(wasPaid ? (cashId ? t('اتصرف من الدرج — الفلوس هترجع للدرج، وتقدر تتراجع (Ctrl+Z) لمدة 30 دقيقة.', 'It was paid from the drawer — the money goes back to the drawer; you can undo (Ctrl+Z) for 30 minutes.') : t('معلّم مدفوع لكن مفيش حركة درج مرتبطة بيه — هيتلغي من غير ما فلوس ترجع للدرج.', 'Marked paid but no linked drawer line — it is cancelled without returning money to the drawer.')) : t('هيتلغي المصروف ويتشال من القوائم والإجماليات، وتقدر تتراجع (Ctrl+Z) لمدة 30 دقيقة.', 'The expense leaves the lists and totals; you can undo (Ctrl+Z) for 30 minutes.'))}</p>
        <label for="nsaCxWhy" style="display:block;font-weight:700;margin:0 0 4px">${esc(t('سبب الإلغاء (لازم)', 'Reason for cancelling (required)'))}</label>
        <input id="nsaCxWhy" type="text" maxlength="200" autocomplete="off" style="width:100%;min-height:44px;box-sizing:border-box" />
        <div class="nsa-dialog-foot">
          <span class="nsa-why" id="nsaCxMsg" role="status" aria-live="polite"></span>
          <button type="button" class="btn btn-secondary" data-nsa-close>${esc(t('رجوع', 'Back'))}</button>
          <button type="button" class="btn btn-danger" data-nsa-cancel-yes disabled>${esc(t('إلغاء المصروف', 'Cancel expense'))}</button>
        </div>`,
      onMount: (dlg, close) => {
        const back = dlg.querySelector('.nsa-dialog-foot [data-nsa-close]'), why = dlg.querySelector('#nsaCxWhy'), yes = dlg.querySelector('[data-nsa-cancel-yes]'), msg = dlg.querySelector('#nsaCxMsg');
        const sync = () => { const ok = !!why.value.trim(); yes.disabled = !ok; msg.textContent = ok ? t('بعد الضغط هيطلب اعتماد شخص — واسمه بيتسجل.', 'After you press, an approval is asked — the name is recorded.') : t('اكتب سبب الإلغاء الأول.', 'Write the reason first.'); };
        why.addEventListener('input', sync); sync(); why.focus();
        let busy = false;
        yes.addEventListener('click', () => {
          const wy = why.value.trim(); if (!wy || busy) { sync(); return; }
          busy = true; yes.disabled = true;
          cxApprove({ title: t('اعتماد إلغاء مصروف', 'Approve cancelling an expense'), message: t('المصروف: ' + fmtMoney(expense.amount) + ' — ' + catText + ' (' + expense.document + ')' + (wasPaid && cashId ? '\nالمبلغ هيرجع للدرج: ' + fmtMoney(expense.amount) : '') + '\nالسبب: ' + wy, 'Expense ' + fmtMoney(expense.amount) + ' — ' + wy) }).then((ap) => {
            busy = false;
            if (!ap || !ap.approvedBy) { msg.textContent = t('الإلغاء ما اتمش: لازم اعتماد.', 'Not cancelled: an approval is needed.'); sync(); return; }
            const by = String(ap.approvedBy), unv = !!ap.unverified, at = Date.now();
            /* R218 (Nova 1): the cancellation approver must be SOMEONE ELSE than whoever recorded the expense / the current cashier — the same name is refused and nothing is cancelled */
            const nk = (v) => (typeof window.novaNameKey === 'function' ? window.novaNameKey(v) : String(v || '').trim().toLowerCase()), dxr0 = (cxJ(DEXK, []) || []).find((r) => r && String(r.expId) === String(expense.id)), shc = (cxJ('nova-rx-shift-v1', {}) || {}).cashier;
            const same = (n) => n && nk(n) && (nk(n) === nk(by) || (nk(n).split(' ').length === 1 && nk(by).split(' ')[0] === nk(n)) || (nk(by).split(' ').length === 1 && nk(n).split(' ')[0] === nk(by)));
            if (same(expense.createdBy) || same(dxr0 && dxr0.cashier) || same(shc)) { msg.textContent = t('المعتمد لازم يكون شخص تاني غير اللي سجّل المصروف أو الكاشير الحالي — الإلغاء ما اتمش.', 'The approver must be someone other than who recorded the expense or the current cashier — nothing was cancelled.'); yes.disabled = false; return; }
            try {
              acct.voidExpense(expense.id, wy);
              if (wasPaid && cashId) cashRemove(cashId);
            } catch (err) { showDialogErr(dlg, errMsg(err)); return; }
            if (wasPaid) expCashSet(expense.id, null);
            cxMark(expense.id, { by: by, why: wy, at: at, unv: unv });
            close(); renderSection();
            const U = accUndo();
            const who = by + (unv ? t(' (غير متحقق منه)', ' (not verified)') : '');
            if (U) {
              U.log('expcancel', { item: t('إلغاء مصروف: ', 'Expense cancelled: ') + catText + ' (' + expense.document + ')', amount: expense.amount, why: wy, apx: { n: by, u: unv }, chg: t('اعتمد الإلغاء: ', 'Cancellation approved by: ') + who + (wasPaid && cashId ? t(' — رجع للدرج ' + fmtMoney(expense.amount), ' — ' + fmtMoney(expense.amount) + ' back in the drawer') : '') });
              U.push({
                undoFocus: true,
                focus: '[data-nsa-act="cancelexp"][data-eid="' + String(expense.id).replace(/"/g, '') + '"]',
                text: t('اتلغى مصروف ', 'Cancelled expense ') + fmtMoney(expense.amount) + ' — ' + catText + ' (' + expense.document + ')' + (wasPaid && cashId ? t(' — الفلوس رجعت للدرج', ' — the money is back in the drawer') : '') + t(' — اعتمده ' + by, ' — approved by ' + by),
                undo: () => {
                  acct.restoreExpense(expense.id);
                  if (wasPaid && cashId && provider && typeof provider.cashOut === 'function') { window.novaCashOut && (window.novaCashOut.lastId = null); provider.cashOut(expense.amount, t('مصروف: ', 'Expense: ') + catText + ' (' + expense.document + ')', 'expense'); expCashSet(expense.id, cashLast()); }
                  cxMark(expense.id, null);
                  renderSection();
                  return { text: t('اتراجع عن إلغاء المصروف ', 'Undone: cancelled expense ') + fmtMoney(expense.amount) + ' (' + catText + ')', log: { kind: 'expcancelundo', item: t('تراجع عن إلغاء مصروف: ', 'Undo expense cancellation: ') + catText + ' (' + expense.document + ')', amount: expense.amount, why: wy, apx: { n: by, u: unv }, chg: t('الإلغاء كان باعتماد ', 'The cancellation had been approved by ') + who + t(' — بسبب: ', ' — reason: ') + wy } };
                }
              });
            }
          }, () => { busy = false; msg.textContent = t('تعذر فتح الاعتماد، حاول تاني.', 'Could not open the approval.'); sync(); });
        });
      }
    });
  }

  /* R219 2: a DRAWER expense needs an open shift — with the shift closed it is refused up front with a clear message (no approval, nothing recorded, nobody credited with it) */
  function drawerShut() { try { const SR = window.novaShiftReady && window.novaShiftReady(); return SR && !SR.ok ? (SR.open ? t('مفيش وردية مفتوحة باسم كاشير حقيقي — افتح الوردية الأول وبعدين اصرف من الدرج.', 'No open shift under a real cashier — open the shift first.') : t('الوردية مقفولة — مصروف الدرج مش بيتصرف غير في وردية مفتوحة. افتح وردية الأول.', 'The shift is closed — a drawer expense is only paid in an open shift. Open a shift first.')) : ''; } catch (e) { return ''; } }
  function handlePayExpense(expense, opts) {
    const acct = getAcct();
    const provider = getProvider();
    if (!acct) return;
    { const shut = drawerShut(); if (shut) { state.flash = { kind: 'err', text: shut }; renderSection(); return; } }
    // AUDIT-03 review: pay only when the drawer can be debited; report a partial failure honestly
    if (!provider || typeof provider.cashOut !== 'function') {
      state.flash = { kind: 'err', text: t('مش قادر أخصم من الدرج دلوقتي.', 'Cannot deduct from the cash drawer right now.') };
      renderSection();
      return;
    }
    try {
      acct.payExpense(expense.id);
    } catch (err) {
      state.flash = { kind: 'err', text: errMsg(err) };
      renderSection();
      return;
    }
    try {
      const catText = CAT_LABELS[expense.category] ? CAT_LABELS[expense.category]() : expense.category;
      window.novaCashOut && (window.novaCashOut.lastId = null);
      provider.cashOut(expense.amount, t('مصروف: ', 'Expense: ') + catText + ' (' + expense.document + ')', 'expense');
      const cashId = cashLast(), fresh = !!(opts && opts.fresh);
      expCashSet(expense.id, cashId);
      state.flash = null;
      /* R216: an approved / paid expense is NEVER taken back by Ctrl+Z or an undo toast, from any screen — only by the approved + reasoned «إلغاء المصروف» */
      /* R216: no undo toast for an approved expense */ const U = accUndo(); /* R220 2: a drawer expense paid through the shift screen (noUndo) is logged ONCE by that screen (amount, reason, approver, time) — no second «expaypay» line for the same payment */ if (U && !(opts && opts.noUndo)) {
        U.log(fresh ? 'expadd' : 'expaypay', { item: (fresh ? t('مصروف من الدرج: ', 'Drawer expense: ') : t('صرف مصروف معتمد: ', 'Approved expense paid: ')) + catText + ' (' + expense.document + ')', amount: expense.amount });
      }
      state.flash = { kind: 'ok', text: t('اتصرف المصروف واتخصم من الدرج.', 'Expense paid and deducted from cash drawer.') };
    } catch (err) {
      state.flash = { kind: 'err', text: t('المصروف اتسجل مصروف بس الخصم من الدرج فشل — راجع الدرج قبل قفل الوردية.', 'Expense marked paid but the drawer deduction failed — check the drawer before closing the shift.') };
    }
    renderSection();
  }

  /* ---- Renderers ---- */
  function supNewHint(name) { /* R92: who created a supplier made from «استلام» and who approved it (kept by the owner controls) */
    try {
      const L = JSON.parse(localStorage.getItem('nova-rx-supplier-new-v1') || '[]');
      const r = Array.isArray(L) ? L.find((x) => x && String(x.name || '').trim().toLowerCase() === String(name || '').trim().toLowerCase()) : null;
      return r ? `<div class="nsa-muted">${esc(t('مورد جديد — أنشأه ', 'New supplier — created by ') + (r.by || '—') + t(' · اعتمده ', ' · approved by ') + (r.ap || '—'))}</div>` : '';
    } catch (e) { return ''; }
  }
  function renderSuppliersTab(acct, suppliers) {
    let totalOwed = 0; const isTs = (x) => /test|تجريب|[اإأآ]ختبار/i.test(x.name);
    const rows = suppliers.map((s) => {
      const sid = String(s.id);
      const bal = acct.balance(sid);
      if (!isTs(s)) totalOwed += bal; /* R133: a test supplier row (shown when the switch is on) is never part of the total */
      const discounts = acct.discountsAvailable(sid);
      const discHint = discounts.length
        ? `<div class="nsa-muted">${esc(t('خصم سداد مبكر متاح:', 'Early-pay discount:'))} ${esc(fmtMoney(discounts.reduce((a, d) => a + d.saves, 0)))}</div>`
        : '';
      return `
        <tr data-sup-row data-sup-name="${esc(s.name)}" data-sup-bal="${bal}"${isTs(s) ? ' data-sup-test="1"' : ''}>
          <td>
            <strong>${esc(s.name)}</strong>${isTs(s) ? ` <span class="nsa-tchip" data-nsa-tchip>${esc(t('اختبار — مستبعد من الإجمالي', 'test — not in the total'))}</span>` : ''}
            ${supNewHint(s.name)}
            ${discHint}
          </td>
          <td><strong>${esc(fmtMoney(bal))}</strong></td>
          <td>
            <div class="nsa-actions nsa-sup-actions">
              <button type="button" class="btn btn-primary nsa-pay-primary" data-nsa-act="pay" data-sid="${esc(sid)}" ${bal <= 0 ? 'disabled title="' + esc(t('مفيش رصيد مستحق للسداد', 'No balance owed')) + '"' : ''}>${esc(t('سداد', 'Pay'))}</button>
              <button type="button" class="btn btn-secondary" data-nsa-act="inv" data-sid="${esc(sid)}">${esc(t('فاتورة شراء', 'Add Invoice'))}</button>
              <button type="button" class="btn btn-secondary" data-nsa-act="stmt" data-sid="${esc(sid)}">${esc(t('كشف حساب', 'Statement'))}</button>
              <details class="nsa-more">
                <summary class="btn btn-secondary" aria-label="${esc(t('المزيد من إجراءات المورد ', 'More actions for ') + s.name)}">${esc(t('المزيد', 'More'))}<span class="nsa-chev" aria-hidden="true"></span></summary>
                <div class="nsa-more-menu" role="menu">
                  <button type="button" role="menuitem" class="btn btn-secondary" data-nsa-act="rename" data-sid="${esc(sid)}">${esc(t('تعديل الاسم', 'Rename'))}</button>
                  <button type="button" role="menuitem" class="btn btn-secondary" data-nsa-act="recon" data-sid="${esc(sid)}">${esc(t('مطابقة الرصيد', 'Reconcile'))}</button>
                  <hr>
                  <button type="button" role="menuitem" class="btn btn-secondary nsa-danger" data-nsa-act="del" data-sid="${esc(sid)}">${esc(t('حذف المورد…', 'Remove supplier…'))}</button>
                </div>
              </details>
            </div>
          </td>
        </tr>
      `;
    });

    return `
      <div class="nsa-hero nx-hs" data-nx-hs="sup"><h2 class="nsa-h">${esc(t('الموردين', 'Suppliers'))}</h2>${suppliers.length ? `<div class="nsa-sup-find nx-hs-find"><input type="search" id="nsaSupSearch" class="nsa-sup-q" autocomplete="off" inputmode="search" placeholder="${esc(t('ابحث باسم المورد…', 'Search suppliers…'))}" aria-label="${esc(t('بحث في الموردين', 'Search suppliers'))}" value="${esc(state.supQ || '')}"><button type="button" class="nsa-sup-clr" data-nsa-supclr aria-label="${esc(t('مسح البحث', 'Clear search'))}" ${state.supQ ? '' : 'hidden'}>✕</button></div>` : ''}</div>
      <div class="nsa-toolbar">
        <div class="nsa-summary">
          <span>${esc(t('عدد الموردين:', 'Suppliers:'))} <strong data-nsa-count data-total="${suppliers.filter((x) => !isTs(x)).length}">${suppliers.filter((x) => !isTs(x)).length}</strong></span>
          <span><span data-nsa-totlbl>${esc(t('إجمالي المستحق للموردين:', 'Total Owed:'))}</span> <strong data-nsa-tot>${esc(fmtMoney(totalOwed))}</strong></span>
        </div>
        
        ${suppliers.length ? `<button type="button" class="btn btn-primary" data-nsa-act="addsup">${esc(t('+ إضافة مورد', '+ Add Supplier'))}</button>` : ''}<!-- empty list: the one add button sits in the empty state below -->
      </div>
      <div class="nsa-table-wrap">
        ${
          suppliers.length
            ? `<table>
                <thead>
                  <tr>
                    <th>${esc(t('المورد', 'Supplier'))}</th>
                    <th>${esc(t('الرصيد المستحق', 'Balance Owed'))}</th>
                    <th>${esc(t('إجراءات', 'Actions'))}</th>
                  </tr>
                </thead>
                <tbody>${rows.join('')}<tr class="nsa-noresult" data-nsa-noresult hidden><td colspan="3">${esc(t('مفيش مورد بالاسم ده', 'No supplier with that name'))}<div class="nx-emp-act"><button type="button" class="btn btn-primary" data-nsa-supclr>${esc(t('امسح البحث واعرض كل الموردين', 'Clear the search and show all suppliers'))}</button></div></td></tr></tbody>
              </table>`
            : `<div class="nsa-empty">${esc(t('مفيش موردين لسه — أضِف أول مورد', 'No suppliers yet — add the first one'))}<div style="margin-top:10px"><button type="button" class="btn btn-primary" data-nsa-act="addsup">${esc(t('+ أضِف مورد', '+ Add Supplier'))}</button></div></div>`
        }
      </div>
    `;
  }

  /* R126 (Nova 8): notes the app writes itself are shown in Arabic; the cancelled row keeps ONE reason line (the rest is in its tooltip) */
  const noteAr = (n) => ({ quick: t('صرف سريع من الدرج', 'Quick drawer expense') }[String(n).trim().toLowerCase()] || n);
  function voidWhy(x) {
    const dxr = (cxJ(DEXK, []) || []).find((r) => r && String(r.expId) === String(x.id) && r.voided), vm = cxJ(CXV, {})[x.id] || (dxr && dxr.voided), vb = vm && vm.by ? t('اعتمد الإلغاء: ', 'Cancel approved by: ') + vm.by + (vm.unv ? t(' (غير متحقق منه)', ' (unverified)') : '') : ''; /* R218 5: the cancelled line names who approved the cancellation */
    const full = t('سبب الإلغاء: ', 'Cancel reason: ') + (x.voidReason || t('إلغاء من شاشة الحسابات', 'Cancelled from the accounts screen')) + (x.voidedFrom === 'paid' ? t(' — كان مدفوع والفلوس رجعت للدرج', ' — was paid, the money went back to the drawer') : x.voidedFrom ? t(' — كان ', ' — was ') + (STATUS_LABELS[x.voidedFrom] ? STATUS_LABELS[x.voidedFrom]() : x.voidedFrom) : '') + (x.voidedAt ? ' · ' + fmtDate(x.voidedAt) : '');
    return `<div class="nsa-muted nsa-1l" data-nsa-voidwhy title="${esc((x.reason ? noteAr(x.reason) + ' — ' : '') + full)}">${esc(t('السبب: ', 'Reason: ') + (x.voidReason || t('إلغاء من شاشة الحسابات', 'Cancelled from the accounts screen')) + (x.voidedAt ? ' · ' + fmtDate(x.voidedAt) : ''))}</div>${vb ? `<div class="nsa-muted nsa-1l" data-nsa-voidby title="${esc(vb)}">${esc(vb)}</div>` : ''}`;
  }
  function renderExpensesTab(acct) {
    // PER-ONE (owner 2026-12-01): inside «الحسابات» the list follows the page period; requests still waiting for approval always show
    const pr = window.novaRepRange && window.novaRepRange();
    const dayIso = (ms) => { const d = new Date(ms); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
    const inPr = (x) => !pr || x.status === 'draft' || (() => { const d = dayIso(x.at); return (!pr[0] || d >= pr[0]) && (!pr[1] || d <= pr[1]); })();
    const sec = document.getElementById(EXP_ID); if (sec) sec.setAttribute('data-pr', expPrKey());
    /* R125 (Nova 3): a cancelled expense stays in «الكل» as a «ملغي» row with its reason — the trace is never lost */
    const all = acct.expenses().map((x, i) => [x, i]).concat(acct.expenses('voided').map((x, i) => [x, 1e6 + i])).sort((a, b) => (a[0].at - b[0].at) || (a[1] - b[1])).map((p) => p[0]).filter(inPr);
    const pendingCount = all.filter((x) => x.status === 'draft').length, voidedCount = all.filter((x) => x.status === 'voided').length;
    const cntOf = (k) => all.filter((x) => x.status === k).length; /* R126 (Nova 8): every filter wears its own count */
    const filtered = state.expFilter === 'all' ? all : all.filter((x) => x.status === state.expFilter);
    const filters = [
      { id: 'all', label: t('الكل', 'All') + ' (' + all.length + ')' },
      { id: 'draft', label: t('مستني اعتماد', 'Pending') + ' (' + pendingCount + ')' },
      { id: 'approved', label: t('معتمد', 'Approved') + ' (' + cntOf('approved') + ')' },
      { id: 'paid', label: t('اتصرف', 'Paid') + ' (' + cntOf('paid') + ')' },
      { id: 'rejected', label: t('مرفوض', 'Rejected') + ' (' + cntOf('rejected') + ')' },
      { id: 'voided', label: t('ملغي', 'Cancelled') + ' (' + voidedCount + ')' }
    ];

    const rows = filtered
      .slice()
      .reverse()
      .map((x) => {
        const catText = CAT_LABELS[x.category] ? CAT_LABELS[x.category]() : x.category;
        const stText = STATUS_LABELS[x.status] ? STATUS_LABELS[x.status]() : x.status;
        /* R124 (Nova 3): a row with no action says WHY in one line (never a bare «—») */
        const noactFull = x.status === 'rejected' ? t('اترفض — مفيش إجراء تاني عليه', 'Rejected — nothing more to do') : x.status === 'voided' ? t('ملغي — مفيش إجراء تاني عليه (التراجع Ctrl+Z لو لسه في الجلسة)', 'Cancelled — nothing more to do (Ctrl+Z if still in this session)') : t('مفيش إجراء متاح للحالة دي', 'No action for this state');
        let actions = `<span class="nsa-muted" data-nsa-noact title="${esc(noactFull)}">${esc(x.status === 'rejected' || x.status === 'voided' ? t('مفيش إجراء تاني', 'Nothing more to do') : noactFull)}</span>`;
        /* R123 (Nova 4): every expense row that is still alive has a clear way out — «إلغاء» (with a confirmation naming it, and an undo); a PAID one can be cancelled only when the drawer line that paid it is known, so the money can go back */
        const cancelBtn = `<button type="button" class="btn btn-secondary" data-nsa-act="cancelexp" data-eid="${esc(x.id)}">${esc(t('إلغاء المصروف', 'Cancel expense'))}</button>`;
        const canCancel = x.status === 'draft' || x.status === 'approved' || x.status === 'paid';
        if (x.status === 'draft') {
          actions = `
            <div class="nsa-actions">
              <button type="button" class="btn btn-secondary" data-nsa-act="approve" data-eid="${esc(x.id)}">${esc(t('اعتماد', 'Approve'))}</button>
              <button type="button" class="btn btn-danger" data-nsa-act="reject" data-eid="${esc(x.id)}">${esc(t('رفض', 'Reject'))}</button>
              ${cancelBtn}
            </div>
          `;
        } else if (x.status === 'approved') {
          actions = `
            <div class="nsa-actions">
              <button type="button" class="btn btn-secondary" data-nsa-act="payexp" data-eid="${esc(x.id)}">${esc(t('صرف من الدرج', 'Pay from Drawer'))}</button>
              ${cancelBtn}
            </div>
          `;
        } else if (canCancel) {
          actions = `<div class="nsa-actions">${cancelBtn}</div>`;
        }
        return `
          <tr${x.status === 'voided' ? ' data-nsa-voided' : ''}>
            <td>${esc(fmtDate(x.at))}</td>
            <td><strong>${esc(catText)}</strong>${x.note ? `<div class="nsa-muted nsa-1l" title="${esc(noteAr(x.note))}">${esc(noteAr(x.note))}</div>` : ''}</td>
            <td><span class="nsa-1l" title="${esc(x.document)}">${esc(x.document)}</span></td>
            <td><strong>${esc(fmtMoney(x.amount))}</strong></td>
            <td>
              <span class="nsa-badge nsa-badge-${esc(x.status)}">${esc(stText)}</span>
              ${x.status === 'voided' ? voidWhy(x) : x.reason ? `<div class="nsa-muted nsa-1l" title="${esc(noteAr(x.reason))}">${esc(noteAr(x.reason))}</div>` : ''}
            </td>
            <td>${actions}</td>
          </tr>
        `;
      });

    return `
      <div class="nsa-toolbar">
        <div class="nsa-filters" role="group" aria-label="${esc(t('تصفية المصروفات', 'Filter expenses'))}">
          ${filters
            .map(
              (f) =>
                `<button type="button" class="nsa-filter-btn" data-nsa-filter="${esc(f.id)}" aria-pressed="${state.expFilter === f.id ? 'true' : 'false'}">${esc(f.label)}</button>`
            )
            .join('')}
        </div>
        <button type="button" class="btn btn-primary" data-nsa-act="addexp">${esc(t('+ إضافة مصروف', '+ Add expense'))}</button>
      </div>
      <div class="nsa-table-wrap">
        ${
          filtered.length
            ? `<table>
                <thead>
                  <tr>
                    <th style="width:104px">${esc(t('التاريخ', 'Date'))}</th>
                    <th style="width:15%">${esc(t('البند', 'Category'))}</th>
                    <th style="width:14%">${esc(t('المستند', 'Document'))}</th>
                    <th style="width:104px">${esc(t('المبلغ', 'Amount'))}</th>
                    <th style="width:22%">${esc(t('الحالة', 'Status'))}</th>
                    <th>${esc(t('إجراءات', 'Actions'))}</th>
                  </tr>
                </thead>
                <tbody>${rows.join('')}</tbody>
              </table>`
            : `<div class="nsa-empty">${esc(t('مفيش مصروفات في القائمة دي.', 'No expenses in this view.'))}<div class="nx-emp-act">${all.length ? `<button type="button" class="btn btn-primary" data-nsa-filter="all">${esc(t('اعرض كل المصروفات', 'Show all expenses'))}</button>` : `<button type="button" class="btn btn-primary" data-nsa-act="addexp">${esc(t('+ إضافة مصروف', '+ Add expense'))}</button>`}</div></div>`
        }
      </div>
    `;
  }

  function testView(isTid) { /* R105 (Nova 7): invoices of REAL suppliers that are test records (the orders screen's rules) leave the balances, the total and the statement unless «إظهار الاختبار» is on; the banner names them */
    const I = window.NovaPurchaseIntel;
    if (!I) { if (!window.__nsaI) { window.__nsaI = 1; const sc = document.createElement('script'); sc.src = '/purchase-intel.js'; sc.onload = () => { try { renderSection(); } catch (e) { /* redraw only */ } }; document.head.appendChild(sc); } return null; }
    try {
      const rc = JSON.parse(localStorage.getItem('nova-rx-receipts-v1') || '[]'), ids = new Set((Array.isArray(rc) ? rc : []).filter((r) => r && I.isTestReceipt(r)).map((r) => String(r.id))), raw = readRawLedger();
      const bad = (raw.moves || []).filter((m) => m.type === 'invoice' && ids.has(String(m.id)) && !(isTid && isTid(m.supplierId))); if (!bad.length) return null; /* R106 (Nova 5): an invoice of a test SUPPLIER is already counted with that supplier — never twice */
      const bi = new Set(bad.map((m) => m.id)), snap = JSON.stringify({ ...raw, moves: raw.moves.filter((m) => !bi.has(m.id) && !(m.type === 'reversal' && bi.has(m.target))) });
      return { n: bad.length, amt: bad.reduce((a, m) => a + (Number(m.cents) || 0), 0) / 100, codes: bad.map((m) => (rawRef(m.ref || m.id) ? t('فاتورة شراء تجريبية', 'test invoice') : (m.ref || m.id))), bi, acct: window.NovaSupplierAccounts.createSupplierAccounts({ getItem: () => snap, setItem: () => {} }, STORAGE_KEY, { categories: CATEGORIES }) };
    } catch (e) { return null; }
  }

  /* R120 (Nova 5): live supplier search — rows are hidden/shown in place (no redraw, so the toolbar/table never moves and the caret stays) */
  const supNorm = (v) => String(v == null ? '' : v).toLowerCase().replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/\s+/g, ' ').trim();
  function applySupFilter() {
    const sec = document.getElementById(SECTION_ID); if (!sec) return;
    const q = supNorm(state.supQ); let shown = 0;
    sec.querySelectorAll('tr[data-sup-row]').forEach((r) => { const ok = !q || supNorm(r.getAttribute('data-sup-name')).indexOf(q) >= 0; r.hidden = !ok; if (ok && !r.hasAttribute('data-sup-test')) shown++; });
    const nr = sec.querySelector('[data-nsa-noresult]'); if (nr) nr.hidden = !(q && !shown);
    const clr = sec.querySelector('[data-nsa-supclr]'); if (clr) clr.hidden = !state.supQ;
    /* R121 (Nova 5): with a search on, the counter says how many are SHOWN out of all («1 من 2»); without one it is the plain total */
    const cnt = sec.querySelector('[data-nsa-count]'); if (cnt) { const tot = cnt.getAttribute('data-total'); cnt.textContent = q ? shown + t(' من ', ' of ') + tot : tot; }
    /* R125 (Nova 6): the total follows the search — «إجمالي المعروض» = the sum of the rows on screen; clearing the search brings the full total back */
    /* R126 (Nova 8): the test-records line follows the search too («1 معروض من 6 — …») and returns to its own text when the search is cleared */
    const td = sec.querySelector('[data-nsa-testdetail]'); if (td) { if (td.getAttribute('data-orig') == null) td.setAttribute('data-orig', td.textContent); const o = td.getAttribute('data-orig'); td.textContent = o; } /* R134: the test count is its own note — the search never rewrites it and it is never inside the main counter */
    const tl = sec.querySelector('[data-nsa-totlbl]'), tv = sec.querySelector('[data-nsa-tot]');
    if (tl && tv) { let sum = 0, all = 0; sec.querySelectorAll('tr[data-sup-row]').forEach((r) => { if (r.hasAttribute('data-sup-test')) return; const b = Number(r.getAttribute('data-sup-bal')) || 0; all += b; if (!r.hidden) sum += b; }); tl.textContent = q ? t('إجمالي المعروض:', 'Shown total:') : t('إجمالي المستحق للموردين:', 'Total Owed:'); tv.textContent = fmtMoney(Math.round((q ? sum : all) * 100) / 100); }
  }
  function focusSupSearch() {
    return;
    let n = 0; clearTimeout(window.__nsaSupFocus);
    const go = () => {
      const sec = document.getElementById(SECTION_ID), inp = sec && sec.querySelector('#nsaSupSearch');
      const ae = document.activeElement, other = ae && ae !== document.body && ae !== inp && /^(INPUT|TEXTAREA|SELECT)$/.test(ae.tagName);
      if (inp && inp.offsetParent && !other && !document.getElementById('novaSaleApproval') && !(document.getElementById(DIALOG_HOST_ID) && document.getElementById(DIALOG_HOST_ID).children.length)) { try { inp.focus({ preventScroll: true }); } catch (e) {} if (document.activeElement === inp) return; }
      if (++n < 25) window.__nsaSupFocus = setTimeout(go, 80);
    };
    go();
  }
  function renderSection() {
    renderExpenses();
    const section = document.getElementById(SECTION_ID);
    if (!section) return;
    section.setAttribute('dir', en() ? 'ltr' : 'rtl');
    const prevQ = section.querySelector('#nsaSupSearch'), hadSupFocus = !!prevQ && document.activeElement === prevQ, supSel = prevQ ? prevQ.selectionStart : 0;

    const acct = getAcct();
    const provider = getProvider();
    if (!acct) {
      section.innerHTML = `<div class="nsa-empty">${esc(t('موديول حسابات الموردين مش متحمّل.', 'Supplier accounts module is not loaded.'))}</div>`;
      return;
    }

    const suppliers = syncSuppliers(acct, provider);
    const flashHtml = state.flash
      ? `<div class="nsa-flash nsa-flash-${state.flash.kind === 'err' ? 'err' : 'ok'}" role="status">
           <span>${esc(state.flash.text)}</span>
           <button type="button" class="btn btn-secondary" data-nsa-dismiss-flash aria-label="${esc(t('إخفاء', 'Dismiss'))}">✕</button>
         </div>`
      : '';

    const isT = (x) => /test|تجريب|[اإأآ]ختبار/i.test(x.name), showT = localStorage.getItem('novaShowTestV1') === '1', tl = suppliers.filter(isT), sh = showT ? suppliers : suppliers.filter((x) => !isT(x)), nh = suppliers.length - sh.length, tv = testView((sid) => suppliers.some((x) => String(x.id) === String(sid) && isT(x))), hv = tv || null; state.view = hv; /* R133: the test invoices of a real supplier stay out of its balance and of the totals in BOTH positions of the switch — the switch only shows or hides the test ROWS */
    const tot = (a, L) => Math.round(L.reduce((q, x) => q + a.balance(String(x.id)), 0) * 100) / 100, allTot = tot(acct, suppliers), visTot = tot(tv ? tv.acct : acct, suppliers.filter((x) => !isT(x)));
    const exclAmt = Math.round((allTot - visTot) * 100) / 100; /* R106 (Nova 5): the amount in the banner IS (total with test records) − (total without) — it can never disagree with the two totals on screen */
    const cd = tl.map((x) => esc(x.name)).concat(tv ? tv.codes.map(esc) : []), tcodes = cd.slice(0, 12).join('، ') + (cd.length > 12 ? ' +' + (cd.length - 12) : ''), tn = (showT ? tl.length : nh) + (tv ? tv.n : 0), tb = (v) => `<button type="button" class="btn btn-secondary" data-nsa-showtest="${v}">${v ? t('إظهار الاختبار', 'Show test') : t('إخفاء الاختبار', 'Hide test')}</button>`, tw = t('مورد/فاتورة اختبار', 'test suppliers/invoices'); /* R103/R105 (Nova): names the hidden test suppliers AND the test invoices of real suppliers; once ON the line stays with «إخفاء الاختبار» */
    /* R123 (Nova 6): the first words of the line are the meaning — «معروض من الكل — كام اختبار مستبعد»; the names of the test records sit behind a small disclosure, the totals follow */
    const ti = tv ? tv.n : 0, ts = tl.length, regN = suppliers.length, shN = showT ? regN : regN - ts;
    const invTxt = ti ? t(' · ' + ti + ' فاتورة اختبار مستبعدة من الأرصدة داخل موردين حقيقيين', ' · ' + ti + ' test invoice(s) left out of the balances inside real suppliers') : '';
    /* R124 (Nova 2): the visible line is ONLY «N معروض من M — K اختبار مستبعد»; every other clause (test invoices, the totals split, the names) is inside the folded «تفاصيل الاختبار» */
    const namesTxt = cd.length ? `<span class="nsa-tn-names">${t('الأسماء', 'Names')}: <b dir="ltr">${tcodes}</b></span>` : '';
    const totTxt = tn ? `<span class="nsa-tn-tot">${t('الإجمالي كله', 'all')} ${esc(fmtMoney(allTot))} − ${t(showT ? 'منه اختبار' : 'الاختبار المستبعد', showT ? 'of which test' : 'hidden test')} ${esc(fmtMoney(exclAmt))} = ${t(showT ? 'من غير الاختبار' : 'الظاهر', showT ? 'without test' : 'shown')} ${esc(fmtMoney(visTot))} — ${t('الأرصدة والإجماليات من غيرهم', 'balances and totals exclude them')}</span>` : '';
    const foldHtml = tn ? ` <details class="nsa-testnames" data-nsa-testnames><summary>${t('تفاصيل الاختبار', 'Test details')}</summary><div class="nsa-tn-body">${invTxt ? `<span class="nsa-tn-inv">${esc(invTxt.replace(/^ · /, ''))}</span>` : ''}${totTxt}${namesTxt}</div></details>` : '';
    const bodyHtml = (showT ? `<p class="nsa-muted" data-nsa-testline data-nsa-testline-on><span class="nsa-ic">✓</span> <span data-nsa-testdetail>${tn ? ts + t(' اختبار باينين — مش داخلين في أي عدّاد ولا رصيد ولا إجمالي', ' test shown — in no counter, balance or total') : t('مفيش سجلات اختبار', 'no test records')}</span>${foldHtml} ${tb(0)}</p>` : tn ? `<p class="nsa-muted" data-nsa-testline><span class="nsa-ic">⚠</span> <span data-nsa-testdetail>${ts + t(' اختبار مخفيين — مش داخلين في أي عدّاد ولا رصيد ولا إجمالي', ' test hidden — in no counter, balance or total')}</span>${foldHtml} ${tb(1)}</p>` : '') + renderSuppliersTab(hv ? hv.acct : acct, sh);

    section.innerHTML = `
      <div class="nsa-header">
        <h2 class="nsa-title">${esc(t('حسابات الموردين', 'Supplier Accounts'))}</h2>
      </div>
      ${state.flashIn === 'exp' ? '' : flashHtml}
      ${bodyHtml}
    `;
    applySupFilter();
    if (hadSupFocus) { const i2 = section.querySelector('#nsaSupSearch'); if (i2) { try { i2.focus({ preventScroll: true }); i2.setSelectionRange(supSel, supSel); } catch (e) {} } }
  }

  /* R126 (Nova 4): the expenses table scrolls INSIDE its own box (filters + header stay), in whole 64px rows — the page itself no longer scrolls */
  function fitExp() {
    const pv = document.getElementById('novaPageView'); if (!pv) return;
    const sec = document.getElementById(EXP_ID), wrap = sec && sec.querySelector('.nsa-table-wrap'), on = !!wrap && !!wrap.querySelector('tbody tr') && sec.getClientRects().length > 0;
    if (pv.classList.contains('nx-exp-fit') !== on) pv.classList.toggle('nx-exp-fit', on);
    if (!on) { if (wrap && wrap.style.height) wrap.style.height = ''; return; }
    if (pv.scrollTop) pv.scrollTop = 0;
    if (!wrap.__rowSnap) {
      /* R126 (Nova 4): the box only ever rests on whole rows — settle on the nearest row start after any scroll (wheel, keys, drag) */
      wrap.__rowSnap = 1; let tm = 0;
      const settle = () => {
        const r0 = wrap.querySelector('tbody tr'), h = wrap.querySelector('th'); if (!r0 || !h) return;
        const rh = r0.offsetHeight || 60, off = Math.round(r0.getBoundingClientRect().top - wrap.getBoundingClientRect().top + wrap.scrollTop - h.offsetHeight - wrap.clientTop), max = wrap.scrollHeight - wrap.clientHeight;
        const want = Math.min(Math.max(0, Math.round((wrap.scrollTop - off) / rh) * rh + off), Math.max(0, max));
        const last = Math.max(0, max - ((max - off) % rh + rh) % rh);
        const to = wrap.scrollTop >= max - 2 ? max : want > max ? last : want;
        if (Math.abs(to - wrap.scrollTop) > 1) { wrap.__sUntil = Date.now() + 420; try { wrap.scrollTo({ top: to, behavior: 'smooth' }); } catch (e) { wrap.scrollTop = to; } }
      };
      wrap.addEventListener('scroll', () => { if (Date.now() < (wrap.__sUntil || 0)) return; clearTimeout(tm); tm = setTimeout(settle, 110); }, { passive: true });
    }
    /* R150: the 400ms refresh re-measured (3 forced layouts) even when nothing changed; it now skips when the screen, the row count and the row/header heights are the same as at the last fit */
    const rws = wrap.querySelectorAll('tbody tr'), fk = window.innerHeight + ':' + rws.length + ':' + Math.round(wrap.getBoundingClientRect().top) + ':' + (rws[0] ? rws[0].offsetHeight : 0) + ':' + ((wrap.querySelector('th') || {}).offsetHeight || 0) + ':' + pv.clientHeight + ':' + wrap.clientWidth;
    if (wrap.__fk === fk) return; wrap.__fk = fk;
    const keep = wrap.scrollTop; wrap.style.height = '';
    const th = wrap.querySelector('th'), rows = wrap.querySelectorAll('tbody tr'), thH = th ? th.offsetHeight : 46, rh = rows[0].offsetHeight || 64;
    const top = wrap.getBoundingClientRect().top, avail = window.innerHeight - top - 16 - 82; let n = Math.max(2, Math.floor((avail - thH - 2) / rh));
    if (rows.length > n) {
      const put = () => { wrap.style.height = (thH + n * rh + 2) + 'px'; };
      put(); for (let g = 0; g < 3 && n > 2 && pv.scrollHeight > pv.clientHeight + 1; g++) { n--; put(); }
      wrap.scrollTop = keep; wrap.style.scrollPaddingTop = thH + 'px';
    }
  }
  window.novaFitExp = fitExp; window.addEventListener('resize', fitExp); setInterval(() => { if (document.getElementById(EXP_ID) || document.querySelector('#novaPageView.nx-exp-fit')) fitExp(); }, 400);
  function renderExpenses() {
    const section = document.getElementById(EXP_ID);
    if (!section) return;
    section.setAttribute('dir', en() ? 'ltr' : 'rtl');
    const acct = getAcct();
    if (!acct) { section.innerHTML = `<div class="nsa-empty">${esc(t('موديول المصروفات مش متحمّل.', 'Expenses module is not loaded.'))}</div>`; return; }
    const flashHtml = state.flash && state.flashIn === 'exp'
      ? `<div class="nsa-flash nsa-flash-${state.flash.kind === 'err' ? 'err' : 'ok'}" role="status">
           <span>${esc(state.flash.text)}</span>
           <button type="button" class="btn btn-secondary" data-nsa-dismiss-flash aria-label="${esc(t('إخفاء', 'Dismiss'))}">✕</button>
         </div>`
      : '';
    section.innerHTML = `
      <div class="nsa-header"><h2 class="nsa-title">${esc(t('المصروفات', 'Expenses'))}</h2></div>
      ${flashHtml}
      ${renderExpensesTab(acct)}
    `;
    requestAnimationFrame(fitExp);
  }

  /* ---- Event Delegation on Section ---- */
  /* R118 (Nova): removing a supplier is a destructive action that sits behind «المزيد», and asks once, naming the supplier, before the approval step */
  function confirmRemoveSupplier(sup) {
    openDialog({
      title: t('حذف المورد', 'Remove supplier'),
      bodyHtml: `
        <p style="margin-top:0">${esc(t('هتحذف المورد ', 'You are about to remove the supplier '))}<span class="nsa-confirm-name">«${esc(sup.name)}»</span>${esc(t('. المورد اللي عليه رصيد أو فواتير أو طلبات ما بيتحذفش. بعد التأكيد هيتطلب اعتماد.', '. A supplier with a balance, invoices or orders is not removed. An approval is asked after you confirm.'))}</p>
        <div class="nsa-dialog-foot">
          <button type="button" class="btn btn-secondary" data-nsa-close>${esc(t('إلغاء', 'Cancel'))}</button>
          <button type="button" class="btn btn-danger-solid" data-nsa-confirm-del>${esc(t('احذف ', 'Remove ') + sup.name)}</button>
        </div>
      `,
      onMount: (dlg, close) => {
        const cancel = dlg.querySelector('[data-nsa-close]'); if (cancel) cancel.focus();
        dlg.querySelector('[data-nsa-confirm-del]').addEventListener('click', () => { close(); handleRemoveSupplier(sup); });
      }
    });
  }

  function attachSectionEvents(section) {
    /* R119 (Nova 1): the table wrapper scrolls (overflow-x:auto) so an absolute menu was clipped to a white strip — the menu is fixed to the viewport, placed under «المزيد» (above it when there is no room), and closes on scroll / resize */
    const placeMenu = (d) => {
      const m = d.querySelector('.nsa-more-menu'), sm = d.querySelector('summary'); if (!m || !sm) return;
      m.style.visibility = 'hidden'; m.style.left = '0px'; m.style.top = '0px';
      const r = sm.getBoundingClientRect(), mw = m.offsetWidth, mh = m.offsetHeight, rtl = section.getAttribute('dir') !== 'ltr', vw = window.innerWidth, vh = window.innerHeight;
      /* R120 (Nova 4): the menu opens BESIDE its button, in the empty part of the row, so it never covers the «سداد» / «المزيد» buttons of the rows under it */
      let left = rtl ? r.left - mw - 10 : r.right + 10, top = r.top;
      if (left < 8 || left + mw > vw - 8) { left = Math.max(8, Math.min(rtl ? r.right - mw : r.left, vw - mw - 8)); top = r.bottom + 4; if (top + mh > vh - 8) top = Math.max(8, r.top - mh - 4); }
      else if (top + mh > vh - 8) top = Math.max(8, vh - 8 - mh);
      m.style.left = Math.round(left) + 'px'; m.style.top = Math.round(top) + 'px'; m.style.visibility = '';
    };
    section.addEventListener('toggle', (e) => { const d = e.target; if (d && d.matches && d.matches('details.nsa-more') && d.open) placeMenu(d); }, true);
    const closeMenus = () => section.querySelectorAll('details.nsa-more[open]').forEach((m) => m.removeAttribute('open'));
    section.addEventListener('input', (e) => { if (e.target && e.target.id === 'nsaSupSearch') { state.supQ = e.target.value; applySupFilter(); } });
    section.addEventListener('keydown', (e) => { if (e.key === 'Escape' && e.target && e.target.id === 'nsaSupSearch' && e.target.value) { e.preventDefault(); e.stopPropagation(); state.supQ = ''; e.target.value = ''; applySupFilter(); } }, true);
    section.addEventListener('keydown', (e) => { if (e.key !== 'Escape') return; const d = section.querySelector('details.nsa-more[open]'); if (!d) return; e.preventDefault(); e.stopPropagation(); const sm = d.querySelector('summary'); d.removeAttribute('open'); if (sm) sm.focus(); });
    window.addEventListener('resize', closeMenus);
    window.addEventListener('scroll', closeMenus, true);
    section.addEventListener('click', (e) => {
      state.flashIn = section.id === EXP_ID ? 'exp' : 'sup';
      section.querySelectorAll('details.nsa-more[open]').forEach((m) => { if (!m.contains(e.target)) m.removeAttribute('open'); });
      if (e.target.closest('[data-nsa-supclr]')) { state.supQ = ''; const i3 = section.querySelector('#nsaSupSearch'); if (i3) { i3.value = ''; i3.focus(); } applySupFilter(); return; }
      const dismissBtn = e.target.closest('[data-nsa-dismiss-flash]');
      if (dismissBtn) {
        state.flash = null;
        renderSection();
        return;
      }

      const tabBtn = e.target.closest('[data-nsa-tab]');
      if (tabBtn) {
        state.tab = tabBtn.getAttribute('data-nsa-tab');
        state.flash = null;
        renderSection();
        return;
      }

      const filterBtn = e.target.closest('[data-nsa-filter]');
      if (filterBtn) {
        state.expFilter = filterBtn.getAttribute('data-nsa-filter');
        renderSection();
        return;
      }

      { const tb = e.target.closest('[data-nsa-showtest]'); if (tb) { if (tb.getAttribute('data-nsa-showtest') === '0') localStorage.removeItem('novaShowTestV1'); else localStorage.setItem('novaShowTestV1', '1'); try { window.dispatchEvent(new StorageEvent('storage', { key: 'novaShowTestV1' })); } catch (_) { /* sync is cosmetic */ } renderSection(); return; } }
      const actBtn = e.target.closest('[data-nsa-act]');
      if (!actBtn) return;

      const act = actBtn.getAttribute('data-nsa-act');
      { const mm = actBtn.closest('details.nsa-more'); if (mm) mm.removeAttribute('open'); }
      const provider = getProvider();
      const acct = getAcct();
      if (!acct) return;

      if (act === 'addsup') {
        openAddSupplierDialog();
        return;
      }
      if (act === 'addexp') {
        openAddExpenseDialog();
        return;
      }

      const sid = actBtn.getAttribute('data-sid');
      if (sid) {
        const list = provider && typeof provider.suppliers === 'function' ? provider.suppliers() || [] : [];
        const sup = list.find((s) => String(s.id) === sid) || { id: sid, name: sid };
        if (act === 'inv') openInvoiceDialog(sup);
        else if (act === 'pay') openPaymentDialog(sup);
        else if (act === 'stmt') openStatementDialog(sup);
        else if (act === 'rename') openRenameSupplierDialog(sup);
        else if (act === 'recon') handleReconcileSupplier(sup);
        else if (act === 'del') confirmRemoveSupplier(sup);
        return;
      }

      const eid = actBtn.getAttribute('data-eid');
      if (eid) {
        const exp = acct.expenses().find((x) => x.id === eid);
        if (!exp) return;
        if (act === 'approve') openDecideExpenseDialog(exp, true);
        else if (act === 'reject') openDecideExpenseDialog(exp, false);
        else if (act === 'payexp') handlePayExpense(exp);
        else if (act === 'cancelexp') openCancelExpenseDialog(exp);
      }
    });
  }

  /* ---- Mount & MutationObserver ---- */
  function tryMount() {
    tryMountExpenses();
    if (document.getElementById(SECTION_ID)) return;
    if (typeof window.novaWantCard === 'function' && !window.novaWantCard(SECTION_ID)) return;
    // AUDIT-03 integration: #novaRetReasons exists only when there are sales; otherwise mount at the end of the open reports page
    const anchor = document.getElementById(ANCHOR_ID);
    const view = document.getElementById('novaPageView');
    const onReports = !!document.querySelector('.nova-tab.active[data-page="reports"],.nova-hostmark.active[data-page="reports"]');
    if (!anchor && !(onReports && view)) return;

    ensureStyles();
    let target = anchor ? (anchor.closest('.nova-panel') || anchor) : null;
    while (target && view && target.parentNode && target.parentNode !== view) target = target.parentNode;
    const section = document.createElement('section');
    section.id = SECTION_ID;
    section.className = 'nova-panel';
    section.setAttribute('aria-label', t('حسابات الموردين', 'Supplier Accounts'));

    if (target && target.parentNode) target.parentNode.insertBefore(section, target.nextSibling);
    else if (view) view.appendChild(section);
    attachSectionEvents(section);
    renderSection();
    focusSupSearch();
  }

  function expPrKey() { const r = window.novaRepRange && window.novaRepRange(); return r ? r.join('|') : ''; }
  function tryMountExpenses() {
    const had = document.getElementById(EXP_ID);
    if (had) { if (had.getAttribute('data-pr') !== expPrKey()) renderExpenses(); return; } // PER-ONE: a new page period redraws the list
    if (typeof window.novaWantCard === 'function' && !window.novaWantCard(EXP_ID)) return;
    const view = document.getElementById('novaPageView');
    const onReports = !!document.querySelector('.nova-tab.active[data-page="reports"],.nova-hostmark.active[data-page="reports"]');
    if (!(onReports && view) && !document.getElementById(ANCHOR_ID)) return;
    if (!view) return;
    ensureStyles();
    const section = document.createElement('section');
    section.id = EXP_ID;
    section.className = 'nova-panel';
    section.setAttribute('aria-label', t('المصروفات', 'Expenses'));
    view.appendChild(section);
    attachSectionEvents(section);
    renderExpenses();
  }

  /* R120 (Nova 5): opening «الموردين» from the rail puts the caret in the search field */
  document.addEventListener('click', (e) => { const b = e.target && e.target.closest && e.target.closest('#novaPageView .rep-secs .nx-item'); if (b) setTimeout(focusSupSearch, 60); }, true);
  function startObserver() {
    tryMount();
    if (!document.body) return;
    const observer = new MutationObserver(() => {
      if ((!document.getElementById(SECTION_ID) || !document.getElementById(EXP_ID)) && (document.getElementById(ANCHOR_ID) || document.querySelector('.nova-tab.active[data-page="reports"],.nova-hostmark.active[data-page="reports"]'))) {
        tryMount();
      }
    });
    observer.observe(document.body, { childList: true, subtree: true });
    window.addEventListener('nova-rsec-change', tryMount);
  }

  // SHIFT-SIMPLE (2026-11-29): the shift page's expense bar records a drawer expense through the same rules as the dialog
  // (up to QUICK_MAX: record + approve + pay from the drawer in one step; above it: waits for a manager's approval)
  window.novaExpenses = {
    list: function () { const acct = getAcct(); return acct ? acct.expenses() : []; },
    categories: function () { return CATEGORIES.map((c) => [c, CAT_LABELS[c]()]); },
    openDialog: openAddExpenseDialog,
    /* R213 2: a drawer expense is taken back ONLY through the approved + logged path of the shift screen: the expense is voided and its drawer line removed (the money is back in the expected cash) */
    voidFromDrawer: function (id, cashId, reason) {
      const acct = getAcct(); if (!acct) return false;
      try { acct.voidExpense(id, String(reason || t('إلغاء من شاشة الوردية', 'Cancelled from the shift screen'))); } catch (err) { return false; }
      if (cashId) cashRemove(cashId);
      renderSection();
      return true;
    },
    addFromDrawer: function (amount, reason, category) {
      if (!window.__nxExpOk) return { ok: false, error: t('المصروف من الدرج محتاج اعتماد صاحب أو مدير وسبب.', 'A drawer expense needs an approval and a reason.') };
      window.__nxExpOk = 0;
      const acct = getAcct(), provider = getProvider();
      if (!acct) return { ok: false, error: t('المصروفات مش جاهزة لسه.', 'Expenses are not ready yet.') };
      const user = (provider && typeof provider.currentUser === 'function' ? provider.currentUser() : null) || (provider && typeof provider.deviceOwner === 'function' ? provider.deviceOwner() : null);
      if (!user || !user.id) return { ok: false, error: ERR_LABELS['missing-user']() };
      const amt = parseAmount(amount);
      if (isNaN(amt)) return { ok: false, error: ERR_LABELS['bad-amount']() };
      const cat = CATEGORIES.indexOf(category) >= 0 ? category : 'other';
      const doc = String(reason || '').trim() || CAT_LABELS[cat]();
      const quickMax = typeof acct.addQuickExpense === 'function' ? acct.QUICK_MAX || 200 : 0;
      { const shut = drawerShut(); if (shut && quickMax && amt <= quickMax) return { ok: false, error: shut }; }
      try {
        if (quickMax && amt <= quickMax) {
          const id = acct.addQuickExpense({ id: genId('exp'), amount: amt, category: cat, document: doc, createdBy: String(user.id), note: '' });
          const x = acct.expenses().find((v) => v.id === id);
          if (x) handlePayExpense(x, { noUndo: true });
          return { ok: true, paid: true, id: id, cashId: cashLast() };
        }
        if (!(provider && typeof provider.currentUser === 'function' && provider.currentUser())) return { ok: false, error: ERR_LABELS['missing-user']() };
        acct.addExpense({ id: genId('exp'), amount: amt, category: cat, document: doc, createdBy: String(user.id), note: '' });
        renderSection();
        return { ok: true, pending: true };
      } catch (err) { return { ok: false, error: errMsg(err) }; }
    }
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', startObserver);
  } else {
    startObserver();
  }
})();