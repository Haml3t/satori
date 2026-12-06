CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ts INTEGER NOT NULL,          -- server time (ms)
  student_id TEXT, student TEXT,
  kind TEXT NOT NULL,           -- session_start | answer | session_end | heartbeat
  session TEXT, data TEXT       -- JSON
);
CREATE INDEX IF NOT EXISTS ev_student ON events(student_id, ts);
