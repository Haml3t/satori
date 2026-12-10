# Report a problem + seed logging

Every question has a **⚠ Report** button: in the test runner (question header, next to Mark for Review) and on every
question in the results review. It opens a small form: what's wrong (answer key is wrong / can't be solved / figure or
table unreadable / typo or wording / something else) plus an optional note (1000 chars).

## Storage
`POST /api/report` (worker/index.js `reportProblem`) -> D1 table `reports` (worker/schema.sql):
ts, student_id, student, uid (signed-in account), session (event-log session id), item_id, template, seed, difficulty,
skill, fmt, stem, passage (snapshot incl. figure SVG), choices (JSON), answer_key (JSON), given (student's answer),
kind, note, place (test | review), status (open, set by hand).

- No auth: anonymous students can report. Rate limit 20 reports/hour per IP (auth_rate key `rp:<ip>`; the IP is not stored).
- Same-origin check as every other POST; body cap 160 KB; fields are truncated, not rejected.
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
`PW=... CHROME=... WDIR=<wrangler dev dir> node tools/e2e_report.cjs http://127.0.0.1:8799/ [shots]` (64 checks, LOCAL D1
only; it cleans its own rows). Deploy order: `d1 execute --remote --file worker/schema.sql` (idempotent) -> deploy ->
curl `POST /api/report` with `{}` (expect 400) and `GET /api/report` (expect 404).
