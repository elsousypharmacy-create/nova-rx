/* NOVA Rx — STOCK TOOLS (R67, lazy). The stock jobs a pharmacist compares against other systems:
   export with a scope and an optional cost file, a real import with a difference preview, duplicate merge / ignore, expiry actions (return to supplier, destroy, clearance),
   item-window extras and the stock-log filters. Every write goes through the stock approval (K.act) and is one line in the stock log. Vanilla JS, no template literals. */
(function () {
  'use strict';
  if (window.__nx610) return; window.__nx610 = 1;
  var w = window, d = document;
  function $(id) { return d.getElementById(id); }
  function en() { try { return localStorage.getItem('nova-rx-language') === 'en'; } catch (e) { return false; } }
  function T(a, e) { return en() ? e : a; }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]; }); }
  function J(k, def) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? def : v; } catch (e) { return def; } }
  function K() { return w.__nxK || null; }
  function costOn() { try { return !!K() && !!K().blind && !K().blind('reports'); } catch (e) { return false; } }
  function gn(n) { return Number(n).toLocaleString('en-US'); }
  function r2(n) { return Math.round(Number(n) * 100) / 100; }
  function PR() { return (w.NOVA_DEMO && Array.isArray(w.NOVA_DEMO.products)) ? w.NOVA_DEMO.products : []; }
  function keyOf(p) { try { return w.novaStock && w.novaStock.keyOf ? String(w.novaStock.keyOf(p) || '') : String((p && (p.barcode || p.name)) || ''); } catch (e) { return String((p && p.barcode) || ''); } }
  function stockOf(p) { var n = null; try { n = w.novaStockNow ? w.novaStockNow(p) : p.stock; } catch (e) { n = null; } return n == null || n === '' || !isFinite(Number(n)) ? null : Number(n); }
  function isTest(p) { return !!p && (p.isTest === true || p.test === true); }
  function showTest() { try { return localStorage.getItem('nx-show-test') === '1'; } catch (e) { return false; } }
  function lotsOf(k) { try { return w.novaStock && w.novaStock.hasLots && w.novaStock.hasLots(k) ? (w.novaStock.lots(k) || []) : []; } catch (e) { return []; } }
  function limAll() { return J('nova-rx-item-limits-v1', {}) || {}; }
  function metaAll() { var m = J('nova-rx-item-meta-v1', {}); return m && typeof m === 'object' && !Array.isArray(m) ? m : {}; }
  function toast(m, t) { try { if (K() && K().toast) K().toast(m); else if (typeof w.showToast === 'function') w.showToast(m, t || 'success'); } catch (e) { /* kept */ } }
  function supOf(p, k) { try { if (w.novaItemMeta && w.novaItemMeta.supplierOf) return w.novaItemMeta.supplierOf(p); } catch (e) { /* kept */ } var m = (metaAll()[k] || {}); return String(m.supplier || ''); }
  function norm(s) { return String(s == null ? '' : s).replace(/[\u0660-\u0669]/g, function (c) { return String(c.charCodeAt(0) - 0x660); }).replace(/[\u06F0-\u06F9]/g, function (c) { return String(c.charCodeAt(0) - 0x6F0); }); }
  function afterWrite() { try { if (w.novaCatalogApi && w.novaCatalogApi.refresh) w.novaCatalogApi.refresh(); } catch (e) { /* kept */ } try { if (w.novaSwitchPage && d.body && d.body.dataset.activePage === 'products') w.novaSwitchPage('products'); } catch (e) { /* kept */ } }

  /* ---------- one dialog for all of it ---------- */
  var CSS = '#nx610M{position:fixed;inset:0;z-index:99000;display:flex;align-items:center;justify-content:center;background:rgba(16,24,40,.45);direction:rtl}#nx610M[hidden]{display:none}' +
    '#nx610M .nx-dm{width:min(760px,94vw);max-height:86vh;overflow:auto;background:#fff;color:#1d1d1f;border-radius:16px;padding:18px 20px;box-shadow:0 12px 40px rgba(16,24,40,.3);font:500 14.5px/1.6 Cairo,sans-serif}' +
    '#nx610M h2{margin:0 0 4px;font:800 20px/1.3 Cairo,sans-serif}#nx610M p{margin:0 0 10px;color:#566270;font:500 14px/1.5 Cairo,sans-serif}' +
    '#nx610M label.nx-r{display:flex;gap:8px;align-items:center;padding:6px 2px;cursor:pointer}#nx610M textarea{width:100%;min-height:110px;box-sizing:border-box;border:1px solid #cdd3da;border-radius:10px;padding:8px;font:500 13.5px/1.5 Cairo,monospace;direction:ltr;text-align:left}' +
    '#nx610M input[type=text],#nx610M input[type=number],#nx610M select{border:1px solid #cdd3da;border-radius:8px;padding:6px 8px;font:500 14px Cairo,sans-serif;min-height:34px;box-sizing:border-box}' +
    '#nx610M table{width:100%;border-collapse:collapse;margin:8px 0;font-size:13.5px}#nx610M th,#nx610M td{text-align:start;padding:5px 8px;border-bottom:1px solid #eef0f3}' +
    '#nx610M .nx-b{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}#nx610M button.nx-p,#nx610M button.nx-s{min-height:40px;padding:0 16px;border-radius:10px;border:1px solid #cdd3da;background:#fff;color:#1d1d1f;font:700 14.5px Cairo,sans-serif;cursor:pointer}#nx610M label.nx-s{color:#1d1d1f;background:#fff}#nx610M input,#nx610M select,#nx610M textarea{color:#1d1d1f;background:#fff}#nx610M button.nx-s:hover{background:#f1f5f9}' +
    '#nx610M button.nx-p{background:#15803d;border-color:#15803d;color:#fff}#nx610M button[disabled]{opacity:1;cursor:not-allowed;background:#e3e8ee!important;border-color:#c5ccd4!important;color:#3a4652!important}' +
    '#nx610M .nx-tag{display:inline-block;padding:1px 9px;border-radius:999px;font-size:12.5px;font-weight:700}#nx610M .nx-new{background:#dcfce7;color:#14532d}#nx610M .nx-chg{background:#fef3c7;color:#7a4a00}#nx610M .nx-same{background:#eef0f3;color:#3d4753}#nx610M .nx-bad{background:#fde2e2;color:#8f1d1d}' +
    '#nx610M .nx-g{border:1px solid #e2e6ec;border-radius:12px;padding:8px 12px;margin:8px 0;background:#f8fafb}#nx610M .nx-note{padding:8px 10px;border-radius:10px;background:#f1f5f9;color:#334155;margin:8px 0;font-size:13.5px}';
  var cssEl = null;
  function css() { if (cssEl && cssEl.isConnected) return; cssEl = d.createElement('style'); cssEl.id = 'nx610css'; cssEl.textContent = CSS; d.head.appendChild(cssEl); }
  var lastFocus = null;
  function modal(label) {
    css(); var m = $('nx610M');
    if (!m) { m = d.createElement('div'); m.id = 'nx610M'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); d.body.appendChild(m); }
    if (m.hidden !== false) lastFocus = d.activeElement; m.setAttribute('aria-label', label || ''); m.hidden = false; return m;
  }
  function closeM() { var m = $('nx610M'); if (m) { m.hidden = true; m.innerHTML = ''; } try { if (lastFocus && lastFocus.focus) lastFocus.focus(); } catch (e) { /* kept */ } }
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape') { var m = $('nx610M'); if (m && !m.hidden) { e.stopPropagation(); e.preventDefault(); closeM(); } } }, true);
  d.addEventListener('click', function (e) { var t = e.target; if (!t || !t.closest) return; var m = $('nx610M'); if (!m || m.hidden) return; if (t === m || t.closest('[data-nx610-close]')) closeM(); }, false);

  /* ---------- files ---------- */
  function csvCell(v) { var s = v == null ? '' : String(v); if (/^[=+\-@]/.test(s) && !/^-?\d+(\.\d+)?$/.test(s)) s = "'" + s; return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; }
  function download(name, rows) {
    var csv = '\uFEFF' + rows.map(function (r) { return r.map(csvCell).join(','); }).join('\r\n');
    var b = new Blob([csv], { type: 'text/csv;charset=utf-8' }), u = URL.createObjectURL(b), a = d.createElement('a'); a.href = u; a.download = name; a.style.display = 'none'; d.body.appendChild(a); a.click(); setTimeout(function () { a.remove(); URL.revokeObjectURL(u); }, 400);
  }
  function today() { return new Date().toISOString().slice(0, 10); }
  function canExport() { return !(w.novaAuthUI && typeof w.novaAuthUI.allow === 'function') || w.novaAuthUI.allow('data.export'); }
  w.__nx610dl = download;

  /* ---------- 2. export: scope + (optional) cost under the accounts approval ---------- */
  function nearestExpiry(k) { var best = null; lotsOf(k).forEach(function (l) { if (!(Number(l.onHand) > 0) || l.expired || l.unknownExpiry || !l.expiry) return; if (best == null || String(l.expiry) < best) best = String(l.expiry); }); return best || ''; }
  function avgCost(k) { var q = 0, v = 0; lotsOf(k).forEach(function (l) { var oh = Number(l.onHand) || 0; if (oh > 0 && Number(l.cost) > 0) { q += oh; v += oh * Number(l.cost); } }); return q ? r2(v / q) : null; }
  function exportList(scope) {
    var P = PR().filter(function (p) { return p && !isTest(p); });
    if (scope === 'filtered') { var f = (w.__nxFL || []).filter(Boolean); return f.length ? f : []; }
    if (scope === 'known') return P.filter(function (p) { return stockOf(p) != null; });
    return P;
  }
  function exportRows(list, withCost) {
    var lim = limAll(), meta = metaAll();
    var head = ['الصنف', 'الباركود', 'العبوة', 'الرصيد', 'أقرب صلاحية', 'سعر البيع', 'المورد', 'الرف', 'الحد الأدنى']; if (withCost) head = head.concat(['تكلفة العلبة', 'قيمة التكلفة']);
    var rows = [head];
    list.forEach(function (p) {
      var k = keyOf(p), n = stockOf(p), l = lim[k] || {}, m = meta[k] || {};
      var row = [p.name || '', p.barcode == null ? '' : String(p.barcode), p.pack || '', n == null ? 'غير معروف' : n, nearestExpiry(k), r2(Number(p.price) || 0), supOf(p, k), l.shelf || '', typeof l.min === 'number' ? l.min : ''];
      if (withCost) { var c = avgCost(k); row.push(c == null ? '' : c, c == null || n == null ? '' : r2(c * Math.max(0, n))); }
      rows.push(row);
    });
    return rows;
  }
  function exportDlg() {
    if (!canExport()) return;
    var all = exportList('all'), known = exportList('known'), fl = exportList('filtered');
    var m = modal(T('تصدير المخزون', 'Export stock'));
    m.innerHTML = '<div class="nx-dm"><h2>' + T('تصدير المخزون', 'Export stock') + '</h2><p>' + T('اختار اللي يتصدّر. الملف CSV بيتفتح في Excel. بدون تكلفة افتراضيًا.', 'Choose what to export. The file is CSV (opens in Excel). No cost by default.') + '</p>' +
      '<label class="nx-r"><input type="radio" name="nxxs" value="all" checked> ' + T('كل الأصناف', 'All items') + ' (<b>' + gn(all.length) + '</b>)</label>' +
      '<label class="nx-r"><input type="radio" name="nxxs" value="filtered"' + (fl.length ? '' : ' disabled') + '> ' + T('القايمة الحالية بالفلتر والبحث', 'The current list (filter + search)') + ' (<b>' + gn(fl.length) + '</b>)</label>' +
      '<label class="nx-r"><input type="radio" name="nxxs" value="known"> ' + T('الأصناف اللي رصيدها معروف بس', 'Items with a known balance only') + ' (<b>' + gn(known.length) + '</b>)</label>' +
      '<label class="nx-r"><input type="checkbox" id="nxxc"> ' + T('أضف التكلفة وقيمتها (باعتماد الحسابات، وبتتسجل)', 'Add cost and its value (accounts approval, logged)') + '</label>' +
      '<div class="nx-b"><button type="button" class="nx-p" id="nxxgo">' + T('نزّل الملف', 'Download') + '</button><button type="button" class="nx-s" data-nx610-close="1">' + T('رجوع', 'Back') + '</button></div></div>';
    var cb = $('nxxc'), go = $('nxxgo'); go.focus();
    cb.addEventListener('change', function () {
      if (!cb.checked) return;
      if (!K() || !K().door) { cb.checked = false; return; }
      var p = K().blind && !K().blind('reports') ? Promise.resolve(true) : K().door('reports');
      p.then(function (ok) { if (!ok) cb.checked = false; });
    });
    go.addEventListener('click', function () {
      var sc = (m.querySelector('input[name=nxxs]:checked') || {}).value || 'all', wc = !!cb.checked;
      if (wc && K() && K().blind && K().blind('reports')) { cb.checked = false; return; }
      var list = exportList(sc), rows = exportRows(list, wc);
      download('nova-rx-stock-' + (wc ? 'with-cost-' : 'no-cost-') + sc + '-' + today() + '.csv', rows);
      var n = rows.length - 1, lab = { all: T('كل الأصناف', 'all items'), filtered: T('القايمة الحالية', 'current list'), known: T('رصيد معروف', 'known balance') }[sc];
      toast(T('تم تنزيل ملف المخزون: ', 'Stock file downloaded: ') + gn(n) + T(' صنف — ', ' items — ') + (wc ? T('بالتكلفة', 'with cost') : T('من غير تكلفة', 'without cost')));
      try { if (K() && K().ev) K().ev('expt', { item: T('تصدير المخزون ', 'Stock export ') + (wc ? T('(بالتكلفة)', '(with cost)') : T('(بدون تكلفة)', '(no cost)')), chg: lab + ' · ' + gn(n) + T(' صنف', ' items') + ' · CSV', scope: wc ? 'reports' : 'products' }); } catch (e) { /* the log never blocks the export */ }
      closeM();
    });
  }

  /* ---------- 3. import: paste / file → difference preview → run under the stock approval ---------- */
  var IMPROWS = [];
  function splitLine(line, dl) {
    var out = [], cur = '', q = false, i, c;
    for (i = 0; i < line.length; i++) { c = line.charAt(i); if (q) { if (c === '"') { if (line.charAt(i + 1) === '"') { cur += '"'; i++; } else q = false; } else cur += c; } else if (c === '"') q = true; else if (c === dl) { out.push(cur); cur = ''; } else cur += c; }
    out.push(cur); return out.map(function (x) { return x.trim(); });
  }
  function parseImport(txt) {
    var lines = String(txt || '').replace(/^\uFEFF/, '').split(/\r?\n/).filter(function (l) { return l.trim(); });
    if (!lines.length) return [];
    var dl = lines[0].indexOf('\t') >= 0 ? '\t' : (lines[0].split(';').length > lines[0].split(',').length ? ';' : ',');
    var first = splitLine(lines[0], dl), start = 0;
    if (!/^\d{4,}$/.test(norm(first[0]).replace(/\s/g, '')) && isNaN(Number(norm(first[2] || '')))) start = 1;
    else if (/باركود|barcode/i.test(first[0])) start = 1;
    var rows = [];
    for (var i = start; i < lines.length; i++) { var c = splitLine(lines[i], dl); rows.push({ line: i + 1, barcode: norm(c[0] || '').replace(/\s/g, ''), name: String(c[1] || '').trim(), price: parseFloat(norm(c[2] || '').replace(/[^\d.\-]/g, '')), cost: c[3] != null && String(c[3]).trim() !== '' ? parseFloat(norm(c[3]).replace(/[^\d.\-]/g, '')) : null, alt: norm(c[4] || '').replace(/\s/g, ''), cat: String(c[5] || '').trim(), sup: String(c[6] || '').trim() }); }
    return rows;
  }
  /* R69: an extra barcode already used (as a main or extra barcode) by another item warns; returns that item's name */
  function altOwner(code, self) {
    var c = String(code), A = w.novaAltBarcodes, k = A && A.lookup ? A.lookup(c) : null, hit = null;
    PR().forEach(function (q) { if (!q || q === self || hit) return; if (String(q.barcode) === c || String(q.gtin || '') === c || (Array.isArray(q.barcodes) && q.barcodes.map(String).indexOf(c) >= 0 && String(q.barcode) !== String(self && self.barcode))) hit = q.name || c; });
    if (!hit && k != null && !(self && (String(self.id) === String(k) || String(self.barcode) === String(k)))) { var o = PR().filter(function (q) { return q && (String(q.id) === String(k) || String(q.barcode) === String(k)); })[0]; hit = o ? o.name : String(k); }
    return hit;
  }
  function diffImport(rows) {
    var by = {}; PR().forEach(function (p) { if (p && p.barcode != null) by[String(p.barcode).trim()] = p; });
    var seen = {}, names = {}; PR().forEach(function (p) { if (p && p.name) names[String(p.name).trim()] = p; });
    return rows.map(function (r) {
      var o = { r: r, st: '', note: '', p: null };
      if (!r.barcode) { o.st = 'bad'; o.note = T('باركود ناقص', 'Missing barcode'); return o; }
      if (seen[r.barcode]) { o.st = 'dup'; o.note = T('مكرر في الملف (اتجاهل)', 'Repeated in the file (ignored)'); return o; }
      seen[r.barcode] = 1;
      if ((!isFinite(r.price) || r.price <= 0) && (r.cat || r.sup) && by[r.barcode]) { /* R70: a category / supplier row of an existing item needs no price */
        var p0 = by[r.barcode]; o.p = p0; o.st = ((r.cat && r.cat !== String(p0.category || '').trim()) || (r.sup && r.sup !== supOf(p0, keyOf(p0)))) ? 'cls' : 'same'; return o;
      }
      if (!isFinite(r.price) || r.price <= 0) { o.st = 'bad'; o.note = T('سعر غير صحيح', 'Invalid price'); return o; }
      if (r.cost != null && (!isFinite(r.cost) || r.cost < 0)) { o.st = 'bad'; o.note = T('تكلفة غير صحيحة', 'Invalid cost'); return o; }
      var p = by[r.barcode]; o.p = p || null;
      if (r.alt) { var hit = altOwner(r.alt, p); if (hit) { o.alt = ''; o.altNote = T('الباركود الإضافي ', 'Extra barcode ') + r.alt + T(' مستخدم لصنف «', ' belongs to «') + hit + T('» — مش هيتسجّل', '» — will not be saved'); } else o.alt = r.alt; }
      if (!p) { if (!r.name) { o.st = 'bad'; o.note = T('صنف جديد من غير اسم', 'New item without a name'); return o; } o.st = 'new'; if (names[r.name]) o.note = T('نفس الاسم موجود بباركود تاني', 'Same name exists with another barcode'); return o; }
      o.st = Math.abs(Number(p.price) - r.price) > 0.004 ? 'chg' : (o.alt ? 'alt' : 'same');
      if (o.st === 'same' && ((r.cat && r.cat !== String(p.category || '').trim()) || (r.sup && r.sup !== supOf(p, keyOf(p))))) o.st = 'cls'; /* R70: only the category / supplier column changes */
      return o;
    });
  }
  var TPL = [['الباركود', 'الاسم', 'سعر البيع', 'التكلفة (اختياري)', 'باركود إضافي (اختياري)', 'التصنيف (اختياري)', 'المورد (اختياري)'], ['6221234567890', 'صنف تجريبي للاستيراد 10 أقراص', '25.50', '19.00', '6221234567891', 'مسكنات', 'مورد تجريبي']];
  function importDlg() {
    var m = modal(T('استيراد أصناف وأسعار', 'Import items and prices'));
    m.innerHTML = '<div class="nx-dm"><h2>' + T('استيراد أصناف وأسعار', 'Import items and prices') + '</h2><p>' + T('الأعمدة بالترتيب: الباركود، الاسم، سعر البيع، التكلفة (اختياري)، باركود إضافي (اختياري)، التصنيف (اختياري)، المورد (اختياري). افصل بفاصلة أو Tab. السطر الأول ممكن يكون عناوين. الصنف الجديد بيتضاف، والموجود بيتحدّث سعره بس.', 'Columns in order: barcode, name, selling price, cost (optional), extra barcode (optional). Comma or Tab separated; the first row may be headings. A new item is added; an existing one only gets its price updated.') + '</p>' +
      '<div class="nx-b" style="margin:0 0 8px"><button type="button" class="nx-s" id="nxitpl">' + T('نزّل نموذج', 'Download template') + '</button><label class="nx-s" style="display:inline-flex;align-items:center;cursor:pointer">' + T('اختار ملف', 'Choose file') + '<input type="file" id="nxifile" accept=".csv,.txt,.tsv,text/csv,text/plain" style="display:none"></label></div>' +
      '<textarea id="nxitxt" aria-label="' + E(T('الصق البيانات هنا', 'Paste the data here')) + '" placeholder="' + E(T('الصق هنا: باركود، اسم، سعر، تكلفة', 'Paste here: barcode, name, price, cost')) + '"></textarea>' +
      '<div id="nxiprev"></div><div class="nx-b"><button type="button" class="nx-p" id="nxigo" disabled>' + T('نفّذ الاستيراد', 'Run import') + '</button><button type="button" class="nx-s" data-nx610-close="1">' + T('رجوع', 'Back') + '</button></div></div>';
    var tx = $('nxitxt'), pv = $('nxiprev'), go = $('nxigo'); tx.focus();
    function show() {
      var rows = parseImport(tx.value), df = diffImport(rows); IMPROWS = df;
      var c = { new: 0, chg: 0, same: 0, dup: 0, bad: 0, alt: 0, cls: 0 }; df.forEach(function (o) { c[o.st]++; });
      if (!rows.length) { pv.innerHTML = ''; go.disabled = true; return; }
      var tag = { new: ['nx-new', T('جديد', 'New')], chg: ['nx-chg', T('سعر اتغيّر', 'Price changed')], same: ['nx-same', T('بدون تغيير', 'Unchanged')], alt: ['nx-chg', T('باركود إضافي فقط', 'Extra barcode only')], cls: ['nx-chg', T('تصنيف / مورد فقط', 'Category / supplier only')], dup: ['nx-bad', T('مكرر', 'Duplicate')], bad: ['nx-bad', T('غلط', 'Invalid')] };
      pv.innerHTML = '<div class="nx-note" role="status">' + T('المعاينة (لسه ما اتنفذش حاجة): ', 'Preview (nothing applied yet): ') + '<b>' + c.new + '</b> ' + T('جديد', 'new') + ' · <b>' + c.chg + '</b> ' + T('سعر اتغيّر', 'price changed') + ' · <b>' + c.same + '</b> ' + T('بدون تغيير', 'unchanged') + ' · <b>' + c.dup + '</b> ' + T('مكرر', 'duplicate') + ' · <b>' + c.bad + '</b> ' + T('غلط', 'invalid') + '</div>' +
        '<table><thead><tr><th>' + T('الحالة', 'Status') + '</th><th>' + T('الباركود', 'Barcode') + '</th><th>' + T('الاسم', 'Name') + '</th><th>' + T('السعر القديم', 'Old price') + '</th><th>' + T('السعر الجديد', 'New price') + '</th><th>' + T('ملاحظة', 'Note') + '</th></tr></thead><tbody>' +
        df.slice(0, 200).map(function (o) { var t = tag[o.st]; return '<tr><td><span class="nx-tag ' + t[0] + '">' + t[1] + '</span></td><td dir="ltr">' + E(o.r.barcode) + '</td><td>' + E(o.p ? o.p.name : o.r.name) + '</td><td>' + (o.p ? r2(o.p.price).toFixed(2) : '—') + '</td><td>' + (isFinite(o.r.price) ? r2(o.r.price).toFixed(2) : '—') + '</td><td>' + E([o.note, o.altNote || (o.alt ? T('+ باركود إضافي ', '+ extra barcode ') + o.alt : '')].filter(Boolean).join(' · ')) + '</td></tr>'; }).join('') + '</tbody></table>' + (df.length > 200 ? '<p>' + T('معروض أول 200 سطر من ', 'Showing the first 200 of ') + gn(df.length) + '</p>' : '');
      go.disabled = !(c.new + c.chg + c.alt + c.cls);
    }
    tx.addEventListener('input', show);
    $('nxifile').addEventListener('change', function (e) { var f = e.target.files && e.target.files[0]; if (!f) return; var fr = new FileReader(); fr.onload = function () { tx.value = String(fr.result || ''); show(); }; fr.readAsText(f, 'utf-8'); });
    $('nxitpl').addEventListener('click', function () { download('nova-rx-import-template.csv', TPL); });
    go.addEventListener('click', function () { runImport(); });
  }
  function clsApply(p, r0, why) { /* R70: the category / supplier columns of an import row (category through the catalog door, supplier in the item meta) */
    var n = 0; try {
      if (r0.cat && r0.cat !== String(p.category || '').trim()) { if (K().allowEdit) K().allowEdit(why); var rs = w.novaCatalogApi.updateItem(p.id != null ? p.id : p.barcode, { category: r0.cat }); if (rs && rs.ok) n++; }
      if (r0.sup) { var mm = metaAll(), kk = keyOf(p); if ((mm[kk] || {}).supplier !== r0.sup) { mm[kk] = Object.assign(mm[kk] || {}, { supplier: r0.sup }); localStorage.setItem('nova-rx-item-meta-v1', JSON.stringify(mm)); n++; } }
    } catch (e) { /* kept */ } return n;
  }
  function altAdd(it, code) { var A = w.novaAltBarcodes, r = A && A.add ? A.add(String(it.id || it.barcode), code) : null; return !!(r && r.ok); }
  function runImport() {
    var df = IMPROWS.filter(function (o) { return o.st === 'new' || o.st === 'chg' || o.st === 'alt' || o.st === 'cls'; }); if (!df.length || !K() || !K().act) return;
    var nn = df.filter(function (o) { return o.st === 'new'; }).length, na = df.filter(function (o) { return o.st === 'alt'; }).length, ncl = df.filter(function (o) { return o.st === 'cls'; }).length, nc = df.length - nn - na - ncl;
    K().act({ scope: 'products', noWhy: true, fresh: true, title: T('تنفيذ استيراد الأصناف', 'Run the item import'), msg: nn + T(' صنف جديد و', ' new items and ') + nc + T(' تغيير سعر. بيتسجل مين نفّذ ومين اعتمد.', ' price changes. Who ran it and who approved it is logged.') }).then(function (r) {
      if (!r) return; var C = w.novaCatalogApi, okN = 0, okC = 0, okA = 0, okK = 0, fail = [], ch = [], todo = [];
      df.forEach(function (o) {
        try {
          if (o.st === 'new') { var res = C.addItem({ barcode: o.r.barcode, name: o.r.name, price: o.r.price, category: o.r.cat || '' }); if (res && res.ok) { okN++; if (o.r.sup) okK += clsApply(res.item, { sup: o.r.sup }, T('استيراد ملف أصناف', 'Item file import')); todo.push(keyOf(res.item)); if (o.alt && altAdd(res.item, o.alt)) okA++; if (o.r.cost != null) { var mm = metaAll(), kk = keyOf(res.item); mm[kk] = Object.assign(mm[kk] || {}, { cost: o.r.cost }); localStorage.setItem('nova-rx-item-meta-v1', JSON.stringify(mm)); } } else fail.push(o.r.barcode + ': ' + ((res && res.message) || '')); }
          else if (o.st === 'cls') { var nk = clsApply(o.p, o.r, T('استيراد ملف تصنيف / مورد', 'Category / supplier file import')); if (nk) okK += nk; else fail.push(o.r.barcode + ': ' + T('التصنيف / المورد ما اتسجّلش', 'category / supplier not saved')); }
          else if (o.st === 'alt') { if (altAdd(o.p, o.alt)) okA++; else fail.push(o.r.barcode + ': ' + T('الباركود الإضافي ما اتسجّلش', 'extra barcode not saved')); }
          else { var old = o.p.price; if (K().allowEdit) K().allowEdit(T('استيراد ملف أسعار', 'Price file import'), true); var res2 = C.updateItem(o.p.barcode, { price: o.r.price }); if (res2 && res2.ok) { okC++; okK += clsApply(o.p, o.r, T('استيراد ملف أسعار', 'Price file import')); ch.push([o.p, old, o.r.price]); if (o.alt && altAdd(o.p, o.alt)) okA++; if (o.r.cost != null) { var m2 = metaAll(), k2 = keyOf(o.p); m2[k2] = Object.assign(m2[k2] || {}, { cost: o.r.cost }); localStorage.setItem('nova-rx-item-meta-v1', JSON.stringify(m2)); } } else fail.push(o.r.barcode + ': ' + ((res2 && res2.message) || '')); }
        } catch (e) { fail.push(o.r.barcode + ': ' + e.message); }
      });
      try { localStorage.setItem('nova-rx-price-upd-v1', new Date().toISOString()); } catch (e) { /* kept */ }
      try { if (K().ev) { K().ev('impt', { apx: r.ap, item: T('استيراد أصناف وأسعار', 'Item / price import'), chg: okN + T(' جديد · ', ' new · ') + okC + T(' تغيير سعر', ' price changes') + (okA ? ' · ' + okA + T(' باركود إضافي', ' extra barcodes') : '') + (okK ? ' · ' + okK + T(' تصنيف / مورد', ' category / supplier') : '') + (fail.length ? ' · ' + fail.length + T(' فشل', ' failed') : ''), scope: 'products' }); ch.forEach(function (x) { K().ev('price', { item: x[0].name, key: keyOf(x[0]), amount: x[2], from: Number(x[1]).toFixed(2), to: Number(x[2]).toFixed(2), field: T('سعر البيع', 'Selling price'), scope: 'products' }); }); } } catch (e) { /* the log never blocks the import */ }
      if (todo.length) { try { var tl = J('nova-rx-import-todo', []) || []; localStorage.setItem('nova-rx-import-todo', JSON.stringify(tl.concat(todo).slice(-5000))); } catch (e) { /* kept */ } }
      closeM(); afterWrite(); if (todo.length) setTimeout(function () { var b = d.querySelector('[data-xq="todo"]'); if (b) b.click(); }, 700);
      toast(T('تم الاستيراد: ', 'Import done: ') + okN + T(' جديد، ', ' new, ') + okC + T(' تغيير سعر', ' price changes') + (fail.length ? T(' — فشل ', ' — failed ') + fail.length : '') + (todo.length ? T(' · ' + todo.length + ' صنف جديد محتاج استكمال (رصيد / مورد): افتح «استكمال المستورد» أو استلم طلبية', ' · ' + todo.length + ' new items need completing (balance / supplier): open «Complete imported» or receive an order') : '') + T(' · تاريخ تحديث الأسعار اتحدّث', ' · price date updated'));
    });
  }


  /* ---------- 3b. R70 (Nova #5): bulk categorise / assign a supplier — search + multi-select + one approved, reasoned, logged batch ---------- */
  var CAT = { q: '', scope: 'nocat', sel: {}, keys: null, gl: '' }, CATMAX = Infinity; /* R73 (Nova): no batch cap — every selected item is applied at once, after an explicit count confirmation, with a summary of what worked and what failed and why */
  function catPool() { return PR().filter(function (p) { return p && !isTest(p); }); }
  function catMatch(p, scope, q) {
    if (CAT.keys && !CAT.keys[keyOf(p)]) return false; /* R72 (Nova #8): a group handed over from a filter — only its items */
    if (scope === 'nocat' && String(p.category || '').trim()) return false;
    if (scope === 'nosup' && supOf(p, keyOf(p))) return false;
    if (!q) return true; var hay = nameKey(p.name) + ' ' + norm(p.barcode), toks = norm(q).toLowerCase().split(/\s+/).filter(Boolean);
    return toks.every(function (t) { var k = nameKey(t); return (k && hay.indexOf(k) >= 0) || hay.indexOf(t) >= 0; });
  }
  function catDlg(grp) {
    var m = modal(T('تصنيف جماعي', 'Bulk categorise')), P = catPool(); CAT.sel = {}; CAT.keys = grp && grp.keys ? grp.keys : null; CAT.gl = grp && grp.label || ''; if (CAT.keys) { CAT.scope = 'all'; CAT.q = ''; }
    var cats = {}, sups = {}; P.forEach(function (p) { var c = String(p.category || '').trim(); if (c) cats[c] = 1; var s0 = supOf(p, keyOf(p)); if (s0) sups[s0] = 1; });
    var nNo = P.filter(function (p) { return catMatch(p, 'nocat', ''); }).length, nSup = P.filter(function (p) { return catMatch(p, 'nosup', ''); }).length;
    m.innerHTML = '<div class="nx-dm"><h2>' + T('تصنيف جماعي (تصنيف / مورد)', 'Bulk categorise (category / supplier)') + '</h2><p>' + T('اختار النطاق أو ابحث، علّم الأصناف، اكتب التصنيف و/أو المورد، وبعدين «طبّق». بيطلب اعتماد وسبب وبيتسجل في سجل المخزون. أصناف الاختبار والمؤرشفة مش بتظهر هنا.', 'Choose a scope or search, tick the items, type the category and/or supplier, then apply. It asks for approval and a reason and is logged. Test and archived items are not listed.') + '</p>' +
      '<div class="nx-b" style="margin:0 0 8px;align-items:center"><input type="text" id="nxcq" style="flex:1 1 220px" aria-label="' + E(T('بحث بالاسم أو الباركود', 'Search by name or barcode')) + '" placeholder="' + E(T('بحث بالاسم أو الباركود', 'Search by name or barcode')) + '"><select id="nxcs" aria-label="' + E(T('النطاق', 'Scope')) + '"><option value="nocat">' + T('غير مصنف', 'Uncategorised') + ' (' + gn(nNo) + ')</option><option value="nosup">' + T('بدون مورد', 'No supplier') + ' (' + gn(nSup) + ')</option><option value="all">' + T('كل الأصناف', 'All items') + ' (' + gn(P.length) + ')</option></select>' +
      '<label class="nx-r"><input type="checkbox" id="nxcall"> <span id="nxcalll"></span></label></div>' +
      (CAT.keys ? '<div class="nx-note" id="nxgn" role="status">' + T('المجموعة المفلترة: ', 'Filtered group: ') + '<b>' + gn(Object.keys(CAT.keys).length) + '</b> ' + T('صنف', 'items') + (CAT.gl ? ' — ' + E(CAT.gl) : '') + '. ' + T('اكتب التصنيف أو المورد وطبّق — بيطلب اعتماد وسبب وبيتسجل.', 'Type the category or supplier and apply — it asks for approval and a reason and is logged.') + '</div>' : '') + '<div id="nxclist"></div><div class="nx-note" id="nxcsum" role="status" hidden></div>' +
      '<datalist id="nxccl">' + Object.keys(cats).sort().map(function (c) { return '<option value="' + E(c) + '">'; }).join('') + '</datalist><datalist id="nxcsl">' + Object.keys(sups).sort().map(function (c) { return '<option value="' + E(c) + '">'; }).join('') + '</datalist>' +
      '<div class="nx-b" style="align-items:center"><input type="text" id="nxccat" list="nxccl" style="flex:1 1 160px" aria-label="' + E(T('التصنيف الجديد', 'New category')) + '" placeholder="' + E(T('التصنيف (اختياري)', 'Category (optional)')) + '"><input type="text" id="nxcsup" list="nxcsl" style="flex:1 1 160px" aria-label="' + E(T('المورد الجديد', 'New supplier')) + '" placeholder="' + E(T('المورد (اختياري)', 'Supplier (optional)')) + '"><button type="button" class="nx-p" id="nxcgo" disabled>' + T('طبّق على المحدد (0)', 'Apply to selected (0)') + '</button><button type="button" class="nx-s" data-nx610-close="1">' + T('رجوع', 'Back') + '</button></div></div>';
    $('nxcs').value = CAT.scope; $('nxcq').value = CAT.q; if (CAT.keys) catRows().slice(0, CATMAX).forEach(function (p) { CAT.sel[keyOf(p)] = 1; }); catRender(); $(CAT.keys ? 'nxccat' : 'nxcq').focus();
  }
  function catRows() { return catPool().filter(function (p) { return catMatch(p, CAT.scope, CAT.q); }); }
  function catRender() {
    var m = $('nx610M'), box = $('nxclist'); if (!m || !box) return; var rows = catRows(), shownN = Math.min(rows.length, 100);
    box.innerHTML = '<div class="nx-note" role="status" id="nxcn">' + T('النتيجة: ', 'Result: ') + '<b>' + gn(rows.length) + '</b> ' + T('صنف', 'items') + (rows.length > shownN ? T(' — معروض أول ' + shownN + ' (ضيّق البحث، أو علّم «كل النتائج»)', ' — first ' + shownN + ' shown (narrow the search, or tick «all results»)') : '') + '</div>' +
      '<div style="max-height:34vh;overflow:auto"><table><thead><tr><th></th><th>' + T('الصنف', 'Item') + '</th><th>' + T('الباركود', 'Barcode') + '</th><th>' + T('التصنيف', 'Category') + '</th><th>' + T('المورد', 'Supplier') + '</th></tr></thead><tbody>' +
      rows.slice(0, shownN).map(function (p, i) { var k = keyOf(p); return '<tr><td><input type="checkbox" data-nx610-c="' + E(k) + '" aria-label="' + E(p.name) + '"' + (CAT.sel[k] ? ' checked' : '') + '></td><td>' + E(p.name) + '</td><td dir="ltr">' + E(p.barcode) + '</td><td>' + E(p.category || T('غير مصنف', 'Uncategorised')) + '</td><td>' + E(supOf(p, k) || T('غير معروف', 'Unknown')) + '</td></tr>'; }).join('') + '</tbody></table></div>';
    catGate();
  }
  function catSelected() { var by = {}; PR().forEach(function (p) { if (p) by[keyOf(p)] = p; }); return Object.keys(CAT.sel).map(function (k) { return by[k]; }).filter(function (p) { return p && !isTest(p); }); }
  function catGate() {
    var go = $('nxcgo'), n = Object.keys(CAT.sel).length, cat = (($('nxccat') || {}).value || '').trim(), sup = (($('nxcsup') || {}).value || '').trim(), rows = catRows(), al = $('nxcall'), all = $('nxcalll');
    if (all) all.textContent = T('كل النتائج (' + gn(Math.min(rows.length, CATMAX)) + '' + ')', 'All results (' + gn(Math.min(rows.length, CATMAX)) + ')');
    if (al) al.checked = !!rows.length && rows.slice(0, CATMAX).every(function (p) { return CAT.sel[keyOf(p)]; });
    if (!go) return; go.textContent = T('طبّق على المحدد (' + gn(n) + ')', 'Apply to selected (' + gn(n) + ')'); var ok = n > 0 && n <= CATMAX && !!(cat || sup); go.disabled = !ok;
    go.title = ok ? '' : (!n ? T('علّم صنف واحد على الأقل', 'Tick at least one item') : T('اكتب تصنيف أو مورد', 'Type a category or a supplier'));
  }
  d.addEventListener('input', function (e) { var t = e.target; if (!t || !$('nxclist')) return; if (t.id === 'nxcq') { CAT.q = t.value; catRender(); } else if (t.id === 'nxccat' || t.id === 'nxcsup') catGate(); }, true);
  d.addEventListener('change', function (e) {
    var t = e.target; if (!t || !t.closest || !$('nxclist')) return;
    if (t.id === 'nxcs') { CAT.scope = t.value; catRender(); return; }
    if (t.id === 'nxcall') { var rows = catRows().slice(0, CATMAX); if (t.checked) rows.forEach(function (p) { CAT.sel[keyOf(p)] = 1; }); else rows.forEach(function (p) { delete CAT.sel[keyOf(p)]; }); catRender(); return; }
    var c = t.getAttribute && t.getAttribute('data-nx610-c'); if (c != null) { if (t.checked) CAT.sel[c] = 1; else delete CAT.sel[c]; catGate(); }
  }, true);
  d.addEventListener('click', function (e) { var t = e.target; if (t && t.closest && t.closest('#nxcgo') && !t.closest('#nxcgo').disabled) { e.stopPropagation(); runCat(); } }, true);
  function runCat() {
    var items = catSelected(), cat = (($('nxccat') || {}).value || '').trim(), sup = (($('nxcsup') || {}).value || '').trim(); if (!items.length || !(cat || sup) || !K() || !K().act) return;
    /* R73 (Nova): the confirmation says exactly how many items will change BEFORE anything runs */
    K().act({ scope: 'products', title: T('تأكيد التصنيف الجماعي', 'Confirm the bulk change'), msg: T('هيتطبق التغيير على ', 'This will change ') + gn(items.length) + T(' صنف دلوقتي', ' items now') + (cat ? '\n' + T('التصنيف الجديد: ', 'New category: ') + cat : '') + (sup ? '\n' + T('المورد الجديد: ', 'New supplier: ') + sup : '') + '\n' + items.slice(0, 5).map(function (p) { return p.name; }).join('، ') + (items.length > 5 ? ' … +' + gn(items.length - 5) : '') + '\n' + T('بعد التنفيذ هتشوف ملخص: كام صنف اتغيّر وكام فشل وليه.', 'Afterwards you get a summary: how many changed, how many failed and why.'), label: T('سبب التغيير (لازم يتكتب)', 'Reason (required)'), presets: ['تصنيف أصناف مستوردة', 'تصحيح تصنيف'], ok: T('أكّد وطبّق على ' + gn(items.length), 'Confirm and apply to ' + gn(items.length)) }).then(function (r) {
      if (!r) return; var C = w.novaCatalogApi, okC = 0, okS = 0, same = 0, fail = 0, why = {}, mm = metaAll(), at = 0, sm = $('nxcsum'), go = $('nxcgo'); if (go) go.disabled = true;
      var od = w.dispatchEvent, held = 0; try { w.dispatchEvent = function (e) { if (e && e.type === 'nova-catalog') { held++; return true; } return od.apply(w, arguments); }; } catch (e0) { od = null; } /* one catalogue refresh at the end, not one per item (4,395 refreshes took minutes) */
      function release() { if (od) { try { w.dispatchEvent = od; } catch (e1) { /* kept */ } od = null; if (held) { try { w.dispatchEvent(new CustomEvent('nova-catalog')); } catch (e2) { /* kept */ } } } }
      function bad(m) { fail++; m = String(m || T('سبب غير معروف', 'Unknown reason')); why[m] = (why[m] || 0) + 1; }
      function chunk() {
        var end = Math.min(items.length, at + 150); if (sm) { sm.hidden = false; sm.textContent = T('جاري التطبيق… ', 'Applying… ') + gn(at) + ' / ' + gn(items.length); }
        for (; at < end; at++) {
          var p = items[at];
          try {
            if (cat) { if (String(p.category || '').trim() === cat) same++; else { if (K().allowEdit) K().allowEdit(r.why); var rs = C.updateItem(p.id != null ? p.id : p.barcode, { category: cat }); if (rs && rs.ok) okC++; else bad(rs && rs.message); } }
            if (sup) { var kk = keyOf(p); mm[kk] = Object.assign(mm[kk] || {}, { supplier: sup }); okS++; }
          } catch (e) { bad(e && e.message); }
        }
        if (at < items.length) { setTimeout(chunk, 0); return; }
        release();
        if (okS) { try { localStorage.setItem('nova-rx-item-meta-v1', JSON.stringify(mm)); } catch (e) { fail += okS; why[T('تعذّر حفظ المورد على الجهاز', 'Saving the supplier on this device failed')] = okS; okS = 0; } }
        var rsn = Object.keys(why).map(function (m) { return m + ' (' + gn(why[m]) + ')'; }).join('، ');
        var sum = T('الملخص: اتعيّن ', 'Summary: assigned ') + gn(Math.max(okC, okS)) + T(' من ', ' of ') + gn(items.length) + (same ? T(' · ' + gn(same) + ' كانوا بنفس التصنيف أصلًا', ' · ' + gn(same) + ' already had it') : '') + T(' · فشل ', ' · failed ') + gn(fail) + (rsn ? T(' — السبب: ', ' — reason: ') + rsn : '');
        try { if (K().ev) K().ev('cat', { apx: r.ap, item: T('تصنيف جماعي', 'Bulk categorise'), why: r.why, chg: gn(items.length) + T(' صنف', ' items') + (cat ? ' · ' + T('التصنيف «', 'category «') + cat + '»' : '') + (sup ? ' · ' + T('المورد «', 'supplier «') + sup + '»' : '') + ' · ' + sum, scope: 'products' }); } catch (e) { /* the log never blocks */ }
        toast(sum); afterWrite(); try { IDXRESET(); } catch (e) { /* kept */ }
        CAT.sel = {}; var c1 = $('nxccat'), c2 = $('nxcsup'); if (c1) c1.value = ''; if (c2) c2.value = ''; catRender(); sm = $('nxcsum'); if (sm) { sm.hidden = false; sm.textContent = sum; }
      }
      chunk();
    });
  }
  function IDXRESET() { if (w.novaItemMeta && w.novaItemMeta.refresh) w.novaItemMeta.refresh(); }

  /* ---------- 8. duplicates: broader detection, merge under approval + reason, ignore a group ---------- */
  var IGK = 'nova-rx-dup-ignored-v1';
  function nameKey(s) { return norm(s).toLowerCase().replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[^a-z0-9\u0621-\u064A]+/g, ''); }
  var DGC = null, DGS = '';
  function dupGroups() { var sg = PR().length + '|' + (PR()[0] && PR()[0].id) + '|' + (PR()[PR().length - 1] && PR()[PR().length - 1].id) + '|' + (localStorage.getItem(IGK) || '').length + '|' + showTest(); if (DGC && DGS === sg) return DGC; DGC = dupGroups0(); DGS = sg; return DGC; }
  function dupGroups0() {
    var ig = J(IGK, []) || [], igs = {}; ig.forEach(function (x) { igs[x] = 1; });
    var P = PR().filter(function (p) { return p && !isTest(p); }), groups = [], used = {};
    function add(why, key, items) { if (items.length < 2) return; var sig = items.map(function (p) { return keyOf(p); }).sort().join('|'); if (igs[sig]) return; var ids = items.map(function (p) { return String(p.id != null ? p.id : keyOf(p)); }); if (ids.every(function (i) { return used[i]; })) return; ids.forEach(function (i) { used[i] = 1; }); groups.push({ why: why, key: key, items: items, sig: sig }); }
    var byB = {}; P.forEach(function (p) { var b = String(p.barcode == null ? '' : p.barcode).trim(); if (b) (byB[b] = byB[b] || []).push(p); });
    Object.keys(byB).forEach(function (k) { add('barcode', k, byB[k]); });
    var byNP = {}; P.forEach(function (p) { var k = nameKey(p.name) + '|' + nameKey(p.pack || ''); if (nameKey(p.name).length > 2) (byNP[k] = byNP[k] || []).push(p); });
    Object.keys(byNP).forEach(function (k) { add('namepack', k, byNP[k]); });
    var byN = {}; P.forEach(function (p) { var k = nameKey(p.name); if (k.length > 3) (byN[k] = byN[k] || []).push(p); });
    Object.keys(byN).forEach(function (k) { add('name', k, byN[k]); });
    return groups;
  }
  var DUPG = [];
  function dupsDlg() {
    DUPG = dupGroups(); var m = modal(T('مكرر محتمل', 'Possible duplicates'));
    var why = { barcode: T('نفس الباركود', 'Same barcode'), namepack: T('نفس الاسم والعبوة', 'Same name and pack'), name: T('نفس الاسم (العبوة مختلفة أو غير مكتوبة)', 'Same name (pack differs or is missing)') };
    var gs = DUPG.slice(0, 40).map(function (g, gi) {
      var best = 0, bn = -1; g.items.forEach(function (p, i) { var n = stockOf(p) || 0; if (n > bn) { bn = n; best = i; } });
      var pm = {}; g.items.forEach(function (p) { var pv = r2(p.price); (pm[pv.toFixed(2)] = pm[pv.toFixed(2)] || []).push(p.name); }); var pks = Object.keys(pm).sort(function (a, b) { return a - b; }), pconf = pks.length > 1, pmax = Number(pks[pks.length - 1]), pmin = Number(pks[0]), ratio = pmin > 0 ? pmax / pmin : 999, big = pconf && (ratio >= 1.5 || pmin <= 0);
      var pw = pconf ? '<div class="nx-note" data-nx-pw="' + gi + '" style="border:1px solid #d99a00;background:#fff7e0;color:#6b4a00"><b>' + T('تنبيه: الأسعار مختلفة في نفس المجموعة', 'Warning: different prices in this group') + '</b> — ' + T('اختار السعر اللي يفضل للصنف بعد الدمج:', 'choose the price the merged item keeps:') + pks.map(function (k) { return '<label class="nx-r"><input type="radio" name="nxdpp' + gi + '" value="' + k + '"> <b>' + k + '</b> <small>(' + E(pm[k].join('، ')) + ')</small></label>'; }).join('') + (big ? '<label class="nx-r" style="color:#8a1c1c"><input type="checkbox" data-nx-big="' + gi + '"> ' + T('فرق السعر كبير (', 'The price gap is large (') + (ratio >= 999 ? T('سعر صفر', 'a zero price') : '×' + (Math.round(ratio * 10) / 10)) + T(') وأنا متأكد إنه مقصود', ') and I confirm it is intended') + '</label>' : '') + '</div>' : '';
      return '<div class="nx-g" data-g="' + gi + '" data-nx-pc="' + (pconf ? (big ? 2 : 1) : 0) + '"><div style="color:#566270;font-size:13px">' + E(why[g.why]) + '</div>' + g.items.map(function (p, i) { var n = stockOf(p); return '<label class="nx-r"><input type="radio" name="nxdp' + gi + '" value="' + i + '"' + (i === best ? ' checked' : '') + '> <span><b>' + E(p.name) + '</b> <small dir="ltr">' + E(p.barcode || T('بدون باركود', 'no barcode')) + '</small> · ' + r2(p.price).toFixed(2) + ' · ' + T('رصيد ', 'stock ') + (n == null ? T('غير معروف', 'unknown') : gn(n)) + '</span></label>'; }).join('') +
        pw + '<div class="nx-b"><button type="button" class="nx-p" data-nx610-merge="' + gi + '"' + (pconf ? ' disabled title="' + E(T('اختار السعر الباقي الأول', 'Choose the surviving price first')) + '"' : '') + '>' + T('ادمج في الصنف المختار', 'Merge into the chosen item') + '</button><button type="button" class="nx-s" data-nx610-ign="' + gi + '">' + T('تجاهل المجموعة', 'Ignore this group') + '</button></div></div>';
    }).join('');
    m.innerHTML = '<div class="nx-dm"><h2>' + T('مكرر محتمل', 'Possible duplicates') + ' (' + DUPG.length + ')</h2><p>' + T('اختار الصنف الأساسي في كل مجموعة. الدمج: الرصيد والتشغيلات والباركودات بتنتقل للأساسي، والصنف المدموج بيتأرشف (مش بيتمسح) وتقدر ترجعه من «مؤرشف». بيحتاج اعتماد وسبب وبيتسجل.', 'Choose the primary item in each group. Merge: balance, lots and barcodes move to it; the merged item is archived (not deleted) and can be restored from «Archived». Needs approval and a reason, and is logged.') + '</p>' + (gs || '<div class="nx-note">' + T('مفيش مكرر محتمل.', 'No possible duplicates.') + '</div>') + (DUPG.length > 40 ? '<p>' + T('معروض أول 40 مجموعة.', 'Showing the first 40 groups.') + '</p>' : '') + '<div class="nx-b"><button type="button" class="nx-s" data-nx610-close="1">' + T('رجوع', 'Back') + '</button></div></div>';
    var f = m.querySelector('button'); if (f) f.focus();
    function dgate() { [].slice.call(m.querySelectorAll('.nx-g[data-nx-pc]')).forEach(function (g) { var lv = Number(g.getAttribute('data-nx-pc')), b = g.querySelector('[data-nx610-merge]'); if (!b || !lv) return; var ok = !!g.querySelector('input[name^=nxdpp]:checked') && (lv < 2 || !!(g.querySelector('[data-nx-big]') || {}).checked); b.disabled = !ok; b.title = ok ? '' : T(lv > 1 ? 'اختار السعر الباقي وأكّد فرق السعر الكبير' : 'اختار السعر الباقي الأول', lv > 1 ? 'Choose the surviving price and confirm the large gap' : 'Choose the surviving price first'); }); }
    if (m.__nxdg) m.removeEventListener('change', m.__nxdg); m.__nxdg = dgate; m.addEventListener('change', dgate); dgate();
  }
  function freshAp(title, msg) { /* R91: a selling-price change asks its own approval at the moment of saving, from someone other than the cashier */ var K0 = K(); return K0 && K0.fresh ? K0.fresh({ scope: 'products', title: title, msg: msg }) : Promise.resolve(null); }
  function mergeGroup(gi) {
    var g = DUPG[gi], m = $('nx610M'); if (!g || !m || !K() || !K().act) return;
    var sel = m.querySelector('input[name=nxdp' + gi + ']:checked'), pi = sel ? Number(sel.value) : 0, prim = g.items[pi], others = g.items.filter(function (p, i) { return i !== pi; });
    var tot = others.reduce(function (s, p) { return s + (stockOf(p) || 0); }, 0);
    var pc = m.querySelector('.nx-g[data-g="' + gi + '"] input[name=nxdpp' + gi + ']:checked'), keepP = pc ? Number(pc.value) : null, gEl = m.querySelector('.nx-g[data-g="' + gi + '"]'), lvl = gEl ? Number(gEl.getAttribute('data-nx-pc')) : 0;
    if (lvl && keepP == null) { toast(T('اختار السعر اللي يفضل بعد الدمج الأول.', 'Choose the surviving price first.')); return; }
    if (lvl > 1 && !(gEl.querySelector('[data-nx-big]') || {}).checked) { toast(T('فرق السعر كبير: أكّد إنه مقصود الأول.', 'The price gap is large: confirm it is intended first.')); return; }
    K().act({ scope: 'products', title: T('دمج أصناف مكررة', 'Merge duplicate items'), msg: T('الأساسي: ', 'Primary: ') + prim.name + '\n' + T('هيتدمج فيه: ', 'Merged into it: ') + others.map(function (p) { return p.name; }).join('، ') + '\n' + T('الرصيد المنقول: ', 'Balance moved: ') + gn(tot) + (keepP != null ? '\n' + T('السعر الباقي بعد الدمج: ', 'Price kept after the merge: ') + keepP.toFixed(2) + (Math.abs(keepP - r2(prim.price)) > 0.004 ? T(' (بدل ', ' (instead of ') + r2(prim.price).toFixed(2) + ')' : '') : ''), label: T('سبب الدمج (لازم يتكتب)', 'Reason for merging (required)'), presets: ['نفس الصنف اتسجّل مرتين', 'باركود تاني لنفس الصنف'], ok: T('ادمج', 'Merge') }).then(function (r) { return r && keepP != null && Math.abs(keepP - r2(prim.price)) > 0.004 ? freshAp(T('اعتماد طازج لتغيير سعر البيع (دمج)', 'Fresh approval for a selling-price change (merge)'), prim.name + '\n' + T('سعر البيع: من ', 'Selling price: from ') + r2(prim.price).toFixed(2) + T(' إلى ', ' to ') + keepP.toFixed(2) + ' ج.م').then(function (fa) { if (!fa) toast(T('الدمج ما اتمّش: اعتماد تغيير السعر اتلغى.', 'Merge not done: the price approval was declined.')); return fa ? r : null; }) : r; }).then(function (r) {
      if (!r) return; var S = w.novaStock, kP = keyOf(prim), moved = 0, bcs = [];
      others.forEach(function (o) {
        var kO = keyOf(o), q = 0;
        try { lotsOf(kO).forEach(function (l) { var oh = Number(l.onHand) || 0; if (oh > 0 && S && S.addLot) { var rr = S.addLot({ key: kP, name: prim.name, lot: l.lot || 'MERGE', expiry: l.expiry, qty: oh, cost: Number(l.cost) > 0 ? Number(l.cost) : undefined }); if (rr && rr.ok !== false) { q += oh; } } }); } catch (e) { /* kept */ }
        var base = stockOf(o); if (!q && base) { try { if (S && S.addLot) S.addLot({ key: kP, name: prim.name, lot: 'MERGE-' + today(), expiry: null, qty: base }); q = base; } catch (e) { /* kept */ } }
        moved += q;
        var bc = String(o.barcode == null ? '' : o.barcode).trim();
        if (K().archive && K().archive(o, kO, T('اندمج في: ', 'Merged into: ') + prim.name + ' — ' + r.why)) { if (bc && bc !== String(prim.barcode)) { bcs.push(bc); try { var al = J('nova-rx-alt-barcodes', []) || []; if (!al.some(function (a) { return a && a.code === bc; })) { al.push({ itemKey: String(prim.id != null ? prim.id : kP), code: bc, addedAt: new Date().toISOString(), addedBy: (K().who ? K().who() : '') }); localStorage.setItem('nova-rx-alt-barcodes', JSON.stringify(al)); } } catch (e) { /* kept */ } } }
        try { K().ev('merge', { item: o.name, key: kO, why: r.why, chg: T('اندمج في «', 'Merged into «') + prim.name + T('» · رصيد منقول ', '» · balance moved ') + gn(q) }); } catch (e) { /* kept */ }
      });
      try { K().ev('merge', { item: prim.name, key: kP, why: r.why, chg: T('استقبل دمج ', 'Received merge of ') + others.length + T(' صنف · رصيد +', ' item(s) · balance +') + gn(moved) + (bcs.length ? T(' · باركودات إضافية: ', ' · extra barcodes: ') + bcs.join('، ') : '') }); } catch (e) { /* kept */ }
      if (keepP != null && Math.abs(keepP - r2(prim.price)) > 0.004) { try { var C = w.novaCatalogApi, oldP = r2(prim.price); if (K().allowEdit) K().allowEdit(T('دمج مكرر: السعر الباقي', 'Duplicate merge: surviving price'), true); var up = C.updateItem(prim.id != null ? prim.id : prim.barcode, { price: keepP }); if (up && up.ok) K().ev('price', { item: prim.name, key: kP, amount: keepP, from: oldP.toFixed(2), to: keepP.toFixed(2), field: T('سعر البيع (دمج مكرر)', 'Selling price (duplicate merge)'), scope: 'products' }); } catch (e) { /* the merge itself is kept */ } }
      toast(T('تم الدمج في: ', 'Merged into: ') + prim.name + T(' — الرصيد +', ' — balance +') + gn(moved) + (keepP != null ? T(' — السعر الباقي ', ' — price kept ') + keepP.toFixed(2) : ''));
      afterWrite(); setTimeout(dupsDlg, 60);
    });
  }
  function ignoreGroup(gi) {
    var g = DUPG[gi]; if (!g || !K() || !K().act) return;
    K().act({ scope: 'products', title: T('تجاهل مجموعة مكررة', 'Ignore a duplicate group'), msg: g.items.map(function (p) { return p.name; }).join('، '), label: T('سبب التجاهل (لازم يتكتب)', 'Reason (required)'), presets: ['أصناف مختلفة فعلًا', 'عبوات مختلفة'], ok: T('تجاهل', 'Ignore') }).then(function (r) {
      if (!r) return; var L = J(IGK, []) || []; L.push(g.sig); try { localStorage.setItem(IGK, JSON.stringify(L)); } catch (e) { /* kept */ }
      try { K().ev('dupign', { item: g.items[0].name, why: r.why, chg: g.items.length + T(' أصناف اتعلّمت «مش مكرر»', ' items marked «not duplicate»') }); } catch (e) { /* kept */ }
      setTimeout(dupsDlg, 60); afterWrite();
    });
  }
  d.addEventListener('click', function (e) { var t = e.target; if (!t || !t.closest) return; var a = t.closest('[data-nx610-merge]'); if (a) { mergeGroup(Number(a.getAttribute('data-nx610-merge'))); return; } a = t.closest('[data-nx610-ign]'); if (a) ignoreGroup(Number(a.getAttribute('data-nx610-ign'))); }, false);

  /* ---------- 13. expiry actions (return to supplier with a value / destroy with a witness / clearance price) ---------- */
  function lotState(l) { return l.expired ? 'exp' : (l.nearExpiry ? 'near' : 'ok'); }
  function expRows(keyOnly, horizon) {
    var rows = [], seen = {}, S = w.novaStock; if (!S) return rows;
    PR().forEach(function (p) {
      if (!p || isTest(p) && !showTest()) return; var k = keyOf(p); if (seen[k] || (keyOnly && k !== keyOnly)) return; seen[k] = 1;
      var ls = lotsOf(k).filter(function (l) { return Number(l.onHand) > 0; }).sort(function (a, b) { return String(a.expiry || '9999') < String(b.expiry || '9999') ? -1 : 1; });
      var fi = -1; ls.forEach(function (l, i) { if (fi < 0 && !l.expired) fi = i; }); ls.forEach(function (l, i) { var st = lotState(l), dl = l.unknownExpiry ? null : Number(l.daysLeft); if (keyOnly || st === 'exp' || (dl != null && dl <= (horizon || 90))) rows.push({ p: p, key: k, lot: l, st: st, dl: dl, fefo: i === fi && ls.length > 1 }); });
    });
    return rows;
  }
  var EXR = [];
  function expiryDlg(keyOnly) {
    EXR = expRows(keyOnly, 60); var m = modal(T('إجراءات الصلاحية', 'Expiry actions'));
    var rows = EXR.slice(0, 150).map(function (r, i) {
      var l = r.lot, stT = r.st === 'exp' ? T('منتهي — مش للبيع', 'Expired — not for sale') : (r.dl != null ? T('باقي ', '') + r.dl + T(' يوم', ' days') : T('غير معروف', 'unknown'));
      return '<tr><td><input type="checkbox" data-nx610-x="' + i + '" aria-label="' + E(r.p.name) + '"' + (r.st === 'exp' ? ' checked' : '') + '></td><td>' + E(r.p.name) + (r.fefo ? ' <span class="nx-tag nx-new">' + T('يُباع أولًا (FEFO)', 'sell first (FEFO)') + '</span>' : '') + '</td><td dir="ltr">' + E(l.lot || '—') + '</td><td dir="ltr">' + E(l.expiry || '—') + '</td><td>' + stT + '</td><td>' + gn(l.onHand) + '</td><td><input type="number" class="nx-xq" data-nx610-q="' + i + '" min="1" max="' + Math.floor(Number(l.onHand) || 0) + '" step="1" value="' + Math.floor(Number(l.onHand) || 0) + '" aria-label="' + E(T('الكمية المنفّذة', 'Quantity to process')) + '" style="width:76px"></td>' + (costOn() ? '<td>' + (Number(l.cost) > 0 ? r2(l.cost).toFixed(2) : '—') + '</td>' : '') + '</tr>';
    }).join('');
    m.innerHTML = '<div class="nx-dm"><h2>' + T('إجراءات الصلاحية', 'Expiry actions') + ' (' + EXR.length + ')</h2><p>' + T('اختار التشغيلات واختار الإجراء. كلها باعتماد المخزون وسبب وبتتسجل. المنتهي رصيده مش بيتباع ومش بيدخل في رصيد الصنف.', 'Pick the lots and the action. All need the stock approval and a reason and are logged. Expired balance is not sold and not part of the item balance.') + '</p>' +
      (rows ? '<table><thead><tr><th></th><th>' + T('الصنف', 'Item') + '</th><th>' + T('التشغيلة', 'Lot') + '</th><th>' + T('الصلاحية', 'Expiry') + '</th><th>' + T('الحالة', 'Status') + '</th><th>' + T('الرصيد', 'On hand') + '</th><th>' + T('الكمية المنفّذة', 'Qty to process') + '</th>' + (costOn() ? '<th>' + T('تكلفة العلبة', 'Unit cost') + '</th>' : '') + '</tr></thead><tbody>' + rows + '</tbody></table>' : '<div class="nx-note">' + T('مفيش تشغيلات منتهية أو قريبة.', 'No expired or near-expiry lots.') + '</div>') +
      '<div class="nx-g"><label class="nx-r">' + T('الإجراء', 'Action') + ' <select id="nxxa"><option value="ret">' + T('مرتجع للمورد', 'Return to supplier') + '</option><option value="dst">' + T('إتلاف', 'Destroy') + '</option><option value="clr">' + T('تخفيض تصفية', 'Clearance price') + '</option></select></label>' +
      '<div id="nxxf"></div></div><div class="nx-b"><button type="button" class="nx-p" id="nxxgo2"' + (rows ? '' : ' disabled') + '>' + T('نفّذ على المحدد', 'Run on selected') + '</button><button type="button" class="nx-s" data-nx610-close="1">' + T('رجوع', 'Back') + '</button></div></div>';
    var sel = $('nxxa'), f = $('nxxf');
    function form() {
      var v = sel.value, sup = ''; if (EXR[0]) { sup = supOf(EXR[0].p || EXR[0], EXR[0].key); }
      f.innerHTML = v === 'ret' ? '<label class="nx-r">' + T('المورد', 'Supplier') + ' <input type="text" id="nxxsup" value="' + E(sup) + '"></label><label class="nx-r">' + T('قيمة المرتجع / الرصيد الدائن (ج.م)', 'Return value / supplier credit (EGP)') + ' <input type="number" step="0.01" min="0" id="nxxval" placeholder="' + E(T('افتراضي: الكمية × التكلفة', 'default: qty × cost')) + '"></label>'
        : v === 'dst' ? '<label class="nx-r">' + T('اسم الشاهد', 'Witness name') + ' <input type="text" id="nxxwit" value="' + E((K() && K().apOf ? K().apOf('products').n : '') || '') + '"></label>'
        : '<label class="nx-r">' + T('نسبة التخفيض %', 'Discount %') + ' <input type="number" min="1" max="90" step="1" id="nxxpct" value="30"></label><div class="nx-note">' + T('السعر الجديد بيتطبق على الصنف كله (مش على التشغيلة لوحدها) لحد ما تغيّره يدويًا.', 'The new price applies to the whole item (not to the lot alone) until you change it by hand.') + '</div>';
    }
    sel.addEventListener('change', form); form(); $('nxxgo2').addEventListener('click', runExpiry);
    /* R69 (Nova): «نفّذ على المحدد» stays disabled until at least one lot is ticked with a valid quantity and the action's own field is filled */
    function gate() {
      var go = $('nxxgo2'); if (!go) return; var ok = false, n = 0;
      [].slice.call(m.querySelectorAll('[data-nx610-x]:checked')).forEach(function (c) { var i = c.getAttribute('data-nx610-x'), r = EXR[Number(i)], qi = m.querySelector('[data-nx610-q="' + i + '"]'), mx = r ? Math.floor(Number(r.lot.onHand) || 0) : 0, qv = qi ? Number(qi.value) : mx; n++; if (r && qv >= 1 && qv <= mx && Math.floor(qv) === qv) ok = true; });
      var v = ($('nxxa') || {}).value; if (v === 'ret' && !(($('nxxsup') || {}).value || '').trim()) ok = false; if (v === 'dst' && !(($('nxxwit') || {}).value || '').trim()) ok = false; if (v === 'clr') { var pc = Number(($('nxxpct') || {}).value); if (!(pc >= 1 && pc <= 90)) ok = false; }
      go.disabled = !ok; go.title = ok ? '' : (n ? T('كمل الكمية / بيانات الإجراء', 'Complete the quantity / action fields') : T('اختار تشغيلة وكمية صحيحة الأول', 'Pick a lot and a valid quantity first'));
    }
    if (m.__nxg) { m.removeEventListener('input', m.__nxg); m.removeEventListener('change', m.__nxg); } m.__nxg = gate; m.addEventListener('input', gate); m.addEventListener('change', gate); gate();
  }
  function runExpiry() {
    var m = $('nx610M'), act = $('nxxa').value, picked = [].slice.call(m.querySelectorAll('[data-nx610-x]:checked')).map(function (c) { var i = Number(c.getAttribute('data-nx610-x')), r = EXR[i]; if (!r) return null; var qi = m.querySelector('[data-nx610-q="' + i + '"]'), mx = Math.floor(Number(r.lot.onHand) || 0), qv = qi ? Math.floor(Number(qi.value)) : mx; return { p: r.p, key: r.key, lot: r.lot, st: r.st, dl: r.dl, fefo: r.fefo, q: qv, mx: mx }; }).filter(Boolean);
    var badQ = picked.filter(function (x) { return !(x.q >= 1 && x.q <= x.mx); });
    if (badQ.length) { toast(T('الكمية لازم تكون من 1 لحد رصيد التشغيلة (' + badQ[0].mx + ').', 'Quantity must be between 1 and the lot balance (' + badQ[0].mx + ').')); return; }
    if (!picked.length || !K() || !K().act) return;
    var label = { ret: T('مرتجع للمورد', 'Return to supplier'), dst: T('إتلاف تشغيلات', 'Destroy lots'), clr: T('تخفيض تصفية', 'Clearance price') }[act];
    var sup = (($('nxxsup') || {}).value || '').trim(), val = ($('nxxval') || {}).value, wit = (($('nxxwit') || {}).value || '').trim(), pct = Number(($('nxxpct') || {}).value);
    if (act === 'ret' && !sup) { toast(T('اكتب اسم المورد.', 'Enter the supplier name.')); return; }
    if (act === 'dst' && !wit) { toast(T('اكتب اسم الشاهد.', 'Enter the witness name.')); return; }
    if (act === 'clr' && !(pct >= 1 && pct <= 90)) { toast(T('نسبة التخفيض من 1 إلى 90.', 'Discount between 1 and 90.')); return; }
    K().act({ scope: 'products', title: label, msg: picked.map(function (r) { return r.p.name + ' · ' + (r.lot.lot || '—') + ' · ' + gn(r.q) + (r.q < r.mx ? ' / ' + gn(r.mx) : ''); }).slice(0, 6).join('\n') + (picked.length > 6 ? '\n… +' + (picked.length - 6) : ''), label: T('السبب (لازم يتكتب)', 'Reason (required)'), presets: act === 'ret' ? ['منتهي الصلاحية', 'قريب الانتهاء بمرتجع متفق عليه'] : act === 'dst' ? ['منتهي الصلاحية', 'تالف'] : ['قريب الانتهاء'], ok: T('نفّذ', 'Run') }).then(function (r) { return r && act === 'clr' ? freshAp(T('اعتماد طازج لتخفيض سعر البيع', 'Fresh approval for a selling-price cut'), picked.slice(0, 6).map(function (x) { return x.p.name + ': ' + r2(Number(x.p.price) || 0).toFixed(2) + ' → ' + r2((Number(x.p.price) || 0) * (1 - pct / 100)).toFixed(2); }).join('\n')).then(function (fa) { if (!fa) toast(T('التخفيض ما اتنفّذش: الاعتماد اتلغى.', 'Not applied: the approval was declined.')); return fa ? r : null; }) : r; }).then(function (r) {
      if (!r) return; var done = 0, valSum = 0, err = '';
      try {
        if (act === 'ret') {
          var tot = picked.reduce(function (s, x) { return s + x.q * (Number(x.lot.cost) || 0); }, 0), want = val === '' || val == null ? tot : Number(val), ratio = tot > 0 ? want / tot : 1;
          var lines = picked.map(function (x) { var q = x.q, c = Number(x.lot.cost) || 0; return { key: x.key, code: String(x.p.barcode || x.key), name: x.p.name, lot: x.lot.lot, expiry: x.lot.expiry, qty: q, cost: tot > 0 ? r2(c * ratio) : (q ? r2(want / q / picked.length) : 0) }; }).filter(function (l) { return l.qty > 0 && l.lot && l.expiry; });
          if (!lines.length) throw new Error(T('تشغيلة من غير رقم أو صلاحية.', 'A lot without number or expiry.'));
          w.novaSupplierReturns.save({ supplier: sup, reason: r.why, note: r.why, lines: lines }); done = lines.length; valSum = lines.reduce(function (s, l) { return s + l.qty * l.cost; }, 0);
          picked.forEach(function (x) { K().ev('retsup', { item: x.p.name, key: x.key, why: r.why, amount: valSum, chg: T('مرتجع للمورد «', 'Returned to «') + sup + T('» · تشغيلة ', '» · lot ') + (x.lot.lot || '—') + ' · ' + gn(x.q) + T(' علبة', ' packs') + (costOn() ? T(' · القيمة الكلية ', ' · total value ') + r2(valSum).toFixed(2) : '') }); });
        } else if (act === 'dst') {
          var byLot = picked.filter(function (x) { return x.st === 'exp'; });
          if (!byLot.length) throw new Error(T('الإتلاف للمنتهي بس.', 'Destruction is for expired lots only.'));
          w.novaDestruction.create({ witnesses: [wit], note: r.why, reason: r.why, lines: byLot.map(function (x) { return { key: x.key, lot: x.lot.lot, expiry: x.lot.expiry, qty: x.q }; }) });
          done = byLot.length; byLot.forEach(function (x) { K().ev('destroy', { item: x.p.name, key: x.key, why: r.why, amount: r2(x.q * (Number(x.lot.cost) || 0)), chg: T('إتلاف تشغيلة ', 'Lot destroyed ') + (x.lot.lot || '—') + ' · ' + gn(x.q) + T(' · الشاهد ', ' · witness ') + wit }); });
        } else {
          var seen = {}; picked.forEach(function (x) { if (seen[x.key]) return; seen[x.key] = 1; var old = Number(x.p.price) || 0, np = r2(old * (1 - pct / 100)); if (np <= 0) return; if (K().allowEdit) K().allowEdit(r.why, true); var rs = w.novaCatalogApi.updateItem(x.p.barcode || x.key, { price: np }); if (rs && rs.ok) { done++; K().ev('clear', { item: x.p.name, key: x.key, why: r.why, amount: np, chg: T('تخفيض تصفية ', 'Clearance ') + pct + '% · ' + old.toFixed(2) + ' → ' + np.toFixed(2) }); } else err = (rs && rs.message) || ''; });
        }
      } catch (e) { err = e && e.message ? e.message : String(e); }
      toast(err && !done ? err : label + ': ' + done + T(' تشغيلة/صنف', ' lot/item(s)') + (act === 'ret' && costOn() ? T(' · القيمة ', ' · value ') + r2(valSum).toFixed(2) : ''));
      if (done) { closeM(); afterWrite(); }
    });
  }
  /* ---------- 11. item window extras: data, alternatives, price history, expiry actions, movement export / print ---------- */
  var ICSS = '#nx610Sec{margin:10px 0;border-top:1px solid #e2e6ec;padding-top:8px;color:#1d1d1f;font:500 14px/1.6 Cairo,sans-serif}#nx610Sec h3{margin:6px 0;font:800 15px Cairo,sans-serif}#nx610Sec summary{cursor:pointer;font:700 14.5px Cairo,sans-serif;padding:6px 0}' +
    '#nx610Sec .nx-fg{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:8px}#nx610Sec label{display:flex;flex-direction:column;gap:2px;font-size:12.5px;color:#566270}#nx610Sec input{background:#fff;color:#1d1d1f;border:1px solid #cdd3da;border-radius:8px;padding:6px 8px;min-height:36px;font:500 14px Cairo,sans-serif}' +
    '#nx610Sec button{min-height:36px;padding:0 12px;border-radius:9px;border:1px solid #cdd3da;background:#f0f2f5;color:#1d1d1f;font:700 13.5px Cairo,sans-serif;cursor:pointer;margin:4px 4px 4px 0}#nx610Sec button.nx-pp{background:#15803d;border-color:#15803d;color:#fff}' +
    '#nx610Sec table{width:100%;border-collapse:collapse;font-size:13.5px}#nx610Sec th,#nx610Sec td{text-align:start;padding:4px 8px;border-bottom:1px solid #e2e6ec}#nx610Sec .nx-alt{cursor:pointer;color:#0b5cad;background:none;border:0;text-decoration:underline;padding:0;min-height:0}' +
    '#nx610Sec .nx-tag{display:inline-block;padding:0 8px;border-radius:999px;font-size:12px;font-weight:700;background:#14532d;color:#dcfce7}#nx610Sec .nx-tag.nx-bad{background:#7f1d1d;color:#fde2e2}#nx610Sec .nx-tag.nx-chg{background:#7a4a00;color:#fef3c7}';
  function dlgProduct(dlg) {
    var bc = (dlg.querySelector('.nova-ic-meta strong') || {}).textContent || '', P = PR(), p = null; bc = String(bc).trim();
    if (bc) p = P.filter(function (x) { return x && String(x.barcode).trim() === bc; })[0] || null;
    if (!p) { var t = ((dlg.querySelector('.nova-ic-title') || {}).textContent || '').trim(); p = P.filter(function (x) { return x && String(x.name).trim() === t; })[0] || null; }
    return p;
  }
  ICSS += '#nx610Sec .nx-tag.nx-chg{background:#fef3c7;color:#6b4300;border:1px solid #d99a2b}#nx610Sec .nx-altfl{display:flex;flex-wrap:wrap;gap:4px;margin-top:3px}';
  function altsOf(p) {
    var g = String(p.generic || '').trim().toLowerCase(); if (!g) return [];
    var all = PR().filter(function (x) { return x && x !== p && !isTest(x) && String(x.generic || '').trim().toLowerCase() === g; });
    try { if (typeof w.__nxSubsFor === 'function') { var sf = w.__nxSubsFor(p); if (sf.length || !all.length) return sf; } if (typeof w.__nxSubsOf === 'function') { var sh = w.__nxSubsOf(p, false); if (sh.length || !all.length) all = sh; } else if (typeof w.__nxSubSort === 'function') all = w.__nxSubSort(p, all); } catch (e) { /* the unsorted list is still shown */ } /* R75: the SAME list as the sale screen — compounds and other strengths included, each flagged */ /* R74 (Nova #4): the same order the sale screen uses — known stock first, unknown after it */
    return all.slice(0, 12);
  }
  /* R80 (Nova #1): «بدائل» opens the alternatives themselves — each one has «ضيف للبيع» (adds to the invoice and returns to the sale screen) and a clear «رجوع» */
  w.__nxAltsDlg = function (p) {
    if (!p || $('nxAltsDlg')) return; var alts = altsOf(p);
    var ov = d.createElement('div'); ov.id = 'nxAltsDlg'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.dir = T('rtl', 'ltr');
    ov.style.cssText = 'position:fixed;inset:0;z-index:100000;background:rgba(16,24,40,.5);display:flex;align-items:flex-start;justify-content:center;padding:24px 12px;overflow:auto;font-family:Cairo,sans-serif';
    var bs = 'min-height:44px;min-width:96px;padding:0 16px;border-radius:10px;font:700 15px Cairo,sans-serif;cursor:pointer;border:1px solid #0b6ea8;background:#fff;color:#0b4f78';
    var rows = alts.map(function (a, i) {
      var n = stockOf(a), fl = ''; try { fl = (w.__nxSubFlags ? w.__nxSubFlags(p, a) : []).map(function (f) { return '<span class="nx-tag nx-chg" data-nx-flag="' + f[0] + '" style="display:inline-block;margin:2px 4px 0 0;padding:1px 8px;border:1px solid #d99a2b;background:#fef3c7;color:#6b4300;border-radius:10px;font-size:12.5px">' + E(f[1]) + '</span>'; }).join(''); } catch (e) { fl = ''; }
      var st = n == null ? T('رصيد غير معروف', 'stock unknown') : n <= 0 ? T('نفد — صفر', 'out — zero') : T('رصيد ', 'stock ') + gn(n), zero = n != null && n <= 0;
      return '<div class="nx-ar" style="display:flex;align-items:center;gap:12px;padding:10px 4px;border-top:1px solid #e3e8ed"><div style="flex:1;min-width:0"><b style="font-size:15px;color:#1d2733">' + E(a.name) + '</b>' + (fl ? '<div>' + fl + '</div>' : '') + '<div style="color:#4a5865;font-size:13.5px;margin-top:2px">' + r2(a.price).toFixed(2) + ' ' + T('ج.م', 'EGP') + ' · ' + E(st) + '</div></div>'
        + '<button type="button" data-nx-aadd="' + i + '" style="' + bs + (zero ? ';opacity:.6;cursor:not-allowed;border-style:dashed' : '') + '"' + (zero ? ' disabled aria-disabled="true" title="' + E(T('نفد — صفر في المخزون', 'Out of stock')) + '"' : '') + '>' + T('ضيف للبيع', 'Add to sale') + '</button></div>';
    }).join('');
    ov.innerHTML = '<div style="background:#fff;color:#1d2733;border-radius:14px;width:min(760px,96vw);padding:16px 18px"><div style="display:flex;align-items:center;gap:12px;flex-wrap:wrap"><h2 style="margin:0;font-size:19px;flex:1;min-width:200px">' + T('بدائل: ', 'Alternatives: ') + E(p.name) + '</h2><button type="button" id="nxAltsBack" style="' + bs + ';background:#0b6ea8;color:#fff">' + T('رجوع للمخزون', 'Back to stock') + '</button></div>'
      + '<p id="nxAltsNote" style="margin:8px 0 4px;color:#3d4955;font-size:14px;line-height:1.6;white-space:normal">' + T('المعروف مخزونه الأول، وغير المؤكد بعده، والنافد آخر واحد، وجوّه كل مجموعة الأرخص الأول — نفس قاعدة شاشة البيع. البديل بتركيز أو تركيبة مختلفة متعلّم بوضوح.', 'Known stock first, unconfirmed after it, out-of-stock last, the cheapest first inside each group — the same rule as the sale screen. A different strength or formula is flagged.') + '</p>'
      + (alts.length ? rows : '<p style="padding:12px 0;color:#4a5865">' + (p.generic ? T('مفيش صنف تاني بنفس الاسم العلمي.', 'No other item with the same scientific name.') : T('المادة الفعالة مش مسجّلة للصنف ده.', 'No active ingredient is recorded for this item.')) + '</p>') + '</div>';
    d.body.appendChild(ov);
    function close() { ov.remove(); d.removeEventListener('keydown', esc, true); }
    function esc(e) { if (e.key === 'Escape') { e.stopPropagation(); close(); } }
    d.addEventListener('keydown', esc, true);
    ov.addEventListener('click', function (e) {
      if (e.target === ov || e.target.closest('#nxAltsBack')) { close(); return; }
      var b = e.target.closest('[data-nx-aadd]'); if (!b || b.disabled) return; var a = alts[parseInt(b.getAttribute('data-nx-aadd'), 10)]; if (!a) return;
      close(); var tab = d.querySelector('[data-page="sale"]'); if (tab) tab.click();
      setTimeout(function () { try { if (w.novaAddItem) w.novaAddItem(a); } catch (e1) { /* the sale screen shows its own message */ } }, 350);
    });
    setTimeout(function () { var bk = $('nxAltsBack'); if (bk) bk.focus(); }, 30);
  };
  function itemSec(dlg) {
    if (dlg.querySelector('#nova-ic-adj-sec, #nova-ic-edit-sec')) { var o = dlg.querySelector('#nx610Sec'); if (o) o.remove(); return; }
    var body = dlg.querySelector('.nova-ic-body'); if (!body) return; var p = dlgProduct(dlg); if (!p) return;
    var k = keyOf(p), meta = metaAll()[k] || {}, lim = limAll()[k] || {}, ls = lotsOf(k).filter(function (l) { return Number(l.onHand) > 0; });
    var sg = [k, p.generic, supOf(p, k), meta.mfr, lim.min, lim.max, lim.shelf, ls.length, (K() && K().itemEvents ? K().itemEvents(k).length : 0), p.price].join('|');
    var cur = dlg.querySelector('#nx610Sec'); if (cur && cur.getAttribute('data-sg') === sg) { var mt0 = [].slice.call(body.querySelectorAll('table')).filter(function (t) { return /بواسطة/.test((t.querySelector('thead') || {}).textContent || ''); })[0], mb0 = mt0; while (mb0 && mb0.parentNode !== body) mb0 = mb0.parentNode; if (mb0 && (cur.compareDocumentPosition(mb0) & 2)) body.insertBefore(cur, mb0); return; } if (cur && cur.contains(d.activeElement)) return; if (cur) cur.remove();
    css(); if (!$('nx610icss')) { var st = d.createElement('style'); st.id = 'nx610icss'; st.textContent = ICSS; d.head.appendChild(st); }
    var alts = altsOf(p), prices = (K() && K().itemEvents ? K().itemEvents(k) : []).filter(function (r) { return r.kind === 'price' || r.kind === 'clear'; }).sort(function (a, b) { return b.at - a.at; }).slice(0, 10);
    var sellable = 0, expQ = 0; ls.forEach(function (l) { if (l.expired) expQ += Number(l.onHand); else sellable += Number(l.onHand); });
    var sec = d.createElement('div'); sec.id = 'nx610Sec'; sec.className = 'nova-ic-sec'; sec.setAttribute('data-sg', sg);
    sec.innerHTML = '<details open><summary>' + T('بيانات الصنف (تتعدّل من هنا)', 'Item data (edit here)') + '</summary><div class="nx-fg">' +
      '<label>' + T('الاسم العلمي (المادة الفعالة)', 'Scientific name (active ingredient)') + '<input id="nxfG" value="' + E(p.generic || '') + '"></label>' +
      '<label>' + T('المورد', 'Supplier') + '<input id="nxfS" value="' + E(supOf(p, k)) + '"></label><label>' + T('المصنّع', 'Maker') + '<input id="nxfM" value="' + E(meta.mfr || '') + '"></label>' +
      '<label>' + T('مكان الرف', 'Shelf') + '<input id="nxfR" value="' + E(lim.shelf || '') + '"></label><label>' + T('الحد الأدنى', 'Minimum') + '<input id="nxfMin" type="number" min="0" value="' + (typeof lim.min === 'number' ? lim.min : '') + '"></label><label>' + T('الحد الأقصى', 'Maximum') + '<input id="nxfMax" type="number" min="0" value="' + (typeof lim.max === 'number' ? lim.max : '') + '"></label></div>' +
      '<button type="button" class="nx-pp" id="nxfSave">' + T('احفظ بيانات الصنف', 'Save item data') + '</button></details>' +
      '<details open><summary>' + T('البدائل — نفس المادة الفعالة', 'Alternatives — same active ingredient') + ' (' + alts.length + ')</summary>' + (alts.length ? '<p class="nx-altnote" style="margin:2px 0 4px;color:#566270;font-size:12.5px">' + T('المعروف مخزونه الأول، وغير المؤكد بعده، والنافد آخر واحد، وجوّه كل مجموعة الأرخص الأول — نفس قاعدة شاشة البيع. البديل بتركيز أو تركيبة مختلفة متعلّم بوضوح.', 'Known stock first, unconfirmed after it, out-of-stock last, the cheapest first inside each group — the same rule as the sale screen. A different strength or formula is flagged.') + '</p><table><tbody>' + alts.map(function (a) { var n = stockOf(a); var fl = ''; try { fl = (w.__nxSubFlags ? w.__nxSubFlags(p, a) : []).map(function (f) { return '<span class="nx-tag nx-chg" data-nx-flag="' + f[0] + '">' + E(f[1]) + '</span>'; }).join(' '); } catch (e) { fl = ''; } return '<tr><td><button type="button" class="nx-alt" data-nx610-open="' + E(a.barcode || '') + '">' + E(a.name) + '</button>' + (fl ? '<div class="nx-altfl">' + fl + '</div>' : '') + '</td><td>' + r2(a.price).toFixed(2) + ' ' + T('ج.م', 'EGP') + '</td><td>' + (n == null ? '<span class="nx-tag nx-chg">' + T('رصيد غير معروف', 'stock unknown') + '</span>' : n <= 0 ? '<span class="nx-tag nx-bad">' + T('نفد — صفر', 'out — zero') + '</span>' : T('رصيد ', 'stock ') + gn(n)) + '</td></tr>'; }).join('') + '</tbody></table>' : '<p style="color:#566270;margin:4px 0">' + (p.generic ? T('مفيش صنف تاني بنفس الاسم العلمي.', 'No other item with the same scientific name.') : T('اكتب الاسم العلمي فوق وهتظهر البدائل.', 'Enter the scientific name above to see alternatives.')) + '</p>') + '</details>' +
      '<details><summary>' + T('سجل الأسعار — من بداية التتبع', 'Price history — since tracking started') + ' (' + prices.length + ')</summary>' + (prices.length ? '<table><tbody>' + prices.map(function (r) { var at = ''; try { at = w.NovaFmt.formatDateTime(new Date(r.at)); } catch (e) { at = ''; } return '<tr><td>' + E(at) + '</td><td>' + E(r.chg || '') + '</td><td>' + E(r.by || '—') + ' / ' + E(r.ap || '—') + '</td></tr>'; }).join('') + '</tbody></table>' : '<p style="color:#566270;margin:4px 0">' + T('مفيش تغييرات سعر متسجلة بعد التتبع. السعر الحالي ', 'No price changes logged since tracking started. Current price ') + r2(p.price).toFixed(2) + '</p>') + '</details>' +
      '<details open><summary>' + T('الرصيد حسب الصلاحية', 'Balance by expiry') + '</summary><p style="margin:4px 0">' + T('القابل للبيع: ', 'Sellable: ') + '<b>' + gn(sellable) + '</b> · ' + T('منتهي (مش للبيع ومش في رصيد الصنف): ', 'Expired (not for sale, not in the item balance): ') + '<b>' + gn(expQ) + '</b></p>' +
      (ls.length ? '<table><thead><tr><th>' + T('التشغيلة', 'Lot') + '</th><th>' + T('الصلاحية', 'Expiry') + '</th><th>' + T('الكمية', 'Qty') + '</th><th>' + T('الحالة', 'Status') + '</th></tr></thead><tbody>' + ls.slice().sort(function (a, b) { return String(a.expiry || '9999') < String(b.expiry || '9999') ? -1 : 1; }).map(function (l, i, arr) { var stx = l.expired ? '<span class="nx-tag nx-bad">' + T('منتهي', 'expired') + '</span>' : (l.nearExpiry ? '<span class="nx-tag nx-chg">' + T('قريب', 'near') + '</span>' : '<span class="nx-tag">' + T('ساري', 'valid') + '</span>'); if (arr.length > 1 && !l.expired && arr.findIndex(function (z) { return !z.expired; }) === i) stx += ' <span class="nx-tag nx-new">' + T('يُباع أولًا (FEFO)', 'sell first (FEFO)') + '</span>'; return '<tr><td dir="ltr">' + E(l.lot || '—') + '</td><td dir="ltr">' + E(l.expiry || '—') + '</td><td>' + gn(l.onHand) + '</td><td>' + stx + (i === ls.findIndex(function (z) { return !z.expired; }) && ls.length > 1 && !l.expired ? ' <small>' + T('يُباع أولًا (FEFO)', 'sell first (FEFO)') + '</small>' : '') + '</td></tr>'; }).join('') + '</tbody></table><button type="button" id="nxfExp">' + T('مرتجع للمورد / إتلاف / تصفية', 'Return / destroy / clearance') + '</button>' : '') + '</details>' +
      '<details><summary>' + T('حركة الصنف: تصدير وطباعة', 'Movement log: export and print') + '</summary><button type="button" id="nxfLx">' + T('تصدير الحركة CSV', 'Export movement CSV') + '</button><button type="button" id="nxfLp">' + T('طباعة الحركة', 'Print movement') + '</button></details>';
    var mvT = [].slice.call(body.querySelectorAll('table')).filter(function (t) { return /بواسطة/.test((t.querySelector('thead') || {}).textContent || ''); })[0], mvB = mvT; while (mvB && mvB.parentNode !== body) mvB = mvB.parentNode;
    if (mvB) body.insertBefore(sec, mvB); else body.appendChild(sec); absBlock(dlg, p, k);
    if (w.__nxWantAlts) { w.__nxWantAlts = 0; var ad = [].slice.call(sec.querySelectorAll('details')).filter(function (x) { return /البدائل|Alternatives/.test((x.querySelector('summary') || {}).textContent || ''); })[0]; if (ad) { ad.open = true; [60, 350, 800].forEach(function (ms) { setTimeout(function () { try { var cur2 = d.querySelector('#nx610Sec details:not(:first-child)'); var tgt = [].slice.call(d.querySelectorAll('#nx610Sec details')).filter(function (x) { return /البدائل|Alternatives/.test((x.querySelector('summary') || {}).textContent || ''); })[0] || ad; tgt.open = true; var dl = d.querySelector('.nova-ic-dialog'); [dl, dl && dl.querySelector('.nova-ic-body'), dl && dl.querySelector('.nova-ic-scroll')].forEach(function (e) { if (e) e.scrollTop = 0; }); } catch (e0) { /* kept */ } }, ms); }); } } /* R77 (Nova #14): opened from the row's «بدائل» */
    $('nxfSave').addEventListener('click', function () { saveItemData(p, k); });
    var ex = $('nxfExp'); if (ex) ex.addEventListener('click', function () { expiryDlg(k); });
    $('nxfLx').addEventListener('click', function () { moveExport(dlg, p, false); }); $('nxfLp').addEventListener('click', function () { moveExport(dlg, p, true); });
    sec.addEventListener('click', function (e) { var a = e.target.closest && e.target.closest('[data-nx610-open]'); if (a && w.novaItemCard) { var bc = a.getAttribute('data-nx610-open'); var cb = dlg.querySelector('[data-ic-act="close"]'); if (cb) cb.click(); setTimeout(function () { w.novaItemCard.open(bc); }, 250); } });
  }
  function movRows(dlg) {
    var t = [].slice.call(dlg.querySelectorAll('table')).filter(function (x) { var th = x.querySelector('thead'); return th && /التاريخ/.test(th.textContent) && /بواسطة/.test(th.textContent); })[0]; if (!t) return [];
    return [].slice.call(t.querySelectorAll('tr')).map(function (tr) { return [].slice.call(tr.children).map(function (c) { return c.textContent.replace(/\s+/g, ' ').trim(); }); });
  }
  function moveExport(dlg, p, print) {
    var rows = movRows(dlg); if (!rows.length) { toast(T('مفيش حركة للتصدير.', 'No movement to export.')); return; }
    if (!print) { download('nova-rx-movement-' + String(p.barcode || 'item') + '-' + today() + '.csv', rows); toast(T('تم تنزيل حركة الصنف: ', 'Movement downloaded: ') + (rows.length - 1) + T(' سطر', ' rows')); }
    else { var h = $('nova-ic-print-host'); if (!h) { h = d.createElement('div'); h.id = 'nova-ic-print-host'; d.body.appendChild(h); } h.innerHTML = '<h2>' + E(T('حركة الصنف: ', 'Item movement: ')) + E(p.name) + '</h2><table>' + rows.map(function (r, i) { return '<tr>' + r.map(function (c) { return '<' + (i ? 'td' : 'th') + '>' + E(c) + '</' + (i ? 'td' : 'th') + '>'; }).join('') + '</tr>'; }).join('') + '</table>'; d.body.classList.add('nova-ic-printing'); toast(T('جاري تجهيز الطباعة…', 'Preparing the print…')); setTimeout(function () { var t0 = Date.now(); try { w.print(); } catch (e) { /* kept */ } if (Date.now() - t0 > 300) d.body.classList.remove('nova-ic-printing'); else setTimeout(function () { d.body.classList.remove('nova-ic-printing'); }, 4000); }, 80); }
    try { if (K() && K().ev) K().ev('expt', { item: T('حركة الصنف: ', 'Item movement: ') + p.name, key: keyOf(p), chg: (rows.length - 1) + T(' سطر · ', ' rows · ') + (print ? T('طباعة', 'print') : 'CSV'), scope: 'products' }); } catch (e) { /* kept */ }
  }
  function saveItemData(p, k) {
    var v = function (id) { return (($(id) || {}).value || '').trim(); }, g = v('nxfG'), sp = v('nxfS'), mf = v('nxfM'), sh = v('nxfR'), mn = v('nxfMin'), mx = v('nxfMax');
    var meta = metaAll()[k] || {}, lim = limAll()[k] || {}, ch = [];
    if (g !== String(p.generic || '')) ch.push(T('الاسم العلمي', 'Scientific name') + ': «' + (p.generic || '—') + '» → «' + (g || '—') + '»');
    if (sp !== supOf(p, k)) ch.push(T('المورد', 'Supplier') + ': «' + (supOf(p, k) || '—') + '» → «' + (sp || '—') + '»');
    if (mf !== String(meta.mfr || '')) ch.push(T('المصنّع', 'Maker') + ': «' + (meta.mfr || '—') + '» → «' + (mf || '—') + '»');
    var limCh = sh !== String(lim.shelf || '') || mn !== (typeof lim.min === 'number' ? String(lim.min) : '') || mx !== (typeof lim.max === 'number' ? String(lim.max) : '');
    if (!ch.length && !limCh) { toast(T('مفيش تغيير.', 'Nothing changed.')); return; }
    if (mn !== '' && mx !== '' && Number(mx) < Number(mn)) { toast(T('الحد الأقصى لازم يكون أكبر من الأدنى.', 'Maximum must be above the minimum.')); return; }
    K().act({ scope: 'products', title: T('تعديل بيانات صنف', 'Edit item data'), msg: p.name + '\n' + ch.join('\n'), label: T('سبب التعديل (لازم يتكتب)', 'Reason (required)'), presets: ['استكمال بيانات', 'تصحيح بيانات'], ok: T('احفظ', 'Save') }).then(function (r) {
      if (!r) return;
      if (ch.length) { w.novaItemMeta.set(p, { generic: g, supplier: sp, mfr: mf }); try { K().ev('iedit', { item: p.name, key: k, why: r.why, chg: ch.join(' · ') }); } catch (e) { /* kept */ } }
      if (limCh && w.novaItemLimits && w.novaItemLimits.set) w.novaItemLimits.set(k, { min: mn, max: mx, shelf: sh });
      toast(T('اتحفظت بيانات الصنف: ', 'Item data saved: ') + p.name); afterWrite();
      var cb = d.querySelector('.nova-ic-dialog [data-ic-act="close"]'); setTimeout(function () { itemSecAll(); }, 400);
    });
  }
  function itemSecAll() { var dlg = d.querySelector('.nova-ic-dialog'); if (dlg) { try { itemSec(dlg); } catch (e) { w.__nx610err = String(e && e.stack || e); } } }
  var mo = new MutationObserver(function () { var dlg = d.querySelector('.nova-ic-dialog'); if (!dlg) return; if (!dlg.__nx610) { dlg.__nx610 = 1; new MutationObserver(function () { itemSecAll(); }).observe(dlg, { childList: true, subtree: true }); } itemSecAll(); });
  function bootObs() { if (d.body) mo.observe(d.body, { childList: true }); }
  if (d.body) bootObs(); else d.addEventListener('DOMContentLoaded', bootObs);
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape' && d.body && d.body.classList.contains('nova-ic-printing')) d.body.classList.remove('nova-ic-printing'); }, true);
  /* ---------- 14. labels: bulk selection for shelf labels, name search for an extra barcode ---------- */
  function priceChanged(days) { var since = Date.now() - days * 86400000, seen = {}, out = []; (J('nova-rx-item-events-v1', []) || []).forEach(function (r) { if (r && (r.kind === 'price' || r.kind === 'clear') && r.at >= since && r.k) seen[String(r.k)] = 1; }); PR().forEach(function (p) { if (p && seen[keyOf(p)]) out.push(p); }); return out; }
  function labelsPass() {
    var c = $('novaShelfLabels');
    if (c && !$('nx610Bulk')) {
      var host = c.querySelector('.nsl-search-wrap'); if (host) {
        var P = PR(), cats = {}, lim = limAll(), shs = {};
        P.forEach(function (p) { if (!p || isTest(p)) return; var cg = String(p.category || '').trim(); if (cg) cats[cg] = (cats[cg] || 0) + 1; var l = lim[keyOf(p)]; if (l && l.shelf) shs[l.shelf] = (shs[l.shelf] || 0) + 1; });
        var o = '<option value="">' + E(T('اختار مجموعة…', 'Choose a group…')) + '</option><option value="p:7">' + E(T('اللي سعرها اتغيّر آخر 7 أيام', 'Price changed in the last 7 days')) + ' (' + priceChanged(7).length + ')</option>';
        var og = function (lab, pre, m) { var ks = Object.keys(m).sort(); return ks.length ? '<optgroup label="' + E(lab) + '">' + ks.map(function (k) { return '<option value="' + pre + ':' + E(k) + '">' + E(k) + ' (' + m[k] + ')</option>'; }).join('') + '</optgroup>' : ''; };
        var b = d.createElement('div'); b.id = 'nx610Bulk'; b.style.cssText = 'display:flex;flex-wrap:wrap;gap:8px;align-items:center;margin:8px 0'; b.innerHTML = '<select id="nx610BulkSel" class="nsl-input" style="max-width:340px" aria-label="' + E(T('مجموعة أصناف للملصقات', 'Item group for labels')) + '">' + o + og(T('الأقسام', 'Categories'), 'c', cats) + og(T('الرفوف', 'Shelves'), 's', shs) + '</select><button type="button" class="btn btn-secondary" id="nx610BulkGo" style="min-height:44px">' + E(T('أضف المجموعة للطابور', 'Add the group to the queue')) + '</button>';
        host.parentNode.insertBefore(b, host.nextSibling);
        $('nx610BulkGo').addEventListener('click', function () {
          var v = $('nx610BulkSel').value; if (!v || !w.novaShelfLabels) return; var kind = v.charAt(0), val = v.slice(2), cp = Math.max(1, Math.min(50, parseInt(($('nslCopiesInput') || {}).value, 10) || 1)); /* R69: ONE copies field — the card's «عدد النسخ» */
          var list = kind === 'p' ? priceChanged(Number(val)) : PR().filter(function (p) { return p && !isTest(p) && (kind === 'c' ? String(p.category || '').trim() === val : (limAll()[keyOf(p)] || {}).shelf === val); });
          var n = 0; list.slice(0, 500).forEach(function (p) { try { w.novaShelfLabels.addItem(keyOf(p), cp); n++; } catch (e) { /* skipped */ } });
          toast(T('اتضاف للطابور: ', 'Added to the queue: ') + n + T(' صنف × ', ' items × ') + cp);
        });
      }
    }
    var a = $('novaAltBarcodesCard');
    if (a && !$('nx610AltS')) {
      var inp = a.querySelector('input'); if (inp) {
        inp.placeholder = T('اكتب اسم الصنف أو باركوده ثم اختاره', 'Type the item name or barcode, then pick it');
        var rs = d.createElement('div'); rs.id = 'nx610AltS'; rs.style.cssText = 'margin:4px 0;max-height:200px;overflow:auto'; inp.parentNode.insertBefore(rs, inp.nextSibling);
        inp.addEventListener('input', function () {
          var q = inp.value.trim(); rs.innerHTML = ''; if (q.length < 2 || /^\d+$/.test(q) && q.length > 7) return;
          var hits = []; try { hits = w.novaSearch && w.novaSearch.search ? (w.novaSearch.search(q, 8) || []) : []; } catch (e) { hits = []; }
          hits.forEach(function (p) { var bt = d.createElement('button'); bt.type = 'button'; bt.className = 'btn btn-secondary'; bt.style.cssText = 'display:block;width:100%;text-align:start;margin:2px 0;min-height:40px'; bt.textContent = String(p.name || '') + (p.barcode ? ' · ' + p.barcode : ''); bt.addEventListener('click', function () { inp.value = String(p.id != null ? p.id : (p.barcode || '')); inp.setAttribute('data-nx-name', p.name || ''); rs.innerHTML = '<div style="padding:4px 2px;color:#79c9eb">' + E(T('الصنف المختار: ', 'Selected: ')) + E(p.name || '') + '</div>'; var ni = a.querySelectorAll('input')[1]; if (ni) ni.focus(); }); rs.appendChild(bt); });
        });
      }
    }
  }
  setInterval(function () { try { if (d.body && d.body.dataset.activePage === 'products') labelsPass(); } catch (e) { /* kept */ } }, 1200);
  /* ---------- 16. small: duplicate warning + more fields when adding an item, AI invoice reading needs an image, controlled register mark action ---------- */
  function nameTok(s) { return norm(s).toLowerCase().replace(/[\u064B-\u065F\u0670\u0640]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/[^a-z0-9\u0621-\u064A]+/g, ' ').trim().split(' ').filter(Boolean); }
  function lev(a, b) { var m = a.length, n = b.length, p = [], i, j; if (Math.abs(m - n) > 2) return 3; for (j = 0; j <= n; j++) p[j] = j; for (i = 1; i <= m; i++) { var prev = p[0], mn; p[0] = i; mn = p[0]; for (j = 1; j <= n; j++) { var t = p[j]; p[j] = Math.min(p[j] + 1, p[j - 1] + 1, prev + (a.charAt(i - 1) === b.charAt(j - 1) ? 0 : 1)); prev = t; if (p[j] < mn) mn = p[j]; } if (mn > 2) return 3; } return p[n]; }
  function npDupText() {
    var nm = (($('novaNpName') || {}).value || '').trim(), bc = norm((($('novaNpBarcode') || {}).value || '')).replace(/\s/g, ''), k = nameKey(nm), hit = null;
    if (!nm && !bc) return '';
    PR().some(function (p) { if (!p) return false; if (bc && String(p.barcode).trim() === bc) { hit = [p, T('نفس الباركود', 'same barcode')]; return true; } if (k.length > 3 && nameKey(p.name) === k) { hit = [p, T('نفس الاسم', 'same name')]; return true; } return false; });
    if (hit) return T('تنبيه: فيه صنف مسجّل بالفعل (', 'Warning: an item already exists (') + hit[1] + '): ' + hit[0].name + ' · ' + (hit[0].barcode || T('بدون باركود', 'no barcode'));
    if (k.length < 4) return '';
    var near = [], tk = nameTok(nm);
    PR().some(function (p) {
      if (!p || near.length >= 3) return near.length >= 3; var pk = nameKey(p.name); if (!pk || pk === k || Math.abs(pk.length - k.length) > Math.max(3, k.length * 0.3)) return false;
      var ok = false;
      if (k.length >= 6 && (pk.indexOf(k) === 0 || k.indexOf(pk) === 0)) ok = true;
      else { var pt = nameTok(p.name), com = tk.filter(function (t) { return pt.indexOf(t) >= 0; }).length; if (tk.length >= 2 && pt.length >= 2 && com / Math.max(tk.length, pt.length) >= 0.75) ok = true; else if (k.length >= 6 && lev(k, pk) <= 2) ok = true; }
      if (ok) near.push(p.name); return false;
    });
    return near.length ? T('تنبيه: فيه أصناف بأسماء قريبة جدًا — راجعها قبل الحفظ: ', 'Warning: items with a very close name — check before saving: ') + near.join(' | ') : '';
  }
  function extrasPass() {
    var ok = $('novaNpOk');
    if (ok && !$('nx610Np')) {
      var errEl = $('novaNpErr') || ok.parentNode, b = d.createElement('div'); b.id = 'nx610Np'; b.style.cssText = 'margin:8px 0;display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px';
      var f = function (id, lab, type) { return '<label style="display:flex;flex-direction:column;gap:2px;font-size:12.5px">' + E(lab) + '<input id="' + id + '" type="' + (type || 'text') + '" style="min-height:38px;border-radius:8px;border:1px solid #888;padding:0 8px;font:500 14px Cairo,sans-serif"' + (type === 'number' ? ' min="0" step="0.01"' : '') + '></label>'; };
      b.innerHTML = '<div id="nxNpDup" role="alert" style="grid-column:1/-1;color:#b45309;font-weight:700;min-height:0"></div>' + f('nxNpG', T('الاسم العلمي', 'Scientific name')) + f('nxNpS', T('المورد', 'Supplier')) + f('nxNpShelf', T('الرف', 'Shelf')) + f('nxNpMin', T('الحد الأدنى', 'Minimum'), 'number') + f('nxNpCost', T('تكلفة العلبة', 'Unit cost'), 'number') + f('nxNpLot', T('رقم التشغيلة', 'Lot number'));
      errEl.parentNode.insertBefore(b, errEl);
      try { var cl = d.querySelector('label[for="novaNpCat"]'), ci = $('novaNpCat'); if (cl) cl.textContent = T('التصنيف (اختياري)', 'Category (optional)'); if (ci) ci.placeholder = T('مثال: مسكنات', 'e.g. Analgesics'); } catch (e) { /* kept */ }
      var upd = function () { var t = npDupText(), x = $('nxNpDup'); if (x && x.textContent !== t) x.textContent = t; };
      ['novaNpName', 'novaNpBarcode'].forEach(function (id) { var e = $(id); if (e) e.addEventListener('input', upd); });
      ok.addEventListener('click', function () { var g = function (id) { return (($(id) || {}).value || '').trim(); }; w.__nxNpX = { g: g('nxNpG'), s: g('nxNpS'), sh: g('nxNpShelf'), min: g('nxNpMin'), cost: g('nxNpCost'), lot: g('nxNpLot'), at: Date.now() }; }, true);
    }
    var run = $('novaAiRun'), fl = $('novaAiFiles'); if (run && fl) { var has = !!(fl.files && fl.files.length); if (run.disabled === has) { run.disabled = !has; run.title = has ? '' : T('اختار صورة فاتورة الأول', 'Choose an invoice image first'); } }
    var cr = $('novaControlledRegister');
    if (cr && !$('nx610Ctl')) {
      var bx = d.createElement('div'); bx.id = 'nx610Ctl'; bx.style.cssText = 'margin:10px 0;padding:10px;border:1px solid #e2e6ec;border-radius:10px';
      bx.innerHTML = '<h4 style="margin:0 0 6px">' + E(T('حدّد صنف كمراقب', 'Mark an item as controlled')) + '</h4><input id="nx610CtlQ" type="search" class="nsl-input" placeholder="' + E(T('اكتب اسم الصنف أو الباركود', 'Type the item name or barcode')) + '" style="min-height:42px;width:100%;box-sizing:border-box;padding:0 10px;border-radius:8px"><div id="nx610CtlR"></div>';
      cr.insertBefore(bx, cr.children[1] || null);
      $('nx610CtlQ').addEventListener('input', function () { var q = this.value.trim(), box = $('nx610CtlR'); box.innerHTML = ''; if (q.length < 2) return; var hits = []; try { hits = w.novaSearch.search(q, 8) || []; } catch (e) { hits = []; } hits.forEach(function (p) { var bt = d.createElement('button'); bt.type = 'button'; bt.className = 'btn btn-secondary'; bt.style.cssText = 'display:block;width:100%;text-align:start;margin:3px 0;min-height:40px'; var isC = false; try { isC = w.novaControlled.isControlled(p); } catch (e) { /* kept */ } bt.textContent = p.name + (isC ? T(' — مراقب بالفعل', ' — already controlled') : T(' — حدّده كمراقب', ' — mark controlled')); bt.disabled = isC; bt.addEventListener('click', function () { K().act({ scope: 'products', title: T('تحديد صنف كمراقب', 'Mark an item as controlled'), msg: p.name, label: T('السبب (لازم يتكتب)', 'Reason (required)'), presets: ['صنف مراقب قانونًا'], ok: T('حدّد', 'Mark') }).then(function (r) { if (!r) return; try { w.novaControlled.setControlled(keyOf(p), true, r.why); K().ev('ctrl', { item: p.name, key: keyOf(p), why: r.why, chg: T('اتحدد كمراقب من دفتر المراقبة', 'Marked controlled from the register') }); bt.textContent = p.name + T(' — اتحدد ✓', ' — marked ✓'); bt.disabled = true; afterWrite(); } catch (e) { toast(T('تعذر التحديد.', 'Could not mark.')); } }); }); box.appendChild(bt); }); });
    }
  }
  setInterval(function () { try { if (d.body && d.body.dataset.activePage === 'products') extrasPass(); } catch (e) { /* kept */ } }, 900);
  (function () { /* after a new item is saved: the extra fields land (scientific name, supplier, shelf, minimum, cost / lot of the opening balance) */
    function hook() {
      var C = w.novaCatalogApi, S = w.novaStock; if (!C || !S || !S.addLot || C.__nx610) return false; C.__nx610 = 1;
      var ai = C.addItem; C.addItem = function (inp) {
        var x = w.__nxNpX && Date.now() - w.__nxNpX.at < 4000 ? w.__nxNpX : null; if (x && x.g) { inp = Object.assign({}, inp, { generic: x.g }); }
        var res = ai.apply(this, arguments.length ? [inp].concat([].slice.call(arguments, 1)) : [inp]);
        try { if (x && res && res.ok && res.item) { var k = keyOf(res.item); if (x.s) w.novaItemMeta.set(res.item, { supplier: x.s }); if (x.cost) { var mm = metaAll(); mm[k] = Object.assign(mm[k] || {}, { cost: Number(x.cost) }); localStorage.setItem('nova-rx-item-meta-v1', JSON.stringify(mm)); } if ((x.min !== '' || x.sh) && w.novaItemLimits && w.novaItemLimits.set) w.novaItemLimits.set(k, { min: x.min, max: '', shelf: x.sh || '' }); } } catch (e) { /* kept */ }
        return res;
      };
      var al = S.addLot; S.addLot = function (line) {
        var x = w.__nxNpX && Date.now() - w.__nxNpX.at < 4000 ? w.__nxNpX : null;
        if (x && line && /^OPEN-/.test(String(line.lot || '')) && (x.lot || x.cost)) { line = Object.assign({}, line, x.lot ? { lot: x.lot } : {}, x.cost ? { cost: Number(x.cost) } : {}); }
        return al.call(this, line, arguments[1], arguments[2]);
      };
      return true;
    }
    if (!hook()) { var n = 0, iv = setInterval(function () { if (hook() || ++n > 60) clearInterval(iv); }, 700); }
  })();
  function absBlock(dlg, p, k) {
    var sec = dlg.querySelector('#nx610Sec'); if (!sec || sec.querySelector('#nxfAbs')) return;
    var cur = stockOf(p), dv = d.createElement('details'); dv.innerHTML = '<summary>' + E(T('ضبط الرصيد برقم محدد', 'Set the balance to an exact number')) + '</summary><p style="margin:4px 0;color:#566270">' + E(T('اكتب الرصيد الفعلي (الحالي: ', 'Type the real balance (current: ')) + (cur == null ? E(T('غير معروف', 'unknown')) : gn(cur)) + ')' + E(T('. بيجهّز التسوية وتختار السبب وتحفظ باعتماد المخزون.', '. It prepares the adjustment; you choose the reason and save with the stock approval.')) + '</p><div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><input id="nxfAbs" type="number" min="0" step="1" style="max-width:140px"><button type="button" id="nxfAbsGo" class="nx-pp">' + E(T('جهّز التسوية', 'Prepare the adjustment')) + '</button></div>';
    sec.appendChild(dv);
    $('nxfAbsGo').addEventListener('click', function () {
      var tgt = Number($('nxfAbs').value), cur0 = stockOf(p); if (!isFinite(tgt) || tgt < 0 || $('nxfAbs').value === '') { toast(T('اكتب رقم صحيح.', 'Enter a valid number.')); return; } if (cur0 == null) cur0 = 0;
      var delta = Math.round((tgt - cur0) * 100) / 100; if (!delta) { toast(T('الرصيد مطابق.', 'Already equal.')); return; }
      var ob = dlg.querySelector('[data-ic-act="open-adj"]'); if (!ob) return; ob.click(); var n = 0, iv = setInterval(function () {
        var q = $('nova-ic-qty'), dr = $('nova-ic-dir'); if (!q || !dr) { if (++n > 20) clearInterval(iv); return; } clearInterval(iv);
        dr.value = delta > 0 ? 'in' : 'out'; dr.dispatchEvent(new Event('change', { bubbles: true })); q.value = String(Math.abs(delta)); q.dispatchEvent(new Event('input', { bubbles: true }));
        var lt = $('nova-ic-lot'); if (lt && delta < 0) { var best = -1, bq = -1; [].slice.call(lt.options).forEach(function (o, i) { var m = /(\d+(?:\.\d+)?)\s*$/.exec(o.textContent); var v = m ? Number(m[1]) : 0; if (v >= Math.abs(delta) && (bq < 0 || v < bq)) { best = i; bq = v; } }); if (best >= 0) { lt.selectedIndex = best; lt.dispatchEvent(new Event('change', { bubbles: true })); } }
        toast(T('اتجهّزت التسوية: ', 'Adjustment prepared: ') + (delta > 0 ? '+' : '') + delta + T(' — اختار السبب واحفظ.', ' — choose the reason and save.')); var rs = $('nova-ic-reason'); if (rs) rs.focus();
      }, 120);
    });
  }
  w.novaStockTools = { catDlg: catDlg, catRows: catRows, expiryDlg: expiryDlg, expRows: expRows, exportDlg: exportDlg, importDlg: importDlg, dupsDlg: dupsDlg, dupGroups: dupGroups, parseImport: parseImport, diffImport: diffImport, modal: modal, closeM: closeM, download: download };
})();
