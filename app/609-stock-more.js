/* NOVA Rx — STOCK MORE (R67, lazy). What a pharmacist compares against other systems, added to the stock list WITHOUT touching the layout of the rest:
   one shortage definition for every screen, extra filters (expired / zero / below minimum / stagnant / expiring within 30-60-90 / missing data / no pack), value totals (known items only),
   optional columns (supplier, category, shelf, minimum, last movement), sort by expiry, test items hidden by default (with a switch), page jump, item data (generic name, supplier, maker).
   Hooks in app/130 (window.__nxXF base filter, __nxXQ narrowing filter, __nxXC extra columns, __nxLim page size). Vanilla JS, no template literals. */
(function () {
  'use strict';
  if (window.__nx609) return; window.__nx609 = 1;
  var w = window, d = document;
  function $(id) { return d.getElementById(id); }
  function en() { try { return localStorage.getItem('nova-rx-language') === 'en'; } catch (e) { return false; } }
  function T(a, e) { return en() ? e : a; }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]; }); }
  function J(k, def) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? def : v; } catch (e) { return def; } }
  function K() { return w.__nxK || null; }
  function gn(n) { return Number(n).toLocaleString('en-US'); }
  function m2(n) { return (Math.round(Number(n) * 100) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }); }
  var DAY = 86400000;

  /* ---------- the products and what is known about them ---------- */
  function PR() { return (w.NOVA_DEMO && Array.isArray(w.NOVA_DEMO.products)) ? w.NOVA_DEMO.products : []; }
  function keyOf(p) { try { return w.novaStock && w.novaStock.keyOf ? String(w.novaStock.keyOf(p) || '') : String((p && (p.barcode || p.name)) || ''); } catch (e) { return String((p && p.barcode) || ''); } }
  function stockOf(p) { var n = null; try { n = w.novaStockNow ? w.novaStockNow(p) : p.stock; } catch (e) { n = null; } return n == null || n === '' || !isFinite(Number(n)) ? null : Number(n); }
  function isTest(p) { return !!p && (p.isTest === true || p.test === true); }
  function testish(p) { return isTest(p) || !!(p && w.__nxTestName && w.__nxTestName(p) && w.__nxKept && w.__nxKept(p)); } /* R73: a manually RESTORED test item stays normal in every counter, but the bulk-archive button still counts it and archives it */
  var SHOWKEY = 'nx-show-test', showTest = false; try { showTest = localStorage.getItem(SHOWKEY) === '1'; } catch (e) { showTest = false; }
  function costOn() { try { return !!K() && !K().blind('reports'); } catch (e) { return false; } }

  /* signature of everything the indexes read: they are rebuilt only when it changes */
  var LKS = ['nova-rx-lots-v1', 'nova.stock.ledger', 'nova-rx-sales-v1', 'nova-rx-item-events-v1', 'nova-rx-item-limits-v1', 'nova-rx-item-meta-v1', 'nova-rx-receipts-v1', 'nova-rx-recalls-v1', 'nova-rx-sales-fold-v1', 'nova-rx-returns-v1', 'nova-rx-lot-frac-v1', 'nova-rx-custom-items-v1', 'nova-rx-item-overrides-v1', 'nova-rx-import-todo'];
  function sig() { var s = []; try { LKS.forEach(function (k) { var v = localStorage.getItem(k); s.push(v ? v.length + ':' + v.slice(-24) : '0'); }); } catch (e) { /* storage unavailable */ } s.push(PR().length, (new Date()).toISOString().slice(0, 10)); return s.join('|'); }

  var IDX = null, IDXSIG = '';
  function lotsOf(key) { try { return w.novaStock && w.novaStock.hasLots && w.novaStock.hasLots(key) ? (w.novaStock.lots(key) || []) : []; } catch (e) { return []; } }
  function limitsAll() { return J('nova-rx-item-limits-v1', {}) || {}; }
  function metaAll() { var m = J('nova-rx-item-meta-v1', {}); return m && typeof m === 'object' && !Array.isArray(m) ? m : {}; }
  function iso(s) { var t = Date.parse(s); return isFinite(t) ? t : 0; }
  function build() {
    if (w.__nxTI) w.__nxTI();
    var P = PR(), now = Date.now(), I = { byKey: {}, last: {}, sup: {}, rec: {}, tot: {}, sig: sig() };
    var lim = limitsAll(), meta = metaAll();
    /* last movement per item: ledger, sales, item events, receipts */
    function bump(k, at) { var t = typeof at === 'number' ? at : iso(at); if (k && t && (!I.last[k] || t > I.last[k])) I.last[k] = t; }
    try { (J('nova.stock.ledger', []) || []).forEach(function (r) { if (r) bump(String(r.code || ''), r.at); }); } catch (e) { /* none */ }
    try { (J('nova-rx-sales-v1', []) || []).forEach(function (s) { if (s && s.lines) s.lines.forEach(function (l) { if (l) { bump(String(l.key || l.barcode || l.code || ''), s.at); if (l.barcode && l.key) bump(String(l.barcode), s.at); } }); }); } catch (e) { /* none */ }
    try { (J('nova-rx-item-events-v1', []) || []).forEach(function (r) { if (r) bump(String(r.k || ''), r.at); }); } catch (e) { /* none */ }
    try { (J('nova-rx-lots-v1', []) || []).forEach(function (r) { if (r && r.key && r.at) bump(String(r.key), r.at); }); } catch (e) { /* none */ }
    try { (J('nova-rx-receipts-v1', []) || []).forEach(function (r) { if (!r) return; (r.lines || []).forEach(function (l) { var k = String((l && (l.key || l.code || l.barcode)) || ''); if (!k) return; bump(k, r.at || r.receivedAt || r.date); if (r.supplier) I.sup[k] = String(r.supplier); }); }); } catch (e) { /* none */ }
    /* R69: boxes sold in the last 30 days per item (the weekly-sales figure of the purchase suggestion) */
    I.s30 = {}; try { var c30 = now - 30 * 864e5; (J('nova-rx-sales-v1', []) || []).forEach(function (s) { if (!s || !s.lines || iso(s.at) < c30 || (s.status && s.status !== 'final')) return; s.lines.forEach(function (l) { if (!l) return; var q = Number(l.qty) || 0; if (l.unit === 'strip') q = q / (Number(l.unitFactor) || 1); [String(l.key || ''), String(l.barcode || ''), String(l.code || '')].forEach(function (k, i, a) { if (k && a.indexOf(k) === i) I.s30[k] = (I.s30[k] || 0) + q; }); }); }); } catch (e) { /* none */ }
    var sellV = 0, costV = 0, expV = 0, known = 0, unknown = 0, hzV = {};
    P.forEach(function (p) {
      if (!p || isTest(p)) return;
      var k = keyOf(p), n = stockOf(p), ls = lotsOf(k), r = { n: n, minDays: null, expQty: 0, lots: ls.length, hz: { 30: 0, 60: 0, 90: 0 }, sell: 0, cost: 0 };
      if (n == null) unknown++; else known++;
      ls.forEach(function (l) {
        var oh = Number(l.onHand) || 0; if (oh <= 0) return;
        var pr = Number(l.price) > 0 ? Number(l.price) : Number(p.price) || 0, cs = Number(l.cost) > 0 ? Number(l.cost) : 0, dl = l.unknownExpiry ? null : (isFinite(l.daysLeft) ? Number(l.daysLeft) : null);
        if (cs > 0) r.uc = cs;
        if (l.expired) { r.expQty += oh; }
        else { r.sell += oh * pr; r.cost += oh * cs; }
        if (dl != null && (r.minDays == null || dl < r.minDays)) r.minDays = dl;
        if (dl != null) [30, 60, 90].forEach(function (h) { if (dl <= h) r.hz[h] += oh * pr; });
      });
      if (n != null) { sellV += c2(r.sell); costV += c2(r.cost); }
      I.byKey[k] = r;
    });
    I.tot = { sell: sellV, cost: costV, known: known, unknown: unknown };
    /* shortage = known balance zero, or below the minimum set in «الحدود» (tests never count) */
    var sh = [];
    P.forEach(function (p) {
      if (!p || isTest(p)) return; var k = keyOf(p), n = stockOf(p); if (n == null) return;
      var e = lim[k] || {}, mn = typeof e.min === 'number' ? e.min : null;
      if (n <= 0) sh.push({ p: p, key: k, name: String(p.name || ''), stock: n, min: mn, max: typeof e.max === 'number' ? e.max : null, shelf: e.shelf || '', kind: 'zero' });
      else if (mn != null && n < mn) sh.push({ p: p, key: k, name: String(p.name || ''), stock: n, min: mn, max: typeof e.max === 'number' ? e.max : null, shelf: e.shelf || '', kind: 'under' });
    });
    I.short = sh; I.shortSet = {}; sh.forEach(function (x) { I.shortSet[x.key] = x; });
    I.lim = lim; I.meta = meta; I.now = now; I.todo = {}; try { (J('nova-rx-import-todo', []) || []).forEach(function (k) { I.todo[String(k)] = 1; }); } catch (e) { /* none */ }
    return I;
  }
  function ix() { var s = sig(); if (!IDX || IDXSIG !== s || IDX.showTest !== showTest) { IDX = build(); IDXSIG = s; IDX.showTest = showTest; } return IDX; }

  /* ---------- one shortage definition for every screen ---------- */
  w.novaShort = { list: function () { return ix().short.slice(); }, has: function (p) { return !!ix().shortSet[keyOf(p)]; }, counts: function () { var a = ix().short, z = 0; a.forEach(function (x) { if (x.kind === 'zero') z++; }); return { all: a.length, zero: z, under: a.length - z }; } };
  w.novaIsShort = function (p, n) { try { return !!ix().shortSet[keyOf(p)]; } catch (e) { return false; } };
  (function limitsHook() {
    function go() {
      var L = w.novaItemLimits; if (!L || L.__nx609) return false; L.__nx609 = 1;
      L.reorder = function () {
        var a = ix().short, items = a.map(function (x) {
          /* R69 (Nova): zero sales never suggests above the minimum; with sales the target is the item's maximum (or twice the minimum); the cost is the item's KNOWN cost only — never the selling price */
          var I2 = ix(), mn = x.min != null ? x.min : 1, sd = Math.max(I2.s30[x.key] || 0, I2.s30[String(x.p.barcode || '')] || 0), mx = sd > 0 ? (x.max != null ? x.max : Math.max(mn * 2, 2)) : mn, mc = Number((I2.meta[x.key] || {}).cost) > 0 ? Number(I2.meta[x.key].cost) : ((I2.byKey[x.key] || {}).uc || null);
          return { id: String(x.p.barcode || x.key), code: String(x.p.barcode || x.key), name: x.name, unit: 'pack', stock: x.stock, minStock: mn, idealStock: mx, dailySales: sd / 30, observedDays: 30, sold30: sd, ownLimit: x.min != null, price: null, purchasePrice: mc, kind: x.kind };
        });
        return { at: Date.now(), items: items, tracked: ix().tot.known, out: items.filter(function (i) { return i.kind === 'zero'; }).length, rule: 'zero-or-below-min' };
      };
      L.below = function () { return ix().short.map(function (x) { var need = x.max != null ? x.max - x.stock : (x.min != null ? x.min * 2 - x.stock : 1); return { key: x.key, name: x.name, onHand: x.stock, min: x.min, max: x.max, need: Math.max(0, need), shelf: x.shelf, kind: x.kind }; }).sort(function (a, b) { return a.onHand - b.onHand; }); };
      return true;
    }
    if (!go()) { var t = 0, iv = setInterval(function () { if (go() || ++t > 40) clearInterval(iv); }, 500); }
  })();

  /* ---------- item data kept beside the catalog (generic name, supplier, maker) and applied to the products so search finds them ---------- */
  function applyMeta() {
    var m = metaAll(), P = PR(); if (!P.length) return;
    P.forEach(function (p) { if (!p) return; var e = m[keyOf(p)]; if (e && e.generic != null && String(e.generic).trim()) { if (p.generic !== e.generic) { if (!p.__g0) p.__g0 = [p.generic || '']; p.generic = e.generic; } } if (e && e.mfr) p.mfr = e.mfr; if (e && e.supplier) p.supplierMeta = e.supplier; });
    var al = J('nova-rx-alt-barcodes', []), byK = {}; (Array.isArray(al) ? al : []).forEach(function (a) { if (a && a.code && a.itemKey) (byK[a.itemKey] = byK[a.itemKey] || []).push(String(a.code)); });
    var ak = Object.keys(byK); if (ak.length) P.forEach(function (p) { if (!p) return; var c = byK[String(p.id)] || byK[keyOf(p)]; if (c) { ALTMAP[String(p.id)] = c; var cur = Array.isArray(p.barcodes) ? p.barcodes.map(String) : [], nx = cur.slice(); c.forEach(function (x) { if (nx.indexOf(x) < 0) nx.push(x); }); if (nx.length !== cur.length) { p.barcodes = nx; ALTCH = 1; } } });
  }
  var ALTCH = 0, RSIG = '', ALTMAP = {}, ALTSIG = null;
  var applying = 0;
  function reapply() { if (applying) return; applying = 1; try { applyMeta(); if (w.novaCatalogApi && w.novaCatalogApi.refresh) { w.novaCatalogApi.refresh(); applyMeta(); } if (w.novaSearch && w.novaSearch.rebuild) w.novaSearch.rebuild(); } catch (e) { /* kept */ } finally { applying = 0; } }
  (function wrapAlt() { var t = 0, iv = setInterval(function () { var A = w.novaAltBarcodes; if (A && !A.__nx68) { A.__nx68 = 1; ['add', 'remove'].forEach(function (f) { var o = A[f]; if (typeof o === 'function') A[f] = function () { var r = o.apply(this, arguments); setTimeout(function () { try { if (f === 'remove') PR().forEach(function (p) { if (p && Array.isArray(p.barcodes)) { var ls = J('nova-rx-alt-barcodes', []) || [], k = keyOf(p), mine = ALTMAP[String(p.id)] || []; p.barcodes = p.barcodes.filter(function (b) { return mine.indexOf(String(b)) < 0 || ls.some(function (a) { return a && a.code === String(b) && (a.itemKey === String(p.id) || a.itemKey === k); }); }); } }); reapply(); sched(); } catch (e) { /* kept */ } }, 0); return r; }; }); clearInterval(iv); } if (++t > 60) clearInterval(iv); }, 1000); })();
  w.addEventListener('nova-catalog', function () { if (!applying) { applying = 1; try { applyMeta(); } catch (e) { /* kept */ } applying = 0; } });
  w.novaItemMeta = {
    get: function (p) { return metaAll()[keyOf(p)] || {}; },
    supplierOf: function (p) { var I = ix(), k = keyOf(p), m = metaAll()[k] || {}; return String(m.supplier || I.sup[k] || I.sup[String(p && p.barcode)] || ''); },
    set: function (p, patch) { var m = metaAll(), k = keyOf(p), o = m[k] || {}; Object.keys(patch || {}).forEach(function (f) { o[f] = String(patch[f] == null ? '' : patch[f]).trim(); }); m[k] = o; try { localStorage.setItem('nova-rx-item-meta-v1', JSON.stringify(m)); } catch (e) { return false; } IDX = null; reapply(); sched(); setTimeout(function () { try { if (w.novaSearch && w.novaSearch.rebuild) w.novaSearch.rebuild(); } catch (e) { /* kept */ } }, 400); return true; }
  };

  /* R79 (Nova #4): «سجّل المادة الفعالة» — the ingredient is typed by the user (never guessed), saved only after a manager approves by name, then substitutes work */
  w.__nxRegIng = function (p, done) {
    var K0 = w.__nxK; if (!K0 || !K0.act || !p || $('nxRegIng')) return;
    var ov = d.createElement('div'); ov.id = 'nxRegIng'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', T('سجّل المادة الفعالة', 'Register the active ingredient'));
    ov.style.cssText = 'position:fixed;inset:0;z-index:100000;background:rgba(16,24,40,.45);display:flex;align-items:center;justify-content:center;direction:rtl';
    var bs = 'min-height:44px;min-width:96px;padding:0 18px;border-radius:10px;border:1px solid #b2bcc7;background:#fff;color:#1d1d1f;font:700 15px Cairo,sans-serif;cursor:pointer';
    ov.innerHTML = '<div style="background:#fff;color:#1d1d1f;border-radius:14px;padding:18px 20px;width:min(460px,92vw);font:600 15px Cairo,sans-serif"><h2 style="margin:0 0 4px;font-size:18px">' + T('سجّل المادة الفعالة', 'Register the active ingredient') + '</h2><p style="margin:0 0 10px;color:#344250">' + E(p.name || '') + '</p><input id="nxRegIngIn" list="nxRegIngL" autocomplete="off" aria-label="' + T('المادة الفعالة', 'Active ingredient') + '" placeholder="' + T('اكتب المادة الفعالة (مثال: باراسيتامول)', 'Type the active ingredient') + '" style="width:100%;box-sizing:border-box;min-height:44px;padding:0 12px;border:1px solid #b2bcc7;border-radius:10px;font:600 16px Cairo,sans-serif"><datalist id="nxRegIngL">' + (w.__nxIngList ? w.__nxIngList() : []).map(function (x) { return '<option value="' + E(x) + '">'; }).join('') + '</datalist><div id="nxRegIngEr" role="alert" style="color:#b00020;min-height:22px;margin:6px 0 0;font-size:14px"></div><p style="margin:0 0 12px;color:#566270;font-size:13px">' + T('التسجيل بيتحفظ باعتماد مدير بالاسم وسبب مكتوب.', 'Saved only with a manager approval by name and a written reason.') + '</p><div style="display:flex;gap:10px;justify-content:flex-end"><button type="button" id="nxRegIngNo" style="' + bs + '">' + T('إلغاء', 'Cancel') + '</button><button type="button" id="nxRegIngOk" style="' + bs + ';background:#15803d;border-color:#15803d;color:#fff">' + T('سجّل — باعتماد مدير', 'Register — manager approval') + '</button></div></div>';
    d.body.appendChild(ov); var inp = $('nxRegIngIn'); setTimeout(function () { inp.focus(); }, 30);
    function close() { ov.remove(); d.removeEventListener('keydown', esc, true); }
    function esc(e) { if (e.key === 'Escape') { e.stopPropagation(); close(); } }
    d.addEventListener('keydown', esc, true);
    $('nxRegIngNo').addEventListener('click', close);
    function go() {
      var g = inp.value.trim(); if (g.length < 3 || /^[\d\s.,+\-]+$/.test(g)) { $('nxRegIngEr').textContent = T('اكتب اسم المادة الفعالة (3 حروف على الأقل)', 'Type the ingredient name (3 letters at least)'); inp.focus(); return; }
      close();
      K0.act({ scope: 'products', title: T('تسجيل المادة الفعالة', 'Register the active ingredient'), msg: (p.name || '') + '\n' + T('المادة الفعالة: «' + (p.generic || '—') + '» → «' + g + '»', 'Active ingredient: «' + (p.generic || '—') + '» → «' + g + '»'), label: T('سبب التسجيل (لازم يتكتب)', 'Reason (required)'), presets: ['استكمال بيانات', 'تصحيح بيانات'], ok: T('سجّل', 'Register') }).then(function (r) {
        if (!r) return; w.novaItemMeta.set(p, { generic: g }); try { K0.ev('iedit', { item: p.name, key: keyOf(p), why: r.why, chg: T('الاسم العلمي', 'Scientific name') + ': «' + (p.generic || '—') + '» → «' + g + '»' }); } catch (e) { /* kept */ }
        try { if (K0.toast) K0.toast(T('اتسجّلت المادة الفعالة: ', 'Ingredient registered: ') + g); } catch (e) { /* kept */ } setTimeout(function () { if (done) done(); }, 600);
      });
    }
    $('nxRegIngOk').addEventListener('click', go); inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); go(); } });
  };

  /* ---------- filters ---------- */
  var Q = null, HZ = 60, STALE = 90;
  var QDEF = {
    expired: function (p, I) { var r = I.byKey[keyOf(p)]; return !!r && r.expQty > 0; },
    zero: function (p, I) { var n = I.byKey[keyOf(p)]; return !!n && n.n != null && n.n <= 0; },
    under: function (p, I) { var s = I.shortSet[keyOf(p)]; return !!s && s.kind === 'under'; },
    stale: function (p, I) { var r = I.byKey[keyOf(p)]; if (!r || r.n == null || r.n <= 0) return false; var l = I.last[keyOf(p)] || I.last[String(p.barcode)] || 0; return !l || (I.now - l) > STALE * DAY; },
    hz: function (p, I) { var r = I.byKey[keyOf(p)]; return !!r && r.minDays != null && r.minDays >= 0 && r.minDays <= HZ; },
    miss: function (p) { return incomplete(p); },
    todo: function (p, I) { return todoRank(p, I) >= 0; }, /* R70 (Nova): «استكمال» = every item whose balance / expiry / supplier is really unknown (not only the imported ones) */
    nopack: function (p) { return !String(p.pack || '').trim() && !(p.packaging && p.packaging.stripsPerBox); }
  };
  /* R70: 0 = balance unknown, 1 = balance known but no expiry on its lots, 2 = only the supplier unknown, -1 = complete (the order of the completion list) */
  function todoRank(p, I) { var k = keyOf(p); if (isTest(p)) return -1; var r = I.byKey[k], sup = I.sup[k] || (I.meta[k] && I.meta[k].supplier); if (!r || r.n == null) return 0; if (r.n > 0 && r.minDays == null && r.expQty <= 0) return 1; return sup ? -1 : 2; }
  w.novaTodoRank = function (p) { try { return todoRank(p, ix()); } catch (e) { return -1; } };
  function suspicious(p) {
    var nm = String(p.name || '').replace(/\(.*?\)/g, ' ').trim(); if (!nm) return true;
    if (/^[\d\s.\-]+$/.test(nm)) return true; /* only digits */
    if (/^\d{4,}/.test(nm) || /^[A-Za-z]?\d{6,}/.test(nm)) return true; /* starts with a code */
    var letters = (nm.match(/[\u0600-\u06FFA-Za-z]/g) || []).length; return letters < 3;
  }
  w.__nxSuspicious = suspicious; /* R73: the label search lists the same incomplete items the stock screen counts */
  /* R74 (Nova #1): ONE definition of «incomplete» for the stock chip, the label search and the print warning — an unclear name (empty / only digits / starts with a code) OR a selling price of zero; test items never count */
  function zeroPrice(p) { var r = p.price != null ? p.price : p.salePrice, n = Number(r); return isNaN(n) || !(n > 0); }
  function incomplete(p) { return suspicious(p) || zeroPrice(p); }
  w.__nxIncList = function (kind) { var f = kind === 'name' ? suspicious : kind === 'zero' ? zeroPrice : incomplete; return PR().filter(function (p) { return p && !isTest(p) && f(p); }); };
  w.__nxZeroPrice = zeroPrice;
  w.__nxXF = function (p) { return showTest || !isTest(p); };
  function setQ(k) {
    Q = k === Q ? null : k;
    w.__nxXQ = Q ? function (p) { try { return QDEF[Q](p, ix()); } catch (e) { return false; } } : null;
    w.__nxXO = Q === 'todo' ? function (L) { var I = ix(); return L.map(function (p, i) { return { p: p, i: i, r: todoRank(p, I), l: I.last[keyOf(p)] || I.last[String(p.barcode)] || 0 }; }).sort(function (a, b) { return a.r - b.r || b.l - a.l || a.i - b.i; }).map(function (x) { return x.p; }); } : null; /* R70: priority order — balance, then expiry, then supplier; items that actually sell first */
    if (Q) { var a = d.querySelector('#novaStockChips [data-stock-filter=all]'); if (a && !a.classList.contains('active')) a.click(); } /* the narrowing chip works over «الكل» */
    if (w.__nxLim) w.__nxLim(100);
    rerender();
  }
  function rerender() { var f = $('novaFilter'); try { if (w.__novaProdInc) w.__novaProdInc(f ? f.value : ''); } catch (e) { /* kept */ } sched(); }
  function fullRender() { try { if (w.novaSwitchPage) w.novaSwitchPage('products'); } catch (e) { /* kept */ } sched(); }

  /* ---------- optional columns ---------- */
  var COLS = [['sup', 'المورد', 'Supplier'], ['cat', 'التصنيف', 'Category'], ['shelf', 'الرف', 'Shelf'], ['min', 'الحد الأدنى', 'Minimum'], ['last', 'آخر حركة', 'Last movement']];
  var colsOn = []; try { colsOn = (localStorage.getItem('nx-cols') || '').split(',').filter(function (x) { return COLS.some(function (c) { return c[0] === x; }); }); } catch (e) { colsOn = []; }
  function fmtD(t) { if (!t) return ''; var x = new Date(t); return ('0' + x.getDate()).slice(-2) + '/' + ('0' + (x.getMonth() + 1)).slice(-2) + '/' + x.getFullYear(); }
  function cell(k, p) {
    var I = ix(), key = keyOf(p), v = '';
    if (k === 'sup') v = (I.meta[key] && I.meta[key].supplier) || I.sup[key] || I.sup[String(p.barcode)] || '';
    else if (k === 'cat') v = String(p.category || '');
    else if (k === 'shelf') v = (I.lim[key] && I.lim[key].shelf) || '';
    else if (k === 'min') { var mm = I.lim[key] && I.lim[key].min; v = typeof mm === 'number' ? String(mm) : ''; }
    else if (k === 'last') { var l = I.last[key] || I.last[String(p.barcode)] || 0; v = l ? fmtD(l) : ''; }
    return v ? E(v) : '<span class="nova-muted">—</span>';
  }
  function setCols() {
    w.__nxXC = colsOn.map(function (k) { var c = COLS.filter(function (x) { return x[0] === k; })[0]; return [T(c[1], c[2]), function (p) { return '<td class="pc-x pc-x-' + k + '" data-label="' + E(T(c[1], c[2])) + '">' + cell(k, p) + '</td>'; }]; });
    d.documentElement.classList.toggle('nx-xcols', colsOn.length > 0);
  }

  /* ---------- sort by expiry: the number the page sorts on ---------- */
  function exPass() {
    var I = ix(); if (I.exAt === I.sig) return; I.exAt = I.sig;
    PR().forEach(function (p) { if (!p) return; var r = I.byKey[keyOf(p)]; p.ex = r && r.minDays != null ? r.minDays : 99999; });
  }

  /* ---------- the strip ---------- */
  var CSS = ''
    + '#novaRows tr.nx-sec td{background:#fdecea;color:#8a1c14;font:700 13px/1.3 Cairo,sans-serif;padding:6px 16px;border-top:2px solid #f1b5ae}#novaRows .nx-hid-o{border-color:#d4655a;background:#fdecea;color:#8a1c14}#novaRows .nx-hid{display:inline-block;margin-inline-start:8px;padding:1px 8px;border-radius:999px;border:1px solid #d99a2b;background:#fff4dc;color:#6b4300;font-size:12px;font-weight:700;vertical-align:middle}'
    + '#nxX{order:1;display:flex;flex-wrap:wrap;align-items:center;gap:5px;margin:8px 0 4px;font-size:14px}#nxX [hidden]{display:none!important}'
    + '#nxX .nx-xc{font:inherit;font-weight:600;min-height:34px;padding:0 9px;font-size:13px;border-radius:8px;border:1px solid #dde2e8;background:#fff;color:#111;cursor:pointer;display:inline-flex;align-items:center;gap:5px;white-space:nowrap}'
    + '#nxX .nx-xc b{font-weight:800;font-variant-numeric:tabular-nums}'
    + '#nxX .nx-xc[aria-pressed=true]{background:#e6f3fa;border-color:#0b6ea8;color:#0b4f78}'
    + '#nxX .nx-xc:focus-visible,#nxX select:focus-visible,#nxX input:focus-visible{outline:2px solid #0b6ea8;outline-offset:2px}'
    + '#nxX select{font:inherit;font-weight:700;min-height:28px;border:1px solid #c5ccd4;border-radius:6px;background:#fff;color:#111;padding:0 4px}'
    + 'html.nx-calc #novaStockChips [data-chip-count],html.nx-calc #nxX [data-xn],html.nx-calc #nxK b,html.nx-calc #nxStockKnown b{color:transparent!important;background:#e4e8ee;border-radius:6px;min-width:34px;display:inline-block}html.nx-calc #novaStockChips [data-chip-count]::after{content:"…";color:#4f5b68}'
    + '#nxX .nx-xpanel{order:15;flex:1 1 100%;display:flex;flex-wrap:wrap;align-items:center;gap:5px}#nxX:not(.nx-fo) .nx-xpanel{display:none}#nxX #nxScope{order:20}#nxX #nxK{order:21}#nxFilBtn.on{border-color:#0b6ea8;background:#e6f3fa;color:#0b4f78;font-weight:700}'
    + '#nxK .nx-k1{flex:0 1 auto!important}#nxK{gap:0 22px!important;line-height:1.45!important}#nxScope{line-height:1.4}#nxX{margin:4px 0 2px!important}'
    + '#nxX .nx-xsep{flex:1 1 12px}#nxX .nx-tnote{font-size:14px;font-weight:700;color:#7a3e00;background:#fff4e0;border-radius:8px;padding:4px 10px}'
    + 'html body #novaPageView.nova-inv2 aside.inv-rail:not(#r1):not(#r2):not(#r3):not(#r4):not(#r5):not(#r6):not(#r7):not(#r8):not(#r9):not(#r10):not(#r11):not(#r12):not(#r13):not(#r14){flex-wrap:wrap!important;row-gap:4px!important;column-gap:8px!important;min-height:92px!important;align-content:flex-start}html body #novaPageView.nova-inv2 aside.inv-rail:not(#r1):not(#r2):not(#r3):not(#r4):not(#r5):not(#r6):not(#r7):not(#r8):not(#r9):not(#r10):not(#r11):not(#r12):not(#r13):not(#r14)>.nx-rtool,html body #novaPageView.nova-inv2 aside.inv-rail:not(#r1):not(#r2):not(#r3):not(#r4):not(#r5):not(#r6):not(#r7):not(#r8):not(#r9):not(#r10):not(#r11):not(#r12):not(#r13):not(#r14)>.inv-group{order:30!important}html body #novaPageView.nova-inv2 aside.inv-rail:not(#r1):not(#r2):not(#r3):not(#r4):not(#r5):not(#r6):not(#r7):not(#r8):not(#r9):not(#r10):not(#r11):not(#r12):not(#r13):not(#r14)>.nx-rtool{flex:none!important;display:inline-flex;align-items:center;min-height:44px!important;height:44px;margin:0!important;white-space:nowrap}html body #novaPageView.nova-inv2 aside.inv-rail:not(#r1):not(#r2):not(#r3):not(#r4):not(#r5):not(#r6):not(#r7):not(#r8):not(#r9):not(#r10):not(#r11):not(#r12):not(#r13):not(#r14)>.nx-rtool.nx-xrel{position:relative}html body #novaPageView.nova-inv2 aside.inv-rail:not(#r1):not(#r2):not(#r3):not(#r4):not(#r5):not(#r6):not(#r7):not(#r8):not(#r9):not(#r10):not(#r11):not(#r12):not(#r13):not(#r14)>.nx-rtool[hidden]{display:none!important}html body #novaPageView.nova-inv2 aside.inv-rail:not(#r1):not(#r2):not(#r3):not(#r4):not(#r5):not(#r6):not(#r7):not(#r8):not(#r9):not(#r10):not(#r11):not(#r12):not(#r13):not(#r14)>.nx-xrel>button{min-height:44px;height:44px}html body #novaPageView.nova-inv2 aside.inv-rail:not(#r1):not(#r2):not(#r3):not(#r4):not(#r5):not(#r6):not(#r7):not(#r8):not(#r9):not(#r10):not(#r11):not(#r12):not(#r13):not(#r14)>.inv-group{flex:0 1 auto!important;flex-direction:row!important;gap:10px!important;width:auto!important;margin:0!important}html body #novaPageView.nova-inv2 aside.inv-rail:not(#r1):not(#r2):not(#r3):not(#r4):not(#r5):not(#r6):not(#r7):not(#r8):not(#r9):not(#r10):not(#r11):not(#r12):not(#r13):not(#r14)>.inv-group>.inv-sel{display:flex;flex-direction:row;align-items:center;gap:6px;min-height:44px!important;height:44px!important;margin:0!important}html body #novaPageView.nova-inv2 aside.inv-rail:not(#r1):not(#r2):not(#r3):not(#r4):not(#r5):not(#r6):not(#r7):not(#r8):not(#r9):not(#r10):not(#r11):not(#r12):not(#r13):not(#r14)>.inv-group select{height:44px!important;min-height:44px!important}html body #novaPageView.nova-inv2 aside.inv-rail:not(#r1):not(#r2):not(#r3):not(#r4):not(#r5):not(#r6):not(#r7):not(#r8):not(#r9):not(#r10):not(#r11):not(#r12):not(#r13):not(#r14)>.inv-group .nx-grp{min-height:44px!important;height:44px!important;padding:0 10px!important;position:static!important}html body #novaPageView.nova-inv2 aside.inv-rail:not(#r1):not(#r2):not(#r3):not(#r4):not(#r5):not(#r6):not(#r7):not(#r8):not(#r9):not(#r10):not(#r11):not(#r12):not(#r13):not(#r14){margin:0 auto 2px!important}html body #novaPageView.nova-inv2 aside.inv-rail:not(#r1):not(#r2):not(#r3):not(#r4):not(#r5):not(#r6):not(#r7):not(#r8):not(#r9):not(#r10):not(#r11):not(#r12):not(#r13):not(#r14) [hidden]{display:none!important}'
    + 'html body #nxX:not(#r1):not(#r2){flex-wrap:wrap;gap:0 16px;margin:2px 0 2px!important;align-items:baseline}html body #nxX #nxK:not(#r1){display:contents}html body #nxX #nxK>*{order:21;font-size:13px!important;line-height:1.2!important}html body #nxX #nxScope:not(#r1){order:20;flex:0 0 auto;font-size:13px;line-height:1.2}html body #nxX .nx-kdef{display:none!important}@media(max-width:1500px){html body #novaPageView.nova-inv2 aside.inv-rail:not(#r1):not(#r2):not(#r3):not(#r4):not(#r5):not(#r6):not(#r7):not(#r8):not(#r9):not(#r10):not(#r11):not(#r12):not(#r13):not(#r14):not(#q1):not(#q2):not(#q3):not(#q4):not(#q5):not(#q6):not(#q7):not(#q8):not(#q9):not(#q10):not(#q11):not(#q12):not(#q13):not(#q14):not(#q15):not(#q16):not(#q17):not(#q18):not(#q19):not(#q20)>#nxStockKnown{flex:0 1 146px!important;order:9!important;min-width:134px!important;min-height:44px!important}}html body #nxX #nxK .nx-k1>span{min-height:0!important;height:auto!important;display:inline-flex;align-items:center}html body #nxX #nxK .nx-k1:not(#r1){display:flex!important;flex-wrap:nowrap!important;gap:0 18px!important;width:auto!important;max-width:none!important;white-space:nowrap}html body #nxX #nxCntRem{margin:0!important}'
    + '.nx-xt{font:inherit;font-size:13px;min-height:34px;padding:0 9px;border-radius:8px;border:1px solid #dde2e8;background:#f7f9fb;color:#333;cursor:pointer}'
    + '.nx-xt[aria-expanded=true]{border-color:#0b6ea8}'
    + '.nx-xcm{position:absolute;z-index:30;background:#fff;border:1px solid #c5ccd4;border-radius:10px;box-shadow:0 8px 24px rgba(0,0,0,.14);padding:8px 10px;display:flex;flex-direction:column;gap:6px;min-width:200px}'
    + '.nx-xcm label{display:flex;align-items:center;gap:8px;min-height:32px;cursor:pointer}'
    + '.nx-xrel{position:relative}'
    + '#nxK{flex:1 1 100%;color:#2b3640;font-size:15px;line-height:1.7;display:flex;flex-wrap:wrap;gap:4px 18px}'
    + '#nxK b{color:#111;font-variant-numeric:tabular-nums}'
    + 'html body #novaPageView.nova-inv2 #novaRows td.pc-name:has(>.nx-reg):not(#a0):not(#a1):not(#a2):not(#a3):not(#a4){padding-inline-end:346px!important}#novaRows td.pc-name:has(>.nx-alt-btn) .nova-product-full-name:not(#u0):not(#u1):not(#u2){display:block;white-space:normal!important;overflow-wrap:anywhere}#novaRows td.pc-name:has(>.nx-alt-btn) .nova-product-en-name:not(#u0):not(#u1):not(#u2){display:block;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap!important}#novaRows td.pc-name>.nx-reg:not(#u0):not(#u1):not(#u2){inset-inline-end:176px;z-index:3;min-width:150px;color:#0b4f78;border-color:#0b6ea8;background:#fff}#novaRows td.pc-name>.nx-noing:not(#u0):not(#u1){display:inline-block;width:auto;max-width:230px;margin:2px 0 0;padding:1px 8px;font-size:12px;line-height:20px;min-height:0;border-radius:10px}'
    + 'html body #novaPageView.nova-inv2 #novaRows td.pc-name:has(>.nx-alt-btn):not(#a0):not(#a1):not(#a2):not(#a3):not(#a4){position:relative;padding-inline-end:170px!important}#novaRows td.pc-name:has(>.nx-alt-btn) :not(.nx-alt-btn):not(small){white-space:normal!important;overflow-wrap:anywhere}.nx-alt-btn:disabled{opacity:1}#novaRows td.pc-name>.nx-alt-btn:not(#u0):not(#u1){position:absolute;z-index:3;inset-inline-end:10px;top:5px;transform:none;margin:0;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1.15;min-width:146px;padding:0 8px}.nx-alt-btn small{display:block;font-size:12px;font-weight:600}.nx-alt-btn{display:inline-block;margin-inline-start:8px;min-height:44px;min-width:44px;padding:0 14px;border:1px solid #6f8aa0;border-radius:8px;background:#fff;color:#0b4f78;font:700 13px Cairo,sans-serif;cursor:pointer;white-space:nowrap;vertical-align:middle}.nx-alt-btn:hover{background:#eaf4fa}.nx-alt-btn:disabled,.nx-alt-off{background:#f1f3f5;color:#3d4955;border-style:dashed;cursor:not-allowed}.nx-noing{display:inline-block;margin-inline-start:8px;color:#8a4b00;background:#fff4dc;border:1px solid #e3b25c;border-radius:8px;padding:2px 8px;font-weight:700;font-size:13px}'
    + 'html body #novaPageView .inv-group .inv-sel button.nx-grp:not(#u0):not(#u1){min-height:30px!important;height:30px!important;line-height:1!important;padding:0 10px!important;font-size:13px!important;flex:0 0 auto;margin-inline-start:6px;white-space:nowrap}html body #novaPageView .inv-group:not(#u0){height:auto!important;overflow:visible}html body #novaPageView .inv-group .inv-sel:not(#u0){min-height:42px;height:auto!important}'
    + '.inv-sel .nx-grp{margin-inline-start:8px;min-height:36px;padding:0 12px;border:1px solid #6f8aa0;border-radius:10px;background:#fff;color:#0b4f78;font:700 14px Cairo,sans-serif;cursor:pointer;white-space:nowrap}.inv-sel .nx-grp:hover{background:#eaf4fa}'
    + '#nxK .nx-k1{flex:1 1 100%;display:flex;flex-wrap:nowrap;gap:4px 26px;white-space:nowrap;font-size:16px;font-weight:600;color:#1d2630;overflow:hidden}#nxK .nx-k1 b{font-size:17px}'
    + '.nx-xcm .nx-xnote{display:block;max-width:230px;margin-top:6px;color:#6b7783;font-size:12px;line-height:1.5;white-space:normal}'
    + '#nxEmpty{margin:6px 0;padding:8px 12px;border-radius:10px;background:#fff7e6;color:#8a5200;font:700 14px Cairo,sans-serif}#nxEmpty .nx-xt{margin-inline-start:8px}'
    + '#nxScope{flex:1 1 100%;font-size:15px;font-weight:700;color:#0b4f78}#nxK .nx-kdef{color:#44505b;font-size:15px}#nxK .nx-crem{color:#2b3640;font-size:15px;font-weight:700}#nxK .nx-crem-late{color:#8a4b00}'
    + 'html body #novaPageView.nova-inv2 #nxPD:not(#z0):not(#z1):not(#z2):not(#z3):not(#z4):not(#z5):not(#z6):not(#z7):not(#z8):not(#z9):not(#z10):not(#z11):not(#z12):not(#z13):not(#z14):not(#z15):not(#z16):not(#z17){display:inline-flex!important;align-items:center;justify-content:center;min-width:32px;min-height:32px;margin:0!important;font:400 20px/1 Cairo,sans-serif!important;color:#0b6ea8!important;cursor:help}'
    + 'html body #nxX #nxK .nx-k1:not(#r1):not(#r2){gap:4px 10px!important}html body #nxX #nxK .nx-k1>span:not(#r1):not(#r2),html body #nxX .nx-koff:not(#r1):not(#r2),html body #nxX .nx-crem:not(#r1):not(#r2){padding-inline-start:10px;border-inline-start:1px solid #aeb8c2}'
    + 'html body #nxX .nx-xsep:not(#r1):not(#r2){display:none!important}html body #nxX:not(#r1):not(#r2){gap:0 10px}'
    + 'html body #nxX .nx-kbasis{display:none!important}#nxK .nx-k1 b,#nxK .nx-koff b{margin:0 3px}#nxK .nx-kc0{font-style:normal;color:#5a6672;margin-inline-start:5px}html body #novaPageView.nova-inv2 aside.inv-rail>#nxKCost.nx-kcost:not(#r1):not(#r2):not(#r3):not(#r4):not(#r5):not(#r6):not(#r7):not(#r8):not(#r9):not(#r10){min-height:44px;padding:0 12px;border:1px solid #b2bcc7;border-radius:10px;background:#fff;color:#0b4f78;font:700 14px Cairo,sans-serif;text-decoration:none;cursor:pointer;order:31}html body #novaPageView.nova-inv2 aside.inv-rail>#nxKCost[hidden]{display:none!important}'
    + '#nxK .nx-kcost{font:inherit;background:none;border:0;color:#0b4f78;text-decoration:underline;cursor:pointer;padding:0}'
    + '#novaRows td.pc-x,#novaRows td.pc-x-last{font-size:13px;color:#33404b;white-space:nowrap}'
    + '.nx-xcols #novaRows td.pc-x-sup,.nx-xcols #novaRows td.pc-x-cat,.nx-xcols #novaRows td.pc-x-shelf{white-space:normal;overflow-wrap:anywhere;line-height:1.5}'
    + '#novaRows td.pc-pack:not(#nx0):not(#nx1){padding-inline-start:18px}#novaRows td.pc-price:not(#nx0):not(#nx1){white-space:nowrap}'
    + '.nova-stock-more-bar .nx-pgj{margin-inline-start:8px}'
    /* R68: sub-screen headers (title and price date apart), disabled controls that look disabled, a checkbox label that does not sit on its field */
    + '#novaPageView>.nova-view-head>div:first-child:not(#nx0):not(#nx1){display:flex!important;flex-wrap:wrap;align-items:baseline;gap:4px 16px!important}#novaPageView>.nova-view-head #nxPD:not(#nx0){margin:0!important;white-space:nowrap}'
    + '#novaAiRun:disabled,#novaShelfLabels button:disabled,#novaPageView button:disabled:not(#nx0),#novaPageView .btn[disabled]:not(#nx0),#nx610M button:disabled{background:#e5e8ec!important;border-color:#cfd5dc!important;color:#7a8794!important;opacity:1!important;cursor:not-allowed!important;box-shadow:none!important}'
    + '#novaInternalBarcodes label:has(input[type=checkbox]){display:flex;align-items:center;gap:8px;min-height:44px;position:static}#novaInternalBarcodes input[type=checkbox]{position:static;margin:0;width:20px;height:20px}'
    + '#nxWhy form{background:#fff!important;color:#1d2733!important;border:1px solid #cfd6dd!important}#nxWhy h3{color:#1d1d1f!important}#nxWhy p{color:#1d2733!important}#nxWhy label{color:#26313b!important}#nxWhy [data-nx-pre]{background:#eef2f6!important;color:#1d2733!important;border:1px solid #8e9aa6!important}#nxWhy [data-nx-err]{color:#b42318!important}#nxWhy .btn{font-size:15px!important;color:#fff!important}' /* R73 (Nova #1): the reason dialog (archive / restore / every reason) is one light card: dark text on white, dark-on-light reason chips — whatever the theme forced on the card */
    + '#nxActLog input,#nxActLog select,#nxWhy input,#nxWhy textarea,#novaPageView .nova-ic-dialog input,.nova-ic-dialog input,.nova-ic-dialog select,.nova-ic-dialog textarea{color:#1d1d1f!important;background-color:#fff!important}';
  var cssEl = null;
  function css() { if (cssEl && cssEl.isConnected) return; cssEl = d.createElement('style'); cssEl.id = 'nx609css'; cssEl.textContent = CSS; d.head.appendChild(cssEl); }
  var MENUOPEN = false;
  function stripHtml() {
    var chips = [['expired', 'منتهي', 'Expired'], ['zero', 'صفر رصيد', 'Zero stock'], ['under', 'تحت الحد الأدنى', 'Below minimum'], ['stale', 'راكد', 'Stagnant'], ['hz', '', ''], ['miss', 'بيانات ناقصة', 'Missing data'], ['todo', 'استكمال البيانات', 'Complete the data'], ['nopack', 'بلا عبوة', 'No pack']];
    var h = '<div id="nxX" role="group" aria-label="' + T('فلاتر وتقارير إضافية', 'More filters and reports') + '">';
    h += '<button type="button" class="nx-xt" id="nxFilBtn" aria-expanded="false" aria-controls="nxXPanel"></button><span class="nx-xpanel" id="nxXPanel" role="group">'; /* R78 (Nova #7): the eight extra filters live in ONE panel (open by itself while one of them is on) so the strip is a single row of tools */
    chips.forEach(function (c) {
      if (c[0] === 'hz') h += '<span class="nx-xc" data-xq="hz" role="button" tabindex="0" aria-pressed="false">' + T('ينتهي خلال', 'Expires within') + ' <select id="nxHz" aria-label="' + T('أفق الانتهاء بالأيام', 'Expiry horizon in days') + '"><option value="30">30</option><option value="60">60</option><option value="90">90</option></select> ' + T('يوم', 'days') + ' <b data-xn="hz">0</b></span>';
      else h += '<button type="button" class="nx-xc" data-xq="' + c[0] + '" aria-pressed="false" title="' + E(c[0] === 'stale' ? T('بلا حركة ' + STALE + ' يوم وفيه رصيد', 'No movement for ' + STALE + ' days, with stock') : c[0] === 'miss' ? T('اسم رقم أو كود بس، أو سعر البيع صفر', 'A name that is only a number or a code, or a selling price of zero') : c[0] === 'todo' ? T('أي صنف رصيده أو صلاحيته أو مورده لسه غير معروف — بيخرج من القائمة لما تستلمه أو تجرده', 'Any item whose balance, expiry or supplier is still unknown — it leaves the list once received or counted') : c[0] === 'under' ? T('رصيد معروف أقل من الحد الأدنى المضبوط', 'Known balance below the minimum you set') : c[0] === 'zero' ? T('رصيد معروف يساوي صفر', 'Known balance is zero') : '') + '">' + T(c[1], c[2]) + ' <b data-xn="' + c[0] + '">0</b></button>';
    });
    h += '</span>';
    h += '<span class="nx-tnote" id="nxTNote" role="note" hidden>' + T('الأرقام والعدادات دي من غير أصناف الاختبار', 'These numbers and counters exclude the test items') + '</span>';
    h += '<span class="nx-xsep"></span>';
    h += '<span class="nx-xrel"><button type="button" class="nx-xt" id="nxColsBtn" aria-expanded="false" aria-haspopup="true">' + T('أعمدة', 'Columns') + ' ▾</button><div class="nx-xcm" id="nxColsMenu" hidden></div></span>';
    h += '<button type="button" class="nx-xt" id="nxShowTest" role="switch" aria-checked="false"></button>';
    h += '<button type="button" class="nx-xt" id="nxArchTest" hidden></button>';
    h += '<button type="button" class="nx-xt" id="nxExpAct" title="' + E(T('مرتجع / إتلاف / تصفية للأصناف قريبة الانتهاء', 'Return / destroy / clearance for items near expiry')) + '">' + T('إجراءات الصلاحية', 'Expiry actions') + '</button>';
    h += '<button type="button" class="nx-xt" id="nxMkOrder" hidden>' + T('جهّز طلب من النواقص', 'Prepare an order from shortages') + '</button>';
    h += '<div id="nxScope" class="nx-scope" role="status"></div><div id="nxK" role="status"></div></div>';
    return h;
  }
  /* R69 (Nova): ONE source — a row's value is its sellable lot value rounded to the piastre; the strip total is the sum of those rows (never a different calculation) */
  function c2(x) { return Math.round((Number(x) || 0) * 100) / 100; }
  w.novaStockValue = { row: function (p) { var r = ix().byKey[keyOf(p)]; return r && r.n != null && !isTest(p) ? c2(r.sell) : null; }, sum: function (L) { var t = 0; (L || []).forEach(function (p) { var v = w.novaStockValue.row(p); if (v != null) t += v; }); return Math.round(t * 100) / 100; } };
  function kpiHtml() {
    var I = ix(), SC = scopeList(), sell = 0, cost = 0, hz = 0, known = 0, unknown = 0;
    SC.forEach(function (p) { if (!p || isTest(p)) return; var r = I.byKey[keyOf(p)]; if (!r) return; if (r.n == null) { unknown++; return; } known++; sell += c2(r.sell); cost += c2(r.cost); hz += c2(r.hz[HZ] || 0); });
    var c = costOn();
    var h = '<div class="nx-k1"><span>' + T('قيمة المخزون بسعر البيع', 'Value at selling price') + ' <b>' + m2(sell) + '</b> ' + T('ج.م', 'EGP') + '</span>';
    h += '<span>' + T('بالتكلفة', 'at cost') + ' ' + (c ? '<b>' + m2(cost) + '</b> ' + T('ج.م', 'EGP') : '<i class="nx-kc0">' + T('مخفية', 'hidden') + '</i>') + '</span>';
    h += '<span>' + T('معرّض للانتهاء خلال ', 'Exposed to expiry within ') + HZ + T(' يوم ', ' days ') + '<b>' + m2(hz) + '</b> ' + T('ج.م', 'EGP') + '</span>';
    h += '</div>'; try { var of0 = w.__nxOffNow ? w.__nxOffNow() : null; if (of0) h += '<span class="nx-koff" id="nxKOff" title="' + E(of0.t || T('مفيش عروض شغّالة النهارده', 'No active offers today')) + '">' + T('العروض النهارده: ', 'Offers today: ') + '<b>' + (of0.n ? gn(of0.n) : T('مفيش', 'none')) + '</b> · ' + T('نقطة لكل 10 ج.م', '1 point per 10 EGP') + '</span>'; } catch (e) { /* the summary never blocks the strip */ }
    h += '<span class="nx-kbasis">' + T('محسوبة من ', 'From ') + '<b>' + gn(known) + '</b> ' + T('صنف معروف الرصيد · ', 'items with a known balance · ') + '<b>' + gn(unknown) + '</b> ' + T('غير معروف (خارج الحساب)', 'unknown (not counted)') + '</span>';
    h += '<span class="nx-kdef" title="' + E(T('القيمة = الرصيد القابل للبيع من التشغيلات السارية × سعر التشغيلة (أو سعر الصنف). المنتهي والمسحوب وأصناف الاختبار والرصيد غير المعروف برّه الحساب دايمًا.', 'Value = sellable lot balance × lot price (or the item price). Expired, recalled, test items and unknown balances are always outside.')) + '">' + T('التعريف: القابل للبيع بسعر التشغيلة · من غير المنتهي والاختبار', 'Definition: sellable lots at lot price · excluding expired and test items') + '</span>';
    /* R69 (Nova): the count is on demand; a calm monthly reminder lives inside this screen only */
    try { /* R70 (Nova #9): the monthly count is always visible here — last count and the next one — calm text, amber only when the month has passed */
      var cs = J('nova-rx-stock-count-v1', []) || [], lc = 0; cs.forEach(function (x) { if (x && x.closedAt && !x.cancelledAt) lc = Math.max(lc, iso(x.closedAt)); });
      var dd = lc ? Math.floor((Date.now() - lc) / 864e5) : null, fd = function (t) { try { return w.NovaFmt && w.NovaFmt.formatDate ? w.NovaFmt.formatDate(new Date(t)) : new Date(t).toISOString().slice(0, 10); } catch (e) { return new Date(t).toISOString().slice(0, 10); } };
      var late = dd == null || dd >= 30, txt = dd == null ? T('الجرد الشهري: آخر جرد — لسه مفيش جرد معتمد · الجرد القادم: ابدأ من «إدارة المخزون»', 'Monthly count: last — none committed yet · next: start from «Manage stock»') : T('الجرد الشهري: آخر جرد ' + fd(lc) + ' (من ' + gn(dd) + ' يوم) · الجرد القادم ' + (late ? 'مستحق دلوقتي' : fd(lc + 30 * 864e5)), 'Monthly count: last ' + fd(lc) + ' (' + gn(dd) + ' d ago) · next ' + (late ? 'due now' : fd(lc + 30 * 864e5)));
      var sh2 = dd == null ? T('الجرد: لسه مفيش', 'Count: none yet') : T('الجرد: آخر ' + fd(lc) + ' (من ' + gn(dd) + ' يوم)' + (late ? ' · مستحق' : ''), 'Count: last ' + fd(lc) + ' (' + gn(dd) + ' d)' + (late ? ' · due' : ''));
      h += '<span class="nx-crem' + (late ? ' nx-crem-late' : '') + '" id="nxCntRem" role="note" title="' + E(txt) + '">' + E(sh2) + '</span>';
    } catch (e) { /* the reminder never blocks the strip */ }
    return h;
  }
  /* R68 (Nova): every number in the strip is computed over ONE stated scope — the rows the list can show now (the search / category / supplier result, or the whole stock) */
  function scopeList() { var L = w.__nxSL; return Array.isArray(L) ? L : PR().filter(function (p) { return p && !isTest(p); }); }
  function scopeText(n, SCL) {
    var tdx = '';
    if (Q === 'todo' && SCL) {
      var I0 = ix(), cb = 0, ce = 0, cs = 0, cu = 0, tot = 0;
      SCL.forEach(function (p) { if (!p || isTest(p)) return; tot++; var k = keyOf(p), r = I0.byKey[k], sup = I0.sup[k] || (I0.meta[k] && I0.meta[k].supplier), bu = !r || r.n == null, eu = !r || (r.minDays == null && !(r.expQty > 0)), su = !sup; if (bu) cb++; if (eu) ce++; if (su) cs++; if (todoRank(p, I0) >= 0) cu++; });
      tdx = ' · ' + T('الناقص — كل رقم مستقل عن التاني (الصنف الواحد ممكن يتعدّ في أكتر من بند): رصيد غير معروف ' + gn(cb) + ' من ' + gn(tot) + ' · صلاحية غير معروفة ' + gn(ce) + ' من ' + gn(tot) + ' · مورد غير معروف ' + gn(cs) + ' من ' + gn(tot) + ' — القائمة ' + gn(cu) + ' صنف، كل صنف مرة واحدة ومرتبة: رصيد ثم صلاحية ثم مورد', 'Missing — each number is independent (one item can be in several): balance unknown ' + gn(cb) + ' of ' + gn(tot) + ' · expiry unknown ' + gn(ce) + ' of ' + gn(tot) + ' · supplier unknown ' + gn(cs) + ' of ' + gn(tot) + ' — the list has ' + gn(cu) + ' items, each once, ordered: balance, then expiry, then supplier');
    }
    var nr = ''; try { nr = (w.__nxNarrowTxt ? w.__nxNarrowTxt() : '') + (w.__nxOtherN && w.__nxOtherN() ? T(' · منها ' + w.__nxOtherN() + ' مادة مختلفة في آخر القايمة', ' · including ' + w.__nxOtherN() + ' different substance at the end of the list') : ''); } catch (e) { nr = ''; }
    return scopeText0(n) + nr + qIngNote(w.__nxSQ || '') + tdx;
  }
  function qIngNote(q) { var l = ''; try { l = w.__nxQIng ? w.__nxQIng(q) : ''; } catch (e) { l = ''; } return l ? T(' — بحث بالمادة الفعالة «' + l + '»: نفس نتيجة بحث البيع، والترتيب: المعروف مخزونه الأول، وغير المؤكد بعده، والنافد آخر واحد، وجوّه كل مجموعة الأرخص الأول (البيع بيخبي اللي كله منتهي الصلاحية والمكرر، وهنا بيظهروا)', ' — active-ingredient search «' + l + '»: the same result as the sale search, order: known stock, unconfirmed, out of stock last, the cheapest first inside each group (the sale screen hides all-expired and duplicate items, here they show)') : ''; }
  function scopeText0(n) { var q = String(w.__nxSQ || '').trim(); return q ? T('النطاق: نتائج البحث «' + q + '» — ' + gn(n) + ' صنف', 'Scope: search results «' + q + '» — ' + gn(n) + ' items') : (window.__invCat || window.__invSup) ? T('النطاق: التصنيف/المورد المختار — ' + gn(n) + ' صنف', 'Scope: the chosen category/supplier — ' + gn(n) + ' items') : T('النطاق: كل المخزون — ' + gn(n) + ' صنف', 'Scope: the whole stock — ' + gn(n) + ' items'); }
  var lastKpi = '';
  /* R69 (Nova): the category / supplier filters list EVERY value found in the data with its counter, plus «غير مصنف / غير معروف» (the items that have none); never only the few that happen to be cached */
  var FSIG = '';
  function filtersPass() {
    var boxes = [].slice.call(d.querySelectorAll('.inv-sel')); if (!boxes.length) return;
    var I = ix(), sg = I.sig + '|' + (w.__invCat || '') + '|' + (w.__invSup || '') + '|' + boxes.length + '|' + showTest; if (sg === FSIG && boxes.every(function (b) { return b.__nx69; })) return; FSIG = sg;
    var P = PR().filter(function (p) { return p && !isTest(p); }), cats = {}, noCat = 0, sups = {}, noSup = 0, m = {};
    try { (J('nova-rx-receipts-v1', []) || []).forEach(function (r) { if (!r || !r.supplier) return; (r.lines || []).forEach(function (l) { var k = String(l.key || l.code || ''); if (k) (m[k] = m[k] || {})[r.supplier] = 1; }); }); } catch (e) { /* none */ }
    try { var mm = metaAll(); Object.keys(mm).forEach(function (k) { var v = mm[k] && mm[k].supplier; if (v) (m[k] = m[k] || {})[v] = 1; }); } catch (e) { /* none */ }
    P.forEach(function (p) { var c = String(p.category || '').trim(); if (c) cats[c] = (cats[c] || 0) + 1; else noCat++; var sm = m[String(p.barcode)], ks = sm ? Object.keys(sm) : []; if (ks.length) ks.forEach(function (x) { sups[x] = (sups[x] || 0) + 1; }); else noSup++; });
    var lbl = w.__invCatLbl || String;
    boxes.forEach(function (b) {
      var sp = b.querySelector('span'), se = b.querySelector('select'); if (!se || !sp) return; var isC = /التصنيف|Categor/i.test(sp.textContent), cur = isC ? (w.__invCat || '') : (w.__invSup || ''), map = isC ? cats : sups, none = isC ? noCat : noSup, keys = Object.keys(map).sort(function (x, y) { return map[y] - map[x] || x.localeCompare(y, 'ar'); });
      var h = '<option value="">' + E(T('الكل', 'All')) + ' (' + gn(P.length) + ')</option>' + keys.map(function (x) { return '<option value="' + E(x) + '"' + (cur === x ? ' selected' : '') + '>' + E(isC ? lbl(x) : x) + ' (' + gn(map[x]) + ')</option>'; }).join('') + '<option value="~none"' + (cur === '~none' ? ' selected' : '') + '>' + E(isC ? T('غير مصنف', 'Uncategorised') : T('غير معروف', 'Unknown')) + ' (' + gn(none) + ')</option>';
      if (se.__h !== h) { se.__h = h; se.innerHTML = h; } b.__nx69 = 1;
      if (!b.querySelector('[data-nx-grp]')) { var gb = d.createElement('button'); gb.type = 'button'; gb.className = 'nx-grp'; gb.setAttribute('data-nx-grp', isC ? 'cat' : 'sup'); gb.textContent = isC ? T('صنّف المجموعة', 'Categorise the group') : T('عيّن مورد للمجموعة', 'Assign a supplier to the group'); gb.title = T('يفتح التعيين الجماعي للأصناف اللي ظاهرة دلوقتي في القايمة (باعتماد وسبب)', 'Opens bulk assignment for the items currently listed (with approval and reason)'); b.appendChild(gb); }
    });
  }
  /* R76 (Nova #1): in an ingredient search the stock list keeps the items the sale search hides (all-expired, repeated copies) and marks each one; the mark says it is not sellable stock */
  /* R78 (Nova #5): the stock number counts every lot on hand, the sale search «متوفر» counts only what can be sold today; when they differ the stock cell says why, with the SAME two numbers the sale row shows */
  function splitNote(tr, p) {
    var cell = tr.querySelector('.pc-stock'); if (!cell) return; var note = cell.querySelector('.nx-stk-split'), txt = '';
    try { var S = w.novaStock, k = S && S.keyOf ? S.keyOf(p) : null; if (k && S.hasLots(k)) { var all = S.lots(k).filter(function (l) { return l.onHand > 0; }), sum = function (a) { return Math.round(a.reduce(function (t, l) { return t + l.onHand; }, 0) * 100) / 100; }, ok = all.filter(function (l) { return !l.recalled && !l.expired; }), bad = all.filter(function (l) { return l.recalled || l.expired; }); if (bad.length) txt = T('متاح للبيع ' + sum(ok) + ' · منتهي/مسحوب ' + sum(bad), 'Sellable ' + sum(ok) + ' · expired/recalled ' + sum(bad)); } } catch (e) { txt = ''; }
    if (!txt) { if (note) note.remove(); return; }
    if (!note) { note = d.createElement('small'); note.className = 'nx-stk-split'; note.style.cssText = 'display:block;font-size:12px;font-weight:600;color:#8a4b00;white-space:nowrap'; cell.appendChild(note); }
    if (note.textContent !== txt) note.textContent = txt;
  }
  function hideMarks() {
    var rows = [].slice.call(d.querySelectorAll('#novaRows tr')), q = String(w.__nxSQ || '').trim(), on = !!q && !!w.__nxSaleHides && !/^\d{4,}$/.test(q), H = {}, byBc = {};
    if (on) { var L = w.__nxSL || []; H = w.__nxSaleHides(L); L.forEach(function (p) { if (p && p.barcode) byBc[String(p.barcode)] = p; }); }
    var firstOther = null, nOther = 0;
    rows.forEach(function (tr) {
      if (tr.classList.contains('nx-sec')) return;
      var cur = tr.querySelector('.nx-hid'), p = null;
      if (on) [].some.call(tr.cells, function (c) { var t = c.textContent.replace(/\s+/g, ''); if (/^\d{6,}$/.test(t) && byBc[t]) { p = byBc[t]; return true; } return false; });
      var why = p && H[p.id] ? H[p.id] : '';
      if (why === 'other') { nOther++; if (!firstOther) firstOther = tr; }
      if (!why) { if (cur) cur.remove(); return; }
      var txt = why === 'expired' ? T('منتهي الصلاحية — مخفي من البيع، مش مخزون قابل للبيع', 'Expired — hidden from sale, not sellable stock') : why === 'other' ? T('مادة مختلفة', 'Different substance') : T('نسخة مكررة — مخفية من البيع', 'Repeated copy — hidden from sale');
      if (cur) { if (cur.getAttribute('data-nx-hid') === why) return; cur.remove(); }
      var sp = d.createElement('span'); sp.className = 'nx-hid' + (why === 'other' ? ' nx-hid-o' : ''); sp.setAttribute('data-nx-hid', why); sp.textContent = txt; tr.cells[0].appendChild(sp);
    });
    /* R77 (Nova #3): the names that only START with the typed letters (سيتالو for «سيتال») sit in their own section at the bottom with an explicit warning — same text as the sale list */
    /* R77 (Nova #14): «بدائل» sits on the stock row (name cell), like the sale list — a press opens the item window on its alternatives */
    if (!w.__nxAltBc) { w.__nxAltBc = {}; PR().forEach(function (p) { if (p && p.barcode) w.__nxAltBc[String(p.barcode)] = p; }); }
    rows.forEach(function (tr) {
      if (tr.classList.contains('nx-sec') || !tr.cells || !tr.cells.length) return;
      var have = tr.querySelector('.nx-alt-btn'), p = null;
      [].some.call(tr.cells, function (c) { var t = c.textContent.replace(/\s+/g, ''); var m = /(\d{6,})/.exec(t); if (m && w.__nxAltBc[m[1]] && c !== tr.cells[0]) { p = w.__nxAltBc[m[1]]; return true; } return false; });
      if (p) splitNote(tr, p);
      var noIng = !!p && !String(p.generic || p.activeIngredient || '').trim(), mk0 = tr.cells[0].querySelector('.nx-noing');
      var c0 = tr.cells[0], wk = c0.querySelector('.nx-alt-btn:not(.nx-reg):not(.nx-alt-off)'), off = c0.querySelector('.nx-alt-off'), rgb = c0.querySelector('.nx-reg');
      if (!p) { [wk, off, rgb, mk0].forEach(function (x) { if (x) x.remove(); }); return; }
      if (noIng) { /* R79 (Nova #3): EVERY row keeps its «بدائل»: no recorded ingredient = disabled, with the reason written inside the button */
        if (wk) wk.remove();
        if (on && !mk0) { var m1 = d.createElement('span'); m1.className = 'nx-hid nx-noing'; m1.setAttribute('data-nx-flag', 'noing'); m1.textContent = T('المادة الفعالة: غير مسجّلة', 'Active ingredient: not recorded'); c0.appendChild(m1); }
        if (!on && mk0) mk0.remove();
        if (on && !rgb) { var rg = d.createElement('button'); rg.type = 'button'; rg.className = 'nx-alt-btn nx-reg'; rg.textContent = T('سجّل المادة الفعالة', 'Register the ingredient'); rg.addEventListener('click', function (e0) { e0.stopPropagation(); e0.preventDefault(); if (w.__nxRegIng) w.__nxRegIng(p, function () { sched(); }); }); c0.appendChild(rg); }
        if (!on && rgb) rgb.remove();
        if (!off) { var bo = d.createElement('button'); bo.type = 'button'; bo.className = 'nx-alt-btn nx-alt-off'; bo.disabled = true; bo.setAttribute('aria-disabled', 'true'); bo.innerHTML = T('بدائل — غير متاحة', 'Alternatives — unavailable') + '<small>' + T('المادة الفعالة غير مسجّلة', 'ingredient not recorded') + '</small>'; bo.title = T('مفيش مادة فعالة مسجّلة للصنف ده، فمفيش بدائل تتحسب', 'No active ingredient is recorded for this item, so no alternatives can be worked out'); c0.appendChild(bo); }
        return;
      }
      [off, rgb, mk0].forEach(function (x) { if (x) x.remove(); });
      if (wk) return;
      var b = d.createElement('button'); b.type = 'button'; b.className = 'nx-alt-btn'; b.textContent = T('بدائل', 'Alternatives'); b.setAttribute('aria-label', T('بدائل ' + (p.name || ''), 'Alternatives for ' + (p.name || '')));
      b.addEventListener('click', function (ev0) { ev0.stopPropagation(); ev0.preventDefault(); if (w.__nxAltsDlg && !w.__nxOldAlts) { w.__nxAltsDlg(p); return; } w.__nxWantAlts = 1; var bc = String(p.barcode || p.code || ''); try { if (!(bc && w.novaItemCard && w.novaItemCard.open && w.novaItemCard.open(bc))) { w.__nxWantAlts = 0; tr.click(); } } catch (e1) { w.__nxWantAlts = 0; } }); tr.cells[0].appendChild(b);
    });
    var sec = d.querySelector('#novaRows tr.nx-sec'), lq = w.__nxLastQ || {};
    if (!firstOther) { if (sec) sec.remove(); return; }
    var tx = T('أسماء تانية بتبدأ بنفس الحروف — ' + nOther + ' صنف · مادة مختلفة، مش بدائل لـ«' + q + '» — راجع المادة قبل البيع', 'Other names starting with the same letters — ' + nOther + ' items · a different substance, not a substitute for «' + q + '» — check before selling');
    if (!sec) { sec = d.createElement('tr'); sec.className = 'nx-sec'; var td = d.createElement('td'); td.colSpan = Math.max(1, firstOther.cells.length); sec.appendChild(td); }
    if (sec.nextElementSibling !== firstOther) firstOther.parentNode.insertBefore(sec, firstOther);
    var c0 = sec.firstChild; if (c0.textContent !== tx) c0.textContent = tx; if (c0.colSpan !== firstOther.cells.length) c0.colSpan = firstOther.cells.length;
  }
  var FILOPEN = false;
  function filSync(s) {
    var b = $('nxFilBtn'); if (!b) return; var on = !!Q, open = on || FILOPEN, tx = T('فلاتر وتقارير', 'Filters & reports') + (on ? ' (1)' : '') + (open ? ' ▴' : ' ▾');
    if (b.textContent !== tx) b.textContent = tx; var ex = open ? 'true' : 'false'; if (b.getAttribute('aria-expanded') !== ex) b.setAttribute('aria-expanded', ex); if (b.classList.contains('on') !== !!on) b.classList.toggle('on', on); if (s.classList.contains('nx-fo') !== !!open) s.classList.toggle('nx-fo', open);
  }

  function railTools() {
    var R = d.querySelector('#novaPageView aside.inv-rail'), s = $('nxX'); if (!R || !s) return;
    [['nxFilBtn', '#nxFilBtn'], ['nxColsRel', '.nx-xrel'], ['nxExpAct', '#nxExpAct'], ['nxMkOrder', '#nxMkOrder']].forEach(function (a) {
      var el = s.querySelector(a[1]); if (!el) return; var old = R.querySelector('[data-nx-rt="' + a[0] + '"]'); if (old && old !== el) old.remove();
      el.setAttribute('data-nx-rt', a[0]); el.classList.add('nx-rtool'); if (el.parentNode !== R) R.appendChild(el);
    });
  }
  /* R80 (Nova #3): the «باعتماد الحسابات» button (>= 44 px) lives in the rail row, so the strip is ONE text line */
  function costBtn() {
    var R = d.querySelector('#novaPageView aside.inv-rail'); if (!R) return; var b = $('nxKCost');
    if (!b) { b = d.createElement('button'); b.type = 'button'; b.id = 'nxKCost'; b.className = 'nx-kcost nx-rtool'; }
    if (b.parentNode !== R) R.appendChild(b);
    var tx = T('التكلفة', 'Cost'), tt = T('بالتكلفة — باعتماد الحسابات', 'At cost — needs the accounts approval'), hid = !!costOn();
    if (b.textContent !== tx) b.textContent = tx; if (b.title !== tt) b.title = tt; if (b.hidden !== hid) b.hidden = hid;
  }
  function strip() {
    var pnl = d.querySelector('#novaRows'); pnl = pnl && pnl.closest('.nova-prod-panel'); if (!pnl || !pnl.parentNode) return;
    var s = $('nxX');
    if (!s) { var tmp = d.createElement('div'); tmp.innerHTML = stripHtml(); s = tmp.firstChild; pnl.parentNode.insertBefore(s, pnl); lastKpi = ''; if (MENUOPEN) { var m0 = s.querySelector('#nxColsMenu'), b0 = s.querySelector('#nxColsBtn'); if (m0 && b0) { m0.hidden = false; b0.setAttribute('aria-expanded', 'true'); colsMenu(); placeMenu(); } } }
    else if (s.nextElementSibling !== pnl && s.parentNode === pnl.parentNode) pnl.parentNode.insertBefore(s, pnl);
    var I = ix(), cnt = {}, SC = scopeList(); Object.keys(QDEF).forEach(function (k) { var n = 0; SC.forEach(function (p) { if (p && QDEF[k](p, I)) n++; }); cnt[k] = n; });
    var sc = $('nxScope'); if (sc) { var stx = scopeText(SC.length, SC); if (sc.textContent !== stx) sc.textContent = stx; }
    [].forEach.call(s.querySelectorAll('[data-xq]'), function (b) { var k = b.getAttribute('data-xq'), nn = b.querySelector('[data-xn]'); var tx = gn(cnt[k] || 0), pr = Q === k ? 'true' : 'false'; if (nn && nn.textContent !== tx) nn.textContent = tx; if (b.getAttribute('aria-pressed') !== pr) b.setAttribute('aria-pressed', pr); });
    railTools(); costBtn(); filSync(s);
    var hzSel = $('nxHz'); if (hzSel && String(hzSel.value) !== String(HZ)) hzSel.value = String(HZ);
    var kp = kpiHtml(); if (kp !== lastKpi) { $('nxK').innerHTML = kp; lastKpi = kp; } var kd0 = d.querySelector('#nxK .nx-kdef'); if (sc && kd0 && sc.title !== kd0.textContent) sc.title = kd0.textContent;
    var tn0 = $('nxTNote'); if (tn0) { var tcn = PR().filter(function (p) { return p && isTest(p); }).length, tt0 = T('أصناف اختبار: ' + gn(tcn) + ' — خارج كل الأرقام والعدادات (أساسها من غير الاختبار)', 'Test items: ' + gn(tcn) + ' — outside every number and counter (they are counted without tests)'); if (tn0.textContent !== tt0) tn0.textContent = tt0; if (tn0.hidden === (tcn > 0)) tn0.hidden = !(tcn > 0); }
    var st = $('nxShowTest'); if (st) { var ac = showTest ? 'true' : 'false', stT = showTest ? T('أصناف الاختبار: ظاهرة', 'Test items: shown') : T('أصناف الاختبار: مخفية', 'Test items: hidden'); if (st.getAttribute('aria-checked') !== ac) st.setAttribute('aria-checked', ac); if (st.textContent !== stT) st.textContent = stT; }
    emptyNote(s, pnl); hideMarks();
    var mo = $('nxMkOrder'); if (mo) mo.hidden = !I.short.length;
    var ea = $('nxExpAct'); if (ea) ea.hidden = false;
    var at = $('nxArchTest'); if (at) { var tn = PR().filter(testish).length; if (at.hidden !== !tn) at.hidden = !tn; var tx2 = T('أرشفة أصناف الاختبار (' + tn + ')', 'Archive test items (' + tn + ')'); if (at.textContent !== tx2) at.textContent = tx2; }
  }
  /* R68 (Nova): an empty list always says WHICH filters are still on, with one button that clears them (a new search after a chip never looks like «no such item») */
  function emptyNote(s, pnl) {
    var L = w.__nxFL, en0 = $('nxEmpty'), empty = Array.isArray(L) && L.length === 0;
    var act = d.querySelector('#novaStockChips [data-stock-filter].active, #novaStockChips [data-stock-filter][aria-pressed="true"]'), actK = act ? act.getAttribute('data-stock-filter') : 'all', parts = [];
    var q = String(w.__nxSQ || '').trim(); if (q) parts.push(T('بحث «' + q + '»', 'search «' + q + '»'));
    if (actK && actK !== 'all' && act) parts.push(T('شارة «' + String(act.textContent).replace(/[\d,.\s]+$/, '').trim() + '»', 'chip «' + String(act.textContent).replace(/[\d,.\s]+$/, '').trim() + '»'));
    if (Q) { var qb = s.querySelector('[data-xq="' + Q + '"]'); parts.push(T('شارة «' + (qb ? String(qb.textContent).replace(/[\d,.\s]+$/, '').replace(/\s+/g, ' ').trim() : Q) + '»', 'chip «' + Q + '»')); }
    if (w.__invCat) parts.push(T('تصنيف «' + (w.__invCat === '~none' ? 'غير مصنف' : w.__invCat) + '»', 'category «' + (w.__invCat === '~none' ? 'uncategorised' : w.__invCat) + '»')); if (w.__invSup) parts.push(T('مورد «' + (w.__invSup === '~none' ? 'غير معروف' : w.__invSup) + '»', 'supplier «' + (w.__invSup === '~none' ? 'unknown' : w.__invSup) + '»'));
    if (!empty) { if (en0) en0.remove(); return; }
    var clear = parts.length > (q ? 1 : 0), tx = T('مفيش نتائج — الفلاتر الشغالة: ', 'No results — filters on: ') + (parts.length ? parts.join(' + ') : T('(لا شيء)', '(none)'));
    if (!en0) { en0 = d.createElement('div'); en0.id = 'nxEmpty'; en0.setAttribute('role', 'status'); en0.innerHTML = '<span></span> <button type="button" id="nxEmptyClr" class="nx-xt">' + T('إلغاء الشارات والفلاتر', 'Clear the chips and filters') + '</button>'; pnl.parentNode.insertBefore(en0, pnl); }
    if (en0.firstChild.textContent !== tx) en0.firstChild.textContent = tx; en0.querySelector('button').hidden = !clear;
  }
  function colsMenu() {
    var m = $('nxColsMenu'); if (!m) return;
    m.innerHTML = COLS.map(function (c) { return '<label><input type="checkbox" data-xcol="' + c[0] + '"' + (colsOn.indexOf(c[0]) >= 0 ? ' checked' : '') + '> ' + T(c[1], c[2]) + '</label>'; }).join('') + '<small class="nx-xnote">' + T('الأعمدة الإضافية بتتوزّع جوه عرض الجدول من غير قص. تحت 1500 بكسل بيتخفى عمود «العبوة» تلقائيًا عشان الأعمدة الإضافية تتّسع.', 'Extra columns fit inside the table width without clipping. Under 1500 px the «pack» column hides itself so the extra columns fit.') + '</small>';
  }
  function placeMenu() { var m = $('nxColsMenu'), b = $('nxColsBtn'); if (!m || !b) return; m.style.top = (b.offsetTop + b.offsetHeight + 4) + 'px'; m.style[b.offsetLeft > 300 ? 'right' : 'left'] = '0px'; }

  /* ---------- the «more» bar: jump to the end / size of a page ---------- */
  function morePass() {
    var mb = d.querySelector('.nova-stock-more-bar'); if (!mb) return; var more = $('novaStockMore'); if (!more || mb.querySelector('.nx-pgj')) return;
    var b = d.createElement('button'); b.type = 'button'; b.className = 'btn btn-secondary nova-return-btn nx-pgj'; b.textContent = T('آخر الكتالوج', 'Jump to the end'); b.setAttribute('data-nx-pgj', 'end');
    var b2 = d.createElement('button'); b2.type = 'button'; b2.className = 'btn btn-secondary nova-return-btn nx-pgj'; b2.textContent = T('اعرض حتى 1500 صنف', 'Show up to 1500 items'); b2.setAttribute('data-nx-pgj', 'all');
    more.parentNode.insertBefore(b, more.nextSibling); b.parentNode.insertBefore(b2, b.nextSibling);
    var b3 = d.createElement('button'); b3.type = 'button'; b3.className = 'btn btn-secondary nova-return-btn nx-pgj'; b3.textContent = T('أول الكتالوج', 'Back to the start'); b3.setAttribute('data-nx-pgj', 'start'); b3.hidden = true; b2.parentNode.insertBefore(b3, b2.nextSibling);
  }
  function tailPass() {
    var mb = d.querySelector('.nova-stock-more-bar'); if (!mb) return; var off = w.__nxOff || 0, st = mb.querySelector('[data-nx-pgj="start"]'), more = $('novaStockMore');
    if (st) { st.hidden = !off; st.style.display = off ? '' : 'none'; } if (more) { more.hidden = !!off; more.style.display = off ? 'none' : ''; }
    if (off && w.__nxFL && mb.firstChild && mb.firstChild.nodeType === 3) { var tx = T('يعرض آخر ' + Math.min(100, w.__nxFL.length) + ' من ' + w.__nxFL.length + ' صنف', 'Showing the last ' + Math.min(300, w.__nxFL.length) + ' of ' + w.__nxFL.length + ' items'); if (mb.firstChild.nodeValue !== tx) mb.firstChild.nodeValue = tx + ' '; }
  }

  /* ---------- wiring ---------- */
  /* a new search / chip / sort / filter always starts from the first rows again (the «jump to the end» window must not stick) */
  d.addEventListener('click', function (e) { var t = e.target; if (t && t.closest && t.closest('#novaStockChips [data-stock-filter], th [data-sort], [data-xq], #nxShowTest') && w.__nxOff) { w.__nxOff = 0; if (w.__nxLim) w.__nxLim(100); } }, true);
  d.addEventListener('input', function (e) { if (e.target && e.target.id === 'novaFilter') { if (w.__nxOff) { w.__nxOff = 0; if (w.__nxLim) w.__nxLim(100); } if (Q) { Q = null; w.__nxXQ = null; lastKpi = ''; } } }, true);
  d.addEventListener('change', function (e) { if (e.target && e.target.closest && e.target.closest('.inv-sel, #nxX') && w.__nxOff) { w.__nxOff = 0; if (w.__nxLim) w.__nxLim(100); } }, true);
  d.addEventListener('click', function (e) {
    var t = e.target; if (!t || !t.closest) return;
    var fb = t.closest('#nxFilBtn'); if (fb) { FILOPEN = !FILOPEN; var s0 = $('nxX'); if (s0) filSync(s0); return; }
    var xq = t.closest('[data-xq]'); if (xq) { if (t.closest('select')) return; e.preventDefault(); setQ(xq.getAttribute('data-xq')); return; }
    if (t.closest('#nxColsBtn')) { var m = $('nxColsMenu'), b = $('nxColsBtn'); MENUOPEN = m.hidden; m.hidden = !MENUOPEN; b.setAttribute('aria-expanded', MENUOPEN ? 'true' : 'false'); if (MENUOPEN) { colsMenu(); placeMenu(); } return; }
    if (!t.closest('#nxColsMenu') && !t.closest('#nxColsBtn')) { var mm = $('nxColsMenu'); if (mm && !mm.hidden) { MENUOPEN = false; mm.hidden = true; var bb = $('nxColsBtn'); if (bb) bb.setAttribute('aria-expanded', 'false'); } }
    var cb = t.closest('[data-xcol]'); if (cb) { var k = cb.getAttribute('data-xcol'), i = colsOn.indexOf(k); if (i >= 0) colsOn.splice(i, 1); else colsOn.push(k); try { localStorage.setItem('nx-cols', colsOn.join(',')); } catch (er) { /* kept */ } setCols(); fullRender(); return; }
    if (t.closest('#nxShowTest')) { showTest = !showTest; try { localStorage.setItem(SHOWKEY, showTest ? '1' : '0'); } catch (er) { /* kept */ } IDX = null; rerender(); return; }
    if (t.closest('[data-nx-grp]')) { e.stopPropagation(); var L2 = (Array.isArray(w.__nxFL) ? w.__nxFL : []).filter(function (p) { return p && !isTest(p); }); if (!L2.length) { try { K().toast(T('مفيش أصناف في القايمة الحالية — غيّر الفلتر الأول.', 'No items in the current list — change the filter first.')); } catch (e0) { /* kept */ } return; } var kk = {}; L2.forEach(function (p) { kk[keyOf(p)] = 1; }); var sc0 = $('nxScope'); if (w.novaStockTools && w.novaStockTools.catDlg) w.novaStockTools.catDlg({ keys: kk, label: sc0 ? String(sc0.textContent || '').trim() : '' }); return; }
    if (t.closest('#nxKCost')) { if (K() && K().door) K().door('reports').then(function () { lastKpi = ''; sched(); }); return; }
    var pj = t.closest('[data-nx-pgj]'); if (pj) { e.preventDefault(); var kd = pj.getAttribute('data-nx-pgj'); if (kd === 'end') { var nF = w.__nxFL ? w.__nxFL.length : 0; if (w.__nxLim) w.__nxLim(100); w.__nxOff = Math.max(0, nF - 100); } else { w.__nxOff = 0; if (w.__nxLim) w.__nxLim(kd === 'all' ? 1500 : 300); } rerender(); var tries = 0, lastN = -1, iv = setInterval(function () { var tb = $('novaRows'); tries++; if (!tb) { clearInterval(iv); return; } var rows = tb.querySelectorAll('tr'), n = rows.length, stable = n === lastN && n > 0; lastN = n; if (!stable && tries < 40) return; clearInterval(iv); if (kd === 'end') { var goLast = function () { var rr = tb.querySelectorAll('tr'), lt = rr[rr.length - 1]; if (lt) lt.scrollIntoView({ block: 'end' }); }; goLast(); var gt = 0, gi = setInterval(function () { var r2 = tb.querySelectorAll('tr'), l2 = r2[r2.length - 1], bb = l2 && l2.getBoundingClientRect(); if (!l2 || ++gt > 20) { clearInterval(gi); return; } if (bb.bottom > innerHeight + 2 || bb.top < 0) goLast(); }, 400); } else if (kd === 'start') { var sc = d.querySelector('.nova-tbl-scroll'); if (sc) sc.scrollTop = 0; w.scrollTo(0, 0); } }, 350); return; }
    if (t.closest('#nxMkOrder')) { prepareOrder(); return; }
    if (t.closest('#nxArchTest')) { archTest(); return; }
    if (t.closest('#nxEmptyClr')) { Q = null; w.__nxXQ = null; w.__invCat = ''; w.__invSup = ''; [].forEach.call(d.querySelectorAll('.inv-sel'), function (x) { x.value = ''; }); var al = d.querySelector('#novaStockChips [data-stock-filter=all]'); if (al) al.click(); lastKpi = ''; rerender(); return; }
    if (t.closest('#nxExpAct')) { if (w.novaStockTools) w.novaStockTools.expiryDlg(); return; }
    if (t.closest('#novaStockChips [data-stock-filter]') && Q) { Q = null; w.__nxXQ = null; sched(); }
    var sb = t.closest('.nova-sort-btn[data-sort=ex]'); if (sb) { IDX = null; exPass(); }
  }, true);
  d.addEventListener('change', function (e) { var t = e.target; if (t && t.id === 'nxHz') { HZ = Number(t.value) || 30; if (Q !== 'hz') setQ('hz'); else { lastKpi = ''; rerender(); } } });
  d.addEventListener('keydown', function (e) { var t = e.target; if (t && t.getAttribute && t.getAttribute('data-xq') === 'hz' && (e.key === 'Enter' || e.key === ' ') && !(t.tagName === 'SELECT')) { e.preventDefault(); setQ('hz'); } });

  /* a scanned barcode of an item whose every lot is expired says so (instead of «no product») */
  w.__nxExpMsg = function (bc) {
    try { var p = PR().filter(function (x) { return x && String(x.barcode).trim() === String(bc); })[0]; if (!p) return null; var ls = lotsOf(keyOf(p)).filter(function (l) { return Number(l.onHand) > 0; }); if (ls.length && ls.every(function (l) { return l.expired; })) return T('منتهي مش للبيع: ', 'Expired, not for sale: ') + p.name; } catch (e) { /* kept */ } return null;
  };
  /* R69 (Nova): the old test items leave the lists for good with the owner's approval (history kept) */
  function archTest() {
    var L = PR().filter(testish); if (!L.length || !K() || !K().act || !K().archive) return;
    K().act({ title: T('أرشفة أصناف الاختبار', 'Archive test items'), msg: L.length + T(' صنف اختبار هيتشالوا من البيع وقائمة المخزون، وحركتهم وسجلهم بيفضلوا محفوظين. بيرجعوا من «مؤرشف» باعتماد وسبب.', ' test items leave sale and the stock list; their movements and log stay. They come back from «Archived» with an approval and a reason.'), label: T('سبب الأرشفة (لازم يتكتب)', 'Reason for archiving'), presets: [T('أصناف اختبار قديمة', 'Old test items')], ok: T('أرشف', 'Archive') }).then(function (r) {
      if (!r) return; var n = 0, m = 0, f = 0; L.forEach(function (p) { var o = K().archive(p, keyOf(p), r.why); if (o === 'dup') m++; else if (o) n++; else f++; });
      /* R72 (Nova #1): the message is the truth — what was archived, what was merged away as a duplicate, what failed and why; never a success on zero */
      try { var tx = (n ? T('اتأرشف ' + n + ' صنف اختبار', n + ' test items archived') : '') + (m ? (n ? '، ' : '') + T('واتدمج ' + m + ' نسخة مكررة (نفس الباركود مؤرشف أصلًا)', m + ' duplicate copies merged (the barcode is already archived)') : '') + (f ? (n || m ? '، ' : '') + T('و' + f + ' ما اتأرشفوش — تعذّر الحفظ على الجهاز', f + ' could not be archived — saving to this device failed') : ''); if (!n && !m) K().toast(T('ما اتأرشفش ولا صنف — تعذّر الحفظ على الجهاز. جرّب تاني أو فضّي مساحة التخزين.', 'Nothing was archived — saving to this device failed.')); else K().toast(tx); } catch (e) { /* kept */ } IDX = null; lastKpi = ''; rerender();
    });
  }
  /* the order from the shortage list goes to the purchases page as the same items */
  function prepareOrder() {
    var L = w.novaItemLimits && w.novaItemLimits.reorder ? w.novaItemLimits.reorder() : null; if (!L || !L.items.length) return;
    if (K() && K().ev) { var am = 0, kn = 0; L.items.forEach(function (i) { if (i.purchasePrice > 0) { am += i.purchasePrice * Math.max(0, Math.ceil(i.idealStock - i.stock)); kn++; } }); K().ev('pord', { item: T('طلب شراء من نواقص المخزون', 'Purchase order from stock shortages'), amount: kn ? c2(am) : null, chg: L.items.length + T(' صنف', ' items') + (kn < L.items.length ? ' · ' + (L.items.length - kn) + T(' تكلفتها غير معروفة', ' with unknown cost') : '') }); }
    try { if (w.novaPurShell && w.novaPurShell.open) w.novaPurShell.open('#needs'); else location.href = '/purchases'; } catch (e) { location.href = '/purchases'; }
  }

  /* R71 (Nova decisions 4 + #1): ANY test item is archived by itself the moment it appears or is created (reversible from «مؤرشف»; each archive is a line in the stock log). The archive is stored once per barcode, a manual restore is remembered (nothing archives it again), and the preview seeds never re-create an archived item. */
  var ARCHSIG = '';
  function autoArch() {
    var dn = 0;
    try {
      if (!K() || !K().archive || !PR().length) return; var P0 = PR(), sg = P0.length + '|' + (P0[P0.length - 1] && P0[P0.length - 1].id) + '|' + ((localStorage.getItem('nova-rx-custom-items-v1') || '').length) + '|' + ((localStorage.getItem('nova-rx-test-ids') || '').length); if (sg === ARCHSIG) return; ARCHSIG = sg;
      if (w.__nxDedupe) { try { dn += w.__nxDedupe(); } catch (e1) { /* kept */ } } if (w.__nxTI) w.__nxTI(); var L = PR().filter(function (p) { return p && isTest(p) && !(w.__nxKept && w.__nxKept(p)); }), n = 0;
      L.forEach(function (p) { var o = K().archive(p, keyOf(p), T('أرشفة تلقائية لصنف اختبار (قرار المالك) — بيرجع من «مؤرشف»', 'Test item archived automatically (owner decision) — restorable from «Archived»')); if (o && o !== 'dup') n++; else if (o) dn++; });
      try { localStorage.setItem('nova-rx-test-arch-v1', '1'); } catch (e0) { /* kept */ }
      if (n || dn) { IDX = null; lastKpi = ''; try { K().toast((n ? T('اتأرشف ' + n + ' صنف اختبار تلقائيًا — بيرجعوا من «مؤرشف»', n + ' test items archived automatically — restorable from «Archived»') : '') + (dn ? (n ? '، ' : '') + T('واتدمج ' + dn + ' نسخة مكررة', dn + ' duplicate copies merged') : '')); } catch (e) { /* kept */ } if ($('novaRows')) rerender(); }
    } catch (e) { ARCHSIG = ''; /* retried on the next pass */ }
  }
  var pend = 0;
  function sched() { if (!pend) pend = requestAnimationFrame(function () { pend = 0; try { pass(); } catch (e) { w.__nx609err = String(e && e.stack || e); } }); }
  w.addEventListener('nova-catalog', function () { ARCHSIG = ''; sched(); });
  /* R72 (Nova #9): an optional column (pack / supplier / category / shelf / minimum / last movement) whose every row in the current view is empty («—») is hidden; it comes back by itself as soon as one row has data */
  function emptyCols() {
    var tb = $('novaRows'); if (!tb) return; var tbl = tb.closest('table'); if (!tbl || !tbl.tHead || !tbl.tHead.rows[0]) return;
    var rows = [].slice.call(tb.rows).filter(function (r) { return r.cells.length > 2; }), ths = [].slice.call(tbl.tHead.rows[0].cells), hide = {};
    /* R74 (Nova #8): the columns the user asked for stay put with or without a search / filter — nothing is hidden because its rows happen to be empty (an empty cell shows «—»); the only automatic hiding left is the declared one below 1500px */
    if (false && rows.length) ths.forEach(function (th, c) {
      var first = rows[0].cells[c]; if (!first || !(first.classList.contains('pc-x') || first.classList.contains('pc-pack'))) return;
      if (rows.every(function (r) { var td = r.cells[c]; return !td || !td.textContent.replace(/[\s—–\-]+/g, ''); })) hide[c] = 1;
    });
    ths.forEach(function (th, c) { var h = !!hide[c]; [th].concat(rows.map(function (r) { return r.cells[c]; })).forEach(function (x) { if (!x) return; var was = x.hasAttribute('data-nx-ec'); if (h && !was) { x.style.display = 'none'; x.setAttribute('data-nx-ec', '1'); } else if (!h && was) { x.style.display = ''; x.removeAttribute('data-nx-ec'); } }); });
  }
  var TYPED = false; d.addEventListener('keydown', function (e) { var t = e.target; if (t && t.id === 'novaFilter') TYPED = true; }, true);
  /* R77 (Nova #10): coming BACK to the stock screen starts clean: no old search text, no chip, no category / supplier, opened on «الكل» */
  function fresh() {
    TYPED = false; var ch0 = !!Q; if (w.__nxStockAll && w.__nxStockAll()) ch0 = true; if (Q) { Q = null; w.__nxXQ = null; }
    var f = $('novaFilter'); if (f && f.value) { f.value = ''; ch0 = true; try { f.dispatchEvent(new Event('input', { bubbles: true })); } catch (e1) { /* kept */ } }
    try { sessionStorage.removeItem('nx-q'); } catch (e2) { /* kept */ }
    if (w.__invCat || w.__invSup) { w.__invCat = ''; w.__invSup = ''; ch0 = true; }
    if (ch0) { try { fullRender(); } catch (e0) { /* kept */ } }
  }
  var LASTPG = ''; /* R76 (Nova #10): the stock screen always opens on «الكل» — a chip left on by the last visit (e.g. the 14 unnamed items) is cleared when the screen is entered again */
  function pass() {
    autoArch();
    var pg0 = d.body.dataset.activePage || ''; if (pg0 !== LASTPG) { var was0 = LASTPG; LASTPG = pg0; if (pg0 === 'products' && was0 && was0 !== 'products') { fresh(); [500, 1300].forEach(function (ms) { setTimeout(function () { if (d.body.dataset.activePage === 'products' && !TYPED) fresh(); }, ms); }); } } if (!w.__nxSettledOnce && PR().length && $('novaRows')) { w.__nxSettledOnce = 1; setTimeout(function () { d.documentElement.classList.remove('nx-calc'); }, 250); } css(); try { var as0 = localStorage.getItem('nova-rx-alt-barcodes') || ''; if (as0 !== ALTSIG) { var wasS = ALTSIG; ALTSIG = as0; if (wasS !== null) reapply(); } } catch (e) { /* kept */ } var on = !!$('novaRows') && d.body && d.body.dataset.activePage === 'products';
    if (on) { var sgn = sig(); if (RSIG && RSIG !== sgn && $('novaRows') && $('novaRows').children.length) { RSIG = sgn; rerender(); return; } RSIG = sgn; setCols(); exPass(); strip(); filtersPass(); emptyCols(); morePass(); tailPass(); }
  }
  /* until the page has used the base filter once, it is drawn again so the first look already hides the test items */
  var first = 1;
  function boot() {
    applyMeta(); if (ALTCH) { try { if (w.novaSearch && w.novaSearch.rebuild) w.novaSearch.rebuild(); } catch (e) { /* kept */ } } setCols(); exPass();
    function watch() { var v = $('novaPageView'); if (v) new MutationObserver(sched).observe(v, { childList: true, subtree: true }); }
    watch(); new MutationObserver(sched).observe(d.body, { childList: true }); new MutationObserver(sched).observe(d.body, { attributes: true, attributeFilter: ['data-active-page'] });
    var lastPg = d.body.dataset.activePage || ''; /* R79 (Nova #6): the stock list starts light every time it opens (100 rows) and never grows past 500 rows in the page; the counters and the search stay on the whole set */
    new MutationObserver(function () { var pg = d.body.dataset.activePage || ''; if (pg === 'products' && lastPg !== 'products') { if (w.__nxLim) w.__nxLim(100); w.__nxOff = 0; setTimeout(function () { var tb = $('novaRows'); if (tb && tb.querySelectorAll('tr').length > 140 && w.__novaProdInc) { var f = $('novaFilter'); w.__novaProdInc(f ? f.value : ''); } }, 350); } lastPg = pg; }).observe(d.body, { attributes: true, attributeFilter: ['data-active-page'] });
    d.addEventListener('click', function (e) { var b = e.target && e.target.closest && e.target.closest('#novaStockMore'), tb = $('novaRows'); if (!b || !tb || tb.querySelectorAll('tr').length < 500) return; e.stopImmediatePropagation(); e.preventDefault(); b.disabled = true; b.textContent = T('الحد الأقصى 500 صف في الشاشة — ضيّق بالبحث أو الفلتر، أو استخدم «آخر الكتالوج»', 'Maximum 500 rows on screen — narrow with search or a filter, or use «End of catalogue»'); }, true);
    w.addEventListener('storage', function () { IDX = null; sched(); }); setInterval(sched, 2500);
    sched(); if (first && $('novaRows') && d.body.dataset.activePage === 'products') { first = 0; fullRender(); }
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', boot); else boot();
})();
