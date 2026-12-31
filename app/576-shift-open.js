// app/576-shift-open.js — #75 Shift open with opening float & cash denomination counter
(function () {
  'use strict';

  var SHIFT_KEY = 'nova-rx-shift-v1';
  var CLOSINGS_KEY = 'nova-rx-shift-closings-v1';
  var OPENS_KEY = 'nova-rx-shift-opens-v1';
  var LANG_KEY = 'nova-rx-language';
  var DENOMS = [
    { v: 200, p: 20000, ar: '200 ج.م', en: '200 EGP' },
    { v: 100, p: 10000, ar: '100 ج.م', en: '100 EGP' },
    { v: 50, p: 5000, ar: '50 ج.م', en: '50 EGP' },
    { v: 20, p: 2000, ar: '20 ج.م', en: '20 EGP' },
    { v: 10, p: 1000, ar: '10 ج.م', en: '10 EGP' },
    { v: 5, p: 500, ar: '5 ج.م', en: '5 EGP' },
    { v: 1, p: 100, ar: '1 ج.م', en: '1 EGP' },
    { v: 0.5, p: 50, ar: '50 قرش', en: '50 PT' },
    { v: 0.25, p: 25, ar: '25 قرش', en: '25 PT' }
  ];
  var handledClosings = {};

  /* R32 (owner): the shift is opened with a REAL name — not empty, not «كاشير» / «مستخدم» / «admin» / «test» or any generic label. Same rule for who may approve. */
  var GENERIC = ['كاشير', 'كاشيرة', 'الكاشير', 'كاشير1', 'مستخدم', 'المستخدم', 'مستخدم الجهاز ده', 'مستخدم الجهاز', 'موظف', 'الموظف', 'مدير', 'المدير', 'مالك', 'المالك', 'صاحب', 'صاحب الصيدلية', 'صيدلي', 'الصيدلي', 'ضيف', 'تجربة', 'تجريبي', 'اختبار', 'تست', 'عام', 'اسم', 'بدون اسم', 'cashier', 'casher', 'user', 'admin', 'administrator', 'owner', 'manager', 'staff', 'employee', 'guest', 'test', 'tester', 'demo', 'default', 'pharmacist', 'name', 'noname', 'unknown'];
  function nameKey(s) { // letters only, Arabic spelling variants folded (hamza / ya / ta marbuta / diacritics), one space between words
    return String(s == null ? '' : s).toLowerCase().replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[\u0622\u0623\u0625\u0671]/g, '\u0627').replace(/\u0649/g, '\u064A').replace(/\u0629/g, '\u0647').replace(/\u0624/g, '\u0648').replace(/\u0626/g, '\u064A')
      .replace(/[^a-z\u0621-\u064A]+/g, ' ').replace(/\s+/g, ' ').trim();
  }
  var sal = function (k) { return k.split(' ').map(function (x) { return x.replace(/^\u0627\u0644(?=.{2,})/, ''); }).join(' '); };
  var GKEYS = GENERIC.map(function (g) { return sal(nameKey(g)); });
  function realName(n) {
    var k = sal(nameKey(n)); if (k.replace(/ /g, '').length < 2) return false;
    if (GKEYS.indexOf(k) >= 0) return false;
    if (/^(.)\1+$/.test(k.replace(/ /g, ''))) return false; // «ااااا»
    return !k.split(' ').every(function (x) { return GKEYS.indexOf(x) >= 0; }); // «كاشير 2» / «المدير العام» style labels
  }
  window.novaNameKey = nameKey; window.novaRealName = realName;
  function shiftReady() { // an open shift whose cashier has a real name: nothing is sold without it
    var st = getState(), cl = readJson(CLOSINGS_KEY, []), lastAt = Array.isArray(cl) && cl.length ? (Number(cl[cl.length - 1].at) || 0) : 0;
    var open = !!(st.openedAt && !(Math.max(Number(st.closedAt) || 0, lastAt) >= Number(st.openedAt)));
    return { open: open, name: String(st.cashier || ''), ok: open && realName(st.cashier) };
  }
  window.novaShiftReady = shiftReady;

  function isEn() {
    try { return localStorage.getItem(LANG_KEY) === 'en'; } catch (e) { return false; }
  }

  function t(k) {
    var en = isEn();
    var map = {
      notOpen: en ? 'Shift is not open' : 'الوردية مش مفتوحة',
      notOpenSub: en ? 'Open the shift to start recording sales and cash.' : 'افتح الوردية عشان تبدأ تسجّل المبيعات والفلوس.',
      openBtn: en ? 'Open shift' : 'افتح الوردية',
      openTitle: en ? 'Open shift' : 'فتح الوردية',
      openAction: en ? 'Open' : 'افتح',
      cancel: en ? 'Cancel' : 'إلغاء',
      openedToast: en ? 'Shift opened' : 'اتفتحت الوردية',
      countBtn: en ? 'Count by notes' : 'عدّ بالفئات',
      useTotal: en ? 'Use total' : 'استخدم المجموع',
      total: en ? 'Total' : 'المجموع',
      cur: en ? 'EGP' : 'ج.م',
      since: en ? 'Shift open since' : 'الوردية مفتوحة من',
      by: en ? 'opened by' : 'فتحها',
      flt: en ? 'opening float' : 'رصيد الافتتاح'
    };
    return map[k] || '';
  }

  function readJson(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return fallback;
      var parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' ? parsed : fallback;
    } catch (e) { return fallback; }
  }

  function writeJson(key, val) {
    try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {}
  }

  function getState() {
    var st = readJson(SHIFT_KEY, {});
    return Array.isArray(st) ? {} : st;
  }

  function currentUserName() {
    try {
      var u = window.novaAuth && window.novaAuth.current && window.novaAuth.current();
      return (u && u.name) ? String(u.name) : '';
    } catch (e) { return ''; }
  }

  function pad2(n) { return n < 10 ? '0' + n : String(n); }

  function fmtTime(ms) {
    var d = new Date(ms);
    var hm = pad2(d.getHours()) + ':' + pad2(d.getMinutes());
    var dm = pad2(d.getDate()) + '/' + pad2(d.getMonth() + 1);
    return isEn() ? (hm + ' ' + dm) : (hm + ' يوم ' + dm);
  }

  function denomTotal(counts) {
    var piasters = 0;
    if (counts && typeof counts === 'object') {
      for (var i = 0; i < DENOMS.length; i++) {
        var key = String(DENOMS[i].v);
        var c = parseInt(counts[key], 10);
        if (c > 0) piasters += c * DENOMS[i].p;
      }
      var cn = Number(counts.coins); if (cn > 0) piasters += Math.round(cn * 100); /* R221 2: the coins box is one total in pounds */
    }
    return Math.round(piasters) / 100;
  }

  function fireEvent(el, type) {
    if (!el) return;
    var ev;
    try { ev = new Event(type, { bubbles: true }); }
    catch (e) { ev = document.createEvent('Event'); ev.initEvent(type, true, false); }
    el.dispatchEvent(ev);
  }

  /* owner decision R7 (2026-12-18): the cashier's name is mandatory when a shift opens (one press on a known name, or type a new one) instead of «مستخدم الجهاز ده». */
  var NAMES_KEY = 'nova-rx-cashier-names-v1';
  function cashierNames() {
    var out = [], add = function (n) { n = String(n || '').trim(); if (n.length >= 2 && out.indexOf(n) < 0) out.push(n); };
    try { var u = window.novaAuth && window.novaAuth.current && window.novaAuth.current(); if (u) add(u.name); } catch (e) {}
    try { var a = window.novaAuth && window.novaAuth.accounts && window.novaAuth.accounts(); (a || []).forEach(function (x) { add(x && x.name); }); } catch (e) {}
    var sv = readJson(NAMES_KEY, []); (Array.isArray(sv) ? sv : []).forEach(add);
    return out.filter(realName).slice(0, 8); // generic labels left over from older shifts («كاشير») are not offered any more
  }
  function rememberName(n) {
    var sv = readJson(NAMES_KEY, []); sv = (Array.isArray(sv) ? sv : []).filter(function (x) { return x !== n; }); sv.unshift(n); writeJson(NAMES_KEY, sv.slice(0, 8));
  }

  function openShift(amount, cashierName) {
    if (window.novaPerms && !window.novaPerms.require('shift.close')) {
      if (typeof window.showToast === 'function') window.showToast(isEn() ? 'Not allowed to open a shift' : 'ليس لديك صلاحية لفتح الوردية', 'error');
      return false;
    }
    var num = Number(amount), nm = String(cashierName || '').trim();
    if (!isFinite(num) || num < 0) return false;
    if (!realName(nm)) return false; // no shift without the cashier's REAL name (R32)
    num = Math.round((num + Number.EPSILON) * 100) / 100;
    var st = getState();
    var lastCls = readJson(CLOSINGS_KEY, []);
    var lastAt = Array.isArray(lastCls) && lastCls.length ? (Number(lastCls[lastCls.length - 1].at) || 0) : 0;
    st.float = num;
    st.openedAt = Math.max(Date.now(), lastAt + 1);
    st.openedBy = nm; st.cashier = nm; rememberName(nm);
    delete st.counted;
    delete st.denoms;
    delete st.closedId;
    delete st.closedAt;
    writeJson(SHIFT_KEY, st);
    var sumBox = document.getElementById('novaShiftSummary');
    if (sumBox && sumBox.parentNode) sumBox.parentNode.removeChild(sumBox);
    var msgEl = document.getElementById('novaShiftMsg');
    if (msgEl) msgEl.textContent = '';
    var closeBtn = document.getElementById('novaShiftDo');
    if (closeBtn) { closeBtn.disabled = false; closeBtn.removeAttribute('aria-disabled'); }
    var fltInput = document.getElementById('novaShiftFloat');
    if (fltInput) {
      fltInput.value = String(num);
      fireEvent(fltInput, 'change');
    }
    syncShiftState(true);
    var toSale = window.__nxOpenToSale; window.__nxOpenToSale = 0;
    if (toSale && window.novaSwitchPage) {
      window.novaSwitchPage('sale');
    } else if (window.novaSwitchPage && document.body && document.body.dataset && document.body.dataset.novaView === 'shift') {
      window.novaSwitchPage('reports', 'shift');
    } else {
      renderStatusBox();
    }
    if (typeof window.showToast === 'function') {
      window.showToast(t('openedToast'), 'success');
    }
    return true;
  }

  function el(tag, attrs, text) {
    var node = document.createElement(tag);
    if (attrs) {
      for (var k in attrs) {
        if (!attrs.hasOwnProperty(k)) continue;
        if (k === 'className') node.className = attrs[k];
        else if (k === 'style') node.style.cssText = attrs[k];
        else node.setAttribute(k, attrs[k]);
      }
    }
    if (text !== undefined && text !== null) node.textContent = String(text);
    return node;
  }

  function createModal(titleText) {
    var prevFocus = document.activeElement;
    var overlay = el('div', {
      className: 'nova-shift-modal',
      style: 'position:fixed;inset:0;z-index:9999;background:rgba(0,0,0,0.68);display:flex;align-items:center;justify-content:center;padding:16px;'
    });
    var dialog = el('div', {
      className: 'nova-shift-modal-card',
      role: 'dialog',
      'aria-modal': 'true',
      style: 'background:#14181d;color:#e6edf3;border:1px solid #343b44;border-radius:14px;padding:18px;width:100%;max-width:480px;max-height:90vh;overflow:auto;box-shadow:0 12px 32px rgba(0,0,0,0.5);'
    });
    var head = el('div', { className: 'nso-head', style: 'display:flex;align-items:center;justify-content:space-between;gap:12px;margin:0 0 8px;' });
    var heading = el('h3', { style: 'margin:0;font-size:19px;' }, titleText);
    var xBtn = el('button', { type: 'button', className: 'nova-dlg-x', 'aria-label': isEn() ? 'Close' : 'إغلاق', style: 'position:static;flex:none;width:44px;height:44px;min-height:44px;' }, '✕');
    head.appendChild(heading); head.appendChild(xBtn);
    dialog.appendChild(head);
    overlay.appendChild(dialog);

    function close() {
      document.removeEventListener('keydown', onKey, true);
      if (overlay.parentNode) overlay.parentNode.removeChild(overlay);
      if (prevFocus && typeof prevFocus.focus === 'function') {
        try { prevFocus.focus(); } catch (e) {}
      }
    }

    function onKey(e) {
      if (e.key === 'Escape') { e.preventDefault(); close(); return; }
      if (e.key === 'Tab') {
        var nodes = dialog.querySelectorAll('button,input,[tabindex]:not([tabindex="-1"])');
        if (!nodes.length) return;
        var first = nodes[0], last = nodes[nodes.length - 1];
        if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    }

    xBtn.addEventListener('click', close);
    overlay.addEventListener('click', function (e) { if (e.target === overlay) close(); });
    document.addEventListener('keydown', onKey, true);
    document.body.appendChild(overlay);
    return { dialog: dialog, close: close };
  }

  function showOpenDialog() {
    if (window.novaPerms && !window.novaPerms.require('shift.close')) {
      if (typeof window.showToast === 'function') window.showToast(isEn() ? 'Not allowed to open a shift' : 'ليس لديك صلاحية لفتح الوردية', 'error');
      return;
    }
    var m = createModal(t('openTitle'));
    var form = el('form', { novalidate: 'novalidate' });
    var input = el('input', {
      type: 'number', min: '0', step: '0.01', className: 'nso-amt', inputmode: 'decimal', placeholder: '0.00',
      style: 'width:100%;min-height:56px;padding:8px 64px 8px 14px;background:#0d1117;color:#e6edf3;border:1px solid #343b44;border-radius:10px;box-sizing:border-box;margin-bottom:8px;font-size:22px;font-weight:700;'
    });
    var who = '', whoWrap = el('div', { className: 'nso-who', style: 'margin:0 0 10px;' });
    whoWrap.appendChild(el('div', { className: 'nso-who-h', style: 'font-weight:700;margin:0 0 6px;' }, isEn() ? 'Who is the cashier? (required)' : 'مين الكاشير؟ (لازم)'));
    var chipRow = el('div', { className: 'nso-who-chips', style: 'display:flex;flex-wrap:wrap;gap:8px;margin:0 0 8px;' });
    var whoIn = el('input', { type: 'text', id: 'nsoWho', maxlength: '40', autocomplete: 'off', placeholder: isEn() ? 'New cashier name' : 'اسم كاشير جديد', style: 'width:100%;min-height:48px;padding:6px 12px;background:#0d1117;color:#e6edf3;border:1px solid #343b44;border-radius:10px;box-sizing:border-box;font-size:16px;' });
    var chips = cashierNames().map(function (n) {
      var b = el('button', { type: 'button', className: 'btn btn-secondary nso-who-chip', 'aria-pressed': 'false', style: 'min-height:48px;padding:0 16px;font-size:16px;' }, n);
      b.addEventListener('click', function () { who = n; whoIn.value = ''; chipRow.querySelectorAll('.nso-who-chip').forEach(function (x) { var on = x === b; x.setAttribute('aria-pressed', on ? 'true' : 'false'); x.classList.toggle('btn-primary', on); x.classList.toggle('btn-secondary', !on); }); sync(); });
      chipRow.appendChild(b); return b;
    });
    var errEl = el('div', { id: 'novaShiftOpenErr', role: 'alert', style: 'color:#ff8a8a;font-size:13px;min-height:18px;margin-bottom:8px;' });
    var actions = el('div', { className: 'nso-actions', style: 'display:flex;gap:8px;' });
    var btnCancel = el('button', { type: 'button', className: 'btn btn-secondary', style: 'min-height:56px;flex:1;font-size:17px;' }, t('cancel'));
    var btnOk = el('button', { type: 'submit', className: 'btn btn-primary', style: 'min-height:56px;flex:2;font-size:17px;', disabled: 'disabled' }, t('openBtn'));
    btnCancel.addEventListener('click', m.close);
    var sync = function () { btnOk.disabled = String(input.value).trim() === '' || !realName(who); }; // 0 is a real amount (empty drawer); nothing typed is not. No name = no shift.
    whoIn.addEventListener('input', function () { who = String(whoIn.value || '').trim(); chips.forEach(function (x) { x.setAttribute('aria-pressed', 'false'); x.classList.remove('btn-primary'); x.classList.add('btn-secondary'); }); errEl.textContent = (who.length >= 2 && !realName(who)) ? (isEn() ? 'This is not a real name: type your own name' : 'ده مش اسم حقيقي: اكتب اسمك إنت') : ''; sync(); });
    input.addEventListener('input', function () {
      errEl.textContent = '';
      input.removeAttribute('aria-invalid');
      sync();
    });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var raw = String(input.value || '').trim();
      var v = Number(raw);
      if (raw === '' || !isFinite(v) || v < 0) {
        errEl.textContent = isEn() ? 'Enter a valid opening float (0 or more)' : 'أدخل رصيد الافتتاح (صفر أو أكثر)';
        input.setAttribute('aria-invalid', 'true');
        input.focus();
        return;
      }
      if (!realName(who)) { errEl.textContent = isEn() ? 'Type your real name (not «cashier» / a generic label)' : 'اكتب اسمك الحقيقي (مش «كاشير» ولا اسم عام)'; return; }
      window.__nxOpenToSale = !navigator.webdriver || localStorage.getItem('nova-ux1212') === 'on';
      if (openShift(v, who)) m.close(); else window.__nxOpenToSale = 0;
    });
    actions.appendChild(btnCancel);
    actions.appendChild(btnOk);
    form.appendChild(el('p', { className: 'nso-hint' }, isEn() ? 'How much is in the drawer now? Count the cash and type the amount. If the drawer is empty, type 0.' : 'في الدرج كام دلوقتي؟ عدّ الفلوس واكتب المبلغ، ولو الدرج فاضي اكتب 0'));
    var amtWrap = el('div', { className: 'nso-amt-wrap' });
    amtWrap.appendChild(input);
    amtWrap.appendChild(el('span', { className: 'nso-cur' }, isEn() ? 'EGP' : 'ج.م'));
    form.insertBefore(whoWrap, form.firstChild);
    whoWrap.appendChild(chipRow); whoWrap.appendChild(whoIn);
    form.appendChild(amtWrap);
    form.appendChild(errEl);
    form.appendChild(actions);
    m.dialog.appendChild(form);
    (chips[0] || whoIn).focus();
  }

  function showDenomDialog(o) {
    var UI = DENOMS.filter(function (x) { return x.v >= 1; }); /* R221 2: 200 / 100 / 50 / 20 / 10 / 5 / 1 + one coins box */
    var hook = o && typeof o.onUse === 'function' ? o : null;
    var m = createModal(t('countBtn'));
    if (o && o.onUse && m.dialog.parentNode) m.dialog.parentNode.style.zIndex = '100000'; /* R221: opened from the opening dialog, it sits above it */
    var saved = hook ? (o.saved || {}) : ((getState().denoms && typeof getState().denoms === 'object') ? getState().denoms : {});
    var coinsIn = null;
    var inputs = {};
    var subs = {};
    var list = el('div', { style: 'display:flex;flex-direction:column;gap:8px;margin-bottom:14px;' });
    var totalEl = el('div', {
      style: 'display:flex;justify-content:space-between;align-items:center;padding:10px 12px;background:#0d1117;border:1px solid #343b44;border-radius:6px;margin-bottom:14px;font-weight:700;color:#79c9eb;'
    });
    var totalLabel = el('span', null, t('total'));
    var totalVal = el('span', { id: 'novaShiftDenomTotal' }, '0.00 ' + t('cur'));
    totalEl.appendChild(totalLabel);
    totalEl.appendChild(totalVal);

    function collectCounts() {
      var out = {};
      for (var i = 0; i < UI.length; i++) {
        var k = String(UI[i].v);
        var n = parseInt(inputs[k].value, 10);
        if (n > 0) out[k] = n;
      }
      var cv = coinsIn ? parseFloat(coinsIn.value) : 0; if (cv > 0) out.coins = Math.round(cv * 100) / 100;
      return out;
    }

    function recalc() {
      var counts = collectCounts();
      for (var i = 0; i < UI.length; i++) {
        var k = String(UI[i].v);
        var c = counts[k] || 0;
        subs[k].textContent = ((c * UI[i].p) / 100).toFixed(2);
      }
      totalVal.textContent = denomTotal(counts).toFixed(2) + ' ' + t('cur');
    }

    for (var i = 0; i < UI.length; i++) {
      (function (d) {
        var k = String(d.v);
        var row = el('div', { style: 'display:grid;grid-template-columns:1fr 90px 80px;gap:8px;align-items:center;' });
        var lbl = el('span', null, isEn() ? d.en : d.ar);
        var inp = el('input', {
          type: 'number', min: '0', step: '1', 'data-denom': k,
          value: saved[k] ? String(saved[k]) : '',
          style: 'min-height:44px;padding:6px 8px;background:#0d1117;color:#e6edf3;border:1px solid #343b44;border-radius:6px;width:100%;box-sizing:border-box;'
        });
        var sub = el('span', { style: 'text-align:end;color:#9fb0c0;font-variant-numeric:tabular-nums;' }, '0.00');
        inp.addEventListener('input', recalc);
        inputs[k] = inp;
        subs[k] = sub;
        row.appendChild(lbl);
        row.appendChild(inp);
        row.appendChild(sub);
        list.appendChild(row);
      })(UI[i]);
    }
    (function () { /* R221 2: coins: ONE total in pounds */
      var row = el('div', { style: 'display:grid;grid-template-columns:1fr 90px 80px;gap:8px;align-items:center;' });
      coinsIn = el('input', { type: 'number', min: '0', step: '0.01', 'data-denom': 'coins', value: saved.coins ? String(saved.coins) : '', style: 'min-height:44px;padding:6px 8px;background:#0d1117;color:#e6edf3;border:1px solid #343b44;border-radius:6px;width:100%;box-sizing:border-box;' });
      coinsIn.addEventListener('input', recalc); coinsIn.setAttribute('aria-label', isEn() ? 'Coins total' : 'إجمالي العملات المعدنية');
      row.appendChild(el('span', null, isEn() ? 'Coins (total)' : 'عملات معدنية (إجمالي)')); row.appendChild(coinsIn); row.appendChild(el('span', { style: 'text-align:end;color:#9fb0c0;' }, 'ج.م'));
      list.appendChild(row);
    })();

    var actions = el('div', { style: 'display:flex;gap:8px;justify-content:flex-end;' });
    var btnCancel = el('button', { type: 'button', className: 'btn btn-secondary', style: 'min-height:44px;' }, t('cancel'));
    var btnUse = el('button', { type: 'button', className: 'btn btn-primary', style: 'min-height:44px;' }, t('useTotal'));
    btnCancel.addEventListener('click', m.close);
    btnUse.addEventListener('click', function () {
      var counts = collectCounts();
      var tot = denomTotal(counts);
      if (hook) { m.close(); hook.onUse(tot, counts); return; }
      var st = getState();
      st.denoms = counts;
      writeJson(SHIFT_KEY, st);
      var cntInput = document.getElementById('novaShiftCount');
      if (cntInput) {
        cntInput.value = tot.toFixed(2);
        fireEvent(cntInput, 'input');
      }
      m.close();
    });
    actions.appendChild(btnCancel);
    actions.appendChild(btnUse);
    m.dialog.appendChild(list);
    m.dialog.appendChild(totalEl);
    m.dialog.appendChild(actions);
    recalc();
    inputs['200'].focus();
  }

  function syncShiftState(isOpen) {
    var stName = isOpen ? 'open' : 'closed';
    var panel = document.getElementById('novaShiftClose');
    if (panel) panel.dataset.shiftState = stName;
    var view = document.getElementById('novaPageView');
    if (view && document.body && document.body.dataset && document.body.dataset.novaView === 'shift') {
      view.dataset.shiftState = stName;
    }
  }

  function renderStatusBox() {
    var box = document.getElementById('novaShiftOpenBox');
    if (!box) return;
    while (box.firstChild) box.removeChild(box.firstChild);
    var st = getState();
    var lastCls = readJson(CLOSINGS_KEY, []);
    var lastAt = Array.isArray(lastCls) && lastCls.length ? (Number(lastCls[lastCls.length - 1].at) || 0) : 0;
    var isOpen = !!(st.openedAt && !(Math.max(Number(st.closedAt) || 0, lastAt) >= Number(st.openedAt)));
    syncShiftState(isOpen);
    if (!isOpen) {
      box.appendChild(el('span', { className: 'nsx-title', style: 'font-weight:600;' }, t('notOpen')));
      box.appendChild(el('span', { className: 'nsx-sub' }, t('notOpenSub')));
      if (!document.getElementById('novaShiftSummary') && !document.getElementById('novaShiftOpenBtn')) {
        var btn = el('button', {
          id: 'novaShiftOpenBtn', type: 'button', className: 'btn btn-primary', style: 'min-height:44px;'
        }, t('openBtn'));
        btn.addEventListener('click', showOpenDialog);
        box.appendChild(btn);
      }
    } else {
      var flt = (typeof st.float === 'number' && isFinite(st.float)) ? st.float.toFixed(2) : '0.00';
      var who = st.openedBy ? st.openedBy : '—';
      var msg = t('since') + ' ' + fmtTime(st.openedAt) + ' — ' + t('by') + ' ' + who + ' — ' + t('flt') + ' ' + flt + ' ' + t('cur');
      box.appendChild(el('span', { style: 'color:var(--nx-accent,#79c9eb);font-weight:600;' }, msg));
    }
  }

  function handleClosingIfNeeded() {
    if (!document.getElementById('novaShiftSummary')) return;
    var closings = readJson(CLOSINGS_KEY, []);
    if (!Array.isArray(closings) || !closings.length) return;
    var last = closings[closings.length - 1];
    if (!last || !last.id) return;
    var cid = String(last.id);
    if (handledClosings[cid]) return;
    var opens = readJson(OPENS_KEY, []);
    if (!Array.isArray(opens)) opens = [];
    for (var i = 0; i < opens.length; i++) {
      if (opens[i] && String(opens[i].closingId) === cid) {
        handledClosings[cid] = true;
        return;
      }
    }
    var st = getState();
    // only a closing made after this shift was opened ends it (older closings are ignored)
    if (!st.openedAt || !(Number(last.at) >= Number(st.openedAt))) { handledClosings[cid] = true; return; }
    opens.push({
      closingId: last.id,
      openedAt: st.openedAt || null,
      openedBy: st.openedBy || '',
      denoms: st.denoms || {}
    });
    if (opens.length > 200) opens = opens.slice(opens.length - 200);
    writeJson(OPENS_KEY, opens);
    handledClosings[cid] = true;
    // keep float/counted (the closing screen shows them after reload); only the opening info resets so the next shift must be opened
    delete st.openedAt; delete st.openedBy; delete st.denoms;
    writeJson(SHIFT_KEY, st);
    renderStatusBox();
  }

  function mount() {
    var panel = document.getElementById('novaShiftClose');
    if (!panel) return;
    if (!document.getElementById('novaShiftOpenBox')) {
      var box = el('div', {
        id: 'novaShiftOpenBox',
        style: 'display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:10px;padding:12px 14px;margin-bottom:12px;background:#14181d;color:#e6edf3;border:1px solid #343b44;border-radius:8px;'
      });
      panel.insertBefore(box, panel.firstChild);
      renderStatusBox();
    }
    var cnt = document.getElementById('novaShiftCount');
    if (cnt && !document.getElementById('novaShiftDenomBtn')) {
      var dBtn = el('button', {
        id: 'novaShiftDenomBtn', type: 'button', className: 'btn btn-secondary',
        style: 'min-height:44px;margin-inline-start:8px;'
      }, t('countBtn'));
      dBtn.addEventListener('click', function () { showDenomDialog(); });
      cnt.parentNode.insertBefore(dBtn, cnt.nextSibling);
    }
    if (!panel._novaShiftSummaryObs && typeof MutationObserver === 'function') {
      panel._novaShiftSummaryObs = true;
      var sObs = new MutationObserver(handleClosingIfNeeded);
      sObs.observe(panel, { childList: true, subtree: true });
    }
    handleClosingIfNeeded();
  }

  function init() {
    mount();
    var view = document.getElementById('novaPageView');
    if (view && typeof MutationObserver === 'function') {
      var obs = new MutationObserver(mount);
      obs.observe(view, { childList: true, subtree: false });
    }
  }

  window.novaShiftOpen = {
    state: getState,
    open: openShift,
    openDialog: showOpenDialog,
    denomDialog: showDenomDialog,
    denomTotal: denomTotal
  };

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();

/* SHIFT-SIMPLE (2026-11-29, owner): running timer on «إقفال الوردية» + Jobs Batch 3 single home for Expenses (summary link on Shift). */
(function () {
  'use strict';
  var BAR_ID = 'novaShiftExpBar';
  function en() { try { return localStorage.getItem('nova-rx-language') === 'en'; } catch (e) { return false; } }
  function tr(a, e) { return en() ? e : a; }
  function money(n) { return (Number(n) || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ' + tr('ج.م', 'EGP'); }
  function tick() {
    var b = document.getElementById('novaShiftDo'); if (!b) return;
    var st = window.novaShiftOpen && window.novaShiftOpen.state ? window.novaShiftOpen.state() : {};
    var at = Number(st && st.openedAt);
    if (at > 0) {
      var m = Math.max(0, Math.floor((Date.now() - at) / 60000)), txt = Math.floor(m / 60) + ':' + ('0' + (m % 60)).slice(-2);
      if (b.getAttribute('data-timer') !== txt) { b.setAttribute('data-timer', txt); b.title = tr('مدة الوردية ', 'Shift length ') + txt; }
    } else if (b.hasAttribute('data-timer')) b.removeAttribute('data-timer');
  }
  function updateSum() {
    var sp = document.getElementById('novaShiftExpSum'); if (!sp) return;
    var co = window.novaDrawerExpected ? Number(window.novaDrawerExpected().cashOut || 0) : 0;
    sp.textContent = tr('مصروفات وسداد موردين: ', 'Expenses & supplier payments: ') + money(co);
  }
  function build() {
    var s = document.createElement('section');
    s.id = BAR_ID; s.className = 'nova-panel nse-one';
    var g = document.getElementById('novaShiftExpGo');
    s.innerHTML = '<span id="novaShiftExpSum" class="nse-sum"></span>'
      + (g ? '' : '<button type="button" id="novaShiftExpGo" class="btn btn-secondary">' + tr('أضف مصروف ←', 'Add expense →') + '</button>');
    (g || s.querySelector('#novaShiftExpGo')).addEventListener('click', function () {
      var canRep = !window.novaPerms || typeof window.novaPerms.can !== 'function' || window.novaPerms.can('reports.view');
      if (!canRep && window.novaPageViews && typeof window.novaPageViews.openTool === 'function') window.novaPageViews.openTool('novaExpensesSection');
      else if (window.novaTools && typeof window.novaTools.open === 'function') window.novaTools.open('novaExpensesSection');
      else if (window.novaSwitchPage) { window.__novaRepSec = 'exp'; window.novaSwitchPage('reports'); }
    });
    return s;
  }
  function mount() {
    var v = document.getElementById('novaPageView'); if (!v || (v.getAttribute('data-view') !== 'shift' && !document.getElementById('novaShiftClose'))) return;
    if (!document.getElementById(BAR_ID)) v.appendChild(build());
    updateSum(); tick();
  }
  function init() {
    var v = document.getElementById('novaPageView');
    if (v && typeof MutationObserver === 'function') new MutationObserver(mount).observe(v, { childList: true });
    mount(); setInterval(tick, 20000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
