# FactsStay

**Simplify a school notice. Then see — fact by fact — exactly what survived.**

🔗 **Live: [factsstay.vercel.app](https://factsstay.vercel.app)** — paste a notice, press **Simplify + verify**, read the ledger.
Built for [ForgeHacks December 2026](https://forgehacks-december-2026.devpost.com/) · track: Education · solo build.

![FactsStay result view](docs/screenshot-full.png)

## The problem, measured

Millions of parents can't read school notices fluently — 28% of US adults (16–65) read at
PIAAC Level 1 or below ([NCES 2023](https://nces.ed.gov/surveys/piaac/2023/national_results.asp));
in India only ~49% of Class 5 children can read a Class 2 text
([ASER 2024](https://asercentre.org/wp-content/uploads/2022/12/ASER-2024-National-findings.pdf)).
The common workaround: paste the notice into a chatbot and trust the summary.

We measured what that trust costs, across 9 notices with a hand-built facts manifest:

- A plain *"simplify this notice"* prompt **silently dropped ~13% of facts** — a fee
  breakdown, an exam answer-viewing session, a waitlist deadline, timetable times.
- **Not one value came out wrong.** The failure mode is *omission*, and omission is
  invisible: you cannot tell what's missing from a notice you never saw in full.

That measurement is the product brief: the tool must not simplify better — it must make
**proof of survival** possible.

## What FactsStay does

1. **Simplify** — the model rewrites the notice under a fact-preservation prompt.
2. **Extract** — pure code pulls every money amount, date, time, duration, count and name
   from *both* versions (Indian digit grouping like 1,00,250, Roman numerals like Class IX,
   date equivalence like "1 Feb 2026" == "1 Feb", time-range splitting, quarter↔month
   matching, glued letter/digit pairs like "by31" split before matching).
3. **Certify** — a ledger classifies each fact: **KEPT / MISSING / CHANGED? / ADDED**.
   Ambiguous pairs are surfaced for the human; nothing is silently merged or dropped.
4. **Repair** — if the first pass loses facts, one automatic round reinstates exactly the
   missing list and re-verifies; the trace of every round is shown.
5. **Degrade honestly** — the model down? Paste your own simplification and the verifier
   still runs: **verification needs no model at all.**

Also in the box: `.docx` upload, Flesch-Kincaid grade delta (proof of readability, not
just a claim), metadata dates shown but flagged *(metadata)* so they never inflate the
loss count.

## Demo: catch sabotage yourself

Run the app on `docs/demo/n08-sabotaged.txt` (the simplified exhibition notice, with the
fee changed and the timetable deleted) using **Verify a simplification I already have**,
with `eval/corpus/n08-science-exhibition.txt` as the original. The ledger fires:

```
CHANGED?  money  "Rs. 150 per team"  ->  "Rs. 1,150 per team"
MISSING   time   "9:30 AM" / "9:15 AM" / "12:45 PM" / "1:00 PM"
```

## Run it

```bash
npm install
cp .env.example .env        # add your z.ai API key (server-side only, never shipped)
npm run dev                 # vite on :5173, /api proxied to :3000 — or `npx vercel dev`
```

- `POST /api/check` — `{ text }` → simplify + verify + auto-repair → ledger, stats,
  readability, trace. Also accepts `{ text, simplified }` for verify-only.
- No database, no accounts, nothing stored. The key never reaches the browser.

## How it fits together

```mermaid
flowchart LR
    A[Notice text] --> B[Simplify - GLM-5.3, constrained prompt]
    A --> C[Fact extractor - pure code]
    B --> D[Fact extractor - same code, on the output]
    C --> E[Ledger matcher - pure code]
    D --> E
    E --> F{anything MISSING / CHANGED?}
    F -- yes --> G[Repair round: reinstate the missing list] --> H[Re-verify]
    F -- no --> I[Verdict banner + ledger + side-by-side + grade delta]
    H --> I
```

| File | Role |
|---|---|
| `src/lib/extract.js` | deterministic fact extraction + normalizers |
| `src/lib/verify.js` | ledger matching (KEPT/MISSING/CHANGED?/ADDED), readability |
| `src/lib/prompt.js` | every word the model is told — frozen, eval-anchored |
| `api/check.js` | serverless route: sanitize → simplify → verify → repair |
| `src/App.jsx` | one-page UI: input, side-by-side, ledger, banner |
| `tools/` | lib tests, e2e test, two-arm runner, seeded-corruption harness |
| `eval/` | corpus + facts manifest, both eval arms, seed-eval log, screenshots |

## Why this is not a prompt wrapper

The model's only job is producing text. Every claim the product makes — "nothing was
lost" — is established by deterministic code comparing extracted facts. The repair loop
is driven by the ledger's output, not by the model's self-assessment. And the split is
provable: verification runs with the model completely absent (verify-only mode), and its
accuracy is measured against seeded sabotage below.

## Measured results

**Two-arm comparison, hand-scored against the same 86-fact manifest** (full per-notice
detail in [`eval/arm-b-manifest-scored.md`](eval/arm-b-manifest-scored.md); same model,
single shot per notice):

| Arm | Manifest facts | Lost | Also |
|---|---|---|---|
| A: plain prompt ("Simplify this notice for a parent…") | 86 | **12 (14%)** | 1 meaning softening |
| B: FactsStay pipeline (constrained + verify + auto-repair) | 86 | **1 (1.2%)** | — |

Arm B's single loss: in the one *real* circular, the source text reads "by31 March 2016"
(glued digits), which blinded the original extractor to the day; the simplified output
said "by March 2016". After an extraction fix (letters/digits are now split before
matching), the ledger **flags that loss as `CHANGED? "31 March 2016" -> "March 2016"`** —
the system surfaces its own pipeline error. An earlier version of this table claimed
"175/175 kept, 0 dropped" and scored Arm B with its own regex; it was invalid and is
withdrawn. An interim claim that Arm B "hallucinated three years" on holiday dates was
also wrong — the years ("Jan 26, 2027", "Jan 1, 2027", "Dec 25, 2026") are present in
the source text, Arm B kept them faithfully, and the real defect was our extractor
truncating "Jan 26, 2027" to "Jan 26"; that gap is fixed (month-day-year is now
captured) and both sides now match on the full dates.

Latency 5–11 s per notice; grade level typically drops ~7 → ~3–5.

**Verifier recall on seeded sabotage** (`tools/seed-eval.mjs`; corruptions planted
programmatically, detection by the ledger — Intact-comparable protocol):

| Corruption type | Caught | Rate |
|---|---|---|
| Value alteration (numbers changed) | 18/18 | **100%** |
| Sentence drop (fact's sentence deleted) | 13/18 | 72% |
| **Overall** | **31/36** | **86%** |

False alarms on genuinely clean pairs: **0**. The one ledger flag on a pipeline pair is
the real circular's lost deadline day — a verified true positive, not noise. Reference:
Intact (Devpost, GenHacks) reported 8/17 = 47% on its health-text protocol.

The 5 drop "misses" were each hand-checked: in every one the same fact *value* survives
elsewhere in the text (e.g., the date dropped from the opening line also appears in the
fee section). That makes 86% a **value-level floor**: the values survive, but a deleted
sentence can still lose meaning (which date applies where), and this protocol does not
measure meaning.

The harness also earned its keep during development: a matcher regression introduced
during polish crashed value-alteration recall from 18/18 to 4/18. Seed-eval caught it,
the bug was fixed, and everything was re-measured **before** deployment.

**Corpus disclosure:** 8 of 9 evaluation notices were written by us in a realistic
Indian school register; 1 is a real published fee circular (The Indian School, Second
Shift, dated 2016). Corpus, manifest, both arms' raw outputs, and the seed-eval log are
all in `eval/`.

## Prior art (and the delta)

- [Intact](https://devpost.com/software/intact-see-which-health-details-survived-ai-simplification)
  (GenHacks) — closest mechanism: code-checked survival of limits/times/amounts in
  *health* texts, fixed word-list extraction, 47% seeded recall. FactsStay: school
  notices (deadlines and money), broader extraction, tiered ledger, repair loop, 86%
  measured on the same style of protocol.
- [ClearBridge](https://devpost.com/software/clearbridge-plain-language-companion) —
  school notices to plain language, no verification UI or diff.
- [Rewordify](https://rewordify.com) — rule-based word substitution, no fact checking.
  Microsoft [Immersive Reader](https://learn.microsoft.com/en-us/azure/ai-services/immersive-reader/overview)
  — read-aloud/syllable supports; verified: does not rewrite text.
- Hemingway — readability highlighting; its paid rewriter has no preservation check.

We do **not** claim category novelty for "AI simplification with checks." The
demonstrated contribution: a *verified* simplification loop where a code-built ledger —
not the model — certifies preservation, with recall, false-alarm rate, and a two-arm
baseline published as measured.

## Limitations (all real)

- Numbers, dates, times, counts, names — **not free-text meaning**, and there are error
  classes value-level checking cannot see. Hand-tested, the verifier does **not** catch:
  two same-category values swapped (tuition ↔ bus fee; an exam date ↔ a fee date),
  negation flips ("not refundable" → "refundable"), deletion of one of two identical
  amounts, or **added** information the original never stated (the hallucinated years
  above). It certifies detected *values*, never meaning — the banner says so.
- A text with no extractable facts yields "0 facts found" and a warning banner; the tool
  certifies nothing for such text by design.
- English-script facts only. Hinglish output (Hindi structure, English-script facts kept
  verbatim) is the designed next step; Devanagari output would require a Hindi-side
  extractor and is out of scope.
- Paste + `.docx` only; no PDF/OCR. English in, English out for now.
- A month-year original ("March 2016") cannot certify a specific day; the ledger flags
  that as CHANGED? for review instead of silently accepting the rewrite.
- Seeded-corruption recall uses our own corruption generator; a larger, independently
  authored corruption set would strengthen it.

## Status / roadmap

**Done and measured:** pipeline, ledger, repair loop, two-arm eval, seeded-corruption
eval, deployment, UI.

**Next, in order of intent:**
1. Hinglish mode (Tier 1: Hindi structure, English-script facts kept verbatim — verifier
   unchanged, claim stays certified).
2. False-alarm pass on *real* (not self-written) notices collected from parents/teachers.
3. Devanagari output with a Hindi-side extractor + Hindi mini-eval (the full Tier 2).
4. Context-aware drop detection for recurring values; PDF/OCR ingestion.

## Build log (during the hackathon)

- **Dec 24** — killed a different project idea with a measured kill test (a stock prompt
  beat our planned pipeline: 9/10 recall, 0 false alarms — no moat, abandoned). Built
  this idea's kill test: measured the plain-prompt mangling rate (13%, all omission) on
  the corpus that became our eval set. Scaffolded extractor, verifier, API, UI; validated
  the ledger against hand-adjudicated kill-test pairs; ran both eval arms and the
  seeded-corruption eval. Deployed.
- **Dec 25** — auto-repair round with visible trace; ledger polish (metadata weak-flags,
  quarter↔month matching both directions, strict month-year dates); seed-eval caught and
  we fixed a matcher regression before it shipped; sabotage demo asset; production
  verified end-to-end in a real browser run (screenshots above).
- **Dec 26–27** — hardening freeze 22:30 IST; demo video; Devpost submission.
