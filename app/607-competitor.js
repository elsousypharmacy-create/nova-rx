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
  /* R164 10: the executor written on every delivery movement is the cashier who OPENED the shift that is open now. The old name came from who() — which, with no shift open, falls back to the last closed shift's cashier, then the signed-in user, then the owner's profile — a stale name that looked real. With no open shift it reads «من غير وردية». */
  var NOSH = 'من غير وردية';
  function exec() { try { var st = JSON.parse(localStorage.getItem('nova-rx-shift-v1') || '{}') || {}, oa = Number(st.openedAt) || 0, ca = Number(st.closedAt) || 0, c = String(st.cashier || st.openedBy || '').trim(); return oa && !(ca >= oa) && c ? c : NOSH; } catch (e) { return NOSH; } }
  function P() { return (w.NOVA_DEMO && w.NOVA_DEMO.products) || []; }
  var DG = /[٠-٩]/g;
  function nd(s) { return String(s == null ? '' : s).replace(DG, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); }); }
  function QN(v) { return nd(v).toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/[\u064B-\u0652]/g, '').replace(/\s+/g, ' ').trim(); }
  var pendS = 0;
  /* R159 1: the page's own redraw is decorated in the SAME frame (before the browser paints), so lock / unlock / refresh never show a half-built list */
  var DLVP = [], SYNCP = 0;
  function dlvSync() { var v = d.getElementById('novaDlvView'); if (SYNCP || !v || v.hidden) { sched(); return; } SYNCP = 1; try { DLVP.forEach(function (f) { try { f(); } catch (e) { /* one feature never stops the others */ } }); } finally { SYNCP = 0; } sched(); }
  function sched() { if (!pendS) pendS = requestAnimationFrame(function () { pendS = 0; try { pass(); } catch (e) { /* decoration must never break the sale screen */ } }); }

  /* ---------- 8. catalog hygiene: spelling, and test items out of the normal search ---------- */
  var SPELL = [[/ADVACE/g, 'ADVANCE'], [/ادفاس/g, 'ادفانس'], [/\[تجريبي\]/g, '[اختبار]'], [/(\d)\s*(مجم|مج|ملجم)\s*\/\s*(\d)/g, '$1 $2 / $3'], [/(\d)(مجم|مج|ملجم)(?=[\s\/().,،]|$)/g, '$1 $2'], [/(\d)(حب)(?=[\s().,،]|$)/g, '$1 $2'], [/(\d)(حبة|حبه|حبات|قرص|اقراص|أقراص|كبسولة|كبسولات|شريط|امبول|أمبول)/g, '$1 $2']], fixedFor = null; /* R78 (Nova #12): «20مج/40مج» → «20 مج / 40 مج», «14حبة» → «14 حبة» (display only, prices and codes untouched) */
  function fixNames() {
    var L = P(); if (!L.length || fixedFor === L.length) return; fixedFor = L.length; var n = 0;
    L.forEach(function (p) { ['name', 'nameAr', 'nameEn'].forEach(function (f) { var v = p[f]; if (typeof v !== 'string') return; SPELL.forEach(function (s) { if (s[0].test(v)) { s[0].lastIndex = 0; v = v.replace(s[0], s[1]); n++; } s[0].lastIndex = 0; }); p[f] = v; }); });
    if (n && w.novaSearch && w.novaSearch.rebuild) { try { w.novaSearch.rebuild(); } catch (e) {} }
  }
  var TESTRE = /\[(اختبار|تجريبي)\]|^\s*صنف اختبار|(^|\s)تجريبي(\s|$)/, REVEAL = /اختبار|تجريبي|منتهي/;
  /* R37: test items live only in an explicit test mode (localStorage nova-rx-test-mode-v1 = 1, or ?testmode=1 once); no word in the normal sale search shows them */
  function testOn() { try { if (/[?&]testmode=1\b/.test(location.search)) localStorage.setItem('nova-rx-test-mode-v1', '1'); return localStorage.getItem('nova-rx-test-mode-v1') === '1'; } catch (e) { return false; } }
  w.novaTestMode = function (on) { try { if (on !== undefined) localStorage.setItem('nova-rx-test-mode-v1', on ? '1' : '0'); } catch (e) {} return testOn(); };
  function isTest(p) { return !!p && (p.isTest === true || p.test === true); }
  /* R169 2: preview / test items never show in the NORMAL sale search (explicit test mode only) — the flagged tests, the «[اختبار]» tagged seeds and the labelled «(بيانات معاينة)» display items; a real item whose name merely contains «اختبار» (a pregnancy test) is untouched */
  function sHide(p) { if (!p || testOn()) return false; var nm = String(p.name || ''); return isTest(p) || !!p.displaySeed || /^\s*\[\s*اختبار\s*\]/.test(nm) || /\(بيانات معاينة\)\s*$/.test(nm); }
  function junkEn(t) { t = String(t || '').trim(); return t.length >= 7 && /^[A-Za-z]+$/.test(t) && /[bcdfghjklmnpqrstvwxyz]{5,}/i.test(t); } /* a Latin «name» that is key-mashing (JHCGHTYHRH) is hidden, the Arabic name stays */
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
  /* R74 (Nova #4): ONE order for the substitutes of an item, used by the sale search AND the stock item window — known stock first, then unknown, then known-zero; inside each group the same strength first, then the lower price */
  function subRank(p) { var v = stk(p); return isFinite(v) ? (v > 0 ? 0 : 2) : 1; }
  function subSort(focus, list) { var fs = strVal(strOf(focus)); return list.slice().sort(function (a, b) { var ka = subRank(a), kb = subRank(b), ea = fs != null && strVal(strOf(a)) === fs ? 0 : 1, eb = fs != null && strVal(strOf(b)) === fs ? 0 : 1; return ka - kb || (Number(a.price) || 0) - (Number(b.price) || 0) || ea - eb; }); }
  w.__nxSubSort = subSort; w.__nxSubRank = subRank;
  /* R75 (Nova #3): the substitutes of an item — same ingredient AND compounds that hold it — each carrying clear flags: another strength, an added / missing ingredient, an unrecorded strength. ONE function for the sale screen and the stock item window */
  function subFlags(focus, p) {
    var fl = [], a = ingNames(focus), b = ingNames(p), extra = b.filter(function (n) { return a.indexOf(n) < 0; }), less = a.filter(function (n) { return b.indexOf(n) < 0; });
    if (extra.length) fl.push(['extra', T('فيه مادة إضافية: ', 'Extra ingredient: ') + ingLabel(extra.join('+'))]);
    if (less.length) fl.push(['less', T('تركيبة مختلفة — ناقصه: ', 'Different formula — lacks: ') + ingLabel(less.join('+'))]);
    var fs = strVal(strOf(focus)), ps = strVal(strOf(p));
    if (fs != null && ps != null) { if (fs !== ps) fl.push(['conc', T('تركيز مختلف: ' + strOf(p) + ' بدل ' + strOf(focus), 'Different strength: ' + strOf(p) + ' instead of ' + strOf(focus))]); }
    else if (fs != null || ps != null) fl.push(['conc', T('التركيز غير مسجّل لأحدهما — راجعه', 'Strength not recorded for one of them — check it')]);
    return fl;
  }
  function subsOf(focus, withTest) {
    var a = ingNames(focus); if (!a.length) return []; var key = a.join('+'), I = index(), seen = {}, out = [];
    seen[focus.id] = 1; var add = function (p) { if (p && !seen[p.id] && (withTest || isTest(focus) || !isTest(p))) { seen[p.id] = 1; out.push(p); } };
    (I.byKey[key] || []).forEach(add); a.forEach(function (n) { (I.byName[n] || []).forEach(add); });
    var fl = {}; out.forEach(function (p) { fl[p.id] = subFlags(focus, p).length ? 1 : 0; });
    return out.sort(function (x, y) { var fs = strVal(strOf(focus)); return subRank(x) - subRank(y) || (Number(x.price) || 0) - (Number(y.price) || 0) || fl[x.id] - fl[y.id] || ((fs != null && strVal(strOf(x)) === fs ? 0 : 1) - (fs != null && strVal(strOf(y)) === fs ? 0 : 1)); });
  }
  w.__nxSubsOf = subsOf; w.__nxSubFlags = subFlags; w.__nxIngList = function () { return Object.keys(ING_AR); };
  /* R77 (Nova #4): the list a pressed «بدائل» shows in the sale screen = the list the stock item window shows (same filter, same order, same 12) */
  w.__nxSubsFor = function (focus) { return subsOf(focus, testOn()).filter(function (p) { return !expOnly(p); }).slice(0, 12); };
  /* R76 (Nova #1): what the SALE search would hide from this list — all-expired stock and the repeated copies — so the stock screen can show them marked instead of dropping them */
  w.__nxSaleHides = function (list) { var out = {}; (list || []).forEach(function (p) { if (p && HIDMAP[p.id]) out[p.id] = HIDMAP[p.id]; }); return out; };
  /* R76 (Nova #4): ingredient order = known stock first, unconfirmed, known-zero last; inside each group the pure equivalents come before the compounds (+caffeine …); then the search order */
  function igSort(list, name) { return list.map(function (p, i) { var c = 0; try { c = ingNames(p).some(function (n) { return n !== name; }) ? 1 : 0; } catch (e) { c = 0; } return [p, i, c]; }).sort(function (a, b) { return subRank(a[0]) - subRank(b[0]) || (Number(a[0].price) || 0) - (Number(b[0].price) || 0) || a[2] - b[2] || a[1] - b[1]; }).map(function (x) { return x[0]; }); }
  /* R75 (Nova #1/#4): ONE search set for the stock screen and the sale screen — the core index (which now also hears sounds: cetamol = سيتامول) plus, when the typed word is an active ingredient, every item that holds it; known stock comes first, then unconfirmed, then known zero */
  function searchSet(q, limit) {
    var qs = String(q || '').trim(), base = []; /* R78 (Nova #1): the sale search and the stock search start from the SAME first 100 matches (the sale used to cut at 40 before ranking, the stock list ranked every match, so a big catalogue ordered them differently) */ try { base = (w.novaSearch.search(qs, w.__nxSetN) || []).slice(); } catch (e) { base = []; }
    var qn = QN(qs), ig = /^[0-9]{4,}$/.test(qn) ? null : qIng(qn);
    var extra = []; if (ig) { var have = {}; base.forEach(function (p) { have[p.id] = 1; }); (index().byName[ig.name] || []).forEach(function (p) { if (!have[p.id]) { have[p.id] = 1; extra.push(p); } }); } /* R78 (Nova #1): the ingredient's other items are added by the SAME build() the sale list uses (after ranking, in index order) — here they only take part in the «hidden from sale» tail */
    return orderedSet(base, qs, extra);
  }
  /* R77 (Nova #4): ONE order for the stock list and the sale list: the stock list is the sale pipeline's own list (same ranker, same de-duplication, same family / strength / ingredient order, the different-name section last), then what the sale hides (all-expired, repeated copies) at the very end, marked */
  function orderedSet(base, qs, extra) {
    var qn = QN(qs); if (!qn || /^[0-9]{4,}$/.test(qn) || !(base.length || (extra && extra.length))) return base;
    var ms = base; try { if (typeof w.__nxRank0 === 'function') ms = w.__nxRank0(base, qs) || base; } catch (e) { ms = base; }
    var vis; try { PK = null; vis = build(ms, qs, true); } catch (e) { PK = null; (w.__nxOrdErr = w.__nxOrdErr || []).push(String(qs) + ': ' + (e && e.message)); return base; }
    var inV = {}, keys = {}, hm = {}; vis.forEach(function (p) { inV[p.id] = 1; keys[dupKey(p)] = 1; });
    var tail = base.concat(extra || []).filter(function (p) { if (inV[p.id]) return false; if (expOnly(p)) { hm[p.id] = 'expired'; return true; } if (!p.displaySeed && keys[dupKey(p)]) { hm[p.id] = 'dup'; return true; } return false; });
    if (PK && PK.otherFrom >= 0) vis.slice(PK.otherFrom, PK.otherFrom + PK.otherN).forEach(function (p) { hm[p.id] = 'other'; });
    HIDMAP = hm; w.__nxLastQ = { q: qn, ing: PK && PK.ing ? PK.ing.label : '', other: PK ? PK.otherN : 0, strNarrow: PK ? PK.strNarrow : null, main: vis.length - (PK ? PK.otherN : 0) };
    return vis.concat(tail);
  }
  w.__nxSetN = 100; w.__nxSearchSet = searchSet; w.__nxQIng = function (q) { try { var r = qIng(QN(q)); return r ? r.label : ''; } catch (e) { return ''; } };
  var ix = null;
  function index() {
    var L = P(), gc = 0; for (var gi = 0; gi < L.length; gi++) if (L[gi].generic || L[gi].activeIngredient) gc++; var sig = L.length + '|' + (L.length ? L[L.length - 1].id : '') + '|' + gc; /* R41 7: a seed that fills the ingredient later refreshes the index, so the panel and the row read the same data */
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
  function stk(p) { try { var S = w.novaStock, k = S && S.keyOf ? S.keyOf(p) : null, own = typeof w.novaInvoiceOwner === 'function' ? w.novaInvoiceOwner() : null; if (k && own && S.available) { var a = S.available(k, own); if (isFinite(a)) return Math.round(a * 100) / 100; } var v = typeof w.novaStockNow === 'function' ? w.novaStockNow(p) : p.stock; return v === null || v === undefined || v === '' ? NaN : Number(v); } catch (e) { return NaN; } }
  function expOnly(p) { /* R66 (Nova 8): stock on hand that is ALL expired (nothing sellable, nothing recalled) never appears in the sale search; the reason shows in the stock screen */
    try { var S = w.novaStock, k = S && S.keyOf ? S.keyOf(p) : null; if (!k || !S.hasLots(k)) return false; var all = S.lots(k).filter(function (l) { return l.onHand > 0; }); if (!all.length) return false; return all.every(function (l) { return l.expired && !l.recalled; }); } catch (e) { return false; }
  }
  function gone(p) { var s = stk(p); return isFinite(s) && s <= 0; } /* known to be out (or only expired lots): never an unknown */
  function strOf(p) { var dv = p && (p.strength || (p.strengthMg != null ? p.strengthMg + ' مجم' : '')); if (dv) return nd(String(dv)).replace(/\s+/g, ' ').trim(); /* the item's own strength data first; the name is only a fallback */ return strNm(p); }
  function strNm(p) { try { return nd(w.novaSearch && w.novaSearch.extractStrength ? w.novaSearch.extractStrength(p) : '').replace(/\s+/g, ' ').trim(); } catch (e) { return ''; } }
  /* R38 6: a strength counts only when it is a plain MASS (number + mg / mcg / g); 15مل, 25ML, 50000 (IU) or a bare number are «other» and switch the headings off for the whole list */
  var MASSRE = /^(\d+(?:\.\d+)?)\s*(مجم|مج|ملجم|mg|mcg|جم|g)$/i;
  function strMg(s) { var m = MASSRE.exec(nd(s || '').trim()); if (!m) return null; var n = Number(m[1]), u = m[2].toLowerCase(); return (u === 'جم' || u === 'g') ? n * 1000 : u === 'mcg' ? n / 1000 : n; }
  function strOther(p) { var s = strOf(p); return !!s && strMg(s) == null; }
  function strVal(s) { var m = /(\d+(?:\.\d+)?)/.exec(s || ''); return m ? Number(m[1]) : null; }
  var PACKW = /^(حبه|حبة|قرص|اقراص|أقراص|شريط|كبسوله|كبسولة|كبسول|كبسولات|امبول|أمبول|علبه|علبة|كيس|مل|مجم|مج|جم|mg|ml|g|tab|tabs|cap|caps)$/i;
  function famOf(p) {
    var n = String(p.name || '').replace(/\[[^\]]*\]/g, ' ').replace(/\s*\(.*$/, ''), w2 = [];
    nd(n).replace(/[(),،]/g, ' ').split(/\s+/).forEach(function (t) { t = t.replace(/\.+$/, ''); if (t && !/[0-9]/.test(t) && !PACKW.test(QN(t))) w2.push(t); });
    return w2.join(' ');
  }
  function famKey(p) { return QN(famOf(p)).replace(/[أإآ]/g, 'ا').replace(/ايكس/g, 'اكس').replace(/ى/g, 'ي').replace(/ة/g, 'ه') || ('#' + p.id); }
  function gnr(g) { var v = String((g[0] && g[0].generic) || '').trim(); return v && g.every(function (p) { return String(p.generic || '').trim() === v; }) ? v : ''; } /* R40 5: no strength on file → the group shows the active ingredient the items DO have (nothing is invented) */
  function dupKey(p) { /* name without the Latin tail, spelling folded, pack words folded; + price (+ barcode) */
    var n = nd(String(p.name || '')).replace(/\[[^\]]*\]/g, ' ').replace(/\s*\(.*$/, '').replace(/[أإآ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه').replace(/ايكس/g, 'اكس').replace(/(\d)\s*([^\d\s.])/g, '$1 $2').replace(/(^|\s)(حبه|قرص|اقراص|tabs?)(?=\s|$)/gi, '$1ق').replace(/[.\s]+/g, ' ').trim();
    return n + '|' + (Math.round((Number(p.price) || 0) * 100) / 100);
  }
  function dedupe(arr) {
    var seen = {}, out = [];
    arr.forEach(function (p) {
      if (p.displaySeed) { out.push(p); return; } var k = dupKey(p), bc = p.barcode ? 'b' + p.barcode + '|' + (Number(p.price) || 0) : '', at = seen[k] != null ? seen[k] : (bc && seen[bc] != null ? seen[bc] : null);
      if (at == null) { seen[k] = out.length; if (bc) seen[bc] = out.length; out.push(p); return; }
      if (!isFinite(stk(out[at])) && isFinite(stk(p))) out[at] = p; /* keep the copy whose stock is known */
    });
    return out;
  }
  var PIN = null;
  var LR = { arr: null, heads: {}, subFrom: -1, subFor: null, noData: null, ing: null };
  /* R77 (Nova #3): query words vs the item's name words. «whole» = every typed word is a whole word of the name (cetal in «سيتال 500» / «CETAL 500»); «prefix» = only the START of a longer word (سيتال in «سيتالو»); a sound match (cetamol = سيتامول) is neither and stays in the main list */
  function nameToks(p) { var out = []; String((p && p.name) || '').split(/[\s().,،\/&+\-]+/).forEach(function (t) { t = QN(t).replace(/\.+$/, ''); if (t) out.push(t); }); return out; }
  function qWords(qn) { return qn.split(' ').filter(function (t) { return t && !/^[0-9.]+$/.test(t) && !UNITW.test(t) && !REVEAL.test(t); }); }
  function famMatch(p, qw) { var tk = nameToks(p), whole = true, pre = true; qw.forEach(function (x) { var eq = false, st = false; tk.forEach(function (t) { if (t === x) eq = true; else if (t.indexOf(x) === 0) st = true; }); if (!eq) whole = false; if (!eq && !st) pre = false; }); return whole ? 'whole' : pre ? 'prefix' : 'sound'; }
  /* R77 (Nova #5): «باراسيتامول 500 مجم» narrows the ingredient list to the 500 items (the typed number is a strength when the query is an ingredient) */
  function qStrength(qn) { var n = qn.split(' ').filter(function (t) { return /^[0-9]+(\.[0-9]+)?$/.test(t) && t.length <= 5; }); if (!n.length) return null; return Number(n[0]); }
  var PK = null, HIDMAP = {};
  /* R78 (Nova #2): ONE wording for the strength-narrowing counter, used by the sale heading and the stock scope line */
  function narrowTxt(sn) { return sn ? T(' · مقيّد بالتركيز ' + sn.v + ' مجم' + (sn.hidden ? ' (' + sn.hidden + ' صنف بتركيز تاني أو غير مسجّل مخفي)' : ''), ' · narrowed to strength ' + sn.v + ' mg' + (sn.hidden ? ' (' + sn.hidden + ' items with another or unrecorded strength hidden)' : '')) : ''; }
  w.__nxNarrowTxt = function () { var l = w.__nxLastQ; return l && l.strNarrow ? narrowTxt(l.strNarrow) : ''; };
  w.__nxOtherN = function () { var l = w.__nxLastQ; return l && l.other ? l.other : 0; };
  /* R40 5 / R169 11: ONE calm line above the list when stock is unknown; in a MIXED list (some rows known, some not) the unknown rows carry their own label and the line only explains it (605's tidySearch creates the note after this file's decorate, so an observer keeps the wording right) */

  /* R170 5: the numbers on a result list add up — the head carries the TOTAL and its parts, a row that is not in the family group above it gets its own «أصناف تانية» head, and the «N تاني تحت» line says «الظاهر X + N = الإجمالي» */
  function listTotals(box) {
    if (!box) return; var kids = [].slice.call(box.children), rows = kids.filter(function (k) { return k.classList && k.classList.contains('suggestion-item'); }), total = rows.length; if (!total) return;
    var subAt = -1, othAt = -1; kids.forEach(function (k, ix) { if (k.classList && k.classList.contains('nx-gh-sub') && subAt < 0) subAt = ix; if (k.classList && k.classList.contains('nx-gh-other') && othAt < 0) othAt = ix; });
    var cur = null, rest = 0; [].slice.call(box.children).forEach(function (k, ix) {
      if (subAt >= 0 && ix >= subAt) return; if (k.classList.contains('nx-gh')) { cur = k.getAttribute('data-nx-k') ? k : null; return; }
      if (!cur || !k.classList.contains('suggestion-item')) return; var pj = LR.arr && LR.arr[parseInt(k.getAttribute('data-idx'), 10)]; if (pj && famKey(pj) !== cur.getAttribute('data-nx-k')) { var h = d.createElement('div'); h.className = 'nx-gh nx-gh-rest'; h.textContent = T('أصناف تانية — 0 صنف', 'Other items — 0'); box.insertBefore(h, k); cur = null; rest++; }
    });
    kids = [].slice.call(box.children); var nSub = 0, nOth = 0, mode = '', restN = 0, lastRest = null;
    kids.forEach(function (k) { if (k.classList.contains('nx-gh-sub')) mode = 'sub'; else if (k.classList.contains('nx-gh-other')) mode = 'oth'; else if (k.classList.contains('nx-gh-rest')) { mode = 'rest'; lastRest = k; k.__n = 0; } else if (k.classList.contains('nx-gh')) mode = ''; else if (k.classList.contains('suggestion-item')) { if (mode === 'sub') nSub++; else if (mode === 'oth') nOth++; else if (mode === 'rest' && lastRest) lastRest.__n++; } });
    kids.forEach(function (k) { if (k.classList.contains('nx-gh-rest')) k.textContent = T('أصناف تانية — ' + k.__n + ' صنف', 'Other items — ' + k.__n); });
    var nMain = total - nSub - nOth, hd = box.querySelector('.nx-gh-cnt,.nx-gh-ing'); if (hd) {
      var parts = [nMain + T(' أساسي', ' main')]; if (nOth) parts.push(nOth + T(' مادة مختلفة', ' other substance')); if (nSub) parts.push(nSub + T(' بدائل', ' substitutes'));
      var t0 = hd.textContent.replace(/\s*\(الإجمالي[^)]*\)/, '').replace(/ \+ \d+ مادة مختلفة في آخر القايمة/, '').replace(/ \(\d+ أساسي[^)]*\)/, ''), t1 = t0.replace(/— \d+ (صنف|items)/, '— ' + total + ' $1') + (parts.length > 1 ? ' (' + parts.join(' + ') + ')' : '');
      if (hd.textContent !== t1) hd.textContent = t1;
    }
    var oth2 = box.querySelector('.nx-gh-other'); if (oth2) { var t2 = oth2.textContent, n2 = t2.replace(/— \d+ /, '— ' + nOth + ' '); if (n2 !== t2) oth2.textContent = n2; }
  }
  function hintTotal(box) { /* R173 6: ONE short line that counts ROWS (measured from their real rectangles) and always adds up to the list header: «الظاهر S من T صنف · A فوق ↑ · B تحت ↓» — at the top, in the middle and at the end of a list that scrolls */
    var h = box && box.querySelector('.nx-more-hint'); if (!h || !box.classList.contains('open')) return; var rows = [].slice.call(box.querySelectorAll('.suggestion-item')), tot = rows.length; if (!tot) return;
    if (h.hidden) return; /* the whole list fits (or it is being re-measured): no line, the header is the total */
    var was = h.style.display; h.style.removeProperty('display');
    var br = box.getBoundingClientRect(), hr = h.getBoundingClientRect(), lim = hr.height ? Math.min(br.bottom, hr.top) : br.bottom, below = 0, above = 0;
    rows.forEach(function (r) { var q = r.getBoundingClientRect(); if (q.bottom > lim + 1) below++; else if (q.bottom <= br.top + 1) above++; });
    if (below <= 0 && above <= 0) { if (was) h.style.setProperty('display', was, 'important'); return; }
    var shown = tot - below - above, ar = T('الظاهر ' + shown + ' من ' + tot + ' صنف' + (above ? ' · ' + above + ' فوق ↑' : '') + (below ? ' · ' + below + ' تحت ↓' : ' — آخر القايمة'), 'Showing ' + shown + ' of ' + tot + ' items' + (above ? ' · ' + above + ' above ↑' : '') + (below ? ' · ' + below + ' below ↓' : ' — end of list')); if (h.textContent !== ar) h.textContent = ar;
  }
  (function () { var sb = $('suggestionsBox'); if (!sb || sb.__nxHT) return; sb.__nxHT = 1; sb.addEventListener('scroll', function () { setTimeout(function () { hintTotal(sb); }, 0); }, { passive: true }); w.addEventListener('resize', function () { setTimeout(function () { hintTotal(sb); }, 60); }); })();

  /* R170 10: customer search — spelling-blind (أ/إ/ا, ى/ي, ة/ه, tashkeel) was already true on every path I measured; what really hides «أحمد السوسي» is the picker's 8-row cap: the best matches come first now (a name that starts with what was typed, then a word that starts with it) and the list says how many matched in all */
  (function () {
    var pk = w.novaCustomerPicker; if (!pk || pk.__nx170 || typeof pk.search !== 'function') return; pk.__nx170 = 1; var o = pk.search.bind(pk);
    pk.search = function (q) { var r = o(q); if (!Array.isArray(r) || r.length < 2) return r; var t = QN(q).split(' ').filter(Boolean)[0]; if (!t || /^\d+$/.test(t)) return r; var sc = function (c) { var n = QN(c.name); return n.indexOf(t) === 0 ? 0 : (' ' + n).indexOf(' ' + t) >= 0 ? 1 : 2; }; return r.map(function (c, i) { return { c: c, s: sc(c), i: i }; }).sort(function (a, b) { return a.s - b.s || a.i - b.i; }).map(function (x) { return x.c; }); };
    var busy = 0; function more() {
      if (busy) return; var l = d.querySelector('.ux-cpick-list'), i = $('uxCustPick'); if (!l || !i) return; busy = 1;
      try { var q = i.value.trim(), n = q ? (pk.search(q) || []).length : 0, shown = l.querySelectorAll('.ux-cpick-row').length, m = l.querySelector('.nx-cmore'); if (n > shown && shown > 0) { var tx = T(n + ' عميل مطابق — الظاهر ' + shown + '، كمّل الاسم أو الموبايل عشان يضيق', n + ' customers match — showing ' + shown + '; type more of the name or the mobile'); if (!m) { m = d.createElement('div'); m.className = 'nx-cmore'; m.setAttribute('role', 'note'); var last = l.querySelector('.ux-cpick-newc,.ux-cpick-reg'); if (last) l.insertBefore(m, last); else l.appendChild(m); } if (m.textContent !== tx) m.textContent = tx; } else if (m) m.remove(); } finally { busy = 0; }
    }
    new MutationObserver(more).observe(d.body, { childList: true, subtree: true });
    CSSX += 'html body .ux-cpick-list .nx-cmore{padding:7px 12px;font:700 13.5px Cairo,sans-serif;color:#5c3b00;background:#fff8ec;border-top:1px solid #e0b36a}';
  })();
  /* R171 7: «active ingredient not recorded» is ONE calm line above the list (with the count), not a badge on every row — each row keeps its «سجّل المادة الفعالة» button */
  function noIngNote(box) {
    if (!box) return; var n = box.querySelectorAll('.suggestion-item[data-nx-noing]').length, el = box.querySelector('.nx-noing-note');
    if (n < 1) { if (el) el.remove(); return; }
    var tx = T(n + (n === 1 ? ' صنف' : ' أصناف') + ' من غير مادة فعالة مسجّلة — البدائل بالمادة مش هتشتغل ليهم لحد ما تسجّلها بزر «سجّل المادة الفعالة» على الصف', n + ' item(s) without a recorded active ingredient — ingredient substitutes need it: use «Register the ingredient» on the row');
    if (!el) { el = d.createElement('div'); el.className = 'nx-noing-note'; el.setAttribute('role', 'note'); var un = box.querySelector('.nx-unk-note'); box.insertBefore(el, un ? un.nextSibling : box.firstChild); }
    if (el.textContent !== tx) el.textContent = tx;
  }
  CSSX += 'html body #suggestionsBox .nx-noing-note{padding:6px 16px;font:700 13.5px/1.5 Cairo,sans-serif;color:#5c3b00;background:#fff8ec;border-bottom:1px solid #f0d9b5;min-height:30px;box-sizing:border-box}';
  function unkNote(box) {
    var un = box && box.querySelector('.nx-unk-note'); if (!un) return; var rows = [].slice.call(box.querySelectorAll('.suggestion-item')), mixed = rows.some(function (r9) { return r9.getAttribute('data-nx-st') === 'known'; }), hasUnk = rows.some(function (r9) { return r9.getAttribute('data-nx-st') === 'unk'; });
    var ut = mixed && hasUnk ? T('الأصناف اللي من غير رقم مخزون: مخزونها وصلاحيتها هيبانوا بعد الجرد، والبيع مش متوقف عليها', 'Items with no stock figure: their stock and expiry show after the stock count; selling them is not blocked') : T('المخزون والصلاحية هيبانوا بعد الجرد', 'Stock and expiry will show after the stock count');
    if (un.textContent !== ut) un.textContent = ut; if (box.firstChild !== un) box.insertBefore(un, box.firstChild);
  }
  (function () { var sb = $('suggestionsBox'); if (!sb) return; var busy = 0; new MutationObserver(function () { if (busy) return; busy = 1; try { unkNote(sb); hintTotal(sb); } finally { busy = 0; } }).observe(sb, { childList: true, subtree: true }); })();

  /* R170 9: the delivery window never sits over the result list (it is hidden while the list is open and comes back when it closes), and no line above / inside the list is cut: notes grow to their text */
  CSSX += 'html body #nxCustLine:has(.nova-rail-cust.is-on) #nxCustWhy:not(#a#a#a#a#a#a){display:none!important}'; /* R171 11: with a customer attached the greyed-actions line sat on top of the customer card and its × button */
  CSSX += 'html body #suggestionsBox small.nx-fr:not(#a#a#a#a){display:block;border:0!important;background:none!important;padding:0!important;box-shadow:none!important;min-height:0!important;font:600 12.5px Cairo,sans-serif;color:#5b6775}';
  CSSX += 'html body #nxPayMore[aria-disabled=true]:not(#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a){opacity:.8!important;cursor:not-allowed!important;background:#eef1f4!important;border-style:dashed!important;color:#5b6775!important;font:0/0 serif!important}html body #nxPayMore[aria-disabled=true]:not(#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a) *{display:none!important}html body #nxPayMore[aria-disabled=true]:not(#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a)::before{content:attr(data-nx-why);font:700 15px/1.2 Cairo,sans-serif!important;color:#5b6775}.nx-mfee{display:block;font:700 12.5px Cairo,sans-serif;color:#5b6775}';
  CSSX += 'html body:has(#suggestionsBox.open > *) #nxDlvX,html body:has(#suggestionsBox.open > *) #nxDiscPre{visibility:hidden!important;pointer-events:none!important}'
    + 'html body #suggestionsBox .nx-clash-note,html body #suggestionsBox .nx-unk-note,html body #suggestionsBox .nx-gh,html body #suggestionsBox .nx-more-hint{height:auto!important;max-height:none!important;overflow:visible!important;white-space:normal!important;line-height:1.5!important;min-height:30px!important;box-sizing:border-box!important}'
    + 'html body #suggestionsBox .nx-clash-note{padding:6px 16px!important}html body #suggestionsBox .nx-more-hint:not(#u0#u1#u2#u3#u4#u5#u6#u7#u8#u9#u10#u11#u12#u13#u14#u15#u16#u17#u18#u19#u20#u21#u22#u23#u24#u25#u26){height:auto!important;min-height:30px!important;line-height:1.3!important;box-sizing:border-box!important;padding:3px 10px!important}';
  CSSX += 'html body #suggestionsBox .nx-stk+.nx-stk2{display:none!important}html body #suggestionsBox .nx-stk2{display:inline-flex;margin-inline-start:8px;font:700 14px Cairo,sans-serif;color:#0b5a29}html body #suggestionsBox .nx-nodata-top{background:#fff8ec!important;border:1px solid #e0b36a!important;border-radius:8px;margin:6px 10px!important;color:#5c3b00!important;font-weight:700!important}';
  function build(ms, q, peek) {
    var qn = QN(q), rev = testOn(), arr = (ms || []).filter(function (p) { return !expOnly(p) && (peek || !sHide(p)); }), heads = {}, have = {}, LR0 = LR; /* R66 (Nova): a test-named item with stock shows in the sale search like any other (the R37 hiding is lifted); an item whose ONLY stock is expired never shows */
    LR = { arr: null, heads: heads, subFrom: -1, subFor: null, noData: null, ing: null, q: qn, otherFrom: -1, otherN: 0, qRaw: String(q || '') };
    arr = dedupe(arr); /* R39 4: the same item (same name, pack, price) shows once */
    arr.forEach(function (p) { have[p.id] = 1; });
    var ig = /^[0-9]{4,}$/.test(qn) ? null : qIng(qn);
    if (ig) { (index().byName[ig.name] || []).slice().sort(function (a, b) { return (a.displaySeed ? 0 : 1) - (b.displaySeed ? 0 : 1); }).forEach(function (p) { /* the labelled preview display items come first so one search shows every stock state */ if (!have[p.id] && (rev || !isTest(p)) && (peek || !sHide(p)) && arr.length < 400) { have[p.id] = 1; arr.push(p); } }); }
    if (ig) arr = igSort(arr, ig.name); /* R75 (Nova #4): the ingredient search is ordered like the substitutes: known stock, then unconfirmed, then known zero */
    var sv = ig ? qStrength(qn) : null, svN = 0; if (sv != null) { var all0 = arr.length; arr = arr.filter(function (p) { var v = strVal(strOf(p)); return v != null && v === sv; }); svN = all0 - arr.length; LR.strNarrow = { v: sv, hidden: svN }; }
    var other = []; if (!ig) { var qw = qWords(qn); if (qw.length && arr.some(function (p) { return famMatch(p, qw) === 'whole'; })) { var keepM = []; arr.forEach(function (p) { (famMatch(p, qw) === 'prefix' ? other : keepM).push(p); }); if (other.length) arr = keepM; } }
    /* 8 (R37, Nova 2): headings per concentration come from the items' strength DATA, only when the list holds two or more known strengths; an item with no known strength stays ungrouped (no invented group) */
    var kv = {}, oth = 0; arr.forEach(function (p) { var m = strMg(strOf(p)); if (m != null) kv[m] = 1; else if (strOther(p)) oth++; });
    if (Object.keys(kv).length > 1 && !oth && !ig) {
      var none = [], by = {}, out = []; arr.forEach(function (p) { var m = strMg(strOf(p)); if (m == null) none.push(p); else (by[m] = by[m] || []).push(p); });
      out = none.slice(); Object.keys(by).map(Number).sort(function (a, b) { return a - b; }).forEach(function (k) { heads[out.length] = [['conc', T('التركيز: ', 'Strength: ') + strOf(by[k][0]) + ' — ' + by[k].length + T(' صنف', ' items')]]; by[k].forEach(function (p) { out.push(p); }); });
      arr = out;
    }
    var concOn = Object.keys(kv).length > 1 && !oth && !ig, prim = arr.length;
    if (!ig && !concOn && prim >= 3) { /* R39 4: no concentration headings possible (mixed or non-mass strengths): items of one product family sit together under a heading with the count and the strengths */
      var fam = {}, ord = [], out2 = [], fb = {}; arr.forEach(function (p) { var k = famKey(p); /* R40 5: «اكسترا» and «ايكسترا» are one family */ if (!fam[k]) { fam[k] = []; ord.push(k); } fam[k].push(p); });
      if (ord.length > 1 && ord.length < prim) {
        ord.forEach(function (k) { var g = fam[k]; if (g.length > 1) { var ss = [], sn = {}; g.forEach(function (p) { var s = strOf(p); if (s && !sn[s]) { sn[s] = 1; ss.push(s); } }); fb[out2.length] = [['fam', famOf(g[0]) + ' — ' + g.length + T(' صنف', ' items') + (ss.length ? ' · ' + ss.join(' / ') : gnr(g) ? ' · ' + gnr(g) : ''), k]]; } g.forEach(function (p) { out2.push(p); }); });
        arr = out2; Object.keys(fb).forEach(function (i) { heads[i] = (heads[i] || []).concat(fb[i]); });
      }
    }
    if (!ig && prim >= 2 && !/^[0-9]{4,}$/.test(qn)) { heads[0] = (heads[0] || []); heads[0].unshift(['cnt', '«' + String(q || '').trim() + '» — ' + prim + T(' صنف', ' items') + (other.length ? T(' + ' + other.length + ' مادة مختلفة في آخر القايمة (الإجمالي ' + (prim + other.length) + ')', ' + ' + other.length + ' different substance at the end of the list (total ' + (prim + other.length) + ')') : '')]); }
    if (ig) { LR.ing = ig; heads[0] = (heads[0] || []); heads[0].unshift(['ing', T('المادة الفعالة: ', 'Active ingredient: ') + ig.label + ' — ' + arr.length + T(' صنف', ' items') + narrowTxt(LR.strNarrow) + T(' · الترتيب: المعروف مخزونه الأول، وغير المؤكد بعده، والنافد آخر واحد — وجوّه كل مجموعة الأرخص الأول (المركّب أو التركيز المختلف متعلّم على صفّه)', ' · order: known stock, then unconfirmed, then out of stock — inside each group the cheapest first (a compound or another strength is flagged on its row)')]); }
    var mainN = arr.length;
    if (other.length) { LR.otherFrom = arr.length; LR.otherN = other.length; arr = arr.concat(other); }
    if (peek) { PK = { otherFrom: LR.otherFrom, otherN: LR.otherN, strNarrow: LR.strNarrow || null, ing: LR.ing }; LR = LR0; return arr; }
    { /* R76 (Nova #3): the substitutes of a pressed row also open inside an ingredient list, and then they show even the equivalents already listed above (before: «no substitutes» although eleven shared the ingredient) */
      var focus = null, pinned = false; if (PIN && PIN.q === qn) for (var j = 0; j < arr.length; j++) if (arr[j].id === PIN.id) { focus = arr[j]; pinned = true; break; } /* the row that was just pressed */
      if (!focus && !ig) for (var i = 0; i < Math.min(3, arr.length); i++) if (gone(arr[i])) { focus = arr[i]; break; }
      if (focus) {
        var key = ingKey(focus);
        if (!key) LR.noData = focus;
        else {
          var subs = subsOf(focus, rev).filter(function (p) { return (pinned || !have[p.id]) && !expOnly(p) && (peek || !sHide(p)); }); /* R75: compounds and other strengths are offered too, each flagged; known-zero ones come last */
          subs = subs.slice(0, 12);
          LR.subFor = { p: focus, key: key, n: subs.length };
          if (subs.length) { LR.subFrom = arr.length; arr = arr.concat(subs); }
        }
      }
    }
    LR.arr = arr; return arr;
  }
  function wrapRank() {
    var o = w.novaRankSuggest; if (typeof o !== 'function') return false; if (o.__nx7) return true; w.__nxRank0 = o;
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
      var sb = box.querySelector('#novaShortageBtn'); if (sb && !box.querySelector('.nx-nodata') && String((($('mainSearchInput') || {}).value) || '').trim().length >= 2 && !sb.parentNode.querySelector('[data-nx-unreg]')) { var ub = d.createElement('button'); ub.type = 'button'; ub.className = 'btn btn-secondary nx-unreg-b'; ub.setAttribute('data-nx-unreg', '1'); ub.textContent = T('+ أضف صنف غير مسجّل (اسم + سعر)', '+ Add an unregistered item (name + price)'); sb.insertAdjacentElement('afterend', ub); }
      if (sb && !box.querySelector('.nx-nodata')) { var nd0 = d.createElement('div'); nd0.className = 'nx-nodata'; nd0.setAttribute('role', 'note'); nd0.textContent = T('مفيش دواء بالاسم ده، ومفيش بيانات مادة فعالة للصنف ده علشان نعرض له بدائل. تقدر تسجّله نقص.', 'No medicine with this name, and no active-ingredient data to offer substitutes. You can record it as a shortage.'); sb.parentNode.parentNode.insertBefore(nd0, sb.parentNode); }
      return;
    }
    if (!arr || arr.length !== rows.length) return;
    box.classList.toggle('nx-grouped', Object.keys(LR.heads).some(function (k) { return LR.heads[k].some(function (h) { return h[0] === 'conc'; }); }));
    var cust = w.novaAttachedCustomer, lb = cust ? lastBuys(cust) : null, q0 = LR.qRaw || '', hasIngAny = arr.some(function (x) { try { return ingNames(x).length > 0; } catch (e) { return false; } });
    rows.forEach(function (r, i) {
      var p = arr[i]; if (!p) return;
      var hs = (LR.heads[i] || []).slice(); if (i === LR.subFrom && LR.subFor) { var f = LR.subFor; hs.push(['sub', T('بدائل بنفس المادة (' + ingLabel(f.key) + ') — المعروف مخزونه الأول، وكل بديل تركيزه أو تركيبته مختلفة متعلّم — «' + String(f.p.name).replace(/\s*\(.*$/, '') + '»' + (isFinite(stk(f.p)) ? (stk(f.p) > 0 ? '' : ' مش متاح') : ' مخزونه غير مؤكد'), 'Same active ingredient (' + ingLabel(f.key) + ') — «' + String(f.p.name).replace(/\s*\(.*$/, '') + '» is not available')]); }
      if (LR.otherFrom >= 0 && i === LR.otherFrom) hs.push(['other', T('أسماء تانية بتبدأ بنفس الحروف — 0 صنف · مادة مختلفة، مش بدائل لـ«' + String(q0 || '').trim() + '» — راجع المادة قبل البيع', 'Other names starting with the same letters — 0 items · a different substance, not a substitute for «' + String(q0 || '').trim() + '» — check before selling')]);
      hs.forEach(function (h) { var e = d.createElement('div'); e.className = 'nx-gh nx-gh-' + h[0]; e.textContent = h[1]; if (h[2]) e.setAttribute('data-nx-k', h[2]); box.insertBefore(e, r); });
      var tx = r.querySelector('.sugg-product-text'); if (!tx) return;
      var ge = r.querySelector('.sugg-en'); if (ge) { if (junkEn(ge.textContent)) ge.style.setProperty('display', 'none', 'important'); else ge.style.removeProperty('display'); } /* R169 2 */
      var old = tx.querySelector('.nx-sub2'); if (old) old.remove();
      var bits = [], shelf = p.shelf || p.rack || p.location || (/^رف|shelf/i.test(String(p.category || '')) ? p.category : ''), mk = p.manufacturer || p.company || p.maker;
      if (shelf) bits.push('<span class="nx-shelf">' + E(/^رف/.test(shelf) ? shelf : T('رف ', 'Shelf ') + shelf) + '</span>');
      if (mk) bits.push('<span class="nx-mk">' + E(mk) + '</span>');
      var k = lb && (lb[String(p.barcode)] || null); if (k) bits.push('<span class="nx-lp">' + T('آخر مرة: ', 'Last: ') + '<bdi dir="ltr">' + M(k.price) + '</bdi> · ' + E(dayOf(k.at)) + '</span>');
      var svc = stk(p), mt = r.querySelector('.sugg-meta'), oc = r.querySelector('.nx-stk2'); /* R170 4: the same stock figure on EVERY row of the item (direct search, ingredient group, substitutes): when the core / owner-controls chip is missing, this one draws it from the same stock the quantity guard uses */
      if (oc) oc.remove();
      if (mt && isFinite(svc) && svc > 0) { var pr9 = mt.querySelector('.sugg-price'); if (pr9 && !mt.querySelector('.nx-stk')) { var c9 = d.createElement('span'); c9.className = 'nx-stk2'; c9.innerHTML = '<b>' + T('متوفر ', 'Available ') + svc + '</b>' + (fracTxt(svc) ? '<small class="nx-fr">' + fracTxt(svc).replace(/^[\d.]+\s*/, '').replace(/[()]/g, '') + '</small>' : ''); pr9.parentNode.insertBefore(c9, pr9.nextSibling); } }
      if (String(p.category || '') === UNREG) bits.push('<span class="nx-pill chg" data-nx-flag="unreg">' + T('صنف غير مسجّل — اتضاف من البيع', 'Unregistered item — added from the sale screen') + '</span>');
      var sv = stk(p); if (isFinite(sv) && sv > 0 && sv <= LOW) bits.push('<span class="nx-low">' + T('قرب يخلص (' + sv + ')', 'running low (' + sv + ')') + '</span>');
      var sv0 = stk(p), stt = isFinite(sv0) ? (sv0 > 0 ? 'known' : 'zero') : 'unk'; r.setAttribute('data-nx-st', stt); /* R170 4: no per-row «unconfirmed» badge — ONE calm line on the list says it */ /* R38 4: known / unconfirmed / zero each look different at first glance */
      if (LR.ing && !(LR.subFrom >= 0 && i >= LR.subFrom)) { var xi = ingNames(p).filter(function (n) { return n !== LR.ing.name; }); if (xi.length) bits.push('<span class="nx-pill chg" data-nx-flag="extra">' + E(T('فيه مادة إضافية: ', 'Extra ingredient: ') + ingLabel(xi.join('+'))) + '</span>'); }
      if (r.classList.contains('nx-clash') && !(LR.subFrom >= 0 && i >= LR.subFrom)) bits.push('<span class="nx-pill chg" data-nx-flag="clash">' + E(T('تركيز مختلف عن اللي جنبه: ', 'Different strength from its neighbour: ') + (strOf(p) || T('غير مسجّل', 'not recorded'))) + '</span>'); /* R77 (Nova #6): the yellow banner's promise is kept ON the row */
      if (!ingNames(p).length && !(LR.subFrom >= 0 && i >= LR.subFrom)) r.setAttribute('data-nx-noing', '1'); bits.push('<button type="button" class="nx-ra" data-ra="reging" data-i="' + i + '">' + T('سجّل المادة الفعالة', 'Register the ingredient') + '</button>'); /* R77 (Nova #7): never a silent gap in a list where the other rows show their ingredient */
      if (LR.otherFrom >= 0 && i >= LR.otherFrom && (LR.subFrom < 0 || i < LR.subFrom)) bits.push('<span class="nx-pill chg" data-nx-flag="other">' + T('مادة مختلفة', 'Different substance') + '</span>');
      if (LR.subFrom >= 0 && i >= LR.subFrom && LR.subFor) subFlags(LR.subFor.p, p).forEach(function (f) { bits.push('<span class="nx-pill chg" data-nx-flag="' + f[0] + '">' + E(f[1]) + '</span>'); });
      if (LR.subFrom >= 0 && i >= LR.subFrom && stt !== 'zero') bits.push(stt === 'known' ? '<span class="nx-pill ok">' + T('متاح (' + sv0 + ')', 'In stock (' + sv0 + ')') + '</span>' : ''); /* R170 4: the unconfirmed ones are covered by the one list line (R73 kept: known-stock substitutes first, each known one shows «متاح»)  /* R73 (Nova 5): in the substitutes list the known-stock ones come first and every unconfirmed one says so, without blocking the sale */
      var OFFB = '<button type="button" class="nx-ra" data-ra="subs" data-i="' + i + '" title="' + E(T('مفيش مادة فعالة مسجّلة للصنف ده — بيعرض الأصناف بنفس الاسم التجاري وبيقول كده صراحة', 'No active ingredient is recorded — shows the items of the same brand name and says so')) + '">' + T('بدائل', 'Substitutes') + '</button>'; /* R169 3: never a dead button — with no ingredient data it still opens the same-brand items and states what it cannot know */
      if (!ingNames(p).length && !(LR.subFrom >= 0 && i >= LR.subFrom) && stt === 'known') bits.push(OFFB);
      if (stt === 'known' && hasEq(p)) bits.push('<button type="button" class="nx-ra" data-ra="subs" data-i="' + i + '">' + T('بدائل', 'Substitutes') + '</button>');
      if (stt !== 'known') bits.push((stt === 'zero' ? '<span class="nx-pill zero">' + T('نفد — صفر في المخزون', 'Out of stock') + '</span>' : '') + (!ingNames(p).length && !(LR.subFrom >= 0 && i >= LR.subFrom) ? OFFB : '<button type="button" class="nx-ra" data-ra="subs" data-i="' + i + '">' + T('بدائل', 'Substitutes') + '</button>') + '<button type="button" class="nx-ra" data-ra="short" data-i="' + i + '">' + T('سجّل نقص', 'Record shortage') + '</button>');
      r.classList.toggle('nx-gone', gone(p)); r.removeAttribute('aria-disabled'); if (gone(p)) r.setAttribute('title', T('صفر في المخزون — دوس عليه يعرض البدائل، أو سجّل نقص', 'Zero stock — press for substitutes, or record the shortage')); else if (r.getAttribute('title') && /صفر في المخزون|Zero stock/.test(r.getAttribute('title'))) r.removeAttribute('title'); /* R169 3: the row is not «disabled» — its buttons work */
      var sc = gone(p) ? null : stripConv(p); if (!sc && w.__nxCanReg && w.__nxCanReg(p)) bits.push('<button type="button" class="nx-strip" data-reg="1" data-i="' + i + '" aria-label="' + T('سجّل الشريط وبيع شريط', 'Register strips and sell a strip') + '">' + T('سجّل الشريط وبيع', 'Register strip and sell') + '</button>'); if (sc) bits.push('<button type="button" class="nx-strip" data-i="' + i + '" aria-label="' + T('أضف شريط', 'Add one strip') + '">' + T('شريط', 'Strip') + ' <bdi dir="ltr">' + M(sc.unitPrice) + '</bdi></button>');
      if (bits.length) { var s2 = d.createElement('div'); s2.className = 'nx-sub2'; s2.innerHTML = bits.join(''); tx.appendChild(s2); }
    });
    if (LR.subFor && LR.subFrom < 0) { var nt = d.createElement('div'); nt.className = 'nx-nodata'; nt.setAttribute('role', 'note'); nt.textContent = T('مفيش بدائل متاحة بنفس المادة (' + ingLabel(LR.subFor.key) + ').', 'No available substitute with the same active ingredient (' + ingLabel(LR.subFor.key) + ').'); box.insertBefore(nt, rows[rows.length - 1].nextSibling); }
    if (LR.noData) { var n2 = d.createElement('div'); n2.className = 'nx-nodata'; n2.setAttribute('role', 'note'); n2.textContent = !ingNames(LR.noData).length ? (function () { var ok = (LR.arr || arr || []).filter(function (x) { return x !== LR.noData && isFinite(stk(x)) && stk(x) > 0; }), other = (LR.arr || arr || []).filter(function (x) { return x !== LR.noData; }).length; return ok.length ? T('مفيش بدائل مؤكدة: الصنف ده ما لوش مادة فعالة مسجّلة. الأصناف اللي فوق نفس الاسم التجاري بأحجام تانية (' + ok.length + ' من ' + other + ' ليهم رقم «متوفر» على صفهم: ' + ok.map(function (x) { return String(x.name || '').replace(/\s*\(.*$/, '') + ' ' + stk(x); }).join('، ') + ') — مش بدائل بالمادة. سجّل المادة الفعالة عشان تظهر البدائل الحقيقية، أو سجّله نقص.', 'No confirmed substitutes: this item has no recorded active ingredient. The items above share the brand name in other sizes — not ingredient substitutes. Register the ingredient to see real ones, or record a shortage.') : T('مفيش بدائل: الصنف ده ما لوش مادة فعالة مسجّلة، ومفيش صنف تاني بنفس الاسم التجاري ليه رقم مخزون متوفر. سجّل المادة الفعالة عشان تظهر البدائل الحقيقية، أو سجّله نقص.', 'No substitutes: this item has no recorded active ingredient and no other item with the same brand name has a known stock. Register the ingredient to see real ones, or record a shortage.'); })() : !isFinite(stk(LR.noData)) ? T('الصنف ده مخزونه غير مؤكد وما لوش بيانات مادة فعالة، فمفيش بدائل أعرضها. تقدر تسجّله نقص.', 'This item has unconfirmed stock and no active-ingredient data, so no substitutes can be shown. You can record a shortage.') : stk(LR.noData) > 0 ? T('الصنف ده ما لوش بيانات مادة فعالة، فمفيش بدائل أعرضها. تقدر تسجّله نقص.', 'This item has no active-ingredient data, so no substitutes can be shown. You can record a shortage.') : T('الصنف ده مش متاح ومفيش له بيانات مادة فعالة، فمفيش بدائل أعرضها. تقدر تسجّله نقص.', 'This item is not available and has no active-ingredient data, so no substitutes can be shown. You can record a shortage.'); n2.classList.add('nx-nodata-top'); var un0 = box.querySelector('.nx-unk-note'); box.insertBefore(n2, un0 ? un0.nextSibling : box.firstChild); /* R170 6: the answer to «بدائل» sits at the TOP of the list where it is seen */
      if (!box.querySelector('#novaShortageBtn')) { var wrap = d.createElement('div'); wrap.className = 'nx-nodata'; wrap.innerHTML = '<button type="button" class="btn btn-secondary" id="novaShortageBtn" style="min-height:44px">' + T('سجّل نقص', 'Record shortage') + '</button>'; box.insertBefore(wrap, n2.nextSibling); } }
    if (LR.subFor && !box.querySelector('#novaShortageBtn')) { var wr2 = d.createElement('div'); wr2.className = 'nx-nodata'; wr2.innerHTML = '<button type="button" class="btn btn-secondary" id="novaShortageBtn" style="min-height:44px">' + T('سجّل نقص', 'Record shortage') + '</button>'; box.appendChild(wr2); }
    /* R41 1: every heading counts the rows it really sits above (after the de-duplication and the substitutes section), never a stale number */
    (function () {
      var kids = [].slice.call(box.children), sub = kids.filter(function (k) { return k.classList.contains('nx-gh-sub'); })[0], subAt = sub ? kids.indexOf(sub) : kids.length, oth = kids.filter(function (k) { return k.classList.contains('nx-gh-other'); })[0], othAt = oth ? kids.indexOf(oth) : kids.length;
      kids.forEach(function (h, at) {
        if (!h.classList || !h.classList.contains('nx-gh') || h.classList.contains('nx-gh-sub') || h.classList.contains('nx-gh-ing')) return; if (h.classList.contains('nx-gh-other')) { var no2 = 0; for (var j2 = at + 1; j2 < subAt; j2++) if (kids[j2].classList.contains('suggestion-item')) no2++; var t2 = h.textContent, n2 = t2.replace(/— \d+ /, '— ' + no2 + ' '); if (n2 !== t2 && no2 > 0) h.textContent = n2; return; }
        var n = 0, j = at + 1, fk = h.getAttribute('data-nx-k'); if (fk) { for (j = at + 1; j < subAt; j++) { var kj = kids[j]; if (kj.classList.contains('suggestion-item')) { var pj = LR.arr && LR.arr[parseInt(kj.getAttribute('data-idx'), 10)]; if (pj && famKey(pj) === fk) n++; } } } else if (h.classList.contains('nx-gh-cnt')) { for (j = at + 1; j < Math.min(subAt, othAt); j++) if (kids[j].classList.contains('suggestion-item')) n++; }
        else for (j = at + 1; j < kids.length; j++) { var k = kids[j]; if (k.classList.contains('suggestion-item')) n++; else if (k.classList.contains('nx-gh')) break; }
        var tx = h.textContent, nt = tx.replace(/— \d+ /, '— ' + n + ' '); if (nt !== tx && n > 0) h.textContent = nt;
      });
    })();
    listTotals(box); noIngNote(box); unkNote(box); fracRows(box); /* R40 5 + R169 11 + R170 5 */
  }

  /* ---------- R37: a one-click strip, and an out-of-stock row never enters the cart ---------- */
  function stripConv(p) { try { var c = w.novaUnits && w.novaUnits.convert(p, 1, 'strip'); return c && c.ok && c.unit === 'strip' && Number(c.unitPrice) > 0 ? c : null; } catch (e) { return null; } }
  function rowProd(el) { var r = el && el.closest && el.closest('.suggestion-item'); if (!r || !LR.arr) return null; var i = parseInt(r.getAttribute('data-idx'), 10); return isFinite(i) ? LR.arr[i] || null : null; }
  function clearSearch() { var inp = $('mainSearchInput'); if (inp) { inp.value = ''; inp.dispatchEvent(new Event('input', { bubbles: true })); inp.focus(); } }
  function hasEq(p) { try { return subsOf(p, testOn()).filter(function (x) { return !expOnly(x); }).length > 0; } catch (e) { return false; } }
  function goneAct(p, cap) { /* the row is pressed: no cart change; the search turns to this item so the same-ingredient substitutes and «سجّل نقص» show at once */
    var inp = $('mainSearchInput'); if (!inp) return; var nm = String(p.name || '').replace(/\[[^\]]*\]/g, ' ').replace(/\s*\(.*$/, '').replace(/\s+\d.*$/, '').trim() || String(p.name);
    PIN = { q: QN(nm), id: p.id }; inp.value = nm; inp.dispatchEvent(new Event('input', { bubbles: true })); inp.focus();
    /* R40 4: the toast is decided AFTER the list is drawn, from what the list really shows — it never claims substitutes that are not there */
    setTimeout(function () {
      if (!w.showToast) return; var has = !!(LR.subFor && LR.subFrom >= 0 && LR.subFor.n > 0), shown = isFinite(stk(p));
      var xm = cap > 0 || !w.__nxExpMsg || !p.barcode ? null : w.__nxExpMsg(String(p.barcode));
      w.showToast(xm ? xm + (has ? T(' — دي بدائل بنفس المادة، أو سجّله نقص.', ' — same-ingredient substitutes below, or record the shortage.') : T(' — تقدر تسجّله نقص.', ' — you can record the shortage.')) : cap > 0
        ? (has ? T('الكمية اتسقفت عند المتوفر ' + cap + '. دي بدائل بنفس المادة لو محتاج أكتر.', 'The quantity was capped at the ' + cap + ' available. Same-ingredient substitutes below if you need more.') : T('الكمية اتسقفت عند المتوفر ' + cap + '. مفيش بدائل مسجّلة للصنف ده.', 'The quantity was capped at the ' + cap + ' available. No substitutes are recorded for this item.'))
        : shown && stk(p) > 0
          ? (has ? T('«' + nm + '» متاح (' + stk(p) + '). دي بدائل بنفس المادة، كل واحد تركيزه أو تركيبته مختلفة متعلّم.', '«' + nm + '» is in stock (' + stk(p) + '). Same-ingredient substitutes below, each flagged when its strength or formula differs.') : T('«' + nm + '» متاح ومفيش بدائل مسجّلة.', '«' + nm + '» is in stock and no substitutes are recorded.'))
        : shown
          ? (has ? T('«' + nm + '» مش متاح. دي بدائل بنفس المادة، أو سجّله نقص.', '«' + nm + '» is out of stock. Same-ingredient substitutes below, or record the shortage.') : T('«' + nm + '» مش متاح ومفيش بدائل مسجّلة. تقدر تسجّله نقص.', '«' + nm + '» is out of stock and no substitutes are recorded. You can record the shortage.'))
          : (has ? T('«' + nm + '» مخزونه غير مؤكد. دي بدائل بنفس المادة، أو سجّله نقص.', '«' + nm + '» has no confirmed stock. Same-ingredient substitutes below, or record the shortage.') : T('«' + nm + '» مخزونه غير مؤكد ومفيش بدائل مسجّلة. تقدر تسجّله نقص.', '«' + nm + '» has no confirmed stock and no substitutes are recorded. You can record the shortage.')));
    }, 260);
    setTimeout(function () { var h = $('suggestionsBox') && $('suggestionsBox').querySelector('.nx-gh-sub'); if (h && h.scrollIntoView) h.scrollIntoView({ block: 'nearest' }); }, 120);
  }
  d.addEventListener('click', function (e) {
    var t = e.target; if (!t || !t.closest) return; var box = $('suggestionsBox'); if (!box || !box.contains(t) || box.dataset.mode !== 'PRODUCT') return;
    var ra = t.closest('.nx-ra');
    if (ra) { e.preventDefault(); e.stopImmediatePropagation(); var rp = LR.arr && LR.arr[parseInt(ra.getAttribute('data-i'), 10)]; if (!rp) return;
      if (ra.getAttribute('data-ra') === 'reging') { if (w.__nxRegIng) w.__nxRegIng(rp, function () { var q = $('mainSearchInput'); if (q) q.dispatchEvent(new Event('input', { bubbles: true })); }); }
      else if (ra.getAttribute('data-ra') === 'subs') goneAct(rp);
      else { var rn = String(rp.name || '').replace(/\s*\(.*$/, ''); if (w.novaShortages && w.novaShortages.add(rn, 1) && w.showToast) w.showToast(T('تم تسجيل النقص: ' + rn, 'Shortage recorded: ' + rn)); }
      return; }
    var sb = t.closest('.nx-strip');
    if (sb && !sb.hasAttribute('data-reg')) { e.preventDefault(); e.stopImmediatePropagation(); var sp = LR.arr && LR.arr[parseInt(sb.getAttribute('data-i'), 10)]; if (sp && w.__nxAddU) { w.__nxAddU(sp, 'strip'); clearSearch(); } return; }
    if (t.closest('#novaShortageBtn') && (LR.subFor || LR.noData)) { var f = (LR.subFor && LR.subFor.p) || LR.noData, nm = String(f.name || '').replace(/\s*\(.*$/, ''); if (w.novaShortages && w.novaShortages.add(nm, 1)) { e.stopImmediatePropagation(); if (w.showToast) w.showToast(T('تم تسجيل النقص: ' + nm, 'Shortage recorded: ' + nm)); } return; }
    var gp = rowProd(t); if (gp && gone(gp)) { e.preventDefault(); e.stopImmediatePropagation(); goneAct(gp); }
  }, true);
  d.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' || !e.target || e.target.id !== 'mainSearchInput') return; var box = $('suggestionsBox'); if (!box || !box.classList.contains('open') || box.dataset.mode !== 'PRODUCT' || !LR.arr) return;
    var q = String(e.target.value || '').trim(), p = null;
    if (/^\d{6,}$/.test(nd(q))) { p = P().filter(function (x) { return String(x.barcode) === nd(q); })[0] || null; }
    if (!p) { var rows = [].slice.call(box.querySelectorAll('.suggestion-item')), sel = box.querySelector('.suggestion-item.selected') || rows[0]; if (sel) p = rowProd(sel); }
    if (p && gone(p)) { e.preventDefault(); e.stopImmediatePropagation(); goneAct(p); }
  }, true);

  /* ---------- R169 5: an item that is NOT in the catalog — name + price (+ «sold by the strip») in one press, from the sale search; the same approval rule as adding an item (one approval for the shift), a logged trace, a visible «غير مسجّل» tag ---------- */
  var UNREG = 'غير مسجّل';
  function unregProd(id, name) { try { var P = (w.NOVA_DEMO && w.NOVA_DEMO.products) || []; for (var i = 0; i < P.length; i++) { var p = P[i]; if (p && String(p.category || '') === UNREG && ((id != null && String(p.id) === String(id)) || (name && p.name === name))) return p; } } catch (e) { /* kept */ } return null; }
  /* R170 7: the invoice line of an unregistered item carries a plain badge — it is not in the catalog and its stock is NOT deducted */
  (function () { var tb = $('invoiceTableBody'); if (!tb) return; var busy = 0; function paint() { if (busy) return; busy = 1; try { [].forEach.call(tb.querySelectorAll('tr[data-id]'), function (tr) { var ti = tr.querySelector('.item-title'); if (!ti) return; var has = tr.querySelector('[data-nx-ub]'), u = unregProd(tr.getAttribute('data-id'), String(ti.textContent || '').trim()); if (u && !has) { var b = d.createElement('span'); b.className = 'nx-ub'; b.setAttribute('data-nx-ub', '1'); b.textContent = T('صنف غير مسجّل — المخزون مش هيتخصم', 'Unregistered item — stock is NOT deducted'); ti.insertAdjacentElement('afterend', b); } else if (!u && has) has.remove(); }); } finally { busy = 0; } } new MutationObserver(paint).observe(tb, { childList: true, subtree: true }); paint(); })();
  CSSX += 'html body #invoiceTableBody .nx-ub{display:inline-block;margin:2px 0;padding:2px 8px;border:1px solid #d99a2b;border-radius:999px;background:#fff3d6;color:#5c3b00;font:700 13px Cairo,sans-serif}';
  function unregForm(q) {
    var old = $('nxUnreg'); if (old) old.remove(); var raw = String(q || '').trim(), isBar = /^\d{6,}$/.test(nd(raw)), ov = d.createElement('div'); ov.id = 'nxUnreg'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-labelledby', 'nxUnregT'); ov.dir = en() ? 'ltr' : 'rtl';
    ov.innerHTML = '<form class="nx-stk-card" novalidate><h3 id="nxUnregT">' + T('إضافة صنف غير مسجّل', 'Add an unregistered item') + '</h3><p>' + T('الصنف مش في الكتالوج. اكتب الاسم والسعر وهيدخل الفاتورة، ومتعلّم «غير مسجّل» في الكتالوج وسجل النشاط. ⚠ المخزون مش هيتخصم من الجرد — لأن الصنف مش مسجّل في الكتالوج.', 'This item is not in the catalog. Type the name and price: it joins the invoice, tagged «unregistered» in the catalog and the activity log. ⚠ Its stock will NOT be deducted — the item is not in the catalog.') + '</p>'
      + '<label>' + T('الاسم', 'Name') + '<input name="n" maxlength="80" autocomplete="off" value="' + E(isBar ? '' : raw) + '"></label><label>' + T('السعر (ج.م)', 'Price (EGP)') + '<input name="p" dir="ltr" inputmode="decimal" autocomplete="off"></label>'
      + '<label class="nx-ur-c"><input type="checkbox" name="s"> ' + T('بيع شريط (السعر ده سعر الشريط)', 'Sold by the strip (the price is per strip)') + '</label>' + (isBar ? '<p class="m">' + T('الباركود: ', 'Barcode: ') + '<bdi dir="ltr">' + E(nd(raw)) + '</bdi></p>' : '') + '<p class="nx-f-why bad" role="alert" data-nx-uer></p>'
      + '<div class="nx-stk-btns"><button type="submit" class="btn btn-primary">' + T('أضف وحطه في الفاتورة', 'Add and put on the invoice') + '</button><button type="button" class="btn btn-secondary" data-k="x">' + T('إلغاء', 'Cancel') + '</button></div></form>';
    d.body.appendChild(ov); var f = ov.querySelector('form'), er = ov.querySelector('[data-nx-uer]'), ni = f.querySelector('[name=n]'), pi = f.querySelector('[name=p]'); try { (ni.value ? pi : ni).focus(); } catch (e0) { /* kept */ }
    function shut() { if (ov.parentNode) ov.remove(); var si = $('mainSearchInput'); if (si) si.focus(); }
    ov.addEventListener('click', function (e) { if (e.target === ov || (e.target.closest && e.target.closest('[data-k=x]'))) shut(); });
    ov.addEventListener('keydown', function (e) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); shut(); } });
    f.addEventListener('submit', function (e) {
      e.preventDefault(); var nm = ni.value.trim(), pr = Number(nd(String(pi.value || '')).replace(/[٫,]/g, '.')), strip = !!f.querySelector('[name=s]').checked;
      if (nm.length < 2) { er.textContent = T('اكتب اسم الصنف.', 'Type the item name.'); return; } if (!isFinite(pr) || pr <= 0) { er.textContent = T('اكتب سعر أكبر من صفر.', 'Type a price above zero.'); return; }
      var k = K(), C = w.novaCatalogApi; if (!k || !k.askOwner || !C || !C.addItem) { er.textContent = T('الإضافة مش متاحة دلوقتي.', 'Adding is not available now.'); return; }
      ov.hidden = true;
      k.askOwner(['إضافة صنف غير مسجّل', 'Add an unregistered item'], 0, 'products').then(function (ok) {
        if (!ok) { ov.hidden = false; er.textContent = T('ما اتضافش: محتاج اعتماد صاحب / مدير.', 'Not added: it needs an owner / manager approval.'); return; }
        var res = C.addItem({ name: nm, price: pr, pack: strip ? 'شريط' : 'علبة', category: UNREG, barcode: isBar ? nd(raw) : '' });
        if (!res || !res.ok) { ov.hidden = false; er.textContent = (res && res.message) || T('ما اتحفظش الصنف.', 'The item was not saved.'); return; }
        var ap = (k.scGet && k.scGet('products') || {}).ap || k.who(); if (k.KIND && !k.KIND.unreg) k.KIND.unreg = ['إضافة صنف غير مسجّل من البيع', 'Unregistered item added from the sale screen'];
        k.record(['unreg', { r: nm + ' — ' + M(pr) + ' ج.م' + (strip ? ' (شريط)' : '') + ' — صنف غير مسجّل في الكتالوج، مخزونه غير مؤكد', a: pr, by: k.who(), ap: ap }, Date.now()]);
        shut(); if (w.novaAddItem) w.novaAddItem(res.item); clearSearch(); if (w.showToast) w.showToast(T('اتضاف «' + nm + '» (غير مسجّل) على الفاتورة — اتسجّل في سجل النشاط.', '«' + nm + '» (unregistered) added to the invoice — logged.'));
      });
    });
  }
  d.addEventListener('click', function (e) { var b = e.target && e.target.closest ? e.target.closest('[data-nx-unreg]') : null; if (!b) return; e.preventDefault(); e.stopImmediatePropagation(); var si = $('mainSearchInput'); unregForm(si ? si.value : ''); }, true);
  CSSX += '#nxUnreg{position:fixed;inset:0;z-index:100002;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;padding:16px}#nxUnreg[hidden]{display:none}#nxUnreg .nx-stk-card{background:#fff;color:#1b2430;border-radius:14px;padding:18px;max-width:440px;width:100%;box-shadow:0 12px 36px rgba(0,0,0,.28);display:flex;flex-direction:column;gap:8px}#nxUnreg h3{margin:0;font:800 17px Cairo,sans-serif}#nxUnreg p{margin:0;font:600 14px/1.6 Cairo,sans-serif}#nxUnreg label{display:flex;flex-direction:column;gap:3px;font:700 13.5px Cairo,sans-serif}#nxUnreg label.nx-ur-c{flex-direction:row;align-items:center;gap:8px;min-height:44px}html body #nxUnreg input:not([type=checkbox]){min-height:44px;box-sizing:border-box;border:1px solid #cfd6de;border-radius:10px;padding:6px 10px;font:700 15px Cairo,sans-serif;background:#fff;color:#1b2430;width:100%}#nxUnreg .nx-stk-btns .btn{font:800 15px Cairo,sans-serif}#nxUnreg input[type=checkbox]{width:22px;height:22px;accent-color:#15803d}#nxUnreg .nx-stk-btns{display:flex;gap:8px}#nxUnreg .nx-stk-btns .btn{flex:1;min-height:44px}#suggestionsBox .nx-unreg-b{min-height:44px;margin-inline-start:8px}';
  /* R169 4: while the quantity is being typed, the line says what the quantity and the total WILL be (known stock caps it; unknown stock is said out loud) — the stored line changes on Enter / Tab as before */
  d.addEventListener('input', function (e) {
    var i = e.target; if (!i || !i.classList || !i.classList.contains('qty-input')) return; var td = i.parentNode, note = td && td.querySelector('.nx-qp'), l = cartByRef(i.getAttribute('data-line-id') || i.getAttribute('data-id')), raw = nd(String(i.value || '')).trim();
    if (!l || !/^\d+$/.test(raw) || Number(raw) === Number(l.qty) || Number(raw) < 1) { if (note) note.remove(); return; }
    var q = Number(raw), info = roomFor(l), cap = info ? Math.floor(info.room * info.f + 1e-7) : null, pr = Number(l.price) || 0, eq = function (n) { return n + ' × ' + M(pr) + ' = ' + M(n * pr); }, txt;
    var fx = info ? fracTxt(info.room * info.f) : '';
    if (cap != null && q > cap) txt = T('المتاح ' + (fx || cap) + ' — الكمية هتقف عند ' + cap + ': ' + eq(cap) + ' (ومعاها بدائل / تسجيل نقص / تجاوز بموافقة المالك)', 'Stock ' + cap + ' — the quantity will stop at ' + cap + ': ' + eq(cap) + ' (with substitutes / shortage / owner override)');
    else if (cap == null) txt = T(eq(q) + ' — المخزون غير مؤكد (قبل الجرد)، مفيش حاجة بتأكد إن الكمية دي موجودة', eq(q) + ' — stock is unconfirmed (before the count): nothing confirms this quantity exists');
    else txt = eq(q);
    txt += T(' — بيتثبّت لوحده بعد لحظة (أو Enter / Tab)', ' — applied by itself in a moment (or Enter / Tab)');
    if (!note) { note = d.createElement('small'); note.className = 'nx-qp'; note.setAttribute('role', 'status'); td.style.position = 'relative'; td.appendChild(note); } if (note.textContent !== txt) note.textContent = txt;
    /* R170 3: the typed quantity is applied by itself 0.6 s after the last digit (the same commit Enter / Tab does, so the stock guard + the line total follow at once) — the field and the total never stay apart; focus comes back to the field */
    clearTimeout(i.__nxQT); var tr0 = i.closest ? i.closest('tr') : null, lid = (tr0 && tr0.getAttribute('data-line-id')) || i.getAttribute('data-line-id') || i.getAttribute('data-id'); i.__nxQT = setTimeout(function () {
      if (!i.isConnected || d.activeElement !== i || String(nd(i.value)).trim() !== raw) return; i.dispatchEvent(new Event('change', { bubbles: true }));
      setTimeout(function () { var n2 = null; [].forEach.call(d.querySelectorAll('#invoiceTableBody .qty-input'), function (x) { var t1 = x.closest ? x.closest('tr') : null; if (((t1 && t1.getAttribute('data-line-id')) || x.getAttribute('data-line-id') || x.getAttribute('data-id')) === lid) n2 = x; }); var dg = $('nxStkAsk'); if (n2 && !dg && d.activeElement !== n2) { try { n2.focus(); n2.setSelectionRange(n2.value.length, n2.value.length); } catch (e2) { /* kept */ } } }, 160);
    }, 600);
  }, true);
  CSSX += 'html body #invoiceTableBody .nx-qp{position:absolute;top:100%;inset-inline-start:0;z-index:40;width:max-content;max-width:320px;padding:6px 10px;border:1px solid #d99a2b;border-radius:8px;background:#fff7e0;color:#5c3b00;font:700 13px/1.5 Cairo,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.18);white-space:normal}';
  /* R169 4: the «large quantity» note says plainly that the stock is unconfirmed (it only ever shows when no stock count exists for the item) */
  (function () { var tc = $('toastContainer'); if (!tc) return; new MutationObserver(function () { [].forEach.call(tc.querySelectorAll('.nx-big-qty:not([data-nx-unk])'), function (t) { t.setAttribute('data-nx-unk', '1'); var sp = d.createElement('span'); sp.className = 'nx-unk-q'; sp.textContent = ' — ' + T('المخزون غير مؤكد (قبل الجرد): الكمية اتقبلت من غير تحقق من وجودها', 'stock is unconfirmed (before the count): the quantity was accepted without a check'); (t.querySelector('span') || t).appendChild(sp); }); }).observe(tc, { childList: true }); })();
  CSSX += 'html body .ux-cpick-list:not(#a#a#a#a#a#a){pointer-events:none!important}html body .ux-cpick-list>*:not(#a#a#a#a#a#a){pointer-events:auto!important}'; /* R77 (Nova #13): the empty part of the results layer lets a press through to the search box — the FIRST click always focuses it */
  /* R81 (Nova #4): the pills row (register / shortage / strip) keeps clear of the «بدائل» button, the item is as tall as its content + 10 px, the list has a floor of 8 px — nothing touches or leaves the list edge */
  CSSX += '#suggestionsBox .suggestion-item .sugg-product-text:has(.nx-ra[data-ra=subs],.nx-ra-off):not(#a#a)>.nx-sub2{padding-inline-end:148px}#suggestionsBox .suggestion-item .sugg-product-text:has(.nx-ra[data-ra=subs],.nx-ra-off):not(#a#a){min-height:54px;padding-bottom:10px}#suggestionsBox.open:not(#u0){padding-bottom:8px}#suggestionsBox div:has(>#novaShortageBtn):not(#a#a){bottom:8px}';
  CSSX += '#nxHome .nx-hm.nx-one:not(#a#a){white-space:nowrap}'; /* R81 (Nova #5): the two short boxes are ONE readable line, the long wording is the tooltip */
  CSSX += '#suggestionsBox .suggestion-item .sugg-meta,#suggestionsBox .suggestion-item .sugg-price{white-space:nowrap}'; /* R80 (Nova #4): the price and «ج.م» never split */
  CSSX += '#suggestionsBox .suggestion-item .sugg-product-text:not(#a#a){position:relative}#suggestionsBox .suggestion-item .sugg-product-text:has(.nx-ra[data-ra=subs],.nx-ra-off):not(#a#a)>.sugg-primary,#suggestionsBox .suggestion-item .sugg-product-text:has(.nx-ra[data-ra=subs],.nx-ra-off):not(#a#a)>.sugg-sub{padding-inline-end:148px}#suggestionsBox .nx-sub2 .nx-ra[data-ra=subs]:not(#a#a),#suggestionsBox .nx-sub2 .nx-ra-off:not(#a#a){position:absolute;inset-inline-end:0;top:2px;margin:0;min-height:44px!important;height:44px;min-width:136px;max-width:144px;box-sizing:border-box;line-height:1.1;font-size:13px;white-space:normal!important;text-align:center;border:1px solid #0b6ea8;border-radius:10px;text-decoration:none;background:#fff}#suggestionsBox .nx-sub2 .nx-ra-off:not(#a#a){border:1px dashed #8895a1;background:#f1f3f5;color:#3d4955}';
  CSSX += '#suggestionsBox .suggestion-item[data-nx-st=known]{border-inline-start:3px solid #2f9e6a}#suggestionsBox .suggestion-item[data-nx-st=unk]{border-inline-start:3px dashed #b3bcc6}#suggestionsBox .suggestion-item[data-nx-st=zero]{border-inline-start:3px solid #d14343}#suggestionsBox .nx-pill{display:inline-block;padding:0 8px;border-radius:10px;font:700 11px/18px Cairo,sans-serif;margin-inline-end:4px}#suggestionsBox .nx-pill.unk{border:1px dashed #8d98a5;color:#5b6672;background:#fff}#suggestionsBox .nx-pill.zero{background:#fdecec;color:#b42318;border:1px solid #f3b4b4}#suggestionsBox .nx-ra,.nx-strip,#suggestionsBox .nx-sub2 .nx-pill{white-space:nowrap!important;flex:0 0 auto}#suggestionsBox .nx-sub2{display:flex;flex-wrap:wrap;align-items:center;gap:4px 8px}.nx-ra{border:0;background:none;color:#0b6ea8;font:700 13px Cairo,sans-serif;text-decoration:underline;cursor:pointer;padding:3px 10px;min-height:44px;min-width:44px;display:inline-flex;align-items:center;justify-content:center}.nx-ra.nx-ra-off,.nx-ra:disabled{color:#5a6672;text-decoration:none;cursor:not-allowed;border:1px dashed #b3bcc6;border-radius:8px;background:#f1f3f5}#suggestionsBox div:has(>#novaShortageBtn){position:sticky;bottom:24px;z-index:3;background:#fff}';
  CSSX += 'html body:has(#suggestionsBox.open) #toastContainer.toast-container:not(#n0#n1#n2){left:12px!important;right:auto!important;top:auto!important;bottom:16px!important;transform:none!important;align-items:flex-start!important;max-width:236px!important}'; /* R75 (Nova #8): while the search list is open every toast sits in the free strip at the left of it — it never covers the substitutes panel */
  CSSX += '#suggestionsBox .nx-pill.chg{border:1px solid #d99a2b;background:#fff4dc;color:#6b4300;font-size:12px;line-height:20px}';
  CSSX += '#suggestionsBox .nx-strip{min-height:30px;padding:0 10px;margin-inline-start:6px;border:1px solid #0b6ea8;background:#fff;color:#0b6ea8;border-radius:8px;font:700 12px Cairo,sans-serif;cursor:pointer}#suggestionsBox .nx-strip:hover{background:#e8f1f8}#suggestionsBox .suggestion-item.nx-gone{cursor:default}';
  CSSX += 'html body #suggestionsBox .nx-unk-note:not(#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a){padding:6px 16px!important;line-height:1.5!important;min-height:30px!important;box-sizing:border-box!important}';

  /* ---------- 2. customer memory built from the customer's real invoices ---------- */
  function debtOf(c) { try { var l = w.NovaCredit && w.NovaCredit.createCreditLedger(localStorage, 'nova.credit'); var v = l && c && c.id != null ? Number(l.balance(String(c.id))) : 0; return v > 0.004 ? v : 0; } catch (e) { return 0; } }
  function hist(c) {
    var S = custSales(c), pts = 0, last = 0, items = {}, now = Date.now(), retBy = {};
    try { (w.novaSales.returns() || []).forEach(function (r) { retBy[r.saleId] = (retBy[r.saleId] || 0) + (Number(r.amount) || 0); }); } catch (e) {}
    S.forEach(function (s) { /* R37 (Nova 3): a return takes the earned points back, and gives the redeemed ones back, in proportion to the money returned */
      var net = Math.max(0, (Number(s.total) || 0) - (Number(s.deliveryFee) || 0)), rr = Math.min(1, (retBy[s.id] || 0) / (Number(s.total) || 1)), red = Number(s.pointsRedeemed) || 0, earn = s.pointsEarned != null && isFinite(Number(s.pointsEarned)) ? Math.max(0, Number(s.pointsEarned)) : Math.floor(net / 10 + 1e-9);
      pts += (earn - Math.round(earn * rr)) - (red - Math.round(red * rr));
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
  CSSX += 'html.nx-sale-bar body #nxCustLine #novaCustCard .ncc-badges:not(#a#a#a#a#a#a)>.nx-pts-chip:not(#a#a#a#a#a#a){display:inline-flex!important;background:#e8f1f8!important;color:#0b6ea8!important;border:0!important;border-radius:8px!important;padding:3px 10px!important;font:700 13px Cairo,sans-serif!important}';

  /* ---------- R38 3: a quantity above the KNOWN stock never passes silently; a known zero never enters the cart ---------- */
  var OKS = {}, stkSeen = '';
  function lineList() { return (w.novaCartLines && w.novaCartLines()) || []; }
  function lineProd(l) { var L = P(), id = String(l.productId); for (var i = 0; i < L.length; i++) if (String(L[i].id) === id) return L[i]; return null; }
  function boxesOf(l) { try { var b = w.novaStock.boxQty(l); return isFinite(b) ? b : Number(l.qty) || 0; } catch (e) { return Number(l.qty) || 0; } }
  function fracTxt(v) { /* R172 5: a stock like 4.75 boxes is shown as it is and says how many whole boxes can be sold */ v = Number(v); return isFinite(v) && v > 1 && Math.abs(v - Math.round(v)) > 1e-6 ? String(Math.round(v * 100) / 100) + T(' (' + Math.floor(v + 1e-7) + ' علب كاملة + كسر)', ' (' + Math.floor(v + 1e-7) + ' whole boxes + a part)') : ''; }
  function fracRows(box) { /* R172 5: «متوفر 4.75» also says how many whole boxes can be sold (the quantity lock caps at the whole boxes) */
    [].forEach.call(box.querySelectorAll('.nx-stk-n'), function (n) { if (n.getAttribute('data-nx-fr')) return; var m = /(\d+(?:\.\d+)?)\s*$/.exec(n.textContent || ''), t = m ? fracTxt(Number(m[1])) : ''; n.setAttribute('data-nx-fr', '1'); if (!t) return; var sm = d.createElement('small'); sm.className = 'nx-fr'; sm.textContent = t.replace(/^[\d.]+\s*/, '').replace(/[()]/g, ''); n.parentNode.insertBefore(sm, n.nextSibling); });
  }
  function roomFor(l) { /* boxes this line may hold = known stock (or the approved override) minus the other lines of the same item; null = stock unknown, nothing to enforce */
    var p = lineProd(l); if (!p) return null; var sv = stk(p); if (!isFinite(sv)) return null;
    var others = 0; lineList().forEach(function (x) { if (x !== l && String(x.productId) === String(l.productId)) others += boxesOf(x); });
    return { room: Math.max(0, Math.max(sv, Number(OKS[String(l.productId)]) || 0) - others), stock: sv, p: p, f: Number(l.unitFactor) > 1 ? Number(l.unitFactor) : 1 };
  }
  function cartByRef(ref) { var s = String(ref || ''); return lineList().filter(function (l) { return l.lineId === s; })[0] || lineList().filter(function (l) { return String(l.productId) === s; })[0] || null; }
  function stkLog(p, asked, avail, ap) { if (K() && K().record) K().record(['stk', { r: String(p.name || '') + ' ×' + asked + ' (المتاح ' + avail + ')', by: K().who(), ap: ap.approvedBy, note: ap.note || '' }]); }
  function stkNotice(p, asked, avail, line) {
    var old = $('nxStkAsk'); if (old) old.remove();
    var rmI = line ? roomFor(line) : null, fxs = rmI ? fracTxt(rmI.room * rmI.f) : fracTxt(stk(p)), nm = String(p.name || '').replace(/\s*\((?:عرض|بيانات معاينة)\)\s*$/, ''), zero = avail <= 0, ov = d.createElement('div'); ov.id = 'nxStkAsk'; ov.setAttribute('role', 'alertdialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-labelledby', 'nxStkT'); ov.dir = en() ? 'ltr' : 'rtl';
    ov.innerHTML = '<div class="nx-stk-card"><h3 id="nxStkT">' + (zero ? T('الصنف ده خلصان', 'Out of stock') : T('الكمية أكتر من المتاح', 'More than the stock')) + '</h3>'
      + '<p>' + E(zero ? T('«' + nm + '» صفر في المخزون، فما دخلش الفاتورة.', '«' + nm + '» has zero stock, so it was not added.') : T('«' + nm + '» المتاح في المخزون ' + (fxs || avail) + ' والمطلوب ' + asked + '. الكمية وقفت عند ' + avail + (fxs ? ' (علب كاملة بس — الكسر مش بيتباع كعلبة)' : '') + '.', '«' + nm + '» stock is ' + avail + ', ' + asked + ' were asked. The quantity stopped at ' + avail + '.')) + '</p>'
      + '<div class="nx-stk-btns"><button type="button" class="btn btn-secondary" data-k="subs">' + T('بدائل', 'Substitutes') + '</button><button type="button" class="btn btn-secondary" data-k="short">' + T('سجّل نقص', 'Record shortage') + '</button>' + (zero ? '' : '<button type="button" class="btn btn-secondary" data-k="over">' + T('تجاوز باعتماد المالك', 'Override (owner approval)') + '</button>') + '<button type="button" class="btn btn-primary" data-k="ok">' + T('تمام', 'OK') + '</button></div></div>';
    d.body.appendChild(ov);
    function shut() { if (ov.parentNode) ov.remove(); w.removeEventListener('keydown', onKey, true); var s = $('mainSearchInput'); if (s) s.focus(); }
    function onKey(e) { if (e.key === 'Escape' && !$('novaSaleApproval')) { e.preventDefault(); e.stopPropagation(); shut(); } }
    w.addEventListener('keydown', onKey, true);
    ov.addEventListener('click', function (e) {
      if (e.target === ov) { shut(); return; }
      var b = e.target.closest && e.target.closest('[data-k]'); if (!b) return; var k = b.getAttribute('data-k');
      if (k === 'ok') { shut(); }
      else if (k === 'subs') { shut(); setTimeout(function () { goneAct(p, avail); }, 30); } /* after this click has finished: the page's outside-click closer must not see it */
      else if (k === 'short') { if (w.novaShortages && w.novaShortages.add(nm, Math.max(1, asked - Math.max(0, avail))) && w.showToast) w.showToast(T('تم تسجيل النقص: ' + nm, 'Shortage recorded: ' + nm)); b.disabled = true; b.textContent = T('اتسجّل', 'Recorded'); }
      else if (k === 'over') {
        if (!w.novaSaleApproval) return; ov.hidden = true;
        w.novaSaleApproval.request({ title: T('تجاوز المخزون', 'Stock override'), message: T('«' + nm + '»: المتاح ' + avail + ' والمطلوب ' + asked + '.\nمحتاج اعتماد صاحب أو مدير غير الكاشير الحالي + سبب مكتوب.', '«' + nm + '»: stock ' + avail + ', ' + asked + ' asked.\nNeeds an owner / manager other than the cashier + a written reason.'), reason: 'stock-override', strict: true }).then(function (ap) {
          if (!ap) { ov.hidden = false; return; }
          OKS[String(p.id)] = Math.max(Number(OKS[String(p.id)]) || 0, asked / (line && Number(line.unitFactor) > 1 ? Number(line.unitFactor) : 1)); stkLog(p, asked, avail, ap);
          var ln = line && lineList().indexOf(line) >= 0 ? line : lineList().filter(function (x) { return String(x.productId) === String(p.id); })[0], inp = ln && d.querySelector('tr[data-line-id="' + (w.CSS && CSS.escape ? CSS.escape(ln.lineId) : ln.lineId) + '"] .qty-input');
          shut(); if (inp) { inp.value = String(asked); inp.dispatchEvent(new Event('change', { bubbles: true })); }
        });
      }
    });
    var okb = ov.querySelector('[data-k=ok]'); if (okb) okb.focus();
  }
  function trim(l, info, asked) { /* the line is set back to what is available; at zero it leaves the cart */
    var avail = Math.floor(info.room * info.f + 1e-7), tr = d.querySelector('tr[data-line-id="' + (w.CSS && CSS.escape ? CSS.escape(l.lineId) : l.lineId) + '"]'), inp = tr && tr.querySelector('.qty-input'), p = info.p, snap = l;
    stkSeen = String(p.id) + '|' + asked;
    if (avail > 0 && inp) { inp.value = String(avail); inp.dispatchEvent(new Event('change', { bubbles: true })); }
    else { var del = tr && tr.querySelector('.btn-icon-del'); if (del) del.click(); }
    stkNotice(p, asked, avail, snap);
  }
  function stkGuard() { /* after the cart redraws: any line above the known stock is set back and the notice opens */
    if (!lineList().length) { OKS = {}; stkSeen = ''; return 0; }
    var n = 0; lineList().slice().forEach(function (l) {
      var info = roomFor(l); if (!info) return; var need = boxesOf(l); if (need <= info.room + 1e-7) return;
      n++; trim(l, info, Math.round(need * info.f));
    });
    return n;
  }
  /* typed / + quantity: stopped BEFORE the core sets it, so 99 never shows in the cart */
  d.addEventListener('change', function (e) {
    var t = e.target; if (!t || !t.classList || !t.classList.contains('qty-input')) return;
    var l = cartByRef(t.getAttribute('data-line-id')); if (!l) return; var info = roomFor(l); if (!info) return;
    var want = Number(nd(t.value).replace(/\D/g, '')) || 0, boxes = want / info.f; if (!(want > 0) || boxes <= info.room + 1e-7) return;
    var avail = Math.floor(info.room * info.f + 1e-7); if (avail <= 0) return;
    t.value = String(avail); stkSeen = String(info.p.id) + '|' + want; stkNotice(info.p, want, avail, l);
  }, true);
  d.addEventListener('keydown', function (e) {
    var t = e.target; if (e.key !== 'Enter' || !t || !t.classList || !t.classList.contains('qty-input')) return;
    var l = cartByRef(t.getAttribute('data-line-id')); if (!l) return; var info = roomFor(l); if (!info) return;
    var want = Number(nd(t.value).replace(/\D/g, '')) || 0, boxes = want / info.f; if (!(want > 0) || boxes <= info.room + 1e-7) return;
    var avail = Math.floor(info.room * info.f + 1e-7); if (avail <= 0) return;
    t.value = String(avail); stkSeen = String(info.p.id) + '|' + want; stkNotice(info.p, want, avail, l);
  }, true);
  d.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('#invoiceTableBody .qty-btn[data-act=inc]') : null; if (!b) return;
    var l = cartByRef(b.getAttribute('data-line-id')); if (!l) return; var info = roomFor(l); if (!info) return;
    if ((boxesOf(l) + 1 / info.f) <= info.room + 1e-7) return;
    e.preventDefault(); e.stopImmediatePropagation(); stkNotice(info.p, Number(l.qty) + 1, Math.floor(info.room * info.f + 1e-7), l);
  }, true);
  function wrapPre() { var G = w.__nxG; if (!G || !G.pre || G.pre.__nx38) return; var o = G.pre; G.pre = function (cx) { var n = 0; try { n = stkGuard(); } catch (e) {} if (n) { if (w.showToast) w.showToast(T('كمية أكتر من المخزون اتضبطت — راجع الفاتورة وأكّد تاني.', 'A quantity above stock was set back — check the invoice and confirm again.'), 'error'); return Promise.resolve(false); } return o.apply(this, arguments); }; G.pre.__nx38 = 1; }
  PASSES.push(function () { wrapPre(); if (K() && K().KIND && !K().KIND.stk) K().KIND.stk = ['تجاوز المخزون باعتماد', 'Stock override approved']; });
  (function () { var tb = $('invoiceTableBody'); if (tb) new MutationObserver(function () { try { stkGuard(); } catch (e) { /* the guard never breaks the sale screen */ } sched(); }).observe(tb, { childList: true }); })();
  w.addEventListener('nova:invoice-completed', function () { OKS = {}; stkSeen = ''; });
  /* R171 2: a quantity above 100 is confirmed BEFORE it reaches the invoice — the field goes back, the total stays what it was, and the window shows the new quantity and total; only «تأكيد» sets it (the core's own window after the fact never opens, the line is pre-approved) */
  function bigGate(e) {
    var t = e.target; if (!t || !t.classList || !t.classList.contains('qty-input') || t.__nxBigOk) return;
    var l = cartByRef(t.getAttribute('data-line-id')); if (!l) return; var want = Number(nd(t.value).replace(/\D/g, '')) || 0; if (want <= 100 || want > 999 || Number(l.qtyOk) >= want) return;
    e.preventDefault(); e.stopImmediatePropagation(); var old = Number(l.qty) || 1, price = Number(l.price) || 0, disc = Number(l.discount) || 0; t.value = String(old);
    var prev = $('nxQtyBig'); if (prev) prev.remove(); var nm = String(l.name || '').replace(/\s*\(.*$/, ''), ov = d.createElement('div'); ov.id = 'nxQtyBig'; ov.setAttribute('role', 'alertdialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-labelledby', 'nxQbT'); ov.dir = en() ? 'ltr' : 'rtl';
    ov.innerHTML = '<div class="nx-stk-card"><h3 id="nxQbT">' + T('كمية كبيرة — أكّدها قبل ما تتسجّل', 'Large quantity — confirm before it is set') + '</h3><p>' + E(T('«' + nm + '»: الكمية ' + old + ' → ' + want + ' (أكتر من 100). الإجمالي لسه ما اتغيّرش — هيبقى ' + M(r2(price * want - disc)) + ' ج.م بعد التأكيد.', '«' + nm + '»: quantity ' + old + ' → ' + want + ' (over 100). The total has not changed — it becomes ' + M(r2(price * want - disc)) + ' after confirming.')) + '</p><div class="nx-stk-btns"><button type="button" class="btn btn-primary" data-k="y">' + T('أكّد الكمية ' + want, 'Confirm ' + want) + '</button><button type="button" class="btn btn-secondary" data-k="n">' + T('إلغاء — الكمية تفضل ' + old, 'Cancel — keep ' + old) + '</button></div></div>';
    d.body.appendChild(ov); function shut() { if (ov.parentNode) ov.remove(); w.removeEventListener('keydown', onK, true); } function onK(ev) { if (ev.key === 'Escape') { ev.preventDefault(); ev.stopPropagation(); shut(); var s0 = $('mainSearchInput'); if (s0) s0.focus(); } } w.addEventListener('keydown', onK, true);
    ov.addEventListener('click', function (ev) { var b = ev.target.closest && ev.target.closest('[data-k]'); if (ev.target === ov) { shut(); return; } if (!b) return; var yes = b.getAttribute('data-k') === 'y'; shut(); if (!yes) { var s1 = $('mainSearchInput'); if (s1) s1.focus(); return; } l.qtyOk = want; (w.__nxQ || (w.__nxQ = [])).push(['qty', { r: nm + ' ×' + want, a: r2(price * want - disc) }, Date.now()]); var tt = d.querySelector('tr[data-line-id="' + (w.CSS && CSS.escape ? CSS.escape(l.lineId) : l.lineId) + '"] .qty-input'); if (tt) { tt.value = String(want); tt.__nxBigOk = 1; tt.dispatchEvent(new Event('change', { bubbles: true })); tt.__nxBigOk = 0; } });
    var nb = ov.querySelector('[data-k=n]'); if (nb) nb.focus();
  }
  d.addEventListener('change', bigGate, true);
  d.addEventListener('keydown', function (e) { if (e.key === 'Enter') bigGate(e); }, true);
  CSSX += '#nxQtyBig{position:fixed;inset:0;z-index:100002;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;padding:16px}#nxQtyBig .nx-stk-card{background:#fff;color:#1b2430;border-radius:14px;padding:18px;max-width:460px;width:100%;box-shadow:0 12px 36px rgba(0,0,0,.28)}#nxQtyBig h3{margin:0 0 8px;font:800 17px Cairo,sans-serif}#nxQtyBig p{margin:0 0 14px;font:600 15px/1.6 Cairo,sans-serif}#nxQtyBig .nx-stk-btns{display:flex;flex-wrap:wrap;gap:8px}#nxQtyBig .nx-stk-btns .btn{flex:1 1 140px;min-height:44px}';
  CSSX += '#nxStkAsk{position:fixed;inset:0;z-index:100002;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;padding:16px}#nxStkAsk[hidden]{display:none}#nxStkAsk .nx-stk-card{background:#fff;color:#1b2430;border-radius:14px;padding:18px;max-width:440px;width:100%;box-shadow:0 12px 36px rgba(0,0,0,.28)}#nxStkAsk h3{margin:0 0 8px;font:800 17px Cairo,sans-serif}#nxStkAsk p{margin:0 0 14px;font:600 15px/1.6 Cairo,sans-serif}#nxStkAsk .nx-stk-btns{display:flex;flex-wrap:wrap;gap:8px}#nxStkAsk .nx-stk-btns .btn{flex:1 1 120px;min-height:44px}';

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
  /* R38 3 + 4: DISPLAY data on the preview only (named «(عرض)», visible in the normal search): one item with a known stock of 22, one with a known zero — so «99 on 22» and the zero path can be tested; never real stock */
  var DISPLAY = [
    ['6229900380001', 'ميدول 500 مجم 20 قرص (بيانات معاينة)', 28, 'Paracetamol', null, 'MD', 400, 22, 'مصنّع معاينة', 'رف D1'],
    ['6229900380002', 'سيتامول 500 مجم 20 قرص (بيانات معاينة)', 18, 'Paracetamol', 0, '', 0, 0, 'مصنّع معاينة', 'رف D2']
  ];
  function seed() {
    if (!/nova-rx-fb1218/.test(location.hostname)) return true;
    var C = w.novaCatalogApi, S = w.novaStock; if (!C || !C.addItem || !S || !S.addLot || !S.keyOf || !w.NOVA_DEMO || !w.NOVA_DEMO.products) return false;
    var day = function (n) { return new Date(Date.now() + n * 864e5).toISOString().slice(0, 10); };
    FAMILY.concat(DISPLAY).forEach(function (x) {
      var p = prodByCode(x[0]);
      if (!p && w.__nxArchBc && w.__nxArchBc(x[0], x[1])) return; /* R71: an archived seed is never re-created */
      if (!p) { try { var inp = { name: x[1], barcode: x[0], price: x[2], pack: 'علبة', generic: x[3] }; if (x[4] === 0) inp.stock = 0; p = C.addItem(inp).item; } catch (e) { return; } }
      if (!p) return; p.generic = x[3]; if (/\(بيانات معاينة\)/.test(x[1])) { p.displaySeed = 'preview'; p.name = x[1]; } /* R77 (Nova #12): «(عرض)» read as «offer» next to «no offers» — the preview display data is now named «(بيانات معاينة)» (an old copy is renamed) */ p.manufacturer = x[8]; p.shelf = x[9]; var sm = /(\d+) مجم/.exec(x[1]); if (sm) p.strength = sm[1] + ' مجم';
      if (x[4] === null) { var k = S.keyOf(p); if (!S.hasLots(k)) S.addLot({ key: k, name: p.name, lot: x[5], expiry: day(x[6]), qty: x[7], cost: 5 }); }
    });
    /* R171 3: PREVIEW-ONLY test stock on the real paracetamol / aspirin / Congestal rows so a «متوفر N» figure, the same number in search and substitutes, and the over-available lock can be tested on real item names; flagged stockSeed, never real counts, a few rows stay unconfirmed on purpose */
    var PSTK = [[/^سيتال 500/, 14], [/^سيتال 1000/, 9], [/^ستوبادول 500/, 11], [/^باراسيتامول 500/, 16], [/^بانادول 24/, 12], [/^بانادول (ايكسترا|اكسترا) 24/, 8], [/^بانادول (ايكسترا|اكسترا) 48/, 5], [/^بانادول (ادفانس|ادفاس) 48/, 7], [/^كونجيستال 20 /, 6], [/^اسبيرين بروتيكت/, 18], [/^اسبيرين كيميفارم/, 7]];
    P().forEach(function (p) { if (isTest(p) || p.displaySeed || p.stockSeed || p.stock === 0) return; var k = S.keyOf(p); if (S.hasLots(k)) return; var nm = QN(p.name).replace(/^\(?/, ''); PSTK.forEach(function (r) { if (r[0].test(nm) && !p.stockSeed) { p.stockSeed = 'preview'; S.addLot({ key: k, name: p.name, lot: 'PV-' + r[1], expiry: day(400), qty: r[1], cost: 5 }); } }); });
    /* the real paracetamol family gets its active ingredient on the preview only (a test seed; the real catalog carries none yet) */
    var REAL = [[/^باراسيتامول/, 'Paracetamol'], [/^سيتال (500|1000)/, 'Paracetamol'], [/^ستوبادول 500/, 'Paracetamol'], [/^بانادول (24|ادفانس|ادفاس)/, 'Paracetamol'], [/^بانادول (ايكسترا|اكسترا)/, 'Paracetamol + Caffeine']];
    P().forEach(function (p) { if (isTest(p) || p.generic) return; var nm = QN(p.name); REAL.forEach(function (r) { if (r[0].test(nm.replace(/^\(?/, ''))) { p.generic = r[1]; p.genericSeed = 'preview'; } }); });
    /* the same items get their STRENGTH as data (preview-only, flagged); an item with no strength seed (Extra, Migraine…) stays ungrouped */
    var STR = [[/^باراسيتامول 500/, '500 مجم'], [/^سيتال 500/, '500 مجم'], [/^سيتال 1000/, '1000 مجم'], [/^ستوبادول 500/, '500 مجم'], [/^بانادول 24/, '500 مجم'], [/^بانادول (ادفانس|ادفاس) (24|48)/, '500 مجم']];
    P().forEach(function (p) { if (isTest(p) || p.strength) return; var nm = QN(p.name); STR.forEach(function (r) { if (r[0].test(nm.replace(/^\(?/, ''))) { p.strength = r[1]; p.strengthSeed = 'preview'; } }); });
    ix = null; return true;
  }
  var CSS = '#suggestionsBox.nx-grouped .nx-clash-note{display:none!important}#suggestionsBox .nx-gh{padding:6px 16px;font:700 13px/1.3 Cairo,sans-serif;background:#eef3f8;color:#0b4f78;border-bottom:1px solid #dfe7ef}'
    + '#suggestionsBox .suggestion-item.nx-clash:not(:hover){background-color:#fffaf0!important;box-shadow:inset 4px 0 0 #d99a2b}#suggestionsBox .nx-gh-other{background:#fdecea;color:#8a1c14;border-bottom-color:#f1b5ae}#suggestionsBox .nx-gh-sub{background:#fff4e5;color:#7a4a00;border-bottom-color:#f2c27a}#suggestionsBox .nx-gh-ing{background:#e6f3fa}'
    + '#suggestionsBox .nx-sub2{font:600 12px/1.3 Cairo,sans-serif;color:#566270;margin-top:2px}#suggestionsBox .nx-low{font-style:normal;color:#8a5300;font-weight:700}'
    + '#suggestionsBox div:has(>#novaShortageBtn){position:static!important;bottom:auto!important;top:auto!important}' /* R65: the sticky shortage row never sits over the explanation above it */
    + '#suggestionsBox .nx-nodata{height:auto!important;max-height:none!important;margin:0!important;overflow:visible!important;box-sizing:border-box!important;white-space:normal!important;padding:8px 16px;font:600 13px/1.4 Cairo,sans-serif;color:#566270;background:#f4f6f8;text-align:center;border-top:1px solid #e6eaef}'
    + '#pastInvoicesContainer .nx-mem{display:flex;gap:14px;flex-wrap:wrap;padding:4px 6px 8px;font:600 13px/1.3 Cairo,sans-serif;color:#aab1bb}#pastInvoicesContainer .nx-mem b{color:#e8eef3}'
    + '#pastInvoicesContainer .nx-mem .nx-debt,#pastInvoicesContainer .nx-mem .nx-debt b{color:#ff8a8f}#pastInvoicesContainer .nx-refill{color:#e8b75c;font-weight:700}';
  function css() { if ($('nx607css')) return; var s = d.createElement('style'); s.id = 'nx607css'; s.textContent = CSS + CSSX; d.head.appendChild(s); }

  /* ---------- 6 + 7. what the core's totals ask us for: points redeemed, delivery fee ---------- */
  var X = { pts: 0, applied: 0, base: null, fee: 0, drv: '', drvName: '', cid: null };
  function cust() { return w.novaAttachedCustomer || null; }
  function dlvOn() { var sw = $('novaDlvSwitch'); return !!sw && sw.classList.contains('on'); }
  var balMemo = { k: '', v: 0 };
  function balance(c) { if (!c) return 0; var k = c.id + '|' + String(c.phone || '') + '|' + (w.novaSales ? (function () { var L = w.novaSales.list() || [], t = L.slice(-4).map(function (x) { return x ? [x.id, x.total, x.pointsEarned, x.pointsRedeemed, x.status].join(',') : ''; }).join(';'); return L.length + '|' + t + '|' + (w.novaSales.returns ? w.novaSales.returns().length : 0); })() : 0); /* R171 9: the sale screen and the delivery card read ONE number (hist) — the memo key now moves with the newest sales' points, so it can never sit on an old figure */ if (balMemo.k !== k) balMemo = { k: k, v: hist(c).points }; return balMemo.v; }
  w.__nxPts = function (base) { /* one point = one pound off, never more than 10% of the GOODS TOTAL AFTER the ready/typed discount (R38 6), never more than the customer holds */
    X.base = Math.max(0, base); var c = cust(); if (!c || X.pts <= 0) { X.applied = 0; return 0; }
    var v = Math.max(0, Math.min(X.pts, balance(c), Math.floor(X.base * 0.10 + 1e-9))); X.applied = v; return v;
  };
  w.__nxPtsUsed = function () { return X.applied; };
  function togglePts() { /* R76 (Nova #5): the ONE switch for points — the ready-discount window and the strip use it */
    var lines = w.novaCartLines ? w.novaCartLines().length : 0; if (!cust() || !lines) { if (w.showToast) w.showToast(T('ضيف صنف للفاتورة الأول عشان تستبدل النقاط.', 'Add an item to the invoice first to redeem points.'), 'error'); return; }
    X.pts = X.pts > 0 ? 0 : balance(cust()); balMemo.k = ''; recalc();
    if (X.pts > 0 && X.applied <= 0) { X.pts = 0; if (w.showToast) w.showToast(T('النقاط مش كفاية لقيمة بجنيه على الفاتورة دي (الحد 10% من الفاتورة).', 'Not enough for one pound on this invoice (the limit is 10% of the invoice).'), 'error'); }
    try { if (typeof discPaint === 'function') discPaint(); } catch (e) { /* the window may be closed */ } homePaint();
  }
  w.__nxFee = function () { var n = 0; try { n = w.novaCartLines ? w.novaCartLines().length : 1; } catch (e) { n = 1; } return dlvOn() && n > 0 ? Math.max(0, r2(X.fee)) : 0; }; /* R170 2: a fee alone is not an invoice — an empty cart totals 0, never just the fee */
  d.addEventListener('click', function (e) { var t = e.target && e.target.closest ? e.target.closest('#nxDlv,#novaDlvSwitch') : null; if (t) { setTimeout(recalc, 40); setTimeout(recalc, 350); } }, true); /* R170 2: switching delivery OFF / ON re-totals at once (the fee leaves / joins the total) */
  function recalc() { if (w.novaRecalc) w.novaRecalc(); }
  function stamp(sale) {
    var c = cust(), fee = dlvOn() ? r2(X.fee) : 0, tot = Number(sale.total) || 0;
    if (dlvOn()) { sale.deliveryFee = fee; var a = String(w.__nxDlvAddr || '').trim(); if (a) sale.deliveryAddress = a; if (X.drv) { sale.driverId = X.drv; sale.driverName = X.drvName; } }
    (sale.lines || []).forEach(function (l) { if (unregProd(l.id || l.productId, l.name)) l.unreg = true; }); /* R170 7 */
    var cd = (sale.tenders || []).filter(function (t) { return t.method === 'cod'; })[0]; if (cd) { sale.doorDue = r2(cd.amount); if (X.drv) sale.doorDriver = X.drvName; } /* R39 1: the part the driver takes at the door */
    if (c && c.phone && !sale.phone) sale.phone = String(c.phone);
    if (c && X.applied > 0) sale.pointsRedeemed = X.applied;
    if (c) sale.pointsEarned = Math.max(0, Math.floor(Math.max(0, tot - fee) / 10 + 1e-9)); /* R41 1: the badge falls by the points spent and rises by what the money part earns (tot is already after the points discount) */
  }
  function wrapSales() {
    var S = w.novaSales; if (!S || typeof S.add !== 'function') return false; if (S.add.__nx7) return true;
    var o = S.add, f = function (sale, opts) { try { stamp(sale); } catch (e) { /* the sale is never blocked by a stamp */ } return o.call(this, sale, opts); }; f.__nx7 = 1; S.add = f; return true;
  }
  var ASG = 'nova-rx-dlv-assign-v1', asgBusy = 0, asgLoadAt = 0;
  function asgLoad() { var n = Date.now(); if (n - asgLoadAt < 8000 || !w.novaDelivery || !w.novaDelivery.load) return; asgLoadAt = n; w.novaDelivery.load(); } /* R188: a waiting assignment used to reload the board on EVERY repaint (a loop of ~40 redraws a second that made the buttons answer late) — now at most once per 8 seconds */
  function tryAssign() { /* the driver chosen on the sale screen is assigned as soon as the delivery server has the job */
    var q = J(ASG, []); if (!q.length || asgBusy || !w.novaDelivery || !w.novaDelivery.board) return;
    var b = w.novaDelivery.board(); if (!b || !b.jobs) { asgLoad(); return; }
    var next = [], todo = null;
    q.forEach(function (x) { var j = b.jobs.filter(function (y) { return y.invoiceId === x.invoiceId || (x.no && y.invoiceNo === x.no); })[0]; if (j && !todo) todo = { j: j, x: x }; else if (!j && Date.now() - x.at < 36e5) next.push(x); else if (j && todo) next.push(x); });
    try { localStorage.setItem(ASG, JSON.stringify(next)); } catch (e) {}
    if (todo) { asgBusy = 1; Promise.resolve(w.novaDelivery.assign(todo.j.id, todo.x.driverId)).then(function () { asgBusy = 0; }, function () { asgBusy = 0; }); }
    else if (next.length) asgLoad();
  }
  w.addEventListener('nova:invoice-completed', function (ev) {
    var no = ev && ev.detail && ev.detail.id, sale = null;
    try { var l = w.novaSales.list(); for (var i = 0; i < l.length; i++) if (String(l[i].number) === String(no)) { sale = l[i]; break; } } catch (e) {}
    if (sale && sale.deliveryAddress && sale.customerId != null) addrSave({ id: sale.customerId }, sale.deliveryAddress);
    if (sale && Number(sale.deliveryFee) > 0) { try { localStorage.setItem(LFK, String(r2(Number(sale.deliveryFee)))); } catch (e0) { /* kept */ } } /* R169 8: the last delivery fee is remembered for the next delivery sale */
    X.feeTouched = false;
    if (sale && sale.driverId && String(sale.driverId).indexOf('LD-') !== 0) { var q = J(ASG, []); q.push({ invoiceId: sale.id, no: String(sale.number), driverId: sale.driverId, at: Date.now() }); try { localStorage.setItem(ASG, JSON.stringify(q)); } catch (e2) {} setTimeout(tryAssign, 1200); }
    X.pts = 0; X.applied = 0; X.fee = 0; X.drv = ''; X.drvName = ''; balMemo.k = ''; var fi = $('nxDlvFee'); if (fi) fi.value = ''; var ds = $('nxDlvDrv'); if (ds) ds.value = ''; setTimeout(recalc, 50);
  });
  PASSES.push(function () { wrapSales(); tryAssign(); var c = cust(), id = c ? c.id : null; if (X.cid !== id) { X.cid = id; if (X.pts) { X.pts = 0; recalc(); } } });

  /* ---------- 6. ready discounts + points redemption: a window beside the pay column (nothing in the column moves) ---------- */
  function discPaint() {
    var sb = $('nxSaleBar'), open = !!sb && sb.classList.contains('nx-disc-open') && !!w.novaCartLines && w.novaCartLines().length > 0, win = $('nxDiscPre');
    if (!open) { if (win) win.hidden = true; return; }
    var c = cust(), bal = c ? balance(c) : 0, base = parseFloat(String(($('displaySubtotal') || {}).textContent || '').replace(/[^0-9.]/g, '')) || 0, cap = Math.floor((X.base != null ? X.base : base) * 0.10 + 1e-9);
    if (!win) {
      win = d.createElement('div'); win.id = 'nxDiscPre'; win.setAttribute('role', 'group'); win.setAttribute('aria-label', T('خصومات جاهزة', 'Ready discounts')); d.body.appendChild(win);
      win.addEventListener('mousedown', function (e) { if (e.target.closest('button')) e.preventDefault(); }); /* the discount field keeps the cursor */
      win.addEventListener('click', function (e) {
        var b = e.target.closest('button'); if (!b) return; var i = $('uxDiscOne');
        if (b.hasAttribute('data-pre') && i) { i.value = b.getAttribute('data-pre') + '%'; i.dispatchEvent(new Event('input', { bubbles: true })); setTimeout(function () { i.blur(); }, 0); }
        else if (b.hasAttribute('data-pts')) { togglePts(); if (i) setTimeout(function () { i.blur(); }, 0); }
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
  /* R171 11: «طرق تانية» on an empty invoice is not silent — it looks off and says why when pressed */
  PASSES.push(function () { var mb = $('nxPayMore'); if (!mb) return; var nl = w.novaCartLines ? w.novaCartLines().length : 0; if (nl === 0) { var why = T('طرق تانية — ضيف صنف الأول', 'More ways — add an item first'); if (mb.getAttribute('aria-disabled') !== 'true') mb.setAttribute('aria-disabled', 'true'); if (mb.title !== why) { mb.title = why; mb.setAttribute('aria-label', why); mb.setAttribute('data-nx-why', why); } } else if (mb.hasAttribute('aria-disabled') || mb.hasAttribute('data-nx-why')) { mb.removeAttribute('aria-disabled'); mb.removeAttribute('title'); mb.removeAttribute('aria-label'); mb.removeAttribute('data-nx-why'); } });
  d.addEventListener('click', function (e) { var t = e.target && e.target.closest ? e.target.closest('#nxPayMore[aria-disabled=true]') : null; if (!t) return; e.preventDefault(); e.stopImmediatePropagation(); if (w.showToast) w.showToast(T('ضيف صنف الأول — بعدها تختار طريقة الدفع.', 'Add an item first, then pick a payment method.'), 'info'); }, true);
  w.addEventListener('resize', function () { sched(); });
  CSSX += '#nxDiscPre{z-index:1200;display:flex;flex-wrap:wrap;gap:8px;padding:10px;background:#fff;border:1px solid #dfe4ea;border-radius:14px;box-shadow:0 8px 24px rgba(15,23,42,.18);box-sizing:border-box;direction:rtl}#nxDiscPre[hidden]{display:none}'
    + '#nxDiscPre button{flex:1 1 90px;min-height:44px;border:1px solid #cfd6de;border-radius:10px;background:#f6f8fa;color:#0b4f78;font:700 15px Cairo,sans-serif;cursor:pointer}#nxDiscPre button[data-pts]{flex:1 1 100%;font-size:14px}#nxDiscPre button.on{background:#e6f3fa;border-color:#0b6fa4}';

  /* ---------- 7. delivery from the sale screen: fee (default 0), saved addresses, a driver — beside the pay column, under the address field ---------- */
  var AK = 'nova-rx-cust-addr-v1', LFK = 'nova-rx-dlv-lastfee-v1';
  function lastFee() { /* R171 6: the remembered fee; with none stored (first run on this device / session) the newest delivery invoice or local order that carried a fee gives it */
    try { var v = Number(localStorage.getItem(LFK)); if (v > 0) return r2(v); } catch (e) { /* none */ }
    try { var tm = function (x) { return typeof x === 'number' ? x : (Date.parse(x) || 0); }, all = (w.novaSales && w.novaSales.list ? w.novaSales.list() : []) || [], best = null; for (var i = 0; i < all.length; i++) { var f = Number(all[i].deliveryFee); if (f > 0 && (!best || tm(all[i].at) >= best.t)) best = { f: f, t: tm(all[i].at) }; } var lj = (ldGet().jobs || []); for (var k = 0; k < lj.length; k++) { var jf = Number(lj[k].fee); if (jf > 0 && (!best || tm(lj[k].at) > best.t)) best = { f: jf, t: tm(lj[k].at) }; } return best ? r2(best.f) : 0; } catch (e) { return 0; }
  }
  function addrList(c) {
    if (!c) return []; var m = J(AK, {}), l = (m[String(c.id)] || []).slice(); [c.address, c.area].forEach(function (a) { a = String(a || '').trim(); if (a && l.indexOf(a) < 0) l.push(a); }); return l;
  }
  function addrSave(c, a) { a = String(a || '').trim(); if (!c || !a) return; var m = J(AK, {}), l = m[String(c.id)] || []; if (l.indexOf(a) >= 0) return; l.unshift(a); m[String(c.id)] = l.slice(0, 8); try { localStorage.setItem(AK, JSON.stringify(m)); } catch (e) {} }
  function dlvPaint() {
    var win = $('nxDlvX'), da = $('nxDlvAddr'), on = dlvOn(), c = cust();
    if (!on) X.popOff = false; /* R172 1: a new «on» starts with the window open */
    var offSale = (d.body.dataset.activePage || 'sale') !== 'sale'; /* R172 2: away from the sale screen the window (and every field in it) is out of the page and out of the tab order */
    if (!on || !da || da.hidden || X.popOff || offSale) { if (win) { win.hidden = true; win.inert = true; win.setAttribute('aria-hidden', 'true'); } return; }
    if (!win) {
      win = d.createElement('div'); win.id = 'nxDlvX'; d.body.appendChild(win);
      win.innerHTML = '<label>' + T('رسم التوصيل', 'Delivery fee') + '<input id="nxDlvFee" type="text" inputmode="decimal" dir="ltr" autocomplete="off" placeholder="0"></label>'
        + '<div class="nx-chips-h">' + T('عناوين العميل', 'Customer addresses') + '</div><div id="nxDlvChips" class="nx-chips"></div><button type="button" id="nxDlvSave" class="nx-savea" hidden>' + T('احفظ العنوان ده للعميل', 'Save this address for the customer') + '</button>'
        + '<label>' + T('الطيار', 'Driver') + '<select id="nxDlvDrv"></select></label>'
        + '<button type="button" id="nxDrvNew" class="nx-savea">' + T('+ طيار جديد', '+ New driver') + '</button>'
        + '<div id="nxDrvForm" hidden><label>' + T('الاسم', 'Name') + '<input id="nxDrvName" type="text" autocomplete="off"></label><label>' + T('الموبايل', 'Mobile') + '<input id="nxDrvPhone" type="text" inputmode="tel" dir="ltr" autocomplete="off"></label><div class="nx-drv-acts"><button type="button" id="nxDrvOk" class="btn btn-primary">' + T('حفظ واختيار', 'Save and pick') + '</button><button type="button" id="nxDrvNo" class="btn btn-secondary">' + T('إلغاء', 'Cancel') + '</button></div></div>';
      var ob = d.createElement('button'); ob.type = 'button'; ob.id = 'nxDlvOff'; ob.className = 'nx-dlv-off'; ob.textContent = T('إطفاء التوصيل', 'Turn delivery off'); win.appendChild(ob); ob.addEventListener('click', function () { var sw = $('novaDlvSwitch'); if (sw) sw.click(); });
      var fi = win.querySelector('#nxDlvFee');
      fi.addEventListener('input', function () { X.feeTouched = true; var v = nd(fi.value).replace(/[٫,]/g, '.').replace(/[^0-9.]/g, ''); if (v !== fi.value) fi.value = v; X.fee = Number(v) > 0 ? r2(Number(v)) : 0; recalc(); });
      fi.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); e.stopPropagation(); var s = $('mainSearchInput'); if (s) s.focus(); } });
      win.querySelector('#nxDlvChips').addEventListener('click', function (e) { var b = e.target.closest('[data-a]'); if (!b) return; var inp = $('nxDlvAddr'); if (inp) { inp.value = b.getAttribute('data-a'); inp.dispatchEvent(new Event('input', { bubbles: true })); } sched(); });
      win.querySelector('#nxDlvSave').addEventListener('click', function () { var c = cust(), inp = $('nxDlvAddr'), a = inp ? inp.value.trim() : ''; if (!c || !a) return; addrSave(c, a); if (w.showToast) w.showToast(T('اتحفظ العنوان للعميل: ' + a, 'Address saved for the customer: ' + a)); sched(); });
      var df = win.querySelector('#nxDrvForm'), dn = win.querySelector('#nxDrvName');
      win.querySelector('#nxDrvNew').addEventListener('click', function () { df.hidden = false; this.hidden = true; dn.focus(); sched(); });
      win.querySelector('#nxDrvNo').addEventListener('click', function () { df.hidden = true; win.querySelector('#nxDrvNew').hidden = false; sched(); });
      win.querySelector('#nxDrvOk').addEventListener('click', function () {
        var nm = dn.value.trim(); if (!nm) { dn.focus(); return; }
        var dr = w.__nxMkDrv ? w.__nxMkDrv(nm, win.querySelector('#nxDrvPhone').value, '', 'sale') : null; if (!dr) return;
        X.drv = dr.id; X.drvName = dr.name; dn.value = ''; win.querySelector('#nxDrvPhone').value = ''; df.hidden = true; win.querySelector('#nxDrvNew').hidden = false;
        var dv0 = win.querySelector('#nxDlvDrv'); dv0.__k = null; sched();
      });
      win.querySelector('#nxDlvDrv').addEventListener('change', function () { X.drv = this.value; X.drvName = this.value ? this.options[this.selectedIndex].textContent : ''; });
      if (w.novaDelivery && w.novaDelivery.load) { try { Promise.resolve(w.novaDelivery.load()).then(function () { sched(); }, function () {}); } catch (e) {} setTimeout(sched, 1500); }
    }
    win.hidden = false; win.inert = false; win.removeAttribute('aria-hidden');
    if (da.parentNode !== win) win.insertBefore(da, win.firstChild); /* R171 4: the address field lives INSIDE the delivery window (it floated beside it over the invoice area) */
    ['max-height', 'overflow-y', 'height'].forEach(function (k) { da.style.removeProperty(k); });
    var ch = win.querySelector('#nxDlvChips'), al = addrList(c), cur = String((($('nxDlvAddr') || {}).value) || '').trim(), sk = al.join('\n') + '|' + (c ? c.id : '') + '|' + cur;
    if (ch.__k !== sk) { ch.__k = sk; ch.innerHTML = al.length ? al.map(function (a) { return '<button type="button" class="nx-chip' + (a === cur ? ' on' : '') + '" data-a="' + E(a) + '">' + E(a) + '</button>'; }).join('') : '<span class="nx-chip-none">' + T(c ? 'مفيش عناوين محفوظة للعميل ده' : 'اختار عميل علشان عناوينه تظهر', c ? 'No saved address for this customer' : 'Pick a customer to see addresses') + '</span>'; }
    win.classList.toggle('nx-noch', !al.length); /* R41 2: no saved address → no empty heading / sentence, the window stays short */
    var sv = win.querySelector('#nxDlvSave'); sv.hidden = !(c && cur && al.indexOf(cur) < 0);
    var dv = win.querySelector('#nxDlvDrv'), b = w.novaDelivery && w.novaDelivery.board && w.novaDelivery.board(), ds = (b && b.drivers ? b.drivers.filter(function (x) { return x.active; }) : []).concat(w.__nxLocDrivers ? w.__nxLocDrivers(b) : []), dk = ds.map(function (x) { return x.id + ':' + x.name; }).join('|');
    if (dv.__k !== dk) { dv.__k = dk; var cur = dv.value; dv.innerHTML = '<option value="">' + (ds.length ? T('من غير طيار دلوقتي', 'No driver yet') : T('مفيش طيارين لسه', 'No drivers yet')) + '</option>' + ds.map(function (x) { return '<option value="' + E(x.id) + '">' + E(x.name) + '</option>'; }).join(''); dv.value = X.drv && ds.some(function (x) { return x.id === X.drv; }) ? X.drv : cur; dv.disabled = false; }
    var cr = $('nxSaleBar').getBoundingClientRect(), z = $('nxSaleBar').offsetWidth ? cr.width / $('nxSaleBar').offsetWidth : 1, ar = { left: cr.left }, st = win.style;
    st.zoom = z === 1 ? '' : String(z); /* drawn at the same scale as the address field and the pay column */
    /* R41 2: the window sits in the EMPTY part of the invoice card — just under the last invoice line, to the left of the address field — so no item name and no invoice line is ever covered; when the lines leave no room it scrolls inside its own height instead of growing over them */
    var tc = d.querySelector('.table-container'), tr = tc ? tc.getBoundingClientRect() : { left: 8, top: 8, bottom: innerHeight - 8 }, lastB = tr.top; [].forEach.call(d.querySelectorAll('#invoiceTableBody tr'), function (x) { var rb = x.getBoundingClientRect(); if (rb.height > 0 && rb.bottom > lastB) lastB = rb.bottom; });
    var Wd = Math.max(300, Math.min(500, (ar.left - 12 * z - (tr.left + 12 * z)) / z)), base = lastB + 10 * z, limit = innerHeight - 8 * z;
    st.position = 'fixed'; st.width = Wd + 'px'; st.right = 'auto'; st.maxHeight = ''; st.overflowY = '';
    var h = win.getBoundingClientRect().height, top = base;
    if (top + h > limit) { /* R173 1: when the invoice lines leave no room underneath, the window is lifted to sit INSIDE the screen (the whole height incl. «إطفاء التوصيل»); only if even that is too tall it scrolls inside its own height */
      var floor = Math.min(limit - 120 * z, 64 * z); top = Math.max(floor, limit - h);
      if (top + h > limit) { st.maxHeight = Math.max(120, (limit - top) / z) + 'px'; st.overflowY = 'auto'; } }
    st.top = (top / z) + 'px'; st.left = ((ar.left - 12 * z - Wd * z) / z) + 'px';
  }
  PASSES.push(dlvPaint);
  /* R172 1: with delivery ON the label press (اكتب عنوان التوصيل / توصيل: …) opens the window again and never switches delivery off; only the «شغّال» pill (or «إطفاء التوصيل» inside the window) switches it off. Esc closes the window by itself — delivery, fee, address and total stay. */
  function dlvReopen() { X.popOff = false; var sb = $('suggestionsBox'); if (sb && sb.classList.contains('open')) sb.classList.remove('open'); sched(); setTimeout(function () { dlvPaint(); var da = $('nxDlvAddr'); if (da && !da.hidden && d.activeElement !== da) da.focus(); }, 80); }
  d.addEventListener('click', function (e) { var k = e.target && e.target.closest ? e.target.closest('#nxDlv') : null; if (!k || !dlvOn()) return; if (e.target.closest('i')) { X.popOff = false; return; } e.preventDefault(); e.stopImmediatePropagation(); dlvReopen(); }, true);
  try { new MutationObserver(function () { sched(); }).observe(d.body, { attributes: true, attributeFilter: ['data-active-page'] }); } catch (e) { /* kept */ } /* R172 2: a page change repaints the window's reachability at once */
  w.addEventListener('keydown', function (e) { if (e.key !== 'Escape' || !dlvOn()) return; var win = $('nxDlvX'); if (!win || win.hidden || (d.body.dataset.activePage || 'sale') !== 'sale') return; /* R173 3 (the window counts as open even while the result list is drawn over it): Esc closes the open window wherever the focus is on the sale screen (search box included) — it does not clear the search, turn delivery off or touch the fee / total; a dialog or the result list has its own Esc */ var t = e.target; if (!win.contains(t) && t && t.closest && t.closest('dialog,[role=dialog],[aria-modal=true],.modal,.nx-dlg,.nx-modal')) return; e.preventDefault(); e.stopImmediatePropagation(); X.popOff = true; var sbx = $('suggestionsBox'); if (sbx && sbx.classList.contains('open')) sbx.classList.remove('open'); sched(); if (win.contains(t)) { var s0 = $('mainSearchInput'); if (s0) s0.focus(); } }, true);
  /* R173 2: the label is the whole sentence (no « · شغّال» tail — the pill already says it), it wraps instead of being cut, and the button grows to fit it */
  var U173 = ':not(#u0#u1#u2#u3#u4#u5#u6#u7#u8#u9#u10#u11#u12#u13#u14#u15)';
  CSSX += 'html.nx-sale-bar body #nxSaleBar #nxDlv.on>span' + U173 + '::after{content:none!important}'
    + 'html.nx-sale-bar body #nxSaleBar #nxDlv>span' + U173 + '{white-space:normal!important;overflow:visible!important;text-overflow:clip!important;line-height:1.3!important;overflow-wrap:anywhere;min-width:0}'
    + 'html.nx-sale-bar body #nxSaleBar .checkout-action-box>#nxDlv' + U173 + '{height:auto!important;min-height:48px!important;padding-top:6px!important;padding-bottom:6px!important}';
  CSSX += '#nxDlvX .nx-dlv-off{position:sticky;bottom:-10px;z-index:2;box-shadow:0 -8px 8px -4px #fff;grid-column:1/-1;order:99;justify-self:end;min-height:36px;padding:0 14px;border:1px solid #c9d1da;border-radius:10px;background:#fff;color:#a11d16;font:700 13.5px Cairo,sans-serif;cursor:pointer}#nxDlv.on i{cursor:pointer}';
  /* R169 10: the quick customer registration fills the NAME when the search text is not a phone number («نوفا منافس R169» used to put «169» in the mobile field and leave the name empty) — never a partial mobile made up from digits inside a name */
  (function () { var lastQ = '', lastT = 0; d.addEventListener('input', function (e) { var t = e.target; if (t && (t.id === 'mainSearchInput' || t.id === 'uxCustPick') && String(t.value || '').trim()) { lastQ = String(t.value).trim(); lastT = Date.now(); } }, true); var obs = new MutationObserver(function () { var ov = $('novaQuickReg'); if (!ov || ov.__nx169) return; ov.__nx169 = 1; var si = $('mainSearchInput'), raw = String((si && si.value) || '').trim() || (Date.now() - lastT < 15000 ? lastQ : ''), ph = $('novaQrPhone'), nm = $('novaQrName'); if (!ph || !nm || !raw) return; var compact = raw.replace(/[\s\-+().]/g, ''); if (/^[0-9٠-٩۰-۹]+$/.test(compact)) return; ph.value = ''; if (!nm.value.trim()) nm.value = raw; try { nm.focus(); nm.setSelectionRange(nm.value.length, nm.value.length); } catch (e) { /* kept */ } }); obs.observe(d.body, { childList: true }); })();
  PASSES.push(function feePre() { /* R169 8: with the delivery switch ON (it stays a manual switch) the fee field comes filled with the last fee used — editable, never silently re-applied after the cashier cleared or typed it */
    var fi = $('nxDlvFee'), lf = lastFee(); if (!fi) return; if (lf > 0) fi.placeholder = T('آخر رسم ' + M(lf), 'last fee ' + M(lf)); else fi.placeholder = '0';
    if (!dlvOn() || X.feeTouched || lf <= 0 || X.fee > 0 || String(fi.value || '').trim() !== '') return;
    fi.value = String(lf); X.fee = lf; fi.setAttribute('data-nx-pre', '1'); recalc();
  });
  CSSX += '#nxDlvX{z-index:1190;display:grid;grid-template-columns:1fr 1fr;gap:8px 12px;align-content:start;padding:10px;background:#fff;border:1px solid #dfe4ea;border-radius:14px;box-shadow:0 8px 24px rgba(15,23,42,.14);box-sizing:border-box;direction:rtl}#nxDlvX[hidden]{display:none}'
    + '#nxDlvX label{display:flex;flex-direction:column;align-items:stretch;gap:4px;min-width:0;font:600 13px Cairo,sans-serif;color:#3a4550}#nxDlvX>label:nth-of-type(1){order:1;grid-column:1}#nxDlvX>label:nth-of-type(2){order:2;grid-column:2}#nxDlvX .nx-chips-h{order:3;grid-column:1/-1}#nxDlvX .nx-chips{order:4;grid-column:1/-1}#nxDlvX #nxDlvSave{order:5;grid-column:1}#nxDlvX #nxDrvNew{order:6;grid-column:2}#nxDlvX #nxDrvForm{order:7;grid-column:1/-1}#nxDlvX #nxDoorRow{order:8;grid-column:1/-1}#nxDlvX input,#nxDlvX select{width:100%;min-height:44px;box-sizing:border-box;border:1px solid #cfd6de;border-radius:10px;padding:6px 10px;font:600 15px Cairo,sans-serif;background:#fff;color:#1b2430}';
  CSSX += 'html body #nxBuild:not(#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a),html:has(#nxScopeChip) body #nxBuild:not(#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a),html body[data-active-page] #nxBuild:not(#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a){inset:8px auto auto 8px!important;height:auto!important;min-height:0!important;max-height:32px!important;width:auto!important;transform:none!important;margin:0!important;padding:3px 10px!important;font:700 12px Cairo,sans-serif!important;line-height:1.3!important;pointer-events:none!important;z-index:5!important} /* R171 8: the build stamp sits in the empty top-left corner of the nav band — it never covers a footer line, a dialog edge or a card */';
  CSSX += 'html body #nxDlvX #nxDlvAddr{position:static!important;order:0;grid-column:1/-1;width:100%!important;height:auto!important;min-height:48px!important;margin:0!important;transform:none!important;box-sizing:border-box!important}';
  CSSX += '#nxDlvX.nx-noch .nx-chips-h,#nxDlvX.nx-noch .nx-chips{display:none!important}#nxDlvX .nx-chips-h{font:600 14px Cairo,sans-serif;color:#3a4550}#nxDlvX .nx-chips{display:flex;flex-wrap:wrap;gap:6px}#nxDlvX .nx-chip{min-height:36px;max-width:100%;padding:0 12px;border:1px solid #cfd6de;border-radius:18px;background:#fff;color:#1b2430;font:600 13px Cairo,sans-serif;cursor:pointer;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#nxDlvX .nx-chip.on,#nxDlvX .nx-chip:hover{border-color:#0b6ea8;background:#e8f1f8;color:#0b6ea8}#nxDlvX .nx-chip-none{font:600 13px Cairo,sans-serif;color:#7a8794}#nxDrvForm{display:flex;flex-direction:column;gap:8px}#nxDrvForm[hidden]{display:none}#nxDlvX .nx-drv-acts{display:flex;gap:8px}#nxDlvX .nx-drv-acts .btn{flex:1;min-height:44px}#nxDlvX .nx-savea{min-height:40px;border:1px dashed #0b6ea8;border-radius:10px;background:#fff;color:#0b6ea8;font:700 13px Cairo,sans-serif;cursor:pointer}';

  /* ---------- 5. strips per box: entered ONCE, with an owner / manager approval, saved for the item ---------- */
  function popProd(pop) { var id = pop && pop.dataset.id, L = P(); for (var i = 0; i < L.length; i++) if (String(L[i].id) === String(id)) return L[i]; return null; }
  /* R39 6: the approver is asked ONCE per shift session — remembered until the shift closes / another one opens or the cashier changes; every strip definition after it is still logged with the approver's name */
  var SAK = 'nova-rx-strips-ap-v1';
  function sKey() { var st = J('nova-rx-shift-v1', {}) || {}; return [st.openedAt || 0, st.closedId || '', K() ? K().who() : ''].join('|'); }
  function stripApOk() { var mem = J(SAK, null); return !!mem && mem.key === sKey() && !!mem.ap && !!mem.ap.approvedBy; }
  function saveLbl(more) { return stripApOk() ? T('احفظ', 'Save') + (more ? T(' وبيع شريط', ' and sell a strip') : '') : T('احفظ باعتماد', 'Save with approval') + (more ? T(' وبيع شريط', ' and sell a strip') : ''); } /* R40 6: «احفظ» when this shift's approval is already given, «احفظ باعتماد» when one will be asked */
  function stripsAsk(prod, tabs, sp) {
    var k = K(); if (!k) return Promise.resolve(null);
    var nm = String(prod && prod.name || '').replace(/\s*\(.*$/, ''), mem = J(SAK, null), kk = sKey(), same = !!mem && mem.key === kk && !!mem.ap && !!mem.ap.approvedBy;
    function log(ap, again) { if (k.KIND && !k.KIND.strips) k.KIND.strips = ['ضبط عدد شرايط صنف باعتماد', 'Strips per box set (approved)']; k.record(['strips', { r: nm + ' → ' + sp + T(' شريط / ', ' strips / ') + tabs + T(' قرص', ' tablets'), by: k.who(), ap: ap.approvedBy, unv: !!ap.unverified, note: again ? T('اعتماد الوردية (اتاخد قبل كده)', 'shift approval (given earlier)') : '' }, Date.now()]); }
    if (same) { log(mem.ap, true); return Promise.resolve(mem.ap); }
    return k.askAct(T('اعتماد صاحب / مدير', 'Owner / manager approval'), T('ضبط عدد شرايط العلبة للصنف «' + nm + '»: ' + sp + ' شرايط في علبة فيها ' + tabs + ' قرص.\nالاعتماد ده بيكفي لباقي الوردية دي: أي صنف تاني بتضبط شرايطه فيها بيتسجّل باسم المعتمد من غير ما نسأل تاني.\nالمعتمد لازم يكون شخص غير الكاشير الحالي.', 'Set the strips per box for «' + nm + '»: ' + sp + ' strips in a box of ' + tabs + ' tablets.\nThis approval covers the rest of this shift: other items set in it are logged with the approver without asking again.\nThe approver must not be the current cashier.'), 'strips').then(function (ap) {
      if (ap) { try { localStorage.setItem(SAK, JSON.stringify({ key: kk, ap: { approvedBy: ap.approvedBy, approverId: ap.approverId, unverified: !!ap.unverified, at: Date.now() } })); } catch (e) { /* asked again next time */ } log(ap, false); }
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
    f.innerHTML = '<label>' + T('شرايط العلبة', 'Strips in the box') + '<input id="nxPk2" type="text" inputmode="numeric" dir="ltr" autocomplete="off" placeholder="' + T('مثلًا 2', 'e.g. 2') + '"></label><p class="nx-pk2-prev" aria-live="polite"></p><p class="nx-pk2-err" role="alert"></p><button type="submit" class="btn">' + saveLbl(false) + '</button>';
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

  /* ---------- R38 5: «شريط» on the invoice line too; an item whose strips are not registered opens the one-time registration (with approval), then sells a strip at once ---------- */
  var TABRE = /(?<![\d/.\\])(\d{1,3})\s*(?:حبة|حبه|حبات|قرص|اقراص|أقراص|كبسولة|كبسوله|كبسولات|كبسول|tabs?|tablets?|caps?|capsules?|caplets?)(?![A-Za-zء-ي])/i;
  function tabHint(p) { var m = TABRE.exec(nd(String((p && p.name) || ''))); var n = m ? Number(m[1]) : 0; return n >= 2 && n <= 200 ? n : 0; }
  function canReg(p) { return !!p && !gone(p) && !stripConv(p) && (pkTabs(p) >= 2 || tabHint(p) >= 2) && !(w.novaUnits && w.novaUnits.getPackaging && w.novaUnits.getPackaging(p) && stripsKnownOf(p)); }
  function stripsKnownOf(p) { try { var v = w.novaUnits.validatePackaging(w.novaUnits.getPackaging(p)); return !!(v && v.ok && v.perBox && v.perBox.strip >= 2); } catch (e) { return false; } }
  w.__nxCanReg = canReg;
  function sellStrip(p, lid) { if (lid) { var r = w.novaUnits && w.novaUnits.setLineUnit ? w.novaUnits.setLineUnit(lid, 'strip') : null; return r; } if (w.__nxAddU) { w.__nxAddU(p, 'strip'); clearSearch(); } }
  function stripReg(p, lid) {
    var old = $('nxStripReg'); if (old) old.remove();
    var tabs = pkTabs(p) || tabHint(p), nm = String(p.name || '').replace(/\s*\(.*$/, ''), ov = d.createElement('div'); ov.id = 'nxStripReg'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-labelledby', 'nxSrT'); ov.dir = en() ? 'ltr' : 'rtl';
    ov.innerHTML = '<form class="nx-sr-card" novalidate><h3 id="nxSrT">' + T('تسجيل الشريط لأول مرة', 'Register strips for the first time') + '</h3><p class="nx-sr-nm" dir="auto">' + E(nm) + '</p>'
      + '<p>' + T('عدد الشرايط في العلبة مش متسجّل للصنف ده. بيتسجّل مرة واحدة باعتماد صاحب أو مدير، ومبنخمّنوش.', 'The strips per box are not registered for this item. They are set once with an owner / manager approval and never guessed.') + '</p>'
      + '<label>' + T('أقراص العلبة', 'Tablets in the box') + '<input id="nxSrTabs" type="text" inputmode="numeric" dir="ltr" autocomplete="off" value="' + (tabs || '') + '"></label>'
      + '<label>' + T('شرايط العلبة', 'Strips in the box') + '<input id="nxSrStrips" type="text" inputmode="numeric" dir="ltr" autocomplete="off" placeholder="' + T('مثلًا 2', 'e.g. 2') + '"></label>'
      + '<p class="nx-sr-prev" aria-live="polite"></p><p class="nx-sr-err" role="alert"></p>'
      + '<div class="nx-sr-btns"><button type="submit" class="btn btn-primary">' + saveLbl(true) + '</button><button type="button" class="btn btn-secondary" data-sr-no>' + T('إلغاء', 'Cancel') + '</button></div></form>';
    d.body.appendChild(ov);
    var f = ov.querySelector('form'), ti = f.querySelector('#nxSrTabs'), si = f.querySelector('#nxSrStrips'), pv = f.querySelector('.nx-sr-prev'), er = f.querySelector('.nx-sr-err');
    function num(i) { var v = nd(String(i.value || '')).trim(); return /^\d{1,3}$/.test(v) ? Number(v) : 0; }
    function okv(t, n) { return t >= 2 && n >= 2 && n < t && t % n === 0; }
    function shut() { w.removeEventListener('keydown', onKey, true); if (ov.parentNode) ov.remove(); var s = $('mainSearchInput'); if (s) s.focus(); }
    function onKey(e) { if (e.key === 'Escape' && !$('novaSaleApproval')) { e.preventDefault(); e.stopPropagation(); shut(); } }
    w.addEventListener('keydown', onKey, true);
    function prev() { var t = num(ti), n = num(si); er.textContent = ''; pv.textContent = okv(t, n) ? T('سعر الشريط ', 'Strip price ') + (Math.floor((2 * Math.round(Number(p.price) * 100) + n) / (2 * n)) / 100).toFixed(2) + T(' ج.م', ' EGP') : ''; }
    ti.addEventListener('input', prev); si.addEventListener('input', prev);
    ov.querySelector('[data-sr-no]').addEventListener('click', shut);
    f.addEventListener('submit', function (e) {
      e.preventDefault(); var t = num(ti), n = num(si);
      if (!okv(t, n)) { er.textContent = T('الأقراص 2 أو أكتر، والشرايط (2 أو أكتر) لازم تقسمها بالتساوي.', 'Tablets 2 or more; strips (2 or more) must divide the tablets evenly.'); (n ? ti : si).focus(); return; }
      ov.hidden = true;
      stripsAsk(p, t, n).then(function (ap) {
        if (!ap) { ov.hidden = false; er.textContent = T('ما اتحفظش: محتاج اعتماد صاحب / مدير غير الكاشير.', 'Not saved: needs an owner / manager other than the cashier.'); return; }
        var res = w.novaUnits.setPackaging(p, { unitsPerBox: t, stripsPerBox: n, unitsPerStrip: t / n });
        if (!res || !res.ok) { ov.hidden = false; er.textContent = T('ما اتحفظش على الجهاز ده.', 'Could not save on this device.'); return; }
        w.dispatchEvent(new Event('nova-catalog')); shut(); setTimeout(function () { sellStrip(p, lid); sched(); }, 60);
      });
    });
    (num(ti) ? si : ti).focus();
  }
  d.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('.nx-ls,.nx-strip[data-reg]') : null; if (!b) return;
    e.preventDefault(); e.stopImmediatePropagation();
    var lid = b.getAttribute('data-lid'), p = null;
    if (lid) { var l = lineList().filter(function (x) { return x.lineId === lid; })[0]; p = l && lineProd(l); } else p = LR.arr && LR.arr[parseInt(b.getAttribute('data-i'), 10)];
    if (!p) return;
    if (stripConv(p)) sellStrip(p, lid); else if (canReg(p)) stripReg(p, lid);
  }, true);
  function lineStrips() {
    var tb = $('invoiceTableBody'); if (!tb) return;
    [].forEach.call(tb.querySelectorAll('tr[data-line-id]'), function (tr) {
      var lid = tr.getAttribute('data-line-id'), l = lineList().filter(function (x) { return x.lineId === lid; })[0], old = tr.querySelector('.nx-ls'); if (!l) return;
      var p = lineProd(l), ok = p && (l.unit || 'box') === 'box' && !gone(p), sc = ok ? stripConv(p) : null, reg = ok && !sc && canReg(p), key = sc ? M(sc.unitPrice) : reg ? 'reg' : '';
      if (!key) { if (old) old.remove(); return; }
      if (old && old.getAttribute('data-k') === key) return; if (old) old.remove();
      var g = tr.querySelector('.item-generic'); if (!g) return; var b = d.createElement('button'); b.type = 'button'; b.className = 'nx-ls'; b.setAttribute('data-lid', lid); b.setAttribute('data-k', key); b.setAttribute('aria-label', T('حوّل السطر لشريط', 'Sell this line by the strip'));
      b.innerHTML = T('شريط', 'Strip') + (sc ? ' <bdi dir="ltr">' + M(sc.unitPrice) + '</bdi>' : ' …'); g.appendChild(b);
    });
  }
  PASSES.push(lineStrips);
  function lineUnitWord() { /* R40 6: the small description under the name says the unit the line is really sold in (the core keeps «علبة» after a strip / tablet switch) */
    var tb = $('invoiceTableBody'); if (!tb) return;
    [].forEach.call(tb.querySelectorAll('tr[data-line-id]'), function (tr) {
      var lid = tr.getAttribute('data-line-id'), l = lineList().filter(function (x) { return x.lineId === lid; })[0], g = tr.querySelector('.item-generic'); if (!l || !g) return;
      var wd = l.unit === 'strip' ? T('شريط', 'strip') : l.unit === 'tablet' ? T('قرص', 'tablet') : ''; if (!wd) return;
      var t0 = g.firstChild; if (t0 && t0.nodeType === 3 && /(علبة|علبه|Box|box)/.test(t0.nodeValue)) t0.nodeValue = t0.nodeValue.replace(/(علبة|علبه|Box|box)/, wd);
      var ti = tr.querySelector('.item-title'); /* R41 5: the TITLE says what is sold — «… — شريط» — not the box size («20 قرص») */
      if (ti && ti.getAttribute('data-nx-t1') !== ti.textContent) { var tx = ti.textContent, sf = ''; var mm = /\s*\((عرض|Display)\)\s*$/.exec(tx); if (mm) { sf = ' ' + mm[0].trim(); tx = tx.slice(0, mm.index); } tx = tx.replace(/\s*\d+\s*(?:قرص|أقراص|اقراص|حبة|حبه|حبات|كبسولة|كبسولات|كبسول|tabs?|caps?)(?=\s|$)/i, '').replace(/\s+/g, ' ').trim(); var nt = tx + ' — ' + wd + sf; ti.textContent = nt; ti.setAttribute('data-nx-t1', nt); }
    });
  }
  PASSES.push(lineUnitWord);
  CSSX += '#invoiceTableBody .nx-ls{min-height:28px;padding:0 10px;margin-inline-start:8px;border:1px solid #0b6ea8;background:#fff;color:#0b6ea8;border-radius:8px;font:700 12px Cairo,sans-serif;cursor:pointer;vertical-align:middle}#invoiceTableBody .nx-ls:hover{background:#e8f1f8}'
    + '#nxStripReg{position:fixed;inset:0;z-index:100001;background:rgba(15,23,42,.45);display:flex;align-items:center;justify-content:center;padding:16px}#nxStripReg[hidden]{display:none}#nxStripReg .nx-sr-card{background:#fff;color:#1b2430;border-radius:14px;padding:18px;max-width:440px;width:100%;box-shadow:0 12px 36px rgba(0,0,0,.28);display:flex;flex-direction:column;gap:8px}#nxStripReg h3{margin:0;font:800 17px Cairo,sans-serif}#nxStripReg p{margin:0;font:600 14px/1.6 Cairo,sans-serif}#nxStripReg .nx-sr-nm{font-weight:800;color:#0b4f78}#nxStripReg label{display:flex;align-items:center;justify-content:space-between;gap:8px;font:600 14px Cairo,sans-serif}#nxStripReg input{width:110px;min-height:44px;box-sizing:border-box;text-align:left;border:1px solid #cfd6de;border-radius:10px;padding:6px 10px;font:600 15px Cairo,sans-serif}#nxStripReg .nx-sr-prev{color:#0b6fa4;min-height:20px}#nxStripReg .nx-sr-err{color:#c0392b;min-height:20px}#nxStripReg .nx-sr-btns{display:flex;gap:8px}#nxStripReg .nx-sr-btns .btn{flex:1;min-height:44px}';

  /* ---------- the receipt shows the delivery fee, the address and the points that were redeemed ---------- */
  /* R38 1: a delivery sale's receipt says how it was paid and what the driver takes at the door (only the unpaid part) */
  function dueLine(s) {
    if (!s || !(s.deliveryFee != null || s.deliveryAddress)) return '';
    var tn = Array.isArray(s.tenders) && s.tenders.length ? s.tenders : [{ method: s.payment || 'cash', amount: s.total }], pj = { pay: tn.map(function (x) { return { m: x.method, a: r2(x.amount) }; }), collect: 0 };
    pj.collect = r2(Number(s.doorDue) || 0);
    var t = w.__nxPayTxt ? w.__nxPayTxt(pj) : { paid: '', credit: 0, due: pj.collect };
    var pd = (t.paid ? 'مدفوع ' + t.paid : '') + (t.credit > 0 ? (t.paid ? ' + ' : '') + 'آجل ' + M(t.credit) + ' على حساب العميل' : '');
    return pd + (pd ? ' — ' : '') + 'يتحصّل عند الباب: ' + M(t.due) + ' ج.م' + (t.due > 0 && s.doorDriver ? ' (الطيار: ' + s.doorDriver + ')' : '');
  }
  function rcptX() {
    var host = $('receiptSlipContent'), doc = host && host.querySelector('.nova-receipt-doc'); if (!doc || doc.getAttribute('data-nx7')) return;
    doc.setAttribute('data-nx7', '1');
    var s = w.novaSales && w.novaSales.findSale(doc.getAttribute('data-receipt-number')); if (!s) return;
    var tot = [].filter.call(doc.querySelectorAll('div'), function (x) { var sp = x.firstElementChild; return sp && sp.tagName === 'SPAN' && /^الإجمالي المستحق/.test(sp.textContent.trim()); })[0];
    if (tot) {
      var row = function (a, b) { var r = d.createElement('div'); r.setAttribute('style', 'display:flex;justify-content:space-between'); r.innerHTML = '<span>' + E(a) + '</span><span dir="rtl">' + E(b) + '</span>'; tot.parentNode.insertBefore(r, tot); };
      var pm = Number(s.pointsRedeemed) || 0, dr = [].filter.call(doc.querySelectorAll('div'), function (x) { var sp = x.firstElementChild; return sp && sp.tagName === 'SPAN' && /^الخصم/.test(sp.textContent.trim()); })[0];
      if (pm > 0 && dr) { var rest = r2((Number(s.discount) || 0) - pm); if (rest > 0.004) dr.lastElementChild.textContent = '-' + M(rest) + ' ج.م'; else dr.remove(); } /* R37: the ready discount and the points are each their OWN line */
      if (pm > 0) row('استبدال نقاط (' + pm + ' نقطة):', '-' + M(pm) + ' ج.م');
      if (s.deliveryFee != null) row('رسم التوصيل:', '+' + M(s.deliveryFee) + ' ج.م');
      if (Number(s.pointsEarned) > 0) { var er = d.createElement('div'); er.setAttribute('style', 'display:flex;justify-content:space-between;font-size:.9em'); er.innerHTML = '<span>نقاط مكتسبة من الفاتورة:</span><span dir="rtl">' + Number(s.pointsEarned) + ' نقطة</span>'; tot.parentNode.insertBefore(er, tot.nextSibling); }
    }
    if (s.deliveryAddress) { var info = doc.querySelector('div[style*="margin-bottom:6px"]'); if (info) { var a = d.createElement('div'); a.innerHTML = '<strong>عنوان التوصيل:</strong> ' + E(s.deliveryAddress); info.appendChild(a); } }
    var dl = dueLine(s), inf2 = doc.querySelector('div[style*="margin-bottom:6px"]'); if (dl && inf2) { var a2 = d.createElement('div'); a2.setAttribute('data-nx-due', '1'); a2.innerHTML = '<strong>التحصيل:</strong> ' + E(dl); inf2.appendChild(a2); }
  }
  PASSES.push(rcptX);

  /* the same lines for the PDF receipt (core asks window.__nxRc) and for the device-print payload (window.__nxRcX) */
  w.__nxRc = function (s) {
    var l = [], pm = Number(s.pointsRedeemed) || 0, dr = r2((Number(s.discount) || 0) - pm);
    if (dr > 0.004) l.push('الخصم / Discount: -' + M(dr) + ' ج.م');
    if (pm > 0) l.push('استبدال نقاط / Points redeemed (' + pm + '): -' + M(pm) + ' ج.م');
    if (s.deliveryFee != null) l.push('رسم التوصيل / Delivery fee: +' + M(s.deliveryFee) + ' ج.م');
    if (Number(s.pointsEarned) > 0) l.push('نقاط مكتسبة / Points earned: ' + Number(s.pointsEarned));
    if (s.deliveryAddress) l.push('عنوان التوصيل / Delivery address: ' + String(s.deliveryAddress).slice(0, 80));
    var dl = dueLine(s); if (dl) l.push('التحصيل / Collection: ' + dl);
    return l;
  };
  w.__nxRcX = function (s) {
    var pm = Number(s.pointsRedeemed) || 0, o = {}; o.discount = r2((Number(s.discount) || 0) - pm); if (pm > 0) o.pointsRedeemed = pm; if (Number(s.pointsEarned) > 0) o.pointsEarned = Number(s.pointsEarned);
    if (s.deliveryFee != null) o.deliveryFee = r2(s.deliveryFee); if (s.deliveryAddress) o.deliveryAddress = String(s.deliveryAddress).slice(0, 120); var dl = dueLine(s); if (dl) o.collection = dl; return o;
  };

  /* ---------- R38 7: «واتساب» on the receipt — opens a wa.me link with a ready text; nothing is sent from here and no WhatsApp link to the system is claimed ---------- */
  function waNum(raw) { var n = nd(String(raw || '')).replace(/\D/g, ''); if (n.indexOf('00') === 0) n = n.slice(2); if (/^01\d{9}$/.test(n)) n = '2' + n; else if (/^1\d{9}$/.test(n)) n = '20' + n; return /^\d{10,15}$/.test(n) ? n : ''; }
  function waText(doc) { var tx = String(doc.innerText || doc.textContent || '').replace(/^\s*نسخة معاد طباعتها[^\n]*\n/, '').replace(/[ \t]+/g, ' ').replace(/\s*\n\s*/g, '\n').replace(/\n{2,}/g, '\n').trim(); return tx.length > 1400 ? tx.slice(0, 1400).replace(/\n[^\n]*$/, '') + '\n…' : tx; }
  function waOpen(num, text) {
    var url = 'https://wa.me/' + num + '?text=' + encodeURIComponent(text); w.__nxWaLast = url; w.open(url, '_blank', 'noopener');
    if (w.showToast) w.showToast(T('اتفتح واتساب والرسالة جاهزة — لسه ما اتبعتتش، دوس «إرسال» هناك.', 'WhatsApp opened with the message ready — it is NOT sent yet, press Send there.'));
  }
  function waBtn() {
    var doc = d.querySelector('#receiptSlipContent .nova-receipt-doc'), ft = d.querySelector('#receiptModal .modal-footer'), b = $('nxRcptWa');
    if (!doc || !ft) { if (b) b.remove(); return; }
    if (b && b.__doc === doc) return; if (b) b.remove();
    var s = w.novaSales && w.novaSales.findSale ? w.novaSales.findSale(doc.getAttribute('data-receipt-number')) : null; if (!s) return;
    b = d.createElement('button'); b.type = 'button'; b.id = 'nxRcptWa'; b.className = 'btn btn-secondary'; b.textContent = T('واتساب', 'WhatsApp'); b.__doc = doc;
    var nw = $('btnReceiptNewSale'); if (nw && nw.parentNode === ft) ft.insertBefore(b, nw); else ft.appendChild(b);
    b.addEventListener('click', function () {
      var c = cust(), ph = s.phone || (c && String(c.id) === String(s.customerId) ? c.phone : '') || ''; ph = waNum(ph);
      var tx = waText(doc), ask = $('nxWaAsk'); if (ask) ask.remove();
      if (ph) { waOpen(ph, tx); return; }
      ask = d.createElement('div'); ask.id = 'nxWaAsk'; ask.innerHTML = '<input id="nxWaNum" type="text" inputmode="tel" dir="ltr" autocomplete="off" aria-label="' + T('رقم موبايل العميل', 'Customer mobile') + '" placeholder="' + T('رقم موبايل العميل 01xxxxxxxxx', 'Customer mobile 01xxxxxxxxx') + '"><button type="button" class="btn btn-primary" data-wa-go>' + T('افتح واتساب', 'Open WhatsApp') + '</button><button type="button" class="btn btn-secondary" data-wa-no>' + T('إلغاء', 'Cancel') + '</button><p class="nx-wa-err" role="alert"></p>';
      ft.parentNode.insertBefore(ask, ft);
      var ni = ask.querySelector('#nxWaNum'); ni.focus();
      ask.querySelector('[data-wa-no]').addEventListener('click', function () { ask.remove(); });
      ask.__go = function () { var n = waNum(ni.value); if (!n) { ask.querySelector('.nx-wa-err').textContent = T('اكتب رقم موبايل صحيح (مثلًا 01012345678).', 'Type a valid mobile number (e.g. 01012345678).'); ni.focus(); return; } ask.remove(); waOpen(n, tx); }; ask.querySelector('[data-wa-go]').addEventListener('click', ask.__go);
    });
  }
  w.addEventListener('keydown', function (e) { if (e.key !== 'Enter' || !e.target || e.target.id !== 'nxWaNum') return; e.preventDefault(); e.stopImmediatePropagation(); var f = $('nxWaAsk'); if (f && f.__go) f.__go(); }, true); /* the receipt window swallows Enter (so it never starts a new sale): this field still submits */
  PASSES.push(waBtn);
  CSSX += '#nxWaAsk{display:flex;flex-wrap:wrap;gap:8px;align-items:center;padding:8px 12px;border-top:1px solid #dfe4ea;background:#f6f8fa;direction:rtl}#nxWaAsk input{flex:1 1 150px;min-width:0;min-height:44px;box-sizing:border-box;text-align:left;border:1px solid #cfd6de;border-radius:10px;padding:6px 10px;font:600 15px Cairo,sans-serif}#nxWaAsk .btn{min-height:44px;padding:0 14px}#nxWaAsk .nx-wa-err{flex:1 1 100%;margin:0;color:#c0392b;font:600 13px Cairo,sans-serif}#nxWaAsk .nx-wa-err:empty{display:none}';

  /* ---------- Nova decision 3: «تسجيل تحصيل» on the delivery page — behind a one-shot approval, logged, reduces the custody, never deleted ---------- */
  var COLL = [['cash', 'نقدي', 'Cash'], ['instapay', 'إنستاباي', 'InstaPay'], ['wallet', 'محفظة كاش', 'Cash wallet'], ['bank', 'تحويل بنكي', 'Bank transfer']];
  function collLabel(m) { for (var i = 0; i < COLL.length; i++) if (COLL[i][0] === m) return T(COLL[i][1], COLL[i][2]); return m; }
  var CS = null; /* the open collection form survives the delivery page's own 10-second redraw */
  function collForm(btn, redraw) {
    var card = btn.closest('.dlv-drv'); if (!card || card.querySelector('.nx-coll')) return;
    var drv = btn.getAttribute('data-driver'), nm = (card.querySelector('.dlv-drv-top b') || {}).textContent || '';
    var hold = 0; if (String(drv).indexOf('LD-') === 0) hold = w.__nxLdCustody(drv); else try { var bd = w.novaDelivery.board(); (bd.drivers || []).forEach(function (x) { if (String(x.id) === String(drv)) hold = (x.custody && x.custody.outstanding || 0) / 100; }); } catch (e) {}
    var f = d.createElement('form'); f.className = 'dlv-form nx-coll'; f.setAttribute('novalidate', '');
    f.innerHTML = '<input name="amount" inputmode="decimal" dir="ltr" autocomplete="off" value="' + (hold ? M(hold) : '') + '" aria-label="' + T('المبلغ المحصّل', 'Amount collected') + '"><select name="method" aria-label="' + T('طريقة الدفع', 'Payment method') + '">'
      + COLL.map(function (c) { return '<option value="' + c[0] + '">' + T(c[1], c[2]) + '</option>'; }).join('') + '</select><p class="nx-coll-err" role="alert"></p><div class="dlv-row"><button type="submit" class="dlv-btn pri">' + T('سجّل التحصيل', 'Record collection') + '</button><button type="button" class="dlv-btn" data-nx-coll-x="1">' + T('إلغاء', 'Cancel') + '</button></div>';
    f.__nxFresh = redraw ? 0 : 1; f.setAttribute('data-nx-hold', hold ? String(hold) : ''); f.setAttribute('data-driver', drv); btn.insertAdjacentElement('afterend', f); /* the button stays: the card never changes height, the form is the fixed panel */
    f.querySelector('[data-nx-coll-x]').addEventListener('click', function () { CS = null; f.remove(); });
    CS = { drv: drv, amount: f.querySelector('[name=amount]').value, method: 'cash' };
    f.addEventListener('input', function () { if (CS) CS.amount = f.querySelector('[name=amount]').value; }); f.addEventListener('change', function () { if (CS) CS.method = f.querySelector('[name=method]').value; });
    var ai0 = f.querySelector('[name=amount]'); ai0.focus(); ai0.select(); /* filled with the whole custody but SELECTED: the first typed digit replaces it */
    requestAnimationFrame(function () { requestAnimationFrame(function () { var a = f.querySelector('[name=amount]'); if (a && f.isConnected && !a.__nxT && d.activeElement !== a) { try { a.focus({ preventScroll: true }); a.select(); } catch (e) { /* kept */ } } else if (a && f.isConnected && !a.__nxT && a.selectionStart === a.selectionEnd) { try { a.select(); } catch (e) { /* kept */ } } }); });
    f.addEventListener('submit', function (e) {
      e.preventDefault(); e.stopPropagation(); var er = f.querySelector('.nx-coll-err'); er.textContent = '';
      var amt = Number(nd(f.querySelector('[name=amount]').value).replace(',', '.')), mth = f.querySelector('[name=method]').value, k = K();
      if (!(amt > 0)) { er.textContent = T('اكتب المبلغ.', 'Type the amount.'); return; }
      if (hold && amt > hold + 0.004) { er.textContent = T('المبلغ أكبر من العهدة اللي مع الطيار.', 'More than the driver holds.'); return; }
      if (!k) return;
      k.askAct(T('اعتماد صاحب / مدير', 'Owner / manager approval'), T('تسجيل تحصيل ' + M(amt) + ' ج.م (' + collLabel(mth) + ') من الطيار «' + nm + '»: بيتخصم من عهدته ومش بيتمسح بعد كده.', 'Record a collection of ' + M(amt) + ' EGP (' + collLabel(mth) + ') from driver «' + nm + '»: it is taken off his custody and can never be deleted.'), '').then(function (ap) {
        if (!ap) { er.textContent = T('ما اتسجّلش: محتاج اعتماد صاحب / مدير.', 'Not recorded: needs an owner / manager approval.'); return; }
        CS = null; delete FV['coll' + drv]; var note = ('تحصيل — ' + collLabel(mth) + ' — اعتمد: ' + ap.approvedBy).slice(0, 190);
        if (k.KIND && !k.KIND.coll) k.KIND.coll = ['تسجيل تحصيل من طيار', 'Collection recorded from a driver'];
        k.record(['coll', { r: nm + ' — ' + collLabel(mth), a: amt, by: exec(), ap: ap.approvedBy }, Date.now()]);
        if (String(drv).indexOf('LD-') === 0) { var lid = w.__nxLdSettle(drv, amt, mth, ap.approvedBy); uDrv(drv, nm, amt, mth, lid); say(T('اتسجّل تحصيل ' + M(amt) + ' ج.م من الطيار «' + nm + '» — العهدة بقت ' + M(ldCustody(drv)) + ' ج.م.', 'Recorded ' + M(amt) + ' EGP from «' + nm + '» — custody is now ' + M(ldCustody(drv)) + '.'), 'ok', true); } else srvColl(drv, nm, amt, mth, note);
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
  PASSES.push(DLVP[DLVP.length] = collBtns);
  /* R156: the page redraws itself every 10 s; the decoration (cards' numbers, the open collection panel) is put back in the SAME microtask, before the browser paints, so nothing blinks for a frame */
  var moBusy = false, mo = typeof MutationObserver === 'function' ? new MutationObserver(function () { if (moBusy) return; moBusy = true; try { pass(); } catch (e) { /* never break the screen */ } moBusy = false; }) : null;
  PASSES.push(DLVP[DLVP.length] = function () { var v = $('novaDlvView'); if (mo && v && !v.__nxMo) { v.__nxMo = 1; mo.observe(v, { childList: true }); } });
  PASSES.push(DLVP[DLVP.length] = function () { var v = $('novaDlvView'); if (!CS || !v || v.hidden || v.querySelector('.nx-coll')) return; var b = v.querySelector('[data-nx-coll][data-driver="' + CS.drv + '"]'); if (!b) return; var cs = CS; collForm(b, 1); CS = cs; var f = v.querySelector('.nx-coll'); if (f) { f.querySelector('[name=amount]').value = cs.amount; f.querySelector('[name=method]').value = cs.method; } });
  (function watchDlv() { var t = 0, iv = setInterval(function () { var v = $('novaDlvView'); if (v) { new MutationObserver(function () { sched(); }).observe(v, { childList: true, subtree: true }); clearInterval(iv); } if (++t > 120) clearInterval(iv); }, 1000); })();
  CSSX += '#novaDlvView .nx-coll{display:flex;flex-direction:column;gap:6px;margin-top:8px}#novaDlvView .nx-coll input,#novaDlvView .nx-coll select{min-height:40px;border:1px solid #d1d1d6;border-radius:10px;padding:0 10px;font:600 15px Cairo,sans-serif}#novaDlvView .nx-coll-err{margin:0;min-height:0;color:#b3261e;font:600 13px Cairo,sans-serif}#novaDlvView .nx-coll-err:empty{display:none}';

  /* ---------- R37 2 + 9: delivery that works with NO server — drivers, orders and the custody ledger live on the device and sync later ---------- */
  var LDK = 'nova-rx-dlv-local-v1';
  function ldGet() { var v = J(LDK, null); if (!v || typeof v !== 'object') v = {}; v.drivers = Array.isArray(v.drivers) ? v.drivers : []; v.jobs = Array.isArray(v.jobs) ? v.jobs : []; v.ledger = Array.isArray(v.ledger) ? v.ledger : []; return v; }
  function ldPut(v) { try { localStorage.setItem(LDK, JSON.stringify(v)); } catch (e) { /* storage full: the screen keeps what it has */ } }
  function tst(m, k) { if (w.showToast) w.showToast(m, k); }
  function srvBoard() { try { return (w.novaDelivery && w.novaDelivery.board && w.novaDelivery.board()) || null; } catch (e) { return null; } }
  /* R165 7: the two numbers on a driver card are explained ON the card: «معاه» = collected − handed to the pharmacy; «هيحصّل» = what the open orders still owe at the door; together = what the driver would hold when everything is collected (+ credit / waived orders, when there are any). */
  var SPRE = /(<\/(?:b|span|small|dt|dd|div|button|a|time|li|bdi|p|i|h4|h5)>)(?=<(?:b|span|small|dt|dd|div|button|a|time|li|bdi|p|dl|ul|ol|section|h4|h5)\b)/g;
  function spc(h) { return String(h).replace(SPRE, '$1 '); } /* R177 7: a real space between neighbouring pieces of a card, so the extracted text never glues «جاهزمتأخر#S-000501» / «نقاط 72مديونية» / «الإجمالي100.00» (whitespace between flex / grid items is not drawn) */
  function lb(txt) { return '<span class="nx-lb">' + txt + '</span> '; } /* R177 7: a label before a number carries a REAL space in the text (copy / screen reader / text extraction) AND a small margin for the eye */
  function nocollTxt(j) { var zi = zsInfo(j, saleOf(j.invoiceNo)); return /آجل|Credit/.test(zi.txt) ? zi.txt : T('مدفوع بالكامل — بلا تحصيل', 'paid in full — nothing to collect'); } /* R175 2: the driver panel says what the card says */
  function drvEq(id, hold, way, n, L) { return spc(drvEq0.apply(this, arguments)); }
  function drvEq0(id, hold, way, n, L) {
    var cl = 0, hd = 0, cr = 0, wv = 0, op = L.jobs.filter(function (j) { return j.driverId === id && j.status === 'out'; }).sort(ordCmp); /* R174 2: EVERY open order of the trip is listed — the ones with nothing to collect say so */ L.ledger.forEach(function (y) { if (y.driverId !== id) return; if (y.kind === 'collect') cl += Number(y.amount) || 0; else if (y.kind === 'settle') hd += Number(y.amount) || 0; });
    L.jobs.forEach(function (j) { if (j.driverId === id) { cr += Number(j.toCredit) || 0; wv += Number(j.waived) || 0; } }); cl = r2(cl); hd = r2(hd); cr = r2(cr); wv = r2(wv);
    var b = function (v) { return '<b dir="ltr">' + M(v) + '</b>'; };
    var colJ = op.filter(function (j) { return Number(j.collect) > 0; }), rest = op.filter(function (j) { return !(Number(j.collect) > 0); }), crJ = rest.filter(function (j) { return /آجل|Credit/.test(nocollTxt(j)); }), pdJ = rest.filter(function (j) { return crJ.indexOf(j) < 0; }); /* R176 5: «هيحصّل» lists the collection orders ONLY (their sum is the headline); credit and fully-paid orders sit in their own named groups outside it */
    var line = function (j, tail, cls) { return '<small class="nx-dl' + cls + '">' + T('طلب ', 'order ') + '<bdi dir="ltr">#' + E(String(j.invoiceNo)) + '</bdi>' + (tail ? ' · ' + tail : '') + '</small>'; };
    return '<span class="nx-de">' + lb(T('معاه', 'Holds')) + b(hold) + ' <small>= ' + T('اتحصّل ', 'collected ') + '<bdi dir="ltr">' + M(cl) + '</bdi> − ' + T('اتسلّم للصيدلية ', 'handed over ') + '<bdi dir="ltr">' + M(hd) + '</bdi></small></span>'
      + '<span class="nx-de">' + lb(T('هيحصّل', 'To collect')) + b(way) + ' <small>= ' + (colJ.length ? T('مجموع طلبات التحصيل:', 'the collection orders:') : T('مفيش طلب عليه تحصيل', 'no order with a collection')) + '</small>' + colJ.slice(0, 6).map(function (j) { return line(j, '<bdi dir="ltr">' + M(j.collect) + '</bdi>', ''); }).join('') + (colJ.length > 6 ? '<small class="nx-dl">' + T('+ ' + (colJ.length - 6) + ' طلبات تانية', '+ ' + (colJ.length - 6) + ' more') + '</small>' : '') + '</span>'
      + (crJ.length ? '<span class="nx-de nx-de0">' + T('آجل — مفيش تحصيل عند الباب', 'On credit — nothing to collect at the door') + '<small>:</small>' + crJ.slice(0, 6).map(function (j) { return line(j, nocollTxt(j).replace(/\s*—\s*مفيش تحصيل عند الباب/, '').replace(/\s*—\s*nothing to collect[^<]*/i, ''), ' nx-dl0'); }).join('') + '</span>' : '')
      + (pdJ.length ? '<span class="nx-de nx-de0">' + T('مدفوع بالكامل — بلا تحصيل', 'Paid in full — nothing to collect') + '<small>:</small>' + pdJ.slice(0, 6).map(function (j) { return line(j, '', ' nx-dl0'); }).join('') + '</span>' : '')
      + '<span class="nx-de nx-det0">' + lb(T('لو اتحصّل كله هيبقى معاه', 'If all is collected he holds')) + b(r2(hold + way)) + ' <small>= <bdi dir="ltr">' + M(hold) + '</bdi> + <bdi dir="ltr">' + M(way) + '</bdi></small></span>'
      + (cr > 0 ? '<span class="nx-de">' + lb(T('آجل على عملاء', 'On customer credit')) + b(cr) + ' <small>' + T('(مش عنده — مش في العهدة)', '(not with him — not in custody)') + '</small></span>' : '') + (wv > 0 ? '<span class="nx-de">' + lb(T('معفي', 'Waived')) + b(wv) + '</span>' : '');
  }
  function ldCustody(id) { var s = 0; ldGet().ledger.forEach(function (x) { if (x.driverId === id) s += x.kind === 'collect' ? x.amount : -x.amount; }); return r2(Math.max(0, s)); }
  w.__nxLdCustody = ldCustody;
  w.__nxLocDrivers = function (b) { var names = {}; ((b && b.drivers) || []).forEach(function (x) { names[String(x.name).trim()] = 1; }); return ldGet().drivers.filter(function (x) { return !names[String(x.name).trim()] && !x.off; }).map(function (x) { return { id: x.id, name: x.name, active: true }; }); };
  w.__nxJobOut = function (sale) {
    if (!sale) return false;
    var j = ldGet().jobs.filter(function (x) { return x.invoiceId === sale.id || String(x.invoiceNo) === String(sale.number); })[0];
    if (j) return j.status === 'out' || j.status === 'delivered';
    var b = srvBoard(), s = b && b.jobs ? b.jobs.filter(function (x) { return x.invoiceId === sale.id || String(x.invoiceNo) === String(sale.number); })[0] : null;
    return !!s && ['out', 'delivered'].indexOf(s.status) >= 0;
  };
  w.__nxLdSettle = function (id, amt, method, ap) { /* append-only: an entry is never edited or deleted */
    var v = ldGet(), dr = v.drivers.filter(function (x) { return x.id === id; })[0];
    v.ledger.push({ id: 'LL-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), driverId: id, driverName: dr ? dr.name : '', kind: 'settle', amount: r2(amt), method: method, by: exec(), ap: ap || '', at: Date.now() });
    ldPut(v); sched(); return v.ledger[v.ledger.length - 1].id;
  };
  /* R38 10: a preview / test-mode device NEVER talks to the real server — drivers made here stay local and are marked so */
  function isPrev() { return /^nova-rx-fb|localhost|127\.0\.0\.1|^$/.test(location.hostname) || (w.novaTestMode ? w.novaTestMode() : false); }
  w.__nxIsPrev = isPrev;
  /* R38 2: one creator for the delivery page and the sale screen — no approval for a name, the creator is logged */
  function mkDrv(nm, ph, pin, src) {
    nm = String(nm || '').trim(); if (!nm) return null;
    var v = ldGet(); if (v.drivers.some(function (x) { return x.name === nm; })) { tst(T('الطيار ده متسجّل قبل كده.', 'This driver already exists.'), 'error'); return null; }
    var dr = { id: 'LD-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), name: nm, phone: String(ph || '').trim(), pin: String(pin || '').trim(), at: Date.now(), synced: false, by: exec(), src: src || 'delivery' };
    if (isPrev()) dr.local = true;
    v.drivers.push(dr); ldPut(v);
    if (K() && K().record) K().record(['drv', { r: (src === 'sale' ? 'إضافة طيار من شاشة البيع: ' : 'إضافة طيار من صفحة التوصيل: ') + nm + (dr.local ? ' (محلي — معاينة)' : ''), by: dr.by }]);
    tst(dr.local ? T('اتحفظ الطيار «' + nm + '» على الجهاز بس (معاينة — مش هيتبعت للسيرفر الحقيقي).', 'Driver «' + nm + '» saved on this device only (preview — never sent to the real server).') : T('اتحفظ الطيار «' + nm + '» على الجهاز وهيتبعت للسيرفر لما يرد.', 'Driver «' + nm + '» saved on this device; it is sent to the server when it answers.'));
    syncDrivers(); return dr;
  }
  w.__nxMkDrv = mkDrv;
  /* R164 2: a driver on THIS device can be edited (name, phone, a NEW code) or switched off — only inside the approval window; each action is logged with the approver, the executor (the shift's cashier) and the time. Switching off never deletes: the driver, the custody and every history line stay; he is only no longer offered for new orders (his open collection stays collectable). The code typed here is wiped on every way out (Escape, إلغاء, a lock, an approval that ended) and is never written to the log. Drivers that live on the real server: the server has «disable» (driver/active) but NO edit-name/phone/code endpoint — not wired here (see the round report). */
  var DED = null;
  function dedClose() { var p = $('nxDrvEd'); if (p) { var pi = p.querySelector('[name=pin]'); if (pi) pi.value = ''; p.remove(); } DED = null; }
  function drvPhone(x) { /* a phone kept elsewhere for the same driver: the server board's driver of the same name */
    try { var b = srvBoard(), m = ((b && b.drivers) || []).filter(function (y) { return String(y.name).trim() === String(x.name).trim(); })[0]; return m && m.phone ? String(m.phone) : ''; } catch (e) { return ''; }
  }
  function dedOpen(id) {
    var v = ldGet(), x = v.drivers.filter(function (y) { return y.id === id; })[0], k = K(); if (!x || !k || k.blind('drv')) return;
    if (x.synced) { dedOpenSrv('', x); return; } /* a driver the server already holds: only the server panel (disabled fields + reason) */
    dedClose(); DED = { id: id, off: false };
    var p = d.createElement('form'); p.id = 'nxDrvEd'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-modal', 'false'); p.setAttribute('aria-label', T('تعديل الطيار «' + x.name + '»', 'Edit driver «' + x.name + '»')); p.setAttribute('novalidate', ''); p.dir = en() ? 'ltr' : 'rtl';
    p.innerHTML = '<b class="nx-fh">' + T('تعديل الطيار «' + E(x.name) + '» — باعتماد', 'Edit driver «' + E(x.name) + '» — approved') + '</b><p class="nx-f-why" role="note">' + T('الطيار ده على الجهاز ده بس — التعديل بيتحفظ هنا ومش بيتبعت للسيرفر.', 'This driver lives on this device only — the edit is saved here and never sent to the server.') + '</p>'
      + '<label>' + T('الاسم', 'Name') + '<input name="name" maxlength="60" autocomplete="off" value="' + E(x.name) + '"></label>'
      + '<label>' + T('الجوال', 'Phone') + '<input name="phone" maxlength="20" inputmode="tel" autocomplete="off" dir="ltr" value="' + E(x.phone || drvPhone(x)) + '"></label>'
      + '<label>' + T('رقم سري جديد (اختياري)', 'New code (optional)') + '<input name="pin" type="password" maxlength="8" inputmode="numeric" autocomplete="new-password" data-lpignore="true" placeholder="' + E(T('فاضي = من غير تغيير', 'empty = unchanged')) + '"></label>'
      + '<p class="nx-f-why" role="status"></p><div class="nx-ded-b"><button type="submit" class="dlv-btn pri">' + T('حفظ على الجهاز ده بس', 'Save on this device only') + '</button><button type="button" class="dlv-btn" data-nx-dedx="1">' + T('إلغاء', 'Cancel') + '</button><button type="button" class="dlv-btn nx-ded-off" data-nx-dedoff="1">' + (x.off ? T('إعادة تفعيل الطيار', 'Enable the driver') : T('تعطيل الطيار', 'Disable the driver')) + '</button></div>';
    d.body.appendChild(p); try { p.querySelector('[name=name]').focus(); p.querySelector('[name=name]').select(); } catch (e) { /* kept */ }
  }
  /* R165 4: a driver that lives on the SERVER board. The server API has ONE driver change — enable / disable (`driver/active`); it has no endpoint that edits a name, a phone or a code. So the window shows those three fields DISABLED with that reason beside them (never a form that looks saved and is not), and only the enable / disable button acts — through the real server call, and never from a preview device (a preview does not write to the real server). */
  var SRVREASON = function () { return T('السيرفر بيدعم تفعيل / تعطيل الطيار بس — مفيش عنده تعديل اسم أو موبايل أو رقم سري، فالحقول دي مقفولة بدل ما نوهم إنها اتحفظت.', 'The server only supports enabling / disabling a driver — it has no endpoint to edit a name, phone or code, so these fields are locked instead of pretending to save.'); };
  function dedOpenSrv(sid, lx) {
    var b = srvBoard(), x = ((b && b.drivers) || []).filter(function (y) { return String(y.id) === String(sid); })[0], k = K(); if (!x && lx) { x = { id: '', name: lx.name, phone: lx.phone || drvPhone(lx), active: !lx.off, nob: 1 }; sid = ''; } if (!x || !k || k.blind('drv')) return;
    dedClose(); DED = { id: 'srv:' + sid, srv: 1, off: false };
    var prev = isPrev(), why = SRVREASON(), p = d.createElement('form'); p.id = 'nxDrvEd'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-modal', 'false'); p.setAttribute('aria-label', T('طيار السيرفر «' + x.name + '»', 'Server driver «' + x.name + '»')); p.setAttribute('novalidate', ''); p.dir = en() ? 'ltr' : 'rtl'; p.setAttribute('data-srv', '1');
    var fl = function (l, n, v, t) { return '<label>' + l + '<input name="' + n + '" ' + (t || '') + ' value="' + E(v) + '" disabled aria-disabled="true" aria-describedby="nxDrvWhy"></label>'; };
    p.innerHTML = '<b class="nx-fh">' + T('الطيار «' + E(x.name) + '» — طيار على السيرفر', 'Driver «' + E(x.name) + '» — a server driver') + '</b>' + fl(T('الاسم', 'Name'), 'name', x.name) + fl(T('الجوال', 'Phone'), 'phone', x.phone || '', 'dir="ltr"') + fl(T('رقم سري جديد', 'New code'), 'pin', '', 'type="password"')
      + '<p class="nx-f-why" id="nxDrvWhy" role="note">' + E(why) + '</p>' + (prev ? '<p class="nx-f-why bad" role="note">' + T('المعاينة مش بتكتب على السيرفر الحقيقي — التعطيل / التفعيل هنا مقفول. ده بيشتغل على النسخة الحقيقية بس.', 'A preview never writes to the real server — enable / disable is locked here. It works on the real app only.') + '</p>' : '')
      + '<div class="nx-ded-b"><button type="button" class="dlv-btn" data-nx-dedx="1">' + T('إغلاق', 'Close') + '</button><button type="button" class="dlv-btn nx-ded-off" data-nx-sdedoff="' + E(sid) + '"' + (prev || x.nob ? ' disabled aria-disabled="true"' : '') + '>' + (prev || x.nob ? T('التعطيل مقفول — السيرفر مش متاح / المعاينة', 'Disable locked — server unavailable / preview') : x.active ? T('تعطيل الطيار', 'Disable the driver') : T('إعادة تفعيل الطيار', 'Enable the driver')) + '</button></div>';
    d.body.appendChild(p); try { p.querySelector('[data-nx-dedx]').focus(); } catch (e) { /* kept */ }
  }
  function srvDecor(v) {
    var b = srvBoard(); if (!b || !b.drivers) return;
    [].forEach.call(v.querySelectorAll('.dlv-drv:not([data-nx-ld])'), function (c) {
      var nm = String(((c.querySelector('.dlv-drv-top b') || {}).textContent) || '').trim(), x = b.drivers.filter(function (y) { return String(y.name).trim() === nm; })[0], bl = K() ? K().blind('drv') : true, old = c.querySelector('[data-nx-sdedit]');
      if (!x || bl) { if (old) old.remove(); return; }
      if (!old) c.insertAdjacentHTML('beforeend', '<button type="button" class="dlv-btn nx-dedit" data-nx-sdedit="' + E(x.id) + '" aria-haspopup="dialog">' + T('تعديل / تعطيل', 'Edit / disable') + '</button>');
    });
  }
  d.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target : null; if (!t) return; var o = t.closest('[data-nx-sdedit]');
    if (o) { e.preventDefault(); e.stopPropagation(); closeSide(); DC = null; DT = null; dedOpenSrv(o.getAttribute('data-nx-sdedit')); sched(); return; }
    var off = t.closest('[data-nx-sdedoff]'); if (off && DED && DED.srv) {
      e.preventDefault(); e.stopPropagation(); if (off.disabled) return; var sid = off.getAttribute('data-nx-sdedoff'), b = srvBoard(), x = ((b && b.drivers) || []).filter(function (y) { return String(y.id) === String(sid); })[0], k = K(); if (!x || !k || k.blind('drv')) { dedClose(); return; }
      if (!off.__nxArm) { off.__nxArm = 1; off.textContent = x.active ? T('تأكيد التعطيل — التاريخ والعهدة بيفضلوا', 'Confirm — history and custody stay') : T('تأكيد التفعيل', 'Confirm enabling'); return; }
      off.disabled = true; w.novaDelivery.req('POST', 'driver/active', { id: sid, active: !x.active }).then(function (r) {
        var okk = r && r.status === 200; dedLog('drve', ['تعديل / تعطيل طيار', 'Driver edited / disabled'], x, okk ? (x.active ? 'اتعطّل على السيرفر' : 'اتفعّل على السيرفر') : 'محاولة ' + (x.active ? 'تعطيل' : 'تفعيل') + ' فشلت — السيرفر رفض أو مش متاح');
        say(okk ? T('اتنفّذ على السيرفر.', 'Done on the server.') : T('ما اتنفّذش — السيرفر رفض أو مش متاح، ولا اتغيّر حاجة.', 'Not done — the server refused or is unreachable; nothing changed.'), okk ? 'ok' : 'error'); dedClose(); try { w.novaDelivery.load(); } catch (e2) { /* kept */ } sched();
      }, function () { say(T('ما اتنفّذش — السيرفر مش متاح.', 'Not done — server unreachable.'), 'error'); dedClose(); sched(); });
    }
  }, true);
  function dedLog(kind, label, x, text, ap) { var k = K(); if (!k || !k.record) return; if (k.KIND && !k.KIND[kind]) k.KIND[kind] = label; k.record([kind, { r: '«' + x.name + '» — ' + text, by: exec(), ap: ap || apNow() }, Date.now()]); }
  d.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target : null; if (!t) return;
    var o = t.closest('[data-nx-dedit]'); if (o) { e.preventDefault(); closeSide(); DC = null; DT = null; dedOpen(o.getAttribute('data-nx-dedit')); sched(); return; }
    if (t.closest('[data-nx-dedx]')) { e.preventDefault(); dedClose(); focusLast(); sched(); return; }
    var off = t.closest('[data-nx-dedoff]'); if (off && DED) {
      e.preventDefault(); var v = ldGet(), x = v.drivers.filter(function (y) { return y.id === DED.id; })[0], k = K(); if (!x || !k || k.blind('drv')) { dedClose(); return; }
      if (!off.__nxArm) { off.__nxArm = 1; off.textContent = x.off ? T('تأكيد التفعيل', 'Confirm enabling') : T('تأكيد التعطيل — التاريخ والعهدة بيفضلوا', 'Confirm — history and custody stay'); return; }
      x.off = !x.off; ldPut(v); dedLog('drve', ['تعديل / تعطيل طيار', 'Driver edited / disabled'], x, x.off ? 'اتعطّل (التاريخ والعهدة محفوظين)' : 'اتفعّل تاني'); say(T(x.off ? 'اتعطّل الطيار «' + x.name + '» — مش هيظهر في الطلبات الجديدة، والتاريخ والعهدة زي ما هم.' : 'اتفعّل الطيار «' + x.name + '» تاني.', x.off ? 'Driver «' + x.name + '» disabled — history and custody are kept.' : 'Driver «' + x.name + '» enabled again.'), 'ok'); dedClose(); sched();
    }
  }, true);
  d.addEventListener('submit', function (e) {
    var f = e.target && e.target.id === 'nxDrvEd' ? e.target : null; if (!f) return; e.preventDefault(); e.stopPropagation();
    var v = ldGet(), x = DED && v.drivers.filter(function (y) { return y.id === DED.id; })[0], k = K(), why = f.querySelector('.nx-f-why'); if (!x || !k || k.blind('drv')) { dedClose(); return; }
    var nm = f.querySelector('[name=name]').value.trim(), ph = f.querySelector('[name=phone]').value.trim(), pin = f.querySelector('[name=pin]').value.trim(), err = '';
    if (!nm) err = T('اكتب اسم الطيار.', 'Type the driver name.'); else if (v.drivers.some(function (y) { return y.id !== x.id && y.name === nm; })) err = T('الاسم ده متسجّل لطيار تاني.', 'That name belongs to another driver.'); else if (pin && !/^\d{4,8}$/.test(pin)) err = T('الرقم السري لازم يكون من 4 لـ 8 أرقام.', 'The code must be 4 to 8 digits.');
    if (err) { why.textContent = err; why.classList.add('bad'); return; }
    var ch = [], oldNm = x.name; if (nm !== x.name) { ch.push('الاسم من «' + x.name + '» إلى «' + nm + '»'); x.name = nm; v.jobs.forEach(function (j) { if (j.driverId === x.id) j.driverName = nm; }); v.ledger.forEach(function (y) { if (y.driverId === x.id) y.driverName = nm; }); } if (ph !== (x.phone || '')) { ch.push('الجوال'); x.phone = ph; } if (pin) { ch.push('الرقم السري اتغيّر (من غير عرضه)'); x.pin = pin; }
    if (!ch.length) { why.textContent = T('مفيش حاجة اتغيّرت.', 'Nothing changed.'); return; }
    ldPut(v); dedLog('drve', ['تعديل / تعطيل طيار', 'Driver edited / disabled'], x, 'تعديل: ' + ch.join(' — ')); say(T('اتحفظ تعديل الطيار «' + x.name + '» على الجهاز ده بس — السيرفر ما اتعدّلش.', 'Driver «' + x.name + '» saved on this device only — the server was not changed.'), 'ok'); dedClose(); try { var lb2 = $('nxDlvLocD'); if (lb2) lb2.__k = null; var bx2 = $('nxDlvLoc'); if (bx2) bx2.__k = null; } catch (e6) { /* kept */ } sched();
  }, true);
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && $('nxDrvEd')) { e.preventDefault(); e.stopPropagation(); e.stopImmediatePropagation(); dedClose(); focusLast(); sched(); } }, true);
  PASSES.push(DLVP[DLVP.length] = function () { if (!$('nxDrvEd')) return; var v = $('novaDlvView'); if ((K() && K().blind('drv')) || !v || v.hidden) dedClose(); }); /* a lock / an approval that ended / leaving the page closes the window and wipes the code */
  d.addEventListener('submit', function (e) {
    var f = e.target && e.target.closest && e.target.closest('#novaDlvView [data-dlv-form=driver]'); if (!f) return;
    e.preventDefault(); e.stopPropagation();
    var nm = String((f.querySelector('[name=name]') || {}).value || '').trim(), pin = String((f.querySelector('[name=pin]') || {}).value || '').trim(), ph = String((f.querySelector('[name=phone]') || {}).value || '').trim();
    if (!nm) { var fi = f.querySelector('[name=name]'); if (fi) fi.focus(); return; }
    if (!mkDrv(nm, ph, pin, 'delivery')) return;
    var cx = $('novaDlvView') && $('novaDlvView').querySelector('[data-dlv-act=cancel-form]'); if (cx) cx.click(); else sched();
  }, true);
  var syncBusy = 0;
  function syncDrivers() {
    if (syncBusy || isPrev()) return; var v = ldGet(), todo = v.drivers.filter(function (x) { return !x.synced && !x.local; })[0]; if (!todo) return;
    var tok = ''; try { tok = sessionStorage.getItem('nova.dlv.token') || sessionStorage.getItem('novaBackend.token') || ''; } catch (e) {} if (!tok) return; /* signed out of the server: waits */
    var base = ''; try { base = localStorage.getItem('nova.delivery.api') || ''; } catch (e) {} base = (base || 'https://nova-rx-api.elsousypharmacy.workers.dev').replace(/\/+$/, '');
    syncBusy = 1;
    fetch(base + '/api/v1/dlv/driver', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: 'Bearer ' + tok }, body: JSON.stringify({ name: todo.name, phone: todo.phone || '', pin: todo.pin }), cache: 'no-store' })
      .then(function (r) { syncBusy = 0; if (r.status === 200 || r.status === 409) { var v2 = ldGet(); v2.drivers.forEach(function (x) { if (x.id === todo.id) { x.synced = true; delete x.pin; } }); ldPut(v2); sched(); if (w.novaDelivery && w.novaDelivery.load) w.novaDelivery.load(); } }, function () { syncBusy = 0; });
  }
  setInterval(syncDrivers, 30000); w.addEventListener('online', syncDrivers);
  /* a delivery sale becomes an order waiting for a driver — or already out when the driver was picked on the sale screen */
  w.addEventListener('nova:invoice-completed', function (ev) {
    var no = ev && ev.detail && ev.detail.id, sale = null;
    try { var l = w.novaSales.list(); for (var i = l.length - 1; i >= 0; i--) if (String(l[i].number) === String(no)) { sale = l[i]; break; } } catch (e) {}
    if (!sale || !(sale.deliveryFee != null || sale.deliveryAddress)) return;
    var v = ldGet(); if (v.jobs.some(function (x) { return x.invoiceId === sale.id; })) return;
    var ob = {}; try { ob = (w.novaDelivery.outbox() || []).filter(function (x) { return x.invoiceId === sale.id; })[0] || {}; } catch (e2) {}
    var tn = Array.isArray(sale.tenders) && sale.tenders.length ? sale.tenders : [{ method: sale.payment || 'cash', amount: Number(sale.total) || 0 }], due = r2(Number(sale.doorDue) || 0);
    var job = { id: 'LJ-' + Date.now().toString(36), invoiceId: sale.id, invoiceNo: String(sale.number || ''), customer: ob.customer || sale.customer || sale.customerName || '', phone: ob.phone || sale.phone || '', address: sale.deliveryAddress || ob.address || '', fee: Number(sale.deliveryFee) || 0, total: Number(sale.total) || 0, collect: r2(ob.collect != null ? ob.collect : due), pay: tn.map(function (x) { return { m: x.method, a: r2(x.amount) }; }), driverId: '', driverName: '', status: 'waiting', at: Date.now() };
    if (sale.driverId) { job.driverId = sale.driverId; job.driverName = sale.driverName || ''; job.status = 'out'; job.outAt = Date.now(); }
    v.jobs.push(job); ldPut(v); sched();
  });
  /* R38 1: what the driver takes at the door = only what is still unpaid; the way the customer already paid is always visible */
  function payLbl(m) { try { return w.NovaFmt.payLabel(m); } catch (e) { return m === 'cash' ? 'كاش' : m === 'card' ? 'فيزا' : m === 'credit' ? 'آجل' : String(m); } }
  w.__nxPayTxt = function (j) { var p = (j && j.pay) || [], paid = p.filter(function (x) { return x.m !== 'credit' && x.m !== 'cod' && x.a > 0; }), cr = p.filter(function (x) { return x.m === 'credit'; }).reduce(function (a, x) { return a + x.a; }, 0); return { paid: paid.map(function (x) { return payLbl(x.m) + ' ' + M(x.a); }).join(' + '), credit: r2(cr), due: r2(j && j.collect) }; };
  /* R168 1: the card's zero-door label tells the truth about the money: all on credit = «آجل X — مفيش تحصيل عند الباب»; part paid + part credit = «مدفوع X · آجل Y»; «✓ مدفوع — مفيش تحصيل» ONLY when what was paid covers the total and nothing is on credit or due at the door */
  function zsInfo(j, sale) {
    var q = eqOf(j, sale), cr = r2(q.credit + q.tc), pd = r2(q.paid);
    if (cr > 0.004) return { cls: 'nx-zs nx-zc', txt: T('آجل ' + M(cr) + ' — مفيش تحصيل عند الباب', 'Credit ' + M(cr) + ' — nothing to collect at the door') }; /* R175 2: «مدفوع» is only for an order paid IN FULL; a credit part is named «آجل» wherever the order shows */
    return { cls: 'nx-zs', txt: T('✓ مدفوع — مفيش تحصيل', '✓ Paid — nothing to collect') };
  }
  function feeOf(j, sale) { return r2(Number(sale && sale.deliveryFee != null ? sale.deliveryFee : j && j.fee) || 0); }
  function feeHtml(f) { return '<small class="nx-mfee">' + lb(T('رسم توصيل', 'Delivery fee')) + '<bdi dir="ltr">' + M(f) + '</bdi> · ' + T('داخل الإجمالي', 'inside the total') + '</small>'; }
  function moneyBox(j) { return spc(moneyBox0.apply(this, arguments)); }
  function moneyBox0(j) {
    var t = w.__nxPayTxt(j), del = j.status === 'delivered', h;
    if (j.status === 'cancelled') h = '<b dir="ltr">' + M(0) + '</b><small class="nx-zs">' + T('ملغي — مش بيتحصّل منه', 'Cancelled — nothing is collected') + '</small>';
    else if (del && (r2(j.got) > 0.004 || t.due > 0)) h = '<b dir="ltr">' + M(r2(j.got) > 0.004 ? j.got : t.due) + '</b><small class="nx-zs nx-zg">' + T('اتحصّل عند الباب', 'Collected at the door') + '</small>'; /* R174 4 + R177 5: ONE header for every delivered order paid at the door — «اتحصّل عند الباب» in the green small line; the amount lives in the hero number and in the «الحساب مظبوط · اتحصّل عند الباب X» line */
    else if (t.due > 0) h = '<b dir="ltr">' + M(t.due) + '</b><small>' + T('يتحصّل', 'To collect') + '</small>';
    else { var zi = zsInfo(j, saleOf(j.invoiceNo)); h = '<b dir="ltr">' + M(0) + '</b><small class="' + zi.cls + '">' + zi.txt + '</small>'; }
    var fee0 = feeOf(j, saleOf(j.invoiceNo)); if (fee0 > 0) h += feeHtml(fee0); /* R183 2: a fee line ONLY for an order that has a delivery fee — «رسم توصيل X · داخل الإجمالي»; no «0.00» line for an order without one (R180 C reversed by the owner) */
    return h;
  }
  function stTxt(s) { return s === 'out' ? T('مع الطيار', 'With the driver') : s === 'delivered' ? T('اتسلّم', 'Delivered') : s === 'cancelled' ? T('ملغي', 'Cancelled') : s === 'preparing' ? T('بيتجهز', 'Preparing') : T('جاهز', 'Ready'); } /* R169 7: the card's stage word is the filter's word: جاهز / بيتجهز / مع الطيار / اتسلّم */
  function allDrivers() { var b = srvBoard(); return ((b && b.drivers) || []).filter(function (x) { return x.active; }).map(function (x) { return { id: x.id, name: x.name }; }).concat(w.__nxLocDrivers(b)); }
  var railTop = 0, lastRail = null, mainTop = 0, lastMain = null;
  d.addEventListener('scroll', function (e) { var t = e.target; if (t && t.classList && t.classList.contains('dlv-rail')) railTop = t.scrollTop; else if (t && t.classList && t.classList.contains('dlv-main')) mainTop = t.scrollTop; }, true); /* the page redraws itself every 10 s: the rail keeps its place */
  /* ---------- R40 1: «اتسلّم» on an order with money to collect opens «اتحصّل كام؟» (full amount filled in); less than the full amount asks what happens to the rest. The driver's custody only ever gets what was really collected. ---------- */
  var DC = null;
  function dcLog(kind, label, j, amt, ap, note) { var k = K(); if (!k || !k.record) return; if (k.KIND && !k.KIND[kind]) k.KIND[kind] = label; k.record([kind, { r: '#' + j.invoiceNo + ' — ' + (j.customer || '') + (j.driverName ? ' — ' + j.driverName : ''), a: amt, by: exec(), ap: ap || '', note: note || '' }, Date.now()]); }
  function dcCommit(id, a, ch, ap) {
    var v = ldGet(), j = v.jobs.filter(function (x) { return x.id === id; })[0]; if (!j || j.status !== 'out') { DC = null; sched(); return; }
    var full = r2(j.collect), rest = r2(full - a), now = Date.now(), apn = ap ? ap.approvedBy : '', why = ap ? String(ap.note || '') : '', U0 = u0(v, j), cr0 = null;
    if (ch === 'credit' && rest > 0) { /* the debt first: when it cannot be written nothing else changes */
      var sale = null; try { sale = w.novaSales.list().filter(function (x) { return x.id === j.invoiceId; })[0] || null; } catch (e) {}
      var cid = sale && sale.customerId != null ? String(sale.customerId) : '';
      if (!cid || !w.NovaCredit) { DC.err = T('مفيش عميل متسجّل على الفاتورة دي: مينفعش يتحوّل آجل.', 'No registered customer on this invoice: it cannot go on credit.'); sched(); return; }
      try { w.NovaCredit.createCreditLedger(localStorage, 'nova.credit').charge({ id: 'dlv-' + j.invoiceNo + '-' + now.toString(36), customerId: cid, amount: rest, override: true }); cr0 = { customerId: cid, amount: rest }; }
      catch (e2) { DC.err = T('ما اتسجّلش الآجل على العميل (ذاكرة الجهاز).', 'Could not write the customer credit (device storage).'); sched(); return; }
    }
    if (a > 0 && j.driverId) v.ledger.push({ id: 'LL-' + now.toString(36) + Math.random().toString(36).slice(2, 5), driverId: j.driverId, driverName: j.driverName, kind: 'collect', amount: a, method: 'cash', by: exec(), ap: '', at: now, invoiceNo: j.invoiceNo });
    j.got = r2((Number(j.got) || 0) + a);
    if (ch === 'keep' && rest > 0) { j.collect = rest; j.partAt = now; }
    else { j.collect = 0; j.status = 'delivered'; j.doneAt = now; if (ch === 'credit' && rest > 0) { j.toCredit = rest; j.creditBy = apn; } if (ch === 'waive' && rest > 0) { j.waived = rest; j.waivedBy = apn; j.waivedWhy = why; } }
    ldPut(v); DC = null; delete DRF[id]; u1(U0, 'collect', { a: a, credit: cr0 });
    if (ch === 'keep' && rest > 0) { dcLog('dlvc', ['تحصيل جزئي عند الباب (الباقي لسه يتحصّل)', 'Partial door collection (the rest is still due)'], j, a, '', T('اتحصّل ' + M(a) + ' والباقي ' + M(rest) + ' لسه يتحصّل', M(a) + ' collected, ' + M(rest) + ' still due')); say(T('اتحصّل ' + M(a) + ' ج.م من الطلب ' + jobTitle(j) + ' — الباقي ' + M(rest) + ' لسه يتحصّل والطلب مفتوح.', M(a) + ' EGP collected on order ' + jobTitle(j) + ' — ' + M(rest) + ' is still due and the order stays open.'), 'ok', true); }
    else {
      if (ch === 'credit' && rest > 0) dcLog('dlvk', ['باقي التحصيل اتحوّل آجل على العميل', 'Door balance moved to customer credit'], j, rest, apn, why);
      if (ch === 'waive' && rest > 0) dcLog('dlvw', ['إعفاء من باقي التحصيل', 'Door balance waived'], j, rest, apn, why);
      if (a > 0) dcLog('dlvc', ['تحصيل عند الباب', 'Door collection'], j, a, '', '');
      say(T('الطلب ' + jobTitle(j) + ' اتسلّم' + (a > 0 ? ' واتحصّل ' + M(a) + ' ج.م' : '') + (ch === 'credit' && rest > 0 ? ' — الباقي ' + M(rest) + ' آجل على العميل' : '') + (ch === 'waive' && rest > 0 ? ' — اتعفى ' + M(rest) : '') + '.', 'Order ' + jobTitle(j) + ' delivered' + (a > 0 ? ', ' + M(a) + ' EGP collected' : '') + '.'), 'ok', true);
    }
    sched();
  }
  function dcSubmit(f) {
    var v = ldGet(), j = DC && v.jobs.filter(function (x) { return x.id === DC.id; })[0]; if (!j) { DC = null; sched(); return; }
    var full = r2(j.collect), raw = nd(String(f.querySelector('[name=amt]').value || '')).replace(',', '.').trim(), a = raw === '' ? NaN : Number(raw);
    function bad(m) { DC.amt = f.querySelector('[name=amt]').value; DC.err = m; sched(); }
    if (!isFinite(a) || a < 0) return bad(T('اكتب المبلغ اللي اتحصّل (0 لو ما اتحصّلش حاجة).', 'Type the amount collected (0 if nothing was collected).'));
    if (a > full + 0.004) return bad(T('المبلغ أكبر من المطلوب (' + M(full) + ').', 'More than is due (' + M(full) + ').'));
    a = r2(a); var rest = r2(full - a);
    if (rest < 0.005) { dcCommit(j.id, a, '', null); return; }
    if (!DC.ch) return bad(T('اختار إيه اللي يحصل في الباقي ' + M(rest) + '.', 'Choose what happens to the remaining ' + M(rest) + '.'));
    if (DC.ch === 'keep') { dcCommit(j.id, a, 'keep', null); return; }
    var cr = DC.ch === 'credit', id = j.id, ch = DC.ch; DC.amt = f.querySelector('[name=amt]').value;
    if (!w.novaSaleApproval) return bad(T('خدمة الاعتماد مش متاحة.', 'Approval is not available.'));
    /* R165 2: NEW credit against a customer with no recorded limit (counts as zero) — or above what is available — is locked; only a logged exception approval opens it */
    var xc = null, xmsg = ''; if (cr) { var sl0 = saleOf(j.invoiceNo); var cc = custCredit(sl0, j); if (cc.cid && cc.L) { var avl = cc.avail == null ? 0 : cc.avail; if (cc.lim == null) { xc = cc; xmsg = T(NOLIM, 'No limit recorded — new credit is locked until a limit is recorded or a logged exception is approved'); } else if (r2(rest) > avl + 0.004) { xc = cc; xmsg = T('الآجل الجديد ' + M(rest) + ' أكبر من المتاح ' + M(Math.max(0, avl)) + ' (الحد ' + M(cc.lim) + ' − الرصيد ' + M(cc.bal) + ') — مقفول لحد اعتماد استثناء متسجّل', 'New credit ' + M(rest) + ' is above the available ' + M(Math.max(0, avl)) + ' — locked until a logged exception is approved'); } } }
    w.novaSaleApproval.request({ title: xc ? T('اعتماد استثناء: حد الائتمان', 'Exception approval: credit limit') : cr ? T('اعتماد: الباقي آجل على العميل', 'Approval: the rest goes on credit') : T('اعتماد المالك: إعفاء من الباقي', 'Owner approval: waive the rest'), message: (xc ? '⚠ ' + xmsg + '.\n' : '') + T('الطلب ' + j.invoiceNo + ' — ' + (j.customer || '') + ': اتحصّل ' + M(a) + ' والباقي ' + M(rest) + (cr ? ' هيتسجّل دين على حساب العميل.' : ' هيتعفى ومش هيتحصّل.') + '\nمحتاج اعتماد صاحب أو مدير غير الكاشير الحالي + سبب مكتوب.', 'Order ' + j.invoiceNo + ': ' + M(a) + ' collected, ' + M(rest) + (cr ? ' will be debited to the customer account.' : ' will be waived and never collected.') + '\nNeeds an owner / manager other than the current cashier + a written reason.'), strict: true }).then(function (ap) {
      if (!DC || DC.id !== id) return;
      if (!ap) { DC.err = xc ? xmsg + '.' : T('ما اتنفّذش: محتاج اعتماد وسبب.', 'Not done: needs an approval and a reason.'); sched(); return; }
      if (xc) { var kx = K(); if (kx && kx.record) { if (kx.KIND && !kx.KIND.clx) kx.KIND.clx = ['استثناء حد ائتمان على آجل توصيل', 'Credit-limit exception on delivery credit']; kx.record(['clx', { r: '#' + j.invoiceNo + ' — ' + (j.customer || '') + ' — ' + (xc.lim == null ? 'الحد مش متسجّل' : 'الحد ' + M(xc.lim)) + '، الرصيد ' + M(xc.bal) + '، المتاح ' + M(Math.max(0, xc.avail || 0)), a: rest, by: exec(), ap: ap.approvedBy, note: String(ap.note || '') }, Date.now()]); } }
      if (ch === 'waive' && !ap.unverified && ap.role && ap.role !== 'owner') { DC.err = T('الإعفاء باعتماد صاحب الصيدلية بس.', 'A waiver needs the pharmacy owner\'s approval.'); sched(); return; }
      dcCommit(id, a, ch, ap);
    });
  }
  d.addEventListener('input', function (e) { var i = e.target; if (!i || !DC || !i.closest || !i.closest('.nx-dc') || i.name !== 'amt') return; DC.amt = i.value; DC.err = ''; dockLive(); }, true);
  d.addEventListener('submit', function (e) { var f = e.target && e.target.closest && e.target.closest('.nx-dc'); if (!f) return; e.preventDefault(); e.stopPropagation(); dcSubmit(f); }, true);
  CSSX += '.dlv-job .nx-dc{display:flex;flex-direction:column;gap:8px;min-width:240px}.dlv-job .nx-dc label{display:flex;flex-direction:column;gap:4px;font:700 13px Cairo,sans-serif;color:#3a4550}.dlv-job .nx-dc input{min-height:44px;box-sizing:border-box;border:1px solid #cfd6de;border-radius:10px;padding:6px 10px;font:700 16px Cairo,sans-serif;text-align:left}.dlv-job .nx-dc-rest{display:flex;flex-direction:column;gap:6px}.dlv-job .nx-dc-rest[hidden]{display:none}.dlv-job .nx-dc-rest p{margin:0;font:600 13px Cairo,sans-serif;color:#3a4550}.dlv-job .nx-dc-rest .dlv-btn{min-height:44px;white-space:normal;text-align:center}.dlv-job .nx-dc-rest .dlv-btn.on{border-color:#0b6ea8;background:#e8f1f8;color:#0b6ea8}.dlv-job .nx-dc-err{margin:0;min-height:0;color:#c0392b;font:600 13px Cairo,sans-serif}.dlv-job .nx-dc-err:empty{display:none}.dlv-job .nx-dc .dlv-row{display:flex;gap:8px}';
  /* R76 (Nova #10): ONE list behind the counters, the chips and the cards — the server board orders + the orders kept on this device; «late» has one rule everywhere (not delivered and waiting / out for more than 45 minutes) */
  var LATE_MIN = 45;
  function itemsOf(j) { /* what is in the box: from the order itself, else from the invoice of the same number on this device */
    var ls = Array.isArray(j.items) ? j.items : null;
    if (!ls) { try { var all = w.novaSales.list(); for (var i = all.length - 1; i >= 0; i--) if (String(all[i].number) === String(j.invoiceNo)) { ls = (all[i].lines || []).map(function (l) { return { n: l.name, q: l.qty || l.quantity || 1, u: !!(l.unreg || unregProd(l.id || l.productId, l.name)) }; }); break; } } catch (e) { ls = null; } }
    if (!ls || !ls.length) return ''; var sh = ls.slice(0, 3).map(function (x) { return String(x.n || '').replace(/\s*\(.*$/, '').replace(/[A-Za-z][A-Za-z0-9 .\/&-]{3,}$/, '').trim().slice(0, 30) + ' ×' + (x.q || 1) + (x.u || unregProd(null, x.n) ? ' ' + T('[صنف غير مسجّل]', '[unregistered item]') : ''); });
    return sh.join('، ') + (ls.length > 3 ? T(' و' + (ls.length - 3) + ' أصناف تانية', ' +' + (ls.length - 3) + ' more') : '');
  }
  /* R77 (Nova #1): «needs to come back» is ONE rule for the tile AND the chip AND the cards: a failed order, or one with a part collected / a return recorded */
  function needRet(j) { return j.status === 'failed' || (j.status !== 'delivered' && j.status !== 'cancelled' && ((Number(j.got) > 0 && Number(j.collect) > 0) || Number(j.retN) > 0)); }
  function lateLocal(j) { return (j.status === 'waiting' || j.status === 'out') && Date.now() - (j.outAt || j.at || Date.now()) > LATE_MIN * 60000; }
  var LATE_SPL = null; /* R177 2: {t: late created today, o: late from before today} — always written, zero too */
  var STG = { preparing: 0, waiting: 1, out: 2, failed: 2, delivered: 3, cancelled: 4, returned: 4 };
  function ordCmp(a, c) { var ra = STG[a.status] == null ? 1 : STG[a.status], rc = STG[c.status] == null ? 1 : STG[c.status]; if (ra !== rc) return ra - rc; var ma = Number(a.collect) > 0 ? 1 : 0, mc = Number(c.collect) > 0 ? 1 : 0; if (ma !== mc && ra < 3) return mc - ma; /* R176 4: money-first is for the OPEN stages only */ var ka = ra === 3 ? (a.doneAt || a.at || 0) : ra === 4 ? (a.cancelAt || a.doneAt || a.at || 0) : (a.at || 0), kc = rc === 3 ? (c.doneAt || c.at || 0) : rc === 4 ? (c.cancelAt || c.doneAt || c.at || 0) : (c.at || 0); return kc - ka || (c.at || 0) - (a.at || 0); }
  function dlvAll(b, locals) {
    var t0 = new Date(); t0.setHours(0, 0, 0, 0); t0 = t0.getTime(); var now = b && b.now ? b.now : Date.now() / 1000, out = [], LL = {}; ldGet().jobs.forEach(function (x) { if (x.srv) LL[x.id] = x.status; });
    ((b && b.jobs) || []).forEach(function (j) { var st = LL['srv-' + j.id] === 'delivered' ? 'delivered' : LL['srv-' + j.id] === 'cancelled' ? 'cancelled' : j.status === 'preparing' ? 'prep' : j.status === 'assigned' ? 'out' : j.status, late = j.late !== undefined ? !!j.late : ['ready', 'assigned', 'out'].indexOf(j.status) >= 0 && now - (j.readyAt || j.createdAt || now) > LATE_MIN * 60; out.push({ st: st, today: (j.createdAt || 0) * 1000 >= t0, doneToday: (j.doneAt || 0) * 1000 >= t0, late: late, lateOld: late && (j.createdAt || 0) * 1000 < t0, ret: st === 'failed' }); });
    locals.forEach(function (j) { var st = j.status === 'waiting' ? 'ready' : j.status === 'preparing' ? 'prep' : j.status; out.push({ st: st, today: (j.at || 0) >= t0, doneToday: (j.doneAt || j.at || 0) >= t0, late: lateLocal(j), lateOld: lateLocal(j) && (j.at || 0) < t0, ret: needRet(j) }); });
    return out;
  }

  /* ---------- R169 6 + 9: the card's time line, contact + customer standing, the door exposure (ready + with the driver) ---------- */
  function dayTime(ms) { if (!ms) return ''; var x = new Date(ms), n = new Date(); return (x.getFullYear() === n.getFullYear() && x.getMonth() === n.getMonth() && x.getDate() === n.getDate() ? T('النهارده ', 'Today ') : String(x.getDate()).padStart(2, '0') + '/' + String(x.getMonth() + 1).padStart(2, '0') + ' ') + hhmm(ms); } /* R176 3: a time that is not today carries its date; today says «النهارده» */
  function dayLbl(ms) { var x = new Date(ms), n = new Date(); return x.getFullYear() === n.getFullYear() && x.getMonth() === n.getMonth() && x.getDate() === n.getDate() ? T('النهارده', 'Today') : String(x.getDate()).padStart(2, '0') + '/' + String(x.getMonth() + 1).padStart(2, '0'); }
  function hhmm(ms) { return ms ? new Date(ms).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : ''; }
  function clockMin(a, b) { var d0 = Math.floor(b / 60000) - Math.floor(a / 60000); return d0 > 0 ? d0 : 0; } /* R175 3: the duration is the difference of the two clock times the card shows (00:47 → 00:48 = 1 د) — never «0 د» for a real gap */
  function ageShort(m) { m = Math.max(0, Math.round(m)); if (m < 1) return T('أقل من دقيقة', 'under a minute'); if (m < 60) return m + T(' د', ' min'); if (m < 1440) return Math.floor(m / 60) + T(' س', ' h') + (m % 60 ? ' ' + (m % 60) + T(' د', ' min') : ''); var dd = Math.floor(m / 1440), hh = Math.floor((m % 1440) / 60); return dd + T(' يوم', dd === 1 ? ' day' : ' days') + (hh ? ' ' + hh + T(' س', ' h') : ''); } /* R190 9: ONE short age — «45 د», «2 س 10 د», «8 يوم» (never «192 س 4 د») */
  function minsTxt(m) { m = Math.max(0, Math.round(m)); if (m === 0) return T('أقل من دقيقة', 'under a minute'); return m < 60 ? m + T(' د', ' min') : Math.floor(m / 60) + T(' س ', ' h ') + (m % 60) + T(' د', ' min'); }
  function tlSteps(j) {
    var st = j.status, o = [['c', T('اتعمل', 'Created'), j.at || 0]];
    o.push(['p', T('بيتجهز', 'Preparing'), j.prepAt || 0]); /* R170 8: the step is always on the line (— when the order went straight to ready) */
    o.push(['r', T('جاهز', 'Ready'), st === 'preparing' ? 0 : (j.readyAt || j.at || 0)]);
    if (st === 'cancelled') { o.push(['x', T('ملغي', 'Cancelled'), j.cancelAt || j.doneAt || 0]); return o; }
    o.push(['o', T('مع الطيار', 'With the driver'), j.outAt || 0]); o.push(['d', T('اتسلّم', 'Delivered'), st === 'delivered' ? (j.doneAt || 0) : 0]);
    return o;
  }
  function tlHtml(j) { return spc(tlHtml0.apply(this, arguments)); }
  function tlHtml0(j) {
    var cur = { waiting: 'r', preparing: 'p', out: 'o', delivered: 'd', cancelled: 'x', failed: 'o' }[j.status] || 'r';
    return '<ol class="nx-tl" data-nx-tl="1" aria-label="' + E(T('خط حالة الطلب بالأوقات', 'Order status line with times')) + '">' + tlSteps(j).map(function (x) { return '<li class="' + (x[2] ? 'on' : '') + (x[0] === cur ? ' cur' : '') + (x[0] === cur && x[2] && hhmm(x[2]) === hhmm(j.at) && dayLbl(x[2]) === dayLbl(j.at) ? ' same' : '') + '"' + (x[2] ? '' : ' title="' + E(T('الخطوة دي ما اتسجّلش لها وقت', 'No time was recorded for this step')) + '"') + '>' + (x[2] ? '<b>' + x[1] + '</b><time dir="ltr"><i>' + dayLbl(x[2]) + '</i> ' + hhmm(x[2]) + '</time>' : '<b class="nx-stu">' + x[1] + '\u00a0—</b>') + '</li>'; }) /* R178 3: a step with no time is ONE text node «اتسلّم⏎—» — the dash can never be separated from its step by a text extractor */.join('') + '</ol>';
  }
  function elHtml(j) { /* created at · elapsed · expected (the 45-minute rule the «late» flag already uses) */
    if (!j.at) return ''; var st = j.status, open = st === 'waiting' || st === 'preparing' || st === 'out', el = (Date.now() - j.at) / 60000, ex = LATE_MIN - el;
    if (open) return '<div class="nx-el' + (ex < 0 ? ' bad' : '') + '" data-nx-el="1" title="' + E(T('عمر الطلب ' + ageShort(el) + (ex < 0 ? ' — عدّى المتوقع بـ ' + ageShort(-ex) : ' — المتوقع يتسلّم خلال ' + ageShort(ex)) + ' (المدة المتوقعة ' + LATE_MIN + ' د)', 'Order age ' + ageShort(el) + (ex < 0 ? ' — ' + ageShort(-ex) + ' past the target' : ' — expected within ' + ageShort(ex)) + ' (target ' + LATE_MIN + ' min)')) + '">' + (lateLocal(j) ? T('اتعمل ' + dayTime(j.at), 'Created ' + dayTime(j.at)) : T('اتعمل ' + dayTime(j.at) + ' · عمره ' + ageShort(el), 'Created ' + dayTime(j.at) + ' · age ' + ageShort(el))) + '</div>'; /* R193 4: the age / lateness is said ONCE — a late card has the «متأخر» capsule (and the edge colour), so its time line only says when it was created; an on-time card says its age. The long sentence lives in the tooltip */
    if (st === 'delivered' && j.doneAt) return '<div class="nx-el" data-nx-el="1">' + T('اتعمل ' + dayTime(j.at) + ' · اتسلّم ' + dayTime(j.doneAt) + ' · بعد ' + minsTxt(clockMin(j.at, j.doneAt)), 'Created ' + dayTime(j.at) + ' · delivered ' + dayTime(j.doneAt) + ' · after ' + minsTxt(clockMin(j.at, j.doneAt))) + '</div>';
    return '';
  }
  function cxInfo(j) { /* the customer's points and debt, read from the same places as the sale screen (the invoices + the credit ledger) */
    try {
      var sale = saleOf(j.invoiceNo), cid = custIdOf(sale, j); if (!cid) return null;
      var c = ((w.NOVA_DEMO && w.NOVA_DEMO.customers) || []).filter(function (x) { return String(x.id) === String(cid); })[0]; if (!c) return null;
      var h = w.novaCustMemory ? w.novaCustMemory(c) : null, L = ledgerOf(), bal = 0; try { bal = L ? Number(L.balance(String(cid))) || 0 : 0; } catch (e1) { bal = 0; } try { var seenM = {}; ldGet().jobs.forEach(function (x) { if (x.status !== 'cancelled') return; var s2 = saleOf(x.invoiceNo); if (String(custIdOf(s2, x)) !== String(cid)) return; orderCharges(s2, x).list.forEach(function (m) { if (!seenM[m.id]) { seenM[m.id] = 1; bal -= Number(m.amount) || 0; } }); }); } catch (e2) { /* kept */ } /* R177 1: a cancelled order's credit still sitting in the ledger is not the customer's debt */
      return { pts: h ? h.points : 0, debt: bal > 0.004 ? r2(bal) : 0 };
    } catch (e) { return null; }
  }
  function cxSig(j) { var c = cxInfo(j); return c ? c.pts + '/' + c.debt : '-'; }
  function debtLbl(j, debt) { /* R175 12 + R177 1: the customer's debt is named for what it is — a CANCELLED order is never part of it («مش من الطلب ده — الطلب ملغي»); a live order names only its own live credit */
    if (!(debt > 0.004)) return lb(T('مديونية', 'Debt')) + '<b dir="ltr">' + M(debt) + '</b>';
    var own = 0; try { var q = eqOf(j, saleOf(j.invoiceNo)); own = j.status === 'cancelled' ? 0 : r2((q.credit || 0) + (q.tc || 0)); } catch (e) { own = 0; }
    if (j.status === 'cancelled') return lb(T('مديونية العميل', 'Customer debt')) + '<b dir="ltr">' + M(debt) + '</b> <small>' + T('(مش من الطلب ده — الطلب ملغي)', '(not from this order — it is cancelled)') + '</small>';
    if (own <= 0.004) return lb(T('مديونية سابقة', 'Previous debt')) + '<b dir="ltr">' + M(debt) + '</b> <small>' + T('(مش من الطلب ده)', '(not from this order)') + '</small>';
    if (debt > own + 0.004) return lb(T('مديونية العميل', 'Customer debt')) + '<b dir="ltr">' + M(debt) + '</b> <small>' + T('(منها ' + M(own) + ' من الطلب ده)', '(' + M(own) + ' of it from this order)') + '</small>';
    return lb(T('مديونية العميل', 'Customer debt')) + '<b dir="ltr">' + M(debt) + '</b> <small>' + T('(من الطلب ده)', '(from this order)') + '</small>';
  }
  function cxHtml(j) { return spc(cxHtml0.apply(this, arguments)); }
  function cxHtml0(j) {
    var c = cxInfo(j), ph = String(j.phone || '').replace(/[^\d+]/g, ''), h = '';
    if (ph) h += '<a class="dlv-btn nx-call" href="tel:' + E(ph) + '" data-nx-call="1" aria-label="' + E(T('اتصل بالعميل', 'Call the customer')) + '">☎ ' + T('اتصال', 'Call') + '</a><button type="button" class="dlv-btn nx-wa" data-nx-wa="' + E(j.id) + '">' + T('واتساب', 'WhatsApp') + '</button>';
    h += c ? '<span class="nx-cxp" data-nx-pts="1">' + lb(T('نقاط', 'Points')) + '<b dir="ltr">' + c.pts + '</b></span>' + (c.debt > 0.004 ? '<span class="nx-cxd bad" data-nx-debt="1" title="' + E(T('مديونية العميل على حسابه دلوقتي', "The customer's balance on his account now")) + '">' + debtLbl(j, c.debt) + '</span>' : '') /* R176 11: a zero debt is not shown */ : '<span class="nx-cxp m" data-nx-pts="0">' + T('عميل مش متسجّل — مفيش نقاط ولا مديونية', 'Not a registered customer — no points or debt') + '</span>';
    return '<div class="nx-cx" role="group" aria-label="' + E(T('اتصال ونقاط ومديونية العميل', 'Contact, points and debt')) + '">' + h + '</div>';
  }
  var EXN = { out: 0, wait: 0, prep: 0, outN: 0, waitN: 0, prepN: 0 };
  function exposure(b) { /* money still to be taken at the door: with the driver / waiting (ready or preparing) — from the same orders the cards show; R174 1: also HOW MANY orders carry that money (a ready order that is already paid adds nothing and is not counted) */
    var o = { out: 0, wait: 0, prep: 0, outN: 0, waitN: 0, prepN: 0 }, v = ldGet(), LLm = {}, onSrv = {}; v.jobs.forEach(function (x) { if (x.srv) LLm[x.id] = x; });
    var add = function (k, c) { o[k] += c; if (c > 0.004) o[k + 'N']++; };
    ((b && b.jobs) || []).forEach(function (sj) { onSrv[String(sj.invoiceNo)] = 1; var m = LLm['srv-' + sj.id]; if (m && (m.status === 'delivered' || m.status === 'cancelled')) return; var c = m ? Number(m.collect) || 0 : (sj.status === 'delivered' ? 0 : (Number(sj.collect) || 0) / 100); if (sj.status === 'out' || sj.status === 'assigned') add('out', c); else if (sj.status === 'ready') add('wait', c); else if (sj.status === 'preparing') add('prep', c); });
    v.jobs.forEach(function (j) { if (j.srv || onSrv[String(j.invoiceNo)]) return; var c = Number(j.collect) || 0; if (j.status === 'out') add('out', c); else if (j.status === 'waiting') add('wait', c); else if (j.status === 'preparing') add('prep', c); });
    return { out: r2(o.out), wait: r2(o.wait), prep: r2(o.prep), outN: o.outN, waitN: o.waitN, prepN: o.prepN };
  }
  function ordN(n) { return n === 1 ? T('من طلب واحد', 'from 1 order') : n === 2 ? T('من طلبين', 'from 2 orders') : T('من ' + n + ' طلبات', 'from ' + n + ' orders'); } /* R174 1: the number next to «يتحصّل» says how many orders it comes from */
  CSSX += '.nx-tl{display:flex;flex-wrap:wrap;gap:4px 14px;margin:6px 0 2px;padding:0;list-style:none}.nx-tl li{display:flex;flex-direction:column;font:600 12.5px Cairo,sans-serif;color:#6a7683}.nx-tl li b{font-weight:700}.nx-tl li b.nx-stu{white-space:pre-line;color:#3a4654}.nx-tl li b.nx-stu::first-line{color:inherit}.nx-tl li.on{color:#1b2430}.nx-tl li.cur b{color:#0b6ea8}.nx-tl li.cur::after{content:"";height:3px;border-radius:2px;background:#0b6ea8;margin-top:2px}.nx-el{font:600 13px Cairo,sans-serif;color:#3a4550;margin-top:2px}.nx-el.bad{color:#9a1c1c}.nx-cx{display:flex;flex-wrap:wrap;align-items:center;gap:6px 10px;margin-top:6px}.nx-cx .dlv-btn{min-height:44px;display:inline-flex;align-items:center;text-decoration:none}.nx-cxp,.nx-cxd{font:600 13px Cairo,sans-serif;color:#3a4550}.nx-cxd.bad,.nx-cxd.bad b{color:#9a1c1c}.nx-cxp.m{color:#566270}#novaDlvView .nx-ex{display:block;margin:4px 0 0;font:700 13px Cairo,sans-serif;color:#0b4f7a}#novaDlvView .dlv-kpi .nx-kw{display:block;font:700 12px Cairo,sans-serif;color:#8a5300}#novaDlvView.nx-dlv-blind .nx-kw,#novaDlvView.nx-dlv-blind .nx-ex{display:none!important}';

  /* R170 1: the order card shows everything on its face — name / status, mobile, address, items, call + WhatsApp + points + debt — with no clipped row and no dead block: three columns (who · money line + time line · amount + actions), the height follows the content */
  CSSX += 'html body #novaDlvView .dlv-main .dlv-job[hidden][hidden][hidden][data-nx-lj]{display:none!important} /* R171 1: the card the search rules out really leaves the list (the R170 grid rule had un-hidden it) */';
  CSSX += '@media (min-width:1101px){html body #novaDlvView:not(.nx-dlv-blind) .dlv-main .dlv-job[data-nx-lj]:not([hidden]){display:grid!important;grid-template-columns:minmax(0,1fr) minmax(330px,1.05fr) 270px!important;grid-template-rows:auto auto!important;grid-template-areas:"main eq money" "main tl acts"!important;height:auto!important;min-height:0!important;overflow:visible!important;align-items:start!important;column-gap:16px!important;row-gap:6px!important;padding:12px 14px!important}'
    + 'html body #novaDlvView:not(.nx-dlv-blind) .dlv-main .dlv-job[data-nx-lj] .dlv-job-main{grid-area:main!important;height:auto!important;overflow:visible!important;min-height:0!important}'
    + 'html body #novaDlvView:not(.nx-dlv-blind) .dlv-main .dlv-job[data-nx-lj] .dlv-job-meta{flex-wrap:wrap!important;overflow:visible!important}html body #novaDlvView:not(.nx-dlv-blind) .dlv-main .dlv-job[data-nx-lj] .dlv-job-meta>span:last-child:not([dir]){white-space:normal!important;overflow:visible!important}'
    + 'html body #novaDlvView:not(.nx-dlv-blind) .dlv-main .dlv-job[data-nx-lj] .dlv-job-items{white-space:normal!important;overflow:visible!important;max-height:none!important;height:auto!important}'
    + 'html body #novaDlvView:not(.nx-dlv-blind) .dlv-main .dlv-job[data-nx-lj]>.nx-eq{grid-area:eq!important}html body #novaDlvView:not(.nx-dlv-blind) .dlv-main .dlv-job[data-nx-lj]>.nx-ltl{grid-area:tl;min-width:0}'
    + 'html body #novaDlvView:not(.nx-dlv-blind) .dlv-main .dlv-job[data-nx-lj] .dlv-job-money{grid-area:money!important;overflow:visible!important}'
    + 'html body #novaDlvView:not(.nx-dlv-blind) .dlv-main .dlv-job[data-nx-lj] .dlv-job-acts{grid-area:acts!important;display:grid!important;grid-template-columns:1fr 1fr;gap:6px;align-self:start!important;justify-self:stretch;min-height:0!important;flex-wrap:wrap}'
    + 'html body #novaDlvView:not(.nx-dlv-blind) .dlv-main .dlv-job[data-nx-lj] .dlv-job-acts>*{min-width:0;margin:0!important;white-space:nowrap}html body #novaDlvView:not(.nx-dlv-blind) .dlv-main .dlv-job[data-nx-lj] .dlv-job-acts .dlv-sel{max-width:none!important;width:100%}}'
    + '@media (min-width:1101px) and (max-width:1500px){html body #novaDlvView:not(.nx-dlv-blind) .dlv-main .dlv-job[data-nx-lj]{grid-template-columns:minmax(0,1fr) minmax(280px,1fr) 250px!important}html body #novaDlvView:not(.nx-dlv-blind) .dlv-main .dlv-job[data-nx-lj] .dlv-job-acts .dlv-btn{padding-inline:8px}}'
    + '@media (max-width:1100px){html body #novaDlvView:not(.nx-dlv-blind) .dlv-main .dlv-job[data-nx-lj]{display:grid!important;grid-template-columns:minmax(0,1fr)!important;grid-template-rows:none!important;grid-template-areas:"main" "money" "eq" "tl" "acts"!important;height:auto!important;min-height:0!important;overflow:visible!important}html body #novaDlvView .dlv-main .dlv-job[data-nx-lj] .dlv-job-main{height:auto!important;overflow:visible!important}html body #novaDlvView .dlv-main .dlv-job[data-nx-lj]>.nx-ltl{grid-area:tl}}'
    + '.nx-ltl{display:flex;flex-direction:column;gap:2px}.nx-ltl .nx-tl{margin:2px 0 0}.nx-ltl .nx-el{margin:0}html body #novaDlvView .dlv-job-main .nx-cx{margin-top:4px}html body #novaDlvView .dlv-job-main .dlv-job-meta{margin-bottom:2px}';
  function dlvFilterOk(f, j) { var t0 = new Date(); t0.setHours(0, 0, 0, 0); return f === 'all' || (f === 'open' ? (j.status !== 'delivered' && j.status !== 'cancelled' && j.status !== 'returned') : f === 'failed' ? needRet(j) : f === 'today' ? (j.at || 0) >= t0.getTime() : f === 'late' ? lateLocal(j) : f === 'ready' ? j.status === 'waiting' : f === 'out' ? j.status === 'out' : f === j.status); }
  function ldPaint() {
    var v = $('novaDlvView'); if (!v || v.hidden) { railTop = 0; lastRail = null; mainTop = 0; lastMain = null; return; }
    if (!v.__nxObs) { v.__nxObs = 1; new MutationObserver(function () { dlvSync(); }).observe(v, { childList: true }); } /* the page redraws itself: decorate again at once */
    var L = ldGet(), b = srvBoard(), onSrv = {}; ((b && b.jobs) || []).forEach(function (j) { onSrv[String(j.invoiceNo)] = 1; });
    var jobs = L.jobs.filter(function (j) { return !onSrv[String(j.invoiceNo)] || (j.status === 'delivered' && !j.srv); }).sort(ordCmp); /* R175 10+11: ONE ordering rule everywhere — stage (بيتجهز ← جاهز ← مع الطيار ← اتسلّم ← ملغي), then the orders with money to collect, then the newest */
    var bl = K() ? K().blind() : true;
    /* R38 9: the «server unreachable» banner tells the truth — delivery keeps working on this device, sync is only pending */
    var bn = v.querySelector('.dlv-main > .dlv-empty:not(.dlv-login)');
    if (bn && /مش شغال|unreachable/.test(bn.textContent) && !bn.hasAttribute('data-nx-ban')) {
      var pend = 0; try { pend = (w.novaDelivery.outbox() || []).length; } catch (e3) {}
      var loc = jobs.length, bb = bn.querySelector('b'), sp = bn.querySelector('span');
      bn.setAttribute('data-nx-ban', '1'); if (bb) bb.textContent = T('السيرفر مش متاح دلوقتي — التوصيل شغال عادي على الجهاز', 'Server not reachable — delivery keeps working on this device');
      if (!sp) { sp = d.createElement('span'); if (bb) bb.insertAdjacentElement('afterend', sp); else bn.appendChild(sp); }
      sp.textContent = isPrev() ? T('الطلبات والطيارين محفوظين على الجهاز (طلبات على الجهاز: ' + loc + ' — كل الأيام) — معاينة: مش هتتبعت للسيرفر الحقيقي' + (pend ? ' — مستنية مزامنة: ' + pend : '') + '.', 'Orders and drivers are kept on this device (on device: ' + loc + ') — preview: they are not sent to the real server' + (pend ? ' — waiting to sync: ' + pend : '') + '.') : T('الطلبات والطيارين محفوظين هنا' + (loc ? ' (طلبات على الجهاز: ' + loc + ' — كل الأيام)' : '') + ' وهتتبعت للسيرفر لما يرجع' + (pend ? ' — مستنية مزامنة: ' + pend : '') + '.', 'Orders and drivers are kept here' + (loc ? ' (on device: ' + loc + ')' : '') + ' and are sent when the server is back' + (pend ? ' — waiting to sync: ' + pend : '') + '.');
    }
    /* R38 1: the server-board cards also show how the customer already paid, and «paid» reads as «to collect 0» */
    v.querySelectorAll('.dlv-list .dlv-job:not([data-nx-lj])').forEach(function (a) {
      if (!a.querySelector('.dlv-job-items')) { var no0 = ((a.querySelector('.dlv-job-meta [dir=ltr]') || {}).textContent || '').replace('#', '').trim(), it0 = itemsOf({ invoiceNo: no0 }), mn = a.querySelector('.dlv-job-main'); if (it0 && mn) { var di = d.createElement('div'); di.className = 'dlv-job-items'; di.textContent = T('الأصناف: ', 'Items: ') + it0; mn.appendChild(di); } if (mn && !mn.querySelector('.nx-why')) { var dw = d.createElement('div'); dw.className = 'nx-why'; dw.textContent = T('الاسم والعنوان والأصناف والمبلغ بتظهر بعد زرار «افتح العهدة والتحصيل» (فوق) — أو اضغط على الكارت', 'Name, address, items and amount show after «Unlock custody and collection» (above) — or press the card'); mn.appendChild(dw); } }
      if (a.hasAttribute('data-nx-pm')) return; a.setAttribute('data-nx-pm', '1');
      var no = ((a.querySelector('.dlv-job-meta [dir=ltr]') || {}).textContent || '').replace('#', '').trim(), sl = null, mb = a.querySelector('.dlv-job-money');
      try { var ls = w.novaSales.list(); for (var i = ls.length - 1; i >= 0; i--) if (String(ls[i].number) === no) { sl = ls[i]; break; } } catch (e4) {}
      if (!mb) return; var sj0 = ((b && b.jobs) || []).filter(function (x) { return String(x.invoiceNo) === no; })[0], sm = mb.querySelector('small');
      { var sfee = feeOf({}, sl); if (sfee > 0 && !mb.querySelector('.nx-mfee')) mb.insertAdjacentHTML('beforeend', feeHtml(sfee)); } /* R183 2: a server-board order whose sale is on this device shows its delivery fee too */
      if (sm && /مدفوعة|Prepaid|مدفوع — يتحصّل 0|مدفوع — مفيش تحصيل|آجل .* — مفيش تحصيل/.test(sm.textContent)) { var zi2 = sj0 ? zsInfo(srvJob(sj0), sl) : { cls: 'nx-zs', txt: T('✓ مدفوع — مفيش تحصيل', '✓ Paid — nothing to collect') }; sm.textContent = zi2.txt; sm.className = zi2.cls; }
      { var sms = [].filter.call(mb.children, function (k) { return k.tagName === 'SMALL' && !k.classList.contains('nx-mfee'); }); if (sms.length > 1) { sms[0].textContent = sms[0].textContent.trim() + ' · ' + sms[1].textContent.trim(); sms[1].remove(); } } /* R183: the server card's «X د» age joins the status line («يتحصّل · 23 د») — two smalls in the one status cell overlapped */
      if (sj0 && !a.querySelector('.nx-eq')) { var ac0 = a.querySelector('.dlv-job-acts'); if (ac0) ac0.insertAdjacentHTML('beforebegin', eqHtml(srvJob(sj0), sl)); }
    });
    /* R41 6: the server-board orders get the SAME «اتحصّل كام؟» form, kept on this device and marked «مستنية مزامنة» until the server takes it (the cashier side of the board has no deliver button of its own) */
    ((b && b.jobs) || []).forEach(function (sj) {
      var card = null; [].forEach.call(v.querySelectorAll('.dlv-list .dlv-job:not([data-nx-lj])'), function (a) { if (!card && ((a.querySelector('.dlv-job-meta [dir=ltr]') || {}).textContent || '').replace('#', '').trim() === String(sj.invoiceNo)) card = a; });
      if (!card) return; var mid = 'srv-' + sj.id, m = L.jobs.filter(function (x) { return x.id === mid; })[0], open = DC && DC.id === mid, sk = [sj.status, sj.collect, m ? m.status + '/' + m.collect + '/' + m.got + '/' + (m.adj ? m.adj.length : 0) + '/' + (m.address || '') : '', PIN && PIN.id === mid && lastU() ? 'p' : ''].join('|');
      if (card.getAttribute('data-nx-sk') === sk) return; card.setAttribute('data-nx-sk', sk);
      var acts = card.querySelector('.dlv-job-acts'), mb = card.querySelector('.dlv-job-money'); if (!acts) return;
      var old = acts.querySelector('[data-nx-sdone]'); if (old) old.remove(); var ou0 = acts.querySelector('[data-nx-u155]'); if (ou0) ou0.remove(); var of = acts.querySelector('.nx-dc'); if (of) of.remove();
      var mx = mb && mb.querySelector('.nx-pm.nx-sy'); if (mx) mx.remove(); var oe = card.querySelector('.nx-eq'); if (oe) oe.outerHTML = eqHtml(srvJob(sj), null);
      if (m && mb && (Number(m.got) > 0 || m.status === 'delivered')) {
        var rb = mb.querySelector('b'); if (rb && m.status === 'out') rb.textContent = M(m.collect) + ' ' + T('ج.م', 'EGP');
        mb.insertAdjacentHTML('beforeend', '<small class="nx-pm nx-sy">' + (m.status === 'delivered' ? T('اتسلّم محليًا', 'Delivered here') : T('اتحصّل ' + M(m.got) + ' محليًا', M(m.got) + ' collected here')) + T(' — مستنية مزامنة', ' — waiting to sync') + '</small>');
      }
      /* R159 4: a server order delivered here stays ONE card, in its place: «delivered here», no cancel, an in-place undo (never a second card on top that pushes the list) */
      if (m && m.status === 'delivered') { card.setAttribute('data-nx-ldel', '1'); if (PIN && PIN.id === mid && lastU() && lastU().jobId === mid && !acts.querySelector('[data-nx-u155]')) acts.insertAdjacentHTML('afterbegin', '<button type="button" class="dlv-btn" data-nx-u155="1">↶ ' + T('تراجع التسليم', 'Undo delivery') + '</button>'); } else card.removeAttribute('data-nx-ldel');
      if (m && m.status === 'cancelled') { var stb = card.querySelector('.dlv-job-top .dlv-st'); if (stb) stb.textContent = T('ملغي (محليًا — مستنية المزامنة)', 'Cancelled (here — waiting to sync)'); card.setAttribute('data-st', 'cancelled'); }
      if (sj.status === 'out' && Number(sj.collect) > 0 && !(m && (m.status === 'delivered' || m.status === 'cancelled'))) acts.insertAdjacentHTML('afterbegin', '<button type="button" class="dlv-btn pri" data-nx-sdone="' + E(sj.id) + '">' + T('اتسلّم للعميل وحصّل', 'Delivered — collect') + '</button>');
    });
    /* R40 2: the counters never stay «—» when orders are on the board — live numbers from the same orders (local ones here; the server's own numbers win when it answers) */
    var kp = v.querySelector('.dlv-kpis'), AL = dlvAll(b, jobs), JJ = L.jobs;
    if (kp) {
      var cnt = { 'النهارده': AL.filter(function (x) { return x.today; }).length, 'جاهز': AL.filter(function (x) { return x.st === 'ready'; }).length, 'مع الطيار': AL.filter(function (x) { return x.st === 'out'; }).length, 'اتسلّم': AL.filter(function (x) { return x.st === 'delivered'; }).length, 'متأخر': AL.filter(function (x) { return x.late; }).length, 'محتاج يرجع': AL.filter(function (x) { return x.ret; }).length };
      var EX = exposure(b), dueNow = EX.out, waitNow = EX.wait; EXN = EX; /* R169 9: the same orders the cards show; «waiting» is its own number */
      [].forEach.call(kp.querySelectorAll('.dlv-kpi'), function (k) {
        var lb = String((k.querySelector('small') || {}).textContent || '').trim(), b2 = k.querySelector('b'); if (!b2 || cnt[lb] == null) return;
        var nv = String(cnt[lb]); if (b2.textContent !== nv) b2.textContent = nv; b2.setAttribute('data-nx-k', '1'); if (lb === 'متأخر') { k.classList.toggle('warn', cnt[lb] > 0); var lo = AL.filter(function (x) { return x.lateOld; }).length, ln = cnt[lb] - lo, kl = k.querySelector('.nx-kl'); LATE_SPL = { t: ln, o: lo }; if (true) { if (!kl) { kl = d.createElement('span'); kl.className = 'nx-kl'; k.appendChild(kl); } var klt = T('النهارده ' + ln + ' · قديم قبل النهارده ' + lo, 'Today ' + ln + ' · older than today ' + lo); if (kl.textContent !== klt) kl.textContent = klt; } else if (kl) kl.remove(); } /* R176 8: «late» is split honestly — late today vs old orders from before today; the two always add up to the number */ if (lb === 'محتاج يرجع') k.classList.toggle('bad', cnt[lb] > 0);
        if (lb === 'جاهز') { var kw = k.querySelector('.nx-kw'); if (waitNow > 0 && !(K() ? K().blind('drv') : true)) { if (!kw) { kw = d.createElement('span'); kw.className = 'nx-kw'; k.appendChild(kw); } var kwt = T('منتظر يتحصّل ', 'Waiting — to collect ') + M(waitNow) + ' ' + ordN(EX.waitN); if (kw.textContent !== kwt) kw.textContent = kwt; } else if (kw) kw.remove(); }
        if (lb === 'مع الطيار') { var kc = k.querySelector('.nx-kc'); if (dueNow > 0 && !(K() ? K().blind('drv') : true)) { /* R66: no amount before the delivery approval */ if (!kc) { kc = d.createElement('span'); kc.className = 'nx-kc'; k.appendChild(kc); } var kt = T('يتحصّل ', 'To collect ') + M(dueNow) + ' ' + ordN(EX.outN); if (kc.textContent !== kt) kc.textContent = kt; } else if (kc) kc.remove(); }
      });
      var kn = v.querySelector('.nx-kn'); if (!kn) { kn = d.createElement('small'); kn.className = 'nx-kn'; kn.textContent = T('«النهارده» = اللي اتسجّل النهارده بس · باقي الأرقام (والتبويبات) بتعدّ نفس القايمة من أي يوم · «متأخر» = أكتر من 45 دقيقة (ومقسوم: النهارده / قديم قبل النهارده)', '«Today» = registered today only · the other numbers count orders from any day · «Late» = more than 45 minutes (split: today / older than today)'); kp.insertAdjacentElement('afterend', kn); }
      var exEl = $('nxDlvExp'), exBl = K() ? K().blind('drv') : true; if ((EX.out > 0 || EX.wait > 0 || EX.prep > 0) && !exBl) { if (exEl && exEl.tagName !== 'DIV') { exEl.remove(); exEl = null; } if (!exEl) { exEl = d.createElement('div'); exEl.id = 'nxDlvExp'; exEl.className = 'nx-ex'; kn.insertAdjacentElement('afterend', exEl); } var exT = r2(EX.out + EX.wait + EX.prep), exN = ordN(EX.outN + EX.waitN + EX.prepN), exR = function (a, b, c) { return '<span class="nx-exr"><span>' + a + '</span><b dir="ltr">' + M(b) + '</b></span>'; }, exK = [EX.out, EX.wait, EX.prep, exT, exN, d.documentElement.lang || ''].join('|');
      /* R180 B: the door equation is ONE block — three rows (each label + its number never split) and the total in its own bordered box with its unit and its order count, so no line of the equation breaks in the middle of a term */
      if (exEl.__k !== exK) { exEl.__k = exK; exEl.innerHTML = '<span class="nx-exh">' + T('اللي لسه هيتحصّل عند الباب', 'Still to collect at the door') + '</span>' + exR(T('مع الطيار', 'With the driver'), EX.out) + exR('+ ' + T('جاهز', 'Ready'), EX.wait) + exR('+ ' + T('بيتجهز', 'Preparing'), EX.prep) + '<span class="nx-ext"><span>= ' + T('الإجمالي', 'Total') + '</span><b dir="ltr">' + M(exT) + '</b><span>' + T('ج.م', 'EGP') + '</span><small>(' + exN + ')</small></span>'; exEl.setAttribute('role', 'group'); exEl.setAttribute('aria-label', T('اللي لسه هيتحصّل عند الباب: مع الطيار ' + M(EX.out) + ' + جاهز ' + M(EX.wait) + ' + بيتجهز ' + M(EX.prep) + ' = ' + M(exT) + ' ج.م (' + exN + ')', 'Still to collect at the door: with the driver ' + M(EX.out) + ' + ready ' + M(EX.wait) + ' + preparing ' + M(EX.prep) + ' = ' + M(exT) + ' EGP (' + exN + ')')); [].forEach.call(exEl.children, function (c) { c.setAttribute('aria-hidden', 'true'); }); } } else if (exEl) exEl.remove();
      var chipN = { open: AL.filter(function (x) { return ['prep', 'ready', 'out', 'failed'].indexOf(x.st) >= 0; }).length, preparing: AL.filter(function (x) { return x.st === 'prep'; }).length, ready: AL.filter(function (x) { return x.st === 'ready'; }).length, out: AL.filter(function (x) { return x.st === 'out'; }).length, failed: AL.filter(function (x) { return x.ret; }).length, delivered: AL.filter(function (x) { return x.st === 'delivered'; }).length, today: AL.filter(function (x) { return x.today; }).length, late: AL.filter(function (x) { return x.late; }).length, all: AL.length };
      [].forEach.call(v.querySelectorAll('.dlv-f[data-dlv-filter]'), function (c) { var e = c.querySelector('em'), n = chipN[c.getAttribute('data-dlv-filter')]; if (e && n != null && e.textContent !== String(n)) e.textContent = String(n); });
    }
    /* orders */
    var main = v.querySelector('.dlv-main'), head = main && main.querySelector('.dlv-head'), box = $('nxDlvLoc');
    var curF = ((v.querySelector('.dlv-f.on') || {}).getAttribute && v.querySelector('.dlv-f.on').getAttribute('data-dlv-filter')) || 'open'; if (PIN && PIN.f !== curF) PIN = null;
    var shown = jobs.filter(function (j) { return dlvFilterOk(curF, j) || (PIN && PIN.id === j.id); }), nShown = jobs.filter(function (j) { return dlvFilterOk(curF, j); }).length;
    var ds = allDrivers(), jk = curF + '~' + jobs.map(function (j) { return j.id + j.status + j.driverId + (lateLocal(j) ? 'L' : '') + '/' + (Number(j.collect) || 0) + '/' + (Number(j.got) || 0) + '^' + (j.driverName || '') + '^' + (j.address || '') + '^' + (j.adj ? j.adj.length : 0) + '^' + (j.prepAt || 0) + '/' + (j.readyAt || 0) + '^' + (bl ? '' : cxSig(j)) + '@' + Math.floor(Date.now() / 60000); }).join('|') + '#' + ds.map(function (x) { return x.id + x.name; }).join(',') + (bl ? 'b' : '') + (PIN ? 'P' + PIN.id + (lastU() ? lastU().id : '') : '');
    if (main && head) {
      if (!shown.length) { if (box) box.remove(); }
      else {
        if (!box) { box = d.createElement('section'); box.id = 'nxDlvLoc'; head.insertAdjacentElement('afterend', box); }
        if (box.__k !== jk) {
          box.__k = jk;
          box.innerHTML = '<div class="nx-ld-h">' + T('طلبات على الجهاز', 'Orders on this device') + ' — ' + E(((v.querySelector('.dlv-f.on span') || {}).textContent || '')) + (LATE_SPL && LATE_SPL.t + LATE_SPL.o > 0 ? '<span class="nx-ld-late">' + T('متأخر: النهارده ' + LATE_SPL.t + ' · قديم قبل النهارده ' + LATE_SPL.o, 'Late: today ' + LATE_SPL.t + ' · older than today ' + LATE_SPL.o) + '</span>' : '') + '<small class="nx-ld-r">' + (['all', 'open', 'today', 'late'].indexOf(curF) >= 0 ? '<span class="nx-or1">' + T('الترتيب: بيتجهز ← جاهز ← مع الطيار ← اتسلّم ← ملغي', 'Order: preparing → ready → with the driver → delivered → cancelled') + '</span><span class="nx-or2"><span>' + T('الحالات المفتوحة (بيتجهز / جاهز / مع الطيار): اللي عليه تحصيل الأول ثم الأحدث', 'Open stages: money to collect first, then newest') + '</span><span>' + T('اتسلّم: الأحدث تسليمًا الأول', 'Delivered: latest delivery first') + '</span><span>' + T('ملغي: الأحدث الأول', 'Cancelled: newest first') + '</span></span>' : curF === 'delivered' ? '<span class="nx-or1">' + T('الترتيب: الأحدث تسليمًا الأول', 'Order: latest delivery first') + '</span>' : '<span class="nx-or1">' + T('الترتيب: اللي عليه تحصيل الأول ثم الأحدث', 'Order: money to collect first, then newest') + '</span>') + '</small>' + (curF !== 'late' && LATE_SPL && LATE_SPL.t + LATE_SPL.o > 0 ? '<span class="nx-lgk" role="note"><b>' + T('مفتاح التأخير:', 'Late key:') + '</b><i class="nx-lg1">' + T('أصفر لحد 105 د', 'Amber to 105 min') + '</i><i class="nx-lg2">' + T('أحمر بعدها', 'Red after') + '</i><i class="nx-lg3">' + T('⚠ غامق من يوم', '⚠ Deep: a day+') + '</i></span>' : '') /* R191 4: a quiet key on every list that shows late cards (the full sentence stays in «متأخر») */ + (curF === 'late' ? '<div class="nx-lg" role="note"><b>' + T('متأخر = عدّى 45 دقيقة من إنشاء الطلب. الرقم على الكارت = الزيادة عن الـ45:', 'Late = past 45 minutes since the order was created. The number on a card = the time past the 45:') + '</b><i class="nx-lg1">' + T('أصفر — لحد 105 د من الإنشاء', 'Amber — up to 105 min') + '</i><i class="nx-lg2">' + T('أحمر — بعد 105 د', 'Red — after 105 min') + '</i><i class="nx-lg3">' + T('⚠ أحمر غامق — يوم أو أكتر', '⚠ Deep red — a day or more') + '</i></div>' : '') + '</div>' /* R190 3: the «late» list says exactly what counts as late and what each colour means, in the list itself; R174 7: ONE denominator — the list's own count; the search counter says «N من <the same count>» */ + shown.map(function (j) {
            var acts = '';
            if (j.status === 'waiting') acts = '<select class="dlv-sel" data-nx-lsel="' + E(j.id) + '" aria-label="' + T('تعيين طيار', 'Assign driver') + '"><option value="">' + (ds.length ? T('اختار الطيار…', 'Pick a driver…') : T('مفيش طيارين', 'No drivers')) + '</option>' + ds.map(function (x) { return '<option value="' + E(x.id) + '">' + E(x.name) + '</option>'; }).join('') + '</select><button type="button" class="dlv-btn pri" data-nx-lout="' + E(j.id) + '">' + T('طلّع الطلب', 'Send out') + '</button>'; /* R174 3: a READY order has no «start preparing» — that button asked for a step back */
            else if (j.status === 'preparing') acts = '<button type="button" class="dlv-btn pri" data-nx-lrdy="' + E(j.id) + '">' + T('جاهز للطيار', 'Ready for the driver') + '</button>';
            else if (j.status === 'out') acts = '<button type="button" class="dlv-btn pri" data-nx-ldone="' + E(j.id) + '">' + (Number(j.collect) > 0 ? T('اتسلّم للعميل وحصّل', 'Delivered — collect') : T('اتسلّم للعميل', 'Delivered')) + '</button>';
            else if (PIN && PIN.id === j.id && j.status === 'delivered' && lastU() && lastU().jobId === j.id) acts = '<button type="button" class="dlv-btn" data-nx-u155="1">↶ ' + T('تراجع التسليم', 'Undo delivery') + '</button>';
            return spc('<article class="dlv-job" data-st="' + (j.status === 'out' ? 'out' : j.status) + '" data-nx-lj="' + E(j.id) + '"><div class="dlv-job-main"><div class="dlv-job-top"><b>' + E(j.customer || T('عميل', 'Customer')) + '</b><span class="dlv-st nx-lst">' + stTxt(j.status) + '</span>' + (lateLocal(j) ? '<span class="dlv-st late">' + T('متأخر', 'Late') + '</span>' : '') + (needRet(j) ? '<span class="dlv-st late" data-nx-ret="1">' + T('محتاج يرجع', 'Needs to return') + '</span>' : '') + '</div>'
              + '<div class="dlv-job-meta"><span dir="ltr">#' + E(j.invoiceNo) + (j.phone ? ' ' + E(j.phone) : '') + '</span><span class="nx-adr-w">' + (!bl && !j.srv && (j.status === 'waiting' || j.status === 'preparing' || j.status === 'out') ? '<button type="button" class="nx-adr" data-nx-adr="' + E(j.id) + '" data-nx-adrv="' + E(j.address || '') + '" aria-haspopup="dialog" title="' + E(T('تعديل العنوان', 'Edit the address')) + '">' + E(j.address || T('من غير عنوان', 'No address')) + '</button>' : E(j.address || T('من غير عنوان', 'No address'))) + '</span></div>' /* R177 6: pressing the address text of an open order opens the address pop-over (the rest of the card still opens the details) */
              + (j.driverName ? '<div class="dlv-job-sub">' + T('الطيار: ', 'Driver: ') + E(j.driverName) + '</div>' : '') + (itemsOf(j) ? '<div class="dlv-job-items">' + T('الأصناف: ', 'Items: ') + E(itemsOf(j)) + '</div>' : '') + (bl ? '' : cxHtml(j)) + '<div class="nx-why">' + T('الاسم والعنوان والأصناف والمبلغ بتظهر بعد زرار «افتح العهدة والتحصيل» (فوق) — أو اضغط على الكارت', 'Name, address, items and amount show after «Unlock custody and collection» (above) — or press the card') + '</div></div>'
              + '<div class="dlv-job-money">' + moneyBox(j) + '</div>' + eqHtml(j) + (bl ? '' : '<div class="nx-ltl">' + elHtml(j) + tlHtml(j) + '</div>') + '<div class="dlv-job-acts">' + acts + '</div></article>');
          }).join('');
        }
      }
    }
    /* drivers (rail) */
    var rail = v.querySelector('.dlv-rail'), lb = $('nxDlvLocD'), lds = L.drivers.filter(function (x) { return !(b && (b.drivers || []).some(function (y) { return String(y.name).trim() === String(x.name).trim(); })); });
    var es = rail && rail.querySelector('.dlv-empty-s'); if (es) es.hidden = !!lds.length; if (rail) srvDecor(v);
    var dk = lds.map(function (x) { return x.id + '~' + x.name + '~' + (x.phone || '') + (x.off ? 'X' : '') + (x.synced ? 's' : 'u') + ldCustody(x.id) + L.jobs.filter(function (j) { return j.driverId === x.id && j.status === 'out'; }).reduce(function (a, j) { return a + 1 + (Number(j.collect) || 0); }, 0); }).join('|') + (bl ? 'b' : 'o') + '|' + L.ledger.length + '|' + UQ.length + '|' + (UQ.some(function (u) { return u.kind === 'drv'; }) ? Math.floor(Date.now() / 60000) : 0);
    if (rail) {
      if (!lds.length) { if (lb) lb.remove(); }
      else {
        if (!lb) { lb = d.createElement('div'); lb.id = 'nxDlvLocD'; rail.appendChild(lb); }
        if (lb.__k !== dk) {
          lb.__k = dk;
          lb.innerHTML = spc(lds.map(function (x) {
            var tDay0 = new Date(); tDay0.setHours(0, 0, 0, 0); tDay0 = tDay0.getTime();
            var n = L.jobs.filter(function (j) { return j.driverId === x.id && j.status === 'out'; }).length, hold = ldCustody(x.id), way = r2(L.jobs.filter(function (j) { return j.driverId === x.id && j.status === 'out'; }).reduce(function (a, j) { return a + (Number(j.collect) || 0); }, 0)), done = L.jobs.filter(function (j) { return j.driverId === x.id && j.status === 'delivered' && (j.doneAt || 0) >= tDay0; }).length; /* R175 1: only deliveries made since midnight — the label says «النهارده» */
            var ledAll = L.ledger.filter(function (y) { return y.driverId === x.id && y.kind === 'settle'; }), ledV = ledAll.filter(function (y) { return !y.undo && !L.ledger.some(function (z) { return z.undo === y.id; }); }), ledHid = ledAll.filter(function (y) { return !y.undo && L.ledger.some(function (z) { return z.undo === y.id; }); }).length, led = ledV.slice(-3).reverse(); /* R176 7: a handover that was undone and its undo line net to ZERO — they leave the default list and a note says how many were folded */
            return '<div class="dlv-drv" data-nx-ld="' + E(x.id) + '"><div class="dlv-drv-top"><b>' + E(x.name) + '</b><span class="dlv-pill ' + (x.off ? 'off' : n ? 'busy' : 'free') + '">' + (x.off ? T('موقوف', 'Off') : n ? T('في رحلة', 'On a trip') + ' · ' + n : T('فاضي', 'Free')) + '</span></div>'
              + '<div class="dlv-drv-meta">' + (bl ? '' : drvEq(x.id, hold, way, n, L)) + '<span>' + T('اتسلّم النهارده', 'Delivered today') + ' <b>' + done + '</b></span>' + (x.local ? '<span class="nx-unsynced">' + T('محلي (معاينة) — مش على السيرفر الحقيقي', 'Local (preview) — not on the real server') + '</span>' : '') + '</div>'
              + (!bl && hold > 0 ? '<button type="button" class="dlv-btn" data-nx-coll="1" data-driver="' + E(x.id) + '">' + T('تسجيل تحصيل', 'Record collection') + '</button>' : !bl ? '<span class="nx-ph48" aria-hidden="true"></span>' : '')
              + (!bl ? '<button type="button" class="dlv-btn nx-dedit" data-nx-dedit="' + E(x.id) + '" aria-haspopup="dialog">' + T('تعديل / ' + (x.off ? 'تفعيل' : 'تعطيل'), 'Edit / ' + (x.off ? 'enable' : 'disable')) + '</button>' : '')
              + (!bl ? '<ul class="nx-ll">' + (led.length ? '' : '<li class="nx-ll0">' + T(ledHid ? 'مفيش تحصيلات ماشية' : 'مفيش تحصيلات لسه', ledHid ? 'No standing collections' : 'No collections yet') + '</li>') + (ledHid ? '<li class="nx-ll0" title="' + E(T('كل تراجع = سطرين: التحصيل وتراجعه — صافيهم صفر فبيتخفوا من القايمة (الدفتر نفسه ما اتغيّرش). نفس العدد بيتحسب في «منها N تراجع» فوق', 'Each undone collection is two lines — the collection and its undo — net zero, so they are folded away (the ledger itself is unchanged)')) + '">' + T('اتخفّى ' + ledHid + ' تراجع (كل واحد = تحصيل + تراجعه) — صافيهم صفر', ledHid + ' reversal' + (ledHid > 1 ? 's' : '') + ' folded (each = a collection + its undo) — net zero') + '</li>' : '') + led.map(function (y) { var un = !y.undo && L.ledger.some(function (z) { return z.undo === y.id; }); return '<li' + (un ? ' class="nx-und"' : '') + '><b dir="ltr">' + M(y.amount) + '</b><span>' + (y.undo ? T('تراجع عن التحصيل', 'Undo of the collection') : E(collLabel(y.method)) + (un ? ' · ' + T('اتراجع عنه', 'reversed') : '')) + '</span><span dir="ltr">' + new Date(y.at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) + '</span>' + (y.undo ? '' : lundo(function (u) { return u.led && u.led[0] === y.id; }, un)) + (y.ap || y.by ? '<span class="nx-lp">' + (y.ap ? T('اعتمد: ', 'approved: ') + '<bdi>' + E(y.ap) + '</bdi>' : '') + (y.ap && y.by ? ' · ' : '') + (y.by ? T('نفّذ: ', 'done by: ') + '<bdi>' + E(y.by) + '</bdi>' : '') + '</span>' : '') + '</li>'; }).join('') + '</ul>' : '') + '</div>';
          }).join(''));
        }
      }
    }
    /* R67 L1: the «cash with drivers» total is never «—» while a driver's «معاه» shows an amount: the sum of every driver on this device (plus the server's, when it answers) */
    var cb = v.querySelector('.dlv-cust b'); if (cb && !bl && (cb.textContent.trim() === '—' || cb.hasAttribute('data-nx-k'))) { var ct = lds.reduce(function (a2, x) { return a2 + ldCustody(x.id); }, 0); ((b && b.drivers) || []).forEach(function (x) { ct += (x.custody && x.custody.outstanding || 0) / 100; }); var cv = M(ct) + ' ' + T('ج.م', 'EGP'); if (cb.textContent !== cv) cb.textContent = cv; cb.setAttribute('data-nx-k', '1'); }
    /* the collection session: one approval opens it, «قفل» or the 10-minute expiry closes it */
    var ss = rail && K() && K().sess ? K().sess() : null, st = $('nxDlvSess');
    if (rail && ss && ss.open && !ss.mgr) {
      var left = Math.max(1, Math.ceil(ss.left / 60000));
      if (!st) { st = d.createElement('div'); st.id = 'nxDlvSess'; st.className = 'nx-su'; var k = rail.querySelector('.dlv-kpis'); rail.insertBefore(st, k ? k.nextSibling : rail.firstChild); }
      var sk = ss.ap + '|' + left; if (st.__k !== sk) { st.__k = sk; st.innerHTML = '<span>' + T('جلسة العهدة مفتوحة باعتماد ', 'Custody session open, approved by ') + '<b>' + E(ss.ap) + '</b>' + T(' — بتتقفل بعد ' + left + ' د', ' — closes in ' + left + ' min') + '</span><button type="button" class="btn btn-secondary" data-nx-lock="1">' + T('قفل', 'Lock') + '</button>'; }
    } else if (st) st.remove();
    if (rail && rail !== lastRail) { lastRail = rail; if (railTop > 0) rail.scrollTop = railTop; }
    var mn = v.querySelector('.dlv-main'); if (mn && mn !== lastMain) { lastMain = mn; if (mainTop > 0) mn.scrollTop = mainTop; } /* R156: opening a form / the 10 s redraw rebuilds the page — the list keeps its place */
  }
  PASSES.push(DLVP[DLVP.length] = ldPaint);
  setInterval(function () { var v = $('novaDlvView'); if (v && !v.hidden) sched(); }, 30000);
  /* R169 6b: WhatsApp from the delivery card — the owner's WhatsApp door stays shut until approved: while the WhatsApp area is locked, ONE fresh approval opens THIS action only; nothing is sent from here (wa.me opens with the text ready) */
  d.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('[data-nx-wa]') : null; if (!b) return; e.preventDefault(); e.stopPropagation();
    var j = jobById(b.getAttribute('data-nx-wa')) || srvJobById(b.getAttribute('data-nx-wa')), k = K(), NA = w.novaSaleApproval; if (!j || !k || k.blind('drv')) { say(T('الإجراء ده محتاج اعتماد.', 'This action needs an approval.'), 'error'); return; }
    var num = waNum(j.phone); if (!num) { say(T('رقم الموبايل مش صالح للواتساب.', 'The mobile number is not valid for WhatsApp.'), 'error'); return; }
    var go = function (ap) { var txt = T('أهلاً ' + (j.customer || '') + '، بخصوص طلبك رقم ' + j.invoiceNo + ' من صيدلية نوڤا.', 'Hello ' + (j.customer || '') + ', about your order ' + j.invoiceNo + '.'); if (k.KIND && !k.KIND.dlvw) k.KIND.dlvw = ['واتساب من كارت توصيل', 'WhatsApp from a delivery card']; k.record(['dlvw', { r: '#' + j.invoiceNo + ' — ' + (j.customer || '') + ' — فتح محادثة واتساب (ما اتبعتش حاجة)', by: exec(), ap: ap || apNow() }, Date.now()]); waOpen(num, txt); };
    if (!k.blind('inbox')) { go(''); return; }
    if (!NA || !NA.request) { say(T('الاعتماد مش متاح دلوقتي.', 'Approval is not available now.'), 'error'); return; }
    NA.request({ title: T('اعتماد: واتساب — محادثة عميل التوصيل', 'Approval: WhatsApp — the delivery customer chat'), message: T('الواتساب مقفول عند المالك — فتح محادثة ' + (j.customer || '') + ' (طلب #' + j.invoiceNo + ') محتاج اعتماد جديد. مفيش رسالة هتتبعت من النظام.', 'WhatsApp is locked by the owner — opening the chat of ' + (j.customer || '') + ' (order #' + j.invoiceNo + ') needs a fresh approval. Nothing is sent from the system.'), reason: '' }).then(function (ap) { if (!ap) { say(T('ما اتفتحش: الاعتماد اتلغى.', 'Not opened: the approval was cancelled.'), 'error'); return; } go(ap.approvedBy); });
  }, true);
  d.addEventListener('click', function (e) { /* R159 5: the action pressed inside the details panel hands the panel over (to the collection form, or closes it once delivered) */
    if (e.target && e.target.closest && e.target.closest('#nxDock .nx-dt-do')) { var h0 = DT; setTimeout(function () { if (DT === h0) { DT = null; sched(); } }, 0); }
    var t = e.target && e.target.closest ? e.target.closest('[data-nx-sdone],[data-nx-lout],[data-nx-ldone],[data-nx-lprep],[data-nx-lrdy],[data-nx-lock],[data-nx-dcx],[data-nx-dcc]') : null; if (!t) return;
    if (t.hasAttribute('data-nx-sdone')) { /* R41 6: the server order gets a local copy the form works on; the server card shows the result */
      var sid = t.getAttribute('data-nx-sdone'), b2 = srvBoard(), sj = b2 && b2.jobs ? b2.jobs.filter(function (x) { return x.id === sid; })[0] : null; if (!sj) return;
      var v2 = ldGet(), mid2 = 'srv-' + sid, m2 = v2.jobs.filter(function (x) { return x.id === mid2; })[0];
      if (!m2) { var dn = ((b2.drivers || []).filter(function (x) { return x.id === sj.driverId; })[0] || {}).name || ''; v2.jobs.push({ id: mid2, srv: 1, invoiceId: sj.invoiceId || '', invoiceNo: String(sj.invoiceNo), customer: sj.customer || '', phone: sj.phone || '', address: sj.address || '', collect: r2((Number(sj.collect) || 0) / 100), pay: [], driverId: sj.driverId || '', driverName: dn, status: 'out', at: Date.now(), outAt: Date.now(), got: 0, log: [] }); ldPut(v2); }
      DC = { id: mid2, amt: null, ch: '', err: '' }; ORG = { t: 'c', k: mid2 }; sched(); return;
    }
    if (t.hasAttribute('data-nx-dcx')) { DC = null; sched(); return; }
    if (t.hasAttribute('data-nx-dcc')) { if (DC) { var fm = t.closest('.nx-dc'), ai = fm && fm.querySelector('[name=amt]'); if (ai) DC.amt = ai.value; DC.ch = t.getAttribute('data-nx-dcc'); DC.err = ''; dockLive(); } return; }
    if (t.hasAttribute('data-nx-lock')) { if (panelKind()) return; /* an open panel: the later handler asks first */ if (K() && K().lock) K().lock(); sched(); if (w.novaDelivery && w.novaDelivery.load) w.novaDelivery.load(); return; }
    var v = ldGet(), id = t.getAttribute('data-nx-lout') || t.getAttribute('data-nx-ldone') || t.getAttribute('data-nx-lprep') || t.getAttribute('data-nx-lrdy'), j = v.jobs.filter(function (x) { return x.id === id; })[0]; if (!j) return;
    if (t.hasAttribute('data-nx-lprep') || t.hasAttribute('data-nx-lrdy')) { /* R169 7: «بيتجهز» is a real stage — a logged move both ways (ready ⇄ preparing), no money moves */
      var to = t.hasAttribute('data-nx-lprep') ? 'preparing' : 'waiting', from = j.status; if ((to === 'preparing' && from !== 'waiting') || (to === 'waiting' && from !== 'preparing')) return;
      j.status = to; if (to === 'preparing') j.prepAt = Date.now(); else j.readyAt = Date.now(); j.tl = (j.tl || []).concat([{ s: to, at: Date.now(), by: exec() }]); ldPut(v);
      var k9 = K(); if (k9 && k9.record) { if (k9.KIND && !k9.KIND.dlvs) k9.KIND.dlvs = ['نقل مرحلة طلب توصيل', 'Delivery order stage moved']; k9.record(['dlvs', { r: '#' + j.invoiceNo + ' — ' + (j.customer || '') + ' — ' + stTxt(from) + ' ← ' + stTxt(to), by: exec(), ap: apNow() }, Date.now()]); }
      say(T('الطلب ' + jobTitle(j) + ': ' + stTxt(from) + ' ← ' + stTxt(to) + ' (' + hhmm(Date.now()) + ').', 'Order ' + jobTitle(j) + ': ' + stTxt(from) + ' → ' + stTxt(to) + ' (' + hhmm(Date.now()) + ').'), 'ok'); PIN = { id: j.id, f: curFilter() }; sched(); return;
    }
    if (t.hasAttribute('data-nx-lout')) {
      var sel = d.querySelector('[data-nx-lsel="' + id + '"]'), did = sel ? sel.value : ''; if (!did) { tst(T('اختار الطيار الأول.', 'Pick the driver first.'), 'error'); pickNeed(sel); return; }
      var U1 = u0(v, j), dr = allDrivers().filter(function (x) { return x.id === did; })[0]; j.driverId = did; j.driverName = dr ? dr.name : ''; delete DRVSEL[id]; j.status = 'out'; j.outAt = Date.now();
      if (did.indexOf('LD-') !== 0) { var q = J(ASG, []); q.push({ invoiceId: j.invoiceId, no: j.invoiceNo, driverId: did, at: Date.now() }); try { localStorage.setItem(ASG, JSON.stringify(q)); } catch (e2) {} }
      ldPut(v); u1(U1, 'out', {}); say(T('الطلب ' + jobTitle(j) + ' طلع مع ' + j.driverName + '.', 'Order ' + jobTitle(j) + ' is out with ' + j.driverName + '.'), 'ok', true); sched(); return;
    } else {
      if (Number(j.collect) > 0 && j.status === 'out') { DC = { id: j.id, amt: null, ch: '', err: '' }; ORG = { t: 'c', k: j.id }; sched(); return; } /* R40 1: money is due at the door → «اتحصّل كام؟» first */
      var U2 = u0(v, j); j.status = 'delivered'; j.doneAt = Date.now();
      if (j.collect > 0 && j.driverId) v.ledger.push({ id: 'LL-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), driverId: j.driverId, driverName: j.driverName, kind: 'collect', amount: r2(j.collect), method: 'cash', by: exec(), ap: '', at: Date.now(), invoiceNo: j.invoiceNo });
      ldPut(v); u1(U2, 'deliver', {}); say(T('الطلب ' + jobTitle(j) + ' اتسلّم' + (j.driverName ? ' (الطيار ' + j.driverName + ')' : '') + '.', 'Order ' + jobTitle(j) + ' delivered.'), 'ok', true); sched(); return;
    }
    ldPut(v); sched();
  }, true);
  CSSX += '#novaDlvView.nx-dlv-blind .nx-kc{display:none!important}';
  CSSX += '.dlv-job-items{font:600 14px Cairo,sans-serif;color:#33414f;margin-top:4px}.nx-why{display:none;font:700 13px Cairo,sans-serif;color:#5b6672;margin-top:6px}#novaDlvView.nx-dlv-blind .nx-why{display:block}#novaDlvView.nx-dlv-blind .dlv-job-items{display:none!important}#novaDlvView.nx-dlv-blind .dlv-job{min-height:0!important;padding:8px 16px!important;display:flex!important;align-items:center!important;gap:6px 16px!important}#novaDlvView.nx-dlv-blind .dlv-job-main{display:flex!important;flex-wrap:wrap;align-items:center;gap:4px 14px;flex:1 1 auto;min-width:0;padding:0!important;margin:0!important}#novaDlvView.nx-dlv-blind .dlv-job-top,#novaDlvView.nx-dlv-blind .dlv-job-meta{margin:0!important;padding:0!important;min-height:0!important}#novaDlvView.nx-dlv-blind .nx-why{margin:0!important;font-size:12.5px;font-weight:600}.nx-kn{display:block;font:600 12px/1.5 Cairo,sans-serif;color:#5b6672;margin:6px 2px 8px}';
  CSSX += '.nx-lb{margin-inline-end:.12em}.dlv-kpi .nx-kl{display:block;margin-top:2px;font:700 12px Cairo,sans-serif;color:#8a4b00;white-space:normal}.dlv-kpi .nx-kc{display:block;font:700 12px Cairo,sans-serif;color:#0b6ea8}.dlv-job-money .nx-pm{display:block;font:600 12px Cairo,sans-serif;color:#8c97a6}#nxDlvLoc{display:flex;flex-direction:column;gap:8px}#nxDlvLoc .nx-ld-h{font:700 14px Cairo,sans-serif;color:#8c97a6}#nxDlvLoc .dlv-job-acts{display:flex;gap:8px;align-items:center}#nxDlvLoc .dlv-sel{min-height:44px}#nxDlvLocD{display:flex;flex-direction:column;gap:8px;flex:none}#nxDlvSess{flex:none}#nxDlvLocD .nx-ll{margin:6px 0 0;padding:0;list-style:none;font:600 12px Cairo,sans-serif;color:#8c97a6;display:flex;flex-direction:column;gap:2px}#nxDlvLocD .nx-unsynced{color:#f0a640}#nxDlvSess{display:flex;gap:8px;align-items:center;justify-content:space-between;font:600 13px Cairo,sans-serif}';

  /* ---------- R40 (b): a return on a sale that still has money to collect at the door takes it off «يتحصّل» FIRST — no cash goes back for money that was never collected; what was collected is refunded as usual; both are logged on the order ---------- */
  var RRK = 'nova-rx-returns-v1';
  function ledgerOf() { try { return w.NovaCredit ? w.NovaCredit.createCreditLedger(localStorage, 'nova.credit') : null; } catch (e) { return null; } }
  function doorRet(sale, res) { /* R41 5: the order of the cuts — what is still due at the door, then what went to the customer's account (the debt falls first), then what was waived; only the rest goes back as money */
    var r = res && res.ret; if (!r || !sale || !(Number(sale.doorDue) > 0)) return;
    var v = ldGet(), j = v.jobs.filter(function (x) { return x.invoiceId === sale.id; })[0]; if (!j) return;
    if (j.status !== 'delivered') j.retN = (Number(j.retN) || 0) + 1; /* a return waits on an order that has not come back yet: the «needs return» counter */
    var qa = r2(Number(r.amount) || 0), U = r2(Number(j.collect) || 0), CR = r2(Number(j.toCredit) || 0), WV = r2(Number(j.waived) || 0);
    var cutC = r2(Math.min(qa, U)), left = r2(qa - cutC), cutK = 0, cutW = 0, cid = sale.customerId != null ? String(sale.customerId) : '', L = ledgerOf();
    if (left > 0 && CR > 0 && cid && L) { var bal = 0; try { bal = Number(L.balance(cid)) || 0; } catch (e0) { bal = 0; } cutK = r2(Math.min(left, CR, bal)); if (cutK > 0.004) { try { L.collect({ id: 'dlvr-' + r.id, customerId: cid, amount: cutK, method: 'return' }); } catch (e1) { cutK = 0; } } else cutK = 0; left = r2(left - cutK); }
    if (left > 0 && WV > 0) { cutW = r2(Math.min(left, WV)); left = r2(left - cutW); }
    var cutAll = r2(cutC + cutK + cutW); if (!(cutAll > 0)) { ldPut(v); sched(); return; }
    var money = r2(qa - cutAll), need = money, out = [];
    (r.tenders || []).forEach(function (t) { var take = Math.min(need, Number(t.amount) || 0); if (take > 0.004) { var c = {}; for (var k in t) c[k] = t[k]; c.amount = r2(take); out.push(c); need = r2(need - take); } });
    if (cutC > 0) out.push({ method: 'cod', amount: cutC, direction: 'cancel', note: 'نقص من يتحصّل عند الباب (مفيش رد فلوس)' });
    if (cutK > 0) out.push({ method: 'credit', amount: cutK, direction: 'cancel', note: 'نقص من دين العميل (مفيش رد فلوس)' });
    if (cutW > 0) out.push({ method: 'cod', amount: cutW, direction: 'cancel', note: 'نقص من الإعفاء (مفيش رد فلوس)' });
    var all = []; try { all = w.novaSales.returns() || []; } catch (e) { all = []; }
    var ix = -1; all.forEach(function (x, i) { if (x.id === r.id) ix = i; }); if (ix < 0) return;
    var rec = all[ix]; rec.tenders = out; rec.tender = out[0]; rec.method = out.length > 1 ? 'mixed' : out[0].method; rec.doorCut = cutC; rec.creditCut = cutK; rec.waiveCut = cutW; rec.cashRefund = money; if (cutK > 0) rec.creditCust = cid;
    try { localStorage.setItem(RRK, JSON.stringify(all)); } catch (e2) { return; }
    j.collect = r2(U - cutC); if (cutK > 0) j.toCredit = r2(CR - cutK); if (cutW > 0) j.waived = r2(WV - cutW);
    j.log = (j.log || []).concat([{ at: Date.now(), kind: 'return', amount: qa, cut: cutC, creditCut: cutK, waiveCut: cutW, refund: money, ret: r.id }]); ldPut(v);
    var k2 = K(); if (k2 && k2.record) { if (k2.KIND && !k2.KIND.dlvr) k2.KIND.dlvr = ['مرتجع على طلب فيه تحصيل عند الباب', 'Return on an order with door collection']; k2.record(['dlvr', { r: '#' + j.invoiceNo + ' — ' + (j.customer || '') + ' — ' + T((cutC > 0 ? 'نقص من «يتحصّل» ' + M(cutC) : '') + (cutK > 0 ? ' · نقص من دين العميل ' + M(cutK) : '') + (cutW > 0 ? ' · نقص من الإعفاء ' + M(cutW) : '') + (money > 0 ? ' + رد ' + M(money) : ' — مفيش رد فلوس'), 'cut ' + M(cutAll) + (money > 0 ? ' + refund ' + M(money) : ' — no money refunded')), a: qa, by: k2.who(), note: String(r.reason || '') }, Date.now()]); }
    sched();
  }
  function wrapRet() {
    var S = w.novaSales; if (!S || typeof S.addReturn !== 'function' || typeof S.removeReturn !== 'function') return false; if (S.addReturn.__nx41) return true;
    var oa = S.addReturn, fa = function (sale) { var res = oa.apply(this, arguments); try { doorRet(sale, res); } catch (e) { /* the return itself is never blocked */ } return res; }; fa.__nx41 = 1; S.addReturn = fa;
    var orr = S.removeReturn, fr = function (id) { var g = null; try { g = (S.returns() || []).filter(function (x) { return x.id === id; })[0]; } catch (e) {} var res = orr.apply(this, arguments);
      try { if (res && g) { var v = ldGet(), j = v.jobs.filter(function (x) { return x.invoiceNo === String(g.number); })[0];
        if (j) { var dc = Number(g.doorCut) || 0, ck = Number(g.creditCut) || 0, wv = Number(g.waiveCut) || 0;
          if (ck > 0) { var L = ledgerOf(), cid = g.creditCust ? String(g.creditCust) : ''; try { var mv = L && L.statement(cid).filter(function (m) { return m.id === 'co-dlvr-' + id; })[0]; if (mv) L.reverse(mv.id, 'return undone'); } catch (e3) { ck = 0; } }
          if (dc > 0) j.collect = r2((Number(j.collect) || 0) + dc); if (ck > 0) j.toCredit = r2((Number(j.toCredit) || 0) + ck); if (wv > 0) j.waived = r2((Number(j.waived) || 0) + wv);
          if (j.status !== 'delivered' && Number(j.retN) > 0) j.retN = Number(j.retN) - 1;
          if (dc > 0 || ck > 0 || wv > 0 || Number(j.retN) >= 0) { j.log = (j.log || []).concat([{ at: Date.now(), kind: 'return-undone', cut: dc, creditCut: ck, waiveCut: wv, ret: id }]); ldPut(v); sched(); } } } } catch (e2) { /* nothing to restore */ } return res; }; fr.__nx41 = 1; S.removeReturn = fr;
    return true;
  }
  (function () { if (wrapRet()) return; var n = 0, iv = setInterval(function () { if (wrapRet() || ++n > 80) clearInterval(iv); }, 250); })();

  /* ---------- R37 9: a card / wallet / credit amount above the total is set to the total with a visible note — the sale is never stopped ---------- */
  var CAPIDS = ['nxP_card', 'nxP_credit', 'nxW_wallet', 'nxW_instapay'], capT = 0;
  function capFix() {
    var gt = $('displayGrandTotal'), tot = gt ? parseFloat((gt.textContent || '').replace(/[^0-9.]/g, '')) || 0 : 0; if (!(tot > 0)) return;
    CAPIDS.forEach(function (id) {
      var e = $(id); if (!e || e.value === '') return; var v = Number(nd(e.value).replace(',', '.'));
      if (!(v > tot + 0.004)) return;
      e.value = tot.toFixed(2); e.dispatchEvent(new Event('input', { bubbles: true }));
      var msg = T('اتظبطت على الإجمالي (' + M(tot) + ' ج.م)', 'Set to the total (' + M(tot) + ' EGP)'), nt = $('nxCapNote'), r = e.getBoundingClientRect();
      if (!nt) { nt = d.createElement('div'); nt.id = 'nxCapNote'; nt.setAttribute('role', 'status'); d.body.appendChild(nt); }
      nt.textContent = msg; nt.hidden = false;
      var cr = r.width ? r : (($('btnCheckout') || d.body).getBoundingClientRect()), st = nt.style; st.top = Math.max(8, cr.top - 34) + 'px'; st.left = Math.max(8, Math.min(innerWidth - 260, cr.left)) + 'px';
      clearTimeout(capT); capT = setTimeout(function () { nt.hidden = true; }, 6000);
      if (w.showToast) w.showToast(msg);
    });
  }
  d.addEventListener('change', function (e) { if (e.target && CAPIDS.indexOf(e.target.id) >= 0) capFix(); }, true);
  d.addEventListener('focusout', function (e) { if (e.target && CAPIDS.indexOf(e.target.id) >= 0) capFix(); }, true);
  d.addEventListener('pointerdown', function (e) { if (e.target && e.target.closest && e.target.closest('#btnCheckout')) capFix(); }, true);
  d.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target && CAPIDS.indexOf(e.target.id) >= 0) capFix(); }, true);
  CSSX += '#nxCapNote{position:fixed;z-index:100001;background:#fff7e0;color:#7a5200;border:1px solid #e3b341;border-radius:10px;padding:6px 12px;font:700 13px Cairo,sans-serif;box-shadow:0 4px 14px rgba(0,0,0,.14);direction:rtl;pointer-events:none}#nxCapNote[hidden]{display:none}';

  /* ---------- R38 8: the payment split always adds up — a changed total (discount / points / fee) never leaves «change due» next to a credit amount ---------- */
  function payV(id) { var e = $(id), v = e ? Number(nd(e.value).replace(',', '.')) : 0; return v > 0 ? v : 0; }
  function payTot() { var g = $('displayGrandTotal'); return g ? parseFloat((g.textContent || '').replace(/[^0-9.]/g, '')) || 0 : 0; }
  function payNote(el, msg) { if (w.showToast) w.showToast(msg); } /* a toast (never a box over the pay column); the «other methods» button keeps showing who takes what */
  var payBusy = 0;
  function payFix() {
    if (payBusy) return; var T0 = payTot(); if (!(T0 > 0)) return;
    var cash = $('nxP_cash'), cr = $('nxP_credit'); if (!cash || !cr || cash.value === '') return;
    var credit = payV('nxP_credit'); if (!(credit > 0)) return;
    var rd = r2(T0 - payV('nxP_card') - credit - payV('nxP_wallet') - payV('nxP_cash')); if (!(rd < -0.004)) return; /* cash + the others now pass the total while credit is still on the customer */
    var cut = Math.min(credit, -rd), nv = r2(credit - cut); payBusy = 1;
    cr.value = nv > 0 ? nv.toFixed(2) : ''; cr.dispatchEvent(new Event('input', { bubbles: true })); payBusy = 0;
    payNote(cr, T('الإجمالي اتغيّر: الآجل اتخفّض من ' + M(credit) + ' إلى ' + M(nv) + ' علشان الحساب يضبط.', 'The total changed: credit was lowered from ' + M(credit) + ' to ' + M(nv) + ' so the split adds up.'));
  }
  function payWho() { /* the «other methods» button says who takes what, cash included */
    var mb = $('nxPayMore'); if (!mb) return; var parts = [], cash = $('nxP_cash') && $('nxP_cash').value !== '' ? payV('nxP_cash') : 0, card = payV('nxP_card'), cr = payV('nxP_credit'), wl = payV('nxP_wallet');
    if (!(card || cr || wl)) { if (mb.textContent !== 'طرق تانية') mb.textContent = 'طرق تانية'; if (cash > 0) { var ct = T('الدفع الحالي: نقدي ' + M(cash) + ' — دوس لتقسيم الدفع', 'Current payment: cash ' + M(cash) + ' — press to split'); if (mb.title !== ct) mb.title = ct; } else if (mb.hasAttribute('title')) mb.removeAttribute('title'); if (mb.hasAttribute('aria-label') && /نقدي|بطاقة|آجل|محفظة|Cash|Card|Credit|Wallet/.test(mb.getAttribute('aria-label'))) mb.removeAttribute('aria-label'); return; } /* R40 3: the old sale's text is never left as the tooltip */ if (cash) parts.push(T('نقدي ', 'Cash ') + M(cash)); if (card) parts.push(T('بطاقة ', 'Card ') + M(card)); if (wl) parts.push(T('محفظة ', 'Wallet ') + M(wl)); if (cr) parts.push(T('آجل ', 'Credit ') + M(cr));
    var tx = parts.join(' · '); if (mb.textContent !== tx) mb.textContent = tx; mb.title = tx + (cr ? T(' — الآجل على حساب العميل', ' — credit goes on the customer account') : '');
  }
  PASSES.push(function () { payFix(); payWho(); });
  (function () {
    var go = function (id) { var e = $(id); if (e) new MutationObserver(function () { sched(); }).observe(e, { childList: true, characterData: true, subtree: true }); };
    go('displayGrandTotal'); go('nxPayRem'); go('nxPayMore');
  })();
  /* ---------- R39 1: «تحصيل عند الباب» — a delivery sale paid in part: the rest is collected by the driver at the door (no approval, no reason, no debt) ---------- */
  try { if (w.NovaFmt && w.NovaFmt.PAY) w.NovaFmt.PAY.cod = 'تحصيل عند الباب'; } catch (e) { /* label only */ }
  if (X.door == null) X.door = 0;
  function doorOn() { return !!X.door && dlvOn(); }
  w.__nxDoor = function (x) { return doorOn() && x > 0.004 ? 0 : x; }; /* the pay column (app/602) asks: what is still unpaid, with the door part taken out */
  function doorRaw() { var T0 = payTot(); if (!(T0 > 0)) return 0; var c = $('nxP_cash'); return r2(T0 - payV('nxP_card') - payV('nxP_credit') - payV('nxP_wallet') - (c && c.value !== '' ? payV('nxP_cash') : 0)); }
  (function () {
    var tries = 0, iv = setInterval(function () {
      var P0 = w.novaPay && w.novaPay.plan; if (P0 && P0.__nx9) { clearInterval(iv); return; }
      if (P0) {
        var f = function (T0, t, h) { /* the plan is asked for the invoice total: with the door on, the unpaid rest becomes ONE «cod» tender and the plan is asked only for what is paid now */
          if (!doorOn() || !t || !('cash' in t)) return P0.apply(this, arguments);
          var c = Number(t.cash) > 0 ? Number(t.cash) : 0, k = Number(t.card) > 0 ? Number(t.card) : 0, r = Number(t.credit) > 0 ? Number(t.credit) : 0, wl = payV('nxWalletAmt'), D = r2(T0 - c - k - r - wl);
          if (!(D > 0.004)) return P0.apply(this, arguments);
          var q = P0.call(this, r2(T0 - D), t, h); if (!q || !q.ok) return q;
          q.tenders = q.tenders.concat([{ method: 'cod', amount: D }]); q.payment = q.tenders.length > 1 ? 'mixed' : 'cod'; q.collected = r2(T0 - r - D); q.door = D; return q;
        };
        f.__nx9 = 1; w.novaPay.plan = f; clearInterval(iv);
      } else if (++tries > 80) clearInterval(iv);
    }, 250);
  })();
  function kickPay() { var c = $('nxP_cash'); if (c) c.dispatchEvent(new Event('input', { bubbles: true })); sched(); }
  d.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('#nxDoorRow [data-door]'); if (!b) return; e.preventDefault();
    var raw = doorRaw(), cr = $('nxP_credit');
    if (b.getAttribute('data-door') === '1') { if (!X.door && raw <= 0.004 && cr && payV('nxP_credit') > 0) { cr.value = ''; cr.dispatchEvent(new Event('input', { bubbles: true })); X.door = 1; } else X.door = X.door ? 0 : 1; } /* the door button also takes the credit amount back */
    else if (cr) { X.door = 0; var cur = payV('nxP_credit'); cr.value = raw > 0.004 ? r2(cur + raw).toFixed(2) : (cur > 0 ? '' : cr.value); cr.dispatchEvent(new Event('input', { bubbles: true })); }
    kickPay();
  });
  var doorK = '';
  function doorPaint() {
    var rem = $('nxPayRem'); if (!rem || !rem.parentNode) return; var row = $('nxDoorRow'), on = dlvOn(), host = $('nxDlvX'); /* R40 7: the door / credit choice lives in the delivery block's own column, so the pay column (and the confirm button) never grow */
    if (!row) { if (!host) return; row = d.createElement('div'); row.id = 'nxDoorRow'; row.setAttribute('role', 'group'); row.setAttribute('aria-label', T('الباقي في التوصيل', 'The rest of a delivery sale')); row.hidden = true; host.appendChild(row); }
    else if (host && row.parentNode !== host) host.appendChild(row);
    if (!on || !(payTot() > 0)) { if (X.door) { X.door = 0; kickPay(); } doorK = ''; if (!row.hidden) row.hidden = true; return; }
    var raw = doorRaw(), cr = payV('nxP_credit'), k = [raw > 0.004 ? raw : 0, cr, X.door ? 1 : 0, cr > 0 ? 1 : 0, cust() ? 1 : 0, en() ? 'e' : 'a'].join('|');
    if (k !== doorK) {
      doorK = k; row.hidden = false;
      var amt = raw > 0.004 ? raw : cr; /* with the credit already holding the rest, both buttons still show that amount so the choice can be changed */
      if (amt > 0.004) row.innerHTML = '<button type="button" data-door="1" aria-pressed="' + (X.door ? 'true' : 'false') + '"><span>' + T('الباقي يتحصّل عند الباب', 'Rest collected at the door') + '</span><b dir="ltr">' + M(amt) + '</b></button><button type="button" data-door="0" aria-pressed="' + (cr > 0 && !X.door ? 'true' : 'false') + '"><span>' + T('الباقي آجل على العميل', 'Rest on the customer account') + '</span><b dir="ltr">' + M(amt) + '</b></button>';
      else row.innerHTML = '<p>' + T('مدفوع بالكامل — الطيار مش هيحصّل', 'Fully paid — the driver collects nothing') + '</p>';
      sched(); /* the window's height changed: place it again */
    }
    if (doorOn() && raw > 0.004) { var h = '<div class="nx-ps nx-ps-s nx-ps-d"><span>' + T('يتحصّل عند الباب', 'Collected at the door') + '</span><b>' + M(raw) + ' ' + T('ج.م', 'EGP') + '</b></div>'; if (rem.innerHTML !== h) { rem.innerHTML = h; rem.className = 'nx-sum nx-short'; } }
  }
  PASSES.push(doorPaint);
  /* R174 11: the delivery fee is inside the total — the sale summary names it: «أصناف X + رسم توصيل Y» under the total, only while delivery is ON and a fee is set */
  CSSX += 'html.nx-sale-bar body #nxSaleBar .totals-breakdown>.grand-total>#nxFeeLn:not(#a#a#a#a#a#a){position:static!important;display:block;order:3;margin:2px 0 0!important;font:700 13px Cairo,sans-serif!important;color:#3a3a3c!important;text-align:center;white-space:nowrap;height:auto!important;line-height:18px!important}html.nx-sale-bar body #nxSaleBar .totals-breakdown>.grand-total>#nxFeeLn:empty:not(#a#a#a#a#a#a){display:none!important}';
  PASSES.push(function feeLine() {
    var g = d.querySelector('#nxSaleBar .totals-breakdown>.grand-total'); if (!g) return; var el = $('nxFeeLn');
    var fee = w.__nxFee ? w.__nxFee() : 0, gt = $('displayGrandTotal'), tot = gt ? parseFloat((gt.textContent || '').replace(/[^0-9.\-]/g, '')) || 0 : 0, txt = '';
    if (fee > 0.004 && tot > 0.004) txt = T('أصناف ', 'Items ') + M(r2(Math.max(0, tot - fee))) + ' + ' + T('رسم توصيل ', 'delivery fee ') + M(fee);
    if (!el) { if (!txt) return; el = d.createElement('span'); el.id = 'nxFeeLn'; el.setAttribute('data-nx-fee-line', '1'); var c = $('nxCnt'); if (c && c.parentNode === g) g.insertBefore(el, c); else g.appendChild(el); }
    if (el.textContent !== txt) el.textContent = txt;
  });
  w.addEventListener('nova:invoice-completed', function () { X.door = 0; doorK = ''; try { localStorage.removeItem('nova-rx-active-pay-v1'); } catch (e) { /* kept values of a finished invoice never come back */ } setTimeout(function () { var mb = $('nxPayMore'); if (mb && !(payV('nxP_card') || payV('nxP_credit') || payV('nxP_wallet')) && mb.textContent !== 'طرق تانية') { mb.textContent = 'طرق تانية'; mb.title = ''; } sched(); }, 150); });
  CSSX += '#nxDlvX #nxDoorRow{margin:0}#nxDoorRow{display:grid;grid-template-columns:1fr 1fr;gap:8px;min-height:60px}#nxDoorRow[hidden]{display:none}#nxDoorRow button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2px;min-height:60px;padding:6px 8px;border:1px solid #cfd6de;border-radius:12px;background:#fff;color:#16324a;font:700 12.5px/1.25 Cairo,sans-serif;cursor:pointer;text-align:center}#nxDoorRow button b{font:800 14px Cairo,sans-serif}#nxDoorRow button[aria-pressed=true]{background:#e6f3fa;border-color:#0b6ea8;color:#0b4f78}#nxDoorRow p{grid-column:1/-1;margin:0;align-self:center;text-align:center;font:600 13px Cairo,sans-serif;color:#6b7785}html.nx-sale-bar body #nxSaleBar #nxPayRem.nx-short .nx-ps-d{color:#0b4f78!important}';

  /* ---------- R39 7 + R40 (a): after a sale the customer badge is right at once, and the sale-done card says «نقاط <name>: balance (+earned / −redeemed)» because the customer is detached from the screen after the sale ---------- */
  var seenC = null; PASSES.push(function () { var c0 = cust(); if (c0) seenC = c0; });
  function donePts(s) {
    var c = $('novaSaleDone'), t = c && c.querySelector('.nsd-text'); if (!t || !s || s.customerId == null || s.customerId === '') return;
    var old = t.querySelector('.nsd-pts'); if (old) old.remove();
    var cu = { id: s.customerId, phone: s.phone || '', name: s.customerName || s.customer || (seenC && String(seenC.id) === String(s.customerId) ? seenC.name : '') }, bal = hist(cu).points, dl = (Number(s.pointsEarned) || 0) - (Number(s.pointsRedeemed) || 0);
    var sp = d.createElement('span'); sp.className = 'nsd-pts'; sp.setAttribute('dir', 'auto'); sp.innerHTML = T('نقاط ', 'Points ') + E(cu.name || T('العميل', 'customer')) + ': <b>' + bal + '</b> (<bdi dir="ltr">' + (dl < 0 ? '−' : '+') + Math.abs(dl) + '</bdi>)';
    var x = t.querySelector('.nsd-x'); if (!x) { x = d.createElement('span'); x.className = 'nsd-x'; t.appendChild(x); } x.appendChild(sp);
  }
  function fitCard() { /* R41 4: the card grew by the points line after it was placed: its right edge goes back to the pay column's edge (and never past the screen) */
    var c = $('novaSaleDone'); if (!c || !c.classList.contains('show')) return; var r = c.getBoundingClientRect(); if (!r.width) return;
    var bar = $('nxSaleBar'), br = bar && bar.getClientRects().length ? bar.getBoundingClientRect() : null, maxR = Math.min(innerWidth - 12, br && br.left && innerWidth >= 1000 ? br.left - 12 : innerWidth - 12) /* R76: the card ends where the pay column begins — the strip under that column is never covered */, cx = parseFloat(c.style.getPropertyValue('--nx-l')), dx = 0;
    if (r.right > maxR + 0.5) dx = maxR - r.right; else if (r.left < 12) dx = 12 - r.left;
    if (dx && cx === cx && c.classList.contains('nx-near')) c.style.setProperty('--nx-l', Math.round(cx + dx) + 'px');
    else if (dx) { var cs = getComputedStyle(c); if (cs.position === 'fixed') c.style.setProperty('transform', 'translateX(' + Math.round(dx) + 'px)', 'important'); }
  }
  w.__nxFitCard = fitCard;
  w.__nxDonePts = function (s) { donePts(s); fitCard(); setTimeout(fitCard, 120); setTimeout(fitCard, 450); };

  w.addEventListener('nova:invoice-completed', function (ev) {
    var no = ev && ev.detail && ev.detail.id, sale = null, c = cust();
    try { var l = w.novaSales.list(); for (var i = l.length - 1; i >= 0; i--) if (String(l[i].number) === String(no)) { sale = l[i]; break; } } catch (e) {}
    memSig = ''; balMemo.k = ''; if (c) { try { custSync(); } catch (e2) { /* next pass */ } }
    [60, 300, 900].forEach(function (ms) { setTimeout(function () { memSig = ''; balMemo.k = ''; sched(); }, ms); });
    if (c) seenC = c;
  });

  /* ---------- R39 5: «واتساب» on the sale-done toast — the same action as the receipt's button ---------- */
  function doneWa() {
    var c = $('novaSaleDone'); if (!c || !c.classList.contains('show') || c.querySelector('[data-act=wa]') || !c.__sale) return;
    var b = d.createElement('button'); b.type = 'button'; b.className = 'nsd-btn nx-nsd-wa'; b.setAttribute('data-act', 'wa'); b.textContent = T('واتساب', 'WhatsApp');
    var x = c.querySelector('[data-act=close]'); if (x) c.insertBefore(b, x); else c.appendChild(b);
    var wd = c.offsetWidth, cx = parseFloat(c.style.getPropertyValue('--nx-l')); if (wd && cx > 0) c.style.setProperty('--nx-l', Math.min(cx, innerWidth - 12 - wd / 2) + 'px'); /* the card is wider with the new button: it must stay inside the screen */
  }
  PASSES.push(doneWa);
  (function () { var o = w.novaSaleDone; if (typeof o === 'function' && !o.__nx9) { var f = function (s) { var r = o.apply(this, arguments); setTimeout(function () { doneWa(); try { w.__nxDonePts(s); } catch (e) { /* the card still shows */ } }, 0); setTimeout(doneWa, 120); return r; }; for (var k in o) { try { f[k] = o[k]; } catch (e) { /* flags only: whatever was already hooked on the function below stays marked */ } } f.__nx9 = 1; w.novaSaleDone = f; } })();
  /* R40 (e): the done card's WhatsApp opens WhatsApp itself — the receipt window is never shown. The text is the receipt's own text, rendered out of sight for a moment. */
  function waAskFloat(tx) {
    var old = $('nxWaAsk'); if (old) old.remove();
    var ask = d.createElement('div'); ask.id = 'nxWaAsk'; ask.className = 'nx-wa-float'; ask.setAttribute('role', 'dialog');
    ask.innerHTML = '<input id="nxWaNum" type="text" inputmode="tel" dir="ltr" autocomplete="off" aria-label="' + T('رقم موبايل العميل', 'Customer mobile') + '" placeholder="' + T('رقم موبايل العميل 01xxxxxxxxx', 'Customer mobile 01xxxxxxxxx') + '"><button type="button" class="btn btn-primary" data-wa-go>' + T('افتح واتساب', 'Open WhatsApp') + '</button><button type="button" class="btn btn-secondary" data-wa-no>' + T('إلغاء', 'Cancel') + '</button><p class="nx-wa-err" role="alert"></p>';
    d.body.appendChild(ask); var ni = ask.querySelector('#nxWaNum'); ni.focus();
    function shut() { w.removeEventListener('keydown', onEsc, true); if (ask.parentNode) ask.remove(); }
    function onEsc(e) { if (e.key === 'Escape' && ask.parentNode) { e.preventDefault(); e.stopPropagation(); shut(); } }
    w.addEventListener('keydown', onEsc, true);
    ask.querySelector('[data-wa-no]').addEventListener('click', shut);
    ask.__go = function () { var n = waNum(ni.value); if (!n) { ask.querySelector('.nx-wa-err').textContent = T('اكتب رقم موبايل صحيح (مثلًا 01012345678).', 'Type a valid mobile number (e.g. 01012345678).'); ni.focus(); return; } shut(); waOpen(n, tx); };
    ask.querySelector('[data-wa-go]').addEventListener('click', ask.__go);
  }
  function waDirect(s) {
    var R = w.novaReceipt, m = $('receiptModal'); if (!R || !s) return; var was = !!(m && m.classList.contains('active')), root = d.documentElement; root.classList.add('nx-wa-quiet');
    try { R.reopenSale(s, { copy: false }); } catch (e) { root.classList.remove('nx-wa-quiet'); return; }
    var k = 0, iv = setInterval(function () {
      if (++k < 5) return; clearInterval(iv); /* ~400 ms: the receipt's own decorations (collection line, discount, cashier) are drawn */
      var doc = d.querySelector('#receiptSlipContent .nova-receipt-doc'), tx = doc ? waText(doc) : '';
      if (m && !was) m.classList.remove('active'); root.classList.remove('nx-wa-quiet'); var sb = $('mainSearchInput'); if (sb && !was) { try { sb.focus(); } catch (e2) { /* focus is best effort */ } }
      if (!tx) { if (w.showToast) w.showToast(T('ما قدرتش أجهّز نص الإيصال.', 'Could not prepare the receipt text.'), 'error'); return; }
      var c = cust(), ph = waNum(s.phone || (c && String(c.id) === String(s.customerId) ? c.phone : '') || '');
      if (ph) waOpen(ph, tx); else waAskFloat(tx);
    }, 100);
  }
  d.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('#novaSaleDone [data-act=wa]'); if (!b) return; e.preventDefault(); e.stopImmediatePropagation();
    var c = $('novaSaleDone'), s = c && c.__sale; if (c) c.classList.remove('show'); waDirect(s);
  }, true);
  CSSX += '#novaSaleDone .nx-nsd-wa{margin-inline-start:6px}html.nx-wa-quiet #receiptModal{opacity:0!important;pointer-events:none!important;transition:none!important}#nxWaAsk.nx-wa-float{position:fixed;left:50%;bottom:96px;transform:translateX(-50%);z-index:100001;width:min(520px,92vw);box-sizing:border-box;border:1px solid #dfe4ea;border-radius:14px;box-shadow:0 8px 24px rgba(15,23,42,.18)}';

  /* ---------- R41 3: a calm strip in the empty sale screen — today's ready offer (when there is one) and the attached customer's points; it never pushes the search, the invoice or «تأكيد البيع» (it floats over the empty part of the table) and it goes away with the first item ---------- */
  function offersNow() {
    var o = J('nova-rx-offers-v1', null), now = Date.now(), day = function (x, end) { var t = x ? new Date(x + (end ? 'T23:59:59.999' : 'T00:00:00')).getTime() : NaN; return isFinite(t) ? t : null; };
    return o && Array.isArray(o.offers) ? o.offers.filter(function (x) { var a = day(x.from, 0), b = day(x.to, 1); return x && x.active && (a == null || now >= a) && (b == null || now <= b); }) : [];
  }
  w.__nxOffNow = function () { var L = offersNow(); return { n: L.length, t: L.map(offerFull).join(' | ') }; };
  function offerTxt(x) { try { if (w.novaOffers && w.novaOffers.label) return w.novaOffers.label(x); } catch (e) { /* own label below */ } return x.name || (x.type === 'bxgy' ? T('اشتري ' + x.buy + ' وخد ' + x.get, 'Buy ' + x.buy + ' get ' + x.get) : T('خصم ' + x.pct + '%', x.pct + '% off')); }
  function offerFull(x) { /* R73 (Nova 5): the offer's name AND its condition: what it is, on which items, until when */
    var cond = x.type === 'bxgy' ? T('اشتري ' + x.buy + ' وخد ' + x.get + ' على نفس الصنف', 'Buy ' + x.buy + ' get ' + x.get + ' on the same item') : T('خصم ' + x.pct + '%', x.pct + '% off');
    var n = (x.items ? String(x.items).split(/[\s,،]+/).filter(Boolean).length : 0), cats = x.categories ? String(x.categories).replace(/[,،]+/g, '، ') : '';
    var sc = Array.isArray(x.items) ? x.items.length : n; if (sc || cats) cond += T(' — على ' + (sc ? sc + ' صنف' : '') + (sc && cats ? ' + ' : '') + (cats ? 'تصنيف ' + cats : ''), ' — on ' + (sc ? sc + ' items' : '') + (sc && cats ? ' + ' : '') + (cats ? 'category ' + cats : ''));
    if (x.to) cond += T(' — لحد ' + x.to, ' — until ' + x.to);
    var nm = x.name && String(x.name).trim() && cond.indexOf(String(x.name).trim()) !== 0 ? String(x.name).trim() + ' — ' : '';
    return nm + cond;
  }
  function toastClear(h) { /* R78 (Nova #8): a toast (delete / undo / saved) never sits on the strip: when they would meet, the toast box is lifted above it */
    var tc = $('toastContainer'); if (!tc) return;
    if (!h || h.hidden || !tc.children.length) { if (tc.__nxLift) { tc.style.removeProperty('bottom'); tc.__nxLift = 0; } return; }
    if (tc.__nxLift) { tc.style.removeProperty('bottom'); }
    var a = tc.getBoundingClientRect(), b = h.getBoundingClientRect();
    if (a.width && b.width && a.left < b.right && a.right > b.left && a.bottom > b.top - 6) { var zz = tc.offsetHeight ? a.height / tc.offsetHeight : 1; tc.style.setProperty('bottom', Math.round((w.innerHeight - b.top + 10) / (zz || 1)) + 'px', 'important'); tc.__nxLift = 1; } else tc.__nxLift = 0;
  }
  function homePaint() {
    var h = $('nxHome'), tc = d.querySelector('.pos-root .table-container'), tb = $('invoiceTableBody'), bar = $('nxSaleBar'), root = d.documentElement;
    /* R75 (Nova #5): ONE fixed place — the free strip right under the pay column (total · discount · cash · confirm · receipt) — the same in an empty invoice, a running one and after going elsewhere and back; it never covers or moves a control */
    var pgv = $('novaPageView'), show = !!tc && !!tb && !!bar && d.body.dataset.activePage === 'sale' && bar.getClientRects().length > 0 && !(pgv && pgv.getClientRects().length) && !d.documentElement.classList.contains('nova-pur-open') && !d.querySelector('.modal.active,#novaSaleApproval,#nxStripReg:not([hidden])') && !['novaShelfLabels', 'novaRows'].some(function (id) { var e = $(id); return !!(e && e.getClientRects().length); }); /* R78 (Nova #8): never over the stock rows or the labels screen */
    if (root.style.getPropertyValue('--nx-hm-h')) root.style.removeProperty('--nx-hm-h');
    if (!show) { if (h) h.hidden = true; toastClear(null); return; }
    if (!h) { h = d.createElement('div'); h.id = 'nxHome'; h.setAttribute('role', 'note'); d.body.appendChild(h); }
    var of = offersNow(), c = cust();
    /* R77 (Nova #2): the strip is ALWAYS fully on screen: if the full text would run under the bottom edge it is rewritten shorter (one offer line + «+N»), then tightened — the TOP stays where it is, nothing moves */
    function mk(lv) { var html = '';
    if (of.length) { var nOf = lv >= 1 ? 1 : 2; of.slice(0, nOf).forEach(function (x, i) { html += '<span class="nx-hm on">' + T('عرض شغّال: ', 'Active offer: ') + E(offerFull(x)) + (lv >= 1 && of.length > 1 ? T(' — +' + (of.length - 1) + ' عروض تانية', ' — +' + (of.length - 1) + ' more offers') : '') + '</span>'; }); if (of.length > nOf && lv < 1) html += '<span class="nx-hm on">' + T('+' + (of.length - nOf) + ' عروض تانية', '+' + (of.length - nOf) + ' more offers') + '</span>'; }
    else html += '<span class="nx-hm nx-one" title="' + E(T('مفيش عروض شغّالة — بتتضاف من الإعدادات › العروض والكوبونات', 'No active offers — add them in Settings › Offers and coupons')) + '">' + T('مفيش عروض شغّالة', 'No active offers') + '</span>';
    if (c) { var bal = balance(c), nl = w.novaCartLines ? w.novaCartLines().length : 0; if (bal > 0) html += '<button type="button" class="nx-hm on nx-hm-btn" data-nx-pts="1" aria-pressed="' + (X.applied > 0 ? 'true' : 'false') + '"' + (nl ? '' : ' aria-disabled="true"') + '>' + (X.applied > 0 ? T('النقاط مستبدلة: −' + X.applied + ' ج.م من الإجمالي — اضغط للإلغاء', 'Points redeemed: −' + X.applied + ' EGP off the total — press to cancel') : T('نقاط ' + (c.name || 'العميل') + ': ' + bal + ' = ' + bal + ' ج.م خصم (لحد 10%) — ' + (nl ? 'اضغط للتطبيق' : 'ضيف صنف الأول'), 'Points ' + (c.name || 'customer') + ': ' + bal + ' = ' + bal + ' EGP off (up to 10%) — ' + (nl ? 'press to apply' : 'add an item first'))) + '</button>'; else html += '<span class="nx-hm on">' + T('نقاط ' + (c.name || 'العميل') + ': 0 — كل 10 ج.م شراء = نقطة', 'Points ' + (c.name || 'customer') + ': 0 — every 10 EGP bought = 1 point') + '</span>'; }
    else html += '<span class="nx-hm on nx-one" title="' + E(T('عميل نقدي: التسجيل بيكسبه نقطة لكل 10 ج.م (النقطة = جنيه خصم)', 'Cash customer: registering earns 1 point per 10 EGP (1 point = 1 EGP off)')) + '">' + T('عميل نقدي: نقطة لكل 10 ج.م عند التسجيل', 'Cash: 1 point per 10 EGP on signup') + '</span>';
      return html; }
    var html = mk(0), lvl = 0;
    function put(hh) { if (h.__k !== hh) { h.__k = hh; h.innerHTML = hh; } }
    h.hidden = false; h.classList.add('nx-hm-fill');
    var br = bar.getBoundingClientRect(), z = bar.offsetWidth ? br.width / bar.offsetWidth : 1;
    h.style.zoom = z === 1 ? '' : String(z); h.style.right = 'auto'; h.style.left = (br.left / z) + 'px'; h.style.width = (br.width / z) + 'px'; h.style.maxWidth = ''; h.style.top = ((br.bottom + 8) / z) + 'px';
    var lim = w.innerHeight - 6; h.classList.remove('nx-hm-tight'); put(html);
    toastClear(h);
    if (h.getBoundingClientRect().bottom > lim) { lvl = 1; html = mk(1); put(html); }
    if (h.getBoundingClientRect().bottom > lim) h.classList.add('nx-hm-tight');
  }
  /* R78 (Nova #8, root cause): the boot timer that re-painted the strip stops after 90 s and no observer watched the page switch, so after a while the strip stayed over the stock rows / labels. A cheap guard now runs every 400 ms and hides it the moment the sale screen is not the one in front. */
  function homeGuard(h0) { if (!h0 || h0.hidden) return; var pg = $('novaPageView'), bar = $('nxSaleBar'); if (d.body.dataset.activePage !== 'sale' || (pg && pg.getClientRects().length) || !bar || !bar.getClientRects().length || ['novaShelfLabels', 'novaRows'].some(function (id) { var e = $(id); return !!(e && e.getClientRects().length); })) { h0.hidden = true; toastClear(null); } }
  setInterval(function () { try { var h0 = $('nxHome'); homeGuard(h0); toastClear(h0 && !h0.hidden ? h0 : null); } catch (e) { /* toast not there */ } }, 400);
  try { new MutationObserver(function () { sched(); }).observe(d.body, { attributes: true, attributeFilter: ['data-active-page'] }); } catch (e) { /* no observer */ }
  d.addEventListener('click', function (e) { var b = e.target && e.target.closest && e.target.closest('#nxHome [data-nx-pts]'); if (b) { e.preventDefault(); togglePts(); } });
  /* R76 (Nova #10): a disabled control always has its reason in WORDS beside it — one line at the left of the customer row (nothing moves: the row keeps its height) */
  function whyPaint() {
    var row = $('nxCustLine'), el = $('nxCustWhy'); if (!row) return;
    var on = d.body.dataset.activePage === 'sale' && row.getClientRects().length > 0, G = {}, order = [];
    if (on) [['holdCurrentInvoice', 'تعليق', 'ضيف صنف الأول', 'Hold', 'Add an item first'], ['btnHeldInvoices', 'المعلّقة', 'مفيش فواتير معلّقة', 'Held', 'no held invoices'], ['btnSaleLabels', 'طباعة الاستعمال', 'ضيف صنف الأول', 'Usage print', 'Add an item first'], ['novaWaBtn', 'واتساب', 'ضيف صنف الأول', 'WhatsApp', 'Add an item first'], ['nxRcpt', 'إيصال آخر بيعة', 'لسه ما فيش بيعة', 'Last receipt', 'no sale yet']].forEach(function (x) { var b = $(x[0]); if (b && (b.disabled || b.getAttribute('aria-disabled') === 'true') && b.getClientRects().length) { var k = T(x[2], x[4]); if (!G[k]) { G[k] = []; order.push(k); } G[k].push(T(x[1], x[3])); } });
    if (!on || !order.length) { if (el) el.hidden = true; return; }
    if (!el) { el = d.createElement('div'); el.id = 'nxCustWhy'; el.setAttribute('role', 'note'); row.appendChild(el); }
    var t = T('معطّل دلوقتي — ', 'Off for now — ') + order.map(function (k) { return k + ': ' + G[k].join('، '); }).join(' · ');
    if (el.textContent !== t) el.textContent = t; el.hidden = false;
  }
  CSSX += '#nxCustLine{position:relative}#nxCustWhy{position:absolute;left:12px;right:auto;top:50%;transform:translateY(-50%);max-width:380px;font:600 12px/1.4 Cairo,sans-serif;color:#5b6672;pointer-events:none}#nxWhy[hidden]{display:none}';
  PASSES.push(whyPaint);
  PASSES.push(homePaint);
  (function () { var s = $('mainSearchInput'); if (s) ['input', 'focus', 'blur'].forEach(function (ev) { s.addEventListener(ev, function () { setTimeout(sched, 0); setTimeout(sched, 300); }); }); w.addEventListener('resize', sched); })();
  CSSX += '#nxHome{position:fixed;z-index:3;display:flex;flex-wrap:wrap;gap:8px;pointer-events:none;direction:rtl}#nxHome .nx-hm-btn{pointer-events:auto;cursor:pointer;border:1px solid #9cc3e0;text-align:start;font-family:inherit;min-height:44px}#nxHome .nx-hm-btn[aria-pressed=true]{background:#0b6ea8;color:#fff;border-color:#0b6ea8}#nxHome .nx-hm-btn[aria-disabled=true]{cursor:not-allowed;opacity:.8}#nxHome[hidden]{display:none}#nxHome .nx-hm{padding:6px 14px;border-radius:14px;background:#eef1f4;color:#3d4955;font:600 15px/1.45 Cairo,sans-serif}#nxHome .nx-hm.on{background:#e3eef7;color:#0a4467}#suggestionsBox .nx-sub2 .nx-pill{font-size:13px}#suggestionsBox .nx-pill.ok{background:#e6f5ec;color:#0f6b32;border:1px solid #a9d9bc}#nxHome b{font-weight:800}#nxHome.nx-hm-fill{gap:4px;flex-direction:column;flex-wrap:nowrap;box-sizing:border-box}#nxHome.nx-hm-fill .nx-hm{padding:2px 10px;font-size:14px;line-height:1.35;border-radius:10px}#nxHome.nx-hm-fill.nx-hm-tight{gap:3px}#nxHome.nx-hm-fill.nx-hm-tight .nx-hm{padding:1px 8px;font-size:12.5px;line-height:1.25}#nxHome.nx-hm-fill.nx-hm-tight .nx-hm-btn{min-height:32px}html .pos-root .invoice-table:not(#a#a){margin-bottom:var(--nx-hm-h,0px)}';

  /* ---------- R155 (Nova «الكاشير المستعجل», delivery): undo, one status strip, search, ONE dock for collect + details, honest numbers, Arabic validation, Escape, session pill ---------- */
  var UK = 'nova-rx-dlv-undo-v1', UQ = (function () { var a = J(UK, []); return Array.isArray(a) ? a.filter(function (x) { return x && (x.jobId || x.drv) && Date.now() - x.at < 6 * 3600000; }).slice(-5) : []; })();
  function uSave() { try { localStorage.setItem(UK, JSON.stringify(UQ.slice(-5))); } catch (e) { /* storage full: undo stays in memory */ } }
  function u0(v, j) { return { jobId: j.id, before: JSON.parse(JSON.stringify(j)), led: v.ledger.map(function (x) { return x.id; }), no: j.invoiceNo, cust: j.customer || '' }; }
  var PIN = null; /* the card an action just changed stays where it is (in its new state) until the filter changes or the list is refreshed: the cards under the cashier's finger never jump */
  function curFilter() { var v = $('novaDlvView'), o = v && v.querySelector('.dlv-f.on'); return o ? o.getAttribute('data-dlv-filter') : 'open'; }
  function u1(U, kind, extra) { /* called right after ldPut: what this one action changed, so ONE press puts it all back */
    var v = ldGet(), j = v.jobs.filter(function (x) { return x.id === U.jobId; })[0]; if (!j) return null;
    var e = { id: 'U' + Date.now().toString(36), at: Date.now(), kind: kind, jobId: U.jobId, no: U.no, cust: U.cust, before: U.before, led: v.ledger.filter(function (x) { return U.led.indexOf(x.id) < 0; }).map(function (x) { return x.id; }), after: { st: j.status, c: r2(j.collect), g: r2(j.got) }, a: r2(extra && extra.a), credit: extra && extra.credit || null };
    UQ.push(e); if (UQ.length > 5) UQ.shift(); uSave(); PIN = { id: U.jobId, f: curFilter() }; return e;
  }
  function apNow() { var k = K(), ss = k && k.sess ? k.sess() : null; return ss ? (ss.mgr ? exec() : ss.shAp || '') : ''; } /* who approved the session this action ran under (not the cashier) */
  /* R164 3: the undo window is 10 MINUTES (it was 30, and written nowhere). Why 10: a wrong amount / wrong driver is noticed while the driver is still at the counter or in the next few orders; beyond that the money has moved on and a one-press undo is a risk for the custody. It is written next to every undo button. After the window the undo is NOT gone: it asks a NEW approval (the same name approval as every other money action) and is logged with that approver. */
  var UW = 10 * 60000, UWT = '10';
  function uOpen(e) { return Date.now() - e.at < UW; }
  function uMoney(e) { return e.kind === 'drv' || Number(e.a) > 0 || !!e.credit || !!(e.led && e.led.length && e.kind !== 'out'); }
  function uGate(e, go) { /* R165 3: an undo of a MONEY movement asks a fresh approval every time (window or not); a non-money undo (send-out) only after the window */
    if (uOpen(e) && !uMoney(e)) return go('');
    var NA = w.novaSaleApproval; if (!NA || !NA.request) { say(T('التراجع بعد المهلة محتاج اعتماد، والاعتماد مش متاح دلوقتي.', 'An undo after the window needs an approval, which is not available now.'), 'error'); return false; }
    NA.request({ title: T('اعتماد صاحب / مدير', 'Owner / manager approval'), message: T('تراجع عن ' + undoName(e) + (uOpen(e) ? '' : ' بعد انتهاء مهلة التراجع (' + UWT + ' دقايق)') + ': تراجع حركة فلوس بيطلب اعتماد جديد كل مرة، وبيتسجّل باسم المعتمد.', 'Undo of ' + undoName(e) + (uOpen(e) ? '' : ' after the ' + UWT + '-minute window') + ': undoing a money movement asks a new approval every time and is logged under the approver.'), reason: '' }).then(function (ap) { /* a FRESH approval every time: the open session's approval does not cover an undo of money */
      if (!ap) { say(T('التراجع ما اتنفّذش — الاعتماد اتلغى.', 'Undo not done — the approval was cancelled.'), 'error'); return; }
      if (!UQ.some(function (y) { return y.id === e.id; })) { say(T('العملية دي اتراجعت قبل كده — مفيش حاجة تتغيّر.', 'Already undone — nothing changes.'), 'error'); return; }
      go(ap.approvedBy || '');
    });
    return true;
  }
  function undoName(e) { return e.kind === 'drv' ? T('تحصيل ' + M(e.a) + ' ج.م من الطيار «' + e.name + '»', 'collection of ' + M(e.a) + ' EGP from driver «' + e.name + '»') : '#' + e.no + (e.cust ? ' — ' + e.cust : ''); }
  /* R162 7: every collection line of the driver log carries its own undo (one press, in place) for as long as it can be undone; when it cannot, the line says why */
  /* R163 2: the undo of the newest driver collection is ALSO a 48 px button pinned to the bottom edge of the rail (sticky): the driver log sits far below the status list, and the rail scrolls — the button is on screen at EVERY scroll position of the rail, 1366 and 1920 alike */
  function custUndo(v, bl) {
    var rail = v.querySelector('.dlv-rail'); if (!rail) return;
    var e = null, i; if (!bl) for (i = UQ.length - 1; i >= 0; i--) if (UQ[i].kind === 'drv') { e = UQ[i]; break; }
    var ws = e && uOpen(e) ? 'in' : 'late', cur = rail.querySelector(':scope > .nx-undock'); if (cur && e && cur.firstChild && cur.firstChild.getAttribute('data-nx-lundo') === e.id && cur.firstChild.getAttribute('data-nx-w') === ws && cur === rail.lastElementChild) return; if (cur) cur.remove(); if (!e) return;
    var dk = d.createElement('div'), bt = d.createElement('button'); dk.className = 'nx-undock'; bt.type = 'button'; bt.className = 'dlv-btn nx-lu nx-cu'; bt.setAttribute('data-nx-lundo', e.id); bt.setAttribute('aria-label', T('تراجع عن ' + undoName(e), 'Undo ' + undoName(e)));
    bt.setAttribute('data-nx-w', ws); bt.innerHTML = '<span>↶ ' + T('تراجع آخر تحصيل', 'Undo last collection') + ' <small dir="ltr">' + M(e.a) + '</small></span><em class="nx-uw">' + (ws === 'in' ? T('مهلة ' + UWT + ' د — التراجع باعتماد جديد', 'Window ' + UWT + ' min — undo needs a new approval') : T('انتهت مهلة الـ ' + UWT + ' د — التراجع باعتماد جديد', 'Window of ' + UWT + ' min is over — new approval')) + '</em>'; dk.appendChild(bt); rail.appendChild(dk);
  }
  function lundo(match, reversed) {
    if (reversed) return '';
    var e = null, i; for (i = UQ.length - 1; i >= 0; i--) if (UQ[i].kind === 'drv' && match(UQ[i])) { e = UQ[i]; break; }
    if (!e) return '<span class="nx-lr">' + T('التراجع انتهى', 'Undo is over') + '</span>';
    var inw = uOpen(e);
    return '<button type="button" class="dlv-btn nx-lu" data-nx-lundo="' + E(e.id) + '" aria-label="' + E(T('تراجع عن ' + undoName(e) + (inw ? ' — مهلة ' + UWT + ' دقايق' : ' — بعد المهلة، باعتماد جديد'), 'Undo ' + undoName(e) + (inw ? ' — ' + UWT + '-minute window' : ' — after the window, new approval'))) + '">↶ ' + T('تراجع', 'Undo') + ' <small>' + (inw ? T('(باعتماد · ' + UWT + ' د)', '(approval · ' + UWT + ' min)') : T('(باعتماد · بعد المهلة)', '(approval · after window)')) + '</small></button>';
  }
  function uDrv(drv, name, a, meth, ledId) { /* a collection from a driver (partial or full): one press puts the custody back */
    var e = { id: 'U' + Date.now().toString(36), at: Date.now(), kind: 'drv', drv: drv, name: name, a: r2(a), meth: meth, led: [ledId], no: '', cust: '' };
    UQ.push(e); if (UQ.length > 5) UQ.shift(); uSave(); return e;
  }
  /* a driver on the real server: the settlement is sent with its own key; the answer carries the settlement id, which the undo sends back as a compensating entry (the server ledger stays append-only) */
  function srvColl(drv, nm, amt, mth, note) {
    var nd = w.novaDelivery; if (!nd || !nd.req) return;
    nd.req('POST', 'settle', { driverId: drv, amount: amt, note: note, key: 'tk-' + drv + '-' + Date.now() }).then(function (r) {
      if (r && r.status === 200 && r.j && r.j.settlement) { var e = uDrv(drv, nm, amt, mth, ''); e.srv = r.j.settlement.id; uSave(); if (SLG[drv]) SLG[drv].at = 0; say(T('اتسجّل تحصيل ' + M(amt) + ' ج.م من الطيار «' + nm + '» — العهدة بقت ' + M((r.j.custody.outstanding || 0) / 100) + ' ج.م.', 'Recorded ' + M(amt) + ' EGP from «' + nm + '» — custody is now ' + M((r.j.custody.outstanding || 0) / 100) + '.'), 'ok', true); }
      else say((r && r.j && r.j.message_ar) || T('مش متوصلين بالسيرفر. التحصيل ما اتسجّلش.', 'Server unreachable. The collection was not recorded.'), 'error');
      if (nd.load) nd.load();
    });
  }
  /* the cash history of a REAL-server driver (what was recorded, what was reversed — each reversal linked to its original) */
  var SLG = {};
  function srvLine(e, rows) {
    var tm = function (x) { return new Date(x * 1000).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }); }, h;
    if (e.reverses) { var o = rows.filter(function (y) { return y.id === e.reverses; })[0]; h = '<b dir="ltr">-' + M(e.amount / 100) + '</b><span>' + T('تراجع عن التحصيل', 'Undo of the collection') + (o ? ' (' + T('الأصلي ', 'original ') + '<span dir="ltr">' + tm(o.at) + '</span>)' : '') + '</span><span dir="ltr">' + tm(e.at) + '</span>'; if (e.approver) h += '<span class="nx-lp">' + T('اعتمد (مدير): ', 'approved (manager): ') + '<bdi>' + E(e.approver) + '</bdi></span>'; }
    else { var seg = String(e.note || '').split(' — '), ap = (String(e.note || '').match(/اعتمد:\s*(.+)$/) || [])[1] || '', done = rows.some(function (y) { return y.reverses === e.id; }); h = '<b dir="ltr">' + M(e.amount / 100) + '</b><span>' + E(seg.length > 2 ? seg[1] : T('تحصيل', 'Collection')) + (done ? ' · ' + T('اتراجع عنه', 'reversed') : '') + '</span><span dir="ltr">' + tm(e.at) + '</span>' + lundo(function (u) { return u.srv === e.id; }, done); if (ap) h += '<span class="nx-lp">' + T('اعتمد: ', 'approved: ') + '<bdi>' + E(ap) + '</bdi>' + (e.actor ? ' · ' + T('نفّذ: ', 'done by: ') + '<bdi>' + E(e.actor) + '</bdi>' : '') + '</span>'; else if (e.actor) h += '<span class="nx-lp">' + T('نفّذ: ', 'done by: ') + '<bdi>' + E(e.actor) + '</bdi></span>'; }
    if (e.reverses && e.actor) h += '<span class="nx-lp">' + T('نفّذ: ', 'done by: ') + '<bdi>' + E(e.actor) + '</bdi></span>';
    return '<li' + (!e.reverses && rows.some(function (y) { return y.reverses === e.id; }) ? ' class="nx-und"' : '') + '>' + h + '</li>';
  }
  function srvLedgerPaint(v, bl) {
    var nd = w.novaDelivery; if (!nd || !nd.req || bl) return;
    [].forEach.call(v.querySelectorAll('.dlv-drv'), function (c) {
      var b = c.querySelector('[data-dlv-act=settle][data-driver],[data-nx-coll][data-driver]'); if (!b || c.hasAttribute('data-nx-ld')) return; var id = b.getAttribute('data-driver'); if (!id || String(id).indexOf('LD-') === 0) return;
      var g = SLG[id] || (SLG[id] = { at: 0, rows: null, busy: false });
      if (!g.busy && Date.now() - g.at > 20000) { g.busy = true; nd.req('GET', 'driver/ledger?driverId=' + encodeURIComponent(id)).then(function (r) { g.busy = false; g.at = Date.now(); if (r && r.status === 200 && r.j && r.j.entries) { g.rows = r.j.entries; sched(); } }, function () { g.busy = false; g.at = Date.now(); }); }
      var ul = c.querySelector('ul.nx-ll'); if (!ul) { ul = d.createElement('ul'); ul.className = 'nx-ll'; ul.setAttribute('data-nx-sl', '1'); c.appendChild(ul); } /* R160 1: the history box is always there (fixed height) — the first line arriving never grows the card */
      if (!g.rows || !g.rows.length) { if (ul.__k !== '0') { ul.__k = '0'; ul.innerHTML = '<li class="nx-ll0">' + T('مفيش تحصيلات لسه', 'No collections yet') + '</li>'; } return; }
      var key = g.rows.map(function (x) { return x.id; }).join(',') + '|' + UQ.length + '|' + (UQ.some(function (u) { return u.kind === 'drv'; }) ? Math.floor(Date.now() / 60000) : 0); if (ul.__k !== key) { ul.__k = key; ul.innerHTML = g.rows.slice(0, 3).map(function (e) { return srvLine(e, g.rows); }).join(''); }
    });
  }
  function undoSrv(e, apn) {
    var nd = w.novaDelivery; if (!nd || !nd.req) return false;
    nd.req('POST', 'settle/reverse', { settlementId: e.srv, key: 'un-' + e.srv, approver: apn || apNow() }).then(function (r) {
      if (r && r.status === 200 && r.j && r.j.reversal) {
        UQ = UQ.filter(function (y) { return y.id !== e.id; }); uSave(); if (SLG[e.drv]) SLG[e.drv].at = 0;
        var k = K(); if (k && k.record) { if (k.KIND && !k.KIND.colu) k.KIND.colu = ['تراجع عن تحصيل من طيار', 'Driver collection undone']; k.record(['colu', { r: e.name + ' — ' + collLabel(e.meth) + (apn && !uOpen(e) ? ' — بعد المهلة' : '') + (e.ap0 ? ' — اعتماد الحركة الأصلية: ' + e.ap0 : ''), a: e.a, by: exec(), ap: apn || apNow() }, Date.now()]); }
        say(T('رجّعنا تحصيل ' + M(e.a) + ' ج.م من الطيار «' + e.name + '» — العهدة رجعت ' + M((r.j.custody.outstanding || 0) / 100) + ' ج.م. (قيد تعويضي في سجل السيرفر)', 'Undone: ' + M(e.a) + ' EGP from «' + e.name + '» — custody is back to ' + M((r.j.custody.outstanding || 0) / 100) + '. (compensating entry on the server ledger)'), 'ok');
      } else { if (r && r.status === 409) { UQ = UQ.filter(function (y) { return y.id !== e.id; }); uSave(); } say((r && r.status === 404) ? T('السيرفر لسه ما فيهوش التراجع — ما اتغيّرش حاجة.', 'The server does not support undo yet — nothing changed.') : ((r && r.j && r.j.message_ar) || T('مش متوصلين بالسيرفر — ما اتغيّرش حاجة.', 'Server unreachable — nothing changed.')), 'error'); }
      if (nd.load) nd.load();
    });
    return true;
  }
  function undoDrv(e, apn) {
    if (e.srv) return undoSrv(e, apn);
    var v = ldGet(), x = v.ledger.filter(function (y) { return y.id === e.led[0]; })[0];
    if (!x || v.ledger.some(function (y) { return y.undo === x.id; })) { UQ = UQ.filter(function (y) { return y.id !== e.id; }); uSave(); say(T('التحصيل ده اتراجع قبل كده أو مش موجود — مفيش حاجة تتغيّر.', 'That collection was already undone or is gone — nothing changes.'), 'error'); return false; }
    v.ledger.push({ id: 'LL-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), driverId: x.driverId, driverName: x.driverName, kind: 'settle', amount: -r2(x.amount), method: x.method, by: exec(), ap: apn || apNow(), at: Date.now(), undo: x.id });
    ldPut(v); UQ = UQ.filter(function (y) { return y.id !== e.id; }); uSave();
    var k = K(); if (k && k.record) { if (k.KIND && !k.KIND.colu) k.KIND.colu = ['تراجع عن تحصيل من طيار', 'Driver collection undone']; k.record(['colu', { r: e.name + ' — ' + collLabel(e.meth) + (apn && !uOpen(e) ? ' — بعد المهلة' : '') + (x.ap ? ' — اعتماد الحركة الأصلية: ' + x.ap : ''), a: r2(x.amount), by: exec(), ap: apn || apNow() }, Date.now()]); }
    say(T('رجّعنا تحصيل ' + M(x.amount) + ' ج.م من الطيار «' + e.name + '» — العهدة رجعت ' + M(ldCustody(x.driverId)) + ' ج.م.', 'Undone: ' + M(x.amount) + ' EGP collection from «' + e.name + '» — custody is back to ' + M(ldCustody(x.driverId)) + '.'), 'ok'); sched(); return true;
  }
  function undoLast() { var e = UQ[UQ.length - 1]; if (!e) { say(T('مفيش عملية توصيل تتراجع دلوقتي.', 'No delivery action to undo.'), 'error'); return false; } return uGate(e, function (apn) { return undoLast0(apn); }); }
  function undoLast0(apn) {
    var e = UQ[UQ.length - 1]; if (!e) { say(T('مفيش عملية توصيل تتراجع دلوقتي.', 'No delivery action to undo.'), 'error'); return false; }
    if (e.kind === 'drv') return undoDrv(e, apn);
    var v = ldGet(), j = v.jobs.filter(function (x) { return x.id === e.jobId; })[0];
    if (!j || j.status !== e.after.st || r2(j.collect) !== e.after.c || r2(j.got) !== e.after.g) { UQ.pop(); uSave(); say(T('الطلب ' + undoName(e) + ' اتغيّر بعد العملية دي — مينفعش يتراجع تلقائي.', 'Order ' + undoName(e) + ' changed after that action — it cannot be undone automatically.'), 'error'); return false; }
    if (e.credit) { /* the debt that was written goes back first: when it cannot be reversed nothing else changes */
      try { var L = ledgerOf(); if (!L) throw new Error('no ledger'); L.collect({ id: 'dlvu-' + e.id, customerId: e.credit.customerId, amount: e.credit.amount, method: 'return' }); }
      catch (er) { say(T('ما قدرناش نرجّع الآجل على العميل — التراجع اتلغى.', 'Could not reverse the customer credit — undo cancelled.'), 'error'); return false; }
    }
    var ix = v.jobs.indexOf(j), pdrv = e.kind === 'out' ? String(j.driverId || '') : ''; v.jobs[ix] = e.before; /* R191 6: pdrv = the driver this send-out used; the undo keeps him on the card (assigned, not sent) */
    v.ledger.filter(function (x) { return e.led.indexOf(x.id) >= 0 && x.kind === 'collect' && Number(x.amount) > 0 && !x.undo; }).forEach(function (x) { /* append-only: the custody entry stays, an opposite one is added */
      v.ledger.push({ id: 'LL-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), driverId: x.driverId, driverName: x.driverName, kind: 'collect', amount: -r2(x.amount), method: x.method, by: exec(), ap: '', at: Date.now(), invoiceNo: x.invoiceNo, undo: x.id });
    });
    ldPut(v); UQ.pop(); uSave(); PIN = null; if (pdrv) DRVSEL[j.id] = pdrv;
    dcLog('dlvu', ['تراجع عن عملية توصيل', 'Delivery action undone'], e.before, e.a, apn || '', T('الطلب رجع لحالته قبل العملية', 'The order is back as it was') + (apn && !uOpen(e) ? T(' — بعد مهلة التراجع، باعتماد', ' — after the window, approved') : apn ? T(' — باعتماد جديد', ' — new approval') : ''));
    DC = null; DT = null; say(T('رجّعنا الطلب ' + undoName(e) + ' لحالته قبل ' + (e.kind === 'out' ? 'التطليع' : e.kind === 'collect' ? 'التحصيل' : 'التسليم') + '.', 'Order ' + undoName(e) + ' is back as it was before the ' + (e.kind === 'out' ? 'send-out' : e.kind === 'collect' ? 'collection' : 'delivery') + '.'), 'ok'); sched();
    return true;
  }
  w.__nxDlvUndo = undoLast;
  /* ---- one status strip in the sticky head: replaces the toasts on this page (one at a time, never over the header) ---- */
  var SAY = null, SAYT = 0, QHID = ''; /* R163 4: QHID = the last-action entry whose strip the cashier closed (the strip comes back only for a newer action) */
  function say(msg, kind, undo) { var u15 = !!undo && kind !== 'error'; SAY = { m: msg, k: kind || '', u: !!undo, at: Date.now() }; clearTimeout(SAYT); SAYT = setTimeout(function () { SAY = null; sched(); }, kind === 'error' ? 9000 : u15 ? 20000 : 4500); sched(); }
  function lastU() { var e = UQ[UQ.length - 1]; return e && uOpen(e) ? e : null; }
  function toolsPaint(v, head, banner, bl) {
    var hint = head.querySelector('.dlv-hint'), hs = $('nxDlvHs'); if (!hs) { hs = d.createElement('div'); hs.id = 'nxDlvHs'; hs.innerHTML = '<div id="nxDlvSes"></div><div id="nxDlvSrv"></div>'; } /* R185: the status strip (approval session · sync warning · details) lives UNDER the search bar, not in the head */
    var bar = $('nxDlvBar'); if (!bar) { bar = d.createElement('div'); bar.id = 'nxDlvBar'; bar.innerHTML = '<div id="nxDlvSay" role="status" aria-live="polite"></div>'; }
    if (!SB) SB = sbBuild(); if (SB.parentNode !== bar) bar.insertBefore(SB, bar.firstChild);
    if (hs.previousElementSibling !== bar) bar.insertAdjacentElement('afterend', hs);
    if (head.nextElementSibling !== bar) { var f = d.activeElement === SB.querySelector('input'); head.insertAdjacentElement('afterend', bar); var inp = SB.querySelector('input'); if ((f || SBF) && d.activeElement !== inp) { try { inp.focus({ preventScroll: true }); inp.setSelectionRange(inp.value.length, inp.value.length); } catch (e) { /* kept */ } } }
    var us = lastU(), usP = us && us.id !== QHID ? us : null, sy = $('nxDlvSay'), sk = (SAY ? SAY.at + SAY.k : '') + '|' + (us ? us.id : '') + (usP ? 'p' : '') + (SAY && SAY.u ? 'u' : '') + (bl ? 'b' : ''), sx = '<button type="button" class="dlv-btn nx-sy-x" data-nx-sayx="1" aria-label="' + E(T('إخفاء الشريط', 'Hide this strip')) + '" title="' + E(T('إخفاء الشريط — التراجع يفضل في سجل الطيار وCtrl+Z', 'Hide this strip — undo stays in the driver log and Ctrl+Z')) + '">✕</button>';
    if (sy.__k !== sk) {
      sy.__k = sk;
      if (SAY) sy.innerHTML = '<span class="nx-sy ' + (SAY.k === 'error' ? 'bad' : 'ok') + '"><span class="nx-sy-t">' + E(SAY.m) + '</span>' + (SAY.u && us ? '<button type="button" class="dlv-btn nx-sy-u" data-nx-u155="1" aria-label="' + E(T('تراجع عن ' + undoName(us), 'Undo ' + undoName(us))) + '">' + T('تراجع', 'Undo') + ' <small>' + T('(' + UWT + ' د)', '(' + UWT + ' min)') + '</small></button>' : '') + sx + '</span>';
      else if (usP && !bl) sy.innerHTML = '<button type="button" class="dlv-btn nx-sy-q" data-nx-u155="1" aria-label="' + E(T('تراجع آخر عملية: ' + undoName(us), 'Undo last action: ' + undoName(us))) + '"><span class="nx-sy-i" aria-hidden="true">↶</span> ' + T('تراجع آخر عملية', 'Undo last action') + ' <small>' + E(undoName(us)) + '</small> <small>' + T('· مهلة ' + UWT + ' دقايق', '· ' + UWT + ' min') + '</small> <kbd>Ctrl+Z</kbd></button>' + sx;
      else sy.innerHTML = '<button type="button" class="dlv-btn nx-sy-0" disabled aria-disabled="true" title="' + E(T('مفيش عملية تتراجع دلوقتي', 'Nothing to undo right now')) + '" aria-label="' + E(T('تراجع — مفيش عملية تتراجع دلوقتي', 'Undo — nothing to undo right now')) + '"><span class="nx-sy-i" aria-hidden="true">↶</span><span>' + T('تراجع', 'Undo') + '</span></button>';
    }
    /* the approval session: who, how long is left (from early on), one press to renew, «قفل» — instead of the floating pill over the cards */
    var ss = K() && K().sess ? K().sess() : null, se = $('nxDlvSes'), key = 'none', low = false;
    if (ss && !ss.mgr) { low = ss.open && ss.left < 120000; key = ss.open ? 'o|' + ss.shAp + '|' + (low ? 'low' : 'ok') : 'l'; }
    if (se.__k !== key) {
      se.__k = key; se.className = key === 'l' ? 'lock' : low ? 'low' : '';
      if (key === 'none') se.innerHTML = '';
      else if (key === 'l') se.innerHTML = '<span class="nx-se-t">' + T('التفاصيل مقفولة', 'Details are locked') + '</span><button type="button" class="dlv-btn pri" data-nx-unlock155="1">' + T('افتح العهدة والتحصيل', 'Unlock custody and collection') + '</button>';
      else se.innerHTML = '<span class="nx-se-t">' + T('اعتماد العهدة: ', 'Custody approved: ') + '<b>' + E(ss.shAp) + '</b> · ' + T('بيتقفل بعد ', 'locks in ') + '<span class="nx-se-c" data-nx-left data-nx-clk="1" dir="ltr">' + (w.__nxClkF || w.__nxFmtLeft)(ss.left) + '</span></span>' + (low ? '<button type="button" class="dlv-btn pri" data-nx-renew155="1">' + T('جدّد', 'Renew') + '</button>' : '') + '<button type="button" class="dlv-btn" data-nx-lock="1" aria-label="' + E(T('قفل اعتماد العهدة والتحصيل', 'Lock the custody and collection approval')) + '">' + T('قفل', 'Lock') + '</button>';
    }
    var sv = $('nxDlvSrv'), pn = 0, pr = 0, prS = 0, prO = 0; try { pn = (w.novaDelivery.outbox() || []).length; } catch (e3) { /* kept */ } /* R165 6: the count is every money movement that exists ONLY on this device: the delivery outbox + every line of the local driver ledger (a collection, a handover, and the compensating line an undo adds). An undone collection is TWO lines whose net is zero — the strip says so. */ try { var lv = ldGet(); lv.ledger.forEach(function (y) { pn++; if (y.undo) { pr++; if (y.kind === 'settle') prS++; else prO++; } }); lv.jobs.forEach(function (j) { (j.adj || []).forEach(function (a2) { pn++; if (a2.kind === 'undo') { pr++; prO++; } }); }); /* R177 3: «تراجع» = ONE reversal pair (a movement + its undo line); prS = the ones inside the drivers' collection lists, prO = the rest (order adjustments) */ } catch (e4) { /* kept */ } var bk = (banner ? banner.k : '') + '|' + pn + '|' + pr + '|' + prS + (banner || pn ? 'v' : ''); if (sv.__k !== bk) { sv.__k = bk; sv.innerHTML = banner || pn ? '<span class="nx-sv-w">' + (pn ? '<span class="nx-sv-n" role="status" title="' + E(T(pn + ' حركة مالية محفوظة على الجهاز ده بس لحد ما تتزامن مع السيرفر' + (pr ? ' — منها ' + pr + ' تراجع (كل تراجع = حركة + تراجعها، صافيهم صفر)' : ''), pn + ' money movements are saved on this device only until they sync' + (pr ? ' — ' + pr + ' of them are undo lines that offset an earlier one (net zero)' : ''))) + '">' + T(pn + ' حركة على الجهاز', pn + ' on this device') + '</span>' : '') + (pr ? '<span class="nx-sv-t nx-sv-p">' + '<span title="' + E(T('كل تراجع = حركة + تراجعها، صافيهم صفر ومش بيغيّر العهدة. اللي في قوايم الطيارين متخفي منها بنفس العدد (اتخفّى K تراجع)، واللي في حركات الطلبات (تعديل/إلغاء/مرتجع) مش في قوايم الطيارين.', 'Each reversal = a movement + its undo line, net zero, custody unchanged. Those in the drivers\' lists are folded away from them by the same number; those in order movements (edit / cancel / return) are not in the drivers\' lists.')) + '">' + T('منها ' + pr + ' تراجع (صافيهم صفر)' + (prS ? ' — ' + prS + ' في قوايم الطيارين' : '') + (prO ? (prS ? ' و' : ' — ') + prO + ' في حركات الطلبات' : ''), pr + ' reversal' + (pr > 1 ? 's' : '') + ' (net zero)' + (prS ? ' — ' + prS + ' in the drivers\' lists' : '') + (prO ? (prS ? ' and ' : ' — ') + prO + ' in order movements' : '')) + '</span></span>' : banner ? '<span class="nx-sv-t" title="' + E(banner.tip) + '">' + T('السيرفر مش متاح', 'Server unreachable') + '</span>' : '') + '</span>' + (banner ? '<button type="button" class="dlv-btn" data-dlv-act="reload">' + T('حاول تاني', 'Retry') + '</button>' : '') : ''; }
    if (sv.nextElementSibling === null && se.nextElementSibling === sv) se.parentNode.insertBefore(sv, se); /* the session pill (and its قفل) is the LAST item: nothing that appears or disappears on its right can move it */
  }
  /* ---- the numbers on a card add up in front of the cashier: items + delivery = total · paid + credit + door = total ---- */
  function srvJob(sj) { /* a server-board order in the shape of a local one (the server counts in piastres) */
    var b = srvBoard(), dr = ((b && b.drivers) || []).filter(function (x) { return x.id === sj.driverId; })[0], loc = ldGet().jobs.filter(function (x) { return x.id === 'srv-' + sj.id; })[0] || null;
    var o = { id: 'srv-' + sj.id, srv: 1, customerId: sj.customerId || '', invoiceId: sj.invoiceId || '', invoiceNo: String(sj.invoiceNo), customer: sj.customer || '', phone: sj.phone || '', address: sj.address || '', total: r2((Number(sj.total) || 0) / 100), fee: 0, collect: r2(((sj.status === 'delivered' ? 0 : Number(sj.collect)) || 0) / 100), got: r2((Number(sj.collected) || 0) / 100), pay: [], driverId: sj.driverId || '', driverName: dr ? dr.name : '', status: sj.status === 'delivered' ? 'delivered' : sj.status === 'out' || sj.status === 'assigned' ? 'out' : 'waiting', at: (sj.createdAt || 0) * 1000, outAt: (sj.pickedAt || 0) * 1000, doneAt: (sj.doneAt || 0) * 1000 };
    if (loc) { o.collect = r2(loc.collect); o.got = r2((Number(loc.got) || 0) + o.got); o.toCredit = loc.toCredit; o.waived = loc.waived; if (loc.adj && loc.adj.length) { o.adj = loc.adj; o.address = loc.address; o.feeNow = loc.feeNow; o.feeDelta = loc.feeDelta; o.retVal = loc.retVal; o.retQty = loc.retQty; o.refundDue = loc.refundDue; o.crCut = loc.crCut; o.mirror = loc.mirror; o.cancelAt = loc.cancelAt; if (loc.status === 'cancelled') { o.status = 'cancelled'; o.collect = 0; o.doneAt = 0; } } }
    return o;
  }
  function saleOf(no) { try { var l = w.novaSales.list(); for (var i = l.length - 1; i >= 0; i--) if (String(l[i].number) === String(no)) return l[i]; } catch (e) { /* no sale on this device */ } return null; }
  function eqOf(j, sale) {
    sale = sale || saleOf(j.invoiceNo);
    var tn = sale && Array.isArray(sale.tenders) && sale.tenders.length ? sale.tenders.map(function (x) { return { m: x.method, a: r2(x.amount) }; }) : (j.pay || []), paid = 0, credit = 0, cod = 0, pm = [];
    tn.forEach(function (x) { var a = r2(x.a); if (x.m === 'credit') credit += a; else if (x.m === 'cod') cod += a; else if (a > 0) { paid += a; pm.push(payLbl(x.m) + ' ' + M(a)); } });
    credit = r2(Math.max(0, credit - (Number(j.crCut) || 0))); /* R167 2: a return that reduced the customer's credit */
    var got = r2(j.got), tc = r2(j.toCredit), wv = r2(j.waived), left = r2(j.collect), door = r2(left + got + tc + wv); if (!(door > 0) && cod > 0 && !got) door = r2(cod);
    var fee = r2(sale && sale.deliveryFee != null ? sale.deliveryFee : j.fee), total = r2(sale ? sale.total : j.total); if (!(total > 0)) total = r2(paid + credit + door);
    if (!sale && !(j.pay && j.pay.length) && total > 0 && !(paid + credit > 0)) paid = r2(Math.max(0, total - door)); /* a server order carries no tender list: what is not due at the door was paid before */
    /* R159 6: the door part is what the driver collects; a register tender that mirrors it (cash booked for the very amount that is also due at the door) is the SAME money seen twice — it is not added again, and it is no alarm */
    var exs = r2(paid + credit + door - total), dup = 0; if (door > 0 && paid > 0 && ((exs > 0.004 && Math.abs(paid - door) < 0.005 && Math.abs(r2(paid + credit) - total) < 0.005) || (j.mirror && paid + credit <= total + 0.005))) { dup = paid; paid = 0; pm = []; } /* R167 1: j.mirror = the cash tender IS the door amount (marked when the order was first edited), so a fee edit keeps it the same money */
    /* R165 5: the equation of EVERY order closes with every part on its own line: items (list price) + delivery − discount (± one named residual) = total. A fee that was never recorded on the invoice is derived from the difference and says so; a leftover that nothing explains shows as its own «فرق» line instead of hiding. */
    var ls = sale && Array.isArray(sale.lines) ? sale.lines : null, S = null, disc = sale ? r2(Number(sale.discount) || 0) : 0, feeRec = !!sale && sale.deliveryFee != null || Number(j.fee) > 0, resid = 0, derived = false;
    if (ls && ls.length) { var okL = true, sm = 0; ls.forEach(function (l) { var pr = Number(l.price != null ? l.price : l.unitPrice), qy = Number(l.qty != null ? l.qty : l.quantity != null ? l.quantity : 1); if (!isFinite(pr) || !isFinite(qy)) okL = false; else sm += pr * qy; }); if (okL) S = r2(sm); }
    if (S == null) S = r2(Math.max(0, total - fee + disc));
    else { var imp = r2(total - (S - disc)); if (feeRec) resid = r2(imp - fee); else if (imp > 0.004) { fee = imp; derived = true; } else resid = imp; }
    if (Math.abs(resid) < 0.005) resid = 0;
    var ret = r2(Number(j.retVal) || 0), refund = r2(Number(j.refundDue) || 0), fd = r2(Number(j.feeDelta) || 0); if (j.feeNow != null) { fee = r2(Number(j.feeNow)); derived = false; } total = r2(total - ret + fd);
    return { ret: ret, refund: refund, dup: dup, items: S, disc: disc, resid: resid, feeDerived: derived, fee: fee, total: total, paid: r2(paid), pm: pm, credit: r2(credit), door: door, got: got, tc: tc, wv: wv, left: left, diff: r2(total - paid - credit - door) };
  }
  function eqHtml(j, sale, full) { return spc(eqHtml0.apply(this, arguments)); }
  function eqHtml0(j, sale, full) {
    var q = eqOf(j, sale), row = function (l, n, c) { return '<div' + (c ? ' class="' + c + '"' : '') + '><dt>' + l + '</dt><dd><bdi dir="ltr">' + M(n) + '</bdi></dd></div>'; }, sum = r2(q.paid + q.credit + q.door - q.refund), gap = r2(sum - q.total), okS = Math.abs(gap) < 0.005;
    var door = []; if (q.got > 0) door.push(T('اتحصّل عند الباب ', 'collected at the door ') + M(q.got)); else if (j.status === 'delivered') { var dd = 0; try { dd = r2(w.__nxPayTxt(j).due || 0); } catch (e5) { dd = 0; } if (dd > 0) door.push(T('اتحصّل عند الباب ', 'collected at the door ') + M(dd)); } /* R177 5: the hero says «اتحصّل عند الباب X» — the status line names the same amount */ if (q.tc > 0) door.push(T('آجل ', 'credit ') + M(q.tc)); if (q.wv > 0) door.push(T('اتعفى ', 'waived ') + M(q.wv)); if (door.length && full) door.push(T('لسه ', 'still due ') + M(q.left)); /* the card's hero IS «still due» */
    var st = okS ? '✓ ' + T('الحساب مظبوط', 'The numbers add up') + (door.length ? ' · ' + door.join(' · ') : q.dup > 0 ? ' · ' + T('تحصيل الباب متسجّل كاش كمان على الفاتورة', 'the door amount is also booked as cash on the invoice') : '') : '⚠ ' + T('المجموع ' + (gap > 0 ? 'أكبر' : 'أقل') + ' من الإجمالي بـ ' + M(Math.abs(gap)) + ' ج.م', 'The sum is ' + M(Math.abs(gap)) + ' EGP ' + (gap > 0 ? 'above' : 'below') + ' the total');
    if (!full) { /* R163 1: every amount shows ONCE on the card. The door amount is the hero number; the detail line never repeats it: nothing paid -> «items + delivery» (their sum IS the hero), something paid/credited -> «total · paid [· credit]» (the door part is the hero); the full table lives in the details panel */
      var split = q.paid > 0 || q.credit > 0, pmx = q.pm.length ? ' <small class="nx-pmt">· ' + E(q.pm.map(function (x) { return x.replace(/\s[\d.]+$/, ''); }).join(' + ')) + '</small>' : '';
      var cmp = !okS ? row(T('أصناف', 'Items'), q.items) + row(T('+ توصيل', '+ Delivery'), q.fee) + (q.disc > 0 ? row(T('− خصم', '− Discount'), q.disc) : '') + (q.ret > 0 ? row(T('− مرتجع', '− Return'), q.ret) : '') + (q.resid ? row(T('± فرق', '± Diff'), q.resid, 'bad') : '') + row(T('= الإجمالي', '= Total'), q.total, 'tot') + row(T('مدفوع', 'Paid') + pmx, q.paid) + row(T('+ آجل', '+ Credit'), q.credit) + row(T('+ عند الباب', '+ At the door'), q.door) + row(T('= المجموع', '= Sum'), sum, 'tot bad')
        : row(T('الإجمالي', 'Total'), q.total) + row(T('مدفوع', 'Paid') + pmx, q.paid) + (q.credit > 0 ? row(T('+ آجل', '+ Credit'), q.credit) : ''); /* R175 8: ONE breakdown on every card — total / paid (/ credit); the fee is named in the amount block («الإجمالي فيه توصيل»), the full equation lives in the details */
      return '<div class="nx-eq nx-eqc"><dl class="nx-eqa">' + cmp + '</dl>'
        + '<p class="nx-eqs ' + (okS ? 'ok' : 'bad') + '" title="' + E(st) + '">' + E(st) + '</p></div>';
    }
    /* R164 7 + R165 5: the details show each amount ONCE, one column, the amount right beside its label. Block A is the equation of the total — items + delivery − discount (± a named residual) = total, every part on its own line even at zero. Block B (only when something was paid / credited, or the parts do not add up) lists how the total is covered: paid + credit + door. Nothing paid -> a words-only «all at the door» (the door amount IS the total). */
    var pmt = q.pm.length ? ' <small class="nx-pmt">· ' + E(q.pm.map(function (x) { return x.replace(/\s[\d.]+$/, ''); }).join(' + ')) + '</small>' : '', split = q.paid > 0 || q.credit > 0 || q.refund > 0, rA, rB = '';
    var same = function (n) { return Math.abs(n - q.total) < 0.005; };
    rA = row(T('أصناف', 'Items'), q.items) + row(T('+ توصيل', '+ Delivery') + (q.feeDerived ? ' <small class="nx-pmt">· ' + T('محسوب من الفرق — مش متسجّل على الفاتورة', 'derived from the difference — not recorded on the invoice') + '</small>' : ''), q.fee) + row(T('− خصم', '− Discount'), q.disc) + (q.ret > 0 ? row(T('− مرتجع (باعتماد)', '− Return (approved)'), q.ret) : '') + (q.resid ? row(T('± فرق مش مفسّر (سببه مش متسجّل)', '± Unexplained difference'), q.resid, 'bad') : '') + row(T('= الإجمالي', '= Total'), q.total, 'tot');
    if (!okS) rB = row(T('مدفوع', 'Paid') + pmt, q.paid) + row(T('+ آجل', '+ Credit'), q.credit) + row(T('+ عند الباب', '+ At the door'), q.door) + (q.refund > 0 ? row(T('− يتردّ للعميل', '− To refund'), q.refund) : '') + row(T('= المجموع', '= Sum'), sum, 'tot bad');
    else if (split) rB = row(T('مدفوع', 'Paid') + pmt, q.paid) + (q.credit > 0 ? row(T('+ آجل', '+ Credit'), q.credit) : '') + (q.door > 0 ? row(T('+ عند الباب', '+ At the door'), q.door) : '') + (q.refund > 0 ? row(T('− يتردّ للعميل (مستني)', '− To refund (pending)'), q.refund) : '');
    var rows = rA + (rB ? '</dl><dl class="nx-eqb">' + rB : '');
    var parts = []; if (okS && !split && q.door > 0) parts.push(T('كله عند الباب', 'all at the door'));
    if (q.got > 0) parts.push(same(q.got) ? T('اتحصّل كله عند الباب', 'collected in full at the door') : T('اتحصّل عند الباب ', 'collected at the door ') + M(q.got)); if (q.tc > 0) parts.push(same(q.tc) ? T('كله آجل', 'all on credit') : T('آجل ', 'credit ') + M(q.tc)); if (q.wv > 0) parts.push(same(q.wv) ? T('اتعفى كله', 'waived in full') : T('اتعفى ', 'waived ') + M(q.wv)); if (split && q.left > 0 && (q.got > 0 || q.tc > 0 || q.wv > 0)) parts.push(T('لسه ', 'still due ') + M(q.left));
    var st2 = okS ? '✓ ' + T('الحساب مظبوط', 'The numbers add up') + (parts.length ? ' · ' + parts.join(' · ') : q.dup > 0 ? ' · ' + T('تحصيل الباب متسجّل كاش كمان على الفاتورة', 'the door amount is also booked as cash on the invoice') : '') : st;
    return '<div class="nx-eq nx-eqf"><dl class="nx-eqa">' + rows + '</dl><p class="nx-eqs ' + (okS ? 'ok' : 'bad') + '" title="' + E(st2) + '">' + E(st2) + '</p></div>';
  }
  /* ---- the dock: collect + details live in ONE fixed panel at the bottom of the page; nothing in the list ever moves for it ---- */
  /* R158: the session / undo buttons act on the PRESS: the page redraws itself every 10 s and a press that straddles a redraw lost its click (the «dead first press» on قفل) */
  var PDSEL = '[data-nx-lundo],[data-nx-sayx],[data-nx-lock],[data-nx-renew155],[data-nx-unlock155],[data-nx-u155],[data-nx-lockgo],[data-nx-lockno],[data-dlv-act=reload]', PDT = 0, PDB = null;
  /* R163 5: the panel openers act on the PRESS too (mouse): the page repaints itself right after an Escape and every 10 s, and a press that straddles a repaint lost its click — «the first press after Escape did nothing». The click that ends the same press is swallowed (one click per press, whatever it lands on). The opener's own click runs one tick later so the page's other press handlers (close the other panel, remember the opener) go first. */
  var PDOP = '#novaDlvView [data-nx-coll],#novaDlvView [data-nx-ldone],#novaDlvView [data-nx-sdone],#novaDlvView [data-nx-lout],#novaDlvView [data-nx-sout],#novaDlvView [data-dlv-act=add-driver],#novaDlvView [data-dlv-act=settle],#novaDlvView [data-nx-det],#novaDlvView [data-nx-adr]';
  w.addEventListener('pointerdown', function (e) {
    if (!e.isTrusted) return; PDB = null; if (e.button > 0) return; var t = e.target && e.target.closest ? e.target : null, b = t && t.closest(PDSEL);
    if (b) { if (b.disabled) return; PDT = Date.now(); PDB = b; try { b.focus({ preventScroll: true }); } catch (er) { /* kept */ } b.click(); /* R161 3: the press focuses the button first, so a dialog it opens gives the keyboard back to THIS button on Escape */ return; }
    var o = t && e.pointerType !== 'touch' ? t.closest(PDOP) : null; if (!o || o.disabled || o.getAttribute('aria-disabled') === 'true') return; PDT = Date.now(); PDB = o; try { o.focus({ preventScroll: true }); } catch (er2) { /* kept */ } var qs = o.tagName.toLowerCase() + [].map.call(o.attributes, function (a2) { return /^data-/.test(a2.name) ? '[' + a2.name + '="' + String(a2.value).replace(/"/g, '\\"') + '"]' : ''; }).join(''); setTimeout(function () { var t2 = o.isConnected ? o : d.querySelector('#novaDlvView ' + qs); if (t2) t2.click(); }, 0); /* the page may repaint in that tick: the fresh copy of the same button is pressed */
  }, true);
  w.addEventListener('click', function (e) { if (e.isTrusted && e.detail > 0 && PDB && Date.now() - PDT < 2500) { PDB = null; e.stopImmediatePropagation(); e.preventDefault(); } }, true);

  /* ---------- R177 6: the address pop-over on a delivery card — like the sale screen's: press the address text, edit, save (the card updates), Esc / outside press closes ONLY the pop-over; the rest of the card keeps opening the details ---------- */
  /* R179 1 — the accessibility text. A phrase made of several inline pieces («نقاط» + «13», «21/12» + «17:23», «طلب» + «#S-000134» + «· 28.50») is exposed to assistive technology as the pieces glued together («نقاط13»). Every such phrase now carries ONE accessible name with real spaces: role=img + aria-label (an img's children are presentational, so only the named text is exposed). The screen is not touched. Recomputed on every pass, so a text that changes in place is never stale. */
  var LBR = ['novaDlvView', 'nxDock', 'nxAdrPop'], LB_OK = /^(SPAN|DIV|P|B|I|SMALL|TIME|BDI|EM|STRONG|LI|DT|DD|TD|TH|H[1-6])$/, LB_IN = /^(SPAN|B|I|SMALL|TIME|BDI|EM|STRONG)$/, LB_SK = /^(BUTTON|A|INPUT|SELECT|TEXTAREA|LABEL|OPTION|SVG|SCRIPT|STYLE|IFRAME)$/;
  function lbScan(el, acc) { /* the pieces of el, or null when el holds anything but plain inline text */
    for (var c = el.firstChild; c; c = c.nextSibling) {
      if (c.nodeType === 3) { var t = c.nodeValue.replace(/\s+/g, ' ').trim(); if (t) acc.push(t); }
      else if (c.nodeType === 1) { if (c.hasAttribute('data-nx-ph') && LB_IN.test(c.tagName)) { var pl = c.getAttribute('aria-label'); if (pl) acc.push(pl); continue; } if (!LB_IN.test(c.tagName) || c.getAttribute('role') || c.hidden || (c.hasAttribute('aria-hidden') && !c.hasAttribute('data-nx-h'))) return null; if (lbScan(c, acc) === null) return null; }
    }
    return acc;
  }
  function lbJoin(a) { if (!a.length) return ''; var o = a[0]; for (var i = 1; i < a.length; i++) o += (/^[:،,.;)؛]/.test(a[i]) && !/^\.?\d/.test(a[i]) || /[(]$/.test(o) ? '' : ' ') + a[i]; return o.replace(/\s+/g, ' '); }
  function lbHide(el) { /* the pieces stay on screen but are not exposed one by one: the named phrase is */
    for (var c = el.firstChild, nx; c; c = nx) { nx = c.nextSibling;
      if (c.nodeType === 1) { if (c.getAttribute('aria-hidden') !== 'true') { c.setAttribute('aria-hidden', 'true'); c.setAttribute('data-nx-h', '1'); } }
      else if (c.nodeType === 3 && /\S/.test(c.nodeValue)) { var w = d.createElement('span'); w.setAttribute('aria-hidden', 'true'); w.setAttribute('data-nx-h', '1'); el.replaceChild(w, c); w.appendChild(c); }
    }
  }
  function lbVisit(el) {
    if (el.nodeType !== 1 || LB_SK.test(el.tagName) || el.hidden) return;
    var role = el.getAttribute('role');
    if (LB_OK.test(el.tagName) && (!role || role === 'img') && !(role === 'img' && !el.hasAttribute('data-nx-ph'))) {
      var pcs = lbScan(el, []);
      var lab = pcs ? lbJoin(pcs) : ''; if (pcs && pcs.length >= 2 && lab.length <= 700) { if (el.getAttribute('aria-label') !== lab) el.setAttribute('aria-label', lab); if (role !== 'img') el.setAttribute('role', 'img'); el.setAttribute('data-nx-ph', '1'); lbHide(el); return; }
      if (el.hasAttribute('data-nx-ph')) { el.removeAttribute('data-nx-ph'); el.removeAttribute('aria-label'); if (role === 'img') el.removeAttribute('role'); [].forEach.call(el.querySelectorAll('[data-nx-h]'), function (h) { h.removeAttribute('aria-hidden'); h.removeAttribute('data-nx-h'); }); }
    }
    if (role && role !== 'img') { /* a semantic role of its own (dialog, status, list…) keeps it; its children are still looked at */ }
    for (var k = el.firstElementChild; k; k = k.nextElementSibling) lbVisit(k);
  }
  function chipLabels() { /* the rail tabs: ONE line each — «متأخر 8 — النهارده 0 · قديم قبل النهارده 8» — and nothing of the badge / sub-line is exposed separately */
    var v = $('novaDlvView'); if (!v) return;
    [].forEach.call(v.querySelectorAll('.dlv-f[data-dlv-filter]'), function (f) {
      var sp = f.querySelector('span:not(.nx-fc)'), em = f.querySelector('em'), fc = f.querySelector('.nx-fc'); if (!sp || !em) return;
      var sub = fc && fc.textContent.trim() ? fc.textContent.replace(/\s+/g, ' ').trim() : (f.getAttribute('data-nx-sub') || ''); var lab = String(sp.textContent || '').replace(/\s+/g, ' ').trim() + ' ' + String(em.textContent || '').trim() + (sub ? ' — ' + sub : '');
      if (f.getAttribute('aria-label') !== lab) f.setAttribute('aria-label', lab);
      [].forEach.call(f.children, function (c) { if (c.getAttribute('aria-hidden') !== 'true') c.setAttribute('aria-hidden', 'true'); });
      if (fc) { fc.style.removeProperty('font-size'); /* R184 5: the sub-line keeps its 14px (it has its own full-width row) — it is never shrunk below that */ } /* R179 2: the sub-line stays ONE line under the name, so the badge never has to move and every tab keeps the same height */
    });
  }
  PASSES.push(function () { try { LBR.forEach(function (id) { var r = $(id); if (r) [].forEach.call(r.children, lbVisit); }); /* R180 A: the whole delivery screen, not only the cards — the strip, the headers, the rail */ } catch (e9) { /* a re-render in the middle of the walk: the next pass redoes it */ } chipLabels(); var kp = d.querySelector('#novaDlvView .dlv-kpis'); if (kp) [].forEach.call(kp.children, lbVisit); });
  var ADRP = null;
  function adrClose(back) { var p = $('nxAdrPop'); if (p) p.remove(); var id = ADRP && ADRP.id; ADRP = null; if (back && id) { var b = d.querySelector('[data-nx-adr="' + id + '"]'); if (b) try { b.focus({ preventScroll: true }); } catch (e) { /* kept */ } } }
  function adrPlace(p, btn) { var r = btn.getBoundingClientRect(), W = Math.min(360, innerWidth - 16), pw = W, left = Math.max(8, Math.min(innerWidth - pw - 8, r.right - pw)), top = r.bottom + 6; p.style.width = W + 'px'; p.style.left = left + 'px'; p.style.top = top + 'px'; var ph = p.getBoundingClientRect().height; if (top + ph > innerHeight - 8) p.style.top = Math.max(8, r.top - ph - 6) + 'px'; }
  function adrOpen(btn) {
    var id = btn.getAttribute('data-nx-adr'), v = ldGet(), j = v.jobs.filter(function (x) { return x.id === id; })[0]; if (!j) return;
    var cur = String(btn.getAttribute('data-nx-adrv') != null ? btn.getAttribute('data-nx-adrv') : (j.address || '')).replace(/[\r\n]+/g, ' '); /* R178 2: the pop-over is filled with the address AS THE CARD SHOWS IT, character for character */
    adrClose(false); ADRP = { id: id, t: Date.now(), orig: cur };
    var p = d.createElement('div'); p.id = 'nxAdrPop'; p.setAttribute('role', 'dialog'); p.setAttribute('aria-label', T('تعديل عنوان التوصيل', 'Edit the delivery address'));
    p.innerHTML = '<b>' + T('عنوان التوصيل — ', 'Delivery address — ') + '<bdi dir="ltr">#' + E(j.invoiceNo) + '</bdi></b><input type="text" name="nxAdrIn" maxlength="200" autocomplete="off" value="' + E(cur) + '" aria-label="' + E(T('العنوان', 'Address')) + '"><p class="nx-adr-cur">' + (cur ? T('العنوان الحالي: ', 'Current address: ') + '<bdi>' + E(cur) + '</bdi>' : T('الطلب ده من غير عنوان.', 'This order has no address.')) + '</p><p class="nx-adr-er" role="alert" hidden></p><div class="nx-adr-b"><button type="button" class="nx-adr-bt pri" data-nx-adrok="1">' + T('حفظ', 'Save') + '</button><button type="button" class="nx-adr-bt" data-nx-adrx="1">' + T('إلغاء', 'Cancel') + '</button></div>';
    d.body.appendChild(p);
    adrPlace(p, btn);
    var inp = p.querySelector('input'); if (inp.value !== cur) inp.value = cur; inp.focus(); try { inp.select(); } catch (e) { /* kept */ }
  }
  function adrSave() {
    var p = $('nxAdrPop'); if (!p || !ADRP) return; var inp = p.querySelector('input'), er = p.querySelector('.nx-adr-er'), raw = String(inp.value || ''), val = raw.trim(); /* R178 2: only the edges are trimmed — nothing inside the address is rewritten */
    if (raw === ADRP.orig && val) { var id0 = ADRP.id; adrClose(true); return; } /* saved as it is → not a single character of the order changes (and nothing is logged) */
    if (!val) { er.hidden = false; er.textContent = T('اكتب العنوان — التوصيل بيحتاج عنوان.', 'Write the address — a delivery needs one.'); inp.focus(); return; }
    var v = ldGet(), j = v.jobs.filter(function (x) { return x.id === ADRP.id; })[0]; if (!j) { adrClose(false); return; }
    var old = j.address || ''; if (val !== old) { j.address = val; ldPut(v); try { dcLog('dlvad', 'تعديل عنوان طلب توصيل', j, 0, '', (old || '—') + ' ← ' + val); } catch (e) { /* kept */ } }
    var id = ADRP.id; adrClose(false); sched(); setTimeout(function () { sched(); var b = d.querySelector('[data-nx-adr="' + id + '"]'); if (b) try { b.focus({ preventScroll: true }); } catch (e2) { /* kept */ } }, 120);
  }
  d.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target : null; if (!t) return;
    var b = t.closest('[data-nx-adr]'); if (b) { e.preventDefault(); e.stopImmediatePropagation(); if (ADRP && ADRP.id === b.getAttribute('data-nx-adr')) adrClose(true); else adrOpen(b); return; }
    if (t.closest('#nxAdrPop')) { if (t.closest('[data-nx-adrok]')) { e.preventDefault(); adrSave(); } else if (t.closest('[data-nx-adrx]')) { e.preventDefault(); adrClose(true); } e.stopPropagation(); }
  }, true);
  d.addEventListener('pointerdown', function (e) { if (!ADRP) return; var t = e.target; if (t && t.closest && (t.closest('#nxAdrPop') || t.closest('[data-nx-adr]'))) return; adrClose(false); }, true);
  w.addEventListener('keydown', function (e) {
    if (!ADRP) return; var p = $('nxAdrPop'); if (!p) { ADRP = null; return; }
    if (e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); adrClose(true); }
    else if (e.key === 'Enter' && e.target && e.target.closest && e.target.closest('#nxAdrPop') && e.target.tagName === 'INPUT') { e.preventDefault(); e.stopImmediatePropagation(); adrSave(); }
  }, true);
  d.addEventListener('scroll', function (e) { if (!ADRP || (e.target && e.target.closest && e.target.closest('#nxAdrPop'))) return; var p = $('nxAdrPop'), b = d.querySelector('[data-nx-adr="' + ADRP.id + '"]'); if (!p || !b) { adrClose(false); return; } var r = b.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) adrClose(false); else adrPlace(p, b); }, true); /* a scroll moves the pop-over with its address; it closes only when the address leaves the screen */
  PASSES.push(function () { if (ADRP) { var p = $('nxAdrPop'), j = ldGet().jobs.filter(function (x) { return x.id === ADRP.id; })[0], v = $('novaDlvView'); if (!p || !j || !v || v.hidden || (K() && K().blind('drv'))) adrClose(false); } });
  CSSX += '#nxAdrPop{position:fixed;z-index:2147483000;display:flex;flex-direction:column;gap:8px;box-sizing:border-box;padding:12px 14px;background:#fff;border:1px solid #8f9cab;border-radius:12px;box-shadow:0 10px 28px rgba(20,32,48,.22);font:600 14px Cairo,sans-serif;color:#1b2430}#nxAdrPop input{box-sizing:border-box;width:100%;height:44px;padding:0 12px;border:1px solid #8f9cab;border-radius:10px;font:500 15px Cairo,sans-serif}#nxAdrPop .nx-adr-er{margin:0;color:#a11d16;font-weight:700}#nxAdrPop .nx-adr-b{display:flex;gap:8px}html body #nxDlvSrv{flex:0 1 auto;min-width:0}html body #nxDlvSrv .nx-sv-w{min-width:0;max-width:100%}html body #nxDlvSrv .nx-sv-p{white-space:normal;overflow-wrap:anywhere}#nxAdrPop .nx-adr-cur{margin:0;font:500 13px/1.4 Cairo,sans-serif;color:#3a4654;overflow-wrap:anywhere}html body #nxAdrPop input{background:#fff;color:#1b2430;-webkit-text-fill-color:#1b2430;border:1px solid #8f9cab;box-shadow:none}html body #nxAdrPop input:focus-visible{outline:2px solid #0a4467;outline-offset:1px}html body #nxAdrPop .nx-adr-bt{box-sizing:border-box;min-height:44px;min-width:72px;padding:0 16px;border-radius:12px;border:1px solid #8f9cab;background:#fff;color:#1b2430;font:700 14px Cairo,sans-serif;cursor:pointer}html body #nxAdrPop .nx-adr-bt.pri{background:#1f6f4a;border-color:#1f6f4a;color:#fff}html body #nxAdrPop .nx-adr-bt:focus-visible{outline:2px solid #0a4467;outline-offset:2px}#novaDlvView .dlv-job-meta .nx-adr{all:unset;box-sizing:border-box;cursor:pointer;color:#0a4467;text-decoration:underline dotted;text-underline-offset:3px;border-radius:4px}#novaDlvView .dlv-job-meta .nx-adr:focus-visible{outline:2px solid #0a4467;outline-offset:2px}';
  var CARDDN = 0; /* R160 3: a locked card asks for the approval on the PRESS (like the other targets) — the page redraws its cards every 10 s and a press that straddles a redraw never became a click */
  w.addEventListener('pointerdown', function (e) {
    if (!e.isTrusted || e.button > 0 || !K() || !K().blind('drv')) return; var t = e.target, c = t && t.closest ? t.closest('#novaDlvView .dlv-main .dlv-job') : null; if (!c || t.closest('a,button,select,input,textarea,label,summary,[data-dlv-act]')) return;
    var ub = $('nxDlvUnlock'), b = ub && ub.querySelector('button'); if (!b) return; var key = c.getAttribute('data-nx-lj') || ((c.querySelector('.dlv-job-meta [dir=ltr]') || {}).textContent || '').replace('#', '').trim(); CARDDN = Date.now(); b.click(); cardBack(key);
  }, true);
  w.addEventListener('click', function (e) { if (CARDDN && e.isTrusted && Date.now() - CARDDN < 2500 && e.target && e.target.closest && e.target.closest('#novaDlvView .dlv-main .dlv-job')) { CARDDN = 0; e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  var DT = null, ORG = null, dockWas = '', ACT155 = Date.now(), LOCKASK = false, DSK = 'nova-rx-dlv-dcs-v1';
  var DCS = (function () { try { var x = JSON.parse(sessionStorage.getItem(DSK) || 'null'); return x && x.id && Date.now() - x.at < 30 * 60000 ? x : null; } catch (e) { return null; } })(); /* the collection a lock (or a reload) interrupted: comes back after the next approval */
  function dcsPut(x) { DCS = x; try { if (x) sessionStorage.setItem(DSK, JSON.stringify(x)); else sessionStorage.removeItem(DSK); } catch (e) { /* kept in memory */ } }
  function dcsFrom() { var j = DC && jobById(DC.id); return { id: DC.id, amt: DC.amt != null ? String(DC.amt) : '', ch: DC.ch || '', no: j ? j.invoiceNo : '', cust: j ? j.customer || '' : '', at: Date.now() }; }
  var PSV = null, DRF = {}; /* PSV: the panel a lock interrupted · DRF: what was typed in an order's collection panel (kept until Cancel / success) */
  function sideOf() { return sideForm($('novaDlvView')); }
  function panelKind() { return DC ? 'c' : DT ? 't' : (sideOf() || CS ? 'f' : ''); } /* CS = an open collection form that the page redraw is about to bring back: it counts as open */
  function fvName(f) { var c = f.closest('.dlv-drv'); return c ? ((c.querySelector('.dlv-drv-top b') || {}).textContent || '') : ''; }
  function panelDesc(k) {
    if (k === 'c') { var j = jobById(DC.id), amt = String(DC.amt != null ? DC.amt : '').trim(), nm = j ? '#' + j.invoiceNo + (j.customer ? ' — ' + j.customer : '') : ''; return T('تحصيل الطلب ' + nm + (amt ? '، المبلغ المكتوب ' + amt + ' ج.م' : ''), 'collection of order ' + nm + (amt ? ', amount typed ' + amt + ' EGP' : '')); }
    if (k === 't') { var j2 = DT.j || jobById(DT.id); return T('تفاصيل الطلب ' + (j2 ? jobTitle(j2) : ''), 'details of order ' + (j2 ? jobTitle(j2) : '')); }
    var f = sideOf(); if (!f) return T('تسجيل تحصيل من الطيار' + (CS && CS.amount ? '، المبلغ المكتوب ' + CS.amount + ' ج.م' : ''), 'collection from a driver' + (CS && CS.amount ? ', amount typed ' + CS.amount + ' EGP' : ''));
    var kd = fkind(f), ai = f.querySelector('[name=amount]'), tp = ai && String(ai.value).trim() ? T('، المبلغ المكتوب ' + ai.value + ' ج.م', ', amount typed ' + ai.value + ' EGP') : '';
    return kd === 'driver' ? T('نموذج إضافة طيار', 'the add-driver form') : kd === 'settle' ? T('استلام نقدية من الطيار «' + fvName(f) + '»' + tp, 'cash from driver «' + fvName(f) + '»' + tp) : T('تسجيل تحصيل من الطيار «' + fvName(f) + '»' + tp, 'collection from driver «' + fvName(f) + '»' + tp);
  }
  var ASKGAP = 0;
  function askPaint() {
    var k = panelKind(), dk = $('nxDock'), f = k === 'f' ? sideOf() : null, host = k === 'f' ? f : dk;
    if (!k) { if (!ASKGAP) ASKGAP = Date.now(); else if (Date.now() - ASKGAP > 1500) LOCKASK = false; } else ASKGAP = 0; /* a panel that is only re-drawn for a frame must not cancel the question */
    [].forEach.call(d.querySelectorAll('.nx-dk-ask'), function (el) { if (!LOCKASK || el.parentNode !== host) { el.remove(); if (dk) fitDock(dk); } });
    if (!LOCKASK || !host || host.querySelector('.nx-dk-ask')) return;
    var el = d.createElement('div'); el.className = 'nx-dk-ask'; el.setAttribute('role', 'alertdialog'); el.setAttribute('aria-labelledby', 'nxAskT');
    el.innerHTML = '<p id="nxAskT"><b>' + T('تقفل الاعتماد دلوقتي؟', 'Lock the approval now?') + '</b> ' + T('اللوحة المفتوحة (' + panelDesc(k) + ') هتتحفظ، وبعد ما تعمل اعتماد تاني بترجع هنا زي ما هي.', 'The open panel (' + panelDesc(k) + ') is kept and comes back here after the next approval.') + '</p><div class="dlv-row"><button type="button" class="dlv-btn" data-nx-lockgo="1">' + T('اقفل واحفظ', 'Lock and keep') + '</button><button type="button" class="dlv-btn pri" data-nx-lockno="1">' + T('كمّل', 'Carry on') + '</button></div>';
    host.insertBefore(el, host.children[1] || null);
    if (dk && k !== 'f') fitDock(dk); else if (f) d.documentElement.style.setProperty('--nxdk', Math.ceil(f.getBoundingClientRect().height) + 'px');
    var nb = el.querySelector('[data-nx-lockno]'); if (nb) try { nb.focus(); } catch (e) { /* kept */ }
  }
  function savePanel() { /* the open panel is closed WITHOUT losing what was typed: the next approval brings it back */
    var k = panelKind(), s = null, v = $('novaDlvView'); if (!k) return null;
    if (k === 'c') { dcsPut(dcsFrom()); DC = null; s = { t: 'c' }; }
    else if (k === 't') { s = { t: 't', id: DT.id, j: DT.j || null }; DT = null; }
    else { var f = sideOf(); s = f ? { t: 'f', kind: fkind(f), drv: f.getAttribute('data-driver') || '' } : { t: 'f', kind: 'coll', drv: CS ? CS.drv : '' }; closeSide(v); CS = null; }
    s.at = Date.now(); s.n = 0; if (s.t !== 'c') PSV = s; LOCKASK = false; return s;
  }
  function restorePanel(v) { /* after the approval: the same panel, the same order, the same typed values */
    var s = PSV; if (!s) return;
    if (Date.now() - s.at > 30 * 60000 || ++s.n > 60) { PSV = null; return; }
    if (s.t === 't') { PSV = null; var tj = s.j || jobById(s.id); if (tj) { DT = { id: s.id, j: s.j }; ORG = { t: 't', k: tj.invoiceNo }; ACT155 = Date.now(); say(T('رجّعنا تفاصيل الطلب ' + jobTitle(tj) + '.', 'The details of ' + jobTitle(tj) + ' are back.'), 'ok'); } return; }
    var sel = s.kind === 'driver' ? '[data-dlv-act=add-driver]' : s.kind === 'settle' ? '[data-dlv-act=settle][data-driver="' + s.drv + '"]' : '[data-nx-coll][data-driver="' + s.drv + '"]', b = v.querySelector(sel);
    if (!b) return; PSV = null; b.click(); say(T('رجّعنا النموذج المفتوح بالقيم اللي كانت مكتوبة.', 'The open form is back with what was typed.'), 'ok');
  }
  function fitDock(dk) { d.documentElement.style.setProperty('--nxdk', Math.ceil(dk.getBoundingClientRect().height) + 'px'); }
  d.addEventListener('pointerdown', function (e) { if (e.target && e.target.closest && e.target.closest('#nxDock')) ACT155 = Date.now(); }, true); d.addEventListener('keydown', function (e) { if (e.target && e.target.closest && e.target.closest('#nxDock')) ACT155 = Date.now(); }, true);
  setInterval(function () { if (DC) sched(); }, 20000);
  function cardOf(key) { var v = $('novaDlvView'); if (!v || !key) return null; var c = v.querySelector('[data-nx-lj="' + key + '"]'); if (c) return c; var ar = v.querySelectorAll('.dlv-job'); for (var i = 0; i < ar.length; i++) { var m = ar[i].querySelector('.dlv-job-meta [dir=ltr]'); if (m && m.textContent.replace('#', '').trim() === String(key).replace(/^srv-/, '')) return ar[i]; } return null; }
  function jobById(id) { return ldGet().jobs.filter(function (x) { return x.id === id; })[0] || null; }
  function jobTitle(j) { return '#' + j.invoiceNo + (j.customer ? ' — ' + j.customer : ''); }
  function stateOf(j) {
    var full = r2(j.collect), raw = nd(String(DC.amt != null ? DC.amt : M(full))).replace(',', '.').trim(), a = raw === '' ? NaN : Number(raw);
    if (raw === '' || !isFinite(a) || a < 0) return { ok: false, why: T('اكتب المبلغ اللي اتحصّل (0 لو ما اتحصّلش حاجة).', 'Type the amount collected (0 if nothing was collected).'), a: 0, full: full, rest: full };
    if (a > full + 0.004) return { ok: false, why: T('المبلغ أكبر من الباقي ' + M(full) + ' ج.م', 'More than the amount left (' + M(full) + ' EGP)'), a: a, full: full, rest: 0 };
    a = r2(a); var rest = r2(full - a);
    if (rest >= 0.005 && !DC.ch) return { ok: false, why: T('اختار إيه اللي يحصل في الباقي ' + M(rest) + ' ج.م', 'Choose what happens to the remaining ' + M(rest) + ' EGP'), a: a, full: full, rest: rest };
    return { ok: true, why: rest < 0.005 ? T('جاهز: هيتحصّل ' + M(a) + ' ج.م والطلب يتسلّم.', 'Ready: ' + M(a) + ' EGP collected and the order is delivered.') : T('جاهز: هيتحصّل ' + M(a) + ' ج.م والباقي ' + M(rest) + ' ' + (DC.ch === 'keep' ? 'يفضل يتحصّل.' : DC.ch === 'credit' ? 'آجل على العميل.' : 'يتعفى.'), 'Ready: ' + M(a) + ' EGP collected, the rest ' + M(rest) + '.'), a: a, full: full, rest: rest };
  }
  function dcForm(j) {
    var full = r2(j.collect), amt = DC.amt != null ? DC.amt : M(full), s = stateOf(j), ch = DC.ch || '', less = s.rest >= 0.005 && s.a < full - 0.004 && isFinite(s.a) && s.a >= 0;
    return '<form class="nx-dc" novalidate data-nx-dc="' + E(j.id) + '"><label>' + T('اتحصّل كام؟', 'Collected how much?') + '<input name="amt" inputmode="decimal" dir="ltr" autocomplete="off" aria-describedby="nxDcWhy" value="' + E(amt) + '"></label>'
      + '<div class="nx-dc-rest"' + (less ? '' : ' hidden') + '><p>' + T('الباقي ', 'Left ') + '<b dir="ltr" data-nx-dcr>' + M(s.rest) + '</b>' + T(' ج.م — اختار:', ' EGP — choose:') + '</p>'
      + [['keep', 'الباقي يفضل يتحصّل والطلب مفتوح', 'The rest stays to collect, the order stays open'], ['credit', 'الباقي آجل على العميل (باعتماد وسبب)', 'The rest goes on the customer account (approval + reason)'], ['waive', 'إعفاء من الباقي (باعتماد المالك وسبب)', 'Waive the rest (owner approval + reason)']].map(function (c) { return '<button type="button" class="dlv-btn' + (ch === c[0] ? ' on' : '') + '" data-nx-dcc="' + c[0] + '" aria-pressed="' + (ch === c[0]) + '">' + T(c[1], c[2]) + '</button>'; }).join('') + '</div>'
      + '<p class="nx-dc-why" id="nxDcWhy" role="status" aria-live="polite">' + E(DC.err || s.why) + '</p>'
      + '<div class="dlv-row"><button type="submit" class="dlv-btn pri' + (s.ok ? '' : ' nx-dis') + '" aria-disabled="' + (!s.ok) + '" data-nx-dcok="1">' + T('تأكيد التحصيل والتسليم', 'Confirm collection and delivery') + '</button><button type="button" class="dlv-btn" data-nx-dcx="1">' + T('إلغاء', 'Cancel') + '</button></div></form>';
  }
  function dockLive() { /* typing / choosing updates the texts and the confirm state in place — the panel is never rebuilt under the cashier's hands */
    var dk = $('nxDock'), f = dk && dk.querySelector('.nx-dc'); if (!f || !DC) return; var j = jobById(DC.id); if (!j) return; var s = stateOf(j), full = s.full;
    if (DC.amt != null) DRF[DC.id] = { amt: DC.amt, ch: DC.ch || '', full: r2(j.collect), at: Date.now() };
    var rb = f.querySelector('.nx-dc-rest'), less = isFinite(s.a) && s.rest >= 0.005 && s.a >= 0 && s.a < full - 0.004; if (rb && rb.hidden === less) rb.hidden = !less;
    var rr = f.querySelector('[data-nx-dcr]'); if (rr && less) rr.textContent = M(s.rest);
    [].forEach.call(f.querySelectorAll('[data-nx-dcc]'), function (b) { var on = DC.ch === b.getAttribute('data-nx-dcc'); b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
    var wy = f.querySelector('.nx-dc-why'), tx = DC.err || s.why; if (wy && wy.textContent !== tx) wy.textContent = tx; if (wy) wy.classList.toggle('bad', !s.ok);
    var ok = f.querySelector('[data-nx-dcok]'); if (ok) { ok.classList.toggle('nx-dis', !s.ok); ok.setAttribute('aria-disabled', String(!s.ok)); ok.title = s.ok ? '' : s.why; }
  }
  var hhmm = function (ms) { return ms ? new Date(ms).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' }) : ''; };
  /* R164 8: a time on another day than today carries its date (a bare 21:20 after 23:07 read as «delivered before registered» when it was the next day); and when the stamps really run backwards the details say so — the data is shown exactly as kept, never changed. */
  var dayKey = function (ms) { var x = new Date(ms); return x.getFullYear() + '-' + (x.getMonth() + 1) + '-' + x.getDate(); };
  var whenTxt = function (ms) { return ms ? (dayKey(ms) === dayKey(Date.now()) ? '' : new Date(ms).toLocaleDateString('en-GB', { day: '2-digit', month: '2-digit' }) + ' ') + hhmm(ms) : ''; };
  function timeWarn(j) { var bad = []; if (j.at && j.outAt && j.outAt < j.at) bad.push(T('«طلع» قبل «اتسجّل»', '«Sent out» is before «Registered»')); if (j.at && j.doneAt && j.doneAt < j.at) bad.push(T('«اتسلّم» قبل «اتسجّل»', '«Delivered» is before «Registered»')); if (j.outAt && j.doneAt && j.doneAt < j.outAt) bad.push(T('«اتسلّم» قبل «طلع»', '«Delivered» is before «Sent out»')); return bad.length ? '<p class="nx-dt-warn" role="alert">⚠ ' + T('ترتيب الأوقات مش منطقي: ', 'The order of the times is impossible: ') + bad.join(T(' — ', ' — ')) + T('. الأوقات معروضة زي ما هي متخزّنة ومتغيّرتش.', '. The times are shown exactly as stored — nothing was changed.') + '</p>' : ''; }
  /* R164 4: a credit order shows what the customer's credit stands on — limit, balance, what is still available, who approved it and when it falls due. A value that is not in the data reads «مش متسجّل» (never blank, never invented). */
  var NOREC = 'مش متسجّل';
  /* R166 4: which customer is this order? the invoice's attached customer; else the server order's customer id; else the one customer of the customers list whose mobile (last 10 digits) or exact name matches — so a registered credit limit shows on the order even when the invoice carries no customer id */
  function custIdOf(sale, j) {
    if (sale && sale.customerId != null && String(sale.customerId) !== '') return String(sale.customerId);
    if (j && j.customerId != null && String(j.customerId) !== '') return String(j.customerId);
    var cs = []; try { cs = (w.NOVA_DEMO && Array.isArray(w.NOVA_DEMO.customers)) ? w.NOVA_DEMO.customers : []; } catch (e) { cs = []; }
    var dg = function (x) { return nd(String(x || '')).replace(/\D/g, '').slice(-10); }, ph = dg(j && j.phone || sale && sale.phone), nm = String((j && j.customer) || (sale && sale.customer) || '').trim(), hit = [];
    if (ph.length >= 9) hit = cs.filter(function (c) { return dg(c.phone || c.mobile) === ph; });
    if (hit.length !== 1 && nm) hit = cs.filter(function (c) { return String(c.name || '').trim() === nm; });
    return hit.length === 1 && hit[0].id != null ? String(hit[0].id) : '';
  }
  function custCredit(sale, j) { /* the customer's credit standing from the credit ledger: no recorded limit counts as ZERO (R165 2) */
    var cid = custIdOf(sale, j), L = ledgerOf(), o = { cid: cid, L: L, lim: null, bal: null, avail: null, due: 0 };
    if (!cid || !L) return o;
    try { o.lim = L.limitOf(cid); } catch (e) { o.lim = null; } try { o.bal = Number(L.balance(cid)); } catch (e2) { o.bal = null; }
    if (o.bal != null) o.avail = r2((o.lim == null ? 0 : o.lim) - o.bal);
    try { var no = String(j.invoiceNo), mv = (L.statement(cid) || []).filter(function (m) { return m.type === 'charge' && !m.reversed && m.due && (String(m.ref) === String(sale && sale.id) || String(m.ref).indexOf('dlv-' + no + '-') === 0); }).pop(); if (mv) o.due = Number(mv.due) || 0; } catch (e3) { /* not in the data */ }
    return o;
  }
  var NOLIM = 'الحد مش متسجّل — الآجل الجديد مقفول لحد ما يتسجّل أو اعتماد استثناء متسجّل';
  function creditHtml(j, sale, q) {
    var c = custCredit(sale, j); if (!c.cid && !(q.credit > 0 || q.tc > 0)) return '';
    var ap = String((sale && sale.creditApproval && sale.creditApproval.approvedBy) || j.creditBy || '').trim(), no0 = T(NOREC, 'Not recorded');
    var row = function (l, v, cl) { return '<div' + (cl ? ' class="' + cl + '"' : '') + '><dt>' + l + '</dt><dd>' + v + '</dd></div>'; }, money = function (n) { return '<bdi dir="ltr">' + M(n) + '</bdi>'; }, nr = '<span class="nx-nr">' + no0 + '</span>';
    var noLim = c.cid && c.lim == null;
    var over = c.cid && c.bal != null && c.avail != null && c.avail < -0.004, ovAmt = over ? r2(-c.avail) : 0; /* R167 4: a debt above the limit (a zero limit counts) is a stated state, never a silent negative number */
    return '<div class="nx-cr" role="group" data-nx-cid="' + E(c.cid) + '" aria-label="' + E(T('بيانات الآجل', 'Credit details')) + '"><h5>' + T('حساب العميل الآجل', 'Customer credit account') + (c.cid ? '' : ' — ' + T('مفيش عميل متسجّل على الفاتورة', 'no registered customer on the invoice')) + '</h5><dl>'
      + row(T('حد الائتمان', 'Credit limit'), (c.lim != null ? money(c.lim) : '<span class="nx-nr bad">' + T('مش متسجّل (يُعامل كصفر)', 'Not recorded (counts as zero)') + '</span>') + (c.cid && c.L ? ' <button type="button" class="dlv-btn nx-clim" data-nx-clim="1">' + (c.lim != null ? T('تعديل الحد', 'Change') : T('تسجيل الحد', 'Set the limit')) + '</button>' : ''), 'nx-cr-lim')
      + row(T('الرصيد الآجل', 'Credit balance'), c.bal != null ? money(c.bal) : nr) + row(T('المتاح', 'Available'), c.avail != null ? '<span' + (c.avail <= 0 ? ' class="bad"' : '') + '>' + money(c.avail) + '</span>' + (over ? ' <b class="nx-ovb" data-nx-over="1">⚠ ' + T('فوق الحد', 'Over the limit') + '</b>' : '') : nr)
      + row(T('اعتمده', 'Approved by'), ap ? '<bdi>' + E(ap) + '</bdi>' : nr) + row(T('ميعاد الاستحقاق', 'Due date'), c.due ? '<bdi dir="ltr">' + new Date(c.due).toLocaleDateString('en-GB') + '</bdi>' : nr) + '</dl>'
      + (over ? '<p class="nx-cr-w bad nx-ovp" role="alert" data-nx-overp="1">⚠ ' + T('فوق الحد بـ ' + M(ovAmt) + ' ج.م — ' + (c.lim == null || Number(c.lim) === 0 ? 'بدون حد مكتوب (الحد 0)' : 'الحد ' + M(c.lim)) + ' والرصيد ' + M(c.bal) + '. أي بيع آجل جديد للعميل ده مقفول إلا باستثناء متسجّل باعتماد جديد.', 'Over the limit by ' + M(ovAmt) + ' EGP — ' + (c.lim == null || Number(c.lim) === 0 ? 'no written limit (limit 0)' : 'limit ' + M(c.lim)) + ', balance ' + M(c.bal) + '. Any new credit sale for this customer is locked unless a logged exception is approved with a fresh approval.') + '</p>' : '')
      + (noLim ? '<p class="nx-cr-w" role="status">' + T(NOLIM, 'No limit recorded — new credit is locked until a limit is recorded or a logged exception is approved') + '.</p>' : '') + '</div>';
  }
  /* R165 2: the limit is recorded / changed inside the details, with a FRESH approval, and logged (customer, old → new, approver, executor, time) */
  d.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target : null; if (!t) return; var box = t.closest('.nx-cr'); if (!box) return;
    var lr = box.querySelector('.nx-cr-lim dd'), cid = box.getAttribute('data-nx-cid');
    if (t.closest('[data-nx-clim]')) { e.preventDefault(); if (box.querySelector('[name=lim]')) return; lr.__h = lr.innerHTML; lr.innerHTML = '<input name="lim" dir="ltr" inputmode="decimal" autocomplete="off" aria-label="' + E(T('حد الائتمان بالجنيه', 'Credit limit in EGP')) + '"> <button type="button" class="dlv-btn pri nx-clim" data-nx-climok="1">' + T('حفظ باعتماد', 'Save (approval)') + '</button> <button type="button" class="dlv-btn nx-clim" data-nx-climx="1">' + T('إلغاء', 'Cancel') + '</button><p class="nx-cr-w bad" data-nx-cerr role="status"></p>'; try { lr.querySelector('input').focus(); } catch (e0) { /* kept */ } return; }
    if (t.closest('[data-nx-climx]')) { e.preventDefault(); if (lr.__h != null) { lr.innerHTML = lr.__h; lr.__h = null; } return; }
    if (t.closest('[data-nx-climok]')) {
      e.preventDefault(); var inp = lr.querySelector('input'), er = lr.querySelector('[data-nx-cerr]'), v = Number(nd(String(inp.value || '')).replace(',', '.').trim()), k = K(), L = ledgerOf(), NA = w.novaSaleApproval;
      if (!String(inp.value).trim() || !isFinite(v) || v < 0) { er.textContent = T('اكتب حد صحيح (صفر أو أكتر).', 'Type a valid limit (zero or more).'); return; }
      if (!k || !L || !NA || !NA.request || k.blind('drv')) { er.textContent = T('الاعتماد مش متاح دلوقتي.', 'Approval is not available now.'); return; }
      var old = null; try { old = L.limitOf(cid); } catch (e1) { /* none */ } v = r2(v);
      NA.request({ title: T('اعتماد: حد الائتمان', 'Approval: credit limit'), message: T('حد ائتمان العميل ' + cid + ': من ' + (old == null ? 'مش متسجّل' : M(old)) + ' إلى ' + M(v) + ' ج.م. بيتسجّل في السجل باسم المعتمد.', 'Credit limit of customer ' + cid + ': from ' + (old == null ? 'not recorded' : M(old)) + ' to ' + M(v) + ' EGP. Logged under the approver.'), reason: '' }).then(function (ap) {
        if (!ap) { if (er.isConnected) er.textContent = T('ما اتسجّلش: الاعتماد اتلغى.', 'Not saved: the approval was cancelled.'); return; }
        try { if (w.novaCreditLimit && w.novaCreditLimit.setLimit) w.novaCreditLimit.setLimit(cid, v, ap.approvedBy); else L.setLimit(cid, v); } catch (e2) { try { L.setLimit(cid, v); } catch (e3) { if (er.isConnected) er.textContent = T('ما اتسجّلش (ذاكرة الجهاز).', 'Not saved (device storage).'); return; } }
        if (k.KIND && !k.KIND.clim) k.KIND.clim = ['تسجيل / تعديل حد ائتمان عميل', 'Customer credit limit set']; k.record(['clim', { r: 'عميل ' + cid + ' — حد الائتمان من ' + (old == null ? 'مش متسجّل' : M(old)) + ' إلى ' + M(v), a: v, by: exec(), ap: ap.approvedBy }, Date.now()]);
        var dk = $('nxDock'); if (dk) dk.__k = null; say(T('اتسجّل حد الائتمان ' + M(v) + ' ج.م — باعتماد ' + ap.approvedBy + '.', 'Credit limit ' + M(v) + ' EGP recorded — approved by ' + ap.approvedBy + '.'), 'ok'); sched();
      });
    }
  }, true);
  /* R164 5: order actions, only inside the approval window (the details themselves exist only then). Only the RE-PRINT is wired (always a copy: the receipt itself carries «نسخة مكررة — COPY #n»), logged with the approver and the executor. Cancel / return of the invoice lives on the invoices screen (not reachable from this page without leaving it), the server has job/cancel + job/update but the cashier page never calls them, and fee / address edit after the send is not in the sale model — no dead buttons for those (see the round report). */
  /* R165 1: edit address + fee, cancel, return — from the details, inside the approval, each with a FRESH explicit approval and a log line (before → after, approver, executor, time, reason). The sale itself is final, so each change is a COMPENSATING local movement on the order (`adj`), marked «مستنية مزامنة» on the screen and in the log: the server is NOT touched and nothing here claims it was. */
  var ADJK = ['dlva', 'dlvk2', 'dlvr2'];
  /* R166 3: every order adjustment can be undone — only the NEWEST one that is still active (so the numbers come back exactly), with a FRESH approval, logged with the new approver + the original one; the undo is itself a line of the order log (kind «undo») and counts as an undo movement in the sync strip */
  /* R167 2: the credit side of an order. Its open charges are found in the customer's credit ledger (invoice id, the door-credit refs, and the refs this code re-created on an undo). A cancel REVERSES them (the customer's balance and available come back at once); an undo of the cancel charges the same amounts again, once (idempotent id per log line). A return takes its value first from the door amount, then from the order's credit, and only the rest is a cash refund still owed. */
  function orderCharges(sale, j) {
    var cid = custIdOf(sale, j), L = ledgerOf(), o = { cid: cid, L: L, list: [], bal: null, tot: 0 };
    if (!cid || !L) return o;
    var refs = (j.crRefs || []).map(String); if (sale && sale.id != null) refs.push(String(sale.id)); var pre = 'dlv-' + j.invoiceNo + '-';
    try { o.bal = Number(L.balance(cid)); o.list = (L.statement(cid) || []).filter(function (m) { return m.type === 'charge' && !m.reversed && (refs.indexOf(String(m.ref)) >= 0 || String(m.ref).indexOf(pre) === 0); }); } catch (e) { o.list = []; }
    o.tot = r2(o.list.reduce(function (a, m) { return a + (Number(m.amount) || 0); }, 0)); return o;
  }
  function balNow(o) { try { return o.L && o.cid ? Number(o.L.balance(o.cid)) : null; } catch (e) { return null; } }
  function adjSnap(t) { return { address: t.address == null ? null : t.address, feeNow: t.feeNow == null ? null : t.feeNow, feeDelta: t.feeDelta == null ? null : t.feeDelta, collect: t.collect, status: t.status, doneAt: t.doneAt == null ? null : t.doneAt, retQty: t.retQty ? Object.assign({}, t.retQty) : null, retVal: t.retVal == null ? null : t.retVal, refundDue: t.refundDue == null ? null : t.refundDue, crCut: t.crCut == null ? null : t.crCut, mirror: t.mirror == null ? null : t.mirror, cancelAt: t.cancelAt == null ? null : t.cancelAt, driverId: t.driverId == null ? null : t.driverId, driverName: t.driverName == null ? null : t.driverName, reassignAt: t.reassignAt == null ? null : t.reassignAt }; }
  function adjSet(t, o) { ['address', 'feeNow', 'feeDelta', 'retQty', 'retVal', 'refundDue', 'doneAt', 'crCut', 'mirror', 'cancelAt'].forEach(function (k) { if (o[k] == null) delete t[k]; else t[k] = k === 'retQty' ? Object.assign({}, o[k]) : o[k]; }); ['driverId', 'driverName'].forEach(function (k) { if (k in o && o[k] != null) t[k] = o[k]; }); if ('reassignAt' in o) { if (o.reassignAt == null) delete t.reassignAt; else t.reassignAt = o.reassignAt; } /* R169: older snapshots carry no driver — an undo of those never touches it */ t.collect = o.collect; t.status = o.status; }
  function adjActive(j) { var l = Array.isArray(j.adj) ? j.adj : [], done = {}; l.forEach(function (a) { if (a.kind === 'undo') done[a.of] = 1; }); var act = l.filter(function (a) { return a.kind !== 'undo' && !done[a.id]; }); return { done: done, last: act.length ? act[act.length - 1] : null }; }
  function adjUndo(id, eid, ap) {
    var v = ldGet(), t = v.jobs.filter(function (x) { return x.id === id; })[0]; if (!t || !t.adj) return T('الطلب مش موجود.', 'Order not found.');
    var st = adjActive(t), e = st.last; if (!e || e.id !== eid) return T('التراجع بيبدأ من آخر تعديل.', 'Undo starts from the newest change.'); if (!e.prev) return T('التعديل ده قديم ومالوش لقطة للتراجع.', 'No snapshot to undo this one.');
    var lo = null, bA = null, bB = null;
    if ((e.kind === 'cancel' && e.rv && e.rv.length) || (e.kind === 'return' && e.cr && e.cr.length)) {
      var L = ledgerOf(), cid = (e.rv || e.cr)[0].cid; if (!L || !cid) return T('سجل الآجل مش متاح — ما اتراجعش.', 'The credit ledger is not available — not undone.');
      var oc = { L: L, cid: cid }, eid = 'AJ-' + Date.now().toString(36), refs = []; bA = balNow(oc);
      try {
        if (e.kind === 'cancel') e.rv.forEach(function (r, i) { var nid = 'rc-' + eid + '-' + i; L.charge({ id: nid, customerId: r.cid, amount: r.amount, override: true, due: r.due, at: r.at }); refs.push(nid); });
        else e.cr.slice().reverse().forEach(function (pl, i) { if (pl.re) L.reverse('ch-' + pl.re, 'تراجع عن مرتجع طلب توصيل #' + t.invoiceNo); var nid = 'ru-' + eid + '-' + i; L.charge({ id: nid, customerId: pl.cid, amount: pl.amount, override: true, due: pl.due, at: pl.at }); refs.push(nid); });
      } catch (ex) { return T('ما قدرناش نرجّع الآجل (ممكن العميل سدّد منه) — ما اتراجعش.', 'The credit could not be restored (the customer may have paid part of it) — not undone.'); }
      bB = balNow(oc); t.crRefs = (t.crRefs || []).concat(refs); lo = { eid: eid };
    }
    var now = adjSnap(t); adjSet(t, e.prev);
    var en = { id: 'AJ-' + Date.now().toString(36), kind: 'undo', of: e.id, at: Date.now(), by: exec(), ap: ap.approvedBy, ap0: e.ap, why: '', pend: 1, amt: e.amt || 0, sum: T('تراجع عن «' + adjText(e) + '» — رجّع: ', 'Undo of «' + adjText(e) + '» — restored: ') + T('التحصيل ', 'door ') + M(now.collect) + ' ← ' + M(e.prev.collect) + (e.prev.status !== now.status ? T(' · الحالة ', ' · status ') + stTxt(now.status) + ' ← ' + stTxt(e.prev.status) : '') };
    t.adj = t.adj.concat([en]); ldPut(v);
    var k = K(); if (k && k.record) { if (k.KIND && !k.KIND.dlvu2) k.KIND.dlvu2 = ['تراجع عن تعديل طلب توصيل', 'Delivery order change undone']; k.record(['dlvu2', { r: '#' + t.invoiceNo + ' — ' + (t.customer || '') + ' — ' + en.sum + ' — اعتماد التعديل الأصلي: ' + (e.ap || '—') + ' — مستنية المزامنة (السيرفر ما اتعدّلش)', a: e.amt || 0, by: en.by, ap: en.ap }, Date.now()]); }
    return '';
  }
  function adjText(a) { return a.kind === 'undo' ? T('تراجع', 'Undo') : a.kind === 'edit' ? T('تعديل عنوان/رسوم', 'Address / fee edit') : a.kind === 'cancel' ? T('إلغاء الطلب', 'Order cancelled') : a.kind === 'drv' ? T('تغيير الطيار', 'Driver changed') : T('مرتجع أصناف', 'Items returned'); }
  function adjHtml(j) {
    var l = Array.isArray(j.adj) ? j.adj : []; if (!l.length) return '';
    var st = adjActive(j), bl = K() ? K().blind('drv') : true;
    return '<div class="nx-adj" role="group" aria-label="' + E(T('تعديلات على الطلب', 'Order adjustments')) + '"><h5>' + T('تعديلات على الطلب — مستنية المزامنة (السيرفر لسه ما اتعدّلش)', 'Order adjustments — waiting to sync (the server was NOT changed)') + '</h5><ul>' + l.map(function (a) {
      var un = !!st.done[a.id], ub = !bl && st.last && st.last.id === a.id && a.prev ? ' <button type="button" class="dlv-btn nx-adj-u" data-nx-adju="' + E(a.id) + '" data-nx-adjj="' + E(j.id) + '">↶ ' + T('تراجع (باعتماد جديد)', 'Undo (new approval)') + '</button>' : '';
      var sm = String(a.sum || ''); if (a.kind === 'undo') sm = sm.replace(/^\s*تراجع\s*/, ''); /* R170 1: «تراجع تراجع عن…» said twice */
      return '<li' + (un ? ' class="nx-und"' : '') + '><span class="nx-adj-t"><b>' + adjText(a) + '</b>' + (un ? ' <em>' + T('(اتراجع عنه)', '(undone)') + '</em>' : '') + '</span>' + (sm ? '<span class="nx-adj-s">' + E(sm) + '</span>' : '') + '<small class="nx-adj-m">' + (a.amt ? T('المبلغ: ', 'amount: ') + '<bdi dir="ltr">' + M(a.amt) + '</bdi> · ' : '') + T('اعتمد: ', 'approved: ') + '<bdi>' + E(a.ap || '') + '</bdi>' + (a.ap0 ? ' (' + T('الأصلي: ', 'original: ') + '<bdi>' + E(a.ap0) + '</bdi>)' : '') + ' · ' + T('نفّذ: ', 'by: ') + '<bdi>' + E(a.by || '') + '</bdi> · <bdi dir="ltr">' + whenTxt(a.at) + '</bdi>' + (a.why ? ' · ' + T('السبب: ', 'reason: ') + E(a.why) : '') + '</small>' + ub + '</li>'; /* R181 C: three separate lines per entry (title / what changed / who + when + why); the undo button is its own element, so no text of the entry ever sits next to it unspaced */
    }).join('') + '</ul></div>';
  }
  function actsHtml(j, sale) {
    var has = !!(sale && sale.id), live = j.status === 'waiting' || j.status === 'out', done = j.status === 'delivered', canc = j.status === 'cancelled';
    var bt = function (act, txt, on) { return '<button type="button" class="dlv-btn" data-nx-dact="' + act + '" data-nx-dno="' + E(j.invoiceNo) + '"' + (on ? '' : ' disabled aria-disabled="true"') + '>' + txt + '</button>'; };
    var why = canc ? T('الطلب ملغي.', 'The order is cancelled.') : !has ? T('الفاتورة مش على الجهاز ده — التعديل/المرتجع مش متاحين (الإعادة والإلغاء متاحين).', 'The invoice is not on this device — edit / return are unavailable.') : done ? T('الطلب اتسلّم — الإلغاء والتعديل مقفولين؛ المرتجع متاح.', 'Delivered — cancel and edit are closed; return is available.') : '';
    return '<div class="nx-da" role="group" aria-label="' + E(T('إجراءات الطلب (باعتماد)', 'Order actions (approved)')) + '"><h5>' + T('إجراءات الطلب — باعتماد صريح', 'Order actions — explicit approval') + '</h5><div class="nx-da-b">'
      + bt('edit', T('تعديل العنوان والرسوم', 'Edit address & fee'), live) + bt('cancel', T('إلغاء الطلب', 'Cancel order'), live || (!canc && !done)) + bt('return', T('مرتجع / تعديل أصناف', 'Return / edit items'), has && !canc) + bt('reprint', T('إعادة طباعة', 'Reprint'), has) + bt('drv', T('تغيير الطيار', 'Change the driver'), j.status === 'out') + bt('label', T('طباعة ملصق توصيل', 'Print delivery label'), !canc)
      + '</div>' + (why ? '<p class="m">' + why + '</p>' : '') + '</div>';
  }
  function curJ() { return DT ? (DT.j || jobById(DT.id) || srvJobById(DT.id)) : null; }
  function edSale(no) { return saleOf(no); }
  function edLines(sale) { return sale && Array.isArray(sale.lines) ? sale.lines.map(function (l, i) { var pr = Number(l.price != null ? l.price : l.unitPrice), qy = Number(l.qty != null ? l.qty : l.quantity != null ? l.quantity : 1); return { i: i, n: String(l.name || ''), q: qy, p: isFinite(pr) ? pr : null }; }) : []; }
  function edFormHtml(act, j, sale) {
    var q = eqOf(j, sale), lf = function (l, inner) { return '<label>' + l + inner + '</label>'; };
    var body = '', head = '<b class="nx-fh">' + (act === 'edit' ? T('تعديل العنوان والرسوم — على الطلب بس', 'Edit address & fee — on the order only') : act === 'cancel' ? T('إلغاء الطلب', 'Cancel the order') : act === 'drv' ? T('تغيير الطيار — والتحصيل بيفضل زي ما هو', 'Change the driver — the collection stays as it is') : T('مرتجع / تعديل أصناف', 'Return / edit items')) + '</b>';
    if (act === 'edit') body = lf(T('العنوان', 'Address'), '<input name="addr" maxlength="200" value="' + E(j.address || '') + '">') + lf(T('رسوم التوصيل', 'Delivery fee'), '<input name="fee" dir="ltr" inputmode="decimal" value="' + M(q.fee).replace(/,/g, '') + '">') + '<p class="nx-ed-eq" data-nx-edeq role="status"></p>';
    else if (act === 'cancel') body = lf(T('سبب الإلغاء (مطلوب)', 'Reason (required)'), '<input name="why" maxlength="160" autocomplete="off">') + '<p class="m">' + T('الطلب بيبان «ملغي» ومش بيتحصّل منه. لو اتحصّل منه مبلغ لازم يتراجع الأول.', 'The order shows as cancelled and nothing is collected. A collected amount must be undone first.') + '</p>';
    else if (act === 'drv') { var dl9 = allDrivers().filter(function (x) { return x.id !== j.driverId; }); body = '<p class="m">' + T('الطيار الحالي: ', 'Current driver: ') + '<b>' + E(j.driverName || '—') + '</b> · ' + T('اللي لسه هيتحصّل ', 'still to collect ') + '<bdi dir="ltr">' + M(j.collect) + '</bdi>' + (Number(j.got) > 0 ? ' · ' + T('المحصّل ' + M(j.got) + ' فضل على عهدة الطيار القديم', M(j.got) + ' already collected stays in the old driver custody') : '') + '</p>' + lf(T('الطيار الجديد', 'New driver'), '<select name="drv"><option value="">' + (dl9.length ? T('اختار…', 'Pick…') : T('مفيش طيار تاني', 'No other driver')) + '</option>' + dl9.map(function (x) { return '<option value="' + E(x.id) + '">' + E(x.name) + '</option>'; }).join('') + '</select>') + lf(T('سبب التغيير (مطلوب)', 'Reason (required)'), '<input name="why" maxlength="160" autocomplete="off">'); }
    else { var ls = edLines(sale), rq = j.retQty || {}; body = '<div class="nx-ed-l">' + ls.map(function (l) { var left = Math.max(0, l.q - (Number(rq[l.i]) || 0)); return '<label><span>' + E(l.n.slice(0, 40)) + ' <small>' + T('متاح للإرجاع ', 'can return ') + left + ' × ' + (l.p == null ? '—' : M(l.p)) + '</small></span><input name="r' + l.i + '" dir="ltr" inputmode="numeric" data-max="' + left + '" data-p="' + (l.p == null ? '' : l.p) + '" value="0"></label>'; }).join('') + '</div>' + lf(T('سبب المرتجع (مطلوب)', 'Reason (required)'), '<input name="why" maxlength="160" autocomplete="off">') + '<p class="nx-ed-eq" data-nx-edeq role="status"></p>'; }
    return head + body + '<p class="nx-f-why bad" data-nx-eder role="alert"></p><div class="nx-ded-b"><button type="button" class="dlv-btn pri" data-nx-edok="' + act + '">' + T('تنفيذ باعتماد', 'Do it (approval)') + '</button><button type="button" class="dlv-btn" data-nx-edx="1">' + T('إلغاء', 'Cancel') + '</button></div>';
  }
  function edLive(box, j, sale) { /* the new total with its equation, live */
    var eq = box.querySelector('[data-nx-edeq]'); if (!eq) return; var q = eqOf(j, sale), act = box.getAttribute('data-act');
    if (act === 'edit') { var f = Number(nd(String(box.querySelector('[name=fee]').value || '')).replace(',', '.')); if (!isFinite(f) || f < 0) { eq.textContent = ''; return; } var dl = r2(f - q.fee); eq.innerHTML = T('الإجمالي بعد التعديل: ', 'New total: ') + '<bdi dir="ltr">' + M(q.items) + ' + ' + M(f) + ' − ' + M(q.disc) + (q.ret > 0 ? ' − ' + M(q.ret) : '') + ' = ' + M(r2(q.total + dl)) + '</bdi>' + (Math.abs(dl) > 0.004 ? ' · ' + T('فرق ', 'change ') + '<bdi dir="ltr">' + (dl > 0 ? '+' : '') + M(dl) + '</bdi> ' + T('على التحصيل عند الباب', 'at the door') : ''); }
    else if (act === 'return') { var v = 0; [].forEach.call(box.querySelectorAll('[data-max]'), function (i) { var n = Number(nd(i.value)) || 0, p = Number(i.getAttribute('data-p')); if (n > 0 && isFinite(p)) v += n * p; }); var sc = q.items > 0 ? (q.items - q.disc) / q.items : 1; v = r2(v * sc); eq.innerHTML = T('قيمة المرتجع (بعد نسبة الخصم): ', 'Return value (after the discount share): ') + '<bdi dir="ltr">' + M(v) + '</bdi> → ' + T('الإجمالي ', 'total ') + '<bdi dir="ltr">' + M(r2(q.total - v)) + '</bdi>'; }
  }
  function ledRun(o, en) { /* the credit-ledger side of a cancel / return, all or nothing */
    var L = o.oc.L, done = [], i; try {
      if (o.kind === 'rev') { o.oc.list.forEach(function (m) { L.reverse(m.id, o.why || 'إلغاء'); done.push(m); }); en.cr1 = balNow(o.oc); }
      else { o.plan.forEach(function (p, i2) { L.reverse(p.id, o.why || 'مرتجع'); done.push(p); if (p.x < p.amount - 0.004) { var nid = 'rr-' + en.id + '-' + i2; L.charge({ id: nid, customerId: p.cid, amount: r2(p.amount - p.x), override: true, due: p.due, at: p.at }); p.re = nid; } }); en.cr1 = balNow(o.oc); }
      var ref = (o.kind === 'rev' ? [] : o.plan.filter(function (p) { return p.re; }).map(function (p) { return p.re; })); if (ref.length) en.reRefs = ref;
      return '';
    } catch (e) {
      done.forEach(function (m) { try { L.charge({ id: 'rb-' + en.id + '-' + m.id, customerId: m.cid || o.oc.cid, amount: r2(m.amount), override: true, due: m.due, at: m.at }); } catch (e2) { /* kept */ } });
      return /has-collections/.test(String(e && e.message || e)) ? T('العميل سدّد جزء من الآجل ده — اعكس التحصيل الأول.', 'The customer already paid part of this credit — reverse that collection first.') : T('ما قدرناش نحدّث رصيد الآجل — ما اتحفظش حاجة.', 'The credit balance could not be updated — nothing was saved.');
    }
  }
  function edApply(act, id, vals, ap) {
    var v = ldGet(), jj = jobById(id) || null, src = jj; if (!src) { var sj = srvJobById(id); src = sj; } if (!src) return T('الطلب مش موجود.', 'Order not found.');
    var sale = edSale(src.invoiceNo), q = eqOf(src, sale), t = mirrorOf(v, src); if (!t) return T('الطلب مش موجود.', 'Order not found.');
    var en0 = { id: 'AJ-' + Date.now().toString(36), at: Date.now(), by: exec(), ap: ap.approvedBy, why: vals.why || '', pend: 1, prev: adjSnap(t) }, gap0 = r2(q.paid + q.credit + q.door - q.refund - q.total), ledOps = null;
    if (q.dup > 0 && !t.mirror) t.mirror = 1; /* the cash tender mirrors the door amount: keep it the same money after the edit */
    if (act === 'edit') {
      var nf = r2(vals.fee), dl = r2(nf - q.fee), nc = r2((Number(t.collect) || 0) + dl); if (nc < -0.004) return T('الرسوم الجديدة أقل من اللي اتدفع — الفرق ' + M(-nc) + ' يتردّ للعميل بمرتجع.', 'The new fee is below what was paid — the difference must be refunded as a return.');
      var oa = t.address || ''; en0.kind = 'edit'; en0.sum = (vals.addr !== oa ? T('العنوان: «' + oa + '» ← «' + vals.addr + '» · ', 'Address: «' + oa + '» → «' + vals.addr + '» · ') : '') + T('الرسوم ', 'Fee ') + M(q.fee) + ' ← ' + M(nf) + T(' · الإجمالي ', ' · total ') + M(q.total) + ' ← ' + M(r2(q.total + dl)) + T(' · التحصيل ', ' · door ') + M(t.collect) + ' ← ' + M(Math.max(0, nc));
      en0.amt = Math.abs(dl); t.address = vals.addr; t.feeNow = nf; t.feeDelta = r2((Number(t.feeDelta) || 0) + dl); t.collect = Math.max(0, nc);
    } else if (act === 'drv') {
      var nd9 = allDrivers().filter(function (x) { return x.id === vals.drv; })[0], od9 = t.driverName || ''; if (t.status !== 'out') return T('الطلب مش مع طيار دلوقتي.', 'The order is not with a driver now.'); if (!nd9 || nd9.id === t.driverId) return T('اختار طيار تاني.', 'Pick a different driver.');
      en0.kind = 'drv'; en0.amt = r2(Number(t.collect) || 0); en0.sum = T('الطيار: «' + od9 + '» ← «' + nd9.name + '»', 'Driver: «' + od9 + '» → «' + nd9.name + '»') + T(' · التحصيل عند الباب ', ' · door ') + M(t.collect) + T(' (زي ما هو)', ' (unchanged)') + (Number(t.got) > 0 ? T(' · المحصّل ' + M(t.got) + ' فضل على عهدة «' + od9 + '»', ' · ' + M(t.got) + ' collected stays with «' + od9 + '»') : '');
      t.driverId = nd9.id; t.driverName = nd9.name; t.reassignAt = en0.at;
      if (nd9.id.indexOf('LD-') !== 0) { var q9 = J(ASG, []); q9.push({ invoiceId: t.invoiceId, no: t.invoiceNo, driverId: nd9.id, at: Date.now() }); try { localStorage.setItem(ASG, JSON.stringify(q9)); } catch (e9) { /* kept */ } }
    } else if (act === 'cancel') {
      if (t.status === 'delivered') return T('الطلب اتسلّم — استخدم المرتجع.', 'Delivered — use a return.'); if (Number(t.got) > 0) return T('اتحصّل ' + M(t.got) + ' من الطلب ده — اتراجع عن التحصيل الأول.', M(t.got) + ' was collected on this order — undo the collection first.');
      en0.kind = 'cancel'; en0.sum = T('الحالة: ', 'Status: ') + stTxt(t.status) + ' ← ' + T('ملغي', 'cancelled') + T(' · التحصيل ', ' · door ') + M(t.collect) + ' ← 0.00'; en0.amt = r2(Number(t.collect) || 0); t.collect = 0; t.status = 'cancelled'; t.cancelAt = en0.at;
      var oc = orderCharges(sale, t), b0 = oc.bal; if (oc.list.length) { en0.rv = oc.list.map(function (m) { return { id: m.id, amount: r2(m.amount), due: m.due, at: m.at, cid: oc.cid }; }); ledOps = { kind: 'rev', oc: oc, why: 'إلغاء طلب توصيل #' + src.invoiceNo + ' — ' + (vals.why || '') }; en0.cr0 = b0; en0.sum += T(' · الآجل ', ' · credit ') + M(oc.tot) + T(' اتعكس من رصيد العميل (الرصيد ', ' reversed from the customer (balance ') + M(b0) + ' ← ' + M(r2(b0 - oc.tot)) + ')'; } else if (q.credit > 0) en0.sum += T(' · الآجل ' + M(q.credit) + ' مش لاقيينه في سجل الآجل على الجهاز ده — مفيش اللي يتعكس', ' · credit ' + M(q.credit) + ' is not in the credit ledger on this device — nothing to reverse');
    } else {
      var rq = Object.assign({}, t.retQty || {}), v0 = 0, names = []; var sc = q.items > 0 ? (q.items - q.disc) / q.items : 1;
      edLines(sale).forEach(function (l) { var n = Math.floor(Number(vals.r[l.i]) || 0); if (n > 0 && l.p != null) { v0 += n * l.p; rq[l.i] = (Number(rq[l.i]) || 0) + n; names.push(l.n.slice(0, 24) + ' ×' + n); } }); var val = r2(v0 * sc); if (!(val > 0)) return T('اختار كمية ترجعها.', 'Pick a quantity to return.');
      var cut = r2(Math.min(Number(t.collect) || 0, val)), rf = r2(val - cut), oc2 = orderCharges(sale, t), c2 = r2(Math.min(rf, oc2.tot)), rf2 = r2(rf - c2);
      en0.kind = 'return'; en0.val = val; en0.amt = val; en0.sum = names.join('، ') + ' · ' + T('قيمة ', 'value ') + M(val) + T(' · التحصيل ', ' · door ') + M(t.collect) + ' ← ' + M(r2(t.collect - cut));
      if (c2 > 0) { var left2 = c2, plan = []; oc2.list.forEach(function (m) { if (left2 <= 0.004) return; var x = r2(Math.min(left2, Number(m.amount) || 0)); left2 = r2(left2 - x); plan.push({ id: m.id, amount: r2(m.amount), x: x, due: m.due, at: m.at, cid: oc2.cid }); }); en0.cr = plan; en0.cr0 = oc2.bal; ledOps = { kind: 'cut', oc: oc2, plan: plan, why: 'مرتجع طلب توصيل #' + src.invoiceNo + ' — ' + (vals.why || '') }; en0.sum += T(' · الآجل ', ' · credit ') + M(oc2.tot) + ' ← ' + M(r2(oc2.tot - c2)) + T(' (الرصيد ', ' (balance ') + M(oc2.bal) + ' ← ' + M(r2(oc2.bal - c2)) + ')'; }
      if (rf2 > 0) en0.sum += T(' · يتردّ للعميل نقدًا ', ' · cash refund due ') + M(rf2);
      t.retQty = rq; t.retVal = r2((Number(t.retVal) || 0) + val); t.collect = r2(t.collect - cut); t.crCut = r2((Number(t.crCut) || 0) + c2); t.refundDue = r2((Number(t.refundDue) || 0) + rf2);
    }
    /* R167 1: after a money edit / return of an order that was consistent, paid + credit + door (− refund) must equal the new total IN THE SAME MOMENT — otherwise nothing is saved */
    if (act !== 'cancel' && Math.abs(gap0) < 0.005) { var q1 = eqOf(t, sale), gap1 = r2(q1.paid + q1.credit + q1.door - q1.refund - q1.total); if (Math.abs(gap1) > 0.004) return T('الأرقام ما قفلتش بعد التعديل (المدفوع + الآجل + عند الباب ≠ الإجمالي بـ ' + M(Math.abs(gap1)) + ') — ما اتحفظش حاجة.', 'The numbers do not close after the change (' + M(Math.abs(gap1)) + ' off) — nothing was saved.'); en0.sum += T(' · مدفوع ', ' · paid ') + M(q1.paid) + ' + ' + T('آجل ', 'credit ') + M(q1.credit) + ' + ' + T('عند الباب ', 'door ') + M(q1.door) + (q1.refund > 0 ? ' − ' + M(q1.refund) : '') + ' = ' + M(q1.total); }
    if (ledOps) { var er = ledRun(ledOps, en0); if (er) return er; if (en0.reRefs) t.crRefs = (t.crRefs || []).concat(en0.reRefs); }
    t.adj = (t.adj || []).concat([en0]); ldPut(v);
    var k = K(), kd = act === 'edit' ? 'dlva' : act === 'cancel' ? 'dlvk2' : act === 'drv' ? 'dlvd2' : 'dlvr2', lab = act === 'drv' ? ['تغيير طيار طلب توصيل', 'Delivery order driver changed'] : act === 'edit' ? ['تعديل عنوان / رسوم طلب توصيل', 'Delivery order address / fee edited'] : act === 'cancel' ? ['إلغاء طلب توصيل', 'Delivery order cancelled'] : ['مرتجع أصناف على طلب توصيل', 'Delivery order items returned'];
    if (k && k.record) { if (k.KIND && !k.KIND[kd]) k.KIND[kd] = lab; k.record([kd, { r: '#' + src.invoiceNo + ' — ' + (src.customer || '') + ' — ' + en0.sum + ' — مستنية المزامنة (السيرفر ما اتعدّلش)', a: en0.val || 0, by: en0.by, ap: en0.ap, note: en0.why }, Date.now()]); }
    return '';
  }
  function srvJobById(id) { var b = srvBoard(), sj = ((b && b.jobs) || []).filter(function (x) { return 'srv-' + x.id === id; })[0]; return sj ? srvJob(sj) : null; }
  function mirrorOf(v, j) { var t = v.jobs.filter(function (x) { return x.id === j.id; })[0]; if (!t && j.srv) { t = { id: j.id, srv: 1, invoiceId: j.invoiceId, invoiceNo: j.invoiceNo, customer: j.customer, phone: j.phone, address: j.address, total: j.total, fee: j.fee || 0, collect: j.collect, got: 0, pay: [], driverId: j.driverId, driverName: j.driverName, status: j.status, at: j.at, outAt: j.outAt, doneAt: j.doneAt }; v.jobs.push(t); } return t; }
  d.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target : null; if (!t) return; var dk = $('nxDock'); if (!dk || !dk.contains(t)) return;
    var ob = t.closest('[data-nx-dact]'); var sec = dk.querySelector('.nx-da');
    if (ob && !ob.disabled && ob.getAttribute('data-nx-dact') !== 'reprint' && ob.getAttribute('data-nx-dact') !== 'label') {
      e.preventDefault(); e.stopPropagation(); var act = ob.getAttribute('data-nx-dact'), no = ob.getAttribute('data-nx-dno'), jj = curJ(); if (!jj) return; var old = dk.querySelector('.nx-edbox'); if (old) old.remove();
      var box = d.createElement('form'); box.className = 'nx-edbox'; box.setAttribute('data-act', act); box.setAttribute('novalidate', ''); box.setAttribute('role', 'group'); box.innerHTML = edFormHtml(act, jj, edSale(no)); sec.appendChild(box); edLive(box, jj, edSale(no)); var fi = box.querySelector('input'); if (fi) { try { fi.focus(); fi.select(); } catch (e0) { /* kept */ } } return;
    }
    if (t.closest('[data-nx-edx]')) { e.preventDefault(); e.stopPropagation(); var bx = t.closest('.nx-edbox'); if (bx) bx.remove(); return; }
    var au = t.closest('[data-nx-adju]'); if (au) {
      e.preventDefault(); e.stopPropagation(); var aid = au.getAttribute('data-nx-adju'), jid = au.getAttribute('data-nx-adjj'), NA2 = w.novaSaleApproval, k2 = K(); if (!NA2 || !NA2.request || !k2 || k2.blind('drv')) { say(T('الاعتماد مش متاح دلوقتي.', 'Approval is not available now.'), 'error'); return; }
      NA2.request({ title: T('اعتماد: التراجع عن تعديل الطلب', 'Approval: undo an order change'), message: T('التراجع عن آخر تعديل على الطلب — الأرقام بترجع زي ما كانت قبله بالظبط. حركة محلية مستنية المزامنة، السيرفر مش بيتعدّل.', 'Undo the newest change on the order — the numbers go back exactly. A local movement waiting to sync; the server is not changed.'), reason: '' }).then(function (ap) {
        if (!ap) { say(T('ما اتنفّذش: الاعتماد اتلغى.', 'Not done: the approval was cancelled.'), 'error'); return; }
        var m2 = adjUndo(jid, aid, ap); if (m2) { say(m2, 'error'); return; }
        var dk3 = $('nxDock'); if (dk3) dk3.__k = null; DT = { id: jid, j: jobById(jid) || srvJobById(jid) }; say(T('اتراجع باعتماد ' + ap.approvedBy + ' — الأرقام رجعت زي ما كانت.', 'Undone, approved by ' + ap.approvedBy + ' — the numbers are back.'), 'ok'); sched();
      }); return;
    }
    var ok = t.closest('[data-nx-edok]'); if (ok) {
      e.preventDefault(); e.stopPropagation(); var bx2 = ok.closest('.nx-edbox'), act2 = ok.getAttribute('data-nx-edok'), jj2 = curJ(), er = bx2.querySelector('[data-nx-eder]'), NA = w.novaSaleApproval, k = K(); if (!jj2) return;
      var vals = { why: String((bx2.querySelector('[name=why]') || {}).value || '').trim(), r: {}, drv: String((bx2.querySelector('[name=drv]') || {}).value || '') };
      if (act2 === 'drv' && !vals.drv) { er.textContent = T('اختار الطيار الجديد.', 'Pick the new driver.'); return; }
      if (act2 === 'edit') { vals.addr = String(bx2.querySelector('[name=addr]').value || '').trim(); vals.fee = Number(nd(String(bx2.querySelector('[name=fee]').value || '')).replace(',', '.')); if (!vals.addr) { er.textContent = T('اكتب العنوان.', 'Type the address.'); return; } if (!isFinite(vals.fee) || vals.fee < 0) { er.textContent = T('اكتب رسوم صحيحة (صفر أو أكتر).', 'Type a valid fee (zero or more).'); return; } if (vals.addr === (jj2.address || '') && Math.abs(vals.fee - eqOf(jj2, edSale(jj2.invoiceNo)).fee) < 0.005) { er.textContent = T('مفيش حاجة اتغيّرت.', 'Nothing changed.'); return; } }
      else { if (vals.why.length < 3) { er.textContent = T('اكتب السبب (3 حروف على الأقل).', 'Type the reason (3 characters at least).'); return; } if (act2 === 'return') { var bad = false; [].forEach.call(bx2.querySelectorAll('[data-max]'), function (i) { var n = Number(nd(i.value)) || 0, mx = Number(i.getAttribute('data-max')); if (n < 0 || n > mx || n !== Math.floor(n)) bad = true; else vals.r[i.name.slice(1)] = n; }); if (bad) { er.textContent = T('كمية مرتجع غير صحيحة (أكتر من المتاح أو سالبة).', 'Invalid return quantity.'); return; } } }
      var pre = act2 === 'edit' ? null : edApplyCheck(act2, jj2, vals); if (pre) { er.textContent = pre; return; }
      if (!k || !NA || !NA.request || k.blind('drv')) { er.textContent = T('الاعتماد مش متاح دلوقتي.', 'Approval is not available now.'); return; }
      NA.request({ title: act2 === 'edit' ? T('اعتماد: تعديل عنوان / رسوم الطلب', 'Approval: edit the order address / fee') : act2 === 'cancel' ? T('اعتماد: إلغاء الطلب', 'Approval: cancel the order') : act2 === 'drv' ? T('اعتماد: تغيير طيار الطلب', 'Approval: change the order driver') : T('اعتماد: مرتجع أصناف', 'Approval: items return'), message: T('الطلب #' + jj2.invoiceNo + ' — ' + (jj2.customer || '') + ': ' + (act2 === 'edit' ? 'تعديل على الطلب بس (مش على العميل) — حركة تعويضية محلية مستنية المزامنة، السيرفر مش بيتعدّل.' : act2 === 'cancel' ? 'إلغاء — السبب: ' + vals.why + '. حركة محلية مستنية المزامنة.' : act2 === 'drv' ? 'تغيير الطيار — السبب: ' + vals.why + '. التحصيل والعهدة المحصّلة بيفضلوا زي ما هم. حركة محلية مستنية المزامنة.' : 'مرتجع أصناف — السبب: ' + vals.why + '. حركة تعويضية محلية مستنية المزامنة.'), 'Order #' + jj2.invoiceNo + ': a compensating local movement, waiting to sync — the server is not changed.'), reason: '' }).then(function (ap) {
        if (!ap) { if (er.isConnected) er.textContent = T('ما اتنفّذش: الاعتماد اتلغى.', 'Not done: the approval was cancelled.'); return; }
        var msg = edApply(act2, jj2.id, vals, ap); if (msg) { if (er.isConnected) er.textContent = msg; return; }
        var dk2 = $('nxDock'); if (dk2) { dk2.__k = null; } DT = { id: jj2.id, j: jobById(jj2.id) || srvJobById(jj2.id) || jj2 }; say(T('اتنفّذ باعتماد ' + ap.approvedBy + ' — حركة محلية مستنية المزامنة (السيرفر ما اتعدّلش).', 'Done, approved by ' + ap.approvedBy + ' — a local movement waiting to sync (the server was not changed).'), 'ok'); sched();
      });
    }
  }, true);
  function edApplyCheck(act, j, vals) { if (act === 'drv') { if (j.status !== 'out') return T('الطلب مش مع طيار دلوقتي.', 'The order is not with a driver now.'); if (!vals.drv || vals.drv === j.driverId) return T('اختار طيار تاني.', 'Pick a different driver.'); } if (act === 'cancel') { if (j.status === 'delivered') return T('الطلب اتسلّم — استخدم المرتجع.', 'Delivered — use a return.'); if (Number(j.got) > 0) return T('اتحصّل ' + M(j.got) + ' من الطلب ده — اتراجع عن التحصيل الأول.', M(j.got) + ' was collected on this order — undo the collection first.'); } return ''; }
  d.addEventListener('input', function (e) { var bx = e.target && e.target.closest ? e.target.closest('.nx-edbox') : null; if (!bx || !curJ()) return; var er = bx.querySelector('[data-nx-eder]'); if (er) er.textContent = ''; var cj = curJ(); edLive(bx, cj, edSale(cj.invoiceNo)); }, true);
  d.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('[data-nx-dact]') : null; if (!b || b.disabled) return; e.preventDefault(); e.stopPropagation();
    var k = K(); if (!k || k.blind('drv')) { say(T('الإجراء ده محتاج اعتماد.', 'This action needs an approval.'), 'error'); return; }
    var no = b.getAttribute('data-nx-dno'), sale = saleOf(no), a = b.getAttribute('data-nx-dact'); if (!sale && a !== 'label') { say(T('الفاتورة مش على الجهاز ده.', 'The invoice is not on this device.'), 'error'); return; }
    if (a === 'label') { /* R169 6f: a MANUAL delivery label — nothing prints by itself (automatic printing stays locked until the counter-printer test) */
      var jl = jobById(no) || (ldGet().jobs.filter(function (x) { return String(x.invoiceNo) === String(no); })[0]) || null; if (!jl) { var bj = srvBoard(); var sj9 = bj && bj.jobs ? bj.jobs.filter(function (x) { return String(x.invoiceNo) === String(no); })[0] : null; jl = sj9 ? srvJob(sj9) : null; } if (!jl) { say(T('الطلب مش موجود.', 'Order not found.'), 'error'); return; }
      if (k.KIND && !k.KIND.dlvl) k.KIND.dlvl = ['طباعة ملصق توصيل (يدوي)', 'Delivery label printed (manual)']; k.record(['dlvl', { r: '#' + no + ' — ' + (jl.customer || ''), a: Number(jl.collect) || 0, by: exec(), ap: apNow() }, Date.now()]);
      var lh = '<!doctype html><meta charset="utf-8"><title>#' + E(no) + '</title><style>body{font:16px/1.5 Tahoma,Arial,sans-serif;margin:0;padding:6mm;width:90mm;direction:rtl}h1{font-size:20px;margin:0 0 4px}p{margin:2px 0}.b{font-weight:700;font-size:22px;border:2px solid #000;padding:4px 8px;margin-top:6px;display:inline-block}@page{size:100mm 70mm;margin:0}</style><h1>#' + E(no) + '</h1><p><b>' + E(jl.customer || '') + '</b></p><p dir="ltr" style="text-align:right">' + E(jl.phone || '') + '</p><p>' + E(jl.address || '') + '</p>' + (jl.driverName ? '<p>' + T('الطيار: ', 'Driver: ') + E(jl.driverName) + '</p>' : '') + (Number(jl.collect) > 0 ? '<div class="b">' + T('يتحصّل ', 'Collect ') + M(jl.collect) + '</div>' : '<div class="b">' + T('مدفوع — مفيش تحصيل', 'Paid — nothing to collect') + '</div>');
      try { var fr = d.createElement('iframe'); fr.setAttribute('aria-hidden', 'true'); fr.style.cssText = 'position:fixed;width:0;height:0;border:0;right:0;bottom:0'; d.body.appendChild(fr); fr.contentDocument.open(); fr.contentDocument.write(lh); fr.contentDocument.close(); setTimeout(function () { try { fr.contentWindow.focus(); fr.contentWindow.print(); } catch (e1) { /* the browser print dialog is the printer's job */ } setTimeout(function () { fr.remove(); }, 4000); }, 150); say(T('اتفتحت شاشة طباعة ملصق التوصيل #' + no + ' (يدوي) — اتسجّلت باسم المعتمد.', 'The label print dialog of #' + no + ' opened (manual) — logged.'), 'ok'); } catch (e2) { say(T('الطباعة مش متاحة دلوقتي.', 'Printing is not available now.'), 'error'); }
      return;
    }
    var kind = 'dlvp'; if (a !== 'reprint') return; if (k.KIND && !k.KIND[kind]) k.KIND[kind] = ['إعادة طباعة فاتورة توصيل', 'Delivery receipt reprinted'];
    k.record([kind, { r: '#' + no + ' — ' + (sale.customer || ''), a: Number(sale.total) || 0, by: exec(), ap: apNow() }, Date.now()]);
    try { var R = w.novaReceipt; if (!R || !R.reopenSale) throw new Error('no receipt'); R.reopenSale(sale); say(T('اتفتحت نسخة الفاتورة #' + no + ' للطباعة (نسخة مكررة) — اتسجّلت باسم المعتمد.', 'Receipt copy of #' + no + ' opened for printing — logged under the approver.'), 'ok'); } catch (er) { say(T('الطباعة مش متاحة دلوقتي.', 'Printing is not available now.'), 'error'); }
  }, true);
CSSX += 'html body #nxDock .nx-adj li,html body #nxDock[data-mode=t] .nx-dt .nx-adj li{display:block!important;height:auto!important;min-height:0!important;overflow:visible!important;line-height:1.7!important;padding:6px 0!important;border-bottom:1px solid #f0d9b5!important}html body #nxDock .nx-adj li:last-child{border-bottom:0!important}html body #nxDock .nx-adj li>b,html body #nxDock .nx-adj li>em{display:inline!important}html body #nxDock .nx-adj li small{display:block!important;line-height:1.6!important;margin-top:2px}html body #nxDock .nx-adj ul{gap:0!important}html body #nxDock .nx-adj{overflow:visible!important;max-height:none!important}';

  /* R181 G: an item's equation (name × quantity at unit price = total) is ONE close group read at a glance */
  CSSX += 'html body #nxDock .nx-dt .nx-itl li:not(#z0#z1){display:flex;justify-content:flex-start;align-items:baseline;flex-wrap:wrap;gap:2px 10px;padding:6px 0}html body #nxDock .nx-dt .nx-itl li>span:not(#z0#z1){flex:0 1 auto;min-width:0;font-weight:800;color:#1d2a36}html body #nxDock .nx-dt .nx-itl li>b{font-weight:800;color:#33414f}html body #nxDock .nx-dt .nx-itl li .nx-up{font:600 14px Cairo,sans-serif;color:#33414f}html body #nxDock .nx-dt .nx-itl li .nx-lt{font:800 15px Cairo,sans-serif;color:#0b4f7a;background:#eaf3fa;border-radius:6px;padding:0 8px}';
CSSX += '#nxDock[data-mode=t] .nx-dt .nx-adjs{grid-column:1/-1;grid-row:auto}#nxDock .nx-da{margin-top:8px;border-top:1px solid #d3dae2;padding-top:6px}#nxDock .nx-da h5,#nxDock .nx-adj h5{margin:0 0 4px;font:700 13.5px Cairo,sans-serif;color:#33414f}#nxDock .nx-da-b{display:flex;flex-wrap:wrap;gap:6px}#nxDock .nx-da-b .dlv-btn{min-height:44px;white-space:normal}#nxDock .nx-da-b .dlv-btn[disabled]{opacity:.55;cursor:not-allowed}#nxDock .nx-edbox{display:flex;flex-direction:column;gap:6px;margin-top:8px;padding:8px;border:1px solid #0b6ea8;border-radius:10px;background:#f4f9fd}#nxDock .nx-edbox .nx-fh{font:700 14px Cairo,sans-serif}#nxDock .nx-edbox label{display:flex;flex-direction:column;gap:3px;font:700 13.5px Cairo,sans-serif;color:#3a4550}#nxDock .nx-edbox input{min-height:44px;box-sizing:border-box;border:1px solid #cfd6de;border-radius:10px;padding:6px 10px;font:700 15px Cairo,sans-serif}#nxDock .nx-edbox .nx-ed-eq{margin:0;font:700 13.5px Cairo,sans-serif;color:#0b4f7a}#nxDock .nx-edbox .nx-ed-eq:empty,#nxDock .nx-edbox .nx-f-why:empty{display:none}#nxDock .nx-edbox .nx-f-why{margin:0;color:#b42318;font:700 13.5px Cairo,sans-serif}#nxDock .nx-ed-l{display:flex;flex-direction:column;gap:4px;max-height:140px;overflow:auto}#nxDock .nx-edbox small{font:600 13px Cairo,sans-serif;color:#33414f}#nxDock .nx-adj{margin-top:8px;padding:6px 8px;border:1px dashed #b26a00;border-radius:10px;background:#fff8ec}#nxDock .nx-dt .nx-adj li{display:block;border:0;padding:2px 0}#nxDock .nx-adj li.nx-und{opacity:.75}#nxDock .nx-adj li.nx-und>b,#nxDock .nx-adj li.nx-und>small{text-decoration:line-through}#nxDock .nx-adj .nx-adj-u{min-height:40px;margin-top:4px}#nxDock .nx-adj ul{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:4px;font:600 13.5px Cairo,sans-serif}#nxDock .nx-adj small{display:block;color:#33414f;font:600 13px Cairo,sans-serif}#nxDock .nx-cr .nx-clim{min-height:40px;margin-inline-start:6px}#nxDock .nx-cr-w{margin:4px 0 0;color:#b42318;font:700 13.5px Cairo,sans-serif}#nxDock .nx-cr .bad{color:#b42318}#nxDock .nx-cr-lim input{min-height:40px;width:120px;border:1px solid #cfd6de;border-radius:8px;padding:4px 8px;font:700 15px Cairo,sans-serif}';

  /* R181 D + F: a COMPACT card (more cards per screen, nothing dropped) and the fee line on a fixed row. Three columns — name block · accounts + timeline · money + actions — and the timeline steps are «label time» on one row */
  var Z = ':not(#z0#z1#z2#z3)', CP = 'html body #novaDlvView:not(.nx-dlv-blind) .dlv-main .dlv-job' + Z;
  CSSX += '@media (min-width:1101px){'
    + CP + '{grid-template-columns:minmax(0,1.12fr) minmax(0,1fr) clamp(252px,18vw,340px)!important;grid-template-rows:auto auto!important;grid-template-areas:"main eq money" "main ltl acts"!important;column-gap:14px!important;row-gap:3px!important;padding:7px 12px!important;align-items:start!important;min-height:0!important;height:auto!important}'
    + CP + ' .dlv-job-main{grid-area:main!important;overflow:visible!important;display:flex!important;flex-direction:row!important;height:auto!important;flex-wrap:wrap;align-content:flex-start;align-items:baseline;column-gap:14px;row-gap:3px}'
    + CP + ' .dlv-job-main>.nx-cx,' + CP + ' .dlv-job-main>.nx-why{flex:0 0 100%;margin:0}'
    + CP + ' .dlv-job-main>.dlv-job-top{flex:0 0 auto;margin:0}' + CP + ' .dlv-job-main>.dlv-job-meta{flex:1 1 auto;min-width:0;margin:0}'
    + CP + ' .dlv-job-main>.dlv-job-sub,' + CP + ' .dlv-job-main>.dlv-job-items{flex:0 1 auto;min-width:0;margin:0;min-height:0}'
    + CP + ' .dlv-job-main .nx-cx{min-height:0;gap:6px 8px}'
    + CP + ' .nx-cx .dlv-btn{height:38px!important;min-height:38px!important;padding:0 12px}'
    + CP + ' .nx-eq{grid-area:eq!important;margin:0!important}'
    + CP + ' .nx-ltl{grid-area:ltl!important;margin:0!important}'
    + CP + ' .nx-eqc{flex-direction:row!important;flex-wrap:wrap;align-items:center;gap:0 14px!important}'
    + CP + ' .nx-eqc .nx-eqs{grid-column:auto;margin:0!important;flex:0 1 auto;max-width:100%;min-width:0;white-space:normal;overflow:visible;text-overflow:clip;line-height:1.5}' /* R183: a long «الحساب مظبوط · …» line wraps inside its own column instead of running under the money block */
    + CP + ' .nx-tl{margin:2px 0 0!important;gap:2px 16px!important}'
    + CP + ' .nx-tl li{flex-direction:row!important;align-items:baseline;gap:5px!important;min-height:0!important;height:auto!important}'
    + CP + ' .nx-tl li .nx-stu{white-space:nowrap!important}'
    + CP + ' .dlv-job-money{grid-area:money!important;display:grid!important;grid-template-columns:auto minmax(0,1fr);grid-template-rows:28px 22px;column-gap:0;align-items:baseline;overflow:visible!important;min-height:50px;height:50px;margin:0}'
    + CP + ' .dlv-job-money>b{grid-column:1;grid-row:1;margin-inline-end:8px;line-height:28px}'
    + CP + ' .dlv-job-money>small:not(.nx-mfee){grid-column:2;grid-row:1;line-height:28px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}'
    + CP + ' .dlv-job-money:has(.nx-zs)>.nx-zs{grid-column:1/-1}'
    + CP + ' .dlv-job-money>.nx-mfee{grid-column:1/-1;grid-row:2;line-height:22px;margin:0;white-space:nowrap}'
    + CP + ' .dlv-job-acts{grid-area:acts!important;align-self:start!important;display:flex!important;grid-template-columns:none!important;min-height:0!important;gap:6px!important;flex-wrap:wrap!important}'
    + CP + ' .dlv-job-acts .dlv-btn,' + CP + ' .dlv-job-acts .nx-det{height:40px!important;min-height:40px!important;padding:0 10px;font-size:14px}'
    + CP + ' .dlv-job-acts .dlv-sel{max-width:130px;height:40px!important;min-height:40px!important}'
    + '}@media (min-width:1600px){' + CP + ' .dlv-job-acts{flex-wrap:nowrap!important}' + CP + ' .dlv-job-acts .dlv-sel{flex:1 1 84px;min-width:84px;max-width:116px}' + CP + ' .dlv-job-acts .dlv-btn{flex:1 1 auto;padding:0 8px;white-space:nowrap}' + CP + ' .dlv-job-acts .nx-det{flex:0 0 auto}}';
  /* R182: a LOCKED card = ONE compact row: status chips · order number — no phone, no button, no select, no cut text; the whole card is the (approval) target. Wins over the older locked grid (184px, actions column) and over every unlocked-card rule */
  var BL = 'html body #novaDlvView.nx-dlv-blind .dlv-main .dlv-job:not(#b0#b1#b2#b3#b4#b5#b6#b7#b8#b9)';
  CSSX += BL + '{display:flex!important;flex-direction:row!important;align-items:center!important;grid-template-columns:none!important;grid-template-areas:none!important;height:auto!important;min-height:46px!important;padding:8px 14px!important;overflow:hidden!important;column-gap:0!important;row-gap:0!important;box-sizing:border-box;cursor:pointer}'
    + BL + '[hidden]{display:none!important}' + BL + ' .dlv-job-main{display:flex!important;flex-direction:row!important;flex-wrap:wrap!important;align-items:center!important;gap:0 12px!important;height:auto!important;min-width:0;flex:1 1 auto;overflow:hidden}'
    + BL + ' .dlv-job-top{display:flex!important;flex-wrap:nowrap;align-items:center;gap:6px;flex:0 0 auto;margin:0!important;white-space:nowrap}'
    + BL + ' .dlv-job-meta{flex:0 0 auto;min-width:0;margin:0!important;white-space:nowrap;font:700 15px/1.4 Cairo,sans-serif;color:#1d2a36}'
    + BL + ' .dlv-job-meta>span{white-space:nowrap}'
    + BL + ' .dlv-job-acts,' + BL + ' .nx-det,' + BL + ' .nx-cx,' + BL + ' .nx-ltl,' + BL + ' .nx-why{display:none!important}';
  /* R181 C: the adjustments block — each entry is three plain lines, nothing is struck through except the title of an undone entry */
  CSSX += 'html body #nxDock .nx-adj li:not(#z0#z1){display:flex!important;flex-direction:column!important;align-items:flex-start;gap:2px!important;line-height:1.65!important;padding:8px 0!important}html body #nxDock .nx-adj li:not(#z0#z1) .nx-adj-t,html body #nxDock .nx-adj li:not(#z0#z1) .nx-adj-s,html body #nxDock .nx-adj li:not(#z0#z1) .nx-adj-m{display:block!important;max-width:100%;text-decoration:none!important;overflow-wrap:anywhere}html body #nxDock .nx-adj li .nx-adj-t{font:800 14.5px/1.6 Cairo,sans-serif;color:#1d2a36}html body #nxDock .nx-adj li .nx-adj-s{font:600 14px/1.65 Cairo,sans-serif;color:#2c3945}html body #nxDock .nx-adj li .nx-adj-m{font:500 13.5px/1.65 Cairo,sans-serif;color:#44505c;margin:0}html body #nxDock .nx-adj li.nx-und{opacity:1}html body #nxDock .nx-adj li.nx-und .nx-adj-t b{text-decoration:line-through;text-decoration-thickness:2px;color:#6a7683}html body #nxDock .nx-adj li.nx-und .nx-adj-t em{font-style:normal;font-weight:700;color:#8a4b00;background:#fff0d4;border-radius:6px;padding:0 6px}html body #nxDock .nx-adj li .nx-adj-u{margin-top:4px;align-self:flex-start}';
  function detHtml(j, sale) { return spc(detHtml0.apply(this, arguments)); }
  function detHtml0(j, sale) {
    var q = eqOf(j, sale), ls = sale && Array.isArray(sale.lines) && sale.lines.length ? sale.lines.map(function (l) { var qy = Number(l.qty || l.quantity || 1), pr = Number(l.price != null ? l.price : l.unitPrice); return { n: l.name, q: qy, p: isFinite(pr) ? pr : null }; }) : (Array.isArray(j.items) ? j.items.map(function (x) { var pp = Number(x.p != null ? x.p : x.price != null ? x.price : x.unitPrice); return { n: x.n, q: x.q || 1, p: isFinite(pp) && x.p !== '' ? pp : null }; }) : []);
    if (ls.length === 1 && ls[0].p == null && !(q.disc > 0) && q.items > 0 && Number(ls[0].q) > 0) ls[0].p = r2(q.items / Number(ls[0].q)); /* R180 D: a one-line order whose price was not kept: the price is the items amount of the order divided by the quantity (no discount) — never a guess for several lines */
    var stl = j.status === 'cancelled' ? T('ملغي — مش بيتحصّل منه', 'Cancelled — nothing is collected') : j.status === 'delivered' ? T('اتسلّم', 'Delivered') : j.status === 'out' ? T('مع الطيار', 'With the driver') : j.status === 'preparing' ? T('بيتجهز', 'Preparing') : T('جاهز — منتظر طيار', 'Ready — waiting for a driver'), tm = [[T('اتسجّل', 'Registered'), j.at], [T('طلع', 'Sent out'), j.outAt], j.status === 'cancelled' ? [T('اتلغى', 'Cancelled'), j.cancelAt || j.doneAt] : [T('اتسلّم', 'Delivered'), j.status === 'delivered' ? j.doneAt : 0]].filter(function (x) { return x[1]; }); /* R167 2: a cancelled order never reads «delivered» */
    var sub = 0, allP = ls.length > 0; ls.forEach(function (l) { if (l.p == null) allP = false; else sub += l.p * l.q; }); sub = r2(sub); var pg = allP ? r2(sub - q.items) : 0, dsc = sale ? r2(Number(sale.discount) || 0) : 0;
    var gapNote = allP && Math.abs(pg) >= 0.005 ? '<p class="nx-dt-note">' + T('مجموع الأصناف بأسعارها ', 'Items at list price ') + '<bdi dir="ltr">' + M(sub) + '</bdi> ' + (pg > 0 ? T('− ' + (dsc > 0.004 && Math.abs(dsc - pg) < 0.02 ? 'خصم الفاتورة' : 'خصم / فرق سعر') + ' ', '− ' + (dsc > 0.004 && Math.abs(dsc - pg) < 0.02 ? 'invoice discount' : 'discount / price difference') + ' ') : T('+ زيادة / فرق سعر ', '+ markup / price difference ')) + '<bdi dir="ltr">' + M(Math.abs(pg)) + '</bdi> ' + T('= أصناف ', '= items ') + '<bdi dir="ltr">' + M(q.items) + '</bdi></p>' : '';
    return '<div class="nx-dk-h"><b id="nxDkT">' + T('تفاصيل الطلب ', 'Order details ') + '<bdi dir="ltr">#' + E(j.invoiceNo) + '</bdi>' + (j.customer ? ' — <bdi>' + E(j.customer) + '</bdi>' : '') + '</b>' + (j.status === 'out' ? '<button type="button" class="dlv-btn pri nx-dt-do" ' + (j.srv ? 'data-nx-sdone="' + E(String(j.id).replace(/^srv-/, '')) + '"' : 'data-nx-ldone="' + E(j.id) + '"') + '>' + (Number(j.collect) > 0 ? T('اتسلّم للعميل وحصّل', 'Delivered — collect') : T('اتسلّم للعميل', 'Delivered')) + '</button>' : '') + '<button type="button" class="dlv-btn nx-dk-x" data-nx-dtx="1" aria-label="' + T('إغلاق التفاصيل', 'Close details') + '">×</button></div>'
      + '<div class="nx-dt"><section><h4>' + T('الأصناف', 'Items') + '</h4>' + (ls.length ? '<ul class="nx-itl">' + ls.map(function (l) { return '<li><span>' + E(String(l.n || '').slice(0, 60)) + '</span><b dir="ltr">× ' + l.q + '</b>' + (l.p != null ? '<i class="nx-up">' + T('بسعر ', 'at ') + '<bdi dir="ltr">' + M(l.p) + '</bdi>' + T(' للواحد', ' each') + '</i><bdi dir="ltr" class="nx-lt">= ' + M(l.p * l.q) + '</bdi>' : '<i class="nx-up nx-up0">' + T('سعر الواحد مش متسجّل', 'unit price not recorded') + '</i>') + '</li>'; }).join('') + '</ul>' : '<p class="m">' + T('مفيش أصناف متسجّلة على الجهاز لطلب ده.', 'No items are kept on this device for this order.') + '</p>') + '</section>'
      + '<section><h4>' + T('العميل والعنوان', 'Customer and address') + '</h4><p>' + E(j.customer || '—') + (j.phone ? ' · <bdi dir="ltr">' + E(j.phone) + '</bdi>' : '') + '</p><p>' + E(j.address || T('من غير عنوان', 'No address')) + '</p><h4>' + T('الحالة والطيار', 'Status and driver') + '</h4><p>' + stl + (j.driverName ? ' · ' + E(j.driverName) : '') + '</p>'
      + elHtml(j) + tlHtml(j) + (tm.length ? '<p class="m">' + tm.map(function (x) { return x[0] + ' ' + whenTxt(x[1]); }).join(' · ') + '</p>' + timeWarn(j) : '') + cxHtml(j) + actsHtml(j, sale) + '</section>'
      + '<section><h4>' + T('الحساب', 'The numbers') + '</h4>' + eqHtml(j, sale, 1) + creditHtml(j, sale, q) + (adjHtml(j) || '<div class="nx-adj nx-adj-0" role="group" aria-label="' + E(T('تعديلات على الطلب', 'Order adjustments')) + '"><h5>' + T('تعديلات على الطلب', 'Order adjustments') + '</h5><p class="m">' + T('مفيش تعديلات على الطلب ده — أي تعديل (عنوان / رسم / إلغاء / مرتجع) هيتسجّل هنا باعتماده.', 'No adjustments on this order — any edit (address / fee / cancel / return) is logged here with its approval.') + '</p></div>') + '</section></div>';
  }
  /* R173 7: the two columns of the details dialog are balanced by MEASURING them — the movable blocks (credit account, adjustments log, actions) go to the end of whichever column is shorter, so no column is left half empty whatever the order holds (cash / credit / delivered / cancelled) */
  function dockBalance(dk) {
    var dt = dk && dk.querySelector('.nx-dt'); if (!dt || innerWidth <= 1100) return; var sc = [].slice.call(dt.children); if (sc.length < 3) return; var A = sc[1], B = sc[2], hh = function (e) { return e.getBoundingClientRect().height; };
    var mv = [].filter.call(dt.querySelectorAll('.nx-cr,.nx-adj,.nx-da'), function (k) { return k.parentNode === A || k.parentNode === B; }); if (!mv.length) return;
    var hs = mv.map(function (k) { return hh(k) + 8; }), inA = mv.map(function (k) { return k.parentNode === A; }), baseA = hh(sc[0]) + hh(A) + 4, baseB = hh(B);
    mv.forEach(function (k, i) { if (inA[i]) baseA -= hs[i]; else baseB -= hs[i]; });
    var best = null; for (var m = 0; m < (1 << mv.length); m++) { var a = baseA, b = baseB; for (var i = 0; i < mv.length; i++) { if (m & (1 << i)) a += hs[i]; else b += hs[i]; } var df = Math.abs(a - b); if (!best || df < best.df - 0.5) best = { m: m, df: df }; }
    mv.forEach(function (k, i) { var to = best.m & (1 << i) ? A : B; if (k.parentNode !== to) to.appendChild(k); });
    mv.sort(function (x, y) { return 0; }); /* order inside a column = credit, adjustments, actions (the DOM order they were found in) */
    ['.nx-cr', '.nx-adj', '.nx-da'].forEach(function (sel) { [A, B].forEach(function (c) { var e = c.querySelector(':scope>' + sel); if (e) c.appendChild(e); }); });
  }
  function dockPaint() {
    var v = $('novaDlvView'), dk = $('nxDock'), bl = K() ? K().blind('drv') : true, vis = !!v && !v.hidden;
    if (!vis) { DC = null; DT = null; }
    if (bl && panelKind()) { savePanel(); say(T('الجلسة اتقفلت. اللوحة المفتوحة اتحفظت — اضغط «افتح» وهترجع زي ما كانت.', 'The session locked. The open panel is kept — press «Unlock» and it comes back as it was.'), 'error'); }
    if (!bl && vis && PSV && !DC && !DT && !sideOf()) restorePanel(v);
    if (!bl && vis && !DC && !DT && DCS) { var rj = jobById(DCS.id), sv = DCS; dcsPut(null); if (rj && rj.status === 'out' && Number(rj.collect) > 0) { DC = { id: sv.id, amt: sv.amt, ch: sv.ch, err: '' }; ORG = { t: 'c', k: sv.id }; ACT155 = Date.now(); say(T('رجّعنا تحصيل الطلب #' + rj.invoiceNo + (rj.customer ? ' — ' + rj.customer : '') + (String(sv.amt).trim() ? ' والمبلغ المكتوب ' + sv.amt + ' ج.م' : '') + '.', 'The collection of order #' + rj.invoiceNo + ' is back.'), 'ok'); } }
    if (DC && DT) DT = null; if (DC && !jobById(DC.id)) DC = null; if (DT && !DT.j && !jobById(DT.id)) DT = null; if (DT && bl) DT = null;
    var mode = DC ? 'c' : DT ? 't' : '', id = DC ? DC.id : DT ? DT.id : '', key = mode + id, sf = sideForm(v);
    if (mode && sf) { closeSide(v); sf = null; }
    if (!mode && sf) { d.documentElement.style.setProperty('--nxdk', Math.ceil(sf.getBoundingClientRect().height) + 'px'); v.classList.add('nx-dock-on'); }
    if (!mode) { if (dk) dk.remove(); askPaint(); if (v && !sf) v.classList.remove('nx-dock-on'); if (dockWas) { var o = ORG; dockWas = ''; if (o && vis) setTimeout(function () { var el = o.t === 'c' ? ($('novaDlvView') && $('novaDlvView').querySelector('[data-nx-ldone="' + o.k + '"],[data-nx-sdone="' + String(o.k).replace(/^srv-/, '') + '"]')) : (function () { var cd = cardOf(o.k); return cd && (cd.querySelector('[data-nx-det]') || cd); })(); el = el || cardOf(o.k); if (el && (!d.activeElement || d.activeElement === d.body || d.activeElement.closest('#nxDock') === null)) { try { el.focus({ preventScroll: true }); } catch (e) { /* kept */ } } }, 50); } return; }
    var j = mode === 't' && DT.j ? DT.j : jobById(id); if (!j) return;
    if (!dk) { dk = d.createElement('div'); dk.id = 'nxDock'; dk.setAttribute('role', 'dialog'); dk.setAttribute('aria-modal', 'false'); dk.setAttribute('aria-labelledby', 'nxDkT'); dk.dir = en() ? 'ltr' : 'rtl'; d.body.appendChild(dk); }
    var key2 = key + (mode === 't' ? '|' + j.status + '|' + r2(j.collect) : '');
    if (dk.__k !== key2) {
      dk.__k = key2; dockWas = key; LOCKASK = false; dk.setAttribute('data-mode', mode);
      if (mode === 'c') { delete DRF[DC.id]; /* R160 4: a re-opened collection always starts from the exact due amount, filled and selected — a stale typed value (even a red one) never comes back; only a lock keeps it (the saved panel) */ dk.innerHTML = '<div class="nx-dk-h"><b id="nxDkT">' + T('تحصيل الطلب ', 'Collect order ') + '<bdi dir="ltr">#' + E(j.invoiceNo) + '</bdi>' + (j.customer ? ' — <bdi>' + E(j.customer) + '</bdi>' : '') + '</b><span class="nx-dk-due">' + T('المطلوب عند الباب ', 'Due at the door ') + '<bdi dir="ltr">' + M(j.collect) + '</bdi> ' + T('ج.م', 'EGP') + '</span><button type="button" class="dlv-btn nx-dk-x" data-nx-dcx="1" aria-label="' + T('إغلاق (Esc)', 'Close (Esc)') + '">×</button></div>' + dcForm(j); var fi = dk.querySelector('[name=amt]'); if (fi) { try { fi.focus(); fi.select(); } catch (e) { /* kept */ } selForce(fi); } }
      else dk.innerHTML = detHtml(j, saleOf(j.invoiceNo));
      placeNear(dk); if (mode === 't') dockBalance(dk);
      d.documentElement.style.setProperty('--nxdk', Math.ceil(dk.getBoundingClientRect().height) + 'px'); if (v) v.classList.add('nx-dock-on');
    } else if (mode === 'c') dockLive();
    askPaint();
  }
  /* ---- search: fixed place above the list, Arabic-aware, instant, never opens a window ---- */
  var SQ = '', SB = null, sbTyped = 0; var SBF = false; /* the keyboard is in the search box: it gets it back after the page's own redraw, never otherwise */
  d.addEventListener('focusin', function (e) { SBF = !!(e.target && e.target.id === 'nxDlvQ'); }, true); d.addEventListener('pointerdown', function (e) { if (!(e.target && e.target.closest && e.target.closest('#nxDlvSearch'))) SBF = false; }, true);
  function nrm(s) { return QN(s); }
  function digitsOf(s) { return nd(String(s || '')).replace(/\D/g, '').replace(/^(?:00)?20/, '').replace(/^0+/, ''); }
  function codeOf(c) { var m = c.querySelector('.dlv-job-meta [dir=ltr]'), t = m ? nd(m.textContent).toLowerCase().replace(/^\s*#/, '').trim().split(/\s+/)[0] : ''; return t || ''; }
  function ordCore(s) { return nd(String(s || '')).replace(/\D/g, '').replace(/^0+/, ''); }
  /* an order number in any form (154 · #154 · 000154 · S-000154) or a mobile number (whole or any part of it) or part of a name — every word must match */
  function cardMatch(c, words, bl) {
    var nm = nrm((c.querySelector('.dlv-job-top b') || {}).textContent || ''), mt = c.querySelectorAll('.dlv-job-meta [dir=ltr]'), noC = mt.length ? ordCore(mt[0].textContent) : '', ph = '', cdT = codeOf(c); /* R190 2: cdT = the order code exactly as the card prints it («S-000634», «TEST-AMB») */
    for (var i = 1; i < mt.length; i++) { var dd = nd(mt[i].textContent).replace(/\D/g, ''); if (dd.length >= 7) ph = dd; }
    return words.every(function (t) {
      var z = nd(t).replace(/^#/, '').replace(/^\+/, ''), m = /^([a-z]{1,3}-?)?(\d+)$/i.exec(z);
      if (m) {
        var core = ordCore(m[2]), pd = m[2]; if (pd.indexOf('20') === 0 && pd.length >= 12) pd = '0' + pd.slice(2);
        var ordHit = !!core && !!noC && (noC === core || (core.length >= 3 && noC.indexOf(core) >= 0)), phHit = !bl && !m[1] && pd.length >= 4 && !!ph && ph.indexOf(pd) >= 0;
        if (!ordHit && !phHit) { /* R175 5: ANY part of the order number (zeros included: «0» finds #S-000140) or of the mobile — the screen promises it */ var rawNo = mt.length ? nd(mt[0].textContent).replace(/\D/g, '') : ''; ordHit = !!rawNo && m[2].length >= 1 && rawNo.indexOf(m[2]) >= 0; if (!bl && !m[1] && ph && ph.indexOf(m[2]) >= 0) phHit = true; }
        return ordHit || phHit;
      }
      var z2 = nd(t).toLowerCase().replace(/^#/, '').replace(/^\+/, ''); return nm.indexOf(nrm(t)) >= 0 || (/^[a-z][a-z0-9-]*$/.test(z2) && !!cdT && (cdT.indexOf(z2) >= 0 || cdT.replace(/-/g, '').indexOf(z2.replace(/-/g, '')) >= 0)); /* R190 2: a code typed letter by letter («t», «test-», «test-amb», «s-0005») finds the order whose printed code contains it; the customer's name is found by any part of it */
    });
  }
  function sbBuild() {
    var s = d.createElement('div'); s.id = 'nxDlvSearch'; s.setAttribute('role', 'search');
    s.innerHTML = '<label for="nxDlvQ" class="nx-sq-l">' + T('بحث', 'Search') + '</label><input id="nxDlvQ" type="text" inputmode="search" enterkeyhint="search" autocomplete="off" dir="auto" placeholder="' + T('اسم · رقم طلب · موبايل', 'Name · order no. · mobile') + '" aria-controls="nxDlvRes"><button type="button" class="dlv-btn nx-sq-x" data-nx-sqx="1" aria-label="' + T('مسح البحث', 'Clear search') + '" style="visibility:hidden" disabled>×</button><span class="nx-sq-n" id="nxDlvRes" role="status" aria-live="polite"></span>';
    s.querySelector('input').addEventListener('input', function () { SQ = this.value; sbTyped = Date.now(); sbApply(); });
    return s;
  }
  /* R174 5: the search wording and the cards follow ONE flag — the view's own «nx-dlv-blind» class (what the card CSS reads) — and it is re-applied the moment that class changes, so coming back from the sale screen can never show the locked wording over open cards */
  PASSES.push(function () { try { var vv0 = $('novaDlvView'); if (vv0 && !vv0.__nxBl) { vv0.__nxBl = 1; new MutationObserver(function () { sbApply(); }).observe(vv0, { attributes: true, attributeFilter: ['class', 'hidden'] }); } } catch (e) { /* kept */ } });
  function sqPlace() { /* R190 8: the counter and the × sit right AFTER the typed text (text · counter · ×) instead of far away on the box's far edge — one group that follows the text, never past the box edge */
    if (!SB) return; var inp = SB.querySelector('input'), x = SB.querySelector('.nx-sq-x'), cn = SB.querySelector('.nx-sq-n'); if (!inp || !x || !cn) return;
    var rtl = w.getComputedStyle(SB).direction === 'rtl', clr = function () { ['right', 'left', 'inset-inline-end'].forEach(function (p) { x.style.removeProperty(p); cn.style.removeProperty(p); }); };
    if (!rtl || !SQ) { clr(); return; }
    var m = SB.querySelector('.nx-sq-m'); if (!m) { m = d.createElement('span'); m.className = 'nx-sq-m'; m.setAttribute('aria-hidden', 'true'); SB.appendChild(m); }
    var cs = w.getComputedStyle(inp); m.style.font = cs.font; m.style.letterSpacing = cs.letterSpacing; m.textContent = inp.value || ''; var tw = m.getBoundingClientRect().width, ir = inp.getBoundingClientRect(), sr = SB.getBoundingClientRect(), padR = parseFloat(cs.paddingRight) || 18;
    var cw = cn.textContent ? cn.getBoundingClientRect().width : 0, xw = 44, grp = cw + (cw ? 2 : 0) + xw, R = sr.right - (ir.right - padR - tw - 12); R = Math.max(4, Math.min(R, sr.width - grp - 4));
    var set = function (e, r) { e.style.setProperty('inset-inline-end', 'auto', 'important'); e.style.setProperty('left', 'auto', 'important'); e.style.setProperty('right', Math.round(r) + 'px', 'important'); };
    if (cw) set(cn, R); set(x, R + cw + (cw ? 2 : 0));
  }
  function sbApply() {
    var v = $('novaDlvView'); if (!v || v.hidden || !SB) return; var bl = v.classList.contains('nx-dlv-blind'), inp = SB.querySelector('input'), x = SB.querySelector('.nx-sq-x'), cn = SB.querySelector('.nx-sq-n');
    if (inp.value !== SQ) inp.value = SQ; inp.disabled = false; x.style.visibility = !SQ ? 'hidden' : 'visible'; x.disabled = !SQ; var ph = bl ? T('اسم · رقم طلب', 'Name · order no.') : T('اسم · رقم طلب · موبايل', 'Name · order no. · mobile'); if (inp.placeholder !== ph) inp.placeholder = ph;
    var q = nrm(SQ), words = SQ.trim().split(/\s+/).filter(Boolean), cards = [].slice.call(v.querySelectorAll('.dlv-main .dlv-job')), shown = 0, on = !!q; v.classList.toggle('nx-sq-on', bl && on);
    var lockQ = bl && on && words.some(function (t) { var z = nd(t).toLowerCase().replace(/^#/, ''); return !/^[#+]?([a-z]{1,3}-?)?\d+$/i.test(nd(t)) && !(/^[a-z][a-z0-9-]*$/.test(z) && cards.some(function (c) { return codeOf(c).indexOf(z) >= 0; })); }); /* R190 2: a letter code that the page really prints (TEST-AMB) is searchable even while the names are locked; only a real NAME is announced as locked */ /* R171 1: a NAME typed while the details are locked cannot be matched (the names are not in the page) — say so out loud, never count to 0 in silence */
    cards.forEach(function (c) { var hide = on && !lockQ && !cardMatch(c, words, bl); if (c.hidden !== hide) c.hidden = hide; if (!hide) shown++; });
        var ln = $('nxDlvLockNote'); if (bl && $('nxDlvBar')) { if (!ln) { ln = d.createElement('div'); ln.id = 'nxDlvLockNote'; ln.setAttribute('role', 'note'); ln.innerHTML = '<span>' + T('مقفولة — الاسم والعنوان والمبلغ بيظهروا بعد اعتماد صاحب / مدير (10 دقايق).', 'Locked — name, address and amount show after an owner / manager approval (10 minutes).') + '</span><button type="button" class="dlv-btn pri" data-nx-unlock155="1">' + T('افتح العهدة والتحصيل', 'Unlock custody and collection') + '</button>'; var hs0 = $('nxDlvHs'); if (hs0) hs0.insertBefore(ln, hs0.firstChild); else $('nxDlvBar').insertAdjacentElement('afterend', ln); } else { var hs1 = $('nxDlvHs'); if (hs1 && ln.parentNode !== hs1) hs1.insertBefore(ln, hs1.firstChild); } } else if (ln) ln.remove(); /* R174 6: ONE lock message with ONE unlock button (the head pill, the rail box and the second button are hidden while locked) */
    var nr = $('nxDlvNoRes'), ln2 = $('nxDlvLockNote'); if (lockQ && ln2) { if (!nr || nr.parentNode !== ln2) { if (nr) nr.remove(); nr = d.createElement('span'); nr.id = 'nxDlvNoRes'; ln2.insertBefore(nr, ln2.firstChild); } var lk = 'L' + SQ.length; if (nr.__k !== lk) { nr.__k = lk; nr.innerHTML = '<b>' + T('البحث بالاسم مقفول —', 'Name search is locked —') + '</b>' + T('اكتب رقم الطلب (مثلًا 154) أو افتح العهدة. الكروت كلها معروضة زي ما هي.', 'type an order number (e.g. 154) or unlock. All cards stay as they are.'); } nr.hidden = false; } else if (nr) nr.remove(); /* R186 3: the message lives in the SAME fixed strip slot — nothing is inserted, nothing moves */
    var fo = v.querySelector('.dlv-f.on'), fon = fo ? fo.getAttribute('data-dlv-filter') : 'all', fnm = fo ? ((fo.querySelector('span') || {}).textContent || '').trim() : '';
    var cfull = lockQ ? T('بحث الاسم مقفول', 'name search locked') : on ? (fon === 'all' ? T(shown + ' طلب من ' + cards.length, shown + ' of ' + cards.length) : T(shown + ' طلب من ' + cards.length + ' في «' + fnm + '»', shown + ' of ' + cards.length + ' in «' + fnm + '»')) : '', cshort = lockQ ? T('مقفول', 'locked') : on ? T(shown + ' من ' + cards.length, shown + ' / ' + cards.length) : ''; if (cn.textContent !== cshort) cn.textContent = cshort; if (cn.getAttribute('title') !== cfull) { cn.setAttribute('title', cfull); cn.setAttribute('aria-label', cfull); cn.setAttribute('role', 'status'); } /* R189 3: the counter is short («1 من 20», the full sentence is its tooltip / spoken name) so it sits glued to the × as ONE group */ /* R175 5: the denominator is NAMED — «من 13» is «الكل»; inside a filter it says which filter's count it is */
    sqPlace(); var sk0 = (on ? 1 : 0) + '|' + shown + '|' + cards.length + '|' + SQ; if (sbApply.__sk !== sk0) { sbApply.__sk = sk0; sched(); } /* the single empty state (search or filter) follows what the search just did */
  }
  /* ---- forms (add driver · receive cash · record a collection · sign in): they open in the SAME fixed panel as the collection, never under the fold; Arabic reasons appear while typing, the button LOOKS disabled before the press ---- */
  var FSEL = '#novaDlvView [data-dlv-form=driver],#novaDlvView [data-dlv-form=settle],#novaDlvView [data-dlv-form=login],#novaDlvView .nx-coll', FV = {};
  function fkind(f) { return f.classList.contains('nx-coll') ? 'coll' : f.getAttribute('data-dlv-form'); }
  function fkey(f) { return fkind(f) + (f.getAttribute('data-driver') || ((f.previousElementSibling && f.previousElementSibling.getAttribute && f.previousElementSibling.getAttribute('data-driver')) || '')); }
  function fhold(f) {
    var h = f.getAttribute('data-nx-hold'); if (h != null && h !== '') return Number(h);
    var drv = f.getAttribute('data-driver'); if (fkind(f) === 'settle' && drv) { try { var bd = w.novaDelivery.board(), dr = ((bd && bd.drivers) || []).filter(function (x) { return String(x.id) === String(drv); })[0]; if (dr) return (dr.custody && dr.custody.outstanding || 0) / 100; } catch (e) { /* no board */ } }
    return null;
  }
  function fcheck(f) {
    var k = fkind(f), v = function (n) { var i = f.querySelector('[name=' + n + ']'); return i ? String(i.value).trim() : ''; }, bad = [], num = function (n) { return Number(nd(v(n)).replace(',', '.')); };
    if (k === 'driver') { if (!v('name')) bad.push(['name', T('اكتب اسم الطيار', 'Type the driver name')]); var pn = nd(v('pin')); if (!pn) bad.push(['pin', T('اكتب رقم سري للدخول (٤ أرقام أو أكتر)', 'Type a sign-in code (4+ digits)')]); else if (!/^[0-9]{4,8}$/.test(pn)) bad.push(['pin', T('الرقم السري ٤ لـ ٨ أرقام بس', 'The code is 4 to 8 digits only')]); }
    else if (k === 'settle' || k === 'coll') {
      var am = num('amount'), hd = fhold(f);
      if (!v('amount')) bad.push(['amount', T('اكتب المبلغ المستلم', 'Type the amount received')]);
      else if (!isFinite(am) || am <= 0) bad.push(['amount', T('المبلغ لازم يكون رقم أكبر من صفر', 'The amount must be a number above zero')]);
      else if (hd != null && isFinite(hd) && am > hd + 0.004) bad.push(['amount', T('المبلغ أكبر من العهدة اللي مع الطيار (' + M(hd) + ' ج.م)', 'More than the driver holds (' + M(hd) + ' EGP)')]);
    }
    else if (k === 'login') { if (!v('user')) bad.push(['user', T('اكتب اسم المستخدم', 'Type the user name')]); if (!v('pass')) bad.push(['pass', T('اكتب كلمة السر', 'Type the password')]); }
    return bad;
  }
  function ftitle(f) {
    var k = fkind(f), c = f.closest('.dlv-drv'), nm = c ? ((c.querySelector('.dlv-drv-top b') || {}).textContent || '') : '', hd = fhold(f), hs = hd != null && isFinite(hd) ? ' — ' + T('معاه ', 'holds ') + M(hd) + ' ' + T('ج.م', 'EGP') : '';
    return k === 'driver' ? T('إضافة طيار', 'Add a driver') : k === 'settle' ? T('استلام نقدية من الطيار «' + nm + '»', 'Receive cash from driver «' + nm + '»') + hs : k === 'coll' ? T('تسجيل تحصيل من الطيار «' + nm + '»', 'Record a collection from driver «' + nm + '»') + hs : '';
  }
  function fpaint(f, touched) {
    var bad = fcheck(f), k = fkind(f), key = fkey(f); f.setAttribute('novalidate', ''); if (k !== 'login' && !f.getAttribute('role')) { f.setAttribute('role', 'dialog'); f.setAttribute('aria-modal', 'false'); }
    if (k !== 'login' && !f.querySelector('.nx-fh')) { var h = d.createElement('b'); h.className = 'nx-fh'; h.textContent = ftitle(f); f.insertBefore(h, f.firstChild); f.setAttribute('aria-label', h.textContent); }
    var st = FV[key] || (FV[key] = {}), first = !f.__nxV, shownN = {}, perField = k === 'driver' || k === 'login'; f.__nxV = 1;
    [].forEach.call(f.querySelectorAll('input:not([type=hidden]),select'), function (i) {
      if (!i.parentNode.classList.contains('nx-fg')) { var fa = d.activeElement === i, s0 = fa && i.selectionStart != null ? i.selectionStart : null, e0 = fa && i.selectionEnd != null ? i.selectionEnd : null, g = d.createElement('div'); g.className = 'nx-fg'; i.parentNode.insertBefore(g, i); g.appendChild(i); if (fa) { try { i.focus({ preventScroll: true }); if (s0 != null) i.setSelectionRange(s0, e0); } catch (e3) { /* kept */ } } }
      if (first && i.name && st[i.name] !== undefined && i.value !== st[i.name]) i.value = st[i.name];
      if (first && i.name === 'pin' && PINV && PINV.k === key && PINV.v && !i.value) i.value = PINV.v; /* the page redraws itself every 10 s: what was typed comes back */
      if (i.tagName !== 'INPUT') return;
      var m = bad.filter(function (b) { return b[0] === i.name; })[0], e = i.parentNode.querySelector('.nx-fe');
      if (!e) { e = d.createElement('small'); e.className = 'nx-fe'; e.setAttribute('data-for', i.name); e.setAttribute('role', 'status'); i.parentNode.appendChild(e); }
      var show = m && (touched || f.__nxT || i.__nxT || (st[i.name] !== undefined && String(st[i.name]) !== '' && i.value !== '')); if (e.textContent !== (show ? m[1] : '')) e.textContent = show ? m[1] : ''; if (show && perField) shownN[i.name] = 1; i.setAttribute('aria-invalid', show ? 'true' : 'false');
    });
    if (first && FV.__f && FV.__f.k === key) { var fi = f.querySelector('[name=' + FV.__f.n + ']'); if (fi && d.activeElement !== fi) { try { fi.focus({ preventScroll: true }); if (FV.__f.s != null && fi.setSelectionRange) fi.setSelectionRange(FV.__f.s, FV.__f.e); } catch (e2) { /* kept */ } } }
    if (first && f.__nxFresh) { f.__nxFresh = 0; var am = k === 'coll' || k === 'settle' ? f.querySelector('[name=amount]') : null; if (am) { try { am.focus({ preventScroll: true }); am.select(); } catch (e4) { /* kept */ } selForce(am); } } /* R161 1: a form the cashier just OPENED (or got back after a lock) has its amount filled and SELECTED — the first typed digit replaces it */
    var why = f.querySelector('.nx-f-why'), row = f.querySelector('.dlv-row'); if (!why && row) { why = d.createElement('p'); why.className = 'nx-f-why'; why.setAttribute('role', 'status'); row.insertAdjacentElement('beforebegin', why); }
    if (why) { var rest0 = bad.filter(function (b) { return !shownN[b[0]]; })[0], tx = bad.length ? (rest0 ? rest0[1] : T('صلّح الخانة المعلّمة بالأحمر.', 'Fix the field marked in red.')) : (k === 'login' ? '' : T('جاهز', 'Ready')); if (why.textContent !== tx) why.textContent = tx; why.classList.toggle('bad', !!bad.length); }
    var ok = f.querySelector('button[type=submit]'); if (ok) { ok.classList.toggle('nx-dis', !!bad.length); ok.setAttribute('aria-disabled', String(!!bad.length)); ok.title = bad.length ? bad[0][1] : ''; }
    return bad;
  }
  w.addEventListener('submit', function (e) { /* window capture: before every other submit handler of the page */
    var f = e.target && e.target.closest && e.target.closest(FSEL); if (!f) return;
    f.__nxT = 1; var bad = fpaint(f, true); if (!bad.length) { if (fkind(f) !== 'coll') PENDF = { key: fkey(f), at: Date.now() }; return; } e.preventDefault(); e.stopImmediatePropagation(); var i = f.querySelector('[name=' + bad[0][0] + ']'); if (i) i.focus();
  }, true);
  d.addEventListener('input', function (e) { var f = e.target && e.target.closest && e.target.closest(FSEL); if (!f) return; if (e.target.name) { e.target.__nxT = 1; if (e.target.name === 'pin' && fkind(f) === 'driver') PINV = { k: fkey(f), v: e.target.value, show: PINV && PINV.k === fkey(f) && PINV.show }; if (fkind(f) !== 'login' && e.target.name !== 'pin' && e.target.name !== 'pass') (FV[fkey(f)] || (FV[fkey(f)] = {}))[e.target.name] = e.target.value; } fpaint(f, false); }, true);
  d.addEventListener('change', function (e) { var f = e.target && e.target.closest && e.target.closest(FSEL); if (!f || f.__nxDrop || !e.target.name || fkind(f) === 'login' || e.target.name === 'pin' || e.target.name === 'pass') return; (FV[fkey(f)] || (FV[fkey(f)] = {}))[e.target.name] = e.target.value; }, true);
  d.addEventListener('focusin', function (e) { var f = e.target && e.target.closest && e.target.closest(FSEL); if (f && e.target.name) FV.__f = { k: fkey(f), n: e.target.name, s: e.target.selectionStart, e: e.target.selectionEnd }; }, true);
  d.addEventListener('keyup', function (e) { var f = e.target && e.target.closest && e.target.closest(FSEL); if (f && e.target.name && FV.__f) { FV.__f.s = e.target.selectionStart; FV.__f.e = e.target.selectionEnd; } }, true);
  /* R162 3: a selected amount is also MARKED (amber box) — the native selection paint is not reliable after a lock / re-open, the marker is */
  function selMark(i) { if (!i || i.tagName !== 'INPUT') return; var on = d.activeElement === i && !!i.value && i.selectionStart === 0 && i.selectionEnd === i.value.length; if (i.classList.contains('nx-allsel') !== on) i.classList.toggle('nx-allsel', on); }
  function selAmt(el) { return el && el.matches && el.matches('#novaDlvView [name=amount],#nxDock [name=amt]'); }
  ['focusin', 'select', 'keyup', 'input', 'mouseup', 'pointerup'].forEach(function (n) { d.addEventListener(n, function (e) { if (selAmt(e.target)) setTimeout(function () { selMark(e.target); }, 0); }, true); });
  d.addEventListener('focusout', function (e) { if (selAmt(e.target)) e.target.classList.remove('nx-allsel'); }, true);
  d.addEventListener('selectionchange', function () { var a = d.activeElement; if (selAmt(a)) selMark(a); });
  PASSES.push(DLVP[DLVP.length] = function () { var a = d.activeElement; if (selAmt(a)) selMark(a); });
  function selForce(i) { if (!i) return; var go = function () { if (!i.isConnected || i.__nxT) return; try { if (d.activeElement !== i) i.focus({ preventScroll: true }); i.select(); selMark(i); } catch (e) { /* kept */ } }; go(); requestAnimationFrame(go); setTimeout(go, 160); }
  var PINV = null; /* R161 2: the code typed in the add-driver form lives in MEMORY only (never in any storage) so the page's own 10-second redraw and the show/hide toggle never wipe it; gone when the form closes */
  /* R164 1: the driver's code is wiped COMPLETELY on every way out of the add/edit-driver window (Escape, «إلغاء», the × / another panel, a lock, an approval that ended): the memory copy goes AND the field's own value is emptied, so a reopened window always starts with an empty field and the «إظهار» button has nothing to reveal. Only the 10-second redraw of a window that stays open keeps what was typed (it comes back masked). */
  function pinWipe() { PINV = null; try { [].forEach.call(d.querySelectorAll('[data-dlv-form=driver] [name=pin]'), function (i) { i.value = ''; i.type = 'password'; }); [].forEach.call(d.querySelectorAll('[data-nx-pinshow]'), function (b) { b.setAttribute('aria-pressed', 'false'); b.textContent = T('إظهار', 'Show'); }); } catch (e) { /* kept */ } }
  d.addEventListener('click', function (e) { var b = e.target && e.target.closest ? e.target.closest('[data-dlv-act=cancel-form]') : null; if (b && b.closest('[data-dlv-form=driver]')) pinWipe(); }, true); /* any cancel press — a real one, Escape's or another panel's closing — wipes the code */
  var PENDF = null; /* a valid submit waits to see the form go away: only then its typed values are dropped (a failed save keeps them) */
  /* R159 9: the driver's sign-in code is masked (a password field, never saved, no autofill) with an optional «إظهار» toggle that resets on every redraw */
  function pinMask(v) {
    var pi = v.querySelector('[data-dlv-form=driver] [name=pin]'); if (!pi) return;
    var pkey = fkey(pi.closest('[data-dlv-form=driver]')); if (PINV && PINV.k !== pkey) PINV = null;
    if (!pi.hasAttribute('data-nx-pm')) { pi.setAttribute('data-nx-pm', '1'); pi.type = PINV && PINV.show ? 'text' : 'password'; pi.setAttribute('autocomplete', 'new-password'); pi.setAttribute('data-lpignore', 'true'); }
    var par = pi.parentElement; if (!par || !par.classList.contains('nx-fg')) return; /* the field group is built first; the toggle lives INSIDE it, over the field's left end (no extra row, nothing moves) */
    [].forEach.call(v.querySelectorAll('[data-nx-pinshow]'), function (b) { if (b.parentElement !== par) b.remove(); });
    if (!par.querySelector('[data-nx-pinshow]')) pi.insertAdjacentHTML('afterend', '<button type="button" class="dlv-btn nx-pinshow" data-nx-pinshow="1" aria-pressed="' + (PINV && PINV.show ? 'true' : 'false') + '" aria-label="' + E(T('إظهار الرقم السري', 'Show the code')) + '">' + (PINV && PINV.show ? T('إخفاء', 'Hide') : T('إظهار', 'Show')) + '</button>');
  }
  d.addEventListener('click', function (e) { var b = e.target && e.target.closest ? e.target.closest('[data-nx-pinshow]') : null; if (!b) return; var pi = b.previousElementSibling; if (!pi || pi.name !== 'pin') return; var on = pi.type === 'password'; pi.type = on ? 'text' : 'password'; b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.textContent = on ? T('إخفاء', 'Hide') : T('إظهار', 'Show'); var pf = pi.closest('[data-dlv-form=driver]'); if (pf) PINV = { k: fkey(pf), v: pi.value, show: on }; try { pi.focus(); } catch (e2) { /* kept */ } }, true);
  function formsPaint(v) {
    var fs = v.querySelectorAll(FSEL); [].forEach.call(fs, function (f) { fpaint(f, false); if (!f.__nxPl && fkind(f) !== 'login') { f.__nxPl = 1; placeNear(f); } }); pinMask(v); if (PINV) { try { if (K() && K().blind('drv')) pinWipe(); } catch (e5) { /* kept */ } if (PINV && !v.querySelector('[data-dlv-form=driver]')) { if (!PINV.gone) PINV.gone = Date.now(); else if (Date.now() - PINV.gone > 250) pinWipe(); } else if (PINV) PINV.gone = 0; } /* R162 4: the code survives Escape / إلغاء / a redraw and comes back MASKED; only a lock or a saved driver drops it */
    if (PENDF) { var still = [].some.call(fs, function (f) { return fkey(f) === PENDF.key; }); if (!still && Date.now() - PENDF.at > 600) { delete FV[PENDF.key]; PINV = null; PENDF = null; } else if (Date.now() - PENDF.at > 30000) PENDF = null; }
  }
  d.addEventListener('click', function (e) { if (e.target && e.target.closest && e.target.closest('[data-dlv-filter],[data-dlv-act=reload]')) { PIN = null; sched(); } }, true);
  d.addEventListener('click', function (e) { /* an explicit Cancel (a real press, not Escape / × / a lock) is the only thing that throws typed values away */
    if (!e.isTrusted) return; var b = e.target && e.target.closest && e.target.closest('[data-dlv-act=cancel-form],[data-nx-coll-x]'); if (b) { var f = b.closest(FSEL); if (f && fkind(f) !== 'driver') delete FV[fkey(f)]; return; }
    var c = e.target && e.target.closest && e.target.closest('.nx-dc [data-nx-dcx]:not(.nx-dk-x)'); if (c) { var fm = c.closest('.nx-dc'); if (fm) delete DRF[fm.getAttribute('data-nx-dc')]; }
  }, true);
  function sideForm(v) { return v ? v.querySelector('.dlv-form[data-dlv-form=driver],.dlv-form[data-dlv-form=settle],.nx-coll') : null; }
  function closeSide(v) { v = v || $('novaDlvView'); if (!v) return; var c = v.querySelector('.nx-coll [data-nx-coll-x]'); if (c) c.click(); if (v.querySelector('[data-dlv-form=driver],[data-dlv-form=settle]')) { var cc = v.querySelector('[data-dlv-act=cancel-form]'); if (cc) cc.click(); } }
  d.addEventListener('pointerdown', function (e) { var b = e.target && e.target.closest && e.target.closest('#novaDlvView [data-nx-coll],#novaDlvView [data-dlv-act=add-driver],#novaDlvView [data-dlv-act=settle]'); if (!b) return; closeSide(); DC = null; DT = null; LOCKASK = false; }, true); /* one panel at a time */
  /* ---- Escape closes whatever is open on this page and gives the keyboard back to the place that opened it; Ctrl+Z undoes the last delivery action ---- */
  var LASTO = null;
  d.addEventListener('pointerdown', function (e) { var t = e.target && e.target.closest ? e.target.closest('[data-dlv-act=add-driver],[data-dlv-act=settle],[data-nx-coll],[data-nx-ldone],[data-nx-sdone],.dlv-job') : null; if (t) LASTO = { sel: t.hasAttribute('data-dlv-act') ? '[data-dlv-act=' + t.getAttribute('data-dlv-act') + ']' + (t.getAttribute('data-driver') ? '[data-driver="' + t.getAttribute('data-driver') + '"]' : '') : t.hasAttribute('data-nx-coll') ? '[data-nx-coll][data-driver="' + t.getAttribute('data-driver') + '"]' : '', drv: t.getAttribute('data-driver') || '' }; }, true);
  /* R161 6: the panel opens NEXT TO the press that opened it — the details / collection panel right under (or over) its card, the driver forms level with the rail button — and its close / confirm buttons sit at the end that is nearest to that press; nothing in the page moves (the panels float over the list) */
  var OPN = null;
  d.addEventListener('click', function (e) { var b = e.target && e.target.closest ? e.target.closest('#novaDlvView [data-nx-det],#novaDlvView [data-nx-ldone],#novaDlvView [data-nx-sdone],#novaDlvView [data-nx-coll],#novaDlvView [data-dlv-act=add-driver],#novaDlvView [data-dlv-act=settle]') : null; if (!b) return; var r = b.getBoundingClientRect(); OPN = { el: b, t: r.top, b: r.bottom, rail: !!b.closest('.dlv-rail'), at: Date.now() }; }, true);
  function placeNear(p) {
    if (!p || w.innerWidth <= 800) return;
    ['top', 'bottom', 'max-height'].forEach(function (k) { p.style.removeProperty(k); });
    var o = OPN, vh = w.innerHeight, lim = vh - 62, pr = p.getBoundingClientRect(), h = Math.ceil(pr.height), top = null;
    if (o && Date.now() - o.at < 30000) {
      var r = o.el && o.el.isConnected ? o.el.getBoundingClientRect() : { top: o.t, bottom: o.b };
      if (r.bottom > 60 && r.top < lim) {
        if (o.rail) { var bt = p.querySelector('.dlv-row button[type=submit],.dlv-row button'), off = bt ? bt.getBoundingClientRect().top + bt.getBoundingClientRect().height / 2 - pr.top : 80; top = Math.min(Math.max(r.top + (r.bottom - r.top) / 2 - off, 60), Math.max(60, lim - h)); }
        else if (r.bottom + 8 + h <= lim) top = r.bottom + 8;
        else if (r.top - 8 - h >= 56) top = r.top - 8 - h;
      }
    }
    if (top == null) return;
    p.style.setProperty('top', Math.round(top) + 'px', 'important'); p.style.setProperty('bottom', 'auto', 'important'); p.style.setProperty('max-height', Math.max(140, Math.floor(lim - top)) + 'px', 'important');
  }
  /* R161 3: the page redraws itself every 10 s and rebuilds its buttons — a button that HAD the keyboard (the ring on «تسجيل تحصيل» after Escape) must still have it afterwards, so Enter / Space keep working; found again by what it is and whose card it sits on */
  var FKP = null;
  function fkSig(el) {
    var c = el.closest('.dlv-job'), dr = el.closest('.dlv-drv'), dd = dr && dr.querySelector('[data-driver]'), sc = c ? 'j' + (c.getAttribute('data-nx-lj') || ((c.querySelector('.dlv-job-meta [dir=ltr]') || {}).textContent || '')) : dr ? 'd' + (dr.getAttribute('data-nx-ld') || (dd ? dd.getAttribute('data-driver') : '') || ((dr.querySelector('.dlv-drv-top b') || {}).textContent || '')) : 'p',
      at = [].filter.call(el.attributes, function (a) { return /^data-(nx|dlv)/.test(a.name); }).map(function (a) { return a.name + '=' + a.value; }).sort().join('&');
    return { sc: sc, at: at, tag: el.tagName, tx: el.tagName === 'BUTTON' ? (el.textContent || '').trim() : '' };
  }
  function fkFind(v, g) {
    var all = v.querySelectorAll(g.tag === 'BUTTON' ? 'button' : '.dlv-job');
    for (var i = 0; i < all.length; i++) { var q = fkSig(all[i]); if (q.sc === g.sc && q.at === g.at && q.tx === g.tx) return all[i]; }
    return null;
  }
  d.addEventListener('focusin', function (e) { var t = e.target, v = $('novaDlvView'); FKP = null; if (!t || !t.closest || !v || !v.contains(t) || t === v) return; if (t.tagName === 'BUTTON' || t.classList.contains('dlv-job')) FKP = { sig: fkSig(t), el: t }; }, true);
  d.addEventListener('pointerdown', function () { FKP = null; }, true); /* a press anywhere hands the pointer the control */
  d.addEventListener('click', function () { var t = d.activeElement, v = $('novaDlvView'); if (t && t.tagName === 'BUTTON' && v && v.contains(t)) FKP = { sig: fkSig(t), el: t }; }, true); /* a press on a button that already had the ring fires no focusin: take it again here */
  d.addEventListener('focusout', function (e) { var t = e.target; setTimeout(function () { if (FKP && FKP.el === t && t.isConnected && d.activeElement !== t) FKP = null; }, 0); }, true);
  PASSES.push(DLVP[DLVP.length] = function () {
    var v = $('novaDlvView'); if (!FKP || !v || v.hidden || FKP.el.isConnected || $('novaSaleApproval')) return;
    var a = d.activeElement; if (a && a !== d.body && a.isConnected) { FKP = null; return; }
    var n = fkFind(v, FKP.sig); if (n) { try { n.focus({ preventScroll: true }); FKP.el = n; } catch (e) { /* kept */ } }
  });
  function focusLast() { setTimeout(function () { var v = $('novaDlvView'); if (!v || !LASTO || !LASTO.sel) return; var el = v.querySelector(LASTO.sel); if (el && !el.hidden) { try { el.focus({ preventScroll: true }); } catch (e) { /* kept */ } } }, 80); }
  d.addEventListener('keydown', function (e) {
    var v = $('novaDlvView'); if (!v || v.hidden || $('novaSaleApproval')) return;
    if (e.key === 'Escape') {
      var cf = v.querySelector('.nx-coll'), q = d.activeElement && d.activeElement.id === 'nxDlvQ' && SQ;
      if (LOCKASK) { e.preventDefault(); e.stopPropagation(); LOCKASK = false; sched(); var ai1 = (sideOf() || $('nxDock') || d).querySelector('input:not([type=hidden])'); if (ai1) ai1.focus(); return; }
      if (DC || DT) { e.preventDefault(); e.stopPropagation(); if (DC) { DC = null; } else DT = null; sched(); return; }
      if (cf) { e.preventDefault(); e.stopPropagation(); cf.__nxDrop = 1; delete FV[fkey(cf)]; /* R161 1: Escape abandons the typed amount — the next opening starts from the exact due amount */ var cx = cf.querySelector('[data-nx-coll-x]'); if (cx) cx.click(); focusLast(); return; }
      var df = v.querySelector('[data-dlv-form=driver],[data-dlv-form=settle]'); if (df) { e.preventDefault(); e.stopPropagation(); if (fkind(df) === 'driver') pinWipe(); if (fkind(df) === 'settle') { df.__nxDrop = 1; delete FV[fkey(df)]; } var cc = v.querySelector('[data-dlv-act=cancel-form]'); if (cc) cc.click(); focusLast(); return; }
      if (q) { e.preventDefault(); e.stopPropagation(); SQ = ''; sbApply(); return; }
      return;
    }
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && (e.code === 'KeyZ' || String(e.key).toLowerCase() === 'z')) {
      var t = e.target; if (t && (t.isContentEditable || (/^(INPUT|TEXTAREA)$/.test(t.tagName) && !/^(button|checkbox|radio|submit)$/i.test(t.type || '')))) return; /* inside a field Ctrl+Z is the field's own undo */
      e.preventDefault(); e.stopImmediatePropagation(); undoLast();
    }
  }, true);
  d.addEventListener('click', function (e) {
    var v = $('novaDlvView'); if (!v || v.hidden) return; var t = e.target && e.target.closest ? e.target.closest('[data-nx-lundo],[data-nx-sayx],[data-nx-u155],[data-nx-sqx],[data-nx-dtx],[data-nx-unlock155],[data-nx-renew155],[data-nx-dcok],[data-nx-lock],[data-nx-lockgo],[data-nx-lockno],[data-nx-det],.nova-dlv .dlv-job') : null; if (!t) return;
    if (t.hasAttribute('data-nx-lock')) { if (panelKind()) { e.preventDefault(); e.stopPropagation(); savePanel(); LOCKASK = false; if (K() && K().lock) K().lock(); say(T('الجلسة اتقفلت. اللوحة المفتوحة اتحفظت — اضغط «افتح» وهترجع زي ما كانت.', 'The session locked. The open panel is kept — press «Unlock» and it comes back as it was.'), 'ok'); sched(); if (w.novaDelivery && w.novaDelivery.load) w.novaDelivery.load(); } return; } /* R160 5: ONE press locks, even with a panel open — nothing typed is lost (the panel is saved and comes back after the next approval): no question, no second target, no travel */
    if (t.hasAttribute('data-nx-lockno')) { e.preventDefault(); e.stopPropagation(); LOCKASK = false; sched(); var ai0 = (sideOf() || $('nxDock') || d).querySelector('input:not([type=hidden])'); if (ai0) ai0.focus(); return; }
    if (t.hasAttribute('data-nx-lockgo')) { e.preventDefault(); e.stopPropagation(); savePanel(); LOCKASK = false; if (K() && K().lock) K().lock(); say(T('الجلسة اتقفلت. اللوحة المفتوحة اتحفظت — اضغط «افتح» وهترجع زي ما كانت.', 'The session locked. The open panel is kept — press «Unlock» and it comes back as it was.'), 'ok'); sched(); return; }
    if (t.hasAttribute('data-nx-det')) t = t.closest('.dlv-job') || t;
    if (t.hasAttribute('data-nx-lundo')) { e.preventDefault(); e.stopPropagation(); var lu = UQ.filter(function (y) { return y.id === t.getAttribute('data-nx-lundo'); })[0]; if (!lu) { say(T('التراجع انتهى — مفيش حاجة تتغيّر.', 'Undo is over — nothing changes.'), 'error'); sched(); return; } uGate(lu, function (apn) { return undoDrv(lu, apn); }); return; }
    if (t.hasAttribute('data-nx-sayx')) { e.preventDefault(); e.stopPropagation(); var qu = lastU(); if (qu) QHID = qu.id; SAY = null; clearTimeout(SAYT); sched(); var qi0 = $('nxDlvQ'); if (qi0) { try { qi0.focus({ preventScroll: true }); } catch (er) { /* kept */ } } return; } /* R163 4: closes the strip (zero motion: the bar keeps its height); the undo of a driver collection stays in the log */
    if (t.hasAttribute('data-nx-u155')) { e.preventDefault(); e.stopPropagation(); undoLast(); return; }
    if (t.hasAttribute('data-nx-sqx')) { e.preventDefault(); e.stopPropagation(); SQ = ''; sbApply(); var qi = $('nxDlvQ'); if (qi) qi.focus(); return; }
    if (t.hasAttribute('data-nx-dtx')) { e.preventDefault(); e.stopPropagation(); DT = null; sched(); return; }
    if (t.hasAttribute('data-nx-unlock155')) { e.preventDefault(); e.stopPropagation(); var ub = $('nxDlvUnlock'), b0 = ub && ub.querySelector('button'); if (b0) b0.click(); return; }
    if (t.hasAttribute('data-nx-renew155')) { e.preventDefault(); e.stopPropagation(); if (K() && K().extend) K().extend(); sched(); return; }
    if (t.hasAttribute('data-nx-dcok')) { if (t.getAttribute('aria-disabled') === 'true') { e.preventDefault(); e.stopPropagation(); if (DC) { var ij = jobById(DC.id); if (ij) { DC.err = ''; dockLive(); } } var ai = $('nxDock') && $('nxDock').querySelector('[name=amt]'); if (ai) ai.focus(); } return; }
    /* a press on the card itself (not on a control inside it) opens the order's details */
    if (!(e.target.closest && e.target.closest('[data-nx-det]')) && e.target.closest('a,button,select,input,textarea,label,summary,[data-dlv-act],.nx-dc,.nx-coll')) return;
    var card = t, key = card.getAttribute('data-nx-lj') || ((card.querySelector('.dlv-job-meta [dir=ltr]') || {}).textContent || '').replace('#', '').trim(); if (!key) return;
    if (K() && K().blind('drv')) { var ub2 = $('nxDlvUnlock'), b2 = ub2 && ub2.querySelector('button'); if (b2) { b2.click(); cardBack(key); } return; }
    var jid = card.getAttribute('data-nx-lj'), nj = null; if (!jid) { var sj = (srvBoard() && srvBoard().jobs || []).filter(function (x) { return String(x.invoiceNo) === String(key); })[0]; if (!sj) return; nj = srvJob(sj); jid = nj.id; }
    if (DC) DC = null; DT = { id: jid, j: nj }; ORG = { t: 't', k: key }; sched();
  }, true);
  function cardBack(key) { /* R160 3: a locked card opened the approval — when it is cancelled the focus goes back to THAT card (the page redraws its cards, so it is found again by order number) */
    var seen = $('novaSaUser') ? 1 : 0, t0 = Date.now(), find = function () { return [].slice.call(d.querySelectorAll('#novaDlvView .dlv-main .dlv-job')).filter(function (c) { return ((c.querySelector('.dlv-job-meta [dir=ltr]') || {}).textContent || '').replace('#', '').trim() === key || c.getAttribute('data-nx-lj') === key; })[0]; };
    var fc = function () { var c = find(); if (c && d.activeElement !== c && !(K() && !K().blind('drv'))) try { c.focus({ preventScroll: true }); } catch (e) { /* kept */ } };
    var iv = setInterval(function () {
      if ($('novaSaUser')) { seen = 1; return; }
      if (seen || Date.now() - t0 > 4000) { clearInterval(iv); if (seen) { fc(); setTimeout(fc, 120); setTimeout(fc, 400); } }
    }, 25);
  }
  d.addEventListener('keydown', function (e) { if ((e.key !== 'Enter' && e.key !== ' ') || !e.target || !e.target.classList || !e.target.classList.contains('dlv-job') || !e.target.closest('#novaDlvView')) return; e.preventDefault(); e.target.click(); }, true);
  /* toasts on this page go to the strip (one at a time, complete, never over the header) */
  (function routeToasts() {
    var c = $('toastContainer'); if (!c) { setTimeout(routeToasts, 800); return; }
    new MutationObserver(function () { var v = $('novaDlvView'); if (!v || v.hidden || $('novaSaleApproval')) return; [].forEach.call(c.querySelectorAll('.toast:not([data-nx-routed])'), function (t) { if (t.querySelector('#btnUndoToast')) return; t.setAttribute('data-nx-routed', '1'); var tx = String(t.textContent || '').replace(/^\s*●\s*/, '').replace(/\s+/g, ' ').trim(); if (!tx) return; t.remove(); say(tx, t.getAttribute('role') === 'alert' ? 'error' : 'ok'); }); }).observe(c, { childList: true });
  })();
  /* ---- the page paint: head tools, search, forms, cards, banner, empty state ---- */
  /* R164 6: while the page is locked a card carries NOTHING about the customer in its DOM — not the name, phone, address, items, driver or any amount (CSS hiding is not enough: the accessible name and the page text still read hidden nodes). Search by order number still works (the number stays). On unlock the page redraws itself with the data. */
  var BLWAS = false;
  function blindScrub(v, bl) {
    if (!bl) { if (BLWAS) { BLWAS = false; try { if (w.novaDelivery && w.novaDelivery.load) w.novaDelivery.load(); } catch (e) { /* kept */ } } return; }
    BLWAS = true;
    [].forEach.call(v.querySelectorAll('.dlv-main .dlv-job'), function (c) {
      [].forEach.call(c.querySelectorAll('.dlv-job-top > b, .dlv-job-sub, .dlv-job-items, .dlv-job-money, .nx-eq, .dlv-job-meta > span:not(:first-child), .dlv-job-meta > a'), function (n) { n.remove(); });
      [].forEach.call(c.querySelectorAll('[title]'), function (n) { n.removeAttribute('title'); n.removeAttribute('data-nova-originaltitle'); });
      /* R182: a locked card has NO action at all (no driver picker, no «طلّع الطلب» / «التفاصيل» / «اتسلّم» button, no call / WhatsApp) and NO phone — only the status and the order number; pressing the card asks for the approval */
      [].forEach.call(c.querySelectorAll('.dlv-job-acts, .nx-cx, .nx-ltl, .nx-ex'), function (n) { n.remove(); });
      [].forEach.call(c.querySelectorAll('.dlv-job-meta > span'), function (n) { var ts = n.textContent.trim().split(/\s+/), no = ts.filter(function (t, i) { return !i || !/^\+?\d{6,}$/.test(t.replace(/[-.()]/g, '')); }).join(' '); if (n.textContent !== no) n.textContent = no; });
      [].forEach.call(c.querySelectorAll('[data-nova-originalaria-label],[data-nova-originaltitle]'), function (n) { n.removeAttribute('data-nova-originalaria-label'); n.removeAttribute('data-nova-originaltitle'); });
    });
  }
  function r155() {
    var v = $('novaDlvView'); if (!v || v.hidden) return;
    var bl = K() ? K().blind('drv') : true, main = v.querySelector('.dlv-main'), head = main && main.querySelector('.dlv-head'); if (!head) return;
    blindScrub(v, bl);
    var bn = v.querySelector('.dlv-main > .dlv-empty[data-nx-ban]'), banner = null; if (bn) { banner = { k: bn.textContent.length + '', tip: (bn.querySelector('span') || {}).textContent || '' }; bn.hidden = true; }
    toolsPaint(v, head, banner, bl); sbApply(); formsPaint(v); srvLedgerPaint(v, bl); custUndo(v, bl);
    [].forEach.call(v.querySelectorAll('.dlv-main .dlv-job'), function (c) {
      var ti0 = bl ? '-1' : '0'; if (c.getAttribute('tabindex') !== ti0) { c.setAttribute('tabindex', ti0); c.setAttribute('aria-haspopup', 'dialog'); }
      var mn = c.querySelector('.dlv-job-acts') || c.querySelector('.dlv-job-main'); if (mn && !bl && !c.querySelector('[data-nx-det]')) { var db = d.createElement('button'); db.type = 'button'; db.className = 'dlv-btn nx-det'; db.setAttribute('data-nx-det', '1'); db.textContent = T('التفاصيل', 'Details'); db.setAttribute('aria-haspopup', 'dialog'); mn.appendChild(db); }
    });
    /* one set of counters: the filter list carries them all (the six tiles repeated the same numbers); «يتحصّل» sits on «مع الطيار» */
    var kc = v.querySelector('.dlv-kpi .nx-kc'), kcT = kc ? kc.textContent.trim() : '', kw0 = v.querySelector('.dlv-kpi .nx-kw'), kwT = kw0 ? kw0.textContent.trim() : '';
    [].forEach.call(v.querySelectorAll('.dlv-f[data-dlv-filter]'), function (c) {
      var fk = c.getAttribute('data-dlv-filter'), cc = c.querySelector('.nx-fc'), want = fk === 'out' && kcT && !bl ? kcT : fk === 'ready' && kwT && !bl ? kwT.replace(/^منتظر\s+/, '').replace(/^Waiting — /, '') : fk === 'preparing' && EXN.prep > 0 && !bl ? T('يتحصّل ', 'To collect ') + M(EXN.prep) + ' ' + ordN(EXN.prepN) : '';
      if (fk === 'late') { var lsx = LATE_SPL ? T('النهارده ' + LATE_SPL.t + ' · قديم قبل النهارده ' + LATE_SPL.o, 'Today ' + LATE_SPL.t + ' · older than today ' + LATE_SPL.o) : ''; if (c.getAttribute('data-nx-sub') !== lsx) { if (lsx) c.setAttribute('data-nx-sub', lsx); else c.removeAttribute('data-nx-sub'); } [].forEach.call(c.querySelectorAll('span:not(.nx-fc),em'), function (tn) { if (lsx) { if (tn.title !== lsx) tn.title = lsx; } else if (tn.title) tn.removeAttribute('title'); }); } /* R181 B: the «متأخر» tab is ONE clean line (name + badge); the today / older split is on the tab's tooltip, in its accessible name and inside the list header */
      if (want) { if (!cc) { cc = d.createElement('small'); cc.className = 'nx-fc'; c.insertBefore(cc, c.querySelector('em')); } if (cc.textContent !== want) cc.textContent = want; } else if (cc) cc.remove();
      if (fk === 'today') { var tsp = c.querySelector('span'); var tw0 = T('اتعمل النهارده', 'Created today'); if (tsp && tsp.textContent !== tw0) tsp.textContent = tw0; } /* R174 9: the basis is named — this chip counts what was CREATED today; the driver lines below say DELIVERED today */
      var tp = fk === 'today' ? T('اللي اتسجّل النهارده بس', 'Registered today only') : fk === 'late' ? T('عدّى 45 دقيقة من إنشاء الطلب — الأصفر لحد 105 د، الأحمر بعدها، والأحمر الغامق ⚠ من يوم', 'Past 45 minutes since created — amber up to 105 min, red after, deep red ⚠ from a day') : fk === 'open' ? T('كل اللي لسه مخلصش، من أي يوم', 'Everything not finished, from any day') : ''; if (tp && c.title !== tp) c.title = tp;
    });
    [].forEach.call(v.querySelectorAll('.dlv-drv-meta b'), function (b) { if (b.textContent === 'undefined') b.textContent = '—'; }); /* R188: a server driver without a «done today» count never prints the word «undefined» */
    [].forEach.call(v.querySelectorAll('.dlv-drv-meta span'), function (e) { var f = e.firstChild; if (f && f.nodeType === 3 && /^\s*(سلّم النهارده|Done today)/.test(f.nodeValue)) f.nodeValue = f.nodeValue.replace('سلّم النهارده', 'اتسلّم النهارده').replace('Done today', 'Delivered today'); });
    /* an empty filter is an empty list, not a fault */
    var shownCards = v.querySelectorAll('.dlv-main .dlv-job:not([hidden])').length, allCards = v.querySelectorAll('.dlv-main .dlv-job').length, em = $('nxDlvEmpty'), fOn = v.querySelector('.dlv-f.on'), fl = (((fOn && fOn.querySelector('span:not(.nx-fc)')) || {}).textContent || '').trim(); /* R176 1: the CLEAN filter name (the label only — never the «يتحصّل …» sub-line or the count) */
    var oldE = v.querySelector('.dlv-main > .dlv-empty:not(.dlv-login):not([data-nx-ban])'); if (oldE) { var wantOld = !allCards && (!fOn || ['open', 'all'].indexOf(fOn.getAttribute('data-dlv-filter')) >= 0) && !!v.querySelector('.dlv-f[data-dlv-filter="all"] em') && v.querySelector('.dlv-f[data-dlv-filter="all"] em').textContent === '0'; if (oldE.hidden !== !wantOld) oldE.hidden = !wantOld; } /* R174 10: the page's own «no orders» sentence is only for a page with NO orders at all — any other empty list gets the one below, which always carries the next action */
    var searchOn = !!nrm(SQ) && !(K() ? K().blind('drv') && /[^\d#\s+a-z-]/i.test(nd(SQ)) : false);
    var wantE = !shownCards && !(v.querySelector('.dlv-login')) && !v.querySelector('.dlv-loading,[data-nx-loading]') && !(oldE && !oldE.hidden) && !(allCards && !searchOn);
    if (wantE) {
      if (!em || !em.isConnected) { em = d.createElement('div'); em.id = 'nxDlvEmpty'; main.appendChild(em); }
      var fk0 = fOn ? fOn.getAttribute('data-dlv-filter') : '', cn = function (k) { var e2 = v.querySelector('.dlv-f[data-dlv-filter="' + k + '"] em'); return e2 ? Number(e2.textContent) || 0 : 0; }, nOpen = cn('open'), nAll = cn('all'), ek = fl + '|' + fk0 + '|' + nOpen + '|' + nAll + '|' + (allCards ? 's' : 'f') + '|' + (searchOn ? SQ : '');
      if (em.__k !== ek) {
        em.__k = ek; var ttl, sub = '', acts = '', qs = E(SQ.trim());
        if (allCards && searchOn) { /* R175 6: ONE empty state — the search found nothing among the shown orders */
          ttl = T('مفيش طلب مطابق «' + qs + '»', 'No order matches «' + qs + '»') + (fk0 !== 'all' ? T(' في «' + fl + '»', ' in «' + fl + '»') : '');
          sub = T('جرّب جزء من الاسم، أو رقم الطلب (مثلًا 154)، أو أي جزء من الموبايل.', 'Try part of the name, the order number (e.g. 154) or any part of the mobile.');
          acts = '<button type="button" class="dlv-btn pri" data-nx-sqx="1">' + T('امسح البحث', 'Clear search') + '</button>' + (fk0 !== 'all' && nAll > 0 ? '<button type="button" class="dlv-btn" data-dlv-filter="all">' + T('ابحث في الكل (' + nAll + ')', 'Search all (' + nAll + ')') + '</button>' : '');
        } else {
          ttl = fk0 === 'today' ? T('مفيش طلبات اتعملت النهارده', 'No orders were created today') : T('مفيش طلبات في «' + fl + '» دلوقتي', 'No orders in «' + fl + '» right now');
          sub = fk0 === 'today' ? T('الطلبات المفتوحة من أيام فاتت (' + nOpen + ') لسه ظاهرة في «المفتوحة».', 'Open orders from earlier days (' + nOpen + ') are still listed under «Open».') : (fk0 === 'open' || (fk0 === 'all' && !nAll) ? T('علّم «توصيل للعميل» في شاشة الدفع لما العميل يطلب توصيل.', 'Turn on «Home delivery» at checkout when a customer wants delivery.') : '');
          if (searchOn) sub += (sub ? ' ' : '') + T('والبحث «' + qs + '» مالوش نتايج هنا.', 'The search «' + qs + '» has no results here.');
          acts = (searchOn ? '<button type="button" class="dlv-btn" data-nx-sqx="1">' + T('امسح البحث', 'Clear search') + '</button>' : '') + (fk0 !== 'open' ? '<button type="button" class="dlv-btn pri" data-dlv-filter="open">' + T('اعرض المفتوحة (' + nOpen + ')', 'Show open orders (' + nOpen + ')') + '</button>' : '') + (fk0 !== 'all' && nAll > 0 ? '<button type="button" class="dlv-btn" data-dlv-filter="all">' + T('اعرض الكل (' + nAll + ')', 'Show all (' + nAll + ')') + '</button>' : '');
        }
        em.innerHTML = '<b>' + ttl + '</b>' + (sub ? '<span>' + sub + '</span>' : '') + (acts ? '<div class="nx-em-a">' + acts + '</div>' : '');
      }
    } else if (em) em.remove();
    /* R176 6+9: the «latest orders» panel — under an empty state AND under a result of one or two cards (a lone result no longer leaves a dead screen) */
    var rcEl = $('nxDlvRecent'), wantR = !(v.querySelector('.dlv-login')) && !v.querySelector('.dlv-loading,[data-nx-loading]') && wantE;
    if (wantR) {
      var skip = [].map.call(v.querySelectorAll('.dlv-main .dlv-job:not([hidden]) .dlv-job-meta [dir=ltr]:first-child'), function (e) { return String(e.textContent).replace('#', '').trim(); }), rc = recentJobs(6, skip);
      if (!rc.h) { if (rcEl) rcEl.remove(); }
      else { if (!rcEl || !rcEl.isConnected) { rcEl = d.createElement('section'); rcEl.id = 'nxDlvRecent'; rcEl.setAttribute('aria-label', T('آخر الطلبات على الجهاز', 'Latest orders on this device')); } if (rcEl.__k !== rc.k) { rcEl.__k = rc.k; rcEl.innerHTML = rc.h; } if (main.lastElementChild !== rcEl) main.appendChild(rcEl); }
    } else if (rcEl) rcEl.remove();
  }
  function recentJobs(n, skip) { /* R176 6+9: «latest orders on this device» is its OWN panel under the results — it says it is not the search/filter result, looks different, and is in no count. Public facts only (number · stage · time), the same with the details locked */
    var all = [], b0 = null; try { b0 = srvBoard(); } catch (e0) { b0 = null; }
    ldGet().jobs.forEach(function (j) { all.push({ no: String(j.invoiceNo), st: j.status, at: j.at || 0 }); });
    ((b0 && b0.jobs) || []).forEach(function (j) { all.push({ no: String(j.invoiceNo || j.id), st: j.status === 'assigned' ? 'out' : j.status === 'ready' ? 'waiting' : j.status, at: (j.createdAt || 0) * 1000 }); });
    var seen = {}; (skip || []).forEach(function (x) { seen[x] = 1; }); all = all.filter(function (j) { if (seen[j.no]) return false; seen[j.no] = 1; return true; });
    all.sort(function (a, c) { return c.at - a.at; }); all = all.slice(0, n); if (!all.length) return { k: '0', h: '' };
    var h = '<div class="nx-rc-h"><b>' + T('آخر الطلبات على الجهاز', 'Latest orders on this device') + '</b><span>' + T('مش نتايج البحث ولا الفلتر ده — للاطلاع بس، ومش محسوبة في أي رقم فوق', 'Not the results of this search or filter — for reference only, in no count above') + '</span></div><div class="nx-rc" role="list">' + all.map(function (j) { return '<button type="button" role="listitem" class="nx-rc-r" data-dlv-filter="all"><bdi dir="ltr">#' + E(j.no) + '</bdi><span class="dlv-st nx-lst">' + stTxt(j.st) + '</span><time dir="ltr">' + dayTime(j.at) + '</time></button>'; }).join('') + '</div>';
    return { k: all.map(function (j) { return j.no + j.st; }).join(','), h: h };
  }
  PASSES.push(DLVP[DLVP.length] = function () { try { r155(); } catch (e) { /* decoration never breaks the page */ } try { dockPaint(); } catch (e2) { /* kept */ } });
  /* ---- R155 look: sticky head + one bar (search + strip), cards that show their numbers, the dock, 44px targets ---- */
  var N = '.nova-dlv ';
  CSSX += N + '.dlv-main{padding-bottom:56px}' + N + '.dlv-main>.dlv-head{position:sticky;top:0;z-index:7;box-sizing:border-box;height:56px;min-height:56px;margin:-12px -16px 0;padding:12px 16px 0;background:#f2f2f7;gap:12px}'
    + '#nxDlvHs{display:flex;align-items:center;gap:10px;flex:1 1 auto;min-width:0;justify-content:flex-end}#nxDlvSes,#nxDlvSrv{display:flex;align-items:center;gap:8px;flex:none}#nxDlvSes:empty,#nxDlvSrv:empty{display:none}'
    + '#nxDlvSes{padding:0 6px 0 10px;min-height:44px;border:1px solid #c3ccd6;border-radius:12px;background:#fff;font:600 14px Cairo,sans-serif;color:#1f2937}#nxDlvSes.low,#nxDlvSes.lock{border-color:#d9a441;background:#fff8e6}#nxDlvSes .nx-se-c{font-variant-numeric:tabular-nums;font-weight:800}'
    + '#nxDlvSrv{font:700 14px Cairo,sans-serif;color:#7a3b00}'
    + N + '.dlv-hint a{display:inline-flex;align-items:center;min-height:44px;padding:0 6px;font-size:14px}' + N + '.dlv-link{min-height:44px;min-width:44px;font-size:14px}'
    + N + '#nxDlvBar{position:sticky;top:56px;z-index:6;display:flex;align-items:center;gap:12px;min-height:52px;margin:0 -16px;padding:4px 16px 4px;background:#f2f2f7;flex:none}'
    + '#nxDlvSearch{display:flex;align-items:center;gap:8px;flex:0 1 480px;min-width:260px}#nxDlvSearch .nx-sq-l{font:700 14px Cairo,sans-serif;color:#2f3b47}#nxDlvQ{flex:1;min-width:0;height:44px;box-sizing:border-box;border:1px solid #b8c2cd;border-radius:12px;background:#fff;padding:0 12px;font:600 15px Cairo,sans-serif;color:#1b2430}#nxDlvQ:disabled{background:#eceff3;color:#5b6672}#nxDlvQ:focus{outline:2px solid #0b6ea8;outline-offset:1px}'
    + '#nxDlvSearch .nx-sq-x{width:44px;padding:0;font-size:22px;line-height:1}#nxDlvSearch .nx-sq-n{font:600 13px Cairo,sans-serif;color:#2f3b47;white-space:nowrap}'
    + '#nxDlvSay{flex:1 1 0;min-width:0;min-height:44px;display:flex;align-items:center}.nx-sy{display:flex;align-items:center;gap:10px;min-height:44px;box-sizing:border-box;padding:2px 6px 2px 14px;border-radius:12px;background:#e8f6ee;border:1px solid #8fcfa9;color:#14532d;font:700 14px/1.4 Cairo,sans-serif;max-width:100%}.nx-sy.bad{background:#fdecec;border-color:#efb0b0;color:#7f1d1d}.nx-sy-t{overflow-wrap:anywhere}'
    + '.nx-sy-q{background:transparent!important;border:0!important;color:#0b5f86!important;font-weight:700!important;max-width:100%;white-space:normal!important;height:auto!important;min-height:44px}.nx-sy-q small{font-size:13px;font-weight:600;color:#2f3b47}.nx-sy-q kbd{font:600 12px Cairo,sans-serif;border:1px solid #b8c2cd;border-radius:6px;padding:0 6px;color:#2f3b47;background:#fff}'
    + '#nxDlvNoRes,#nxDlvEmpty{display:flex;flex-direction:column;align-items:center;gap:8px;padding:28px 16px;text-align:center;border-radius:14px;background:#fff;color:#2f3b47;font:600 14px Cairo,sans-serif}#nxDlvNoRes b,#nxDlvEmpty b{font-size:16px;color:#1b2430}'
    + N + '.dlv-empty[hidden],' + N + '.dlv-job[hidden]{display:none!important}'
    + 'body[data-active-page=delivery] #nxScopeChip,#nxDlvSess{display:none!important}'
    + N + '.dlv-main .dlv-job{grid-template-columns:minmax(0,1fr) 400px 300px;cursor:pointer}' + N + '.dlv-job:hover{box-shadow:0 0 0 2px #cfe3f1}' + N + '.dlv-job:focus-visible{outline:2px solid #0b6ea8;outline-offset:2px}'
    + N + '.dlv-job-money{align-items:flex-start;min-width:0}' + N + '.dlv-job-money small{font-size:13px;color:#3a4654}'
    + '.nx-eq{display:grid;grid-template-columns:1fr 1fr;gap:2px 22px;margin-top:6px;padding-top:6px;border-top:1px dashed #cfd6de;width:100%}.nx-eq dl{margin:0;display:flex;flex-direction:column;gap:1px;min-width:0}.nx-eq dl>div{display:flex;justify-content:space-between;gap:8px;font:600 13px/1.55 Cairo,sans-serif;color:#2f3b47}.nx-eq dt{min-width:0}.nx-eq dd{margin:0;font-variant-numeric:tabular-nums;font-weight:700;color:#1b2430}.nx-eq dl>div.tot{border-top:1px solid #cfd6de;color:#1b2430;font-weight:800}.nx-eq dl>div.tot.bad,.nx-eq dl>div.tot.bad dd{color:#b3261e}.nx-eq small{font-size:12px;font-weight:600;color:#4a5663}.nx-eqc{grid-column:1/-1}'
    + '@media (max-width:1100px){' + N + '.dlv-main .dlv-job{grid-template-columns:minmax(0,1fr) 360px}' + N + '.dlv-job-acts{grid-column:1/-1}}'
    + '@media (max-width:800px){' + N + '.dlv-main>.dlv-head{height:auto;flex-wrap:wrap}#nxDlvBar{position:static;flex-wrap:wrap}' + N + '.dlv-main .dlv-job{grid-template-columns:minmax(0,1fr)}}'
    /* the dock */
    + '#nxDock{position:fixed;left:16px;right:296px;bottom:12px;z-index:9500;box-sizing:border-box;max-height:min(46vh,430px);overflow:auto;padding:10px 16px 12px;background:#fff;color:#1b2430;border:1px solid #8f9cab;border-radius:14px;box-shadow:0 10px 30px rgba(16,24,40,.25);font-family:Cairo,sans-serif}'
    + '@media (max-width:800px){#nxDock{right:8px;left:8px;bottom:84px}}'
    + '.nova-dlv .dlv-main{padding-bottom:288px}'
    + '#nxDock .nx-dk-h{display:flex;align-items:center;gap:14px;min-height:44px}#nxDock .nx-dk-h b{font-size:16px;font-weight:800}#nxDock .nx-dk-due{font:700 14px Cairo,sans-serif;color:#0b4f78;background:#e6f1f9;border-radius:999px;padding:2px 12px}#nxDock .nx-dk-x{margin-inline-start:auto;width:44px;padding:0;font-size:24px;line-height:1}#nxDock .nx-dt-do{flex:none;height:48px}#nxDock .nx-dt-do~.nx-dk-x{margin-inline-start:0}#nxDock .nx-dk-h:has(.nx-dt-do) b{flex:1 1 auto;min-width:0}'
    + '#nxDock .nx-dc{display:grid;grid-template-columns:200px auto minmax(0,1fr);gap:6px 16px;align-items:end;margin:0;min-width:0}#nxDock .nx-dc label{display:flex;flex-direction:column;gap:4px;font:700 13px Cairo,sans-serif;color:#2f3b47;grid-column:1;grid-row:1}'
    + '#nxDock .nx-dc input{min-height:44px;box-sizing:border-box;border:1px solid #b8c2cd;border-radius:10px;padding:6px 10px;font:800 18px Cairo,sans-serif;text-align:left;width:100%;background:#fff;color:#1b2430}'
    + '#nxDock .nx-dc-why{grid-column:3;grid-row:1;margin:0;min-height:44px;display:flex;align-items:center;font:700 14px/1.4 Cairo,sans-serif;color:#2f3b47}#nxDock .nx-dc-why.bad{color:#b3261e}'
    + '#nxDock .nx-dc .dlv-row{grid-column:2;grid-row:1;display:flex;gap:8px}#nxDock .nx-dc .dlv-row>*{flex:none}'
    + '#nxDock .nx-dc-rest{grid-column:1/-1;grid-row:2;display:flex;flex-wrap:wrap;align-items:center;gap:8px}#nxDock .nx-dc-rest[hidden]{display:none}#nxDock .nx-dc-rest p{margin:0;font:700 14px Cairo,sans-serif;color:#2f3b47}#nxDock .nx-dc-rest .dlv-btn{min-height:44px;height:auto;white-space:normal;padding:4px 14px}#nxDock .nx-dc-rest .dlv-btn.on{border-color:#0b6ea8;background:#e8f1f8;color:#0b4f78}'
    + '#nxDock .dlv-btn{height:44px;min-width:44px;box-sizing:border-box;padding:0 16px;border-radius:12px;border:1px solid #b8c2cd;background:#fff;color:#1b2430;font:700 14px Cairo,sans-serif;cursor:pointer;white-space:nowrap}#nxDock .dlv-btn.pri{background:#1f9d63;border-color:#1f9d63;color:#fff}'
    + '.nova-dlv .dlv-btn.nx-dis,#nxDock .dlv-btn.nx-dis{background:#e5e8ec!important;border-color:#c3ccd6!important;color:#5b6672!important;cursor:not-allowed}'
    + '#nxDock .nx-dt{display:grid;grid-template-columns:1.2fr 1fr 1.2fr;gap:12px 28px;padding-top:4px}#nxDock .nx-dt h4{margin:6px 0 4px;font:800 14px Cairo,sans-serif;color:#2f3b47}#nxDock .nx-dt p{margin:2px 0;font:600 14px/1.55 Cairo,sans-serif}#nxDock .nx-dt p.m{color:#4a5663;font-size:13px}#nxDock .nx-dt ul{list-style:none;margin:0;padding:0}#nxDock .nx-dt li{display:flex;gap:12px;align-items:baseline;padding:4px 0;border-bottom:1px solid #eceff3;font:600 14px Cairo,sans-serif}#nxDock .nx-dt li span{flex:1;min-width:0}#nxDock .nx-dt li .nx-up{font:600 13.5px Cairo,sans-serif;color:#3a4550;font-style:normal;white-space:nowrap}#nxDock .nx-dt li .nx-up0{color:#7a8590;font-weight:500}#nxDock .nx-dt li .nx-lt{font-weight:800;white-space:nowrap}'
    + '@media (max-width:1100px){#nxDock .nx-dc{grid-template-columns:minmax(0,1fr)}#nxDock .nx-dc label,#nxDock .nx-dc-why,#nxDock .nx-dc .dlv-row,#nxDock .nx-dc-rest{grid-column:1;grid-row:auto}#nxDock .nx-dt{grid-template-columns:1fr}}'
    /* forms: Arabic messages beside the field, in a reserved line */
    + N + '.nx-fe{display:block;min-height:18px;margin:0;font:700 13px/1.4 Cairo,sans-serif;color:#b3261e}' + N + '.nx-f-why{min-height:20px;margin:0;font:700 13px/1.4 Cairo,sans-serif;color:#b3261e}' + N + '.dlv-form input[aria-invalid=true]{border-color:#b3261e}'
    + N + '.dlv-form{gap:4px}' + N + '.dlv-form .dlv-row{margin-top:4px}';

  /* ---- R156 look: one counter set, cards of one height with their numbers in their own column, forms in the fixed panel, text floors (14px · 7:1) ---- */
  var NV = '#novaDlvView:not(.nx-dlv-blind) ', NB = '#novaDlvView ';
  CSSX += NB + '.dlv-kpis,' + NB + '.nx-kn{display:none!important}'
    + NB + '.dlv-f{font-size:15px;color:#1b2430;gap:8px}' + NB + '.dlv-f span{flex:1;text-align:start;color:inherit;white-space:nowrap}' + NB + '.dlv-f{padding:0 10px;gap:6px}' + NB + '.dlv-f em{font-size:14px;font-weight:700;color:#1b2430;min-width:30px;height:26px;line-height:26px}' + NB + '.dlv-f .nx-fc{font:700 14px Cairo,sans-serif;color:#0a4467;white-space:nowrap}'
    + NB + '.dlv-cust small,' + NB + '.dlv-cust span{font-size:14px;color:#3a4654}' + NB + '.dlv-cust b{color:#0b5a29}'
    + NB + '.dlv-link{font-size:15px;color:#0b5a29;font-weight:700}' + NB + '.dlv-hint a{font-size:15px;color:#0b5a29;font-weight:700;text-decoration:underline}'
    + NB + '.dlv-sec-h b{font-size:16px}' + NB + '.dlv-pill{font-size:14px;padding:3px 10px}' + NB + '.dlv-pill.free{background:#dcfce7;color:#0b4f24}' + NB + '.dlv-pill.busy{background:#fff4d6;color:#6b3a00}' + NB + '.dlv-pill.off{background:#e6ebf0;color:#334155}'
    + NB + '.dlv-drv-meta{font-size:14px;color:#3a4654}.dlv-drv-meta .nx-de{display:block;flex:1 0 100%}.dlv-drv-meta .nx-de .nx-dl{display:block;padding-inline-start:8px}.dlv-drv-meta .nx-de small{font:600 13.5px Cairo,sans-serif;color:#33414f}' + NB + '.dlv-drv-meta b{font-size:14px}' + NB + '.nx-unsynced{font-size:14px;color:#6b3a00;font-weight:700}' + NB + '.nx-ll{font-size:14px;color:#3a4654}'
    + NB + '.nx-ld-h{font:700 14px Cairo,sans-serif;color:#3a4654}' + NB + '#nxDlvLoc .nx-ld-h{color:#3a4654}'
    + NB + '.dlv-st{font-size:14px;padding:2px 10px;background:#e6ebf0;color:#334155}' + NB + '.dlv-job[data-st=ready] .dlv-st:not(.late){background:#dcfce7;color:#0b4f24}' + NB + '.dlv-job[data-st=out] .dlv-st:not(.late){background:#dbeafe;color:#1e3a8a}' + NB + '.dlv-st.late{background:#fff4d6;color:#6b3a00}'
    + NB + '.dlv-btn.pri{background:#0a5f2c;border-color:#0a5f2c;color:#fff}' + NB + '.dlv-btn.pri:hover{background:#08501f}'
    + 'body[data-active-page=delivery] #nxBuild{font:700 14px Cairo,sans-serif!important;color:#1b2430!important;background:#fff!important;border:1px solid #8f9cab!important;opacity:1!important}'
    /* the page's own empty / loading text */
    + NB + '.dlv-empty,' + NB + '.dlv-empty-s{color:#3a4654;font-size:14px}'
    /* cards: one height, name / meta / items in one line each, their numbers in their own column */
    + NV + '.dlv-main .dlv-job{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(370px,560px) 270px;grid-template-rows:auto 1fr;grid-template-areas:"main eq money" "main eq acts";align-items:start;column-gap:16px;row-gap:6px;height:184px;min-height:184px;box-sizing:border-box;padding:12px 14px;overflow:hidden}'
    + NV + '.dlv-job-main{grid-area:main;min-width:0;height:100%;display:flex;flex-direction:column;align-items:flex-start;gap:2px}'
    + NV + '.dlv-job-top{flex-wrap:nowrap;max-width:100%;min-width:0}' + NV + '.dlv-job-top b{font-size:17px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0}'
    + NB + '.dlv-job-meta{flex-wrap:nowrap;margin-top:0;font-size:14px;color:#3a4654;max-width:100%;min-width:0;overflow:hidden;gap:4px 12px}' + NB + '.dlv-job-meta>*{flex:none}' + NV + '.dlv-job-meta>span:last-child:not([dir]){flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
    + NB + '.dlv-job-sub{margin:0;font-size:14px;color:#6b3a00;font-weight:700;white-space:nowrap}' + NV + '.dlv-job-items{margin:0;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:14px;color:#1b2430}'
    + NV + '.nx-det{margin-top:auto;height:44px;flex:none;border:1px solid #8f9cab;background:#fff;color:#1b2430;padding:0 18px}' + NB + '.nx-det:hover{background:#eef3f8}'
    + NV + '.dlv-job-money{grid-area:money;flex-direction:row;align-items:baseline;flex-wrap:wrap;gap:0 10px;min-width:0}' + NV + '.dlv-job-money b{font-size:22px;line-height:1.2}' + NV + '.dlv-job-money small{font-size:14px;color:#3a4654}'
    + NV + '.dlv-job>.nx-eq{grid-area:eq;margin:0;padding:0;border:0;align-self:start}'
    + NV + '.dlv-job-acts{grid-area:acts;align-self:end;justify-content:flex-start;flex-wrap:wrap;gap:6px 8px}'
    + '.nx-eq{display:grid;grid-template-columns:1fr 1fr;gap:0 18px;width:100%;margin:0;padding:0;border:0}.nx-eq dl{margin:0;display:flex;flex-direction:column;min-width:0}.nx-eq dl>div{display:flex;justify-content:space-between;align-items:baseline;gap:8px;font:600 14px/22px Cairo,sans-serif;color:#2f3b47;min-width:0;white-space:nowrap}.nx-eq dt{min-width:0;overflow:hidden;text-overflow:ellipsis}.nx-eq dd{margin:0;font-variant-numeric:tabular-nums;font-weight:700;color:#1b2430;flex:none}.nx-eq dl>div.tot{border-top:1px solid #8f9cab;color:#1b2430;font-weight:800}.nx-eq dl>div.tot.bad,.nx-eq dl>div.tot.bad dd{color:#a11d16}.nx-eq small{font-size:14px;font-weight:600;color:#3a4654}'
    + '.nx-eqs{grid-column:1/-1;margin:2px 0 0;font:700 14px/22px Cairo,sans-serif;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0}.nx-eqs.ok{color:#0b5a29}.nx-eqs.bad{color:#a11d16}'
    + '@media (max-width:1500px){' + NV + '.dlv-main .dlv-job{grid-template-columns:minmax(0,1fr) 340px 250px}}'
    + '@media (max-width:1100px){' + NV + '.dlv-main .dlv-job{grid-template-columns:minmax(0,1fr) 330px;grid-template-areas:"main eq" "money acts";height:auto;min-height:184px}}'
    + '@media (max-width:800px){' + NV + '.dlv-main .dlv-job{grid-template-columns:minmax(0,1fr);grid-template-areas:"main" "eq" "money" "acts"}}'
    /* the dock: details note + the lock question */
    + '#nxDock .nx-dt-note{margin:6px 0 0;font:700 14px/1.6 Cairo,sans-serif;color:#3a4654}#nxDock .nx-dt .nx-eq{grid-template-columns:1fr 1fr}'
    + '#nxDock .nx-dk-ask{display:flex;flex-wrap:wrap;align-items:center;gap:8px 16px;margin:6px 0;padding:8px 12px;border-radius:10px;background:#fff8e6;border:1px solid #b9801a}#nxDock .nx-dk-ask p{flex:1 1 360px;margin:0;font:600 14px/1.6 Cairo,sans-serif;color:#4a2a00}#nxDock .nx-dk-ask .dlv-row{display:flex;gap:8px;flex:none}'
    + '#nxDock .dlv-btn.pri,.nova-dlv #nxDock .dlv-btn.pri{background:#0a5f2c;border-color:#0a5f2c}#nxDock .nx-dc-why.bad{color:#a11d16}'
    /* forms open in the SAME fixed panel as the collection: never under the fold, nothing in the page moves */
    + '#novaDlvView .dlv-form[data-dlv-form=driver],#novaDlvView .dlv-form[data-dlv-form=settle],#novaDlvView .dlv-form.nx-coll{position:fixed;left:16px;right:296px;bottom:12px;z-index:9500;box-sizing:border-box;display:flex;flex-direction:row;flex-wrap:wrap;align-items:flex-start;gap:4px 14px;margin:0;padding:8px 16px 12px;background:#fff;color:#1b2430;border:1px solid #8f9cab;border-radius:14px;box-shadow:0 10px 30px rgba(16,24,40,.25);max-height:min(46vh,430px);overflow:auto;font-family:Cairo,sans-serif}'
    + '@media (max-width:800px){#novaDlvView .dlv-form[data-dlv-form=driver],#novaDlvView .dlv-form[data-dlv-form=settle],#novaDlvView .dlv-form.nx-coll{right:8px;left:8px;bottom:84px}}'
    + '#novaDlvView .nx-fh{flex:1 1 100%;min-height:44px;display:flex;align-items:center;font:800 16px Cairo,sans-serif;color:#1b2430}'
    + '#novaDlvView .nx-fg{flex:1 1 220px;max-width:340px;min-width:0;display:flex;flex-direction:column;gap:2px}#novaDlvView .nx-fg input,#novaDlvView .nx-fg select{width:100%;height:44px;min-height:44px;box-sizing:border-box;border:1px solid #8f9cab;border-radius:10px;padding:0 10px;background:#fff;color:#1b2430;font:600 15px Cairo,sans-serif}#novaDlvView .nx-fg input:focus,#novaDlvView .nx-fg select:focus{outline:2px solid #0b6ea8;outline-offset:1px}#novaDlvView .nx-fg input[aria-invalid=true]{border-color:#a11d16}'
    + '#novaDlvView .nx-fe{display:block;min-height:20px;margin:0;font:700 14px/20px Cairo,sans-serif;color:#a11d16}'
    + '#novaDlvView .nx-f-why{flex:1 1 240px;min-height:44px;margin:0;display:flex;align-items:center;font:700 14px/1.4 Cairo,sans-serif;color:#0b5a29}#novaDlvView .nx-f-why.bad{color:#a11d16}#novaDlvView .nx-coll-err{flex:1 1 100%;margin:0;font:700 14px/1.4 Cairo,sans-serif;color:#a11d16}#novaDlvView .nx-coll-err:empty{display:none}'
    + '#novaDlvView .dlv-form .dlv-row{flex:none;display:flex;gap:8px;margin:0}#novaDlvView .dlv-form .dlv-row>*{flex:none}'
    + 'html body .nova-dlv .dlv-drv:has(>.dlv-form){min-height:152px}'
    /* the head pill: nothing overlaps, nothing is cut */
    + '#nxDlvHs{flex-wrap:nowrap}#nxDlvSes,#nxDlvSrv{white-space:nowrap}#nxDlvSes>*,#nxDlvSrv>*{flex:none}#nxDlvSes .nx-se-t{display:inline-flex;align-items:center;gap:6px}#nxDlvSes .nx-se-t b{max-width:150px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}#nxDlvSes{gap:10px;padding:0 8px 0 14px}'
    + 'html body #nxDlvSes{border:0;background:none;padding:0;gap:8px;min-height:44px}#nxDlvSes .nx-se-t{padding:0 14px;min-height:44px;border:1px solid #c3ccd6;border-radius:12px;background:#fff;color:#1b2430}#nxDlvSes.lock .nx-se-t,#nxDlvSes.low .nx-se-t{border-color:#b9801a;background:#fff8e6;color:#4a2a00}#nxDlvSrv{color:#6b3a00}'
    + '#nxDlvSearch .nx-sq-l{color:#1b2430}#nxDlvSearch .nx-sq-n{font-size:14px;color:#3a4654}'
    + '.nx-sy-q small{font-size:14px;color:#3a4654}.nx-sy-q kbd{font-size:13px;color:#2f3b47}.nx-sy-q{color:#0a4467!important}'
    + '#nxDlvNoRes,#nxDlvEmpty{color:#2f3b47}#nxDlvNoRes span,#nxDlvEmpty span{font-size:14px}'
    + NB + '.dlv-f .nx-fc{margin-inline-start:auto}'
    + '#novaDlvView.nx-dlv-blind .nx-eq{display:none!important}#novaDlvView.nx-dlv-blind .dlv-main .dlv-job{display:grid;grid-template-columns:minmax(0,1fr) 270px;grid-template-areas:"main acts";height:184px;min-height:184px;box-sizing:border-box;padding:12px 14px;overflow:hidden;column-gap:16px}#novaDlvView.nx-dlv-blind .dlv-job-main{grid-area:main;min-width:0;display:flex;flex-direction:column;align-items:flex-start;gap:2px;height:100%}#novaDlvView.nx-dlv-blind .dlv-job-acts{grid-area:acts;align-self:end}#novaDlvView.nx-dlv-blind .nx-det{margin-top:auto}'
    + 'html body #novaDlvView .nx-why{font:600 14px/1.5 Cairo,sans-serif!important;color:#2f3b47!important}' + NB + '.btn.btn-secondary{font:700 15px Cairo,sans-serif;min-height:44px;background:#334155;color:#fff;border-color:#334155}'
    + NB + '.dlv-btn.nx-dis,' + NB + '.dlv-btn[aria-disabled=true]{background:#e6ebf0!important;color:#3a4654!important;border-color:#8f9cab!important;opacity:1!important}'
    + 'html body #nxDlvBar{min-height:60px!important;box-sizing:border-box}#nxDlvSay{max-height:48px;overflow:hidden}' /* the strip has ONE height with or without a message: the cards never step */
    + 'html body #novaDlvView :is(small,.dlv-hint a,.dlv-empty-s,.dlv-hint):not(#hg0#hg1#hg2#hg3#hg4#hg5){font-size:14px!important}html body #novaDlvView .dlv-hint a:not(#hg0#hg1#hg2#hg3#hg4#hg5){font-size:15px!important}'; /* the page-wide 13px floor is raised to 14px on this screen */
  /* R173 4: a locked card is compact — status + order number on their own, as high as its content; the lock message lives once above the list (#nxDlvLockNote) */
  CSSX += 'html body #novaDlvView.nx-dlv-blind .dlv-main .dlv-job:not(#a#a#a){height:auto!important;min-height:0!important;padding:10px 14px!important;overflow:visible!important;row-gap:0}'
    + 'html body #novaDlvView.nx-dlv-blind .dlv-job-main:not(#a#a#a){height:auto!important;gap:2px!important}'
    + 'html body #novaDlvView.nx-dlv-blind .nx-why:not(#a#a#a){display:none!important}'
    + 'html body #novaDlvView.nx-dlv-blind .dlv-job-acts:empty:not(#a#a#a){display:none!important}'
    + 'html body #nxDlvLockNote:not(#a#a#a){margin:0 0 6px;padding:8px 12px;border:1px dashed #b9801a;border-radius:10px;background:#fff8e6;color:#4a2a00;font:600 14px/1.5 Cairo,sans-serif}';
  CSSX += 'html body #novaDlvView .dlv-f[data-dlv-filter]:not(#a#a#a#a){display:grid!important;grid-template-columns:minmax(0,1fr) auto;grid-template-rows:auto auto;align-content:center;align-items:center;column-gap:8px;row-gap:0;box-sizing:border-box;height:54px!important;min-height:54px!important;padding-top:0!important;padding-bottom:0!important}html body #novaDlvView .dlv-f[data-dlv-filter]>span:not(.nx-fc):not(#a#a#a#a){grid-column:1;grid-row:1;align-self:end}html body #novaDlvView .dlv-f[data-dlv-filter]>em:not(#a#a#a#a){grid-column:2;grid-row:1/span 2;align-self:center;justify-self:end}html body #novaDlvView .dlv-f[data-dlv-filter]>.nx-fc:not(#a#a#a#a#a#a#a){grid-column:1;grid-row:2;align-self:start;margin:0!important;max-width:100%;white-space:normal;overflow-wrap:anywhere;font-size:12.5px!important;line-height:15px;text-align:start}html body #novaDlvView .dlv-f[data-dlv-filter]:not(:has(>.nx-fc))>span:not(#a#a#a#a){grid-row:1/span 2;align-self:center}'; /* R174 1 + R175 14: every filter row is ONE height (54px); the count badge sits on the row's centre line in every row; the «يتحصّل …» line sits under the name */
  CSSX += '#nxDlvLoc .nx-ld-h .nx-ld-r{display:block;margin-top:2px;font:500 12.5px Cairo,sans-serif;color:#566270}.nx-cxd small{font-weight:500;font-size:12.5px;color:#566270}';

  /* R180 B + E: the door equation block and the readable sort note */
  CSSX += 'html body #novaDlvView .nx-ex{display:flex;flex-direction:column;gap:3px;margin:8px 0 0;padding:6px 6px;border:1.5px solid #b9d3e6;border-radius:10px;background:#f2f8fc;font:700 14px/1.45 Cairo,sans-serif;color:#0b4f7a}html body #novaDlvView .nx-ex .nx-exh{font:800 14px/1.4 Cairo,sans-serif;color:#0b4f7a;white-space:normal;margin-bottom:2px}html body #novaDlvView .nx-ex .nx-exr{display:flex;justify-content:space-between;align-items:baseline;gap:10px;white-space:nowrap;font:600 14px/1.5 Cairo,sans-serif;color:#25506f}html body #novaDlvView .nx-ex .nx-exr b{font-weight:800;color:#0b4f7a}html body #novaDlvView .nx-ex .nx-ext{display:flex;flex-wrap:wrap;align-items:baseline;gap:2px 3px;box-sizing:border-box;width:100%;max-width:100%;min-width:0;margin-top:3px;padding:3px 5px;border:1.5px solid #0b4f7a;border-radius:8px;background:#fff;color:#0b4f7a;font:800 13px/1.4 Cairo,sans-serif}html body #novaDlvView .nx-ex .nx-ext>*{white-space:nowrap}html body #novaDlvView .nx-ex{box-sizing:border-box;width:100%;max-width:100%;min-width:0;overflow:visible}html body #novaDlvView .nx-ex .nx-ext b{font-size:15.5px}html body #novaDlvView .nx-ex .nx-ext small{font:600 11.5px Cairo,sans-serif;color:#25506f}';
  CSSX += '#nxDlvLoc .nx-ld-h .nx-ld-r{display:flex;flex-direction:column;gap:3px;margin:6px 0 4px;font:600 14.5px/1.55 Cairo,sans-serif;color:#33404c}#nxDlvLoc .nx-ld-h .nx-ld-r .nx-or1{font:800 15.5px/1.6 Cairo,sans-serif;color:#17212b}#nxDlvLoc .nx-ld-h .nx-ld-late{display:inline-block;margin-inline-start:14px;padding:1px 10px;border-radius:999px;background:#fff3d6;border:1px solid #e0b24d;color:#7a4a00;font:700 14px/1.6 Cairo,sans-serif;white-space:nowrap}#nxDlvLoc .nx-ld-h .nx-ld-r .nx-or2{display:flex;flex-wrap:wrap;gap:2px 22px;font:600 15px/1.65 Cairo,sans-serif;color:#222d38}#nxDlvLoc .nx-ld-h .nx-ld-r .nx-or2>span{white-space:nowrap}';
  CSSX += 'html body .nx-tl li:not(.on) time:not(#a#a#a#a#a#a#a){color:#3a4654!important;font-weight:700!important;min-width:1ch;opacity:1!important;visibility:visible!important}'; /* R175 13: a step with no recorded time shows a clear «—» in the card and the dialog alike */
  CSSX += '#nxDlvEmpty{padding:22px 16px}#nxDlvRecent{display:flex;flex-direction:column;gap:8px;margin-top:14px;padding:12px 14px;border:1px dashed #b9c2cc;border-radius:14px;background:#eceff3;color:#2f3b47}#nxDlvRecent .nx-rc-h{display:flex;flex-direction:column;gap:2px}#nxDlvRecent .nx-rc-h b{font:700 14px Cairo,sans-serif;color:#33414f}#nxDlvRecent .nx-rc-h span{font:500 13px Cairo,sans-serif;color:#566270}#nxDlvRecent .nx-rc{display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:6px}#nxDlvRecent .nx-rc-r{display:flex;align-items:center;gap:10px;min-height:44px;padding:0 12px;border:1px solid #d6dce3;border-radius:10px;background:#f7f8fa;font:600 14px Cairo,sans-serif;color:#33414f;cursor:pointer}#nxDlvRecent .nx-rc-r time{margin-inline-start:auto;color:#566270;font-weight:500}';
  CSSX += '#nxDlvEmpty .nx-em-a{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;margin-top:10px}#nxDlvEmpty .nx-em-a .dlv-btn{min-height:44px;padding:0 16px}';
  /* R174 6: locked page = one message + one button; the cards use the width (a grid) instead of full-width rows that are mostly empty */
  CSSX += 'html body #novaDlvView.nx-dlv-blind #nxDlvUnlock:not(#a#a#a),html body #novaDlvView.nx-dlv-blind #nxDlvSes.lock:not(#a#a#a){display:none!important}'
    + 'html body #nxDlvLockNote:not(#a#a#a){display:flex;align-items:center;justify-content:space-between;gap:14px;margin:0 0 8px;padding:8px 12px}html body #nxDlvLockNote>span{flex:1 1 auto;min-width:0}html body #nxDlvLockNote>.dlv-btn{flex:none;min-height:44px}'
    + 'html body #novaDlvView.nx-dlv-blind #nxDlvLoc:not(#a#a#a),html body #novaDlvView.nx-dlv-blind .dlv-list:not(#a#a#a){display:grid;grid-template-columns:repeat(auto-fill,minmax(340px,1fr));gap:8px;align-items:start}'
    + 'html body #novaDlvView.nx-dlv-blind #nxDlvLoc>.nx-ld-h:not(#a#a#a),html body #novaDlvView.nx-dlv-blind .dlv-list>*:not(.dlv-job):not(#a#a#a){grid-column:1/-1}';
  /* ---- R157: every target has a VISIBLE box of 48px or more (the mouse sees the box, not only the hit area); the × of the search never moves; text the cashier reads between orders is 15px and dark; cards keep their row for the actions ---- */
  var HB = 'html body #novaDlvView ', HD = 'html body #nxDock ';
  /* R159 4: while locked the search still reads (name / order number); the matched cards show their customer name — every other detail and every action still waits for the approval */
  CSSX += 'html body #novaDlvView .dlv-job[data-nx-ldel] [data-dlv-act=cancel]{display:none!important}';
  CSSX += 'html body #novaDlvView .dlv-main .dlv-job[hidden]{display:none!important}'; /* R160 2: a card the search rules out really leaves the list (the attribute alone lost to the card display rule: the count said 1 and every card stayed) */
  CSSX += 'html body #novaDlvView .nx-fg:has(>.nx-pinshow){position:relative}html body #novaDlvView .nx-fg>.nx-pinshow{position:absolute;top:0;left:0;height:48px!important;min-height:48px!important;width:64px;min-width:64px;padding:0 6px;font:700 14px Cairo,sans-serif;z-index:1}html body #novaDlvView .nx-fg:has(>.nx-pinshow) input[name=pin]{width:calc(100% - 72px)!important;box-sizing:border-box}';
  CSSX += 'html body #novaDlvView.nx-dlv-blind.nx-sq-on .dlv-job-top>b{display:inline!important}html body #novaDlvView.nx-dlv-blind.nx-sq-on .dlv-job-top::before{content:none!important}';
  CSSX += '@media (min-width:1101px){html body #novaDlvView:not(.nx-dlv-blind) .dlv-main .dlv-job{grid-template-columns:minmax(0,1.2fr) minmax(340px,520px) 350px}}@media (min-width:1101px) and (max-width:1500px){html body #novaDlvView:not(.nx-dlv-blind) .dlv-main .dlv-job{grid-template-columns:minmax(0,1fr) minmax(290px,330px) 312px;column-gap:12px}html body #novaDlvView:not(.nx-dlv-blind) .dlv-job-acts{gap:6px}}'
    + HB + '.dlv-job-acts .nx-det{margin:0;height:48px;flex:none;order:9}' + HB + '.dlv-job-acts{justify-content:flex-start;gap:8px}'
    /* the collection panel: amount · method · «سجّل» sit together, the reason after them */
    + HB + '.dlv-form .nx-fh{order:-1}' + HB + '.dlv-form .nx-fg{order:2}' + HB + '.dlv-form .dlv-row{order:1}' + HB + '.dlv-form .nx-f-why{order:3}' + HB + '.dlv-form .nx-coll-err{order:4}' + HB + '.dlv-form.nx-coll .nx-fg{flex:0 1 190px}'
    /* history lines: every name is one piece */
    + HB + '.nx-ll li{display:flex;flex-wrap:wrap;gap:2px 10px;align-items:baseline}' + HB + '.nx-ll li>*{white-space:nowrap}' + HB + '.nx-ll .nx-lp{flex:1 1 100%}' + HB + '.nx-ll bdi{unicode-bidi:isolate}' + HB + '.nx-ll li.nx-und>b{text-decoration:line-through;text-decoration-thickness:2px;color:#5b6672}' + HB + '.nx-ll li.nx-und>span:nth-of-type(1){color:#8a4b00;font-weight:700}'
    /* sync = one calm grey line; real warnings stay red / amber and bold */
    + 'html body #nxDlvSrv .nx-sv-w{display:flex;flex-direction:column;justify-content:center;gap:0;min-width:0;line-height:1.25}#nxDlvSrv .nx-sv-n{font:600 13.5px/1.25 Cairo,sans-serif;color:#6b3a00;white-space:nowrap}#nxDlvSrv .nx-sv-w .nx-sv-t::before{content:none}#nxDlvSrv .nx-sv-w .nx-sv-t{font:700 13.5px/1.25 Cairo,sans-serif}#nxDlvSrv .nx-sv-t{font:600 15px Cairo,sans-serif;color:#3a4654;background:none;border:0}html body #nxDlvSrv .nx-sv-t::before{content:"⟳ ";color:#6b7785}'
    + HB + '.dlv-drv .nx-unsynced{font:600 15px Cairo,sans-serif!important;color:#3a4654!important}' + HB + '.nx-pm.nx-sy{color:#3a4654!important;font-weight:600}';
  var UP = ':not(' + new Array(41).join('#a') + ')'; /* beats the page-wide «not(#a#a…)» floors of the older rounds */
  CSSX += HB + '.dlv-btn,' + HB + '.dlv-link,' + HB + '.dlv-hint a,' + HB + 'select.dlv-sel,' + HB + '.btn.btn-secondary,' + HD + '.dlv-btn,html body #nxDlvBar .dlv-btn,html body #nxDlvSes .dlv-btn,html body #nxDlvSes .nx-se-t,' + HB + '.nx-fg input,' + HB + '.nx-fg select{box-sizing:border-box;min-height:48px;height:48px;min-width:48px}'
    + HB + '.dlv-link[data-dlv-act],' + HB + '.dlv-hint a{display:inline-flex;align-items:center;justify-content:center;padding:0 16px;border:1.5px solid #0b5a29;border-radius:12px;background:#fff;color:#0b5a29;font:700 15px Cairo,sans-serif;text-decoration:none;white-space:nowrap}'
    + HB + '.dlv-link[data-dlv-act]:hover,' + HB + '.dlv-hint a:hover{background:#eaf6ee}'
    + HB + '.dlv-main{overflow-anchor:none}' /* the page redraws itself: the browser must not "help" by scrolling the list again */
    + HB + '.nx-det{height:48px;min-height:48px}' + HB + '.dlv-job-acts{min-height:48px}'
    + 'html body #nxDlvBar .nx-sy-x{flex:none;width:48px;height:48px;min-height:48px;min-width:48px;padding:0;margin-inline-start:6px;border:1.5px solid #6b7785!important;background:#fff!important;color:#2f3b47!important;border-radius:12px;font:800 18px Cairo,sans-serif}html body #nxDlvBar .nx-sy-u,html body #nxDlvBar .nx-sy-q{height:48px;min-height:48px;min-width:56px;border:1.5px solid #0a4467!important;background:#fff!important;color:#0a4467!important;border-radius:12px;padding:0 16px;font:700 15px Cairo,sans-serif}'
    + 'html body #nxDlvBar .nx-sy-q{height:auto}'
    + 'html body #nxDlvBar{min-height:64px!important;height:64px!important;max-height:64px!important;overflow:hidden}#nxDlvSay{max-height:52px}'
    + HB + '#nxDlvSearch input{height:48px;min-height:48px;box-sizing:border-box}'
    + '#nxDlvSearch{position:relative}html body #nxDlvSearch .nx-sq-x{flex:none;width:48px;height:48px;min-width:48px;border:1.5px solid #8f9cab;background:#fff;color:#1b2430;font:700 24px/1 Cairo,sans-serif;padding:0;border-radius:12px;display:inline-flex;align-items:center;justify-content:center}html body #nxDlvSearch .nx-sq-x:disabled{opacity:1;cursor:default}'
    + '#nxDlvEmpty .dlv-btn,#nxDlvNoRes .dlv-btn{height:48px;min-width:120px}'
    + 'html body #nxDlvSearch .nx-sq-n{display:inline-block;min-width:104px;text-align:start}.nx-sy-q kbd' + UP + '{font-size:14px!important}'
    /* the reason is said ONCE */
    + HB + '.nx-coll .nx-fe,' + HB + '[data-dlv-form=settle] .nx-fe{display:none}'
    /* the readable lines */
    + HB + '.nx-ll,' + HB + '.nx-ll li{font:600 15px/1.5 Cairo,sans-serif!important;color:#1f2937!important}' + HB + '.nx-ll b{font-weight:800}'
    + HB + '.nx-unsynced{font:700 15px Cairo,sans-serif!important;color:#6b3a00!important}'
    + 'html body #nxBuild' + UP + ',html body[data-active-page=delivery] #nxBuild' + UP + '{font:700 15px Cairo,sans-serif!important;color:#111827!important;background:#fff!important;border:1.5px solid #6b7785!important;opacity:1!important;padding:6px 14px!important}'
    + 'html body #nxDlvSes,html body #nxDlvSes *{font-size:15px!important}html body #nxDlvSes .nx-se-c{color:#111827}html body #nxDlvSrv{font:700 15px Cairo,sans-serif}'
    + HB + '.dlv-drv-meta,' + HB + '.dlv-drv-meta span{font-size:15px!important;color:#1f2937}'
    + '.nx-dk-ask{flex:1 1 100%}html body #novaDlvView .nx-dk-ask{display:flex;flex-wrap:wrap;align-items:center;gap:8px 16px;margin:0 0 4px;padding:8px 12px;border-radius:10px;background:#fff8e6;border:1px solid #b9801a}html body #novaDlvView .nx-dk-ask p{flex:1 1 360px;margin:0;font:600 14px/1.6 Cairo,sans-serif;color:#4a2a00}html body #novaDlvView .nx-dk-ask .dlv-row{display:flex;gap:8px;flex:none}';


  /* ---------- R160: the card's actions sit under the name (mouse travel), the rail's top block has ONE height, the build stamp has its own strip ---------- */
  CSSX += '@media (min-width:1101px){'
    + 'html body #novaDlvView .dlv-main .dlv-job{grid-template-columns:minmax(0,380px) 190px minmax(300px,1fr)!important;grid-template-rows:minmax(0,1fr) 48px!important;grid-template-areas:"main money eq" "acts acts eq"!important;align-items:start;column-gap:14px;row-gap:4px}'
    + 'html body #novaDlvView .dlv-main .dlv-job-main{grid-area:main!important;min-height:0;overflow:hidden}'
    + 'html body #novaDlvView .dlv-main .dlv-job-acts{grid-area:acts!important;align-self:end;justify-self:stretch;justify-content:flex-start;flex-wrap:nowrap;gap:8px;min-height:48px;margin:0}'
    + 'html body #novaDlvView .dlv-main .dlv-job-money{grid-area:money!important;justify-self:stretch;align-self:start;min-width:0;overflow:hidden}'
    + 'html body #novaDlvView.nx-dlv-blind .dlv-main .dlv-job{grid-template-columns:minmax(0,1fr)!important;grid-template-rows:minmax(0,1fr) 48px!important;grid-template-areas:"main" "acts"!important}}';
  CSSX += 'html body #novaDlvView .dlv-job-acts .dlv-sel{max-width:170px}';
  CSSX += 'html body #novaDlvView .nx-eqb dt small.nx-pmt{margin-inline-start:6px}';
  CSSX += 'html body #nxDock .nx-dk-h .nx-dt-do{order:-2}html body #nxDock .nx-dk-h .nx-dk-x{order:-1;margin-inline-start:0}'; /* R161 6: the panel's primary action and its close sit at the end nearest the card's own buttons */
  CSSX += 'html body #novaDlvView .dlv-rail .dlv-drv ul.nx-ll{box-sizing:border-box;height:246px;min-height:246px;max-height:246px;overflow-y:auto;overscroll-behavior:contain;margin:6px 0 0;padding:0 2px}html body #novaDlvView .dlv-rail .nx-ph48{display:block;height:48px;flex:none}html body #novaDlvView .dlv-rail .nx-ll0{color:#2f3b47!important;font-weight:600!important;list-style:none}'; /* R160 1: a driver card has ONE height — the «to collect» line is always there, the collect button slot and the 3-line history box are always reserved */
  CSSX += 'html body #novaDlvView .dlv-main{overflow-anchor:none}'; /* R162 1: nothing that appears above the cards (strip, banner) may make the browser re-anchor the list */
  CSSX += 'html body #novaDlvView .dlv-main .nx-eqc{display:flex;flex-direction:column;gap:2px;grid-template-columns:none}html body #novaDlvView .nx-eqc dl{flex-direction:row;flex-wrap:wrap;gap:0 14px}html body #novaDlvView .nx-eqc dl>div{display:inline-flex;gap:6px}html body #novaDlvView .nx-eqc dl>div.tot{border-top:0;font-weight:800}html body #novaDlvView .nx-eqc .nx-eqa dd{font-weight:600}html body #novaDlvView .dlv-job-money:has(.nx-zs) b{display:none}html body #novaDlvView .dlv-job-money .nx-zs{font:700 14px Cairo,sans-serif;color:#0b5a29}html body #novaDlvView .dlv-job-money .nx-zs.nx-zc{color:#8a4b00}'; /* R162 6 */
  CSSX += 'html body #nxDock{left:auto;right:296px;width:min(640px,calc(100vw - 330px))}html body #nxDock[data-mode=t]{width:clamp(600px,57vw,1100px);max-width:calc(100vw - 330px);scrollbar-width:thin;scrollbar-color:#8f9cab #eef1f4;background:linear-gradient(#fff 30%,rgba(255,255,255,0)) 0 0/100% 28px no-repeat local,linear-gradient(rgba(255,255,255,0),#fff 70%) 0 100%/100% 28px no-repeat local,linear-gradient(rgba(15,30,50,.18),rgba(15,30,50,0)) 0 0/100% 10px no-repeat scroll,linear-gradient(rgba(15,30,50,0),rgba(15,30,50,.18)) 0 100%/100% 10px no-repeat scroll,#fff}html body #nxDock[data-mode=t]{max-height:min(calc(100vh - 124px),830px);overflow:auto;padding-bottom:18px}html body #nxDock[data-mode=t] .nx-dt{grid-template-columns:minmax(0,1fr) minmax(0,1fr);grid-template-rows:auto 1fr;gap:4px 24px;align-items:start}html body #nxDock[data-mode=t] .nx-dt>section:nth-child(1){grid-column:1;grid-row:1}html body #nxDock[data-mode=t] .nx-dt>section:nth-child(2){grid-column:1;grid-row:2}html body #nxDock[data-mode=t] .nx-dt>section:nth-child(3){grid-column:2;grid-row:1/span 2}#nxDock .nx-eqf{display:block}#nxDock .nx-eqf dl{display:block;margin:0}#nxDock .nx-eqf dl+dl{margin-top:6px;padding-top:6px;border-top:1px solid #d3dae2}#nxDock .nx-eqf dl>div{display:flex;justify-content:flex-start;align-items:baseline;gap:12px}#nxDock .nx-eqf dt{flex:0 0 auto;min-width:96px}#nxDock .nx-eqf dd{margin:0;flex:0 0 auto}#nxDock .nx-eqf .nx-eqs{white-space:normal;overflow:visible;text-overflow:clip;line-height:1.5;margin-top:6px}#nxDrvEd{position:fixed;left:16px;right:296px;bottom:12px;z-index:9500;box-sizing:border-box;display:flex;flex-wrap:wrap;align-items:flex-end;gap:8px 14px;padding:12px 16px;background:#fff;border:1.5px solid #8f9cab;border-radius:14px;box-shadow:0 8px 28px rgba(15,30,50,.28);font:600 15px Cairo,sans-serif;color:#1b2430}#nxDrvEd .nx-fh{flex:1 1 100%;font:800 16px Cairo,sans-serif}#nxDrvEd label{display:flex;flex-direction:column;gap:2px;font:700 14px Cairo,sans-serif;color:#2f3b47}#nxDrvEd input{height:48px;min-width:170px;padding:0 10px;border:1.5px solid #8f9cab;border-radius:10px;font:600 16px Cairo,sans-serif;background:#fff;color:#1b2430}#nxDrvEd .nx-f-why{flex:1 1 100%;margin:0;min-height:22px;font:700 14px/1.5 Cairo,sans-serif;color:#2f3b47}#nxDrvEd .nx-f-why.bad{color:#a11d16}#nxDrvEd .nx-ded-b{display:flex;gap:8px;flex-wrap:wrap}#nxDrvEd .dlv-btn{min-height:48px;padding:0 16px}#nxDrvEd .nx-ded-off{border-color:#a11d16;color:#a11d16;background:#fff}#novaDlvView .nx-dedit{min-height:44px;margin-top:6px;border:1px solid #8f9cab;background:#fff;color:#1b2430;padding:0 14px}#nxDock .nx-da{margin:8px 0 0}#nxDock .nx-da h5{margin:0 0 4px;font:800 14px Cairo,sans-serif;color:#2f3b47}#nxDock .nx-da-b{display:flex;flex-wrap:wrap;gap:8px}#nxDock .nx-da .dlv-btn{min-height:44px;height:44px;flex:1 1 auto;border:1px solid #8f9cab;background:#fff;color:#1b2430;padding:0 14px}#nxDock .nx-cr{margin:8px 0 0;padding:8px 10px;border:1px solid #d3dae2;border-radius:8px;background:#f7f9fb}#nxDock .nx-cr h5{margin:0 0 4px;font:800 14px Cairo,sans-serif;color:#2f3b47}#nxDock .nx-cr dl{margin:0}#nxDock .nx-cr dl>div{display:flex;justify-content:flex-start;gap:12px;font:600 14px/1.6 Cairo,sans-serif}#nxDock .nx-cr dt{flex:0 0 auto;min-width:112px;color:#33414f}#nxDock .nx-cr dd{margin:0;color:#1b2430}#nxDock .nx-cr .nx-nr{color:#8a4b00;font-weight:700}#nxDock .nx-cr .bad{color:#a11d16;font-weight:800}#nxDock .nx-dt-warn{margin:8px 0 0;padding:6px 10px;border:1px solid #b9801a;border-radius:8px;background:#fff8e6;color:#6b4300;font:700 13px/1.55 Cairo,sans-serif}html body #nxDock .nx-dc{grid-template-columns:200px auto}html body #nxDock .nx-dc-why{grid-column:1/-1;grid-row:2;min-height:24px}html body #nxDock .nx-dc-rest{grid-row:3}'
    + 'html body #novaDlvView .dlv-form[data-dlv-form=driver],html body #novaDlvView .dlv-form[data-dlv-form=settle],html body #novaDlvView .dlv-form.nx-coll{left:auto;right:296px;width:min(640px,calc(100vw - 330px))}html body #novaDlvView .nx-f-why{order:3;flex:1 1 100%;min-height:24px}html body #novaDlvView .dlv-form .nx-fg{flex:1 1 44%;max-width:none}html body #novaDlvView .dlv-form .nx-fg{order:1}html body #novaDlvView .dlv-form .nx-f-why,html body #novaDlvView .dlv-form .nx-coll-err{order:2}html body #novaDlvView .dlv-form .dlv-row{order:3}'
    + '@media (max-width:800px){html body #nxDock,html body #novaDlvView .dlv-form[data-dlv-form=driver],html body #novaDlvView .dlv-form[data-dlv-form=settle],html body #novaDlvView .dlv-form.nx-coll{left:8px;right:8px;width:auto}}'; /* R162 5: a panel is as wide as its content and sits beside the press (the field, its help line and its confirm button are in one glance) */
  CSSX += 'html body #novaDlvView .nx-ll li .nx-lu{margin-inline-start:auto;flex:none;align-self:center;min-height:48px;height:48px;padding:0 14px;border:1.5px solid #0a4467!important;background:#fff!important;color:#0a4467!important;border-radius:12px;font:800 15px Cairo,sans-serif}html body #novaDlvView .nx-ll li .nx-lr{margin-inline-start:auto;color:#5b6672;font:600 13px Cairo,sans-serif}html body #novaDlvView .nx-ll li{padding:2px 0 6px;border-bottom:1px solid #e3e8ee}'; /* R162 7 */
  CSSX += 'html body #nxDlvSes .nx-se-c{display:inline-block;box-sizing:border-box;width:3.3em;text-align:center;font-variant-numeric:tabular-nums;white-space:nowrap}'; /* R162 8 */
  CSSX += 'html body input.nx-allsel{background:#fff1b8!important;box-shadow:0 0 0 3px #f2a900 inset!important;color:#111!important}html body input.nx-allsel::selection{background:#0a4467;color:#fff}'; /* R162 3 */
  CSSX += 'html body #nxDlvBar .nx-sy>.nx-sy-u{order:-1;flex:none}html body #nxDlvBar .nx-sy{padding:2px 8px}'; /* R160 1: the undo button is the FIRST item of the message — it always sits at the same spot of the strip whatever the message length, and the message text (not the button) is what changes */
  /* the rail: the block above the status tabs is the same height locked or open, so the tabs never step when the session locks/unlocks */
  CSSX += 'html body #novaDlvView .dlv-rail{padding-bottom:80px}html body #novaDlvView .dlv-rail>.nx-undock{position:sticky;bottom:0;z-index:6;flex:none;box-sizing:border-box;height:64px;margin:0 -16px -64px;padding:4px 16px 0;background:#fff;border-top:1px solid #d3dae2}html body #novaDlvView .nx-undock .nx-cu{width:100%;min-height:56px;height:56px;margin:0;padding:0 10px;flex-direction:column;line-height:1.2;border:1.5px solid #0a4467!important;background:#fff!important;color:#0a4467!important;border-radius:12px;font:800 15px Cairo,sans-serif;display:flex;align-items:center;justify-content:center;gap:0}.nx-cu .nx-uw{font:600 13.5px/1.2 Cairo,sans-serif;font-style:normal;color:#33414f}.nx-lu small{font:700 13px Cairo,sans-serif}html body #novaDlvView .nx-undock .nx-cu small{font:800 15px Cairo,sans-serif;color:#0a4467;flex:none}'; /* R163 2 */
  CSSX += 'html body #novaDlvView .dlv-rail{position:relative}html body #novaDlvView .dlv-rail::before{content:"";display:block;flex:none;height:160px}html body #novaDlvView .dlv-rail>#nxDlvUnlock,html body #novaDlvView .dlv-rail>.dlv-cust{position:absolute;top:20px;left:16px;right:16px;box-sizing:border-box;height:144px;min-height:144px;max-height:144px;margin:0;overflow:hidden}html body #novaDlvView .dlv-rail>#nxDlvUnlock{justify-content:space-between}html body #novaDlvView .dlv-rail>.dlv-cust{display:flex;flex-direction:column;justify-content:center}';
  /* the build stamp (bottom centre, owner decision R123) sits in a 56px strip under the page: it never covers a card or a panel */
  CSSX += '#nxDock .nx-ovb{display:inline-block;margin-inline-start:6px;padding:1px 8px;border-radius:999px;background:#fde8e8;color:#7a1212;border:1px solid #e0a4a4;font:800 13px Cairo,sans-serif}#nxDock .nx-ovp{padding:6px 10px;border:1px solid #e0a4a4;border-radius:8px;background:#fde8e8;color:#7a1212}';
  CSSX += 'html body[data-active-page=delivery] #novaDlvView{box-sizing:border-box;padding-bottom:56px}html body[data-active-page=delivery] #nxDock,html body[data-active-page=delivery] #novaDlvView .dlv-form[data-dlv-form=driver],html body[data-active-page=delivery] #novaDlvView .dlv-form[data-dlv-form=settle],html body[data-active-page=delivery] #novaDlvView .dlv-form.nx-coll{bottom:62px!important}';
  /* ===== R184 (fan-boy review): one hierarchy for the delivery screen — hero search, one calm info line, a hero action per card with one quiet secondary row, a rail that keeps its place locked or open, locked cards spread over their width, one undo place ===== */
  var V4 = 'html body #novaDlvView', Z4 = ':not(#q0#q1#q2#q3#q4#q5#q6#q7#q8#q9#q10#q11)', SVO = false;
  var BL4 = V4 + '.nx-dlv-blind .dlv-main .dlv-job' + Z4, CP4 = V4 + ':not(.nx-dlv-blind) .dlv-main .dlv-job' + Z4;
  CSSX += /* 2: the rail keeps ONE layout — the two money frames own their slot (reserved, empty skeleton while locked), so the status tabs never move */
    V4 + ' .dlv-rail' + Z4 + '::before{height:372px!important}'
    + V4 + ' .dlv-rail>#nxDlvExp' + Z4 + '{position:absolute!important;top:172px;left:16px!important;right:16px!important;width:auto!important;height:192px;min-height:192px;max-height:192px;box-sizing:border-box;margin:0!important;overflow:hidden}'
    + V4 + '.nx-dlv-blind .dlv-rail' + Z4 + '::after{content:"";position:absolute;top:20px;left:16px;right:16px;height:144px;box-sizing:border-box;border-radius:14px;background:#fff;box-shadow:0 0 0 1px #d5dde6,0 152px 0 0 #fff,0 152px 0 1px #d5dde6;pointer-events:none}'
    /* 1+2+5: the head — title never wraps, the sync note is ONE calm line anchored at the title, details on demand, secondary buttons quiet */
    + V4 + ' .dlv-head h2' + Z4 + '{flex:none;white-space:nowrap}'
    + V4 + ' #nxDlvHs' + Z4 + '{justify-content:flex-start!important;gap:10px}'
    + V4 + ' #nxDlvSes' + Z4 + '{margin-inline-start:auto;border-color:#d7dde5;background:#fff}'
    + V4 + ' #nxDlvSrv' + Z4 + '{flex:0 1 auto;min-width:0;font:600 14.5px/1.4 Cairo,sans-serif;color:#33404c}'
    + V4 + ' #nxDlvSrv .nx-sv-w' + Z4 + '{display:flex;min-width:0}'
    + V4 + ' #nxDlvSrv .nx-sv-p' + Z4 + '{display:none!important}'
    + V4 + ' #nxDlvSrv .nx-sv-n' + Z4 + '{display:block;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font:600 14.5px/1.4 Cairo,sans-serif;color:#33404c}'
    + V4 + ' #nxDlvInfo' + Z4 + '{display:flex;align-items:center;gap:4px;flex:none;font:600 14.5px/1.4 Cairo,sans-serif;color:#33404c}'
    + V4 + ' #nxDlvSrv:not(:empty)+#nxDlvInfo .nx-in-t' + Z4 + '::before{content:"·";margin-inline-end:6px}'
    + V4 + ' #nxDlvInfo .nx-in-b' + Z4 + '{min-height:44px;min-width:44px;padding:0 10px;border:0;background:transparent;box-shadow:none;color:#0a4467;font:700 14px Cairo,sans-serif;text-decoration:underline;text-underline-offset:3px;cursor:pointer}'
    + V4 + ' #nxDlvInfoD' + Z4 + '{position:absolute;top:calc(100% - 6px);right:16px;z-index:30;width:min(640px,calc(100% - 32px));box-sizing:border-box;padding:12px 16px;background:#fff;border:1px solid #b8c2cd;border-radius:12px;box-shadow:0 8px 24px rgba(20,40,60,.18);font:500 14.5px/1.75 Cairo,sans-serif;color:#1f2a36;text-align:start}'
    + V4 + ' #nxDlvInfoD[hidden]{display:none!important}' + V4 + ' #nxDlvInfoD p' + Z4 + '{margin:0 0 6px}' + V4 + ' #nxDlvInfoD b' + Z4 + '{font-weight:800}'
    + V4 + ' .dlv-hint a' + Z4 + '{border:1px solid #cdd5de!important;background:transparent!important;color:#3a4654!important;font-weight:600!important;border-radius:12px;padding:0 14px!important}'
    + V4 + ' #nxDlvSes .dlv-btn:not(.pri)' + Z4 + '{border-color:#cdd5de;background:#f4f6f9;color:#3a4654;font-weight:600}'
    + V4 + ' #nxDlvLoc .nx-ld-h .nx-ld-r' + Z4 + '{display:none!important}'
    /* 1: the search is the hero of the screen */
    + 'html body #nxDlvBar' + Z4 + '{height:80px!important;min-height:80px!important;max-height:80px!important;padding-top:8px;padding-bottom:8px}'
    + 'html body #nxDlvSearch' + Z4 + '{flex:0 1 760px!important;min-width:300px}'
    + 'html body #nxDlvSearch input#nxDlvQ' + Z4 + '{height:56px!important;min-height:56px!important;font:700 17px Cairo,sans-serif!important;border:2px solid #5b6b7b!important;border-radius:14px!important;padding:0 16px!important;box-shadow:0 2px 8px rgba(20,40,60,.10)}'
    + 'html body #nxDlvSearch input#nxDlvQ:focus' + Z4 + '{border-color:#0a7a46!important;box-shadow:0 0 0 3px rgba(10,122,70,.2)}'
    + 'html body #nxDlvSearch .nx-sq-l' + Z4 + '{font:800 16px Cairo,sans-serif;color:#1b2430}'
    + 'html body #nxDlvSearch .nx-sq-x' + Z4 + '{height:56px;width:56px;min-width:56px}'
    /* 8: ONE undo, in the strip next to the search — a real button naming what it undoes; the same undo is not repeated on the cards / the rail while the strip shows it */
    + 'html body #nxDlvBar .nx-sy-q' + Z4 + '{background:#fff!important;border:2px solid #0b5f86!important;border-radius:12px!important;min-height:52px;padding:0 16px!important;color:#0a4467!important;font-weight:800!important;flex-wrap:nowrap}'
    + 'html body #nxDlvBar .nx-sy-q' + Z4 + '{display:inline-flex;align-items:center;gap:8px;white-space:nowrap!important;height:48px!important;min-height:48px!important;max-width:100%;overflow:hidden}'
    + 'html body #nxDlvBar .nx-sy-q small:first-of-type' + Z4 + '{flex:0 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis}'
    + '@media (max-width:1499px){html body #nxDlvBar .nx-sy-q small:nth-of-type(2)' + Z4 + '{display:none}}'
    + V4 + '.nx-u1 .dlv-job-acts [data-nx-u155]' + Z4 + ',' + V4 + '.nx-u1 .dlv-rail>.nx-undock' + Z4 + '{display:none!important}'
    /* 1+4+6: an open card — «طلّع الطلب» is the hero, one quiet secondary row (call · WhatsApp · address · details), every target ≥44px */
    + CP4 + ' .dlv-job-acts .dlv-btn.pri' + Z4 + '{height:52px!important;min-height:52px!important;font:800 16px Cairo,sans-serif!important;flex:1 1 150px;min-width:140px}'
    + CP4 + ' .dlv-job-acts .dlv-sel' + Z4 + '{height:48px!important;min-height:48px!important}' + CP4 + Z4 + ' .dlv-job-acts .dlv-btn:not(.pri)' + Z4 + '{height:48px!important;min-height:48px!important}'
    + CP4 + ' .dlv-job-acts .dlv-btn:not(.pri)' + Z4 + '{height:44px!important;min-height:44px!important;font-weight:600}'
    + CP4 + ' .nx-sec{display:flex;flex-wrap:wrap;align-items:center;gap:8px;margin-top:8px}'
    + CP4 + ' .nx-sec .dlv-btn,' + CP4 + ' .nx-sec>a,' + CP4 + ' .nx-sec .nx-adr' + Z4 + '{display:inline-flex;align-items:center;justify-content:center;box-sizing:border-box;min-height:44px!important;height:44px!important;min-width:44px;margin:0;padding:0 14px;border:1px solid #d3dae2;border-radius:12px;background:#fff;color:#33404c;font:600 14px Cairo,sans-serif;text-decoration:none;white-space:nowrap}'
    + CP4 + ' .nx-sec .nx-adr-w' + Z4 + '{display:inline-flex;min-width:0;max-width:260px}'
    + CP4 + ' .nx-sec .nx-adr' + Z4 + '{max-width:100%;overflow:hidden;text-overflow:ellipsis;border-style:dashed}'
    + CP4 + ' .nx-sec .nx-det' + Z4 + '{order:9}'
    /* 3: a locked card spreads over its whole width — order + status at the start, time + late badge at the end */
    + BL4 + ' .dlv-job-main' + Z4 + '{flex-wrap:nowrap!important;gap:10px!important;width:100%;overflow:hidden}'
    + BL4 + ' .dlv-job-top,' + BL4 + ' .dlv-job-meta' + Z4 + '{display:contents!important}'
    + BL4 + ' .dlv-job-top::before' + Z4 + '{order:1;flex:none}'
    + BL4 + ' .dlv-job-meta>span' + Z4 + '{order:2;flex:none}'
    + BL4 + ' .dlv-job-top .dlv-st.nx-lst' + Z4 + '{order:3;flex:none}'
    + BL4 + ' .nx-bt' + Z4 + '{order:4;flex:none;margin-inline-start:auto;font:600 14px Cairo,sans-serif;color:#4a5866;white-space:nowrap}'
    + BL4 + ' .dlv-job-top .dlv-st.late' + Z4 + '{order:5;flex:none}'
    + V4 + '.nx-dlv-blind #nxDlvLoc' + Z4 + '{grid-template-columns:repeat(auto-fit,minmax(360px,1fr))!important}'
    /* 7: «latest orders» — a compact plain list, not more cards */
    + '#nxDlvRecent' + Z4 + '{display:block;margin-top:12px;padding:10px 4px 0;border:0;border-top:2px solid #c9d1da;border-radius:0;background:transparent}'
    + '#nxDlvRecent .nx-rc-h' + Z4 + '{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 12px;margin-bottom:4px}#nxDlvRecent .nx-rc-h b' + Z4 + '{font:800 15px Cairo,sans-serif;color:#1b2430}#nxDlvRecent .nx-rc-h span' + Z4 + '{font:600 14px Cairo,sans-serif;color:#3a4654}'
    + '#nxDlvRecent .nx-rc' + Z4 + '{display:flex;flex-direction:column;gap:0}'
    + '#nxDlvRecent .nx-rc-r' + Z4 + '{display:grid;grid-template-columns:150px 130px 1fr;align-items:center;justify-items:start;width:100%;min-height:44px;padding:0 6px;border:0;border-bottom:1px solid #e1e6ec;border-radius:0;background:transparent;font:600 14.5px Cairo,sans-serif;color:#1f2a36;text-align:start;cursor:pointer}'
    + '#nxDlvRecent .nx-rc-r:last-child' + Z4 + '{border-bottom:0}'
    /* 5: explanatory text is never below 14px; the elapsed line never leaves a lone «د» on its own line */
    + V4 + ' .nx-tl li' + Z4 + ',' + V4 + ' .nx-tl li *' + Z4 + ',' + V4 + ' .nx-el' + Z4 + ',' + V4 + ' .nx-cxp' + Z4 + ',' + V4 + ' .nx-cxp *' + Z4 + ',' + V4 + ' .nx-cxd' + Z4 + ',' + V4 + ' .nx-cxd *' + Z4 + ',' + V4 + ' .nx-lb' + Z4 + ',' + V4 + ' .dlv-f small' + Z4 + ',' + V4 + ' .dlv-f .nx-fc' + Z4 + '{font-size:14px!important}'
    + V4 + ' .nx-ex .nx-ext' + Z4 + ',' + V4 + ' .nx-ex .nx-ext span' + Z4 + ',' + V4 + ' .nx-ex .nx-ext small' + Z4 + ',' + V4 + ' .nx-ex .nx-exr' + Z4 + ',' + V4 + ' .nx-ex .nx-exr span' + Z4 + '{font-size:14px!important}'
    + V4 + ' .dlv-filters .dlv-f' + Z4 + '{min-height:60px}' + V4 + ' .dlv-filters .dlv-f small.nx-fc' + Z4 + '{grid-column:1/-1!important;grid-row:2!important;white-space:nowrap;font-size:14px!important}' + V4 + ' .dlv-filters .dlv-f>span:first-child' + Z4 + '{grid-row:1;grid-column:1}' + V4 + ' .dlv-filters .dlv-f>em' + Z4 + '{grid-row:1;grid-column:2;align-self:center}'
    + 'html body #nxDock .nx-el' + Z4 + ',html body #nxDock p.m' + Z4 + ',html body #nxDock .nx-lb' + Z4 + ',html body #nxDock .nx-cxp *' + Z4 + ',html body #nxDock .nx-cxd *' + Z4 + ',html body #nxDock small' + Z4 + ',html body #nxDock h5' + Z4 + ',html body #nxDock .nx-tl li *' + Z4 + '{font-size:14px!important}'
    + V4 + ' .nx-el' + Z4 + '{text-wrap:balance;color:#33404c}' + V4 + ' .nx-el.bad' + Z4 + '{color:#9a1c1c}'
    + V4 + ' .dlv-main>.dlv-head' + Z4 + '{box-shadow:0 -12px 0 #f2f2f7}'
    + CP4 + ' .nx-sec' + Z4 + '{flex-wrap:nowrap}' + CP4 + ' .nx-sec .nx-adr-w' + Z4 + '{flex:1 1 0;min-width:64px;max-width:none}'
    + CP4 + ' .nx-sec .dlv-btn,' + CP4 + ' .nx-sec>a' + Z4 + '{flex:none}'
    + '@media (max-width:1499px){' + V4 + ' #nxDlvInfo .nx-in-t' + Z4 + '{display:none}' + V4 + ' #nxDlvSes .nx-se-t>span:first-child' + Z4 + '{display:none}' + V4 + ' #nxDlvSes .nx-se-t' + Z4 + '::before{content:"اعتماد: "}}'
    + '@media (min-width:1101px) and (max-width:1499px){' + CP4 + '[data-st=preparing],' + CP4 + '[data-st=waiting],' + CP4 + '[data-st=out]' + Z4 + '{min-height:170px}}';
  /* ===== R185 (fan-boy 8.7): the status strip under the search is ONE fixed-height row locked or open (cards never jump), the search is the hero, calm rail frames, an always-there undo slot, a late badge that is never cut ===== */
  CSSX +=
    /* 1: header = title + the hero search only; «افتح تطبيق الطيار» moves into «تفاصيل» */
    V4 + ' .dlv-head .dlv-hint' + Z4 + '{display:none!important}'
    + 'html body #nxDlvBar' + Z4 + '{height:92px!important;min-height:92px!important;max-height:92px!important;padding-top:10px;padding-bottom:10px}'
    + 'html body #nxDlvSearch' + Z4 + '{flex:1 1 0!important;min-width:300px;max-width:860px}'
    + 'html body #nxDlvSay' + Z4 + '{flex:0 1 300px;min-width:210px}@media (min-width:1600px){html body #nxDlvSay' + Z4 + '{flex-basis:380px}}'
    + 'html body #nxDlvSearch input#nxDlvQ' + Z4 + '{height:64px!important;min-height:64px!important;font:700 19px Cairo,sans-serif!important;border:2.5px solid #3f5063!important;border-radius:16px!important;padding:0 18px!important;box-shadow:0 4px 14px rgba(20,40,60,.14)}'
    + 'html body #nxDlvSearch .nx-sq-l' + Z4 + '{font:800 18px Cairo,sans-serif}'
    + 'html body #nxDlvSearch .nx-sq-x' + Z4 + '{height:64px;width:64px;min-width:64px}'
    /* 2: the strip (approval session · lock note · sync warning · details) has ONE height in both states */
    + V4 + ' #nxDlvHs' + Z4 + '{position:relative;display:flex!important;flex:none;flex-wrap:nowrap;align-items:center;gap:12px;box-sizing:border-box;width:100%;height:72px;min-height:72px;max-height:72px;margin:0 0 8px;justify-content:flex-start!important}'
    + V4 + ' #nxDlvHs>#nxDlvLockNote' + Z4 + '{order:0;flex:1 1 0;min-width:0;margin:0!important;box-sizing:border-box;min-height:64px;max-height:72px;overflow:hidden;font-size:14px;line-height:1.45}'
    + V4 + ' #nxDlvSes' + Z4 + '{order:1;flex:none;margin-inline-start:0!important}'
    + V4 + ' #nxDlvSrv' + Z4 + '{order:2;flex:0 1 300px;min-width:210px;margin-inline-start:auto;font:700 15px/1.4 Cairo,sans-serif;color:#5a2b00}'
    + V4 + ' #nxDlvSrv .nx-sv-w' + Z4 + '{flex-wrap:wrap;gap:0 8px}'
    + V4 + ' #nxDlvSrv .nx-sv-n' + Z4 + '{white-space:normal;overflow:visible;text-overflow:clip;font:700 15px/1.4 Cairo,sans-serif;color:#5a2b00}'
    + V4 + ' #nxDlvInfo' + Z4 + '{order:3;flex:none}'
    + V4 + ' #nxDlvSrv:empty+#nxDlvInfo' + Z4 + '{margin-inline-start:auto}'
    + V4 + ' #nxDlvInfoD' + Z4 + '{right:auto;left:0;top:calc(100% - 4px)}'
    + V4 + ' #nxDlvInfoD a.nx-in-a' + Z4 + '{display:inline-flex;align-items:center;min-height:48px;padding:0 16px;border:1px solid #b8c2cd;border-radius:12px;color:#0a4467;font:700 15px Cairo,sans-serif;text-decoration:none}'
    /* 3: the two rail frames say what they are while the details are locked (no amounts) */
    + V4 + '.nx-dlv-blind .dlv-rail' + Z4 + '::after{content:none!important}'
    + V4 + ' .dlv-rail>.nx-skel' + Z4 + '{position:absolute;left:16px;right:16px;box-sizing:border-box;display:flex!important;flex-direction:column;align-items:center;justify-content:center;gap:4px;padding:10px 14px;text-align:center;border:1px dashed #bcc7d3;border-radius:14px;background:#fbfcfd;pointer-events:none}'
    + V4 + ' .dlv-rail>.nx-sk1' + Z4 + '{top:20px;height:144px}' + V4 + ' .dlv-rail>.nx-sk2' + Z4 + '{top:172px;height:144px}'
    + V4 + ' .nx-skel b' + Z4 + '{font:700 14.5px Cairo,sans-serif;color:#33404c}' + V4 + ' .nx-skel span' + Z4 + '{font:600 14px Cairo,sans-serif;color:#566270}'
    /* 3: locked list — 2 columns up to 1599px, 3 columns above; a row is 50px; the late badge is never cut */
    + V4 + '.nx-dlv-blind #nxDlvLoc' + Z4 + ',' + V4 + '.nx-dlv-blind .dlv-list' + Z4 + '{grid-template-columns:repeat(2,minmax(0,1fr))!important;gap:8px 10px!important}'
    + '@media (min-width:1600px){' + V4 + '.nx-dlv-blind #nxDlvLoc' + Z4 + ',' + V4 + '.nx-dlv-blind .dlv-list' + Z4 + '{grid-template-columns:repeat(3,minmax(0,1fr))!important}}'
    + BL4 + Z4 + '{min-height:50px!important}'
    + BL4 + ' .dlv-st' + Z4 + '{flex:none;min-width:max-content;white-space:nowrap}'
    + BL4 + ' .dlv-job-top .dlv-st.late' + Z4 + '{background:#ffe8b0;color:#5a3200;font-weight:800;border:1px solid #d9a441}'
    /* 6/7: one-line item list on the open cards (the full list is in «التفاصيل»), so a credit card is never taller because of a wrapped item list */
    + CP4 + ' .dlv-job-items' + Z4 + '{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;flex:0 0 100%;max-width:100%}' + CP4 + ' .nx-cx' + Z4 + '{flex:0 0 100%}'
    + '@media (min-width:1500px){' + ['preparing', 'waiting', 'out'].map(function (k) { return CP4 + '[data-st=' + k + ']' + Z4; }).join(',') + '{min-height:112px!important}}'
    + '@media (min-width:1101px) and (max-width:1499px){' + ['preparing', 'waiting', 'out'].map(function (k) { return CP4 + '[data-st=' + k + ']' + Z4; }).join(',') + '{min-height:120px!important}}'
    /* 8: the quiet row has fixed columns (call | WhatsApp | address | details) so every card lines up; targets 48px */
    + CP4 + ' .nx-sec' + Z4 + '{display:grid!important;grid-template-columns:88px 88px minmax(0,1fr) 88px;gap:10px;align-items:center;margin-top:10px;flex-wrap:nowrap}'
    + CP4 + Z4 + '[hidden],' + BL4 + Z4 + '[hidden]{display:none!important}' + BL4 + '[data-nx-sp]{grid-column:span var(--nx-sp,1)!important}'
    + CP4 + ' .nx-sec>:nth-last-child(1)' + Z4 + '{grid-column:4}' + CP4 + ' .nx-sec>:nth-last-child(2)' + Z4 + '{grid-column:3}' + CP4 + ' .nx-sec>:nth-last-child(3)' + Z4 + '{grid-column:2}' + CP4 + ' .nx-sec>:nth-last-child(4)' + Z4 + '{grid-column:1}'
    + CP4 + ' .nx-sec' + Z4 + '{flex:0 0 100%;width:100%;max-width:100%;box-sizing:border-box}' + CP4 + ' .nx-sec>*' + Z4 + '{min-width:0;width:100%;max-width:none;margin:0}'
    + CP4 + ' .nx-sec>a' + Z4 + ',' + CP4 + ' .nx-sec>.nx-call' + Z4 + '{grid-column:1}' + CP4 + ' .nx-sec>.nx-wa' + Z4 + '{grid-column:2}' + CP4 + ' .nx-sec>.nx-adr-w' + Z4 + '{grid-column:3}' + CP4 + ' .nx-sec>.nx-det' + Z4 + '{grid-column:4}'
    + CP4 + ' .nx-sec .dlv-btn,' + CP4 + ' .nx-sec>a,' + CP4 + ' .nx-sec .nx-adr' + Z4 + '{height:48px!important;min-height:48px!important;padding:0 8px}'
    + '@media (min-width:1600px){' + CP4 + ' .nx-sec' + Z4 + '{grid-template-columns:104px 104px minmax(0,1fr) 104px}}'
    /* 5: the undo slot is always there — a calm disabled button when there is nothing to undo */
    + 'html body #nxDlvBar .nx-sy-0' + Z4 + '{display:inline-flex;align-items:center;gap:8px;height:48px;min-height:48px;box-sizing:border-box;padding:0 16px;border:1.5px dashed #c3ccd6;border-radius:12px;background:transparent;color:#566270;font:600 14.5px Cairo,sans-serif;white-space:nowrap;cursor:default;opacity:1}'
    + 'html body #nxDlvBar .nx-sy-0 small' + Z4 + '{font-size:14px;color:#566270}';
  function skelPaint(v, bl) {
    var rail = v.querySelector('.dlv-rail'); if (!rail) return; var have = [].slice.call(rail.querySelectorAll(':scope > .nx-skel'));
    if (!bl) { have.forEach(function (n) { n.remove(); }); return; }
    var cn = function (k) { var e = v.querySelector('.dlv-f[data-dlv-filter="' + k + '"] em'); return e ? String(e.textContent).trim() : '0'; };
    var old0 = 0, ag = null; try { var rm = refMap(); Object.keys(rm).forEach(function (k) { var f = rm[k]; if (f.st === 'delivered' || f.st === 'cancelled' || f.st === 'returned' || f.st === 'failed' || !f.at) return; if (!old0 || f.at < old0) old0 = f.at; }); } catch (e0) { old0 = 0; }
    if (old0) ag = ageTxt((Date.now() - old0) / 60000);
    var row = function (a, b) { return '<p><span>' + E(a) + '</span><b>' + E(b) + '</b></p>'; };
    var h1 = '<h4>' + E(T('طلبات مفتوحة', 'Open orders')) + '</h4><strong class="nx-sk-n">' + E(cn('open')) + '</strong><p class="nx-sk-s">' + E(T('منهم متأخر ' + cn('late'), 'Late: ' + cn('late'))) + '</p>';
    var h2 = '<h4>' + E(T('الأعداد العامة', 'Public counts')) + '</h4>' + row(T('بيتجهز', 'Preparing'), cn('preparing')) + row(T('جاهز', 'Ready'), cn('ready')) + row(T('مع الطيار', 'With the driver'), cn('out')) + (ag ? row(T('أقدم طلب', 'Oldest'), ag) : '');
    var want = [['nx-sk1', h1], ['nx-sk2', h2]];
    if (have.length === 2 && have[0].parentNode === rail) { want.forEach(function (x, i) { if (have[i].__h !== x[1]) { have[i].__h = x[1]; have[i].innerHTML = x[1]; } }); return; }
    have.forEach(function (n) { n.remove(); });
    want.forEach(function (x) { var n = d.createElement('section'); n.className = 'nx-skel ' + x[0]; n.setAttribute('aria-label', x[0] === 'nx-sk1' ? T('طلبات مفتوحة', 'Open orders') : T('الأعداد العامة', 'Public counts')); n.__h = x[1]; n.innerHTML = x[1]; rail.appendChild(n); });
  }
  PASSES.push(DLVP[DLVP.length] = function () { try { var v = $('novaDlvView'); if (!v || v.hidden) return; skelPaint(v, K() ? K().blind('drv') : true); [].forEach.call(v.querySelectorAll('.dlv-main .dlv-job .dlv-job-items'), function (it) { var t = it.textContent.trim(); if (it.getAttribute('title') !== t) it.setAttribute('title', t); }); } catch (e) { /* decoration never breaks the page */ } });
  /* ===== R186 (fan-boy 8.5): the status strip never overlaps, calm hugging rail frames, locked cards that carry one useful fact and fill the screen, ≤128px open cards, a late badge that says HOW late, one fixed-width button column, details as a bottom sheet ===== */
  CSSX +=
    /* head + hero search: title small and calm, the search takes the whole bar */
    V4 + ' .dlv-main>.dlv-head' + Z4 + '{min-height:0!important;height:34px!important;margin:-4px 0 0!important;padding:0 2px!important;align-items:center}'
    + V4 + ' .dlv-head h2' + Z4 + '{font:800 21px/1.2 Cairo,sans-serif!important;color:#3a4654}'
    + 'html body #nxDlvBar' + Z4 + '{height:68px!important;min-height:68px!important;max-height:68px!important;padding-top:4px;padding-bottom:4px;gap:12px}'
    + 'html body #nxDlvSearch' + Z4 + '{flex:1 1 0!important;max-width:none!important;min-width:300px}'
    + 'html body #nxDlvSearch input#nxDlvQ' + Z4 + '{height:58px!important;min-height:58px!important;font:700 20px Cairo,sans-serif!important}'
    + 'html body #nxDlvSearch .nx-sq-x' + Z4 + '{height:58px;width:58px;min-width:58px}'
    + 'html body #nxDlvSay' + Z4 + '{flex:0 1 auto;min-width:0;max-width:46%}'
    + 'html body #nxDlvBar .nx-sy-0' + Z4 + '{display:inline-flex;align-items:center;gap:8px;height:48px;min-height:48px;box-sizing:border-box;padding:0 14px;border:0;border-radius:12px;background:transparent;color:#566270;font:600 15px Cairo,sans-serif;white-space:nowrap}'
    + 'html body #nxDlvBar .nx-sy-0 .nx-sy-i,html body #nxDlvBar .nx-sy-q .nx-sy-i' + Z4 + '{display:inline-block;flex:none;min-width:1.2em;margin-inline-end:2px;text-align:center}'
    + 'html body #nxDlvBar .nx-sy-q kbd' + Z4 + '{display:none}'
    + 'html body #nxDlvBar .nx-sy-q small:nth-of-type(2)' + Z4 + '{display:none}'
    /* the strip: ONE row, three groups that never overlap — [note / session] … [sync warning + retry] [details] */
    + V4 + ' #nxDlvHs' + Z4 + '{height:56px;min-height:56px;max-height:56px;gap:14px;margin:4px 0 6px}'
    + V4 + ' #nxDlvHs>#nxDlvLockNote' + Z4 + '{min-height:52px;max-height:56px;padding:4px 12px}'
    + V4 + ' #nxDlvLockNote>span' + Z4 + '{font-size:14px;line-height:1.35;min-width:0}'
    + V4 + ' #nxDlvLockNote:has(#nxDlvNoRes)>span:not(#nxDlvNoRes)' + Z4 + '{display:none}'
    + V4 + ' #nxDlvLockNote #nxDlvNoRes' + Z4 + '{display:block;flex:1 1 0;min-width:0;margin:0;padding:0;border:0;background:transparent;text-align:start;font:600 14px/1.35 Cairo,sans-serif;color:#5a2b00}'
    + V4 + ' #nxDlvLockNote #nxDlvNoRes b' + Z4 + '{font-weight:800;margin-inline-end:6px}'
    + V4 + ' #nxDlvSrv' + Z4 + '{order:2;display:flex;align-items:center;gap:12px;flex:0 1 auto;min-width:0;max-width:44%;margin-inline-start:auto}'
    + V4 + ' #nxDlvSrv .nx-sv-w' + Z4 + '{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;flex-wrap:nowrap;gap:0}'
    + V4 + ' #nxDlvSrv .nx-sv-n' + Z4 + '{font:700 15px/1.35 Cairo,sans-serif;color:#5a2b00;white-space:normal}'
    + V4 + ' #nxDlvSrv .nx-sv-t:not(.nx-sv-p)' + Z4 + '{display:block;font:800 14.5px/1.35 Cairo,sans-serif;color:#8a1c1c;white-space:nowrap}'
    + V4 + ' #nxDlvSrv>.dlv-btn' + Z4 + '{flex:none;height:48px;min-height:48px;padding:0 16px;white-space:nowrap}'
    + V4 + ' #nxDlvInfo' + Z4 + '{order:3;flex:none;margin-inline-start:0;gap:8px}'
    + V4 + ' #nxDlvInfo .nx-in-t' + Z4 + '{white-space:nowrap}'
    /* details = a bottom sheet: never over the search nor the first card */
    + V4 + ' #nxDlvInfoD' + Z4 + '{display:none}'
    + V4 + ' #nxDlvInfoD:not([hidden])' + Z4 + '{display:grid!important;position:fixed;z-index:40;left:var(--nx-sh-l,16px);width:var(--nx-sh-w,900px);bottom:var(--nx-sh-b,64px);right:auto;top:auto;max-height:230px;overflow:auto;box-sizing:border-box;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:6px 28px;padding:14px 18px 12px;background:#fff;border:1px solid #b8c2cd;border-radius:14px;box-shadow:0 10px 36px rgba(20,40,60,.28);font:600 15px/1.45 Cairo,sans-serif;color:#1b2430}'
    + V4 + ' #nxDlvInfoD .nx-ib' + Z4 + '{min-width:0}' + V4 + ' #nxDlvInfoD .nx-ib b' + Z4 + '{display:block;font:800 15px Cairo,sans-serif;margin-bottom:2px}' + V4 + ' #nxDlvInfoD .nx-ib p' + Z4 + '{margin:0 0 2px;font-size:15px}'
    + V4 + ' #nxDlvInfoD .nx-ia' + Z4 + '{grid-column:1/-1;display:flex;flex-wrap:wrap;gap:8px;align-items:center}'
    + V4 + ' #nxDlvInfoD .nx-ia .dlv-btn,' + V4 + ' #nxDlvInfoD .nx-ia a' + Z4 + '{display:inline-flex;align-items:center;min-height:44px;padding:0 16px;font:700 15px Cairo,sans-serif;border:1px solid #b8c2cd;border-radius:12px;background:#fff;color:#0a4467;text-decoration:none}'
    + V4 + ' #nxDlvInfoD .nx-ix' + Z4 + '{margin-inline-start:auto}'
    /* zero-count status tabs are folded away (they live in «تفاصيل») */
    + V4 + ' .dlv-filters .dlv-f[data-nx-z]' + Z4 + ',' + V4 + ' .dlv-filters .dlv-f[data-nx-fold]' + Z4 + '{display:none!important}'
    /* 2: the rail frames hug their text (a title + one line) */
    + V4 + ' .dlv-rail>.nx-sk1' + Z4 + '{top:20px;height:72px;padding:8px 12px}' + V4 + ' .dlv-rail>.nx-sk2' + Z4 + '{top:100px;height:72px;padding:8px 12px}'
    /* 7+2: a locked card — order number and time are the two clearest things, one useful public fact in the middle */
    + BL4 + '::before,' + V4 + '.nx-dlv-blind .dlv-main .dlv-job' + Z4 + ' .dlv-job-top' + Z4 + '::before{content:none!important;display:none!important}'
    + BL4 + Z4 + '{display:flex!important;flex-direction:column;justify-content:center;height:var(--nx-h,104px)!important;min-height:var(--nx-h,104px)!important;padding:10px 16px!important;box-sizing:border-box;overflow:hidden}'
    + BL4 + ' .dlv-job-main' + Z4 + '{display:grid!important;grid-template-columns:max-content max-content max-content minmax(0,1fr) max-content;grid-template-areas:"no st lt . time" "mid mid mid mid age";align-items:center;column-gap:10px!important;row-gap:8px;width:100%;flex-wrap:nowrap}'
    + BL4 + ' .dlv-job-meta>span:first-child' + Z4 + '{grid-area:no;order:0;font:800 20px/1.2 Cairo,sans-serif;color:#1b2430;display:inline!important}'
    + BL4 + ' .dlv-job-top .dlv-st.nx-lst' + Z4 + '{grid-area:st;order:0}'
    + BL4 + ' .dlv-job-top .dlv-st.late' + Z4 + '{grid-area:lt;order:0;max-width:none;overflow:visible}'
    + BL4 + ' .nx-bt' + Z4 + '{grid-area:time;order:0;margin:0;font:800 17px/1.2 Cairo,sans-serif;color:#1b2430}'
    + BL4 + ' .nx-mid' + Z4 + '{grid-area:mid;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:600 15px/1.3 Cairo,sans-serif;color:#33404c}'
    + BL4 + ' .nx-ag' + Z4 + '{grid-area:age;font:700 15px/1.3 Cairo,sans-serif;color:#33404c;white-space:nowrap}'
    + BL4 + ' .nx-why' + Z4 + '{display:none!important}'
    + V4 + '.nx-dlv-blind #nxDlvLoc' + Z4 + ',' + V4 + '.nx-dlv-blind .dlv-list' + Z4 + '{grid-template-columns:repeat(var(--nx-c,2),minmax(0,1fr))!important}'
    /* 9: the late badge says how late; calm for every late order, the strongest look only on the oldest */
    + V4 + ' .dlv-job .dlv-st.late:not([data-nx-ret])' + Z4 + '{background:#fff4d6!important;color:#6a4300!important;border:1px solid #e3c27c!important;font-weight:700!important;white-space:nowrap;flex:none;max-width:none}'
    + V4 + ' .dlv-job .dlv-st.late.nx-lt-top:not([data-nx-ret])' + Z4 + '{background:#a61b1b!important;color:#fff!important;border:1px solid #7f1212!important;font-weight:800!important}'
    /* 5: an open card ≤128px — one row for the name line, one for items + points / debt, one for the 48px buttons */
    + CP4 + Z4 + '{display:grid!important;grid-template-rows:auto auto!important;grid-template-areas:"main eq money" "main ltl acts"!important;height:auto!important;padding:4px 12px!important;column-gap:14px!important;row-gap:0!important;align-items:center!important}'
    + CP4 + ' .dlv-job-main' + Z4 + '{display:flex!important;flex-wrap:wrap;align-content:center;align-items:center;gap:0 10px;overflow:visible;min-height:0}'
    + CP4 + ' .nx-br' + Z4 + '{flex:0 0 100%;height:0;margin:0;padding:0;border:0;display:block}'
    + CP4 + ' .dlv-job-items' + Z4 + '{flex:1 1 0!important;min-width:0;max-width:none!important;margin:4px 0 0!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important}'
    + CP4 + ' .nx-cx' + Z4 + '{flex:0 1 auto!important;min-width:0;margin:4px 0 0!important}'
    + CP4 + ' .dlv-job-items,' + CP4 + ' .nx-cx' + Z4 + '{line-height:22px!important;min-height:22px;height:22px}' + CP4 + ' .nx-cx>*' + Z4 + '{line-height:22px}'
    + V4 + ':not(.nx-dlv-blind) #nxDlvLoc' + Z4 + ',' + V4 + ':not(.nx-dlv-blind) .dlv-list' + Z4 + '{row-gap:6px!important;gap:6px!important}'
    + '@media (min-width:1500px){' + CP4 + ' .nx-ltl .nx-tl' + Z4 + '{flex-wrap:nowrap!important;overflow:hidden;max-height:24px;margin:0!important}' + CP4 + ' .nx-ltl .nx-el' + Z4 + '{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden}}'
    + CP4 + ' .nx-sec' + Z4 + '{margin-top:4px!important}' + CP4 + ' .nx-why' + Z4 + '{display:none!important}'
    + CP4 + ' .dlv-job-money' + Z4 + '{display:flex!important;flex-wrap:wrap;align-items:baseline;gap:0 10px;min-height:0;height:auto;padding:0;margin:0}'
    + CP4 + ' .dlv-job-money b' + Z4 + '{font-size:24px;line-height:1.15}'
    + CP4 + ' .nx-eq' + Z4 + '{margin:0}' + CP4 + ' .nx-ltl' + Z4 + '{margin:0}'
    + CP4 + ' .dlv-job-acts' + Z4 + '{margin:0}'
    + '@media (min-width:1500px){' + CP4 + Z4 + '{grid-template-columns:minmax(0,1.15fr) minmax(0,1fr) 340px!important;min-height:112px!important}}'
    + '@media (min-width:1101px) and (max-width:1499px){' + CP4 + Z4 + '{grid-template-columns:minmax(0,1fr) 230px 280px!important;min-height:120px!important;column-gap:12px!important}' + CP4 + ' .dlv-job-acts' + Z4 + '{flex-wrap:nowrap!important}' + CP4 + ' .dlv-job-acts .dlv-sel' + Z4 + '{flex:0 0 112px!important;min-width:0;width:112px!important}' + CP4 + ' .dlv-job-acts .dlv-btn.pri' + Z4 + '{flex:1 1 0!important;min-width:0!important}' + CP4 + ' .nx-ltl .nx-tl' + Z4 + '{display:none}' + CP4 + ' .nx-ltl .nx-el' + Z4 + '{display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;overflow:hidden}' + CP4 + ' .dlv-job-meta' + Z4 + '{flex:1 1 0!important;min-width:0!important;overflow:hidden!important;text-overflow:ellipsis!important;white-space:nowrap!important}' + CP4 + ' .dlv-job-sub' + Z4 + '{flex:0 0 auto!important}' + CP4 + ' .dlv-job-meta' + Z4 + '{display:flex!important;gap:8px;align-items:baseline}' + CP4 + ' .dlv-job-meta>span:first-child' + Z4 + '{flex:0 0 auto!important}' + CP4 + ' .dlv-job-meta>a' + Z4 + '{flex:1 1 0!important;min-width:0!important;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}}'
    /* 10: the quiet row — four fixed-width columns, the address fills its column with an ellipsis (never a width of its own) */
    + CP4 + ' .nx-sec .nx-adr-w' + Z4 + '{display:block;width:100%;min-width:0}'
    + CP4 + ' .nx-sec .nx-adr' + Z4 + '{display:block;width:100%;max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
    /* 6: «latest orders» rows span the whole content width */
    + '#nxDlvRecent .nx-rc-r' + Z4 + '{grid-template-columns:minmax(0,1.1fr) minmax(0,1fr) minmax(0,1fr)}' + '#nxDlvRecent .nx-rc-r time' + Z4 + '{justify-self:end}';

  /* ===== R187 (fan-boy 8.8 → 9): ≤40 visible choices («المزيد»), locked cards that hug their content, a solid rail, a compact details sheet, an opaque sticky header, a one-line time, fixed lateness levels, a balanced header ===== */
  var CQ = CP4 + Z4 + Z4, BQ = BL4 + Z4 + Z4, HQ = V4 + Z4 + Z4;
  CSSX +=
    /* 1: call + WhatsApp stay separate and visible; «المزيد» holds address / details / cancel; the address is plain read-only text (not a control) */
    CQ + ' .nx-sec' + '{display:flex!important;flex-wrap:nowrap!important;align-items:center;gap:10px!important;grid-template-columns:none!important;margin-top:8px!important;position:relative}'
    + CQ + ' .nx-sec>a,' + CQ + ' .nx-sec>.nx-call,' + CQ + ' .nx-sec>.nx-wa' + '{flex:0 0 96px!important;width:96px!important;min-width:96px!important;height:48px!important;min-height:48px!important;grid-column:auto!important}'
    + CQ + ' .nx-sec>.nx-mw' + '{position:relative;flex:0 0 112px!important;width:112px!important;min-width:112px!important;grid-column:auto!important}'
    + CQ + ' .nx-sec .nx-more' + '{width:100%!important;height:48px!important;min-height:48px!important;display:inline-flex;align-items:center;justify-content:center;gap:6px;border:1px solid #9aa7b5!important;background:#fff;color:#1b2430;font:700 15px Cairo,sans-serif!important}'
    + CQ + ' .nx-sec .nx-more[aria-expanded=true]' + '{background:#e8f1f8;border-color:#0b5f86!important;color:#0a4467}'
    + CQ + ' .nx-sec>.nx-at' + '{flex:1 1 0!important;width:auto!important;min-width:0!important;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:600 14px/48px Cairo,sans-serif;color:#566270;padding:0 2px;grid-column:auto!important}'
    + CQ + ' .nx-mm' + '{position:fixed;z-index:60;width:300px;box-sizing:border-box;display:flex;flex-direction:column;gap:8px;padding:10px;background:#fff;border:1px solid #9aa7b5;border-radius:14px;box-shadow:0 12px 36px rgba(20,40,60,.3)}'
    + CQ + ' .nx-mm[hidden]' + '{display:none!important}'
    + CQ + ' .nx-mm>*' + '{width:100%!important;max-width:none!important;min-width:0!important;margin:0!important;grid-column:auto!important;order:0!important}'
    + CQ + ' .nx-mm .dlv-btn,' + CQ + ' .nx-mm .nx-adr' + '{width:100%!important;height:48px!important;min-height:48px!important;justify-content:flex-start;padding:0 14px!important;font:700 15px Cairo,sans-serif!important;text-align:start}'
    + CQ + ' .nx-mm select.dlv-sel' + '{width:100%!important;height:48px!important;min-height:48px!important;flex:none!important;font:700 15px Cairo,sans-serif!important;border:1px solid #9aa7b5;border-radius:12px;background:#fff;padding:0 10px}'
    + CQ + ' .nx-mm .nx-adr-w' + '{display:block!important}'
    + CQ + ' .nx-mm .nx-adr-w:not(:has(.nx-adr))' + '{display:flex!important;align-items:center;min-height:44px;padding:0 6px;font:600 14.5px/1.4 Cairo,sans-serif;color:#33404c}'
    + CQ + ' .nx-mm .dlv-btn[data-nx-mcx],' + CQ + ' .nx-mm .dlv-btn[data-dlv-act=cancel]' + '{color:#9a1c1c!important;border-color:#e0b4b4!important;background:#fff!important}'
    /* 2 (open): the card height follows its content — no empty middle strip; the money / time columns are as tall as the buttons column */
    + '@media (min-width:1101px) and (max-width:1499px){' + CQ + '{grid-template-columns:minmax(0,1fr) 250px 268px!important;min-height:0!important;column-gap:12px!important}}'
    + '@media (min-width:1500px){' + CQ + '{min-height:0!important}}'
    + CQ + ' .dlv-job-main' + '{align-content:center!important;row-gap:0!important}'
    + CQ + ' .dlv-job-acts' + '{display:flex!important;flex-wrap:nowrap!important;align-items:center;gap:8px!important;align-self:center}'
    /* 6: the time reads as ONE line (created · elapsed) + the CURRENT step with its full date and time — never wrapped, never an orphan word */
    + CQ + ' .nx-ltl' + '{display:flex;flex-direction:column;gap:2px;min-width:0;overflow:hidden}'
    + CQ + ' .nx-ltl .nx-el' + '{display:block!important;-webkit-line-clamp:unset!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis;font:600 14px/22px Cairo,sans-serif!important;text-wrap:nowrap}'
    + CQ + ' .nx-ltl .nx-el .nx-elx' + '{display:none!important}'
    + CQ + ' .nx-ltl .nx-tl' + '{display:flex!important;flex-wrap:nowrap!important;overflow:hidden!important;max-height:none!important;height:22px;margin:0!important;padding:0!important;gap:0!important;list-style:none}'
    + CQ + ' .nx-ltl .nx-tl li:not(.cur)' + '{display:none!important}'
    + CQ + ' .nx-ltl .nx-tl li.cur' + '{display:flex!important;flex-wrap:nowrap;gap:6px;align-items:baseline;white-space:nowrap!important;min-width:0;padding:0!important;margin:0!important;border:0!important;background:none!important;font:700 14px/22px Cairo,sans-serif!important;color:#0a4467}'
    + CQ + ' .nx-ltl .nx-tl li.cur *' + '{white-space:nowrap!important;font:inherit!important;display:inline!important;margin:0!important;padding:0!important}'
    + CQ + ' .nx-ltl .nx-tl li.cur b:not(.nx-stu)::after' + '{content:" ·"}'
    + CQ + ' .nx-ltl .nx-tl li.cur i' + '{font-style:normal}'
    /* 7: fixed lateness levels — amber «late» (< 60 min past the 45-minute rule), strong red (>= 60 min past it); data-nx-lv is written by lateAgePaint */
    + V4 + ' .dlv-job .dlv-st.late[data-nx-lv=lo]:not([data-nx-ret])' + Z4 + Z4 + '{background:#fff4d6!important;color:#6a4300!important;border:1px solid #e3c27c!important;font-weight:700!important}'
    + V4 + ' .dlv-job .dlv-st.late[data-nx-lv=hi]:not([data-nx-ret])' + Z4 + Z4 + '{background:#a61b1b!important;color:#fff!important;border:1px solid #7f1212!important;font-weight:800!important}'
    /* 2 (locked): the card hugs its four rows — number · status · late · time / items / driver / age */
    + BQ + '{display:flex!important;flex-direction:column;justify-content:flex-start;height:auto!important;min-height:0!important;padding:10px 16px!important;overflow:visible}'
    + BQ + ' .dlv-job-main' + '{grid-template-areas:"no st lt . time" "mid mid mid mid mid" "drv drv drv drv drv" "age age age age age"!important;row-gap:6px!important;align-items:center}'
    + BQ + ' .nx-mid,' + BQ + ' .nx-drv,' + BQ + ' .nx-ag' + '{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font:600 15px/22px Cairo,sans-serif;color:#33404c}'
    + BQ + ' .nx-mid' + '{grid-area:mid}' + BQ + ' .nx-drv' + '{grid-area:drv}' + BQ + ' .nx-ag' + '{grid-area:age;font-weight:700;color:#3f4b57}'
    + HQ + '.nx-dlv-blind #nxDlvLoc,' + HQ + '.nx-dlv-blind .dlv-list' + '{grid-auto-rows:auto!important;align-content:start}'
    /* 3: the rail frames keep the slot of the money panels (so the tabs never move) and are filled with real public numbers — solid, never dashed or empty */
    + HQ + ' .dlv-rail>.nx-skel' + '{display:flex!important;flex-direction:column;align-items:stretch;justify-content:center;text-align:start;gap:2px;padding:10px 14px;border:1px solid #d5dde6;border-radius:14px;background:#fff;pointer-events:auto;overflow:hidden}'
    + HQ + ' .dlv-rail>.nx-sk1' + '{top:20px;height:144px}' + HQ + ' .dlv-rail>.nx-sk2' + '{top:172px;height:166px}'
    + HQ + ' .nx-skel h4' + '{margin:0 0 2px;font:800 15px Cairo,sans-serif;color:#33404c}'
    + HQ + ' .nx-skel .nx-sk-n' + '{display:block;font:800 38px/1.1 Cairo,sans-serif;color:#0a4467}'
    + HQ + ' .nx-skel .nx-sk-s' + '{margin:0;font:600 14px/1.4 Cairo,sans-serif;color:#566270}'
    + HQ + ' .nx-skel p:not(.nx-sk-s)' + '{display:flex;justify-content:space-between;align-items:baseline;gap:10px;margin:0;padding:0;height:26px;min-height:0;line-height:26px;font:600 14.5px/26px Cairo,sans-serif;color:#33404c;white-space:nowrap}'
    + HQ + ' .nx-skel p:not(.nx-sk-s) b' + '{font:800 15px Cairo,sans-serif;color:#1b2430}'
    + HQ + ' .nx-skel b,' + HQ + ' .nx-skel span' + '{font-size:inherit}'
    /* 4: the details sheet — compact, two balanced columns, a close button in its header */
    + HQ + ' #nxDlvInfoD:not([hidden])' + '{width:min(var(--nx-sh-w,920px),920px);max-height:min(var(--nx-sh-mh,320px),calc(100vh - 96px));overflow:auto;padding:8px 16px 12px;gap:0 28px;grid-template-columns:minmax(0,1fr) minmax(0,1fr);align-items:start}'
    + HQ + ' #nxDlvInfoD .nx-ih+.nx-ib' + '{grid-column:1}' + HQ + ' #nxDlvInfoD .nx-ib+.nx-ib' + '{grid-column:2}'
    + HQ + ' #nxDlvInfoD .nx-ib b' + '{font-size:15px}' + HQ + ' #nxDlvInfoD .nx-ib p' + '{margin:0 0 2px;font:600 14.5px/1.4 Cairo,sans-serif}'
    + HQ + ' #nxDlvInfoD .nx-ih' + '{grid-column:1/-1;display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:48px;border-bottom:1px solid #e1e6ec;margin-bottom:6px}'
    + HQ + ' #nxDlvInfoD .nx-ih b' + '{font:800 16px Cairo,sans-serif;color:#1b2430}'
    + HQ + ' #nxDlvInfoD .nx-ih .nx-ix' + '{margin:0;min-width:96px;min-height:48px;height:48px}'
    + HQ + ' #nxDlvInfoD .nx-ih .nx-ia' + '{grid-column:auto!important;flex:1 1 auto;display:flex;flex-wrap:wrap;gap:8px;justify-content:flex-end;margin:0}'
    /* 5 + 8: one opaque sticky header (title + search) that nothing shows through; the bar sticks right under the title */
    + V4 + ' .dlv-main>.dlv-head' + Z4 + Z4 + '{position:sticky!important;top:0!important;z-index:8!important;background:#f2f2f7!important;}'
    + V4 + ' .dlv-main>.dlv-head' + Z4 + Z4 + '::before{content:"";position:absolute;left:0;right:0;top:-16px;height:16px;background:#f2f2f7;pointer-events:auto}'
    + 'html body #nxDlvBar' + Z4 + Z4 + '{position:sticky!important;top:34px!important;z-index:7!important;background:#f2f2f7!important;box-shadow:0 8px 0 #f2f2f7!important;height:64px!important;min-height:64px!important;max-height:64px!important;justify-content:flex-start;gap:14px;overflow:visible!important}'
    + 'html body #nxDlvBar' + Z4 + Z4 + '::after{content:"";position:absolute;left:0;right:0;top:100%;height:14px;background:#f2f2f7;border-bottom:1px solid #d5dbe3;pointer-events:auto}'
    + 'html body #nxDlvSearch' + Z4 + Z4 + '{flex:0 1 760px!important;max-width:760px!important;min-width:300px}'
    + 'html body #nxDlvSearch input#nxDlvQ' + Z4 + Z4 + '{height:52px!important;min-height:52px!important;font:700 19px Cairo,sans-serif!important}'
    + 'html body #nxDlvSearch .nx-sq-x' + Z4 + Z4 + '{position:absolute;inset-inline-end:4px;top:4px;height:44px;width:44px;min-width:44px;z-index:2}'
    + 'html body #nxDlvSearch input#nxDlvQ' + Z4 + Z4 + Z4 + '{padding-left:150px!important;padding-right:18px!important;text-align:right!important}'
    + 'html body #nxDlvSearch .nx-sq-n' + Z4 + Z4 + '{position:absolute;inset-inline-end:56px;top:50%;transform:translateY(-50%);pointer-events:none;background:#fff;padding:0 6px;border-radius:8px}'
    + 'html body #nxDlvSearch' + Z4 + Z4 + '{position:relative}'
    + 'html body #nxDlvSay' + Z4 + Z4 + '{flex:0 1 auto;margin-inline-start:0;max-width:44%}'
    + 'html body #nxDlvBar .nx-sy-0' + Z4 + Z4 + '{display:inline-flex;align-items:center;justify-content:center;gap:8px;height:48px;min-height:48px;min-width:104px;box-sizing:border-box;padding:0 16px;border:1px solid #c3ccd6;border-radius:12px;background:#fff;color:#566270;font:700 15px Cairo,sans-serif;white-space:nowrap;opacity:1;cursor:default}'
    /* 8: the strip row breathes — wider gaps between the three groups, no overlap */
    + V4 + ' #nxDlvHs' + Z4 + Z4 + '{gap:28px}' + V4 + ' #nxDlvSrv' + Z4 + Z4 + '{gap:20px}' + V4 + ' #nxDlvInfo' + Z4 + Z4 + '{gap:16px;margin-left:24px!important}';
  /* the facts behind a card, by order number: created / reference time, item count, driver (public data only) */
  function refMap() {
    var m = {}, b0 = null; try { b0 = srvBoard(); } catch (e0) { b0 = null; }
    var drvN = {}; ((b0 && b0.drivers) || []).forEach(function (x) { drvN[x.id] = x.name; });
    ldGet().jobs.forEach(function (j) { var s = null; try { s = saleOf(j.invoiceNo); } catch (e1) { s = null; } m[String(j.invoiceNo)] = { at: j.at || 0, done: j.doneAt || 0, ref: j.outAt || j.at || 0, n: s && Array.isArray(s.lines) ? s.lines.length : -1, drv: j.driverName || '', st: j.status }; });
    ((b0 && b0.jobs) || []).forEach(function (j) { var k = String(j.invoiceNo || j.id); if (m[k]) return; m[k] = { at: (j.createdAt || 0) * 1000, done: (j.doneAt || 0) * 1000, ref: ((j.readyAt || j.createdAt) || 0) * 1000, n: Array.isArray(j.items) && j.items.length ? j.items.length : -1, drv: drvN[j.driverId] || '', st: j.status }; });
    return m;
  }
  /* R189 2: preview-only test order sitting inside the AMBER window (45–105 min), plainly labelled as a test; it is re-timed while it waits so the amber level stays visible, and never exists on the real pharmacy link */
  var TSTS = [['LJ-TEST-AMB', 'TEST-AMB', '[اختبار] أمبر أصفر', 65, 50, 98], ['LJ-TEST-RED', 'TEST-RED', '[اختبار] أحمر وسيط', 150, 115, 1300]], tstAt = 0; /* R190 3: TWO labelled preview-only orders — one inside the amber window, one inside the middle-red window (so all three looks are on screen: amber, red, deep red from the old orders) */
  function testOrder() {
    if (!/nova-rx-fb1218/.test(w.location.hostname)) return; var now = Date.now(); if (now - tstAt < 15000) return; tstAt = now;
    var L = ldGet(), ch = false;
    TSTS.forEach(function (ts) {
      var live = false;
      L.jobs.forEach(function (j) { if (String(j.id).indexOf(ts[0]) !== 0 || !/^(waiting|preparing|out)$/.test(j.status)) return; live = true; if (j.customer !== ts[2]) { j.customer = ts[2]; ch = true; } if (j.status === 'waiting') { var a = (now - (j.at || 0)) / 60000; if (a < ts[4] || a > ts[5]) { j.at = now - ts[3] * 60000; j.readyAt = j.at; ch = true; } } });
      if (!live) { L.jobs.push({ id: ts[0] + '-' + now.toString(36), invoiceId: 'inv-' + ts[1].toLowerCase(), invoiceNo: ts[1], customer: ts[2], phone: '01099999999', address: 'اختبار بس', fee: 0, total: 0, collect: 0, pay: [], driverId: '', driverName: '', status: 'waiting', at: now - ts[3] * 60000, readyAt: now - ts[3] * 60000, items: [{ n: '[اختبار] صنف تجريبي', q: 1 }], test: true }); ch = true; }
    });
    if (ch) { ldPut(L); sched(); }
  }

  CSSX +=
    /* R189 1: the details sheet has a visible frame, real padding and an empty margin after its last line */
    HQ + ' #nxDlvInfoD:not([hidden])' + '{border:2px solid #6f8196!important;padding:12px 20px 28px!important;box-shadow:0 0 0 1px #fff,0 14px 40px rgba(20,40,60,.35)!important;scroll-padding-bottom:28px}'
    + HQ + ' #nxDlvInfoD:not([hidden])::after' + '{content:"";grid-column:1/-1;display:block;height:20px}'
    /* R189 2: three looks that read at a glance — amber (45–105 min), red (past 105 min), deep red + warning mark (a day or more); the card carries the same colour on its start edge */
    + V4 + ' .dlv-job .dlv-st.late[data-nx-lv=lo]:not([data-nx-ret])' + Z4 + Z4 + Z4 + '{background:#ffd23f!important;color:#3a2800!important;border:1px solid #a87b00!important;font-weight:800!important}'
    + V4 + ' .dlv-job .dlv-st.late[data-nx-lv=hi]:not([data-nx-ret])' + Z4 + Z4 + Z4 + '{background:#d32f2f!important;color:#fff!important;border:1px solid #9b1c1c!important;font-weight:800!important}'
    + V4 + ' .dlv-job .dlv-st.late[data-nx-lv=xx]:not([data-nx-ret])' + Z4 + Z4 + Z4 + '{background:#5a0909!important;color:#fff!important;border:1px solid #2b0303!important;font-weight:800!important;box-shadow:0 0 0 2px #fff,0 0 0 4px #5a0909!important}'
    + V4 + ' .dlv-job .dlv-st.late[data-nx-lv=xx]:not([data-nx-ret])' + Z4 + Z4 + Z4 + '::before{content:"⚠ "}'
    + CQ + '[data-nx-cl=lo]' + '{background-image:linear-gradient(to left,#ffd23f 0,#ffd23f 7px,transparent 7px)!important}'
    + CQ + '[data-nx-cl=hi]' + '{background-image:linear-gradient(to left,#d32f2f 0,#d32f2f 7px,transparent 7px)!important}'
    + CQ + '[data-nx-cl=xx]' + '{background-image:linear-gradient(to left,#5a0909 0,#5a0909 7px,transparent 7px)!important}'
    + BQ + '[data-nx-cl=lo]' + '{background-image:linear-gradient(to left,#ffd23f 0,#ffd23f 7px,transparent 7px)!important}'
    + BQ + '[data-nx-cl=hi]' + '{background-image:linear-gradient(to left,#d32f2f 0,#d32f2f 7px,transparent 7px)!important}'
    + BQ + '[data-nx-cl=xx]' + '{background-image:linear-gradient(to left,#5a0909 0,#5a0909 7px,transparent 7px)!important}'
    /* R189 3: counter + × are ONE group glued to the start edge of the box */
    + 'html body #nxDlvSearch .nx-sq-n' + Z4 + Z4 + Z4 + '{inset-inline-end:50px!important;min-width:0!important;padding:0 10px!important;height:32px;line-height:32px;background:#eef2f7!important;border:1px solid #cdd6e0;font:700 15px Cairo,sans-serif!important;color:#1b2430!important;text-align:center!important}'
    + 'html body #nxDlvSearch input#nxDlvQ' + Z4 + Z4 + Z4 + Z4 + '{padding-left:128px!important}'
    /* R189 5: the secondary lines (times, items, contact facts, meta) are one step bigger and darker, with the same line boxes */
    + CQ + ' .dlv-job-items' + '{font-size:15px!important;color:#111c28!important}'
    + CQ + ' .nx-ltl .nx-el' + '{font:600 15px/22px Cairo,sans-serif!important}' + CQ + ' .nx-ltl .nx-tl li,' + CQ + ' .nx-ltl .nx-tl li *,' + CQ + ' .nx-tl li.cur,' + CQ + ' .nx-tl li.cur *,' + CQ + ' .nx-ltl .nx-tl li.cur,' + CQ + ' .nx-ltl .nx-tl li.cur *' + '{font-size:15px!important}' + CQ + ' .nx-el,' + CQ + ' .nx-el *,' + CQ + ' .nx-tl li,' + CQ + ' .nx-tl li *' + '{font-size:15px!important}'
    + CQ + ' .nx-el' + '{color:#8a1212!important}'
    + CQ + ' .nx-tl li:not(.cur)' + '{color:#111c28!important}'
    + CQ + ' .nx-cxp,' + CQ + ' .nx-cxp *' + '{font-size:15px!important;color:#2c3846!important}'
    + CQ + ' .dlv-job-meta,' + CQ + ' .dlv-job-meta>span' + '{font-size:15px!important;color:#2c3846!important}'
    + CQ + ' .nx-at' + '{display:flex!important;align-items:center;gap:8px;font-size:15px!important;color:#2c3846!important}' + CQ + ' .nx-at .nx-atd' + '{flex:0 0 auto;font-weight:800;color:#0a4467;white-space:nowrap}' + CQ + ' .nx-at .nx-ata' + '{flex:1 1 0;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
    + BQ + ' .nx-mid,' + BQ + ' .nx-drv,' + BQ + ' .nx-ag,' + BQ + ' .nx-bt' + '{font-size:15px!important;color:#111c28!important}'
    /* R189 6: the list area is a visible work surface (a calm blue-grey) under the white cards, so a single card never floats in a dead white page */
    + V4 + ' .dlv-main' + Z4 + '{background:#e6ebf2 linear-gradient(#f2f2f7,#f2f2f7) 0 0/100% 124px no-repeat local!important;box-shadow:inset 0 1px 0 #cbd4df}'
    + 'html body #nxDlvSearch .nx-sq-n:empty' + Z4 + Z4 + Z4 + Z4 + '{display:none!important}'
    /* R189 7: two seconds of attention on the card in its new place — outline and tint only, nothing moves */
    + CQ + '.nx-hl' + '{outline:4px solid #1a73e8!important;outline-offset:-2px;background-color:#e4efff!important;animation:nxhl 2.2s ease-out forwards}'
    + '@keyframes nxhl{0%,70%{outline-color:#1a73e8;background-color:#e4efff}100%{outline-color:rgba(26,115,232,0);background-color:#fff}}@media (prefers-reduced-motion:reduce){.nx-hl{animation:none!important}}';
  function awTxt(aw) { var b = aw.querySelector('.nx-adr'); return b ? String(b.getAttribute('data-nx-adrv') || T('من غير عنوان', 'No address')).replace(/\s+/g, ' ').trim() : aw.textContent.replace(/\s+/g, ' ').trim(); } /* the address as TEXT, whatever the menu button's label says */
  function noOf(c) { var s = c.querySelector('.dlv-job-meta > span'); var t = s ? String(s.textContent).replace('#', '').trim().split(/\s+/)[0] : ''; return t; }
  function ageTxt(mm) { mm = Math.max(0, Math.round(mm)); if (mm < 60) return mm + T(' د', ' min'); if (mm < 1440) return Math.floor(mm / 60) + T(' س ', ' h ') + (mm % 60) + T(' د', ' min'); return Math.floor(mm / 1440) + T(' يوم ', ' d ') + Math.floor((mm % 1440) / 60) + T(' س', ' h'); }
  /* R187 7: fixed, announced lateness levels (never relative to the other orders): an order is «late» by the existing 45-minute rule (LATE_MIN);
     overdue < LATE_SEV_MIN (60 min past the rule) = calm amber «متأخر»; overdue >= LATE_SEV_MIN = strong red «متأخر جدًا» look (same word + age) */
  var LATE_SEV_MIN = 60;
  var TDP = [['left', '24px'], ['right', 'auto'], ['bottom', '16px'], ['top', 'auto'], ['transform', 'none'], ['width', 'max-content'], ['max-width', (w.innerWidth >= 1500 ? 'min(720px, calc(100vw - 48px))' : '400px')]];
  function toastDock(on) { /* R191 7: while this page is open a toast that is not routed to the status strip (an undo toast, a message behind an approval) sits bottom-left — never over the header, the search or the strip; it is released the moment the page closes */
    var c = $('toastContainer'); if (!c) return; var st = c.style;
    if (!on || $('novaSaleApproval') || d.querySelector('.modal-backdrop.active')) { if (c.__nxD) { TDP.forEach(function (q) { st.removeProperty(q[0]); }); c.__nxD = 0; } return; }
    if (!c.firstElementChild) return; c.__nxD = 1; TDP.forEach(function (q) { if (st.getPropertyValue(q[0]) !== q[1] || st.getPropertyPriority(q[0]) !== 'important') st.setProperty(q[0], q[1], 'important'); });
  }
  function toastPad() { /* R194: the strip under the list shows only while a toast is visible (the status-strip message or a docked toast); the toast floats, nothing is reserved for it otherwise */
    var v = $('novaDlvView'); if (!v) return; var tc = $('toastContainer'), on = !v.hidden && !!(d.querySelector('#nxDlvBar .nx-sy') || (tc && tc.firstElementChild));
    if (v.classList.contains('nx-tp') !== on) v.classList.toggle('nx-tp', on);
  }
  setInterval(toastPad, 250);
  (function toastDockObs() { var c = $('toastContainer'); if (!c) { setTimeout(toastDockObs, 800); return; } new MutationObserver(function () { var v = $('novaDlvView'); toastDock(!!v && !v.hidden); }).observe(c, { childList: true, attributes: true, attributeFilter: ['style'] }); })();
  function custFit(v) { /* R191 1: the custody amount is ALWAYS whole — 24px for a normal amount, smaller step by step (never below 15px) until it fits the box with room on both sides; it is right-aligned under its caption */
    var cb = v.querySelector('.dlv-cust b'); if (!cb) return; var bx = cb.parentNode, tx = cb.textContent, fk = tx + '|' + w.innerWidth; if (cb.__ft === fk) return; /* keyed on the text and the window width only: no layout read on an unchanged pass */
    cb.style.removeProperty('font-size'); var fs = 24, room = bx.clientWidth - 36; cb.style.setProperty('font-size', fs + 'px', 'important');
    while (fs > 15 && cb.scrollWidth > room) { fs -= 1; cb.style.setProperty('font-size', fs + 'px', 'important'); }
    cb.__ft = fk;
  }
  function endMark(v) { /* R190 1: a calm end-of-list line under the last card — «دي كل النتائج — طلب واحد» — so a short list reads as a finished list, never as a broken screen; it sits AFTER the cards, so no card ever moves for it */
    var main = v.querySelector('.dlv-main'), em = $('nxDlvEnd'); if (!main) return; var cards = main.querySelectorAll('.dlv-job:not([hidden])'), n = cards.length, all = main.querySelectorAll('.dlv-job').length;
    if (!n || v.querySelector('.dlv-login')) { if (em) em.remove(); return; }
    var on = !!nrm(SQ), nTx = n === 1 ? T('طلب واحد', 'one order') : T(n + ' طلب', n + ' orders'), k = (on ? 's' : 'a') + n + '|' + all + '|' + SQ, lastC = cards[cards.length - 1], anchor = lastC.closest('#nxDlvLoc,.dlv-list') || lastC.parentNode; /* after the container of the LAST card, whichever list (this device's orders or the server's) comes last */
    if (!em) { em = d.createElement('div'); em.id = 'nxDlvEnd'; em.setAttribute('role', 'note'); }
    if (em.__k !== k) { em.__k = k; em.innerHTML = '<span class="nx-en-l" aria-hidden="true"></span><span class="nx-en-t">' + (on ? T('دي كل النتائج — ' + nTx + ' من ' + all, 'That is every result — ' + nTx + ' of ' + all) : T('آخر القائمة — ' + nTx, 'End of the list — ' + nTx)) + '</span>' + (on ? '<button type="button" class="dlv-btn nx-en-x" data-nx-sqx="1">' + T('امسح البحث', 'Clear search') + '</button>' : '') + '<span class="nx-en-l" aria-hidden="true"></span>'; }
    if (anchor && (em.previousElementSibling !== anchor || em.parentNode !== anchor.parentNode)) anchor.insertAdjacentElement('afterend', em);
  }
  function lateAgePaint(v, bl, rm) {
    [].forEach.call(v.querySelectorAll('.dlv-main .dlv-job'), function (c) {
      var ch = c.querySelector('.dlv-st.late:not([data-nx-ret])'); if (!ch) { if (c.hasAttribute('data-nx-cl')) c.removeAttribute('data-nx-cl'); return; } var f = rm[noOf(c)]; if (!f || !f.ref) return;
      var od = (Date.now() - f.ref) / 60000 - LATE_MIN; if (od < 0) od = 0; var tx = T('متأخر ', 'Late ') + ageTxt(od); if (ch.textContent !== tx) ch.textContent = tx; ch.setAttribute('data-nx-od', String(Math.round(od))); var tt0 = T('عدّى الـ45 دقيقة بـ ' + ageTxt(od) + ' — عمر الطلب ' + ageTxt(od + LATE_MIN), 'Past the 45 minutes by ' + ageTxt(od) + ' — order age ' + ageTxt(od + LATE_MIN)); if (ch.title !== tt0) ch.title = tt0;
      var hi = od >= LATE_SEV_MIN, lv = od + LATE_MIN >= 1440 ? 'xx' : hi ? 'hi' : 'lo'; if (ch.getAttribute('data-nx-lv') !== lv) ch.setAttribute('data-nx-lv', lv); if (c.getAttribute('data-nx-cl') !== lv) c.setAttribute('data-nx-cl', lv); /* R189 2: three looks — amber (45–105 min), red (past 105 min), deep red (a day or more) */ if (ch.classList.contains('nx-lt-top')) ch.classList.remove('nx-lt-top');
    });
  }
  function lockedFactsPaint(v, bl, rm) {
    [].forEach.call(v.querySelectorAll('.dlv-main .dlv-job'), function (c) {
      var main = c.querySelector('.dlv-job-main'), mid = c.querySelector('.nx-mid'), dv = c.querySelector('.nx-drv'), ag = c.querySelector('.nx-ag');
      var clr = function () { [mid, dv, ag].forEach(function (n) { if (n) n.remove(); }); };
      if (!bl || !main) { clr(); return; }
      var f = rm[noOf(c)]; if (!f) { clr(); return; }
      var open = f.st !== 'delivered' && f.st !== 'cancelled' && f.st !== 'returned' && f.st !== 'failed';
      var put = function (cur, cls, tx) { if (!tx) { if (cur) cur.remove(); return null; } if (!cur) { cur = d.createElement('div'); cur.className = cls; main.appendChild(cur); } if (cur.textContent !== tx) cur.textContent = tx; return cur; };
      mid = put(mid, 'nx-mid', f.n > 0 ? T('الأصناف: ' + f.n, 'Items: ' + f.n) : T('الأصناف: غير متاح', 'Items: not available'));
      var dt = ''; if (f.drv && (f.st === 'out' || f.st === 'assigned' || f.st === 'delivered')) dt = T('الطيار: ' + f.drv, 'Driver: ' + f.drv); else if (!f.drv && (f.st === 'waiting' || f.st === 'ready')) dt = T('لسه ما اتحددش طيار', 'No driver yet'); else if (f.st === 'preparing') dt = T('بيتجهز في الصيدلية', 'Being prepared'); else if (f.st === 'cancelled') dt = T('الطلب اتلغى', 'Order cancelled'); else dt = T('الطيار: مش مسجّل', 'Driver: not recorded');
      dv = put(dv, 'nx-drv', dt);
      var at = ''; if (open && f.at) at = T('من ' + ageTxt((Date.now() - f.at) / 60000), 'for ' + ageTxt((Date.now() - f.at) / 60000)); else if (f.st === 'delivered' && f.at && f.done && f.done > f.at) at = T('اتسلّم بعد ' + minsTxt(clockMin(f.at, f.done)), 'Delivered after ' + minsTxt(clockMin(f.at, f.done))); else if (f.st === 'delivered') at = T('اتسلّم', 'Delivered'); else if (f.st === 'cancelled') at = T('اتلغى', 'Cancelled');
      ag = put(ag, 'nx-ag', at);
    });
  }
  function tabsZeroPaint(v) {
    [].forEach.call(v.querySelectorAll('.dlv-filters .dlv-f'), function (f) { var em = f.querySelector('em'), z = !!em && String(em.textContent).trim() === '0' && !f.classList.contains('on'); if (f.hasAttribute('data-nx-z') !== z) { if (z) f.setAttribute('data-nx-z', '1'); else f.removeAttribute('data-nx-z'); }
      var fo = f.getAttribute('data-dlv-filter') === 'today' && !f.classList.contains('on'); if (f.hasAttribute('data-nx-fold') !== fo) { if (fo) f.setAttribute('data-nx-fold', '1'); else f.removeAttribute('data-nx-fold'); } /* R187 1: «اتعمل النهارده» is a secondary filter — it lives in «تفاصيل» (fewer choices on the screen) unless it is the active one */ });
  }
  function lockedGridPaint(v, bl) {
    var loc = $('nxDlvLoc'), lists = [loc, v.querySelector('.dlv-main .dlv-list')].filter(Boolean);
    var clearSp = function () { [].forEach.call(v.querySelectorAll('.dlv-job[data-nx-sp]'), function (c) { c.removeAttribute('data-nx-sp'); c.style.removeProperty('--nx-sp'); }); };
    if (!bl || !loc) { [loc].concat(lists).forEach(function (n) { if (n && n.style.getPropertyValue('--nx-c')) n.style.removeProperty('--nx-c'); }); v.style.removeProperty('--nx-h'); clearSp(); return; }
    var cnt = lists.map(function (l) { return [].filter.call(l.querySelectorAll('.dlv-job'), function (c) { return !c.hidden; }).length; }), n = cnt[0] + (cnt[1] || 0); if (!n) return;
    /* R187 2: cards keep their NATURAL height (content + 10px padding, no stretch → no empty band inside); only the column count is chosen, the one whose rows fill the free height best */
    var mainEl = v.querySelector('.dlv-main'), top0 = loc.getBoundingClientRect().top + (mainEl ? mainEl.scrollTop : 0) + (w.scrollY || 0), avail = (w.innerHeight - 56) - top0 - 8, GAP = 8, NH = 132, cmax = w.innerWidth >= 1600 ? 3 : 2, best = null;
    for (var c = 1; c <= cmax; c++) { var rows = cnt.reduce(function (s0, k) { return s0 + Math.ceil(k / c); }, 0), used = rows * (NH + GAP), fit = used <= avail; var sc = fit ? avail - used : 1e6 + used; if (!best || sc < best.v) best = { c: c, v: sc }; }
    v.style.removeProperty('--nx-h'); lists.forEach(function (l) { l.style.setProperty('--nx-c', String(best.c)); var vs = [].filter.call(l.querySelectorAll('.dlv-job'), function (c) { return !c.hidden; }); [].forEach.call(l.querySelectorAll('.dlv-job[data-nx-sp]'), function (c) { c.removeAttribute('data-nx-sp'); c.style.removeProperty('--nx-sp'); }); var rem = vs.length % best.c; if (rem && vs.length > 1) { var lc = vs[vs.length - 1]; lc.setAttribute('data-nx-sp', '1'); lc.style.setProperty('--nx-sp', String(best.c - rem + 1)); } });
  }
  PASSES.push(DLVP[DLVP.length] = function () { try { var v = $('novaDlvView'), on191 = !!v && !v.hidden; if (d.documentElement.classList.contains('nx-dlv-open') !== on191) d.documentElement.classList.toggle('nx-dlv-open', on191); toastDock(on191); if (!v || v.hidden) return; var bl = K() ? K().blind('drv') : true, rm = refMap(); testOrder(); lateAgePaint(v, bl, rm); endMark(v); custFit(v); lockedFactsPaint(v, bl, rm); tabsZeroPaint(v); lockedGridPaint(v, bl); } catch (e) { /* decoration never breaks the page */ } });
  function sbT() { var p = $('nxDlvSrv'); return p ? p : null; }
  function atMap() { var m = {}, b0 = null; try { b0 = srvBoard(); } catch (e0) { b0 = null; } ldGet().jobs.forEach(function (j) { m[String(j.invoiceNo)] = j.at || 0; }); ((b0 && b0.jobs) || []).forEach(function (j) { var k = String(j.invoiceNo || j.id); if (!m[k]) m[k] = (j.createdAt || 0) * 1000; }); return m; }
  function infoPaint(v, head, bl) {
    var hs = $('nxDlvHs'); if (!hs) return; var sv = $('nxDlvSrv'), inf = $('nxDlvInfo');
    if (!inf) { inf = d.createElement('div'); inf.id = 'nxDlvInfo'; inf.innerHTML = '<span class="nx-in-t"></span><button type="button" class="dlv-btn nx-in-b" data-nx-info="1" aria-expanded="false" aria-controls="nxDlvInfoD"></button><div id="nxDlvInfoD" role="region" hidden></div>'; inf.querySelector('.nx-in-t').textContent = T('مرتبة بالحالة', 'Sorted by status'); inf.querySelector('.nx-in-b').textContent = T('تفاصيل', 'Details'); }
    if (inf.parentNode !== hs || (sv && sv.nextElementSibling !== inf)) hs.insertBefore(inf, sv ? sv.nextSibling : hs.firstChild);
    var p = $('nxDlvInfoD'), b = inf.querySelector('.nx-in-b'); if (!p || !b) return;
    if (p.hidden === SVO) p.hidden = !SVO; if (b.getAttribute('aria-expanded') !== String(SVO)) b.setAttribute('aria-expanded', String(SVO));
    if (SVO) {
      var hl = v.querySelector('.dlv-head .dlv-hint a'), t1 = sv && sv.querySelector('.nx-sv-n'), t2 = sv && sv.querySelector('.nx-sv-p'), r1 = v.querySelector('#nxDlvLoc .nx-or1'), r2 = [].slice.call(v.querySelectorAll('#nxDlvLoc .nx-or2 > span')), zf = [].slice.call(v.querySelectorAll('.dlv-filters .dlv-f[data-nx-z],.dlv-filters .dlv-f[data-nx-fold]'));
      var h = '<div class="nx-ib"><b>' + E(T('الحركات المالية على الجهاز', 'Money movements on this device')) + '</b>' + (t1 ? '<p>' + E(t1.textContent) + '</p>' : '<p>' + E(T('مفيش حركات مستنية مزامنة.', 'Nothing is waiting to sync.')) + '</p>') + (t2 ? '<p>' + E(t2.textContent) + '</p>' : '') + '</div>'
        + '<div class="nx-ib"><b>' + E(T('ترتيب الطلبات', 'Order of the list')) + '</b><p>' + E(r1 ? r1.textContent : T('الترتيب: بيتجهز ← جاهز ← مع الطيار ← اتسلّم ← ملغي', 'Order: preparing → ready → with the driver → delivered → cancelled')) + '</p>' + (r2.length ? '<p>' + E(T('المفتوحة: اللي عليه تحصيل الأول ثم الأحدث · اتسلّم: الأحدث تسليمًا الأول · ملغي: الأحدث الأول', 'Open: money to collect first, then newest · Delivered: latest delivery first · Cancelled: newest first')) + '</p>' : '') + '</div>'
        + '';
      var ia = '<div class="nx-ia">' + (hl ? '<a class="nx-in-a" href="' + E(hl.href) + '" target="_blank" rel="noopener">' + E(hl.textContent.trim()) + '</a>' : '') + zf.map(function (f) { return '<button type="button" class="dlv-btn nx-zf" data-dlv-filter="' + E(f.getAttribute('data-dlv-filter')) + '">' + E(((f.querySelector('span') || {}).textContent || '').trim()) + ' ' + E(((f.querySelector('em') || {}).textContent || '0').trim()) + '</button>'; }).join('') + '</div>';
      h = '<div class="nx-ih"><b>' + E(T('تفاصيل الشاشة', 'Screen details')) + '</b>' + ia + '<button type="button" class="dlv-btn nx-ix" data-nx-info="1" aria-label="' + E(T('إغلاق التفاصيل', 'Close details')) + '">' + E(T('إغلاق', 'Close')) + ' ✕</button></div>' + h;
      var mr = (v.querySelector('.dlv-main') || v).getBoundingClientRect(); p.style.setProperty('--nx-sh-l', Math.round(mr.left + 16) + 'px'); p.style.setProperty('--nx-sh-w', Math.min(920, Math.round(mr.width - 32)) + 'px'); p.style.setProperty('--nx-sh-b', Math.max(24, Math.round(w.innerHeight - mr.bottom + 12)) + 'px'); p.style.setProperty('--nx-sh-mh', Math.max(160, Math.round(mr.height - 36)) + 'px'); /* R188 5: the sheet is anchored to the bottom of the LIST area (never of a taller window) and can never be taller than it */
      if (p.__h !== h) { p.__h = h; p.innerHTML = h; }
    }
  }
  function cardsPaint(v, bl) {
    [].forEach.call(v.querySelectorAll('.dlv-main .dlv-job'), function (c) {
      var main = c.querySelector('.dlv-job-main'), sec = c.querySelector('.nx-sec');
      if (bl) { if (sec) sec.remove(); var br0 = c.querySelector('.nx-br'); if (br0) br0.remove(); return; }
      if (!main || c.hidden) return;
      var itm = main.querySelector('.dlv-job-items'), br = main.querySelector('.nx-br'); if (itm && (!br || br.nextElementSibling !== itm)) { if (br) br.remove(); br = d.createElement('span'); br.className = 'nx-br'; br.setAttribute('aria-hidden', 'true'); main.insertBefore(br, itm); } /* R186 5: the name line is ONE line, items + points / debt the second, the 48px row the third */
      if (!sec) { sec = d.createElement('div'); sec.className = 'nx-sec'; sec.setAttribute('role', 'group'); sec.setAttribute('aria-label', T('اتصال وتفاصيل الطلب', 'Contact and order details')); var cx = main.querySelector('.nx-cx'); if (cx && cx.nextSibling) main.insertBefore(sec, cx.nextSibling); else main.appendChild(sec); }
      [['a.nx-call, .dlv-job-meta > a[href^="tel:"]'], ['.nx-wa']].forEach(function (s) {
        var all = [].slice.call(c.querySelectorAll(s[0])), inS = all.filter(function (n) { return n.parentNode === sec; })[0];
        all.forEach(function (n) { if (n.parentNode === sec) return; if (inS) n.remove(); else { sec.appendChild(n); inS = n; } });
      });
      /* R187 1: the secondary controls (address, details) live behind ONE «المزيد» button; call + WhatsApp stay separate and visible */
      var mw = sec.querySelector(':scope > .nx-mw'), mm = mw ? mw.querySelector('.nx-mm') : null;
      if (!mw) { mw = d.createElement('div'); mw.className = 'nx-mw'; mw.innerHTML = '<button type="button" class="dlv-btn nx-more" aria-haspopup="true" aria-expanded="false" aria-label="' + E(T('المزيد: العنوان والتفاصيل', 'More: address and details')) + '">' + E(T('المزيد', 'More')) + ' <span aria-hidden="true">⋯</span></button><div class="nx-mm" role="group" aria-label="' + E(T('العنوان والتفاصيل', 'Address and details')) + '" hidden></div>'; sec.appendChild(mw); mm = mw.querySelector('.nx-mm'); }
      [['.nx-adr-w'], ['.nx-det'], ['[data-dlv-act=cancel]']].forEach(function (s2) {
        var all = [].slice.call(c.querySelectorAll(s2[0])), inM = all.filter(function (n) { return n.parentNode === mm; })[0];
        all.forEach(function (n) { if (n.parentNode === mm) return; if (inM) n.remove(); else { mm.appendChild(n); inM = n; } });
      });
      var mcn = mm.querySelector('[data-nx-mcx]'), canc = c.hasAttribute('data-nx-lj') && /^(waiting|preparing|out)$/.test(c.getAttribute('data-st') || '') && !mm.querySelector('[data-dlv-act=cancel]');
      if (canc && !mcn) { mcn = d.createElement('button'); mcn.type = 'button'; mcn.className = 'dlv-btn nx-mcx'; mcn.setAttribute('data-nx-mcx', '1'); mcn.textContent = T('إلغاء الطلب (باعتماد)', 'Cancel order (approval)'); mm.appendChild(mcn); } else if (!canc && mcn) mcn.remove();
      var aw = mm.querySelector('.nx-adr-w'), at = sec.querySelector(':scope > .nx-at');
      var dsel0 = c.querySelector('.dlv-job-acts select.dlv-sel[data-nx-lsel],.dlv-job-acts select.dlv-sel[data-dlv-assign]'), lid0 = dsel0 && (dsel0.getAttribute('data-nx-lsel') || ('s:' + dsel0.getAttribute('data-dlv-assign'))); if (lid0 && DRVSEL[lid0] && dsel0.value !== DRVSEL[lid0] && [].some.call(dsel0.options, function (o) { return o.value === DRVSEL[lid0]; })) dsel0.value = DRVSEL[lid0]; /* R188 3: the chosen driver survives the 10-second redraw */
      var dsel = c.querySelector('.dlv-job-acts select.dlv-sel'), dnm = dsel && dsel.value && dsel.selectedOptions && dsel.selectedOptions[0] ? dsel.selectedOptions[0].text.replace(/\s+/g, ' ').trim() : '', atx = (dnm ? T('الطيار: ', 'Driver: ') + dnm + (aw ? ' · ' : '') : '') + (aw ? awTxt(aw) : ''); if (atx) { if (!at) { at = d.createElement('span'); at.className = 'nx-at'; sec.appendChild(at); } var adr9 = aw ? awTxt(aw) : '', ak9 = (dnm || '') + '\u0001' + adr9; if (at.__k !== ak9 || !at.firstChild) { at.__k = ak9; at.textContent = ''; if (dnm) { var sd = d.createElement('span'); sd.className = 'nx-atd'; sd.textContent = T('الطيار: ', 'Driver: ') + dnm; at.appendChild(sd); } if (adr9) { var sa = d.createElement('span'); sa.className = 'nx-ata'; sa.textContent = adr9; at.appendChild(sa); } } if (at.getAttribute('title') !== atx) at.setAttribute('title', atx); } else if (at) at.remove(); /* R189 4: the driver name is its own never-cut span, the address takes what is left */
      var ab9 = aw && aw.querySelector('.nx-adr'); if (ab9) { var lb9 = T('تعديل العنوان', 'Edit address'); if (ab9.textContent !== lb9) ab9.textContent = lb9; } /* R193 5: the menu button says what it does — the address itself is already on the card */
      var sa9 = c.querySelector('.dlv-job-acts select.dlv-sel[data-dlv-assign]'), ac9 = c.querySelector(':scope > .dlv-job-acts'); if (sa9 && ac9 && c.getAttribute('data-st') === 'ready' && !ac9.querySelector('.dlv-btn.pri')) ac9.insertAdjacentHTML('beforeend', '<button type="button" class="dlv-btn pri" data-nx-sout="' + E(sa9.getAttribute('data-dlv-assign')) + '">' + T('طلّع الطلب', 'Send out') + '</button>'); /* R190 5: an order that lives on the delivery server gets the SAME explicit «طلّع الطلب» — its driver list no longer sends it out by itself */
      var mk = noOf(c), mo = !!MMK && MMK === mk, mb = mw.querySelector('.nx-more'); if (mm.hidden === mo) mm.hidden = !mo; if (mo) mmPlace(mb, mm); if (mb.getAttribute('aria-expanded') !== String(mo)) mb.setAttribute('aria-expanded', String(mo));
      if (HLP && HLP.no === mk && c.getAttribute('data-st') !== HLP.st) { HLU = Date.now() + 2200; HLC = mk; HLP = null; hlReveal(c, v); setTimeout(sched, 2300); }
      var hon = !!HLC && HLC === mk && Date.now() < HLU; if (c.classList.contains('nx-hl') !== hon) c.classList.toggle('nx-hl', hon); /* R189 7: two seconds of attention on the card in its NEW place after send-out / undo (outline + tint only, no layout) */
      if (!sec.children.length) sec.remove();
    });
  }
  function timesPaint(v, bl) {
    if (!bl) { [].forEach.call(v.querySelectorAll('.nx-bt'), function (n) { n.remove(); }); return; }
    var am = null;
    [].forEach.call(v.querySelectorAll('.dlv-main .dlv-job'), function (c) {
      var no = c.querySelector('.dlv-job-meta > span'), main = c.querySelector('.dlv-job-main'); if (!no || !main) return;
      if (!am) am = atMap(); var at = am[String(no.textContent).replace('#', '').trim()], t = c.querySelector('.nx-bt');
      if (!at) { if (t) t.remove(); return; }
      var tx = dayTime(at); if (!t) { t = d.createElement('time'); t.className = 'nx-bt'; t.setAttribute('dir', 'ltr'); main.appendChild(t); } if (t.textContent !== tx) t.textContent = tx;
    });
  }
  PASSES.push(DLVP[DLVP.length] = function () {
    try {
      var v = $('novaDlvView'); if (!v || v.hidden) return; var head = v.querySelector('.dlv-main > .dlv-head'); if (!head) return; var bl = K() ? K().blind('drv') : true;
      infoPaint(v, head, bl); cardsPaint(v, bl); timesPaint(v, bl);
      var u1 = !!(d.getElementById('nxDlvSay') && d.getElementById('nxDlvSay').querySelector('[data-nx-u155]')); if (v.classList.contains('nx-u1') !== u1) v.classList.toggle('nx-u1', u1);
    } catch (e) { /* decoration never breaks the page */ }
  });
  d.addEventListener('click', function (e) { var t = e.target && e.target.closest ? e.target : null; if (!t) return; var b = t.closest('[data-nx-info]'); if (b) { e.preventDefault(); SVO = !SVO; sched(); return; } if (SVO && t.closest('.nx-zf')) { SVO = false; sched(); return; } if (SVO && !t.closest('#nxDlvInfoD')) { SVO = false; sched(); var ib0 = d.querySelector('[data-nx-info]'); if (ib0 && !t.closest('input,textarea,select,button,a[href]')) ib0.focus({ preventScroll: true }); } });
  /* R187 1: the «المزيد» menu of an open card (address + details) — one open at a time, closes on outside press / Esc / choosing an item, focus goes back to its button */
  var RL1 = ['.nx-ex', '.nx-ex *', 'small', '.dlv-kpi small', '.dlv-f small', '.dlv-f .nx-fc', '.dlv-drv-meta', '.dlv-drv-meta *', '.dlv-drv .nx-unsynced', '.dlv-pill', '.nx-dedit', '.dlv-link'].map(function (x) { return HQ + ' .dlv-rail ' + x; }).join(',');
  CSSX +=
    /* R190 1: the end-of-list line under the last card */
    '#nxDlvEnd' + Z4 + '{display:flex;align-items:center;justify-content:center;gap:16px;margin:18px 8px 24px;min-height:48px;color:#3a4654;font:700 16px Cairo,sans-serif}'
    + '#nxDlvEnd .nx-en-l' + Z4 + '{flex:1 1 0;height:0;max-width:340px;border-top:2px dashed #9fb0c2}'
    + '#nxDlvEnd .nx-en-t' + Z4 + '{flex:none;white-space:nowrap}'
    + '#nxDlvEnd .nx-en-x' + Z4 + '{flex:none;height:44px;min-height:44px;padding:0 18px;border:1.5px solid #8f9cab;border-radius:12px;background:#fff;color:#1b2430;font:700 15px Cairo,sans-serif}'
    /* R190 3: what «late» means and what each colour means, in the late list itself */
    + 'html body #nxDlvLoc .nx-ld-h .nx-lg' + Z4 + '{display:flex;flex-wrap:wrap;align-items:center;gap:8px 10px;margin-top:8px;font:600 14.5px Cairo,sans-serif;color:#1b2430}'
    + 'html body #nxDlvLoc .nx-ld-h .nx-lg b' + Z4 + '{font:700 14.5px Cairo,sans-serif;color:#1b2430}'
    + 'html body #nxDlvLoc .nx-ld-h .nx-lg i' + Z4 + '{font-style:normal;font-weight:800;padding:2px 12px;border-radius:999px;border:1px solid}'
    + 'html body #nxDlvLoc .nx-ld-h .nx-lgk' + Z4 + '{display:inline-flex;align-items:center;gap:8px;margin-inline-start:16px;vertical-align:middle;font:600 14px Cairo,sans-serif;color:#1b2430}'
    + 'html body #nxDlvLoc .nx-ld-h .nx-lgk b' + Z4 + '{font:700 14px Cairo,sans-serif;color:#33404c}'
    + 'html body #nxDlvLoc .nx-ld-h .nx-lgk i' + Z4 + '{font-style:normal;font-weight:800;font-size:13.5px;padding:1px 10px;border-radius:999px;border:1px solid}'
    + 'html body #nxDlvLoc .nx-ld-h .nx-lg1' + Z4 + '{background:#ffd23f;color:#3a2800;border-color:#a87b00}'
    + 'html body #nxDlvLoc .nx-ld-h .nx-lg2' + Z4 + '{background:#d32f2f;color:#fff;border-color:#9b1c1c}'
    + 'html body #nxDlvLoc .nx-ld-h .nx-lg3' + Z4 + '{background:#5a0909;color:#fff;border-color:#2b0303}'
    /* R190 6: the hero fits its words — a 200px button in a 236px column, not a green slab */
    + '@media (min-width:1500px){' + CQ + '{grid-template-columns:minmax(0,1.15fr) minmax(0,1fr) 236px!important}}@media (min-width:1101px) and (max-width:1499px){' + CQ + '{grid-template-columns:minmax(0,1fr) 262px 236px!important}}'
    + CQ + ' .dlv-job-acts{justify-content:flex-start!important}'
    /* R191 2: the hero is calm — a light-green face with dark-green words and a green frame, 160px wide (its words decide the width), 46px tall: still the clearest action on the card, no longer a saturated slab repeated down the list */
    + CQ + ' .dlv-job-acts .dlv-btn.pri{flex:0 0 auto!important;width:auto!important;min-width:160px!important;max-width:100%!important;height:46px!important;min-height:46px!important;padding:0 14px!important;background:#e4f3ea!important;color:#0a4a22!important;border:2px solid #4fa672!important;box-shadow:none!important;font-weight:800!important;font-size:16px!important}'
    + CQ + ' .dlv-job-acts .dlv-btn.pri:hover,' + CQ + ' .dlv-job-acts .dlv-btn.pri:focus-visible{background:#d2ebdb!important;border-color:#2f8a56!important}'
    /* R191 5: a card the search rules out LEAVES the list in the locked state too — the locked card rules (display:flex/grid, higher specificity) had kept all of them on screen under a counter that said «1 من 10» */
    + V4 + '.nx-dlv-blind .dlv-main .dlv-job[hidden]' + Z4 + Z4 + Z4 + Z4 + '{display:none!important}'
    /* R191 1: custody amount whole, right-aligned, nowrap */
    + V4 + ' .dlv-rail>.dlv-cust b' + Z4 + Z4 + '{display:block;width:auto!important;align-self:stretch!important;max-width:100%;white-space:nowrap;text-align:right;direction:ltr;unicode-bidi:isolate;overflow:visible;font-size:24px}'
    + V4 + ' .dlv-rail>.dlv-cust' + Z4 + Z4 + '{padding-inline:18px;align-items:stretch!important;flex-direction:column!important;flex-wrap:nowrap!important}'
    + V4 + ' .dlv-rail>.dlv-cust small' + Z4 + Z4 + '{flex:0 0 auto!important;width:auto!important}'
    /* R191 3: more air between the title / search and the right rail */
    + V4 + ' .dlv-main' + Z4 + Z4 + '{padding-right:28px!important}'
    + V4 + ' .dlv-main>.dlv-head' + Z4 + Z4 + '{margin-right:-28px!important;padding-right:28px!important}'
    + V4 + ' #nxDlvBar' + Z4 + Z4 + '{margin-right:-28px!important;padding-right:28px!important}'
    /* R191 7: the toast leaves the header / search / strip: it sits bottom-left while this page is open, 14px words */
    + 'html.nx-dlv-open body #toastContainer .toast' + Z4 + Z4 + '{font-size:14.5px!important;padding:6px 14px!important}'
    /* R190 8: a compact search box; the counter + × follow the typed text (placed by sqPlace) */
    + 'html body #nxDlvSearch' + Z4 + Z4 + Z4 + '{flex:0 1 400px!important;max-width:400px!important}'
    + '#nxDlvSearch .nx-sq-m' + Z4 + '{position:absolute;left:-9999px;top:0;visibility:hidden;white-space:pre;pointer-events:none}'
    /* R190 9: the rail reads like the cards — 16px, airier */
    + RL1 + '{font-size:16px!important;line-height:1.5!important}'
    + HQ + ' .dlv-rail .dlv-f>span:first-child' + '{font-size:17px!important}'
    + HQ + ' .dlv-rail .dlv-f>em' + '{font-size:16px!important}'
    + HQ + ' .dlv-rail .dlv-drv-top b' + '{font-size:17px!important}'
    + HQ + ' .dlv-rail .dlv-f' + '{min-height:64px!important}'
    + HQ + ' .dlv-rail .nx-ex' + '{gap:4px!important;padding:8px 10px!important}'
    + HQ + ' .dlv-rail .dlv-drv-meta' + '{color:#1f2a36!important}';
  /* ================= R192 (Nova, 7 items): header in ONE row, undo toast bottom-left, «المزيد» as an extra row, picker on the card, calmer chips, tighter rail ================= */
  var Y = ''; for (var yi = 0; yi < 60; yi++) Y += ':not(#q)'; /* 60 ids of specificity: beats every Z4 stack above */
  var VB = 'html body #novaDlvView', VU = VB + ':not(.nx-dlv-blind)', CD = VB + ' .dlv-main .dlv-job';
  CSSX +=
    /* 1+2: the title, the search and the undo share ONE row (the title is lifted into the band by a zero-height sticky head); the strip (approval · sync · details) is the same row on the left at ≥1900px, its own 48px row below on narrower screens */
    VB + ' .dlv-main' + Y + '{padding-top:0!important}'
    + VB + ' .dlv-main>.dlv-head' + Y + '{display:block!important;position:sticky!important;top:0!important;z-index:9!important;height:0!important;min-height:0!important;margin:0 -28px 0 -16px!important;padding:0 28px 0 16px!important;background:transparent!important;box-shadow:none!important;overflow:visible!important}'
    + VB + ' .dlv-main>.dlv-head h2' + Y + '{position:absolute!important;right:28px!important;top:14px!important;margin:0!important;line-height:28px!important;white-space:nowrap}'
    + VB + ' #nxDlvBar' + Y + '{position:sticky!important;top:0!important;z-index:7!important;height:56px!important;min-height:56px!important;max-height:56px!important;box-sizing:border-box!important;margin:-8px -28px 0 -16px!important;padding:4px 188px 4px 16px!important;gap:14px!important}'
    + VB + ' #nxDlvSearch input#nxDlvQ' + Y + '{height:48px!important;min-height:48px!important}'
    + VB + ' #nxDlvSearch .nx-sq-x' + Y + '{height:40px!important;width:40px!important;min-width:40px!important;top:4px!important}'
    + VB + ' #nxDlvSay' + Y + '{flex:0 0 auto!important;min-width:104px!important;max-width:none!important}'
    + VB + ' #nxDlvHs' + Y + '{position:relative!important;height:48px!important;min-height:48px!important;max-height:48px!important;margin:6px 0 0!important;padding:0!important;gap:20px!important;align-items:center}'
    + VB + ' #nxDlvHs>*' + Y + '{margin:0!important}'
    + VB + ' #nxDlvSes' + Y + '{height:44px!important}'
    + VB + ' #nxDlvSes .dlv-btn' + Y + '{height:36px!important;min-height:36px!important;padding:0 14px!important}'
    + VB + ' #nxDlvInfo' + Y + '{gap:12px!important}'
    + '@media (min-width:1900px){'
    + VB + ' #nxDlvHs' + Y + '{position:sticky!important;top:0!important;z-index:8!important;height:auto!important;min-height:56px!important;max-height:none!important;margin:-64px auto 0 16px!important;width:max-content!important;max-width:calc(100% - 740px)!important;padding:6px 0!important;box-sizing:border-box!important;gap:24px!important;flex:none!important}'
    + VB + ' #nxDlvHs .nx-in-t' + Y + '{display:none!important}'
    + VB + ' #nxDlvLoc' + Y + '{margin-top:8px!important}'
    + VB + '.nx-dlv-blind #nxDlvHs' + Y + '{width:calc(100% - 740px)!important}'
    + VB + ' #nxDlvHs #nxDlvSrv' + Y + '{max-width:240px!important;flex:0 1 auto!important}'
    + VB + ' #nxDlvHs #nxDlvSrv .nx-sv-n' + Y + '{white-space:normal!important;font:600 13px/1.3 Cairo,sans-serif!important}'
    + VB + '.nx-dlv-blind #nxDlvHs>#nxDlvLockNote' + Y + '{height:46px!important;min-height:46px!important;max-height:46px!important;padding:2px 10px!important;gap:10px!important;font-size:13.5px!important;line-height:1.3!important}'
    + VB + '.nx-dlv-blind #nxDlvHs' + Y + '{height:56px!important;max-height:56px!important;overflow:hidden!important}'
    + '}'
    + CD + ' .dlv-job-acts' + Y + '{display:flex!important;flex-wrap:nowrap!important;align-items:center!important;justify-content:flex-start!important;gap:8px!important}'
    + '@media (min-width:1101px) and (max-width:1799px){' + CD + Y + '{grid-template-columns:minmax(0,1fr) 250px 200px!important;column-gap:12px!important}}'
    /* 5: the card — main · totals / times · money + picker + hero, three groups spread with even gaps (no 400px hole in the middle) */
    + '@media (min-width:1800px){' + CD + Y + '{grid-template-columns:minmax(0,600px) minmax(0,380px) 350px!important;justify-content:space-between!important;column-gap:12px!important;padding-left:12px!important}}'
    /* 4: the driver picker lives on the card next to «طلّع الطلب» */
    + CD + ' .dlv-job-acts select.dlv-sel' + Y + '{flex:0 0 auto!important;width:140px!important;min-width:140px!important;max-width:150px!important;height:46px!important;min-height:46px!important;padding:0 10px!important;font:700 15px Cairo,sans-serif!important;border:1.5px solid #8f9cab!important;border-radius:12px!important;background:#fff!important;color:#1b2430!important}'
    + CD + ' .dlv-job-acts select.dlv-sel.nx-need' + Y + '{border-color:#d97706!important;box-shadow:0 0 0 4px rgba(217,119,6,.28)!important}'
    + '@media (min-width:1800px){' + CD + ' .dlv-job-acts select.dlv-sel' + Y + '{width:150px!important;min-width:150px!important}}'
    + '@media (min-width:1101px) and (max-width:1799px){' + CD + ' .dlv-job-acts' + Y + '{flex-wrap:wrap!important;align-content:center!important;gap:6px!important}' + CD + ' .dlv-job-acts select.dlv-sel' + Y + '{width:160px!important;min-width:160px!important;max-width:160px!important;height:44px!important;min-height:44px!important;flex:0 0 160px!important}}'
    /* 4: «المزيد» = one extra ROW at the bottom of its own card (the card grows, the cards under it move down — nothing is covered) */
    + CD + ':has(.nx-mm:not([hidden]))' + Y + '{padding-bottom:66px!important}'
    + CD + ' .nx-mm' + Y + '{position:fixed!important;z-index:6!important;height:50px!important;box-sizing:border-box!important;display:flex!important;flex-direction:row!important;flex-wrap:nowrap!important;align-items:center!important;gap:8px!important;padding:0!important;background:transparent!important;border:0!important;box-shadow:none!important;border-radius:0!important}'
    + CD + ' .nx-mm[hidden]' + Y + '{display:none!important}'
    + CD + ' .nx-mm>*' + Y + '{flex:0 0 auto!important;width:auto!important;min-width:0!important;max-width:260px!important;height:44px!important;min-height:44px!important;margin:0!important;padding:0 18px!important;display:flex!important;align-items:center!important;justify-content:center!important;box-sizing:border-box!important;font:700 15px Cairo,sans-serif!important;border:1.5px solid #8f9cab!important;border-radius:12px!important;background:#fff!important;color:#1b2430!important;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
    + CD + ' .nx-mm .nx-adr-w' + Y + '{border:0!important;background:transparent!important;justify-content:flex-start!important;flex:0 0 auto!important;min-width:0!important;max-width:none!important;padding:0!important}'
    + CD + ' .nx-mm .nx-adr-w:not(:has(.nx-adr))' + Y + '{display:none!important}'
    + CD + ' .nx-mm .nx-adr-w .nx-adr' + Y + '{height:44px!important;min-height:44px!important;border:1.5px solid #8f9cab!important;border-radius:12px!important;background:#fff!important;padding:0 18px!important;max-width:none;white-space:nowrap;font:700 15px Cairo,sans-serif!important}'
    + CD + ' .nx-mm .dlv-btn[data-nx-mcx]' + Y + '{color:#9a1c1c!important;border-color:#e0b4b4!important}'
    /* 3: the undo / message toast floats bottom-left (never over the header, the search or a card button) */
    + VB + ' #nxDlvBar .nx-sy' + Y + '{position:fixed!important;left:24px!important;right:auto!important;bottom:16px!important;top:auto!important;z-index:70!important;display:flex!important;align-items:center!important;gap:12px!important;min-height:48px!important;height:auto!important;max-width:min(720px,calc(100vw - 48px))!important;padding:6px 12px!important;box-sizing:border-box!important;background:#fff!important;border:1.5px solid #6f8196!important;border-radius:14px!important;box-shadow:0 12px 32px rgba(20,40,60,.30)!important;font-size:15px!important}'
    + VB + ' #nxDlvBar .nx-sy .nx-sy-u,' + VB + ' #nxDlvBar .nx-sy .nx-sy-x' + Y + '{height:44px!important;min-height:44px!important;min-width:44px!important}'
    + VB + ' #nxDlvBar .nx-sy .nx-sy-t' + Y + '{font:700 15px/1.4 Cairo,sans-serif!important;color:#1b2430!important;white-space:normal!important}'
    + VB + ' #nxDlvBar .nx-sy.bad' + Y + '{border-color:#c0392b!important}'
    + '@media (max-width:1499px){' + VB + ' #nxDlvBar .nx-sy' + Y + '{max-width:400px!important;bottom:16px!important}}'
    /* 6: calmer late chips (the level lives on the card edge; the chip is a small readable label) and a quiet «الحساب مظبوط» */
    + VB + ' .dlv-job .dlv-st.late:not([data-nx-ret])' + Y + '{height:22px!important;min-height:0!important;padding:0 9px!important;font-size:12.5px!important;line-height:20px!important;font-weight:700!important;border-radius:999px!important;box-shadow:none!important;display:inline-flex!important;align-items:center!important}'
    + VB + ' .dlv-job .dlv-st.late[data-nx-lv=lo]:not([data-nx-ret])' + Y + '{background:#fff0b8!important;color:#5a4200!important;border:1px solid #e0b300!important}'
    + VB + ' .dlv-job .dlv-st.late[data-nx-lv=hi]:not([data-nx-ret])' + Y + '{background:#fde2e2!important;color:#a11d16!important;border:1px solid #e28b8b!important}'
    + VB + ' .dlv-job .dlv-st.late[data-nx-lv=xx]:not([data-nx-ret])' + Y + '{background:#f3d5d5!important;color:#5a0909!important;border:1.5px solid #7a1414!important;font-weight:800!important}'
    + VB + ' .dlv-job .dlv-st.late[data-nx-lv=xx]:not([data-nx-ret])' + Y + '::before{content:"⚠ "}'
    + 'html body #nxDlvLoc .nx-ld-h .nx-lgk i' + Y + '{font-size:12.5px!important;padding:0 9px!important;font-weight:700!important}'
    + 'html body #nxDlvLoc .nx-ld-h .nx-lg1' + Y + '{background:#fff0b8!important;color:#5a4200!important;border-color:#e0b300!important}'
    + 'html body #nxDlvLoc .nx-ld-h .nx-lg2' + Y + '{background:#fde2e2!important;color:#a11d16!important;border-color:#e28b8b!important}'
    + 'html body #nxDlvLoc .nx-ld-h .nx-lg3' + Y + '{background:#f3d5d5!important;color:#5a0909!important;border-color:#7a1414!important;border-width:1.5px!important}'
    + CD + ' .nx-eqs.ok' + Y + '{font:500 13px/20px Cairo,sans-serif!important;color:#5b7a66!important}'
    + CD + ' .dlv-job-money .nx-zs' + Y + '{font:500 13px/20px Cairo,sans-serif!important;color:#5b7a66!important}'
    /* 7: the right rail is tighter — the drivers section is on screen without scrolling at 1920×959 */
    + VB + ' .dlv-rail' + Y + '{padding-top:10px!important;padding-bottom:16px!important;gap:6px!important}'
    + VB + ' .dlv-rail' + Y + '::before{height:272px!important}'
    + VB + ' .dlv-rail>#nxDlvUnlock' + Y + ',' + VB + ' .dlv-rail>.dlv-cust' + Y + '{top:12px!important;height:96px!important;min-height:96px!important;max-height:96px!important}'
    + VB + ' .dlv-rail>#nxDlvExp' + Y + '{top:116px!important;height:164px!important;min-height:164px!important;max-height:164px!important}'
    + VB + '.nx-dlv-blind .dlv-rail' + Y + '::after{top:12px!important;height:96px!important;box-shadow:0 0 0 1px #d5dde6,0 104px 0 0 #fff,0 104px 0 1px #d5dde6!important}'
    + VB + ' .dlv-rail>.nx-sk1' + Y + '{top:12px!important;height:96px!important}' + VB + ' .dlv-rail>.nx-sk2' + Y + '{top:116px!important;height:164px!important}'
    + VB + '.nx-dlv-blind .dlv-rail' + Y + '::before{height:312px!important}'
    + VB + '.nx-dlv-blind .dlv-rail>#nxDlvUnlock' + Y + ',' + VB + '.nx-dlv-blind .dlv-rail>.dlv-cust' + Y + '{height:120px!important;min-height:120px!important;max-height:120px!important}'
    + VB + '.nx-dlv-blind .dlv-rail>#nxDlvExp' + Y + '{top:140px!important}'
    + VB + '.nx-dlv-blind .dlv-rail' + Y + '::after{height:120px!important;box-shadow:0 0 0 1px #d5dde6,0 128px 0 0 #fff,0 128px 0 1px #d5dde6!important}'
    + VB + '.nx-dlv-blind .dlv-rail>.nx-sk1' + Y + '{height:120px!important}' + VB + '.nx-dlv-blind .dlv-rail>.nx-sk2' + Y + '{top:140px!important}'
    + VB + ' .dlv-rail .nx-ex .nx-ext' + Y + '{line-height:20px!important;min-height:0!important;padding-top:3px!important;padding-bottom:3px!important}'
    + VB + ' .dlv-rail>.dlv-cust' + Y + '{padding-top:10px!important;padding-bottom:10px!important;min-height:0!important;gap:0!important}'
    + VB + ' .dlv-rail .nx-ex' + Y + '{padding:6px 10px!important;gap:1px!important}'
    + VB + ' .dlv-rail .nx-ex .nx-exr' + Y + ',' + VB + ' .dlv-rail .nx-ex .nx-exh' + Y + '{line-height:22px!important;min-height:0!important}'
    + VB + ' .dlv-rail .dlv-f[data-dlv-filter]' + Y + '{height:40px!important;min-height:40px!important;padding-top:3px!important;padding-bottom:3px!important}'
    + VB + ' .dlv-rail .dlv-f[data-dlv-filter]:has(.nx-fc)' + Y + '{height:60px!important;min-height:60px!important}'
    + VB + ' .dlv-rail .dlv-sec-h' + Y + '{min-height:40px!important;height:40px!important;margin:0!important}'
    + VB + ' .dlv-rail .dlv-drv' + Y + '{padding-top:8px!important;padding-bottom:8px!important;gap:4px!important}'
    + VB + ' .dlv-rail .dlv-drv .nx-dedit' + Y + '{height:40px!important;min-height:40px!important}'
    + 'html body #nxBuild' + Y + Y + '{font-size:13px!important}';

  /* ======== R193 ======== */
  CSSX += ''
    /* 1: ONE list system for the open AND the locked list — a centred column (max 1480px), same card width in both states; the locked list is the same column of one-line rows (no 3-column grid, no reshape on lock / unlock) */
    + VB + ' .dlv-main>#nxDlvLoc' + Y + '{width:100%!important;max-width:1440px!important;align-self:center!important;box-sizing:border-box!important}'
    + VB + '.nx-dlv-blind .dlv-main>#nxDlvLoc' + Y + ',' + VB + '.nx-dlv-blind .dlv-main>.dlv-list' + Y + '{display:flex!important;flex-direction:column!important;grid-template-columns:none!important;gap:8px!important;align-items:stretch!important}'
    + VB + '.nx-dlv-blind .dlv-main .dlv-job' + Y + '{display:block!important;width:auto!important;min-height:0!important;height:auto!important;max-height:none!important;box-sizing:border-box!important;padding:0!important}'
    + VB + '.nx-dlv-blind .dlv-main .dlv-job[hidden]' + Y + '{display:none!important}'
    + VB + '.nx-dlv-blind .dlv-main .dlv-job .dlv-job-main' + Y + '{display:flex!important;flex-direction:row!important;flex-wrap:nowrap!important;align-items:center!important;gap:22px!important;height:auto!important;min-height:56px!important;padding:6px 20px!important;box-sizing:border-box!important;overflow:hidden!important}'
    + VB + '.nx-dlv-blind .dlv-job .dlv-job-meta' + Y + '{order:0!important;flex:0 0 auto!important;font:800 18px/1.3 Cairo,sans-serif!important}'
    + VB + '.nx-dlv-blind .dlv-job .dlv-job-top' + Y + '{order:1!important;flex:0 0 auto!important;display:flex!important;flex-wrap:nowrap!important;gap:8px!important}'
    + VB + '.nx-dlv-blind .dlv-job .nx-why' + Y + '{display:none!important}'
    + VB + '.nx-dlv-blind .dlv-job .nx-mid' + Y + '{order:2!important;flex:1 1 0!important;min-width:0!important;margin:0!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important;font:600 15px/1.4 Cairo,sans-serif!important}'
    + VB + '.nx-dlv-blind .dlv-job .nx-drv' + Y + '{order:3!important;flex:0 1 220px!important;min-width:0!important;margin:0!important;white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important;font:700 15px/1.4 Cairo,sans-serif!important}'
    + VB + '.nx-dlv-blind .dlv-job .nx-ag' + Y + '{order:4!important;flex:0 0 auto!important;margin:0!important;white-space:nowrap!important;font:600 15px/1.4 Cairo,sans-serif!important}'
    + VB + '.nx-dlv-blind .dlv-job .nx-bt' + Y + '{order:5!important;flex:0 0 auto!important;margin:0 auto 0 0!important;white-space:nowrap!important;font:700 15px/1.4 Cairo,sans-serif!important}'
    /* the open card: three groups spread inside the same column; no void on its left */
    /* 2: toast = one line, clear margins (≥16px from the left and bottom edge); the work surface leaves room under the list for it */
    + 'html body[data-active-page=delivery] #novaDlvView.nx-tp' + Y + '{padding-bottom:76px!important}' /* R194: the room under the list exists ONLY while a toast is on screen */
    + '@media (max-width:1499px){html body[data-active-page=delivery] #novaDlvView.nx-tp' + Y + '{padding-bottom:84px!important}}'
    + VB + ' #nxDlvBar .nx-sy .nx-sy-t' + Y + '{font:700 15px/1.45 Cairo,sans-serif!important;min-width:0!important}'
    /* 3: the sync note is ONE short line */
    + '@media (min-width:1500px){' + VB + ' #nxDlvHs' + Y + Y + '{width:calc(100% - 740px)!important;max-width:none!important}}'
    + '@media (min-width:1500px){' + VB + ' #nxDlvHs #nxDlvSes' + Y + '{flex:1 1 auto!important;max-width:none!important;min-width:0!important}' + VB + ' #nxDlvHs #nxDlvSes .nx-se-t' + Y + '{flex:1 1 auto!important}}'
    + VB + ' #nxDlvHs #nxDlvSrv' + Y + '{max-width:none!important;flex:0 0 auto!important}'
    + VB + ' #nxDlvHs #nxDlvSrv .nx-sv-n' + Y + '{white-space:nowrap!important;font:700 14px/1.4 Cairo,sans-serif!important}'
    /* 4: the age is said once — the time line is neutral (the capsule and the card edge carry the lateness) and the status word is not repeated */
    + VB + ' .dlv-main .dlv-job .nx-ltl .nx-el' + Y + ',' + VB + ' .dlv-main .dlv-job .nx-ltl .nx-el.bad' + Y + '{color:#33404c!important;font-weight:600!important}'
    + VB + ' .dlv-main .dlv-job .nx-ltl .nx-tl li.cur>b:not(.nx-stu)' + Y + '{display:none!important}'
    + VB + ' .dlv-main .dlv-job .nx-ltl .nx-tl li.cur.same' + Y + ',' + VB + ' .dlv-main .dlv-job .nx-ltl .nx-tl li.cur:has(.nx-stu)' + Y + '{display:none!important}'
    + VB + ' .dlv-main .dlv-job .nx-ltl .nx-tl li.cur>time' + Y + '::before{content:"من ";font-weight:600;color:#4a5866}'
    /* 6: the drivers in the rail — name + state + two headline numbers; the equations, the per-order lines, the collections list and «تعديل» are one press away */
    + VB + ' .dlv-rail .dlv-drv' + Y + Y + '{padding:6px 10px 8px!important;gap:4px 8px!important;min-height:0!important;height:auto!important;flex-direction:row!important;flex-wrap:wrap!important;align-items:center!important;justify-content:flex-start!important}'
    + VB + ' .dlv-rail .dlv-drv .dlv-drv-top' + Y + '{display:flex!important;align-items:center!important;gap:8px!important;min-height:32px!important;flex:0 0 100%!important;min-width:0!important}'
    + VB + ' .dlv-rail .dlv-drv .dlv-drv-top b' + Y + '{white-space:nowrap!important;overflow:hidden!important;text-overflow:ellipsis!important;min-width:0!important;flex:1 1 auto!important;font-size:14.5px!important}'
    + VB + ' .dlv-rail .dlv-drv .dlv-drv-top .dlv-pill' + Y + '{flex:0 0 auto!important;white-space:nowrap!important;padding:2px 8px!important;font-size:13px!important}'
    + VB + ' .dlv-rail .dlv-drv .nx-dtg' + Y + '{margin-inline-start:auto!important;height:32px!important;min-height:32px!important;padding:0 7px!important;white-space:nowrap!important;flex:0 0 auto!important;border:1px solid #b6c0cc!important;border-radius:10px!important;background:#fff!important;color:#1b2430!important;font:700 13px Cairo,sans-serif!important;cursor:pointer}'
    + VB + ' .dlv-rail .dlv-drv .dlv-drv-meta' + Y + '{display:flex!important;flex-wrap:wrap!important;gap:0 12px!important;font:600 13px/1.45 Cairo,sans-serif!important;color:#1f2a36!important;flex:1 1 120px!important;min-width:0!important}'
    + VB + ' .dlv-rail .dlv-drv .dlv-drv-meta .nx-de' + Y + '{display:inline-flex!important;flex:0 0 auto!important;gap:6px!important;align-items:baseline!important}'
    + [' .dlv-drv-meta .nx-de small',' .dlv-drv-meta .nx-de0',' .dlv-drv-meta .nx-det0',' .dlv-drv-meta .nx-unsynced',' .dlv-drv-meta>span:not([class])',' .nx-ll',' .nx-dedit',' .nx-ph48'].map(function (q) { return VB + ' .dlv-rail .dlv-drv:not(.nx-dopen)' + q + Y; }).join(',') + '{display:none!important}'
    + VB + ' .dlv-rail .dlv-drv.nx-dopen .dlv-drv-meta' + Y + ',' + VB + ' .dlv-rail .dlv-drv.nx-dopen .nx-ll' + Y + ',' + VB + ' .dlv-rail .dlv-drv.nx-dopen .nx-dedit' + Y + '{flex:1 0 100%!important}'
    + VB + ' .dlv-rail .dlv-drv.nx-dopen .dlv-drv-meta .nx-de' + Y + '{display:flex!important;flex:1 0 100%!important;flex-wrap:wrap!important}'
    + VB + ' .dlv-rail .dlv-drv.nx-dopen .dlv-drv-meta .nx-de small' + Y + '{font:500 13px/1.45 Cairo,sans-serif!important}'
    + VB + ' .dlv-rail .dlv-drv .dlv-btn[data-nx-coll]' + Y + '{height:34px!important;min-height:34px!important;flex:0 0 auto!important;padding:0 10px!important;font-size:13px!important}'
    /* 7: nothing on the delivery screen scrolls sideways */
    + VB + ' .dlv-main' + Y + '{overflow-x:hidden!important}'
    + 'html body[data-active-page=delivery] #novaDlvView' + Y + '{overflow-x:clip!important}';
  /* 6: the driver details toggle (one per driver card; remembered across the redraws) */
  var DOPEN = {};
  function drvKey(x) { return x.getAttribute('data-nx-ld') || (x.querySelector('.dlv-drv-top b') || {}).textContent || ''; }
  PASSES.push(function () { try { var v = $('novaDlvView'); if (!v) return; [].forEach.call(v.querySelectorAll('.dlv-rail .dlv-drv'), function (x) { var top = x.querySelector('.dlv-drv-top'); if (!top) return; var k = drvKey(x), on = !!DOPEN[k], b = top.querySelector('.nx-dtg'); if (!b) { b = d.createElement('button'); b.type = 'button'; b.className = 'nx-dtg'; b.setAttribute('data-nx-dtg', '1'); top.appendChild(b); } var tx = on ? T('أقل ▴', 'Less ▴') : T('تفاصيل ▾', 'Details ▾'); if (b.textContent !== tx) b.textContent = tx; b.setAttribute('aria-expanded', String(on)); if (x.classList.contains('nx-dopen') !== on) x.classList.toggle('nx-dopen', on); }); } catch (e5) { /* kept */ } });
  d.addEventListener('click', function (e) { var b = e.target && e.target.closest ? e.target.closest('[data-nx-dtg]') : null; if (!b) return; e.preventDefault(); e.stopPropagation(); var x = b.closest('.dlv-drv'); if (!x) return; var k = drvKey(x); DOPEN[k] = !DOPEN[k]; sched(); }, true);

  function pickNeed(sel) { /* R192 4: the driver picker is ON the card, next to «طلّع الطلب» — a press with no driver puts the focus on it and flashes it (no menu to open) */ if (!sel) return; try { sel.focus({ preventScroll: true }); } catch (e9) { /* kept */ } sel.classList.add('nx-need'); setTimeout(function () { sel.classList.remove('nx-need'); }, 1800); }
  var MMK = '', MMEV = null, MMAT = 0, DRVSEL = {}, HLP = null, HLU = 0, HLC = '', PKAT = 0;
  function mmPlace(mb, mm) { /* R192 4: the menu is an EXTRA ROW at the bottom of its own card (the card grows by one row and pushes the cards under it): it covers no title, amount or button of any card */ var c = mb.closest('.dlv-job'); if (!c) return; var cr = c.getBoundingClientRect(); mm.style.left = Math.round(cr.left + 12) + 'px'; mm.style.width = Math.round(cr.width - 24) + 'px'; mm.style.top = Math.round(cr.bottom - 8 - 50) + 'px'; }
  function mmOpen(mb) { var c = mb.closest('.dlv-job'), k = c ? noOf(c) : ''; mmClose(false); MMK = k; MMEV = w.event || null; MMAT = Date.now(); var mw = mb.closest('.nx-mw'), mm = mw.querySelector('.nx-mm'); mm.hidden = false; mb.setAttribute('aria-expanded', 'true'); mm.style.removeProperty('top'); mmPlace(mb, mm); var cx9 = mb.closest('.dlv-job'); setTimeout(function () { if (cx9 && !mm.hidden) hlReveal(cx9, $('novaDlvView')); }, 30); }
  function mmClose(focusBack) { var k = MMK; MMK = ''; var v = $('novaDlvView'); if (!v) return; [].forEach.call(v.querySelectorAll('.nx-mw'), function (mw) { var mm = mw.querySelector('.nx-mm'), mb = mw.querySelector('.nx-more'); if (mm && !mm.hidden) mm.hidden = true; if (mb && mb.getAttribute('aria-expanded') !== 'false') mb.setAttribute('aria-expanded', 'false'); if (focusBack && k && mb && noOf(mw.closest('.dlv-job')) === k) { try { mb.focus({ preventScroll: true }); } catch (e) { /* kept */ } } }); }
  d.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target : null; if (!t || !MMK && !t.closest('.nx-more')) return;
    var mb = t.closest('.nx-more'), v = $('novaDlvView'); if (!v) return;
    if (MMEV && MMEV === e || Date.now() - MMAT < 60 && !mb) return; /* R188 3: the press that OPENED the menu (the hero with no driver) must not close it again */
    if (mb) { e.preventDefault(); e.stopPropagation(); var mw0 = mb.closest('.nx-mw'), mm0 = mw0 && mw0.querySelector('.nx-mm'); if (mm0 && !mm0.hidden) mmClose(false); else mmOpen(mb); return; } /* the real state of the menu decides (never a remembered key) */
    var mcx = t.closest('[data-nx-mcx]');
    if (mcx) { e.preventDefault(); e.stopPropagation(); var cd = mcx.closest('.dlv-job'), db = cd && cd.querySelector('.nx-det'); mmClose(false); if (db) { db.click(); var tries = 0, clicks = 0, iv = setInterval(function () { var fm = d.querySelector('#nxDock .nx-edbox input[name=why]'); if (fm || ++tries > 60 || clicks >= 3) { clearInterval(iv); return; } var cb = d.querySelector('#nxDock [data-nx-dact=cancel]:not([disabled])'); if (cb && (!clicks || tries % 7 === 0)) { clicks++; cb.click(); } }, 80); } return; } /* R189: retries until the cancel form is really open (the panel can still be building when the first press lands) */ /* local orders are cancelled through the details panel (explicit approval) — this item opens it on the cancel action */
    if (t.closest('.nx-mm')) { if (t.closest('select,option,label')) return; if (t.closest('button,a')) setTimeout(function () { mmClose(false); }, 0); return; } /* a press on the driver list never closes the menu */
    mmClose(false);
  }, true);
  function hlReveal(c, v) { /* R190 4: the moved card is brought into view ONLY when it is not already fully visible with a margin; then by the smallest scroll that leaves ≥28px under it (never glued to the bottom edge) */
    try {
      var sc = c.parentNode; while (sc && sc !== d.body && sc !== d.documentElement) { var cs0 = w.getComputedStyle(sc); if (/(auto|scroll)/.test(cs0.overflowY) && sc.scrollHeight > sc.clientHeight + 1) break; sc = sc.parentNode; }
      var doc = !sc || sc === d.body || sc === d.documentElement, scr = doc ? (d.scrollingElement || d.documentElement) : sc, sr = doc ? { top: 0, bottom: w.innerHeight } : sc.getBoundingClientRect();
      var tops = [sr.top]; [v.querySelector('#nxDlvBar'), v.querySelector('.dlv-main > .dlv-head')].forEach(function (e) { if (e) { var br = e.getBoundingClientRect(); if (br.height > 0 && br.bottom > sr.top && br.top < sr.top + 400) tops.push(br.bottom); } });
      var top = Math.max.apply(null, tops) + 16, bot = Math.min(sr.bottom, w.innerHeight) - 28, rr = c.getBoundingClientRect(), dy = 0;
      if (rr.height > bot - top) dy = rr.top - top; else if (rr.bottom > bot) dy = rr.bottom - bot; else if (rr.top < top) dy = rr.top - top;
      if (Math.abs(dy) > 1) scr.scrollTop = scr.scrollTop + dy;
    } catch (e5) { /* kept */ }
  }
  function hlArm(no) { if (!no) return; var v = $('novaDlvView'), st = ''; if (v) [].forEach.call(v.querySelectorAll('.dlv-main .dlv-job'), function (c) { if (noOf(c) === no) st = c.getAttribute('data-st') || ''; }); HLP = { no: no, st: st, t: Date.now() }; }
  w.addEventListener('click', function (e) { var t = e.target && e.target.closest ? e.target : null; if (!t) return; var lo = t.closest('#novaDlvView [data-nx-lout],#novaDlvView [data-nx-sout]'), ub = t.closest('[data-nx-u155]'); if (lo && Date.now() - PKAT < 600) { e.preventDefault(); e.stopImmediatePropagation(); return; } /* R190 5: picking a driver ONLY assigns — the press that confirmed the pick (a key still held, a click that lands on the button the menu just uncovered) never sends the order out; «طلّع الطلب» always needs its own press */ if (lo) { var cc = lo.closest('.dlv-job'); if (cc) { var sl = cc.querySelector('select[data-nx-lsel],select[data-dlv-assign]'); if (sl && sl.value) hlArm(noOf(cc)); } } else if (ub) { var u = lastU(); if (u && u.no) hlArm(String(u.no)); } }, true); /* window capture: it runs BEFORE the handlers that perform the action */
  d.addEventListener('change', function (e) { if (e.target && e.target.matches && e.target.matches('#novaDlvView .dlv-job select.dlv-sel')) { var li = e.target.getAttribute('data-nx-lsel') || (e.target.hasAttribute('data-dlv-assign') ? 's:' + e.target.getAttribute('data-dlv-assign') : ''); if (e.target.hasAttribute('data-dlv-assign')) { e.stopImmediatePropagation(); e.stopPropagation(); } if (li) DRVSEL[li] = e.target.value; if (e.target.value) { PKAT = Date.now(); var cd9 = e.target.closest('.dlv-job'), hb9 = cd9 && (cd9.querySelector('[data-nx-lout],[data-nx-sout]') || cd9.querySelector('.nx-more')); mmClose(false); if (hb9) try { hb9.focus({ preventScroll: true }); } catch (e8) { /* kept */ } } sched(); } }, true); /* R189 4: a driver picked = the menu closes by itself, the focus goes to «طلّع الطلب» and the name is on the card */
  d.addEventListener('scroll', function (e) { if (!MMK || !e.target || !e.target.closest || e.target.closest('.nx-mm')) return; var v = $('novaDlvView'), mm = v && v.querySelector('.nx-mm:not([hidden])'), mb = mm && mm.parentNode.querySelector('.nx-more'), r = mb && mb.getBoundingClientRect(); if (!r || r.bottom < 0 || r.top > w.innerHeight) { mmClose(false); return; } mmPlace(mb, mm); }, true); /* R188 3: a scroll (or the list redraw) moves the menu with its button; it closes only when the button leaves the screen */
  d.addEventListener('click', function (e) { var t = e.target && e.target.closest ? e.target.closest('#novaDlvView [data-nx-sout]') : null; if (!t) return; e.preventDefault(); e.stopPropagation(); var id = t.getAttribute('data-nx-sout'), cd = t.closest('.dlv-job'), sel = cd && cd.querySelector('select[data-dlv-assign]'), did = sel ? sel.value : '';
    if (!did) { tst(T('اختار الطيار الأول.', 'Pick the driver first.'), 'error'); pickNeed(sel); return; }
    delete DRVSEL['s:' + id]; if (w.novaDelivery && w.novaDelivery.assign) w.novaDelivery.assign(id, did); }, true); /* R190 5: «طلّع الطلب» on a server order = the assignment, pressed explicitly */
  w.addEventListener('resize', function () { sqPlace(); });
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && MMK) { e.preventDefault(); e.stopPropagation(); mmClose(true); } }, true);
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && SVO) { SVO = false; sched(); var b = d.querySelector('[data-nx-info]'); if (b) b.focus(); } });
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
