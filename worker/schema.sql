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

-- "Report a problem" on a question (POST /api/report, no auth, rate-limited per IP via auth_rate 'rp:<ip>').
-- template + seed + difficulty rebuild a generated item exactly: make(templates().find(t => t.id === template), difficulty, seed)
-- (see tools/regen_item.mjs). Fixed bank items have template/seed NULL and are found by item_id.
CREATE TABLE IF NOT EXISTS reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ts INTEGER NOT NULL,          -- server time (ms)
  student_id TEXT, student TEXT, -- local student profile id + name (as typed by the student)
  uid TEXT,                     -- account id when signed in (from the session cookie)
  session TEXT,                 -- event-log session id (events.session) when reported during/after a set
  item_id TEXT NOT NULL,
  template TEXT, seed TEXT, difficulty TEXT, skill TEXT, fmt TEXT,
  stem TEXT, passage TEXT,      -- snapshot as shown (passage may hold the figure SVG)
  choices TEXT,                 -- JSON array (MCQ) or null
  answer_key TEXT,              -- JSON: correct choice index (MCQ) or accepted list (SPR)
  given TEXT,                   -- JSON: the student's answer at report time, if any
  kind TEXT NOT NULL,           -- answer_key | cant_solve | figure | typo | other
  note TEXT,
  place TEXT,                   -- test | review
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
