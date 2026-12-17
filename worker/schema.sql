-- Idempotent: safe to re-run (`wrangler d1 execute satori-logs --remote --file worker/schema.sql`).
CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ts INTEGER NOT NULL,          -- server time (ms)
  student_id TEXT, student TEXT,
  kind TEXT NOT NULL,           -- session_start | answer | session_end | heartbeat
  session TEXT, data TEXT       -- JSON; data.uid = account id when the student was signed in
);
CREATE INDEX IF NOT EXISTS ev_student ON events(student_id, ts);

-- Email-code login. Only the email and the progress blob are stored; codes and session tokens as SHA-256.
CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  email TEXT NOT NULL UNIQUE,   -- lowercased
  created INTEGER NOT NULL      -- ms
);
CREATE TABLE IF NOT EXISTS codes (
  email TEXT PRIMARY KEY,       -- one live code per email; a new request replaces it
  hash TEXT NOT NULL,           -- sha256(email:code)
  expires INTEGER NOT NULL,     -- ms (10 min)
  attempts INTEGER NOT NULL DEFAULT 0  -- dead after 5 wrong tries
);
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,  -- sha256(cookie token)
  user_id TEXT NOT NULL,
  expires INTEGER NOT NULL      -- ms; sliding 1 year
);
CREATE INDEX IF NOT EXISTS sess_user ON sessions(user_id);
CREATE TABLE IF NOT EXISTS progress (
  user_id TEXT PRIMARY KEY,
  data BLOB NOT NULL,           -- gzip of the student JSON (one student per account)
  updated INTEGER NOT NULL      -- client ms timestamp of the last change (last write wins)
);
CREATE TABLE IF NOT EXISTS auth_rate (  -- code requests in the last hour, per email and per IP
  k TEXT NOT NULL,              -- 'em:<email>' | 'ip:<ip>'
  ts INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS rate_k ON auth_rate(k, ts);

-- Parent mode (docs/parent-mode.md). A parent/tutor account links to a student account with a one-time code
-- the student generates. Every parent endpoint checks this table server side.
CREATE TABLE IF NOT EXISTS parent_links (
  parent_id TEXT NOT NULL,      -- users.id of the parent (or tutor)
  student_id TEXT NOT NULL,     -- users.id of the student
  role TEXT NOT NULL DEFAULT 'parent',  -- 'parent' | 'tutor' (tutor = email in TUTOR_EMAILS at link time)
  created INTEGER NOT NULL,     -- ms
  consent_lb INTEGER NOT NULL DEFAULT 0,  -- 1 = may show the student's first name on leaderboards
  consent_by TEXT,              -- users.id who last set consent_lb (a parent on this link)
  consent_at INTEGER,           -- ms
  PRIMARY KEY (parent_id, student_id)
);
CREATE INDEX IF NOT EXISTS pl_student ON parent_links(student_id);
CREATE TABLE IF NOT EXISTS link_codes (
  hash TEXT PRIMARY KEY,        -- sha256('link:' + code); the code itself is never stored
  student_id TEXT NOT NULL,     -- one live code per student; a new one replaces it
  expires INTEGER NOT NULL      -- ms (7 days); deleted when used
);
CREATE INDEX IF NOT EXISTS lc_student ON link_codes(student_id);
CREATE TABLE IF NOT EXISTS consent_log (  -- audit trail of leaderboard consent changes
  student_id TEXT NOT NULL, parent_id TEXT NOT NULL, value INTEGER NOT NULL, ts INTEGER NOT NULL
);

-- Tutor homework (docs/parent-mode.md "Tutor homework"). The tutor never writes the student's progress row (sync is
-- last-write-wins, her device would overwrite it): assignments live here and the student's app stacks every open one
-- in her profile (st.tutorSets) when it loads.
CREATE TABLE IF NOT EXISTS assignments (
  id TEXT PRIMARY KEY,          -- random hex
  student_id TEXT NOT NULL,     -- users.id of the student
  tutor_id TEXT NOT NULL,       -- users.id of the tutor who assigned it
  created INTEGER NOT NULL,     -- ms
  data TEXT NOT NULL,           -- JSON {kind:"set", title, note, due, lines:[{type, ...params, count}]} (old rows: {kind:"hw", items})
  withdrawn INTEGER             -- ms when the tutor withdrew it (NULL = active)
);
CREATE INDEX IF NOT EXISTS asg_student ON assignments(student_id, created);

-- "Report a problem" on a question + general Feedback (POST /api/report, no auth, rate-limited per IP via auth_rate
-- 'rp:<ip>'). docs/report-problem.md. type = question | general. For questions, template + seed + difficulty rebuild a
-- generated item exactly (tools/regen_item.mjs); fixed bank items have template/seed NULL and are found by item_id.
-- The table first shipped with these columns (no earlier version is deployed), so no ALTER is needed; if a column is
-- ever added, append it with a separate one-off `ALTER TABLE reports ADD COLUMN ...` (SQLite has no IF NOT EXISTS for it).
CREATE TABLE IF NOT EXISTS reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ts INTEGER NOT NULL,          -- server time (ms)
  type TEXT NOT NULL DEFAULT 'question', -- question | general (Feedback dialog)
  student_id TEXT, student TEXT, -- local student profile id + name (as typed by the student)
  uid TEXT,                     -- account id when signed in (from the session cookie)
  email TEXT,                   -- general only, only when the user ticked "include my email" (from the session)
  session TEXT,                 -- event-log session id (events.session) when reported during/after a set
  item_id TEXT,                 -- question reports
  template TEXT, seed TEXT, difficulty TEXT, skill TEXT, fmt TEXT,
  stem TEXT, passage TEXT,      -- snapshot as shown (passage may hold the figure SVG)
  choices TEXT,                 -- JSON array (MCQ) or null
  answer_key TEXT,              -- JSON: correct choice index (MCQ) or accepted list (SPR)
  given TEXT,                   -- JSON: the student's answer at report time, if any
  kind TEXT NOT NULL,           -- category. question: answer_key | cant_solve | figure | typo | other; general: bug | question | idea | other
  note TEXT,
  place TEXT,                   -- question: test | review | paper
  screen TEXT, version TEXT, ua TEXT, viewport TEXT, -- where it was sent from (app screen, app version, user agent, WxH)
  status TEXT NOT NULL DEFAULT 'open'  -- open | fixed | wontfix (set by hand)
);
CREATE INDEX IF NOT EXISTS rep_ts ON reports(ts DESC);
CREATE INDEX IF NOT EXISTS rep_tpl ON reports(template, ts);

-- Inbound mail for the professional address (Cloudflare Email Routing -> email handler below).
CREATE TABLE IF NOT EXISTS mail (
  id TEXT PRIMARY KEY,          -- resend-free: our own uuid
  ts INTEGER NOT NULL,          -- received (ms)
  from_addr TEXT, from_name TEXT,
  to_addr TEXT, subject TEXT,
  text_body TEXT, html_body TEXT,
  headers TEXT,                 -- JSON
  attachments TEXT,             -- JSON list of {filename, mimeType, size}
  raw_size INTEGER,
  seen INTEGER NOT NULL DEFAULT 0,
  forwarded INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS mail_ts ON mail(ts DESC);

-- Tutor's "reviewed" checkmarks on a student's session questions (review pages). The student's own marks live in
-- their progress copy (snapshot row .reviewed); these are the tutor's, one row per checked question.
CREATE TABLE IF NOT EXISTS tutor_reviews (
  tutor_id TEXT NOT NULL, student_id TEXT NOT NULL, ses TEXT NOT NULL, q INTEGER NOT NULL, at INTEGER NOT NULL,
  PRIMARY KEY (tutor_id, student_id, ses, q)
);

-- Step-skip and guessing rules for a student, set by the tutor (supporter view). The student's app copies them into
-- st.settings when it syncs assignments (GET /api/assignments returns them); students can't change them.
CREATE TABLE IF NOT EXISTS tutor_settings (
  student_id TEXT PRIMARY KEY, tutor_id TEXT NOT NULL, data TEXT NOT NULL, updated INTEGER NOT NULL
);

-- "More of this later" flags set by the tutor on a review page (js/moreof.js): a problem type (template id + difficulty;
-- tpl = '' for bank items without a template, then the skill is the type) that should come back in the student's
-- later sets. The student's own flags live in her progress copy (st.moreOf); her app reads these through
-- GET /api/assignments (field `more`) into st.tutorMore. Re-flagging updates `at` (a retired flag serves again).
CREATE TABLE IF NOT EXISTS more_of (
  student_id TEXT NOT NULL, tpl TEXT NOT NULL, skill TEXT NOT NULL, diff TEXT NOT NULL, by_id TEXT NOT NULL, at INTEGER NOT NULL,
  PRIMARY KEY (student_id, tpl, skill, diff)
);
