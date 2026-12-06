// Registry of generator templates + item factory.
import { rng, hash } from "../rng.js";
import { SKILLS } from "../taxonomy.js";

// Skills that have a generator file (avoid 404s for the rest). Update when adding a file.
export const FILES = ["H.lin1", "H.linf", "H.lin2", "H.sys", "H.ineq"];
const loaded = {};

export async function loadAll(base = new URL(".", import.meta.url).href) {
  await Promise.all(FILES.map(async (k) => {
    try { loaded[k] = (await import(`${base}${k}.js`)).default; }
    catch { loaded[k] = []; } // skill has no templates yet
  }));
  return loaded;
}

export const templates = (skill) => (skill ? loaded[skill] || [] : Object.values(loaded).flat());

// Make a concrete item from a template, a difficulty and a seed.
export function make(t, diff, seed) {
  const r = rng(`${t.id}|${diff}|${seed}`);
  const q = t.gen(r, diff);
  let { choices, answer, mistakes } = q;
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
    tags: t.tags || [], passage: q.passage || "", stem: q.stem,
    choices, answer, mistakes, accepted: q.accepted, expl: q.expl, steps: q.steps || [], value: q.value,
  };
}

// Pick a template for a skill that supports the difficulty, then make an item.
export function generate(skill, diff, seed, fmt = null, avoid = new Set()) {
  let ts = templates(skill).filter((t) => t.diffs.includes(diff) && (!fmt || t.fmt === fmt));
  const fresh = ts.filter((t) => !avoid.has(t.id)); if (fresh.length) ts = fresh;
  else { const any = templates(skill).filter((t) => !avoid.has(t.id) && (!fmt || t.fmt === fmt)); if (any.length) ts = any; }
  if (!ts.length) ts = templates(skill).filter((t) => !fmt || t.fmt === fmt);
  if (!ts.length) return null;
  const t = ts[hash(`${skill}${diff}${seed}`) % ts.length];
  return make(t, t.diffs.includes(diff) ? diff : t.diffs[0], seed);
}
