/* NOVA Rx — PUR-03: Self-contained Invoice History (سجل الفواتير) module.
   Reads supplier receipts from the existing localStorage data source (`nova-rx-receipts-v1`
   via NovaReceiptOperations.readRaw when available, plus `nova.purchase.orders` for PO context).
   Read-only: never writes or mutates receipts, orders, lots, or stock ledger.
   Works as a browser script (`window.NovaPurchasesHistory`, `window.mountInvoiceHistory`) and in Node (`module.exports`). */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(root);
  } else {
    var api = factory(root);
    root.NovaPurchasesHistory = api;
    root.mountInvoiceHistory = api.mountInvoiceHistory;
  }
})(typeof window !== 'undefined' ? window : globalThis, function (root) {
  'use strict';

  var RECEIPTS_KEY = 'nova-rx-receipts-v1';
  var ORDERS_KEY = 'nova.purchase.orders';

  var AR_MONTHS = [
    'يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو',
    'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'
  ];

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* R99: a test record named «…-CANCEL-…» and catalogue junk never show on this screen (display only; the stored receipt is untouched) */
  function invL(n) { var I = root.NovaPurchaseIntel; return I && I.invLabel ? I.invLabel(n) : String(n == null ? '' : n); }
  function dnh(n) { var I = root.NovaPurchaseIntel; return I && I.displayName ? I.displayName(n) : String(n == null ? '' : n); }

  /* R98: every action has a VISIBLE result. A print opens a real preview (what will be printed, with «اطبع» / «إغلاق» / Esc), and every other action says so on screen (a green strip at the top of the page + the pressed button says «✓ …» for a few seconds). */
  function visibleSay(doc, msg) {
    try {
      var old = doc.getElementById('purVisSay'); if (old) old.remove();
      var el = doc.createElement('div'); el.id = 'purVisSay'; el.setAttribute('role', 'status'); el.textContent = msg; doc.body.appendChild(el);
      setTimeout(function () { try { el.remove(); } catch (_) {} }, 7000);
    } catch (_) {}
  }
  function flashBtn(btn, txt) {
    try { if (!btn) return; if (!btn.__t0) btn.__t0 = btn.textContent; btn.textContent = txt; btn.classList.add('done'); clearTimeout(btn.__tm); btn.__tm = setTimeout(function () { btn.textContent = btn.__t0; btn.classList.remove('done'); btn.__t0 = null; }, 3000); } catch (_) {}
  }
  /* R99: the print page carries its OWN Arabic font (the app's Cairo), so the preview and the paper show real letters even where the system has no Arabic font — never boxes */
  function withFont(html) {
    var css = '<style data-nova-print-font>@font-face{font-family:"NovaPrintAr";src:url("' + (root.location && root.location.origin ? root.location.origin : '') + '/fonts/cairo.woff") format("woff");font-weight:200 1000;font-display:block}html,body,table,th,td,h1,h2,h3,p,small,b,span,div{font-family:"NovaPrintAr",Cairo,Tahoma,sans-serif!important}</style>';
    var s = String(html || ''); return /<\/head>/i.test(s) ? s.replace(/<\/head>/i, css + '</head>') : css + s;
  }
  function printPreview(html, title, doc) {
    doc = doc || document; html = withFont(html);
    var old = doc.getElementById('purPrintPreview'); if (old) { try { old.close(); } catch (_) {} old.remove(); }
    var dlg = doc.createElement('dialog'); dlg.id = 'purPrintPreview'; dlg.setAttribute('aria-label', title || 'معاينة الطباعة');
    dlg.innerHTML = '<div class="ppv-head"><h2>' + esc(title || 'معاينة الطباعة') + '</h2><button type="button" class="ppv-x" data-ppv="close" aria-label="إغلاق المعاينة">×</button></div>' +
      '<iframe class="ppv-frame" title="' + esc(title || 'معاينة الطباعة') + '"></iframe>' +
      '<div class="ppv-foot"><button type="button" class="ppv-print" data-ppv="print">اطبع</button><button type="button" class="ppv-close" data-ppv="close">إغلاق</button></div>';
    doc.body.appendChild(dlg);
    var fr = dlg.querySelector('iframe'); fr.srcdoc = html; window.__lastPrintHtml = html;
    var shut = function () { try { dlg.close(); } catch (_) {} dlg.remove(); };
    dlg.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-ppv]'); if (b) { if (b.getAttribute('data-ppv') === 'close') shut(); else { try { var w9 = fr.contentWindow, go = function () { w9.focus(); w9.print(); }; if (w9.document.fonts && w9.document.fonts.ready) w9.document.fonts.ready.then(go, go); else go(); } catch (_) {} } } else if (e.target === dlg) shut(); });
    dlg.addEventListener('close', function () { try { dlg.remove(); } catch (_) {} });
    dlg.showModal(); var pb = dlg.querySelector('.ppv-print'); if (pb) pb.focus();
    return dlg;
  }
  root.novaPrintHtml = withFont; root.novaPrintPreview = printPreview; root.novaVisibleSay = visibleSay; root.novaFlashBtn = flashBtn;

  function formatMoney(n) {
    var num = Math.round((Number(n) || 0) * 100) / 100;
    return num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ج.م';
  }

  function formatArabicDate(dateStr) {
    if (!dateStr) return '—';
    var raw = String(dateStr).trim();
    var m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(raw);
    if (m) {
      var year = Number(m[1]);
      var month = Number(m[2]);
      var day = Number(m[3]);
      if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
        return day + ' ' + AR_MONTHS[month - 1] + ' ' + year;
      }
    }
    var parsed = new Date(raw);
    if (!isNaN(parsed.getTime())) {
      return parsed.getUTCDate() + ' ' + AR_MONTHS[parsed.getUTCMonth()] + ' ' + parsed.getUTCFullYear();
    }
    return raw;
  }

  function readStoreArray(storage, key) {
    if (!storage || typeof storage.getItem !== 'function') return [];
    try {
      var ops = root && root.NovaReceiptOperations;
      var raw = ops && typeof ops.readRaw === 'function' ? ops.readRaw(storage, key) : storage.getItem(key);
      if (!raw) return [];
      var parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function getEffectiveLines(receipt) {
    if (!receipt || !Array.isArray(receipt.lines)) return [];
    var ops = root && root.NovaReceiptOperations;
    if (ops && typeof ops.effectiveLines === 'function') {
      try {
        return ops.effectiveLines(receipt);
      } catch (_) {}
    }
    var corrections = Array.isArray(receipt.corrections) ? receipt.corrections : [];
    return receipt.lines.map(function (line, index) {
      var delta = corrections.reduce(function (sum, corr) {
        var changes = Array.isArray(corr && corr.changes) ? corr.changes : [];
        return sum + changes.filter(function (ch) { return ch && ch.index === index; }).reduce(function (n, ch) {
          return n + (Number(ch.delta) || 0);
        }, 0);
      }, 0);
      return Object.assign({}, line, { qty: (Number(line && line.qty) || 0) + delta });
    });
  }

  function computeReceiptTotal(receipt) {
    return getEffectiveLines(receipt).reduce(function (sum, line) {
      return sum + (Number(line.qty) || 0) * (Number(line.cost) || 0);
    }, 0);
  }

  function computeReceiptBoxes(receipt) {
    return getEffectiveLines(receipt).reduce(function (sum, line) {
      return sum + (Number(line.qty) || 0);
    }, 0);
  }

  function classifyReceipt(receipt, ordersById) {
    var isDraft = Boolean(
      receipt && (
        receipt.draft === true ||
        receipt.status === 'draft' ||
        receipt.state === 'draft' ||
        receipt.pending === true
      )
    );

    var corrections = Array.isArray(receipt && receipt.corrections) ? receipt.corrections : [];
    var totalCorrectionDelta = 0;
    var hasCorrectionChange = false;
    corrections.forEach(function (corr) {
      var changes = Array.isArray(corr && corr.changes) ? corr.changes : [];
      changes.forEach(function (ch) {
        var d = Number(ch && ch.delta) || 0;
        if (d !== 0) {
          hasCorrectionChange = true;
          totalCorrectionDelta += d;
        }
      });
    });

    var warnings = Array.isArray(receipt && receipt.warnings) ? receipt.warnings : [];
    var hasDiscrepancyWarning = warnings.some(function (w) {
      var t = typeof w === 'string' ? w : (w && w.type ? w.type : '');
      return t === 'over-receipt' || t === 'unordered' || t === 'cost-differs' || t === 'invoice-vs-grn' || t === 'invoice-vs-po';
    });

    var poShortage = 0;
    var poExcess = 0;
    var poBonus = 0;
    var poCostDiff = false;
    var recO = 0, recS = 0, recD = 0, recPds = [];
    var hasPoDiff = false;
    var po = receipt && receipt.poId && ordersById ? ordersById[receipt.poId] : null;
    if (po && Array.isArray(po.lines)) {
      var effLines = getEffectiveLines(receipt);
      po.lines.forEach(function (poLine) {
        var matching = effLines.filter(function (l) { return l.code === poLine.code; });
        var got = matching.reduce(function (s, l) { var b = Number(l.bonus) || 0; poBonus += b; return s + (Number(l.qty) || 0) - b; }, 0); // bonus boxes are free extras, not over-receipt
        var gotAll = Number.isFinite(Number(poLine.received)) && Number(poLine.received) > got ? Number(poLine.received) - (matching.reduce(function (s, l) { return s + (Number(l.bonus) || 0); }, 0)) : got;
        var defHere = matching.reduce(function (s, l) { return s + (l.defect ? Math.max(0, Number(l.defect.qty) || 0) : 0); }, 0);
        recO += Number(poLine.qty) || 0; recD += defHere; recS += Number.isFinite(Number(poLine.received)) ? Math.min(Number(poLine.received), Number(poLine.qty) || 0) : Math.max(0, got - defHere);
        matching.forEach(function (l) { var c9 = Number(l.invoiceCost != null ? l.invoiceCost : l.cost) || 0; if (c9 > 0 && Number(poLine.cost) > 0 && Math.abs(c9 - Number(poLine.cost)) > 0.004) recPds.push((po.lines.length > 1 ? String(l.name || poLine.name || '') + ': ' : '') + (root.NovaPurchaseIntel && root.NovaPurchaseIntel.priceDiff ? root.NovaPurchaseIntel.priceDiff(poLine.cost, c9) : 'اتطلب ' + Number(poLine.cost).toFixed(2) + ' واستلمت ' + c9.toFixed(2))); });
        if (gotAll < poLine.qty) { poShortage += (poLine.qty - gotAll); hasPoDiff = true; }
        else if (got > poLine.qty) { poExcess += (got - poLine.qty); hasPoDiff = true; }
        if (matching.some(function (l) { return Math.round((Number(l.invoiceCost != null ? l.invoiceCost : l.cost) || 0) * 100) !== Math.round((Number(poLine.cost) || 0) * 100); })) {
          hasPoDiff = true; poCostDiff = true;
        }
      });
      effLines.forEach(function (l) {
        if (!po.lines.some(function (poLine) { return poLine.code === l.code; })) {
          hasPoDiff = true;
        }
      });
    }

    var ExplicitDiff = typeof (receipt && receipt.discrepancyText) === 'string' && receipt.discrepancyText.trim()
      ? receipt.discrepancyText.trim()
      : '';

    // with the order at hand, over-receipt/cost warnings are re-checked above (bonus boxes and the bonus-averaged cost are not a difference)
    if (po && Array.isArray(po.lines)) hasDiscrepancyWarning = warnings.some(function (w) { var t = typeof w === 'string' ? w : (w && w.type ? w.type : ''); return t === 'unordered' || t === 'invoice-vs-grn' || t === 'invoice-vs-po'; });
    var hasDiff = Boolean(!isDraft && (hasCorrectionChange || hasDiscrepancyWarning || hasPoDiff || ExplicitDiff || receipt.poState === 'partial'));

    var cancelled = !!(receipt && receipt.cancelled);
    var statusKind = cancelled ? 'cancel' : (isDraft ? 'draft' : (hasDiff ? 'diff' : 'ok'));
    var statusLabel = 'تم الاستلام';
    if (cancelled) {
      statusLabel = 'ملغية'; // R90: a cancelled invoice says so, with the reason and who cancelled it in the details
    } else if (isDraft) {
      statusLabel = 'مسودة';
    } else if (hasDiff) {
      if (ExplicitDiff) {
        statusLabel = ExplicitDiff;
      } else if (hasCorrectionChange && totalCorrectionDelta < 0) {
        statusLabel = 'فرق: ' + Math.abs(totalCorrectionDelta) + ' ناقص';
      } else if (hasCorrectionChange && totalCorrectionDelta > 0) {
        statusLabel = 'فرق: +' + totalCorrectionDelta + ' زيادة';
      } else if (poShortage > 0 && poExcess === 0 && recD > 0) {
        statusLabel = 'فرق: باقي ' + Math.max(0, recO - recS) + ' للاستلام'; /* R100: the SAME «remaining» the waiting list shows (not-arrived + damaged), never a different number */
      } else if (poShortage > 0 && poExcess === 0) {
        statusLabel = 'فرق: ' + poShortage + ' ناقص';
      } else if (poExcess > 0 && poShortage === 0) {
        statusLabel = 'فرق: +' + poExcess + ' زيادة';
      } else if (poCostDiff && poShortage === 0 && poExcess === 0) {
        statusLabel = 'السعر اتغير';
      } else {
        statusLabel = 'فرق';
      }
    }

    if (!isDraft && !cancelled && poBonus > 0) statusLabel += ' · بونص ' + poBonus;

    return {
      isDraft: isDraft,
      hasDiff: hasDiff,
      statusKind: statusKind,
      statusLabel: statusLabel,
      correctionDelta: totalCorrectionDelta,
      poShortage: poShortage,
      poExcess: poExcess,
      recNums: po && recO > 0 && (recD > 0 || recO > recS) ? { ordered: recO, sound: recS, damaged: recD, pds: recPds.filter(function (t, i, a) { return a.indexOf(t) === i; }) } : null
    };
  }

  function sortTimestamp(r, idx) {
    var raw = (r && (r.at || r.date || r.createdAt)) || '';
    var t = Date.parse(raw);
    if (!isNaN(t)) return t;
    return idx;
  }

  function loadHistoryItems(storage) {
    var st = storage || (typeof localStorage !== 'undefined' ? localStorage : null);
    var rawReceipts = readStoreArray(st, RECEIPTS_KEY).filter(function (r) {
      return r && typeof r === 'object' && Array.isArray(r.lines);
    });
    var rawOrders = readStoreArray(st, ORDERS_KEY);
    var ordersById = {};
    rawOrders.forEach(function (o) {
      if (o && o.id) ordersById[o.id] = o;
    });

    // Sort newest first; when timestamps tie or are date-only, later array entries (newest appends) come first.
    var indexed = rawReceipts.map(function (r, idx) {
      var info = classifyReceipt(r, ordersById);
      var effLines = getEffectiveLines(r);
      return {
        raw: r,
        idx: idx,
        ts: sortTimestamp(r, idx),
        id: String(r.id || ('RCV-' + (idx + 1))),
        supplier: String(r.supplier || 'مورد غير محدد'),
        invoice: String(r.invoice || '—'),
        dateRaw: String(r.date || r.at || ''),
        dateFormatted: formatArabicDate(r.date || r.at),
        dateKey: String(r.date || r.at || '').slice(0, 10),
        total: computeReceiptTotal(r),
        totalFormatted: formatMoney(computeReceiptTotal(r)),
        boxes: computeReceiptBoxes(r),
        lines: effLines,
        originalLines: r.lines || [],
        corrections: Array.isArray(r.corrections) ? r.corrections : [],
        poId: r.poId || null,
        isDraft: info.isDraft,
        hasDiff: info.hasDiff,
        statusKind: info.statusKind,
        statusLabel: info.statusLabel,
        recNums: info.recNums,
        cancelled: r.cancelled || null
      };
    });

    indexed.sort(function (a, b) {
      if (b.ts !== a.ts) return b.ts - a.ts;
      return b.idx - a.idx;
    });

    return indexed;
  }

  function isCodeQuery(q) { return /^[a-z0-9][a-z0-9_.\/-]*$/i.test(q) && /[0-9-]/.test(q); }
  function codesOf(item) { var c = [String(item.invoice || ''), String(item.rawInvoice || (item.raw && item.raw.invoice) || ''), String(item.poId || '')]; try { var II = typeof window !== 'undefined' && window.NovaPurchaseIntel; if (II && II.invLabel) c.push(String(II.invLabel(item.invoice))); } catch (_) { /* label only */ } return c.map(function (x) { return x.toLocaleLowerCase(); }); }
  /* R102 (Nova): a code query is either a FULL match (that invoice only) or a PREFIX search (every code that starts with it) — and the screen says which one it did, with the count */
  function rawCodesOf(item) { return codesOf(item).slice(0, 3); } /* the codes written on the invoice itself (the 4th, if any, is only the display label) */
  function codeMatchKind(items, query) { var q = String(query || '').trim().toLocaleLowerCase(); if (!q || !isCodeQuery(q)) return ''; var list = items || []; if (list.some(function (it) { return codesOf(it).indexOf(q) >= 0; })) return 'exact'; return list.some(function (it) { return codesOf(it).some(function (c) { return c.indexOf(q) === 0; }); }) ? 'prefix' : 'none'; }
  function filterHistoryItems(items, query, activeFilter) {
    var q = String(query || '').trim().toLocaleLowerCase();
    var filter = activeFilter || 'all';
    var kind = codeMatchKind(items, q);
    return (items || []).filter(function (item) {
      if (filter === 'draft' && !item.isDraft) return false;
      if (filter === 'diff' && (!item.hasDiff || item.cancelled)) return false;
      if (q) {
        if (isCodeQuery(q)) { /* R100 (Nova): a query that looks like an invoice CODE (dash / digits, no Arabic, no spaces) matches the code itself or its START only — «R90-CANCEL» never drags in «R90-TEST-1» */
          var rawHit = kind === 'exact' && (items || []).some(function (it) { return rawCodesOf(it).indexOf(q) >= 0; }), codes = rawHit ? rawCodesOf(item) : codesOf(item);
          if (kind === 'exact' ? codes.indexOf(q) < 0 : !codes.some(function (c) { return c.indexOf(q) === 0; })) return false;
        } else {
          var hay = (item.invoice + ' ' + item.supplier + ' ' + (item.poId || '')).toLocaleLowerCase();
          if (hay.indexOf(q) === -1) return false;
        }
      }
      return true;
    });
  }

  function countLabel(n) {
    if (n === 0) return '0 فاتورة';
    if (n === 1) return 'فاتورة واحدة';
    if (n === 2) return 'فاتورتين';
    if (n >= 3 && n <= 10) return n + ' فواتير';
    return n + ' فاتورة';
  }

  function whenShort(v) { var d = new Date(v); if (isNaN(d.getTime())) return ''; try { return d.toLocaleString('ar-EG', { dateStyle: 'short', timeStyle: 'short' }); } catch (_) { return d.toISOString().slice(0, 16).replace('T', ' '); } }
  // R90: who received it, who approved it (the fresh approval) and when — in the list, the details and the success message
  function whoText(r) {
    r = r || {};
    var by = r.byName || '', ap = r.ap && r.ap.n ? r.ap.n : '', at = whenShort((r.ap && r.ap.at) || r.at);
    var sn = r.supNew && (r.supNew.by || r.supNew.ap) ? ' · مورد جديد: أنشأه ' + (r.supNew.by || 'غير مسجّل') + ' واعتمده ' + (r.supNew.ap || 'غير مسجّل') : '';
    /* R91: an old invoice with no approver says so out loud, never an empty gap */
    return 'استلمها: ' + (by || 'غير مسجّل') + ' · اعتمدها: ' + (ap || 'غير مسجّل') + (at ? ' · ' + at : '') + sn;
  }
  function parentK() { try { var p = typeof window !== 'undefined' && window.parent && window.parent !== window ? window.parent : null; return p && p.novaR90 ? p.novaR90 : null; } catch (_) { return null; } }
  /* R97 (competitor member #6): an invoice's due date with a simple aging — open amount from the supplier ledger, «في الميعاد» / «متأخرة N يوم» */
  function dueInfo(item) {
    try {
      var r = item.raw || {}, ms = Number(r.due) || 0; if (!ms || r.cancelled) return null;
      var led = JSON.parse(localStorage.getItem('nova.supplierAccounts') || 'null'), paid = 0, cents = 0, found = false;
      if (led && Array.isArray(led.moves)) {
        var rev = {}; led.moves.forEach(function (m) { if (m.type === 'reversal') rev[m.target] = 1; });
        led.moves.forEach(function (m) {
          if (m.id === r.id && m.type === 'invoice') { found = true; cents = m.cents || 0; }
          if ((m.type === 'payment' || m.type === 'credit') && !rev[m.id]) (m.allocations || []).forEach(function (a) { if (a.invoiceId === r.id) paid += (a.cents || 0) + (a.discount || 0); });
        });
      }
      var open = found ? Math.max(0, cents - paid) : null, days = Math.floor((Date.now() - ms) / 86400000), d = new Date(ms).toISOString().slice(0, 10);
      if (open === 0) return { kind: 'paid', text: 'الاستحقاق ' + d + ' — اتسدّدت' };
      return days > 0 ? { kind: 'late', text: 'الاستحقاق ' + d + ' — متأخرة ' + days + ' يوم' + (open ? ' · المتبقي ' + formatMoney(open / 100) : '') } : { kind: 'current', text: 'الاستحقاق ' + d + ' — في الميعاد' + (open ? ' · المتبقي ' + formatMoney(open / 100) : '') };
    } catch (_) { return null; }
  }
  function receiptLines(item) {
    return getEffectiveLines(item.raw || {}).map(function (l) { var q = l.paidQty != null ? l.paidQty : l.qty; return { key: l.key || l.code, code: l.code || l.key, name: dnh(l.name), qty: q, price: l.listCost != null ? l.listCost : (l.invoiceCost != null ? l.invoiceCost : l.cost) }; }).filter(function (l) { return l.name && Number(l.qty) > 0; });
  }
  function csvOfInvoice(item) {
    var q = function (v) { return '"' + String(v == null ? '' : v).replace(/"/g, '""') + '"'; }, r = item.raw || {};
    var rows = [['#', 'الصنف', 'الكمية', 'بونص', 'سعر العلبة', 'خصم %', 'التشغيلة', 'الصلاحية']].concat(getEffectiveLines(r).map(function (l, i) { return [i + 1, dnh(l.name), l.paidQty != null ? l.paidQty : l.qty, l.bonus || 0, l.listCost != null ? l.listCost : (l.invoiceCost != null ? l.invoiceCost : l.cost), l.discPct || 0, l.autoLot ? '' : l.lot, String(l.expiry || '').slice(0, 7)]; }));
    rows.push([], ['', 'إجمالي الفاتورة', '', '', item.totalFormatted]);
    return '\ufeff' + rows.map(function (x) { return x.map(q).join(','); }).join('\r\n');
  }
  function openReadOnlyDetailSheet(item, doc, onChange) {
    doc = doc || (typeof document !== 'undefined' ? document : null);
    if (!doc) return null;
    var existing = doc.getElementById('purHistoryDetailOverlay');
    if (existing) existing.remove();

    var previousFocus = doc.activeElement;
    var overlay = doc.createElement('div');
    overlay.id = 'purHistoryDetailOverlay';
    overlay.className = 'pur-hist-ov';
    overlay.dir = 'rtl';

    var stClass = item.statusKind === 'ok' ? 'st-ok' : (item.statusKind === 'diff' ? 'st-diff' : (item.statusKind === 'cancel' ? 'st-cancel' : 'st-draft'));

    var linesHtml = item.lines.length
      ? '<div class="pur-hist-lines-list" role="list">' +
        item.lines.map(function (l) {
          var qty = Number(l.qty) || 0;
          var cost = Number(l.cost) || 0;
          var lot = l.autoLot ? '—' : (l.lot || '—');
          var exp = String(l.expiry || '—').slice(0, 10);
          return '<div class="pur-hist-line-card" role="listitem">' +
            '<div class="pur-hist-line-top"><b dir="auto">' + esc(dnh(l.name) || l.code || '—') + '</b><span class="pur-hist-line-tot" dir="rtl">' + esc(formatMoney(qty * cost)) + '</span></div>' +
            '<div class="pur-hist-line-meta">' +
              '<span>الكمية: <b>' + esc(qty) + ' علبة</b></span>' +
              '<span>سعر العلبة: <b dir="rtl">' + esc(formatMoney(cost)) + '</b></span>' +
              '<span>الصلاحية: <b dir="ltr">' + esc(exp) + '</b></span>' +
              '<span>التشغيلة: <b dir="ltr">' + esc(lot) + '</b></span>' +
            '</div>' +
          '</div>';
        }).join('') +
        '</div>'
      : '<p class="pur-hist-note">لا توجد أصناف مسجلة في هذه الفاتورة.</p>';

    /* R99: the payable, line by line — what the supplier invoiced for the boxes that ARRIVED, the damaged part (a draft credit note, never auto-posted), and what is owed now */
    var payHtml = '';
    try {
      var I9 = root.NovaPurchaseIntel, eff = getEffectiveLines(item.raw || {}), py = I9 && I9.payable ? I9.payable(eff) : null, cds = [];
      try { cds = (JSON.parse(root.localStorage.getItem('novaSupplierCreditDraftsV1') || '[]') || []).filter(function (x) { return x && x.receiptId === (item.raw || {}).id; }); } catch (e0) { cds = []; }
      if (py && py.boxes > 0) {
        var money = function (n) { return formatMoney(n); }, cd = cds[0], approved = cd && cd.status === 'approved', rejected = cd && cd.status === 'rejected';
        var owed = approved ? py.afterCredit : py.billed;
        payHtml = '<div class="pur-hist-pay" data-hist-pay><h3>المستحق للمورد — سطر بسطر</h3>' +
          py.rows.map(function (r) { return '<p data-hist-pay-row>' + esc(dnh(r.name)) + ': استلمت ' + esc(r.qty) + ' × ' + esc(money(r.cost)) + ' = <b>' + esc(money(r.billed)) + '</b>' + (r.defectQty ? ' · منها ' + esc(r.defectQty) + ' تالف/مرتجع (' + esc(money(r.defectAmt)) + ') ما دخلوش المخزون — سليم ' + esc(r.sellable) + ' علبة' : '') + '</p>'; }).join('') +
          '<p data-hist-pay-total>إجمالي الفاتورة (كل اللي المورد فوتره): <b>' + esc(money(py.billed)) + '</b></p>' +
          (py.defect > 0 ? '<p data-hist-pay-cn>إشعار دائن للتالف: <b>−' + esc(money(py.defect)) + '</b> — ' + (approved ? 'معتمد (اتخصم من الرصيد)' : rejected ? 'مرفوض (ما اتخصمش)' : 'مسودة مستنية اعتماد المالك — لسه ما اتخصمش من الرصيد') + '</p>' : '') +
          '<p data-hist-pay-owed class="pur-hist-pay-owed">المستحق دلوقتي: <b>' + esc(money(owed)) + '</b>' + (py.defect > 0 && !approved && !rejected ? ' · بعد اعتماد الإشعار: <b>' + esc(money(py.afterCredit)) + '</b>' : '') + '</p></div>';
      }
    } catch (e1) { payHtml = ''; }

    /* R100 (Nova): ONE reconciliation line — the same text as the waiting list (ordered · arrived · remaining · owed · credit draft · after approval) + the price difference */
    var recBlock = '', recText = '';
    try {
      var IR = root.NovaPurchaseIntel, rn = item.recNums;
      if (IR && IR.reconcile && rn) {
        var pyR = IR.payable ? IR.payable(getEffectiveLines(item.raw || {})) : null, cdR = [];
        try { cdR = (JSON.parse(root.localStorage.getItem('novaSupplierCreditDraftsV1') || '[]') || []).filter(function (x) { return x && x.receiptId === (item.raw || {}).id; }); } catch (e2) { cdR = []; }
        var recR = IR.reconcile({ ordered: rn.ordered, sound: rn.sound, damaged: rn.damaged, owed: pyR ? pyR.billed : undefined, credit: pyR ? pyR.defect : undefined });
        recText = recR.text + (rn.pds && rn.pds.length ? ' · ' + rn.pds.join(' · ') : '');
        recBlock = '<div class="pur-hist-rec" data-hist-rec><h3>مطابقة الاستلام مع الطلبية</h3><p data-hist-rec-line>' + esc(recR.line) + '</p>' + (recR.money ? '<p data-hist-rec-money>' + esc(recR.money) + (cdR[0] && cdR[0].status === 'approved' ? ' (الإشعار معتمد)' : '') + '</p>' : '') + (rn.pds || []).map(function (t) { return '<p data-hist-rec-pd class="pur-hist-rec-pd">' + esc(t) + '</p>'; }).join('') + '</div>';
      }
    } catch (e3) { recBlock = ''; recText = ''; }

    var correctionsHtml = '';
    if (item.corrections && item.corrections.length) {
      correctionsHtml = '<div class="pur-hist-corr-sec"><h3>سجل الفروق والتصحيحات</h3>' +
        item.corrections.map(function (c) {
          var byName = (c.by && c.by.name) || (c.by && c.by.id) || 'مستخدم';
          var changes = Array.isArray(c.changes) ? c.changes : [];
          return '<div class="pur-hist-audit"><div class="pur-hist-audit-head"><b>' + esc(byName) + '</b><time dir="ltr">' + esc(formatArabicDate(c.at)) + '</time></div>' +
            (c.reason ? '<p class="pur-hist-audit-reason">' + esc(c.reason) + '</p>' : '') +
            changes.map(function (ch) {
              var origLine = item.originalLines[ch.index] || {};
              var pName = origLine.name || ch.code || ('سطر ' + (ch.index + 1));
              var d = Number(ch.delta) || 0;
              return '<p class="pur-hist-audit-line">' + esc(pName) + ': ' + esc(ch.before) + ' ← ' + esc(ch.after) + ' (<b dir="ltr">' + (d > 0 ? '+' : '') + esc(d) + '</b>)</p>';
            }).join('') +
            '</div>';
        }).join('') +
        '</div>';
    }

    overlay.innerHTML =
      '<div class="pur-hist-dlg" role="dialog" aria-modal="true" aria-labelledby="purHistDetailTitle">' +
        '<div class="pur-hist-dlg-head">' +
          '<div>' +
            '<h2 id="purHistDetailTitle">فاتورة ' + esc(invL(item.invoice)) + ' — ' + esc(item.supplier) + '</h2>' +
            '<p class="pur-hist-dlg-sub">' + esc(item.dateFormatted) + (item.poId ? ' · أمر شراء ' + esc(item.poId) : '') + '</p>' +
          '</div>' +
          '<button type="button" class="pur-hist-close" data-pur-hist-close aria-label="إغلاق تفاصيل الفاتورة">×</button>' +
        '</div>' +
        '<div class="pur-hist-dlg-body">' +
          '<div class="pur-hist-summary-bar">' +
            '<div><small>الحالة</small><span class="st ' + stClass + '">' + esc(item.statusLabel + (item.raw && item.raw.pending ? ' · يحتاج استكمال' : '')) + '</span></div>' +
            '<div><small>عدد الأصناف</small><b>' + esc(item.lines.length) + '</b></div>' +
            '<div><small>إجمالي العلب</small><b>' + esc(item.boxes) + ' علبة</b></div>' +
            '<div><small>إجمالي الفاتورة</small><b dir="rtl">' + esc(item.totalFormatted) + '</b></div>' +
          '</div>' +
          '<p class="pur-hist-who" id="purHistWho">' + esc(whoText(item.raw)) + '</p>' +
          (function () { var di = dueInfo(item); return di ? '<p class="pur-hist-due ' + di.kind + '" data-pur-hist-due>' + esc(di.text) + '</p>' : ''; })() +
          (item.cancelled ? '<div class="pur-hist-cancelled" role="status"><b>الفاتورة دي ملغية</b><span>السبب: ' + esc(item.cancelled.reason || '—') + '</span><span>ألغاها: ' + esc(item.cancelled.by || '—') + ' · اعتمد الإلغاء: ' + esc(item.cancelled.ap || '—') + ' · ' + esc(whenShort(item.cancelled.at)) + '</span></div>' : '') +
          '<h3>الأصناف المستلمة' + (item.cancelled ? ' (قبل الإلغاء)' : '') + '</h3>' +
          linesHtml + recBlock + payHtml +
          correctionsHtml +
        '</div>' +
        '<div class="pur-hist-dlg-foot">' +
          (!(item.raw && item.raw.pending) ? '<span class="pur-hist-acts"><button type="button" class="pur-hist-btn" data-pur-hist-reorder>أعد طلب نفس الأصناف</button><button type="button" class="pur-hist-btn" data-pur-hist-return>مرتجع للمورد</button><button type="button" class="pur-hist-btn" data-pur-hist-print>طباعة</button><button type="button" class="pur-hist-btn" data-pur-hist-export>تصدير</button></span>' : '') +
          (!item.cancelled && !(item.raw && item.raw.pending) && parentK() ? '<span class="pur-hist-cancel-box"><input type="text" id="purHistCancelWhy" class="pur-hist-cancel-why" placeholder="سبب الإلغاء (لازم يتكتب)" aria-label="سبب إلغاء الفاتورة" maxlength="160"><button type="button" class="pur-hist-btn pur-hist-cancel-btn" id="purHistCancelBtn">إلغاء الفاتورة</button></span><span class="pur-hist-cancel-msg" id="purHistCancelMsg" role="alert" hidden></span>' : '<span class="pur-hist-ro-badge">' + (item.cancelled ? 'ملغية — للقراءة فقط' : 'عرض للقراءة فقط') + '</span>') +
          '<button type="button" class="pur-hist-btn" data-pur-hist-close>إغلاق</button>' +
        '</div>' +
      '</div>';

    doc.body.appendChild(overlay);

    function close() {
      overlay.remove();
      doc.removeEventListener('keydown', onKey, true);
      if (previousFocus && typeof previousFocus.focus === 'function') {
        try { previousFocus.focus(); } catch (_) {}
      }
    }

    function onKey(e) {
      if (e.key === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        close();
      }
    }

    doc.addEventListener('keydown', onKey, true);
    overlay.addEventListener('click', function (e) {
      if (e.target === overlay || (e.target.closest && e.target.closest('[data-pur-hist-close]'))) {
        close();
      }
    });

    overlay.addEventListener('click', function (e) {
      var t = e.target.closest && e.target.closest('[data-pur-hist-reorder],[data-pur-hist-return],[data-pur-hist-print],[data-pur-hist-export]'); if (!t) return;
      var say = function (m) { var el = overlay.querySelector('#purHistCancelMsg'); if (el) { el.textContent = m; el.hidden = false; el.className = 'pur-hist-cancel-msg ok'; } else { var p = doc.createElement('p'); p.className = 'pur-hist-cancel-msg ok'; p.setAttribute('role', 'status'); p.textContent = m; overlay.querySelector('.pur-hist-dlg-foot').appendChild(p); } };
      if (t.hasAttribute('data-pur-hist-reorder')) {
        var lines = receiptLines(item); window.dispatchEvent(new CustomEvent('nova-reorder', { detail: { lines: lines, supplier: item.supplier, invoice: item.invoice } })); close();
      } else if (t.hasAttribute('data-pur-hist-return')) {
        try { var p = window.parent; if (p && p.novaSupplierReturns && p.novaSupplierReturns.open) { p.novaSupplierReturns.open(); say('اتفتحت شاشة مرتجع المورد — اختار المورد «' + item.supplier + '» والأصناف من فاتورة ' + item.invoice + '.'); } else say('شاشة المرتجعات مش جاهزة دلوقتي — افتحها من «الحسابات» ← مرتجع للمورد.'); } catch (_) { say('شاشة المرتجعات مش جاهزة دلوقتي — افتحها من «الحسابات».'); }
      } else if (t.hasAttribute('data-pur-hist-print')) {
        var body = '<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>فاتورة ' + esc(invL(item.invoice)) + '</title><style>body{font:15px Cairo,Tahoma,sans-serif;margin:24px}table{border-collapse:collapse;width:100%}th,td{border:1px solid #888;padding:6px 8px;text-align:right}th{background:#eee}</style></head><body><h1>فاتورة ' + esc(invL(item.invoice)) + ' — ' + esc(item.supplier) + '</h1><p>' + esc(item.dateFormatted) + '</p><table><thead><tr><th>#</th><th>الصنف</th><th>الكمية</th><th>بونص</th><th>السعر</th><th>خصم</th></tr></thead><tbody>' + getEffectiveLines(item.raw || {}).map(function (l, i) { return '<tr><td>' + (i + 1) + '</td><td>' + esc(dnh(l.name)) + '</td><td>' + esc(l.paidQty != null ? l.paidQty : l.qty) + '</td><td>' + esc(l.bonus || '—') + '</td><td>' + esc(l.listCost != null ? l.listCost : (l.invoiceCost != null ? l.invoiceCost : l.cost)) + '</td><td>' + (l.discPct ? esc(l.discPct) + '%' : '—') + '</td></tr>'; }).join('') + '</tbody></table><h3>الإجمالي: ' + esc(item.totalFormatted) + '</h3>' + (recText ? '<p data-print-rec>' + esc(recText) + '</p>' : '') + '</body></html>';
        window.__lastPrintHtml = body;
        printPreview(body, 'معاينة طباعة — فاتورة ' + invL(item.invoice), doc);
        say('اتفتحت معاينة الطباعة — اضغط «اطبع» جواها.');
      } else {
        var csv = csvOfInvoice(item); window.__lastExport = { name: 'nova-invoice-' + String(invL(item.invoice)).replace(/[^\w-]+/g, '_') + '.csv', csv: csv };
        try { var u = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })), a = doc.createElement('a'); a.href = u; a.download = window.__lastExport.name; doc.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 4000); } catch (_) {}
        say('اتصدّرت الفاتورة — اتنزّل ملف ' + window.__lastExport.name);
        visibleSay(doc, '✓ اتصدّرت الفاتورة ' + invL(item.invoice) + ' — اتنزّل ملف ' + window.__lastExport.name); flashBtn(t, 'اتصدّرت');
      }
    });

    var closeBtn = overlay.querySelector('[data-pur-hist-close]');
    if (closeBtn) closeBtn.focus();
    function markCancelled(r, reasonText) { /* R93: the details that are open while the cancel succeeds say «ملغية» at once — the same status as the list and as the details opened afterwards */
      try {
        var nowIso = new Date().toISOString();
        item.cancelled = { at: nowIso, by: r.by || '', ap: r.ap || '', reason: reasonText }; item.statusLabel = 'ملغية'; item.statusKind = 'cancel';
        var st = overlay.querySelector('.pur-hist-summary-bar .st'); if (st) { st.textContent = 'ملغية'; st.className = 'st st-cancel'; }
        var who = overlay.querySelector('#purHistWho');
        if (who && !overlay.querySelector('.pur-hist-cancelled')) {
          var box = doc.createElement('div'); box.className = 'pur-hist-cancelled'; box.setAttribute('role', 'status');
          box.innerHTML = '<b>الفاتورة دي ملغية</b><span>السبب: ' + esc(reasonText || '—') + '</span><span>ألغاها: ' + esc(r.by || '—') + ' · اعتمد الإلغاء: ' + esc(r.ap || '—') + ' · ' + esc(whenShort(nowIso)) + '</span>';
          who.parentNode.insertBefore(box, who.nextSibling);
        }
        var h3 = overlay.querySelector('.pur-hist-dlg-body h3'); if (h3 && !/قبل الإلغاء/.test(h3.textContent)) h3.textContent += ' (قبل الإلغاء)';
        var cb = overlay.querySelector('.pur-hist-cancel-box');
        if (cb) { var bd = doc.createElement('span'); bd.className = 'pur-hist-ro-badge'; bd.textContent = 'ملغية — للقراءة فقط'; cb.parentNode.replaceChild(bd, cb); }
      } catch (e) { /* the message above still says it */ }
    }
    var cBtn = overlay.querySelector('#purHistCancelBtn');
    if (cBtn) cBtn.onclick = function () {
      var K = parentK(), msg = overlay.querySelector('#purHistCancelMsg'), why = overlay.querySelector('#purHistCancelWhy');
      function say(t, bad) { msg.textContent = t; msg.hidden = false; msg.className = 'pur-hist-cancel-msg' + (bad ? ' bad' : ' ok'); }
      if (!K) { say('خدمة الإلغاء مش متاحة هنا.', true); return; }
      if (!String(why.value || '').trim() || String(why.value).trim().length < 3) { say('اكتب سبب الإلغاء الأول (3 حروف على الأقل).', true); why.focus(); return; }
      cBtn.disabled = true; msg.hidden = true;
      Promise.resolve(K.cancelReceipt({ id: item.id, reason: why.value })).then(function (r) {
        cBtn.disabled = false;
        if (r && r.ok) { say(r.msg || 'اتلغت الفاتورة.', false); markCancelled(r, String(why.value || '').trim()); if (typeof onChange === 'function') onChange(); setTimeout(close, 1600); }
        else say((r && r.msg) || 'الإلغاء ما اتمّش.', true);
      }).catch(function () { cBtn.disabled = false; say('حصل خطأ، الأرقام ما اتغيرتش.', true); });
    };
    return { overlay: overlay, close: close };
  }

  function startReceiveInvoice(options) {
    options = options || {};
    if (typeof options.onStartReceive === 'function') {
      options.onStartReceive();
      return;
    }
    if (root && root.novaReceiving && typeof root.novaReceiving.open === 'function') {
      root.novaReceiving.open();
      return;
    }
    if (typeof location !== 'undefined') {
      if (location.pathname.indexOf('purchases') !== -1) {
        location.href = '/#receiving';
      } else {
        location.hash = '#receiving';
      }
    }
  }

  function mountInvoiceHistory(containerEl, options) {
    if (!containerEl) throw new Error('mountInvoiceHistory requires a container element');
    options = options || {};
    var storage = options.storage || (typeof localStorage !== 'undefined' ? localStorage : null);
    var state = {
      query: '',
      filter: 'all',
      from: '', to: ''
    };
    // PUR-RANGE (owner 2026-11-29): no period list — pick the dates «من … إلى …» directly; empty side = open-ended
    function periodRange() { return (state.from || state.to) ? [state.from || '0000-00-00', state.to || '9999-12-31'] : null; }
    function dShort(v) { var p = String(v || '').split('-'); return p.length === 3 ? (+p[2]) + '/' + (+p[1]) : ''; }
    function rangeLabel() {
      if (!state.from && !state.to) return 'كل المدة';
      if (state.from && state.to) return state.from === state.to ? 'يوم ' + dShort(state.from) : 'من ' + dShort(state.from) + ' إلى ' + dShort(state.to);
      return state.from ? 'من ' + dShort(state.from) : 'لحد ' + dShort(state.to);
    }

    containerEl.classList.add('pur-history-root');
    containerEl.setAttribute('dir', 'rtl');

    function render() {
      var allItems = loadHistoryItems(storage), hidT = 0, XI = root.NovaPurchaseIntel, hb = { on: false, total: 0, hidden: 0, shown: 0, codes: [], text: '' };
      if (XI && XI.isTestReceipt) { hb = XI.testBar(allItems.map(function (it) { return it.raw; }), 'receipt', XI.isTestReceipt); if (!XI.showTest()) { var kept = allItems.filter(function (it) { return !XI.isTestReceipt(it.raw); }); hidT = allItems.length - kept.length; allItems = kept; } } /* R102 (Nova): test invoices stay out of the log unless «إظهار الاختبار» is on; R103: the totals / counters / chips below are computed from what is left (allItems), and the line names the REAL codes */
      var testLine = hb.on ? '<p class="pur-hist-testline on" data-hist-testline data-hist-testline-on role="status">✓ الاختبار ظاهر دلوقتي — ' + (hb.total ? hb.total + (hb.total === 1 ? ' فاتورة اختبار' : ' فواتير اختبار') + (hb.text ? ': <b dir="ltr">' + hb.text.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</b>' : '') : 'مفيش فواتير اختبار هنا') + ' <button type="button" class="pur-hist-btn" data-hist-showtest="0">إخفاء الاختبار</button></p>' : hidT > 0 ? '<p class="pur-hist-testline" data-hist-testline role="status">⚠ ' + hidT + (hidT === 1 ? ' فاتورة اختبار مستبعدة' : ' فواتير اختبار مستبعدة') + (hb.text ? ': <b dir="ltr">' + hb.text.replace(/&/g, '&amp;').replace(/</g, '&lt;') + '</b>' : '') + ' — الإجماليات والعدادات من غيرها <button type="button" class="pur-hist-btn" data-hist-showtest="1">إظهار الاختبار</button></p>' : '';
      /* R101 (Nova): the chips and the side-rail counters come from ONE set — what the search and the dates leave (never the whole log next to a filtered list) */
      var range0 = periodRange();
      var scope = filterHistoryItems(allItems, state.query, 'all');
      if (range0) scope = scope.filter(function (it) { return it.dateKey && it.dateKey >= range0[0] && it.dateKey <= range0[1]; });
      var draftCount = scope.filter(function (i) { return i.isDraft && !i.cancelled; }).length;
      var diffCount = scope.filter(function (i) { return i.hasDiff && !i.cancelled; }).length;

      // Reset filter if the active filter chip is no longer backed by data
      if (state.filter === 'draft' && draftCount === 0) state.filter = 'all';
      if (state.filter === 'diff' && diffCount === 0) state.filter = 'all';

      var filtered = filterHistoryItems(allItems, state.query, state.filter);
      var kindLine = ''; { var ck = codeMatchKind(allItems, state.query), qq = esc(String(state.query || '').trim()), nn = filtered.length;
        if (ck === 'exact') kindLine = '<p class="pur-hist-kind" data-hist-kind="exact" role="status">مطابقة كاملة لكود الفاتورة «' + qq + '» — ' + (nn === 1 ? 'فاتورة واحدة' : nn + ' فواتير') + '.</p>';
        else if (ck === 'prefix') kindLine = '<p class="pur-hist-kind" data-hist-kind="prefix" role="status">بحث بالبداية: كل فاتورة كودها بيبدأ بـ «' + qq + '» — ' + (nn === 1 ? 'فاتورة واحدة' : nn + ' فواتير') + ' (مش مطابقة كاملة).</p>'; }
      var range = periodRange();
      if (range) filtered = filtered.filter(function (it) { return it.dateKey && it.dateKey >= range[0] && it.dateKey <= range[1]; });

      if (!allItems.length) {
        containerEl.innerHTML =
          '<section class="pur-history-view" aria-label="سجل الفواتير">' +
            '<div class="pur-history-empty" data-testid="history-empty">' +
              '<div class="pur-history-empty-ico" aria-hidden="true">' +
                '<svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
                  '<path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>' +
                  '<polyline points="14 2 14 8 20 8"></polyline>' +
                  '<line x1="16" y1="13" x2="8" y2="13"></line>' +
                  '<line x1="16" y1="17" x2="8" y2="17"></line>' +
                '</svg>' +
              '</div>' +
              '<span class="sr-t">سجل الفواتير</span>' +
              '<h2>لسه مفيش فواتير</h2>' +
              '<p>لما تستلم فاتورة من المورد وتتحفظ على الجهاز، هتظهر هنا في سجل الفواتير بالتاريخ والإجمالي والحالة.</p>' +
              '<button type="button" class="pur-hist-btn pur-hist-btn-primary" data-pur-hist-start-receive>استلام فاتورة</button>' +
            '</div>' + testLine +
          '</section>';
        wireEvents(allItems);
        return;
      }

      // Only render filter chips that are backed by data (الكل always; مسودات only when draftCount > 0; فيها فرق only when diffCount > 0)
      var chipsHtml =
        '<button type="button" class="pur-hist-chip' + (state.filter === 'all' ? ' active' : '') + '" data-pur-hist-filter="all" aria-pressed="' + (state.filter === 'all' ? 'true' : 'false') + '">' +
          '<span class="val">الكل</span>' +
        '</button>';
      if (draftCount > 0) {
        chipsHtml +=
          '<button type="button" class="pur-hist-chip' + (state.filter === 'draft' ? ' active' : '') + '" data-pur-hist-filter="draft" aria-pressed="' + (state.filter === 'draft' ? 'true' : 'false') + '">' +
            'مسودات · ' + draftCount +
          '</button>';
      }
      if (diffCount > 0) {
        chipsHtml +=
          '<button type="button" class="pur-hist-chip warn-chip' + (state.filter === 'diff' ? ' active' : '') + '" data-pur-hist-filter="diff" aria-pressed="' + (state.filter === 'diff' ? 'true' : 'false') + '">' +
            'فيها فرق · ' + diffCount +
          '</button>';
      }

      var listHtml = filtered.length
        ? '<div class="pur-hist-list" role="list">' +
            '<div class="pur-hist-thead" aria-hidden="true"><span>المورد والفاتورة</span><span>التاريخ</span><span>الحالة</span><span>الإجمالي</span></div>' +
            filtered.map(function (item) {
              var stClass = item.statusKind === 'ok' ? 'st-ok' : (item.statusKind === 'diff' ? 'st-diff' : (item.statusKind === 'cancel' ? 'st-cancel' : 'st-draft'));
              return (
                '<article class="inv pur-hist-card" role="listitem" tabindex="0" data-pur-hist-id="' + esc(item.id) + '" aria-label="فاتورة ' + esc(invL(item.invoice)) + ' من ' + esc(item.supplier) + '">' +
                  '<h3>' + esc(item.supplier) + '</h3>' +
                  '<div class="amt">' + esc(item.totalFormatted) + '</div>' +
                  '<div class="no">فاتورة ' + esc(invL(item.invoice)) + '</div>' +
                  (String(item.invoice || '') && invL(item.invoice) !== String(item.invoice) ? '<small class="pur-hist-raw" data-hist-raw>مسجّلة باسم ' + esc(String(item.invoice)) + '</small>' : '') +
                  '<div class="date">' + esc(item.dateFormatted) + '</div>' +
                  '<span class="st ' + stClass + '">' + esc(item.statusLabel) + '</span>' +
                  '<div class="pur-hist-who-row">' + esc(whoText(item.raw)) + (item.cancelled ? ' · سبب الإلغاء: ' + esc(item.cancelled.reason || '') : '') + '</div>' +
                '</article>'
              );
            }).join('') +
          '</div>'
        : '<div class="pur-history-no-match" role="status">' +
            '<p>' + (isCodeQuery(String(state.query || '').trim().toLocaleLowerCase()) ? 'مفيش فاتورة كودها «' + esc(String(state.query).trim()) + '» أو بيبدأ بالكود ده.' : 'لا توجد فواتير مطابقة للبحث الحالي.') + '</p>' +
          '</div>';

      // PUR-UNIFY (owner 2026-11-29): same frame as «استلام» — invoices on the right, search/filters/totals in the left rail
      var sumTotal = filtered.reduce(function (s, it) { return s + (Number(it.total) || 0); }, 0);
      var supCount = filtered.reduce(function (m, it) { if (!it.cancelled) m[it.supplier] = 1; return m; }, {});
      containerEl.innerHTML =
        '<section class="pur-history-view pur-hist-ws" aria-label="سجل الفواتير">' +
          '<div class="pur-hist-main">' +
            '<div class="pur-hist-top">' +
            '<div class="pur-hist-search-wrap">' +
              '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3-3"/></svg>' +
              '<input type="search" id="purHistorySearch" class="pur-hist-search-input" placeholder="ابحث برقم الفاتورة أو المورد…" aria-label="ابحث برقم الفاتورة أو المورد" value="' + esc(state.query) + '">' +
            '</div>' +
            '</div>' + testLine + kindLine +
            listHtml +
          '</div>' +
          '<aside class="pur-hist-side" aria-label="تصفية وإجماليات">' +
          '<div class="pur-hist-chips" role="group" aria-label="تصفية الفواتير">' + chipsHtml + '</div>' +
          '<div class="pur-hist-period' + (state.from || state.to ? ' on' : '') + '" role="group" aria-label="المدة">' +
            '<label>من <input type="date" id="purHistFrom" lang="ar-EG"' + (state.from ? '' : ' data-empty') + ' value="' + esc(state.from) + '"' + (state.to ? ' max="' + esc(state.to) + '"' : '') + '></label>' +
            '<label>إلى <input type="date" id="purHistTo" lang="ar-EG"' + (state.to ? '' : ' data-empty') + ' value="' + esc(state.to) + '"' + (state.from ? ' min="' + esc(state.from) + '"' : '') + '></label>' +
            (state.from || state.to ? '<button type="button" class="pur-hist-range-x" data-pur-hist-range-x aria-label="شيل التاريخ" title="كل المدة">×</button>' : '') +
          '</div>' +
          '<div class="pur-hist-sum' + (filtered.some(function (it) { return it.cancelled; }) ? ' cx' : '') + '">' +
            '<div class="big"><small>إجمالي ' + esc(rangeLabel()) + '</small><b dir="rtl">' + esc(formatMoney(sumTotal)) + '</b></div>' +
            '<div class="row"><span>الفواتير</span><b>' + filtered.filter(function (it) { return !it.cancelled; }).length + '</b></div>' +
            (filtered.some(function (it) { return it.cancelled; }) ? '<div class="row pur-hist-cxrow"><span>ملغية (مش محسوبة)</span><b>' + filtered.filter(function (it) { return it.cancelled; }).length + '</b></div>' : '') +
            '<div class="row"><span>الموردين</span><b>' + Object.keys(supCount).length + '</b></div>' +
            '<div class="row" data-hist-diff-row><span>فيها فرق</span><b>' + diffCount + '</b></div>' +
          '</div>' +
          '</aside>' +
        '</section>';

      wireEvents(allItems);
    }

    function wireEvents(allItems) {
      var stb = containerEl.querySelector('[data-hist-showtest]'); if (stb) stb.onclick = function () { var on = stb.getAttribute('data-hist-showtest') !== '0'; try { root.NovaPurchaseIntel.setShowTest(on); } catch (_) { /* no storage */ } try { if (options.onShowTest) options.onShowTest(); } catch (_) { /* shell sync only */ } render(); };
      var searchInput = containerEl.querySelector('#purHistorySearch');
      if (searchInput) {
        searchInput.oninput = function (e) {
          var pos = e.target.selectionStart;
          state.query = e.target.value;
          render();
          var nextInput = containerEl.querySelector('#purHistorySearch');
          if (nextInput) {
            nextInput.focus();
            try { if (pos != null) nextInput.setSelectionRange(pos, pos); } catch (_) {}
          }
        };
      }

      var rx = containerEl.querySelector('[data-pur-hist-range-x]');
      if (rx) rx.onclick = function () { state.from = ''; state.to = ''; render(); };
      ['From', 'To'].forEach(function (k) {
        var el = containerEl.querySelector('#purHist' + k);
        if (el) el.onchange = function () { state[k.toLowerCase()] = el.value; render(); };
      });

      containerEl.querySelectorAll('[data-pur-hist-filter]').forEach(function (btn) {
        btn.onclick = function () {
          state.filter = btn.getAttribute('data-pur-hist-filter') || 'all';
          render();
        };
      });

      var startBtn = containerEl.querySelector('[data-pur-hist-start-receive]');
      if (startBtn) {
        startBtn.onclick = function () {
          startReceiveInvoice(options);
        };
      }

      containerEl.querySelectorAll('[data-pur-hist-id]').forEach(function (card) {
        function activate() {
          var id = card.getAttribute('data-pur-hist-id');
          var item = (allItems || []).find(function (x) { return x.id === id; });
          if (!item) return;
          if (typeof options.onSelectReceipt === 'function') {
            options.onSelectReceipt(item);
            return;
          }
          // If an existing receipt detail row is rendered on the current page (e.g. #rcv-<id>), open it; otherwise open the read-only detail sheet.
          var doc = containerEl.ownerDocument || (typeof document !== 'undefined' ? document : null);
          var existingRow = doc && doc.getElementById('rcv-' + item.id);
          if (existingRow && existingRow.offsetParent !== null) {
            existingRow.open = true;
            existingRow.scrollIntoView({ block: 'center' });
            var sum = existingRow.querySelector('summary');
            if (sum) sum.focus();
            return;
          }
          openReadOnlyDetailSheet(item, doc, function () { render(); });
        }
        card.onclick = activate;
        card.onkeydown = function (e) {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            activate();
          }
        };
      });
    }

    render();

    return {
      refresh: render,
      getState: function () { return Object.assign({}, state); },
      setFilter: function (f) { state.filter = f || 'all'; render(); },
      setQuery: function (q) { state.query = String(q || ''); render(); }
    };
  }

  return {
    RECEIPTS_KEY: RECEIPTS_KEY,
    ORDERS_KEY: ORDERS_KEY,
    formatMoney: formatMoney,
    formatArabicDate: formatArabicDate,
    classifyReceipt: classifyReceipt,
    loadHistoryItems: loadHistoryItems,
    filterHistoryItems: filterHistoryItems,
    openReadOnlyDetailSheet: openReadOnlyDetailSheet,
    mountInvoiceHistory: mountInvoiceHistory
  };
});
