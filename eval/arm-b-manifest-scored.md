# Arm B hand-scored against the same manifest as Arm A

Method: both arms are scored by hand against FACTS-MANIFEST.md (94 facts, after
adding the n01-real due-date fact "pay by 31 March 2016" that the original
extractor could not see because the source text reads "by31 March 2016").
No regex self-scoring in this table.

| Notice | Manifest facts | Arm A (plain prompt) | Arm B (FactsStay pipeline) |
|---|---|---|---|
| n01-real-trim | 9 | 4 dropped (whole fee breakdown); deadline day KEPT | **1 dropped: due day "31" lost** ("by31" source bug — ledger flags it as CHANGED?); **3 added: hallucinated years (2026/2027) on holiday dates the original never dated** |
| n01b-term-fee | 13 | 1 dropped ("7 working days" SLA) | clean |
| n02b-ptm | 9 | clean | clean |
| n03-annual-day | 9 | clean | clean |
| n04-exam-schedule | 7 | 2 lost (answer-viewing session dropped; "non-programmable" softened to "simple") | clean (answer-viewing kept; "non-programmable" kept verbatim) |
| n05-transport-revision | 9 | clean | clean |
| n06-library-week | 10 | clean | clean |
| n07-winter-uniform | 10 | clean | clean |
| n08-science-exhibition | 10 | 5 dropped (waitlist size, waitlist date, three timetable times) | clean |
| **Total** | **94** | **12 lost (13%) + 1 softening** | **1 lost (1.1%) + 3 unverifiable additions** |

## Notes on the two Arm B failures

1. **Lost due-day (n01-real).** The source text contains "by31 March 2016" — a glued
   letter/digit pair. The extractor's `\b`-anchored patterns could not see the day, so
   the ledger matched month-year to month-year and called it KEPT. The extraction split
   (letters/digits) now finds "31 March 2016", and the ledger flags the pipeline's
   output as `CHANGED? "31 March 2016" -> "March 2016"`. The system — pipeline plus
   ledger — surfaces its own error; the earlier "0 changed" claim was false and is
   retracted.
2. **Hallucinated years (n01-real).** The original lists holidays as "Jan 26", "Jan 1",
   "Dec 25" with no year. Arm B wrote "Jan 26, 2027", "Jan 1, 2027", "Dec 25, 2026".
   Value-level verification cannot catch additions of information the original never
   stated — this is a stated limit of the approach, not a fixed bug.

## What this changes about our claims

- The earlier "175/175 facts kept, 0 dropped" table compared different fact
  vocabularies (90 hand-listed for Arm A vs 175 extractor-found for Arm B) and scored
  Arm B with the same regex its repair loop optimizes against. It was not a valid
  comparison and is withdrawn.
- The honest headline: **plain prompt loses 13% of manifest facts; the FactsStay
  pipeline lost 1 of 94 on the same manifest — and the ledger flagged that loss.**
- The verifier's seeded-corruption numbers (86% overall, 100% value alterations, 0
  false alarms) stand, measured against deliberately corrupted text, not against its
  own pipeline output.
