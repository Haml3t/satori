// Local storage of student profiles (in the browser). When the student signs in (js/account.js),
// the account's one student is cached here too and synced to the server after each persist().
import { newStudent } from "./model.js";
import { encode, decode } from "./inkcodec.js";

// #demo-paper: a throwaway demo profile in its own storage key, never synced to an account
export const DEMO = location.hash === "#demo-paper";
const KEY = DEMO ? "satori.demo" : "satori.v1";
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || { students: {}, current: null }; } catch { return { students: {}, current: null }; } };
let db = load();
let hook = null;

export const students = () => Object.values(db.students);
export const current = () => db.students[db.current] || null;
export const get = (id) => db.students[id] || null;
export function select(id) { db.current = id; save(); }
export function create(name) { const s = newStudent(name); s.updatedAt = Date.now(); db.students[s.id] = s; db.current = s.id; save(); return s; }
// Every change to the current student goes through persist(): stamp it (last write wins) and tell the sync layer.
export function persist() { const st = current(); if (st) st.updatedAt = Date.now(); save(); hook?.(st); }
export function onPersist(fn) { hook = fn; }
export function remove(id) { delete db.students[id]; if (db.current === id) db.current = null; save(); }
// Store a student record as-is (e.g. the copy from the server) and make it current. Doesn't fire the sync hook.
export function put(st) { db.students[st.id] = st; db.current = st.id; save(); }
// Link between this device and a signed-in account: {uid, email, sid (student id)} or null.
export const account = () => db.account || null;
export function setAccount(a) { if (a) db.account = a; else delete db.account; save(); }

// Inks are large: keep them in a separate key per question ("satori.ink.<session id>:<question index>") so the main
// record stays small. Stored encoded ({v:1, s: inkcodec}); older raw [[x,y,p],...] copies still load.
// Copies already uploaded to R2 (ink.js marks them in satori.inkup) are dropped first when storage runs out,
// since the review page can fetch them back; the progress record always wins over ink.
const INK = "satori.ink.", UP = "satori.inkup";
const uploaded = () => { try { return JSON.parse(localStorage.getItem(UP)) || []; } catch { return []; } };
function evictUploaded() {
  const u = uploaded(); let freed = 0;
  for (const k of u) if (localStorage.getItem(INK + k) != null) { localStorage.removeItem(INK + k); freed++; }
  localStorage.removeItem(UP);
  return freed > 0;
}
// setItem with one retry after freeing uploaded ink. Returns false if it still didn't fit.
function trySet(k, v) {
  try { localStorage.setItem(k, v); return true; } catch { /* quota */ }
  if (!evictUploaded()) return false;
  try { localStorage.setItem(k, v); return true; } catch { return false; }
}
// Last resort before giving up on the progress record: drop in-progress draft ink (the open set still holds it in memory).
function save() {
  const v = JSON.stringify(db);
  if (trySet(KEY, v)) return;
  dropInkDrafts("");
  localStorage.setItem(KEY, v); // last try throws as before
}
export function markUploaded(key) {
  const u = uploaded(); if (u.includes(key)) return;
  u.push(key); try { localStorage.setItem(UP, JSON.stringify(u)); } catch { /* list lost = nothing evictable, harmless */ }
}
// Returns false when the ink didn't fit even after eviction (ink.js still uploads it from memory).
export function saveInk(key, strokes) {
  const u = uploaded(); if (u.includes(key)) { try { localStorage.setItem(UP, JSON.stringify(u.filter((k) => k !== key))); } catch { /* ignore */ } }
  return trySet(INK + key, JSON.stringify({ v: 1, s: encode(strokes) }));
}
export function loadInk(key) {
  try {
    const d = JSON.parse(localStorage.getItem(INK + key));
    return Array.isArray(d) ? d : d?.v === 1 ? decode(d.s) : null;
  } catch { return null; }
}
// Ink of a set that's still in progress (homework / tutor-assigned runs that resume from a draft): one key per
// question, "satori.ink.draft.<run id>.<module>.<question index>", written when the strokes change, on every move and
// on pagehide, so a reload or killed tab mid-set keeps the handwriting. Removed when the set is finished.
const DRAFT = INK + "draft.";
export function saveInkDraft(run, mod, k, strokes) {
  const key = `${DRAFT}${run}.${mod}.${k}`;
  if (!strokes?.length) { localStorage.removeItem(key); return true; }
  return trySet(key, JSON.stringify({ v: 1, s: encode(strokes) }));
}
export function loadInkDraft(run, mod, k) {
  try { const d = JSON.parse(localStorage.getItem(`${DRAFT}${run}.${mod}.${k}`)); return d?.v === 1 ? decode(d.s) : null; } catch { return null; }
}
export function dropInkDrafts(run) {
  const pre = DRAFT + (run ? run + "." : "");
  for (const k of Object.keys(localStorage)) if (k.startsWith(pre)) localStorage.removeItem(k);
}
// Once per boot: rewrite raw-float copies from before the compact format (frees most of the space they use).
export function compactInk() {
  for (const k of Object.keys(localStorage)) {
    if (!k.startsWith(INK)) continue;
    const raw = localStorage.getItem(k);
    if (!raw || raw[0] !== "[") continue;
    try { localStorage.setItem(k, JSON.stringify({ v: 1, s: encode(JSON.parse(raw)) })); } catch { /* leave it */ }
  }
}

export function exportJSON(st) {
  const blob = new Blob([JSON.stringify(st, null, 1)], { type: "application/json" });
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: `satori-${st.name}-${new Date().toISOString().slice(0, 10)}.json` });
  a.click();
}
export async function importJSON(file) {
  const st = JSON.parse(await file.text());
  if (!st.id || !st.attempts) throw new Error("not a SATori student file");
  db.students[st.id] = st; db.current = st.id; save(); return st;
}
