# Devpost written description (draft)

## Problem
School-home communication runs on notices: fee circulars, exam schedules,
trip permissions, uniform rules. A large share of parents — 28% of US adults
read at the lowest literacy level (PIAAC 2023); in India only ~49% of Class 5
students can read a Class 2 text (ASER 2024) — cannot read these fluently,
and increasingly rely on AI chatbots to simplify them. We measured what that
actually costs: across nine notices, a plain "simplify this" prompt silently
dropped ~13% of facts — deadlines, fee breakdowns, timetable times — while
getting every surviving value right. Omission is invisible: a parent cannot
tell what's missing from a notice they never saw in full.

## Users
Parents and guardians who read notices in simplified English; school staff
and volunteer translators who prepare simplified versions; students who relay
notices to their families.

## Technical approach
A verified simplification pipeline. The model (GLM-5.3 via z.ai, low
reasoning effort) rewrites the notice under a fact-preservation prompt; pure
code extracts every money amount, date, time, duration, count and name from
both versions (regex + normalizers: Indian digit grouping, Roman numerals,
date equivalence, time-range splitting, glued letter/digit splitting); a
deterministic matcher builds a ledger — KEPT / MISSING / CHANGED? / ADDED —
with ambiguous pairs surfaced for human review, never auto-merged. If the
first pass loses facts, one automatic repair round reinstates them from the
ledger's missing list and re-verifies; the trace is shown in the UI. A
verify-only mode checks any user-pasted simplification against the original
without calling the model at all.

## AI use
The model writes text; code makes every judgment the product claims.
"Which detected values survived" is established by deterministic comparison
of extracted facts, not by the model's self-assessment. This split is
load-bearing: the verifier is testable without the model (seeded-corruption
eval: 86% overall, 100% on value changes, 0 false alarms on genuinely clean
pairs), and the repair loop is driven by the ledger's output. Disclosed
limits of value-level checking: it does not catch swapped same-category
values (tuition ↔ bus fee), negation flips ("not refundable" → "refundable"),
deletion of one of two identical amounts, or additions of information the
original never states — the app's banner says it certifies detected values,
not meaning.

## Impact
Turns "the chatbot probably kept the important bits" into a checkable claim.
The same verifier applies to any notice where a missed fact is a missed
school day: fee circulars, exam schedules, permission slips. For schools and
NGAs preparing simplified notices, the ledger is an audit trail.

## What we built during the hackathon
Everything. Before writing any product code we ran two kill tests: one
disqualified our original idea with measurements (a stock prompt already
solved that task better than our planned pipeline), and one established this
idea's problem — the plain-prompt mangling rate — using the same corpus that
now serves as our evaluation set. No prior code was reused; the corpus (8
synthetic notices + 1 real published circular, disclosed), facts manifest,
baseline outputs, and all eval logs are in the repo.

## Anything reused
Nothing. Corpus and evaluation infrastructure were built during the event.
