// Reference sheet (the same formulas the digital SAT gives), each with a labeled figure.
// Figures are hand-drawn inline SVGs (original drawings, black on white, also in dark mode).

const L = (x, y, t, a = "middle") => `<text x="${x}" y="${y}" text-anchor="${a}">${t}</text>`;
const N = (x, y, t, a = "middle") => `<text x="${x}" y="${y}" text-anchor="${a}" class="up">${t}</text>`; // upright (degrees)
const dot = (x, y) => `<circle cx="${x}" cy="${y}" r="3" class="fill"/>`;
const svg = (label, body, h = 120) => `<svg viewBox="0 0 160 ${h}" role="img" aria-label="${label}">${body}</svg>`;

const FIGS = [
  { name: "Circle", f: "$A = \\pi r^2$<br>$C = 2\\pi r$",
    s: svg("Circle with radius r", `<circle cx="80" cy="60" r="42"/>${dot(80, 60)}<line x1="80" y1="60" x2="122" y2="60" class="thick"/>${L(101, 53, "r")}`) },
  { name: "Rectangle", f: "$A = \\ell w$",
    s: svg("Rectangle with length l and width w", `<rect x="25" y="38" width="105" height="52"/>${L(78, 29, "ℓ")}${L(141, 69, "w")}`) },
  { name: "Triangle", f: "$A = \\frac{1}{2}bh$",
    s: svg("Triangle with base b and height h", `<polygon points="20,95 62,25 140,95"/><line x1="62" y1="25" x2="62" y2="95" class="dash"/><path d="M62 87 h8 v8"/>${L(70, 62, "h", "start")}${L(80, 113, "b")}`) },
  { name: "Right triangle", f: "$c^2 = a^2 + b^2$",
    s: svg("Right triangle with legs a and b and hypotenuse c", `<polygon points="35,20 35,95 140,95"/><path d="M35 87 h8 v8"/>${L(24, 62, "b")}${L(88, 113, "a")}${L(93, 50, "c")}`) },
  { name: "Special right triangles", wide: true, f: "Special right triangles",
    s: svg("30-60-90 triangle: hypotenuse 2x, short leg x opposite 30 degrees, long leg x root 3", `<polygon points="15,95 145,95 145,20"/><path d="M137 95 v-8 h8"/>${L(72, 49, "2x")}${L(152, 62, "x", "start")}${L(82, 114, "x√3")}${N(46, 91, "30°", "start")}${N(141, 52, "60°", "end")}`) +
       svg("45-45-90 triangle: legs s, hypotenuse s root 2", `<polygon points="35,18 35,98 115,98"/><path d="M35 90 h8 v8"/>${L(24, 62, "s")}${L(75, 114, "s")}${L(84, 52, "s√2", "start")}${N(39, 57, "45°", "start")}${N(97, 94, "45°", "end")}`) },
  { name: "Rectangular box", f: "$V = \\ell wh$",
    s: svg("Rectangular box with length l, width w and height h", `<rect x="18" y="45" width="92" height="55"/><path d="M18 45 L44 26 H136 L110 45 M136 26 V81 L110 100"/>${L(64, 115, "ℓ")}${L(128, 100, "w")}${L(143, 60, "h", "start")}`) },
  { name: "Cylinder", f: "$V = \\pi r^2 h$",
    s: svg("Cylinder with radius r and height h", `<ellipse cx="80" cy="32" rx="45" ry="15"/><path d="M35 32 V92 A45 15 0 0 0 125 92 V32"/>${dot(80, 32)}<line x1="80" y1="32" x2="125" y2="32" class="thick"/>${L(103, 46, "r")}${L(133, 66, "h", "start")}`) },
  { name: "Sphere", f: "$V = \\frac{4}{3}\\pi r^3$",
    s: svg("Sphere with radius r", `<circle cx="80" cy="60" r="45"/><path d="M35 60 A45 16 0 0 0 125 60"/><path d="M35 60 A45 16 0 0 1 125 60" class="dash"/>${dot(80, 60)}<line x1="80" y1="60" x2="125" y2="60" class="thick"/>${L(103, 73, "r")}`) },
  { name: "Cone", f: "$V = \\frac{1}{3}\\pi r^2 h$",
    s: svg("Cone with radius r and height h", `<path d="M38 95 A42 14 0 0 0 122 95"/><path d="M38 95 A42 14 0 0 1 122 95" class="dash"/><path d="M38 95 L80 12 L122 95"/><line x1="80" y1="12" x2="80" y2="95"/><line x1="80" y1="95" x2="122" y2="95"/><path d="M80 87 h8 v8"/>${L(73, 62, "h", "end")}${L(110, 93, "r")}`) },
  { name: "Pyramid", f: "$V = \\frac{1}{3}\\ell wh$",
    s: svg("Rectangular pyramid with base length l, width w and height h", `<path d="M50 75 H140 M50 75 L20 100 M50 75 L80 15" class="dash"/><path d="M20 100 H110 L140 75 L80 15 Z M80 15 L110 100 M80 15 L20 100"/><line x1="80" y1="15" x2="80" y2="87.5" class="thick"/><path d="M80 80.5 h7 v7"/>${L(84, 60, "h", "start")}${L(65, 115, "ℓ")}${L(132, 96, "w", "start")}`) },
];

export function refSheetHTML() {
  return `<h3>Reference</h3><div class="refgrid">${FIGS.map((g) =>
    `<figure class="refcard${g.wide ? " wide" : ""}"><div class="reffig">${g.s}</div><figcaption>${g.f}</figcaption></figure>`).join("")}</div>
    <p class="refnotes">The number of degrees of arc in a circle is 360.<br>The number of radians of arc in a circle is $2\\pi$.<br>The sum of the measures in degrees of the angles of a triangle is 180.</p>`;
}
