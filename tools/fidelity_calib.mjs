// Checks the feature detectors against the official sample: the context proxy should flag ~30% of official items
// (CB framework), and feature means per CB label show which features actually track difficulty.
import os from "os";
import { loadOfficial, FEATS } from "./fidelity_lib.mjs";
const off = loadOfficial(`${os.homedir()}/work/satori-private/cb-survey/items`);
const mean = (a, k) => (a.reduce((s, o) => s + o.f[k], 0) / a.length).toFixed(2);
console.log("n", off.length, "context share", mean(off, "context"), "spr share", mean(off, "spr"));
for (const k of FEATS) console.log(k.padEnd(10), ["E", "M", "H"].map((d) => d + "=" + mean(off.filter((o) => o.diff === d), k)).join("  "));
