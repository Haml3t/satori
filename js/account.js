// Optional account: email-code sign-in (worker/index.js) + server copy of the one student profile.
// Signed out, the app works exactly as before (localStorage only). Signed in:
//  - on start, the server copy wins if it is newer than this device's copy (last write wins on updatedAt);
//  - after every S.persist() the student is PUT to /api/progress (debounced), and again on pagehide (keepalive).
// Ink strokes (satori.ink.*) never leave the device.
import * as S from "./store.js";
import { setLogUser } from "./log.js";
import { ACT, linesOf, setDone } from "./assign.js";

const DEBOUNCE = 1500;
const KEEPALIVE_MAX = 60000;          // browsers cap keepalive bodies at 64 KB
export let user = null;               // {id, email} while signed in
let timer = null, dirty = false, onRemote = null;
const available = () => location.protocol === "http:" || location.protocol === "https:";

async function api(path, opts = {}) {
  const r = await fetch(path, { credentials: "same-origin", ...opts,
    headers: { ...(opts.body ? { "content-type": "application/json" } : {}), ...(opts.headers || {}) } });
  let body = null; try { body = await r.json(); } catch { /* not json (e.g. static server without the worker) */ }
  return { status: r.status, ok: r.ok && body?.ok !== false, body: body || {} };
}
const linked = () => { const a = S.account(); return user && a && a.uid === user.id ? a : null; };
export const student = () => { const a = linked(); return a ? S.get(a.sid) : null; };
export const signedIn = () => !!user;
export function onRemoteUpdate(fn) { onRemote = fn; }

// Called once at boot. Returns "anon" | "ok" | "first" (signed in, but this device isn't linked yet: run firstLogin()).
export async function init() {
  S.onPersist(changed);
  addEventListener("pagehide", () => { if (dirty) push({ keepalive: true }); });
  addEventListener("visibilitychange", () => { if (document.visibilityState === "hidden" && dirty) push(); });
  if (!available()) return "anon";
  let r;
  try { r = await api("/api/me"); } catch { r = null; }
  if (!r) { // offline: keep using the linked copy and sync later
    const a = S.account(); if (!a) return "anon";
    user = { id: a.uid, email: a.email }; setLogUser(user.id); if (S.get(a.sid)) S.select(a.sid); dirty = true; return "ok";
  }
  user = r.body.user || null;
  if (!user) { if (S.account()) S.setAccount(null); setLogUser(null); return "anon"; }
  setLogUser(user.id);
  if (!linked()) return "first";
  await pull();
  return student() ? "ok" : "first";
}

// Bring this device up to date with the account: newer copy wins.
async function pull() {
  const a = linked(); if (!a) return;
  let r; try { r = await api("/api/progress"); } catch { dirty = true; return; }
  if (r.status === 401) { user = null; S.setAccount(null); setLogUser(null); return; }
  if (!r.ok) return;
  const local = S.get(a.sid), srv = r.body.data;
  if (srv && (!local || (r.body.updated || 0) > (local.updatedAt || 0))) {
    srv.updatedAt = r.body.updated;
    if (srv.id !== a.sid) { S.remove(a.sid); S.setAccount({ ...a, sid: srv.id }); }
    S.put(srv);
  } else if (local) {
    S.select(local.id);
    if (!srv || (local.updatedAt || 0) > (r.body.updated || 0)) { dirty = true; await push(); }
  }
}

function changed(st) {
  const a = linked(); if (!a || !st || st.id !== a.sid) return;
  dirty = true; clearTimeout(timer); timer = setTimeout(() => push(), DEBOUNCE);
}

export async function push({ keepalive = false, force = false } = {}) {
  const a = linked(), st = a && S.get(a.sid); if (!st) return false;
  clearTimeout(timer);
  const body = JSON.stringify({ data: st, updated: st.updatedAt || Date.now(), force });
  dirty = false;
  try {
    const r = await api("/api/progress", { method: "PUT", body, keepalive: keepalive && body.length < KEEPALIVE_MAX });
    if (r.ok) return true;
    if (r.status === 409) { await pull(); onRemote?.(); return true; } // another device saved something newer
    if (r.status === 401) { user = null; S.setAccount(null); setLogUser(null); onRemote?.(); return false; }
    dirty = true; return false;
  } catch { dirty = true; return false; }
}
export const hasUnsaved = () => dirty;

// ---- tutor homework (worker /api/assignments; docs/parent-mode.md "Tutor homework")
// The tutor's assignments live in their own D1 table, never in this progress row (last write wins: a tutor write
// would be overwritten by the next save from her device). The app copies them into the profile here. They STACK:
//  - every active (not withdrawn) assignment not received before (st.seenAssign) is appended to st.tutorSets as
//    {aid, at, title, note, due, lines: [{type, ...params, count, done: [session ids]}]}; the dashboard shows each
//    open one (some line not done `count` times) with one button per line
//  - a withdrawn assignment she hasn't finished is removed (finished ones stay; their sessions keep aid + line)
//  - paper packets stay in st.assigned exactly as before; tutor sets never touch it
export function applyAssignments(st, list) {
  if (!st || !Array.isArray(list)) return false;
  let changed = migrateAssigned(st);
  const gone = new Set(list.filter((a) => a.withdrawn).map((a) => a.id));
  const keep = st.tutorSets.filter((t) => !(gone.has(t.aid) && !setDone(t)));
  if (keep.length !== st.tutorSets.length) { st.tutorSets = keep; changed = true; }
  const seen = st.seenAssign || [];
  for (const a of [...list].reverse()) { // oldest first, so the dashboard keeps assignment order
    if (a.withdrawn || seen.includes(a.id) || st.tutorSets.some((t) => t.aid === a.id)) continue;
    const lines = linesOf(a.data).filter((l) => ACT[l.type]);
    if (!lines.length) continue;
    const d = a.data;
    st.tutorSets.push({ aid: a.id, at: a.created, title: d.title, note: d.note || "", due: d.due || null,
      lines: lines.map((l) => ({ ...l, count: l.count || 1, done: [] })) });
    seen.push(a.id); changed = true;
  }
  if (changed) st.seenAssign = seen.slice(-100);
  // keep every open set + the 20 newest finished ones
  const fin = st.tutorSets.filter(setDone);
  if (fin.length > 20) { const drop = new Set(fin.slice(0, fin.length - 20)); st.tutorSets = st.tutorSets.filter((t) => !drop.has(t)); changed = true; }
  return changed;
}
// One-time move of the old single in-app set (st.assigned / st.assignedNext of kind hw, from the tutor page or written
// into the profile by hand) into st.tutorSets. Paper packets stay in st.assigned. Idempotent; returns true if changed.
export function migrateAssigned(st) {
  if (!st) return false;
  let changed = false;
  if (!Array.isArray(st.tutorSets)) { st.tutorSets = []; changed = true; }
  for (const k of ["assigned", "assignedNext"]) {
    const a = st[k];
    if (!a || a.kind === "paper" || !Array.isArray(a.items) || !a.items.length) continue;
    const aid = a.aid || `local-${a.at || Date.now()}`;
    if (!st.tutorSets.some((t) => t.aid === aid)) {
      const ses = (st.sessions || []).filter((x) => a.aid && x.aid === a.aid).map((x) => x.id);
      const done = ses.length ? ses : a.doneAt ? ["legacy"] : [];
      st.tutorSets.push({ aid, at: a.at || Date.now(), title: a.title || "Homework", note: a.note || "", due: a.due || null,
        ...(a.aid ? {} : { local: true }), lines: [{ type: "hw", items: a.items, count: 1, done: done.slice(0, 1) }] });
    }
    delete st[k]; changed = true;
  }
  return changed;
}
let lastAsg = 0;
export async function syncAssignments({ minGap = 0 } = {}) {
  const a = linked(), st = a && S.get(a.sid);
  if (!st || S.current() !== st || Date.now() - lastAsg < minGap) return false;
  lastAsg = Date.now();
  let r; try { r = await api("/api/assignments"); } catch { return false; }
  if (!r.ok || S.current() !== st) return false;
  let changed = applyAssignments(st, r.body.assignments);
  // tutor-set step-skip/guessing rules (supporter view): newer than what this profile has -> apply
  if (r.body.settings && Number(r.body.settingsUpdated) > (st.settingsFrom || 0)) {
    st.settings = { ...st.settings, ...r.body.settings }; st.settingsFrom = Number(r.body.settingsUpdated); changed = true;
  }
  // tutor's "More of this later" flags (D1 more_of): the server list replaces the copy (js/moreof.js st.tutorMore)
  if (Array.isArray(r.body.more)) {
    const more = r.body.more.map((f) => ({ tpl: f.tpl || null, skill: f.skill, diff: f.diff, at: Number(f.at), by: "tutor" }));
    if (JSON.stringify(more) !== JSON.stringify(st.tutorMore || [])) { st.tutorMore = more; changed = true; }
  }
  if (!changed) return false;
  S.persist();
  return true;
}

// ---- sign-in
export async function startCode(email) {
  try { return await api("/api/auth/start", { method: "POST", body: JSON.stringify({ email }) }); }
  catch { return { ok: false, body: { error: "Can't reach the server. Check your connection." } }; }
}
export async function verify(email, code) {
  let r; try { r = await api("/api/auth/verify", { method: "POST", body: JSON.stringify({ email, code }) }); }
  catch { return { ok: false, body: { error: "Can't reach the server. Check your connection." } }; }
  if (r.ok) { user = r.body.user; setLogUser(user.id); }
  return r;
}

// After the first sign-in on this device. Returns one of
//   {kind:"done"}                               account copy loaded (or same student as this device: newest kept)
//   {kind:"choose", local, server}              both exist and differ: ask which to keep -> adopt("device"|"account")
//   {kind:"upload", local}                      account empty, device has a student: ask -> adopt("device") or adopt("new")
//   {kind:"name"}                               nothing anywhere: ask the name -> adopt("new", name)
export async function firstLogin() {
  const r = await api("/api/progress");
  if (!r.ok) throw new Error(r.body.error || "Couldn't load your account.");
  const srv = r.body.data, local = S.current();
  if (srv) srv.updatedAt = r.body.updated;
  if (srv && local && local.id === srv.id) {
    S.setAccount({ uid: user.id, email: user.email, sid: srv.id });
    if ((local.updatedAt || 0) >= srv.updatedAt) { S.select(local.id); dirty = true; await push(); } else S.put(srv);
    return { kind: "done" };
  }
  if (srv && local) return { kind: "choose", local, server: srv };
  if (srv) { S.put(srv); S.setAccount({ uid: user.id, email: user.email, sid: srv.id }); return { kind: "done" }; }
  if (local) return { kind: "upload", local };
  return { kind: "name" };
}
export async function adopt(choice, { server, name } = {}) {
  if (choice === "account") { S.put(server); S.setAccount({ uid: user.id, email: user.email, sid: server.id }); return true; }
  const st = choice === "device" ? S.current() : S.create(name);
  S.select(st.id); S.setAccount({ uid: user.id, email: user.email, sid: st.id });
  st.updatedAt = Date.now(); S.persist();
  return push({ force: true });
}

export async function signOut() {
  if (dirty) await push();
  const a = S.account();
  try { await api("/api/auth/logout", { method: "POST" }); } catch { /* cookie expires anyway */ }
  // The account's copy leaves this device (it is saved on the server); other local students stay.
  if (a?.sid && !dirty) S.remove(a.sid);
  S.setAccount(null); user = null; setLogUser(null); dirty = false; clearTimeout(timer);
}
