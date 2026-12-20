/* NOVA Rx — INVENTORY (R42, lazy). The stock screen seen by the «Fanboy» hat (look, feel, speed of work only):
   1 one decision on opening (title, search, + add, 4 filters, ONE «إدارة المخزون» menu); 2 the table never moves while searching and the counts say they are from the search;
   3 the item window opens with a balance / expiry summary and «عدّل الكمية»; 4 every target 44px+; 5 empty filters give a calm card with a working «ابدأ جرد»;
   6 no dead strips (rail packed at the top, count page filled); 7 every control has a name, the duplicate warning is a visible badge; 8 the approval badge + «قفل» (the approval itself lives in app/606);
   9 a calm table (matched part bold, narrow quiet barcode, readable «تشغيلة»). Decoration only: the page and the item card are still built by app/130 and app/554.
   Vanilla JS, no template literals. */
(function () {
  'use strict';
  if (window.__nx608) return; window.__nx608 = 1;
  var w = window, d = document;
  function $(id) { return d.getElementById(id); }
  function en() { try { return localStorage.getItem('nova-rx-language') === 'en'; } catch (e) { return false; } }
  function T(a, e) { return en() ? e : a; }
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]; }); }
  function J(k, def) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? def : v; } catch (e) { return def; } }
  function K() { return w.__nxK || null; }
  var NX = ':not(#nx0):not(#nx1)', NY = ':not(#nx0):not(#nx1):not(#nx2):not(#nx3):not(#nx4)', V = 'html body #novaPageView.nova-inv2', VH = 'html body #novaPageView.nova-inv2:not([data-view]:not([data-view=""]))', R = V + ' .inv-rail';

  /* ---------- styles ---------- */
  var CSS = '';
  /* 1 + 6: header = title + search + (duplicate badge) + receive link; rail = ONE compact card packed at the top */
  CSS += VH + '>.nova-page-header' + NX + '{display:flex!important;align-items:center!important;gap:12px!important;height:auto!important;min-height:48px!important;margin:0 0 14px!important}';
  CSS += VH + '>.nova-page-header>div:first-child' + NX + NX.replace('#nx0', '#nx2') + '{position:static!important;width:auto!important;height:auto!important;overflow:visible!important;clip:auto!important;white-space:nowrap!important;margin:0!important;flex:none!important;display:flex!important;align-items:center}';
  CSS += VH + '>.nova-page-header>div:first-child h1' + NY + ':not(#nx5)' + '{display:block!important;font-size:26px!important;line-height:1.25!important;font-weight:800!important;margin:0!important;color:#1d1d1f!important}';
  CSS += VH + '>.nova-page-header>div:first-child>:not(h1)' + NX + NX.replace('#nx0', '#nx2') + '{display:none!important}';
  CSS += V + ' .nova-inv-more' + NX + '{display:none!important}';
  CSS += V + ' .nova-inv-meta' + NX + '{display:none!important}';
  CSS += V + ' .nova-inv-tools' + NX + '{gap:12px!important}';
  CSS += V + ' .inv-go-receive' + NX + '{min-height:48px;display:inline-flex;align-items:center;white-space:nowrap}';
  CSS += R + NX + '{top:60px!important;bottom:auto!important;height:auto!important;max-height:calc(100dvh - 72px)!important;width:256px!important;right:12px!important;left:auto!important;border:1px solid #e2e6ec!important;border-radius:16px!important;background:#fff!important;padding:12px!important;gap:10px!important;box-shadow:0 1px 3px rgba(16,24,40,.06)}';
  CSS += R + ' .inv-h' + NX + '{display:none!important}';
  CSS += R + ' .nova-stock-chip' + NX + '{height:44px!important;min-height:44px!important}';
  CSS += R + ' #novaStockChips' + NY + '{display:grid!important;grid-template-columns:1fr 1fr;gap:8px!important}';
  CSS += R + ' #novaStockChips .nova-stock-chip' + NY + '{width:auto!important;min-width:0;padding:0 8px!important;justify-content:center;white-space:nowrap;font-size:14px!important}';
  CSS += R + '[data-nxq="1"] #novaStockChips' + NY + ':not(#nx5){grid-template-columns:1fr}';
  CSS += R + '.nx-mg-open #nxStockKnown' + NY + '{display:none!important}';
  CSS += R + '[data-nxq="1"] .nova-stock-chip b::after{content:" ' + 'من البحث' + '";font-weight:600;color:#566270}';
  CSS += R + ' #nxStockKnown' + NX + '{font-size:13px;line-height:1.7;color:#566270;padding:2px 2px 0}';
  CSS += R + ' .inv-mg' + NX + '{display:none!important}';
  CSS += R + '.nx-mg-open .inv-mg' + NX + '{display:flex!important;flex-direction:column;gap:0;margin:0;border-top:1px solid #eef0f3}';
  CSS += R + ' .inv-mg>summary' + NX + '{display:none!important}';
  CSS += R + ' .inv-mg .inv-links' + NX + '{display:flex!important;flex-direction:column;gap:0;padding:2px 0 0}';
  CSS += R + ' .nx-mg-btn,' + R + ' .nx-mg-it' + NX + '{display:flex;align-items:center;justify-content:space-between;gap:8px;width:100%;box-sizing:border-box;min-height:44px;padding:0 14px;border-radius:10px;font:600 15px/1.2 Cairo,sans-serif;text-align:start;cursor:pointer}';
  CSS += R + ' .nx-mg-btn' + NX + '{background:#fff;border:1px solid #dde2e8;color:#1d1d1f}';
  CSS += R + ' .nx-mg-btn[aria-expanded=true]' + NX + '{background:#f3f6f9;border-color:#b9c3cd}';
  CSS += R + ' .nx-mg-btn::after{content:"▾";color:#566270;font-size:13px}';
  CSS += R + ' .nx-mg-btn[aria-expanded=true]::after{content:"▴"}';
  CSS += R + ' .inv-mg .inv-link,' + R + ' .inv-mg .nova-inventory-action' + NX + '{display:flex!important;align-items:center;justify-content:flex-start!important;width:100%!important;box-sizing:border-box;min-height:44px!important;height:44px!important;padding:0 14px!important;margin:0!important;border:0!important;border-radius:10px!important;background:transparent!important;color:#1d1d1f!important;font:600 14.5px/1.2 Cairo,sans-serif!important;box-shadow:none!important;text-align:start}';
  CSS += R + ' .inv-mg .inv-link:hover,' + R + ' .inv-mg .nova-inventory-action:hover,' + R + ' .inv-mg .nx-mg-dup:hover' + NX + '{background:#f1f4f7!important}';
  CSS += R + ' .inv-mg .nx-mg-h' + NX + '{padding:6px 14px 0;font:700 12.5px/1.2 Cairo,sans-serif;color:#566270}';
  CSS += R + ' .inv-mg .nx-mg-dup' + NX + '{display:flex;align-items:center;gap:8px;width:100%;min-height:44px;padding:0 14px;border:0;border-radius:10px;background:transparent;color:#9a5b00;font:700 14.5px/1.2 Cairo,sans-serif;cursor:pointer;text-align:start}';
  CSS += R + ' .inv-acts' + NX + '{margin-top:0!important;position:sticky;bottom:-12px;background:#fff;padding:6px 0 0}';
  CSS += R + ' .inv-acts>.nova-inventory-action' + NX + '{background:#15803d!important;border-color:#15803d!important;color:#fff!important;height:48px!important;min-height:48px!important}';
  /* 8: approval badge */
  CSS += R + ' .nx-ap' + NX + '{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:44px;padding:0 4px 0 2px;font:600 13.5px/1.3 Cairo,sans-serif;color:#344250}';
  CSS += R + ' .nx-ap b{font-weight:800;color:#1d1d1f}';
  CSS += R + ' .nx-ap button{min-height:44px;min-width:64px;padding:0 14px;border:1px solid #dde2e8;border-radius:10px;background:#fff;color:#1d1d1f;font:700 14px/1 Cairo,sans-serif;cursor:pointer}';
  CSS += R + ' .nx-ap button:hover{background:#f1f4f7}';
  /* 7: duplicate badge beside the search */
  CSS += V + ' .nx-dup-badge' + NX + '{display:inline-flex;align-items:center;gap:8px;min-height:48px;padding:0 14px;border:1px solid #e6b24a;border-radius:12px;background:#fff7e6;color:#8a5200;font:700 14px/1 Cairo,sans-serif;white-space:nowrap;cursor:pointer}';
  CSS += V + ' .nx-dup-badge b{min-width:22px;height:22px;border-radius:11px;background:#e6a017;color:#fff;font-size:13px;line-height:22px;text-align:center}';
  CSS += '#nxDupModal{position:fixed;inset:0;z-index:100000;display:flex;align-items:center;justify-content:center;background:rgba(16,24,40,.45);direction:rtl}#nxDupModal[hidden]{display:none}';
  CSS += '#nxDupModal .nx-dm{width:min(640px,92vw);max-height:80vh;overflow:auto;background:#fff;color:#1d1d1f;border-radius:16px;padding:18px 20px;box-shadow:0 12px 40px rgba(16,24,40,.3)}';
  CSS += '#nxDupModal h2{margin:0 0 4px;font:800 20px/1.3 Cairo,sans-serif}#nxDupModal p{margin:0 0 10px;color:#566270;font:500 14px/1.5 Cairo,sans-serif}';
  CSS += '#nxDupModal .nx-dg{padding:10px 0;border-top:1px solid #eef0f3;font:500 14.5px/1.7 Cairo,sans-serif}#nxDupModal .nx-dg small{display:block;color:#566270;font-size:13px}';
  CSS += '#nxDupModal .nx-dx{display:flex;min-height:48px;min-width:96px;margin-top:12px;align-items:center;justify-content:center;border:1px solid #dde2e8;border-radius:12px;background:#fff;color:#1d1d1f;font:700 15px Cairo,sans-serif;cursor:pointer}';
  /* 4 + 9: targets and a calm table */
  CSS += V + ' #novaRows>tr:not(#a0#a1#a2#a3#a4#a5#a6#a7){height:44px!important}';
  CSS += V + ' .nova-prod-panel thead th' + NX + '{height:48px!important}';
  CSS += V + ' .nova-prod-panel .nova-sort-btn' + NX + '{min-height:44px!important;height:44px!important;min-width:44px}';
  CSS += V + ' #novaRows mark.nova-hl,' + V + ' #novaRows .nova-hl' + NX + '{background:transparent!important;color:inherit!important;font-weight:800!important;padding:0!important;border-radius:0!important;box-shadow:inset 0 -2px 0 rgba(217,119,6,.5)}';
  CSS += V + ' td.pc-bar' + NY + ':not(#nx5):not(#nx6)' + '{width:1%!important;white-space:nowrap!important;font-size:13px!important;color:#6a7683!important;font-variant-numeric:tabular-nums;letter-spacing:0}';
  CSS += V + ' td.pc-bar .nova-hl' + NX + '{font-weight:700!important}';
  CSS += V + ' .nova-prod-panel thead th:nth-child(2)' + NX + '{width:1%;white-space:nowrap}';
  CSS += V + ' .nova-muted[data-lot-count]' + NX + '{font-size:12.5px!important;color:#4b5662!important;opacity:1!important}';
  CSS += V + ' .nova-prod-panel' + NY + '{height:auto!important;max-height:calc(100dvh - 136px)}';
  CSS += V + ' .nova-prod-panel .nova-tbl-scroll' + NX + '{flex:0 1 auto!important}';
  CSS += V + ' .nova-prod-panel>.nova-empty[hidden]{display:none!important}';
  /* 5: the compact empty card */
  CSS += V + ' .nova-prod-panel>.nova-empty.nx-ec' + NY + '{flex:none!important;display:flex!important;flex-direction:column;align-items:center;justify-content:center;gap:12px;height:auto!important;min-height:0!important;max-height:200px;padding:22px 20px!important;border:1px solid #e2e6ec!important;border-radius:14px!important;margin:14px;background:#f8fafb!important;text-align:center;color:#1d1d1f!important;font:600 16px/1.5 Cairo,sans-serif!important}';
  CSS += V + ' .nx-ec>span' + NY + '{display:block;font:700 17px/1.6 Cairo,sans-serif!important;color:#1d1d1f!important;opacity:1!important}';
  CSS += V + ' .nx-ec button' + NX + '{min-height:48px;padding:0 26px;border:0;border-radius:12px;background:#15803d;color:#fff;font:700 15px Cairo,sans-serif;cursor:pointer}';
  /* 3: the item window */
  CSS += '.nova-ic-dialog .nova-ic-close' + NX + '{width:44px!important;height:44px!important;min-width:44px!important;min-height:44px!important;font-size:24px}';
  CSS += '.nova-ic-dialog .nx-sum{display:flex;flex-wrap:wrap;align-items:center;gap:10px 22px;margin:0 0 12px;padding:12px 14px;border-radius:12px;background:#f3f6f9;font:600 15px/1.4 Cairo,sans-serif;color:#1d1d1f}.nova-ic-dialog .nx-sum b{font-weight:800}.nova-ic-dialog .nx-sum small{color:#566270;font-size:13px;font-weight:500}';
  CSS += '.nova-ic-dialog .nx-acts{display:flex;gap:10px;margin:0 0 14px}.nova-ic-dialog .nx-acts .btn{min-height:48px!important;font-size:16px!important;padding:0 22px!important}.nova-ic-dialog .nx-acts .nx-q{flex:1 1 auto;background:#15803d!important;border-color:#15803d!important;color:#fff!important}';
  CSS += '.nova-ic-dialog .nova-ic-foot .btn' + NX + '{min-height:44px!important}.nova-ic-dialog .nova-ic-foot .btn[hidden]' + NY + '{display:none!important}';
  CSS += '.nova-ic-dialog details.nx-led{border:1px solid #e2e6ec;border-radius:12px;padding:0 14px;margin:0 0 12px}.nova-ic-dialog details.nx-led>summary{min-height:48px;display:flex;align-items:center;cursor:pointer;font:700 16px Cairo,sans-serif;color:#1d1d1f}.nova-ic-dialog details.nx-led>summary::after{content:"▾";margin-inline-start:10px;color:#566270}.nova-ic-dialog details.nx-led[open]>summary::after{content:"▴"}.nova-ic-dialog details.nx-led[open]>summary{border-bottom:1px solid #eef0f3;margin-bottom:8px}.nova-ic-dialog details.nx-led .nx-ln{margin:0 0 8px;color:#566270;font:500 13px/1.5 Cairo,sans-serif}';
  CSS += '.nova-ic-dialog .nx-ctl{display:flex;align-items:center;gap:12px;min-height:44px;padding:0 14px}.nova-ic-dialog .nx-ctl input[type=checkbox]{width:24px;height:24px;margin:0;flex:none}.nova-ic-dialog .nx-ctl label{display:flex;align-items:center;gap:10px;min-height:44px;cursor:pointer;font:600 15px Cairo,sans-serif}';
  /* 6: the count page, a centred card with the last count */
  CSS += '.nova-ic-dialog [data-ic-recall]' + NY + '{min-height:44px!important;min-width:44px}';
  CSS += '#novaStockCount.nx-cnt{display:flex;flex-direction:column;width:min(760px,100%);box-sizing:border-box;margin:0 auto;padding:26px 28px 28px;border:1px solid #e2e6ec;border-radius:18px;background:#fff;min-height:calc(100dvh - 210px)}';
  CSS += '#novaStockCount.nx-cnt .nsc-head{display:flex;align-items:center;justify-content:space-between;gap:16px;margin-bottom:6px}#novaStockCount.nx-cnt .nsc-title{font-size:24px;font-weight:800;margin:0}';
  CSS += '#novaStockCount.nx-cnt .nsc-btn{min-height:48px;padding:0 24px;font-size:16px}';
  CSS += '#novaStockCount.nx-cnt .nsc-intro{font-size:15px;line-height:1.7;color:#344250;margin:4px 0 16px}';
  CSS += '#novaStockCount .nx-ls{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:0 0 18px}#novaStockCount .nx-ls>div{display:flex;flex-direction:column;justify-content:center;gap:6px;min-height:132px;padding:16px 18px;border-radius:14px;background:#f3f6f9}#novaStockCount .nx-ls small{font:600 13.5px Cairo,sans-serif;color:#566270}#novaStockCount .nx-ls b{font:800 24px/1.2 Cairo,sans-serif;color:#1d1d1f;font-variant-numeric:tabular-nums}#novaStockCount .nx-ls span{font:500 13px/1.4 Cairo,sans-serif;color:#566270}';
  CSS += '#novaStockCount .nx-steps{display:flex;flex-direction:column;justify-content:center;flex:1 1 auto;gap:12px;margin:0 0 18px;padding:0;font:600 18px/1.6 Cairo,sans-serif;color:#344250}#novaStockCount .nx-steps>span{flex:1 1 0;display:flex;align-items:center;gap:16px;min-height:72px;max-height:170px;padding:14px 22px;border-radius:14px;background:#f6f8fa}#novaStockCount .nx-steps b{flex:none;display:grid;place-items:center;width:44px;height:44px;border-radius:50%;background:#1d1d1f;color:#fff;font-size:20px;font-weight:800}';
  CSS += '#novaStockCount .nsc-reports{border-top:1px solid #eef0f3;padding-top:14px}#novaStockCount .nsc-reports strong{font-size:17px}#novaStockCount .nsc-report-item{min-height:48px}';
  var cssEl = null;
  function css() { if (cssEl && cssEl.isConnected) return; cssEl = d.createElement('style'); cssEl.id = 'nx608css'; cssEl.textContent = CSS; d.head.appendChild(cssEl); }

  /* ---------- the stock page ---------- */
  function invOn() { var v = $('novaPageView'); return !!(v && v.classList.contains('nova-inv2') && d.body && d.body.dataset.activePage === 'products' && v.querySelector('.inv-rail')); }
  function dupCount() { var b = d.querySelector('#novaDupes>summary>b, #novaDupes summary b'); return b ? (parseInt(b.textContent, 10) || 0) : 0; }
  function openDup() {
    var src = $('novaDupes'); if (!src) return;
    var m = $('nxDupModal'); if (!m) { m = d.createElement('div'); m.id = 'nxDupModal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-label', T('مكرر محتمل', 'Possible duplicates')); d.body.appendChild(m); }
    var gs = [].slice.call(src.querySelectorAll('[data-dupe-group]')).map(function (g) { return '<div class="nx-dg">' + g.innerHTML + '</div>'; }).join('');
    m.innerHTML = '<div class="nx-dm"><h2>' + T('مكرر محتمل', 'Possible duplicates') + ' (' + dupCount() + ')</h2><p>' + T('للمراجعة فقط — لا يتم دمج أي صنف تلقائيًا.', 'Review only — nothing is merged automatically.') + '</p>' + gs + '<button type="button" class="nx-dx">' + T('إغلاق', 'Close') + '</button></div>';
    m.hidden = false; var x = m.querySelector('.nx-dx'); if (x) x.focus();
  }
  function closeDup() { var m = $('nxDupModal'); if (m) m.hidden = true; }
  function menuOpen(on) { var rail = d.querySelector('.inv-rail'); if (!rail) return; rail.classList.toggle('nx-mg-open', !!on); var b = $('nxMgBtn'); if (b) b.setAttribute('aria-expanded', on ? 'true' : 'false'); }

  function railPass() {
    var rail = d.querySelector('.inv-rail'), tb = d.querySelector('.nova-inv-tools'), flt = $('novaFilter'); if (!rail) return;
    var mg = $('novaInvMg');
    if (mg && !mg.__nx8) {
      mg.__nx8 = 1; mg.open = true;
      var btn = d.createElement('button'); btn.type = 'button'; btn.id = 'nxMgBtn'; btn.className = 'nx-mg-btn'; btn.setAttribute('aria-expanded', 'false'); btn.textContent = T('إدارة المخزون', 'Stock management');
      mg.parentNode.insertBefore(btn, mg);
      var links = mg.querySelector('.inv-links');
      var imp = $('novaImportProductsBtn'), pur = $('novaInventoryPurchase');
      if (links && (imp || pur)) { var h = d.createElement('div'); h.className = 'nx-mg-h'; h.textContent = T('استيراد وفواتير', 'Import & invoices'); links.appendChild(h); if (imp) links.appendChild(imp); if (pur) links.appendChild(pur); }
      if (links) { var dd = d.createElement('button'); dd.type = 'button'; dd.className = 'nx-mg-dup'; dd.id = 'nxMgDup'; dd.hidden = true; links.appendChild(dd); }
    }
    var dn = dupCount(), mgd = $('nxMgDup'); if (mgd) { mgd.hidden = !dn; mgd.textContent = '⚠ ' + T('مراجعة المكرر المحتمل', 'Review possible duplicates') + ' (' + dn + ')'; }
    var bd = $('nxDupBadge');
    if (dn && tb && flt) { if (!bd) { bd = d.createElement('button'); bd.type = 'button'; bd.id = 'nxDupBadge'; bd.className = 'nx-dup-badge'; var sw = flt.closest('.nova-search-wrap'); if (sw && sw.parentNode === tb) tb.insertBefore(bd, sw.nextSibling); else tb.insertBefore(bd, tb.firstChild); } var bh = '<span aria-hidden="true">⚠</span>' + T('مكرر محتمل', 'Duplicates') + ' <b>' + dn + '</b>'; if (bd.__h !== bh) { bd.__h = bh; bd.innerHTML = bh; } }
    else if (bd) bd.remove();
    rail.setAttribute('data-nxq', flt && String(flt.value || '').trim() ? '1' : '0');
    apBadge(rail);
  }
  function apBadge(rail) {
    var s = K() && K().sess ? K().sess() : null, ap = s && s.shAp ? s.shAp : '', el = $('nxAp');
    if (!ap) { if (el) el.remove(); return; }
    if (!el) { el = d.createElement('div'); el.id = 'nxAp'; el.className = 'nx-ap'; rail.insertBefore(el, rail.firstChild); }
    var h = '<span>' + T('معتمد: ', 'Approved: ') + '<b>' + E(ap) + '</b></span><button type="button" id="nxApLock">' + T('قفل', 'Lock') + '</button>';
    if (el.__h !== h) { el.__h = h; el.innerHTML = h; }
  }

  /* 5: empty filter -> compact card + working «ابدأ جرد» */
  function emptyPass() {
    var pnl = d.querySelector('.nova-prod-panel'); if (!pnl) return;
    var em = pnl.querySelector(':scope > .nova-empty'), f = $('novaFilter');
    if (!em) return;
    var act = d.querySelector('#novaStockChips .nova-stock-chip.active'), key = act ? act.getAttribute('data-stock-filter') : '';
    var q = f && String(f.value || '').trim();
    if (em.hidden || q || !/^(low|near|controlled)$/.test(key)) { if (em.classList.contains('nx-ec')) { em.classList.remove('nx-ec'); em.removeAttribute('data-nx-k'); } return; }
    var msg = key === 'low' ? T('مفيش نواقص مؤكدة لسه — الرصيد مش محسوب لمعظم الأصناف', 'No confirmed shortages yet — stock is not counted for most items')
      : key === 'near' ? T('مفيش أصناف قريبة الانتهاء مؤكدة لسه — الصلاحية مش معروفة لمعظم الأصناف', 'No confirmed near-expiry items yet — expiry is unknown for most items')
      : T('مفيش أصناف مراقبة لسه', 'No controlled items yet');
    if (em.getAttribute('data-nx-k') === key && em.classList.contains('nx-ec') && em.querySelector('[data-nx-count]')) return;
    em.classList.add('nx-ec'); em.setAttribute('data-nx-k', key);
    em.innerHTML = '<span>' + msg + '</span><button type="button" data-nx-count>' + T('ابدأ جرد', 'Start a count') + '</button>';
  }

  /* ---------- the item window (app/554) ---------- */
  function itemPass() {
    var dlg = d.querySelector('.nova-ic-dialog'); if (!dlg) return;
    var body = dlg.querySelector('.nova-ic-body'), foot = dlg.querySelector('.nova-ic-foot'); if (!body || !foot) return;
    var sig = (dlg.querySelector('.nova-ic-title') || {}).textContent + '|' + !!dlg.querySelector('#nova-ic-adj-sec') + !!dlg.querySelector('#nova-ic-edit-sec') + '|' + !!dlg.querySelector('.nova-ic-banner');
    if (dlg.querySelector('.nx-sum') && dlg.__nxS === sig) return; dlg.__nxS = sig;
    if (!dlg.__nxO) { dlg.__nxO = 1; new MutationObserver(sched).observe(dlg, { childList: true }); }
    [].slice.call(dlg.querySelectorAll('.nx-sum, .nx-acts')).forEach(function (n) { n.remove(); });
    var adj = foot.querySelector('[data-ic-act="open-adj"]'), edt = foot.querySelector('[data-ic-act="open-edit"]'), working = !!dlg.querySelector('#nova-ic-adj-sec, #nova-ic-edit-sec');
    /* the summary: balance + nearest expiry + lots */
    var onhand = dlg.querySelector('[data-ic-onhand]'), lotRows = [].slice.call(dlg.querySelectorAll('.nova-ic-sec table tbody tr')), exp = '';
    var secs = [].slice.call(body.querySelectorAll('.nova-ic-sec')), lotSec = null, ledSec = null;
    secs.forEach(function (s) { var h = s.querySelector('h3'); if (!h) return; if (/^التشغيلات/.test(h.textContent)) lotSec = s; else if (/^حركة الصنف/.test(h.textContent)) ledSec = s; });
    if (lotSec) {
      var heads = [].slice.call(lotSec.querySelectorAll('thead th')), xi = -1; heads.forEach(function (th, i) { if (/الصلاحية/.test(th.textContent)) xi = i; });
      var cands = []; [].slice.call(lotSec.querySelectorAll('tbody tr')).forEach(function (tr) { var c = tr.children[xi]; if (xi >= 0 && c) { var m = /(\d{1,2})\/(\d{2,4})/.exec(c.textContent); if (m) { var y = +m[2]; if (y < 100) y += 2000; cands.push([y * 100 + (+m[1]), c.textContent.trim()]); } } });
      cands.sort(function (a, b) { return a[0] - b[0]; }); exp = cands.length ? cands[0][1] : '';
    }
    var lotsN = lotSec ? lotSec.querySelectorAll('tbody tr').length : 0, balTxt = onhand ? onhand.textContent.trim() : '—';
    var sum = d.createElement('div'); sum.className = 'nx-sum';
    sum.innerHTML = '<span>' + T('الرصيد: ', 'Balance: ') + '<b dir="ltr">' + E(balTxt) + '</b></span><span>' + T('أقرب صلاحية: ', 'Nearest expiry: ') + '<b dir="ltr">' + E(exp || T('مش معروفة', 'unknown')) + '</b></span><span>' + T('التشغيلات: ', 'Lots: ') + '<b>' + lotsN + '</b></span>' + (lotsN ? '' : '<small>' + T('الرصيد ده مش متسجل بتشغيلات', 'No lots recorded') + '</small>');
    body.insertBefore(sum, body.firstChild);
    if (!working && adj && edt) {
      var acts = d.createElement('div'); acts.className = 'nx-acts';
      var q = d.createElement('button'); q.type = 'button'; q.className = 'btn btn-primary nx-q'; q.textContent = T('عدّل الكمية', 'Adjust quantity'); q.addEventListener('click', function () { adj.click(); });
      var e2 = d.createElement('button'); e2.type = 'button'; e2.className = 'btn btn-secondary nx-e'; e2.textContent = T('تعديل الصنف', 'Edit item'); e2.addEventListener('click', function () { edt.click(); });
      acts.appendChild(q); acts.appendChild(e2); body.insertBefore(acts, sum.nextSibling);
      adj.hidden = true; edt.hidden = true; adj.setAttribute('aria-hidden', 'true'); edt.setAttribute('aria-hidden', 'true');
    }
    /* human words for the old «تسوية» */
    var ah = dlg.querySelector('#nova-ic-adj-sec h3'); if (ah) ah.textContent = T('عدّل الكمية — تالف / استخدام داخلي', 'Adjust quantity — damaged / internal use');
    var as = dlg.querySelector('#nova-ic-adj-submit'); if (as) as.textContent = T('احفظ تعديل الكمية', 'Save quantity change');
    /* the movement book is folded */
    if (ledSec) {
      var det = d.createElement('details'); det.className = 'nx-led'; var sm = d.createElement('summary'); sm.textContent = T('حركة الصنف', 'Item movement'); det.appendChild(sm);
      var neg = [].slice.call(ledSec.querySelectorAll('tbody tr')).some(function (tr) { var c = tr.lastElementChild; return !!c && /^[-\u2212]\s*\d/.test(c.textContent.trim()); });
      var nt = d.createElement('p'); nt.className = 'nx-ln'; nt.textContent = T('لو ظهر رصيد بالسالب هنا ممكن يكون لأن رصيد البداية لسه ما اتسجلش — اعمل جرد.', 'A negative balance here can mean the opening stock was never recorded — do a stock count.');
      while (ledSec.firstChild) { var ch = ledSec.firstChild; if (ch.tagName === 'H3') { ledSec.removeChild(ch); continue; } det.appendChild(ch); }
      if (neg) det.insertBefore(nt, det.children[1] || null);
      ledSec.className = ''; ledSec.appendChild(det); ledSec.parentNode.insertBefore(det, ledSec); ledSec.remove();
    }
  }
  /* the controlled-drug row: the note is only offered once the item is ticked «مراقب» */
  function ctlPass() {
    var dlg = d.querySelector('.nova-ic-dialog'); if (!dlg) return;
    var cb = dlg.querySelector('input[type=checkbox]'); if (!cb) return;
    var row = cb.closest('label') ? cb.closest('label').parentNode : cb.parentNode, note = row && row.querySelector('input[type=text]');
    if (!row || row.__nx8) { if (note && cb) note.hidden = !cb.checked; return; }
    row.__nx8 = 1; row.classList.add('nx-ctl'); if (note) { note.hidden = !cb.checked; cb.addEventListener('change', function () { note.hidden = !cb.checked; if (cb.checked) { try { note.focus(); } catch (e) {} } }); }
  }

  /* ---------- the count page ---------- */
  function cntPass() {
    var sec = $('novaStockCount'); if (!sec || sec.__nx8c === sec.innerHTML.length + '') return;
    sec.classList.add('nx-cnt');
    var list = J('nova-rx-stock-count-v1', []); if (!Array.isArray(list)) list = [];
    var closed = list.filter(function (s) { return s && s.closedAt && !s.cancelledAt; }).sort(function (a, b) { return String(b.closedAt).localeCompare(String(a.closedAt)); }), last = closed[0];
    var items = 0, net = null, when = '—', by = '';
    if (last) { var seen = {}; (last.lines || []).forEach(function (ln) { if (ln.counted !== null && ln.counted !== undefined && !seen[ln.key]) { seen[ln.key] = 1; items++; } }); net = last.summary ? last.summary.netCost : null; try { when = w.NovaFmt && w.NovaFmt.formatDateTime ? w.NovaFmt.formatDateTime(new Date(last.closedAt)) : String(last.closedAt).slice(0, 10); } catch (e) { when = String(last.closedAt).slice(0, 10); } by = last.by || ''; }
    var old = sec.querySelector('.nx-ls, .nx-steps'); [].slice.call(sec.querySelectorAll('.nx-ls, .nx-steps')).forEach(function (n) { n.remove(); });
    var ls = d.createElement('div'); ls.className = 'nx-ls';
    ls.innerHTML = '<div><small>' + T('آخر جرد', 'Last count') + '</small><b>' + E(last ? when : T('لسه ما حصلش', 'none yet')) + '</b><span>' + E(by) + '</span></div>'
      + '<div><small>' + T('أصناف اتعدّت', 'Items counted') + '</small><b dir="ltr">' + (last ? items : '—') + '</b><span>' + T('في آخر جرد', 'in the last count') + '</span></div>'
      + '<div><small>' + T('فرق التكلفة', 'Cost difference') + '</small><b dir="ltr">' + (last && net != null ? (net > 0 ? '+' : '') + net : '—') + '</b><span>' + (last ? T('ج.م', 'EGP') : T('هيظهر بعد أول جرد', 'shown after the first count')) + '</span></div>';
    var rep = sec.querySelector('.nsc-reports'), st = d.createElement('div'); st.className = 'nx-steps';
    st.innerHTML = T('<span><b>١.</b> اضغط «ابدأ جرد جديد» وعدّ الرف بإيدك.</span><span><b>٢.</b> قارن اللي عدّيته بالرصيد في البرنامج.</span><span><b>٣.</b> أكّد الفروق — بتتسجل وبتتصلّح بعد التأكيد.</span>', '<span><b>1.</b> Press «Start a new count» and count the shelf by hand.</span><span><b>2.</b> Compare with the stock in the program.</span><span><b>3.</b> Confirm the differences — they are recorded and fixed after you confirm.</span>');
    var intro = sec.querySelector('.nsc-intro');
    if (rep) { sec.insertBefore(ls, rep); if (!closed.length || true) sec.insertBefore(st, rep); } else { sec.appendChild(ls); sec.appendChild(st); }
    if (intro && /ابدأ/.test(st.textContent)) intro.style.display = 'none';
    sec.__nx8c = sec.innerHTML.length + '';
  }

  /* ---------- wiring ---------- */
  var pend = 0;
  function sched() { if (!pend) pend = requestAnimationFrame(function () { pend = 0; try { pass(); } catch (e) { w.__nx608err = String(e && e.stack || e); /* decoration must never break the page */ } }); }
  function pass() {
    css();
    if (invOn()) { railPass(); emptyPass(); }
    itemPass(); ctlPass(); cntPass();
  }
  d.addEventListener('click', function (e) {
    var t = e.target; if (!t || !t.closest) return;
    var mb = t.closest('#nxMgBtn'); if (mb) { var r = d.querySelector('.inv-rail'); menuOpen(!(r && r.classList.contains('nx-mg-open'))); return; }
    var it = t.closest('.inv-rail .inv-mg button'); if (it) { if (it.id === 'nxMgDup') { openDup(); } setTimeout(function () { menuOpen(false); }, 0); return; }
    if (t.closest('#nxDupBadge')) { openDup(); return; }
    if (t.closest('#nxDupModal .nx-dx') || (t.id === 'nxDupModal')) { closeDup(); return; }
    if (t.closest('[data-nx-count]')) { var c = d.querySelector('[data-inv-tool="novaStockCount"]'); if (c) c.click(); else if (w.novaTools && w.novaTools.open) w.novaTools.open('novaStockCount'); return; }
    if (t.closest('#nxApLock')) { try { if (w.novaSwitchPage) w.novaSwitchPage('sale'); } catch (er) {} setTimeout(function () { if (K() && K().lock) K().lock(); sched(); }, 60); return; }
    if (!t.closest('.inv-rail') && d.querySelector('.inv-rail.nx-mg-open')) menuOpen(false);
  }, true);
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape') { closeDup(); menuOpen(false); } });
  d.addEventListener('input', function (e) { if (e.target && e.target.id === 'novaFilter') sched(); });
  d.addEventListener('change', function (e) { if (e.target && e.target.closest && e.target.closest('.nova-ic-dialog')) sched(); });
  (function boot() {
    var tries = 0, iv = setInterval(function () { try { css(); sched(); } catch (e) { /* retried */ } if (++tries > 40) clearInterval(iv); }, 1000);
    function watch() { var v = $('novaPageView'); if (v) new MutationObserver(sched).observe(v, { childList: true, subtree: true }); }
    watch(); new MutationObserver(sched).observe(d.body, { childList: true }); new MutationObserver(sched).observe(d.body, { attributes: true, attributeFilter: ['data-active-page'] });
    sched();
  })();
})();
