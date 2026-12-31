/* R136 (fan-boy 4 of 4, Accounts — look, feel, speed of the screen only). Lazy block that sits beside the accounts code (611/613), no money logic:
   1. a title («الحسابات») and one visual hierarchy: the numbers are the hero, backup / export / log / print are quiet;
   2. a centred content column with a computed width, cards sized to their content (no white space inside a card);
   3. the same hero search (title + 48px search + a 44px clear ×) on customers, invoices and suppliers;
   4. the comparison next to its number; ≥44px share buttons that carry a visible name; no orphan fragments (UUID, file size);
   5. an action button in every empty / zero-result state; the activity log fits the screen, closes visibly, and searches;
   6. a reserved banner slot on the customers list (zero movement); one clear undo in the accounts, focus back to the place of work.
   Vanilla JS. */
(function () {
  'use strict';
  var w = window, d = document;
  if (w.parent !== w || w.__nx614) return; w.__nx614 = 1;
  var en = function () { try { return localStorage.getItem('nova-rx-language') === 'en'; } catch (e) { return false; } };
  var T = function (a, e) { return en() ? e : a; };
  var E = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
  var $ = function (s, r) { return (r || d).querySelector(s); }, $$ = function (s, r) { return [].slice.call((r || d).querySelectorAll(s)); };
  var U = ':not(#a#a#a#a#a#a#a#a#a)';
  var pg = function () { return d.body ? d.body.dataset.activePage || '' : ''; };
  var PV = 'html body #novaPageView.nx-frame';
  var RPP = 'html body[data-active-page=reports] #novaPageView.nx-frame:not([data-rsec=exp]):not([data-rsec=sup]):not([data-rsec=inc]):not([data-rsec=swap])';
  var RPS = function (k) { return 'html body[data-active-page=reports] #novaPageView.nx-frame[data-rsec=' + k + ']'; };

  /* ---------------------------------------------------------------- CSS */
  var css = [];
  function c(sel, body) { css.push(sel.split(',').map(function (x) { if (x.indexOf('#a#a#a') >= 0) return x; var m = /(::[a-z-]+)$/.exec(x); return m ? x.slice(0, m.index) + U + m[1] : x + U; }).join(',') + '{' + body + '}'); }
  var RP = 'html body[data-active-page=reports] #novaPageView.nx-frame', CP = 'html body[data-active-page=customers] #novaPageView.nx-frame', IP = 'html body[data-active-page=invoices] #novaPageView.nx-frame';
  /* 2. one centred column (the same on every accounts screen; at 1366 the column is the whole width so nothing changes there) */
  /* R219 3: this column (rail 280px on the side) is the DESKTOP frame (app/520 draws it at >=801px only) — on a phone the page keeps its own stacked layout, nothing is squeezed to 82px */
  cm('(min-width:801px)', function () { [RP, CP, IP].forEach(function (P) {
    c(P, 'padding-left:max(14px,calc((100vw - 280px - 1240px)/2))!important;padding-right:calc(280px + max(14px,calc((100vw - 280px - 1240px)/2)))!important');
    c(P.replace('html body', 'html:not([dir=rtl]) body'), 'padding-right:max(14px,calc((100vw - 280px - 1240px)/2))!important;padding-left:calc(280px + max(14px,calc((100vw - 280px - 1240px)/2)))!important');
  }); });
  /* 1. the title row of the accounts + quiet secondary actions */
  c('#nxAcctBar' + U, 'display:flex;align-items:center;gap:10px;flex-wrap:nowrap;margin:0 0 6px!important;padding:0!important;border:0!important;border-radius:0!important;background:transparent!important');
  c('#nxAcctBar .nx-acct-title' + U, 'margin:0;flex:none;font:800 28px/1.2 Cairo,sans-serif;color:var(--nx-text-main,#16202b)');
  c('#nxAcctBar .nx-acct-title small' + U, 'font:600 15px Cairo,sans-serif;color:#2f3b47;margin-inline-start:14px;padding-inline-start:14px;border-inline-start:2px solid #b7c2cd;vertical-align:middle');
  c('#nxAcctBar .nx-ab-bk' + U, 'flex:1 1 auto;min-width:0;font-size:13px!important;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis');
  c('#nxAcctBar .btn' + U, 'flex:none;min-height:44px;padding:0 12px!important;font-size:13px!important;font-weight:600!important;background:transparent!important;border:1px solid transparent!important;color:#41505f!important;box-shadow:none!important');
  c('#nxAcctBar .btn:hover' + U, 'background:#eef1f5!important;border-color:#dde2e8!important');
  c(RP + ' .nx-acts>.nx-act' + U, 'background:transparent!important;border:1px solid transparent!important;color:#41505f!important;font-size:14px!important;font-weight:600!important;box-shadow:none!important;justify-content:flex-start!important');
  c(RP + ' .nx-acts>.nx-act:hover' + U, 'background:#eef1f5!important;border-color:#dde2e8!important');
  c(RP + ' #novaPrintDay' + U, 'height:44px!important;min-height:44px!important');
  c(RP + ' #novaPrintDay svg' + U, 'width:16px!important;height:16px!important');
  c(RP + ' .nx-rail .nx-rep-link' + U, 'font-size:13px!important;color:#3d4955!important');
  c(RP + ' .nx-rail .rep-grp' + U, 'font-size:12px;font-weight:800;color:#3d4955;letter-spacing:.2px');
  c(RP + ' .nx-rail .rep-secs>.nx-item.active' + U, 'font-weight:800!important');
  /* the period: ONE quiet segmented control */
  c(RPP + ' .rep-top' + U, 'display:inline-flex!important;align-items:center;gap:2px;padding:3px;border-radius:12px;background:#eef1f5;width:max-content!important;max-width:100%!important;margin:0 0 12px!important;margin-inline-end:auto!important;margin-inline-start:0!important');
  c(RP + ' .rep-top .rep-pill' + U, 'height:44px!important;min-height:44px!important;padding:0 16px!important;background:transparent!important;border:0!important;border-radius:10px!important;color:#41505f!important;font-weight:600!important;box-shadow:none!important');
  c(RP + ' .rep-top .rep-pill.active' + U, 'background:#fff!important;color:#0a5f8c!important;font-weight:800!important;box-shadow:0 1px 3px rgba(20,30,40,.18)!important');
  /* hero KPIs: the three numbers that matter are big, the rest are one quiet strip */
  c(RP + ' #novaKpiPeriod .nova-kpis' + U, 'display:grid!important;grid-template-columns:repeat(12,minmax(0,1fr))!important;gap:10px!important;align-items:stretch');
  c(RP + ' #novaKpiPeriod .nova-kpi' + U, 'order:2!important;grid-column:span 3!important;min-height:0!important;height:auto!important;padding:10px 14px!important;border-radius:12px;background:#f6f8fa!important;border:1px solid #e6eaef!important;box-shadow:none!important');
  c(RP + ' #novaKpiPeriod .nova-kpi strong' + U, 'font-size:18px!important;font-weight:800');
  c(RP + ' #novaKpiPeriod .nova-kpi[data-kpi=net],' + RP + ' #novaKpiPeriod .nova-kpi[data-kpi=sales],' + RP + ' #novaKpiPeriod .nova-kpi[data-kpi=profit]' + U, 'order:1!important;grid-column:span 4!important;padding:16px 20px!important;background:#fff!important;border:1px solid #cfd8e1!important');
  c(RP + ' #novaKpiPeriod .nova-kpi[data-kpi=net] strong,' + RP + ' #novaKpiPeriod .nova-kpi[data-kpi=sales] strong,' + RP + ' #novaKpiPeriod .nova-kpi[data-kpi=profit] strong' + U, 'font-size:34px!important;line-height:1.2');
  c(RP + ' #novaKpiPeriod .nova-kpi small' + U, 'font-size:13px!important');
  /* 4. the comparison sits next to its number: label + figure on one line, the previous value and the change right under it */
  c('.nx-ccs', 'grid-template-columns:repeat(3,minmax(0,1fr))!important;gap:12px!important');
  c('.nx-cc', 'grid-template-columns:minmax(0,1fr) auto minmax(0,1fr)!important;grid-template-rows:auto auto!important;justify-content:stretch;align-items:center;gap:2px 12px!important;min-width:0;padding:10px 16px!important');
  c('.nx-cc>span', 'grid-column:1;grid-row:1;align-self:end');
  c('.nx-cc>em', 'grid-column:1!important;grid-row:2;justify-self:start;white-space:nowrap;align-self:start');
  c('.nx-cc>b', 'grid-column:2;grid-row:1/span 2;justify-self:center;font-size:24px!important');
  c('.nx-cc>i' + U, 'grid-column:3;grid-row:1/span 2;justify-self:end!important;white-space:nowrap');
  c('.nx-cc b', 'font-size:24px!important');
  c('.nx-cc i' + U, 'align-self:center!important;text-align:end!important');
  c('.nx-cc i' + U + '::before', 'content:"' + T('قبلها ', 'before ') + '"');
  /* dead space: cards are as tall as their content, side by side where they fit */
  c(RPS('sales') + '>.nova-rep-bento' + U, 'display:grid!important;grid-template-columns:repeat(auto-fit,minmax(480px,1fr))!important;align-items:stretch!important;gap:12px');
  c(RP + ' .nova-rep-bento>#novaTopSellers' + U, 'grid-column:1/-1');
  c(RP + ' .nova-rep-bento>.nova-panel' + U, 'min-height:0!important;height:auto!important');
  c('#npsStatusMsg:empty' + U, 'display:none');
  c(RP + ' #novaProfitSlow,' + RP + ' #novaPharmacySwaps,' + RP + ' #novaExpensesSection,' + RP + ' #novaSupplierAccountsSection' + U, 'height:auto!important;min-height:0!important');
  /* the lists: the white box is as tall as its rows (never taller), the rest of the page stays the page */
  c(CP + '>.nova-panel' + U, 'margin-top:0!important');
  c(IP + ' .nova-inv-panel' + U, 'margin-top:0!important');
  c(CP + '>.nova-panel.nx-fill' + U, 'height:auto!important;max-height:var(--nx-fill-max,calc(100dvh - 190px))!important');
  c(IP + ' .nova-inv-panel' + U, 'height:auto!important;min-height:0!important');
  /* 3. the same hero (title + search) on customers, invoices and suppliers */
  c('.nx-hs' + U, 'display:flex!important;align-items:center;flex-wrap:nowrap!important;gap:16px!important;height:48px;min-height:48px;margin:0 0 12px!important;padding:0!important;border:0!important;background:transparent!important');
  c('.nx-hs>h1,.nx-hs>h2,.nx-hs>div>h1' + U, 'margin:0!important;padding:0!important;flex:0 0 auto;white-space:nowrap;min-width:112px;text-align:start;font:800 24px/1.2 Cairo,sans-serif!important;color:var(--nx-text-main,#16202b)!important');
  c('.nx-hs>div:first-child' + U, 'flex:0 0 auto!important;min-width:112px!important;padding:0!important;margin:0!important');
  c('.nx-hs .nova-search-wrap,.nx-hs .nx-hs-find' + U, 'position:relative;flex:0 1 560px!important;width:auto!important;max-width:560px!important;min-width:240px;height:48px!important');
  c('.nx-hs input:not([type=checkbox]):not([type=radio])' + U, 'width:100%!important;max-width:none!important;height:48px!important;min-height:48px!important;padding:0 16px 0 52px!important;box-sizing:border-box;border:1.5px solid #aeb9c4!important;border-radius:12px!important;background:#fff!important;color:#16202b;font:600 15px Cairo,sans-serif!important');
  c('.nx-hs input' + U + '::-webkit-search-cancel-button', 'display:none');
  c('.nx-hs .nx-clr,.nx-hs .nsa-sup-clr' + U, 'position:absolute!important;inset-inline-end:2px!important;inset-inline-start:auto!important;top:2px!important;width:44px!important;height:44px!important;min-width:44px;padding:0;border:0;border-radius:10px;background:#eef1f5;color:#1d2a36;font:700 20px/1 Cairo,sans-serif;cursor:pointer');
  c('.nx-hs .nx-clr[hidden],.nx-hs .nsa-sup-clr[hidden]' + U, 'display:none!important');
  c('.nx-hs .nx-clr:hover,.nx-hs .nsa-sup-clr:hover' + U, 'background:#dde2e8');
  c('form.nx-hs>.btn' + U, 'display:none!important');
  /* suppliers: the section is a hero row + one white card (toolbar + table) */
  c(RPS('sup') + '>#novaSupplierAccountsSection' + U, 'display:flex!important;flex-direction:column;padding:0!important;border:0!important;background:transparent!important;box-shadow:none!important;overflow:visible');
  c('#novaSupplierAccountsSection>.nsa-hero' + U, 'order:-2');
  c('#novaSupplierAccountsSection>.nsa-header' + U, 'display:none!important');
  c('#novaSupplierAccountsSection>:not(.nsa-hero):not(.nsa-toolbar):not(.nsa-table-wrap)' + U, 'align-self:flex-start;max-width:100%');
  c('#novaSupplierAccountsSection [data-nsa-showtest]' + U, 'width:auto;min-height:44px;padding:0 16px');
  c('#novaSupplierAccountsSection .nsa-toolbar' + U, 'background:#fff;border:1px solid #e2e6ec;border-bottom:0;border-radius:12px 12px 0 0;padding:10px 14px;margin:0');
  c('#novaSupplierAccountsSection .nsa-table-wrap' + U, 'background:#fff;border:1px solid #e2e6ec;border-radius:0 0 12px 12px;max-height:none');
    c(RPS('sup') + U, 'display:flex!important;flex-direction:column');
  c(RPS('sup') + '>#novaSupplierAccountsSection' + U, 'order:1');
  c(RPS('sup') + '>#nxAcctBar' + U, 'order:2;margin-top:12px!important');
  c(RPS('sup') + ' #nxAcctBar .nx-acct-title' + U, 'display:none');
  /* 5. small things */
  c('.nsa-more>summary .nsa-chev' + U, 'display:inline-block;width:7px;height:7px;margin-inline-start:8px;border-right:2px solid currentColor;border-bottom:2px solid currentColor;transform:translateY(-2px) rotate(45deg)');
  c('.nx-emp-act' + U, 'margin-top:12px;display:flex;justify-content:center');
  c('.nx-emp-act .btn' + U, 'min-height:44px;padding:0 20px');
  c('.nsa-noresult td' + U, 'text-align:center');
  c('.rep-share .rep-share-btn' + U, 'display:inline-flex;align-items:center;gap:6px;min-width:44px;height:44px;padding:0 12px;border-radius:10px;font:600 13px Cairo,sans-serif;white-space:nowrap');
  c('.rep-share .nx-sh-t,.rep-share .rep-share-btn', 'font:600 13px Cairo,sans-serif;color:#2f3b47!important;opacity:1!important');
  c('.nx-nw' + U, 'white-space:nowrap!important;unicode-bidi:isolate');
  c('.nx-uuid' + U, 'white-space:nowrap!important;font:600 12px/1.4 ui-monospace,Menlo,Consolas,monospace;unicode-bidi:isolate;letter-spacing:0');
  c(RP + ' #novaExpensesSection tbody td' + U, 'vertical-align:middle');
  c('#novaExpensesSection table', 'table-layout:auto!important;width:100%');
  c('#novaExpensesSection tbody td:nth-child(5)', 'white-space:nowrap;max-width:300px');
  c('#novaExpensesSection tbody td:nth-child(5) .nsa-badge', 'display:inline-block;vertical-align:middle;margin-inline-end:8px');
  c('#novaExpensesSection tbody td:nth-child(5) .nsa-1l', 'display:inline-block;vertical-align:middle;max-width:calc(100% - 110px)');
  c('#novaExpensesSection table th:last-child,#novaExpensesSection table td:last-child', 'width:1%;white-space:nowrap');
  c('#novaExpensesSection [data-nsa-noact]' + U, 'font-size:13px;white-space:nowrap');
  /* 7. the activity log: fits the screen, the close button is always visible, the lines can be searched */
  c('html body #nxActLog .nx-al-card' + U, 'display:flex!important;flex-direction:column;max-height:calc(100dvh - 32px)!important;overflow:hidden!important;padding-bottom:12px');
  c('html body #nxActLog .nx-al-body' + U, 'flex:1 1 auto;min-height:0;overflow:auto');
  c('html body #nxActLog .nx-al-x' + U, 'flex:none;margin-top:10px!important;align-self:stretch;min-height:44px');
  c('html body #nxActLog .nx-al-q' + U, 'display:flex;gap:8px;align-items:center;margin:6px 0;flex:none');
  c('html body #nxActLog .nx-al-q input' + U, 'flex:1;min-height:44px;padding:0 14px;border-radius:10px;border:1px solid #4a5560;background:#0e1115;color:#e6edf3;font:600 15px Cairo,sans-serif');
  c('html body #nxActLog .nx-al-q small' + U, 'flex:none;color:#c6d0da;font-size:13px');
  c('#nxActLog td,#nxActLog th' + U, 'vertical-align:top');
  /* 8. the customers banner slot: the banner never pushes the list (it sits below it, in a reserved strip) */
  c(CP + '>.nova-dup-slot' + U, 'order:5;margin:8px 0 0!important');
  c(CP + ':has(>.nova-dup-slot)' + U, 'display:flex!important;flex-direction:column;gap:0!important');
  c(CP + ':has(>.nova-dup-slot)>*' + U, 'order:1');
  c(CP + ':has(>.nova-dup-slot)>.nova-dup-slot' + U, 'order:5');
  c(CP + ':has(>.nova-dup-slot)>.nx-rail' + U, 'order:0');
  c(CP + ' .nova-dup-txt' + U, 'min-width:0');
  c('#novaCustChips .nx-tnote' + U, 'display:flex;flex-direction:column;align-items:stretch;gap:8px');
  c('#novaCustChips .nx-tnote button' + U, 'align-self:flex-start;min-height:44px');
  /* 9. the undo place */
  c('#nxUndoBtn' + U, 'display:inline-flex;align-items:center;gap:8px;min-height:44px;max-width:360px;padding:0 14px;border-radius:10px;border:1px solid #c9a54a;background:#fff8e6;color:#4a3300;font:700 13px Cairo,sans-serif;cursor:pointer;flex:none');
  c('#nxUndoBtn[disabled]' + U, 'opacity:1!important;border-color:#c5ccd4;background:#eef1f5;color:#3d4955!important;cursor:default;font-weight:600');
  c('#nxUndoBtn[disabled] span,#nxUndoBtn[disabled] small', 'color:#3d4955!important;opacity:1!important');
  c('#nxUndoBtn .nx-u-t' + U, 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap;min-width:0');
  c('#nxUndoBtn small' + U, 'font-weight:600;opacity:.8');
  function addCss() {
    if ($('#nx614css')) return; var s = d.createElement('style'); s.id = 'nx614css'; s.textContent = css.join('\n'); d.head.appendChild(s);
  }

  /* ---------------------------------------------------------------- 1 / 3: title rows + clear buttons */
  /* ================================================================ R137 */
  /* 2: every symbol that a font may not carry is drawn (a mask), the character stays in the text for screen readers */
  function gUri(path, filled) { return 'url("data:image/svg+xml,' + encodeURIComponent("<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' " + (filled ? "fill='black'" : "fill='none' stroke='black' stroke-width='2.4' stroke-linecap='round' stroke-linejoin='round'") + "><path d='" + path + "'/></svg>") + '")'; }
  var GP = { up: ['M12 5l8 13H4z', 1], dn: ['M12 19L4 6h16z', 1], undo: ['M9 14L4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11'], back: ['M19 12H5M11 6l-6 6 6 6'], fwd: ['M5 12h14M13 6l6 6-6 6'], warn: ['M12 3L2.5 20h19L12 3zM12 10v4.5M12 17.5v.01'], ok: ['M5 12.5l4.5 4.5L19 7.5'], x: ['M6 6l12 12M18 6L6 18'] };
  c('.nx-g', 'display:inline-block;width:.95em;height:.95em;vertical-align:-.14em;text-indent:300%;overflow:hidden;white-space:nowrap;background-color:currentColor!important;-webkit-mask:var(--g) center/contain no-repeat;mask:var(--g) center/contain no-repeat;font-style:normal;font-weight:400;padding:0!important;border:0!important;min-width:0!important');
  Object.keys(GP).forEach(function (k) { c('.nx-g.nx-g-' + k, '--g:' + gUri(GP[k][0], GP[k][1])); });
  /* 3: the share control is a button (border + soft fill), 44px */
  c('.rep-share .rep-share-btn', 'width:auto!important;border:1.5px solid #aeb9c4!important;background:#f3f6f9!important;color:#25313d!important;box-shadow:0 1px 0 rgba(20,30,40,.06)!important;opacity:1!important');
  c('.rep-share .rep-share-btn:hover', 'background:#e6edf3!important;border-color:#7f93a6!important');
  c('.rep-share .rep-share-btn:focus-visible', 'outline:3px solid #1f7aa0!important;outline-offset:2px');
  /* 5: the green filled buttons of the sub screens step back (outlined), the numbers stay the hero; the touch target is unchanged */
  c(RP + ' .btn-primary,' + CP + ' .nx-emp-act .btn-primary,' + IP + ' .nx-emp-act .btn-primary,' + IP + ' .btn-primary,' + RP + ' .nx-emp-act .btn-primary', 'background:#fff!important;color:#14693a!important;border:1.5px solid #2f8a5a!important;box-shadow:none!important;font-weight:700!important');
  c(RP + ' .btn-primary:hover,' + IP + ' .btn-primary:hover,' + CP + ' .nx-emp-act .btn-primary:hover', 'background:#eaf6ef!important');
  c(RP + ' .btn-primary:disabled,' + IP + ' .btn-primary:disabled', 'background:#f3f5f8!important;color:#4b5864!important;border-color:#c5ccd4!important');
  /* 1: hero cards are two-sided: label + figure on the start, the change chip on the other side */
  var HK = RP + ' #novaKpiPeriod .nova-kpi[data-kpi=net],' + RP + ' #novaKpiPeriod .nova-kpi[data-kpi=sales],' + RP + ' #novaKpiPeriod .nova-kpi[data-kpi=profit]';
  c(HK, 'display:grid!important;grid-template-columns:minmax(0,1fr) auto;grid-template-areas:"l d" "n d";column-gap:18px;align-items:center;justify-items:start');
  c(HK.split(',').map(function (x) { return x + ' small'; }).join(','), 'grid-area:l');
  c(HK.split(',').map(function (x) { return x + ' strong'; }).join(','), 'grid-area:n');
  c(HK.split(',').map(function (x) { return x + ' .nova-kpi-delta'; }).join(','), 'grid-area:d;align-self:center;justify-self:end;max-width:132px;padding:8px 12px;border-radius:12px;background:#eef1f5;color:#2f3b47!important;font:800 13px/1.4 Cairo,sans-serif!important;text-align:center');
  c(HK.split(',').map(function (x) { return x + ' .nova-kpi-delta[data-dir=up]'; }).join(','), 'background:#e4f4ea;color:#14693a!important');
  c(HK.split(',').map(function (x) { return x + ' .nova-kpi-delta[data-dir=down]'; }).join(','), 'background:#fdeaea;color:#9b1c1c!important');
  c(RP + ' #novaKpiPeriod .nova-kpi-delta[hidden]', 'display:none!important');
  c(HK.split(',').map(function (x) { return x + ':has(.nova-kpi-delta[hidden])'; }).join(','), 'grid-template-columns:minmax(0,1fr) auto;grid-template-areas:"l n"');
  c(RP + ' #novaKpiPeriod .nova-kpis:not(:has(.nova-kpi[data-kpi=profit])) .nova-kpi', 'grid-column:span 4!important');
  c(RP + ' #novaKpiPeriod .nova-kpi:not([data-kpi=net]):not([data-kpi=sales]):not([data-kpi=profit])', 'display:grid!important;grid-template-columns:minmax(0,1fr) auto;column-gap:14px;row-gap:2px;align-items:center');
  c(RP + ' #novaKpiPeriod .nova-kpi:not([data-kpi=net]):not([data-kpi=sales]):not([data-kpi=profit]) small', 'grid-column:1;grid-row:1');
  c(RP + ' #novaKpiPeriod .nova-kpi:not([data-kpi=net]):not([data-kpi=sales]):not([data-kpi=profit]) strong', 'grid-column:2;grid-row:1;justify-self:end');
  c(RP + ' #novaKpiPeriod .nova-kpi:not([data-kpi=net]):not([data-kpi=sales]):not([data-kpi=profit]) .nova-kpi-delta', 'grid-column:1/-1;grid-row:2');
  /* 1: money — equal tiles, one payment card with a mix bar and equal cells, one delivery card of four cells; the screen height is shared out */
  c(RPS('money') + '>#novaRepMoney', 'position:relative;display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr));grid-template-rows:auto minmax(max-content,1.25fr) minmax(max-content,1fr);gap:14px;align-items:stretch;min-height:var(--nx-av,0px)');
  /* the share sits in the period row (the row of the section controls), not in a row of its own */
  c(RP + ' #novaRepMoney>.rep-share', 'position:absolute!important;top:-72px;inset-inline-end:0;inset-inline-start:auto!important;margin:0;width:auto!important;height:44px!important;z-index:3');
  c(RP + ' #novaRepMoney>.rep-mc:not(.nx-mc2)', 'grid-row:1;display:grid!important;grid-template-columns:minmax(0,1fr) auto;grid-template-rows:auto 1fr auto auto;align-content:stretch;align-items:center;column-gap:14px;row-gap:10px;min-height:0!important;height:auto!important;padding:18px 22px!important');
  c(RP + ' #novaRepMoney>.rep-mc:not(.nx-mc2)>small', 'grid-column:1;grid-row:1;font-size:15px!important;color:#2f3b47');
  c(RP + ' #novaRepMoney>.rep-mc:not(.nx-mc2)>b', 'grid-column:2;grid-row:1;justify-self:end;font-size:26px!important;line-height:1.2');
  c(RP + ' #novaRepMoney>.rep-mc:not(.nx-mc2)>span', 'grid-column:1/-1;grid-row:2;font-size:13px;color:#3d4955;display:flex;flex-direction:column;gap:8px');
  c(RP + ' #novaRepMoney .nx-mrs', 'align-self:stretch');
  c(RP + ' #novaRepMoney .nx-mrs>.nx-mr', 'flex:1 1 auto');
  c(RP + ' #novaRepMoney .nx-mr', 'display:flex;align-items:center;justify-content:space-between;gap:10px;padding:9px 16px;border-radius:10px;background:#f3f6f9;border:1px solid #e3e8ee;font-size:15px;color:#2f3b47;min-height:44px');
  c(RP + ' #novaRepMoney .nx-mr b', 'font-size:20px;color:#16202b');
  c(RP + ' #novaRepMoney .nx-sep', 'display:none');
  c(RP + ' #novaRepMoney>.rep-mc:not(.nx-mc2)>em', 'grid-column:1/-1;grid-row:3;margin:0!important;text-align:center');
  c(RP + ' #novaRepMoney>.rep-mc:not(.nx-mc2)>.rep-act-go', 'grid-column:1/-1;grid-row:4;justify-self:stretch;justify-content:center;margin:0;min-height:44px');
  c(RP + ' #novaRepMoney>.rep-mc.nx-mc2', 'grid-column:1/-1;display:grid!important;grid-template-columns:minmax(0,1fr) auto;align-content:space-evenly;align-items:center;column-gap:16px;row-gap:14px;padding:16px 22px!important;max-width:none!important;width:auto!important;flex:none');
  c(RP + ' #novaRepMoney>.rep-mc.nx-mc2>*', 'grid-column:1/-1;min-width:0');
  c(RP + ' #novaRepMoney>.rep-mc.nx-mc2>small', 'grid-column:1;grid-row:1');
  c(RP + ' #novaRepMoney>.rep-mc.nx-mc2>b', 'grid-column:2;grid-row:1;justify-self:end');
  c(RP + ' #nxMoneyPay', 'grid-row:2');
  c(RP + ' #nxMoneyDlv', 'grid-row:3');
  c(RP + ' .nx-mc2>small', 'font-size:14px!important;grid-area:auto');
  c(RP + ' .nx-mc2>b', 'font-size:28px!important;grid-area:auto');
  c(RP + ' .nx-mix', 'display:flex;gap:3px;height:14px;border-radius:7px;overflow:hidden;background:#eef1f5;align-self:stretch;width:100%;flex:none');
  c(RP + ' .nx-mix>s', 'display:block;height:100%;min-width:3px;border-radius:3px;background:#8896a5');
  var MC = { cash: '#2d8a5f', card: '#2a6fb0', wallet: '#8a5fb8', instapay: '#c27a1a', fawry: '#b0405a', credit: '#6b7a89' };
  Object.keys(MC).forEach(function (k) {
    c(RP + ' .nx-mix>s[data-nx-mm=' + k + ']', 'background:' + MC[k]);
    c(RP + ' .nx-mc2 .nx-split-l i[data-nx-m=' + k + ']::before,' + RP + ' .nx-mc2 .nx-split-l i[data-nx-cm=' + k + ']::before', 'background:' + MC[k]);
  });
  c(RP + ' .nx-mc2 .nx-split-l', 'display:grid!important;grid-template-columns:repeat(auto-fit,minmax(176px,1fr));gap:12px;width:100%!important;margin:0!important');
  c(RP + ' .nx-mc2 .nx-split-l i', 'display:flex!important;flex-direction:row;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:4px 8px;min-height:56px;padding:10px 14px!important;border-radius:14px!important;background:#f3f6f9!important;border:1px solid #e3e8ee;font-size:14px!important');
  c(RP + ' .nx-mc2 .nx-split-l i::before', 'content:"";width:10px;height:10px;border-radius:50%;background:#8896a5;display:block;flex:none;margin-inline-end:-2px');
  c(RP + ' .nx-mc2 .nx-split-l i b', 'font-size:18px!important;line-height:1.2;margin-inline-start:auto');
  c(RP + ' .nx-mc2 .nx-split-c', 'display:flex!important;flex-wrap:wrap;align-items:center;gap:10px 14px;color:#3d4955;font-size:14px');
  c(RP + ' .nx-mc2 .nx-split-c i', 'flex:1 1 0;flex-direction:row!important;align-items:center!important;justify-content:space-between;gap:8px!important;padding:8px 16px!important;min-height:44px;border-radius:999px!important');
  c(RP + ' .nx-mc2 .nx-split-c i::before', 'margin:0');
  c(RP + ' .nx-mc2 .nx-split-c i b', 'font-size:16px!important');
  c(RP + ' #nxMoneyDlv>span.nx-dl', 'display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:12px;width:100%');
  c(RP + ' #nxMoneyDlv .nx-dc', 'display:flex;flex-direction:row;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:4px 10px;min-height:56px;padding:10px 14px;border-radius:14px;background:#f3f6f9;border:1px solid #e3e8ee;min-width:0');
  c(RP + ' #nxMoneyDlv .nx-dc small', 'font-size:13px;color:#3d4955');
  c(RP + ' #nxMoneyDlv .nx-dc b', 'font-size:18px!important;line-height:1.2;margin-inline-start:auto');
  c(RP + ' #nxMoneyDlv .nx-dn', 'grid-column:1/-1;font-size:13px;color:#4b5864');
  /* 1: income statement — the statement on one side, the three numbers that matter and the split of every 100 pounds on the other */
  c(RP + '[data-rsec=inc] #novaIncomeCard', 'width:100%!important;max-width:none!important;min-width:0!important;display:grid!important;grid-template-columns:minmax(0,1.9fr) minmax(0,1fr);grid-template-rows:auto auto auto 1fr;column-gap:24px;row-gap:12px;padding:20px 24px!important');
  c(RP + ' #novaIncomeCard>.ni-title', 'grid-column:1/-1;margin:0!important');
  c(RP + ' #novaIncomeCard>.nx-inc-per', 'grid-column:1/-1;margin:2px 0 6px!important;font-size:14px;line-height:1.6;color:#3d4955');
  c(RP + ' #novaIncomeCard>.ni-bar', 'grid-column:1/-1;margin:0!important;display:flex;gap:10px;flex-wrap:wrap');
  c(RP + ' #novaIncomeCard>.ni-tbl-wrap', 'grid-column:1;grid-row:4;display:flex;flex-direction:column;min-height:0;width:auto!important');
  c(RP + ' #novaIncomeCard>.ni-tbl-wrap table', 'flex:1 1 auto;width:100%!important;table-layout:auto');
  c(RP + ' #novaIncomeCard>.ni-tbl-wrap td,' + RP + ' #novaIncomeCard>.ni-tbl-wrap th', 'padding-block:9px!important');
  c(RP + ' .nx-inc-side', 'grid-column:2;grid-row:4;display:flex;flex-direction:column;justify-content:flex-start;gap:14px;min-width:0;align-self:start');
  c(RP + ' .nx-inc-side>.nx-is', 'flex:0 0 auto;display:grid;grid-template-columns:minmax(0,1fr) auto;grid-template-rows:auto auto;align-content:center;align-items:center;column-gap:16px;row-gap:4px;padding:12px 20px;border-radius:14px;background:#f6f8fa;border:1px solid #e3e8ee;min-height:84px');
  c(RP + ' .nx-inc-side .nx-is small', 'grid-column:1;grid-row:1');
  c(RP + ' .nx-inc-side .nx-is span', 'grid-column:1;grid-row:2');
  c(RP + ' .nx-inc-side .nx-is b', 'grid-column:2;grid-row:1/span 2;justify-self:end');
  c(RP + ' .nx-inc-side .nx-is small', 'font-size:14px;color:#3d4955');
  c(RP + ' .nx-inc-side .nx-is b', 'font:800 34px/1.2 Cairo,sans-serif;color:#16202b');
  c(RP + ' .nx-inc-side .nx-is b[data-good]', 'color:#14693a');
  c(RP + ' .nx-inc-side .nx-is b[data-bad]', 'color:#9b1c1c');
  c(RP + ' .nx-inc-side .nx-is span', 'font-size:14px;font-weight:700;color:#3d4955');
  c(RP + ' .nx-inc-side .nx-is.nx-isplit', 'flex:0 0 auto;display:block;padding:14px 22px');
  c(RP + ' .nx-inc-side .nx-is.nx-isplit small', 'display:block');
  c(RP + ' .nx-inc-side .nx-isplit .nx-mix', 'margin:8px 0');
  c(RP + ' .nx-inc-side .nx-isl', 'display:flex;flex-wrap:wrap;gap:6px 18px;font-size:13px;color:#2f3b47');
  c(RP + ' .nx-inc-side .nx-isl i', 'font-style:normal;display:inline-flex;align-items:center;gap:6px');
  c(RP + ' .nx-inc-side .nx-isl i::before', 'content:"";width:10px;height:10px;border-radius:3px;background:currentColor;opacity:.9');
  c('html body #novaPageView :is(.nx-rail,.inv-rail)>:is(.nx-acts,.inv-acts):last-child', 'margin-top:18px!important;padding-top:14px;border-top:1px solid #dfe5eb');

  /* R139: the empty states of the sales cards (returns reasons, top sellers) = the title row + ONE dashed row: message at the start, the action at the end */
  c(RPS('sales') + ' #novaRetReasons:has([data-nx-emp]),' + RPS('sales') + ' #novaTopSellers:has([data-nx-emp])', 'display:grid!important;align-items:center;padding:14px 22px 18px!important');
  c(RPS('sales') + ' #novaTopSellers:has([data-nx-emp])', 'grid-template-columns:repeat(4,auto);justify-content:space-between;grid-template-rows:auto;column-gap:20px;row-gap:0;padding:16px 22px!important');
  c(RPS('sales') + ' #novaTopSellers:has([data-nx-emp])>.nova-panel-title', 'grid-column:1;grid-row:1;margin:0!important;white-space:nowrap');
  c(RPS('sales') + ' #novaTopSellers:has([data-nx-emp])>div:not([class])', 'grid-column:2;grid-row:1;font-size:16px;color:#3d4955!important;padding:0 8px;border:0!important;background:none!important;min-height:0');
  c(RPS('sales') + ' #novaTopSellers>.nx-emp-act', 'grid-column:3;grid-row:1;margin:0!important;padding:0!important;display:flex;align-items:center;border:0!important;background:none!important');
  c(RPS('sales') + ' #novaTopSellers:has([data-nx-emp])>.rep-share', 'grid-column:4;grid-row:1;justify-self:end;position:relative!important;margin:0!important');
  c(RPS('sales') + ' #novaRetReasons:has([data-nx-emp])>.rep-share', 'grid-column:1/-1;grid-row:1;justify-self:end;align-self:center;position:relative!important;margin:0!important');
  c(RPS('sales') + ' #novaRetReasons:has([data-nx-emp])>.nova-panel-title', 'grid-column:1/-1;grid-row:1;margin:0!important;min-height:44px;display:flex;align-items:center');
  c(RPS('sales') + ' #novaRetReasons:has([data-nx-emp])', 'grid-template-columns:minmax(0,1fr)!important;grid-template-rows:auto 1fr auto!important;row-gap:0!important');
  c(RPS('sales') + ' #novaRetReasons:has([data-nx-emp])>.nova-panel-title', 'margin-bottom:12px!important');
  c(RPS('sales') + ' .nx-emp-ic', 'width:60px;height:60px;color:#6b7a89;flex:none;margin-bottom:8px');
  c(RPS('sales') + ' #novaRetReasons:has([data-nx-emp])>[data-ret-reasons-empty]', 'grid-column:1;grid-row:2;align-self:stretch;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;padding:14px 20px 6px;min-height:64px;background:#f6f8fa;border:1px dashed #b9c4cf;border-bottom:0;border-start-start-radius:12px;border-start-end-radius:12px;font-size:18px;font-weight:700;color:#3d4955!important;text-align:center');
  c(RPS('sales') + ' #novaRetReasons .nx-emp-act .btn', 'min-width:240px;padding:0 36px');
  c(RPS('sales') + ' #novaRetReasons>.nx-emp-act', 'grid-column:1;grid-row:3;align-self:stretch;margin:0!important;padding:4px 20px 18px;display:flex;align-items:center;justify-content:center;background:#f6f8fa;border:1px dashed #b9c4cf;border-top:0;border-end-start-radius:12px;border-end-end-radius:12px');
  /* the share menu opens sideways in the title row — never over the figure of the card under it */
  c(RP + ' .rep-share-pop', 'z-index:30;top:0!important;bottom:auto!important;inset-inline-end:auto!important;inset-inline-start:auto!important;left:calc(100% + 8px)!important;right:auto!important;flex-direction:row!important;align-items:center;min-width:0!important;height:44px;padding:3px 6px!important;gap:4px!important;white-space:nowrap');
  c(RP + ' .rep-share-pop button', 'height:38px;padding:0 14px!important');
  /* a build stamp you can read: 13px, dark on white, in every theme */
  c('html body #nxBuild:not(' + new Array(31).join('#a') + ')', 'font:700 13px/1.3 Cairo,sans-serif!important;color:#1d2a36!important;background:#fff!important;border:1px solid #aeb9c4;padding:3px 10px!important;border-radius:8px!important;box-shadow:none!important;opacity:1!important');
  /* customers: the legend wraps whole inside the card */
  c('#nxLateDef', 'margin:0!important;padding:12px 18px 10px!important;font:600 14px/1.7 Cairo,sans-serif!important;color:#3d4955!important;white-space:normal;overflow-wrap:anywhere;box-sizing:border-box;max-width:100%;border-bottom:1px solid #e3e8ee');
  /* the end of a short list: a counter bar that closes the card */
  c('.nx-foot', 'display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px 18px;padding:12px 20px;border-top:1px solid #e3e8ee;background:#f6f8fa;font:600 14px Cairo,sans-serif;color:#2f3b47;flex:none;border-end-start-radius:12px;border-end-end-radius:12px');
  c('.nx-foot b', 'font-weight:800;color:#16202b');
  /* invoices: the empty list is one compact row; the notes box is a composer row */
  c(IP + ' .nova-inv-panel:has(#novaInvRows td[colspan])', 'display:grid!important;grid-template-columns:minmax(0,1fr) auto;align-items:center');
  c(IP + ' .nova-inv-panel:has(#novaInvRows td[colspan])>.nx-invbar', 'grid-column:1/-1');
  c(IP + ' .nova-inv-panel:has(#novaInvRows td[colspan]) thead', 'display:none');
  c(IP + ' .nova-inv-panel:has(#novaInvRows td[colspan]) #novaInvRows td', 'text-align:start!important;padding:18px 22px!important;border:0!important;font-size:15px;color:#3d4955');
  c(IP + ' .nova-inv-panel:has(#novaInvRows td[colspan])>.nx-emp-act', 'margin:0!important;padding:0 20px 0 0');
  c(IP + ' #novaShiftNotes .nsn-form', 'display:flex!important;flex-direction:row!important;align-items:flex-end;gap:12px;flex-wrap:wrap');
  c(IP + ' #novaShiftNotes .nsn-textarea', 'flex:1 1 420px;min-width:0;border:1.5px solid #aeb9c4!important;border-radius:10px!important;background:#fff!important;color:#16202b!important;font:600 15px/1.6 Cairo,sans-serif!important;padding:8px 14px!important');
  c(IP + ' #novaShiftNotes .nsn-textarea::placeholder', 'color:#4d5a67!important;opacity:1!important;font-weight:600');
  c(IP + ' #novaShiftNotes .nsn-form>.nsn-controls', 'flex:0 0 auto;display:flex;flex-direction:row;gap:10px;align-items:center;margin:0');
  /* 1: expenses — the totals box spans the card with a bar per category; the filter chips share the row equally */
  c(RP + ' #nxExpTot', 'display:grid!important;grid-template-columns:minmax(0,1fr) auto;row-gap:6px;align-items:center;width:100%!important;max-width:none!important;padding:12px 22px!important;min-width:0!important');
  c(RP + ' #nxExpTot .nx-et-h', 'grid-column:1;grid-row:1;display:flex!important;flex-direction:row;flex-wrap:wrap;align-items:baseline!important;gap:4px 14px;justify-content:flex-start!important;padding-bottom:6px');
  c(RP + ' #nxExpTot .nx-et-l', 'display:contents!important');
  c(RP + ' #nxExpTot .nx-etc:not(.nx-ett)', 'grid-column:1/-1');
  c(RP + ' #nxExpTot .nx-ett', 'grid-column:2!important;grid-row:1;display:flex!important;align-items:baseline;gap:12px;border:0!important;padding:0!important;margin:0!important');
  c(RP + ' #nxExpTot .nx-ett .nx-bar', 'display:none!important');
  c(RP + ' #nxExpTot .nx-et-mix', 'flex:1 1 220px;min-width:160px;height:14px;align-self:center;margin-inline-start:8px');
  c(RP + ' #nxExpTot .nx-et-l', 'display:grid!important;grid-template-columns:minmax(0,1fr);gap:8px;justify-content:stretch!important;min-width:0');
  c(RP + ' #nxExpTot .nx-etc:not(.nx-ett)', 'display:grid;grid-template-columns:140px minmax(0,1fr) 130px;align-items:center;gap:14px;grid-column:1/-1');
  c(RP + ' #nxExpTot .nx-etc small', 'font-size:14px;color:#2f3b47');
  c(RP + ' #nxExpTot .nx-etc b', 'text-align:end;font-size:16px');
  c(RP + ' #nxExpTot .nx-etc .nx-bar', 'display:block;height:12px;border-radius:6px;background:#eef1f5;overflow:hidden');
  c(RP + ' #nxExpTot .nx-etc .nx-bar s', 'display:block;height:100%;border-radius:6px;background:#2a6fb0');
  c(RP + ' #nxExpTot .nx-ett', 'display:flex!important;grid-column:2!important;grid-row:1;align-items:baseline;gap:12px;padding:0!important;margin:0!important;border:0!important;background:transparent!important;border-radius:0!important');
  c(RP + ' #nxExpTot .nx-ett b', 'font-size:24px;text-align:end');
  c(RP + ' #nxExpTot .nx-ett small', 'font-weight:800;color:#16202b;font-size:16px');
  c('#novaExpensesSection .nsa-toolbar', 'display:flex!important;align-items:center;gap:14px;flex-wrap:nowrap');
  c('#novaExpensesSection .nsa-filters', 'flex:1 1 auto;display:flex!important;flex-wrap:wrap;gap:10px;justify-content:flex-start');
  c('#novaExpensesSection .nsa-filters .nsa-filter-btn', 'width:auto;flex:0 0 auto;min-height:44px;padding:0 20px;justify-content:center;white-space:nowrap');
  c('#novaExpensesSection .nsa-toolbar>.btn', 'flex:none;min-height:48px');
  /* 7: the reason of an expense shows in full, on a second line when needed (the row grows, nothing is cut) */
  c('#novaExpensesSection tbody td:nth-child(5)', 'white-space:normal!important;max-width:380px;min-width:240px');
  c('#novaExpensesSection tbody td:nth-child(5) .nsa-1l', 'display:block!important;max-width:none!important;overflow:visible!important;text-overflow:clip!important;white-space:normal!important;margin-top:4px;line-height:1.55');
  c('#novaExpensesSection tbody td:nth-child(5) .nsa-badge', 'display:inline-block;margin:0 0 2px');
  c('#novaExpensesSection tbody td', 'padding-block:14px');
  /* R138: no filler — a short list ends where its rows end; the shift-notes box is 3 lines and grows only with the text */
  c(CP + '>.nova-panel.nx-fill>.nova-tbl-scroll', 'flex:0 1 auto;min-height:0');
  c(IP + ' textarea', 'min-height:76px!important;height:76px;resize:none;overflow:hidden;line-height:1.6');
  /* R138: neighbour-pharmacy swaps — compact summary, empty list is one row with its action, direction is one segmented control, forms sit in one row with their button */
  var SW = '#novaPharmacySwaps';
  c(RP + '[data-rsec=swap] ' + SW, 'display:grid!important;grid-template-columns:repeat(12,minmax(0,1fr));column-gap:14px;row-gap:12px;align-content:start;padding:18px 22px!important;width:100%!important;max-width:none!important');
  c(RP + ' ' + SW + '>*', 'grid-column:1/-1;margin:0!important;min-width:0');
  c(RP + ' ' + SW + '>h3', 'padding-bottom:10px;border-bottom:1px solid #e3e8ee;font-size:18px');
  c(RP + ' ' + SW + '>h4', 'font-size:16px;margin-top:6px!important');
  c(RP + ' ' + SW + ' .nps-summary', 'display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px');
  c(RP + ' ' + SW + ' .nps-kpi', 'display:flex!important;flex-direction:row;align-items:center;justify-content:space-between;gap:10px;padding:12px 18px;border-radius:12px;background:#f6f8fa;border:1px solid #e3e8ee;min-height:56px');
  c(RP + ' ' + SW + ' .nps-kpi-lbl', 'font-size:14px;color:#2f3b47');
  c(RP + ' ' + SW + ' .nps-kpi-val', 'font-size:20px;font-weight:800');
  c(RP + ' ' + SW + ' .nps-empty', 'display:flex!important;flex-direction:row;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;padding:8px 18px!important;min-height:64px;border-radius:12px;background:#f6f8fa;border:1px dashed #c5ced8;color:#2f3b47');
  c(RP + ' ' + SW + ' .nps-empty .nx-emp-act', 'margin:0!important;padding:0!important');
  c(RP + ' ' + SW + '>.nps-grid', 'display:grid!important;grid-template-columns:repeat(3,minmax(0,1fr));grid-column:1/span 10;gap:12px;align-items:end');
  c(RP + ' ' + SW + '>.nps-grid:has(>:nth-child(6))', 'grid-template-columns:repeat(6,minmax(0,1fr))');
  c(RP + ' ' + SW + '>.nps-actions', 'grid-column:11/span 2;align-self:end;display:flex;margin:0!important');
  c(RP + ' ' + SW + '>.nps-actions .btn', 'width:100%;min-height:44px');
  c(RP + ' ' + SW + ' .nps-field', 'display:flex;flex-direction:column;gap:6px;min-width:0');
  c(RP + ' ' + SW + ' .nps-input,' + RP + ' ' + SW + ' .nps-select', 'width:100%;min-height:44px;box-sizing:border-box');
  c(RP + ' ' + SW + ' .nps-toggle-row', 'display:grid!important;grid-template-columns:repeat(2,minmax(0,1fr));gap:0;border:1px solid #aeb9c4;border-radius:10px;overflow:hidden;min-height:44px');
  c(RP + ' ' + SW + ' .nps-toggle-btn', 'min-height:44px;min-width:0;margin:0!important;border:0!important;border-radius:0!important;width:100%;font-weight:700;padding-inline:4px');
  c(RP + ' ' + SW + ' .nps-toggle-btn+.nps-toggle-btn', 'border-inline-start:1px solid #aeb9c4!important');
  c(RP + ' ' + SW + ' .nps-status:empty', 'display:none');
  /* the session bar and a toast never share the corner */
  c(CP + ' .nx-rail #novaCustAdd,' + CP + ' .nx-rail .btn-primary', 'background:#fff!important;color:#14693a!important;border:1.5px solid #2f8a5a!important;box-shadow:none!important;min-height:44px;font-weight:700!important');
  c(CP + ' .nx-rail #novaCustAdd:hover', 'background:#eaf6ef!important');
  /* 8: the activity log table: breathing room, aligned columns, the amount on one line */
  /* R138: ONE fixed grid — the five columns always fit the card (no horizontal scroll); the amount keeps one line, the item text wraps */
  c('html body #nxActLog table', 'border-collapse:separate;border-spacing:0;table-layout:fixed!important;width:100%!important;min-width:0!important');
  c('html body #nxActLog th,html body #nxActLog td', 'box-sizing:border-box;padding:10px 8px!important;vertical-align:top;line-height:1.5;border-bottom:1px solid rgba(255,255,255,.1);overflow-wrap:anywhere;word-break:normal;min-width:0!important');
  c('html body #nxActLog th', 'white-space:nowrap;text-align:start');
  c('html body #nxActLog th:nth-child(1),html body #nxActLog td:nth-child(1)', 'width:132px;white-space:nowrap');
  c('html body #nxActLog th:nth-child(2),html body #nxActLog td:nth-child(2)', 'width:78px');
  c('html body #nxActLog th:nth-child(3),html body #nxActLog td:nth-child(3)', 'width:206px');
  c('html body #nxActLog th:nth-child(5),html body #nxActLog td:nth-child(5)', 'width:124px;white-space:nowrap;text-align:end;font-variant-numeric:tabular-nums;font-weight:700');
  c('html body #nxActLog td:nth-child(5) small', 'display:block;white-space:normal;font-weight:400;max-width:100%;margin-inline-start:auto;overflow-wrap:anywhere');
  c('html body #nxActLog .nx-al-body', 'overflow-x:hidden!important');
  c('html body #nxActLog .nx-nw,html body #nxActLog .nx-uuid', 'display:inline-block;max-width:100%;white-space:normal;overflow-wrap:anywhere;vertical-align:top');
  c('html body #nxActLog td small', 'display:block;margin-top:2px;line-height:1.45;font-size:13.5px');
  c('html body #nxActLog td small.nx-na', 'display:none');

  /* ================================================================ R140 */
  /* page 1: the comparison — each state on its own line, two groups per box: «label over figure» and «change over previous» (nothing can overlap: the grid never drops below the text widths) */
  c('.nx-cc', 'display:grid!important;grid-template-columns:auto minmax(0,1fr)!important;grid-template-rows:auto auto!important;justify-content:stretch;align-items:center;gap:2px 18px!important;padding:12px 18px!important;min-width:0;overflow:hidden');
  c('.nx-cc>span', 'grid-column:1;grid-row:1;justify-self:start;align-self:end;font-size:14px;white-space:nowrap');
  c('.nx-cc>b', 'grid-column:1;grid-row:2;justify-self:start;align-self:start;font-size:26px!important;line-height:1.25;white-space:nowrap');
  c('.nx-cc>em', 'grid-column:2!important;grid-row:1;justify-self:end;align-self:end;text-align:end;white-space:normal;min-width:0;max-width:100%;line-height:1.4');
  c('.nx-cc>i', 'grid-column:2;grid-row:2;justify-self:end!important;align-self:start;text-align:end!important;white-space:normal;min-width:0;line-height:1.4');
  /* page 2: a number never floats away from its name — tiles are one centred group, rows are «name  figure» pairs */
  var KQ = ':not([data-kpi=net]):not([data-kpi=sales]):not([data-kpi=profit])';
  c(RP + ' #novaKpiPeriod .nova-kpi' + KQ, 'display:flex!important;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:2px;padding:12px 14px!important');
  c(RP + ' #novaKpiPeriod .nova-kpi' + KQ + ' strong', 'font-size:22px!important;justify-self:auto');
  c(RP + ' #novaKpiPeriod .nova-kpi' + KQ + ' .nova-kpi-delta', 'text-align:center');
  c(RP + ' .nx-inc-side>.nx-is', 'display:flex!important;flex-direction:column;align-items:center;justify-content:center;text-align:center;gap:0;padding:10px 16px');
  c(RP + ' .nx-inc-side .nx-is b', 'font:800 32px/1.25 Cairo,sans-serif');
  c(RP + '[data-rsec=inc] #novaIncomeCard', 'grid-template-columns:minmax(0,1fr) max-content minmax(300px,400px) minmax(0,1fr)!important;column-gap:0!important');
  c(RP + ' #novaIncomeCard>.ni-tbl-wrap', 'grid-column:2!important;justify-self:start;width:auto!important');
  c(RP + ' #novaIncomeCard>.ni-tbl-wrap table', 'width:auto!important;min-width:0!important');
  c(RP + ' #novaIncomeCard>.nx-inc-side', 'grid-column:3!important;margin-inline-start:48px');
  c(RP + ' #novaIncomeCard>.ni-tbl-wrap td', 'text-align:start!important;background:none');
  c(RP + ' #novaIncomeCard>.ni-tbl-wrap td:first-child', 'background:linear-gradient(to left,transparent 0,transparent 0) padding-box;border-bottom-style:dotted');
  c(RP + ' #novaRepMoney>.rep-mc:not(.nx-mc2)', 'display:flex!important;flex-direction:column;align-items:center;text-align:center;gap:8px;min-height:0!important;padding:16px 18px!important');
  c(RP + ' #novaRepMoney>.rep-mc:not(.nx-mc2)>small', 'font-size:15px!important');
  c(RP + ' #novaRepMoney>.rep-mc:not(.nx-mc2)>b', 'font-size:30px!important;justify-self:auto');
  c(RP + ' #novaRepMoney>.rep-mc:not(.nx-mc2)>span', 'align-self:stretch');
  c(RP + ' #novaRepMoney>.rep-mc:not(.nx-mc2)>.rep-act-go', 'align-self:stretch;margin-top:auto');
  c(RP + ' #novaRepMoney .nx-mr', 'justify-content:center;gap:14px');
  c(RPS('money') + '>#novaRepMoney', 'grid-template-rows:none!important;grid-auto-rows:auto;min-height:0!important;align-items:start');
  c(RP + ' #novaRepMoney>.rep-mc.nx-mc2', 'display:flex!important;flex-wrap:wrap;align-items:center;align-content:flex-start;gap:10px 18px;padding:16px 22px!important;min-height:0!important');
  c(RP + ' #novaRepMoney>.rep-mc.nx-mc2>small', 'flex:0 0 auto');
  c(RP + ' #novaRepMoney>.rep-mc.nx-mc2>b', 'flex:0 0 auto;justify-self:auto');
  c(RP + ' #novaRepMoney>.rep-mc.nx-mc2>:not(small):not(b)', 'flex:1 1 100%');
  c(RP + ' .nx-mc2 .nx-split-l i,' + RP + ' #nxMoneyDlv .nx-dc', 'justify-content:center!important;gap:6px 12px;text-align:center');
  c(RP + ' .nx-mc2 .nx-split-l i b,' + RP + ' #nxMoneyDlv .nx-dc b', 'margin-inline-start:0!important');
  c(RP + ' .nx-mc2 .nx-split-c i', 'justify-content:center!important');
  /* sales: the payment methods are tiles (name over figure), the empty returns card is a compact block */
  c(RPS('sales') + '>.nova-rep-bento', 'align-items:start!important');
  c(RPS('sales') + ' #novaPayBreakdown', 'display:grid!important;grid-template-columns:repeat(auto-fit,minmax(124px,1fr));gap:10px;align-content:start');
  c(RPS('sales') + ' #novaPayBreakdown>.nova-panel-title', 'grid-column:1/-1;margin:0 0 4px!important');
  c(RPS('sales') + ' #novaPayBreakdown>div:not(.nova-panel-title):not(.rep-share)', 'display:flex!important;flex-direction:column;align-items:center;justify-content:center!important;gap:4px;padding:10px 8px;border:1px solid #e3e8ee!important;border-radius:12px;background:#f6f8fa;text-align:center;min-width:0');
  c(RPS('sales') + ' #novaPayBreakdown>div>strong', 'font-size:18px');
  c(RPS('sales') + ' #novaPayBreakdown>div>span', 'font-size:14px;color:#2f3b47;line-height:1.35;margin:0!important');
  c(RPS('sales') + ' #novaPayBreakdown>div>strong', 'margin:0!important');
  c(RPS('sales') + ' #novaRetReasons:has([data-nx-emp])', 'grid-template-columns:minmax(0,1fr) auto!important;grid-template-rows:auto auto!important;align-content:start!important;row-gap:8px!important');
  c(RPS('sales') + ' #novaRetReasons:has([data-nx-emp])>.nova-panel-title', 'grid-column:1/-1;margin:0!important');
  c(RPS('sales') + ' #novaRetReasons:has([data-nx-emp])>[data-ret-reasons-empty]', 'grid-column:1;grid-row:2;align-self:stretch;flex-direction:row;justify-content:flex-start;align-items:center;gap:10px;padding:0 18px;min-height:64px;border:1px dashed #b9c4cf;border-inline-end:0;border-radius:12px 0 0 12px;font-size:16px;font-weight:700;text-align:start');
  c(RPS('sales') + ' .nx-emp-ic', 'display:none');
  c(RPS('sales') + ' #novaRetReasons>.nx-emp-act', 'grid-column:2;grid-row:2;align-self:stretch;margin:0!important;padding:0 14px 0 0;border:1px dashed #b9c4cf;border-inline-start:0;border-radius:0 12px 12px 0;background:#f6f8fa');
  c(RPS('sales') + ' #novaRetReasons .nx-emp-act .btn', 'min-width:0;padding:0 20px');
  /* profit: an empty table is one compact line */
  c('#novaProfitSlow .nps-wrap.nx-emptytbl', 'border:1px dashed #b9c4cf;border-radius:12px;background:#f6f8fa;overflow:hidden');
  c('#novaProfitSlow .nps-wrap.nx-emptytbl thead', 'display:none');
  c('#novaProfitSlow .nps-wrap.nx-emptytbl td', 'text-align:center!important;padding:16px 18px!important;font-size:15px;color:#3d4955;border:0!important');
  /* swaps: the totals are three centred «name figure» pairs */
  c(RP + ' ' + SW + ' .nps-kpi', 'justify-content:center!important;gap:14px!important');
  /* the content area is the same white as its cards — no grey field */
  [RP, CP, IP].forEach(function (P) { c(P, 'background:#fff!important'); });
  c(RP + ' .nova-panel,' + RP + ' .rep-card,' + RP + ' #novaIncomeCard,' + RP + ' #novaPharmacySwaps,' + RP + ' #novaProfitSlow,' + CP + ' .nova-panel,' + IP + ' .nova-panel', 'border-color:#d5dde5!important;box-shadow:none!important');
  /* page: no grey field at the bottom, room under the content for the session chip and the stamp */
  ['reports', 'customers', 'invoices'].forEach(function (k) {
    c('html body[data-active-page=' + k + ']', 'background:#fff!important');
    c('html:has(body[data-active-page=' + k + '])', 'background:#fff!important');
  });
  [RP, CP, IP].forEach(function (P) { c(P, 'padding-bottom:96px!important'); });
  /* one frame: the top bar keeps «الحسابات» lit while a customers / invoices page is open */
  ['customers', 'invoices'].forEach(function (k) {
    c('html body[data-active-page=' + k + '] .nova-nav .nova-tab.active[data-page=sale]:not(' + new Array(21).join('#z') + ')', 'background:#eef0f3!important;color:#374151!important;font-weight:600!important;box-shadow:none!important');
    c('html body[data-active-page=' + k + '] .nova-nav .nova-tab[data-page=reports]:not(' + new Array(21).join('#z') + ')', 'background:#fff!important;color:#1d2935!important;font-weight:700!important;box-shadow:rgba(15,23,42,.16) 0 0 0 1px inset!important');
  });
  /* the same title on every screen of the accounts: «الحسابات | section» */
  c('.nx-hs .nx-acct-title', 'margin:0!important;flex:0 0 auto;white-space:nowrap;font:800 28px/1.2 Cairo,sans-serif!important;color:var(--nx-text-main,#16202b)!important;min-width:0!important');
  c('.nx-hs .nx-acct-title small', 'font:600 15px Cairo,sans-serif;color:#2f3b47;margin-inline-start:14px;padding-inline-start:14px;border-inline-start:2px solid #b7c2cd;vertical-align:middle');
  c('.nx-hs>div:first-child>p', 'display:none!important');
  c(RPS('sup') + ' #nxAcctBar .nx-acct-title', 'display:block!important');
  c(RPS('sup') + '>#nxAcctBar', 'order:-3!important;margin:0 0 8px!important');
  c(RPS('sup') + ' .nsa-hero>h2,' + RPS('sup') + ' .nsa-hero>.nsa-h', 'display:none!important');
  c(RPS('sup') + ' .nsa-hero', 'min-height:48px;margin-bottom:12px');
  /* the section list the rail shows on customers / invoices (the same list, the same icons) */
  c(CP + ' .nx-secs-x .nx-item,' + IP + ' .nx-secs-x .nx-item', 'display:flex!important;align-items:center;justify-content:flex-start!important;gap:10px;min-height:44px;padding:0 12px!important;border:0!important;background:transparent!important;box-shadow:none!important;border-radius:10px;text-align:start;width:100%');
  c(CP + ' .nx-secs-x .nx-item:hover,' + IP + ' .nx-secs-x .nx-item:hover', 'background:#eef1f5!important');
  c(CP + ' .nx-secs-x .nx-item.active,' + IP + ' .nx-secs-x .nx-item.active', 'background:#e7eff5!important;color:#0a5f8c!important;font-weight:800!important');
  c(CP + ' .nx-secs-x .nx-item svg,' + IP + ' .nx-secs-x .nx-item svg', 'flex:none;width:20px;height:20px');
  c(CP + ' .nova-subpills.nx-seg,' + IP + ' .nova-subpills.nx-seg', 'display:none!important');
  c(CP + ' .nx-rail .rep-secs,' + IP + ' .nx-rail .rep-secs', 'display:flex;flex-direction:column;gap:2px;margin:0 0 10px;padding:0 0 10px;border-bottom:1px solid #dfe5eb');
  /* rail: a group title you can read, one font and one icon size from the first item to the last action */
  c('html body #novaPageView .nx-rail .rep-grp', 'color:#3a4753!important;font-size:13px!important;font-weight:800!important');
  c(RP + ' .nx-rail .nx-rep-link,' + CP + ' .nx-rail .rep-secs .nx-item,' + IP + ' .nx-rail .rep-secs .nx-item', 'font-size:14px!important;color:#2f3b47!important;font-weight:600');
  c(RP + ' .nx-acts>.nx-act,' + RP + ' .nx-acts>.nx-act span', 'font-size:14px!important;color:#2f3b47!important');
  c(RP + ' .nx-acts>.nx-act', 'display:flex!important;align-items:center;gap:8px;min-height:44px;padding:0 12px!important;border-radius:10px!important');
  c(RP + ' .nx-acts>.nx-act svg', 'width:20px!important;height:20px!important;flex:none');
  c('html body #novaPageView :is(.nx-rail,.inv-rail)>:is(.nx-acts,.inv-acts):last-child', 'margin-top:10px!important;padding-top:10px');
  c('#nxAcctBar:not([data-bk=old]):not([data-bk=none]) .nx-ab-bk', 'color:#2f3b47!important');
  c('.nx-sum .big,.nx-sum .row', 'white-space:nowrap');
  c('html body #nxBuild:not(' + new Array(33).join('#a') + ')', 'font-size:14px!important');
  /* buttons that share are ≥44px, their menu too */
  c('.rep-share .rep-share-btn', 'min-width:44px;min-height:44px;height:44px');
  c(RP + ' .rep-share-pop', 'height:48px');
  c(RP + ' .rep-share-pop button', 'height:44px;min-width:60px');
  /* closing bar of a short section */
  c('.nx-closer', 'display:flex!important;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:6px 18px;padding:7px 22px;border-top:1px solid #d5dde5;border-radius:0 0 12px 12px;background:#f6f8fa;font:600 14px Cairo,sans-serif;color:#2f3b47;margin:4px -22px -18px;grid-column:1/-1;position:relative;z-index:0');
  c(RP + ' :is(#novaExpensesSection,#novaPharmacySwaps)', 'position:relative');
  c(RP + ' #novaPharmacySwaps>.rep-share', 'position:absolute!important;top:6px;left:16px;right:auto;margin:0;z-index:3');
  c(RP + ' #novaExpensesSection .nsa-toolbar>.rep-share', 'position:relative!important;inset:auto!important;margin:0;flex:none');
  c(RP + ' #novaIncomeCard>.nx-closer', 'grid-row:5!important;grid-column:1/-1!important');
  c(RP + ' #novaIncomeCard', 'grid-template-rows:auto auto auto 1fr auto!important');
  c('.nx-closer b', 'font-weight:800;color:#16202b');
  c('.nx-foot.nx-foot-card', 'margin:16px -22px -18px;border-radius:0 0 12px 12px');
  c('.nx-foot .nx-foot-dup', 'display:flex;align-items:center;gap:10px;flex-wrap:wrap;color:#6b4a00;font-weight:600');
  c('.nx-foot .nx-foot-dup', 'box-shadow:none!important;border:0!important;background:transparent!important;margin:0!important;padding:0!important');
  c('.nx-foot .nx-foot-dup .nova-dup-in', 'display:flex!important;align-items:center;gap:10px;flex-wrap:wrap;padding:0!important;border:0!important;background:transparent!important');
  /* tools */
  c('.nx-hs .nova-search-wrap,.nx-hs .nx-hs-find', 'flex:0 1 360px!important;max-width:360px!important;min-width:220px');
  c('.nx-hs input:not([type=checkbox]):not([type=radio])', 'border:1.5px solid #aeb9c4!important');
  c('.nx-hs input:not([type=checkbox]):not([type=radio]):focus-visible', 'border-color:#1f7aa0!important;outline:2px solid rgba(31,122,160,.28);outline-offset:1px');
  c('#novaExpensesSection .nsa-filters', 'flex:0 0 auto!important;flex-wrap:nowrap!important;gap:2px!important;padding:3px;border:1px solid #d5dde5;border-radius:12px;background:#eef1f5');
  c('#novaExpensesSection .nsa-filters .nsa-filter-btn', 'border:0!important;background:transparent!important;border-radius:10px!important;box-shadow:none!important;padding:0 14px!important;font-weight:600;color:#41505f!important');
  c('#novaExpensesSection .nsa-filters .nsa-filter-btn[aria-pressed=true]', 'background:#fff!important;color:#0a5f8c!important;font-weight:800;box-shadow:0 1px 3px rgba(20,30,40,.18)!important');
  c('#novaExpensesSection .nsa-toolbar', 'justify-content:flex-start!important;gap:12px!important');
  c('#novaExpensesSection .nsa-toolbar>.btn-primary', 'margin-inline-start:auto');
  /* expenses totals: a name, its figure right beside it, then the bar */
  c(RP + ' #nxExpTot .nx-et-l', 'display:grid!important;grid-template-columns:max-content max-content minmax(0,1fr);grid-auto-flow:row dense;grid-column:1/-1;grid-row:2;width:100%!important;justify-self:stretch;column-gap:14px;row-gap:8px');
  c(RP + ' #nxExpTot .nx-etc:not(.nx-ett)', 'display:contents!important');
  c(RP + ' #nxExpTot .nx-etc:not(.nx-ett)>small', 'grid-column:1;text-align:end;font-size:15px;align-self:center');
  c(RP + ' #nxExpTot .nx-etc:not(.nx-ett)>b', 'grid-column:2;text-align:start!important;align-self:center;font-size:16px');
  c(RP + ' #nxExpTot .nx-etc:not(.nx-ett)>.nx-bar', 'grid-column:3;align-self:center');
  c('#novaExpensesSection tr[data-nsa-voided] td:not(:last-child) strong', 'text-decoration:none!important');
  c('.nx-vn', 'text-decoration:line-through;text-decoration-thickness:2px');
  c(RP + ' #nxExpTot .nx-et-l .nx-ett', 'grid-column:1/-1!important;grid-row:auto!important;order:9;flex-direction:row!important;align-items:baseline!important;justify-content:flex-start;gap:14px;margin-top:4px!important;padding-top:8px!important;border-top:1px solid #dfe5eb!important');
  c(RP + ' #nxExpTot .nx-et-l .nx-ett b', 'font-size:20px');
  /* the activity log: a wide window, a real close button */
  c('html body #nxActLog .nx-al-card', 'width:min(1120px,calc(100vw - 32px))!important;max-width:1120px!important');
  c('html body #nxActLog th:nth-child(2),html body #nxActLog td:nth-child(2)', 'width:68px');
  c('html body #nxActLog th:nth-child(3),html body #nxActLog td:nth-child(3)', 'width:236px');
  c('html body #nxActLog th:nth-child(5),html body #nxActLog td:nth-child(5)', 'width:132px');
  c('html body #nxActLog td:nth-child(4) small.nx-al-ap', 'display:inline!important;margin-inline-start:12px;white-space:nowrap');
  c('html body #nxActLog td', 'padding-block:8px;line-height:1.4');
  c('html body #nxActLog .nx-al-x', 'align-self:flex-end!important;min-width:132px;min-height:44px;padding:0 22px;font:800 15px Cairo,sans-serif;color:#16202b;background:#fff;border:1.5px solid #8b98a6;border-radius:10px');
  /* invoices: one compact empty line, a notes field of one comfortable line */
  c(IP + ' textarea', 'min-height:52px!important;height:52px!important;font-size:16px!important;line-height:1.5');
  c(IP + ' #novaShiftNotes .nsn-textarea', 'padding:10px 14px!important');
  c(IP + ' .nova-inv-panel:has(#novaInvRows td[colspan])', 'max-height:none');
  c(IP + ' .nova-inv-panel:has(#novaInvRows td[colspan]) #novaInvRows td', 'padding:12px 20px!important');
  c(IP + ' .nova-inv-panel:has(#novaInvRows td[colspan])>.nx-emp-act', 'padding:0 14px 0 0');

  /* R140 round 2: name and number are one group everywhere; cards hug their content */
  var HEROQ = ':is([data-kpi=sales],[data-kpi=net],[data-kpi=profit])';
  var KB = [KQ, HEROQ].map(function (q) { return RP + ' #novaKpiPeriod .nova-kpi' + q; });
  var kbs = function (suf) { return KB.map(function (x) { return x + suf; }).join(','); };
  c(KB.join(','), 'display:flex!important;flex-direction:row!important;flex-wrap:wrap;grid-template-columns:none!important;justify-content:center!important;align-items:baseline!important;align-content:center;gap:2px 14px!important;text-align:center');
  c(kbs('>small'), 'flex:0 0 auto;margin:0!important;grid-area:auto;grid-column:auto;grid-row:auto');
  c(kbs('>strong'), 'flex:0 0 auto;margin:0!important;grid-area:auto;grid-column:auto;grid-row:auto;justify-self:auto');
  c(kbs('>.nova-kpi-delta'), 'flex:0 1 auto;max-width:none;text-align:center;margin:0!important;order:3;grid-area:auto;grid-column:auto;grid-row:auto;justify-self:auto');
  c(RP + ' #novaKpiPeriod .nova-kpi' + HEROQ, 'padding-block:12px!important');
  c(RP + ' #novaKpiPeriod .nova-kpi' + HEROQ + '>small', 'flex:0 0 100%;text-align:center');
  c(RP + ' #novaKpiPeriod .nova-kpi' + KQ, 'justify-self:center;width:auto!important;min-width:130px;padding-inline:12px!important;column-gap:10px!important');
  c(RP + ' #novaKpiPeriod .nova-kpi' + HEROQ + '>.nova-kpi-delta', 'flex:0 0 auto;order:0;align-self:center;max-width:170px');
  c(RPS('sales') + ' #novaPayBreakdown', 'display:flex!important;flex-wrap:wrap;gap:10px;align-content:flex-start');
  c(RPS('sales') + ' #novaPayBreakdown>.nova-panel-title', 'flex:1 0 100%');
  c(RPS('sales') + ' #novaPayBreakdown>div:not(.nova-panel-title):not(.rep-share)', 'flex:1 1 150px!important');
  c(RP + ' #novaProfitSlow .nps-kpis,' + RPS('swap') + ' #npsSummary', 'display:flex!important;flex-wrap:wrap;justify-content:center;gap:10px 14px');
  c(RP + ' #novaProfitSlow .nps-kpis .nps-kpi', 'flex:0 1 auto!important;min-width:190px;display:flex!important;flex-direction:column!important;align-items:center!important;justify-content:center;gap:4px;padding:12px 24px!important;text-align:center');
  c(RPS('swap') + ' #npsSummary .nps-kpi', 'flex:0 1 auto!important;min-width:230px;padding:12px 24px!important');
  c(RP + ' #nxExpTot .nx-et-l .nx-ett', 'display:contents!important');
  c(RP + ' #nxExpTot .nx-et-l .nx-ett>small', 'grid-column:1;order:9;text-align:end;font-size:15px;font-weight:800;align-self:center;margin-top:6px');
  c(RP + ' #nxExpTot .nx-et-l .nx-ett>b', 'grid-column:2;order:9;text-align:start!important;font-size:18px;align-self:center;margin-top:6px');
  c(RP + ' #nxExpTot .nx-et-l .nx-ett>.nx-bar', 'display:block!important;grid-column:3;order:9;height:12px;border-radius:6px;background:#eef1f5;align-self:center;margin-top:6px;overflow:hidden');
  c(RP + ' #nxExpTot .nx-et-l .nx-ett>.nx-bar s', 'display:block;height:100%;width:100%!important;background:#16202b;border-radius:6px');
  c(IP + ' #novaShiftNotes .nsn-textarea', 'font-size:16px!important');
  c('#nxSumR129 .nx-cc em,#nxSumR129 .nx-cc i', 'white-space:normal!important;overflow-wrap:anywhere;min-width:0');
  c(RP + ' #novaIncomeCard>.ni-tbl-wrap td:first-child,' + RP + ' #novaIncomeCard>.ni-tbl-wrap th:first-child', 'text-align:end!important');
  c(RP + ' #novaIncomeCard>.ni-tbl-wrap td,' + RP + ' #novaIncomeCard>.ni-tbl-wrap th', 'padding-inline:10px!important');
  c(RPS('sales') + ' #novaRetReasons:has([data-nx-emp])', 'grid-template-columns:auto auto!important;justify-content:center');

  /* ================================================================ R141 */
  function cm(q, fn) { var keep = css; css = []; fn(); var inner = css.join('\n'); css = keep; css.push('@media ' + q + '{' + inner + '}'); }
  var RL = 'html body #novaPageView.nx-frame>.nx-rail';
  /* 1: the day report belongs to the summary — on the customers list the search and the list are the work, they sit on top */
  c('html body[data-active-page=customers] #novaOwnerDashboardSection,html body[data-active-page=invoices] #novaOwnerDashboardSection', 'display:none!important');
  /* 2: the whole rail is visible with no scrolling — one density for every accounts screen, a tighter one on a short screen */
  c(RL, 'padding:8px 10px 10px!important;gap:6px!important');
  c(RL + ' .nx-list', 'gap:2px!important');
  c(RL + ' .nx-item,' + RL + ' .nova-stock-chip,' + RL + ' .nx-acts>*,' + RL + ' .nova-inv-per>*', 'min-height:36px!important;height:36px!important;padding-block:0!important;font-size:14px!important;line-height:1.2!important;box-sizing:border-box');
  c(RL + ' .nx-item svg', 'width:20px!important;height:20px!important');
  c(RL + ' .rep-grp', 'padding:6px 12px 2px!important;margin:4px 0 0!important;font-size:14px!important;line-height:1.3!important;min-height:0!important;height:auto!important;color:#2f3b47!important');
  c(RL + ' .nx-sum', 'min-height:0!important');
  c(RL + ' .nx-sum .big', 'display:flex!important;flex-direction:row!important;align-items:center!important;justify-content:space-between!important;gap:10px!important;padding:6px 14px!important;min-height:0!important');
  c(RL + ' .nx-sum .big small', 'font-size:14px!important;color:#34404c!important');
  c(RL + ' .nx-sum .big b,' + RL + ' .nx-sum .big strong', 'font-size:20px!important;line-height:1.2!important');
  c(RL + ' .nx-sum .row', 'min-height:28px!important;height:28px!important;font-size:13px!important;padding-block:0!important');
  c(RL + ' .nx-rail-h', 'min-height:0!important;height:auto!important;padding:2px 6px 0!important;margin:2px 0 0!important;font-size:14px!important;line-height:1.3!important;color:#2f3b47!important');
  c(RL + ' .nova-stock-chips,' + RL + ' .nova-inv-per', 'display:grid!important;grid-template-columns:1fr 1fr!important;gap:6px!important');
  c(RL + ' .nova-stock-chip', 'justify-content:space-between!important;padding-inline:10px!important');
  c(RL + ' .nx-tnote', 'grid-column:1/-1;flex-direction:row!important;align-items:center!important;gap:6px!important;padding:4px 8px!important;margin:2px 0 0!important;font-size:13px!important;line-height:1.35!important');
  c(RL + ' .nx-tnote>span', 'flex:1 1 0!important;min-width:0!important;white-space:normal!important;overflow:visible!important;text-overflow:clip!important;overflow-wrap:anywhere');
  c(RL + ' .nx-tnote button', 'min-height:28px!important;height:28px!important;padding:0 8px!important;font-size:13px!important;white-space:nowrap;align-self:center!important;flex:none');
  [CP, IP].forEach(function (P) {
    c(P + '>.nx-rail .nx-acts', 'display:grid!important;grid-template-columns:1fr 1fr!important;gap:6px!important;margin-top:6px!important;padding-top:8px!important');
    c(P + '>.nx-rail .nx-acts>*', 'padding-inline:8px!important;font-size:13.5px!important;min-width:0');
    c(P + '>.nx-rail .nx-acts>#nxUndoBtn', 'grid-column:1/-1;max-width:none!important');
    c(P + '>.nx-rail .nx-acts>:last-child:nth-child(even)', 'grid-column:1/-1');
  });
  c(RP + '>.nx-rail .nx-acts', 'margin-top:6px!important;padding-top:8px!important;gap:6px!important');
  cm('(max-height:940px)', function () {
    c(RL, 'padding:6px 10px 8px!important;gap:4px!important');
    c(RL + ' .nx-item,' + RL + ' .nova-stock-chip,' + RL + ' .nx-acts>*,' + RL + ' .nova-inv-per>*', 'min-height:30px!important;height:30px!important');
    c(RL + ' .nx-rail-h', 'display:none!important');
    c(RL + ' .nx-item svg', 'width:18px!important;height:18px!important');
    c(RL + ' .rep-grp', 'padding:3px 12px 0!important;margin:2px 0 0!important');
    c(RL + ' .nx-sum .big', 'padding:3px 14px!important');
    c(RL + ' .nx-sum .row', 'min-height:24px!important;height:24px!important');
    c(RL + ' .nx-tnote', 'padding:2px 8px!important;font-size:13px!important');
    c(RL + ' .nx-tnote button', 'min-height:32px!important;height:32px!important');
    [CP, IP, RP].forEach(function (P) { c(P + '>.nx-rail .nx-acts', 'margin-top:4px!important;padding-top:6px!important;gap:4px!important'); });
  });
  cm('(max-height:740px)', function () {
    c(RL, 'padding:4px 10px 6px!important;gap:3px!important');
    c(RL + ' .nx-item,' + RL + ' .nova-stock-chip,' + RL + ' .nx-acts>*,' + RL + ' .nova-inv-per>*', 'min-height:27px!important;height:27px!important');
    c(RL + ' .nx-sum .big', 'padding:2px 12px!important');
    c(RL + ' .nx-sum .row', 'min-height:22px!important;height:22px!important');
    [CP, IP, RP].forEach(function (P) { c(P + '>.nx-rail .nx-acts', 'margin-top:2px!important;padding-top:4px!important;gap:3px!important'); });
  });
  /* the expiry toast sits above the stamp, never on the title row */
  ['reports', 'customers', 'invoices'].forEach(function (k) { c('html body[data-active-page=' + k + '] #toastContainer.nx-near:not(#q0#q1#q2#q3#q4#q5#q6#q7#q8#q9#q10#q11#q12),html body[data-active-page=' + k + '] #toastContainer:not(#q0#q1#q2#q3#q4#q5#q6#q7#q8#q9#q10#q11#q12)', 'top:auto!important;bottom:150px!important;left:50%!important;right:auto!important;transform:translateX(-50%)!important'); });
  /* 3 / 4: an empty state is ONE row (message + its single action); no card with a lonely button in the middle of white */
  var EC = function (x) { return [RPS('sum'), RPS('sales'), CP, IP].map(function (P) { return P + ' ' + x; }).join(','); };
  c(EC('.nova-empty-card'), 'display:flex!important;flex-direction:row!important;flex-wrap:wrap;align-items:center!important;justify-content:center!important;gap:6px 16px!important;min-height:0!important;height:auto!important;padding:8px 18px!important');
  c(EC('.nova-empty-card .nova-empty-ico'), 'display:none!important');
  c(EC('.nova-empty-card strong'), 'font-size:16px!important;margin:0!important');
  c(EC('.nova-empty-card span'), 'font-size:14px!important;margin:0!important;color:#34404c!important');
  c(EC('.nova-empty-card button'), 'min-height:40px!important;margin:0!important');
  c(RP + ' #novaExpensesSection .nsa-empty', 'display:flex!important;flex-direction:row!important;align-items:center!important;justify-content:center!important;flex-wrap:wrap;gap:6px 16px!important;padding:8px 16px!important;min-height:0!important;height:auto!important');
  c(RP + ' #novaExpensesSection .nsa-empty>*', 'margin:0!important');
  c(RP + ' #novaExpensesSection .nsa-empty button', 'min-height:40px!important');
  c(RP + ' #novaExpensesSection:has(.nsa-empty [data-nsa-act=addexp]) .nsa-toolbar>.btn-primary', 'display:none!important');
  c(RP + ' #novaExpensesSection .nsa-table-wrap:has(.nsa-empty)>.nx-foot', 'display:none!important');
  c(RP + ' #novaExpensesSection #nxExpTot:not(:has(.nx-ett))', 'display:flex!important;flex-wrap:wrap;align-items:center;gap:4px 16px;padding:10px 16px!important;min-height:0!important;height:auto!important');
  c(RP + ' #novaExpensesSection #nxExpTot:not(:has(.nx-ett))>*', 'margin:0!important;padding:0!important;min-height:0!important;width:auto!important');
  c(RP + ' #novaExpensesSection #nxExpTot:not(:has(.nx-ett)) .nx-et-h', 'display:flex!important;gap:12px;align-items:center');
  c(IP + ' #novaShiftNotes .nsn-textarea', 'flex:0 1 480px!important;width:480px!important;max-width:100%!important;height:48px!important;min-height:48px!important');
  c(IP + ' #novaShiftNotes .nsn-form', 'justify-content:flex-start!important');
  c(IP + ' #novaShiftNotes .nsn-empty', 'padding:4px 2px!important;min-height:0!important;height:auto!important;background:none!important;text-align:start!important;font-size:14px!important');
  c(IP + ' #novaShiftNotes .nsn-list', 'min-height:0!important;height:auto!important');
  c('#nxSumR129 .nx-offs', 'display:flex!important;flex-direction:column!important;gap:10px!important');
  c('#nxSumR129 .nx-offs>.nx-ol,#nxSumR129 .nx-offs>.nx-pl', 'display:flex!important;flex-direction:row!important;text-align:start!important;flex-wrap:wrap;align-items:center;gap:4px 14px;padding:10px 16px!important;min-height:0!important;height:auto!important;width:auto!important');
  c('#nxSumR129 .nx-offs>.nx-ol>*,#nxSumR129 .nx-offs>.nx-pl>*', 'margin:0!important');
  /* 5: the income statement uses the panel — statement | figure | share of net sales, the three tiles beside it */
  c(RP + '[data-rsec=inc] #novaIncomeCard', 'grid-template-columns:minmax(0,2.6fr) minmax(250px,1fr)!important;column-gap:24px!important;grid-template-rows:auto auto auto 1fr auto auto!important');
  c(RP + ' #novaIncomeCard>.ni-tbl-wrap', 'grid-column:1!important;justify-self:stretch!important;width:100%!important');
  c(RP + ' #novaIncomeCard>.ni-tbl-wrap table', 'width:100%!important;table-layout:fixed!important');
  c(RP + ' #novaIncomeCard>.nx-inc-side', 'grid-column:2!important;margin-inline-start:0!important');
  c(RP + ' #novaIncomeCard>.ni-tbl-wrap th:nth-child(1),' + RP + ' #novaIncomeCard>.ni-tbl-wrap td:nth-child(1)', 'width:42%');
  c(RP + ' #novaIncomeCard>.ni-tbl-wrap th:nth-child(2),' + RP + ' #novaIncomeCard>.ni-tbl-wrap td:nth-child(2)', 'width:30%;text-align:start!important;white-space:nowrap');
  c(RP + ' #novaIncomeCard>.ni-tbl-wrap th.nx-pct,' + RP + ' #novaIncomeCard>.ni-tbl-wrap td.nx-pct', 'width:28%;text-align:start!important;color:#3f4b57;font-size:14px;white-space:nowrap');
  c(RP + ' #novaIncomeCard>.ni-warn', 'grid-column:1/-1!important;grid-row:5!important;margin:0!important;padding:10px 16px!important;border-radius:10px;background:#fff4e0;border:1px solid #d9a441;color:#4f3200!important;font-size:14.5px!important;font-weight:700;line-height:1.5');
  c(RP + ' #novaIncomeCard>.nx-closer', 'grid-row:6!important');
  /* 6: suppliers — the hidden-test notice is one quiet row; the total shows once (toolbar) */
  c(RPS('sup') + ' #novaSupplierAccountsSection', 'display:grid!important;grid-template-columns:minmax(0,1fr) auto auto;align-items:center;column-gap:12px;row-gap:10px');
  c(RPS('sup') + ' #novaSupplierAccountsSection>.nsa-hero', 'order:1;grid-column:1/-1');
  c(RPS('sup') + ' #novaSupplierAccountsSection>p.nsa-muted', 'order:2;margin:0!important;font-size:14px!important;color:#34404c!important;line-height:1.4');
  c(RPS('sup') + ' #novaSupplierAccountsSection>details.nsa-testnames', 'order:3;margin:0!important');
  c(RPS('sup') + ' #novaSupplierAccountsSection>details.nsa-testnames:not([open])>summary', 'min-height:44px!important;display:inline-flex;align-items:center;padding:0 10px!important;font-size:14px!important');
  c(RPS('sup') + ' #novaSupplierAccountsSection>details.nsa-testnames[open]', 'grid-column:1/-1;order:3');
  c(RPS('sup') + ' #novaSupplierAccountsSection>.btn', 'order:4;min-height:34px!important;height:34px;padding:0 12px!important;font-size:14px!important;margin:0!important');
  c(RPS('sup') + ' #novaSupplierAccountsSection>.nsa-toolbar', 'order:5;grid-column:1/-1');
  c(RPS('sup') + ' #novaSupplierAccountsSection>.nsa-table-wrap', 'order:6;grid-column:1/-1');
  c(RPS('sup') + ' #novaSupplierAccountsSection>p:empty', 'display:none!important');
  /* 7: the activity log — the search sits in the dialog's own theme and a sensible width; the body is readable */
  c('html body #nxActLog .nx-al-q input', 'flex:0 1 520px!important;max-width:520px;background:#161b22!important;color:#e8edf2!important;border:1px solid #5b6877!important;font-size:15px!important');
  c('html body #nxActLog .nx-al-q input::placeholder', 'color:#aab6c3!important;opacity:1');
  c('html body #nxActLog .nx-al-q small', 'font-size:14px!important;color:#d3dbe4!important');
  c('html body #nxActLog td', 'font-size:15px!important');
  c('html body #nxActLog th', 'font-size:14px!important;color:#c6d0da!important');
  c('html body #nxActLog td small', 'font-size:14px!important');
  /* 8: helper texts are 14px and a dark grey everywhere on the accounts screens (stamp / backup line / group titles / hints) */
  c(PV + ' :is(small,th,.nsa-muted,.nx-dmuted,.nps-sub,.nps-kpi-lbl,.nsn-empty,.nx-inc-per,.nx-split-l,.nx-ab-bk,.rep-act-go):not(.nx-ab-warn)', 'font-size:14px!important;color:#34404c!important');
  c(PV + ' .nx-ab-bk', 'color:#8f1d12!important;font-weight:600');
  c(PV + ' :is(.nsa-badge,.btn-danger,.nova-return-btn:not(.nx-act),.nova-chip)', 'font-size:13px!important');
  c(PV + ' .nx-acct-title small', 'font:600 15px Cairo,sans-serif;color:#2f3b47;margin-inline-start:14px;padding-inline-start:14px;border-inline-start:2px solid #b7c2cd;vertical-align:middle');

  /* 9: a short screen ends on a bar (not on dead white): on every accounts screen the last thing is one closing bar, at the bottom of the window when the content is short */
  c('#nxEnd', 'box-sizing:border-box;display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:44px;margin:16px 0 0!important;padding:0 18px;border:1px solid #d5dde5;border-radius:12px;background:#f4f6f9;color:#34404c;font:600 14px/1.4 Cairo,sans-serif');
  cm('(min-width:801px)', function () {
    c('#nxEnd.nx-end-fixed', 'position:absolute;margin:0!important;left:max(14px,calc((100vw - 280px - 1240px)/2));right:calc(280px + max(14px,calc((100vw - 280px - 1240px)/2)))');
    c('html:not([dir=rtl]) body #nxEnd.nx-end-fixed', 'right:max(14px,calc((100vw - 280px - 1240px)/2));left:calc(280px + max(14px,calc((100vw - 280px - 1240px)/2)))');
  });
  c('#nxEnd b', 'font-weight:800;color:#16202b');
  c(RP + ' .nx-rail .nx-acts>.nx-act', 'font-size:14px!important');
  c(RP + '>#nxEnd,' + CP + '>#nxEnd,' + IP + '>#nxEnd', 'display:flex!important;order:99!important');
  c(RP + '>#nxEnd.nx-end-off,' + CP + '>#nxEnd.nx-end-off,' + IP + '>#nxEnd.nx-end-off', 'display:none!important');
  /* an empty profile builds the summary card before the title bar — the title always leads */
  c(RPS('sum') + '>#nxAcctBar', 'order:-5!important');
  /* an empty customers list: one row, one action (the rail already offers import and the count) */
  c(CP + ' #novaCustEmpty .nova-cust-import,' + CP + ' #novaCustEmpty .nx-foot', 'display:none!important');
  c('html body[data-active-page=reports] #novaPageView[data-rsec=sum]>#nxEnd,html body[data-active-page=reports] #novaPageView[data-rsec=sum]>#nxEnd.nx-end-fixed', 'grid-column:1/-1');
  /* ===================== R142 ===================== */
  c(RP + ' #novaRepMoney .rep-mc', 'padding-top:12px!important;padding-bottom:12px!important;gap:6px!important');
  c(RP + ' #novaRepMoney .nx-mr', 'min-height:40px!important;padding-block:6px!important');
  c(RP + ' #novaRepMoney .nx-split-l>i', 'min-height:48px!important;padding-block:6px!important');
  /* the rail spreads to the bottom edge: the list grows (rows up to 54px), the action group sits on the bottom */
  c(RL + ' .rep-secs', 'flex:1 1 auto!important;display:flex!important;flex-direction:column;justify-content:space-between');
  c(RL + ' .rep-secs>.nx-item', 'flex:1 1 auto;max-height:54px');
  c(RL + ' .rep-secs>.rep-grp', 'flex:none');
  [CP, IP, RP].forEach(function (P) { c(P + '>.nx-rail .nx-acts', 'margin-top:auto!important'); });
  /* 2. an empty list: the shift notes fold into one line until there is something to note or the user opens them */
  /* ===================== R143 ===================== */
  /* companions: real, small cards that sit under a short screen (no stretched empty cards) */
  c('.nx-cq', 'box-sizing:border-box;background:#fff;border:1px solid #d5dde5;border-radius:12px;padding:12px 18px 14px;margin:0;color:#16202b');
  c('.nx-cq>h3', 'margin:0 0 10px;font:800 17px/1.3 Cairo,sans-serif;color:#16202b;height:auto');
  c('.nx-cq .nx-tiles', 'display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px');
  c('.nx-cq .nx-tiles.nx-t3', 'grid-template-columns:repeat(3,minmax(0,1fr))');
  c('.nx-cq .nx-tiles.nx-t2', 'grid-template-columns:repeat(2,minmax(0,1fr))');
  c('.nx-cq .nx-ct', 'display:flex;flex-direction:column;gap:2px;justify-content:center;min-height:68px;padding:8px 14px;border:1px solid #dfe5eb;border-radius:10px;background:#f7f9fb');
  c('.nx-cq .nx-ct small', 'font:600 14px/1.3 Cairo,sans-serif;color:#34404c');
  c('.nx-cq .nx-ct b', 'font:800 20px/1.3 Cairo,sans-serif;color:#16202b');
  c('.nx-cq .nx-ct i', 'font:600 13px/1.3 Cairo,sans-serif;color:#46525f;font-style:normal');
  c('.nx-cq .nx-ct.nx-late b', 'color:#a8470a');
  c('.nx-cq .nx-cats', 'display:flex;flex-wrap:wrap;gap:8px 12px');
  c('.nx-cq .nx-cat', 'flex:1 1 calc(25% - 12px);min-width:230px;display:flex;align-items:center;gap:12px;min-height:56px;padding:6px 8px 6px 14px;border:1px solid #dfe5eb;border-radius:10px;background:#f7f9fb');
  c('.nx-cq .nx-cat>span', 'flex:1;font:700 15px/1.3 Cairo,sans-serif;color:#16202b');
  c('.nx-cq .nx-cat>span i', 'display:block;font:600 13px/1.3 Cairo,sans-serif;color:#46525f;font-style:normal');
  c('.nx-cq .nx-cat>b', 'font:800 17px/1.3 Cairo,sans-serif;color:#16202b;white-space:nowrap');
  c('.nx-cq .nx-rr', 'display:grid;grid-template-columns:1.2fr 1.4fr 1fr 1fr;gap:12px;align-items:center;min-height:44px;padding:4px 14px;border-top:1px solid #e6ebf0;font:600 14px/1.3 Cairo,sans-serif;color:#1f2a36');
  c('.nx-cq .nx-rr:first-of-type', 'border-top:0');
  c('.nx-cq .nx-rr b', 'font-weight:800');
  c('.nx-cq .nx-rr strong', 'font:800 15px/1.3 Cairo,sans-serif;text-align:end');
  c('.nx-cq .nx-rn', 'display:flex;align-items:center;justify-content:space-between;gap:12px;min-height:56px;padding:4px 14px;color:#34404c;font:600 14.5px/1.4 Cairo,sans-serif');
  c('.nx-cq .nx-qk', 'display:flex;flex-wrap:wrap;gap:10px;margin:0');
  c('#nxCmpQuick', 'display:flex!important;flex-direction:row;align-items:center;gap:18px;padding:10px 18px!important');
  c('#nxCmpQuick>h3', 'margin:0!important;flex:none');
  c('.nx-cq .nx-qk .btn,.nx-cq .nx-cat .btn,.nx-cq .nx-rn .btn', 'min-height:44px');
  c('.nx-cq .nx-cat .btn', 'min-height:36px;padding-inline:12px');
  /* the invoices list with nothing in it is ONE strip: message + the two actions side by side */
  var HE = IP + ' .nova-inv-panel:has(#novaInvRows td[colspan])';
  c(HE + ' #nxInvBar', 'display:none!important');
  c(HE, 'display:block!important;padding:0!important;height:auto!important;min-height:0!important');
  c(HE + ' table,' + HE + ' tbody,' + HE + ' tr,' + HE + ' .nova-tbl-scroll,' + HE + '>div', 'display:block!important;width:auto!important;border:0!important;margin:0!important;padding:0!important;height:auto!important;min-height:0!important;background:transparent!important');
  c(HE + ' td[colspan]', 'display:flex!important;align-items:center;gap:10px;min-height:58px;padding:7px 16px!important;font:700 15px/1.4 Cairo,sans-serif;color:#16202b;text-align:start;border:0!important');
  c(HE + ' td[colspan]>.btn', 'margin-inline-end:0!important;margin-inline-start:0!important;min-height:44px!important');
  c(HE + ' td[colspan]>.btn:first-of-type', 'margin-inline-start:auto!important');
  c('html body #novaPageView #novaSupplierAccountsSection>.nx-cq' + ':not(' + new Array(21).join('#a') + ')', 'order:20!important;grid-column:1/-1!important;align-self:stretch!important;max-width:none!important');
  c(RPS('sales') + '>.nx-cq', 'display:block!important');
  c(RP + '.nx-vfix,' + CP + '.nx-vfix,' + IP + '.nx-vfix', 'padding-bottom:0!important');
  /* sales: payments in one row, the two empty cards side by side as strips, totals in one row (cards hug their numbers) */
  var BE = RPS('sales') + '>.nova-rep-bento';
  c(BE, 'grid-template-columns:1fr 1fr!important;gap:12px!important');
  c(BE + '>#novaPayBreakdown', 'grid-column:1/-1!important;flex-wrap:wrap!important;gap:10px!important;padding:10px 16px 12px!important;height:auto!important');
  c(BE + '>#novaPayBreakdown>.nova-panel-title', 'flex:1 1 calc(100% - 156px)!important;margin:0!important;height:40px!important;white-space:nowrap!important');
  c(BE + '>#novaPayBreakdown>.rep-share', 'position:static!important;flex:none!important;order:2');
  c(BE + '>#novaPayBreakdown>.nova-panel-title', 'order:1');
  c(BE + '>#novaPayBreakdown>div:not(.nova-panel-title):not(.rep-share)', 'order:3');
  c(BE + '>#novaPayBreakdown>div:not(.nova-panel-title):not(.rep-share)', 'flex:1 1 calc(20% - 10px)!important;min-width:0!important;box-sizing:border-box!important;height:auto!important;min-height:64px!important;padding:8px 12px!important;margin:0!important;justify-content:center;gap:2px!important');
  c(BE + '>#novaPayBreakdown>div>span', 'display:block!important;-webkit-line-clamp:unset!important;overflow:visible!important;text-overflow:clip!important;white-space:normal!important;max-height:none!important;font-size:14px!important;line-height:1.3!important');
  c(BE + '>#novaRetReasons:has(.nx-emp-act),' + BE + '>#novaTopSellers:has(.nx-emp-act)', 'display:flex!important;align-items:center;gap:12px!important;grid-column:auto!important;height:auto!important;min-height:58px!important;padding:6px 16px!important');
  c(BE + '>#novaRetReasons:has(.nx-emp-act)>.nova-panel-title,' + BE + '>#novaTopSellers:has(.nx-emp-act)>.nova-panel-title', 'flex:none!important;margin:0!important;height:auto!important;font-size:16px!important');
  c(BE + '>#novaRetReasons:has(.nx-emp-act)>div:not(.nova-panel-title):not(.rep-share):not(.nx-emp-act),' + BE + '>#novaTopSellers:has(.nx-emp-act)>div:not(.nova-panel-title):not(.rep-share):not(.nx-emp-act)', 'flex:1 1 auto!important;height:auto!important;min-height:0!important;padding:0!important;font-size:14.5px!important;color:#34404c!important;background:transparent!important;border:0!important');
  c(BE + '>#novaRetReasons:has(.nx-emp-act)>.rep-share,' + BE + '>#novaTopSellers:has(.nx-emp-act)>.rep-share', 'display:none!important');
  c(BE + '>#novaRetReasons:has(.nx-emp-act)>.nx-emp-act,' + BE + '>#novaTopSellers:has(.nx-emp-act)>.nx-emp-act', 'flex:none!important;height:auto!important;min-height:0!important;padding:0!important');
  c(RPS('sales') + '>#novaKpiTotals', 'display:flex!important;align-items:center;gap:16px;padding:8px 16px!important;height:auto!important');
  c(RPS('sales') + '>#novaKpiTotals>.nova-kpi-group-title', 'flex:none!important;margin:0!important;height:auto!important');
  c(RPS('sales') + '>#novaKpiTotals>.nova-kpis', 'flex:1 1 auto!important;margin:0!important;grid-template-columns:repeat(2,minmax(0,1fr))!important');
  c(RPS('sales') + '>#novaKpiTotals .nova-kpi', 'min-height:0!important;padding:8px 14px!important;height:auto!important');
  c(RPS('sales') + '>#novaKpiTotals>.rep-share', 'position:static!important;flex:none');
  /* money: the cards hug their rows, the arrow sits in the corner */
  c(RP + ' #novaRepMoney .rep-mc', 'position:relative;padding:10px 16px!important;gap:4px!important');
  c(RP + ' #novaRepMoney .rep-mc>.rep-act-go', 'position:absolute!important;top:8px;inset-inline-end:10px;width:36px!important;min-height:36px!important;height:36px!important;padding:0!important;margin:0!important');
  c(RP + ' #novaRepMoney .nx-mr', 'min-height:34px!important;padding-block:4px!important');
  c(RP + ' #novaRepMoney .nx-split-l>i', 'min-height:44px!important;padding-block:4px!important');
  /* R143: every empty-state / strip / shortcut button is the one 44px primary-or-secondary */
  c(RP + ' .nx-emp-act .btn,' + RP + ' #novaRepEmpty .btn,' + RP + ' .nx-cq .btn,' + CP + ' #novaCustEmpty .btn,' + CP + ' .nx-cq .btn,' + IP + ' .nx-cq .btn,' + IP + ' td[colspan] .btn,' + IP + ' .nova-empty-card .btn,' + RP + ' .nova-empty-card .btn', 'min-height:44px!important;height:44px!important;padding:0 16px!important;border-radius:10px!important;font-size:15px!important');
  c(IP + ' #novaInvRows td[colspan]', 'padding:7px 16px!important');
  var X30 = ':not(' + new Array(31).join('#a') + ')';
  /* R152: the empty-invoices card hugs its content — message, then the buttons at their own width, all in one row (no 1000px button, no button wrapping under the card), the card is as wide as that row */
  cx(HE, 'display:flex!important;flex-wrap:nowrap!important;align-items:center!important;gap:12px!important;width:fit-content!important;max-width:100%!important;padding-inline-end:0!important');
  cx(HE + ' td[colspan]', 'flex-wrap:nowrap!important;white-space:nowrap!important');
  cx(HE + ' td[colspan]>.btn', 'flex:0 0 auto!important;width:auto!important;min-width:150px!important;padding:0 22px!important;margin-inline-start:0!important');
  cx(HE + '>.nx-emp-act', 'flex:0 0 auto!important;padding:0!important;margin:0!important');
  cx(HE + '>.nx-emp-act>.btn', 'flex:0 0 auto!important;width:auto!important;min-height:44px!important;padding:0 22px!important');
  cx(HE + '>div', 'width:auto!important;flex:0 1 auto!important');
  /* R152: a compare tile is three groups across the full width — label+value at the start, the change in the middle, «before» at the end — each group is as wide as its text, so no dead column inside the tile */
  cx('#novaPageView .nx-cc', 'grid-template-columns:auto auto auto!important;justify-content:center!important;column-gap:28px!important');
  cx('#novaPageView .nx-cc>span', 'grid-column:1!important;grid-row:1!important');
  cx('#novaPageView .nx-cc>b', 'grid-column:1!important;grid-row:2!important');
  cx('#novaPageView .nx-cc>em', 'grid-column:2!important;grid-row:1/span 2!important;justify-self:center!important;align-self:center!important;text-align:center!important');
  cx('#novaPageView .nx-cc>i', 'grid-column:3!important;grid-row:1/span 2!important;justify-self:end!important;align-self:center!important;text-align:end!important');
  /* R143: the status badges were dark-theme pastels on white — readable inks on the light page */
  c('html body #novaPageView.nx-rep #novaRepActs' + X30, 'justify-content:flex-start!important;gap:12px;height:auto!important;min-height:0!important;align-self:start!important');
  c('@media (max-height:800px){' + CP + ' #nxCmpQuick', 'display:none!important}');
  /* R144: money cards hug their rows, buttons stay inside the card, empty tables are one-row strips, the head is an opaque band, the expenses totals strip is one line */
  function cx(sels, body) { c(sels.split('|').map(function (s) { return s + X30; }).join(','), body); }
  cx(RP + ' #novaRepMoney>.rep-mc:not(.nx-mc2)>.rep-act-go', 'position:static!important;inset:auto!important;width:auto!important;min-width:0!important;max-width:100%!important;height:36px!important;min-height:36px!important;padding:0 16px!important;margin:0 auto!important;align-self:center!important;white-space:nowrap!important;overflow:hidden');
  cx(RP + ' #novaRepMoney>.rep-mc:not(.nx-mc2)', 'padding:10px 16px!important;gap:6px!important');
  cx(RP + ' #novaRepMoney .nx-mrs', 'gap:6px!important');
  cx(RP + ' #novaRepMoney .nx-mr', 'min-height:34px!important;padding:3px 14px!important');
  cx(RP + ' #novaRepMoney>.rep-mc.nx-mc2', 'padding:10px 18px!important;row-gap:8px!important;align-content:start!important;min-height:0!important');
  cx(RP + ' .nx-mc2 .nx-split-l i', 'min-height:36px!important;padding:3px 14px!important');
  cx(RP + ' .nx-mc2 .nx-split-c i', 'min-height:36px!important;padding:3px 16px!important');
  cx(RP + ' #novaRepMoney>.rep-mc.nx-mc2>b', 'line-height:1.1!important');
  cx(RP + ' #novaRepMoney>.rep-mc.nx-mc2>small', 'line-height:1.2!important');
  cx(RP + ' #nxMoneyDlv .nx-dc', 'min-height:52px!important;padding:3px 14px!important');
  cx('#novaProfitSlow .nps-wrap.nx-emptytbl table|#novaProfitSlow .nps-wrap.nx-emptytbl tbody|#novaProfitSlow .nps-wrap.nx-emptytbl tr', 'display:block!important;width:100%');
  cx('#novaProfitSlow .nps-wrap.nx-emptytbl td', 'display:flex!important;flex-direction:row;align-items:center;justify-content:center;flex-wrap:wrap;gap:6px 18px;padding:7px 18px!important;min-height:58px;width:100%!important;max-width:none!important;box-sizing:border-box;flex-wrap:nowrap;white-space:normal');
  cx('#novaProfitSlow .nps-wrap.nx-emptytbl td .nx-emp-act', 'flex:none!important;width:auto!important');
  cx('#novaProfitSlow .nps-sub', 'margin:10px 0 6px!important');
  cx(IP + ' #novaInvoiceSearch.nx-hs', 'z-index:6!important;top:-12px!important;margin-top:-12px!important;padding-top:12px!important;padding-bottom:12px!important;box-sizing:content-box;background:#fff!important;box-shadow:none');
  cx(IP.replace(/^html /, 'html[data-nova-theme=dark] ') + ' #novaInvoiceSearch.nx-hs', 'background:#0c0e12!important;box-shadow:none');
  cx(RP + ' .nova-kpi-delta:has(.nx-mg)', 'display:inline-flex!important;align-items:baseline;justify-content:center;gap:8px;flex-wrap:wrap');
  cx(RP + ' .nova-kpi-delta .nx-mg', 'font-style:normal');
  cx(RP + ' .nx-inc-side .nx-is span', 'display:flex!important;align-items:baseline;gap:8px');
  cx(RP + ' .nx-inc-side .nx-is span i', 'font-style:normal');
  ['reports', 'customers', 'invoices'].forEach(function (k) { cx('html body[data-active-page=' + k + '] #nxAccToast', 'bottom:150px!important'); });
  cx('#novaPharmacySwaps .nps-sub', 'margin:10px 0 6px!important');
  cx('#novaPharmacySwaps .nps-empty', 'margin-bottom:0!important');
  cx(RP + '[data-rsec=inc] #novaIncomeCard', 'grid-template-rows:auto auto auto 1fr auto!important;row-gap:10px!important;padding-bottom:18px!important');
  cx(RP + '[data-rsec=inc] #novaIncomeCard>.nx-closer', 'grid-row:5!important;margin-top:2px!important');
  cx('#novaPharmacySwaps h4:nth-of-type(2)', 'margin-top:-4px!important');
  cx('#novaProfitSlow .nps-head', 'margin-bottom:6px!important;padding-bottom:6px!important');
  cx('#novaProfitSlow .nps-kpis', 'margin-bottom:12px!important');
  cx('#novaProfitSlow .nx-closer', 'margin-top:0!important');
  cx('#novaProfitSlow .nx-cq', 'padding-bottom:10px!important');
  cx(RP + ' .nx-sum129 .nx-cmp', 'margin-bottom:6px!important;padding:8px 12px!important');
  cx(RP + ' #nxExpTot.nx-et0', 'display:flex!important;flex-direction:row;align-items:center;justify-content:space-between;gap:14px;padding:8px 16px!important;min-height:0!important');
  cx(RP + ' #nxExpTot.nx-et0 .nx-et-h', 'padding:0!important;margin:0!important');
  cx(RP + ' #nxExpTot.nx-et0 .nx-et-l', 'display:block!important;flex:1 1 auto;margin:0!important;text-align:end');
  var LT = 'html:not([data-nova-theme=dark]) ';
  c(LT + '#novaExpensesSection .nsa-badge-draft', 'color:#7a4b00!important;border-color:#b7791f!important');
  c(LT + '#novaExpensesSection .nsa-badge-approved', 'color:#0b5c80!important;border-color:#2b8db8!important');
  c(LT + '#novaExpensesSection .nsa-badge-paid', 'color:#11663a!important;border-color:#2f9a5d!important');
  c(LT + '#novaExpensesSection .nsa-badge-rejected', 'color:#a31515!important;border-color:#d05050!important');
  c('html body #novaPageView #novaInvRows td[colspan]' + X30, 'padding:7px 16px!important;min-height:58px!important');
  c('html body #novaPageView #novaInvRows td[colspan]>.btn' + X30, 'margin:0!important');
  c('html body #novaPageView #novaShiftNotes.nx-nc .nsn-form' + X30 + ',html body #novaPageView #novaShiftNotes.nx-nc .nsn-list' + X30, 'display:none!important');
  c('#novaShiftNotes.nx-nc', 'padding-block:10px!important');
  c('#novaShiftNotes.nx-nc .nsn-header', 'margin:0!important');
  c('html body #novaPageView #novaShiftNotes .nx-nc-btn' + X30, 'display:none');
  c('html body #novaPageView #novaShiftNotes.nx-nc .nx-nc-btn' + X30, 'display:inline-flex;align-items:center;min-height:36px;padding:0 14px;font-size:14px;font-weight:700;margin-inline-start:auto');
  /* 3. the hourly chart with nothing to draw is a quiet line */
  c('html body #novaPageView #novaRepHours.nx-h0' + X30, 'height:auto!important;min-height:0!important;flex-direction:row!important;align-items:center!important;justify-content:flex-start!important;gap:18px!important;padding:12px 18px!important');
  c('html body #novaPageView #novaRepHours.nx-h0 .rep-bars' + X30 + ',html body #novaPageView #novaRepHours.nx-h0 .rep-ax' + X30, 'display:none!important');
  c('html body #novaPageView #novaRepHours.nx-h0' + X30 + ',html body #novaPageView:has(#novaRepHours.nx-h0)>#novaRepActs' + X30, 'grid-column:1/-1!important;align-self:start!important');
  c('html body #novaPageView:has(#novaRepHours.nx-h0)>#novaRepActs' + X30, 'height:auto!important;min-height:0!important');
  c('html body #novaPageView #novaRepHours.nx-h0 .rep-share' + X30, 'display:none!important');
  c('#novaRepHours .nx-h0m', 'display:none');
  c('html body #novaPageView #novaRepHours.nx-h0 .nx-h0m' + X30, 'display:block;font-size:14px;color:#34404c');
  c('html body #novaPageView #novaRepHours.nx-h0 .rep-h' + X30, 'margin:0!important;height:auto!important');
  /* 5. the quiet texts read like the rest: bigger, darker */
  c('#nxAbStatus:not(.nx-ab-warn),#nxAbStatus .nx-ab-bk', 'font-size:15px!important;color:#1f2a36!important;font-weight:600!important');
  c('#nxEnd,#nxEnd span', 'font-size:15px!important;color:#1f2a36!important;font-weight:600!important');
  c('#nxEnd b', 'font-size:15px!important;color:#0f1720!important;font-weight:800!important');
  c(RL + ' .rep-grp', 'font-size:15px!important;color:#16202b!important;font-weight:800!important');
  c('html body #nxActLog .nx-al-sub', 'font-size:15px!important;color:#e6edf3!important;font-weight:500!important');
  c('html body #nxActLog th', 'font-size:14px!important;color:#e0e7ee!important;font-weight:700!important');
  c('html body #nxActLog .nx-al-q small', 'font-size:14.5px!important;color:#e6edf3!important');
  c('html body #nxActLog td small', 'font-size:14.5px!important');
  /* the log window: scroll shadows say there is more; whole rows are snapped in snapLog() */
  c('html body #nxActLog .nx-al-body', 'background:linear-gradient(#1b2027 30%,rgba(27,32,39,0)),linear-gradient(rgba(27,32,39,0),#1b2027 70%) 0 100%,radial-gradient(farthest-side at 50% 0,rgba(0,0,0,.6),rgba(0,0,0,0)),radial-gradient(farthest-side at 50% 100%,rgba(0,0,0,.6),rgba(0,0,0,0)) 0 100%!important;background-repeat:no-repeat!important;background-attachment:local,local,scroll,scroll!important;background-size:100% 36px,100% 36px,100% 12px,100% 12px!important;scrollbar-width:auto;scrollbar-color:#7a8794 #1b2027');
  /* 6. one button language: primary = solid green, secondary = white with a grey border, danger = red text; 10px corners, 44px (36px inside a table row) */
  var BT = function (x) { return PV + ' ' + x + ':not(#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a#a)'; }, NB = ':not(.nx-act):not(.nsa-filter-btn):not(.nova-stock-chip):not(.nx-nc-btn-x)';
  c(BT('.btn' + NB), 'border-radius:10px!important;min-height:44px;font:700 14px/1.2 Cairo,sans-serif!important;box-shadow:none!important;padding-inline:16px');
  c(BT('.btn-primary' + NB), 'background:#157a3d!important;color:#fff!important;border:1px solid #157a3d!important');
  c(BT('.btn-primary' + NB + ':hover'), 'background:#0f6a33!important');
  c(BT('.btn-secondary' + NB + ',' + PV + ' .btn:not(.btn-primary):not(.btn-danger)' + NB), 'background:#fff!important;color:#1f2a36!important;border:1px solid #aeb9c4!important');
  c(BT('.btn-danger' + NB), 'background:#fff!important;color:#9b1c1c!important;border:1px solid #e0b4b4!important');
  c(BT('table .btn' + NB + ',' + PV + ' .nsa-table-wrap .btn' + NB), 'min-height:36px!important;padding-inline:12px!important;font-size:14px!important');
  c(BT('#nxAcctBar .btn'), 'min-height:44px;font-size:14px!important;font-weight:600!important;color:#1f2a36!important');
  c(PV + ' .nsa-filter-btn,' + PV + ' .nsa-filters', 'border-radius:10px!important');
  /* the undo button disappears when there is nothing to undo (it comes back with the first undoable action) */
  c('#nxUndoBtn:disabled', 'display:none!important');
  c(RP + ' #nxUndoBtn:not(:disabled),#nxUndoBtn:not(:disabled)', 'font-size:14px!important;color:#1f2a36!important');
  /* the invoices page ends above the bottom band that holds the session chip and the build stamp (like the other screens), so neither covers a row */
  c(IP, 'height:calc(100dvh - 48px - 66px)!important;max-height:calc(100dvh - 48px - 66px)!important;min-height:0!important');
  /* 7. the session chip and the build stamp: flat, on the bottom edge, never a floating pill */
  var AP = ['reports', 'customers', 'invoices'].map(function (k) { return 'html body[data-active-page=' + k + ']'; });
  var X40 = ':not(' + new Array(41).join('#a') + ')';
  c(AP.map(function (x) { return x + ' #nxScopeChip' + X40; }).join(','), 'bottom:6px!important;left:10px!important;min-height:34px;padding:1px 6px 1px 12px!important;box-shadow:none!important;border:1px solid #cfd8e0!important;background:#f4f6f9!important;border-radius:10px!important;font-size:13.5px!important');
  c(AP.map(function (x) { return x + ' #nxBuild' + X40; }).join(','), 'bottom:10px!important;border:0!important;background:transparent!important;box-shadow:none!important;padding:0 6px!important;font:700 13px/1.3 Cairo,sans-serif!important;color:#34404c!important');
  /* ===== R145 ===== */
  var X50 = ':not(' + new Array(51).join('#a') + ')';
  /* the rail: items follow each other at a compact rhythm, the action buttons keep a safe edge */
  var RF = 'html body #novaPageView.nx-frame>.nx-rail';
  cx(RF + ' .rep-secs', 'justify-content:flex-start!important;flex:0 0 auto!important');
  cx(RF, 'padding-bottom:14px!important;overflow-y:auto!important');
  cm('(min-height:941px)', function () {
    cx(RF + ' .rep-secs', 'gap:2px!important;margin-bottom:8px!important;padding-bottom:8px!important');
    cx(RF, 'padding-bottom:24px!important');
    cx(RF + ' .rep-secs .nx-item|' + RF + ' .rep-secs .nx-rep-link', 'min-height:40px!important');
    cx(RF + ' .rep-grp', 'margin-top:10px!important;padding:4px 10px 2px!important');
  });
  cx(RF + ' .rep-secs .nx-item:not(.active):hover', 'background:#f1f4f7!important;box-shadow:none!important;border-color:transparent!important');
  cx(RF + ' .rep-secs .nx-item.active', 'background:#dfe9f2!important');
  /* ONE closing bar at the foot: the approval chip on one side, the build stamp next to it, the screen note on the other — same baseline, readable type */
  cm('(min-width:801px)', function () { /* R219 3: this fixed foot bar is the DESKTOP layout */
  cx('html body #novaPageView>#nxEnd', 'position:fixed!important;top:auto!important;bottom:8px!important;left:10px!important;right:290px!important;height:54px!important;min-height:54px!important;margin:0!important;justify-content:flex-start!important;gap:28px!important;padding:0 18px!important;z-index:6!important;display:flex!important;box-sizing:border-box');
  c(AP.map(function (x) { return x + ' #nxScopeChip' + X50; }).join(','), 'bottom:12px!important;left:18px!important;min-height:34px!important;max-height:46px!important;border:0!important;background:transparent!important;border-radius:0!important;padding:1px 6px 1px 6px!important;font-size:14px!important;z-index:7');
  c(AP.map(function (x) { return x + ' #nxBuild' + X50; }).join(','), 'bottom:26px!important;right:auto!important;transform:none!important;font:700 14px/1.3 Cairo,sans-serif!important;color:#34404c!important;padding:0 6px!important;background:transparent!important;border:0!important;z-index:7');
  cx('html body #novaPageView>#nxEnd span|html body #novaPageView>#nxEnd b', 'font-size:14px!important');
  });
  /* money: one scale for the type, cards hug their own content (never stretched to the tallest neighbour), the two buttons share one name pattern and one width */
  cx(RP + ' #novaRepMoney', 'align-items:start!important');
  cx(RP + ' #novaRepMoney>.rep-mc>small', 'font-size:15px!important;font-weight:700!important;color:#26323e!important;line-height:1.3!important');
  cx(RP + ' #novaRepMoney>.rep-mc>b', 'font-size:26px!important;line-height:1.15!important');
  cx(RP + ' #novaRepMoney>.rep-mc:not(.nx-mc2)>.rep-act-go', 'min-width:190px!important;width:190px!important');
  /* R152: the delivery card's stat boxes are one row of equal boxes across the card's full width, and they are what grows with the card (height), so the gaps around them stay small (≤16px) */
  cx(RP + ' #nxMoneyDlv .nx-dl', 'display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr))!important;grid-template-rows:minmax(0,1fr);grid-auto-rows:auto;gap:8px!important;align-items:stretch;align-content:stretch!important');
  cx(RP + ' #nxMoneyDlv .nx-dc', 'flex:none!important;min-height:56px!important;justify-content:center!important;align-content:center;align-self:stretch!important;height:auto!important');
  cx(RP + ' #nxMoneyDlv .nx-dl', 'padding:0!important;margin:0!important;width:100%!important');
  cm('(min-height:880px)', function () { cx(RP + ' #nxMoneyDlv .nx-dc', 'min-height:96px!important'); }); /* R152: on a tall screen the stat boxes are taller instead of the card being full of gaps */
  cx('#novaPageView .nx-cstrip', 'display:flex!important;flex-wrap:wrap;align-items:center;gap:8px 10px;padding:0!important');
  cx('#novaPageView .nx-cstrip>strong', 'font:700 15px/1.3 Cairo,sans-serif;color:#16202b;margin-inline-end:4px');
  cx('#novaPageView .nx-cch', 'display:inline-flex;align-items:center;gap:8px;min-height:40px;padding:4px 12px;border:1px solid #dfe5eb;border-radius:10px;background:#f7f9fb;font:700 14px/1.3 Cairo,sans-serif;color:#16202b;flex:1 1 auto;justify-content:space-between');
  cx('#novaPageView .nx-cch0', 'color:#3a4652');
  cx('#novaPageView #nxCmpCatsS', 'padding:6px 14px!important;display:flex!important;align-items:stretch!important;box-sizing:border-box');
  cx('#novaPageView #nxCmpCatsS .nx-cstrip', 'flex:1 1 auto;align-items:stretch!important');
  cx('#novaPageView #nxCmpCatsS .nx-cstrip>strong', 'align-self:center');
  cx('#novaPageView #nxCmpCatsS .nx-cch', 'align-items:center');
  /* R152 (Nova 3, 6): the empty profit boxes and the empty hourly box are ONE status line each, ≤44px */
  cx('#novaProfitSlow .nps-wrap.nx-emptytbl td', 'min-height:0!important;padding:2px 14px!important;height:40px!important');
  cx('#novaProfitSlow .nps-wrap.nx-emptytbl td .btn', 'min-height:32px!important;height:32px!important;padding:0 16px!important');
  cx('#novaPageView #novaRepHours.nx-h0', 'height:44px!important;min-height:0!important;max-height:44px!important;box-sizing:border-box!important;padding:0 18px!important;overflow:hidden');
  /* R152: the expenses card ends at its last block (≤40px from the last content to the closing bar) */
  cx('#novaPageView #novaExpensesSection', 'padding-bottom:0!important');
  cx('#novaPageView #nxCmpCats', 'padding-bottom:0!important');
  cx(RP + ' #nxMoneyDlv .nx-dn', 'grid-column:1/-1!important;margin:0!important;text-align:center');
  /* profit: the statistics strip spans the card; an empty table is one strip (message on one side, the button always on the other) */
  cx('#novaProfitSlow .nps-kpis', 'display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr))!important;gap:12px!important;width:100%!important;max-width:none!important;justify-content:stretch!important');
  cx('#novaProfitSlow .nps-kpis>*', 'width:auto!important;max-width:none!important;min-width:0!important');
  cx('#novaProfitSlow .nps-wrap.nx-emptytbl td', 'justify-content:space-between!important;gap:18px!important;min-height:56px!important;background:#f6f8fa!important;border:1px dashed #b9c4cf!important;border-radius:12px!important;color:#34404c!important;font-size:14px!important');
  /* invoices: the shortcuts share the row, the empty card is a strip with its buttons on the far side, the recent rows have readable dividers and closer columns */
  cx('.nx-cq .nx-qk', 'flex:1 1 auto;flex-wrap:nowrap!important;justify-content:flex-start');
  cx('.nx-cq .nx-qk .btn', 'flex:1 1 0!important;max-width:240px;min-width:0');
  cx('.nx-cq .nx-rr', 'grid-template-columns:110px 170px 120px 150px!important;justify-content:start!important;gap:24px!important;border-top:1px solid #cdd6df!important');
  /* customers: compact rows, fixed column rhythm, big enough touch targets on the warning strip */
  cx(CP + ' table.nova-data-table', 'table-layout:fixed!important;width:100%!important');
  cx(CP + ' table.nova-data-table th:nth-child(1)', 'width:38%!important');
  cx(CP + ' table.nova-data-table th:nth-child(2)', 'width:13%!important');
  cx(CP + ' table.nova-data-table th:nth-child(3)', 'width:12%!important');
  cx(CP + ' table.nova-data-table th:nth-child(4)', 'width:9%!important');
  cx(CP + ' table.nova-data-table th:nth-child(5)', 'width:29%!important');
  cx(CP + ' table.nova-data-table tbody td', 'padding:6px 12px!important;vertical-align:middle!important');
  cx(CP + ' td.nova-cust-name .nova-cust-namebox', 'display:inline-block!important;vertical-align:middle');
  cx(CP + ' td.nova-cust-name', 'white-space:normal!important;overflow-wrap:anywhere;min-width:0'); /* R168 2: the badge sits on its OWN line under the name — never beside it, so a long name can no longer push it over the mobile column */
  cx(CP + ' td.nova-cust-name [data-cl-badge]', 'display:block!important;width:fit-content;max-width:100%;margin-inline-start:0!important;margin-top:4px!important');
  cx(CP + ' td.nova-cust-name small[data-cl-nolim]', 'display:block!important;margin-top:0!important');
  cx(CP + ' td.nova-cust-acts', 'white-space:nowrap');
  cx(CP + ' td.nova-cust-name', 'white-space:nowrap!important;padding-inline:10px!important');
  cx(CP + ' td.nova-cust-acts .btn', 'min-height:44px!important;margin-inline-end:6px');
  cx(CP + ' #novaDupBanner .nova-dup-in button|' + CP + ' #novaDupBanner button', 'min-height:44px!important;min-width:44px!important;padding:0 16px!important;font-size:14px!important');
  /* the settings button joins the pill of the top buttons */
  c(AP.map(function (x) { return x + ' .nova-nav .nova-top-tools .nova-tab-gear' + X50; }).join(','), 'background:#eef0f3!important;border-radius:12px 0 0 12px!important;margin-inline-start:0!important;height:44px!important;min-height:44px!important');
  c(AP.map(function (x) { return x + ' .nova-nav #novaWaBtn' + X50; }).join(','), 'border-radius:0!important');
  cx(CP + ' tr.nx-more-row td', 'text-align:center!important;padding:10px!important');
  cx(CP + ' tr.nx-more-row .btn', 'min-height:44px!important;padding:0 28px!important');
  cx(CP + ' .nova-page-header .nova-search-wrap|' + IP + ' .nova-page-header .nova-search-wrap', 'flex:1 1 560px!important;max-width:none!important;margin-inline-start:32px');
  cx(CP + ' #novaFilter|' + IP + ' #novaInvoiceSearch .nova-page-search|' + IP + ' #novaFilter', 'width:100%!important;max-width:none!important;flex:1 1 auto!important');
  cx(CP + ' td.nova-cust-name small[data-cl-nolim]', 'display:inline!important;margin-inline-start:8px!important');
  /* expenses: the share button sits inside the filter group */
  cx(RP + ' .nsa-toolbar', 'display:flex!important;align-items:center;gap:0!important;width:fit-content!important;background:#eef2f6!important;border:1px solid #d5dde5!important;border-radius:14px!important;padding:4px 6px!important');
  cx(RP + ' .nsa-toolbar .nsa-filters', 'background:transparent!important;border:0!important;box-shadow:none!important;padding:0!important');
  cx(RP + ' .nsa-toolbar .rep-share', 'margin:0 8px 0 0!important;padding-inline-start:8px!important;border-inline-start:1px solid #cfd8e0!important');
  cx(RP + ' .nsa-toolbar .rep-share-btn', 'border:0!important;background:transparent!important;box-shadow:none!important');
  /* ===== R146 ===== */
  /* 7: icon-to-label gap in the rail */
  cx(RF + ' .rep-secs .nx-item', 'gap:12px!important');
  /* customers: search box capped, big chips, the phone number and its «رقم مكرر» chip stacked (the chip was cut by the cell) */
  cx(CP + ' .nova-page-header .nova-search-wrap', 'flex:0 1 620px!important;max-width:620px!important');
  cx(CP + ' td.nova-cust-name [data-cl-badge]', 'display:flex!important;align-items:center;min-height:44px!important;box-sizing:border-box;padding:0 14px!important');
  cx('html body #novaPageView .nova-dup-in .nova-dup-more', 'min-height:44px!important;padding:0 18px!important;font-size:14px!important');
  cx(CP + ' .nova-phone-row', 'overflow:visible!important;flex-direction:column!important;align-items:flex-start!important;justify-content:center;gap:2px!important');
  cx(CP + ' .nova-phone-row', 'line-height:20px!important');
  cx(CP + ' .nova-phone-row .nova-dup-chip', 'margin:0!important;min-height:22px!important;height:22px!important;line-height:22px!important;padding:0 8px!important;font-size:13.5px!important');
  cx(CP + ' .nova-page-header', 'justify-content:flex-start!important');
  /* invoices: the empty banner, the shortcuts and the recent rows use the whole card width */
  var IE = IP + ' .nova-inv-panel:has(#novaInvRows td[colspan]) #novaInvRows td';
  cx(IE, 'display:flex!important;align-items:center!important;justify-content:flex-start!important;gap:16px!important;padding:12px 20px!important;width:100%!important;box-sizing:border-box');
  cx(IE + ' button|' + IE + ' .btn', 'flex:1 1 0!important;max-width:none!important;min-width:0!important');
  cx('.nx-cq .nx-qk', 'flex:1 1 auto!important;width:100%;justify-content:stretch!important');
  cx('.nx-cq .nx-qk .btn', 'flex:1 1 0!important;max-width:none!important;min-width:0!important');
  cx('.nx-cq .nx-rr', 'grid-template-columns:1fr 1.2fr 1fr 1fr!important;justify-content:stretch!important;gap:24px!important');
  cx('.nx-cq .nx-rr>strong', 'justify-self:end;text-align:end');
  cx('.nx-cq .nx-rr', 'padding-inline:0!important');
  cx('.nx-cq .nx-rr>*', 'padding-inline:0!important;margin-inline:0!important');
  cx('#novaProfitSlow .nx-closer', 'padding:3px 22px!important;line-height:1.2!important;margin-top:-2px!important');
  /* profit: an empty row is ONE block (message + its button side by side) */
  cx('#novaProfitSlow .nps-wrap.nx-emptytbl td', 'justify-content:center!important;gap:24px!important');
  cx('#novaProfitSlow .nps-wrap.nx-emptytbl', 'padding:0!important;border:0!important;background:transparent!important;box-shadow:none!important;max-height:44px!important;height:44px!important;min-height:0!important');
  /* ===== R147 ===== */
  /* the three top money cards share one height and one bottom line (content is not shrunk) */
  cx(RP + ' #novaRepMoney>.rep-mc:not(.nx-mc2)', 'align-self:stretch!important');
  /* the container that took the spare height: its content stays on top, the closing row sits at its foot; empty states are centred */
  cx('html body #novaPageView [data-nx-grown][data-nx-gd=block]', 'display:flex!important;flex-direction:column!important');
  cx('html body #novaPageView #nxMoneyDlv[data-nx-grown]', 'grid-template-rows:none!important;grid-auto-rows:auto!important');
  cx('html body #novaPageView [data-nx-grown][data-nx-gd=grid]:not(#novaIncomeCard)', 'align-content:space-between!important');
  cx('html body #novaPageView [data-nx-grown][data-nx-sp=pin]', 'justify-content:flex-start!important');
  cx('html body #novaPageView [data-nx-grown][data-nx-sp=between]', 'justify-content:space-between!important');
  cx('html body #novaPageView [data-nx-grown][data-nx-sp=evenly]', 'justify-content:space-evenly!important;align-content:space-evenly!important');
  cx('html body #novaPageView #novaCustEmpty[data-nx-grown]', 'align-items:center!important;justify-content:center!important');
  cx('html body #novaPageView .nova-inv-panel[data-nx-grown]:has(#novaInvRows td[colspan])', 'display:flex!important;flex-direction:column!important;justify-content:center!important');
  /* the closing row of the profit card is whole inside the card (its negative bottom margin matched an 18px padding, the card has 12px) */
  cx('#novaProfitSlow .nx-closer', 'margin:4px -12px -12px!important');
  /* control rows use the card's whole width */
  cx(RP + ' .nsa-toolbar', 'width:100%!important;box-sizing:border-box!important;justify-content:space-between!important');
  cx(RP + ' #novaExpensesSection .nsa-toolbar .nsa-filters', 'flex:1 1 auto!important;display:flex!important');
  cx(RP + ' #novaExpensesSection .nsa-toolbar .nsa-filter-btn', 'flex:1 1 auto!important;text-align:center!important');
  cx(RP + ' #novaSupplierAccountsSection .nsa-toolbar .nsa-summary', 'flex:1 1 auto!important;justify-content:space-around!important');
  cx(RP + ' .nsa-hero', 'display:flex!important');
  cx(RP + ' .nsa-hero .nsa-sup-find', 'flex:1 1 auto!important;width:100%!important;max-width:none!important');
  cx(RP + ' .nsa-hero .nsa-sup-q', 'width:100%!important;max-width:none!important');
  /* the rail is as tall as its content (no dead strip under it); the divider line is drawn by the page */
  cx(RF, 'bottom:auto!important;height:auto!important;max-height:calc(100vh - 48px)!important;border-inline-start:0!important;border-left:0!important');
  cm('(max-width:800px)', function () { c('html body #novaPageView.nx-frame::after', 'display:none!important'); }); /* R219 3: the desktop divider line is not drawn on a phone */
  c('html body #novaPageView.nx-frame::after', 'content:"";position:fixed;top:48px;bottom:0;inset-inline-start:var(--nx-rw,280px);width:1px;background:#e2e6ec;pointer-events:none;z-index:1');
  /* ===== R148 ===== */
  cx('html body #novaPageView #novaExpensesSection[data-nx-grown]', 'flex-direction:column!important;flex-wrap:nowrap!important');
  cx('html body #novaPageView .nx-cats[data-nx-st]', 'align-content:stretch!important');
  cx('html body #novaPageView .nx-cats[data-nx-st]>*', 'align-items:center!important');
  cx('html body #novaPageView .nx-tiles[data-nx-st]>*', 'justify-content:center!important');
  cx('html body #novaPageView [data-nx-sp=fill]>.nova-tbl-scroll', 'flex:0 0 auto!important');
  cx('html body #novaPageView .nova-panel[data-nx-sp=fill]>#nxFill|html body #novaPageView .nova-panel[data-nx-sp=fill]>.nx-foot', 'margin-top:auto!important');
  cx('html body #novaPageView #nxFill', 'flex:1 1 auto;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:12px;text-align:center;margin:14px 18px;padding:18px;border:1px dashed #cfd8e0;border-radius:14px;background:#fafbfc;color:#41505f;min-height:120px');
  cx('html body #novaPageView #nxFill[hidden]', 'display:none!important');
  cx('html body #novaPageView #nxFill svg', 'color:#8aa0b2;width:64px;height:64px');
  cx('html body #novaPageView #nxFill b', 'font-size:22px;color:#1f2a35');
  cx('html body #novaPageView #nxFill span', 'font-size:15px;color:#41505f;max-width:520px;line-height:1.6');
  cx('html body #novaPageView #nxFill>div', 'display:flex;gap:10px;margin-top:6px');
  cx('html body #novaPageView #nxFill .btn', 'min-height:48px;padding:0 22px;font-size:15px');
  cx('html body #novaPageView #novaPharmacySwaps>.nx-closer', 'margin-bottom:-18px!important');
  /* the rail grows evenly (pitch + group gaps) when the section is short */
  cx(RF + ' .rep-secs>.nx-item', 'margin-bottom:var(--nx-ip,0px)!important');
  cx(RF + ' .rep-secs>.nx-item|' + RF + ' .rep-secs>.rep-grp|' + RF + '>*', 'transition-property:background-color,border-color,box-shadow,color!important');
  cx(RF + ' .rep-secs>.rep-grp', 'margin-top:calc(10px + var(--nx-gi,0px))!important');
  /* sales: the four-to-five payment tiles share one title band (2 lines high) so the amounts sit on one line */
  c(RPS('sales') + ' #novaPayBreakdown>div:not(.nova-panel-title):not(.rep-share)', 'justify-content:flex-start!important');
  c(RPS('sales') + ' #novaPayBreakdown>div>span', 'display:flex!important;align-items:center;justify-content:center;text-align:center;min-height:2.7em');
  /* «more below» fade over the closing bar */
  c('#nxMore', 'position:absolute;top:50%;transform:translateY(-50%);display:inline-flex;align-items:center;pointer-events:none;z-index:3');
  c('#nxMore[data-nx-full="0"]>span>em', 'display:none');
  c('#nxMore[data-nx-full="0"]>span', 'padding:2px 9px!important;font-size:16px!important;line-height:1.3');
  c('#nxMore[hidden]', 'display:none!important');
  c('#nxMore>span>em', 'font-style:normal');
  c('#nxMore>span', 'font-size:13px;font-weight:700;color:#2f3b47;background:#fff;border:1px solid #b9c5d0;border-radius:999px;padding:3px 14px;white-space:nowrap');
  /* the duplicate-number banner wraps and spans the foot; its text is never cut behind the pill */
  cx('html body #novaPageView .nx-foot', 'flex-wrap:wrap!important;row-gap:8px');
  /* R151 (Nova 6): every small text is at least 13.5px with a full-strength, darker ink (muted grey #3a4652 ≈ 9:1, status inks one step darker) */
  var P = '#novaPageView', MU = '#3a4652', Z = 'font-size:13.5px!important;opacity:1!important';
  cx(P + ' .nova-cust-en|' + P + ' .nova-stock-chip b|' + P + ' .nova-stock-chip|' + P + ' .nx-cc em|' + P + ' .nx-ct i|' + P + ' .nx-tnote|' + P + ' .nps-empty|' + P + ' .nx-mg|' + P + ' .nx-sh-t|' + P + ' .nova-kpi-delta|' + P + ' .nx-isl i|' + P + ' .nx-isl|' + P + ' .nsa-badge|' + P + ' .nsa-filter-btn|' + P + ' .nova-chip|' + P + ' .nx-due|' + P + ' .nx-tchip|' + P + ' .nsa-tchip|' + P + ' .nova-return-btn|' + P + ' .nps-field label|' + P + ' .nsa-actions .btn', Z);
  cx(P + ' .nova-cust-en|' + P + ' .nova-stock-chip b|' + P + ' .nova-stock-chip|' + P + ' .nx-ct i|' + P + ' .nps-empty|' + P + ' .nx-isl i|' + P + ' .nx-cc em', 'color:' + MU + '!important');
  cx(P + ' .nova-kpi-delta[data-dir=up]|' + P + ' .nx-cc em.nx-up|' + P + ' .nx-cc em[data-dir=up]', 'color:#0e5a2f!important');
  cx(P + ' .nova-kpi-delta[data-dir=down]|' + P + ' .nx-cc em.nx-dn|' + P + ' .nx-cc em[data-dir=down]', 'color:#8e1a12!important');
  cx(P + ' .nx-cq .nx-cat>span i|' + P + ' .nsa-empty', Z);
  cx(P + ' .nx-cq .nx-cat>span i|' + P + ' .nsa-empty', 'color:' + MU + '!important');
  cx(P + ' #novaTopSellers .nova-panel-head span|' + P + ' #novaTopSellers>div>span|' + P + ' #novaExcelExport label>span|' + P + ' .nx-sum .row>span|' + P + ' .nova-dup-chip|' + P + ' #novaCustAdd', Z);
  cx(P + ' #novaTopSellers>div>span|' + P + ' #novaExcelExport label>span|' + P + ' .nx-sum .row>span', 'color:' + MU + '!important');
  cx(P + ' .nova-dup-chip', 'color:#6b3b00!important');
  cx(P + ' #novaCustAdd', 'color:#0e5a2f!important');
  /* R151 (Nova 5): the end-of-day print is a real button — visible border, 44px target, pinned at the bottom of the rail */
  cx(P + ' .nx-rail #novaPrintDay', 'border:2px solid #4f5f6e!important;background:#f3f6f9!important;color:#1b2631!important;border-radius:10px!important;height:44px!important;min-height:44px!important;box-sizing:border-box!important;justify-content:center!important;font-weight:700!important;box-shadow:none!important');
  cx(P + ' .nx-rail #novaPrintDay:hover', 'background:#e6ecf2!important;border-color:#2f3f4e!important');
  cx(P + ' .nx-rail #novaPrintDay:focus-visible', 'outline:2px solid #0a5f8c!important;outline-offset:2px');
  cx(P + ' .rep-top .rep-pill.active|' + P + ' .nsa-filter-btn|' + P + ' #npsDirIn|' + P + ' .nsa-badge-approved', 'color:#07547d!important');

  cx('html body #novaPageView #novaDupBanner[data-nx-dh]', 'display:none!important');
  cx('html body #novaPageView #novaDupBanner', 'flex:1 1 100%!important;width:100%!important;max-width:none!important;order:5');
  cx('html body #novaPageView #novaDupBanner', 'height:auto!important;min-height:0!important');
  cx('html body #novaPageView #novaDupBanner .nova-dup-in', 'flex-wrap:wrap!important;min-height:58px;align-items:center!important;width:100%;box-sizing:border-box;padding:6px 10px!important;border-radius:12px!important;background:#fff8e6!important;border:1px solid #ecd9a6!important;gap:10px!important');
  cx('html body #novaPageView #novaDupBanner .nova-dup-txt', 'white-space:normal!important;overflow:visible!important;text-overflow:clip!important;flex:1 1 260px!important;line-height:1.5;font-size:14px');
  /* small things: the arrow glyph, the test-data toggle */
  cx('html body #novaPageView .nx-g-back', 'font-size:15px!important;color:#5a6b7b!important');
  cx(RF + ' .btn', 'min-height:32px!important;height:auto');
  cx(RF + ' .nx-tool-more>summary', 'min-height:32px!important;display:inline-flex;align-items:center');
  /* ===== R149 ===== */
  /* 2 · the rail help card (approved text) fills the rail's free height; same place in every section */
  c('#nxRailHelp', 'display:flex;flex-direction:column;justify-content:space-between;gap:10px;flex:1 1 auto;min-height:96px;flex-shrink:0;margin:6px 6px 0;padding:14px;border:1px dashed #cfd8e0;border-radius:12px;background:#fafbfc;color:#34404c;font-size:14px;line-height:1.6;box-sizing:border-box');
  c('#nxRailHelp[hidden]', 'display:none!important');
  c('#nxRailHelp b', 'font-size:15px;color:#1f2a35;display:block');
  c('#nxRailHelp span', 'display:block;font-size:14px;color:#34404c');
  c('#nxRailHelp p', 'margin:0;display:flex;flex-direction:column;gap:2px;padding-top:8px;border-top:1px solid #e1e7ed');
  c('#nxRailHelp small', 'font-size:13px;color:#4a5866');
  c('#nxRailHelp strong', 'font-size:14px;color:#1f2a35');
  /* 10 · the expiry toast is one line and lives in the free strip above the closing bar */
  ['reports', 'customers', 'invoices'].forEach(function (k) { c('html body[data-active-page=' + k + '] #toastContainer .toast', 'max-width:min(780px,calc(100vw - 80px))!important;width:max-content!important;padding:8px 16px!important;line-height:1.45!important'); });
  cx('html body #novaPageView .nova-demo-wm .nova-kpis,html body #novaPageView .nova-demo-wm .nova-panel', 'opacity:1!important');
  cx('html body #novaPageView .nova-kpis-totals .nova-kpi', 'opacity:1!important');
  /* 10 · «الحسابات | القسم» keeps ≥20px before the search box */
  cx('html body #novaPageView .nx-acct-title small', 'margin-inline-end:6px!important');
  cx('html body #novaPageView .nx-top-search', 'margin-inline-start:22px!important');
  /* 3 · every totals footer is whole and clear: ≥12px of padding under its text, a solid band, never faint */
  cx('html body #novaPageView .nx-closer', 'padding:12px 22px!important;min-height:46px!important;line-height:1.35!important;background:#eef2f6!important;color:#1f2a35!important;border-top:1px solid #c5d0da!important;font-size:15px!important;opacity:1!important');
  cx('html body #novaPageView .nx-closer b', 'color:#101a24!important');
  /* 5 · the customers filler is a quiet note, not a framed block */
  cx('html body #novaPageView #nxFill', 'margin:10px 18px!important;padding:12px 18px!important;border:0!important;background:transparent!important;gap:8px!important;min-height:150px!important;max-height:360px!important;flex:1 1 auto!important');
  cx('html body #novaPageView #nxFill svg', 'width:40px!important;height:40px!important;color:#7d93a6!important');
  cx('html body #novaPageView #nxFill b', 'font-size:17px!important');
  cx('html body #novaPageView #nxFill span', 'font-size:14px!important;line-height:1.5!important');
  cx('html body #novaPageView #nxFill .btn', 'min-height:44px!important;padding:0 18px!important;font-size:14px!important;background:#fff!important;border:1px solid #9fb0bf!important;color:#1f2a35!important');
  /* 6 · spare height lives INSIDE the blocks (taller bars, content centred), not as void strips between them */
  cx('html body #novaPageView [data-nx-gk=plain]', 'background:#f7f9fb!important;border:1px solid #e1e7ed!important;border-radius:10px!important;padding-inline:16px!important;box-sizing:border-box!important');
  cx('html body #novaPageView [data-nx-gk][data-nx-gd2=block]', 'display:flex!important;flex-direction:column!important;justify-content:center!important');
  cx('html body #novaPageView [data-nx-gk][data-nx-gd2=flex]', 'align-items:center!important;align-content:center!important');
  cx('html body #novaPageView [data-nx-gk][data-nx-gd2=grid]', 'align-content:center!important;align-items:center!important');
  cx('html body #novaPageView #novaExcelExport>div', 'justify-content:space-between!important;flex-wrap:nowrap');
  /* 8 · aging: the card starts at its title, the total sits at one fixed place (the title line) */
  cx('html body #novaPageView .nx-cq h3', 'display:flex!important;justify-content:space-between!important;align-items:baseline!important;gap:12px;margin:0 0 12px!important');
  cx('html body #novaPageView .nx-cq h3 .nx-agt', 'font:600 15px Cairo,sans-serif;font-style:normal;color:#34404c');
  cx('html body #novaPageView .nx-cq h3 .nx-agt b', 'font:800 20px Cairo,sans-serif;color:#16202b;margin-inline-start:6px');
  cx('html body #novaPageView .nx-cq .nx-agn', 'margin:0!important;font:600 14px/1.5 Cairo,sans-serif;color:#34404c;display:block!important;min-height:0!important;height:auto!important;padding:0!important;border:0!important;background:transparent!important');
  c('.nx-cq .nx-agb', 'display:none;flex-direction:column;gap:8px;margin:12px 0 0');
  c('.nx-cq[data-nx-ab] .nx-agb', 'display:flex');
  cx('html body #novaPageView .nx-cq[data-nx-opt]:not([data-nx-on])', 'display:none!important');
  c('.nx-cq .nx-agbar', 'display:flex;gap:2px;height:12px;border-radius:6px;overflow:hidden;background:#eef1f5');
  c('.nx-cq .nx-agbar>i', 'display:block;height:100%;min-width:6px;font-style:normal');
  c('.nx-cq .nx-agl', 'display:flex;flex-wrap:wrap;gap:6px 18px;font:600 13.5px/1.4 Cairo,sans-serif;color:#3a4652');
  c('.nx-cq .nx-agl>span', 'display:inline-flex;align-items:center;gap:6px');
  c('.nx-cq .nx-agl u', 'display:inline-block;width:10px;height:10px;border-radius:3px;text-decoration:none');
  c('.nx-cq .nx-agl b', 'font-weight:800;color:#16202b');
;
  c('html body #novaPageView .nx-rail', 'scrollbar-width:none;-ms-overflow-style:none');
  c('html body #novaPageView .nx-rail::-webkit-scrollbar', 'display:none;width:0;height:0');
  cx('html body #novaPageView .nx-rail svg', 'width:24px!important;height:24px!important;min-width:24px!important;max-width:none!important;max-height:none!important;flex:none');
  cx('html body #novaPageView .rep-share-btn svg|html body #novaPageView .rep-per-btn svg|html body #novaPageView .nx-cq svg', 'width:24px!important;height:24px!important;min-width:24px!important;max-width:none!important;max-height:none!important;flex:none');
  cx('html body #novaPageView #nxFill .nx-fst', 'display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;width:100%;max-width:560px;margin:6px 0 4px');
  cx('html body #novaPageView #nxFill .nx-fst>div', 'display:flex;flex-direction:column;gap:2px;padding:8px 10px;border:1px solid #dfe5eb;border-radius:10px;background:#f7f9fb');
  cx('html body #novaPageView #nxFill .nx-fst small', 'font:600 14px/1.3 Cairo,sans-serif;color:#34404c');
  cx('html body #novaPageView #nxFill .nx-fst b', 'font:800 20px/1.3 Cairo,sans-serif!important;color:#16202b');
  cx('html body #novaPageView #nxFill .nx-fst .nx-late b', 'color:#a8470a');
  cx('html body #novaPageView #nxFill[data-nx-fs=tiny] .nx-fst,html body #novaPageView #nxFill[data-nx-fs=min] svg,html body #novaPageView #nxFill[data-nx-fs=tiny] svg', 'display:none!important');
  cx('html body #novaPageView #nxFill svg', 'width:44px!important;height:44px!important');
  cx('html body #novaPageView #nxFill b', 'font-size:19px!important');
  cx('html body #novaPageView #nxFill span', 'font-size:15px!important');
  cx('html body #novaPageView .nsa-tchip|html body #novaPageView .nx-tchip|html body #novaPageView .nsa-tchip *|html body #novaPageView .nx-tchip *', 'font-size:13.5px!important;line-height:1.4!important;opacity:1!important');
  /* 7 · title and backup warning are two separate things: the warning is its own note with a visible border */
  cx('html body #nxAcctBar .nx-ab-bk', 'margin-inline-start:22px!important;padding:6px 14px!important;border:1px solid #cfd8e0!important;border-radius:10px!important;background:#f6f8fa!important;color:#1f2a35!important;font-size:14px!important;font-weight:600!important;line-height:1.4!important;flex:0 1 auto!important');
  cx('html body #nxAcctBar[data-bk=none] .nx-ab-bk,html body #nxAcctBar[data-bk=old] .nx-ab-bk', 'background:#fff4dc!important;border-color:#e3c27d!important;color:#5c3a00!important');
  /* 9 · no italic, nothing under 13px */
  cx('html body #novaPageView .nx-dmuted', 'font-style:normal!important;font-size:14px!important;color:#34404c!important');
  /* ===== R153 (Nova's third verdict): every box hugs its content — nothing is stretched, nothing is clipped, one axis per box ===== */
  var EM = '#novaProfitSlow .nps-wrap.nx-emptytbl', PV3 = '#novaPageView';
  /* 1 · the empty profit boxes: the wrapper is as tall as the box, the box is 44px and the button (30px) sits whole inside it with 6px above and below */
  cx(EM, 'height:auto!important;max-height:none!important;min-height:0!important;overflow:visible!important;padding:0!important');
  cx(EM + ' tbody tr|' + EM + ' tbody|' + EM + ' table', 'height:auto!important;min-height:0!important;max-height:none!important;padding:0!important;margin:0!important');
  cx(EM + ' td', 'height:44px!important;min-height:44px!important;max-height:44px!important;box-sizing:border-box!important;padding:0 14px!important;overflow:visible!important;align-items:center!important');
  cx(EM + ' td .nx-emp-act', 'margin:0!important;padding:0!important;display:flex!important;align-items:center!important;height:30px!important');
  cx(EM + ' td .btn', 'height:30px!important;min-height:30px!important;line-height:1!important;padding:0 16px!important;margin:0!important;font-size:14px!important');
  /* 4 · the empty-invoices card: one row, 16px inside on every side, as tall as its 44px buttons + 12px each side */
  cx(HE, 'padding:0!important;min-height:0!important;height:auto!important');
  cx(IE + '|' + HE + ' td[colspan]', 'padding:12px 12px!important;min-height:0!important;height:auto!important');
  /* 2 · compare tiles: label+value | the change (the wide middle column) | «before»; all tiles the same height */
  cx(PV3 + ' .nx-cc', 'grid-template-columns:auto minmax(0,1fr)!important;grid-template-rows:auto auto auto!important;column-gap:16px!important;row-gap:0!important;justify-content:stretch!important;align-content:center!important;min-height:92px!important;height:92px!important;box-sizing:border-box!important;padding:8px 16px!important');
  cx(PV3 + ' .nx-cc>span', 'grid-column:1!important;grid-row:1!important');
  cx(PV3 + ' .nx-cc>b', 'grid-column:1!important;grid-row:2!important');
  cx(PV3 + ' .nx-cc>i', 'grid-column:1!important;grid-row:3!important;justify-self:start!important;text-align:start!important;white-space:nowrap!important');
  cx(PV3 + ' .nx-cc>em', 'grid-column:2!important;grid-row:1/span 3!important;align-self:center!important;text-align:center!important;justify-self:stretch!important;line-height:1.4!important;overflow-wrap:normal!important;word-break:keep-all!important');
  cx(PV3 + ' .nx-cc>em .nx-dfa', 'display:block!important;white-space:nowrap!important');
  cx(PV3 + ' .nx-cc>span,' + PV3 + ' .nx-cc>b', 'white-space:nowrap!important');
  /* 5 · the delivery boxes: label above the value, both centred on one axis; as tall as the content + 8px each side */
  cx(RP + ' #nxMoneyDlv .nx-dc', 'flex-direction:column!important;flex-wrap:nowrap!important;align-items:center!important;justify-content:center!important;gap:2px!important;min-height:0!important;height:auto!important;padding:8px 12px!important;text-align:center!important;align-self:stretch!important');
  cx(RP + ' #nxMoneyDlv .nx-dc b', 'margin:0!important');
  cx(RP + ' #nxMoneyDlv .nx-dl', 'align-content:start!important;grid-template-rows:none!important;grid-auto-rows:auto!important');
  /* 6 · expenses / lending: strips as tall as their content, category boxes ≤72px, no floating buttons */
  cx(PV3 + ' #nxExpTot', 'min-height:0!important;padding:8px 16px!important;justify-content:flex-start!important;gap:6px 18px!important');
  cx(PV3 + ' #nxExpTot.nx-et0', 'width:fit-content!important;max-width:100%!important');
  cx(PV3 + ' .nsa-toolbar', 'min-height:0!important;padding:6px 8px!important');
  cx(PV3 + ' .nsa-table-wrap', 'min-height:0!important;padding:0!important');
  cx(PV3 + ' .nsa-empty', 'min-height:0!important;padding:8px 16px!important;gap:16px!important');
  cx(PV3 + ' .nx-cat', 'min-height:0!important;height:auto!important;padding:8px 12px 8px 14px!important;align-items:center!important');
  cx(PV3 + ' #nxCmpCats', 'padding-bottom:14px!important');
  cx(PV3 + ' .nx-cat i,' + PV3 + ' .nx-cat span', 'white-space:nowrap!important');
  /* 7 · summary: the offers / points cards centre their one line; the follow-up card keeps its line and its button together */
  cx(PV3 + ' .nx-ol,' + PV3 + ' .nx-pl', 'justify-content:center!important;gap:12px 18px!important;text-align:center');
  cx(PV3 + ' #novaRepActs .rep-act', 'justify-content:center!important;gap:20px!important');
  /* 8 · sales: the payment tiles size to their labels (one line, one axis), the totals centre, the export strip is one centred row */
  cx(PV3 + ' #novaPayBreakdown>div:not(.nova-panel-title):not(.rep-share)', 'flex:1 1 auto!important;min-height:0!important;justify-content:center!important;text-align:center!important');
  cx(PV3 + ' #novaPayBreakdown>div:not(.nova-panel-title):not(.rep-share)>span', 'white-space:nowrap!important;min-height:0!important');
  cx(PV3 + ' .nova-kpi-total', 'align-items:center!important;text-align:center!important');
  cx(PV3 + ' .nova-kpi-total small', 'color:#3a4652!important;font-size:14px!important');
  cx(PV3 + ' #novaTopSellers,' + PV3 + ' #novaRetReasons', 'justify-content:center!important;gap:12px 20px!important');
  cx(PV3 + ' #novaExcelExport', 'min-height:0!important;padding:12px 16px!important');
  cx(PV3 + ' #novaExcelExport>div', 'justify-content:center!important;min-height:0!important');
  /* 9 · customers / suppliers: the age tiles centre their text, the note under them is dark enough and clear of the tiles */
  cx('.nx-cq .nx-ct', 'text-align:center!important;align-items:center!important');
  cx('.nx-cq .nx-agn', 'color:#34404c!important;margin:10px 0 0!important');
  cx('.nx-cq .nx-agl', 'color:#34404c!important;margin-top:8px!important');
  cx(RPS('money') + '>.nx-cq[data-nx-on]', 'display:block!important;margin-top:14px!important');
  cx('.nx-cq .nx-tiles.nx-t7', 'grid-template-columns:repeat(7,minmax(0,1fr))!important;gap:8px!important');
  cx('.nx-cq .nx-tiles.nx-t6', 'grid-template-columns:repeat(6,minmax(0,1fr))!important;gap:8px!important');
  cx('.nx-cq .nx-t7 .nx-ct,.nx-cq .nx-t6 .nx-ct', 'padding:5px 6px!important');
  cx('#nxCmpWeek,#nxCmpMonths', 'padding:10px 18px 10px!important');
  cx('#nxCmpWeek>h3,#nxCmpMonths>h3', 'margin:0 0 8px!important');
  /* 11 · the money page's two «accounts» buttons are full-width 44px bars like the other bars on the screen */
  cx(RP + ' #novaRepMoney>.rep-mc>.rep-act-go|' + RP + ' #novaRepMoney>.rep-mc:not(.nx-mc2)>.rep-act-go|' + RP + ' #novaRepMoney .rep-act-go', 'width:100%!important;min-width:0!important;max-width:none!important;height:44px!important;min-height:44px!important;display:flex!important;align-items:center!important;justify-content:center!important;margin:0!important;box-sizing:border-box!important');
  /* 9/11 · the suppliers bar: its three items sit together in the middle, not at three far corners */
  cx(RP + ' #novaSupplierAccountsSection .nsa-toolbar', 'padding:8px 14px!important');
  /* 3/10 · the idle-stock tab: the controls and the table header sit close (≤16px), the tabs strip is as tall as its buttons */
  cx('#novaProfitSlow .nps-controls', 'margin:0 0 10px!important;padding:0!important');
  cx('#novaProfitSlow .nps-head', 'padding-top:6px!important;padding-bottom:6px!important;min-height:0!important');
  cx('#novaProfitSlow .nps-body', 'padding-top:12px!important;gap:10px!important');
  /* 12 · the activity log: the time column is as readable as the rest */
  cx('html body #nxActLog td:nth-child(1)', 'color:#f4f8fb!important;font-weight:600!important;opacity:1!important');
  cx('html body #nxActLog td,html body #nxActLog td small', 'opacity:1!important');
  cx('.nx-cq .nx-ct small', 'color:#34404c!important;font-size:14px!important');
  cx(IP + ' .nx-rr span', 'color:#34404c!important;font-size:14px!important');
  /* 12 · income statement legend: two aligned columns */
  cx(RP + ' .nx-inc-side .nx-isl', 'display:grid!important;grid-template-columns:1fr 1fr!important;gap:6px 18px!important;justify-items:start!important');

  /* ===== R154 (Nova's fourth verdict): ≥44px secondary buttons, cards that hug (nothing floats in a wide card), tighter gutters, readable small text ===== */
  /* 2 · every secondary button is a full 44px button; the empty-profit box grows to hold it with ≥6px above and below */
  cx(EM + ' td', 'height:56px!important;min-height:56px!important;max-height:56px!important;padding:0 14px!important');
  cx(EM + ' td .nx-emp-act,' + EM + ' td .nx-emp-act .btn,' + EM + ' td .btn', 'min-height:44px!important;height:44px!important;max-height:44px!important');
  cx(RPS('sup') + ' #novaSupplierAccountsSection .btn,' + RPS('sup') + ' #novaSupplierAccountsSection tbody td summary,' + RPS('sup') + ' #novaSupplierAccountsSection .nsa-toolbar button', 'min-height:44px!important;height:44px!important;box-sizing:border-box!important;padding-block:0!important;display:inline-flex!important;align-items:center!important;justify-content:center!important');
  cx(RPS('exp') + ' #novaExpensesSection td button,' + RPS('exp') + ' #novaExpensesSection td .btn,' + RPS('exp') + ' #novaExpensesSection .nsa-table-wrap button', 'min-height:44px!important;height:44px!important;box-sizing:border-box!important;padding-block:0!important');
  cx(RPS('sup') + ' #novaSupplierAccountsSection details.nsa-testnames>summary,' + PV3 + ' .nova-demo-wm>summary', 'min-height:44px!important;box-sizing:border-box!important;display:flex!important;align-items:center!important');
  cx(RP + ' .nx-mc2 .nx-split-l i,' + RP + ' #novaRepMoney .nx-split-l i', 'min-height:44px!important;padding:0 14px!important;display:inline-flex!important;align-items:center!important;box-sizing:border-box!important');
  cx(PV3 + ' .nx-split-l', 'min-height:44px!important;box-sizing:border-box!important;display:flex!important;align-items:center!important');
  cx(PV3 + ' .nx-cat .btn,' + PV3 + ' .nx-cat button', 'min-height:44px!important;height:44px!important;box-sizing:border-box!important');
  cx(PV3 + ' .nx-cat', 'padding-block:8px!important;min-height:62px!important');
  /* 3 · compare boxes: at most 340px wide, centred as a group — both halves of a box carry content */
  cx(PV3 + ' .nx-ccs', 'grid-template-columns:repeat(3,minmax(0,340px))!important;justify-content:center!important;gap:14px!important');
  /* 4 · summary: the second KPI row hugs and is centred as one group; offers / points strips hug */
  cx(RP + ' #novaKpiPeriod .nx-kd', 'display:flex!important;flex-wrap:wrap!important;justify-content:center!important;align-items:stretch!important;gap:12px 16px!important;grid-template-columns:none!important');
  cx(RP + ' #novaKpiPeriod .nx-kd>[data-kpi=sales],' + RP + ' #novaKpiPeriod .nx-kd>[data-kpi=net],' + RP + ' #novaKpiPeriod .nx-kd>[data-kpi=profit]', 'order:1!important;flex:1 1 calc(33.333% - 16px)!important;min-width:260px!important');
  cx(RP + ' #novaKpiPeriod .nx-kd>*:not([data-kpi=sales]):not([data-kpi=net]):not([data-kpi=profit])', 'order:2!important;flex:0 0 auto!important;min-width:150px!important;justify-content:center!important');
  cx(RP + ' #nxSumR129 .nx-offs', 'align-items:center!important');
  cx(RP + ' #nxSumR129 .nx-offs>.nx-ol,' + RP + ' #nxSumR129 .nx-offs>.nx-pl', 'width:fit-content!important;max-width:100%!important;margin-inline:auto!important');
  /* 5 · invoices: the empty card is centred as a deliberate column */
  cx(HE, 'margin-inline:auto!important;width:fit-content!important;max-width:100%!important');
  /* 6 · companion cards: one centred column ≤1000px, so nothing floats in a card that is wider than its content */
  cx(PV3 + ' .nx-cq', 'max-width:1000px!important;margin-inline:auto!important;width:100%!important;box-sizing:border-box!important');
  cx(PV3 + ' .nx-cq .nx-tiles.nx-t3', 'grid-template-columns:repeat(3,minmax(0,1fr))!important');
  /* 9 · small pale texts */
  cx(PV3 + ' .nx-agl,' + PV3 + ' .nx-agl *,' + PV3 + ' .nx-agn', 'color:#26313c!important;font-size:14px!important;line-height:1.5!important');
  cx(PV3 + ' #novaPayBreakdown span,' + PV3 + ' #novaPayBreakdown small', 'color:#26313c!important;font-size:15px!important');
  cx(PV3 + ' .nova-kpi small,' + PV3 + ' .nova-kpi-label,' + PV3 + ' .nova-kpi>span:first-child,' + PV3 + ' .nova-kpi-total small', 'color:#2f3b47!important;font-size:14.5px!important');
  cx(PV3 + ' .nx-tiles small,' + PV3 + ' .nx-tiles span,' + PV3 + ' .nx-tiles i', 'color:#2f3b47!important;font-size:14px!important');
  cx(PV3 + ' .nx-dmuted,' + PV3 + ' .nx-dc small,' + PV3 + ' .nx-dc span', 'color:#2f3b47!important;font-size:14px!important');
  /* 10 · gutters: the income table and the activity log keep their columns close to the numbers */
  cx(RP + ' #novaIncomeCard>.ni-tbl-wrap table', 'width:100%!important;max-width:660px!important;margin-inline:auto!important;flex:0 0 auto!important');
  cx('html body #nxActLog table', 'max-width:960px!important;margin-inline:auto!important');
  cx('html body #nxActLog th:nth-child(5),html body #nxActLog td:nth-child(5)', 'width:150px!important;text-align:start!important');
  /* 8 · tighter gaps */
  cx('#novaProfitSlow .nps-body', 'padding-top:8px!important;gap:8px!important');
  cx('#novaProfitSlow .nps-controls', 'margin:0 0 6px!important');
  cx('#nxMoneyDlv .nx-dl,#nxMoneyDlv small', 'margin-top:4px!important;margin-bottom:0!important');
  cx('#nxMoneyDlv', 'padding-bottom:12px!important');
  function secName() { var a = $('#novaPageView .rep-secs .nx-item.active span'); return a ? a.textContent.trim() : ''; }
  function title() {
    var bar = $('#nxAcctBar'); if (!bar) return;
    var h = $('#nxAcctTitle', bar);
    if (!h) { h = d.createElement('h1'); h.id = 'nxAcctTitle'; h.className = 'nx-acct-title'; bar.insertBefore(h, bar.firstChild); }
    var nm = secName(), want = T('الحسابات', 'Accounts') + (nm ? ' <small>' + E(nm) + '</small>' : '');
    if (h.getAttribute('data-k') !== want) { h.setAttribute('data-k', want); h.innerHTML = want; }
  }
  function clr(input, host) {
    if (!input || !host || $('.nx-clr', host) || (host.querySelector('.nsa-sup-clr'))) return;
    var b = d.createElement('button'); b.type = 'button'; b.className = 'nx-clr'; b.hidden = !input.value; b.textContent = '\u00d7';
    b.setAttribute('aria-label', T('مسح البحث', 'Clear search')); b.title = T('مسح البحث', 'Clear search');
    host.appendChild(b);
    var sync = function () { b.hidden = !input.value; };
    input.addEventListener('input', sync);
    b.addEventListener('click', function () { input.value = ''; input.dispatchEvent(new Event('input', { bubbles: true })); input.dispatchEvent(new Event('change', { bubbles: true })); sync(); input.focus(); });
  }
  function heroes() {
    var p = pg(), v = $('#novaPageView'); if (!v) return;
    if (p === 'customers') {
      var hd = $(':scope>.nova-page-header', v); if (hd && !hd.classList.contains('nx-hs')) hd.classList.add('nx-hs');
      var wr = hd && $('.nova-search-wrap', hd); if (wr) { wr.style.position = 'relative'; clr($('#novaFilter', wr), wr); }
      heroTitle(hd && $('h1', hd), T('العملاء', 'Customers'));
    } else if (p === 'invoices') {
      var f = $(':scope>#novaInvoiceSearch', v); if (f) {
        f.classList.add('nx-hs');
        if (!$('h1', f)) { var h = d.createElement('h1'); h.textContent = T('الفواتير', 'Invoices'); f.insertBefore(h, f.firstChild); }
        var inp = $('#novaFilter', f); if (inp && !$('.nx-hs-find', f)) { var wrp = d.createElement('span'); wrp.className = 'nx-hs-find'; inp.parentNode.insertBefore(wrp, inp); wrp.appendChild(inp); }
        var hostF = $('.nx-hs-find', f); if (hostF) clr(inp, hostF);
        heroTitle($('h1', f), T('الفواتير', 'Invoices'));
      }
    }
  }

  /* ---------------------------------------------------------------- 2: the white box follows its rows */
  function fit() {
    if (pg() !== 'customers') return;
    var v = $('#novaPageView'), p = v && $(':scope>.nova-panel.nx-fill', v); if (!p) return;
    var hs = p.style.getPropertyValue('height'); if (!hs || hs === 'auto') return;
    p.style.setProperty('--nx-fill-max', hs); p.style.setProperty('height', 'auto', 'important');
  }

  /* ---------------------------------------------------------------- 4/5: share buttons with a name, no orphan fragments */
  function shares() {
    $$('.rep-share .rep-share-btn').forEach(function (b) {
      if ($('.nx-sh-t', b)) return; var s = d.createElement('span'); s.className = 'nx-sh-t'; s.textContent = T('مشاركة', 'Share'); b.appendChild(s);
    });
  }
  var UU = /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i, FS = /\(\s*\d+(?:\.\d+)?\s*(?:KB|MB|GB|B|كيلو|ميجا)[^)]*\)/i, FN = /[A-Za-z0-9._-]+\.(?:xlsx|csv|json|pdf|zip|nxbak|txt)/i;
  function wrapText(root) {
    if (!root) return;
    /* R139: a line with no money value shows only a dash; the explanation moves to the cell tooltip (it stays in the text for search and export) */
    $$('td:nth-child(5) small', root).forEach(function (sm) { if (sm.classList.contains('nx-na') || !/^(لا مبلغ|No amount)/.test(sm.textContent.trim())) return; sm.classList.add('nx-na'); var td = sm.closest('td'); if (td) { td.title = sm.textContent.trim(); td.setAttribute('aria-label', '— ' + sm.textContent.trim()); } });
    var tw = d.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), n, list = [];
    while ((n = tw.nextNode())) { var t = n.nodeValue; if (t && t.length > 8 && (UU.test(t) || FS.test(t) || FN.test(t)) && !(n.parentNode.closest && n.parentNode.closest('.nx-nw,.nx-uuid,script,style,textarea,input'))) list.push(n); }
    list.forEach(function (n) {
      var t = n.nodeValue, re = new RegExp(UU.source + '|' + FS.source + '|' + FN.source, 'gi'), out = '', last = 0, m;
      while ((m = re.exec(t))) { out += E(t.slice(last, m.index)) + '<bdi class="' + (UU.test(m[0]) ? 'nx-uuid' : 'nx-nw') + '">' + E(m[0]) + '</bdi>'; last = m.index + m[0].length; }
      if (!last) return; out += E(t.slice(last));
      var sp = d.createElement('span'); sp.innerHTML = out; var f = d.createDocumentFragment(); while (sp.firstChild) f.appendChild(sp.firstChild); n.parentNode.replaceChild(f, n);
    });
  }

  /* ---------------------------------------------------------------- 6: empty states carry an action */
  function periodBtn(txt) { var b = $$('#novaPageView .rep-top .rep-pill').filter(function (x) { return x.textContent.trim() === txt; })[0]; return b; }
  function actBtn(host, label, fn, id) {
    if (!host || $('[data-nx-emp="' + id + '"]', host)) return;
    var wrap = d.createElement('div'); wrap.className = 'nx-emp-act'; wrap.setAttribute('data-nx-emp', id);
    var b = d.createElement('button'); b.type = 'button'; b.className = 'btn btn-primary'; b.textContent = label; b.addEventListener('click', fn); wrap.appendChild(b); host.appendChild(wrap);
  }
  function widen() { var m = periodBtn(T('الشهر', 'Month')); var t = periodBtn(T('اليوم', 'Today')); var a = $('#novaPageView .rep-top .rep-pill.active'); return a === m ? [t, T('اعرض اليوم', 'Show today')] : [m, T('اعرض الشهر كله', 'Show the whole month')]; }
  function empties() {
    if (pg() === 'reports') {
      var wd = widen();
      /* sales: return reasons / payments with nothing in the period */
      var rr = $('#novaRetReasons'); if (rr && /لا مرتجعات|No returns/i.test(rr.textContent) && wd[0]) { actBtn(rr, wd[1], function () { wd[0].click(); }, 'ret'); var me = $('[data-ret-reasons-empty]', rr); if (me && !$('.nx-emp-ic', me)) { var sv = d.createElementNS('http://www.w3.org/2000/svg', 'svg'); sv.setAttribute('class', 'nx-emp-ic'); sv.setAttribute('viewBox', '0 0 24 24'); sv.setAttribute('fill', 'none'); sv.setAttribute('stroke', 'currentColor'); sv.setAttribute('stroke-width', '1.6'); sv.setAttribute('stroke-linecap', 'round'); sv.setAttribute('stroke-linejoin', 'round'); sv.setAttribute('aria-hidden', 'true'); sv.innerHTML = '<path d="M9 14 4 9l5-5"/><path d="M4 9h10a6 6 0 0 1 0 12h-3"/>'; me.insertBefore(sv, me.firstChild); } }
      $$('#novaProfitSlow .nps-empty,#novaProfitSlow .nova-empty,#novaProfitSlow .nps-wrap>p').forEach(function (e, i) { if (wd[0]) actBtn(e.parentNode && e.parentNode !== e ? e : e, wd[1], function () { wd[0].click(); }, 'ps' + i); });
      var pl = $('#npsPharmList .nps-empty'); if (pl) actBtn(pl, T('سجّل أول استلاف', 'Record the first loan'), function () { var f = $('#novaPharmacySwaps .nps-grid input,#novaPharmacySwaps .nps-grid select'); if (f) { f.scrollIntoView({ block: 'center' }); f.focus(); } }, 'swap');
    }
    if (pg() === 'invoices') {
      var ip = $('#novaPageView .nova-inv-panel'), inp = $('#novaFilter');
      if (ip && inp && inp.value && /لا توجد فواتير مطابقة|No invoices match/i.test(ip.textContent) && !$('[data-nx-emp="inv"]', ip)) actBtn(ip, T('امسح البحث واعرض كل الفواتير', 'Clear the search and show all invoices'), function () { var cl = $('#novaPageView .nx-hs .nx-clr'); if (cl) cl.click(); else { inp.value = ''; inp.dispatchEvent(new Event('input', { bubbles: true })); } }, 'inv');
    }
  }

  /* ---------------------------------------------------------------- 7: the activity log: search */
  /* R142: the activity-log window ends on a whole row (rows never cut at the window edge) */
  function snapLog() {
    var ov = $('#nxActLog'); if (!ov) return; var body = $('.nx-al-body', ov); if (!body || !body.getClientRects().length) return;
    var rows = $$('tbody tr', body).filter(function (r) { return !r.hidden; });
    if (body.scrollTop > 0) return; var top0 = Math.round(body.getBoundingClientRect().top), key = innerHeight + '|' + rows.length + '|' + top0; if (body.__snap === key) return; body.__snap = key;
    body.style.removeProperty('max-height'); var bb = body.getBoundingClientRect(), last = null;
    rows.forEach(function (r) { var q = r.getBoundingClientRect(); if (q.bottom <= bb.bottom - 1) last = q; });
    if (last && body.scrollHeight > body.clientHeight + 2 && last.bottom < bb.bottom - 0.5) body.style.setProperty('max-height', Math.round(last.bottom - bb.top) + 'px', 'important');
  }
  function logSearch() {
    var ov = $('#nxActLog'); if (!ov || $('.nx-al-q', ov) || $('#nxAlQ', ov)) { if (ov) wrapText($('.nx-al-body', ov)); return; }
    var body = $('.nx-al-body', ov), tb = body && $('tbody', body); if (!body || !tb) return;
    var q = d.createElement('div'); q.className = 'nx-al-q';
    q.innerHTML = '<input type="search" id="nxAlFind" autocomplete="off" placeholder="' + E(T('ابحث في السجل: اسم، صنف، مبلغ، نوع الحركة…', 'Search the log: name, item, amount, type…')) + '" aria-label="' + E(T('بحث في السجل', 'Search the log')) + '"><small id="nxAlCnt" aria-live="polite"></small>';
    body.parentNode.insertBefore(q, body);
    var inp = $('input', q), cnt = $('small', q), all = $$('tr', tb);
    function norm(s) { return String(s || '').toLowerCase().replace(/[\u064B-\u0652\u0640]/g, '').replace(/[أإآٱ]/g, 'ا').replace(/ى/g, 'ي').replace(/ة/g, 'ه'); }
    var txt = all.map(function (r) { return norm(r.textContent); });
    function run() {
      var s = norm(inp.value).trim(), n = 0;
      all.forEach(function (r, i) { var ok = !s || txt[i].indexOf(s) >= 0; r.hidden = !ok; if (ok) n++; });
      cnt.textContent = s ? T('المعروض ' + n + ' من ' + all.length, 'Shown ' + n + ' of ' + all.length) : T(all.length + ' حركة', all.length + ' events');
      var em = $('#nxAlNone', body); if (!n && s) { if (!em) { em = d.createElement('p'); em.id = 'nxAlNone'; em.className = 'nx-al-empty'; em.innerHTML = E(T('مفيش حركة بالكلمة دي.', 'No event matches.')) + '<br><button type="button" class="btn btn-secondary" data-nx-alclr>' + E(T('امسح البحث', 'Clear the search')) + '</button>'; body.appendChild(em); } } else if (em && em.parentNode) em.parentNode.removeChild(em);
    }
    inp.addEventListener('input', run); run();
    ov.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('[data-nx-alclr]')) { inp.value = ''; run(); inp.focus(); } });
    wrapText(body);
  }

  /* ---------------------------------------------------------------- 9: one clear undo + focus back */
  function undoBtn() {
    var U0 = w.novaAccUndo, p = pg(); if (!U0 || (p !== 'reports' && p !== 'customers' && p !== 'invoices')) return;
    var host = p === 'reports' ? $('#nxAcctBar') : $('#novaPageView .nx-rail .nx-acts'); if (!host) return;
    var b = $('#nxUndoBtn'); if (!b || b.parentNode !== host) {
      if (b && b.parentNode) b.parentNode.removeChild(b);
      b = d.createElement('button'); b.type = 'button'; b.id = 'nxUndoBtn'; b.setAttribute('data-nx-undo', '1');
      host.insertBefore(b, host.firstChild.nextSibling && p === 'reports' ? $('#nxAbBackup', host) || null : host.firstChild);
      b.addEventListener('click', function () { if (b.disabled) return; try { w.novaAccUndo.run(); } catch (e) { /* the toast says why */ } setTimeout(undoBtn, 60); });
    }
    var n = 0, last = null; try { n = U0.count(); last = U0.peek(); } catch (e) { /* none */ }
    var t = last && last.text ? String(last.text).replace(/\s+/g, ' ').trim() : '';
    var key = n + '|' + t; if (b.getAttribute('data-k') === key) return; b.setAttribute('data-k', key);
    b.disabled = !n;
    b.innerHTML = '<svg class="nx-u-i" viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M9 14L4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg><span class="nx-u-t">' + (n ? E(T('تراجع عن: ', 'Undo: ')) + E(t.slice(0, 60)) : E(T('مفيش حاجة للتراجع', 'Nothing to undo'))) + '</span>' + (n ? '<small dir="ltr">Ctrl+Z</small>' : '');
    b.title = n ? T('تراجع عن آخر عملية: ', 'Undo the last action: ') + t : T('مفيش عملية اتعملت تتراجع', 'No action to undo');
    b.setAttribute('aria-label', n ? T('تراجع عن آخر عملية: ', 'Undo the last action: ') + t : T('مفيش حاجة للتراجع', 'Nothing to undo'));
  }
  /* every window gives the keyboard back to the control that opened it (or to the place of work if that control is gone) */
  var openers = [];
  d.addEventListener('click', function (e) { var b = e.target && e.target.closest && e.target.closest('button,a,summary,[role=button]'); if (b && !b.closest('#nxActLog,.nsa-dialog,#novaSaleApproval,#novaPayDebt,#novaCustDetail')) { openers.push(b); if (openers.length > 6) openers.shift(); } }, true);
  var DLG = '#nxActLog,.nsa-dialog,#novaSaleApproval,#novaPayDebt,#novaCustDetail,#novaDelDup,#novaCustImpModal,#nxWhy';
  var hadDlg = false;
  function focusBack() {
    var now = !!$(DLG);
    if (hadDlg && !now) {
      setTimeout(function () {
        var ae = d.activeElement, ok = ae && ae !== d.body && ae.getClientRects && ae.getClientRects().length && ae.id !== 'novaFilter' ? !$(DLG) : false;
        if (ok && !/^(BUTTON|A|SUMMARY|INPUT|SELECT|TEXTAREA)$/.test(ae.tagName) === false && ae.closest && ae.closest('#novaPageView,.nx-rail,#nxAcctBar')) return;
        var tgt = null;
        for (var i = openers.length - 1; i >= 0 && !tgt; i--) if (openers[i].isConnected && openers[i].getClientRects().length) tgt = openers[i];
        if (!tgt) tgt = $('#novaPageView .rep-secs .nx-item.active,#novaPageView #novaFilter,#novaPageView h1');
        if (tgt) { if (!/^(BUTTON|A|INPUT|SUMMARY|SELECT)$/.test(tgt.tagName)) tgt.setAttribute('tabindex', '-1'); try { tgt.focus({ preventScroll: true }); } catch (e) { tgt.focus(); } }
      }, 120);
    }
    hadDlg = now;
  }

  /* ---------------------------------------------------------------- R137 */
  /* the room under the content: every short block gets the height that is left on the screen (a custom property, CSS shares it out) */
  function avail() {
    var v = $('#novaPageView'); if (!v) return;
    var vr = v.getBoundingClientRect(), pb = (parseFloat(getComputedStyle(v).paddingBottom) || 0) + (vr.bottom > w.innerHeight - 20 ? 60 : 0);
    ['#novaRepMoney', '#novaIncomeCard'].forEach(function (s) {
      var e = $(s); if (!e || !e.getClientRects().length) return;
      var top = e.getBoundingClientRect().top - vr.top + v.scrollTop, a = Math.max(0, Math.round(v.clientHeight - top - pb - 10)) + 'px';
      if (e.style.getPropertyValue('--nx-av') !== a) e.style.setProperty('--nx-av', a);
    });
  }
  /* 2: symbols a font may not carry (↶ ▲ ▼ ▾ ← ⚠ ✓ …) become drawn icons; the character stays in the text */
  var GM = { '\u21b6': 'undo', '\u25b2': 'up', '\u25b4': 'up', '\u25bc': 'dn', '\u25be': 'dn', '\u2190': 'back', '\u2192': 'fwd', '\u26a0': 'warn', '\u2713': 'ok', '\u2714': 'ok', '\u2715': 'x', '\u2716': 'x' };
  var GR = /[\u21b6\u25b2\u25b4\u25bc\u25be\u2190\u2192\u26a0\u2713\u2714\u2715\u2716]/;
  function glyphs(root) {
    if (!root || root.nodeType !== 1) return;
    var tw = d.createTreeWalker(root, NodeFilter.SHOW_TEXT, null), hit = [], t;
    while ((t = tw.nextNode())) { var pe = t.parentNode; if (!pe || pe.nodeType !== 1 || /^(SCRIPT|STYLE|TEXTAREA|OPTION|TITLE|INPUT|SELECT)$/i.test(pe.tagName) || (pe.classList && pe.classList.contains('nx-g'))) continue; if (GR.test(t.nodeValue)) hit.push(t); }
    hit.forEach(function (n) {
      var s = n.nodeValue, fr = d.createDocumentFragment(), re = /([\u21b6\u25b2\u25b4\u25bc\u25be\u2190\u2192\u26a0\u2713\u2714\u2715\u2716])\uFE0F?/g, last = 0, m;
      while ((m = re.exec(s))) { if (m.index > last) fr.appendChild(d.createTextNode(s.slice(last, m.index))); var sp = d.createElement('span'); sp.className = 'nx-g nx-g-' + GM[m[1]]; sp.textContent = m[0]; fr.appendChild(sp); last = re.lastIndex; }
      if (last < s.length) fr.appendChild(d.createTextNode(s.slice(last)));
      if (n.parentNode) n.parentNode.replaceChild(fr, n);
    });
  }
  /* 1: money — a bar of how the sales were paid + the delivery line as four cells */
  /* R139: how many supplier invoices are still open (same ledger and the same «test supplier» rule as the real total) */
  function openSupInv() {
    try {
      var raw = localStorage.getItem('nova.supplierAccounts'); if (!raw) return null; var st = JSON.parse(raw); if (!st || !Array.isArray(st.moves)) return null;
      var rev = {}, paid = {}, test = /test|تجريب|[اإأآ]ختبار/i, n = 0;
      st.moves.forEach(function (m) { if (m && m.type === 'reversal' && m.target) rev[m.target] = 1; });
      st.moves.forEach(function (m) { if (!m || rev[m.id] || (m.type !== 'payment' && m.type !== 'credit') || !Array.isArray(m.allocations)) return; m.allocations.forEach(function (a) { if (a && a.invoiceId) paid[a.invoiceId] = (paid[a.invoiceId] || 0) + (Number(a.cents) || 0) + (Number(a.discount) || 0); }); });
      st.moves.forEach(function (m) { if (!m || m.type !== 'invoice' || rev[m.id]) return; var sp = st.suppliers && st.suppliers[m.supplierId]; if (sp && test.test(String(sp.name || ''))) return; if ((Number(m.cents) || 0) - (paid[m.id] || 0) > 0) n++; });
      return n;
    } catch (e) { return null; }
  }
  /* R139: the counter bar that closes the customers / suppliers card (real counts of what is on screen) */
  function listFoot() {
    var host, txt = '', right = '';
    if (pg() === 'customers') {
      host = $('#novaPageView>.nova-panel.nx-fill'); if (!host) return;
      var tb = $('tbody', host), n = tb ? [].filter.call(tb.rows, function (r) { return r.getClientRects().length; }).length : 0;
      var all = $$('#novaPageView .nx-rail .nova-stock-chip').filter(function (x) { return /^الكل|^All/.test(x.textContent.trim()); })[0], tot = all ? (all.textContent.match(/\d+/) || [])[0] : '';
      var kp = $('#novaPageView .nova-kpis'), dm = kp ? /(?:إجمالي المديونية|Total debt)\s*([\d,.]+\s*(?:ج\.م|EGP))/.exec(kp.textContent.replace(/\s+/g, ' ')) : null;
      txt = T('يعرض ', 'Showing ') + '<b>' + n + '</b>' + (tot ? T(' من ', ' of ') + '<b>' + tot + '</b>' : '') + T(' عميل', ' customers'); right = '';
    } else if (pg() === 'reports') {
      var sec = $('#novaSupplierAccountsSection'); if (!sec || !sec.getClientRects().length) return; host = $('.nsa-table-wrap', sec); if (!host) return;
      var tb2 = $('tbody', host), n2 = tb2 ? [].filter.call(tb2.rows, function (r) { return r.getClientRects().length; }).length : 0;
      var tt = $('.nsa-toolbar', sec), cm = tt ? /(?:عدد الموردين|Suppliers)\D{0,4}(\d+)/.exec(tt.textContent) : null, dm2 = tt ? /(?:إجمالي المستحق للموردين|Total due)\D{0,4}([\d,.]+\s*(?:ج\.م|EGP))/.exec(tt.textContent.replace(/\s+/g, ' ')) : null;
      txt = T('يعرض ', 'Showing ') + '<b>' + n2 + '</b>' + (cm ? T(' من ', ' of ') + '<b>' + cm[1] + '</b>' : '') + T(' مورد', ' suppliers'); right = '';
    } else return;
    if (!host) return; var f = $('.nx-foot', host), html = '<span>' + txt + '</span>' + (right ? '<span>' + right + '</span>' : '');
    if (!f) { f = d.createElement('div'); f.className = 'nx-foot'; host.appendChild(f); }
    var ft = $('.nx-foot-t', f); if (!ft) { ft = d.createElement('span'); ft.className = 'nx-foot-t'; f.insertBefore(ft, f.firstChild); }
    var h2 = html.replace(/^<span>|<\/span>$/g, ''); if (ft.getAttribute('data-k') !== h2) { ft.setAttribute('data-k', h2); ft.innerHTML = txt + (right ? ' · ' + right : ''); }
    if (pg() === 'customers') { var dup = $('#novaDupBanner'); if (dup && dup.parentNode !== f) { dup.classList.add('nx-foot-dup'); f.appendChild(dup); } }
  }
  function money() {
    var c1 = $('#nxMoneyPay');
    if (c1 && !$('.nx-mix', c1)) {
      var chips = $$('.nx-split-l:not(.nx-split-c) i[data-nx-m]', c1), tot = 0, vals = chips.map(function (i) { var x = Number(i.getAttribute('data-nx-v')) || 0; tot += x; return x; }), b = $('b[data-nx-tot]', c1);
      if (tot > 0 && b) {
        var bar = d.createElement('div'); bar.className = 'nx-mix'; bar.setAttribute('role', 'img'); bar.setAttribute('aria-label', T('توزيع المبيعات على طرق الدفع', 'Sales split by payment method'));
        chips.forEach(function (i, k) { if (vals[k] <= 0) return; var s = d.createElement('s'); s.setAttribute('data-nx-mm', i.getAttribute('data-nx-m')); s.style.width = (vals[k] / tot * 100).toFixed(2) + '%'; s.title = i.textContent.replace(/\s+/g, ' ').trim(); bar.appendChild(s); });
        b.parentNode.insertBefore(bar, b.nextSibling);
      }
    }
    $$('#novaRepMoney>.rep-mc:not(.nx-mc2)>span').forEach(function (sx) {
      if (sx.classList.contains('nx-mrs') || sx.children.length) return;
      var parts = sx.textContent.split(/\s*\u00b7\s*/).filter(Boolean); sx.textContent = ''; sx.classList.add('nx-mrs');
      parts.forEach(function (pt, k) {
        if (k) { var sp0 = d.createElement('i'); sp0.className = 'nx-sep'; sp0.textContent = ' \u00b7 '; sx.appendChild(sp0); }
        var m = /^(.*?)\s+(-?[\d.,]+\s*\S*)$/.exec(pt.trim()), row = d.createElement('span'); row.className = 'nx-mr';
        if (m) { var l = d.createElement('s'); l.textContent = m[1]; l.style.textDecoration = 'none'; var vv = d.createElement('b'); vv.textContent = m[2]; vv.setAttribute('dir', 'rtl'); row.appendChild(l); row.appendChild(d.createTextNode(' ')); row.appendChild(vv); }
        else if (/^(فواتير مفتوحة|Open invoices)$/.test(pt.trim())) { var oc = openSupInv(), l2 = d.createElement('s'); l2.textContent = pt.trim(); l2.style.textDecoration = 'none'; var v2 = d.createElement('b'); v2.textContent = oc == null ? '\u2014' : String(oc); v2.setAttribute('dir', 'rtl'); v2.setAttribute('data-nx-openinv', oc == null ? '' : String(oc)); row.appendChild(l2); row.appendChild(d.createTextNode(' ')); row.appendChild(v2); }
        else row.textContent = pt.trim();
        sx.appendChild(row);
      });
    });
    var sp = $('#nxMoneyDlv>span'); if (sp && !sp.classList.contains('nx-dl')) {
      var nodes = [].slice.call(sp.childNodes), groups = [], cur = [], note = null;
      nodes.forEach(function (n) {
        if (n.nodeType === 3) { var tx = n.nodeValue.replace(/[\u00b7\s]+/g, ' ').trim(); if (tx) cur.push(tx); }
        else if (n.nodeName === 'B') { groups.push([cur.join(' '), n]); cur = []; }
        else if (n.nodeName === 'EM') note = n;
      });
      if (groups.length) {
        sp.classList.add('nx-dl'); sp.textContent = '';
        groups.forEach(function (g) { var cell = d.createElement('span'); cell.className = 'nx-dc'; var sm = d.createElement('small'); sm.textContent = g[0]; cell.appendChild(sm); cell.appendChild(g[1]); sp.appendChild(cell); });
        if (note) { note.classList.add('nx-dn'); sp.appendChild(note); }
      }
    }
  }
  /* 1/6: the income statement — title that names the period, the three figures that matter and the split of every 100 pounds */
  var MON = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  function num(s) { var x = parseFloat(String(s || '').replace(/[^\d.\-]/g, '')); return isFinite(x) ? x : 0; }
  function fm(x) { return (Math.round(x * 100) / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' ' + T('ج.م', 'EGP'); }
  /* R141: the income statement gets a third column — each line as a share of net sales — so the statement can use the whole panel while a name stays next to its figure */
  function tnoteTip() { $$('#novaPageView .nx-rail .nx-tnote').forEach(function (n) { var sp = n.firstChild; var tt = sp && sp.textContent ? sp.textContent + T(' — مش داخلين في أي عدّاد ولا إجمالي', ' — in no counter or total') : ''; if (tt && n.getAttribute('title') !== tt) n.setAttribute('title', tt); }); }
  /* R141: the closing bar (see the CSS) */
  function endBar() {
    var p = pg(); if (!(p === 'reports' || p === 'customers' || p === 'invoices')) { var mm = $('#nxMore'); if (mm) mm.hidden = true; return; }
    var v = $('#novaPageView'); if (!v || !$(':scope>.nx-rail', v)) { var m2 = $('#nxMore'); if (m2) m2.hidden = true; return; }
    var rl0 = $(':scope>.nx-rail', v); if (rl0 && v.__nxRw !== rl0.offsetWidth) { v.__nxRw = rl0.offsetWidth; v.style.setProperty('--nx-rw', v.__nxRw + 'px'); }
    var b = $('#nxEnd', v);
    try { toastClear(); if (p === 'reports') moneyShare(); } catch (e) {}
    if (!b) { b = d.createElement('div'); b.id = 'nxEnd'; b.setAttribute('role', 'contentinfo'); }
    if (b.parentNode !== v || b !== v.lastElementChild) v.appendChild(b);
    var now = new Date(), hm = ('0' + now.getHours()).slice(-2) + ':' + ('0' + now.getMinutes()).slice(-2);
    var html = '<span>' + T('حسابات هذا الجهاز فقط', 'Accounts of this device only') + ' · <b>' + E(secName()) + '</b></span><span>' + T('آخر عرض ', 'Last shown ') + hm + '</span>';
    if (b.getAttribute('data-k') !== html) { b.setAttribute('data-k', html); b.innerHTML = html; }
    if (innerWidth <= 800) { b.classList.remove('nx-end-fixed'); v.classList.remove('nx-vfix'); var mp = $('#nxMore'); if (mp) mp.hidden = true; return; } /* R219 3: the desktop fit passes (pinned foot bar, rail fill, gap spreading) do not run on a phone — the page just scrolls */
    var qs = v.clientHeight + ':' + p + (v.getAttribute('data-rsec') || '') + ':' + [].map.call(v.children, function (k) { return k.offsetHeight; }).join(',');
    if (v.__nxQs === qs && b.parentNode === v && rl0 && rl0.__nxRf) return; /* nothing moved since the last measure: no clearing, no layout churn */
    (v.__nxSp || []).forEach(function (k) { k.style.removeProperty('margin-top'); k.style.removeProperty('min-height'); k.removeAttribute('data-nx-first'); k.removeAttribute('data-nx-grown'); k.removeAttribute('data-nx-gd'); k.removeAttribute('data-nx-sp'); k.removeAttribute('data-nx-st'); k.removeAttribute('data-nx-gk'); k.removeAttribute('data-nx-gd2'); }); v.__nxSp = []; var fl0 = $('#nxFill', v); if (fl0) fl0.hidden = true;
    v.__nxQs = null;
    var rfk = (v.getAttribute('data-rsec') || '') + ':' + p + ':' + innerWidth + 'x' + innerHeight; /* the rail is filled once per screen and size, not on every pass */
    if (rl0 && rl0.__nxRfK !== rfk) { var hp0 = $('#nxRailHelp', rl0); if (hp0) hp0.hidden = true; rl0.style.removeProperty('height'); rl0.__nxRfK = null; }
    var vr = v.getBoundingClientRect(), bottom = viewBottom(v, b);
    var H = v.clientHeight, win = H + vr.top + (window.pageYOffset || 0) > innerHeight + 4, goal = H - 14, fix = !win && bottom <= goal + 4;
    if (b.classList.contains('nx-end-off')) b.classList.remove('nx-end-off');
    if (!b.classList.contains('nx-end-fixed')) b.classList.add('nx-end-fixed');
    if (b.style.top) b.style.top = '';
    if (fix !== v.classList.contains('nx-vfix')) v.classList.toggle('nx-vfix', fix);
    var rfa = null, mha = null; try { rfa = railFill(v, b, rfk); } catch (e) {} try { mha = moreHint(v, b); } catch (e) {} /* R149: the rail and the «more» chip are READ now, on the layout the cleanup left; their writes come last */
    if (fix) spreadGaps(v, p, goal, b);
    if (rfa) rfa(); if (mha) mha();
    try { var rg = $(':scope>.nx-rail', v); if (rg && rg.getClientRects().length) { var ovf = rg.scrollHeight - rg.clientHeight; if (ovf > 1) rg.style.setProperty('height', Math.min(innerHeight - 48, rg.offsetHeight + ovf + 2) + 'px', 'important'); } } catch (e) { /* the rail stays as drawn */ } /* R150: a rail whose content is taller than its height (real scrollbars, long names) grows to hold it — no button is ever cut by the rail's own edge */
    v.__nxQs = v.clientHeight + ':' + p + (v.getAttribute('data-rsec') || '') + ':' + [].map.call(v.children, function (k) { return k.offsetHeight; }).join(',');
    var sg = Math.round(bottom) + ':' + H + ':' + (fix ? 1 : 0); v.__nxSig = sg;
    try { toastClear(); } catch (e) {}
    try { if (p === 'customers') dupNote(); } catch (e) {}
  }
  /* R145: a short screen is never stretched and never leaves one huge empty strip at its foot: the spare height first becomes equal gaps (never more than 32px) between the blocks, and what is still left is shared by the space above and below the blocks */
  var SPREAD = { sales: [], profit: ['#novaProfitSlow .nps-body', '#novaProfitSlow'], exp: ['#novaExpensesSection'], sup: ['#novaSupplierAccountsSection'], swap: ['#novaPharmacySwaps'], money: ['#novaRepMoney'] };
  var HEADSEL = '#nxAcctBar,.rep-top,.nova-page-head,#novaInvoiceSearch,#novaDupSlot,#novaOwnerDashboardSection,.nova-subpage-bar,.nova-kpis';
  function blocksOf(c, head) { var out = []; [].forEach.call(c.children, function (k) { if (!k.getClientRects().length || k.id === 'nxEnd' || k.classList.contains('nx-rail') || k.classList.contains('rep-share')) return; var pos = getComputedStyle(k).position; if (/^(absolute|fixed)$/.test(pos)) return; if (head && !out.length && k.matches(HEADSEL)) { return; } out.push(k); }); return out; }
  /* blocks that sit side by side (a grid row) are one row: gaps are added above a whole row, measured from the lowest block of the rows above */
  function rowsOf(a) {
    var items = a.filter(function (k) { return k.offsetHeight > 1; }).map(function (k) { var r = k.getBoundingClientRect(); return { k: k, top: r.top, bottom: r.bottom }; }), rows = [];
    items.sort(function (x, y) { return x.top - y.top; });
    items.forEach(function (it) { var r = rows[rows.length - 1]; if (r && Math.abs(it.top - r.top) < 3) { r.items.push(it); r.bottom = Math.max(r.bottom, it.bottom); } else rows.push({ top: it.top, bottom: it.bottom, items: [it] }); });
    return rows;
  }
  function spreadGaps(v, p, goal, b) {
    if (w.__nxNoFill) return;
    var cs = [];
    if (p === 'reports') { var q = SPREAD[v.getAttribute('data-rsec')]; if (q) { q.forEach(function (x) { var e = $(x, v); if (e && e.getClientRects().length) cs.push(e); }); if (!q.length || v.getAttribute('data-rsec') === 'sales') cs.push(v); } }
    else cs.push(v);
    var ks = cs.map(function (c) { return blocksOf(c, c === v); });
    var spare = goal - viewBottom(v, b), pc = '.nps-sub,.nova-panel-title,h2,h3,h4,h5';
    $$('.nx-cq[data-nx-opt]', v).forEach(function (opt) { var hasO = opt.hasAttribute('data-nx-on'), oh = hasO ? opt.offsetHeight + 16 : (+opt.getAttribute('data-nx-eh') || 221), onO = (hasO ? spare + oh : spare) >= oh + (+opt.getAttribute('data-nx-m') || (+opt.getAttribute('data-nx-eh') ? 40 : 150)); if (opt.id === 'nxCmpCatsS') { /* R152: the category strip takes the page's spare height (36–96px) so the page ends ≤40px below the last content */ var av = hasO ? spare + oh : spare, hh = Math.max(36, Math.min(96, Math.round(av - 16 - 20))); onO = av >= 36 + 16 + 4; opt.style.setProperty('min-height', hh + 'px', 'important'); } if (onO !== hasO) { if (onO) opt.setAttribute('data-nx-on', '1'); else opt.removeAttribute('data-nx-on'); spare = goal - viewBottom(v, b); } });
    /* R151: the aging bar is shown only when the page has the room for it (it never pushes the page into a scroll) */
    var abx = $$('.nx-cq .nx-agb', v).filter(function (x) { return x.closest('.nx-cq').getClientRects().length; });
    if (abx.length) { var cq0 = abx[0].closest('.nx-cq'), hasB = cq0.hasAttribute('data-nx-ab'), bh = hasB ? abx[0].offsetHeight + 12 : 54, onB = !cq0.hasAttribute('data-nx-opt') && (hasB ? spare + bh : spare) >= bh + 40; if (onB !== hasB) { if (onB) cq0.setAttribute('data-nx-ab', '1'); else cq0.removeAttribute('data-nx-ab'); spare = goal - viewBottom(v, b); } }
    /* R149: every gap is read ONCE; the three rounds of sharing run on numbers (the gaps are in-flow, a round only adds to them); one write pass → one forced layout instead of up to three */
    var plan = [], G = 0;
    if (spare > 4) ks.forEach(function (a, ai) { var rs = rowsOf(a), cap = cs[ai] === v ? (p === 'customers' && $(':scope>.nova-panel.nx-fill', v) ? 32 : 48) : 20; /* inside a card the gaps stay small: the text of a card never sits more than 32px apart */ rs.forEach(function (r, ix) { if (!ix) return; if (rs[ix - 1].items.every(function (x) { return x.k.matches(pc); })) return; G++; plan.push({ r: r, g: r.top - rs[ix - 1].bottom, cap: cap, add: 0 }); }); });
    for (var it = 0; it < 3 && spare > 4 && G; it++) {
      var gap = Math.min(Math.max(Math.ceil(spare / G), 1), 32), used = 0, did = 0;
      plan.forEach(function (x) { var add = Math.min(gap, x.cap - x.g); if (add < 1 || x.g < 0) return; did++; used += add; x.g += add; x.add += add; });
      if (!did) break;
      spare -= used;
    }
    var wr = [];
    plan.forEach(function (x) { if (x.add > 0) x.r.items.forEach(function (m) { wr.push([m.k, (parseFloat(getComputedStyle(m.k).marginTop) || 0) + x.add]); }); });
    wr.forEach(function (x) { x[0].style.setProperty('margin-top', x[1] + 'px', 'important'); if (v.__nxSp.indexOf(x[0]) < 0) v.__nxSp.push(x[0]); });
    spare = goal - viewBottom(v, b); /* the real remainder, measured */
    /* R146: nothing is added above the first block — the title and controls stay under the nav; what is left stays below */
    /* R147: what is still left goes INSIDE the section's main container (it grows; nothing else moves): customers/invoices keep the notes bar where it was (40px above the foot), the rest ends ≤24px above the closing bar */
    var notes = (p === 'customers' || p === 'invoices') ? $('#novaShiftNotes', v) : null, room = spare - (notes && notes.parentNode === v ? 40 : 0);
    var tg = growTarget(v, p, b);
    if (tg && room > 6) {
      var gd = getComputedStyle(tg).display, th = tg.getBoundingClientRect().height, cw = null;
      try { cw = compose(v, tg, p, v.getAttribute('data-rsec'), room); } catch (e) {} /* R149: all reads first, then every write */
      if (!cw) return; /* R153: nothing to compose → the card is not grown (it hugs its content) */
      tg.setAttribute('data-nx-grown', '1'); tg.setAttribute('data-nx-gd', gd === 'flex' || gd === 'inline-flex' ? 'flex' : gd === 'grid' ? 'grid' : 'block');
      tg.style.setProperty('min-height', (cw.cap ? cw.cap : Math.round(th + room)) + 'px', 'important'); if (v.__nxSp.indexOf(tg) < 0) v.__nxSp.push(tg);
      cw();
    }
  }
  /* R148: the spare height inside the grown card is never one hollow strip: a designed filler (customers), stretched tiles (capped) and even gaps (no run > ~110px) */
  var STRETCH = { exp: '#nxCmpCats .nx-cats', sup: '.nx-tiles' };
  function compose(v, tg, p, rs, room) {
    if (p === 'customers' && tg.classList.contains('nx-fill') && room >= 150) {
      /* R151 (Nova 4): the void around the filler is ≤40px on each side — the card is only as tall as its content + a filler of ≤48% of it + two ≤40px gaps; whatever is left stays outside the card as ordinary page space */
      var th0 = tg.getBoundingClientRect().height, fx = $('#nxFill', tg), fh0 = fx && fx.getClientRects().length ? fx.getBoundingClientRect().height + 20 : 0, oth = th0 - fh0, ph0 = Math.min(Math.round(th0 + room), Math.floor((oth + 66) / 0.52));
      var fn = function () { custFill(v, tg, ph0); tg.setAttribute('data-nx-sp', 'fill'); }; fn.cap = ph0; return fn;
    }
    var st = STRETCH[rs] ? $(STRETCH[rs], tg) : null, kids = [].filter.call(tg.children, function (k) { return k.getClientRects().length && k.offsetHeight > 0 && !/^(absolute|fixed)$/.test(getComputedStyle(k).position); }), n = kids.length;
    if (n < 2 && !st) return null;
    var rows = 1; if (st) { var tops = {}; [].forEach.call(st.children, function (k) { if (k.getClientRects().length) tops[Math.round(k.getBoundingClientRect().top / 8)] = 1; }); rows = Math.max(1, Object.keys(tops).length); }
    /* R149: the spare height goes INTO the blocks (tiles taller, bars taller with their content centred) before it can become a gap — no repeated 66–70px void strip and no hollow top */
    var stretch = 0, L = room - stretch, HEAD = /^H[1-6]$/; /* R153 (Nova 5/6): no box is ever stretched — every box hugs its content; the spare height becomes gaps (≤28px) and, past that, plain page space */
    var SKIP = '.nps-sub,.nova-panel-title,.rep-share,.nx-closer,.nx-agb,.nx-agn,.nx-emptytbl,.nx-dl', own0 = function (k) { var c0 = getComputedStyle(k); return c0.backgroundColor !== 'rgba(0, 0, 0, 0)' || parseFloat(c0.borderTopWidth) > 0; };
    var bodies = [], vis0 = function (k) { return k.getClientRects().length && k.offsetHeight > 0 && !/^(absolute|fixed)$/.test(getComputedStyle(k).position); };
    if (p === 'reports') kids.forEach(function (k) {
      if (HEAD.test(k.tagName) || k.matches(SKIP) || (st && k.contains(st))) return;
      if (k.offsetHeight <= 170 || (k.offsetHeight <= 420 && own0(k))) { bodies.push(k); return; }
      /* a big plain container: its own blocks take the height (the container grows by the sum) */
      var sub = [].filter.call(k.children, function (c) { return vis0(c) && !HEAD.test(c.tagName) && !c.matches(SKIP) && c.offsetHeight <= 170; });
      if (sub.length >= 2) sub.forEach(function (c) { bodies.push(c); });
    });
    var m = bodies.length, ex = bodies.map(function () { return 0; }), rest = L;
    /* a block may grow by at most its own height (a 44px bar never becomes a 120px box); the share is handed out in rounds */
    for (var rd = 0; rd < 0 && rest > 4 && m; rd++) { var cpf = function (k) { return k.offsetHeight > 170 ? Math.min(60, Math.round(k.offsetHeight * 0.25)) : m === 1 ? 130 : Math.min(k.offsetHeight, 130); }, open = bodies.filter(function (k, i) { return ex[i] < cpf(k); }); if (!open.length) break; var sh = rest / open.length; bodies.forEach(function (k, i) { var cp = cpf(k) - ex[i]; if (cp <= 0) return; var a = Math.min(sh, cp); ex[i] += a; rest -= a; }); }
    var cl = (kids[n - 1] && kids[n - 1].classList.contains('nx-closer')) || tg.id === 'novaExpensesSection'; if (!cl) return null; /* R153: a card with no pinned foot hugs its content — no growth at all */
    var mode = cl ? 'between' : 'evenly', g = cl ? rest / Math.max(1, n - 1) : rest / (n + 1); /* a totals foot stays flush with the card's bottom */
    if (0 && st) { var used = L - rest; stretch = Math.min(room - used, rows * (rs === 'sup' ? 14 : 110), stretch + (g - 30) * (cl ? n - 1 : n + 1)); rest = room - stretch - used; g = cl ? rest / Math.max(1, n - 1) : rest / (n + 1); }
    var sth = st && stretch > 4 ? Math.round(st.getBoundingClientRect().height + stretch) : 0;
    var bw = bodies.map(function (k) { var cs = getComputedStyle(k), tr = cs.backgroundColor === 'rgba(0, 0, 0, 0)' || cs.backgroundColor === 'transparent', plain = tr && !(parseFloat(cs.borderTopWidth) > 0); var h0 = k.getBoundingClientRect().height; return [k, Math.round(h0 + ex[bodies.indexOf(k)]), plain, cs.display, h0]; });
    var apply = function () {
      tg.setAttribute('data-nx-sp', mode);
      bw.forEach(function (x) { if (x[1] - x[4] < 3) return; var k = x[0]; k.style.setProperty('min-height', x[1] + 'px', 'important'); k.setAttribute('data-nx-gk', x[2] ? 'plain' : 'own'); k.setAttribute('data-nx-gd2', x[4] > 170 ? 'top' : /grid/.test(x[3]) ? 'grid' : /flex/.test(x[3]) ? 'flex' : 'block'); if (v.__nxSp.indexOf(k) < 0) v.__nxSp.push(k); });
      if (sth) { st.setAttribute('data-nx-st', '1'); st.style.setProperty('min-height', sth + 'px', 'important'); if (v.__nxSp.indexOf(st) < 0) v.__nxSp.push(st); }
    };
    /* R151: a card whose gaps would grow past the cap is made shorter instead (Nova 2/8: aging panel void ≤60, delivery card void ≤40) — the rest stays below the card as ordinary page space */
    var capG = tg.id === 'nxCmpAging' ? 40 : tg.id === 'nxMoneyDlv' ? 14 : tg.id === 'novaProfitSlow' ? 16 : tg.id === 'novaExpensesSection' ? 56 : 32;
    if (capG && g > capG) apply.cap = Math.round(tg.getBoundingClientRect().height + room - (g - capG) * (cl ? n - 1 : n + 1));
    return apply;
  }
  /* customers with few rows: the empty rest of the card is a designed «that's everyone» block with the two real actions */
  function custFill(v, tg, ph) {
    var f = $('#nxFill', tg);
    if (!f) {
      f = d.createElement('div'); f.id = 'nxFill';
      f.innerHTML = '<svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.2"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.4"/><path d="M16 14.2c2.7 0 5 2.2 5 5.8"/></svg><b>' + T('ده كل العملاء المسجلين عندك', 'That is every registered customer') + '</b><span>' + T('ضيف عميل جديد أو استورد قايمة وهتظهر هنا مع مديونياتها', 'Add a customer or import a list and it shows up here with its balances') + '</span><div><button type="button" class="btn btn-secondary" data-nx-fa="add">' + T('إضافة عميل', 'Add customer') + '</button><button type="button" class="btn btn-secondary" data-nx-fa="imp">' + T('استيراد عملاء', 'Import customers') + '</button></div>';
      f.addEventListener('click', function (e) { var b = e.target.closest('[data-nx-fa]'); if (!b) return; var re = b.getAttribute('data-nx-fa') === 'add' ? /^\s*(\+\s*)?(إضافة عميل|Add customer)/ : /(استيراد عملاء|Import customers)/, host = $('#novaPageView .nx-rail .nx-acts'), t0 = host && [].filter.call(host.children, function (k) { return re.test(k.textContent) && k !== b; })[0]; if (t0) t0.click(); });
      var ft = $(':scope>.nx-foot', tg); tg.insertBefore(f, ft || null);
    }
    /* R150: the block is a designed «that's everyone» card with the three real numbers, never more than 48% of the card; below ~250px the numbers fold away and the block keeps only the message and the actions */
    /* R151: the three numbers are READ from the screen — rows shown = the table's visible rows, debtors and total = the KPI row above the table (the same figures the rail shows), never recomputed from a different source */
    var rowsV = $$('#novaRows tr[data-cust-row]').filter(function (r) { return !r.hidden && r.style.display !== 'none' && !r.closest('[hidden]'); }), kd = $('#novaDebtorCount'), kt = $('#novaDebtTotal'), dn = kd ? parseInt(kd.textContent, 10) || 0 : 0, dtxt = kt ? kt.textContent.trim() : T0(0), dsum = parseFloat(String(dtxt).replace(/[^\d.]/g, '')) || 0;
    var st = $('.nx-fst', f), sh = '<div><small>' + E(T('العملاء', 'Customers')) + '</small><b>' + rowsV.length + '</b></div><div class="' + (dn ? 'nx-late' : '') + '"><small>' + E(T('عليهم مديونية', 'With a balance')) + '</small><b>' + dn + '</b></div><div class="' + (dsum ? 'nx-late' : '') + '"><small>' + E(T('إجمالي المديونية', 'Total owed')) + '</small><b>' + E(dtxt) + '</b></div>';
    if (!st) { st = d.createElement('div'); st.className = 'nx-fst'; var bx = f.lastElementChild; f.insertBefore(st, bx && bx.tagName === 'DIV' ? bx : null); }
    if (st.getAttribute('data-k') !== sh) { st.setAttribute('data-k', sh); st.innerHTML = sh; }
    var mx = Math.max(150, Math.min(360, Math.floor((ph || 520) * 0.48))), mode = mx >= 248 ? 'full' : mx >= 196 ? 'min' : 'tiny';
    if (f.getAttribute('data-nx-fs') !== mode) f.setAttribute('data-nx-fs', mode); f.style.setProperty('max-height', mx + 'px', 'important');
    f.hidden = false; return f;
  }
  /* R148: the rail never ends with a dead column: item pitch, group gaps and the gap before the foot blocks grow (capped) until the last element is ≤40px above the closing bar */
  function p0() { return pg(); }
  /* R149: the sections list never moves: it is laid out the same on all 10 screens. A light section's rail has a help card that takes the rest of the column (flex:1) between the list and the foot buttons, so the foot buttons sit at the same place on every screen and nothing under the last element is dead */
  function railFill(v, b, key) {
    var rl = $(':scope>.nx-rail', v); if (!rl || rl.__nxRfK === key) return null;
    rl.__nxRfK = key; var hp = $('#nxRailHelp', rl);
    if (!/^(reports|invoices|customers)$/.test(p0()) || !b) return null;
    var acts = $(':scope>.nx-acts', rl), list = $(':scope>.rep-secs', rl); if (!list) return null; if (acts && !acts.getClientRects().length) acts = null;
    var rr = rl.getBoundingClientRect(), rcs = getComputedStyle(rl), target = Math.min(b.getBoundingClientRect().top, innerHeight - (b.offsetHeight || 54) - 8) - 16, free = target - rr.bottom;
    if (free < 125) return null;
    var full = free >= 165;
    var rh = rr.height + free - (rcs.boxSizing === 'content-box' ? (parseFloat(rcs.paddingTop) || 0) + (parseFloat(rcs.paddingBottom) || 0) : 0);
    var per = $('.rep-pill.active,.nova-rep-seg .active', v), pl = per ? per.textContent.trim() : '';
    return function () {
      if (!hp) { hp = d.createElement('div'); hp.id = 'nxRailHelp'; }
      var html = '<b>' + T('مساعدة', 'Help') + '</b><span>' + T('اضغط على أي قسم من القائمة لعرضه — الأرقام من بيانات هذا الجهاز فقط، وتظهر بمجرد تسجيل أول عملية.', 'Pick any section from the list to open it — the numbers come from this device only and appear after the first record.') + '</span>' +
        (full && pl ? '<p><small>' + T('الفترة المعروضة', 'Period shown') + '</small><strong>' + E(pl) + '</strong></p>' : '');
      if (hp.getAttribute('data-k') !== html) { hp.setAttribute('data-k', html); hp.innerHTML = html; }
      if (hp.parentNode !== rl || hp.nextElementSibling !== (acts || null)) rl.insertBefore(hp, acts || null);
      hp.hidden = false; rl.style.setProperty('height', Math.round(rh) + 'px', 'important');
    };
  }
  /* R148: when the page scrolls, a soft fade + chip over the closing bar says there is more below (it never changes any card height) */
  function moreHint(v, b) {
    var m = $('#nxMore'), sc = v.scrollHeight > v.clientHeight + 6 ? v : (d.scrollingElement && d.scrollingElement.scrollHeight > innerHeight + 6 ? d.scrollingElement : null);
    if (!m) { m = d.createElement('div'); m.id = 'nxMore'; m.setAttribute('aria-hidden', 'true'); m.innerHTML = '<span><em>' + T('فيه محتوى تحت', 'More below') + '</em> ⌄</span>'; m.setAttribute('title', T('فيه محتوى تحت — مرّر لتحت', 'More below — scroll down')); }
    if (b && m.parentNode !== b) b.appendChild(m); /* R149: the cue lives INSIDE the closing bar — it never floats over a card or a number */
    if (!sc || !b || !b.getClientRects().length) { m.hidden = true; return null; }
    var st = $('#nxBuild'), ps = null;
    if (st && st.getClientRects().length) { var sr = st.getBoundingClientRect(), br = b.getBoundingClientRect(), nb = 1e9, sx = sr.right, ch = $('#nxScopeChip'); if (ch && ch.getClientRects().length) sx = Math.max(sx, ch.getBoundingClientRect().right); /* R209 8: the cue never sits over the approval chip (its counter and the lock button) */ [].forEach.call(b.children, function (k) { if (k === m || k === st || !k.getClientRects().length) return; var r = k.getBoundingClientRect(); if (r.left >= sx - 1 && r.left < nb) nb = r.left; }); ps = { left: Math.round(sx + 12 - br.left), full: nb - sx - 24 >= 150 }; }
    var upd = function () { var end = sc.scrollTop + (sc === v ? sc.clientHeight : innerHeight) >= sc.scrollHeight - 6; m.hidden = end; }; upd();
    return function () {
      if (ps) { var lf = ps.left + 'px'; if (m.style.left !== lf) m.style.left = lf; var fl = ps.full ? '1' : '0'; if (m.getAttribute('data-nx-full') !== fl) m.setAttribute('data-nx-full', fl); }
      if (!m.__nxSc || m.__nxSc !== sc) { if (m.__nxSc) (m.__nxSc === d.scrollingElement ? w : m.__nxSc).removeEventListener('scroll', m.__nxUp); m.__nxSc = sc; m.__nxUp = upd; (sc === d.scrollingElement ? w : sc).addEventListener('scroll', upd, { passive: true }); } else m.__nxUp = upd;
    };
  }
  /* the one container of each section that takes the spare height (cards beside it never grow) */
  function growTarget(v, p, b) {
    var rs = v.getAttribute('data-rsec'), q = p === 'customers' ? ['#novaCustEmpty', ':scope>.nova-panel.nx-fill'] : p === 'invoices' ? [':scope>.nova-inv-panel', ':scope>.nova-empty-card'] : ({ profit: ['#novaProfitSlow'], exp: ['#novaExpensesSection'], sup: ['#nxCmpAging', '#novaSupplierAccountsSection'], swap: ['#novaPharmacySwaps'], money: ['#nxMoneyDlv', '#novaRepMoney>:last-child'], inc: ['#novaIncomeCard'] }[rs] || []), e = null;
    q.forEach(function (s) { if (!e) { var x = $(s, v); if (x && x.getClientRects().length) e = x; } });
    if (!e && p === 'reports' && rs === 'sales') { var bl = blocksOf(v, true); bl = bl.filter(function (k) { return k.offsetHeight > 1; }); e = bl.length ? bl[bl.length - 1] : null; }
    return e;
  }
  /* R146: «مشاركة» of الفلوس sits right beside the period control, not alone at the far side */
  function moneyShare() {
    var sh = $('#novaRepMoney>.rep-share'), per = $('#novaPageView>.rep-top'), v = $('#novaPageView'); if (!sh || !per || !v || !sh.getClientRects().length || !per.getClientRects().length) return;
    var m = sh.parentElement.getBoundingClientRect(), pr = per.getBoundingClientRect(), sw = sh.offsetWidth, rtl = getComputedStyle(v).direction === 'rtl';
    var x = Math.round(rtl ? pr.left - 12 - sw - m.left : pr.right + 12 - m.left);
    if (sh.getAttribute('data-nx-sx') !== String(x)) { sh.setAttribute('data-nx-sx', String(x)); ['inset-inline-end', 'inset-inline-start', 'right'].forEach(function (k) { sh.style.setProperty(k, 'auto', 'important'); }); sh.style.setProperty('left', x + 'px', 'important'); }
  }
  /* R146: a toast never sits over the shift-notes bar: it is lifted above it (and stays above the closing bar and the stamp) */
  function toastClear() {
    var p = pg(); if (!(p === 'reports' || p === 'customers' || p === 'invoices')) return;
    ['toastContainer', 'nxAccToast'].forEach(function (id) {
      var c = d.getElementById(id); if (!c || !c.getClientRects().length) return;
      var n = $('#novaShiftNotes'), b = $('#nxEnd'), lim = innerHeight - 150 + (c.offsetHeight || 0);
      /* the bottom edge of the toast: above the notes bar (14px), above the closing bar (32px) */
      var edge = innerHeight - 150;
      if (n && n.getClientRects().length) edge = Math.min(edge, n.getBoundingClientRect().top - 14);
      if (b && b.getClientRects().length) edge = Math.min(edge, b.getBoundingClientRect().top - 32);
      var bt = Math.max(8, Math.round(innerHeight - edge));
      /* R149: the toast never covers a button, a field or the notes bar: from its usual place it moves up until its rectangle touches none of them */
      var tk = c.firstElementChild, th = tk ? tk.getBoundingClientRect() : null;
      if (th && th.width > 0) {
        var tw2 = th.width + 12, th2 = th.height + 12, cxm = innerWidth / 2, ob = [];
        $$('#novaPageView button,#novaPageView a[href],#novaPageView input,#novaPageView select,#novaPageView textarea,#novaPageView [role=button],#novaPageView summary,#novaPageView .nova-demo-wm,#novaPageView .nova-demo-chip,#novaPageView .nx-tchip,#novaShiftNotes').forEach(function (e) { if (c.contains(e)) return; var r = e.getBoundingClientRect(); if (r.width > 0 && r.height > 0 && r.bottom > 0 && r.top < innerHeight && !e.closest('.nx-rail')) ob.push(r); });
        var best = bt;
        /* R151 (Nova 8): first choice of all — the toast sits INSIDE the closing bar's empty middle, so it never covers the page content (cards, their edges, buttons); when the bar has no room for it the older rules below apply */
        var inBar = false;
        if (b && b.getClientRects().length && ob) {
          var br0 = b.getBoundingClientRect(), segs = [];
          [].forEach.call(b.querySelectorAll('*'), function (k) { if (k.children.length && k.tagName !== 'BUTTON') return; if (!k.getClientRects().length) return; var kr = k.getBoundingClientRect(); if (kr.width > 0 && kr.height > 0) segs.push([kr.left, kr.right]); });
          segs.sort(function (x, y) { return x[0] - y[0]; });
          var gaps = [], cur = br0.left + 10; segs.forEach(function (s) { if (s[0] - cur >= 0) gaps.push([cur, s[0]]); cur = Math.max(cur, s[1]); }); gaps.push([cur, br0.right - 10]);
          var need = th.width + 24, pick = null; gaps.forEach(function (g2) { if (g2[1] - g2[0] >= need) { var cx2 = Math.min(Math.max(cxm, g2[0] + need / 2), g2[1] - need / 2); if (!pick || Math.abs(cx2 - cxm) < Math.abs(pick - cxm)) pick = cx2; } });
          /* R151 (Nova 8): first choice of all — the toast sits INSIDE the closing bar's empty middle, so it never covers cards, their edges or buttons; when the bar has no room for it the older rules below apply */
          if (pick != null && th.height <= br0.height - 6) { bt = Math.max(2, Math.round(innerHeight - (br0.top + br0.height / 2 + th.height / 2))); ob = []; inBar = true; if (Math.abs(pick - cxm) > 1) c.style.setProperty('left', Math.round(pick) + 'px', 'important'); else c.style.removeProperty('left'); }
        }
        if (!inBar) c.style.removeProperty('left');
        /* first choice: the free strip between the notes bar and the closing bar, when the one-line toast fits in it */
        if (!inBar && b && b.getClientRects().length) { var nb = n && n.getClientRects().length ? n.getBoundingClientRect().bottom : 0, bt0 = b.getBoundingClientRect().top; if (bt0 - nb - 12 >= th.height) { var strip = Math.round(innerHeight - bt0 + 8); if (strip >= 8) { bt = strip; ob = []; } } }
        best = bt;
        for (var cand = bt; ob.length && cand <= bt + 460; cand += 6) {
          var top2 = innerHeight - cand - th2 + 6, bot2 = innerHeight - cand + 6, hit = false;
          for (var oi = 0; oi < ob.length; oi++) { var o = ob[oi]; if (o.right > cxm - tw2 / 2 && o.left < cxm + tw2 / 2 && o.bottom > top2 && o.top < bot2) { hit = true; break; } }
          if (!hit) { best = cand; break; }
        }
        bt = best;
      }
      if (c.style.getPropertyValue('bottom') !== bt + 'px') c.style.setProperty('bottom', bt + 'px', 'important');
    });
  }
  w.__nxToastClear = toastClear;
  (function () { var tc = d.getElementById('toastContainer'); if (tc && !tc.__nxTC && w.MutationObserver) { tc.__nxTC = 1; new MutationObserver(function () { toastClear(); [60, 250, 700].forEach(function (ms) { setTimeout(toastClear, ms); }); }).observe(tc, { childList: true }); } })();
  function viewBottom(v, b) {
    var vr = v.getBoundingClientRect(), bottom = 0;
    [].forEach.call(v.children, function (k) { if (k === b || !k.getClientRects().length) return; var cs = getComputedStyle(k); if (/^(absolute|fixed)$/.test(cs.position) && k.id !== 'nxAcctBar') return; if (k.classList.contains('nx-rail')) return; var kr = k.getBoundingClientRect(); if (!k.textContent.trim() && ![].some.call(k.querySelectorAll('input,button,img,svg,canvas,table'), function (x) { return x.getClientRects().length; })) return; bottom = Math.max(bottom, kr.bottom - vr.top + v.scrollTop); });
    return bottom;
  }
  /* R143: companions — small real cards (numbers read from the stores) that fill a short screen instead of a stretched empty card */
  function T0(n) { return fm(n); }
  function salesList() { try { return (w.novaSales && w.novaSales.list ? w.novaSales.list() : []).filter(function (x) { return x && x.source !== 'DEMO' && (!x.status || x.status === 'final'); }); } catch (e) { return []; } }
  function dstr(iso) { var t = new Date(iso); if (isNaN(t)) return '—'; return ('0' + t.getDate()).slice(-2) + '/' + ('0' + (t.getMonth() + 1)).slice(-2) + ' ' + ('0' + t.getHours()).slice(-2) + ':' + ('0' + t.getMinutes()).slice(-2); }
  function payLbl(x) { var m = { cash: ['نقدي', 'Cash'], card: ['بطاقة', 'Card'], wallet: ['محفظة', 'Wallet'], instapay: ['إنستاباي', 'InstaPay'], credit: ['آجل', 'On account'], mixed: ['مختلط', 'Mixed'] }[x.payment]; return m ? T(m[0], m[1]) : '—'; }
  function snapHtml() {
    var L = salesList(), now = new Date(), sod = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime(), P = [
      [T('النهارده', 'Today'), sod, 9e15], [T('إمبارح', 'Yesterday'), sod - 864e5, sod], [T('آخر 7 أيام', 'Last 7 days'), sod - 6 * 864e5, 9e15], [T('الشهر ده', 'This month'), new Date(now.getFullYear(), now.getMonth(), 1).getTime(), 9e15]];
    return '<h3>' + E(T('لمحة على المبيعات', 'Sales at a glance')) + '</h3><div class="nx-tiles">' + P.map(function (q) { var n = 0, sum = 0; L.forEach(function (x) { var t = Date.parse(x.at); if (t >= q[1] && t < q[2]) { n++; sum += +x.total || 0; } }); return '<div class="nx-ct"><small>' + E(q[0]) + '</small><b>' + E(T0(sum)) + '</b><i>' + n + E(T(' فاتورة', ' invoices')) + '</i></div>'; }).join('') + '</div>';
  }
  function recentHtml() {
    var L = salesList().sort(function (a, b) { return Date.parse(b.at) - Date.parse(a.at); }).slice(0, 4);
    return '<h3>' + E(T('آخر الفواتير', 'Latest invoices')) + '</h3>' + (L.length ? L.map(function (x) { return '<div class="nx-rr"><b>' + E(x.number || x.id) + '</b><span>' + E(dstr(x.at)) + '</span><span>' + E(payLbl(x)) + '</span><strong>' + E(T0(+x.total || 0)) + '</strong></div>'; }).join('') : '<div class="nx-rn"><span>' + E(T('لسه مفيش فواتير — أول بيع هيظهر هنا.', 'No invoices yet — the first sale shows here.')) + '</span><button type="button" class="btn btn-primary" data-nx-q="sale">' + E(T('بيع جديد', 'New sale')) + '</button></div>');
  }
  /* R153: two optional companions that fill a tall screen with REAL numbers (nothing invented): the last 7 days, day by day (sales / money), and the last 6 months of expenses (expenses) */
  function weekHtml() {
    var L = salesList(), now = new Date(), sod = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime(), DN = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'], EN = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'], h = '';
    for (var i = 6; i >= 0; i--) { var t0 = sod - i * 864e5, t1 = t0 + 864e5, dd = new Date(t0), n = 0, sum = 0; L.forEach(function (x) { var t = Date.parse(x.at); if (t >= t0 && t < t1) { n++; sum += +x.total || 0; } }); h += '<div class="nx-ct"><small>' + E((en() ? EN : DN)[dd.getDay()] + ' ' + ('0' + dd.getDate()).slice(-2) + '/' + ('0' + (dd.getMonth() + 1)).slice(-2)) + '</small><b>' + E(T0(sum)) + '</b><i>' + n + E(T(' فاتورة', ' invoices')) + '</i></div>'; }
    return '<h3>' + E(T('آخر 7 أيام — يوم بيوم', 'Last 7 days — day by day')) + '</h3><div class="nx-tiles nx-t7">' + h + '</div>';
  }
  function monthsHtml() {
    var list = []; try { list = w.novaExpenses.list(); } catch (e) { return ''; }
    var now = new Date(), MN = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'], ME = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'], h = '';
    for (var i = 5; i >= 0; i--) { var m0 = new Date(now.getFullYear(), now.getMonth() - i, 1), t0 = m0.getTime(), t1 = new Date(now.getFullYear(), now.getMonth() - i + 1, 1).getTime(), n = 0, sum = 0; list.forEach(function (x) { if (x.status === 'voided' || x.status === 'rejected') return; var t = Number(x.paidAt || x.updatedAt || x.at) || 0; if (t >= t0 && t < t1) { n++; sum += +x.amount || 0; } }); h += '<div class="nx-ct"><small>' + E((en() ? ME : MN)[m0.getMonth()] + ' ' + m0.getFullYear()) + '</small><b>' + E(T0(sum)) + '</b><i>' + n + E(T(' مصروف', ' expenses')) + '</i></div>'; }
    return '<h3>' + E(T('المصروفات آخر 6 شهور', 'Expenses — last 6 months')) + '</h3><div class="nx-tiles nx-t6">' + h + '</div>';
  }
  function quickHtml(kind) {
    var B = kind === 'cust' ? [['add', 'إضافة عميل', 'Add a customer', 'primary'], ['imp', 'استيراد عملاء', 'Import customers', 'secondary'], ['log', 'سجل النشاط', 'Activity log', 'secondary'], ['sale', 'بيع جديد', 'New sale', 'secondary']] : [['sale', 'بيع جديد', 'New sale', 'primary'], ['log', 'سجل النشاط', 'Activity log', 'secondary'], ['cust', 'العملاء', 'Customers', 'secondary']];
    return '<h3>' + E(T('اختصارات', 'Shortcuts')) + '</h3><div class="nx-qk">' + B.map(function (b) { return '<button type="button" class="btn btn-' + b[3] + '" data-nx-q="' + b[0] + '">' + E(T(b[1], b[2])) + '</button>'; }).join('') + '</div>';
  }
  function custSumHtml() {
    var cs = (w.NOVA_DEMO && w.NOVA_DEMO.customers) || [], debtN = 0, debt = 0;
    try { var Lg = w.NovaCredit.createCreditLedger(localStorage, 'nova.credit'); Lg.customers().forEach(function (c) { if (c.balance > 0) { debtN++; debt += c.balance; } }); } catch (e) { /* none */ }
    var pts = cs.reduce(function (n, c) { return n + (+c.points || 0); }, 0);
    return '<h3>' + E(T('لمحة على العملاء', 'Customers at a glance')) + '</h3><div class="nx-tiles"><div class="nx-ct"><small>' + E(T('العملاء', 'Customers')) + '</small><b>' + cs.length + '</b><i>' + E(T('مسجّلين على الجهاز', 'saved on this device')) + '</i></div><div class="nx-ct' + (debtN ? ' nx-late' : '') + '"><small>' + E(T('عليهم مديونية', 'With a balance')) + '</small><b>' + debtN + '</b><i>' + E(T('عميل', 'customers')) + '</i></div><div class="nx-ct' + (debt ? ' nx-late' : '') + '"><small>' + E(T('إجمالي المديونية', 'Total owed')) + '</small><b>' + E(T0(debt)) + '</b><i>' + E(T('على كل العملاء', 'all customers')) + '</i></div><div class="nx-ct"><small>' + E(T('نقاط الولاء', 'Loyalty points')) + '</small><b>' + pts + '</b><i>' + E(T('إجمالي النقاط', 'all points')) + '</i></div></div>';
  }
  function expCatHtml() {
    var cats = [], list = []; try { cats = w.novaExpenses.categories(); list = w.novaExpenses.list(); } catch (e) { return ''; }
    return '<h3>' + E(T('المصروفات حسب الفئة — كل الفترات', 'Expenses by category — all periods')) + '</h3><div class="nx-cats">' + cats.map(function (c) { var n = 0, sum = 0; list.forEach(function (x) { if (x.category === c[0] && x.status !== 'voided' && x.status !== 'rejected') { n++; sum += +x.amount || 0; } }); return '<div class="nx-cat"><span>' + E(c[1]) + '<i>' + n + E(T(' مصروف', ' expenses')) + '</i></span><b>' + E(T0(sum)) + '</b><button type="button" class="btn btn-secondary" data-nx-q="exp" data-cat="' + E(c[0]) + '">' + E(T('+ إضافة', '+ Add')) + '</button></div>'; }).join('') + '</div>';
  }
  /* R152 (Nova 5): with expenses recorded and room under the table, a one-row strip of the real per-category totals closes the page (optional companion — it shows only when the room is there) */
  function expStripHtml() {
    var cats = [], list = []; try { cats = w.novaExpenses.categories(); list = w.novaExpenses.list(); } catch (e) { return ''; }
    var rg = w.__nxExpRange ? w.__nxExpRange() : null; /* R218 2: same period + same statuses (approved / paid) as the totals card, and the period is NAMED beside the title */
    return '<div class="nx-cstrip"><strong>' + E(T('حسب الفئة', 'By category')) + (rg ? ' · ' + E(rg[2]) : '') + '</strong>' + cats.map(function (c) { var n = 0, sum = 0; list.forEach(function (x) { var t0 = Number(x.at); if (x.category === c[0] && x.status !== 'voided' && x.status !== 'rejected' && x.status !== 'draft' && (!rg || (t0 >= rg[0] && t0 < rg[1]))) { n++; sum += +x.amount || 0; } }); return '<span class="nx-cch' + (n ? '' : ' nx-cch0') + '">' + E(c[1]) + ' <b>' + E(T0(sum)) + '</b></span>'; }).join('') + '</div>';
  }
  /* R151 (Nova 2): the aging panel carries its own proportion bar + legend (useful, not padding) so its spare height becomes small even gaps instead of a hollow note box */
  function agBar(tot, all, cust) {
    var ks = [['current', '#2f8a5a', T('في ميعاده', 'on time')], ['d1_30', '#c98a00', T('1–30 يوم', '1–30 d')], ['d31_60', '#c2570c', T('31–60 يوم', '31–60 d')], ['d61_plus', '#b42318', T('+60 يوم', '60+ d')]];
    if (!(all > 0)) return '<div class="nx-agb"><div class="nx-agbar"><i style="flex:1;background:#c9d2db"></i></div><div class="nx-agl"><span>' + E(cust ? T('مفيش ديون على العملاء دلوقتي', 'No customer balances right now') : T('مفيش مستحقات للموردين دلوقتي', 'No supplier balances right now')) + '</span></div></div>';
    return '<div class="nx-agb"><div class="nx-agbar">' + ks.map(function (k) { return tot[k[0]] > 0 ? '<i style="flex:' + tot[k[0]] + ';background:' + k[1] + '"></i>' : ''; }).join('') + '</div><div class="nx-agl">' + ks.map(function (k) { return '<span><u style="background:' + k[1] + '"></u>' + E(k[2]) + ' <b>' + Math.round(tot[k[0]] / all * 100) + '%</b></span>'; }).join('') + '</div></div>';
  }
  function agingHtml(cust) {
    var tot = { current: 0, d1_30: 0, d31_60: 0, d61_plus: 0 };
    if (cust) { try { var Lg = w.NovaCredit.createCreditLedger(localStorage, 'nova.credit'); var tIds = {}; try { ((w.NOVA_DEMO && w.NOVA_DEMO.customers) || []).forEach(function (x) { if (x && (x.isTest === true || x.test === true || /test|تجريب|[اإأآ]ختبار/i.test(String(x.name == null ? '' : x.name)))) tIds[String(x.id)] = 1; }); } catch (e) {} var shT = ''; try { shT = localStorage.getItem('novaShowTestV1'); } catch (e) {} Lg.customers().forEach(function (c) { var cid = c.customerId != null ? c.customerId : c.id; if (tIds[String(cid)] || !(c.balance > 0)) return; var g; try { g = Lg.aging(cid); } catch (e2) { return; } tot.current += g.current || 0; tot.d1_30 += g.d1_30 || 0; tot.d31_60 += g.d31_60 || 0; tot.d61_plus += (g.d61_90 || 0) + (g.d90_plus || 0); }); } catch (e) { return ''; } }
    else try { var ks = w.novaExpenses.categories().map(function (c) { return c[0]; }), A = w.NovaSupplierAccounts.createSupplierAccounts(localStorage, 'nova.supplierAccounts', { categories: ks }); var shS = ''; try { shS = localStorage.getItem('novaShowTestV1'); } catch (e) {} var TS = /test|تجريب|[اإأآ]ختبار/i; /* R150: the same balances as the suppliers header — test invoices that sit inside REAL suppliers (a test receipt) are left out unless «إظهار الاختبار» is on (that was the 25.00 gap: header 54.00 vs ages 79.00) */
      try { var IN = w.NovaPurchaseIntel; if (IN && IN.isTestReceipt) { var rcs = JSON.parse(localStorage.getItem('nova-rx-receipts-v1') || '[]'), tids = {}; (Array.isArray(rcs) ? rcs : []).forEach(function (r) { if (r && IN.isTestReceipt(r)) tids[String(r.id)] = 1; }); var rawL = JSON.parse(localStorage.getItem('nova.supplierAccounts') || '{}'), tsup = {}; (w.__novaSupplierProvider.suppliers() || []).forEach(function (s) { if (TS.test(String(s.name == null ? '' : s.name))) tsup[String(s.id)] = 1; }); var bad = {}, nb = 0; (rawL.moves || []).forEach(function (m) { if (m && m.type === 'invoice' && tids[String(m.id)] && !tsup[String(m.supplierId)]) { bad[m.id] = 1; nb++; } }); if (nb) { var snapS = JSON.stringify(Object.assign({}, rawL, { moves: rawL.moves.filter(function (m) { return !bad[m.id] && !(m.type === 'reversal' && bad[m.target]); }) })); A = w.NovaSupplierAccounts.createSupplierAccounts({ getItem: function () { return snapS; }, setItem: function () {} }, 'nova.supplierAccounts', { categories: ks }); } } } catch (e) { /* the plain ledger */ }
      (w.__novaSupplierProvider.suppliers() || []).forEach(function (s) { if (TS.test(String(s.name == null ? '' : s.name))) return; var g = A.aging(String(s.id)); Object.keys(tot).forEach(function (k) { tot[k] += g[k] || 0; }); }); } catch (e) { return ''; }
    var all = tot.current + tot.d1_30 + tot.d31_60 + tot.d61_plus;
    return '<h3><span>' + E(cust ? T('أعمار ديون العملاء', 'Customer balances by age') : T('أعمار ديون الموردين', 'Supplier balances by age')) + '</span><em class="nx-agt">' + E(T('الإجمالي ', 'Total ')) + '<b>' + E(T0(all)) + '</b></em></h3><div class="nx-tiles"><div class="nx-ct"><small>' + E(T('لسه ما حلّش', 'Not yet due')) + '</small><b>' + E(T0(tot.current)) + '</b><i>' + E(T('في ميعاده', 'on time')) + '</i></div><div class="nx-ct' + (tot.d1_30 ? ' nx-late' : '') + '"><small>' + E(T('متأخر 1–30 يوم', 'Late 1–30 days')) + '</small><b>' + E(T0(tot.d1_30)) + '</b><i>' + E(T('أول تأخير', 'recent')) + '</i></div><div class="nx-ct' + (tot.d31_60 ? ' nx-late' : '') + '"><small>' + E(T('متأخر 31–60 يوم', 'Late 31–60 days')) + '</small><b>' + E(T0(tot.d31_60)) + '</b><i>' + E(T('محتاج متابعة', 'needs a follow-up')) + '</i></div><div class="nx-ct' + (tot.d61_plus ? ' nx-late' : '') + '"><small>' + E(T('أكتر من 60 يوم', 'Over 60 days')) + '</small><b>' + E(T0(tot.d61_plus)) + '</b><i>' + E(cust ? T('محتاج تحصيل عاجل', 'needs urgent collection') : T('محتاج سداد عاجل', 'needs urgent payment')) + '</i></div></div>' + agBar(tot, all, cust) + '<p class="nx-agn">' + E(cust ? T('الأعمار محسوبة من تاريخ استحقاق كل فاتورة آجلة — الأرقام من بيانات هذا الجهاز فقط.', 'Ages run from each credit invoice due date — this device only.') : T('الأعمار محسوبة من تاريخ استحقاق كل فاتورة شراء — الأرقام من بيانات هذا الجهاز فقط.', 'Ages run from each purchase invoice due date — this device only.')) + '</p>';
  }
  function cmpPut(host, id, html, before) {
    var el = $('#' + id); if (!html) { if (el && el.parentNode) el.parentNode.removeChild(el); return; }
    if (!el) { el = d.createElement('section'); el.id = id; el.className = 'nx-cq'; }
    if (el.getAttribute('data-k') !== html) { el.setAttribute('data-k', html); el.innerHTML = html; }
    if (el.parentNode !== host || (before ? el.nextElementSibling !== before : el !== host.lastElementChild)) host.insertBefore(el, before || null);
  }
  function invEmpty(v) { return !!$('.nova-empty-card', v) || (!!$('#novaInvRows td[colspan]', v) && !$('#novaInvRows tr:not(:has(td[colspan]))', v)); }
  function companions() {
    var p = pg(), v = $('#novaPageView'); if (!v || !(p === 'reports' || p === 'customers' || p === 'invoices')) return;
    var ck = p + (v.getAttribute('data-rsec') || ''), nw = Date.now(); if (w.__nxCqK === ck && nw - w.__nxCqT < 1200 && w.__nxCqN === $$('.nx-cq').length) return; w.__nxCqK = ck; w.__nxCqT = nw;
    var want = {}, put = function (host, id, html, before) { if (!host || !host.getClientRects().length) return; want[id] = 1; cmpPut(host, id, html, before); };
    var rs = v.getAttribute('data-rsec');
    var opt3 = function (id, eh) { var e3 = $('#' + id); if (e3) { e3.setAttribute('data-nx-opt', '1'); e3.setAttribute('data-nx-eh', String(eh)); e3.setAttribute('data-nx-m', '4'); } };
    if (p === 'reports' && rs === 'sales' && $('#novaRepEmpty', v) && $('#novaRepEmpty', v).getClientRects().length) { var xe = $('#novaExcelExport', v); put(v, 'nxCmpSnap', snapHtml(), xe); put(v, 'nxCmpRecent', recentHtml(), xe); put(v, 'nxCmpWeek', weekHtml(), xe); opt3('nxCmpWeek', 134); }
    if (p === 'reports' && rs === 'profit' && $('#novaProfitSlow .nps-body', v)) { put($('#novaProfitSlow .nps-body', v) || $('#novaProfitSlow', v), 'nxCmpSnap', snapHtml()); var se = $('#nxCmpSnap'); if (se) { se.setAttribute('data-nx-opt', '1'); se.setAttribute('data-nx-eh', '160'); } }
    if (p === 'reports' && rs === 'profit' && $('#novaProfitSlow .nps-body', v)) { put($('#novaProfitSlow .nps-body', v), 'nxCmpWeek', weekHtml()); opt3('nxCmpWeek', 134); }
    if (p === 'reports' && rs === 'exp' && $('#novaExpensesSection .nsa-empty', v)) put($('#novaExpensesSection', v), 'nxCmpCats', expCatHtml());
    if (p === 'reports' && rs === 'sales' && !($('#novaRepEmpty', v) && $('#novaRepEmpty', v).getClientRects().length) && $('#novaExcelExport', v)) { put(v, 'nxCmpWeek', weekHtml(), $('#novaExcelExport', v)); opt3('nxCmpWeek', 134); }
    if (p === 'reports' && rs === 'money' && $('#novaRepMoney', v)) { put(v, 'nxCmpWeek', weekHtml()); opt3('nxCmpWeek', 134); }
    if (p === 'reports' && rs === 'exp' && $('#novaExpensesSection', v)) { put($('#novaExpensesSection', v), 'nxCmpMonths', monthsHtml()); opt3('nxCmpMonths', 134); }
    var ex0 = p === 'reports' && rs === 'exp' ? $('#novaExpensesSection', v) : null;
    if (ex0 && !$('.nsa-empty', ex0) && $('table', ex0)) { put(ex0, 'nxCmpCatsS', expStripHtml()); var xs = $('#nxCmpCatsS'); if (xs) { xs.removeAttribute('data-nx-opt'); } }
    if (p === 'reports' && rs === 'sup' && $('#novaSupplierAccountsSection', v)) put($('#novaSupplierAccountsSection', v), 'nxCmpAging', agingHtml());
    var nt = $('#novaShiftNotes', v) || $('#nxEnd', v);
    if (p === 'invoices' && nt && invEmpty(v)) { put(v, 'nxCmpSnap', snapHtml(), nt); put(v, 'nxCmpRecent', recentHtml(), nt); put(v, 'nxCmpQuick', quickHtml('inv'), nt); put(v, 'nxCmpWeek', weekHtml(), nt); opt3('nxCmpWeek', 134); }
    if (p === 'customers' && nt && $('#novaCustEmpty', v) && $('#novaCustEmpty', v).getClientRects().length) { put(v, 'nxCmpCust', custSumHtml(), nt); put(v, 'nxCmpAge', agingHtml(true), nt); put(v, 'nxCmpQuick', quickHtml('cust'), nt); }
    var cf0 = p === 'customers' ? $(':scope>.nova-panel.nx-fill', v) : null;
    if (cf0 && cf0.getClientRects().length && nt && !want.nxCmpAge) { put(v, 'nxCmpAge', agingHtml(true), nt); var oe = $('#nxCmpAge'); if (oe) oe.setAttribute('data-nx-opt', '1'); } /* R151: a few customers — the age panel is an optional companion that shows only when the page has the room (spreadGaps), it is what fills the page instead of a hollow card */
    else if (want.nxCmpAge) { var oe2 = $('#nxCmpAge'); if (oe2) { oe2.removeAttribute('data-nx-opt'); oe2.removeAttribute('data-nx-on'); } }
    if (p === 'invoices' && nt && !invEmpty(v)) { put(v, 'nxCmpWeek', weekHtml(), nt); opt3('nxCmpWeek', 134); }
    var ic = p === 'invoices' ? $('#novaInvRows td[colspan]', v) : null;
    if (ic) { var b1 = $('.btn', ic); if (b1 && b1.classList.contains('btn-secondary')) { b1.classList.remove('btn-secondary'); b1.classList.add('btn-primary'); } if (!$('[data-nx-q=sale]', ic)) { var sb = d.createElement('button'); sb.type = 'button'; sb.className = 'btn btn-secondary'; sb.setAttribute('data-nx-q', 'sale'); sb.textContent = T('بيع جديد', 'New sale'); ic.appendChild(sb); } }
    $$('.nx-cq').forEach(function (e) { if (!want[e.id] && e.parentNode) e.parentNode.removeChild(e); });
    w.__nxCqN = $$('.nx-cq').length;
  }
  d.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-nx-q]'); if (!b) return; var k = b.getAttribute('data-nx-q');
    if (k === 'sale') { if (w.novaSwitchPage) w.novaSwitchPage('sale'); }
    else if (k === 'cust') { [].slice.call(d.querySelectorAll('.nx-rail .nx-item,.nx-rep-link')).some(function (x) { if (/العملاء/.test(x.textContent)) { x.click(); return true; } return false; }); }
    else if (k === 'log') { var lb = $('#nxActLogBtn'); if (lb) lb.click(); }
    else if (k === 'add') { var ab = $('#novaCustAdd'); if (ab) ab.click(); }
    else if (k === 'imp') { var im = $('.nova-cust-import'); if (im) im.click(); }
    else if (k === 'exp') { try { w.novaExpenses.openDialog(); var cat = b.getAttribute('data-cat'); setTimeout(function () { var sel = $$('select').filter(function (x) { return [].some.call(x.options, function (o) { return o.value === cat; }); })[0]; if (sel && cat) { sel.value = cat; sel.dispatchEvent(new Event('change', { bubbles: true })); } }, 120); } catch (e2) { /* the dialog says why */ } }
  });
  /* R142: the shift notes fold into one line on an empty screen; the hourly chart without a single sale becomes a line */
  function notesCollapse() {
    var n = $('#novaShiftNotes'); var p = pg(); if (!n || !(p === 'invoices' || p === 'customers')) return;
    var vv = $('#novaPageView'), empty = !$('.nsn-list>*:not(.nsn-empty)', n), open = n.getAttribute('data-nc-open') === '1', on = empty && !open;
    if (on !== n.classList.contains('nx-nc')) n.classList.toggle('nx-nc', on);
    var hd = $('.nsn-header', n); if (hd && !$('.nx-nc-btn', hd)) {
      var b = d.createElement('button'); b.type = 'button'; b.className = 'btn btn-secondary nx-nc-btn'; b.textContent = T('+ إضافة ملاحظة', '+ Add a note');
      b.addEventListener('click', function () { n.setAttribute('data-nc-open', '1'); n.classList.remove('nx-nc'); var t = $('.nsn-textarea', n); if (t) t.focus(); soon(); });
      hd.appendChild(b);
    }
  }
  /* R145: both money buttons read «حسابات …» */
  /* R152 (Nova 7): a compare tile says the real difference too («▲ 25% · +60.00 ج.م»), from the tile's own two numbers — nothing invented */
  function cmpDiff() {
    $$('#novaPageView .nx-cc[data-cur][data-prev]').forEach(function (c) {
      var cu = c.getAttribute('data-cur'), pv = c.getAttribute('data-prev'), em = $('em', c); if (!em || cu === '' || pv === '' || em.querySelector('.nx-dfa')) return;
      var df = Math.round(((+cu) - (+pv)) * 100) / 100; if (!df) return;
      var s = d.createElement('span'); s.className = 'nx-dfa'; s.setAttribute('dir', 'rtl'); s.textContent = (df > 0 ? '▲ ' : '▼ ') + T0(Math.abs(df)); em.appendChild(s);
    });
  }
  function moneyBtns() { $$('#novaRepMoney .rep-act-go').forEach(function (b) { var tn = b.firstChild; if (tn && tn.nodeType === 3 && /^\s*العملاء\s*$/.test(tn.nodeValue)) tn.nodeValue = T('حسابات العملاء ', 'Customer accounts '); }); }
  /* R145: the customers table shows 50 rows, then «show more» adds 50 at a time; search, filters and totals always run on every customer */
  function custMore() {
    if (pg() !== 'customers') return; var tb = $('#novaRows'), all = w.__nxCA; if (!tb || !all || tb.getAttribute('data-rows-complete') !== '1') return;
    var n = tb.querySelectorAll('tr[data-cust-row]').length, mr = $('.nx-more-row', tb);
    if (n >= all.length) { if (mr && mr.parentNode) mr.parentNode.removeChild(mr); return; }
    var lbl = T('عرض المزيد — فاضل ', 'Show more — ') + (all.length - n) + T(' عميل', ' left');
    if (!mr) {
      mr = d.createElement('tr'); mr.className = 'nx-more-row'; mr.innerHTML = '<td colspan="5"><button type="button" class="btn btn-secondary nx-more-btn"></button></td>';
      mr.addEventListener('click', function (e) { if (!e.target.closest('.nx-more-btn')) return; var m = w.__nxCA, k = tb.querySelectorAll('tr[data-cust-row]').length; mr.parentNode.removeChild(mr); tb.insertAdjacentHTML('beforeend', m.slice(k, k + 50).map(w.__nxCF).join('')); tb.appendChild(mr); soon(); });
      tb.appendChild(mr);
    }
    var bt = $('.nx-more-btn', mr); if (bt && bt.textContent !== lbl) bt.textContent = lbl; if (mr !== tb.lastElementChild) tb.appendChild(mr);
  }
  function expTot0() { var t = $('#nxExpTot'); if (!t) return; var z = !$('.nx-etc', t); if (z !== t.classList.contains('nx-et0')) t.classList.toggle('nx-et0', z); }
  function hoursEmpty() {
    var h = $('#novaRepHours'); if (!h) return;
    var bars = $$('.rep-bars>i', h), zero = bars.length > 0 && bars.every(function (i) { return !(parseFloat(i.style.height) > 0); });
    if (zero !== h.classList.contains('nx-h0')) h.classList.toggle('nx-h0', zero);
    if (zero && !$('.nx-h0m', h)) { var m = d.createElement('div'); m.className = 'nx-h0m'; m.textContent = T('مفيش مبيعات في الفترة دي — الرسم هيظهر مع أول بيع.', 'No sales in this period — the chart appears with the first sale.'); h.appendChild(m); }
  }
  function margin() { $$('.nova-kpi-delta').forEach(function (e) { if ($('.nx-mg', e)) return; var m = /^\s*(هامش|Margin)\s*([-\d.,]+%)(.*)$/.exec(e.textContent || ''); if (!m) return; e.textContent = ''; var a = d.createElement('i'); a.className = 'nx-mg'; a.textContent = m[1]; var b = d.createElement('bdi'); b.setAttribute('dir', 'ltr'); b.textContent = m[2]; e.appendChild(a); e.appendChild(b); if (m[3]) e.appendChild(d.createTextNode(m[3])); }); }
  function incPct() {
    var cd = $('#novaIncomeCard'); if (!cd || !cd.getClientRects().length) return;
    var tb = $('.ni-tbl-wrap table', cd); if (!tb) return; var trs = $$('tbody tr', tb), net = 0;
    trs.forEach(function (r) { if (r.children.length >= 2 && /^(صافي المبيعات|Net sales)$/.test(txt(r.children[0]))) net = Math.abs(num(r.children[1].textContent)); });
    var hr = $('thead tr', tb); if (hr && !$('.nx-pct', hr)) { var th = d.createElement('th'); th.className = 'nx-pct'; th.textContent = T('% من صافي المبيعات', '% of net sales'); hr.appendChild(th); }
    trs.forEach(function (r) {
      if (r.children.length < 2) return; var c3 = $(':scope>.nx-pct', r); if (!c3) { c3 = d.createElement('td'); c3.className = 'nx-pct'; r.appendChild(c3); }
      var v = r.children[1].textContent, s = '\u2014'; if (net > 0 && /(ج\.م|EGP)/.test(v)) s = (Math.abs(num(v)) / net * 100).toFixed(1) + '%';
      if (c3.textContent !== s) c3.textContent = s;
    });
  }
  function income() {
    var cd = $('#novaIncomeCard'); if (!cd || !cd.getClientRects().length) return;
    var per = cd.getAttribute('data-per') || '', pr = (cd.getAttribute('data-pr') || '').split('|'), h = $('.ni-title', cd); if (!h) return;
    var mm = /^(\d{4})-(\d{2})$/.exec(per), mlab = mm ? MON[Number(mm[2]) - 1] + ' ' + mm[1] : per;
    var wantT = T('قائمة الدخل — ', 'Income statement — ') + mlab;
    if (h.textContent !== wantT) h.textContent = wantT;
    var isMonth = pr.length === 2 && /-01$/.test(pr[0]) && pr[0].slice(0, 7) === per, tdy = (function () { var t = new Date(); return t.getFullYear() + '-' + ('0' + (t.getMonth() + 1)).slice(-2) + '-' + ('0' + t.getDate()).slice(-2); })();
    var pl = pr.length === 2 ? (pr[0] === pr[1] ? (pr[0] === tdy ? T('اليوم', 'Today') : pr[0]) : pr[0] + ' → ' + pr[1]) : '';
    var note = $('.nx-inc-per', cd), want = isMonth || !pl ? '' : T('القائمة بتتحسب للشهر كله (' + mlab + ') — الفترة المختارة فوق (' + pl + ') جزء منه', 'The statement covers the whole month (' + mlab + ') — the selected period (' + pl + ') is part of it');
    if (want) { if (!note) { note = d.createElement('p'); note.className = 'nx-inc-per'; h.parentNode.insertBefore(note, h.nextSibling); } if (note.textContent !== want) note.textContent = want; } else if (note) note.parentNode.removeChild(note);
    var tb = $('.ni-tbl-wrap table', cd); if (!tb) return;
    var rows = {}; $$('tbody tr', tb).forEach(function (tr) { var td = tr.children; if (td.length >= 2) rows[td[0].textContent.trim()] = td[1].textContent.trim(); });
    var key = JSON.stringify(rows); var side = $('.nx-inc-side', cd); if (side && side.getAttribute('data-k') === key) return;
    var ns = num(rows['صافي المبيعات']), gp = num(rows['مجمل الربح']), np = num(rows['صافي الربح']), cg = Math.abs(num(rows['تكلفة البضاعة المباعة'])), ex = Math.abs(num(rows['إجمالي المصروفات']));
    if (!side) { side = d.createElement('div'); side.className = 'nx-inc-side'; cd.appendChild(side); }
    side.setAttribute('data-k', key);
    var cell = function (lab, v, extra, cls) { return '<div class="nx-is"><small>' + E(lab) + '</small><b' + (cls ? ' ' + cls : '') + ' dir="rtl">' + E(fm(v)) + '</b>' + (extra ? '<span>' + (extra.length === 2 && typeof extra !== 'string' ? '<i>' + E(extra[0]) + '</i><bdi dir="ltr">' + E(extra[1]) + '</bdi>' : E(extra)) + '</span>' : '') + '</div>'; };
    var html = cell(T('صافي المبيعات', 'Net sales'), ns, '') + cell(T('مجمل الربح', 'Gross profit'), gp, rows['هامش مجمل الربح'] ? [T('هامش', 'Margin'), rows['هامش مجمل الربح']] : '') + cell(T('صافي الربح', 'Net profit'), np, rows['هامش صافي الربح'] ? [T('هامش', 'Margin'), rows['هامش صافي الربح']] : '', np > 0 ? 'data-good="1"' : np < 0 ? 'data-bad="1"' : '');
    if (ns > 0) {
      var pc = function (x) { return Math.max(0, x / ns * 100); }, a = pc(cg), b2 = pc(ex), c3 = Math.max(0, 100 - a - b2);
      html += '<div class="nx-is nx-isplit"><small>' + E(T('من كل 100 ج.م مبيعات', 'Of every 100 EGP of sales')) + '</small><div class="nx-mix" role="img" aria-label="' + E(T('تقسيم المبيعات: تكلفة ومصروفات وصافي', 'Sales split: cost, expenses, net')) + '"><s style="width:' + a.toFixed(2) + '%;background:#6b7a89"></s>' + (b2 > 0 ? '<s style="width:' + b2.toFixed(2) + '%;background:#c27a1a"></s>' : '') + (c3 > 0 ? '<s style="width:' + c3.toFixed(2) + '%;background:#2d8a5f"></s>' : '') + '</div><div class="nx-isl"><i style="color:#4b5864">' + E(T('تكلفة ', 'Cost ')) + a.toFixed(1) + '%</i><i style="color:#8a5200">' + E(T('مصروفات ', 'Expenses ')) + b2.toFixed(1) + '%</i><i style="color:#14693a">' + E(T('صافي ', 'Net ')) + c3.toFixed(1) + '%</i></div></div>';
    }
    side.innerHTML = html;
  }
  /* 1: expenses — a bar behind every category total */
  function expBars() {
    var host = $('#nxExpTot'); if (!host) return;
    var tot = Number(($('.nx-ett', host) || {}).getAttribute && $('.nx-ett', host).getAttribute('data-nx-v')) || 0;
    $$('.nx-etc:not(.nx-ett)', host).forEach(function (e) {
      if ($('.nx-bar', e)) return; var v = Number(e.getAttribute('data-nx-v')) || 0, i = d.createElement('i'); i.className = 'nx-bar'; i.setAttribute('aria-hidden', 'true');
      var s = d.createElement('s'); s.style.width = (tot > 0 ? Math.max(2, v / tot * 100) : 0).toFixed(1) + '%'; i.appendChild(s); e.insertBefore(i, e.lastChild);
    });
    var te = $('.nx-ett', host); if (te && !$('.nx-bar', te)) { var ti = d.createElement('i'); ti.className = 'nx-bar'; ti.setAttribute('aria-hidden', 'true'); ti.appendChild(d.createElement('s')); te.appendChild(ti); }
    var hd = $('.nx-et-h', host);
    if (hd && !$('.nx-mix', hd)) {
      var pal = ['#2a6fb0', '#2f8a5a', '#c47a1c', '#8a4fb0', '#b0453a', '#5d6d7e', '#1f8aa0'], st = d.createElement('div'); st.className = 'nx-mix nx-et-mix'; st.setAttribute('role', 'img'); st.setAttribute('aria-label', T('توزيع المصروفات على الفئات', 'Expenses split by category'));
      $$('.nx-etc:not(.nx-ett)', host).forEach(function (e, k) { var v = Number(e.getAttribute('data-nx-v')) || 0; if (v <= 0 || tot <= 0) return; var sg = d.createElement('s'); sg.style.width = (v / tot * 100).toFixed(2) + '%'; sg.style.background = pal[k % pal.length]; var nm = $('small', e); sg.title = (nm ? nm.textContent.trim() : '') + ' ' + v.toFixed(2); st.appendChild(sg); });
      if (st.children.length) hd.appendChild(st);
    }
  }
  /* 1: ruled lines under the last row of the customers / suppliers lists, the shift notes of the invoices grow */
  function ledger() {
    if (pg() !== 'invoices') return;
    var ta = $('#novaPageView textarea'); if (!ta || ta.__nxAuto) return; ta.__nxAuto = 1; ta.rows = 3;
    var fit = function () { ta.style.height = '76px'; var h = Math.max(76, ta.scrollHeight + 2); ta.style.height = h + 'px'; };
    ta.addEventListener('input', fit); fit();
  }
  /* 4: the top sellers with nothing to show carry the same way out as the other empty states */
  function topEmpty() {
    var ts = $('#novaTopSellers'); if (!ts || !ts.getClientRects().length || $('[data-top-row]', ts)) return;
    if (!/لا مبيعات في هذه الفترة|لسه مفيش مبيعات|No sales in this period|No sales yet/i.test(ts.textContent)) return;
    var wd = widen(); if (wd[0]) actBtn(ts, wd[1], function () { wd[0].click(); }, 'top');
  }

  /* ---------------------------------------------------------------- driver */
  var pend = 0;

  /* ================================================================ R140 */
  var SECL = [['grp', 'الأداء والمبيعات', 'Performance & sales'], ['sum', 'الملخص', 'Summary'], ['sales', 'المبيعات', 'Sales'], ['profit', 'الربح والراكد', 'Profit & idle'], ['inc', 'قائمة الدخل', 'Income statement'], ['grp', 'الخزنة والالتزامات', 'Cash & obligations'], ['money', 'الفلوس', 'Cash'], ['exp', 'المصروفات', 'Expenses'], ['sup', 'الموردين', 'Suppliers'], ['swap', 'الاستلاف والتبديل', 'Pharmacy swaps']];
  var SICO = { sum: '<rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/>', sales: '<path d="M4 20V11M10 20V5M16 20v-6M21 20H3"/>', profit: '<path d="M3 17l6-6 4 4 8-8"/><path d="M15 7h6v6"/>', money: '<rect x="3" y="6" width="18" height="13" rx="2.5"/><path d="M3 10h18M16 14.5h2"/>', exp: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h6"/>', sup: '<path d="M3 7h11v10H3zM14 10h4l3 3v4h-7"/><circle cx="7" cy="18" r="1.6"/><circle cx="17" cy="18" r="1.6"/>', inc: '<path d="M5 3h14v18H5z"/><path d="M8 8h8M8 12h8M8 16h5"/>', swap: '<path d="M4 8h13l-3-3M20 16H7l3 3"/>', inv: '<path d="M6 3h12v18l-3-2-3 2-3-2-3 2z"/><path d="M9 8h6M9 12h4"/>', cust: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>' };
  function sv(k) { return '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + SICO[k] + '</svg>'; }
  function goSection(key) {
    w.__novaRepSec = key;
    var tb0 = $('.nova-nav .nova-tab[data-page=reports]'); if (tb0) tb0.click(); else if (typeof w.novaSwitchPage === 'function') w.novaSwitchPage('reports');
    var n = 0; (function wait() { var b = $('#novaPageView .rep-secs [data-rsec="' + key + '"]'); if (b) { if (!b.classList.contains('active')) b.click(); return; } if (++n < 40) setTimeout(wait, 80); })();
  }
  /* customers / invoices carry the same section list as the accounts, so the way back is the rail itself */
  function railNav() {
    var p = pg(); if (p !== 'customers' && p !== 'invoices') return;
    var rail = $('#novaPageView>.nx-rail'); if (!rail || $('.nx-secs-x', rail)) return;
    var box = d.createElement('div'); box.className = 'nx-list rep-secs nx-secs-x';
    function item(k, label, on, fn) { var b = d.createElement('button'); b.type = 'button'; b.className = 'nx-item' + (on ? ' active' : ''); b.setAttribute('aria-pressed', String(!!on)); if (on) b.setAttribute('aria-current', 'page'); b.innerHTML = sv(k) + '<span></span>'; b.lastChild.textContent = label; b.addEventListener('click', fn); box.appendChild(b); }
    item('inv', T('الفواتير والمرتجعات', 'Invoices & returns'), p === 'invoices', function () { var x = $('.nova-subpill[data-page=invoices]'); if (x && p !== 'invoices') x.click(); });
    item('cust', T('العملاء والمديونيات', 'Customers & debts'), p === 'customers', function () { var x = $('.nova-subpill[data-page=customers]'); if (x && p !== 'customers') x.click(); });
    SECL.forEach(function (e) { if (e[0] === 'grp') { var g = d.createElement('div'); g.className = 'rep-grp'; g.textContent = T(e[1], e[2]); box.appendChild(g); return; } item(e[0], T(e[1], e[2]), false, function () { goSection(e[0]); }); });
    rail.insertBefore(box, rail.firstChild);
  }
  function heroTitle(h, name) {
    if (!h) return; var want = T('الحسابات', 'Accounts') + ' <small>' + E(name) + '</small>';
    if (h.getAttribute('data-k') !== want) { h.setAttribute('data-k', want); h.innerHTML = want; } h.classList.add('nx-acct-title');
  }
  function closer(host, key, html) {
    if (!host || !host.getClientRects().length) return;
    var f = $(':scope>.nx-closer', host);
    if (!html) { if (f) f.remove(); return; }
    if (!f) { f = d.createElement('div'); f.className = 'nx-closer'; f.setAttribute('data-nx-c', key); host.appendChild(f); }
    else if (f !== host.lastElementChild) host.appendChild(f);
    if (f.getAttribute('data-k') !== html) { f.setAttribute('data-k', html); f.innerHTML = html; }
  }
  function txt(e) { return e ? String(e.textContent || '').replace(/\s+/g, ' ').trim() : ''; }
  function closers() {
    if (pg() !== 'reports') return;
    var sw = $('#novaPharmacySwaps');
    if (sw) { var ks = $$('.nps-kpi', sw), net = ks.length ? txt($('.nps-kpi-val', ks[ks.length - 1])) : '', ph = $$('#npsPharmList>:not(.nps-empty)', sw).length;
      closer(sw, 'swap', '<span>' + T('الصيدليات المسجلة: ', 'Pharmacies: ') + '<b>' + ph + '</b></span>' + (net ? '<span>' + T('الصافي: ', 'Net: ') + '<b>' + E(net) + '</b></span>' : '')); }
    var ic = $('#novaIncomeCard');
    if (ic) { var tl = $$('.nx-inc-side .nx-is', ic).filter(function (x) { return !x.classList.contains('nx-isplit'); }), np = tl.length ? tl[tl.length - 1] : null;
      closer(ic, 'inc', np ? '<span>' + txt($('.ni-title', ic)) + '</span><span>' + txt($('small', np)) + ': <b>' + E(txt($('b', np))) + '</b></span>' : ''); }
    var pr = $('#novaProfitSlow');
    if (pr) { var kp = $$('.nps-kpi', pr), gp = kp.filter(function (x) { return /مجمل الربح|Gross/.test(x.textContent); })[0], rows = $$('.nps-wrap tbody tr', pr).filter(function (r) { return r.getClientRects().length && !$('td[colspan]', r) && !r.classList.contains('nps-total-row'); }).length;
      closer(pr, 'profit', gp ? '<span>' + T('عدد الأصناف: ', 'Items: ') + '<b>' + rows + '</b></span><span>' + T('مجمل الربح: ', 'Gross profit: ') + '<b>' + E(txt($('.nps-kpi-val,strong,b', gp))) + '</b></span>' : '<span>' + T('الأصناف الراكدة: ', 'Idle items: ') + '<b>' + rows + '</b></span>'); }
    var ex = $('#novaExpensesSection');
    if (ex && ex.getClientRects().length) {
      var wrap = $('.nsa-table-wrap', ex); if (wrap) {
        var tb = $('tbody', wrap), n = tb ? [].filter.call(tb.rows, function (r) { return r.getClientRects().length && !$('td[colspan]', r); }).length : 0, fb = $('.nsa-filter-btn', ex), tot = fb ? (fb.textContent.match(/\((\d+)\)/) || [])[1] : '', ett = $('.nx-ett b', ex);
        var html = '<span>' + T('يعرض ', 'Showing ') + '<b>' + n + '</b>' + (tot ? T(' من ', ' of ') + '<b>' + tot + '</b>' : '') + T(' مصروف', ' expenses') + '</span>', f = $('.nx-foot', wrap);
        if (!f) { f = d.createElement('div'); f.className = 'nx-foot'; wrap.appendChild(f); } if (f.getAttribute('data-k') !== html) { f.setAttribute('data-k', html); f.innerHTML = html; }
      }
      $$('tr[data-nsa-voided] td strong', ex).forEach(function (st) { if ($('.nx-vn', st)) return; var m = /^\s*([\d,.]+)\s*(ج\.م|EGP)?\s*$/.exec(st.textContent); if (m) st.innerHTML = '<span class="nx-vn">' + E(m[1]) + '</span>' + (m[2] ? ' ' + E(m[2]) : ''); });
    }
  }
  function emptyTbls() {
    if (pg() !== 'reports') return;
    $$('#novaProfitSlow .nps-wrap').forEach(function (wp) {
      var tb = $('tbody', wp), rows = tb ? [].filter.call(tb.rows, function (r) { return r.getClientRects().length; }) : [], emp = !!tb && (rows.length === 0 || (rows.length === 1 && !!$('td[colspan]', rows[0])));
      if (emp && tb && !tb.rows.length) { var cs = $$('thead th', wp).length || 1; tb.innerHTML = '<tr><td colspan="' + cs + '">' + T('مفيش حاجة في الفترة دي.', 'Nothing in this period.') + '</td></tr>'; }
      wp.classList.toggle('nx-emptytbl', emp);
    });
  }
  function logIcon() {
    var lb = $('#nxActLogBtn'); if (lb && !$('svg', lb) && lb.closest('.nx-acts')) lb.insertAdjacentHTML('afterbegin', '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg>');
  }
  var SHI = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 15V3M8 7l4-4 4 4"/><path d="M5 12v7a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-7"/></svg>';
  function cardRows(card) {
    var rows = []; $$('.nps-kpi', card).forEach(function (k) { rows.push([txt($('.nps-kpi-lbl', k)), txt($('.nps-kpi-val', k))]); });
    $$('table', card).forEach(function (t) { if (!t.getClientRects().length) return; $$('tr', t).forEach(function (tr) { if (!tr.getClientRects().length) return; var r = [].map.call(tr.children, function (c0) { return txt(c0); }); if (r.some(Boolean)) rows.push(r); }); rows.push([]); });
    return rows;
  }
  function shareExport(card, title, kind) {
    if (kind === 'xls') {
      var rows = [[title], []].concat(cardRows(card)), csv = '\ufeff' + rows.map(function (r) { return r.map(function (v) { var s0 = String(v == null ? '' : v); if (/^\s*[=+\-@]/.test(s0)) s0 = "'" + s0; return '"' + s0.replace(/"/g, '""') + '"'; }).join(','); }).join('\r\n');
      var a = d.createElement('a'), url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.href = url; a.download = 'nova-' + (card.id || 'report').replace(/^nova/, '').toLowerCase() + '.csv'; a.style.display = 'none'; d.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(url); }, 1000); return;
    }
    var box = d.createElement('div'); box.id = 'novaRepPrint'; box.dir = 'rtl'; var h = d.createElement('div'); h.className = 'rep-pr-head'; h.innerHTML = '<b></b>'; h.firstChild.textContent = title;
    var cl = card.cloneNode(true); $$('.rep-share,button,.nx-closer', cl).forEach(function (b) { b.remove(); }); cl.removeAttribute('id'); box.appendChild(h); box.appendChild(cl); d.body.appendChild(box); d.documentElement.classList.add('rep-printing');
    var done = function () { d.documentElement.classList.remove('rep-printing'); box.remove(); w.removeEventListener('afterprint', done); }; w.addEventListener('afterprint', done);
    setTimeout(function () { try { w.print(); } catch (e) {} setTimeout(function () { if (d.getElementById('novaRepPrint')) done(); }, 1500); }, 50);
  }
  function shareMore() {
    if (pg() !== 'reports') return;
    [['#novaExpensesSection', 'المصروفات', 'Expenses'], ['#novaPharmacySwaps', 'الاستلاف والتبديل', 'Pharmacy swaps']].forEach(function (s0) {
      var card = $(s0[0]); if (!card || $('.rep-share', card)) return; var title = T(s0[1], s0[2]), hostS = $('.nsa-toolbar', card) || card; if (!hostS.getClientRects().length && hostS !== card) return;
      var wp = d.createElement('div'); wp.className = 'rep-share'; var b = d.createElement('button'); b.type = 'button'; b.className = 'rep-share-btn'; b.title = T('مشاركة / تصدير', 'Share / export'); b.setAttribute('aria-label', T('مشاركة ', 'Share ') + title); b.setAttribute('aria-haspopup', 'true'); b.innerHTML = SHI;
      var m = d.createElement('div'); m.className = 'rep-share-pop'; m.hidden = true;
      [['PDF', 'pdf'], ['Excel', 'xls']].forEach(function (o) { var x = d.createElement('button'); x.type = 'button'; x.dataset.repShare = o[1]; x.textContent = o[0]; x.addEventListener('click', function () { m.hidden = true; shareExport(card, title, o[1]); }); m.appendChild(x); });
      function off(e) { if (!wp.contains(e.target)) { m.hidden = true; d.removeEventListener('pointerdown', off, true); } }
      b.addEventListener('click', function () { m.hidden = !m.hidden; if (!m.hidden) d.addEventListener('pointerdown', off, true); });
      wp.appendChild(b); wp.appendChild(m); hostS.appendChild(wp);
    });
  }
  var entryKey = '', entryAt = 0, userAt = 0;
  ['pointerdown', 'keydown'].forEach(function (ev0) { d.addEventListener(ev0, function (e) { if (e.isTrusted) userAt = Date.now(); }, true); });
  function noAutoFocus() {
    var key = pg() + '|' + (($('#novaPageView') || {}).dataset || {}).rsec; if (key !== entryKey) { entryKey = key; entryAt = Date.now(); }
    var ae = d.activeElement;
    if (ae && Date.now() - entryAt < 2600 && userAt <= entryAt && /^(novaFilter|nsaSupSearch)$/.test(ae.id)) { try { ae.blur(); } catch (e) { /* ok */ } }
  }
  /* the top bar says where we are: customers, invoices and every accounts section belong to «الحسابات» */
  function tabSync() {
    var p = pg(); if (p !== 'reports') return;
    var rt = $('.nova-nav .nova-tab[data-page=reports]'), st = $('.nova-nav .nova-tab[data-page=sale]'); if (!rt) return;
    if (!rt.classList.contains('active')) { rt.classList.add('active'); rt.setAttribute('aria-current', 'page'); }
    if (st && st.classList.contains('active')) { st.classList.remove('active'); st.removeAttribute('aria-current'); }
  }
  /* R149: the duplicate-number warning counts the customers the user can SEE; the hidden test ones are named in the same line */
  function dupNote() {
    /* R150: the warning counts what the list shows - whatever the reason a customer is not on screen (test switch off, merged), the number says N shown (+H hidden) and the explanation names tests when they are tests */
    var s = $('#novaDupBanner .nova-dup-s'); if (!s) return;
    var q = $('#novaFilter'); if (q && String(q.value || '').trim()) return;
    var ph = s.querySelector('bdi'), key = ph ? String(ph.textContent).replace(/[^0-9]/g, '').replace(/^0+/, '').replace(/^20/, '') : ''; if (!key) return;
    var all = ((w.NOVA_DEMO && w.NOVA_DEMO.customers) || []).filter(function (x) { return String(x && x.phone != null ? x.phone : '').replace(/[^0-9]/g, '').replace(/^0+/, '').replace(/^20/, '') === key; }), ids = {}; all.forEach(function (x) { ids[String(x.id == null ? '' : x.id)] = 1; });
    var bn = $('#novaDupBanner'); if (all.length < 2) { if (bn && bn.hasAttribute('data-nx-dh')) bn.removeAttribute('data-nx-dh'); return; }
    var vis = 0, hidT = 0, rows = $$('tr[data-cust-row]', $('#novaPageView')); rows.forEach(function (r) { var id = r.getAttribute('data-cust-row'); if (!ids[id]) return; var on = !r.hidden && r.style.display !== 'none' && !r.closest('[hidden]'); if (on) vis++; else if (r.hasAttribute('data-test')) hidT++; });
    /* R151 (Nova): when every customer that shares the number is out of sight the warning is about nobody on screen — it is not shown at all */
    if (bn) { if (rows.length && vis === 0) { if (!bn.hasAttribute('data-nx-dh')) bn.setAttribute('data-nx-dh', '1'); return; } if (bn.hasAttribute('data-nx-dh')) bn.removeAttribute('data-nx-dh'); }
    var hid = rows.length ? all.length - vis : 0, mk = s.querySelector('[data-nx-dn]'), want = hid > 0 ? (vis > 0 ? ' (+' + hid + ' ' + (hidT >= hid ? T('اختبار مخفي', 'test hidden') : T('مخفي', 'hidden')) + ')' : ' (' + T('كلهم ' + (hidT >= hid ? 'اختبار ' : '') + 'مخفي', 'all ' + (hidT >= hid ? 'test ' : '') + 'hidden') + ')') : '';
    if (!mk && !want) return;
    if (mk && mk.textContent === want && s.getAttribute('data-nx-dv') === String(vis)) return;
    if (mk && s.__nxO != null) { s.innerHTML = s.__nxO; mk = null; }
    if (!want) { s.removeAttribute('data-nx-dv'); return; }
    if (!/على\s+\d+\s+عملاء/.test(s.textContent)) return;
    s.__nxO = s.innerHTML; s.setAttribute('data-nx-dv', String(vis));
    var nodes = [], tw = d.createTreeWalker(s, NodeFilter.SHOW_TEXT), nd; while ((nd = tw.nextNode())) nodes.push(nd);
    nodes.forEach(function (n2) { if (/على\s+\d+\s+عملاء/.test(n2.nodeValue)) { if (vis > 0) n2.nodeValue = n2.nodeValue.replace(/على\s+\d+\s+عملاء/, 'على ' + vis + ' ' + T('عميل ظاهر', 'customer shown')); var sp = d.createElement('span'); sp.setAttribute('data-nx-dn', '1'); sp.textContent = want; n2.parentNode.insertBefore(sp, n2.nextSibling); } });
  }
  function pass() {
    pend = 0; w.__nxPassN = (w.__nxPassN || 0) + 1; w.__nxPassT = performance.now();
    try {
      addCss(); var p = pg();
      if (p === 'reports') { margin(); moneyBtns(); cmpDiff(); expTot0(); title(); shareMore(); shares(); empties(); hoursEmpty(); money(); income(); incPct(); expBars(); topEmpty(); emptyTbls(); closers(); }
      if (p === 'customers' || p === 'invoices') { heroes(); railNav(); tnoteTip(); notesCollapse(); }
      if (p === 'customers') { custMore(); dupNote(); }
      logIcon(); noAutoFocus(); tabSync(); notesCollapse(); companions();
      listFoot();
      if (p === 'invoices') empties();
      if (p === 'customers') fit();
      if (!w.__nxEndT) { /* R149: the closing pass (bar, rail fill, gap spread) is cosmetic — it runs in its own task AFTER the content frame is painted (two frames), never inside the click→frame window; a timer is the fallback when frames are throttled */
        var dn = 0, t1 = performance.now(), go = function () { if (dn) return; var nw = performance.now(); if (nw - (w.__nxIn || 0) < 350 && nw - t1 < 4000) { setTimeout(go, 160); return; } /* R154: the cosmetic closing pass never lands inside the next click's frames — it waits for a short pause in the input (at most 4 s) */ dn = 1; w.__nxEndT = 0; try { endBar(); } catch (e) { /* the bar is cosmetic */ } if (mo) mo.takeRecords(); };
        w.__nxEndT = 1; try { requestAnimationFrame(function () { requestAnimationFrame(function () { setTimeout(go, 0); }); }); } catch (e) { /* timer below */ } setTimeout(go, 450);
      }
      if (p === 'reports' || p === 'customers' || p === 'invoices') ledger();
      var q = queue; queue = []; q.forEach(function (n) { if (n.isConnected && n.nodeType === 1) { glyphs(n); wrapText(n); } });
      if (p === 'reports') avail();
      logSearch(); snapLog(); undoBtn(); focusBack();
    } catch (e) { if (w.__nx614dbg) console.log('NX614 ' + (e && e.stack)); }
    lastKey = pkey(); lastAt = Date.now(); try { lastSig = sigOf(); lastSigL = sigOf(1); } catch (e) { lastSig = ''; lastSigL = ''; }
    if (mo) mo.takeRecords(); /* our own style / class writes are not news */
  }
  var queue = [];
  try { ['pointerdown', 'keydown', 'wheel'].forEach(function (ev) { d.addEventListener(ev, function () { w.__nxIn = performance.now(); }, true); }); } catch (e) { /* no input guard */ }
  var lastSig = '', lastSigL = '', pendKey = '', pendGen = 0;
  function sigOf(lite) { var v = $('#novaPageView'); return v ? innerWidth + 'x' + innerHeight + ':' + v.getElementsByTagName('*').length + ':' + v.textContent.length + ':' + v.querySelectorAll('[hidden],[data-test],.active,[open]').length + ':' + (d.body.className.length) + (d.body.getAttribute('data-active-page') || '') + ':' + d.querySelectorAll('#nxActLog *,.nsa-dialog *,#novaCustDetail *,#novaPayDebt *').length + ':' + (lite ? '' : [].map.call(v.children, function (k) { return k.offsetHeight; }).join(',')) : ''; } /* R154: the mutation callback (inside the click) compares the light signature — no forced layout there; the timer compares the full one */
  function same() { pend = 0; if (sigOf() === lastSig) { queue.length = 0; return; } pass(); }
  function soon(recs) {
    if (recs) { try { moneyBtns(); } catch (e) { /* R151: the money-card button label is renamed in the same turn as the app re-draws it, never waiting for a layout pass */ } }
    if (recs) for (var i = 0; i < recs.length; i++) { var a = recs[i].addedNodes; for (var j = 0; j < a.length; j++) if (a[j].nodeType === 1 && a[j].closest && a[j].closest('#novaPageView,#nxActLog,.nsa-dialog,#novaCustDetail,#novaPayDebt') && queue.length < 200) queue.push(a[j]); }
    var k0 = pkey();
    if (pend) { if (pendKey === k0) return; if (pend !== 1) clearTimeout(pend); pendGen++; pend = 0; } /* R150: a pass already waiting for ANOTHER screen is dropped — the new screen's own wait starts at its click, so a stale wait can never fire inside the next click's frames */
    pendKey = k0;
    /* R150: unrelated periodic mutations (clock, 400 ms fitters) used to start a full pass every ~450 ms and one of them landed inside the next click's frame window (the 80–250 ms spikes); the same screen is re-measured only when its content / visibility signature really changed */
    if (pkey() === lastKey) { if (Date.now() - lastAt < 250) { pend = setTimeout(same, 250); return; } if (sigOf(1) === lastSigL) { queue.length = 0; return; } }
    /* R150: a NEW screen is finished after its first frame is painted (2 frames, then its own task; a timer is the fallback) — the click→picture time is the content render only */
    pend = 1; var dn = 0, gen = ++pendGen, go = function (y) { if (dn || gen !== pendGen) return; dn = 1; w.__passWhy = y; pass(); };
    try { requestAnimationFrame(function () { requestAnimationFrame(function () { requestAnimationFrame(function () { setTimeout(function () { go('raf'); }, 0); }); }); }); } catch (e) { /* timer below */ } setTimeout(function () { go('timer'); }, 450);
  }
  var lastKey = '', lastAt = 0;
  function pkey() { var v = $('#novaPageView'); return pg() + '/' + (v ? v.getAttribute('data-rsec') || '' : ''); }
  var mo = null;
  try { mo = new MutationObserver(soon); mo.observe(d.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'data-active-page', 'data-rsec', 'class'] }); } catch (e) { /* timer below */ }
  /* R150: the suppliers screen needs purchase-intel.js to tell test invoices apart; it was fetched on the FIRST visit and the section was drawn twice (the slowest first switch). Load it once, early and idle, so the first visit draws once */
  try { if (!w.NovaPurchaseIntel && !d.querySelector('script[src="/purchase-intel.js"]')) { var ldI = function () { if (w.NovaPurchaseIntel || d.querySelector('script[src="/purchase-intel.js"]')) return; var sc = d.createElement('script'); sc.src = '/purchase-intel.js'; sc.async = true; d.head.appendChild(sc); }; if (w.requestIdleCallback) w.requestIdleCallback(ldI, { timeout: 1500 }); else setTimeout(ldI, 800); } } catch (e) { /* the screen loads it itself */ }
  setInterval(function () { var p = pg(); if (p === 'reports' || p === 'customers' || p === 'invoices') undoBtn(); }, 700);
  /* R219 3: the accounts / customers / invoices pages on a PHONE (<=800px): one column inside the screen — the page scrolls up/down (never sideways), the title row wraps, the footer line flows under the content */
  cm('(max-width:800px)', function () {
    [RP, CP, IP].forEach(function (P) { c(P, 'overflow-x:hidden!important;overflow-y:auto!important;padding:10px 12px 150px!important;max-width:100vw!important;box-sizing:border-box'); });
    c('#nxAcctBar', 'flex-wrap:wrap!important;gap:6px 8px!important;max-width:100%');
    c('#nxAcctBar .nx-acct-title', 'font-size:24px!important');
    c('#nxAcctBar .nx-acct-title small', 'margin-inline-start:8px!important;padding-inline-start:8px!important;font-size:14px!important');
    c('#nxAcctBar .nx-ab-bk', 'order:5;flex:1 1 100%!important;white-space:normal!important;overflow:visible!important;text-overflow:clip!important');
    c('html body #novaPageView>#nxEnd', 'position:static!important;inset:auto!important;width:auto!important;height:auto!important;flex-wrap:wrap;margin:12px 0 0!important;padding:8px 12px!important;min-height:44px;max-width:100%;box-sizing:border-box');
    c('#nxMore', 'display:none!important');
    cx(RP + ' #novaExpensesSection .nsa-toolbar .nsa-filters', 'flex-wrap:wrap!important;flex:1 1 100%!important;width:100%!important;max-width:100%!important;gap:4px!important');
    cx(RP + ' #novaExpensesSection .nsa-toolbar .nsa-filter-btn', 'flex:1 1 auto!important;min-width:0!important;padding:0 10px!important;white-space:normal!important');
    cx('html body #novaPageView.nx-frame.nx-rep .rep-share', 'position:static!important;inset:auto!important;margin:6px 0 0!important');
    cx('html body #novaPageView.nx-frame .nx-cats', 'grid-template-columns:repeat(2,minmax(0,1fr))!important');
    c('.nsa-filters', 'flex-wrap:wrap!important;max-width:100%');
    c('.nx-hs', 'flex-wrap:wrap!important;height:auto!important;min-height:48px;gap:8px 12px!important;max-width:100%');
    c('.nx-hs .nova-search-wrap,.nx-hs .nx-hs-find', 'flex:1 1 100%!important;max-width:100%!important;min-width:0!important');
    c('.nx-hs>h1,.nx-hs>h2,.nx-hs>div>h1', 'min-width:0!important;white-space:normal!important');
    c('.nx-hs>div:first-child', 'min-width:0!important');
    /* a wide table is NEVER a sideways scroll on a phone: every row becomes a card (the head row is hidden — each card names its own cells) */
    c('#novaExpensesSection .nsa-table-wrap,#novaSupplierAccountsSection .nsa-table-wrap', 'overflow-x:hidden!important;max-width:100%');
    c('#novaExpensesSection .nsa-table-wrap table,#novaExpensesSection .nsa-table-wrap tbody,#novaSupplierAccountsSection .nsa-table-wrap table,#novaSupplierAccountsSection .nsa-table-wrap tbody', 'display:block!important;width:100%!important;min-width:0!important;max-width:100%!important');
    c('#novaExpensesSection .nsa-table-wrap thead,#novaSupplierAccountsSection .nsa-table-wrap thead', 'display:none!important');
    c('#novaExpensesSection .nsa-table-wrap tr,#novaSupplierAccountsSection .nsa-table-wrap tr', 'display:grid!important;grid-template-columns:minmax(88px,1fr) minmax(0,auto);gap:4px 10px;padding:10px 12px;border-bottom:1px solid #e2e6ec;width:100%!important;height:auto!important;min-height:0!important;grid-auto-rows:auto!important;box-sizing:border-box');
    c('#novaExpensesSection .nsa-table-wrap td,#novaSupplierAccountsSection .nsa-table-wrap td', 'display:block!important;width:auto!important;min-width:0!important;max-width:100%!important;height:auto!important;min-height:0!important;padding:0!important;border:0!important;white-space:normal!important;grid-column:1/-1');
    c('#novaExpensesSection .nsa-table-wrap td .nsa-1l,#novaSupplierAccountsSection .nsa-table-wrap td .nsa-1l', 'white-space:normal!important;overflow:visible!important;text-overflow:clip!important;max-width:100%');
    /* R220: the accounts undo bar wraps its sentence on a phone (it was cut with «…») */
    c('#nxUndoBtn', 'max-width:100%!important;height:auto!important;min-height:44px;padding-top:6px!important;padding-bottom:6px!important;flex-wrap:wrap');
    c('#nxUndoBtn .nx-u-t', 'white-space:normal!important;overflow:visible!important;text-overflow:clip!important;overflow-wrap:anywhere');
    c('#novaExpensesSection .nsa-table-wrap td:nth-child(1)', 'grid-column:1;grid-row:1');
    c('#novaExpensesSection .nsa-table-wrap td:nth-child(4)', 'grid-column:2;grid-row:1;text-align:end');
    c('#novaExpensesSection .nsa-table-wrap td:nth-child(2)', 'grid-column:1;grid-row:2');
    c('#novaExpensesSection .nsa-table-wrap td:nth-child(5)', 'grid-column:2;grid-row:2;text-align:end');
    c('#novaExpensesSection .nsa-table-wrap td:nth-child(3)', 'grid-column:1/-1;grid-row:3');
    c('#novaExpensesSection .nsa-table-wrap td:nth-child(6)', 'grid-column:1/-1;grid-row:4');
    c('#novaExpensesSection .nsa-table-wrap .nsa-actions,#novaSupplierAccountsSection .nsa-table-wrap .nsa-actions', 'flex-wrap:wrap!important;gap:6px!important;max-width:100%');
    c(AP.map(function (x) { return x + ' #nxScopeChip' + X50; }).join(','), 'bottom:66px!important;left:8px!important;right:8px!important;width:auto!important;max-width:calc(100vw - 16px)!important;flex-wrap:wrap!important;gap:4px 10px!important;justify-content:flex-start!important;box-sizing:border-box');
  });
  /* R218 3: an accounts undo (toast + Ctrl+Z) lives in ITS screen and inside the approval session it was made in — leaving the screen hides the toast, the end of the approval drops the undo list */
  function accCtx() { var ap = d.body.dataset.activePage || '', K = w.__nxK; return /^(customers|reports)$/.test(ap) && d.body.dataset.novaView !== 'shift' && !(K && K.blind && K.blind(ap)); }
  w.__nxAccCtx = accCtx;
  setInterval(function () { var U = w.novaAccUndo, K = w.__nxK; if (!U) return; if (!accCtx()) { if ($('#nxAccToast') && U.hide) U.hide(); if (U.count() && K && K.blind && K.blind('reports') && K.blind('customers')) U.clear(); } }, 500);
  w.addEventListener('resize', function () { soon(); });
  w.__nx614pass = pass; var v0 = $('#novaPageView'); if (v0) queue.push(v0); pass();
})();
