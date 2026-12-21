/* N29 / BUY-05 UI: local purchase orders + receiving (GRN). On-device only; never contacts a supplier.
   Every state change asks the person to confirm (the app's own question box, nova-dialog.js) and passes {confirmed:true} to the store. */
(function () {
  'use strict';
  var PO = window.NovaPurchaseOrders, L = window.NovaStockLedger;
  var ledger = L.createLedger(localStorage), store = PO.createStore(localStorage, ledger);
  var AR = { draft: 'مسودة', sent: 'مُرسل', accepted: 'مقبول', partial: 'استلام جزئي', received: 'تم الاستلام', 'closed-short': 'مكتمل مع إلغاء الباقي', cancelled: 'ملغي' };
  var ERR = { 'confirmation-required': 'يلزم التأكيد', 'bad-transition': 'الإجراء غير متاح في هذه الحالة', 'bad-lot': 'رقم التشغيلة مطلوب', 'bad-expiry': 'تاريخ الصلاحية غير صحيح (YYYY-MM-DD)', 'bad-qty': 'الكمية غير صحيحة', 'bad-cost': 'التكلفة غير صحيحة', 'duplicate-grn': 'رقم الاستلام مستخدم', 'has-receipts': 'لا يمكن الإلغاء بعد الاستلام', 'missing-ref': 'رقم الاستلام مطلوب', 'no-lines': 'لا توجد أصناف', 'bad-supplier': 'المورد مطلوب', 'duplicate-line': 'صنف مكرر', 'duplicate-lot-line': 'تشغيلة مكررة في نفس الاستلام' };
  var WARN = { expired: 'منتهي الصلاحية', 'short-expiry': 'صلاحية أقل من 90 يومًا', unordered: 'صنف غير مطلوب في أمر الشراء', 'over-receipt': 'استلام أكثر من المطلوب', 'cost-differs': 'التكلفة تختلف عن أمر الشراء', 'invoice-vs-grn': 'كمية الفاتورة تختلف عن المستلم', 'invoice-vs-po': 'كمية الفاتورة أكبر من أمر الشراء' };
  function $(id) { return document.getElementById(id); }
  function el(tag, text, cls) { var e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; }
  function say(m) { $('poStatus').textContent = m; }
  function err(e) { say(ERR[e.code] || ('خطأ: ' + (e.code || e.message))); }
  function lines(id) { return $(id).value.split('\n').map(function (s) { return s.split(',').map(function (x) { return x.trim(); }); }).filter(function (a) { return a.length > 1 || a[0]; }); }
  function ask(text, opts) { return window.novaDialog && typeof window.novaDialog.confirm === 'function' ? window.novaDialog.confirm(text, opts) : Promise.resolve(window.confirm(text)); }
  function locked(fn) {
    function run() { window.NovaReceiptOperations.recover(localStorage); return fn(); }
    return navigator.locks?.request ? navigator.locks.request('nova-rx-stock', run) : Promise.resolve().then(run);
  }
  function act(label, fn) { var b = el('button', label, 'row-action'); b.type = 'button'; b.onclick = async function () { if (b.disabled || !(await ask(label + '؟', { title: label, ok: label }))) return; b.disabled = true; try { await locked(fn); say('تم'); } catch (e) { err(e); } render(); }; return b; }
  function render() {
    var box = $('poList'); box.textContent = '';
    try { store.dedupeDrafts && store.dedupeDrafts('auto'); } catch (e) { /* the list still shows */ }
    var all = store.list(); if (!all.length) box.appendChild(el('p', 'لا توجد أوامر شراء محلية', 'hint'));
    var gone = all.filter(function (po) { return po.state === 'cancelled' && (po.history || []).some(function (h) { return h && h.by === 'draft-delete'; }); }); /* R70: a draft deleted from «المسودات» leaves this list too (the history stays stored) */
    all = all.filter(function (po) { return gone.indexOf(po) < 0; });
    var dups = all.filter(function (po) { return po.dupOf; }); all = all.filter(function (po) { return !po.dupOf; });
    if (dups.length) { var dn = el('p', dups.length + ' مسودة مكررة اتلغت (نفس المورد ونفس الأصناف والكميات): ' + dups.map(function (po) { return po.id + ' = ' + po.dupOf; }).join('، '), 'hint'); dn.setAttribute('data-po-dups', String(dups.length)); box.appendChild(dn); }
    all.forEach(function (po) {
      var d = el('div', null, 'offer'); d.setAttribute('data-po', po.id); d.setAttribute('data-state', po.state);
      d.appendChild(el('h3', po.id + ' — ' + po.supplier + ' — ' + AR[po.state]));
      var detail = el('a', 'تفاصيل الطلبية وفواتير الاستلام', 'row-action');
      detail.href = '/index.html?order=' + encodeURIComponent(po.id) + '#receiving';
      d.appendChild(detail);
      po.lines.forEach(function (l) { d.appendChild(el('p', (l.name || l.code) + ' — مطلوب ' + l.qty + ' · مستلم ' + l.received + (l.cost > 0 ? ' · سعر الشراء ' + l.cost : ' · تكلفة غير معروفة'))); });
      po.grns.forEach(function (g) { g.warnings.forEach(function (w) { d.appendChild(el('p', '⚠ ' + g.ref + ': ' + (WARN[w.type] || w.type) + ' ' + w.code, 'warning')); }); });
      var C = { confirmed: true };
      if (po.state === 'draft') d.appendChild(act('إرسال', function () { store.send(po.id, C); }));
      if (po.state === 'sent') d.appendChild(act('قبول المورد', function () { store.accept(po.id, C); }));
      if (['draft', 'sent', 'accepted'].indexOf(po.state) >= 0 && !po.grns.length) d.appendChild(act('إلغاء', function () { store.cancel(po.id, C); }));
      if (['sent', 'accepted', 'partial'].indexOf(po.state) >= 0) { var r = el('button', 'استلام', 'row-action'); r.type = 'button'; r.onclick = function () { $('grnPo').value = po.id; $('grnRef').focus(); }; d.appendChild(r); }
      box.appendChild(d);
    });
  }
  /* the order lines are typed in a small table (code, name, quantity, cost); the hidden text field below it keeps the same lines for scripts */
  function rowEl(v) {
    var r = el('div', null, 'po-row'), f = [['code', 'الكود', 'text', 'ltr'], ['name', 'اسم الصنف', 'text', 'auto'], ['qty', 'الكمية', 'number', 'ltr'], ['cost', 'سعر الشراء', 'number', 'ltr']];
    f.forEach(function (x) { var i = document.createElement('input'); i.type = x[2]; i.setAttribute('data-po-f', x[0]); i.setAttribute('aria-label', x[1]); i.dir = x[3]; if (x[2] === 'number') { i.min = x[0] === 'qty' ? '1' : '0'; i.step = x[0] === 'qty' ? '1' : '0.01'; } i.value = v && v[x[0]] != null ? v[x[0]] : ''; i.oninput = syncRows; r.appendChild(i); });
    var rm = el('button', '×', 'row-action'); rm.type = 'button'; rm.setAttribute('aria-label', 'حذف السطر'); rm.onclick = function () { r.remove(); syncRows(); }; r.appendChild(rm); return r;
  }
  function rowVals() { return [].slice.call(document.querySelectorAll('#poRows .po-row')).map(function (r) { var g = function (k) { return r.querySelector('[data-po-f="' + k + '"]').value.trim(); }; return { code: g('code'), name: g('name'), qty: g('qty'), cost: g('cost') }; }).filter(function (v) { return v.code || v.name || v.qty || v.cost; }); }
  function syncRows() { var vs = rowVals(); if (vs.length) $('poLines').value = vs.map(function (v) { return [v.code, v.qty, v.cost || '0', v.name].join(','); }).join('\n'); }
  if ($('poAddRow')) { $('poAddRow').onclick = function () { $('poRows').appendChild(rowEl()); }; $('poRows').appendChild(rowEl()); }
  /* receiving lines and invoice quantities: the same small tables (no «code,lot,date» typed text); each keeps its hidden text field in step */
  function grid(rowsId, addId, taId, cls, f, join) {
    var box = $(rowsId), ta = $(taId); if (!box || !ta) return null;
    function sync() { var vs = [].slice.call(box.querySelectorAll('.po-row')).map(function (r) { return f.map(function (x) { return r.querySelector('[data-po-f="' + x[0] + '"]').value.trim(); }); }).filter(function (a) { return a.some(Boolean); }); if (vs.length) ta.value = vs.map(join).join('\n'); }
    function row() { var r = el('div', null, 'po-row ' + cls); f.forEach(function (x) { var i = document.createElement('input'); i.type = x[2]; i.setAttribute('data-po-f', x[0]); i.setAttribute('aria-label', x[1]); i.dir = x[3]; if (x[2] === 'number') { i.min = '0'; i.step = x[0] === 'qty' || x[0] === 'invqty' ? '1' : '0.01'; } i.oninput = sync; r.appendChild(i); }); var rm = el('button', '×', 'row-action'); rm.type = 'button'; rm.setAttribute('aria-label', 'حذف السطر'); rm.onclick = function () { r.remove(); sync(); }; r.appendChild(rm); return r; }
    $(addId).onclick = function () { box.appendChild(row()); }; box.appendChild(row());
    return { reset: function () { ta.value = ''; box.textContent = ''; box.appendChild(row()); } };
  }
  var grnG = grid('grnRows', 'grnAddRow', 'grnLines', 'po-grn', [['code', 'الكود', 'text', 'ltr'], ['lot', 'التشغيلة', 'text', 'ltr'], ['expiry', 'الصلاحية', 'date', 'ltr'], ['qty', 'الكمية', 'number', 'ltr'], ['cost', 'سعر الشراء', 'number', 'ltr']], function (a) { return a.join(','); });
  var invG = grid('invRows', 'invAddRow', 'grnInvoice', 'po-inv', [['code', 'الكود', 'text', 'ltr'], ['invqty', 'كمية الفاتورة', 'number', 'ltr']], function (a) { return a.join(','); });
  $('poCreate').onclick = async function () {
    try {
      const draft = { supplier: $('poSupplier').value.trim(), lines: lines('poLines').map(function (a) { return { code: a[0], name: a[3] || '', qty: Number(a[1]), cost: Number(a[2]) }; }) };
      await locked(() => store.create(draft));
      $('poLines').value = ''; if ($('poRows')) { $('poRows').textContent = ''; $('poRows').appendChild(rowEl()); } say('تم إنشاء مسودة (لم يُرسل شيء للمورد)');
    } catch (e) { err(e); } render();
  };
  $('grnSave').onclick = async function () {
    var id = $('grnPo').value.trim();
    if (!(await ask('تأكيد استلام البضاعة وإضافتها للمخزون؟', { title: 'استلام البضاعة', ok: 'استلم' }))) return;
    try {
      var inv = {}; lines('grnInvoice').forEach(function (a) { inv[a[0]] = Number(a[1]); });
      var grn = { ref: $('grnRef').value.trim(), invoice: { qty: inv }, lines: lines('grnLines').map(function (a) { return { code: a[0], lot: a[1], expiry: a[2], qty: Number(a[3]), cost: Number(a[4]) }; }) };
      var r = await locked(() => store.receive(id, grn, { confirmed: true }));
      try { if (window.novaReceiptSync) window.novaReceiptSync.afterReceive(r.po, grn); } catch (_) {} // S2-03: queue the receipt for the other devices
      say(r.warnings.length ? 'تم الاستلام مع ' + r.warnings.length + ' تنبيه' : 'تم الاستلام'); $('grnLines').value = ''; $('grnInvoice').value = ''; if (grnG) grnG.reset(); if (invG) invG.reset();
    } catch (e) { err(e); } render();
  };
  $('openPo').onclick = function () { render(); $('poDialog').showModal(); };
  $('closePo').onclick = function () { $('poDialog').close(); };
  window.novaPurchaseOrders = { store: store, ledger: ledger, render: render };
})();
