/* R97 (orders screen): pure helpers over the LOCAL data only — saved receipts, the item catalogue, the draft lines.
   Nothing here reads a live supplier price or invents one. Works as <script> (window.NovaPurchaseIntel) and in Node. */
(function (root) {
  'use strict';
  var AR2EN = { 'باراسيتامول': 'paracetamol', 'بارسيتامول': 'paracetamol', 'ايبوبروفين': 'ibuprofen', 'ديكلوفيناك': 'diclofenac', 'اموكسيسيلين': 'amoxicillin', 'ميتفورمين': 'metformin', 'اوميبرازول': 'omeprazole', 'سيتيريزين': 'cetirizine', 'سيتريزين': 'cetirizine', 'اسبرين': 'aspirin', 'كافيين': 'caffeine', 'كودايين': 'codeine', 'بيسوبرولول': 'bisoprolol', 'اتورفاستاتين': 'atorvastatin', 'ازيثروميسين': 'azithromycin', 'لوراتادين': 'loratadine', 'دومبيريدون': 'domperidone', 'املوديبين': 'amlodipine', 'ايزوميبرازول': 'esomeprazole' };
  var EN2AR = {}; Object.keys(AR2EN).forEach(function (k) { if (!EN2AR[AR2EN[k]]) EN2AR[AR2EN[k]] = k; });
  var DIG = '٠١٢٣٤٥٦٧٨٩';
  function nd(s) { return String(s == null ? '' : s).replace(/[٠-٩]/g, function (d) { return DIG.indexOf(d); }).replace(/[\u064B-\u065F\u0640]/g, ''); }
  function fold(s) { return nd(s).toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[()\[\]{}.,،;:\/\\_\-+*&]/g, ' ').replace(/\s+/g, ' ').trim(); }
  function num(v) { if (v == null || v === '') return null; var n = Number(v); return isFinite(n) ? n : null; }
  function r2(n) { return Math.round((Number(n) || 0) * 100) / 100; }

  /* ---------- active ingredient ---------- */
  function ingOfQuery(q) { /* the typed word IS an ingredient (English or Arabic) we hold a name for → its English key, else '' */
    var t = fold(q); if (!t || t.indexOf(' ') >= 0) return '';
    if (AR2EN[t]) return AR2EN[t];
    return EN2AR[t] ? t : '';
  }
  function ingLabel(en) { return EN2AR[en] || en; }
  function ingOfItem(item, en) {
    if (!item || !en) return false;
    var hay = fold(String(item.generic || '') + ' ' + String(item.activeIngredient || '') + ' ' + String(item.nameEn || '') + ' ' + String(item.name || ''));
    if (hay.indexOf(en) >= 0) return true;
    return Object.keys(AR2EN).some(function (k) { return AR2EN[k] === en && hay.indexOf(k) >= 0; });
  }
  function strengthOf(item) { /* «500 مجم» from the name; '' when the name carries none */
    var s = nd(String((item && (item.strength || item.nameEn)) || '') + ' ' + String((item && item.name) || '')), m = /(\d+(?:\.\d+)?)\s*(mg|mcg|ug|g|ml|مجم|مج|ملجم|ملغ|جم|مل)\b/i.exec(s);
    if (!m) { m = /(\d+(?:\.\d+)?)\s*(mg|mcg|ml|مجم|مج|ملجم|جم|مل)/i.exec(s); }
    if (!m) return '';
    var u = m[2].toLowerCase(); u = /^(mg|مجم|مج|ملجم|ملغ)$/.test(u) ? 'مجم' : /^(g|جم)$/.test(u) ? 'جم' : /^(ml|مل)$/.test(u) ? 'مل' : 'مكجم';
    return m[1] + ' ' + u;
  }
  function strengthVal(label) { var m = /^([\d.]+)\s*(\S+)/.exec(label || ''); if (!m) return 1e9; var n = Number(m[1]); return m[2] === 'جم' ? n * 1000 : m[2] === 'مكجم' ? n / 1000 : n; }
  function groupByStrength(items) { /* [{label, items}] — same concentration together, smaller first, unrecorded last */
    var g = {}, order = [];
    items.forEach(function (it) { var k = strengthOf(it) || ''; if (!g[k]) { g[k] = []; order.push(k); } g[k].push(it); });
    order.sort(function (a, b) { return (a === '' ? 1 : 0) - (b === '' ? 1 : 0) || strengthVal(a) - strengthVal(b); });
    return order.map(function (k) { return { label: k, items: g[k] }; });
  }

  /* ---------- near-duplicate names (spelling slips: ادفاس / ادفانس) ---------- */
  function lev1(a, b) { /* true when the two strings are at most ONE edit apart */
    if (a === b) return true; var la = a.length, lb = b.length; if (Math.abs(la - lb) > 1) return false;
    var i = 0, j = 0, edits = 0;
    while (i < la && j < lb) {
      if (a[i] === b[j]) { i++; j++; continue; }
      if (++edits > 1) return false;
      if (la === lb) { i++; j++; } else if (la > lb) i++; else j++;
    }
    return edits + (la - i) + (lb - j) <= 1;
  }
  /* R98: DISPLAY-ONLY clean-up of a catalogue name (the stored name is never touched): a lone machine-looking code in brackets «(JHCGHTYHRH)» and stray trailing dots/dashes go; legitimate English names in brackets stay. */
  function junkTok(t) { var l = String(t).replace(/[^A-Za-z]/g, ''); if (String(t).length < 7 || /\s/.test(t)) return false; var v = (l.match(/[AEIOUaeiou]/g) || []).length; return /\d/.test(t) && /[A-Za-z]/.test(t) ? true : l.length >= 8 && v <= 1; }
  function cleanName(s) {
    var t = String(s == null ? '' : s);
    t = t.replace(/\(\s*([A-Za-z0-9]{7,})\s*\)/g, function (m, tok) { return junkTok(tok) ? ' ' : m; });
    t = t.replace(/\(\s*\)/g, ' ').replace(/\s+/g, ' ').replace(/[\s.،,;:\-–—]+$/, '').trim();
    return t || String(s == null ? '' : s).trim();
  }
  /* ---------- R99: ONE spelling per product family (display only) + Latin search skeleton + test-record names ---------- */
  var CANON = {};
  function wordKey(t) { return fold(t).replace(/[^\u0621-\u064A]/g, ''); }
  function spellCanonBuild(names) { /* a rare word one letter away from a frequent one is a slip («ادفاس» → «ادفانس»): map it to the frequent spelling */
    var freq = {}, repr = {}, list = [];
    (names || []).forEach(function (n) { String(cleanName(n)).split(/\s+/).forEach(function (t) { var k = wordKey(t); if (k.length < 5) return; if (!freq[k]) { freq[k] = 0; repr[k] = t.replace(/[.،,;:]+$/, ''); list.push(k); } freq[k]++; }); });
    var b = {}; list.forEach(function (k) { [k.slice(0, 2), k.slice(-2)].forEach(function (x, i) { var kk = i + x; (b[kk] = b[kk] || []).push(k); }); });
    var map = {};
    list.forEach(function (w) {
      if (freq[w] > 2) return; var best = null, cand = (b['0' + w.slice(0, 2)] || []).concat(b['1' + w.slice(-2)] || []);
      cand.forEach(function (c) { if (c === w || freq[c] < Math.max(3, 3 * freq[w]) || Math.abs(c.length - w.length) > 1) return; if (lev1(w, c) && (!best || freq[c] > freq[best])) best = c; });
      if (best) map[w] = repr[best];
    });
    return map;
  }
  function setCanon(names) { try { CANON = spellCanonBuild(names); } catch (e) { CANON = {}; } return CANON; }
  function displayName(s) { /* the clean, one-spelling name every screen shows; the stored name is never touched */
    var t = cleanName(s); if (!t) return t;
    return t.split(' ').map(function (w) { var k = wordKey(w); return k.length >= 5 && CANON[k] ? CANON[k] : w; }).join(' ');
  }
  function lskel(s) { /* Latin skeleton: «Vitamont» ≡ «VITAMOUNT» (vowels and doubled letters drop out) */
    return String(s == null ? '' : s).toLowerCase().replace(/[^a-z]/g, '').replace(/ph/g, 'f').replace(/[aeiouy]/g, '').replace(/(.)\1+/g, '$1');
  }
  function invLabel(no) { /* a test record named «…-CANCEL-…» never shows that word on a supplier-facing screen */
    return String(no == null ? '' : no).replace(/^(R\d+)-CANCEL-/i, '$1-TEST-');
  }
  function payable(lines) { /* what the supplier invoiced for the boxes that ARRIVED, the damaged part separately (a credit note draft, never auto-posted) */
    var billed = 0, defect = 0, sellable = 0, boxes = 0, rows = [];
    (lines || []).forEach(function (l) {
      var q = Math.max(0, num(l.paidQty != null ? l.paidQty : l.qty) || 0), c = num(l.invoiceCost != null ? l.invoiceCost : l.cost) || 0, dq = l.defect ? Math.min(q, Math.max(0, num(l.defect.qty) || 0)) : 0;
      var amt = r2(q * c), dam = r2(dq * c); billed += amt; defect += dam; sellable += q - dq; boxes += q; rows.push({ name: l.name, qty: q, cost: c, billed: amt, defectQty: dq, defectAmt: dam, sellable: q - dq });
    });
    return { billed: r2(billed), defect: r2(defect), afterCredit: r2(billed - defect), boxes: boxes, sellable: sellable, rows: rows };
  }

  /* R100 (Nova): ONE reconciliation of a partly received order — the same numbers in the waiting list, the receive review, the invoice details and the print.
     ordered 4 · arrived 3 (2 sound + 1 damaged) · remaining to receive 2 (1 did not arrive + 1 damaged to be replaced or deducted) · owed 21.00 · credit draft −7.00 · after approval 14.00 */
  function priceDiff(asked, got) { /* R102 (Nova): the order-vs-receipt price line says what it MEANS: which price the invoice used and by how much it differs per box */
    var a = Number(asked), g = Number(got), d = Math.abs(a - g);
    return 'اتطلب ' + a.toFixed(2) + ' واستلمت ' + g.toFixed(2) + ' — الفاتورة اتحسبت بسعر الاستلام (' + (g < a ? 'أرخص' : 'أغلى') + ' من المطلوب بـ ' + d.toFixed(2) + ' ج.م للعلبة)';
  }
  function reconcile(o) {
    o = o || {}; var n = function (v) { v = Number(v); return isFinite(v) && v > 0 ? v : 0; };
    var ordered = n(o.ordered), sound = n(o.sound), dmg = n(o.damaged), price = n(o.price), ordPrice = n(o.ordPrice);
    var arrived = sound + dmg, missing = Math.max(0, ordered - arrived), remaining = Math.max(0, ordered - sound);
    var owed = o.owed != null ? r2(num(o.owed) || 0) : r2(arrived * price), credit = o.credit != null ? r2(num(o.credit) || 0) : r2(dmg * price), after = r2(owed - credit);
    var why = [missing ? missing + ' ما وصلش' : '', dmg ? dmg + ' تالف يتعوّض أو يتخصم' : ''].filter(Boolean).join(' + ');
    var line = 'اتطلب ' + ordered + ' · وصل ' + arrived + (dmg ? ' (' + sound + ' سليمة + ' + dmg + ' تالف)' : '') + ' · الباقي للاستلام ' + remaining + (remaining && why ? ' (' + why + ')' : '');
    var money = owed > 0 ? 'المستحق ' + owed.toFixed(2) + ' ج.م' + (credit > 0 ? ' · إشعار دائن (مسودة) −' + credit.toFixed(2) + ' · بعد الاعتماد ' + after.toFixed(2) + ' ج.م' : '') : '';
    var pd = ordPrice > 0 && price > 0 && Math.abs(ordPrice - price) > 0.004 ? priceDiff(ordPrice, price) : '';
    return { ordered: ordered, arrived: arrived, sound: sound, damaged: dmg, missing: missing, remaining: remaining, owed: owed, credit: credit, after: after, line: line, money: money, priceDiff: pd, text: line + (money ? ' · ' + money : '') };
  }

  var UNITS = {}; ('حبه حبات قرص اقراص كبسول كبسوله كبسولات شراب معلق مجم مج ملجم ملغ ملجرام جم جرام جي مل ملل تي سي كبس اكياس كيس اكياس امبول امبولات فيال فيالات تحميله تحاميل لبوس قطره نقط نقاط اقراص قلم حقنه حقن اقل زجاجه علبه عبوه عبوة وحده').split(' ').forEach(function (w) { UNITS[fold(w)] = 1; });
  function coreOf(name) { /* the letters of the name without brackets, Latin words, pack/unit words and spacing + the numbers: «كونجيستال20حبة» ≡ «كونجيستال 20 حبة (JHCGHTYHRH)» */
    var f = fold(cleanName(name)).replace(/\([^)]*\)/g, ' ').replace(/(\d)([^\d\s.])/g, '$1 $2').replace(/([^\d\s.])(\d)/g, '$1 $2');
    var toks = f.split(/\s+/).filter(Boolean), letters = [], nums = [], sh = [];
    toks.forEach(function (t) { if (/^\d+(?:\.\d+)?$/.test(t)) nums.push(t); else if (/[a-z]/.test(t)) return; else { var base = t.replace(/^[وب]?ال/, ''); if (UNITS[t] || UNITS[base]) return; letters.push(t); if (t.length <= 2) sh.push(t); } });
    return { f: letters.join(''), digits: nums.join('|'), sh: sh.join('|') };
  }
  function dupKeyOf(it) { return coreOf(it.name); }
  /* clusters of the SAME item written twice (spelling slip ≤1 letter, spacing, a dot, a code in brackets, a pack word) with the same numbers (strength / pack), different record. The primary stays visible (known stock, then a purchase history, then a code, then the cleaner name); the rest are «dupOf». */
  function sameNums(a, b) { /* same numbers; or one name simply leaves the pack count out AND the letters carry a real slip («بانادول ادفاس 500» ≡ «بانادول ادفانس 500 مجم 24 قرص») */
    if (a.d === b.d) return true; var x = a.d.split('|'), y = b.d.split('|'); if (x.length === y.length) return false; var sh = x.length < y.length ? x : y, lg = x.length < y.length ? y : x;
    return sh.length > 0 && sh.every(function (v, i) { return v === lg[i]; }) && a.f !== b.f;
  }
  function dupMap(items, hasBuy) {
    var blocks = {}, out = {};
    items.forEach(function (it, i) { var k = dupKeyOf(it); if (k.f.length < 5) return; var bk = (k.digits.split('|')[0] || '') + '#' + k.sh; /* a one/two-letter word («د» / «ج» in a vitamin name) must match exactly */
      (blocks[bk] = blocks[bk] || []).push({ it: it, f: k.f, d: k.digits, i: i }); });
    Object.keys(blocks).forEach(function (b) {
      var L = blocks[b]; if (L.length < 2 || L.length > 700) return;
      var parent = L.map(function (_, i) { return i; });
      function root(i) { while (parent[i] !== i) i = parent[i] = parent[parent[i]]; return i; }
      for (var x = 0; x < L.length; x++) for (var y = x + 1; y < L.length; y++) if (Math.abs(L[x].f.length - L[y].f.length) <= 1 && lev1(L[x].f, L[y].f) && sameNums(L[x], L[y])) parent[root(y)] = root(x);
      var groups = {}; L.forEach(function (e, i) { (groups[root(i)] = groups[root(i)] || []).push(e); });
      Object.keys(groups).forEach(function (g) {
        var G = groups[g]; if (G.length < 2) return;
        function score(e) { var st = num(e.it.stock), s = 0; if (st !== null && st > 0) s += 8; if (hasBuy && hasBuy(e.it)) s += 4; if (e.it.code) s += 2; if (cleanName(e.it.name) === String(e.it.name).trim()) s += 1; return s * 1e6 - e.i; }
        G.sort(function (p, q) { return score(q) - score(p); });
        for (var k = 1; k < G.length; k++) out[G[k].it.key] = G[0].it.key;
      });
    });
    return out;
  }

  /* ---------- local purchase history (saved receipts) ---------- */
  function isTestSupplier(n) { return /test|تجريب|[اإأآ]ختبار/i.test(String(n == null ? '' : n)); } /* R101 (Nova): a name holding test / تجريب / اختبار (any case, any alef) is a test supplier; R100 (Nova): a TEST / «تجريبي» supplier never feeds «last purchase», the compare or «other suppliers» */
  /* R102 (Nova): test data is hidden from every operational face by default; ONE switch «إظهار الاختبار» (off by default, kept on the device) brings it back so the verification scenarios stay reachable.
     A test record = a supplier / invoice code / order id / preparer holding test, تجريب or اختبار (any case, any alef), an invoice code shaped R90-… (the named preview scenarios), or a cancel reason holding those words. */
  function testWords(v) { return /test|تجريب|[اإأآ]ختبار/i.test(String(v == null ? '' : v)); }
  function isTestCode(c) { c = String(c == null ? '' : c).trim(); return testWords(c) || /^R\d{2,3}-/i.test(c) || /^(\d)\1{3,}$/.test(c); }
  function lineTest(r) { return !!r && Array.isArray(r.lines) && r.lines.some(function (l) { return !!l && testWords(l.name); }); }
  function isTestReceipt(r) { return !!r && (isTestSupplier(r.supplier) || isTestCode(r.invoice) || testWords(r.id) || testWords(r.poId) || lineTest(r) || !!(r.cancelled && testWords(r.cancelled.reason))); }
  function isTestDraft(d) { return !!d && (testWords(d.by) || testWords(d.sentBy) || isTestSupplier(d.supplier) || (d.suppliers || []).some(isTestSupplier) || (d.items || []).some(function (l) { return !!l && isTestSupplier(l.supplier); }) || (d.poIds || []).some(testWords)); }
  var SHOW_KEY = 'novaShowTestV1';
  try { if (window.top === window) localStorage.removeItem(SHOW_KEY); } catch (_) { /* framed / no storage */ }
  function showTest() { try { return localStorage.getItem(SHOW_KEY) === '1'; } catch (_) { return false; } }
  function setShowTest(on) { try { if (on) localStorage.setItem(SHOW_KEY, '1'); else localStorage.removeItem(SHOW_KEY); } catch (_) { /* no storage */ } }
  function hideTest(list, isT) { var arr = Array.isArray(list) ? list : []; if (showTest()) return { shown: arr, hidden: 0 }; var keep = arr.filter(function (x) { return !isT(x); }); return { shown: keep, hidden: arr.length - keep.length }; }
  /* R103 (Nova): an exclusion line must name the REAL codes it hides and stay on screen (with a way back) once the switch is ON */
  function testTok(x, kind) {
    if (!x) return '';
    if (kind === 'draft') { var f = [x.by, x.sentBy, x.id].concat(x.poIds || [], x.suppliers || [], [x.supplier], (x.items || []).map(function (l) { return l && l.supplier; })).filter(function (v) { return v && (v === x.id ? testWords(v) : isTestSupplier(v) || testWords(v)); }); return String(f[0] || (x.id || '')); }
    if (kind === 'supplier') return String(x);
    if (kind === 'po') return String(x.id || x.supplier || '');
    if (isTestCode(x.invoice)) return String(x.invoice);
    if (isTestSupplier(x.supplier)) return String(x.supplier);
    if (testWords(x.id)) return String(x.id);
    if (testWords(x.poId)) return String(x.poId);
    if (lineTest(x)) return String(x.invoice || x.id || '');
    return x.cancelled ? 'ملغية بسبب اختبار' : '';
  }
  function testBar(list, kind, isT) { /* {hidden, shown, total, codes, text} — hidden = left out right now, shown = test records on screen, text = «R99-TEST-3، R94-TEST-1 +2» */
    var arr = Array.isArray(list) ? list : [], on = showTest(), tests = arr.filter(isT), seen = {}, codes = [];
    tests.forEach(function (x) { var t = testTok(x, kind); if (t && !seen[t]) { seen[t] = 1; codes.push(t); } });
    return { on: on, total: tests.length, hidden: on ? 0 : tests.length, shown: on ? tests.length : 0, codes: codes, text: codes.slice(0, 4).join('، ') + (codes.length > 4 ? ' +' + (codes.length - 4) : '') };
  }
  function buysIndex(receipts, opt) { /* opt.cancelledOnly → the CANCELLED invoices only (to say how many were left out); opt.testOnly → the TEST suppliers' live invoices only (same reason) */
    var all = [], co = !!(opt && opt.cancelledOnly), to = !!(opt && opt.testOnly);
    (Array.isArray(receipts) ? receipts : []).forEach(function (r) {
      if (!r || r.pending || !!r.cancelled !== co || !Array.isArray(r.lines)) return;
      if (!co && isTestReceipt(r) !== to) return; /* R103 (Nova): a REAL supplier's «R90-TEST-1» invoice is a test record too — it never feeds last purchase, compare or price sources, switch on or off */
      var ts = Date.parse(r.at || r.date || '') || 0, date = r.date || (ts ? new Date(ts).toISOString().slice(0, 10) : '');
      r.lines.forEach(function (l) {
        if (!l) return; var c = num(l.invoiceCost != null ? l.invoiceCost : l.cost); if (c === null || !(c > 0)) return;
        all.push({ key: l.key != null ? String(l.key) : '', code: l.code ? String(l.code) : '', nm: fold(displayName(l.name)), cf: coreKey(l.name), price: c, supplier: r.supplier ? String(r.supplier) : '', ts: ts, date: date, invoice: r.manual ? '' : (r.invoice || r.id || ''), rid: r.id, manual: !!r.manual, by: r.by || '' }); /* R106: a quick manual price carries its own flag — it is never mistaken for an invoice */
      });
    });
    all.sort(function (a, b) { return b.ts - a.ts; });
    return all;
  }
  function coreKey(name) { var c = coreOf(name); return c.f.length >= 5 ? c.f + '#' + c.digits : ''; }
  function buysFor(idx, item) { var nm = fold(displayName(item && item.name)), ck = coreKey(item && item.name); return idx.filter(function (b) { return (b.key && item.key && b.key === String(item.key)) || (b.code && item.code && b.code === String(item.code)) || (b.nm && b.nm === nm) || (ck && b.cf === ck); }); }
  function bySupplier(buys) { var seen = {}, out = []; buys.forEach(function (b) { var k = b.supplier || ''; if (seen[k]) return; seen[k] = 1; out.push(b); }); return out; }
  function byPrice(rows) { return (rows || []).slice().sort(function (a, b) { return a.price - b.price || b.ts - a.ts; }); } /* R100: the compare lists the cheapest supplier first */
  function cheapest(rows) { var best = null; rows.forEach(function (r) { if (r.supplier && (best === null || r.price < best.price)) best = r; }); return best; }
  function priceGap(linePrice, last) { /* the order line's price against the last real purchase: null when they agree (or nothing to compare) */
    var p = num(linePrice); if (!last || p === null) return null; var d = r2(p - last.price); if (Math.abs(d) < 0.005) return null;
    return { diff: d, pct: Math.round((d / last.price) * 1000) / 10, pctHi: Math.round((Math.abs(d) / Math.max(p, last.price)) * 1000) / 10, last: last.price, line: p }; /* pct = ÷ the reference price (kept for callers); pctHi = ÷ the higher of the two (the one basis the screen shows) */
  }
  function deviation(oldP, newP) { var o = num(oldP), n = num(newP); if (o === null || n === null || !(o > 0)) return null; var pct = Math.round(((n - o) / o) * 1000) / 10; return { oldP: o, newP: n, pct: pct, over: Math.abs(pct) > 10 }; }

  /* ---------- economics ---------- */
  function lineNet(l) { /* price, qty, discPct, bonus → paid money, boxes received, price per box actually received */
    var p = num(l.price) || 0, q = Math.max(0, num(l.qty) || 0), d = Math.min(100, Math.max(0, num(l.discPct) || 0)), b = Math.max(0, Math.floor(num(l.bonus) || 0));
    var gross = r2(p * q), paid = r2(gross * (1 - d / 100)), got = q + b;
    return { gross: gross, paid: paid, boxes: got, eff: got > 0 && p > 0 ? r2(paid / got) : null, known: p > 0 };
  }
  function econText(l, opt) { /* R101: ONE wording of a line's net economics for the card, the draft, WhatsApp, print and the compare rows. opt.prices === false keeps the boxes + bonus and drops every price/discount/money figure */
    var q = Math.max(0, num(l.qty) || 0), b = Math.max(0, Math.floor(num(l.bonus) || 0)), d = Math.min(100, Math.max(0, num(l.discPct) || 0)), n = lineNet(l), boxes = q + b;
    var out = boxes + ' علبة' + (b > 0 ? ' (' + q + ' + ' + b + ' بونص)' : '');
    if (opt && opt.prices === false) return out;
    if (d > 0) out += ' · خصم ' + d + '%';
    if (n.known) out += ' · صافي ' + n.paid.toFixed(2) + ' ج.م' + (n.eff !== null && (d > 0 || b > 0) ? ' · فعلي ' + n.eff.toFixed(2) + ' ج.م للعلبة' : '');
    return out;
  }
  function orderNet(lines, orderDiscPct) {
    var gross = 0, afterLine = 0, unknown = 0;
    lines.forEach(function (l) { var n = lineNet(l); if (!n.known) { unknown++; return; } gross += n.gross; afterLine += n.paid; });
    var od = Math.min(100, Math.max(0, num(orderDiscPct) || 0)), net = r2(afterLine * (1 - od / 100));
    return { gross: r2(gross), afterLine: r2(afterLine), orderDisc: r2(afterLine - net), orderDiscPct: od, net: net, unknown: unknown };
  }

  /* ---------- aging ---------- */
  function agingBuckets(open, now) { /* open: [{due(ms), open(cents|amount)}] → current / late amounts */
    var b = { current: 0, late: 0, n: 0 }; (open || []).forEach(function (d) { var a = Number(d.amount) || 0; b.n++; if (d.due && d.due < now) b.late += a; else b.current += a; });
    b.current = r2(b.current); b.late = r2(b.late); return b;
  }

  /* ---------- share text ---------- */
  function shareText(draft) {
    var L = (draft.items || []).map(function (l, i) { var n = lineNet(l); return (i + 1) + '. ' + displayName(l.name) + ' × ' + l.qty + (l.bonus ? ' + ' + l.bonus + ' بونص' : '') + (l.discPct ? ' (خصم ' + l.discPct + '%)' : '') + (n.known ? ' — ' + r2(l.price).toFixed(2) + ' ج.م' : ''); });
    var tot = orderNet(draft.items || [], draft.orderDiscPct);
    return 'طلبية' + (draft.supplier ? ' ' + draft.supplier : '') + ' — صيدلية السوسي\n' + L.join('\n') + (tot.net > 0 ? '\nالصافي التقديري: ' + tot.net.toFixed(2) + ' ج.م' + (tot.orderDisc > 0 ? ' (بعد خصم الطلبية ' + tot.orderDisc.toFixed(2) + ')' : '') : '');
  }
  function waLink(text, phone) { var p = String(phone || '').replace(/[^\d]/g, ''); return 'https://wa.me/' + (p ? p : '') + '?text=' + encodeURIComponent(text); }

  var api = { reconcile: reconcile, setCanon: setCanon, priceDiff: priceDiff, isTestSupplier: isTestSupplier, isTestReceipt: isTestReceipt, isTestDraft: isTestDraft, isTestCode: isTestCode, showTest: showTest, setShowTest: setShowTest, hideTest: hideTest, testTok: testTok, testBar: testBar, byPrice: byPrice, displayName: displayName, spellCanonBuild: spellCanonBuild, lskel: lskel, invLabel: invLabel, payable: payable, fold: fold, cleanName: cleanName, coreOf: coreOf, ingOfQuery: ingOfQuery, ingLabel: ingLabel, ingOfItem: ingOfItem, strengthOf: strengthOf, groupByStrength: groupByStrength, lev1: lev1, dupMap: dupMap, buysIndex: buysIndex, buysFor: buysFor, bySupplier: bySupplier, cheapest: cheapest, priceGap: priceGap, deviation: deviation, lineNet: lineNet, econText: econText, orderNet: orderNet, agingBuckets: agingBuckets, shareText: shareText, waLink: waLink };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.NovaPurchaseIntel = api;
})(typeof window !== 'undefined' ? window : globalThis);
