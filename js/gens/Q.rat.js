// Ratios, rates, proportional relationships, and units.
// Survey patterns (pattern study only, no CB text reused):
//  E: rate x time, distance / rate, single-step unit conversion, simplify a ratio, cost / unit price
//  M: two-step conversion chains, rate conversion (ft/s -> yd/s), a:b = p:q solve, density, per-area rates
//  H: area/volume conversions (square the factor), m/s -> km/h, density with geometry, scale-model expressions
import { fr, ftex, m, num, money, gcd } from "./lib.js";
import { nmcq, tmcq, table, rd } from "./Q.svg.js";

import { Q4_RAT } from "./gaps4-q.js";
// [big, small, factor, bigPlural, smallPlural]
const U1 = [
  ["yard", "foot", 3, "yards", "feet"], ["foot", "inch", 12, "feet", "inches"], ["meter", "centimeter", 100, "meters", "centimeters"],
  ["centimeter", "millimeter", 10, "centimeters", "millimeters"], ["meter", "decimeter", 10, "meters", "decimeters"],
  ["kilogram", "gram", 1000, "kilograms", "grams"], ["gallon", "quart", 4, "gallons", "quarts"], ["hour", "minute", 60, "hours", "minutes"],
  ["minute", "second", 60, "minutes", "seconds"], ["kilometer", "meter", 1000, "kilometers", "meters"], ["cup", "fluid ounce", 8, "cups", "fluid ounces"],
  ["pound", "ounce", 16, "pounds", "ounces"],
];
// two-step chains: [big, mid, small, f1 (big->mid), f2 (mid->small), plurals...]
const U2 = [
  ["quart", "cup", "fluid ounce", 4, 8, "quarts", "cups", "fluid ounces"], ["gallon", "quart", "cup", 4, 4, "gallons", "quarts", "cups"],
  ["yard", "foot", "inch", 3, 12, "yards", "feet", "inches"], ["hour", "minute", "second", 60, 60, "hours", "minutes", "seconds"],
  ["day", "hour", "minute", 24, 60, "days", "hours", "minutes"], ["furlong", "yard", "foot", 220, 3, "furlongs", "yards", "feet"],
  ["gallon", "quart", "pint", 4, 2, "gallons", "quarts", "pints"],
];
const conv = (a, b, f) => `1 ${a} = ${num(f)} ${b}`;

export default [
{
  id: "Q.rat.rate", skill: "Q.rat", fmt: "mcq", diffs: ["E", "M"], tags: ["rate", "word-problem"],
  gen(r, d) {
    const S = r.pick([
      { thing: "A cyclist", u: "meters", t: "seconds" }, { thing: "A drone", u: "feet", t: "seconds" }, { thing: "A conveyor belt", u: "centimeters", t: "seconds" },
      { thing: "A snail", u: "inches", t: "minutes" }, { thing: "A delivery truck", u: "miles", t: "hours" }, { thing: "A glacier", u: "centimeters", t: "days" },
    ]);
    const rate = r.int(4, 19), time = r.int(3, 14), dist = rate * time;
    if (d === "E") {
      const ask = r.pick(["dist", "time"]);
      if (ask === "dist")
        return { stem: `${S.thing} moves steadily, covering ${rate} ${S.u} every ${S.t.slice(0, -1)}. How many ${S.u} does it cover in ${time} ${S.t}?`,
          ...nmcq(dist, [[rate + time, "added the rate and the time"], [rd(rate / time, 2), "divided the rate by the time"], [rd(time / rate, 2), "divided the time by the rate"], [dist + rate, "counted one extra time unit"], [dist - rate, "counted one fewer time unit"], [rd(dist / 2, 2), "used half the time"], [rate, "gave the rate itself"]]),
          expl: `distance = rate × time = ${m(`${rate} \\times ${time} = ${dist}`)} ${S.u}.`, steps: ["distance = rate × time", `${m(`${rate} \\times ${time} = ${dist}`)}`], value: dist };
      return { stem: `${S.thing} moves steadily, covering ${rate} ${S.u} every ${S.t.slice(0, -1)}. How many ${S.t} does it need to cover ${num(dist)} ${S.u}?`,
        ...nmcq(time, [[dist * rate, "multiplied the distance by the rate"], [dist - rate, "subtracted the rate from the distance"], [rate, "chose the rate"], [rd(rate / dist, 3), "divided the rate by the distance"], [dist + rate, "added the rate to the distance"], [dist, "gave the distance"], [time + 1, "arithmetic slip"]]),
        expl: `time = distance ÷ rate = ${m(`${dist} \\div ${rate} = ${time}`)} ${S.t}.`, steps: ["time = distance ÷ rate", `${m(`${dist} \\div ${rate} = ${time}`)}`], value: time };
    }
    // M: rate expressions (official M: earnings per hours, ounces per minutes), or scaling a total
    const pickM = r.pick(["earn", "drip", "scale"]);
    if (pickM === "earn") {
      const h = r.pick([2, 3, 4, 5, 8]), R = r.pick([12, 14, 15, 16, 18, 20, 22, 25]), a = R * h;
      const [who, act] = r.pick([["A tutor", "tutoring"], ["A lifeguard", "work"], ["A dog walker", "dog walking"], ["A cashier", "work"]]);
      const right = m(`${R}x`);
      return { stem: `${who} earns ${money(a)} for every ${h} hours of ${act}. At this rate, which expression gives the amount, in dollars, the ${who.slice(2).toLowerCase()} earns for ${m("x")} hours of ${act}?`,
        ...tmcq(right, [[m(`${a}x`), "used the pay for several hours as the hourly rate"], [m(`\\frac{x}{${R}}`), "inverted the rate"], [m(`${a * h}x`), "multiplied by the hours instead of dividing"],
          [m(`${a} + x`), "added the hours to the pay"], [m(`\\frac{${a}}{x}`), "divided the pay by x instead of multiplying the hourly rate by x"]]),
        expl: `The hourly rate is ${m(`${a} \\div ${h} = ${R}`)} dollars per hour, so ${m("x")} hours pay ${right} dollars.`,
        steps: ["Find the rate per hour", "Multiply by the number of hours"], value: right };
    }
    if (pickM === "drip") {
      const b = r.pick([2, 3, 4, 5, 6, 10]), a = r.pick([1, 2, 3, 4, 5]), per = 60 * a / b;
      if (!Number.isInteger(per) || a === b) return this.gen(r, d);
      const [src, u] = r.pick([["A leaking faucet", "ounces"], ["A small pump", "liters"], ["A machine on a bottling line", "bottles"]]);
      const right = m(`${per}x`);
      return { stem: `${src} produces ${a} ${a === 1 ? u.replace(/s$/, "") : u} every ${b} minutes. At this rate, which expression gives the number of ${u} produced in ${m("x")} hours?`,
        ...tmcq(right, [[m(`${ftex(fr(a, b))}x`), "forgot to convert hours to minutes"], [m(`${ftex(fr(60 * b, a))}x`), "inverted the rate"], [m(`${60 * a * b}x`), "multiplied by the minutes instead of dividing"],
          [m(`${ftex(fr(a, 60 * b))}x`), "divided by 60 instead of multiplying"], [m(`${60 * a}x`), "ignored the minutes in each interval"]]),
        expl: `In one hour there are ${m(`60 \\div ${b} = ${ftex(fr(60, b))}`)} intervals of ${b} minutes, so the rate is ${m(`${ftex(fr(60, b))} \\times ${a} = ${per}`)} ${u} per hour: ${right}.`,
        steps: ["Find the amount per minute", "Convert to per hour (× 60)", "Multiply by x hours"], value: right };
    }
    // proportional reasoning with a variable: total of r objects is t; total of k*r objects?
    const k = r.pick([4, 6, 12, 25, 36, 52, 146]), obj = r.pick(["identical boxes", "identical bricks", "identical tiles", "identical jars"]);
    const v1 = r.pick(["r", "n", "p"]), v2 = r.pick(["t", "w", "q"]);
    const right = m(`${k}${v2}`);
    return { stem: `Together, ${m(v1)} ${obj} have a mass of ${m(v2)} kilograms. Which expression gives the mass, in kilograms, of ${m(`${k}${v1}`)} of the same ${obj.split(" ")[1]}?`,
      ...tmcq(right, [[m(`\\frac{${v2}}{${k}}`), "divided by the scale factor instead of multiplying"], [m(`${k}${v1}${v2}`), "multiplied by both the count and the mass"], [m(`${v2} + ${k}`), "added the scale factor"], [m(`\\frac{${k}${v1}}{${v2}}`), "inverted the rate"], [m(`${k}${v1}`), "gave the number of objects, not the mass"], [m(`${v2} + ${k}${v1}`), "added the new count to the mass"], [m(`\\frac{${k}${v2}}{${v1}}`), "divided by the count again"]]),
      expl: `${m(`${k}${v1}`)} objects is ${k} times as many as ${m(v1)} objects, so the mass is ${k} times as large: ${right}.`,
      steps: [`Compare the counts: ${m(`${k}${v1}`)} is ${k} times ${m(v1)}`, `Scale the mass by ${k}`] };
  },
},
{
  id: "Q.rat.convert", skill: "Q.rat", fmt: "mcq", diffs: ["E", "M", "H"], tags: ["unit-conversion"],
  gen(r, d) {
    if (d === "E") {
      const [B, Sm, f, Bp, Sp] = r.pick(U1), n = r.int(3, 95);
      if (r.next() < 0.5)
        return { stem: `How many ${Sp} are equivalent to ${n} ${Bp}? (${conv(B, Sp, f)})`,
          ...nmcq(n * f, [[rd(n / f, 2), "divided instead of multiplying"], [n + f, "added the conversion factor"], [n * f * f, "multiplied by the factor twice"], [f, "gave the conversion factor"], [n, "did not convert"], [rd(f / n, 2), "divided the factor by the amount"], [n * (f + 1), "used one more than the factor"], [n * f * 10, "place-value slip"]]),
          expl: `Each ${B} is ${f} ${Sp}, so ${m(`${n} \\times ${f} = ${n * f}`)} ${Sp}.`, steps: ["Big unit to small unit: multiply", `${m(`${n} \\times ${f} = ${n * f}`)}`], value: n * f };
      const N = n * f;
      return { stem: `What length, in ${Bp}, is equivalent to ${num(N)} ${Sp}? (${conv(B, Sp, f)})`.replace("length", ["foot", "inch", "centimeter", "millimeter", "decimeter", "meter"].includes(Sm) ? "length" : "amount"),
        ...nmcq(n, [[N * f, "multiplied instead of dividing"], [N - f, "subtracted the conversion factor"], [N, "did not convert"], [rd(N / (f * f), 2), "divided by the factor twice"], [N + f, "added the conversion factor"], [n * 10, "place-value slip"], [n + 1, "arithmetic slip"]]),
        expl: `Small unit to big unit: divide. ${m(`${N} \\div ${f} = ${n}`)} ${Bp}.`, steps: ["Small unit to big unit: divide", `${m(`${N} \\div ${f} = ${n}`)}`], value: n };
    }
    if (d === "M") {
      // rate conversion small/time -> big/time, answer may be a fraction
      const [B, Sm, f, Bp, Sp] = r.pick(U1.filter((u) => ["foot", "inch", "centimeter", "millimeter", "decimeter"].includes(u[1])));
      const per = r.pick(["second", "minute", "hour"]), x = f * r.int(2, 40) + r.pick([0, 0, 1, 2]);
      const ans = fr(x, f);
      const cands = [[fr(x * f, 1), "multiplied instead of dividing"], [fr(f, x), "divided the factor by the speed"], [fr(x - f, 1), "subtracted the conversion factor"], [fr(x + f, 1), "added the conversion factor"], [fr(x, 1), "did not convert the units"], [fr(x, f * f), "divided by the factor twice"], [fr(x, per === "hour" ? f * 60 : f * 60), "also converted the time unit"]];
      // metric (power-of-10 factor): choices are decimals, as official items print them (31.01, not 3101/100);
      // customary (3, 12): reduced fractions. Traps that cannot be written the same way are dropped.
      const dec = f % 10 === 0, term = (v) => { let q = v[1]; while (q % 2 === 0) q /= 2; while (q % 5 === 0) q /= 5; return q === 1; };
      const show = (v) => (dec ? rd(v[0] / v[1], 6).toLocaleString("en-US", { maximumFractionDigits: 6 }).replace(/,/g, "{,}") : ftex(v));
      const seen = new Set([show(ans)]), wrong = [];
      for (const [v, w] of cands) { if (dec && !term(v)) continue; const t = show(v); if (!seen.has(t)) { seen.add(t); wrong.push([m(t), w]); } }
      if (wrong.length < 3) return this.gen(r, d);
      return { stem: `A cart rolls ${num(x)} ${Sp} per ${per}. Written in ${Bp} per ${per}, what is the cart's speed? (${conv(B, Sp, f)})`,
        choices: [m(show(ans)), ...wrong.map((w) => w[0])], answer: 0, mistakes: Object.fromEntries(wrong.map((w, i) => [i + 1, w[1]])),
        expl: `Divide by ${f}: ${m(`\\frac{${x}}{${f}}` + (show(ans) === `\\frac{${x}}{${f}}` ? "" : ` = ${show(ans)}`))} ${Bp} per ${per}.`, steps: [`Multiply by ${m(`\\frac{1\\text{ ${B}}}{${f}\\text{ ${Sp}}}`)}`, "Simplify"], value: ans[0] / ans[1] };
    }
    // H: area / volume conversion or m/s -> km/h
    const kind = r.pick(["area", "volume", "speed"]);
    if (kind === "speed") {
      const v = r.pick([5, 10, 15, 20, 25, 30, 35]), ans = rd(v * 3.6, 1);
      return { stem: `A train moves ${v} meters every second. How fast is that in kilometers per hour? (1 kilometer = 1,000 meters and 1 hour = 3,600 seconds)`,
        ...nmcq(ans, [[rd(v * 60 / 1000, 2), "converted seconds to minutes, not hours"], [rd(v * 1000 / 3600, 2), "inverted both conversion factors"], [v * 60, "converted time only, forgot meters to kilometers"], [v * 3600, "forgot to convert meters to kilometers"], [rd(v / 3.6, 2), "divided by 3.6 instead of multiplying"], [rd(v * 3600 / 100, 1), "used 100 meters per kilometer"]]),
        expl: `${m(`${v}\\,\\tfrac{\\text{m}}{\\text{s}} \\times \\tfrac{3600\\text{ s}}{1\\text{ h}} \\times \\tfrac{1\\text{ km}}{1000\\text{ m}} = ${ans}`)} km/h.`,
        steps: ["Multiply by 3,600 seconds per hour", "Divide by 1,000 meters per kilometer", `${m(`${v} \\times 3.6 = ${ans}`)}`], value: ans };
    }
    if (kind === "area") {
      const [B, Sm, f, Bp, Sp] = r.pick([["foot", "inch", 12, "feet", "inches"], ["yard", "foot", 3, "yards", "feet"], ["meter", "centimeter", 100, "meters", "centimeters"]]);
      const k = f === 100 ? r.int(2, 9) : r.int(6, 40), A = k * f * f;
      return { stem: `A rectangular rug has an area of ${num(A)} square ${Sp}. What is the area of the rug, in square ${Bp}? (${conv(B, Sp, f)})`,
        ...nmcq(k, [[A / f, "divided by the length factor instead of its square"], [A * f * f, "multiplied instead of dividing"], [rd(A / (2 * f), 2), "divided by twice the factor instead of its square"], [A * f, "multiplied by the length factor"], [A, "did not convert"], [rd(A / (f * f * f), 3), "divided by the cube of the factor"]]),
        expl: `1 square ${B} = ${m(`${f}^2 = ${num(f * f)}`)} square ${Sp}. So ${m(`${A} \\div ${f * f} = ${k}`)} square ${Bp}.`.replace(`${A} \\div`, `${A} \\div`),
        steps: [`Square the conversion: 1 sq ${B} = ${num(f * f)} sq ${Sp}`, `Divide: ${m(`${A} \\div ${f * f} = ${k}`)}`], value: k };
    }
    const k = r.int(2, 30), V = k * 27;
    return { stem: `A storage bin has a volume of ${num(V)} cubic feet. What is its volume, in cubic yards? (1 yard = 3 feet)`,
      ...nmcq(k, [[V / 3, "divided by the length factor instead of its cube"], [V / 9, "squared the factor instead of cubing it"], [V * 27, "multiplied instead of dividing"], [V * 3, "multiplied by the length factor"], [V, "did not convert"], [rd(V / 81, 2), "divided by 3 to the fourth power"]]),
      expl: `1 cubic yard = ${m("3^3 = 27")} cubic feet, so ${m(`${V} \\div 27 = ${k}`)} cubic yards.`,
      steps: ["Cube the conversion: 1 cu yd = 27 cu ft", `Divide: ${m(`${V} \\div 27 = ${k}`)}`], value: k };
  },
},
{
  id: "Q.rat.convert-spr", skill: "Q.rat", fmt: "spr", diffs: ["E", "M", "H"], tags: ["unit-conversion"],
  gen(r, d) {
    if (d === "E") {
      const [B, Sm, f, Bp, Sp] = r.pick(U1.filter((u) => u[2] <= 100)), n = r.int(4, 90);
      return { stem: `How many ${Sp} are equivalent to ${n} ${Bp}? (${conv(B, Sp, f)})`, accepted: [String(n * f)], value: n * f,
        expl: `${m(`${n} \\times ${f} = ${n * f}`)} ${Sp}.`, steps: ["Big unit to small unit: multiply", `${m(`${n} \\times ${f}`)}`] };
    }
    const [B, Mi, Sm, f1, f2, Bp, Mp, Sp] = r.pick(U2);
    const nmax = Math.floor(99999 / (f1 * f2)), n = r.int(Math.min(3, nmax), Math.min(nmax, d === "M" ? 90 : 400));
    if (d === "M" || r.next() < 0.5) {
      const ans = n * f1 * f2;
      return { stem: `How many ${Sp} are equivalent to ${n} ${Bp}? (${conv(B, Mp, f1)} and ${conv(Mi, Sp, f2)})`, accepted: [String(ans)], value: ans,
        expl: `${m(`${n} \\times ${f1} = ${n * f1}`)} ${Mp}, then ${m(`${n * f1} \\times ${f2} = ${ans}`)} ${Sp}.`,
        steps: [`Convert ${Bp} to ${Mp}: multiply by ${f1}`, `Convert ${Mp} to ${Sp}: multiply by ${f2}`] };
    }
    // H: reverse chain (divide twice)
    const N = n * f1 * f2;
    return { stem: `A quantity of ${num(N)} ${Sp} is equivalent to how many ${Bp}? (${conv(B, Mp, f1)} and ${conv(Mi, Sp, f2)})`, accepted: [String(n)], value: n,
      expl: `${m(`${N} \\div ${f2} = ${N / f2}`)} ${Mp}, then ${m(`${N / f2} \\div ${f1} = ${n}`)} ${Bp}.`,
      steps: [`Divide by ${f2} to get ${Mp}`, `Divide by ${f1} to get ${Bp}`] };
  },
},
{
  id: "Q.rat.proportion", skill: "Q.rat", fmt: "spr", diffs: ["E", "M", "H"], tags: ["proportion", "ratio"],
  gen(r, d) {
    if (d === "E") {
      const price = r.pick([2, 3, 4, 5, 6, 8]), lbs = r.int(3, 14), item = r.pick(["apples", "oranges", "grapes", "potatoes", "pecans", "cherries"]);
      return { stem: `A customer spent ${money(price * lbs)} to buy ${item} at ${money(price)} per pound. How many pounds of ${item} did the customer buy?`,
        accepted: [String(lbs)], value: lbs, expl: `${m(`${price * lbs} \\div ${price} = ${lbs}`)} pounds.`, steps: ["pounds = total cost ÷ price per pound", `${m(`${price * lbs} \\div ${price} = ${lbs}`)}`] };
    }
    if (d === "M") {
      let p = r.int(3, 80), q = r.int(3, 40); while (gcd(p, q) !== 1 || p === q) q = r.int(3, 40);
      const k = r.int(3, 12), [a, b] = r.pick([["a", "b"], ["x", "y"], ["m", "n"]]);
      return { stem: `The values ${m(a)} and ${m(b)} are in the same ratio as ${p} and ${q}. If ${m(`${b} = ${q * k}`)}, what is ${m(a)}?`,
        accepted: [String(p * k)], value: p * k, expl: `${m(`\\frac{${a}}{${q * k}} = \\frac{${p}}{${q}}`)}, so ${m(`${a} = ${p} \\times ${k} = ${p * k}`)}.`,
        steps: ["Set up equal ratios", "Cross-multiply (or scale by the same factor)", `${m(`${a} = ${p * k}`)}`] };
    }
    // H: two orbit/cycle periods compared over n cycles, or density per square mile -> area
    if (r.next() < 0.5) {
      const p1 = r.int(150, 300), p2 = p1 + r.int(12, 60), n = r.int(11, 40);
      return { stem: `One machine completes a production cycle every ${p1} minutes. A second machine completes a cycle every ${p2} minutes. How many more minutes does it take the second machine to complete ${n} cycles than it takes the first machine to complete ${n} cycles?`,
        accepted: [String((p2 - p1) * n)], value: (p2 - p1) * n, expl: `${m(`${n}(${p2}) - ${n}(${p1}) = ${n}(${p2 - p1}) = ${(p2 - p1) * n}`)} minutes.`,
        steps: [`Difference per cycle: ${p2 - p1} minutes`, `Multiply by ${n} cycles`] };
    }
    const dens = r.pick([45, 60, 75, 120, 150, 180, 230, 250, 320]), area = r.int(12, 95) * 10, pop = dens * area;
    return { stem: `A county is home to ${num(pop)} people, and on average there are ${dens} residents for every square mile of its land. How many square miles of land does the county cover?`,
      accepted: [String(area)], value: area, expl: `area = population ÷ density = ${m(`${pop} \\div ${dens} = ${area}`)} square miles.`,
      steps: ["density = people ÷ area, so area = people ÷ density", `${m(`${pop} \\div ${dens} = ${area}`)}`] };
  },
},
{
  id: "Q.rat.ratio-mcq", skill: "Q.rat", fmt: "mcq", diffs: ["E", "M", "H"], tags: ["ratio", "unit-rate", "scale"],
  gen(r, d) {
    if (d === "E") {
      const a = r.int(2, 9), k = r.int(2, 9), red = a, blue = a * k, who = r.pick(["Priya", "Mateo", "Jun", "Talia", "Owen"]);
      const [c1, c2] = r.pick([["red", "blue"], ["green", "yellow"], ["striped", "plain"]]);
      return { stem: `In ${who}'s collection there are ${red} ${c1} cards and ${blue} ${c2} cards. Which choice gives the ratio of ${c1} cards to ${c2} cards in the collection?`,
        ...tmcq(`1 to ${k}`, [[`${k} to 1`, "reversed the order of the ratio"], [`1 to ${k + 1}`, "compared to the total number of cards"], [`${red} to ${red + blue}`, "used part to whole"], [`1 to ${blue - red}`, "used the difference"], [`${k + 1} to 1`, "reversed the ratio and used the total"], [`${blue} to ${red + blue}`, "compared the second color to the total"], [`${k} to ${k + 1}`, "compared the second color to the total, simplified"]]),
        expl: `${m(`${red} : ${blue}`)} simplifies (divide by ${red}) to ${m(`1 : ${k}`)}.`, steps: [`Write ${c1} : ${c2} = ${red} : ${blue}`, `Divide both by ${red}`] };
    }
    if (d === "M") {
      // cost per gram of protein ratio from a table
      const g1 = r.pick([4, 5, 6, 8]), g2 = r.pick([3, 7, 9, 10, 12]);
      const [u1, u2] = r.pick([[2, 1], [1, 2], [3, 2], [2, 3], [3, 1], [4, 3]]), base = r.pick([1, 2, 3]);
      const k1 = g1 * u1 * base, k2 = g2 * u2 * base, c1 = k1 / 100, c2 = k2 / 100, kg = gcd(k1, k2);
      const [[f1, a1], [f2, a2]] = r.pick([[["1 large egg", "a large egg"], ["1 cup of milk", "a cup of milk"]], [["1 slice of cheese", "a slice of cheese"], ["1 cup of yogurt", "a cup of yogurt"]], [["1 tablespoon of peanut butter", "a tablespoon of peanut butter"], ["1 ounce of almonds", "an ounce of almonds"]]]);
      const tbl = table(["Food", "Protein", "Cost"], [[f1, `${g1} grams`, money(c1)], [f2, `${g2} grams`, money(c2)]]);
      return { passage: tbl, stem: `For two foods, the table lists how many grams of protein one serving contains and what one serving costs. What is the ratio of the price paid per gram of protein for ${a1} to the price paid per gram of protein for ${a2}?`,
        ...tmcq(`${u1} : ${u2}`, [[`${u2} : ${u1}`, "reversed the ratio"], [`${k1 / kg} : ${k2 / kg}`, "compared costs without dividing by protein"],
          [`${g1 / gcd(g1, g2)} : ${g2 / gcd(g1, g2)}`, "compared grams of protein only"], [`${g2 / gcd(g1, g2)} : ${g1 / gcd(g1, g2)}`, "compared protein per dollar inverted"], [`1 : 1`, "assumed equal unit costs"], [`${u1 + u2} : ${u2}`, "added the parts"], [`${u1} : ${u1 + u2}`, "compared a part to the total"], [`${2 * u1} : ${u2}`, "doubled one cost"]]),
        expl: `Cost per gram: ${m(`\\frac{${c1}}{${g1}} = ${rd(c1 / g1, 3)}`)} and ${m(`\\frac{${c2}}{${g2}} = ${rd(c2 / g2, 3)}`)} dollars. Ratio ${m(`${rd(c1 / g1, 3)} : ${rd(c2 / g2, 3)} = ${u1} : ${u2}`)}.`,
        steps: ["Cost per gram = cost ÷ grams for each food", "Write the ratio and simplify"] };
    }
    // H: scale model expression, or cube density
    if (r.next() < 0.5) {
      const s = r.pick([12, 20, 25, 40, 50, 80, 120, 173, 250]), [mu, au] = r.pick([["inch", "feet"], ["centimeter", "meters"]]);
      const right = m(`\\frac{x}{${s}}`);
      return { stem: `In a scale model of a bridge, a length of 1 ${mu} represents a length of ${s} ${au} on the actual bridge. If a length on the actual bridge is ${m("x")} ${au}, which expression represents the corresponding length, in ${mu}${mu === "inch" ? "es" : "s"}, on the model?`,
        ...tmcq(right, [[m(`${s}x`), "multiplied by the scale instead of dividing"], [m(`\\frac{${s}}{x}`), "inverted the ratio"], [m(`x - ${s}`), "subtracted the scale factor"], [m(`\\frac{x}{${s * 12}}`), "applied an extra unit conversion"], [m(`x + ${s}`), "added the scale factor"], [m(`\\frac{1}{${s}x}`), "put x in the denominator with the scale"]]),
        expl: `Model length = actual length ÷ ${s}, so ${right}.`, steps: [`Set up ${m(`\\frac{1}{${s}} = \\frac{L}{x}`)}`, `Solve: ${m(`L = \\frac{x}{${s}}`)}`] };
    }
    const e = r.pick([0.2, 0.3, 0.4, 0.5, 0.6, 0.8, 1.2, 1.5]), dens = r.pick([250, 400, 500, 600, 750, 800]), mass = rd(dens * e ** 3, 3);
    return { stem: `A certain type of wood has a density of ${dens} kilograms per cubic meter. A sample of this wood is shaped like a cube and has a mass of ${num(mass)} kilograms. What is the length, in meters, of one edge of the cube?`,
      ...nmcq(e, [[rd(mass / dens, 4), "found the volume and stopped (forgot the cube root)"], [rd(Math.sqrt(mass / dens), 2), "took the square root of the volume"], [rd(Math.cbrt(mass), 2), "took the cube root of the mass"], [rd(e * 3, 2), "multiplied the edge by 3"], [rd(dens / mass, 3), "divided density by mass"], [rd(Math.cbrt(dens / mass), 2), "took the cube root of density ÷ mass"], [rd((mass / dens) / 3, 3), "divided the volume by 3 instead of taking a cube root"]]),
      expl: `Volume = mass ÷ density = ${m(`${mass} \\div ${dens} = ${rd(mass / dens, 4)}`)} cubic meters. Edge = ${m(`\\sqrt[3]{${rd(mass / dens, 4)}} = ${e}`)} m.`,
      steps: ["volume = mass ÷ density", "edge = cube root of the volume"], value: e };
  },
},
...Q4_RAT,
];
