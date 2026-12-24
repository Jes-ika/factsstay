// End-to-end: invokes the actual Vercel handler with a fake req/res and a real
// GLM call. Reads the key from .env (never hardcoded).
import { readFileSync } from 'node:fs';
import handler from '../api/check.js';

const key = readFileSync(new URL('../.env', import.meta.url), 'utf8').match(/^FS_LLM_API_KEY=(.+)$/m)?.[1]?.trim();
if (!key) { console.error('no key'); process.exit(1); }
process.env.FS_LLM_API_KEY = key;

const orig = readFileSync(new URL('../../killtest/notices/n08-science-exhibition.txt', import.meta.url), 'utf8');

const req = { method: 'POST', body: { text: orig } };
const res = {
  statusCode: 0, body: null,
  status(c) { this.statusCode = c; return this; },
  json(o) { this.body = o; return this; },
};

const t0 = Date.now();
await handler(req, res);
const ms = Date.now() - t0;

console.log(`status=${res.statusCode} ms=${ms}`);
if (res.statusCode !== 200) { console.log('ERROR BODY:', JSON.stringify(res.body)); process.exit(1); }
const { simplified, stats, readability, degraded } = res.body;
console.log(`degraded=${degraded}`);
console.log(`stats: total=${stats.total} kept=${stats.survived} dropped=${stats.dropped} changed=${stats.changed} added=${stats.added}`);
console.log(`readability: grade ${readability.before.grade} -> ${readability.after.grade}`);
console.log('\n--- simplified ---\n' + simplified);
console.log('\n--- ledger (non-kept) ---');
for (const l of res.body.ledger.filter(x => x.tier !== 'survived')) {
  console.log(`[${l.tier.toUpperCase()}] (${l.cat}) orig="${l.original}" simp="${l.simplified}"`);
}
