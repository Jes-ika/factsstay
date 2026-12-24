# FactsStay

**Simplify a school notice. Then *prove* nothing important went missing.**

FactsStay rewrites a school notice in simple English, then shows a parent a
fact-by-fact ledger — every amount, date, time, count and name from the
original — marked **KEPT / MISSING / CHANGED? / ADDED**. The model writes the
simplified text; **code decides what survived**. If the first pass loses
facts, one automatic repair round reinstates them, and the trace of every
round is shown.

Built for [ForgeHacks December 2026](https://forgehacks-december-2026.devpost.com/).

## Why

Parents with limited English literacy rely on simplified school notices. We
measured what a stock chatbot actually does to them:

- **A plain "simplify this" prompt silently drops ~13% of facts** (11 of ~90
  manifest facts across 9 notices) — a fee breakdown, an exam answer-viewing
  session, a waitlist deadline, timetable times. **Not one value came out
  wrong**; the failure mode is *omission*, which a parent cannot detect,
  because you can't tell what's missing from a notice you never saw in full.
- 28.1% of US adults ages 16–65 read at PIAAC Level 1 or below in 2023, up
  from 19% in 2017 ([NCES](https://nces.ed.gov/surveys/piaac/2023/national_results.asp)).
  In India, only 48.8% of Class 5 children could read a Class 2 text in 2024
  ([ASER 2024](https://asercentre.org/wp-content/uploads/2022/12/ASER-2024-National-findings.pdf))
  — the children bringing these notices home are often the household's only
  fluent reader.

## Run it

```bash
npm install
cp .env.example .env        # add your z.ai API key (server-side only)
npm run dev                 # http://localhost:3000  (vite, proxies /api to :3000)
```

Deployed: **[factsstay.vercel.app](https://factsstay.vercel.app)** — paste a notice, press
**Simplify + verify**, read the ledger. `Verify a simplification I already
have` runs the pure-code path on any text you supply; it works with no model
call at all.

## How it works

```mermaid
flowchart LR
    A[Notice text] --> B[Simplify - GLM-5.3, constrained prompt]
    A --> C[Fact extractor - pure code: money, dates, times, counts, names]
    B --> D[Fact extractor - same code, on the output]
    C --> E[Ledger matcher - pure code]
    D --> E
    E --> F{facts missing or changed?}
    F -- yes --> G[Repair round: model reinstates the missing list] --> H[Re-verify]
    F -- no --> I[Verdict banner + ledger + side-by-side + readability]
    H --> I
```

- **Extraction** (`src/lib/extract.js`): regex + normalizers, char spans,
  word-forms ("twelve"), Indian digit grouping (1,00,250), Roman numerals
  (Class IX), date equivalence ("1 Feb 2026" == "1 Feb"). No model involved.
- **Verification** (`src/lib/verify.js`): category-aware matching, time-range
  splitting ("8:00 AM to 4:00 PM" covers the singles), equal-value +
  shared-context matching ("3 members" == "teams of 3"). Ambiguous pairs are
  surfaced as **CHANGED?** for the human — never auto-merged, never dropped.
- **Simplify/repair** (`api/check.js`): `glm-5.3-flash`, `reasoning_effort:
  low`, structured retries, input sanitization. One repair round maximum;
  the trace is returned to the UI.

## Why this is not a prompt wrapper

The model's only job is producing text. Every claim the product makes —
"nothing was lost" — is established by deterministic code comparing extracted
facts. Degraded mode proves the split: if the model is unavailable, the
verifier still runs on a pasted simplification, because verification does not
need the model at all. The repair loop is driven by the ledger's output, not
by hope that the model "tried harder".

## Measured results

**Two-arm comparison** — same 9 notices, same model, single shot each:

| Arm | Facts found | Dropped | Changed | Added |
|---|---|---|---|---|
| A: plain prompt ("Simplify this notice for a parent…") | ~90 | **11** | 1 (soft) | 0 |
| B: FactsStay pipeline (constrained + verify + auto-repair) | 175 | **0** | **0** | **0** |

Arm B: 175/175 facts kept across 9/9 notices; 1 notice required the repair
round and recovered (trace in `eval/factsstay-arm/*.json`). Latency
5–11 s/notice.

**Verifier recall on seeded sabotage** (`tools/seed-eval.mjs`, Intact-comparable
protocol — corruptions planted in the simplified text, detection by the ledger):

| Corruption type | Caught | Rate |
|---|---|---|
| Value alteration (numbers changed) | 18/18 | **100%** |
| Sentence drop (fact's sentence deleted) | 13/18 | 72% |
| **Overall** | **31/36** | **86%** |

False alarms on clean pairs: **0 across 9 notices**. Reference point: Intact
(Devpost, GenHacks) reported catching 8/17 seeded alterations (47%).

Honest note on the 5 drop "misses": every one is a case where the same fact
*value* survives elsewhere in the simplified text (e.g., the date dropped from
the opening line still appears in the fee section), so the ledger correctly
reports no loss. The 86% is therefore a conservative floor on true
loss-detection, and every miss was verified to be a non-loss by hand.

**Corpus disclosure:** 8 of 9 evaluation notices were written by us in a
realistic Indian school register; 1 is a real published fee circular (The
Indian School, Second Shift, dated 2016). The corpus, facts manifest, both
arms' outputs, and the seed-eval log are in `eval/`.

## Prior art (and what's different)

- [Intact](https://devpost.com/software/intact-see-which-health-details-survived-ai-simplification)
  (GenHacks) — closest mechanism: code-checked survival of limits/times/amounts
  in *health* texts, fixed word-list extraction, 8/17 recall. FactsStay: school
  notices (deadlines and money), broader extraction (word-forms, Indian
  formats, Roman numerals), a visible ledger with tiers, repair loop, and a
  measured 86%/100% against the same style of protocol.
- [ClearBridge](https://devpost.com/software/clearbridge-plain-language-companion)
  — school notices to plain language, but ships no verification UI or diff.
- [Rewordify](https://rewordify.com) — rule/database word substitution, no
  fact checking. Microsoft [Immersive Reader](https://learn.microsoft.com/en-us/azure/ai-services/immersive-reader/overview)
  — display supports (syllables, read-aloud), does not rewrite text.
- Hemingway — readability highlighting only; its paid rewriter has no
  preservation check.

We do **not** claim category novelty for "AI simplification with checks."
The contribution we demonstrate: a *verified* simplification loop where a
ledger, not the model, certifies preservation — with recall, false-alarm
rates, and the two-arm baseline published as measured.

## Limitations (all real, none hidden)

- Numbers, dates, times, counts, names — not free-text meaning. A paraphrased
  rule ("non-programmable" → "simple") is caught only when it changes an
  extracted value; purely verbal softening is out of scope by design.
- English in, English out. No translation.
- Paste + .docx only; no PDF/OCR.
- Metadata-style dates ("Date: …", "Ref: …") are still listed when missing but
  marked **(metadata)** and not counted as losses; quarter↔month paraphrases
  ("Quarter 2" ↔ "April–June 2026") match in both directions. Residual noise
  on clean pairs: 0 false alarms across the 9-notice corpus.
- A month-year original ("March 2016") cannot certify a specific day; the
  ledger surfaces that as CHANGED? for review rather than silently accepting
  the simplified version's day.
- Seeded-corruption recall is measured on our own corruption generator; a
  larger, independently authored corruption set would strengthen it. (The
  harness already paid for itself: during polish it caught a matcher
  regression that had dropped value-alteration recall from 18/18 to 4/18 —
  fixed and re-measured before deployment.)

## What we'd build next, if there were time

Context-aware drop detection (descriptor-level matching for recurring values),
multi-language extraction, PDF/OCR ingestion, a "safe to send home" export for
schools, and a human-rated readability study.

## Build log (during the hackathon)

- Dec 24: killed a different project idea with a measured kill test (a stock
  prompt solved that task better than our planned pipeline — 9/10 recall, 0
  false alarms; the idea had no moat). Built a 2nd kill test for this idea:
  measured the plain-prompt mangling rate (13%, all omission). Scaffolded the
  app; validated the ledger against the hand-adjudicated kill-test pairs;
  ran both eval arms; ran the seeded-corruption eval.
- Dec 25–27: repair loop, evaluation tables, README/written description,
  deployment, demo video. (See Devpost submission for the final state.)
