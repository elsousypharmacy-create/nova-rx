# 2026-12-07 — SALE-CLEAN (sale screen keeps only what is used): review and fixes

Owner, 2026-12-07: approved removing «تعليق» / «فاتورة جديدة», quantity left + delete far left, «هل عندك تعديلات تانيه… أي حاجة مش
هنستعملها ملهاش لازمة», logo/pharmacy name out, top-bar groups on the page lines, «الوردية» out of the top bar → «نفذ ع طول».
Owner reverses his own earlier decisions here: QTY-AFTER-ITEM (2026-12-05: qty right after the name) and Q21 («الوردية» its own entry).

Done (wide screens ≥1200 unless noted): rail without the two tiles / invoice number / «الأصناف · القطع» (card only with a discount) / the
empty strip above «خصم»; orange «الوردية مقفولة — افتحها» when the shift is closed; table item | total | qty | ✕, no price column
(«13.50 × 2» under the total); unit button only on items that can be split (all widths); no undo toast on add (Ctrl+Z works); search
results without barcode / «الرصيد غير معروف» / repeated strength line (all widths); «⋯»: no «تحديث التطبيق» / empty «ملاحظات التسليم»,
new «تعليق الفاتورة», «الوردية», «بحث في الصفحات والأدوات (Ctrl+K)»; top bar: no logo/name/dot (the dot was static, never the
connection), no search icon, no «الوردية» tab; tools start at the rail edge; الحسابات has «الوردية» first; the shift page lights الحسابات.

## Engineering + QA (Torvalds + Hamilton, one independent session) — FIX FIRST → fixed
1. availableUnits per line per render (store parse + catalog scan) → cached per product, cleared on `nova-catalog` / `storage`. FIXED.
2. «price × qty» shown with a discount / strip rounding; discount column always hidden → note only when it adds up exactly; the discount column comes back when a line has one. FIXED.
3. Silent undo: Ctrl+Z in a field with text undid the cart → Ctrl+Z inside a text field with a value is left to the field. FIXED.
4. Shift entry / note read the role once → follow `nova-nav-roles`. FIXED.
5. Tools «⋯» item depended on an id set by a timer → `id="novaToolsTab"` in index.html. FIXED.
6. Tablet lost «الأصناف · القطع» → the row stays below 1200. FIXED.
