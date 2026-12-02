// Batch 5 Item 3 verification:
// O1: First visit online -> SW ready -> offline reload /, /?refresh=12345, /purchases.html#needs, /emergency-sales.html (0 ERR_FAILED)
// O2: Archive 2,200 invoices with corrupt oldest entry + recent return -> isolates corrupt, skips locked, archives eligible; concurrent ensure() race
// O3: Full-backup restore without archive clears IndexedDB (0 split-brain); replaceAll failure rolls back localStorage intact
// O4: Emergency sales QuotaExceededError on save -> 0 pageerrors, clear Arabic warning, JSON + PDF download still fire
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.webmanifest': 'application/manifest+json'
};
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
  if (p === '/') p = '/index.html';
  const f = path.resolve(ROOT, '.' + p);
  if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) { res.writeHead(404).end(); return; }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' });
  fs.createReadStream(f).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}/`;
const snapshot = fs.readFileSync(path.join(ROOT, 'data/emergency-stock.json'), 'utf8');
const csvPath = path.join(ROOT, 'tests/fixtures/emergency/snapshot-sample.csv');

let fail = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };
const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH || undefined, args: ['--no-sandbox'] });

try {
  // === O1: First-visit online -> SW ready -> offline reload /, /?refresh=..., /purchases.html, /emergency-sales.html ===
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, serviceWorkers: 'allow' });
    await ctx.route('**/*', r => {
      const q = r.request(), u = q.url();
      if (u.includes('/emergency/stock.json')) return r.fulfill({ status: 200, contentType: 'application/json', body: snapshot });
      return (q.method() === 'GET' || q.method() === 'HEAD') && (u.startsWith(BASE) || u.startsWith('data:')) ? r.continue() : r.abort();
    });
    const page = await ctx.newPage();
    const errs = [], netFail = [];
    page.on('pageerror', e => errs.push(e.message));
    page.on('requestfailed', req => {
      if (req.url().startsWith(BASE) && !/\/api\//.test(req.url())) netFail.push(req.url() + ' ' + (req.failure()?.errorText || 'fail'));
    });

    await page.goto(BASE, { waitUntil: 'load' });
    await page.evaluate(() => navigator.serviceWorker.ready);
    await ctx.setOffline(true);

    // 1) Offline reload /
    await page.reload({ waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#mainSearchInput');
    // 2) Offline /?refresh=12345 (Refresh App button URL)
    await page.goto(BASE + '?refresh=12345', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#mainSearchInput');
    // 3) Offline /purchases.html#needs
    await page.goto(BASE + 'purchases.html#needs', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => !!document.getElementById('panelNeeds'));
    // 4) Offline /emergency-sales.html
    await page.goto(BASE + 'emergency-sales.html', { waitUntil: 'domcontentloaded' });
    await page.waitForSelector('#bMake');

    ok(netFail.length === 0 && errs.length === 0,
      `O1 offline navigation across /, /?refresh=, /purchases.html, /emergency-sales.html: netFail=${JSON.stringify(netFail)} errs=${JSON.stringify(errs)}`);
    await ctx.close();
  }

  // === O2 & O3: Archive head-of-line isolation, ensure() race, full-backup IDB clear & atomic rollback ===
  {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, serviceWorkers: 'block' });
    await ctx.route('**/*', r => {
      const q = r.request(), u = q.url();
      return q.method() === 'GET' && (u.startsWith(BASE) || u.startsWith('data:') || u.startsWith('blob:')) ? r.continue() : r.abort();
    });
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', e => errs.push(e.message));
    await page.goto(BASE, { waitUntil: 'load' });
    await page.evaluate(async () => { if (window.novaLazy && window.novaLazy.load) await window.novaLazy.load(); });
    await page.waitForFunction(() => window.novaArchive && window.novaArchive.available && window.novaFullBackup && window.novaSales && window.novaStock);

    // Seed 2,200 old invoices (3 days ago) + 1 corrupt oldest entry + 1 old invoice with recent return
    const o2 = await page.evaluate(async () => {
      const now = Date.now(), threeDaysAgo = new Date(now - 3 * 86400000).toISOString();
      const sales = [];
      for (let i = 0; i < 2200; i++) {
        sales.push({
          id: 'SA-' + i, number: 'SA-' + i, at: threeDaysAgo, payment: 'cash', status: 'final',
          total: 20, subtotal: 20, discount: 0, vat: 0,
          lines: [{ name: 'P', barcode: 'B1', unit: 'box', unitFactor: 1, price: 20, qty: 1 }]
        });
      }
      // Put a recent-return block near oldest AND a corrupt record at the VERY oldest tail
      const lockId = 'SA-2198';
      sales.push({ id: 'CORRUPT-TAIL', number: 'BAD', at: 'not-a-date', total: 0 });
      localStorage.setItem('nova-rx-sales-v1', JSON.stringify(sales));
      localStorage.setItem('nova-rx-returns-v1', JSON.stringify([
        { id: 'RET-LOCK', saleId: lockId, at: new Date(now - 60000).toISOString(), amount: 20, lines: [{ idx: 0, qty: 1 }] }
      ]));
      localStorage.setItem('nova-rx-lots-v1', JSON.stringify([{ key: 'B1', lot: 'L1', expiry: '2028-01-01', qty: 3000, cost: 10 }]));
      const moved = await window.novaArchive.run();
      const hotLeft = JSON.parse(localStorage.getItem('nova-rx-sales-v1') || '[]');
      const archCount = await window.novaArchive.count();

      // Test concurrent ensure() calls: later narrower call vs wider earlier call
      const p1 = window.novaArchive.ensure(now - 7 * 86400000);
      const p2 = window.novaArchive.ensure(now - 30 * 86400000);
      await Promise.all([p1, p2]);
      const fromAfterRace = window.novaArchive.cache.from;
      const targetDay30 = now - 30 * 86400000;

      return {
        moved,
        hotLen: hotLeft.length,
        hasCorruptInHot: hotLeft.some(x => x && x.id === 'CORRUPT-TAIL'),
        keptLocked: hotLeft.some(x => x && x.id === lockId),
        archCount,
        raceOk: fromAfterRace <= targetDay30 + 1000
      };
    });
    ok(o2.moved === 201 && o2.hotLen === 2000 && !o2.hasCorruptInHot && o2.keptLocked && o2.archCount === 201 && o2.raceOk,
      `O2 archive head-of-line & ensure race: ${JSON.stringify(o2)}`);

    // O3a: Restore backup strictly WITHOUT payload.archive -> must wipe IndexedDB archive (archAfter === 0)
    const o3a = await page.evaluate(async () => {
      const res = await window.novaFullBackup.create('pass1234');
      const txt = await res.blob.text();
      // Generate a backup with payload.archive completely absent (dump returns null), while IDB still holds 201 rows
      const origDump = window.novaArchive.dump;
      window.novaArchive.dump = () => Promise.resolve(null);
      const noArchRes = await window.novaFullBackup.create('pass1234');
      const noArchTxt = await noArchRes.blob.text();
      window.novaArchive.dump = origDump;
      const beforeCnt = await window.novaArchive.count();
      await window.novaFullBackup.restore(noArchTxt, 'pass1234');
      const afterCnt = await window.novaArchive.count();
      return { beforeCnt, afterCnt, fullHadArchive: JSON.parse(txt).kind === 'full' };
    });
    ok(o3a.beforeCnt === 201 && o3a.afterCnt === 0 && o3a.fullHadArchive,
      `O3a backup restore without archive clears IDB cleanly: ${JSON.stringify(o3a)}`);

    // O3b: Restore with replaceAll failure must reject and roll back localStorage intact
    const o3b = await page.evaluate(async () => {
      localStorage.setItem('nova-rx-sentinel', 'KEEP-ME');
      const res = await window.novaFullBackup.create('pass1234');
      const txt = await res.blob.text();
      localStorage.setItem('nova-rx-sentinel', 'CURRENT-STATE');
      const orig = window.novaArchive.replaceAll;
      window.novaArchive.replaceAll = () => Promise.reject(new Error('idb-fail'));
      let rejected = false;
      try { await window.novaFullBackup.restore(txt, 'pass1234'); } catch (e) { rejected = e && e.code === 'archive-restore-failed'; }
      window.novaArchive.replaceAll = orig;
      return { rejected, sentinelAfter: localStorage.getItem('nova-rx-sentinel') };
    });
    ok(o3b.rejected && o3b.sentinelAfter === 'CURRENT-STATE',
      `O3b archive replaceAll failure rolls back LS atomically: ${JSON.stringify(o3b)}`);

    ok(errs.length === 0, `O2/O3 pageerrors=${errs.length} (${errs.join('; ')})`);
    await ctx.close();
  }

  // === O4: Emergency sales QuotaExceededError -> 0 pageerrors + warning + JSON/PDF downloads ===
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true, serviceWorkers: 'block' });
    await ctx.route('**/*', r => {
      const q = r.request(), u = q.url();
      if (u.includes('/emergency/stock.json')) return r.abort();
      return q.method() === 'GET' && (u.startsWith(BASE) || u.startsWith('data:') || u.startsWith('blob:')) ? r.continue() : r.abort();
    });
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', e => errs.push(e.message));
    await page.goto(BASE + 'emergency-sales.html', { waitUntil: 'load' });
    await page.setInputFiles('#file', csvPath);
    await page.waitForSelector('#dataMsg:has-text("تم تحميل 4")');
    await page.click('#nSell');
    await page.fill('#who', 'أحمد');
    await page.fill('#q', 'بانادول');
    await page.waitForSelector('[data-add="0"]');
    await page.click('[data-add="0"]');

    await page.evaluate(() => {
      const orig = Storage.prototype.setItem;
      Storage.prototype.setItem = function (k, v) {
        if (k === 'novaEmergencyQueue' || k === 'novaEmergencyDraft') throw new DOMException('QuotaExceededError', 'QuotaExceededError');
        return orig.call(this, k, v);
      };
    });

    const dls = [];
    page.on('download', d => dls.push(d.suggestedFilename()));
    await page.click('#bMake');
    await page.waitForSelector('#msg:has-text("تم تنزيل الـPDF")', { timeout: 10000 });
    await page.waitForTimeout(200);
    const msg = await page.locator('#msg').innerText();
    ok(errs.length === 0 && /ممتلئة/.test(msg) && dls.some(n => n.endsWith('.json')) && dls.some(n => n.endsWith('.pdf')),
      `O4 emergency quota fallback: errs=${JSON.stringify(errs)} dls=${JSON.stringify(dls)} msg="${msg}"`);
    await ctx.close();
  }
} finally {
  await browser.close();
  server.close();
}

console.log(fail ? `FAILED: ${fail}` : 'ALL PASS');
process.exit(fail ? 1 : 0);
