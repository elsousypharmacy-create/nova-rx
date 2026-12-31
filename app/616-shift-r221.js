/* R221 — the shift screen (competitor, member 3 of 4). Lazy module: it runs after app/615 and reuses its helpers (w.__nxSh194).
   1. Z report of a closed shift (card + print) — only AFTER an owner / manager approval; before it not one number of it is in the page.
   2. (the notes-and-coins grid lives in app/576: this module only feeds it)
   3. Shift history (dialog, approved only): filters, difference summary, print of any old closing.
   4. Cash moves of the shift: deposit into the drawer / transfer to the vault, each with a reason + an approver other than the cashier,
      one activity-log line each, the expected cash moves once.
   5. Handover: the previous cashier's closing note as a read-once banner; neutral counts in the close confirm.
   6. Owner alerts: a big difference (>= 50) is marked; a shift open >= 12 h gets a calm notice (no money).
   7. Small frictions: last approver pre-filled, labels, approval of the shift scope locks when the screen is left, live counters (approved only). */
(function () {
  'use strict';
  var w = window, d = document;
  if (w.__nxSh221) return;
  var MV = 'nova-rx-shift-moves-v1', HD = 'nova-rx-shift-hand-v1', LA = 'nova-rx-last-approver-v1', DEX = 'nova-rx-drawer-exp-v1', RSN = 'nova-rx-shift-reasons-v1', BIG = 50;
  function $(i) { return d.getElementById(i); }
  function q(s, r) { return (r || d).querySelector(s); }
  function J(k, f) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? f : v; } catch (e) { return f; } }
  function S(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function en() { try { return localStorage.getItem('nova-rx-language') === 'en'; } catch (e) { return false; } }
  function T(a, e) { return en() ? e : a; }
  function m2(n) { return (Math.round((Number(n) || 0) * 100) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  function cur() { return ' ' + T('ج.م', 'EGP'); }
  function pad(n) { return n < 10 ? '0' + n : String(n); }
  function toMs(v) { if (typeof v === 'number') return isFinite(v) ? v : NaN; if (typeof v === 'string' && v) { var n = Number(v); if (isFinite(n) && n > 1e11) return n; var p = Date.parse(v); return isFinite(p) ? p : NaN; } return NaN; }
  function blind() { return d.documentElement.classList.contains('nx-blind'); }
  function isOpen() { var p = $('novaShiftClose'); return !!p && p.dataset.shiftState === 'open'; }
  function st() { var s = J('nova-rx-shift-v1', {}); return !s || Array.isArray(s) ? {} : s; }
  function closings() { var c = J('nova-rx-shift-closings-v1', []); return Array.isArray(c) ? c : []; }
  function K() { return w.__nxSh194 || null; }
  function fd(ms) { var x = new Date(toMs(ms)); return pad(x.getDate()) + '/' + pad(x.getMonth() + 1) + '/' + x.getFullYear() + ' ' + pad(x.getHours()) + ':' + pad(x.getMinutes()); }
  function el(tag, cls, txt) { var e = d.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function reasonOf(rec) { if (rec && rec.reason) return String(rec.reason); var r = J(RSN, {}) || {}; return String((rec && r[rec.id]) || ''); }

  /* ---------- the expected cash also carries the deposits put in the drawer (outflows already ride on the cash-out / vault ledgers) ---------- */
  function deposits(r) {
    var from = Number(r.openedAt) || 0, t = 0, op = !!r.isOpen, f = Number(r.from) || 0;
    (J(MV, []) || []).forEach(function (x) { if (!x || x.kind !== 'in' || x.voided) return; var at = Number(x.at); if (op ? at >= from : (at >= f && at < f + 864e5)) t += Number(x.amount) || 0; });
    return Math.round(t * 100) / 100;
  }
  (function wrap() {
    if (typeof w.novaDrawerExpected !== 'function') { setTimeout(wrap, 400); return; }
    if (w.novaDrawerExpected.__r221) return;
    var orig = w.novaDrawerExpected;
    w.novaDrawerExpected = function () { var r = orig.apply(this, arguments); try { var dp = deposits(r); r.depositIn = dp; if (dp) r.expected = Math.round((r.expected + dp) * 100) / 100; } catch (e) { /* the base number stays */ } return r; };
    w.novaDrawerExpected.__r221 = 1; poke();
  })();
  function poke() { try { w.dispatchEvent(new StorageEvent('storage', { key: 'nova-rx-vault-moves-v1' })); } catch (e) {} }

  /* ---------- 1. Z report ---------- */
  function winOf(rec) { var o = K() && K().opensFor(rec.id), from = Number(o && o.openedAt) || 0; return { from: from, to: Number(rec.at) || Date.now(), sid: String(from) }; }
  function mkey(m) { m = String(m || ''); return m === 'cash' ? 'cash' : m === 'card' ? 'card' : (m === 'wallet' || m === 'instapay' || m === 'fawry') ? 'wallet' : m === 'credit' ? 'credit' : m === 'cod' ? 'cod' : ''; }
  function pending(kind) {
    try {
      if (kind === 'held') { var h = J('nova-rx-held-invoices-v1', []); return Array.isArray(h) ? h.length : (h && typeof h === 'object' ? Object.keys(h).length : 0); }
      if (kind === 'dlv') { var b = w.novaDelivery && w.novaDelivery.board && w.novaDelivery.board(), jobs = (b && b.jobs) || []; return jobs.filter(function (j) { return ['preparing', 'ready', 'assigned', 'out', 'failed'].indexOf(j.status) >= 0; }).length; }
      if (kind === 'exp') return w.novaExpenses && w.novaExpenses.list ? w.novaExpenses.list().filter(function (x) { return x && x.status === 'draft'; }).length : 0;
    } catch (e) { /* a count that cannot be read is a zero */ }
    return 0;
  }
  function zData(rec) {
    var wn = winOf(rec); if (!wn.from) return null;
    var inw = function (ms) { return isFinite(ms) && ms >= wn.from && ms <= wn.to; };
    var sales = []; try { sales = (w.novaSales.uiList ? w.novaSales.uiList(wn.from) : w.novaSales.list()).filter(function (x) { return x && inw(toMs(x.at)); }); } catch (e) {}
    var rets = []; try { rets = (w.novaSales.uiReturns ? w.novaSales.uiReturns() : w.novaSales.returns()).filter(function (x) { return x && inw(toMs(x.at)); }); } catch (e) {}
    var z = { total: 0, n: sales.length, m: { cash: { n: 0, a: 0 }, card: { n: 0, a: 0 }, wallet: { n: 0, a: 0 }, credit: { n: 0, a: 0 }, cod: { n: 0, a: 0 } }, disc: 0, ret: { n: rets.length, a: 0 }, exp: [], expT: 0, ptsE: 0, ptsR: 0, items: [], hours: [], collect: { n: 0, a: 0 }, moves: [] };
    var by = {}, hh = {};
    sales.forEach(function (x) {
      var tot = Number(x.total) || 0; z.total += tot; z.disc += typeof w.novaSaleDisc === 'function' ? Number(w.novaSaleDisc(x)) || 0 : (Number(x.discount) || 0);
      var tn = Array.isArray(x.tenders) && x.tenders.length ? x.tenders : [{ method: x.payment || 'cash', amount: tot }], seen = {};
      tn.forEach(function (t) { var k = mkey(t && t.method); if (!k) return; z.m[k].a += Number(t.amount) || 0; if (!seen[k]) { seen[k] = 1; z.m[k].n++; } });
      z.ptsE += Number(x.pointsEarned) || 0; z.ptsR += Number(x.pointsRedeemed) || 0;
      (x.lines || []).forEach(function (l) { var nm = String(l.name || '—'), o = by[nm] || (by[nm] = { name: nm, q: 0, v: 0 }); o.q += Number(l.qty) || 0; o.v += (Number(l.price) || 0) * (Number(l.qty) || 0) - (Number(l.discount) || 0); });
      var hr = new Date(toMs(x.at)).getHours(), ho = hh[hr] || (hh[hr] = { h: hr, n: 0, a: 0 }); ho.n++; ho.a += tot;
    });
    rets.forEach(function (r) { z.ret.a += Number(r.amount) || 0; });
    z.items = Object.keys(by).map(function (k) { return by[k]; }).sort(function (a, b) { return b.q - a.q || b.v - a.v; }).slice(0, 5);
    z.hours = Object.keys(hh).map(function (k) { return hh[k]; }).sort(function (a, b) { return a.h - b.h; });
    ((rec.drawerExp || (J(DEX, []) || []).filter(function (x) { return x && String(x.sid) === wn.sid; })) || []).forEach(function (x) { if (!x) return; z.exp.push(x); if (!x.voided) z.expT += Number(x.amount) || 0; });
    try { var lg = J('nova.credit', null), rv = {}; if (lg && Array.isArray(lg.moves)) { lg.moves.forEach(function (m) { if (m && m.type === 'reversal' && m.target) rv[m.target] = 1; }); lg.moves.forEach(function (m) { if (m && m.type === 'collection' && !rv[m.id] && inw(toMs(m.at))) { z.collect.n++; z.collect.a += m.parts ? Object.keys(m.parts).reduce(function (s, k) { return s + (Number(m.parts[k]) || 0); }, 0) : (Number(m.cents) || 0) / 100; } }); } } catch (e) {}
    z.moves = (J(MV, []) || []).filter(function (x) { return x && String(x.sid) === wn.sid && !x.voided; });
    return z;
  }
  /* what the Z says, as [type, label, value] — one list feeds the card and the print */
  function zList(z) {
    var c = cur(), L = [], M = z.m, am = function (o) { return m2(o.a) + c + ' (' + o.n + ' ' + T('فاتورة', 'inv.') + ')'; };
    L.push(['h', T('تقرير Z — إجماليات الوردية', 'Z report — shift totals'), '']);
    L.push(['r', T('إجمالي مبيعات الوردية', 'Shift sales total'), m2(z.total) + c]);
    L.push(['r', T('عدد الفواتير', 'Invoices'), String(z.n)]);
    L.push(['r', T('متوسط الفاتورة', 'Average invoice'), m2(z.n ? z.total / z.n : 0) + c]);
    L.push(['r', T('نقدي', 'Cash'), am(M.cash)]); L.push(['r', T('فيزا', 'Card'), am(M.card)]); L.push(['r', T('محفظة', 'Wallet'), am(M.wallet)]); L.push(['r', T('آجل', 'On account'), am(M.credit)]);
    L.push(['r', T('إجمالي الخصومات', 'Discounts total'), m2(z.disc) + c]);
    L.push(['r', T('المرتجعات', 'Returns'), m2(z.ret.a) + c + ' (' + z.ret.n + ')']);
    L.push(['r', T('مصروفات الوردية', 'Shift expenses'), m2(z.expT) + c + ' (' + z.exp.filter(function (x) { return !x.voided; }).length + ')']);
    z.exp.forEach(function (x) { L.push(['s', (x.voided ? T('ملغي — ', 'cancelled — ') : '') + (x.why || x.cat || '—') + ' · ' + T('اعتمد ', 'by ') + (x.by || '—'), (x.voided ? '0.00' : m2(x.amount)) + c]); });
    if (M.cod.n) L.push(['r', T('تحصيلات التوصيل عند الباب', 'Door collections (delivery)'), am(M.cod)]);
    if (z.collect.n) L.push(['r', T('تحصيلات آجل', 'Credit collections'), m2(z.collect.a) + c + ' (' + z.collect.n + ')']);
    if (z.ptsE || z.ptsR) L.push(['r', T('نقاط اتكسبت / اتصرفت', 'Points earned / redeemed'), z.ptsE + ' / ' + z.ptsR]);
    z.moves.forEach(function (x) { L.push(['r', (x.kind === 'in' ? T('إيداع في الدرج', 'Drawer deposit') : T('تحويل للخزنة', 'Transfer to the vault')) + ' — ' + (x.why || ''), (x.kind === 'in' ? '+' : '−') + m2(x.amount) + c]); });
    if (z.items.length) { L.push(['h', T('أعلى 5 أصناف مبيعًا', 'Top 5 items'), '']); z.items.forEach(function (x, i) { L.push(['s', (i + 1) + '. ' + x.name + ' — ' + T('الكمية ', 'qty ') + x.q, m2(x.v) + c]); }); }
    if (z.hours.length) { L.push(['h', T('المبيعات بالساعة', 'Sales by hour'), '']); z.hours.forEach(function (x) { L.push(['s', pad(x.h) + ':00 — ' + x.n + ' ' + T('فاتورة', 'inv.'), m2(x.a) + c]); }); }
    return L;
  }
  function zCard() {
    var dn = $('nxShDone'), cl = closings(), rec = cl[cl.length - 1];
    if (blind() || !dn || !rec) { [].forEach.call(d.querySelectorAll('[data-z]'), function (x) { x.remove(); }); return; }
    var key = String(rec.id), have = q('[data-z]', dn); if (have && have.getAttribute('data-z') === key) return; if (have) have.remove();
    var z = zData(rec), box = el('div', 'nx221-z'); box.setAttribute('data-z', key);
    if (!z) { box.appendChild(el('div', 'zh', T('تقرير Z مش متاح لوردية قديمة من غير سجل فتح.', 'No Z report for a shift without an opening record.'))); }
    else zList(z).forEach(function (it) { var r = el('div', it[0] === 'h' ? 'zh' : it[0] === 's' ? 'zs' : 'zr'); r.appendChild(el('span', '', it[1])); if (it[2] !== '') r.appendChild(el('b', '', it[2])); box.appendChild(r); });
    dn.appendChild(box);
  }
  function wrapRows() {
    var o = w.__nxShiftRows213; if (typeof o !== 'function' || o.__r221) return !!(o && o.__r221);
    var f = function (rec, esc, tr) {
      var r = o.apply(this, arguments);
      try { if (rec && !blind()) { var z = zData(rec); if (z) zList(z).forEach(function (it) { r.rows += it[0] === 'h' ? '<tr><td colspan="2"><b>' + esc(it[1]) + '</b></td></tr>' : '<tr><td>' + (it[0] === 's' ? '<small>' + esc(it[1]) + '</small>' : esc(it[1])) + '</td><td>' + esc(it[2]) + '</td></tr>'; }); } } catch (e) { /* the base report stays */ }
      return r;
    };
    f.__r221 = 1; w.__nxShiftRows213 = f; return true;
  }

  /* ---------- 6. the big difference mark (approved view only) ---------- */
  function bigMark() {
    var dn = $('nxShDone'), cl = closings(), rec = cl[cl.length - 1]; if (!dn || !rec || blind()) { [].forEach.call(d.querySelectorAll('[data-big]'), function (x) { x.remove(); }); return; }
    if (Math.abs(Number(rec.diff) || 0) < BIG || q('[data-big]', dn)) return;
    var rows = dn.querySelectorAll('.r'), i, sp;
    for (i = 0; i < rows.length; i++) { sp = rows[i].firstElementChild; if (sp && /^(الفرق|Difference)$/.test(sp.textContent.trim())) { var b = rows[i].querySelector('b'); if (b) { b.appendChild(el('em', 'nx221-big', T('فرق كبير — محتاج مراجعة', 'Big difference — needs review'))); b.lastChild.setAttribute('data-big', '1'); } } }
  }

  /* ---------- the shared modal ---------- */
  function modal(id, title, wide) {
    var old = $(id); if (old) old.remove();
    var ov = el('div', 'nx221-ov'); ov.id = id; var box = el('div', 'nx221-box' + (wide ? ' wide' : '')); box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('dir', en() ? 'ltr' : 'rtl'); box.setAttribute('aria-label', title);
    var h = el('h3', '', title), x = el('button', 'x', '×'); x.type = 'button'; x.setAttribute('aria-label', T('إغلاق', 'Close')); box.appendChild(x); box.appendChild(h); ov.appendChild(box); d.body.appendChild(ov);
    var prev = d.activeElement;
    function shut() { ov.remove(); d.removeEventListener('keydown', key, true); try { if (prev && prev.isConnected) prev.focus(); } catch (e) {} }
    function key(e) { if (e.key === 'Escape' && $(id)) { e.stopPropagation(); e.preventDefault(); shut(); } }
    d.addEventListener('keydown', key, true); x.addEventListener('click', shut); ov.addEventListener('mousedown', function (e) { if (e.target === ov) shut(); });
    return { ov: ov, box: box, shut: shut };
  }

  /* ---------- 3. history ---------- */
  function histDlg() {
    if (blind()) return;
    var m = modal('nxHist', T('تاريخ الورديات', 'Shift history'), true), box = m.box, per = 'all', who = '';
    var bar = el('div', 'bar'), sel = el('select'); sel.id = 'nxHistWho'; sel.setAttribute('aria-label', T('الكاشير', 'Cashier'));
    var names = []; closings().forEach(function (r) { var n = String(r.cashier || ''); if (n && names.indexOf(n) < 0) names.push(n); });
    [['', T('كل الكاشيرات', 'All cashiers')]].concat(names.map(function (n) { return [n, n]; })).forEach(function (o) { var op = el('option', '', o[1]); op.value = o[0]; sel.appendChild(op); });
    var seg = el('div', 'seg'); seg.setAttribute('role', 'group');
    [['day', T('اليوم', 'Today')], ['week', T('الأسبوع', 'Week')], ['month', T('الشهر', 'Month')], ['all', T('الكل', 'All')]].forEach(function (p) { var b = el('button', '', p[1]); b.type = 'button'; b.setAttribute('data-per', p[0]); b.addEventListener('click', function () { per = p[0]; draw(); }); seg.appendChild(b); });
    bar.appendChild(sel); bar.appendChild(seg); box.appendChild(bar);
    var sum = el('div', 'sum'); sum.id = 'nxHistSum'; box.appendChild(sum); var list = el('div', 'list'); list.id = 'nxHistList'; box.appendChild(list);
    sel.addEventListener('change', function () { who = sel.value; draw(); });
    function draw() {
      [].forEach.call(seg.children, function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-per') === per ? 'true' : 'false'); });
      var now = Date.now(), t0 = new Date(); t0.setHours(0, 0, 0, 0); var from = per === 'day' ? t0.getTime() : per === 'week' ? now - 7 * 864e5 : per === 'month' ? now - 30 * 864e5 : 0;
      var rows = closings().filter(function (r) { return r && Number(r.at) >= from && (!who || String(r.cashier || '') === who); }).sort(function (a, b) { return b.at - a.at; });
      var net = 0, bigN = 0; rows.forEach(function (r) { var df = Number(r.diff); if (!isFinite(df)) df = (Number(r.counted) || 0) - (Number(r.expected) || 0); net += df; if (Math.abs(df) >= BIG) bigN++; });
      sum.textContent = T('فروق الفترة: صافي ', 'Period differences: net ') + (net > 0 ? '+' : net < 0 ? '−' : '') + m2(Math.abs(net)) + cur() + T(' — عدد التقفيلات ' + rows.length + ' — بفرق كبير ' + bigN, ' — closings ' + rows.length + ' — big ' + bigN);
      list.textContent = ''; if (!rows.length) list.appendChild(el('div', 'none', T('مفيش تقفيلات في الفترة دي.', 'No closings in this period.')));
      rows.forEach(function (r) {
        var df = Number(r.diff); if (!isFinite(df)) df = (Number(r.counted) || 0) - (Number(r.expected) || 0); df = Math.round(df * 100) / 100;
        var li = el('div', 'it'); li.setAttribute('data-hid', String(r.id));
        li.appendChild(el('div', 'h', fd(r.at) + ' — ' + (r.cashier || '—')));
        var n = el('div', 'n', T('المعدود ', 'Counted ') + m2(r.counted) + ' · ' + T('المتوقع ', 'Expected ') + m2(r.expected) + ' · ' + T('الفرق ', 'Difference ') + (df > 0 ? '+' : df < 0 ? '−' : '') + m2(Math.abs(df))); li.appendChild(n);
        if (Math.abs(df) >= BIG) { var bg = el('em', 'nx221-big', T('فرق كبير — محتاج مراجعة', 'Big difference — needs review')); n.appendChild(d.createTextNode(' ')); n.appendChild(bg); }
        var why = reasonOf(r); if (why) li.appendChild(el('div', 'y', T('السبب: ', 'Reason: ') + why));
        var pb = el('button', 'btn btn-secondary', T('طباعة تقرير', 'Print report')); pb.type = 'button'; pb.setAttribute('data-hp', String(r.id)); pb.addEventListener('click', function () { printOld(r); }); li.appendChild(pb);
        list.appendChild(li);
      });
    }
    draw(); sel.focus();
  }
  function printOld(rec) {
    if (blind()) return; var K1 = K(); if (!K1) return;
    var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }, tr = T;
    var ex = typeof w.__nxShiftRows213 === 'function' ? w.__nxShiftRows213(rec, esc, tr) : { rows: '' };
    var df = Math.round(((Number(rec.counted) || 0) - (Number(rec.expected) || 0)) * 100) / 100, o = K1.opensFor(rec.id) || {};
    var r2 = function (a, b) { return '<tr><td>' + a + '</td><td>' + b + '</td></tr>'; };
    var html = '<div class="nova-dr-head"><strong>' + esc(T('تقرير تقفيل وردية', 'Shift closing report')) + '</strong><div>' + esc(T('الكاشير', 'Cashier')) + ': ' + esc(rec.cashier || '—') + '</div><div>' + esc(T('اتفتحت', 'Opened')) + ': ' + (o.openedAt ? esc(fd(o.openedAt)) : '—') + '</div><div>' + esc(T('اتقفلت', 'Closed')) + ': ' + esc(fd(rec.at)) + '</div></div><h1>' + esc(T('تقرير تقفيل الوردية', 'Shift closing report')) + '</h1><table>'
      + r2(esc(T('رصيد الافتتاح', 'Opening float')), m2(rec.float) + cur()) + r2('<b>' + esc(T('المتوقع في الدرج', 'Expected in drawer')) + '</b>', '<b>' + m2(rec.expected) + cur() + '</b>') + r2(esc(T('النقدي المعدود', 'Counted cash')), m2(rec.counted) + cur()) + r2('<b>' + esc(T('الفرق', 'Difference')) + '</b>', '<b>' + (df > 0 ? '+' : df < 0 ? '−' : '') + m2(Math.abs(df)) + cur() + '</b>') + ex.rows + '</table>';
    var m = modal('novaDayReportModal', T('معاينة التقرير', 'Report preview')); m.box.className = 'nx-rep-box nx221-rep'; var sc = el('div', 'nx-rep-scroll'); sc.innerHTML = '<div id="novaDayReport" dir="rtl">' + html + '</div><div id="novaDayPrintMsg" role="alert"></div>'; m.box.appendChild(sc);
    var foot = el('div', 'nx-rep-foot'), go = el('button', 'btn btn-primary nova-return-btn', T('طباعة', 'Print')); go.id = 'novaDayPrintGo'; go.type = 'button'; foot.appendChild(go); m.box.appendChild(foot);
    go.addEventListener('click', function () { d.body.classList.add('nova-printing-report'); var done = function () { d.body.classList.remove('nova-printing-report'); w.removeEventListener('afterprint', done); }; w.addEventListener('afterprint', done); try { w.print(); } catch (e) { done(); } setTimeout(done, w.__novaPrintFallbackMs || 60000); });
    go.focus({ preventScroll: true });
    try { K1.alog('shprint', { r: T('معاينة / طباعة تقرير تقفيل قديم — ' + (rec.cashier || '') + ' — ' + fd(rec.at), 'Old closing report preview / print'), by: K1.whoName() || K1.curAp(), ap: K1.curAp(), unv: true }); } catch (e) {}
  }

  /* ---------- 4. cash moves ---------- */
  function mvDlg(kind) {
    var K1 = K(); if (!K1 || $('nxMvDlg')) return;
    if (!isOpen()) { K1.toast(T('الوردية مقفولة — افتح وردية الأول.', 'The shift is closed — open a shift first.'), { kind: 'err' }); return; }
    var isIn = kind === 'in', m = modal('nxMvDlg', isIn ? T('إيداع في الدرج (زيادة عهدة)', 'Deposit into the drawer') : T('تحويل من الدرج للخزنة', 'Transfer from the drawer to the vault')), f = el('form'); f.noValidate = true;
    f.innerHTML = '<label for="nxMvAmt"></label><input id="nxMvAmt" type="text" inputmode="decimal" autocomplete="off"><label for="nxMvWhy"></label><input id="nxMvWhy" type="text" maxlength="120" autocomplete="off"><div class="e" role="alert"></div><div class="a"><button type="submit" class="btn btn-primary" id="nxMvGo"></button><button type="button" class="btn btn-secondary" data-no></button></div>';
    m.box.appendChild(f); q('label[for=nxMvAmt]', f).textContent = T('المبلغ (ج.م)', 'Amount'); q('label[for=nxMvWhy]', f).textContent = T('السبب (لازم)', 'Reason (required)'); q('[data-no]', f).textContent = T('إلغاء', 'Cancel');
    var amt = $('nxMvAmt'), why = $('nxMvWhy'), go = $('nxMvGo'), er = q('.e', f), bsy = false;
    function ready() { var r = amt.value.trim(); if (!r) return T('اكتب المبلغ الأول', 'Type the amount'); if (!/^\d+(\.\d{1,2})?$/.test(r) || !(Number(r) > 0)) return T('المبلغ مش مظبوط', 'Bad amount'); if (!why.value.trim()) return T('اكتب السبب', 'Type the reason'); return ''; }
    function sync() { var r = ready(); go.textContent = r || (isIn ? T('سجّل الإيداع', 'Record the deposit') : T('سجّل التحويل للخزنة', 'Record the transfer')); go.classList.toggle('nx-notready', !!r); }
    amt.addEventListener('input', function () { amt.value = amt.value.replace(/[٠-٩]/g, function (x) { return String(x.charCodeAt(0) - 1632); }).replace(/[٫,]/g, '.'); sync(); }); why.addEventListener('input', sync);
    q('[data-no]', f).addEventListener('click', m.shut);
    f.addEventListener('submit', function (e) {
      e.preventDefault(); var r = ready(); if (r) { er.textContent = r; (amt.value.trim() && !why.value.trim() ? why : amt).focus(); return; }
      if (bsy) return; bsy = true; var a = Math.round(Number(amt.value.trim()) * 100) / 100, wy = why.value.trim(), cn = K1.whoName();
      K1.askAp({ title: isIn ? T('اعتماد إيداع في الدرج', 'Approve a drawer deposit') : T('اعتماد تحويل للخزنة', 'Approve a vault transfer'), message: T('المبلغ: ' + m2(a) + ' ج.م — السبب: ' + wy + '\nالمعتمد لازم يكون شخص غير الكاشير الحالي. الحركة بتتسجل في سجل النشاط وبتتحسب في المتوقع في الدرج.', 'Amount ' + m2(a) + ' — ' + wy), fresh: true }).then(function (ap) {
        bsy = false; if (!ap) { er.textContent = T('الحركة ما اتسجلتش: لازم اعتماد', 'Not saved: needs an approval'); return; }
        if (K1.sameP(ap.by, cn)) { er.textContent = T('المعتمد لازم يكون غير الكاشير الحالي', 'The approver must be someone else'); return; }
        recordMove(kind, a, wy, ap, cn); m.shut(); K1.toast((isIn ? T('اتسجل إيداع ', 'Deposit recorded ') : T('اتحوّل للخزنة ', 'Moved to the vault ')) + m2(a) + ' ' + T('ج.م — اعتمده ', 'EGP — approved by ') + ap.by, { ms: 8000 });
      }, function () { bsy = false; er.textContent = T('تعذر فتح الاعتماد، حاول تاني', 'Could not open the approval'); });
    });
    sync(); amt.focus();
  }
  function recordMove(kind, a, why, ap, cn) {
    var K1 = K(), at = Date.now(), L = J(MV, []); if (!Array.isArray(L)) L = [];
    var rec = { id: 'mv' + at + Math.floor(Math.random() * 1000), sid: K1.sid(), kind: kind, amount: a, why: why, by: ap.by, unv: !!ap.unv, cashier: cn, at: at }; L.push(rec); S(MV, L.slice(-300));
    if (kind === 'out') { var vm = J('nova-rx-vault-moves-v1', []); if (!Array.isArray(vm)) vm = []; vm.push({ id: 'vm-' + at + '-' + Math.floor(Math.random() * 10000), type: 'drawer_in', amount: a, amountCents: Math.round(a * 100), reason: why, shiftRef: null, by: ap.by, role: '', at: at, date: '', shiftMoveId: rec.id }); S('nova-rx-vault-moves-v1', vm); }
    K1.alog(kind === 'in' ? 'إيداع في الدرج' : 'تحويل من الدرج للخزنة', { r: (kind === 'in' ? T('إيداع في الدرج ', 'Drawer deposit ') : T('تحويل من الدرج للخزنة ', 'Drawer to vault ')) + m2(a) + ' ' + T('ج.م — السبب: ', 'EGP — reason: ') + why + ' — ' + T('اعتمد ', 'by ') + ap.by + ' — ' + fd(at), a: a, by: cn, ap: ap.by, unv: !!ap.unv, why: why });
    poke(); try { if (K1.tick) K1.tick(); } catch (e) {} paint();
    return rec;
  }

  /* ---------- 5. handover ---------- */
  function handCounts() {
    var p = [], h = pending('held'), v = pending('dlv'), x = pending('exp');
    if (h > 0) p.push(h + T(h === 1 ? ' فاتورة معلقة' : ' فواتير معلقة', ' held invoices'));
    if (v > 0) p.push(v + T(v === 1 ? ' طلب توصيل لسه ما اتسلمش' : ' طلبات توصيل لسه ما اتسلمتش', ' deliveries not delivered'));
    if (x > 0) p.push(x + T(x === 1 ? ' مصروف مستني اعتماد' : ' مصروفات مستنية اعتماد', ' expenses awaiting approval'));
    return p.length ? T('قبل الإقفال: ', 'Before closing: ') + p.join(' · ') + '.' : '';
  }
  function handNote() {
    var s = st(), oa = Number(s.openedAt) || 0; if (!oa || !isOpen()) return null;
    var cl = closings().filter(function (r) { return r && Number(r.at) <= oa; }), rec = cl[cl.length - 1];
    if (!rec || !String(rec.note || '').trim()) return null; var done = J(HD, {}) || {}; if (done[rec.id]) return null; return rec;
  }

  /* ---------- the host column: notices, buttons, counters, the shift's moves ---------- */
  function host() { var r = q('#novaPageView .nx-rail'); if (r && r.getClientRects().length) return r; var c = $('novaShiftClose'); return c && c.parentNode && c.getClientRects().length ? c.parentNode : (r || null); } /* no rail (phone): the block sits right under the shift card, always laid out */
  function paint() {
    var onS = !!$('novaShiftClose'), h = onS ? host() : null, box = $('nxSh221');
    if (!h || !onS) { if (box) box.remove(); return; }
    if (!box || box.parentNode !== h) { if (box) box.remove(); box = el('div', ''); box.id = 'nxSh221'; if (h.classList.contains('nx-rail')) h.insertBefore(box, h.firstChild); else { var cd = $('novaShiftClose'); h.insertBefore(box, cd && cd.parentNode === h ? cd.nextSibling : null); } }
    var open = isOpen(), bl = blind(), parts = [], s = st(), K1 = K();
    var hn = handNote(); if (hn) parts.push('<div class="nx221-note" role="status" data-hand="' + hn.id + '"><b></b><span></span><button type="button" data-page="shift" class="btn btn-secondary" data-hand-ok></button></div>');
    var age = open && Number(s.openedAt) ? Date.now() - Number(s.openedAt) : 0;
    if (open && age >= 12 * 36e5) parts.push('<div class="nx221-calm" role="status" data-age></div>');
    if (open) parts.push('<div class="nx221-btns"><button type="button" data-page="shift" class="btn btn-secondary" id="nxMvIn"></button><button type="button" data-page="shift" class="btn btn-secondary" id="nxMvOut"></button></div>');
    if (!bl) parts.push('<div class="nx221-btns"><button type="button" data-page="shift" class="btn btn-secondary" id="nxHistGo"></button></div>');
    if (open && !bl) parts.push('<div class="nx221-live" data-live></div><div class="nx221-mv" data-mvl></div>');
    var sig = parts.join('') + '|' + (hn ? hn.id : '') + '|' + en(); if (box.getAttribute('data-sig') !== sig) { box.innerHTML = parts.join(''); box.setAttribute('data-sig', sig); }
    var e1;
    if (hn && (e1 = q('[data-hand]', box))) { q('b', e1).textContent = T('ملاحظة تقفيل الوردية اللي قبلك (' + (hn.cashier || '—') + '): ', 'Note from the previous closing (' + (hn.cashier || '—') + '): '); q('span', e1).textContent = String(hn.note).trim(); q('[data-hand-ok]', e1).textContent = T('قريت الملاحظة — اقفل', 'I read it — dismiss'); }
    if ((e1 = q('[data-age]', box))) e1.textContent = T('الوردية مفتوحة من ' + Math.floor(age / 36e5) + ' ساعة.', 'This shift has been open for ' + Math.floor(age / 36e5) + ' hours.');
    if ((e1 = $('nxMvIn'))) e1.textContent = T('إيداع في الدرج', 'Deposit into the drawer'); if ((e1 = $('nxMvOut'))) e1.textContent = T('تحويل للخزنة', 'Transfer to the vault'); if ((e1 = $('nxHistGo'))) e1.textContent = T('تاريخ الورديات', 'Shift history');
    if (open && !bl) {
      var from = Number(s.openedAt) || 0, sales = 0, rets = 0, exps = 0;
      try { sales = (w.novaSales.uiList ? w.novaSales.uiList(from) : w.novaSales.list()).filter(function (x) { return x && toMs(x.at) >= from; }).length; rets = (w.novaSales.uiReturns ? w.novaSales.uiReturns() : w.novaSales.returns()).filter(function (x) { return x && toMs(x.at) >= from; }).length; } catch (e) {}
      exps = (J(DEX, []) || []).filter(function (x) { return x && String(x.sid) === String(from) && !x.voided; }).length;
      var lv = q('[data-live]', box); if (lv) { var tx = T('فواتير الوردية: ' + sales + ' · مرتجعات: ' + rets + ' · مصروفات: ' + exps + ' · توصيل معلق: ' + pending('dlv'), 'Invoices ' + sales + ' · returns ' + rets + ' · expenses ' + exps + ' · delivery pending ' + pending('dlv')); if (lv.textContent !== tx) lv.textContent = tx; }
      var ml = q('[data-mvl]', box); if (ml) { var mv = (J(MV, []) || []).filter(function (x) { return x && String(x.sid) === String(from) && !x.voided; }), msig = JSON.stringify(mv.map(function (x) { return x.id; })); if (ml.getAttribute('data-s') !== msig) { ml.setAttribute('data-s', msig); ml.textContent = ''; if (mv.length) ml.appendChild(el('div', 'mh', T('حركات كاش الوردية', 'Shift cash moves'))); mv.forEach(function (x) { var li = el('div', 'mi'); li.setAttribute('data-mv', x.kind); li.appendChild(el('b', '', (x.kind === 'in' ? T('إيداع ', 'Deposit ') : T('تحويل للخزنة ', 'To vault ')) + (x.kind === 'in' ? '+' : '−') + m2(x.amount) + cur())); li.appendChild(el('span', '', ' ' + (x.why || '') + ' — ' + T('اعتمد ', 'by ') + (x.by || '—') + ' — ' + fd(x.at))); ml.appendChild(li); }); } }
    }
    if (K1) { /* nothing else to wire: the clicks are delegated below */ }
  }
  d.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('#nxMvIn,#nxMvOut,#nxHistGo,[data-hand-ok]') : null; if (!t) return; e.stopPropagation(); /* the rail carries data-page=reports: the page-door gate must not take these presses */
    if (t.id === 'nxMvIn') mvDlg('in'); else if (t.id === 'nxMvOut') mvDlg('out'); else if (t.id === 'nxHistGo') histDlg();
    else { var b = t.closest('[data-hand]'), id = b && b.getAttribute('data-hand'); if (id) { var dn = J(HD, {}) || {}; dn[id] = 1; S(HD, dn); paint(); } }
  });

  /* ---------- 7 / 8. small frictions ---------- */
  var wasShift = true, awayN = 0;
  function frictions() {
    var lb = q('label[for=novaShiftFloat]'); if (lb && /^(رصيد افتتاح الدرج|Opening float)$/.test(lb.textContent.trim())) lb.textContent = T('رصيد أول الوردية (العهدة)', 'Opening float (custody)');
    var open = isOpen(); [].forEach.call(d.querySelectorAll('[id=novaShiftExpGo]'), function (eb) {
      var why = eb.nextElementSibling && eb.nextElementSibling.hasAttribute('data-expno') ? eb.nextElementSibling : null;
      if (!open) { if (!eb.disabled) { eb.disabled = true; eb.setAttribute('aria-disabled', 'true'); } if (!why) { why = el('small', 'nx221-why', T('افتح الوردية الأول', 'Open a shift first')); why.setAttribute('data-expno', '1'); eb.after(why); } }
      else { if (eb.disabled) { eb.disabled = false; eb.removeAttribute('aria-disabled'); } if (why) why.remove(); }
    });
    var df = $('novaShiftDiff'); if (df) { var hid = open && !blind(); if (hid && df.style.getPropertyValue('visibility') !== 'hidden') df.style.setProperty('visibility', 'hidden', 'important'); else if (!hid && df.style.getPropertyValue('visibility') === 'hidden') df.style.removeProperty('visibility'); } /* 8b: an approved session sees no live «الفرق» while counting */
    var ap = d.body.dataset.activePage || '', onSh = false; try { onSh = !!(w.__nxK && w.__nxK.scope && w.__nxK.scope() === 'shift'); } catch (e) {} /* the shift screen is page «reports» with the shift view: ask the owner-controls scope, not the page name */
    if (onSh) { wasShift = true; awayN = 0; } else if (ap && wasShift && ++awayN >= 2) { wasShift = false; try { if (w.__nxK && w.__nxK.lock) w.__nxK.lock('shift'); } catch (e) {} } /* the shift approval ends when the shift screen is left */
  }
  function wrapApproval() {
    var A = w.novaSaleApproval; if (!A || typeof A.request !== 'function') return false; if (A.request.__r221) return true;
    var o = A.request; A.request = function () {
      var p = o.apply(this, arguments);
      [150, 450, 900].forEach(function (ms) { setTimeout(function () { var u = $('novaSaUser'); if (u && !u.value && !u.__r221) { var n = ''; try { n = localStorage.getItem(LA) || ''; } catch (e) {} if (n) { u.value = n; u.dispatchEvent(new Event('input', { bubbles: true })); u.__r221 = 1; try { u.select(); } catch (e2) {} } } }, ms); });
      try { Promise.resolve(p).then(function (a) { var n = a && a.approvedBy ? String(a.approvedBy).trim() : ''; if (n) try { localStorage.setItem(LA, n); } catch (e) {} }); } catch (e) {}
      return p;
    };
    A.request.__r221 = 1; return true;
  }

  /* ---------- look ---------- */
  var css = '#nxSh221{display:flex;flex-direction:column;gap:8px;margin:8px 0}#nxSh221:empty{display:none}'
    + '.nx221-note{background:#eff8ff;border:1px solid #84caff;border-radius:10px;padding:10px 12px;font-size:15px;line-height:1.5;color:#1d2939}.nx221-note b{display:block;margin-bottom:2px}.nx221-note button{margin-top:8px;min-height:44px;width:100%}'
    + '.nx221-calm{background:#fffaeb;border:1px solid #fedf89;border-radius:10px;padding:8px 12px;font-size:15px;color:#7a4300;font-weight:700}'
    + '.nx221-btns{display:flex;flex-direction:column;gap:6px}.nx221-btns button{min-height:44px;width:100%;text-align:start}'
    + '.nx221-live{font-size:14px;color:#344054;background:#f2f4f7;border-radius:8px;padding:6px 10px;line-height:1.5}.nx221-mv .mh{font-weight:800;font-size:14px;margin:4px 0}.nx221-mv .mi{font-size:14px;line-height:1.45;border-top:1px solid #eaecf0;padding:4px 0}.nx221-mv .mi b{display:block}'
    + '.nx221-why{display:block;font-size:13px;color:#b42318;margin-top:2px}'
    + '@media(max-width:800px){html body #novaPageView[data-view=shift]:not(#a#a#a#a#a#a#a#a#a#a):not(#a#a#a#a#a#a#a#a#a#a) #nxShTop{right:8px!important;left:8px!important;max-width:calc(100vw - 16px)!important;gap:8px!important}html body #novaPageView[data-view=shift]:not(#a#a#a#a#a#a#a#a#a#a):not(#a#a#a#a#a#a#a#a#a#a) #nxShTop .w{min-width:0!important;max-width:100%!important;flex:1 1 auto!important;font-size:15px!important;padding:5px 8px!important}html body #novaPageView[data-view=shift]:not(#a#a#a#a#a#a#a#a#a#a):not(#a#a#a#a#a#a#a#a#a#a) #nxShTop .nx-lk{min-width:0!important;flex:0 0 auto}#nxSh221{margin:10px 0}html body #nxScopeChip:not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a){bottom:66px!important;left:8px!important}}'
    + '.nx221-z{margin-top:8px;border-top:2px solid #d0d5dd;padding-top:6px}.nx221-z .zh{font-weight:800;font-size:15px;margin:8px 0 2px;color:#101828}.nx221-z .zr,.nx221-z .zs{display:flex;justify-content:space-between;gap:10px;font-size:15px;line-height:1.5;border-bottom:1px solid #eaecf0;padding:2px 0}.nx221-z .zs{font-size:14px;color:#475467;padding-inline-start:12px}.nx221-z b{white-space:nowrap}'
    + '.nx221-big{font-style:normal;font-weight:800;color:#b42318;background:#fef3f2;border:1px solid #fda29b;border-radius:999px;padding:0 8px;margin-inline-start:8px;font-size:13px;white-space:nowrap;display:inline-block}'
    + '.nx221-ov{position:fixed;inset:0;background:rgba(16,24,40,.55);z-index:100000;display:flex;align-items:center;justify-content:center;padding:12px}.nx221-box{position:relative;background:#fff;color:#101828;border-radius:14px;padding:16px 16px 14px;width:min(460px,100%);max-height:92vh;overflow:auto;box-sizing:border-box}.nx221-box.wide{width:min(720px,100%)}.nx221-box h3{margin:0 0 10px;font-size:18px}.nx221-box .x{position:absolute;inset-block-start:8px;inset-inline-end:10px;border:0;background:none;font-size:26px;min-width:44px;min-height:44px;cursor:pointer}'
    + '.nx221-box label{display:block;font-weight:700;margin:8px 0 4px}.nx221-box input[type=text],.nx221-box select{width:100%;box-sizing:border-box;min-height:44px;font-size:16px;padding:6px 10px;border:1px solid #98a2b3;border-radius:8px}.nx221-box .e{color:#b42318;min-height:20px;font-size:14px;margin-top:4px}.nx221-box .a{display:flex;gap:8px;margin-top:8px}.nx221-box .a button{min-height:44px;flex:1}'
    + '.nx221-box .bar{display:flex;flex-wrap:wrap;gap:8px;margin:6px 0}.nx221-box .bar select{flex:1 1 160px;width:auto}.nx221-box .seg{display:flex;gap:4px;flex-wrap:wrap}.nx221-box .seg button{min-height:44px;padding:0 12px;border:1px solid #98a2b3;background:#fff;border-radius:8px;font-size:15px}.nx221-box .seg button[aria-pressed=true]{background:#101828;color:#fff}'
    + '.nx221-box .sum{background:#f2f4f7;border-radius:8px;padding:8px 10px;margin:6px 0;font-weight:700;font-size:15px}.nx221-box .it{border-top:1px solid #eaecf0;padding:8px 0}.nx221-box .it .h{font-weight:800}.nx221-box .it .n,.nx221-box .it .y{font-size:15px;line-height:1.5;margin:2px 0}.nx221-box .it button{min-height:44px;margin-top:4px}'
    + '.nx221-rep{width:min(620px,100%);background:#fff;border-radius:14px}.nx221-rep .nx-rep-scroll{padding:8px 12px;overflow:auto;max-height:70vh}.nx221-rep .nx-rep-foot{display:flex;gap:8px;padding:8px 12px}';
  var stl = d.createElement('style'); stl.id = 'nxSh221css'; stl.textContent = css; d.head.appendChild(stl);

  function tick() { if (!K()) return; [wrapRows, wrapApproval, paint, zCard, bigMark, frictions].forEach(function (f) { try { f(); } catch (e) { /* the shift screen keeps working */ }}); }
  w.__nxSh221 = { handCounts: handCounts, zData: zData, zList: zList, tick: tick, recordMove: recordMove, deposits: deposits };
  setInterval(tick, 400); d.addEventListener('input', function () { setTimeout(tick, 0); }, true);
})();
