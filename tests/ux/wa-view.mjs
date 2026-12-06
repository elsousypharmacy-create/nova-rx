// WA-VIEW (owner 2026-12-06 «انا عايز نفس تجربه التطبيق الحقيقي»): photos and videos in the light WhatsApp page behave
// like the WhatsApp app. Phone 390x844 with touch, fake chat only (the staging API is answered by a mock; the video is a
// 1-second synthetic test pattern, tests/fixtures/wa-view-tiny.mp4). Checks:
//  - video bubble: box reserved from the server's size before the file loads (no jump), round play button, «0:01»
//    badge, no browser controls in the bubble;
//  - tap a photo: full-screen viewer with who sent it, when, the caption; swipe sideways to the next photo / video
//    (the video plays there with controls); tap hides/shows the bars;
//  - the phone's back button closes the viewer (chat stays), then the chat (list shows), not the page;
//  - no page errors. Screenshots go to WA_VIEW_SHOTS when set.
// Run: node tests/ux/wa-view.mjs   (CHROME_PATH optional)
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { deflateSync, crc32 } from 'node:zlib';

const require = createRequire(import.meta.url);
const { chromium } = require('playwright');
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const PORT = Number(process.env.WA_VIEW_PORT || 8792);
const SHOTS = process.env.WA_VIEW_SHOTS || '';
const server = spawn(process.execPath, [path.join(ROOT, 'scripts/dev-server.mjs'), '--port', String(PORT)], { stdio: 'ignore' });
await new Promise((r) => setTimeout(r, 600));

function png(w, h, rgb) { // solid-colour PNG
  const chunk = (type, data) => { const t = Buffer.from(type), len = Buffer.alloc(4), crc = Buffer.alloc(4); len.writeUInt32BE(data.length); crc.writeUInt32BE(crc32(Buffer.concat([t, data])) >>> 0); return Buffer.concat([len, t, data, crc]); };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2;
  const row = Buffer.concat([Buffer.from([0]), Buffer.alloc(w * 3).map((_, k) => rgb[k % 3])]);
  return Buffer.concat([Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]), chunk('IHDR', ihdr), chunk('IDAT', deflateSync(Buffer.concat(Array(h).fill(row)))), chunk('IEND', Buffer.alloc(0))]);
}
const FILES = {
  wa_p1: ['image/png', png(300, 400, [37, 99, 235])],
  wa_v1: ['video/mp4', readFileSync(path.join(ROOT, 'tests/fixtures/wa-view-tiny.mp4'))],
  we_p2: ['image/png', png(800, 600, [22, 163, 74])],
};
const NOW = Date.now();
const convs = [{ id: 'wa_201000001', customer: 'منى سالم', updatedAt: NOW, count: 5, last: { id: 'we_p2', dir: 'out', kind: 'pharm', text: '[صورة]', at: NOW - 60000, status: 'sent' } },
  { id: 'wa_201000002', customer: 'أحمد علي', updatedAt: NOW - 3600000, count: 1, last: { id: 'wa_x', dir: 'in', kind: 'in', text: 'شكرا', at: NOW - 3600000, status: null } }];
const conversation = (id) => ({ id, customer: 'منى سالم', updatedAt: NOW, messages: [
  { id: 'wa_t1', dir: 'in', kind: 'in', text: 'السلام عليكم', at: NOW - 300000, status: null },
  { id: 'wa_p1', dir: 'in', kind: 'in', text: '[صورة] الروشتة', at: NOW - 240000, status: null, media: { type: 'image', mime: 'image/png', cached: true, caption: 'الروشتة', w: 300, h: 400 } },
  { id: 'wa_v1', dir: 'in', kind: 'in', text: '[فيديو]', at: NOW - 180000, status: null, media: { type: 'video', mime: 'video/mp4', cached: true, w: 160, h: 284, duration: 1 } },
  { id: 'we_t2', dir: 'out', kind: 'pharm', text: 'تمام، ده البديل', at: NOW - 120000, status: 'sent' },
  { id: 'we_p2', dir: 'out', kind: 'pharm', text: '[صورة]', at: NOW - 60000, status: 'sent', media: { type: 'image', mime: 'image/png', cached: true, w: 800, h: 600 } },
] });

const browser = await chromium.launch(process.env.CHROME_PATH ? { executablePath: process.env.CHROME_PATH } : {});
const errors = [];
try {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, serviceWorkers: 'block', hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  page.on('pageerror', (e) => errors.push(e.message));
  let mediaDelay = 0;
  await page.route(/nova-rx-api(-staging)?\.elsousypharmacy\.workers\.dev\//, async (route) => {
    const u = new URL(route.request().url());
    const j = (o) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, requestId: 'r', ...o }) });
    if (u.pathname.endsWith('/inbox/history/conversations')) return j({ conversations: convs });
    if (u.pathname.endsWith('/inbox/history/conversation')) return j({ conversation: conversation(u.searchParams.get('id')) });
    if (u.pathname.endsWith('/inbox/history/media')) { const f = FILES[u.searchParams.get('id')]; if (mediaDelay) await new Promise((r) => setTimeout(r, mediaDelay)); return f ? route.fulfill({ status: 200, contentType: f[0], body: f[1] }) : route.fulfill({ status: 404, body: '{}' }); }
    if (u.pathname.endsWith('/inbox/history/metrics')) return j({ data: { customers: [], events: [] } });
    return j({});
  });
  await page.route(/^https?:\/\/(?!127\.0\.0\.1)/, (route) => (/elsousypharmacy\.workers\.dev/.test(route.request().url()) ? route.fallback() : route.abort()));
  await page.goto(`http://127.0.0.1:${PORT}/whatsapp.html?app=whatsapp`);
  const histLen0 = await page.evaluate(() => history.length);
  mediaDelay = 1500; // the video box must already be the right size while the file is still coming
  await page.locator('.wa-root').getByText('منى سالم', { exact: true }).first().click();
  await page.locator('#waMsgs .wa-m-video').waitFor();
  const before = await page.evaluate(() => { const b = document.querySelector('#waMsgs .wa-m-video').getBoundingClientRect(); return [Math.round(b.width), Math.round(b.height)]; });
  await page.waitForFunction(() => { const v = document.querySelector('#waMsgs .wa-m-video video'); return v && v.readyState >= 1 && /^blob:/.test(v.currentSrc); }, null, { timeout: 30000 });
  await page.waitForTimeout(300);
  const vb = await page.evaluate(() => {
    const b = document.querySelector('#waMsgs .wa-m-video'), r = b.getBoundingClientRect(), v = b.querySelector('video'), big = b.querySelector('.wa-vbig').getBoundingClientRect();
    return { size: [Math.round(r.width), Math.round(r.height)], len: b.querySelector('[data-wa-vlen-t]').textContent, controls: v.hasAttribute('controls'), muted: v.muted,
      playIcon: Math.round(b.querySelector('.wa-vbig svg').getBoundingClientRect().width), playCentered: Math.abs(big.left + big.width / 2 - (r.left + r.width / 2)) < 2 && Math.abs(big.top + big.height / 2 - (r.top + r.height / 2)) < 2, tag: b.tagName };
  });
  console.log('video bubble', JSON.stringify({ before, ...vb }));
  assert.deepEqual(vb.size, before, 'video box does not change size when the file arrives');
  assert.ok(Math.abs(vb.size[0] / vb.size[1] - 0.75) < 0.02, 'tall video shown at the WhatsApp crop (3:4)');
  assert.equal(vb.len, '0:01', 'length badge from the server');
  assert.equal(vb.controls, false, 'no browser controls in the bubble'); assert.ok(vb.playCentered, 'round play button in the middle'); assert.equal(vb.tag, 'BUTTON'); assert.ok(vb.playIcon >= 26, 'play triangle big enough (' + vb.playIcon + 'px)');
  mediaDelay = 0;
  await page.waitForFunction(() => [...document.querySelectorAll('#waMsgs .wa-m-image img')].every((i) => i.complete && i.naturalWidth > 0 && /^blob:/.test(i.src)), null, { timeout: 30000 });
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'chat.png') });

  // viewer
  await page.locator('#waMsgs [data-mid="wa_p1"] [data-wa-media-open]').click();
  const lb = page.locator('[data-wa-lightbox]');
  await lb.waitFor();
  const state = () => page.evaluate(() => { const l = document.querySelector('[data-wa-lightbox]'); if (!l) return null; const m = l.querySelector('[data-wa-lb-img],[data-wa-lb-video]');
    return { kind: m.tagName, controls: m.hasAttribute('controls'), name: l.querySelector('[data-wa-lb-name]').textContent, when: l.querySelector('[data-wa-lb-when]').textContent,
      cap: l.querySelector('[data-wa-lb-cap]').hidden ? '' : l.querySelector('[data-wa-lb-cap]').textContent, ui: l.dataset.ui || '1', full: Math.round(l.getBoundingClientRect().width) === innerWidth && Math.round(l.getBoundingClientRect().height) === innerHeight,
      focus: !!(document.activeElement && document.activeElement.hasAttribute('data-wa-lb-close')) }; });
  const swipe = (dx, dy = 0) => page.evaluate(([dx, dy]) => { const l = document.querySelector('[data-wa-lightbox]'), t = (x, y) => new Touch({ identifier: 1, target: l, clientX: x, clientY: y });
    l.dispatchEvent(new TouchEvent('touchstart', { touches: [t(195, 400)], bubbles: true })); l.dispatchEvent(new TouchEvent('touchmove', { touches: [t(195 + dx / 2, 400 + dy / 2)], bubbles: true }));
    l.dispatchEvent(new TouchEvent('touchmove', { touches: [t(195 + dx, 400 + dy)], bubbles: true })); l.dispatchEvent(new TouchEvent('touchend', { touches: [], bubbles: true })); }, [dx, dy]);
  let s = await state();
  console.log('viewer photo 1', JSON.stringify(s));
  assert.ok(s.full && s.focus, 'full screen, focus on back');
  assert.deepEqual([s.kind, s.name, s.cap], ['IMG', 'منى سالم', 'الروشتة'], 'who sent it + caption');
  assert.match(s.when, /\d{1,2}:\d{2}/, 'when it was sent');
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'viewer-photo.png') });
  await swipe(-150); s = await state();
  assert.equal(s.kind, 'IMG', 'nothing older than the first photo: stays');
  await swipe(150); s = await state();
  console.log('viewer video', JSON.stringify(s));
  assert.deepEqual([s.kind, s.controls, s.name], ['VIDEO', true, 'منى سالم'], 'swipe right (RTL) -> the newer video, playing with controls');
  await page.waitForFunction(() => { const v = document.querySelector('[data-wa-lb-video]'); return v && v.readyState >= 2; }, null, { timeout: 15000 });
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'viewer-video.png') });
  await swipe(150); s = await state();
  assert.deepEqual([s.kind, s.name, s.cap], ['IMG', 'أنت', ''], 'then the pharmacy photo: «أنت»');
  await swipe(-150); s = await state(); assert.equal(s.kind, 'VIDEO', 'swipe left goes back');
  await swipe(150); await page.waitForTimeout(400); // a tap right after a swipe is part of the swipe
  await page.evaluate(() => document.querySelector('[data-wa-lb-stage]').click()); await page.waitForTimeout(400);
  assert.equal((await state()).ui, '0', 'tap hides the bars');
  await page.evaluate(() => document.querySelector('[data-wa-lb-stage]').click()); await page.waitForTimeout(400);
  assert.equal((await state()).ui, '1', 'tap shows them again');
  await swipe(0, 160); await lb.waitFor({ state: 'detached' });
  assert.equal(await page.evaluate(() => document.activeElement && document.activeElement.closest('[data-mid]') && document.activeElement.closest('[data-mid]').dataset.mid), 'we_p2', 'focus returns to the photo last seen');

  // phone back button: viewer first, then the chat, never the page
  await page.locator('#waMsgs [data-mid="wa_v1"] [data-wa-media-open]').click(); await lb.waitFor();
  assert.equal((await state()).kind, 'VIDEO', 'tapping the video opens it in the viewer');
  await page.goBack(); await lb.waitFor({ state: 'detached' });
  const afterBack1 = await page.evaluate(() => ({ view: document.querySelector('.wa-root') && document.querySelector('.wa-root').dataset.view, msgs: !!document.querySelector('#waMsgs .wa-msg'), url: location.pathname }));
  assert.ok(afterBack1.msgs && afterBack1.view !== 'list' && /whatsapp/.test(afterBack1.url), 'back closes the viewer, the chat stays ' + JSON.stringify(afterBack1));
  await page.goBack(); await page.waitForTimeout(500);
  const afterBack2 = await page.evaluate(() => ({ view: document.querySelector('.wa-root') && document.querySelector('.wa-root').dataset.view, url: location.pathname, list: !!document.querySelector('.wa-chat') }));
  assert.ok(afterBack2.view === 'list' && afterBack2.list && /whatsapp/.test(afterBack2.url), 'second back shows the list, still on the page ' + JSON.stringify(afterBack2));
  if (SHOTS) await page.screenshot({ path: path.join(SHOTS, 'list-after-back.png') });
  // in-app back arrow then the phone back: no stale entry left behind
  await page.locator('.wa-root').getByText('منى سالم', { exact: true }).first().click(); await page.locator('#waMsgs .wa-msg').first().waitFor();
  await page.locator('[data-wa-back]').click(); await page.waitForTimeout(400);
  assert.equal(await page.evaluate(() => document.querySelector('.wa-root').dataset.view), 'list');
  assert.equal(await page.evaluate(() => history.length) <= histLen0 + 2, true, 'history does not grow without bound');
  assert.deepEqual(errors, [], 'no page errors');
  await ctx.close();
  console.log('PASS wa-view');
} finally {
  await browser.close();
  server.kill();
}
