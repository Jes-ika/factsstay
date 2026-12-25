// Vercel serverless function. Holds the key; runs simplify -> verify ->
// (if anything is missing or changed) one repair round -> re-verify.
// The model writes text; code decides what survived. Input is sanitized
// (control chars stripped) — dirty payloads get connections dropped by the
// gateway, learned during kill tests.
import { SIMPLIFY_PROMPT, REPAIR_PROMPT } from '../src/lib/prompt.js';
import { buildLedger, readability } from '../src/lib/verify.js';

const MODEL = 'glm-5.3-flash';
const API = 'https://api.z.ai/api/paas/v4/chat/completions';

function sanitize(s) {
  return s.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F\u00A0\u200B\u200C\u200D\uFEFF]/g, ' ').slice(0, 30000);
}

async function callLLM(userContent, { lowEffort = true, maxTokens = 8192 } = {}) {
  let lastErr = null;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      const r = await fetch(API, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${process.env.FS_LLM_API_KEY}` },
        body: JSON.stringify({
          model: MODEL,
          messages: [{ role: 'user', content: userContent }],
          max_tokens: maxTokens,
          temperature: 1,
          top_p: 0.95,
          ...(lowEffort ? { reasoning_effort: 'low' } : {}),
        }),
      });
      const j = await r.json();
      const content = j?.choices?.[0]?.message?.content;
      if (typeof content === 'string' && content.length > 0) return content;
      lastErr = new Error(`empty/invalid response (finish=${j?.choices?.[0]?.finish_reason}, usage=${JSON.stringify(j?.usage)})`);
    } catch (e) { lastErr = e; }
    await new Promise(res => setTimeout(res, 1500 * attempt));
  }
  throw lastErr;
}

function missingListFrom(ledger) {
  const dropped = ledger.filter(l => l.tier === 'dropped').map(l => `- ${l.cat}: "${l.original}" (this fact is missing entirely)`);
  const changed = ledger.filter(l => l.tier === 'changed').map(l => `- ${l.cat}: original says "${l.original}" but the simplified version says "${l.simplified}" — restore the original value`);
  return [...changed, ...dropped].join('\n');
}

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  let body = {};
  try { body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body; } catch {}
  const text = sanitize(String(body.text ?? ''));
  if (text.trim().length < 40) return res.status(400).json({ error: 'Notice text too short (min 40 chars).' });
  if (text.length > 30000) return res.status(400).json({ error: 'Notice too long (max 30000 chars).' });

  // Verify-only mode runs BEFORE any model call: if the user supplied a
  // simplification, the ledger is computed for THAT text — never for a fresh
  // model rewrite beside it.
  const pasted = body.simplified ? sanitize(String(body.simplified)) : null;
  if (pasted) {
    const { ledger, stats } = buildLedger(text, pasted);
    return res.status(200).json({
      simplified: pasted,
      ledger, stats,
      readability: { before: readability(text), after: readability(pasted) },
      trace: [],
      degraded: false,
      verifyOnly: true,
    });
  }

  const trace = [];
  try {
    let simplified = (await callLLM(`${SIMPLIFY_PROMPT}\n\nNotice:\n\n${text}`)).trim();
    let { ledger, stats } = buildLedger(text, simplified);
    trace.push({ stage: 'first-pass', stats: { ...stats } });

    // one repair round when the ledger finds losses or suspicious changes
    const problems = stats.dropped + stats.changed;
    let repairError = null;
    if (problems > 0) {
      const missing = missingListFrom(ledger);
      try {
        const repaired = (await callLLM(`${REPAIR_PROMPT(missing)}\n\nOriginal notice:\n\n${text}\n\nCurrent simplified version:\n\n${simplified}`)).trim();
        const v2 = buildLedger(text, repaired);
        trace.push({ stage: 'after-repair', stats: { ...v2.stats } });
        if (v2.stats.dropped + v2.stats.changed <= problems) {
          simplified = repaired;
          ledger = v2.ledger;
          stats = v2.stats;
        }
      } catch (e) {
        repairError = String(e.message || e).slice(0, 140);
        trace.push({ stage: 'repair-failed', error: repairError });
      }
    }

    const readabilityIn = readability(text);
    const readabilityOut = readability(simplified);
    return res.status(200).json({
      simplified, ledger, stats, trace,
      readability: { before: readabilityIn, after: readabilityOut },
      degraded: false,
      repaired: trace.some(t => t.stage === 'after-repair'),
    });
  } catch (e) {
    // degraded mode: the model is down; verification still works on a
    // user-supplied simplification — same shape as a normal response so the
    // UI never renders undefined fields
    const pasted = body.simplified ? sanitize(String(body.simplified)) : null;
    const v = pasted ? buildLedger(text, pasted) : null;
    return res.status(200).json({
      simplified: pasted,
      ledger: v?.ledger ?? null,
      stats: v?.stats ?? null,
      trace: [],
      readability: { before: readability(text), after: pasted ? readability(pasted) : null },
      degraded: true,
      message: `AI simplify unavailable (${String(e.message).slice(0, 120)}). ${pasted ? 'Verified your pasted simplification instead.' : 'Paste your own simplified text to verify it.'}`,
    });
  }
}
