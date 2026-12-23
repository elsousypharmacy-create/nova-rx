/* NOVA Rx — ITEM-CARD (#104) «كارت الصنف» + (#105) stock adjustment (damage / internal use).
   Reviewed Gemini Neon draft, integrated by Claude. Loaded lazily (app/548 loader) when the products page opens.
   Click / Enter on a products-page row opens the card. The adjustment write reuses the supplier-returns pattern (journal commit, idempotent id). */
(function () {
  'use strict';

  var LOTS_KEY = 'nova-rx-lots-v1';
  var LEDGER_KEY = 'nova.stock.ledger';
  var TX_KEY = 'nova.receipt-transaction-v1';
  var RECEIPTS_KEY = 'nova-rx-receipts-v1';
  var SUP_RET_KEY = 'nova-rx-supplier-returns-v1';
  var ADJ_KEY = 'nova-rx-stock-adjust-v1';
  var MAX_TIMELINE_ROWS = 200;

  var IN_REASONS = ['تصحيح رصيد (عدّ فعلي)', 'رجوع صنف للمخزون'];
  var ADJUST_REASONS = [
    'تالف أو كسر',
    'إعدام منتهي الصلاحية',
    'استخدام داخلي',
    'عينة',
    'فقد / سرقة'
  ];

  var activeState = null;

  /* ---------------- Safe Storage & Helpers ---------------- */

  function safeReadJSON(key, fallback) {
    try {
      var raw = localStorage.getItem(key);
      if (!raw) return fallback;
      var parsed = JSON.parse(raw);
      return parsed == null ? fallback : parsed;
    } catch (e) {
      return fallback;
    }
  }

  function safeReadRaw(key) {
    try {
      if (window.NovaReceiptOperations && typeof window.NovaReceiptOperations.readRaw === 'function') {
        return window.NovaReceiptOperations.readRaw(localStorage, key);
      }
      return localStorage.getItem(key);
    } catch (e) {
      return null;
    }
  }

  function readRawLotRecords() {
    var raw = safeReadRaw(LOTS_KEY);
    if (!raw) return [];
    try {
      var parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function currentUserInfo() {
    try {
      if (window.novaAuth && typeof window.novaAuth.current === 'function') {
        var u = window.novaAuth.current();
        if (u) return { id: u.id || u.uid || '', name: u.name || u.username || '' };
      }
      if (window.novaUser) {
        return { id: window.novaUser.id || '', name: window.novaUser.name || '' };
      }
    } catch (e) {}
    /* R63: the acting cashier is the shift's cashier (full name); the approver is a different field (appInfo) */
    try { var cn = window.novaWho ? String(window.novaWho() || '') : ''; if (cn) return { id: '', name: cn }; } catch (e2) {}
    return null;
  }

  /* PHASE2: who did it, from whatever the record carries (sale.cashier, adj.by {name}, count session by, receipt by). */
  function whoOf(x) {
    if (!x) return '';
    var v = x.cashier || x.by || x.user || x.actor || '';
    if (v && typeof v === 'object') v = v.name || v.username || '';
    return String(v || '').slice(0, 40);
  }

  /* R65: names of the staff who sold / received / returned / counted are outside the stock door: hidden until the accounts approval */
  function outWho(x) { var v = whoOf(x); if (!v) return v; try { if (window.__nxK && window.__nxK.blind && window.__nxK.blind('reports')) return 'مخفي'; } catch (e) {} return v; }
  /* R63: the approver of the stock door (a typed name = unverified), the cashier and the owner-only cost */
  function KX() { return window.__nxK || null; }
  function appInfo() { try { var k = KX(), a = k && k.apOf ? k.apOf('products') : null; return a && a.n ? { n: String(a.n), u: !!a.u } : null; } catch (e) { return null; } }
  function byOf(x) { var c = whoOf(x), ap = x && x.approver ? String(x.approver) : ''; return c + (ap ? ' · معتمد: ' + ap + (x.unv ? ' (غير متحقق)' : '') : ''); }
  function costOk() { try { var k = KX(); return !!k && !k.blind('reports'); } catch (e) { return false; } }
  function costCell(n) { return costOk() ? esc(fmtCost(n)) : '<span class="nova-ic-hidden" title="التكلفة بتظهر باعتماد «الحسابات» بس (اعتماد المخزون مش كفاية)">مخفية</span>'; }
  function kindLabel(k) { try { var l = KX().KIND[k]; return l ? l[0] : k; } catch (e) { return k; } }

  function keyOf(item) {
    if (!item) return '';
    try {
      if (window.novaStock && typeof window.novaStock.keyOf === 'function') {
        return String(window.novaStock.keyOf(item) || '');
      }
    } catch (e) {}
    return String(item.key || item.barcode || item.code || item.id || '');
  }

  function refH(ev) { /* R96: a corrected purchase-price line keeps its text but is struck through, with the recorded correction beside it */ if (!ev.fix) return esc(ev.ref); return '<del class="nova-ic-del">' + esc(ev.chg0) + '</del> <b class="nova-ic-fixed">مصحَّح</b> — «قبل» الصح: «' + esc(ev.fix.ok) + '» · ' + esc(ev.fix.by || '—') + (ev.why0 ? ' — السبب: ' + esc(ev.why0) : ''); }
  function esc(str) {
    if (str == null) return '';
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function toNumber(v, def) {
    var n = Number(v);
    return isFinite(n) ? n : (def || 0);
  }

  function fmtQty(n) {
    var v = Math.round(toNumber(n, 0) * 100) / 100;
    if (Math.abs(v) < 0.0001) return '0';
    return String(v);
  }

  function fmtSignedQty(n) {
    var v = Math.round(toNumber(n, 0) * 100) / 100;
    if (Math.abs(v) < 0.0001) return '0';
    if (v > 0) return '+' + String(v);
    return '\u2212' + String(Math.abs(v));
  }

  function fmtCost(n) {
    var v = toNumber(n, 0);
    return v.toFixed(2);
  }

  function isAutoLot(lotId) {
    if (!lotId) return true;
    return /^RCV-[^/]+\/\d+$/i.test(String(lotId).trim());
  }

  function fmtLotLabel(lotId) {
    return /^OCSV-\d{8}$/.test(String(lotId)) ? 'رصيد مستورد' : isAutoLot(lotId) ? 'تلقائي' : String(lotId);
  }

  function fmtExpiry(exp) {
    if (!exp) return '—';
    if (String(exp).indexOf('9999-12') === 0) return 'مش معروفة'; // STOCK-OPEN: رصيد أول المدة
    var s = String(exp).trim();
    var m = /^(\d{4})-(\d{2})/.exec(s);
    if (m) return m[2] + '/' + m[1].slice(2);
    var m2 = /^(\d{2})\/(\d{2,4})$/.exec(s);
    if (m2) return m2[1] + '/' + m2[2].slice(-2);
    return s;
  }

  function parseTimestamp(val) {
    if (val == null || val === '') return 0;
    if (typeof val === 'number') return isFinite(val) ? val : 0;
    var num = Number(val);
    if (/^\d{10,14}$/.test(String(val).trim()) && isFinite(num)) return num;
    var t = Date.parse(String(val));
    return isFinite(t) ? t : 0;
  }

  function fmtDateTime(ts) {
    if (!ts) return '—';
    var d = new Date(ts);
    if (isNaN(d.getTime())) return '—';
    var y = d.getFullYear();
    var mo = String(d.getMonth() + 1);
    if (mo.length < 2) mo = '0' + mo;
    var da = String(d.getDate());
    if (da.length < 2) da = '0' + da;
    var hh = String(d.getHours());
    if (hh.length < 2) hh = '0' + hh;
    var mm = String(d.getMinutes());
    if (mm.length < 2) mm = '0' + mm;
    return y + '-' + mo + '-' + da + ' ' + hh + ':' + mm;
  }

  function makeAttemptId() {
    var rnd = Math.floor(Math.random() * 9000 + 1000);
    return 'ADJ-' + String(Date.now()) + '-' + String(rnd);
  }

  function hasAdjustPermission() {
    if (!window.novaPerms || typeof window.novaPerms.require !== 'function') {
      return true;
    }
    try {
      var res = window.novaPerms.require('stock.adjust');
      return res !== false;
    } catch (e) {
      return false;
    }
  }

  /* ---------------- Styles ---------------- */

  function ensureStyles() {
    if (document.getElementById('nova-ic-styles')) return;
    var css = ''
      + '.nova-ic-backdrop{position:fixed;inset:0;background:rgba(0,0,0,0.68);z-index:9900;display:flex;align-items:center;justify-content:center;padding:16px;direction:rtl;}'
      + '.nova-ic-dialog{background:#14181d;color:#e6edf3;border:1px solid #343b44;border-radius:10px;width:100%;max-width:960px;max-height:90vh;display:flex;flex-direction:column;box-shadow:0 18px 48px rgba(0,0,0,0.6);overflow:hidden;}'
      + '.nova-ic-head{background:#1b2027;border-bottom:1px solid #343b44;padding:14px 18px;display:flex;align-items:flex-start;justify-content:space-between;gap:12px;}'
      + '.nova-ic-title{margin:0;font-size:1.15rem;color:#e6edf3;font-weight:700;}'
      + '.nova-ic-meta{display:flex;flex-wrap:wrap;gap:12px;margin-top:6px;font-size:0.9rem;color:#9aa4b2;}'
      + '.nova-ic-meta strong{color:#79c9eb;}'
      + '.nova-ic-close{background:transparent;border:1px solid #343b44;color:#e6edf3;border-radius:6px;width:32px;height:32px;font-size:1.2rem;cursor:pointer;line-height:1;}'
      + '.nova-ic-close:hover{border-color:#79c9eb;color:#79c9eb;}'
      + '.nova-ic-body{padding:16px 18px;overflow-y:auto;flex:1;display:flex;flex-direction:column;gap:16px;}'
      + '.nova-ic-sec{background:#1b2027;border:1px solid #343b44;border-radius:8px;padding:12px 14px;}'
      + '.nova-ic-sec h3{margin:0 0 10px 0;font-size:1rem;color:#79c9eb;display:flex;align-items:center;justify-content:space-between;}'
      + '.nova-ic-table-wrap{overflow-x:auto;}'
      + '.nova-ic-table{width:100%;border-collapse:collapse;font-size:0.88rem;}'
      + '.nova-ic-table th,.nova-ic-table td{padding:7px 8px;border-bottom:1px solid #2b313a;text-align:right;white-space:nowrap;}'
      + '.nova-ic-table th{color:#9aa4b2;font-weight:600;background:#14181d;}'
      + '.nova-ic-table td.num,.nova-ic-table th.num{text-align:left;direction:ltr;font-variant-numeric:tabular-nums;}'
      + '.nova-ic-qty-in{color:#4ade80;font-weight:600;}'
      + '.nova-ic-del{text-decoration:line-through;text-decoration-thickness:2px;text-decoration-color:#ff6b5e;opacity:.8}.nova-ic-fixed{display:inline-block;padding:0 8px;border-radius:999px;background:#7a2d1f;color:#fff;font:800 12px Cairo,sans-serif;margin-inline:4px}'
      + '.nova-ic-opn{display:inline-block;padding:0 8px;border-radius:999px;background:#334155;color:#e2e8f0;font:700 12px Cairo,sans-serif;margin-inline-start:4px;}'
      + '.nova-ic-qty-out{color:#f87171;font-weight:600;}'
      + '.nova-ic-badge{display:inline-block;padding:2px 7px;border-radius:999px;font-size:0.75rem;font-weight:600;margin-left:4px;}'
      + '.nova-ic-badge-exp{background:#5c1d1d;color:#fecaca;border:1px solid #ef4444;}'
      + '.nova-ic-badge-near{background:#523b12;color:#fde68a;border:1px solid #f59e0b;}'
      + '.nova-ic-badge-rec{background:#4c1d4f;color:#f5d0fe;border:1px solid #d946ef;}'
      + '.nova-ic-hidden{display:inline-block;padding:1px 8px;border-radius:6px;background:#e5e7eb;color:#1f2937;font-size:.8rem;font-weight:700;}'
      + '.nova-ic-notsale{display:inline-block;margin-inline-start:6px;padding:1px 8px;border-radius:6px;background:#fde2e2;color:#8f1d1d;font-weight:700;font-size:.85rem;}'
      + '.nova-ic-cost-note{display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin-top:8px;font-size:.88rem;color:inherit;}'
      + '.nova-ic-lot-btn{padding:3px 8px;font-size:0.78rem;line-height:1.3;}'
      + '.nova-ic-check{margin-top:10px;padding:9px 12px;background:#14181d;border:1px solid #343b44;border-radius:6px;display:flex;flex-wrap:wrap;gap:14px;align-items:center;font-size:0.9rem;}'
      + '.nova-ic-warn{color:#fbbf24;font-weight:700;}'
      + '.nova-ic-note{margin-top:8px;font-size:0.84rem;color:#9aa4b2;}'
      + '.nova-ic-foot{background:#1b2027;border-top:1px solid #343b44;padding:12px 18px;display:flex;flex-wrap:wrap;gap:10px;justify-content:space-between;align-items:center;}'
      + '.nova-ic-actions{display:flex;flex-wrap:wrap;gap:8px;}'
      + '.nova-ic-banner{padding:8px 12px;border-radius:6px;font-size:0.9rem;font-weight:600;}'
      + '.nova-ic-banner-ok{background:#163826;border:1px solid #22c55e;color:#bbf7d0;}'
      + '.nova-ic-banner-err{background:#451a1a;border:1px solid #ef4444;color:#fecaca;}'
      + '.nova-ic-adj-form{display:grid;grid-template-columns:repeat(auto-fit,minmax(190px,1fr));gap:10px;margin-top:8px;}'
      + '.nova-ic-field{display:flex;flex-direction:column;gap:4px;}'
      + '.nova-ic-field label{font-size:0.84rem;color:#9aa4b2;}'
      + '.nova-ic-field input,.nova-ic-field select{background:#14181d;color:#e6edf3;border:1px solid #343b44;border-radius:6px;padding:7px 9px;font-size:0.9rem;}'
      + '.nova-ic-field-wide{grid-column:1 / -1;}'
      + '.nova-ic-adj-btns{display:flex;gap:8px;margin-top:10px;}'
      + '#nova-ic-print-host{display:none;}'
      + '@media print{'
      + '  body.nova-ic-printing > *:not(#nova-ic-print-host){display:none !important;}'
      + '  body.nova-ic-printing #nova-ic-print-host{display:block !important;direction:rtl;background:#fff;color:#000;padding:12px;font-family:sans-serif;}'
      + '  body.nova-ic-printing #nova-ic-print-host table{width:100%;border-collapse:collapse;margin-top:8px;font-size:12px;}'
      + '  body.nova-ic-printing #nova-ic-print-host th,body.nova-ic-printing #nova-ic-print-host td{border:1px solid #999;padding:4px 6px;text-align:right;}'
      + '}';

    var style = document.createElement('style');
    style.id = 'nova-ic-styles';
    style.textContent = css;
    document.head.appendChild(style);
  }

  /* ---------------- Data Aggregation (Read-Only) ---------------- */

  function getLots(key) {
    try {
      if (window.novaStock && typeof window.novaStock.lots === 'function') {
        var list = window.novaStock.lots(key);
        return Array.isArray(list) ? list : [];
      }
    } catch (e) {}
    return [];
  }

  function buildTimeline(key, lots, catalogStock) {
    var events = [];
    var receiptQtySum = 0;
    var transfersInSum = 0;
    var transfersOutSum = 0;
    var supplierRetSum = 0;
    var adjustSum = 0;

    // a. Receipts
    var receipts = safeReadJSON(RECEIPTS_KEY, []);
    if (Array.isArray(receipts)) {
      for (var i = 0; i < receipts.length; i++) {
        var r = receipts[i];
        if (!r || r.pending) continue;
        var rTs = parseTimestamp(r.at || r.date);
        var rLines = Array.isArray(r.lines) ? r.lines : [];
        var matchedIndices = {};

        for (var j = 0; j < rLines.length; j++) {
          var rl = rLines[j];
          if (!rl) continue;
          var lk = rl.key != null ? String(rl.key) : keyOf(rl);
          if (lk !== key) continue;
          matchedIndices[j] = true;
          var rQty = toNumber(rl.qty, 0);
          receiptQtySum += rQty;
          var refParts = [];
          if (r.supplier) refParts.push(String(r.supplier));
          if (r.invoice) refParts.push(String(r.invoice));
          var bonusNum = toNumber(rl.bonus, 0);
          if (bonusNum > 0) refParts.push('(بونص ' + fmtQty(bonusNum) + ')');
          events.push({
            ts: rTs,
            type: 'استلام',
            ref: refParts.join(' — ') || (r.id || '—'),
            qty: rQty,
            by: outWho(r)
          });
        }

        var corrs = Array.isArray(r.corrections) ? r.corrections : [];
        for (var c = 0; c < corrs.length; c++) {
          var corr = corrs[c];
          if (!corr || !Array.isArray(corr.changes)) continue;
          var cTs = parseTimestamp(corr.at) || rTs;
          for (var ch = 0; ch < corr.changes.length; ch++) {
            var chg = corr.changes[ch];
            if (!chg || !matchedIndices[chg.index]) continue;
            var delta = toNumber(chg.delta, 0);
            if (delta === 0) continue;
            receiptQtySum += delta;
            events.push({
              ts: cTs,
              type: 'تصحيح استلام',
              ref: corr.reason || r.invoice || corr.id || '—',
              qty: delta
            });
          }
        }
      }
    }

    // b. Sales
    var salesById = {};
    var salesList = [];
    try {
      if (window.novaSales && typeof window.novaSales.list === 'function') {
        var sl = window.novaSales.list();
        if (Array.isArray(sl)) salesList = sl;
      }
    } catch (e) {}

    for (var s = 0; s < salesList.length; s++) {
      var sale = salesList[s];
      if (!sale) continue;
      if (sale.id != null) salesById[String(sale.id)] = sale;
      var sTs = parseTimestamp(sale.at);
      var sLines = Array.isArray(sale.lines) ? sale.lines : [];
      var sRef = sale.number || sale.no || sale.id || '—'; // UI-BATCH1: the invoice number the cashier knows, not the internal key
      for (var slIdx = 0; slIdx < sLines.length; slIdx++) {
        var sLine = sLines[slIdx];
        if (!sLine || keyOf(sLine) !== key) continue;
        var uf = toNumber(sLine.unitFactor, 1);
        var rawQty = toNumber(sLine.qty, 0);
        var boxes = uf > 1 ? (rawQty / uf) : rawQty;
        if (boxes === 0) continue;
        events.push({
          ts: sTs,
          type: 'بيع',
          ref: String(sRef),
          qty: -boxes,
          by: outWho(sale)
        });
      }
    }

    // c. Customer returns / cancellations
    var returnsList = [];
    try {
      if (window.novaSales && typeof window.novaSales.returns === 'function') {
        var rl2 = window.novaSales.returns();
        if (Array.isArray(rl2)) returnsList = rl2;
      }
    } catch (e) {}

    for (var cr = 0; cr < returnsList.length; cr++) {
      var ret = returnsList[cr];
      if (!ret || !Array.isArray(ret.lines)) continue;
      var origSale = ret.saleId != null ? salesById[String(ret.saleId)] : null;
      if (!origSale || !Array.isArray(origSale.lines)) continue;
      var crTs = parseTimestamp(ret.at) || parseTimestamp(origSale.at);
      var crLabel = ret.kind === 'cancel' ? 'إلغاء فاتورة' : 'مرتجع عميل';
      var crRef = ret.reason || origSale.number || origSale.no || ret.saleId || ret.id || '—';
      for (var crl = 0; crl < ret.lines.length; crl++) {
        var rItem = ret.lines[crl];
        if (!rItem) continue;
        var origLine = origSale.lines[rItem.idx];
        if (!origLine || keyOf(origLine) !== key) continue;
        var ruf = toNumber(origLine.unitFactor, 1);
        var rRawQty = toNumber(rItem.qty, 0);
        var rBoxes = ruf > 1 ? (rRawQty / ruf) : rRawQty;
        if (rBoxes === 0) continue;
        events.push({
          ts: crTs,
          type: crLabel,
          ref: String(crRef),
          qty: rBoxes,
          by: outWho(ret) || outWho(ret.approval)
        });
      }
    }

    // d. Supplier returns
    var supRets = safeReadJSON(SUP_RET_KEY, []);
    if (Array.isArray(supRets)) {
      for (var sr = 0; sr < supRets.length; sr++) {
        var sret = supRets[sr];
        if (!sret || !Array.isArray(sret.lines)) continue;
        var srTs = parseTimestamp(sret.at);
        var srRefParts = [];
        if (sret.supplier) srRefParts.push(String(sret.supplier));
        if (sret.reason) srRefParts.push(String(sret.reason));
        var srRef = srRefParts.join(' — ') || (sret.id || '—');
        for (var srl = 0; srl < sret.lines.length; srl++) {
          var srLine = sret.lines[srl];
          if (!srLine) continue;
          var srKey = srLine.key != null ? String(srLine.key) : keyOf(srLine);
          if (srKey !== key) continue;
          var srQty = toNumber(srLine.qty, 0);
          if (srQty === 0) continue;
          supplierRetSum += srQty;
          events.push({
            ts: srTs,
            type: 'مرتجع للمورد',
            ref: srRef,
            qty: -srQty
          });
        }
      }
    }

    // e. Transfers
    var transfersList = [];
    try {
      if (window.novaTransfers && typeof window.novaTransfers.list === 'function') {
        var tl = window.novaTransfers.list();
        if (Array.isArray(tl)) transfersList = tl;
      }
    } catch (e) {}

    for (var tf = 0; tf < transfersList.length; tf++) {
      var tr = transfersList[tf];
      if (!tr || String(tr.key) !== key) continue;
      var st = tr.status;
      if (st !== 'in-transit' && st !== 'received' && st !== 'received-diff') continue;
      var tTs = parseTimestamp(tr.at);
      if (tr.direction === 'out') {
        var outQ = toNumber(tr.sentQty != null ? tr.sentQty : tr.qty, 0);
        if (outQ !== 0) {
          transfersOutSum += outQ;
          events.push({
            ts: tTs,
            type: 'تحويل صادر',
            ref: tr.branch || tr.id || '—',
            qty: -outQ
          });
        }
      } else if (tr.direction === 'in' && (st === 'received' || st === 'received-diff')) {
        var inQ = toNumber(tr.receivedQty != null ? tr.receivedQty : tr.qty, 0);
        if (inQ !== 0) {
          transfersInSum += inQ;
          events.push({
            ts: tTs,
            type: 'تحويل وارد',
            ref: tr.branch || tr.id || '—',
            qty: inQ
          });
        }
      }
    }

    // f. Adjustments
    var adjs = safeReadJSON(ADJ_KEY, []);
    if (Array.isArray(adjs)) {
      for (var a = 0; a < adjs.length; a++) {
        var adj = adjs[a];
        if (!adj || !Array.isArray(adj.lines)) continue;
        var aTs = parseTimestamp(adj.at);
        for (var al = 0; al < adj.lines.length; al++) {
          var aLine = adj.lines[al];
          if (!aLine) continue;
          var aKey = aLine.key != null ? String(aLine.key) : keyOf(aLine);
          if (aKey !== key) continue;
          var aQty = toNumber(aLine.qty, 0) * (aLine.dir === 'in' ? -1 : 1);
          if (aQty === 0) continue;
          adjustSum += aQty;
          events.push({
            ts: aTs,
            type: /^CNT-/.test(String(adj.id || '')) ? 'جرد: عجز' : (adj.reason || 'تسوية مخزون'),
            ref: /^CNT-/.test(String(adj.id || '')) ? (adj.note || 'جرد') : (adj.note || adj.id || '—'),
            qty: -aQty,
            by: byOf(adj)
          });
        }
      }
    }

    // f2. Open-box part of a stock count (strips/tablets); receipt rows are untouched, so it is not added back to the opening balance
    var fr = safeReadJSON('nova-rx-lot-frac-v1', []);
    if (Array.isArray(fr)) fr.forEach(function (x) {
      if (!x || String(x.key) !== key || !toNumber(x.qty, 0)) return;
      events.push({ ts: parseTimestamp(x.at), type: 'جرد (علبة مفتوحة)', ref: x.ref || '—', qty: toNumber(x.qty, 0) });
    });

    // f3. PHASE2: count surpluses. They were added to an existing lot (or a new one), so the lot's received qty holds them:
    // list them with the count's date and who counted, and keep them out of the opening balance.
    var countInSum = 0;
    var cSess = safeReadJSON('nova-rx-stock-count-v1', []);
    if (Array.isArray(cSess)) cSess.forEach(function (cs) {
      if (!cs || !cs.plan || !Array.isArray(cs.plan.ins)) return;
      cs.plan.ins.forEach(function (pl) {
        if (!pl || !pl.done || String(pl.key) !== key) return;
        var q = toNumber(pl.qty, 0);
        if (!q) return;
        countInSum += q;
        events.push({ ts: parseTimestamp(cs.closedAt || cs.lockedAt || cs.startedAt), type: 'جرد: زيادة', ref: (cs.plan.note || 'جرد') + (pl.lot ? ' — ' + pl.lot : ''), qty: q, by: outWho(cs) });
      });
    });

    // f4. R63: item events (price / name / barcode edits, create, archive, recall, expiry): who did it, who approved, old -> new, why
    var openEv = null;
    try { var ieList = KX() ? KX().itemEvents(key) : []; ieList.forEach(function (r) {
      if (r.kind === 'icreate') { openEv = r; return; }
      if (r.kind === 'adj' || r.kind === 'adjundo' || r.kind === 'count') return; /* these already have their own movement row (with the same cashier / approver) */
      events.push({ ts: Number(r.at) || 0, type: kindLabel(r.kind), ref: [r.chg, r.why ? 'السبب: ' + r.why : ''].filter(Boolean).join(' — ') || '—', qty: 0, by: byOf({ cashier: r.by, approver: r.ap, unv: r.unv }), isEv: true, fix: r.fix || null, chg0: r.chg || '', why0: r.why || '' });
    }); } catch (eIe) {}

    // g. Opening stock
    var totalLotReceived = 0;
    for (var l = 0; l < lots.length; l++) {
      var lt = lots[l];
      if (!lt) continue;
      var recVal = lt.receivedQty != null ? lt.receivedQty : (lt.received != null ? lt.received : lt.onHand);
      totalLotReceived += toNumber(recVal, 0);
    }

    var openingQty = totalLotReceived - receiptQtySum - transfersInSum + supplierRetSum + adjustSum + transfersOutSum - countInSum;
    var openingLabel = 'رصيد افتتاحي/يدوي';
    if (!lots.length && Number.isFinite(catalogStock) && catalogStock > 0) { openingQty = catalogStock; openingLabel = 'رصيد قائمة الأصناف'; } // UI-BATCH1

    // Sort oldest -> newest
    for (var idx = 0; idx < events.length; idx++) {
      events[idx]._ord = idx;
    }
    events.sort(function (a, b) {
      if (a.ts !== b.ts) return a.ts - b.ts;
      return a._ord - b._ord;
    });

    if (openingQty > 0.001) {
      events.unshift({
        ts: openEv ? Number(openEv.at) || 0 : 0,
        type: openingLabel,
        ref: openEv ? [openEv.chg, openEv.why ? 'المصدر: ' + openEv.why : ''].filter(Boolean).join(' — ') : '—',
        qty: openingQty,
        by: openEv ? byOf({ cashier: openEv.by, approver: openEv.ap, unv: openEv.unv }) : undefined,
        isOpening: true
      });
    } else if (openEv) {
      events.unshift({ ts: Number(openEv.at) || 0, type: 'إنشاء صنف', ref: [openEv.chg, openEv.why ? 'المصدر: ' + openEv.why : ''].filter(Boolean).join(' — '), qty: 0, by: byOf({ cashier: openEv.by, approver: openEv.ap, unv: openEv.unv }), isEv: true });
    }

    // Compute running balance oldest -> newest
    var bal = 0;
    for (var b = 0; b < events.length; b++) {
      bal = Math.round((bal + events[b].qty) * 10000) / 10000;
      events[b].balance = bal;
    }

    // Reverse for newest first
    var newestFirst = events.slice().reverse();
    return {
      rows: newestFirst,
      finalBalance: bal
    };
  }

  /* ---------------- Stock Adjustment Write (#105) ---------------- */

  /* R63: change a lot's expiry (approval + reason + log are asked by the caller): the stock rows move together through the receipt transaction journal */
  function setLotExpiry(key, lot, oldExp, newExp) {
    try {
      if (localStorage.getItem(TX_KEY)) return false;
      var rows = readRawLotRecords(), n = 0, out = [];
      rows.forEach(function (r) { if (r && !r.receiptRefs && r.key === key && r.lot === lot && r.expiry === oldExp) { r.expiry = newExp; n++; } });
      if (!n) return false;
      rows.forEach(function (r) {
        if (r && !r.receiptRefs) { var ex = null; for (var i = 0; i < out.length; i++) { var o = out[i]; if (!o.receiptRefs && o.key === r.key && o.lot === r.lot && o.expiry === r.expiry) { ex = o; break; } } if (ex) { ex.qty = Math.round((ex.qty + r.qty) * 10000) / 10000; return; } }
        out.push(r);
      });
      var writes = {}; writes[LOTS_KEY] = JSON.stringify(out);
      localStorage.setItem(TX_KEY, JSON.stringify({ writes: writes }));
      if (window.NovaReceiptOperations && typeof window.NovaReceiptOperations.recover === 'function') window.NovaReceiptOperations.recover(localStorage);
      else { localStorage.setItem(LOTS_KEY, writes[LOTS_KEY]); localStorage.removeItem(TX_KEY); }
      return true;
    } catch (e) { return false; }
  }

  function catalogStockNL(st) { var p = st && st.product, v = p && p.stock != null && p.stock !== '' ? Number(p.stock) : NaN; return v; }
  function saveAdjustment(payload) {
    if (!hasAdjustPermission()) {
      return Promise.reject(new Error('محتاج صلاحية تعديل المخزون'));
    }

    if (!payload.noShiftCheck && KX() && KX().shiftOk && !KX().shiftOk()) {
      return Promise.reject(new Error('مفيش وردية مفتوحة باسم الكاشير: افتح الوردية الأول.'));
    }
    var adjId = payload.id || makeAttemptId();
    var reason = String(payload.reason || '').trim();
    var note = String(payload.note || '').trim().slice(0, 200);
    var lines = Array.isArray(payload.lines) ? payload.lines : [];

    if (!reason) {
      return Promise.reject(new Error('اختار سبب التسوية.'));
    }
    if (!lines.length) {
      return Promise.reject(new Error('مفيش أصناف للتسوية.'));
    }

    var total = 0;
    for (var i = 0; i < lines.length; i++) {
      var ln = lines[i];
      var qClean = Math.round(Number(ln.qty) * 10000) / 10000;
      if (!ln.qty || !isFinite(qClean) || qClean <= 0) {
        return Promise.reject(new Error('الكمية لازم تكون رقم أكبر من صفر.'));
      }
      ln.qty = qClean;
      total += toNumber(ln.cost, 0) * qClean;
    }

    var run = function () {
      var txPending = null;
      try {
        txPending = localStorage.getItem(TX_KEY);
      } catch (e) {}
      if (txPending) {
        throw new Error('فيه عملية مخزون مفتوحة حالياً — استنى لحظة وحاول تاني.');
      }

      var existingList = safeReadJSON(ADJ_KEY, []);
      if (!Array.isArray(existingList)) existingList = [];
      for (var ex = 0; ex < existingList.length; ex++) {
        if (existingList[ex] && existingList[ex].id === adjId) {
          return { record: existingList[ex] };
        }
      }

      // Review fix: lots and ledger are prepared in memory, then committed together through the receipt
      // transaction journal (NovaReceiptOperations.recover replays it under the lock after a crash).
      var allRecords = readRawLotRecords();
      var marker = null;
      var lotRows = [];
      for (var r = 0; r < allRecords.length; r++) {
        var rec = allRecords[r];
        if (rec && Array.isArray(rec.receiptRefs)) marker = rec;
        else lotRows.push(rec);
      }
      var refs = marker ? marker.receiptRefs.slice() : [];
      var alreadyDeducted = refs.indexOf(adjId) >= 0;
      var ledgerRaw = safeReadRaw(LEDGER_KEY);
      var movements = JSON.parse(ledgerRaw || '[]');
      if (!Array.isArray(movements)) throw new Error('سجل حركة المخزون فيه مشكلة.');

      if (alreadyDeducted) {
        // an earlier attempt committed the stock part; the lines must not have changed since
        for (var c = 0; c < lines.length; c++) {
          var prior = movements.filter(function (m) {
            return m.kind === 'adjustment' && m.ref === adjId + '/' + c;
          })[0];
          if (!prior || prior.qty !== (lines[c].dir === 'in' ? 1 : -1) * lines[c].qty || prior.code !== lines[c].code) {
            throw new Error('التسوية دي اتخصمت قبل كده بكميات مختلفة — افتح التسوية من جديد.');
          }
        }
      } else {
        // Re-read lots and verify onHand >= the total requested per lot (duplicate lines are summed)
        var need = {};
        lines.forEach(function (l) { var k = l.key + '\u0000' + l.lot + '\u0000' + l.expiry; need[k] = (need[k] || 0) + l.qty; });
        for (var v = 0; v < lines.length; v++) {
          var line = lines[v];
          var currentLots = window.novaStock.lots(line.key);
          var match = null;
          for (var j = 0; j < currentLots.length; j++) {
            if (currentLots[j].lot === line.lot && currentLots[j].expiry === line.expiry) {
              match = currentLots[j];
              break;
            }
          }
          var avail = match ? Number(match.onHand) || 0 : 0;
          if (line.dir !== 'in' && avail + 1e-6 < need[line.key + '\u0000' + line.lot + '\u0000' + line.expiry]) {
            throw new Error('الرصيد المتاح مش كفاية للصنف ' + line.name + ' (تشغيلة ' + line.lot + ': متاح ' + avail + ').');
          }
        }
        var pendingFracs = [];
        for (var d = 0; d < lines.length; d++) {
          var dl = lines[d];
          if (dl.dir === 'in') {
            var inRow = null;
            for (var q = 0; q < lotRows.length; q++) { var lr = lotRows[q]; if (lr && lr.key === dl.key && lr.lot === dl.lot && lr.expiry === dl.expiry && !lr.receiptRefs) { inRow = lr; break; } }
            if (inRow) inRow.qty = Math.round((inRow.qty + dl.qty) * 10000) / 10000;
            else lotRows.push({ key: dl.key, lot: dl.lot, expiry: dl.expiry, qty: dl.qty, cost: toNumber(dl.cost, 0), at: new Date().toISOString() });
            continue;
          }
          var remWhole = Math.floor(dl.qty + 1e-9);
          var remFrac = Math.round((dl.qty - remWhole) * 10000) / 10000;
          for (var k = 0; k < lotRows.length && remWhole > 0; k++) {
            var row = lotRows[k];
            if (row && row.key === dl.key && row.lot === dl.lot && row.expiry === dl.expiry && row.qty > 0) {
              var take = Math.min(row.qty, remWhole);
              row.qty -= take;
              remWhole -= take;
            }
          }
          if (remWhole > 0) throw new Error('تعذر خصم الكمية بالكامل من التشغيلة ' + dl.lot);
          if (remFrac > 1e-6) {
            pendingFracs.push({ idx: d, entry: { key: dl.key, lot: dl.lot, expiry: dl.expiry, qty: -remFrac, cost: toNumber(dl.cost, 0) } });
          }
        }
        lotRows = lotRows.filter(function (row) { return row && row.qty > 0; });
        refs.push(adjId);
        lotRows.push({ receiptRefs: refs });
        var at = new Date().toISOString();
        lines.forEach(function (l, idx) {
          movements.push({
            seq: movements.length + 1,
            at: at,
            kind: 'adjustment',
            code: l.code,
            qty: l.dir === 'in' ? l.qty : -l.qty,
            delta: l.dir === 'in' ? l.qty : -l.qty,
            ref: adjId + '/' + idx
          });
        });
        var writes = {};
        writes[LOTS_KEY] = JSON.stringify(lotRows);
        writes[LEDGER_KEY] = JSON.stringify(movements);
        localStorage.setItem(TX_KEY, JSON.stringify({ writes: writes }));
        if (window.NovaReceiptOperations && typeof window.NovaReceiptOperations.recover === 'function') {
          window.NovaReceiptOperations.recover(localStorage);
        } else {
          localStorage.setItem(LOTS_KEY, writes[LOTS_KEY]);
          localStorage.setItem(LEDGER_KEY, writes[LEDGER_KEY]);
          localStorage.removeItem(TX_KEY);
        }
        for (var pf = 0; pf < pendingFracs.length; pf++) {
          if (window.novaStock && typeof window.novaStock.adjustFraction === 'function') {
            var fracRes = window.novaStock.adjustFraction(pendingFracs[pf].entry, adjId + '/f' + pendingFracs[pf].idx);
            if (!fracRes || !fracRes.ok) {
              throw new Error('تعذر تسجيل خصم الكسر للتشغيلة.');
            }
          }
        }
      }

      // Last: save the adjustment record
      var recOut = {
        id: adjId,
        at: new Date().toISOString(),
        by: currentUserInfo(),
        cashier: (currentUserInfo() || {}).name || '',
        approver: (appInfo() || {}).n || '',
        unv: !!(appInfo() || {}).u,
        reason: reason,
        note: note,
        undoOf: payload.undoOf || undefined,
        lines: lines,
        total: Math.round(total * 100) / 100
      };
      existingList.push(recOut);
      localStorage.setItem(ADJ_KEY, JSON.stringify(existingList));
      try { /* R63: one activity-log line + one item-movement line, with the cashier and the approver */
        var K63 = KX(), l0 = lines[0] || {}, sgn = 0, onNow = 0, cur63 = window.novaStock && window.novaStock.lots ? window.novaStock.lots(l0.key) : [];
        lines.forEach(function (l) { sgn += (l.dir === 'in' ? 1 : -1) * l.qty; });
        cur63.forEach(function (c) { if (!c.recalled) onNow += toNumber(c.onHand, 0); });
        var was63 = Math.round((onNow - sgn) * 10000) / 10000, now63 = Math.round(onNow * 10000) / 10000;
        if (K63 && K63.ev) K63.ev(payload.undoOf ? 'adjundo' : 'adj', { item: l0.name || '', key: l0.key, chg: (payload.undoOf ? (function () { var o63 = null; existingList.forEach(function (r) { if (r && r.id === payload.undoOf) o63 = r; }); return o63 ? 'تراجع عن تسوية ' + fmtDateTime(o63.at) + ' (' + (o63.reason || '') + ') · ' : 'تراجع عن تسوية سابقة · '; })() : '') + 'الرصيد من «' + (payload.prevLabel != null ? payload.prevLabel : fmtQty(was63)) + '» إلى «' + fmtQty(now63) + '» (' + (payload.prevLabel != null ? 'تسجيل في تشغيلة جديدة' : fmtSignedQty(sgn)) + ')', why: reason + (note ? ' — ' + note : ''), by: recOut.cashier });
      } catch (e63) {}
      return { record: recOut };
    };

    if (window.novaStock && typeof window.novaStock.withLock === 'function') {
      return window.novaStock.withLock(run);
    }
    return Promise.resolve().then(run);
  }

  /* ---------------- Printing ---------------- */

    function lotAdj(lt) {
    var a = safeReadJSON(ADJ_KEY, []), n = 0;
    if (Array.isArray(a)) a.forEach(function (r) { ((r && r.lines) || []).forEach(function (l) { if (l && String(l.key) === String(lt.key) && l.lot === lt.lot && l.expiry === lt.expiry) n += (l.dir === 'in' ? -1 : 1) * toNumber(l.qty, 0); }); });
    return n;
  }

function printItemCard(product, lots, timeline, totalOnHand) {
    var host = document.getElementById('nova-ic-print-host');
    if (!host) {
      host = document.createElement('div');
      host.id = 'nova-ic-print-host';
      document.body.appendChild(host);
    }

    var html = ''
      + '<h2>كارت الصنف: ' + esc(product.name || '') + '</h2>'
      + '<p>الباركود: <span dir="ltr">' + esc(product.barcode || product.code || '—') + '</span>'
      + ' | الرصيد الحالي: <strong>' + fmtQty(totalOnHand) + '</strong>'
      + ' | عدد التشغيلات: <strong>' + String(lots.length) + '</strong></p>'
      + '<h3>التشغيلات</h3>'
      + '<table><thead><tr>'
      + '<th>التشغيلة</th><th>الصلاحية</th><th>المستلم</th><th>المتاح</th><th>التكلفة</th>'
      + '</tr></thead><tbody>';

    for (var i = 0; i < lots.length; i++) {
      var lt = lots[i];
      var recVal = (lt.receivedQty != null ? lt.receivedQty : (lt.received != null ? lt.received : lt.onHand)) + lotAdj(lt);
      html += '<tr>'
        + '<td>' + esc(fmtLotLabel(lt.lot)) + '</td>'
        + '<td>' + esc(fmtExpiry(lt.expiry)) + '</td>'
        + '<td>' + fmtQty(recVal) + '</td>'
        + '<td>' + fmtQty(lt.onHand) + '</td>'
        + '<td>' + costCell(lt.cost) + '</td>'
        + '</tr>';
    }
    html += '</tbody></table>';

    html += '<h3>حركة الصنف</h3>'
      + '<table><thead><tr>'
      + '<th>التاريخ</th><th>النوع</th><th>المرجع</th><th>بواسطة</th><th>الكمية</th><th>الرصيد</th>'
      + '</tr></thead><tbody>';

    var showRows = timeline.rows.slice(0, MAX_TIMELINE_ROWS);
    for (var j = 0; j < showRows.length; j++) {
      var ev = showRows[j];
      html += '<tr>'
        + '<td>' + esc(ev.isOpening && !ev.ts ? '—' : fmtDateTime(ev.ts)) + '</td>'
        + '<td>' + esc(ev.type) + (ev.isOpening ? ' <span class="nova-ic-opn">افتتاحي</span>' : '') + '</td>'
        + '<td>' + refH(ev) + '</td>'
        + '<td>' + esc(ev.by || '—') + '</td>'
        + '<td dir="ltr">' + (ev.isEv ? '—' : esc(fmtSignedQty(ev.qty))) + '</td>'
        + '<td dir="ltr">' + esc(fmtQty(ev.balance)) + '</td>'
        + '</tr>';
    }
    html += '</tbody></table>';

    host.innerHTML = html;

    var cleaned = false;
    function cleanup() {
      if (cleaned) return;
      cleaned = true;
      document.body.classList.remove('nova-ic-printing');
      window.removeEventListener('afterprint', cleanup);
    }

    document.body.classList.add('nova-ic-printing');
    window.addEventListener('afterprint', cleanup);
    /* R64: the print dialog is opened after the page has painted (a long-blocking native dialog must not freeze the tab before the card is even drawn) */
    try { var kt = window.__nxK; if (kt && kt.toast) kt.toast('جاري تجهيز كارت الصنف للطباعة…'); } catch (e) { /* kept */ }
    setTimeout(function () { var t0 = Date.now(); try { window.print(); } catch (e) { cleanup(); } if (Date.now() - t0 > 300) cleanup(); else setTimeout(cleanup, 4000); }, 80);
    setTimeout(cleanup, 8000); /* R67: the card never keeps the screen hidden (lock and Esc keep working after the print) */
  }

  /* ---------------- Dialog Rendering & Focus Trap ---------------- */

  function getFocusable(root) {
    return Array.prototype.slice.call(
      root.querySelectorAll('button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])')
    );
  }

  function totalOnHandOf(st) { var t = 0; (st.lots || []).forEach(function (l) { t += toNumber(l.onHand, 0); }); return (st.lots && st.lots.length) ? t : (Number(st.totalOnHand) || 0); }

  function closeDialog() {
    if (!activeState) return;
    if (activeState.tick) { clearInterval(activeState.tick); activeState.tick = 0; }
    document.removeEventListener('keydown', activeState.onKeyDown, true);
    if (activeState.backdrop && activeState.backdrop.parentNode) {
      activeState.backdrop.parentNode.removeChild(activeState.backdrop);
    }
    var prev = activeState.previousFocus;
    activeState = null;
    if (prev && typeof prev.focus === 'function') {
      try { prev.focus(); } catch (e) {}
    }
  }

  function icShelf(pr) { try { var L = window.novaItemLimits; return L && L.shelfOf ? String(L.shelfOf(keyOf(pr)) || '') : ''; } catch (e) { return ''; } }
  function icAlts(pr) { try { var A = window.novaAltBarcodes; return A && A.list ? A.list(String(pr.id || pr.barcode)) : []; } catch (e) { return []; } }
  function icClash(code, pr) { /* an extra barcode must not already belong to another item (main or extra); returns that item's name */
    var c = String(code).replace(/\D/g, ''), hit = '';
    try { (window.NOVA_DEMO.products || []).forEach(function (q) { if (!q || hit || q === pr || String(q.id) === String(pr.id)) return; var own = [q.barcode, q.gtin].concat(Array.isArray(q.barcodes) ? q.barcodes : []); if (own.some(function (x) { return x != null && String(x) === c; })) hit = q.name || c; }); } catch (e) { /* none */ }
    if (!hit && c === String(pr.barcode)) hit = pr.name || c;
    return hit;
  }
  function renderDialogContent(state) {
    var product = state.product;
    var key = state.key;
    var lots = getLots(key);
    var totalOnHand = 0;
    for (var i = 0; i < lots.length; i++) {
      totalOnHand += toNumber(lots[i].onHand, 0);
    }
    totalOnHand = Math.round(totalOnHand * 10000) / 10000;
    var catalogStock = product && product.stock != null && Number.isFinite(Number(product.stock)) ? Number(product.stock) : NaN;
    if (!lots.length && Number.isFinite(catalogStock)) { // UI-BATCH1: same number as the products list (novaStockNow) and the sale check
      try { var avNow = window.novaStock && window.novaStock.available(key); totalOnHand = Number.isFinite(avNow) ? Math.round(avNow * 100) / 100 : catalogStock; } catch (e) { totalOnHand = catalogStock; }
    }

    var sellable = 0, expQty = 0, recQty = 0;
    lots.forEach(function (l) { var q = toNumber(l.onHand, 0); if (q <= 0) return; if (l.recalled) recQty += q; else if (l.expired) expQty += q; else sellable += q; });
    if (!lots.length) sellable = totalOnHand;
    sellable = Math.round(sellable * 10000) / 10000;
    var notSale = (expQty ? 'منتهي — مش للبيع: ' + fmtQty(expQty) : '') + (expQty && recQty ? ' · ' : '') + (recQty ? 'مسحوب — مش للبيع: ' + fmtQty(recQty) : '');
    state.costOn = costOk();
    var timeline = buildTimeline(key, lots, catalogStock);
    var stockUnk = !lots.length && !Number.isFinite(catalogStock); // red-team R9 (owner): a stock nobody ever recorded is «غير معروف», never «0»
    var diff = Math.abs(timeline.finalBalance - totalOnHand);
    var hasDiff = lots.length > 0 && diff > 0.01;

    state.lots = lots;
    state.timeline = timeline;
    state.totalOnHand = totalOnHand;

    var lotsHtml = '';
    if (!lots.length) {
      lotsHtml = '<p class="nova-ic-note">مفيش تشغيلات مسجلة للصنف ده.</p>';
    } else {
      lotsHtml = '<div class="nova-ic-table-wrap"><table class="nova-ic-table"><thead><tr>'
        + '<th>التشغيلة</th><th>الصلاحية</th><th class="num">المستلم</th><th class="num">المتاح</th><th class="num">التكلفة</th><th>الحالة</th><th>إجراء</th>'
        + '</tr></thead><tbody>';
      var openLotCode = window.novaStock && window.novaStock.OPEN_LOT;
      for (var l = 0; l < lots.length; l++) {
        var lt = lots[l];
        var recVal = (lt.receivedQty != null ? lt.receivedQty : (lt.received != null ? lt.received : lt.onHand)) + lotAdj(lt);
        var badges = '';
        if (lt.expired) badges += '<span class="nova-ic-badge nova-ic-badge-exp">منتهي</span>';
        else if (lt.nearExpiry) badges += '<span class="nova-ic-badge nova-ic-badge-near">قرب ينتهي</span>';
        if (lt.recalled) badges += '<span class="nova-ic-badge nova-ic-badge-rec">مسحوب</span>';
        var actCell = '—';
        if (lt.lot && lt.lot !== openLotCode && window.novaStock && typeof window.novaStock.recallLot === 'function') {
          actCell = lt.recalled
            ? '<button type="button" class="btn btn-secondary nova-ic-lot-btn" data-ic-unrecall="' + esc(lt.lot) + '">إلغاء السحب</button><button type="button" class="btn btn-secondary nova-ic-lot-btn" data-ic-rlist="' + esc(lt.lot) + '">قايمة الاستدعاء</button>'
            : '<button type="button" class="btn btn-danger nova-ic-lot-btn" data-ic-recall="' + esc(lt.lot) + '">سحب تشغيلة</button>';
        }
        if (lt.lot && lt.lot !== openLotCode && !lt.unknownExpiry && lt.expiry) {
          actCell = (actCell === '—' ? '' : actCell) + '<button type="button" class="btn btn-secondary nova-ic-lot-btn" data-ic-exp="' + esc(lt.lot) + '" data-ic-exp-v="' + esc(lt.expiry) + '">تعديل الصلاحية</button>';
        }
        lotsHtml += '<tr>'
          + '<td>' + esc(fmtLotLabel(lt.lot)) + '</td>'
          + '<td dir="ltr">' + esc(fmtExpiry(lt.expiry)) + '</td>'
          + '<td class="num">' + esc(fmtQty(recVal)) + '</td>'
          + '<td class="num">' + esc(fmtQty(lt.onHand)) + '</td>'
          + '<td class="num">' + costCell(lt.cost) + '</td>'
          + '<td>' + (badges || '—') + '</td>'
          + '<td>' + actCell + '</td>'
          + '</tr>';
      }
      lotsHtml += '</tbody></table></div>';
      lotsHtml += costOk()
        ? '<p class="nova-ic-cost-note" data-ic-costnote>التكلفة ظاهرة باعتماد «الحسابات» (' + esc(((KX().scGet('reports') || {}).ap) || '') + ((KX().scGet('reports') || {}).unv ? ' — غير متحقق' : '') + ') · <span data-ic-costleft dir="ltr"></span> <button type="button" class="btn btn-secondary" data-ic-act="hide-cost">قفل التكلفة</button></p>'
        : '<p class="nova-ic-cost-note" data-ic-costnote>التكلفة مخفية: بتظهر باعتماد «الحسابات» بس (اعتماد المخزون مش كفاية). <button type="button" class="btn btn-secondary" data-ic-act="show-cost">اعتماد الحسابات لإظهار التكلفة</button></p>';
    }

    var tlHtml = '';
    if (!timeline.rows.length) {
      tlHtml = '<p class="nova-ic-note">مفيش حركات مسجلة للصنف ده.</p>';
    } else {
      var visibleRows = timeline.rows.slice(0, MAX_TIMELINE_ROWS);
      tlHtml = '<div class="nova-ic-table-wrap"><table class="nova-ic-table"><thead><tr>'
        + '<th>التاريخ</th><th>النوع</th><th>المرجع</th><th>بواسطة</th><th class="num">الكمية</th><th class="num">الرصيد</th>'
        + '</tr></thead><tbody>';
      for (var t = 0; t < visibleRows.length; t++) {
        var ev = visibleRows[t];
        var qtyCls = ev.qty >= 0 ? 'nova-ic-qty-in' : 'nova-ic-qty-out';
        tlHtml += '<tr>'
          + '<td dir="ltr">' + esc(ev.isOpening && !ev.ts ? '—' : fmtDateTime(ev.ts)) + '</td>'
          + '<td>' + esc(ev.type) + (ev.isOpening ? ' <span class="nova-ic-opn">افتتاحي</span>' : '') + '</td>'
          + '<td>' + refH(ev) + '</td>'
          + '<td>' + esc(ev.by || '—') + '</td>'
          + '<td class="num ' + qtyCls + '">' + (ev.isEv ? '—' : esc(fmtSignedQty(ev.qty))) + '</td>'
          + '<td class="num">' + esc(stockUnk ? 'غير معروف' : fmtQty(ev.balance)) + '</td>'
          + '</tr>';
      }
      tlHtml += '</tbody></table></div>';
      if (timeline.rows.length > MAX_TIMELINE_ROWS) {
        tlHtml += '<p class="nova-ic-note">يتم عرض أحدث ' + String(MAX_TIMELINE_ROWS) + ' حركة من أصل ' + String(timeline.rows.length) + ' حركة.</p>';
      }
    }

    var checkHtml = '<div class="nova-ic-check">'
      + '<span>الرصيد حسب الحركة: <strong dir="ltr">' + (stockUnk ? 'غير معروف' : esc(fmtQty(timeline.finalBalance))) + '</strong></span>'
      + '<span>الرصيد الحالي: <strong dir="ltr">' + (stockUnk ? 'غير معروف' : esc(fmtQty(totalOnHand))) + '</strong></span>'
      + (hasDiff ? '<span class="nova-ic-warn">فيه فرق — راجع الجرد</span>' : '')
      + (!lots.length ? '<span class="nova-ic-note">' + (Number.isFinite(catalogStock) ? 'الرصيد من قائمة الأصناف ناقص المبيعات (الصنف ده مالوش تشغيلات مسجلة).' : 'رصيد الصنف ده مش متسجل بالتشغيلات، فالحركة للعلم بس.') + '</span>' : '')
      + '</div>';

    var bannerHtml = '';
    if (state.banner) {
      var bCls = state.banner.type === 'err' ? 'nova-ic-banner nova-ic-banner-err' : 'nova-ic-banner nova-ic-banner-ok';
      bannerHtml = '<div class="' + bCls + '" role="status">' + esc(state.banner.text) + '</div>';
    }

    if (state.rlist) {
      var rlOk = true; try { rlOk = !(KX() && KX().blind && KX().blind('reports')); } catch (eRl) {}
      if (rlOk && window.novaStock && window.novaStock.recallCustomers) {
        var rlr = window.novaStock.recallCustomers(state.key, state.rlist), rlh = '<div class="nova-ic-banner nova-ic-banner-ok" id="nova-ic-rlist" role="status"><strong>قايمة الاستدعاء — تشغيلة ' + esc(state.rlist) + '</strong>';
        if (rlr.customers && rlr.customers.length) rlh += '<ul>' + rlr.customers.map(function (c) { return '<li>' + esc(c.name) + ' — <span dir="ltr">' + esc(c.phone) + '</span> (فاتورة ' + esc((c.invoices || []).join('، ')) + ')</li>'; }).join('') + '</ul>'; else rlh += '<div>مفيش عملاء برقم مسجل.</div>';
        rlh += '<div>بدون اسم: ' + ((rlr.unreachable && rlr.unreachable.walkIn) || 0) + ' · اسم بدون رقم واضح: ' + ((rlr.unreachable && rlr.unreachable.noPhone) || 0) + '</div></div>';
        bannerHtml += rlh;
      } else { state.rlist = null; }
    }
    var adjHtml = '';
    if (state.showAdjust) {
      var availLots = lots;
      if (!availLots.length) {
        var nlOpts = ''; for (var nIdx = 0; nIdx < IN_REASONS.length; nIdx++) nlOpts += '<option value="' + esc(IN_REASONS[nIdx]) + '">' + esc(IN_REASONS[nIdx]) + '</option>';
        adjHtml = '<div class="nova-ic-sec" id="nova-ic-adj-sec"><h3>تسوية رصيد صنف بدون تشغيلات</h3>'
          + '<p class="nova-ic-note">الصنف ده ماعندوش تشغيلات مسجلة (الرصيد دلوقتي: ' + (stockUnk ? 'غير معروف' : fmtQty(catalogStock)) + '). اكتب الرصيد الفعلي اللي عدّيته: بيتسجل في تشغيلة جديدة وبيحل محل الرصيد القديم، بسبب مكتوب، وبيظهر في سجل المخزون وحركة الصنف.</p>'
          + '<form id="nova-ic-nl-form"><div class="nova-ic-adj-form">'
          + '<div class="nova-ic-field"><label for="nova-ic-nl-qty">الرصيد الفعلي (بالعلبة)</label><input id="nova-ic-nl-qty" type="number" min="0.01" step="any" required /></div>'
          + '<div class="nova-ic-field"><label for="nova-ic-nl-lot">اسم التشغيلة</label><input id="nova-ic-nl-lot" type="text" maxlength="40" value="رصيد أول المدة" /></div>'
          + '<div class="nova-ic-field"><label for="nova-ic-nl-exp">الصلاحية (اختياري)</label><input id="nova-ic-nl-exp" type="month" /></div>'
          + '<div class="nova-ic-field"><label for="nova-ic-nl-reason">السبب</label><select id="nova-ic-nl-reason">' + nlOpts + '</select></div>'
          + '<div class="nova-ic-field nova-ic-field-wide"><label for="nova-ic-nl-note">ملاحظة (اختياري)</label><input id="nova-ic-nl-note" type="text" maxlength="200" /></div>'
          + '</div><div class="nova-ic-adj-btns"><button type="submit" class="btn btn-primary" id="nova-ic-nl-submit">سجّل الرصيد</button><button type="button" class="btn btn-secondary" data-ic-act="cancel-adj">إلغاء</button></div></form></div>';
      } else {
        var lotOpts = '';
        for (var al = 0; al < availLots.length; al++) {
          var aLt = availLots[al];
          var optText = fmtLotLabel(aLt.lot) + ' — صلاحية ' + fmtExpiry(aLt.expiry) + ' — متاح ' + fmtQty(aLt.onHand);
          lotOpts += '<option value="' + String(al) + '">' + esc(optText) + '</option>';
        }
        var reasonOpts = '';
        for (var rIdx = 0; rIdx < ADJUST_REASONS.length; rIdx++) {
          reasonOpts += '<option value="' + esc(ADJUST_REASONS[rIdx]) + '" data-dir="out">' + esc(ADJUST_REASONS[rIdx]) + '</option>';
        }
        for (var iIdx = 0; iIdx < IN_REASONS.length; iIdx++) {
          reasonOpts += '<option value="' + esc(IN_REASONS[iIdx]) + '" data-dir="in" hidden disabled>' + esc(IN_REASONS[iIdx]) + '</option>';
        }
        adjHtml = '<div class="nova-ic-sec" id="nova-ic-adj-sec">'
          + '<h3>عدّل الكمية</h3>'
          + '<form id="nova-ic-adj-form">'
          + '<div class="nova-ic-adj-form">'
          + '<div class="nova-ic-field"><label for="nova-ic-dir">إيه اللي حصل؟</label>'
          + '<select id="nova-ic-dir" name="dir"><option value="out">نقص (تالف / استخدام / فقد)</option><option value="in">زيادة (تصحيح / رجوع)</option></select></div>'
          + '<div class="nova-ic-field"><label for="nova-ic-lot">التشغيلة</label>'
          + '<select id="nova-ic-lot" name="lotIdx">' + lotOpts + '</select></div>'
          + '<div class="nova-ic-field"><label for="nova-ic-qty">الكمية (بالعلبة أو الكسر مثل 0.5)</label>'
          + '<input id="nova-ic-qty" name="qty" type="number" min="0.01" step="any" value="1" required /></div>'
          + '<div class="nova-ic-field"><label for="nova-ic-reason">السبب</label>'
          + '<select id="nova-ic-reason" name="reason">' + reasonOpts + '</select></div>'
          + '<div class="nova-ic-field nova-ic-field-wide"><label for="nova-ic-note">ملاحظة (اختياري)</label>'
          + '<input id="nova-ic-note" name="note" type="text" maxlength="200" placeholder="ملاحظة إضافية..." /></div>'
          + '</div>'
          + '<div class="nova-ic-adj-btns">'
          + '<button type="submit" class="btn btn-primary" id="nova-ic-adj-submit">حفظ تعديل الكمية</button>'
          + '<button type="button" class="btn btn-secondary" data-ic-act="cancel-adj">إلغاء</button>'
          + '</div></form></div>';
      }
    }

    var editHtml = '';
    if (state.showEdit) {
      var pkg = (window.novaUnits && typeof window.novaUnits.getPackaging === 'function')
        ? (window.novaUnits.getPackaging(product) || {})
        : {};
      editHtml = '<div class="nova-ic-sec" id="nova-ic-edit-sec">'
        + '<h3>تعديل بيانات الصنف</h3>'
        + '<form id="nova-ic-edit-form">'
        + '<div class="nova-ic-adj-form">'
        + '<div class="nova-ic-field nova-ic-field-wide"><label for="nova-ic-edit-name">اسم الصنف</label>'
        + '<input id="nova-ic-edit-name" name="name" type="text" maxlength="160" value="' + esc(product.name || '') + '" required /></div>'
        + '<div class="nova-ic-field"><label for="nova-ic-edit-barcode">الباركود</label>'
        + '<input id="nova-ic-edit-barcode" name="barcode" type="text" dir="ltr" maxlength="64" value="' + esc(product.barcode || product.code || '') + '" required /></div>'
        + '<div class="nova-ic-field"><label for="nova-ic-edit-price">السعر (ج.م)</label>'
        + '<input id="nova-ic-edit-price" name="price" type="number" min="0.01" step="0.01" dir="ltr" value="' + esc(product.price != null ? product.price : '') + '" required /></div>'
        + '<div class="nova-ic-field"><label for="nova-ic-edit-pack">العبوة</label>'
        + '<input id="nova-ic-edit-pack" name="pack" type="text" maxlength="80" value="' + esc(product.pack || product.form || '') + '" placeholder="مثال: 30 قرص" /></div>'
        + '<div class="nova-ic-field"><label for="nova-ic-edit-cat">التصنيف</label>'
        + '<input id="nova-ic-edit-cat" name="category" type="text" maxlength="80" value="' + esc(product.category || '') + '" placeholder="مثال: مسكنات" /></div>'
        + '<div class="nova-ic-field"><label for="nova-ic-edit-shelf">مكان الرف</label>'
        + '<input id="nova-ic-edit-shelf" name="shelf" type="text" maxlength="30" value="' + esc(icShelf(product)) + '" placeholder="مثال: رف A2" /></div>'
        + '<div class="nova-ic-field"><label for="nova-ic-edit-alt">باركود إضافي</label>'
        + '<input id="nova-ic-edit-alt" name="alt" type="text" dir="ltr" maxlength="64" inputmode="numeric" value="" placeholder="' + esc(icAlts(product).length ? 'الحالي: ' + icAlts(product).join('، ') : 'اكتب باركود تاني لنفس الصنف') + '" /></div>'
        + '<div class="nova-ic-field"><label for="nova-ic-edit-strips">شرائط في العلبة</label>'
        + '<input id="nova-ic-edit-strips" name="stripsPerBox" type="number" min="1" step="1" dir="ltr" value="' + esc(pkg.stripsPerBox != null ? pkg.stripsPerBox : '') + '" placeholder="مثال: 3" /></div>'
        + '<div class="nova-ic-field"><label for="nova-ic-edit-tabs">وحدات في الشريط</label>'
        + '<input id="nova-ic-edit-tabs" name="unitsPerStrip" type="number" min="1" step="1" dir="ltr" value="' + esc(pkg.unitsPerStrip != null ? pkg.unitsPerStrip : '') + '" placeholder="مثال: 10" /></div>'
        + '</div>'
        + '<div class="nova-ic-adj-btns">'
        + '<button type="submit" class="btn btn-primary" id="nova-ic-edit-submit">حفظ التعديلات</button>'
        + '<button type="button" class="btn btn-secondary" data-ic-act="cancel-edit">إلغاء</button>'
        + '</div></form></div>';
    }

    var expHtml = '';
    if (state.expEdit) {
      var ee = state.expEdit, mv = /^(\d{4}-\d{2})/.exec(String(ee.expiry || ''));
      expHtml = '<div class="nova-ic-sec" id="nova-ic-exp-sec"><h3>تعديل صلاحية التشغيلة ' + esc(fmtLotLabel(ee.lot)) + ' (الحالية ' + esc(fmtExpiry(ee.expiry)) + ')</h3>'
        + '<form id="nova-ic-exp-form" novalidate><div class="nova-ic-adj-form">'
        + '<div class="nova-ic-field"><label for="nova-ic-exp-new">الصلاحية الجديدة (شهر / سنة)</label><input id="nova-ic-exp-new" type="month" dir="ltr" value="' + esc(mv ? mv[1] : '') + '" required /></div>'
        + '<div class="nova-ic-field nova-ic-field-wide"><label for="nova-ic-exp-why">السبب (لازم يتكتب)</label><input id="nova-ic-exp-why" type="text" maxlength="120" autocomplete="off" placeholder="مثال: التاريخ اتقرا غلط من العلبة" /></div>'
        + '</div><div class="nova-ic-adj-btns"><button type="submit" class="btn btn-primary" id="nova-ic-exp-submit">حفظ الصلاحية</button><button type="button" class="btn btn-secondary" data-ic-act="cancel-exp">إلغاء</button></div></form></div>';
    }

    var dlg = state.dialog;
    dlg.innerHTML = ''
      + '<div class="nova-ic-head">'
      + '  <div>'
      + '    <h2 class="nova-ic-title" id="nova-ic-title">' + esc(product.name || 'كارت الصنف') + '</h2>'
      + '    <div class="nova-ic-meta">'
      + '      <span>الباركود: <strong dir="ltr">' + esc(product.barcode || product.code || '—') + '</strong></span>'
      + '      <span>السعر: <strong dir="ltr">' + esc(fmtCost(product.price || 0)) + '</strong></span>'
      + '      <span>' + (lots.length ? 'القابل للبيع' : 'الرصيد الحالي') + ': <strong dir="ltr" data-ic-onhand>' + (stockUnk ? 'غير معروف' : esc(fmtQty(sellable))) + '</strong>' + (notSale ? '<span class="nova-ic-notsale" data-ic-notsale>' + esc(notSale) + '</span>' : '') + '</span>'
      + '      <span>عدد التشغيلات: <strong dir="ltr">' + String(lots.length) + '</strong></span>'
      + '    </div>'
      + '  </div>'
      + '  <button type="button" class="nova-ic-close" aria-label="إغلاق" data-ic-act="close">&times;</button>'
      + '</div>'
      + '<div class="nova-ic-body">'
      + bannerHtml
      + editHtml
      + expHtml
      + adjHtml
      + '  <div class="nova-ic-sec"><h3>التشغيلات</h3>' + lotsHtml + '</div>'
      + '  <div class="nova-ic-sec"><h3>حركة الصنف</h3>' + tlHtml + checkHtml + '</div>'
      + '</div>'
      + '<div class="nova-ic-foot">'
      + '  <div class="nova-ic-actions">'
      + '    <button type="button" class="btn btn-primary" data-ic-act="open-adj">تسوية (تالف / استخدام داخلي)</button>'
      + '    <button type="button" class="btn btn-secondary" data-ic-act="open-edit">تعديل الصنف</button>'
      + '    <button type="button" class="btn btn-secondary" data-ic-act="print">طباعة الكارت</button>'
      + '    <button type="button" class="btn btn-secondary" data-ic-act="archive">أرشفة الصنف</button>'
      + '  </div>'
      + '  <button type="button" class="btn btn-secondary" data-ic-act="close">إغلاق</button>'
      + '</div>';

    bindDialogEvents(state);
    if (!dlg.contains(document.activeElement)) {
      var target = dlg.querySelector('.nova-ic-banner') ? dlg.querySelector('[data-ic-act="open-adj"]') : null;
      var first = target || getFocusable(dlg)[0];
      if (first) { try { first.focus(); } catch (e) {} }
    }
  }

  function bindDialogEvents(state) {
    var dlg = state.dialog;

    var closeBtns = dlg.querySelectorAll('[data-ic-act="close"]');
    for (var i = 0; i < closeBtns.length; i++) {
      closeBtns[i].addEventListener('click', closeDialog);
    }

    var printBtn = dlg.querySelector('[data-ic-act="print"]');
    if (printBtn) {
      printBtn.addEventListener('click', function () {
        printItemCard(state.product, state.lots, state.timeline, state.totalOnHand);
      });
    }

    var openAdjBtn = dlg.querySelector('[data-ic-act="open-adj"]');
    if (openAdjBtn) {
      openAdjBtn.addEventListener('click', function () {
        if (!hasAdjustPermission()) {
          state.banner = { type: 'err', text: 'محتاج صلاحية تعديل المخزون' };
          renderDialogContent(state);
          return;
        }
        state.showEdit = false;
        state.showAdjust = true;
        state.banner = null;
        if (!state.attemptId) state.attemptId = makeAttemptId();
        renderDialogContent(state);
        var qtyInput = dlg.querySelector('#nova-ic-qty');
        if (qtyInput) qtyInput.focus();
      });
    }

    var cancelAdjBtn = dlg.querySelector('[data-ic-act="cancel-adj"]');
    if (cancelAdjBtn) {
      cancelAdjBtn.addEventListener('click', function () {
        state.showAdjust = false;
        state.banner = null;
        renderDialogContent(state);
      });
    }

    var openEditBtn = dlg.querySelector('[data-ic-act="open-edit"]');
    if (openEditBtn) {
      openEditBtn.addEventListener('click', function () {
        var api = window.novaCatalogApi;
        if (api && typeof api.canEdit === 'function' && !api.canEdit()) {
          state.banner = { type: 'err', text: 'تعديل الأصناف للمدير أو المالك فقط.' };
          renderDialogContent(state);
          return;
        }
        state.showAdjust = false;
        state.showEdit = true;
        state.banner = null;
        renderDialogContent(state);
        var nmInput = dlg.querySelector('#nova-ic-edit-name');
        if (nmInput) nmInput.focus();
      });
    }

    var cancelEditBtn = dlg.querySelector('[data-ic-act="cancel-edit"]');
    if (cancelEditBtn) {
      cancelEditBtn.addEventListener('click', function () {
        state.showEdit = false;
        state.banner = null;
        renderDialogContent(state);
      });
    }

    var rlBtns = dlg.querySelectorAll('[data-ic-rlist]');
    for (var rl = 0; rl < rlBtns.length; rl++) rlBtns[rl].addEventListener('click', function () { var lc = this.getAttribute('data-ic-rlist'); if (KX() && KX().door) KX().door('reports').then(function (ok) { if (ok) { state.rlist = lc; renderDialogContent(state); } }); });
    var showCostBtn = dlg.querySelector('[data-ic-act="show-cost"]');
    if (showCostBtn) showCostBtn.addEventListener('click', function () { if (KX() && KX().door) KX().door('reports').then(function (ok) { if (ok) renderDialogContent(state); }); });
    var hideCostBtn = dlg.querySelector('[data-ic-act="hide-cost"]');
    if (hideCostBtn) hideCostBtn.addEventListener('click', function () { try { KX().lock('reports'); } catch (e) {} renderDialogContent(state); });
    var expBtns = dlg.querySelectorAll('[data-ic-exp]');
    for (var eb = 0; eb < expBtns.length; eb++) {
      expBtns[eb].addEventListener('click', function () {
        if (!hasAdjustPermission()) { state.banner = { type: 'err', text: 'محتاج صلاحية تعديل المخزون' }; renderDialogContent(state); return; }
        state.showEdit = false; state.showAdjust = false; state.banner = null;
        state.expEdit = { lot: this.getAttribute('data-ic-exp') || '', expiry: this.getAttribute('data-ic-exp-v') || '' };
        renderDialogContent(state);
        var ni = dlg.querySelector('#nova-ic-exp-new'); if (ni) ni.focus();
      });
    }
    var cancelExp = dlg.querySelector('[data-ic-act="cancel-exp"]');
    if (cancelExp) cancelExp.addEventListener('click', function () { state.expEdit = null; state.banner = null; renderDialogContent(state); });
    var expForm = dlg.querySelector('#nova-ic-exp-form');
    if (expForm) expForm.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var ee = state.expEdit; if (!ee) return;
      var nvm = String((dlg.querySelector('#nova-ic-exp-new') || {}).value || '').trim(), why = String((dlg.querySelector('#nova-ic-exp-why') || {}).value || '').trim();
      var bad = '';
      if (!/^\d{4}-\d{2}$/.test(nvm)) bad = 'اختار شهر وسنة الصلاحية الجديدة.';
      else if (why.length < 3) bad = 'اكتب سبب التعديل (3 حروف على الأقل).';
      else if (nvm === String(ee.expiry).slice(0, 7)) bad = 'الصلاحية الجديدة هي نفس الحالية.';
      if (bad) { state.banner = { type: 'err', text: bad }; renderDialogContent(state); var r2 = dlg.querySelector('#nova-ic-exp-new'); if (r2) { r2.value = nvm; } var w2 = dlg.querySelector('#nova-ic-exp-why'); if (w2) { w2.value = why; w2.focus(); } return; }
      if (!KX() || !KX().act) { state.banner = { type: 'err', text: 'تعديل الصلاحية محتاج اعتماد المخزون وهو مش متاح دلوقتي.' }; renderDialogContent(state); return; }
      KX().act({ noWhy: true }).then(function (r) {
        if (!r) return;
        var ne = /^\d{4}-\d{2}-\d{2}$/.test(String(ee.expiry)) ? nvm + '-' + ('0' + new Date(Number(nvm.slice(0, 4)), Number(nvm.slice(5, 7)), 0).getDate()).slice(-2) : nvm;
        if (setLotExpiry(state.key, ee.lot, ee.expiry, ne)) {
          try { KX().ev('lotexp', { item: state.product.name || '', key: state.key, field: 'صلاحية التشغيلة ' + ee.lot, from: fmtExpiry(ee.expiry), to: fmtExpiry(ne), why: why }); } catch (eE) {}
          state.expEdit = null; state.banner = { type: 'ok', text: 'اتعدلت صلاحية التشغيلة ' + ee.lot + ' وتسجلت في حركة الصنف وسجل المخزون.' };
        } else state.banner = { type: 'err', text: 'تعذر تعديل الصلاحية (فيه عملية مخزون مفتوحة أو التشغيلة اتغيرت).' };
        renderDialogContent(state);
      });
    });
    var archBtn = dlg.querySelector('[data-ic-act="archive"]');
    if (archBtn) archBtn.addEventListener('click', function () {
      if (!KX() || !KX().act) { state.banner = { type: 'err', text: 'الأرشفة محتاجة اعتماد المخزون وهو مش متاح دلوقتي.' }; renderDialogContent(state); return; }
      var nm = state.product.name || '', bal = Math.round(totalOnHandOf(state) * 100) / 100;
      KX().act({ title: 'أرشفة الصنف', msg: nm + '\nمش هيتباع ومش هيظهر في بحث البيع ولا قايمة المخزون، وحركته وسجله بيفضلوا محفوظين.\nرصيده الحالي (' + fmtQty(bal) + ') بيفضل مسجل ومش بيتحسب للبيع. يرجع من قايمة «مؤرشف» باعتماد وسبب.', label: 'سبب الأرشفة (لازم يتكتب)', presets: ['صنف تجربة', 'صنف مكرر', 'وقف التعامل مع الصنف'], ok: 'أرشفة' }).then(function (r) {
        if (!r) return;
        var k63 = KX(), p0 = state.product;
        if (k63.archive(p0, state.key, r.why)) { closeDialog(); try { k63.toast('اتأرشف الصنف: ' + nm + ' — يرجع من قايمة «مؤرشف» باعتماد.'); } catch (e) {} }
        else { state.banner = { type: 'err', text: 'تعذرت الأرشفة (الصنف متأرشف قبل كده أو التخزين ممتلئ).' }; renderDialogContent(state); }
      });
    });

    var recallBtns = dlg.querySelectorAll('[data-ic-recall]');
    for (var rb = 0; rb < recallBtns.length; rb++) {
      recallBtns[rb].addEventListener('click', function () {
        if (!hasAdjustPermission()) {
          state.banner = { type: 'err', text: 'محتاج صلاحية تعديل المخزون' };
          renderDialogContent(state);
          return;
        }
        var lotCode = this.getAttribute('data-ic-recall') || '';
        if (!window.novaStock || typeof window.novaStock.recallLot !== 'function') return;
        if (!KX() || !KX().act) { state.banner = { type: 'err', text: 'سحب التشغيلة محتاج اعتماد المخزون والسبب وهو مش متاح دلوقتي.' }; renderDialogContent(state); return; }
        KX().act({ title: 'سبب سحب التشغيلة ' + lotCode, msg: 'السحب بيمنع بيع التشغيلة فورًا، وبيتسجل في حركة الصنف وسجل المخزون. تقدر تلغيه بعدين باعتماد وسبب.', presets: ['سحب من الشركة', 'عيب تصنيع', 'اشتباه تلف'] }).then(function (r63) {
        if (!r63) return; var why = r63.why;
        try { KX().allowRecall(why); } catch (eAr) {}
        var res = window.novaStock.recallLot(state.key, lotCode, why);
        if (!res || !res.ok) {
          state.banner = { type: 'err', text: 'تعذر سحب التشغيلة ' + lotCode + '.' };
        } else if ((res.customers && res.customers.length) || (res.unreachable && res.unreachable.noPhone)) {
          var nCust = (res.customers ? res.customers.length : 0) + ((res.unreachable && res.unreachable.noPhone) || 0);
          state.banner = { type: 'ok', text: 'تم سحب التشغيلة ' + lotCode + ' — ' + nCust + ' عميل اشتروا من التشغيلة دي. الأسماء والموبايلات في «قايمة الاستدعاء» بعد اعتماد الحسابات.' };
        } else if (res.unreachable && res.unreachable.walkIn) {
          state.banner = { type: 'ok', text: 'تم سحب التشغيلة ' + lotCode + ' — فيه مبيعات منها بدون اسم عميل (' + res.unreachable.walkIn + ').' };
        } else {
          state.banner = { type: 'ok', text: 'تم سحب التشغيلة ' + lotCode + ' — مفيش مبيعات متسجلة منها.' };
        }

        try { if (res && res.ok) KX().ev('recall', { item: state.product.name || '', key: state.key, chg: 'تشغيلة ' + lotCode + ': من «متاحة للبيع» إلى «مسحوبة — ممنوع بيعها»', why: why }); } catch (eR) {}
        renderDialogContent(state);
        });
      });
    }

    var unrecallBtns = dlg.querySelectorAll('[data-ic-unrecall]');
    for (var ub = 0; ub < unrecallBtns.length; ub++) {
      unrecallBtns[ub].addEventListener('click', function () {
        if (!hasAdjustPermission()) {
          state.banner = { type: 'err', text: 'محتاج صلاحية تعديل المخزون' };
          renderDialogContent(state);
          return;
        }
        var lotCode = this.getAttribute('data-ic-unrecall') || '';
        if (!window.novaStock || typeof window.novaStock.unrecallLot !== 'function') return;
        if (!KX() || !KX().act) { state.banner = { type: 'err', text: 'إلغاء السحب محتاج اعتماد المخزون والسبب وهو مش متاح دلوقتي.' }; renderDialogContent(state); return; }
        KX().act({ title: 'سبب إلغاء سحب التشغيلة ' + lotCode, msg: 'التشغيلة هترجع للبيع. بيتسجل مين اعتمد وليه.', presets: ['السحب كان بالغلط', 'الشركة سمحت بالبيع'] }).then(function (r63) {
        if (!r63) return;
        try { KX().allowRecall(r63.why); } catch (eAu) {}
        var res = window.novaStock.unrecallLot(state.key, lotCode);
        state.banner = res && res.ok
          ? { type: 'ok', text: 'تم إلغاء سحب التشغيلة ' + lotCode + '.' }
          : { type: 'err', text: 'تعذر إلغاء سحب التشغيلة.' };
        try { if (res && res.ok) KX().ev('unrecall', { item: state.product.name || '', key: state.key, chg: 'تشغيلة ' + lotCode + ': من «مسحوبة — ممنوع بيعها» إلى «متاحة للبيع»', why: r63.why }); } catch (eU) {}
        renderDialogContent(state);
        });
      });
    }

    var editForm = dlg.querySelector('#nova-ic-edit-form');
    if (editForm) {
      editForm.addEventListener('submit', function (ev) {
        ev.preventDefault();
        var api = window.novaCatalogApi;
        if (!api || typeof api.updateItem !== 'function') {
          state.banner = { type: 'err', text: 'تعديل الأصناف غير متاح حاليًا.' };
          renderDialogContent(state);
          return;
        }
        var getV = function (sel) { var el = dlg.querySelector(sel); return el ? el.value : ''; };
        var stripsRaw = getV('#nova-ic-edit-strips').trim();
        var tabsRaw = getV('#nova-ic-edit-tabs').trim();
        var pkgPayload = null;
        if (stripsRaw !== '' || tabsRaw !== '') {
          var spb = stripsRaw === '' ? NaN : Number(stripsRaw);
          var ups = tabsRaw === '' ? null : Number(tabsRaw);
          if (!Number.isInteger(spb) || spb < 1 || (ups !== null && (!Number.isInteger(ups) || ups < 1))) {
            state.banner = { type: 'err', text: 'الشرائط في العلبة والوحدات في الشريط لازم يكونوا أرقام صحيحة أكبر من صفر (والشرائط مطلوبة لو اتحددت الوحدات).' };
            renderDialogContent(state);
            return;
          }
          pkgPayload = ups ? { stripsPerBox: spb, unitsPerStrip: ups } : { stripsPerBox: spb };
        }
        var nv63 = { name: getV('#nova-ic-edit-name'), barcode: getV('#nova-ic-edit-barcode'), price: getV('#nova-ic-edit-price'), pack: getV('#nova-ic-edit-pack'), category: getV('#nova-ic-edit-cat') };
        var old63 = state.product || {}, chs = [];
        var shelfNew = getV('#nova-ic-edit-shelf').trim(), shelfOld = icShelf(old63), altNew = getV('#nova-ic-edit-alt').replace(/\D/g, '');
        if (altNew) { var clash = icClash(altNew, old63) || (icAlts(old63).indexOf(altNew) >= 0 ? (old63.name || altNew) : '') || ((window.novaAltBarcodes && window.novaAltBarcodes.lookup && window.novaAltBarcodes.lookup(altNew) != null) ? 'صنف تاني' : ''); if (clash) { state.banner = { type: 'err', text: 'الباركود الإضافي ' + altNew + ' مستخدم بالفعل لصنف «' + clash + '» — اكتب باركود تاني.' }; renderDialogContent(state); return; } }
        [['name', 'الاسم', 'iedit'], ['barcode', 'الباركود', 'iedit'], ['price', 'السعر', 'price'], ['pack', 'العبوة', 'iedit'], ['category', 'التصنيف', 'iedit']].forEach(function (f) {
          var a63 = f[0] === 'price' ? (Number(old63.price) || 0).toFixed(2) : String(old63[f[0]] == null ? '' : old63[f[0]]).trim();
          var b63 = f[0] === 'price' ? (Number(nv63.price) || 0).toFixed(2) : String(nv63[f[0]] == null ? '' : nv63[f[0]]).trim();
          if (a63 !== b63) chs.push({ k: f[2], l: f[1], a: a63, b: b63 });
        });
        if (shelfNew !== shelfOld) chs.push({ k: 'iedit', l: 'مكان الرف', a: shelfOld, b: shelfNew });
        if (altNew) chs.push({ k: 'iedit', l: 'باركود إضافي', a: '', b: altNew });
        var go = function (why, fresh63) {
        try { KX().allowEdit(why, fresh63); } catch (eAl) {}
        var res = api.updateItem(state.product.id || state.key, nv63);
        if (!res || !res.ok) {
          state.banner = { type: 'err', text: (res && res.message) || 'تعذر حفظ التعديلات.' };
          renderDialogContent(state);
          return;
        }
        state.product = res.item || state.product;
        state.key = keyOf(state.product) || state.key;
        if (window.novaUnits && typeof window.novaUnits.setPackaging === 'function') {
          var hadPkg = typeof window.novaUnits.getPackaging === 'function' && window.novaUnits.getPackaging(state.product);
          if (pkgPayload || hadPkg) {
            var pRes = window.novaUnits.setPackaging(state.product, pkgPayload);
            if (!pRes || !pRes.ok) {
              state.banner = { type: 'err', text: 'اتحفظت البيانات لكن تعذر حفظ تفصيلة الشرائط والوحدات.' };
              renderDialogContent(state);
              return;
            }
          }
        }
        try { if (shelfNew !== shelfOld && window.novaItemLimits) { var lm = window.novaItemLimits.get(state.key) || {}; window.novaItemLimits.set(state.key, { min: lm.min, max: lm.max, shelf: shelfNew }); } } catch (eSh) { /* the shelf is kept as it was */ }
        if (altNew && window.novaAltBarcodes) { var ar = window.novaAltBarcodes.add(String(state.product.id || state.product.barcode), altNew); if (!ar || !ar.ok) { state.banner = { type: 'err', text: 'اتحفظت البيانات لكن الباركود الإضافي اترفض (مستخدم لصنف تاني).' }; renderDialogContent(state); return; } }
        state.showEdit = false;
        state.banner = { type: 'ok', text: 'تم حفظ تعديلات الصنف' + (chs.length ? ' وتسجل في حركة الصنف وسجل المخزون' : '') };
        renderDialogContent(state);
        };
        if (!chs.length) { go(''); return; }
        if (!KX() || !KX().act) { state.banner = { type: 'err', text: 'تعديل البيانات محتاج اعتماد المخزون والسبب وهو مش متاح دلوقتي.' }; renderDialogContent(state); return; }
        KX().act({ title: 'سبب تعديل بيانات الصنف', msg: chs.map(function (c) { return c.l + ': من «' + (c.a || '—') + '» إلى «' + (c.b || '—') + '»'; }).join('\n'), label: 'سبب التعديل (لازم يتكتب)', presets: ['تصحيح خطأ إدخال', 'تغيير سعر المورد', 'تغيير تسعيرة', 'باركود جديد على العلبة'] }).then(function (r) {
          if (!r) return;
          var pcc = chs.filter(function (c) { return c.k === 'price'; })[0];
          if (!pcc) { go(r.why); return; }
          if (!KX().fresh) { state.banner = { type: 'err', text: 'تغيير سعر البيع محتاج اعتماد طازج وهو مش متاح دلوقتي. السعر ما اتغيرش.' }; renderDialogContent(state); return; }
          KX().fresh({ scope: 'products', title: 'اعتماد طازج لتغيير سعر البيع', msg: (state.product.name || '') + '\nسعر البيع: من ' + pcc.a + ' إلى ' + pcc.b + ' ج.م\nالسبب: ' + r.why }).then(function (fa) {
            if (!fa) { state.banner = { type: 'err', text: 'تغيير السعر ما اتمّش: الاعتماد الطازج اتلغى أو اسم المعتمد هو اسم الكاشير. مفيش حاجة اتغيّرت.' }; renderDialogContent(state); return; }
            go(r.why, true);
          });
        });
      });
    }

    var lotSel = dlg.querySelector('#nova-ic-lot');
    var qtyInputEl = dlg.querySelector('#nova-ic-qty');
    var availLots = state.lots;
    var dirSel = dlg.querySelector('#nova-ic-dir');
    if (dirSel) {
      dirSel.addEventListener('change', function () {
        var rs = dlg.querySelector('#nova-ic-reason'), first = null;
        for (var o = 0; o < rs.options.length; o++) { var on = rs.options[o].getAttribute('data-dir') === dirSel.value; rs.options[o].hidden = rs.options[o].disabled = !on; if (on && !first) first = rs.options[o]; }
        if (first) rs.value = first.value;
      });
    }

    var nlForm = dlg.querySelector('#nova-ic-nl-form');
    if (nlForm) {
      nlForm.addEventListener('submit', function (ev) {
        ev.preventDefault();
        if (state.saving) return;
        var gv = function (sel) { var el = dlg.querySelector(sel); return el ? String(el.value || '').trim() : ''; };
        var nq = Math.round(Number(gv('#nova-ic-nl-qty')) * 10000) / 10000;
        if (!isFinite(nq) || nq <= 0) { state.banner = { type: 'err', text: 'اكتب الرصيد الفعلي: رقم أكبر من صفر.' }; renderDialogContent(state); return; }
        var em = gv('#nova-ic-nl-exp'), ex = '9999-12-31';
        if (em) { if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(em)) { state.banner = { type: 'err', text: 'الصلاحية شهر وسنة صحيحين.' }; renderDialogContent(state); return; } ex = em + '-' + ('0' + new Date(Number(em.slice(0, 4)), Number(em.slice(5, 7)), 0).getDate()).slice(-2); }
        var lotNm = gv('#nova-ic-nl-lot') || 'رصيد أول المدة';
        state.saving = true;
        saveAdjustment({ id: state.attemptId, reason: gv('#nova-ic-nl-reason') || IN_REASONS[0], note: gv('#nova-ic-nl-note'), prevLabel: (Number.isFinite(catalogStockNL(state)) ? fmtQty(catalogStockNL(state)) : 'غير معروف'), lines: [{ key: state.key, code: String(state.product.barcode || state.product.code || state.key), name: String(state.product.name || ''), lot: lotNm, expiry: ex, qty: nq, dir: 'in', cost: 0 }] }).then(function () {
          state.saving = false; state.showAdjust = false; state.attemptId = makeAttemptId();
          state.banner = { type: 'ok', text: 'اتسجل الرصيد في تشغيلة جديدة' };
          renderDialogContent(state);
        }, function (err) {
          state.saving = false; state.banner = { type: 'err', text: (err && err.message) ? err.message : 'حصلت مشكلة أثناء حفظ الرصيد.' }; renderDialogContent(state);
        });
      });
    }

    var form = dlg.querySelector('#nova-ic-adj-form');
    if (form) {
      form.addEventListener('submit', function (ev) {
        ev.preventDefault();
        if (state.saving) return;

        var lotIdx = Number(lotSel ? lotSel.value : 0) || 0;
        var chosen = availLots[lotIdx];
        if (!chosen) {
          state.banner = { type: 'err', text: 'اختار تشغيلة صالحة.' };
          renderDialogContent(state);
          return;
        }

        var qtyVal = Math.round(Number(qtyInputEl ? qtyInputEl.value : 0) * 10000) / 10000;
        var dirVal = dirSel && dirSel.value === 'in' ? 'in' : 'out';
        var maxAvail = dirVal === 'in' ? 1e9 : Math.round(toNumber(chosen.onHand, 0) * 10000) / 10000;
        if (!isFinite(qtyVal) || qtyVal <= 0 || qtyVal > maxAvail + 1e-6) {
          state.banner = { type: 'err', text: 'الكمية لازم تكون رقم أكبر من صفر وبحد أقصى ' + fmtQty(maxAvail) + '.' };
          renderDialogContent(state);
          return;
        }
        if (qtyVal > maxAvail) qtyVal = maxAvail;

        var reasonEl = dlg.querySelector('#nova-ic-reason');
        var noteEl = dlg.querySelector('#nova-ic-note');
        var reasonVal = reasonEl ? reasonEl.value : ADJUST_REASONS[0];
        var noteVal = noteEl ? noteEl.value.trim().slice(0, 200) : '';

        var submitBtn = dlg.querySelector('#nova-ic-adj-submit');
        if (submitBtn) submitBtn.disabled = true;
        state.saving = true;

        var lineObj = {
          key: state.key,
          code: String(state.product.barcode || state.product.code || state.key),
          name: String(state.product.name || ''),
          lot: chosen.lot,
          expiry: chosen.expiry,
          qty: qtyVal,
          dir: dirVal,
          cost: toNumber(chosen.cost, 0)
        };

        saveAdjustment({
          id: state.attemptId,
          reason: reasonVal,
          note: noteVal,
          lines: [lineObj]
        }).then(function () {
          state.saving = false;
          state.showAdjust = false;
          state.attemptId = makeAttemptId();
          state.banner = { type: 'ok', text: 'اتسجلت التسوية' };
          renderDialogContent(state);
        }, function (err) {
          state.saving = false;
          state.banner = { type: 'err', text: (err && err.message) ? err.message : 'حصلت مشكلة أثناء حفظ التسوية.' };
          renderDialogContent(state);
        });
      });
    }
  }

  function openDialogForProduct(product) {
    if (!product) return;
    ensureStyles();
    if (activeState) closeDialog();

    var key = keyOf(product);
    if (!key) return;

    var backdrop = document.createElement('div');
    backdrop.className = 'nova-ic-backdrop';

    var dialog = document.createElement('div');
    dialog.className = 'nova-ic-dialog';
    dialog.setAttribute('role', 'dialog');
    dialog.setAttribute('aria-modal', 'true');
    dialog.setAttribute('aria-labelledby', 'nova-ic-title');

    backdrop.appendChild(dialog);
    document.body.appendChild(backdrop);

    var state = {
      product: product,
      key: key,
      backdrop: backdrop,
      dialog: dialog,
      previousFocus: document.activeElement,
      showAdjust: false,
      showEdit: false,
      saving: false,
      attemptId: makeAttemptId(),
      banner: null,
      lots: [],
      timeline: { rows: [], finalBalance: 0 },
      totalOnHand: 0,
      onKeyDown: null
    };

    state.tick = setInterval(function () { /* R63: the cost column re-locks the moment its approval ends; the clock beside it ticks */
      if (activeState !== state) { clearInterval(state.tick); return; }
      var on = costOk(); if (on !== state.costOn) { renderDialogContent(state); return; }
      var el = state.dialog && state.dialog.querySelector('[data-ic-costleft]'), o = on && KX().scGet && KX().scGet('reports');
      if (el && o) { var t = Math.max(0, Math.ceil((o.exp - Date.now()) / 1000)); el.textContent = Math.floor(t / 60) + ':' + ('0' + (t % 60)).slice(-2); }
    }, 1000);

    state.onKeyDown = function (e) {
      if (!activeState) return;
      if (document.getElementById('nxWhy') || document.getElementById('novaSaleApproval')) return; /* R63: a reason / approval box on top owns the keyboard */
      if (e.key === 'Escape') {
        e.preventDefault();
        closeDialog();
        return;
      }
      if (e.key === 'Tab') {
        var focusables = getFocusable(dialog);
        if (!focusables.length) return;
        var first = focusables[0];
        var last = focusables[focusables.length - 1];
        if (e.shiftKey) {
          if (document.activeElement === first || !dialog.contains(document.activeElement)) {
            e.preventDefault();
            last.focus();
          }
        } else {
          if (document.activeElement === last || !dialog.contains(document.activeElement)) {
            e.preventDefault();
            first.focus();
          }
        }
      }
    };

    backdrop.addEventListener('click', function (e) {
      if (e.target === backdrop) closeDialog();
    });

    document.addEventListener('keydown', state.onKeyDown, true);
    activeState = state;
    renderDialogContent(state);

    var focusables = getFocusable(dialog);
    if (focusables.length) focusables[0].focus();
  }

  /* ---------------- Product Lookup & Delegation ---------------- */

  function findProduct(barcodeOrKey) {
    var q = String(barcodeOrKey || '').trim();
    if (!q) return null;
    try {
      if (window.novaSearch && typeof window.novaSearch.search === 'function') {
        var res = window.novaSearch.search(q, 1);
        if (Array.isArray(res) && res.length) {
          var p = res[0];
          if (String(p.barcode || p.code || '').trim() === q || keyOf(p) === q) {
            return p;
          }
        }
        var wider = window.novaSearch.search(q, 10);
        if (Array.isArray(wider)) {
          for (var i = 0; i < wider.length; i++) {
            var item = wider[i];
            if (String(item.barcode || item.code || '').trim() === q || keyOf(item) === q) {
              return item;
            }
          }
        }
      }
    } catch (e) {}
    return null;
  }

  function isInteractiveTarget(el) {
    if (!el || !el.closest) return false;
    return !!el.closest('button, input, select, textarea, a, [role="button"]');
  }

  function handleRowTrigger(row) {
    if (!row) return;
    var barCell = row.querySelector('td.pc-bar');
    if (!barCell) return;
    var barcode = String(barCell.textContent || '').trim();
    if (!barcode) return;
    var product = findProduct(barcode);
    if (product) openDialogForProduct(product);
  }

  document.addEventListener('click', function (e) {
    if (isInteractiveTarget(e.target)) return;
    var row = e.target && e.target.closest ? e.target.closest('.nova-prod-panel tr.nova-row-focus') : null;
    if (!row) return;
    handleRowTrigger(row);
  });

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    if (isInteractiveTarget(e.target)) return;
    var row = e.target && e.target.closest ? e.target.closest('.nova-prod-panel tr.nova-row-focus') : null;
    if (!row) return;
    e.preventDefault();
    handleRowTrigger(row);
  });

  /* ---------------- Public API ---------------- */

  window.novaItemCard = {
    open: function (barcodeOrKey) {
      var prod = findProduct(barcodeOrKey);
      if (prod) {
        openDialogForProduct(prod);
        return true;
      }
      return false;
    },
    adjust: function (payload) {
      return saveAdjustment(payload || {});
    }
  };
})();