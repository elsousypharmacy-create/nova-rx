
/* UX-P30 receiving page (العمليات › استلام الطلبيات). On-device only: stock goes in through window.novaStock.addLot (same path as manual receive);
   a local receipts log (nova-rx-receipts-v1) keeps supplier / invoice / lines. Pending orders are read from the local PO store (nova.purchase.orders). Nothing is sent to any supplier. */
(function () {
  'use strict';
  var RK = 'nova-rx-receipts-v1', POK = 'nova.purchase.orders';
  /* R93 (Nova): ONE supplier list for the whole app. The provider's registry (nova-rx-suppliers-v1) is the only list: the two built-in names of the receive screen and every supplier of an earlier invoice or purchase order are registered in it the first time they are seen, so Receive, Accounts and the purchase screens never differ. A removed supplier stays as an archived tombstone (who / approver / when) so an old receipt can never bring it back. */
  (function supRegistry() { /* runs first of all the lazy files (500 loads before 550 / 606), also inside the receive iframe */
    var P = window.__novaSupplierProvider; if (!P || P.__reg || typeof P.suppliers !== 'function') return; P.__reg = 1;
    var SK = 'nova-rx-suppliers-v1', norm = function (x) { return String(x == null ? '' : x).trim(); }, low = function (x) { return norm(x).toLowerCase(); };
    function arr(k) { try { var a = JSON.parse(localStorage.getItem(k) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
    function registry() {
      var all = arr(SK), have = {}, add = [], names = ['أوميت', 'فارما أوفرسيز'];
      ['nova-rx-receipts-v1', 'nova.purchase.orders'].forEach(function (k) { arr(k).forEach(function (r) { if (r && r.supplier) names.push(String(r.supplier)); }); });
      all.forEach(function (x) { if (x && x.name) have[low(x.name)] = 1; });
      names.forEach(function (n) { var k = low(n); if (k && !have[k]) { have[k] = 1; add.push({ id: 'sup-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 7), name: norm(n).slice(0, 80), phone: '' }); } });
      if (add.length) { all = all.concat(add); try { localStorage.setItem(SK, JSON.stringify(all)); } catch (e) { /* a full disk never blocks a screen */ } }
      return all;
    }
    var oldAdd = P.addSupplier;
    P.suppliers = function () { return registry().filter(function (x) { return x && !x.archived && !/^\s*(?:—|–|-|بدون مورد.*|من غير مورد.*|لسه من غير مورد.*|مورد غير (?:محدد|معروف|معين)|غير محدد|no supplier|unassigned)\s*$/i.test(String(x.name == null ? '' : x.name)); }) /* R107: «no supplier» wording is never a supplier */.map(function (x) { return { id: x.id, name: x.name, phone: x.phone || '' }; }); };
    P.addSupplier = function (o) { /* adding a name that was removed brings the same supplier back */
      var n = norm(o && o.name), all = registry(), hit = all.filter(function (x) { return x && low(x.name) === low(n); })[0];
      if (!hit || !hit.archived) return oldAdd.call(P, o);
      delete hit.archived; delete hit.archivedBy; delete hit.archivedAp; delete hit.archivedAt; var ph = norm(o && o.phone); if (ph) hit.phone = ph.slice(0, 20);
      localStorage.setItem(SK, JSON.stringify(all)); return { id: hit.id, name: hit.name };
    };
  })();
  var SUPPLIERS = ['أوميت', 'فارما أوفرسيز'];
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function money(n) { return (Math.round((Number(n) || 0) * 100) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ج.م'; }
  function today() { var d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }
  function read(k) { const a = JSON.parse(window.NovaReceiptOperations.readRaw(localStorage, k) || '[]'); if (!Array.isArray(a)) throw new Error('invalid-store'); return a; }
  function receipts() { return read(RK).filter(function (r) { return r && Array.isArray(r.lines); }); }
  /* R97 (competitor member #5): the last known purchase price of a line (this supplier first, else any supplier), from the saved receipts */
  function normN(x) { return String(x || '').replace(/\s+/g, ' ').trim().toLowerCase(); }
  function lastBuy(l, sup) {
    var best = null, same = null;
    try {
      receipts().forEach(function (r) {
        if (r.cancelled || r.pending || tRcp(r)) return; /* R100/R103: a test supplier / «R90-TEST-1» invoice never counts as a last purchase — switch on or off */
        (r.lines || []).forEach(function (x) {
          var hit = (l.key && x.key === l.key) || (l.code && x.code && x.code === l.code) || (l.name && normN(x.name) === normN(l.name)); if (!hit) return;
          var c = Number(x.invoiceCost != null ? x.invoiceCost : x.cost); if (!(c > 0)) return;
          var rec = { price: c, supplier: r.supplier || '', date: String(r.date || r.at || '').slice(0, 10), at: String(r.at || r.date || '') };
          if (!best || rec.at > best.at) best = rec;
          if (sup && r.supplier === sup && (!same || rec.at > same.at)) same = rec;
        });
      });
    } catch (_) { /* no history → no hint */ }
    return same || best;
  }

  /* R98 (Nova): the receive search is the SAME search as the order screen — near-duplicates merged, the ingredient word groups, clean names, stock + last purchase on every row, items you bought before first, 12 rows */
  var INTEL_LOADING = false;
  function intel() {
    var I = window.NovaPurchaseIntel; if (I) return I;
    if (!INTEL_LOADING && document.head) { INTEL_LOADING = true; try { var sc = document.createElement('script'); sc.src = '/purchase-intel.js'; sc.onload = function () { try { patchCards(); if (form && form.side) form.side(); } catch (_) { /* the next render picks it up */ } }; document.head.appendChild(sc); } catch (_) { /* the plain list still works */ } }
    return null;
  }
  function dn(name) { return disp(name); }
  function invL(n) { var I = window.NovaPurchaseIntel; return I && I.invLabel ? I.invLabel(n) : String(n == null ? '' : n); } /* R99: a test record named «…-CANCEL-…» never shows that word */
  function stockOfP(p) { /* R100: the SAME balance the order search shows (the app's own ledger, else the catalogue figure); null = really unknown */
    try { var f = window.novaStockNow, v = typeof f === 'function' ? f(p) : null; if (v != null && v !== '' && isFinite(Number(v))) return Number(v); } catch (_) { /* falls back to the ledger */ }
    try { var S = window.novaStock; var v2 = S && S.available ? S.available(S.keyOf(p)) : null; return v2 == null || !isFinite(Number(v2)) ? null : Number(v2); } catch (_) { return null; }
  }
  function richSearch(t, limit) {
    if (!t || !window.novaSearch) return [];
    var res = window.novaSearch.search(t, 60) || [], I = intel();
    if (!I) return res.slice(0, limit || 12);
    var ing = ''; try { ing = I.ingOfQuery(t); } catch (_) { ing = ''; }
    if (ing && window.NOVA_DEMO && Array.isArray(window.NOVA_DEMO.products)) {
      var seen = {}; res.forEach(function (p) { seen[p.name] = 1; });
      window.NOVA_DEMO.products.forEach(function (p) { if (res.length < 80 && !seen[p.name] && I.ingOfItem({ name: p.name, nameEn: p.nameEn, generic: p.generic || '' }, ing)) res.push(p); });
    }
    var qL = String(t).toLowerCase().replace(/\s+/g, ' ').trim(); /* R99: «Vitamont» finds «VITAMOUNT» — Latin spelling slips meet through a vowel-less skeleton */
    if (/^[a-z][a-z .-]{3,}$/.test(qL) && I.lskel && window.NOVA_DEMO && Array.isArray(window.NOVA_DEMO.products)) {
      var sk = I.lskel(qL), have = {}; res.forEach(function (p) { have[p.name] = 1; });
      if (sk.length >= 4) window.NOVA_DEMO.products.forEach(function (p) { if (res.length < 80 && !have[p.name] && p.nameEn && (I.lskel(String(p.nameEn).split(' ')[0]).indexOf(sk) === 0 || I.lskel(p.nameEn).indexOf(sk) >= 0)) res.push(p); });
    }
    var rcp = []; try { rcp = I.buysIndex(receipts()); } catch (_) { rcp = []; }
    var wrapped = res.map(function (p, i) { var k = window.novaStock ? window.novaStock.keyOf(p) : (p.barcode || p.name); return { p: p, it: { key: String(k) + '#' + i, name: dn(p.name), stock: stockOfP(p), code: p.barcode || '' }, i: i, k: k }; });
    var buysOf = function (w) { return I.buysFor(rcp, { key: w.k, code: w.p.barcode || '', name: w.p.name }); };
    wrapped.forEach(function (w) { w.buys = buysOf(w); });
    var dm = {}; try { dm = I.dupMap(wrapped.map(function (w) { return w.it; }), function (it) { var w = wrapped.filter(function (x) { return x.it === it; })[0]; return !!(w && w.buys.length); }); } catch (_) { dm = {}; }
    var keep = wrapped.filter(function (w) { return !dm[w.it.key]; });
    keep.sort(function (a, b) { return (b.buys.length ? 1 : 0) - (a.buys.length ? 1 : 0) || a.i - b.i; });
    return keep.slice(0, limit || 12).map(function (w) {
      /* R99 (Nova b): a spelling twin is merged into ONE row, but its balance is never hidden — combined stock + a visible note */
      var tw = wrapped.filter(function (x) { return dm[x.it.key] === w.it.key; });
      var tb = tw.filter(function (x) { return x.buys.length; })[0]; w.p.__lb = w.buys[0] || (tb ? tb.buys[0] : null) || null;
      var known = [w.it.stock].concat(tw.map(function (x) { return x.it.stock; })).filter(function (v) { return v != null; });
      w.p.__stk = known.length ? known.reduce(function (a, v) { return a + v; }, 0) : null; /* the combined balance of every spelling (same number whichever spelling you search by) */
      w.p.__twin = tw.map(function (x) { return { n: x.it.name, s: x.it.stock, c: x.it.code || x.it.barcode || x.it.gtin || '' }; }); w.p.__own = w.it.stock; w.p.__ownN = w.it.name; w.p.__ownC = w.it.code || w.it.barcode || w.it.gtin || '';
      return w.p;
    });
  }
  function sugBtn(attr, k, p) {
    var lb = p.__lb, stk = p.__stk, tl = p.__twin || [];
    var FIX = 'هيتعرف بعد جرد الصنف أو استلام فاتورة بيه', pn = function (v, n, raw) { return (v != null ? v : 'غير معروف') + ' (' + (raw || dn(n || p.name)) + (v != null ? ' — المخزون' : ' — مفيش جرد ولا حركة') + ')'; };
    var stkTxt;
    if (tl.length) { /* R103 (Nova): a merged balance shows its split + each part's source; an unknown one says why and what fixes it */
      var allP = [{ v: p.__own, n: p.__ownN || p.name, c: p.__ownC }].concat(tl.map(function (x) { return { v: x.s, n: x.n, c: x.c }; })), knP = allP.filter(function (x) { return x.v != null; }); var dnN = allP.map(function (x) { return dn(x.n || p.name); }); if (dnN.some(function (x, i) { return dnN.indexOf(x) !== i; })) allP.forEach(function (x) { x.raw = String(x.n || p.name).replace(/\s+/g, ' ').trim() + (x.c ? ' · كود ' + x.c : ''); }); /* identical cleaned names → show the names as written + each one's code */
      stkTxt = knP.length ? 'الرصيد ' + stk + ' = ' + allP.map(function (x) { return pn(x.v, x.n, x.raw); }).join(' + ') + ' — نفس الصنف بإملاءين' + (knP.length < allP.length ? ' (الإملاء الباقي رصيده غير معروف — ' + FIX + ')' : '') : 'الرصيد غير معروف — السبب: نفس الصنف بإملاءين (' + allP.map(function (x) { return x.raw || dn(x.n); }).join(' + ') + ') ومفيش جرد ولا حركة لأي منهم — ' + FIX;
    } else stkTxt = stk != null ? 'الرصيد ' + stk : 'الرصيد غير معروف — السبب: مفيش جرد ولا حركة مسجّلة للصنف ده — ' + FIX;
    var meta = stkTxt + ' · ' + (lb ? 'آخر شراء ' + money(lb.price) + (lb.supplier ? ' · ' + lb.supplier : '') + (lb.date ? ' · ' + lb.date : '') : 'مفيش شراء محفوظ'), tw = '';
    return '<button type="button" ' + attr + '="' + k + '"><span class="rcv-sug-n">' + esc(dn(p.name)) + (p.price ? '<small data-rs-price title="سعر الكتالوج (مش آخر شراء)">كتالوج ' + money(p.price) + '</small>' : '') + '</span><small class="rcv-sug-m" data-rs-meta>' + esc(meta + tw) + '</small></button>';
  }
  function lbText(lb) { return lb ? 'آخر شراء ' + money(lb.price) + (lb.supplier ? ' · ' + lb.supplier : '') + (lb.date ? ' · ' + lb.date : '') : 'مفيش شراء سابق للصنف ده'; }
  var DKIND = { damaged: 'تالف', expired: 'منتهي الصلاحية', 'return': 'مرتجع للمورد' };
  function saveReceipt(receipt) {
    const rows = JSON.parse(localStorage.getItem(RK) || '[]');
    if (!Array.isArray(rows)) throw new Error('invalid-receipt-store');
    const index = rows.findIndex(row => row?.id === receipt.id);
    if (index < 0) rows.push(receipt);
    else rows[index] = receipt;
    localStorage.setItem(RK, JSON.stringify(rows));
    try { refreshCnt(); } catch (_) { /* the counters catch up at the next event */ }
  }
  /* R95 (Nova): explicit «استلامات النهارده» / «استلامات الشهر» (count and money) on the receiving screen — live invoices only, the cancelled ones named and not counted; same definitions as the invoice list */
  function rcvCounters() {
    const d = new Date(), pad = n => String(n).padStart(2, '0'), td = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()), mo = td.slice(0, 7);
    const all = visRcp(receipts()).shown.filter(r => !r.pending), c = { today: { n: 0, m: 0, x: 0 }, month: { n: 0, m: 0, x: 0 } };
    all.forEach(function (r) {
      const inT = String(r.at || '').slice(0, 10) === td, inM = String(r.date || r.at || '').slice(0, 7) === mo;
      [[inT, c.today], [inM, c.month]].forEach(function (p) { if (!p[0]) return; if (r.cancelled) p[1].x++; else { p[1].n++; p[1].m += total(r); } });
    });
    return c;
  }
  function rcvCntHtml() {
    const c = rcvCounters(), en = localStorage.getItem('nova-rx-language') === 'en';
    const row = (k, lbl, o) => '<div data-cnt="' + k + '" data-n="' + o.n + '" data-m="' + (Math.round(o.m * 100) / 100) + '" data-x="' + o.x + '" style="padding:6px 0;border-top:1px solid rgba(128,140,155,.35)"><b style="display:block;font-size:14px">' + lbl + '</b><span style="font-size:13px;line-height:1.5">' + o.n + (en ? ' invoices' : ' فاتورة') + ' · ' + money(o.m) + (o.x ? ' · ' + o.x + (en ? ' cancelled (not counted)' : ' ملغية (مش محسوبة)') : '') + '</span></div>';
    return row('today', en ? 'Received today' : 'استلامات النهارده', c.today) + row('month', en ? 'Received this month' : 'استلامات الشهر', c.month);
  }
  function refreshCnt() { const el = document.getElementById('rcvCnt'); if (el) el.innerHTML = rcvCntHtml(); }
  window.addEventListener('storage', function (e) { if (!e || !e.key || e.key === RK) { try { refreshCnt(); } catch (_) { /* the counters catch up at the next event */ } } });
  window.addEventListener('focus', function () { try { refreshCnt(); } catch (_) { /* kept */ } });
  document.addEventListener('visibilitychange', function () { try { refreshCnt(); } catch (_) { /* kept */ } });
  /* R97: an order marked «اتبعتت» (or received) on the Orders screen shows up in the waiting list here without a reload */
  function refreshWaiting() { try { if (form && form.side) form.side(); refreshCnt(); } catch (_) { /* the list catches up at the next event */ } }
  window.addEventListener('storage', function (e) { if (!e || !e.key || e.key === POK || e.key === 'novaShowTestV1') { refreshWaiting(); if (e && e.key === 'novaShowTestV1') { try { renderContent(host); } catch (_) { /* next render */ } } } });
  window.addEventListener('nova:shell-show', refreshWaiting);
  window.addEventListener('focus', refreshWaiting);
  function appliedCount(receipt) {
    try {
      return receipt.lines.filter((line, index) => window.novaStock.hasReceiptLine(receipt.id + '/' + index)).length;
    } catch (_) { return 0; }
  }
  /* R99 (Nova c): damaged / expired / returned boxes make a DRAFT credit note for the owner to approve — it NEVER touches the supplier balance by itself */
  var CDK = 'novaSupplierCreditDraftsV1';
  function creditDraftsOf(receipt) {
    var out = []; try { window.NovaReceiptOperations.effectiveLines(receipt).forEach(function (l) {
      var d = l.defect; if (!d || !(Number(d.qty) > 0)) return; var c = Number(l.invoiceCost != null ? l.invoiceCost : l.cost) || 0;
      out.push({ name: l.name, kind: d.kind, qty: Number(d.qty), cost: c, amount: Math.round(Number(d.qty) * c * 100) / 100, why: d.why || '' });
    }); } catch (_) { out = []; } return out;
  }
  function recordCreditDraft(receipt) {
    try {
      var items = creditDraftsOf(receipt); if (!items.length) return;
      var all = read(CDK); if (!Array.isArray(all)) all = [];
      if (all.some(function (x) { return x && x.receiptId === receipt.id; })) return;
      all.push({ id: 'cd-' + receipt.id, receiptId: receipt.id, supplier: receipt.supplier || '', invoice: receipt.invoice || '', items: items, amount: Math.round(items.reduce(function (a, x) { return a + x.amount; }, 0) * 100) / 100, status: 'draft', at: new Date().toISOString() });
      localStorage.setItem(CDK, JSON.stringify(all));
    } catch (_) { /* the receipt is already saved; the draft can be made from the invoice again */ }
  }
  function recordSupplierInvoice(receipt) {
    try {
      const amt = Math.round(total(receipt) * 100) / 100;
      const supName = String(receipt.supplier || '').trim();
      if (!(amt > 0) || !supName || !window.NovaSupplierAccounts || typeof window.NovaSupplierAccounts.createSupplierAccounts !== 'function') return;
      const prov = window.__novaSupplierProvider;
      const key = supName.toLowerCase();
      let sup = prov && typeof prov.suppliers === 'function' ? prov.suppliers().find(s => s && String(s.name || '').trim().toLowerCase() === key) : null;
      if (!sup && prov && typeof prov.addSupplier === 'function') {
        try { sup = prov.addSupplier({ name: supName }); } catch (_) {}
      }
      const supId = String((sup && sup.id) || ('sup-rcv-' + key.replace(/[^a-z0-9\u0600-\u06ff]+/g, '-').slice(0, 32) || receipt.id));
      const acct = window.NovaSupplierAccounts.createSupplierAccounts(localStorage, 'nova.supplierAccounts');
      let raw = null;
      try { raw = JSON.parse(localStorage.getItem('nova.supplierAccounts') || 'null'); } catch (_) {}
      if (!raw || !raw.suppliers || !raw.suppliers[supId]) acct.setSupplier(supId, { name: supName, termDays: 30 });
      acct.addInvoice({ id: String(receipt.id), supplierId: supId, amount: amt, at: Date.parse(receipt.at) || Date.now(), ref: receipt.invoice || receipt.id, due: receipt.due });
    } catch (_) {}
  }
  function applyReceipt(receipt) {
    const lines = receipt.lines;
    let poResult, grn;
    if (receipt.poId) {
      const ledger = window.NovaStockLedger.createLedger(localStorage, 'nova.stock.ledger');
      const retryLedger = {
        append(movement) {
          const prior = ledger.movements(movement.code).find(m =>
            m.kind === movement.kind && m.ref === movement.ref && m.lot === movement.lot);
          if (!prior) return ledger.append(movement);
          if (prior.qty !== movement.qty || prior.expiry !== movement.expiry || prior.cost !== movement.cost) {
            throw new Error('receipt-movement-conflict');
          }
          return prior;
        }
      };
      const store = window.NovaPurchaseOrders.createStore(localStorage, retryLedger);
      grn = { ref: receipt.invoice, lines: lines.map(({ code, lot, expiry, qty, cost, defect }) => ({ code, lot, expiry, qty: qty - (defect ? defect.qty : 0), cost })) };
      const po = store.get(receipt.poId);
      const prior = po.grns.find(entry => entry.ref === grn.ref);
      if (prior && JSON.stringify(prior.lines) !== JSON.stringify(grn.lines)) throw new Error('receipt-conflict');
      poResult = prior ? { po, warnings: prior.warnings || [] } : store.receive(receipt.poId, grn, { confirmed: true, by: receipt.by });
    }
    for (const [index, line] of lines.entries()) {
      if (!window.novaStock.addLot(line.defect ? { ...line, qty: line.qty - line.defect.qty } : line, receipt.id + '/' + index, { opening: true })?.ok) throw new Error('stock-save-failed'); /* R97: damaged / expired / returned units are recorded on the line but never enter sellable stock */
    }
    /* R68: a new selling price typed on a received line also becomes the item's list (catalog) price and is written in the price history; it never stays only on the lot */
    try {
      const C = window.novaCatalogApi, S = window.novaStock, KK = window.__nxK, prods = (window.NOVA_DEMO && window.NOVA_DEMO.products) || [];
      for (const line of lines) {
        const np = Math.round(Number(line.price) * 100) / 100; if (!(np > 0) || !C || !S) continue;
        const p = prods.find(x => x && S.keyOf(x) === line.key); if (!p) continue;
        const old = Number(p.price) || 0; if (Math.abs(old - np) < 0.005) continue;
        if (KK && KK.allowEdit) KK.allowEdit('سعر بيع جديد من استلام فاتورة ' + String(receipt.invoice || ''), true);
        const rs = C.updateItem(p.barcode || line.key, { price: np });
        if (rs && rs.ok && KK && KK.ev) KK.ev('price', { item: p.name, key: line.key, amount: np, from: old.toFixed(2), to: np.toFixed(2), field: 'سعر البيع', why: 'استلام فاتورة ' + String(receipt.invoice || ''), scope: 'products' });
      }
    } catch (_) { /* a price that could not be written never blocks the receipt */ }
    /* R93 (Nova): the purchase price typed on a received line (approved with the receipt itself) becomes the item's catalog purchase price — before / after, cashier and approver are logged; Orders rows and searches show it at once */
    try {
      const KP = window.__nxK, S2 = window.novaStock, prods2 = (window.NOVA_DEMO && window.NOVA_DEMO.products) || [];
      if (KP && KP.pcostSet && S2) for (const line of lines) {
        const c = Math.round((Number(line.invoiceCost != null ? line.invoiceCost : line.cost) || 0) * 100) / 100; if (!(c > 0)) continue;
        const p = prods2.find(x => x && S2.keyOf(x) === line.key);
        KP.pcostSet({ key: line.key, code: line.code, name: (p && p.name) || line.name, cost: c, base: p ? (Number(p.purchasePrice) > 0 ? Number(p.purchasePrice) : Number(p.cost) > 0 ? Number(p.cost) : null) : null, invoice: receipt.invoice, by: receipt.byName, ap: receipt.ap });
      }
    } catch (_) { /* a price that could not be written never blocks the receipt */ }
    const finished = { ...receipt, pending: false, poState: poResult?.po.state || null,
      warnings: (poResult?.warnings || []).map(warning => warning.type) };
    saveReceipt(finished);
    try { /* R63: one stock-log line per received invoice: who received, who approved the door, which invoice / supplier, how many lines; the amount is the invoice cost and shows only under the accounts approval */
      const K = window.__nxK, qn = lines.reduce((a, l) => a + (Number(l.qty) || 0), 0);
      if (K && K.ev) K.ev('recv', { item: 'استلام فاتورة ' + String(receipt.invoice || '') + (receipt.supplier ? ' — ' + receipt.supplier : ''), chg: lines.length + ' بند · إجمالي الكمية ' + qn + (lines.some(l => l.defect) ? ' · منها ' + lines.reduce((a, l) => a + (l.defect ? l.defect.qty : 0), 0) + ' علبة تالف/منتهي/مرتجع (' + lines.filter(l => l.defect).map(l => String(l.name) + ': ' + DKIND[l.defect.kind] + ' — ' + l.defect.why).join('؛ ') + ')' : ''), amount: Math.round(lines.reduce((t, l) => t + lineMoney(l), 0) * 100) / 100, why: receipt.poId ? 'على أمر شراء' : 'استلام مباشر', scope: 'products' });
    } catch (_) { /* the log never blocks the receipt */ }
    recordSupplierInvoice(finished);
    recordCreditDraft(finished);
    if (poResult) {
      try { window.novaReceiptSync?.afterReceive(poResult.po, grn); } catch (_) {}
    }
  }
  function poDamaged(id) { /* boxes that arrived damaged / expired / returned on this order's invoices (not sellable, not re-ordered: they wait for a credit note) */
    try { return receipts().filter(function (r) { return r.poId === id && !r.cancelled && !r.pending; }).reduce(function (s, r) { return s + window.NovaReceiptOperations.effectiveLines(r).reduce(function (a, l) { return a + (l.defect ? Number(l.defect.qty) || 0 : 0); }, 0); }, 0); } catch (_) { return 0; }
  }
  
  
  function tWord(v) { return /test|تجريب|[اإأآ]ختبار/i.test(String(v == null ? '' : v)); }
  function showT() { try { return localStorage.getItem('novaShowTestV1') === '1'; } catch (_) { return false; } }
  function hideT(a, f) { if (showT()) return { shown: a, hidden: 0 }; var k = a.filter(function (x) { return !f(x); }); return { shown: k, hidden: a.length - k.length }; }
  function tRcp(r) { return !!r && (tWord(r.supplier) || tWord(r.invoice) || /^R\d{2,3}-/i.test(String(r.invoice || '')) || /^(\d)\1{3,}$/.test(String(r.invoice || '').trim()) || (Array.isArray(r.lines) && r.lines.some(function (l) { return !!l && tWord(l.name); })) || tWord(r.id) || tWord(r.poId) || !!(r.cancelled && tWord(r.cancelled.reason))); }
  function visRcp(a) { return hideT(a, tRcp); }
  function shownPOs() { return hideT(pendingPOs(), function (p) { return tWord(p.id) || tWord(p.supplier); }); }
  function setT(on) { try { if (on) localStorage.setItem('novaShowTestV1', '1'); else localStorage.removeItem('novaShowTestV1'); } catch (_) { /* no storage */ } }
  function tTok(r) { if (!r) return ''; var inv = String(r.invoice || ''); if (tWord(inv) || /^R\d{2,3}-/i.test(inv)) return inv; if (tWord(r.supplier)) return String(r.supplier); if (tWord(r.id)) return String(r.id); if (tWord(r.poId)) return String(r.poId); return r.cancelled ? 'ملغية بسبب اختبار' : ''; }
  function tCodes(a) { var seen = {}, out = []; a.forEach(function (x) { var t = tTok(x); if (t && !seen[t]) { seen[t] = 1; out.push(t); } }); return out.slice(0, 4).join('، ') + (out.length > 4 ? ' +' + (out.length - 4) : ''); }
  
  function testLine(n, codes, total) {
    if (showT()) return '<p class="rcv-testline on" data-rcv-testline data-rcv-testline-on role="status">✓ الاختبار ظاهر دلوقتي — ' + (total ? total + ' سجل اختبار' + (codes ? ': <b dir="ltr">' + esc(codes) + '</b>' : '') : 'مفيش سجلات اختبار هنا') + ' <button type="button" class="rcv-btn sm" data-rcv-showtest="0">إخفاء الاختبار</button></p>';
    return n > 0 ? '<p class="rcv-testline" data-rcv-testline role="status">⚠ ' + n + ' سجل اختبار مستبعد' + (codes ? ': <b dir="ltr">' + esc(codes) + '</b>' : '') + ' — العدادات والإجماليات من غيرهم <button type="button" class="rcv-btn sm" data-rcv-showtest="1">إظهار الاختبار</button></p>' : '';
  }
  function pendingPOs() { return read(POK).filter(function (p) { return p && Array.isArray(p.lines) && ['sent', 'accepted', 'partial'].indexOf(p.state) >= 0; }); }
  function boxes(r) { return window.NovaReceiptOperations.effectiveLines(r).reduce(function (s, l) { return s + (Number(l.qty) || 0); }, 0); }
  // RCV-BONUS: a bonus line keeps qty = paid + bonus (stock); money uses paid x invoice price while the line is uncorrected
  function hasBonus(l) { return l.bonus > 0 && l.paidQty != null && l.qty === l.paidQty + l.bonus; }
  function lineMoney(l) { return hasBonus(l) && l.invoiceCost != null ? (Number(l.paidQty) || 0) * (Number(l.invoiceCost) || 0) : (Number(l.qty) || 0) * (Number(l.cost) || 0); }
  function qtyLabel(l) { return hasBonus(l) ? l.paidQty + ' + ' + l.bonus + ' بونص' : nBox(l.qty); }
  // Arabic counting: 1 علبة واحدة · 2 علبتين · 3–10 علب · 11+ علبة
  function nBox(n) { n = Number(n) || 0; return n === 1 ? 'علبة واحدة' : n === 2 ? 'علبتين' : n + (n >= 3 && n <= 10 ? ' علب' : ' علبة'); }
  function total(r) { return window.NovaReceiptOperations.effectiveLines(r).reduce(function (s, l) { return s + lineMoney(l); }, 0); }
  function nItems(n) { return n === 1 ? 'صنف واحد' : n === 2 ? 'صنفين' : n + (n >= 3 && n <= 10 ? ' أصناف' : ' صنف'); }
  var CANON_DONE = false;
  function disp(name) { /* R99: ONE clean spelling everywhere on this screen (machine code, stray dot, spelling slip) — display only, the stored name never changes */
    var d = window.novaDispName ? window.novaDispName(name) : String(name || ''), I = window.NovaPurchaseIntel;
    if (!I || !I.displayName) { intel(); return d; }
    if (!CANON_DONE && window.NOVA_DEMO && Array.isArray(window.NOVA_DEMO.products)) { CANON_DONE = true; try { I.setCanon(window.NOVA_DEMO.products.map(function (p) { return p && p.name; })); } catch (_) { /* names stay as they are */ } }
    return I.displayName(d);
  }
  var AR_M = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  // dd/mm/yyyy (or d-m-yyyy, or ISO) -> yyyy-mm-dd; '' when invalid
  function parseDmy(v) {
    v = String(v || '').trim();
    var m = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(v);
    var y, mo, d;
    if (m) { y = +m[1]; mo = +m[2]; d = +m[3]; }
    else { m = /^(\d{1,2})[\/.\-](\d{1,2})[\/.\-](\d{2,4})$/.exec(v); if (!m) return ''; d = +m[1]; mo = +m[2]; y = +m[3]; if (y < 100) y += 2000; }
    var dt = new Date(Date.UTC(y, mo - 1, d));
    if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) return '';
    return y + '-' + String(mo).padStart(2, '0') + '-' + String(d).padStart(2, '0');
  }
  function fmtDate(s) {
    if (!s) return '—';
    var m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(String(s).trim());
    if (m && +m[2] >= 1 && +m[2] <= 12) return String(+m[3]).padStart(2, '0') + '/' + String(+m[2]).padStart(2, '0') + '/' + m[1];
    var d = new Date(s);
    return !isNaN(d.getTime()) ? String(d.getUTCDate()).padStart(2, '0') + '/' + String(d.getUTCMonth() + 1).padStart(2, '0') + '/' + d.getUTCFullYear() : String(s);
  }
  var lastDone = ''; // RCV-WS: the «اتسجلت» note shown in the fresh inline invoice after a save
  function toast(m) { if (typeof window.novaToast === 'function') window.novaToast(m); }
  var I = {
    cam: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M14.5 4h-5L7 7H4a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V9a2 2 0 0 0-2-2h-3z"/><circle cx="12" cy="13" r="3"/></svg>',
    plus: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>',
    truck: '<svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h11v10H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/></svg>',
    x: '<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12"/></svg>'
  };

  const receiptOps = window.NovaReceiptOperations;
  /* R100 (Nova): the ONE reconciliation line — same numbers in the waiting list, before confirming, the invoice details and the print */
  window.__nxFit = function () { 
    var s = document.getElementById('rcvScanSug'); if (!s || s.hidden) return; var sig = s.querySelectorAll('[data-spick]').length + ':' + innerHeight + ':' + s.clientWidth + ':' + s.scrollHeight; if (s.getAttribute('data-nxfit') === sig) return; /* nothing changed — a scroll never re-fits (it would snap the list back to the top) */ var st = s.scrollTop; s.style.removeProperty('max-height');
    var R = [].slice.call(s.querySelectorAll('[data-spick]')), f = s.querySelector('.nx-hint'), a = f ? f.offsetHeight : 0, L = Math.min(340, innerHeight * .38), n = 0, t = 0, o = R[0] ? R[0].getBoundingClientRect().top - s.getBoundingClientRect().top : 0;
    R.forEach(function (r) { var h = r.offsetHeight; if (!n || 2 * o + t + h + a <= L) { t += h; n++; } });
    if (n && n < R.length) s.style.setProperty('max-height', Math.ceil(o + t + a + (parseFloat(getComputedStyle(s).paddingBottom) || 0) + 1) + 'px', 'important'); /* R103: no sliver of the next row above the hint */
    s.scrollTop = st; s.setAttribute('data-nxfit', sig);
  };
  function pdTxt(a, g) { var I = intel(); return I && I.priceDiff ? I.priceDiff(a, g) : 'اتطلب ' + Number(a).toFixed(2) + ' واستلمت ' + Number(g).toFixed(2); }
  function recHtml(rec, pdList) {
    if (!rec) return '';
    return '<div class="rcv-rec" data-rec><p data-rec-line>' + esc(rec.line) + '</p>' + (rec.money ? '<p data-rec-money>' + esc(rec.money) + '</p>' : '') + (pdList && pdList.length ? pdList.map(function (t) { return '<p data-rec-pd class="rcv-rec-pd">' + esc(t) + '</p>'; }).join('') : '') + '</div>';
  }
  function poRec(po) { /* the order's reconciliation from its saved invoices */
    var I = intel(); if (!I || !I.reconcile || !po) return null;
    var q = po.lines.reduce(function (s, l) { return s + (Number(l.qty) || 0); }, 0), got = po.lines.reduce(function (s, l) { return s + Math.min(Number(l.received) || 0, Number(l.qty) || 0); }, 0);
    var rs = receipts().filter(function (r) { return r.poId === po.id && !r.cancelled && !r.pending; }), owed = 0, credit = 0, pds = [];
    rs.forEach(function (r) { owed += total(r); creditDraftsOf(r).forEach(function (c) { credit += c.amount; }); });
    po.lines.forEach(function (pl) { rs.forEach(function (r) { window.NovaReceiptOperations.effectiveLines(r).forEach(function (l) { if (l.code !== pl.code && l.key !== pl.code) return; var c = Number(l.invoiceCost != null ? l.invoiceCost : l.cost) || 0; if (c > 0 && Number(pl.cost) > 0 && Math.abs(c - Number(pl.cost)) > 0.004) pds.push((po.lines.length > 1 ? disp(pl.name || pl.code) + ': ' : '') + pdTxt(pl.cost, c)); }); }); });
    var rec = I.reconcile({ ordered: q, sound: got, damaged: poDamaged(po.id), owed: rs.length ? owed : undefined, credit: rs.length ? credit : undefined });
    return { rec: rec, pds: pds.filter(function (t, i, a) { return a.indexOf(t) === i; }) };
  }
  function patchCards() { /* the shared helper loads lazily: cards drawn before it arrived get their reconciliation block without re-drawing the page (no open form is disturbed) */
    document.querySelectorAll('.rcv-po[data-rcv-card]').forEach(function (c) {
      var po = read(POK).filter(function (p) { return p && p.id === c.getAttribute('data-rcv-card'); })[0]; if (!po || c.querySelector('[data-rec]')) return;
      var got = po.lines.reduce(function (s2, l) { return s2 + Math.min(Number(l.received) || 0, Number(l.qty) || 0); }, 0); if (!(got > 0 || poDamaged(po.id) > 0)) return;
      var pr = poRec(po), bar = c.querySelector('.rcv-bar'); if (pr && bar) bar.insertAdjacentHTML('afterend', recHtml(pr.rec, pr.pds));
    });
  }
  function reviewRec(po, lines, rows) { /* before confirming: this arrival added to what already came */
    var I = intel(); if (!I || !I.reconcile) return '';
    var ordered = 0, prior = 0, qty = 0, dmg = 0, owed = 0, credit = 0, pds = [];
    rows.forEach(function (r) { if (r.unordered) return; ordered += Number(r.ordered) || 0; prior += Number(r.prior) || 0; qty += Number(r.quantity) || 0; if (r.costChanged && r.expectedCost > 0) pds.push((rows.length > 1 ? disp(r.name) + ': ' : '') + pdTxt(r.expectedCost, (r.costs || [])[0])); });
    lines.forEach(function (l) { var dq = l.defect ? Number(l.defect.qty) || 0 : (l.dstat ? Number(l.dqty) || 0 : 0), c = Number(l.cost) || 0, ds = Math.min(100, Math.max(0, Number(l.disc) || 0)), tq = (l.paidQty != null ? Number(l.paidQty) : Number(l.qty)) || 0; dmg += dq; owed += tq * c * (1 - ds / 100); credit += dq * c * (1 - ds / 100); });
    if (!(qty > 0)) return '';
    var rec = I.reconcile({ ordered: ordered, sound: Math.max(0, prior + qty - dmg), damaged: dmg + poDamaged(po.id), owed: owed, credit: credit });
    return recHtml(rec, pds);
  }
  function reviewTable(po, lines) {
    const rows = receiptOps.review(po, lines.map(line => line.paidQty != null ? { ...line, qty: line.paidQty, cost: line.invoiceCost != null ? line.invoiceCost : line.cost } : line));
    if (!rows.length) return '';
    const diffs = rows.filter(row => row.excess || row.unordered || row.costChanged || row.remaining > 0).length;
    return '<details class="rcv-rev"' + (diffs ? ' open' : '') + '><summary><h3>مراجعة الاستلام</h3><span class="rcv-rev-state" data-diff="' + (diffs ? 1 : 0) + '">' + (diffs ? diffs + ' فرق عن الطلبية' : 'مطابق للطلبية') + '</span></summary>' + reviewRec(po, lines, rows) + '<div class="rcv-review-scroll"><table><thead><tr>' +
      ['الصنف', 'المطلوب', 'سبق استلامه', 'الواصل الآن', 'الباقي', 'الزيادة', 'سعر الشراء'].map(label => '<th>' + label + '</th>').join('') +
      '</tr></thead><tbody>' + rows.map(row => '<tr' + (row.excess || row.unordered || row.costChanged ? ' class="rcv-difference"' : '') + '><td>' + esc(disp(row.name)) +
        (row.unordered ? '<small>خارج الطلبية</small>' : '') + '</td><td data-label="المطلوب">' + (row.ordered ?? '—') + '</td><td data-label="سبق استلامه">' + row.prior + '</td><td data-label="الواصل الآن">' + row.quantity +
        '</td><td data-label="الباقي">' + (row.remaining ?? '—') + '</td><td data-label="الزيادة">' + row.excess + '</td><td data-label="سعر الشراء">' + row.costs.map(money).join(' / ') +
        (row.costChanged ? '<small>سعر الطلبية ' + money(row.expectedCost) + '</small>' : '') + '</td></tr>').join('') + '</tbody></table></div></details>';
  }
  function modal(title, content) {
    const previous = document.activeElement;
    const overlay = document.createElement('div');
    overlay.className = 'rcv-ov'; overlay.dir = 'rtl';
    overlay.innerHTML = '<div class="rcv-dlg rcv-controls" role="dialog" aria-modal="true" aria-label="' + esc(title) + '">' +
      '<div class="rcv-dlg-h"><h2>' + esc(title) + '</h2><button type="button" class="rcv-x" aria-label="إغلاق" data-control-close>×</button></div>' +
      '<div class="rcv-control-body">' + content + '</div></div>';
    document.body.appendChild(overlay);
    function close() { overlay.remove(); document.removeEventListener('keydown', onKey, true); if (previous?.isConnected) previous.focus(); }
    function onKey(event) {
      if (!overlay.contains(document.activeElement)) return;
      if (event.key === 'Escape') { event.preventDefault(); event.stopPropagation(); close(); }
      if (event.key === 'Tab') {
        const controls = [...overlay.querySelectorAll('button,input,textarea,a[href]')].filter(el => !el.disabled && el.offsetParent !== null);
        const first = controls[0], last = controls[controls.length - 1];
        if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
        else if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
      }
    }
    overlay.querySelector('[data-control-close]').onclick = close;
    document.addEventListener('keydown', onKey, true);
    overlay.querySelector('button').focus();
    return { overlay, close };
  }
  function actionActor(action) {
    const actor = window.novaAuth?.current();
    if (!actor || !window.novaPerms?.require(action)) throw new Error('permission');
    return actor;
  }
  const controlErrors = {
    permission: 'سجل دخول مستخدم لديه صلاحية الإجراء من الإعدادات.',
    'reason-required': 'اكتب سبب التعديل.', 'bad-qty': 'اكتب كميات صحيحة أكبر من أو تساوي صفر.',
    'no-changes': 'لم تتغير أي كمية.', 'stock-reserved': 'الصنف محجوز في فاتورة بيع. أكملها أو ألغها أولًا.',
    'insufficient-stock': 'الكمية المتبقية لا تسمح بالتصحيح بعد حركات البيع أو التحويل.',
    'receipt-changed': 'الفاتورة اتعدلت من شاشة أخرى. افتح التصحيح من جديد.',
    'po-changed': 'الطلبية اتغيرت. افتح تفاصيلها من جديد.',
    'receipt-unavailable': 'أكمل حفظ الاستلام قبل التصحيح.', 'bad-transition': 'حالة الطلبية اتغيرت. افتحها من جديد.',
    'pending-receipt': 'أكمل الاستلام المتوقف قبل إلغاء الكمية الباقية.'
  };
  function errorText(error) { return controlErrors[error.code || error.message] || 'تعذر إكمال الحفظ. أعد المحاولة لاستكمال نفس العملية.'; }
  function receiptActions(receipt) {
    return '<div class="rcv-actions rcv-receipt-actions">' +
      (receipt.poId ? '<button type="button" class="rcv-btn sm" data-rcv-order="' + esc(receipt.poId) + '">الطلبية الأصلية</button>' : '') +
      '<button type="button" class="rcv-btn sm" data-rcv-moves="' + esc(receipt.id) + '">حركة المخزون وسجل التعديل</button>' +
      '<button type="button" class="rcv-btn sm" data-rcv-correct="' + esc(receipt.id) + '">تصحيح الكميات</button></div>';
  }
  function openCorrection(id) {
    const receipt = receipts().find(row => row.id === id && !row.pending);
    if (!receipt) return;
    const lines = receiptOps.effectiveLines(receipt);
    const view = modal('تصحيح كميات الفاتورة ' + receipt.invoice,
      '<p>راجع الكميات الصحيحة. سيتم تسجيل حركة فرق مرتبطة بالفاتورة.</p><div class="rcv-review-scroll"><table><thead><tr><th>الصنف</th><th>الصلاحية</th><th>الكمية الحالية</th><th>الكمية الصحيحة</th><th>الفرق</th></tr></thead><tbody>' +
      lines.map((line, index) => '<tr><td>' + esc(disp(line.name)) + '</td><td dir="ltr" data-label="الصلاحية">' + esc(line.expiry) + '</td><td data-label="الكمية الحالية">' + line.qty +
        '</td><td data-label="الكمية الصحيحة"><input type="number" min="0" step="1" data-correct-index="' + index + '" value="' + line.qty + '" aria-label="الكمية الصحيحة ' + esc(disp(line.name)) + '"></td><td data-label="الفرق" data-correct-delta="' + index + '">0</td></tr>').join('') +
      '</tbody></table></div><label class="rcv-control-label">سبب التصحيح<textarea id="rcvCorrectionReason" maxlength="500" required></textarea></label>' +
      '<p id="rcvCorrectionError" role="alert"></p><button type="button" class="rcv-btn primary" id="rcvCorrectionSave">مراجعة وتأكيد التصحيح</button>');
    const inputs = [...view.overlay.querySelectorAll('[data-correct-index]')];
    inputs.forEach((input, index) => input.oninput = () => { view.overlay.querySelector('[data-correct-delta="' + index + '"]').textContent = Number(input.value) - lines[index].qty; });
    const operationId = window.novaStock.newKey();
    const save = view.overlay.querySelector('#rcvCorrectionSave');
    let request = null;
    save.onclick = async () => {
      if (save.disabled) return;
      save.disabled = true;
      try {
        const actor = actionActor('stock.adjust');
        if (!request) {
          if (inputs.some(input => input.value.trim() === '')) throw new Error('bad-qty');
          const reason = view.overlay.querySelector('#rcvCorrectionReason').value.trim();
          if (!reason) throw new Error('reason-required');
          if (!(await ask('تأكيد تسجيل فرق الكميات على المخزون؟', { title: 'تعديل الكميات', ok: 'سجّل الفرق' }))) return;
          request = { id: operationId, receiptId: id, version: (receipt.corrections || []).length,
            quantities: inputs.map(input => Number(input.value)), reason };
        }
        await window.novaStock.withLock(() => receiptOps.correct(localStorage, request, {
          actor: actionActor('stock.adjust'), allowed: window.novaPerms.require('stock.adjust'),
          available: (key, lot, expiry) => window.novaStock.lots(key).find(row => row.lot === lot && row.expiry === expiry)?.onHand || 0,
          hasHold: key => window.novaStock.holds().some(row => row.key === key)
        }));
        view.close(); render(); openMovements(id); toast('تم تسجيل تصحيح الاستلام');
      } catch (error) {
        // A persisted journal owns the submitted values until recovery completes.
        if (!localStorage.getItem(receiptOps.KEYS.journal)) request = null;
        view.overlay.querySelector('#rcvCorrectionError').textContent = errorText(error);
      } finally { save.disabled = false; }
    };
  }
  function openMovements(id) {
    const receipt = receipts().find(row => row.id === id);
    if (!receipt) return;
    const original = receipt.lines.map(line => '<tr><td>' + esc(disp(line.name)) + '</td><td data-label="الكمية المضافة">' + (hasBonus(line) ? line.paidQty + ' + ' + line.bonus + ' بونص' : line.qty) + '</td><td data-label="الصلاحية">' + esc(line.expiry) + '</td><td data-label="سعر الشراء">' + money(line.cost) + '</td></tr>').join('');
    modal('حركة المخزون · فاتورة ' + receipt.invoice,
      '<p>' + esc(receipt.supplier) + ' · ' + fmtDate(receipt.date) + (receipt.poId ? ' · ' + esc(receipt.poId) : '') + '</p>' +
      '<h3>الاستلام الأصلي</h3><div class="rcv-review-scroll"><table><thead><tr><th>الصنف</th><th>الكمية المضافة</th><th>الصلاحية</th><th>سعر الشراء</th></tr></thead><tbody>' + original + '</tbody></table></div>' +
      '<h3>التصحيحات</h3>' + ((receipt.corrections || []).map(correction => '<section class="rcv-audit"><b>' + esc(correction.by.name) + '</b> · <time dir="ltr">' + esc(correction.at) + '</time><p>' + esc(correction.reason) + '</p>' +
        correction.changes.map(change => '<p>' + esc(disp(receipt.lines[change.index].name)) + ' · ' + change.before + ' ← ' + change.after + ' · فرق المخزون <b dir="ltr">' + (change.delta > 0 ? '+' : '') + change.delta + '</b></p>').join('') + '</section>').join('') || '<p>لا توجد تصحيحات.</p>'));
  }
  function openOrder(id) {
    const po = read(POK).find(row => row.id === id);
    if (!po) return;
    const related = receipts().filter(receipt => receipt.poId === id);
    const view = modal('الطلبية ' + po.id,
      '<p>' + esc(po.supplier) + '</p><div class="rcv-review-scroll"><table><thead><tr><th>الصنف</th><th>المطلوب</th><th>المستلم</th><th>المنتظر</th><th>ملغي من الباقي</th></tr></thead><tbody>' +
      po.lines.map(line => '<tr><td>' + esc(disp(line.name || line.code)) + '</td><td data-label="المطلوب">' + line.qty + '</td><td data-label="المستلم">' + line.received + '</td><td data-label="المنتظر">' + Math.max(0, line.qty - line.received - (line.cancelledQty || 0)) + '</td><td data-label="ملغي من الباقي">' + (line.cancelledQty || 0) + '</td></tr>').join('') +
      '</tbody></table></div><h3>فواتير الاستلام</h3>' + (related.map(receipt => '<button type="button" class="rcv-btn" data-open-receipt="' + esc(receipt.id) + '">' + esc(receipt.invoice) + (receipt.pending ? ' · يحتاج استكمال' : '') + '</button>').join('') || '<p>لم يتم الاستلام بعد.</p>') +
      (po.state === 'partial' ? '<p>الكمية الناقصة ما زالت منتظرة.</p><button type="button" class="rcv-btn" data-rcv-close-rest="' + esc(po.id) + '">إلغاء الكمية الباقية</button>' : '') +
      (po.closure ? '<p class="rcv-audit">تم إنهاء الطلبية مع إلغاء الباقي · ' + esc(po.closure.reason) + ' · ' + esc(po.closure.by) + ' · ' + esc(po.closure.at) + '</p>' : ''));
    const closeRest = view.overlay.querySelector('[data-rcv-close-rest]');
    if (closeRest) closeRest.onclick = event => { event.stopPropagation(); view.close(); closeRemaining(id); };
    view.overlay.querySelectorAll('[data-open-receipt]').forEach(button => button.onclick = () => {
      view.close(); render();
      const row = document.getElementById('rcv-' + button.dataset.openReceipt);
      if (row) { row.open = true; row.scrollIntoView({ block: 'center' }); row.querySelector('summary').focus(); }
      else { const receipt = related.find(row => row.id === button.dataset.openReceipt); if (receipt?.pending) openForm(receipt); else openMovements(button.dataset.openReceipt); }
    });
  }
  function closeRemaining(id) {
    const po = read(POK).find(row => row.id === id);
    if (!po) return;
    const view = modal('إلغاء الكمية الباقية من ' + id,
      '<label class="rcv-control-label">سبب إلغاء الباقي<textarea id="rcvCloseReason" maxlength="500" required></textarea></label>' +
      '<p id="rcvCloseError" role="alert"></p><button type="button" class="rcv-btn primary" id="rcvCloseSave">تأكيد إلغاء الباقي</button>');
    const operationId = window.novaStock.newKey(), save = view.overlay.querySelector('#rcvCloseSave');
    save.onclick = async () => {
      if (save.disabled) return;
      save.disabled = true;
      try {
        const actor = actionActor('purchases.manage');
        const reason = view.overlay.querySelector('#rcvCloseReason').value.trim();
        if (!reason) throw new Error('reason-required');
        if (!(await ask('تأكيد إنهاء الطلبية وإلغاء الكمية التي لم تصل؟', { title: 'إنهاء الطلبية', ok: 'أنهِ الطلبية' }))) return;
        await window.novaStock.withLock(() => {
          const currentActor = actionActor('purchases.manage');
          if (receipts().some(row => row.poId === id && row.pending)) throw new Error('pending-receipt');
          const store = window.NovaPurchaseOrders.createStore(localStorage, window.NovaStockLedger.createLedger(localStorage));
          store.closeRemaining(id, { id: operationId, reason, version: po.history.length }, { confirmed: true, by: currentActor.id });
        });
        view.close(); render(); toast('تم إنهاء الطلبية وإلغاء الباقي');
      } catch (error) { view.overlay.querySelector('#rcvCloseError').textContent = errorText(error); }
      finally { save.disabled = false; }
    };
  }

  // RCV-DEL (owner 2026-11-29): drop a waiting order from the receive screen. Nothing received yet → cancel it;
  // part received → the existing «إلغاء الباقي» flow (asks the reason). Stock and history stay as they are.
  // PHASE7: the app's own question box (app/595) in place of the browser's; the browser's box only if that is not loaded yet.
  function ask(text, opts) {
    return window.novaDialog && typeof window.novaDialog.confirm === 'function' ? window.novaDialog.confirm(text, opts) : Promise.resolve(window.confirm(text));
  }
  async function cancelOrder(id) {
    const po = read(POK).find(row => row.id === id);
    if (!po) return '';
    if (po.state === 'partial' || (po.grns && po.grns.length)) { closeRemaining(id); return ''; }
    if (!(await ask('حذف طلبية ' + po.supplier + ' (' + nItems(po.lines.length) + ')؟\nمش هتظهر في الطلبيات المستنية تاني.', { title: 'حذف الطلبية', ok: 'احذف', danger: true }))) return '';
    try {
      const actor = actionActor('purchases.manage');
      if (receipts().some(row => row.poId === id && row.pending)) throw new Error('pending-receipt');
      window.NovaPurchaseOrders.createStore(localStorage, window.NovaStockLedger.createLedger(localStorage)).cancel(id, { confirmed: true, by: actor.id });
      render(); toast('اتحذفت طلبية ' + po.supplier);
      return 'اتحذفت طلبية ' + po.supplier;
    } catch (error) { return errorText(error); }
  }

  var host = null;
  function render(view) {
    host = view || host;
    try { return renderContent(host); }
    catch (_) {
      if (host) host.innerHTML = '<div class="rcv"><p role="alert">تعذر قراءة بيانات الاستلام. راجع مساحة التخزين ثم أعد المحاولة.</p><button type="button" class="rcv-btn" data-rcv="retry">إعادة المحاولة</button></div>';
    }
  }
  function renderContent(view) {
    host = view || host; if (!host) return;
    var vr = visRcp(receipts().slice().reverse()), vp = shownPOs(), tx = vr.hidden + vp.hidden, receiptsList = vr.shown, all = receiptsList.filter(r => !r.pending), pending = receiptsList.filter(r => r.pending), pos = vp.shown, t = today();
    var live = all.filter(function (r) { return !r.cancelled; }), nCx = all.length - live.length; /* R94 (Nova): every invoice counter leaves the cancelled invoices out and says how many were left out */
    var cxN = function (n) { return n > 0 ? ' · ' + n + (localStorage.getItem('nova-rx-language') === 'en' ? ' cancelled (not counted)' : ' ملغية (مش محسوبة)') : ''; };
    var todaysAll = all.filter(function (r) { return String(r.at || '').slice(0, 10) === t; }), monthAll = all.filter(function (r) { return String(r.date || r.at || '').slice(0, 7) === t.slice(0, 7); });
    var todays = todaysAll.filter(function (r) { return !r.cancelled; }), month = monthAll.filter(function (r) { return !r.cancelled; });
    var h = '<div class="rcv">'
      + '<div class="nova-page-header rcv-head"><div><h1>الطلبيات</h1><p>استلم فاتورة المورد وأضفها للمخزون بالتشغيلة والصلاحية.</p></div>'
      + '<div class="rcv-actions"><button type="button" class="rcv-btn" data-rcv="photo">' + I.cam + 'قراءة فاتورة بالصورة</button><button type="button" class="rcv-btn primary" data-rcv="new">' + I.plus + 'استلام فاتورة</button></div></div>'
      + '<div class="rcv-kpis">'
      + '<div class="rcv-kpi"><small>استلامات النهارده</small><strong>' + todays.length + '</strong><span>' + (todays.length ? nBox(todays.reduce(function (s, r) { return s + boxes(r); }, 0)) : 'لسه مفيش') + cxN(todaysAll.length - todays.length) + '</span></div>'
      + '<div class="rcv-kpi"><small>طلبيات مستنية</small><strong>' + pos.length + '</strong><span>من «طلب»</span></div>'
      + '<div class="rcv-kpi"><small>استلامات الشهر</small><strong>' + money(month.reduce(function (s, r) { return s + total(r); }, 0)) + '</strong><span>' + month.length + (localStorage.getItem('nova-rx-language') === 'en' ? ' invoices' : ' فاتورة') + cxN(monthAll.length - month.length) + '</span></div>'
      + '</div>' + testLine(tx, tCodes(receipts().filter(tRcp).concat(pendingPOs().filter(function (p) { return tWord(p.id) || tWord(p.supplier); }).map(function (p) { return { id: p.id, supplier: p.supplier }; }))), receipts().filter(tRcp).length + pendingPOs().filter(function (p) { return tWord(p.id) || tWord(p.supplier); }).length);
    h += '<section class="rcv-sec"><div class="rcv-sec-h"><h2>طلبيات مستنية الاستلام</h2><span class="rcv-count">' + pos.length + '</span></div>';
    if (!pos.length) h += '<p class="rcv-empty-line">مفيش طلبيات مستنية — اللي بتأكدها من «طلب» هتظهر هنا.</p>';
    else h += '<div class="rcv-pos">' + pos.map(function (p) {
      var q = p.lines.reduce(function (s, l) { return s + (Number(l.qty) || 0); }, 0), got = p.lines.reduce(function (s, l) { return s + Math.min(Number(l.received) || 0, Number(l.qty) || 0); }, 0);
      var pct = q ? Math.round(got * 100 / q) : 0;
      return '<div class="rcv-po" data-rcv-card="' + esc(p.id) + '" title="دوس عشان تستلم الطلبية"><div class="rcv-po-top"><b>' + esc(p.supplier) + '</b><span class="rcv-tag" data-state="' + esc(p.state) + '">' + (p.state === 'partial' ? 'وصل جزء' : 'مستني') + '</span></div>'
        + '<small>' + esc(p.id) + ' · ' + fmtDate(p.sentAt || p.createdAt) + ' · ' + nItems(p.lines.length) + '</small>'
        + '<p class="rcv-po-items">' + esc(p.lines.slice(0, 3).map(function (l) { return disp(l.name || l.code); }).join('، ')) + (p.lines.length > 3 ? ' +' + (p.lines.length - 3) : '') + '</p>'
        + '<div class="rcv-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + pct + '"><i style="width:' + pct + '%"></i></div>'
        + (function () { var pr = (got > 0 || poDamaged(p.id) > 0) ? poRec(p) : null; return pr ? recHtml(pr.rec, pr.pds) : ''; })()
        + '<div class="rcv-po-foot"><span data-po-prog>' + got + ' / ' + q + ' علبة سليمة' + (got > 0 || poDamaged(p.id) > 0 ? '' : ' · لسه ما وصلش حاجة') + '</span><button type="button" class="rcv-btn sm" data-rcv-order="' + esc(p.id) + '">تفاصيل الطلبية</button><button type="button" class="rcv-btn sm primary" data-rcv-po="' + esc(p.id) + '">استلم</button></div></div>';
    }).join('') + '</div>';
    h += '</section>';
    if (pending.length) h += '<section class="rcv-sec"><div class="rcv-sec-h"><h2>استلامات تحتاج استكمال</h2><span class="rcv-count">' + pending.length + '</span></div><div class="rcv-pos">' + pending.map(r =>
      '<div class="rcv-po"><div class="rcv-po-top"><b>' + esc(r.supplier) + ' · ' + esc(invL(r.invoice)) + '</b><span class="rcv-tag" data-state="partial">مسودة · يحتاج استكمال</span></div><div class="rcv-po-foot"><span>اتحفظ ' +
      appliedCount(r) + ' من ' + r.lines.length + '</span><button type="button" class="rcv-btn sm primary" data-rcv-resume="' +
      esc(r.id) + '">كمّل الاستلام</button></div></div>').join('') + '</div></section>';
    var isEmbed = document.documentElement.classList.contains('nova-embed');
    if (isEmbed) {
      h += '<section class="rcv-sec"><div class="rcv-sec-h"><h2>سجل الفواتير</h2><span class="rcv-count">' + live.length + '</span>' + (nCx ? '<small class="rcv-cx" style="font-size:14px;color:#6b7683;margin-inline-start:8px">' + cxN(nCx).slice(3) + '</small>' : '') + '</div>';
      if (!all.length) h += '<div class="rcv-empty">' + I.truck + '<b>لسه مفيش استلامات</b><span>لما المندوب يوصل، اضغط «استلام فاتورة» واكتب الأصناف، أو صوّر الفاتورة.</span><div class="rcv-actions"><button type="button" class="rcv-btn" data-rcv="needs">اطلب من النواقص</button><button type="button" class="rcv-btn" data-rcv="history">سجل الفواتير</button></div></div>';
      else h += '<div class="rcv-po"><div class="rcv-po-top"><b>آخر فاتورة: ' + esc(all[0].supplier) + ' · ' + esc(invL(all[0].invoice)) + '</b><span class="rcv-tag">' + fmtDate(all[0].date || all[0].at) + '</span></div><small>' + nItems(all[0].lines.length) + ' · ' + boxes(all[0]) + ' علبة · ' + money(total(all[0])) + '</small><div class="rcv-po-foot"><div class="rcv-actions"><button type="button" class="rcv-btn sm" data-rcv-correct="' + esc(all[0].id) + '">تصحيح الكميات</button><button type="button" class="rcv-btn sm" data-rcv-moves="' + esc(all[0].id) + '">حركة المخزون</button></div><button type="button" class="rcv-btn sm primary" data-rcv="history">عرض سجل الفواتير</button></div></div>';
      h += '</section></div>';
    } else {
      h += '<section class="rcv-sec"><div class="rcv-sec-h"><h2>آخر الاستلامات</h2><span class="rcv-count">' + live.length + '</span>' + (nCx ? '<small class="rcv-cx" style="font-size:14px;color:#6b7683;margin-inline-start:8px">' + cxN(nCx).slice(3) + '</small>' : '') + '</div>';
      if (!all.length) h += '<div class="rcv-empty">' + I.truck + '<b>لسه مفيش استلامات</b><span>لما المندوب يوصل، اضغط «استلام فاتورة» واكتب الأصناف، أو صوّر الفاتورة.</span><button type="button" class="rcv-btn" data-rcv="needs">اطلب من النواقص</button></div>';
      else h += '<div class="rcv-table"><div class="rcv-tr rcv-th"><span>التاريخ</span><span>المورد</span><span>رقم الفاتورة</span><span>الأصناف</span><span>الإجمالي</span></div>'
        + all.slice(0, 50).map(function (r) {
          return '<details class="rcv-row" id="rcv-' + esc(r.id) + '"><summary class="rcv-tr"><span>' + fmtDate(r.date || r.at) + '</span><span><b>' + esc(r.supplier) + '</b>' + (r.poId ? ' <small class="rcv-po-ref">' + esc(r.poId) + '</small>' : '') + (r.warnings && r.warnings.length ? ' <small class="rcv-warn" title="' + esc(r.warnings.join('، ')) + '">⚠ ' + r.warnings.length + '</small>' : '') + '</span><span dir="ltr">' + esc(invL(r.invoice)) + '</span><span>' + nItems(r.lines.length) + ' · ' + boxes(r) + ' علبة</span><span><b>' + money(total(r)) + '</b></span></summary>'
            + '<div class="rcv-lines">' + window.NovaReceiptOperations.effectiveLines(r).map(function (l) { return '<div><span>' + esc(disp(l.name)) + '</span><span>' + qtyLabel(l) + '</span><span dir="ltr">' + esc(l.autoLot ? '—' : l.lot) + '</span><span dir="ltr">' + esc(String(l.expiry || '').slice(0, 7)) + '</span><span>' + money(lineMoney(l)) + '</span>' + (l.discPct ? '<small class="rcv-note">خصم ' + l.discPct + '% على ' + money(l.listCost) + '</small>' : '') + (l.defect ? '<small class="rcv-note rcv-bad">' + esc(DKIND[l.defect.kind] || l.defect.kind) + ' ' + l.defect.qty + ' علبة — ' + esc(l.defect.why) + ' (مش داخلة المخزون)</small>' : '') + '</div>'; }).join('') + (r.priceDev && r.priceDev.length ? '<div class="rcv-note rcv-dev">سعر مختلف عن آخر شراء (اتأكد قبل الحفظ): ' + r.priceDev.map(function (d) { return esc(disp(d.name)) + ' ' + money(d.old) + ' ← ' + money(d.nu); }).join('، ') + '</div>' : '') + (r.due ? '<div class="rcv-note">الاستحقاق: ' + esc(fmtDate(new Date(r.due).toISOString().slice(0, 10))) + '</div>' : '') + '</div>' + receiptActions(r) + '</details>';
        }).join('') + '</div>';
      h += '</section></div>';
    }
    var keep = inlineMode() && form && form.inline ? form.ov : null;
    host.innerHTML = h;
    if (!inlineMode()) return;
    var root = host.querySelector('.rcv'); root.classList.add('rcv-ws');
    if (keep) { root.appendChild(keep); form.side(); } else openForm();
  }
  // RCV-WS (owner 2026-11-29): inside «الطلبيات» receiving works like the sale screen — one screen, scan on top, the lines
  // table, a side column with the waiting orders, the total and «تأكيد الاستلام»; no dialog, no buttons to pick first.
  function inlineMode() { return document.documentElement.classList.contains('nova-embed'); }

  // ---------- invoice form ----------
  var form = null;
  // Expiry input: MM/YY. Accepts 1126, 11/26, 11/2026, 2026-11. Returns internal 'YYYY-MM' or ''.
  function parseExp(v) {
    v = String(v || '').trim(); var m, mo, y;
    if ((m = /^(\d{4})-(\d{1,2})$/.exec(v))) { y = +m[1]; mo = +m[2]; }
    else if ((m = /^(\d{1,2})\s*[\/\-.]\s*(\d{2}|\d{4})$/.exec(v)) || (m = /^(\d{2})(\d{2}|\d{4})$/.exec(v))) { mo = +m[1]; y = +m[2]; if (m[2].length === 2) y += 2000; }
    else return '';
    if (mo < 1 || mo > 12 || y < 2000 || y > 2099) return '';
    return y + '-' + String(mo).padStart(2, '0');
  }
  function expShow(e) { return /^\d{4}-\d{2}/.test(e || '') ? e.slice(5, 7) + '/' + e.slice(2, 4) : (e || ''); }
  function blankLine(p) { return { key: p && p.key || '', name: p && p.name || '', code: p && p.code || '', qty: p && (p.paidQty != null ? p.paidQty : p.qty) || '', bonus: p && p.bonus || '', lot: p && !p.autoLot && p.lot || '', exp: p && p.expiry ? p.expiry.slice(0, 7) : '', cost: p && p.listCost != null ? p.listCost : p && p.invoiceCost != null ? p.invoiceCost : (p && p.cost != null ? p.cost : ''), price: p && p.expiry && p.price != null ? p.price : '', disc: p && p.discPct ? p.discPct : '', dstat: p && p.defect ? p.defect.kind : '', dqty: p && p.defect ? p.defect.qty : '', dwhy: p && p.defect ? p.defect.why : '', csrc: p && p.csrc || '', cost0: p && p.csrc ? (p.listCost != null ? p.listCost : p.invoiceCost != null ? p.invoiceCost : p.cost != null ? p.cost : '') : '' }; } // a new price is pre-filled only when resuming a saved receipt line (never the catalog price)
  function openForm(pre) {
    if (document.getElementById('rcvForm')) {
      if (!(form && form.inline) || !form.release()) return;
    }
    var inline = inlineMode();
    var prevFocus = document.activeElement;
    pre = pre || {};
    var st = { lines: (pre.lines && pre.lines.length ? pre.lines : inline ? [] : [null]).map(blankLine), poId: pre.poId || '', pending: pre.pending ? pre : null };
    function supNames() { /* R93: ONE supplier list for the app — the registry of app/548 (the built-in names and every supplier of an earlier invoice or order are registered there the first time they are seen) */
      try { var pv = window.__novaSupplierProvider; if (pv && typeof pv.suppliers === 'function') return pv.suppliers().map(function (x) { return x.name; }).filter(Boolean); } catch (e) { /* falls back below */ }
      return SUPPLIERS.concat(receipts().map(function (r) { return r.supplier; })).filter(function (s, i, a) { return s && a.indexOf(s) === i; });
    }
    var sups = supNames();
    var ov = document.createElement('div'); ov.id = 'rcvForm'; ov.className = 'rcv-ov'; ov.dir = 'rtl';
    ov.innerHTML = '<div class="rcv-dlg" role="dialog" aria-modal="true" aria-labelledby="rcvTitle">'
      + '<div class="rcv-dlg-h"><h2 id="rcvTitle">استلام فاتورة' + (st.poId ? ' <small>' + esc(st.poId) + '</small>' : '') + '</h2><button type="button" class="rcv-x" data-rcv-close aria-label="إغلاق">' + I.x + '</button></div>'
      + '<div class="rcv-meta"><div class="rcv-supbox"><label for="rcvSup">المورد <b class="rcv-req" aria-hidden="true">*</b></label><select id="rcvSup" aria-required="true"></select><small id="rcvSupTx" class="rcv-suptx" data-rcv-suptest hidden></small>'
      + '<div id="rcvSupNewBox" class="rcv-supnew" hidden><input id="rcvSupNew" autocomplete="off" maxlength="60" placeholder="اسم المورد الجديد" aria-label="اسم المورد الجديد"><button type="button" class="rcv-btn sm primary" id="rcvSupAdd">إضافة</button><button type="button" class="rcv-btn sm" id="rcvSupCancel" aria-label="رجوع لقائمة الموردين" title="رجوع">×</button></div></div>'
      + '<label for="rcvInv"><span>رقم الفاتورة <b class="rcv-req" aria-hidden="true">*</b></span><input id="rcvInv" dir="ltr" autocomplete="off" aria-required="true" value="' + esc(pre.invoice || '') + '" placeholder="مثلًا 10452"></label>'
      + '<label for="rcvDate"><span>تاريخ الفاتورة</span><input id="rcvDate" type="text" inputmode="numeric" dir="ltr" placeholder="dd/mm/yyyy" maxlength="10" autocomplete="off" value="' + esc(fmtDate(pre.date || today())) + '"></label>'
      + '<label for="rcvDue"><span>الاستحقاق</span><input id="rcvDue" type="text" inputmode="numeric" dir="ltr" aria-label="تاريخ استحقاق الفاتورة (اختياري)" placeholder="اختياري" maxlength="10" autocomplete="off" value="' + esc(pre.due ? fmtDate(new Date(pre.due).toISOString().slice(0, 10)) : '') + '"></label></div>'
      + '<div id="rcvLines" class="rcv-grid"></div>'
      + '<button type="button" class="rcv-add" data-rcv-add>' + I.plus + 'إضافة صنف</button>'
      + '<section id="rcvReview" class="rcv-review" aria-label="مراجعة فروق الاستلام"></section>'
      + '<div class="rcv-dlg-f"><div class="rcv-sum" id="rcvSum"></div><div id="rcvMsg" class="rcv-msg" role="alert"></div><div id="rcvMissing" class="rcv-missing" aria-live="polite"></div>'
      + '<div class="rcv-dlg-btns"><button type="button" class="rcv-btn" data-rcv-close>إلغاء</button><button type="button" class="rcv-btn primary" id="rcvOk">تأكيد الاستلام وإضافة للمخزون</button></div></div></div>';
    var wsRoot = inline && host && host.querySelector('.rcv');
    if (wsRoot) {
      ov.classList.add('rcv-inline');
      var dlg = ov.querySelector('.rcv-dlg'); dlg.removeAttribute('aria-modal'); dlg.setAttribute('role', 'region');
      ov.querySelector('#rcvOk').textContent = 'استلام الفاتورة';
      ov.querySelector('.rcv-meta').insertAdjacentHTML('beforeend', '<div class="rcv-tools"><div class="rcv-wait"><button type="button" class="rcv-tool" data-rcv-pos aria-haspopup="dialog" aria-expanded="false" aria-label="طلبيات مستنية" title="طلبيات مستنية">' + '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 6h11v10H3zM14 10h4l3 3v3h-7"/><circle cx="7" cy="17" r="2"/><circle cx="17" cy="17" r="2"/></svg>' + '<span>طلبيات مستنية</span><em class="rcv-badge" hidden></em></button><div class="rcv-pos-pop" role="dialog" aria-label="طلبيات مستنية" hidden><h3>طلبيات مستنية <small>اختار الطلبية اللي وصلت</small></h3><div class="rcv-side-list"></div></div></div><button type="button" class="rcv-tool" data-rcv="photo" title="قراءة فاتورة بالصورة" aria-label="قراءة فاتورة بالصورة">' + I.cam + '<span>قراءة فاتورة بالصورة</span></button><div class="rcv-more"><button type="button" class="rcv-tool" data-rcv-more aria-haspopup="true" aria-expanded="false" aria-label="المزيد"><b aria-hidden="true">⋯</b><span>المزيد</span></button><div class="rcv-menu" hidden><button type="button" data-rcv="new">فاتورة جديدة</button><button type="button" data-rcv="return">مرتجع للمورد</button><button type="button" data-rcv="history">سجل الفواتير</button></div></div></div>');
      ov.querySelector('.rcv-meta').insertAdjacentHTML('beforebegin', '<div class="rcv-scan"><label class="rcv-scan-l" for="rcvScan">ابحث عن صنف بالاسم أو الباركود</label><input id="rcvScan" autocomplete="off" placeholder="امسح الباركود أو اكتب اسم الصنف" aria-label="إضافة صنف بالباركود أو الاسم"><div class="rcv-sug" id="rcvScanSug" hidden></div></div>');
      var side = document.createElement('aside'); side.className = 'rcv-side'; side.setAttribute('aria-label', 'الطلبيات المستنية والإجمالي');
      // RCV-POS (owner 2026-11-29): the waiting orders live behind a truck icon with a count beside the scan bar, not in the rail
      side.insertBefore(ov.querySelector('.rcv-meta'), side.firstChild); // PUR-UNIFY: invoice details live in the left rail, like «طلب»
      ov.querySelector('.rcv-scan').appendChild(side.querySelector('.rcv-tools')); // camera + ⋯ beside the scan bar (ways to add items)
      side.appendChild(ov.querySelector('.rcv-dlg-f')); var txN = side.querySelector('#rcvSupTx'); if (txN) side.appendChild(txN); /* R103: the hidden-suppliers note sits in the free space under the confirm panel, never over the 44px rows */ dlg.appendChild(side);
      var cntEl = document.createElement('section'); cntEl.id = 'rcvCnt'; cntEl.setAttribute('aria-label', 'عدادات الاستلام'); cntEl.style.cssText = 'flex:none;margin:auto 0 0;padding:0'; /* the confirm panel stays where it is (fixed); the counters sit at the foot of the rail */ cntEl.innerHTML = rcvCntHtml(); side.appendChild(cntEl);
      wsRoot.appendChild(ov);
    } else { inline = false; document.body.appendChild(ov); }
    form = { ov: ov, st: st, inline: inline };
    var supSel = ov.querySelector('#rcvSup');
    function supOptions(cur, keep) {
      var list = supNames(); if (!showT()) list = list.filter(function (x) { return !tWord(x); }); /* R102: test suppliers hidden */
      var stxn = supNames().length - list.length, stEl = ov.querySelector('#rcvSupTx'), allT = supNames().filter(tWord);
      if (stEl) { /* R103: names the real hidden suppliers; ON → the line stays with «إخفاء الاختبار» */
        var codesT = allT.slice(0, 4).join('، ') + (allT.length > 4 ? ' +' + (allT.length - 4) : '');
        stEl.hidden = !(stxn || (showT() && allT.length >= 0 && true));
        stEl.innerHTML = showT() ? '✓ الاختبار ظاهر — ' + (allT.length ? allT.length + ' مورد اختبار: <b dir="ltr">' + esc(codesT) + '</b>' : 'مفيش موردين اختبار') + ' <button type="button" class="rcv-btn sm" data-rcv-showtest="0">إخفاء الاختبار</button>' : stxn ? '⚠ ' + stxn + ' مورد اختبار مستبعد من القايمة: <b dir="ltr">' + esc(codesT) + '</b> <button type="button" class="rcv-btn sm" data-rcv-showtest="1">إظهار الاختبار</button>' : '';
        var tb = stEl.querySelector('[data-rcv-showtest]'); if (tb) tb.onclick = function () { setT(tb.getAttribute('data-rcv-showtest') !== '0'); try { window.parent.postMessage({ novaShowTest: 1 }, location.origin); } catch (_) { /* top level */ } supOptions(supSel.value === '__new' ? '' : supSel.value); try { renderContent(host); } catch (_) { /* form open */ } };
      }
      if (cur && list.indexOf(cur) < 0) list.push(cur);
      if (keep) keep.forEach(function (x) { if (x && list.indexOf(x) < 0) list.push(x); });
      sups = list;
      supSel.innerHTML = '<option value="">اختر المورد</option>' + list.map(function (x) { return '<option value="' + esc(x) + '">' + esc(x) + '</option>'; }).join('') + '<option value="__new">+ مورد جديد</option>';
      supSel.value = cur || '';
    }
    supOptions(pre.supplier || '');
    if (st.poId || st.pending) supSel.disabled = true;
    var supBox = ov.querySelector('#rcvSupNewBox'), supNew = ov.querySelector('#rcvSupNew'), lastSup = supSel.value;
    function supValue() { return supSel.value === '__new' ? '' : supSel.value; }
    var supBusy = false;
    async function addSupplier() {
      if (supBusy) return;
      var n = supNew.value.trim().replace(/\s+/g, ' ');
      if (!n) { msg('اكتب اسم المورد الجديد'); supNew.focus(); return; }
      var hit = sups.filter(function (x) { return x === n; })[0] || n;
      if (!(window.__rcvSupKnown && window.__rcvSupKnown(hit))) { /* R91: a NEW supplier needs a fresh approval from someone other than the cashier before it is created */
        supBusy = true; var rec = null;
        try { rec = window.novaR90 && window.novaR90.newSupplier ? await window.novaR90.newSupplier({ name: hit }) : null; } catch (e) { rec = null; }
        supBusy = false;
        if (!rec) { msg('المورد الجديد ما اتسجّلش: محتاج اعتماد طازج من شخص غير الكاشير (ووردية مفتوحة).'); supNew.focus(); return; }
        if (window.__rcvSupCreated) window.__rcvSupCreated(rec);
      }
      supOptions(hit); lastSup = hit; supBox.hidden = true; supNew.value = ''; msg(''); sum();
      ov.querySelector('#rcvInv').focus();
    }
    supSel.addEventListener('change', function () {
      if (supSel.value === '__new') { supBox.hidden = false; supNew.focus(); sum(); return; }
      supBox.hidden = true; lastSup = supSel.value; msg(''); sum();
      if (supSel.value) ov.querySelector('#rcvInv').focus(); // typing never edits the supplier
    });
    function refreshSups() { /* R93: a supplier added / removed from Accounts (or another tab) shows here at once — no reload */
      if (st.poId || st.pending || supSel.disabled) return;
      var now = supNames().filter(function (x) { return showT() || !tWord(x); }), cur = supSel.value === '__new' ? '' : supSel.value, same = now.length === (sups.length - (cur && now.indexOf(cur) < 0 ? 1 : 0)) && now.every(function (x) { return sups.indexOf(x) >= 0; });
      if (same) return;
      var typed = supSel.value === '__new'; supOptions(cur); if (typed) supSel.value = '__new';
    }
    ['focus', 'mousedown', 'keydown', 'touchstart'].forEach(function (evn) { supSel.addEventListener(evn, refreshSups, true); });
    window.addEventListener('storage', function (e) { if (!e.key || e.key === 'nova-rx-suppliers-v1' || e.key === 'novaShowTestV1') { if (e.key === 'novaShowTestV1') { try { supOptions(supSel.value === '__new' ? '' : supSel.value); } catch (_) { /* form closed */ } } else refreshSups(); } });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) refreshSups(); });
    refreshSups();
    ov.querySelector('#rcvSupAdd').addEventListener('click', addSupplier);
    ov.querySelector('#rcvSupCancel').addEventListener('click', function () { supBox.hidden = true; supNew.value = ''; supOptions(lastSup); msg(''); sum(); supSel.focus(); });
    supNew.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); addSupplier(); } else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); supBox.hidden = true; supOptions(lastSup); sum(); } });
    ov.querySelector('#rcvInv').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); var f = box.querySelector(st.poId ? '[data-f=exp]' : '[data-f=q]') || ov.querySelector('#rcvScan'); if (f) f.focus(); } });
    ov.querySelector('#rcvInv').addEventListener('input', function () { msg(''); sum(); });
    var box = ov.querySelector('#rcvLines');
    var lbMemo = {};
    function lbOf(l) { var k = (l.key || l.name || '') + '|' + (supValue ? supValue() : ''); if (!(k in lbMemo)) lbMemo[k] = lastBuy(l, supValue ? supValue() : ''); return lbMemo[k]; }
    var CSRC = { order: 'سعر الطلب المعتمد', last: 'آخر شراء', approved: 'سعر الشراء المعتمد', catalog: 'سعر الكتالوج', entered: 'سعر الإدخال' };
    function csrcText(l) { /* R99: every price on screen says where it comes from — or it is the one you typed */
      var c = String(l.cost == null ? '' : l.cost).trim(); if (c === '') return '';
      if (l.csrc && l.cost0 != null && String(l.cost0) === c) return CSRC[l.csrc] || '';
      return CSRC.entered;
    }
    function rowHtml(l, i) {
      return '<div class="rcv-line" data-i="' + i + '">'
        + '<div class="rcv-fld rcv-pick"><span class="rcv-lbl">الصنف <b class="rcv-req" aria-hidden="true">*</b></span><input data-f="q" autocomplete="off" placeholder="ابحث بالاسم أو امسح الباركود" value="' + esc(l.key ? disp(l.name) : (l.name || '')) + '" aria-label="الصنف" aria-required="true"' + (l.key ? ' data-ok="1"' : '') + '><div class="rcv-sug" hidden></div></div>'
        + '<div class="rcv-fld"><span class="rcv-lbl">الكمية</span><div class="rcv-unitbox"><input data-f="qty" type="number" min="1" step="1" inputmode="numeric" value="' + esc(l.qty) + '" aria-label="الكمية بالعلب" placeholder="0"><span class="rcv-unit">علبة</span></div></div>'
        + '<div class="rcv-fld rcv-bonus"><span class="rcv-lbl">بونص</span><input data-f="bonus" type="number" min="0" max="9999" step="1" inputmode="numeric" value="' + esc(l.bonus) + '" aria-label="بونص مجاني بالعلب" placeholder="0"></div>'
        + '<div class="rcv-fld"><span class="rcv-lbl">سعر العلبة</span><input data-f="cost" type="number" min="0" step="0.01" inputmode="decimal" value="' + esc(l.cost) + '" aria-label="سعر الشراء للعلبة (مطلوب)" aria-required="true" placeholder="اكتب السعر" data-cost-req></div>'
        + '<div class="rcv-fld rcv-price"><span class="rcv-lbl">سعر البيع الجديد</span><input data-f="price" type="number" min="0" step="0.01" inputmode="decimal" value="' + esc(l.price == null ? '' : l.price) + '" aria-label="سعر البيع الجديد للعلبة (اختياري، لو السعر اتغير)" placeholder="اختياري"></div>'
        + '<div class="rcv-fld"><span class="rcv-lbl">الصلاحية <b class="rcv-req" aria-hidden="true">*</b></span><input data-f="exp" type="text" dir="ltr" inputmode="numeric" maxlength="7" autocomplete="off" value="' + esc(expShow(l.exp)) + '" aria-label="تاريخ الصلاحية شهر/سنة" aria-required="true" placeholder="MM/YY"><small class="rcv-err" data-err role="alert"></small></div>'
        + '<div class="rcv-fld"><span class="rcv-lbl">التشغيلة</span><input data-f="lot" dir="ltr" maxlength="40" value="' + esc(l.lot) + '" aria-label="رقم التشغيلة (اختياري)" placeholder="اختياري"></div>'
        + '<div class="rcv-fld"><span class="rcv-lbl">الإجمالي</span><output class="rcv-lt" data-lt>—</output></div>'
        + '<button type="button" class="rcv-del" data-rcv-del aria-label="حذف السطر">' + I.x + '<span>حذف</span></button>'
        + '<div class="rcv-extra"><label class="rcv-x1"><span>خصم %</span><input data-f="disc" type="number" min="0" max="100" step="0.5" inputmode="decimal" value="' + esc(l.disc) + '" aria-label="خصم % على سعر العلبة" placeholder="0"></label>'
        + '<label class="rcv-x1"><span>حالة جزء من الكمية</span><select data-f="dstat" aria-label="حالة جزء من الكمية"><option value="">كلها سليمة</option>' + Object.keys(DKIND).map(function (k) { return '<option value="' + k + '"' + (l.dstat === k ? ' selected' : '') + '>' + DKIND[k] + '</option>'; }).join('') + '</select></label>'
        + '<label class="rcv-x1" data-dx' + (l.dstat ? '' : ' hidden') + '><span>كمية الحالة</span><input data-f="dqty" type="number" min="1" step="1" inputmode="numeric" value="' + esc(l.dqty) + '" aria-label="عدد العلب في الحالة دي" placeholder="0"></label>'
        + '<label class="rcv-x1 wide" data-dx' + (l.dstat ? '' : ' hidden') + '><span>السبب (لازم يتكتب)</span><input data-f="dwhy" maxlength="80" value="' + esc(l.dwhy) + '" aria-label="سبب التالف أو المنتهي أو المرتجع" placeholder="مثلًا: علبة مكسورة"></label>'
        + '<small class="rcv-csrc" data-csrc>' + esc(csrcText(l)) + '</small>'
        + '<small class="rcv-lb" data-lb>' + esc(lbText(lbOf(l))) + '</small></div></div>';
    }
    /* R74 (Nova #3): the empty receiving box says what to do AND offers the actions — scan / waiting orders / read an invoice photo (they press the same controls the bar above has) */
    function emptyHtml() { return inline ? '<div class="rcv-empty" id="rcvEmpty"><h3>لسه مفيش أصناف — ابدأ كده:</h3><ol><li>اختار المورد واكتب رقم الفاتورة (على الجنب)</li><li>امسح الباركود أو اكتب اسم الصنف في الخانة اللي فوق</li><li>اكتب الكمية والتشغيلة والصلاحية لكل صنف</li><li>اضغط «استلام الفاتورة» تحت</li></ol><p>الفاتورة على طلبية؟ أو معاك صورة؟ ابدأ من هنا:</p><div class="rcv-empty-act"><button type="button" class="rcv-btn primary" data-rcv-e="scan">ابدأ بمسح باركود أو اسم صنف</button><button type="button" class="rcv-btn" data-rcv-e="po">طلبيات مستنية</button><button type="button" class="rcv-btn" data-rcv-e="photo">قراءة فاتورة بالصورة</button></div></div>' : ''; }
    function draw() { box.innerHTML = st.lines.length ? st.lines.map(rowHtml).join('') : emptyHtml(); sum(); }
    function sum() {
      var n = 0, b = 0, t = 0;
      st.lines.forEach(function (l, i) {
        var q = Number(l.qty) || 0, bn = bonusOf(l), c = Number(l.cost) || 0, row = box.children[i];
        var dsc = Math.min(100, Math.max(0, Number(l.disc) || 0)), cn = c * (1 - dsc / 100);
        if (row) row.querySelector('[data-lt]').textContent = q && c ? money(q * cn) : '—';
        if (row) { var ct = row.querySelector('[data-csrc]'); if (ct) ct.textContent = csrcText(l); }
        if (l.key || l.name) { n++; b += q + (Number.isInteger(bn) && bn > 0 ? bn : 0); t += q * cn; }
      });
      var miss = [], now0 = new Date(), tt = Date.UTC(now0.getFullYear(), now0.getMonth(), now0.getDate()), anyItem = false, expBad = false, qtyBad = false, bonusBad = false, pickBad = false, costBad = false;
      if (!supValue()) miss.push('المورد');
      if (!ov.querySelector('#rcvInv').value.trim()) miss.push('رقم الفاتورة');
      var usedAny = false;
      st.lines.forEach(function (l, i) {
        var row = box.children[i], er = row && row.querySelector('[data-err]'), raw = String(l.exp || '').trim(), pe = parseExp(raw), msgE = '';
        var bn = bonusOf(l), used = !!(l.key || l.name || l.qty || bonusRaw(l) || l.lot || raw), q = Number(l.qty);
        if (l.key) anyItem = true;
        if (raw) {
          if (!pe) { if (row && (row.dataset.touched || raw.length >= 5)) msgE = 'اكتب الشهر والسنة مثل 11/26'; }
          else { var y = +pe.slice(0, 4), mo = +pe.slice(5); if (Date.UTC(y, mo, 0) < tt) msgE = 'الصلاحية منتهية (الشهر ده عدّى)'; }
        }
        if (er) er.textContent = msgE;
        if (used) usedAny = true;
        if (used && !l.key) pickBad = true;
        if (used && (!Number.isInteger(q) || q <= 0)) qtyBad = true;
        if (used && !bonusOk(bn, q)) bonusBad = true;
        if (used && (!pe || msgE || +pe.slice(5) < 1 || +pe.slice(5) > 12)) expBad = true;
        if (used && l.key) { var cOk = String(l.cost == null ? '' : l.cost).trim() !== '' && Number(l.cost) > 0; if (!cOk) costBad = true; if (row) { var ci = row.querySelector('[data-f=cost]'); if (ci) ci.classList.toggle('rcv-need', !cOk); } } /* R98: no purchase price known → the field stays EMPTY and REQUIRED (never a silent 0.00) */
      });
      if (!anyItem || pickBad) miss.push('صنف واحد على الأقل');
      if (qtyBad) miss.push('الكمية');
      if (costBad) miss.push('سعر العلبة');
      if (bonusBad) miss.push('البونص');
      if (expBad || !usedAny) miss.push('الصلاحية');
      if (inline) ov.classList.toggle('rcv-tried', anyItem || usedAny || !!st.lines.length && st.lines.some(function (l) { return l.key; })); /* R98: once anything is on the invoice the reason the button is off is always on screen */
      var mEl = ov.querySelector('#rcvMissing'); mEl.textContent = miss.length && !st.pending ? 'ناقص: ' + miss.join('، ') : '';
      var okBtn = ov.querySelector('#rcvOk'); if (okBtn && !st.pending) { var off = miss.length > 0; okBtn.disabled = off; if (inline) okBtn.classList.toggle('is-off', off); /* R98: not ready → the button is really off (visually and for Enter/click), the missing list says why */ okBtn.setAttribute('aria-disabled', String(off)); }
      var noLot = st.lines.filter(function (l) { return l.key && !String(l.lot || '').trim(); }).length;
      var dmgAmt = 0, dmgBox = 0; st.lines.forEach(function (l) { if (l.key && l.dstat && Number(l.dqty) > 0) { var dq0 = Number(l.dqty) || 0, c0 = Number(l.cost) || 0, ds0 = Math.min(100, Math.max(0, Number(l.disc) || 0)); dmgBox += dq0; dmgAmt += dq0 * c0 * (1 - ds0 / 100); } });
      var payLine = dmgBox > 0 ? '<span class="rcv-pay" data-rcv-pay style="flex:1 1 100%">المستحق للمورد دلوقتي ' + money(t) + ' (كل الكميات المفوترة) · منها ' + nBox(dmgBox) + ' (تالف/مرتجع) بقيمة ' + money(dmgAmt) + ' — بتتسجّل «إشعار دائن» مسودة مستني اعتماد المالك، ومش بتتخصم من الرصيد غير بعد الاعتماد · بعد الاعتماد المستحق ' + money(t - dmgAmt) + '</span>' : '';
      ov.querySelector('#rcvSum').innerHTML = '<span>' + nItems(n) + '</span><span>' + nBox(b) + '</span><b>' + money(t) + '</b>' + payLine
        + (noLot ? '<span class="rcv-lot-warn" style="color:#fbbf24">تنبيه: ' + nItems(noLot) + ' بدون تشغيلة مصنع</span>' : '');
      const po = st.poId ? read(POK).find(row => row.id === st.poId) : null;
      const lines = st.lines.filter(line => line.key).map(line => ({ ...line, code: line.code || line.key }));
      ov.querySelector('#rcvReview').innerHTML = po ? reviewTable(po, lines) : '';

    }
    function bonusRaw(l) { return String(l.bonus == null ? '' : l.bonus).trim(); }
    function bonusOf(l) { var r = bonusRaw(l); return r === '' ? 0 : Number(r); }
    function bonusOk(bn, q) { return Number.isInteger(bn) && bn >= 0 && bn <= 9999 && (!(Number.isInteger(q) && q > 0) || bn <= 10 * q); }
    function lineOf(el) { var r = el.closest('.rcv-line'); return r ? +r.getAttribute('data-i') : -1; }
    var found = {};
    function suggest(inp, i) {
      var t = inp.value.trim(), sug = inp.parentNode.querySelector('.rcv-sug');
      st.lines[i].key = ''; st.lines[i].name = t; inp.removeAttribute('data-ok');
      var res = richSearch(t, 12);
      found[i] = res;
      if (!res.length) { sug.hidden = true; sug.innerHTML = ''; return; }
      sug.innerHTML = res.map(function (p, k) { return sugBtn('data-pick', k, p); }).join('');
      sug.hidden = false;
    }
    function pick(i, k) {
      var p = (found[i] || [])[k]; if (!p) return;
      var l = st.lines[i]; l.key = window.novaStock ? window.novaStock.keyOf(p) : (p.key || p.barcode || p.name); l.name = p.name; l.code = p.barcode || l.key;
      if (l.cost === '') { var lb0 = lbOf(l); if (lb0) { l.cost = lb0.price; l.csrc = 'last'; } else { var pc0 = window.__nxK && window.__nxK.pcostOf ? window.__nxK.pcostOf(l.key) : null; if (pc0 > 0) { l.cost = pc0; l.csrc = 'approved'; } else if (p.cost) { l.cost = p.cost; l.csrc = 'catalog'; } } l.cost0 = l.cost; } /* R97: the LAST PURCHASE price first (this supplier, else any); R93: then the approved catalog price */
      { var lbEl0 = box.children[i].querySelector('[data-lb]'); if (lbEl0) lbEl0.textContent = lbText(lbOf(l)); }
      var row = box.children[i], inp = row.querySelector('[data-f=q]');
      inp.value = disp(p.name); inp.setAttribute('data-ok', '1');
      row.querySelector('.rcv-sug').hidden = true;
      if (l.cost !== '') row.querySelector('[data-f=cost]').value = l.cost;
      row.querySelector('[data-f=qty]').focus(); sum();
    }
    box.addEventListener('input', function (e) {
      var f = e.target.getAttribute('data-f'), i = lineOf(e.target); if (i < 0) return;
      if (f === 'q') { suggest(e.target, i); sum(); } else { st.lines[i][f] = e.target.value; if (f === 'dstat') { box.children[i].querySelectorAll('[data-dx]').forEach(function (x) { x.hidden = !e.target.value; }); if (!e.target.value) { st.lines[i].dqty = ''; st.lines[i].dwhy = ''; } } sum(); }
      msg('');
    });
    box.addEventListener('focusout', function (e) { if (e.target.getAttribute && e.target.getAttribute('data-f') === 'exp') { var r = e.target.closest('.rcv-line'); if (r) { r.dataset.touched = '1'; sum(); } } });
    box.addEventListener('mousedown', function (e) {
      var b = e.target.closest('[data-pick]');
      if (b) { e.preventDefault(); pick(lineOf(b), +b.getAttribute('data-pick')); }
    });
    box.addEventListener('click', function (e) {
      var em = e.target.closest('[data-rcv-e]'); if (em) { var ek = em.getAttribute('data-rcv-e'); if (ek === 'mk') { e.stopPropagation(); try { var pp0 = ov.querySelector('.rcv-pos-pop'); if (pp0) pp0.hidden = true; var tb0 = window.parent && window.parent !== window && window.parent.document.getElementById('tabNeeds'); if (tb0) tb0.click(); else location.hash = '#needs'; } catch (e9) { location.hash = '#needs'; } return; } if (ek === 'scan') { var pp1 = ov.querySelector('.rcv-pos-pop'); if (pp1) pp1.hidden = true; } var tg = ek === 'scan' ? ov.querySelector('#rcvScan') : ek === 'po' ? ov.querySelector('[data-rcv-pos]') : ov.querySelector('[data-rcv="photo"]'); if (tg) { e.stopPropagation(); if (ek === 'scan') tg.focus(); else tg.click(); } return; }
      var b = e.target.closest('[data-pick]'); if (b) { pick(lineOf(b), +b.getAttribute('data-pick')); return; }
      if (e.target.closest('[data-rcv-del]')) { var i = lineOf(e.target), rm = st.lines.splice(i, 1)[0]; if (!st.lines.length && !inline) st.lines.push(blankLine()); draw(); if (window.nxRcvUndo) window.nxRcvUndo(rm, i, function () { return st.lines; }, draw); }
    });
    box.addEventListener('keydown', function (e) {
      if (e.key !== 'Enter') return;
      var f = e.target.getAttribute('data-f'), i = lineOf(e.target); if (i < 0) return;
      e.preventDefault(); e.stopPropagation();
      if (f === 'q') { if (found[i] && found[i].length) pick(i, 0); return; }
      if (st.poId && f === 'exp') { var nr = box.children[i + 1]; if (nr) nr.querySelector('[data-f=exp]').focus(); else ov.querySelector('#rcvOk').focus(); return; }
      var nx = (inline ? { qty: 'exp', bonus: 'exp', lot: 'exp', exp: 'cost' } : { qty: 'bonus', bonus: 'exp', lot: 'exp', exp: 'cost', cost: 'price' })[f]; // RCV-WS: الكمية ← الصلاحية ← السعر ← الباركود; bonus/new price by tap
      if (nx) box.children[i].querySelector('[data-f=' + nx + ']').focus();
      else addLine();
    });
    function addLine() { if (inline) { ov.querySelector('#rcvScan').focus(); return; } st.lines.push(blankLine()); draw(); box.lastElementChild.querySelector('[data-f=q]').focus(); }
    function msg(m, warn) { var el = ov.querySelector('#rcvMsg'); el.textContent = m || ''; el.className = 'rcv-msg' + (warn ? ' warn' : ''); }
    function dirty() { return ov.querySelector('#rcvInv').value.trim() || st.lines.some(function (l) { return l.key || l.qty || bonusRaw(l) || l.lot; }); }
    function close(force) { if (!force && !st.pending && dirty()) { ask('تقفل من غير ما تحفظ الاستلام؟', { title: 'قفل الاستلام', ok: 'اقفل من غير حفظ', cancel: 'كمّل الاستلام' }).then(function (v) { if (v && form && form.ov === ov) close(true); }); return; } ov.remove(); document.removeEventListener('keydown', key, true); form = null; if (inline) { setTimeout(function () { if (!form) render(); }, 0); return; } if (prevFocus && prevFocus.isConnected && typeof prevFocus.focus === 'function') { try { prevFocus.focus(); } catch (_) {} } }
    function key(e) {
      if (inline) { if (e.key === 'Escape') { var s0 = ov.querySelector('.rcv-sug:not([hidden])'), m0 = ov.querySelector('.rcv-menu:not([hidden])'), p0 = ov.querySelector('.rcv-pos-pop:not([hidden])'); if (s0 || m0 || p0) { e.preventDefault(); if (s0) s0.hidden = true; if (m0) m0.hidden = true; if (p0) { p0.hidden = true; var pb0 = ov.querySelector('[data-rcv-pos]'); pb0.setAttribute('aria-expanded', 'false'); pb0.focus(); } } } return; }
      if (e.key === 'Escape') { var s = ov.querySelector('.rcv-sug:not([hidden])'); e.preventDefault(); e.stopPropagation(); if (s) { s.hidden = true; return; } close(); }
      else if (e.key === 'Tab') {
        var controls = [].slice.call(ov.querySelectorAll('button,input,select,textarea,a[href]')).filter(function (el) { return !el.disabled && !el.hidden && el.offsetParent !== null; });
        if (!controls.length) return;
        var first = controls[0], last = controls[controls.length - 1];
        if (!ov.contains(document.activeElement)) { e.preventDefault(); (e.shiftKey ? last : first).focus(); }
        else if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
      }
    }
    document.addEventListener('keydown', key, true);
    ov.addEventListener('click', function (e) {
      if (e.target.closest('[data-rcv-close]')) close();
      else if (e.target.closest('[data-rcv-add]')) addLine();
      else if (!e.target.closest('.rcv-pick')) ov.querySelectorAll('.rcv-sug').forEach(function (s) { s.hidden = true; });
    });
    function dueMs() { var v = String(ov.querySelector('#rcvDue').value || '').trim(); if (!v) return undefined; var iso = parseDmy(v); return iso ? Date.parse(iso + 'T12:00:00') : undefined; }
    function validateReceipt(mode) {
      var sup = supValue().trim(), inv = ov.querySelector('#rcvInv').value.trim(), date = parseDmy(ov.querySelector('#rcvDate').value) || today();
      if (!sup) { msg('اختر المورد'); supSel.focus(); return; }
      if (!inv) { msg('اكتب رقم الفاتورة'); ov.querySelector('#rcvInv').focus(); return; }
      if (String(ov.querySelector('#rcvDue').value || '').trim() && !parseDmy(ov.querySelector('#rcvDue').value)) { msg('تاريخ الاستحقاق مش صحيح — اكتبه يوم/شهر/سنة أو سيبه فاضي'); ov.querySelector('#rcvDue').focus(); return; }
      if (String(ov.querySelector('#rcvDate').value || '').trim() && !parseDmy(ov.querySelector('#rcvDate').value)) { msg('التاريخ مش صحيح — اكتبه يوم/شهر/سنة، مثلًا 05/12/2026'); ov.querySelector('#rcvDate').focus(); return; }
      const previous = receipts().find(r => r.supplier === sup && r.invoice === inv);
      if (previous) {
        msg(previous.pending ? 'الفاتورة دي محتاجة استكمال. اقفل النافذة واضغط «كمّل الاستلام» من القائمة.' : 'الفاتورة دي (' + inv + ') اتسجلت قبل كده للمورد ده');
        return;
      }
      var used = st.lines.filter(function (l) { return l.key || l.name || l.qty || bonusRaw(l) || l.lot; });
      if (!used.length) { msg('أضف صنف واحد على الأقل'); return; }
      var id = 'RCV-' + window.novaStock.newKey();
      var now = new Date(), t0 = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()), soon = t0 + 90 * 864e5, out = [], short = 0;
      for (var i = 0; i < st.lines.length; i++) {
        var l = st.lines[i]; if (used.indexOf(l) < 0) continue;
        var row = box.children[i], bad = function (f, m) { msg('سطر ' + (i + 1) + ': ' + m); row.querySelector('[data-f=' + f + ']').focus(); };
        if (!l.key) return bad('q', 'اختار الصنف من القائمة');
        var q = Number(l.qty); if (!Number.isInteger(q) || q <= 0) return bad('qty', 'اكتب كمية صحيحة بالعلب');
        var bn = bonusOf(l); if (!bonusOk(bn, q)) return bad('bonus', 'اكتب بونص صحيح');
        var autoLot = !String(l.lot).trim(), lot = autoLot ? id + '/' + (i + 1) : String(l.lot).trim();
        var pe = parseExp(l.exp); if (!pe) return bad('exp', 'اكتب الصلاحية شهر/سنة مثل 11/26');
        var y = +pe.slice(0, 4), mo = +pe.slice(5), last = new Date(Date.UTC(y, mo, 0));
        if (mo < 1 || mo > 12) return bad('exp', 'اختار تاريخ صلاحية صحيح');
        if (last.getTime() < t0) return bad('exp', 'الصلاحية منتهية');
        if (last.getTime() < soon) short++;
        if (out.some(function (o) { return o.key === l.key && o.lot === lot; })) return bad('lot', 'نفس الصنف ونفس التشغيلة متكررين');
        if (l.cost === '' || !Number.isFinite(Number(l.cost)) || Number(l.cost) <= 0) return bad('cost', 'اكتب سعر الشراء من الفاتورة (مفيش سعر شراء سابق للصنف ده)');
        var priceRaw = String(l.price == null ? '' : l.price).trim(), newPrice = priceRaw === '' ? null : Math.round(Number(priceRaw) * 100) / 100;
        if (newPrice !== null && (!Number.isFinite(newPrice) || newPrice <= 0)) return bad('price', 'اكتب سعر بيع صحيح أو سيبه فاضي');
        var listCost = l.cost === '' ? 0 : Number(l.cost) || 0, dp = l.disc === '' || l.disc == null ? 0 : Number(l.disc);
        if (!Number.isFinite(dp) || dp < 0 || dp > 100) return bad('disc', 'اكتب خصم من 0 لـ 100');
        var invCost = dp > 0 ? Math.round(listCost * (1 - dp / 100) * 10000) / 10000 : listCost, expStr = pe + '-' + String(last.getUTCDate()).padStart(2, '0');
        var defect = null;
        if (l.dstat) {
          var dq = Number(l.dqty), dwhy = String(l.dwhy || '').trim();
          if (!Number.isInteger(dq) || dq <= 0) return bad('dqty', 'اكتب كام علبة ' + DKIND[l.dstat]);
          if (dq >= q + bn) return bad('dqty', 'الكمية كلها ' + DKIND[l.dstat] + ' — لازم يفضل علبة سليمة واحدة على الأقل. لو الشحنة كلها مرفوضة ما تستلمهاش');
          if (!dwhy) return bad('dwhy', 'اكتب سبب ' + DKIND[l.dstat]);
          defect = { kind: l.dstat, qty: dq, why: dwhy.slice(0, 80) };
        }
        // no bonus → exactly today's line shape (replay/idempotency compares it)
        out.push(bn > 0
          ? { key: l.key, code: l.code || l.key, name: l.name, qty: q + bn, paidQty: q, bonus: bn, lot: lot, autoLot: autoLot, expiry: expStr, invoiceCost: invCost, cost: Math.round(q * invCost / (q + bn) * 10000) / 10000 }
          : { key: l.key, code: l.code || l.key, name: l.name, qty: q, lot: lot, autoLot: autoLot, expiry: expStr, cost: invCost });
        if (newPrice !== null) out[out.length - 1].price = newPrice;
        if (dp > 0) { out[out.length - 1].discPct = dp; out[out.length - 1].listCost = listCost; }
        if (defect) out[out.length - 1].defect = defect;
      }
      var b = out.reduce(function (s, o) { return s + o.qty; }, 0), bb = out.reduce(function (s, o) { return s + (o.bonus || 0); }, 0);
      var bTxt = bb ? (b - bb) + ' + ' + bb + ' بونص = ' + nBox(b) : nBox(b);
      if (st.poId && read(POK).find(row => row.id === st.poId)?.supplier !== sup) { msg('مورد الفاتورة يختلف عن الطلبية'); return; }
      // RCV-FLOW: an order received exactly as ordered (no short expiry) needs no extra «تأكيد» step; any difference still asks
      var wn = window.__rcvWarn && window.__rcvWarn(out, st, sup), asOrdered = st.poId && !short && !wn && ov.querySelector('.rcv-rev-state[data-diff="0"]');
      var diffTxt = '';
      if (st.poId && !asOrdered) {
        try {
          var dPo = read(POK).find(function (row) { return row.id === st.poId; });
          var dRows = dPo ? receiptOps.review(dPo, out.map(function (o) { return o.paidQty != null ? Object.assign({}, o, { qty: o.paidQty, cost: o.invoiceCost }) : o; })) : [], dl = [];
          dRows.forEach(function (r) {
            var nm = disp(r.name);
            if (r.unordered) dl.push('• ' + nm + ': مش في الطلبية');
            else { if (r.remaining > 0) dl.push('• ' + nm + ': ناقص ' + r.remaining); if (r.excess > 0) dl.push('• ' + nm + ': زيادة ' + r.excess); }
            if (r.costChanged) dl.push('• ' + nm + ': سعر الشراء اتغير');
          });
          if (dl.length) diffTxt = '\nالفرق عن الطلبية:\n' + dl.slice(0, 6).join('\n') + (dl.length > 6 ? '\nو' + (dl.length - 6) + ' كمان' : '');
        } catch (_) {}
      }
      var dev = [];
      out.forEach(function (o) {
        var lb = lastBuy(o, sup), np = Number(o.invoiceCost != null ? o.invoiceCost : o.cost); if (!lb || !(np > 0)) return;
        var pct = (np - lb.price) / lb.price * 100; if (Math.abs(pct) > 10) dev.push({ name: o.name, old: lb.price, nu: np, pct: Math.round(pct * 10) / 10, sup: lb.supplier, date: lb.date });
      });
      // PHASE7: the question is asked by the save button before the stock lock is taken (a person can take their time).
      if (mode === 'ask') return { dev: dev, ask: asOrdered ? '' : 'تأكيد استلام ' + nItems(out.length) + ' (' + bTxt + ') من ' + sup + ' وإضافتهم للمخزون؟' + diffTxt + (short ? '\nتنبيه: ' + short + ' صنف صلاحيته أقل من 3 شهور.' : '') + (wn ? '\n' + wn : '') };
      if (st.poId) {
        const po = pendingPOs().find(entry => entry.id === st.poId);
        if (!po || po.grns?.some(entry => entry.ref === inv)) { msg('الفاتورة دي اتسجلت قبل كده للطلبية أو الطلبية اكتملت'); return; }
      }
      return { id, at: new Date().toISOString(), date, supplier: sup, invoice: inv, poId: st.poId || null, lines: out, priceDev: dev.length ? dev : undefined, due: dueMs(), pending: true, by: window.novaAuth?.current()?.id || null, ...window.__rcvMeta?.() };
    }
    const submit = ov.querySelector('#rcvOk');
    function showPending() {
      const receipt = st.pending;
      if (!receipt) return;
      const done = appliedCount(receipt);
      box.querySelectorAll('.rcv-line').forEach((row, index) => {
        try { row.hidden = window.novaStock.hasReceiptLine(receipt.id + '/' + index); } catch (_) {}
      });
      ov.querySelectorAll('input,select,[data-rcv-add],[data-rcv-del]').forEach(el => { el.disabled = true; });
      submit.textContent = 'كمّل الاستلام';
      msg('اتحفظ ' + done + ' من ' + receipt.lines.length + ' · كمّل نفس الفاتورة');
    }
    submit.addEventListener('click', async function () {
      if (submit.disabled) return;
      if (inline && submit.classList.contains('is-off')) ov.classList.add('rcv-tried'); // RCV-WS: «ناقص» shows only once they try; validation then points at the field
      submit.disabled = true;
      try {
        if (!st.pending) {
          const pre = validateReceipt('ask');
          if (!pre) return;
          if (pre.dev && pre.dev.length && !(await ask('الفرق أكتر من 10% — راجع قبل الحفظ:\n' + pre.dev.slice(0, 8).map(function (d) { return '• ' + disp(d.name) + ': كان ' + money(d.old) + ' ← بقى ' + money(d.nu) + ' (' + (d.pct > 0 ? '+' : '−') + Math.abs(d.pct) + '%)' + (d.sup ? ' · آخر شراء من ' + d.sup : ''); }).join('\n') + (pre.dev.length > 8 ? '\nو' + (pre.dev.length - 8) + ' صنف كمان' : '') + '\nالزر المميز «راجع السعر» هو الافتراضي — لو السعر صح فعلًا اضغط «السعر صح — كمّل» بإيدك.', { title: 'سعر مختلف عن آخر شراء', ok: 'السعر صح — كمّل', cancel: 'راجع السعر', safe: true }))) return;
          if (pre.ask && !(await ask(pre.ask, { title: 'استلام الفاتورة', ok: 'استلم' }))) return;
          const fa = window.__nxK?.act && await window.__nxK.act({ scope: 'receiving', fresh: true, title: 'اعتماد طازج لتأكيد الاستلام', msg: window.__rcvMsg?.() || 'الاستلام بيزوّد المخزون.' }); if (!fa) { var sr0 = window.novaShiftReady && window.novaShiftReady(); msg(sr0 && !sr0.ok ? 'الاستلام ما اتنفّذش: مفيش وردية مفتوحة باسم الكاشير — افتح الوردية الأول وبعدين استلم.' : 'الاستلام ما اتنفّذش: الاعتماد الطازج اتلغى أو اسم المعتمد هو اسم الكاشير.'); return; } window.__rcvAp = fa.ap; /* R90: a receipt is a stock + money move: a FRESH approval by another person, logged */
        }
        const completed = await window.novaStock.withLock(() => {
          if (st.pending) {
            const current = receipts().find(r => r.id === st.pending.id);
            if (!current) throw new Error('receipt-not-found');
            if (!current.pending) return current;
          } else {
            const receipt = validateReceipt();
            if (!receipt) return null;
            saveReceipt(receipt);
            st.pending = receipt;
          }
          applyReceipt(st.pending);
          return st.pending;
        });
        if (completed) {
          close(true);
          var autoLots = (completed.lines || []).filter(function (o) { return o && o.autoLot; }).length;
          var autoLotWarn = autoLots ? ' — تنبيه: ' + nItems(autoLots) + ' بدون رقم تشغيلة مصنع' : '';
          var doneTxt = 'اتسجلت ✓ ' + nItems(completed.lines.length) + ' (' + nBox(boxes(completed)) + ') من ' + completed.supplier + ' ودخلت المخزون' + autoLotWarn + (window.__rcvDone ? window.__rcvDone(completed) : '');
          if (inline) lastDone = doneTxt; else toast('تم استلام ' + nItems(completed.lines.length) + ' (' + nBox(boxes(completed)) + ') من ' + completed.supplier + autoLotWarn);
          render();
        }
      } catch (_) {
        if (st.pending) { showPending(); render(); }
        else msg('تعذر حفظ الفاتورة على الجهاز. جرّب تاني.');
      } finally { submit.disabled = false; }
    });
    if (inline) {
      var scan = ov.querySelector('#rcvScan'), scanSug = ov.querySelector('#rcvScanSug'), scanRes = [];
      var scanFind = function () {
        var t = scan.value.trim(); scanRes = richSearch(t, 12);
        if (!scanRes.length) { scanSug.hidden = true; scanSug.innerHTML = ''; return; }
        scanSug.innerHTML = scanRes.map(function (p, k) { return sugBtn('data-spick', k, p); }).join('');
        scanSug.hidden = false;
      };
      var scanAdd = function (p) {
        if (!p) return;
        var k = window.novaStock ? window.novaStock.keyOf(p) : (p.key || p.barcode || p.name), i = st.lines.findIndex(function (l) { return l.key === k; }), f = 'qty';
        if (i < 0) { var nl = blankLine(); nl.key = k; nl.name = p.name; nl.code = p.barcode || k; { var lb1 = lbOf(nl); if (lb1) { nl.cost = lb1.price; nl.csrc = 'last'; } else { var pc1 = window.__nxK && window.__nxK.pcostOf ? window.__nxK.pcostOf(k) : null; if (pc1 > 0) { nl.cost = pc1; nl.csrc = 'approved'; } else if (p.cost) { nl.cost = p.cost; nl.csrc = 'catalog'; } } nl.cost0 = nl.cost; } nl.qty = 1; st.lines.push(nl); i = st.lines.length - 1; }
        else if (st.poId) f = 'exp'; else st.lines[i].qty = (Number(st.lines[i].qty) || 0) + 1;
        scan.value = ''; scanSug.hidden = true; scanRes = []; draw(); msg('');
        var row = box.children[i]; if (!row) return; row.classList.add('rcv-flash'); row.scrollIntoView({ block: 'nearest' });
        var inp = row.querySelector('[data-f=' + f + ']'); inp.focus(); if (inp.select) inp.select();
      };
      scan.addEventListener('input', scanFind);
      scan.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); if (!scanRes.length) scanFind(); scanAdd(scanRes[0]); } else if (e.key === 'Escape' && !scanSug.hidden) { e.preventDefault(); e.stopPropagation(); scanSug.hidden = true; scan.focus(); } }); /* R100: Escape closes the result list and keeps the cursor in the box */
      scanSug.addEventListener('mousedown', function (e) { var b = e.target.closest('[data-spick]'); if (b) { e.preventDefault(); scanAdd(scanRes[+b.getAttribute('data-spick')]); } });
      ov.addEventListener('click', function (e) {
        var pe = e.target.closest('.rcv-pos-pop [data-rcv-e]'); /* R75 (Nova #8): the empty waiting-orders list carries two real next steps */
        if (pe) { e.stopPropagation(); var pk = pe.getAttribute('data-rcv-e'), pp = ov.querySelector('.rcv-pos-pop'); if (pp) pp.hidden = true; ov.querySelector('[data-rcv-pos]').setAttribute('aria-expanded', 'false'); if (pk === 'mk') { try { var tb1 = window.parent && window.parent !== window && window.parent.document.getElementById('tabNeeds'); if (tb1) tb1.click(); else location.hash = '#needs'; } catch (e8) { location.hash = '#needs'; } } else { var sc = ov.querySelector('#rcvScan'); if (sc) sc.focus(); } return; }
        var del = e.target.closest('[data-rcv-po-del]');
        if (del) { e.stopPropagation(); var did = del.getAttribute('data-rcv-po-del'); if (st.poId === did) { msg('الطلبية دي مفتوحة دلوقتي. افتح فاتورة جديدة الأول وبعدين احذفها.', true); return; } cancelOrder(did).then(function (dm2) { if (dm2 && form) { var mEl = form.ov.querySelector('#rcvMsg'); mEl.textContent = dm2; mEl.className = 'rcv-msg' + (/اتحذفت/.test(dm2) ? ' ok' : ''); } }); return; }
        var mb = e.target.closest('[data-rcv-more]'), menu = ov.querySelector('.rcv-menu'), pb = e.target.closest('[data-rcv-pos]'), pop = ov.querySelector('.rcv-pos-pop');
        if (pb) { pop.hidden = !pop.hidden; pb.setAttribute('aria-expanded', String(!pop.hidden)); menu.hidden = true; if (!pop.hidden) { var f0 = pop.querySelector('button'); if (f0) f0.focus(); } return; }
        if (!e.target.closest('.rcv-pos-pop')) { pop.hidden = true; ov.querySelector('[data-rcv-pos]').setAttribute('aria-expanded', 'false'); }
        if (mb) { menu.hidden = !menu.hidden; mb.setAttribute('aria-expanded', String(!menu.hidden)); return; }
        if (!e.target.closest('.rcv-menu')) menu.hidden = true;
        if (!e.target.closest('.rcv-scan')) scanSug.hidden = true;
      });
      form.release = function () { if (!st.pending && dirty() && !window.confirm('تسيب الفاتورة اللي مفتوحة من غير ما تحفظها؟')) return false; ov.remove(); document.removeEventListener('keydown', key, true); form = null; return true; };
      form.side = function () {
        var pos = shownPOs().shown, held = visRcp(receipts()).shown.filter(function (r) { return r.pending; });
        ov.querySelector('.rcv-side-list').innerHTML = (pos.length || held.length) ? held.map(function (r) {
          return '<button type="button" class="rcv-side-po is-held" data-rcv-resume="' + esc(r.id) + '"><b>' + esc(r.supplier) + '</b><small>محتاجة استكمال · فاتورة ' + esc(invL(r.invoice)) + '</small><span class="rcv-po-tag">كمّل</span></button>';
        }).join('') + pos.map(function (p) {
          var q = p.lines.reduce(function (s, l) { return s + (Number(l.qty) || 0); }, 0), got = p.lines.reduce(function (s, l) { return s + Math.min(Number(l.received) || 0, Number(l.qty) || 0); }, 0);
          return '<div class="rcv-po-row"><button type="button" class="rcv-side-po' + (st.poId === p.id ? ' on' : '') + '" data-rcv-po="' + esc(p.id) + '"' + (st.poId === p.id ? ' aria-current="true"' : '') + '><b>' + esc(p.supplier) + '</b><small>' + nItems(p.lines.length) + ' · ' + nBox(q) + ' · ' + fmtDate(p.sentAt || p.createdAt) + '</small>' + (function () { var pr = (got > 0 || poDamaged(p.id) > 0) ? poRec(p) : null; return pr ? recHtml(pr.rec, pr.pds).replace('<div class="rcv-rec"', '<span class="rcv-rec rcv-rec-side"').replace(/<\/div>$/, '</span>').replace(/<p /g, '<i ').replace(/<\/p>/g, '</i>') : ''; })() + (p.state === 'partial' ? '<span class="rcv-po-tag">وصل جزء</span>' : '') + '</button><button type="button" class="rcv-po-del" data-rcv-po-del="' + esc(p.id) + '" title="' + (p.state === 'partial' ? 'قفل الباقي وشيلها' : 'حذف الطلبية') + '" aria-label="حذف طلبية ' + esc(p.supplier) + '"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg></button></div>';
        }).join('') : '<p class="rcv-side-empty">مفيش طلبيات مستنية. اللي بتأكدها من «طلب» هتظهر هنا.</p><div class="rcv-empty-act"><button type="button" class="rcv-btn primary" data-rcv-e="mk">إنشاء طلبية</button><button type="button" class="rcv-btn" data-rcv-e="scan">استلام فاتورة بدون طلبية</button></div>';
        var cnt = ov.querySelector('.rcv-badge'), nWait = pos.length + held.length; cnt.textContent = nWait; cnt.hidden = !nWait;
        ov.querySelector('[data-rcv-pos]').setAttribute('aria-label', 'طلبيات مستنية' + (nWait ? ': ' + nWait : ''));
      };
      form.side();
      if (lastDone) { var dm = ov.querySelector('#rcvMsg'), dt = lastDone; lastDone = ''; dm.textContent = dt; dm.className = 'rcv-msg ok'; setTimeout(function () { if (dm.textContent === dt) { dm.textContent = ''; dm.className = 'rcv-msg'; } }, 6000); }
    }
    draw();
    if (st.pending) { showPending(); submit.focus(); return; }
    sum();
    (pre.supplier || supSel.disabled ? ov.querySelector('#rcvInv') : inline ? ov.querySelector('#rcvScan') : supSel).focus(); // RCV-WS: a blank invoice starts in the scan bar, like the sale screen
  }

  function openPhoto() {
    var pn = document.getElementById('novaAiPanel');
    if (pn) pn.classList.add('open'); else location.hash = '#products&receive=1';
  }
  document.addEventListener('click', function (e) {
    var card = e.target.closest && !e.target.closest('button,a,input,select') && e.target.closest('[data-rcv-card]');
    if (card) { var go = card.querySelector('[data-rcv-po]'); if (go) go.click(); return; }
    var a = e.target.closest && e.target.closest('[data-rcv],[data-rcv-po],[data-rcv-resume],[data-rcv-correct],[data-rcv-order],[data-rcv-moves],[data-rcv-close-rest],[data-rcv-showtest]'); if (!a || !a.closest('.rcv,.rcv-controls')) return;
    if (a.hasAttribute('data-rcv-correct')) openCorrection(a.dataset.rcvCorrect);
    else if (a.hasAttribute('data-rcv-order')) openOrder(a.dataset.rcvOrder);
    else if (a.hasAttribute('data-rcv-moves')) openMovements(a.dataset.rcvMoves);
    else if (a.hasAttribute('data-rcv-close-rest')) closeRemaining(a.dataset.rcvCloseRest);
    else if (a.hasAttribute('data-rcv-showtest')) { setT(a.getAttribute('data-rcv-showtest') !== '0'); try { window.parent.postMessage({ novaShowTest: 1 }, location.origin); } catch (_) { /* top level */ } renderContent(host); if (form && form.side) form.side(); }
    else if (a.getAttribute('data-rcv') === 'retry') render();
    else if (a.getAttribute('data-rcv') === 'needs') { if (window.parent !== window) window.parent.postMessage({ novaPurchasesTab: 'needs' }, location.origin); else location.href = '/purchases'; }
    else if (a.getAttribute('data-rcv') === 'history') { if (window.parent !== window) window.parent.postMessage({ novaPurchasesTab: 'history' }, location.origin); else location.href = '/purchases#history'; }
    else if (a.getAttribute('data-rcv') === 'new') openForm();
    else if (a.getAttribute('data-rcv') === 'photo') openPhoto();
    else if (a.getAttribute('data-rcv') === 'return') { var rb = document.querySelector('#novaPageView [data-sret-open]'); if (rb) rb.click(); }
    else if (a.hasAttribute('data-rcv-resume')) {
      const receipt = receipts().find(r => r.pending && r.id === a.getAttribute('data-rcv-resume'));
      if (receipt) openForm(receipt);
    }
    else if (a.hasAttribute('data-rcv-po')) {
      var po = read(POK).filter(function (p) { return p.id === a.getAttribute('data-rcv-po'); })[0]; if (!po) return;
      openForm({ supplier: po.supplier, poId: po.id, lines: po.lines.filter(function (l) { return (l.qty - (l.received || 0)) > 0; }).map(function (l) {
        var hit = window.novaSearch && l.code ? window.novaSearch.search(l.code, 1)[0] : null;
        return { key: hit ? (window.novaStock ? window.novaStock.keyOf(hit) : hit.name) : '', name: hit ? hit.name : (l.name || l.code), code: l.code, qty: l.qty - (l.received || 0), csrc: l.cost > 0 ? 'order' : 'last', cost: l.cost > 0 ? l.cost : (function () { var lb = lastBuy({ key: hit ? (window.novaStock ? window.novaStock.keyOf(hit) : hit.name) : '', name: hit ? hit.name : (l.name || l.code), code: l.code }, po.supplier); return lb ? lb.price : l.cost; })() };
      }) });
    }
  });
  /* R99 (Nova): a named PREVIEW scenario «R99-TEST» left visible for the owner's mouse test — order → sent → PARTIAL receipt through the REAL receive pipeline (stock lot, supplier invoice, purchase-order progress, draft credit note). Runs once, only on the preview (or when called by hand); never on production. */
  function seedR99() {
    var DONE = 'nova-r99-seed-v1', SUP = 'مورد R99-TEST', INV = 'R99-TEST-INV-1';
    try { if (localStorage.getItem(DONE) === 'done' || receipts().some(function (r) { return r.invoice === INV; })) { localStorage.setItem(DONE, 'done'); return Promise.resolve('already'); } } catch (_) { return Promise.resolve('storage'); }
    var prods = (window.NOVA_DEMO && window.NOVA_DEMO.products) || [], S = window.novaStock, I = window.NovaPurchaseIntel;
    var p = prods.filter(function (x) { return /كونج[يا]?ستال\s*10/.test(String(x && x.name || '').replace(/[\u064B-\u065F]/g, '')); })[0] || prods.filter(function (x) { return x && (Number(x.price) > 0); })[0];
    if (!p || !S || !window.NovaPurchaseOrders || !window.NovaStockLedger) return Promise.resolve('not-ready');
    var key = S.keyOf(p), code = p.barcode || key, d0 = new Date(), exp = (d0.getFullYear() + 2) + '-' + String(d0.getMonth() + 1).padStart(2, '0') + '-28';
    var ledger = window.NovaStockLedger.createLedger(localStorage, 'nova.stock.ledger'), store = window.NovaPurchaseOrders.createStore(localStorage, ledger);
    var po = store.create({ supplier: SUP, lines: [{ code: code, name: p.name, qty: 4, cost: 7.77 }] });
    store.send(po.id, { confirmed: true, by: 'R99-TEST' });
    try { /* the Orders-screen draft that «went to the supplier» */
      var DL = 'novaPurchaseDraftsV1', list = JSON.parse(localStorage.getItem(DL) || '[]'); if (!Array.isArray(list)) list = [];
      list.unshift({ version: 2, id: 'r99-test-draft', savedAt: new Date().toISOString(), by: 'R99-TEST', state: 'sent', sentAt: new Date().toISOString(), sentBy: 'R99-TEST', days: 21, level: 'balanced', suppliers: [SUP], itemCount: 1, totalQty: 4, estimatedTotal: 31.08, grossTotal: 31.08, orderDiscPct: 0, unknownCost: 0, poIds: [po.id], items: [{ key: key, code: code, name: p.name, qty: 4, stock: null, supplier: SUP, price: 7.77, discPct: 0, bonus: 0, reason: 'R99-TEST — طلبية تجريبية للاستلام الجزئي' }] });
      localStorage.setItem(DL, JSON.stringify(list));
    } catch (_) { /* the order itself exists */ }
    var line = { key: key, code: code, name: p.name, qty: 3, lot: 'R99T1', autoLot: false, expiry: exp, cost: 7, defect: { kind: 'damaged', qty: 1, why: 'علبة مكسورة — R99-TEST' } };
    var lb = lastBuy({ key: key, name: p.name, code: code }, SUP) || lastBuy({ key: key, name: p.name, code: code }, '');
    var dev = lb && lb.price > 0 && Math.abs((7 - lb.price) / lb.price * 100) > 10 ? [{ name: p.name, old: lb.price, nu: 7, pct: Math.round((7 - lb.price) / lb.price * 1000) / 10, sup: lb.supplier, date: lb.date }] : undefined;
    var receipt = { id: 'RCV-' + S.newKey(), at: new Date().toISOString(), date: today(), supplier: SUP, invoice: INV, poId: po.id, lines: [line], priceDev: dev, due: Date.now() + 30 * 864e5, pending: true, by: (window.novaAuth && window.novaAuth.current && window.novaAuth.current() || {}).id || null };
    return S.withLock(function () { saveReceipt(receipt); applyReceipt(receipt); return 'seeded'; }).then(function (r) { try { localStorage.setItem(DONE, 'done'); } catch (_) { /* flag only */ } return r; });
  }
  /* R106 (Nova 1): the two purchase invoices of the report, entered through the REAL receive pipeline on the preview (stock lot + supplier invoice), each ONLY if not already saved — so the next person who opens the preview sees both prices and the saving. Preview host / hand call only. */
  function seedR106() {
    var DONE = 'nova-r106-seed-v1';
    var prods = (window.NOVA_DEMO && window.NOVA_DEMO.products) || [], S = window.novaStock;
    var p = prods.filter(function (x) { return /^سيتامول\s*500/.test(String(x && x.name || '')); })[0];
    if (!p || !S) return Promise.resolve('not-ready');
    var rc = receipts(), d0 = new Date(), exp = (d0.getFullYear() + 2) + '-' + String(d0.getMonth() + 1).padStart(2, '0') + '-28', key = S.keyOf(p), code = p.barcode || key;
    var specs = [{ sup: 'أوميت', inv: '12181', date: '2026-12-21', qty: 3, cost: 10 }, { sup: 'فارما أوفرسيز', inv: '12186', date: '2026-12-22', qty: 2, cost: 12 }];
    var todo = specs.filter(function (sp) { return !rc.some(function (r) { return String(r.invoice) === sp.inv && String(r.supplier).trim() === sp.sup && !r.cancelled; }); });
    if (!todo.length) { try { localStorage.setItem(DONE, 'done'); } catch (_) { /* flag only */ } return Promise.resolve('already'); }
    return S.withLock(function () {
      todo.forEach(function (sp) {
        var line = { key: key, code: code, name: p.name, qty: sp.qty, lot: 'R106-' + sp.inv, autoLot: false, expiry: exp, cost: sp.cost };
        var receipt = { id: 'RCV-' + S.newKey(), at: sp.date + 'T09:00:00.000Z', date: sp.date, supplier: sp.sup, invoice: sp.inv, poId: null, lines: [line], due: Date.now() + 30 * 864e5, pending: true, seed: 'R106', by: (window.novaAuth && window.novaAuth.current && window.novaAuth.current() || {}).id || null };
        saveReceipt(receipt); applyReceipt(receipt);
      });
      return 'seeded';
    }).then(function (r) { try { localStorage.setItem(DONE, 'done'); } catch (_) { /* flag only */ } return r; });
  }
  window.novaR106Seed = seedR106;
  if (/[?&]seed=r106(&|$)/.test(location.search)) { var tries6 = 0, tick6 = function () { tries6++; Promise.resolve().then(seedR106).then(function (r) { if (r === 'not-ready' && tries6 < 40) setTimeout(tick6, 500); else { try { window.parent.postMessage({ novaR106Seed: r }, location.origin); } catch (_) { /* parent not listening */ } } }, function () { try { window.parent.postMessage({ novaR106Seed: 'error' }, location.origin); } catch (_) { /* parent not listening */ } }); }; setTimeout(tick6, 800); }
  window.novaR99Seed = seedR99;
  if (/[?&]seed=r99(&|$)/.test(location.search)) { var tries = 0, tick = function () { tries++; Promise.resolve().then(seedR99).then(function (r) { if (r === 'not-ready' && tries < 40) setTimeout(tick, 500); else { try { window.parent.postMessage({ novaR99Seed: r }, location.origin); } catch (_) { /* parent not listening */ } } }, function () { try { window.parent.postMessage({ novaR99Seed: 'error' }, location.origin); } catch (_) { /* parent not listening */ } }); }; setTimeout(tick, 800); }
  window.novaReceiving = { render: render, open: openForm, openOrder };
  const incomingOrder = new URLSearchParams(location.search).get('order');
  if (incomingOrder && location.hash === '#receiving') openOrder(incomingOrder);
  var pv = document.getElementById('novaPageView'); if (pv && document.body.dataset.activePage === 'receiving') render(pv);
})();
