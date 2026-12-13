// Compact stroke format, shared by the local copy (store.js) and the R2 upload (ink.js).
// Points rounded to whole px, pressure to tenths; each stroke = flat ints [x0, y0, p0, dx, dy, dp, ...].
// About 8x smaller than raw float points, which matters: 44 pen-tablet problems of raw floats overflow
// the browser's ~5 MB localStorage (AJ's Dec 13 2026 diagnostic lost all its handwriting that way).
export function encode(strokes) {
  return strokes.map((s) => {
    const out = []; let px = 0, py = 0, pp = 0;
    s.forEach((p, i) => {
      const x = Math.round(p[0]), y = Math.round(p[1]), pr = Math.round((p[2] ?? 0.5) * 10);
      if (i) out.push(x - px, y - py, pr - pp); else out.push(x, y, pr);
      px = x; py = y; pp = pr;
    });
    return out;
  });
}
export function decode(enc) {
  return enc.map((s) => {
    const pts = []; let x = 0, y = 0, p = 0;
    for (let i = 0; i + 2 < s.length; i += 3) { x += s[i]; y += s[i + 1]; p += s[i + 2]; pts.push([x, y, p / 10]); }
    return pts;
  });
}
