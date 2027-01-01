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
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  /* R228 7 — PREVIEW ONLY (the preview host and localhost; it does nothing anywhere else, and nothing without the parameter): «/?demo-old-shift=1» makes the shift open from 13 h 01 min ago (a demo shift «معاينة» is opened when none is) so the >12 h notice can be checked with the mouse; «/?demo-old-shift=0» puts back exactly what the browser held before (a backup is kept once, under one key). The page reloads once without the parameter. */
  (function () { var m = /[?&]demo-old-shift=([01])\b/.exec(location.search); if (!m || !/^(nova-rx-fb1218\.|127\.0\.0\.1$|localhost$)/.test(location.hostname)) return; var BK = 'nova-rx-demo-old-shift-bak', K1 = 'nova-rx-shift-v1', K2 = 'nova-rx-shift-closings-v1', bk = J(BK, null); try { if (m[1] === '0') { if (bk) { [[K1, bk.a], [K2, bk.b]].forEach(function (x) { if (x[1] == null) localStorage.removeItem(x[0]); else localStorage.setItem(x[0], x[1]); }); localStorage.removeItem(BK); } } else { if (!bk) localStorage.setItem(BK, JSON.stringify({ a: localStorage.getItem(K1), b: localStorage.getItem(K2) })); var s = st(), ms = Date.now() - (13 * 36e5 + 6e4); if (Number(s.openedAt)) s.openedAt = ms; else s = { float: 0, openedAt: ms, openedBy: 'معاينة', cashier: 'كاشير المعاينة' }; delete s.closedId; delete s.closedAt; var cl = closings(), last = cl.length ? Number(cl[cl.length - 1].at) || 0 : 0; if (last >= ms) { var dl = last - ms + 6e4; cl.forEach(function (z) { ['at', 'closeApAt', 'reasonAt', 'openedAt'].forEach(function (f) { if (Number(z[f])) z[f] = Number(z[f]) - dl; }); }); localStorage.setItem(K2, JSON.stringify(cl)); } localStorage.setItem(K1, JSON.stringify(s)); } } catch (e) { /* kept */ } location.replace(location.pathname + '#shift'); })();
  /* R228 6: a closing reprinted from the history carries THE SAME header as the main-road print — the pharmacy's name / owner / branch, the cashier of that closing and its closing time (one Z document, not two copies) */
  function mainHdr(rec) { var P = w.novaPharmacyProfile, prof = P && P.get ? P.get() : null, cust = !!(P && P.isCustomized && P.isCustomized()), nm = (prof && prof.name) || ((d.querySelector('.pharmacy-banner-copy strong') || {}).textContent) || 'صيدليتك', ow = prof && prof.owner !== undefined ? prof.owner : ((d.querySelector('.pharmacy-banner-copy span') || {}).textContent || ''), br = (prof && prof.branch) || T('الفرع الرئيسي', 'Main branch'), ca = new Date(Number(rec.at)), cl = w.NovaFmt ? w.NovaFmt.formatDateTime(ca) : ca.toLocaleString(); return '<div class="nova-dr-head" data-dr="header"><strong class="nova-dr-ph">' + esc(nm) + '</strong>' + (ow ? '<div>' + esc(ow) + '</div>' : '') + (cust && prof && prof.phone ? '<div>' + T('الهاتف', 'Phone') + ': <span dir="ltr">' + esc(prof.phone) + '</span></div>' : '') + (cust && prof && prof.address ? '<div>' + esc(prof.address) + '</div>' : '') + '<div>' + T('الفرع', 'Branch') + ': ' + esc(br) + '</div><div>' + T('الكاشير', 'Cashier') + ': ' + esc(rec.cashier || '—') + '</div><div>' + T('وقت الإغلاق', 'Closing time') + ': ' + esc(cl) + '</div></div>'; }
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
  function winOf(rec) {
    var o = K() && K().opensFor(rec.id), from = Number(o && o.openedAt) || Number(rec.openedAt) || 0, fb = false;
    if (!from) { var cl = closings(), i; for (i = 0; i < cl.length; i++) if (cl[i] && cl[i].id === rec.id) break; if (i > 0 && i < cl.length && Number(cl[i - 1].at)) from = Number(cl[i - 1].at); fb = !!from; } /* no opening record: the shift began when the one before it was closed */
    return { from: from, to: Number(rec.at) || Date.now(), sid: String(from), fb: fb };
  }
  function curRec() { var s0 = st(), oa = Number(s0.openedAt) || 0; return oa && isOpen() ? { id: 'cur', cashier: s0.cashier || s0.openedBy || '', openedAt: oa, at: Date.now(), isOpen: true } : null; } /* the shift that is open right now, as a record the Z can read */
  function mkey(m) { m = String(m || ''); return m === 'cash' ? 'cash' : m === 'card' ? 'card' : (m === 'wallet' || m === 'instapay' || m === 'fawry') ? 'wallet' : m === 'credit' ? 'credit' : m === 'cod' ? 'cod' : ''; }
  function pending(kind) {
    try {
      if (kind === 'held') { var h = J('nova-rx-held-invoices-v1', []); return Array.isArray(h) ? h.length : (h && typeof h === 'object' ? Object.keys(h).length : 0); }
      if (kind === 'dlv') { var b = w.novaDelivery && w.novaDelivery.board && w.novaDelivery.board(); if (!b || !Array.isArray(b.jobs)) return null; /* offline / no backend answer: UNKNOWN, never a zero */ var jobs = b.jobs; return jobs.filter(function (j) { return ['preparing', 'ready', 'assigned', 'out', 'failed'].indexOf(j.status) >= 0; }).length; }
      if (kind === 'exp') return w.novaExpenses && w.novaExpenses.list ? w.novaExpenses.list().filter(function (x) { return x && x.status === 'draft'; }).length : 0;
    } catch (e) { return kind === 'dlv' ? null : 0; }
    return 0;
  }
  function lineNet(sale, l) {
    var g = (Number(l.price) || 0) * (Number(l.qty) || 0), gs = (sale.lines || []).reduce(function (a, x) { return a + (Number(x.price) || 0) * (Number(x.qty) || 0); }, 0), sd = Number(sale.discount) || 0;
    return g - (Number(l.discount) || 0) - (gs > 0 ? sd * g / gs : 0);
  }
  function zData(rec) {
    var wn = winOf(rec); if (!wn.from) return null;
    var inw = function (ms) { return isFinite(ms) && ms >= wn.from && ms <= wn.to; };
    var sales = []; try { sales = (w.novaSales.uiList ? w.novaSales.uiList(wn.from) : w.novaSales.list()).filter(function (x) { return x && inw(toMs(x.at)); }); } catch (e) {}
    var rets = []; try { rets = (w.novaSales.uiReturns ? w.novaSales.uiReturns() : w.novaSales.returns()).filter(function (x) { return x && inw(toMs(x.at)); }); } catch (e) {}
    var z = { total: 0, n: sales.length, m: { cash: { n: 0, a: 0 }, card: { n: 0, a: 0 }, wallet: { n: 0, a: 0 }, credit: { n: 0, a: 0 }, cod: { n: 0, a: 0 } }, disc: 0, ret: { n: rets.length, a: 0 }, exp: [], expT: 0, ptsE: 0, ptsR: 0, items: [], hours: [], collect: { n: 0, a: 0 }, moves: [], retNo: 0, retNoN: 0, fb: !!wn.fb, apName: '', apAt: 0, apNone: 0 };
    if (rec.id !== 'cur') { z.apName = String(rec.closeAp || rec.reasonBy || ''); z.apAt = z.apName ? Number(rec.closeApAt || (rec.closeAp ? rec.at : rec.reasonAt)) || 0 : 0; z.apNone = !z.apName && !(Number(rec.diff) || 0) ? 1 : 0; }
    var by = {}, hh = {};
    sales.forEach(function (x) {
      var tot = Number(x.total) || 0; z.total += tot; z.disc += typeof w.novaSaleDisc === 'function' ? Number(w.novaSaleDisc(x)) || 0 : (Number(x.discount) || 0);
      var tn = Array.isArray(x.tenders) && x.tenders.length ? x.tenders : [{ method: x.payment || 'cash', amount: tot }], seen = {};
      tn.forEach(function (t) { var k = mkey(t && t.method); if (!k) return; z.m[k].a += Number(t.amount) || 0; if (!seen[k]) { seen[k] = 1; z.m[k].n++; } });
      z.ptsE += Number(x.pointsEarned) || 0; z.ptsR += Number(x.pointsRedeemed) || 0;
      (x.lines || []).forEach(function (l) { var nm = String(l.name || '—'), o = by[nm] || (by[nm] = { name: nm, q: 0, v: 0 }); o.q += Number(l.qty) || 0; o.v += lineNet(x, l); });
      var hr = new Date(toMs(x.at)).getHours(), ho = hh[hr] || (hh[hr] = { h: hr, n: 0, a: 0 }); ho.n++; ho.a += tot;
    });
    var allS = {}; try { (w.novaSales.list() || []).forEach(function (x) { if (x && x.id != null) allS[x.id] = x; }); } catch (e) {}
    rets.forEach(function (r) {
      z.ret.a += Number(r.amount) || 0;
      var sl = allS[r.saleId], hit = false;
      if (sl && Array.isArray(sl.lines)) (r.lines || []).forEach(function (rl) { var l = sl.lines[rl && rl.idx], qn = Number(rl && rl.qty) || 0; if (!l || !qn) return; hit = true; var nm = String(l.name || '—'), o = by[nm] || (by[nm] = { name: nm, q: 0, v: 0 }), lq = Number(l.qty) || 1; o.q -= qn; o.v -= lineNet(sl, l) * qn / lq; }); /* the returned part leaves the item */
      if (!hit) { z.retNo += Number(r.amount) || 0; z.retNoN++; } /* R223 8: a return with no item detail can't leave an item — it gets its own line under the top 5 */
    });
    /* top 5 by the NET value: line price × qty − the line discount − the line's share of the invoice discount − what was returned */
    z.items = Object.keys(by).map(function (k) { by[k].q = Math.round(by[k].q * 1000) / 1000; by[k].v = Math.round(by[k].v * 100) / 100; return by[k]; }).filter(function (x) { return x.q > 0 || x.v > 0; }).sort(function (a, b) { return b.v - a.v || b.q - a.q; }).slice(0, 5);
    try { /* R223 5: invoice numbers missing between the first and the last sale of the window — each says why (cancelled) or that the number was never used */
      var ns = {}, cn = {}, lo = 1e12, hi = 0, pad6 = function (k) { return 'S-' + ('000000' + k).slice(-6); };
      (w.novaSales.list() || []).forEach(function (x) { var m = /^S-0*(\d+)$/.exec(String(x && x.number || '')); if (m) ns[m[1]] = 1; });
      (J('nova-rx-cancelled-v1', []) || []).forEach(function (x) { var m = /^S-0*(\d+)$/.exec(String(x && x.number || '')); if (m) cn[m[1]] = 1; });
      sales.forEach(function (x) { var m = /^S-0*(\d+)$/.exec(String(x.number || '')); if (m) { lo = Math.min(lo, +m[1]); hi = Math.max(hi, +m[1]); } });
      z.gaps = []; for (var k = lo + 1; k < hi && z.gaps.length < 30; k++) if (!ns[k]) z.gaps.push([pad6(k), cn[k] ? 'c' : 'u']);
    } catch (e) { z.gaps = []; }
    z.opdn = rec.openDn || (function () { var o = J('nova-rx-shift-opdn-v1', null); return o && String(o.sid) === wn.sid ? o : null; })();
    z.hours = Object.keys(hh).map(function (k) { return hh[k]; }).sort(function (a, b) { return a.h - b.h; });
    ((rec.drawerExp || (J(DEX, []) || []).filter(function (x) { return x && String(x.sid) === wn.sid; })) || []).forEach(function (x) { if (!x) return; z.exp.push(x); if (!x.voided) z.expT += Number(x.amount) || 0; });
    try { var lg = J('nova.credit', null), rv = {}; if (lg && Array.isArray(lg.moves)) { lg.moves.forEach(function (m) { if (m && m.type === 'reversal' && m.target) rv[m.target] = 1; }); lg.moves.forEach(function (m) { if (m && m.type === 'collection' && !rv[m.id] && inw(toMs(m.at))) { z.collect.n++; z.collect.a += m.parts ? Object.keys(m.parts).reduce(function (s, k) { return s + (Number(m.parts[k]) || 0); }, 0) : (Number(m.cents) || 0) / 100; } }); } } catch (e) {}
    z.moves = (J(MV, []) || []).filter(function (x) { return x && !x.voided && (String(x.sid) === wn.sid || inw(Number(x.at))); });
    return z;
  }
  var DN = [['200', 200], ['100', 100], ['50', 50], ['20', 20], ['10', 10], ['5', 5], ['1', 1]];
  function dnText(o) { var a = []; DN.forEach(function (x) { if (o.counts && o.counts[x[0]] > 0) a.push(o.counts[x[0]] + '×' + x[0]); }); if (o.counts && o.counts.coins > 0) a.push(T('عملات ', 'coins ') + m2(o.counts.coins)); return a.join(' + ') + ' = ' + m2(o.total) + cur() + (o.edited ? T(' (رصيد الافتتاح اتعدّل يدويًا إلى ', ' (float edited by hand to ') + m2(o.float) + cur() + ')' : ''); }
  /* what the Z says, as [type, label, value] — one list feeds the card and the print */
  function zList(z) {
    var c = cur(), L = [], M = z.m, inv = T('فاتورة', 'inv.'), am = function (o) { return m2(o.a) + c + ' (' + o.n + ' ' + inv + ')'; };
    var live = z.exp.filter(function (x) { return !x.voided; }).length;
    L.push(['h', T('تقرير Z — إجماليات الوردية', 'Z report — shift totals'), '']);
    if (z.fb) L.push(['s', T('من آخر تقفيل — مفيش سجل فتح للوردية دي', 'From the last closing — this shift has no opening record'), '']);
    /* R227 3: no approver row in the Z — the closing's own «معتمد التقفيل» line (name + time) and the signature carry it, once */
    L.push(['s', z.opdn ? T('عدّ رصيد الافتتاح بالفئات: ', 'Opening float count: ') + dnText(z.opdn) : T('رصيد الافتتاح: اتكتب من غير عدّ بالفئات', 'Opening float: typed without a notes-and-coins count'), '']);
    L.push(['r', T('إجمالي مبيعات الوردية', 'Shift sales total'), m2(z.total) + c]);
    L.push(['r', T('عدد الفواتير', 'Invoices'), String(z.n)]);
    L.push(['r', T('أرقام فواتير ناقصة في التسلسل', 'Invoice numbers missing from the sequence'), String((z.gaps || []).length)]);
    (z.gaps || []).forEach(function (g) { L.push(['s', g[0] + ' — ' + (g[1] === 'c' ? T('فاتورة ملغاة', 'cancelled invoice') : T('رقم اتسحب ولم تُحفظ به فاتورة (فتح الشاشة من غير بيع)', 'number issued but no invoice saved (screen opened with no sale)')), '']); });
    L.push(['r', T('متوسط الفاتورة', 'Average invoice'), m2(z.n ? z.total / z.n : 0) + c]);
    L.push(['r', T('نقدي', 'Cash'), am(M.cash)]); L.push(['r', T('فيزا', 'Card'), am(M.card)]); L.push(['r', T('محفظة', 'Wallet'), am(M.wallet)]); L.push(['r', T('آجل', 'On account'), am(M.credit)]);
    L.push(['r', T('إجمالي الخصومات', 'Discounts total'), m2(z.disc) + c]);
    L.push(['r', T('المرتجعات', 'Returns'), m2(z.ret.a) + c + ' (' + z.ret.n + ')']);
    L.push(['r', T('مصروفات الوردية', 'Shift expenses'), m2(z.expT) + c + ' (' + live + ')']);
    z.exp.forEach(function (x) { L.push(['s', (x.voided ? T('ملغي — ', 'cancelled — ') : '') + (x.why || x.cat || '—') + ' · ' + T('اعتمد ', 'by ') + (x.by || '—'), (x.voided ? '0.00' : m2(x.amount)) + c]); });
    /* every line is always there — a zero shows as zero */
    L.push(['r', T('تحصيلات التوصيل عند الباب', 'Door collections (delivery)'), am(M.cod)]);
    L.push(['r', T('تحصيلات آجل', 'Credit collections'), m2(z.collect.a) + c + ' (' + z.collect.n + ')']);
    L.push(['r', T('نقاط اتكسبت / اتصرفت', 'Points earned / redeemed'), z.ptsE + ' / ' + z.ptsR]);
    var inT = 0, outT = 0; z.moves.forEach(function (x) { if (x.kind === 'in') inT += Number(x.amount) || 0; else outT += Number(x.amount) || 0; });
    L.push(['r', T('حركات العهدة (إيداع / تحويل للخزنة)', 'Cash moves (deposits / vault transfers)'), (inT ? '+' : '') + m2(inT) + ' / ' + (outT ? '−' : '') + m2(outT) + c + ' (' + z.moves.length + ')']);
    z.moves.forEach(function (x) { L.push(['s', (x.kind === 'in' ? T('إيداع في الدرج', 'Drawer deposit') : T('تحويل للخزنة', 'Transfer to the vault')) + ' — ' + (x.why || '') + ' · ' + T('اعتمد ', 'by ') + (x.by || '—') + ' · ' + fd(x.at), (x.kind === 'in' ? '+' : '−') + m2(x.amount) + c]); });
    L.push(['h', T('أعلى 5 أصناف مبيعًا — بالقيمة الصافية (بعد الخصم والمرتجعات)', 'Top 5 items — by net value (after discounts and returns)'), '']);
    if (z.items.length) z.items.forEach(function (x, i) { L.push(['s', (i + 1) + '. ' + x.name + ' — ' + T('الكمية الصافية ', 'net qty ') + x.q, T('صافي ', 'net ') + m2(x.v) + c]); });
    else L.push(['s', T('مفيش أصناف اتباعت', 'No items sold'), m2(0) + c]);
    L.push(['r', T('مرتجعات (بلا تفاصيل أصناف)', 'Returns (no item detail)'), (z.retNo ? '−' : '') + m2(z.retNo) + c + ' (' + z.retNoN + ')']);
    L.push(['h', T('المبيعات بالساعة', 'Sales by hour'), '']);
    if (z.hours.length) z.hours.forEach(function (x) { L.push(['s', pad(x.h) + ':00 — ' + x.n + ' ' + inv, m2(x.a) + c]); });
    else L.push(['s', T('مفيش مبيعات', 'No sales'), m2(0) + c]);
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
      try { var r2 = rec || curRec(); if (r2 && (!blind() || (w.__nxPgOk && w.__nxPgOk()))) { var z = zData(r2); if (!z) r.rows += '<tr><td colspan="2">' + esc(T('تقرير Z مش متاح: مفيش سجل فتح للوردية دي.', 'No Z report: this shift has no opening record.')) + '</td></tr>'; else zList(z).forEach(function (it) { r.rows += it[0] === 'h' ? '<tr><td colspan="2"><b>' + esc(it[1]) + '</b></td></tr>' : (it[0] === 's' && !it[2]) ? '<tr><td colspan="2"><small>' + esc(it[1]) + '</small></td></tr>' : '<tr><td>' + (it[0] === 's' ? '<small>' + esc(it[1]) + '</small>' : esc(it[1])) + '</td><td>' + esc(it[2]) + '</td></tr>'; }); } } catch (e) { /* the base report stays */ }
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
    function key(e) { var all = d.querySelectorAll('.nx221-ov'); if (e.key === 'Escape' && $(id) && all[all.length - 1] === ov) { e.stopPropagation(); e.preventDefault(); shut(); } }
    d.addEventListener('keydown', key, true); x.addEventListener('click', shut); ov.addEventListener('mousedown', function (e) { if (e.target === ov) shut(); });
    return { ov: ov, box: box, shut: shut };
  }

  /* ---------- 3. history ---------- */
  function histDlg() {
    if (blind()) return;
    var m = modal('nxHist', T('تاريخ الورديات', 'Shift history'), true), box = m.box, per = 'month', who = '';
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
      sum.textContent = T('فروق الفترة: صافي ', 'Period differences: net '); sum.appendChild(bdiL((net > 0 ? '+' : net < 0 ? '−' : '') + m2(Math.abs(net)) + cur())); sum.appendChild(d.createTextNode(T(' — عدد التقفيلات ' + rows.length + ' — بفرق كبير ' + bigN, ' — closings ' + rows.length + ' — big ' + bigN)));
      list.textContent = ''; if (!rows.length) list.appendChild(el('div', 'none', T('مفيش تقفيلات في الفترة دي.', 'No closings in this period.')));
      rows.forEach(function (r) {
        var df = Number(r.diff); if (!isFinite(df)) df = (Number(r.counted) || 0) - (Number(r.expected) || 0); df = Math.round(df * 100) / 100;
        var li = el('div', 'it'); li.setAttribute('data-hid', String(r.id));
        li.appendChild(el('div', 'h', fd(r.at) + ' — ' + (r.cashier || '—')));
        var n = el('div', 'n', T('المعدود ', 'Counted ') + m2(r.counted) + ' · ' + T('المتوقع ', 'Expected ') + m2(r.expected) + ' · ' + T('الفرق ', 'Difference ')); n.appendChild(bdiL((df > 0 ? '+' : df < 0 ? '−' : '') + m2(Math.abs(df)))); li.appendChild(n);
        if (Math.abs(df) >= BIG) { var bg = el('em', 'nx221-big', T('فرق كبير — محتاج مراجعة', 'Big difference — needs review')); n.appendChild(d.createTextNode(' ')); n.appendChild(bg); }
        var apn = String(r.closeAp || r.reasonBy || ''), apt = Number(r.closeApAt || (r.closeAp ? r.at : r.reasonAt)) || 0; li.appendChild(el('div', 'y', T('اعتمد التقفيل: ', 'Closing approved by: ') + (apn ? apn + (apt ? ' · ' + fd(apt) : '') : !(Number(r.diff) || 0) ? T('لا اعتماد مطلوب — مفيش فرق', 'No approval needed — no difference') : T('بدون اعتماد', 'No approval'))));
        var why = reasonOf(r); if (why) li.appendChild(el('div', 'y', T('السبب: ', 'Reason: ') + why));
        var pb = el('button', 'btn btn-secondary', T('طباعة تقرير', 'Print report')); pb.type = 'button'; pb.setAttribute('data-hp', String(r.id)); pb.addEventListener('click', function () { printOld(r); }); li.appendChild(pb);
        list.appendChild(li);
      });
    }
    draw(); sel.focus();
  }
  d.addEventListener('click', function (e) { var b = e.target && e.target.closest && e.target.closest('[data-prev-print]'); if (!b) return; var id = b.getAttribute('data-prev-print'), r = closings().filter(function (x) { return x && String(x.id) === id; })[0]; if (r) printOld(r); });
  function printOld(rec) {
    if (blind()) return; var K1 = K(); if (!K1) return;
    var esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }, tr = T;
    var ex; w.__nxReprint = 1; try { ex = typeof w.__nxShiftRows213 === 'function' ? w.__nxShiftRows213(rec, esc, tr) : { rows: '' }; } finally { w.__nxReprint = 0; }
    var df = Math.round(((Number(rec.counted) || 0) - (Number(rec.expected) || 0)) * 100) / 100, o = K1.opensFor(rec.id) || {};
    var r2 = function (a, b) { return '<tr><td>' + a + '</td><td>' + b + '</td></tr>'; };
    var html = mainHdr(rec) + '<h1>' + esc(T('تقرير تقفيل الوردية', 'Shift closing report')) + '</h1><p>' + esc(T('أرقام الوردية اللي اتقفلت الساعة ', 'Numbers of the shift closed at ') + hm(Number(rec.at))) + '</p><table>'
      + r2(esc(T('رصيد الافتتاح', 'Opening float')), m2(rec.float) + cur()) + r2('<b>' + esc(T('المتوقع في الدرج', 'Expected in drawer')) + '</b>', '<b>' + m2(rec.expected) + cur() + '</b>') + r2(esc(T('النقدي المعدود', 'Counted cash')), m2(rec.counted) + cur()) + r2('<b>' + esc(T('الفرق', 'Difference')) + '</b>', '<b>' + (df > 0 ? '+' : df < 0 ? '−' : '') + m2(Math.abs(df)) + cur() + '</b>') + ex.rows + '</table>' + '<div class="nova-dr-sigs" data-dr="signatures"><div><span>' + esc(T('توقيع الكاشير', 'Cashier signature')) + '</span><i></i></div><div><span>' + esc(T('توقيع المراجع / المدير', 'Reviewer / manager signature')) + '</span>' + (ex.approver ? '<em class="nova-dr-ap">' + esc(ex.approver) + '</em>' : '') + '<i></i></div></div>';
    var m = modal('novaDayReportModal', T('معاينة التقرير', 'Report preview')); m.box.className = 'nx-rep-box nx221-rep'; var sc = el('div', 'nx-rep-scroll'); sc.innerHTML = '<div id="novaDayReport" dir="rtl" data-reprint="' + esc(rec.id) + '">' + html + '</div><div id="novaDayPrintMsg" role="alert"></div>'; m.box.appendChild(sc);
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
    if (v === null) p.push(T('حالة التوصيل غير متاحة دلوقتي', 'delivery status unavailable right now'));
    if (h > 0) p.push(h + T(h === 1 ? ' فاتورة معلقة' : ' فواتير معلقة', ' held invoices'));
    if (v !== null && v > 0) p.push(v + T(v === 1 ? ' طلب توصيل لسه ما اتسلمش' : ' طلبات توصيل لسه ما اتسلمتش', ' deliveries not delivered'));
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
    if (open && age >= 12 * 36e5) parts.push('<div class="nx221-calm" role="status" data-age><span data-age-t></span><button type="button" data-page="shift" class="btn btn-secondary" data-age-go></button></div>');
    var pcl = closings(), prc = pcl[pcl.length - 1]; /* R224 3: on a phone (no rail) the previous closing is a folded card with the same facts + its own reprint */
    if (open && !bl && prc && !h.classList.contains('nx-rail')) { var pdf = Number(prc.diff) || 0, pan = String(prc.closeAp || prc.reasonBy || ''), pat = Number(prc.closeApAt || (prc.closeAp ? prc.at : prc.reasonAt)) || 0, pwy = reasonOf(prc), pr = function (a, b, nw) { return '<div class="r"><span>' + esc(a) + ' </span><b' + (nw ? ' class="nx226-nw"><bdi dir="ltr">' + esc(b) + '</bdi>' : '>' + esc(b)) + '</b></div>'; };
      parts.push('<details class="nx224-prev" id="nxPrevM"><summary>' + esc(T('تقفيل سابق', 'Previous closing') + ' — ' + (prc.cashier || '—') + ' · ' + fd(prc.at)) + '</summary>' + pr(T('الكاشير', 'Cashier'), prc.cashier || '—') + pr(T('المعدود', 'Counted'), m2(prc.counted) + cur(), 1) + pr(T('المتوقع', 'Expected'), m2(prc.expected) + cur(), 1) + pr(T('الفرق', 'Difference'), (pdf > 0 ? '+' : pdf < 0 ? '−' : '') + m2(Math.abs(pdf)) + cur(), 1)
        + pr(T('اعتمد التقفيل', 'Closing approved by'), pan ? pan + (pat ? ' · ' + fd(pat) : '') : !pdf ? T('لا اعتماد مطلوب — مفيش فرق', 'No approval needed — no difference') : T('بدون اعتماد', 'No approval')) + (pwy ? pr(T('السبب', 'Reason'), pwy) : '') + '<button type="button" class="btn btn-secondary" data-prev-print="' + esc(String(prc.id)) + '">' + esc(T('إعادة طباعة', 'Reprint')) + '</button></details>'); }
    if (!open) parts.push('<div class="nx221-btns"><button type="button" data-page="shift" class="btn btn-secondary nx221-off" id="nxExpOff" aria-disabled="true"></button></div>'); /* the closed shift's own «أضف مصروف» (the bar that carries the real one is not laid out on a wide screen) */
    if (open) parts.push('<div class="nx221-btns"><button type="button" data-page="shift" class="btn btn-secondary" id="nxMvIn"></button><button type="button" data-page="shift" class="btn btn-secondary" id="nxMvOut"></button></div>');
    if (!bl) parts.push('<div class="nx221-btns"><button type="button" data-page="shift" class="btn btn-secondary" id="nxHistGo"></button></div>');
    if (open && !bl) parts.push('<div class="nx221-live" data-live></div><div class="nx221-mv" data-mvl></div>');
    var sig = parts.join('') + '|' + (hn ? hn.id : '') + '|' + en(); if (box.getAttribute('data-sig') !== sig) { box.innerHTML = parts.join(''); box.setAttribute('data-sig', sig); }
    var e1;
    if (hn && (e1 = q('[data-hand]', box))) { q('b', e1).textContent = T('ملاحظة تقفيل الوردية اللي قبلك (' + (hn.cashier || '—') + '): ', 'Note from the previous closing (' + (hn.cashier || '—') + '): '); q('span', e1).textContent = String(hn.note).trim(); q('[data-hand-ok]', e1).textContent = T('قريت الملاحظة — اقفل', 'I read it — dismiss'); }
    if ((e1 = q('[data-age-t]', box))) { var ah = Math.floor(age / 36e5), am = Math.floor(age / 6e4) % 60, cn = String(s.cashier || s.openedBy || '').trim(); e1.textContent = T('الوردية مفتوحة من ' + ah + ' ساعة' + (am ? ' و' + am + ' دقيقة' : '') + (cn ? ' — الكاشير: ' + cn : '') + '.', 'This shift has been open for ' + ah + ' h' + (am ? ' ' + am + ' min' : '') + (cn ? ' — cashier: ' + cn : '') + '.'); } if ((e1 = q('[data-age-go]', box))) e1.textContent = T('سلّم / اقفل الوردية دلوقتي', 'Hand over / close the shift now');
    if ((e1 = $('nxExpOff'))) e1.textContent = T('أضف مصروف', 'Add expense'); if ((e1 = $('nxMvIn'))) e1.textContent = T('إيداع في الدرج', 'Deposit into the drawer'); if ((e1 = $('nxMvOut'))) e1.textContent = T('تحويل للخزنة', 'Transfer to the vault'); if ((e1 = $('nxHistGo'))) e1.textContent = T('تاريخ الورديات', 'Shift history');
    if (open && !bl) {
      var from = Number(s.openedAt) || 0, sales = 0, rets = 0, exps = 0;
      try { sales = (w.novaSales.uiList ? w.novaSales.uiList(from) : w.novaSales.list()).filter(function (x) { return x && toMs(x.at) >= from; }).length; rets = (w.novaSales.uiReturns ? w.novaSales.uiReturns() : w.novaSales.returns()).filter(function (x) { return x && toMs(x.at) >= from; }).length; } catch (e) {}
      exps = (J(DEX, []) || []).filter(function (x) { return x && String(x.sid) === String(from) && !x.voided; }).length;
      var dq0 = pending('dlv'), dq = dq0 === null ? T('— (غير متاح)', '— (unavailable)') : dq0;
      var lv = q('[data-live]', box); if (lv) { var tx = T('فواتير الوردية: ' + sales + ' · مرتجعات: ' + rets + ' · مصروفات: ' + exps + ' · توصيل معلق: ' + dq, 'Invoices ' + sales + ' · returns ' + rets + ' · expenses ' + exps + ' · delivery pending ' + dq); if (lv.textContent !== tx) lv.textContent = tx; }
      var ml = q('[data-mvl]', box); if (ml) { brkHtml(ml); var mv = (J(MV, []) || []).filter(function (x) { return x && String(x.sid) === String(from) && !x.voided; }), msig = JSON.stringify(mv.map(function (x) { return x.id; })); if (ml.getAttribute('data-s') !== msig) { ml.setAttribute('data-s', msig); ml.textContent = ''; ml.removeAttribute('data-bs'); brkHtml(ml); if (mv.length) ml.appendChild(el('div', 'mh', T('حركات كاش الوردية', 'Shift cash moves'))); mv.forEach(function (x) { var li = el('div', 'mi'); li.setAttribute('data-mv', x.kind); li.appendChild(el('b', '', (x.kind === 'in' ? T('إيداع ', 'Deposit ') : T('تحويل للخزنة ', 'To vault ')) + (x.kind === 'in' ? '+' : '−') + m2(x.amount) + cur())); li.appendChild(el('span', '', ' ' + (x.why || '') + ' — ' + T('اعتمد ', 'by ') + (x.by || '—') + ' — ' + fd(x.at))); ml.appendChild(li); }); } }
    }
    if (K1) { /* nothing else to wire: the clicks are delegated below */ }
  }
  d.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('#nxMvIn,#nxMvOut,#nxHistGo,[data-hand-ok],[data-age-go]') : null; if (!t) return; e.stopPropagation(); /* the rail carries data-page=reports: the page-door gate must not take these presses */
    if (t.hasAttribute('data-age-go')) { var c = $('novaShiftCount'); if (c) { try { c.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (x) { c.scrollIntoView(); } try { c.focus({ preventScroll: true }); } catch (x2) { c.focus(); } } } else if (t.id === 'nxMvIn') mvDlg('in'); else if (t.id === 'nxMvOut') mvDlg('out'); else if (t.id === 'nxHistGo') histDlg();
    else { var b = t.closest('[data-hand]'), id = b && b.getAttribute('data-hand'); if (id) { var dn = J(HD, {}) || {}; dn[id] = 1; S(HD, dn); paint(); } }
  });

  /* ---------- every expense entry while the shift is closed: a disabled button + its reason, always on screen; a press shows the refusal at the press ---------- */
  function shutMsg() {
    try { var SR = w.novaShiftReady && w.novaShiftReady(); if (SR) return SR.ok ? '' : SR.open ? T('مفيش وردية مفتوحة باسم كاشير حقيقي — افتح الوردية الأول وبعدين اصرف من الدرج.', 'No open shift under a real cashier — open the shift first.') : T('الوردية مقفولة — مصروف الدرج مش بيتصرف غير في وردية مفتوحة. افتح وردية الأول.', 'The shift is closed — a drawer expense is only paid in an open shift. Open a shift first.'); } catch (e) { /* fall through */ }
    return Number(st().openedAt) ? '' : T('الوردية مقفولة — مصروف الدرج مش بيتصرف غير في وردية مفتوحة. افتح وردية الأول.', 'The shift is closed — a drawer expense is only paid in an open shift. Open a shift first.');
  }
  function pointToast(msg, e) {
    var old = $('nx221pt'); if (old) old.remove();
    var t = el('div', 'nx221-pt', msg); t.id = 'nx221pt'; t.setAttribute('role', 'alert'); d.body.appendChild(t);
    var x = e && e.clientX, y = e && e.clientY, tg = e && e.target && e.target.getBoundingClientRect ? e.target.getBoundingClientRect() : null;
    if (!x && !y && tg) { x = tg.left + tg.width / 2; y = tg.top + tg.height / 2; } /* a keyboard press: next to the control */
    var r = t.getBoundingClientRect(), vw = w.innerWidth, vh = w.innerHeight, px = x || vw / 2, py = y || vh / 2;
    var left = Math.max(8, Math.min(vw - r.width - 8, px - r.width / 2)), top = py + 16; if (top + r.height > vh - 8) top = Math.max(8, py - r.height - 16);
    t.style.left = Math.round(left) + 'px'; t.style.top = Math.round(top) + 'px';
    setTimeout(function () { if (t.isConnected) t.remove(); }, 6500);
    return t;
  }
  w.__nxPT = pointToast;
  var ENT = '[id=novaShiftExpGo],[data-nsa-act=addexp],[data-nx-q=exp],#nxExpOff';
  function refuse(e) {
    var t = e && e.target && e.target.closest ? e.target.closest(ENT + ',[data-expno]') : null; if (!t) return false;
    var m = shutMsg(); if (!m) return false;
    if (e.preventDefault) e.preventDefault(); if (e.stopImmediatePropagation) e.stopImmediatePropagation(); pointToast(m, e); return true;
  }
  w.addEventListener('click', function (e) { refuse(e); }, true);
  function expEntries() {
    var sh = shutMsg(), why = T('افتح الوردية الأول', 'Open a shift first'), cats = null;
    [].forEach.call(d.querySelectorAll(ENT), function (eb) {
      var chip = eb.matches('[data-nx-q=exp]'), nx = eb.nextElementSibling, has = nx && nx.hasAttribute && nx.hasAttribute('data-expno') ? nx : null;
      if (sh) {
        if (eb.getAttribute('aria-disabled') !== 'true') { eb.setAttribute('aria-disabled', 'true'); eb.classList.add('nx221-off'); }
        if (eb.disabled) eb.disabled = false;
        if (chip) { if (!cats) cats = eb.closest('.nx-cats') || eb.parentNode; } else if (!has) { has = el('small', 'nx221-why', why); has.setAttribute('data-expno', '1'); has.setAttribute('data-page', 'shift'); eb.after(has); }
      } else {
        if (eb.getAttribute('aria-disabled') === 'true') { eb.removeAttribute('aria-disabled'); eb.classList.remove('nx221-off'); }
        if (has) has.remove();
      }
    });
    var cn = d.querySelector('.nx-cats'), cw = cn && cn.previousElementSibling && cn.previousElementSibling.hasAttribute('data-expno') ? cn.previousElementSibling : null;
    if (cn) { if (sh && cats) { if (!cw) { cw = el('small', 'nx221-why', why); cw.setAttribute('data-expno', '1'); cw.setAttribute('data-page', 'shift'); cn.before(cw); } } else if (cw) cw.remove(); }
  }
  w.__nxSh221refuse = refuse;

  /* ---------- the expected cash: every deposit of the shift is a row INSIDE the breakdown, so the visible rows add up to the expected ---------- */
  /* R223 3/6/7: the expected-cash breakdown is COMPLETE — the opening float is its first line, every deposit and every vault transfer is its own line (time · reason · approver), and the visible lines add up to the expected on their own */
  function hm(ms) { var x = new Date(Number(ms)); return pad(x.getHours()) + ':' + pad(x.getMinutes()); }
  function mvLabel(x) { return (x.kind === 'in' ? T('إيداع في الدرج', 'Drawer deposit') : T('تحويل للخزنة', 'Transfer to the vault')) + ' — ' + (x.why || '') + ' · ' + T('اعتمد ', 'by ') + (x.by || '—') + ' · ' + hm(x.at); }
  function expRows() { /* the card keeps its own fixed rows; the full, summing breakdown lives in the rail (brkHtml) */
    [].slice.call(d.querySelectorAll('[data-shift-row=mvin],[data-shift-row=mvout],[data-shift-row=float]')).forEach(function (x) { x.remove(); });
    var fmx = $('novaShiftFormula'); if (!fmx) return; var old = q('[data-nx223f]', fmx), dp = 0;
    try { dp = Number(w.novaDrawerExpected().depositIn) || 0; } catch (e) { dp = 0; }
    if (!dp) { if (old) old.remove(); return; }
    var tx = ' + ' + m2(dp) + cur() + ' (' + T('إيداع عهدة', 'deposits') + ')'; if (old) { if (old.textContent !== tx) old.textContent = tx; return; }
    old = el('span', '', tx); old.setAttribute('data-nx223f', '1'); fmx.appendChild(old);
  }
  /* R223 3/6/7: the complete expected-cash breakdown: the opening float is the FIRST line, every deposit and every vault transfer is its own line (time · reason · approver), and the lines add up to the expected on their own */
  function brkRows() {
    var r = w.novaDrawerExpected(), op = !!r.isOpen, from = op ? Number(st().openedAt) || 0 : Number(r.from) || 0, to = op ? 1e15 : from + 864e5, L = [], n = function (v) { return Math.round((Number(v) || 0) * 100) / 100; };
    var mv = (J(MV, []) || []).filter(function (x) { return x && !x.voided && Number(x.at) >= from && Number(x.at) < to; }).sort(function (a, b) { return Number(a.at) - Number(b.at); }), outT = 0;
    L.push(['float', T('رصيد أول الوردية (العهدة)', 'Opening float'), n(r.float)]);
    L.push(['cash', T('مبيعات نقدية', 'Cash sales'), n(r.cashSales)]); L.push(['ret', T('مرتجعات نقدية', 'Cash returns'), -n(r.cashReturns)]);
    L.push(['debt', T('تحصيل مديونيات نقدًا', 'Cash debt collections'), n(r.cashDebt)]); L.push(['out', T('مصروفات وسداد من الدرج', 'Paid out of the drawer'), -n(r.cashOut)]);
    mv.forEach(function (x) { var a = n(x.amount); if (x.kind === 'out') outT += a; L.push([x.kind === 'in' ? 'mvin' : 'mvout', mvLabel(x), x.kind === 'in' ? a : -a]); });
    var rem = n(n(r.vaultOut) - outT); if (rem > 0.004) L.push(['vault', T('توريد للخزنة من شاشة الخزنة', 'Vault transfers (vault screen)'), -rem]);
    var sum = n(L.reduce(function (a, x) { return a + x[2]; }, 0)), ex = n(r.expected); if (Math.abs(sum - ex) > 0.004) L.push(['adj', T('تسوية أخرى مسجلة', 'Other recorded adjustment'), n(ex - sum)]);
    return { rows: L, expected: ex };
  }
  function brkHtml(ml) {
    var b, od = J('nova-rx-shift-opdn-v1', null); if (od && String(od.sid) !== String(Number(st().openedAt) || 0)) od = null; try { b = brkRows(); } catch (e) { return; } var sig = JSON.stringify(b) + en() + JSON.stringify(od); if (ml.getAttribute('data-bs') === sig) return; ml.setAttribute('data-bs', sig);
    var box = q('[data-brk]', ml); if (!box) { box = el('div', 'nx223-brk'); box.setAttribute('data-brk', '1'); ml.insertBefore(box, ml.firstChild); } box.textContent = '';
    box.appendChild(el('div', 'bh', T('تفصيل المتوقع في الدرج', 'Expected-cash breakdown')));
    b.rows.forEach(function (x) { var r = el('div', 'br'); r.setAttribute('data-brk-row', x[0]); r.setAttribute('data-amount', x[2].toFixed(2)); r.appendChild(el('span', '', x[1])); r.appendChild(el('b', '', (x[2] < 0 ? '−' : (x[0] === 'float' || !x[2]) ? '' : '+') + m2(Math.abs(x[2])) + cur())); box.appendChild(r); if (x[0] === 'float' && od) { var sb = el('div', 'br sub', T('عدّ الفئات: ', 'Count: ') + dnText(od)); sb.setAttribute('data-brk-sub', '1'); sb.style.cssText = 'font-size:13px;color:#475467'; box.appendChild(sb); } });
    var t = el('div', 'br tot'); t.id = 'nxBrkTotal'; t.setAttribute('data-amount', b.expected.toFixed(2)); t.appendChild(el('span', '', T('المتوقع في الدرج', 'Expected in drawer'))); t.appendChild(el('b', '', m2(b.expected) + cur())); box.appendChild(t);
  }
  /* R223 3/4/9: every printed / previewed report is completed in the page itself — the drawer section carries each cash move as a line (so it adds up to the expected it states), a report of an open shift says it is interim and shows only the print time, a day report shows the print time */
  /* the breakdown of a printed closing: the one recorded at the close; an old closing without one shows its opening float and ONE honest net line */
  function recBrk(rec) {
    if (rec && rec.brk && rec.brk.rows && rec.brk.rows.length) return rec.brk;
    var f = Math.round((Number(rec.float) || 0) * 100) / 100, ex = Math.round((Number(rec.expected) || 0) * 100) / 100;
    return { rows: [['float', T('رصيد أول الوردية (العهدة)', 'Opening float'), f], ['net', T('صافي حركة الدرج في الوردية (التفاصيل غير مسجلة في تقفيل قديم)', 'Net drawer movement (no detail recorded on an old closing)'), Math.round((ex - f) * 100) / 100]], expected: ex };
  }

  /* R225 4b: the activity-log button on the shift screen asks for the ACCOUNTS approval — the approval window now says it is for opening the activity log */
  ['pointerdown', 'click', 'keydown'].forEach(function (ev0) { w.addEventListener(ev0, function (e) { if (e.target && e.target.closest && e.target.closest('#nxActLogBtn')) w.__nxLogAt = Date.now(); }, true); });
  try { new MutationObserver(function () { var tt = $('novaSaT'); if (tt && w.__nxLogAt && Date.now() - w.__nxLogAt < 5000 && !tt.hasAttribute('data-nxlog') && /الحسابات|Accounts/.test(tt.textContent)) { tt.setAttribute('data-nxlog', '1'); tt.textContent = T('اعتماد صاحب / مدير — لفتح سجل النشاط', 'Owner / manager approval — to open the activity log'); } }).observe(d.documentElement, { childList: true, subtree: true, characterData: true }); } catch (e) { /* the window keeps its own title */ }
  /* ---------- R225 1: the «تقرير اليوم» section — ONE builder for every print (right after the close, the history reprint, the interim print of an open shift) ---------- */
  /* It is computed live from the raw records of the CALENDAR DAY (all its shifts), never from a screen snapshot, so the same data always prints the same lines: sales → discounts → payment methods → returns → net, then the day's cash lines (each opening float, cash sales, cash returns, debt collections, each expense, each deposit, each vault transfer) that add up to their own total. A zero is printed only when that line really is zero. */
  function bdiL(s) { var b = d.createElement('bdi'); b.setAttribute('dir', 'ltr'); b.style.cssText = 'direction:ltr;unicode-bidi:isolate'; b.textContent = s; return b; } /* R226 5: a signed number inside Arabic text is its own left-to-right run, so the sign always stands BEFORE the digits */
  function sgn(v) { v = Math.round((Number(v) || 0) * 100) / 100; return (v > 0 ? '+' : v < 0 ? '−' : '') + m2(Math.abs(v)); }
  function dayData(ms, upTo) { /* R226 2: upTo = the moment the section runs until (a historical reprint: the closing's own time; every other print: now) — nothing later is ever printed */
    var x0 = new Date(Number(ms) || Date.now()); x0.setHours(0, 0, 0, 0); var from = x0.getTime(), to = Math.min(from + 864e5, (upTo != null ? Number(upTo) : Date.now()) + 1), n2 = function (v) { return Math.round((Number(v) || 0) * 100) / 100; };
    var inw = function (v) { v = toMs(v); return isFinite(v) && v >= from && v < to; };
    var D = { from: from, total: 0, disc: 0, n: 0, vat: 0, m: { cash: 0, card: 0, wallet: 0, credit: 0, cod: 0 }, ret: 0, retCash: 0, debt: 0, floats: [], outs: [], ins: [], outsV: [], vaultRem: 0, voids: { n: 0, a: 0 } }, sales = [], rets = [], byId = {};
    try { sales = (w.novaSales.uiList ? w.novaSales.uiList(from) : w.novaSales.list()).filter(function (s) { return s && inw(s.at); }); } catch (e) {}
    try { (w.novaSales.list() || []).forEach(function (s) { if (s && s.id != null) byId[s.id] = s; }); rets = (w.novaSales.uiReturns ? w.novaSales.uiReturns() : w.novaSales.returns()).filter(function (r) { var sl = r && r.saleId != null ? byId[r.saleId] : null; return r && inw(r.at !== undefined ? r.at : (sl ? sl.at : NaN)); }); } catch (e) {}
    sales.forEach(function (s) {
      var tot = Number(s.total) || 0; D.total += tot; D.n++; D.vat += Number(s.vat) || 0; D.disc += typeof w.novaSaleDisc === 'function' ? Number(w.novaSaleDisc(s)) || 0 : (Number(s.discount) || 0);
      (Array.isArray(s.tenders) && s.tenders.length ? s.tenders : [{ method: s.payment || 'cash', amount: tot }]).forEach(function (tn) { var k = mkey(tn && tn.method); if (k) D.m[k] += Number(tn.amount) || 0; });
    });
    rets.forEach(function (r) {
      D.ret += Number(r.amount) || 0; var sl = r.saleId != null ? byId[r.saleId] : null;
      if (Array.isArray(r.tenders) && r.tenders.length) r.tenders.forEach(function (tn) { if (tn && tn.method === 'cash') D.retCash += Number(tn.amount) || 0; }); else if (r.method === 'cash' || (!r.method && sl && sl.payment === 'cash')) D.retCash += Number(r.amount) || 0;
    });
    try { var lg = J('nova.credit', null), rv = {}; if (lg && Array.isArray(lg.moves)) { lg.moves.forEach(function (m) { if (m && m.type === 'reversal' && m.target) rv[m.target] = 1; }); lg.moves.forEach(function (m) { if (m && m.type === 'collection' && !rv[m.id] && inw(m.at)) D.debt += m.parts ? (Number(m.parts.cash) || 0) : (m.method || 'cash') === 'cash' ? (Number(m.cents) || 0) / 100 : 0; }); } } catch (e) {}
    closings().forEach(function (r) { if (!r) return; var wn = winOf(r); if (wn.from && inw(wn.from)) D.floats.push({ at: wn.from, who: r.cashier || '', a: n2(r.float) }); });
    var s0 = st(); if (Number(s0.openedAt) && isOpen() && inw(s0.openedAt)) D.floats.push({ at: Number(s0.openedAt), who: s0.cashier || s0.openedBy || '', a: n2(s0.float) });
    D.floats.sort(function (a, b) { return a.at - b.at; });
    try { (w.novaCashOut.list() || []).forEach(function (x) { if (x && inw(x.at) && Number(x.amount) > 0) D.outs.push({ at: Number(toMs(x.at)), note: String(x.note || ''), a: n2(x.amount) }); }); } catch (e) {}
    var outT = 0; (J(MV, []) || []).forEach(function (x) { if (!x || x.voided || !inw(x.at)) return; var a = n2(x.amount); if (x.kind === 'in') D.ins.push({ at: Number(x.at), x: x, a: a }); else { D.outsV.push({ at: Number(x.at), x: x, a: a }); outT += a; } });
    try { var vm = 0; (J('nova-rx-vault-moves-v1', []) || []).forEach(function (m) { if (m && m.type === 'drawer_in' && inw(m.at)) vm += (typeof m.amountCents === 'number' && isFinite(m.amountCents)) ? Math.max(0, Math.round(m.amountCents)) / 100 : Math.max(0, Number(m.amount) || 0); }); D.vaultRem = n2(vm - outT); if (D.vaultRem < 0.005) D.vaultRem = 0; } catch (e) {}
    (J('nova-rx-voids-v1', []) || []).forEach(function (x) { if (x && inw(x.at)) { D.voids.n++; D.voids.a += Number(x.total) || 0; } });
    return D;
  }
  function dayList(D, asOf) { /* [kind, label, value text, amount|null, key] — kind: h header, r row, b bold total, s sub line, n note line, i info line (never summed) */
    var c = cur(), n2 = function (v) { return Math.round((Number(v) || 0) * 100) / 100; }, L = [], S = n2(D.total), dsc = n2(D.disc), R = n2(D.ret), mm = D.m, other;
    L.push(['h', T('تقرير اليوم — ', 'Day report — ') + fd(D.from).slice(0, 10) + (asOf ? ' (' + T('لحد وقت التقفيل ', 'as of the closing at ') + hm(asOf) + ')' : ''), '', null]);
    L.push(['r', T('إجمالي قبل الخصم', 'Total before discount'), m2(S + dsc) + c, n2(S + dsc)]);
    L.push(['r', T('خصومات', 'Discounts'), (dsc ? '−' : '') + m2(dsc) + c, -dsc]);
    L.push(['b', T('مبيعات بعد الخصم', 'Sales after discount'), m2(S) + c, S]);
    L.push(['n', T('المعادلة: ', 'Equation: ') + m2(S + dsc) + ' − ' + m2(dsc) + ' = ' + m2(S) + c, '', null, 'eq']);
    if (D.voids.n) L.push(['i', T('أصناف اتشالت قبل البيع', 'Items removed before the sale') + ' (' + D.voids.n + ') — ' + T('للعلم: اتشالت من الفاتورة قبل ما تتباع، فهي برّه إجمالي ' + m2(S + dsc) + ' ومش داخلة في أي مجموع تحت', 'for information: removed before the sale, so outside the ' + m2(S + dsc) + ' total and in no sum below'), m2(D.voids.a) + c, null, 'void']);
    var parts = [['cash', T('نقدي', 'Cash')], ['card', T('بطاقة', 'Card')], ['wallet', T('محفظة', 'Wallet')], ['credit', T('آجل', 'On account')], ['cod', T('توصيل عند الباب', 'Door collection')]], sum = 0;
    parts.forEach(function (p) { var a = n2(mm[p[0]]); sum += a; L.push(['s', p[1], m2(a) + c, a]); });
    other = n2(S - sum); if (Math.abs(other) > 0.004) L.push(['s', T('طرق دفع أخرى / تقريب', 'Other methods / rounding'), sgn(other) + c, other]);
    L.push(['r', T('مرتجعات', 'Returns'), (R ? '−' : '') + m2(R) + c, -R]);
    L.push(['b', T('صافي المبيعات', 'Net sales'), m2(S - R) + c, n2(S - R)]);
    L.push(['r', T('عدد الفواتير', 'Invoices'), String(D.n), null]);
    L.push(['r', T('ضريبة متضمنة', 'VAT included'), m2(S > 0 ? D.vat * (S - R) / S : D.vat) + c, null]);
    L.push(['h', T('حركة النقدية في الدرج — اليوم', 'Drawer cash — today'), '', null]);
    /* R226 1: the day's net cash is the day's MOVEMENT only — no opening float inside it (six shifts' floats added up made the drawer count several times); the first shift's float is a line of its own, outside the sum */
    if (D.floats.length) { var f0 = D.floats[0]; L.push(['i', T('رصيد افتتاح أول وردية', 'Opening float of the first shift') + ' — ' + (f0.who || '—') + ' · ' + hm(f0.at) + ' (' + T('للعلم — مش داخل الصافي', 'for information — not in the net') + ')', m2(f0.a) + c, n2(f0.a), 'float0']); }
    var cash = [];
    cash.push([T('مبيعات نقدية', 'Cash sales'), n2(mm.cash), 'cash']); cash.push([T('مرتجعات نقدية', 'Cash returns'), -n2(D.retCash), 'ret']); cash.push([T('تحصيل مديونيات نقدًا', 'Cash debt collections'), n2(D.debt), 'debt']);
    D.outs.forEach(function (o) { cash.push([T('مصروف من الدرج', 'Paid out of the drawer') + ' — ' + (o.note || '—') + ' · ' + hm(o.at), -o.a, 'out']); });
    D.ins.forEach(function (o) { cash.push([mvLabel(o.x), o.a, 'mvin']); });
    D.outsV.forEach(function (o) { cash.push([mvLabel(o.x), -o.a, 'mvout']); });
    if (D.vaultRem) cash.push([T('توريد للخزنة من شاشة الخزنة', 'Vault transfers (vault screen)'), -D.vaultRem, 'vault']);
    var tot = 0; cash.forEach(function (x) { tot += x[1]; L.push(['r', x[0], sgn(x[1]) + c, n2(x[1]), x[2]]); });
    L.push(['b', T('صافي نقدية اليوم (حركة اليوم بس)', 'Net cash of the day (the day\'s movement only)'), (n2(tot) < 0 ? '−' : '') + m2(Math.abs(tot)) + c, n2(tot), 'dtot']);
    return L;
  }
  function dayRowsEl(ms, upTo, asOf) {
    var rows = []; dayList(dayData(ms, upTo), asOf).forEach(function (it) {
      var tr = d.createElement('tr'), a = d.createElement('td'), b = d.createElement('td'); tr.setAttribute('data-dsec', it[0]); if (it[3] != null) tr.setAttribute('data-amount', Number(it[3]).toFixed(2)); if (it[4]) tr.setAttribute('data-dk', it[4]);
      if (it[0] === 'h') { a.colSpan = 2; a.innerHTML = '<b></b>'; a.firstChild.textContent = it[1]; tr.appendChild(a); }
      else if (it[0] === 'n') { a.colSpan = 2; a.innerHTML = '<small></small>'; a.firstChild.textContent = it[1]; tr.appendChild(a); }
      else { if (it[0] === 'i') { a.innerHTML = '<small></small>'; a.firstChild.textContent = it[1]; } else if (it[0] === 's') { a.innerHTML = '<small></small>'; a.firstChild.textContent = '   ' + it[1]; a.style.paddingInlineStart = '14px'; } else a.textContent = it[1]; b.textContent = it[2]; if (it[0] === 'b') a.style.fontWeight = b.style.fontWeight = '700'; tr.appendChild(a); tr.appendChild(b); }
      rows.push(tr);
    }); return rows;
  }
  function patchReport0() {
    var root = $('novaDayReport'); if (!root || root.hasAttribute('data-nx223r')) return; var tbl = q('table', root); if (!tbl) return; root.setAttribute('data-nx223r', '1');
    var h1 = q('h1', root), isClosing = !!(h1 && /تقرير تقفيل الوردية|Shift closing report/.test(h1.textContent)), cl = closings(), rec = isClosing ? cl[cl.length - 1] : null, hd = q('.nova-dr-head', root);
    if (root.hasAttribute('data-reprint')) rec = cl.filter(function (x) { return String(x.id) === root.getAttribute('data-reprint'); })[0] || rec;
    if (hd && !isClosing) {
      [].forEach.call(hd.querySelectorAll('div'), function (c) { if (!c.children.length && /وقت الإغلاق|Closing time/.test(c.textContent)) c.textContent = c.textContent.replace('وقت الإغلاق', 'وقت الطباعة').replace('Closing time', 'Printed at'); });
      if (Number(st().openedAt)) { var tm = el('div', 'nova-dr-tmp', T('تقرير مؤقت — الوردية لسه مفتوحة', 'Interim report — the shift is still open')); tm.style.cssText = 'border:2px solid #111;padding:4px 8px;margin:6px 0;font-weight:700;text-align:center'; hd.insertBefore(tm, hd.firstChild); }
    }
    var trs = [].slice.call(tbl.querySelectorAll('tr')), lab = function (t) { return (t.cells[0] && t.cells[0].textContent || '').trim().replace(/\s+/g, ' '); };
    var exT = trs.filter(function (t) { return /^(المتوقع في الدرج|Expected in drawer)$/.test(lab(t)); })[0]; if (!exT) return;
    var b; try { b = rec ? recBrk(rec) : brkRows(); } catch (e) { return; }
    trs.forEach(function (t) { if (t !== exT && /^(رصيد الافتتاح|Opening float|مرتجعات نقدية|Cash returns|تحصيل مديونيات نقدًا|Cash debt collections|مصروفات وسداد من الدرج|Paid out of drawer|توريد للخزنة من الدرج|Transferred to vault)$/.test(lab(t))) t.remove(); });
    function row(label, amt, bold, plain) { var t = d.createElement('tr'), a = d.createElement('td'), c = d.createElement('td'); a.textContent = label; c.textContent = (plain ? m2(Math.abs(amt)) : sgn(amt)) + cur(); if (bold) { a.style.fontWeight = c.style.fontWeight = '700'; } t.setAttribute('data-brk-row', ''); t.appendChild(a); t.appendChild(c); return t; }
    var hh = d.createElement('tr'), hc = d.createElement('td'); hc.colSpan = 2; hc.innerHTML = '<b></b>'; hc.firstChild.textContent = T('تفصيل المتوقع في الدرج', 'Expected-cash breakdown'); hh.appendChild(hc); exT.parentNode.insertBefore(hh, exT);
    b.rows.forEach(function (x) { var t = row(x[1], x[2], false, x[0] === 'float'); t.setAttribute('data-brk-row', x[0]); t.setAttribute('data-amount', Number(x[2]).toFixed(2)); exT.parentNode.insertBefore(t, exT); if (x[0] === 'float') { var od = rec ? rec.openDn : J('nova-rx-shift-opdn-v1', null); if (od && (rec || String(od.sid) === String(Number(st().openedAt) || 0))) { var st2 = d.createElement('tr'), sc = d.createElement('td'); sc.colSpan = 2; sc.innerHTML = '<small></small>'; sc.firstChild.textContent = T('عدّ الفئات: ', 'Count: ') + dnText(od); st2.appendChild(sc); exT.parentNode.insertBefore(st2, exT); } } });
    exT.setAttribute('data-amount', Number(b.expected).toFixed(2)); exT.cells[1].innerHTML = '<b></b>'; exT.cells[1].firstChild.textContent = m2(b.expected) + cur();
    /* R225 1: the day section — the legacy day rows (they came from a screen snapshot and were missing from a reprint) give way to the one live builder */
    var onShiftView = !!(d.body.dataset && d.body.dataset.novaView === 'shift');
    if (isClosing || onShiftView) {
      var LEG = /^(إجمالي قبل الخصم|Total before discount|خصومات|Discounts|مبيعات بعد الخصم|Sales after discount|مرتجعات|Returns|صافي|Net|نقدي|Cash|بطاقة|Card|آجل|Credit|عدد الفواتير|Invoices|ضريبة متضمنة.*|VAT included.*|أصناف اتشالت قبل البيع.*|Items removed before the sale.*)$/, ix = trs.indexOf(exT);
      var zi = trs.length; trs.forEach(function (t, i) { if (i < zi && /^(الكاشير|Cashier|تقرير Z.*|Z report.*)$/.test(lab(t))) zi = i; }); /* the legacy «invoices / VAT» rows sit after the counted cash, before the signature rows */
      trs.forEach(function (t, i) { if (t.parentNode && ((i < ix && LEG.test(lab(t))) || (i > ix && i < zi && /^(عدد الفواتير|Invoices|ضريبة متضمنة.*|VAT included.*)$/.test(lab(t))))) t.remove(); });
      var first = tbl.rows[0], host = first ? first.parentNode : tbl; var reP = (root.hasAttribute('data-reprint') || isClosing) && rec; dayRowsEl(rec ? Number(rec.at) : Date.now(), reP ? Number(rec.at) : Date.now(), reP ? Number(rec.at) : 0).forEach(function (tr) { host.insertBefore(tr, first || null); });
    }
  }
  /* R226 3/4: the finishing pass over a printed report — an interim print (shift open, shift screen) is titled «تقرير وردية مؤقت»; the difference row is signed like everywhere else; no zero is ever printed with a sign */
  function zeroFix(node) { var wk = d.createTreeWalker(node, NodeFilter.SHOW_TEXT), n; while ((n = wk.nextNode())) { var v = n.nodeValue; if (v && /[+−\-]0\.00(?!\d)/.test(v)) { var v2 = v.replace(/(^|[^\d.])[+−\-](0\.00)(?!\d)/g, '$1$2'); if (v2 !== v) n.nodeValue = v2; } } }
  w.__nxZeroFix = zeroFix;
  function patchReport() {
    var root = $('novaDayReport'); if (!root || root.hasAttribute('data-nx226z')) return; patchReport0(); if (!root.hasAttribute('data-nx223r')) return; root.setAttribute('data-nx226z', '1');
    var h1 = q('h1', root), closing = !!(h1 && /تقرير تقفيل الوردية|Shift closing report/.test(h1.textContent)); if (h1 && !closing && isOpen() && d.body.dataset && d.body.dataset.novaView === 'shift') h1.textContent = T('تقرير وردية مؤقت', 'Interim shift report');
    var rows = [].slice.call(root.querySelectorAll('tr')), lb = function (t2) { return (t2.cells[0] && t2.cells[0].textContent || '').trim().replace(/\s+/g, ' '); }, dr = rows.filter(function (t2) { return /^(الفرق|Difference)$/.test(lb(t2)); })[0], cr = rows.filter(function (t2) { return /^(النقدي المعدود|Counted cash)$/.test(lb(t2)); })[0], er = rows.filter(function (t2) { return /^(المتوقع في الدرج|Expected in drawer)$/.test(lb(t2)) && t2.hasAttribute('data-amount'); })[0];
    if (dr && cr && er && dr.cells[1]) { var cv = parseFloat(String(cr.cells[1].textContent).replace(/[^\d.]/g, '')), df = Math.round((cv - Number(er.getAttribute('data-amount'))) * 100) / 100; if (isFinite(df)) { dr.cells[1].innerHTML = '<b></b>'; dr.cells[1].firstChild.textContent = sgn(df) + cur(); /* R228 6: the difference carries «ج.م» like every other amount, in the main-road and the history print alike */ dr.setAttribute('data-amount', df.toFixed(2)); } }
    if (closing) { var rc = closings(), rr = root.hasAttribute('data-reprint') ? rc.filter(function (x) { return String(x.id) === root.getAttribute('data-reprint'); })[0] : rc[rc.length - 1], pe = h1.nextElementSibling; if (rr && pe && pe.tagName === 'P') pe.textContent = T('أرقام الوردية اللي اتقفلت الساعة ', 'Numbers of the shift closed at ') + hm(Number(rr.at)); } /* R227 2: a closed print says WHEN it closed, never «دلوقتي» */
    zeroFix(root);
  }
  try { new MutationObserver(patchReport).observe(d.body, { childList: true, subtree: true }); } catch (e) { /* the report stays as built */ }
  /* ---------- 7 / 8. small frictions ---------- */
  var wasShift = true, awayN = 0;
  function frictions() {
    var lb = q('label[for=novaShiftFloat]'); if (lb && /^(رصيد افتتاح الدرج|Opening float)$/.test(lb.textContent.trim())) lb.textContent = T('رصيد أول الوردية (العهدة)', 'Opening float (custody)');
    var open = isOpen(); expEntries();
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
    + '.nx224-prev .r span,.nx224-prev .nx226-nw{white-space:pre}html body .nx224-prev .r b.nx226-nw bdi{direction:ltr;unicode-bidi:isolate}.nx224-prev{background:#f8fafc;border:1px solid #d0d5dd;border-radius:10px;padding:0 12px}.nx224-prev summary{min-height:48px;display:flex;align-items:center;font-weight:800;font-size:15px;cursor:pointer}.nx224-prev .r{display:flex;justify-content:space-between;gap:12px;padding:6px 0;border-top:1px solid #eaecf0;font-size:15px}.nx224-prev .r b{text-align:end;overflow-wrap:anywhere}.nx224-prev button{width:100%;min-height:48px;margin:8px 0 12px}'
    + '.nx221-calm [data-age-go]{display:block;width:100%;min-height:44px;margin-top:8px;font-weight:800}.nx221-calm{background:#fffaeb;border:1px solid #fedf89;border-radius:10px;padding:8px 12px;font-size:15px;color:#7a4300;font-weight:700}'
    + '.nx221-btns{display:flex;flex-direction:column;gap:6px}.nx221-btns button{min-height:44px;width:100%;text-align:start}'
    + '.nx221-live{font-size:14px;color:#344054;background:#f2f4f7;border-radius:8px;padding:6px 10px;line-height:1.5}.nx221-mv .mh{font-weight:800;font-size:14px;margin:4px 0}.nx221-mv .mi{font-size:14px;line-height:1.45;border-top:1px solid #eaecf0;padding:4px 0}.nx221-mv .mi b{display:block}'
    + '#novaExpensesSection :has(>[data-expno]){flex-wrap:wrap!important}#novaExpensesSection [data-expno]{flex:0 0 100%;order:99;text-align:right}.nx221-why{display:block;font-size:14px;font-weight:700;color:#b42318;margin-top:2px}.nx221-off{opacity:.6;cursor:not-allowed}.nx221-pt{position:fixed;z-index:100002;max-width:min(360px,calc(100vw - 16px));background:#7a271a;color:#fff;border-radius:10px;padding:10px 14px;font-size:15px;line-height:1.5;font-weight:700;box-shadow:0 6px 24px rgba(0,0,0,.35);pointer-events:none}'
    + '@media(max-width:800px){html body #novaPageView[data-view=shift]:not(#a#a#a#a#a#a#a#a#a#a){padding-bottom:150px!important}html body #novaPageView[data-view=shift]:not(#a#a#a#a#a#a#a#a#a#a):not(#a#a#a#a#a#a#a#a#a#a) #nxShTop{right:8px!important;left:8px!important;max-width:calc(100vw - 16px)!important;gap:8px!important}html body #novaPageView[data-view=shift]:not(#a#a#a#a#a#a#a#a#a#a):not(#a#a#a#a#a#a#a#a#a#a) #nxShTop .w{min-width:0!important;max-width:100%!important;flex:1 1 auto!important;font-size:15px!important;padding:5px 8px!important}html body #novaPageView[data-view=shift]:not(#a#a#a#a#a#a#a#a#a#a):not(#a#a#a#a#a#a#a#a#a#a) #nxShTop .nx-lk{min-width:0!important;flex:0 0 auto}#nxSh221{margin:10px 0}html body #nxScopeChip:not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a):not(#a){bottom:66px!important;left:8px!important}}'
    + '.nx221-mv .mh,.nx221-mv .mi{display:none}.nx223-brk .bh{font-weight:800;font-size:14px;margin:4px 0}.nx223-brk{border-bottom:2px solid #d0d5dd;margin-bottom:6px;padding-bottom:4px}.nx223-brk .br{display:flex;justify-content:space-between;gap:8px;font-size:14px;line-height:1.45;padding:2px 0}.nx223-brk .br span{flex:1 1 auto;min-width:0;overflow-wrap:anywhere}.nx223-brk .br b{flex:none;white-space:nowrap;direction:ltr}.nx223-brk .tot{border-top:1px solid #101828;margin-top:3px;padding-top:4px;font-weight:800;font-size:15px}'
    + 'html body #novaPageView[data-view=shift] .nx-rail #nxSh221:not(#a#a#a#a#a#a#a#a#a#a#a){order:-2}'
    + '.nx221-z{margin-top:8px;border-top:2px solid #d0d5dd;padding-top:6px}.nx221-z .zh{font-weight:800;font-size:15px;margin:8px 0 2px;color:#101828}.nx221-z .zr,.nx221-z .zs{display:flex;justify-content:space-between;gap:10px;font-size:15px;line-height:1.5;border-bottom:1px solid #eaecf0;padding:2px 0}.nx221-z .zs{font-size:14px;color:#475467;padding-inline-start:12px}.nx221-z b{white-space:nowrap}'
    + '.nx221-big{font-style:normal;font-weight:800;color:#b42318;background:#fef3f2;border:1px solid #fda29b;border-radius:999px;padding:0 8px;margin-inline-start:8px;font-size:13px;white-space:nowrap;display:inline-block}'
    + '.nx221-ov{position:fixed;inset:0;background:rgba(16,24,40,.55);z-index:100000;display:flex;align-items:center;justify-content:center;padding:12px}.nx221-box{position:relative;background:#fff;color:#101828;border-radius:14px;padding:16px 16px 14px;width:min(460px,100%);max-height:92vh;overflow:auto;box-sizing:border-box}.nx221-box.wide{width:min(720px,100%)}.nx221-box h3{margin:0 0 10px;font-size:18px}.nx221-box .x{position:absolute;inset-block-start:8px;inset-inline-end:10px;border:0;background:none;font-size:26px;min-width:44px;min-height:44px;cursor:pointer}'
    + '.nx221-box label{display:block;font-weight:700;margin:8px 0 4px}.nx221-box input[type=text],.nx221-box select{width:100%;box-sizing:border-box;min-height:44px;font-size:16px;padding:6px 10px;border:1px solid #98a2b3;border-radius:8px}.nx221-box .e{color:#b42318;min-height:20px;font-size:14px;margin-top:4px}.nx221-box .a{display:flex;gap:8px;margin-top:8px}.nx221-box .a button{min-height:44px;flex:1}'
    + '.nx221-box .bar{display:flex;flex-wrap:wrap;gap:8px;margin:6px 0}.nx221-box .bar select{flex:1 1 160px;width:auto}.nx221-box .seg{display:flex;gap:4px;flex-wrap:wrap}.nx221-box .seg button{min-height:44px;padding:0 14px;border:1px solid #98a2b3;background:#fff!important;color:#101828!important;border-radius:8px;font-size:15px;font-weight:700;cursor:pointer;opacity:1!important}.nx221-box .seg button[aria-pressed=true]{background:#101828!important;color:#fff!important;border-color:#101828}.nx221-box .it button,.nx221-box .a button.btn-secondary{color:#101828!important;background:#fff!important;border:1px solid #98a2b3}.nx221-box .a button.btn-primary{color:#fff!important}'
    + '.nx221-box .sum{background:#f2f4f7;border-radius:8px;padding:8px 10px;margin:6px 0;font-weight:700;font-size:15px}.nx221-box .it{border-top:1px solid #eaecf0;padding:8px 0}.nx221-box .it .h{font-weight:800}.nx221-box .it .n,.nx221-box .it .y{font-size:15px;line-height:1.5;margin:2px 0}.nx221-box .it button{min-height:44px;margin-top:4px}'
    + '.nx221-rep{width:min(620px,100%);background:#fff;border-radius:14px}.nx221-rep .nx-rep-scroll{padding:8px 12px;overflow:auto;max-height:70vh}.nx221-rep .nx-rep-foot{display:flex;gap:8px;padding:8px 12px}';
  var stl = d.createElement('style'); stl.id = 'nxSh221css'; stl.textContent = css; d.head.appendChild(stl);

  function tick() { if (!K()) return; [wrapRows, wrapApproval, paint, zCard, bigMark, expRows, frictions].forEach(function (f) { try { f(); } catch (e) { /* the shift screen keeps working */ }}); }
  w.__nxSh221 = { brkRec: function () { return brkRows(); }, refuse: refuse, shutMsg: shutMsg, handCounts: handCounts, zData: zData, zList: zList, tick: tick, recordMove: recordMove, deposits: deposits };
  setInterval(tick, 400); d.addEventListener('input', function () { setTimeout(tick, 0); }, true);
})();
