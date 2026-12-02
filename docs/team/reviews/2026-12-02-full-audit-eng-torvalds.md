# مراجعة البرمجة الشاملة — لينوس تورفالدز (`2dfcc3a`)

**القسم:** البرمجة  
**الحكم:** مرفوض (حتى معالجة العيوب الحرجة والعالية في السرعة وتزامن الأرشيف)  
**`split-index --check`:** عدّى (`index.html` = `69,207 B`، `83` ملف مقسّم)  
**`size-ratchet.mjs`:** عدّى ظاهريًا (`index.html` `+1.73%`، الإجمالي المقاس `1,313,077 B` = `+3.13%`، الحد `+5%`) — **لكن** الأداة بتتجاهل `26+` ملف `prefetch`؛ الحجم الفعلي لكل `assets/app-*` هو **`2,766,912 B`** (`2,232,120 B` JS + `534,792 B` CSS).  
**LCP (موبايل 390×844، 1.6 Mbps، CPU ×4):** الوسيط **`2,092 ms`** (عدّى حد `2,500 ms`؛ العينات: `2672 / 2076 / 2092 ms`، `DCL ~9.1 s`، وعنصر LCP هو شاشة البداية `#novaSplash` مش شاشة البيع).

---

## أرقام السرعة تحت `HEAVY=1` (`1x` و`CPU ×4`)

البيانات التقيلة في `.nova/stress/month/profile`: `4,378` صنف، `1,393` فاتورة حارة (`nova-rx-sales-v1` = `1.91M` حرف)، `833` فاتورة مؤرشفة في IndexedDB، `141` مرتجع، إجمالي `localStorage` ≈ `8,024 KB` (`32` مفتاح، قريب من سقف المتصفح).  
القياس بـ `torvalds-bench.mjs` (وسيط / أقصى 3 مرات، من الحدث لـ 2 rAF):

| الشاشة / العملية | `1x` (وسيط / أقصى ms) | `CPU ×4` (وسيط / أقصى ms) | الملاحظة |
|---|---|---|---|
| بحث البيع (`search_text_input`) | `64.4 / 309` | `215.9 / 256.9` | أول بحث يبني الفهرس في `298.8 ms`؛ بعدها `0.1 ms` بحث + `62-76 ms` رسم و`11` مرة `TreeWalker` |
| إضافة بالباركود (`sale_add_barcode`) | `177.5 / 230.4` | `202.6 / 218.7` | — |
| الرجوع للبيع (`sale_switch`) | `62.8 / 95.3` | `425.6 / 473.2` | عدّى حد `400 ms` على `CPU ×4` |
| فتح المخزون (`products_open`) | `349.5 / 419.2` | `1,528.9 / 2,002.8` | بعد تحميل lazy وصل `2,848.4 ms` (`sync 967.6 ms`) |
| البحث في المخزون (`products_search`) | `215.5 / 266.6` | `1,044.8 / 1,141.1` | فوق ثانية لكل حرف (`sync 524.8 ms`) |
| فتح الفواتير (`invoices_open`) | `96.1 / 121.6` | `577.0 / 643.3` | — |
| البحث عن فاتورة مؤرشفة (`S-000038`) | `840` (حتى ظهور الصف) | `848` (حتى ظهور الصف) | زمن الإدخال للرسم `74.5 ms` (`1x`) / `183.1 ms` (`4x`) |
| فتح الوردية (`shift_open`) | `73.7 / 80.3` | `238.3 / 272.3` | — |
| فتح الحسابات (`reports_open`, اليوم) | `198.1 / 297` | `1,461.0 / 1,565.5` | مع 12 كارت و`30-62` طفرة DOM وصل `3,022.3 ms` في البروفايلر |
| تبويب الربح (`reports_profit_sec`, اليوم) | `35.3 / 190` | `37.4 / 49.5` | — |
| تحويل الربح والحسابات للشهر (`reports_profit_month`) | `211.4 / 275.8` | `1,399.8 / 1,813.7` | إعادة رسم الصفحة كاملة + مسح الشهر |

---

## أهم 7 عيوب حقيقية (مرتبة بالدرجة)

### 1. [Critical] مسح خطي لـ 4,378 صنف + `JSON.parse(82KB)` + هدم وإعادة بناء `#novaFilter` مع كل حرف في المخزون
- **المكان:** `app/130-pages-nav.js:220-240` و`app/130-pages-nav.js:773`
- **المشكلة:** كل حدث `input` على `#novaFilter` ينادي `render(page, v)` من غير debounce، يهدم `#novaFilter` نفسه ويعيد تركيزه ويزق المؤشر للآخر (`setSelectionRange(v.length, v.length)`). وفي كل ضغطة حرف: يمسح 4,378 صنف بـ `products.filter(... fold(p.name).includes(t))` بدل `window.novaSearch`، ويعمل `JSON.parse` لـ `nova-rx-receipts-v1` (82 KB)، ويمسح الـ 4,378 صنف تاني لحساب `nearSet` (`:227`)، ثم `listX.filter(...)` 4 مرات لحساب عدادات الشرائح (`:233`)، ويكتب `nova-rx-device-low-v1` في `localStorage` (`:234`).
- **أصغر حل:** تحديث `tbody` فقط عند الكتابة في `#novaFilter` من غير استبدال حقل البحث، تمرير البحث النصي إلى `window.novaSearch.search(filter, 300)` في وضع `STOCK LIVE`، وميموزة `supMap` و`nearSet` وعدادات الشرائح على مفاتيح `[lots, receipts, sales]`.
- **الأثر:** توفير **`~450–520 ms`** JS متزامن وتقليص `products_search` على `CPU ×4` من **`1,045 ms`** إلى **`<150 ms`**، و`products_open` من **`1,529 ms`** إلى **`<450 ms`**. الحجم: `~0 B` زيادة (استبدال كود موجود بـ `novaSearch`).

### 2. [High] عاصفة `MutationObserver` عالمية تمسح `document.body` بالكامل `100–178` مرة في فتحة الشاشة الواحدة
- **المكان:** `app/140-ui-language.js:235-277`، `app/594-ops-screens.js` (`21` observer)، `app/130-pages-nav.js:421-423,1067-1069,1147-1148,1527-1528`، `app/527-ux-std.js:49,82`
- **المشكلة:** `140-ui-language.js` يراقب `document.body` (`subtree: true, characterData: true`)، ومع كل طفرة يشغّل `apply()` التي تمشي بـ `createTreeWalker(document.body)` + `querySelectorAll('[placeholder],[title],[aria-label]')` على الصفحة كلها — حتى والعربي هو اللغة الافتراضية! وبسبب `21` observer في `594` + باقي الملفات + تعبئة الصفوف على دفعات 15 صف (`__novaRowRest`)، البروفايلر سجل **`101–178` مسحة `TreeWalker` (`3,094–8,497` عقدة)** في الفتحة الواحدة؛ ده السبب إن `reportsOpen` في البروفايلر كان `syncMs = 169.8 ms` لكن `paintMs = 3,022.3 ms` تحت `CPU ×4`.
- **أصغر حل:** في `140-ui-language.js:235` تخطي `apply()` لما تكون اللغة `ar` والواجهة لم تتغير (وترجمة العقد المضافة فقط في `en`)؛ وتوحيد تركيب كروت `594-ops-screens.js` على حدث واحد `nova-view-rendered` بدل 21 `MutationObserver` مستقل على `#novaPageView`.
- **الأثر:** خفض المسحات من `100–178` إلى `0–1`، توفير **`~500–1,500 ms`** في `reports_open` و`products_open` و`invoices_open` على `CPU ×4`، وتقليل حجم `594-ops-screens.js` بـ **`~3–5 KB`**.

### 3. [High] سباق في `novaArchive.ensure()` وإسقاط الفواتير المؤرشفة في مبيعات الموظفين واستدعاء التشغيلات
- **المكان:** `app/435-nova-archive.js:204-217`، `app/594-ops-screens.js:5846,12515`، `app/120-pos-core.js:2916`
- **المشكلة:**
  1. في `435-nova-archive.js:207` لو `ensure(fromMs1)` شغّالة حاليًا (مثلًا لليوم) وجت شاشة طلبت `ensure(fromMs2)` بمدى أوسع (`fromMs2 < fromMs1`، مثلًا الشهر)، الدالة بترجّع `cache.loading` القديمة وتتجاهل تحميل الفترة `[fromMs2, fromMs1)`.
  2. `594-ops-screens.js:5846` (تقرير مبيعات الموظفين) و`120-pos-core.js:2916` (`recallCustomers`) ينادون `novaSales.list()` (الحار فقط في `localStorage`) بدل `uiList()`، فيضيع أي بيع مؤرشف أقدم من يومين/2000 فاتورة.
  3. `594-ops-screens.js:12515` (`onInvoiceCompleted`) ينادي `novaSales.list()` (`JSON.parse` لـ `1.9 MB`) بدل `listRO()` بعد كل فاتورة.
- **أصغر حل:** حفظ `cache.loadingFrom` في `435-nova-archive.js` وإعادة التحميل لو وصل `fromMs < loadingFrom`؛ تحويل `594:5846` و`120:2916` إلى `uiList()`، و`594:12515` إلى `listRO()`.
- **الأثر:** إصلاح فقدان بيانات صامت في الأرشيف، وتوفير **`~20–40 ms`** بعد إتمام البيع في `594:12515` (`+~120 B`).

### 4. [High] حلقات O(N×M) غير مفهرسة في `isCancelled` و`novaStock.sold` و`findExactBarcodeProduct`
- **المكان:** `app/120-pos-core.js:2550` (`isCancelled`)، `:2789` (`sold`)، `:346-355` (`findExactBarcodeProduct`)
- **المشكلة:** `returnedQty` (`:2486`) و`returnedAmount` (`:2487`) مبنيين على `Map` في `novaMemo`، بينما `isCancelled(saleId)` (`:2550`) بتعمل `retAll().some(...)` مسح خطي مع كل فاتورة داخل حلقات `578-profit-slow.js:158` و`594:5856` -> `O(Sales × Returns)`. وبالمثل `novaStock.sold(key)` (`:2789`) بيمسح كل الـ `1,393` فاتورة حارة لكل صنف من غير استخدام `novaMemo('soldByKey')` المبني عند `:2701`. و`findExactBarcodeProduct(q)` (`:350`) بيعمل `list.find` بـ `normCode` على 4,378 صنف عند مسح الباركود بدل خريطة `barcodes` الجاهزة في `createCatalogIndex`.
- **أصغر حل:** إضافة `novaMemo('cancelledSet', ..., [RKEY])` لـ `isCancelled`، قراءة `soldByKey` داخل `sold(key)`، وإتاحة `barcodes.get(nq)` من `getSearchIndex()`.
- **الأثر:** تحويل `O(S×R)` و`O(P×S)` إلى `O(1)` لكل استعلام؛ توفير **`~15–50 ms`** في `reports_profit_month` وفحص الحدود والباركود (`+~200 B`).

### 5. [High] ثغرة في `size-ratchet.mjs` تخفي `1.45 MB` من `prefetch` تتحمّل تلقائيًا بعد `2.5s`، وتكرار ضخم في `594-ops-screens.js`
- **المكان:** `tests/perf/size-ratchet.mjs:50-82`، `app/548-nova-providers.js:83-99,164-166`، `app/594-ops-screens.js` (`483,742 B` / `13,140` سطر)
- **المشكلة:** `size-ratchet.mjs` يقيس `1,313,077 B` فقط لأنه يتجاهل `<link rel="prefetch">`. الحجم الفعلي لكل `assets/app-*` هو **`2,766,912 B`**. وفوق كده `548-nova-providers.js:165` يشغّل `loadLazy()` إجباريًا بعد `2.5s` من `load` حتى لو الكاشير واقف على شاشة البيع فقط، فيحمّل وينفّذ `1.45 MB` دفعة واحدة. وداخل `594-ops-screens.js` نفس الدوال المساعدة منسوخة في كل كارت (`isEn` 18 مرة، `t` 18 مرة، `toast` 14 مرة، `normalizeDigits` 15 مرة، `injectStyles` 15 مرة، `buildCard` 15 مرة، `initObserver` 18 مرة).
- **أصغر حل:** جعل `size-ratchet.mjs` يراقب سقف `assets/app-*` الكلي بجانب الـ eager، تأجيل تحميل شاشات الإدارة (`594`, `500`, `230`) حتى فتح التبويب الخاص بها فعليًا بدل مؤقت `2.5s` الأعمى، وتوحيد مساعدات `594-ops-screens.js` في دالة مشتركة.
- **الأثر:** تقليص `594-ops-screens.js` بـ **`~100–150 KB`** من التكرار، ومنع تحميل/ترجمة **`~1.4 MB`** على الفاضي عند فتح البيع.

### 6. [Medium] تضخم CSS (`4,327` قاعدة `!important`) وكشط `cssRules` وقت التشغيل على الموبايل
- **المكان:** `app/*.css` (`520-ux422-app-skin.css` فيه `953` سطر `!important`، `525-ux-std.css` `312` سطر، `040-base-theme.css` `210` سطر)، و`app/130-pages-nav.js:1483-1503` (`phoneRepCss()`)
- **المشكلة:** تراكم `24` ملف CSS (`534,792 B` بعد تجريد التعليقات) فيه `4,327` `!important` وإعادة تعريف نفس المحددات (`.totals-breakdown`, `.toast-container`, `:root`, `@media (max-width:600px/640px/780px)`) عبر `4–6` ملفات. الأسوأ إن `130-pages-nav.js:1483` يلف على كل `document.styleSheets` و`cssRules` على الموبايل لينسخ قواعد `.nx-rep` من `@media (min-width:801px)` ويحقنها في `<style id="novaPhoneRepCss">`.
- **أصغر حل:** إخراج قواعد كروت `.nx-rep` من `@media (min-width:801px)` في `520` ومسح `phoneRepCss()`، ونقل تعديلات `525` لمكانها في الأساس بدل تكديس `!important`.
- **الأثر:** حذف `~1 KB` JS + إلغاء مسح `CSSOM` عند فتح الحسابات على الموبايل، وبدء تقليص `534 KB` CSS.

### 7. [Low] كود ميت ومستعجل: `nearKpi`، `#novaPrintDay`، حساب `inv` على كل الصفحات، وبناء فهرس البحث عند أول حرف
- **المكان:** `app/130-pages-nav.js:25,214,471,1434`، `app/120-pos-core.js:337-345`
- **المشكلة:**
  - `nearKpi` (`130:25`) ميتة في وضع `STOCK LIVE` (تستخدم فقط في فرع الديمو `:261`).
  - `#novaPrintDay` (`130:471,1434`) عنصر غير موجود في DOM.
  - `const inv = customers.flatMap(...)` (`130:214`) يتنفذ مع كل `render()` حتى لصفحات `products` و`settings`.
  - `getSearchIndex()` (`120:337`) يبني فهرس الـ `4,378` صنف لحظيًا مع أول حرف يكتبه الكاشير (`298.8 ms` على `1x`!) بدل تجهيزه في `requestIdleCallback` بعد تحميل الكتالوج.
- **أصغر حل:** حصر `inv` داخل `invoices`/`reports`، حذف `#novaPrintDay` الميت (و`nearKpi` مع تنظيف الديمو)، واستدعاء `getSearchIndex()` في `requestIdleCallback` بعد `loadRealPrices()`.
- **الأثر:** إزالة تجميد أول حرف (`~299 ms` على `1x`) وحذف `~1 KB` كود ميت/ضائع.

---

## ما اتعملش / ما اتقاسش
- ما اتقاسش تحت `CPU ×6` ولا مع تبويبين مفتوحين في نفس الوقت يتسابقوا على `localStorage` و`IndexedDB`.
- ما اتقاسش أثر الـ `Service Worker` على الزيارة التانية (الاختبارات المحلية تعطله بـ `serviceWorkers: 'block'`).
- ما اتقاستش شاشة `/purchases` المستقلة ولا `iframe` الـ `PUR-SHELL` (`130:1533`) ولا شاشات `receiving` و`inbox-wa` و`sticker-studio` تحت `HEAVY=1`.
- ما اشتغلتش حزمة اختبارات Playwright الوظيفية الكاملة في `tests/` (ركزنا على البناء والمقاسات والبنية).
- أرقام `HEAVY=1` كانت على `4,378` صنف و`2,226` فاتورة (`1,393` حارة + `833` مؤرشفة)، مش `50,000` صنف جوه المتصفح.
