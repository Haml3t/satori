// Variant batch 4, Problem solving & data (Q.*): official variants with no template yet + SPR/figure forms
// (fidelity/variants-exact.md, private). Pattern study only: official items were read for their structure;
// no College Board wording, numbers or ids are reused.
// Imported by the skill files (one import + one spread each): Q.rat -> Q4_RAT, Q.pct -> Q4_PCT, Q.one -> Q4_ONE,
// Q.two -> Q4_TWO, Q.prob -> Q4_PROB, Q.inf -> Q4_INF, Q.stat -> Q4_STAT.
import { fr, ftex, fstr, lin, coef, m, num, money, gcd } from "./lib.js";
import { tmcq, nmcq, table, bars, scatter, mean, median, rd, fracAccept, fracFits } from "./Q.svg.js";
import { sprOf, sprAccept, retry } from "./gaps4-lib.js";

const nice = (v) => Number.isFinite(v) && Math.abs(v * 100 - Math.round(v * 100)) < 1e-9;
const f2 = (v) => num(rd(v, 2));
const pc = (v) => `${rd(v, 2)}%`;

/* ======================================== Q.A (Q.rat) ======================================== */
const SIM = [["Hexagon", "hexagon"], ["Triangle", "triangle"], ["Pentagon", "pentagon"], ["Rectangle", "rectangle"], ["Trapezoid", "trapezoid"]];
export const Q4_RAT = [
{
  id: "Q.rat.alg-rate", skill: "Q.rat", fmt: "mcq", diffs: ["E", "M"], tags: ["proportional", "expression"],
  gen(r, d) {
    if (d === "E") {
      const S = r.pick(SIM), k = r.pick([1.5, 2.4, 2.8, 3.2, 4.5, 0.6, 0.75]), v = r.pick(["h", "s", "p"]);
      const right = `${k}${v}`;
      const w = [[`\\frac{${v}}{${k}}`, "divided by the scale factor"], [`\\frac{${k}}{${v}}`, "put the variable in the denominator"], [`${k} + ${v}`, "added the scale factor"], [`${v} - ${k}`, "subtracted the scale factor"], [`${rd(k * k, 4)}${v}`, "squared the scale factor (area factor)"]];
      return { stem: `${S[0]}s P and Q are similar. Each side length of ${S[1]} P is ${k} times the length of the corresponding side of ${S[1]} Q. If one side of ${S[1]} Q has length ${m(v)}, which expression represents the length of the corresponding side of ${S[1]} P?`,
        ...tmcq(m(right), w.map(([t, y]) => [m(t), y])), value: m(right), expl: `P's sides are ${k} times Q's: ${m(right)}.`, steps: ["Multiply the side of Q by the scale factor"] };
    }
    if (r.next() < 0.5) {
      const L1 = r.int(4, 30), L2 = L1 + r.nonzero(-3, 12) * r.int(1, 3); if (L2 <= 0 || L2 === L1) return this.gen(r, d);
      const f = fr(L2, L1), right = f[1] === 1 ? `${f[0]}w` : `\\frac{${f[0]}}{${f[1]}}w`;
      const w = [[f[1] === 1 ? `\\frac{1}{${f[0]}}w` : `\\frac{${f[1]}}{${f[0]}}w`, "inverted the ratio"], [lin(1, L2 - L1, "w"), "added the difference in lengths"], [lin(1, L1 - L2, "w"), "subtracted the difference the wrong way"], [`${L2}w`, "multiplied by the new length"]];
      return { stem: `Rectangle A has length ${L1} and width ${m("w")}. Rectangle B has length ${L2} and the same ratio of length to width as rectangle A. What is the width of rectangle B in terms of ${m("w")}?`,
        ...tmcq(m(right), w.filter(([t]) => t !== right).map(([t, y]) => [m(t), y])), value: m(right), expl: `Same ratio: ${m(`\\frac{${L1}}{w} = \\frac{${L2}}{W}`)}, so ${m(`W = \\frac{${L2}}{${L1}}w${f[0] === L2 && f[1] === L1 ? "" : ` = ${right}`}`)}.`, steps: ["Set the length-to-width ratios equal", "Solve for the new width"] };
    }
    const k = r.int(12, 200), Q = r.pick([["total mass, in kilograms,", "identical boxes"], ["total cost, in dollars,", "identical tickets"], ["total length, in meters,", "identical pipes"]]);
    const right = `${k}t`;
    const w = [[`\\frac{t}{${k}}`, "divided instead of multiplied"], [`${k} + t`, "added"], [`${k} - t`, "subtracted"], [`\\frac{${k}}{t}`, "inverted"], [`${k}rt`, "multiplied by both r and the factor"]];
    return { stem: `The ${Q[0]} of ${m("r")} ${Q[1]} is ${m("t")}. Which expression represents the ${Q[0]} of ${m(`${k}r`)} of these ${Q[1].replace("identical ", "")}?`,
      ...tmcq(m(right), w.map(([t, y]) => [m(t), y])), value: m(right), expl: `${k} times as many objects have ${k} times the ${Q[0].split(",")[0].replace("total ", "total ")}: ${m(right)}.`, steps: ["Scale the total by the same factor as the count"] };
  },
},
{
  id: "Q.rat.scale-change", skill: "Q.rat", fmt: "mcq", diffs: ["E", "M"], tags: ["ratio", "proportional"],
  gen(r, d) {
    if (d === "E") {
      const a = r.int(1, 9), b = r.int(2, 15), k = r.int(3, 30); if (a === b) return this.gen(r, d);
      const [s, t] = r.pick([["s", "t"], ["p", "q"], ["m", "n"]]);
      const mk = (v) => `It will be multiplied by ${m(v)}.`;
      const right = mk(k);
      const w0 = [[k - (b - a), "subtracted the ratio difference"], [k + b - a, "added the ratio difference"], [b * k, "multiplied by the ratio term too"], [a, "used the ratio term"], [b, "used the other ratio term"]].filter(([x]) => x >= 2 && x !== k);
      if (new Set(w0.map(([x]) => x)).size < 3) return this.gen(r, d);
      const w = w0.map(([x, y]) => [mk(x), y]);
      return { stem: `The ratio of ${m(s)} to ${m(t)} is equivalent to the ratio ${a} to ${b}. If the value of ${m(s)} is multiplied by ${k}, how must the value of ${m(t)} change to keep this ratio?`,
        ...tmcq(right, w), value: right, expl: `For the ratio to stay the same, both values are multiplied by the same number, ${k}.`, steps: ["Equal ratios: scale both terms by the same factor"] };
    }
    const a = r.int(10, 60), b = r.int(4, 30), dw = r.int(2, 12); if (a === b) return this.gen(r, d);
    const dl = (a * dw) / b; if (!nice(dl)) return this.gen(r, d);
    const mk = (v, up) => `It must ${up ? "increase" : "decrease"} by ${m(f2(v))} ${v === 1 ? "unit" : "units"}.`;
    const up = r.next() < 0.5;   // the key was "increase" in 99% of items: the width now increases or decreases
    const right = mk(dl, up);
    const w = [[mk(dl, !up), "reversed the direction"], [mk(dw, up), "changed the length by the same amount"], [mk(dw, !up), "same amount, wrong direction"], ...(nice((b * dw) / a) ? [[mk((b * dw) / a, up), "inverted the ratio"]] : []), [mk(dl + dw, up), "added the width change too"]].filter(([x]) => x !== right);
    return { stem: `For a rectangular garden plot, the ratio of length to width is ${a} to ${b}. If the width ${up ? "increases" : "decreases"} by ${dw} units, how must the length change to keep this ratio?`,
      ...tmcq(right, w), value: right, expl: `Length changes by ${m(`\\frac{${a}}{${b}}`)} times the width change: ${m(`\\frac{${a}}{${b}}(${dw}) = ${f2(dl)}`)}, ${up ? "an increase" : "a decrease"}.`, steps: ["The length is a fixed multiple of the width", "Multiply the width change by that multiple"] };
  },
},
{
  id: "Q.rat.scale-change-spr", skill: "Q.rat", fmt: "spr", diffs: ["M"], tags: ["ratio", "proportional"],
  gen(r) {
    const a = r.int(2, 15), b = r.int(2, 15), k = r.int(3, 40);
    return { stem: `For the values ${m("j")} and ${m("k")}, the ratio of ${m("j")} to ${m("k")} is ${a} to ${b}. If ${m("j")} is multiplied by ${k}, by what number must ${m("k")} be multiplied to keep the same ratio?`,
      accepted: [String(k)], value: k, expl: `Both terms of a ratio must be multiplied by the same number: ${k}.`, steps: ["Scale both terms by the same factor"] };
  },
},
{
  id: "Q.rat.convert-one", skill: "Q.rat", fmt: "mcq", diffs: ["E"], tags: ["units", "conversion"],
  gen(r) {
    if (r.next() < 0.5) {
      const U = r.pick([["fathoms", "feet", 6, "A research camera is lowered into the ocean.", "depth", "fathom"], ["yards", "feet", 3, "A fence is being built along a field.", "length", "yard"], ["gallons", "quarts", 4, "A tank is being filled with water.", "volume", "gallon"], ["feet", "inches", 12, "A shelf is being cut from a board.", "length", "foot"]]);
      const n = r.int(12, 90), val = n * U[2];
      return { stem: `${U[3]} The ${U[4]} is ${n} ${U[0]}. What is this ${U[4]} in ${U[1]}? (1 ${U[5]} = ${U[2]} ${U[1]})`,
        ...nmcq(val, [[n / U[2], "divided instead of multiplied"], [n + U[2], "added the factor"], [n - U[2], "subtracted the factor"], [U[2], "gave the conversion factor"], [val * U[2], "multiplied twice"]].filter(([v]) => nice(v)), (v) => f2(v)), value: val,
        expl: `Each ${U[0].replace(/s$/, "")} is ${U[2]} ${U[1]}: ${m(`${n} \\times ${U[2]} = ${val}`)}.`, steps: ["Multiply by the number of small units in one large unit"] };
    }
    const per = r.pick([1.5, 2, 2.5, 3, 4, 0.5]), n = r.int(2, 12) * 8, oz = per * n, lb = oz / 16;
    if (!nice(lb)) return this.gen(r);
    const it = r.pick([["muffin", "muffins", "chocolate"], ["loaf of bread", "loaves of bread", "butter"], ["cookie", "cookies", "almonds"]]);
    return { stem: `A baker uses ${per} ounces of ${it[2]} for each ${it[0]}. How many pounds of ${it[2]} are needed for ${n} ${it[1]}? (1 pound = 16 ounces)`,
      ...nmcq(lb, [[oz, "gave ounces, not pounds"], [n / per, "divided the count by the amount"], [(n * 16) / per, "inverted the conversion"], [per + n / 16, "added instead of multiplying"], [oz / 8, "used 8 ounces per pound"]].filter(([v]) => nice(v)), (v) => f2(v)), value: lb,
      expl: `${m(`${per} \\times ${n} = ${oz}`)} ounces; ${m(`${oz} \\div 16 = ${f2(lb)}`)} pounds.`, steps: ["Total ounces = ounces per item times items", "Divide by 16"] };
  },
},
{
  id: "Q.rat.density-ez", skill: "Q.rat", fmt: "mcq", diffs: ["E", "M"], tags: ["density", "rate"],
  gen(r, d) {
    const P = r.int(2, 90) * (d === "E" ? 100 : 1000), A = d === "E" ? r.pick([2, 4, 5, 8, 10, 20, 25]) : r.int(3, 40), D = P / A;
    if (!nice(D)) return this.gen(r, d);
    const place = r.pick(["county", "island", "valley", "district"]);
    if (d === "E") return { stem: `${place === "island" ? "An" : "A"} ${place} has a population of ${num(P)} people and a land area of ${A} square miles. What is the population density, in people per square mile, of the ${place}?`,
      ...nmcq(D, [[P * A, "multiplied instead of dividing"], [A / P, "divided the area by the population"], [P - A, "subtracted"], [P / (A * 2), "slip"]].filter(([v]) => nice(v) && v > 0), (v) => num(rd(v, 4))), value: D,
      expl: `Density = people / area = ${m(`${num(P)} \\div ${A} = ${num(D)}`)}.`, steps: ["Population density = population divided by area"] };
    const D2 = r.int(20, 400), A2 = r.int(5, 60), P2 = D2 * A2;
    return { stem: `The population density of ${place === "island" ? "an" : "a"} ${place} is ${D2} people per square kilometer. If the ${place} has a land area of ${A2} square kilometers, what is its population?`,
      ...nmcq(P2, [[D2 / A2, "divided instead of multiplying"], [A2 / D2, "divided the area by the density"], [D2 + A2, "added"], [P2 / 10, "lost a factor of 10"]].filter(([v]) => nice(v) && v > 0), (v) => num(rd(v, 3))), value: P2,
      expl: `Population = density x area = ${m(`${D2} \\times ${A2} = ${num(P2)}`)}.`, steps: ["Population = density times area"] };
  },
},
{
  id: "Q.rat.ratio-easy", skill: "Q.rat", fmt: "mcq", diffs: ["E"], tags: ["ratio"],
  gen(r) {
    const a = r.int(1, 9), b = r.int(2, 12); if (a === b || gcd(a, b) !== 1) return this.gen(r);
    const k = r.int(2, 15), it = r.pick([["red marbles", "blue marbles", "a jar"], ["cups of flour", "cups of milk", "a recipe"], ["boys", "girls", "a club"], ["pine trees", "oak trees", "a park"]]);
    const x = a * k, y = b * k;
    return { stem: `In ${it[2]}, the ratio of ${it[0]} to ${it[1]} is ${a} to ${b}. If there are ${y} ${it[1]}, how many ${it[0]} are there?`,
      ...nmcq(x, [[(b * y) / a, "inverted the ratio"], [y - (b - a), "subtracted the difference of the ratio terms"], [y + a, "added the ratio term"], [k, "gave the scale factor"], [x + y, "gave the total"]].filter(([v]) => nice(v) && v > 0), (v) => f2(v)), value: x,
      expl: `${m(`\\frac{${a}}{${b}} = \\frac{x}{${y}}`)}, so ${m(`x = ${x}`)}.`, steps: ["Write the ratio as a proportion", "Solve for the unknown"] };
  },
},
sprOf("Q.rat.convert-one", "Q.rat.convert-one-spr", { diffs: ["E"], tags: ["units"] }),
sprOf("Q.rat.density-ez", "Q.rat.density-spr", { diffs: ["E", "M"], tags: ["density"] }),
];

/* ======================================== Q.B (Q.pct) ======================================== */
export const Q4_PCT = [
{ // what percent a part is of a whole (type-in); fixed 2026-12-10: was an SPR copy of Q.pct.of (p% of a number)
  id: "Q.pct.of-spr", skill: "Q.pct", fmt: "spr", diffs: ["E"], tags: ["percent", "part-whole"],
  gen(r) {
    const C = r.pick([
      ["light bulbs made at a factory in one day", "bulbs", "failed the quality check", "passed the quality check"],
      ["seeds planted in a test field", "seeds", "sprouted within two weeks", "did not sprout within two weeks"],
      ["tickets sold for a music festival", "tickets", "were bought online", "were bought at the gate"],
      ["fish counted in a lake survey", "fish", "were trout", "were not trout"],
      ["emails received by a company help desk", "emails", "were answered within an hour", "took longer than an hour to answer"],
      ["voters in a town", "voters", "voted early", "did not vote early"],
      ["phone cases in a warehouse", "cases", "are black", "are not black"],
      ["trees in a forest plot", "trees", "are oaks", "are not oaks"],
      ["books in a library's collection", "books", "are hardcovers", "are paperbacks"],
      ["bricks in a shipment", "bricks", "arrived cracked", "arrived undamaged"],
      ["runners who started a marathon", "runners", "finished in under 4 hours", "did not finish in under 4 hours"],
      ["parts produced by a machine", "parts", "were within the size limits", "were outside the size limits"]]);
    const W = r.pick([200, 250, 400, 500, 600, 800, 1200, 1500, 2000, 2500, 4000, 5000, 8000, 12000, 20000, 40000, 50000, 80000, 250000, 400000, 600000, 900000]);
    let p, part;
    for (let t = 0; t < 80; t++) {
      p = r.next() < 0.75 ? r.int(2, 98) : r.int(2, 97) + 0.5;
      part = (W * p) / 100;
      if (Number.isInteger(part) && p !== 50) break;
      p = null;
    }
    if (p == null) return this.gen(r);
    const comp = r.next() < 0.3; // give the complement, ask for the part
    const given = comp ? W - part : part, ans = p;
    const stem = comp
      ? `Of the ${num(W)} ${C[0]}, ${num(given)} ${C[3]}. What percent of the ${C[1]} ${C[2]}?`
      : r.pick([
        `Of the ${num(W)} ${C[0]}, ${num(given)} ${C[2]}. What percent of the ${C[1]} ${C[2]}?`,
        `A report lists ${num(W)} ${C[0]}, and ${num(given)} of them ${C[2]}. The number that ${C[2]} is what percent of the ${C[1]} in the report?`,
        `A report lists ${num(W)} ${C[0]}. If ${num(given)} of them ${C[2]}, what percentage of the ${C[1]} ${C[2]}?`]);
    return { stem: stem.replace(/\b(are|were) (are|were)\b/, "$2"),
      accepted: [String(ans)], value: ans,
      expl: comp ? `${num(W)} - ${num(given)} = ${num(part)}; ${m(`\\frac{${part}}{${W}} \\times 100 = ${ans}`)}, so ${ans}%.` : `${m(`\\frac{${part}}{${W}} \\times 100 = ${ans}`)}, so ${ans}%.`,
      steps: comp ? ["Subtract to get the part", "Divide the part by the whole", "Multiply by 100"] : ["Divide the part by the whole", "Multiply by 100"] };
  },
},
{
  id: "Q.pct.factor", skill: "Q.pct", fmt: "mcq", diffs: ["E", "M"], tags: ["percent", "multiplier"],
  gen(r, d) {
    const p = r.int(2, 95);
    const dec = (p / 100).toFixed(2), up = (1 + p / 100).toFixed(2);
    if (d === "E") {
      const it = r.pick([["A store has", "postcards", "of the postcards show paintings"], ["A school has", "students", "of the students walk to school"], ["A farm has", "trees", "of the trees are apple trees"]]), v = r.pick(["p", "n", "s"]);
      const right = `${p}\\%`;
      return { stem: `${it[0]} ${m(v)} ${it[1]}. The expression ${m(`${dec}${v}`)} represents the number that ${it[2].replace("of the ", "").replace(/^(\w+)/, "are $1").replace("are postcards show", "show").replace("are students walk", "walk").replace("are trees are", "are")}. What percent of the ${it[1]} is that?`,
        ...tmcq(m(right), [[m(`${dec}\\%`), "did not convert the decimal to a percent"], [m(`${(p / 10)}\\%`), "moved the decimal point one place"], [m(`${p * 10}\\%`), "moved the decimal point three places"], [m(`${100 - p}\\%`), "gave the complement"]]), value: m(right),
        expl: `${dec} = ${p}/100, so the expression is ${p}% of ${m(v)}.`, steps: ["Decimal times 100 = percent"] };
    }
    const mode = r.int(0, 2);
    if (mode === 0) {
      const yr = r.int(2005, 2022);
      return { stem: `The population of a town increased by ${p}% from ${yr} to ${yr + 1}. If the ${yr + 1} population is ${m("k")} times the ${yr} population, what is the value of ${m("k")}?`,
        ...tmcq(m(up), [[m(dec), "used the percent without the original 100%"], [m(String(p / 10)), "misplaced the decimal"], [m((1 + p / 10).toFixed(1)), "misplaced the decimal in the growth"], [m(String(p)), "used the percent as a factor"]].filter(([t]) => t !== m(up))), value: m(up),
        expl: `New = old + ${p}% of old = ${m(`(1 + ${dec})`)} old, so ${m(`k = ${up}`)}.`, steps: ["Increase by p% means multiply by 1 + p/100"] };
    }
    if (mode === 1) {
      const base = r.pick([100, 200, 50, 80]);
      return { stem: `The value of ${m("z")} is ${m(up)} times ${base}. The value of ${m("z")} is what percent greater than ${base}?`,
        ...nmcq(p, [[+up * 10, "misplaced the decimal"], [p * 10, "multiplied by 1,000"], [100 + p, "gave z as a percent of the number"], [+dec, "left it as a decimal"]].filter(([v]) => v !== p), (v) => String(rd(v, 2))), value: p,
        expl: `${m(`${up} = 1 + ${dec}`)}: ${m("z")} is ${p}% greater.`, steps: ["Subtract 1 from the multiplier", "Convert to a percent"] };
    }
    const v = r.pick(["n", "q", "x"]);
    return { stem: `The expression ${m(`${up}${v}`)} represents the result of increasing the positive quantity ${m(v)} by ${m("p")}%. What is the value of ${m("p")}?`,
      ...nmcq(p, [[100 - p, "found the decrease complement"], [+dec, "left it as a decimal"], [+up * 10, "misplaced the decimal"], [100 + p, "included the original 100%"]].filter(([x]) => x !== p), (x) => String(rd(x, 2))), value: p,
      expl: `Increasing by ${m("p")}% multiplies by ${m("1 + \\frac{p}{100}")} = ${up}, so ${m(`p = ${p}`)}.`, steps: ["Multiplier = 1 + p/100", "Solve for p"] };
  },
},
{
  id: "Q.pct.factor-spr", skill: "Q.pct", fmt: "spr", diffs: ["H"], tags: ["percent", "multiplier"],
  gen(r) {
    if (r.next() < 0.5) {
      const k = r.pick([1.25, 1.6, 1.28, 1.15, 1.35, 1.45, 1.27, 1.12]), y1 = r.int(2008, 2016), y2 = y1 + r.int(2, 6);
      const p = Math.round(100 / k);
      const A = r.pick(["zebras in a park", "members of a choir", "trees in an orchard", "visitors to a museum"]);
      return { stem: `The number of ${A} in ${y2} was ${k} times the number in ${y1}. If the number in ${y1} is ${m("p")}% of the number in ${y2}, what is the value of ${m("p")}, to the nearest whole number?`,
        accepted: [String(p)], value: p, expl: `${y1} = ${m(`\\frac{1}{${k}}`)} of ${y2} ${m(`\\approx ${(1 / k).toFixed(4)}`)}, so ${m("p")} rounds to ${p}.`, steps: ["Reverse the multiplier: divide 1 by it", "Convert to a percent and round"] };
    }
    const p = r.int(101, 260), b = rd(1 + p / 100, 2);
    const A = r.pick(["audiobooks in a library", "electric cars in a city", "online orders at a shop", "subscribers to a channel"]);
    return { stem: `The number of ${A} increased by ${p}% from last year to this year. Last year the number was ${m("n")}, and this year it is ${m("bn")}, where ${m("b")} and ${m("n")} are constants. What is the value of ${m("b")}?`,
      accepted: sprAccept(b) || [String(b)], value: b, expl: `An increase of ${p}% multiplies by ${m(`1 + ${p / 100} = ${b}`)}.`, steps: ["Increase by p% means multiply by 1 + p/100"] };
  },
},
{
  id: "Q.pct.percent-of", skill: "Q.pct", fmt: "mcq", diffs: ["E"], tags: ["percent"],
  gen(r) {
    const p = r.pick([5, 10, 15, 20, 25, 30, 40, 50, 60, 75]), n = r.int(4, 90) * (p % 10 === 5 ? 20 : 10), val = (p * n) / 100;
    return { stem: `What is ${p}% of ${num(n)}?`, ...nmcq(val, [[n - val, "subtracted the percent part"], [n + val, "added the percent part"], [n / p, "divided by the percent"], [(n * p) / 10, "misplaced the decimal"], [val / 2, "halved"]].filter(([v]) => nice(v) && v > 0), (v) => num(rd(v, 2))), value: val,
      expl: `${m(`${p / 100} \\times ${num(n).replace(",", "{,}")} = ${val}`)}.`, steps: ["Convert the percent to a decimal", "Multiply"] };
  },
},
{
  id: "Q.pct.sale", skill: "Q.pct", fmt: "mcq", diffs: ["E", "M"], tags: ["percent", "increase-decrease", "context"],
  gen(r, d) {
    if (d === "M") {
      const n = r.int(10, 90), p = r.pick([20, 40, 60, 80, 120, 150]), val = n * (1 + p / 100);
      if (!Number.isInteger(val)) return this.gen(r, d);
      const who = r.pick([["Last year a garden had", "plants", "This year the number of plants is"], ["Last month a shelter cared for", "dogs", "This month the number is"], ["Last season a team scored", "goals", "This season the number of goals is"]]);
      return { stem: `${who[0]} ${n} ${who[1]}. ${who[2]} ${p}% greater than last ${who[0].split(" ")[1]}. How many ${who[1]} is that?`,
        ...nmcq(val, [[n * p / 100, "gave only the increase"], [n + p, "added the percent as a number"], [n * (1 - p / 100), "decreased instead"], [n * p / 10, "misplaced the decimal"]].filter(([v]) => nice(v) && v > 0 && v !== val), (v) => f2(v)), value: val,
        expl: `${m(`${n}(1 + ${p / 100}) = ${val}`)}.`, steps: ["Multiply by 1 + p/100"] };
    }
    if (r.next() < 0.5) {
      const p = r.pick([10, 15, 20, 25, 30, 40]), P = r.int(4, 30) * 10, sale = P * (1 - p / 100);
      const it = r.pick(["jacket", "lamp", "backpack", "pair of shoes"]);
      return { stem: `During a sale, every price in a store is reduced by ${p}%. What is the sale price of a ${it} whose original price is ${money(P)}?`,
        ...tmcq(money(sale), [[money((P * p) / 100), "gave the discount, not the sale price"], [money(P - p), "subtracted the percent as dollars"], [money(P * (1 + p / 100)), "increased the price"], [money(P / (1 + p / 100) > 0 ? Math.round(P / (1 + p / 100) * 100) / 100 : 1), "divided by 1 + p/100"]].filter(([t]) => t !== money(sale))), value: money(sale),
        expl: `${m(`${P}(1 - ${p / 100}) = ${sale}`)}.`, steps: ["Multiply by 1 - p/100"] };
    }
    const t = r.pick([4, 5, 6, 8]), P = r.int(10, 80), tot = Math.round(P * (1 + t / 100) * 100) / 100;
    return { stem: `A shirt costs ${money(P)} before a ${t}% sales tax is added. What is the total cost of the shirt, including the tax?`,
      ...tmcq(money(tot), [[money(P + t / 100), "added the tax rate as cents"], [money(P + t), "added the tax rate as dollars"], [money(Math.round(P * t) / 100), "gave the tax only"], [money(P + t / 10), "added a tenth of the rate"]].filter(([x]) => x !== money(tot))), value: money(tot),
      expl: `Tax = ${m(`${t / 100} \\times ${P} = ${rd(P * t / 100, 2)}`)}; total ${money(tot)}.`, steps: ["Find the tax", "Add it to the price"] };
  },
},
sprOf("Q.pct.sale", "Q.pct.sale-spr", { diffs: ["E", "M"], tags: ["percent"] }),
];

/* ======================================== Q.C (Q.one) ======================================== */
const BARCTX = [
  ["The bar graph shows the number of students in each of four after-school clubs.", ["chess", "drama", "robotics", "art", "music"], "Number of students", "Club", "students"],
  ["The bar graph shows how many animals of each kind live in a wildlife sanctuary.", ["otters", "foxes", "owls", "deer", "hawks"], "Number of animals", "Animal", "animals"],
  ["The bar graph shows the number of books a library lent in each genre last week.", ["mystery", "history", "science", "poetry", "fantasy"], "Number of books", "Genre", "books"],
];
const valTbl = (head, labs, vals) => table(head, labs.map((l, i) => [l, `${vals[i]}`]));
export const Q4_ONE = [
{
  id: "Q.one.bar-read", skill: "Q.one", fmt: "mcq", diffs: ["E"], tags: ["bar-graph", "read"],
  gen(r) {
    const C = r.pick(BARCTX), n = r.int(4, 5), labs = r.sample(C[1], n), step = r.pick([5, 10]), vals = labs.map(() => step * r.int(1, 9));
    if (new Set(vals).size < n) return this.gen(r);
    const ymax = Math.max(...vals) + step, fig = bars(labs, vals, ymax, step, C[3], C[2]);
    const [i, j] = r.sample([...Array(n).keys()], 2), hi = vals[i] > vals[j] ? i : j, lo = hi === i ? j : i;
    const diff = vals[hi] - vals[lo];
    return { passage: fig, stem: `${C[0].replace("four", n === 4 ? "four" : "five")} How many more ${C[4]} are in the ${labs[hi]} category than in the ${labs[lo]} category?`,
      ...nmcq(diff, [[vals[hi], "gave one bar's height"], [vals[lo], "gave the other bar's height"], [vals[hi] + vals[lo], "added the bars"], [diff + step, "misread a bar by one gridline"], [diff - step > 0 ? diff - step : null, "misread a bar by one gridline"]]), value: diff,
      expl: `${labs[hi]}: ${vals[hi]}; ${labs[lo]}: ${vals[lo]}; difference ${diff}.`, steps: ["Read both bar heights", "Subtract"] };
  },
},
{
  id: "Q.one.bar-read-spr", skill: "Q.one", fmt: "spr", diffs: ["E"], tags: ["bar-graph", "read"],
  gen(r) {
    const vals = Array.from({ length: 6 }, () => r.int(1, 12)), labs = vals.map((_, i) => String(i + 1)), q = r.int(1, 6);
    const fig = bars(labs, vals, Math.max(...vals) + 1, 1, "Data value", "Frequency");
    const ask = r.next() < 0.5;
    const val = ask ? vals[q - 1] : vals.reduce((a, b) => a + b, 0);
    return { passage: fig, stem: ask ? `The bar graph shows the frequency of each value in a data set. What is the frequency of the data value ${q}?` : `The bar graph shows the frequency of each value in a data set. How many values are in the data set?`,
      accepted: [String(val)], value: val, expl: ask ? `The bar above ${q} reaches ${val}.` : `Add the bar heights: ${vals.join(" + ")} = ${val}.`, steps: [ask ? "Read the bar height" : "Add all bar heights"] };
  },
},
{
  id: "Q.one.add-value", skill: "Q.one", fmt: "mcq", diffs: ["E", "H"], tags: ["mean", "median", "effect-of-change"],
  gen(r, d) {
    if (d === "E") {
      const n = 5, vals = Array.from({ length: n }, () => r.int(120, 160)), mu = mean(vals), add = r.next() < 0.5 ? r.int(90, Math.floor(mu) - 5) : r.int(Math.ceil(mu) + 5, 200);
      const labs = ["A", "B", "C", "D", "E"], C = r.pick([["Nest", "Number of eggs", "five turtle nests", "nest"], ["Hive", "Number of bees (hundreds)", "five beehives", "hive"], ["Tree", "Number of apples", "five apple trees", "tree"]]);
      const S = ["The mean of the original data set is greater than the mean of the new data set.", "The mean of the original data set is less than the mean of the new data set.", "The means of the two data sets are equal.", "There is not enough information to compare the means."];
      const right = add < mu ? S[0] : S[1];
      return { passage: valTbl([C[0], C[1]], labs, vals), stem: `The table shows a data set from ${C[2]}. A sixth ${C[3]} with a value of ${add} is added to make a new data set. Which of the following correctly compares the means of the two data sets?`,
        ...tmcq(right, S.filter((t) => t !== right).map((t) => [t, t === S[3] ? "thought the new mean can't be found" : "compared the new value with the wrong center"])), value: right,
        expl: `The original mean is ${rd(mu, 2)}. Adding a value ${add < mu ? "below" : "above"} the mean ${add < mu ? "lowers" : "raises"} the mean.`, steps: ["Compare the added value with the original mean"] };
    }
    const lo = r.int(10, 20), xs = Array.from({ length: 8 }, (_, i) => lo + i), fq = xs.map(() => r.int(3, 13)), N = fq.reduce((a, b) => a + b, 0);
    const data = xs.flatMap((x, i) => Array(fq[i]).fill(x)), high = r.next() < 0.6, out = high ? lo + r.int(20, 30) : r.int(1, lo - 6);
    const m0 = median(data), m1 = median([...data, out]), mu0 = mean(data), mu1 = mean([...data, out]);
    const cmp = (a, b) => (a > b + 1e-9 ? "greater than" : a < b - 1e-9 ? "less than" : "equal to");
    const st = (mc, md) => `The mean of the new data set is ${mc} the mean of the original data set, and the median of the new data set is ${md} the median of the original data set.`;
    const right = st(cmp(mu1, mu0), cmp(m1, m0));
    const all = ["greater than", "less than", "equal to"].flatMap((a) => ["greater than", "equal to", "less than"].map((b) => st(a, b)));
    return { passage: table(["Weight (pounds)", "Frequency"], xs.map((x, i) => [x, fq[i]])), stem: `The frequency table summarizes the weights, rounded to the nearest pound, of ${N} tortoises. A weight of ${out} pounds is added to make a new data set of ${N + 1} weights. Which statement best compares the mean and median of the new data set with those of the original data set?`,
      ...tmcq(right, all.filter((t) => t !== right).map((t) => [t, (high ? /mean of the new data set is (less|equal)/ : /mean of the new data set is (greater|equal)/).test(t) ? `missed that a very ${high ? "large" : "small"} value ${high ? "raises" : "lowers"} the mean` : "assumed the median moves like the mean (or not at all)"])), value: right,
      expl: `A value far ${high ? "above" : "below"} the others ${high ? "raises" : "lowers"} the mean (${rd(mu0, 2)} to ${rd(mu1, 2)}). ${m0 === m1 ? `The median stays ${m0}: adding one value moves the middle position only half a place, and the values there are equal.` : `The median moves from ${m0} to ${m1}.`}`, steps: ["An extreme value pulls the mean", "Locate the middle value before and after"] };
  },
},
{
  id: "Q.one.mean-list", skill: "Q.one", fmt: "spr", diffs: ["E", "M"], tags: ["mean", "list"],
  gen(r, d) {
    const n = d === "E" ? r.int(6, 10) : 5, big = d === "M";
    const C = big ? r.pick([["The list gives the mass, in grams, of 5 rabbits.", "mass, in grams,"], ["The list gives the length, in millimeters, of 5 fossils.", "length, in millimeters,"], ["The list gives the price, in dollars, of 5 used cars.", "price, in dollars,"]]) : r.pick([["Each value in the data set is the height, in centimeters, of a seedling.", "height, in centimeters, of these seedlings"], ["Each value in the data set is the number of minutes a student read one evening.", "number of minutes read by these students"]]);
    let vals;
    for (let t = 0; t < 50; t++) {
      vals = big ? Array.from({ length: n }, () => r.pick([3, 4, 5]) * 1000 + r.int(1, 9) * 10) : Array.from({ length: n }, () => r.int(1, 25));
      if (Number.isInteger(mean(vals)) && String(mean(vals)).length <= 5) break;
    }
    const mu = mean(vals);
    if (!Number.isInteger(mu)) return this.gen(r, d);
    return { stem: `${C[0]}<br>${big ? vals.map((v) => m(num(v).replace(",", "{,}"))).join("; ") : vals.map((v) => m(v)).join(", ")}<br>What is the mean ${C[1]}${big ? " of these 5 values" : ""}?`,
      accepted: [String(mu)], value: mu, expl: `Sum ${num(vals.reduce((a, b) => a + b, 0))}, divided by ${n}: ${num(mu)}.`, steps: ["Add the values", "Divide by how many there are"] };
  },
},
{
  id: "Q.one.table-mean", skill: "Q.one", fmt: "mcq", diffs: ["E"], tags: ["mean", "table"],
  gen(r) {
    const n = r.int(3, 5), C = r.pick([["Litter", "Number of piglets", "piglets per litter", (n) => `the number of piglets in each of a pig's last ${n} litters`], ["Task", "Time (minutes)", "minutes per task", (n) => `the time, in minutes, needed for each of the ${n} tasks in a project`], ["Game", "Points scored", "points per game", (n) => `the number of points a player scored in each of ${n} recent games`]]);
    let vals; for (let t = 0; t < 40; t++) { vals = Array.from({ length: n }, () => r.int(2, 20)); if (Number.isInteger(mean(vals)) && new Set(vals).size > 1) break; }
    const mu = mean(vals); if (!Number.isInteger(mu)) return this.gen(r);
    const labs = vals.map((_, i) => ["I", "II", "III", "IV", "V"][i]);
    return { passage: table([C[0], C[1]], labs.map((l, i) => [l, vals[i]])), stem: `The table shows ${C[3](n)}. What is the mean number of ${C[2]}?`,
      ...nmcq(mu, [[median(vals), "gave the median"], [Math.max(...vals) - Math.min(...vals), "gave the range"], [vals.reduce((a, b) => a + b, 0), "gave the total"], [Math.max(...vals), "gave the largest value"], [mu + 1, "slip"]]), value: mu,
      expl: `${m(`\\frac{${vals.join(" + ")}}{${n}} = ${mu}`)}.`, steps: ["Add the values", "Divide by the number of rows"] };
  },
},
{ // read a count from a frequency table (type-in); fixed 2026-12-10: was an SPR copy of Q.one.read (bar graphs, range)
  id: "Q.one.read-spr", skill: "Q.one", fmt: "spr", diffs: ["E"], tags: ["table", "frequency-table", "read"],
  gen(r) {
    const C = r.pick([
      { noun: "used cars on a dealer's lot", sh: "cars", col: "Age of car (years)", lab: ["0 to 2", "3 to 5", "6 to 8", "9 to 11", "12 or more"], unit: "years old", kind: "int", lo: 0, step: 3 },
      { noun: "apartments in a building", sh: "apartments", col: "Number of bedrooms", lab: ["0", "1", "2", "3", "4"], unit: "bedrooms", kind: "count" },
      { noun: "students in a club", sh: "students", col: "Number of siblings", lab: ["0", "1", "2", "3", "4"], unit: "siblings", kind: "count" },
      { noun: "tomato plants in a garden", sh: "plants", col: "Height (inches)", lab: ["10 to 19", "20 to 29", "30 to 39", "40 to 49", "50 to 59"], unit: "inches tall", kind: "int", lo: 10, step: 10 },
      { noun: "marbles in a bag", sh: "marbles", col: "Color", lab: ["Red", "Blue", "Green", "Yellow", "White"], kind: "cat", say: (l) => l.toLowerCase() },
      { noun: "tiles in a box", sh: "tiles", col: "Shape", lab: ["Square", "Hexagon", "Triangle", "Octagon"], kind: "cat", say: (l) => l.toLowerCase() + "s" },
      { noun: "phone calls to a store in one week", sh: "calls", col: "Length of call (minutes)", lab: ["0 to 4", "5 to 9", "10 to 14", "15 to 19", "20 to 24"], unit: "minutes long", kind: "int", lo: 0, step: 5 },
      { noun: "families surveyed in a town", sh: "families", col: "Number of pets", lab: ["0", "1", "2", "3", "4"], unit: "pets", kind: "count" },
      { noun: "trees planted in a park", sh: "trees", col: "Type of tree", lab: ["Maple", "Pine", "Birch", "Cedar", "Elm"], kind: "cat", say: (l) => l.toLowerCase() + " trees" },
      { noun: "packages shipped from a warehouse", sh: "packages", col: "Weight (pounds)", lab: ["1 to 5", "6 to 10", "11 to 15", "16 to 20", "21 to 25"], unit: "pounds", kind: "int", lo: 1, step: 5 }]);
    const k = C.lab.length, f = Array.from({ length: k }, () => r.int(2, 30)), N = f.reduce((a, b) => a + b, 0);
    const pas = table([C.col, "Frequency"], C.lab.map((l, i) => [l, f[i]]));
    const intro = r.pick([`The table shows the distribution of ${N} ${C.noun}.`, `The frequency table summarizes ${N} ${C.noun}.`, `In the table shown, ${N} ${C.noun} are grouped by ${C.col.replace(/ \(.*\)$/, "").toLowerCase()}.`]);
    let stem, ans, ex;
    const mode = C.kind === "cat" ? (r.next() < 0.6 ? "one" : "notone") : r.pick(["one", "atleast", "fewer"]);
    if (mode === "one") {
      const i = r.int(0, k - 1); ans = f[i];
      stem = C.kind === "cat" ? `How many of the ${C.sh} are ${C.say(C.lab[i])}?` : C.kind === "count" ? `How many of the ${C.sh} have exactly ${C.lab[i]} ${C.unit}?` : `How many of the ${C.sh} are ${C.lab[i]} ${C.unit}?`;
      ex = `Read the row ${C.lab[i]}: ${ans}.`;
      if (C.kind === "count" && C.lab[i] === "1") stem = stem.replace(`1 ${C.unit}`, `1 ${C.unit.replace(/s$/, "")}`);
      if (C.kind === "count" && C.lab[i] === "0") stem = stem.replace(`exactly 0 ${C.unit}`, `no ${C.unit}`);
    } else if (mode === "notone") {
      const i = r.int(0, k - 1); ans = N - f[i];
      stem = `How many of the ${C.sh} are not ${C.say(C.lab[i])}?`;
      ex = `${N} - ${f[i]} = ${ans} (or add the other rows).`;
    } else {
      const i = r.int(C.kind === "count" && mode === "fewer" ? 2 : 1, k - 2), lo = C.kind === "count" ? C.lab[i] : C.lab[i].split(" ")[0];
      if (mode === "atleast") { ans = f.slice(i).reduce((a, b) => a + b, 0); stem = `How many of the ${C.sh} ${C.kind === "count" ? `have ${lo} or more ${C.unit}` : `are at least ${lo} ${C.unit}`}?`; ex = `Add the rows from ${C.lab[i]} up: ${f.slice(i).join(" + ")} = ${ans}.`; }
      else { ans = f.slice(0, i).reduce((a, b) => a + b, 0); stem = `How many of the ${C.sh} ${C.kind === "count" ? `have fewer than ${lo} ${C.unit}` : `are less than ${lo} ${C.unit}`}?`; ex = `Add the rows below ${C.lab[i]}: ${f.slice(0, i).join(" + ")} = ${ans}.`; }
    }
    return { passage: pas, stem: `${intro} ${stem}`, accepted: [String(ans)], value: ans, expl: ex,
      steps: mode === "one" ? ["Find the row", "Read its frequency"] : ["Pick the rows that match", "Add their frequencies"] };
  },
},
{
  id: "Q.one.median-diff", skill: "Q.one", fmt: "spr", diffs: ["M", "H"], tags: ["median", "frequency-table", "compare"],
  gen(r, d) {
    const xs = Array.from({ length: 9 }, (_, i) => i + 2);
    const mk = () => xs.map(() => (r.next() < 0.35 ? 0 : r.int(1, 4)));
    const A = mk(), B = mk(), dA = xs.flatMap((x, i) => Array(A[i]).fill(x)), dB = xs.flatMap((x, i) => Array(B[i]).fill(x));
    if (dA.length < 5 || dB.length < 5) return this.gen(r, d);
    const mA = median(dA), mB = median(dB), diff = mB - mA;
    if (diff <= 0 || !sprAccept(diff)) return this.gen(r, d);
    return { passage: table(["Score", "Group A", "Group B"], [...xs.map((x, i) => [x, A[i], B[i]]), ["Total", dA.length, dB.length]]), stem: `A game gives each player a whole-number score from 2 through 10. The table shows how many players in group A and in group B earned each score. The median score for group B is how much greater than the median score for group A?`,
      accepted: sprAccept(diff), value: diff, expl: `Group A has ${dA.length} scores; its median is ${mA}. Group B has ${dB.length}; its median is ${mB}. Difference ${diff}.`, steps: ["Find the middle position of each group", "Count down the frequency column to it", "Subtract"] };
  },
},
];

/* ======================================== Q.D (Q.two) ======================================== */
export const Q4_TWO = [
{
  id: "Q.two.fit-eq-easy", skill: "Q.two", fmt: "mcq", diffs: ["E"], tags: ["scatterplot", "line-of-best-fit"],
  gen(r) {
    const b = r.int(1, 8) * 5, mm = r.pick([1, 2, 3, -1, -2, -3]) * r.pick([1, 2]), xs = Array.from({ length: 10 }, (_, i) => i + 1);
    const ys = xs.map((x) => b + mm * x + r.int(-3, 3));
    if (ys.some((y) => y < 0)) return this.gen(r);
    const fig = scatter({ pts: xs.map((x, i) => [x, ys[i]]), xmax: 11, ymax: Math.ceil((Math.max(...ys, b + 11 * mm) + 5) / 10) * 10, xstep: 1, ystep: 5, line: [mm, b], xlabel: "x", ylabel: "y" });
    const right = `y = ${lin(mm, b)}`;
    const w = [[`y = ${lin(-mm, b)}`, "slope sign wrong (check rising vs falling)"], [`y = ${lin(b, mm)}`, "swapped slope and intercept"], [`y = ${lin(mm, -b)}`, "intercept sign wrong"], [`y = ${lin(-mm, -b)}`, "both signs wrong"]];
    return { passage: fig, stem: `The scatterplot shows the relationship between two variables, ${m("x")} and ${m("y")}, with a line of best fit. Which equation could represent the line of best fit?`,
      ...tmcq(m(right), w.map(([t, y]) => [m(t), y])), value: m(right), expl: `The line ${mm > 0 ? "rises" : "falls"} (slope ${mm > 0 ? "positive" : "negative"}) and crosses the ${m("y")}-axis at about ${b}.`, steps: ["Is the line rising or falling?", "Where does it cross the y-axis?"] };
  },
},
{
  id: "Q.two.classify", skill: "Q.two", fmt: "mcq", diffs: ["M", "H"], tags: ["linear-vs-exponential"],
  gen(r, d) {
    const S = ["Increasing linear", "Decreasing linear", "Increasing exponential", "Decreasing exponential"];
    let right, stem, expl;
    if (d === "H") {   // "percent OF x" is linear; "percent of the previous value" is exponential
      const mode = r.int(0, 3), p = r.int(101, 350), q = r.int(20, 95), c = r.int(2, 9) * 100;
      const ask = "Which of the following could describe this function?";
      if (mode === 0) {
        const pc = r.next() < 0.6 ? p : q;
        stem = `For ${m("x > 0")}, the function ${m("f")} is defined so that ${m("f(x)")} is equal to ${pc}% of ${m("x")}. ${ask}`;
        expl = `${m(`f(x) = ${pc / 100}x`)}: a line through the origin with positive slope, so increasing linear (a percent OF x is not a percent change applied repeatedly).`;
      } else if (mode === 1) {
        stem = `For ${m("0 < x < 100")}, the function ${m("f")} is defined so that ${m("f(x)")} is equal to ${c} minus ${q}% of ${m("x")}. ${ask}`;
        expl = `${m(`f(x) = ${c} - ${q / 100}x`)}: a line with negative slope, so decreasing linear.`;
      } else {
        const pc = mode === 2 ? p : q;
        stem = `The function ${m("f")} is defined for each positive integer ${m("x")} so that ${m("f(x)")} is equal to ${pc}% of ${m("f(x - 1)")}, and ${m(`f(0) = ${c}`)}. ${ask}`;
        expl = `Each value is ${pc / 100} times the one before, so ${m(`f(x) = ${c}(${pc / 100})^{x}`)}: ${mode === 2 ? "a factor greater than 1, increasing exponential" : "a factor between 0 and 1, decreasing exponential"}.`;
      }
      right = S[[0, 1, 2, 3][mode]];
    } else {
      const k = r.int(2, 9), mode = r.int(0, 3), unit = r.pick(["month", "year", "week"]), [thing, thing2] = r.pick([["the number of members of a club", "the number of members of the club"], ["the value of an investment", "the value of the investment"], ["the number of fish in a pond", "the number of fish in the pond"], ["the amount of water in a reservoir", "the amount of water in the reservoir"]]);
      const txt = [`${thing} increases by ${k * 10} each ${unit}`, `${thing} decreases by ${k * 10} each ${unit}`, `${thing} increases by ${k}% each ${unit}`, `${thing} decreases by ${k}% each ${unit}`][mode];
      right = S[mode]; stem = `Suppose ${txt}. Which of the following best describes the relationship between time and ${thing2}?`;
      expl = mode < 2 ? "A constant amount each period is a linear change." : "A constant percent each period is an exponential change.";
    }
    return { stem, ...tmcq(right, S.filter((t) => t !== right).map((t) => [t, /exponential/.test(t) !== /exponential/.test(right) ? "confused a constant amount with a constant percent" : "got the direction wrong"])), value: right, expl, steps: ["Same amount each step: linear; same percent each step: exponential", "Check the direction"] };
  },
},
];

/* ======================================== Q.E (Q.prob) ======================================== */
export const Q4_PROB = [
{
  id: "Q.prob.simple-m", skill: "Q.prob", fmt: "spr", diffs: ["M"], tags: ["probability", "complement"],
  gen(r) {
    const n = [r.int(3, 20), r.int(3, 20), r.int(3, 20)], col = r.sample(["red", "blue", "green", "yellow", "white"], 3), T = n[0] + n[1] + n[2];
    const mode = r.int(0, 1);
    const num0 = mode ? n[0] + n[1] : T - n[2];
    const ask = mode ? `either ${col[0]} or ${col[1]}` : `not ${col[2]}`;
    if (!fracFits(num0, T)) return this.gen(r);
    return { stem: `A bag contains ${n[0]} ${col[0]} beads, ${n[1]} ${col[1]} beads, and ${n[2]} ${col[2]} beads. If one bead is chosen at random, what is the probability that it is ${ask}? (Express your answer as a decimal or fraction, not as a percent.)`,
      accepted: fracAccept(num0, T), value: num0 / T, expl: `${num0} of the ${T} beads qualify: ${m(`\\frac{${num0}}{${T}}`)}.`, steps: ["Count the favorable beads", "Divide by the total"] };
  },
},
{
  id: "Q.prob.find-count", skill: "Q.prob", fmt: "mcq", diffs: ["E", "H"], tags: ["two-way-table", "count"],
  gen(r, d) {
    if (d === "E") {
      const a = r.int(150, 400), b = r.int(100, 350), c = r.int(150, 400), dd = r.int(100, 350), T = a + b + c + dd;
      const g = r.pick([["Male", "Female", "Plays a sport", "Does not play a sport", "male", "do not play a sport"], ["Grade 9", "Grade 10", "Owns a bike", "Does not own a bike", "grade 10", "do not own a bike"]]);
      return { passage: table(["", g[0], g[1], "Total"], [[g[2], a, c, a + c], [g[3], "?", dd, ""], ["Total", a + b, c + dd, num(T)]].map((row) => row.map(String))), stem: `A survey of ${num(T)} students recorded the responses shown. How many ${g[4]}-column students responded that they ${g[5]}? (The missing entry is shown as ?.)`.replace(`${g[4]}-column students`, g[4] === "male" ? "male students" : "grade 9 students"),
        ...nmcq(b, [[a + b, "gave the column total"], [a, "gave the other cell"], [T - a, "subtracted from the grand total"], [dd, "read the wrong column"], [T - (a + c), "gave the row total"]]), value: b,
        expl: `Column total ${a + b} minus ${a} = ${b}.`, steps: ["Use the column total", "Subtract the known cell"] };
    }
    const cols = ["A", "B", "AB", "O"], pos = cols.map(() => r.int(2, 40)), neg = cols.map(() => r.int(1, 9)), j = 3;
    const x = neg[j], negOther = neg.slice(0, 3).reduce((s, v) => s + v, 0), negT = negOther + x;
    const pr = fr(x, negT);
    if (!fracFits(pr[0], pr[1]) || pr[1] === 1) return this.gen(r, d);
    return { passage: table(["Rhesus factor", ...cols], [["+", ...pos], ["\u2212", ...neg.slice(0, 3), m("x")]].map((row) => row.map(String))), stem: `The table shows the blood type and rhesus factor of a group of people. If one of the rhesus-negative people is chosen at random, the probability that the person has type O blood is ${m(ftex(pr))}. What is the value of ${m("x")}?`,
      ...nmcq(x, [[pr[0], "used the numerator of the probability"], [Math.round((pr[0] / pr[1]) * (negOther + pos.reduce((a, b) => a + b, 0))), "used everyone as the total"], [x + 1, "slip"], [negOther, "gave the other negatives"], [pos[3], "read the positive row"]].filter(([v]) => v > 0)), value: x,
      expl: `${m(`\\frac{x}{${negOther} + x} = ${ftex(pr)}`)}, so ${m(`x = ${x}`)}.`, steps: ["Write the conditional probability with x", "Solve the proportion"] };
  },
},
];

/* ======================================== Q.F (Q.inf) ======================================== */
export const Q4_INF = [
{
  id: "Q.inf.moe-m", skill: "Q.inf", fmt: "mcq", diffs: ["M"], tags: ["margin-of-error", "interpret"],
  gen(r) {
    const N = r.int(10, 60) * 1000, p = r.int(15, 70), e = r.int(2, 6), n = r.int(3, 12) * 100;
    const lo = Math.round((N * (p - e)) / 100), hi = Math.round((N * (p + e)) / 100);
    const who0 = r.pick([["households in a town", "own a pet", "households in the town"], ["registered voters in a county", "support a new library", "registered voters in the county"], ["employees of a large company", "commute by train", "employees of the company"]]);
    const who = [who0[2], who0[1]];   // conclusions refer back: "the county", not "a county"
    const right = `It is plausible that between ${num(lo)} and ${num(hi)} of the ${who[0]} ${who[1]}.`;
    const w = [[`Exactly ${num(Math.round((N * p) / 100))} of the ${who[0]} ${who[1]}.`, "treated the estimate as exact"], [`It is plausible that between ${num(Math.round((N * (p - 2 * e)) / 100))} and ${num(Math.round((N * (p + 2 * e)) / 100))} of the ${who[0]} ${who[1]}.`, "doubled the margin of error"], [`It is plausible that between ${num(Math.round((n * (p - e)) / 100))} and ${num(Math.round((n * (p + e)) / 100))} of the ${who[0]} ${who[1]}.`, "applied the interval to the sample size, not the population"], [`About ${e}% of the responses in the sample were recorded incorrectly.`, "read the margin of error as a rate of mistakes"]];
    return { stem: `A random sample of ${n} of the ${num(N)} ${who0[0]} found that ${p}% ${who[1]}, with an associated margin of error of ${e}%. Which conclusion is best supported?`,
      ...tmcq(right, w), value: right, expl: `Plausible population percents: ${p - e}% to ${p + e}%. Of ${num(N)}, that is ${num(lo)} to ${num(hi)}.`, steps: ["Find the interval estimate +/- margin", "Apply it to the population size"] };
  },
},
{
  id: "Q.inf.sample-size", skill: "Q.inf", fmt: "mcq", diffs: ["M", "H"], tags: ["margin-of-error", "sample-size"],
  gen(r, d) {
    const n1 = r.int(5, 30) * 10, n2 = n1 * r.pick([2, 3, 4]), use2 = r.next() < 0.5;
    const topic = r.pick(["the average number of minutes members of a gym exercise each visit", "the average amount students at a college spend on books each term", "the average number of hours drivers in a city spend commuting each week"]);
    const S = ["The margin of error would be smaller.", "The margin of error would be larger.", "The estimated average would be smaller.", "The estimated average would be larger."];
    const right = use2 ? S[0] : S[1];
    return { stem: `A researcher will estimate ${topic}, reporting the estimate with a margin of error. She is choosing between random samples of ${n1} and ${n2} people from the same population. What is the most likely effect of using the ${use2 ? "larger" : "smaller"} sample instead of the ${use2 ? "smaller" : "larger"} one?`,
      ...tmcq(right, S.filter((t) => t !== right).map((t) => [t, /estimated/.test(t) ? "thought sample size shifts the estimate in one direction" : "reversed the size-margin relationship"])), value: right,
      expl: `Larger random samples give smaller margins of error; the estimate itself is not pushed up or down.`, steps: ["Bigger sample, smaller margin of error"] };
  },
},
{
  id: "Q.inf.moe-interval", skill: "Q.inf", fmt: "mcq", diffs: ["M"], tags: ["margin-of-error", "interval"],
  gen(r) {
    if (r.next() < 0.5) {
      const mu = r.int(1000, 3000) / 100, e = r.int(20, 120) / 100, lo = rd(mu - e, 2), hi = rd(mu + e, 2);
      const thing = r.pick([["length, in millimeters, of a species of beetle", "millimeters"], ["mass, in grams, of eggs from a farm", "grams"], ["height, in centimeters, of seedlings in a greenhouse", "centimeters"]]);
      return { stem: `Researchers measured a random sample and found a sample mean ${thing[0]} of ${mu.toFixed(2)}. Using the sample mean and margin of error, they estimated that the population mean is between ${lo.toFixed(2)} and ${hi.toFixed(2)} ${thing[1]}. What is the margin of error, in ${thing[1]}?`,
        ...nmcq(e, [[2 * e, "gave the width of the interval"], [lo, "gave the lower bound"], [mu, "gave the sample mean"], [3 * e, "slip"]], (v) => v.toFixed(2)), value: e,
        expl: `The interval is the mean plus or minus the margin: ${m(`${hi.toFixed(2)} - ${mu.toFixed(2)} = ${e.toFixed(2)}`)}.`, steps: ["Margin = upper bound minus the estimate (half the width)"] };
    }
    const p = r.int(20, 70), e = r.int(3, 10);
    return { stem: `A school surveyed 100 randomly selected students; ${p}% said they would join a new robotics club. Based on the sample and the margin of error, the school expects that between ${p - e}% and ${p + e}% of all its students would join. What is the margin of error?`,
      ...nmcq(e, [[2 * e, "gave the width of the interval"], [p, "gave the estimate"], [p - e, "gave the lower bound"], [0, "thought there is no error"]], (v) => `${v}%`), value: e,
      expl: `${p + e}% - ${p}% = ${e}%.`, steps: ["Margin = half the width of the interval"] };
  },
},
];

/* ======================================== Q.G (Q.stat) ======================================== */
export const Q4_STAT = [
{
  id: "Q.stat.generalize-table", skill: "Q.stat", fmt: "mcq", diffs: ["H"], tags: ["generalize", "sampling", "table"],
  gen(r) {
    const C = r.pick([
      { pop: "trivia teams in the league", pop0: "trivia teams in a regional league", sub: "that practiced at least 3 hours per week", meas: "points scored per round", rel: "weekly practice time and points scored per round", who: "teams", lo: "Fewer than 15 points", hi: "15 or more points" },
      { pop: "second-year piano students at the music school", pop0: "second-year piano students at a music school", sub: "that practiced at least 50 minutes each week", meas: "recital accuracy", rel: "weekly practice time and the percent of correct notes played at a recital", who: "students", lo: "Below 90% correct", hi: "90% or more correct" },
      { pop: "community gardens in the state", pop0: "community gardens in a certain state", sub: "that were watered at least twice a week", meas: "harvest", rel: "how often a garden is watered and the weight of vegetables it produces", who: "gardens", lo: "Under 200 pounds", hi: "200 pounds or more" },
    ]);
    const n = r.int(50, 90), k = n - r.int(5, 20);
    const a = r.int(5, 20), b = k - a;
    const right = `All ${C.pop} ${C.sub}`;
    const w = [[`All ${C.pop}`, "generalized beyond the subgroup the table describes"], [`The ${n} ${C.who} in the sample`, "did not generalize at all"], [`The ${k} ${C.who} in the sample ${C.sub}`, "limited the conclusion to the sample"], [`All ${C.who} everywhere ${C.sub}`, "went beyond the population sampled"]];
    return { passage: table(["", C.lo, C.hi, "Total"], [[`Sampled ${C.who} ${C.sub}`, a, b, k]]), stem: `A researcher studied the relationship between ${C.rel}. She selected ${n} ${C.who} at random from all ${C.pop0}. The table shows results for the ${k} ${C.who} in the sample ${C.sub}. To which of the following groups can the results for these ${k} ${C.who} be generalized?`,
      ...tmcq(right, w), value: right, expl: `The sample was random from all ${C.pop}, and the table covers only those ${C.sub}; so the results extend to all ${C.pop} ${C.sub}.`, steps: ["Who was randomly sampled?", "Which subgroup does the table describe?", "Generalize to that subgroup of the population"] };
  },
},
];

for (const A of [Q4_RAT, Q4_PCT, Q4_ONE, Q4_TWO, Q4_PROB, Q4_INF, Q4_STAT]) A.forEach((t, i) => { A[i] = retry(t); });
