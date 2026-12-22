/* SALE-BAR trial (LOCAL ONLY): the pay panel always works as "split" - cash / card / credit / wallet fields side by side, cash auto-fills the rest.
   It only clicks the existing «مختلط» button. Wallet-in-split: novaPay.plan already takes {alt}; this adds it from the extra field (no change to the plan rules). */
(function () {
  'use strict';
  if (window.__nx602) return; window.__nx602 = 1; // loaded early by app/600, again by the lazy loader
  var d = document, $ = function (i) { return d.getElementById(i); }, m = $('checkoutModal'), sp = $('splitDetailsBox'); if (!m || !sp) return;
  if (!d.documentElement.classList.contains('nx-sale-bar')) return; // old layout: leave the pay window untouched
  var w = d.createElement('input'), wl = d.createElement('label'), P = window.novaPay, o = P && P.plan;
  w.id = 'nxWalletAmt'; w.type = 'number'; w.min = '0'; w.step = '0.01'; w.placeholder = '0.00'; w.className = 'history-search-input'; w.setAttribute('aria-label', 'محفظة');
  wl.htmlFor = 'nxWalletAmt'; wl.textContent = 'محفظة'; wl.style.cssText = sp.querySelector('label').style.cssText; sp.appendChild(wl); sp.appendChild(w);
  function num(e) { var x = Number(e.value); return x > 0 ? x : 0; }
  function wbox(on) { var b = $('walletDetailsBox'); if (b) b.style.display = on ? 'block' : 'none'; }
  if (o) P.plan = function (T, t, h) {
    if (t && !t.alt && num(w) && 'card' in t && 'credit' in t && 'cash' in t) t = Object.assign({}, t, { alt: { method: $('inputWalletKind').value, amount: w.value, ref: $('inputWalletRef').value } });
    var tk = ''; if (t && t.alt && Number(t.alt.amount) > 0 && !String(t.alt.ref == null ? '' : t.alt.ref).trim()) { tk = 'nx-noref-' + Date.now(); t = Object.assign({}, t, { alt: Object.assign({}, t.alt, { ref: tk }) }); } // the transaction number is optional now (owner 2026-12-09): the core still wants one, so a stand-in goes in and comes out of the result
    var r = o.call(this, T, t, h); if (tk && r && r.tenders) r.tenders.forEach(function (x) { if (x.ref === tk) delete x.ref; }); return r;
  };
  function rest() { // cash = total - card - credit - wallet (core already did the first three; wallet is ours)
    var t = parseFloat(($('modalAmountDue').textContent || '').replace(/[^\d.]/g, '')), c = $('inputCashReceived'); if (!(t >= 0)) return;
    c.value = Math.max(0, Math.round((t - num($('inputCardAmount')) - num($('inputCreditAmount')) - num(w)) * 100) / 100).toFixed(2); c.dispatchEvent(new Event('input', { bubbles: true }));
  }
  ['inputCardAmount', 'inputCreditAmount'].forEach(function (i) { $(i).addEventListener('input', function () { if (num(w)) rest(); }); });
  w.addEventListener('input', function () { wbox(num(w) > 0); rest(); });
  $('inputWalletKind').addEventListener('change', function () { var r = $('inputCashReceived'); r.dispatchEvent(new Event('input', { bubbles: true })); });
  // PAY = four fixed rows living IN the right column (owner 2026-12-09): cash / card / credit / wallet, one amount each, a status line, one confirm button. No step, no window.
  // The rows are summed into the four existing fields of the (hidden) payment window when «تأكيد البيع» is pressed, so the pay rules are untouched. Cash = the rest, unless typed (more than the rest = change).
  var PKEY = 'nova-rx-active-pay-v1', saved0 = null; try { saved0 = JSON.parse(localStorage.getItem(PKEY) || 'null'); } catch (e) {} // owner red-team 2026-12-18: what was typed in the pay rows survives a page refresh (read before anything can clear it)
  var NAMES = { cash: 'نقدي', card: 'بطاقة', credit: 'آجل', wallet: 'محفظة' }, manual = false, want = 0, busy = 0, box = d.createElement('div'), H = d.documentElement, cb = $('btnCheckout'), gt = $('displayGrandTotal');
  box.id = 'nxPayAdd';
  box.innerHTML = '<div class="nx-pp-list">' +
    ['cash', 'card', 'credit', 'wallet'].map(function (k) { return '<div class="nx-pp-row" data-k="' + k + '"><label for="nxP_' + k + '">' + NAMES[k] + '</label><input id="nxP_' + k + '" type="text" inputmode="decimal" autocomplete="off" placeholder="0.00">' + (k === 'credit' ? '<button type="button" id="nxPayCust">اختر عميل</button>' : '') + '</div>'; }).join('') +
    '</div><div id="nxPayRem"></div><div class="nx-pp-wsub" id="nxPayWsub" hidden><div class="nx-wseg" role="group" aria-label="نوع المحفظة"><button type="button" data-w="wallet">محفظة كاش</button><button type="button" data-w="instapay">إنستاباي</button></div></div><div hidden id="nxPayHid"></div>';
  var ft = d.querySelector('#nxSaleBar .invoice-footer'); if (!ft || !cb) return; ft.appendChild(box);
  var wsub = $('nxPayWsub'), kind = $('inputWalletKind'), wref = $('inputWalletRef'); if (kind) $('nxPayHid').appendChild(kind); if (wref) $('nxPayHid').appendChild(wref); wsub.appendChild(box.querySelector('.nx-pp-row[data-k=wallet]'));
  // owner 12-12: cash wallet and InstaPay are two plain rows with their own amount (no toggle). They feed the one hidden wallet field + its type, so the pay rules stay as they were: one wallet per sale.
  ['wallet', 'instapay'].forEach(function (w) { var r = d.createElement('div'); r.className = 'nx-pp-row nx-pp-w'; r.dataset.k = 'wallet'; r.dataset.w = w; r.innerHTML = '<label for="nxW_' + w + '">' + (w === 'wallet' ? 'محفظة كاش' : 'إنستاباي') + '</label><input id="nxW_' + w + '" type="text" inputmode="decimal" autocomplete="off" placeholder="0.00">'; box.querySelector('.nx-pp-list').appendChild(r); });
  // owner 2026-12-18 (round 3): after the first item only cash is open; card / credit / wallet / InstaPay sit behind ONE button, opened in place (the confirm button doesn't move: the panel has a fixed height)
  var plist = box.querySelector('.nx-pp-list'), mr = d.createElement('div'); mr.className = 'nx-pp-row nx-pp-moreRow'; mr.innerHTML = '<button type="button" id="nxPayMore">طرق تانية</button>';
  plist.insertBefore(mr, plist.querySelector('.nx-pp-row[data-k=cash]').nextSibling);
  /* R23 item 5 (Nova 14th verdict): quick banknote buttons under the cash box; one press fills «المدفوع» with the note, the change shows in the reserved row, nothing moves (the row is always drawn) */
  var dn = d.createElement('div'); dn.className = 'nx-pp-row nx-pp-den'; dn.id = 'nxPayDen'; dn.setAttribute('role', 'group'); dn.setAttribute('aria-label', 'فئات سريعة');
  dn.innerHTML = [20, 50, 100, 200].map(function (v) { return '<button type="button" data-den="' + v + '" aria-label="مدفوع ' + v + ' جنيه" title="مدفوع ' + v + ' جنيه">' + v + '</button>'; }).join('') + '<button type="button" data-exact="1" aria-label="مدفوع بالظبط" title="مدفوع بالظبط (الإجمالي)">مضبوط</button>'; /* R27 item 1 */
  plist.insertBefore(dn, mr);
  dn.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('button[data-den],button[data-exact]'); if (!b || !(tot() > 0)) return; var c = $('nxP_cash'); c.value = b.hasAttribute('data-exact') ? need().toFixed(2) : b.getAttribute('data-den');
    exactNow = b.hasAttribute('data-exact'); exactVal = exactNow ? need() : 0; /* R29 item 3: «مضبوط» follows the invoice until a number is typed by hand */
    autoBusy = 1; c.dispatchEvent(new Event('input', { bubbles: true })); autoBusy = 0; var s = $('mainSearchInput'); if (s) s.focus();
  });
  /* R21 (Nova 12th verdict): card / credit / wallets live in ONE overlay under «طرق تانية» (the list keeps its height, nothing below it moves); «آجل» takes the remaining amount in one press */
  var pop = d.createElement('div'); pop.id = 'nxPayPop'; plist.appendChild(pop);
  ['card', 'credit'].forEach(function (k) { pop.appendChild(plist.querySelector('.nx-pp-row[data-k=' + k + ']')); }); [].forEach.call(plist.querySelectorAll('.nx-pp-w'), function (r) { pop.appendChild(r); });
  pop.insertAdjacentHTML('beforeend', '<div id="nxPopRem" role="status"></div>');
  function popOpen(o) { plist.classList.toggle('nx-pop', !!o); if (o && window.__nxFlyPlace) window.__nxFlyPlace(); if (o) { var c = $('nxP_card'); if (c) c.focus(); } else { var s = $('mainSearchInput'); if (s) s.focus(); } }
  $('nxPayMore').addEventListener('click', function () { popOpen(!plist.classList.contains('nx-pop')); });
  d.addEventListener('keydown', function (e) { if (!plist.classList.contains('nx-pop') || !(e.key === 'Escape' || (e.key === 'Enter' && pop.contains(e.target)))) return; e.preventDefault(); e.stopPropagation(); popOpen(false); }, true);
  d.addEventListener('pointerdown', function (e) { if (plist.classList.contains('nx-pop') && !(e.target.closest && e.target.closest('.nx-pp-list'))) plist.classList.remove('nx-pop'); }, true);
  d.addEventListener('focusin', function (e) { var t = e.target; if (t && t.id === 'nxP_credit' && !t.value && cust()) { var v = Math.round((tot() - n('card') - n('wallet') - (manual ? n('cash') : 0)) * 100) / 100; if (v > 0) { t.value = v.toFixed(2); fire(t); } } }); // one press on «آجل»: the rest moves from cash to credit (cash not typed = it empties by itself)
  function wsync(e) { var t = e.target, r = t.closest && t.closest('.nx-pp-w'); if (!r) return; var w = r.dataset.w, wi = $('nxP_wallet');
    if (t.value !== '') { $('nxW_' + (w === 'wallet' ? 'instapay' : 'wallet')).value = ''; picked = true; if (sv.kind !== w) { sv.kind = w; if (kind) { kind.value = w; kind.dispatchEvent(new Event('change', { bubbles: true })); } } }
    wi.value = t.value; fire(wi); }
  box.addEventListener('input', function (e) { var t = e.target; if (!t || t.inputMode !== 'decimal' || t.tagName !== 'INPUT') return; var v = String(t.value).replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); }).replace(/[٫،,]/g, '.'), m = /\d+(?:\.\d*)?|\.\d+/.exec(v), x = m ? m[0] : ''; if (m && /[^\d.\s]/.test(v)) x = x.replace(/\.$/, ''); if (x !== t.value) { t.value = x; try { t.setSelectionRange(x.length, x.length); } catch (er) {} } }, true); /* R22 item 7: «10» «10ج.م» «10 جنيه» «10%» all read as 10; letters and signs never break the amount */
  box.addEventListener('input', wsync); box.addEventListener('change', wsync); // the real fields move here (the wallet type select is only read by the core; the sub-rows set it): the core keeps reading them by id
  var picked = false, sv = { ref: '', kind: 'wallet' }; if (kind) kind.value = sv.kind; // the payment window clears type + ref when it opens: keep our copy. No wallet is pre-picked: the amount box shows only after a tap (owner 2026-12-09; cash wallets + InstaPay, no Fawry)
  if (wref) wref.addEventListener('input', function () { sv.ref = wref.value; }); if (kind) kind.addEventListener('change', function () { sv.kind = kind.value; });
  function tot() { return parseFloat((gt.textContent || '').replace(/[^0-9.]/g, '')) || 0; }
  function n(k) { var v = Number($('nxP_' + k).value); return v > 0 ? v : 0; }
  function others() { return n('card') + n('credit') + n('wallet'); }
  function need() { return Math.max(0, Math.round((tot() - others()) * 100) / 100); }
  function cust() { return !!window.novaAttachedCustomer; }
  function fire(e) { e.dispatchEvent(new Event('input', { bubbles: true })); }
  function setv(id, v) { var e = $(id); e.value = v > 0 ? v.toFixed(2) : ''; fire(e); }
  function rem() { var x = Math.round((tot() - others() - (manual ? n('cash') : 0)) * 100) / 100; return window.__nxDoor ? window.__nxDoor(x) : x; } /* R27 item 1: an empty cash box is NOT paid (it used to mean «all cash» and one press closed an unpaid sale); the quick «مضبوط» button fills the exact total */
  // owner 2026-12-18: ONE reason why the sale can't be confirmed (empty = valid = green). Shown inside the grey confirm button.
  function why() {
    var E = false; try { E = localStorage.getItem('nova-rx-language') === 'en'; } catch (e) {}
    var SR = window.novaShiftReady && window.novaShiftReady(); if (SR && !SR.ok) return E ? 'Open the shift with your first name' : 'افتح الوردية باسمك الأول'; // R32: no open shift with a real cashier name = no sale
    var L = window.novaCartLines && window.novaCartLines(); if (!(L && L.length)) return E ? 'Add an item first' : 'ضيف صنف الأول';
    var sb = $('displaySubtotal'), sub = sb ? parseFloat((sb.textContent || '').replace(/[^0-9.]/g, '')) || 0 : 0;
    if (sub > 0 && !(tot() > 0)) return E ? 'Discount is more than the total' : 'خصم أكبر من الإجمالي';
    if (window.novaDlvNeed && window.novaDlvNeed()) return E ? 'Type the delivery address' : 'اكتب عنوان التوصيل'; // R21: delivery needs an address
    var r = rem(); return r > 0 ? (E ? 'Remaining ' + r.toFixed(2) + ' EGP' : 'باقي ' + r.toFixed(2) + ' ج.م') : '';
  }
  // owner 2026-12-18 (round 2): an amount reads number first, then ج.م (left to right), isolated so the Arabic words around it can't flip it
  function whyText(wi, w) { var m = /^(.*?)(\d[\d.,]* (?:ج\.م|EGP))$/.exec(w); wi.textContent = ''; if (m) { wi.appendChild(d.createTextNode(m[1])); var b = d.createElement('bdi'); b.dir = 'ltr'; b.textContent = m[2]; wi.appendChild(b); } else wi.textContent = w; }
  function paintGo() { var w = why(), wi = cb.querySelector('.nx-why'), nm = cb.querySelector('.nx-go'), EN = false; try { EN = localStorage.getItem('nova-rx-language') === 'en'; } catch (e) {} if (!nm) { nm = d.createElement('b'); nm.className = 'nx-go'; cb.insertBefore(nm, cb.firstChild); } if (nm.textContent !== (EN ? 'Confirm sale' : 'تأكيد البيع')) nm.textContent = EN ? 'Confirm sale' : 'تأكيد البيع'; /* R22: the name is always there; the reason (if any) sits under it */ if (w) { if (!wi) { wi = d.createElement('i'); wi.className = 'nx-why'; cb.appendChild(wi); } if (wi.textContent !== w) whyText(wi, w); cb.setAttribute('data-why', w); } else cb.removeAttribute('data-why'); if (w && !cb.disabled) cb.setAttribute('aria-disabled', 'true'); else cb.removeAttribute('aria-disabled'); }
  window.__nxPaintGo = paintGo; d.addEventListener('input', function (e) { if (e.target && e.target.id === 'nxDlvAddr') paintGo(); }, true);
  var pingT = 0; // a press that can't go through answers at once: the reason inside the button flashes (nothing moves)
  function ping() { var t = Date.now(); if (t - pingT < 250) return; pingT = t; cb.classList.remove('nx-ping'); void cb.offsetWidth; cb.classList.add('nx-ping'); setTimeout(function () { cb.classList.remove('nx-ping'); }, 400); }
  cb.addEventListener('pointerdown', function () { if (cb.disabled || cb.getAttribute('aria-disabled') === 'true') ping(); }, true); // a native-disabled button fires no click, only pointerdown
  function push() { // rows -> the four fields of the payment window
    setv('inputCardAmount', n('card')); setv('inputCreditAmount', cust() ? n('credit') : 0); setv('nxWalletAmt', n('wallet'));
    var c = $('inputCashReceived'); c.value = (manual ? n('cash') : 0).toFixed(2); fire(c);
  }
  var exactNow = false, exactVal = 0, autoBusy = 0;
  function exactFollow() { /* R29 item 3: the last payment was «مضبوط» and nothing was typed after it: a changed total moves the cash to the new total (remaining stays 0.00, confirm stays enabled); a typed number is never touched */
    if (!exactNow || !manual || autoBusy) return; var c = $('nxP_cash'), nv = need(); if (!(nv > 0)) return;
    if (Math.abs(n('cash') - exactVal) > 0.004) { exactNow = false; return; } if (Math.abs(nv - exactVal) < 0.005) return;
    exactVal = nv; autoBusy = 1; c.value = nv.toFixed(2); fire(c); autoBusy = 0;
  }
  function render() {
    exactFollow(); var xb = dn.querySelector('[data-exact]'); if (xb && xb.classList.contains('nx-on') !== exactNow) { xb.classList.toggle('nx-on', exactNow); xb.setAttribute('aria-pressed', String(exactNow)); } /* R30 item 6: «مضبوط» shows it is on while the cash follows the total */
    var ce = $('nxP_cash'), has = cust(), r = rem(), re = $('nxPayRem'), rd = r, bh = re && re.getAttribute('data-nx-bail') ? re.innerHTML : null; /* R27 item 1: nothing typed = the whole total is still to pay, and confirm says so too */ 
    if (!manual) { ce.value = ''; var PE = false; try { PE = localStorage.getItem('nova-rx-language') === 'en'; } catch (e) {} ce.placeholder = tot() > 0 ? (PE ? 'Not paid yet' : 'لسه ما اتدفعش') : ''; /* R26 item 7: on an empty invoice (total 0) there is no payment message at all */ } // R25 item 4: an empty box says it is NOT paid yet (never the total); the row below then shows the whole total as «المتبقي» (confirm on an empty form = all cash, unchanged)
    $('nxP_credit').hidden = !has; $('nxPayCust').hidden = has; wsub.hidden = true;
    // owner 1920 test (12-12): next to «تأكيد البيع», in this order: total before discount, discount, total, paid, change (only what applies)
    var T = tot(), sb = $('displaySubtotal'), sub = sb ? parseFloat((sb.textContent || '').replace(/[^0-9.]/g, '')) || 0 : 0, ds = Math.max(0, Math.round((sub - T) * 100) / 100), pd = Math.round((others() + (manual ? n('cash') : 0)) * 100) / 100;
    function L(a, v, c) { return '<div class="nx-ps' + (c ? ' ' + c : '') + '"><span>' + a + '</span><b>' + v + ' ج.م</b></div>'; }
    // R20 (Nova 11th verdict): no «المدفوع» row (the cash field IS the paid amount); ONE row is always reserved: «المتبقي» (empty / paid exactly = quiet 0.00), «المتبقي» in red, or «الباقي للعميل» — nothing below it moves between the three states
    re.innerHTML = /* R21: the discount rows are gone from here (they pushed the confirm button down); the applied discount sits in the «خصم» button */
      (!(T > 0) ? L('المتبقي', '0.00', 'nx-ps-q') : rd === 0 ? L('الباقي للعميل', '0.00', 'nx-ps-c') : L(rd > 0 ? 'المتبقي' : 'الباقي للعميل', Math.abs(rd).toFixed(2), rd > 0 ? 'nx-ps-s' : 'nx-ps-c'));
    var mb = $('nxPayMore'), ms = [['card', 'بطاقة'], ['credit', 'آجل'], ['wallet', 'محفظة']].filter(function (x) { return n(x[0]) > 0; }).map(function (x) { return x[1] + ' ' + n(x[0]).toFixed(2); }).join(' · '), pr = $('nxPopRem');
    if (mb && mb.textContent !== (ms || 'طرق تانية')) mb.textContent = ms || 'طرق تانية'; if (pr) pr.textContent = !(T > 0) ? 'المتبقي 0.00 ج.م' : rd === 0 ? 'الباقي للعميل 0.00 ج.م' : rd > 0 ? 'المتبقي ' + rd.toFixed(2) + ' ج.م' : 'الباقي للعميل ' + Math.abs(rd).toFixed(2) + ' ج.م';
    re.className = 'nx-sum ' + (rd > 0 ? 'nx-short' : rd < 0 ? 'nx-change' : '');
    if (bh !== null) { re.innerHTML = bh; re.className = 'nx-short'; } /* R79: the refusal stays until the first new action (bailOff) even when the window redraws */
    paintGo();
  }
  function reset() { manual = false; exactNow = false; picked = false; plist.classList.remove('nx-pop'); if (window.__nxWp) window.__nxWp();
    ['cash', 'card', 'credit', 'wallet'].forEach(function (k) { $('nxP_' + k).value = ''; }); [].forEach.call(box.querySelectorAll('.nx-pp-w input'), function (x) { x.value = ''; }); if (wref) wref.value = ''; sv.ref = ''; render(); }
  box.addEventListener('input', function (e) {
    var row = e.target.closest && e.target.closest('.nx-pp-row'); if (!row) return; if (!autoBusy) exactNow = false; /* anything typed by hand ends «مضبوط» */
    manual = row.dataset.k === 'cash' ? e.target.value !== '' : manual; render();
  });
  // owner red-team 2026-12-18 (hat 2 #3): the typed amounts (cash / card / credit / wallets) and the discount reason are kept with the unfinished invoice; after a refresh they come back and a notice says the invoice was restored
  function savePay() { try { var L = window.novaCartLines && window.novaCartLines(); if (!(L && L.length)) { localStorage.removeItem(PKEY); return; } localStorage.setItem(PKEY, JSON.stringify({ cash: $('nxP_cash').value, card: $('nxP_card').value, credit: $('nxP_credit').value, wallet: $('nxW_wallet').value, instapay: $('nxW_instapay').value, total: tot().toFixed(2) })); } catch (e) {} }
  box.addEventListener('input', savePay);
  setTimeout(function () {
    var L = window.novaCartLines && window.novaCartLines(); if (!(L && L.length)) return;
    var sv0 = saved0, same = !!sv0 && sv0.total === tot().toFixed(2), back = false;
    if (same) {
      ['cash', 'card', 'credit'].forEach(function (k) { if (sv0[k] !== '' && sv0[k] != null && $('nxP_' + k).value === '') { $('nxP_' + k).value = sv0[k]; fire($('nxP_' + k)); back = true; } });
      ['wallet', 'instapay'].forEach(function (k) { if (sv0[k] && $('nxW_' + k) && $('nxW_' + k).value === '') { $('nxW_' + k).value = sv0[k]; fire($('nxW_' + k)); back = true; } });
      
    }
    var E = false; try { E = localStorage.getItem('nova-rx-language') === 'en'; } catch (e) {}
    var msg = E ? 'The unfinished invoice was restored after the refresh (' + L.length + ' item' + (L.length > 1 ? 's' : '') + ')' + (back ? ' with the amounts you typed — check them before confirming.' : ' — check the amount paid before confirming.')
      : 'الفاتورة اتسترجعت بعد تحديث الصفحة (' + (L.length === 1 ? 'صنف' : L.length === 2 ? 'صنفين' : L.length + (L.length <= 10 ? ' أصناف' : ' صنف')) + ')' + (back ? ' بالمبالغ اللي كتبتها — راجعها قبل التأكيد.' : ' — راجع المبلغ المدفوع قبل التأكيد.');
    var tc = $('toastContainer'); if (tc) { var tn = d.createElement('div'); tn.className = 'toast'; tn.setAttribute('role', 'status'); tn.setAttribute('aria-live', 'polite'); tn.innerHTML = '<span style="color:var(--accent-cyan-light)">●</span><span dir="auto"></span>'; tn.lastChild.textContent = msg; tc.replaceChildren(tn); }
  }, 700);
  box.addEventListener('change', function (e) { // card / credit / wallet can't exceed what is left
    var row = e.target.closest && e.target.closest('.nx-pp-row'), k = row && row.dataset.k; if (!k || k === 'cash') return;
    var room = Math.max(0, Math.round((tot() - others() + n(k)) * 100) / 100); if (n(k) > room) { e.target.value = room > 0 ? room.toFixed(2) : ''; render(); }
  });
  box.addEventListener('keydown', function (ev) {
    if (ev.key !== 'Enter' || !ev.target.matches || !ev.target.matches('input,select')) return; ev.preventDefault(); ev.stopPropagation();
    if (!busy && rem() <= 0 && tot() > 0) { confirmSale(); return; }
    var f = [].filter.call(box.querySelectorAll('input,select,button'), function (x) { return !x.hidden && !x.disabled && x.offsetParent; }), i = f.indexOf(ev.target); if (f[i + 1]) f[i + 1].focus();
  });
  wsub.addEventListener('keydown', function (ev) { if (ev.key === 'Enter' && !busy && rem() <= 0 && tot() > 0) { ev.preventDefault(); ev.stopPropagation(); confirmSale(); } }, true); // the ref field has its own Enter handling in the core
  function custMode() { // the customer is searched in the SAME search bar (the core's customer mode, F3), not in a second bar
    var i = $('mainSearchInput'); if (!i) return; i.focus(); i.dispatchEvent(new KeyboardEvent('keydown', { key: 'F3', code: 'F3', bubbles: true, cancelable: true })); i.focus(); try { i.select(); } catch (e) {}
  }
  // a new invoice starts on the customer field (owner 2026-12-09): the same bar as the medicine search; Enter on an empty field = straight to the items
  // the open waits a moment for the page to settle; if the cashier clicks or types in the meantime (or before the start-up open), they have
  // moved on and the box must not jump over what they are doing (seen: the start-up open landed after a trip to the shift page)
  var acts = 0; window.addEventListener('pointerdown', function () { acts++; }, true); window.addEventListener('keydown', function () { acts++; }, true);
  function newInv(start) {
    var at = start === true ? 0 : acts;
    setTimeout(function () {
      if (acts !== at) return;
      var L = window.novaCartLines && window.novaCartLines(), P = window.novaRailCustomerPicker, a = d.activeElement;
      if (!H.classList.contains('nx-sale-bar') || window.novaAttachedCustomer || (L && L.length) || !P || d.body.dataset.activePage !== 'sale') return;
      if (a && a !== d.body && a.id !== 'mainSearchInput' && a.tagName !== 'BUTTON') return; // typing somewhere else: leave it
      var si = $('mainSearchInput'); if (si) si.focus(); // owner 12-12: a new invoice opens on the medicine search, not the customer box
    }, 450);
  }
  window.addEventListener('nova:invoice-completed', newInv);
  // Enter on an EMPTY medicine search used to sell at once (core opens checkout, the hidden pay step confirms it) — a scanner's extra Enter closed the invoice (owner 2026-12-09). Now it only goes to the cash row; Enter there confirms.
  d.addEventListener('keydown', function (e) { var t = e.target, L = window.novaCartLines && window.novaCartLines(); if (e.key === 'Enter' && t && t.id === 'mainSearchInput' && !t.value.trim() && H.classList.contains('nx-sale-bar') && L && L.length) { e.preventDefault(); e.stopImmediatePropagation(); var c = $('nxP_cash'); if (c) { c.focus(); c.select(); } } }, true);
  // Enter no longer closes the receipt (owner 2026-12-09: «لو دوست انتر الفاتورة بتتقفل»): a stray Enter or a scanner's Enter must not drop it. Esc / F2 / the button still close it.
  d.addEventListener('keydown', function (e) { var m = $('receiptModal'); if (e.key === 'Enter' && H.classList.contains('nx-sale-bar') && m && m.classList.contains('active')) { e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  (function () { var nb = $('btnReceiptNewSale'); if (nb) nb.textContent = 'فاتورة جديدة (F2)'; })();
  d.addEventListener('click', function (e) { if (e.target.closest && e.target.closest('#btnNewSale,#btnClearInvoice')) newInv(); }, true);
  d.addEventListener('keydown', function (e) { if (e.key === 'F2' || e.key === 'F4') newInv(); }, true);
  setTimeout(function () { newInv(true); }, 1200);
  d.addEventListener('click', function (e) { if (H.classList.contains('nx-sale-bar') && e.target.closest && e.target.closest('#btnAddLoyalty')) { e.stopImmediatePropagation(); e.preventDefault(); custMode(); } }, true);
  var wseg = box.querySelector('.nx-wseg');
  function wpaint() { wsub.dataset.kind = sv.kind; wsub.classList.toggle('picked', picked); [].forEach.call(wseg.children, function (b) { b.setAttribute('aria-pressed', String(picked && b.dataset.w === sv.kind)); }); }
  window.__nxWp = wpaint;
  wseg.addEventListener('click', function (e) { var b = e.target.closest('button'); if (!b) return; if (picked && sv.kind === b.dataset.w) { picked = false; var wi = $('nxP_wallet'); wi.value = ''; wi.dispatchEvent(new Event('input', { bubbles: true })); wpaint(); return; } // tap the chosen one again = no wallet
    picked = true; sv.kind = b.dataset.w; if (kind) { kind.value = sv.kind; kind.dispatchEvent(new Event('change', { bubbles: true })); } wpaint(); $('nxP_wallet').focus(); });
  wpaint();
  wsub.addEventListener('click', function (e) { if (!e.target.closest('button,input')) $('nxP_wallet').focus(); }); // the whole wallet card is one tap target (owner 2026-12-09)
  $('nxPayCust').onclick = function () { // credit needs a customer: customer search in the main bar, then show the credit amount when one is attached
    custMode(); var k = 0, t = setInterval(function () {
      if (window.novaAttachedCustomer) { clearInterval(t); render(); $('nxP_credit').focus(); } else if (++k > 120) clearInterval(t);
    }, 500);
  };
  // confirm = open the normal payment window (hidden), write the rows into its fields, press its confirm; any refusal closes it and says so under the rows
  function fin() { busy = 0; want = 0; H.classList.remove('nx-hidepay'); }
  function dlg() { return [].some.call(d.querySelectorAll('[aria-modal="true"],dialog[open]'), function (x) { return !m.contains(x) && x.getClientRects().length; }); } // another step's window is open
  var bailAt = 0;
  function bail(t) { var x = $('btnCloseCheckout'); if (x) x.click(); fin(); var re = $('nxPayRem'); re.innerHTML = '<span>' + (t || 'راجع الدفع') + '</span>'; re.className = 'nx-short'; re.setAttribute('data-nx-bail', '1'); bailAt = Date.now(); }
  window.__nxBail = bail;
  function bailOff(e) { var re = $('nxPayRem'); if (!re || !re.getAttribute('data-nx-bail') || !e.isTrusted || Date.now() - bailAt < 300) return; re.removeAttribute('data-nx-bail'); render(); } /* R79 (Nova #2): the red refusal goes with the first new action */
  ['input', 'click', 'keydown'].forEach(function (ev) { d.addEventListener(ev, function (e) { if (ev === 'keydown' && /^(Shift|Control|Alt|Meta|Tab)$/.test(e.key)) return; setTimeout(function () { bailOff(e); }, 0); }, true); });
  function go() { // the window is open and set up: pay
    if (rem() > 0) return bail('المتبقي ' + rem().toFixed(2));
    busy = 1; H.classList.add('nx-hidepay'); if (kind) { kind.value = sv.kind; fire(kind); kind.dispatchEvent(new Event('change', { bubbles: true })); } if (wref) { wref.value = sv.ref; fire(wref); } push();
    var wt = 0, wi = setInterval(function () { // the window validates after its fields change: wait for its confirm to turn on
      var c = $('btnConfirmPayment'); if (c.disabled && ++wt < 30) return; clearInterval(wi); if (c.disabled) return bail(); c.click();
      // the sale is saving, or a step asks first (controlled-drug data, manager approval): stay hidden while it is open;
      // a step cancelled = the core gives the confirm back without saving: close the hidden window and say so under the rows
      var k = 0, t = setInterval(function () {
        if (!m.classList.contains('active')) { clearInterval(t); return fin(); }
        if (dlg()) { k = 0; return; }
        if (++k > 24 && !c.disabled) { clearInterval(t); bail('البيع ما اتمش'); } else if (k > 12000) { clearInterval(t); bail(); }
      }, 50);
    }, 30);
  }
  function confirmSale() {
    if (busy) return;
    if (why()) { ping(); if (tot() > 0 && rem() > 0) { var e = $('nxP_cash'); e.focus(); } return; } // owner 2026-12-18: the reason is in the button; no shake, nothing moves
    if (cb.disabled) return;
    want = 1; busy = 1; H.classList.add('nx-hidepay'); window.__nxGo = 1; cb.click(); window.__nxGo = 0;
    setTimeout(function () { if (want && !m.classList.contains('active')) fin(); }, 4000); // refused (gate, expired stock, role): the core says why
  }
  cb.addEventListener('click', function (e) { if (window.__nxGo || !H.classList.contains('nx-sale-bar')) return; e.stopImmediatePropagation(); e.preventDefault(); if (e.isTrusted) confirmSale(); else { var c = $('nxP_cash'); c.focus(); c.select(); } }, true); // a person's click = confirm; a script's click (hotkey) only goes to the cash row
  d.addEventListener('keydown', function (e) { // F9: first press = the cash row, press again from the rows = confirm
    if (e.key !== 'F9' || !H.classList.contains('nx-sale-bar')) return; e.preventDefault(); e.stopImmediatePropagation();
    if (d.activeElement && box.contains(d.activeElement)) confirmSale(); else { var c = $('nxP_cash'); c.focus(); c.select(); }
  }, true);
  function nxAct() {
    if (!m.classList.contains('active')) { m._nxs = 0; return; }
    if (m._nxs || !H.classList.contains('nx-sale-bar')) return; m._nxs = 1;
    var b = m.querySelector('.pay-method-btn[data-method="split"]'), c = $('inputCashReceived'), l = m.querySelector('label[for="inputCashReceived"]');
    if (b) b.click(); w.value = ''; wbox(false); if (l) l.textContent = 'نقدي'; [['inputCardAmount', 'بطاقة'], ['inputCreditAmount', 'آجل']].forEach(function (x) { var q = m.querySelector('label[for="' + x[0] + '"]'); if (q) q.textContent = x[1]; });
    H.classList.add('nx-hidepay'); want = 0; setTimeout(go, 0); // opened by confirm, or later by the core after its customer gate: either way the rows are what is paid
  }
  new MutationObserver(nxAct).observe(m, { attributes: true, attributeFilter: ['class'] });
  if (gt) new MutationObserver(function () { if (!(tot() > 0)) reset(); else render(); }).observe(gt, { childList: true, characterData: true, subtree: true });
  window.addEventListener('nova:invoice-completed', reset);
  // the customer field sits exactly on the medicine search box (owner 2026-12-09: the bar keeps its size, the buttons stay)
  function cplace() {
    var c = $('nxCustLine'), pk = c && c.querySelector('.ux-cpick'), inp = $('mainSearchInput'); if (!pk || pk.hidden || !inp) return;
    var bx = pk.querySelector('.ux-cpick-box'), ls = pk.querySelector('.ux-cpick-list'), a = inp.getBoundingClientRect(), o = pk.getBoundingClientRect(); if (!a.width) return;
    var z = pk.offsetWidth ? o.width / pk.offsetWidth : 1; if (!(z > 0.5 && z < 3)) z = 1; /* the 1920 layout is drawn with CSS zoom 1.25: rects are drawn px, the offsets below are layout px */
    var L = ((a.left - o.left) / z) + 'px', W = (a.width / z) + 'px';
    if (bx) { bx.style.left = L; bx.style.width = W; bx.style.top = ((a.top - o.top) / z) + 'px'; bx.style.height = (a.height / z) + 'px'; }
    if (ls) { /* R24 item 4: the customer list is fixed to the screen, starts under the LAST invoice line (never over an item name), takes the room that is left and scrolls inside */
      var re = (window.__nxRowsEnd ? window.__nxRowsEnd() : 0) || (window.__nxHeadEnd ? window.__nxHeadEnd() : 0) /* R27 item 3: empty invoice = under the header row */, top = a.bottom + 6, minH = 110 * z; if (re && re + 6 > top) top = re + 6; if (innerHeight - 12 - top < minH) top = Math.max(a.bottom + 6, re ? re + 6 : 0, innerHeight - 12 - minH);
      var lst = ls.style; lst.setProperty('position', 'fixed', 'important'); lst.setProperty('left', (a.left / z) + 'px', 'important'); lst.setProperty('width', W, 'important'); lst.setProperty('right', 'auto', 'important'); lst.setProperty('inset-inline', 'auto', 'important'); lst.setProperty('left', (a.left / z) + 'px', 'important'); lst.setProperty('top', (top / z) + 'px', 'important'); lst.setProperty('max-height', Math.max(60, (innerHeight - 12 - top) / z) + 'px', 'important'); lst.setProperty('overflow-y', 'auto', 'important');
    }
  }
  window.__nxCplace = cplace;
  // the attached customer: its own slim line under the search (owner 2026-12-09, after trying it inside the bar); the name's first letter goes in a round badge
  function cchip() { var n = d.querySelector('#nxCustLine .nx-rail-name[data-ncc=name]'); if (n) { var t = (n.textContent || '').replace(/^(د.|دs|dr.?)s*/i, '').trim(); n.parentNode.setAttribute('data-i', t.charAt(0)); } }
  window.addEventListener('resize', cplace);
  var cl = $('nxCustLine'); if (cl) new MutationObserver(function () { render(); cplace(); requestAnimationFrame(cchip); }).observe(cl, { childList: true, subtree: true, attributes: true, attributeFilter: ['class', 'hidden'] }); // a customer attached/removed anywhere: show or hide the credit row
  new MutationObserver(paintGo).observe(cb, { attributes: true, attributeFilter: ['disabled'] }); var itb = $('invoiceTableBody'); if (itb) new MutationObserver(paintGo).observe(itb, { childList: true });
  render(); nxAct();
  var cbT = $('btnCheckout'); if (cbT) cbT.title = 'تأكيد البيع (F9)';
  function ensureDlv() {
    var sw = $('novaDlvSwitch'); if (!sw || $('nxDlv')) return;
    var k = d.createElement('button'); k.id = 'nxDlv'; k.type = 'button'; k.innerHTML = sw.querySelector('svg').outerHTML + '<span>توصيل للعميل</span><i aria-hidden="true"></i>';
    k.onclick = function () { sw.click(); }; cb.parentNode.insertBefore(k, cb); k.classList.toggle('on', sw.classList.contains('on'));
    new MutationObserver(function () { k.classList.toggle('on', sw.classList.contains('on')); }).observe(sw, { attributes: true, attributeFilter: ['class'] });
  }
  setTimeout(ensureDlv, 0); setTimeout(ensureDlv, 800);
  // ONE light line under the total (owner 2026-12-09): items · units · profit (so a discount never goes below cost). Profit = what is paid (minus the VAT shown) - the FEFO lots' cost; if any line has no known cost the line says so instead of a misleading number.
  var tci = $('totalItemsCount'), gtl = d.querySelector('#nxSaleBar .totals-breakdown>.grand-total'), dv = $('displayVat');
  if (tci && gtl) {
    var ct = d.createElement('span'); ct.id = 'nxCnt'; gtl.appendChild(ct);
    var mny = function (e) { return e ? parseFloat((e.textContent || '').replace(/[^0-9.\-]/g, '')) || 0 : 0; };
    var cn = function () {
      var L = (window.novaCartLines && window.novaCartLines()) || [], S = window.novaStock, t = mny(gt), parts = [], x = (tci.textContent || '').trim(), cost = 0, unk = 0, skip = {}, u = 0;
      ct.className = ''; ct.title = '';
      if (!L.length) { ct.textContent = ''; return; }
      if (x) parts.push(x);
      L.forEach(function (l) { u += Number(l.qty) || 0; if (!S) { unk++; return; } var k = S.keyOf(l), q = S.boxQty(l), pk = S.hasLots(k) ? S.fefoPick(k, q, { skipBoxes: skip[k] || 0 }) : null; if (!pk || !pk.ok) { unk++; return; } skip[k] = (skip[k] || 0) + q; pk.picks.forEach(function (p) { cost += p.qty * (Number(p.cost) || 0); }); });
      if (u) parts.push(u === 2 ? 'وحدتان' : u + (u > 2 && u < 11 && u % 1 === 0 ? ' وحدات' : ' وحدة'));
      if (window.__nxBlind && !window.__nxBlind()) { /* R33: profit / cost is for the owner / manager only (a cashier never sees it) */ if (cost > 0 && unk) parts.push('مكسب: تكلفة ناقصة'); else if (cost > 0) { var rev = t - mny(dv), m = Math.round((rev - cost) * 100) / 100, pc = rev > 0 ? Math.round(m / rev * 100) : 0; parts.push((m <= 0 ? 'خسارة ' + (-m).toFixed(2) : 'مكسب ' + m.toFixed(2) + ' (' + pc + '%)') ); if (m <= 0) ct.className = 'nx-loss'; } }
      ct.textContent = parts.join(' · ');
    };
    cn(); [tci, gt].forEach(function (e) { if (e) new MutationObserver(cn).observe(e, { childList: true, characterData: true, subtree: true }); });
  }
  // discount: the field is always there (no «+ خصم» step); no chips, no % switch (owner 2026-12-09) - a plain number is EGP, «10%» typed is a percentage
  var du0 = $('uxDiscOne'), DP = (function () { try { return localStorage.getItem('nova-rx-language') === 'en' ? 'Discount' : 'خصم'; } catch (e) { return 'خصم'; } })(); if (du0) { du0.placeholder = DP; new MutationObserver(function () { if (du0.placeholder !== DP) du0.placeholder = DP; }).observe(du0, { attributes: true, attributeFilter: ['placeholder'] }); } // no example text in the field
  // «⋯ → الفواتير المعلقة»: the core sends desktop to the rail's held list, which this layout hides (the item did nothing):
  // open the held panel instead (2026-12-09, found when the new layout became the only one)
  var hbn = $('btnHeldInvoices'); if (hbn) hbn.addEventListener('click', function () {
    if (!H.classList.contains('nx-sale-bar') || !d.body.classList.contains('nova-rail')) return;
    d.body.classList.remove('nova-rail'); setTimeout(function () { d.body.classList.add('nova-rail'); });
  }, true);
  // Enter inside the quick-register dialog must only submit it, never reach the pay window's Enter (= confirm the sale)
  d.addEventListener('keydown', function (e) { if (e.key === 'Enter' && e.target.closest && e.target.closest('#novaQuickReg')) e.stopPropagation(); }, true);
})();
/* SALE NEW-ONLY English (appended to 602 so it runs with the panel) (2026-12-09): the new sale panel (app/600 + 602) writes Arabic words; with the app in English
   they are swapped here. Does nothing in Arabic (the pharmacy's language), so it costs nothing there. */
(function () {
  if (window.__nx605) return; window.__nx605 = 1;
  try { if (localStorage.getItem('nova-rx-language') !== 'en') return; } catch (e) { return; }
  var d = document, W = [ // longest first
    ['تأكيد البيع (F9)', 'Confirm sale (F9)'], ['فاتورة جديدة (F2)', 'New invoice (F2)'], ['مكسب: تكلفة ناقصة', 'Profit: cost missing'],
    ['طباعة الاستعمال', 'Print usage labels'], ['الباقي للعميل', 'Change due'], ['البيع ما اتمش', 'Sale not completed'],
    ['راجع الدفع', 'Check the payment'], ['توصيل للعميل', 'Home delivery'], ['اختر عميل', 'Choose customer'], ['محفظة كاش', 'Cash wallet'],
    ['إنستاباي', 'InstaPay'], ['نوع المحفظة', 'Wallet type'], ['نوع الخصم', 'Discount type'], ['إلغاء الخصم', 'Remove discount'],
    ['% نسبة', '% rate'], ['جنيه', 'EGP'], ['المتبقي', 'Remaining'], ['مكسب', 'Profit'], ['خسارة', 'Loss'], ['خصم', 'Discount'], ['محفظة', 'Wallet'], ['نقدي', 'Cash'],
    ['بطاقة', 'Card'], ['آجل', 'Credit'], ['طرق تانية', 'More ways'], ['وحدتان', '2 units'], ['وحدات', 'units'], ['وحدة', 'unit(s)'], ['ج.م', 'EGP']
  ], AR = /[؀-ۿ]/, SEL = '#nxSaleBar,#nxPayAdd,#btnCheckout,#btnSaleLabels,#uxDiscOne,#nxDiscBtn,#nxDlv,#nxWalletAmt,label[for="nxWalletAmt"],.nx-seg,.nx-wseg', ATT = ['placeholder', 'title', 'aria-label'];
  function tr(s) { // whole words only: a match touching another Arabic letter is part of a longer word, left alone
    if (!AR.test(s)) return s;
    for (var i = 0; i < W.length; i++) { var a = W[i][0], j = 0, k;
      while ((k = s.indexOf(a, j)) >= 0) { if (!AR.test(s.charAt(k - 1)) && !AR.test(s.charAt(k + a.length))) { s = s.slice(0, k) + W[i][1] + s.slice(k + a.length); j = k + W[i][1].length; } else j = k + a.length; } }
    return s;
  }
  function inScope(e) { return e && e.closest && e.closest(SEL); }
  function fix(n) {
    if (n.nodeType === 3) { if (inScope(n.parentElement)) { var t = tr(n.nodeValue); if (t !== n.nodeValue) n.nodeValue = t; } return; }
    if (n.nodeType !== 1) return;
    var els = [n].concat([].slice.call(n.querySelectorAll('*')));
    els.forEach(function (e) {
      if (!inScope(e)) return;
      ATT.forEach(function (a) { var v = e.getAttribute(a); if (v && AR.test(v)) { var t = tr(v); if (t !== v) e.setAttribute(a, t); } });
      [].forEach.call(e.childNodes, function (c) { if (c.nodeType === 3 && AR.test(c.nodeValue)) { var t = tr(c.nodeValue); if (t !== c.nodeValue) c.nodeValue = t; } });
    });
  }
  fix(d.body);
  new MutationObserver(function (ms) {
    ms.forEach(function (m) {
      if (m.type === 'characterData') return fix(m.target);
      if (m.type === 'attributes') return fix(m.target);
      [].forEach.call(m.addedNodes, fix); if (m.target.nodeType === 1 && inScope(m.target)) fix(m.target);
    });
  }).observe(d.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATT });
})();

/* SALE-FIX-1211 (owner 2026-12-11 «صلح كل البيع»), kept here (lazy) because the startup size ratchet is full:
   1) a cleared invoice hides #discountRow but keeps the old amount text, so 600's discount line («خصم 10%») stayed on an empty invoice;
   2) closing the stickers panel puts the cursor back in the sale search even when a late focus (menu, opener) lands after the core's own focus. */
(function () {
  var $ = function (id) { return document.getElementById(id); }, wide = function () { return document.documentElement.classList.contains('nx-sale-bar'); };
  var tb = $('invoiceTableBody'), row = $('discountRow'), lp = $('novaLabelsPanel'), was = !!(lp && lp.classList.contains('open'));
  if (lp) new MutationObserver(function () {
    var open = lp.classList.contains('open'); if (open === was) return; was = open;
    if (open || !wide() || (document.body.dataset.activePage || 'sale') !== 'sale') return;
    var back = function () {
      var a = document.activeElement, s = $('mainSearchInput');
      if (!s || lp.classList.contains('open') || document.querySelector('.nova-dlg-ov,.modal-overlay.active')) return;
      if (!a || a === document.body || lp.contains(a) || a.id === 'btnSaleLabels' || a.id === 'btnSaleMore' || (a.closest && a.closest('[role=menu],#novaMoreSheet'))) s.focus();
    };
    [0, 120, 400].forEach(function (t) { setTimeout(back, t); });
  }).observe(lp, { attributes: true, attributeFilter: ['class'] });
})();
