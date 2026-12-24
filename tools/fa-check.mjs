import { readFileSync } from 'node:fs';
import { buildLedger } from '../src/lib/verify.js';

for (const name of ['n01b-term-fee', 'n05-transport-revision']) {
  const orig = readFileSync(new URL(`../eval/corpus/${name}.txt`, import.meta.url), 'utf8');
  const simp = readFileSync(new URL(`../eval/factsstay-arm/${name}.txt`, import.meta.url), 'utf8');
  const { ledger } = buildLedger(orig, simp);
  console.log(`=== ${name}`);
  for (const l of ledger.filter(x => x.tier !== 'survived')) {
    console.log(`  ${l.tier}${l.weak ? '(weak)' : ''} | ${l.cat} | orig=${JSON.stringify(l.original)} simp=${JSON.stringify(l.simplified)} desc=${JSON.stringify(l.desc)}`);
  }
}
