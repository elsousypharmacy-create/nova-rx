/* NOVA Rx — OWNER-CONTROLS (R31, lazy). What the pharmacy owner asked of the sale screen:
   1 big discounts need a manager (same «موافقة المدير» dialog as the credit limit / void), and every discount shows on the invoice;
   2 more than 100 of one item needs an explicit confirmation window;
   3 stock + expiry on the search rows (near expiry marked, expired not sellable, unknown shown calmly once);
   4 credit limit next to the customer's debt, no credit without a limit unless a manager approves;
   5 the customer's new debt after a credit sale (card + receipt);
   6 an activity log (deleted line / cleared invoice / deleted held invoice / void / return / re-printed receipt);
   7 the cashier's name in the header, on the receipt and on every invoice row;
   9 every re-opened receipt is logged and marked «نسخة معاد طباعتها».
   The gates are called by app/120 (window.__nxG, fail CLOSED when this file did not load). Vanilla JS, no template literals. */
(function () {
  'use strict';
  if (window.__nx606) return; window.__nx606 = 1; // app/600 and the lazy loader can both inject this file: run it once
  var w = window, d = document;
  function $(id) { return d.getElementById(id); }
  function en() { try { return localStorage.getItem('nova-rx-language') === 'en'; } catch (e) { return false; } }
  function T(a, e) { return en() ? e : a; }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]; }); }
  function r2(n) { return Math.round((Number(n) || 0) * 100) / 100; }
  function M(n) { return r2(n).toFixed(2); }
  function CUR() { return T(' ج.م', ' EGP'); }
  function J(k, def) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? def : v; } catch (e) { return def; } }
  function who() { try { return String(w.novaWho ? w.novaWho() : ''); } catch (e) { return ''; } }

  /* ---------- 6 / 9. activity log ---------- */
  var AK = 'nova-rx-activity-v1';
  var KIND = {
    line: ['حذف سطر من الفاتورة', 'Line deleted'], clear: ['مسح الفاتورة', 'Invoice cleared'], held: ['حذف فاتورة معلّقة', 'Held invoice deleted'],
    cancel: ['إلغاء فاتورة', 'Invoice voided'], 'return': ['مرتجع', 'Return'], reprint: ['إعادة طباعة إيصال', 'Receipt re-printed'],
    disc: ['موافقة على خصم كبير', 'Big discount approved'], undo: ['تراجع', 'Undo'], open: ['فتح الحسابات / الإجماليات باعتماد', 'Accounts / totals opened with approval'], credit: ['تجاوز حد ائتمان بموافقة', 'Credit limit override approved'], drv: ['عهدة الطيارين / طيار باعتماد', 'Drivers cash / driver (approved)'], limit: ['ضبط حد ائتمان باعتماد', 'Credit limit set (approved)'], qty: ['تأكيد كمية كبيرة', 'Big quantity confirmed']
  };
  function logAdd(rec) {
    try { var a = J(AK, []); if (!Array.isArray(a)) a = []; a.unshift(rec); localStorage.setItem(AK, JSON.stringify(a.slice(0, 1000))); } catch (e) { /* the log is best effort; the action itself is never blocked by it */ }
  }
  /* R33: the newest undoable action (return / held delete / line delete) stays undoable from the activity log for the rest of the shift */
  function slotSet(o) { try { var sh = J('nova-rx-shift-v1', {}); o.sh = sh && sh.openedAt || 0; o.at = Date.now(); o.by = who(); localStorage.setItem('nova-rx-last-undo-v1', JSON.stringify(o)); } catch (e) {} sched(); }
  function slotGet() { try { var o = J('nova-rx-last-undo-v1', null), sh = J('nova-rx-shift-v1', {}); return o && sh && sh.openedAt && o.sh === sh.openedAt && !(Number(sh.closedAt) >= Number(sh.openedAt)) ? o : null; } catch (e) { return null; } }
  function slotClear() { try { localStorage.removeItem('nova-rx-last-undo-v1'); } catch (e) {} sched(); }
  var PAYIDS = ['nxP_cash', 'nxP_card', 'nxP_credit', 'nxP_wallet', 'nxW_wallet', 'nxW_instapay'];
  function payNow() { var o = {}; PAYIDS.forEach(function (i) { var e = $(i); if (e && e.value) o[i] = e.value; }); return o; } // R34: the typed amounts leave with the cleared invoice and come back with it
  function payBack(o) { if (!o) return; setTimeout(function () { Object.keys(o).forEach(function (i) { var e = $(i); if (e && e.value === '') { e.value = o[i]; e.dispatchEvent(new Event('input', { bubbles: true })); } }); }, 60); }
  function record(it) { // it = [kind, data, at]
    var k = it[0], x = it[1] || {}, ref = '';
    if (k === 'held' && x.rec) { slotSet({ k: 'held', rec: x.rec, ref: String(x.r || ''), a: x.a }); delete x.rec; }
    else if (k === 'line') slotSet({ k: 'line', ref: x.n + ' ×' + x.q, a: x.a });
    else if (k === 'clear') { slotSet({ k: 'clear', ref: x.n + T(' صنف', ' items'), a: x.a, pay: payNow(), snap: x.snap }); delete x.snap; }
    else if (k === 'undo' && /مسح الفاتورة|Invoice cleared/.test(String(x.r || ''))) { var sc = slotGet(); if (sc && sc.k === 'clear') { slotClear(); payBack(sc.pay); } }
    else if (k === 'undo' && /المعلقة/.test(String(x.r || ''))) { var sg = slotGet(); if (sg && sg.k === 'held') slotClear(); }
    else if (k === 'undo' && /^اتحذف/.test(String(x.r || ''))) { var sl = slotGet(); if (sl && sl.k === 'line') slotClear(); }
    if (k === 'held' && pendingHeldAp && !x.ap) x.ap = pendingHeldAp;
    if (k === 'line') ref = x.n + ' ×' + x.q;
    else if (k === 'clear') ref = x.n + T(' صنف', ' items');
    else if (k === 'held') ref = String(x.r || '') + (x.w ? ' · ' + T('علّقها ', 'held by ') + x.w : '');
    else ref = String(x.r || '');
    logAdd({ at: new Date(it[2] || Date.now()).toISOString(), by: x.by || who(), kind: k, ref: ref, amount: x.a == null || x.a === '' || !isFinite(Number(x.a)) ? null : r2(x.a), note: x.note || '', ap: x.ap || '', unv: !!x.unv });
  }
  (function drain() { var q = w.__nxQ; w.__nxQ = { push: function (it) { try { record(it); } catch (e) {} } }; if (Array.isArray(q)) q.forEach(function (it) { try { record(it); } catch (e) {} }); })();
  w.novaActivity = { list: function () { return J(AK, []); }, add: function (k, x) { record([k, x, Date.now()]); } };

  function mgrNow() { try { var A = w.novaAuth, me = A && A.current && A.current(); return !!(me && (me.role === 'manager' || me.role === 'owner')); } catch (e) { return false; } }
  w.__nxBlind = function () { return blind(); };
  var unl = 0; // R32: an owner/manager approval opens the totals + accounts for 10 minutes (memory only: a reload or the sale screen locks them again)
  /* R42 8: one owner / manager approval is kept for the whole shift for the OWNER SCREENS only (stock, accounts, tools...): the first entry asks, the next ones open at once. The sale screen stays locked (actions there still ask), «قفل» cancels it at once, a closed shift ends it. R57: kept in sessionStorage AND localStorage (a new tab / reload / restart in the same open shift is not asked again); a new shift or «قفل» clears it. Never a secret (a name). */
  var shAp = null;
  function shiftKey() { try { var s = J('nova-rx-shift-v1', {}) || {}, cl = J('nova-rx-shift-closings-v1', []), lc = Array.isArray(cl) && cl.length ? (Number(cl[cl.length - 1].at) || 0) : 0; return s.openedAt && !(Math.max(Number(s.closedAt) || 0, lc) >= Number(s.openedAt)) ? String(s.openedAt) : ''; } catch (e) { return ''; } }
  function shOk() { var k = shiftKey(), ok; if (!shAp) { try { shAp = JSON.parse(sessionStorage.getItem('nx-shift-ap') || localStorage.getItem('nx-shift-ap') || 'null'); } catch (e) { shAp = null; } } ok = !!(k && shAp && shAp.sh === k); if (shAp && !ok) { shAp = null; try { sessionStorage.removeItem('nx-shift-ap'); localStorage.removeItem('nx-shift-ap'); } catch (e) {} } /* R58: an approval never outlives its shift — a closed shift, a new shift, or a shift we cannot prove is the same one clears it and the box asks again */ return ok; }
  function shOwnerScreen() { var b = d.body && d.body.dataset || {}; return (b.activePage || 'sale') !== 'sale' || purchOpen(); }
  function blind() { return !(mgrNow() || Date.now() < unl || (shOk() && shOwnerScreen())); }
  function ownerView() { // the log is for the pharmacy owner / manager (signed in, or an approval in the last 10 minutes)
    try { return !blind(); } catch (e) { return false; }
  }
  function fmtAt(iso) { try { return w.NovaFmt.formatDateTime(new Date(iso)); } catch (e) { return String(iso || ''); } }
  function openLog() {
    if ($('nxActLog')) return;
    var prev = d.activeElement, a = J(AK, []); if (!Array.isArray(a)) a = [];
    var ov = d.createElement('div'); ov.id = 'nxActLog'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-labelledby', 'nxActLogT'); ov.dir = en() ? 'ltr' : 'rtl';
    var rows = a.slice(0, 200).map(function (r) {
      var kk = KIND[r.kind] || [r.kind, r.kind];
      return '<tr><td><bdi>' + E(fmtAt(r.at)) + '</bdi></td><td>' + E(r.by || '—') + '</td><td>' + E(en() ? kk[1] : kk[0]) + '</td><td dir="auto">' + E(r.ref || '') + (r.ap ? '<small class="nx-al-ap">' + T('اعتمد: ', 'Approved by: ') + E(r.ap) + (r.unv ? T(' (غير متحقق منه)', ' (not verified)') : '') + '</small>' : '') + (r.note && /^(return|cancel)$/.test(r.kind) ? '<small class="nx-al-ap">' + T('السبب: ', 'Reason: ') + E(r.note) + '</small>' : '') + '</td><td>' + (r.amount == null ? '—' : '<bdi>' + M(r.amount) + CUR() + '</bdi>') + '</td></tr>';
    }).join('');
    var sg = slotGet(), ub = '', S0 = w.novaSales;
    if (sg && sg.k === 'return' && !(S0 && S0.returns && (S0.returns() || []).some(function (x) { return x.id === sg.id; }))) sg = null;
    if (sg && sg.k === 'line' && !w.__nxDel) sg = null;
    if (sg && sg.k === 'clear' && !(sg.snap && w.__nxRestoreCart)) sg = null;
    if (sg) ub = '<div class="nx-al-undo"><span>' + T('آخر عملية قابلة للتراجع: ', 'Last undoable action: ') + E((KIND[sg.k === 'return' ? 'return' : sg.k] || [sg.k, sg.k])[en() ? 1 : 0]) + ' ' + E(sg.ref || '') + (sg.a != null && isFinite(Number(sg.a)) ? ' — <bdi>' + M(sg.a) + CUR() + '</bdi>' : '') + '</span><button type="button" class="btn btn-secondary" data-al-undo>' + T('تراجع', 'Undo') + '</button></div>';
    ov.innerHTML = '<div class="nx-al-card"><h3 id="nxActLogT">' + T('سجل النشاط', 'Activity log') + '</h3><p class="nx-al-sub">' + T('مين عمل إيه وإمتى: حذف سطر، مسح فاتورة، حذف معلّقة، إلغاء، مرتجع، إعادة طباعة إيصال، وموافقات المدير.', 'Who did what and when: deleted lines, cleared invoices, deleted held invoices, voids, returns, re-printed receipts and manager approvals.') + '</p>'
      + ub + '<div class="nx-al-body">' + (a.length ? '<table><thead><tr><th>' + T('الوقت', 'Time') + '</th><th>' + T('الكاشير', 'Cashier') + '</th><th>' + T('الحركة', 'Action') + '</th><th>' + T('الصنف / الفاتورة', 'Item / invoice') + '</th><th>' + T('المبلغ', 'Amount') + '</th></tr></thead><tbody>' + rows + '</tbody></table>' : '<p class="nx-al-empty">' + T('مفيش حركات متسجلة لسه.', 'Nothing logged yet.') + '</p>') + '</div>'
      + '<button type="button" class="btn btn-secondary nx-al-x" data-al-x>' + T('إغلاق', 'Close') + '</button></div>';
    d.body.appendChild(ov);
    function close() { d.removeEventListener('keydown', onKey, true); if (ov.parentNode) ov.parentNode.removeChild(ov); try { if (prev && prev.focus) prev.focus(); } catch (e) {} }
    function onKey(e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } else if (e.key === 'Tab') { e.preventDefault(); ov.querySelector('[data-al-x]').focus(); } }
    ov.addEventListener('click', function (e) {
      if (e.target === ov || e.target.closest('[data-al-x]')) close();
      else if (e.target.closest('[data-al-undo]') && sg) {
        var rs = runUndo(sg); close(); var tt = typeof w.showToast === 'function' ? w.showToast : null;
        if (rs === 'busy') { if (tt) tt(T('فيه فاتورة شغالة دلوقتي: خلّصها أو امسحها الأول وبعدين تراجع.', 'There is an invoice in progress: finish or clear it first, then undo.')); }
        else if (rs === 'ok' && sg.k === 'clear') { if (tt) tt(T('رجعت الفاتورة بأصنافها وطريقة الدفع.', 'The invoice is back with its items and payment.')); }
        else if (rs === 'ok') openLog(); else if (tt) tt(T('تعذر التراجع.', 'Could not undo.'));
      }
    });
    d.addEventListener('keydown', onKey, true);
    ov.querySelector('[data-al-x]').focus();
  }
  function logButton() { // invoices page: one button in the left rail's action group («المزيد» / «رجوع للبيع»)
    var acts = d.querySelector('#novaPageView .nx-rail .nx-acts'); if (!acts || $('nxActLogBtn')) return;
    if (!ownerView()) return;
    var b = d.createElement('button'); b.type = 'button'; b.id = 'nxActLogBtn'; b.className = 'btn btn-secondary nx-act'; b.textContent = T('سجل النشاط', 'Activity log');
    b.addEventListener('click', openLog); acts.insertBefore(b, acts.firstChild);
  }

  /* ---------- approvals + gates (called by app/120) ---------- */
  var asking = Promise.resolve(), pendingQ = [], pendingPrev = [];
  function askQty(line, prev, rerender) {
    var pi = pendingQ.indexOf(line), good = function (v) { return v != null && Number(v) > 0 && Number(v) !== Number(line.qty) ? Number(v) : null; };
    if (pi >= 0) { if (good(prev) != null) pendingPrev[pi] = good(prev); return asking; } // one window per line (Enter + blur both reach updateLineQty; only one of them knows the real previous quantity)
    pendingQ.push(line); pendingPrev.push(good(prev));
    var run = function () {
      return new Promise(function (resolve) {
        if (!needsQtyOk(line)) { var zi = pendingQ.indexOf(line); if (zi >= 0) { pendingQ.splice(zi, 1); pendingPrev.splice(zi, 1); } resolve(true); return; }
        var prevFocus = d.activeElement, ov = d.createElement('div'); ov.id = 'nxQtyAsk'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-labelledby', 'nxQtyT'); ov.dir = en() ? 'ltr' : 'rtl';
        var tot = r2((Number(line.price) || 0) * (Number(line.qty) || 0) - (Number(line.discount) || 0)), nm = String(line.name || '');
        try { if (typeof w.dispName === 'function') nm = w.dispName(nm); } catch (e) {}
        ov.innerHTML = '<form class="nx-qa-card" novalidate><h3 id="nxQtyT">' + T('تأكيد الكمية', 'Confirm the quantity') + '</h3>'
          + '<p class="nx-qa-msg">' + T('الكمية دي أكتر من 100 وحدة للصنف الواحد. اتأكد إنها مقصودة.', 'This is more than 100 units of one item. Make sure it is intended.') + '</p>'
          + '<dl><dt>' + T('الصنف', 'Item') + '</dt><dd dir="auto">' + E(nm) + '</dd><dt>' + T('الكمية', 'Quantity') + '</dt><dd><bdi>' + E(line.qty) + '</bdi></dd><dt>' + T('الإجمالي', 'Total') + '</dt><dd><bdi>' + M(tot) + CUR() + '</bdi></dd></dl>'
          + '<div class="nx-qa-btns"><button type="submit" class="btn btn-primary" data-qa-ok>' + T('تأكيد الكمية', 'Confirm quantity') + '</button><button type="button" class="btn btn-secondary" data-qa-no>' + T('إلغاء', 'Cancel') + '</button></div></form>';
        d.body.appendChild(ov);
        var done = false;
        function fin(ok) {
          if (done) return; done = true; d.removeEventListener('keydown', onKey, true); if (ov.parentNode) ov.parentNode.removeChild(ov); var qi = pendingQ.indexOf(line), pv = qi >= 0 ? pendingPrev[qi] : null; if (qi >= 0) { pendingQ.splice(qi, 1); pendingPrev.splice(qi, 1); }
          if (ok) { line.qtyOk = Number(line.qty); record(['qty', { r: nm + ' ×' + line.qty, a: tot }, Date.now()]); }
          else if (prev != null || pv != null) { line.qty = pv != null ? pv : (Number(line.qtyOk) > 0 ? Number(line.qtyOk) : 1); try { rerender && rerender(); } catch (e) {} }
          try { if (prevFocus && prevFocus.focus) prevFocus.focus(); } catch (e) {}
          resolve(!!ok);
        }
        function onKey(e) {
          if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); fin(false); }
          else if (e.key === 'Tab') { var f = [].slice.call(ov.querySelectorAll('button')), i = f.indexOf(d.activeElement); e.preventDefault(); f[(i + (e.shiftKey ? f.length - 1 : 1)) % f.length].focus(); }
        }
        d.addEventListener('keydown', onKey, true);
        ov.querySelector('form').addEventListener('submit', function (e) { e.preventDefault(); fin(true); });
        ov.querySelector('[data-qa-no]').addEventListener('click', function () { fin(false); });
        ov.querySelector('[data-qa-no]').focus(); // a stray Enter must never confirm a 999
      });
    };
    asking = asking.then(run, run); return asking;
  }
  function needsQtyOk(l) { return Number(l.qty) > 100 && !(Number(l.qtyOk) >= Number(l.qty)); }
  function sameSale(cx) { var st = cx.st, id = st.invoiceKey; return !!id && (w.novaSales.listRO || w.novaSales.list)().some(function (x) { return x.id === id; }); }

  var G = {
    q100: function (line, prev, rerender) { if (needsQtyOk(line)) askQty(line, prev, rerender); },
    /* runs first in the confirm chain: every line over 100 must have been confirmed in the window */
    pre: async function (cx) {
      var SR = w.novaShiftReady && w.novaShiftReady(); // R32: no open shift with a real cashier name = no sale
      if (SR && !SR.ok) { cx.toast(T('افتح الوردية باسمك الأول.', 'Open the shift with your first name.'), 'error'); return false; }
      var L = cx.st.invoiceLines || [];
      for (var i = 0; i < L.length; i++) {
        if (needsQtyOk(L[i]) && !(await askQty(L[i], null, null))) { cx.toast(T('البيع ما اتمّش: الكمية محتاجة تأكيد.', 'Sale not completed: the quantity needs confirming.'), 'error'); return false; }
      }
      return true;
    },
    /* #116 credit limit: over the limit — or a customer with NO limit on record — needs a manager's account + a written reason */
    credit: async function (cx) {
      var st = cx.st, cust = st.attachedCustomer;
      if (!cust || !cust.id || !(st.invoiceLines || []).length) return true;
      var saleId = st.invoiceKey || (st.invoiceKey = w.novaStock.newKey());
      if (sameSale(cx)) return true;
      var tp = cx.tp(cx.fin().grandTotal);
      if (!tp.ok || !(tp.credit > 0)) { st.creditApproval = null; return true; }
      var CL = w.novaCreditLimit;
      if (!CL || typeof CL.check !== 'function') { if (!w.NovaCredit) return true; cx.toast(T('تعذر فحص حد الائتمان. أعد تحميل الصفحة وحاول تاني.', 'Could not check the credit limit. Reload the page and try again.'), 'error'); return false; }
      var r = CL.check(cust.id, tp.credit);
      if (r.ok) { st.creditApproval = null; return true; }
      var sig = saleId + '|' + cust.id + '|' + tp.credit;
      if (st.creditApproval && st.creditApproval.sig === sig) return true;
      var f = function (n) { return M(n) + CUR(); }, msg;
      if (r.noLimit) msg = T('العميل ده حد الائتمان بتاعه صفر (الافتراضي).\nالرصيد الحالي: ' + f(r.balance) + ' — الآجل في الفاتورة دي: ' + f(tp.credit) + ' — الرصيد بعدها: ' + f(r.after) + '.\nالآجل لعميل حده صفر لازم موافقة معتمد غير الكاشير وسبب مكتوب عشان تكمّل.',
        'This customer has the default credit limit of 0.\nCurrent balance: ' + f(r.balance) + ' — this sale on credit: ' + f(tp.credit) + ' — balance after: ' + f(r.after) + '.\nCredit for a customer with a limit of 0 needs an approver other than the cashier and a written reason.');
      else msg = T('العميل هيعدّي حد الائتمان.\nالحد: ' + f(r.limit) + ' — الرصيد الحالي: ' + f(r.balance) + ' — الآجل في الفاتورة دي: ' + f(tp.credit) + ' — الرصيد بعدها: ' + f(r.after) + '.\nلازم موافقة معتمد غير الكاشير وسبب مكتوب عشان تكمّل.',
        'This customer will exceed the credit limit.\nLimit: ' + f(r.limit) + ' — current balance: ' + f(r.balance) + ' — this sale on credit: ' + f(tp.credit) + ' — balance after: ' + f(r.after) + '.\nA manager must approve to continue.');
      var ap = await w.novaSaleApproval.request({ title: r.noLimit ? T('عميل حد ائتمانه صفر', 'Credit limit is 0') : T('تعدّي حد الائتمان', 'Credit limit exceeded'), message: msg, reason: 'credit-limit', strict: true });
      if (!ap) { cx.toast(r.noLimit ? T('البيع ما اتمّش: حد ائتمان العميل صفر.', 'Sale not completed: the customer credit limit is 0.') : T('البيع ما اتمّش: العميل عدّى حد الائتمان.', 'Sale not completed: credit limit exceeded.'), 'error'); return false; }
      st.creditApproval = { sig: sig, approvedBy: ap.approvedBy, approverId: ap.approverId, unverified: !!ap.unverified, at: ap.at, reason: String(ap.note || '') };
      record(['credit', { r: (cust.name || '') + (r.noLimit ? T(' (حد صفر)', ' (limit 0)') : ''), a: tp.credit, by: who(), ap: ap.approvedBy, unv: !!ap.unverified, note: String(ap.note || '').slice(0, 120) }, Date.now()]);
      return true;
    },
    /* #100: a manual discount above the limit (default 10 %) needs a manager unless a manager / owner is signed in — also on a device with no accounts (typed approver name, marked unverified) */
    discount: async function (cx) {
      var st = cx.st;
      if (!cx.pol.needsManager() || !(st.invoiceLines || []).length) return true;
      var saleId = st.invoiceKey || (st.invoiceKey = w.novaStock.newKey());
      if (sameSale(cx)) return true;
      var fin = cx.fin(), seg = function (l) { return (Number(l.qty) || 0) * (Number(l.price) || 0); };
      var gross = Math.round(st.invoiceLines.reduce(function (s, l) { return s + seg(l); }, 0) * 100);
      var disc = Math.round((st.invoiceLines.reduce(function (s, l) { return s + (Number(l.discount) || 0); }, 0) + (Number(fin.manualDiscount) || 0) - (Number(w.__nxPtsUsed && w.__nxPtsUsed()) || 0)) * 100); /* R37: the points are capped at 10% on their own; they are not a «manual discount» */
      var limit = cx.pol.discountLimitPct();
      if (gross <= 0 || disc <= 0 || disc * 100 <= gross * limit) { st.discountApproval = null; return true; }
      var sig = saleId + '|' + disc;
      if (st.discountApproval && st.discountApproval.sig === sig) return true;
      var pct = Math.round(disc * 1000 / gross) / 10;
      var ap = await w.novaSaleApproval.request({ title: T('خصم كبير', 'Large discount'), message: T('الخصم ' + pct + '% (' + M(disc / 100) + ' ج.م) والحد ' + limit + '%.\nلازم موافقة مدير عشان تكمّل.', 'The discount is ' + pct + '% (' + M(disc / 100) + ' EGP); the limit is ' + limit + '%.\nA manager must approve to continue.') });
      if (!ap) { cx.toast(T('البيع ما اتمّش: الخصم محتاج موافقة.', 'Sale not completed: the discount needs approval.'), 'error'); return false; }
      st.discountApproval = { sig: sig, approvedBy: ap.approvedBy, approverId: ap.approverId, unverified: !!ap.unverified, at: ap.at, pct: pct };
      record(['disc', { r: T('خصم ', 'Discount ') + pct + '%', a: disc / 100, by: who(), ap: ap.approvedBy, unv: !!ap.unverified }, Date.now()]);
      return true;
    }
  };
  w.__nxG = G;
  w.__nxK = { askAct: askAct, askOwner: askOwner, blind: blind, who: who, record: record, mgr: mgrNow, KIND: KIND, sess: function () { return { open: !blind(), left: Math.max(0, unl - Date.now()), ap: lastAp || who(), mgr: !!mgrNow(), shAp: !mgrNow() && shOk() ? shAp.ap : '' }; }, lock: function () { unl = 0; shAp = null; try { sessionStorage.removeItem('nx-shift-ap'); localStorage.removeItem('nx-shift-ap'); } catch (e) {} sched(); } }; // R36: app/607 uses the same approvals + activity log

  /* ---------- sale record: discount kind / value + the customer's new debt (stamped just before it is saved) ---------- */
  function ledger() { try { return w.NovaCredit && w.NovaCredit.createCreditLedger(localStorage, 'nova.credit'); } catch (e) { return null; } }
  function discOf(s) { // {amt, pct, kind} from a sale record (manual discount + per-line discounts)
    var ld = 0, gross = 0; (s.lines || []).forEach(function (l) { ld += Number(l.discount) || 0; gross += (Number(l.price) || 0) * (Number(l.qty) || 0); });
    var amt = r2(ld + (Number(s.discount) || 0));
    if (!(amt > 0.004)) return null;
    var eff = gross > 0 ? Math.round(amt * 1000 / gross) / 10 : 0;
    return { amt: amt, pct: s.discKind === 'pct' && Number(s.discPct) > 0 ? Number(s.discPct) : eff, kind: s.discKind || '', eff: eff };
  }
  function discText(s) { // plain text (tests / textContent); the % and the numbers sit inside left-to-right isolates so «20%» never reads «%20» in Arabic
    var x = discOf(s); if (!x) return '';
    var p = '\u2066' + (Math.round(x.pct * 10) / 10) + '%\u2069';
    return T('خصم ', 'Discount ') + (x.kind === 'amt' ? '' : p + ' · ') + '\u2066' + M(x.amt) + '\u2069' + CUR();
  }
  function enrich(rec) {
    var pi = $('inputPercentDiscount'), fi = $('inputFixedDiscount'), pc = parseFloat(pi && pi.value) || 0, fx = parseFloat(fi && fi.value) || 0;
    if (pc > 0 || fx > 0) { rec.discKind = pc > 0 && fx > 0 ? 'mix' : pc > 0 ? 'pct' : 'amt'; if (pc > 0) rec.discPct = pc; }
    if (!rec.cashier) { var n = who(); if (n) rec.cashier = n; }
    if (rec.credit > 0 && rec.customerId != null) { var l = ledger(); if (l) { try { rec.debtAfter = r2(Number(l.balance(String(rec.customerId))) + Number(rec.credit)); } catch (e) {} } }
  }
  function wrapCore() {
    var S = w.novaSales, R = w.novaReceipt, done = true;
    if (S && !S.__nx31) {
      S.__nx31 = 1;
      var add = S.add; S.add = function (rec) { try { enrich(rec); } catch (e) {} return add.apply(this, arguments); };
      var ar = S.addReturn; S.addReturn = function (sale, q, reason, extra) {
        var res = ar.apply(this, arguments);
        try { if (res && res.ok && res.ret) { record([extra && extra.kind === 'cancel' ? 'cancel' : 'return', { r: res.ret.number || sale.number, a: res.ret.amount, by: extra && extra.by, note: reason, ap: extra && extra.approvedBy }, Date.now()]); if (!(extra && extra.kind === 'cancel')) slotSet({ k: 'return', id: res.ret.id, ref: res.ret.number || sale.number, a: res.ret.amount }); } } catch (e) {}
        return res;
      };
      var rr = S.removeReturn; if (typeof rr === 'function') S.removeReturn = function (id) { // R32: an undo leaves its own opposite line in the log (the original stays)
        var g = null; try { g = (S.returns() || []).filter(function (x) { return x.id === id; })[0]; } catch (e) {}
        var res = rr.apply(this, arguments);
        try { if (res && g) { record(['undo', { r: T('تراجع عن مرتجع ', 'Return undone ') + (g.number || ''), a: g.amount, by: who() }, Date.now()]); var sr = slotGet(); if (sr && sr.k === 'return' && sr.id === id) slotClear(); } } catch (e) {}
        return res;
      };
    } else if (!S) done = false;
    if (R && !R.__nx31) {
      R.__nx31 = 1;
      var ep = R.exportPdf; if (typeof ep === 'function') R.exportPdf = function (sale, opts) { // R35: a PDF of a receipt is a copy: marked «نسخة» and logged like a re-print
        var cur = R.current && R.current(), s0 = sale || (cur && cur.sale), o = Object.assign({}, opts), res;
        if (o.copy === undefined) { o.copy = true; if (!o.copyNo) o.copyNo = (cur && cur.copyNo) || 1; }
        res = ep.call(this, s0, o);
        try { if (s0) record(['reprint', { r: s0.number + ' (PDF)', a: s0.total, by: who() }, Date.now()]); } catch (e) {}
        return res;
      };
      var ro = R.reopenSale; R.reopenSale = function (s, o) {
        // a re-opened receipt is always a copy: the core only marks it when it was already printed, so open it as a copy ourselves
        var s0 = typeof s === 'object' && s ? s : (w.novaSales.list().filter(function (x) { return x.id === s || x.number === s; })[0]), res;
        if (s0 && typeof R.open === 'function') { var op = R.open(s0, { copy: true, fromCheckout: false }); res = Object.assign({ ok: true }, op); }
        else res = ro.call(this, s, Object.assign({}, o, { copy: true }));
        try { if (res && res.ok && res.sale) record(['reprint', { r: res.sale.number, a: res.sale.total }, Date.now()]); } catch (e) {}
        return res;
      };
    } else if (!R) done = false;
    return done;
  }

  /* ---------- 3. stock + expiry on the search rows ---------- */
  function dmy(iso) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || '')); return m ? m[3] + '/' + m[2] + '/' + m[1] : ''; }
  function prodOf(barcode) { var D = w.NOVA_DEMO, P = D && D.products; if (!P) return null; for (var i = 0; i < P.length; i++) if (String(P[i].barcode) === String(barcode)) return P[i]; return null; }
  function stockInfo(p) {
    var S = w.novaStock, k = S && S.keyOf ? S.keyOf(p) : null;
    try {
      if (k && S.hasLots(k)) {
        var all = S.lots(k).filter(function (l) { return l.onHand > 0; }), ok = all.filter(function (l) { return !l.recalled && !l.expired; });
        var sum = function (a) { return a.reduce(function (s, l) { return s + l.onHand; }, 0); };
        var dated = ok.filter(function (l) { return !l.unknownExpiry; }).sort(function (a, b) { return String(a.expiry) < String(b.expiry) ? -1 : 1; });
        return { known: true, avail: sum(ok), expired: sum(all.filter(function (l) { return l.expired; })), recalled: sum(all.filter(function (l) { return l.recalled; })), exp: dated[0] ? dated[0].expiry : '', near: !!(dated[0] && dated[0].nearExpiry), days: dated[0] ? dated[0].daysLeft : null };
      }
      var v = typeof w.novaStockNow === 'function' ? w.novaStockNow(p) : p.stock;
      if (v !== null && v !== undefined && v !== '' && isFinite(Number(v))) return { known: true, avail: Number(v), expired: 0, recalled: 0, exp: '', near: false, days: null };
    } catch (e) {}
    return { known: false };
  }
  function decRows() {
    var box = $('suggestionsBox'); if (!box) return;
    [].forEach.call(box.querySelectorAll('.suggestion-item'), function (it) {
      var meta = it.querySelector('.sugg-meta'), pr = meta && meta.querySelector('.sugg-price'); if (!pr) return; // product rows only
      var tag = it.querySelector('.sugg-tag'), p = tag ? prodOf(tag.textContent.trim()) : null; if (!p) return;
      [].forEach.call(meta.querySelectorAll('.sugg-stock,.sugg-exp'), function (x) { x.style.setProperty('display', 'none', 'important'); }); // this file draws the stock + expiry
      var inf = stockInfo(p), sig = JSON.stringify(inf) + '|' + (en() ? 'e' : 'a'), cur = meta.querySelector('.nx-stk');
      if (cur && cur.getAttribute('data-sig') === sig) return;
      if (cur) cur.remove();
      it.classList.remove('nx-blocked'); if (!it.classList.contains('nx-gone')) it.removeAttribute('aria-disabled');
      if (!inf.known) return; // unknown stock: one calm line above the list (app/605), nothing on the row
      var st = 'ok', html = '';
      var blocked = inf.avail <= 0 && (inf.expired > 0 || inf.recalled > 0);
      if (blocked) { st = 'blocked'; html = '<b class="nx-stk-n">' + (inf.recalled > 0 && !inf.expired ? T('تشغيلة مسحوبة', 'Recalled') : T('منتهي الصلاحية', 'Expired')) + '</b><small>' + T('مش هيتباع', 'cannot be sold') + '</small>'; }
      else {
        html = '<b class="nx-stk-n">' + T('متوفر ', 'Available ') + E(String(Math.round(inf.avail * 100) / 100)) + '</b>';
        if (inf.exp) { st = inf.near ? 'near' : 'ok'; html += '<small class="nx-stk-e">' + (inf.near ? T('قرب الانتهاء · ', 'Near expiry · ') : T('صلاحية ', 'Exp ')) + '<bdi>' + dmy(inf.exp) + '</bdi>' + (inf.near && inf.days != null ? ' (' + inf.days + T(' يوم)', ' d)') : '') + '</small>'; }
        if (inf.expired > 0) html += '<small class="nx-stk-x">' + T('+ ' + inf.expired + ' منتهي (مش هيتباع)', '+ ' + inf.expired + ' expired (not sold)') + '</small>';
        if (inf.avail <= 0) st = 'zero';
      }
      var sp = d.createElement('span'); sp.className = 'nx-stk'; sp.setAttribute('data-s', st); sp.setAttribute('data-sig', sig); sp.innerHTML = html;
      pr.parentNode.insertBefore(sp, pr.nextSibling);
      if (blocked) { it.classList.add('nx-blocked'); it.setAttribute('aria-disabled', 'true'); }
    });
  }

  /* ---------- 4. credit limit beside the debt (customer card in the header + the customer picker) ---------- */
  function creditInfo(id) {
    var l = ledger(); if (!l || id == null) return null; var bal = 0, lim = null;
    try { bal = Number(l.balance(String(id))) || 0; } catch (e) {} try { lim = l.limitOf(String(id)); } catch (e) {}
    return { bal: bal > 0.004 ? bal : 0, lim: lim == null || !isFinite(Number(lim)) ? null : Number(lim) };
  }
  function creditText(ci) {
    if (!ci) return '';
    var f = function (n) { return M(n); };
    if (ci.lim == null) return (ci.bal ? T('عليه ' + f(ci.bal) + ' · ', 'Owes ' + f(ci.bal) + ' · ') : '') + T('حد الائتمان صفر', 'credit limit 0');
    return ci.bal ? T('عليه ' + f(ci.bal) + ' من حد ' + f(ci.lim).replace(/\.00$/, '') + CUR(), 'Owes ' + f(ci.bal) + ' of ' + f(ci.lim).replace(/\.00$/, '') + ' limit') : T('حد الائتمان ' + f(ci.lim).replace(/\.00$/, '') + CUR(), 'Credit limit ' + f(ci.lim).replace(/\.00$/, ''));
  }
  function decCustomer() {
    var c = w.novaAttachedCustomer, host = d.querySelector('#nxCustLine [data-ncc="badges"]'); if (!c || !host) return;
    var ci = creditInfo(c.id), tx = creditText(ci); if (!tx) return;
    var b = host.querySelector('.ncc-debt'); if (!b) { b = d.createElement('span'); b.className = 'ncc-b ncc-debt'; host.appendChild(b); }
    b.setAttribute('data-nx', '1'); b.classList.toggle('nx-over', !!(ci && ci.lim != null && ci.bal > ci.lim + 0.005)); b.classList.toggle('nx-nolim', ci.lim == null);
    if (b.textContent !== tx) b.textContent = tx;
  }
  function decPicker() {
    [].forEach.call(d.querySelectorAll('#uxCustPickList .ux-cpick-row[data-cid]'), function (r) {
      var ci = creditInfo(r.getAttribute('data-cid')), tx = creditText(ci), c = r.querySelector('.ux-cpick-d');
      if (!c) { c = d.createElement('span'); c.className = 'ux-cpick-d'; r.appendChild(c); }
      c.classList.toggle('nx-nolim', !!ci && ci.lim == null);
      if (c.textContent !== tx) c.textContent = tx;
    });
  }

  /* ---------- 7. the cashier's name in the header ---------- */
  function cashierName() {
    try { var me = w.novaAuth && w.novaAuth.current && w.novaAuth.current(); if (me && me.name) return String(me.name); } catch (e) {}
    var s = J('nova-rx-shift-v1', {}) || {}; return s.openedAt ? String(s.cashier || '') : '';
  }
  function decHeader() {
    var cl = $('nxCustLine'); if (!cl) return;
    var SR = w.novaShiftReady && w.novaShiftReady(), n = cashierName(), bad = !!(SR && !SR.ok);
    var tx = bad ? T('افتح الوردية باسمك الأول', 'Open the shift with your first name') : n ? T('الكاشير: ', 'Cashier: ') + n : T('افتح الوردية باسمك الأول', 'Open the shift with your first name');
    var c = $('nxCashier'); if (!c) { c = d.createElement('span'); c.id = 'nxCashier'; c.setAttribute('role', 'status'); cl.appendChild(c); }
    c.classList.toggle('nx-none', bad || !n); if (c.textContent !== tx) c.textContent = tx;
    if (bad && SR.open && c.title !== SR.name) c.title = SR.name;
  }

  /* ---------- 1 / 5 / 7. invoice list rows ---------- */
  function decInvoices() {
    var S = w.novaSales; if (!S || !S.findSale) return;
    [].forEach.call(d.querySelectorAll('#novaPageView .nova-invoice-row'), function (tr) {
      if (tr.__nx31) return; var b = tr.querySelector('[data-invoice-details]'); if (!b) return;
      var s = S.findSale(b.getAttribute('data-invoice-details')) || S.findSale((b.textContent || '').trim()); if (!s) return; tr.__nx31 = 1;
      var vt = tr.querySelector('td[data-label="القيمة"]'), dt = tr.querySelector('td[data-label="التاريخ"]'), ct = tr.querySelector('td[data-label="العميل"]');
      var dx = discText(s); if (vt && dx) { var sp = d.createElement('small'); sp.className = 'nx-dbadge'; sp.textContent = dx; vt.appendChild(sp); }
      if (dt) { var cs = d.createElement('small'); cs.className = 'nx-cashier'; cs.textContent = T('الكاشير: ', 'Cashier: ') + (s.cashier || '—'); dt.appendChild(cs); }
      if (ct && s.debtAfter != null && s.credit > 0) { var db = d.createElement('small'); db.className = 'nx-dbadge nx-debt'; db.textContent = T('دين العميل بعدها: ', 'Debt after: ') + M(s.debtAfter) + CUR(); ct.appendChild(db); }
    });
  }

  /* ---------- success card + receipt ---------- */
  function wrapDone() {
    var o = w.novaSaleDone; if (typeof o !== 'function' || o.__nx31) return typeof o === 'function';
    var f = function (s) {
      o.apply(this, arguments);
      try {
        var c = $('novaSaleDone'); if (!c || !s) return; var t = c.querySelector('.nsd-text'); if (!t) return;
        var old = t.querySelector('.nsd-x'); if (old) old.remove();
        var lines = [], dx = discText(s); if (dx) lines.push('<span class="nsd-disc">' + E(dx) + '</span>');
        if (s.credit > 0 && s.debtAfter != null) lines.push('<span class="nsd-debt">' + T('دين العميل دلوقتي: ', 'Customer debt now: ') + '<b>' + M(s.debtAfter) + CUR() + '</b></span>');
        if (s.cashier) lines.push('<span class="nsd-by">' + T('الكاشير: ', 'Cashier: ') + E(s.cashier) + '</span>');
        if (lines.length) { var x = d.createElement('span'); x.className = 'nsd-x'; x.innerHTML = lines.join(''); t.appendChild(x); }
      } catch (e) {}
    };
    f.__nx31 = 1; w.novaSaleDone = f; return true;
  }
  function decReceipt() {
    var doc = d.querySelector('#receiptSlipContent .nova-receipt-doc'); if (!doc || doc.__nx31) return; doc.__nx31 = 1;
    var rb0 = $('nxRcptRet'); if (rb0) rb0.remove();
    var s = w.novaSales && w.novaSales.findSale ? w.novaSales.findSale(doc.getAttribute('data-receipt-number')) : null; if (!s) return;
    var ft = d.querySelector('#receiptModal .modal-footer'); // R34: a re-opened receipt offers the limited return on that invoice
    if (ft && doc.getAttribute('data-is-copy') === 'true' && s.source !== 'DEMO') { var rb = d.createElement('button'); rb.type = 'button'; rb.id = 'nxRcptRet'; rb.className = 'btn btn-secondary'; rb.textContent = T('مرتجع على الفاتورة دي', 'Return on this invoice'); rb.onclick = function () { var c = $('btnCloseReceipt'); if (c) c.click(); openRet(s.number); }; ft.insertBefore(rb, ft.firstChild); }
    var rows = [].slice.call(doc.querySelectorAll('div')), isCopy = doc.getAttribute('data-is-copy') === 'true';
    var rowOf = function (re) { return rows.filter(function (r) { var st = r.querySelector('strong,span'); return st && re.test(st.textContent || '') && r.children.length <= 2; })[0]; };
    var dateRow = rowOf(/^\s*التاريخ/);
    if (dateRow && s.cashier) { var cr = d.createElement('div'); cr.className = 'nx-rc-by'; cr.innerHTML = '<strong>' + T('الكاشير:', 'Cashier:') + '</strong> ' + E(s.cashier); dateRow.parentNode.insertBefore(cr, dateRow.nextSibling); }
    var dx = discOf(s), dr = rowOf(/^\s*الخصم/);
    if (dx && dr) { var lb = dr.querySelector('span'); if (lb) lb.textContent = T('الخصم ', 'Discount ') + (s.discKind === 'amt' ? '' : '(' + (Math.round(dx.pct * 10) / 10) + '%)') + ':'; }
    var apr = function (lab, a) { return '<strong>' + lab + '</strong> ' + E(a.approvedBy || '—') + (a.unverified ? T(' (غير متحقق منه)', ' (not verified)') : ''); };
    if (dx && s.discountApproval && s.discountApproval.approvedBy && dr) { var ar1 = d.createElement('div'); ar1.className = 'nx-rc-ap'; ar1.innerHTML = apr(T('خصم كبير — اعتمده:', 'Large discount — approved by:'), s.discountApproval); dr.parentNode.insertBefore(ar1, dr.nextSibling); }
    if (s.creditApproval && s.creditApproval.approvedBy) { var ar2 = d.createElement('div'); ar2.className = 'nx-rc-ap'; ar2.innerHTML = apr(T('تجاوز حد الأجل — اعتمده:', 'Credit limit override — approved by:'), s.creditApproval); (dr || dateRow || doc.firstChild).parentNode.insertBefore(ar2, (dr || dateRow || doc.firstChild).nextSibling); }
    var chRow = rowOf(/^\s*الباقي/);
    if (s.credit > 0 && s.debtAfter != null && chRow) { var dd = d.createElement('div'); dd.className = 'nx-rc-debt'; dd.style.cssText = 'display:flex;justify-content:space-between;font-weight:700'; dd.innerHTML = '<span>' + (isCopy ? T('دين العميل وقت الفاتورة:', 'Customer debt at the time:') : T('دين العميل دلوقتي:', 'Customer debt now:')) + '</span><span dir="rtl">' + M(s.debtAfter) + CUR() + '</span>'; chRow.parentNode.insertBefore(dd, chRow.nextSibling); }
    var bn = doc.querySelector('.nova-receipt-copy'); if (bn) bn.textContent = T('نسخة معاد طباعتها — COPY', 'Re-printed copy — COPY') + (/#\s*\d+/.test(bn.textContent) ? ' ' + /#\s*\d+/.exec(bn.textContent)[0] : '');
  }

  /* ---------- R32 2. totals, expected cash and accounts are for the owner / manager ---------- */
  var gating = 0;
  function askOwner(what, entry) { // what = [ar, en]; resolves true when an owner / manager (or someone typed as one on a device without accounts) approved
    if (!blind()) return Promise.resolve(true);
    if (entry && shOk()) { record(['open', { r: T(what[0], what[1]), by: who(), ap: shAp.ap, note: T('داخل الوردية', 'same shift') }, Date.now()]); return Promise.resolve(true); } /* R42 8: entering an owner screen again in the same shift */
    if (!w.novaSaleApproval) return Promise.resolve(false);
    return w.novaSaleApproval.request({ title: T('اعتماد صاحب / مدير', 'Owner / manager approval'), message: T('«' + what[0] + '» للمالك أو المدير بس.\nالمعتمد لازم يكون شخص غير الكاشير الحالي.', '«' + what[1] + '» is for the owner / manager only.\nThe approver must be someone other than the current cashier.'), reason: 'owner-view' }).then(function (ap) {
      if (!ap) return false;
      unl = Date.now() + 10 * 60 * 1000; lastAp = ap.approvedBy;
      if (shiftKey()) { shAp = { sh: shiftKey(), ap: ap.approvedBy }; try { sessionStorage.setItem('nx-shift-ap', JSON.stringify(shAp)); localStorage.setItem('nx-shift-ap', JSON.stringify(shAp)); } catch (e) {} }
      record(['open', { r: T(what[0], what[1]), by: who(), ap: ap.approvedBy, unv: !!ap.unverified }, Date.now()]);
      sched(); return true;
    });
  }
  /* R33: every owner-only screen (accounts, staff sales, invoices list, stock, purchases / receiving, tools) sits behind the same approval.
     A click on its door is caught BEFORE the app opens it (nothing is drawn); any other way in (reload on that page, a shortcut) is sent back to the sale screen at once and asked. */
  var LB = { reports: ['الحسابات', 'Accounts'], products: ['المخزون', 'Stock'], receiving: ['استلام الطلبيات', 'Receiving'], tools: ['الأدوات', 'Tools'], invoices: ['قائمة الفواتير', 'Invoices list'], staff: ['الحضور ومبيعات الموظفين', 'Staff sales'], purch: ['الطلبيات', 'Purchases'], settings: ['الإعدادات', 'Settings'], customers: ['العملاء والمديونيات', 'Customers & debts'], backup: ['النسخة الاحتياطية / التصدير', 'Backup / export'], inbox: ['واتساب (الربط والإعدادات والمحادثات)', 'WhatsApp (link, settings, chats)'], drv: ['العهدة مع الطيارين وإدارة الطيارين', 'Drivers cash and management'] };
  function labelOf(pg, nv) { if (pg === 'reports') return nv === 'shift' ? null : (/Staff/i.test(nv) ? LB.staff : LB.reports); return LB[pg] && pg !== 'staff' && pg !== 'purch' ? LB[pg] : null; }
  function purchOpen() { try { return !!(w.novaPurShell && w.novaPurShell.isOpen && w.novaPurShell.isOpen()); } catch (e) { return false; } }
  var byp = 0;
  w.addEventListener('click', function (e) {
    if (byp || !blind()) return;
    var th = e.target && e.target.closest && e.target.closest('[data-held-delete],[data-rail-delete]'); if (th) { e.preventDefault(); e.stopImmediatePropagation(); heldAsk(th); return; }
    var t = e.target && e.target.closest && e.target.closest('[data-page],[data-tool-go],[data-shift-back],#nxInvBtn,#novaPurchasesNav,#nxAbBackup,#nxAbExport,#novaWaBtn,#novaInboxTab,#novaWaNavTab'); if (!t || t.getAttribute('aria-disabled') === 'true') return;
    var lb = /^(novaWaBtn|novaInboxTab|novaWaNavTab)$/.test(t.id) ? LB.inbox : /^nxAb/.test(t.id) ? LB.backup : t.id === 'novaPurchasesNav' ? LB.purch : t.id === 'nxInvBtn' ? LB.invoices : t.hasAttribute('data-shift-back') ? LB.reports : t.hasAttribute('data-tool-go') ? (/Staff/i.test(t.getAttribute('data-tool-go')) ? LB.staff : LB.tools) : (t.getAttribute('data-page') === 'shift' ? null : labelOf(t.getAttribute('data-page'), ''));
    if (!lb) return;
    e.preventDefault(); e.stopImmediatePropagation();
    if (gating) return; gating = 1;
    askOwner(lb, 1).then(function (ok) { gating = 0; if (ok) { byp = 1; try { t.click(); } finally { byp = 0; } } });
  }, true);
  function gatePage() {
    if (w.novaPurShell && !w.novaPurShell.__nx33) { w.novaPurShell.__nx33 = 1; var po = w.novaPurShell.open; w.novaPurShell.open = function (h) { var me = this, a = arguments; if (!blind()) return po.apply(me, a); askOwner(LB.purch).then(function (ok) { if (ok) po.apply(me, a); }); }; }
    var b = d.body && d.body.dataset || {}, pg = b.activePage || 'sale', nv = b.novaView || '';
    if (pg === 'sale' && !purchOpen() && unl && !mgrNow()) unl = 0; // back on the sale screen = locked again
    var bl = blind(); d.documentElement.classList.toggle('nx-blind', bl);
    var lb = purchOpen() ? LB.purch : labelOf(pg, nv);
    if (lb && bl && !gating) { // not opened by a click we could catch (reload on the page, shortcut): back to the sale screen now, then ask
      gating = 1; d.documentElement.classList.add('nx-gating');
      if (purchOpen()) { try { w.novaPurShell.close(); } catch (e) {} } else if (w.novaSwitchPage) w.novaSwitchPage('sale');
      askOwner(lb, 1).then(function (ok) { gating = 0; d.documentElement.classList.remove('nx-gating'); if (ok) { if (lb === LB.purch) { var pn = $('novaPurchasesNav'); if (pn) { byp = 1; try { pn.click(); } finally { byp = 0; } } } else if (w.novaSwitchPage) w.novaSwitchPage(pg, nv); } else sched(); });
    }
    // the shift page: totals are hidden by CSS; one line in their place offers the approval
    var body = $('novaShiftOpenBody'), su = $('nxShiftUnlock');
    if (body && bl && !su) {
      su = d.createElement('div'); su.id = 'nxShiftUnlock'; su.className = 'nx-su';
      su.innerHTML = '<span>' + T('إجماليات الوردية والكاش المتوقع مخفيين عن الكاشير: بيظهروا لصاحب/مدير بعد الاعتماد.', 'Shift totals and expected cash are hidden from the cashier: the owner / manager sees them after approving.') + '</span><button type="button" class="btn btn-secondary">' + T('اعتماد صاحب / مدير', 'Owner / manager approval') + '</button>';
      su.querySelector('button').addEventListener('click', function () { askOwner([ 'إجماليات الوردية', 'Shift totals' ]); });
      var lb = body.querySelector('label[for="novaShiftCount"]'); body.insertBefore(su, lb || null);
    } else if (su && !bl) su.remove();
    var no = w.__novaShiftNoteOk; // blind close: the cashier is not told the difference, so a «difference note required» block would leak it
    if (bl && typeof no === 'function' && !no.__nx32) { var f = function () { return true; }; f.__nx32 = 1; f.__o = no; w.__novaShiftNoteOk = f; }
    else if (!bl && typeof no === 'function' && no.__nx32) w.__novaShiftNoteOk = no.__o;
    var sm = $('novaShiftSummary'); // after a blind close the summary shows the count, never expected / difference
    if (sm && bl) {
      [].forEach.call(sm.children, function (r) { var s1 = r.querySelector && r.querySelector('span'); if (s1 && /المتوقع|الفرق|التقفيل السابق|Expected|Difference|Previous/.test(s1.textContent)) r.classList.add('nx-blindhide'); });
      if (!sm.querySelector('.nx-sm-note')) { var nt = d.createElement('div'); nt.className = 'nx-sm-note'; nt.textContent = T('الفرق بيظهر لصاحب أو مدير بعد الاعتماد.', 'The difference is shown to the owner / manager after approval.'); sm.insertBefore(nt, sm.children[1] || null); }
    } else if (sm) [].forEach.call(sm.querySelectorAll('.nx-blindhide'), function (r) { r.classList.remove('nx-blindhide'); });
  }

  /* ---------- R34 3. limited return for the cashier: by invoice number, written reason, same payment method, no list and no totals ---------- */
  var MN = { cash: ['نقدًا', 'cash'], card: ['كارت', 'card'], credit: ['خصم من الآجل', 'credit'], wallet: ['محفظة', 'wallet'], instapay: ['إنستاباي', 'InstaPay'], fawry: ['فوري', 'Fawry'], mixed: ['مختلط', 'mixed'] };
  function mn(m) { var x = MN[m] || [m || '', m || '']; return x[en() ? 1 : 0]; }
  function payOf(s) { var ts = Array.isArray(s.tenders) ? s.tenders.filter(function (t) { return t && t.method; }) : []; return ts.length ? ts.map(function (t) { return mn(t.method) + ' ' + M(t.amount); }).join(' + ') : mn(s.payment || 'cash'); }
  function digs(x) { return String(x || '').replace(/\D/g, '').replace(/^0+/, ''); }
  function findInv(q) {
    var S = w.novaSales; q = String(q || '').trim(); if (!S || !q) return null;
    var s = null; try { s = S.findSale(q); } catch (e) {}
    if (!s) { var dg = digs(q), L = S.list() || []; if (dg) for (var i = 0; i < L.length; i++) if (digs(L[i].number) === dg) { s = L[i]; break; } }
    return s && s.source !== 'DEMO' ? s : null;
  }
  function lastNum() { try { var L = (w.novaSales.list() || []).filter(function (x) { return x.source !== 'DEMO'; }), b = null; L.forEach(function (x) { if (!b || String(x.at || x.createdAt || '') >= String(b.at || b.createdAt || '')) b = x; }); return b ? b.number : ''; } catch (e) { return ''; } }
  function retToast(ret) {
    var S = w.novaSales, old = $('novaRetToast'); if (old) old.remove();
    var h = d.createElement('div'); h.id = 'novaRetToast'; h.className = 'nx-rt'; h.setAttribute('role', 'status'); h.setAttribute('aria-live', 'polite'); h.dir = en() ? 'ltr' : 'rtl';
    var ts = Array.isArray(ret.tenders) ? ret.tenders : [], how = ts.length ? ts.map(function (t) { return mn(t.method) + ' ' + M(t.amount); }).join(' + ') : '';
    var tx = d.createElement('span'); tx.textContent = T('تم تسجيل مرتجع بقيمة ', 'Return recorded: ') + M(ret.amount) + CUR() + (how ? ' — ' + how : ''); h.appendChild(tx);
    var tm, kill = function () { clearTimeout(tm); if (h.parentNode) h.parentNode.removeChild(h); };
    var u = d.createElement('button'); u.type = 'button'; u.className = 'btn btn-secondary'; u.setAttribute('data-nx-ret-undo', ''); u.textContent = T('تراجع', 'Undo');
    u.onclick = function () { var ok = !!S.removeReturn(ret.id); tx.textContent = ok ? T('تم التراجع عن المرتجع', 'Return undone') : T('تعذر التراجع', 'Could not undo'); u.remove(); clearTimeout(tm); tm = setTimeout(kill, 3000); };
    h.appendChild(u); d.body.appendChild(h); tm = setTimeout(kill, 20000);
  }
  function openRet(num0) {
    if ($('nxRetBox')) return;
    var S = w.novaSales; if (!S) return;
    if (w.novaAuthUI && w.novaAuthUI.allow && !w.novaAuthUI.allow('sale.return')) return;
    var prev = d.activeElement, sale = null, busy = false, ov = d.createElement('div'); ov.id = 'nxRetBox'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-labelledby', 'nxRetT'); ov.dir = en() ? 'ltr' : 'rtl';
    ov.innerHTML = '<form class="nx-rb-card" novalidate><h3 id="nxRetT">' + T('مرتجع على فاتورة', 'Return on an invoice') + '</h3>'
      + '<p class="nx-rb-sub">' + T('اكتب رقم الفاتورة؛ المرتجع بيتردّ بنفس طريقة الدفع الأصلية ومحتاج سبب مكتوب.', 'Type the invoice number; the refund goes back by the original payment method and needs a written reason.') + '</p>'
      + '<label for="nxRetNum">' + T('رقم الفاتورة', 'Invoice number') + '</label><div class="nx-rb-find"><input id="nxRetNum" type="text" autocomplete="off" dir="ltr" inputmode="text"><button type="button" class="btn btn-secondary" id="nxRetFind">' + T('بحث', 'Find') + '</button></div>'
      + '<div id="nxRetBody"></div><div id="nxRetErr" role="alert"></div>'
      + '<div class="nx-rb-btns"><button type="button" class="btn btn-secondary" id="nxRetClose">' + T('إغلاق', 'Close') + '</button></div></form>';
    d.body.appendChild(ov);
    var num = $('nxRetNum'), body = $('nxRetBody'), err = $('nxRetErr');
    function say(m) { err.textContent = m || ''; }
    function close() { d.removeEventListener('keydown', onKey, true); if (ov.parentNode) ov.parentNode.removeChild(ov); try { if (prev && prev.focus) prev.focus(); } catch (e) {} }
    function onKey(e) {
      if ($('novaSaleApproval')) return;
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); }
      else if (e.key === 'Tab') { var f = [].slice.call(ov.querySelectorAll('input,button')).filter(function (x) { return !x.disabled && x.offsetParent !== null; }), i = f.indexOf(d.activeElement); if (!f.length) return; e.preventDefault(); f[(i + (e.shiftKey ? f.length - 1 : 1)) % f.length].focus(); }
    }
    function qtys() { var q = {}; [].forEach.call(body.querySelectorAll('input[data-i]'), function (x) { var v = Number(x.value); if (v > 0) q[x.getAttribute('data-i')] = v; }); return q; }
    function sum() {
      var sm = $('nxRetSum'); if (!sm || !sale) return; var q = S.quoteReturn(sale, qtys());
      sm.textContent = q.ok ? T('قيمة المرتجع: ', 'Refund: ') + M(q.amount) + CUR() + ' — ' + T('بنفس طريقة الدفع الأصلية (', 'by the original payment method (') + payOf(sale) + ')' : T('اختار كمية الأصناف اللي راجعة.', 'Pick the quantity of each returned item.');
    }
    function show() {
      sale = findInv(num.value); say(''); body.innerHTML = '';
      if (!sale) { say(num.value.trim() ? T('مفيش فاتورة بالرقم ده.', 'No invoice with that number.') : T('اكتب رقم الفاتورة.', 'Type the invoice number.')); return; }
      if (S.isCancelled(sale.id)) { say(T('الفاتورة دي ملغية بالفعل.', 'This invoice is already voided.')); sale = null; return; }
      var done = S.returnedQty(sale.id), rows = '', any = 0;
      sale.lines.forEach(function (l, i) { var left = l.qty - (done[i] || 0); if (left > 0) any++; rows += '<tr><td dir="auto">' + E(l.name) + '</td><td><bdi>' + E(l.qty) + '</bdi></td><td><bdi>' + E(done[i] || 0) + '</bdi></td><td><input type="number" min="0" max="' + left + '" step="1" value="0" data-i="' + i + '" aria-label="' + E(T('الكمية المرتجعة: ', 'Returned quantity: ') + l.name) + '"' + (left > 0 ? '' : ' disabled') + '></td></tr>'; });
      if (!any) { say(T('كل أصناف الفاتورة دي اترجعت قبل كده.', 'Everything on this invoice was already returned.')); sale = null; return; }
      body.innerHTML = '<p class="nx-rb-info">' + T('فاتورة ', 'Invoice ') + '<bdi>' + E(sale.number) + '</bdi> — ' + T('طريقة الدفع الأصلية: ', 'Original payment: ') + E(payOf(sale)) + '</p>'
        + '<table><thead><tr><th>' + T('الصنف', 'Item') + '</th><th>' + T('اتباع', 'Sold') + '</th><th>' + T('اترجع قبل كده', 'Returned') + '</th><th>' + T('راجع دلوقتي', 'Returning') + '</th></tr></thead><tbody>' + rows + '</tbody></table>'
        + '<label for="nxRetReason">' + T('سبب المرتجع (إجباري)', 'Reason (required)') + '</label><input id="nxRetReason" type="text" maxlength="200" autocomplete="off" dir="auto">'
        + '<div id="nxRetSum" class="nx-rb-sum" aria-live="polite"></div>'
        + '<div class="nx-rb-btns"><button type="submit" class="btn btn-primary" id="nxRetOk">' + T('تسجيل المرتجع', 'Record the return') + '</button><button type="button" class="btn btn-secondary" id="nxRetCx">' + T('إلغاء الفاتورة كاملة (باعتماد صاحب / مدير)', 'Void the whole invoice (owner / manager approval)') + '</button></div>';
      sum(); var first = body.querySelector('input[data-i]:not([disabled])'); if (first) first.focus();
    }
    function msgOf(r) { return r.error === 'reason' ? T('اكتب سبب المرتجع.', 'Type the reason.') : r.error === 'too-many' ? T('الكمية أكبر من المتبقي في الفاتورة.', 'More than what is left on the invoice.') : r.error === 'empty' ? T('اختار كمية الأصناف اللي راجعة.', 'Pick the quantity of each returned item.') : r.error === 'already-cancelled' ? T('الفاتورة دي ملغية بالفعل.', 'This invoice is already voided.') : T('تعذر تسجيل المرتجع.', 'Could not record the return.'); }
    function doReturn() {
      if (!sale || busy) return; var reason = ($('nxRetReason').value || '').trim();
      if (!reason) { say(T('اكتب سبب المرتجع.', 'Type the reason.')); $('nxRetReason').focus(); return; }
      var q = qtys(), dn = S.returnedQty(sale.id), left = sale.lines.reduce(function (t, l, i) { return t + l.qty - (dn[i] || 0) - (Number(q[i]) || 0); }, 0), qt = S.quoteReturn(sale, q);
      if (!qt.ok) { say(msgOf(qt)); return; }
      var feeOut = left === 0 && (Number(sale.deliveryFee) || 0) > 0 && !!w.__nxJobOut && w.__nxJobOut(sale); /* R37: after the order went out, its delivery fee goes back only with an owner / manager approval, and it is logged */
      var fin = function (ap) {
        busy = true; var r; try { r = S.addReturn(sale, q, reason, { by: who(), approvedBy: ap ? ap.approvedBy : '' }); } catch (e) { r = { ok: false }; } busy = false;
        if (!r || !r.ok) { say(msgOf(r || {})); return; }
        if (feeOut) record(['return', { r: T('رسم توصيل اتردّ بعد خروج الطلب — ', 'Delivery fee refunded after the order went out — ') + sale.number, a: Number(sale.deliveryFee) || 0, by: who(), ap: ap ? ap.approvedBy : (mgrNow() ? '' : lastAp) }, Date.now()]);
        close(); retToast(r.ret);
      };
      if (left === 0 && blind()) { // returning everything that is left empties the invoice = a void in money terms
        busy = true; var sl = sale;
        askAct(T('مرتجع كل الكمية الباقية', 'Return of everything that is left'), T('مرتجع كل الكمية الباقية في الفاتورة ' + sl.number + ' (' + M(qt.amount) + CUR() + ') بيصفّرها' + (feeOut ? ' وبيرجّع كمان رسم التوصيل ' + M(sl.deliveryFee) + CUR() + ' رغم إن الطلب خرج' : '') + '، فمحتاج اعتماد صاحب أو مدير غير الكاشير الحالي.', 'Returning everything left on invoice ' + sl.number + ' (' + M(qt.amount) + CUR() + ') empties it, so it needs an owner / manager other than the current cashier.'), 'return-all').then(function (ap) {
          busy = false; if (!ap) { say(T('مرتجع كل الكمية الباقية محتاج اعتماد صاحب / مدير.', 'Returning everything that is left needs owner / manager approval.')); return; } fin(ap);
        });
        return;
      }
      fin(null);
    }
    function doCancel() {
      if (!sale || busy) return; var reason = ($('nxRetReason').value || '').trim();
      if (!reason) { say(T('اكتب السبب الأول.', 'Type the reason first.')); $('nxRetReason').focus(); return; }
      if (!w.novaSaleApproval) { say(T('الإلغاء محتاج اعتماد صاحب / مدير.', 'Voiding needs owner / manager approval.')); return; }
      busy = true; var sl = sale;
      w.novaSaleApproval.request({ title: T('إلغاء فاتورة كاملة', 'Void the whole invoice'), message: T('إلغاء الفاتورة ' + sl.number + ' محتاج اعتماد صاحب أو مدير غير الكاشير الحالي.', 'Voiding invoice ' + sl.number + ' needs an owner / manager other than the current cashier.'), reason: 'cancel' }).then(function (ap) {
        busy = false; if (!ap) { say(T('اتلغى الطلب: مفيش اعتماد.', 'Not voided: no approval.')); return; }
        var r = S.cancelSale(sl, { reason: reason, role: 'manager', by: who(), approvedBy: ap.approvedBy, approverId: ap.approverId });
        if (!r || !r.ok) { say(T('تعذر إلغاء الفاتورة.', 'Could not void the invoice.')); return; }
        close(); if (typeof w.showToast === 'function') w.showToast(T('الفاتورة ' + sl.number + ' اتلغت باعتماد ' + ap.approvedBy + '.', 'Invoice ' + sl.number + ' voided, approved by ' + ap.approvedBy + '.'));
      });
    }
    ov.addEventListener('click', function (e) {
      var t = e.target; if (t === ov || t.closest('#nxRetClose')) close();
      else if (t.closest('#nxRetFind')) show();
      else if (t.closest('#nxRetCx')) doCancel();
    });
    ov.addEventListener('input', function (e) { if (e.target.matches && e.target.matches('input[data-i]')) { say(''); sum(); } else if (e.target.id === 'nxRetReason') say(''); else if (e.target === num) { sale = null; body.innerHTML = ''; say(''); } });
    ov.querySelector('form').addEventListener('submit', function (e) { e.preventDefault(); if (d.activeElement === num || !sale) show(); else doReturn(); });
    d.addEventListener('keydown', onKey, true);
    num.value = num0 != null ? String(num0) : lastNum(); if (num.value) show(); (sale ? body.querySelector('input[data-i]:not([disabled])') : num).focus(); num.select && !sale && num.select();
  }
  w.__nxRetBy = openRet;
  function retMenu() {
    var m = $('novaSaleMoreMenu'); if (!m || $('nxRetNumBtn')) return;
    var it = d.createElement('button'); it.type = 'button'; it.id = 'nxRetNumBtn'; it.className = 'nova-more-item'; it.textContent = T('مرتجع برقم فاتورة', 'Return by invoice number');
    it.addEventListener('click', function () { m.hidden = true; var b = $('btnSaleMore'); if (b) b.setAttribute('aria-expanded', 'false'); openRet(); });
    var ref = $('higMoreInvoices'); m.insertBefore(it, ref && ref.nextSibling ? ref.nextSibling : m.firstChild);
  }
  var CSS35 = '#nxUndoBar{position:fixed;left:24px;bottom:12px;width:520px;max-width:calc(100vw - 480px);z-index:900;display:flex;gap:12px;align-items:center;justify-content:space-between;padding:8px 12px;background:#14181d;color:#e7ebf0;border:1px solid #c9a54a;border-radius:12px;font-size:14px;line-height:1.5}#nxUndoBar button{min-height:44px;flex:none}'
    + 'html.nx-blind #novaDlvView .dlv-cust{display:none!important}';
  var CSS34 = '#nxRetBox{position:fixed;inset:0;z-index:100000;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:16px}'
    + '#nxRetBox .nx-rb-card{background:#1b2027;color:#e8eef3;border:1px solid #343b44;border-radius:12px;padding:18px;width:100%;max-width:560px;max-height:92vh;overflow:auto}'
    + '#nxRetBox h3{margin:0 0 8px;font-size:18px}#nxRetBox .nx-rb-sub{margin:0 0 10px;font-size:14px;line-height:1.6;color:#c6d0da}#nxRetBox label{display:block;margin:10px 0 4px;font-size:14px;color:#9eacb9}'
    + '#nxRetBox .nx-rb-find{display:flex;gap:8px}#nxRetBox input[type=text]{flex:1;min-height:44px;font-size:16px;padding:0 10px;border-radius:8px;border:1px solid #4a535e;background:#12161b;color:#e8eef3;width:100%}#nxRetBox .nx-rb-find button,#nxRetBox .nx-rb-btns button{min-height:44px;font-size:15px}'
    + '#nxRetBox table{width:100%;border-collapse:collapse;font-size:14px;margin-top:8px}#nxRetBox th,#nxRetBox td{padding:6px 8px;text-align:start;border-bottom:1px solid #343b44;vertical-align:middle}#nxRetBox th{color:#9eacb9;font-weight:600}'
    + '#nxRetBox td input[type=number]{width:80px;min-height:44px;font-size:16px;padding:0 8px;border-radius:8px;border:1px solid #4a535e;background:#12161b;color:#e8eef3}'
    + '#nxRetBox .nx-rb-info{margin:10px 0 0;font-weight:700;font-size:15px}#nxRetBox .nx-rb-sum{margin:10px 0 0;font-weight:700;color:#e9d28a;min-height:22px}#nxRetErr{color:#ff8a8f;min-height:20px;margin-top:8px;font-size:14px}'
    + '#nxRetBox .nx-rb-btns{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}#nxRetBox .nx-rb-btns button{flex:1;min-width:150px;white-space:normal;line-height:1.35;padding:6px 12px}'
    + '#novaQrErr #novaQrUse{display:block;margin-top:8px;min-height:44px}'
    + '.nx-rt{position:fixed;bottom:20px;inset-inline:0;margin:0 auto;width:fit-content;max-width:92vw;z-index:100000;background:#14181d;color:#e7ebf0;border:1px solid #c9a54a;border-radius:12px;padding:12px 16px;display:flex;gap:12px;align-items:center}.nx-rt button{min-height:44px}';

  /* ---------- R35: one-shot approvals, sale-screen undo bar, delivery / WhatsApp / credit-limit / held-delete / return-all gates ---------- */
  var lastAp = '', pendingHeldAp = '';
  function askAct(title, msg, reason) { // one approval for ONE action (does not open the owner screens for 10 minutes like askOwner)
    if (!blind()) return Promise.resolve({ approvedBy: mgrNow() ? who() : (lastAp || who()), approverId: '', local: true });
    if (!w.novaSaleApproval) return Promise.resolve(null);
    return w.novaSaleApproval.request({ title: title, message: msg, reason: reason }).then(function (ap) { if (ap) lastAp = ap.approvedBy; return ap; });
  }
  function runUndo(sg) { // 'ok' | 'busy' | 'fail': the one place that undoes the last action (activity-log bar and sale-screen bar)
    var S0 = w.novaSales, ok = false;
    try {
      if (sg.k === 'clear') {
        var ln = w.novaCartLines && w.novaCartLines(); if (ln && ln.length) return 'busy';
        if (!(sg.snap && w.__nxRestoreCart)) return 'fail';
        w.__nxClr = null; if (w.novaSwitchPage && (d.body.dataset.activePage || 'sale') !== 'sale') w.novaSwitchPage('sale');
        w.__nxRestoreCart(sg.snap); record(['undo', { r: T('تراجع عن مسح الفاتورة', 'Invoice clear undone'), a: sg.a, by: who() }, Date.now()]); ok = true;
      } else if (sg.k === 'return') ok = !!S0.removeReturn(sg.id); // the wrapper writes the opposite line
      else if (sg.k === 'held' && w.__nxHeldRestore) { ok = !!w.__nxHeldRestore(sg.rec); if (ok) { slotClear(); record(['undo', { r: 'تم حذف الفاتورة المعلقة', a: sg.rec && sg.rec.total, by: who() }, Date.now()]); } }
      else if (sg.k === 'line' && w.__nxDel) { var f = w.__nxDel; w.__nxDel = null; f.run(); ok = true; slotClear(); record(['undo', { r: f.msg, a: f.a, by: who() }, Date.now()]); }
    } catch (er) { ok = false; }
    return ok ? 'ok' : 'fail';
  }
  function undoSlot() { // this cashier's own newest undoable action, only while it can still be undone (no day totals, nothing of anybody else's)
    var sg = slotGet(); if (!sg || !/^(clear|return|held)$/.test(sg.k)) return null;
    if (sg.by && sg.by !== who()) return null;
    if (sg.k === 'return' && !(w.novaSales && (w.novaSales.returns() || []).some(function (x) { return x.id === sg.id; }))) return null;
    if (sg.k === 'clear' && !(sg.snap && w.__nxRestoreCart)) return null;
    if (sg.k === 'held' && !(sg.rec && w.__nxHeldRestore)) return null;
    return sg;
  }
  function undoBar() {
    var pg = d.body && d.body.dataset.activePage || 'sale', bar = $('nxUndoBar'), sg = pg === 'sale' && !purchOpen() ? undoSlot() : null;
    if (!sg) { if (bar) bar.remove(); return; }
    var key = sg.k + '|' + sg.at + '|' + (en() ? 'e' : 'a'); if (bar && bar.getAttribute('data-k') === key) return;
    if (!bar) {
      bar = d.createElement('div'); bar.id = 'nxUndoBar'; bar.setAttribute('role', 'status'); bar.dir = en() ? 'ltr' : 'rtl'; d.body.appendChild(bar);
      bar.addEventListener('click', function (e) {
        if (!e.target.closest('[data-nx-undo]')) return; var s2 = undoSlot(); if (!s2) { sched(); return; }
        var rs = runUndo(s2), tt = typeof w.showToast === 'function' ? w.showToast : null;
        if (tt) tt(rs === 'busy' ? T('فيه فاتورة شغالة دلوقتي: خلّصها أو امسحها الأول وبعدين تراجع.', 'There is an invoice in progress: finish or clear it first, then undo.') : rs === 'ok' ? (s2.k === 'clear' ? T('رجعت الفاتورة بأصنافها وطريقة الدفع.', 'The invoice is back with its items and payment.') : T('تم التراجع.', 'Undone.')) : T('تعذر التراجع.', 'Could not undo.'));
        sched();
      });
    }
    bar.setAttribute('data-k', key);
    bar.innerHTML = '<span>' + T('آخر عملية قابلة للتراجع: ', 'Last undoable action: ') + '<b>' + E((KIND[sg.k] || [sg.k, sg.k])[en() ? 1 : 0]) + '</b> ' + E(sg.ref || '') + (sg.a != null && isFinite(Number(sg.a)) ? ' — <bdi>' + M(sg.a) + CUR() + '</bdi>' : '') + '</span><button type="button" class="btn btn-secondary" data-nx-undo>' + T('تراجع', 'Undo') + '</button>';
  }
  /* delivery: cash with the drivers and driver management are owner-only; the cashier keeps the counts and the operational states */
  function dlvGate() {
    var v = $('novaDlvView'); if (!v || v.hidden) return;
    var bl = blind(), su = $('nxDlvUnlock');
    if (!bl) { if (su) su.remove(); return; }
    [].forEach.call(v.querySelectorAll('.dlv-cust,[data-dlv-act=settle],[data-dlv-form=settle],[data-dlv-act=add-driver],[data-dlv-form=driver],.dlv-sec-h .dlv-link'), function (e) { e.remove(); });
    [].forEach.call(v.querySelectorAll('.dlv-drv-meta span'), function (s) { if (/معاه|Holds/.test(s.textContent)) s.remove(); });
    if (!su) {
      var rail = v.querySelector('.dlv-rail'), k = rail && rail.querySelector('.dlv-kpis'); if (!rail) return;
      su = d.createElement('div'); su.id = 'nxDlvUnlock'; su.className = 'nx-su';
      su.innerHTML = '<span>' + T('العهدة مع الطيارين وإضافة الطيارين لصاحب / مدير: بتظهر بعد الاعتماد.', 'Cash with the drivers and adding drivers are for the owner / manager: shown after approval.') + '</span><button type="button" class="btn btn-secondary">' + T('اعتماد صاحب / مدير', 'Owner / manager approval') + '</button>';
      su.querySelector('button').addEventListener('click', function () { askOwner(LB.drv).then(function (ok) { if (ok && w.novaDelivery && w.novaDelivery.load) w.novaDelivery.load(); }); });
      rail.insertBefore(su, k ? k.nextSibling : rail.firstChild);
    }
  }
  d.addEventListener('submit', function (e) { // what the owner did with the drivers is logged under his approval
    var f = e.target && e.target.closest && e.target.closest('#novaDlvView [data-dlv-form]'); if (!f) return;
    var k = f.getAttribute('data-dlv-form'), nm = f.querySelector('[name=name]'), am = f.querySelector('[name=amount]');
    if (k === 'driver') record(['drv', { r: T('إضافة طيار: ', 'Driver added: ') + (nm ? nm.value.trim() : ''), by: who(), ap: mgrNow() ? '' : lastAp }, Date.now()]);
    else if (k === 'settle') record(['drv', { r: T('استلام نقدية من طيار', 'Cash received from a driver'), a: am ? Number(String(am.value).replace(',', '.')) : null, by: who(), ap: mgrNow() ? '' : lastAp }, Date.now()]);
  }, true);
  /* held-invoice delete needs the owner / manager (resume stays with the cashier) */
  var heldBusy = 0;
  function heldAsk(t) {
    if (heldBusy) return; heldBusy = 1;
    var id = t.getAttribute('data-held-delete') || t.getAttribute('data-rail-delete'), rec = null;
    try { rec = (J('nova-rx-held-invoices-v1', []) || []).filter(function (x) { return x && x.id === id; })[0]; } catch (e) {}
    var nm = rec ? String(rec.saleNumber || rec.tmp || rec.id) : '', tot = rec && rec.total != null ? M(rec.total) + CUR() : '—', by = rec && rec.by ? rec.by : '—';
    askAct(T('حذف فاتورة معلّقة', 'Delete a held invoice'), T('حذف الفاتورة المعلّقة ' + nm + '\nالمبلغ: ' + tot + ' — الكاشير: ' + by + '\nمحتاج اعتماد صاحب أو مدير غير الكاشير الحالي.', 'Delete held invoice ' + nm + '\nAmount: ' + tot + ' — cashier: ' + by + '\nNeeds an owner / manager other than the current cashier.'), 'held-delete').then(function (ap) {
      heldBusy = 0; if (!ap) return;
      pendingHeldAp = ap.approvedBy; byp = 1; try { t.click(); } finally { byp = 0; pendingHeldAp = ''; }
    });
  }
  /* credit limit: the field is locked for the cashier; setting / raising a limit needs one approval and is logged */
  var limTok = null, limAsk = 0;
  function limLock() {
    var f = $('novaQrLimit'); if (!f) return;
    if (!blind() || (limTok && Date.now() < limTok.until)) { if (f.dataset.nxLock) { f.removeAttribute('readonly'); f.removeAttribute('tabindex'); delete f.dataset.nxLock; } return; }
    if (f.dataset.nxLock) return;
    f.dataset.nxLock = '1'; f.readOnly = true; f.tabIndex = -1; f.value = ''; f.placeholder = T('الافتراضي صفر — أي حد ائتمان باعتماد صاحب', 'Default 0 — any limit needs owner approval');
  }
  function limPrompt(e) {
    var f = e.target; if (!f || f.id !== 'novaQrLimit' || !f.dataset.nxLock) return;
    e.preventDefault(); if (e.type === 'focusin') f.blur(); if (limAsk) return; limAsk = 1;
    askAct(T('حد الائتمان للعميل', 'Customer credit limit'), T('تحديد حد ائتمان للعميل محتاج اعتماد صاحب أو مدير غير الكاشير الحالي.', 'Setting a credit limit needs an owner / manager other than the current cashier.'), 'credit-limit').then(function (ap) {
      limAsk = 0; if (!ap) return; limTok = { ap: ap.approvedBy, until: Date.now() + 3 * 60 * 1000 }; limLock(); f.focus();
    });
  }
  d.addEventListener('mousedown', limPrompt, true); d.addEventListener('focusin', limPrompt, true);
  function limWrap() {
    var C = w.novaCreditLimit; if (!C || C.__nx35 || typeof C.setLimit !== 'function') return;
    C.__nx35 = 1; var sl = C.setLimit;
    C.setLimit = function (id, value, by) {
      var tk = limTok && Date.now() < limTok.until ? limTok : null;
      if (blind() && !tk) throw new Error('approval');
      var res = sl.apply(this, arguments);
      try {
        var cs = J('nova-rx-demo-customers-v1', []) || [], c = cs.filter(function (x) { return String(x.id) === String(id); })[0];
        record(['limit', { r: (c ? c.name : String(id)) + ' → ' + (res == null ? T('صفر', '0') : M(res) + CUR()), a: res, by: who(), ap: tk ? tk.ap : (mgrNow() ? '' : lastAp) }, Date.now()]);
      } catch (e) {}
      if (tk) limTok = null;
      return res;
    };
  }

  /* ---------- R32 3. preview-only test data: one product per stock state (never on the real pharmacy link) ---------- */
  function seedPreview() {
    if (!/nova-rx-fb1218/.test(location.hostname)) return true;
    var C = w.novaCatalogApi, S = w.novaStock; if (!C || !C.addItem || !S || !S.addLot || !S.keyOf || !w.NOVA_DEMO || !w.NOVA_DEMO.products) return false;
    var day = function (n) { return new Date(Date.now() + n * 864e5).toISOString().slice(0, 10); };
    [['6229900320001', '[تجريبي] متوفر بصلاحية بعيدة', 20, 'LA', 400, 50], ['6229900320002', '[تجريبي] قرب الانتهاء', 30, 'LB', 30, 20], ['6229900320003', '[تجريبي] منتهي الصلاحية', 40, 'LC', -20, 10], ['6229900320004', '[تجريبي] مخزون غير مؤكد', 50, '', 0, 0]].forEach(function (x) {
      var p = prodOf(x[0]); if (!p) { try { p = C.addItem({ name: x[1], barcode: x[0], price: x[2], pack: 'علبة' }).item; } catch (e) { return; } }
      if (!p || !x[3]) return; var k = S.keyOf(p); if (!S.hasLots(k)) S.addLot({ key: k, name: p.name, lot: x[3], expiry: day(x[4]), qty: x[5], cost: 5 });
    });
    return true;
  }
  (function seedLoop() { var n = 0, iv = setInterval(function () { var ok = false; try { ok = seedPreview(); } catch (e) { ok = false; } if (ok || ++n > 40) clearInterval(iv); }, 1500); })();

  /* ---------- one debounced pass over the screen ---------- */
  var pend = 0, wrapped = false, lastSR = null;
  function pass() {
    pend = 0;
    try { if (!wrapped) wrapped = wrapCore() && wrapDone(); } catch (e) {}
    try { wrapDone(); decRows(); decCustomer(); decPicker(); decHeader(); decInvoices(); decReceipt(); logButton(); retMenu(); undoBar(); dlvGate(); limLock(); limWrap(); gatePage(); var sr = w.novaShiftReady && w.novaShiftReady(), sk = sr ? sr.ok + '|' + sr.name : ''; if (sk !== lastSR) { lastSR = sk; if (w.__nxPaintGo) w.__nxPaintGo(); } } catch (e) { /* decoration must never break the sale screen */ }
  }
  function sched() { if (!pend) pend = requestAnimationFrame(pass); }
  function boot() {
    pass();
    new MutationObserver(sched).observe(d.body, { childList: true, subtree: true });
    w.addEventListener('storage', sched);
    setInterval(sched, 2500); // the shift / ledger can change without any DOM change in this tab
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', boot); else boot();

  /* ---------- styles ---------- */
  var css = ''
    + 'html.nx-blind [data-shift-sale],html.nx-blind [data-shift-row],html.nx-blind #novaShiftExpected,html.nx-blind #novaShiftFormula,html.nx-blind #novaShiftDiff,html.nx-blind #novaShiftLast,html.nx-blind #novaShiftNoteReq,html.nx-blind #novaShiftNoteErr,html.nx-blind #novaShiftPrint,html.nx-blind #novaShiftPrintAfter,html.nx-blind #novaDayReportModal,html.nx-blind .nx-sum .row.sh-o + .row.sh-o,html.nx-blind .nx-blindhide{display:none!important}'
    + 'html.nx-gating #novaPageView{display:none!important}'
    + '.nx-su{display:flex;flex-direction:column;gap:8px;padding:10px 12px;margin:6px 0 10px;border:1px dashed #9aa5b1;border-radius:10px;background:#f6f8fa;color:#1f2937;font-size:14px;line-height:1.5}'
    + '.nx-su button{align-self:flex-start;min-height:44px}'
    + '.nx-sm-note{padding:6px 0;color:#374151;font-size:14px}'
    + '.nx-al-ap{display:block;color:#7a4b00;font-size:12.5px;font-weight:600}'
    + '.nx-rc-ap{font-size:12px;font-weight:600}'
    + '.nx-miss{color:#8f1d1d;font-weight:700;font-size:12.5px}'
    + '#nxCustLine{position:relative}'
    + '#nxCashier{position:absolute;inset-inline-start:50%;top:50%;transform:translate(-50%,-50%);font:600 14px/1.2 Cairo,sans-serif;color:#1f2937;background:#eef2f7;border-radius:999px;padding:4px 12px;pointer-events:none;white-space:nowrap;max-width:30%;overflow:hidden;text-overflow:ellipsis}'
    + '#nxCashier.nx-none{background:#fdecec;color:#7a1f1f}'
    + 'html[dir=rtl] #nxCashier{transform:translate(50%,-50%)}'
    + '#nxCustLine .ncc-debt.nx-over{background:#fde2e2!important;color:#8f1d1d!important;font-weight:700}'
    + '#nxCustLine .ncc-debt.nx-nolim{background:#fff4d6!important;color:#6b4a00!important}'
    + '.ux-cpick-d.nx-nolim{background:#fff4d6!important;color:#6b4a00!important}'
    + '.suggestion-item .nx-stk{display:flex;flex-direction:column;align-items:flex-end;gap:1px;line-height:1.25;margin-top:2px}'
    + '.suggestion-item .nx-stk b{font-size:14px;font-weight:700;color:#14532d}'
    + '.suggestion-item .nx-stk small{font-size:12.5px;color:#374151}'
    + '.suggestion-item .nx-stk[data-s=near] .nx-stk-e{color:#8a4b00;background:#fff1cc;border-radius:6px;padding:0 6px;font-weight:700}'
    + '.suggestion-item .nx-stk[data-s=zero] b{color:#7a1f1f}'
    + '.suggestion-item .nx-stk .nx-stk-x{color:#8f1d1d}'
    + '.suggestion-item .nx-stk[data-s=blocked] b{color:#fff;background:#b42318;border-radius:6px;padding:1px 8px}'
    + '.suggestion-item.nx-blocked{opacity:.62;cursor:not-allowed}'
    + '.nx-dbadge{display:block;font-size:12.5px;font-weight:700;color:#8a4b00;line-height:1.3;white-space:normal!important;overflow:visible!important;text-overflow:clip!important;max-width:none!important}'
    + '.nx-dbadge.nx-debt{color:#8f1d1d}'
    + '.nx-cashier{display:block;font-size:12.5px;color:#374151;line-height:1.3;white-space:normal!important;overflow:visible!important;text-overflow:clip!important}'
    + '#novaSaleDone .nsd-x{display:flex;flex-direction:column;gap:1px;margin-top:2px;font-size:13px;line-height:1.3}'
    + '#novaSaleDone .nsd-disc{font-weight:700;color:#8a4b00}#novaSaleDone .nsd-debt b{font-weight:800}#novaSaleDone .nsd-by{opacity:.85}'
    + '#nxQtyAsk,#nxActLog{position:fixed;inset:0;z-index:100000;background:rgba(0,0,0,.6);display:flex;align-items:center;justify-content:center;padding:16px}'
    + '#nxQtyAsk .nx-qa-card,#nxActLog .nx-al-card{background:#1b2027;color:#e8eef3;border:1px solid #343b44;border-radius:12px;padding:18px;width:100%;max-width:440px;max-height:90vh;overflow:auto}'
    + '#nxActLog .nx-al-card{max-width:860px}'
    + '#nxQtyAsk h3,#nxActLog h3{margin:0 0 8px;font-size:18px}'
    + '#nxQtyAsk .nx-qa-msg,#nxActLog .nx-al-sub{margin:0 0 10px;font-size:14px;line-height:1.6;color:#c6d0da}'
    + '#nxQtyAsk dl{display:grid;grid-template-columns:auto 1fr;gap:6px 14px;margin:0 0 14px;font-size:15px}#nxQtyAsk dt{color:#9eacb9}#nxQtyAsk dd{margin:0;font-weight:700}'
    + '#nxQtyAsk .nx-qa-btns{display:flex;gap:8px}#nxQtyAsk .nx-qa-btns button{flex:1;min-height:44px;font-size:16px}'
    + '#nxActLog table{width:100%;border-collapse:collapse;font-size:14px}#nxActLog th,#nxActLog td{padding:6px 8px;text-align:start;border-bottom:1px solid #343b44;vertical-align:top}#nxActLog th{color:#9eacb9;font-weight:600}'
    + '#nxActLog .nx-al-x{margin-top:12px;min-height:44px}'
    + '#nxActLog .nx-al-undo{display:flex;gap:12px;align-items:center;justify-content:space-between;margin:0 0 10px;padding:8px 12px;border:1px solid #c9a54a;border-radius:10px;font-size:14px}#nxActLog .nx-al-undo button{min-height:44px}';
  css += CSS34 + CSS35; var st = d.createElement('style'); st.id = 'nxOwnerCtlCss'; st.textContent = css; d.head.appendChild(st);
})();
