// Student model: plain deterministic code, no AI.
//
// 1. Skill ability (Elo, Pelanek 2016): each skill has a rating theta; each item a difficulty b.
//    P(correct) = 1 / (1 + e^-(theta - b)). After an answer: theta += K * (result - P).
//    K shrinks as the student answers more items in that skill (uncertainty falls).
// 2. Step tracker: per skill, rolling window of the last N attempts with steps shown/required
//    and whether the answer was right. "Skip unlocked" when accuracy over the window >= bar.
// 3. Guess tracker: per skill, guesses made and guesses right vs chance (1/choices).
import { SKILLS, DOMAINS, DIFF_RATING } from "./taxonomy.js";
import { boost as bluebookBoost } from "./bluebook.js";

export const DEFAULTS = {
  skipBar: 0.9,          // accuracy needed to unlock skipping steps (tutor sets 0.90-0.98)
  skipWindow: 20,        // attempts in the rolling window
  skipMinAttempts: 10,   // no unlock before this many attempts in the skill
  guessBar: 0.6,         // guess accuracy needed before guessing is "allowed" in a skill
  guessMin: 8,           // guesses needed before we judge
};

const sigmoid = (x) => 1 / (1 + Math.exp(-x));

export function newStudent(name) {
  return {
    v: 1, id: cryptoId(), name, created: Date.now(),
    settings: { ...DEFAULTS },
    skills: {},          // skill -> {theta, n, hist:[{t,ok,shown,req,guess}], guesses, guessRight}
    attempts: [],        // full log, one row per answered item
    sessions: [],        // tests/sets taken: {id,kind,start,end,score,items:[attemptIdx]}
  };
}

export function skillState(st, k) {
  return (st.skills[k] ??= { theta: 0, n: 0, hist: [], guesses: 0, guessRight: 0 });
}

export const itemRating = (item) => item.rating ?? DIFF_RATING[item.diff] ?? 0;
export const pCorrect = (st, item) => sigmoid(skillState(st, item.skill).theta - itemRating(item));

// Confidence the student marks on each answer. "sure" is the default (no mark).
//   sure     + wrong = CONFIDENT ERROR: the thing the score punishes hardest (tutor's rule).
//   educated + wrong = mild; weak + wrong = mildest. Guesses are fixed by targeted practice.
export const CONF = ["sure", "educated", "weak"];
// Points per answer for the student-facing score/streak. Confident errors cost the most.
export const POINTS = {
  sure:     { right: 3,  wrong: -6 },
  educated: { right: 2,  wrong: -1 },
  weak:     { right: 1,  wrong: 0 },
};
// How much a right answer counts as evidence of skill (a lucky weak guess proves little).
const CREDIT = { sure: 1, educated: 0.8, weak: 0.5 };

// Record one answered item. a = {item, ok, conf, steps:{shown,required}, ms, session, mistake}
export function record(st, a) {
  const conf = CONF.includes(a.conf) ? a.conf : a.guess ? "weak" : "sure";
  const s = skillState(st, a.item.skill);
  s.conf ??= { sure: [0, 0], educated: [0, 0], weak: [0, 0] }; // [answered, right]
  const p = sigmoid(s.theta - itemRating(a.item));
  const K = Math.max(0.15, 0.8 / (1 + s.n * 0.08));
  s.theta += K * ((a.ok ? CREDIT[conf] : 0) - p);
  s.n += 1;
  s.conf[conf][0] += 1; if (a.ok) s.conf[conf][1] += 1;
  if (conf !== "sure") { s.guesses += 1; if (a.ok) s.guessRight += 1; }
  const shown = a.steps?.shown ?? null, req = a.steps?.required ?? null;
  const confErr = conf === "sure" && !a.ok;
  s.hist.push({ t: Date.now(), ok: !!a.ok, shown, req, conf, confErr });
  if (s.hist.length > 200) s.hist.shift();
  st.attempts.push({
    t: Date.now(), id: a.item.id, skill: a.item.skill, diff: a.item.diff, ok: !!a.ok,
    conf, confErr, pts: POINTS[conf][a.ok ? "right" : "wrong"], shown, req,
    ms: a.ms ?? null, session: a.session ?? null, pBefore: +p.toFixed(3), mistake: a.mistake ?? null,
  });
}

// Confident-error tracking: the headline number students compete to push down.
// rate = confident errors / answers marked "sure", over the last `n` attempts (all skills or one).
// right/total = plain score over the same window: (right + errors) / total = the score with no confident errors.
export const RECENT = 150; // dashboard window (David, 2026-12-13: was 50)
export function confidentErrors(st, { skill = null, n = RECENT } = {}) {
  const rows = st.attempts.filter((r) => !skill || r.skill === skill).slice(-n);
  const sure = rows.filter((r) => r.conf === "sure");
  const errs = sure.filter((r) => !r.ok);
  // streak = answers marked sure in a row with no confident error (most recent first)
  let streak = 0;
  for (let i = st.attempts.length - 1; i >= 0; i--) {
    const r = st.attempts[i];
    if (r.conf !== "sure") continue;
    if (!r.ok) break;
    streak++;
  }
  return { n: sure.length, errors: errs.length, rate: sure.length ? errs.length / sure.length : null, streak,
           total: rows.length, right: rows.filter((r) => r.ok).length,
           points: rows.reduce((x, r) => x + (r.pts ?? 0), 0) };
}

// Plain right/wrong over the last `n` answers in one skill (guesses and confidence ignored).
export function recentAccuracy(st, k, n = RECENT) {
  const rows = st.attempts.filter((a) => a.skill === k).slice(-n);
  return { n: rows.length, right: rows.filter((a) => a.ok).length };
}

// Calibration: are "educated" guesses actually better than "weak" ones, and both better than chance?
export function calibration(st, k = null) {
  const tot = { sure: [0, 0], educated: [0, 0], weak: [0, 0] };
  for (const key of k ? [k] : Object.keys(st.skills)) {
    const c = st.skills[key]?.conf; if (!c) continue;
    for (const lv of CONF) { tot[lv][0] += c[lv][0]; tot[lv][1] += c[lv][1]; }
  }
  return Object.fromEntries(CONF.map((lv) => [lv, { n: tot[lv][0], acc: tot[lv][0] ? tot[lv][1] / tot[lv][0] : null }]));
}

// Mastery on a 0-100 scale = predicted accuracy on a Medium item.
export const mastery = (st, k) => Math.round(100 * sigmoid(skillState(st, k).theta - DIFF_RATING.M));

export function stepStats(st, k) {
  const s = skillState(st, k);
  const w = s.hist.filter((h) => h.req).slice(-st.settings.skipWindow);
  const acc = w.length ? w.filter((h) => h.ok).length / w.length : null;
  const shownRate = w.length ? w.reduce((x, h) => x + Math.min(1, h.shown / h.req), 0) / w.length : null;
  // accuracy split: problems where they skipped steps vs showed all steps
  const skipped = w.filter((h) => h.shown < h.req), full = w.filter((h) => h.shown >= h.req);
  const rate = (arr) => (arr.length ? arr.filter((h) => h.ok).length / arr.length : null);
  const unlocked = w.length >= st.settings.skipMinAttempts && acc >= st.settings.skipBar;
  return { n: w.length, acc, shownRate, accSkipped: rate(skipped), accFull: rate(full), nSkipped: skipped.length, unlocked };
}

export function guessStats(st, k, choices = 4) {
  const s = skillState(st, k);
  const rate = s.guesses ? s.guessRight / s.guesses : null;
  const chance = 1 / choices;
  let verdict = "not enough guesses yet";
  if (s.guesses >= st.settings.guessMin) {
    verdict = rate >= st.settings.guessBar ? "allowed" : rate <= chance + 0.1 ? "near chance: work it or skip" : "use sparingly";
  }
  return { n: s.guesses, right: s.guessRight, rate, chance, verdict, allowed: verdict === "allowed" };
}

// Weakness score drives focus sets: low mastery, weighted by how much the domain counts on the test,
// boosted for skills with little data (we need to measure them) and for shaky step accuracy.
export function priorities(st) {
  const attemptsSince = attemptsSinceFor(st);
  return Object.keys(SKILLS).map((k) => {
    const s = skillState(st, k), m = mastery(st, k) / 100;
    const ss = stepStats(st, k);
    const uncertainty = 1 / Math.sqrt(1 + s.n);
    const stepPenalty = ss.acc != null && ss.accSkipped != null && ss.accSkipped < ss.acc ? 0.1 : 0;
    const w = DOMAINS[SKILLS[k].domain].weight / 4 * 4; // domain weight
    // guessed answers (right or wrong) mark a skill as not-yet-known: feed targeted practice
    const recent = s.hist.slice(-20);
    const guessShare = recent.length ? recent.filter((h) => h.conf && h.conf !== "sure").length / recent.length : 0;
    const confErrShare = recent.length ? recent.filter((h) => h.confErr).length / recent.length : 0;
    // tutor focus (st.focus = skill ids from missed items): boost that fades as the skill gets practised
    const focus = st.focus?.includes(k) ? 0.6 / (1 + s.n / 15) : 0;
    // official Bluebook results (js/bluebook.js): weak domain bar / missed questions, fading with practice since then
    const bluebook = st.bluebook?.length ? bluebookBoost(st, k, attemptsSince) : 0;
    const score = (1 - m) * (0.5 + w) + 0.35 * uncertainty + stepPenalty + 0.25 * guessShare + 0.4 * confErrShare + focus + bluebook;
    return { skill: k, score, mastery: Math.round(m * 100), n: s.n, guessShare, confErrShare, bluebook };
  }).sort((a, b) => b.score - a.score);
}

function attemptsSinceFor(st) {
  return (k, t) => st.attempts.reduce((n, a) => n + (a.skill === k && a.t >= t ? 1 : 0), 0);
}

// Mean SATori mastery (0-100) per math domain over measured skills (null when nothing measured yet).
export function domainMastery(st) {
  const out = {};
  for (const d of Object.keys(DOMAINS)) {
    const ks = Object.keys(SKILLS).filter((k) => SKILLS[k].domain === d && skillState(st, k).n > 0);
    out[d] = ks.length ? Math.round(ks.reduce((x, k) => x + mastery(st, k), 0) / ks.length) : null;
  }
  return out;
}

// Rough digital-SAT math scale score (200-800) from estimated abilities.
// Not College Board's IRT tables; an estimate that predicts expected raw score on a
// representative 44-item test and maps it linearly. Calibrate against Bluebook results.
export function estimateScore(st) {
  const blueprint = { H: 15, P: 15, Q: 7, S: 7 };
  let exp = 0;
  for (const [d, n] of Object.entries(blueprint)) {
    const ks = Object.keys(SKILLS).filter((k) => SKILLS[k].domain === d);
    for (const diff of ["E", "M", "H"]) {
      for (const k of ks) exp += (n / ks.length / 3) * sigmoid(skillState(st, k).theta - DIFF_RATING[diff]);
    }
  }
  const measured = Object.keys(SKILLS).filter((k) => skillState(st, k).n >= 2).length;
  return { score: Math.round((200 + (exp / 44) * 600) / 10) * 10, expRaw: +exp.toFixed(1), measured };
}

// "What if" estimate: replay the attempt log through the same Elo update twice, once as answered and once with every
// confident error in the last `n` answers counted as right (Sure, full credit), and add the difference to the real
// estimate. Item ratings come from the labelled difficulty (attempt rows don't keep item.rating), which mostly cancels
// out in the difference. Returns {score, gain, flipped}.
export function estimateIfNoConfErr(st, n = RECENT) {
  const from = Math.max(0, st.attempts.length - n);
  const replay = (flip) => {
    const th = {}, cnt = {};
    st.attempts.forEach((a, i) => {
      const k = a.skill; th[k] ??= 0; cnt[k] ??= 0;
      const ok = a.ok || (flip && i >= from && a.confErr), conf = CONF.includes(a.conf) ? a.conf : "sure";
      const p = sigmoid(th[k] - (DIFF_RATING[a.diff] ?? 0)), K = Math.max(0.15, 0.8 / (1 + cnt[k] * 0.08));
      th[k] += K * ((ok ? CREDIT[conf] : 0) - p); cnt[k] += 1;
    });
    return estimateScore({ skills: Object.fromEntries(Object.keys(th).map((k) => [k, { theta: th[k], n: cnt[k] }])) }).expRaw;
  };
  const flipped = st.attempts.slice(from).filter((a) => a.confErr).length;
  const base = estimateScore(st);
  if (!flipped) return { score: base.score, gain: 0, flipped };
  const raw = Math.min(44, base.expRaw + replay(true) - replay(false));
  const score = Math.round((200 + (raw / 44) * 600) / 10) * 10;
  return { score, gain: score - base.score, flipped };
}

// ---------- test-only score vs combined score (David, Dec 17 2026) ----------
// Practice sets target the student's weakest skills, so the combined Elo estimate (all answers) runs below what she
// would score on a test. testScore() uses ONLY diagnostics and full tests: their scale estimate (raw score on the
// adaptive route, rough, not College Board tables). Returns null before the first test.
export const TEST_KINDS = ["diagnostic", "full"];
export const testSessions = (st) => (st.sessions || []).filter((x) => TEST_KINDS.includes(x.kind) && x.scale && x.total);
export function testScore(st) {
  const ts = testSessions(st); if (!ts.length) return null;
  const last = ts.at(-1), recent = ts.slice(-3), avg = Math.round(recent.reduce((a, x) => a + x.scale, 0) / recent.length / 10) * 10;
  const right = ts.reduce((a, x) => a + x.right, 0), total = ts.reduce((a, x) => a + x.total, 0);
  return { score: last.scale, kind: last.kind, at: last.start || last.end, right: last.right, total: last.total, n: ts.length, avg, avgN: recent.length, allRight: right, allTotal: total };
}

// Score history for the graphs: one combined point per day the student answered anything (Elo replay of every answer
// up to the end of that day, same formula as estimateScore; the last point is the live estimate), one test point per
// diagnostic/full test. Times are ms.
export function scoreHistory(st) {
  const th = {}, cnt = {}, combined = [], att = st.attempts || [];
  const dayKey = (t) => { const d = new Date(t); return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`; };
  att.forEach((a, i) => {
    const k = a.skill; th[k] ??= 0; cnt[k] ??= 0;
    const conf = CONF.includes(a.conf) ? a.conf : "sure";
    const p = sigmoid(th[k] - (DIFF_RATING[a.diff] ?? 0)), K = Math.max(0.15, 0.8 / (1 + cnt[k] * 0.08));
    th[k] += K * ((a.ok ? CREDIT[conf] : 0) - p); cnt[k] += 1;
    const nx = att[i + 1];
    if (!nx || dayKey(nx.t) !== dayKey(a.t)) {
      const e = estimateScore({ skills: Object.fromEntries(Object.keys(th).map((s) => [s, { theta: th[s], n: cnt[s] }])) });
      combined.push({ t: a.t, score: e.score });
    }
  });
  if (combined.length) combined.at(-1).score = estimateScore(st).score; // match the card exactly
  const tests = testSessions(st).map((x) => ({ t: x.start || x.end, score: x.scale, kind: x.kind, right: x.right, total: x.total }));
  return { combined, tests };
}

function cryptoId() {
  return (globalThis.crypto?.randomUUID?.() ?? String(Math.random()).slice(2)).slice(0, 8);
}
