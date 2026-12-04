// Local storage of student profiles (in the browser; nothing leaves the device unless exported).
import { newStudent } from "./model.js";

const KEY = "satori.v1";
const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || { students: {}, current: null }; } catch { return { students: {}, current: null }; } };
let db = load();
const save = () => localStorage.setItem(KEY, JSON.stringify(db));

export const students = () => Object.values(db.students);
export const current = () => db.students[db.current] || null;
export function select(id) { db.current = id; save(); }
export function create(name) { const s = newStudent(name); db.students[s.id] = s; db.current = s.id; save(); return s; }
export function persist() { save(); }
export function remove(id) { delete db.students[id]; if (db.current === id) db.current = null; save(); }

// Inks are large: keep them in a separate key per attempt so the main record stays small.
export function saveInk(key, data) { try { localStorage.setItem(`satori.ink.${key}`, JSON.stringify(data)); } catch { /* quota: drop ink */ } }
export function loadInk(key) { try { return JSON.parse(localStorage.getItem(`satori.ink.${key}`)); } catch { return null; } }

export function exportJSON(st) {
  const blob = new Blob([JSON.stringify(st, null, 1)], { type: "application/json" });
  const a = Object.assign(document.createElement("a"), { href: URL.createObjectURL(blob), download: `satori-${st.name}-${new Date().toISOString().slice(0, 10)}.json` });
  a.click();
}
export async function importJSON(file) {
  const st = JSON.parse(await file.text());
  if (!st.id || !st.attempts) throw new Error("not a satori student file");
  db.students[st.id] = st; db.current = st.id; save(); return st;
}
