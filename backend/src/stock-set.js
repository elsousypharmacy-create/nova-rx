// PHASE1-SS: one stock source. The counter device is the stock truth during the pilot; the server holds product totals as
// the SUM of inventory_movements (sales never touch batches). Changes made only on the device (stock count, manual lot,
// adjustment, supplier return, opening import, open-box fractions) never reached the server, so server stock drifted and
// server sales could be refused for missing stock. A 'stock_set' op carries the device's on-hand per product in BASE units
// and the server appends ONE movement per product that brings its total to that number. Nothing is edited (append-only).
//
// Op: { kind:'ledger', entity:'stock_set', payload:{ id, op:'stock', reason, at, products:[{code, name?, qty, unit?, perBox?}],
//       pending:[{key, code, delta}] } }
// `pending` = this device's ops still waiting in its outbox when it took the numbers (sales -qty, returns and receipts +qty).
// `qty` = the device's on-hand with those effects taken OUT (what the server should hold before they apply). For each one
// the server has ALREADY applied, its effect is in the server total, so the target moves by that delta; one that applies
// later adds its own movement as usual. Either order ends at the device's on-hand.
// Gated like receipts: inventory effects only with NOVA_SALES_WRITES=1; otherwise a plain ledger record, as before.

const REASONS = new Set(['count', 'adjust', 'damage', 'expired', 'supplier_return', 'manual_lot', 'opening', 'transfer', 'snapshot']);
const KEY_RE = /^[A-Za-z0-9_\-:.]{1,128}$/;
const MAX_PRODUCTS = 200;
const MAX_PENDING = 5000;

const rej = (code, message_ar) => ({ status: 'rejected', code, message_ar });

export function stockSetAction(payload) {
  // The automatic daily copy runs under whoever is signed in at the counter (often a cashier, who may close a shift).
  // Every other reason is a stock change by a person and needs stock.adjust, like a receipt.
  return payload && payload.reason === 'snapshot' ? 'shift.close' : 'stock.adjust';
}

export function validateStockSet(payload) {
  const p = payload || {};
  if (!REASONS.has(p.reason)) return null;
  if (!Array.isArray(p.products) || p.products.length === 0 || p.products.length > MAX_PRODUCTS) return null;
  const seen = new Set(), products = [];
  for (const x of p.products) {
    if (!x || typeof x !== 'object') return null;
    const code = typeof x.code === 'string' ? x.code.trim() : '';
    if (!code || code.length > 128 || seen.has(code) || !Number.isSafeInteger(x.qty) || x.qty < 0) return null;
    seen.add(code);
    const name = typeof x.name === 'string' && x.name.trim() ? x.name.trim().slice(0, 200) : code;
    products.push({ code, name, qty: x.qty });
  }
  const pend = p.pending == null ? [] : p.pending;
  if (!Array.isArray(pend) || pend.length > MAX_PENDING) return null;
  const pending = [];
  for (const x of pend) {
    if (!x || typeof x.key !== 'string' || !KEY_RE.test(x.key) || typeof x.code !== 'string' || !seen.has(x.code.trim()) ||
        !Number.isSafeInteger(x.delta) || x.delta === 0) return null;
    pending.push({ key: x.key, code: x.code.trim(), delta: x.delta });
  }
  return { reason: p.reason, products, pending };
}

export async function applyStockSet(db, tenant, op, id, data, ctx, { planProduct }) {
  const v = validateStockSet(op.payload);
  if (!v) return rej('SYNC_STOCK_SET_INVALID', 'بيانات رصيد المخزون غير صالحة.');
  const { tenantId, branchId } = ctx.scope;
  const actor = (typeof ctx.actor === 'string' ? ctx.actor : (ctx.actor && (ctx.actor.id || ctx.actor.username || ctx.actor.sub))) || null;

  // Which of the listed pending ops has the server already applied (their effect is already in the movement sum)?
  const shift = new Map();
  if (v.pending.length) {
    const keys = [...new Set(v.pending.map((x) => x.key))];
    const applied = new Set();
    for (let i = 0; i < keys.length; i += 400) {
      const part = keys.slice(i, i + 400);
      const rows = await db.prepare('SELECT op_key, result_json FROM sync_ops WHERE tenant_id = ? AND op_key IN (SELECT value FROM json_each(?))')
        .bind(tenant, JSON.stringify(part)).all();
      for (const r of (rows && rows.results) || []) {
        try { if (JSON.parse(r.result_json).status === 'applied') applied.add(r.op_key); } catch (_) {}
      }
    }
    for (const x of v.pending) if (applied.has(x.key)) shift.set(x.code, (shift.get(x.code) || 0) + x.delta);
  }

  const kind = v.reason === 'count' ? 'count' : 'adjustment';
  const stmts = [], targets = [];
  for (const pr of v.products) {
    const product = await planProduct(db, ctx.scope, pr.code, pr.name);
    stmts.push(...product.statements);
    const target = pr.qty + (shift.get(pr.code) || 0);
    targets.push({ code: pr.code, qty: pr.qty });
    // One movement = target - current total; none when they already match (qty_delta <> 0 is a table rule).
    stmts.push(db.prepare(
      'INSERT INTO inventory_movements (id, tenant_id, branch_id, product_id, kind, qty_delta, ref_type, ref_id, note, created_by) ' +
      "SELECT ?, ?, ?, ?, ?, ? - COALESCE(SUM(qty_delta), 0), 'stock_set', ?, ?, ? FROM inventory_movements " +
      'WHERE tenant_id = ? AND branch_id = ? AND product_id = ? HAVING ? - COALESCE(SUM(qty_delta), 0) <> 0'
    ).bind('mv_' + crypto.randomUUID(), tenantId, branchId, product.id, kind, target, id, v.reason, actor, tenantId, branchId, product.id, target));
  }

  const result = { status: 'applied', stockSetId: id, products: v.products.length };
  stmts.push(
    db.prepare("INSERT INTO sync_ledger (id, tenant_id, entity, payload_json) VALUES (?, ?, 'stock_set', ?)").bind(id, tenant, data),
    db.prepare("INSERT INTO change_feed (tenant_id, branch_id, entity, entity_id, deleted, payload_json) VALUES (?, ?, 'stock_set', ?, 0, ?)")
      .bind(tenantId, branchId, id, JSON.stringify({ stockSetId: id, reason: v.reason, items: targets })),
    db.prepare('INSERT INTO sync_ops (tenant_id, op_key, result_json) VALUES (?, ?, ?)').bind(tenant, op.key, JSON.stringify(result))
  );
  try {
    await db.batch(stmts);
    return result;
  } catch (_) {
    const prev = await db.prepare('SELECT result_json FROM sync_ops WHERE tenant_id = ? AND op_key = ?').bind(tenant, op.key).first();
    if (prev && prev.result_json) return { ...JSON.parse(prev.result_json), duplicate: true };
    return { ...rej('SYNC_WRITE_FAILED', 'تعذّر حفظ رصيد المخزون. هنجرب تاني.'), transient: true };
  }
}
