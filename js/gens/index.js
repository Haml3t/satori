// Registry of generator templates + item factory.
import { rng, hash } from "../rng.js";
import { SKILLS } from "../taxonomy.js";
import { weightOf } from "./weights.js";
import { withOverrides } from "./difficulty.js";

export const FILES = Object.keys(SKILLS); // one generator file per skill: js/gens/<skill>.js
const loaded = {};

export async function loadAll(base = new URL(".", import.meta.url).href) {
  await Promise.all(FILES.map(async (k) => {
    try { loaded[k] = withOverrides((await import(`${base}${k}.js`)).default); }
    catch { loaded[k] = []; } // skill has no templates yet
  }));
  return loaded;
}

export const templates = (skill) => (skill ? loaded[skill] || [] : Object.values(loaded).flat());

// Thousands commas inside $...$ must be {,}: KaTeX treats a bare comma as punctuation and prints "10, 000".
// Display-only (values and accepted answers are untouched); escaped \$ (money in TeX) does not end a segment.
const texComma = (s) => (typeof s === "string" && s.includes(",") ? s.replace(/(?<!\\)\$(?:\\\$|[^$])*?(?<!\\)\$/g, (seg) => seg.replace(/(\d),(\d{3})(?![\d])/g, "$1{,}$2")) : s);

// Make a concrete item from a template, a difficulty and a seed.
export function make(t, diff, seed) {
  const r = rng(`${t.id}|${diff}|${seed}`);
  const q = t.gen(r, diff);
  let { choices, answer, mistakes } = q;
  if (t.fmt === "mcq" && q.choices.length > 4) {
    // More than 3 trap candidates: pick 3 per item, real named mistakes before generic slips
    const wrongIdx = q.choices.map((_, i) => i).filter((i) => i !== q.answer);
    const slip = (i) => /slip/i.test(q.mistakes?.[i] || "");
    const pickIdx = [...r.shuffle(wrongIdx.filter((i) => !slip(i))), ...r.shuffle(wrongIdx.filter(slip))].slice(0, 3);
    const keep = [q.answer, ...pickIdx];
    q.choices = keep.map((i) => q.choices[i]);
    q.mistakes = Object.fromEntries(pickIdx.map((i, j) => [j + 1, q.mistakes?.[i]]));
    q.answer = 0;
  }
  if (t.fmt === "mcq") {
    // shuffle choices deterministically, keep answer + mistake labels aligned
    const order = r.shuffle([0, 1, 2, 3]);
    choices = order.map((i) => q.choices[i]);
    answer = order.indexOf(q.answer);
    mistakes = Object.fromEntries(Object.entries(q.mistakes || {}).map(([i, m]) => [order.indexOf(+i), m]));
  }
  return {
    id: `g:${t.id}:${diff}:${(hash(String(seed)) % 1e6).toString(36)}`,
    src: "gen", tpl: t.id, seed, vis: "public",
    skill: t.skill, domain: SKILLS[t.skill].domain, diff, fmt: t.fmt,
    tags: t.tags || [], passage: texComma(q.passage || ""), stem: texComma(q.stem),
    choices: choices && choices.map(texComma), answer, mistakes, accepted: q.accepted, expl: texComma(q.expl), steps: q.steps || [], value: texComma(q.value),
    // optional worked solution: [[step name, worked line with numbers], ...] (shown step by step on review pages)
    ...(Array.isArray(q.work) ? { work: q.work.map((w) => (Array.isArray(w) ? [w[0], texComma(w[1])] : [null, texComma(w)])) } : {}),
  };
}

// Weighted choice over the candidates, deterministic in `key`.
// Weights are relative within a skill (see ./weights.js), so renormalize over whatever subset is on offer
// (difficulty/format filters, avoid-set) instead of assuming the table sums to 1 for that subset.
function weightedPick(ts, key) {
  const ws = ts.map((t) => Math.max(0, weightOf(t.skill, t.id)));
  const tot = ws.reduce((a, b) => a + b, 0);
  if (!(tot > 0)) return ts[hash(key) % ts.length];
  let x = (hash(key) / 4294967296) * tot;
  for (let i = 0; i < ts.length; i++) { x -= ws[i]; if (x < 0) return ts[i]; }
  return ts[ts.length - 1];
}

// Pick a template for a skill that supports the difficulty, then make an item.
// `accept` (optional) is a predicate the item must satisfy; the picker retries with fresh seeds a few times
// and returns the first accepted item, else the first one made. Module assembly uses it to hold the
// context quota without needing to know in advance which template produces a word problem.
export function generate(skill, diff, seed, fmt = null, avoid = new Set(), accept = null) {
  let ts = templates(skill).filter((t) => t.diffs.includes(diff) && (!fmt || t.fmt === fmt));
  const fresh = ts.filter((t) => !avoid.has(t.id)); if (fresh.length) ts = fresh;
  else { const any = templates(skill).filter((t) => !avoid.has(t.id) && (!fmt || t.fmt === fmt)); if (any.length) ts = any; }
  if (!ts.length) ts = templates(skill).filter((t) => !fmt || t.fmt === fmt);
  if (!ts.length) return null;
  // A single broken template must not take a whole module down: drop it for this call and draw again.
  const draw = (i) => {
    while (ts.length) {
      const t = weightedPick(ts, `${skill}${diff}${seed}` + (i ? `:${i}` : ""));
      try { return make(t, t.diffs.includes(diff) ? diff : t.diffs[0], i ? `${seed}:${i}` : seed); }
      catch { ts = ts.filter((x) => x !== t); }
    }
    return null;
  };
  const first = draw(0);
  if (!first) return null;
  if (!accept || accept(first)) return first;
  for (let i = 1; i < 6; i++) { const it = draw(i); if (!it) break; if (accept(it)) return it; }
  return first;
}
