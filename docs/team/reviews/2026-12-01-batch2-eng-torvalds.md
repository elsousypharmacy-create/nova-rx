# مراجعة البرمجة (تورفالدز) — دفعة جوبز 2، 1 ديسمبر 2026

الكوميت: `19dc2d0` (`git diff 56d6f46..19dc2d0`) — قريت الـ diff والدوال المعدّلة في `app/` و`tests/ux/jobs-batch2.mjs` و`index.html` و`sw.js`، وقست الأداء والحجم وحالات الفشل بنفسي مقارنةً بالكوميت السابق `56d6f46` (في نسخة `git archive` معزولة على `127.0.0.1` ببيانات تجريبية).

```text
القسم: البرمجة
الحكم: مقبول بشروط (لازم إصلاح الـ 4 بنود High قبل الرفع)
السرعة:
  - الحجم (size-ratchet):
      JS/CSS الإجمالي: 1,325,805 B (+4.13% من الأساس 1,273,237 B — متبقي 11,093 B فقط تحت سقف +5% = 1,336,898 B)
      تغيير الكوميت في ملفات app/: +8,460 B (120: +587 B، 130: +5,352 B، 210: +202 B، 520: +275 B، 566: +1,054 B، 576: +990 B)
      index.html: 69,523 B (+0 B عن 56d6f46، +2.19% من الأساس)
  - زمن التنقل (1,400 فاتورة + 200 مرتجع + 30 مصروف، منها 80 فاتورة اليوم):
      الفواتير (1x CPU): render 444.2 → 53.8 ms | paint 840.9 → 189.9 ms (أسرع ≈4.4×، تحت حد 400 ms)
      الفواتير (4x CPU): render 3,074.3 → 38.4 ms | paint 5,982.3 → 369.5 ms (أسرع ≈16×، تحت حد 3000 ms)
      الوردية (1x CPU): render 66.2 → 74.2 ms | paint 115.4 → 194.9 ms
      الوردية (4x CPU): render 905.7 → 735.4 ms | paint 1,826.7 → 937.2 ms (أسرع ≈1.95×، تحت حد 3000 ms)
      الحسابات (4x CPU): render 124.3 → 217.1 ms | paint 972.7 → 1,237.2 ms
split-index --check: عدّى (83 ملف متطابق، index.html 69,523 B)
artifact-rcv42.check.mjs: عدّى (ALL PASS، 102 ملف متزامن مع sw.js وworker)
الحالات الخاصة/الكود المنسوخ:
  - كود حساب الدرج القديم متساب منسوخًا/ميتًا في app/566-owner-dashboard.js:136-230 (~95 سطر، ~1.8 KB مهدورة) رغم استدعاء novaDrawerExpected
  - حالة خاصة في app/576-shift-open.js:126 (if hadPriorClosings) بتخلّي الوردية تعرض رقمًا مختلفًا عن الحسابات عند فتح أول وردية في اليوم
  - إزالة .active من hosts['reports'] على شاشة الوردية عطّلت تحميل #novaExpensesSection وكسرت tests/ux/q21-simplify.mjs
أصغر بديل ممكن: مذكور تحت لكل عيب
```

---

## ملخص الفحوصات المرجعية (قبل وبعد `19dc2d0`)

| الاختبار / الفحص | `56d6f46` | `19dc2d0` | الملاحظة |
|---|---|---|---|
| `node tools/split-index.mjs --check` | — | **PASS** | `83 split files`, `index.html 69523 bytes` |
| `node tests/perf/size-ratchet.mjs` | — | **PASS** | `+4.13%` JS/CSS (`+2.19%` HTML) |
| `node tests/unit/artifact-rcv42.check.mjs` | — | **PASS** | كل الـ routes والـ markers و`sw.js` سليمة |
| `node tests/unit/ahmed-ux-render.check.mjs` | — | **PASS** | 13 حالة (`vm` renderer/clear) |
| `node tests/unit/ux12-13-checkout.check.mjs` | — | **PASS** | `vm` checkout (`hint` + `checkoutCreditCust` لم يكسر الـ mock) |
| `node tests/unit/finance-shifts.check.mjs` | — | **PASS** | 8/8 |
| `node tests/unit/finance-reports.check.mjs` | — | **PASS** | 9/9 |
| `node tests/ux/jobs-batch2.mjs` | — | **PASS** | كل بنود الدفعة الثانية نجحت |
| `node tests/ux/shift-open.mjs` | — | **PASS** | نجح فقط بسبب شرط `hadPriorClosings` (شوف High #1) |
| `node tests/ux/owner-dashboard.mjs` | — | **PASS** | 5/5 |
| `node tests/ui-invoice-search.mjs` | — | **PASS** | بحث الفواتير على 390×844 |
| `node tests/ux/q21-simplify.mjs` | **PASS** | **FAIL (Regression)** | وقع في سطر 58: `#novaExpensesSection` لم يتركب (شوف High #2) |
| `node tests/ui-ux319-customers-detail.mjs` | **PASS** | **FAIL (Regression)** | وقع في سطر 36 و59 بسبب حذف `visits/points/tier` دون تحديث الاختبار (شوف High #4) |
| `node tests/ux/products-empty-columns.check.mjs` | FAIL | FAIL | كان واقعًا من قبل (`FAIL new KPI message` في سطر 6)، وسطر 9 أيضًا أصبح قديمًا |
| `node tests/ux/shift-close.mjs` | FAIL | FAIL | يقع في سطر 67 على الكوميتين (زرار الطباعة يفتح preview modal) |
| `node tests/ux/batch1-fixes.mjs` | FAIL | FAIL | يقع في سطر 71 على الكوميتين (`#checkoutAddCustomer` غير ظاهر)، وسطري 109-110 سيكسران لاحقًا لغياب `td.pc-stock` |
| `node tests/ux/low-stock-filter.mjs` | — | FAIL | Timeout على `#novaLowKpi` (في وضع `STOCK LIVE` بدون flag التجريبي) |
| `node tests/ui-ux327-customers-table.mjs` | — | FAIL | يفشل على `latin below arabic` ويفترض وجود `.nova-tier-badge` |
| `node tests/unit/ux-i18n-consistency.check.mjs` | — | FAIL | 6 ملاحظات i18n/a11y في ملفات أخرى (موجودة مسبقًا) |

---

## العيوب والملاحظات

### Critical
لا يوجد عطل يمنع تشغيل التطبيق كله أو يتلف بيانات التخزين (تم التحقق من أن صيغ `localStorage` و`IndexedDB` لم تتغير وأن `vm` checks و`jobs-batch2` تعمل دون أخطاء صفحة).

### High

1. **تعارض رقم الدرج (SSOT) عند فتح أول وردية في اليوم مع وجود مبيعات سابقة**
   - **المكان:** `app/576-shift-open.js:120-130` و`app/130-pages-nav.js:404`
   - **المشكلة:** دالة `openShift` تضع `st.openedAt = Date.now()` ثم تتحقق: `if (hadPriorClosings && ...)` فقط لإعادة رسم صفحة الوردية (`window.novaSwitchPage('reports', 'shift')`). إذا لم يكن هناك إقفالات سابقة (`nova-rx-shift-closings-v1` فارغ)، تكتفي الدالة بتشغيل حدث `change` على `#novaShiftFloat`، والذي يحسب `d.expected = v + d.drawer + ...` باستخدام `d.drawer` القديم المحسوب **قبل** فتح الوردية (مبيعات اليوم كله)!
   - **الدليل المقاس (على 1,400 فاتورة، `openNoClosings`):** بعد فتح الوردية برصيد افتتاح `100` وفي وجود مبيعات سابقة في نفس اليوم بقيمة `5,460`:
     - شاشة الوردية `#novaShiftExpected`: **`5560.00`**
     - `window.novaDrawerExpected()` (SSOT): **`100`**
     - شاشة الحسابات `novaOwnerDash.compute()`: **`100`**
     نفس عدم تطابق الوردية والحسابات الذي أصلحته الدفعة يرجع في أول وردية! كما أن تعديل `#novaShiftFloat` يدويًا في صفحة الحسابات لا يحدّث `#novaRepMoney` ولا نص الشريط العلوي `#novaShiftOpenBox`.
   - **السبب الخفي:** شرط `hadPriorClosings` أُضيف على الأرجح لتفادي كسر `tests/ux/shift-open.mjs:14,35` (الذي يزرع فاتورة كاش بـ50 *قبل* فتح الوردية ثم يتوقع `350.00` بعد فتحها بـ300).
   - **أصغر حل:** في `openShift` استدعِ `render`/إعادة الحساب عبر `window.novaSwitchPage('reports', 'shift')` دائمًا على شاشة الوردية دون شرط `hadPriorClosings` (وعلى صفحة `reports` حدّث `novaOwnerDash` عند تغيّر `sf`), وحدّث `tests/ux/shift-open.mjs` ليسجّل الفاتورة بعد فتح الوردية (أو حدّد صراحةً في `novaDrawerExpected` قاعدة الفواتير التي تسبق `openedAt` في نفس اليوم لو كان ذلك مقصودًا كمنتج).
   - **الأثر:** −40 B تقريبًا، 0 ms إضافية عند فتح الوردية، توحيد SSOT حقيقي 100%.

2. **إزالة `.active` من `hosts['reports']` على شاشة الوردية كسرت تحميل `#novaExpensesSection` و`tests/ux/q21-simplify.mjs`**
   - **المكان:** `app/130-pages-nav.js:758` (`!!vw && vw !== 'shift' && p === page`)
   - **المشكلة:** لتحقيق تسريع الوردية عبر تخطي مراقبي التقارير (`MutationObserver` في `550`، `566`، `578`، `594`)، تم منع `.nova-hostmark[data-page="reports"]` من أخذ `.active` عندما `vw === 'shift'`. النتيجة المباشرة:
     - `tests/ux/q21-simplify.mjs` **نجح على `56d6f46` ووقع على `19dc2d0`** عند سطر 58 لأن `#novaExpensesSection` لم يعد يتركب إطلاقًا عند فتح الوردية أولًا (`hasExpenses: false` في قياسنا).
     - الزر/المرجع `[data-shift-go="expense"]` في `app/130-pages-nav.js:1061` يبحث عن `#novaExpensesSection [data-nsa-act=addexp]` ولا يجده.
     - حتى لو رُكب `#novaExpensesSection`، فـ `tests/ux/q21-simplify.mjs:68` يشترط ظهور `#novaShiftCount` عند فتح الوردية أول مرة، بينما التعديل الجديد يخفيه تحت `data-shift-state="closed"`.
   - **أصغر حل:** لو قرار المنتج إلغاء `#novaExpensesSection` في الوردية والاكتفاء بشريط `#novaShiftExpBar` (`576-shift-open.js`)، يجب تحديث `tests/ux/q21-simplify.mjs` ليتحقق من `#novaShiftExpBar` و`#novaShiftOpenBtn` وحذف `[data-shift-go="expense"]` الميت؛ كما يُفضَّل إضافة حارس صريح `if (document.body?.dataset?.novaView === 'shift') return false;` داخل `isReportsActive()` في `app/566-owner-dashboard.js:829` بدل الاعتماد الضمني على `hosts` فقط.
   - **الأثر:** +35 B في `566-owner-dashboard.js`، 0 ms.

3. **اختفاء شريط الفترات (`الكل · اليوم · الشهر · تاريخ`) من صفحة الفواتير عندما تكون كل الفواتير في الأرشيف واليوم فارغ**
   - **المكان:** `app/130-pages-nav.js:287,319`
   - **المشكلة:** `hasAnySaved` يفحص: `realRecs.length > 0` (نتيجة `uiList(today0)` عند الافتراضي `today`) أو `novaSales.list()` (التخزين الساخن فقط) أو `novaArchive.cache.sales`. لو الصيدلية لها مبيعات قديمة نُقلت إلى الأرشيف (`IndexedDB`) ولم تُبِع شيئًا اليوم بعد:
     - `realRecs` = `[]`، `novaSales.list()` = `[]`، و`novaArchive.cache.sales` = `[]` (لأن `uiList(today0)` لم يجلب الشهور السابقة).
     - تصبح `hasAnySaved === false`، فتُعرض بطاقة `"لسه مفيش فواتير"` **بدون `perBar` أصلًا**، ويُحرم المستخدم من أي زر للتبديل إلى `"الكل"` أو `"الشهر"` لعرض فواتيره المؤرشفة!
   - **أصغر حل:** اعرض `perBar` إذا كان `(archOn && invPer !== 'all')` أو احتفظ بعلم سريع في الأرشيف (`novaArchive.hasAny` / عدد في `meta` أو فحص `archOn`)، أو اعرض `perBar` دائمًا عندما `hasAnySaved || archOn`.
   - **الأثر:** +20 B، 0 ms.

4. **تعديل شاشة العملاء كسر اختبار `tests/ui-ux319-customers-detail.mjs`**
   - **المكان:** `app/130-pages-nav.js:77,124,132` مقابل `tests/ui-ux319-customers-detail.mjs:36-47,59`
   - **المشكلة:** الاختبار **نجح على `56d6f46` (2/2)** وفشل على `19dc2d0` لأنه يتحقق من فرز أعمدة `visits` و`points` (`[data-sort="visits"]`) ومن وجود `المستوى / الزيارات / النقاط` داخل حوار تفاصيل العميل `#novaCustDetail`.
   - **أصغر حل:** تحديث `tests/ui-ux319-customers-detail.mjs` ليختبر الفرز على `name` و`debt` وحقول التفاصيل الفعلية (`الهاتف`, `المديونية`, `واتساب`)، ومراجعة `tests/ui-ux327-customers-table.mjs` لإزالة فحص `.nova-tier-badge`.
   - **الأثر:** 0 B في `app/` (ملفات اختبارات فقط).

---

### Medium

1. **كود حساب الدرج القديم متروك منسوخًا/ميتًا في `app/566-owner-dashboard.js` مع اقتراب سقف الحجم**
   - **المكان:** `app/566-owner-dashboard.js:136-230` و`242-258`
   - **المشكلة:** `computeSalesAndCash` ما زالت تبني `salesById` و`inDrawer` وتجمع `cashSalesToday` و`cashRefundsToday` و`cashOutsToday` و`cashDebtToday` بالكامل، ثم تتجاهل كل هذه النتائج وتأخذها من `window.novaDrawerExpected(...)`! `app/566-owner-dashboard.js` زاد `+1,054 B` رغم أنه كان يُفترض أن ينقص بحذف التكرار، والرصيد المتبقي تحت سقف `size-ratchet` (+5%) أصبح **11,093 B فقط**.
   - **أصغر حل:** احذف `cashSalesToday`, `cashRefundsToday`, `cashOutsToday`, `cashDebtToday`, `inDrawer`, `salesById`، وأبقِ فقط على جمع `salesTodayGross`, `invoicesToday`, `returnsToday`, `salesLastWeekGross`, `returnsLastWeek`، واجعل `cashDrawer` يقرأ من `novaDrawerExpected` مباشرة.
   - **الأثر:** توفير ≈1,800 B ولفة أقل على `nova.credit` و`nova-rx-cash-out-v1` عند كل `compute()`.

2. **حلقات الـ idle chunking و`nova-archive-loaded` تستمر في الخلفية بعد الرجوع إلى شاشة البيع (`sale`)**
   - **المكان:** `app/130-pages-nav.js:395-397` و`758` و`761`
   - **المشكلة:** عند الانتقال من `invoices` (أو `products`) إلى `sale` via `switchPage('sale')`، الدالة تخفي `#novaPageView` ولا تستدعي `render()`، وبالتالي لا تزيد `window.__novaRowFillTok` ولا تُفرّغ `window.__novaLastRender`. النتيجة:
     - حلقات `requestIdleCallback` (`step`) تواصل لصق صفوف `<tr>` في DOM المخفي أثناء عمل الكاشير على البيع.
     - إذا وصل حدث `nova-archive-loaded` والكاشير على `sale`، يعيد رسم `invoices` أو `reports` في الخلفية! (بينما `requestAnimationFrame` الخاص بـ focus على `#novaFilter` محمي فعلًا بالتحقق من `activePage === 'invoices'`, وهو سليم).
   - **أصغر حل:** في `switchPage` عندما `sale === true` (أو عند أي انتقال صفحات): `window.__novaRowFillTok = (window.__novaRowFillTok || 0) + 1; window.__novaLastRender = null;`.
   - **الأثر:** +55 B، يمنع أي شغل DOM خلفي أثناء البيع.

3. **عدم تطابق عداد «نواقص» بين الحسابات والمنتجات عندما يصل رصيد الصنف لصفر على `STOCK LIVE`**
   - **المكان:** `app/566-owner-dashboard.js:347-352` مقابل `app/130-pages-nav.js:217-218`
   - **المشكلة:** `566-owner-dashboard.js` يعدّ `pStock <= 0` داخل `lowCount` (`lowCount += 1; outCount += 1`)، بينما `130-pages-nav.js` في وضع `STOCK LIVE` (`real === true`) يعرّف فلتر `low` بأنه `n > 0 && n < 30` ويحذف شريحة `'out'` (`نفد`) من `chipKeys`! فلو نَفِدَ رصيد صنف مستلم (أصبح `0`)، ستعرض الحسابات `1 صنف ناقص` بينما زر `نواقص` في المنتجات سيعرض `0`!
   - **أصغر حل:** توحيد شرط `low` أو إظهار شريحة `'out'` عند وجود أصناف مستلمة رصيدها `<= 0`، أو جعل `low` يشمل `<= 0` عندما لا توجد شريحة `out` منفصلة.
   - **الأثر:** ≈+10 B، يغلق ثغرة التطابق عند الرصيد صفر.

4. **تباين ضعيف في الوضع النهاري لعنصر `#checkoutCreditCust` + CSS inline**
   - **المكان:** `app/120-pos-core.js:2418`
   - **المشكلة:** العنصر `#checkoutCreditCust` يُنشأ بـ `style.cssText = "font-size:13px;font-weight:700;color:#79c9eb;margin-top:4px"`؛ في الوضع الفاتح خلفية `.modal-card` بيضاء `#ffffff` (`app/520-ux422-app-skin.css:347`)، ونسبة التباين لـ `#79c9eb` على `#ffffff` هي **≈1.88:1** (أقل بكثير من 4.5:1)، وسيكون شبه غير مقروء على شاشة الكاشير في الإضاءة النهارية.
   - **أصغر حل:** استبدال اللون بـ CSS class مثل `.nova-checkout-cust` مع `#79c9eb` في الداكن و`#0b6ea8` في الفاتح (أو `var(--nova-accent-blue, #0b6ea8)`).
   - **الأثر:** ≈+40 B.

5. **زر «عرض المزيد 50» يعيد رسم جدول الفواتير من الصفر بدل الإلحاق**
   - **المكان:** `app/130-pages-nav.js:512` و`278-279`
   - **المشكلة:** كل ضغطة على `#novaInvMore` تزيد `__novaInvLimit` بـ50 ثم تعيد `render('invoices', ...)` من أول وجديد (تفكيك DOM ثم بناء 20 صفًا + chunks من 15 صف). كما أن `__novaInvStateKey` لا يُصفّر عند مغادرة الصفحة ثم العودة لها.
   - **أصغر حل:** مقبول حاليًا للأرقام الصغيرة، أو إلحاق الشريحة الجديدة مباشرة لـ `#novaInvRows` بدل إعادة بناء الجدول كله (يمكن تأجيله لو لم يشتكِ أحد).

---

### Low

1. **تكرار فحص `novaStock` داخل `stockOf(p)` في صفحة المنتجات + عدم اتساق معادلة الطباعة في `openDayReportPreview`**
   - **المكان:** `app/130-pages-nav.js:220,223` و`434`
   - في `products` على `STOCK LIVE` (عند وجود 4,378–50,000 صنف)، `novaStockNow(p)` يرجع `null` (أو `undefined`) للأصناف التي بلا تشغيلات، ثم `stockOf(p)` يكرر مناداة `novaStock.keyOf` و`novaStock.hasLots` مرة أخرى لكل صنف أثناء التقسيم `withS/noS`.
   - في `openDayReportPreview` (`app/130-pages-nav.js:434`): يطبع `d.split.cash` (كاش الفترة المختارة) ثم يطبع `d.expected` (الدرج من `novaDrawerExpected`) بدون سطر `d.cashOut` (المصروفات من الدرج)، وهذا قد يُظهر فرقًا حسابيًا في التقرير المطبوع إذا وُجدت مصروفات من الدرج أو وردية ممتدة لليوم التالي. (حذف `d.cashOut` في الطباعة قديم جزئيًا، لكن بعد توحيد الدرج أصبح التناقض أوضح).
2. **بيانات الولاء عند إضافة عميل جديد (`app/130-pages-nav.js:127`)**
   - `openCustAdd` ما زال يحفظ `tier:'جديد',points:0,visits:0`. هذا مقبول للحفاظ على توافق شكل السجل مع شريط البيع (`app/120-pos-core.js:1502-1503`) الذي ما زال يعرض النقاط والزيارات في بطاقة العميل هناك (`tests/ux/sale-rail.mjs:80`).
3. **قاعدة CSS `!important` جديدة في `app/520-ux422-app-skin.css:1065` و`210-nova-sticker-oneclick-v2.css:47-51`**
   - القاعدة الجديدة في `520:1065` تستخدم `display:none!important` متماشية مع القواعد المجاورة في كتلة `SHIFT-SIMPLE 2` (مقبول مؤقتًا حتى دمج ملف CSS الموحد).
4. **جودة اختبار `tests/ux/jobs-batch2.mjs`**
   - يغطي الـ 5 بنود + اسم العميل في الآجل بنجاح، لكنه: (أ) لم يختبر فتح الوردية عندما `nova-rx-shift-closings-v1` فارغ مع وجود مبيعات سابقة في اليوم (ففاتته الثغرة High #1)، (ب) يستخدم `waitForTimeout(300)` بدل انتظار اكتمال الصفوف، (ج) يختبر `lowStock` على رصيد `5` فقط دون اختبار رصيد `0` (الثغرة Medium #3).

---

## ما اتعملش / ما اتقاسش

- **لم أعدّل أي ملف** في `app/` أو `assets/` أو `tests/` أو `CURRENT.md` التزامًا بقواعد العزل.
- **بيانات 50,000 صنف:** قياس المنتجات على 50,000 صنف (للمقارنة في `fCount` و`withS/noS`) لم يُقَس في هذه الجلسة؛ تم القياس على كتالوج `STOCK LIVE` الموجود (`4,378` صنف) مع `1,400` فاتورة و`200` مرتجع.
- **معدل CPU ×6 وحالة التخزين الممتلئ أو فتح تابين متزامنين:** لم تُقَس في هذه المراجعة (قُسنا ×1 و×4 CPU فقط).
- **اختبارات الدفع والملصقات/الواتساب الكاملة:** لم أعد تشغيل باقي مجموعة `tests/ux/*` بالكامل خارج الاختبارات ذات الصلة بملفات الكوميت المذكورة في الجدول أعلاه.
