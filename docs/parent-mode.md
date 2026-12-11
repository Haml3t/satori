# Parent mode

A parent (or the tutor) can follow a student's progress, read-only. Code: `js/parent.js` (UI), `worker/index.js` (`parentApi`), tables in `worker/schema.sql`. Test: `tools/e2e_parent.cjs`.

## How linking works

1. The student signs in (email code) and opens **Settings → Parents → Make a link code**. The code looks like `K7QM-4XRT` (8 characters, no 0/O/1/I). It works once and expires after 7 days; making a new one replaces the old one. Only a hash of the code is stored.
2. The parent opens the app, taps **Parent or tutor? See a student's progress**, signs in with **their own** email (same 6-digit email code as students), and enters the link code.
3. One parent can link several students; one student can have several parents. The tutor links the same way (the student gives him a code). An account whose email is in the Worker variable `TUTOR_EMAILS` gets a link with role `tutor`. There is no backdoor: the tutor sees only students who linked him.
4. The student sees everyone linked in Settings → Parents and can **Remove** anyone; access ends at once. A parent can also unlink themself (`POST /api/link/revoke {student_id}`).

## What parents see

All numbers come from the student's saved account copy (the same data `/api/progress` returns to the student), computed in the browser with the same `model.js` code as the student's dashboard, so they match what the student sees. Shown:

- last active (latest of: logged event, last save, last session), answers in the last 7 days (from the event log), total answers
- estimated math score (marked as a rough estimate), overall accuracy, **confident-error rate** (wrong answers marked "Sure", last 50) and the Sure streak, plus guess accuracy per confidence level
- homework: title, size, assigned date, status (not started / in progress with answered count / done with date and score)
- diagnostic results: score, scale estimate, route, right/total per domain
- recent sessions (last 20): date, kind (diagnostic / practice / homework / test), questions, score, confident errors, time
- per-skill mastery, accuracy, confident errors and answer count
- the tutor's contact (edit `TUTOR` at the top of `js/parent.js`)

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
| POST | `/api/tutor/assign` | tutor | `{student_id, data: {title, note?, due?, items: [{tpl, diff}]}}` → `{id, created}` |
| GET | `/api/tutor/assignments?student=` | tutor | assignments this tutor gave that student, newest first |
| POST | `/api/tutor/withdraw` | tutor | `{id}` |
| GET | `/api/assignments` | student | own assignments `{id, created, withdrawn, data}`, newest first |

## Tutor homework

The one thing a tutor link can do besides read: assign homework.

- **Who**: the caller's email must be in `TUTOR_EMAILS` *and* they must have a `role = 'tutor'` link to that student (every `/api/tutor/*` call checks both; a parent link or an unlinked tutor gets 403, signed out 401). Data is validated: title 1-80 chars, note ≤ 500, due `YYYY-MM-DD` or empty, 1-44 items of `{tpl, diff}` with diff E/M/H, body ≤ 8 KB.
- **Where it lives**: D1 table `assignments` (id, student_id, tutor_id, created, data JSON, withdrawn). The tutor never writes the student's progress row: progress sync is last-write-wins on `updated`, so her device would overwrite any tutor edit.
- **How it reaches her** (`js/account.js` `applyAssignments`): when her dashboard shows (at most once a minute, and when the tab returns to the front) the app fetches `/api/assignments`. The newest active assignment that she hasn't received before (`st.seenAssign`) and that is newer than her current one becomes `st.assigned = {kind: "hw", aid, at, title, note, due, items}`, and is saved/synced like any other change. A newer assignment replaces an older in-app set (finished or not; the old one keeps its status on the tutor page).
- **Unfinished paper packet**: never replaced. The new set waits in `st.assignedNext` and shows as a second button next to the packet buttons; it moves into `st.assigned` once the packet is done.
- **Withdraw**: an unfinished withdrawn set disappears from her dashboard on the next check. Finished sets stay (with their result). A withdrawn set never comes back, and an older one is not resurrected.
- **The set**: kind `hw` = exact templates + difficulties, fresh numbers every attempt, answers checked one by one (`instant()` practice-set feedback). The button shows title, count, due date and note. Finishing it stamps the session with `aid`, which is how the tutor page shows *done* + score.
- **Tutor UI** (`js/parent.js` `mountTutor`/`assignForm`, only for a tutor-role link): topics by domain, Easy/Medium/Hard (no Auto), number of questions, title, note, due date; a preview (questions per skill and difficulty) built with the same weighted template picker as practice sets, so only templates in the deployed build are used; *Pick other questions* re-rolls. Below: every assignment with status (sent / on her dashboard / replaced / done + score / withdrawn) read from her synced progress, and Withdraw.
- Test: `WDIR=<wrangler dev dir> node tools/e2e_tutor_assign.cjs <url>` (37 checks).

## Deploying

Apply the schema (`wrangler d1 execute satori-logs --remote --file worker/schema.sql`, idempotent), set `TUTOR_EMAILS` (e.g. `david@davidsugarman.nyc`, comma-separated), deploy as usual.
