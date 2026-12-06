// satori worker: static assets + small API.
//  POST /api/log            tutor event log (no read endpoint by design; tutor queries D1 with wrangler)
//  POST /api/auth/start     {email}        -> emails a 6-digit code (10 min, 5 attempts)
//  POST /api/auth/verify    {email, code}  -> sets the session cookie (1 year, sliding)
//  POST /api/auth/logout
//  GET  /api/me             -> {user: {id, email} | null}
//  GET  /api/progress       -> {data, updated} (data null when the account has none yet)
//  PUT  /api/progress       {data, updated, force?} -> last write wins on `updated` (409 {stale} if older)
// Stored: email, progress blob (gzip), SHA-256 hashes of codes and session tokens. Nothing else.
const YEAR = 365 * 24 * 3600 * 1000;
const CODE_TTL = 10 * 60 * 1000, MAX_ATTEMPTS = 5, CODES_PER_HOUR = 5, CODES_PER_HOUR_IP = 20;
const RENEW_AFTER = 24 * 3600 * 1000;           // re-extend the session at most once a day
const MAX_PROGRESS = 8 * 1024 * 1024, MAX_STORED = 1900 * 1000; // raw JSON / gzip blob (D1 row limit ~2 MB)
const COOKIE = "satori_sid";
const FROM = "satori <login@mail.davidsugarman.nyc>";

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
    body: JSON.stringify({ from: FROM, to: [email], subject: `${code} is your satori sign-in code`,
      text: `Your satori sign-in code is ${code}\n\nIt expires in 10 minutes. If you didn't ask for it, you can ignore this email.\n\nhttps://sat.davidsugarman.nyc`,
      html: `<p>Your satori sign-in code is</p><p style="font-size:28px;font-weight:700;letter-spacing:4px">${code}</p><p>It expires in 10 minutes. If you didn't ask for it, you can ignore this email.</p>` }),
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
    return err(400, "Not a satori student record.");
  if (!Number.isFinite(updated) || updated <= 0 || updated > Date.now() + 7 * 24 * 3600 * 1000) return err(400, "Bad updated timestamp.");
  const cur = await env.DB.prepare("SELECT updated FROM progress WHERE user_id = ?").bind(s.uid).first();
  if (cur && !body.force && Number(cur.updated) >= updated) return json({ ok: false, stale: true, updated: Number(cur.updated) }, 409);
  const blob = await gzip(JSON.stringify(data));
  if (blob.byteLength > MAX_STORED) return err(413, "Progress is too large to save to the account.");
  await env.DB.prepare("INSERT INTO progress (user_id, data, updated) VALUES (?, ?, ?) ON CONFLICT(user_id) DO UPDATE SET data = excluded.data, updated = excluded.updated")
    .bind(s.uid, blob, updated).run();
  return json({ ok: true, updated });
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

async function api(req, env, url) {
  const p = url.pathname, m = req.method;
  // CSRF: state-changing calls must come from this origin (SameSite=Lax already blocks most of it).
  if (m !== "GET" && m !== "HEAD") {
    const origin = req.headers.get("origin");
    if (origin && origin !== "null" && new URL(origin).host !== url.host) return err(403, "Bad origin.");
  }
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
    return withCookie(json({ ok: true, user: s ? { id: s.uid, email: s.email } : null }), s);
  }
  if (p === "/api/progress" && (m === "GET" || m === "PUT")) {
    const s = await session(req, env);
    if (!s) return err(401, "Not signed in.");
    return withCookie(m === "GET" ? await progressGet(env, s) : await progressPut(req, env, s), s);
  }
  return err(404, "Not found.");
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname.startsWith("/api/")) {
      try { return await api(req, env, url); }
      catch (e) {
        if (e.status) return err(e.status, e.status === 413 ? "Request too large." : "Bad request.");
        console.log("api error", e?.stack || String(e)); return err(500, "Server error.");
      }
    }
    return env.ASSETS.fetch(req);
  },
};
