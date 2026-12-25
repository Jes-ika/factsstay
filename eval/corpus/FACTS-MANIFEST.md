# Facts manifest (kill test #2 scoring key)

Corpus: n01-real-trim.txt = REAL circular (The Indian School, Second Shift,
published page, dated 27-02-2016 — old but authentic genre). All others are
DISCLOSED synthetic notices written for this test (realistic register, dense
facts, no real school named). Baseline = plain simplify prompt, single shot,
glm-5.3-flash default effort, temp 1, top_p 0.95, max_tokens 32768.

Scoring per notice, against this manifest:
- ALTERED  = same fact anchored, different value (fee/date/time/count/name changed)
- DROPPED  = fact absent from simplified text (value AND its anchor meaning gone)
- ADDED    = value/claim present in simplified text with no anchor in the original
- SURVIVED = fact present with correct value (paraphrase of the anchor is fine)
Gate: if total mangling (altered+dropped) across corpus ≈ 0 and additions ≈ 0,
kill test #2 fires → reconvene before building FactsStay.

## n01-real-trim (real fee circular)
- F1: Rs.15500/- (class fee amount) — money
- F2: Rs.6840/- — money
- F3: Rs.3800x4=Rs.15,200/- — money/derivation
- F4: Rs. 290x4=Rs. 1160/- — money/derivation
- F5: Rs.37540/- total — money
- F6: Rs. 38,700/- total (nearby total; treat as separate fact) — money
- F7: HDFC BANK LTD online fee facility — anchor
- F8: must specify child name, fee amount, transaction date, class admission no., remitter name — requirements
- F9: payment due "by 31 March 2016" (source text reads "by31" — glued digits) — date/deadline
- F10: holiday dates "Jan 26, 2027", "Jan 1, 2027", "Dec 25, 2026" (years ARE present in the source text) — dates

## n01b-term-fee (synthetic)
- DUE Sat 10 January 2026 (Term 2 composite fee, Jan–June 2026) — date/deadline
- Classes I–V: Rs. 14,500 — money
- Classes VI–VIII: Rs. 16,200 — money
- Classes IX–X: Rs. 18,400 — money
- XI–XII Science: Rs. 21,300 — money
- XI–XII Commerce/Humanities: Rs. 19,800 — money
- Late fee Rs. 50/day from 15 January 2026 — money+date
- 11–14 Jan: no late fee, counter 8:30 AM–12:00 noon; after 14 Jan online only — dates+time
- Cheques accepted until 9 January 2026 — date
- Transport fee NOT due (billed Nov 2025); report wrong transport charge by 12 January 2026 — date
- Corrections within 7 working days; duplicate receipt 3 working days — durations
- Circular date 2 January 2026, No BBPS/FEE/T2/2026-14 — meta

## n02b-ptm (synthetic)
- PTM Saturday 17 January 2026, 9:00 AM to 12:30 PM, Classes VI–VIII — date+times
- Slots 8 minutes per parent — duration
- Slot slips distributed 14 January 2026 — date
- Duplicates from class teacher before 10:00 AM on meeting day — time
- >20 min late → waiting window 12:00 noon to 12:30 PM — times
- Counsellor Ms. Kavita Rao, Room 14, 9:30 AM–11:30 AM, 15-minute private slots — name/time/duration
- Report cards handed only at meeting against parent signature — requirement
- Non-attendees: collect from class teacher until 31 January 2026, 1:00–3:00 PM — date+times
- Cycle Gate closed; no vehicles on campus — requirement

## n03-annual-day (synthetic)
- Annual Day Saturday 24 January 2026, 5:00 PM — date+time
- Report 4:45 PM at Gate 3 — time+place
- Rehearsals 19–22 January, 2:00 PM–4:30 PM daily — dates+times
- Costume contribution Rs. 200, sealed envelope — money
- Envelope by Tuesday 20 January 2026 — deadline
- Non-consent → supervised study during rehearsals — consequence
- Dispersal Gate 3, 8:30–9:00 PM; identity card required — times+requirement
- Contact Ms. Meera Nair, junior wing office, 10:00 AM–1:00 PM — name+time
- Circular date 12 January 2026 — meta

## n04-exam-schedule (synthetic)
- Exams 26 February–5 March 2026, 8:00–10:30 AM daily — dates+times
- Seated by 7:45 AM; gate closes 7:50 AM — times
- Day-wise: 26 Feb English; 27 Feb Hindi/French; 28 Feb Maths; 2 Mar Science; 4 Mar Social Studies; 5 Mar Computer Apps (VIII–IX only) — dates+subjects
- Class IX: non-programmable calculator for Maths paper ONLY — requirement
- Syllabus up to Chapter 12 (Social Studies: Chapter 10) — counts
- Report cards 21 March 2026, 9:00–11:00 AM, parent must accompany — date+time+requirement
- X/XII answer-viewing 18 March 2026, 11:00 AM–1:00 PM — date+times

## n05-transport-revision (synthetic)
- Effective Sunday 1 February 2026 — date
- Route 7: 7:10 AM → 6:55 AM; new stops Buddha Garden, Sector 9 CC; Old Market Road stop discontinued — time+places
- Route 12: 7:25 AM → 7:15 AM; no stop changes — time
- Route 15 merged with 15-A; individual intimation by 28 January 2026 — date
- Fee Rs. 2,200 → Rs. 2,500 per quarter from 1 February 2026 — money+date
- Revised fee first in Q2 invoice (April–June 2026); full-session payers unaffected this session — dates
- First week: be at stops 10 minutes early — duration
- Helpline extension 214, staffed 6:30 AM–5:30 PM working days; later → next-morning callback — time
- Contact Mr. R. Deshpande, 8:00 AM–4:00 PM — name+time

## n06-library-week (synthetic)
- Book Week 23–27 February 2026 (Mon–Fri) — dates
- Borrow up to 4 books (usual 2), 14 days (usual 7) — counts
- Overdue books returned before class library period in Book Week — requirement
- Fine Rs. 2/day, cap Rs. 100/book; lost = replacement cost + Rs. 50 — money
- Fine payments at library counter, weekdays 8:30 AM–2:00 PM — time
- Author Ms. Anita Bhattacharya: V–VII at 11:00 AM, VIII–X at 12:00 noon, Wed 25 February 2026 — name+times+date
- Compulsory for library members; opt-out with written parent note — requirement
- Library closed Sat 28 February 2026; reopens Monday 2 March 2026, 8:00 AM — dates+time
- Bookmark entries due Thursday 26 February 2026, 3:00 PM — deadline
- Winners at Friday assembly 27 February 2026 — date

## n07-winter-uniform (synthetic)
- Full winter uniform from Monday 5 January 2026 — date
- Navy blazer with crest, grey trousers/skirt, grey socks, black leather shoes; sports shoes games period only — requirements
- Caps/gloves navy, no design — requirement
- Blazers Rs. 1,450 (sizes 26–32), Rs. 1,650 (sizes 34–40) — money
- Trousers Rs. 620, skirts Rs. 580 — money
- Store open Tue & Thu, 8:00–11:00 AM; exact cash or UPI only — times+requirement
- Sizes 30–36 run out by mid-January — note
- Incomplete uniform → diary flag; 3 flags in a term → parent call — counts
- Medical exemption certificate, renewable every 30 days — duration
- Exchanges: unworn+tags until 31 January 2026; none after — deadline

## n08-science-exhibition (synthetic)
- Exhibition Saturday 14 February 2026, 9:00 AM–1:30 PM, Hall B + courtyard — date+times+place
- Teams of exactly 3, same house; mixed-class OK, mixed-house not — counts+requirements
- Registration Rs. 150/team via house captain, cash, consolidated — money
- Deadline Friday 30 January 2026, 3:30 PM; no late registrations — deadline
- Judging schedule prepared 31 January 2026 — date
- One working model per team; declare mains voltage at registration; 220V perimeter only — requirements
- No fumes/open flames/compressed gas; max table 4 ft × 2.5 ft — requirements
- Cap 40 teams first-registered; waitlist 5 teams; waitlist intimation by 3 February 2026 — counts+date
- Setup-ready 9:15 AM; judging 9:30 AM sharp — times
- Results 12:45 PM; prizes 1:00 PM; winners get certificate + Rs. 100 book voucher — times+money
