// LEGACY-IMPORT: the opening import reads what old pharmacy programs export: Excel .xlsx, Windows-Arabic CSV, extra columns,
// Arabic header names, zero-stock items, month-only expiry dates. Rows with problems are listed and skipped, never guessed.
import assert from 'node:assert/strict';
import { previewCsv, normalizeExpiry, mapHeaders, readFile, xlsxToText } from '../../opening-stock-import.mjs';
import { makeXlsx } from '../helpers/make-xlsx.mjs';

// headers: Arabic spellings, a real barcode beats an internal code, unknown columns skipped
{
  const m = mapHeaders(['م', 'كود الصنف', 'إسم الصنف', 'الباركود', 'سعر البيع', 'سعر الشراء', 'الرصيد', 'تاريخ الإنتهاء', 'الشركة']);
  assert.deepEqual(m.fields, ['', '', 'name', 'barcode', 'price', 'cost', 'stock', 'expiry', '']);
  assert.deepEqual(m.ignored, ['م', 'كود الصنف', 'الشركة']);
}
// expiry formats
for (const [v, want] of [['2027-05-31', '2027-05-31'], ['2027/5/3', '2027-05-03'], ['31/05/2027', '2027-05-31'], ['3-5-2027', '2027-05-03'], ['31.5.27', '2027-05-31'],
  ['05/2027', '2027-05-31'], ['2028-02', '2028-02-29'], ['46538', '2027-05-31'], ['٣١/٠٥/٢٠٢٧', '2027-05-31'], ['31/05/2027 00:00', '2027-05-31']]) assert.equal(normalizeExpiry(v), want, v);
for (const v of ['31/13/2027', 'next year', '2027']) assert.throws(() => normalizeExpiry(v), /EXPIRY/, v);

// a realistic old-program export
const sheet = [
  ['م', 'كود الصنف', 'اسم الصنف', 'الباركود', 'سعر البيع', 'سعر الشراء', 'الرصيد', 'تاريخ الانتهاء', 'الشركة'],
  [1, 'A-17', 'بنادول اكسترا 24 قرص', 6221234567890, 54.5, 41.125, 12, '06/2027', 'GSK'],
  [2, 'A-18', 'كونجستال 20 قرص', 6221234567891, 33, 25, 0, '', 'سيديكو'],
  [3, 'A-19', 'اوجمنتين 1 جم', 6221234567892, 120, 95, 3, 46538, 'GSK'],
  [4, 'A-20', 'صنف بدون باركود', '', 10, 5, 2, '2027-01-01', ''],
  [5, 'A-21', 'صنف صلاحيته غلط', 6221234567893, 10, 5, 2, 'قريب', ''],
  ['', '', '', '', '', '', '', '', '']
];
{
  const text = await xlsxToText(makeXlsx(sheet));
  const r = await previewCsv(text);
  assert.deepEqual(r.ignored, ['م', 'كود الصنف', 'الشركة']);
  assert.equal(r.rows.length, 3, 'three good rows');
  const [a, b, c] = r.rows;
  assert.equal(a.barcode, '6221234567890'); assert.equal(a.name, 'بنادول اكسترا 24 قرص'); assert.equal(a.price, 54.5); assert.equal(a.cost, 41.13); assert.equal(a.stock, 12); assert.equal(a.expiry, '2027-06-30');
  assert.equal(b.stock, null, 'zero stock = catalog only'); assert.equal(b.expiry, '');
  assert.equal(c.expiry, '2027-05-31', 'Excel day number');
  assert.deepEqual(r.issues.map((i) => [i.row, i.code]), [[5, 'BARCODE_REQUIRED'], [6, 'EXPIRY_FORMAT']], 'bad rows listed with their sheet row');
}
// readFile: xlsx by its bytes, Windows-1256 CSV, UTF-8 CSV, old .xls refused
{
  const asFile = (name, bytes) => ({ name, arrayBuffer: async () => bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) });
  const x = await readFile(asFile('stock.xlsx', makeXlsx(sheet)));
  assert.match(x, /بنادول اكسترا/);
  // "الاسم,الباركود,السعر\nبنادول,622,10" in Windows-1256
  const ar = { 'ا': 0xc7, 'ل': 0xe1, 'س': 0xd3, 'م': 0xe3, 'ب': 0xc8, 'ر': 0xd1, 'ك': 0xdf, 'و': 0xe6, 'د': 0xcf, 'ع': 0xda, 'ن': 0xe4 };
  const enc = (s) => Uint8Array.from([...s].map((ch) => ar[ch] ?? ch.charCodeAt(0)));
  const t = await readFile(asFile('old.csv', enc('الاسم,الباركود,السعر\nبنادول,622,10\n')));
  const r = await previewCsv(t);
  assert.equal(r.rows.length, 1); assert.equal(r.rows[0].name, 'بنادول'); assert.equal(r.rows[0].price, 10);
  assert.equal(await readFile(asFile('a.csv', new TextEncoder().encode('name,barcode,price\nA,1,2'))), 'name,barcode,price\nA,1,2');
  await assert.rejects(readFile(asFile('old.xls', Uint8Array.from([0xd0, 0xcf, 0x11, 0xe0, 0xa1, 0xb1, 0x1a, 0xe1]))), /XLS_OLD_FORMAT/);
}
// the original strict cases still hold
{
  const r = await previewCsv('الاسم,الباركود,السعر,الكمية\nأ,123,10,5\n');
  assert.equal(r.issues[0].code, 'STOCK_EXPIRY_COLUMNS', 'stock needs an expiry column');
  const r2 = await previewCsv('foo,bar\n1,2\n');
  assert.equal(r2.issues[0].code, 'HEADERS');
  const r3 = await previewCsv('الاسم,الباركود,السعر,الكمية,الصلاحية\nأ,123,10,2.5,2030-01-01\n');
  assert.equal(r3.issues[0].code, 'QUANTITY_INTEGER', 'part boxes are not guessed');
}
console.log('backend-legacy-import: OK');
