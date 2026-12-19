/* NOVA Rx — COMPETITOR (R36, lazy). What a cashier at a mature competitor's POS gets and ours lacked, on the sale screen:
   1 active-ingredient search + «بدائل بنفس المادة»; 2 customer memory built from the real invoices + points; 3 split payment check;
   4 stock / nearest expiry / shelf on the search rows (one calm line when unknown); 5 strips per box set once with approval;
   6 ready 5% / 10% discounts + points redemption; 7 delivery fee, saved addresses, driver from the sale screen;
   8 test items hidden from the normal search, spelling; 9 concentration groups, maker, last price for the linked customer.
   No money logic of the core lives here except what app/120 asks through window.__nxPts / __nxFee. Vanilla JS, no template literals. */
(function () {
  'use strict';
  if (window.__nx607) return; window.__nx607 = 1;
  var w = window, d = document;
  function $(id) { return d.getElementById(id); }
  function en() { try { return localStorage.getItem('nova-rx-language') === 'en'; } catch (e) { return false; } }
  function T(a, e) { return en() ? e : a; }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]; }); }
  function r2(n) { return Math.round((Number(n) || 0) * 100) / 100; }
  function M(n) { return r2(n).toFixed(2); }
  function J(k, def) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? def : v; } catch (e) { return def; } }
  function K() { return w.__nxK || null; }
  function P() { return (w.NOVA_DEMO && w.NOVA_DEMO.products) || []; }
  var DG = /[٠-٩]/g;
  function nd(s) { return String(s == null ? '' : s).replace(DG, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); }); }
  function QN(v) { return nd(v).toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[\u064B-\u0652]/g, '').replace(/\s+/g, ' ').trim(); }
  var pendS = 0;
  function sched() { if (!pendS) pendS = requestAnimationFrame(function () { pendS = 0; try { pass(); } catch (e) { /* decoration must never break the sale screen */ } }); }

  /* ---------- 8. catalog hygiene: spelling, and test items out of the normal search ---------- */
  var SPELL = [[/ADVACE/g, 'ADVANCE'], [/ادفاس/g, 'ادفانس'], [/\[تجريبي\]/g, '[اختبار]']], fixedFor = null;
  function fixNames() {
    var L = P(); if (!L.length || fixedFor === L.length) return; fixedFor = L.length; var n = 0;
    L.forEach(function (p) { ['name', 'nameAr', 'nameEn'].forEach(function (f) { var v = p[f]; if (typeof v !== 'string') return; SPELL.forEach(function (s) { if (s[0].test(v)) { s[0].lastIndex = 0; v = v.replace(s[0], s[1]); n++; } s[0].lastIndex = 0; }); p[f] = v; }); });
    if (n && w.novaSearch && w.novaSearch.rebuild) { try { w.novaSearch.rebuild(); } catch (e) {} }
  }
  var TESTRE = /\[(اختبار|تجريبي)\]/, REVEAL = /اختبار|تجريبي|منتهي/;
  function isTest(p) { return !!p && (p.test === true || TESTRE.test(String(p.name || ''))); }
  var CSSX = '', PASSES = [];

  /* ---------- 1. active ingredient: search by it, substitutes with the same ingredient ---------- */
  var ING_AR = { 'باراسيتامول': 'paracetamol', 'بارسيتامول': 'paracetamol', 'ايبوبروفين': 'ibuprofen', 'ديكلوفيناك': 'diclofenac', 'اموكسيسيلين': 'amoxicillin', 'ميتفورمين': 'metformin', 'اوميبرازول': 'omeprazole', 'سيتيريزين': 'cetirizine', 'سيتريزين': 'cetirizine', 'اسبرين': 'aspirin', 'كافيين': 'caffeine', 'كودايين': 'codeine', 'بيسوبرولول': 'bisoprolol', 'اتورفاستاتين': 'atorvastatin' };
  var ING_LB = {}, ING_Q = {};
  Object.keys(ING_AR).forEach(function (k) { if (!ING_LB[ING_AR[k]]) ING_LB[ING_AR[k]] = k; ING_Q[QN(k)] = ING_AR[k]; });
  var UNITW = /^(مجم|مج|جم|مل|mg|ml|g|mcg|حبه|حبة|قرص|اقراص|شريط|كبسوله|كبسولة|امبول|علبه|علبة|tab|tabs|cap|caps)$/i;
  function ingNames(p) {
    var g = String((p && (p.generic || p.activeIngredient)) || ''); if (!g.trim()) return [];
    g = nd(g).toLowerCase().replace(/\d+(?:[.,]\d+)?\s*(?:mg|mcg|ug|g|ml|iu|%|مجم|مج|ملجم|جم|مل|وحدة)/g, ' ').replace(/\b(active|tabs?|caps?|hcl|hydrochloride)\b/g, ' ');
    var seen = {}, out = [];
    g.split(/[+\/,&،]|\band\b|\sو\s/).forEach(function (x) { x = x.replace(/\s+/g, ' ').trim(); if (!x) return; x = ING_Q[QN(x)] || x; if (!seen[x]) { seen[x] = 1; out.push(x); } });
    return out.sort();
  }
  function ingKey(p) { return ingNames(p).join('+'); }
  function ingLabel(key) { return key.split('+').map(function (x) { return en() ? x : (ING_LB[x] || x); }).join(' + '); }
  var ix = null;
  function index() {
    var L = P(), sig = L.length + '|' + (L.length ? L[L.length - 1].id : '');
    if (ix && ix.sig === sig) return ix;
    ix = { sig: sig, byKey: {}, byName: {} };
    L.forEach(function (p) { var ns = ingNames(p); if (!ns.length) return; (ix.byKey[ns.join('+')] = ix.byKey[ns.join('+')] || []).push(p); ns.forEach(function (n) { (ix.byName[n] = ix.byName[n] || []).push(p); }); });
    return ix;
  }
  function qIng(qn) { /* the typed words are an active ingredient we hold data for */
    var ws = qn.split(' ').filter(function (t) { return t && !/^[0-9.]+$/.test(t) && !UNITW.test(t) && !REVEAL.test(t); });
    if (ws.length !== 1) return null; var t = ws[0], name = ING_Q[t] || (/^[a-z]+$/.test(t) ? t : '');
    if (!name || !index().byName[name]) return null; return { name: name, label: en() ? name : (ING_LB[name] || name) };
  }
  function stk(p) { try { var v = typeof w.novaStockNow === 'function' ? w.novaStockNow(p) : p.stock; return v === null || v === undefined || v === '' ? NaN : Number(v); } catch (e) { return NaN; } }
  function gone(p) { var s = stk(p); return isFinite(s) && s <= 0; } /* known to be out (or only expired lots): never an unknown */
  function strOf(p) { try { return nd(w.novaSearch && w.novaSearch.extractStrength ? w.novaSearch.extractStrength(p) : '').replace(/\s+/g, ' ').trim(); } catch (e) { return ''; } }
  function strVal(s) { var m = /(\d+(?:\.\d+)?)/.exec(s || ''); return m ? Number(m[1]) : null; }
  var PACKW = /^(حبه|حبة|قرص|اقراص|أقراص|شريط|كبسوله|كبسولة|امبول|أمبول|علبه|علبة|كيس|مل|مجم|مج|جم|mg|ml|g|tab|tabs|cap|caps)$/i;
  function famOf(p) {
    var n = String(p.name || '').replace(/\[[^\]]*\]/g, ' ').replace(/\s*\(.*$/, ''), w2 = [];
    nd(n).replace(/[(),،]/g, ' ').split(/\s+/).forEach(function (t) { t = t.replace(/\.+$/, ''); if (t && !/[0-9]/.test(t) && !PACKW.test(QN(t))) w2.push(t); });
    return w2.join(' ');
  }
  var LR = { arr: null, heads: {}, subFrom: -1, subFor: null, noData: null, ing: null };
  function build(ms, q) {
    var qn = QN(q), rev = REVEAL.test(qn) || /^[0-9]{4,}$/.test(qn), arr = (ms || []).filter(function (p) { return rev || !isTest(p); }), heads = {}, have = {};
    LR = { arr: null, heads: heads, subFrom: -1, subFor: null, noData: null, ing: null, q: qn };
    arr.forEach(function (p) { have[p.id] = 1; });
    var ig = /^[0-9]{4,}$/.test(qn) ? null : qIng(qn);
    if (ig) { (index().byName[ig.name] || []).forEach(function (p) { if (!have[p.id] && (rev || !isTest(p)) && arr.length < 40) { have[p.id] = 1; arr.push(p); } }); }
    /* 9. one heading per concentration when the same product comes in more than one */
    var fams = {}, ord = [];
    arr.forEach(function (p) { var f = famOf(p) || String(p.id); if (!fams[f]) { fams[f] = []; ord.push(f); } fams[f].push(p); });
    var out = [], multi = ord.some(function (f) { var vs = {}; fams[f].forEach(function (p) { var s = strVal(strOf(p)); if (s != null) vs[s] = 1; }); return Object.keys(vs).length > 1; });
    ord.forEach(function (f) {
      var L = fams[f], vals = {}; L.forEach(function (p) { var s = strVal(strOf(p)); if (s != null) vals[s] = 1; });
      if (!multi) { L.forEach(function (p) { out.push(p); }); return; } /* one heading per product + concentration, but only when some product in the list comes in more than one concentration */
      L.sort(function (a, b) { var x = strVal(strOf(a)), y = strVal(strOf(b)); return (x == null ? 1e9 : x) - (y == null ? 1e9 : y) || (Number(a.price) || 0) - (Number(b.price) || 0); });
      var last = null; L.forEach(function (p) { var s = strOf(p); if (s !== last) { heads[out.length] = (heads[out.length] || []); heads[out.length].push(['conc', f + (s ? ' — ' + s : '')]); last = s; } out.push(p); });
    });
    arr = out;
    if (ig) { LR.ing = ig; heads[0] = (heads[0] || []); heads[0].unshift(['ing', T('المادة الفعالة: ', 'Active ingredient: ') + ig.label + ' — ' + arr.length + T(' صنف', ' items')]); }
    else {
      var focus = null; for (var i = 0; i < Math.min(3, arr.length); i++) if (gone(arr[i])) { focus = arr[i]; break; }
      if (focus) {
        var key = ingKey(focus);
        if (!key) LR.noData = focus;
        else {
          var fs = strVal(strOf(focus)), subs = (index().byKey[key] || []).filter(function (p) { return p.id !== focus.id && !have[p.id] && !gone(p) && (rev || isTest(focus) || !isTest(p)); });
          subs.sort(function (a, b) { var ka = stk(a) > 0 ? 0 : 1, kb = stk(b) > 0 ? 0 : 1, ea = fs != null && strVal(strOf(a)) === fs ? 0 : 1, eb = fs != null && strVal(strOf(b)) === fs ? 0 : 1; return ka - kb || ea - eb || (Number(a.price) || 0) - (Number(b.price) || 0); });
          subs = subs.slice(0, 6);
          LR.subFor = { p: focus, key: key, n: subs.length };
          if (subs.length) { LR.subFrom = arr.length; arr = arr.concat(subs); }
        }
      }
    }
    LR.arr = arr; return arr;
  }
  function wrapRank() {
    var o = w.novaRankSuggest; if (typeof o !== 'function') return false; if (o.__nx7) return true;
    var f = function (ms, q) { var base = ms; try { base = o(ms, q) || ms; return build(base, q); } catch (e) { LR.arr = null; return base; } };
    f.__nx7 = 1; w.novaRankSuggest = f; return true;
  }

  /* ---------- 4 + 9. search rows: shelf, maker, last price for the linked customer, a calm low-stock mark, headings ---------- */
  var custIdx = { id: null, n: -1, map: {} };
  function custSales(c) {
    if (!c || !w.novaSales) return [];
    var ph = String(c.phone || '').replace(/\D/g, '');
    return (w.novaSales.list() || []).filter(function (s) { return s && s.status === 'final' && ((c.id != null && String(s.customerId) === String(c.id)) || (ph && String(s.phone || '').replace(/\D/g, '') === ph)); });
  }
  function lastBuys(c) { /* barcode -> newest price + date of what THIS customer bought (read from the real invoices) */
    var all = w.novaSales ? w.novaSales.list().length : 0;
    if (custIdx.id === (c && c.id) && custIdx.n === all) return custIdx.map;
    var m = {}; custSales(c).sort(function (a, b) { return Date.parse(a.at) - Date.parse(b.at); }).forEach(function (s) { (s.lines || []).forEach(function (l) { var k = String(l.barcode || l.name); m[k] = { price: Number(l.price) || 0, at: s.at }; }); });
    custIdx = { id: c && c.id, n: all, map: m }; return m;
  }
  function dayOf(at) { return String(at || '').slice(0, 10); }
  var LOW = 5;
  function decorate() {
    var box = $('suggestionsBox'); if (!box || !box.classList.contains('open')) return;
    var rows = [].slice.call(box.querySelectorAll('.suggestion-item')), arr = LR.arr;
    [].forEach.call(box.querySelectorAll('.nx-gh,.nx-nodata'), function (n) { n.remove(); });
    if (box.dataset.mode !== 'PRODUCT') return;
    if (!rows.length) { /* nothing found: the same calm sentence + the shortage button the core already draws */
      var sb = box.querySelector('#novaShortageBtn'); if (sb && !box.querySelector('.nx-nodata')) { var nd0 = d.createElement('div'); nd0.className = 'nx-nodata'; nd0.setAttribute('role', 'note'); nd0.textContent = T('مفيش دواء بالاسم ده، ومفيش بيانات مادة فعالة للصنف ده علشان نعرض له بدائل. تقدر تسجّله نقص.', 'No medicine with this name, and no active-ingredient data to offer substitutes. You can record it as a shortage.'); sb.parentNode.parentNode.insertBefore(nd0, sb.parentNode); }
      return;
    }
    if (!arr || arr.length !== rows.length) return;
    box.classList.toggle('nx-grouped', Object.keys(LR.heads).some(function (k) { return LR.heads[k].some(function (h) { return h[0] === 'conc'; }); }));
    var cust = w.novaAttachedCustomer, lb = cust ? lastBuys(cust) : null;
    rows.forEach(function (r, i) {
      var p = arr[i]; if (!p) return;
      var hs = (LR.heads[i] || []).slice(); if (i === LR.subFrom && LR.subFor) { var f = LR.subFor; hs.push(['sub', T('بدائل بنفس المادة (' + ingLabel(f.key) + ') — «' + String(f.p.name).replace(/\s*\(.*$/, '') + '» ' + (stk(f.p) <= 0 ? 'مش متاح' : 'غير متاح'), 'Same active ingredient (' + ingLabel(f.key) + ') — «' + String(f.p.name).replace(/\s*\(.*$/, '') + '» is not available')]); }
      hs.forEach(function (h) { var e = d.createElement('div'); e.className = 'nx-gh nx-gh-' + h[0]; e.textContent = h[1]; box.insertBefore(e, r); });
      var tx = r.querySelector('.sugg-product-text'); if (!tx) return;
      var old = tx.querySelector('.nx-sub2'); if (old) old.remove();
      var bits = [], shelf = p.shelf || p.rack || p.location || (/^رف|shelf/i.test(String(p.category || '')) ? p.category : ''), mk = p.manufacturer || p.company || p.maker;
      if (shelf) bits.push('<span class="nx-shelf">' + E(/^رف/.test(shelf) ? shelf : T('رف ', 'Shelf ') + shelf) + '</span>');
      if (mk) bits.push('<span class="nx-mk">' + E(mk) + '</span>');
      var k = lb && (lb[String(p.barcode)] || null); if (k) bits.push('<span class="nx-lp">' + T('آخر مرة: ', 'Last: ') + '<bdi dir="ltr">' + M(k.price) + '</bdi> · ' + E(dayOf(k.at)) + '</span>');
      var sv = stk(p); if (isFinite(sv) && sv > 0 && sv <= LOW) bits.push('<span class="nx-low">' + T('قرب يخلص (' + sv + ')', 'running low (' + sv + ')') + '</span>');
      if (bits.length) { var s2 = d.createElement('div'); s2.className = 'nx-sub2'; s2.innerHTML = bits.join(' · '); tx.appendChild(s2); }
    });
    if (LR.subFor && LR.subFrom < 0) { var nt = d.createElement('div'); nt.className = 'nx-nodata'; nt.setAttribute('role', 'note'); nt.textContent = T('مفيش بدائل متاحة بنفس المادة (' + ingLabel(LR.subFor.key) + ').', 'No available substitute with the same active ingredient (' + ingLabel(LR.subFor.key) + ').'); box.insertBefore(nt, rows[rows.length - 1].nextSibling); }
    if (LR.noData) { var n2 = d.createElement('div'); n2.className = 'nx-nodata'; n2.setAttribute('role', 'note'); n2.textContent = T('الصنف ده مش متاح ومفيش له بيانات مادة فعالة، فمفيش بدائل أعرضها. تقدر تسجّله نقص.', 'This item is not available and has no active-ingredient data, so no substitutes can be shown. You can record a shortage.'); box.insertBefore(n2, rows[rows.length - 1].nextSibling);
      if (!box.querySelector('#novaShortageBtn')) { var wrap = d.createElement('div'); wrap.className = 'nx-nodata'; wrap.innerHTML = '<button type="button" class="btn btn-secondary" id="novaShortageBtn" style="min-height:44px">' + T('سجّل نقص', 'Record shortage') + '</button>'; box.insertBefore(wrap, n2.nextSibling); } }
    var un = box.querySelector('.nx-unk-note'), hint = box.querySelector('.nx-more-hint'); if (un && un.nextSibling !== hint && un !== box.lastElementChild) box.insertBefore(un, hint || null); /* the one calm «unconfirmed» line sits UNDER the list */
  }

  /* ---------- 2. customer memory built from the customer's real invoices ---------- */
  function debtOf(c) { try { var l = w.NovaCredit && w.NovaCredit.createCreditLedger(localStorage, 'nova.credit'); var v = l && c && c.id != null ? Number(l.balance(String(c.id))) : 0; return v > 0.004 ? v : 0; } catch (e) { return 0; } }
  function hist(c) {
    var S = custSales(c), pts = 0, last = 0, items = {}, now = Date.now();
    S.forEach(function (s) {
      var net = Math.max(0, (Number(s.total) || 0) - (Number(s.deliveryFee) || 0)); pts += Math.floor(net / 10 + 1e-9) - (Number(s.pointsRedeemed) || 0);
      var t = Date.parse(s.at); if (t > last) last = t;
      (s.lines || []).forEach(function (l) { var k = String(l.barcode || l.name), it = items[k] || (items[k] = { name: l.name, barcode: l.barcode, n: 0, at: 0, price: 0 }); it.n += 1; if (t >= it.at) { it.at = t; it.price = Number(l.price) || 0; } });
    });
    var list = Object.keys(items).map(function (k) { var it = items[k]; it.days = Math.floor((now - it.at) / 864e5); it.refill = it.n >= 2 || it.days >= 25; return it; }).sort(function (a, b) { return b.at - a.at; });
    return { visits: S.length, points: Math.max(0, pts), last: last, items: list, debt: debtOf(c) };
  }
  w.novaCustMemory = hist; /* the one reader of a customer's visits / points / purchases (tests + other screens) */
  var memSig = '';
  function prodByCode(code) { var L = P(); for (var i = 0; i < L.length; i++) if (String(L[i].barcode) === String(code)) return L[i]; return null; }
  function custSync() {
    var c = w.novaAttachedCustomer; if (!c) { memSig = ''; return; }
    var h = hist(c), box = $('pastInvoicesContainer'), q = ($('historySearchInput') && $('historySearchInput').value || '').trim().toLowerCase();
    c.visits = h.visits; c.points = h.points;
    var cv = $('custCardVisits'), cp = $('custCardPoints'); if (cv && cv.textContent !== String(h.visits)) cv.textContent = h.visits; if (cp && cp.textContent !== String(h.points)) cp.textContent = h.points;
    if (!box) return;
    var sig = [c.id, h.visits, h.points, h.debt, h.items.length, q, en() ? 'e' : 'a'].join('|'); if (sig === memSig && box.querySelector('.nx-mem')) return; memSig = sig;
    var html = '<div class="nx-mem"><span>' + T('زيارات ', 'Visits ') + '<b>' + h.visits + '</b></span><span>' + T('نقاط ', 'Points ') + '<b>' + h.points + '</b></span>' + (h.debt ? '<span class="nx-debt">' + T('عليه ', 'Owes ') + '<b dir="ltr">' + M(h.debt) + '</b>' + T(' ج.م', ' EGP') + '</span>' : '') + (h.last ? '<span>' + T('آخر زيارة ', 'Last visit ') + '<bdi dir="ltr">' + E(dayOf(new Date(h.last).toISOString())) + '</bdi></span>' : '') + '</div>';
    var rows = h.items.filter(function (it) { return !q || String(it.name).toLowerCase().indexOf(q) >= 0; }).slice(0, 30);
    if (!rows.length) html += '<div class="cust-purchase-empty">' + T(h.items.length ? 'مفيش منتجات مطابقة' : 'مفيش مشتريات سابقة', h.items.length ? 'No matching products' : 'No purchases yet') + '</div>';
    html += rows.map(function (it) {
      var p = prodByCode(it.barcode);
      return '<div class="cust-purchase-row"><div class="cust-purchase-info"><div class="cust-purchase-name" dir="auto">' + E(it.name) + '</div><div class="cust-purchase-meta" dir="auto"><span>' + T('آخر شراء: ', 'Last: ') + E(dayOf(new Date(it.at).toISOString())) + '</span>' + (it.n > 1 ? '<span>' + it.n + T(' مرات', ' times') + '</span>' : '') + (it.refill ? '<span class="nx-refill">' + T('ممكن يكون معاد إعادة صرفه', 'May be due for a refill') + '</span>' : '') + '</div></div><div class="cust-purchase-side"><span class="cust-purchase-price">' + M(it.price) + ' EGP</span>' + (p ? '<button class="btn-add-history" type="button" data-prod-id="' + E(p.id) + '" title="' + T('إضافة للفاتورة بالسعر الحالي', 'Add at the current price') + '" aria-label="' + T('إضافة ', 'Add ') + E(it.name) + '">+</button>' : '') + '</div></div>';
    }).join('');
    box.innerHTML = html;
  }
  CSSX += 'html.nx-sale-bar body #nxCustLine #novaCustCard .ncc-badges:not(#ux0#ux1#ux2#ux3#ux4#ux5)>.nx-pts-chip:not(#ux0#ux1#ux2#ux3#ux4#ux5){display:inline-flex!important;background:#e8f1f8!important;color:#0b6ea8!important;border:0!important;border-radius:8px!important;padding:3px 10px!important;font:700 13px Cairo,sans-serif!important}';

  /* ---------- preview-only test items (never on the real pharmacy link): the paracetamol family + one of each stock state ---------- */
  var FAMILY = [ /* barcode, name, price, generic, stock(null = lots), lot, expiry days, qty, maker, shelf */
    ['6229900360001', '[اختبار] بانادول 500 مجم 20 قرص', 25, 'Paracetamol', null, 'PA', 400, 40, 'مصنّع تجريبي أ', 'رف A1'],
    ['6229900360002', '[اختبار] بانادول 1000 مجم 20 قرص', 40, 'Paracetamol', null, 'PB', 300, 25, 'مصنّع تجريبي أ', 'رف A1'],
    ['6229900360003', '[اختبار] أدول 500 مجم 20 قرص', 22, 'Paracetamol', null, 'PC', 200, 3, 'مصنّع تجريبي ب', 'رف A2'],
    ['6229900360004', '[اختبار] سيتامول 500 مجم 20 قرص', 18, 'Paracetamol', 0, '', 0, 0, 'مصنّع تجريبي ج', 'رف A3'],
    ['6229900360005', '[اختبار] ريفانين 500 مجم 20 قرص', 16, 'Paracetamol', null, 'PE', -30, 10, 'مصنّع تجريبي ج', 'رف A3'],
    ['6229900360006', '[اختبار] بروفين 400 مجم 20 قرص', 30, 'Ibuprofen', null, 'PF', 300, 50, 'مصنّع تجريبي د', 'رف B1'],
    ['6229900360007', '[اختبار] كافيمول 20 قرص', 35, 'Paracetamol + Caffeine', null, 'PG', 300, 30, 'مصنّع تجريبي د', 'رف B2'],
    ['6229900360008', '[اختبار] شريط تجريبي 24 قرص', 48, '', null, 'PH', 300, 12, 'مصنّع تجريبي هـ', 'رف C1']
  ];
  function seed() {
    if (!/nova-rx-fb1218/.test(location.hostname)) return true;
    var C = w.novaCatalogApi, S = w.novaStock; if (!C || !C.addItem || !S || !S.addLot || !S.keyOf || !w.NOVA_DEMO || !w.NOVA_DEMO.products) return false;
    var day = function (n) { return new Date(Date.now() + n * 864e5).toISOString().slice(0, 10); };
    FAMILY.forEach(function (x) {
      var p = prodByCode(x[0]);
      if (!p) { try { var inp = { name: x[1], barcode: x[0], price: x[2], pack: 'علبة', generic: x[3] }; if (x[4] === 0) inp.stock = 0; p = C.addItem(inp).item; } catch (e) { return; } }
      if (!p) return; p.generic = x[3]; p.manufacturer = x[8]; p.shelf = x[9];
      if (x[4] === null) { var k = S.keyOf(p); if (!S.hasLots(k)) S.addLot({ key: k, name: p.name, lot: x[5], expiry: day(x[6]), qty: x[7], cost: 5 }); }
    });
    /* the real paracetamol family gets its active ingredient on the preview only (a test seed; the real catalog carries none yet) */
    var REAL = [[/^باراسيتامول/, 'Paracetamol'], [/^بانادول (24|ادفانس|ادفاس)/, 'Paracetamol'], [/^بانادول (ايكسترا|اكسترا)/, 'Paracetamol + Caffeine']];
    P().forEach(function (p) { if (isTest(p) || p.generic) return; var nm = QN(p.name); REAL.forEach(function (r) { if (r[0].test(nm.replace(/^\(?/, ''))) { p.generic = r[1]; p.genericSeed = 'preview'; } }); });
    ix = null; return true;
  }
  var CSS = '#suggestionsBox.nx-grouped .nx-clash-note{display:none!important}#suggestionsBox .nx-gh{padding:6px 16px;font:700 13px/1.3 Cairo,sans-serif;background:#eef3f8;color:#0b4f78;border-bottom:1px solid #dfe7ef}'
    + '#suggestionsBox .nx-gh-sub{background:#fff4e5;color:#7a4a00;border-bottom-color:#f2c27a}#suggestionsBox .nx-gh-ing{background:#e6f3fa}'
    + '#suggestionsBox .nx-sub2{font:600 12px/1.3 Cairo,sans-serif;color:#566270;margin-top:2px}#suggestionsBox .nx-low{font-style:normal;color:#8a5300;font-weight:700}'
    + '#suggestionsBox .nx-nodata{padding:8px 16px;font:600 13px/1.4 Cairo,sans-serif;color:#566270;background:#f4f6f8;text-align:center;border-top:1px solid #e6eaef}'
    + '#pastInvoicesContainer .nx-mem{display:flex;gap:14px;flex-wrap:wrap;padding:4px 6px 8px;font:600 13px/1.3 Cairo,sans-serif;color:#aab1bb}#pastInvoicesContainer .nx-mem b{color:#e8eef3}'
    + '#pastInvoicesContainer .nx-mem .nx-debt,#pastInvoicesContainer .nx-mem .nx-debt b{color:#ff8a8f}#pastInvoicesContainer .nx-refill{color:#e8b75c;font-weight:700}';
  function css() { if ($('nx607css')) return; var s = d.createElement('style'); s.id = 'nx607css'; s.textContent = CSS + CSSX; d.head.appendChild(s); }

  /* ---------- 6 + 7. what the core's totals ask us for: points redeemed, delivery fee ---------- */
  var X = { pts: 0, applied: 0, fee: 0, drv: '', drvName: '', cid: null };
  function cust() { return w.novaAttachedCustomer || null; }
  function dlvOn() { var sw = $('novaDlvSwitch'); return !!sw && sw.classList.contains('on'); }
  var balMemo = { k: '', v: 0 };
  function balance(c) { if (!c) return 0; var k = c.id + '|' + (w.novaSales ? w.novaSales.list().length : 0); if (balMemo.k !== k) balMemo = { k: k, v: hist(c).points }; return balMemo.v; }
  w.__nxPts = function (base) { /* one point = one pound off, never more than 10% of the invoice, never more than the customer holds */
    var c = cust(); if (!c || X.pts <= 0) { X.applied = 0; return 0; }
    var v = Math.max(0, Math.min(X.pts, balance(c), Math.floor(base * 0.10 + 1e-9))); X.applied = v; return v;
  };
  w.__nxFee = function () { return dlvOn() ? Math.max(0, r2(X.fee)) : 0; };
  function recalc() { if (w.novaRecalc) w.novaRecalc(); }
  function stamp(sale) {
    var c = cust(), fee = dlvOn() ? r2(X.fee) : 0, tot = Number(sale.total) || 0;
    if (dlvOn()) { sale.deliveryFee = fee; var a = String(w.__nxDlvAddr || '').trim(); if (a) sale.deliveryAddress = a; if (X.drv) { sale.driverId = X.drv; sale.driverName = X.drvName; } }
    if (c && X.applied > 0) sale.pointsRedeemed = X.applied;
    if (c) sale.pointsEarned = Math.max(0, Math.floor(Math.max(0, tot - fee) / 10 + 1e-9));
  }
  function wrapSales() {
    var S = w.novaSales; if (!S || typeof S.add !== 'function') return false; if (S.add.__nx7) return true;
    var o = S.add, f = function (sale, opts) { try { stamp(sale); } catch (e) { /* the sale is never blocked by a stamp */ } return o.call(this, sale, opts); }; f.__nx7 = 1; S.add = f; return true;
  }
  var ASG = 'nova-rx-dlv-assign-v1', asgBusy = 0;
  function tryAssign() { /* the driver chosen on the sale screen is assigned as soon as the delivery server has the job */
    var q = J(ASG, []); if (!q.length || asgBusy || !w.novaDelivery || !w.novaDelivery.board) return;
    var b = w.novaDelivery.board(); if (!b || !b.jobs) { if (w.novaDelivery.load) w.novaDelivery.load(); return; }
    var next = [], todo = null;
    q.forEach(function (x) { var j = b.jobs.filter(function (y) { return y.invoiceId === x.invoiceId || (x.no && y.invoiceNo === x.no); })[0]; if (j && !todo) todo = { j: j, x: x }; else if (!j && Date.now() - x.at < 36e5) next.push(x); else if (j && todo) next.push(x); });
    try { localStorage.setItem(ASG, JSON.stringify(next)); } catch (e) {}
    if (todo) { asgBusy = 1; Promise.resolve(w.novaDelivery.assign(todo.j.id, todo.x.driverId)).then(function () { asgBusy = 0; }, function () { asgBusy = 0; }); }
    else if (next.length && w.novaDelivery.load) w.novaDelivery.load();
  }
  w.addEventListener('nova:invoice-completed', function (ev) {
    var no = ev && ev.detail && ev.detail.id, sale = null;
    try { var l = w.novaSales.list(); for (var i = 0; i < l.length; i++) if (String(l[i].number) === String(no)) { sale = l[i]; break; } } catch (e) {}
    if (sale && sale.deliveryAddress && sale.customerId != null) addrSave({ id: sale.customerId }, sale.deliveryAddress);
    if (sale && sale.driverId) { var q = J(ASG, []); q.push({ invoiceId: sale.id, no: String(sale.number), driverId: sale.driverId, at: Date.now() }); try { localStorage.setItem(ASG, JSON.stringify(q)); } catch (e2) {} setTimeout(tryAssign, 1200); }
    X.pts = 0; X.applied = 0; X.fee = 0; X.drv = ''; X.drvName = ''; balMemo.k = ''; var fi = $('nxDlvFee'); if (fi) fi.value = ''; var ds = $('nxDlvDrv'); if (ds) ds.value = ''; setTimeout(recalc, 50);
  });
  PASSES.push(function () { wrapSales(); tryAssign(); var c = cust(), id = c ? c.id : null; if (X.cid !== id) { X.cid = id; if (X.pts) { X.pts = 0; recalc(); } } });

  /* ---------- 6. ready discounts + points redemption: a window beside the pay column (nothing in the column moves) ---------- */
  function discPaint() {
    var sb = $('nxSaleBar'), open = !!sb && sb.classList.contains('nx-disc-open') && !!w.novaCartLines && w.novaCartLines().length > 0, win = $('nxDiscPre');
    if (!open) { if (win) win.hidden = true; return; }
    var c = cust(), bal = c ? balance(c) : 0, base = parseFloat(String(($('displaySubtotal') || {}).textContent || '').replace(/[^0-9.]/g, '')) || 0, cap = Math.floor(base * 0.10 + 1e-9);
    if (!win) {
      win = d.createElement('div'); win.id = 'nxDiscPre'; win.setAttribute('role', 'group'); win.setAttribute('aria-label', T('خصومات جاهزة', 'Ready discounts')); d.body.appendChild(win);
      win.addEventListener('mousedown', function (e) { if (e.target.closest('button')) e.preventDefault(); }); /* the discount field keeps the cursor */
      win.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return; var i = $('uxDiscOne');
        if (b.hasAttribute('data-pre') && i) { i.value = b.getAttribute('data-pre') + '%'; i.dispatchEvent(new Event('input', { bubbles: true })); setTimeout(function () { i.blur(); }, 0); }
        else if (b.hasAttribute('data-pts')) { X.pts = X.pts > 0 ? 0 : balance(cust()); balMemo.k = ''; recalc(); discPaint(); if (X.pts > 0 && X.applied <= 0) { X.pts = 0; var tt = w.showToast; if (tt) tt(T('النقاط مش كفاية لقيمة بجنيه على الفاتورة دي (الحد 10% من الفاتورة).', 'Not enough for one pound on this invoice (the limit is 10% of the invoice).'), 'error'); } else if (i) setTimeout(function () { i.blur(); }, 0); }
      });
    }
    var pts = X.pts > 0 ? '<button type="button" data-pts="1" class="on">' + T('إلغاء استبدال النقاط (' + X.applied + ' ج.م)', 'Cancel points (' + X.applied + ' EGP)') + '</button>' : (bal > 0 ? '<button type="button" data-pts="1">' + T('استبدال نقاط (' + bal + ' نقطة — لحد ' + Math.min(bal, cap) + ' ج.م)', 'Redeem points (' + bal + ' pts — up to ' + Math.min(bal, cap) + ' EGP)') + '</button>' : '');
    var h = '<button type="button" data-pre="5">5%</button><button type="button" data-pre="10">10%</button>' + pts;
    if (win.__h !== h) { win.__h = h; win.innerHTML = h; }
    win.hidden = false;
    var dc = $('discountControls'), r = dc && dc.getBoundingClientRect(), cr = sb.getBoundingClientRect(), z = sb.offsetWidth ? cr.width / sb.offsetWidth : 1, W = 250, st = win.style;
    if (!r) return; var re = w.__nxRowsEnd ? w.__nxRowsEnd() : 0, top = Math.max(r.top, re ? re + 10 : r.top), wh = win.getBoundingClientRect().height; top = Math.max(8, Math.min(top, innerHeight - 12 - wh)); /* never over an invoice line (R23 rule) */
    st.position = 'fixed'; st.top = (top / z) + 'px'; st.left = Math.max(8, (cr.left - 12 - W * z) / z) + 'px'; st.right = 'auto'; st.width = W + 'px';
  }
  PASSES.push(discPaint);
  w.addEventListener('resize', function () { sched(); });
  CSSX += '#nxDiscPre{z-index:1200;display:flex;flex-wrap:wrap;gap:8px;padding:10px;background:#fff;border:1px solid #dfe4ea;border-radius:14px;box-shadow:0 8px 24px rgba(15,23,42,.18);box-sizing:border-box;direction:rtl}#nxDiscPre[hidden]{display:none}'
    + '#nxDiscPre button{flex:1 1 90px;min-height:44px;border:1px solid #cfd6de;border-radius:10px;background:#f6f8fa;color:#0b4f78;font:700 15px Cairo,sans-serif;cursor:pointer}#nxDiscPre button[data-pts]{flex:1 1 100%;font-size:14px}#nxDiscPre button.on{background:#e6f3fa;border-color:#0b6fa4}';

  /* ---------- 7. delivery from the sale screen: fee (default 0), saved addresses, a driver — beside the pay column, under the address field ---------- */
  var AK = 'nova-rx-cust-addr-v1';
  function addrList(c) {
    if (!c) return []; var m = J(AK, {}), l = (m[String(c.id)] || []).slice(); [c.address, c.area].forEach(function (a) { a = String(a || '').trim(); if (a && l.indexOf(a) < 0) l.push(a); }); return l;
  }
  function addrSave(c, a) { a = String(a || '').trim(); if (!c || !a) return; var m = J(AK, {}), l = m[String(c.id)] || []; if (l.indexOf(a) >= 0) return; l.unshift(a); m[String(c.id)] = l.slice(0, 8); try { localStorage.setItem(AK, JSON.stringify(m)); } catch (e) {} }
  function dlvPaint() {
    var win = $('nxDlvX'), da = $('nxDlvAddr'), on = dlvOn(), c = cust();
    if (!on || !da || da.hidden) { if (win) win.hidden = true; return; }
    if (!win) {
      win = d.createElement('div'); win.id = 'nxDlvX'; d.body.appendChild(win);
      win.innerHTML = '<label>' + T('رسم التوصيل', 'Delivery fee') + '<input id="nxDlvFee" type="text" inputmode="decimal" dir="ltr" autocomplete="off" placeholder="0"></label>'
        + '<label>' + T('عناوين العميل', 'Saved addresses') + '<select id="nxDlvSaved"></select></label>'
        + '<label>' + T('الطيار', 'Driver') + '<select id="nxDlvDrv"></select></label>';
      var fi = win.querySelector('#nxDlvFee');
      fi.addEventListener('input', function () { var v = nd(fi.value).replace(/[٫,]/g, '.').replace(/[^0-9.]/g, ''); if (v !== fi.value) fi.value = v; X.fee = Number(v) > 0 ? r2(Number(v)) : 0; recalc(); });
      fi.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); var s = $('mainSearchInput'); if (s) s.focus(); } });
      win.querySelector('#nxDlvSaved').addEventListener('change', function () { var v = this.value; if (!v) return; var inp = $('nxDlvAddr'); if (inp) { inp.value = v; inp.dispatchEvent(new Event('input', { bubbles: true })); } this.value = ''; });
      win.querySelector('#nxDlvDrv').addEventListener('change', function () { X.drv = this.value; X.drvName = this.value ? this.options[this.selectedIndex].textContent : ''; });
      if (w.novaDelivery && w.novaDelivery.load) { try { Promise.resolve(w.novaDelivery.load()).then(function () { sched(); }, function () {}); } catch (e) {} setTimeout(sched, 1500); }
    }
    win.hidden = false;
    var sv = win.querySelector('#nxDlvSaved'), al = addrList(c), sk = al.join('\n') + '|' + (c ? c.id : '');
    if (sv.__k !== sk) { sv.__k = sk; sv.innerHTML = '<option value="">' + (al.length ? T('اختار عنوان محفوظ…', 'Pick a saved address…') : T('مفيش عناوين محفوظة', 'No saved addresses')) + '</option>' + al.map(function (a) { return '<option value="' + E(a) + '">' + E(a) + '</option>'; }).join(''); sv.disabled = !al.length; }
    var dv = win.querySelector('#nxDlvDrv'), b = w.novaDelivery && w.novaDelivery.board && w.novaDelivery.board(), ds = b && b.drivers ? b.drivers.filter(function (x) { return x.active; }) : [], dk = ds.map(function (x) { return x.id + ':' + x.name; }).join('|');
    if (dv.__k !== dk) { dv.__k = dk; var cur = dv.value; dv.innerHTML = '<option value="">' + (ds.length ? T('من غير طيار دلوقتي', 'No driver yet') : T('مفيش طيارين متاحين', 'No drivers available')) + '</option>' + ds.map(function (x) { return '<option value="' + E(x.id) + '">' + E(x.name) + '</option>'; }).join(''); dv.value = cur; dv.disabled = !ds.length; }
    var cr = $('nxSaleBar').getBoundingClientRect(), z = $('nxSaleBar').offsetWidth ? cr.width / $('nxSaleBar').offsetWidth : 1, ar = da.getBoundingClientRect(), st = win.style, h = win.getBoundingClientRect().height, top = Math.min(ar.bottom + 6 * z, innerHeight - 12 - h);
    st.position = 'fixed'; st.top = (Math.max(8, top) / z) + 'px'; st.left = ((cr.left - 12 - 340 * z) / z) + 'px'; st.right = 'auto'; st.width = '340px';
  }
  PASSES.push(dlvPaint);
  CSSX += '#nxDlvX{z-index:1190;display:flex;flex-direction:column;gap:8px;padding:10px;background:#fff;border:1px solid #dfe4ea;border-radius:14px;box-shadow:0 8px 24px rgba(15,23,42,.14);box-sizing:border-box;direction:rtl}#nxDlvX[hidden]{display:none}'
    + '#nxDlvX label{display:flex;align-items:center;justify-content:space-between;gap:10px;font:600 14px Cairo,sans-serif;color:#3a4550}#nxDlvX input,#nxDlvX select{width:200px;min-height:44px;box-sizing:border-box;border:1px solid #cfd6de;border-radius:10px;padding:6px 10px;font:600 15px Cairo,sans-serif;background:#fff;color:#1b2430}';

  /* ---------- 5. strips per box: entered ONCE, with an owner / manager approval, saved for the item ---------- */
  function popProd(pop) { var id = pop && pop.dataset.id, L = P(); for (var i = 0; i < L.length; i++) if (String(L[i].id) === String(id)) return L[i]; return null; }
  function stripsAsk(prod, tabs, sp) {
    var k = K(); if (!k) return Promise.resolve(null);
    var nm = String(prod && prod.name || '').replace(/\s*\(.*$/, '');
    return k.askAct(T('اعتماد صاحب / مدير', 'Owner / manager approval'), T('ضبط عدد شرايط العلبة للصنف «' + nm + '»: ' + sp + ' شرايط في علبة فيها ' + tabs + ' قرص.\nبيتحفظ للصنف مرة واحدة والمعتمد لازم يكون شخص غير الكاشير الحالي.', 'Set the strips per box for «' + nm + '»: ' + sp + ' strips in a box of ' + tabs + ' tablets.\nIt is saved for the item once; the approver must not be the current cashier.'), 'strips').then(function (ap) {
      if (ap) { if (k.KIND && !k.KIND.strips) k.KIND.strips = ['ضبط عدد شرايط صنف باعتماد', 'Strips per box set (approved)']; k.record(['strips', { r: nm + ' → ' + sp + T(' شريط / ', ' strips / ') + tabs + T(' قرص', ' tablets'), by: k.who(), ap: ap.approvedBy, unv: !!ap.unverified }, Date.now()]); }
      return ap;
    });
  }
  d.addEventListener('submit', function (e) { /* first set-up window: the strips count (when given) waits for the approval */
    var f = e.target; if (!f || !f.classList || !f.classList.contains('nx-pk-setup')) return;
    if (f.__nxOk) { f.__nxOk = 0; return; }
    var rd = function (id) { var v = nd(String((f.querySelector(id) || {}).value || '')).trim(); return v === '' ? 0 : (/^\d{1,3}$/.test(v) ? Number(v) : -1); };
    var t = rd('#nxPkTabs'), sp = rd('#nxPkStrips'); if (sp <= 1 || t < 2 || sp >= t || t % sp) return; /* nothing to approve, or invalid: the core explains */
    e.preventDefault(); e.stopImmediatePropagation();
    stripsAsk(popProd(f.closest('#novaFracPopover')), t, sp).then(function (ap) {
      var er = f.querySelector('.nx-pk-err'); if (!ap) { if (er) er.textContent = T('ما اتحفظش: عدد الشرايط محتاج اعتماد صاحب / مدير.', 'Not saved: the strips count needs an owner / manager approval.'); return; }
      if (!d.contains(f)) return; f.__nxOk = 1; f.requestSubmit();
    });
  }, true);
  d.addEventListener('mousedown', function (e) { if ($('novaFracPopover') && e.target.closest && e.target.closest('#novaSaleApproval')) e.stopPropagation(); }, true); /* the approval window is not «outside» the split window */
  function pkTabs(prod) { try { var U = w.novaUnits, v = U.validatePackaging(U.getPackaging(prod)); return v && v.ok && v.perBox && v.perBox.tablet >= 2 ? v.perBox.tablet : 0; } catch (e) { return 0; } }
  function stripsForm() { /* tablets known, strips unknown: the split window offers the one-time set-up instead of only saying «off» */
    var pop = $('novaFracPopover'), off = pop && pop.querySelector('[data-strips-off]'); if (!off || pop.querySelector('.nx-pk2')) return;
    var prod = popProd(pop), tabs = pkTabs(prod); if (!prod || !tabs) return;
    var f = d.createElement('form'); f.className = 'nx-pk2'; f.setAttribute('novalidate', ''); var lid = pop.dataset.lineId;
    f.innerHTML = '<label>' + T('شرايط العلبة', 'Strips in the box') + '<input id="nxPk2" type="text" inputmode="numeric" dir="ltr" autocomplete="off" placeholder="' + T('مثلًا 2', 'e.g. 2') + '"></label><p class="nx-pk2-prev" aria-live="polite"></p><p class="nx-pk2-err" role="alert"></p><button type="submit" class="btn">' + T('احفظ باعتماد', 'Save with approval') + '</button>';
    off.insertAdjacentElement('afterend', f);
    var inp = f.querySelector('#nxPk2'), prev = f.querySelector('.nx-pk2-prev'), er = f.querySelector('.nx-pk2-err');
    var val = function () { var v = nd(String(inp.value || '')).trim(); return /^\d{1,3}$/.test(v) ? Number(v) : 0; }, okv = function (n) { return n >= 2 && n < tabs && tabs % n === 0; };
    inp.addEventListener('input', function () { var n = val(); er.textContent = ''; prev.textContent = n && okv(n) ? T('سعر الشريط ', 'Strip price ') + (Math.floor((2 * Math.round(Number(prod.price) * 100) + n) / (2 * n)) / 100).toFixed(2) + T(' ج.م', ' EGP') : ''; });
    inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); f.requestSubmit(); } });
    f.addEventListener('submit', function (e) {
      e.preventDefault(); var n = val(); if (!okv(n)) { er.textContent = T('الشرايط لازم تقسم ' + tabs + ' قرص بالتساوي (2 أو أكتر).', 'Strips must divide ' + tabs + ' tablets evenly (2 or more).'); inp.focus(); return; }
      stripsAsk(prod, tabs, n).then(function (ap) {
        if (!ap) { er.textContent = T('ما اتحفظش: محتاج اعتماد صاحب / مدير.', 'Not saved: needs an owner / manager approval.'); return; }
        var res = w.novaUnits.setPackaging(prod, { unitsPerBox: tabs, stripsPerBox: n, unitsPerStrip: tabs / n });
        if (!res || !res.ok) { er.textContent = T('ما اتحفظش على الجهاز ده.', 'Could not save on this device.'); return; }
        w.dispatchEvent(new Event('nova-catalog')); var x = pop.querySelector('.nova-frac-x'); if (x) x.click();
        setTimeout(function () { var b = d.querySelector('.nova-frac-btn[data-line-id="' + (w.CSS && CSS.escape ? CSS.escape(lid) : lid) + '"]'); if (b) b.click(); }, 120);
      });
    });
    inp.focus();
  }
  PASSES.push(stripsForm);
  CSSX += '#novaFracPopover .nx-pk2{display:flex;flex-direction:column;gap:6px;margin:8px 0}#novaFracPopover .nx-pk2 label{display:flex;align-items:center;justify-content:space-between;gap:8px;font:600 14px Cairo,sans-serif}#novaFracPopover .nx-pk2 input{width:90px;min-height:40px;box-sizing:border-box;text-align:left}#novaFracPopover .nx-pk2-prev{margin:0;font:700 13px Cairo,sans-serif;color:#0b6fa4;min-height:18px}#novaFracPopover .nx-pk2-err{margin:0;color:#c0392b;font:600 13px Cairo,sans-serif;min-height:18px}';

  /* ---------- the receipt shows the delivery fee, the address and the points that were redeemed ---------- */
  function rcptX() {
    var host = $('receiptSlipContent'), doc = host && host.querySelector('.nova-receipt-doc'); if (!doc || doc.getAttribute('data-nx7')) return;
    doc.setAttribute('data-nx7', '1');
    var s = w.novaSales && w.novaSales.findSale(doc.getAttribute('data-receipt-number')); if (!s) return;
    var tot = [].filter.call(doc.querySelectorAll('div'), function (x) { var sp = x.firstElementChild; return sp && sp.tagName === 'SPAN' && /^الإجمالي المستحق/.test(sp.textContent.trim()); })[0];
    if (tot) {
      var row = function (a, b) { var r = d.createElement('div'); r.setAttribute('style', 'display:flex;justify-content:space-between'); r.innerHTML = '<span>' + E(a) + '</span><span dir="rtl">' + E(b) + '</span>'; tot.parentNode.insertBefore(r, tot); };
      if (Number(s.pointsRedeemed) > 0) row('منها استبدال نقاط (' + s.pointsRedeemed + ' نقطة):', '-' + M(s.pointsRedeemed) + ' ج.م');
      if (s.deliveryFee != null) row('رسم التوصيل:', '+' + M(s.deliveryFee) + ' ج.م');
    }
    if (s.deliveryAddress) { var info = doc.querySelector('div[style*="margin-bottom:6px"]'); if (info) { var a = d.createElement('div'); a.innerHTML = '<strong>عنوان التوصيل:</strong> ' + E(s.deliveryAddress); info.appendChild(a); } }
  }
  PASSES.push(rcptX);

  /* ---------- Nova decision 3: «تسجيل تحصيل» on the delivery page — behind a one-shot approval, logged, reduces the custody, never deleted ---------- */
  var COLL = [['cash', 'نقدي', 'Cash'], ['instapay', 'إنستاباي', 'InstaPay'], ['wallet', 'محفظة كاش', 'Cash wallet'], ['bank', 'تحويل بنكي', 'Bank transfer']];
  function collLabel(m) { for (var i = 0; i < COLL.length; i++) if (COLL[i][0] === m) return T(COLL[i][1], COLL[i][2]); return m; }
  function collForm(btn) {
    var card = btn.closest('.dlv-drv'); if (!card || card.querySelector('.nx-coll')) return;
    var drv = btn.getAttribute('data-driver'), nm = (card.querySelector('.dlv-drv-top b') || {}).textContent || '';
    var hold = 0; try { var bd = w.novaDelivery.board(); (bd.drivers || []).forEach(function (x) { if (String(x.id) === String(drv)) hold = (x.custody && x.custody.outstanding || 0) / 100; }); } catch (e) {}
    var f = d.createElement('form'); f.className = 'dlv-form nx-coll'; f.setAttribute('novalidate', '');
    f.innerHTML = '<input name="amount" inputmode="decimal" dir="ltr" autocomplete="off" value="' + (hold ? M(hold) : '') + '" aria-label="' + T('المبلغ المحصّل', 'Amount collected') + '"><select name="method" aria-label="' + T('طريقة الدفع', 'Payment method') + '">'
      + COLL.map(function (c) { return '<option value="' + c[0] + '">' + T(c[1], c[2]) + '</option>'; }).join('') + '</select><p class="nx-coll-err" role="alert"></p><div class="dlv-row"><button type="submit" class="dlv-btn pri">' + T('سجّل التحصيل', 'Record collection') + '</button><button type="button" class="dlv-btn" data-nx-coll-x="1">' + T('إلغاء', 'Cancel') + '</button></div>';
    btn.insertAdjacentElement('afterend', f); btn.hidden = true;
    f.querySelector('[data-nx-coll-x]').addEventListener('click', function () { f.remove(); btn.hidden = false; });
    f.querySelector('[name=amount]').focus();
    f.addEventListener('submit', function (e) {
      e.preventDefault(); e.stopPropagation(); var er = f.querySelector('.nx-coll-err'); er.textContent = '';
      var amt = Number(nd(f.querySelector('[name=amount]').value).replace(',', '.')), mth = f.querySelector('[name=method]').value, k = K();
      if (!(amt > 0)) { er.textContent = T('اكتب المبلغ.', 'Type the amount.'); return; }
      if (hold && amt > hold + 0.004) { er.textContent = T('المبلغ أكبر من العهدة اللي مع الطيار.', 'More than the driver holds.'); return; }
      if (!k) return;
      k.askAct(T('اعتماد صاحب / مدير', 'Owner / manager approval'), T('تسجيل تحصيل ' + M(amt) + ' ج.م (' + collLabel(mth) + ') من الطيار «' + nm + '»: بيتخصم من عهدته ومش بيتمسح بعد كده.', 'Record a collection of ' + M(amt) + ' EGP (' + collLabel(mth) + ') from driver «' + nm + '»: it is taken off his custody and can never be deleted.'), '').then(function (ap) {
        if (!ap) { er.textContent = T('ما اتسجّلش: محتاج اعتماد صاحب / مدير.', 'Not recorded: needs an owner / manager approval.'); return; }
        var note = ('تحصيل — ' + collLabel(mth) + ' — اعتمد: ' + ap.approvedBy).slice(0, 190);
        if (k.KIND && !k.KIND.coll) k.KIND.coll = ['تسجيل تحصيل من طيار', 'Collection recorded from a driver'];
        k.record(['coll', { r: nm + ' — ' + collLabel(mth), a: amt, by: k.who(), ap: ap.approvedBy }, Date.now()]);
        w.novaDelivery.settle(drv, amt, note);
      });
    });
  }
  d.addEventListener('click', function (e) { var b = e.target && e.target.closest && e.target.closest('[data-nx-coll]'); if (b) { e.preventDefault(); collForm(b); } });
  function collBtns() {
    var v = $('novaDlvView'); if (!v || v.hidden) return;
    [].forEach.call(v.querySelectorAll('[data-dlv-act=settle]'), function (b) {
      var c = b.closest('.dlv-drv'); if (!c || c.querySelector('[data-nx-coll]') || c.querySelector('.nx-coll')) return;
      var x = d.createElement('button'); x.type = 'button'; x.className = 'dlv-btn'; x.setAttribute('data-nx-coll', '1'); x.setAttribute('data-driver', b.getAttribute('data-driver')); x.textContent = T('تسجيل تحصيل', 'Record collection');
      b.insertAdjacentElement('afterend', x);
    });
  }
  PASSES.push(collBtns);
  (function watchDlv() { var t = 0, iv = setInterval(function () { var v = $('novaDlvView'); if (v) { new MutationObserver(function () { sched(); }).observe(v, { childList: true, subtree: true }); clearInterval(iv); } if (++t > 120) clearInterval(iv); }, 1000); })();
  CSSX += '#novaDlvView .nx-coll{display:flex;flex-direction:column;gap:6px;margin-top:8px}#novaDlvView .nx-coll input,#novaDlvView .nx-coll select{min-height:40px;border:1px solid #d1d1d6;border-radius:10px;padding:0 10px;font:600 15px Cairo,sans-serif}#novaDlvView .nx-coll-err{margin:0;min-height:0;color:#b3261e;font:600 13px Cairo,sans-serif}#novaDlvView .nx-coll-err:empty{display:none}';

  /* ---------- one debounced pass over the screen ---------- */
  function pass() {
    css(); wrapRank(); fixNames();
    var box = $('suggestionsBox');
    if (box && box.classList.contains('open')) {
      var rows0 = box.querySelectorAll('.suggestion-item');
      if (rows0.length) { if (!rows0[0].getAttribute('data-nx7')) { decorate(); rows0[0].setAttribute('data-nx7', '1'); } }
      else if (!box.querySelector('.nx-nodata') && box.querySelector('#novaShortageBtn')) decorate();
    }
    custSync();
    PASSES.forEach(function (f) { try { f(); } catch (e) { /* one feature never stops the others */ } });
  }
  (function boot() {
    var tries = 0, iv = setInterval(function () {
      try { wrapRank(); fixNames(); seed(); css(); sched(); } catch (e) { /* retried */ }
      if (++tries > 60) clearInterval(iv);
    }, 1500);
    var sb = $('suggestionsBox'); if (sb) new MutationObserver(function () { sched(); }).observe(sb, { childList: true });
    var sbar = $('nxSaleBar'); if (sbar) new MutationObserver(function () { sched(); }).observe(sbar, { attributes: true, attributeFilter: ['class'] }); /* the discount box folding */
    var dsw = $('novaDlvSwitch'); if (dsw) new MutationObserver(function () { sched(); }).observe(dsw, { attributes: true, attributeFilter: ['class'] });
    var cb = $('customerSelectedBox'); if (cb) new MutationObserver(function () { sched(); }).observe(cb, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ['style', 'hidden'] });
    new MutationObserver(function () { sched(); }).observe(d.body, { childList: true }); /* split window / receipt / approval opening */
    var rs = $('receiptSlipContent'); if (rs) new MutationObserver(function () { sched(); }).observe(rs, { childList: true });
    var pc = $('pastInvoicesContainer'); if (pc) new MutationObserver(function () { sched(); }).observe(pc, { childList: true });
    var hs = $('historySearchInput'); if (hs) hs.addEventListener('input', function () { memSig = ''; setTimeout(sched, 0); });
    w.addEventListener('nova:invoice-completed', function () { memSig = ''; sched(); });
    sched();
  })();
})();
