// Arm B of the two-arm eval: the FactsStay pipeline (constrained prompt +
// verify + auto-repair) over all 9 notices. Writes outputs for the README table.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import handler from '../api/check.js';

const key = readFileSync(new URL('../.env', import.meta.url), 'utf8').match(/^FS_LLM_API_KEY=(.+)$/m)?.[1]?.trim();
if (!key) { console.error('no key'); process.exit(1); }
process.env.FS_LLM_API_KEY = key;

const NOTICES = [
  'n01-real-trim', 'n01b-term-fee', 'n02b-ptm', 'n03-annual-day',
  'n04-exam-schedule', 'n05-transport-revision', 'n06-library-week',
  'n07-winter-uniform', 'n08-science-exhibition',
];

const OUT = new URL('../eval/factsstay-arm/', import.meta.url);
mkdirSync(OUT, { recursive: true });

const rows = [];
for (const name of NOTICES) {
  const orig = readFileSync(new URL(`../../killtest/notices/${name}.txt`, import.meta.url), 'utf8');
  const req = { method: 'POST', body: { text: orig } };
  const res = { statusCode: 0, body: null, status(c) { this.statusCode = c; return this; }, json(o) { this.body = o; return this; } };
  const t0 = Date.now();
  try {
    await handler(req, res);
  } catch (e) {
    console.error(`${name}: handler threw ${e}`);
    continue;
  }
  const ms = Date.now() - t0;
  if (res.statusCode !== 200 || !res.body?.stats) {
    console.error(`${name}: FAILED status=${res.statusCode}`);
    continue;
  }
  const { simplified, stats, trace, repaired, readability } = res.body;
  writeFileSync(new URL(`./${name}.txt`, OUT), simplified);
  writeFileSync(new URL(`./${name}.json`, OUT), JSON.stringify(res.body, null, 2));
  rows.push({ name, ...stats, repaired, ms, gradeIn: readability.before.grade, gradeOut: readability.after.grade });
  console.log(`${name}: kept=${stats.survived}/${stats.total} dropped=${stats.dropped} changed=${stats.changed} added=${stats.added} repaired=${repaired} ${ms}ms`);
}
writeFileSync(new URL('./summary.json', OUT), JSON.stringify(rows, null, 2));
const tot = rows.reduce((a, r) => ({ total: a.total + r.total, dropped: a.dropped + r.dropped, changed: a.changed + r.changed, added: a.added + r.added }), { total: 0, dropped: 0, changed: 0, added: 0 });
console.log(`\nARM B TOTALS: ${tot.total} facts, dropped=${tot.dropped} changed=${tot.changed} added=${tot.added}`);
console.log(`(Arm A plain-prompt totals for comparison: ~90 manifest facts, ~11 dropped + 1 soft change — see killtest/notices/SCORE-RESULTS.txt)`);
