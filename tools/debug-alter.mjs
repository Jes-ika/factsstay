import { readFileSync } from 'node:fs';
import { buildLedger } from '../src/lib/verify.js';
import { extractFacts } from '../src/lib/extract.js';

function alterValue(simplified, fact) {
  const m = fact.raw.match(/\d/);
  if (!m) return null;
  const idx = simplified.indexOf(fact.raw);
  if (idx === -1) return null;
  const digitAt = idx + simplified.slice(idx).indexOf(m[0]);
  const old = simplified[digitAt];
  const next = old === '9' ? '1' : String(parseInt(old, 10) + 1);
  return simplified.slice(0, digitAt) + next + simplified.slice(digitAt + 1);
}

const name = 'n01b-term-fee';
const orig = readFileSync(new URL(`../eval/corpus/${name}.txt`, import.meta.url), 'utf8');
const simp = readFileSync(new URL(`../eval/factsstay-arm/${name}.txt`, import.meta.url), 'utf8');
const simpFacts = extractFacts(simp);
// replicate seeding: first 4 matching facts, alternating alter/drop; alter => i=0,2,4,6
let seeded = 0;
for (let i = 0; i < simpFacts.length && seeded < 2; i++) {
  const f = simpFacts[i];
  if (!['money', 'date', 'time', 'count'].includes(f.cat)) continue;
  if (seeded % 2 !== 0) { seeded++; continue; } // skip drops
  const corrupted = alterValue(simp, f);
  if (!corrupted) { seeded++; continue; }
  seeded++;
  console.log(`SEEDED ALTER on (${f.cat}) "${f.raw}" weak=${f.weak}`);
  const { ledger } = buildLedger(orig, corrupted);
  for (const l of ledger.filter(x => x.tier !== 'survived' || x.cat === f.cat)) {
    console.log(`  ${l.tier}${l.weak ? '(weak)' : ''} | ${l.cat} | ${JSON.stringify(l.original)} -> ${JSON.stringify(l.simplified)}`);
  }
}
