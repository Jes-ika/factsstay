// Validates extract+verify against the ADJUDICATED kill-test pairs (real data).
// Expected: n05 (transport) ≈ 0 dropped — baseline was clean.
//           n08 (exhibition) shows the waitlist/time drops.
//           n04 (exams) shows the answer-viewing drop.
import { readFileSync } from 'node:fs';
import { buildLedger, readability } from '../src/lib/verify.js';

const pairs = [
  ['n05-transport-revision', '../../killtest/notices/n05-transport-revision.txt'],
  ['n08-science-exhibition', '../../killtest/notices/n08-science-exhibition.txt'],
  ['n04-exam-schedule', '../../killtest/notices/n04-exam-schedule.txt'],
  ['n01-real-trim', '../../killtest/notices/n01-real-trim.txt'],
];

for (const [name, origPath] of pairs) {
  const orig = readFileSync(new URL(origPath, import.meta.url), 'utf8');
  const simp = readFileSync(new URL(`../../killtest/notices/out-simplify/${name}.simplified.txt`, import.meta.url), 'utf8');
  const { ledger, stats } = buildLedger(orig, simp);
  console.log(`\n=== ${name}: total=${stats.total} kept=${stats.survived} dropped=${stats.dropped} changed=${stats.changed} added=${stats.added}`);
  for (const l of ledger.filter(x => x.tier !== 'survived')) {
    console.log(`  [${l.tier.toUpperCase()}] (${l.cat}) orig="${l.original}" simp="${l.simplified}"`);
  }
}
const r = readability(readFileSync(new URL('../../killtest/notices/n05-transport-revision.txt', import.meta.url), 'utf8'));
console.log(`\nreadability smoke: n05 grade=${r.grade} words=${r.words}`);
