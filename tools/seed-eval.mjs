// Seeded-corruption eval: measures the VERIFIER's recall on deliberately
// corrupted simplifications, plus false alarms on clean ones.
// Protocol mirrors Intact (GenHacks) so the 8/17 comparison is fair:
//   - value-alter: change a number in a fact's value in the simplified text
//   - drop: remove the sentence containing the fact
// Detection: value-alter -> a CHANGED? entry pairing that fact/value, or
//            MISSING(fact) + ADDED(new value); drop -> MISSING(fact).
// Deterministic: facts seeded in document order, alternating alter/drop.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { buildLedger } from '../src/lib/verify.js';
import { extractFacts, normalize } from '../src/lib/extract.js';

const NOTICES = [
  'n01-real-trim', 'n01b-term-fee', 'n02b-ptm', 'n03-annual-day',
  'n04-exam-schedule', 'n05-transport-revision', 'n06-library-week',
  'n07-winter-uniform', 'n08-science-exhibition',
];

function alterValue(simplified, fact) {
  const m = fact.raw.match(/\d/);
  if (!m) return null; // skip roman-only facts
  const idx = simplified.indexOf(fact.raw);
  if (idx === -1) return null;
  const digitAt = idx + simplified.slice(idx).indexOf(m[0]);
  const old = simplified[digitAt];
  const next = old === '9' ? '1' : String(parseInt(old, 10) + 1);
  const corrupted = simplified.slice(0, digitAt) + next + simplified.slice(digitAt + 1);
  const newValue = corrupted.slice(idx, idx + fact.raw.length + 2);
  return { corrupted, newValue };
}

function dropSentence(simplified, fact) {
  const idx = simplified.indexOf(fact.raw);
  if (idx === -1) return null;
  const sentences = simplified.split(/(?<=[.!?])\s+/);
  for (let i = 0; i < sentences.length; i++) {
    if (sentences[i].includes(fact.raw)) {
      if (sentences.length <= 1) return null;
      const corrupted = sentences.filter((_, j) => j !== i).join(' ');
      return { corrupted };
    }
  }
  return null;
}

function detectDrop(orig, corrupted, factRaw) {
  const { ledger } = buildLedger(orig, corrupted);
  return ledger.some(l => l.tier === 'dropped' && normalize(l.original) === normalize(factRaw));
}

function detectAlter(orig, corrupted, factRaw, newValue) {
  const { ledger } = buildLedger(orig, corrupted);
  const nf = normalize(factRaw);
  const nv = normalize(newValue ?? '');
  return ledger.some(l =>
    (l.tier === 'changed' && (
      normalize(l.original ?? '').includes(nf) || nf.includes(normalize(l.original ?? '')) ||
      (nv && normalize(l.simplified ?? '').includes(nv.slice(0, 6)))
    )) ||
    (l.tier === 'dropped' && normalize(l.original ?? '') === nf)
  );
}

const results = [];
let total = 0, caught = 0;
const byKind = { alter: { n: 0, caught: 0 }, drop: { n: 0, caught: 0 } };
const faByNotice = [];

for (const name of NOTICES) {
  const orig = readFileSync(new URL(`../eval/corpus/${name}.txt`, import.meta.url), 'utf8');
  const simp = readFileSync(new URL(`../eval/factsstay-arm/${name}.txt`, import.meta.url), 'utf8');

  // false alarms on the clean pair
  const clean = buildLedger(orig, simp);
  faByNotice.push({ name, dropped: clean.stats.dropped, changed: clean.stats.changed });

  const simpFacts = extractFacts(simp);
  let seeded = 0;
  for (let i = 0; i < simpFacts.length && seeded < 4; i++) {
    const f = simpFacts[i];
    if (!['money', 'date', 'time', 'count'].includes(f.cat)) continue;
    const kind = seeded % 2 === 0 ? 'alter' : 'drop';
    let attempt;
    if (kind === 'alter') attempt = alterValue(simp, f);
    else attempt = dropSentence(simp, f);
    if (!attempt) continue;
    seeded++;
    total++; byKind[kind].n++;
    const ok = kind === 'alter'
      ? detectAlter(orig, attempt.corrupted, f.raw, attempt.newValue ?? '')
      : detectDrop(orig, attempt.corrupted, f.raw);
    if (ok) { caught++; byKind[kind].caught++; }
    results.push({ notice: name, kind, cat: f.cat, fact: f.raw, detected: ok });
  }
}

const faTotal = faByNotice.reduce((a, r) => a + r.dropped + r.changed, 0);
mkdirSync(new URL('../eval/', import.meta.url), { recursive: true });
writeFileSync(new URL('../eval/seed-eval.json', import.meta.url), JSON.stringify({ results, faByNotice, byKind }, null, 2));

console.log(`SEEDED: ${total} corruptions (${byKind.alter.n} alter / ${byKind.drop.n} drop)`);
console.log(`DETECTED: ${caught}/${total} = ${Math.round((caught / total) * 100)}%  (alter ${byKind.alter.caught}/${byKind.alter.n}, drop ${byKind.drop.caught}/${byKind.drop.n})`);
console.log(`REFERENCE: Intact (GenHacks) caught 8/17 = 47%`);
console.log(`FALSE ALARMS on clean pairs: ${faTotal} across ${NOTICES.length} notices (${(faTotal / NOTICES.length).toFixed(1)}/notice)`);
console.log('\nmisses:');
for (const r of results.filter(x => !x.detected)) console.log(`  MISS ${r.notice} [${r.kind}] (${r.cat}) "${r.fact}"`);
