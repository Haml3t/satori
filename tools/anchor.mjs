// Difficulty anchoring against official College Board Question Bank items (fidelity protocol step 2).
// For every template x difficulty (N generated items each) and every reviewed OpenSAT item, find the k nearest
// official items OF THE SAME SKILL by feature distance, record their question ids + CB labels, and predict a label
// from them (score band, 1-7, weighted mean). First validates the method itself: leave-one-out on the official
// sample (if features can't predict official labels, the anchoring is weak evidence and the report says so).
//
// Usage: node tools/anchor.mjs [N=40] [k=5]
//   reads  ~/work/satori-private/cb-survey/items/*.json (private, never published)
//   writes ~/work/satori-private/fidelity/anchors.json (official ids + labels) and
//          ~/work/satori-private/fidelity/anchor-report.md
import fs from "fs";
import os from "os";
import { loadAll, templates, make } from "../js/gens/index.js";
import { loadOfficial, featuresOfOurs, scaler, dist, FEATS } from "./fidelity_lib.mjs";

const N = +(process.argv[2] || 40), K = +(process.argv[3] || 5);
const PRIV = `${os.homedir()}/work/satori-private`;
const off = loadOfficial(`${PRIV}/cb-survey/items`);
const z = scaler(off); off.forEach((o) => (o.v = z(o.f)));
const bandToDiff = (b) => (b <= 3 ? "E" : b <= 5 ? "M" : "H");
const DN = { E: 0, M: 1, H: 2 };
// CB labels: band 1-3 = E, 4-5 = M, 6-7 = H in this sample? check, and report the real mapping
const map = {}; for (const o of off) (map[o.diff] ??= {})[o.band] = (map[o.diff][o.band] || 0) + 1;

function knn(skill, v, k = K, skipId = null) {
  return off.filter((o) => o.skill === skill && o.id !== skipId).map((o) => ({ o, d: dist(v, o.v) }))
    .sort((a, b) => a.d - b.d).slice(0, k);
}
const predBand = (nn) => { let w = 0, s = 0; for (const { o, d } of nn) { const wi = 1 / (0.5 + d); w += wi; s += wi * o.band; } return s / w; };

// 1) validate on the official sample (leave-one-out)
let hit = 0, adj = 0, mae = 0; const conf = { E: { E: 0, M: 0, H: 0 }, M: { E: 0, M: 0, H: 0 }, H: { E: 0, M: 0, H: 0 } };
for (const o of off) { const p = predBand(knn(o.skill, o.v, K, o.id)), pd = bandToDiff(Math.round(p));
  conf[o.diff][pd]++; if (pd === o.diff) hit++; if (Math.abs(DN[pd] - DN[o.diff]) <= 1) adj++; mae += Math.abs(p - o.band); }
const loo = { n: off.length, exact: hit / off.length, withinOne: adj / off.length, bandMAE: mae / off.length, confusion: conf };

// 2) templates
await loadAll(new URL("../js/gens/", import.meta.url).href);
const anchors = { generated: new Date().toISOString(), method: `kNN k=${K} on ${FEATS.length} features, same skill, official sample n=${off.length}`, validation: loo, templates: {}, opensat: {} };
const rows = [];
for (const t of templates()) for (const d of t.diffs) {
  const vs = []; for (let s = 0; s < N; s++) { try { vs.push(z(featuresOfOurs(make(t, d, 1000 + s)))); } catch {} }
  if (!vs.length) continue;
  const c = FEATS.map((_, i) => vs.reduce((a, v) => a + v[i], 0) / vs.length);
  const nn = knn(t.skill, c), p = predBand(nn), pd = bandToDiff(Math.round(p));
  anchors.templates[`${t.id}|${d}`] = { label: d, predicted: pd, band: +p.toFixed(2), anchors: nn.map(({ o, d }) => ({ id: o.id, diff: o.diff, band: o.band, dist: +d.toFixed(2) })) };
  rows.push({ key: `${t.id} [${d}]`, label: d, pd, p, drift: DN[pd] - DN[d], nn });
}
// 3) OpenSAT items that pass QA
const bank = JSON.parse(fs.readFileSync(new URL("../bank/opensat.json", import.meta.url)));
const qa = JSON.parse(fs.readFileSync(new URL("../bank/opensat-qa.json", import.meta.url)));
const osRows = [];
for (const it of bank) { const r = qa[it.id]; if (!r || r.qa !== "ok") continue;
  const skill = r.skill || it.skill, label = r.diff || it.diff; let v; try { v = z(featuresOfOurs({ ...it, skill })); } catch { continue; }
  const nn = knn(skill, v), p = predBand(nn), pd = bandToDiff(Math.round(p));
  anchors.opensat[it.id] = { origLabel: it.diff, label, predicted: pd, band: +p.toFixed(2), anchors: nn.map(({ o, d }) => ({ id: o.id, diff: o.diff, band: o.band, dist: +d.toFixed(2) })) };
  osRows.push({ id: it.id, skill, orig: it.diff, label, pd, drift: DN[pd] - DN[label] });
}
fs.writeFileSync(`${PRIV}/fidelity/anchors.json`, JSON.stringify(anchors, null, 1));

// 4) report (private: lists official ids next to our items)
const pct = (x) => (100 * x).toFixed(0) + "%";
const cnt = (a, f) => a.filter(f).length;
let md = `# Difficulty anchoring report (${new Date().toISOString().slice(0, 10)})\n\nMethod: ${anchors.method}. Generated items: ${N} per template x difficulty, centroid compared.\n\n`;
md += `## 1. Does the method work? (leave-one-out on official items)\n\nExact label ${pct(loo.exact)}, within one level ${pct(loo.withinOne)}, mean band error ${loo.bandMAE.toFixed(2)} (bands 1-7). Chance for exact is ~33%.\n\nConfusion (rows = CB label, cols = predicted): ${JSON.stringify(conf)}\n\nCB label vs score band in the sample: ${JSON.stringify(map)}\n\n`;
md += `## 2. Templates (${rows.length} template x difficulty cells)\n\nAgree ${cnt(rows, (r) => !r.drift)}, predicted easier ${cnt(rows, (r) => r.drift < 0)}, predicted harder ${cnt(rows, (r) => r.drift > 0)}.\n\n| template [label] | predicted | band | nearest official (id CBlabel band) |\n|---|---|---|---|\n`;
for (const r of rows.sort((a, b) => a.drift - b.drift || a.key.localeCompare(b.key)))
  md += `| ${r.key} | ${r.pd}${r.drift ? (r.drift < 0 ? " (easier)" : " (harder)") : ""} | ${r.p.toFixed(1)} | ${r.nn.map(({ o }) => `${o.id} ${o.diff}${o.band}`).join(", ")} |\n`;
md += `\n## 3. OpenSAT (QA ok, n=${osRows.length})\n\nOur relabel agrees with the anchor on ${cnt(osRows, (r) => !r.drift)}; anchor says easier on ${cnt(osRows, (r) => r.drift < 0)}, harder on ${cnt(osRows, (r) => r.drift > 0)}.\nOriginal OpenSAT label vs anchor: `;
const om = {}; for (const r of osRows) (om[r.orig] ??= { E: 0, M: 0, H: 0 })[r.pd]++;
md += JSON.stringify(om) + "\n";
fs.mkdirSync(`${PRIV}/fidelity`, { recursive: true });
fs.writeFileSync(`${PRIV}/fidelity/anchor-report.md`, md);
console.log(JSON.stringify({ loo: { exact: loo.exact.toFixed(2), withinOne: loo.withinOne.toFixed(2), mae: loo.bandMAE.toFixed(2), conf },
  templates: { cells: rows.length, agree: cnt(rows, (r) => !r.drift), easier: cnt(rows, (r) => r.drift < 0), harder: cnt(rows, (r) => r.drift > 0) },
  opensat: { n: osRows.length, agree: cnt(osRows, (r) => !r.drift), easier: cnt(osRows, (r) => r.drift < 0), harder: cnt(osRows, (r) => r.drift > 0), origVsAnchor: om }, bandMap: map }, null, 1));
