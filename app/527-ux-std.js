/* UX-STD (owner «كلهم», 30 Nov 2026): calmer sale screen. The stickers button (a frozen feature) moves from the sale toolbar
   into «المزيد» — same button, same click handler, one less thing for the eye while selling. */
(function () {
  function move() {
    var b = document.getElementById('btnSaleLabels'), menu = document.getElementById('novaSaleMoreMenu');
    if (!b || !menu || menu.contains(b)) return;
    b.className = 'nova-more-item nova-more-labels'; b.removeAttribute('title');
    b.textContent = b.getAttribute('aria-label') || 'طباعة استيكرات الأدوية';
    menu.insertBefore(b, menu.firstChild);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', move); else move();
})();

/* UX-STD touch mode: touch screens (or «كبير للمس» in settings) get 44px controls everywhere (Apple 44pt / Material 48dp).
   nova-rx-touch: 'auto' (default: on for touch screens) | 'on' | 'off'. */
(function () {
  var KEY = 'nova-rx-touch';
  function pref() { try { return localStorage.getItem(KEY) || 'auto'; } catch (e) { return 'auto'; } }
  function coarse() { try { return matchMedia('(pointer:coarse)').matches; } catch (e) { return false; } }
  function apply() { var p = pref(); document.documentElement.classList.toggle('nova-touch', p === 'on' || (p === 'auto' && coarse())); }
  apply();
  try { matchMedia('(pointer:coarse)').addEventListener('change', apply); } catch (e) {}
  window.novaTouchCard = function () {
    var ar = (document.documentElement.lang || 'ar') !== 'en', t = function (a, e) { return ar ? a : e; }, p = pref();
    var opts = [['auto', t('تلقائي', 'Auto')], ['off', t('عادي', 'Normal')], ['on', t('كبير للمس', 'Large for touch')]];
    return '<div class="nova-setting-card" id="novaTouchCard"><h3>' + t('حجم الأزرار', 'Button size') + '</h3><p>' + t('تلقائي: كبير على شاشات اللمس وعادي مع الماوس', 'Auto: large on touch screens, normal with a mouse') + '</p><div class="nova-lang-switch" role="group" aria-label="' + t('حجم الأزرار', 'Button size') + '">' +
      opts.map(function (o) { var on = p === o[0]; return '<button type="button" class="nova-theme-btn' + (on ? ' active' : '') + '" data-nova-touch-btn="' + o[0] + '" aria-pressed="' + on + '">' + o[1] + '</button>'; }).join('') + '</div></div>';
  };
  document.addEventListener('click', function (e) {
    var b = e.target && e.target.closest && e.target.closest('[data-nova-touch-btn]'); if (!b) return;
    try { localStorage.setItem(KEY, b.getAttribute('data-nova-touch-btn')); } catch (_) {}
    apply();
    var g = b.parentNode; [].forEach.call(g.querySelectorAll('[data-nova-touch-btn]'), function (x) { var on = x === b; x.classList.toggle('active', on); x.setAttribute('aria-pressed', String(on)); });
  });
})();
