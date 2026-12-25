// Ledger builder: pairs original facts with simplified facts and classifies.
// Tiers: SURVIVED, DROPPED, ADDED, CHANGED? (review-only, never auto-merged).
//
// Matching rules (v1, deliberately conservative):
//  - exact/normalized key match, or compatible dates ("1 Feb 2026" == "1 Feb")
//  - time facts are reconciled globally by component multiset, so
//    "8:00 AM to 4:00 PM" covers the singles 8:00 AM and 4:00 PM in any
//    direction, and partial leftovers stay visible
//  - money/duration/count facts with EQUAL numeric values and overlapping
//    context (including the fact's own words) match: "3 members" == "teams of 3"
//  - CHANGED? pairs: same category, different value — surfaced for review,
//    never silently merged
import { extractFacts, normalize, numValue, datesCompatible } from './extract.js';

function timeComponents(f) {
  const parts = f.raw.split(/\s+(?:to|until|till|–|-)\s+/i).map(p => p.trim()).filter(Boolean);
  return parts.map(p => normalize(p)); // "9 AM" and "9:00 AM" become equal keys
}

// context overlap including the fact's own non-numeric tokens, so
// "3 members" can meet "teams of 3" through the shared word "teams"
function contextOverlap(f, g) {
  const ownA = (f.raw.match(/[a-z]{3,}/gi) ?? []).map(w => w.toLowerCase());
  const ownB = (g.raw.match(/[a-z]{3,}/gi) ?? []).map(w => w.toLowerCase());
  const wa = new Set([...(f.desc ?? '').split(' ').filter(w => w.length > 3), ...ownA]);
  const wb = [...(g.desc ?? '').split(' ').filter(w => w.length > 3), ...ownB];
  return wb.some(w => wa.has(w));
}

function valuesNear(a, b, cat) {
  if (cat === 'time') {
    const ta = lastMinutes(a.raw), tb = lastMinutes(b.raw);
    if (ta == null || tb == null) return false;
    return Math.abs(ta - tb) <= 180 && samePeriod(a.raw, b.raw);
  }
  const na = numValue(a), nb = numValue(b);
  if (na == null || nb == null) return false;
  const max = Math.max(Math.abs(na), Math.abs(nb));
  if (max === 0) return true;
  if (cat === 'money') {
    // same-context amounts pair as CHANGED? even at large ratios — a 7.6x fee
    // jump is a change to review, not a separate fact
    return Math.abs(na - nb) / max <= 0.6 || contextOverlap(a, b);
  }
  return Math.abs(na - nb) / max <= 0.5;
}

function lastMinutes(raw) {
  const m = raw.match(/(\d{1,2})[:.](\d{2})\s?(AM|PM|am|pm)?/g);
  if (!m || !m.length) return null;
  const last = m[m.length - 1].match(/(\d{1,2})[:.](\d{2})\s?(AM|PM|am|pm)?/);
  let h = parseInt(last[1], 10);
  const min = parseInt(last[2], 10);
  const ap = (last[3] ?? '').toLowerCase();
  if (ap === 'pm' && h !== 12) h += 12;
  if (ap === 'am' && h === 12) h = 0;
  return h * 60 + min;
}

function samePeriod(aRaw, bRaw) {
  const ap = /(\d{1,2})[:.]\d{2}\s?(AM|PM|am|pm)?/g;
  const lastA = (aRaw.match(ap) ?? []).slice(-1)[0] ?? '';
  const lastB = (bRaw.match(ap) ?? []).slice(-1)[0] ?? '';
  const pa = /am|pm/i.exec(lastA)?.[0]?.toLowerCase() ?? '';
  const pb = /am|pm/i.exec(lastB)?.[0]?.toLowerCase() ?? '';
  return pa === '' || pb === '' || pa === pb;
}

export function buildLedger(originalText, simplifiedText) {
  const orig = extractFacts(originalText);
  const simp = extractFacts(simplifiedText);

  const ledger = [];
  const simpFree = [...simp];

  // pass 1: everything except time (time is reconciled globally below)
  const QUARTER_MONTHS = {
    1: ['jan', 'feb', 'mar'], 2: ['apr', 'may', 'jun'],
    3: ['jul', 'aug', 'sep'], 4: ['oct', 'nov', 'dec'],
  };
  for (const of_ of orig) {
    if (of_.cat === 'time') continue;
    let matchedIdx = -1;
    // "Quarter 2" survives if the simplified text names any month of that quarter…
    const q = of_.cat === 'date' && /^\s*q\.?\s?[1-4]\s*$|^\s*quarter\s*[1-4]\s*$/i.test(of_.raw)
      ? of_.raw.match(/[1-4]/)[0] : null;
    if (q) {
      const months = QUARTER_MONTHS[q];
      const qi = simpFree.findIndex(sf => sf.cat === 'date'
        && months.some(m => sf.raw.toLowerCase().includes(m)));
      if (qi >= 0) {
        const sf = simpFree[qi];
        simpFree.splice(qi, 1);
        ledger.push({ tier: 'survived', cat: 'date', original: of_.raw, simplified: sf.raw });
        continue;
      }
    }
    // …and a month-name fact survives against a quarter token the other way
    // ("November 2025" == "Quarter 4"), including inside ranges ("April–June")
    const monthMatch = of_.cat === 'date' && !q
      ? of_.raw.toLowerCase().match(/jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec/)
      : null;
    if (monthMatch) {
      const mon = monthMatch[0];
      const qOf = Object.entries(QUARTER_MONTHS).find(([, ms]) => ms.includes(mon))?.[0];
      if (qOf) {
        const qi = simpFree.findIndex(sf => sf.cat === 'date'
          && /^\s*q\.?\s?[1-4]\s*$|^\s*quarter\s*[1-4]\s*$/i.test(sf.raw)
          && sf.raw.match(/[1-4]/)?.[0] === qOf);
        if (qi >= 0) {
          const sf = simpFree[qi];
          simpFree.splice(qi, 1);
          ledger.push({ tier: 'survived', cat: 'date', original: of_.raw, simplified: sf.raw });
          continue;
        }
      }
    }
    for (let i = 0; i < simpFree.length; i++) {
      const sf = simpFree[i];
      if (sf.cat !== of_.cat) continue;
      if (of_.key === sf.key) { matchedIdx = i; break; }
      if (of_.cat === 'date' && datesCompatible(of_.dateKey, sf.dateKey)) { matchedIdx = i; break; }
      if (['money', 'duration', 'count'].includes(of_.cat)) {
        const na = numValue(of_), nb = numValue(sf);
        if (na != null && nb != null && na === nb && contextOverlap(of_, sf)) { matchedIdx = i; break; }
      }
    }
    if (matchedIdx >= 0) {
      const sf = simpFree[matchedIdx];
      simpFree.splice(matchedIdx, 1);
      ledger.push({ tier: 'survived', cat: of_.cat, original: of_.raw, simplified: sf.raw });
    } else {
      ledger.push({
        tier: 'dropped', cat: of_.cat, original: of_.raw, simplified: null,
        desc: of_.desc, dateKey: of_.dateKey, weak: Boolean(of_.weak),
      });
    }
  }

  const added = [...simpFree];

  // pass 2: time reconciliation by component multiset
  const origTimes = orig.filter(f => f.cat === 'time');
  const simpTimes = added.filter(f => f.cat === 'time').map(f => ({ f, parts: timeComponents(f) }));
  const simpRemaining = simpTimes.map(({ parts }) => [...parts]);
  const simpUsedCount = simpTimes.map(() => 0);
  for (const ot of origTimes) {
    const need = timeComponents(ot);
    const take = [];
    let ok = true;
    for (const p of need) {
      const idx = simpRemaining.findIndex(parts => parts.includes(p));
      if (idx === -1) { ok = false; break; }
      take.push([idx, p]);
    }
    if (ok) {
      for (const [idx, p] of take) {
        simpRemaining[idx].splice(simpRemaining[idx].indexOf(p), 1);
        simpUsedCount[idx]++;
      }
      ledger.push({ tier: 'survived', cat: 'time', original: ot.raw, simplified: ot.raw });
    } else {
      ledger.push({ tier: 'dropped', cat: 'time', original: ot.raw, simplified: null, desc: ot.desc });
    }
  }
  for (let i = 0; i < simpTimes.length; i++) {
    if (simpUsedCount[i] === 0) added.push(simpTimes[i].f); // fully unconsumed -> "added" candidate
  }
  const addedNonTime = added.filter(a => a.cat !== 'time');

  // pass 3: dropped + added same-category pairs -> CHANGED? review
  for (const d of ledger.filter(l => l.tier === 'dropped')) {
    for (let i = 0; i < addedNonTime.length; i++) {
      const a = addedNonTime[i];
      if (a.cat !== d.cat) continue;
      let pairable = valuesNear({ raw: d.original, desc: d.desc }, a, d.cat);
      if (d.cat === 'date') {
        pairable = d.dateKey && a.dateKey
          && d.dateKey.md.split('-')[0] === a.dateKey.md.split('-')[0]
          && d.dateKey.md !== a.dateKey.md;
      }
      if (pairable) {
        d.tier = 'changed';
        d.simplified = a.raw;
        addedNonTime.splice(i, 1);
        break;
      }
    }
  }
  for (const a of addedNonTime) {
    ledger.push({ tier: 'added', cat: a.cat, original: null, simplified: a.raw });
  }

  const order = { changed: 0, dropped: 1, added: 2, survived: 3 };
  ledger.sort((x, y) => order[x.tier] - order[y.tier] || x.cat.localeCompare(y.cat));

  const stats = {
    total: orig.length,
    survived: ledger.filter(l => l.tier === 'survived').length,
    dropped: ledger.filter(l => l.tier === 'dropped' && !l.weak).length,
    weakDropped: ledger.filter(l => l.tier === 'dropped' && l.weak).length,
    changed: ledger.filter(l => l.tier === 'changed').length,
    added: ledger.filter(l => l.tier === 'added').length,
  };
  return { ledger, stats, origFacts: orig, simpFacts: simp };
}

// Flesch-Kincaid grade level, small implementation.
function syllables(word) {
  const w = word.toLowerCase().replace(/[^a-z]/g, '');
  if (w.length <= 3) return 1;
  const groups = w.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '').match(/[aeiouy]{1,2}/g);
  return groups ? groups.length : 1;
}

export function readability(text) {
  const sentences = Math.max(1, (text.match(/[.!?]+/g) ?? []).length);
  const words = (text.match(/[A-Za-z]+/g) ?? []);
  if (words.length === 0) return { grade: 0, words: 0, sentences };
  const syl = words.reduce((acc, w) => acc + syllables(w), 0);
  const grade = 0.39 * (words.length / sentences) + 11.8 * (syl / words.length) - 15.59;
  return { grade: Math.round(grade * 10) / 10, words: words.length, sentences };
}
