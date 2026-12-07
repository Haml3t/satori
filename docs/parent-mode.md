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

## Deploying

Apply the schema (`wrangler d1 execute satori-logs --remote --file worker/schema.sql`, idempotent), set `TUTOR_EMAILS` (e.g. `david@davidsugarman.nyc`, comma-separated), deploy as usual.
