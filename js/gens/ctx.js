// "Real-world context" detector (word problems), shared by module assembly (js/bank.js) and the fidelity
// tools (tools/fidelity_lib.mjs) so the context quota and its measurement use literally the same rule.
// Pure string work, no dependencies: runs in the browser and in node.
//
// The official sample is MathML, ours is TeX between $...$; both are turned into the same { prose, math }
// split, and a stem counts as "context" when its prose names a real-world actor/unit and runs >= 12 words.
const ENT = { "&nbsp;": " ", "&rsquo;": "'", "&lsquo;": "'", "&ldquo;": '"', "&rdquo;": '"', "&amp;": "&", "&lt;": "<", "&gt;": ">", "&minus;": "-", "&ndash;": "-", "&mdash;": "-", "&#36;": "$" };
const decode = (s) => s.replace(/&[#a-z0-9]+;/gi, (e) => ENT[e] ?? " ");

// Our items: TeX between $...$ is math, the rest (HTML stripped) is prose.
export function splitOurs(s) {
  const math = [];
  const prose = decode((s || "").replace(/\$([^$]+)\$/g, (_, m) => { math.push(m); return " M "; }).replace(/<[^>]+>/g, " "));
  return { prose, math: math.join(" ; ") };
}

export const CTX = /\b(dollars?|cents|price|cost|pays?|paid|sold|sells|buy|bought|company|store|students?|school|people|person|survey|miles?|feet|foot|inches?|meters?|kilometers?|centimeters?|gallons?|liters?|pounds?|grams?|kilograms?|hours?|minutes?|seconds?|days?|weeks?|years?|months?|population|bacteria|plants?|trees?|car|truck|train|machine|factory|scientist|researchers?|tickets?|members?|club|team|employees?|workers?|farm|garden|recipe|water|temperature|account|interest|salary|rent|phone|bike|runs?|ran|drives?|drove|walks?|speed|rate of)\b/i;
export const words = (p) => (p.match(/[A-Za-z]{2,}/g) || []).filter((w) => w !== "M");
export const isContext = (prose) => (CTX.test(prose) && words(prose).length >= 12 ? 1 : 0);

// Prose exactly as tools/fidelity_lib.mjs composes it for one of our items (table prose is not counted).
export function proseOf(it) {
  const s = splitOurs(it.stem), p = splitOurs(it.passage || "");
  return s.prose + " " + (/<table/.test(it.passage || "") ? "" : p.prose);
}
export const itemContext = (it) => isContext(proseOf(it));
