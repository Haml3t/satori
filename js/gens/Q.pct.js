// Percentages.
// Survey patterns (pattern study only, no CB text reused):
//  E: p% of N, what percent of A is B, sale price after a discount, N is p% of last year
//  M: reverse percent (B is p% of what), "p% greater than", nested percents (p% of q%), multiplier expressions
//  H: x is p% greater than y -> find p; chained "a is p% less than b, c is q% more than a, c is how many times b";
//     percent of mixed groups (weighted), multiplier constant for a percent increase
import { m, num, money, gcd } from "./lib.js";
import { nmcq, tmcq, rd, fracAccept } from "./Q.svg.js";
import { Q4_PCT } from "./gaps4-q.js";
import { QB } from "./gaps3-qs.js";   // percent-from-table/graph gap templates

const P = (x) => `${rd(x, 2)}%`;
// SPR-safe answer string (<= 5 chars, leading 0 dropped)
const ans = (x) => { const v = rd(x, 4), out = [String(v)]; if (String(v).startsWith("0.")) out.push(String(v).slice(1)); out.push(...fracAccept(Math.round(v * 10000), 10000)); return [...new Set(out)].filter((t) => t.length <= 5); };

export default [
{
  id: "Q.pct.of", skill: "Q.pct", fmt: "mcq", diffs: ["E", "M"], tags: ["percent-of", "discount"],
  gen(r, d) {
    if (d === "E") {
      const kind = r.pick(["of", "what", "sale"]);
      if (kind === "of") {
        const p = r.pick([5, 10, 15, 20, 25, 30, 40, 60, 75]), N = r.int(4, 60) * 20, v = (p * N) / 100;
        return { stem: `What is ${p}% of ${num(N)}?`,
          ...nmcq(v, [[N - v, "found the remaining part instead"], [p * N / 10, "moved the decimal one place only"], [N + v, "added the percent to the whole"], [rd(N / p, 2), "divided by the percent"], [v * 10, "place-value slip"], [v + p, "added the percent"], [rd(N * p / 1000, 2), "moved the decimal too far"], [rd(N / (p / 100), 0), "divided by the decimal"]]),
          expl: `${m(`${p / 100} \\times ${N} = ${v}`)}.`, steps: [`Write ${p}% as ${p / 100}`, `Multiply: ${m(`${p / 100} \\times ${N}`)}`], value: v };
      }
      if (kind === "what") {
        const p = r.pick([4, 5, 10, 12, 15, 20, 25, 30, 40, 60, 75, 80]), N = r.pick([50, 200, 300, 400, 500, 600, 800]), B = (p * N) / 100;
        return { stem: `What percentage of ${num(N)} is ${num(B)}?`,
          ...nmcq(p, [[rd((N / B) * 100, 1), "divided the whole by the part"], [rd(B / N, 4), "forgot to multiply by 100"], [100 - p, "found the complement"], [rd(B * 100 / (N + B), 1), "divided by the sum"], [B, "gave the part as the percent"], [rd(B * 100 / (N - B), 1), "divided by the rest instead of the whole"], [rd((B / N) * 10, 2), "multiplied by 10 instead of 100"]], (v) => `${rd(v, 4)}%`),
          expl: `${m(`\\frac{${B}}{${N}} \\times 100 = ${p}`)}, so ${p}%.`, steps: ["percent = part ÷ whole × 100", `${m(`\\frac{${B}}{${N}} = ${p / 100}`)}`], value: `${p}%` };
      }
      const p = r.pick([10, 15, 20, 25, 30, 40]), price = r.pick([20, 40, 50, 60, 80, 120, 150, 200]), item = r.pick(["jacket", "lamp", "backpack", "pair of boots", "blender"]);
      const sale = price * (1 - p / 100), off = price * p / 100;
      return { stem: `A store marks every item down ${p}% for a weekend sale. A ${item} normally sells for ${money(price)}. What does it cost during the sale?`,
        ...nmcq(sale, [[off, "gave the discount, not the sale price"], [price + off, "increased the price"], [price - p, "subtracted the percent as dollars"], [price * (1 - p / 1000), "moved the decimal wrong"], [price * (1 - p / 100) * (1 - p / 100), "took the discount twice"], [rd(price / (1 + p / 100), 2), "divided by 1 plus the percent"], [price, "ignored the discount"]], (v) => money(rd(v, 2))),
        expl: `Discount ${m(`${p / 100} \\times ${price} = ${off}`)}; sale price ${m(`${price} - ${off} = ${sale}`)} dollars.`, steps: ["Find the discount (or multiply by 1 − p)", `${m(`${price}(${rd(1 - p / 100, 2)}) = ${sale}`)}`], value: money(rd(sale, 2)) };
    }
    // M: nested percents or multiplier expression or projected increase
    const kind = r.pick(["nested", "expr", "grow"]);
    if (kind === "nested") {
      const a = r.pick([20, 25, 30, 40, 50, 60, 80]), b = r.pick([10, 20, 25, 30, 40, 50, 75]), v = (a * b) / 100;
      const [g, s] = r.pick([["red", "have stripes"], ["made of glass", "are blue"], ["over 10 years old", "need repairs"]]);
      return { stem: `In a collection, ${a}% of the items are ${g}. Of the items that are ${g}, ${b}% also ${s}. What percentage of all the items in the collection are ${g} and also ${s}?`,
        ...nmcq(v, [[a + b, "added the percents instead of multiplying"], [Math.abs(a - b), "subtracted the percents"], [b, "used only the second percent"], [rd(a * (100 - b) / 100, 2), "used the items that do not match"], [100 - v, "found the items that are not both"], [rd(v / 10, 2), "moved the decimal one place too far"], [rd((a + b) / 2, 2), "averaged the percents"], [rd((100 - a) * b / 100, 2), "applied the second percent to the other group"]], (x) => `${rd(x, 2)}%`),
        expl: `${b}% of ${a}% is ${m(`${b / 100} \\times ${a} = ${v}`)}, so ${v}%.`, steps: ["The second percent is OF the first group", `Multiply: ${m(`${b / 100} \\times ${a}\\%`)}`], value: `${v}%` };
    }
    if (kind === "expr") {
      const p = r.int(3, 89), up = r.next() < 0.6, w = r.pick(["w", "x", "n", "k"]);
      const mult = up ? rd(1 + p / 100, 2) : rd(1 - p / 100, 2);
      const right = m(`${mult}${w}`);
      return { stem: `A positive quantity ${m(w)} ${up ? "grows" : "shrinks"} by ${p}%. Which expression gives the new amount?`,
        ...tmcq(right, [[m(`${rd(p / 100, 2)}${w}`), "found only the change, not the new amount"], [m(`${up ? rd(1 - p / 100, 2) : rd(1 + p / 100, 2)}${w}`), "used the opposite direction"],
          [m(`${w} ${up ? "+" : "-"} ${p}`), "added the percent as a number"], [m(`${up ? 1 + p : Math.abs(1 - p)}${w}`), "forgot to convert the percent to a decimal"], [m(`${p}${w}`), "used the percent as the multiplier"], [m(`\\frac{${w}}{${mult}}`), "divided by the multiplier"], [m(`${w} ${up ? "+" : "-"} ${rd(p / 100, 2)}`), "added the decimal instead of multiplying"]]),
        expl: `${up ? "Increasing" : "Decreasing"} by ${p}% means multiplying by ${m(`1 ${up ? "+" : "-"} ${rd(p / 100, 2)} = ${mult}`)}.`, steps: [`Write ${p}% as ${rd(p / 100, 2)}`, `Multiplier: ${m(`1 ${up ? "+" : "-"} ${rd(p / 100, 2)}`)}`] };
    }
    const base = r.int(30, 180) * 1000, p = r.pick([12, 18, 22, 29, 35, 41]), v = (base * (100 + p)) / 100;   // exact integer (base is a multiple of 1000)
    const what = r.pick(["solar installer jobs in a state", "registered bicycles in a city", "visitors to a national park"]);
    return { stem: `There were ${num(base)} ${what} in 2015. This number is projected to increase by ${p}% from 2015 to 2025. Which of the following is the projected number for 2025?`,
      ...nmcq(v, [[base + p * 100, "added the percent as hundreds"], [base * p / 100, "found only the increase"], [base * (1 - p / 100), "decreased instead of increased"], [base + p * 1000, "added the percent as thousands"], [base / (1 - p / 100), "divided by 1 minus the percent"], [base * (1 + p / 100) ** 2, "applied the increase twice"], [base * (1 + p / 1000), "moved the decimal one place too far"]], (x) => num(Math.round(x))),
      expl: `${m(`${num(base)} \\times ${rd(1 + p / 100, 2)} = ${num(v)}`)}.`, steps: [`Multiplier for a ${p}% increase: ${rd(1 + p / 100, 2)}`, "Multiply"], value: Math.round(v) };
  },
},
{
  id: "Q.pct.reverse", skill: "Q.pct", fmt: "spr", diffs: ["E", "M", "H"], tags: ["reverse-percent", "percent-of"],
  gen(r, d) {
    if (d === "E") {
      const p = r.pick([10, 20, 25, 50]), N = r.int(3, 90) * (100 / p), v = (N * p) / 100, [obj, c] = r.pick([["tiles", "black"], ["marbles", "green"], ["seedlings", "taller than 6 inches"], ["books", "hardcover"]]);
      return { stem: `There are ${num(N)} ${obj} in a box. Of these ${obj}, ${p}% are ${c}. How many ${obj} in the box are ${c}?`,
        accepted: [String(v)], value: v, expl: `${m(`${p / 100} \\times ${N} = ${v}`)}.`, steps: [`Write ${p}% as ${p / 100}`, "Multiply by the total"] };
    }
    if (d === "M") {
      const kind = r.pick(["whole", "greater"]);
      if (kind === "whole") {
        const shp = r.next() < 0.5, p = shp ? r.pick([4, 8, 12, 16, 20, 24]) : r.pick([4, 8, 12, 16, 20, 24, 40, 60, 75, 80, 96]), N = r.int(2, 30) * 25, part = (N * p) / 100;
        return { stem: !shp ? `${num(part)} is ${p}% of what number?` : `In a shipment, ${p}% of the items are damaged. There are ${num(part)} damaged items in the shipment. How many items are in the shipment?`,
          accepted: [String(N)], value: N, expl: `${m(`${p / 100}n = ${part}`)}, so ${m(`n = ${part} \\div ${p / 100} = ${N}`)}.`, steps: [`Write ${m(`${p / 100}n = ${part}`)}`, `Divide by ${p / 100}`] };
      }
      const p = r.pick([10, 20, 25, 30, 40, 60, 75]), N = r.int(2, 40) * 20, v = N * (1 + p / 100);
      return { stem: `What number is ${p}% greater than ${N}?`, accepted: [String(rd(v, 2))], value: rd(v, 2),
        expl: `${m(`${N} \\times ${rd(1 + p / 100, 2)} = ${rd(v, 2)}`)}.`, steps: [`Multiplier ${m(`1 + ${p / 100}`)}`, "Multiply"] };
    }
    // H: find p from "X is p% greater/less than Y", or multiplier constant b, or chained percents
    const kind = r.pick(["findp", "chain", "mult"]);
    if (kind === "findp") {
      const Y = r.pick([10, 20, 25, 30, 40, 50, 80]), k = r.pick([1.5, 2, 3, 4, 5, 6, 7, 8, 14]), X = Y * k, p = rd((k - 1) * 100, 2);
      return { stem: `${m(num(X))} is ${m("p\\%")} greater than ${m(Y)}. What is the value of ${m("p")}?`, accepted: [String(p)], value: p,
        expl: `${m(`${X} = ${Y}(1 + \\frac{p}{100})`)}, so ${m(`1 + \\frac{p}{100} = ${k}`)} and ${m(`p = ${p}`)}.`, steps: ["Write X = Y(1 + p/100)", "Divide by Y", "Subtract 1 and multiply by 100"] };
    }
    if (kind === "mult") {
      const p = r.int(101, 260);
      return { stem: `The number of members of a club increased by ${p}% from last year to this year. The number of members last year was ${m("n")}, and the number this year is ${m("bn")}, where ${m("b")} is a constant. What is the value of ${m("b")}?`,
        accepted: ans(1 + p / 100), value: rd(1 + p / 100, 4), expl: `A ${p}% increase multiplies by ${m(`1 + ${p / 100} = ${rd(1 + p / 100, 2)}`)}.`, steps: [`Write ${p}% as ${p / 100}`, "Add 1 for the original amount"] };
    }
    const p = r.pick([20, 30, 40, 50, 60, 70, 80]), q = r.pick([10, 20, 25, 40, 45, 50, 60]), down = r.next() < 0.5;
    const f1 = down ? 1 - p / 100 : 1 + p / 100, f2 = down ? 1 + q / 100 : 1 - q / 100, v = rd(f1 * f2, 4);
    return { stem: `The number ${m("a")} is ${p}% ${down ? "less" : "greater"} than the positive number ${m("b")}. The number ${m("c")} is ${q}% ${down ? "greater" : "less"} than ${m("a")}. What is the value of ${m("\\frac{c}{b}")}?`,
      accepted: ans(v), value: v, expl: `${m(`a = ${rd(f1, 2)}b`)} and ${m(`c = ${rd(f2, 2)}a = ${rd(f2, 2)}(${rd(f1, 2)}b) = ${v}b`)}.`,
      steps: [`Write ${m("a")} in terms of ${m("b")}: multiplier ${rd(f1, 2)}`, `Write ${m("c")} in terms of ${m("a")}: multiplier ${rd(f2, 2)}`, "Multiply the multipliers"] };
  },
},
{
  id: "Q.pct.change", skill: "Q.pct", fmt: "mcq", diffs: ["M", "H"], tags: ["percent-change", "successive-change"],
  gen(r, d) {
    if (d === "M") {
      // reverse: n increased by p% is R; find n
      const p = r.pick([4, 5, 6, 8, 10, 12, 15, 20, 25]), unit = 100 / gcd(p, 100), n = unit * r.int(Math.ceil(100 / unit), Math.ceil(1600 / unit)), R = rd(n * (1 + p / 100), 2);
      // every number (key, traps, stem) printed the same way, thousands comma included, so format never gives the key away
      const nf = (v) => rd(v, 4).toLocaleString("en-US", { maximumFractionDigits: 4 });
      return { stem: `A number ${m("n")} is increased by ${p}%. If the result is ${nf(R)}, what is the value of ${m("n")}?`,
        ...nmcq(n, [[rd(R * (1 - p / 100), 2), "decreased the result by the same percent"], [R - p, "subtracted the percent as a number"], [rd(R * (1 + p / 100), 2), "increased the result again"], [rd(R / p, 2), "divided by the percent"], [rd(R / (1 - p / 100), 2), "divided by 1 minus the percent"], [rd(R * p / 100, 2), "found the percent of the result"], [n + p, "added the percent to the answer"]], (v) => Math.round(v).toLocaleString("en-US")),
        expl: `${m(`${rd(1 + p / 100, 2)}n = ${nf(R).replace(",", "{,}")}`)}, so ${m(`n = ${nf(R).replace(",", "{,}")} \\div ${rd(1 + p / 100, 2)} = ${num(n).replace(",", "{,}")}`)}.`, steps: [`Write ${m(`${rd(1 + p / 100, 2)}n = ${R}`)}`, `Divide by ${rd(1 + p / 100, 2)}`], value: n };
    }
    // H: successive changes as a single percent change, or percent decrease from a table
    if (r.next() < 0.5) {
      const p = r.pick([10, 20, 25, 30, 40, 50]), q = r.pick([10, 20, 25, 30, 40, 50]), up = r.pick([true, false]);
      const f = (up ? 1 + p / 100 : 1 - p / 100) * (up ? 1 - q / 100 : 1 + q / 100), ch = rd((f - 1) * 100, 2);
      const desc = (x) => (x === 0 ? "No change" : x >= 0 ? `A ${rd(x, 2)}% increase` : `A ${rd(-x, 2)}% decrease`);
      const naive = up ? p - q : q - p;
      return { stem: `The price of a share of stock ${up ? "increased" : "decreased"} by ${p}% on Monday. On Tuesday, the new price ${up ? "decreased" : "increased"} by ${q}%. Which of the following describes the overall change in price from the start of Monday to the end of Tuesday?`,
        ...tmcq(ch === 0 ? "No change" : desc(ch), [[naive === 0 ? "No change" : desc(naive), "added and subtracted the percents"], [desc(-ch), "reversed the direction of the change"], [desc(p + q), "added both percents"], [desc(ch * 2), "doubled the change"], [p === q ? null : desc(Math.abs(p - q)), "took the difference of the percents as an increase"], [desc(-(p + q)), "combined both changes as decreases"], [p === q ? null : desc(-Math.abs(p - q)), "took the difference of the percents as a decrease"], [naive === 0 ? null : desc(naive * 2), "doubled the difference of the percents"]].filter(([t]) => t != null)),
        expl: `Multipliers: ${m(`${rd(up ? 1 + p / 100 : 1 - p / 100, 2)} \\times ${rd(up ? 1 - q / 100 : 1 + q / 100, 2)} = ${rd(f, 4)}`)}, so the overall change is ${ch >= 0 ? "+" : ""}${ch}%.`,
        steps: ["Turn each change into a multiplier", "Multiply the multipliers", "Compare to 1"] };
    }
    const old = r.int(10, 60) * 4, pct = r.pick([25, 40, 50, 60, 75]), nw = rd((old * (100 - pct)) / 100, 2), y1 = r.int(2003, 2010), y2 = y1 + r.int(2, 6);
    return { stem: `A town recorded ${old} millimeters of rainfall in ${y1} and ${nw} millimeters in ${y2}. What was the percent decrease in rainfall from ${y1} to ${y2}?`,
      ...nmcq(pct, [[rd((old - nw) / nw * 100, 2), "divided the change by the new value"], [rd(nw / old * 100, 2), "gave the new value as a percent of the old"], [old - nw, "gave the change, not the percent"], [rd(old / nw * 100, 2), "divided old by new"], [rd(nw / old * 100, 2) === 100 - pct ? null : 100 - pct, "gave the remaining percent"], [rd((old - nw) / (old + nw) * 100, 2), "divided the change by the sum"], [100 - pct + 5, "arithmetic slip"], [pct / 2, "halved the change"]], (v) => `${rd(v, 2)}%`),
      expl: `${m(`\\frac{${old} - ${nw}}{${old}} \\times 100 = ${pct}`)}, a ${pct}% decrease.`, steps: ["Change = old − new", "Divide by the OLD value", "Multiply by 100"], value: `${pct}%` };
  },
},
{
  id: "Q.pct.weighted", skill: "Q.pct", fmt: "spr", diffs: ["H"], tags: ["weighted-percent", "multi-step"],
  gen(r) {
    // A% of land is type X, the rest type Y; b% of X and c% of Y have property; p% overall?
    const A = r.pick([20, 25, 40, 44, 50, 60, 75, 80]), b = r.pick([10, 15, 20, 25, 30, 40]); let c = r.pick([5, 10, 12, 20, 50]); if (c === b) c = 8;
    const p = rd((A * b + (100 - A) * c) / 100, 2);
    if (String(p).length > 5) return this.gen(r);
    const [X, Y, prop] = r.pick([["farms", "parks", "trees cover"], ["cropland", "pasture", "irrigation pipes run under"], ["houses", "apartments", "solar panels cover"], ["parks", "nature preserves", "walking trails cross"]]);
    return { stem: `Of the land owned by a county, ${A}% of the area is used for ${X} and the rest is used for ${Y}. ${prop[0].toUpperCase() + prop.slice(1)} exactly ${b}% of the area used for ${X} and exactly ${c}% of the area used for ${Y}. If ${prop} exactly ${m("p\\%")} of all the land owned by the county, what is the value of ${m("p")}?`,
      accepted: [String(p)], value: p,
      expl: `${m(`p = ${A / 100}(${b}) + ${rd(1 - A / 100, 2)}(${c}) = ${rd(A * b / 100, 2)} + ${rd((100 - A) * c / 100, 2)} = ${p}`)}.`,
      steps: [`The rest is ${100 - A}%`, `Part of all land: ${rd(A * b / 100, 2)}% + ${rd((100 - A) * c / 100, 2)}%`, "Add (do NOT average the two percents)"] };
  },
},
...QB,
...Q4_PCT,
];
