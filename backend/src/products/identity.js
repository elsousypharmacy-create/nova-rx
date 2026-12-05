// Product identity boundary. Existing PKs/history are never renumbered.
// SKU and barcode are scoped to tenant + branch by the existing 0002 schema.
// The sync wire/outbox keeps the external code; only DB references use the internal ID.
export class ProductCodeError extends Error {
  constructor(code = 'SYNC_PRODUCT_AMBIGUOUS') { super('product identity requires review'); this.code = code; }
}

export async function findProduct(db, { tenantId, branchId }, code) {
  const { results } = await db.prepare(
    'SELECT id, sku FROM products WHERE tenant_id = ? AND branch_id = ? AND id = ? ' +
    'UNION SELECT id, sku FROM products WHERE tenant_id = ? AND branch_id = ? AND sku = ? ' +
    'UNION SELECT p.id, p.sku FROM product_barcodes b JOIN products p ON p.id = b.product_id ' +
    'AND p.tenant_id = b.tenant_id AND p.branch_id = b.branch_id ' +
    'WHERE b.tenant_id = ? AND b.branch_id = ? AND b.barcode = ? LIMIT 2'
  ).bind(tenantId, branchId, code, tenantId, branchId, code, tenantId, branchId, code).all();
  if ((results || []).length > 1) throw new ProductCodeError();
  if (results?.[0]) return results[0];
  // Old buggy writes may have attached this pharmacy's history to another pharmacy's product.
  // Do not create a replacement and silently hide that balance. Keep history untouched for review.
  for (const table of ['inventory_movements', 'inventory_batches', 'sale_items']) {
    const bad = await db.prepare(`SELECT 1 AS x FROM ${table} r JOIN products p ON p.id = r.product_id
      WHERE r.tenant_id = ? AND r.branch_id = ? AND (p.id = ? OR p.sku = ?)
      AND (p.tenant_id <> r.tenant_id OR p.branch_id <> r.branch_id) LIMIT 1`)
      .bind(tenantId, branchId, code, code).first();
    if (bad) throw new ProductCodeError('SYNC_PRODUCT_LEGACY_SCOPE');
  }
  return null;
}

async function identity(kind, scope, code) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(
    JSON.stringify([kind, 1, scope.tenantId, scope.branchId, code])
  ));
  return kind + '_' + Array.from(new Uint8Array(digest), b => b.toString(16).padStart(2, '0')).join('');
}

// All returned statements are committed by the caller in its existing atomic batch.
// A retry/concurrent receipt chooses the same ID. Unique SKU/barcode constraints remain authoritative.
export async function planProduct(db, scope, code, name = code) {
  const existing = await findProduct(db, scope, code);
  if (existing) return { id: existing.id, statements: [] };
  const id = await identity('prod', scope, code), barcodeId = await identity('bar', scope, code);
  return { id, statements: [
    db.prepare('INSERT INTO products (id,tenant_id,branch_id,sku,name_ar) VALUES (?,?,?,?,?) ON CONFLICT(tenant_id,branch_id,sku) DO NOTHING')
      .bind(id, scope.tenantId, scope.branchId, code, name),
    db.prepare('INSERT INTO product_barcodes (id,tenant_id,branch_id,product_id,barcode) VALUES (?,?,?,?,?) ON CONFLICT(tenant_id,branch_id,barcode) DO NOTHING')
      .bind(barcodeId, scope.tenantId, scope.branchId, id, code),
  ] };
}
