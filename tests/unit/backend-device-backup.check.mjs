// PHASE1-CB: server copy of the counter device backup. Flag off by default; owner/manager list & download (download needs
// re-auth); cashier may upload; tenant isolation; envelope shape only (server never reads content); keeps newest 14 per device.
import assert from 'node:assert/strict';
import { handle } from '../../backend/src/index.js';
import { sha256Hex } from '../../backend/src/auth/auth.js';
import { deviceBackupEnabled, checkEnvelope, KEEP } from '../../backend/src/device-backup.js';

const kvm = new Map();
const KV = { async get(k) { return kvm.has(k) ? kvm.get(k) : null; }, async put(k, v) { kvm.set(k, v); }, async delete(k) { kvm.delete(k); } };
const now = () => Math.floor(Date.now() / 1000);
async function session(token, extra) {
  await KV.put('sess:' + (await sha256Hex(token)), JSON.stringify({ user: 'u1', role: 'staff', expires: now() + 600, refreshExpires: now() + 600, reauthAt: now(), ...extra }));
}
const TO = 'a'.repeat(40), TC = 'c'.repeat(40), T2 = 'b'.repeat(40), TS = 'd'.repeat(40), TD = 'e'.repeat(40);
const br = { tenantBranchIds: ['b1'], assignedBranchIds: ['b1'], activeBranchId: 'b1' };
await session(TO, { tenantId: 't1', role: 'owner', roles: ['Owner'], ...br });
await session(TC, { tenantId: 't1', role: 'cashier', roles: ['Cashier'], ...br });
await session(TS, { tenantId: 't1', role: 'owner', roles: ['Owner'], ...br, reauthAt: now() - 3600 });
await session(TD, { tenantId: 't1', role: 'delivery', roles: ['Delivery'], ...br });
await session(T2, { tenantId: 't2', role: 'owner', roles: ['Owner'], tenantBranchIds: ['b9'], assignedBranchIds: ['b9'], activeBranchId: 'b9' });
const env = { NOVA_DEVICE_BACKUP: '1', KV };
const call = async (method, path, tok, body, e = env) => {
  const r = await handle(new Request('https://x.test/api/v1/device-backups' + path, { method, headers: tok ? { Authorization: 'Bearer ' + tok, 'Content-Type': 'application/json' } : {}, body }), e);
  const t = await r.text();
  let j = null; try { j = JSON.parse(t); } catch {}
  return [r.status, j, t];
};
const env1 = (dev = 'counter-pc-1', extra = {}) => JSON.stringify({ format: 'nova-rx-cloud-backup', version: 1, deviceId: dev, createdAt: '2026-12-11T10:00:00Z',
  wrap: { format: 'nova-rx-key-wrap', iter: 150000, salt: 'c2FsdA==', iv: 'aXY=', data: 'd3JhcHBlZA==' }, iv: 'aXZpdg==', data: 'Y2lwaGVy', ...extra });

assert.equal(deviceBackupEnabled({}), false);
let [s, j] = await call('PUT', '', TC, env1(), { KV });
assert.equal(s, 404); assert.equal(j.code, 'DEVICE_BACKUP_DISABLED');
[s] = await call('PUT', '', null, env1()); assert.equal(s, 401);
[s, j] = await call('PUT', '', TD, env1()); assert.equal(s, 403, 'delivery role cannot upload');

// cashier uploads; envelope shape checked, content opaque
[s, j] = await call('PUT', '', TC, env1()); assert.equal(s, 200, JSON.stringify(j)); assert.match(j.stamp, /^\d{8}T\d{6}Z$/);
for (const badBody of ['not json', env1('x'), env1(undefined, { format: 'nova-rx-full-backup' }), env1(undefined, { data: 'no spaces allowed' }),
  env1(undefined, { wrap: { format: 'nova-rx-key-wrap', iter: 10, salt: 'a', iv: 'a', data: 'a' } })]) {
  [s, j] = await call('PUT', '', TC, badBody); assert.equal(s, 400, badBody.slice(0, 60)); assert.equal(j.code, 'DEVICE_BACKUP_INVALID');
}
assert.equal(checkEnvelope(JSON.parse(env1())), null);

// list: owner only
[s, j] = await call('GET', '', TC); assert.equal(s, 403);
[s, j] = await call('GET', '', TO); assert.equal(s, 200); assert.equal(j.backups.length, 1); assert.equal(j.backups[0].deviceId, 'counter-pc-1');
const st = j.backups[0].stamp;
// another pharmacy sees nothing
[s, j] = await call('GET', '', T2); assert.equal(s, 200); assert.equal(j.backups.length, 0);
[s] = await call('GET', '/file?device=counter-pc-1&stamp=' + st, T2); assert.equal(s, 404);
// download: owner + fresh re-auth, returns the exact envelope
let txt;
[s, j] = await call('GET', '/file?device=counter-pc-1&stamp=' + st, TS); assert.equal(s, 403); assert.equal(j.code, 'REAUTH_REQUIRED');
[s, j] = await call('GET', '/file?device=counter-pc-1&stamp=' + st, TC); assert.equal(s, 403);
[s, j, txt] = await call('GET', '/file?device=counter-pc-1&stamp=' + st, TO); assert.equal(s, 200); assert.equal(txt, env1());
[s] = await call('GET', '/file?device=../x&stamp=' + st, TO); assert.equal(s, 400);

// retention: newest KEEP per device; other devices untouched
const keys0 = [...kvm.keys()].filter((k) => k.startsWith('dbk:')).length;
for (let i = 0; i < KEEP + 3; i++) {
  const k = [...kvm.keys()].filter((x) => x.startsWith('dbk:t1:b1:counter-pc-1:'));
  // force distinct stamps without waiting: rename the newest key one second back
  for (const x of k) { const v = kvm.get(x); kvm.delete(x); const m = /:(\d{8}T\d{6}Z)$/.exec(x); kvm.set(x.replace(m[1], String(Number(m[1].slice(0, 8)) - 1) + m[1].slice(8)), v); }
  const idx = JSON.parse(kvm.get('dbkidx:t1:b1')); idx.forEach((x) => { if (x.deviceId === 'counter-pc-1') x.stamp = String(Number(x.stamp.slice(0, 8)) - 1) + x.stamp.slice(8); }); kvm.set('dbkidx:t1:b1', JSON.stringify(idx));
  [s] = await call('PUT', '', TC, env1()); assert.equal(s, 200);
}
[s] = await call('PUT', '', TC, env1('laptop-22')); assert.equal(s, 200);
[s, j] = await call('GET', '', TO);
assert.equal(j.backups.filter((x) => x.deviceId === 'counter-pc-1').length, KEEP);
assert.equal(j.backups.filter((x) => x.deviceId === 'laptop-22').length, 1);
assert.equal([...kvm.keys()].filter((k) => k.startsWith('dbk:t1:b1:counter-pc-1:')).length, KEEP, 'old copies deleted from KV');
assert.ok(keys0 >= 1);
console.log('backend-device-backup: OK');
