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
  function c(sel, body) { css.push(sel.split(',').map(function (x) { return x.indexOf('#a#a#a') < 0 ? x + U : x; }).join(',') + '{' + body + '}'); }
  var RP = 'html body[data-active-page=reports] #novaPageView.nx-frame', CP = 'html body[data-active-page=customers] #novaPageView.nx-frame', IP = 'html body[data-active-page=invoices] #novaPageView.nx-frame';
  /* 2. one centred column (the same on every accounts screen; at 1366 the column is the whole width so nothing changes there) */
  [RP, CP, IP].forEach(function (P) {
    c(P, 'padding-left:max(14px,calc((100vw - 280px - 1240px)/2))!important;padding-right:calc(280px + max(14px,calc((100vw - 280px - 1240px)/2)))!important');
    c(P.replace('html body', 'html:not([dir=rtl]) body'), 'padding-right:max(14px,calc((100vw - 280px - 1240px)/2))!important;padding-left:calc(280px + max(14px,calc((100vw - 280px - 1240px)/2)))!important');
  });
  /* 1. the title row of the accounts + quiet secondary actions */
  c('#nxAcctBar' + U, 'display:flex;align-items:center;gap:10px;flex-wrap:nowrap;margin:0 0 6px!important;padding:0!important;border:0!important;border-radius:0!important;background:transparent!important');
  c('#nxAcctBar .nx-acct-title' + U, 'margin:0;flex:none;font:800 28px/1.2 Cairo,sans-serif;color:var(--nx-text-main,#16202b)');
  c('#nxAcctBar .nx-acct-title small' + U, 'font:600 15px Cairo,sans-serif;color:#2f3b47;margin-inline-start:10px');
  c('#nxAcctBar .nx-ab-bk' + U, 'flex:1 1 auto;min-width:0;font-size:13px!important;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis');
  c('#nxAcctBar .btn' + U, 'flex:none;min-height:44px;padding:0 12px!important;font-size:13px!important;font-weight:600!important;background:transparent!important;border:1px solid transparent!important;color:#41505f!important;box-shadow:none!important');
  c('#nxAcctBar .btn:hover' + U, 'background:#eef1f5!important;border-color:#dde2e8!important');
  c(RP + ' .nx-acts>.nx-act' + U, 'background:transparent!important;border:1px solid transparent!important;color:#41505f!important;font-size:13px!important;font-weight:600!important;box-shadow:none!important;justify-content:flex-start!important');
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
  c('.nx-cc', 'grid-template-columns:auto auto!important;justify-content:start;align-items:center;gap:2px 14px!important;min-width:0');
  c('.nx-cc b', 'font-size:22px!important');
  c('.nx-cc i' + U, 'justify-self:start;align-self:center!important;text-align:start!important');
  c('.nx-cc i' + U + '::before', 'content:"' + T('قبلها ', 'before ') + '"');
  /* dead space: cards are as tall as their content, side by side where they fit */
  c(RPS('sales') + '>.nova-rep-bento' + U, 'display:grid!important;grid-template-columns:repeat(auto-fit,minmax(340px,1fr))!important;align-items:start!important;gap:12px');
  c(RP + ' .nova-rep-bento>#novaTopSellers' + U, 'grid-column:1/-1');
  c(RP + ' .nova-rep-bento>.nova-panel' + U, 'min-height:0!important;height:auto!important');
  c(RPS('money') + '>#novaRepMoney' + U, 'display:flex!important;flex-wrap:wrap;align-items:flex-start;gap:12px');
  c(RP + ' #novaRepMoney>.rep-mc' + U, 'flex:1 1 300px;min-height:0!important;height:auto!important;padding-block:14px');
  c(RP + ' #novaRepMoney>.rep-mc.nx-mc2' + U, 'flex:0 1 auto;max-width:100%');
  c(RP + ' #nxMoneyPay,' + RP + ' #nxMoneyDlv' + U, 'display:grid!important;grid-template-columns:max-content minmax(0,1fr);column-gap:28px;row-gap:6px;align-items:center');
  c(RP + ' .nx-mc2>small' + U, 'grid-column:1;grid-row:1;align-self:end');
  c(RP + ' #nxMoneyPay>small' + U, 'grid-row:1/2;align-self:end');
  c(RP + ' .nx-mc2>b' + U, 'grid-column:1;grid-row:2;align-self:start');
  c(RP + ' #nxMoneyPay>.nx-split-l:first-of-type' + U, 'grid-column:2;grid-row:1/3;margin:0');
  c(RP + ' #nxMoneyPay>.nx-split-c' + U, 'grid-column:1/-1;grid-row:3;justify-content:flex-start');
  c(RP + ' #nxMoneyDlv>span' + U, 'grid-column:2;grid-row:1/3');
  c(RP + ' .nx-mc2 .nx-split-l' + U, 'display:inline-flex!important;flex-wrap:wrap;gap:8px;width:auto!important;margin-inline-end:12px');
  css.push('@media (max-width:1500px){' + RP + ' .nx-mc2 .nx-split-l i' + U + '{padding-inline:10px!important}' + RP + ' .nx-mc2 .nx-split-l i b' + U + '{font-size:16px!important}' + RP + ' .nx-mc2 .nx-split-l' + U + '{gap:6px!important;margin-inline-end:0!important}' + RP + ' #nxMoneyPay,' + RP + ' #nxMoneyDlv' + U + '{column-gap:16px!important}}');
  c(RP + ' #nxExpTot' + U, 'display:block;width:fit-content!important;min-width:0!important;max-width:100%;padding:10px 14px');
  c(RP + ' #nxExpTot .nx-et-h' + U, 'display:flex!important;justify-content:flex-start!important;gap:6px 18px;flex-wrap:wrap');
  c('#npsStatusMsg:empty' + U, 'display:none');
  c(RP + ' #nxExpTot .nx-et-l' + U, 'display:flex!important;flex-wrap:wrap;gap:8px 28px;justify-content:flex-start!important');
  c(RP + ' #novaIncomeCard' + U, 'width:fit-content!important;min-width:min(100%,520px);max-width:min(100%,600px)!important');
  c(RP + ' #novaIncomeCard .ni-tbl-wrap' + U, 'width:auto');
  c(RP + ' #novaIncomeCard table' + U, 'width:100%!important;table-layout:auto');
  c(RP + ' #novaProfitSlow,' + RP + ' #novaPharmacySwaps,' + RP + ' #novaExpensesSection,' + RP + ' #novaSupplierAccountsSection' + U, 'height:auto!important;min-height:0!important');
  /* the lists: the white box is as tall as its rows (never taller), the rest of the page stays the page */
  c(CP + '>.nova-panel' + U, 'margin-top:0!important');
  c(IP + ' .nova-inv-panel' + U, 'margin-top:0!important');
  c(CP + '>.nova-panel.nx-fill' + U, 'height:auto!important;max-height:var(--nx-fill-max,calc(100dvh - 190px))!important');
  c(IP + ' .nova-inv-panel' + U, 'height:auto!important;min-height:0!important');
  /* 3. the same hero (title + search) on customers, invoices and suppliers */
  c('.nx-hs' + U, 'display:flex!important;align-items:center;flex-wrap:nowrap!important;gap:16px!important;height:48px;min-height:48px;margin:0 0 12px!important;padding:0!important;border:0!important;background:transparent!important');
  c('.nx-hs>h1,.nx-hs>h2,.nx-hs>div>h1' + U, 'margin:0!important;padding:0!important;flex:0 0 112px;text-align:start;font:800 24px/1.2 Cairo,sans-serif!important;color:var(--nx-text-main,#16202b)!important');
  c('.nx-hs>div:first-child' + U, 'flex:0 0 112px!important;min-width:0!important;padding:0!important;margin:0!important');
  c('.nx-hs .nova-search-wrap,.nx-hs .nx-hs-find' + U, 'position:relative;flex:1 1 auto!important;width:auto!important;max-width:none!important;min-width:0;height:48px!important');
  c('.nx-hs input:not([type=checkbox]):not([type=radio])' + U, 'width:100%!important;max-width:none!important;height:48px!important;min-height:48px!important;padding:0 16px 0 52px!important;box-sizing:border-box;border:1.6px solid #1f7aa0!important;border-radius:12px!important;background:#fff!important;color:#16202b;font:600 15px Cairo,sans-serif!important');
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
  addCss();

  /* ---------------------------------------------------------------- 1 / 3: title rows + clear buttons */
  function secName() { var a = $('#novaPageView .rep-secs .nx-item.active span'); return a ? a.textContent.trim() : ''; }
  function title() {
    var bar = $('#nxAcctBar'); if (!bar) return;
    var h = $('#nxAcctTitle', bar);
    if (!h) { h = d.createElement('h1'); h.id = 'nxAcctTitle'; h.className = 'nx-acct-title'; bar.insertBefore(h, bar.firstChild); }
    var nm = secName(), want = T('الحسابات', 'Accounts') + (nm ? '\u200f' + '<small>' + E(nm) + '</small>' : '');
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
    } else if (p === 'invoices') {
      var f = $(':scope>#novaInvoiceSearch', v); if (f) {
        f.classList.add('nx-hs');
        if (!$('h1', f)) { var h = d.createElement('h1'); h.textContent = T('الفواتير', 'Invoices'); f.insertBefore(h, f.firstChild); }
        var inp = $('#novaFilter', f); if (inp && !$('.nx-hs-find', f)) { var wrp = d.createElement('span'); wrp.className = 'nx-hs-find'; inp.parentNode.insertBefore(wrp, inp); wrp.appendChild(inp); }
        var hostF = $('.nx-hs-find', f); if (hostF) clr(inp, hostF);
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
      var rr = $('#novaRetReasons'); if (rr && /لا مرتجعات|No returns/i.test(rr.textContent) && wd[0]) actBtn(rr, wd[1], function () { wd[0].click(); }, 'ret');
      $$('#novaProfitSlow .nps-empty,#novaProfitSlow .nova-empty,#novaProfitSlow .nps-wrap>p').forEach(function (e, i) { if (wd[0]) actBtn(e.parentNode && e.parentNode !== e ? e : e, wd[1], function () { wd[0].click(); }, 'ps' + i); });
      var pl = $('#npsPharmList .nps-empty'); if (pl) actBtn(pl, T('سجّل أول استلاف', 'Record the first loan'), function () { var f = $('#novaPharmacySwaps .nps-grid input,#novaPharmacySwaps .nps-grid select'); if (f) { f.scrollIntoView({ block: 'center' }); f.focus(); } }, 'swap');
    }
    if (pg() === 'invoices') {
      var ip = $('#novaPageView .nova-inv-panel'), inp = $('#novaFilter');
      if (ip && inp && inp.value && /لا توجد فواتير مطابقة|No invoices match/i.test(ip.textContent) && !$('[data-nx-emp="inv"]', ip)) actBtn(ip, T('امسح البحث واعرض كل الفواتير', 'Clear the search and show all invoices'), function () { var cl = $('#novaPageView .nx-hs .nx-clr'); if (cl) cl.click(); else { inp.value = ''; inp.dispatchEvent(new Event('input', { bubbles: true })); } }, 'inv');
    }
  }

  /* ---------------------------------------------------------------- 7: the activity log: search */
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
    b.innerHTML = '<span aria-hidden="true">\u21b6</span><span class="nx-u-t">' + (n ? E(T('تراجع عن: ', 'Undo: ')) + E(t.slice(0, 60)) : E(T('مفيش حاجة للتراجع', 'Nothing to undo'))) + '</span>' + (n ? '<small dir="ltr">Ctrl+Z</small>' : '');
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

  /* ---------------------------------------------------------------- driver */
  var pend = 0;
  function pass() {
    pend = 0;
    try {
      addCss(); var p = pg();
      if (p === 'reports') { title(); shares(); empties(); }
      if (p === 'customers' || p === 'invoices') heroes();
      if (p === 'invoices') empties();
      if (p === 'customers') fit();
      var q = queue; queue = []; q.forEach(function (n) { if (n.isConnected && n.nodeType === 1) wrapText(n); });
      logSearch(); undoBtn(); focusBack();
    } catch (e) { /* the screen keeps working without these touches */ }
  }
  var queue = [];
  function soon(recs) {
    if (recs) for (var i = 0; i < recs.length; i++) { var a = recs[i].addedNodes; for (var j = 0; j < a.length; j++) if (a[j].nodeType === 1 && a[j].closest && a[j].closest('#novaPageView,#nxActLog,.nsa-dialog,#novaCustDetail,#novaPayDebt') && queue.length < 200) queue.push(a[j]); }
    if (pend) return; pend = setTimeout(pass, 40);
  }
  try { new MutationObserver(soon).observe(d.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['style', 'data-active-page', 'data-rsec', 'class'] }); } catch (e) { /* timer below */ }
  setInterval(function () { var p = pg(); if (p === 'reports' || p === 'customers' || p === 'invoices') undoBtn(); }, 700);
  w.__nx614pass = pass; var v0 = $('#novaPageView'); if (v0) queue.push(v0); pass();
})();
