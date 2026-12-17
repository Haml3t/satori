# Supporter view (parent mode)

The **Supporter view** (shown as "supporter view" in the app; code and routes still say parent) lets a parent (or the tutor) follow a student's progress, read-only. Code: `js/parent.js` (UI), `worker/index.js` (`parentApi`), tables in `worker/schema.sql`. Test: `tools/e2e_parent.cjs`.

## How linking works

1. The student signs in (email code) and opens **Settings → Parents → Make a link code**. The code looks like `K7QM-4XRT` (8 characters, no 0/O/1/I). It works once and expires after 7 days; making a new one replaces the old one. Only a hash of the code is stored.
2. The parent opens the app, taps **Parent or tutor? See a student's progress**, lands on **Supporter sign-in (parents and tutors)**, signs in with **their own** email (same 6-digit email code as students), and enters the link code.
3. One parent can link several students; one student can have several parents. The tutor links the same way (the student gives him a code). An account whose email is in the Worker variable `TUTOR_EMAILS` gets a link with role `tutor`. There is no backdoor: the tutor sees only students who linked him.
4. The student sees everyone linked in Settings → Parents and can **Remove** anyone; access ends at once. A parent can also unlink themself (`POST /api/link/revoke {student_id}`).

## What parents see

All numbers come from the student's saved account copy (the same data `/api/progress` returns to the student), computed in the browser with the same `model.js` code as the student's dashboard, so they match what the student sees. Shown:

- last active (latest of: logged event, last save, last session), answers in the last 7 days (from the event log), total answers
- estimated math score (marked as a rough estimate) with the estimate if the confident errors in the last 150 answers had been right (`estimateIfNoConfErr`: replay of the Elo updates with those answers flipped), overall accuracy, score over the last 150 answers with the score **if every confident error had been right**, **confident-error rate** (wrong answers marked "Sure", last 150) and the Sure streak, plus guess accuracy per confidence level
- homework: title, size, assigned date, status (not started / in progress with answered count / done with date and score)
- diagnostic results: score, scale estimate, route, right/total per domain, confident errors and the score (and scale estimate, same route) if those had been right
- recent sessions (last 20): date, kind (diagnostic / practice / homework / test), questions, score, confident errors, time
- per-skill mastery, accuracy, confident errors and answer count, with a "What these columns mean" fold-out
- the tutor's contact (edit `TUTOR` at the top of `js/parent.js`)

**Tutors only: question-by-question review.** A tutor link opens any saved session (diagnostic "Review question by question", or a row in Recent sessions) on the same pages the student gets from History -> Results (`js/review.js`): score, confident errors, score if those were right, a grid of every question (right / right but guessed / wrong but guessed / wrong and Sure or blank, grouped by module), a list, and one question at a time with Previous/Next showing the student's answer, the key, confidence, time, named mistake, domain/skill/difficulty/format/topic tags, the steps and the explanation. Parents keep the summaries above (no answer-level rows) until David decides otherwise.

**Scratch work (ink).** Each review question shows the student's scratch pad: typed lines from the saved session, and handwriting from this device or, failing that, from R2 (`js/ink.js`, worker `/api/ink`, bucket `satori-ink`, binding `INK`). After every finished set the app queues that set's ink (`satori.inkq`) and uploads one gzipped, delta-encoded object per question (`<student uid>/<session id>/<question index>`, max 400 KB, typically a few KB) when signed in; the queue survives reloads/offline and is retried at boot. Each device also backfills, once, all ink still in its browser from earlier sessions. Reads: the student (own key) and a tutor link (TUTOR_EMAILS); parents get 403. Kept indefinitely for now (David, 2026-12-13): add an R2 lifecycle rule on the bucket to expire it. Runs resumed from a saved draft (tutor activities) keep ink only for answers written after the resume, because drafts don't store strokes.

Parents can't answer questions, start sets or change the student's data. A student who never signed in, or never saved progress to the account, has no server data: the page says so (work done signed out stays on that device).

## Leaderboard consent

Each parent link has a toggle "May show my child's first name on SATori leaderboards" (off by default). The server stores the value, who set it and when (`parent_links.consent_*`) and appends every change to `consent_log`. The student's `/api/me` returns `leaderboardConsent {value, by, at, parents, pending}`. **Rule (David, 2026-12-07): a student takes part in leaderboards only if every linked parent has said yes.** Any "no", or a linked parent who hasn't decided, keeps them out, and "out" means both ways: the student is not shown to other students and does not see leaderboards. Tutor links can't set it and don't count. A removed parent's decision stops counting. Leaderboards don't exist yet; the future leaderboard endpoint must check `leaderboardAllowed()` for the viewer and for every student it lists.

## Privacy rules (enforced server side)

- Every `/api/parent/*` request checks `parent_links` for (signed-in user, student). Not linked → **403**; not signed in → **401**.
- A student account can't read any other account; a parent reads only students linked to them.
- Link-code attempts are rate-limited like sign-in codes (`auth_rate`): 10 failed tries per hour per account, 30 per IP. With 32^8 possible codes and one live code per student, guessing is not practical.
- Codes are single-use, expire in 7 days, and are stored as SHA-256 hashes. Using your own code is refused.
- Parents get the progress blob and session summaries; ink is never uploaded, and the parent API returns no raw answer-level event rows.
- Students are high-schoolers (13+), so COPPA verifiable-parental-consent flows are out of scope. The link is initiated by the student, and the student can revoke it.

## Endpoints

| Method | Path | Who | What |
|---|---|---|---|
| POST | `/api/link/code` | student | new link code `{code, expires}` |
| GET | `/api/link/parents` | student | linked parents/tutor, live-code expiry |
| POST | `/api/link/revoke` | either | `{parent_id}` (student) or `{student_id}` (parent) |
| POST | `/api/link/cancel` | student | withdraw the live code |
| POST | `/api/parent/link` | parent | `{code}` → `{student_id}` |
| GET | `/api/parent/students` | parent | linked students (name, email, last save) |
| GET | `/api/parent/student?id=` | parent | `{student: meta, data: progress blob}` |
| POST | `/api/parent/consent` | parent | `{student_id, value}` |
| GET | `/api/me` | anyone | adds `parentOf`, `parents`, `leaderboardConsent`, `user.tutor` |
| POST | `/api/tutor/assign` | tutor | `{student_id, data: {title, note?, due?, lines: [{type, ...params, count}]}}` → `{id, created}` (old `{items}` body = one topic-set line) |
| GET | `/api/tutor/assignments?student=` | tutor | assignments this tutor gave that student, newest first |
| POST | `/api/tutor/withdraw` | tutor | `{id}` |
| GET | `/api/assignments` | student | own assignments `{id, created, withdrawn, data}`, newest first, + `settings` and `more` (the tutor's flags) |
| GET | `/api/tutor/more?student=` | tutor | the tutor's "More of this later" flags for that student `{more: [{tpl, skill, diff, at}]}` |
| POST | `/api/tutor/more` | tutor | `{student_id, tpl \| null, skill, diff, on}` → `{at}` (on = add or re-flag, off = delete) |

## Tutor homework

The one thing a tutor link can do besides read: assign homework. An assignment is a title, an optional note and due date, and a list of **activity lines**. Each line is one of the activities the student can start herself, with the settings her own screens allow, done a given number of times (1-20). Definitions live in `js/assign.js` (shared by the student app and the tutor page).

| Line type | Same as her button | Settings | Grading |
|---|---|---|---|
| `hw` Topic set | (tutor only) | exact `items: [{tpl, diff}]` (1-44), picked in the form from topics × Easy/Medium/Hard × count, fresh numbers each run | instant feedback |
| `custom` Build-your-own set | Build your own set | `skills` (1-19), `diffs` (E/M/H) or `auto: true`, `n` (1-44) | instant feedback |
| `skill` Skill practice | a skill's Practice button | `skill`, `n` (1-44), Auto difficulty | instant feedback |
| `focus` Recommended set | Recommended set | none (10 questions, her 3 weakest skills + review) | instant feedback |
| `wide` Mixed review | Mixed review | none (15 questions) | instant feedback |
| `diagnostic` Diagnostic | Take the diagnostic | none (2 adaptive modules, 35 min each) | test-style, score estimate |
| `full` Full math section | Full math section | none (2 adaptive modules, timed) | test-style, score estimate |
| `more` More of flagged problems | Practice these (dashboard fold) | `n` (1-44, form default 5): only her flagged problem types, see below | instant feedback |

Paper packets are not a line type: they still go into her profile row (`st.assigned` kind `paper`) and work as before. Bluebook score entry is data entry, not an activity.

- **Who**: the caller's email must be in `TUTOR_EMAILS` *and* they must have a `role = 'tutor'` link to that student (every `/api/tutor/*` call checks both; a parent link or an unlinked tutor gets 403, signed out 401). The worker validates strictly (`cleanLine`): type whitelist, no unknown fields, skill ids from the 19-skill list, no duplicate skills/difficulties, integer counts/lengths in range, 1-12 lines, title 1-80 chars, note ≤ 500, due `YYYY-MM-DD` or empty, body ≤ 16 KB. Stored as `{kind: "set", title, note, due, lines}`.
- **Where it lives**: D1 table `assignments` (id, student_id, tutor_id, created, data JSON, withdrawn). The tutor never writes the student's progress row: progress sync is last-write-wins on `updated`, so her device would overwrite any tutor edit.
- **How it reaches her** (`js/account.js` `applyAssignments`): when her dashboard shows (at most once a minute, and when the tab returns to the front) the app fetches `/api/assignments`. Every active assignment she hasn't received before (`st.seenAssign`) is appended to `st.tutorSets` as `{aid, at, title, note, due, lines: [{...line, done: [session ids]}]}`. **Assignments stack**: every open one (some line not done its number of times) shows on her dashboard as a card with one button per line, sorted by due date. Nothing replaces anything.
- **The buttons**: e.g. *Recommended set 2 of 3* · "1 of 3 done · 10 questions picked for your level". A button opens the SAME flow as her own button with the tutor's settings (diagnostic/full stay adaptive and timed; practice sets keep instant feedback). Finished runs are stamped `ses.aid` + `ses.line` and counted in the line's `done`; a finished line turns into a ✓ chip; a finished assignment leaves the dashboard (its sessions stay in History).
- **Resume**: an assigned run is saved in the line's `draft` (items, answers without ink, position, module 1 results, route, time left) when it starts, on every move, on Check answer, at the module break, on Exit and when the tab is hidden or closed (iPad Safari kills background tabs). The button then reads *Continue: …* with the answered count. The timer pauses while she's away.
- **Withdraw**: an unfinished withdrawn assignment disappears from her dashboard on the next check; runs she finished keep their results. A withdrawn assignment never comes back.
- **Migration**: the earlier design kept one in-app set in `st.assigned` (kind `hw`) or `st.assignedNext`. On load (`migrateAssigned`) such a set becomes a one-line `st.tutorSets` entry (aid kept; hand-written sets without aid get `local-<at>`; done if it had `doneAt`), and `st.assigned`/`st.assignedNext` are cleared. Paper packets stay in `st.assigned`. Sessions with an aid but no line count as line 0.
- **Tutor UI** (`js/parent.js` `mountTutor`/`assignForm`, only for a tutor-role link): Title, Due date, Note; *Activities in this assignment* (list with Remove); *Add an activity*: Activity (the 8 types: the 7 student activities + `more`), Times, then that type's settings (the topic-set builder with its per-skill preview and *Pick other questions*; topics + Auto/E/M/H + length; one topic + length; or nothing) and *Add to assignment*; Preview (activities, runs, total questions, how it shows on her dashboard). If nothing was added yet, *Assign* takes the filled-in activity. Below: every assignment with each line's progress (*n of count done*, each run's score, ~scale for diagnostic/full, *in progress* with the answered count), overall status (sent / on her dashboard / done / withdrawn) and Withdraw.
- Test: `WDIR=<wrangler dev dir> node tools/e2e_tutor_assign.cjs <url>` (70 checks: every type, counts > 1, two stacked assignments, reload mid-practice and mid-diagnostic incl. the module break, withdraw, migration next to a paper packet, permissions, strict validation).

## Flagged for more practice ("More of this later")

Every one-question review page (the student's Results and the tutor's review of her sessions, both built by `js/review.js`) has a toggle **+ More of this later** (on: **✓ More of this later (tap to undo)**). It flags the question's problem TYPE: template id + difficulty (`tpl`, `diff`); OpenSAT bank items have no template, so for them the type is the skill + difficulty. Logic: `js/moreof.js`.

- **Effect**: Recommended sets and Mixed reviews reserve ~30% of their slots for flagged types (at least 1, at most 2 per flag: 3 of 10 and 4-5 of 15 with two or more flags), newest flags first, round-robin, each a fresh item of that template (`make(t, diff, new seed)`, never a stem already in the set). Those items carry `more: true` and show a small **more of this** tag on their review page. Topic sets, custom sets, skill practice, diagnostics and full sections are unchanged.
- **Retiring**: a flag stays until undone, except that 3 answers in a row on that type that are right AND marked Sure retire it (any guess, wrong or blank answer on the type resets the count; paper-entry sessions don't count). Retired student flags are removed; retired tutor flags stay in D1 but stop serving (`st.moreDone[key] >= at`) until the tutor taps *Flag again*.
- **Student side**: her flags are `st.moreOf` in her progress blob (synced like the rest). Dashboard fold **Flagged for more practice (N)**: each type (short name, difficulty, who flagged it, streak), *Undo* on her own flags, and **Practice these** (5-10 questions of only those types). She can't remove her tutor's flags.
- **Tutor side**: the toggle on the tutor's review page writes D1 table `more_of` (student_id, tpl ('' for bank items), skill, diff, by_id, at; primary key student_id + tpl + skill + diff; at most 50 per student) via `POST /api/tutor/more`; same checks as the other tutor routes (TUTOR_EMAILS + tutor link; parents and students 403, signed out 401; tpl must match `[A-Za-z][A-Za-z0-9._-]{0,79}`, skill one of the 19 ids, diff E/M/H). Her app receives them in `GET /api/assignments` (`more`) and replaces its copy `st.tutorMore` on every assignment sync (the tutor can't write her blob). The supporter view shows **Flagged for more practice (N)** (both people's flags, Undo on the tutor's own, retired ones under *Done* with *Flag again* / *Remove*), and *Assign homework* offers the line type `more` (*More of flagged problems*, n questions, default 5). If nothing is flagged when she opens it, she gets a message and the line stays open.
- Test: `WDIR=<wrangler dev dir> node tools/e2e_more_of.cjs <url>` (45 checks).

## Deploying

Apply the schema (`wrangler d1 execute satori-logs --remote --file worker/schema.sql`, idempotent), set `TUTOR_EMAILS` (e.g. `david@davidsugarman.nyc`, comma-separated), deploy as usual.
