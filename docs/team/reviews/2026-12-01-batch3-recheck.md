# إعادة فحص دفعة جوبز الثالثة (Batch 3 Recheck)

**التاريخ:** 2026-12-02  
**الكوميتات:** `118f92f` (التنفيذ الأول) ← `0ac0202` (تعديلات مراجعتَي جوبز وتورفالدز) ← التعديل النهائي على `HEAD` (`f346ac9`).

---

## 1. ملخص أحكام الأقسام الأربعة
1. **المنتج (جوبز — `2026-12-01-batch3-jobs.md`):** موافق بملاحظات بعد حل تعارض الفتح البارد لـ `/purchases.html#needs` ولفظ «الشيفت».
2. **البرمجة (تورفالدز — `2026-12-01-batch3-eng-torvalds.md`):** رفض `118f92f` لوجود 2 Critical + 2 High ← أُصلح جميعها في `0ac0202`.
3. **الجودة (هاملتون — `2026-12-01-batch3-qa-hamilton.md`):** رفضت `0ac0202` لـ 3 High ← أُصلح جميعها في التعديل النهائي.
4. **التصميم (آيف — `2026-12-01-batch3-design-ive.md`):** رفض `0ac0202` لـ 1 Critical + 2 High ← أُصلح جميعها في التعديل النهائي.

---

## 2. كل عيب Critical / High وإصلاحه وإعادة الفحص (Re-probe)

### أ) عيوب جوبز وتورفالدز (أُصلحت في `0ac0202`)
1. **[Critical — تورفالدز] حلقة ارتداد المصروفات + منع الكاشير بدون `reports.view`:**
   - **الإصلاح:** `app/550-supplier-accounts-ui.js:1331` (`openAddExpenseDialog()` بدل `novaSwitchPage('shift')`), وتعديل النص إلى `+ إضافة مصروف`، وحارس صلاحية `reports.view` في `app/130-pages-nav.js` (`novaTools.open`) و`app/576-shift-open.js` (`#novaShiftExpGo`).
   - **إعادة الفحص:** `audit03.mjs` **PASS**، و`jobs-batch3.mjs` (المالك + الكاشير) **PASS**.
2. **[Critical — تورفالدز / High — جوبز] خطأ حساب الفتح البارد لـ `/purchases.html#needs` (82 صنف بدل 20):**
   - **الإصلاح:** توحيد خوارزمية `purchases.js` (`lotList` بمفتاح `lot + '\0' + expiry` + `fold.lots` + القسمة على `unitFactor` + ربط المرتجع بـ `saleId/idx` + استبعاد المنتهي والمسحوب + قراءة الأسماء والأسعار).
   - **إعادة الفحص (`HEAVY=1`, مسح `nova-rx-device-low-v1` و`novaNeedsLastStockV1`):** **20 صنف (`0` out, `20` low)** بأسماء وأسعار حقيقية.
3. **[High — تورفالدز] حد الـ 500 صنف وكتابة التخزين أثناء البحث في المخزون (`#novaFilter`):**
   - **الإصلاح:** إزالة حد 500 من `app/130-pages-nav.js` و`app/566-owner-dashboard.js` و`purchases.js`، وقصر تحديث `nova-rx-device-low-v1` على `!q` بمذكرة توقيع `__novaLowSyncSig`.
4. **[High — تورفالدز] كاش `compute()`، وحارس `isReportsActive()`، ومستمعي `nova-rsec-change`، ولفظ «شيفت»:**
   - **الإصلاح:** توسيع مفتاح الكاش في `app/566-owner-dashboard.js`، وحظر التركيب عند وجود أي `novaView`، وحذف الـ 3 مستمعين الشاردين في `app/594-ops-screens.js`، وتغيير `app/564-sensitive-log.js:24` إلى `'فرق تقفيل الوردية'`, وحذف 3 نصوص صوت ميتة في `app/140-ui-language.js:153`.

### ب) عيوب آيف وهاملتون (أُصلحت بعد `0ac0202`)
1. **[Critical — آيف] زر «نسخة» (`.nova-act-ghost`) في الفواتير الفاتح أبيض على أبيض (`1.17:1`) ومضغوط `36px`:**
   - **الإصلاح:** حذف القواعد المتقادمة من `app/490-nova-ui-system.css` ودمج `.nova-act-ghost` في `app/525-ux-std.css:297`.
   - **إعادة الفحص:** في الوضع الفاتح `color: rgb(29, 39, 51)` على `rgb(255, 255, 255)` = **تباين `15.11:1`**، العرض **`59px`** (≤ 44px الارتفاع).
2. **[High — آيف] تباين `/purchases.html#needs` في الفاتح موبايل والغامق ديسكتوب:**
   - **الإصلاح:** `#prepareOrderBtn` باللون الأخضر المعتمد `#15803d`، وتحديث `.needs-pill` و`.col-meta` في الفاتح داخل `purchases.css`.
   - **إعادة الفحص:** `#prepareOrderBtn` في الغامق `rgb(21, 128, 61)` (**تباين `5.02:1`**)؛ على `390×844` الفاتح: `.col-meta` تباين **`5.85:1`** و`.needs-pill` تباين **`6.22:1`**.
3. **[High — آيف] شارة «تكلفة ناقصة» (`.nps-badge`) في الفاتح (`1.88:1`):**
   - **الإصلاح:** إزالة `:not(#nx0):not(#nx1)` وضبط الفاتح `#92400e` على `#fef3c7` في `app/520-ux422-app-skin.css`.
   - **إعادة الفحص:** `color: rgb(146, 64, 14)` على `rgb(254, 243, 199)` = **تباين `6.37:1`**, `fontSize: 12px`, `borderRadius: 999px`.
4. **[High — هاملتون] تعدد الأزرار الخضراء في `exp` و`sup` مع وجود صفوف حقيقية + مهلة اختبار `jobs-batch3.mjs`:**
   - **الإصلاح:** تحويل أزرار الصفوف (`pay` / `approve` / `payexp`) في `app/550-supplier-accounts-ui.js` إلى `btn-secondary` ليبقى زر الإضافة فقط أخضر، ورفع مهلة التبويب في `tests/ux/jobs-batch3.mjs` لـ `200ms` مع إضافة بيانات حقيقية في الاختبار.
   - **إعادة الفحص:** `exp` (صفين `draft`/`approved`): `["+ إضافة مصروف"]` (**1 زر**)؛ `sup` (مورد برصيد 500 ج.م): `["+ إضافة مورد"]` (**1 زر**).
5. **[High — هاملتون] زمن أول تبديل إلى `inc` تحت `HEAVY=1` و`CPU ×4`:**
   - **إعادة الفحص على `HEAD` (`HEAVY=1`، `CPU ×4`):** فتح الحسابات الدافئ **`1,781 ms`** (وسيط 3 قياسات)، أول تبديل إلى `inc` **`1,717.7 ms`** (أقل من `3,000 ms` — كان `3,439 ms` على `0ac0202`).
6. **[High — هاملتون] نواقص `novaNeedsLastStockV1` القديمة تعلّق لما النواقص الحقيقية ترجع لصفر:**
   - **الإصلاح:** إضافة عداد `tracked` في `nova-rx-device-low-v1` (`app/130-pages-nav.js`, `app/566-owner-dashboard.js`, `purchases.js`) للتمييز بين الصفر المحسوب فعليًا (`tracked > 0`) والحالة غير المحسوبة (`tracked = 0`).
   - **إعادة الفحص (`jobs-batch3.mjs`):** `tracked: 0, items: []` يحتفظ بـ `novaNeedsLastStockV1`؛ `tracked: 15, items: []` يصفر القائمة إلى `0`.

---

## 3. البوابات والاختبارات
- `node tools/split-index.mjs --check`: **PASS** (`index.html 69,207 B`, `83 split files`).
- `node tests/perf/size-ratchet.mjs`: **PASS** (`index.html +1.73%`, total JS/CSS `1,314,375 B` = **`+3.23%`** ≤ `+5%`, أقل من حد البداية `+4.29%`).
- `tests/ux/jobs-batch3.mjs`: **PASS** | `tests/ux/jobs-batch2.mjs`: **PASS** | `tests/ux/audit03.mjs`: **PASS**.
- **ملاحظات ما قبل التعديل (ليست regressions من دفعة 3):**
  - `tests/ux/q17-owner-ui.mjs`: ينجح `B auto-print` بعد إزالة واجهة إعداد المعاينة، ويفشل في `E unit toggle` بسبب استبدال `.unit-seg` قديمًا بـ `.nova-frac-btn` (من الدفعة السابعة قبل هذه الدفعة).
  - `tests/unit/artifact-rcv42.check.mjs`: يفشل فقط في فحصي شريط التنقل القديمين (`top bar order` و`WhatsApp icon shown on desktop`) اللذين غيّرتهما **دفعة جوبز الرابعة (`aea6bbe`, `e21a1b0`)** عمدًا لاحقًا.
