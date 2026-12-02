# مراجعة البرمجة (لينوس تورفالدز) — Jobs Batch 3 (`118f92f`)

**القسم:** البرمجة  
**الحكم:** مرفوض (فيه عيبين Critical بيكسروا وظيفة شغالة وبيطلعوا حساب مخزون غلط، وعيبين High في توحيد النواقص وسرعة البحث، واختبارين قدام وقعوا)  
**السرعة:**
- حجم `index.html`: `69,523 B` (`+2.19%` عن الأساس `68,032 B`، والحد `+5%`)
- حجم JS/CSS الكلي: `1,324,463 B` (`+4.02%` عن الأساس `1,273,237 B`، بعد ما كان `+4.29%` في Batch 2 — صافي الملفات المعدّلة `-4,444 B`)
- زمن فتح «الحسابات» على `HEAVY=1`: `95 ms` (1x CPU) و `403 ms` (4x CPU) — تحت حد الـ `3,000 ms` بكتير
- زمن فتح «المخزون» على `HEAVY=1`: `294 ms` (1x CPU)
- **تراجع في زمن البحث جوه «المخزون» على `HEAVY=1`:** `55 ms` للضغطة الواحدة (1x CPU) — أعلى من حد الفريم الواحد (`16 ms`) بـ `3.4x`

**split-index --check:** عدّى (`83 split files` متزامنة، `size-ratchet.mjs` عدّى، `artifact-rcv42.check.mjs` عدّى، `node --check purchases.js` عدّى)

---

## ملخص العيوب (مرتبة بالدرجة)

### 1. [Critical] تسجيل المصروفات اتكسر بالكامل (حلقة مفرغة بين «الوردية» و«الحسابات»، والكاشير اتحبس)
- **المكان:** `app/550-supplier-accounts-ui.js:1218`, `app/550-supplier-accounts-ui.js:1331-1340` و `app/576-shift-open.js:440-449` و `app/130-pages-nav.js:1039-1042`
- **المشكلة:** الكوميت شال فورم المصروفات (`#nseCat`, `#nseAmt`, `#nseWhy`, `#nseAdd`) من شاشة «الوردية» (`app/576-shift-open.js`) وحط مكانه زرار `#novaShiftExpGo` («أضف مصروف ←») اللي بيحوّل على `#novaExpensesSection` في «الحسابات». لكن جوه `#novaExpensesSection` نفسه، زرار `+ سجّل مصروف من الوردية` (`data-nsa-act="addexp"` في `app/550-supplier-accounts-ui.js:1331-1338`) لسه بينادي `window.novaSwitchPage('shift')` ويدوّر بـ `setTimeout` على `#nseAmt` اللي اتمسح!
  - النتيجة للمالك/المدير: بيدوس في الوردية يروح الحسابات، يدوس في الحسابات يرجع الوردية — مفيش أي واجهة شغالة لإضافة مصروف (`openAddExpenseDialog()` مش بتتنادى طول ما `novaSwitchPage` موجودة).
  - النتيجة للكاشير: لو الكاشير داس `#novaShiftExpGo` من الوردية، `window.novaTools.open('novaExpensesSection')` بيفتح `'reports'` بدون `novaView`، فـ `app/130-pages-nav.js:1039-1042` يشوف إنه معندوش `reports.view` ويرجّعه تاني على `'shift'`!
  - **الدليل:** اختبار `tests/ux/audit03.mjs:53` وقع هنا (`'' !== 'nseAmt'`). وكمان `tests/ux/jobs-batch2.mjs:269` اتعدل في الكوميت من كليك UI لـ `window.novaCashOut.add(...)` عشان يعدّي بدل ما يصلّح الـ UI!
- **أصغر حل:** في `app/550-supplier-accounts-ui.js:1218,1331-1339` خَلّي `addexp` يفتح `openAddExpenseDialog()` مباشرة (أو يعرض الفورم جوه `#novaExpensesSection`)، ولو الكاشير مسموحله يسجّل مصروف من الوردية خَلّي `#novaShiftExpGo` يفتح نفس مودال إضافة المصروف أو `tool:novaExpensesSection` مع السماح بالإضافة فقط.
- **الأثر:** `~ -150 B` (حذف الـ polling بتاع `nseAmt`)، وبدون أي تكلفة وقتية.

### 2. [Critical] حساب الرصيد في المسار الاحتياطي (Cold Fallback) لـ `purchases.js` غلط في 4 حاجات وبيطمس نواقص السيرفر
- **المكان:** `purchases.js:33-107` (خصوصًا `45-94` و `98`) مقارنةً بـ `app/120-pos-core.js:2498, 2656-2866`
- **المشكلة:** الكود في `readDeviceLowStock()` أعاد كتابة منطق المخزون يدويًا بدل مشاركة دالة واحدة أو قراءة حالة نظيفة، ووقع في 4 أخطاء بيانات/حساب:
  1. **عكس `unitFactor` (`purchases.js:81`):** كاتب `(Number(ln.qty) || 0) * (Number(ln.unitFactor) || 1)` (ضرب بدل قسمة!). في `app/120-pos-core.js:2682,2798` الشريط/القرص بيتقسم (`nq / uf`). يعني بيع شريط واحد من علبة 3 شرايط بيخصم **3 علب** بدل **0.33 علبة**، وبيطلع أصناف مش ناقصة على إنها ناقصة أو صفر.
  2. **المرتجعات مش بتتحسب خالص (`purchases.js:83-86`):** بيدوّر على `rl.key || rl.barcode` جوه `nova-rx-returns-v1`، لكن `quoteReturn()` في `app/120-pos-core.js:2498` بيخزّن `{ idx, name, qty }` فقط من غير `key` ولا `barcode`! يعني `k` دايمًا `''` وكل المرتجعات مهملة. (ولو كان فيه `foldRestored` على فاتورة مؤرشفة كان هيعدّها مرتين).
  3. **الأدوية المنتهية والمسحوبة (`recalled`/`expired`) والأصناف المضافة يدويًا (`custom`) واسم الصنف:** الفولباك بيعد التشغيلات المنتهية والمسحوبة كأنها متاحة (عكس `novaStock.available` في `app/120-pos-core.js:2864`)، وبيقرأ `l.name` من `nova-rx-lots-v1` اللي `addLot()` (`120-pos-core.js:2739`) مش بيحفظ فيها `name` أصلاً، فبيطلع الباركود بدل اسم الصنف؛ وكمان بيتجاهل الأصناف المضافة يدويًا (`nova-rx-custom-items-v1`) اللي رصيدها على الصنف بدون تشغيلات.
  4. **مسح مخزون السيرفر (`purchases.js:98`):** لما `par.NOVA_DEMO.products` لسه مفيهاش أرصدة متجردة (كلها `stock: null`)، اللوب في `purchases.js:38-54` بيرجع `{ at: Date.now(), items: [] }`؛ ولأن `dev.at >= last.at` دايمًا صح، `useDev` بيبقى `true` وبيمسح `novaNeedsLastStockV1` (`last`) اللي جاي من السيرفر بقائمة فاضية! وكمان في الوضع المستقل، لو `nova-rx-device-low-v1` اتخزن بـ `items: []` قبل استلام فاتورة في `/purchases#receive`، بيفضل راجع فاضي ومش بيحسب من `nova-rx-lots-v1`.
- **أصغر حل:**
  - `if (!dev || !dev.items.length)` ما يغلبش `last` غير فاضي (`const useDev = !!(dev && dev.items.length && (!last || !last.items.length || Number(dev.at || 0) >= Number(last.at || 0)));` أو تمييز حالة «المخزون اتجرد بصفر نواقص» عن «لسه مفيش رصيد على الجهاز»).
  - في الفولباك: اقسم على `unitFactor` (`uf > 1 ? qty / uf : qty`)، اربط `nova-rx-returns-v1` بـ `saleId -> sale.lines[rl.idx]` (وتخطّى اللي فيها `foldRestored`)، واستبعد المنتهي (`expiry < today`) والمسحوب (`nova-rx-recalls-v1`).
- **الأثر:** `+250–350 B` في `purchases.js` (لا يؤثر على `size-ratchet` بتاع `index.html`)، ويمنع طلب كميات غلط بالثلاثة أضعاف.

### 3. [High] SSOT النواقص مكسور عند 500 صنف، ومقصوص بين `STOCK LIVE` والـ Demo، ونسخ 3 أماكن
- **المكان:** `app/130-pages-nav.js:234`، `app/566-owner-dashboard.js:294,341`، `purchases.js:52`
- **المشكلة:**
  - حد الـ **500 صنف** (`lowOut.length < 500` / `lowItems.length < 500` / `out.length >= 500`): لو صيدلية حقيقية فيها أكتر من 500 صنف ناقص، لوحة المالك (`566`) وعدّاد المخزون (`130`) بيقولوا مثلًا `700 صنف ناقص`، لكن `nova-rx-device-low-v1` و`/purchases#needs` بيقصّوا الباقي بصمت عند 500.
  - المنطق متنسوخ في 3 ملفات (`130`, `566`, `purchases.js`) بدل دالة واحدة على `window`، وفيه اختلافين: `130` بيكتب `nova-rx-device-low-v1` في وضع `STOCK LIVE` بس وبيعمل fallback على `novaStock.available(k)`، بينما `566` بيكتب في Demo و`STOCK LIVE` ومفيش fallback لـ `available(k)`.
  - في `app/130-pages-nav.js:234`: كتابة `localStorage.setItem('nova-rx-device-low-v1', ...)` بتتنفذ جوّه `render('products')` على **كل ضغطة حرف** في بحث المخزون (`#novaFilter`) حتى لو المصفوفة `12,000` صنف! ده السبب الرئيسي إن زمن الكتابة في البحث على `HEAVY=1` وصل **`55 ms` (1x CPU)** — أكتر من 3 فريمات لكل حرف.
- **أصغر حل:** ارفع حد الـ 500 (أو شيله وخزّن حقول مختصرة مضغوطة لو خايف على مساحة `localStorage`)، وحط دالة واحدة `window.novaDeviceLowSnapshot()` بدل النسخ في `130` و`566`، وما تحدّثش `nova-rx-device-low-v1` جوّه `render('products')` أثناء البحث (`if (real && !q)` أو لما `products`/الأرصدة تتغيّر بس).
- **الأثر:** بيقلل الكود المنسوخ (`~ -350 B`)، وينزّل زمن ضغطة البحث في «المخزون» تحت `16 ms`.

### 4. [High] اختبارات مكسورة في المستودع (`q17-owner-ui.mjs`, `audit03.mjs`) وكاش `compute()` ناقص مفاتيح
- **المكان:**
  - `tests/ux/q17-owner-ui.mjs:108` (`#nssReceiptPreview` اتشال من `572-sale-settings.js` والاختبار ماتحدّثش)
  - `tests/ux/audit03.mjs:53` (انكسر بسبب عيب #1)
  - `app/566-owner-dashboard.js:425` (كاش `compute()` الـ `200ms`)
- **المشكلة:**
  - في `app/566-owner-dashboard.js:425`: مفتاح الكاش `cKey` معتمد على `.length` بتاع 6 مفاتيح في `localStorage` + `novaArchive.cache.sales.length`، لكنه **نسي** مفاتيح تانية `compute()` بيحسب منها فعلًا: `nova-rx-lot-frac-v1`، `nova.supplierAccounts`، `nova-rx-last-backup-v1`، `nova-rx-shift-closings-v1`، `nova-rx-recalls-v1`، `nova-rx-custom-items-v1`؛ وكمان لو `loadRealPrices()` خلّص تحميل `STOCK LIVE` أو اتعدل رقم بنفس عدد الحروف خلال `200ms` بيرجع نتيجة قديمة (وما بيكتبش `nova-rx-device-low-v1` وقت الـ cache hit).
  - تعديل `app/566-owner-dashboard.js:794` (`isReportsActive()`): ما زال بيرجع `true` في `tool:...` (لأن `novaView !== 'shift'` و`nova-hostmark[data-page="reports"]` نشط)، فبيبني لوحة المالك كاملة في الخلفية ويشغّل `compute()` على كل أداة في «الحسابات» رغم إنها مخفية بـ `data-rtab-off`.
- **أصغر حل:**
  - في `566`: استبدل `isReportsActive()` بـ `window.novaWantCard` (أو شرط `!document.body.dataset.novaView` + قسم `'sum'`), وحدّث `cKey` يشمل `nova-rx-lot-frac-v1`, `nova.supplierAccounts`, `nova-rx-last-backup-v1`, `nova-rx-shift-closings-v1`, `novaCatalog.count`, و`novaCatalog.source`.
  - حدّث/احذف جزء `#nssReceiptPreview` من `tests/ux/q17-owner-ui.mjs` إذا كان القرار إزالة الإعداد نهائيًا، وأصلح `audit03.mjs` مع إصلاح عيب #1.
- **الأثر:** `~ +80 B` في `566`، ويوفّر تحميل `novaOwnerDashboardSection` جوه أدوات `Ctrl+K`.

---

## تقييم الحالات الخاصة / الكود المنسوخ وتفاصيل النطاق المطلوبة

### 1. بوابة `window.novaWantCard` + `nova-rsec-change` عبر `130, 550, 560, 564, 574, 578, 586, 594`
- **تسريب مستمعين (Listener leaks):** مفيش تسريب في `nova-rsec-change` — كل `addEventListener('nova-rsec-change', ...)` جوّه `init`/`initObserver` المحميين بـ `observer` أو متندّهين مرة واحدة.
- **كود ميت / منسوخ على `products`:** في `app/594-ops-screens.js:2179` (`novaShelfLabels`)، `5625` (`novaFamilyAccounts`)، `8439` (`novaInternalBarcodes`) اتضاف `window.addEventListener('nova-rsec-change', ensureMounted)` بالنسخ الأعمى رغم إن التلاتة على صفحة `products` ومش بيستدعوا `novaWantCard()` أصلاً (ومازالوا هم و`582`, `584`, `588`, `592`, `novaOfficialPrices`, `novaAltBarcodesCard` بيتركبوا في الخلفية عند فتح «المخزون»).
- **عناصر DOM متروكة بعد الخروج من القسم:** عند التنقل بين أقسام «الحسابات» (`exp` ← `sup` ← `swap` ← `sales` ← `profit`)، الكروت الخمسة دي (`novaExpensesSection`, `novaSupplierAccountsSection`, `novaPharmacySwaps`, `novaExcelExport`, `novaProfitSlow`) بتفضل متعلقة في `#novaPageView` (مخفية بالـ CSS، واتأكدنا بالـ probe في `rsecState`). وحده `novaIncomeCard` (ومعه `novaVaultCard` و`novaStaffStatsCard`) بيمسح نفسه لما `!isReportsActive()`. ده مش بيكسر الوظيفة لأن تغيير الفترة بينادي `render('reports')` ويمسح `view.innerHTML`، لكنه بيزوّد DOM لو المالك لفّ على كل الأقسام.
- **أدوات `Ctrl+K` على `products` و`reports`:** اشتغلت في القياس العملي للستة أدوات المختبرة (`novaStockCount`, `novaShelfLabels`, `novaGs1Card`, `novaControlledRegister`, `novaSensitiveLogSection`, `novaFridgeLog`). لكن لاحظ: `app/130-pages-nav.js:234` لسه بيعمل `render('products')` كامل بالـ 12,000 صنف في الخلفية حتى لما تفتح أداة `tool:...` على `products`؛ و`566` لسه بيركب على `tool:...` في `reports`.
- **تحديث الفترة / النطاق (`PER-ONE`):** `render('reports')` بيمسح الكروت ويعيد تركيب القسم النشط بعد ما `NX-FRAME` يحط `.nx-rep` (لأن `MutationObserver` بتاع `130` مسجّل الأول). لكن في `app/564-sensitive-log.js:24` لسه مكتوب `'فرق تقفيل شيفت'` بينما `app/140-ui-language.js:97` غيّر المفتاح لـ `'فرق تقفيل الوردية'` — ففقد الترجمة الإنجليزية وبقي لفظ «شيفت» ظاهر في السجل الحساس.

### 2. الكود الميت وتقليص الحجم
- إزالة `novaTouchCard` (`-2,050 B` في `527-ux-std.js`) و`#nssReceiptPreview` / `#nssAddSound` (`-2,361 B` في `572-sale-settings.js`) و`#nse*` (`-6,166 B` في `576-shift-open.js` و`-3,163 B` في `520-ux422-app-skin.css`) خلت إجمالي التعديل يوفر `-4,444 B` في الملفات المعدّلة ويقلل `size-ratchet` من `+4.29%` لـ `+4.02%`.
- لكن بقيت قراءات يتيمة في `app/110-sale-rail-held.js:270` (`nova-rx-add-sound`) و`app/120-pos-core.js:3539` (`nova-rx-receipt-preview`) و`app/527-ux-std.js:1-25` (`nova-rx-touch-v1`) بدون UI، وكمان `nearKpi` الميتة لسه موجودة في `app/130-pages-nav.js:25`.
- مفيش أي `!important` جديد اتضاف في CSS (`118f92f` ضيّق سيلكتورات `#novaPrintDay` بس).

---

## ما اتعملش / ما اتقاسش

- **اختبار `tests/ux/q21-riders.mjs`:** وقع في السطر `57` (`says neither a customer nor a medicine`). ما اتعادش تشغيله على الكوميت السابق `3bf5831` لتأكيد هل كان واقعًا قبله أم لا، لكن `118f92f` ما لمسش `#suggestionsBox` ولا `app/120-pos-core.js`.
- **زمن الفتح الأول البارد على موبايل `390x844` (LCP):** ما شغلناش `tests/perf/lcp-check.mjs` في المراجعة دي (اكتفينا بـ `size-ratchet.mjs` وبروب `HEAVY=1` على `1366x768`).
- **اختبار فعلي لقائمة > 500 صنف ناقص، واختبار standalone لـ `/purchases.html#needs` مع شريط (`unitFactor > 1`) ومرتجع (`nova-rx-returns-v1`):** متراجع بالكود فقط من قراءة `purchases.js` و`app/120-pos-core.js`، ومش متقاس في متصفح بسيناريو عملي.
- **سيرفر `127.0.0.1` في `tests/ux/q17-owner-ui.mjs` و`tests/ux/audit03.mjs` و`tests/ux/q21-riders.mjs`:** الاختبارات دي اعتمدت على السيرفر اللي شغال على `127.0.0.1:8765`، بينما `tests/ux/jobs-batch3.mjs` و`jobs-batch2.mjs` و`q21-simplify.mjs` و`probe.mjs` شغّلناهم محليًا وعدّوا كلهم (`jobs-batch3`, `jobs-batch2`, `q21-simplify` = PASS).
