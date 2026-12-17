// "More of this later" (docs/parent-mode.md "Flagged for more practice", task 141210): a student or her tutor flags a
// question on a review page, and that problem TYPE (template + difficulty; bank items without a template: the skill)
// comes back in later Recommended sets, Mixed reviews and the tutor's `more` assignment line.
//   st.moreOf    = [{tpl|null, skill, diff, at, by: "student"}]  the student's own flags (progress blob, synced)
//   st.tutorMore = [{tpl|null, skill, diff, at, by: "tutor"}]    copy of the tutor's flags (D1 more_of, replaced on
//                  every assignment sync: the tutor can't write the progress blob, last write wins)
//   st.moreDone  = {key: at}  retired flags (3 Sure-right in a row): a flag counts only if it is newer than its
//                  retire time, so a tutor's D1 row stays but stops serving until the tutor flags it again
//   st.moreRun   = {key: n}   current Sure-right streak per flag key
import { SKILLS, DIFF_NAME, shortSkill } from "./taxonomy.js";

export const RETIRE_AFTER = 3; // Sure-right answers in a row on a flagged type that retire the flag
export const keyOf = (x) => `${x.tpl || "skill:" + x.skill}|${x.diff}`;
export const flagOf = (it, by, at = Date.now()) => ({ tpl: it.tpl || null, skill: it.skill, diff: it.diff, at, by });

// Every flag that currently serves, newest first, deduped by key (a student and a tutor flag on the same type = one).
export function active(st) {
  const done = st?.moreDone || {}, seen = new Set(), out = [];
  const all = [...(st?.moreOf || []), ...(st?.tutorMore || [])].filter((f) => f && SKILLS[f.skill] && ["E", "M", "H"].includes(f.diff))
    .sort((a, b) => b.at - a.at);
  for (const f of all) { const k = keyOf(f); if (seen.has(k) || (done[k] || 0) >= f.at) continue; seen.add(k); out.push(f); }
  return out;
}
// Who currently flags this item's type: [] | ["student"] | ["tutor"] | both.
export function flagsBy(st, it) {
  const k = keyOf(it), d = st?.moreDone?.[k] || 0;
  return [...new Set([...(st?.moreOf || []), ...(st?.tutorMore || [])].filter((f) => f && keyOf(f) === k && f.at > d).map((f) => f.by))];
}

// Student toggle (own flags only). Returns the new state.
export function toggleOwn(st, it, on) {
  const k = keyOf(it);
  st.moreOf = (st.moreOf || []).filter((f) => keyOf(f) !== k);
  if (on) { st.moreOf.unshift(flagOf(it, "student")); delete (st.moreRun ||= {})[k]; }
  return on;
}

// After a finished set: Sure + right on a flagged type extends its streak; any other answer (wrong, guessed, blank)
// resets it. At RETIRE_AFTER the flag retires: the student's own flag is removed, a tutor flag is marked done.
// rows = session snapshot rows ({item, a, ok}). Returns the retired keys.
export function afterSession(st, rows) {
  const on = new Map(active(st).map((f) => [keyOf(f), f])), retired = [];
  if (!on.size) return retired;
  st.moreRun ||= {};
  for (const r of rows) {
    const k = keyOf(r.item); if (!on.has(k) || retired.includes(k)) continue;
    const sureRight = r.ok && r.a?.conf === "sure" && !r.a?.paper;
    st.moreRun[k] = sureRight ? (st.moreRun[k] || 0) + 1 : 0;
    if (st.moreRun[k] >= RETIRE_AFTER) {
      retired.push(k); delete st.moreRun[k];
      st.moreOf = (st.moreOf || []).filter((f) => keyOf(f) !== k);
      (st.moreDone ||= {})[k] = Date.now();
    }
  }
  return retired;
}

// Short human name: "Equations: factor which · Hard". Template ids are <skill>.<name> (gap templates may differ).
export function nameOf(f) {
  const rest = f.tpl ? (f.tpl.startsWith(f.skill + ".") ? f.tpl.slice(f.skill.length + 1) : f.tpl).replace(/[._-]+/g, " ") : "any question of this skill";
  return `${shortSkill(f.skill)}: ${rest} · ${DIFF_NAME[f.diff] || f.diff}`;
}
