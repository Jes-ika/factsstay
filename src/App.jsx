import React, { useState, useRef } from 'react';
import mammoth from 'mammoth/mammoth.browser';

const TIER_META = {
  changed: { label: 'CHANGED?', cls: 'tier-changed', hint: 'value differs from original — check this one' },
  dropped: { label: 'MISSING', cls: 'tier-dropped', hint: 'in the original, gone from the simplified version' },
  added: { label: 'ADDED', cls: 'tier-added', hint: 'appears in the simplified version, not in the original' },
  survived: { label: 'KEPT', cls: 'tier-survived', hint: 'present with the same value' },
};

export default function App() {
  const [original, setOriginal] = useState('');
  const [simplified, setSimplified] = useState('');
  const [result, setResult] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);
  const [verifyOnly, setVerifyOnly] = useState(false);
  const fileRef = useRef(null);

  async function handleCheck() {
    setError(null); setBusy(true); setVerifyOnly(false); setResult(null);
    try {
      const r = await fetch('/api/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: original }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || `HTTP ${r.status}`);
      setResult(j);
      if (j.simplified) setSimplified(j.simplified);
      if (j.degraded) setVerifyOnly(true);    } catch (e) { setError(String(e.message || e)); }
    finally { setBusy(false); }
  }

  async function handleVerifyPasted() {
    setError(null); setBusy(true); setResult(null);
    try {
      const r = await fetch('/api/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ text: original, simplified }),
      });
      const j = await r.json();
      if (!r.ok) throw new Error(j.error || `HTTP ${r.status}`);
      setResult(j); // server returns verifyOnly: true; NOT forced degraded
    } catch (e) { setError(String(e.message || e)); }
    finally { setBusy(false); }
  }

  async function handleDocx(file) {
    try {
      const buf = await file.arrayBuffer();
      const { value } = await mammoth.extractRawText({ arrayBuffer: buf });
      setOriginal(value.trim());
    } catch (e) { setError(`Could not read that file: ${e}`); }
  }

  const s = result?.stats;
  const banner = !result || !s
    ? null
    : s.total === 0
    ? { cls: 'banner-warn', text: 'No facts detected in this text — FactsStay can only certify detected values, not meaning. Read it yourself before relying on it.' }
    : s.dropped === 0 && s.changed === 0
    ? { cls: 'banner-good', text: `All ${s.total} detected facts found — the values survived. Meaning still deserves your own read.` }
    : s.changed === 0
    ? { cls: 'banner-warn', text: `${s.dropped} fact${s.dropped === 1 ? ' is' : 's are'} missing from the simplified version. Check the ledger.` }
    : { cls: 'banner-bad', text: `${s.changed} possible value change${s.changed === 1 ? '' : 's'} and ${s.dropped} missing fact${s.dropped === 1 ? '' : 's'}. Check the ledger before sending.` };

  return (
    <div className="wrap">
      <header>
        <h1>FactsStay</h1>
        <p className="tag">Simplify a school notice. Then see exactly what survived — values checked by code, meaning still yours to judge.</p>
      </header>

      <section className="pane-col">
        <div className="pane-head">
          <label>Original notice</label>
          <span className="pane-actions">
            <input type="file" accept=".docx" ref={fileRef} style={{ display: 'none' }}
              onChange={e => e.target.files[0] && handleDocx(e.target.files[0])} />
            <button className="ghost" onClick={() => fileRef.current.click()}>Upload .docx</button>
          </span>
        </div>
        <textarea value={original} onChange={e => setOriginal(e.target.value)}
          placeholder="Paste the full notice here (min 40 chars)…" rows={12} />
        <div className="pane-head" style={{ marginTop: 14 }}>
          <label>Simplified version — paste your own to verify that exact text</label>
        </div>
        <textarea value={simplified} onChange={e => setSimplified(e.target.value)}
          placeholder="Optional. Paste a simplification you already have (e.g., a chatbot's summary) — the verifier will check this exact text against the original above." rows={7} />
        <div className="btnrow">
          <button className="primary" onClick={handleCheck} disabled={busy || original.trim().length < 40}>
            {busy ? 'Checking…' : 'Simplify + verify'}
          </button>
          <button className="ghost" onClick={handleVerifyPasted}
            disabled={busy || original.trim().length < 40 || simplified.trim().length < 20}>
            Verify a simplification I already have
          </button>
        </div>
        {error && <p className="error">{error}</p>}
      </section>

      {result && (
        <>
          <div className={banner.cls}>{banner.text}</div>
          {result.degraded && <div className="banner-degraded">{result.message}</div>}
          {result.repaired && <div className="banner-degraded">Auto-repair ran: first pass missed {result.trace?.[0]?.stats?.dropped ?? '?'} fact(s) → after repair: {s?.dropped ?? 0} missing, {s?.changed ?? 0} changed. (Trace kept in the response for transparency.)</div>}

          <section className="two-col">
            <div>
              <h3>Original ({result.readability.before.words} words, grade {result.readability.before.grade})</h3>
              <pre className="doc">{original}</pre>
            </div>
            <div>
              <h3>Simplified ({result.readability.after.words} words, grade {result.readability.after.grade})</h3>
              <pre className="doc">{result.simplified}</pre>
            </div>
          </section>

          <section className="ledger">
            <h3>Fact ledger — {s.total} facts found in the original</h3>
            <table>
              <thead><tr><th>Status</th><th>What</th><th>Original</th><th>Simplified</th></tr></thead>
              <tbody>
                {result.ledger.map((l, i) => (
                  <tr key={i} className={`${TIER_META[l.tier].cls}${l.weak ? ' weakrow' : ''}`}>
                    <td className="tiercell">{TIER_META[l.tier].label}{l.weak ? ' (metadata)' : ''}</td>
                    <td className="catcell">{l.cat}</td>
                    <td>{l.original ?? '—'}</td>
                    <td>{l.simplified ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="hint">{s.survived} kept · {s.dropped} missing · {s.changed} changed? · {s.added} added{s.weakDropped ? ` · ${s.weakDropped} metadata-only missing (shown, not counted)` : ''} — "changed?" pairs are flagged for you to judge, never auto-merged.</p>
          </section>
        </>
      )}

      <footer>
        <p>Facts are extracted from your text by code, never by the model. The model only writes the simplified version; code decides what survived. Verifying your own pasted simplification runs without any AI call.</p>
      </footer>
    </div>
  );
}
