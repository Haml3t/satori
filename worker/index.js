// SATori worker: static assets, small API, and the david@ mailbox email handler.
import PostalMime from "postal-mime";
//  POST /api/log            tutor event log (no read endpoint by design; tutor queries D1 with wrangler)
//  POST /api/report         "Report a problem" on a question or general Feedback -> D1 reports (no auth; 20/hour per IP; no read endpoint)
//  POST /api/auth/start     {email}        -> emails a 6-digit code (10 min, 5 attempts)
//  POST /api/auth/verify    {email, code}  -> sets the session cookie (1 year, sliding)
//  POST /api/auth/logout
//  GET  /api/me             -> {user: {id, email} | null}
//  GET  /api/progress       -> {data, updated} (data null when the account has none yet)
//  PUT  /api/progress       {data, updated, force?} -> last write wins on `updated` (409 {stale} if older)
//  POST /api/link/code      student: new 8-char parent link code (7 days, replaces the old one)
//  GET  /api/link/parents   student: linked parents/tutor + whether a code is live
//  POST /api/link/revoke    {parent_id} student removes a parent | {student_id} parent unlinks themself
//  POST /api/link/cancel    student withdraws the live code
//  POST /api/parent/link    {code} parent links (10 wrong tries/hour per account, 30 per IP)
//  GET  /api/parent/students         parent: linked students
//  GET  /api/parent/student?id=ID    parent: one linked student's progress blob + event summary (403 if not linked)
//  POST /api/parent/consent {student_id, value}  parent: leaderboard first-name consent (logged)
//  GET/POST /api/tutor/settings  tutor: a student's step-skip/guessing rules (applied by the student's app on sync)
//  GET  /api/tutor/reviews?student=&ses=   tutor: own "reviewed" checkmarks on a session; POST /api/tutor/review {student_id, ses, q, on}
//  PUT  /api/ink?ses=&q=      (q = index, or index + "r" for the review page's "Work it again" pad) student: upload one question's scratch-pad ink (gzip, <= 400 KB) to R2
//  GET  /api/ink?ses=&q=[&student=ID]  student's own ink, or a linked tutor's view of it (parents: 403)
//  POST /api/tutor/assign   {student_id, data:{title, note?, due?, lines:[{type, ...params, count}]}}  tutor (TUTOR_EMAILS + tutor link) assigns activities
//  GET  /api/tutor/assignments?student=ID   tutor: assignments they gave that student, newest first
//  POST /api/tutor/withdraw {id}             tutor withdraws one of their assignments
//  GET  /api/assignments    student: own assignments, newest first (the app stacks every open one in st.tutorSets),
//                           + tutor settings + `more` (the tutor's "More of this later" flags)
//  GET  /api/tutor/more?student=ID ; POST /api/tutor/more {student_id, tpl|null, skill, diff, on}  tutor: flagged problem types
//  GET  /api/mail           -> inbox list (requires header X-Mail-Token = MAIL_TOKEN secret)
//  GET  /api/mail?id=ID     -> one message (full text/html/headers)
//  POST /api/mail           {id, action:"seen"|"unseen"} -> mark read
//  email()                  -> Cloudflare Email Routing handler: store david@ mail in D1; optional forward via Resend
// Stored: email, progress blob (gzip), SHA-256 hashes of codes and session tokens. Nothing else.
const YEAR = 365 * 24 * 3600 * 1000;
const CODE_TTL = 10 * 60 * 1000, MAX_ATTEMPTS = 5, CODES_PER_HOUR = 5, CODES_PER_HOUR_IP = 20;
const RENEW_AFTER = 24 * 3600 * 1000;           // re-extend the session at most once a day
const MAX_PROGRESS = 8 * 1024 * 1024, MAX_STORED = 1900 * 1000; // raw JSON / gzip blob (D1 row limit ~2 MB)
const COOKIE = "satori_sid";
const FROM = "SATori <login@mail.davidsugarman.nyc>";

const json = (obj, status = 200, headers = {}) => new Response(JSON.stringify(obj), {
  status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers } });
const err = (status, error, extra = {}) => json({ ok: false, error, ...extra }, status);
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
const sha256 = async (s) => hex(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(s)));
const randHex = (n) => hex(crypto.getRandomValues(new Uint8Array(n)));
const sixDigits = () => { const a = new Uint32Array(1); let x; do { crypto.getRandomValues(a); x = a[0]; } while (x >= 4294000000); return String(x % 1000000).padStart(6, "0"); };
const normEmail = (e) => (typeof e === "string" ? e.trim().toLowerCase() : "");
const validEmail = (e) => e.length >= 3 && e.length <= 254 && /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[a-z0-9-]{2,}$/i.test(e);
const isLocal = (url) => ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);

// Secure is honoured on http://localhost by Chromium/Firefox, so dev behaves like production.
const cookieHeader = (token, maxAgeSec) => `${COOKIE}=${token}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${maxAgeSec}`;
function readCookie(req) {
  const m = (req.headers.get("cookie") || "").match(new RegExp(`(?:^|;\\s*)${COOKIE}=([a-f0-9]{64})`));
  return m ? m[1] : null;
}
async function readJSON(req, limit = 16 * 1024) {
  const text = await req.text();
  if (text.length > limit) throw Object.assign(new Error("too large"), { status: 413 });
  try { return JSON.parse(text); } catch { throw Object.assign(new Error("bad json"), { status: 400 }); }
}

async function gzip(str) {
  const stream = new Blob([str]).stream().pipeThrough(new CompressionStream("gzip"));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}
async function gunzip(bytes) {
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
  return await new Response(stream).text();
}

// Session from cookie; renews (sliding) and returns the Set-Cookie to attach.
async function session(req, env) {
  const token = readCookie(req); if (!token) return null;
  const th = await sha256(token), now = Date.now();
  const row = await env.DB.prepare("SELECT s.user_id, s.expires, u.email FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ?").bind(th).first();
  if (!row || row.expires <= now) return null;
  let setCookie = null;
  if (now + YEAR - row.expires > RENEW_AFTER) {
    await env.DB.prepare("UPDATE sessions SET expires = ? WHERE token_hash = ?").bind(now + YEAR, th).run();
    setCookie = cookieHeader(token, YEAR / 1000);
  }
  return { uid: row.user_id, email: row.email, th, setCookie };
}
const withCookie = (res, s) => { if (s?.setCookie) res.headers.append("set-cookie", s.setCookie); return res; };

async function rateOK(env, key, limit) {
  const r = await env.DB.prepare("SELECT COUNT(*) AS n FROM auth_rate WHERE k = ? AND ts > ?").bind(key, Date.now() - 3600 * 1000).first();
  return (r?.n || 0) < limit;
}

async function sendCode(env, email, code) {
  const r = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, "content-type": "application/json", "user-agent": "satori-worker/1" },
    body: JSON.stringify({ from: FROM, to: [email], subject: `${code} is your SATori sign-in code`,
      text: `Your SATori sign-in code is ${code}\n\nIt expires in 10 minutes. If you didn't ask for it, you can ignore this email.\n\nhttps://sat.davidsugarman.nyc`,
      html: `<p>Your SATori sign-in code is</p><p style="font-size:28px;font-weight:700;letter-spacing:4px">${code}</p><p>It expires in 10 minutes. If you didn't ask for it, you can ignore this email.</p>` }),
  });
  if (!r.ok) throw new Error(`resend ${r.status}`);
}

async function authStart(req, env, url) {
  const body = await readJSON(req);
  const email = normEmail(body?.email);
  if (!validEmail(email)) return err(400, "Enter a valid email address.");
  const ip = req.headers.get("cf-connecting-ip") || "local";
  const now = Date.now();
  await env.DB.batch([ // housekeeping (cheap; tables stay tiny)
    env.DB.prepare("DELETE FROM auth_rate WHERE ts < ?").bind(now - 3600 * 1000),
    env.DB.prepare("DELETE FROM codes WHERE expires < ?").bind(now),
    env.DB.prepare("DELETE FROM sessions WHERE expires < ?").bind(now),
  ]);
  if (!(await rateOK(env, "ip:" + ip, CODES_PER_HOUR_IP)) || !(await rateOK(env, "em:" + email, CODES_PER_HOUR)))
    return err(429, "Too many codes requested. Try again in an hour.");
  const code = sixDigits();
  await env.DB.batch([
    env.DB.prepare("INSERT INTO auth_rate (k, ts) VALUES (?, ?), (?, ?)").bind("ip:" + ip, now, "em:" + email, now),
    env.DB.prepare("INSERT INTO codes (email, hash, expires, attempts) VALUES (?, ?, ?, 0) ON CONFLICT(email) DO UPDATE SET hash = excluded.hash, expires = excluded.expires, attempts = 0")
      .bind(email, await sha256(`${email}:${code}`), now + CODE_TTL),
  ]);
  // Same response whether or not the address has an account (no enumeration).
  if (env.DEV_CODE_ECHO === "1" && isLocal(url)) return json({ ok: true, dev_code: code });
  try { await sendCode(env, email, code); } catch (e) { console.log("send failed", String(e)); return err(502, "Couldn't send the email. Try again in a minute."); }
  return json({ ok: true });
}

async function authVerify(req, env) {
  const body = await readJSON(req);
  const email = normEmail(body?.email), code = String(body?.code ?? "").replace(/\s+/g, "");
  const bad = (locked = false) => err(400, locked ? "Too many wrong tries. Request a new code." : "That code is wrong or expired. Check it, or request a new one.", { locked });
  if (!validEmail(email) || !/^\d{6}$/.test(code)) return bad();
  const now = Date.now();
  const row = await env.DB.prepare("SELECT hash, expires, attempts FROM codes WHERE email = ?").bind(email).first();
  if (!row || row.expires <= now) return bad();
  if (row.attempts >= MAX_ATTEMPTS) return bad(true);
  if ((await sha256(`${email}:${code}`)) !== row.hash) {
    await env.DB.prepare("UPDATE codes SET attempts = attempts + 1 WHERE email = ?").bind(email).run();
    return bad(row.attempts + 1 >= MAX_ATTEMPTS);
  }
  await env.DB.prepare("DELETE FROM codes WHERE email = ?").bind(email).run();
  await env.DB.prepare("INSERT INTO users (id, email, created) VALUES (?, ?, ?) ON CONFLICT(email) DO NOTHING").bind(randHex(12), email, now).run();
  const user = await env.DB.prepare("SELECT id FROM users WHERE email = ?").bind(email).first();
  const token = randHex(32);
  await env.DB.prepare("INSERT INTO sessions (token_hash, user_id, expires) VALUES (?, ?, ?)").bind(await sha256(token), user.id, now + YEAR).run();
  return json({ ok: true, user: { id: user.id, email } }, 200, { "set-cookie": cookieHeader(token, YEAR / 1000) });
}

async function progressGet(env, s) {
  const row = await env.DB.prepare("SELECT data, updated FROM progress WHERE user_id = ?").bind(s.uid).first();
  if (!row) return json({ ok: true, data: null, updated: 0 });
  const raw = row.data;
  const text = typeof raw === "string" ? raw : await gunzip(new Uint8Array(raw));
  return new Response(`{"ok":true,"updated":${Number(row.updated) || 0},"data":${text}}`,
    { headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
}

async function progressPut(req, env, s) {
  const body = await readJSON(req, MAX_PROGRESS);
  const data = body?.data, updated = Number(body?.updated);
  if (!data || typeof data !== "object" || Array.isArray(data) || typeof data.id !== "string" || !Array.isArray(data.attempts))
    return err(400, "Not a SATori student record.");
  if (!Number.isFinite(updated) || updated <= 0 || updated > Date.now() + 7 * 24 * 3600 * 1000) return err(400, "Bad updated timestamp.");
  const cur = await env.DB.prepare("SELECT updated FROM progress WHERE user_id = ?").bind(s.uid).first();
  if (cur && !body.force && Number(cur.updated) >= updated) return json({ ok: false, stale: true, updated: Number(cur.updated) }, 409);
  const blob = await gzip(JSON.stringify(data));
  if (blob.byteLength > MAX_STORED) return err(413, "Progress is too large to save to the account.");
  await env.DB.prepare("INSERT INTO progress (user_id, data, updated) VALUES (?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET data = excluded.data, updated = excluded.updated")
    .bind(s.uid, blob, updated).run();
  return json({ ok: true, updated });
}

// ---------- parent mode (docs/parent-mode.md) ----------
// A student makes a one-time link code; a parent (or the tutor) signs in and enters it. Every read below checks
// parent_links server side: a parent sees only students linked to them, a student never sees another student.
const LINK_TTL = 7 * 24 * 3600 * 1000, LINK_TRIES_HOUR = 10, LINK_TRIES_HOUR_IP = 30;
const LINK_ALPHA = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"; // no 0/O/1/I
const linkCode = () => { const b = crypto.getRandomValues(new Uint8Array(8)); return [...b].map((x) => LINK_ALPHA[x & 31]).join(""); };
const normLink = (c) => String(c ?? "").toUpperCase().replace(/[^A-Z0-9]/g, "");
const tutorEmails = (env) => String(env.TUTOR_EMAILS || "").split(/[\s,]+/).map(normEmail).filter(Boolean);
const isTutor = (env, email) => tutorEmails(env).includes(normEmail(email));

async function linkFor(env, parentId, studentId) {
  return env.DB.prepare("SELECT role, consent_lb, consent_by, consent_at FROM parent_links WHERE parent_id = ? AND student_id = ?").bind(parentId, studentId).first();
}
// Leaderboard consent (David, 2026-12-07): a student takes part in leaderboards only if a linked parent said yes and
// no linked parent said no. Without consent the student is neither shown to others NOR shown leaderboards.
// Unset (no decision) counts as no. Tutor links can't set it. Any future leaderboard endpoint must call
// leaderboardAllowed() for the viewer and filter every listed student through it.
async function consentFor(env, studentId) {
  const { results } = await env.DB.prepare("SELECT pl.consent_lb, pl.consent_at, u.email FROM parent_links pl LEFT JOIN users u ON u.id = pl.consent_by WHERE pl.student_id = ? AND pl.role = 'parent' ORDER BY pl.consent_at DESC").bind(studentId).all();
  const rows = results || [], decided = rows.filter((r) => r.consent_at != null);
  const no = decided.find((r) => !r.consent_lb), yes = decided.find((r) => r.consent_lb);
  const value = !!yes && !no && decided.length === rows.length; // every linked parent has said yes
  const last = no || yes || null;
  return { value, by: last?.email || null, at: last ? Number(last.consent_at) : null, parents: rows.length, pending: rows.length - decided.length };
}
export async function leaderboardAllowed(env, studentId) { return (await consentFor(env, studentId)).value;
}
async function studentName(env, uid) {
  const row = await env.DB.prepare("SELECT data, updated FROM progress WHERE user_id = ?").bind(uid).first();
  if (!row) return { name: null, updated: 0 };
  try { const d = JSON.parse(typeof row.data === "string" ? row.data : await gunzip(new Uint8Array(row.data))); return { name: String(d.name || "").slice(0, 60), updated: Number(row.updated) || 0 }; }
  catch { return { name: null, updated: Number(row.updated) || 0 }; }
}

async function parentApi(req, env, url, s) {
  const p = url.pathname, m = req.method, now = Date.now();
  // --- student side
  if (p === "/api/link/code" && m === "POST") { // new code replaces the old one
    const code = linkCode();
    await env.DB.batch([
      env.DB.prepare("DELETE FROM link_codes WHERE student_id = ? OR expires < ?").bind(s.uid, now),
      env.DB.prepare("INSERT INTO link_codes (hash, student_id, expires) VALUES (?, ?, ?)").bind(await sha256("link:" + code), s.uid, now + LINK_TTL),
    ]);
    return json({ ok: true, code: code.slice(0, 4) + "-" + code.slice(4), expires: now + LINK_TTL });
  }
  if (p === "/api/link/parents" && m === "GET") {
    const { results } = await env.DB.prepare("SELECT pl.parent_id AS id, u.email, pl.role, pl.created, pl.consent_lb, pl.consent_at FROM parent_links pl JOIN users u ON u.id = pl.parent_id WHERE pl.student_id = ? ORDER BY pl.created").bind(s.uid).all();
    const code = await env.DB.prepare("SELECT expires FROM link_codes WHERE student_id = ? AND expires > ?").bind(s.uid, now).first();
    return json({ ok: true, parents: (results || []).map((r) => ({ ...r, consent_lb: !!r.consent_lb })), codeExpires: code ? Number(code.expires) : null });
  }
  if (p === "/api/link/revoke" && m === "POST") { // student removes a parent, or a parent removes themself
    const b = await readJSON(req, 1024);
    const pid = typeof b?.parent_id === "string" ? b.parent_id : null, sid = typeof b?.student_id === "string" ? b.student_id : null;
    if (pid) await env.DB.prepare("DELETE FROM parent_links WHERE parent_id = ? AND student_id = ?").bind(pid, s.uid).run();
    else if (sid) await env.DB.prepare("DELETE FROM parent_links WHERE parent_id = ? AND student_id = ?").bind(s.uid, sid).run();
    else return err(400, "Nothing to remove.");
    return json({ ok: true });
  }
  if (p === "/api/link/cancel" && m === "POST") { // student withdraws an unused code
    await env.DB.prepare("DELETE FROM link_codes WHERE student_id = ?").bind(s.uid).run();
    return json({ ok: true });
  }
  // --- parent side
  if (p === "/api/parent/link" && m === "POST") {
    const b = await readJSON(req, 1024), code = normLink(b?.code);
    const ip = req.headers.get("cf-connecting-ip") || "local";
    await env.DB.prepare("DELETE FROM auth_rate WHERE ts < ?").bind(now - 3600 * 1000).run();
    if (!(await rateOK(env, "lk:" + s.uid, LINK_TRIES_HOUR)) || !(await rateOK(env, "lki:" + ip, LINK_TRIES_HOUR_IP)))
      return err(429, "Too many tries. Try again in an hour.");
    const row = code.length === 8 ? await env.DB.prepare("SELECT hash, student_id, expires FROM link_codes WHERE hash = ?").bind(await sha256("link:" + code)).first() : null;
    if (!row || row.expires <= now) {
      await env.DB.prepare("INSERT INTO auth_rate (k, ts) VALUES (?, ?), (?, ?)").bind("lk:" + s.uid, now, "lki:" + ip, now).run();
      return err(400, "That link code is wrong or expired. Ask your student for a new one (Settings → Parents).");
    }
    if (row.student_id === s.uid) return err(400, "That's your own code. Sign in with the parent's email to use it.");
    await env.DB.batch([
      env.DB.prepare("DELETE FROM link_codes WHERE hash = ?").bind(row.hash),
      env.DB.prepare("INSERT INTO parent_links (parent_id, student_id, role, created) VALUES (?, ?, ?, ?) ON CONFLICT(parent_id, student_id) DO NOTHING")
        .bind(s.uid, row.student_id, isTutor(env, s.email) ? "tutor" : "parent", now),
    ]);
    return json({ ok: true, student_id: row.student_id });
  }
  if (p === "/api/parent/students" && m === "GET") {
    const { results } = await env.DB.prepare("SELECT pl.student_id AS id, u.email, pl.role, pl.created, pl.consent_lb, pl.consent_at FROM parent_links pl JOIN users u ON u.id = pl.student_id WHERE pl.parent_id = ? ORDER BY pl.created").bind(s.uid).all();
    const out = [];
    for (const r of results || []) out.push({ ...r, consent_lb: !!r.consent_lb, ...(await studentName(env, r.id)) });
    return json({ ok: true, students: out });
  }
  if (p === "/api/parent/student" && m === "GET") { // full read-only view of one linked student
    const sid = url.searchParams.get("id") || "";
    const link = await linkFor(env, s.uid, sid);
    if (!link) return err(403, "You're not linked to that student.");
    const u = await env.DB.prepare("SELECT email FROM users WHERE id = ?").bind(sid).first();
    const row = await env.DB.prepare("SELECT data, updated FROM progress WHERE user_id = ?").bind(sid).first();
    const data = row ? (typeof row.data === "string" ? row.data : await gunzip(new Uint8Array(row.data))) : "null";
    // events carry data.uid when the student was signed in; summaries only (session ends + last activity)
    const { results: ends } = await env.DB.prepare("SELECT ts, session, json_extract(data, '$.kind') AS kind, json_extract(data, '$.right') AS nright, json_extract(data, '$.total') AS total, json_extract(data, '$.scale') AS scale FROM events WHERE kind = 'session_end' AND json_extract(data, '$.uid') = ? ORDER BY ts DESC LIMIT 30").bind(sid).all();
    const last = await env.DB.prepare("SELECT MAX(ts) AS ts FROM events WHERE json_extract(data, '$.uid') = ?").bind(sid).first();
    const week = await env.DB.prepare("SELECT COUNT(*) AS n FROM events WHERE kind = 'answer' AND ts > ? AND json_extract(data, '$.uid') = ?").bind(now - 7 * 24 * 3600 * 1000, sid).first();
    const meta = { id: sid, email: u?.email || null, role: link.role, consent: { value: !!link.consent_lb, at: link.consent_at ? Number(link.consent_at) : null },
      updated: row ? Number(row.updated) || 0 : 0, lastEvent: last?.ts ? Number(last.ts) : null, answersWeek: week?.n || 0, sessionEnds: ends || [] };
    return new Response(`{"ok":true,"student":${JSON.stringify(meta)},"data":${data}}`,
      { headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" } });
  }
  if (p === "/api/parent/consent" && m === "POST") {
    const b = await readJSON(req, 1024), sid = typeof b?.student_id === "string" ? b.student_id : "";
    const link = await linkFor(env, s.uid, sid);
    if (!link) return err(403, "You're not linked to that student.");
    if (link.role !== "parent") return err(403, "Only a parent can change this.");
    const v = b?.value ? 1 : 0;
    await env.DB.batch([
      env.DB.prepare("UPDATE parent_links SET consent_lb = ?, consent_by = ?, consent_at = ? WHERE parent_id = ? AND student_id = ?").bind(v, s.uid, now, s.uid, sid),
      env.DB.prepare("INSERT INTO consent_log (student_id, parent_id, value, ts) VALUES (?, ?, ?, ?)").bind(sid, s.uid, v, now),
    ]);
    return json({ ok: true, value: !!v, at: now });
  }
  return null;
}

// ---------- tutor homework ----------
// The tutor (email in TUTOR_EMAILS AND a role 'tutor' link to the student) assigns a homework set. It is stored here,
// never written into the student's progress row: her app picks it up on load (js/account.js applyAssignments).
// An assignment is a list of activity lines, each one of the activities the student can start herself (js/assign.js
// ACT), done `count` times. Shapes are checked strictly here; the old single-set body {items} is still accepted.
const ASSIGN_MAX = 16 * 1024, ASSIGN_ITEMS = 44, ASSIGN_LINES = 12, ASSIGN_COUNT = 20;
const SKILL_IDS = ["H.lin1", "H.linf", "H.lin2", "H.sys", "H.ineq", "P.nlf", "P.nle", "P.eqx", "Q.rat", "Q.pct", "Q.one", "Q.two",
  "Q.prob", "Q.inf", "Q.stat", "S.av", "S.lat", "S.trig", "S.circ"];
const LINE_KEYS = { hw: ["items"], custom: ["skills", "diffs", "auto", "n"], skill: ["skill", "n"], focus: [], wide: [], diagnostic: [], full: [], more: ["n"] };
const isInt = (x, lo, hi) => Number.isInteger(x) && x >= lo && x <= hi;
function cleanLine(x) { // -> clean line or an error string
  if (!x || typeof x !== "object" || Array.isArray(x)) return "Bad activity.";
  const keys = LINE_KEYS[x.type];
  if (!keys) return "Unknown activity type.";
  for (const k of Object.keys(x)) if (k !== "type" && k !== "count" && !keys.includes(k)) return `Unexpected field "${String(k).slice(0, 20)}".`;
  if (!isInt(x.count, 1, ASSIGN_COUNT)) return `Times must be 1-${ASSIGN_COUNT}.`;
  const out = { type: x.type };
  if (x.type === "hw") {
    if (!Array.isArray(x.items) || !x.items.length || x.items.length > ASSIGN_ITEMS) return `Pick 1-${ASSIGN_ITEMS} questions.`;
    out.items = [];
    for (const q of x.items) {
      if (!q || typeof q !== "object" || Object.keys(q).some((k) => k !== "tpl" && k !== "diff")) return "Bad question list.";
      if (typeof q.tpl !== "string" || !/^[A-Za-z0-9._-]{1,80}$/.test(q.tpl) || !["E", "M", "H"].includes(q.diff)) return "Bad question list.";
      out.items.push({ tpl: q.tpl, diff: q.diff });
    }
  } else if (x.type === "custom") {
    if (!Array.isArray(x.skills) || !x.skills.length || x.skills.length > SKILL_IDS.length || !x.skills.every((k) => SKILL_IDS.includes(k)) || new Set(x.skills).size !== x.skills.length) return "Bad topic list.";
    if (typeof x.auto !== "boolean") return "Bad difficulty.";
    if (!Array.isArray(x.diffs) || x.diffs.length > 3 || !x.diffs.every((d) => ["E", "M", "H"].includes(d)) || new Set(x.diffs).size !== x.diffs.length || (!x.auto && !x.diffs.length)) return "Bad difficulty.";
    if (!isInt(x.n, 1, ASSIGN_ITEMS)) return `Questions must be 1-${ASSIGN_ITEMS}.`;
    Object.assign(out, { skills: [...x.skills], diffs: x.auto ? [] : [...x.diffs], auto: x.auto, n: x.n });
  } else if (x.type === "skill") {
    if (!SKILL_IDS.includes(x.skill)) return "Bad topic.";
    if (!isInt(x.n, 1, ASSIGN_ITEMS)) return `Questions must be 1-${ASSIGN_ITEMS}.`;
    Object.assign(out, { skill: x.skill, n: x.n });
  } else if (x.type === "more") { // a set of only the flagged problem types ("More of this later")
    if (!isInt(x.n, 1, ASSIGN_ITEMS)) return `Questions must be 1-${ASSIGN_ITEMS}.`;
    out.n = x.n;
  }
  out.count = x.count;
  return out;
}
function cleanAssignment(d) { // -> {kind: "set", title, note, due, lines} or an error string
  if (!d || typeof d !== "object" || Array.isArray(d)) return "Missing homework data.";
  const title = typeof d.title === "string" ? d.title.trim() : "";
  if (!title || title.length > 80) return "Title must be 1-80 characters.";
  const note = d.note == null ? "" : typeof d.note === "string" ? d.note.trim() : null;
  if (note == null || note.length > 500) return "Note must be at most 500 characters.";
  const due = d.due == null || d.due === "" ? null : String(d.due);
  if (due != null && !/^\d{4}-\d{2}-\d{2}$/.test(due)) return "Due date must be YYYY-MM-DD.";
  const raw = d.lines !== undefined ? d.lines : d.items !== undefined ? [{ type: "hw", items: d.items, count: 1 }] : null; // old body: one topic set
  if (!Array.isArray(raw) || !raw.length || raw.length > ASSIGN_LINES) return `Add 1-${ASSIGN_LINES} activities.`;
  const lines = [];
  for (const x of raw) { const l = cleanLine(x); if (typeof l === "string") return l; lines.push(l); }
  return { kind: "set", title, note, due, lines };
}
const MORE_MAX = 50; // tutor "More of this later" flags per student (D1 more_of)
async function moreList(env, sid) {
  let results;
  try { ({ results } = await env.DB.prepare("SELECT tpl, skill, diff, at FROM more_of WHERE student_id = ? ORDER BY at DESC LIMIT 100").bind(sid).all()); }
  catch { return []; } // table not created yet (schema.sql not applied): assignments must still load
  return (results || []).map((r) => ({ tpl: r.tpl || null, skill: r.skill, diff: r.diff, at: Number(r.at) }));
}
const asgRow = (r) => ({ id: r.id, created: Number(r.created), withdrawn: r.withdrawn ? Number(r.withdrawn) : null, data: JSON.parse(r.data) });
async function tutorApi(req, env, url, s) {
  const p = url.pathname, m = req.method, now = Date.now();
  if (p === "/api/assignments" && m === "GET") { // student: own assignments
    const { results } = await env.DB.prepare("SELECT id, created, withdrawn, data FROM assignments WHERE student_id = ? ORDER BY created DESC LIMIT 50").bind(s.uid).all();
    const set = await env.DB.prepare("SELECT data, updated FROM tutor_settings WHERE student_id = ?").bind(s.uid).first();
    const more = await moreList(env, s.uid);
    return json({ ok: true, assignments: (results || []).map(asgRow), more, ...(set ? { settings: JSON.parse(set.data), settingsUpdated: Number(set.updated) } : {}) });
  }
  if (!p.startsWith("/api/tutor/")) return null;
  if (!isTutor(env, s.email)) return err(403, "Only the tutor can assign homework.");
  const tutorLink = async (sid) => { const l = await linkFor(env, s.uid, sid); return !!l && l.role === "tutor"; };
  const notLinked = () => err(403, "You're not linked to that student as their tutor.");
  if (p === "/api/tutor/assign" && m === "POST") {
    const b = await readJSON(req, ASSIGN_MAX + 1024), sid = typeof b?.student_id === "string" ? b.student_id : "";
    if (!(await tutorLink(sid))) return notLinked();
    const data = cleanAssignment(b?.data);
    if (typeof data === "string") return err(400, data);
    const text = JSON.stringify(data);
    if (text.length > ASSIGN_MAX) return err(413, "Homework is too large.");
    const id = randHex(12);
    await env.DB.prepare("INSERT INTO assignments (id, student_id, tutor_id, created, data) VALUES (?, ?, ?, ?, ?)").bind(id, sid, s.uid, now, text).run();
    return json({ ok: true, id, created: now });
  }
  // Step-skip / guessing rules for one student (the student's app applies them on its next assignment sync)
  if (p === "/api/tutor/settings" && m === "POST") {
    const b = await readJSON(req, 2048), sid = typeof b?.student_id === "string" ? b.student_id : "";
    if (!(await tutorLink(sid))) return notLinked();
    const R = { skipBar: [0.5, 1], skipWindow: [5, 100], skipMinAttempts: [1, 100], guessBar: [0.25, 1], guessMin: [1, 100] }, data = {};
    for (const [k, [lo, hi]] of Object.entries(R)) {
      const v = Number(b?.data?.[k]);
      if (!Number.isFinite(v) || v < lo || v > hi) return err(400, `${k} must be between ${lo} and ${hi}.`);
      data[k] = k === "skipBar" || k === "guessBar" ? Math.round(v * 100) / 100 : Math.round(v);
    }
    await env.DB.prepare("INSERT INTO tutor_settings (student_id, tutor_id, data, updated) VALUES (?, ?, ?, ?) ON CONFLICT(student_id) DO UPDATE SET tutor_id = excluded.tutor_id, data = excluded.data, updated = excluded.updated").bind(sid, s.uid, JSON.stringify(data), now).run();
    return json({ ok: true, settings: data, updated: now });
  }
  if (p === "/api/tutor/settings" && m === "GET") {
    const sid = url.searchParams.get("student") || "";
    if (!(await tutorLink(sid))) return notLinked();
    const row = await env.DB.prepare("SELECT data, updated FROM tutor_settings WHERE student_id = ?").bind(sid).first();
    return json({ ok: true, settings: row ? JSON.parse(row.data) : null, updated: row ? Number(row.updated) : null });
  }
  // Tutor's "reviewed" checkmarks on one session (review pages): GET list, POST {student_id, ses, q, on}
  if (p === "/api/tutor/reviews" && m === "GET") {
    const sid = url.searchParams.get("student") || "", ses = url.searchParams.get("ses") || "";
    if (!(await tutorLink(sid))) return notLinked();
    const { results } = await env.DB.prepare("SELECT q FROM tutor_reviews WHERE tutor_id = ? AND student_id = ? AND ses = ?").bind(s.uid, sid, ses).all();
    return json({ ok: true, marks: (results || []).map((r) => Number(r.q)) });
  }
  if (p === "/api/tutor/review" && m === "POST") {
    const b = await readJSON(req, 1024), sid = typeof b?.student_id === "string" ? b.student_id : "";
    const ses = typeof b?.ses === "string" ? b.ses : "", q = Number(b?.q);
    if (!/^[a-z0-9]{1,16}$/.test(ses) || !Number.isInteger(q) || q < 0 || q > 999) return err(400, "Bad question.");
    if (!(await tutorLink(sid))) return notLinked();
    if (b.on) await env.DB.prepare("INSERT OR REPLACE INTO tutor_reviews (tutor_id, student_id, ses, q, at) VALUES (?, ?, ?, ?, ?)").bind(s.uid, sid, ses, q, now).run();
    else await env.DB.prepare("DELETE FROM tutor_reviews WHERE tutor_id = ? AND student_id = ? AND ses = ? AND q = ?").bind(s.uid, sid, ses, q).run();
    return json({ ok: true });
  }
  // "More of this later" flags: POST {student_id, tpl|null, skill, diff, on}; GET ?student= (newest first)
  if (p === "/api/tutor/more" && m === "POST") {
    const b = await readJSON(req, 1024), sid = typeof b?.student_id === "string" ? b.student_id : "";
    const tpl = b?.tpl == null || b.tpl === "" ? "" : b.tpl;
    if (typeof tpl !== "string" || (tpl && !/^[A-Za-z][A-Za-z0-9._-]{0,79}$/.test(tpl))) return err(400, "Bad problem type.");
    if (!SKILL_IDS.includes(b?.skill) || !["E", "M", "H"].includes(b?.diff) || typeof b?.on !== "boolean") return err(400, "Bad problem type.");
    if (!(await tutorLink(sid))) return notLinked();
    if (b.on) {
      const n = await env.DB.prepare("SELECT COUNT(*) AS n FROM more_of WHERE student_id = ?").bind(sid).first();
      const had = await env.DB.prepare("SELECT 1 FROM more_of WHERE student_id = ? AND tpl = ? AND skill = ? AND diff = ?").bind(sid, tpl, b.skill, b.diff).first();
      if (!had && (n?.n || 0) >= MORE_MAX) return err(400, `At most ${MORE_MAX} flagged problem types per student: undo some first.`);
      await env.DB.prepare("INSERT OR REPLACE INTO more_of (student_id, tpl, skill, diff, by_id, at) VALUES (?, ?, ?, ?, ?, ?)").bind(sid, tpl, b.skill, b.diff, s.uid, now).run();
    } else await env.DB.prepare("DELETE FROM more_of WHERE student_id = ? AND tpl = ? AND skill = ? AND diff = ?").bind(sid, tpl, b.skill, b.diff).run();
    return json({ ok: true, at: now });
  }
  if (p === "/api/tutor/more" && m === "GET") {
    const sid = url.searchParams.get("student") || "";
    if (!(await tutorLink(sid))) return notLinked();
    return json({ ok: true, more: await moreList(env, sid) });
  }
  if (p === "/api/tutor/assignments" && m === "GET") {
    const sid = url.searchParams.get("student") || "";
    if (!(await tutorLink(sid))) return notLinked();
    const { results } = await env.DB.prepare("SELECT id, created, withdrawn, data FROM assignments WHERE student_id = ? AND tutor_id = ? ORDER BY created DESC LIMIT 100").bind(sid, s.uid).all();
    return json({ ok: true, assignments: (results || []).map(asgRow) });
  }
  if (p === "/api/tutor/withdraw" && m === "POST") {
    const b = await readJSON(req, 1024), id = typeof b?.id === "string" ? b.id : "";
    const row = await env.DB.prepare("SELECT student_id, withdrawn FROM assignments WHERE id = ? AND tutor_id = ?").bind(id, s.uid).first();
    if (!row) return err(404, "No such assignment.");
    if (!(await tutorLink(row.student_id))) return notLinked();
    if (!row.withdrawn) await env.DB.prepare("UPDATE assignments SET withdrawn = ? WHERE id = ?").bind(now, id).run();
    return json({ ok: true, withdrawn: row.withdrawn ? Number(row.withdrawn) : now });
  }
  return null;
}

async function logEvents(req, env) {
  const body = await req.json();
  const s = await session(req, env).catch(() => null);
  const evs = (Array.isArray(body) ? body : [body]).slice(0, 50);
  const stmt = env.DB.prepare("INSERT INTO events (ts, student_id, student, kind, session, data) VALUES (?,?,?,?,?,?)");
  await env.DB.batch(evs.map((e) => {
    let data = e.data ?? null;
    // account id comes from the session cookie (trusted) or, for queued events sent after sign-out, the client's tag
    const uid = s?.uid || (typeof e.uid === "string" ? e.uid.slice(0, 40) : null);
    if (uid) data = data && typeof data === "object" && !Array.isArray(data) ? { ...data, uid } : { value: data, uid };
    return stmt.bind(Date.now(), String(e.sid || "").slice(0, 40), String(e.name || "").slice(0, 60),
      String(e.kind || "?").slice(0, 30), String(e.session || "").slice(0, 60), JSON.stringify(data).slice(0, 20000));
  }));
  return new Response("ok");
}

// ---------- report a problem (one question) + general feedback ----------
// No auth (anonymous students can report). Rate limit 20/hour per IP in auth_rate ('rp:<ip>'), shared by both kinds.
// The IP itself is not stored. kind 'question' = a question's snapshot + what's wrong (category); kind 'general' =
// the Feedback dialog (category + text + screen/version/viewport; user agent from the request header). The signed-in
// account id comes from the session cookie; the email is stored only when the user ticks "include my email" and is
// taken from the session, never from the body. Optional email copy to David via Resend (send-only key).
const REPORT_CATS = { question: ["answer_key", "cant_solve", "figure", "typo", "other"], general: ["bug", "question", "idea", "other"] };
const REPORTS_PER_HOUR_IP = 20;
const strOr = (v, n) => (typeof v === "string" && v.length ? v.slice(0, n) : typeof v === "number" ? String(v).slice(0, n) : null);
const jsonOr = (v, n) => (v === undefined || v === null ? null : JSON.stringify(v).slice(0, n));
async function reportProblem(req, env) {
  const b = await readJSON(req, 160 * 1024);
  if (!b || typeof b !== "object" || Array.isArray(b)) return err(400, "Bad report.");
  const type = b.type === "general" ? "general" : "question";
  const cat = REPORT_CATS[type].includes(b.kind) ? b.kind : null;
  if (!cat) return err(400, type === "general" ? "Pick a category." : "Pick what's wrong.");
  const itemId = strOr(b.item_id, 160), note = typeof b.note === "string" ? b.note.trim().slice(0, type === "general" ? 2000 : 1000) : "";
  if (type === "question" && (!itemId || typeof b.stem !== "string")) return err(400, "Missing question details.");
  if (type === "general" && !note) return err(400, "Write a few words about it.");
  const ip = req.headers.get("cf-connecting-ip") || "local", now = Date.now();
  await env.DB.prepare("DELETE FROM auth_rate WHERE ts < ?").bind(now - 3600 * 1000).run();
  if (!(await rateOK(env, "rp:" + ip, REPORTS_PER_HOUR_IP))) return err(429, "Too many reports from this network. Try again in an hour.");
  const s = await session(req, env).catch(() => null);
  const email = type === "general" && b.include_email === true && s ? s.email : null;
  const res = await env.DB.batch([
    env.DB.prepare("INSERT INTO auth_rate (k, ts) VALUES (?, ?)").bind("rp:" + ip, now),
    env.DB.prepare(`INSERT INTO reports (ts, type, student_id, student, uid, email, session, item_id, template, seed, difficulty, skill, fmt, stem, passage, choices, answer_key, given, kind, note, place, screen, version, ua, viewport)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`).bind(now, type, strOr(b.student_id, 40), strOr(b.student, 60), s?.uid || null, email, strOr(b.session, 60),
      itemId, strOr(b.template, 120), strOr(b.seed, 200), strOr(b.difficulty, 4), strOr(b.skill, 20), strOr(b.fmt, 8),
      type === "question" ? b.stem.slice(0, 20000) : null, strOr(b.passage, 120000), Array.isArray(b.choices) ? jsonOr(b.choices.slice(0, 8), 20000) : null,
      jsonOr(b.answer_key, 2000), jsonOr(b.given, 200), cat, note || null, ["test", "review", "paper"].includes(b.place) ? b.place : null,
      strOr(b.screen, 60), strOr(b.version, 40), (req.headers.get("user-agent") || "").slice(0, 300) || null, strOr(b.viewport, 20)),
  ]);
  const id = res[1]?.meta?.last_row_id ?? null;
  // Email copy (best effort; never blocks the report). Skipped without a key (local dev) and for "[e2e]" test notes.
  if (env.RESEND_API_KEY && !note.startsWith("[e2e]")) {
    const to = env.REPORT_TO || "david@davidsugarman.nyc";
    const what = type === "general" ? `Feedback (${cat})` : `Question report (${cat}): ${itemId}`;
    const text = `${what}\nScreen: ${strOr(b.screen, 60) || "-"} · version ${strOr(b.version, 40) || "-"} · ${strOr(b.viewport, 20) || ""}\n` +
      `Student: ${strOr(b.student, 60) || "-"} · account ${s?.uid || "signed out"}${email ? ` · reply to ${email}` : ""}\n` +
      (type === "question" ? `Template ${strOr(b.template, 120) || "-"} ${strOr(b.difficulty, 4) || ""} seed ${strOr(b.seed, 200) || "-"}\n` : "") +
      `\n${note || "(no note)"}\n\nreports.id = ${id}`;
    try {
      await fetch("https://api.resend.com/emails", { method: "POST",
        headers: { authorization: `Bearer ${env.RESEND_API_KEY}`, "content-type": "application/json", "user-agent": "satori-worker/1" },
        body: JSON.stringify({ from: FROM, to: [to], ...(email ? { reply_to: email } : {}), subject: `[SATori] ${what}`.slice(0, 150), text }) });
    } catch { /* stored anyway */ }
  }
  return json({ ok: true, id });
}

async function api(req, env, url) {
  const p = url.pathname, m = req.method;
  // CSRF: state-changing calls must come from this origin (SameSite=Lax already blocks most of it).
  if (m !== "GET" && m !== "HEAD") {
    const origin = req.headers.get("origin");
    if (origin && origin !== "null" && new URL(origin).host !== url.host) return err(403, "Bad origin.");
  }
  if (p === "/api/report" && m === "POST") return reportProblem(req, env);
  if (p === "/api/log" && m === "POST") {
    try { return await logEvents(req, env); } catch { return new Response("bad", { status: 400 }); }
  }
  if (p === "/api/auth/start" && m === "POST") return authStart(req, env, url);
  if (p === "/api/auth/verify" && m === "POST") return authVerify(req, env);
  if (p === "/api/auth/logout" && m === "POST") {
    const token = readCookie(req);
    if (token) await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(await sha256(token)).run();
    return json({ ok: true }, 200, { "set-cookie": cookieHeader("", 0) });
  }
  if (p === "/api/me" && m === "GET") {
    const s = await session(req, env);
    if (!s) return json({ ok: true, user: null });
    const kids = await env.DB.prepare("SELECT COUNT(*) AS n FROM parent_links WHERE parent_id = ?").bind(s.uid).first();
    const parents = await env.DB.prepare("SELECT COUNT(*) AS n FROM parent_links WHERE student_id = ?").bind(s.uid).first();
    return withCookie(json({ ok: true, user: { id: s.uid, email: s.email, tutor: isTutor(env, s.email) },
      parentOf: kids?.n || 0, parents: parents?.n || 0, leaderboardConsent: await consentFor(env, s.uid) }), s);
  }
  if (p.startsWith("/api/link/") || p.startsWith("/api/parent/")) {
    const s = await session(req, env);
    if (!s) return err(401, "Not signed in.");
    const res = await parentApi(req, env, url, s);
    return withCookie(res || err(404, "Not found."), s);
  }
  if (p.startsWith("/api/tutor/") || p === "/api/assignments") {
    const s = await session(req, env);
    if (!s) return err(401, "Not signed in.");
    const res = await tutorApi(req, env, url, s);
    return withCookie(res || err(404, "Not found."), s);
  }
  if (p === "/api/ink") {
    const s = await session(req, env);
    if (!s) return err(401, "Not signed in.");
    return withCookie(await inkApi(req, env, url, s), s);
  }
  if (p === "/api/progress" && (m === "GET" || m === "PUT")) {
    const s = await session(req, env);
    if (!s) return err(401, "Not signed in.");
    return withCookie(m === "GET" ? await progressGet(env, s) : await progressPut(req, env, s), s);
  }
  return err(404, "Not found.");
}

// ---------- scratch-pad ink (R2 bucket satori-ink, binding INK) ----------
// One object per answered question: key <student uid>/<session id>/<question index>, body = the client's gzipped,
// delta-encoded strokes (js/ink.js), stored as-is. PUT: the signed-in student, own key only. GET: the student, or a
// tutor with a role 'tutor' link (TUTOR_EMAILS too); parents can't read ink. Kept indefinitely for now (David,
// 2026-12-13); add an R2 lifecycle rule on the bucket to expire it.
const INK_MAX = 400 * 1024, INK_ID = /^[a-z0-9]{1,16}$/, INK_Q = /^\d{1,3}r?$/; // "12" = work during the set, "12r" = the student's rework from the review page
async function inkApi(req, env, url, s) {
  if (!env.INK) return err(503, "Ink storage is not configured.");
  const ses = url.searchParams.get("ses") || "", q = url.searchParams.get("q") || "";
  if (!INK_ID.test(ses) || !INK_Q.test(q)) return err(400, "Bad ink key.");
  if (req.method === "PUT") {
    const len = Number(req.headers.get("content-length") || 0);
    if (len > INK_MAX) return err(413, "Ink too large.");
    const body = new Uint8Array(await req.arrayBuffer());
    if (!body.byteLength || body.byteLength > INK_MAX) return err(body.byteLength ? 413 : 400, body.byteLength ? "Ink too large." : "Empty ink.");
    if (body[0] !== 0x1f || body[1] !== 0x8b) return err(400, "Ink must be gzip.");
    await env.INK.put(`${s.uid}/${ses}/${q}`, body, { httpMetadata: { contentType: "application/octet-stream" }, customMetadata: { at: String(Date.now()) } });
    return json({ ok: true, bytes: body.byteLength });
  }
  if (req.method === "GET") {
    let uid = s.uid;
    const stu = url.searchParams.get("student");
    if (stu && stu !== s.uid) {
      const link = await linkFor(env, s.uid, stu);
      if (!link || link.role !== "tutor" || !isTutor(env, s.email)) return err(403, "Only the student's tutor can see their scratch work.");
      uid = stu;
    }
    const obj = await env.INK.get(`${uid}/${ses}/${q}`);
    if (!obj) return err(404, "No ink saved for this question.");
    return new Response(obj.body, { headers: { "content-type": "application/octet-stream", "cache-control": "private, max-age=86400" } });
  }
  return err(405, "Method not allowed.");
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname.startsWith("/api/mail")) return mailApi(req, env, url);
    if (url.pathname.startsWith("/api/")) {
      try { return await api(req, env, url); }
      catch (e) {
        if (e.status) return err(e.status, e.status === 413 ? "Request too large." : "Bad request.");
        console.log("api error", e?.stack || String(e)); return err(500, "Server error.");
      }
    }
    return env.ASSETS.fetch(req);
  },
  email,
};

// ---------- mailbox ----------
// Cloudflare Email Routing delivers here once a route points at this worker (see wrangler Router settings).
// Everything is stored in D1; nothing is kept anywhere else. Set MAIL_TOKEN to read it via /api/mail.
function timingSafeEq(a, b) {
  if (typeof a !== "string" || typeof b !== "string" || a.length !== b.length) return false;
  let x = 0; for (let i = 0; i < a.length; i++) x |= a.charCodeAt(i) ^ b.charCodeAt(i); return x === 0;
}

async function mailApi(req, env, url) {
  if (!env.MAIL_TOKEN || !timingSafeEq(req.headers.get("x-mail-token") || "", env.MAIL_TOKEN)) return err(401, "unauthorized");
  if (req.method === "GET" && url.searchParams.get("id")) {
    const r = await env.DB.prepare("SELECT * FROM mail WHERE id = ?").bind(url.searchParams.get("id")).first();
    return r ? json({ ok: true, mail: r }) : err(404, "not found");
  }
  if (req.method === "GET") {
    const limit = Math.min(200, Math.max(1, +(url.searchParams.get("limit") || 50)));
    const stmt = url.searchParams.get("unseen")
      ? env.DB.prepare("SELECT id, ts, from_addr, from_name, subject, substr(text_body,1,400) AS preview FROM mail WHERE seen = 0 ORDER BY ts DESC LIMIT ?").bind(limit)
      : env.DB.prepare("SELECT id, ts, from_addr, from_name, subject, substr(text_body,1,400) AS preview, seen FROM mail ORDER BY ts DESC LIMIT ?").bind(limit);
    const { results } = await stmt.all();
    const c = await env.DB.prepare("SELECT count(*) AS n FROM mail WHERE seen = 0").first();
    return json({ ok: true, unseen: c ? c.n : 0, mail: results || [] });
  }
  if (req.method === "POST") {
    const b = await readJSON(req, 2048);
    if (!b || !b.id || !["seen", "unseen"].includes(b.action)) return err(400, "bad request");
    await env.DB.prepare("UPDATE mail SET seen = ? WHERE id = ?").bind(b.action === "seen" ? 1 : 0, String(b.id)).run();
    return json({ ok: true });
  }
  return err(405, "method not allowed");
}

const htmlToText = (h) => (h || "").replace(/<style[\s\S]*?<\/style>/gi, " ").replace(/<script[\s\S]*?<\/script>/gi, " ")
  .replace(/<br\s*\/?>/gi, "\n").replace(/<\/(p|div|tr|li|h[1-6])>/gi, "\n").replace(/<[^>]+>/g, " ")
  .replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"')
  .replace(/[ \t]+/g, " ").replace(/\n{3,}/g, "\n\n").trim();

export async function email(message, env) {
  const id = randHex(12), ts = Date.now();
  const hdr = {}; for (const [k, v] of message.headers) hdr[k] = v;
  let text = "", html = "", attachments = [], subject = message.subject || "(no subject)";
  try {
    const parsed = await PostalMime.parse(message.raw);
    subject = parsed.subject || subject;
    text = (parsed.text || "").slice(0, 200000);
    html = (parsed.html || "").slice(0, 400000);
    if (!text && html) text = htmlToText(html).slice(0, 200000);
    attachments = (parsed.attachments || []).map((a) => ({ filename: a.filename, mimeType: a.mimeType, size: a.content ? a.content.byteLength : null }));
  } catch (e) { text = "(could not parse body: " + String(e).slice(0, 100) + ")"; }
  const from = message.from || "", to = message.to || "";
  const fromAddr = from.includes("<") ? from.replace(/.*<|>.*/g, "") : from;
  const fromName = from.includes("<") ? from.replace(/<.*/s, "").trim().replace(/^"|"$/g, "") : null;
  await env.DB.prepare(`INSERT INTO mail (id, ts, from_addr, from_name, to_addr, subject, text_body, html_body, headers, attachments, raw_size, seen, forwarded)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,0,0)`).bind(id, ts, fromAddr, fromName, to, subject, text, html,
    JSON.stringify(hdr).slice(0, 20000), JSON.stringify(attachments), (text.length + html.length)).run();
  if (env.FORWARD_TO && env.RESEND_API_KEY) {
    try {
      const r = await fetch("https://api.resend.com/emails", { method: "POST",
        headers: { authorization: "Bearer " + env.RESEND_API_KEY, "content-type": "application/json" },
        body: JSON.stringify({ from: env.MAIL_FROM || "mail <login@mail.davidsugarman.nyc>", to: [env.FORWARD_TO], reply_to: fromAddr,
          subject: "[david@] " + subject, text: `From: ${from}\nTo: ${to}\n\n${text}\n\n---\nStored as ${id}` }) });
      if (r.ok) await env.DB.prepare("UPDATE mail SET forwarded = 1 WHERE id = ?").bind(id).run();
    } catch {}
  }
}
