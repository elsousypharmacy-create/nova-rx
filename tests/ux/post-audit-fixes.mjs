// Post-audit verification (Design Committee + QA Hamilton + Owner Prominent WhatsApp)
// Verifies all Critical & High fixes from 2026-12-02 post-audit reports.
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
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
  else if (p === '/purchases') p = '/purchases.html';
  const f = path.resolve(ROOT, '.' + p);
  if (!f.startsWith(ROOT + path.sep) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) {
    res.writeHead(404).end();
    return;
  }
  res.writeHead(200, { 'content-type': TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control': 'no-store' });
  fs.createReadStream(f).pipe(res);
});
await new Promise(r => server.listen(0, '127.0.0.1', r));
const BASE = `http://127.0.0.1:${server.address().port}/`;

let fail = 0;
const ok = (c, m) => { console.log((c ? 'PASS ' : 'FAIL ') + m); if (!c) fail++; };

const browser = await chromium.launch({
  executablePath: process.env.CHROME_PATH || undefined,
  args: ['--no-sandbox']
});

try {
  // === 1. Desktop 1366x768 ===
  {
    const ctx = await browser.newContext({ viewport: { width: 1366, height: 768 }, serviceWorkers: 'block' });
    const extRequests = [];
    await ctx.route('**/*', r => {
      const q = r.request();
      const u = q.url();
      if (!u.startsWith(BASE) && !u.startsWith('data:') && !u.startsWith('blob:')) extRequests.push(u);
      return (q.method() === 'GET' && (u.startsWith(BASE) || u.startsWith('data:'))) ? r.continue() : r.abort();
    });
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', e => errs.push(e.message));
    await page.addInitScript(() => {
      if (!sessionStorage.getItem('__pa_init')) {
        localStorage.clear();
        sessionStorage.setItem('__pa_init', '1');
        localStorage.setItem('nova-rx-language', 'ar');
        localStorage.setItem('nova-rx-shift-v1', JSON.stringify({ float: 200, openedAt: Date.now() - 3600e3, openedBy: 'صيدلي' }));
      }
      window.print = () => {};
    });

    await page.goto(BASE, { waitUntil: 'load' });
    await page.waitForFunction(() => window.novaStock && window.novaSales && window.novaSwitchPage);

    // T1 (QA Critical): Checkout on demo item WITH NO LOTS (RKEY fix)
    await page.fill('#mainSearchInput', 'بانادول');
    await page.waitForSelector('#suggestionsBox .suggestion-item', { timeout: 5000 });
    await page.locator('#suggestionsBox .suggestion-item').first().click();
    await page.waitForSelector('#btnCheckout:not([disabled])', { timeout: 5000 });
    await page.click('#btnCheckout');
    await page.locator('[data-skip-customer], #btnCheckoutSkipCustomer').first().click({ timeout: 2000 }).catch(() => {});
    await page.waitForSelector('#checkoutModal.active', { timeout: 5000 });
    const modalActive = await page.locator('#checkoutModal.active').count();
    await page.click('#btnConfirmPayment');
    await page.waitForFunction(() => window.novaSales.list().length >= 1, null, { timeout: 5000 });
    ok(modalActive === 1 && (await page.evaluate(() => window.novaSales.list().length)) >= 1,
      'T1 Checkout opens and completes on brand-new device item with ZERO lots (RKEY fixed)');
    await page.keyboard.press('Escape');

    // T2 (Owner Prominent WhatsApp on / 1366): visible, non-green, with واتساب label, NOT in ⋯
    const waDesk = await page.evaluate(() => {
      const w = document.getElementById('novaWaBtn');
      const r = w ? w.getBoundingClientRect() : null;
      const cs = w ? getComputedStyle(w) : null;
      const inMore = !!document.querySelector('#novaSaleMoreMenu .ux-wa-item');
      return {
        visible: !!(r && r.width > 40 && r.height >= 34 && cs.display !== 'none'),
        text: (w?.textContent || '').trim(),
        bg: cs ? cs.backgroundColor : '',
        inMore
      };
    });
    ok(waDesk.visible && waDesk.text.includes('واتساب') && waDesk.bg !== 'rgb(21, 128, 61)' && !waDesk.inMore,
      'T2 Desktop prominent WhatsApp pill visible with "واتساب", non-green, and omitted from ⋯ (' + JSON.stringify(waDesk) + ')');

    // T3 (QA High): Accounts -> الفلوس share button NOT occluded under gear + Accounts sidebar active distinct in dark & light
    await page.evaluate(() => window.novaSwitchPage('reports'));
    await page.waitForSelector('.rep-secs .nx-item', { timeout: 5000 });
    await page.evaluate(() => window.NovaTheme.set('dark'));
    await page.waitForTimeout(220);
    const darkRail = await page.evaluate(() => {
      const a = document.querySelector('.rep-secs .nx-item.active');
      const i = document.querySelector('.rep-secs .nx-item:not(.active)');
      return { aBg: getComputedStyle(a).backgroundColor, iBg: getComputedStyle(i).backgroundColor, aColor: getComputedStyle(a).color };
    });
    await page.evaluate(() => window.NovaTheme.set('light'));
    await page.waitForTimeout(220);
    const lightRail = await page.evaluate(() => {
      const a = document.querySelector('.rep-secs .nx-item.active');
      return { aBg: getComputedStyle(a).backgroundColor, aColor: getComputedStyle(a).color };
    });
    ok(darkRail.aBg !== darkRail.iBg && lightRail.aColor === 'rgb(11, 79, 120)',
      'T3 Accounts sidebar active distinct in dark & >=7:1 contrast in light (' + JSON.stringify({ darkRail, lightRail }) + ')');

    await page.locator('.rep-secs [data-rep-sec="money"], .rep-secs .nx-item:has-text("الفلوس")').first().click().catch(() => {});
    await page.waitForSelector('#novaRepMoney .rep-share-btn', { timeout: 5000 });
    const shareHit = await page.evaluate(() => {
      const btn = document.querySelector('#novaRepMoney .rep-share-btn');
      const r = btn.getBoundingClientRect();
      const topEl = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
      return { top: Math.round(r.top), hitIsShare: topEl === btn || btn.contains(topEl), hitTag: topEl?.className };
    });
    ok(shareHit.hitIsShare && shareHit.top > 50,
      'T4 Accounts Money share button is not occluded by Settings gear (' + JSON.stringify(shareHit) + ')');

    // T5 (QA Medium): Stock/Customers nx-i not occluded behind #novaFilter
    await page.evaluate(() => window.novaSwitchPage('products'));
    await page.waitForSelector('#novaFilter', { timeout: 5000 });
    const nxiVisible = await page.evaluate(() => {
      const btn = document.querySelector('#novaPageView .nova-inv-tools > button.nx-i');
      return !btn || getComputedStyle(btn).display === 'none';
    });
    ok(nxiVisible, 'T5 No occluded 24px nx-i sits behind #novaFilter in Stock/Customers');

    // T6 (QA High Speed): Settings under CPU x4 opens < 3000ms
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
    const setMs = await page.evaluate(() => new Promise(resolve => {
      const t0 = performance.now();
      document.querySelector('.nova-tab[data-page="settings"]').click();
      requestAnimationFrame(() => requestAnimationFrame(() => resolve(Math.round(performance.now() - t0))));
    }));
    await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
    ok(setMs < 3000, 'T6 Settings renders under CPU x4 in < 3000ms (' + setMs + 'ms)');

    // T7 (/purchases desktop): #load & #tileDraftsBtn have SVG icons, topbar order, WA link
    await page.goto(BASE + 'purchases?standalone=1', { waitUntil: 'load' });
    await page.waitForSelector('#load svg, #tileDraftsBtn svg', { timeout: 8000 });
    const purCheck = await page.evaluate(() => {
      const navLinks = [...document.querySelectorAll('.nova-topbar nav > a')].map(a => a.textContent.trim());
      const loadSvg = document.querySelector('#load .i svg');
      const draftSvg = document.querySelector('#tileDraftsBtn .i svg');
      const wa = document.getElementById('novaWaBtn');
      const lr = loadSvg?.getBoundingClientRect(), dr = draftSvg?.getBoundingClientRect();
      const idx = lbl => navLinks.findIndex(t => t.includes(lbl));
      return {
        navLinks,
        navOrderOk: idx('البيع') >= 0 &&
                    idx('البيع') < idx('الوردية') &&
                    idx('الوردية') < idx('المخزون') &&
                    idx('المخزون') < idx('الطلبيات') &&
                    idx('الطلبيات') < idx('الحسابات'),
        loadHasIcon: !!(lr && lr.width >= 14),
        draftsHasIcon: !!(dr && dr.width >= 14),
        waHref: wa?.getAttribute('href'),
        waText: wa?.textContent?.trim()
      };
    });
    ok(purCheck.navOrderOk && purCheck.loadHasIcon && purCheck.draftsHasIcon && purCheck.waHref === '/#wa',
      'T7 /purchases has crisp SVG icons on #load/#tileDraftsBtn, unified nav order, and WA link (' + JSON.stringify(purCheck) + ')');

    // T8 (/sticker-studio.html): Light + Dark theme works, #printAll is green, 0 external font requests
    await page.goto(BASE + 'sticker-studio.html', { waitUntil: 'load' });
    await page.waitForSelector('#printAll', { timeout: 5000 });
    await page.evaluate(() => window.NovaTheme.set('light'));
    const stLight = await page.evaluate(() => ({
      theme: document.documentElement.getAttribute('data-nova-theme'),
      topbarBg: getComputedStyle(document.querySelector('.topbar')).backgroundColor,
      barBg: getComputedStyle(document.querySelector('.action-bar')).backgroundColor,
      stageBg: getComputedStyle(document.querySelector('.stage')).backgroundColor,
      printBg: getComputedStyle(document.getElementById('printAll')).backgroundColor,
      aiDisplay: getComputedStyle(document.querySelector('[data-action="ai"]')).display
    }));
    const hasGFont = extRequests.some(u => u.includes('fonts.googleapis.com'));
    ok(stLight.theme === 'light' && stLight.topbarBg === 'rgb(255, 255, 255)' && stLight.barBg === 'rgb(255, 255, 255)' &&
       stLight.stageBg === 'rgb(238, 242, 246)' && stLight.printBg === 'rgb(21, 128, 61)' &&
       stLight.aiDisplay === 'none' && !hasGFont,
      'T8 /sticker-studio.html supports Light theme, Core green CTA, hides AI button, 0 Google Fonts (' + JSON.stringify(stLight) + ')');

    ok(errs.length === 0, 'Desktop 0 pageerrors (' + errs.join('; ') + ')');
    await ctx.close();
  }

  // === 2. Mobile 390x844 ===
  {
    const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true, serviceWorkers: 'block' });
    await ctx.route('**/*', r => {
      const q = r.request();
      return (q.method() === 'GET' && (q.url().startsWith(BASE) || q.url().startsWith('data:'))) ? r.continue() : r.abort();
    });
    const page = await ctx.newPage();
    const errs = [];
    page.on('pageerror', e => errs.push(e.message));
    await page.addInitScript(() => {
      localStorage.setItem('nova-rx-language', 'ar');
      localStorage.setItem('nova-rx-shift-v1', JSON.stringify({ float: 200, openedAt: Date.now() - 3600e3, openedBy: 'صيدلي' }));
    });

    await page.goto(BASE, { waitUntil: 'load' });
    await page.waitForSelector('#novaBottomNav', { timeout: 5000 });
    const mobCheck = await page.evaluate(() => {
      const wa = document.getElementById('novaWaBtn');
      const wr = wa ? wa.getBoundingClientRect() : null;
      const held = document.getElementById('btnHeldInvoices');
      const hr = held ? held.getBoundingClientRect() : null;
      return {
        overflowX: document.documentElement.scrollWidth - window.innerWidth,
        waOk: !!(wr && wr.width >= 44 && wr.height >= 44 && wr.left >= 0 && wr.right <= window.innerWidth),
        heldLeft: hr ? Math.round(hr.left) : 0,
        heldRight: hr ? Math.round(hr.right) : 0
      };
    });
    ok(mobCheck.overflowX === 0 && mobCheck.waOk && mobCheck.heldLeft >= 0 && mobCheck.heldRight <= 390,
      'T9 Mobile 390px: WA 44x44 visible, held btn unclipped, 0 overflow (' + JSON.stringify(mobCheck) + ')');

    // No duplicate nav in embedded ?embed=receiving
    await page.goto(BASE + '?embed=receiving#receiving', { waitUntil: 'load' });
    await page.waitForTimeout(300);
    const embedBottomNav = await page.locator('#novaBottomNav').count();
    ok(embedBottomNav === 0, 'T10 Embedded ?embed=receiving omits duplicate #novaBottomNav (count=' + embedBottomNav + ')');

    ok(errs.length === 0, 'Mobile 0 pageerrors (' + errs.join('; ') + ')');
    await ctx.close();
  }
} finally {
  await browser.close();
  server.close();
}

console.log(fail ? `FAILED (${fail})` : 'ALL POST-AUDIT FIXES PASS');
process.exit(fail ? 1 : 0);
