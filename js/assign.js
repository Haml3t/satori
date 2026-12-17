// Tutor assignments (docs/parent-mode.md "Tutor homework"): shared by the student app (app.js, account.js) and the
// tutor page (parent.js). An assignment = {title, note, due, lines: [{type, ...params, count}]}; each line is one of
// the activities a student can start herself, done `count` times. The worker (cleanAssignment) validates the same
// shapes. Old assignments ({kind: "hw", items}) read as one topic-set line done once.
import { SKILLS, shortSkill, DIFF_NAME } from "./taxonomy.js";

export const MAX_COUNT = 20, MAX_LINES = 12, MAX_N = 44;
// Activity types, in the order the tutor form offers them. `n` = questions per run (null = adaptive section).
export const ACT = {
  hw: { name: "Topic set", what: "the exact topics and difficulties you pick, fresh numbers each time, answers checked one by one" },
  custom: { name: "Build-your-own set", what: "topics + Easy/Medium/Hard or Auto (matched to her level) + length, answers checked one by one" },
  skill: { name: "Skill practice", what: "one topic, difficulty matched to her level, answers checked one by one" },
  focus: { name: "Recommended set", what: "10 questions: her 3 weakest skills + review, difficulty matched to her level, answers checked one by one" },
  wide: { name: "Mixed review", what: "15 questions from every area, answers checked one by one" },
  diagnostic: { name: "Diagnostic", what: "2 adaptive modules, 22 questions, 35 min each, graded at the end, score estimate" },
  full: { name: "Full math section", what: "Bluebook format: 2 adaptive modules, timed, graded at the end, score estimate" },
  more: { name: "More of flagged problems", what: "only the problem types flagged \"More of this later\" (by you or her), new numbers each time, answers checked one by one" },
};
export const TYPES = Object.keys(ACT);

// Normalize any stored assignment data into lines (old single-set rows included).
export function linesOf(d) {
  if (Array.isArray(d?.lines)) return d.lines;
  if (Array.isArray(d?.items)) return [{ type: "hw", items: d.items, count: 1 }];
  return [];
}
export const questionsIn = (l) => l.type === "hw" ? l.items.length : l.type === "custom" || l.type === "skill" || l.type === "more" ? l.n : l.type === "focus" ? 10 : l.type === "wide" ? 15 : 44;

// Button / list label: "Recommended set", "Skill practice: Circles", "Build-your-own set: Percentages + Circles".
export function lineName(l) {
  if (l.type === "skill") return `Skill practice: ${shortSkill(l.skill)}`;
  if (l.type === "custom") return `${ACT.custom.name}: ${l.skills.map(shortSkill).join(" + ")}`;
  return ACT[l.type]?.name || l.type;
}
// One-line detail: what the run contains.
export function lineDetail(l, you = false) {
  if (l.type === "hw") {
    const by = {}; for (const x of l.items) by[x.diff] = (by[x.diff] || 0) + 1;
    return `${l.items.length} questions · ${["E", "M", "H"].filter((d) => by[d]).map((d) => `${DIFF_NAME[d]} ${by[d]}`).join(", ")}`;
  }
  if (l.type === "custom") return `${l.n} questions · ${l.auto ? "Auto difficulty" : l.diffs.map((d) => DIFF_NAME[d]).join(" + ")}`;
  if (l.type === "skill") return `${l.n} questions · ${SKILLS[l.skill]?.name || l.skill} · Auto difficulty`;
  if (l.type === "focus") return `10 questions picked for ${you ? "your" : "her"} level`;
  if (l.type === "wide") return "15 questions from every area";
  if (l.type === "more") return `${l.n} questions from the problem types flagged for more practice`;
  return "2 adaptive modules · 44 questions · timed";
}

// Student-side copy of an assignment (st.tutorSets[]): {aid, at, title, note, due, lines: [{...line, done: [sid]}]}
export const lineDone = (l) => (l.done || []).length >= l.count;
export const setDone = (t) => t.lines.every(lineDone);
