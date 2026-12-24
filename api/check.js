// Vercel serverless function. Holds the key; runs simplify + verify.
// Input never reaches the model un-sanitized (control chars stripped) — the
// gateway drops dirty payloads, learned the hard way during kill tests.
import { SIMPLIFY_PROMPT } from '../src/lib/prompt.js';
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

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'POST only' });
  let body = {};
  try { body = typeof req.body === 'string' ? JSON.parse(req.body) : req.body; } catch {}
  const text = sanitize(String(body.text ?? ''));
  if (text.trim().length < 40) return res.status(400).json({ error: 'Notice text too short (min 40 chars).' });
  if (text.length > 30000) return res.status(400).json({ error: 'Notice too long (max 30000 chars).' });

  try {
    const simplified = (await callLLM(`${SIMPLIFY_PROMPT}\n\nNotice:\n\n${text}`)).trim();
    const { ledger, stats } = buildLedger(text, simplified);
    const readabilityIn = readability(text);
    const readabilityOut = readability(simplified);
    return res.status(200).json({
      simplified, ledger, stats,
      readability: { before: readabilityIn, after: readabilityOut },
      degraded: false,
    });
  } catch (e) {
    // degraded mode: verification still works on a user-supplied simplification
    const { ledger, stats } = body.simplified
      ? buildLedger(text, sanitize(String(body.simplified)))
      : null;
    return res.status(200).json({
      simplified: body.simplified ? sanitize(String(body.simplified)) : null,
      ledger, stats,
      degraded: true,
      message: `AI simplify unavailable (${String(e.message).slice(0, 120)}). ${body.simplified ? 'Verified your pasted simplification instead.' : 'Paste your own simplified text to verify it.'}`,
    });
  }
}
