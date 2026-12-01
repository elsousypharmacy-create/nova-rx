# إعادة التحقق بعد إصلاحات الدفعة الثانية — 1 ديسمبر 2026

> بعد مراجعة الكوميت `19dc2d0` من الأقسام الأربعة المستقلة (`jobs`، `qa-hamilton`، `eng-torvalds`، `design-ive`)، تم إصلاح كل عيوب الـ **High** (وعلى رأسها عيوب التطابق المالي والتباين والاختبارات) مع تنظيف الكود الميت، وإعادة بناء `assets/` و`worker/live/nova-rx-preview.rcv42.js` وإعادة تشغيل نفس الـ probes والاختبارات.

## ملخص الإصلاحات المنفذة
1. **تطابق أول وردية (`app/576-shift-open.js:104-135` — Hamilton H1, Torvalds H1, Jobs H3):**
   - إزالة شرط `hadPriorClosings` لإعادة رسم شاشة الوردية عند الفتح من أي حالة عبر `window.novaSwitchPage('reports', 'shift')`، ومن ثَمّ عزل أي مبيعات قبل الفتح وتطابق `#novaShiftExpected` مع `novaDrawerExpected()` والحسابات (`500.00 === 500.00`).
   - ضبط `st.openedAt = Math.max(Date.now(), lastAt + 1)` لتفادي الفشل الصامت عند `lastClosing.at >= Date.now()`.
2. **تحديث الدرج فورًا عند تسجيل مصروف من الوردية (`app/548-nova-providers.js:22` — Hamilton H2):**
   - توسيع محدد التاب النشط ليشمل `.nova-tab.active[data-page="shift"]`؛ إضافة مصروف `45.00` من `#nseAdd` يحدّث `#novaShiftExpected` فورًا (`780.00 → 735.00`).
3. **زرار أخضر واحد بعد الإقفال + تنظيف الكود الميت (`app/576-shift-open.js`, `app/566-owner-dashboard.js` — Jobs H2, Torvalds M1):**
   - عدم إظهار `#novaShiftOpenBtn` في `#novaShiftOpenBox` طالما `#novaShiftSummary` (الذي يحمل `#novaShiftOpenNew`) ظاهر، واستبدال `#79c9eb` بـ `var(--nx-accent, #79c9eb)`.
   - حذف ~71 سطر من حساب الدرج القديم المكرر في `computeSalesAndCash` داخل `app/566-owner-dashboard.js` مع حارس `isReportsActive()` عندما `data-nova-view="shift"`.
4. **تباين `#checkoutCreditCust` في الوضع الفاتح وتداخل شرائح المخزون على 390px (`app/120-pos-core.js`, `app/170-inventory-chips.css` — Jobs H1, Ive H1 & H2):**
   - استبدال `color:#79c9eb` بـ `color:var(--nx-accent,#0b6ea8)` في `#checkoutCreditCust`.
   - السماح بـ `flex-wrap:wrap` لـ `.nova-stock-chips` على `@media(max-width:640px)` لمنع تداخل عداد «قريب الانتهاء» مع «مراقب».
   - تعديل شريط `.nova-shift-acts` المثبت على الموبايل ليستخدم `var(--nx-bg-panel)` وتقليص الحشو في `#novaShiftClose[data-shift-state="closed"]`.
5. **المخزون والفواتير والاختبارات (`app/130-pages-nav.js`, `app/140-ui-language.js`, `tests/`):**
   - توحيد فلتر `نواقص` على `STOCK LIVE` ليشمل الرصيد `<= 0`، وحساب `showStockCol`/`showExpCol` والترتيب (`الرصيد`/`السعر`) على كامل `filteredList`.
   - إظهار شريط فترات الفواتير (`perBar`) عند وجود أرشيف IndexedDB فقط عبر `novaArchive.count()`، وتوسيع البحث عند الضغط على «اليوم» ليجلب القديم ثم يرجع لليوم عند المسح، وعرض رسالة «مفيش فواتير النهارده» مع زر «اعرض كل الفواتير».
   - تسريع `isShiftView` عبر استدعاء `novaDrawerExpected()` مباشرة بدون حلقات `toDateString()`، وتحديث اختبارات `shift-open.mjs` و`q21-simplify.mjs` و`ui-ux319-customers-detail.mjs` وتوسيع `tests/ux/jobs-batch2.mjs`.

## نتائج إعادة التشغيل والتحقق
- `node tools/split-index.mjs --check`: **PASS** (`index.html 69523 bytes, 83 split files`).
- `node tests/perf/size-ratchet.mjs`: **PASS** (`index.html +2.19%`, `total JS/CSS = 1,327,905 B / +4.29%` تحت سقف `+5%`).
- `node tests/unit/artifact-rcv42.check.mjs`: **ALL PASS**.
- اختبارات الوحدة والواجهات (`10/10 PASS`): `ahmed-ux-render.check.mjs` (13), `ux12-13-checkout.check.mjs`, `owner-dashboard.check.mjs` (4), `jobs-batch2.mjs`, `shift-open.mjs`, `q21-simplify.mjs`, `ui-ux319-customers-detail.mjs` (2), `owner-dashboard.mjs`, `ui-invoice-search.mjs`, `ui-pos04-returns-cancel.mjs` (8).
- إعادة تشغيل الـ probes الرسمية لهاميلتون (`.nova/stress/ux-std/m4/`):
  - `b2-shift-drawer.json`: `A_preShiftSaleThenFirstOpen` (`500.00 === 500`), `B_mathAndDrawerExpense` (`afterExpImmediateOnShift: 735.00`), `errors: []`.
  - `b2-invoices.json`: `searchAfterClickingTodayPill` (`byCustomer: 1, byPhone: 1, byItem: 1`), `allArchivedZeroToday` (`hasPerBar: true`), `errors: []`.
  - `b2-stock-mobile.json` + `b2-extra.json`: `prodLowChip: "2" === dashLow.count: 2` (مع صنف رصيده `0`)، ترتيب `الرصيد` يسبق القيم الرقمية عن `—`، وبقاء عمودي الرصيد والصلاحية مع ترتيب السعر.
  - `HEAVY=1` (`b2-perf-heavy.json`، 1,393 فاتورة / 4,378 صنف): الفواتير `278ms` دافئ 1x / `2,847ms` 4x؛ الوردية `200ms` بارد و`298ms` دافئ 1x / `1,781ms` 4x.
- فحص تداخل شرائح المخزون على `390x844`: `overlap: false`.
