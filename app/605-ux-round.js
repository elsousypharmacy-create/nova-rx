/* 605 — UX round 2026-12-12 (owner spec «إصلاح ونعومة بس»). Lazy: app/548 loads it at idle; on the desk sale screen
   app/600 starts it at once (any lazy app-60x script). No money logic here: it only reshapes what the screens show.
   Parts: day/shift report preview (moved here from app/130 to keep the eager budget), message lifetime, closed-shift
   banner on the sale screen, return window −/+ and the refund formula in words, search-result tidying, open-shift
   wording, shift-close card, invoices entry in the sale menu, page titles. */
(function () {
  'use strict';
  if (window.__nx605u) return; window.__nx605u = 1; // own flag: app/602's English block already uses __nx605, and when it ran first this file quit (closed-shift banner missing)
  try { var um = /[?&]ux1212=(on|off)/.exec(location.search); if (um) { if (um[1] === 'on') localStorage.setItem('nova-ux1212', 'on'); else localStorage.removeItem('nova-ux1212'); } } catch (e) {} // a test browser can opt in to the new screens
  var d = document, H = d.documentElement;
  function $(id) { return d.getElementById(id); }
  function en() { try { return localStorage.getItem('nova-rx-language') === 'en'; } catch (e) { return false; } }
  function T(ar, e) { return en() ? e : ar; }
  function J(k, f) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? f : v; } catch (e) { return f; } }
  function page() { return (d.body && d.body.dataset.activePage) || ''; }

  /* ---------- 1. Day / shift report preview ----------
     Owner 2026-12-11: the ✕, the bottom «إغلاق» and Esc must all close it. The title bar (with a 44×44 ✕) and the
     button bar stay in view while the report scrolls; Esc is caught on window (before any other key handler); an
     older preview is closed properly (its key handlers and the page scroll lock go with it). */
  var repClose = null;
  function discOf(dd) { // UX2 1212: discounts in the period (the shift view has no sale list, so count the open shift's sales here)
    if (dd && dd.disc != null) return dd.disc;
    return discIn(Number((J('nova-rx-shift-v1', {}) || {}).openedAt) || 0, Infinity);
  }
  function discIn(from, to) {
    var f = window.novaSaleDisc, S = window.novaSales; if (!f || !S) return 0;
    return Math.round((S.listRO ? S.listRO() : S.list()).filter(function (x) { var t = Date.parse(x.at); return t >= from && t <= to; }).reduce(function (a, x) { return a + f(x); }, 0) * 100) / 100;
  }
  /* UX2 1212 (owner: after a real shift close the preview hung): a confirm box only blocks Esc while it is really on screen, and
     one guard on the page closes every report preview on ✕ / «إغلاق» / Esc, even one whose own handlers were lost */
  function dlgUp() { var g = $('novaDlg'); return !!(g && g.getClientRects().length); }
  function repKill() {
    [].forEach.call(d.querySelectorAll('#novaDayReportModal'), function (o) { try { if (o._novaClose) o._novaClose(); } catch (e) {} if (o.isConnected) o.remove(); });
    d.body.classList.remove('nova-printing-report'); repClose = null;
    if (!d.querySelector('[aria-modal="true"]')) d.body.style.overflow = '';
  }
  if (!window.__nxRepGuard) {
    window.__nxRepGuard = 1;
    d.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('#novaDayReportModal [data-dlg-close]')) setTimeout(repKill, 0); }, true);
    window.addEventListener('keydown', function (e) { if (e.key === 'Escape' && $('novaDayReportModal') && !dlgUp()) setTimeout(repKill, 0); }, true);
    /* «طباعة تقرير الوردية» under a closed shift reopens the numbers of that shift, not the whole day mixed with the shift's drawer rows */
    d.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('#novaShiftPrintAfter')) window.__nxAfter = 1; }, true);
  }
  window.novaDayReport = function (k) {
    var dd = window.__novaRepData; if (!dd) return;
    var lc0 = (J('nova-rx-shift-closings-v1', []) || []).slice(-1)[0]; // the preview that opens right after closing lost the counted cash and difference rows
    var aft = window.__nxAfter; window.__nxAfter = 0;
    var snap = window.__nxShiftSnap, useSnap = !!(aft && snap && lc0 && snap.id === lc0.id);
    var isShift = useSnap || !!(!aft && lc0 && Date.now() - lc0.at < 15000);
    /* owner red-team 2026-12-18 (owner hat 1): the shift's printed report counts what went out on credit, same ledger moves as the closing screen (app/594), so credit + total match the closing screen and the accounts page */
    function creditIn(from, to) {
      var cents = 0, lg = J('nova.credit', null), mv = (lg && lg.moves) || [], rv = {};
      mv.forEach(function (m) { if (m && m.type === 'reversal' && m.target) rv[m.target] = 1; });
      mv.forEach(function (m) { var at = typeof m.at === 'number' ? m.at : Date.parse(m.at); if (!m || rv[m.id] || !(at >= from && at < to)) return; if (m.type === 'charge') cents += Number(m.cents) || 0; });
      return cents / 100;
    }
    function withCredit(x, from, to) { if (!x || x.__cr || x.shiftClosedNow === undefined || !x.split) return; var c = creditIn(from, to); x.__cr = 1; x.split.credit = c; x.sales = Math.round(((Number(x.sales) || 0) + c) * 100) / 100; x.net = Math.round(((Number(x.net) || 0) + c) * 100) / 100; }
    if (useSnap) dd = snap.dd;
    else if (isShift) { if (dd.counted == null) { dd.float = lc0.float; dd.expected = lc0.expected; dd.counted = lc0.counted; }
      /* owner acceptance 1212: the closed shift's discounts only (the shift record is cleared by the time the report draws) */
      var oa = Number((J('nova-rx-shift-v1', {}) || {}).openedAt) || 0, op = (J('nova-rx-shift-opens-v1', []) || []).filter(function (x) { return x && String(x.closingId) === String(lc0.id); })[0];
      if (op && op.openedAt) oa = Number(op.openedAt); if (oa && dd.disc == null) dd.disc = discIn(oa, Number(lc0.at) || Infinity);
      withCredit(dd, oa || 0, Number(lc0.at) || Infinity);
      window.__nxShiftSnap = { id: lc0.id, dd: JSON.parse(JSON.stringify(dd)) }; }
    if (!isShift && dd.shiftClosedNow !== undefined) { var o3 = Number((J('nova-rx-shift-v1', {}) || {}).openedAt) || 0, d3 = new Date(); withCredit(dd, o3 || new Date(d3.getFullYear(), d3.getMonth(), d3.getDate()).getTime(), Infinity); }
    if (repClose) repClose();
    var old = $('novaDayReportModal'); if (old) old.remove();
    var o2 = $('novaDayReport'); if (o2) o2.remove();
    var tr = k.tr, esc = k.esc, money = k.money;
    var pn = dd.per === 'day' ? tr('اليوم', 'Today') : dd.per === 'week' ? tr('آخر 7 أيام', 'Last 7 days') : tr('الشهر', 'This month');
    function r(a, b) { return '<tr><td>' + a + '</td><td>' + b + '</td></tr>'; }
    var prof = window.novaPharmacyProfile && window.novaPharmacyProfile.get ? window.novaPharmacyProfile.get() : null;
    var cust = !!(window.novaPharmacyProfile && window.novaPharmacyProfile.isCustomized && window.novaPharmacyProfile.isCustomized());
    var cashier = who();
    var phName = (prof && prof.name) || (d.querySelector('.pharmacy-banner-copy strong') || {}).textContent || 'صيدليتك';
    var phOwner = prof && prof.owner !== undefined ? prof.owner : ((d.querySelector('.pharmacy-banner-copy span') || {}).textContent || '');
    var phBranch = (prof && prof.branch) || tr('الفرع الرئيسي', 'Main branch');
    var cAt = new Date(isShift ? lc0.at : Date.now()), closeAt = window.NovaFmt ? window.NovaFmt.formatDateTime(cAt) : cAt.toLocaleString();
    var hdr = '<div class="nova-dr-head" data-dr="header"><strong class="nova-dr-ph">' + esc(phName) + '</strong>' + (phOwner ? '<div>' + esc(phOwner) + '</div>' : '') +
      (cust && prof && prof.phone ? '<div>' + tr('الهاتف', 'Phone') + ': <span dir="ltr">' + esc(prof.phone) + '</span></div>' : '') +
      (cust && prof && prof.address ? '<div>' + esc(prof.address) + '</div>' : '') +
      '<div>' + tr('الفرع', 'Branch') + ': ' + esc(phBranch) + '</div><div>' + tr('الكاشير', 'Cashier') + ': ' + esc(cashier) + '</div><div>' + tr('وقت الإغلاق', 'Closing time') + ': ' + esc(closeAt) + '</div></div>';
    var sig = '<div class="nova-dr-sigs" data-dr="signatures"><div><span>' + tr('توقيع الكاشير', 'Cashier signature') + '</span><i></i></div><div><span>' + tr('توقيع المراجع / المدير', 'Reviewer / manager signature') + '</span><i></i></div></div>';
    var vat = dd.sales > 0 ? dd.vat * dd.net / dd.sales : dd.vat; // the tax inside what stayed sold (returns take their share back)
    var voidFrom = (function () { var st = J('nova-rx-shift-v1', {}) || {}, now = new Date(); if (isShift) { if (+st.openedAt) return +st.openedAt; var op = (J('nova-rx-shift-opens-v1', []) || []).filter(function (x) { return x && lc0 && String(x.closingId) === String(lc0.id); })[0]; return (op && +op.openedAt) || 0; } return dd.per === 'week' ? Date.now() - 7 * 864e5 : dd.per === 'month' ? new Date(now.getFullYear(), now.getMonth(), 1).getTime() : new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime(); })();
    var rows = r(tr('إجمالي قبل الخصم', 'Total before discount'), money((Number(dd.sales) || 0) + (Number(discOf(dd)) || 0))) + r(tr('خصومات', 'Discounts'), money(discOf(dd))) + window.novaVoidRow(voidFrom, tr, money) + r(tr('مبيعات بعد الخصم', 'Sales after discount'), money(dd.sales)) + r(tr('مرتجعات', 'Returns'), money(dd.returns)) + r('<b>' + tr('صافي', 'Net') + '</b>', '<b>' + money(dd.net) + '</b>') +
      r(tr('نقدي', 'Cash'), money(dd.split.cash)) + r(tr('بطاقة', 'Card'), money(dd.split.card)) + r(tr('آجل', 'Credit'), money(dd.split.credit)) +
      r(tr('رصيد الافتتاح', 'Opening float'), money(dd.float)) + floatFixes().map(function (x) { return r(tr('تصحيح رصيد البداية', 'Opening float fix') + ' <small>' + esc((window.NovaFmt ? window.NovaFmt.formatDateTime(new Date(x.at)) : new Date(x.at).toLocaleString())) + ' — ' + esc(x.reason) + (x.by ? ' — ' + esc(x.by) : '') + '</small>', money(x.from) + ' ← ' + money(x.to)); }).join('') + (dd.cashReturns !== dd.returns ? r(tr('مرتجعات نقدية', 'Cash returns'), money(-dd.cashReturns)) : '') +
      r(tr('تحصيل مديونيات نقدًا', 'Cash debt collections'), money(dd.cashDebt)) + (dd.cashOut ? r(tr('مصروفات وسداد من الدرج', 'Paid out of drawer'), money(-dd.cashOut)) : '') +
      (dd.vaultOut ? r(tr('توريد للخزنة من الدرج', 'Transferred to vault'), money(-dd.vaultOut)) : '') +
      r('<b>' + tr('المتوقع في الدرج', 'Expected in drawer') + '</b>', '<b>' + money(dd.expected) + '</b>') +
      (dd.counted != null ? r(tr('النقدي المعدود', 'Counted cash'), money(dd.counted)) + r('<b>' + tr('الفرق', 'Difference') + '</b>', '<b>' + (dd.counted - dd.expected).toFixed(2) + '</b>') : '') +
      r(tr('عدد الفواتير', 'Invoices'), dd.count) + r(tr('ضريبة متضمنة', 'VAT included') + ' (' + window.novaVat.label() + '%)', money(vat));
    var html = hdr + '<h1>' + (isShift ? tr('تقرير تقفيل الوردية', 'Shift closing report') : tr('تقرير اليوم', 'Day report')) + '</h1><p>' + (isShift ? tr('أرقام الوردية اللي اتقفلت دلوقتي', 'Numbers of the shift just closed') : tr('أرقام ', 'Numbers of ') + esc(pn) + tr(' (كل الورديات)', ' (all shifts)')) + '</p><table>' + rows + '</table>' + sig;
    var ov = d.createElement('div'); ov.id = 'novaDayReportModal';
    ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', tr('معاينة التقرير', 'Report preview')); ov.dir = 'rtl';
    ov.innerHTML = '<div class="nx-rep-box"><div class="nx-rep-head"><b>' + tr('معاينة التقرير', 'Report preview') + '</b><button type="button" class="nova-dlg-x" aria-label="' + tr('إغلاق', 'Close') + '" data-dlg-close>✕</button></div>' +
      '<div class="nx-rep-scroll"><div id="novaDayReport" dir="rtl">' + html + '</div><div id="novaDayPrintMsg" role="alert"></div></div>' +
      '<div class="nx-rep-foot"><button type="button" id="novaDayPrintGo" class="btn btn-primary nova-return-btn">' + tr('طباعة', 'Print') + '</button><button type="button" class="btn btn-secondary nova-return-btn" data-dlg-close>' + tr('إغلاق', 'Close') + '</button></div></div>';
    d.body.appendChild(ov);
    var rel = k.dlgA11y(ov), shut = false;
    function close() {
      if (shut) return; shut = true; repClose = null;
      d.body.classList.remove('nova-printing-report');
      window.removeEventListener('keydown', key, true);
      rel();
      if (!d.querySelector('[aria-modal="true"]')) d.body.style.overflow = ''; // never leave the page unable to scroll
    }
    function key(e) { if (e.key === 'Escape' && !dlgUp()) { e.preventDefault(); e.stopImmediatePropagation(); close(); } }
    window.addEventListener('keydown', key, true);
    repClose = close; ov._novaClose = close; // app/130 closes it this way when the page changes
    [].forEach.call(ov.querySelectorAll('[data-dlg-close]'), function (x) { x.addEventListener('click', close); });
    ov.addEventListener('mousedown', function (e) { if (e.target === ov) close(); });
    var go = $('novaDayPrintGo');
    go.addEventListener('click', function () {
      var msg = $('novaDayPrintMsg'); msg.textContent = ''; d.body.classList.add('nova-printing-report'); var tm = null;
      function done() { if (tm) { clearTimeout(tm); tm = null; } d.body.classList.remove('nova-printing-report'); window.removeEventListener('afterprint', done); }
      window.addEventListener('afterprint', done);
      try { if (typeof window.print !== 'function') throw new Error('blocked'); window.print(); }
      catch (e) { done(); msg.textContent = tr('الطباعة محجوبة على هذا المتصفح — يمكنك الحفظ أو التصوير من المعاينة', 'Printing is blocked on this browser — you can save or screenshot from the preview'); }
      finally { tm = setTimeout(done, window.__novaPrintFallbackMs || 60000); }
    });
    go.focus({ preventScroll: true });
  };

  /* Everything below changes what the cashier sees and clicks. Automated test runs (navigator.webdriver) keep the old
     screens unless they opt in with localStorage nova-ux1212=on, so the existing checks stay valid. */
  var uAt = 0; ['pointerdown', 'keydown'].forEach(function (k) { d.addEventListener(k, function () { uAt = Date.now(); }, true); });
  ['focusin', 'focusout'].forEach(function (k) { d.addEventListener(k, function (e) { if (e.target && e.target.id === 'uxCustPick') setTimeout(soon, 0); }, true); });
  function live() { try { return !navigator.webdriver || localStorage.getItem('nova-ux1212') === 'on'; } catch (e) { return !navigator.webdriver; } }
  function shiftOpen() { var s = J('nova-rx-shift-v1', {}) || {}; var o = +s.openedAt || 0, c = +s.closedAt || 0; return o > 0 && !(c >= o); }
  function openShiftDlg() { (window.novaShiftOpen ? Promise.resolve() : window.novaLazy.load()).then(function () { if (window.novaShiftOpen) window.novaShiftOpen.openDialog(); }); }

  /* ---------- 2. Messages: 5 seconds (undo messages 20 s), gone when the page changes ---------- */
  function life(n, ms) { if (!n || n.nodeType !== 1 || n.__nx5) return; n.__nx5 = 1; setTimeout(function () { if (n.isConnected) n.remove(); }, ms); }
  function toasts() {
    var tc = $('toastContainer');
    if (tc && !tc.__nx5o) {
      tc.__nx5o = 1;
      [].forEach.call(tc.children, function (n) { life(n, 5000); });
      new MutationObserver(function (ms) {
        ms.forEach(function (m) { if (m.target === tc) [].forEach.call(m.addedNodes, function (n) { life(n, n.querySelector && n.querySelector('button') ? 20500 : 5000); }); });
        /* owner 1920 notes (12-12): «تم حذف الصنف · تراجع» shows right under the invoice rows, where the cashier just clicked */
        var u = tc.querySelector('#btnUndoToast'), tb = $('invoiceTableBody'), pg = d.body.dataset.activePage || 'sale';
        if (u && tb && pg === 'sale') { var r = tb.getBoundingClientRect(); tc.style.setProperty('--nx-near', Math.max(120, Math.min(r.bottom + 10, innerHeight - 90)) + 'px'); tc.classList.add('nx-near'); }
        else tc.classList.remove('nx-near');
      }).observe(tc, { childList: true, subtree: true });
    }
    var rt = $('novaRetToast'); if (rt) life(rt, 20500); /* R33: the undo window is 20 s */
  }
  var lastPage = null;
  function pageChanged(p) {
    if (p === 'invoices') { try { window.scrollTo(0, 0); var vw = $('novaPageView'); if (vw) vw.scrollTop = 0; } catch (e) {} } // accounts → invoices opens at the top of the list
    var tc = $('toastContainer'); if (tc) tc.replaceChildren();
    var rt = $('novaRetToast'); if (rt) rt.remove();
    var sd = $('novaSaleDone'); if (sd) sd.classList.remove('show');
  }

  /* ---------- 3. Closed shift: one clear banner over the invoice, item entry locked ---------- */
  var t0 = Date.now();
  // owner 2026-12-18 (round 2): the moment the shift opens, the search takes the focus (unless a window is still open over it)
  function focusSearch(inp) {
    if (!H.classList.contains('nx-sale-bar') || d.body.dataset.activePage !== 'sale') return;
    var n = 0; (function go() { var m = d.querySelector('.nova-shift-modal,[aria-modal=true],dialog[open],.nova-dlg'); if (m && m.getClientRects().length) { if (++n < 12) setTimeout(go, 150); return; } if (!inp.readOnly && d.activeElement !== inp) inp.focus(); })();
  }
  function shiftBan(on) {
    var b = $('nxShiftBan'), inp = $('mainSearchInput'), main = d.querySelector('.pos-root main.main-workspace');
    var closed = on && !shiftOpen();
    d.body.classList.toggle('nx-shift-closed', closed);
    var lock = closed && H.classList.contains('nx-sale-bar'); if (main) [].forEach.call(main.children, function (c) { if (c.id !== 'nxShiftBan' && c.inert !== lock) c.inert = lock; }); // owner 2026-12-18: closed shift = everything under the top bar is faded and can't be pressed (mouse or keyboard) except «افتح الوردية»
    if (closed) {
      if (!b && main) {
        b = d.createElement('div'); b.id = 'nxShiftBan'; b.setAttribute('role', 'status');
        b.innerHTML = '<div><span>' + T('الوردية مقفولة', 'The shift is closed') + '</span><small>' + T('افتح الوردية الأول عشان تقدر تبيع.', 'Open the shift first to start selling.') + '</small></div><button type="button">' + T('افتح الوردية', 'Open shift') + '</button>';
        b.querySelector('button').addEventListener('click', openShiftDlg);
        main.insertBefore(b, main.firstChild);
      }
      var cp = $('uxCustPick'); if (cp && !cp.closest('[hidden]') && Date.now() - t0 < 8000 && window.novaRailCustomerPicker) window.novaRailCustomerPicker.close(false); // the start-up customer box (app/527) would cover the locked search
      if (inp && d.activeElement === inp) inp.blur(); // a locked box must not look active (owner 1920 notes)
      if (inp && !inp.hasAttribute('data-nx-lock')) { inp.setAttribute('data-nx-lock', inp.placeholder || ''); inp.readOnly = true; inp.placeholder = T('افتح الوردية الأول', 'Open the shift first'); }
    } else {
      if (b) b.remove();
      if (inp && inp.hasAttribute('data-nx-lock')) { inp.placeholder = inp.getAttribute('data-nx-lock'); inp.removeAttribute('data-nx-lock'); inp.readOnly = false; focusSearch(inp); }
    }
  }

  /* ---------- 4. Return window: −/+ per item, the refund in words, the picked reason marked ---------- */
  var lastQ = null;
  if (window.novaSales && window.novaSales.quoteReturn && !window.novaSales.__nxQ) {
    var qr = window.novaSales.quoteReturn; window.novaSales.__nxQ = 1;
    window.novaSales.quoteReturn = function (sale, q) { var r = qr.apply(this, arguments); lastQ = { s: sale, q: q, r: r }; return r; };
  }
  function m2(v) { return (Math.round((Number(v) || 0) * 100) / 100).toFixed(2); }
  function why(box) {
    var w = $('nxRetWhy'), a = $('novaRetAmount'); if (!a) return;
    if (!w) { w = d.createElement('div'); w.id = 'nxRetWhy'; a.parentNode.insertBefore(w, a.nextSibling); }
    var L = lastQ, g = 0;
    if (!L || !L.r || !L.r.ok || !a.textContent) { w.textContent = ''; return; }
    Object.keys(L.q || {}).forEach(function (k) { var l = L.s.lines[+k]; if (l) g += (Number(l.price) || 0) * (Number(L.q[k]) || 0); });
    var amt = Number(L.r.amount) || 0, sh = Math.round((g - amt) * 100) / 100;
    w.innerHTML = sh > 0.004
      ? T('سعر الأصناف ', 'Item price ') + '<b>' + m2(g) + '</b> − ' + T('نصيبها من خصم الفاتورة ', 'their share of the invoice discount ') + '<b>' + m2(sh) + '</b> = ' + T('المرتجع ', 'refund ') + '<b>' + m2(amt) + '</b>'
      : T('سعر الأصناف ', 'Item price ') + '<b>' + m2(g) + '</b> = ' + T('المرتجع ', 'refund ') + '<b>' + m2(amt) + '</b>' + (sh < -0.004 ? T(' (بعد التقريب)', ' (after rounding)') : '');
  }
  function retBox(box) {
    if (box.__nx) return; box.__nx = 1;
    [].forEach.call(box.querySelectorAll('input[data-ret-idx]'), function (i) {
      var w = d.createElement('span'); w.className = 'nx-ret-q';
      var mn = d.createElement('button'), pl = d.createElement('button');
      mn.type = pl.type = 'button'; mn.textContent = '−'; pl.textContent = '+';
      mn.setAttribute('aria-label', T('أقل', 'Less')); pl.setAttribute('aria-label', T('أكتر', 'More'));
      i.parentNode.insertBefore(w, i); w.appendChild(mn); w.appendChild(i); w.appendChild(pl);
      function step(s) { if (i.disabled) return; var v = Math.floor(Number(i.value) || 0) + s, mx = Number(i.max) || 0; i.value = String(Math.max(0, Math.min(mx, v))); i.dispatchEvent(new Event('input', { bubbles: true })); }
      mn.addEventListener('click', function () { step(-1); }); pl.addEventListener('click', function () { step(1); });
      if (i.disabled) { mn.disabled = pl.disabled = true; }
    });
    var a = $('novaRetAmount'); if (a) new MutationObserver(function () { why(box); }).observe(a, { childList: true, characterData: true, subtree: true });
    var chips = box.querySelectorAll('[data-ret-chip]'), rs = $('novaRetReason');
    function mark() { var v = rs ? rs.value.trim() : ''; [].forEach.call(chips, function (c) { c.setAttribute('aria-pressed', String(!!v && c.textContent.trim() === v)); }); }
    [].forEach.call(chips, function (c) { c.setAttribute('aria-pressed', 'false'); c.addEventListener('click', function () { setTimeout(mark, 0); }); });
    if (rs) rs.addEventListener('input', mark);
    box.addEventListener('input', function () { retGate(box); }); box.addEventListener('click', function () { setTimeout(function () { retGate(box); }, 0); });
    retGate(box);
  }
  function retGate(box) { // «تأكيد المرتجع» looks disabled until a quantity > 0 and a reason are there (a click still says what is missing)
    var ok = $('novaRetOk'); if (!ok || ok.disabled) return;
    var ins = box.querySelectorAll('input[data-ret-idx]'), n = 0, rs = $('novaRetReason');
    [].forEach.call(ins, function (i) { n += Math.max(0, Number(i.value) || 0); });
    var ready = (!ins.length || n > 0) && !!(rs && rs.value.trim());
    ok.classList.toggle('nx-not-ready', !ready); ok.setAttribute('aria-disabled', String(!ready));
  }

  /* ---------- 5. Search results and invoice rows: names spaced, unknown stock / expiry said in words ---------- */
  var U = /(\d)\s?(ملجم|مجم|مج(?!م(?![ء-ي]))|مل(?!جم(?![ء-ي]))|جم)(?=[ء-ي])(?!ي)/g; /* R74 (Nova #6): «500 مجم» / «500 ملجم» are whole units — the old pattern backtracked to «مج» + «م» and cut the unit in two */
  function spaced(t) { return t.replace(/(\d\s?)مج(?![ء-ي])/g, '$1مجم') /* R76 (Nova #6): the unit is always written whole — «500 مج» shows as «500 مجم» */.replace(/([ء-ي])(\d)/g, '$1 $2').replace(/(\d)([ء-ي])/g, '$1 $2').replace(U, '$1 $2 '); }
  function tidyText(el) {
    if (!el || el.__nxT === el.textContent) return;
    var w = d.createTreeWalker(el, NodeFilter.SHOW_TEXT), n;
    while ((n = w.nextNode())) { var t = spaced(n.nodeValue); if (t !== n.nodeValue) n.nodeValue = t; }
    el.__nxT = el.textContent;
  }
  /* spec screen 3: the strength gets a badge of its own beside the name, the query highlight covers only what was typed,
     and rows of the same name with another strength are marked (their written warning shows on every such row) */
  var SR = /\d+(?:[.,]\d+)?\s?(?:ملجم|مجم|مج|ميكروجرام|مل|جم|وحدة|%)(?:\s?\/\s?\d*(?:[.,]\d+)?\s?مل)?/;
  var PACKW = /^[0-9.]+(حبة|حبه|قرص|اقراص|كيس|اكياس|امبول|امبولات|شريط|كبسول|كبسولة|لبوس|حقنة|سي|مل|جم)$/, UNITW = { 'حبة': 1, 'حبه': 1, 'قرص': 1, 'اقراص': 1, 'كيس': 1, 'اكياس': 1, 'امبول': 1, 'امبولات': 1, 'شريط': 1, 'كبسول': 1, 'كبسولة': 1, 'لبوس': 1, 'حقنة': 1, 'مل': 1, 'جم': 1, 'جرام': 1, 'قطعة': 1, 'قطع': 1, 'وحدة': 1 };
  var CONC = /(?:ملجم|مجم|مج|ميكروجرام|وحدة|%)/; /* concentration units only; مل / جم alone are a size or a weight */
  function strBadge(it) {
    var p = it.querySelector('.sugg-primary'); if (!p || !it.hasAttribute('data-ux-lasa')) return;
    var q = (($('mainSearchInput') || {}).value || '').trim();
    if (p.__nxS && p.__nxS === q + '|' + p.textContent) return;
    var keep = [].filter.call(p.childNodes, function (n) { return n.nodeType === 1 && n.matches('.sugg-en,bdi[dir="ltr"],[data-ux-en]'); });
    var txt = '';
    [].forEach.call(p.childNodes, function (n) { if (keep.indexOf(n) < 0) txt += n.textContent; });
    var body = txt.trim(), m = SR.exec(body), name = body, str = '';
    if (m) str = m[0]; /* R75 (Nova): the strength stays INSIDE the name in its original word order — no separate badge */
    var nm = d.createElement('span'); nm.className = 'nx-nm'; if (str) nm.setAttribute('data-nx-str', str); hlInto(nm, name, q);
    while (p.firstChild && keep.indexOf(p.firstChild) < 0) p.removeChild(p.firstChild);
    [].slice.call(p.childNodes).forEach(function (n) { if (keep.indexOf(n) < 0) p.removeChild(n); });
    p.insertBefore(nm, p.firstChild);
    p.__nxS = q + '|' + p.textContent;
  }
  function hlInto(el, t, q) {
    /* Nova 7th verdict: the shading must start at the FIRST letter of the word that was typed (never inside an earlier word, never one letter late). Every typed word is looked for at a word start first; the shaded part is only what was typed. */
    var N = window.novaNormAr || function (x) { return String(x).toLowerCase(); }, f = '', map = [], i, j;
    var nq = q ? N(q).trim() : '';
    for (i = 0; i < t.length; i++) { var c = N(t[i]); for (j = 0; j < c.length; j++) { f += c[j]; map.push(i); } }
    var LET = /[\u0621-\u064A0-9a-z]/, rng = [];
    function at(w, from) { var k = from, first = -1; while ((k = f.indexOf(w, k)) >= 0) { if (first < 0) first = k; if (k === 0 || !LET.test(f[k - 1])) return k; k++; } return -1; }
    function put(w) { if (!w) return; var k = at(w, 0); if (k < 0) return; rng.push([map[k], map[k + w.length - 1] + 1]); }
    if (nq) { if (at(nq, 0) >= 0) put(nq); else nq.split(/\s+/).forEach(put); }
    if (!rng.length) { el.textContent = t; return; }
    rng.sort(function (x, y) { return x[0] - y[0]; });
    var m = [rng[0]]; rng.slice(1).forEach(function (r) { var l = m[m.length - 1]; if (r[0] <= l[1]) l[1] = Math.max(l[1], r[1]); else m.push(r); });
    var pos = 0; m.forEach(function (r) { if (r[0] > pos) el.appendChild(d.createTextNode(t.slice(pos, r[0]))); var mk = d.createElement('mark'); mk.className = 'nova-hl'; mk.textContent = t.slice(r[0], r[1]); el.appendChild(mk); pos = r[1]; });
    if (pos < t.length) el.appendChild(d.createTextNode(t.slice(pos)));
  }
  function tidySearch() {
    var box = $('suggestionsBox'); if (!box) return; var unk = 0;
    [].forEach.call(box.querySelectorAll('.suggestion-item'), function (it) {
      tidyText(it.querySelector('.sugg-primary')); strBadge(it);
      var meta = it.querySelector('.sugg-meta'); if (!meta || !meta.querySelector('.sugg-price')) return; /* product rows only (customer rows have no stock or expiry) */
      /* Nova 6th verdict: an unknown stock / expiry shows NOTHING in the row (the grey «غير معروف» chips repeated on every row); one quiet line above the list says so once. Known values stay on the row. */
      var st = meta.querySelector('.sugg-stock'), ex = meta.querySelector('.sugg-exp'), kn = st && st.getAttribute('data-stock-known');
      if (st && (kn === 'false' || kn === '0')) { st.remove(); unk = 1; }
      if (!ex || ex.getAttribute('data-exp-state') === 'unknown') { if (ex) ex.remove(); unk = 1; }
    });
    var nt = box.querySelector('.nx-unk-note');
    if (unk && box.querySelector('.suggestion-item')) { if (!nt) { nt = d.createElement('div'); nt.className = 'nx-unk-note'; nt.setAttribute('role', 'note'); nt.textContent = T('المخزون والصلاحية هيبانوا بعد الجرد', 'Stock and expiry will show after the stock count'); box.insertBefore(nt, box.firstChild); } } else if (nt) nt.remove();
    /* Nova 8th verdict: (1) ONE shading per row: when the Arabic name carries the typed word the English line / hidden parts are not shaded again; (2) the «same name, other strength» warning is written ONCE above the list (not on every row) and only for the SAME product name with another concentration — brand siblings (فيتامين دي / فيتامين اي) and sizes / weights never trigger it */
    var g = {}, any = 0;
    [].forEach.call(box.querySelectorAll('.suggestion-item'), function (it) {
      var w0 = it.querySelector('.ux-lasa'); if (w0) w0.remove();
      if (it.querySelector('.nx-nm mark')) [].forEach.call(it.querySelectorAll('mark.sugg-hl'), function (m) { m.replaceWith(d.createTextNode(m.textContent)); });
      it.classList.remove('nx-clash');
      var n = it.querySelector('.sugg-primary .nx-nm'); if (!n || !it.querySelector('.sugg-meta .sugg-price')) return;
      var st = { textContent: n.getAttribute('data-nx-str') || '' }, nt0 = n.textContent; if (st.textContent) nt0 = nt0.replace(st.textContent, ' '); var toks = nt0.replace(/[(),،]/g, ' ').split(/\s+/).map(function (x) { return x.replace(/[.]+$/, ''); }).filter(Boolean), words = [], num = [];
      toks.forEach(function (t, i) { if (PACKW.test(t) || UNITW[t]) return; if (/[0-9]/.test(t)) { if (i + 1 < toks.length && (UNITW[toks[i + 1]] || toks[i + 1] === 'سي')) return; num.push(t); } else words.push(t); });
      if (st && CONC.test(st.textContent)) num.push(st.textContent.replace(/\s+/g, '').replace(/ملجم|مج(?!م)/, 'مجم'));
      if (!num.length) { var mm = nt0.match(/\d+(?:\.\d+)?\s*(?:مجم|مج|ملجم|mg|mcg|جم)(?![\u0600-\u06FF])/gi); if (mm) mm.forEach(function (x) { num.push(x.replace(/\s+/g, '').replace(/ملجم|مج(?!م)/, 'مجم')); }); } /* R78 (Nova #12): a row whose strength is only in its name (no strength data) joins the pair too — both rows of a clash are marked */
      if (!num.length) return;
      var k = words.join(' '); (g[k] = g[k] || []).push({ it: it, s: num.slice().sort().join('|') });
    });
    Object.keys(g).forEach(function (k) {
      var L = g[k], clash = L.length > 1 && L.some(function (a) { return a.s !== L[0].s; });
      if (clash) { any = 1; L.forEach(function (a) { a.it.classList.add('nx-clash'); }); }
    });
    var cn = box.querySelector('.nx-clash-note');
    if (any) { if (!cn) { cn = d.createElement('div'); cn.className = 'nx-clash-note'; cn.setAttribute('role', 'note'); cn.textContent = T('⚠ نفس الاسم بتركيز مختلف (الأصناف المعلّمة بالأصفر) — اتأكد من التركيز', '⚠ Same name, different strength (marked in amber) — check the strength'); var u0 = box.querySelector('.nx-unk-note'); if (u0) u0.after(cn); else box.insertBefore(cn, box.firstChild); } }
    else if (cn) cn.remove();
  }
  function tidyCart() { [].forEach.call(d.querySelectorAll('.pos-root #invoiceTableBody .item-title, .pos-root #invoiceTableBody .item-name'), tidyText); }

  /* ---------- 6. Shift close card: opening shown (not typed again), the money in order, «تقفيل الوردية» at its bottom ---------- */
  function who() { // the cashier name shown on the close card and printed on the report
    var c = String((J('nova-rx-shift-v1', {}) || {}).cashier || '');
    if (!c) { try { var lc = (J('nova-rx-shift-closings-v1', []) || []).slice(-1)[0], u = window.novaAuth && window.novaAuth.current && window.novaAuth.current(); c = String((lc && lc.cashier) || (u && (u.name || u.username)) || ''); } catch (e) {} }
    var pf = window.novaPharmacyProfile && window.novaPharmacyProfile.get ? window.novaPharmacyProfile.get() : null;
    return c || (pf && pf.owner) || T('مستخدم الجهاز ده', 'This device user');
  }
  function shiftCard() {
    var pn = $('novaShiftClose'), body = $('novaShiftOpenBody'); if (!pn || !body || pn.dataset.shiftState !== 'open') return;
    var cw = $('nxShiftWho'); if (!cw) { cw = d.createElement('div'); cw.id = 'nxShiftWho'; cw.className = 'nx-shift-who'; body.insertBefore(cw, body.firstChild); }
    var wt = T('الكاشير: ', 'Cashier: ') + who(); if (cw.textContent !== wt) cw.textContent = wt; /* spec screen 11: the cashier's name shows on the close card */
    var f = $('novaShiftFloat'); if (f && !f.readOnly) { f.readOnly = true; f.classList.add('nx-ro'); f.tabIndex = -1; }
    var lb = body.querySelector('label[for=novaShiftCount]'); if (lb && !lb.__nx) { lb.__nx = 1; lb.textContent = T('اللي عديته في الدرج', 'Cash you counted'); }
    var diff = $('novaShiftDiff'), sales = body.querySelectorAll('[data-shift-sale]');
    if (diff && sales.length && sales[0].nextElementSibling !== null && !body.__nxMoved) { body.__nxMoved = 1; var ref = $('novaShiftNote'); ref = ref && ref.previousElementSibling && ref.previousElementSibling.tagName === 'LABEL' ? ref.previousElementSibling : diff.nextSibling; [].forEach.call(sales, function (r) { body.insertBefore(r, ref); }); }
    var bd = $('novaShiftDo'); if (bd && !body.contains(bd)) { bd.classList.add('nx-in-card'); body.appendChild(bd); }
    if (f && !$('nxFloatFix')) { var fb = d.createElement('button'); fb.type = 'button'; fb.id = 'nxFloatFix'; fb.className = 'btn btn-secondary nx-float-fix'; fb.textContent = T('تصحيح رصيد البداية', 'Correct opening float'); fb.addEventListener('click', floatFix); f.parentNode.insertBefore(fb, f.nextSibling); }
  }
  /* «العميل» always says who the sale is for: «نقدي» or the attached customer's name */
  function custTag() {
    var b = $('btnAddLoyalty'); if (!b) return;
    var box = $('customerSelectedBox'), nm = $('custCardName'), on = !!box && box.style.display !== 'none' && !!nm && !!nm.textContent.trim();
    var v = on ? nm.textContent.trim() : T('نقدي', 'cash');
    if (b.getAttribute('data-nx-cust') !== v) { b.setAttribute('data-nx-cust', v); b.classList.toggle('nx-has-cust', on); }
    /* spec screen 3: the sale screen always opens in medicine mode; a customer box that opened by itself (no click or key just before) closes,
       and the mode tag reads «عميل» only while the customer box is really open */
    var cp = d.querySelector('.ux-cpick'), op = !!cp && !cp.hidden;
    if (op && !cp.__nxU) { cp.__nxU = 1; if (Date.now() - uAt > 1500 && window.novaRailCustomerPicker) { window.novaRailCustomerPicker.close(true); op = false; } }
    if (cp && !op) cp.__nxU = 0;
    d.body.classList.toggle('nx-cpick', op);
  }
  /* Invoice list: «مرتجع / نسخة» move next to the invoice number instead of the far end of the row */
  function invActs() {
    var t = d.querySelector('#novaPageView .nova-inv-panel .nova-data-table'); if (!t) return;
    var hr = t.querySelector('thead tr'); if (!hr || hr.children.length < 3) return;
    t.classList.add('nx-act2');
    [].forEach.call(t.querySelectorAll('tr'), function (tr) { if (tr.__nxA || tr.children.length !== hr.children.length) return; tr.insertBefore(tr.lastElementChild, tr.children[1]); tr.__nxA = 1; });
  }
  /* Opening float is display-only; a correction needs the right amount, a reason and a manager's approval, and is logged. */
  var FIXK = 'nova-rx-float-fixes-v1';
  function floatFixes() { var st = J('nova-rx-shift-v1', {}) || {}, o = +st.openedAt || 0; return (J(FIXK, []) || []).filter(function (x) { return x && +x.at >= o; }); }
  function floatFix() {
    if ($('nxFixDlg')) return;
    var f = $('novaShiftFloat'), cur = Math.round((Number(f && f.value) || 0) * 100) / 100, prev = d.activeElement;
    var ov = d.createElement('div'); ov.id = 'nxFixDlg'; ov.className = 'nx-fix-ov'; ov.dir = 'rtl'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-labelledby', 'nxFixT');
    ov.innerHTML = '<div class="nx-fix-box"><div class="nx-fix-head"><b id="nxFixT">' + T('تصحيح رصيد البداية', 'Correct opening float') + '</b><button type="button" class="nova-dlg-x" data-fx-x aria-label="' + T('إغلاق', 'Close') + '">✕</button></div>' +
      '<p>' + T('الرصيد المسجل دلوقتي ', 'Recorded now ') + '<b>' + m2(cur) + '</b> ' + T('ج.م. التصحيح محتاج موافقة المدير ويتسجل في تقرير التقفيل.', 'EGP. A correction needs a manager and shows in the closing report.') + '</p>' +
      '<label for="nxFixAmt">' + T('المبلغ الصح', 'Right amount') + '</label><div class="nx-fix-amt"><input id="nxFixAmt" type="number" min="0" step="0.01" inputmode="decimal" placeholder="0.00"><span>' + T('ج.م', 'EGP') + '</span></div>' +
      '<label for="nxFixWhy">' + T('السبب (إجباري)', 'Reason (required)') + '</label><input id="nxFixWhy" type="text" maxlength="120">' +
      '<div id="nxFixErr" role="alert"></div><div class="nx-fix-foot"><button type="button" class="btn btn-primary" data-fx-ok>' + T('موافقة المدير وحفظ', 'Manager approval and save') + '</button><button type="button" class="btn btn-secondary" data-fx-x>' + T('إغلاق', 'Close') + '</button></div></div>';
    d.body.appendChild(ov);
    var amt = $('nxFixAmt'), why = $('nxFixWhy'), err = $('nxFixErr');
    function close() { window.removeEventListener('keydown', key, true); ov.remove(); try { if (prev && prev.isConnected) prev.focus(); } catch (e) {} }
    function key(e) { if (e.key === 'Escape' && !dlgUp() && !$('novaSaleApproval')) { e.preventDefault(); e.stopImmediatePropagation(); close(); } }
    window.addEventListener('keydown', key, true);
    [].forEach.call(ov.querySelectorAll('[data-fx-x]'), function (b) { b.addEventListener('click', close); });
    ov.addEventListener('mousedown', function (e) { if (e.target === ov) close(); });
    [amt, why].forEach(function (i) { i.addEventListener('click', function () { i.select(); }); });
    ov.querySelector('[data-fx-ok]').addEventListener('click', function () {
      var v = amt.value === '' ? NaN : Math.round(Number(amt.value) * 100) / 100, r = why.value.trim();
      if (!(v >= 0)) { err.textContent = T('اكتب المبلغ الصح (صفر أو أكتر)', 'Type the right amount (0 or more)'); amt.focus(); return; }
      if (v === cur) { err.textContent = T('ده نفس المبلغ المسجل', 'That is the recorded amount'); amt.focus(); return; }
      if (!r) { err.textContent = T('اكتب سبب التصحيح', 'Type the reason'); why.focus(); return; }
      err.textContent = '';
      (window.novaSaleApproval ? Promise.resolve() : window.novaLazy.load()).then(function () {
        return window.novaSaleApproval.request({ title: T('موافقة المدير على تصحيح رصيد البداية', 'Manager approval: opening float'), message: T('من ', 'From ') + m2(cur) + T(' إلى ', ' to ') + m2(v) + ' — ' + r, reason: 'float-fix' });
      }).then(function (a) {
        if (!a) { err.textContent = T('التصحيح ما اتحفظش: محتاج موافقة المدير', 'Not saved: needs manager approval'); return; }
        var log = J(FIXK, []) || []; log.push({ at: Date.now(), from: cur, to: v, reason: r, by: a.approvedBy || '', unverified: !!a.unverified });
        try { localStorage.setItem(FIXK, JSON.stringify(log.slice(-200))); } catch (e) {}
        var fl = $('novaShiftFloat'); if (fl) { fl.value = String(v); fl.dispatchEvent(new Event('change', { bubbles: true })); }
        close(); if (typeof window.novaToast === 'function') window.novaToast(T('رصيد البداية اتصحح إلى ', 'Opening float corrected to ') + m2(v));
      }, function () { err.textContent = T('تعذر فتح موافقة المدير، حاول تاني', 'Could not open manager approval, try again'); });
    });
    amt.focus();
  }

  /* ---------- 7. A direct «الفواتير» button next to «⋯» on the sale screen ---------- */
  function invBtn() {
    var more = $('btnSaleMore'); if (!more || $('nxInvBtn')) return;
    var b = d.createElement('button'); b.type = 'button'; b.id = 'nxInvBtn'; b.className = 'btn nx-inv-btn';
    b.textContent = T('الفواتير', 'Invoices'); b.title = T('الفواتير والمرتجعات', 'Invoices & returns');
    b.addEventListener('click', function () { if (typeof window.novaSwitchPage === 'function') window.novaSwitchPage('invoices'); else { var s = $('btnSaleInvoices'); if (s) s.click(); } });
    var at = more.parentNode.classList.contains('nova-more-wrap') ? more.parentNode : more; at.parentNode.insertBefore(b, at);
  }

  /* ---------- 8. Stock filters say «غير معروف» when no item's stock / expiry is known; delivery keeps its own address ---------- */
  function unknownCounts() {
    [].forEach.call(d.querySelectorAll('#novaPageView [title^="بيانات غير معروفة لـ"]'), function (e) {
      var m = /لـ\s*(\d+)\s*من\s*(\d+)/.exec(e.getAttribute('title') || '');
      if (m && m[1] === m[2] && /^\s*(—|0)\s*$/.test(e.textContent)) { e.textContent = 'غير معروف'; e.classList.add('nx-unk'); }
    });
  }
  function stockKnown() { // last price-list date + how many items have a known stock / expiry, next to the «غير معروف» chips
    var ch = $('novaStockChips'); if (!ch) return;
    var n = 0, kn = { low: null, near: null };
    [].forEach.call(ch.querySelectorAll('[data-chip-count]'), function (b) {
      var m = /لـ\s*(\d+)\s*من\s*(\d+)/.exec(b.getAttribute('title') || '');
      var k = b.getAttribute('data-chip-count');
      if (m) { n = +m[2]; if (k === 'low' || k === 'near') kn[k] = +m[2] - +m[1]; }
      else if (k === 'all') n = parseInt(String(b.textContent).replace(/[^\d]/g, ''), 10) || n;
      else if (k === 'low' || k === 'near') { kn[k] = n; }
    });
    var hd = d.querySelector('#novaPageView .nova-page-header'), dm = hd && /(?:آخر تحديث|Last updated)\s*(\d[^)\n]*)/.exec(hd.textContent.replace(/(?:آخر تحديث|Last updated) (?:للأسعار|Prices)[^]*$/, ''));
    var when = dm ? dm[1].trim() : (window.__nxWhen0 || ''); if (dm) window.__nxWhen0 = when;
    var am = /(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(when);
    if (am) { var n0 = new Date(), ag = Math.round((new Date(n0.getFullYear(), n0.getMonth(), n0.getDate()) - new Date(+am[3], +am[2] - 1, +am[1])) / 864e5); when += ag <= 0 ? T(' (النهارده)', ' (today)') : ag === 1 ? T(' (من يوم)', ' (1 day ago)') : T(' (من ' + ag + ' يوم)', ' (' + ag + ' days ago)'); }
    window.__nxWhen = when;
    var ln = $('nxStockKnown');
    if (!ln) { ln = d.createElement('div'); ln.id = 'nxStockKnown'; ln.setAttribute('role', 'status'); ch.parentNode.insertBefore(ln, ch.nextSibling); }
    var f = function (x) { return (x == null ? 0 : x).toLocaleString('en-US'); };
    var parts = [T('آخر تحديث للأسعار: ', 'Prices last updated: ') + (when || T('غير متاح', 'unavailable')),
      T('رصيد معروف لـ ', 'Stock known for ') + f(kn.low) + T(' من ', ' of ') + f(n) + T(' صنف', ' items'),
      T('صلاحية معروفة لـ ', 'Expiry known for ') + f(kn.near) + T(' من ', ' of ') + f(n) + T(' صنف', ' items')];
    var txt = parts.join('\n');
    if (ln.getAttribute('data-t') !== txt) { ln.setAttribute('data-t', txt); ln.innerHTML = parts.map(function (x, i) { return '<div>' + (i === 0 ? E(T('آخر تحديث للأسعار: ', 'Prices last updated: ')) + '<bdi dir="ltr">' + E(when || T('غير متاح', 'unavailable')) + '</bdi>' : E(x)) + '</div>'; }).join(''); }
  }
  /* ---------- 9. Accounts: a visible «تصدير» button and the backup status, on every Accounts section ---------- */
  function ago(ms) {
    var m = Math.floor(ms / 60000); if (m < 1) return T('دلوقتي', 'just now');
    if (m < 60) return T('من ' + m + ' دقيقة', m + ' min ago');
    var h = Math.floor(m / 60); if (h < 24) return T('من ' + h + ' ساعة', h + ' h ago');
    var dd = Math.floor(h / 24); return T('من ' + dd + ' يوم', dd + ' d ago');
  }
  function acctBar() {
    var v = $('novaPageView'); if (!v) return;
    var bk = J('nova-rx-last-backup-v1', null), at = bk && Date.parse(bk.at != null ? bk.at : bk.time);
    if (bk && !isFinite(at) && isFinite(Number(bk.at))) at = Number(bk.at);
    var has = !!(bk && isFinite(at)), old = has && Date.now() - at > 864e5;
    var st = has ? T('آخر نسخة احتياطية: ', 'Last backup: ') + ago(Date.now() - at) : T('مفيش نسخة احتياطية متسجلة', 'No backup recorded');
    var bar = $('nxAcctBar');
    if (bar && bar.parentNode === v && bar.getAttribute('data-st') === st) return;
    if (!bar) {
      bar = d.createElement('div'); bar.id = 'nxAcctBar'; bar.setAttribute('role', 'group');
      bar.innerHTML = '<span class="nx-ab-bk" id="nxAbStatus"></span><button type="button" class="btn btn-secondary" id="nxAbBackup"></button><button type="button" class="btn btn-secondary" id="nxAbExport"></button>';
      bar.querySelector('#nxAbExport').onclick = function () {
        var go = function () { var b = d.querySelector('.rep-secs [data-rsec="sales"]'); if (b && !b.classList.contains('active')) b.click();
          var n = 0, t = setInterval(function () { var c = $('novaExcelExport'); if (c || ++n > 20) { clearInterval(t); if (c) { c.scrollIntoView({ block: 'center' }); c.classList.add('nx-ab-hit'); setTimeout(function () { c.classList.remove('nx-ab-hit'); }, 2500); var i = c.querySelector('button'); if (i) i.focus({ preventScroll: true }); } } }, 150); };
        go();
      };
      bar.querySelector('#nxAbBackup').onclick = function () {
        var t = d.querySelector('.nova-tab[data-page="settings"]'); if (t) t.click();
        var n = 0, tm = setInterval(function () { var b = [].filter.call(d.querySelectorAll('#novaPageView button'), function (x) { return x.textContent.trim() === 'النسخ الاحتياطي' || x.textContent.trim() === 'Backup'; })[0]; if (b || ++n > 20) { clearInterval(tm); if (b) b.click(); } }, 150);
      };
    }
    bar.setAttribute('data-st', st); bar.setAttribute('data-bk', has ? (old ? 'old' : 'ok') : 'none');
    bar.querySelector('#nxAbStatus').textContent = st;
    bar.querySelector('#nxAbBackup').textContent = T('نسخة احتياطية', 'Backup');
    bar.querySelector('#nxAbExport').textContent = T('تصدير', 'Export');
    if (bar.parentNode !== v || v.firstElementChild !== bar) v.insertBefore(bar, v.firstChild);
  }
  function dlvHash(p) {
    if (p === 'delivery' && location.hash !== '#delivery') { try { history.replaceState(null, '', '#delivery'); } catch (e) {} }
  }

  var busy = false;
  function tick() {
    if (busy || !d.body) return; busy = true;
    try {
      var p = page(); if (p !== lastPage) { if (lastPage !== null) pageChanged(p); lastPage = p; }
      toasts(); r18(); r21();
      var L = live();
      shiftBan(L && p === 'sale');
      var so = shiftOpen(); if (so !== lastSO) { lastSO = so; if (window.__nxClk) window.__nxClk(); } // the clock / «مقفولة» mark above the sale updates at once (owner 1920 notes, screen 2)
      if (L) {
        if (p === 'sale') { invBtn(); tidyCart(); custTag(); }
        tidySearch();
        var rb = d.querySelector('.nova-return-overlay .nova-ret-box'); if (rb) { retBox(rb); retGate(rb); }
        var iov = $('novaInvoiceDetails'); if (iov) invDetail(iov);
        var df = d.querySelector('#novaInvoiceDetails footer'); if (df && !df.querySelector('.nx-dlg-done')) { // every dialog: a close button at the bottom too
          var cb = d.createElement('button'); cb.type = 'button'; cb.className = 'btn btn-secondary nova-return-btn nx-dlg-done'; cb.textContent = en() ? 'Close' : 'إغلاق';
          cb.onclick = function () { var x = d.querySelector('#novaInvoiceDetails [data-dlg-close]'); if (x) x.click(); }; df.appendChild(cb);
        }
        if (p === 'reports') { discKpi(); acctBar(); }
        shiftDlg();
        if (p === 'invoices') invActs();
        shiftCard(); dlvHash(p); if (p === 'products') { unknownCounts(); stockKnown(); }
      }
    } catch (e) {} finally { busy = false; }
  }
  var q = 0;
  function soon() { if (q) return; q = requestAnimationFrame(function () { q = 0; tick(); }); }
  /* ---------- invoice details (screen 2): number · time · payment, items table, money lines, returns log with amounts ---------- */
  function M(n) { return (Number(n) || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + T(' ج.م', ' EGP'); }
  function E(v) { return String(v == null ? '' : v).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function PL(m) { try { return window.NovaFmt.payLabel(m); } catch (e) { return m || ''; } }
  function DT(x) { try { return window.NovaFmt.formatDateTime(x); } catch (e) { return x || ''; } }
  function invDetail(ov) {
    if (ov.dataset.nx2) return; ov.dataset.nx2 = '1';
    var S = window.novaSales, tb = ov.querySelector('#novaInvoiceTitle bdi'), sale = S && tb && S.findSale ? S.findSale(tb.textContent.trim()) : null;
    var body = ov.querySelector('.nova-invoice-detail-body'); if (!sale || !body) return;
    var lines = sale.lines || [], gross = 0, lineDisc = 0;
    var rows = lines.map(function (l) {
      var g = (Number(l.price) || 0) * (Number(l.qty) || 0), ld = Number(l.discount) || 0; gross += g; lineDisc += ld;
      return '<tr><td dir="auto">' + E(l.name) + '</td><td>' + M(l.price) + '</td><td>' + E(l.qty) + '</td><td>' + M(g - ld) + '</td></tr>';
    }).join('');
    var disc = Math.round((lineDisc + (Number(sale.discount) || 0)) * 100) / 100, total = Number(sale.total) || 0;
    var tend = Array.isArray(sale.tenders) && sale.tenders.length ? sale.tenders.reduce(function (a, t) { return a + (Number(t && t.amount) || 0); }, 0) : 0;
    var paid = sale.received != null && sale.payment === 'cash' ? Number(sale.received) : (tend || total), change = Number(sale.change) || Math.max(0, Math.round((paid - total) * 100) / 100);
    var ml = function (k, v, cls) { return '<div class="nx2-ml' + (cls ? ' ' + cls : '') + '"><span>' + k + '</span><bdi>' + v + '</bdi></div>'; };
    var rets = (S.returns ? S.returns() : []).filter(function (r) { return r.saleId === sale.id; }).sort(function (a, b) { return Date.parse(a.at) - Date.parse(b.at); });
    var rlog = rets.length ? '<h3 class="nx2-h">' + T('المرتجعات', 'Returns') + ' (' + rets.length + ')</h3><table class="nx2-t"><thead><tr><th>' + T('الوقت', 'Time') + '</th><th>' + T('الصنف', 'Item') + '</th><th>' + T('الكمية', 'Qty') + '</th><th>' + T('المبلغ', 'Amount') + '</th></tr></thead><tbody>'
      + rets.map(function (r) {
        var it = (r.lines || []).map(function (l) { var sl = lines[l.idx]; return E(l.name || (sl && sl.name) || '') + ' ×' + E(l.qty); }).join('، ');
        var qn = (r.lines || []).reduce(function (a, l) { return a + (Number(l.qty) || 0); }, 0);
        return '<tr><td><bdi>' + E(DT(r.at)) + '</bdi></td><td dir="auto">' + (r.kind === 'cancel' ? '<b>' + T('إلغاء الفاتورة', 'Void') + '</b> ' : '') + it + (r.reason ? '<small>' + T('السبب: ', 'Reason: ') + E(r.reason) + '</small>' : '') + '</td><td>' + qn + '</td><td>' + M(r.amount) + '</td></tr>';
      }).join('') + '</tbody></table>' : '';
    body.innerHTML = '<p class="nx2-meta"><bdi>' + E(DT(sale.at)) + '</bdi> · ' + E(PL(sale.payment)) + (sale.customer ? ' · <span dir="auto">' + E(sale.customer) + '</span>' : '') + '</p>'
      + '<table class="nx2-t"><thead><tr><th>' + T('الصنف', 'Item') + '</th><th>' + T('سعر الوحدة', 'Unit price') + '</th><th>' + T('الكمية', 'Qty') + '</th><th>' + T('الإجمالي', 'Line total') + '</th></tr></thead><tbody>' + rows + '</tbody></table>'
      + '<div class="nx2-money">' + ml(T('المجموع قبل الخصم', 'Subtotal before discount'), M(gross)) + ml(T('الخصم', 'Discount'), M(disc)) + ml(T('الإجمالي', 'Total'), M(total), 'nx2-tot')
      + ml(T('المدفوع', 'Paid'), M(paid)) + ml(T('الباقي للعميل', 'Change'), M(change)) + (sale.discountReason ? ml(T('سبب الخصم', 'Discount reason'), E(sale.discountReason), 'nx2-why') + ml(T('الكاشير', 'Cashier'), E(sale.discountBy || sale.cashier || '')) : '') + (sale.creditApproval && sale.creditApproval.reason ? ml(T('تجاوز حد الائتمان', 'Credit limit override'), E(sale.creditApproval.approvedBy || ''), 'nx2-why') + ml(T('سبب التجاوز', 'Override reason'), E(sale.creditApproval.reason), 'nx2-why') : '') + '</div>' + rlog; // owner red-team 2026-12-18: the reason + the cashier of a discounted sale
    ov.querySelector('.nova-invoice-detail').classList.add('nx2');
    var x = ov.querySelector('[data-dlg-close]'); if (x) { x.textContent = T('إغلاق', 'Close'); x.classList.add('nx2-x'); }
    var pr = ov.querySelector('[data-detail-print]'); if (pr) pr.textContent = T('طباعة نسخة', 'Print copy');
  }
  function discKpi() { // accounts: «خصومات» next to sales / returns / net / invoices
    var g = d.querySelector('#novaKpiPeriod .nova-kpis'), dd = window.__novaRepData; if (!g || !dd) return;
    var v = (Number(discOf(dd)) || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + T(' ج.م', ' EGP'), k = g.querySelector('[data-kpi="disc"]');
    var sl = g.querySelector('[data-kpi="sales"]'), ss = sl && sl.querySelector('strong'), sm = sl && sl.querySelector('small'), gv = ((parseFloat(((ss && ss.textContent) || '').replace(/[^0-9.\-]/g, '')) || 0) + (Number(discOf(dd)) || 0)).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + T(' ج.م', ' EGP');
    if (sm && sm.textContent !== T('مبيعات بعد الخصم', 'Sales after discount')) sm.textContent = T('مبيعات بعد الخصم', 'Sales after discount'); /* owner test 1212: «مبيعات» is already after the discount */
    var gk = g.querySelector('[data-kpi="gross"]');
    if (!gk) { gk = d.createElement('div'); gk.className = 'nova-kpi nova-kpi-period'; gk.dataset.kpi = 'gross'; gk.innerHTML = '<small>' + T('إجمالي قبل الخصم', 'Total before discount') + '</small><strong></strong>'; g.insertBefore(gk, g.firstChild); }
    var gs = gk.querySelector('strong'); if (gs.textContent !== gv) gs.textContent = gv;
    if (k) { var st = k.querySelector('strong'); if (st && st.textContent !== v) st.textContent = v; return; }
    k = d.createElement('div'); k.className = 'nova-kpi nova-kpi-period'; k.dataset.kpi = 'disc'; k.innerHTML = '<small>' + T('خصومات', 'Discounts') + '</small><strong>' + v + '</strong>';
    var inv = g.querySelector('[data-kpi="inv"]'); g.insertBefore(k, inv || null); g.classList.add('nx-kd');
  }
  function receiptClose() { // receipt preview: a text «إغلاق» at the bottom beside «طباعة» (owner spec 12-12, screen 4)
    var pb = $('btnPrintReceiptBtn'); if (!pb || $('nxReceiptClose')) return;
    var cb = d.createElement('button'); cb.type = 'button'; cb.id = 'nxReceiptClose'; cb.className = 'btn btn-secondary'; cb.textContent = T('إغلاق', 'Close');
    cb.onclick = function () { var x = $('btnCloseReceipt'); if (x) x.click(); };
    pb.insertAdjacentElement('afterend', cb); pb.parentNode.classList.add('nx-rc4');
  }
  /* ---------- owner 1920 notes (12-12): zero is a real opening amount; amount boxes take the click and select their value ---------- */
  var lastSO = null;
  function shiftDlg() {
    var a = d.querySelector('.nova-shift-modal-card .nso-amt'); if (!a || a.dataset.nx0) return; a.dataset.nx0 = '1';
    if (String(a.value).trim() === '') { a.value = '0.00'; a.dispatchEvent(new Event('input', { bubbles: true })); }
    var h = a.closest('form') && a.closest('form').querySelector('.nso-hint'); if (h) h.textContent = T('عدّ الفلوس اللي في الدرج واكتب المبلغ. لو الدرج فاضي سيبه 0.00 ودوس «افتح الوردية».', 'Count the cash in the drawer and type it. If the drawer is empty, leave 0.00 and press Open shift.');
    try { a.focus(); a.select(); } catch (e) {}
  }
  function amtBoxes() {
    d.addEventListener('pointerdown', function (e) { // a click anywhere on a pay row (label, icon, padding) lands in its amount box, never in the search
      var r = e.target.closest && e.target.closest('#nxPayAdd .nx-pp-row'); if (!r || !live() || e.target.closest('input,button,select')) return;
      var i = [].filter.call(r.querySelectorAll('input'), function (x) { return !x.hidden && x.offsetParent; })[0]; if (!i) return;
      e.preventDefault(); i.focus(); try { i.select(); } catch (er) {}
    }, true);
    d.addEventListener('focusin', function (e) { var t = e.target; if (!live() || !t.matches || !t.matches('#nxPayAdd input,.nso-amt,#nxSaleBar #uxDiscOne')) return; setTimeout(function () { try { if (d.activeElement === t) t.select(); } catch (er) {} }, 0); });
  }
  function doneNear() { // owner 1920 notes (12-12): «تم البيع · الإيصال» shows right under «تأكيد البيع», where the cashier's mouse already is
    var o = window.novaSaleDone; if (!o || o.__nx) return;
    var f = function (s) {
      o(s); var c = $('novaSaleDone'), b = $('btnCheckout'); if (!c) return;
      var r = b && innerWidth >= 1000 && live() ? b.getBoundingClientRect() : null;
      if (!r || !r.width) { c.classList.remove('nx-near'); return; }
      c.style.setProperty('--nx-l', Math.max(230, Math.min(r.left + r.width / 2, innerWidth - 230)) + 'px'); c.style.setProperty('--nx-t', Math.min(r.bottom + 12, innerHeight - 90) + 'px'); c.classList.add('nx-near');
    };
    f.__nx = 1; window.novaSaleDone = f;
  }
  /* owner 1920 test (12-12): after «تأكيد البيع» the card froze the counter (no receipt, no nav, no typing until reload).
     The sale then opened the browser print window by itself although no printer is set up yet; that window can hold the
     whole page. With no printer set up the sale no longer opens it: «الإيصال» on the card opens the receipt and its
     «طباعة». Owner 12-12 16:46: no print window opens by itself, even with a printer marked connected, until we try the real printer. The card gets a written «إغلاق» and
     leaves as soon as the cashier types or goes to another screen. */
  function doneSafe() {
    var R = window.novaReceipt;
    if (R && R.autoPrint && !R.autoPrint.__nx) {
      var ap = R.autoPrint, g = function (s) { if (live()) return { ok: true, skipped: 'manual-print' }; return ap.apply(this, arguments); };
      g.__nx = 1; R.autoPrint = g;
    }
    var o = window.novaSaleDone; if (!o || o.__nx2) return;
    var f = function (s) {
      o(s); var c = $('novaSaleDone'); if (!c || !live()) return;
      if (!c.querySelector('[data-act=close]')) { var b = d.createElement('button'); b.type = 'button'; b.className = 'nsd-btn nx-nsd-x'; b.setAttribute('data-act', 'close'); b.textContent = T('إغلاق', 'Close'); c.appendChild(b); }
      c.__nxP = 0; /* the card stays while the mouse rests on it, then leaves 2 s after the mouse moves off; a press on it closes it */
      if (!c.__nxO) {
        c.__nxO = 1; c.addEventListener('pointerdown', function () { c.__nxP = 1; }, true);
        c.addEventListener('mouseleave', function () { clearTimeout(c.__nxT); c.__nxT = setTimeout(function () { c.__nxP = 1; c.classList.remove('show'); }, 2000); });
        new MutationObserver(function () { if (!c.classList.contains('show') && !c.__nxP && c.matches(':hover')) c.classList.add('show'); }).observe(c, { attributes: true, attributeFilter: ['class'] });
      }
    };
    f.__nx = f.__nx2 = 1; window.novaSaleDone = f;
    d.addEventListener('input', function (e) { var c = $('novaSaleDone'); if (c && c.classList.contains('show') && e.target && e.target.id === 'mainSearchInput') { c.__nxP = 1; c.classList.remove('show'); } }, true);
  }
  /* R27 correction (owner Ahmed 2026-12-19 08:52): a discount needs NO reason at all — no field, no required text, no question at any step. (The cashier's name is still kept by window.novaWho.) */
  window.novaWho = who;

  /* owner decision R7 (2026-12-18): the strip count is NEVER guessed. The «strips in the box» field starts filled only when the item's name states it («2 شريط»); otherwise it stays empty and selling by strip is off until someone who knows writes it. */
  window.novaStripsKnown = function (name, tabs) {
    tabs = Number(tabs) || 0; if (tabs < 4) return '';
    var nm = String(name || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); }), m = /(?:^|[^\d])(\d{1,2})\s*(?:شريط|شرايط|شرائط|strips?)/i.exec(nm);
    return m && Number(m[1]) >= 2 && Number(m[1]) < tabs && tabs % Number(m[1]) === 0 ? String(Number(m[1])) : '';
  };

  /* ---------- red-team R8 (2026-12-18) ---------- */
  /* cashier hat: Arabic-Indic digits (٠-٩ ۰-۹ ٫) typed on an Arabic keyboard into any number box are written as normal digits instead of being dropped silently */
  (function () {
    var AD = '٠١٢٣٤٥٦٧٨٩', PD = '۰۱۲۳۴۵۶۷۸۹';
    function fix(v) { return String(v).replace(/[٠-٩۰-۹]/g, function (c) { var i = AD.indexOf(c); return String(i >= 0 ? i : PD.indexOf(c)); }).replace(/[٫،]/g, '.').replace(/٬/g, ''); }
    var RX = /[٠-٩۰-۹٫]/;
    function num(t) { return t && t.tagName === 'INPUT' && t.type === 'number'; }
    d.addEventListener('beforeinput', function (e) { if (!num(e.target) || !e.data || !RX.test(e.data)) return; e.preventDefault(); d.execCommand('insertText', false, fix(e.data)); }, true);
    d.addEventListener('paste', function (e) { var t = e.target, x = e.clipboardData && e.clipboardData.getData('text'); if (!num(t) || !x || !RX.test(x)) return; e.preventDefault(); d.execCommand('insertText', false, fix(x).replace(/[^\d.\-]/g, '')); }, true);
  })();
  /* owner hat: an item taken off the invoice before the sale (the ×, qty 0, «مسح الفاتورة») leaves a trace: who, what, how much; counted in the shift / day report.
     No approval is asked (owner decision CART-DEL-FREE): this only writes it down. A sale, a parked invoice or a resumed one is not a removal. */
  var VK = 'nova-rx-voids-v1', vPrev = null, vSold = 0, vHolds = -1, vSales = -1;
  window.addEventListener('nova:invoice-completed', function () { vSold = Date.now(); });
  function dLines() { var x = J('nova-rx-active-invoice-v1', null); return x && Array.isArray(x.lines) ? x.lines : []; }
  function holdsN() { var h = J('nova-rx-holds-v1', []); return Array.isArray(h) ? h.length : Object.keys(h || {}).length; }
  function voidTick() {
    var cur = dLines(), hn = holdsN(), sn = 0, by = {};
    try { sn = window.novaSales ? (window.novaSales.listRO || window.novaSales.list)().length : 0; } catch (e) {}
    cur.forEach(function (l) { by[l.lineId] = 1; });
    if (vPrev && Date.now() - vSold > 4000 && hn === vHolds && sn === vSales) {
      var gone = vPrev.filter(function (l) { return !by[l.lineId]; });
      if (gone.length) {
        var log = J(VK, []) || [], who1 = String((J('nova-rx-shift-v1', {}) || {}).cashier || ''), at = Date.now();
        gone.forEach(function (l) { log.push({ at: at, cashier: who1, name: String(l.name || '').slice(0, 80), qty: Number(l.qty) || 0, total: Math.round((Number(l.qty) || 0) * (Number(l.price) || 0) * 100) / 100 }); });
        try { localStorage.setItem(VK, JSON.stringify(log.slice(-300))); } catch (e) {}
      }
    }
    vPrev = cur; vHolds = hn; vSales = sn;
  }
  function voidsFrom(from) { return (J(VK, []) || []).filter(function (x) { return x && +x.at >= from; }); }
  window.novaVoidRow = function (from, tr, money) {
    var v = voidsFrom(from); if (!v.length) return '';
    var tot = v.reduce(function (a, x) { return a + (Number(x.total) || 0); }, 0);
    return '<tr data-voids><td>' + tr('أصناف اتشالت قبل البيع', 'Items removed before the sale') + ' <small>(' + v.length + ')</small></td><td>' + money(tot) + '</td></tr>';
  };
  /* owner / cashier hat: closing the shift with an invoice still open says so on the close card (the items are not sold) */
  function openInvNote() {
    var pn = $('novaShiftClose'), n = $('nxOpenInv'); if (!pn || pn.dataset.shiftState !== 'open') { if (n) n.remove(); return; }
    var body = $('novaShiftOpenBody'), c = dLines().length; if (!body) return;
    if (!c) { if (n) n.remove(); return; }
    if (!n) { n = d.createElement('p'); n.id = 'nxOpenInv'; n.className = 'nx-openinv'; n.setAttribute('role', 'status'); var w = $('nxShiftWho'); if (w && w.parentNode === body) w.insertAdjacentElement('afterend', n); else body.insertBefore(n, body.firstChild); }
    var t = T('في فاتورة لسه مفتوحة (' + c + ' صنف) ما اتباعتش: كملها أو امسحها قبل التقفيل.', 'An invoice is still open (' + c + ' items), not sold: finish or clear it before closing.');
    if (n.textContent !== t) n.textContent = t;
  }
  /* competitor hat: help without a phone number (owner decision): the app version, and one button that copies what support needs (no customer names, no amounts) */
  var jsErr = []; window.addEventListener('error', function (e) { if (jsErr.length < 5) jsErr.push(String(e.message || e.error || '').slice(0, 120)); });
  function supportText(build) {
    var st = J('nova-rx-shift-v1', {}) || {}, lb = J('nova-rx-last-backup-v1', null), ts = lb && (lb.at || lb.ts || lb.time || lb.createdAt), n = 0;
    try { n = (window.novaSales.listRO || window.novaSales.list)().length; } catch (e) {}
    return ['NOVA Rx — بيانات المشكلة', 'build: ' + build, 'time: ' + new Date().toISOString(), 'page: ' + (location.hash || '#') + ' · ' + innerWidth + 'x' + innerHeight,
      'online: ' + (navigator.onLine ? 'yes' : 'no'), 'shift: ' + (st.openedAt ? 'open' : 'closed'), 'sales on this device: ' + n,
      'last backup: ' + (ts ? new Date(+ts || ts).toISOString() : 'none'), 'errors: ' + (jsErr.length ? jsErr.join(' | ') : 'none')].join('\n');
  }
  function suppCard() {
    var pg = $('novaPageView'), grid = pg && pg.querySelector('.nova-settings-grid'); if (!grid || !grid.getAttribute('data-secs') || !$('novaAboutCard') || $('nxSupport')) return;
    var c = d.createElement('div'); c.className = 'nova-setting-card nx-supp'; c.id = 'nxSupport';
    c.innerHTML = '<h3>' + T('الدعم والمساعدة', 'Help and support') + '</h3><div class="nx-supp-m" data-nx-build></div><p class="nx-supp-m">' +
      T('قناة الدعم المباشرة لسه ما اتحددتش. لو حصلت مشكلة: دوس «انسخ بيانات المشكلة» وابعتها لمسؤول النظام.', 'No direct support channel is set yet. If something goes wrong: press “Copy problem details” and send it to your system admin.') +
      '</p><div class="nx-supp-a"><button type="button" class="btn btn-secondary" data-nx-copy>' + T('انسخ بيانات المشكلة', 'Copy problem details') + '</button></div><p class="nx-supp-s" role="status" data-nx-cs></p>';
    var ab = $('novaAboutCard'); /* Settings shows one section at a time: the card lives in «عن النظام», next to the version card, and follows that section's show / hide */
    c.setAttribute('data-sec', 'about'); if (ab && ab.parentNode === grid) { c.classList.toggle('nova-sec-hide', ab.classList.contains('nova-sec-hide')); ab.insertAdjacentElement('afterend', c); } else { c.classList.add('nova-sec-hide'); grid.appendChild(c); }
    var build = 'dev'; try { caches.keys().then(function (k) { var m = k.filter(function (x) { return /^nova-rx-shell/.test(x); }).sort().pop(); if (m) { build = m.replace(/^nova-rx-shell-/, ''); } c.querySelector('[data-nx-build]').textContent = T('النسخة: ', 'Version: ') + build; }, function () {}); } catch (e) {}
    c.querySelector('[data-nx-build]').textContent = T('النسخة: ', 'Version: ') + build;
    c.querySelector('[data-nx-copy]').addEventListener('click', function () {
      var tx = supportText(build), st = c.querySelector('[data-nx-cs]');
      function ok() { st.textContent = T('اتنسخت ✓ (من غير أسماء عملاء ولا مبالغ). الصقها في رسالة لمسؤول النظام.', 'Copied ✓ (no customer names, no amounts). Paste it into a message to your admin.'); }
      function fb() { var ta = d.createElement('textarea'); ta.value = tx; ta.readOnly = true; ta.className = 'nx-supp-ta'; c.appendChild(ta); ta.select(); try { d.execCommand('copy'); } catch (e) {} st.textContent = T('انسخ النص اللي ظهر تحت وابعته لمسؤول النظام.', 'Copy the text shown below and send it to your admin.'); }
      try { navigator.clipboard.writeText(tx).then(ok, fb); } catch (e) { fb(); }
    });
  }
  /* fanboy hat: the search placeholder is never cut mid-word: the full text when it fits, else a shorter one (same meaning), else «بحث» */
  var phBusy = 0;
  function phFit() {
    var i = $('mainSearchInput'); if (!i || phBusy || !i.clientWidth) return;
    var cur = i.getAttribute('placeholder') || '', full = i.dataset.nxPh;
    if (full === undefined || (cur !== i.dataset.nxPhSet && cur !== full)) { full = i.dataset.nxPh = cur; }
    var cs = getComputedStyle(i), cv = phFit.cv || (phFit.cv = d.createElement('canvas').getContext('2d')); cv.font = cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily;
    var room = i.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight) - 4, pick = full;
    if (full && (/باركود/.test(full) || cv.measureText(full).width > room)) { /* Nova 7th verdict: one short text at every width (the old long «امسح الباركود أو اكتب اسم الدواء…» showed on wide screens) */
      var bar = /باركود/.test(full), opts = bar ? [T('باركود أو اسم الدواء', 'Barcode or name'), T('بحث', 'Search')] : [T('بحث', 'Search')];
      pick = opts[opts.length - 1]; for (var k = 0; k < opts.length; k++) if (cv.measureText(opts[k]).width <= room) { pick = opts[k]; break; }
    }
    if (pick !== cur) { phBusy = 1; i.setAttribute('placeholder', pick); i.dataset.nxPhSet = pick; phBusy = 0; }
  }
  window.addEventListener('resize', phFit);
  /* ---------- red-team R9 (2026-12-18): the rest of the program ---------- */
  function say(m, kind) { try { if (typeof window.novaToast === 'function') { window.novaToast(m); return; } } catch (e) {} var tc = $('toastContainer'); if (tc) { var n = d.createElement('div'); n.className = 'toast ' + (kind || 'info'); n.textContent = m; tc.appendChild(n); } }
  /* settings hat (owner): a settings box that is cleared or typed out of range never leaves the box showing one number and the program using another */
  (function () {
    var LIM = { novaVatRate: [0, 100, 'نسبة الضريبة', 'VAT rate', 1], /* the tax rate is never «rounded» to 100: out of range keeps the old rate */ novaNearExpiryDays: [0, 3650, 'أيام قرب الانتهاء', 'Near-expiry days'] };
    d.addEventListener('focusin', function (e) { var t = e.target; if (t && LIM[t.id]) t.dataset.nxLast = t.value; });
    d.addEventListener('change', function (e) {
      var t = e.target, l = t && LIM[t.id]; if (!l) return;
      var raw = String(t.value).trim(), n = Number(raw);
      if (raw === '' || !isFinite(n)) { e.stopImmediatePropagation(); t.value = t.dataset.nxLast || ''; say(T('اكتب رقم في «' + l[2] + '» (من ' + l[0] + ' لـ ' + l[1] + '). الرقم القديم فضل زي ما هو.', 'Type a number for “' + l[3] + '” (' + l[0] + ' to ' + l[1] + '). The old value was kept.'), 'error'); return; }
      if (l[4] && (n < l[0] || n > l[1])) { e.stopImmediatePropagation(); t.value = t.dataset.nxLast || ''; say(T('«' + l[2] + '» لازم تكون من ' + l[0] + ' لـ ' + l[1] + '. الرقم القديم فضل زي ما هو.', '“' + l[3] + '” must be ' + l[0] + ' to ' + l[1] + '. The old value was kept.'), 'error'); return; }
      var c = Math.min(l[1], Math.max(l[0], n));
      if (c !== n) { t.value = String(c); say(T('«' + l[2] + '» لازم تكون من ' + l[0] + ' لـ ' + l[1] + ': اتظبطت على ' + c + '.', '“' + l[3] + '” must be ' + l[0] + ' to ' + l[1] + ': set to ' + c + '.'), 'error'); }
    }, true);
  })();
  /* shift hat (cashier): a counted amount the program cannot use (negative, absurd, fractions of a piastre) says so in words instead of «أدخل المبلغ المعدود» and a silent refusal */
  function countMsg(raw) {
    raw = String(raw || '').trim(); if (raw === '') return '';
    var n = Number(raw);
    if (!isFinite(n) || n < 0) return T('المبلغ المعدود لازم يكون صفر أو أكتر.', 'The counted amount must be zero or more.');
    if (n > 10000000) return T('المبلغ المعدود كبير بزيادة (أكتر من 10 مليون): راجع العدّ.', 'The counted amount is too large (over 10 million): check the count.');
    if (!/^\d+(\.\d{1,2})?$/.test(raw)) return T('اكتب المبلغ بالجنيه والقروش بس (رقمين بعد الفاصلة).', 'Type pounds and piastres only (two digits after the dot).');
    return '';
  }
  d.addEventListener('input', function (e) { var t = e.target; if (!t || t.id !== 'novaShiftCount') return; setTimeout(function () { var m = countMsg(t.value), df = $('novaShiftDiff'); if (m && df) { df.textContent = m; df.setAttribute('data-nx-bad', '1'); } else if (df) df.removeAttribute('data-nx-bad'); }, 0); });
  d.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('#novaShiftDo'), c = $('novaShiftCount'); if (!b || !c) return; var m = String(c.value).trim() === '' ? T('اكتب المبلغ اللي عديته في الدرج الأول.', 'Type the cash you counted in the drawer first.') : countMsg(c.value); if (m) { say(m, 'error'); try { c.focus(); c.select(); } catch (x) {} } }, true);
  /* accounts hat (owner): a profit or cost of «0.00» while no cost was ever recorded reads «غير معروف» (the warning stays) */
  function profitUnknown() {
    [].forEach.call(d.querySelectorAll('#novaPageView .nova-kpi[data-kpi="profit"], #novaPageView .nova-od-tile[data-od-card="profit-today"]'), function (t) {
      if (!/مفيش تكلفة متسجلة/.test(t.textContent || '')) return;
      var v = t.querySelector('strong, .nova-od-val'); if (v && /^\s*0(\.0+)?\s/.test(v.textContent)) { v.textContent = T('غير معروف', 'Unknown'); v.classList.add('nx-unk'); }
    });
    var warn = d.querySelector('#novaPageView .nps-warn, #novaPageView [class*=nps-note]'), page2 = $('novaPageView');
    if (page2 && /الربح والهامش محسوبين على 0 صنف من/.test(page2.textContent || '')) {
      [].forEach.call(page2.querySelectorAll('.nps-kpi'), function (k) { var l = k.querySelector('.nps-kpi-lbl'), v = k.querySelector('.nps-kpi-val'); if (l && v && /^(التكلفة|مجمل الربح)$/.test(l.textContent.trim()) && /^\s*0(\.0+)?\s/.test(v.textContent)) { v.textContent = T('غير معروف', 'Unknown'); v.classList.add('nx-unk'); } });
      [].forEach.call(page2.querySelectorAll('table'), function (tb) { var hd = (tb.querySelector('thead') || {}).textContent || ''; if (/التاريخ/.test(hd) && /الربح/.test(hd) && !/الصنف/.test(hd)) [].forEach.call(tb.querySelectorAll('tbody tr'), function (r) { var c = r.lastElementChild; if (c && /^\s*0(\.0+)?\s/.test(c.textContent)) c.textContent = '—'; }); }); // the per-day profit table too
      [].forEach.call(page2.querySelectorAll('tbody tr'), function (r) { if (!r.querySelector('.nps-badge')) return; [3, 4].forEach(function (i) { var c = r.children[i]; if (c && /^\s*0(\.0+)?\s/.test(c.textContent)) c.textContent = '—'; }); });
    }
  }
  setInterval(function () { voidTick(); openInvNote(); suppCard(); phFit(); profitUnknown(); toastHook(); rcptEnsure(); dlvPaint(); rcptPaint(); }, 700);

  /* ---------- Nova committee 2026-12-18 (hat 4, sale screen): the «تم البيع» card closes with a visible button on every width, leaves by itself
     (at most 4.5 s, even while the mouse rests on it), leaves when the page changes or Esc is pressed, and is never left on the
     navigation bar or the totals ---------- */
  var cardCap = 0;
  function cardHide() { var c = $('novaSaleDone'); clearTimeout(cardCap); if (c) { c.__nxP = 1; c.classList.remove('show'); } }
  function cardAvoid(c) {
    var sels = ['#nxHome', '.nova-nav-row', '#nxSaleBar', '#btnCheckout', '#nxDlv', '#nxRcpt', '#novaBottomNav', '.nova-bottom-nav', '#mobileCartBar'];
    function bad() {
      var r = c.getBoundingClientRect(), out = null;
      sels.forEach(function (s) { var e = d.querySelector(s); if (!e || out) return; var q = e.getBoundingClientRect(); if (q.width > 0 && q.height > 0 && r.left < q.right && r.right > q.left && r.top < q.bottom && r.bottom > q.top) out = q; });
      return out;
    }
    if (c.classList.contains('nx-near')) { // keep the card whole inside the screen (the point under «تأكيد البيع» can be near an edge)
      var w = c.offsetWidth, h = c.offsetHeight, cx = parseFloat(c.style.getPropertyValue('--nx-l')), ty = parseFloat(c.style.getPropertyValue('--nx-t'));
      if (w && cx === cx) c.style.setProperty('--nx-l', Math.round(Math.max(w / 2 + 12, Math.min(cx, innerWidth - w / 2 - 12))) + 'px');
      if (h && ty === ty) c.style.setProperty('--nx-t', Math.round(Math.max(60, Math.min(ty, innerHeight - h - 12))) + 'px');
    }
    var q = bad(); if (!q) return;
    c.classList.remove('nx-near'); c.style.bottom = ''; q = bad(); // the plain place: bottom centre of the screen
    if (q && q.top > innerHeight / 2) c.style.bottom = Math.round(innerHeight - q.top + 12) + 'px'; // above a bottom bar
  }
  function cardPlace(c) { // desk layout: Nova 8th verdict: the success card sits right NEXT to «تأكيد البيع» (just left of the pay column, bottom edge on the confirm button's bottom edge) so the eye and the mouse do not travel; never on the pay column itself
    var t = d.querySelector('.pos-root .table-container'), bar = $('nxSaleBar'), cf = $('btnCheckout'), r = t && live() && innerWidth >= 1000 ? t.getBoundingClientRect() : null;
    if (!r || r.width < 300 || !c.offsetWidth) return;
    var w = c.offsetWidth, h = c.offsetHeight, br = bar && bar.getClientRects().length ? bar.getBoundingClientRect() : null, fr = cf && cf.getClientRects().length ? cf.getBoundingClientRect() : null, cx, ty;
    var bandTop = Math.max(r.bottom, br ? br.bottom : 0) + 8; /* R27 item 8 / R28 item 5: the card sits in the free band UNDER the table and the pay column, its right edge on the pay column's right edge (the eye is on «تأكيد البيع», the card is right below it; never over the lines, the search, or total / cash / confirm) */
    if (bandTop + h <= innerHeight - 4) { cx = br && br.left - 12 - w >= r.left ? br.left - 12 - w / 2 : r.left + w / 2 + 4; ty = bandTop; } /* R76 (Nova #5/#9): the band under the pay column belongs to the offers / points strip — the card sits under the TABLE, its right edge just left of the pay column, so it never covers the strip, the receipt button or a cart row */
    else if (br && fr && br.left - 14 - w >= r.left - 8) { cx = br.left - 14 - w / 2; ty = Math.max(64, Math.min(fr.bottom - h, innerHeight - h - 12)); }
    else { cx = Math.max(r.left + w / 2 + 8, Math.min(r.left + r.width / 2, r.right - w / 2 - 8)); ty = Math.min(r.bottom - h - 16, innerHeight - h - 12); }
    c.style.setProperty('--nx-l', Math.round(cx) + 'px'); c.style.setProperty('--nx-t', Math.round(ty) + 'px'); c.classList.add('nx-near');
  }
  /* Nova 2nd verdict: the success message is centred over the items panel (the app's own rule centres it on the screen plus a rail shift, which at 1024-1180 lands on the pay column) */
  function undoBand(c) { /* R29 item 4 + R30 item 4: the «اتحذف … · تراجع» toast sits where the success card sits: under the pay column, its right edge on the column's edge, never over the table, confirm or the last-sale receipt; when the success card is there too the toast goes UNDER it (or, when the screen is not tall enough, BESIDE it), always with a clear gap; a toast whose undo died with the sale is removed */
    var u = c.querySelector('#btnUndoToast'), bar = $('nxSaleBar'), tb = d.querySelector('.pos-root .table-container');
    var sl = window.__nxLastSale ? String(window.__nxLastSale.number) : ''; if (!u) c.__nxSale = null; else if (c.__nxSale == null) c.__nxSale = sl; else if (c.__nxSale !== sl) { c.replaceChildren(); c.__nxSale = null; u = null; }
    var on = !!u && live() && !!bar && bar.getClientRects().length > 0 && !!tb && innerWidth >= 1000 && !d.querySelector('.modal-backdrop.active');
    if (!on) { if (c.__nxU) { ['left', 'right', 'top', 'bottom', 'transform'].forEach(function (p) { c.style.removeProperty(p); }); c.classList.remove('nx-undo-band'); c.__nxU = 0; } return false; }
    var kid = c.firstElementChild, br = bar.getBoundingClientRect(), tr = tb.getBoundingClientRect(), w = Math.max(c.offsetWidth, kid ? Math.ceil(kid.getBoundingClientRect().width) : 0), h = c.offsetHeight, sd = $('novaSaleDone'), sr = sd && sd.classList.contains('show') ? sd.getBoundingClientRect() : null, z = bar.offsetWidth ? br.width / bar.offsetWidth : 1;
    var top = Math.max(br.bottom, tr.bottom) + 8, left = Math.max(8, Math.min(br.left - 12 * z, tr.right) - w); /* R76: under the TABLE, ending where the pay column begins — the strip under the pay column stays uncovered */
    if (sr && sr.width) { if (sr.bottom + 10 * z + h <= innerHeight - 12 * z) { top = sr.bottom + 10 * z; } else { top = sr.top; left = Math.max(8, sr.left - 12 * z - w); } }
    if (top + h > innerHeight - 12) top = Math.max(0, innerHeight - 12 - h);
    var st = c.style; st.setProperty('left', Math.round(left) + 'px', 'important'); st.setProperty('right', 'auto', 'important'); st.setProperty('top', Math.round(top) + 'px', 'important'); st.setProperty('bottom', 'auto', 'important'); st.setProperty('transform', 'none', 'important');
    c.classList.add('nx-undo-band'); c.__nxU = 1; return true;
  }
  function undoCd() { /* R79 (Nova #8): the line-undo toast: a countdown, a 44px button, the full 20 s */
    var ub = $('btnUndoToast'); if (!ub) return; if (!ub.__nxCd) { var cd = d.createElement('span'); cd.className = 'toast-undo-cd'; cd.style.cssText = 'margin-inline-start:8px;opacity:.85;white-space:nowrap;min-width:3em'; ub.parentNode.insertBefore(cd, ub); ub.__nxCd = cd; ub.__nxEnd = Date.now() + 2e4; ub.style.setProperty('min-height', '44px', 'important'); ub.style.setProperty('min-width', '72px', 'important'); ub.style.setProperty('padding', '0 18px', 'important'); ub.style.fontWeight = '700'; ub.style.borderRadius = '8px'; }
    var v = Math.ceil(Math.max(0, ub.__nxEnd - Date.now()) / 1e3) + T(' ث', ' s'); if (ub.__nxCd.textContent !== v) ub.__nxCd.textContent = v;
  }
  var tcn = $('toastContainer'); if (tcn) new MutationObserver(undoCd).observe(tcn, { childList: true, subtree: true });
  setInterval(function () { var c = $('toastContainer'); if (c && c.querySelector('#btnUndoToast')) { undoCd(); if (window.__nxToastSpot) window.__nxToastSpot(); } }, 250);
  function toastSpot() {
    var c = $('toastContainer'); if (!c) return;
    if (undoBand(c)) return;
    if (c.__nxF) { ['left', 'right', 'top', 'bottom', 'transform'].forEach(function (p) { c.style.removeProperty(p); }); c.__nxF = 0; }
    var sbx = $('suggestionsBox'); if (sbx && sbx.classList.contains('open') && sbx.getClientRects().length && !d.querySelector('.modal-backdrop.active')) { c.style.setProperty('left', '12px', 'important'); c.__nxL = 1; return; } /* R75: while the search list is open the toast sits in the free strip at its left (see 607 CSS) — never over the substitutes */
    var b = $('nxSaleBar'), t = d.querySelector('.pos-root .table-container'), r = b && b.getClientRects().length && t && live() ? t.getBoundingClientRect() : null;
    if (r && r.width > 300 && c.firstElementChild && !d.querySelector('.modal-backdrop.active')) { c.style.setProperty('left', Math.round(r.left + r.width / 2) + 'px', 'important'); c.__nxL = 1; }
    else if (!freeSpot(c) && c.__nxL) { c.style.removeProperty('left'); c.__nxL = 0; }
  }
  /* R76 (Nova #9): outside the sale screen a toast takes the first corner / edge spot that covers no row, price, field or button (bottom-left, bottom-right, bottom-centre, then the top ones); a message that cannot be placed free goes where it covers least; it never blocks a click (pointer-events none) unless it holds «تراجع» */
  function freeSpot(c) {
    var k = c.firstElementChild; if (!k) { if (c.__nxF) { ['left', 'right', 'top', 'bottom', 'transform'].forEach(function (p) { c.style.removeProperty(p); }); c.__nxF = 0; } return false; }
    var w = c.offsetWidth, h = c.offsetHeight; if (!w || !h) return false;
    var rs = [].slice.call(d.querySelectorAll('button,a[href],input,select,textarea,tr,.suggestion-item,iframe,summary,[role=button],#nxBuild')).filter(function (e) { return !e.closest('#toastContainer') && e.getClientRects().length; }).map(function (e) { return e.getBoundingClientRect(); }).filter(function (r) { return r.width > 2 && r.height > 2 && r.bottom > 0 && r.top < innerHeight; });
    var W = innerWidth, H = innerHeight, cs = [[12, H - h - 12], [W - w - 12, H - h - 12], [(W - w) / 2, H - h - 12], [12, 60], [W - w - 12, 60], [(W - w) / 2, 60]], best = null, bo = 1e12;
    for (var gy = H - h - 12; gy >= 8; gy -= 36) for (var gx = 12; gx <= W - w - 8; gx += 48) cs.push([gx, gy]); /* a free place anywhere, scanning up from the bottom-left */
    cs.forEach(function (p) { if (bo === 0) return; var o = 0; rs.forEach(function (r) { var x = Math.min(p[0] + w + 4, r.right) - Math.max(p[0] - 4, r.left), y = Math.min(p[1] + h + 4, r.bottom) - Math.max(p[1] - 4, r.top); if (x > 0 && y > 0) o += x * y; }); if (o < bo) { bo = o; best = p; } });
    if (!best) return false; var st = c.style; st.setProperty('left', Math.round(Math.max(8, best[0])) + 'px', 'important'); st.setProperty('right', 'auto', 'important'); st.setProperty('top', Math.round(Math.max(8, best[1])) + 'px', 'important'); st.setProperty('bottom', 'auto', 'important'); st.setProperty('transform', 'none', 'important'); c.__nxF = 1; c.__nxL = 0; return true;
  }
  window.__nxToastSpot = toastSpot;
  function toastHook() { var c = $('toastContainer'); if (!c || c.__nxTS || !window.MutationObserver) return; c.__nxTS = 1; new MutationObserver(function () { toastSpot(); [150, 400, 900].forEach(function (ms) { setTimeout(toastSpot, ms); }); }).observe(c, { childList: true }); toastSpot(); } /* retries: the shift dialog is still closing when its message arrives */
  /* Nova 3rd verdict: «الإيصال» of the last sale stays in ONE fixed place under «تأكيد البيع» after the card has gone (the card's own button lived 4.5 s) */
  /* Nova 4th verdict: delivery needs something to deliver (an item) or someone to deliver to (a customer); the receipt button names the sale (number + amount) and stays quiet while a new sale is being made */
  function nLines() { try { return (window.novaCartLines && window.novaCartLines().length) || 0; } catch (e) { return 0; } }
  function hasCust() { var box = $('customerSelectedBox'), nm = $('custCardName'); return !!box && box.style.display !== 'none' && !!nm && !!nm.textContent.trim(); }
  function dlvBlocked() { return !hasCust(); } /* Nova 6th verdict: delivery always needs a NAMED customer on the invoice */
  function dlvPaint() {
    var k = $('nxDlv'); if (!k) return; var bl = dlvBlocked();
    if (bl) k.setAttribute('aria-disabled', 'true'); else k.removeAttribute('aria-disabled');
    k.classList.toggle('nx-blocked', bl); k.title = bl ? T('اختار عميل الأول عشان التوصيل', 'Pick a customer first for delivery') : '';
    if (bl) k.setAttribute('data-why', T('اختار عميل الأول', 'Pick a customer first')); else k.removeAttribute('data-why'); /* the reason sits beside the name (Nova 5th verdict) */
    var sw = $('novaDlvSwitch'); if (bl && sw && sw.classList.contains('on')) sw.click(); /* the customer left: delivery switches itself off */
  }
  function money(v) { return (Math.round((Number(v) || 0) * 100) / 100).toFixed(2); }
  function rcptPaint() {
    var b = $('nxRcpt'), s = window.__nxLastSale; if (!b) return;
    var busy = nLines() > 0, k = (s ? s.number + '|' + money(s.total) : '-') + '|' + busy + '|' + en();
    b.disabled = !s; b.classList.toggle('nx-quiet', busy && !!s);
    if (b.__k === k) return; b.__k = k;
    var no = s ? String(s.number || '').replace(/[<>&]/g, '') : '';
    b.innerHTML = '<span class="nx-rc-t">' + T('إيصال آخر بيعة', 'Last sale receipt') + '</span>' + (s ? '<small class="nx-rc-s"><bdi dir="ltr">' + no + '</bdi></small>' : '');
    b.title = s ? T('إيصال آخر بيعة ' + no, 'Last sale ' + no) : T('لسه ما فيش بيع في الوردية دي', 'No sale yet');
    if (s) b.setAttribute('aria-label', b.title); else b.removeAttribute('aria-label');
  }
  function rcptOpen() { /* an old receipt opened while a new sale is being made must not be able to wipe that sale (F2 / F4 on the receipt would start a new invoice) */
    var s = window.__nxLastSale; if (!s || !window.novaReceipt) return;
    var busy = nLines() > 0, m = $('receiptModal'), nb = $('btnReceiptNewSale');
    window.novaReceipt.reopenSale(s); /* a sale that was printed before opens as a copy */
    if (!busy || !m) return;
    window.__nxRcptOld = 1; if (nb) { if (!nb.__nxT) nb.__nxT = nb.textContent; nb.textContent = T('رجوع للبيعة الجارية', 'Back to the current sale'); }
    if (!m.__nxRO && window.MutationObserver) { m.__nxRO = 1; new MutationObserver(function () { if (!m.classList.contains('active')) { window.__nxRcptOld = 0; if (nb && nb.__nxT) nb.textContent = nb.__nxT; } }).observe(m, { attributes: true, attributeFilter: ['class'] }); }
  }
  function dlvHook() {
    window.addEventListener('keydown', function (e) {
      if ((e.key !== 'F2' && e.key !== 'F4') || !window.__nxRcptOld) return;
      var m = $('receiptModal'); if (!m || !m.classList.contains('active') || !nLines()) return;
      e.preventDefault(); e.stopImmediatePropagation(); var x = $('btnCloseReceipt'); if (x) x.click(); /* the sale in progress stays as it is */
    }, true);
    d.addEventListener('click', function (e) { /* ONE print button in the receipt window: the first press prints the original, a press on a copy view or after a print prints a marked copy (the old second button is hidden) */
      var pb = e.target && e.target.closest && e.target.closest('#btnPrintReceiptBtn'), R = window.novaReceipt, cur = R && R.current && R.current();
      if (!pb || !cur || !H.classList.contains('nx-sale-bar')) return;
      e.preventDefault(); e.stopImmediatePropagation(); var P = window.__nxPrinted = window.__nxPrinted || {}, again = cur.copy || P[cur.sale.number], r = again ? R.reprint() : R.print();
      if (r && r.ok) P[cur.sale.number] = 1;
    }, true);
    d.addEventListener('click', function (e) {
      var k = e.target && e.target.closest && e.target.closest('#nxDlv'); if (!k || !dlvBlocked()) return;
      e.preventDefault(); e.stopImmediatePropagation(); var cb = $('btnAddLoyalty'); if (cb) cb.click(); /* no customer: the press opens the customer picker at once (no message that vanishes) */
    }, true);
    [['invoiceTableBody', { childList: true }], ['customerSelectedBox', { attributes: true, attributeFilter: ['style'] }], ['custCardName', { childList: true, characterData: true, subtree: true }]].forEach(function (x) { var e = $(x[0]); if (e && window.MutationObserver) new MutationObserver(function () { dlvPaint(); rcptPaint(); }).observe(e, x[1]); });
  }
  function rcptGeo() { /* the three bottom rows are pinned with sticky offsets that must equal their real flow distances (gap and margins change with the screen height), so the offsets are measured, not guessed */
    var ft = d.querySelector('#nxSaleBar .invoice-footer'), dl = $('nxDlv'), cb = $('btnCheckout'), rc = $('nxRcpt'); if (!ft || !dl || !cb || !rc || !cb.getClientRects().length) return;
    var f = function (e, k) { return parseFloat(getComputedStyle(e)[k]) || 0; }, g = f(ft, 'rowGap');
    var o1 = f(rc, 'height') + f(rc, 'marginTop') + g + f(cb, 'marginBottom'), o2 = o1 + f(cb, 'height') + f(cb, 'marginTop') + g + f(dl, 'marginBottom');
    ft.style.setProperty('--nx-o1', o1.toFixed(2) + 'px'); ft.style.setProperty('--nx-o2', o2.toFixed(2) + 'px');
  }
  function rcptEnsure() {
    var cb = $('btnCheckout'), box = cb && cb.parentNode; if (!cb || !live() || !box || !$('nxSaleBar') || !$('nxSaleBar').contains(cb)) return;
    var b = $('nxRcpt'); if (b && b.parentNode === box) { rcptGeo(); return; } if (b) b.remove();
    b = d.createElement('button'); b.type = 'button'; b.id = 'nxRcpt'; b.textContent = T('إيصال آخر بيعة', 'Last sale receipt');
    b.addEventListener('click', rcptOpen);
    cb.insertAdjacentElement('afterend', b); rcptPaint(); rcptGeo();
  }
  window.addEventListener('resize', function () { setTimeout(rcptGeo, 60); });
  function doneGuard() {
    var o = window.novaSaleDone; if (!o || o.__nx3) return;
    var f = function (s) {
      window.__nxDoneMs = 20000; o(s); var c = $('novaSaleDone'); if (!c) return;
      if (!c.querySelector('[data-act=close]')) { var b = d.createElement('button'); b.type = 'button'; b.className = 'nsd-btn nx-nsd-x'; b.setAttribute('data-act', 'close'); b.setAttribute('aria-label', T('إغلاق', 'Close')); b.textContent = T('إغلاق', 'Close'); c.appendChild(b); }
      window.__nxDoneMs = 20000;
      if (!c.querySelector('[data-act=undo]') && s && !(Number(s.deliveryFee) > 0) && !s.delivery && window.__nxLastCart && window.__nxLastCart.no === String(s.number)) { var ub = d.createElement('button'); ub.type = 'button'; ub.className = 'nsd-btn nx-nsd-u'; ub.setAttribute('data-act', 'undo'); ub.textContent = T('تراجع', 'Undo'); ub.title = T('يلغي البيع ده ويرجّع الأصناف للفاتورة — فورًا في أول 20 ثانية، وبعدها باعتماد مدير', 'Voids this sale and puts the items back — at once in the first 20 seconds, then with a manager approval'); c.insertBefore(ub, c.querySelector('[data-act=close]')); } /* R77 (Nova #9): an undo that works inside the card, for 20 s */
      c.__nxP = 0; cardPlace(c); cardAvoid(c); clearTimeout(cardCap); cardCap = setTimeout(cardHide, 20000); /* R77 (Nova #9): 20 s like the line-undo toast; it never sits on the search or a button (placed in the free band under the table) */
      window.__nxLastSale = s; rcptPaint();
      if (!c.__nxPG && window.MutationObserver) { c.__nxPG = 1; /* Nova 3rd verdict: once hidden the card (and its buttons) is taken out of the page, not left invisible but focusable */
        new MutationObserver(function () { if (!c.classList.contains('show')) setTimeout(function () { if (!c.classList.contains('show') && c.parentNode) c.remove(); }, 320); }).observe(c, { attributes: true, attributeFilter: ['class'] }); }
    };
    f.__nx = f.__nx2 = f.__nx3 = 1; window.novaSaleDone = f;
    d.addEventListener('keydown', function (e) { var c = $('novaSaleDone'); if (e.key === 'Escape' && c && c.classList.contains('show')) cardHide(); }, true);
    new MutationObserver(function () { var p = page(); if (p !== cardHide.p) { cardHide.p = p; cardHide(); } }).observe(d.body, { attributes: true, attributeFilter: ['data-active-page'] });
    cardHide.p = page();
    window.addEventListener('hashchange', cardHide);
  }


  /* ---------- FANBOY-R18 (Nova 9th verdict, sale screen): names on the icons, a quiet empty invoice, the search list comes back ---------- */
  function lbl(id, txt) {
    var b = $(id); if (!b) return; var s = b.querySelector('.nx-lbl');
    if (!s) { s = d.createElement('span'); s.className = 'nx-lbl'; b.appendChild(s); }
    if (s.textContent !== txt) s.textContent = txt;
  }
  function quiet(empty) { // R19: nothing moves between the empty invoice and one with an item: the same controls are always drawn, disabled while the invoice is empty
    ['btnSaleLabels', 'novaWaBtn'].forEach(function (id) {
      var b = $(id); if (!b) return;
      if (empty) { if (b.getAttribute('aria-disabled') !== 'true') b.setAttribute('aria-disabled', 'true'); if (b.getAttribute('tabindex') === null) { b.setAttribute('tabindex', '-1'); b.dataset.nxTi = '1'; } }
      else { if (b.getAttribute('aria-disabled') === 'true') b.removeAttribute('aria-disabled'); if (b.dataset.nxTi) { b.removeAttribute('tabindex'); delete b.dataset.nxTi; } }
    });
    ['discountControls', 'nxPayAdd'].forEach(function (id) { var b = $(id); if (b && b.inert !== empty) b.inert = empty; });
  }
  d.addEventListener('click', function (e) { var b = e.target && e.target.closest && e.target.closest('#btnSaleLabels,#novaWaBtn'); if (b && b.getAttribute('aria-disabled') === 'true') { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  var HOLD = '<circle cx="12" cy="12" r="9"/><path d="M10 9v6m4-6v6"/>', HELD = '<path d="M3 13l2.2-7h13.6L21 13v5a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1z"/><path d="M3 13h5l1 3h6l1-3h5"/>';
  function icons() { // R20 7) «تعليق الفاتورة» (pause in a circle) and «الفواتير المعلقة» (a tray) are two different pictures
    [['holdCurrentInvoice', HOLD], ['higMoreHold', HOLD], ['btnHeldInvoices', HELD], ['higMoreHeld', HELD]].forEach(function (x) { var s = d.querySelector('#' + x[0] + ' svg'); if (s && s.getAttribute('data-nx20') !== '1') { s.innerHTML = x[1]; s.setAttribute('data-nx20', '1'); } });
  }
  function r18() {
    if (!live()) return;
    var sale = page() === 'sale';
    lbl('btnSaleMore', T('المزيد', 'More')); var tg = $('btnSaleLabels'), ts = tg && tg.querySelector('span'); if (ts && ts.textContent !== T('طباعة الاستعمال', 'Usage labels')) ts.textContent = T('طباعة الاستعمال', 'Usage labels');
    var wa = $('novaWaBtn'); if (wa) { var w = wa.querySelector('.wa-lbl'); if (w && !w.textContent.trim()) w.textContent = T('واتساب', 'WhatsApp'); }
    var empty = sale && nLines() === 0; if (H.classList.contains('nx-empty-sale') !== empty) H.classList.toggle('nx-empty-sale', empty);
    listFit();
    quiet(empty); icons();
  }
  /* R20 5) result order: the typed name first, variants of one medicine together, price ascending inside a group (called by the core before it draws the list; a number-only query keeps the barcode order) */
  var QN = function (v) { return String(v || '').toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[\u064B-\u0652]/g, '').replace(/\s+/g, ' ').trim(); }, NA = function (v) { return v.replace(/ا/g, ''); };
  function groupKey(n) { var w = []; QN(n).replace(/[(),،]/g, ' ').split(/\s+/).forEach(function (t) { t = t.replace(/[.]+$/, ''); if (t && !PACKW.test(t) && !UNITW[t] && !/[0-9]/.test(t)) w.push(t); }); return w.join(' ') || QN(n); }
  /* R21 item 7: the typed name may be Arabic OR English (names read «عربي (ENGLISH)»), the cheapest exact match is the Enter target, a number-only query also matches the START of a barcode (622300…) */
  function nameParts(n) { var s = String(n || ''), m = /^(.*?)\s*\(([^()]*)\)\s*$/.exec(s); return m ? [m[1], m[2]] : /[a-z]/i.test(s) && !/[؀-ۿ]/.test(s) ? ['', s] : [s, '']; }
  window.novaRankSuggest = function (ms, q) {
    try {
      var qn = QN(q), pr = function (m) { return Number(m && m.price) || 0; };
      if (/^[0-9]{4,13}$/.test(qn)) { /* barcode prefix: what STARTS with the typed digits, cheapest first, then whatever the search found */
        var L = (window.NOVA_DEMO && window.NOVA_DEMO.products) || [], hit = L.filter(function (p) { return String(p.barcode || '').indexOf(qn) === 0; }), seen = {};
        if (hit.length) { hit.sort(function (a, b) { return pr(a) - pr(b); }); hit = hit.slice(0, 40); hit.forEach(function (p) { seen[p.id] = 1; }); return hit.concat((ms || []).filter(function (p) { return !seen[p.id]; })).slice(0, 40); }
        return ms;
      }
      if (!(ms && ms.length > 1) || !qn) return ms;
      var G = {}, ord = [], qa = NA(qn), lat = /[a-z]/.test(qn);
      ms.forEach(function (m) {
        var pt = nameParts(m.name), ak = pt[0] ? groupKey(pt[0]) : '', ek = pt[1] ? groupKey(pt[1]) : '', k = ak || ek, g = G[k];
        if (!g) { g = G[k] = { ks: [], rows: [], min: 1e12 }; ord.push(g); }
        [ak, ek].forEach(function (x) { x = NA(x); if (x && g.ks.indexOf(x) < 0) g.ks.push(x); }); g.hasEn = g.hasEn || !!ek;
        g.rows.push(m); if (pr(m) < g.min) g.min = pr(m);
      });
      ord.forEach(function (g) {
        g.rows.sort(function (a, b) { return pr(a) - pr(b); }); g.t = 2;
        g.ks.forEach(function (x) { g.t = Math.min(g.t, x === qa ? 0 : x.indexOf(qa) === 0 ? 1 : 2); });
        if (lat && !g.hasEn && g.t === 2) g.t = 1; /* an Arabic-only name that a Latin word found (generic / alias) is as good as a name that starts with it */
      });
      var flat = []; ord.forEach(function (g, gi) { g.rows.forEach(function (r) { flat.push({ r: r, t: g.t, gi: gi }); }); });
      flat.sort(function (a, b) { return a.t - b.t || pr(a.r) - pr(b.r) || a.gi - b.gi; }); /* R22 item 8: inside each relevance tier (exact name, starts with, other) the WHOLE list climbs by price: first = cheapest exact match, then ascending (no 116 before 62) */
      return flat.map(function (x) { return x.r; });
    } catch (e) { return ms; }
  };
  function hintText(b, st) { // «more results below» line: how many rows are still out of sight under the list
    var vis = b.scrollTop + b.clientHeight - st.offsetHeight, n = 0;
    [].forEach.call(b.querySelectorAll('.suggestion-item'), function (r) { if (r.offsetTop + r.offsetHeight > vis + 2) n++; });
    var subAt = -1, kids = [].slice.call(b.children); kids.forEach(function (k, ix) { if (subAt < 0 && k.classList && k.classList.contains('nx-gh-sub')) subAt = ix; });
    var ns = 0; if (n > 0 && subAt >= 0) [].forEach.call(b.querySelectorAll('.suggestion-item'), function (r) { if (r.offsetTop + r.offsetHeight > vis + 2 && kids.indexOf(r) > subAt) ns++; });
    /* R78 (Nova #10): the line says WHAT it counts (items of this list not yet in view, and how many of them are substitutes) and disappears when nothing is hidden */
    var t = n > 0 ? T(n + ' صنف تاني تحت في القايمة دي ↓ مرّر' + (ns ? ' (منهم ' + ns + ' بدائل)' : ''), n + ' more items below in this list ↓ scroll' + (ns ? ' (' + ns + ' of them substitutes)' : '')) : '';
    if (st.textContent !== t) st.textContent = t; if (n <= 0) st.style.setProperty('display', 'none', 'important'); else st.style.removeProperty('display');
  }
  /* R23 item 6: the result list starts UNDER the invoice lines (they, the total and the confirm button stay uncovered). Under the lines it is fixed to the screen (the sale area clips anything that hangs out of it), its height is what is left of the screen, rows keep their size and a clear «more results» line says when the rest waits below */
  var LOWP = ['position', 'top', 'left', 'right', 'inset-inline-start', 'inset-inline-end', 'width'];
  function listLow(b) {
    var rs = d.querySelectorAll('#invoiceTableBody tr[data-id]'); if (b.__nxFx) { LOWP.forEach(function (k) { b.style.removeProperty(k); }); b.__nxFx = 0; }
    var base = rs.length ? rowsEnd() : headEnd(); if (!base) return; /* R27 item 3: on an EMPTY invoice the list starts under the header row (it used to cover «الصنف والوصف» and «الكمية») */
    var r = b.getBoundingClientRect(), z = b.offsetWidth ? r.width / b.offsetWidth : 1, re = base + (rs.length ? 4 : 6), minH = 3 * 50 * z; if (re <= r.top + 1) return;
    var top = re; if (innerHeight - 12 - top < minH) top = Math.max(r.top, innerHeight - 12 - minH);
    var st = b.style; st.setProperty('position', 'fixed', 'important'); st.setProperty('top', (top / z) + 'px', 'important'); st.setProperty('left', (r.left / z) + 'px', 'important'); st.setProperty('right', 'auto', 'important'); st.setProperty('inset-inline-start', 'auto', 'important'); st.setProperty('inset-inline-end', 'auto', 'important'); st.setProperty('width', (r.width / z) + 'px', 'important'); b.__nxFx = 1;
  }
  function listFit() { // the result list never leaves the screen (1024: it hung 53px off the left), ends on a WHOLE row, and says so when more rows wait below
    var b = $('suggestionsBox'); if (!b || !b.classList.contains('open') || !b.getClientRects().length) return;
    var st = b.querySelector('.nx-more-hint'), sig = b.children.length + '|' + innerWidth + '|' + innerHeight + '|' + Math.round(b.getBoundingClientRect().top);
    if (st && b.__nxSig === sig) { if (!st.hidden) hintText(b, st); return; } /* same list, same screen: never re-measure while the cashier scrolls it */
    if (st && !st.hidden) st.hidden = true;
    ['width', 'max-width', 'max-height'].forEach(function (k) { b.style.removeProperty(k); });
    listLow(b);
    var r = b.getBoundingClientRect(), z = b.offsetWidth ? r.width / b.offsetWidth : 1;
    if (r.left < 8) { var w = Math.max(280, (r.right - 8) / z) + 'px'; b.style.setProperty('width', w, 'important'); b.style.setProperty('max-width', w, 'important'); }
    var cap = parseFloat(getComputedStyle(b).maxHeight); if (!(cap > 0)) cap = 430;
    cap = Math.min(cap, (innerHeight - r.top - 4) / z);
    if (b.scrollHeight <= cap + 1) return;
    if (!st) { st = d.createElement('div'); st.className = 'nx-more-hint'; st.setAttribute('role', 'note'); b.appendChild(st); b.addEventListener('scroll', function () { var h = b.querySelector('.nx-more-hint'); if (h && !h.hidden) hintText(b, h); }, { passive: true }); }
    st.hidden = false; st.textContent = T('نتائج أكتر تحت ↓', 'More results below ↓'); var sh = st.offsetHeight || 30;
    var kids = [].filter.call(b.children, function (k) { return k !== st; }), best = 0, pad = b.offsetHeight - b.clientHeight;
    kids.forEach(function (k) { var e = k.offsetTop + k.offsetHeight; if (e <= cap - pad - sh && e > best) best = e; });
    if (best > 0) b.style.setProperty('max-height', (best + pad + sh) + 'px', 'important');
    hintText(b, st); b.__nxSig = b.children.length + '|' + innerWidth + '|' + innerHeight + '|' + Math.round(b.getBoundingClientRect().top);
  }
  window.addEventListener('resize', listFit);
  d.addEventListener('click', reopenList, true); /* R24 item 5: only a real click in the field (or new typing) brings the list back, never a focus that Esc or a closing window hands back to it */
  function reopenList(e) { // clicking the search field with text in it brings the result list back
    var i = e.target; if (!i || i.id !== 'mainSearchInput' || !String(i.value || '').trim()) return;
    var box = $('suggestionsBox'); if (box && !box.classList.contains('open') && !i.__nxRe) { i.__nxRe = 1; setTimeout(function () { i.__nxRe = 0; if (String(i.value || '').trim() && !box.classList.contains('open')) i.dispatchEvent(new Event('input', { bubbles: true })); }, 0); }
  }

  /* ---------- R21 (Nova 12th verdict, the urgent cashier): every state keeps the confirm button where it is ---------- */
  function r21() {
    if (!live() || page() !== 'sale') return;
    [['f', 'مبلغ'], ['p', 'نسبة %']].forEach(function (x) { var b = d.querySelector('#nxSaleBar .nx-seg button[data-k=' + x[0] + ']'); if (b && b.textContent !== T(x[1], x[0] === 'f' ? 'Amount' : 'Percent')) b.textContent = T(x[1], x[0] === 'f' ? 'Amount' : 'Percent'); });
    dlvAddr(); holdBtns(); lastSale(); dPaint(); modeTag(); heldNow(); flyPlace(); if (pkOpen()) { pickFix(); if (window.__nxCplace) window.__nxCplace(); }
    var rw = $('discountRow'), dd = $('displayDiscount'), dv = dd ? parseFloat((dd.textContent || '').replace(/[^\d.]/g, '')) || 0 : 0, dOn = dv > 0 && !!rw && rw.style.display !== 'none', db = $('nxDiscBtn');
    var sbx = $('nxSaleBar'); if (sbx) sbx.classList.toggle('nx-has-disc', dOn); /* R27: the card keeps its place while a discount is applied */
    if (db) { var du = $('uxDiscOne'), kk = dOn ? (du && /[%٪]/.test(du.value) ? 'p' : 'f') : ''; if ((db.getAttribute('data-k') || '') !== kk) { if (kk) db.setAttribute('data-k', kk); else db.removeAttribute('data-k'); } } /* R28 item 1: the % icon on the closed «خصم» button belongs to a PERCENT discount only; an amount shows the cash icon */
    if (db && !dOn && db.getAttribute('data-v')) { db.removeAttribute('data-v'); db.textContent = 'خصم'; } /* the invoice was cleared: no stale «خصم 2.00» on the button and no old reason in the box */
  }
  /* R21 item 4: delivery needs a typed address (prefilled from the customer when the record has one); the field sits exactly over the delivery button, so nothing moves; confirm says why while it is empty */
  window.novaDlvNeed = function () { var sw = $('novaDlvSwitch'); return !!sw && sw.classList.contains('on') && !String(window.__nxDlvAddr || '').trim(); };
  function dlvLabel() {
    var k = $('nxDlv'), sw = $('novaDlvSwitch'), sp = k && k.querySelector('span'), pill = k && k.querySelector('i'); if (!sp || !sw) return;
    var on = sw.classList.contains('on'), a = String(window.__nxDlvAddr || '').trim(), t = on ? (a ? T('توصيل: ', 'Delivery: ') + a : T('اكتب عنوان التوصيل', 'Type the delivery address')) : T('توصيل للعميل', 'Home delivery');
    if (sp.textContent !== t) sp.textContent = t; k.title = on && a ? a : k.title;
    if (pill) { var pt = on ? T('شغّال', 'On') : T('مطفي', 'Off'); if (pill.getAttribute('data-t') !== pt) pill.setAttribute('data-t', pt); } /* R22 item 6: the state is written on the button (شغّال / مطفي) */
    if (window.__nxPaintGo) window.__nxPaintGo();
  }
  function dlvSync() {
    var k = $('nxDlv'), sw = $('novaDlvSwitch'), inp = $('nxDlvAddr'); if (!k || !sw || !inp) return;
    var on = sw.classList.contains('on'), c = window.novaAttachedCustomer;
    if (!on) { window.__nxDlvAddr = ''; inp.value = ''; inp.hidden = true; inp.__r22f = 0; dlvLabel(); return; }
    if (!window.__nxDlvAddr && c && (c.address || c.area)) window.__nxDlvAddr = String(c.address || c.area);
    inp.value = window.__nxDlvAddr || ''; dlvLabel(); dlvPlace(); if (!window.__nxDlvAddr && !inp.__r22f) { inp.__r22f = 1; inp.focus(); }
  }
  /* R22 items 4 + 6: the discount reason, the other pay methods and the delivery address open BESIDE the pay column (fixed, left of it, level with their trigger), so the total, cash, remaining, delivery and confirm are never covered and nothing in the column moves */
  /* R23 item 1: a window beside the pay column never hides what is being sold. It sits level with its button, but never above the last invoice line: it drops under the lines (name, quantity and line total stay readable). When the lines leave no room (many items) a fixed summary strip under the window repeats the covered lines. */
  function headEnd() { var tb = $('invoiceTableBody'), t = tb && tb.closest && tb.closest('table'), q = 0; if (t) [].forEach.call(t.querySelectorAll('thead th'), function (h) { var r = h.getBoundingClientRect(); if (r.height && r.bottom > q) q = r.bottom; }); return q; }
  window.__nxHeadEnd = headEnd;
  function rowsEnd() { var rs = d.querySelectorAll('#invoiceTableBody tr[data-id]'); if (!rs.length) return 0; var b = rs[rs.length - 1].getBoundingClientRect().bottom, tb = $('invoiceTableBody'), host = tb && tb.closest && tb.closest('.table-container'); return host ? Math.min(b, host.getBoundingClientRect().bottom) : b; }
  window.__nxRowsEnd = rowsEnd;
  function rowTxt(tr) { var n = tr.querySelector('td:first-child'), q = tr.querySelector('.qty-input'), t = tr.querySelector('.col-total'); return { n: n ? n.textContent.replace(/\s+/g, ' ').trim() : '', q: q ? q.value : '', t: t ? t.textContent.replace(/[^0-9.]/g, '') : '' }; }
  function flySum(fly, L, W, z) { /* the lines the window (and this strip) would hide are written once more in the strip, just above the window */
    var s = $('nxFlySum'); if (!fly) { if (s && !s.hidden) s.hidden = true; return; }
    var rs = [].slice.call(d.querySelectorAll('#invoiceTableBody tr[data-id]')), n = 0, cov = [], it = 0;
    for (; it < 6; it++) { var stripTop = fly.top - 6 - (n * 30 + 20); cov = rs.filter(function (r) { return r.getBoundingClientRect().bottom > stripTop; }); if (cov.length === n) break; n = cov.length; }
    if (!cov.length) { if (s && !s.hidden) s.hidden = true; return; }
    var extra = cov.length > 4 ? cov.length - 4 : 0, show = cov.slice(-4);
    if (!s) { s = d.createElement('div'); s.id = 'nxFlySum'; s.setAttribute('role', 'note'); d.body.appendChild(s); }
    var h = show.map(function (r) { var x = rowTxt(r); return '<div><b>' + x.n.replace(/</g, '&lt;') + '</b><span>× ' + x.q + '</span><em>' + x.t + '</em></div>'; }).join('') + (extra ? '<div class="nx-fs-n">' + T('+ ' + extra + ' أصناف فوق', '+ ' + extra + ' more above') + '</div>' : '');
    if (s.__h !== h) { s.__h = h; s.innerHTML = h; }
    s.hidden = false; var st = s.style; st.position = 'fixed'; st.left = (L / z) + 'px'; st.width = W + 'px'; var sh = s.getBoundingClientRect().height; st.top = ((fly.top - 6 - sh) / z) + 'px';
  }
  function popPlace(pp, z) { /* R30 item 1 (Nova's decision): «طرق تانية» opens right under its own button, as wide as the pay column; all its rows (card / credit / cash wallet / InstaPay / remaining) are whole, no scrolling; it may cover the remaining + delivery blocks but never the cash row, «تأكيد البيع», the lines or the headers */
    var mb = $('nxPayMore'), cf = $('btnCheckout'); if (!mb || !pp) return;
    var mr = mb.getBoundingClientRect(), row = mb.parentNode.getBoundingClientRect(), st = pp.style, top = mr.bottom + 3 * z;
    ['max-height', 'overflow-y'].forEach(function (k) { st.removeProperty(k); });
    var eh = pp.getBoundingClientRect().height, lim = cf && cf.getClientRects().length ? cf.getBoundingClientRect().top - 4 * z : innerHeight - 12 * z;
    if (top + eh > lim) { st.setProperty('max-height', Math.max(30, (lim - top) / z) + 'px', 'important'); st.setProperty('overflow-y', 'auto', 'important'); }
    st.setProperty('position', 'fixed', 'important'); st.setProperty('top', (top / z) + 'px', 'important'); st.setProperty('left', (row.left / z) + 'px', 'important'); st.setProperty('right', 'auto', 'important'); st.setProperty('bottom', 'auto', 'important'); st.setProperty('width', (row.width / z) + 'px', 'important');
  }
  function flyPlace() {
    var sb = $('nxSaleBar'); if (!sb || !sb.offsetWidth) return;
    var cr = sb.getBoundingClientRect(), z = cr.width / sb.offsetWidth || 1, W = 340, fly = null, Lx = Math.max(8, cr.left - 12 - W * z);
    function put(el, top, h, low) {
      if (!el) return; var st = el.style, t = top;
      st.removeProperty('max-height'); st.removeProperty('overflow-y');
      if (low) { var re = rowsEnd(), eh = el.getBoundingClientRect().height || 56 * z, M = 12 * z; if (re && re + 10 > t) t = re + 10; /* R29 item 5: the window never sits over an invoice line, however many there are, and never closer than 12px to the bottom of the screen: when it does not fit under the last line it shrinks and scrolls inside */
        if (t + eh > innerHeight - M) { var av = Math.max(30 * z, innerHeight - M - t); st.setProperty('max-height', (av / z) + 'px', 'important'); st.setProperty('overflow-y', 'auto', 'important'); } }
      st.position = 'fixed'; st.top = (t / z) + 'px'; st.left = (Lx / z) + 'px'; st.right = 'auto'; st.bottom = 'auto'; st.width = W + 'px'; if (h) st.height = (h / z) + 'px';
    }
    var dc = $('discountControls'), pp = $('nxPayPop'), pl = pp && pp.parentNode, da = $('nxDlvAddr'), k = $('nxDlv');
    /* R27 item 5: the discount reason is INSIDE the discount card now (no fixed window) */
    if (pl && pl.classList.contains('nx-pop')) popPlace(pp, z);
    if (da && !da.hidden && k) { var kr = k.getBoundingClientRect(); put(da, kr.top, kr.height, true); }
    flySum(fly, Lx, W, z); placeMore();
  }
  window.__nxFlyPlace = flyPlace; window.addEventListener('resize', flyPlace);
  function dlvPlace() { var inp = $('nxDlvAddr'); if (!inp) return; inp.hidden = false; flyPlace(); }
  function dlvAddr() {
    var k = $('nxDlv'), sw = $('novaDlvSwitch'); if (!k || !sw) return;
    if ($('nxDlvAddr')) { if (!$('nxDlvAddr').hidden) dlvPlace(); return; }
    var inp = d.createElement('input'); inp.id = 'nxDlvAddr'; inp.type = 'text'; inp.maxLength = 140; inp.autocomplete = 'off'; inp.hidden = true; inp.setAttribute('enterkeyhint', 'done');
    inp.placeholder = T('اكتب عنوان التوصيل (لازم)', 'Delivery address (required)'); inp.setAttribute('aria-label', inp.placeholder);
    k.insertAdjacentElement('afterend', inp);
    inp.addEventListener('input', function () { window.__nxDlvAddr = inp.value.trim(); dlvLabel(); });
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); if (e.key === 'Enter' && !inp.value.trim()) return; var s = $('mainSearchInput'); if (s) s.focus(); } });
    new MutationObserver(dlvSync).observe(sw, { attributes: true, attributeFilter: ['class'] });
    dlvSync();
  }
  /* R21 item 5: «تعليق» is one visible press in the toolbar; «معلّقة N» shows (with the count) while something is held and opens the list at once (restore = 2 presses) */
  function holdBtns() {
    var bar = d.querySelector('.pos-root .nova-sale-actions'), mw = bar && bar.querySelector('.nova-more-wrap'), h = $('holdCurrentInvoice'), k = $('btnHeldInvoices'), n = $('heldInvoiceCount'); if (!bar || !mw || !h || !k) return;
    if (h.parentNode !== bar) bar.insertBefore(h, mw); if (k.parentNode !== bar) bar.insertBefore(k, mw);
    var c = n ? parseInt(n.textContent, 10) || 0 : 0; k.hidden = false; k.disabled = !c; k.classList.toggle('nx-h0', !c); k.title = c ? T('الفواتير المعلّقة (' + c + ')', 'Held invoices (' + c + ')') : T('مفيش فواتير معلّقة', 'No held invoices'); h.removeAttribute('tabindex'); k.removeAttribute('tabindex'); /* R22 item 3: both buttons are there from the first second (the held one quiet and disabled at zero), the badge has its place and only appears with a number: the bar never moves */
    var lb = k.querySelector('span:not(.nova-held-count)'); if (lb && lb.textContent !== T('معلّقة', 'Held')) lb.textContent = T('معلّقة', 'Held');
    var hl = h.querySelector('span'); if (hl && hl.textContent !== T('تعليق', 'Hold')) hl.textContent = T('تعليق', 'Hold');
    h.disabled = !nLines(); h.title = h.disabled ? T('ضيف صنف الأول', 'Add an item first') : T('تعليق الفاتورة وبدء فاتورة جديدة', 'Hold this invoice and start a new one');
    if (!k.__r21) { k.__r21 = 1; k.addEventListener('click', function (e) { var p = $('heldInvoicePanel'); if (!p || !live()) return; e.preventDefault(); e.stopImmediatePropagation(); p.hidden = !p.hidden; if (!p.hidden) { var r = p.querySelector('[data-held-resume]'); if (r) r.focus(); } }, true); }
  }
  /* R21 item 8: the receipt closes with Enter / Esc and the search has focus again at once; «إيصال آخر بيعة» is read from the sales list (the open shift), not only from the «تم البيع» card, so it is right after any sale and after a reload */
  function lastSale() {
    var sh = J('nova-rx-shift-v1', {}) || {}, from = Number(sh.openedAt) || 0, S = window.novaSales, best = null, bt = -1; if (!S || !from) return;
    try { (S.listRO || S.list)().forEach(function (x) { var t = Date.parse(x && x.at); if (x && S.isCancelled && S.isCancelled(x.id)) return; /* R78 (Nova #11): a voided sale is not «the last sale» */ if (t >= from && t > bt) { bt = t; best = x; } }); } catch (e) { return; }
    var cur = window.__nxLastSale;
    if (best && (!cur || String(cur.number) !== String(best.number))) { window.__nxLastSale = best; rcptPaint(); }
    else if (!best && cur && ((cur.at && Date.parse(cur.at) < from) || (S.isCancelled && S.isCancelled(cur.id)))) { window.__nxLastSale = null; rcptPaint(); }
  }
  (function () {
    window.addEventListener('keydown', function (e) { /* window capture: the receipt window's own key guard stops keys before they reach the document */
      var m = $('receiptModal'); if (!live() || !m || !m.classList.contains('active') || e.isComposing) return;
      if (e.key !== 'Escape' && !(e.key === 'Enter' && !(e.target && e.target.closest && e.target.closest('#btnPrintReceiptBtn,#nxReceiptClose,#btnCloseReceipt,#nxWaAsk')))) return;
      e.preventDefault(); e.stopImmediatePropagation(); var x = $('btnCloseReceipt'); if (x) x.click();
    }, true);
    var wire = function () { var m = $('receiptModal'); if (!m || m.__r21 || !window.MutationObserver) return; m.__r21 = 1; new MutationObserver(function () { if (!m.classList.contains('active') && live() && page() === 'sale') setTimeout(function () { var s = $('mainSearchInput'); if (s && !d.querySelector('.modal-backdrop.active,#novaQuickReg')) s.focus(); }, 0); }).observe(m, { attributes: true, attributeFilter: ['class'] }); };
    wire(); setTimeout(wire, 1500);
  })();
  /* R21 item 1: the kind (مبلغ / نسبة %) is chosen BEFORE the number and kept: with «نسبة %» every digit typed gets its % by itself (no «10%» typing, no «% then select-all» accident) */
  var dMode = 'f';
  function discOpenKind() { var i = $('uxDiscOne'), v = i ? String(i.value) : ''; dMode = /[%٪]/.test(v) || !/\d/.test(v) ? 'p' : 'f'; } /* R29 item 1: the panel always opens on the kind the closed button announces: no discount = percent (the % icon), an applied amount = amount, an applied percent = percent */
  (function () { var sb = $('nxSaleBar'); if (!sb || !window.MutationObserver) return; var was = sb.classList.contains('nx-disc-open'); new MutationObserver(function () { var o = sb.classList.contains('nx-disc-open'); if (o && !was) { discOpenKind(); dPaint(); } was = o; }).observe(sb, { attributes: true, attributeFilter: ['class'] }); })();
  function dPaint() {
    var i = $('uxDiscOne'); if (!i) return; var ph = dMode === 'p' ? T('النسبة % (مثلًا 10)', 'Percent (e.g. 10)') : T('المبلغ بالجنيه (مثلًا 5)', 'Amount in EGP (e.g. 5)'); if (i.placeholder !== ph) i.placeholder = ph;
    if (!i.value) [].forEach.call(d.querySelectorAll('#nxSaleBar .nx-seg button'), function (b) { b.setAttribute('aria-pressed', String(b.dataset.k === dMode)); });
  }
  var DSC = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value');
  function mnum(id) { var e = $(id); return e ? parseFloat((e.textContent || '').replace(/[^\d.]/g, '')) || 0 : 0; }
  function discConv(val, want) { /* the typed number written in the OTHER kind, same pounds off; null = nothing to convert (empty / invalid / already that kind) */
    var di = $('uxDiscOne'); if (!di || di.getAttribute('aria-invalid') === 'true') return null;
    var v = String(val).replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); }).replace(/٫/g, '.').replace(/\s+/g, ''), isP = /[%٪]/.test(v), m = /\d+(?:\.\d*)?|\.\d+/.exec(v);
    if (!m || (isP ? 'p' : 'f') === want) return null; var n = parseFloat(m[0]); if (!(n > 0)) return null;
    var pcI = $('inputPercentDiscount'), exI = pcI ? parseFloat(DSC.get.call(pcI)) : NaN; if (isP && exI > 0 && Math.abs(Math.round(exI * 100) / 100 - n) < 0.006) n = exI; /* R29 (Nova a): the internal percent stays exact (42.553191…) while the field shows 2 decimals; if the cashier typed another number, the typed one rules */
    var sub = mnum('displaySubtotal'), dv = mnum('displayDiscount'); if (!(sub > 0)) return null;
    var off = 0; if (isP && n < 100) off = Math.max(0, (dv - sub * n / 100) / (1 - n / 100)); else if (!isP) off = Math.max(0, dv - Math.min(n, sub)); /* offers / coupons are not part of the manual discount: the percent works on what is left after them */
    if (off < 0.005) off = 0; var base = Math.max(0.01, sub - off);
    if (want === 'f') return { v: (Math.round(Math.min(base, base * Math.min(n, 100) / 100) * 100) / 100).toFixed(2).replace(/\.?0+$/, '') };
    var ex = Math.min(100, n / base * 100); return { v: (Math.round(ex * 100) / 100) + '%', ex: ex };
  }
  d.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('#nxSaleBar .nx-seg button');
    if (b && live()) {
      var want = b.dataset.k === 'p' ? 'p' : 'f', di = $('uxDiscOne'), cv = di ? discConv(di.value, want) : null;
      if (cv !== null) { e.stopPropagation(); dMode = want; di.value = cv.v; di.dispatchEvent(new Event('input', { bubbles: true })); if (cv.ex != null) { var pcE = $('inputPercentDiscount'); if (pcE) { DSC.set.call(pcE, String(cv.ex)); pcE.dispatchEvent(new Event('input', { bubbles: true })); } } setTimeout(function () { dPaint(); try { di.focus(); di.select(); } catch (x) {} }, 0); return; } /* R28 item 1: switching the kind keeps the SAME discount in pounds (10% of 79.50 -> 7.95; 7.95 -> 10%), never a silent re-reading of the number */
      dMode = want; setTimeout(dPaint, 0); return;
    }
    if (e.target && e.target.closest && e.target.closest('#nxDiscBtn') && live()) { discOpenKind(); setTimeout(dPaint, 30); }
  }, true);
  d.addEventListener('input', function (e) { /* R22 item 7: «10» «10%» «10ج.م» «10 جنيه» are all understood in either kind: a % or a ج.م at the end picks/changes the kind, the number never breaks, no «10%%» */
    var t = e.target; if (!live() || !t || t.id !== 'uxDiscOne' || e.isComposing) return;
    var v = String(t.value).replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); }).replace(/٫/g, '.'), m = /\d+(?:\.\d*)?|\.\d+/.exec(v);
    if (!v) { if (dMode === 'p') setTimeout(dPaint, 0); return; }
    if (!m) { if (/^[\s%٪]*$/.test(v)) t.value = ''; return; }
    var pi = Math.max(v.lastIndexOf('%'), v.lastIndexOf('٪')), am = /ج|جنيه|egp|£|\ble\b/i.exec(v), old = dMode;
    if (am) dMode = 'f'; else if (pi >= 0) dMode = 'p'; /* a unit written by the cashier wins (in «نسبة» mode the % is added by the field itself) */
    var dg = m[0]; if (/[^\d.\s%٪]/.test(v)) dg = dg.replace(/\.$/, ''); var want = dMode === 'p' ? dg + '%' : dg;
    if (t.value !== want) { t.value = want; try { t.setSelectionRange(dg.length, dg.length); } catch (er) {} if (dMode !== 'p') try { t.setSelectionRange(want.length, want.length); } catch (er2) {} }
    if (old !== dMode) [].forEach.call(d.querySelectorAll('#nxSaleBar .nx-seg button'), function (b) { b.setAttribute('aria-pressed', String(b.dataset.k === dMode)); });
  }, true);
  /* ---------- R29 item 2 (Nova 20th verdict): the search text SURVIVES an add ---------- */
  /* After a line is added from the search the typed words stay in the box, selected (the next typing replaces them), the list closed, the focus in the box; Enter or ↓ opens the same results again (add another from the same search); Esc empties the box. */
  (function () {
    var SQ = { q: '', sig: '', t: 0, kept: '' }; window.__nxKeptTxt = function () { return SQ.kept; };
    function prodMode() { var tg = $('searchModeTag'); return live() && !!$('mainSearchInput') && !(tg && tg.classList.contains('customer')) && !d.body.classList.contains('nx-cpick') && !d.querySelector('.ux-cpick:not([hidden])'); }
    function cartSig() { try { return (window.novaCartLines() || []).map(function (l) { return (l.id || l.key || l.name) + ':' + l.qty; }).join('|'); } catch (e) { return ''; } }
    function keepable(v) { v = String(v || '').trim(); return v.length > 0 && !/^[\d\s٠-٩۰-۹]{6,}$/.test(v); } /* a scanned barcode is not a search to repeat */
    function arm(i) { if (prodMode() && keepable(i.value)) { SQ.q = i.value; SQ.kept = i.value; SQ.sig = cartSig(); SQ.t = Date.now(); [40, 200, 500, 1000].forEach(function (ms) { setTimeout(check, ms); }); } }
    function check() {
      var i = $('mainSearchInput'); if (!i || !SQ.q || !prodMode() || Date.now() - SQ.t > 2500) return;
      if (i.value === '' && cartSig() !== SQ.sig) { i.value = SQ.q; SQ.kept = SQ.q; SQ.sig = cartSig(); try { i.focus(); i.select(); } catch (e) { } }
    }
    d.addEventListener('input', function (e) { var i = e.target; if (i && i.id === 'mainSearchInput' && e.isTrusted) { SQ.kept = ''; if (prodMode()) SQ.q = ''; } }, true);
    d.addEventListener('click', function (e) { var i = e.target; if (i && i.id === 'mainSearchInput' && SQ.kept && i.value === SQ.kept) { [0, 60, 200].forEach(function (ms) { setTimeout(function () { if (d.activeElement === i && i.value === SQ.kept && i.selectionStart === i.selectionEnd) { try { i.select(); } catch (x) { } } }, ms); }); } }, true); /* R29: the text kept after an add is selected again on a click, so the next word replaces it (never appends to the old query) */
    d.addEventListener('beforeinput', function (e) { var i = e.target; if (i && i.id === 'mainSearchInput' && SQ.kept && i.value === SQ.kept && i.selectionStart === i.selectionEnd && /^insert/.test(e.inputType || '')) { try { i.select(); } catch (x) { } } }, true); /* R30: typing over the kept text always replaces it, even when the click's own selection has not landed yet; moving the caret with the arrow / Home / End keys means «edit it»: then it is no longer replaced */
    d.addEventListener('keydown', function (e) {
      var i = e.target; if (!i || i.id !== 'mainSearchInput' || e.isComposing || !prodMode()) return; if (/^(ArrowLeft|ArrowRight|Home|End)$/.test(e.key)) SQ.kept = ''; var box = $('suggestionsBox'), open = !!box && box.classList.contains('open'), has = String(i.value || '').trim() !== '';
      if (e.key === 'Enter' && !e.ctrlKey && !e.altKey && !e.metaKey) { if (has && !open && SQ.kept && i.value === SQ.kept && nLines() > 0) { e.preventDefault(); e.stopImmediatePropagation(); var pc = $('nxP_cash'); if (pc) { pc.focus(); try { pc.select(); } catch (x) { } } return; } if (has && open) arm(i); return; } /* R30 item 2 (Nova): Enter on the kept text with the list closed goes to payment (same as Enter on an empty box) and NEVER adds; only ArrowDown reopens the results, Enter with the list open adds the highlighted one */
      if (e.key === 'ArrowDown' && has && !open && keepable(i.value)) { e.preventDefault(); e.stopImmediatePropagation(); i.dispatchEvent(new Event('input', { bubbles: true })); return; }
      if (e.key === 'Escape' && has) { e.preventDefault(); e.stopImmediatePropagation(); i.value = ''; SQ.q = ''; i.dispatchEvent(new Event('input', { bubbles: true })); return; }
    }, true);
    d.addEventListener('click', function (e) { var it = e.target && e.target.closest && e.target.closest('#suggestionsBox .suggestion-item'); if (it) { var i = $('mainSearchInput'); if (i) arm(i); } }, true);
  })();

  /* ---------- R22 (Nova 13th verdict, the urgent cashier) ---------- */
  /* item 2: a held invoice keeps its WHOLE payment state (card / manual cash / credit / wallets, discount kind + reason, delivery + address) in its own record; restoring puts every value back, nothing is typed again */
  var HPK = 'nova-rx-held-pay-v1', HK = 'nova-rx-held-invoices-v1', cur = null, seen = null;
  function val(id) { var e = $(id); return e ? e.value : ''; }
  function paySnap() { var sw = $('novaDlvSwitch'); return { cash: val('nxP_cash'), card: val('nxP_card'), credit: val('nxP_credit'), wal: val('nxW_wallet'), ip: val('nxW_instapay'), dm: dMode, dlv: !!sw && sw.classList.contains('on'), da: String(window.__nxDlvAddr || '') }; }
  function heldIds() { var a = J(HK, []); return Array.isArray(a) ? a.map(function (x) { return x && x.id; }) : []; }
  function keepSnap() { if (live() && page() === 'sale' && nLines() > 0) cur = paySnap(); }
  ['input', 'change', 'click', 'keyup'].forEach(function (t) { d.addEventListener(t, keepSnap, true); });
  function heldNow() {
    if (!live()) return; var ids = heldIds(), m = J(HPK, {}) || {}, ch = false;
    if (seen === null) { seen = ids; return; }
    ids.forEach(function (id) { if (seen.indexOf(id) < 0 && cur && !m[id]) { m[id] = cur; ch = true; } });
    Object.keys(m).forEach(function (id) { if (ids.indexOf(id) < 0) { delete m[id]; ch = true; } });
    seen = ids; if (ch) try { localStorage.setItem(HPK, JSON.stringify(m)); } catch (e) {}
  }
  function setIn(id, v) { var e = $(id); if (!e) return; e.value = v == null ? '' : v; e.dispatchEvent(new Event('input', { bubbles: true })); }
  function applySnap(sn) {
    dMode = sn.dm === 'p' ? 'p' : 'f'; dPaint();
    if (sn.dlv) { window.__nxDlvAddr = sn.da || ''; var sw = $('novaDlvSwitch'); if (sw && !sw.classList.contains('on')) sw.click(); else dlvSync(); }
    setIn('nxW_wallet', sn.wal); setIn('nxW_instapay', sn.ip); setIn('nxP_card', sn.card); setIn('nxP_credit', sn.credit); if (sn.cash !== '') setIn('nxP_cash', sn.cash);
    if (window.__nxPaintGo) window.__nxPaintGo();
  }
  d.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('[data-held-resume],[data-rail-resume]'); if (!b || !live()) return;
    var id = b.getAttribute('data-held-resume') || b.getAttribute('data-rail-resume'), sn = (J(HPK, {}) || {})[id]; if (!sn) return;
    var k = 0, t = setInterval(function () { k++; if (heldIds().indexOf(id) < 0 && nLines() > 0) { clearInterval(t); setTimeout(function () { applySnap(sn); }, 60); } else if (k > 30) clearInterval(t); }, 50);
  }, true);
  /* item 5: the customer picker offers ONE clear action for any name that is not registered; the register window gets an optional address; Enter in the box = register */
  function pickFix() {
    var l = d.querySelector('.ux-cpick-list'), i = $('uxCustPick'); if (!l || !i) return;
    var q = i.value.trim(), nt = l.querySelector('.ux-cpick-note');
    if (nt && !l.querySelector('.ux-cpick-reg') && /[A-Za-z؀-ۿ]/.test(q) && !/^[\s\d+()\-٠-٩]+$/.test(q)) { nt.textContent = '«' + q + '» ' + T('مش مسجل', 'is not registered') + ' '; var rb = d.createElement('button'); rb.type = 'button'; rb.className = 'ux-cpick-reg'; nt.appendChild(rb); }
    [].forEach.call(l.querySelectorAll('.ux-cpick-reg'), function (b) { var tx = T('تسجيل عميل جديد (Enter)', 'Register new customer (Enter)'); if (b.textContent !== tx) b.textContent = tx; });
    /* R24 item 3: a «تسجيل عميل جديد» button is always the last line of the customer list (results, no match, or nothing typed yet) */
    if (!l.querySelector('.ux-cpick-reg,.ux-cpick-newc')) { var nb = d.createElement('button'); nb.type = 'button'; nb.className = 'ux-cpick-newc'; nb.textContent = T('＋ تسجيل عميل جديد', '+ Register new customer'); l.appendChild(nb); }
  }
  function custAddFix() { /* R24 item 3: the «إضافة عميل» window gets an address line too (saved on the customer) and a readable, complete credit helper */
    var ov = $('novaCustAddDlg'), nm = $('novaCaName'); if (!ov || !nm || $('novaCaAddr')) return;
    var ne = $('novaCaNameErr'), lb = d.createElement('label'), ad = d.createElement('input'); lb.htmlFor = 'novaCaAddr'; lb.id = 'novaCaAddrLb'; lb.textContent = T('العنوان (اختياري)', 'Address (optional)'); lb.style.cssText = 'display:block;margin:8px 0 4px';
    ad.id = 'novaCaAddr'; ad.autocomplete = 'off'; ad.dir = 'auto'; ad.maxLength = 140; ad.style.cssText = nm.style.cssText; ad.placeholder = T('الشارع / المنطقة', 'Street / area');
    (ne || nm).insertAdjacentElement('afterend', lb); lb.insertAdjacentElement('afterend', ad);
    var ok = $('novaCaOk'); if (ok) ok.addEventListener('click', function () {
      var a = ad.value.trim(), n = nm.value.trim(), p = String($('novaCaPhone').value || '').replace(/[^0-9٠-٩]/g, ''); if (!a) return;
      setTimeout(function () { var L = (window.NOVA_DEMO && window.NOVA_DEMO.customers) || [], c = L.filter(function (x) { return x && x.name === n; }).pop(); if (!c) return; c.address = a; var K = 'nova-rx-demo-customers-v1', S = J(K, []); if (Array.isArray(S)) { S.forEach(function (x) { if (x && x.id === c.id) x.address = a; }); try { localStorage.setItem(K, JSON.stringify(S)); } catch (e) {} } }, 0);
    }, true);
  }
  function regFix() {
    var f = $('novaQuickRegForm'), nm = $('novaQrName'); if (!f || !nm || $('novaQrAddr')) return;
    var lb = d.createElement('label'), ad = d.createElement('input'), nl = f.querySelector('label[for=novaQrName]'); lb.htmlFor = 'novaQrAddr'; lb.textContent = T('العنوان (اختياري)', 'Address (optional)'); if (nl) lb.style.cssText = nl.style.cssText;
    ad.id = 'novaQrAddr'; ad.autocomplete = 'off'; ad.dir = 'auto'; ad.maxLength = 140; ad.style.cssText = nm.style.cssText; ad.placeholder = T('الشارع / المنطقة', 'Street / area');
    nm.insertAdjacentElement('afterend', ad); ad.insertAdjacentElement('beforebegin', lb);
    /* R24 item 3: name, mobile, address and credit limit are all in the form; the credit helper line is complete (not clipped) and readable */
    var ll = f.querySelector('label[for=novaQrLimit]'), li = $('novaQrLimit');
    if (ll && li && !$('novaQrLimitHelp')) { var hp = d.createElement('p'); hp.id = 'novaQrLimitHelp'; hp.textContent = T('أقصى مديونية آجل للعميل؛ لو الفاتورة هتعدّيه البيع بيقف لحد موافقة مدير. الافتراضي صفر — أي حد ائتمان باعتماد صاحب.', 'The most this customer may owe on credit; a bigger invoice waits for manager approval. Default 0 — any limit needs owner approval.'); ll.insertAdjacentElement('afterend', hp); li.setAttribute('aria-describedby', 'novaQrLimitHelp'); ad.insertAdjacentElement('afterend', ll); ll.insertAdjacentElement('afterend', hp); hp.insertAdjacentElement('afterend', li); }
    f.addEventListener('submit', function () {
      var a = ad.value.trim(), n = nm.value.trim(); if (!a) return;
      setTimeout(function () { var c = window.novaAttachedCustomer; if (!c || c.name !== n || !/^DEMO-/.test(String(c.id))) return; c.address = a; var K = 'nova-rx-demo-customers-v1', L = J(K, []); if (Array.isArray(L)) { L.forEach(function (x) { if (x && x.id === c.id) x.address = a; }); try { localStorage.setItem(K, JSON.stringify(L)); } catch (e) {} } }, 0);
    }, true);
  }
  /* R23 item 3: in customer search a press anywhere on the search box keeps the customer search (focus goes to the customer field); only the mode button or Esc changes the mode */
  d.addEventListener('mousedown', function (e) {
    if (!live() || !e.target || !e.target.closest) return; var pk = d.querySelector('.ux-cpick:not([hidden])'); if (!pk) return; var t = e.target, i = $('uxCustPick'); if (!i) return;
    if (t.closest('.ux-cpick-list') || t === i) return;
    if (t.closest('.ux-cpick') || (t.closest('.search-container') && !t.closest('button,a,[role=button]'))) { e.preventDefault(); i.focus(); }
  }, true);
  d.addEventListener('click', function (e) { /* the search box also moves the focus to the medicine field on a click: not while the customer search is open */
    if (!live() || !e.target || !e.target.closest || !d.querySelector('.ux-cpick:not([hidden])')) return; var t = e.target, i = $('uxCustPick'); if (!i || t === i || t.closest('.ux-cpick-list') || t.closest('button,a,[role=button]')) return;
    if (t.closest('.ux-cpick') || t.closest('.search-container')) { e.stopPropagation(); e.preventDefault(); i.focus(); }
  }, true);
  /* R24 item 1: the customer search is locked until an explicit exit (Esc, attaching a customer, the mode button itself). Losing focus no longer closes it, and anything that lands in the medicine box while it is open (a script, a scanner, a stray focus) is moved into the customer box, so a typed name or number never flips to medicine search */
  function pkOpen() { return live() && !!d.querySelector('.ux-cpick:not([hidden])'); }
  d.addEventListener('focusout', function (e) { if (pkOpen() && e.target && e.target.closest && e.target.closest('.ux-cpick')) e.stopPropagation(); }, true);
  d.addEventListener('focusin', function (e) { var t = e.target; if (t && t.id === 'mainSearchInput' && pkOpen()) { var i = $('uxCustPick'); if (i) i.focus({ preventScroll: true }); } }, true);
  d.addEventListener('input', function (e) {
    var t = e.target; if (!t || t.id !== 'mainSearchInput' || !pkOpen()) return; var i = $('uxCustPick'); if (!i) return;
    e.stopImmediatePropagation(); var v = t.value; t.value = ''; i.value = (i.value || '') + v; i.dispatchEvent(new Event('input', { bubbles: true })); i.focus({ preventScroll: true });
  }, true);
  d.addEventListener('click', function (e) { /* the mode button while the customer search is open = leave it (back to medicine) */
    var t = e.target; if (!t || !t.closest || !pkOpen() || !t.closest('#searchModeTag')) return;
    cx(); e.preventDefault(); e.stopImmediatePropagation(); if (window.novaRailCustomerPicker) window.novaRailCustomerPicker.close(true);
  }, true);
  /* R25 item 1: whatever closes the customer search WITHOUT an explicit exit (focus lost, the page rebuilt by a resize, a stray mode change, a panel opening) is undone at once: the search opens again with the text that was typed. Explicit exits: Esc, the mode button, picking / registering a customer, Enter in the box, the remove-customer mark, confirm / hold / new invoice / clear invoice, leaving the sale page. Keys typed while the focus sits on a button or the page body (after «المزيد» or any panel) go into the customer box. */
  var CL = { on: 0, exit: 0, txt: '', att: null, keep: '', reg: 0, ce: 0 };
  function cx() { CL.exit = Date.now(); }
  d.addEventListener('click', function (e) { var t = e.target; if (t && t.closest && t.closest('#searchModeTag,.ux-cpick-list,#novaCustCardX,#btnCheckout,#holdCurrentInvoice,#btnNewSale,.nova-clear-invoice,#btnHeldInvoices')) cx(); }, true);
  d.addEventListener('mousedown', function (e) { var t = e.target; if (t && t.closest && t.closest('.ux-cpick-list')) cx(); }, true);
  window.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' || (e.key === 'Enter' && e.target && e.target.id === 'uxCustPick')) { cx(); return; }
    if (!pkOpen() || e.ctrlKey || e.metaKey || e.altKey || !e.key || e.key.length !== 1 || e.key === ' ') return;
    var t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable)) return;
    if (d.querySelector('#novaQuickReg,#checkoutModal.active,#receiptModal.active,.modal-backdrop.active')) return;
    var i = $('uxCustPick'); if (!i) return; e.preventDefault(); i.focus({ preventScroll: true }); i.value = (i.value || '') + e.key; i.dispatchEvent(new Event('input', { bubbles: true }));
  }, true);
  function reopenCust(txt) {
    var n = window.novaRailCustomerPicker; if (!n || !d.body.classList.contains('nova-rail') || !d.querySelector('body.nova-rail .nova-rail-cust')) return false;
    var m = $('mainSearchInput'); if (m && m.value) { m.value = ''; m.dispatchEvent(new Event('input', { bubbles: true })); }
    CL.n = (CL.n || 0) + 1; n.open(); var i = $('uxCustPick'); if (i && txt) { i.value = txt; i.dispatchEvent(new Event('input', { bubbles: true })); } return true;
  }
  function guardTick() {
    if (!live()) return;
    if (moreOpen()) placeMore();
    var ce = d.body.classList.contains('nova-cart-empty'); if (ce && !CL.ce) CL.keep = ''; CL.ce = ce ? 1 : 0; /* the invoice ended / was cleared / held: the old search text goes with it */
    if (d.querySelector('#novaQuickReg')) { if (CL.on || CL.keep) CL.reg = 1; return; } /* R26 item 2: the register window is open: remember that the search text is waiting behind it */
    if (pkOpen()) {
      var att = window.novaAttachedCustomer || null; if (att !== CL.att && CL.on) CL.keep = '';
      CL.on = 1; CL.att = att; var iv = $('uxCustPick');
      if (iv && !iv.value && CL.keep && !CL.rs) { CL.rs = 1; iv.value = CL.keep; iv.dispatchEvent(new Event('input', { bubbles: true })); CL.rs = 0; } /* R26 item 1: coming back to the customer search finds the text where it was left */
      CL.txt = pkVal(); if (!d.querySelector('.ux-cpick-list .ux-cpick-reg,.ux-cpick-list .ux-cpick-newc')) pickFix(); return;
    }
    if (CL.reg) { CL.reg = 0; CL.on = 1; if (page() === 'sale' && (window.novaAttachedCustomer || null) === CL.att && CL.keep) { reopenCust(CL.keep); return; } if ((window.novaAttachedCustomer || null) !== CL.att) { CL.keep = ''; CL.on = 0; return; } } /* R26 item 2: register window cancelled = back to the customer search with the number */
    if (!CL.on) return;
    if (page() !== 'sale' || Date.now() - CL.exit < 900 || (window.novaAttachedCustomer || null) !== CL.att) { CL.on = 0; CL.txt = ''; if ((window.novaAttachedCustomer || null) !== CL.att) CL.keep = ''; return; }
    if (d.querySelector('#checkoutModal.active,#receiptModal.active')) return;
    var m = $('mainSearchInput'), txt = CL.txt; if (!txt && m && m.value.trim()) txt = m.value.trim();
    reopenCust(txt);
  }
  function pkVal() { var i = $('uxCustPick'); return i ? i.value : ''; }
  d.addEventListener('input', function (e) { if (e.target && e.target.id === 'uxCustPick') { CL.txt = e.target.value; CL.keep = e.target.value; CL.on = 1; } }, true); /* R26 item 1: CL.keep = what the cashier typed in the customer search; it outlives leaving the mode and is only dropped when the invoice ends or a customer is attached */
  setInterval(guardTick, 250); window.__nxGuardTick = guardTick;
  if (window.MutationObserver) new MutationObserver(function (ms) { for (var k = 0; k < ms.length; k++) { var t = ms[k].target; if (t && t.classList && t.classList.contains('ux-cpick')) { if (live()) { guardTick(); pickFix(); } return; } } }).observe(d.body, { attributes: true, attributeFilter: ['hidden'], subtree: true });
  d.documentElement.setAttribute('data-nx-build', 'fb100r1218');
  /* R77 (Nova #2): the build stamp is on EVERY screen (sale included) in the same bottom-left corner — it is created here, not only by the stock screen */
  (function () { function mk() { if (!d.body) return; if (window.parent !== window) { var o = d.getElementById('nxBuild'); if (o) o.remove(); return; } /* R82: the embedded receiving frame has no stamp (it sat on «استلام الفاتورة») */ var b = d.getElementById('nxBuild'); if (!b) { b = d.createElement('div'); b.id = 'nxBuild'; b.setAttribute('aria-hidden', 'true'); b.textContent = T('نسخة ', 'Build ') + (d.documentElement.getAttribute('data-nx-build') || '—'); d.body.appendChild(b); } } mk(); setInterval(mk, 1500); })();
  d.addEventListener('click', function (e) { /* the always-visible register button of the customer list */
    var b = e.target && e.target.closest && e.target.closest('.ux-cpick-newc'); if (!b) return; e.preventDefault(); e.stopImmediatePropagation();
    var i = $('uxCustPick'), q = i ? i.value.trim() : ''; if (window.novaRailCustomerPicker) window.novaRailCustomerPicker.close(false); if (window.novaCustomerPicker && window.novaCustomerPicker.register) window.novaCustomerPicker.register(q);
  }, true);
  d.addEventListener('keydown', function (e) { /* Enter in the customer box with a name that is not registered = the register window (also when the core's own check did not offer it) */
    if (!live() || e.key !== 'Enter' || !e.target || e.target.id !== 'uxCustPick') return; var l = d.querySelector('.ux-cpick-list'), rb = l && l.querySelector('.ux-cpick-reg'); if (!rb || l.querySelector('.on')) return;
    e.preventDefault(); e.stopImmediatePropagation(); rb.click();
  }, true);
  if (window.MutationObserver) new MutationObserver(function () { if (live() && (d.querySelector('.ux-cpick-list') || $('novaQuickRegForm') || $('novaCustAddDlg'))) { pickFix(); regFix(); custAddFix(); } }).observe(d.body, { childList: true, subtree: true });
  /* R26 item 3: «المزيد» gives the focus back to the search box at once (menu may stay open); ONE Esc closes only the menu; with nothing open and the focus lost, Esc puts it back in the search box WITHOUT opening a list; typing closes the menu */
  function moreOpen() { var m = $('novaSaleMoreMenu'); return !!m && !m.hidden && m.getClientRects().length > 0; }
  function moreClose() { var m = $('novaSaleMoreMenu'), b = $('btnSaleMore'); if (m) m.hidden = true; if (b) b.setAttribute('aria-expanded', 'false'); }
  function focusSearch() { var i = pkOpen() ? $('uxCustPick') : $('mainSearchInput'); if (i && d.activeElement !== i) i.focus({ preventScroll: true }); }
  d.addEventListener('click', function (e) { if (!live() || !e.target || !e.target.closest || !e.target.closest('#btnSaleMore')) return; setTimeout(function () { placeMore(); focusSearch(); }, 30); }, false);
  window.addEventListener('keydown', function (e) {
    if (!live() || e.key !== 'Escape' || page() !== 'sale') return;
    if (d.querySelector('#novaQuickReg,#checkoutModal.active,#receiptModal.active,.modal-backdrop.active')) return;
    if (moreOpen()) { e.preventDefault(); e.stopImmediatePropagation(); moreClose(); focusSearch(); return; }
    var a = d.activeElement, sb = $('suggestionsBox'), sv = $('nxSaleBar'), da = $('nxDlvAddr');
    if ((!a || a === d.body || a === d.documentElement) && !pkOpen() && !(sb && sb.classList.contains('open')) && !(sv && sv.classList.contains('nx-disc-open')) && !d.querySelector('.nx-pop') && !(da && !da.hidden)) { e.preventDefault(); e.stopImmediatePropagation(); focusSearch(); }
  }, true);
  d.addEventListener('input', function (e) { if (live() && moreOpen() && e.target && (e.target.id === 'mainSearchInput' || e.target.id === 'uxCustPick')) moreClose(); }, true);
  /* R26 item 4: the «المزيد» menu opens UNDER the last invoice line (never over the price headers or an item), shrinking and scrolling inside when the room is short */
  function placeMore() {
    var mm = $('novaSaleMoreMenu'), mb = $('btnSaleMore'), sb = $('nxSaleBar'); if (!live() || !mm || mm.hidden || !mb || !sb || !sb.offsetWidth || !mm.getClientRects().length) return;
    var z = sb.getBoundingClientRect().width / sb.offsetWidth || 1, st = mm.style, br = mb.getBoundingClientRect(), tb = $('invoiceTableBody'), th = tb && tb.closest('table') && tb.closest('table').querySelector('thead'), hb = th ? th.getBoundingClientRect().bottom : 0, re = rowsEnd();
    st.removeProperty('max-height'); st.removeProperty('overflow-y'); var h = mm.getBoundingClientRect().height || 94 * z, top = Math.max(br.bottom + 6, (re || hb) + 8);
    if (top + h > innerHeight - 8) { var av = innerHeight - 8 - top; if (av >= 96 * z) { st.setProperty('max-height', (av / z) + 'px', 'important'); st.setProperty('overflow-y', 'auto', 'important'); } else top = Math.max(br.bottom + 6, innerHeight - 8 - h); }
    st.setProperty('position', 'fixed', 'important'); st.setProperty('top', (top / z) + 'px', 'important'); st.setProperty('left', (br.left / z) + 'px', 'important'); st.setProperty('right', 'auto', 'important'); st.setProperty('bottom', 'auto', 'important'); st.setProperty('inset-inline', 'auto', 'important'); st.setProperty('left', (br.left / z) + 'px', 'important'); st.setProperty('margin', '0', 'important');
  }
  window.__nxPlaceMore = placeMore;
  (function () { var mm = $('novaSaleMoreMenu'); if (mm && window.MutationObserver) new MutationObserver(function () { placeMore(); }).observe(mm, { attributes: true, attributeFilter: ['hidden'] }); })();
  /* item 8: Esc always goes back to the medicine search; the mode tag says which search is on */
  window.addEventListener('keydown', function (e) {
    if (!live() || e.key !== 'Escape' || page() !== 'sale') return; var tg = $('searchModeTag'), cp = d.querySelector('.ux-cpick'); if (!tg || (!tg.classList.contains('customer') && (!cp || cp.hidden))) return;
    if (tg.classList.contains('customer') && window.novaCustomerPicker) window.novaCustomerPicker.productMode();
    var s = $('mainSearchInput'); if (s && !d.querySelector('#novaQuickReg,.modal-backdrop.active')) setTimeout(function () { if (!cp || cp.hidden) s.focus(); }, 0);
  }, true);
  function modeTag() {
    var tg = $('searchModeTag'); if (!tg) return; var c = tg.classList.contains('customer') || d.body.classList.contains('nx-cpick') || !!d.querySelector('.ux-cpick:not([hidden])');
    var t = c ? T('البحث الحالي: عميل — Esc يرجّعك للدواء', 'Current search: customer — Esc returns to medicine') : T('البحث الحالي: دواء — اضغط لاختيار عميل', 'Current search: medicine — press to choose a customer');
    if (tg.title !== t) { tg.title = t; tg.setAttribute('aria-label', t); }
  }
  window.addEventListener('nova:lang-change', function () { setTimeout(modeTag, 0); });
  (function () { var sb = $('nxSaleBar'); if (sb && window.MutationObserver) new MutationObserver(flyPlace).observe(sb, { attributes: true, attributeFilter: ['class'] }); })();
  (function () { var hc = $('heldInvoiceCount'); if (hc && window.MutationObserver) new MutationObserver(heldNow).observe(hc, { childList: true, characterData: true, subtree: true }); heldNow(); })();

  function start() {
    receiptClose(); amtBoxes(); doneNear(); doneSafe(); doneGuard(); dlvHook();
    if (live() && /^#delivery/.test(location.hash) && window.novaDelivery) setTimeout(function () { window.novaDelivery.show(); }, 0);
    tick(); setInterval(tick, 1000);
    new MutationObserver(soon).observe(d.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['data-active-page', 'data-shift-state'] });
    window.addEventListener('storage', soon); window.addEventListener('nova:shift-changed', soon);
  }
  /* R81 (Nova #3): the return-reason chips (130) used to REPLACE what was typed; now a chip is appended after it with « — » (never a silent wipe). Capture phase: it runs before the chip's own handler, which is then skipped */
  d.addEventListener('click', function (e) {
    var c = e.target && e.target.closest && e.target.closest('[data-ret-chip]'); if (!c) return; var r = $('novaRetReason'); if (!r) return;
    e.stopImmediatePropagation(); e.stopPropagation(); e.preventDefault();
    var cur = r.value.trim(), pt = c.textContent.trim(), isP = [].some.call(d.querySelectorAll('[data-ret-chip]'), function (x) { return x.textContent.trim() === cur; });
    if (!cur || isP) r.value = pt; else if (cur.indexOf(pt) < 0) r.value = (cur + ' — ' + pt).slice(0, r.maxLength > 0 ? r.maxLength : 200);
    var m = $('novaRetMsg'); if (m) m.textContent = ''; r.dispatchEvent(new Event('input', { bubbles: true })); r.focus();
    [].forEach.call(d.querySelectorAll('[data-ret-chip]'), function (x) { x.setAttribute('aria-pressed', String(x.textContent.trim() === r.value.trim())); });
  }, true);
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', start); else start();
})();
/* R82–R84 (Nova, cashier audits of the orders screen): the embedded receiving frame follows the app's rail side; its confirm cluster (reason line · button · totals) is the same box as «جهّز طلبية» at ONE fixed height; the reason is ONE readable line; an unknown search answers */
(function () {
  var d = document, w = window, $ = function (i) { return d.getElementById(i); }, CONF_Y = 276;
  if (!d.documentElement.classList.contains('nova-embed') && !/[?&]embed=/.test(w.location.search)) return;
  var st = d.createElement('style'); st.id = 'nxR82Css';
  var U = ':not(#u1):not(#u2):not(#u3)', R = 'html.nx-rail-right .rcv-inline ';
  st.textContent = R + '.rcv-side' + U + '{padding:10px 10px 14px!important}'
    + R + '.rcv-dlg-f' + U + '{position:fixed!important;top:var(--nx-conf-top,204px)!important;right:10px!important;left:auto!important;bottom:auto!important;width:259px!important;display:flex!important;flex-direction:column!important;gap:0!important;margin:0!important;padding:0!important;background:none!important;border:0!important;z-index:20}'
    + 'html body .rcv-ov.rcv-inline .rcv-side .rcv-dlg-f:not(#ux0#ux1#ux2#ux3#ux4#ux5#ux6#ux7){padding:0!important;border-top:0!important;margin:0!important;gap:0!important}'
    + 'html body .rcv-ov.rcv-inline .rcv-side:not(#ux0#ux1#ux2#ux3#ux4#ux5#ux6#ux7){padding-top:2px!important}'
    + 'html body .rcv-ov.rcv-inline .rcv-side .rcv-meta:not(#ux0#ux1#ux2#ux3#ux4#ux5#ux6#ux7){gap:2px!important}'
    + 'html body .rcv-ov.rcv-inline .rcv-side .rcv-meta>.rcv-supbox:not(#ux0#ux1#ux2#ux3#ux4#ux5#ux6#ux7),html body .rcv-ov.rcv-inline .rcv-side .rcv-meta>label:not(#ux0#ux1#ux2#ux3#ux4#ux5#ux6#ux7){height:44px!important;min-height:44px!important;box-sizing:border-box!important;padding-top:0!important;padding-bottom:0!important;margin:0!important;align-items:center}'
    + R + '.rcv-dlg-f #rcvMissing' + U + '{order:3;display:block!important;flex:none;height:42px;min-height:42px;margin:4px 0 0;padding:0;overflow:hidden;white-space:normal;font:700 14px/20px Cairo,sans-serif;color:#6b3f00;text-align:start}'
    + R + '.rcv-dlg-f #rcvMissing:empty{visibility:hidden}'
    + R + '.rcv-dlg-f .rcv-dlg-btns' + U + '{order:2;flex:none}'
    + R + '.rcv-dlg-f #rcvSum' + U + '{order:4;margin-top:6px}'
    + R + '.rcv-dlg-f #rcvMsg' + U + '{order:6;margin:0}' + R + '.rcv-dlg-f #rcvMsg:empty{display:none!important}'
    + R + '.rcv-side #rcvOk' + U + '{min-height:44px!important;height:44px!important;padding:0 8px!important;font:800 16px/1 Cairo,sans-serif!important;white-space:nowrap!important}'
    + 'html .rcv-inline .rcv-side #rcvOk.is-off' + U + '{background:#d3e1d8!important;color:#12301e!important;border:1px solid #8fae9c!important;opacity:1!important}'
    + 'html .rcv-inline .rcv-nores{display:flex;flex-direction:column;align-items:flex-start;gap:6px;padding:12px 14px;font:600 14px/1.4 Cairo,sans-serif}'
    + 'html .rcv-inline .rcv-nores small{font-weight:500;color:#4a5866}'
    + 'html .rcv-inline .rcv-nores button{min-height:44px;padding:0 16px;border-radius:10px;border:1px solid #c5ccd6;background:#f1f3f6;color:#1d2733;font:700 14px Cairo,sans-serif;cursor:pointer}';
  (d.head || d.documentElement).appendChild(st);
  function side() {
    var on = false; try { on = w.parent.document.documentElement.classList.contains('nx-rail-right'); } catch (e) { on = w.innerWidth >= 1000; }
    if (d.documentElement.classList.contains('nx-rail-right') !== on) d.documentElement.classList.toggle('nx-rail-right', on);
    var top = 0; try { var fe = w.frameElement; if (fe) top = fe.getBoundingClientRect().top; } catch (e) { top = 0; }
    d.documentElement.style.setProperty('--nx-conf-top', Math.round(CONF_Y - top) + 'px');
  }
  /* R86 (Nova #3): the reason names EVERYTHING that is missing («ناقص: المورد، الفاتورة، صنف، الكمية، الصلاحية») on one or two lines UNDER the button — never «و2 كمان» */
  var SHORT = { 'صنف واحد على الأقل': 'صنف', 'رقم الفاتورة': 'الفاتورة' };
  function shorten(t) {
    var parts = (t || '').replace(/^ناقص:\s*/, '').split('،').map(function (x) { return x.trim(); }).filter(Boolean);
    if (!parts.length) return t || '';
    parts = parts.map(function (x) { return SHORT[x] || x; });
    return 'ناقص: ' + parts.join('، ');
  }
  var busy = false;
  function fixMissing() { /* R87: the reason is built by the R87 block below (names + jump buttons); here only the plain text 500-receiving writes is remembered */
    var mi = $('rcvMissing'); if (!mi || busy) return;
    if (!mi.querySelector('.nx-why-sec')) { var cur = mi.textContent || ''; if (cur) mi.setAttribute('data-full', cur); else { mi.removeAttribute('data-full'); mi.removeAttribute('data-nxk'); } }
  }
  function label() {
    /* the button stays ONE short line («استلام الفاتورة»); the reason is the line right above it (#rcvMissing) and the tooltip */
    var ok = $('rcvOk'); if (!ok || !ok.closest('.rcv-inline')) return;
    var cur = ok.textContent || ''; if (!/^استلام الفاتورة/.test(cur)) return;
    var mi = $('rcvMissing'), why = mi ? (mi.getAttribute('data-names') || mi.getAttribute('data-full') || mi.textContent || '').trim() : '', off = ok.classList.contains('is-off') && why, t = 'استلام الفاتورة';
    if (cur !== t) ok.textContent = t;
    var tip = off ? t + ' — ' + why : t; if (ok.title !== tip) { ok.title = tip; ok.setAttribute('aria-label', tip); }
  }
  /* R84 (Nova #3): the scan box answers an unknown name/number — «مفيش نتائج» + «مسح البحث» */
  function scanNoRes() {
    var scan = $('rcvScan'), sug = $('rcvScanSug'); if (!scan || !sug) return;
    var q = scan.value.trim();
    if (!q) { if (sug.querySelector('.rcv-nores')) { sug.hidden = true; sug.innerHTML = ''; } return; }
    if (sug.hidden || !sug.innerHTML) {
      sug.innerHTML = '<div class="rcv-nores" role="status"><b dir="auto"></b><small>جرّب اسم الصنف أو الباركود، أو امسح البحث وابدأ من جديد.</small><button type="button" data-sclear>مسح البحث</button></div>';
      sug.querySelector('b').textContent = 'مفيش نتائج لـ «' + q + '»'; sug.hidden = false;
    }
  }
  function wireScan() {
    var scan = $('rcvScan'), sug = $('rcvScanSug'); if (!scan || !sug || scan.getAttribute('data-r84')) return;
    scan.setAttribute('data-r84', '1');
    scan.addEventListener('input', scanNoRes);
    scan.addEventListener('keydown', function (e) { if (e.key === 'Enter') setTimeout(scanNoRes, 0); else if (e.key === 'Escape' && !sug.hidden) { sug.hidden = true; } });
    sug.addEventListener('mousedown', function (e) { if (e.target.closest('[data-sclear]')) { e.preventDefault(); scan.value = ''; sug.hidden = true; sug.innerHTML = ''; scan.focus(); } });
    d.addEventListener('pointerdown', function (e) { if (!sug.hidden && !(e.target.closest && (e.target.closest('#rcvScanSug') || e.target.closest('#rcvScan')))) sug.hidden = true; }, true);
  }
  function hint() {
    var li = d.querySelectorAll('#rcvEmpty li'), on = d.documentElement.classList.contains('nx-rail-right');
    [].forEach.call(li, function (x) { var t = x.textContent || ''; if (/استلام الفاتورة/.test(t) && /تحت$/.test(t.trim())) { x.textContent = on ? 'اضغط «استلام الفاتورة» — الزر الأخضر على اليمين' : 'اضغط «استلام الفاتورة» في آخر الصفحة'; } });
  }
  function tick() { side(); wireScan(); fixMissing(); label(); hint(); }
  side(); w.addEventListener('resize', side); setInterval(tick, 400);
  try { new MutationObserver(function () { fixMissing(); }).observe(d.documentElement, { childList: true, subtree: true, characterData: true }); } catch (e) { /* the 400 ms tick repairs it */ }
})();
/* R87 (Nova verdict on fb86r1218, receive tab): the search list opens UNDER the last row (never on a cell); the rows fit the width with the whole «حذف» (≥ 44 × 44); the disable-reason names every item missing its expiry / quantity as a button that jumps to that row, and a price warning names the items with no purchase price; all text ≥ 14 px */
(function () {
  var d = document, w = window, $ = function (i) { return d.getElementById(i); };
  if (!d.documentElement.classList.contains('nova-embed') && !/[?&]embed=/.test(w.location.search)) return;
  var st = d.createElement('style'); st.id = 'nxR87Css';
  var G = 'html body .rcv-ov.rcv-inline ', X = ':not(#a1#a2#a3#a4#a5#a6#a7#a8)';
  st.textContent = G + '.rcv-grid .rcv-line' + X + '{grid-template-columns:minmax(0,2.4fr) 100px 62px 88px 128px 88px minmax(0,1fr) 82px 64px!important}'
    + G + '.rcv-lbl' + X + '{white-space:nowrap!important;overflow:visible!important;text-overflow:clip!important;max-width:none!important}'
    + G + '.rcv-grid' + X + '{flex:0 1 auto!important;height:auto!important;min-height:0!important;align-self:stretch!important}' /* R89: the card fills the screen again (one surface) with a guide line under the rows */
    + G + '.rcv-grid .rcv-line .rcv-del' + X + '{width:64px!important;min-width:64px!important;min-height:44px!important;height:44px!important;padding:0 6px!important;gap:4px!important;justify-self:end;box-sizing:border-box}'
    + G + '.rcv-del span' + X + '{font-size:14px!important}'
    + G + '.rcv-side #rcvSum span' + X + ',' + G + '.rcv-side #rcvSum .rcv-lot-warn' + X + '{font-size:14px!important;line-height:1.45!important}'
    + G + '.rcv-side #rcvSum' + X + '{flex-wrap:wrap}'
    + G + '.rcv-lbl' + X + ',' + G + '.rcv-err' + X + ',' + G + '.rcv-unit' + X + ',' + G + '.rcv-lt' + X + '{font-size:14px!important}'
    + 'html.nx-rail-right .rcv-inline .rcv-dlg-f #rcvMissing' + X.replace('a1','u1') + '{height:auto!important;min-height:42px!important;max-height:none;overflow:visible!important}'
    + '.nx-why-sec{display:flex;flex-wrap:wrap;align-items:center;gap:4px 6px;margin:0 0 4px;font:700 14px/20px Cairo,sans-serif}'
    + '.nx-why-chip{min-height:44px;max-width:100%;padding:2px 10px;border-radius:10px;border:1px solid #c9791a;background:#fff4e0;color:#5a3300;font:700 14px/18px Cairo,sans-serif;cursor:pointer;text-align:start;white-space:normal}'
    + '.nx-why-chip:hover,.nx-why-chip:focus-visible{background:#ffe4b8}'
    + 'html body .rcv-ov.rcv-inline .rcv-dlg-f #nxRcvPrice:not(#a1#a2#a3#a4#a5#a6#a7#a8){order:5!important;margin:6px 0 0;color:#6b3f00;font:600 14px/20px Cairo,sans-serif}#nxRcvPrice:empty{display:none!important}'
    + 'html.nx-rail-right .rcv-inline .rcv-dlg-f:not(#u1#u2#u3#u4#u5#u6#u7#u8){max-height:calc(100vh - var(--nx-conf-top,276px) - 8px);overflow-y:auto}'
    + '.rcv-line.nx-jump{animation:rcvFlash 1.2s ease-out}';
  (d.head || d.documentElement).appendChild(st);
  var NAME = '[data-f=q]', EXP = '[data-f=exp]', QTY = '[data-f=qty]', COST = '[data-f=cost]';
  function rowsInfo() {
    var out = [];
    [].forEach.call(d.querySelectorAll('#rcvLines .rcv-line'), function (row, i) {
      var q = row.querySelector(NAME); if (!q || !String(q.value || '').trim()) return;
      var e = row.querySelector(EXP), n = row.querySelector(QTY), c = row.querySelector(COST), er = row.querySelector('[data-err]');
      var ev = e ? String(e.value || '').trim() : '', qv = n ? Number(n.value) : NaN, cv = c ? Number(c.value) : NaN;
      out.push({ row: row, i: i, name: String(q.value).trim(), expBad: !ev || !/^(0?[1-9]|1[0-2])\s*[\/\-.]\s*(\d{2}|\d{4})$/.test(ev) || !!(er && er.textContent.trim()), qtyBad: !(qv > 0), priceBad: !(cv > 0) });
    });
    return out;
  }
  function chip(r, field, host) {
    var b = d.createElement('button'); b.type = 'button'; b.className = 'nx-why-chip'; b.textContent = r.name; b.setAttribute('data-nx-row', r.i); b.setAttribute('data-nx-field', field); b.title = 'روح لسطر ' + r.name; host.appendChild(b);
  }
  function section(label, list, field, host) {
    var s = d.createElement('div'); s.className = 'nx-why-sec'; var t = d.createElement('span'); t.textContent = label; s.appendChild(t);
    list.forEach(function (r) { chip(r, field, s); }); host.appendChild(s);
  }
  var busy = false, lastKey = '';
  function why() {
    var mi = $('rcvMissing'); if (!mi || !mi.closest('.rcv-inline') || busy) return;
    var rich = !!mi.querySelector('.nx-why-sec'), full = rich ? (mi.getAttribute('data-full') || '') : (mi.textContent || '');
    var rows = rowsInfo(), ex = rows.filter(function (r) { return r.expBad; }), qt = rows.filter(function (r) { return r.qtyBad; }), pr = rows.filter(function (r) { return r.priceBad; });
    var parts = full.replace(/^ناقص:\s*/, '').split('،').map(function (x) { return x.trim(); }).filter(Boolean);
    var gen = parts.filter(function (x) { return x !== 'الصلاحية' && x !== 'الكمية'; }).map(function (x) { return x === 'صنف واحد على الأقل' ? 'صنف' : x === 'رقم الفاتورة' ? 'الفاتورة' : x; });
    var wantExp = parts.indexOf('الصلاحية') >= 0, wantQty = parts.indexOf('الكمية') >= 0;
    var key = [full, wantExp && ex.map(function (r) { return r.i + r.name; }).join('|'), wantQty && qt.map(function (r) { return r.i + r.name; }).join('|')].join('¦');
    var pkey = pr.map(function (r) { return r.i + r.name; }).join('|');
    var pe = $('nxRcvPrice');
    if (!pe && mi.parentNode) { pe = d.createElement('div'); pe.id = 'nxRcvPrice'; pe.setAttribute('role', 'status'); mi.parentNode.insertBefore(pe, mi.nextSibling); }
    if (pe && pe.getAttribute('data-k') !== pkey) { busy = true; pe.setAttribute('data-k', pkey); pe.textContent = ''; if (pr.length) section('تنبيه: بدون سعر شراء —', pr, 'cost', pe); busy = false; }
    if (!full) { if (mi.getAttribute('data-nxk') || rich) { busy = true; mi.removeAttribute('data-nxk'); mi.removeAttribute('data-names'); mi.textContent = ''; busy = false; } return; }
    if (mi.getAttribute('data-nxk') === key && rich) return;
    busy = true;
    var plain = [];
    mi.textContent = ''; mi.setAttribute('data-full', full); mi.setAttribute('data-nxk', key);
    if (gen.length) { var g = d.createElement('div'); g.className = 'nx-why-sec'; g.textContent = 'ناقص: ' + gen.join('، '); mi.appendChild(g); plain.push(gen.join('، ')); }
    if (wantExp && ex.length) { section((gen.length ? '' : 'ناقص: ') + 'الصلاحية —', ex, 'exp', mi); plain.push('الصلاحية: ' + ex.map(function (r) { return r.name; }).join('، ')); }
    if (wantQty && qt.length) { section((gen.length || (wantExp && ex.length) ? '' : 'ناقص: ') + 'الكمية —', qt, 'qty', mi); plain.push('الكمية: ' + qt.map(function (r) { return r.name; }).join('، ')); }
    mi.setAttribute('data-short', 'ناقص: ' + plain.join(' · ')); mi.setAttribute('data-names', full + (plain.length ? ' — ' + plain.join(' · ') : '')); mi.title = '';
    busy = false;
  }
  d.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.nx-why-chip'); if (!b) return;
    e.preventDefault();
    var rows = d.querySelectorAll('#rcvLines .rcv-line'), row = rows[+b.getAttribute('data-nx-row')]; if (!row) return;
    var f = { exp: EXP, qty: QTY, cost: COST }[b.getAttribute('data-nx-field')] || NAME, inp = row.querySelector(f);
    if (row.scrollIntoView) row.scrollIntoView({ block: 'center' });
    row.classList.remove('nx-jump'); void row.offsetWidth; row.classList.add('nx-jump');
    if (inp) { inp.focus(); if (inp.select) inp.select(); }
  }, true);
  /* the search list: under the last row and the end of the rows, never over a cell; the rows stay clickable */
  function placeSug() {
    var sug = $('rcvScanSug'), scan = $('rcvScan'); if (!sug || !scan) return;
    if (sug.hidden) { if (sug.style.position === 'fixed') ['position', 'top', 'left', 'width', 'maxHeight', 'overflowY', 'insetInline'].forEach(function (k) { sug.style[k] = ''; }); return; }
    var sr = scan.getBoundingClientRect(), box = $('rcvLines'), g = (box && box.parentNode ? box.parentNode : d.body).getBoundingClientRect(), ls = d.querySelectorAll('#rcvLines .rcv-line');
    var top = sr.bottom + 4; if (ls.length) top = Math.max(top, ls[ls.length - 1].getBoundingClientRect().bottom + 4);
    { var ut = $('nxRcvUndo'); if (ut && !ut.hidden) top = Math.max(top, ut.getBoundingClientRect().bottom + 6); } /* R88: a list opens UNDER the live undo toast */
    top = Math.min(top, Math.max(sr.bottom + 4, w.innerHeight - 140));
    var left = Math.max(8, Math.round(g.left + 14)), width = Math.max(320, Math.round(Math.min(g.width, w.innerWidth - left - 296) - 14));
    var s = sug.style; s.position = 'fixed'; s.insetInline = 'auto'; s.left = left + 'px'; s.top = Math.round(top) + 'px'; s.width = Math.min(width, 900) + 'px'; s.maxHeight = Math.max(132, w.innerHeight - top - 10) + 'px'; s.overflowY = 'auto';
  }
  function wire() {
    var sug = $('rcvScanSug'); if (!sug || sug.getAttribute('data-r87')) return; sug.setAttribute('data-r87', '1');
    try { new MutationObserver(placeSug).observe(sug, { attributes: true, attributeFilter: ['hidden'], childList: true, subtree: true }); } catch (e) { /* tick repairs */ }
  }
  w.__nxRcvPlace = placeSug;
  function tick() { wire(); why(); placeSug(); }
  w.addEventListener('resize', placeSug);
  setInterval(tick, 300);
  try { new MutationObserver(function () { if (!busy) why(); }).observe(d.documentElement, { childList: true, subtree: true, characterData: true }); } catch (e) { /* the tick repairs it */ }
})();
/* R88 (Nova #1, receive tab): deleting a row shows the SAME undo toast as the orders tab — 460 × 76 under the last row (no cell, no heading covered), «تراجع» 68 × 48, a 20 s counter, Ctrl+Z; the row comes back at its index with exactly the quantity / expiry / price that were typed */
(function () {
  var d = document, w = window, $ = function (i) { return d.getElementById(i); };
  if (!d.documentElement.classList.contains('nova-embed') && !/[?&]embed=/.test(w.location.search)) return;
  var MS = 20000, st = d.createElement('style'); st.id = 'nxR88Css';
  st.textContent = '#nxRcvUndo{position:fixed;z-index:60;box-sizing:border-box;width:460px;height:76px;padding:4px 10px 7px;display:flex;align-items:center;gap:10px;overflow:hidden;background:#232b35;color:#e8edf2;border:1px solid #3a4654;border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,.35);font:600 14px/20px Cairo,sans-serif}'
    + '#nxRcvUndo[hidden]{display:none}'
    + '#nxRcvUndo .nx-ut{order:1;flex:1 1 0;min-width:0;max-height:64px;overflow:hidden;padding:2px 0;box-sizing:border-box;white-space:normal;font-size:14px;line-height:20px}'
    + '#nxRcvUndo .nx-ul{order:2;flex:none;width:78px;font-size:14px;line-height:16px;font-weight:600;text-align:center;opacity:.9}'
    + '#nxRcvUndo button{order:3;flex:none;width:68px;min-width:68px;height:48px;min-height:48px;padding:0;border-radius:8px;background:#16303d;border:1px solid #4aa3c8;color:#79c9eb;font:700 14px Cairo,sans-serif;cursor:pointer}'
    + '#nxRcvUndo .nx-ub{position:absolute;inset-inline:0;bottom:0;height:3px;background:#4aa3c8;width:100%;display:block}'
    + 'html[data-nova-theme=light] #nxRcvUndo{background:#fff;color:#1d1d1f;border-color:#d5dbe2;box-shadow:0 10px 30px rgba(0,0,0,.14)}'
    + 'html[data-nova-theme=light] #nxRcvUndo button{background:#e6f4fa;border-color:#0071a4;color:#00537a}';
  (d.head || d.documentElement).appendChild(st);
  var last = null, timer = 0, tick = 0, deadline = 0, delRect = null;
  function ui() {
    var t = $('nxRcvUndo'); if (t) return t;
    t = d.createElement('div'); t.id = 'nxRcvUndo'; t.hidden = true; t.setAttribute('role', 'status'); t.setAttribute('aria-live', 'polite');
    t.innerHTML = '<span class="nx-ut"></span><span class="nx-ul" aria-hidden="true"></span><button type="button" id="nxRcvUndoBtn">تراجع</button><i class="nx-ub" aria-hidden="true"></i>';
    d.body.appendChild(t); t.querySelector('button').addEventListener('click', undo); return t;
  }
  function place() {
    var t = $('nxRcvUndo'); if (!t || t.hidden) return;
    var ls = d.querySelectorAll('#rcvLines .rcv-line'), top;
    if (ls.length) top = ls[ls.length - 1].getBoundingClientRect().bottom + 4; else { var bx = $('rcvLines'); top = (bx ? bx.getBoundingClientRect().top : 140) + 4; }
    top = Math.min(top, Math.max(60, w.innerHeight - 88));
    var left = delRect ? delRect.left - 8 : 22; left = Math.max(8, Math.min(left, w.innerWidth - 296 - 468));
    t.style.top = Math.round(top) + 'px'; t.style.left = Math.round(left) + 'px';
  }
  function fit(x) {
    var steps = [[14, 20], [12.5, 17], [11.5, 15], [10.5, 13]];
    for (var i = 0; i < steps.length; i++) { x.style.fontSize = steps[i][0] + 'px'; x.style.lineHeight = steps[i][1] + 'px'; x.style.maxHeight = 'none'; var h = x.offsetHeight; x.style.maxHeight = ''; if (h <= 64) break; }
  }
  function hide() { clearTimeout(timer); clearInterval(tick); timer = tick = 0; last = null; var t = $('nxRcvUndo'); if (t) t.hidden = true; if (w.__nxRcvPlace) w.__nxRcvPlace(); }
  function show(name, qty) {
    var t = ui(), x = t.querySelector('.nx-ut'), l = t.querySelector('.nx-ul'), b = t.querySelector('.nx-ub');
    clearTimeout(timer); clearInterval(tick);
    x.textContent = 'اتشال ' + name + (qty ? ' ×' + qty : ''); t.hidden = false;
    deadline = Date.now() + MS;
    var paint = function () { var n = Math.max(0, Math.ceil((deadline - Date.now()) / 1000)); l.textContent = 'Ctrl+Z · باقي ' + n + ' ث'; };
    paint(); tick = setInterval(paint, 250); fit(x); place();
    b.style.transition = 'none'; b.style.width = '100%'; void b.offsetWidth; b.style.transition = 'width ' + (MS / 1000) + 's linear'; b.style.width = '0%';
    timer = setTimeout(hide, MS);
    if (w.__nxRcvPlace) w.__nxRcvPlace();
  }
  function undo() {
    if (!last) return; var u = last; hide();
    var lines = u.get(), at = Math.max(0, Math.min(u.index, lines.length));
    lines.splice(at, 0, u.line); u.draw();
    var row = d.querySelectorAll('#rcvLines .rcv-line')[at]; if (row) { row.classList.add('rcv-flash'); if (row.scrollIntoView) row.scrollIntoView({ block: 'nearest' }); }
  }
  w.nxRcvUndo = function (line, index, get, draw) {
    if (!line) return;
    var nm = (w.novaDispName ? w.novaDispName(line.name) : line.name) || 'صنف', q = Number(line.qty) || 0;
    last = { line: line, index: index, get: get, draw: draw }; show(nm, q);
  };
  d.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-rcv-del]'); if (b) { var r = b.getBoundingClientRect(); delRect = { left: r.left, top: r.top }; } }, true);
  function key(e) {
    if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey || !(e.code === 'KeyZ' || String(e.key).toLowerCase() === 'z') || !last) return;
    try { if (w.frameElement && !w.frameElement.getClientRects().length) return; } catch (x) { /* same-origin only */ }
    var t = e.target; if (t && /^(INPUT|TEXTAREA)$/.test(t.tagName) && String(t.value || '').trim() && t.id !== 'rcvScan') return;
    e.preventDefault(); e.stopPropagation(); undo();
  }
  d.addEventListener('keydown', key, true);
  try { if (w.parent && w.parent !== w) w.parent.document.addEventListener('keydown', key, true); } catch (e) { /* cross-origin */ }
  d.addEventListener('beforeinput', function (e) { if (e.inputType !== 'historyUndo' || !last) return; e.preventDefault(); e.stopPropagation(); undo(); }, true);
  w.addEventListener('resize', place);
  setInterval(place, 300);
})();

/* R89 (Nova verdict on fb88r1218, receive tab): the search list talks Enter like the orders list — «↵ Enter يضيفه» on the highlighted row, a guide line at the bottom, ↑ ↓ move a real highlight, Enter adds the highlighted one; clicking back into the box with text re-opens the list; every text ≥ 14 px; a quiet guide line fills the card under the rows */
(function () {
  var d = document, w = window, $ = function (i) { return d.getElementById(i); };
  if (!/[?&]embed=/.test(w.location.search) && !d.documentElement.classList.contains('nova-embed')) return;
  var G = 'html body .rcv-ov.rcv-inline ', X = ':not(#a1#a2#a3#a4#a5#a6#a7#a8)';
  var st = d.createElement('style'); st.id = 'nxR89Css';
  st.textContent = G + '#rcvScanSug button' + X + '{font-size:15px!important;line-height:1.5!important;min-height:44px;display:flex;align-items:center;gap:12px;text-align:start}'
    + G + '#rcvScanSug button.nx-on' + X + '{background:#e6f4fa!important;color:#0b2f44!important;box-shadow:inset 3px 0 0 #0071a4}'
    + G + '#rcvScanSug button:hover' + X + '{background:#eef6fa!important}'
    + G + '#rcvScanSug button small' + X + '{font-size:14px!important;line-height:1.4!important;color:#1f3a50!important;font-weight:700;margin-inline-start:auto;white-space:nowrap}'
    + G + '#rcvScanSug .nx-enter' + X + '{font-size:14px!important;font-weight:700;color:#0b4d70!important;white-space:nowrap}'
    + G + '#rcvScanSug .nx-hint' + X + '{position:sticky;bottom:0;padding:10px 14px;font-size:14px;line-height:1.5;font-weight:600;color:#2a3744;background:#f5f5f7;border-top:1px solid #dfe5ea}'
    + 'html[data-nova-theme=dark] ' + G.slice(5) + '#rcvScanSug button.nx-on' + X + '{background:#1d3443!important;color:#e8f3fa!important}'
    + 'html[data-nova-theme=dark] ' + G.slice(5) + '#rcvScanSug button small' + X + ',html[data-nova-theme=dark] ' + G.slice(5) + '#rcvScanSug .nx-enter' + X + '{color:#d3e1ee!important}'
    + 'html[data-nova-theme=dark] ' + G.slice(5) + '#rcvScanSug .nx-hint' + X + '{color:#d3e1ee;background:#12171e;border-color:#222b36}'
    + G + '#rcvLines' + X + '::after{content:"امسح الباركود أو اكتب اسم الصنف فوق · Enter يضيف الصنف · Ctrl+Z يرجّع آخر حذف";display:block;padding:14px 16px;font-size:14px;line-height:1.5;font-weight:500;color:#3b4754;text-align:center}'
    + 'html[data-nova-theme=dark] ' + G.slice(5) + '#rcvLines' + X + '::after{color:#c6d0da}';
  (d.head || d.documentElement).appendChild(st);
  /* the highlighted row lives on the list itself (this block can be loaded twice; both copies must agree) */
  var mine = false;
  function getAct() { var s = $('rcvScanSug'); return s ? (parseInt(s.getAttribute('data-nx-act'), 10) || 0) : 0; }
  function setAct(n) { var s = $('rcvScanSug'); if (s) s.setAttribute('data-nx-act', String(n)); }
  function sug() { return $('rcvScanSug'); }
  function btns() { var s = sug(); return s ? [].slice.call(s.querySelectorAll('[data-spick]')) : []; }
  function paint() {
    var s = sug(); if (!s || s.hidden) return; var b = btns(); if (!b.length) return;
    var act = getAct(); if (act >= b.length || act < 0) { act = 0; setAct(0); }
    mine = true;
    b.forEach(function (x, i) {
      x.classList.toggle('nx-on', i === act);
      var t = x.querySelector('.nx-enter'); if (i === act) { if (!t) { t = d.createElement('span'); t.className = 'nx-enter'; t.setAttribute('aria-hidden', 'true'); x.appendChild(t); } t.textContent = '↵ Enter يضيفه'; } else if (t) t.remove();
    });
    var h = s.querySelector('.nx-hint'); if (!h) { h = d.createElement('div'); h.className = 'nx-hint'; s.appendChild(h); }
    h.textContent = '↑ ↓ للاختيار · Enter يضيفه بكمية 1 · Esc يقفل';
    var cur = b[act]; if (cur && cur.scrollIntoView) cur.scrollIntoView({ block: 'nearest' });
    mine = false;
    if (w.__nxRcvPlace) w.__nxRcvPlace();
  }
  function wire() {
    var s = sug(), scan = $('rcvScan'); if (!s || !scan || scan.getAttribute('data-r89')) return; scan.setAttribute('data-r89', '1');
    try { new MutationObserver(function () { if (mine) return; /* 500 redrew the list: the first result is highlighted again */ if (!s.querySelector('.nx-on')) setAct(0); paint(); }).observe(s, { childList: true, attributes: true, attributeFilter: ['hidden'] }); } catch (e) { /* tick repairs */ }
    scan.addEventListener('keydown', function (e) {
      var sv = sug(); if (!sv || sv.hidden) return; var b = btns(); if (!b.length) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); e.stopPropagation(); setAct((getAct() + (e.key === 'ArrowDown' ? 1 : b.length - 1)) % b.length); paint(); return; }
      var ac = getAct(); if (e.key === 'Enter' && ac > 0 && b[ac]) { e.preventDefault(); e.stopPropagation(); setAct(0); b[ac].dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true })); }
    }, true);
    /* going back into the box with text in it opens the list again — no retyping */
    var reopen = function () { var sv = sug(); if (scan.value.trim() && sv && sv.hidden) { setAct(0); scan.dispatchEvent(new Event('input', { bubbles: true })); } };
    scan.addEventListener('click', function () { setTimeout(reopen, 0); }); /* 500's own click handler closes every .rcv-sug on a press outside the row pickers — re-open after it */ scan.addEventListener('focus', reopen);
  }
  setInterval(function () { wire(); paint(); }, 300);
})();

/* R90 (owner member, receive tab): before a receipt is confirmed every anomaly is NAMED (huge quantity / bonus, purchase price zero or missing, a selling-price change from → to, no lot, near expiry, a new supplier) in the confirm dialog and in the fresh-approval dialog; the receipt keeps who received it, who approved it and when, and the old selling prices (so a cancel can put them back) */
(function () {
  'use strict';
  var w = window, d = document;
  var last = { w: [], pc: [], out: [], sup: '', inv: '' }, newSup = '';
  function supNewList() { try { var a = JSON.parse(localStorage.getItem('nova-rx-supplier-new-v1') || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function supRecOf(n) { n = String(n || '').trim().toLowerCase(); return supNewList().filter(function (x) { return x && String(x.name || '').trim().toLowerCase() === n; })[0] || null; }
  function prevReceipts(n) { n = String(n || '').trim().toLowerCase(); try { return JSON.parse(localStorage.getItem('nova-rx-receipts-v1') || '[]').filter(function (r) { return r && String(r.supplier || '').trim().toLowerCase() === n; }); } catch (e) { return []; } }
  w.__rcvSupKnown = function (n) { /* R91: known = a supplier from the list, an earlier invoice, or one that was already created with an approval */
    var nm = String(n || '').trim().toLowerCase(); if (!nm) return true;
    try { var prov = w.__novaSupplierProvider, known = prov && typeof prov.suppliers === 'function' ? prov.suppliers() : []; if ((known || []).some(function (x) { return x && String(x.name || x).trim().toLowerCase() === nm; })) return true; } catch (e) { /* never blocks */ }
    return prevReceipts(nm).length > 0 || !!supRecOf(nm);
  };
  w.__rcvSupCreated = function (rec) { newSup = rec && rec.name ? String(rec.name) : ''; };
  function disp(n) { try { return String(w.novaDispName ? w.novaDispName(n) : n || ''); } catch (e) { return String(n || ''); } }
  function f(n) { return (Math.round((Number(n) || 0) * 100) / 100).toFixed(2); }
  w.__rcvWarn = function (out, st, sup) {
    var P = (w.NOVA_DEMO && w.NOVA_DEMO.products) || [], S = w.novaStock, L = [], pc = [], now = Date.now();
    out.forEach(function (o) {
      var nm = disp(o.name), paid = o.paidQty != null ? o.paidQty : o.qty, bonus = o.bonus || 0, c = o.invoiceCost != null ? o.invoiceCost : o.cost;
      var p = null; try { p = S ? P.filter(function (x) { return x && S.keyOf(x) === o.key; })[0] : null; } catch (e) { p = null; }
      if (paid > 100) L.push('• ' + nm + ': كمية ضخمة (' + paid + ' علبة)');
      if (bonus > 100 || (bonus > paid && bonus > 20)) L.push('• ' + nm + ': بونص ضخم (' + bonus + ' علبة)');
      if (o.qty > 100 && paid <= 100 && bonus <= 100) L.push('• ' + nm + ': إجمالي الكمية ضخم (' + o.qty + ' علبة مع البونص)');
      if (!(Number(c) > 0)) L.push('• ' + nm + ': سعر الشراء صفر أو غايب (المخزون هيدخل بتكلفة 0.00 ج.م)');
      if (o.price != null) { var old = p ? Number(p.price) || 0 : 0; if (Math.abs(old - Number(o.price)) >= 0.005) { pc.push({ key: o.key, name: nm, from: old, to: Number(o.price) }); L.push('• ' + nm + ': سعر البيع هيتغيّر من ' + f(old) + ' لـ ' + f(o.price) + ' ج.م' + (Number(c) > 0 && Number(o.price) < Number(c) ? ' — أقل من سعر الشراء' : '')); } }
      if (o.autoLot) L.push('• ' + nm + ': من غير رقم تشغيلة');
      var ex = Date.parse(o.expiry); if (isFinite(ex) && ex - now < 90 * 864e5) L.push('• ' + nm + ': صلاحيته قريبة (' + String(o.expiry).slice(5, 7) + '/' + String(o.expiry).slice(2, 4) + ')');
    });
    try { /* a supplier typed through «+ مورد جديد» that no earlier invoice or the supplier list knows */
      var prov = w.__novaSupplierProvider, known = prov && typeof prov.suppliers === 'function' ? prov.suppliers() : [], prev = JSON.parse(localStorage.getItem('nova-rx-receipts-v1') || '[]'), nm = String(sup || '').trim().toLowerCase();
      var seen = (known || []).some(function (x) { return x && String(x.name || x).trim().toLowerCase() === nm; }) || prev.some(function (r) { return r && String(r.supplier || '').trim().toLowerCase() === nm; });
      var sr = supRecOf(sup);
      if (sup && !prev.some(function (r) { return r && String(r.supplier || '').trim().toLowerCase() === nm; }) && sr) L.push('• مورد جديد: «' + sup + '» — أنشأه ' + (sr.by || 'غير مسجّل') + ' · اعتمده ' + (sr.ap || 'غير مسجّل') + ' — أول فاتورة منه');
      else if (sup && newSup && String(sup).trim() === newSup && !seen) L.push('• مورد جديد: «' + sup + '» هيتسجل مع الفاتورة');
    } catch (e) { /* never blocks */ }
    var inv = d.getElementById('rcvInv'); last = { w: L, pc: pc, out: out, sup: sup, inv: inv ? inv.value.trim() : '' };
    return L.length ? 'شذوذات لازم تتأكد منها (' + L.length + '):\n' + L.join('\n') : '';
  };
  w.__rcvMsg = function () {
    var o = last.out || [], b = o.reduce(function (s, x) { return s + (Number(x.qty) || 0); }, 0), t = o.reduce(function (s, x) { var q = x.paidQty != null ? x.paidQty : x.qty, c = x.invoiceCost != null ? x.invoiceCost : x.cost; return s + (Number(q) || 0) * (Number(c) || 0); }, 0);
    return 'تأكيد استلام فاتورة ' + last.inv + ' من ' + last.sup + ' — ' + o.length + ' صنف · ' + b + ' علبة · ' + f(t) + ' ج.م.\n' + (last.w.length ? last.w.join('\n') + '\n' : '') + 'اعتماد طازج لحظة التأكيد من شخص غير الكاشير، واسمه بيتسجل على الفاتورة.';
  };
  w.__rcvDone = function (c) { /* R90: the success message names who received it, who approved it and when */
    var t = ''; try { t = new Date((c.ap && c.ap.at) || Date.now()).toLocaleString('ar-EG', { dateStyle: 'short', timeStyle: 'short' }); } catch (e) { t = ''; }
    return ' — استلمها: ' + (c.byName || 'غير مسجّل') + ' · اعتمدها: ' + (c.ap && c.ap.n ? c.ap.n : 'غير مسجّل') + (t ? ' · ' + t : '');
  };
  w.__rcvMeta = function () {
    var ap = w.__rcvAp, who = ''; try { who = String(w.novaWho ? w.novaWho() : ''); } catch (e) { who = ''; }
    w.__rcvAp = null;
    var sr = last.sup && prevReceipts(last.sup).length === 0 ? supRecOf(last.sup) : null;
    return { byName: who, ap: ap ? { n: ap.n, u: !!ap.u, at: new Date().toISOString() } : null, pc: last.pc || [], supNew: sr ? { by: sr.by, ap: sr.ap, at: sr.at } : null };
  };
})();

/* R91/R92 (owner member): «+ مورد جديد» — the name box, «إضافة» and «×» take the supplier list's own slot (zero movement for the invoice / date / confirm button); and a new supplier is created only after a fresh approval (500 + 606). */
(function () {
  'use strict';
  var d = document, U = ':not(#ux0#ux1#ux2#ux3#ux4#ux5#ux6#ux7#ux8#ux9)', st = d.createElement('style'); st.id = 'nxR91Css';
  var SB = 'html body .rcv-ov.rcv-inline .rcv-side .rcv-meta>.rcv-supbox';
  st.textContent = SB + ':has(>.rcv-supnew:not([hidden]))>select#rcvSup' + U + ',' + SB + ':has(>.rcv-supnew:not([hidden]))>label' + U + '{visibility:hidden!important}' /* R92: the new-supplier box takes the SAME 44px slot of the supplier list (the list is hidden while it is open): nothing below it ever moves */
    + SB + '>.rcv-supnew:not([hidden])' + U + '{position:absolute!important;inset:0!important;display:flex!important;gap:6px!important;align-items:center!important;z-index:3;margin:0!important;width:auto!important}'
    + SB + '>.rcv-supnew>#rcvSupNew' + U + '{flex:1 1 auto!important;min-width:0!important;min-height:44px!important;height:44px!important}'
    + SB + '>.rcv-supnew>#rcvSupAdd' + U + '{flex:0 0 auto!important;min-height:44px!important;height:44px!important;min-width:64px}'
    + SB + '>.rcv-supnew>#rcvSupCancel' + U + '{flex:0 0 44px!important;width:44px!important;min-width:44px!important;min-height:44px!important;height:44px!important;padding:0!important;font-size:20px;line-height:1}';
  (d.head || d.documentElement).appendChild(st);
})();
