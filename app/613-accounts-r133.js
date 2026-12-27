/* R133 (owner «Nova» 3 of 4, Accounts): small additions that sit beside the existing accounts code.
   1. Money actions inside the accounts session show WHO approved the session — in the customer-payment window too (the supplier-payment window does it in app/550) — and the method of a customer payment reaches the activity line.
   Vanilla JS. */
(function () {
  'use strict';
  var w = window, d = document;
  if (w.parent !== w || w.__nx613) return; w.__nx613 = 1;
  var en = function () { try { return localStorage.getItem('nova-rx-language') === 'en'; } catch (e) { return false; } };
  var T = function (a, e) { return en() ? e : a; };
  var E = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  function apLine(scope) {
    var K = w.__nxK, a = null, n = '', u = false;
    try { a = K && K.apOf ? K.apOf(scope) : null; n = a && a.n; u = !!(a && a.u); if (!n && K && K.who) { n = K.who(); u = true; } } catch (e) { /* none */ }
    if (!n) return null;
    var p = d.createElement('p'); p.className = 'nx-sess-ap'; p.setAttribute('data-nx-sess-ap', '1');
    p.innerHTML = E(T('معتمد الجلسة:', 'Session approved by:')) + ' <strong dir="auto">' + E(n) + '</strong>' + (u ? ' <small>' + E(T('— غير متحقق منه (اعتماد بالاسم)', '— not verified (approved by name)')) + '</small>' : '');
    return p;
  }
  function watch() {
    var dlg = d.getElementById('novaPayDebt'); if (!dlg || dlg.querySelector('[data-nx-sess-ap]')) return;
    var h = dlg.querySelector('#novaPayTitle'), p = apLine('customers'); if (h && p) h.insertAdjacentElement('afterend', p);
  }
  try { new MutationObserver(watch).observe(d.body, { childList: true }); } catch (e) { /* no live line */ }
  /* the method chosen in the payment window, read at the moment of the press (the window is gone when the line is written) */
  function grab() { var s = d.getElementById('novaPayMethod'); if (s && s.options && s.selectedIndex >= 0) w.__nxPayMeth = s.options[s.selectedIndex].text; }
  d.addEventListener('click', function (e) { if (e.target && e.target.closest && e.target.closest('#novaPayOk')) grab(); }, true);
  d.addEventListener('keydown', function (e) { if (e.key === 'Enter' && d.getElementById('novaPayDebt')) grab(); }, true);
  (function wrapLog() {
    var U = w.novaAccUndo; if (!U || U.__nx613) { if (!U) setTimeout(wrapLog, 400); return; } U.__nx613 = 1;
    var ol = U.log; U.log = function (k, o) {
      if (k === 'cpay' && w.__nxPayMeth && o) { o = Object.assign({}, o, { chg: (o.chg || '') + T(' · الطريقة: ', ' · method: ') + w.__nxPayMeth }); w.__nxPayMeth = ''; }
      return ol.call(this, k, o);
    };
  })();

  /* 3. Voiding an invoice on a device WITHOUT accounts: the executor is the current cashier by name (never typed, never a role picked from a list that includes «owner»);
        the approver is another real name, marked «غير متحقق منه»; a role is written only when it comes from a real account (app/130 keeps the real-account branch). */
  (function () {
    var ob = w.__novaCxBody, op = w.__novaCxPayload; if (!ob || !op) return;
    var hasAcc = function () { var A = w.novaAuth; try { return !!(A && typeof A.hasAccounts === 'function' && A.hasAccounts()); } catch (e) { return false; } };
    var cashier = function () { try { return String((w.novaWho && w.novaWho()) || ''); } catch (e) { return ''; } };
    var lbl = 'display:block;margin:6px 0 4px;font-size:13px';
    w.__novaCxBody = function () {
      if (hasAcc()) return ob.apply(this, arguments);
      var cn = cashier();
      return '<p id="novaCxNoAccNote" style="font-size:13px;color:#6b4500;margin:0 0 6px">' + T('فعّل الحسابات من الإعدادات عشان الإلغاء يبقى باعتماد حقيقي', 'Enable accounts in Settings so cancellations need a real approval') + '</p>'
        + '<div id="novaCxExec" style="font-size:14px;margin-bottom:6px;color:#1f2a36"><strong>' + T('المنفّذ:', 'Executor:') + '</strong> <span class="cust-name" data-cx-by style="color:#1f2a36;font-weight:700">' + (cn ? E(cn) : T('اسم الكاشير مش متسجل', 'cashier name not set')) + '</span></div>'
        + '<label for="novaCxApprover" style="' + lbl + '">' + T('اسم المعتمد (شخص آخر)', 'Approver name (another person)') + ' — <b data-cx-unv>' + T('غير متحقق منه', 'not verified') + '</b></label><input id="novaCxApprover" maxlength="60">'
        + '<div id="novaCxErr" role="alert" style="color:#ff9b9b;font-size:13px;min-height:18px;margin:4px 0"></div>'
        + '<button type="button" id="novaCxOk" class="btn btn-secondary nova-return-btn" style="font-weight:700">' + T('تأكيد الإلغاء', 'Confirm cancellation') + '</button>';
    };
    w.__novaCxPayload = async function (box, reason, setErr) {
      if (hasAcc()) return op.apply(this, arguments);
      var by = cashier(), el = box.querySelector('#novaCxApprover'), ap = String((el && el.value) || '').trim();
      if (!by) { setErr(T('اسم الكاشير مش متسجل — افتح الوردية باسمك الأول', 'The cashier name is not set — open the shift under your name first')); return null; }
      if (!ap) { setErr(T('اكتب اسم المعتمد', 'Type the approver name')); return null; }
      if (w.novaRealName && !w.novaRealName(ap)) { setErr(T('اكتب اسم المعتمد الحقيقي (مش اسم عام) — مثال: «د. سعاد محمود»', "Type the approver's real name (not a generic label) — e.g. «Dr. Souad Mahmoud»")); return null; }
      var ka = w.novaNameKey ? w.novaNameKey(ap) : ap.toLowerCase(), kc = w.novaNameKey ? w.novaNameKey(by) : by.toLowerCase(), wa = ka.split(' '), wc = kc.split(' ');
      if (ka === kc || (wa.length === 1 && wa[0] === wc[0]) || (wc.length === 1 && wc[0] === wa[0])) { setErr(T('المعتمد لازم يكون شخص تاني غير الكاشير (' + by + ')', 'The approver must be another person than the cashier (' + by + ')')); return null; }
      return { reason: reason, by: by, approvedBy: ap, unverified: true };
    };
  })();

  /* 4. R134 (owner Nova 1): ANY export that carries cost, profit or margin asks for its OWN approval from someone other than the cashier, at the moment of the press — before any file is made. Cancelling = no file, no success line. The log keeps: the export kind, the (unverified) approver, the executor and the time. */
  var COSTRE = /ربح|تكلف|هامش|profit|cost|margin/i;
  var GATES = [
    { sel: '[data-export="stock"]', kind: 'المخزون بالتكلفة', own: 1 },
    { sel: '#novaSalesExport', kind: 'نسخة المبيعات الكاملة (JSON — فيها تكلفة التشغيلات)' },
    { sel: '[data-rep-share]', kind: null, card: function (b) { var c = b.closest('.rep-share'); return c ? c.parentNode : null; } },
    { sel: '#novaIncomeCard .ni-bar button', kind: null, card: function (b) { return b.closest('#novaIncomeCard'); } },
    { sel: '#nxxgo', kind: 'المخزون بالتكلفة (حوار المخزون)', own: 1, cond: function () { var c = d.getElementById('nxxc'); return !!(c && c.checked); } },
    { sel: '#nxfLx, #nxfLp', kind: null, card: function (b) { var dl = b.closest('[role=dialog],.nova-modal,dialog') || d.body; return [].slice.call(dl.querySelectorAll('table')).filter(function (x) { var th = x.querySelector('thead'); return th && /التاريخ/.test(th.textContent) && /بواسطة/.test(th.textContent); })[0] || null; }, kindFix: 'حركة الصنف (فيها تكلفة/ربح)' }
  ];
  var PASS = 0;
  d.addEventListener('click', function (e) {
    if (PASS || !e.target || !e.target.closest) return;
    for (var i = 0; i < GATES.length; i++) {
      var g = GATES[i], b = e.target.closest(g.sel); if (!b) continue;
      var kind = g.kind, need = true;
      if (g.cond) need = g.cond(b);
      if (g.card) { var cd = g.card(b); var tx = cd ? String(cd.textContent || '') : ''; need = COSTRE.test(tx); if (need && !kind && g.kindFix) kind = g.kindFix; if (need && !kind) { var h = cd && (cd.querySelector('.nova-panel-title,h3,h2,.rep-t')); kind = (b.getAttribute('data-rep-share') === 'pdf' ? 'PDF — ' : b.getAttribute('data-rep-share') === 'xls' ? 'Excel — ' : '') + String((h && h.textContent) || (cd && cd.id) || 'تقرير').replace(/\s+/g, ' ').trim().slice(0, 60) + ' (فيه ربح/تكلفة)'; } }
      if (!need) return;
      var K = w.__nxK; if (!K || !K.fresh) return;
      e.preventDefault(); e.stopImmediatePropagation();
      var kk = kind, gg = g, bb = b;
      K.fresh({ scope: 'reports', title: T('اعتماد جديد لتصدير فيه تكلفة أو ربح', 'New approval for an export with cost or profit'), msg: T('التصدير: ', 'Export: ') + kk + '\n' + T('لازم يعتمده شخص غير الكاشير الحالي قبل ما أي ملف ينزل.', 'Someone other than the current cashier must approve it before any file is made.') + '\n' + T('الاعتماد والتصدير بيتسجلوا في سجل النشاط باسم المعتمد (غير متحقق منه) والمنفذ والوقت. الإلغاء أو الرفض ما بيتسجلش كتصدير.', 'The approval and the export are both written to the activity log with the approver (unverified), the executor and the time. A cancel or a refusal is never logged as an export.') }).then(function (fr) {
        if (!fr) return;
        try { K.ev('expt', { item: T('اعتماد تصدير: ', 'Export approved: ') + kk, chg: T('اعتماد منفصل قبل التنزيل — الملف بيتنزل بعده', 'separate approval before the download — the file follows'), scope: 'reports', apx: fr.ap }); } catch (er0) { /* the export still runs */ }
        PASS = 1; try { bb.click(); } finally { PASS = 0; }
        if (!gg.own) { try { K.ev('expt', { item: T('تنزيل ملف: ', 'File downloaded: ') + kk, chg: T('نزل بعد اعتماد منفصل', 'downloaded after a separate approval'), scope: 'reports', apx: fr.ap }); } catch (er) { /* the file is already made */ } }
      });
      return;
    }
  }, true);

  var st = d.createElement('style'); st.id = 'nx613css';
  st.textContent = '.nx-sess-ap{margin:0 0 10px;padding:8px 12px;border:1px solid #c9a54a;border-radius:10px;background:#fff7e6;color:#5c3b00;font:700 14px/1.6 Cairo,sans-serif}.nx-sess-ap small{font-weight:600}';
  d.head.appendChild(st);
})();
