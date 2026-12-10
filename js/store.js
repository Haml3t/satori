// Local storage of student profiles (in the browser). When the student signs in (js/account.js),
// the account's one student is cached here too and synced to the server after each persist().
import { newStudent } from "./model.js";

// #demo-paper: a throwaway demo profile in its own storage key, never synced to an account
export const DEMO = location.hash === "#demo-paper";
const KEY = DEMO ? "satori.demo" : "satori.v1";
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || { students: {}, current: null }; } catch { return { students: {}, current: null }; } };
let db = load();
const save = () => localStorage.setItem(KEY, JSON.stringify(db));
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

// Inks are large: keep them in a separate key per attempt so the main record stays small (never uploaded).
export function saveInk(key, data) { try { localStorage.setItem(`satori.ink.${key}`, JSON.stringify(data)); } catch { /* quota: drop ink */ } }
export function loadInk(key) { try { return JSON.parse(localStorage.getItem(`satori.ink.${key}`)); } catch { return null; } }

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
