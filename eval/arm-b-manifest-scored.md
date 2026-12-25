# Arm B hand-scored against the same manifest as Arm A

Method: both arms are scored by hand against FACTS-MANIFEST.md — **86 facts total**
(10+12+9+9+7+9+10+10+10), including the n01-real due-date fact "pay by 31 March 2016"
(the source text reads "by31 March 2016", glued digits). No regex self-scoring in this
table.

| Notice | Manifest facts | Arm A (plain prompt) | Arm B (FactsStay pipeline) |
|---|---|---|---|
| n01-real-trim | 10 | 4 dropped (whole fee breakdown); deadline day KEPT | **1 dropped: due day "31" lost** ("by31" source bug — ledger flags it as CHANGED?) |
| n01b-term-fee | 12 | 1 dropped ("7 working days" SLA) | clean |
| n02b-ptm | 9 | clean | clean |
| n03-annual-day | 9 | clean | clean |
| n04-exam-schedule | 7 | 2 lost (answer-viewing session dropped; "non-programmable" softened to "simple") | clean (answer-viewing kept; "non-programmable" kept verbatim) |
| n05-transport-revision | 9 | clean | clean |
| n06-library-week | 10 | clean | clean |
| n07-winter-uniform | 10 | clean | clean |
| n08-science-exhibition | 10 | 5 dropped (waitlist size, waitlist date, three timetable times) | clean |
| **Total** | **86** | **12 lost (14%) + 1 softening** | **1 lost (1.2%)** |

## Notes on the one Arm B failure

**Lost due-day (n01-real).** The source text contains "by31 March 2016" — a glued
letter/digit pair. The extractor's `\b`-anchored patterns could not see the day, so the
ledger matched month-year to month-year and called it KEPT. The extraction split
(letters/digits) now finds "31 March 2016", and the ledger flags the pipeline's output
as `CHANGED? "31 March 2016" -> "March 2016"`. The system — pipeline plus ledger —
surfaces its own error; the earlier "0 changed" claim was false and is retracted.

## A correction to an earlier version of this file

An earlier version claimed Arm B "hallucinated three years (2026/2027)" on the holiday
dates. That was **wrong**: "Jan 26, 2027", "Jan 1, 2027" and "Dec 25, 2026" are present
in the source text, and Arm B kept them faithfully. The real defect was ours — the
extractor's month-day pattern did not capture the year in that form, truncating
"Jan 26, 2027" to "Jan 26" on both sides, which hid the years from the ledger and from
our scoring. The pattern now captures month-day-year, both sides extract the full
dates, and the hand-score shows no additions.

## What this changes about our claims

- The earlier "175/175 facts kept, 0 dropped" table compared different fact
  vocabularies (90 hand-listed for Arm A vs 175 extractor-found for Arm B) and scored
  Arm B with the same regex its repair loop optimizes against. It was not a valid
  comparison and is withdrawn.
- The honest headline: **plain prompt loses 14% of manifest facts; the FactsStay
  pipeline lost 1 of 86 on the same manifest — and the ledger flagged that loss.**
- The verifier's seeded-corruption numbers (86% overall, 100% value alterations) stand,
  measured against deliberately corrupted text, not against its own pipeline output.
- Known uncaught classes (disclosed in the README): swapped same-category values,
  negation flips, deletion of one of two identical amounts, and additions of
  information the original never states.
