// Deterministic fact extractor. The model never writes facts; it only writes
// the simplified text. Everything in the ledger comes from this file.
// Categories: money, date, time, duration, count, name.

const MONTHS = 'January|February|March|April|May|June|July|August|September|October|November|December';
const MON = 'Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Sept|Oct|Nov|Dec';

const PATTERNS = [
  ['money', /(?:Rs\.?\s?|₹\s?|INR\s?)\d[\d,]*(?:\.\d+)?(?:\s?x\s?\d+(?:\s?=\s?(?:Rs\.?\s?|₹\s?)?\d[\d,]*(?:\.\d+)?)?)?(?:\s?(?:per|\/)\s?(?:day|month|quarter|year|book|team|child))?(?:\/-)?/gi],
  ['date', new RegExp(`\\b\\d{1,2}(?:st|nd|rd|th)?\\s+(?:${MONTHS}|${MON})\\.?\\s*,?\\s+\\d{4}\\b|\\b(?:${MONTHS})\\s+\\d{1,2}(?:st|nd|rd|th)?\\s*,?\\s+\\d{4}\\b|\\b(?:Mon|Tues|Wednes|Thurs|Fri|Satur|Sun)day\\s*,?\\s+\\d{1,2}(?:st|nd|rd|th)?\\s+(?:${MONTHS}|${MON})\\.?(?:\\s*,?\\s*\\d{4})?\\b|\\b\\d{1,2}\\s+(?:${MONTHS}|${MON})\\.?(?:\\s*,?\\s*\\d{4})?\\b|\\b(?:${MONTHS}|${MON})\\.?\\s+\\d{1,2}(?:st|nd|rd|th)?(?:\\s*,?\\s*\\d{4})?\\b|\\b\\d{1,2}-\\d{1,2}-\\d{2,4}\\b|\\b(?:${MONTHS})\\s+\\d{4}\\b|\\bQ[1-4]\\b|\\bQuarter\\s+[1-4]\\b|\\bmid-(?:${MONTHS})\\b|\\b(?:April|May|June)\\s*[–-]\\s*(?:June|July)\\s+\\d{4}\\b`, 'gi')],
  ['time', /\b\d{1,2}[:.]\d{2}\s?(?:AM|PM|am|pm)?(?:\s?(?:to|–|-|until|till)\s?\d{1,2}[:.]\d{2}\s?(?:AM|PM|am|pm)?)?|\b\d{1,2}\s?(?:AM|PM|am|pm)\b|\bnoon\b|\bmidnight\b/gi],
  ['duration', /\b\d+\s?(?:to\s?\d+\s)?-?\s?(?:minute|minutes|min|hour|hours|day|days|working days|weeks?)\b/gi],
  ['count', /\bteams?\s+of\s+\d+\b|\bup to\s+\d+\s+\w+\b|\bChapter\s+\d+\b|\bsizes?\s+\d+\s?[–-]\s?\d+\b|\bClass(?:es)?\s+[IVXivx]+(?:\s?[–-]\s?[IVXivx]+)?\b|\bClasses?\s+\d+(?:\s?[–-]\s?\d+)?\b|\bRoute\s+\d+(?:-A)?\b|\bRoom\s+\d+\b|\bGate\s+\d+\b|\bextension\s+\d+\b|\b\d+\s+(?:books?|teams?|members?|flags|stops?|slots?|students|participants|entries)\b|\b\d+\s?(?:feet|ft)\s?(?:by|x)\s?\d+(?:\.\d+)?\s?(?:feet|ft)?\b|\bRef(?:erence)?:?\s*[A-Z]{2,}[\/\-][\w\/\-]+/gi],
  ['name', /\b(?:Ms\.|Mrs\.|Mr\.|Dr\.)\s?[A-Z][a-zA-Z]+(?:\s[A-Z][a-zA-Z]+)?/g],
];

// Two facts match if their normalized forms are equal. Numbers lose commas and
// case; dates collapse to a canonical form where possible.
export function normalize(raw) {
  let s = String(raw);
  // Roman numerals only in their uppercase form (Class VI, Route IV) — never
  // lowercase English words like "mix" or "in".
  s = s.replace(/\b([IVXLC]{1,4})\b/g, (m) => {
    const v = romanValue(m);
    return v != null ? String(v) : m;
  });
  s = s.toLowerCase();
  s = s.replace(/₹/g, 'rs.').replace(/inr\s?/g, 'rs.');
  s = s.replace(/[(){}\[\]"']/g, '');
  s = s.replace(/[,\s]/g, '').replace('/-', '');
  s = s.replace(/rs\./g, 'rs');
  // "9 AM" == "9:00 AM": pad lone hours so both normalize to 9:00am
  s = s.replace(/(?<![:\d])(\d{1,2})(am|pm)/g, (_, h, ap) => `${h}:00${ap}`);
  return s;
}

function romanValue(s) {
  const map = { I: 1, V: 5, X: 10, L: 50, C: 100 };
  let total = 0;
  for (let i = 0; i < s.length; i++) {
    const c = map[s[i]];
    if (c == null) return null;
    const next = map[s[i + 1]] ?? 0;
    total += c < next ? -c : c;
  }
  return total;
}

const MONTH_NUM = { jan: 1, feb: 2, mar: 3, apr: 4, may: 5, jun: 6, jul: 7, aug: 8, sep: 9, sept: 9, oct: 10, nov: 11, dec: 12, january: 1, february: 2, march: 3, april: 4, june: 6, july: 7, august: 8, september: 9, october: 10, november: 11, december: 12 };

// Loose date equivalence: "17 January 2026" == "Jan 17" (year elision is fine,
// but never contradicted). Returns "month-day" plus optional year.
function dateKey(raw) {
  const s = raw.toLowerCase().replace(/[,\s]/g, '');
  const m = s.match(/(\d{1,2})(?:st|nd|rd|th)?([a-z]+)(\d{4})?/) || s.match(/([a-z]+)(\d{1,2})(?:st|nd|rd|th)?(\d{4})?/);
  if (m) {
    const a = m[1], b = m[2], y = m[3] ?? '';
    if (MONTH_NUM[b]) return { md: MONTH_NUM[b] + '-' + a, y };
    if (MONTH_NUM[a]) return { md: MONTH_NUM[a] + '-' + b, y };
  }
  const dmy = s.match(/^(\d{1,2})-(\d{1,2})-(\d{2,4})$/);
  if (dmy) return { md: dmy[2] + '-' + dmy[1], y: dmy[3].length === 2 ? '20' + dmy[3] : dmy[3] };
  const my = s.match(/^([a-z]+)(\d{4})$/);
  if (my && MONTH_NUM[my[1]]) return { md: MONTH_NUM[my[1]] + '-?', y: my[2] };
  return null;
}

// dateKey compatibility: exact month-day, years compatible when both present.
// A month-year fact ("March 2016") matches only another month-year fact — it
// cannot certify a specific day the original never stated (those surface as
// CHANGED? for review instead).
export function datesCompatible(a, b) {
  if (!a || !b) return false;
  if (a.md.endsWith('-?') || b.md.endsWith('-?')) return a.md === b.md;
  if (a.md !== b.md) return false;
  if (a.y && b.y && a.y !== b.y) return false;
  return true;
}

export function extractFacts(text) {
  // split glued letter/digit pairs before matching: "by31 March 2016" hides
  // its day from every \b\d pattern, and that exact bug let a lost deadline
  // certify as KEPT. "Class12" -> "Class 12", "9am" -> "9 am".
  const T = text
    .replace(/([A-Za-z])(\d)/g, '$1 $2')
    .replace(/(\d)([A-Za-z])/g, '$1 $2');
  const facts = [];
  for (const [cat, re] of PATTERNS) {
    const seen = new Set();
    for (const m of T.matchAll(re)) {
      const raw = m[0].trim();
      const key = normalize(raw);
      if (seen.has(cat + ':' + key)) continue;
      seen.add(cat + ':' + key);
      const start = m.index;
      // descriptor: up to 6 words before the match, used for change-pairing
      const before = text.slice(Math.max(0, start - 60), start).toLowerCase();
      const descWords = (before.match(/[a-z]+/g) ?? []).slice(-5).join(' ');
      const dk = cat === 'date' ? dateKey(raw) : null;
      // metadata-ish dates ("Date: 12 January 2026", "Ref: ...") are weak:
      // losing them is not a parent-actionable loss, but they stay visible
      const weak = cat === 'date' && /\b(date|ref|circular)\b/i.test(descWords);
      facts.push({ cat, raw, key, start, end: start + raw.length, desc: descWords, dateKey: dk, weak });
    }
  }
  // order by position for highlighting
  return facts.sort((a, b) => a.start - b.start);
}

export function numValue(f) {
  const nums = f.raw.match(/\d[\d,]*(?:\.\d+)?/g);
  if (nums && nums.length) return parseFloat(nums[nums.length - 1].replace(/,/g, ''));
  // roman-numeral fallback: "Class IX" carries the value 9
  const romans = f.raw.match(/\b[IVXLC]{1,4}\b/g);
  if (romans && romans.length) {
    const v = romanValue(romans[romans.length - 1]);
    if (v != null) return v;
  }
  return null;
}
