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
  var ICW = '<svg class="nx-ic" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 2.5 20h19L12 3z"/><path d="M12 10v5M12 17.5v.5"/></svg>', ICU = '<svg class="nx-ic" viewBox="0 0 24 24" width="17" height="17" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg>';
  function E(s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (m) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[m]; }); }
  function J(k, def) { try { var v = JSON.parse(localStorage.getItem(k)); return v == null ? def : v; } catch (e) { return def; } }
  function K() { return w.__nxK || null; }
  var NX = ':not(#nx0):not(#nx1)', NY = ':not(#nx0):not(#nx1):not(#nx2):not(#nx3):not(#nx4)', V = 'html body #novaPageView.nova-inv2', VH = 'html body #novaPageView.nova-inv2:not([data-view]:not([data-view=""]))', R = V + ' .inv-rail';

  /* ---------- styles ---------- */
  var CSS = '';
  /* 1 + 6: header = title + search + (duplicate badge) + receive link; rail = ONE compact card packed at the top */
  CSS += VH + '>.nova-page-header' + NX + '{display:flex!important;align-items:center!important;gap:12px!important;height:auto!important;min-height:54px!important;margin:0!important;padding:2px 0 4px!important;position:sticky!important;top:0!important;z-index:12;background:#f5f5f7!important;box-sizing:border-box!important}';
  CSS += VH + '>.nova-page-header>div:first-child' + NX + NX.replace('#nx0', '#nx2') + '{position:static!important;width:auto!important;height:auto!important;overflow:visible!important;clip:auto!important;white-space:nowrap!important;margin:0!important;flex:none!important;display:flex!important;align-items:center}';
  CSS += VH + '>.nova-page-header>div:first-child h1' + NY + ':not(#nx5)' + '{display:block!important;font-size:26px!important;line-height:1.25!important;font-weight:800!important;margin:0!important;color:#1d1d1f!important}';
  CSS += VH + '>.nova-page-header>div:first-child>:not(h1)' + NX + NX.replace('#nx0', '#nx2') + '{display:none!important}';
  CSS += V + ' .nova-inv-more' + NX + '{display:none!important}';
  CSS += V + ' .nova-inv-meta' + NX + '{display:none!important}';
  CSS += V + ' .nova-inv-tools' + NX + '{gap:12px!important}';
  CSS += V + ' .inv-go-receive' + NX + '{min-height:48px;display:inline-flex;align-items:center;white-space:nowrap}';
  var N6 = NY + ':not(#nx5):not(#nx6)', W = 'min(var(--nx-w,1480px),100%)';
  CSS += VH + N6 + '{padding:0 14px 8px!important;row-gap:0!important}';
  CSS += VH + '>*' + N6 + '{max-width:' + W + '!important;margin-inline:auto!important;width:100%!important;box-sizing:border-box!important}';
  CSS += VH + '>.nova-page-header' + N6 + '{order:0}' + VH + '>.nova-prod-panel' + N6 + '{order:2}' + VH + '>.nova-stock-more-bar' + N6 + '{order:3}';
  CSS += R + N6 + '{position:relative!important;order:1;display:flex!important;flex-direction:row!important;flex-wrap:wrap;justify-content:flex-start;align-items:center;gap:4px 12px!important;height:auto!important;max-height:none!important;top:auto!important;right:auto!important;left:auto!important;bottom:auto!important;border:0!important;border-radius:0!important;background:transparent!important;padding:0!important;margin:0 auto 8px!important;box-shadow:none!important;overflow:visible!important;transform:none!important}';
  CSS += R + ' .inv-h' + NX + '{display:none!important}';
  CSS += '@media(min-width:1280px){' + R + N6 + '{min-height:100px}}';
  CSS += R + ' #novaStockChips' + N6 + '{order:1;display:flex!important;flex-direction:row!important;flex-wrap:nowrap;gap:8px!important;flex:0 0 auto;margin:0!important}';
  CSS += R + ' #novaStockChips .nova-stock-chip' + N6 + '{height:44px!important;min-height:44px!important;width:auto!important;min-width:0;padding:0 10px!important;justify-content:center;white-space:nowrap;font-size:15px!important}';
  CSS += '@media(max-width:1279px){' + R + '::after{content:"";order:5;flex:0 0 100%;height:0}}';
  CSS += R + '[data-nxq="1"] #nxStockKnown' + N6 + '{display:none!important}';
  CSS += R + ' #nxQRes' + N6 + '{order:9;flex:1 1 280px;min-width:0;display:none;align-items:center;min-height:44px;font:700 16px/1.5 Cairo,sans-serif;color:#2f3a46}';
  CSS += R + '[data-nxq="1"] #nxQRes' + N6 + '{display:flex}';
  CSS += R + ' #nxQRes b{font-weight:800;color:#1d1d1f;margin-inline:6px;font-size:18px}' + R + '[data-nxq="1"] #nxQRes' + N6 + '{flex-direction:column;align-items:flex-start;justify-content:center;gap:0;line-height:1.35}' + R + ' #nxQRes small{font:500 14px/1.3 Cairo,sans-serif!important;color:#344250}';
  CSS += R + ' .nx-mg-btn' + N6 + '{order:2;width:auto!important;min-width:132px;flex:none}';
  CSS += R + ' .inv-acts' + N6 + '{order:3;position:static!important;margin:0!important;padding:0!important;background:transparent!important;flex:none;width:auto!important}';
  CSS += R + ' .inv-acts>.nova-inventory-action' + N6 + '{background:#15803d!important;border-color:#15803d!important;color:#fff!important;height:44px!important;min-height:44px!important;width:auto!important;min-width:140px;padding:0 20px!important}';
  CSS += R + ' #nxStockKnown' + N6 + '{order:9;flex:0 0 auto;min-width:0;min-height:44px;align-items:flex-start;justify-content:center;display:flex;flex-direction:column;flex-wrap:nowrap;gap:0;margin-inline-start:6px;font-size:15px;line-height:1.22;font-weight:500;color:#1d2733;padding:0;white-space:nowrap}';
  CSS += R + ' #nxStockKnown>div' + N6 + '{display:block;padding:0;margin:0}';
  CSS += R + '[data-nxe="1"] #nxStockKnown' + N6 + '{visibility:hidden}';
  CSS += R + ' .inv-mg' + NX + '{display:none!important}';
  /* R52: the open menu floats over the table — its rail is lifted above the sticky table header (z 4) only while it is open */
  CSS += R + '.nx-mg-open' + N6 + ':not(#nx7):not(#nx8){z-index:30!important}';
  CSS += R + '.nx-mg-open .inv-mg' + N6 + '{display:block!important;position:absolute!important;z-index:40;top:var(--nx-mt,52px);right:var(--nx-mr,0px);left:auto;bottom:auto;order:10;flex:none;margin:0;padding:0;border:0;background:transparent;width:auto;max-width:calc(100vw - 32px);box-sizing:border-box}';
  CSS += R + ' .inv-mg>summary' + NX + '{display:none!important}';
  CSS += R + ' .inv-mg .inv-links' + N6 + '{display:flex!important;flex-direction:column;flex-wrap:nowrap;align-items:stretch;gap:2px;width:max-content;min-width:max(var(--nx-mw,200px),220px);max-width:calc(100vw - 32px);box-sizing:border-box;padding:6px;border:1px solid #cfd6dd;border-radius:12px;background:#fff;box-shadow:0 12px 32px rgba(16,24,40,.18)}';
  CSS += R + ' .nx-mg-btn' + NX + '{display:flex;align-items:center;justify-content:space-between;gap:8px;box-sizing:border-box;min-height:44px;min-width:164px;padding:0 16px;border-radius:10px;font:600 15px/1.2 Cairo,sans-serif;text-align:start;cursor:pointer;background:#fff;border:1px solid #dde2e8;color:#1d1d1f}';
  CSS += R + ' .nx-mg-btn[aria-expanded=true]' + NX + '{background:#f3f6f9;border-color:#b9c3cd}';
  CSS += R + ' .nx-mg-btn .nx-mg-t{flex:1 1 auto;min-width:0;white-space:nowrap}' + R + ' .nx-mg-btn .nx-mg-ar{flex:none;display:block;width:8px;height:8px;margin:0 2px 0 0;margin-inline:14px 2px;border:solid #566270;border-width:0 2px 2px 0;transform:rotate(45deg) translateY(-3px)}';
  CSS += R + ' .nx-mg-btn[aria-expanded=true] .nx-mg-ar{transform:rotate(-135deg) translateY(-3px)}';
  CSS += '.nx-ic{flex:none;vertical-align:-3px;margin-inline-end:6px}';
  CSS += R + ' .inv-mg .inv-link,' + R + ' .inv-mg .nova-inventory-action' + NX + '{display:flex!important;align-items:center;justify-content:flex-start!important;gap:8px;flex:none;width:100%!important;min-width:0;box-sizing:border-box;min-height:44px!important;height:44px!important;padding:0 12px!important;margin:0!important;border:0!important;border-radius:8px!important;background:#fff!important;color:#1d1d1f!important;font:600 15px/1.2 Cairo,sans-serif!important;text-align:start;white-space:nowrap;cursor:pointer}' + R + ' .inv-mg .inv-link::after,' + R + ' .inv-mg .inv-link::before,' + R + ' .inv-mg .nova-inventory-action::after,' + R + ' .inv-mg .nova-inventory-action::before{display:none!important;content:none!important}' + R + ' .inv-mg .nx-mgi{flex:none;display:block;width:18px;height:18px;margin:0}' + R + ' .inv-mg .nx-mgl{min-width:0;overflow:hidden;text-overflow:ellipsis}';
  CSS += R + ' .inv-mg .inv-link:hover,' + R + ' .inv-mg .nova-inventory-action:hover,' + R + ' .inv-mg .nx-mg-dup:hover' + NX + '{background:#f1f4f7!important}';
  CSS += R + ' .inv-mg .inv-links>*' + NX + '{grid-column:span 2}';
  CSS += R + ' .inv-mg .inv-links>[data-nx-sp="3"]' + NX + '{grid-column:span 3}' + R + ' .inv-mg .inv-links>[data-nx-sp="6"]' + NX + '{grid-column:span 6}';
  CSS += R + ' .inv-mg .nx-mg-h' + NX + '{flex:none;margin:4px 6px 0;padding:10px 6px 4px;border-top:1px solid #e6eaee;font:700 14px/1.2 Cairo,sans-serif;color:#344250}';
  CSS += R + ' .inv-mg .nx-mg-dup' + NX + '{display:flex;align-items:center;gap:8px;flex:none;min-width:0;width:100%;min-height:44px;padding:0 12px;border:0;border-radius:8px;background:#fff7e6;color:#8a5200;font:700 15px/1.2 Cairo,sans-serif;cursor:pointer;text-align:start;white-space:nowrap}';
  /* 8: approval badge */
  CSS += R + ' .nx-ap' + N6 + '{order:4;margin-inline-start:0;flex:none}';
  CSS += R + ' .nx-ap' + NX + '{display:flex;align-items:center;justify-content:space-between;gap:8px;min-height:44px;padding:0 4px 0 2px;font:600 14px/1.3 Cairo,sans-serif;color:#344250}';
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
  CSS += '#nxDupModal .nx-dh{color:#566270;font-size:13.5px;margin-bottom:6px}#nxDupModal .nx-di{display:flex;align-items:center;justify-content:space-between;gap:14px;padding:8px 12px;margin:6px 0;border:1px solid #e2e6ec;border-radius:12px;background:#f8fafb}#nxDupModal .nx-dn{min-width:0}#nxDupModal .nx-dn b{display:block;font-weight:700;color:#1d1d1f}#nxDupModal .nx-do{flex:none;min-height:44px;min-width:110px;padding:0 16px;border:1px solid #15803d;border-radius:10px;background:#15803d;color:#fff;font:700 14.5px Cairo,sans-serif;cursor:pointer}#nxDupModal .nx-dx{display:flex;min-height:48px;min-width:96px;margin-top:12px;align-items:center;justify-content:center;border:1px solid #dde2e8;border-radius:12px;background:#fff;color:#1d1d1f;font:700 15px Cairo,sans-serif;cursor:pointer}';
  /* R71 (Nova #4): the archive / duplicates windows use a real reading ink (dark primary, readable secondary), never the pale blue-grey */
  CSS += '#nxDupModal p:not(#nx0){color:#2f3a44!important;font-size:15px!important;font-weight:500}#nxDupModal .nx-dg small:not(#nx0),#nxDupModal .nx-dh:not(#nx0){color:#2f3a44!important;font-size:14px!important;font-weight:600}#nxDupModal .nx-dn small:not(#nx0){display:block;color:#2f3a44!important;font-size:14px!important;font-weight:600;line-height:1.6}#nxDupModal .nx-dn b:not(#nx0){font-size:16px!important}#nxDupModal .nx-do:not(#nx0){background:#0f6b32!important;border-color:#0f6b32!important}';
  /* 4 + 9: targets and a calm table */
  CSS += V + ' #novaRows>tr:not(#a0#a1#a2#a3#a4#a5#a6#a7){height:55px!important}';
  CSS += V + ' #novaRows>tr>td' + ':not(#nx0):not(#nx1):not(#nx2):not(#nx3):not(#nx4):not(#nx5):not(#nx6):not(#nx7)' + '{padding-top:4px!important;padding-bottom:4px!important}';
  CSS += V + ' .nova-prod-panel thead th' + NX + '{height:48px!important}';
  CSS += V + ' .nova-prod-panel thead' + NX + '{position:sticky;top:var(--nx-th,var(--nx-sh,54px));z-index:4;background:#eef1f5!important}' + V + ' .nova-prod-panel thead th' + NX + '{position:sticky!important;top:var(--nx-th,var(--nx-sh,54px))!important;z-index:4!important;background-color:#eef1f5!important;background-image:none!important;opacity:1!important;box-shadow:0 1px 0 #d5dbe2}';
  CSS += V + ' .nova-prod-panel .nova-sort-btn' + NX + '{min-height:44px!important;height:44px!important;min-width:44px}';
  CSS += V + ' #novaRows mark.nova-hl,' + V + ' #novaRows .nova-hl' + NX + '{background:transparent!important;color:inherit!important;font-weight:800!important;padding:0!important;border-radius:0!important;box-shadow:inset 0 -2px 0 rgba(217,119,6,.5)}';
  CSS += V + ' td.pc-bar' + NY + ':not(#nx5):not(#nx6)' + '{width:auto!important;white-space:nowrap!important;font-size:14.5px!important;color:#2f3a46!important;font-variant-numeric:tabular-nums;letter-spacing:0}';
  CSS += V + ' td.pc-bar .nova-hl' + NX + '{font-weight:700!important}';
  CSS += V + ' .nova-prod-panel thead th' + NX + '{font-size:14px!important;color:#3f4a56!important}';
  CSS += V + ' .nova-prod-panel .nova-sort-btn' + NX + '{font-size:14px!important;color:#3f4a56!important}';
  CSS += V + ' .nova-prod-panel .nova-sort-ico' + NX + '{width:16px!important;height:16px!important}';
  CSS += V + ' #novaFilterClear' + NY + '{width:44px!important;min-width:44px;height:44px!important;min-height:44px;top:2px!important;bottom:auto!important;font-size:0!important;color:transparent!important;border-radius:12px!important;background:#e4e8ed url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\'%3E%3Cpath d=\'M6 6l12 12M18 6L6 18\' stroke=\'%232f3a46\' stroke-width=\'2.6\' stroke-linecap=\'round\' fill=\'none\'/%3E%3C/svg%3E") center/24px 24px no-repeat!important}';
  CSS += V + ' #novaFilterClear:hover' + NY + '{background-color:#d5dbe2!important}';
  CSS += R + ' .nx-ap button' + NX + '{height:44px!important;min-height:44px!important}';
  [38, 15, 12, 8, 8, 8].forEach(function (pc, i) { CSS += V + ' .nova-prod-panel thead th:nth-child(' + (i + 1) + ')' + NX + '{width:' + pc + '%!important}'; });
  CSS += V + ' #novaRows td.pc-name' + NX + '{white-space:normal!important;overflow-wrap:break-word;word-break:normal;padding-inline-end:2px!important}'; /* R72 (Nova #7): wrap only between words — «anywhere» let the column shrink until a word was cut in the middle (ELVIVEG|LYCOLIC); the stored names carry their spaces */
  CSS += V + ' #novaRows td:not(.pc-name),' + V + ' .nova-prod-panel thead th:not(:first-child)' + NX + '{padding-inline:10px!important}';
  CSS += V + ' #novaRows td.pc-pack' + NX + '{white-space:normal!important;overflow-wrap:anywhere}';
  CSS += V + ' #novaRows td.pc-price' + NY + '{white-space:nowrap!important}'; /* R72 (Nova #9): the number and «ج.م» stay on one line */
  CSS += V + ' #novaRows .nova-product-full-name' + NY + '{white-space:normal!important;overflow:visible!important;text-overflow:clip!important;display:block;text-wrap:pretty}';
  CSS += V + ' .nova-prod-panel table' + NX + '{table-layout:auto;width:100%}';
  CSS += V + ' .nova-muted[data-lot-count]' + NX + '{font-size:13.5px!important;color:#2f3a46!important;opacity:1!important}';
  CSS += V + ' #novaRows td .nova-muted[data-lot-count="1"]' + NY + '{display:none!important}';
  CSS += V + ' #novaRows td .nova-muted:not([data-lot-count])' + NY + '{color:#3d4a58!important;opacity:1!important}';
  CSS += V + ' #novaRows td.pc-exp' + NX + '{white-space:nowrap!important}';
  CSS += V + ' #novaRows .nova-exp-badge' + NY + '{position:static!important;display:inline!important;width:auto!important;height:auto!important;clip:auto!important;overflow:visible!important;margin:0 0 0 0!important;margin-inline-start:7px!important;padding:0!important;border:0!important;background:transparent!important;font:700 14px Cairo,sans-serif!important;white-space:nowrap!important;color:#1a7f4b!important}';
  CSS += V + ' #novaRows [data-exp-state=d90] .nova-exp-badge,' + V + ' #novaRows [data-exp-state=d30] .nova-exp-badge' + NY + '{color:#8a4b08!important}' + V + ' #novaRows [data-exp-state=expired] .nova-exp-badge' + NY + '{color:#b42318!important}';
  CSS += V + ' #novaRows td.pc-exp .nova-muted[data-lot-count]:not([data-lot-count="1"])' + NY + '{font-size:0!important}' + V + ' #novaRows td.pc-exp .nova-muted[data-lot-count]:not([data-lot-count="1"])::after' + NX + '{content:"×" attr(data-lot-count);font-size:13.5px;font-weight:600;margin-inline-start:6px;color:#2f3a46}';
  CSS += V + ' #novaRows .nova-stock' + NX + '::before,' + V + ' #novaRows .nova-exp-date' + NX + '::before{display:none!important;content:none!important}';
  CSS += V + ' .nova-prod-panel table.nova-data-table' + N6 + '{table-layout:fixed!important;width:100%!important}';
  CSS += '.nova-ic-dialog details.nx-led table th,.nova-ic-dialog details.nx-led table td' + NY + '{padding:8px 6px!important}';
  CSS += V + ' .nova-prod-panel thead th:not(:first-child)' + N6 + '{padding-inline:8px!important}';
  CSS += V + ' #novaRows .nova-product-en-name' + NY + '{font-size:14px!important;line-height:1.2!important;font-weight:500!important;color:#2f3a46!important;opacity:1!important;margin-top:1px}';
  CSS += V + ' .nova-prod-panel' + NY + '{height:auto!important;max-height:none!important;overflow:clip!important;flex:none!important}';
  CSS += V + ' .nova-prod-panel .nova-tbl-scroll' + NX + '{flex:none!important;overflow:visible!important;max-height:none!important;height:auto!important}';
  CSS += V + ' .nova-prod-panel>.nova-empty[hidden]{display:none!important}';
  /* 5: the compact empty card */
  CSS += V + ' .nova-prod-panel>.nova-empty.nx-ec' + NY + '{flex:none!important;display:flex!important;flex-direction:column;align-items:center;justify-content:center;gap:12px;height:auto!important;min-height:0!important;max-height:200px;padding:22px 20px!important;border:1px solid #e2e6ec!important;border-radius:14px!important;margin:14px;background:#f8fafb!important;text-align:center;color:#1d1d1f!important;font:600 16px/1.5 Cairo,sans-serif!important}';
  CSS += V + ' .nx-ec>span' + NY + '{display:block;font:700 17px/1.6 Cairo,sans-serif!important;color:#1d1d1f!important;opacity:1!important}';
  CSS += V + ' .nx-ec .nx-ea' + NX + '{display:flex;gap:10px;flex-wrap:wrap;justify-content:center}';
  CSS += V + ' .nx-ec button' + NX + '{min-height:48px;padding:0 26px;border:1px solid #dde2e8;border-radius:12px;background:#fff;color:#1d1d1f;font:700 15px Cairo,sans-serif;cursor:pointer}';
  CSS += V + ' .nx-ec button.nx-pri' + NX + '{border-color:#15803d;background:#15803d;color:#fff}';
  CSS += V + ' .nx-dup-badge.pend' + NX + '{visibility:hidden}';
  CSS += V + ' .nx-dup-badge' + NX + '{flex:none;min-width:166px;justify-content:center}';
  /* 3: the item window */
  CSS += '.nova-ic-dialog .nova-ic-close' + NX + '{width:44px!important;height:44px!important;min-width:44px!important;min-height:44px!important;font-size:24px}';
  CSS += '.nova-ic-dialog .nx-sum{display:flex;flex-wrap:wrap;align-items:center;gap:10px 28px;margin:0 0 12px;padding:12px 14px;border-radius:12px;background:#f3f6f9;font:600 15px/1.4 Cairo,sans-serif;color:#1d1d1f}.nova-ic-dialog .nx-sum>span{display:inline-flex;align-items:baseline;gap:8px}.nova-ic-dialog .nx-sum b{font-weight:800}.nova-ic-dialog .nx-sum small{color:#566270;font-size:13px;font-weight:500}';
  CSS += '.nova-ic-dialog .nx-acts{display:flex;gap:10px;margin:0 0 14px}.nova-ic-dialog .nx-acts .btn{min-height:48px!important;font-size:16px!important;padding:0 22px!important}.nova-ic-dialog .nx-acts .nx-q{flex:1 1 auto;background:#15803d!important;border-color:#15803d!important;color:#fff!important}';
  CSS += '.nova-ic-dialog .nova-ic-foot [data-ic-act="open-adj"],.nova-ic-dialog .nova-ic-foot [data-ic-act="open-edit"]' + NY + '{display:none!important}';
  CSS += '.nova-ic-dialog .nova-ic-meta>span:nth-child(n+3)' + NY + '{display:none!important}';
  CSS += '.nova-ic-dialog .nova-ic-body' + NY + '{padding-bottom:20px!important}.nova-ic-dialog details.nx-led>:last-child{scroll-margin-bottom:24px}';
  CSS += '.nova-ic-dialog .nova-ic-foot .btn' + NX + '{min-height:44px!important}.nova-ic-dialog .nova-ic-foot .btn[hidden]' + NY + '{display:none!important}';
  CSS += '.nova-ic-dialog details.nx-led{border:1px solid #e2e6ec;border-radius:12px;padding:0 14px;margin:0 0 12px}.nova-ic-dialog details.nx-led>summary{min-height:48px;display:flex;align-items:center;cursor:pointer;font:700 16px Cairo,sans-serif;color:#1d1d1f}.nova-ic-dialog details.nx-led>summary::after{content:"";width:8px;height:8px;margin-inline-start:12px;border:solid #566270;border-width:0 2px 2px 0;transform:rotate(45deg) translateY(-2px)}.nova-ic-dialog details.nx-led[open]>summary::after{transform:rotate(-135deg) translateY(2px)}.nova-ic-dialog details.nx-led[open]>summary{border-bottom:1px solid #eef0f3;margin-bottom:8px}.nova-ic-dialog details.nx-led .nx-ln{margin:0 0 8px;color:#566270;font:500 13px/1.5 Cairo,sans-serif}';
  CSS += '.nova-ic-dialog>.nx-ctl' + NY + '{margin:10px 18px 8px!important;box-sizing:border-box}';
  CSS += '.nova-ic-dialog .nx-ctl{display:flex;align-items:center;gap:12px;min-height:44px;padding:0 14px}.nova-ic-dialog .nx-ctl input[type=checkbox]{appearance:none;-webkit-appearance:none;width:24px;height:24px;margin:0;flex:none;border:2px solid #6b7785;border-radius:6px;background:#fff center/18px no-repeat;cursor:pointer}.nova-ic-dialog .nx-ctl input[type=checkbox]:checked{border-color:#15803d;background-color:#15803d;background-image:url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 24 24\' fill=\'none\' stroke=\'%23fff\' stroke-width=\'3.2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'%3E%3Cpath d=\'M5 12.5l4.5 4.5L19 7.5\'/%3E%3C/svg%3E")}.nova-ic-dialog .nx-ctl label{display:flex;align-items:center;gap:10px;min-height:44px;cursor:pointer;font:600 15px Cairo,sans-serif}';
  /* 6: the count page, a centred card with the last count */
  CSS += '.nova-ic-dialog [data-ic-recall]' + NY + '{min-height:44px!important;min-width:44px;background:#fff!important;color:#b42318!important;border:1px solid #e4a09a!important;box-shadow:none!important;font-weight:600!important}';
  CSS += '.nova-ic-dialog [data-ic-recall]:hover' + NY + '{background:#fdf1f0!important}';
  CSS += '#nxConfirm{position:fixed;inset:0;z-index:100001;display:flex;align-items:center;justify-content:center;background:rgba(16,24,40,.45);direction:rtl}#nxConfirm[hidden]{display:none}#nxConfirm .nx-cm{width:min(460px,92vw);background:#fff;color:#1d1d1f;border-radius:16px;padding:20px 22px;box-shadow:0 12px 40px rgba(16,24,40,.3)}#nxConfirm h2{margin:0 0 8px;font:800 19px/1.4 Cairo,sans-serif}#nxConfirm p{margin:0 0 16px;font:500 15px/1.7 Cairo,sans-serif;color:#344250}#nxConfirm .nx-cb{display:flex;gap:10px;justify-content:flex-start}#nxConfirm button{min-height:48px;min-width:110px;padding:0 20px;border-radius:12px;border:1px solid #dde2e8;background:#fff;color:#1d1d1f;font:700 15px Cairo,sans-serif;cursor:pointer}#nxConfirm button.nx-red{background:#b42318;border-color:#b42318;color:#fff}';
  CSS += '.nova-ic-dialog .nx-undo2{display:inline-flex;align-items:center;justify-content:center}.nova-ic-banner .nx-bn-undo{margin-inline-start:14px;min-height:44px;padding:0 16px;border:1px solid currentColor;border-radius:10px;background:#fff;color:inherit;font:700 14.5px Cairo,sans-serif;cursor:pointer;display:inline-flex;align-items:center}';
  CSS += 'html body #novaPageView #novaStockCount.nx-cnt:not(#ux0#ux1#ux2#ux3#ux4#ux5#ux6){max-width:min(1100px,100%)!important;margin:24px auto 0!important}#novaStockCount.nx-cnt .nsc-actions{flex:1 1 auto;display:flex}#novaStockCount.nx-cnt .nsc-btn{justify-content:center;text-align:center}#novaStockCount.nx-cnt .nx-ls>div,#novaStockCount.nx-cnt .nx-steps>*{text-align:center;align-items:center;justify-content:center}';
  CSS += '#novaStockCount.nx-cnt{display:flex;flex-direction:column;width:min(1100px,100%);box-sizing:border-box;margin:0 auto;padding:22px 24px 24px;border:1px solid #e2e6ec;border-radius:18px;background:#fff}';
  CSS += '#novaStockCount.nx-cnt .nsc-head{display:flex;align-items:center;justify-content:space-between;gap:16px;margin-bottom:14px}#novaStockCount.nx-cnt .nsc-title{font-size:24px;font-weight:800;margin:0}';
  CSS += '#novaStockCount.nx-cnt .nsc-btn{min-height:52px;padding:0 24px;font-size:17px;flex:1 1 auto}';
  CSS += '#novaStockCount.nx-cnt .nsc-intro{font-size:15px;line-height:1.7;color:#344250;margin:4px 0 16px}';
  CSS += '#novaStockCount .nx-ls{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:0 0 18px}#novaStockCount .nx-ls>div{display:flex;flex-direction:column;justify-content:center;gap:6px;min-height:104px;padding:14px 18px;border-radius:14px;background:#f3f6f9}html body #novaStockCount .nx-ls small:not(#nx0):not(#nx1):not(#nx2){font:600 15px Cairo,sans-serif!important;color:#344250}#novaStockCount .nx-ls b{font:800 24px/1.2 Cairo,sans-serif;color:#1d1d1f;font-variant-numeric:tabular-nums}#novaStockCount .nx-ls span{font:500 13px/1.4 Cairo,sans-serif;color:#566270}';
  /* R47 #5/#6/#7/#10: item window — merged controlled row, tight lots table, calm scrollbar, full lot text, one undo, sticky banner */
  CSS += '.nova-ic-dialog .nx-sum>.nx-ctl{border:0!important;background:transparent!important;box-shadow:none!important;margin:0 0 0 0!important;margin-inline-start:auto!important;padding:0!important;min-height:44px;flex:0 1 auto;flex-wrap:wrap}.nova-ic-dialog .nx-sum>.nx-ctl input[type=text]{min-height:44px;font:500 15px Cairo,sans-serif}';
  CSS += '.nova-ic-dialog .nx-sum' + NY + '{padding:8px 14px!important;gap:6px 28px!important}';
  CSS += '.nova-ic-dialog .nova-ic-body>*' + NY + '{flex-shrink:0}.nova-ic-dialog .nova-ic-body' + NY + '{gap:10px!important;padding-top:12px!important}.nova-ic-dialog .nx-acts{margin:0!important}.nova-ic-dialog .nx-sum{margin:0!important}';
  CSS += '.nova-ic-dialog .nova-ic-sec table' + NY + '{width:max-content!important;min-width:0!important;max-width:100%}.nova-ic-dialog .nova-ic-sec table th,.nova-ic-dialog .nova-ic-sec table td' + NY + '{padding:8px 10px!important;white-space:nowrap}';
  CSS += '.nova-ic-dialog,.nova-ic-dialog .nova-ic-body,.nova-ic-dialog .nova-ic-sec{scrollbar-width:thin;scrollbar-color:#c3ccd5 transparent}';
    CSS += '.nova-ic-dialog .nova-ic-adj-form .nova-ic-field:has(#nova-ic-lot),.nova-ic-dialog .nova-ic-adj-form .nova-ic-field:has(#nova-ic-dir){grid-column:auto;min-width:0}.nova-ic-dialog #nova-ic-dir{width:100%;min-width:0}.nova-ic-dialog #nova-ic-lot{width:100%;min-width:0;text-overflow:clip}';
  CSS += '.nova-ic-dialog .nova-ic-field label' + NY + '{font-size:14px!important;font-weight:600!important;color:#3f4a56!important}.nova-ic-dialog .nova-ic-field input,.nova-ic-dialog .nova-ic-field select' + NY + '{font-size:15px!important;min-height:44px}';
  CSS += '.nova-ic-dialog:has(.nova-ic-banner .nx-bn-undo) .nx-undo2{display:none!important}';
  CSS += '.nova-ic-dialog .nova-ic-body>.nova-ic-banner{position:sticky;top:-12px;z-index:6;box-shadow:0 4px 10px rgba(16,24,40,.12)}';
  /* R47 #10: the add-item window — readable labels and an Arabic hint for the month field */
  CSS += '#novaProductModal label' + NY + '{font-size:14px!important;font-weight:600!important;color:#3f4a56!important}#novaProductModal .nx-np-h{display:block;margin:-4px 0 8px;font:500 13.5px/1.4 Cairo,sans-serif;color:#4b5662}';
  /* R48: boxes are as wide as their content; equal action buttons; the window top never moves; one fixed look for the month field */
  CSS += '.nova-ic-dialog .nova-ic-body>.nx-sum,.nova-ic-dialog .nova-ic-body>.nova-ic-banner,.nova-ic-dialog .nova-ic-body>.nova-ic-sec:has(>.nova-ic-table-wrap){width:100%;max-width:100%;align-self:stretch;box-sizing:border-box}.nova-ic-dialog .nova-ic-body>.nova-ic-banner:not(:has(.nx-bn-undo)){width:fit-content;align-self:flex-start}.nova-ic-dialog .nova-ic-body>.nx-sum{justify-content:space-between;gap:10px 16px}.nova-ic-dialog .nova-ic-banner:has(.nx-bn-undo){display:flex;align-items:center;justify-content:space-between;gap:14px;font:700 20px Cairo,sans-serif}.nova-ic-banner .nx-bn-bal{flex:none;text-align:center;font:600 20px Cairo,sans-serif}.nova-ic-banner .nx-bn-undo{min-width:0;padding:0 12px;justify-content:center;font-size:16px}.nova-ic-banner .nx-bn-bal b{font-weight:800}.nova-ic-banner .nx-bn-undo{margin-inline-start:0}html body .nova-ic-dialog.nova-ic-dialog:not(#nx0):not(#nx1):not(#nx2):not(#nx3){width:min(640px,94vw)!important;max-width:none!important;height:var(--nx-h,min(590px,89vh))!important;max-height:89vh!important}html body .nova-ic-dialog .nova-ic-foot:not(#nx0):not(#nx1):not(#nx2){justify-content:center!important;gap:12px!important}html body .nova-ic-dialog .nova-ic-foot .btn:not(#nx0):not(#nx1){flex:1 1 0!important;min-width:0!important}html body .nova-ic-dialog .nova-ic-foot .nova-ic-actions:not(#nx0):not(#nx1){flex:1 1 0!important;display:flex!important;gap:12px}html body .nova-ic-dialog .nova-ic-sec:has(>.nova-ic-table-wrap) table.nova-ic-table:not(#nx0):not(#nx1):not(#nx2):not(#nx3):not(#nx4):not(#nx5){width:100%!important;min-width:100%!important}';
  CSS += '.nova-ic-dialog .nx-sum>.nx-ctl{margin-inline-start:0!important}';
  CSS += '.nova-ic-dialog .nova-ic-body' + NY + '{justify-content:space-between}';
  CSS += '.nova-ic-dialog:has(#nova-ic-adj-sec,#nova-ic-edit-sec) .nova-ic-body>:not(#nova-ic-adj-sec):not(#nova-ic-edit-sec):is(.nova-ic-sec,details.nx-led)' + NY + '{display:none!important}';
  CSS += '.nova-ic-dialog details.nx-led .nova-ic-sec table,.nova-ic-dialog details.nx-led table' + NY + '{width:100%!important;max-width:100%}.nova-ic-dialog details.nx-led table th,.nova-ic-dialog details.nx-led table td' + NY + '{white-space:normal!important;overflow-wrap:anywhere}';
  CSS += '.nova-ic-dialog .nx-acts' + NY + '{display:flex;gap:10px}.nova-ic-dialog .nx-acts .btn' + NY + '{flex:1 1 0!important;min-width:0;justify-content:center;min-height:48px!important;font-size:16px!important}';
  CSS += '.nova-ic-dialog .nova-ic-foot .btn' + NX + '{min-height:48px!important;font-size:15px!important}';
  CSS += 'html body .nova-ic-backdrop' + NY + '{align-items:flex-start!important;padding-top:7vh!important}';
  CSS += '#novaProductModal #novaNpExp' + NY + '{direction:rtl!important;color:#1d1d1f!important;font:500 15px Cairo,sans-serif!important}#novaProductModal .nx-np-h{white-space:nowrap}#novaProductModal #novaNpExp::-webkit-datetime-edit,#novaProductModal #novaNpExp::-webkit-datetime-edit-text,#novaProductModal #novaNpExp::-webkit-datetime-edit-month-field,#novaProductModal #novaNpExp::-webkit-datetime-edit-year-field{color:#344250!important;font-weight:600}';
  /* R48: the sort column shows clearly; the table scrolls in whole rows (no sliver under the header) */
  CSS += V + ' .nova-prod-panel .nova-sort-btn:not([data-sort-dir="none"])' + NX + '{background:#e3eefb!important;color:#0a58ad!important;font-weight:800!important;border-radius:10px}';
  CSS += V + ' .nova-prod-panel .nova-sort-btn:not([data-sort-dir="none"]) .nova-sort-ico' + NX + '{color:#0a58ad!important;stroke-width:3}';
  CSS += V + ' #nxX:not(#nx0):not(#nx1):not(#nx2):not(#nx3){position:sticky!important;top:var(--nx-sh,54px);z-index:12;background:#fff}'; /* R81 (Nova #6) */
  CSS += V + NX + '{--nx-sh:44px;}';
  /* R47 #8: a sub screen starts with its own content — no stock rail/title stack above it; step numbers readable inside the discs */
  CSS += V + '[data-view="tool"]>.inv-rail' + N6 + '{display:none!important}';
  CSS += V + ' #novaStockCount .nx-steps b' + NY + '{color:#fff!important;-webkit-text-fill-color:#fff!important;text-indent:0!important;font-size:20px!important;line-height:1!important}';
  CSS += '#novaStockCount .nx-steps{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin:0 0 18px;padding:0;font:600 17px/1.6 Cairo,sans-serif;color:#344250}#novaStockCount .nx-steps>span{display:flex;align-items:center;gap:14px;min-height:96px;padding:14px 18px;border-radius:14px;background:#f6f8fa}#novaStockCount .nx-steps b{flex:none;display:grid;place-items:center;width:44px;height:44px;border-radius:50%;background:#1d1d1f;color:#fff;font-size:20px;font-weight:800}';
  CSS += '#novaStockCount .nsc-reports{border-top:1px solid #eef0f3;padding-top:14px}#novaStockCount .nsc-reports strong{font-size:17px}#novaStockCount .nsc-report-item{min-height:48px}';

  /* ================= R51 ================= */
  /* 1: the names — English sub-line is at most two balanced lines (one when the Arabic name already takes two), full text in the tooltip */
  CSS += V + ' #novaRows .nova-product-en-name' + NY + '{display:-webkit-box!important;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden!important;text-wrap:balance;line-height:1.25!important;font-size:14px!important;margin:-3px 0!important;padding:3px 0}' + V + ' #novaRows .nova-product-en-name[data-nx-lc="1"]' + NY + '{display:block!important;white-space:nowrap!important;text-overflow:ellipsis;-webkit-line-clamp:none}';
  CSS += V + ' #novaRows .nova-product-full-name' + NY + '{display:-webkit-box!important;-webkit-box-orient:vertical;-webkit-line-clamp:2;overflow:hidden!important;line-height:1.25!important;padding:3px 0;margin:-3px 0}';
  /* 4/5: menu button arrow + contrast */
  CSS += V + ' #novaStockChips .nova-stock-chip b' + NX + '{font-size:14px!important}';
  CSS += V + ' .nx-dup-badge b' + NX + '{background:#b45309!important;font-size:14px!important}' + V + ' #novaRows td .nova-muted:not([data-lot-count])' + NY + '{font-size:14px!important}';
  CSS += R + ' #nxStockKnown>div' + N6 + '{font-size:14px!important;line-height:1.3!important;color:#2f3a46!important}' + R + ' #nxStockKnown b{font-weight:800;color:#1d1d1f}';
  /* 6: a filter with zero items looks faded (still clickable: it explains why it is empty) */
  CSS += V + ' #novaStockChips .nova-stock-chip[data-nx-zero="1"]' + NX + '{opacity:.6;background:#eef0f3!important;border:1px dashed #9aa4af!important;color:#566270!important;box-shadow:none!important;font-weight:500!important}' + V + ' #novaStockChips .nova-stock-chip[data-nx-zero="1"] b' + NX + '{color:#566270!important;font-weight:600!important}';
  /* 2: the item window — fixed action bar below the scrolling area, banner on top without pushing */
  CSS += '.nova-ic-dialog{position:relative}.nova-ic-dialog:has(>.nx-fbar)>.nova-ic-foot{display:none!important}';
  CSS += 'html body .nova-ic-dialog>.nx-fbar:not(#nx0):not(#nx1){display:flex;flex:none;gap:10px;margin:0;padding:12px 18px;border-top:1px solid #e2e6ec;background:#fff}html body .nova-ic-dialog>.nx-fbar .btn:not(#nx0):not(#nx1){flex:1 1 0;min-width:0;min-height:48px;font-size:15px;justify-content:center}';
  CSS += 'html body .nova-ic-dialog #nova-ic-edit-form .nova-ic-adj-form:not(#nx0):not(#nx1){grid-template-columns:repeat(3,minmax(0,1fr))}html body .nova-ic-dialog #nova-ic-edit-form .nova-ic-field-wide:not(#nx0):not(#nx1){grid-column:1/-1}';
  CSS += '.nova-ic-dialog .nx-sum{min-height:64px;box-sizing:border-box}';
  CSS += 'html body .nova-ic-dialog.nova-ic-dialog .nova-ic-body>.nova-ic-banner:not(#nx0):not(#nx1):not(#nx2){position:absolute!important;top:calc(var(--nx-bt,76px) + 0px);left:18px;right:18px;height:64px;box-sizing:border-box;margin:0!important;width:auto!important;max-width:none!important;align-self:auto;z-index:7;display:flex;align-items:center;justify-content:space-between;gap:14px;overflow:hidden;box-shadow:0 4px 10px rgba(16,24,40,.14)}';
  CSS += '.nova-ic-dialog .nx-hid{margin:0;padding:6px 4px 0;font:500 14px/1.5 Cairo,sans-serif;color:#4b5662;text-align:center}';
  CSS += '.nova-ic-dialog .nova-ic-check' + NY + '{margin-top:6px!important;padding:6px 12px!important;gap:4px 16px!important;font-size:14px!important;line-height:1.4}';
  /* 5: owner-approval window — readable warning and labels */
  CSS += '#novaSaleApproval form p:not([data-sa-msg])' + NY + '{font-size:14px!important;line-height:1.6!important;color:#6b3f00!important;background:#fff1cc!important;border:1px solid #e0a93b;border-radius:8px;padding:8px 10px!important;margin:6px 0!important}';
  CSS += '#novaSaleApproval label' + NY + '{font-size:14px!important;color:inherit!important}#novaSaleApproval button' + NY + '{font-size:14px!important;min-height:44px!important}#novaSaleApproval [data-sa-err]' + NY + '{font-size:14px!important}';
  /* ================= R52 ================= */
  var S9 = N6 + ':not(#nx7):not(#nx8)';
  /* 3: the item window scrolls with a normal, visible scrollbar (never a thin inner one); the saved/undo banner sits over the summary slot and scrolls with it */
  CSS += '.nova-ic-dialog .nova-ic-body' + NY + '{scrollbar-width:auto!important;scrollbar-color:#8b97a4 #eef1f4!important;position:relative!important}';
  CSS += 'html body .nova-ic-dialog.nova-ic-dialog .nova-ic-body>.nova-ic-banner:not(#nx0):not(#nx1):not(#nx2):not(#nx3){top:12px!important}';
  /* 5: zero-count filters stay visibly disabled (dashed, flat grey, no hover colour) but their name and number read clearly; counts and status lines ≥ 14px, dark */
  CSS += V + ' #novaStockChips .nova-stock-chip[data-nx-zero="1"]' + S9 + '{opacity:1!important;background:#fff!important;border:1px dashed #7d8996!important;color:#2f3a46!important;box-shadow:none!important;font-weight:500!important}';
  CSS += V + ' #novaStockChips .nova-stock-chip[data-nx-zero="1"] b' + S9 + '{color:#2f3a46!important;font-weight:700!important;opacity:1!important}';
  CSS += V + ' #novaStockChips .nova-stock-chip b' + S9 + '{font-size:14px!important}';
  CSS += R + ' #nxStockKnown>div' + S9 + '{font-size:14.5px!important;line-height:1.3!important;color:#1f2933!important;font-weight:500!important;opacity:1!important}' + R + ' .nx-ap' + S9 + '{font-size:14.5px!important;color:#1f2933!important}' + R + ' #nxQRes small' + S9 + '{font-size:14.5px!important;color:#1f2933!important}';
  CSS += '.nova-ic-dialog .nova-ic-sec table th' + NY + ',.nova-ic-dialog details.nx-led table th' + NY + '{font-size:14px!important;color:#3a4550!important}.nova-ic-dialog details.nx-led table th' + NY + '{white-space:nowrap!important;word-break:normal!important;overflow-wrap:normal!important}.nova-ic-dialog [data-ic-recall]' + N6 + '{font-size:14px!important}.nova-ic-dialog .nx-sum small,.nova-ic-dialog details.nx-led .nx-ln{font-size:14px!important;color:#46515c!important}';
  /* R53 #2: zero filters white like the others, dashed border says «zero» (done above); #7: approval badge with a border, balance | expiry divider; #6: the routine pair is green (solid quantity, outlined item edit) */
  CSS += R + ' #nxAp>span' + S9 + '{display:inline-flex!important;align-items:center;min-height:34px;padding:0 12px!important;border:1px solid #b2bcc7!important;border-radius:10px!important;background:#f6f8fa!important}';
  CSS += V + ' #novaRows td.pc-stock' + S9 + '{border-left:1px solid #dfe5ec!important}' + V + ' .nova-prod-panel thead th:nth-child(5)' + S9 + '{border-left:1px solid #dfe5ec!important}';
  CSS += V + ' #novaRows td.pc-pack' + S9 + '{overflow-wrap:normal!important;word-break:normal!important;text-align:center!important}' + V + ' #novaRows td.pc-stock .nova-stock' + S9 + '{white-space:nowrap!important}';
  CSS += 'html body .nova-ic-dialog .nx-acts .nx-e' + S9 + '{background:#fff!important;border:2px solid #15803d!important;color:#15803d!important;font-weight:700!important}html body .nova-ic-dialog .nx-acts .nx-e' + S9 + ':hover{background:#f0f9f3!important}';
  /* ================= R54 ================= */
  var S11 = S9 + ':not(#nx9):not(#nx10)', HD = VH + '>.nova-page-header' + S11, NV = 'html.nx-nav54 body ';
  CSS += V + ' .nova-stock-more-bar' + S11 + ',' + V + ' .nova-stock-more-bar *' + S11 + '{font-size:13.5px!important}';
  /* 1+6+9: one content column; row A = title (+ price date) · search · duplicates · receive; row B = filters · menu · add · approval · what is known (one line, fills the rest); table header 44px */
  CSS += HD + '{height:44px!important;min-height:44px!important;padding:0!important;gap:12px!important;align-items:center!important}';
  CSS += VH + '>.nova-page-header>div:first-child' + S11 + '{flex-direction:row!important;align-items:baseline!important;gap:12px!important}';
  CSS += HD + ' h1' + S11 + '{line-height:1.2!important}';
  CSS += HD + ' #nxPD' + S11 + '{display:block!important;font:500 13.5px/1.2 Cairo,sans-serif;color:#3d4a58;white-space:nowrap}';
  CSS += HD + ' .nova-products-toolbar' + S11 + '{flex:1 1 0!important;min-width:0!important}';
  CSS += HD + ' .nova-search-wrap' + S11 + '{flex:1 1 0!important;min-width:200px!important;height:44px!important}' + HD + ' #novaFilter' + S11 + '{height:44px!important;min-height:44px!important}' + HD + ' #novaFilter::placeholder{color:#5a6673!important;opacity:1!important;font-size:15px!important}' + HD + ' .inv-go-receive' + S11 + '{min-height:44px!important;height:44px!important}';
  CSS += R + S11 + '{flex-wrap:nowrap!important;min-height:44px!important;gap:0 10px!important;margin:3px auto 3px!important}';
  CSS += R + ' #novaStockChips' + S11 + '{gap:6px!important}' + R + ' #novaStockChips .nova-stock-chip' + S11 + '{padding:0 8px!important}';
  CSS += R + ' .nx-mg-btn' + S11 + '{min-width:136px!important;padding:0 12px!important}' + R + ' .inv-acts>.nova-inventory-action' + S11 + '{min-width:128px!important;padding:0 14px!important}' + R + ' .nx-ap button' + S11 + '{min-width:56px!important;padding:0 10px!important}' + R + ' #nxAp>span' + S11 + '{padding:0 10px!important}';
  CSS += R + ' #nxStockKnown,' + R + ' #nxQRes' + S11 + '{flex:1 1 0!important;min-width:0!important;min-height:44px!important;margin:0!important;white-space:normal;overflow:visible;font:500 13.5px/1.25 Cairo,sans-serif!important;color:#2f3a46!important;flex-direction:column!important;align-items:flex-start!important;justify-content:center!important}';
  CSS += R + ' #nxStockKnown>div,' + R + ' #nxQRes>span' + S11 + '{display:block!important;font:500 13.5px/1.25 Cairo,sans-serif!important;color:#2f3a46!important}' + R + ' #nxQRes>span:first-child{white-space:nowrap}' + R + ' #nxQRes b' + S11 + '{font-size:14px;margin-inline:5px}';
  CSS += V + ' .nova-prod-panel thead th' + S11 + '{height:44px!important}';
  /* 8: a calm table — the default pack is in the title, «ساري» is plain text (colour only for near / expired) */
  CSS += V + ' #novaRows td.pc-pack .nx-pl' + S11 + '{display:block;white-space:nowrap;line-height:15px!important;font-size:14px!important}' + V + ' #novaRows td.pc-pack[data-nx-p="o"]' + S11 + '{padding-block:2px!important}' + V + ' #novaRows td.pc-pack[data-nx-p="d"]' + S11 + '{font-size:0!important;color:transparent!important}' + V + ' .nova-prod-panel thead th:nth-child(4)::after{content:" · علبة";font-weight:600;color:#566270}';
  CSS += V + ' #novaRows td.pc-exp:not([data-exp-state=d30]):not([data-exp-state=d90]):not([data-exp-state=expired]) .nova-exp-badge' + S11 + '{display:none!important}' + V + ' #novaRows td.pc-exp:not([data-exp-state=d30]):not([data-exp-state=d90]):not([data-exp-state=expired]) .nova-exp-date' + S11 + '{color:#3d4a58!important;font-weight:600!important}';
  /* 7: a zero filter is really off (disabled), still readable */
  CSS += V + ' #novaStockChips .nova-stock-chip[disabled]' + S11 + '{cursor:default!important;pointer-events:none}';
  /* 2: the navigation is one pill as wide as the content column; settings inside it */
  CSS += NV + '.nova-nav-row' + S11 + '{height:44px!important;min-height:44px!important;justify-content:center!important;overflow:visible!important}';
  CSS += NV + '.nova-nav-row>.nova-nav' + S11 + '{flex:0 0 var(--nx-cw,1200px)!important;width:var(--nx-cw,1200px)!important;max-width:calc(100% - 28px)!important;height:44px!important;padding:0!important;gap:0!important;justify-content:stretch!important;background:#eef0f3!important;border-radius:12px!important;overflow:hidden!important}';
  CSS += NV + '.nova-nav>:is(.nova-tab,#novaWaBtn,.nova-top-tools)' + S11 + '{flex:1 1 0!important;width:auto!important;min-width:0!important;max-width:none!important;height:44px!important;margin:0!important;background:transparent!important;border-radius:0!important}';
  CSS += NV + '.nova-nav>.nova-tab.active' + S11 + '{background:#fff!important;border-radius:10px!important}' + NV + '.nova-nav .nova-top-tools' + S11 + '{display:flex!important}' + NV + '.nova-nav .nova-top-tools .nova-tab-gear' + S11 + '{flex:1 1 0!important;width:auto!important;min-width:0!important;height:44px!important;background:transparent!important;border-radius:0!important}';
  /* 4: the item window — wider, balance big and shown once, ONE close (footer), print quiet, 44px checkbox, movement opens without hiding anything */
  var DL = 'html body .nova-ic-dialog', SB = ':not(#nx0):not(#nx1):not(#nx2):not(#nx3):not(#nx4):not(#nx5):not(#nx6):not(#nx7):not(#nx8):not(#nx9)';
  CSS += DL + SB + '{width:min(900px,94vw)!important}' + DL + ' .nova-ic-close' + SB + '{display:none!important}';
  CSS += DL + ' .nova-ic-body>.nx-top' + SB + '{display:flex!important;gap:12px;align-items:stretch;position:sticky;top:-12px;z-index:6;margin:-12px -2px 0;padding:12px 2px 8px;background:#fff}' + DL + ' .nx-top>.nx-sum' + SB + '{flex:1 1 auto!important;margin:0!important;min-width:0;width:auto!important;max-width:none!important}' + DL + ' .nx-top>.nx-acts' + SB + '{flex:0 0 auto!important;width:360px!important;margin:0!important;align-self:stretch}';
  CSS += DL + ' .nx-sum>span:first-child b' + SB + '{font-size:26px!important;line-height:1.1;font-weight:800}' + DL + ' .nova-ic-check.nx-eq' + SB + '{display:none!important}';
  CSS += DL + ' .nova-ic-foot .btn' + SB + '{min-height:48px!important;min-width:150px!important;font-weight:600!important;box-shadow:none!important;order:2;flex:0 0 auto!important}' + DL + ' .nova-ic-foot [data-ic-act="print"]' + SB + '{background:#fff!important;border:1.5px solid #8d99a6!important;color:#1d1d1f!important}' + DL + ' .nova-ic-foot [data-ic-act="close"]' + SB + '{background:#eef0f3!important;border:1.5px solid transparent!important;color:#2f3a46!important;order:1}' + DL + ' .nova-ic-lot-btn' + SB + '{min-height:44px!important;min-width:96px!important}';
  CSS += DL + ' .nx-ctl input[type=checkbox]' + SB + '{width:44px!important;height:44px!important;margin:-6px -8px!important;border:0!important;border-radius:0!important;background:url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 44 44\'%3E%3Crect x=\'9\' y=\'9\' width=\'26\' height=\'26\' rx=\'6\' fill=\'white\' stroke=\'%236b7785\' stroke-width=\'2.4\'/%3E%3C/svg%3E") center/44px no-repeat!important}';
  CSS += DL + ' .nx-ctl input[type=checkbox]:checked' + SB + '{background:url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' viewBox=\'0 0 44 44\'%3E%3Crect x=\'9\' y=\'9\' width=\'26\' height=\'26\' rx=\'6\' fill=\'%2315803d\' stroke=\'%2315803d\' stroke-width=\'2.4\'/%3E%3Cpath d=\'M15 22.5l5 5L29.5 17\' fill=\'none\' stroke=\'white\' stroke-width=\'3.2\' stroke-linecap=\'round\' stroke-linejoin=\'round\'/%3E%3C/svg%3E") center/44px no-repeat!important}';
  /* 5: the menu is as wide as its longest item, same right edge as its button, quiet second group */
  CSS += R + ' .inv-mg .inv-links' + S11 + '{min-width:var(--nx-mw,136px)!important;padding:4px!important}' + R + ' .inv-mg .nx-mg-h' + S11 + '{margin:6px 4px 0!important;padding:8px 8px 2px!important;font:600 13.5px/1.2 Cairo,sans-serif!important;color:#566270!important}' + R + ' .inv-mg .inv-links>:not(.nx-mg-h)' + S11 + '{color:#1d1d1f!important;font-weight:600!important;font-size:15px!important}';
  /* ================= R55 ================= */
  CSS += V + ' #novaRows td.pc-stock .nova-stock-ok' + S11 + '{background:transparent!important;color:#1d1d1f!important;padding-inline:0!important}' + V + ' #novaRows td.pc-stock .nova-stock-ok .nova-stock-n' + S11 + '{color:#1d1d1f!important;text-decoration:none!important}' + V + ' #novaRows>tr:hover>td' + S11 + '{background:#f3f5f7!important}';
  CSS += V + ' .nx-dup-badge' + S11 + '{background:#fff!important;border-color:#b2bcc7!important;color:#2f3a46!important;font-weight:600!important}' + V + ' .nx-dup-badge b' + S11 + '{background:#b45309!important;color:#fff!important}' + V + ' .nx-dup-badge>span' + S11 + '{color:#566270!important}';
  CSS += R + ' #nxAp>span' + S11 + '{gap:6px}';
  CSS += DL + ' .nova-ic-body' + SB + '{padding-bottom:10px!important}' + DL + ' details.nx-led' + SB + '{margin-bottom:0!important}' + DL + ' .nova-ic-body>.nx-top' + SB + '{padding-bottom:0!important}';
  CSS += DL + ' .nx-sum>.nx-ctl' + SB + '{border:1.5px solid #8d99a6!important;border-radius:10px!important;background:#fff!important;padding:0 14px!important;min-height:48px!important;cursor:pointer}';
  /* ================= R56 ================= */
  var S13 = S11 + ':not(#nx11):not(#nx12)', SD = SB + ':not(#nx10):not(#nx11)';
  /* 1: the two status lines never wrap a word alone, never pass the table edge, keep a clear gap from «قفل» and from the table header */
  CSS += R + S13 + '{margin:3px auto 5px!important}';
  CSS += R + ' #nxStockKnown' + S13 + ',' + R + ' #nxQRes' + S13 + '{margin-inline-start:8px!important;font:500 13.5px/1.2 Cairo,sans-serif!important;white-space:normal;min-width:134px!important;padding-bottom:5px!important;box-sizing:border-box}';
  CSS += R + ' #nxStockKnown>.nx-k' + S13 + '{display:flex!important;flex-direction:row;flex-wrap:nowrap;align-items:center;font:500 13.5px/1.2 Cairo,sans-serif!important}';
  CSS += R + ' .nx-ks' + S13 + ',' + R + ' #nxQRes>span' + S13 + '{display:block;white-space:nowrap!important}' + R + ' #nxStockKnown .nx-ks' + S13 + '{display:inline-block}';
  CSS += R + ' .nx-ks b' + S13 + ',' + R + ' #nxQRes b' + S13 + '{margin-inline:5px;font-weight:800;color:#1d1d1f;font-size:14px}';
  CSS += R + ' .nx-kd' + S13 + '{margin-inline:10px;color:#4f5b68;font-style:normal}';
  CSS += R + ' #nxStockKnown.nx-k2>.nx-k' + S13 + '{flex-direction:column;align-items:flex-start}' + R + ' #nxStockKnown.nx-k2 .nx-kd' + S13 + '{display:none}';
  CSS += R + ' .nx-ap b' + S13 + '{display:block;flex:0 1 auto;min-width:0;max-width:7.5em;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}' + R + ' .nx-ap' + S13 + '{flex:0 1 auto!important;min-width:0!important}' + R + ' #nxAp>span' + S13 + '{min-width:0;flex:0 1 auto;white-space:nowrap}';
  CSS += R + ' #nxAp>span' + S13 + '{min-height:44px!important;box-sizing:border-box}' + R + ' .nx-ap button' + S13 + '{min-width:60px!important;min-height:44px!important;height:44px!important}';
  /* 3 + 4 + 5: the pack column says its value in every row; header text and cell text end on the same line; the zero badge is as wide as its number; the expiry word has a fixed slot */
  CSS += V + ' #novaRows td.pc-pack[data-nx-p="d"]' + S13 + '{font-size:14px!important;color:#566270!important}' + V + ' .nova-prod-panel thead th:nth-child(4)' + S13 + '::after{content:none!important}';
  CSS += V + ' #novaRows td:not(.pc-name)' + S13 + '{text-align:right!important}';
  CSS += V + ' .nova-prod-panel thead th:not(:first-child)' + S13 + '{padding-inline-start:16px!important;padding-inline-end:8px!important}' + V + ' .nova-prod-panel .nova-sort-btn' + S13 + '{padding-inline:0!important}';
  CSS += V + ' #novaRows td.pc-stock .nova-stock-out' + S13 + '{min-width:0!important;padding:0 6px!important;margin-inline:-6px!important;border-radius:8px!important}';
  CSS += V + ' #novaRows td.pc-exp:is([data-exp-state=d30],[data-exp-state=d90],[data-exp-state=expired]) .nova-exp-badge' + S13 + '{display:inline-block!important;margin-inline-start:7px!important;text-align:start;white-space:nowrap}';
  /* 5: zero filters read as plainly switched off (solid grey, no dashed border); sort arrows are the same size and strength on every sortable column */
  CSS += V + ' #novaStockChips .nova-stock-chip[data-nx-zero="1"]' + S13 + '{background:#e9edf1!important;border:1px solid #c3cbd4!important;color:#4b5662!important;cursor:not-allowed!important;font-weight:500!important}' + V + ' #novaStockChips .nova-stock-chip[data-nx-zero="1"] b' + S13 + '{color:#4b5662!important;font-weight:600!important}';
  CSS += V + ' .nova-prod-panel .nova-sort-ico' + S13 + '{width:18px!important;height:18px!important;color:#2f3a46!important;opacity:1!important}' + V + ' .nova-prod-panel thead th:not(:has(.nova-sort-btn))' + S13 + '{cursor:default}';
  CSS += HD + ' #nxPD' + S13 + '{margin-inline:8px}';
  /* 6: names — the last two words are tied by a no-wrap span; the English line is 14.5px and darker */
  CSS += V + ' #novaRows .nx-tie' + S13 + '{white-space:nowrap}';
  CSS += V + ' #novaRows .nova-product-en-name' + S13 + '{font-size:14.5px!important;color:#26313c!important}';
  /* 7: calmer duplicates badge, menu rows with their arrow at the far end and a readable group title, one calm line under a short result list, a quiet update bar */
  CSS += V + ' .nx-dup-badge b' + S13 + '{box-sizing:border-box;background:#fdf0d5!important;color:#7a4306!important;border:1px solid #e3b86a}';
  CSS += R + ' .inv-mg .nx-mgc' + S13 + '{flex:none;display:block;width:14px;height:14px;margin-inline-start:auto;fill:none;stroke:#8d99a6;stroke-width:2.4;stroke-linecap:round;stroke-linejoin:round}' + R + ' .inv-mg .nx-mgl' + S13 + '{flex:0 1 auto}';
  CSS += R + ' .inv-mg .nx-mg-h' + S13 + '{font:700 14px/1.2 Cairo,sans-serif!important;color:#3a4550!important}';
  CSS += V + '>#nxEnd' + S13 + '{order:4;display:flex;flex-direction:column;align-items:center;gap:4px;padding:32px 14px 0!important;text-align:center;color:#566270;font:500 15px/1.6 Cairo,sans-serif}' + V + '>#nxEnd>span:first-child' + S13 + '{color:#2f3a46;font-weight:600}';
  /* 2: the item window is as tall as its content (grows downward from the same top edge); the movement book is a compact line until it is opened; barcode / price are plain text */
  var DX = 'html body .nova-ic-dialog.nova-ic-dialog';
  CSS += DL + ' .nx-sum' + SD + '{gap:8px 16px!important}' + DL + ' .nx-sum>.nx-ctl' + SD + '{padding:0 10px!important}';
  CSS += DX + SD + '{height:auto!important;max-height:89vh!important}' + DL + ' .nova-ic-body' + SD + '{justify-content:flex-start!important}';
  CSS += DL + ' details.nx-led:not([open])' + SD + '{width:fit-content!important;align-self:flex-start!important;padding-inline:14px 16px}' + DL + ' details.nx-led>summary' + SD + '{gap:10px}' + DL + ' details.nx-led>summary::after' + SD + '{margin-inline-start:0!important}';
  CSS += DL + ' .nova-ic-meta strong' + SD + '{color:#1d1d1f!important;font-weight:700}' + DL + ' .nx-stok' + SD + '{color:#566270;font-weight:500}';
  /* ===== R57 (Nova, fast cashier) ===== */
  var S15 = SB + ':not(#nx12):not(#nx13):not(#nx14):not(#nx15)';
  /* floating banner (saved / undo / error / draft note): sits above the window, never inside it, so nothing moves or hides; the source banner in the window body is hidden */
  CSS += DL + ' .nova-ic-body>.nova-ic-banner' + S15 + '{display:none!important}';
  CSS += '.nx-bnr{position:fixed;z-index:9;box-sizing:border-box;display:flex;align-items:center;gap:12px;padding:3px 12px;border:1px solid;border-radius:12px;box-shadow:0 8px 24px rgba(16,24,40,.18);font:600 14.5px/1.35 Cairo,sans-serif;min-height:50px}.nx-bnr-t{flex:1 1 auto;min-width:0}.nx-bnr-ok{background:#ecf8f0;border-color:#7fc597;color:#14532d}.nx-bnr-err{background:#fdecec;border-color:#e39a9a;color:#7a1f1f}.nx-bnr-info{background:#f3f6f9;border-color:#b2bcc7;color:#2f3a46}';
  CSS += '.nx-bnr-u{flex:0 1 auto;display:inline-flex;align-items:center;gap:6px;min-height:44px;min-width:0;max-width:62%;padding:0 14px;border:1.5px solid currentColor;border-radius:10px;background:#fff;color:inherit;font:700 14px Cairo,sans-serif;cursor:pointer}.nx-bnr-u span,.nx-undo2 .nx-u2t{min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}';
  /* the primary action is at the start (right) of the bottom bar in every state: «عدّل الكمية» (plain), «حفظ» (forms); secondary / close at the far left */
  CSS += DL + ' .nova-ic-foot' + S15 + '{flex-wrap:nowrap!important;gap:10px!important;padding:12px 18px!important;justify-content:space-between!important}' + DL + ' .nova-ic-foot .nova-ic-actions' + S15 + '{flex-wrap:nowrap!important;gap:10px!important;min-width:0;flex:1 1 auto}';
  CSS += DL + ' .nova-ic-foot .nx-padj' + S15 + '{display:inline-flex!important;align-items:center;justify-content:center;order:0!important;min-width:180px!important;background:#15803d!important;border:1.5px solid #15803d!important;color:#fff!important;font-weight:700!important}';
  CSS += DL + ' .nova-ic-foot .nx-padj[hidden]' + S15 + '{display:none!important}';
  CSS += DL + ' .nova-ic-foot .nx-undo2' + S15 + '{display:inline-flex!important;align-items:center;gap:6px;flex:0 1 auto!important;min-width:0!important;max-width:440px;order:3!important;background:#fff!important;border:1.5px solid #8d99a6!important;color:#1d1d1f!important}';
  CSS += DL + ' .nova-ic-foot [data-ic-act="print"]' + S15 + '{order:1!important;min-width:130px!important}' + DL + ' .nova-ic-foot [data-ic-act="close"]' + S15 + '{min-width:120px!important}';
  CSS += 'html body .nova-ic-dialog>.nx-fbar' + S15 + '{padding:12px 18px!important;gap:10px!important}html body .nova-ic-dialog>.nx-fbar .btn' + S15 + '{flex:0 0 auto!important;min-width:120px!important;min-height:48px!important;font-size:15px!important;font-weight:600!important}html body .nova-ic-dialog>.nx-fbar .btn[type=submit]' + S15 + '{min-width:180px!important;font-weight:700!important}html body .nova-ic-dialog>.nx-fbar .btn:not([type=submit])' + S15 + '{margin-inline-start:auto!important}';
  CSS += DL + ' .nova-ic-body>.nx-top>.nx-acts' + S15 + '{width:auto!important;flex:0 0 auto!important}' + DL + ' .nx-top>.nx-acts .btn' + S15 + '{flex:0 0 auto!important;min-width:190px!important}';
  /* row B stays one line at 1920 (1200px column) even with the chip widths reserved for «غير معروف» and a full approver name */
  CSS += R + S15 + '{gap:0 8px!important}' + R + ' #novaStockChips' + S15 + '{gap:4px!important}' + R + ' .nx-mg-btn' + S15 + '{min-width:116px!important;padding:0 8px!important}' + R + ' .inv-acts>.nova-inventory-action' + S15 + '{min-width:100px!important;padding:0 8px!important}' + R + ' .nx-ap b' + S15 + '{max-width:9em!important}' + R + ' #nxAp>span' + S15 + '{padding:0 8px!important;gap:4px!important}' + R + ' .nx-ap button' + S15 + '{min-width:56px!important}' + R + ' .nx-ap' + S15 + '{flex:0 1 auto!important}';
  /* R69 (Nova): the chevron never sits on the name — the button is as wide as its own content (name + chevron + padding) at every width */
  CSS += R + ' .nx-mg-btn.nx-mg-btn.nx-mg-btn{min-width:max-content!important;width:max-content!important;gap:10px!important}' + R + ' .nx-mg-btn .nx-mg-t{flex:none!important;overflow:visible!important}' + R + ' .nx-mg-btn .nx-mg-ar{margin-inline:0!important}';
  /* the row picked with the arrow keys in the search box */
  CSS += V + ' #novaRows tr.nx-rsel' + S15 + '{outline:2px solid #1f6fb2!important;outline-offset:-2px;background:#eaf2fb!important}' + V + ' #novaRows tr.nx-rsel>td' + S15 + '{background:#eaf2fb!important}';
  /* the management menu is ONE strip over the filter row (it covers no table row and moves nothing) */
  CSS += R + '.nx-mg-open .inv-mg' + S15 + '{top:var(--nx-mt,0px)!important;left:0!important;right:0!important;width:auto!important;max-width:none!important;height:var(--nx-mh,48px)!important}';
  CSS += R + ' .inv-mg .inv-links' + S15 + '{flex-direction:row!important;align-items:center!important;gap:2px!important;width:100%!important;min-width:0!important;max-width:none!important;height:100%!important;padding:0 6px!important;overflow:hidden;box-sizing:border-box}';
  CSS += R + ' .inv-mg .inv-link,' + R + ' .inv-mg .nova-inventory-action,' + R + ' .inv-mg .nx-mg-dup' + S15 + '{flex:1 1 auto!important;width:auto!important;min-width:0!important;justify-content:center!important;padding:0 10px!important;height:44px!important;min-height:44px!important;font-size:14.5px!important}';
  CSS += R + ' .inv-mg .nx-mgc' + S15 + '{display:none!important}' + R + ' .inv-mg .nx-mg-h' + S15 + '{flex:none!important;margin:0 6px!important;padding:0 10px!important;border-top:0!important;border-inline-start:1px solid #d3dae1!important;white-space:nowrap}';
  /* ===== R58 (Nova, fast cashier) ===== */
  /* 1: nothing but the window lives in the flow of the backdrop; every note is out of flow; the quiet note sits over the top bar */
  CSS += 'html body .nova-ic-backdrop>:not(.nova-ic-dialog)' + S15 + '{position:fixed!important}';
  CSS += '.nx-qn{position:fixed;bottom:18px;left:50%;transform:translateX(-50%);width:max-content;max-width:min(920px,calc(100vw - 300px));min-height:36px;z-index:9990;box-sizing:border-box;display:flex;align-items:center;justify-content:center;padding:4px 16px;border:1px solid #7fc597;border-radius:12px;background:#ecf8f0;color:#14532d;font:600 14.5px/1.2 Cairo,sans-serif;box-shadow:0 6px 18px rgba(16,24,40,.16);pointer-events:none;white-space:normal;text-align:center}.nx-qn[hidden]{display:none}';
  /* R65: the strip wraps (never clips) when its items are wider than the screen */
  CSS += R + '.nx-mg-open .inv-mg.nx-mg-wrap' + S15 + '{height:auto!important;min-height:var(--nx-mh,44px)}' + R + ' .inv-mg.nx-mg-wrap .inv-links' + S15 + '{flex-wrap:wrap!important;height:auto!important;overflow:visible!important;justify-content:flex-start!important;padding:4px 8px!important;row-gap:2px!important;background:#fff!important;box-shadow:0 8px 20px rgba(16,24,40,.14)!important}';
  /* 2: the management strip keeps every name whole: items take their natural width (no shrinking to icons) */
  CSS += R + ' .inv-mg .inv-link' + S15 + ',' + R + ' .inv-mg .nova-inventory-action' + S15 + ',' + R + ' .inv-mg .nx-mg-dup' + S15 + '{flex:0 0 auto!important;width:auto!important;justify-content:center!important;min-width:max-content!important;padding:0 8px!important;gap:6px!important;height:44px!important;min-height:44px!important;font-size:14.5px!important;white-space:nowrap!important}';
  CSS += R + ' .inv-mg .nx-mgl' + S15 + '{overflow:visible!important;white-space:nowrap!important;min-width:max-content!important;max-width:none!important;text-overflow:clip!important}';
  CSS += R + ' .inv-mg .inv-links' + S15 + '{justify-content:space-between!important;gap:4px!important;padding:0 8px!important}' + R + ' .inv-mg .nx-mg-h' + S15 + '{flex:0 0 auto!important;margin:0 4px!important;padding:0 8px!important;font-size:13.5px!important}';
  /* 4: the filter row (chips, approver, «قفل», «أضِف صنف») stays under the search bar; the table header sticks right under it */
  CSS += R + S15 + '{position:sticky!important;top:var(--nx-rt,47px)!important;z-index:11;background:#f5f5f7!important;box-shadow:0 -4px 0 0 #f5f5f7,0 7px 0 0 #f5f5f7!important}';
  /* ===== R59 (Nova) ===== */
  /* 1: the strip lives over the title/search row (never over the filter row or table rows); above the sticky header while open */
  CSS += R + '.nx-mg-open' + S15 + '{z-index:60!important}';
  /* 2: ONE window height in every state and for every item: the primary button never moves; the body scrolls inside when a long item needs more room */
  CSS += DX + SD + '{height:min(600px,calc(100vh - 7vh - 20px))!important;max-height:89vh!important}' + DL + ' .nova-ic-body' + SD + '{flex:1 1 0!important;min-height:0!important;overflow:auto!important}';
  /* R60 2: the undo slot has ONE width (real undo or invisible placeholder) in the footer */
  CSS += DL + ' .nova-ic-foot .nx-undo2' + S15 + '{flex:0 0 360px!important;width:360px!important;min-width:360px!important;max-width:360px!important}' + DL + ' .nova-ic-foot .nx-undo2.nx-ph' + S15 + '{visibility:hidden!important}';
  CSS += 'html body .nova-ic-dialog:has(.nova-ic-banner .nx-bn-undo) .nx-undo2' + S15 + '{display:inline-flex!important;visibility:hidden!important}';
  /* R60 3: chip = count line + a plain-text caption line (unknown count / «في البحث»); a zero over unknown items reads «؟» */
  CSS += R + ' #novaStockChips .nova-stock-chip' + S15 + '{position:relative!important;padding-bottom:14px!important}' + R + ' #novaStockChips .nova-stock-chip[data-nx-cap]' + S15 + '::after{content:attr(data-nx-cap);position:absolute;left:0;right:0;bottom:3px;text-align:center;font:500 12px/1.2 Cairo,sans-serif;color:#4b5662;white-space:nowrap;pointer-events:none}';
  CSS += R + ' #novaStockChips .nova-stock-chip b[data-nx-qm="1"]' + S15 + '{font-size:0!important}' + R + ' #novaStockChips .nova-stock-chip b[data-nx-qm="1"]' + S15 + '::before{content:"\u061f";font-size:15px;font-weight:800;color:#1d1d1f}';
  CSS += '#nxBuild{position:fixed;left:10px;bottom:6px;z-index:5;font:500 11px/1 Cairo,sans-serif;color:#8a94a0;pointer-events:none;user-select:none;direction:ltr}';
  /* R61 (Nova): explicit unknown state, approver name never clipped, build name readable, disabled «0» chip readable */
  CSS += V + ' .nx-ec>span.nx-es' + NY + S15 + '{font:500 14px/1.5 Cairo,sans-serif!important;color:#4b5662!important}' + V + ' .nx-ec>span b' + S15 + '{font-weight:800}';
  CSS += R + ' .nx-ap b' + S15 + '{max-width:none!important;overflow:visible!important;text-overflow:clip!important;flex:none!important}' + R + ' #nxAp>span' + S15 + '{flex:none!important}' + R + ' .nx-ap' + S15 + '{flex:none!important}' + R + ' #nxApLock' + S15 + '{flex:none!important}';
  var SX = S15 + ':not(#nx20):not(#nx21):not(#nx22):not(#nx23):not(#nx24):not(#nx25)'; /* R69: with the optional columns on, a long expiry text wraps inside its cell and the heading wraps (never clipped) */
  CSS += '@media(max-width:1500px){' + R + SX + '{flex-wrap:wrap!important;row-gap:6px!important}' + R + ' #nxStockKnown' + SX + ',' + R + ' #nxQRes' + SX + '{flex:1 1 100%!important;order:99!important;min-height:0!important;margin:0!important;padding:0!important}}'; /* R69: when the rail row does not fit (1366: filters + approval pill), the result / known line drops to its own line instead of being pushed off the screen */
  CSS += 'html.nx-xcols ' + V.replace(/^html /, '') + ' #novaRows td.pc-exp' + SX + ',html.nx-xcols ' + V.replace(/^html /, '') + ' #novaRows td.pc-exp *' + SX + '{white-space:normal!important;overflow-wrap:anywhere}html.nx-xcols ' + V.replace(/^html /, '') + ' .nova-prod-panel thead th .nova-sort-btn' + SX + '{white-space:normal!important;line-height:1.15!important}'; CSS += 'html.nx-xcols ' + V.replace(/^html /, '') + ' #novaRows td.pc-pack .nx-pl' + SX + ',html.nx-xcols ' + V.replace(/^html /, '') + ' #novaRows td.pc-stock .nova-stock' + SX + ',html.nx-xcols ' + V.replace(/^html /, '') + ' #novaRows td.pc-stock .nova-stock *' + SX + '{white-space:normal!important;overflow-wrap:anywhere;line-height:1.25!important}html.nx-xcols ' + V.replace(/^html /, '') + ' #novaRows td.pc-name .nova-product-full-name' + SX + ',html.nx-xcols ' + V.replace(/^html /, '') + ' #novaRows td.pc-name .nova-product-en-name' + SX + '{overflow-wrap:anywhere!important;word-break:break-word}html.nx-xcols ' + V.replace(/^html /, '') + ' #novaRows td.pc-price' + SX + '{padding-inline:4px!important;white-space:nowrap!important}'; /* R70: at 1366 with every optional column on, the pack lines and «19 علبة + 1 شريط» wrap inside their cell instead of running out of it */
  CSS += '#nxBuild' + S15 + '{left:18px!important;bottom:14px!important;font:700 13.5px/1.3 Cairo,sans-serif!important;color:#27323d!important;background:rgba(255,255,255,.92)!important;padding:2px 8px!important;border-radius:8px!important;box-shadow:0 0 0 1px rgba(16,24,40,.08)!important}';
  CSS += 'html body #nxBuild:not(#nb0#nb1#nb2#nb3#nb4#nb5){font:700 14px/1.3 Cairo,sans-serif!important;color:#27323d!important}'; /* R111: the build stamp is never the small pale 11px line, whichever page/theme rule runs first */
  CSS += 'html:has(#nxScopeChip) #nxBuild' + S15 + '{bottom:96px!important}/* R120 (Nova 6): 32px clear of the approval chip *//* R122: on the customers and accounts pages the list reaches down to just above the chip, so the stamp sits at the bottom centre, beside the chip and under every list */html:has(#nxScopeChip) body[data-active-page="customers"] #nxBuild' + S15 + '{left:50%!important;transform:translateX(-50%)!important;bottom:14px!important}html:has(#nxScopeChip) body[data-active-page="reports"] #nxBuild' + S15 + '{left:50%!important;transform:translateX(-50%)!important;bottom:14px!important}'; CSS += 'html.nx-chip-pur:has(#nxScopeChip) #nxBuild' + S15 + '{left:auto!important;right:18px!important;bottom:14px!important;z-index:9100!important}'; /* R77 (Nova #2): the stamp never sits on the approval chip / band in the bottom-left corner */
  CSS += R + ' #novaStockChips .nova-stock-chip[data-nx-zero="1"]' + S15 + '{background:#e4e9ee!important;border:1px solid #9aa6b2!important;color:#1f2933!important;opacity:1!important}' + R + ' #novaStockChips .nova-stock-chip[data-nx-zero="1"] b' + S15 + '{color:#1f2933!important;opacity:1!important}' + R + ' #novaStockChips .nova-stock-chip[data-nx-zero="1"][data-nx-cap]' + S15 + '::after{color:#2f3a46!important;font-weight:600!important}';
  /* R62 (Nova): in the empty state «اعرض الكل» is the prominent main action, «ابدأ جرد» the calmer secondary — same row height, nothing else moves */
  CSS += V + ' .nx-ec button.nx-pri' + NX + S15 + '{min-width:170px;font:800 16px Cairo,sans-serif!important;box-shadow:0 2px 6px rgba(21,128,61,.28)}' + V + ' .nx-ec button.nx-sec' + NX + S15 + '{background:transparent!important;border:1px solid #dde2e8!important;color:#5d6875!important;font:600 14px Cairo,sans-serif!important;box-shadow:none!important}';
  /* R63: the approval pill names the scope and the time left (fixed-width digits, nothing moves while it counts down) */
  CSS += R + ' #nxAp>span' + S15 + '{flex-direction:column!important;align-items:flex-start!important;justify-content:center!important;gap:0!important;padding:0 10px!important;line-height:1.25!important}' + R + ' #nxAp .nx-l1' + S15 + '{display:inline-flex;gap:4px;font-size:14.5px}' + R + ' #nxAp .nx-l2' + S15 + '{display:block;font-size:12.5px!important;font-weight:600;color:#4b5662;white-space:nowrap}' + R + ' #nxAp i' + S15 + '{font-style:normal;color:#8a4b00;font-weight:700}' + R + ' #nxAp u' + S15 + '{text-decoration:none;font-weight:700}' + R + ' #nxAp em' + S15 + '{font-style:normal;font-weight:700;font-variant-numeric:tabular-nums;min-width:2.9em;text-align:center;direction:ltr;display:inline-block}';
  CSS += '.nova-ic-dialog .nx-sum .nx-ns' + NY + '{padding:2px 10px!important;border-radius:999px;background:#fde2e2;color:#8f1d1d;font:700 14px/1.4 Cairo,sans-serif}';
  var cssEl = null;
  function css() { if (cssEl && cssEl.isConnected) return; cssEl = d.createElement('style'); cssEl.id = 'nx608css'; cssEl.textContent = CSS; d.head.appendChild(cssEl); }

  /* ---------- the stock page ---------- */
  function invOn() { var v = $('novaPageView'); return !!(v && v.classList.contains('nova-inv2') && d.body && d.body.dataset.activePage === 'products' && v.querySelector('.inv-rail')); }
  function dupCount() { /* R78 (Nova #5): ONE source for every «possible duplicates» number (the stock tools' groups, the same list the review window shows); before it loads the last number it produced is shown, never the older panel's own count (that one said 16 where the review list had 2) */ if (w.novaStockTools && w.novaStockTools.dupGroups) { try { return w.novaStockTools.dupGroups().length; } catch (e) { /* kept */ } } var c = J('nx-dupn2', null); return c && c.n ? c.n : 0; }
  function openDup() {
    if (w.novaStockTools && w.novaStockTools.dupsDlg) { w.novaStockTools.dupsDlg(); return; }
    var src = $('novaDupes'), dd = null; if (!src) { /* R65 (Nova): the review never depends on the list block being drawn (search active, list rebuilding): it reads the catalog itself */ var ps = (w.NOVA_DEMO && w.NOVA_DEMO.products) || []; dd = w.novaDuplicates ? w.novaDuplicates(ps) : []; if (!dd.length) return; }
    var m = $('nxDupModal'); if (!m) { m = d.createElement('div'); m.id = 'nxDupModal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); m.setAttribute('aria-label', T('مكرر محتمل', 'Possible duplicates')); d.body.appendChild(m); }
    var gs = dd ? dd.slice(0, 50).map(function (g) {
      var rows = g.items.map(function (p) { var bc = String(p.barcode == null ? '' : p.barcode).trim(), nm = String(p.name || ''); return '<div class="nx-di"><div class="nx-dn"><b>' + E(nm) + '</b><small dir="ltr">' + E(bc || T('بدون باركود', 'no barcode')) + ' · ' + (Math.round((Number(p.price) || 0) * 100) / 100).toFixed(2) + ' ' + E(T('ج.م', 'EGP')) + '</small></div><button type="button" class="nx-do" data-nx-open="' + E(bc) + '" data-nx-name="' + E(nm) + '">' + T('افتح الصنف', 'Open item') + '</button></div>'; }).join('');
      return '<div class="nx-dg"><div class="nx-dh">' + E(g.reason === 'barcode' ? T('نفس الباركود ', 'Same barcode ') + g.key : T('نفس الاسم والعبوة', 'Same name and pack')) + '</div>' + rows + '</div>';
    }).join('') : [].slice.call(src.querySelectorAll('[data-dupe-group]')).map(function (g) {
      var hd = g.querySelector('small'), rows = [].slice.call(g.children).filter(function (c) { return c.tagName === 'DIV'; }).map(function (it) {
        var sp = it.querySelector('span[dir=ltr]'), bc = sp ? sp.textContent.trim() : '', tx = it.textContent.split(' — '), nm = tx[0].trim(), pr = tx.length > 2 ? tx[tx.length - 1].trim() : '';
        return '<div class="nx-di"><div class="nx-dn"><b>' + E(nm) + '</b><small dir="ltr">' + E(bc || T('بدون باركود', 'no barcode')) + (pr ? ' · ' + E(pr) : '') + '</small></div><button type="button" class="nx-do" data-nx-open="' + E(bc) + '" data-nx-name="' + E(nm) + '">' + T('افتح الصنف', 'Open item') + '</button></div>';
      }).join('');
      return '<div class="nx-dg"><div class="nx-dh">' + E(hd ? hd.textContent.trim() : '') + '</div>' + rows + '</div>';
    }).join('');
    m.innerHTML = '<div class="nx-dm"><h2>' + T('مكرر محتمل', 'Possible duplicates') + ' (' + (dd ? dd.length : dupCount()) + ')</h2><p>' + T('للمراجعة فقط: الدمج مش متاح لأنه بيغيّر حركة المخزون وسجل المبيعات ومفيش تراجع آمن عنه على الجهاز. افتح الصنف المكرر وأرشفه باعتماد وسبب (بيرجع من «مؤرشف»).', 'Review only: merging is not available because it rewrites stock movement and sales history and cannot be safely undone on this device. Open the duplicate and archive it with an approval and a reason (it comes back from «Archived»).') + '</p>' + gs + '<button type="button" class="nx-dx">' + T('رجوع', 'Back') + '</button></div>';
    m.hidden = false; var x = m.querySelector('.nx-dx'); if (x) x.focus();
  }
  function openByName(nm) {
    try {
      var res = w.novaSearch && w.novaSearch.search ? w.novaSearch.search(nm, 20) : []; if (!Array.isArray(res)) res = [];
      var p = res.filter(function (x) { return String(x.name || x.namear || '').trim() === nm; })[0] || res[0];
      if (p) { var k = String(p.barcode || p.code || ''); if (!k && w.novaStock && w.novaStock.keyOf) k = String(w.novaStock.keyOf(p) || ''); if (k && w.novaItemCard && w.novaItemCard.open(k)) return true; }
    } catch (e) {}
    return false;
  }
  function closeDup() { var m = $('nxDupModal'); if (m) m.hidden = true; }
  /* the menu floats under its button (it never pushes the table); the last button of each group stretches so no cell is left empty */
  /* R51: every menu item is ONE line: a small icon, then its name (nothing overlaps; the old arrow glyph is gone) */
  var MGI = { novaStockCount: '<rect x="6" y="4" width="12" height="17" rx="2"/><path d="M9 4h6v3H9zM9 14l2 2 4-4"/>', novaItemLimits: '<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>', 'novaInternalBarcodes+novaAltBarcodesCard': '<path d="M4 5v14M7 5v14M11 5v14M14 5v14M18 5v14M20 5v14"/>', novaInventoryLabels: '<path d="M3 12V4h8l9 9-8 8-9-9z"/><circle cx="7.5" cy="8.5" r="1"/>', novaControlledRegister: '<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6l8-3z"/>', novaImportProductsBtn: '<path d="M12 4v11M7 11l5 5 5-5M5 20h14"/>', novaInventoryPurchase: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2V3zM9 8h6M9 12h6"/>' };
  function mgIcons() {
    [].slice.call(d.querySelectorAll('.inv-rail .inv-links>:not(.nx-mg-h):not([data-nx-i])')).forEach(function (el) {
      var key = el.getAttribute('data-inv-tool') || el.id; if (el.id === 'nxMgDup') { el.setAttribute('data-nx-i', '1'); return; }
      var ic = MGI[key]; if (!ic) { el.setAttribute('data-nx-i', '1'); return; }
      el.setAttribute('data-nx-i', '1'); [].slice.call(el.querySelectorAll('svg')).forEach(function (n) { n.remove(); });
      var lab = el.textContent.trim(), sv = '<svg class="nx-mgi" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">' + ic + '</svg>';
      el.innerHTML = sv + '<span class="nx-mgl">' + E(lab) + '</span><svg class="nx-mgc" viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6"/></svg>';
    });
    var dp = $('nxMgDup'); if (dp && !dp.querySelector('.nx-mgl')) { /* keeps its own warning icon */ }
  }
  function layMenu() { mgIcons(); }
  /* R51: the menu opens in its own row inside the rail (the table moves down while it is open) — it never covers the table header or rows */
  /* R52: the open menu FLOATS under its button (absolute inside the rail): the table never moves; its right edge lines up with the button */
  function placeMenu() {
    layMenu(); var rail = d.querySelector('.inv-rail'), b = $('nxMgBtn'), mg = $('novaInvMg'); if (!rail || !b || !mg || !rail.classList.contains('nx-mg-open')) return;
    var rr = rail.getBoundingClientRect(), br = b.getBoundingClientRect();
    var hd = d.querySelector('#novaRows') && d.querySelector('#novaRows').closest('table'), th = hd && hd.tHead, hr = th ? th.getBoundingClientRect() : null; /* R60 (Nova): the strip sits over the sort-header row only — search, «مكرر محتمل», «استلام طلبية», chips, approver and the first row stay free */
    var sp0 = $('nxMgPush'), spH = sp0 ? sp0.offsetHeight : 0; if (hr) hr = { top: hr.top - spH, height: hr.height };
    mg.style.setProperty('--nx-mt', Math.round(hr ? hr.top - rr.top : rr.height + 4) + 'px'); mg.style.setProperty('--nx-mh', (hr ? Math.min(Math.round(hr.height), 44) : 48) + 'px'); mg.style.setProperty('--nx-mr', Math.max(0, Math.round(rr.right - br.right)) + 'px'); mg.style.setProperty('--nx-mw', Math.round(br.width) + 'px');
    /* R65 (Nova): every item stays whole AND inside the screen: when the single row is wider than the screen the strip wraps to a second row (never clipped) */
    var ul = mg.querySelector('.inv-links'); if (ul) { mg.classList.remove('nx-mg-wrap'); if (ul.scrollWidth > ul.clientWidth + 1) mg.classList.add('nx-mg-wrap'); }
    /* R68 (Nova): the open menu PUSHES the table down by its own height — it never covers the header, the first rows or a single result */
    var tw = d.querySelector('.nova-tbl-scroll'), mh = Math.round(mg.getBoundingClientRect().height); if (tw && tw.parentNode && mh > 0) { var sp = $('nxMgPush'); if (!sp) { sp = d.createElement('div'); sp.id = 'nxMgPush'; sp.setAttribute('aria-hidden', 'true'); sp.style.cssText = 'flex:none;width:100%;pointer-events:none'; tw.parentNode.insertBefore(sp, tw); } var want = (hr ? Math.max(0, Math.round(mg.getBoundingClientRect().bottom - (hr.top))) : mh) + 6 - 0; if (Math.abs(sp.offsetHeight - want) > 1) sp.style.height = want + 'px'; }
  }
  function menuOpen(on) { var rail = d.querySelector('.inv-rail'); if (!rail) return; var was = rail.classList.contains('nx-mg-open'), ae = d.activeElement, inside = !!(ae && ae.closest && ae.closest('.inv-rail .inv-mg')); rail.classList.toggle('nx-mg-open', !!on); if (!on) { var sp1 = $('nxMgPush'); if (sp1) sp1.remove(); } var b = $('nxMgBtn'); if (b) b.setAttribute('aria-expanded', on ? 'true' : 'false'); if (on) placeMenu(); else if (was && b && (inside || (ae && ae.id === 'nxMgBtn') || ae === d.body) && b.getClientRects().length) { try { b.focus({ preventScroll: true }); } catch (e) {} } }
  w.addEventListener('resize', function () { if (d.querySelector('.inv-rail.nx-mg-open')) placeMenu(); });
  d.addEventListener('input', function (e) { var r = e.target && e.target.id === 'novaFilter' && d.querySelector('.inv-rail'); if (r && r.__q60) { try { sessionStorage.setItem('nx-q', String(e.target.value || '')); } catch (x) {} } }, true);

  /* R47: the six columns never change place — widths come from fixed nominal data widths (only ever grown by wider data seen), so sorting/searching/filtering keeps every column where it was; one common gap G (capped) between neighbouring values */
  var colSigL = '', colRetry = 0, colSig = '', colT = [160, 98, 65, 20, 20, 24], colO = [0, 0, 0, 0, 0, 0], colTW = 0, colFrozen = false, colCalT = 0, colFlr = [0, 0, 0, 20, 20, 124], colR = [165, 65, 66, 14, 14, 14];
  try { var cz = JSON.parse(localStorage.getItem('nx-col55') || 'null'); if (cz && cz.t && cz.t.length === 6 && cz.o && cz.o.length === 6 && cz.r && cz.r.length === 6) { colT = cz.t; colO = cz.o; colR = cz.r; colFrozen = true; } } catch (e) {}
  function txExt(e) { var tw0 = d.createTreeWalker(e, NodeFilter.SHOW_TEXT), n, l = 1e9, r2 = -1e9; while ((n = tw0.nextNode())) { if (!n.textContent.trim()) continue; var rg = d.createRange(); rg.selectNodeContents(n); var q = rg.getBoundingClientRect(); if (q.width < 1) continue; l = Math.min(l, q.left); r2 = Math.max(r2, q.right); } return l < 1e9 ? [l, r2] : null; }
  /* R50: the name column is sized for the typical (88th percentile) one-line name measured with the real font, so names stay on one line and longer ones wrap balanced */
  function nameNom() { var sp = d.querySelector('#novaRows .nova-product-full-name'); if (!sp) return 0; var cs = getComputedStyle(sp), cx = d.createElement('canvas').getContext('2d'); cx.font = cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily; var a = [].slice.call(d.querySelectorAll('#novaRows .nova-product-full-name')).slice(0, 300).map(function (x) { return cx.measureText(x.textContent.trim()).width; }).sort(function (x, y) { return x - y; }); return a.length > 4 ? Math.min(300, Math.max(140, a[Math.floor(a.length * 0.9)])) : 0; }
  function medOf(a) { a = a.slice().sort(function (x, y) { return x - y; }); return a.length ? a[Math.floor(a.length / 2)] : 0; }
  function textRows(rows) { return rows.slice(0, 60).filter(function (r) { return r.children.length === 6 && [].every.call(r.children, function (c) { return !!c.textContent.trim(); }); }); }
  /* R49: the columns are sized for the data the pharmacy really has (most rows show «—» in balance/expiry): median text widths of all rows, small floors so real values still fit; the structural offsets (paddings, badges) between «column width» and «text gap» are measured once from the rendered rows, so the median text gap equals G */
  /* R50: a quiet one-line hint while a sort is on, inside the strip above the table (aligned to its left edge, beside the status lines); it is out of the layout flow so it pushes nothing */
  function sortHint() {
    var act = d.querySelector('.nova-prod-panel .nova-sort-btn:not([data-sort-dir="none"])'), h = $('nxSortHint'), all = [].slice.call(d.querySelectorAll('.nova-prod-panel .nova-sort-btn'));
    all.forEach(function (b) { var dr = b.getAttribute('data-sort-dir') || 'none', t = dr === 'asc' ? T('مرتّب تصاعدي — اضغط للتنازلي، وتالتة للإلغاء', 'Ascending — press for descending, a third time to clear') : dr === 'desc' ? T('مرتّب تنازلي — اضغط تاني لإلغاء الترتيب', 'Descending — press again to clear the sort') : T('اضغط للترتيب تصاعدي', 'Press to sort ascending'); if (b.title !== t) b.title = t; });
    if (!act) { if (h) h.hidden = true; return; }
    var rail = d.querySelector('.inv-rail'); if (!rail) return;
    if (!h) { h = d.createElement('div'); h.id = 'nxSortHint'; h.setAttribute('role', 'status'); }
    if (h.parentNode !== rail) rail.appendChild(h);
    var dr = act.getAttribute('data-sort-dir'), nm = act.textContent.trim(), h2 = E(T('مرتّب بـ ', 'Sorted by ')) + '<b>' + E(nm) + (dr === 'asc' ? ' ↑' : ' ↓') + '</b> · ' + E(dr === 'asc' ? T('اضغط تاني للتنازلي، وتالتة للإلغاء', 'press again for descending, a third time to clear') : T('اضغط تاني لإلغاء الترتيب', 'press again to clear'));
    if (h.__h !== h2) { h.__h = h2; h.innerHTML = h2; }
    var kn = [$('nxStockKnown'), $('nxQRes'), $('nxAp')].filter(function (e) { return e && e.getClientRects().length && getComputedStyle(e).display !== 'none'; })[0], rr = rail.getBoundingClientRect();
    h.hidden = false; h.style.visibility = 'hidden';
    var wd = h.offsetWidth, ht = h.offsetHeight, room = kn ? Math.abs(kn.getBoundingClientRect().left - rr.left) - 12 : 0, kr = kn ? kn.getBoundingClientRect() : null;
    if (!kn || room < wd) { h.hidden = true; return; }
    h.style.left = '0px'; h.style.top = Math.max(0, Math.round(kr.top - rr.top + kr.height / 2 - ht / 2)) + 'px'; h.style.visibility = '';
  }
  w.addEventListener('resize', function () { setTimeout(sortHint, 60); });
  d.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('.nova-sort-btn')) setTimeout(sortHint, 80); }, true);
  /* R50: the expiry status word beside the date, one line: «ساري» / «قريب» / «30 يوم» / «منتهي» (the full sentence stays in the title) */
  /* R50: the last two words of a name are tied with a no-break space, so a name that wraps never leaves one lonely word on its last line */
  /* R51: a name whose English part has its own nested brackets «(NEUROBION (.20 F.C. TAB))» was never split by the page and sat inside the Arabic line, where it broke into fragments («(.20 F.C. TAB» alone). It is moved into the English sub-line here. */
  function enSplit(sp) {
    var td = sp.parentNode; if (!td || td.querySelector('.nova-product-en-name')) return;
    var tx = sp.textContent.replace(/\s+$/, ''); if (tx.charAt(tx.length - 1) !== ')') return;
    var dp = 0, st = -1, i; for (i = tx.length - 1; i >= 0; i--) { var c = tx.charAt(i); if (c === ')') dp++; else if (c === '(') { dp--; if (!dp) { st = i; break; } } }
    if (st < 1) return; var inner = tx.slice(st + 1, -1), pre = tx.slice(0, st);
    if (!/[A-Za-z]{3,}/.test(inner) || !/[\u0600-\u06FF]/.test(pre)) return;
    var tw0 = d.createTreeWalker(sp, NodeFilter.SHOW_TEXT), n, acc = 0, hit = null, off = 0;
    while ((n = tw0.nextNode())) { var l = n.textContent.length; if (acc + l > st) { hit = n; off = st - acc; break; } acc += l; }
    if (!hit) return; var rg = d.createRange(); rg.setStart(hit, off); rg.setEnd(sp, sp.childNodes.length);
    var fr = rg.extractContents(), en = d.createElement('span'); en.setAttribute('dir', 'ltr'); en.className = 'nova-product-en-name'; en.appendChild(fr); sp.setAttribute('dir', 'rtl'); sp.parentNode.insertBefore(en, sp.nextSibling);
  }
  var enSig = '', enT = 0;
  function enFit() {
    var tds = [].slice.call(d.querySelectorAll('#novaRows td.pc-name')); if (!tds.length) return;
    var sig = tds.length + '|' + Math.round(tds[0].getBoundingClientRect().width) + '|' + tds[0].textContent.length + '|' + tds[tds.length - 1].textContent.length; if (sig === enSig) return; enSig = sig; clearTimeout(enT); enT = setTimeout(enFit, 220);
    var a0 = tds[0].querySelector('.nova-product-full-name'), lh = a0 ? (parseFloat(getComputedStyle(a0).lineHeight) || 19) : 19;
    var info = tds.map(function (td) { var a = td.querySelector('.nova-product-full-name'), e = td.querySelector('.nova-product-en-name'); return a && e ? { td: td, e: e, n: Math.round(a.scrollHeight / lh) } : null; });
    info.forEach(function (x) { if (!x) return; var v = '2'; /* R71 (Nova #10): the English line wraps to TWO lines at most, then …, the full name stays in the tooltip */ if (x.e.getAttribute('data-nx-lc') !== v) { x.e.setAttribute('data-nx-lc', v); } });
    var cut = info.map(function (x) { if (!x) return null; var a = x.td.querySelector('.nova-product-full-name'); return a.scrollHeight > a.clientHeight + 1 || x.e.scrollHeight > x.e.clientHeight + 1; });
    info.forEach(function (x, i) { if (!x) return; if (cut[i]) { var t = (x.td.querySelector('.nova-product-full-name').textContent + ' ' + x.e.textContent).replace(/\u00a0/g, ' '); if (x.td.title !== t) x.td.title = t; } else if (x.td.title) x.td.removeAttribute('title'); });
  }
  /* R56 (Nova): the last two words stay together through a no-wrap span that holds a REAL space (the old no-break space showed «بصلاحيةبعيدة» / «قربالانتهاء» glued) */
  function namePass() {
    [].slice.call(d.querySelectorAll('#novaRows .nova-product-full-name:not([data-nx-n])')).forEach(function (sp) {
      sp.setAttribute('data-nx-n', '1'); enSplit(sp); var tw0 = d.createTreeWalker(sp, NodeFilter.SHOW_TEXT), n, last = null; while ((n = tw0.nextNode())) { if (n.textContent.trim()) last = n; }
      if (!last) return; var tx = last.textContent.replace(/\u00a0/g, ' '), tr = tx.replace(/\s+$/, ''), j = tr.lastIndexOf(' '); if (j <= 0) return;
      var k = tr.lastIndexOf(' ', j - 1) + 1, before = tx.slice(0, k), tie = tr.slice(k), after = tx.slice(tr.length); if (!tie) return;
      var s = d.createElement('span'); s.className = 'nx-tie'; s.textContent = tie; last.textContent = before; last.parentNode.insertBefore(s, last.nextSibling); if (after) s.parentNode.insertBefore(d.createTextNode(after), s.nextSibling);
    });
  }
  /* R56: one number format on the screen — thousands separated everywhere («4,392», never «4392») */
  function gn(s) { return String(s).replace(/(^|[^\d.,\/])(\d{4,})(?![\d\/])/g, function (m, p, n) { return p + n.replace(/\B(?=(\d{3})+(?!\d))/g, ','); }); }
  function numPass() {
    [].slice.call(d.querySelectorAll('.nova-stock-more-bar')).forEach(function (bar) { [].slice.call(bar.childNodes).forEach(function (c) { if (c.nodeType === 3) { var g = gn(c.textContent); if (g !== c.textContent) c.textContent = g; } }); });
    [].slice.call(d.querySelectorAll('#novaRows .nova-stock-n:not([data-nx-g])')).forEach(function (e) { e.setAttribute('data-nx-g', '1'); [].slice.call(e.childNodes).forEach(function (c) { if (c.nodeType === 3) { var g = gn(c.textContent); if (g !== c.textContent) c.textContent = g; } }); });
  }
  /* R54: the default pack «علبة» is said once, in the column title; only other packs / packaged labels show in the rows */
  function packPass() { [].slice.call(d.querySelectorAll('#novaRows td.pc-pack:not([data-nx-p])')).forEach(function (td) { var tx = td.textContent.trim(), df = /^(علبة|box)$/i.test(tx); td.setAttribute('data-nx-p', df ? 'd' : 'o'); if (!df && tx.indexOf('•') > 0) { td.title = tx; td.innerHTML = tx.split('•').map(function (x) { return '<span class="nx-pl">' + E(x.trim()) + '</span>'; }).join(''); } }); }
  function expPass() {
    [].slice.call(d.querySelectorAll('#novaRows .nova-exp-badge:not([data-nx-c])')).forEach(function (b) { var st = b.getAttribute('data-exp-badge'), t0 = b.textContent.trim(), m = /(\d+)/.exec(t0); b.setAttribute('data-nx-c', '1'); if (!b.title) b.title = t0; if (st === 'd30' && m) b.textContent = m[1] + ' ' + T('يوم', 'days'); else if (st === 'd90') b.textContent = T('قريب', 'Soon'); else if (st === 'expired') b.textContent = T('منتهي — مش للبيع', 'Expired — not for sale'); });
  }
  /* R56 (Nova): the item window is exactly as tall as its content — no fixed height, no dead gaps; opening «تعديل الصنف» / «حركة الصنف» grows it downward from the same top edge (the backdrop pins the top), cancelling goes back to the plain item view.
     Only the banner slot is measured here. */
  function winFit() {
    var dlg = d.querySelector('.nova-ic-dialog'); if (!dlg) return;
    var body = dlg.querySelector('.nova-ic-body'); if (!body || !dlg.querySelector('.nx-sum')) return;
    var btp = (body.offsetTop + 12) + 'px'; if (dlg.style.getPropertyValue('--nx-bt') !== btp) dlg.style.setProperty('--nx-bt', btp);
  }
  /* R51: when the movement book is open the table inside it takes exactly the room that is left in the window, so the «الرصيد حسب الحركة / الرصيد الحالي» line under it is always whole (longer lists scroll inside their own frame) */
  /* R52 #3: no inner scroll in the movement book — its table is never clipped; when it is opened the window body (normal scrollbar) scrolls just enough to show
     every movement row and the «الرصيد حسب الحركة» line, stopping where a block or a lot row starts, so no line is cut at the top edge */
  function ledFit() {
    var dlg = d.querySelector('.nova-ic-dialog'), det = dlg && dlg.querySelector('.nova-ic-body details.nx-led'), wr = det && det.querySelector('.nova-ic-table-wrap');
    if (wr && (wr.style.maxHeight || wr.style.overflowY)) { wr.style.maxHeight = ''; wr.style.overflowY = ''; }
    var bd = dlg && dlg.querySelector('.nova-ic-body'); if (bd && bd.style.paddingBottom && !bd.querySelector('details.nx-led[open]')) bd.style.removeProperty('padding-bottom');
  }
  function ledShow() {
    ledFit(); var dlg = d.querySelector('.nova-ic-dialog'), body = dlg && dlg.querySelector('.nova-ic-body'), det = body && body.querySelector('details.nx-led[open]'); if (!dlg || !body || !det) return;
    /* the window grew (or hit its 89vh cap): bring the whole movement book into view, stopping where a block starts */
    var br = body.getBoundingClientRect(), dr = det.getBoundingClientRect(), ft = dlg.querySelector('.nova-ic-foot'), lim = ft ? Math.min(br.bottom, ft.getBoundingClientRect().top) : br.bottom;
    fitBusy = true; if (dr.bottom > lim) body.scrollTop += Math.min(dr.bottom - lim + 6, Math.max(0, dr.top - br.top - 4)); setTimeout(function () { fitBusy = false; }, 260);
  }
  /* R50: after a scroll stops, a row cut by the sticky table header is moved to a whole-row position (no sliver) */
  var rsT = 0, rsBusy = false;
  function rowSnap() {
    if (rsBusy || !invOn()) return; var v = $('novaPageView'), th = d.querySelector('.nova-prod-panel thead'); if (!v || !th || v.scrollTop < 8) return;
    var hb = th.getBoundingClientRect().bottom, rows = [].slice.call(d.querySelectorAll('#novaRows tr')), i, r;
    for (i = 0; i < rows.length; i++) { r = rows[i].getBoundingClientRect(); if (r.bottom < hb - 0.5) continue; if (r.top < hb - 0.5 && r.bottom > hb + 0.5) { var hid = hb - r.top; rsBusy = true; v.scrollTop = hid <= r.height / 2 ? v.scrollTop - hid : v.scrollTop + (r.bottom - hb); setTimeout(function () { rsBusy = false; }, 120); } return; }
  }
  d.addEventListener('scroll', function (e) { if (e.target && e.target.id === 'novaPageView') { clearTimeout(rsT); rsT = setTimeout(rowSnap, 140); } }, true);
  /* R52 #6: the expiry column is never narrower than its widest content (date + status word, + lot count when shown) plus the cell padding and a 32px inner margin from the table's left edge; it only ever grows, so the columns never jump */
  var expMax = 108, EXPM = 32;
  var expPr = 16;
  function expNeed() {
    var cells = d.querySelectorAll('#novaRows td.pc-exp'), i, mx = 0, pr = expPr;
    for (i = 0; i < cells.length && i < 300; i++) {
      var c = cells[i]; if (!c.querySelector('.nova-exp-date') || c.querySelector('.nova-exp-badge:not([data-nx-c])')) continue; var cr = c.getBoundingClientRect(), lo = 1e9; pr = parseFloat(getComputedStyle(c).paddingRight) || 0;
      [].forEach.call(c.children, function (k) { if (!k.getClientRects().length) return; var q = k.getBoundingClientRect(); if (q.width > 0.5) lo = Math.min(lo, q.left); });
      if (lo < 1e9) mx = Math.max(mx, cr.right - pr - lo);
    }
    if (mx > expMax) expMax = Math.ceil(mx); expPr = pr;
    return expMax + pr + EXPM;
  }
  /* R53: the pack (العبوة) and balance (الرصيد) columns must hold what packaged items print — «العلبة 30 وحدة • الشريط 10 وحدة • 3 شريط/علبة» in two lines and «19 علبة + 1 شريط» in one. The need comes from the device's packaging data (not from the rows on screen), so nothing moves on search / sort */
  var pkMemo = { raw: null, pack: 0, bal: 0 };
  function pkNeeds() {
    var raw = ''; try { raw = localStorage.getItem('nova-rx-packaging-v1') || ''; } catch (e) { raw = ''; }
    var pc = d.querySelector('#novaRows td.pc-pack'), nn = d.querySelector('#novaRows .nova-stock-n');
    if (pkMemo.raw === raw && (pkMemo.pack || pkMemo.bal || !raw) ) return pkMemo; if (!pc) return pkMemo;
    var st = {}; try { st = JSON.parse(raw || '{}') || {}; } catch (e) { st = {}; }
    var cv = pkNeeds.cv || (pkNeeds.cv = d.createElement('canvas')), cx = cv.getContext('2d'), pack = 0, bal = 0, strip = false, seen = {};
    var pcs = getComputedStyle(pc), pad = (parseFloat(pcs.paddingLeft) || 0) + (parseFloat(pcs.paddingRight) || 0);
    cx.font = pcs.fontStyle + ' ' + pcs.fontWeight + ' ' + (parseFloat(pcs.fontSize) || 14) + 'px ' + pcs.fontFamily;
    Object.keys(st).forEach(function (k) {
      var df = st[k]; if (!df || typeof df !== 'object') return; if (df.stripsPerBox > 1) strip = true;
      var t = w.novaPackagingLabel ? w.novaPackagingLabel(df) : ''; if (!t || seen[t]) return; seen[t] = 1;
      var W = Math.max.apply(null, t.split('•').map(function (x) { return cx.measureText(x.trim()).width; }));
      pack = Math.max(pack, Math.ceil(W) + pad + 4);
    });
    if (strip && nn) {
      var ns = getComputedStyle(nn), chip = nn.closest('.nova-stock'), td = nn.closest('td'), tds = td ? getComputedStyle(td) : null;
      cx.font = ns.fontStyle + ' ' + ns.fontWeight + ' ' + ns.fontSize + ' ' + ns.fontFamily;
      var over = chip ? chip.getBoundingClientRect().width - nn.getBoundingClientRect().width : 44, cpad = tds ? (parseFloat(tds.paddingLeft) || 0) + (parseFloat(tds.paddingRight) || 0) : 20;
      bal = Math.ceil(cx.measureText('99 علبة + 9 شريط').width + over + cpad + 4);
    }
    pkMemo = { raw: raw, pack: pack, bal: bal }; return pkMemo;
  }
  function colCal() {
    var th = [].slice.call(d.querySelectorAll('.nova-prod-panel thead th')), rows = textRows([].slice.call(d.querySelectorAll('#novaRows tr'))); if (th.length < 6 || rows.length < 5 || colFrozen) return;
    var flt0 = $('novaFilter'); if ((flt0 && String(flt0.value || '').trim()) || (w.__novaSort && w.__novaSort.key)) return;
    var tbl = th[0].closest('table'), tl = tbl.getBoundingClientRect().left, G = [[], [], [], [], [], []], T = [[], [], [], [], [], []];
    rows.forEach(function (r) { var e = [].map.call(r.children, txExt); if (e.some(function (x) { return !x; })) return; e.forEach(function (x, i) { T[i].push(x[1] - x[0]); }); for (var i = 0; i < 5; i++) G[i].push(e[i][0] - e[i + 1][1]); G[5].push(e[5][0] - tl); });
    if (G[0].length < 5) return;
    var raw = T.map(medOf), o = G.map(function (g, i) { return medOf(g) - (th[i].getBoundingClientRect().width - raw[i]); });
    colT = raw.map(function (x, i) { return Math.max(x, colFlr[i]); }); var nn = nameNom(); if (nn) colT[0] = nn; colO = o; colR = raw.map(function (x) { return Math.max(x, 14); }); colFrozen = true; try { localStorage.setItem('nx-col55', JSON.stringify({ t: colT, o: o, r: colR })); } catch (e) {} colSig = ''; colPass();
  }
  function colPass() {
    var th = [].slice.call(d.querySelectorAll('.nova-prod-panel thead th')), rows = [].slice.call(d.querySelectorAll('#novaRows tr')); if (th.length < 6) return;
    var tbl = th[0].closest('table'), tw = tbl ? tbl.getBoundingClientRect().width : 0; if (!tw) return;
    if (Math.abs(tw - colTW) > 2) { colTW = tw; colSig = ''; }
    var sig = rows.length + '|' + Math.round(tw) + '|' + colFrozen + '|' + th.length + '|' + w.innerWidth; if (sig === colSig && th[0].style.width) return; colSig = sig; if (sig !== colSigL) { colSigL = sig; colRetry = 0; }
    var cs = getComputedStyle(th[1]), hpad = 16;
    var hw = th.slice(1).map(function (h) { var hb = h.querySelector('.nova-sort-btn'); var hc = getComputedStyle(h), tc = d.createElement('canvas').getContext('2d'); tc.font = '800 ' + hc.fontSize + ' ' + hc.fontFamily; return tc.measureText(h.textContent.trim()).width + (hb ? 24 : 0) + hpad; });
    /* R49: one centred content column — every median text gap is G (≈76px at 1920, ≈62px at 1366); the header and the filters take the same width, the blank is around the content, not inside it */
    if (!colFrozen && !colCalT && rows.length > 4) { var fr = textRows(rows); if (fr.length > 4) { var T = [[], [], [], [], [], []]; fr.forEach(function (r) { [].forEach.call(r.children, function (c, i) { var x = txExt(c); if (x) T[i].push(x[1] - x[0]); }); }); colT = T.map(function (a, i) { return Math.max(medOf(a), colFlr[i]); }); var nn0 = nameNom(); if (nn0) colT[0] = nn0; colCalT = setTimeout(function () { colCalT = 0; colCal(); }, 250); } }
    /* R51: one centred content column of 1100px (the available width minus balanced margins on narrow screens); what is left over after the nominal text widths is shared EQUALLY by the six gaps, so no gap is wider than another */
    /* R52 (Nova): ≈910px centred on wide screens; below 1500px of page (1366) the table takes the whole available width (no dead side margins). The name column keeps its R51 width (names wrap exactly as in R51) */
    var view = $('novaPageView'), vw = view ? view.clientWidth : w.innerWidth, av = view ? vw - 28 : tw, TWt = vw >= 1500 ? Math.max(700, Math.min(1200, av)) : Math.max(700, av);
    var mn = colT.map(function (x, i) { return i === 0 ? x + 20 : Math.max(x - colO[i], hw[i - 1], i === 1 ? 124 : 0); }); mn[2] = Math.max(mn[2], 104); /* R81 (Nova #1): the price column never goes under the width of «320.00 ج.م» (the extra-columns rule used to let it wrap) */
    var wd = function (g) { return colR.map(function (m, i) { return Math.max(mn[i], m - colO[i] + g); }); }, sm = function (a) { return a.reduce(function (p, x) { return p + x; }, 0); };
    /* the name column R51 had (its 1100px rule) is the floor: a narrower name column wraps more English names (measured: 4 → 15 two-line names and a fragment at 246px) */
    var T51 = Math.max(700, Math.min(1100, av - 48)), l51 = 0, h51 = 600; for (var k5 = 0; k5 < 40; k5++) { var m5 = (l51 + h51) / 2; if (sm(wd(m5)) < T51) l51 = m5; else h51 = m5; }
    mn[0] = Math.max(mn[0], wd(l51)[0]) + 4; mn[5] = Math.max(mn[5], expNeed()); rows.forEach(function (r) { [].forEach.call(r.children, function (c, i) { if (i > 0 && i < 6 && c.scrollWidth > c.clientWidth + 1) mn[i] = Math.max(mn[i], c.scrollWidth + 4); }); }); var pk53 = pkNeeds(); if (pk53.pack) mn[3] = Math.max(mn[3], pk53.pack); if (pk53.bal) mn[4] = Math.max(mn[4], pk53.bal);
    var out = wd(0), tot = sm(out);
    /* R54 (Nova): 1200px column at 1920 — the extra width goes to the name column first (up to its widest one-line name), then to the packaging / balance columns; the barcode stays at its content width */
    out[1] = Math.max(out[1], 140); tot = sm(out);
    /* R55 (Nova): every value column keeps only what it needs (balance ≤160, packaging squeezed); the whole difference goes to the name column */
    if (tot < TWt) { out[0] += TWt - tot; tot = TWt; }
    if (tot > av) { var f = av / tot; out = out.map(function (x) { return x * f; }); tot = av; }
    /* R68: optional columns (th 7+) take 92px each out of the same table width; the name column gives up the room first (down to 220px), then the value columns down to their floors, so no header is squeezed to nothing and nothing scrolls sideways */
    var exN = th.length - 6;
    if (exN > 0) { var xws = th.slice(6).map(function (h) { var tx = h.textContent || ''; return /آخر حركة|Last movement/.test(tx) ? 136 : /الرف|الحد|Shelf|Minimum/.test(tx) ? 92 : 112; }), XW = sm(xws) / exN, hid3 = !th[3].getClientRects().length; tot = Math.min(av, tot + exN * XW); /* R69: the optional columns widen the table up to the page (1920) instead of squeezing the value columns */ xws.forEach(function (x, i) { th[6 + i].style.setProperty('width', (x / tot * 100).toFixed(2) + '%', 'important'); }); if (hid3) out[3] = 0; var excess = sm(out) + exN * XW - tot;
      if (excess > 0) { var fl = [220, 124, 104, hid3 ? 0 : 96, 90, 90], room = out.map(function (v, i) { return Math.max(0, v - fl[i]); }), rs = sm(room); out = rs >= excess ? out.map(function (v, i) { return v - room[i] * excess / rs; }) : out.map(function (v) { return v * (tot - exN * XW) / sm(out); }); }
      else out[0] += -excess; }
    tot = Math.round(tot); if (view) view.style.setProperty('--nx-w', tot + 'px'); d.documentElement.style.setProperty('--nx-cw', tot + 'px');
    out.forEach(function (v, i) { th[i].style.setProperty('width', (v / tot * 100).toFixed(2) + '%', 'important'); });
    /* R69: measure again after the new widths are laid out — a cell that is still clipped widens its column on the next pass (at most three times per layout) */
    if (colRetry < 3) setTimeout(function () { var cl = rows.some(function (r) { return [].some.call(r.children, function (c, i) { return i > 0 && i < 6 && c.scrollWidth > c.clientWidth + 1; }); }); if (cl) { colRetry++; colSig = ''; sched(); } }, 90);
  }
  CSS += '#nxSortHint{position:absolute;z-index:3;box-sizing:border-box;height:30px;padding:0 12px;border-radius:15px;background:#e3eefb;color:#0a3f7a;font:600 14px/28px Cairo,sans-serif;white-space:nowrap;pointer-events:none;border:1px solid #b9d3f1}#nxSortHint[hidden]{display:none}#nxSortHint b{font-weight:800}';
  /* R54: stock page ≥1200px — the navigation is ONE pill (settings inside) exactly as wide as the content column (--nx-cw, set with the table width) */
  function navPass(on) { var de = d.documentElement, ok = !!(on && w.innerWidth >= 1200); if (de.classList.contains('nx-nav54') !== ok) de.classList.toggle('nx-nav54', ok); }
  w.addEventListener('resize', function () { sched(); });
  var totals = {};
  /* R58: sticky offsets measured from the real layout at scroll 0 (header height + its gap, rail height + its gap) so nothing jumps when the rail sticks */
  var stkG1 = 3, stkG2 = 6, stkKey = '', stkBad = 0, stkBt = 0;
  function stickPass() {
    var v = $('novaPageView'), rail = v && v.querySelector('.inv-rail'), hdr = v && v.querySelector(':scope>.nova-page-header'), tb = v && v.querySelector('.nova-prod-panel table'); if (!v || !rail || !hdr || !tb) return;
    var xs = $('nxX'), hH = hdr.offsetHeight, rH = rail.offsetHeight, key = hH + '|' + rH + '|' + innerWidth + '|' + (xs ? xs.offsetHeight : 0) ; /* R68: the strip between the rail and the table changes height with every search / chip, so the gap is measured again then */
    if (key !== stkKey && v.scrollTop < 1 && rH > 0 && !rail.classList.contains('nx-mg-open')) {
      /* measure the natural gaps with both sticky thresholds at 0 (nothing can be pushed), then publish the real ones */
      v.style.setProperty('--nx-rt', '0px'); v.style.setProperty('--nx-sh', '0px');
      var rr = rail.getBoundingClientRect(); stkG1 = Math.max(0, Math.round(rr.top - hdr.getBoundingClientRect().bottom)); stkG2 = Math.max(0, Math.round((tb.querySelector('thead') || tb).getBoundingClientRect().top - rr.bottom)); stkKey = key;
    }
    var rt = Math.round(hH + stkG1), sh = rt + Math.round(rH); /* R80 (Nova #6): the table header sticks right under the rail — the strip's height is not added, or rows showed in that gap */
    if (v.style.getPropertyValue('--nx-rt') !== rt + 'px') v.style.setProperty('--nx-rt', rt + 'px');
    if (v.style.getPropertyValue('--nx-sh') !== sh + 'px') v.style.setProperty('--nx-sh', sh + 'px');
    var th2 = sh + (xs && xs.getClientRects().length ? Math.round(xs.getBoundingClientRect().height) : 0); /* R81 (Nova #6): the summary strip is sticky under the rail, the table header sticks under the strip */
    if (v.style.getPropertyValue('--nx-th') !== th2 + 'px') v.style.setProperty('--nx-th', th2 + 'px');
    /* R68: at scroll 0 the header row sits exactly on top of the table; if a stale gap pushed it down over the first row, measure once more */
    if (v.scrollTop < 1 && rH > 0 && !rail.classList.contains('nx-mg-open')) { var th0 = tb.querySelector('thead'); if (th0 && th0.getBoundingClientRect().top - tb.getBoundingClientRect().top > 2) { if (stkBad < 20 && Date.now() - stkBt > 300) { stkBad++; stkBt = Date.now(); stkKey = ''; } } else stkBad = 0; }
  }
  function railPass() {
    var rail = d.querySelector('.inv-rail'), tb = d.querySelector('.nova-inv-tools'), flt = $('novaFilter'); if (!rail) return;
    /* R60 (Nova): the search text survives a reload / leaving the page for the session (like the approver) and is cleared only by an explicit action (✕, «مسح», emptying the box) — a restored search is shown as active with its result count; no chip filter is ever restored */
    if (flt) { var sq = ''; try { sq = sessionStorage.getItem('nx-q') || ''; } catch (e) {}
      if (!rail.__q60) { rail.__q60 = 1; if (sq && !String(flt.value || '').trim()) { flt.value = sq; flt.dispatchEvent(new Event('input', { bubbles: true })); } }
      else if (String(flt.value || '') !== sq) { try { sessionStorage.setItem('nx-q', String(flt.value || '')); } catch (e) {} } }
    /* R60 (Nova): the running build is written small and calm in one fixed place on the stock screen */
    var bld = $('nxBuild'); if (!bld) { bld = d.createElement('div'); bld.id = 'nxBuild'; bld.setAttribute('aria-hidden', 'true'); bld.textContent = T('نسخة ', 'Build ') + (d.documentElement.getAttribute('data-nx-build') || '—'); d.body.appendChild(bld); }
    var mg = $('novaInvMg');
    if (mg && !mg.__nx8) {
      mg.__nx8 = 1; mg.open = true;
      var btn = d.createElement('button'); btn.type = 'button'; btn.id = 'nxMgBtn'; btn.className = 'nx-mg-btn'; btn.setAttribute('aria-expanded', 'false'); btn.innerHTML = '<span class="nx-mg-t">' + E(T('إدارة المخزون', 'Stock management')) + '</span><i class="nx-mg-ar" aria-hidden="true"></i>';
      mg.parentNode.insertBefore(btn, mg);
      var links = mg.querySelector('.inv-links');
      var imp = $('novaImportProductsBtn'), pur = $('novaInventoryPurchase');
      if (links && (imp || pur)) { var h = d.createElement('div'); h.className = 'nx-mg-h'; h.textContent = T('استيراد وفواتير', 'Import & invoices'); links.appendChild(h); if (imp) links.appendChild(imp); if (pur) links.appendChild(pur); }
    }
    var pend = !(w.novaStockTools && w.novaStockTools.dupGroups), ck = 'nx-dupn2', cc = J(ck, null), q0 = !!(flt && String(flt.value || '').trim()), allB = d.querySelector('#novaStockChips [data-chip-count=all]'), allT = allB ? allB.textContent.trim() : '', cok = !!cc && (q0 || cc.k === allT);
    var dn = dupCount(); if (!pend && !q0 && allT && allT !== '0') { if (!cc || cc.k !== allT || cc.n !== dn) { try { localStorage.setItem(ck, JSON.stringify({ k: allT, n: dn })); } catch (e) {} } } else if (pend && cok) dn = cc.n; else if (!dn && q0 && cc && cc.n) dn = cc.n; /* R65: a search never hides the badge */
    var unk = pend && !cok, mgd = $('nxMgDup'); if (mgd) { mgd.hidden = !dn || pend; mgd.innerHTML = ICW + E(T('مراجعة المكرر المحتمل', 'Review possible duplicates')) + ' (' + dn + ')'; }
    var bd = $('nxDupBadge');
    if ((dn || unk) && tb && flt) { if (!bd) { bd = d.createElement('button'); bd.type = 'button'; bd.id = 'nxDupBadge'; bd.className = 'nx-dup-badge'; var sw = flt.closest('.nova-search-wrap'); if (sw && sw.parentNode === tb) tb.insertBefore(bd, sw.nextSibling); else tb.insertBefore(bd, tb.firstChild); } var bh = '<span aria-hidden="true" style="display:inline-flex">' + ICW + '</span>' + T('مكرر محتمل', 'Duplicates') + ' <b>' + (unk ? '0' : dn) + '</b> <span class="nx-dup-act">' + T('· راجع وادمج', '· review & merge') + '</span>'; if (bd.__h !== bh) { bd.__h = bh; bd.innerHTML = bh; bd.title = T('أصناف بنفس الباركود أو الاسم والعبوة — افتح المراجعة، اختار الصنف الأساسي وادمج (الرصيد والتشغيلات بتنتقل والمدموج بيتأرشف ويرجع من «مؤرشف»)', 'Items sharing a barcode or name and pack — open the review, choose the main item and merge (stock and lots move; the merged one is archived and can be restored)'); } bd.classList.toggle('pend', unk); bd.setAttribute('aria-hidden', unk ? 'true' : 'false'); bd.tabIndex = unk ? -1 : 0; }
    else if (bd) bd.remove();
    var rowsN = d.querySelectorAll('#novaRows tr').length; rail.setAttribute('data-nxe', flt && String(flt.value || '').trim() && !rowsN ? '1' : '0');
    var qNow = !!(flt && String(flt.value || '').trim()); rail.setAttribute('data-nxq', qNow ? '1' : '0');
    [].slice.call(d.querySelectorAll('#novaStockChips .nova-stock-chip')).forEach(function (ch) {
      var b = ch.querySelector('b'), k = ch.getAttribute('data-stock-filter'); if (!b || !k) return;
      var tx = b.textContent.trim();
      if (!qNow && /^[\d\u0660-\u0669.,\u066c]+$/.test(tx)) { totals[k] = tx; }
      if (totals[k] != null && b.getAttribute('data-nx-tot') !== totals[k]) b.setAttribute('data-nx-tot', totals[k]);
      var um = (b.getAttribute('title') || '').match(/(?:لـ|for)\s*([\d,]+)\s*(?:من|of)/), unk = um ? parseInt(um[1].replace(/,/g, ''), 10) || 0 : 0, isZ = /^[0\u0660]+$/.test(tx), qm = unk > 0 && (isZ || tx === '\u2014') ? '1' : '0';
      /* R60 (Nova): a zero that only counts the KNOWN items reads «؟», and every chip says in plain text how many items are unknown (and, in a search, that the numbers are inside it) */
      if (b.getAttribute('data-nx-qm') !== qm) b.setAttribute('data-nx-qm', qm);
      var zr = isZ && !unk && !ch.classList.contains('active') ? '1' : '0';
      /* R61 (Nova): a disabled «0» chip says WHY in plain text inside its own caption slot (no hover needed, the chip never grows) */
      var cap = [qNow ? T('في البحث', 'in search') : '', unk ? T('غير معروف ', 'Unknown ') + unk.toLocaleString('en-US') : '', zr === '1' ? T('مفيش حالات', 'none') : ''].filter(Boolean).join(' \u00b7 '); if ((ch.getAttribute('data-nx-cap') || '') !== cap) { if (cap) ch.setAttribute('data-nx-cap', cap); else ch.removeAttribute('data-nx-cap'); }
      if (ch.getAttribute('data-nx-zero') !== zr) ch.setAttribute('data-nx-zero', zr); var dz = zr === '1', tt = dz ? (qNow ? T('مفيش حالات داخل نتائج البحث — الفلتر مقفول', 'Nothing inside the search results — filter off') : T('مفيش حالات — الفلتر مقفول', 'Nothing here — filter off')) : ''; if (ch.disabled !== dz) ch.disabled = dz; if (tt) { if (ch.title !== tt) ch.title = tt; } else if (/^(مفيش حالات|Nothing )/.test(ch.title)) ch.removeAttribute('title');
      if (!ch.__nxw) { var cs = getComputedStyle(ch), bs = getComputedStyle(b), cx = (railPass.cv || (railPass.cv = d.createElement('canvas'))).getContext('2d'); cx.font = cs.fontStyle + ' ' + cs.fontWeight + ' ' + cs.fontSize + ' ' + cs.fontFamily; var lw = cx.measureText(ch.textContent.replace(b.textContent, '').trim()).width; cx.font = bs.fontStyle + ' ' + bs.fontWeight + ' ' + bs.fontSize + ' ' + bs.fontFamily; var wch = Math.ceil(lw + cx.measureText(k === 'all' ? '88,888' : '888').width + 6 + (parseFloat(cs.paddingLeft) || 0) + (parseFloat(cs.paddingRight) || 0) + 4); if (wch > 40) { ch.__nxw = wch; if (k === 'all') ch.style.setProperty('min-width', wch + 'px', 'important'); else { /* R57: the count slot is as wide as the widest word it can show in a search («غير معروف»), so the chip never changes width */ var sw = Math.ceil(cx.measureText(T('غير معروف', 'Unknown')).width) + 2; b.style.setProperty('display', 'inline-block', 'important'); b.style.setProperty('min-width', sw + 'px', 'important'); cx.font = '500 12px ' + cs.fontFamily; var cwd = Math.ceil(cx.measureText(T('في البحث · غير معروف 8,888', 'in search \u00b7 Unknown 8,888')).width) + 14; if (cwd > 40 && k !== 'controlled') ch.style.setProperty('min-width', cwd + 'px', 'important'); b.style.setProperty('text-align', 'center', 'important'); } } }
    });
    var qr = $('nxQRes'); if (!qr) { qr = d.createElement('div'); qr.id = 'nxQRes'; qr.setAttribute('role', 'status'); rail.appendChild(qr); }
    var actC = d.querySelector('#novaStockChips .nova-stock-chip.active b'), nn = actC ? actC.textContent.trim() : '', qq = qNow ? String(flt.value).trim() : '';
    var qh = qNow ? ('<span>' + T('نتيجة البحث:', 'Search results:') + '<b>' + E(/^0$|^٠$/.test(nn) || !nn ? '0' : nn) + '</b>' + T('صنف', 'items') + '</span><span>' + T('الأرقام فوق داخل البحث', 'the numbers above are inside the search') + '</span>') : '';
    if (qr.__h !== qh) { qr.__h = qh; qr.innerHTML = qh; }
    var en2 = $('nxEnd'), pnl2 = d.querySelector('.nova-prod-panel');
    if (qNow && rowsN >= 1 && rowsN <= 3 && pnl2 && pnl2.parentNode) {
      var eh = '<span>' + (rowsN === 1 ? T('ده الصنف الوحيد المطابق لبحثك.', 'This is the only item that matches your search.') : T('دي كل الأصناف المطابقة لبحثك: ' + rowsN + '.', 'These are all the items that match your search: ' + rowsN + '.')) + '</span><span>' + T('امسح البحث لعرض كل المخزون.', 'Clear the search to see all the stock.') + '</span>';
      if (!en2) { en2 = d.createElement('div'); en2.id = 'nxEnd'; en2.setAttribute('role', 'status'); pnl2.parentNode.insertBefore(en2, pnl2.nextSibling); } else if (en2.previousElementSibling !== pnl2) pnl2.parentNode.insertBefore(en2, pnl2.nextSibling);
      if (en2.__h !== eh) { en2.__h = eh; en2.innerHTML = eh; }
    } else if (en2) en2.remove();
    apBadge(rail); layMenu();
  }
  /* R51: the status strip is two quiet lines — the price date, then what is known — without repeating the total in every line (the full wording stays in the tooltip) */
  function knownPass() {
    var nc0 = $('novaStockCount'); if (!$('novaStockChips') || (nc0 && nc0.getClientRects().length)) { var t0 = d.querySelector('#novaPageView > .nova-page-header > div:first-child'), p0 = $('nxPD'), w0 = window.__nxWhen; [].slice.call(d.querySelectorAll('#nxPD')).slice(1).forEach(function (x) { x.remove(); }); if (t0 && w0) { if (!p0) { p0 = d.createElement('div'); p0.id = 'nxPD'; t0.appendChild(p0); } var tx = 'آخر تحديث للأسعار: ' + w0; if (p0.textContent !== tx) p0.textContent = tx; } return; } /* R66 (Nova 4): the price line belongs to the stock list only; on the count page it fed on its own header text and repeated */
    var kn = $('nxStockKnown'); if (!kn) return; var dt = kn.getAttribute('data-t') || ''; if (!dt || kn.getAttribute('data-nx-k') === dt && kn.querySelector('.nx-k') && $('nxPD')) { fitK(); return; }
    var ls = dt.split('\n'); if (ls.length < 3) return;
    var re = /([\d\u0660-\u0669][\d\u0660-\u0669.,\u066c]*)\s*(?:من|of)\s/, a = re.exec(ls[1]), b = re.exec(ls[2]);
    var tt = d.querySelector('#novaPageView > .nova-page-header > div:first-child'), pd = $('nxPD'); if (tt) { if (!pd) { pd = d.createElement('div'); pd.id = 'nxPD'; tt.appendChild(pd); } if (pd.textContent !== '\u24d8') pd.textContent = '\u24d8'; if (pd.title !== ls[0]) { pd.title = ls[0]; pd.setAttribute('aria-label', ls[0]); pd.setAttribute('role', 'img'); } } /* R80 (Nova #3): the price date moved into a tooltip */
    [].slice.call(d.querySelectorAll('#nxPD')).slice(1).forEach(function (x) { x.remove(); }); /* R65 (Nova): the price date is written ONCE */
    if (!a || !b) { if (pd) { kn.innerHTML = '<div>' + E(ls[1]) + '</div><div>' + E(ls[2]) + '</div>'; kn.setAttribute('data-nx-k', dt); } return; }
    kn.setAttribute('data-nx-k', dt); kn.title = dt.replace(/\n/g, ' · ');
    kn.innerHTML = '<div class="nx-k"><span class="nx-ks">' + E(T('رصيد معروف:', 'Stock known:')) + '<b>' + E(gn(a[1])) + '</b>' + E(T('صنف', 'items')) + '</span><i class="nx-kd" aria-hidden="true">·</i><span class="nx-ks">' + E(T('صلاحية:', 'Expiry:')) + '<b>' + E(gn(b[1])) + '</b>' + E(T('صنف', 'items')) + '</span></div>';
  }
  /* R56: the two facts sit on ONE line when they fit, otherwise one fact per line (never a word wrapped alone, never past the table's left edge) */
  function fitK() {
    var kn = $('nxStockKnown'), k = kn && kn.querySelector('.nx-k'); if (!k || !kn.getClientRects().length) return;
    var fk = innerWidth + '|' + k.textContent; if (kn.__fk === fk) return; kn.__fk = fk; kn.classList.remove('nx-k2'); if (k.getBoundingClientRect().width > kn.getBoundingClientRect().width + 1 || k.scrollWidth > k.clientWidth + 1) kn.classList.add('nx-k2');
  }
  function apBadge(rail) {
    var s = K() && K().sess ? K().sess() : null, ap = s && s.shAp ? s.shAp : '', el = $('nxAp'), pur = false; try { pur = !!(w.novaPurShell && w.novaPurShell.isOpen && w.novaPurShell.isOpen()); } catch (e0) { pur = false; }
    if (!ap || pur) { if (el) el.remove(); return; } /* R108 (Nova 6): over the orders / receiving shell the ONE approval pill is the bottom-left chip — the stock rail's copy underneath is gone, never a second «اعتماد محلي» */
    if (!el) { el = d.createElement('div'); el.id = 'nxAp'; el.className = 'nx-ap'; rail.insertBefore(el, rail.firstChild); }
    var ss = s, mm = w.__nxFmtLeft || function (ms) { var t = Math.max(0, Math.ceil(ms / 1000)), h = Math.floor(t / 3600), m = Math.floor((t % 3600) / 60), x = t % 60; return h ? h + ':' + ('0' + m).slice(-2) + ':' + ('0' + x).slice(-2) : m + ':' + ('0' + x).slice(-2); };
    var low = ss.left > 0 && ss.left < 15 * 60 * 1000, hk = ap + '|' + (ss.unv ? 1 : 0) + '|' + ss.scopeLabel + '|' + (low ? 1 : 0), h = '<span title="' + E(T('اعتماد محلي: ', 'Local approval: ') + ap + ' · ' + ss.scopeLabel) + '"><span class="nx-l1">' + T('اعتماد محلي: ', 'Local approval: ') + '<b>' + E(ap) + '</b></span><span class="nx-l2"><u>' + E(ss.scopeLabel) + '</u> · <em data-nx-left>' + mm(ss.left) + '</em></span></span>' + (low ? '<button type="button" id="nxApRenew">' + T('جدّد', 'Renew') + '</button>' : '') + '<button type="button" id="nxApLock">' + T('قفل', 'Lock') + '</button>';
    if (el.__h !== hk) { el.__h = hk; el.innerHTML = h; }
  }

  /* 5: empty filter -> compact card + working «ابدأ جرد» */
  function emptyPass() {
    var pnl = d.querySelector('.nova-prod-panel'); if (!pnl) return;
    var em = pnl.querySelector(':scope > .nova-empty'), f = $('novaFilter');
    if (!em) return;
    var act = d.querySelector('#novaStockChips .nova-stock-chip.active'), key = act ? act.getAttribute('data-stock-filter') : '';
    var q = f ? String(f.value || '').trim() : '';
    var hid = q && key && key !== 'all';
    /* R61 (Nova): a «low / near» chip over unknown items says BOTH numbers (confirmed + unknown) and gives ONE way back, never the generic «filter may be hiding results» */
    var ab = act && act.querySelector('b'), um = ab ? (ab.getAttribute('title') || '').match(/(?:لـ|for)\s*([\d,]+)\s*(?:من|of)/) : null, unk = um && /^(low|near)$/.test(key) ? parseInt(um[1].replace(/,/g, ''), 10) || 0 : 0, cnf = ab && /^[\d\u0660-\u0669.,\u066c]+$/.test(ab.textContent.trim()) ? ab.textContent.trim() : '0';
    var kind = em.hidden ? '' : q ? 'q:' + q + (hid ? '|' + key + '|' + unk + '|' + cnf : '') : /^(low|near|controlled)$/.test(key) ? key + '|' + unk + '|' + cnf : '';
    if (!kind) { if (em.classList.contains('nx-ec')) { em.classList.remove('nx-ec'); em.removeAttribute('data-nx-k'); } return; }
    if (em.getAttribute('data-nx-k') === kind && em.classList.contains('nx-ec') && em.querySelector('button')) return;
    var msg, btns;
    if (hid && unk) {
      var un = unk.toLocaleString('en-US'), nr = key === 'low';
      msg = '<span>' + (nr ? T('نواقص', 'Shortages') : T('قريب الانتهاء', 'Near expiry')) + T(' داخل بحثك «', ' inside your search «') + E(q) + T('»: ', '»: ') + '<b>' + E(cnf) + '</b>' + T(' حالة مؤكدة · ', ' confirmed · ') + '<b>' + un + '</b>' + (nr ? T(' صنف رصيده غير معروف', ' items with unknown stock') : T(' صنف صلاحيته غير معروفة', ' items with unknown expiry')) + '</span><span class="nx-es">' + T('الصفر هنا يخص الحالات المعروفة بس — مش معناه إن مفيش مشكلة.', 'The zero counts known cases only — it does not mean there is no problem.') + '</span>';
      btns = '<button type="button" data-nx-all class="nx-pri">' + T('اعرض الكل', 'Show all') + '</button>';
    }
    else if (hid) {
      var fl = act.cloneNode(true); [].slice.call(fl.querySelectorAll('b')).forEach(function (n) { n.remove(); });
      msg = T('مفيش نتيجة لـ «', 'No result for «') + q + T('» تحت فلتر «', '» under the filter «') + fl.textContent.trim() + T('» — الفلتر ممكن يكون مخبّي نتائج.', '» — the filter may be hiding results.');
      btns = '<button type="button" data-nx-all class="nx-pri">' + T('اعرض الكل', 'Show all') + '</button><button type="button" data-nx-clear>' + T('امسح البحث', 'Clear search') + '</button><button type="button" data-nx-add>' + T('+ أضِف صنف', '+ Add item') + '</button>';
    }
    else if (q) { msg = T('لا توجد أصناف مطابقة لبحثك', 'No items match your search'); btns = '<button type="button" data-nx-clear>' + T('امسح البحث', 'Clear search') + '</button><button type="button" data-nx-add class="nx-pri">' + T('+ أضِف صنف', '+ Add item') + '</button>'; }
    else if (key === 'low' || key === 'near') {
      var nl = key === 'low';
      msg = '<span>' + (nl ? T('نواقص', 'Shortages') : T('قريب الانتهاء', 'Near expiry')) + ': <b>' + E(cnf) + '</b>' + T(' حالة مؤكدة', ' confirmed') + (unk ? ' · <b>' + unk.toLocaleString('en-US') + '</b>' + (nl ? T(' صنف رصيده غير معروف', ' items with unknown stock') : T(' صنف صلاحيته غير معروفة', ' items with unknown expiry')) : '') + '</span><span class="nx-es">' + (nl ? T('الرصيد مش محسوب لمعظم الأصناف — ابدأ جرد عشان تتأكد.', 'Stock is not counted for most items — start a count to be sure.') : T('الصلاحية مش معروفة لمعظم الأصناف — ابدأ جرد عشان تتأكد.', 'Expiry is unknown for most items — start a count to be sure.')) + '</span>';
      btns = '<button type="button" data-nx-all class="nx-pri">' + T('اعرض الكل', 'Show all') + '</button><button type="button" data-nx-count class="nx-sec">' + (openCnt() ? T('كمّل الجرد المفتوح', 'Continue the open count') : T('ابدأ جرد', 'Start a count')) + '</button>'; }
    else { msg = T('مفيش أصناف مراقبة لسه — افتح أي صنف وعلّم «صنف مراقب» وهيظهر هنا', 'No controlled items yet — open an item and tick «Controlled» and it will show here'); btns = '<button type="button" data-nx-pick class="nx-pri">' + T('اختار صنف تعلّمه', 'Pick an item to mark') + '</button>'; }
    em.classList.add('nx-ec'); em.setAttribute('data-nx-k', kind);
    em.innerHTML = (/^<span/.test(msg) ? msg : '<span>' + (q ? E(msg) : msg) + '</span>') + '<div class="nx-ea">' + btns + '</div>';
  }

  /* ---------- the item window (app/554) ---------- */
  var pendingMsg = '';
  function lastAdj(code) {
    var list = J('nova-rx-stock-adjust-v1', []), done = {}, best = null; if (!Array.isArray(list)) return null;
    list.forEach(function (r) { if (r && r.undoOf) done[r.undoOf] = 1; });
    list.forEach(function (r) { if (!r || /^CNT-/.test(String(r.id || '')) || !Array.isArray(r.lines)) return; var ln = r.lines.filter(function (l) { return l && String(l.code) === code; }); if (ln.length && (!best || String(r.at) >= String(best.at))) best = r; });
    /* only the very last change of this item can be undone, once; an undo is never itself undone (no accidental redo) */
    return best && !best.undoOf && !done[best.id] ? best : null;
  }
  var ledKeep = false, ledState = null, ledT = 0, hadDlg = false;
  /* R57 (Nova): every saved change / undo NAMES the item, the quantity and the direction («اتسجل نقص 1 من بانادول — الرصيد 38», button «تراجع عن نقص 1 بانادول») */
  var sessLast = null, selCode = '', lastTypeAt = 0, escFlag = 0;
  function adjLines(rec, code) { return rec.lines.filter(function (l) { return String(l.code) === code; }); }
  function adjDesc(rec, code, dlg) {
    var ln = adjLines(rec, code), q = ln.reduce(function (t, l) { return t + (+l.qty || 0); }, 0), inn = !!ln.length && ln[0].dir === 'in';
    var nm = String((ln[0] && ln[0].name) || (dlg && (dlg.querySelector('.nova-ic-title') || {}).textContent) || '').trim();
    return { what: (inn ? T('زيادة ', 'increase ') : T('نقص ', 'decrease ')) + gn(String(Math.round(q * 10000) / 10000)), name: nm, short: nm, inn: inn };
  }
  function undoAdj(rec, code, b, reopen) {
    if (!w.novaItemCard || !w.novaItemCard.adjust) return;
    var ln = adjLines(rec, code); if (b) b.disabled = true;
    var dl0 = d.querySelector('.nova-ic-dialog'), bd0 = dl0 && dl0.querySelector('.nova-ic-body'); if (bd0) keepTop = { code: code, top: bd0.scrollTop, an: anchorOf(bd0), at: Date.now() };
    var ds = adjDesc(rec, code, dl0);
    return w.novaItemCard.adjust({ reason: T('تراجع عن تعديل سابق', 'Undo of an earlier change'), note: String(rec.reason || ''), undoOf: rec.id, lines: ln.map(function (l) { return { key: l.key, code: l.code, name: l.name, lot: l.lot, expiry: l.expiry, qty: l.qty, cost: l.cost, dir: l.dir === 'in' ? 'out' : 'in' }; }) }).then(function () {
      sessLast = null; var msg = T('اتسجل التراجع عن ', 'Undone: ') + ds.what + (ds.inn ? T(' في ', ' in ') : T(' من ', ' of ')) + ds.name + T(' — الرصيد ', ' — balance ');
      if (dl0 && dl0.isConnected && reopen !== 'quiet') { pendingMsg = msg + '{bal}'; w.novaItemCard.open(code); }
      else {
        var bal = '—'; try { var S = w.novaStock, k = ln[0] && ln[0].key; if (S && S.lots && k) bal = gn(String(Math.round(S.lots(k).reduce(function (t, l) { return t + (+l.onHand || 0); }, 0) * 10000) / 10000)); } catch (e) {}
        quietNote(msg + bal);
        var ff = $('novaFilter'); if (w.__novaProdInc) { try { w.__novaProdInc(ff ? ff.value : ''); } catch (e) {} }
      }
    }, function (er) { if (b) { b.disabled = false; b.textContent = (er && er.message) || T('تعذر التراجع', 'Could not undo'); } else if (typeof w.novaToast === 'function') w.novaToast((er && er.message) || T('تعذر التراجع', 'Could not undo'), 'error'); });
  }
  function codeOf(dlg) { var bc = dlg.querySelector('.nova-ic-meta strong'); return bc ? bc.textContent.trim() : ''; }
  function working0(dlg) { return !!dlg.querySelector('#nova-ic-adj-sec, #nova-ic-edit-sec'); }
  function itemPass() {
    var dlg = d.querySelector('.nova-ic-dialog'); if (!dlg) return;
    var body = dlg.querySelector('.nova-ic-body'), foot = dlg.querySelector('.nova-ic-foot'); if (!body || !foot) return;
    var sig = (dlg.querySelector('.nova-ic-title') || {}).textContent + '|' + !!dlg.querySelector('#nova-ic-adj-sec') + !!dlg.querySelector('#nova-ic-edit-sec') + '|' + !!dlg.querySelector('.nova-ic-banner');
    if (dlg.querySelector('.nx-sum') && dlg.__nxS === sig) return; dlg.__nxS = sig;
    /* R56 (Nova): the price carries its currency like the table («25.00 ج.م») */
    var pr0 = dlg.querySelector('.nova-ic-meta span:nth-child(2) strong'); if (pr0 && !pr0.__nxC) { pr0.__nxC = 1; var pv0 = pr0.textContent.trim(); if (/^[\d.,]+$/.test(pv0)) { pr0.setAttribute('dir', d.documentElement.dir === 'ltr' ? 'ltr' : 'rtl'); pr0.textContent = gn(pv0) + ' ' + T('ج.م', 'EGP'); } }
    var exp4 = function (s) { return String(s).replace(/\b(\d{1,2})\/(\d{2})\b(?!\/)/g, function (m, mo, y) { return (mo.length < 2 ? '0' + mo : mo) + '/20' + y; }); };
    [].slice.call(dlg.querySelectorAll('#nova-ic-lot option')).forEach(function (o) { var t4 = exp4(o.textContent); if (t4 !== o.textContent) o.textContent = t4; });
    /* R47 #6: the window keeps your place — a form opening shows from the top, closing it (save/cancel) or undoing returns to where you were; the banner is sticky so it is always in view */
    var fl = (dlg.querySelector('#nova-ic-adj-sec, #nova-ic-edit-sec') ? '1' : '0') + (dlg.querySelector('.nova-ic-banner') ? '1' : '0'), pf = dlg.__nxF; dlg.__nxF = fl;
    var kt = keepTop && keepTop.code === codeOf(dlg) && Date.now() - keepTop.at < 8000 ? keepTop : null, formNew = fl.charAt(0) === '1' && (pf === undefined || pf.charAt(0) !== '1'), want = null;
    if (formNew) want = 0; else if (kt && fl.charAt(0) === '0') { want = kt; keepTop = null; } else if (pf === undefined) want = 0;
    dlg.__nxW = want;
    if (formNew) { var sec2 = dlg.querySelector('#nova-ic-adj-sec, #nova-ic-edit-sec'), dr2 = sec2 && drafts[codeOf(dlg) + '|' + sec2.id]; if (dr2) restoreDraft(sec2, dr2); }
    /* R58 (Nova): a draft kept for this item (Esc, closed window) puts its panel back as soon as the item is opened again */
    if (pf === undefined && !working0(dlg) && !dlg.__nxAuto) { dlg.__nxAuto = 1; var cd0 = codeOf(dlg), kA = drafts[cd0 + '|nova-ic-adj-sec'] ? 'open-adj' : drafts[cd0 + '|nova-ic-edit-sec'] ? 'open-edit' : '', bA = kA && foot.querySelector('[data-ic-act="' + kA + '"]'); if (bA) setTimeout(function () { if (bA.isConnected && !working0(dlg)) { bA.click(); setTimeout(function () { bnrNote(kA === 'open-adj' ? T('رجعت مسودة التسوية اللي كتبتها — كمّل أو إلغاء', 'Your adjustment draft is back — continue or cancel') : T('رجعت تعديلات الصنف اللي كتبتها — كمّل أو إلغاء', 'Your item edits are back — continue or cancel'), 'info'); }, 60); } }, 0); }
    if (!body.__nxSc) { body.__nxSc = 1; var stT = 0; body.addEventListener('scroll', function () { if (!fitBusy) body.style.marginBottom = ''; clearTimeout(stT); stT = setTimeout(function () { fitRows(body, dlg); }, 140); }); }
    if (!dlg.__nxO) { dlg.__nxO = 1; new MutationObserver(function () { try { itemPass(); bannerPass(); } catch (e) {} sched(); }).observe(dlg, { childList: true }); /* R58: decorated before the browser paints (no raw frame) */ }
    var ctl0 = dlg.querySelector('.nx-sum .nx-ctl'); if (ctl0) dlg.insertBefore(ctl0, body);
    [].slice.call(dlg.querySelectorAll('.nx-sum, .nx-acts, .nx-top')).forEach(function (n) { n.remove(); });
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
    if (lotSec) {
      /* the lots table: expiry as 01/2028 (like the table), a plain word instead of «—» in the status column, grouped numbers */
      var hh0 = [].slice.call(lotSec.querySelectorAll('thead th')).map(function (th) { return th.textContent.trim(); }), si0 = hh0.indexOf('الحالة'), xi0 = hh0.indexOf('الصلاحية');
      [].slice.call(lotSec.querySelectorAll('tbody tr')).forEach(function (tr) {
        [].slice.call(tr.children).forEach(function (c, i) {
          if (i === xi0 && !c.__nxE) { c.__nxE = 1; var e4 = exp4(c.textContent); if (e4 !== c.textContent) c.textContent = e4; }
          else if (i === si0 && c.textContent.trim() === '—' && !c.querySelector('*')) { c.textContent = T('ساري', 'Valid'); c.classList.add('nx-stok'); }
          else if (c.classList.contains('num') && !c.__nxG) { c.__nxG = 1; var g = gn(c.textContent); if (g !== c.textContent && !c.querySelector('*')) c.textContent = g; }
        });
      });
      exp = exp4(exp);
    }
    var lotsN = lotSec ? lotSec.querySelectorAll('tbody tr').length : 0, balTxt = gn(onhand ? onhand.textContent.trim() : '—');
    var sum = d.createElement('div'); sum.className = 'nx-sum';
    var nsEl = dlg.querySelector('[data-ic-notsale]'), nsTxt = nsEl ? nsEl.textContent.trim() : ''; /* R63: expired / recalled stock sits beside the sellable balance with the same words as the list */
    sum.innerHTML = '<span>' + T('الرصيد:', 'Balance:') + '<b dir="ltr">' + E(balTxt) + '</b></span>' + (nsTxt ? '<span class="nx-ns">' + E(nsTxt) + '</span>' : '') + '<span>' + T('أقرب صلاحية:', 'Nearest expiry:') + '<b dir="ltr">' + E(exp || T('مش معروفة', 'unknown')) + '</b></span>' + (lotsN ? '' : '<small>' + T('الرصيد ده مش متسجل بتشغيلات', 'No lots recorded') + '</small>');
    body.insertBefore(sum, body.firstChild); ctlMove(dlg);
    /* R51: while a form is open the save/cancel buttons live in a bar BELOW the scrolling area (always whole, never scrolled to) and a quiet line says where lots/movement went */
    [].slice.call(dlg.querySelectorAll('.nova-ic-body>.nx-hid')).forEach(function (n) { n.remove(); });
    var wsec = dlg.querySelector('#nova-ic-adj-sec, #nova-ic-edit-sec');
    if (!wsec) [].slice.call(dlg.querySelectorAll(':scope>.nx-fbar')).forEach(function (n) { n.remove(); });
    if (wsec) {
      var bt = wsec.querySelector('.nova-ic-adj-btns'), fm0 = wsec.querySelector('form');
      if (bt) { if (fm0 && fm0.id) [].slice.call(bt.querySelectorAll('[type=submit]')).forEach(function (b0) { b0.setAttribute('form', fm0.id); }); bt.classList.add('nx-fbar'); dlg.appendChild(bt); }
      var hn = d.createElement('p'); hn.className = 'nx-hid'; hn.textContent = T('التشغيلات والحركة بيرجعوا بعد الحفظ أو الإلغاء', 'Lots and movement come back after saving or cancelling'); body.appendChild(hn);
    }
    /* R57 (Nova): the primary action sits at the same side in EVERY state of the window: «عدّل الكمية» is the green button at the start (right) of the bottom bar, like «حفظ» in the form bars; only «تعديل الصنف» stays in the top block */
    var code0 = codeOf(dlg), rec0 = code0 ? lastAdj(code0) : null;
    if (!working && adj && edt) {
      var acts = d.createElement('div'); acts.className = 'nx-acts';
      var e2 = d.createElement('button'); e2.type = 'button'; e2.className = 'btn btn-secondary nx-e'; e2.textContent = T('تعديل الصنف', 'Edit item'); e2.addEventListener('click', function () { edt.click(); });
      acts.appendChild(e2); body.insertBefore(acts, sum.nextSibling);
      adj.hidden = false; adj.removeAttribute('aria-hidden'); adj.classList.add('nx-padj'); adj.textContent = T('عدّل الكمية', 'Adjust quantity'); edt.hidden = true; edt.setAttribute('aria-hidden', 'true');
      /* the permanent undo names the item, the quantity and the direction; it lives in the bottom bar after «طباعة الكارت» so no other button moves when it appears */
      var fa = foot.querySelector('.nova-ic-actions');
      if (fa) { var u2 = d.createElement('button'); u2.type = 'button'; u2.className = 'btn btn-secondary nx-undo2'; /* R60: the undo slot is ALWAYS there (invisible and disabled until there is something to undo) so no other footer button ever moves */
        if (rec0) { var dsc = adjDesc(rec0, code0, dlg), ul = T('تراجع عن ', 'Undo ') + dsc.what + ' ' + dsc.short; u2.title = T('تراجع عن ', 'Undo ') + dsc.what + ' ' + dsc.name; u2.innerHTML = ICU + '<span class="nx-u2t">' + E(ul) + '</span>'; u2.addEventListener('click', function () { undoAdj(rec0, code0, u2, true); }); }
        else { u2.classList.add('nx-ph'); u2.disabled = true; u2.tabIndex = -1; u2.setAttribute('aria-hidden', 'true'); u2.innerHTML = ICU + '<span class="nx-u2t">' + T('تراجع', 'Undo') + '</span>'; }
        [].slice.call(fa.querySelectorAll('.nx-undo2')).forEach(function (o) { o.remove(); }); fa.appendChild(u2); }
    }
    /* R54: balance + the routine button are ONE block pinned at the top of the window body, so opening the movement book never scrolls them away */
    var tp = d.createElement('div'); tp.className = 'nx-top'; body.insertBefore(tp, sum); tp.appendChild(sum); var ac0 = body.querySelector(':scope>.nx-acts'); if (ac0) tp.appendChild(ac0);
    /* R57: the saved / undo / error banner never takes room inside the window: the source banner is hidden and a floating copy sits above the window (bannerPass) */
    var bn = dlg.querySelector('.nova-ic-banner-ok');
    if (bn && /اتسجلت التسوية/.test(bn.textContent)) { var cd = codeOf(dlg), rc = cd ? lastAdj(cd) : null; if (rc) { if (!sessLast || sessLast.rec.id !== rc.id) sessLast = { rec: rc, code: cd, at: Date.now() }; clearDrafts(cd, 'nova-ic-adj-sec'); } }
    if (bn && /تم حفظ تعديلات الصنف/.test(bn.textContent)) clearDrafts(codeOf(dlg), 'nova-ic-edit-sec');
    if (bn && !bn.__nxR) { bn.__nxR = 1; var ff = $('novaFilter'); if (w.__novaProdInc) { try { w.__novaProdInc(ff ? ff.value : ''); } catch (e) {} } }
    if (!bn && pendingMsg) { var pb = d.createElement('div'); pb.className = 'nova-ic-banner nova-ic-banner-ok'; pb.setAttribute('role', 'status'); var oh2 = dlg.querySelector('[data-ic-onhand]'); pb.textContent = pendingMsg.replace('{bal}', oh2 ? gn(oh2.textContent.trim()) : '—'); pendingMsg = ''; body.insertBefore(pb, body.firstChild); }
    /* the movement book is folded */
    if (ledSec) {
      var det = d.createElement('details'); det.className = 'nx-led'; var sm = d.createElement('summary'); sm.textContent = T('حركة الصنف', 'Item movement'); det.appendChild(sm);
      var neg = [].slice.call(ledSec.querySelectorAll('tbody tr')).some(function (tr) { var c = tr.lastElementChild; return !!c && /^[-\u2212]\s*\d/.test(c.textContent.trim()); });
      var nt = d.createElement('p'); nt.className = 'nx-ln'; nt.textContent = T('لو ظهر رصيد بالسالب هنا ممكن يكون لأن رصيد البداية لسه ما اتسجلش — اعمل جرد.', 'A negative balance here can mean the opening stock was never recorded — do a stock count.');
      while (ledSec.firstChild) { var ch = ledSec.firstChild; if (ch.tagName === 'H3') { ledSec.removeChild(ch); continue; } det.appendChild(ch); }
      if (neg) det.insertBefore(nt, det.children[1] || null);
      var ck0 = det.querySelector('.nova-ic-check'), cv0 = ck0 ? [].map.call(ck0.querySelectorAll('strong'), function (x) { return x.textContent.trim(); }) : []; if (ck0 && cv0.length === 2 && cv0[0] === cv0[1]) ck0.classList.add('nx-eq');
      var cc0 = codeOf(dlg); if (ledState && ledState.code === cc0 && ledState.open) det.open = true;
      ledSec.className = ''; ledSec.appendChild(det); ledSec.parentNode.insertBefore(det, ledSec); ledSec.remove();
    }
    if (dlg.__nxW != null) {
      var wv = dlg.__nxW; dlg.__nxW = null; dlg.scrollTop = 0; body.scrollTop = typeof wv === 'object' ? wv.top : wv;
      if (typeof wv === 'object' && wv.an) { var rows = rowsOf(body), same = rows.filter(function (t) { return rowTxt(t) === wv.an.txt; }), tr = same[Math.max(0, same.length - 1 - wv.an.nth)]; if (tr) body.scrollTop += (tr.getBoundingClientRect().top - body.getBoundingClientRect().top) - wv.an.off; }
      setTimeout(function () { fitRows(body, dlg); }, 60);
    } else setTimeout(function () { fitRows(body, dlg); }, 80);
    if (body.querySelector('details.nx-led[open]')) setTimeout(ledShow, 120);
  }
  /* R56 (Nova): «إلغاء» on «تعديل الصنف» goes back to the plain item view (the window stays open) — the app's own cancel runs, nothing is intercepted here */
  /* no movement/lot row is ever left half-cut at the bottom edge of the window */
  var keepTop = null, fitBusy = false;
  function rowTxt(t) { return t.textContent.replace(/\s+/g, ' ').trim(); }
  function rowsOf(body) { return [].slice.call(body.querySelectorAll('details.nx-led tbody tr')).filter(function (t) { return !t.closest('details:not([open])') && t.offsetParent; }); }
  /* the first movement/lot row fully in view, remembered by its text and its distance from the window top — so the same row stays where it was even when the banner/form above changes height */
  function anchorOf(body) {
    if (body.scrollTop <= 8) return null;
    var br = body.getBoundingClientRect(), bn = body.querySelector('.nova-ic-banner'), lo = br.top + (bn ? bn.getBoundingClientRect().height : 0), rows = rowsOf(body), i, r, txt, nth;
    for (i = 0; i < rows.length; i++) { r = rows[i].getBoundingClientRect(); if (r.height && r.top >= lo - 1 && r.bottom <= br.bottom + 1) { txt = rowTxt(rows[i]); nth = rows.slice(i + 1).filter(function (t) { return rowTxt(t) === txt; }).length; /* newest movements are added on top, so count identical rows from the bottom */ return { txt: txt, nth: nth, off: r.top - br.top }; } }
    return null;
  }
  function fitRows(body, dlg) {
    if (fitBusy || !body.isConnected) return; var foot = dlg.querySelector('.nova-ic-foot'), lim = body.getBoundingClientRect().bottom;
    if (foot) lim = Math.min(lim, foot.getBoundingClientRect().top);
    var rows = [].slice.call(body.querySelectorAll('tbody tr')), i, r, tr, st = body.scrollTop;
    for (i = 0; i < rows.length; i++) {
      tr = rows[i]; if (tr.closest('details:not([open])') || !tr.offsetParent) continue; r = tr.getBoundingClientRect();
      if (!(r.height && r.top < lim - 1 && r.bottom > lim + 1)) continue;
      var dn = r.bottom - lim, up = lim - r.top, mx = body.scrollHeight - body.clientHeight, okDn = st + dn <= mx + 1, okUp = st - up >= 0;
      fitBusy = true; setTimeout(function () { fitBusy = false; }, 260);
      /* nearest whole-row position by scrolling; at the very top (stats strip, banner) we never scroll them away — the window gives up the cut row's visible part at its bottom instead */
      if (okUp && (up <= dn || !okDn)) body.scrollTop = st - up;
      else if (okDn && (st > 14 || st + dn <= 14)) body.scrollTop = st + dn;
      else body.style.marginBottom = Math.ceil(lim - r.top) + 'px';
      return;
    }
  }
  d.addEventListener('click', function (e) {
    var t = e.target && e.target.closest ? e.target.closest('.nx-q,.nx-e,[data-ic-act="open-adj"],[data-ic-act="open-edit"]') : null; if (!t) return;
    var dlg = t.closest('.nova-ic-dialog'), b = dlg && dlg.querySelector('.nova-ic-body'); if (b) keepTop = { code: codeOf(dlg), top: b.scrollTop, an: anchorOf(b), at: Date.now() };
  }, true);
  /* the controlled-drug row: the note is only offered once the item is ticked «مراقب» */
  function ctlMove(dlg) { var row = dlg.querySelector(':scope>.nx-ctl'), sm = dlg.querySelector('.nx-sum'); if (row && sm) sm.appendChild(row); }
  function ctlPass() {
    var dlg = d.querySelector('.nova-ic-dialog'); if (!dlg) return;
    var cb = dlg.querySelector('input[type=checkbox]'); if (!cb) return;
    var row = cb.closest('label') ? cb.closest('label').parentNode : cb.parentNode, note = row && row.querySelector('input[type=text]');
    if (!row || row.__nx8) { if (note && cb) note.hidden = !cb.checked; ctlMove(dlg); return; }
    row.__nx8 = 1; row.classList.add('nx-ctl'); ctlMove(dlg); if (note) { note.hidden = !cb.checked; cb.addEventListener('change', function () { note.hidden = !cb.checked; if (cb.checked) { try { note.focus(); } catch (e) {} } }); }
  }

  /* the add-item window: the expiry month is typed as month/year — say so in Arabic under the field */
  function npPass() {
    var ex = $('novaNpExp'); if (!ex || ex.__nxH) return; ex.__nxH = 1; ex.setAttribute('dir', d.documentElement.dir === 'ltr' ? 'ltr' : 'rtl');
    var h = d.createElement('small'); h.className = 'nx-np-h'; h.textContent = T('شهر/سنة — مثال: 03/2028', 'Month/year — e.g. 03/2028');
    ex.parentNode.appendChild(h); ex.setAttribute('aria-describedby', 'nxNpH'); h.id = 'nxNpH';
  }

  /* ---------- the count page ---------- */
  function costOn() { try { return !!K() && !K().blind('reports'); } catch (e) { return false; } }
  function openCnt() { var l = J('nova-rx-stock-count-v1', []); return Array.isArray(l) && l.some(function (x) { return x && !x.closedAt && !x.cancelledAt; }); }
  function cntPass() {
    var sec = $('novaStockCount'); if (!sec || sec.__nx8c === sec.innerHTML.length + '' + costOn()) return;
    sec.classList.add('nx-cnt');
    var list = J('nova-rx-stock-count-v1', []); if (!Array.isArray(list)) list = [];
    var closed = list.filter(function (s) { return s && s.closedAt && !s.cancelledAt; }).sort(function (a, b) { return String(b.closedAt).localeCompare(String(a.closedAt)); }), last = closed[0];
    var items = 0, net = null, when = '—', by = '';
    if (last) { var seen = {}; (last.lines || []).forEach(function (ln) { if (ln.counted !== null && ln.counted !== undefined && !seen[ln.key]) { seen[ln.key] = 1; items++; } }); net = last.summary ? last.summary.netCost : null; try { when = w.NovaFmt && w.NovaFmt.formatDateTime ? w.NovaFmt.formatDateTime(new Date(last.closedAt)) : String(last.closedAt).slice(0, 10); } catch (e) { when = String(last.closedAt).slice(0, 10); } by = last.by || ''; }
    var old = sec.querySelector('.nx-ls, .nx-steps'); [].slice.call(sec.querySelectorAll('.nx-ls, .nx-steps')).forEach(function (n) { n.remove(); });
    var ls = d.createElement('div'); ls.className = 'nx-ls';
    ls.innerHTML = '<div><small>' + T('آخر جرد', 'Last count') + '</small><b>' + E(last ? when : T('لسه ما حصلش', 'none yet')) + '</b><span>' + E(by) + '</span></div>'
      + '<div><small>' + T('أصناف اتعدّت', 'Items counted') + '</small><b dir="ltr">' + (last ? items : '—') + '</b><span>' + T('في آخر جرد', 'in the last count') + '</span></div>'
      + '<div><small>' + T('فرق التكلفة', 'Cost difference') + '</small><b dir="ltr">' + (last && net != null ? (costOn() ? (net > 0 ? '+' : '') + net : T('مخفي', 'Hidden')) : '—') + '</b><span>' + (last ? (costOn() ? T('ج.م', 'EGP') : T('بيظهر باعتماد الحسابات', 'shown with the accounts approval')) : T('هيظهر بعد أول جرد', 'shown after the first count')) + '</span></div>';
    var rep = sec.querySelector('.nsc-reports'), st = d.createElement('div'); st.className = 'nx-steps';
    st.innerHTML = T('<span><b>1</b> اضغط «ابدأ جرد جديد» وعدّ الرف بإيدك.</span><span><b>2</b> قارن اللي عدّيته بالرصيد في البرنامج.</span><span><b>3</b> أكّد الفروق — بتتسجل وبتتصلّح بعد التأكيد.</span>', '<span><b>1</b> Press «Start a new count» and count the shelf by hand.</span><span><b>2</b> Compare with the stock in the program.</span><span><b>3</b> Confirm the differences — they are recorded and fixed after you confirm.</span>');
    var oc = null; list.forEach(function (x) { if (x && !x.closedAt && !x.cancelledAt && !oc) oc = x; });
    if (oc) { /* R65 (Nova): an open count exists: the label says «continue», step 1 says it, and starting a new one is a separate explicit button */
      st.firstChild.innerHTML = oc.lockedAt ? T('<b>١</b> فيه جرد اتقفل عدّه — اضغط «مراجعة الفروق» وأكّدها.', '<b>1</b> A count is locked — press «Review the differences» and confirm.') : T('<b>١</b> فيه جرد مفتوح — اضغط «كمّل الجرد المفتوح» وكمّل العدّ.', '<b>1</b> A count is open — press «Continue the open count» and carry on.');
      var ac = sec.querySelector('.nsc-actions');
      if (ac && !ac.querySelector('[data-nx-newcount]')) { var nb = d.createElement('button'); nb.type = 'button'; nb.className = 'btn nsc-btn'; nb.setAttribute('data-nx-newcount', '1'); nb.textContent = T('ابدأ جرد جديد (يلغي المفتوح)', 'Start a new count (cancels the open one)'); ac.insertBefore(nb, ac.querySelector('.nsc-cancel-btn')); }
    }
    var intro = sec.querySelector('.nsc-intro');
    if (rep) { sec.insertBefore(ls, rep); if (!closed.length || true) sec.insertBefore(st, rep); } else { sec.appendChild(ls); sec.appendChild(st); }
    if (intro && /ابدأ/.test(st.textContent)) intro.style.display = 'none';
    sec.__nx8c = sec.innerHTML.length + '' + costOn();
  }

  /* ---------- R57 (Nova, fast cashier): floating banner, drafts, keyboard ---------- */
  function bnrPlace(el, dlg) { var r = dlg.getBoundingClientRect(); el.style.left = Math.round(r.left) + 'px'; el.style.width = Math.round(r.width) + 'px'; var h = el.offsetHeight, up = Math.round(r.top - h - 6); /* R61 (Nova): the message sits BELOW the window when it fits, so it never covers the top navigation / search / filters; above only when there is no room below */ el.style.top = (r.bottom + h + 10 <= innerHeight ? Math.round(r.bottom + 6) : Math.max(4, up)) + 'px'; }
  function bnrNote(txt, kind) {
    var dlg = d.querySelector('.nova-ic-dialog'), bd = dlg && dlg.parentNode; if (!bd) return;
    [].slice.call(bd.querySelectorAll(':scope>.nx-bnr-note')).forEach(function (n) { n.remove(); });
    var el = d.createElement('div'); el.className = 'nx-bnr nx-bnr-note nx-bnr-' + (kind || 'info'); el.setAttribute('role', 'status'); el.innerHTML = '<span class="nx-bnr-t">' + E(txt) + '</span>'; bd.appendChild(el); bnrPlace(el, dlg);
    setTimeout(function () { if (el.isConnected) el.remove(); }, 9000);
  }
  /* R58 (Nova): with no window open the confirmation is a strip over the top navigation bar (clicks pass through it) — never over the search, a button or table rows */
  var qnT = 0;
  function quietNote(txt) {
    var el = $('nxQuiet'); if (!el) { el = d.createElement('div'); el.id = 'nxQuiet'; el.className = 'nx-qn'; el.setAttribute('role', 'status'); d.body.appendChild(el); }
    /* R62 (Nova): the note sits at the bottom centre over the content — never over the navigation row, the search or the filters, and it never takes a click */
    el.textContent = txt; el.hidden = false; clearTimeout(qnT); qnT = setTimeout(function () { el.hidden = true; }, 9000);
  }
  var bnrLast = null;
  function bannerPass() {
    var dlg = d.querySelector('.nova-ic-dialog');
    if (!dlg) {
      /* R61 (Nova): a save followed by an immediate close still gets its complete confirmation (the window's own copy is gone), with the undo hint — only while that undo is still the live one */
      if (bnrLast && Date.now() - bnrLast.at < 9000 && sessLast && sessLast.rec && sessLast.rec.id === bnrLast.id) { quietNote(bnrLast.text + T(' — Ctrl+Z للتراجع', ' — Ctrl+Z to undo')); }
      bnrLast = null; [].slice.call(d.querySelectorAll('.nx-bnr')).forEach(function (n) { n.remove(); }); return; }
    var bd = dlg.parentNode, src = dlg.querySelector('.nova-ic-body>.nova-ic-banner');
    [].slice.call(bd.querySelectorAll(':scope>.nx-bnr:not(.nx-bnr-note)')).forEach(function (n) { if (!src || src.__nxF !== n) { if (!src) n.remove(); } else bnrPlace(n, dlg); });
    [].slice.call(bd.querySelectorAll(':scope>.nx-bnr-note')).forEach(function (n) { bnrPlace(n, dlg); });
    if (!src || src.__nxF) return;
    var ok = !/banner-err/.test(src.className), raw = src.textContent.trim(), code = codeOf(dlg), msg = raw, rc = null;
    [].slice.call(bd.querySelectorAll(':scope>.nx-bnr-note')).forEach(function (n) { n.remove(); }); /* one message at a time */
    var el = d.createElement('div'); el.className = 'nx-bnr ' + (ok ? 'nx-bnr-ok' : 'nx-bnr-err'); el.setAttribute('role', ok ? 'status' : 'alert'); src.__nxF = el;
    if (ok && /اتسجلت التسوية/.test(raw)) { rc = code ? lastAdj(code) : null; if (rc) { var ds = adjDesc(rc, code, dlg), oh = dlg.querySelector('[data-ic-onhand]'); msg = T('اتسجل ', 'Recorded ') + ds.what + (ds.inn ? T(' في ', ' in ') : T(' من ', ' of ')) + ds.name + T(' — الرصيد ', ' — balance ') + (oh ? gn(oh.textContent.trim()) : '—'); } }
    el.innerHTML = '<span class="nx-bnr-t">' + E(msg) + '</span>'; bnrLast = ok && rc ? { text: msg, at: Date.now(), id: rc.id } : null;
    /* R61 (Nova): the window's footer already offers the undo — the message does not repeat it */
    bd.appendChild(el); bnrPlace(el, dlg);
    if (ok) setTimeout(function () { if (el.isConnected) el.remove(); }, 9000);
  }
  /* what was typed in an open panel is kept when Esc closes only that panel (one layer per Esc) and is put back when the panel is opened again */
  var drafts = {}, restoring = false; try { drafts = JSON.parse(sessionStorage.getItem('nx-drafts') || '{}') || {}; } catch (e) { drafts = {}; }
  function saveDrafts() { try { sessionStorage.setItem('nx-drafts', JSON.stringify(drafts)); } catch (e) {} }
  function clearDrafts(code, secId) { Object.keys(drafts).forEach(function (k) { if (k.indexOf(code + '|') === 0 && (!secId || k === code + '|' + secId)) delete drafts[k]; }); saveDrafts(); }
  function formDraft(sec) {
    var f = sec.querySelector('form'); if (!f) return null; var vals = {}, dirty = false;
    [].slice.call(f.elements).forEach(function (el) {
      if (!el.id || /^(submit|button|reset)$/.test(el.type)) return;
      var ch = false;
      if (el.tagName === 'SELECT') { var di = 0; [].forEach.call(el.options, function (o, i) { if (o.defaultSelected) di = i; }); ch = el.selectedIndex !== di; }
      else if (el.type === 'checkbox' || el.type === 'radio') { ch = el.checked !== el.defaultChecked; }
      else ch = el.value !== el.defaultValue;
      vals[el.id] = el.type === 'checkbox' ? el.checked : el.value; if (ch) dirty = true;
    });
    return dirty ? { vals: vals } : null;
  }
  function restoreDraft(sec, dr) {
    var f = sec.querySelector('form'); if (!f || !dr) return;
    restoring = true; try {
    Object.keys(dr.vals).sort(function (a, b) { return /-dir$/.test(a) ? -1 : /-dir$/.test(b) ? 1 : 0; }).forEach(function (id) { var el = d.getElementById(id); if (!el || !f.contains(el)) return; if (el.type === 'checkbox') el.checked = !!dr.vals[id]; else el.value = dr.vals[id]; if (el.tagName === 'SELECT') el.dispatchEvent(new Event('change', { bubbles: true })); });
    } finally { restoring = false; }
  }
  function escLayer(dlg) {
    var sec = dlg.querySelector('#nova-ic-adj-sec, #nova-ic-edit-sec'); if (!sec) return false;
    var btn = dlg.querySelector('[data-ic-act="cancel-adj"],[data-ic-act="cancel-edit"]'); if (!btn) return false;
    var dr = formDraft(sec), dk = codeOf(dlg) + '|' + sec.id; if (dr) drafts[dk] = dr; else delete drafts[dk]; saveDrafts();
    var adjM = sec.id === 'nova-ic-adj-sec', qv = sec.querySelector('#nova-ic-qty'), dv = sec.querySelector('#nova-ic-dir');
    escFlag = 1; try { btn.click(); } finally { escFlag = 0; }
    if (dr) bnrNote(adjM ? T('اتحفظت مسودة التسوية (' + (dv && dv.value === 'in' ? 'زيادة ' : 'نقص ') + gn(qv ? qv.value : '') + ') — اضغط «عدّل الكمية» وكمّل', 'Adjustment draft kept (' + (dv && dv.value === 'in' ? 'increase ' : 'decrease ') + gn(qv ? qv.value : '') + ') — press «Adjust quantity» to continue') : T('اتحفظت تعديلات الصنف اللي كتبتها — اضغط «تعديل الصنف» وكمّل', 'Your item edits are kept — press «Edit item» to continue'), 'info');
    return true;
  }
  function rowsAll() { return [].slice.call(d.querySelectorAll('#novaRows tr.nova-row-focus')).filter(function (r) { return !!r.querySelector('td.pc-bar') && r.getClientRects().length; }); }
  function rowCode(r) { var c = r.querySelector('td.pc-bar'); return c ? c.textContent.trim() : ''; }
  function markSel() {
    var hit = false; rowsAll().forEach(function (r) { var on = !!selCode && rowCode(r) === selCode; if (on) hit = true; if (r.classList.contains('nx-rsel') !== on) r.classList.toggle('nx-rsel', on); if (on) r.setAttribute('aria-selected', 'true'); else r.removeAttribute('aria-selected'); });
    if (selCode && !hit) selCode = '';
  }
  function showRow(r) {
    if (!r) return; try { r.scrollIntoView({ block: 'nearest' }); } catch (e) {}
    var th = d.querySelector('.nova-prod-panel thead'), tb = th ? th.getBoundingClientRect().bottom : 0, rr = r.getBoundingClientRect(); if (rr.top < tb + 1) { var sc = r.closest('.nova-tbl-scroll'), v = $('novaPageView'), box = sc && sc.scrollHeight > sc.clientHeight ? sc : v; if (box) box.scrollTop -= (tb + 2 - rr.top); }
  }
  function openRow(r) { var c = rowCode(r); if (c && w.novaItemCard && w.novaItemCard.open) w.novaItemCard.open(c); }
  d.addEventListener('keydown', function (e) {
    var t = e.target, k = e.key;
    if (k === 'Escape') {
      var dlgE = d.querySelector('.nova-ic-dialog'), cfE = $('nxConfirm'), dpE = $('nxDupModal');
      if (dlgE && !(cfE && !cfE.hidden) && !(dpE && !dpE.hidden) && escLayer(dlgE)) { e.preventDefault(); e.stopImmediatePropagation(); return; }
    }
    if (t && t.id === 'novaFilter' && invOn() && !d.querySelector('.nova-ic-dialog') && !e.isComposing && !e.ctrlKey && !e.metaKey && !e.altKey) {
      if (k === 'ArrowDown' || k === 'ArrowUp') {
        var rs = rowsAll(); if (!rs.length) return; var ix = -1; rs.forEach(function (r, i) { if (selCode && rowCode(r) === selCode) ix = i; });
        ix = k === 'ArrowDown' ? (ix < 0 ? 0 : Math.min(ix + 1, rs.length - 1)) : (ix < 0 ? rs.length - 1 : Math.max(ix - 1, 0));
        selCode = rowCode(rs[ix]); e.preventDefault(); e.stopImmediatePropagation(); markSel(); showRow(rs[ix]); return;
      }
      if (k === 'Enter') {
        e.preventDefault(); e.stopImmediatePropagation(); var rs2 = rowsAll(), pick = null; rs2.forEach(function (r) { if (selCode && rowCode(r) === selCode) pick = r; }); if (!pick && rs2.length && (rs2.length === 1 || String(t.value || '').trim())) pick = rs2[0]; /* R58: no arrow selection → Enter opens the FIRST visible result (known balance first); opening only, nothing is added */
        if (pick) openRow(pick); return;
      }
    }
    /* Ctrl+Z undoes the last stock change of this session (also after the window closed and the banner went), unless you are typing in a field AFTER that change */
    if ((e.ctrlKey || e.metaKey) && !e.shiftKey && !e.altKey && (k === 'z' || k === 'Z') && invOn() && sessLast) {
      var rec = lastAdj(sessLast.code); if (!rec || rec.id !== sessLast.rec.id) { sessLast = null; return; }
      var inField = !!(t && /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName) && !/^(checkbox|radio|button|submit)$/.test(t.type || '')), inWin = !!(inField && t.closest && t.closest('.nova-ic-dialog'));
      if (inWin || (inField && lastTypeAt > sessLast.at)) return;
      e.preventDefault(); e.stopImmediatePropagation(); undoAdj(rec, sessLast.code, null, d.querySelector('.nova-ic-dialog') ? true : 'quiet');
    }
  }, true);
  d.addEventListener('input', function (e) {
    var t = e.target; if (!t || !/^(INPUT|TEXTAREA)$/.test(t.tagName)) return; lastTypeAt = Date.now();
    if (t.id !== 'novaFilter' || !invOn()) return; selCode = '';
    /* typing a search switches the active filter off (the «الكل» chip lights up) so the matches show at once */
    if (String(t.value || '').trim()) { var act = d.querySelector('#novaStockChips .nova-stock-chip.active'); if (act && act.getAttribute('data-stock-filter') !== 'all') { var all = d.querySelector('#novaStockChips [data-stock-filter=all]'); if (all) { var a0 = t.selectionStart, b0 = t.selectionEnd; all.click(); try { t.focus({ preventScroll: true }); t.setSelectionRange(a0, b0); } catch (er) {} } } }
  }, true);
  d.addEventListener('click', function (e) { var c = e.target && e.target.closest ? e.target.closest('[data-ic-act="cancel-adj"],[data-ic-act="cancel-edit"]') : null; if (c && !escFlag) { var dl = c.closest('.nova-ic-dialog'); if (dl) clearDrafts(codeOf(dl), c.getAttribute('data-ic-act') === 'cancel-adj' ? 'nova-ic-adj-sec' : 'nova-ic-edit-sec'); } }, true);
  /* R58: what is typed in a panel is kept as it is typed, so it survives Esc, a closed window and a reload (cleared only by a save or an explicit cancel) */
  function liveDraft(e) { if (restoring) return; var t = e.target, sec = t && t.closest ? t.closest('#nova-ic-adj-sec, #nova-ic-edit-sec') : null, dl = sec && sec.closest('.nova-ic-dialog'); if (!sec || !dl) return; var k = codeOf(dl) + '|' + sec.id, dr = formDraft(sec); if (dr) drafts[k] = dr; else delete drafts[k]; saveDrafts(); }
  d.addEventListener('input', liveDraft, true); d.addEventListener('change', liveDraft, true);

  /* ---------- wiring ---------- */
  var pend = 0;
  function sched() { if (!pend) pend = requestAnimationFrame(function () { pend = 0; try { pass(); } catch (e) { w.__nx608err = String(e && e.stack || e); /* decoration must never break the page */ } }); }
  function pass() {
    css();
    if (invOn()) { railPass(); stickPass(); emptyPass(); markSel(); }
    itemPass(); bannerPass(); winFit(); ledFit(); ctlPass(); cntPass(); npPass(); npWhy(); catPass(); impPass(); if (invOn()) menuPass(); if (invOn()) { expPass(); packPass(); numPass(); colPass(); sortHint(); namePass(); enFit(); knownPass(); navPass(true); } else { var sh0 = $('nxSortHint'); if (sh0) sh0.hidden = true; navPass(false); }
    var dlgNow = d.querySelector('.nova-ic-dialog');
    if (dlgNow) { hadDlg = true; if (ledT) { clearTimeout(ledT); ledT = 0; } }
    else {
      if (ledState && !ledT) ledT = setTimeout(function () { ledT = 0; if (!d.querySelector('.nova-ic-dialog')) ledState = null; }, 1200);
      if (hadDlg) { hadDlg = false; setTimeout(function () { if (d.querySelector('.nova-ic-dialog') || !invOn()) return; var m = $('nxDupModal'), cf = $('nxConfirm'); if ((m && !m.hidden) || (cf && !cf.hidden) || d.querySelector('#novaProductModal')) return; var ae = d.activeElement, tn = ae && ae.tagName; if (ae && ae !== d.body && ae !== d.documentElement && /^(INPUT|TEXTAREA|SELECT)$/.test(tn)) return; var f = $('novaFilter'); if (f) { try { f.focus({ preventScroll: true }); } catch (e) {} } }, 350); }
    }
  }
  function allFilter() { var a = d.querySelector('#novaStockChips [data-stock-filter=all]'); if (a && !a.classList.contains('active')) a.click(); }
  var okRecall = null;
  function confirmRecall(btn) {
    var m = $('nxConfirm'); if (!m) { m = d.createElement('div'); m.id = 'nxConfirm'; m.hidden = true; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); d.body.appendChild(m); }
    var lot = btn.getAttribute('data-ic-recall') || '';
    m.innerHTML = '<div class="nx-cm"><h2>' + E(T('سحب التشغيلة ', 'Recall lot ')) + '<bdi dir="ltr">' + E(lot) + '</bdi>؟</h2><p>' + E(T('هتتعلّم مسحوبة وممنوع بيعها. عدد العملاء اللي اشتروا منها بيظهر، والأسماء والموبايلات في «قايمة الاستدعاء» بعد اعتماد الحسابات. تقدر تلغي السحب بعدين.', 'The lot is marked recalled and blocked from sale. Only the number of customers who bought it is shown; names and phones are in the recall list after the accounts approval. You can cancel the recall later.')) + '</p><div class="nx-cb"><button type="button" class="nx-red" data-nx-cok>' + E(T('أيوه، اسحب', 'Yes, recall')) + '</button><button type="button" data-nx-cno>' + E(T('إلغاء', 'Cancel')) + '</button></div></div>';
    m.hidden = false; okRecall = btn; var f = m.querySelector('[data-nx-cno]'); if (f) f.focus();
  }
  d.addEventListener('click', function (e) {
    var t = e.target; if (!t || !t.closest) return;
    var rb = t.closest('[data-ic-recall]');
    if (rb && !rb.__nxOk) { e.preventDefault(); e.stopImmediatePropagation(); confirmRecall(rb); return; }
    if (t.closest('[data-nx-cok]')) { var b0 = okRecall; var mm = $('nxConfirm'); if (mm) mm.hidden = true; okRecall = null; if (b0 && b0.isConnected) { b0.__nxOk = 1; b0.click(); } return; }
    if (t.closest('[data-nx-cno]') || t.id === 'nxConfirm') { var m2 = $('nxConfirm'); if (m2) m2.hidden = true; okRecall = null; return; }
    var mb = t.closest('#nxMgBtn'); if (mb) { var r = d.querySelector('.inv-rail'); menuOpen(!(r && r.classList.contains('nx-mg-open'))); return; }
    var it = t.closest('.inv-rail .inv-mg button'); if (it) { if (it.id === 'nxMgDup') { openDup(); } setTimeout(function () { menuOpen(false); }, 0); return; }
    if (t.closest('#nxDupBadge')) { openDup(); return; }
    var ob = t.closest('[data-nx-open]'); if (ob) { var oc = ob.getAttribute('data-nx-open'), on = ob.getAttribute('data-nx-name') || ''; closeDup(); if (!(oc && w.novaItemCard && w.novaItemCard.open && w.novaItemCard.open(oc)) && !openByName(on)) { var fq = $('novaFilter'); if (fq) { fq.value = on; fq.dispatchEvent(new Event('input', { bubbles: true })); } } return; }
    if (t.closest('#nxDupModal .nx-dx') || (t.id === 'nxDupModal')) { closeDup(); return; }
    if (t.closest('#novaFilterClear')) { setTimeout(allFilter, 40); }
    if (t.closest('[data-nx-all]')) { allFilter(); return; }
    if (t.closest('[data-nx-clear]')) { setTimeout(allFilter, 40); var cb = $('novaFilterClear'); if (cb && !cb.hidden) cb.click(); else { var fi = $('novaFilter'); if (fi) { fi.value = ''; fi.dispatchEvent(new Event('input', { bubbles: true })); fi.focus(); } } return; }
    if (t.closest('[data-nx-add]')) { var ab = $('novaAddProductBtn'); if (ab) ab.click(); return; }
    if (t.closest('[data-nx-pick]')) { var ac = d.querySelector('#novaStockChips [data-stock-filter=all]'); if (ac) ac.click(); setTimeout(function () { var fi = $('novaFilter'); if (fi) fi.focus(); }, 80); return; }
    if (t.closest('[data-nx-newcount]')) { var cb = d.querySelector('#novaStockCount .nsc-cancel-btn'); if (cb) { w.__nxNewCount = 1; cb.click(); } return; } /* R65: new count = cancel the open one first (its own reason dialog) */
    if (t.closest('[data-nx-count]')) { var c = d.querySelector('[data-inv-tool="novaStockCount"]'); if (c) c.click(); else if (K() && K().door && K().blind('tools')) K().door('tools').then(function (ok) { if (ok && w.novaTools && w.novaTools.open) w.novaTools.open('novaStockCount'); }); else if (w.novaTools && w.novaTools.open) w.novaTools.open('novaStockCount'); return; }
    if (t.closest('#nxApRenew')) { if (K() && K().renew) K().renew().then(function () { sched(); }); return; }
    if (t.closest('#nxApLock')) { try { if (w.novaSwitchPage) w.novaSwitchPage('sale'); } catch (er) {} setTimeout(function () { if (K() && K().lock) K().lock('products'); sched(); }, 60); return; } /* R96 (Nova): «قفل» on the stock page locks the STOCK door (stock, purchase price, margin, tools) only — the Orders approval stays */
    if (!t.closest('#novaInvMg') && !t.closest('#nxMgBtn') && !t.closest('.nova-search-wrap') && d.querySelector('.inv-rail.nx-mg-open')) menuOpen(false); /* R60: the search keeps working while the strip is open */
  }, true);
  d.addEventListener('toggle', function (e) {
    var t = e.target; if (!t || !t.classList || !t.classList.contains('nx-led')) return; var dl = t.closest('.nova-ic-dialog'); if (!dl) return;
    ledState = { code: codeOf(dl), open: t.open }; if (t.open) setTimeout(ledShow, 30); else ledFit();
  }, true);
  d.addEventListener('keydown', function (e) { if (e.key === 'Escape') { var m3 = $('nxConfirm'); if (m3 && !m3.hidden) { m3.hidden = true; okRecall = null; e.stopPropagation(); } closeDup(); menuOpen(false); } }, true);
  d.addEventListener('input', function (e) { if (e.target && e.target.id === 'novaFilter') sched(); });
  d.addEventListener('change', function (e) { if (e.target && e.target.closest && e.target.closest('.nova-ic-dialog')) sched(); });
  /* ---------- R63 (owner of the pharmacy): reasons, archive, the stock log, and no dead buttons ---------- */
  var NPW = ['من أين جاء الصنف / الرصيد؟ (مطلوب)', 'Where did the item / stock come from? (required)'];
  function npWhy() { /* the add-item window asks for the source / reason of the item and its opening stock */
    var ok = $('novaNpOk'), pk = $('novaNpPack'); if (!ok || !pk || $('nxNpWhy')) return;
    var st = pk.getAttribute('style') || '', er = $('novaNpErr'); if (!er) return;
    var lb = d.createElement('label'); lb.setAttribute('for', 'nxNpWhy'); lb.textContent = T(NPW[0], NPW[1]);
    var inp = d.createElement('input'); inp.id = 'nxNpWhy'; inp.type = 'text'; inp.maxLength = 120; inp.autocomplete = 'off'; inp.setAttribute('style', st); inp.placeholder = T('مثال: جرد أول مرة / فاتورة المورد رقم … / صنف جديد من الشركة', 'e.g. first count / supplier invoice … / new item from the company');
    er.parentNode.insertBefore(lb, er); er.parentNode.insertBefore(inp, er);
    /* R69 (Nova): the category and the shelf are two fields; an extra barcode (at least one) can be written right under the main barcode */
    var cat = $('novaNpCat'), cl = cat && d.querySelector('label[for=novaNpCat]'), bc = $('novaNpBarcode');
    if (cat && cl && cl.textContent.indexOf('اختياري') < 0) { cl.textContent = T('التصنيف (اختياري)', 'Category (optional)'); cat.placeholder = T('مثال: مسكنات', 'e.g. Analgesics'); }
    if (bc && !$('nxNpAlt')) { var al = d.createElement('label'); al.setAttribute('for', 'nxNpAlt'); al.textContent = T('باركود إضافي (اختياري)', 'Extra barcode (optional)'); var ai = d.createElement('input'); ai.id = 'nxNpAlt'; ai.type = 'text'; ai.dir = 'ltr'; ai.maxLength = 64; ai.inputMode = 'numeric'; ai.setAttribute('style', st); ai.placeholder = T('باركود تاني لنفس الصنف', 'A second barcode for the same item'); bc.parentNode.insertBefore(al, bc.nextSibling); bc.parentNode.insertBefore(ai, al.nextSibling); }
  }
  function npAltClash(code) { var c = String(code || '').replace(/\D/g, ''), hit = ''; if (!c) return ''; try { (w.NOVA_DEMO.products || []).forEach(function (q) { if (hit || !q) return; var own = [q.barcode, q.gtin].concat(Array.isArray(q.barcodes) ? q.barcodes : []); if (own.some(function (x) { return x != null && String(x) === c; })) hit = q.name || c; }); } catch (e) { /* none */ } return hit; }
  function npShort() { var y = $('nxNpWhy'); return !!($('novaNpOk') && y && (String(y.value || '').trim().length < 3)); }
  function npBlock(e, msg) { var y = $('nxNpWhy'), er = $('novaNpErr'); if (er) er.textContent = msg || T('اكتب السبب / المصدر (3 حروف على الأقل).', 'Write the reason / source (at least 3 characters).'); if (y && !msg) { y.setAttribute('aria-invalid', 'true'); y.focus(); } e.preventDefault(); e.stopImmediatePropagation(); }
  d.addEventListener('click', function (e) { if (!e.target || !e.target.closest || !e.target.closest('#novaNpOk')) return; if (K() && K().shiftOk && !K().shiftOk()) { npBlock(e, T('مفيش وردية مفتوحة باسم الكاشير: افتح الوردية الأول.', 'No open shift with the cashier name: open the shift first.')); return; } if (npShort()) { npBlock(e); return; } var ax = $('nxNpAlt'), ab = $('novaNpBarcode'), ah = ax ? npAltClash(ax.value) : ''; if (ax && !ah && ab && String(ax.value || '').replace(/\D/g, '') && String(ax.value).replace(/\D/g, '') === String(ab.value || '').replace(/\D/g, '')) ah = T('نفس الباركود الأساسي', 'the main barcode itself'); if (ah) { npBlock(e, T('الباركود الإضافي مستخدم بالفعل لصنف «', 'The extra barcode already belongs to «') + ah + T('» — اكتب غيره أو سيبه فاضي.', '» — write another or leave it empty.')); return; } var qe = $('novaNpQty'), xe = $('novaNpExp'); if (qe && (Number(qe.value) || 0) > 0 && xe && !String(xe.value || '')) { e.preventDefault(); e.stopImmediatePropagation(); npBlock(e, T('الصلاحية إجبارية مع الرصيد الافتتاحي: اكتب تاريخ الصلاحية.', 'An expiry date is required with an opening balance: enter it.')); try { xe.setAttribute('aria-invalid', 'true'); xe.focus(); } catch (_) {} } }, true);
  d.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target && /^(novaNp|nxNpWhy)/.test(e.target.id || '') && e.target.id !== 'novaNpOk' && npShort()) npBlock(e); }, true);
  function catPass() {
    var api = w.novaCatalogApi; if (!api || api.__nx63 || typeof api.addItem !== 'function') return; api.__nx63 = 1;
    var oa = api.addItem;
    api.addItem = function (input) {
      var y = $('nxNpWhy'), wv = y ? String(y.value || '').trim() : '', qe = $('novaNpQty'), xe = $('novaNpExp'), qv = qe ? Number(qe.value) || 0 : (Number(input && input.stock) || 0), xv = xe ? String(xe.value || '') : '';
      if ($('novaNpOk') && qv > 0 && wv.length < 3) return { ok: false, error: 'reason', message: T('رصيد افتتاحي من غير مصدر / سبب مكتوب مش بيتحفظ.', 'An opening balance without a written source / reason is not saved.') }; /* R64: closed at the data layer too */
      if ($('novaNpOk') && qv > 0 && !xv) return { ok: false, error: 'expiry', message: T('الصلاحية إجبارية مع الرصيد الافتتاحي.', 'An expiry date is required with an opening balance.') }; /* R65 */
      var res = oa.apply(this, arguments);
      try { if (res && res.ok && $('novaNpOk')) { var sh = $('nxNpShelf'), sv = sh ? String(sh.value || '').trim() : '', av = $('nxNpAlt') ? String($('nxNpAlt').value || '').replace(/\D/g, '') : '', rk = String(res.item.id || res.item.barcode); if (sv && w.novaItemLimits) w.novaItemLimits.set(w.novaStock && w.novaStock.keyOf ? w.novaStock.keyOf(res.item) : rk, { shelf: sv }); if (av && w.novaAltBarcodes) w.novaAltBarcodes.add(rk, av); } } catch (e) { /* the item is saved; the extras can be added from its card */ }
      try { if (res && res.ok && K() && K().ev) { var it = res.item || {}, k = w.novaStock && w.novaStock.keyOf ? w.novaStock.keyOf(it) : String(it.barcode || it.id || ''); K().ev('icreate', { item: it.name || (input && input.name) || '', key: k, why: wv, amount: Number(it.price) > 0 ? Number(it.price) : null, chg: (qv > 0 ? T('رصيد افتتاحي ', 'Opening stock ') + qv + (xv ? T(' · صلاحية ', ' · expiry ') + xv : '') : T('بدون رصيد افتتاحي', 'No opening stock')) + T(' · السعر ', ' · price ') + (Number(it.price) || 0).toFixed(2) }); } } catch (e) { /* the log never blocks the save */ }
      return res;
    };
  }
  function impPass() { /* the import window: its confirm button needs the server; on this preview it is replaced by one clear note (no disabled button that looks broken) */
    var ok = $('novaImpOk'); if (!ok || ok.__nxNa) return; var box = ok.parentNode && ok.parentNode.parentNode; if (!box || !/فعّل اتصال الخادم|server connection/i.test(box.textContent)) return;
    ok.__nxNa = 1; ok.hidden = true; ok.style.setProperty('display', 'none', 'important'); var rt = $('novaImpRetry'); if (rt) { rt.hidden = true; rt.style.setProperty('display', 'none', 'important'); }
    var n = d.createElement('p'); n.id = 'nxImpNA'; n.setAttribute('role', 'note'); n.textContent = T('الاستيراد الفعلي مش متاح في نسخة المعاينة دي: محتاج ربط بالخادم وحساب مسجّل. اختيار الملف والمعاينة شغالين، لكن مفيش تأكيد استيراد هنا.', 'Real import is not available in this preview: it needs the server and a signed-in account. Choosing a file and the preview work; there is no confirm here.');
    ok.parentNode.insertBefore(n, ok.parentNode.firstChild);
  }
  function menuPass() { /* «مؤرشف» + «سجل المخزون» in the stock menu */
    var links = d.querySelector('.inv-rail .inv-mg .inv-links'); if (!links || !K() || !K().archived) return;
    var n = K().archived().length, a = $('nxMgArch'), l = $('nxMgLog');
    if (!a) {
      var h = d.createElement('div'); h.className = 'nx-mg-h'; h.textContent = T('الأرشيف والسجل', 'Archive & log'); links.appendChild(h);
      a = d.createElement('button'); a.type = 'button'; a.id = 'nxMgArch'; a.className = 'inv-link'; a.setAttribute('data-nx-i', '1'); links.appendChild(a);
      l = d.createElement('button'); l.type = 'button'; l.id = 'nxMgLog'; l.className = 'inv-link'; l.setAttribute('data-nx-i', '1'); l.textContent = T('سجل المخزون', 'Stock log'); links.appendChild(l);
      var xe = d.createElement('button'); xe.type = 'button'; xe.id = 'nxMgExp'; xe.className = 'inv-link'; xe.setAttribute('data-nx-i', '1'); xe.textContent = T('تصدير المخزون', 'Export stock'); links.appendChild(xe);
    }
    var tx = T('مؤرشف', 'Archived') + ' (' + n + ')'; if (a.textContent !== tx) a.textContent = tx;
    var tsw = $('nxShowTest'), tar = $('nxArchTest'); if ((tsw || tar) && !$('nxMgTH')) { /* R72 (Nova #10): the test-item controls live in the management menu — same function, off the main screen */
      var th = d.createElement('div'); th.className = 'nx-mg-h'; th.id = 'nxMgTH'; th.textContent = T('أصناف الاختبار', 'Test items'); links.appendChild(th);
      [tsw, tar].forEach(function (b) { if (!b) return; b.classList.remove('nx-xt'); b.classList.add('inv-link'); b.setAttribute('data-nx-i', '1'); links.appendChild(b); });
    }
    if (!$('nxMgCat')) { /* R70 (Nova #5): bulk categorise / supplier, next to the import */
      var cb = d.createElement('button'); cb.type = 'button'; cb.id = 'nxMgCat'; cb.className = 'inv-link'; cb.setAttribute('data-nx-i', '1'); cb.textContent = T('تصنيف جماعي (تصنيف / مورد)', 'Bulk categorise (category / supplier)');
      var ib = $('novaImportProductsBtn'); if (ib && ib.parentNode === links) links.insertBefore(cb, ib.nextSibling); else links.appendChild(cb);
    }
  }
  (function () { /* every print that starts from the stock screen (item card, barcodes, shelf labels) is one line in the stock log */
    var op = w.print; if (typeof op !== 'function' || op.__nx63) return;
    var np = function () { try { if (invOn() && K() && K().ev) { var dlg = d.querySelector('.nova-ic-dialog'), tt = dlg && dlg.querySelector('.nova-ic-title'); K().ev('iprint', { item: tt ? T('كارت صنف: ', 'Item card: ') + tt.textContent.trim() : T('طباعة من شاشة المخزون (باركود / ملصقات الرف)', 'Print from the stock screen (barcodes / shelf labels)'), chg: T('طباعة', 'Print') }); } } catch (e) { /* the log never blocks printing */ } return op.apply(this, arguments); };
    np.__nx63 = 1; w.print = np;
  })();
  function dupModal() { var m = $('nxDupModal'); if (!m) { m = d.createElement('div'); m.id = 'nxDupModal'; m.setAttribute('role', 'dialog'); m.setAttribute('aria-modal', 'true'); d.body.appendChild(m); } return m; }
  function openArch() {
    if (!K() || !K().archived) return; var L = K().archived(), m = dupModal(); m.setAttribute('aria-label', T('مؤرشف', 'Archived'));
    var rows = L.map(function (r) {
      var at = ''; try { at = w.NovaFmt.formatDateTime(new Date(r.at)); } catch (e) { at = ''; }
      return '<div class="nx-di"><div class="nx-dn"><b>' + E(r.name) + '</b><small dir="ltr">' + E(r.barcode || T('بدون باركود', 'no barcode')) + '</small><small>' + E(at) + ' · ' + E(r.by || '—') + ' · ' + T('معتمد: ', 'Approved: ') + E(r.ap || '—') + (r.unv ? T(' (غير متحقق)', ' (unverified)') : '') + ' · ' + T('السبب: ', 'Reason: ') + E(r.why || '—') + '</small></div><button type="button" class="nx-do" data-nx-rest="' + E(r.id) + '">' + T('استرجاع', 'Restore') + '</button></div>';
    }).join('');
    m.innerHTML = '<div class="nx-dm"><h2>' + T('مؤرشف', 'Archived') + ' (' + L.length + ')</h2><p>' + T('أصناف مش بتتباع ومش بتظهر في بحث البيع ولا قايمة المخزون. السجل والحركة محفوظين. الاسترجاع باعتماد المخزون وسبب، وبيتسجل.', 'Items that are not sold and not in the sale search or the stock list. History is kept. Restoring needs the stock approval and a reason, and is logged.') + '</p>' + (rows || '<p>' + T('مفيش أصناف مؤرشفة.', 'Nothing archived.') + '</p>') + '<button type="button" class="nx-dx">' + T('رجوع', 'Back') + '</button></div>';
    m.hidden = false; var x = m.querySelector('.nx-dx'); if (x) x.focus();
  }
  d.addEventListener('input', function (e) { if (e.target && e.target.id === 'novaFilter' && d.querySelector('.inv-rail.nx-mg-open')) menuOpen(false); }, true); /* R67: typing a search closes the management menu — the result rows are never left under it */
  d.addEventListener('click', function (e) {
    var t = e.target; if (!t || !t.closest) return;
    if (t.closest('#novaInventoryPurchase') && K() && K().ev) K().ev('recv', { item: T('قراءة فاتورة مشتريات', 'Purchase invoice reading'), chg: T('فتح شاشة قراءة الفاتورة', 'Opened the invoice reading screen') });
    if (t.closest('#nxMgArch')) { e.stopImmediatePropagation(); setTimeout(function () { menuOpen(false); }, 0); openArch(); return; }
    if (t.closest('#novaImportProductsBtn') && w.novaStockTools && w.novaStockTools.importDlg) { e.stopImmediatePropagation(); e.preventDefault(); setTimeout(function () { menuOpen(false); }, 0); w.novaStockTools.importDlg(); return; }
    if (t.closest('#nxMgCat') && w.novaStockTools && w.novaStockTools.catDlg) { e.stopImmediatePropagation(); setTimeout(function () { menuOpen(false); }, 0); w.novaStockTools.catDlg(); return; }
    if (t.closest('#nxMgExp') && w.novaStockTools && w.novaStockTools.exportDlg) { e.stopImmediatePropagation(); setTimeout(function () { menuOpen(false); }, 0); w.novaStockTools.exportDlg(); return; }
    if (t.closest('#nxMgExp')) { e.stopImmediatePropagation(); setTimeout(function () { menuOpen(false); }, 0); if (w.novaExcelExport && w.novaExcelExport.exportStockNoCost) w.novaExcelExport.exportStockNoCost(); return; }
    if (t.closest('#nxMgLog')) { e.stopImmediatePropagation(); setTimeout(function () { menuOpen(false); }, 0); if (K() && K().openLog) K().openLog('inv'); return; }
    var rb = t.closest('[data-nx-rest]'); if (rb) {
      var id = rb.getAttribute('data-nx-rest'), rec = (K().archived() || []).filter(function (r) { return String(r.id) === String(id); })[0]; if (!rec) return;
      K().act({ title: T('استرجاع صنف من الأرشيف', 'Restore an archived item'), msg: rec.name + '\n' + T('هيرجع للبيع ولقايمة المخزون، وبيتسجل مين رجّعه وليه.', 'It goes back on sale and into the stock list; who restored it and why is logged.'), label: T('سبب الاسترجاع (لازم يتكتب)', 'Reason for restoring (required)'), presets: ['اتأرشف بالغلط', 'رجع للتعامل'], ok: T('استرجاع', 'Restore') }).then(function (r) {
        if (!r) return; if (K().restore(id, r.why)) { K().toast(T('اترجّع الصنف: ', 'Item restored: ') + rec.name); openArch(); sched(); } else K().toast(T('تعذر الاسترجاع.', 'Could not restore.'));
      });
    }
  }, true);

  /* R71 (Nova #9): ONE fixed place for the toast on the stock screen — bottom centre, click-through, gone by itself. The page keeps a free band under its last row so the last controls (labels list…) can always scroll clear of it, and the stock value / action buttons at the top are never under it. */
  CSS += 'html body[data-active-page="products"] #toastContainer:not(#nx0):not(#nx1):not(#nx2):not(#nx3){position:fixed!important;top:auto!important;bottom:18px!important;left:50%!important;right:auto!important;transform:translateX(-50%)!important;width:max-content!important;max-width:min(560px,calc(100vw - 28px))!important;pointer-events:none!important;z-index:2147483000!important}';
  w.__nxToastSlot = function () { /* kept for older callers: the place is fixed now */ };

  (function boot() {
    var tries = 0, iv = setInterval(function () { try { css(); sched(); } catch (e) { /* retried */ } if (++tries > 40) clearInterval(iv); }, 1000);
    function watch() { var v = $('novaPageView'); if (v) new MutationObserver(sched).observe(v, { childList: true, subtree: true }); }
    watch(); new MutationObserver(sched).observe(d.body, { childList: true }); new MutationObserver(sched).observe(d.body, { attributes: true, attributeFilter: ['data-active-page'] });
    sched();
  })();
})();
