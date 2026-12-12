# Report a problem, Feedback + seed logging

Every question has a **⚠ Report** button: in the test runner (question header, next to Mark for Review) and on every
question in the results review. It opens a small form: what's wrong (answer key is wrong / can't be solved / figure or
table unreadable / typo or wording / something else) plus an optional note (1000 chars).

The button is on every question screen: diagnostic and full section (both modules), practice sets, tutor-assigned runs,
in-app homework, the paper-entry screen (the opened number's editor, place `paper`) and every question in Results.

## General Feedback (every page)
A small fixed **Feedback** button (bottom right; in the question runner it is a footer link instead, so it never covers
answer choices or Next) opens a dialog: category (Bug / Wrong or confusing question / Idea / Other), text (required,
2000 chars) and, when signed in, "Include my email so David can reply". Auto-attached: screen name (`dashboard`,
`question:custom`, `question:diagnostic:m2:tutor`, `supporter:list`, ...), app version (js/version.js: "dev" in the repo,
the deploy stamps the commit into the deployed copy), viewport, and on the server the user agent and the signed-in
account id. No answers or ink. Rows have `type = 'general'`; the email is stored only when ticked and is taken from the
session, never from the request body.

## Storage
`POST /api/report` (worker/index.js `reportProblem`) -> D1 table `reports` (worker/schema.sql):
ts, type (question | general), student_id, student, uid (signed-in account), email (general, opt-in), session
(event-log session id), item_id, template, seed, difficulty, skill, fmt, stem, passage (snapshot incl. figure SVG),
choices (JSON), answer_key (JSON), given (student's answer), kind (the category: answer_key | cant_solve | figure | typo |
other for questions; bug | question | idea | other for general), note, place (test | review | paper), screen, version,
ua, viewport, status (open, set by hand).

- No auth: anonymous students can report. Rate limit 20 reports/hour per IP (auth_rate key `rp:<ip>`; the IP is not stored).
- Same-origin check as every other POST; body cap 160 KB; fields are truncated, not rejected.
- Email copy: when the Worker has RESEND_API_KEY, each report also emails a short text copy to REPORT_TO (default
  david@davidsugarman.nyc; reply-to = the opted-in email). Best effort, inside the same 20/hour per IP limit; skipped for
  notes starting with `[e2e]` (live tests).
- No read endpoint. Query with tools/logs.sh in the deploy dir, e.g.
  `bash q.sh "select id, datetime(ts/1000,'unixepoch') t, student, kind, template, difficulty, seed, note from reports where status='open' order by ts desc"`

## Seed logging
Every logged item (session_start `items`, `answer` events, session_end `rows`, and the new `module_start` event for the
diagnostic/full-section module 2) carries `{id, tpl, seed, diff}`; session_start/module_start also carry `set` (the set seed).
Saved sessions keep `log` (the event-log session id), so reports from the review page link back to the log.

## Rebuild an item exactly
`node tools/regen_item.mjs <template> <diff> <seed>` (add `--json` for the full item). The printed id must equal the
logged item_id. Fixed (bank) items have template/seed null; look them up by item_id.
Caveat: rebuilding uses the CURRENT generator code. If the template was edited since the item was served, the id may still
match while the content differs; compare with the stored stem/choices snapshot (reports) or the answer event's stem.

## Tests
`PW=... CHROME=... WDIR=<wrangler dev dir> node tools/e2e_report.cjs http://127.0.0.1:8799/ [shots]` (95 checks, LOCAL D1
only; it cleans its own rows). Deploy order: `d1 execute --remote --file worker/schema.sql` (idempotent) -> deploy ->
curl `POST /api/report` with `{}` (expect 400) and `GET /api/report` (expect 404).
