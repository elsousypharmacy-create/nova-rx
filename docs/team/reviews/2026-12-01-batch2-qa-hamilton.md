# مراجعة الجودة — الدفعة التانية لجوبز (`19dc2d0`، diff `56d6f46..19dc2d0`)

> عدسة: [04-quality-hamilton.md](../04-quality-hamilton.md) + القاعدة الأولى (السرعة) من [README](../README.md).
> كل التجارب على نسخة محلية (`http://127.0.0.1:4173/`) ببيانات مزيفة (بروفايل الشهر `.nova/stress/month` + بيانات اختبار محلية في `localStorage` وIndexedDB)، من غير أي شبكة برة `127.0.0.1`. ما اتعدّلش أي ملف في `app/` ولا `assets/` ولا `tests/` ولا `index.html` ولا `sw.js` ولا `worker/` ولا `CURRENT.md`.

```text
القسم: الجودة
الحكم: مرفوض (لحد ما يتصلح H1 وH2، ويتعالج أو يتسجل M1–M5)
السرعة تحت الضغط:
  - HEAVY=1 (1393 فاتورة، 141 مرتجع، 4378 صنف):
    - الفواتير: 133 ms دافي / 482 ms بارد (عادي) | 1563 ms دافي على CPU ×4 | «عرض المزيد 50»: 1960 ms على ×4 — جوه الحد (< 400 ms عادي، < 3000 ms على ×4).
    - الوردية: 268 ms دافي / 480 ms بارد (عادي) | 2358 ms على CPU ×4 — جوه الحد.
    - بحث الفواتير (#novaFilter input): 49 ms (عادي) | 400 ms للضغطة على CPU ×4 (عدّى حد الـ 100 ms).
  - بيانات خفيفة (120 فاتورة اليوم):
    - الفواتير: 192 ms دافي (عادي) | 2864 ms على CPU ×4 | بحث #novaFilter: 85 ms (×1) و351 ms (×4).
    - الوردية: 119 ms دافي (عادي) | 658 ms على CPU ×4.
الاختبارات:
  - عدّى من الفحوصات الأساسية: 5/5 (split-index --check، size-ratchet، artifact-rcv42، ahmed-ux-render، jobs-batch2) + 7 اختبارات إضافية متصلة (shift-open، owner-dashboard، owner-dashboard.check، finance-shifts.check، ui-invoice-search، ui-pos04-returns-cancel، ui-ux316-customers-search).
  - واقع بسبب التغيير المقصود في الدفعة 2: 4 اختبارات قديمة لسه بتطلب عناصر اتشالت/اتخفت (ui-ux319 [data-sort="visits"]، ui-ux432 / ux433 / ui-ux434 عناصر إقفال الوردية قبل فتحها).
  - واقع من قبل (نفس السقوط على 56d6f46): ux/shift-close، ux/low-stock-filter، ux/stock-missing-quiet (+ خطأ مسار ويندوز في ui-ux227، وزر مخفي في ui-ux317).
أسوأ حالة اتجرّبت:
  - بيعة كاش قبل فتح أول وردية في اليوم -> فتح الوردية لأول مرة (الرقم في الوردية طلع 600 والرقم في الحسابات وSSOT طلع 500).
  - تسجيل مصروف درج من شريط #novaShiftExpBar والوردية مفتوحة (المتوقع في الوردية فضل 780 بدل 735).
  - بحث الفواتير بعد الضغط على حباية «اليوم»، وأرشيف كامل من غير فواتير اليوم، وترتيب المنتجات بالسعر وصنف واحد غالي له رصيد.
ما اتقاسش:
  - smoke الـ 43 (`tests/nova-pos-smoke.spec.cjs`) بالكامل.
  - موبايل حقيقي أو جهاز أندرويد حقيقي (المقاس اتعمل بـ viewport 390×844 ومحاكاة CDP ×4).
  - Offline كامل بالـ Service Worker (`serviceWorkers: 'block'` في `probe.mjs`).
  - مقارنة `HEAVY=1` على الكوميت السابق `56d6f46` على نفس الـ origin (`4173`) لأن السيرفر الرئيسي شغال على `4173` والبيانات في `localStorage` مربوطة بالبورت (`4179` بدأ بـ 0 فواتير).
```

---

## الملخص بالخطورة

| # | الخطورة | المشكلة | المكان |
|---|---|---|---|
| H1 | عالية | فتح أول وردية بعد مبيعات كاش سابقة في نفس اليوم بيسيب «المتوقع في الدرج» في الوردية غلط (بيجمع مبيعات ما قبل الوردية) ويختلف عن الحسابات و`novaDrawerExpected` | `app/576-shift-open.js:120-130` |
| H2 | عالية | تسجيل مصروف من الدرج في `#novaShiftExpBar` على صفحة الوردية ما بيحدّثش «المتوقع في الدرج» (`#novaShiftExpected`) لحد ما تعيد فتح الصفحة | `app/548-nova-providers.js:22` + `app/576-shift-open.js:464-468` |
| M1 | متوسطة | عداد النواقص (`lowStock`) لسه بيختلف بين الحسابات (`owner-dashboard`) والمخزون (`نواقص`) لما صنف رصيده يوصل صفر | `app/566-owner-dashboard.js:347-352` مقابل `app/130-pages-nav.js:217-218` |
| M2 | متوسطة | بعد الضغط على حباية «اليوم» (أو «الشهر») في الفواتير، البحث باسم العميل أو الموبايل أو الصنف ما بيطلعش الفواتير الأقدم | `app/130-pages-nav.js:272, 294` |
| M3 | متوسطة | لو كل الفواتير متأرشفة في IndexedDB ومفيش مبيعات النهارده، شاشة الفواتير بتطلع «لسه مفيش فواتير» وتخفي أزرار الفترة (`الكل / اليوم / الشهر`) | `app/130-pages-nav.js:280, 284` |
| M4 | متوسطة | كل ضغطة في بحث الفواتير (`#novaFilter`) بتاخد 351–400 ms على CPU ×4 (عدّت حد الـ 100 ms) | `app/130-pages-nav.js:756` |
| M5 | متوسطة | ترتيب المنتجات بـ«السعر» بيخفي عمودَي «الرصيد» و«أقرب صلاحية» لو الأصناف اللي لها رصيد خرجت بره أول 300 صف | `app/130-pages-nav.js:223, 249` |
| L1 | منخفضة | زر ترتيب «الرصيد» في جدول `STOCK LIVE` بيقرأ `a.stock` (المفقود) فمش بيرتّب حسب رصيد التشغيلات (`novaStockNow`) | `app/130-pages-nav.js:253` |

---

## H1 — عالية: فتح أول وردية بعد مبيعات اليوم بيسيب «المتوقع في الدرج» في الوردية مختلف عن الحسابات

**المكان:** `app/576-shift-open.js:120-130` (`openShift`) مع `app/130-pages-nav.js:404`.
في `openShift(amount)`:
```js
var hadPriorClosings = readJson(CLOSINGS_KEY, []).length > 0;
if (fltInput) { fltInput.value = String(num); fireEvent(fltInput, 'change'); }
syncShiftState(true);
if (hadPriorClosings && window.novaSwitchPage && ...) {
  window.novaSwitchPage('reports', 'shift');
} else {
  renderStatusBox();
}
```
لو مفيش إقفالات سابقة (`hadPriorClosings === false`)، الكود مش بيعيد رسم شاشة الوردية، وبيكتفي بحدث `change` على `#novaShiftFloat`. الـ listener في `app/130-pages-nav.js:404` بيحسب `d.expected = v + d.drawer + d.cashDebt - d.cashOut` على **قيم `d.drawer` القديمة** (اللي كانت محسوبة من أول اليوم `dayStart` قبل فتح الوردية!) بدل ما يعيد حساب `novaDrawerExpected()` من وقت فتح الوردية (`openedAt`).

**خطوات الإعادة** (`.nova/stress/ux-std/m4/p-qa-b2-shift-drawer.mjs`، سيناريو A):
1. بدون أي إقفالات سابقة (`nova-rx-shift-closings-v1` فاضي)، سجّل بيعة كاش النهارده بـ `100.00 ج.م`.
2. افتح صفحة الوردية (`novaSwitchPage('reports', 'shift')`) -> اضغط «افتح الوردية» -> أدخل رصيد افتتاح `500` واضغط «افتح».
3. قارن «المتوقع في الدرج» في شاشة الوردية مع `novaDrawerExpected().expected` ومع شاشة الحسابات (`#novaRepMoney`).

**الدليل** (`.nova/stress/ux-std/m4/qa/b2-shift-drawer.json` → `A_preShiftSaleThenFirstOpen`):
- الوردية (`#novaShiftExpected`): `600.00 ج.م` (`data-amount="600.00"`).
- `window.novaDrawerExpected().expected`: `500` (`cashSales: 0, float: 500`).
- الحسابات (`#novaRepMoney` و`novaOwnerDash.compute()`): `المتوقع في الدرج 500.00 ج.م`.
- الأثر: لو الكاشير عدّ الدرج الفعلي (`500`) وقفل الوردية فورًا، الوردية هتسجّل **عجز وهمي `-100.00`** وتحفظ `expected: 600` في سجل الإقفال.

**الحل المقترح:** استدعِ `window.novaSwitchPage('reports', 'shift')` في `openShift()` كل مرة تكون فيها شاشة الوردية مفتوحة، مش بس لما `hadPriorClosings` يكون true.

---

## H2 — عالية: تسجيل مصروف درج من `#novaShiftExpBar` ما بيحدّثش «المتوقع في الدرج» في شاشة الوردية

**المكان:** `app/548-nova-providers.js:22` و`app/576-shift-open.js:464-468`.
لما الكاشير بيسجل مصروف درج من شريط `#novaShiftExpBar` في صفحة الوردية، `window.novaCashOut.add` بيدوّر على:
`document.querySelector('.nova-tab.active[data-page="reports"],.nova-hostmark.active[data-page="reports"]')`
في صفحة الوردية: التاب النشط هو `.nova-tab.active[data-page="shift"]`، والـ hostmark بتاع `reports` بيتشال منه `.active` صراحةً لما `vw === 'shift'` (`app/130-pages-nav.js:758`: `!!vw && vw !== 'shift' && p === page`). و`add()` في `576-shift-open.js` ما بيعملش تحديث لـ `#novaShiftExpected` ولا `#novaShiftFormula`.

**خطوات الإعادة** (`.nova/stress/ux-std/m4/p-qa-b2-shift-drawer.mjs`، سيناريو B):
1. افتح الوردية برصيد `500`، وعندك صافي درج `780.00 ج.م` (مبيعات كاش 260 − مرتجع كاش 30 + تحصيل كاش 50).
2. على صفحة الوردية نفسها، من شريط المصروفات (`#novaShiftExpBar`)، اختر «الدرج»، بند «نظافة»، مبلغ `45`، واضغط `#nseAdd` («أضفها»).
3. راقب `#novaShiftExpected` فورًا في نفس الشاشة وقارن مع الحسابات (`novaSwitchPage('reports')`).

**الدليل** (`.nova/stress/ux-std/m4/qa/b2-shift-drawer.json` → `B_mathAndDrawerExpense`):
- قبل المصروف: `expectedText = "780.00 ج.م"`، `ssot.expected = 780`.
- فورًا بعد إضافة مصروف 45 في الوردية (`afterExpImmediateOnShift`): `ssot.expected = 735`، والحسابات بتعرض `735.00 ج.م`، **لكن `#novaShiftExpected` في شاشة الوردية لسه `780.00 ج.م` (`data-amount="780.00"`)**.
- بعد إعادة فتح صفحة الوردية: بيتحدث لـ `735.00 ج.م`.
- الأثر: الكاشير اللي يسجّل مصروف من الدرج ويقفل الوردية على طول هيتحسب له عجز وهمي بقيمة المصروف.

**الحل المقترح:** في `app/548-nova-providers.js:22` شمل كمان حالة صفحة الوردية (أو حدّث `#novaShiftExpected` / `#novaShiftFormula` / `window.__novaRepData`، أو أعد رسم الوردية من `576-shift-open.js` بعد `addFromDrawer` الناجح).

---

## M1 — متوسطة: اختلاف عداد النواقص (`lowStock`) بين الحسابات والمخزون لما صنف يخلص (`0`)

**المكان:** `app/566-owner-dashboard.js:347-352` مقابل `app/130-pages-nav.js:217-218`.
في المخزون (`130-pages-nav.js`) على `STOCK LIVE`: حباية `نواقص` بتعد `n > 0 && n < 30`، وحباية `نفد` (`out`) مخفية (`chipKeys = ['all','low','near','controlled']`). أما في `owner-dashboard.js` (`computeInventory`): `pStock <= 0` بيتضاف جوه `lowCount` (`lowCount += 1; outCount += 1`).

**خطوات الإعادة** (`.nova/stress/ux-std/m4/p-qa-b2-stock-mobile.mjs` → `populated`):
1. على `STOCK LIVE`: أضف تشغيلة لصنف بكمية `5` (`p0`)، وتشغيلة لصنف تاني بكمية `1` ثم بيعها بحيث `novaStockNow(p1) === 0`.
2. افتح المخزون واقرأ عداد `[data-chip-count="low"]`، وقارنه بـ `window.novaOwnerDash.compute(Date.now()).lowStock`.

**الدليل** (`.nova/stress/ux-std/m4/qa/b2-stock-mobile.json` → `populated`):
- المخزون: `[data-chip-count="low"] = "1"` (و`hasOutChip: false` — مفيش أي حباية بتوضح الصنف اللي رصيده صفر).
- الحسابات (`novaOwnerDash.compute().lowStock`): `{ available: true, count: 2, outOfStock: 1 }` (يعني في «اتصرف» بيقول `2 صنف ناقص (1 رصيدهم صفر)`).

**الحل المقترح:** توحيد القاعدة: يا إما `نواقص` في المخزون (على `STOCK LIVE`) تشمل `<= 0` طالما حباية `نفد` مخفية، أو إظهار حباية `نفد` في `STOCK LIVE` وفصل العدّادين في الحسابات.

---

## M2 — متوسطة: البحث في الفواتير بالاسم/الموبايل/الصنف بيفشل بعد الضغط على حباية «اليوم»

**المكان:** `app/130-pages-nav.js:272, 294`.
السطر `const invPer = window.__novaInvPer || (fTrim ? 'all' : 'today')`: لو المستخدم ضغط على حباية «اليوم» مرة واحدة، `window.__novaInvPer` بتتثبت على `'today'`. بعدها البحث برقم الفاتورة بس (`exact` في سطر 288) هو اللي بيتخطى `inPerMs`، لكن البحث باسم العميل أو الموبايل أو الصنف (سطر 294) بيتفلتر بـ `inPerMs(x.at)` فبيرجع صفر لأي فاتورة أقدم من النهارده.

**خطوات الإعادة** (`.nova/stress/ux-std/m4/p-qa-b2-invoices.mjs`):
1. فاتورة قديمة (من 5 أيام) للعميل «أحمد القديم»، موبايل `01099887766`، صنف «دواء نادر قديم».
2. من الحالة الافتراضية (قبل لمس حبايات الفترة): البحث بـ `S-000050` / `أحمد القديم` / `01099887766` / `دواء نادر قديم` -> كلهم بيرجعوا `1` نتيجة.
3. اضغط حباية `[data-inv-per="today"]`، وبعدها ابحث بنفس القيم.

**الدليل** (`.nova/stress/ux-std/m4/qa/b2-invoices.json` → `searchAfterClickingTodayPill`):
- `byNumber: 1`, `byCustomer: 0`, `byPhone: 0`, `byItem: 0`.

**الحل المقترح:** لو `fTrim` غير فاضي في صفحة الفواتير (والمستخدم ما اختارش فترة جوه نفس جلسة البحث، أو عامةً أثناء الكتابة في `#novaFilter`)، البحث يدوّر في كل الفواتير المحفوظة أو يوضح للمستخدم إن الفلتر الحالي «اليوم».

---

## M3 — متوسطة: لو كل الفواتير متأرشفة ومفيش بيع النهارده، شاشة الفواتير بتخفي حبايات الفترة

**المكان:** `app/130-pages-nav.js:280, 284`.
على الوضع الافتراضي `today`، `deviceRecords` بتطلب `uiList(today0)` بس، و`novaArchive.cache.sales` فاضية قبل ما يتنادي `ensure(0)`. لو مفيش فواتير في `localStorage` النهارده (كلها اتنقلت للأرشيف في IndexedDB)، `hasAnySaved` بتطلع `false`، فبتظهر رسالة «لسه مفيش فواتير» من غير شريط `.nova-inv-per` (`الكل / اليوم / الشهر`).

**خطوات الإعادة** (`.nova/stress/ux-std/m4/p-qa-b2-invoices.mjs` → `allArchivedZeroToday`):
1. `nova-rx-sales-v1 = '[]'`، وفي `nova-rx-archive` (IndexedDB) فاتورة قديمة من 10 أيام.
2. افتح صفحة الفواتير (`novaSwitchPage('invoices')`).

**الدليل** (`b2-invoices.json` → `allArchivedZeroToday`):
- `hasPerBar: false`، `rowCount: 0`، `emptyCardText: "لسه مفيش فواتير\nأول ما تبيع، الفاتورة هتظهر هنا.\nابدأ فاتورة"`.

**الحل المقترح:** التحقق من `novaArchive.count()` (أو عرض حبايات الفترة/البحث طالما الأرشيف جاهز وفيه فواتير، أو استدعاء `count()` عند فتح الفواتير إذا `realRecs.length === 0`).

---

## M4 — متوسطة: بطء ضغطة البحث في الفواتير على CPU ×4 (`400 ms > 100 ms`)

**المكان:** `app/130-pages-nav.js:756`.
حدث `input` على `#novaFilter` بينادي `render('invoices', v)` بالكامل (بإعادة بناء HTML الصفحة كلها و`innerHTML`) مع كل حرف بيتكتب.

**الدليل** (`.nova/stress/ux-std/m4/p-qa-b2-perf.mjs`):
- تحت `HEAVY=1` (1393 فاتورة): `x1_inv_search_input = 49 ms` (وصل `120 ms` في قياس أول قبل الكاش)، **`x4_inv_search_input = 400 ms`**.
- تحت 120 فاتورة: `x1_inv_search_input = 85 ms`، **`x4_inv_search_input = 351 ms`**.
- حد السرعة في `docs/team/README.md`: «الضغطة تبان أقل من 0.1 ثانية (100 ms)».

**الحل المقترح:** debounce خفيف (~80–120 ms) على `input` مع تحديث `#novaInvRows` بس بدل إعادة رسم الصفحة بالكامل في كل ضغطة.

---

## M5 — متوسطة: ترتيب المنتجات بـ«السعر» بيخفي عمودَي «الرصيد» و«أقرب صلاحية»

**المكان:** `app/130-pages-nav.js:223, 249`.
`showStockCol` و`showExpCol` بيتحسبوا من `shown` (أول 300 صف بعد الترتيب/الفلترة) مش من القائمة كلها (`products` أو `filteredList`). ولما المستخدم يرتّب بـ«السعر»، سطر 223 (`if (real && !ss.key && !q && fAct === 'all')`) ما بيقدّمش الأصناف اللي لها رصيد، فلو الأصناف اللي لها رصيد سعرها عالي وبره أول 300 صنف في الكتالوج، العمودين بيختفوا فجأة.

**خطوات الإعادة** (`.nova/stress/ux-std/m4/p-qa-b2-extra.mjs` → `priceSortHidesCols`):
1. أضف تشغيلة بكمية `4` لأغلى صنف في `STOCK LIVE` فقط.
2. افتح صفحة المنتجات (`["الصنف", "الباركود", "السعر", "الرصيد", "أقرب صلاحية"]` ظاهرين).
3. اضغط زرار الترتيب «السعر» (`[data-sort="price"]`).

**الدليل** (`b2-extra.json` → `priceSortHidesCols`):
- قبل الترتيب: 5 أعمدة شاملة «الرصيد» و«أقرب صلاحية».
- بعد الترتيب: 3 أعمدة بس (`["الصنف", "الباركود", "السعر"]`).

**الحل المقترح:** حساب `showStockCol` و`showExpCol` على `listX` / `filteredList` (أو وجود أي تشغيلة/رصيد في الكتالوج)، مش على شريحة `shown.slice(0, 300)` بس.

---

## L1 — منخفضة: زر ترتيب «الرصيد» في `STOCK LIVE` مش بيرتّب برصيد التشغيلات

**المكان:** `app/130-pages-nav.js:253`.
`SK = { 'الصنف': 'name', 'السعر': 'price', 'الرصيد': 'stock' }` بيقارن `a['stock']`، ودي `undefined` في أصناف `STOCK LIVE`، فبتفضل صفوف `—` فوق الأصناف اللي لها رصيد فعلي.

**الدليل** (`b2-stock-mobile.json` → `stockSortResult`): بعد الضغط على `[data-sort="stock"]`، أول 3 صفوف في الجدول طلعوا `["—", "—", "—"]`.

**الحل المقترح:** قراءة `stockOf(a)` بدل `a['stock']` لما `ss.key === 'stock'`.

---

## اللي اتجرّب وطلع سليم

- **سرعة الفواتير والوردية (فتح الصفحة):** على `HEAVY=1` (1393 فاتورة اليوم + 141 مرتجع) الفتح الدافي `133 ms` (الفواتير) و`268 ms` (الوردية) — أقل بكتير من 400 ms، وعلى CPU ×4 `1563 ms` و`2358 ms` — أقل من 3000 ms. زرار `عرض المزيد 50` اشتغل بنجاح وحمّل من 50 -> 100 -> 120 فاتورة واختفى عند النهاية، وأزرار التفاصيل والمرتجع وإعادة الطباعة اشتغلت على الصفوف المحمّلة بالترحيل.
- **حساب الدرج SSOT في الحالات المستقرة:** مع المبيعات الساخنة والمؤرشفة (محاكاة `uiList`) والمبيعات المختلطة (`tenders: cash + card`) والمرتجع النقدي ومرتجع البطاقة وتحصيل المديونيات (مع استبعاد التحصيل الملغى `reversal`) والمصروف المسجّل مسبقًا: `novaDrawerExpected().expected` طابق `#novaShiftExpected` وطابق `#novaRepMoney` («المتوقع في الدرج») بدقة (`775 === 775`، `735 === 735`، و`395516.06 === 395516.06` في `HEAVY=1`).
- **إقفال الوردية وإعادة الفتح:** عند الإقفال بيتقفل التعديل وتظهر خلاصة الإقفال وزرار «افتح وردية جديدة»، وعند الفتح من جديد بتتصفر خانة المعدود ومفيش أي قيمة قديمة بتترحّل (`countVal: ""`). تم اختبار ذلك بالعربي وبالإنجليزي (`Open shift` / `Expected in drawer` / `Close shift`).
- **العملاء + الولاء + الدفع الآجل/المشترك:** اختفت كل شارات المستوى (`nova-tier-badge`) والنقاط والزيارات والترتيب بيها في الجدول والـ KPIs وتفاصيل العميل (عربي وإنجليزي)، مع استمرار عمل البحث وكشف الحساب والسداد. وفي نافذة الدفع، `#checkoutCreditCust` بيظهر اسم العميل في `credit` و`split` ويختفي في `cash` و`card` (عربي وإنجليزي).
- **المخزون الفارغ والموبايل (390×844) فاتح وغامق:** عمودا «الرصيد» و«أقرب صلاحية» مخفيين على `STOCK LIVE` الفارغ وبيظهروا تلقائيًا بعد استلام أول تشغيلة. صفر `pageerror`، وصفر overflow أفقي (`docOverflow: 0`, `bodyOverflow: 0`) على الموبايل في الثيمين الداكن والفاتح للوردية والفواتير والعملاء والمنتجات.

---

## سجل الاختبارات التي اشتغلت

### عدّت على `19dc2d0`
- `node tools/split-index.mjs --check` → `PASS` (`index.html 69523 bytes, 83 split files`)
- `node tests/perf/size-ratchet.mjs` → `PASS` (`index.html +2.19% <= +5%`, `total JS/CSS +4.13% <= +5%`)
- `node tests/unit/artifact-rcv42.check.mjs` → `ALL PASS`
- `node tests/unit/ahmed-ux-render.check.mjs` → `PASS 13 renderer/action cases`
- `node tests/ux/jobs-batch2.mjs` → `jobs-batch2 PASS`
- `node tests/ux/shift-open.mjs` → `shift-open PASS`
- `NOVA_URL=http://127.0.0.1:4173/ node tests/ux/owner-dashboard.mjs` → `owner-dashboard.mjs passed` (ملاحظة: فشل مرة عشوائيًا على بورت 8765 الافتراضي بـ `NovaCredit` undefined لأن الاختبار بيستخدم `domcontentloaded`، وعدّى مرتين بعدها على 8765 و4173)
- `node tests/unit/owner-dashboard.check.mjs` → `4 passed`
- `node tests/unit/finance-shifts.check.mjs` → `8 tests passed`
- `node tests/ui-invoice-search.mjs` → `PASS`
- `node tests/ui-pos04-returns-cancel.mjs` → `PASS 8 cases`
- `node tests/ui-ux316-customers-search.mjs` → `UX316 passed 2`

### سقطت بسبب متطلبات الدفعة 2 الجديدة (اختبارات قديمة محتاجة تحديث)
- `tests/ui-ux319-customers-detail.mjs` — بيدوّر على `th:has([data-sort="visits"])` اللي اتشال مع تجميد الولاء.
- `tests/ui-ux432-shift-float.mjs` و`tests/ux433-shift-close-browser.mjs` — بيدوّروا على `#novaShiftCount` / `#novaShiftFloat` قبل فتح الوردية.
- `tests/ui-ux434-shift-diff.mjs` — بيدوّر على `[data-page="reports"]` المرئي (مخفي حسب الصلاحيات/الهيكل أو الوردية مقفولة).

### سقطت من قبل (اتأكدنا بتشغيلها على الكوميت السابق `56d6f46`)
- `tests/ux/shift-close.mjs` — بيسقط في سطر 67 على `56d6f46` و`19dc2d0` بنفس الرسالة (`print has shift rows: `).
- `tests/ux/low-stock-filter.mjs` — `#novaLowKpi` مخفي على `STOCK LIVE` في `56d6f46` و`19dc2d0`.
- `tests/ux/stock-missing-quiet.mjs` — 404 console error في `56d6f46` و`19dc2d0`.
- `tests/ui-ux227-invoice-actions.mjs` — خطأ مسار ويندوز في الاختبار نفسه (`D:\D:\...`).
- `tests/ui-ux317-customer-debt.mjs` — بيدوّر على `#btnSaleCustomers` مخفي.

---

## الأدلة والملفات المنشأة

- Probes:
  - `.nova/stress/ux-std/m4/p-qa-b2-perf.mjs`
  - `.nova/stress/ux-std/m4/p-qa-b2-shift-drawer.mjs`
  - `.nova/stress/ux-std/m4/p-qa-b2-invoices.mjs`
  - `.nova/stress/ux-std/m4/p-qa-b2-customers-checkout.mjs`
  - `.nova/stress/ux-std/m4/p-qa-b2-stock-mobile.mjs`
  - `.nova/stress/ux-std/m4/p-qa-b2-extra.mjs`
- مخرجات JSON: `.nova/stress/ux-std/m4/qa/b2-perf-heavy.json`, `b2-perf-light.json`, `b2-shift-drawer.json`, `b2-invoices.json`, `b2-customers-checkout.json`, `b2-stock-mobile.json`, `b2-extra.json`.
