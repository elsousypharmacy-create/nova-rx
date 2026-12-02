# مراجعة التشغيل والنشر (فيرنر فوجلز) — فحص شامل على الكوميت `2dfcc3a`

القسم: التشغيل والنشر (فيرنر فوجلز)
الحكم: **مرفوض للنشر قبل إصلاح ثغرات الأوفلاين والأرشيف (ملاحظة Critical + 3 High)** — البرنامج شغال محليًا لما الكاش يتملى بعد زيارة تانية، لكنه بيقع في سيناريو «أول فتح وقطع نت الساعة 10 بالليل» وفي حالات حدّية مع `localStorage` والاسترجاع.
السرعة:
- `size-ratchet.mjs`: `index.html = 69,207 B` (+1.73%)، إجمالي JS/CSS = `1,313,077 B` (+3.13% — داخل حد +5%).
- `lcp-check.mjs` (390×844، Fast 3G، CPU ×4): `LCP = 2060 ms` (PASS < 2500 ms، لكنه بيقيس `div.ns-mark` على شاشة التحميل)، بينما `DCL = 8753 ms` و`Load = 8967 ms` (أساس الميزانية: `7159 / 7172 ms`).
- تحميل بدون تقييد شبكة (390×844، CPU ×4 على `127.0.0.1:4173`): فتح أول `3203 ms` (`Load 2495 ms`)، فتح تاني من الكاش `2822 ms` (`Load 2213 ms`).
CI / فحوص محلية اتعملت:
- `artifact-rcv42.check.mjs`: **PASS** | `split-index.mjs --check`: **PASS** (83 ملف) | `size-ratchet.mjs`: **PASS** | `lcp-check.mjs`: **PASS** | `preview_auto_deploy.py`: **PASS** (`SHA256 88bcd20...`).
- `offline-outbox.check.mjs`: **10/10 PASS** | `emergency-core.check.mjs`: **PASS** | `preview-emergency-routes.check.mjs`: **PASS** | `tests/ux/full-backup.mjs`: **PASS**.
- `tests/ux/offline-indicator.mjs`: **FAIL** (`page.reload: net::ERR_FAILED` في سطر 31) | `tests/emergency-sales-browser.mjs`: **FAIL** (سطر 75) | `tests/unit/emergency-worker.check.mjs`: **FAIL** (`ENOENT` + يشير لملف `nova-rx-preview.pur-04.js` غير موجود).
طريقة الرجوع (Rollback):
- **المعاينة (`nova-rx-preview`):** `.github/scripts/deploy_worker.sh` بياخد نسخة احتياطية كاملة من Worker اللايف وإعداداته قبل الرفع، ولو فشل التحقق أو الـ smoke test بيرجعها أوتوماتيك في ~1–2 دقيقة (أو يدويًا من Cloudflare Workers > Deployments؛ لاحظ فقط أن UUID اليدوي في سطر 113 قديم). محليًا: `worker/live/` فيه بالظبط 10 ملفات (`rcv33`..`rcv42`).
- **الإنتاج (`nova-rx-api` / D1):** `.github/workflows/deploy-backend-production.yml` موقوف على `workflow_dispatch` بموافقة المالك (`DEPLOY nova-rx-api production`)، بياخد نسخة D1 مشفرة + Time Travel bookmark قبل أي ترحيل، وبيرجع تلقائي عند فشل الـ smoke. الواجهة الإنتاجية المستقلة لسه مش مربوطة (حسب `docs/product/GO-LIVE.md`).
محتاج موافقة المالك على: رفع الـ 41 كوميت المحلية (`git push origin main` لأن `origin/main` واقف عند `8ed7544`) والنشر على المعاينة أو الإنتاج.

---

## أهم 7 مخاطر/عيوب تشغيل (مرتبة بالدرجة)

### 1. [Critical] Service Worker (`sw.js`) يضيّع الأوفلاين بعد أول فتح، وبعد أي تحديث، ومع زرار التحديث
- **الملف:** `sw.js:3`، `index.html:533,546-549`، `emergency-sales.html`، `purchases.html`.
- **السيناريو والدليل العملي:**
  1. في `sw.js:3`، حدث `install` بيعمل precache لـ `manifest.webmanifest`, `manifest-whatsapp.webmanifest`, `icon.svg`, `fonts/cairo.woff`, و`NOVA_APP_ASSETS` (`app-*.js/css`) فقط — **بدون `'/'` وبدون `/emergency-sales.html` وبدون `/purchases.html` وبدون سكربتات الجذر** (`/auth-local.js`, `/auth-permissions.js`, `/auth-ui.js`, `/credit-ledger.js`, `/staff-gate.js`). في Chrome على `127.0.0.1:4173`: بعد أول زيارة وتفعيل الـ SW (`activated`, 94 ملف في الكاش)، فحص الكاش أظهر `has "/"=false` و`emergency=NONE` و`purchase=NONE`، وإعادة التحميل أوفلاين وقعت فورًا بـ `net::ERR_FAILED` (ونفس العطل ظهر في `tests/ux/offline-indicator.mjs:31`).
  2. لو الصيدلي ضغط زرار التحديث `#btnRefreshApp` (`index.html:546-549`) والنت قاطع، الرابط بيتحول إلى `/?refresh=<timestamp>`، و`sw.js:3` بينفّذ `caches.match(e.request)` من غير `{ignoreSearch: true}` فبيفشل بـ `net::ERR_FAILED` حتى لو `/` كانت متكيشة.
  3. في `activate` (`sw.js:3`): أي تغيير في `CACHE` بيمسح كل الكاش القديم فورًا مع `skipWaiting()` و`clients.claim()`، فيمسح `/` وصفحات الطوارئ/الطلبيات وسكربتات الصلاحيات من جهاز الصيدلية في نص الوردية لحد ما تتزار أونلاين من جديد.
  4. لو اتفتحت صفحة `/` مرتين أونلاين الأول، البيع أوفلاين على `/` نفسه اشتغل صح في الاختبار (سجّل الفاتورة في `nova-rx-sales-v1` + `nova.outbox` + `nova.stock.ledger` ونجت بعد reload أوفلاين)، لكن فتح `/emergency-sales.html` أو `/purchases.html` أوفلاين لأول مرة بيفشل (`net::ERR_FAILED`).
- **الحل:** ضمّ `'/'`, `'/emergency-sales.html'`, `'/emergency-sales'`, `'/emergency-core.js'`, `'/purchases.html'`, `'/purchases'`, `'/purchases.css'`, `'/purchases-history.js'`, `'/purchases-history.css'`, `'/ux-tokens.css'`, `'/ux-standalone.css'`, `'/nova-icons.css'`, `'/nova-icons.js'`, وسكربتات الجذر لقائمة precache في `sw.js`؛ واستخدام `caches.match(req, {ignoreSearch: true})` لطلبات التنقل مع fallback لـ `'/'` لو طلب تنقل أوفلاين وقع.

### 2. [High] كراش غير معالج (`QuotaExceededError`) في `/emergency-sales.html` لما `localStorage` يتملي
- **الملف:** `emergency-core.js:282` و`emergency-sales.html:279`.
- **السيناريو والدليل العملي:** في وضع الطوارئ الساعة 10 بالليل لو `localStorage` مليان والكاتب ضغط `إنشاء فاتورة مؤقتة PDF`، `queue.add(inv)` بينادي `storage.setItem(key, JSON.stringify(a))` بدون `try/catch`. في الاختبار العملي في Chrome: رمى `pageerror: Failed to execute 'setItem' on 'Storage': Setting the value of 'novaEmergencyQueue' exceeded the quota.`، رسالة `#msg` فضلت فاضية، والفاتورة لا اتحفظت ولا اتعمل لها PDF.
- **الحل:** لف `storage.setItem` في `write(a)` داخل `try/catch` وإرجاع خطأ مفهوم في `#msg` مع السماح بتنزيل PDF/JSON الفاتورة حتى لو التخزين المحلي رفض الحفظ.

### 3. [High] توقف أرشفة المبيعات بالكامل بسبب فاتورة واحدة غير قابلة للأرشفة (`head-of-line blocking`)
- **الملف:** `app/435-nova-archive.js:79-84` و`191`، و`app/120-pos-core.js:2474-2483`.
- **السيناريو والدليل العملي:**
  - الأرشفة بتشتغل من الأقدم للأحدث، وفي سطر 82 `if (!ok) break;`. ده معناه إن وجود فاتورة واحدة قديمة غير صالحة أو عليها مرتجع خلال آخر 15 دقيقة (`recentRet.has(s.id)`) بيوقف أرشفة **كل الفواتير الأقدم من امبارح اللي بعدها**! في الاختبار العملي بـ 2200 فاتورة من 3 أيام + مرتجع حديث على أقدم فاتورة: `novaArchive.run()` نقل `0` فواتير وساب `2200` فاتورة في `localStorage`.
  - كمان `schedule(20000)` بينتظر 20 ثانية بعد البيع. لما `localStorage` يتملي في الزحمة قبل ما الأرشفة تشتغل، `F9` على `/` بيقف برسالة `تعذر حجز المخزون` (`novaStock.hold` بيفشل في `localStorage`) ولا يفتح شاشة الدفع، وما بيستدعيش الأرشفة فورًا لتفريغ مساحة.
  - لما الأرشفة بتشتغل بشكل طبيعي (اتجرّبت على 2055 فاتورة مع تشغيلة صالحة `YYYY-MM-DD`): طيّ المخزون `_fold` (`nova-rx-sales-fold-v1`) حافظ على الرصيد بالضبط (`before=940`، نقل 55 لـ IndexedDB، `after=940`).
- **الحل:** لو فاتورة تالفة (`!Array.isArray(s.lines)` أو `!Number.isFinite(t)`) تُعزل وتُتخطى بدل `break`؛ واستدعاء `novaArchive.run()` فورًا عند فشل `localStorage.setItem` في `novaSales.add` أو `novaStock.hold` قبل إرجاع الفشل للموظف.

### 4. [High] استرجاع `.novabak` بدون حقل `archive` يسيب بيانات IndexedDB القديمة (Split-Brain) + غياب rollback ذري
- **الملف:** `app/558-full-backup.js:235,316-355`.
- **السيناريو والدليل العملي:**
  - التصدير والاسترجاع الكامل مع أرشيف IndexedDB شغالين وبيحافظوا على تطابق الرصيد في التجربة العادية (`before=940` / `archCount=55` → wipe → restore → `restored=940` / `archCount=55`، مع تشفير AES-GCM + PBKDF2 150k ومنع الاسترجاع بالباسورد الغلط وإلزام تنزيل نسخة أمان قبل الاستبدال).
  - لكن في اختبارين حدّيين: (1) `create()` سطر 235 لو اتنفّذ قبل ما `novaArchive.ready` يبقى `true` أو لو IDB فشل، بيتجاهل الأرشيف بصمت بدون تحذير. (2) في `restore()` سطر 354: لو النسخة المسترجعة ما فيهاش `payload.archive`، الكود بيستبدل `localStorage` فقط ومش بيفضّي IndexedDB! في الاختبار العملي: الـ 51 فاتورة القديمة في `nova-rx-archive` فضلوا موجودين (`archAfter=51`) جنب بيانات النسخة المسترجعة! وكمان لو `novaArchive.replaceAll` فشل بعد تعديل `localStorage`، مفيش rollback لـ `localStorage`.
- **الحل:** في `restore()`، تفريغ IndexedDB لو `!payload.archive`، وعمل rollback لـ `localStorage` لو `replaceAll` رجّعت خطأ؛ وفي `create()` انتظار فتح IDB أو تحذير صريح لو الأرشيف غير جاهز.

### 5. [Medium] `/emergency-sales` في `rcv42` قديمة عن `/emergency-sales.html` + `NOVA_BUILD.main_sha` متأخر عن `HEAD`
- **الملف:** `tools/build-preview-refresh.mjs:64,70-72`، `worker/live/nova-rx-preview.rcv42.js`، `tools/build-worker-artifact.mjs:18`، `tests/unit/artifact-rcv42.check.mjs`.
- **السيناريو والدليل العملي:**
  - بفحص `worker/live/nova-rx-preview.rcv42.js` مباشرًة في Node: مسار `/emergency-sales.html` بيرجّع `28,584 B` (مطابق للملف الحالي)، بينما مسار `/emergency-sales` (المكتوب في `docs/product/GO-LIVE.md:36`) بيرجّع `28,149 B` (نسخة قديمة من الـ base worker!) لأن `build-preview-refresh.mjs:64` بيدور على ملف اسمه `emergency-sales` من غير `.html` ولما ما يلاقيهوش بيسيب القديم، و`EXTRA_ROUTES` بتضيف فقط لو المسار مش موجود، وكمان `artifact-rcv42.check.mjs` ما بيفحصش `/emergency-sales`.
  - `NOVA_BUILD.main_sha` جوه `rcv42` متسجل `8ed7544d` (`origin/main`) بدل `2dfcc3a` (`HEAD`) لأن `build-worker-artifact.mjs:18` بيفضّل `origin/main` على `HEAD`. (`auto_deploy_preview.sh` هيعدّي طالما `rcv42` اتعمله commit بعد push، لكن البصمة ما بتعكسش الـ 41 كوميت المحليين).
- **الحل:** تحديث `/emergency-sales` في `build-preview-refresh.mjs` مع `/emergency-sales.html` زي `/purchases`، وإضافة فحص تساويهم في `artifact-rcv42.check.mjs`.

### 6. [Medium] فشل صامت في تسجيل الآجل والمزامنة بعد حفظ الفاتورة لو المساحة خلصت في اللحظة الفاصلة
- **الملف:** `app/120-pos-core.js:3256-3269` و`2480`.
- **السيناريو:** لما `novaSales.add(saleRecord)` ينجح (`savedOk === true`)، كتابة `novaSync.afterSale(sale)` و`NovaCredit.charge` (دين العميل الآجل في `nova.credit`) محطوطة جوه `try/catch` بتطبع `console.warn` بس. لو `localStorage` وصل لأقصى مساحة بعد حفظ الفاتورة مباشرة، الفاتورة بتتحفظ والعميل ياخد إيصاله، لكن دينه الآجل أو تزامن الفاتورة مع الأجهزة التانية يضيعوا بصمت بدون تنبيه الموظف.
- **الحل:** إظهار toast تحذيري غير مانع لو `NovaCredit.charge` أو `novaOutbox.enqueue` فشل بسبب المساحة (مع تنبيه لتشغيل الأرشفة/تفريغ مساحة).

### 7. [Low] `lcp-check.mjs` يقيس شاشة التحميل (`div.ns-mark`)، و`Load` زاد عن الأساس بـ ~1.8 ثانية
- **الملف:** `tests/perf/lcp-check.mjs:169-178` و`tests/perf/budget.json:18-20`.
- **الدليل العملي:** `LCP = 2060 ms` ناجح تحت 2500 ms، لكنه بيقيس شعار الـ Splash (`div.ns-mark`) مش جاهزية `#mainSearchInput`، بينما `DCL = 8753 ms` و`Load = 8967 ms` (مقارنة بـ `7159 / 7172 ms` في `budget.json`).
- **الحل:** تسجيل وقت اختفاء `#novaSplash` وتفعيل `#mainSearchInput` داخل `lcp-check.mjs` بجانب LCP.

---

## ما اتعملش / ما اتقاسش
- **النشر الفعلي على Cloudflare (`nova-rx-preview` / `nova-rx-api` / D1):** لم يتم الرفع ولا تشغيل `deploy_worker.sh` / `deploy-backend-production.yml` لعدم وجود أسرار Cloudflare هنا ولقاعدة منع النشر بدون موافقة المالك. تم فحص `rcv42` محليًا عبر `import` مباشر في Node و`preview_auto_deploy.py`.
- **المزامنة الحية بين جهازين على شبكة حقيقية:** تم تشغيل اختبار وحدة `offline-outbox.check.mjs` (10/10 PASS)، ولم يتم اختبار تزامن جهازين فعليين مع سيرفر Worker شغّال.
- **العتاد الفعلي:** الطابعة الحرارية، درج الكاش (برنامج الطباعة المحلي غير موجود بعد)، وتجربة iOS Safari / Android PWA على هاتف حقيقي.
- **تعديل الكود:** لم يُعدّل أي ملف في الكود أو الاختبارات التزامًا بقواعد المراجعة.
