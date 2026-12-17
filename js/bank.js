// Question supply: generators first (public, unlimited), fixed bank items (OpenSAT public) as extras.
import { loadAll, generate, templates, make } from "./gens/index.js";
import { itemContext } from "./gens/ctx.js";
import { OFFICIAL_CTX_SHARE } from "./gens/weights.js";
import { SKILLS, DIFFS } from "./taxonomy.js";
import { rng } from "./rng.js";

let fixed = [];
export async function initBank() {
  await loadAll(new URL("./gens/", import.meta.url).href);
  const get = async (f) => { try { return await (await fetch(new URL(`../bank/${f}`, import.meta.url))).json(); } catch { return null; } };
  const [raw, qa] = await Promise.all([get("opensat.json"), get("opensat-qa.json")]);
  fixed = applyQA(raw || [], qa || {});
  // Only QA-verified (qa:'ok') fixed items go into tests; unreviewed ones are practice-only extras.
  return { templates: templates().length, fixed: fixed.length, verified: fixed.filter((q) => q.qa === "ok").length };
}

// bank/opensat-qa.json (tools/qa_opensat.py): drop wrong/broken/figure-less/trivial items, apply key/skill/diff fixes.
const QA_DROP = new Set(["wrong-key", "broken", "needs-figure", "too-easy"]);
function applyQA(items, qa) {
  const out = [];
  for (const q of items) {
    const r = qa[q.id];
    if (!r) { out.push(q); continue; }
    const fix = r.qa === "wrong-key" && Number.isInteger(r.fixedAnswer);
    if (QA_DROP.has(r.qa) && !fix) continue;
    out.push({ ...q, ...(fix ? { answer: r.fixedAnswer } : {}), ...(r.skill ? { skill: r.skill } : {}), ...(r.diff ? { diff: r.diff } : {}),
      qa: r.qa === "ok" || fix ? "ok" : q.qa });
  }
  return out;
}

export const hasGen = (skill) => templates(skill).length > 0;
export const coveredSkills = () => Object.keys(SKILLS).filter(hasGen);

// One item for a skill+difficulty. Prefers generators; falls back to fixed bank (any QA state for practice).
export function pick(skill, diff, seed, { exclude = new Set(), allowFixed = true, fmt = null, verifiedOnly = false, accept = null } = {}) {
  if (hasGen(skill)) {
    for (let i = 0; i < 20; i++) {
      const it = generate(skill, diff, `${seed}:${i}`, fmt, exclude, accept);
      if (it && !exclude.has(it.stem)) { exclude.add(it.tpl); return it; }
    }
  }
  if (!allowFixed) return null;
  const r = rng(`fixed:${seed}`);
  // prefer QA-verified items; tests (verifiedOnly) never see unverified ones
  const ok = fixed.filter((q) => q.qa === "ok"), src = verifiedOnly ? ok : ok.some((q) => q.skill === skill) ? ok : fixed;
  const pool = src.filter((q) => q.skill === skill && q.diff === diff && !exclude.has(q.stem));
  const any = pool.length ? pool : src.filter((q) => q.skill === skill && !exclude.has(q.stem));
  return any.length ? { ...r.pick(any) } : null;
}

// Digital SAT math module blueprint (22 questions, ~35/35/15/15 by domain), scaled to covered skills.
export function blueprint(n = 22) {
  return { H: Math.round(n * 0.35), P: Math.round(n * 0.35), Q: Math.round(n * 0.15), S: n - 3 * Math.round(n * 0.35) + Math.round(n * 0.35) - Math.round(n * 0.15) };
}

// Context quota support: how often a template produces a word problem, sampled once per template+difficulty
// with the shared detector (js/gens/ctx.js) that also measures the official sample.
const ctxCap = new Map();
function ctxRate(t, diff) {
  const k = `${t.id}|${diff}`;
  if (ctxCap.has(k)) return ctxCap.get(k);
  let n = 0, c = 0;
  for (let s = 0; s < 4; s++) { try { const it = make(t, t.diffs.includes(diff) ? diff : t.diffs[0], `cap:${s}`); n++; if (itemContext(it)) c++; } catch { /* template can't make this diff */ } }
  const v = n ? c / n : 0; ctxCap.set(k, v); return v;
}
// Can this skill yield a word problem at that difficulty (and format)? >=50% of its qualifying templates count.
const ctxFits = (skill, diff, fmt) => templates(skill).some((t) => t.diffs.includes(diff) && (!fmt || t.fmt === fmt) && ctxRate(t, diff) >= 0.5);

// Build a module: domain blueprint, difficulty mix, ~25% SPR and ~36% context where templates allow.
// mix = share of E/M/H, e.g. routing module {E:.33,M:.34,H:.33}; harder module 2 {E:.15,M:.4,H:.45}
// more = flagged types (js/moreof.js active list; Mixed review only): moreSlots(n) slots go to them, the blueprint
// fills the rest.
export function buildModule(seed, { n = 22, mix = { E: 0.33, M: 0.34, H: 0.33 }, skills = null, publicOnly = false, more = [] } = {}) {
  const r = rng(`mod:${seed}`);
  const extra = more.length ? moreItems(seed, more, moreSlots(n, more)) : [];
  n -= extra.length;
  const bp = { H: 8, P: 8, Q: 3, S: 3 };
  // Scale the 8/8/3/3 blueprint to n with largest remainders so the counts add up to exactly n
  // (plain rounding gave 5+5+2+2 = 14 for Mixed review's 15).
  if (n !== 22) {
    const raw = Object.fromEntries(Object.entries(bp).map(([d, c]) => [d, (c * n) / 22]));
    for (const d in bp) bp[d] = Math.floor(raw[d]);
    let left = n - Object.values(bp).reduce((a, b) => a + b, 0);
    for (const d of Object.keys(bp).sort((a, b) => (raw[b] - bp[b]) - (raw[a] - bp[a]) || bp[b] - bp[a])) { if (left-- <= 0) break; bp[d]++; }
  }
  const items = [], seen = new Set(extra.map((it) => it.stem));
  const diffs = [];
  for (const d of DIFFS) for (let i = 0; i < Math.round(mix[d] * n); i++) diffs.push(d);
  while (diffs.length < n) diffs.push("M");
  const order = r.shuffle(diffs).slice(0, n);
  // Format quota: CB Assessment Framework Table 19 = SPR ~25% (8-12 of 44), so 5 or 6 of 22 per module.
  // Greedy: each slot asks for SPR with p = quota left / slots left; a skill that has no template in the wanted
  // format at that difficulty takes the other one, and the quota absorbs it.
  let sprLeft = Math.floor(n * 0.25) + (r.next() < 0.5 ? 1 : 0), slotsLeft = n;
  // Context quota: our generators already make word problems ~28% of the time, official is ~36%, so each slot
  // is *steered* to a context-producing template/skill with the constant probability that closes the gap:
  // p = (target - natural) / (1 - natural). "Natural" is the context rate of unsteered slots in this module,
  // self-calibrating so the quota keeps holding when templates change. Steering only moves to another skill
  // when the slot's own skill cannot make a word problem at that difficulty.
  let ctxNat = 0, ctxNatSlots = 0;
  let k = 0;
  for (const [dom, cnt] of Object.entries(bp)) {
    let pool = Object.keys(SKILLS).filter((s) => SKILLS[s].domain === dom && (!skills || skills.includes(s)));
    if (!pool.length) continue;
    const gen = pool.filter(hasGen);
    for (let i = 0; i < cnt; i++) {
      const slot = k++ % n;
      let skill = (gen.length && r.next() < 0.85 ? r.pick(gen) : r.pick(pool));
      const opt = { exclude: seen, allowFixed: !publicOnly, verifiedOnly: true };
      // wanted format first; skills without a template in that format (e.g. Q.stat has no SPR) fall back to any
      const want = sprLeft > 0 && r.next() < sprLeft / slotsLeft ? "spr" : "mcq", alt = want === "spr" ? "mcq" : "spr";
      const fits = (f) => templates(skill).some((t) => t.fmt === f && t.diffs.includes(order[slot]) && !seen.has(t.id));
      const fmt = fits(want) ? want : fits(alt) ? alt : null;
      const qNat = (ctxNat + 0.28 * 6) / (ctxNatSlots + 6);
      const pForce = Math.max(0, Math.min(1, (OFFICIAL_CTX_SHARE - qNat) / (1 - qNat)));
      // ...and the mirror case: if the template pool ever gets more contextual than official, steer the other way.
      const pPlain = qNat > OFFICIAL_CTX_SHARE ? Math.min(1, (qNat - OFFICIAL_CTX_SHARE) / qNat) : 0;
      const wantCtx = r.next() < pForce;
      const wantPlain = !wantCtx && pPlain > 0 && r.next() < pPlain;
      if (wantCtx && !ctxFits(skill, order[slot], fmt)) {
        const altSkills = pool.filter((s) => s !== skill && hasGen(s) && ctxFits(s, order[slot], fmt));
        if (altSkills.length) skill = r.pick(altSkills);
      }
      const accept = wantCtx ? itemContext : wantPlain ? (it) => !itemContext(it) : null;
      const it = (fmt ? pick(skill, order[slot], `${seed}:${dom}:${i}`, { ...opt, fmt, accept }) : null) || pick(skill, order[slot], `${seed}:${dom}:${i}`, { ...opt, accept });
      slotsLeft--;
      if (it) {
        seen.add(it.stem); items.push(it);
        if (it.fmt === "spr") sprLeft--;
        const isCtx = itemContext(it);
        if (!accept) { ctxNatSlots++; if (isCtx) ctxNat++; }
      }
    }
  }
  // SAT orders by difficulty within a module (roughly easy -> hard)
  const rank = { E: 0, M: 1, H: 2 };
  items.push(...extra);
  return items.sort((a, b) => rank[a.diff] - rank[b.diff] || (a.fmt === "spr") - (b.fmt === "spr"));
}

// Focus set: weighted toward the weakest skills, with ~20% "wider" review from elsewhere.
// flags (js/moreof.js active list): moreSlots(n) of the n slots go to flagged types, placed at random positions.
export function buildFocus(seed, priorities, n = 10, thetaOf = () => 0, flags = []) {
  const r = rng(`focus:${seed}`);
  const top = priorities.filter((p) => hasGen(p.skill) || fixed.some((q) => q.skill === p.skill)).slice(0, 3);
  const items = [], seen = new Set();
  const more = moreItems(seed, flags, moreSlots(n, flags), seen), m = n - more.length;
  for (let i = 0; i < m; i++) {
    const wide = i >= Math.round(m * 0.8);
    const skill = wide ? r.pick(priorities.slice(3)).skill : top[i % top.length].skill;
    const th = thetaOf(skill);
    // aim at ~70% success: item a bit below/at ability
    const diff = th < -0.6 ? "E" : th < 0.6 ? (r.next() < 0.6 ? "M" : "E") : r.next() < 0.6 ? "H" : "M";
    const it = pick(skill, diff, `${seed}:${i}`, { exclude: seen });
    if (it) { seen.add(it.stem); items.push(it); }
  }
  for (const it of more) items.splice(Math.floor(r.next() * (items.length + 1)), 0, it);
  return items;
}

// Custom set: student-chosen skills and difficulties, spread evenly (round-robin), no repeated template.
export function buildCustom(seed, skills, diffs, n = 10, thetaOf = null) {
  const r = rng(`custom:${seed}`);
  const items = [], seen = new Set();
  const sk = r.shuffle(skills), df = diffs.length ? diffs : ["E", "M", "H"];
  for (let i = 0; i < n * 3 && items.length < n; i++) {
    const skill = sk[i % sk.length], diff = df[Math.floor(i / sk.length) % df.length] ?? r.pick(df);
    // auto: pitch each item at the student's level for that skill (~70% success), like the recommended set
    const th = thetaOf ? thetaOf(skill) : 0;
    const want = thetaOf ? (th < -0.6 ? "E" : th < 0.6 ? (r.next() < 0.6 ? "M" : "E") : r.next() < 0.6 ? "H" : "M") : r.pick(df);
    const it = pick(skill, want, `${seed}:${i}`, { exclude: seen });
    if (it && (thetaOf || df.includes(it.diff))) { seen.add(it.stem); items.push(it); }
    void diff;
  }
  return r.shuffle(items);
}

export const fixedCount = () => fixed.length;

// ---------- "More of this later" flags (js/moreof.js) ----------
// One fresh item of a flagged type: the template at that difficulty (nearest one it has) with a new seed, never a
// stem already in the set; bank-only flags (no template) draw from the skill at that difficulty. Tagged more: true.
function moreItem(f, seed, seen) {
  const t = f.tpl ? templates().find((x) => x.id === f.tpl) : null;
  if (t) {
    const d = t.diffs.includes(f.diff) ? f.diff : t.diffs.includes("M") ? "M" : t.diffs[0];
    for (let j = 0; j < 30; j++) {
      try { const it = make(t, d, `${seed}:${j}`); if (!seen.has(it.stem)) return { ...it, more: true }; } catch { /* next seed */ }
    }
    return null;
  }
  const it = pick(f.skill, f.diff, seed, { exclude: new Set(seen) });
  return it && !seen.has(it.stem) ? { ...it, more: true } : null;
}
// Up to `k` flagged items, newest flags first, round-robin (flags = moreof.active(st), already newest first).
export function moreItems(seed, flags, k, seen = new Set()) {
  const out = [];
  for (let i = 0; i < k * 3 && out.length < k && flags.length; i++) {
    const it = moreItem(flags[i % flags.length], `${seed}:more:${i}`, seen);
    if (it) { seen.add(it.stem); out.push(it); }
  }
  return out;
}
// Slots reserved for flags in a mixed set: ~30% (3 of 10, 5 of 15), at least 1, at most 2 per flag (so one flag
// doesn't take over a set).
export const moreSlots = (n, flags) => (flags?.length ? Math.max(1, Math.min(Math.round(n * 0.3), 2 * flags.length)) : 0);
// A set made only of flagged types (dashboard "Practice these", tutor line `more`).
export const buildMore = (seed, flags, n = 5) => rng(`more:${seed}`).shuffle(moreItems(seed, flags, n));
