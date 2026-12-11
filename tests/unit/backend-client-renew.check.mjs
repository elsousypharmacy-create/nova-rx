// PHASE1-SIGNIN: on 401 the client asks for a new token once and retries the same call; no renew -> the 401 stands.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { createBackendClient } = require('../../backend-client.js');
const { createOutbox } = require('../../offline-outbox.js');

const mem = () => { const m = new Map(); return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) }; };
const res = (body, status = 200) => ({ ok: status < 400, status, json: async () => body });
const inv = (id) => ({ id, number: id, total: 5, lines: [{ code: 'A', qty: 1, price: 5 }] });

{ // renew gives a token: the push is retried with it and applied
  const st = mem(); st.setItem('novaBackend.enabled', 'true'); st.setItem('novaBackend.url', 'https://b.test');
  let token = null, renews = 0; const seen = [];
  const f = async (url, o) => { seen.push([url.split('/').pop(), o.headers.Authorization || '-']); return o.headers.Authorization === 'Bearer T2' ? res({ results: [{ status: 'applied' }], changes: [], nextCursor: 1 }) : res({ code: 'AUTH_REQUIRED' }, 401); };
  const ob = createOutbox(st, 'ob'); ob.enqueue(inv('i1'));
  const c = createBackendClient({ storage: st, fetch: f, outbox: ob, getToken: () => token, renew: async () => { renews++; token = 'T2'; return token; } });
  await c.push();
  assert.equal(ob.pending().length, 0, 'sale applied after renew');
  assert.equal(renews, 1);
  assert.deepEqual(seen, [['push', '-'], ['push', 'Bearer T2']]);
  const p = await c.pull();
  assert.equal(p.error, undefined, 'pull ok with the renewed token');
  assert.equal(renews, 1, 'no second renew while the token works');
}
{ // renew gives nothing: one call, the 401 stands, the sale waits
  const st = mem(); st.setItem('novaBackend.enabled', 'true'); st.setItem('novaBackend.url', 'https://b.test');
  let calls = 0;
  const f = async () => { calls++; return res({}, 401); };
  const ob = createOutbox(st, 'ob'); ob.enqueue(inv('i1'));
  const c = createBackendClient({ storage: st, fetch: f, outbox: ob, getToken: () => null, renew: async () => null });
  await c.push();
  assert.equal(calls, 1);
  assert.equal(ob.pending().length, 1, 'still waiting');
}
{ // no renew dep at all (older callers): unchanged behaviour
  const st = mem(); st.setItem('novaBackend.enabled', 'true'); st.setItem('novaBackend.url', 'https://b.test');
  let calls = 0;
  const c = createBackendClient({ storage: st, fetch: async () => { calls++; return res({}, 401); }, outbox: createOutbox(st, 'ob') });
  const p = await c.pull();
  assert.equal(calls, 1); assert.match(p.error, /http-401/);
}
console.log('backend-client-renew: OK');
