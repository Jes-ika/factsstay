# Demo video script (target ≤ 3:00)

Recording notes: pre-load the n08 notice in the input box. Have arm-A
baseline output for n08 (with the missing waitlist/date/times) open in another
tab for the contrast beat. Cache the pipeline run beforehand as backup; do
one live run on camera.

| Time | Beat | On screen |
|---|---|---|
| 0:00–0:20 | Hook: "Schools send notices. Millions of parents can't read them fluently — so they paste them into a chatbot and trust the summary." Show the PIAAC number (28% of US adults at lowest literacy level) and ASER line. | Title card + stats |
| 0:20–0:45 | The measured villain: show the REAL baseline output for the exhibition notice side by side with the original. "We asked a plain chatbot to simplify this. It got every number right — and silently dropped the waitlist rules, the notification date, and three timetable times. 13% of facts, gone, across nine notices. You can't see what isn't there." | Side-by-side, missing lines highlighted |
| 0:45–1:45 | Live run: paste notice → Simplify + verify. Extraction count appears; ledger fills; banner: "All 19 detected facts found." Readability grade 7.7 → 3.6. Then sabotage: **paste the prepared sabotaged file (docs/demo/n08-sabotaged.txt)** into Verify-only; show CHANGED? Rs. 150 → Rs. 1,150 + MISSING timetable rows. "Code catches what a parent can't — and it checks the text you give it, not its own rewrite." | FactsStay UI |
| 1:45–2:15 | Architecture: diagram — model writes, code extracts and certifies; repair round reinstates missing facts automatically; degraded mode = verification without the model. "The model is replaceable. The checking isn't." | Mermaid diagram |
| 2:15–2:40 | Results: manifest-scored table (12 lost → 1 lost, and the ledger flagged that 1), seed-eval 86% (100% on value changes) vs Intact's 47%. Say the limits on camera: swapped values between two same-category numbers, negation flips, and added facts the original never stated are NOT caught. "Everything measured, nothing claimed." | Eval tables |
| 2:40–3:00 | Limits stated plainly (numbers/dates/names — not meaning; English only; paste/docx). Impact: "the same verifier works for fee circulars, exam schedules, trip permissions — any notice where a missed fact is a missed school day." Close with repo + deployed link. | Limitations card + links |
