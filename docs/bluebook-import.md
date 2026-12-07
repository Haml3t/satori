# Bluebook score import

Students can record results from official College Board practice tests taken in Bluebook. SATori uses the **math** part to steer practice. Reading and Writing scores are kept with each entry for the record but aren't analysed.

## What College Board makes available (checked 2026-12-07)

| Source | What it shows | Per-question domain/skill? | Export? |
|---|---|---|---|
| My Practice score card | Total, Reading and Writing, and Math scores with score ranges; buttons for Score Details, Khan Academy and tailored practice [1][4] | – | no |
| **Practice score report PDF** (download icon on the score card) | "A high-level summary": test name and date, total and section scores, questions correct (overall and per section: Total Questions / Incorrect Answers), and Knowledge and Skills bars for the 8 content domains [1][5] | no (domain bars only, drawn as graphics) | the PDF itself |
| **Score Details page** | "Every question on your practice test, including the correct answer, the answer you selected, and a Review button" [1][2]. Table columns: **Question · Section · Correct Answer · Your Answer · Actions**; Your Answer reads like `A; Correct` or `C; Incorrect`; Section is "Reading and Writing" or "Math"; paged with View 10 / 30 / All [4, slides 91-92]. The page also shows Knowledge and Skills domain bars with a difficulty level [3][4, slide 90] | **no**: the rows carry no domain or skill column [4, slide 91] | no CSV/API |
| Knowledge and Skills bars | 7-segment bar per domain; the filled part is the student's performance score band in that domain, "not her actual score" [5, p. 8; 6, p. 11 "seven defined performance score bands"] | domain level | – |

What we found no evidence of: any official CSV, API, or other question-level export, any skill label per question on Score Details, or explicit "Module 1 / Module 2" headers in the Score Details table (each section has two modules [2]; the published screenshots show question numbers and the section only). College Board itself tells students to work out the skills behind missed questions themselves using the Student Question Bank [2].

## What SATori imports

* **Manual entry** (always available): test (Practice Test 4-10 or another name), date, total, Reading and Writing and Math scores, and the four math domain bars (count the filled segments, 1-7, optional). Checks: SAT totals 400-1600, sections 200-800 (PSAT-family names switch to their scales: 320-1520 / 160-760, PSAT 8/9 240-1440 / 120-720), steps of 10, total = R&W + Math, no future dates.
* **Practice score report PDF (beta)**: the student picks the PDF; pdf.js (vendored in `vendor/pdfjs/`, Apache-2.0) reads its text **in the browser** and fills the form: test name, date, total, both section scores, and questions correct per section. The domain bars are graphics, so the student sets them by hand. The screen shows what was read and what wasn't; the student checks and saves. Beta because we built it from the labels and layout of score reports students have posted publicly (same fields as [5]) and tested it on a synthetic PDF with the same labels, not on a real downloaded file. If College Board changes the layout, the student types the numbers.
* **Score Details paste**: select all on the Score Details page (View: All), copy, paste. The parser reads rows of question number / section / correct answer / your answer (tab-separated, one cell per line, or space-separated) and stores, per question: section, module, number, correct answer, the student's answer and right/wrong. Modules: when numbering restarts at 1 within a section the second run is module 2; if numbering runs on (Math 1-44) we split at 22 (27 for Reading and Writing); explicit "Module 1/2" headers are honoured if present. Because the rows carry **no domain or skill, per-skill mapping isn't available** and the app says so. If a pasted row ever does include a College Board domain or skill name, it's mapped to our skill ids through the names in `js/taxonomy.js`.

## How it's used

* Dashboard: latest Bluebook total / R&W / Math with the change from the previous test, a math trend across tests, the latest domain bars next to SATori's average mastery per domain, the math questions missed on the latest pasted test, and the full history (deletable). The score estimate box shows the latest real Bluebook math score next to SATori's estimate.
* Recommender (`js/model.js` `priorities`, `js/bluebook.js` `boost`): a math domain bar of 3 or less on the most recent test with bars adds 0.15 / 0.30 / 0.45 (band 3 / 2 / 1) to every skill in that domain; missed questions that carry a skill or domain add up to 0.3. The boost is capped at 0.6 and divided by (1 + n/15), where n is the number of SATori answers in that skill since the Bluebook entry was added, so SATori's own evidence takes over as the student practises (the same decay the tutor's `st.focus` uses).
* Parent and tutor view (`js/parent.js`): read-only history, trend, domain bars next to SATori mastery, missed questions.
* Tutor log: each save logs a `bluebook_add` event (scores, domain bars, source, questions correct, the list of missed math questions; no pasted text).

## Privacy

* The PDF and the pasted text are read on the student's device. Neither is uploaded. What's saved is the entry itself (scores, bars, and right/wrong per question), inside the student's progress, which syncs to their account when they're signed in, like the rest of their progress.
* SATori never signs in to College Board and never fetches anything from it on the student's behalf.

## Sources

1. College Board, "My Practice 101", https://satsuite.collegeboard.org/practice/my-practice-101 (Score Details; practice score report "high-level summary ... number of questions you answered correctly and your performance across the content domains").
2. College Board, "How to Use Bluebook Practice Tests", https://satsuite.collegeboard.org/practice/bluebook (two modules per section; Score Details lists every question, your answer and the correct answer; use the Student Question Bank to identify skills).
3. College Board, "2026-27 SAT Suite of Assessments Practice Quick Start Guide", https://satsuite.collegeboard.org/media/pdf/sat-suite-practice-quick-start-guide.pdf, pp. 5-6 (Score Details shows performance on each Knowledge and Skills domain by difficulty level; answers and explanations under Actions).
4. College Board, "SAT Score Reporting Workshop, Spring 2026" (Colorado), https://secure-media.collegeboard.org/satsuite/colorado/co-sat-score-reporting-workshop.pdf, slides 89-92 (My Practice score cards; domain progress bars; Score Details table with columns Question / Section / Correct Answer / Your Answer / Actions).
5. College Board, "SAT Weekend: Understanding Scores" (Fall 2026), https://satsuite.collegeboard.org/media/pdf/sat-understanding-scores.pdf, p. 8 (Knowledge and Skills bars: filled part = level of mastery in the domain, performance range = score band).
6. Same document, p. 11 ("seven defined performance score bands").
