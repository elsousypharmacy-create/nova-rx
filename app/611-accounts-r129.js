/* OWNER-R129 (Nova: Accounts — «المنافس» 2 of 4). Lazy module (not counted by the size ratchet): everything the 14 items add to the Accounts screens.
   Customers: points column + detail, test customers out of the totals, merge duplicates (owner approval), follow-up list, receipt + WhatsApp after a payment,
   wallet / split payments. Suppliers: nearest due + overdue mark, human statement names. Expenses: category totals + date / monthly repeat.
   Invoices: payment filter + totals row + wide table. Money: delivery card + payment split. Summary: period comparison. Offers + points liability surface.
   app/130 calls window.__nxPost(page, view) right after it writes a page; the sections that other modules draw are found by a watcher. Vanilla JS. */
(function () {
  'use strict';
  var w = window, d = document;
  var en = function () { try { return localStorage.getItem('nova-rx-language') === 'en'; } catch (e) { return false; } };
  var T = function (a, e) { return en() ? e : a; };
  var E = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var M = function (n) { return (Number(n) || 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + (en() ? ' EGP' : ' ج.م'); };
  var r2 = function (n) { return Math.round((Number(n) || 0) * 100) / 100; };
  var $ = function (s, r) { return (r || d).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || d).querySelectorAll(s)); };
  var DAY = 864e5;
  function J(k, f) { try { var v = JSON.parse(localStorage.getItem(k) || 'null'); return v == null ? f : v; } catch (e) { return f; } }
  function custs() { return (w.NOVA_DEMO && w.NOVA_DEMO.customers) || []; }
  function ledger() { try { return w.NovaCredit ? w.NovaCredit.createCreditLedger(localStorage, 'nova.credit') : null; } catch (e) { return null; } }
  function pk(c) { var s = String(c && c.phone != null ? c.phone : '').replace(/[٠-٩]/g, function (x) { return x.charCodeAt(0) - 0x660; }).replace(/[^0-9]/g, '').replace(/^00/, ''); if (s.length >= 11 && s.indexOf('20') === 0) s = s.slice(2); return s.replace(/^0+/, ''); }
  function waNum(p) { var s = String(p || '').replace(/[^0-9]/g, '').replace(/^00/, ''); if (s.charAt(0) === '0') s = '20' + s.slice(1); else if (s.length === 10 && s.charAt(0) === '1') s = '20' + s; return s; }
  function isTestName(n) { return /test|تجريب|[اإأآ]ختبار/i.test(String(n == null ? '' : n)); }
  function isTestCust(c) { return !!c && (c.isTest === true || c.test === true || isTestName(c.name)); }
  function showTest() { try { return localStorage.getItem('novaShowTestV1') === '1'; } catch (e) { return false; } } /* the one switch the suppliers / orders / stock screens share */
  function setShowTest(on) { try { if (on) localStorage.setItem('novaShowTestV1', '1'); else localStorage.removeItem('novaShowTestV1'); } catch (e) { /* no storage */ } }
  /* app/130 redraws the open page on a storage event for the ledger keys: the one way to ask for a redraw */
  function rerender() { try { w.dispatchEvent(new StorageEvent('storage', { key: 'nova.credit' })); } catch (e) { /* the page redraws on the next visit */ } }
  function css(t) { var s = d.getElementById('nx611css'); if (!s) { s = d.createElement('style'); s.id = 'nx611css'; d.head.appendChild(s); } s.textContent += t; }
  /* the same specificity trick the other Accounts rules use */
  var U = ':not(#a#a#a)';
  function toast(t) { try { if (w.showToast) w.showToast(t); } catch (e) { /* toast only */ } }
  function btn(txt, attr, cls) { return '<button type="button" ' + (attr || '') + ' class="nx-b ' + (cls || '') + '">' + txt + '</button>'; }
  function el(tag, cls, html) { var e = d.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }

  /* ---------- points: one point = one pound; the reader is app/607's customer memory (computed from the real invoices, returns take them back) ---------- */
  var ptsMemo = { k: '', m: {} };
  function ptsOf(c) {
    var k = '';
    try { k = (w.novaSales ? w.novaSales.list().length : 0) + '|' + (w.novaSales && w.novaSales.returns ? w.novaSales.returns().length : 0) + '|' + (J('nova-rx-merge-v1', {}) ? Object.keys(J('nova-rx-merge-v1', {})).length : 0); } catch (e) { /* keep */ }
    if (ptsMemo.k !== k) ptsMemo = { k: k, m: {} };
    var id = String(c.id);
    if (ptsMemo.m[id] == null) { var v = 0; try { v = w.novaCustMemory ? (w.novaCustMemory(c).points || 0) : 0; } catch (e) { v = 0; } ptsMemo.m[id] = v; }
    return ptsMemo.m[id];
  }
  w.__nxPtsOf = ptsOf;

  /* ---------- open debts of a customer (oldest first): [{at,due,open}] — to read the AGE of a debt ---------- */
  function openDebts(id) {
    var L = ledger(); if (!L || !L.allMoves) return [];
    var mv = L.allMoves(), rv = {}, al = {};
    mv.forEach(function (m) { if (m.type === 'reversal') rv[m.target] = 1; });
    mv.forEach(function (m) { if (m.type === 'collection' && !rv[m.id]) (m.allocations || []).forEach(function (a) { al[a.chargeId] = (al[a.chargeId] || 0) + a.cents; }); });
    return mv.filter(function (m) { return String(m.customerId) === String(id) && (m.type === 'charge' || m.type === 'opening') && !rv[m.id]; })
      .map(function (m) { return { at: m.at, due: m.due, open: (m.cents - (al[m.id] || 0)) / 100 }; }).filter(function (x) { return x.open > 0.004; })
      .sort(function (a, b) { return a.due - b.due || a.at - b.at; });
  }
  function debtOf(id) { var L = ledger(); try { return L ? Number(L.balance(String(id))) || 0 : 0; } catch (e) { return 0; } }

  /* ---------- the oldest customer of a group stays (created time → id stamp → place in the list) ---------- */
  function ageKey(c, i) { var t = Number(c.createdAt || c.created || 0); if (!t) { var m = /^DEMO-(\d{12,})-/.exec(String(c.id)); if (m) t = Number(m[1]); } return t ? t : (i + 1) * 1e-6; }
  function groupOf(c) { var k = pk(c); if (!k || k.length < 9) return []; return custs().map(function (x, i) { return { c: x, i: i }; }).filter(function (o) { return pk(o.c) === k; }).sort(function (a, b) { return ageKey(a.c, a.i) - ageKey(b.c, b.i); }).map(function (o) { return o.c; }); }

  /* ================= customers page ================= */
  function postCust(view) {
    if (!view || !$('#novaRows', view) && !$('table', view)) { addFollow(view); return; }
    var tbl = $('.nova-tbl-scroll table', view) || $('table', view);
    if (tbl) {
      var hr = $('thead tr', tbl);
      if (hr && !$('.nx-pth', hr)) { var th = el('th', 'nx-pth', T('النقاط', 'Points')); th.setAttribute('scope', 'col'); var ths = hr.children; hr.insertBefore(th, ths[Math.min(3, ths.length - 1)]); }
      $$('tbody tr[data-cust-row]', tbl).forEach(fixRow);
      var tb = $('tbody', tbl);
      if (tb && !tb.__nx611) { tb.__nx611 = 1; try { new MutationObserver(function () { $$('tr[data-cust-row]', tb).forEach(fixRow); }).observe(tb, { childList: true }); } catch (e) { /* rows stay as drawn */ } }
    }
    totals(view); mergeBanner(view); addFollow(view);
  }
  function fixRow(tr) {
    if (tr.__nx611) return; tr.__nx611 = 1;
    var id = tr.getAttribute('data-cust-row'), c = custs().filter(function (x) { return String(x.id) === String(id); })[0]; if (!c) return;
    var p = ptsOf(c), td = el('td', 'nova-num nx-pts', p > 0 ? '<b>' + p + '</b><small>' + T('= ', '= ') + M(p) + '</small>' : '<span class="nx-pts0">0</span>'); td.setAttribute('data-label', T('النقاط', 'Points')); td.setAttribute('data-pts', String(p)); td.setAttribute('data-pts-val', String(p));
    var debt = $('[data-debt]', tr), at = debt ? debt.nextSibling : null;
    if (debt) tr.insertBefore(td, at); else tr.insertBefore(td, tr.lastElementChild);
    if (isTestCust(c)) { var nm = $('.nova-cust-namebox', tr); if (nm && !$('.nx-tchip', nm)) nm.appendChild(el('span', 'nx-tchip', T('اختبار — مستبعد من الإجمالي', 'test — not in totals'))); tr.setAttribute('data-test', '1'); }
    var g = groupOf(c);
    if (g.length > 1) { var acts = $('.nova-cust-acts', tr); if (acts && !$('[data-nx-merge]', acts)) { var b = el('button', 'btn btn-secondary nx-merge-btn', T('دمج', 'Merge')); b.type = 'button'; b.setAttribute('data-nx-merge', String(c.id)); b.setAttribute('aria-label', T('دمج المكرر — ', 'Merge duplicates — ') + c.name); acts.insertBefore(b, acts.firstChild); } }
  }
  /* test customers leave the totals (as the suppliers do); the rail row and the chip say so, the chip brings them back */
  function totals(view) {
    var tests = custs().filter(isTestCust), all = showTest(), dt = $('#novaDebtTotal', view), dc = $('#novaDebtorCount', view);
    w.__nxSumRows = [];
    if (!dt || !tests.length) return;
    var tv = 0, tn = 0; tests.forEach(function (c) { var b = debtOf(c.id); if (b > 0.004) { tv += b; tn++; } });
    var tot = 0, nn = 0; try { ledger().customers().forEach(function (x) { if (x.balance > 0) { tot += x.balance; nn++; } }); } catch (e) { /* totals stay as drawn */ }
    if (!all) { dt.textContent = M(r2(tot - tv)); if (dc) dc.textContent = String(Math.max(0, nn - tn)); dt.style.color = r2(tot - tv) > 0 ? '#ff8a8f' : ''; }
    w.__nxSumRows = [[all ? T('فيه اختبار — استبعاد', 'incl. test — exclude') : T('اختبار مستبعد — إظهار', 'test excluded — show'), M(tv)]];
    railRow();
  }
  /* the rail row is the switch (the rail has no room for one more chip): a real button for the keyboard, set once the rail exists */
  function railRow() { [0, 60, 250, 700].forEach(function (ms) { setTimeout(function () { var r = $$('.nx-rail .nx-sum .row').filter(function (x) { return /اختبار|test/i.test(x.firstElementChild ? x.firstElementChild.textContent : ''); })[0]; if (r && !r.hasAttribute('data-nx-testtog')) { r.setAttribute('data-nx-testtog', showTest() ? '0' : '1'); r.setAttribute('role', 'button'); r.setAttribute('tabindex', '0'); r.style.cursor = 'pointer'; r.style.minHeight = '44px'; r.title = T('اضغط لتبديل ظهور عملاء الاختبار في الإجمالي', 'Press to switch test customers in / out of the totals'); } }, ms); }); }
  d.addEventListener('keydown', function (e) { var t = e.target; if ((e.key === 'Enter' || e.key === ' ') && t && t.hasAttribute && t.hasAttribute('data-nx-testtog') && t.getAttribute('role') === 'button') { e.preventDefault(); t.click(); } }, true);
  d.addEventListener('click', function (e) {
    var t = e.target && e.target.closest && e.target.closest('[data-nx-testtog]');
    if (t) { e.preventDefault(); setShowTest(t.getAttribute('data-nx-testtog') === '1'); var f = $('#novaFilter'); rerender(); }
  }, true);

  /* ----- merge duplicates ----- */
  function mergeBanner(view) {
    var b = $('.nova-dup-in', view); if (!b || $('[data-nx-merge-all]', b)) return;
    var m = el('button', 'nx-b nx-merge-all', T('دمج', 'Merge')); m.type = 'button'; m.setAttribute('data-nx-merge-all', '1'); m.setAttribute('aria-label', T('دمج العملاء المكررين', 'Merge the duplicate customers'));
    b.insertBefore(m, b.firstChild);
  }
  function firstGroup() { var seen = {}, out = null; custs().forEach(function (c) { var k = pk(c); if (!k || k.length < 9 || out) return; seen[k] = (seen[k] || 0) + 1; if (seen[k] > 1) out = groupOf(c); }); return out; }
  function mergeDlg(group) {
    if (!group || group.length < 2) return; if ($('#novaMergeDlg')) return;
    var keep = group[0], dups = group.slice(1), opener = d.activeElement;
    var debt = 0, pts = 0; group.forEach(function (c) { debt += debtOf(c.id); pts += ptsOf(c); }); debt = r2(debt);
    var ov = el('div', '', ''); ov.id = 'novaMergeDlg'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-labelledby', 'novaMergeT'); ov.dir = 'rtl';
    ov.innerHTML = '<div class="nx-mc"><button type="button" class="nova-dlg-x" aria-label="' + T('إغلاق', 'Close') + '" data-nx-mx>✕</button><h2 id="novaMergeT">' + T('دمج عملاء مكررين', 'Merge duplicate customers') + '</h2>'
      + '<p class="nx-mm">' + T('هيفضل العميل الأقدم: ', 'The oldest stays: ') + '<b data-nx-keep>' + E(keep.name) + '</b></p><ul class="nx-ml">' + group.map(function (c, i) { return '<li' + (i ? '' : ' class="keep"') + '><span>' + E(c.name) + '</span><bdi dir="ltr">' + E(c.phone) + '</bdi><small>' + M(debtOf(c.id)) + ' · ' + ptsOf(c) + T(' نقطة', ' pts') + '</small><em>' + (i ? T('يتدمج فيه', 'merged in') : T('يفضل', 'stays')) + '</em></li>'; }).join('') + '</ul>'
      + '<p class="nx-mt" data-nx-mtot>' + T('بعد الدمج: صف واحد — الدين ', 'After: one row — debt ') + '<b>' + M(debt) + '</b> · ' + T('النقاط ', 'points ') + '<b>' + pts + '</b> (' + M(pts) + ')</p>'
      + '<p class="nx-mw">' + T('بيحتاج اعتماد مالك أو مدير. الدمج بيرحّل الدين والنقاط للعميل الأقدم ويشيل المكرر.', 'Needs owner / manager approval. The debt and the points move to the oldest customer and the duplicate is removed.') + '</p><div id="novaMergeErr" role="alert" class="nx-me"></div>'
      + '<div class="nx-ma">' + btn(T('تأكيد الدمج', 'Confirm merge'), 'data-nx-mok id="novaMergeOk"', 'nx-pri') + btn(T('إلغاء', 'Cancel'), 'data-nx-mx', '') + '</div></div>';
    d.body.appendChild(ov);
    var ok = $('#novaMergeOk', ov); try { ok.focus(); } catch (e) { /* keep */ }
    var close = function () { d.removeEventListener('keydown', key, true); ov.remove(); try { if (opener && opener.isConnected) opener.focus(); } catch (e) { /* keep */ } };
    function key(e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } else if (e.key === 'Tab') { var f = $$('button', ov).filter(function (x) { return x.getClientRects().length; }), i = f.indexOf(d.activeElement); if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && (i === f.length - 1 || i < 0)) { e.preventDefault(); f[0].focus(); } } }
    d.addEventListener('keydown', key, true);
    ov.addEventListener('click', function (e) {
      if (e.target.closest('[data-nx-mx]') || e.target === ov) { close(); return; }
      if (e.target.closest('[data-nx-mok]')) {
        var K = w.__nxK, ask = K && K.askOwner ? K.askOwner([T('دمج عملاء مكررين', 'Merge duplicate customers'), 'Merge duplicate customers'], 0, 'customers', true) : Promise.resolve(false);
        ok.disabled = true; ov.style.visibility = 'hidden'; /* the approval window sits above while it asks */
        Promise.resolve(ask).then(function (yes) {
          ov.style.visibility = ''; if (!yes) { ok.disabled = false; $('#novaMergeErr', ov).textContent = T('لازم اعتماد مالك أو مدير.', 'Owner / manager approval is needed.'); return; }
          var r = doMerge(keep, dups);
          close(); toast(T('اتدمج ', 'Merged ') + dups.length + T(' مكرر في ', ' into ') + keep.name + T(' — الدين ', ' — debt ') + M(r.debt) + T(' · النقاط ', ' · points ') + r.pts);
          try { if (w.novaAccUndo && w.novaAccUndo.log) w.novaAccUndo.log('cmerge', { item: T('دمج عملاء — ', 'Merge customers — ') + keep.name, amount: r.debt, chg: T('نقاط ', 'points ') + r.pts }); } catch (e2) { /* log only */ }
          rerender();
        });
      }
    });
  }
  /* the move: debts become new charges on the survivor (same due dates) and a closing collection on the duplicate (method «merge»); sales stay where they are and are read through the alias map */
  function doMerge(keep, dups) {
    var L = ledger(), moved = 0, ptsMoved = 0, al = J('nova-rx-merge-v1', {});
    dups.forEach(function (c) {
      var id = String(c.id); ptsMoved += ptsOf(c);
      if (L) {
        var ds = openDebts(id), n = 0;
        if (ds.length) {
          ds.forEach(function (x) { n++; L.charge({ id: 'mg-' + id + '-' + n + '-' + Date.now(), customerId: String(keep.id), amount: r2(x.open), due: x.due, at: x.at, override: true }); moved += x.open; });
          L.collect({ id: 'mg-' + id + '-' + Date.now(), customerId: id, amount: r2(ds.reduce(function (t, x) { return t + x.open; }, 0)), method: 'merge' });
        }
      }
      al[id] = String(keep.id);
    });
    try { localStorage.setItem('nova-rx-merge-v1', JSON.stringify(al)); } catch (e) { /* alias only */ }
    var list = custs(), ids = {}; dups.forEach(function (c) { ids[String(c.id)] = 1; });
    try { var raw = JSON.parse(localStorage.getItem('nova-rx-sales-v1') || '[]'), ch = 0; raw.forEach(function (x) { if (x && x.customerId != null && ids[String(x.customerId)]) { x.mergedFrom = String(x.customerId); x.customerId = String(keep.id); ch++; } }); if (ch) localStorage.setItem('nova-rx-sales-v1', JSON.stringify(raw)); } catch (e) { /* the alias map still reads them */ }
    for (var i = list.length - 1; i >= 0; i--) if (ids[String(list[i].id)]) list.splice(i, 1);
    try { localStorage.setItem('nova-rx-demo-customers-v1', JSON.stringify(list.filter(function (x) { return String(x.id).indexOf('DEMO-') === 0; }))); } catch (e) { /* keep in memory */ }
    ptsMemo.k = '';
    return { debt: r2(moved), pts: ptsMoved };
  }
  d.addEventListener('click', function (e) {
    var a = e.target && e.target.closest && e.target.closest('[data-nx-merge-all],[data-nx-merge]'); if (!a) return;
    e.preventDefault(); e.stopPropagation();
    var id = a.getAttribute('data-nx-merge'), g = id ? groupOf(custs().filter(function (c) { return String(c.id) === String(id); })[0]) : firstGroup();
    mergeDlg(g);
  }, true);

  /* ----- follow-up list: oldest × biggest first, one press = a WhatsApp reminder (it opens the composer; nothing is sent by itself) ----- */
  function followRows() {
    var now = Date.now(); return custs().filter(function (c) { return debtOf(c.id) > 0.004 && (showTest() || !isTestCust(c)); }).map(function (c) {
      var ds = openDebts(c.id), old = ds.length ? Math.min.apply(null, ds.map(function (x) { return x.at; })) : now, dd = ds.length ? Math.min.apply(null, ds.map(function (x) { return x.due; })) : now;
      var age = Math.max(0, Math.floor((now - old) / DAY)), od = Math.max(0, Math.floor((now - dd) / DAY)), bal = debtOf(c.id);
      return { c: c, age: age, over: od, bal: r2(bal), score: Math.max(1, age) * bal };
    }).sort(function (a, b) { return b.score - a.score; });
  }
  w.__nxFollow = followRows;
  function waLink(c, bal) {
    var msg = T('أهلًا ' + c.name + '، تذكير ودّي من صيدلية د. أحمد الصوصي: المتبقي عليكم ' + M(bal) + '. شكرًا لتعاملكم.', 'Hello ' + c.name + ', a friendly reminder: the remaining balance is ' + M(bal) + '. Thank you.');
    return 'https://wa.me/' + waNum(c.phone) + '?text=' + encodeURIComponent(msg);
  }
  w.__nxWaOpen = function (url) { w.__nxWaLast = url; try { w.open(url, '_blank', 'noopener'); } catch (e) { /* popup blocked */ } };
  function addFollow(view) {
    var chips = $('#novaCustChips', view); if (!chips || $('[data-nx-follow]', chips)) return;
    var n = followRows().length;
    var b = el('button', 'nova-stock-chip nx-follow-chip', T('متابعة اليوم', 'Follow up today') + ' <b>' + n + '</b>'); b.type = 'button'; b.setAttribute('data-nx-follow', '1'); chips.appendChild(b);
  }
  function followDlg() {
    if ($('#nxFollowDlg')) return; var rows = followRows(), opener = d.activeElement;
    var ov = el('div', '', ''); ov.id = 'nxFollowDlg'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-labelledby', 'nxFollowT'); ov.dir = 'rtl';
    ov.innerHTML = '<div class="nx-mc nx-fc"><button type="button" class="nova-dlg-x" aria-label="' + T('إغلاق', 'Close') + '" data-nx-fx>✕</button><h2 id="nxFollowT">' + T('متابعة اليوم', 'Follow up today') + '</h2><p class="nx-mm">' + T('مرتبة بالعمر × المبلغ — الأهم فوق. الزر بيفتح واتساب برسالة جاهزة، ومفيش إرسال تلقائي.', 'Sorted by age × amount. The button opens WhatsApp with a ready message; nothing is sent by itself.') + '</p>'
      + (rows.length ? '<div class="nx-fl" role="list">' + rows.map(function (r) { return '<div class="nx-fr" role="listitem" data-nx-fr="' + E(r.c.id) + '"><span class="nx-fn">' + E(r.c.name) + '</span><bdi dir="ltr" class="nx-fp">' + E(r.c.phone) + '</bdi><span class="nx-fa">' + r.age + T(' يوم', ' d') + (r.over ? ' · <b>' + T('متأخر ', 'late ') + r.over + '</b>' : '') + '</span><b class="nx-fb">' + M(r.bal) + '</b><button type="button" class="nx-b nx-wa" data-nx-wa="' + E(r.c.id) + '" aria-label="' + E(T('تذكير واتساب — ', 'WhatsApp reminder — ') + r.c.name) + '">' + T('تذكير واتساب', 'WhatsApp reminder') + '</button></div>'; }).join('') + '</div>' : '<p class="nx-mm">' + T('مفيش مديونيات محتاجة متابعة.', 'No debts to follow up.') + '</p>') + '</div>';
    d.body.appendChild(ov);
    var close = function () { d.removeEventListener('keydown', key, true); ov.remove(); try { if (opener && opener.isConnected) opener.focus(); } catch (e) { /* keep */ } };
    function key(e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } }
    d.addEventListener('keydown', key, true);
    ov.addEventListener('click', function (e) {
      if (e.target.closest('[data-nx-fx]') || e.target === ov) { close(); return; }
      var wa = e.target.closest('[data-nx-wa]'); if (wa) { var c = custs().filter(function (x) { return String(x.id) === wa.getAttribute('data-nx-wa'); })[0]; if (c) w.__nxWaOpen(waLink(c, debtOf(c.id))); }
    });
    var f = $('.nx-wa', ov) || $('[data-nx-fx]', ov); try { f.focus(); } catch (e) { /* keep */ }
  }
  d.addEventListener('click', function (e) { var a = e.target && e.target.closest && e.target.closest('[data-nx-follow]'); if (a) { e.preventDefault(); e.stopPropagation(); followDlg(); } }, true);

  /* ----- the customer details: the points and what they are worth ----- */
  function detailPts(dlg) {
    if (!dlg || $('[data-nx-dpts]', dlg)) return;
    var nm = $('h2', dlg), name = nm ? nm.textContent.trim() : '', c = custs().filter(function (x) { return String(x.name).trim() === name; })[0];
    var rows = $$('div', dlg).filter(function (x) { var sp = x.firstElementChild; return sp && sp.tagName === 'SPAN' && /^(المديونية|Balance due|Debt)$/.test(sp.textContent.trim()); });
    var host = rows[0]; if (!host || !c) return;
    var p = ptsOf(c), r = host.cloneNode(true); r.setAttribute('data-nx-dpts', String(p)); r.firstElementChild.textContent = T('النقاط', 'Points');
    var st = r.querySelector('strong'); if (st) { st.removeAttribute('style'); st.textContent = p + T(' نقطة', ' pts') + ' = ' + M(p); st.style.color = '#7a4fd6'; }
    host.parentNode.insertBefore(r, host.nextSibling);
  }

  /* ----- paying a debt: wallets (Vodafone Cash, InstaPay) and a split payment (cash + card + wallet) that adds up and is checked ----- */
  var PAY = { cash: 'نقدي', card: 'بطاقة', vodafone: 'فودافون كاش', instapay: 'إنستاباي', mixed: 'مقسوم' };
  function payLabel(m, parts) {
    if (m === 'mixed' && parts) return Object.keys(parts).filter(function (k) { return parts[k] > 0; }).map(function (k) { return PAY[k] + ' ' + M(parts[k]); }).join(' + ');
    return PAY[m] || m || PAY.cash;
  }
  function splitSum(ov) { var t = 0; $$('[data-nx-part]', ov).forEach(function (i) { t += Number(i.value) || 0; }); return r2(t); }
  function payDlg(ov) {
    var sel = $('#novaPayMethod', ov); if (!sel || sel.__nx611) return; sel.__nx611 = 1;
    sel.insertAdjacentHTML('beforeend', '<option value="vodafone">' + T('فودافون كاش', 'Vodafone Cash') + '</option><option value="instapay">' + T('إنستاباي', 'InstaPay') + '</option><option value="mixed">' + T('دفع مقسوم (كاش + كارت + محفظة)', 'Split (cash + card + wallet)') + '</option>');
    var box = el('div', 'nx-split'); box.hidden = true; box.setAttribute('data-nx-split', '');
    box.innerHTML = [['cash', T('كاش', 'Cash')], ['card', T('كارت', 'Card')], ['vodafone', T('فودافون كاش', 'Vodafone Cash')], ['instapay', T('إنستاباي', 'InstaPay')]].map(function (p) { return '<label><span>' + p[1] + '</span><input type="number" min="0" step="0.01" inputmode="decimal" data-nx-part="' + p[0] + '" aria-label="' + E(p[1]) + '"></label>'; }).join('') + '<div class="nx-sp-sum" role="status" aria-live="polite" data-nx-spsum></div>';
    sel.parentNode.insertBefore(box, $('#novaPayErr', ov));
    var amt = $('#novaPayAmt', ov);
    var upd = function () { var s = splitSum(ov), a = Number(amt.value) || 0, left = r2(a - s); $('[data-nx-spsum]', ov).textContent = T('موزّع ', 'Split ') + M(s) + T(' من ', ' of ') + M(a) + (Math.abs(left) < 0.005 ? ' ✓' : T(' — ', ' — ') + (left > 0 ? T('باقي ', 'left ') : T('زيادة ', 'over ')) + M(Math.abs(left))); };
    var sync = function () { var on = sel.value === 'mixed'; box.hidden = !on; ov.setAttribute('data-nx-mixed', on ? '1' : '0'); if (on) upd(); };
    sel.addEventListener('change', sync); box.addEventListener('input', upd); amt.addEventListener('input', function () { if (sel.value === 'mixed') upd(); });
  }
  /* the confirm button / Enter: a split that does not add up is stopped before the app writes anything (window capture runs before the dialog's own handlers) */
  function splitGate(e) {
    var ov = $('#novaPayDebt'); if (!ov || ov.getAttribute('data-nx-mixed') !== '1') return;
    var isClick = e.type === 'click' && e.target && e.target.closest && e.target.closest('#novaPayOk'), isKey = e.type === 'keydown' && e.key === 'Enter' && !e.repeat && !(e.target && e.target.closest && e.target.closest('button'));
    if (!isClick && !isKey) return;
    var amt = Number($('#novaPayAmt', ov).value) || 0, s = splitSum(ov), err = $('#novaPayErr', ov);
    if (Math.abs(amt - s) > 0.004 || s <= 0) { e.preventDefault(); e.stopImmediatePropagation(); if (err) err.textContent = s <= 0 ? T('اكتب مبلغ في طريقة دفع واحدة على الأقل', 'Enter an amount in at least one method') : T('مجموع الأجزاء (' + M(s) + ') لازم يساوي المبلغ (' + M(amt) + ')', 'The parts (' + M(s) + ') must equal the amount (' + M(amt) + ')'); $('#novaPayAmt', ov).setAttribute('aria-invalid', 'true'); return; }
    var parts = {}; $$('[data-nx-part]', ov).forEach(function (i) { var v = r2(Number(i.value) || 0); if (v > 0) parts[i.getAttribute('data-nx-part')] = v; }); w.__nxSplit = parts;
  }
  w.addEventListener('click', splitGate, true); w.addEventListener('keydown', splitGate, true);
  /* the ledger writes the collection; the split parts ride on that movement, and the last payment is kept for the receipt */
  (function wrapLedger() {
    var CL = w.NovaCredit; if (!CL || CL.__nx611 || !CL.createCreditLedger) return; CL.__nx611 = 1; var orig = CL.createCreditLedger;
    CL.createCreditLedger = function () {
      var L = orig.apply(this, arguments); if (!L || !L.collect || L.__nx611) return L; L.__nx611 = 1; var c0 = L.collect;
      L.collect = function (o) {
        var parts = w.__nxSplit; w.__nxSplit = null; var o2 = parts && o ? Object.assign({}, o, { method: 'mixed' }) : o, r = c0.call(this, o2);
        try {
          if (parts && r && r.id) { var raw = JSON.parse(localStorage.getItem('nova.credit') || 'null'); if (raw && raw.moves) { raw.moves.forEach(function (m) { if (m.id === r.id) m.parts = parts; }); localStorage.setItem('nova.credit', JSON.stringify(raw)); } }
          if (r && r.method !== 'merge') w.__nxLastPay = { r: r, parts: parts || null, t: Date.now() };
        } catch (e) { /* the payment is written; only the extras are skipped */ }
        return r;
      };
      return L;
    };
  })();

  /* ----- after a payment: print the receipt, or open WhatsApp with the balance left (display only — nothing is sent by itself) ----- */
  function payInfo() { var p = w.__nxLastPay; if (!p || Date.now() - p.t > 60000) return null; var c = custs().filter(function (x) { return String(x.id) === String(p.r.customerId); })[0]; return { r: p.r, parts: p.parts, c: c || { id: p.r.customerId, name: String(p.r.customerId), phone: '' } }; }
  function receiptHtml(i) {
    var pr = J('nova-rx-pharmacy-profile-v1', {}) || {}, nm = pr.name || pr.pharmacyName || T('صيدلية د. أحمد الصوصي', 'Pharmacy'), at = new Date(i.r.at || Date.now());
    return '<!doctype html><html dir="rtl" lang="ar"><meta charset="utf-8"><title>' + E(i.r.receiptNo) + '</title><style>body{font:14px/1.6 Cairo,Tahoma,sans-serif;width:280px;margin:8px auto;color:#000}h1{font-size:16px;text-align:center;margin:0}h2{font-size:13px;text-align:center;margin:2px 0 8px}table{width:100%;border-collapse:collapse}td{padding:3px 0}td:last-child{text-align:left;font-weight:700}hr{border:0;border-top:1px dashed #000;margin:6px 0}.c{text-align:center;font-size:12px}</style><body><h1>' + E(nm) + '</h1><h2>' + T('إيصال سداد مديونية', 'Debt payment receipt') + '</h2><table><tr><td>' + T('رقم الإيصال', 'Receipt') + '</td><td>' + E(i.r.receiptNo) + '</td></tr><tr><td>' + T('التاريخ', 'Date') + '</td><td>' + E(at.toLocaleDateString('en-GB') + ' ' + at.toLocaleTimeString('en-GB').slice(0, 5)) + '</td></tr><tr><td>' + T('العميل', 'Customer') + '</td><td>' + E(i.c.name) + '</td></tr><tr><td>' + T('طريقة الدفع', 'Method') + '</td><td>' + E(payLabel(i.r.method, i.parts)) + '</td></tr></table><hr><table><tr><td>' + T('المبلغ المدفوع', 'Paid') + '</td><td>' + M(i.r.amount) + '</td></tr><tr><td>' + T('المتبقي', 'Remaining') + '</td><td>' + M(i.r.balanceAfter) + '</td></tr></table><hr><p class="c">' + T('شكرًا لتعاملكم', 'Thank you') + '</p></body></html>';
  }
  w.__nxPrintHtml = function (html) {
    w.__nxLastReceiptHtml = html;
    try { var f = d.createElement('iframe'); f.setAttribute('aria-hidden', 'true'); f.style.cssText = 'position:fixed;width:0;height:0;border:0;right:0;bottom:0'; d.body.appendChild(f); f.srcdoc = html; f.onload = function () { try { f.contentWindow.focus(); f.contentWindow.print(); w.__nxPrinted = (w.__nxPrinted || 0) + 1; } catch (e) { /* no printer here */ } setTimeout(function () { f.remove(); }, 4000); }; } catch (e) { /* print only */ }
  };
  function payWa(i) { return 'https://wa.me/' + waNum(i.c.phone) + '?text=' + encodeURIComponent(T('أهلًا ' + i.c.name + '، تم استلام ' + M(i.r.amount) + ' (' + payLabel(i.r.method, i.parts) + ') — إيصال ' + i.r.receiptNo + '. المتبقي عليكم: ' + M(i.r.balanceAfter) + '. شكرًا لتعاملكم.', 'Hello ' + i.c.name + ', we received ' + M(i.r.amount) + ' — receipt ' + i.r.receiptNo + '. Remaining balance: ' + M(i.r.balanceAfter) + '. Thank you.')); }
  function toastBtns(t) {
    if (!t || $('[data-nx-rcpt]', t) || !/^(تم سداد|Paid)/.test((t.textContent || '').trim())) return; var i = payInfo(); if (!i) return;
    var x = $('[data-acc-x]', t); if (!x) return;
    var a = el('button', 'nx-at-rc', T('إيصال', 'Receipt')); a.type = 'button'; a.setAttribute('data-nx-rcpt', '1'); a.setAttribute('aria-label', T('طباعة إيصال السداد', 'Print the payment receipt'));
    var b = el('button', 'nx-at-wa', T('واتساب', 'WhatsApp')); b.type = 'button'; b.setAttribute('data-nx-wapay', '1'); b.setAttribute('aria-label', T('إرسال واتساب بالرصيد المتبقي', 'WhatsApp with the remaining balance'));
    t.insertBefore(b, x); t.insertBefore(a, b);
  }
  d.addEventListener('click', function (e) {
    var a = e.target && e.target.closest && e.target.closest('[data-nx-rcpt],[data-nx-wapay]'); if (!a) return; e.preventDefault(); e.stopPropagation();
    var i = payInfo(); if (!i) { toast(T('مفيش سداد حديث', 'No recent payment')); return; }
    if (a.hasAttribute('data-nx-rcpt')) w.__nxPrintHtml(receiptHtml(i)); else w.__nxWaOpen(payWa(i));
  }, true);
  w.__nx611pay = { payLabel: payLabel, receiptHtml: receiptHtml };

  /* what appears on the page is watched once, by id */
  try {
    new MutationObserver(function (ml) {
      for (var k = 0; k < ml.length; k++) for (var n = 0; n < ml[k].addedNodes.length; n++) {
        var a = ml[k].addedNodes[n]; if (!a || a.nodeType !== 1) continue;
        if (a.id === 'novaCustDetail') detailPts(a); else if (a.id === 'novaPayDebt') payDlg(a); else if (a.id === 'nxAccToast') toastBtns(a); else { if ($('#nsaExpAmt', a)) expDlg(a); stmtAug(a); }
      }
    }).observe(d.body, { childList: true });
  } catch (e) { /* the dialogs stay as the app draws them */ }

  /* ================= the other Accounts screens: found by a watcher (their own modules draw them) ================= */
  function salesAll(from, to) { var out = []; try { (w.novaSales ? (w.novaSales.uiList ? w.novaSales.uiList(from) : w.novaSales.list()) : []).forEach(function (s) { var t = Date.parse(s.at); if (s && s.status === 'final' && t >= from && t < to) out.push(s); }); } catch (e) { /* none */ } return out; }
  function dayStart(t) { var x = new Date(t); return new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime(); }
  function pm(s) { /* the payment methods an invoice used: cash | card | wallet | credit */
    var o = {}; (s.tenders || []).forEach(function (t) { if (t && t.method && (!t.direction || t.direction !== 'refund')) { var k = t.method === 'cash' ? 'cash' : t.method === 'card' ? 'card' : t.method === 'credit' ? 'credit' : 'wallet'; o[k] = (o[k] || 0) + (Number(t.amount) || 0); } });
    if (!Object.keys(o).length) { var k2 = s.payment === 'cash' || !s.payment ? 'cash' : s.payment === 'card' ? 'card' : s.payment === 'credit' ? 'credit' : 'wallet'; o[k2] = Number(s.total) || 0; }
    if ((Number(s.credit) || 0) > 0 && !o.credit) o.credit = Number(s.credit);
    return o;
  }
  var PMN = { cash: ['كاش', 'Cash'], card: ['كارت', 'Card'], wallet: ['محفظة', 'Wallet'], credit: ['آجل', 'Credit'] };

  /* ----- suppliers: nearest due date + an overdue mark; the statement reads like a person wrote it ----- */
  function supInfo(sid) {
    var raw = J('nova.supplierAccounts', null), mv = (raw && raw.moves) || [], rv = {}, al = {}, now = Date.now();
    mv.forEach(function (m) { if (m.type === 'reversal') rv[m.target] = 1; });
    mv.forEach(function (m) { if ((m.type === 'payment' || m.type === 'credit') && !rv[m.id]) (m.allocations || []).forEach(function (a) { al[a.invoiceId] = (al[a.invoiceId] || 0) + a.cents + (a.discount || 0); }); });
    var bad = {}, I = w.NovaPurchaseIntel; if (I && I.isTestReceipt && !showTest()) J('nova-rx-receipts-v1', []).forEach(function (r) { if (r && I.isTestReceipt(r)) bad[String(r.id)] = 1; }); /* test receipts stay out here as they do out of the balance */
    var open = mv.filter(function (m) { return m.type === 'invoice' && m.supplierId === sid && !rv[m.id] && !bad[String(m.id)]; }).map(function (m) { return { due: m.due || m.at, open: (m.cents - (al[m.id] || 0)) / 100 }; }).filter(function (x) { return x.open > 0.004; }).sort(function (a, b) { return a.due - b.due; });
    if (!open.length) return null;
    var od = open.filter(function (x) { return x.due < dayStart(now); }), nx = open.filter(function (x) { return x.due >= dayStart(now); })[0];
    return { next: nx || null, late: od.length ? { n: Math.floor((dayStart(now) - od[0].due) / DAY), amt: r2(od.reduce(function (t, x) { return t + x.open; }, 0)) } : null, first: open[0] };
  }
  function fd(t) { var x = new Date(t); return ('0' + x.getDate()).slice(-2) + '/' + ('0' + (x.getMonth() + 1)).slice(-2) + '/' + x.getFullYear(); }
  w.__nx611sup = supInfo;
  function supAug(pv) {
    var sec = $('#novaSupplierAccountsSection', pv), tb = sec && $('table', sec); if (!tb) return;
    var hr = $('thead tr', tb); if (!hr) return;
    if (!$('.nx-duth', hr)) { var th = el('th', 'nx-duth', T('أقرب استحقاق', 'Next due')); hr.insertBefore(th, hr.children[2] || null); }
    $$('tbody tr[data-sup-row]', tb).forEach(function (tr) {
      if ($('.nx-dutd', tr)) return; var b = $('[data-sid]', tr), sid = b ? b.getAttribute('data-sid') : '', inf = sid ? supInfo(sid) : null, td = el('td', 'nx-dutd');
      td.setAttribute('data-ux-bidi', '1');
      if (!inf) td.innerHTML = '<span class="nx-dmuted">—</span>';
      else {
        var h = '';
        if (inf.late) { h += '<span class="nx-late" data-nx-late="1">⚠ ' + T('متأخر ' + inf.late.n + ' يوم', 'overdue ' + inf.late.n + ' d') + ' · ' + M(inf.late.amt) + '</span>'; tr.setAttribute('data-nx-od', '1'); }
        if (inf.next) { var dd = Math.round((dayStart(inf.next.due) - dayStart(Date.now())) / DAY); h += '<span class="nx-due" data-nx-due="' + inf.next.due + '">' + fd(inf.next.due) + ' · ' + (dd === 0 ? T('النهارده', 'today') : T('بعد ' + dd + ' يوم', 'in ' + dd + ' d')) + '</span>'; }
        td.innerHTML = h;
      }
      var cells = tr.children; tr.insertBefore(td, cells[2] || null);
    });
  }
  function stmtAug(dlg) {
    var h = $('h2,h3', dlg); if (!h || !/كشف حساب مورد|Supplier statement/i.test(h.textContent) || dlg.__nx611) return;
    var tb = $('table', dlg); if (!tb) return; dlg.__nx611 = 1; var n = {};
    $$('tbody tr', tb).forEach(function (tr) {
      var c = tr.children; if (c.length < 3) return; var type = c[1].textContent.trim(), ref = c[2].textContent.trim(); n[type] = (n[type] || 0) + 1;
      if (/^(pay|rcp|co|ch|rv|po|exp|sret|crd|inv|cr)-[\w.-]*$/i.test(ref) || /^[a-z]{2,6}-\d{8,}/i.test(ref)) { c[2].setAttribute('data-nx-ref', ref); c[2].textContent = type + T(' رقم ', ' #') + n[type]; }
    });
  }

  /* ----- expenses: totals per category for the chosen period; the add window gets a date and a monthly repeat ----- */
  /* the period the Accounts pills show (اليوم / أمس / أسبوع / الشهر / تاريخ): [from, to) in ms */
  function repR() {
    var p = w.__novaRepPeriod || 'day', t = dayStart(Date.now()), n = new Date(), iso = function (v) { var x = v ? new Date(v + 'T00:00:00').getTime() : NaN; return isFinite(x) ? x : null; };
    if (p === 'yesterday') return [t - DAY, t, T('أمس', 'Yesterday')];
    if (p === 'week') return [t - 6 * DAY, t + DAY, T('آخر 7 أيام', 'Last 7 days')];
    if (p === 'month') return [new Date(n.getFullYear(), n.getMonth(), 1).getTime(), t + DAY, T('الشهر', 'This month')];
    if (p === 'custom') { var f = iso(w.__novaRepFrom), e = iso(w.__novaRepTo); return [f == null ? 0 : f, e == null ? t + DAY : e + DAY, T('الفترة المختارة', 'Chosen dates')]; }
    return [t, t + DAY, T('النهارده', 'Today')];
  }
  function expAug(pv) {
    var sec = $('#novaExpensesSection', pv); if (!sec || !w.novaExpenses) return;
    var host = $('#nxExpTot', sec); if (!host) { host = el('div', 'nx-exptot'); host.id = 'nxExpTot'; var anchor = $('.nsa-toolbar', sec) || $('.nsa-table-wrap', sec); if (anchor) anchor.parentNode.insertBefore(host, anchor); else sec.appendChild(host); }
    var rg = repR(), cats = {}, labels = {}, tot = 0;
    try { w.novaExpenses.categories().forEach(function (c) { labels[c[0]] = c[1]; }); } catch (e) { /* keys shown */ }
    var key = rg[0] + '|' + rg[1] + '|' + (w.novaExpenses.list() || []).map(function (x) { return x.id + x.status + x.amount + x.at; }).join(','); if (host.getAttribute('data-k') === key) return; host.setAttribute('data-k', key);
    (w.novaExpenses.list() || []).forEach(function (x) { if (x.status === 'voided' || x.status === 'rejected' || x.status === 'draft') return; var t = Number(x.at); if (t >= rg[0] && t < rg[1]) { cats[x.category] = (cats[x.category] || 0) + (Number(x.amount) || 0); tot += Number(x.amount) || 0; } });
    host.innerHTML = '<div class="nx-et-h"><b>' + T('إجماليات المصروفات بالفئة', 'Expenses by category') + '</b><span class="nx-dmuted" data-nx-exp-per="1">' + T('الفترة: ', 'Period: ') + E(rg[2]) + '</span></div>'
      + '<div class="nx-et-l">' + (Object.keys(cats).length ? Object.keys(cats).sort(function (a, b) { return cats[b] - cats[a]; }).map(function (k) { return '<span class="nx-etc" data-nx-cat="' + E(k) + '" data-nx-v="' + r2(cats[k]) + '"><small>' + E(labels[k] || k) + '</small><b>' + M(cats[k]) + '</b></span>'; }).join('') + '<span class="nx-etc nx-ett" data-nx-cat="__total" data-nx-v="' + r2(tot) + '"><small>' + T('الإجمالي', 'Total') + '</small><b>' + M(tot) + '</b></span>' : '<span class="nx-dmuted">' + T('مفيش مصروفات معتمدة أو مصروفة في الفترة دي.', 'No approved or paid expenses in this period.') + '</span>') + '</div>';
  }
  function expDlg(dlg) {
    var note = $('#nsaExpNote', dlg); if (!note || $('#nxExpDate', dlg)) return; var fld = note.closest('.nsa-field') || note.parentNode, today = new Date(), iso = today.getFullYear() + '-' + ('0' + (today.getMonth() + 1)).slice(-2) + '-' + ('0' + today.getDate()).slice(-2);
    var f = el('div', 'nsa-field', '<label for="nxExpDate">' + T('تاريخ المصروف', 'Expense date') + '</label><input id="nxExpDate" type="date" max="' + iso + '" value="' + iso + '"><label class="nx-rec"><input id="nxExpRec" type="checkbox"> <span>' + T('كرّر شهريًا (بيتسجل مسودة مستنية اعتماد كل شهر)', 'Repeat monthly (a draft waiting for approval is made each month)') + '</span></label>');
    fld.parentNode.insertBefore(f, fld.nextSibling);
  }
  function expIds() { try { return (w.novaExpenses.list() || []).map(function (x) { return String(x.id); }); } catch (e) { return []; } }
  d.addEventListener('submit', function (e) {
    var f = e.target, dt = f && f.querySelector && f.querySelector('#nxExpDate'); if (!dt) return;
    var x = { before: expIds(), date: dt.value, rec: !!$('#nxExpRec', f).checked, cat: ($('#nsaExpCat', f) || {}).value, doc: ($('#nsaExpDoc', f) || {}).value, note: ($('#nsaExpNote', f) || {}).value, amt: Number(($('#nsaExpAmt', f) || {}).value) || 0 };
    setTimeout(function () { try { expAfter(x); } catch (er) { /* the expense is saved as the app wrote it */ } }, 350);
  }, true);
  function expAfter(x) {
    var nid = expIds().filter(function (i) { return x.before.indexOf(i) < 0; })[0]; if (!nid) return;
    var raw = J('nova.supplierAccounts', null), cur, changed = false; if (!raw || !raw.expenses) return;
    var t = x.date ? new Date(x.date + 'T12:00:00').getTime() : NaN;
    raw.expenses.forEach(function (e2) { if (String(e2.id) === nid) { cur = e2; if (isFinite(t) && dayStart(t) !== dayStart(Date.now()) && t <= Date.now()) { e2.at = t; changed = true; } } });
    if (changed) { try { localStorage.setItem('nova.supplierAccounts', JSON.stringify(raw)); } catch (e3) { /* date stays today */ } }
    if (x.rec && cur) { var rc = J('nova-rx-exp-recur-v1', []), n = new Date(isFinite(t) ? t : Date.now()); rc.push({ id: 'rx' + Date.now().toString(36), amount: x.amt, category: x.cat, document: x.doc, note: x.note, by: cur.createdBy, day: n.getDate(), next: new Date(n.getFullYear(), n.getMonth() + 1, Math.min(n.getDate(), 28), 9).getTime() }); try { localStorage.setItem('nova-rx-exp-recur-v1', JSON.stringify(rc)); } catch (e4) { /* repeat not saved */ } }
    rerender(); w.dispatchEvent(new StorageEvent('storage', { key: 'nova.supplierAccounts' }));
  }
  /* a monthly repeat makes a DRAFT (waits for a second person's approval); no money moves by itself */
  function runRecur() {
    var rc = J('nova-rx-exp-recur-v1', []); if (!rc.length || !w.NovaSupplierAccounts || !w.novaExpenses) return;
    var keys = []; try { keys = w.novaExpenses.categories().map(function (c) { return c[0]; }); } catch (e) { return; } var S = w.NovaSupplierAccounts.createSupplierAccounts(localStorage, 'nova.supplierAccounts', { categories: keys }), changed = false, now = Date.now();
    rc.forEach(function (r) { var guard = 0; while (r.next <= now && guard++ < 12) { var dd = new Date(r.next), id = r.id + '-' + dd.getFullYear() + ('0' + (dd.getMonth() + 1)).slice(-2); try { S.addExpense({ id: id, amount: r.amount, document: r.document, category: r.category, createdBy: r.by, note: (r.note ? r.note + ' · ' : '') + T('تكرار شهري', 'monthly repeat') }); } catch (e) { /* already there */ } r.next = new Date(dd.getFullYear(), dd.getMonth() + 1, Math.min(r.day, 28), 9).getTime(); changed = true; } });
    if (changed) { try { localStorage.setItem('nova-rx-exp-recur-v1', JSON.stringify(rc)); } catch (e) { /* retried next time */ } }
  }
  w.__nxRunRecur = runRecur;

  /* ----- the money page: payment split + delivery cash; the summary: the period against the one before + offers and points ----- */
  function moneyAug(pv) {
    var m = $('#novaRepMoney', pv); if (!m) return;
    var rg = repR(), p = rg[0] + '|' + rg[1], ss = salesAll(rg[0], rg[1]), by = { cash: 0, card: 0, wallet: 0, credit: 0 }, tot = 0, ret = 0;
    ss.forEach(function (s) { var o = pm(s); Object.keys(o).forEach(function (k) { by[k] = (by[k] || 0) + o[k]; }); tot += Number(s.total) || 0; });
    var co = { cash: 0, card: 0, wallet: 0 }, rv = {}, mv = []; try { mv = (ledger() && ledger().allMoves()) || []; } catch (e) { mv = []; }
    mv.forEach(function (x) { if (x.type === 'reversal') rv[x.target] = 1; });
    mv.forEach(function (x) { if (x.type !== 'collection' || rv[x.id] || x.at < rg[0] || x.at >= rg[1] || x.method === 'merge') return; if (x.parts) Object.keys(x.parts).forEach(function (k) { co[k === 'cash' ? 'cash' : k === 'card' ? 'card' : 'wallet'] += Number(x.parts[k]) || 0; }); else { var k2 = (x.method || 'cash') === 'cash' ? 'cash' : x.method === 'card' ? 'card' : 'wallet'; co[k2] += (Number(x.cents) || 0) / 100; } });
    var key = [p, tot, by.cash, by.card, by.wallet, by.credit, co.cash, co.card, co.wallet, dlvKey()].join('|'); if (m.getAttribute('data-nx-k') === key && $('#nxMoneyPay', m)) return; m.setAttribute('data-nx-k', key);
    $$('.nx-mc2', m).forEach(function (n) { n.remove(); });
    var lab = rg[2];
    var c1 = el('div', 'rep-card rep-mc nx-mc2'); c1.id = 'nxMoneyPay'; c1.setAttribute('data-nx-wide', '1');
    c1.innerHTML = '<small>' + T('المبيعات حسب طريقة الدفع — ', 'Sales by payment method — ') + lab + '</small><b dir="auto" data-nx-tot="' + r2(tot) + '">' + M(tot) + '</b><span class="nx-split-l">' + ['cash', 'card', 'wallet', 'credit'].map(function (k) { return '<i data-nx-m="' + k + '" data-nx-v="' + r2(by[k]) + '">' + T(PMN[k][0], PMN[k][1]) + ' <b>' + M(by[k]) + '</b></i>'; }).join('') + '</span><span class="nx-split-l nx-split-c">' + T('تحصيل مديونيات: ', 'Debt collected: ') + ['cash', 'card', 'wallet'].map(function (k) { return '<i data-nx-cm="' + k + '" data-nx-v="' + r2(co[k]) + '">' + T(PMN[k][0], PMN[k][1]) + ' <b>' + M(co[k]) + '</b></i>'; }).join('') + '</span>';
    m.appendChild(c1);
    var D = dlvNums(), c2 = el('div', 'rep-card rep-mc nx-mc2'); c2.id = 'nxMoneyDlv';
    c2.innerHTML = '<small>' + T('التوصيل — العهدة مع الطيارين', 'Delivery — cash with drivers') + '</small><b dir="auto" data-nx-custody="' + D.custody + '">' + M(D.custody) + '</b><span>' + T('تحصيل عند الباب النهاردة ', 'Collected at the door today ') + '<b data-nx-door="' + D.door + '">' + M(D.door) + '</b> · ' + T('مدفوع قبل ', 'prepaid ') + '<b>' + M(D.pre) + '</b> · ' + T('آجل ', 'on credit ') + '<b>' + M(D.credit) + '</b> · ' + T('جزئي ', 'partial ') + '<b data-nx-partial="' + D.partial + '">' + D.partial + '</b>' + (D.src === 'board' ? '' : ' <em class="nx-dmuted">' + T('(من فواتير الجهاز — السيرفر مش متصل)', '(from this device — server not connected)') + '</em>') + '</span>';
    m.appendChild(c2);
  }
  function dlvBoard() { try { return w.novaDelivery && w.novaDelivery.board ? w.novaDelivery.board() : null; } catch (e) { return null; } }
  function dlvKey() { var b = dlvBoard(); return b ? JSON.stringify([b.kpis && b.kpis.custody, (b.jobs || []).length]) : 'x'; }
  /* the numbers of the delivery counters (the board from the server, in piastres) when it is there; else the delivery invoices of this device today */
  function dlvNums() {
    var t0 = dayStart(Date.now()), sales = salesAll(t0, t0 + DAY).filter(function (s) { return s.deliveryWindow || Number(s.deliveryFee) > 0 || Number(s.doorDue) > 0 || s.delivery; }), pre = 0, credit = 0, partial = 0;
    sales.forEach(function (s) { var door = Number(s.doorDue) || 0, cr = Number(s.credit) || 0, tt = Number(s.total) || 0; credit += cr; pre += Math.max(0, tt - door - cr); if (door > 0 && (door < tt - 0.004) ) partial++; });
    var b = dlvBoard();
    if (b && b.kpis) { var door2 = 0; (b.jobs || []).forEach(function (j) { if (j.status === 'delivered') door2 += (Number(j.collected) || 0); }); var cu = b.kpis.custody != null ? b.kpis.custody : (b.drivers || []).reduce(function (s, x) { return s + ((x.custody && x.custody.outstanding) || 0); }, 0); return { custody: r2(cu / 100), door: r2(door2 / 100), pre: r2(pre), credit: r2(credit), partial: partial, src: 'board' }; }
    var doorL = sales.reduce(function (s, x) { return s + (Number(x.doorDue) || 0); }, 0);
    return { custody: r2(doorL), door: 0, pre: r2(pre), credit: r2(credit), partial: partial, src: 'local' };
  }
  w.__nx611dlv = dlvNums;
  function cmp(a, b) { return b > 0 ? Math.round((a - b) / b * 1000) / 10 : null; }
  function pctTxt(v) { return v == null ? T('—', '—') : (v > 0 ? '▲ ' : v < 0 ? '▼ ' : '') + Math.abs(v) + '%'; }
  function sumAug(pv) {
    var n = new Date(), t0 = dayStart(Date.now()), m0 = new Date(n.getFullYear(), n.getMonth(), 1).getTime(), pm0 = new Date(n.getFullYear(), n.getMonth() - 1, 1).getTime();
    var P = w.novaProfitSlow && w.novaProfitSlow.profit; if (!P) return;
    var key = [t0, w.novaSales ? w.novaSales.list().length : 0, J('nova-rx-offers-v1', {}) ? 1 : 0, (J('nova.credit', {}).moves || []).length].join('|'), host = $('#nxSumR129', pv); if (host && host.getAttribute('data-k') === key) return;
    var rows = [[T('اليوم', 'Today'), T('أمس', 'Yesterday'), P(t0, t0 + DAY - 1), P(t0 - DAY, t0 - 1)], [T('الشهر', 'This month'), T('الشهر اللي فات', 'Last month'), P(m0, Date.now()), P(pm0, m0 - 1)]];
    var cells = rows.map(function (r, i) { var a = r[2], b = r[3], sv = cmp(a.revenue, b.revenue), ka = a.marginPct != null, kb = b.marginPct != null, pv2 = (ka && kb) ? cmp(a.profit, b.profit) : null; return '<div class="nx-cmp" data-nx-cmp="' + (i ? 'month' : 'day') + '"><h4>' + r[0] + ' ' + T('قصاد', 'vs') + ' ' + r[1] + '</h4><div class="nx-cr"><span>' + T('المبيعات', 'Sales') + '</span><b>' + M(a.revenue) + '</b><i>' + M(b.revenue) + '</i><em data-nx-d="sales" data-dir="' + (sv == null ? 0 : sv > 0 ? 1 : sv < 0 ? -1 : 0) + '">' + pctTxt(sv) + '</em></div><div class="nx-cr"><span>' + T('الربح', 'Profit') + '</span><b>' + (ka ? M(a.profit) : '—') + '</b><i>' + (kb ? M(b.profit) : '—') + '</i><em data-nx-d="profit" data-dir="' + (pv2 == null ? 0 : pv2 > 0 ? 1 : pv2 < 0 ? -1 : 0) + '">' + pctTxt(pv2) + '</em></div></div>'; }).join('');
    var of = (w.novaOffers && w.novaOffers.list ? w.novaOffers.list() : { offers: [], coupons: [] }), nowT = Date.now(), act = (of.offers || []).filter(function (o) { var a = o.from ? new Date(o.from + 'T00:00:00').getTime() : null, b = o.to ? new Date(o.to + 'T23:59:59').getTime() : null; return o.active && (a == null || nowT >= a) && (b == null || nowT <= b); });
    var cps = (of.coupons || []).filter(function (c) { return c.active !== false; }), liab = 0, holders = 0; custs().forEach(function (c) { var p = ptsOf(c); if (p > 0) { liab += p; holders++; } });
    var offHtml = act.length ? act.map(function (o) { var lb = w.novaOffers && w.novaOffers.label ? w.novaOffers.label(o) : (o.name || o.id); return '<li data-nx-offer="' + E(o.id) + '">' + E(lb) + (o.to ? ' <small>' + T('لحد ', 'until ') + E(o.to) + '</small>' : '') + '</li>'; }).join('') : '<li class="nx-dmuted">' + T('مفيش عروض نشطة دلوقتي.', 'No active offers now.') + '</li>';
    var html = '<h3>' + T('مقارنة الفترات', 'Period comparison') + '</h3><div class="nx-cmps">' + cells + '</div><h3>' + T('العروض والنقاط', 'Offers & points') + '</h3><div class="nx-offs"><div class="nx-ol"><b>' + T('العروض النشطة', 'Active offers') + ' (' + act.length + ')</b><ul>' + offHtml + '</ul>' + (cps.length ? '<small>' + T('كوبونات نشطة: ', 'Active coupons: ') + cps.length + '</small>' : '') + '</div><div class="nx-pl"><small>' + T('التزام النقاط بالجنيه', 'Points owed, in pounds') + '</small><b data-nx-liab="' + r2(liab) + '">' + M(liab) + '</b><small>' + holders + T(' عميل عنده نقاط — كل نقطة = جنيه', ' customers hold points — one point = one pound') + '</small></div></div>';
    if (!host) { host = el('section', 'rep-card nx-sum129'); host.id = 'nxSumR129'; var anc = $(':scope > #novaKpiPeriod', pv); if (anc) anc.after(host); else pv.appendChild(host); }
    host.innerHTML = html; host.setAttribute('data-k', key);
  }

  function watch() {
    var pv = $('#novaPageView'); if (!pv || d.body.dataset.activePage !== 'reports') return; var rs = pv.dataset.rsec;
    try { if (rs === 'sup') supAug(pv); else if (rs === 'exp') { runRecur(); expAug(pv); } else if (rs === 'money') moneyAug(pv); else if (rs === 'sum') sumAug(pv); } catch (e) { if (w.console) console.warn('nx611 watch', e); }
  }
  try { var pvEl = $('#novaPageView'); if (pvEl) new MutationObserver(watch).observe(pvEl, { childList: true, subtree: true }); w.addEventListener('nova-rsec-change', function () { setTimeout(watch, 0); setTimeout(watch, 300); }); } catch (e) { /* the sections stay as drawn */ }

  /* ----- the page hook (app/130 → after it writes a page) ----- */
  w.__nxPost = function (page, view) { try { if (page === 'customers') postCust(view); if (page === 'invoices') postInv(view); } catch (e) { if (w.console) console.warn('nx611', e); } };
  /* ----- invoices: a payment filter, and a totals row that follows the filter and the search (fixed height: nothing moves) ----- */
  var INVF = [['all', ['الكل', 'All']], ['cash', ['كاش', 'Cash']], ['card', ['كارت', 'Card']], ['wallet', ['محفظة', 'Wallet']], ['credit', ['آجل', 'Credit']]];
  function invSale(tr) { var c = tr.children[0], num = c ? c.textContent.trim() : ''; try { return num && w.novaSales && w.novaSales.findSale ? w.novaSales.findSale(num) : null; } catch (e) { return null; } }
  function postInv(view) {
    var panel = $('.nova-inv-panel', view); if (!panel) return;
    var bar = $('#nxInvBar', panel); if (!bar) { bar = el('div', 'nx-invbar'); bar.id = 'nxInvBar'; bar.setAttribute('role', 'group'); bar.setAttribute('aria-label', T('تصفية الفواتير بطريقة الدفع', 'Filter invoices by payment method')); panel.insertBefore(bar, panel.firstChild); }
    invApply(panel);
    var tb = $('#novaInvRows', panel); if (tb && !tb.__nx611) { tb.__nx611 = 1; try { new MutationObserver(function () { invApply(panel); }).observe(tb, { childList: true }); } catch (e) { /* the filter applies on the next draw */ } }
  }
  function invApply(panel) {
    var bar = $('#nxInvBar', panel); if (!bar) return; var f = w.__nxInvPay || 'all', rows = $$('#novaInvRows tr.nova-invoice-row', panel), cnt = { all: 0, cash: 0, card: 0, wallet: 0, credit: 0 }, n = 0, sum = 0, part = 0, seen = {};
    rows.forEach(function (tr) { if (seen[tr.rowIndex + ':' + tr.textContent.length] && tr.__nxs) { /* keep */ } var s = tr.__nxs || (tr.__nxs = invSale(tr)), o = s ? pm(s) : null; cnt.all++; if (o) Object.keys(o).forEach(function (k) { if (o[k] > 0.004) cnt[k]++; }); var ok = f === 'all' || (o && o[f] > 0.004); tr.classList.toggle('nx-hide', !ok); if (ok) { n++; sum += s ? (Number(s.total) || 0) : 0; if (f !== 'all' && o) part += o[f]; } });
    var more = $('[data-inv-more], #novaInvMore, .nova-load-more', panel), tx = T('فاتورة', 'invoices');
    bar.innerHTML = INVF.map(function (x) { return '<button type="button" class="nx-b nx-ip' + (x[0] === f ? ' on' : '') + '" data-nx-invpay="' + x[0] + '" aria-pressed="' + (x[0] === f) + '">' + T(x[1][0], x[1][1]) + ' <b>' + cnt[x[0]] + '</b></button>'; }).join('')
      + '<span class="nx-itot" data-nx-itot="1" role="status" aria-live="polite"><b data-nx-icount="' + n + '">' + n + '</b> ' + tx + ' · ' + T('المجموع ', 'total ') + '<b data-nx-isum="' + r2(sum) + '">' + M(sum) + '</b>' + (f !== 'all' ? ' · ' + T(PMN[f][0], PMN[f][1]) + ' <b data-nx-ipart="' + r2(part) + '">' + M(part) + '</b>' : '') + (more ? ' · ' + T('فيه المزيد', 'more below') : '') + '</span>';
  }
  d.addEventListener('click', function (e) { var b = e.target && e.target.closest && e.target.closest('[data-nx-invpay]'); if (!b) return; e.preventDefault(); w.__nxInvPay = b.getAttribute('data-nx-invpay'); var p = $('.nova-inv-panel'); if (p) invApply(p); }, true);
  w.__nx611 = { ptsOf: ptsOf, openDebts: openDebts, debtOf: debtOf, isTestCust: isTestCust, groupOf: groupOf, followRows: followRows, waLink: waLink };

  /* ================= styles ================= */
  css(
    'html body #novaPageView .nova-data-table th.nx-pth' + U + '{white-space:nowrap}'
    + 'html body #novaPageView td.nx-pts' + U + '{white-space:nowrap;text-align:center;line-height:1.2}html body #novaPageView td.nx-pts b{display:block;color:#7a4fd6;font-weight:800}html body #novaPageView td.nx-pts small{display:block;color:#6b7784;font-size:11px;font-weight:600}html body #novaPageView td.nx-pts .nx-pts0{color:#9aa5b1}'
    + 'html body .nx-tchip' + U + '{display:inline-block;margin-inline-start:6px;padding:1px 8px;border-radius:999px;background:#fff4dc;color:#6b4300;border:1px solid #d99a2b;font:700 11px/18px Cairo,sans-serif;white-space:nowrap}'
    + 'html body .nx-tchip-btn' + U + '{min-height:44px}'
    + 'html body .nx-b' + U + '{min-height:44px;min-width:44px;padding:0 14px;border:1px solid #cfd6de;border-radius:10px;background:#f6f8fa;color:#0b4f78;font:700 14px Cairo,sans-serif;cursor:pointer}html body .nx-b.nx-pri' + U + '{background:#127a3f;border-color:#127a3f;color:#fff}'
    + 'html body .nx-merge-all' + U + '{flex:none;margin-inline-end:8px;min-height:36px;padding:0 12px}html body .nx-merge-btn' + U + '{min-height:44px}'
    + '#novaMergeDlg,#nxFollowDlg,#nxRcptDlg{position:fixed;inset:0;z-index:2147482000;background:rgba(10,14,20,.55);display:flex;align-items:center;justify-content:center;font-family:Cairo,sans-serif}'
    + '.nx-mc{position:relative;box-sizing:border-box;width:min(560px,94vw);max-height:90vh;overflow:auto;background:#fff;color:#16202b;border-radius:14px;padding:20px 22px;box-shadow:0 16px 48px rgba(0,0,0,.3)}.nx-mc h2{margin:0 0 10px;font:800 18px Cairo,sans-serif}.nx-mc .nova-dlg-x{position:absolute;top:8px;inset-inline-start:8px}'
    + '.nx-mm{margin:6px 0;color:#41505f;font-size:14px}.nx-ml{list-style:none;margin:8px 0;padding:0}.nx-ml li{display:grid;grid-template-columns:1fr auto auto auto;gap:10px;align-items:center;padding:8px 10px;border:1px solid #e2e6ec;border-radius:8px;margin-bottom:6px;font-size:14px}.nx-ml li.keep{border-color:#127a3f;background:#effaf3}.nx-ml em{font-style:normal;font-weight:700;color:#0b6ea8}.nx-ml small{color:#6b7784}'
    + '.nx-mt{margin:8px 0;font-weight:700}.nx-mw{margin:6px 0;color:#6b4300;font-size:13px}.nx-me{min-height:20px;color:#c0392b;font-weight:700}.nx-ma{display:flex;gap:10px;margin-top:8px}.nx-ma .nx-b{flex:1}'
    + '.nx-fc{width:min(720px,94vw)}.nx-fl{display:flex;flex-direction:column;gap:6px;margin-top:8px}.nx-fr{display:grid;grid-template-columns:minmax(0,1.4fr) auto auto auto auto;gap:10px;align-items:center;padding:8px 10px;border:1px solid #e2e6ec;border-radius:8px;font-size:14px}.nx-fn{font-weight:700;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.nx-fa{color:#6b7784;white-space:nowrap}.nx-fb{color:#c0392b;white-space:nowrap}.nx-wa{background:#e7f7ee;border-color:#127a3f;color:#0d6b37}'
    + 'html body .nx-follow-chip' + U + '{min-height:44px}'
    + '.nx-split{margin-top:8px;display:grid;grid-template-columns:1fr 1fr;gap:8px}.nx-split label{display:flex;flex-direction:column;gap:4px;font-size:13px;color:#9fb0bf}.nx-split input{width:100%;min-height:44px;padding:0 10px;background:#0b0e11;color:#e8eef3;border:1px solid #2a3139;border-radius:8px;box-sizing:border-box}.nx-sp-sum{grid-column:1/-1;color:#9fb0bf;font-size:13px;min-height:20px}.nx-split[hidden]{display:none}'
    + '#nxAccToast .nx-at-rc,#nxAccToast .nx-at-wa{flex:none;min-width:44px;padding:0 10px;font-size:14px}#nxAccToast .nx-at-wa{border-color:#25d366;color:#c8f5d8}'

    + 'html body #novaPageView .nx-hide' + U + '{display:none!important}'
    + 'body[data-active-page="invoices"] #novaOwnerDashboardSection{display:none!important}' /* the Accounts day report sat on top of the invoices until the first search redraw dropped it: a 450px jump */
    + 'html body #novaPageView .nova-inv-panel:not(#a#a#a#a#a#a#a#a#a)' + '{max-width:none!important;width:100%!important;margin-inline:0!important;box-sizing:border-box}'
    + 'html body #novaPageView #novaInvRows .nova-actions button,html body #novaPageView #novaInvRows button' + U + '{min-height:44px!important;min-width:44px!important}'
    + '.nx-invbar{display:flex;align-items:center;gap:8px;height:60px;box-sizing:border-box;padding:0 12px;border-bottom:1px solid #e2e6ec;background:#fff}.nx-invbar .nx-ip.on{background:#0b6ea8;border-color:#0b6ea8;color:#fff}.nx-invbar .nx-ip b{margin-inline-start:4px}.nx-itot{margin-inline-start:auto;font:600 14px Cairo,sans-serif;color:#41505f;white-space:nowrap}.nx-itot b{color:#16202b}'
    + 'html body .nx-duth,html body .nx-dutd' + U + '{white-space:nowrap}html body .nx-dutd .nx-late' + U + '{display:block;color:#b42318;font-weight:800}html body .nx-dutd .nx-due' + U + '{display:block;color:#41505f;font-weight:600;font-size:13px}.nx-dmuted{color:#8a97a4}'
    + 'html body tr[data-nx-od] td:first-child' + U + '{box-shadow:inset 3px 0 0 #b42318}'
    + '.nx-exptot{margin:10px 0;padding:10px 12px;border:1px solid #e2e6ec;border-radius:10px;background:#fff}.nx-et-h{display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap}.nx-et-p{display:flex;gap:6px}.nx-etp.on{background:#0b6ea8;border-color:#0b6ea8;color:#fff}.nx-et-l{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}.nx-etc{display:flex;flex-direction:column;min-width:110px;padding:6px 10px;border-radius:8px;background:#f3f6f9}.nx-etc small{color:#6b7784}.nx-etc b{font-weight:800}.nx-ett{background:#e7f1f8}'
    + '.nx-rec{display:flex;gap:8px;align-items:center;margin-top:8px;font-size:14px}.nx-rec input{width:22px;height:22px}'
    + '#novaRepMoney .nx-mc2{grid-column:1/-1}#novaRepMoney .nx-split-l{display:flex;flex-wrap:wrap;gap:10px;margin-top:4px}#novaRepMoney .nx-split-l i{font-style:normal;padding:2px 10px;border-radius:999px;background:#f3f6f9;color:#41505f}#novaRepMoney .nx-split-l i b,#novaRepMoney .nx-mc2 span b{font:800 14px Cairo,sans-serif;color:#16202b;display:inline}#novaRepMoney .nx-split-l i{font:600 14px Cairo,sans-serif}'
    + '.nx-sum129{grid-column:1/-1}.nx-sum129 h3{margin:6px 0 8px;font:800 16px Cairo,sans-serif}.nx-cmps{display:grid;grid-template-columns:1fr 1fr;gap:10px}.nx-cmp{padding:10px 12px;border:1px solid #e2e6ec;border-radius:10px;background:#fff}.nx-cmp h4{margin:0 0 6px;font:700 14px Cairo,sans-serif;color:#41505f}.nx-cr{display:grid;grid-template-columns:70px 1fr 1fr 80px;gap:8px;align-items:baseline;padding:3px 0}.nx-cr span{color:#6b7784}.nx-cr i{font-style:normal;color:#8a97a4}.nx-cr em{font-style:normal;font-weight:800;text-align:end}.nx-cr em[data-dir="1"]{color:#127a3f}.nx-cr em[data-dir="-1"]{color:#b42318}'
    + '.nx-offs{display:grid;grid-template-columns:2fr 1fr;gap:10px}.nx-ol,.nx-pl{padding:10px 12px;border:1px solid #e2e6ec;border-radius:10px;background:#fff}.nx-ol ul{margin:6px 0 0;padding-inline-start:18px}.nx-pl{display:flex;flex-direction:column;gap:4px}.nx-pl b{font:800 22px Cairo,sans-serif;color:#7a4fd6}'
  );
})();
