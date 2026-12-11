// PHASE1-CB: server copy of the counter device's full backup. Flag NOVA_DEVICE_BACKUP=1 (default OFF) + KV binding.
// The device encrypts the backup itself (AES-256-GCM with a random device key; that key is wrapped with the owner's
// passphrase, PBKDF2-SHA256). The server stores the sealed envelope as-is in KV and can never read it: no key, no passphrase.
// Upload: any signed-in role that may close a shift (the counter uploads after closing). List/download: owner/manager only,
// download also needs a fresh re-auth. Tenant/branch come ONLY from the session. Keeps the newest KEEP copies per device.
import { scopeFromSession } from './security/tenant.js';
import { decide } from './auth/permissions.js';

export const deviceBackupEnabled = (env) => !!env && String(env.NOVA_DEVICE_BACKUP) === '1';
export const KEEP = 14;
export const MAX_BYTES = 20 * 1024 * 1024;
const DEVICE = /^[A-Za-z0-9_-]{6,64}$/;
const STAMP = /^\d{8}T\d{6}Z$/;
const B64 = /^[A-Za-z0-9+/]+={0,2}$/;

const roleOf = (s) => [s.role].concat(s.roles || []).map((r) => String(r || '').toLowerCase());
const may = (s, action) => roleOf(s).some((r) => decide(r, action).ok);
const stampOf = (d) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
const idxKey = (t, b) => 'dbkidx:' + t + ':' + b;
const fileKey = (t, b, dev, st) => 'dbk:' + t + ':' + b + ':' + dev + ':' + st;

// Shape check only: the content is ciphertext the server cannot (and must not) open.
export function checkEnvelope(env) {
  if (!env || typeof env !== 'object' || Array.isArray(env)) return 'shape';
  if (env.format !== 'nova-rx-cloud-backup' || env.version !== 1) return 'format';
  if (typeof env.deviceId !== 'string' || !DEVICE.test(env.deviceId)) return 'device';
  const w = env.wrap;
  if (!w || typeof w !== 'object' || w.format !== 'nova-rx-key-wrap' || !Number.isSafeInteger(w.iter) || w.iter < 100000) return 'wrap';
  for (const v of [w.salt, w.iv, w.data, env.iv, env.data]) if (typeof v !== 'string' || !v || !B64.test(v)) return 'b64';
  return null;
}

async function readIndex(kv, t, b) {
  try { const a = JSON.parse((await kv.get(idxKey(t, b))) || '[]'); return Array.isArray(a) ? a : []; } catch { return []; }
}

export function registerDeviceBackupRoutes(route, { errorResponse }, { authenticate, requireReauth }) {
  const guard = (action, handler, reauth) => async (ctx) => {
    const { env, requestId, request, url } = ctx;
    if (!deviceBackupEnabled(env) || !env.KV) return errorResponse('DEVICE_BACKUP_DISABLED', 'النسخ على السيرفر غير مفعّل.', 404, requestId);
    const a = await authenticate(request, env);
    if (a.fail) return errorResponse(a.fail.code, a.fail.message_ar, a.fail.status, requestId);
    const s = a.session;
    if (!may(s, action)) return errorResponse('DEVICE_BACKUP_FORBIDDEN', 'ليست لديك صلاحية لهذه العملية.', 403, requestId);
    if (reauth) { const r = requireReauth(s); if (r.fail) return errorResponse(r.fail.code, r.fail.message_ar, r.fail.status, requestId); }
    const sc = scopeFromSession({
      actorId: s.user, tenantId: s.tenantId, roles: s.roles || [], tenantBranchIds: s.tenantBranchIds,
      assignedBranchIds: s.assignedBranchIds, activeBranchId: s.activeBranchId,
    }, { query: Object.fromEntries(url.searchParams), headers: Object.fromEntries(request.headers) }, requestId);
    if (!sc.ok) return errorResponse(sc.code, sc.message_ar, sc.status, requestId);
    return handler({ kv: env.KV, t: sc.tenantId, b: sc.branchId || 'main', url, request, requestId, user: s.user });
  };
  const bad = (requestId) => errorResponse('DEVICE_BACKUP_INVALID', 'ملف النسخة غير صالح.', 400, requestId);

  route('PUT', '/api/v1/device-backups', guard('shift.close', async ({ kv, t, b, request, requestId }) => {
    const len = Number(request.headers.get('content-length') || 0);
    if (len > MAX_BYTES) return errorResponse('DEVICE_BACKUP_TOO_LARGE', 'النسخة أكبر من المسموح.', 413, requestId);
    const text = await request.text();
    if (text.length > MAX_BYTES) return errorResponse('DEVICE_BACKUP_TOO_LARGE', 'النسخة أكبر من المسموح.', 413, requestId);
    let env; try { env = JSON.parse(text); } catch { return bad(requestId); }
    const why = checkEnvelope(env);
    if (why) return bad(requestId);
    const stamp = stampOf(new Date());
    await kv.put(fileKey(t, b, env.deviceId, stamp), text);
    const idx = (await readIndex(kv, t, b)).filter((x) => !(x.deviceId === env.deviceId && x.stamp === stamp));
    idx.push({ deviceId: env.deviceId, stamp, size: text.length, createdAt: typeof env.createdAt === 'string' ? env.createdAt.slice(0, 40) : '' });
    const mine = idx.filter((x) => x.deviceId === env.deviceId).sort((p, q) => (p.stamp < q.stamp ? 1 : -1));
    const drop = mine.slice(KEEP);
    for (const x of drop) await kv.delete(fileKey(t, b, x.deviceId, x.stamp));
    const keep = idx.filter((x) => !drop.includes(x));
    await kv.put(idxKey(t, b), JSON.stringify(keep));
    return { ok: true, stamp, kept: Math.min(mine.length, KEEP), requestId };
  }));

  route('GET', '/api/v1/device-backups', guard('accounts.manage', async ({ kv, t, b, requestId }) => {
    const idx = (await readIndex(kv, t, b)).sort((p, q) => (p.stamp < q.stamp ? 1 : -1));
    return { ok: true, backups: idx, requestId };
  }));

  route('GET', '/api/v1/device-backups/file', guard('accounts.manage', async ({ kv, t, b, url, requestId }) => {
    const dev = url.searchParams.get('device') || '', st = url.searchParams.get('stamp') || '';
    if (!DEVICE.test(dev) || !STAMP.test(st)) return bad(requestId);
    const text = await kv.get(fileKey(t, b, dev, st));
    if (text == null) return errorResponse('NOT_FOUND', 'النسخة غير موجودة.', 404, requestId);
    return new Response(text, { status: 200, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Request-Id': requestId } });
  }, true));
}
