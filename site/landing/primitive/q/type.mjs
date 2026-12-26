// Letters as shapes. A line of type becomes a list of letters, each with its real outline, and any of them can be moved, cut or bent.
import { GLYPHS, WORDS, SPACE } from "./glyphs.mjs";
const nums = /-?\d*\.?\d+/g, cache = new Map();
/** One glyph, in ems with y down: { path: Path2D, rings: [[p, p, ...]] finely divided } */
export function glyph(id) {
  if (cache.has(id)) return cache.get(id);
  const rings = [], path = new Path2D(); let ring, at = [0, 0], start = at;
  for (const [, c, rest] of GLYPHS[id].matchAll(/([MLQCZ])([^MLQCZ]*)/g)) {
    const v = (rest.match(nums) ?? []).map((n, i) => (i % 2 ? -n : +n) / 1000), p = []; for (let i = 0; i < v.length; i += 2) p.push([v[i], v[i + 1]]);
    if (c === "M") { ring = [p[0]]; rings.push(ring); at = start = p[0]; path.moveTo(...at); }
    const to = c === "L" ? p[0] : c === "Z" ? start : null;
    if (to) { const L = Math.hypot(to[0] - at[0], to[1] - at[1]), n = Math.max(1, Math.ceil(L / 0.03)); for (let i = 1; i <= n; i++) ring.push([at[0] + ((to[0] - at[0]) * i) / n, at[1] + ((to[1] - at[1]) * i) / n]); c === "Z" ? path.closePath() : path.lineTo(...to); at = to; }
    if (c === "Q") { const [q, e] = p, a = at, n = Math.max(3, Math.ceil((Math.hypot(q[0] - a[0], q[1] - a[1]) + Math.hypot(e[0] - q[0], e[1] - q[1])) / 0.022)); for (let i = 1; i <= n; i++) { const u = i / n, w = 1 - u; ring.push([w * w * a[0] + 2 * w * u * q[0] + u * u * e[0], w * w * a[1] + 2 * w * u * q[1] + u * u * e[1]]); } path.quadraticCurveTo(...q, ...e); at = e; }
  }
  const out = { path, rings }; cache.set(id, out); return out;
}
/** line: { t: words, x, y (baseline), s: size, n: { letter number: nudge in ems } }  gives [{ id, ch, x, y, s, w (advance), i, word, row }] */
export function set(line, row = 0) {
  const { t, s, n = {}, y } = line; let x = line.x, i = 0, word = 0; const out = [];
  for (const w of t.split(" ")) { const [list, adv] = WORDS[w]; list.forEach(([id, dx, ax], j) => { out.push({ id, ch: [...w][j], x: x + (dx / 1000 + (n[i] ?? 0)) * s, y, s, w: (ax / 1000) * s, i, word, row }); i++; }); x += (adv / 1000 + SPACE / 1000) * s; word++; }
  return out;
}
/** All the letters as one path, on the page. */
export function shape(letters) { const p = new Path2D(); for (const l of letters) p.addPath(glyph(l.id).path, new DOMMatrix([l.s, 0, 0, l.s, l.x, l.y]).rotate(l.rot ?? 0)); return p; }
/** The same, with every point moved by map([x, y]). */
export function bent(letters, map) { const p = new Path2D(); for (const l of letters) for (const ring of glyph(l.id).rings) { ring.forEach(([x, y], i) => { const v = map([l.x + x * l.s, l.y + y * l.s]); i ? p.lineTo(v[0], v[1]) : p.moveTo(v[0], v[1]); }); p.closePath(); } return p; }
