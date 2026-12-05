// Read-only preflight for a LOCAL SQLite copy. No migration, writes, network or automatic repair.
import { DatabaseSync } from 'node:sqlite';
import { fileURLToPath } from 'node:url';
const q = n => '"' + String(n).replace(/"/g, '""') + '"';

export function auditProductIdentity(db) {
  const tables = db.prepare("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'").all().map(r => r.name);
  const references = [];
  for (const table of tables) {
    const columns = db.prepare(`PRAGMA table_info(${q(table)})`).all().map(r => r.name);
    for (const column of ['product_id', 'original_product_id', 'alternative_product_id']) {
      if (!columns.includes(column) || !columns.includes('tenant_id')) continue;
      const branch = columns.includes('branch_id') ? ' OR r.branch_id <> p.branch_id' : '';
      const invalid = db.prepare(`SELECT COUNT(*) n FROM ${q(table)} r LEFT JOIN products p ON p.id = r.${q(column)}
        WHERE r.${q(column)} IS NOT NULL AND (p.id IS NULL OR r.tenant_id <> p.tenant_id${branch})`).get().n;
      references.push({ table, column, invalid });
    }
  }
  const codes = new Map();
  const add = (t,b,code,id) => { const key = JSON.stringify([t,b,code]); if (!codes.has(key)) codes.set(key,new Set()); codes.get(key).add(id); };
  const products = db.prepare('SELECT id,tenant_id,branch_id,sku FROM products').all();
  for (const p of products) { add(p.tenant_id,p.branch_id,p.id,p.id); add(p.tenant_id,p.branch_id,p.sku,p.id); }
  for (const b of db.prepare('SELECT tenant_id,branch_id,product_id,barcode FROM product_barcodes').all()) add(b.tenant_id,b.branch_id,b.barcode,b.product_id);
  const ambiguousCodes = [...codes.values()].filter(ids => ids.size > 1).length;
  return { ok: !ambiguousCodes && references.every(r => !r.invalid), products: products.length, ambiguousCodes, references };
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  if (!process.argv[2]) { console.error('usage: product-identity-check.mjs <local-copy.sqlite>'); process.exit(2); }
  const db = new DatabaseSync(process.argv[2],{readOnly:true});
  const result = auditProductIdentity(db); db.close();
  console.log(JSON.stringify(result,null,2)); process.exitCode = result.ok ? 0 : 1;
}
