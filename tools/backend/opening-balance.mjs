#!/usr/bin/env node
// Opening stock for the server: turns a products file into idempotent 'stock_receipt' sync ops (the same op the purchases page sends),
// so the server has real stock BEFORE synced sales arrive (otherwise they wait with SYNC_STOCK_CONFLICT).
//   Input  (JSON array or CSV with header): code,qty,cost[,lot,expiry,name]   qty = BASE units (tablets for packaged items, else boxes), cost = per base unit in pounds
//   Keys   open:<code>:<lot>  -> running it twice never adds the stock twice (the server answers "duplicate").
// Usage:
//   node tools/backend/opening-balance.mjs products.csv                    DRY RUN: validates, prints counts only (default)
//   node tools/backend/opening-balance.mjs products.csv --out ops.json     also writes the ops file
//   NOVA_URL=https://... NOVA_TOKEN=... node tools/backend/opening-balance.mjs products.csv --push   sends them (owner session token from the environment; never printed)
import { readFileSync, writeFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

import {parseRows, buildOps} from '../../opening-stock-import.mjs';
export {parseRows, buildOps};

async function push(ops, url, token) {
  const out = { applied: 0, duplicate: 0, failed: [] };
  for (let i = 0; i < ops.length; i += 50) {
    const res = await fetch(url.replace(/\/$/, '') + '/api/v1/sync/push', { method: 'POST', headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, body: JSON.stringify({ ops: ops.slice(i, i + 50) }) });
    const j = await res.json().catch(() => null);
    if (!res.ok || !j || !Array.isArray(j.results)) { out.failed.push({ batch: i / 50, status: res.status }); continue; }
    j.results.forEach((r, k) => { if (r.status === 'applied' && r.duplicate) out.duplicate++; else if (r.status === 'applied') out.applied++; else out.failed.push({ key: ops[i + k].key, code: r.code || r.status }); });
  }
  return out;
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2), file = args.find((a) => !a.startsWith('--'));
  if (!file) { console.error('usage: node tools/backend/opening-balance.mjs products.csv|products.json [--out ops.json] [--push]'); process.exit(2); }
  const { ops, issues, totals } = buildOps(parseRows(readFileSync(file, 'utf8'), /\.csv$/i.test(file)));
  console.log(JSON.stringify({ mode: args.includes('--push') ? 'push' : 'dry-run', ...totals }));
  issues.slice(0, 20).forEach((x) => console.log(`row ${x.row} (${x.code || '-'}): ${x.message}`));
  const oi = args.indexOf('--out'); if (oi >= 0 && args[oi + 1]) { writeFileSync(args[oi + 1], JSON.stringify(ops, null, 1)); console.log('wrote ' + args[oi + 1]); }
  if (args.includes('--push')) {
    if (issues.length) { console.error('fix the rejected rows first (nothing was sent)'); process.exit(1); }
    if (!process.env.NOVA_URL || !process.env.NOVA_TOKEN) { console.error('set NOVA_URL and NOVA_TOKEN in the environment (owner session token)'); process.exit(1); }
    const r = await push(ops, process.env.NOVA_URL, process.env.NOVA_TOKEN);
    console.log(JSON.stringify({ applied: r.applied, duplicate: r.duplicate, failed: r.failed.length })); r.failed.slice(0, 10).forEach((f) => console.log('failed', JSON.stringify(f)));
    process.exit(r.failed.length ? 1 : 0);
  }
}
