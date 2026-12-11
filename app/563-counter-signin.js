/* PHASE1-SIGNIN (11 Dec 2026): the counter's sign-in to the server, inside the "server link" card in Settings.
   The pharmacist types the staff name and password once; with "remember this device" ticked, the counter renews its own
   session for 30 days (the refresh token rotates on every use) so sales, stock and backups keep reaching the server after the
   browser is closed and opened again. Nothing typed here is stored except the staff name. Lazy: loaded after the sale screen. */
(function (root) {
  'use strict';
  var doc = root.document;
  var EN = {
    'دخول الصيدلي': 'Pharmacist sign-in',
    'سجّل دخول الصيدلي عشان البيع والمخزون يوصلوا للسيرفر.': 'Sign in so sales and stock reach the server.',
    'اسم المستخدم': 'Username',
    'كلمة المرور': 'Password',
    'افتكر الجهاز ده 30 يوم': 'Remember this device for 30 days',
    'دخول': 'Sign in',
    'جاري الدخول…': 'Signing in…',
    'متسجل باسم': 'Signed in as',
    'الجهاز ده متفتكر': 'this device is remembered',
    'للجلسة دي بس': 'this session only',
    'تسجيل خروج': 'Sign out',
    'اكتب اسم المستخدم وكلمة المرور.': 'Type the username and password.',
    'الاسم أو كلمة المرور غلط.': 'Wrong username or password.',
    'الحساب اتقفل مؤقتًا من كتر المحاولات. جرّب بعد شوية.': 'Locked for a while after too many tries. Try again later.',
    'مفيش نت دلوقتي. البيع شغال عادي، وجرّب الدخول بعدين.': 'No internet now. Selling still works; sign in later.',
    'الدخول مش متاح على السيرفر ده.': 'Sign-in is not available on this server.',
    'الدخول ما نجحش. جرّب تاني.': 'Sign-in failed. Try again.',
    'أو مفتاح دخول يدوي (للدعم الفني):': 'Or a manual access key (support):'
  };
  function T(ar) { return (doc.documentElement.lang === 'en' && EN[ar]) || ar; }
  function esc(x) { return String(x == null ? '' : x).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function user() { try { return localStorage.getItem('novaBackend.user') || ''; } catch (e) { return ''; } }
  function why(code) {
    if (code === 'AUTH_INVALID_CREDENTIALS' || code === 'AUTH_BAD_REQUEST') return T('الاسم أو كلمة المرور غلط.');
    if (code === 'AUTH_LOCKED') return T('الحساب اتقفل مؤقتًا من كتر المحاولات. جرّب بعد شوية.');
    if (code === 'network') return T('مفيش نت دلوقتي. البيع شغال عادي، وجرّب الدخول بعدين.');
    if (code === 'AUTH_DISABLED') return T('الدخول مش متاح على السيرفر ده.');
    return T('الدخول ما نجحش. جرّب تاني.');
  }

  var CSS = '.nova-signin{border-top:1px solid #303841;margin-top:12px;padding-top:10px}.nova-signin h4{margin:0 0 6px;font-size:15px}'
    + '.nova-signin-form{display:flex;flex-wrap:wrap;gap:8px;align-items:flex-end}.nova-signin-form label{display:flex;flex-direction:column;gap:4px;font-size:13px;color:#c9d2db}'
    + '.nova-signin-form .nova-field{width:200px}.nova-signin-form .nova-signin-trust{flex-direction:row;align-items:center;gap:6px;min-height:44px}'
    + '#novaSignInMsg[data-kind=error]{color:#ff9b9b}.nova-signin-manual{font-size:12px;color:#8a96a3;margin:8px 0 0}';
  function style() { if (doc.getElementById('novaSignInCss')) return; var s = doc.createElement('style'); s.id = 'novaSignInCss'; s.textContent = CSS; doc.head.appendChild(s); }

  function decorate(el) {
    var f = root.novaBackendFlag;
    style();
    if (!el || !f || !f.config) return;
    var c = f.config();
    var prev = el.querySelector('#novaCounterSignIn'); if (prev) prev.remove();
    if (!c.enabled) return;
    var box = doc.createElement('div');
    box.id = 'novaCounterSignIn';
    box.className = 'nova-signin';
    var u = user(), signed = c.hasToken || f.remembered();
    if (signed) {
      box.innerHTML = '<h4>' + T('دخول الصيدلي') + '</h4><p id="novaSignInState" data-state="in">' + T('متسجل باسم') + ' <bdi dir="ltr">' + esc(u || '—') + '</bdi> · '
        + (f.remembered() ? T('الجهاز ده متفتكر') : T('للجلسة دي بس')) + '</p>'
        + '<div class="nova-vat-row"><button type="button" class="nova-page-btn" id="novaSignOut" style="min-height:44px">' + T('تسجيل خروج') + '</button></div>';
    } else {
      box.innerHTML = '<h4>' + T('دخول الصيدلي') + '</h4><p id="novaSignInState" data-state="out">' + T('سجّل دخول الصيدلي عشان البيع والمخزون يوصلوا للسيرفر.') + '</p>'
        + '<form id="novaSignInForm" class="nova-signin-form" autocomplete="on" novalidate>'
        + '<label>' + T('اسم المستخدم') + '<input class="nova-field" name="username" autocomplete="username" dir="ltr" spellcheck="false" maxlength="64" value="' + esc(u) + '"></label>'
        + '<label>' + T('كلمة المرور') + '<input class="nova-field" name="password" type="password" autocomplete="current-password" dir="ltr" maxlength="256"></label>'
        + '<label class="nova-signin-trust"><input type="checkbox" name="trust" checked> ' + T('افتكر الجهاز ده 30 يوم') + '</label>'
        + '<button type="submit" class="nova-page-btn" id="novaSignInBtn" style="min-height:44px">' + T('دخول') + '</button></form>'
        + '<p id="novaSignInMsg" role="status" aria-live="polite"></p>';
    }
    var anchor = el.querySelector('#novaBackendTokenState');
    if (anchor) {
      el.insertBefore(box, anchor);
      if (!signed) { var hint = doc.createElement('p'); hint.className = 'nova-signin-manual'; hint.textContent = T('أو مفتاح دخول يدوي (للدعم الفني):'); box.appendChild(hint); }
    } else el.appendChild(box);

    var out = box.querySelector('#novaSignOut');
    if (out) out.onclick = function () { out.disabled = true; f.signOut().then(function () { f.mount(el); }); };
    var form = box.querySelector('#novaSignInForm');
    if (form) form.onsubmit = function (ev) {
      ev.preventDefault();
      var msg = box.querySelector('#novaSignInMsg'), btn = box.querySelector('#novaSignInBtn');
      var un = String(form.username.value || '').trim(), pw = String(form.password.value || '');
      if (!un || !pw) { msg.textContent = T('اكتب اسم المستخدم وكلمة المرور.'); msg.dataset.kind = 'error'; return; }
      btn.disabled = true; btn.textContent = T('جاري الدخول…'); msg.textContent = '';
      f.signIn(un, pw, !!form.trust.checked).then(function (r) {
        form.password.value = '';
        if (r && r.ok) {
          f.mount(el);
          try { if (root.novaSync && root.novaSync.syncNow) root.novaSync.syncNow(); } catch (e) {}
          return;
        }
        btn.disabled = false; btn.textContent = T('دخول');
        msg.textContent = why(r && r.code); msg.dataset.kind = 'error';
      });
    };
  }

  root.novaCounterSignIn = { decorate: decorate };
  var card = doc.getElementById('novaBackendCard');
  if (card && card.firstChild) decorate(card);
  /* redraw in the other language when the page language changes */
  try {
    new MutationObserver(function () { var k = doc.getElementById('novaBackendCard'); if (k && k.querySelector('#novaCounterSignIn') && root.novaBackendFlag) root.novaBackendFlag.mount(k); })
      .observe(doc.documentElement, { attributes: true, attributeFilter: ['lang'] });
  } catch (e) {}
})(window);
