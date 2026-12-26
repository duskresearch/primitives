import { clamp, lerp, range } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";

/** Like even() in parts.mjs, but with six times as many steps close to the wing, so the bends stay round in a close-up. */
export const fine = (piece, n, wide = 300) => piece.map((s) => {
  const go = (L) => { const d = [0]; for (let i = 1; i < L.length; i++) { const x = (L[i][0] + L[i - 1][0]) / 2 / wide; d.push(d[i - 1] + Math.hypot(L[i][0] - L[i - 1][0], L[i][1] - L[i - 1][1]) * (1 + 5 * Math.exp(-x * x))); } let j = 0; return range(n + 1, (i) => { const q = (d.at(-1) * i) / n; while (j < L.length - 2 && d[j + 1] < q) j++; return [j, clamp((q - d[j]) / (d[j + 1] - d[j] || 1))]; }); };
  const at = (L, k) => k.map(([j, u]) => [lerp(L[j][0], L[j + 1][0], u), lerp(L[j][1], L[j + 1][1], u)]), kc = go(s.c);
  return { a: at(s.a, go(s.a)), b: at(s.b, go(s.b)), c: at(s.c, kc), T: kc.map(([j, u]) => lerp(s.T[j], s.T[j + 1], u)) };
});
// Closes the hairline of sky between the front of a wing and the air that parts there: red above the point where it parts, cream below. Draw it before stream(), so it shows only where the stripes leave a gap.
export function seat(g, look, f, wide = 0.045) {
  const S = f.shape, i = S.reduce((q, p, k) => (Math.hypot(p[0] - f.nose[0], p[1] - f.nose[1]) < Math.hypot(S[q][0] - f.nose[0], S[q][1] - f.nose[1]) ? k : q), 0), o = { thick: f.chord * wide, cap: "butt" };
  g.line(S.slice(Math.max(0, i - 16), i + 1), { stroke: look.stream, ...o }).line(S.slice(i, i + 20), { stroke: look.cream, ...o });
}
// A length of straight, cloth-covered wing standing behind a section. The section lies in the page plane of flow(); y runs away from the reader.
// Seen square on (yaw 0, pitch 0) it hides exactly behind its own cut end, so a page can turn from the solid wing to the flat drawing.
export function plank(g, w, look, f, { span = 600, ribs = 6, tape = 9 } = {}) {
  const S = f.shape, n = S.length - 1, P = (i, y) => w.p([S[i][0], y, -S[i][1]]), step = 2, seen = [];
  for (let i = 0; i < n; i += step) {
    const a = P(i, 0), b = P(i + step, 0), c = P(i + step, span);
    if ((b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) > 0.02) seen.push(i);
  }
  if (!seen.length) return;
  const tone = (i, color, gloss) => { const dx = S[i + step][0] - S[i][0], dz = S[i][1] - S[i + step][1], l = Math.hypot(dx, dz) || 1; return w.tone([dz / l, 0, -dx / l], color, gloss); };
  // one closed outline first, a little heavy, then the cloth over it
  const runs = []; for (const i of seen) { if (runs.at(-1)?.at(-1) === i - step) runs.at(-1).push(i); else runs.push([i]); }
  for (const r of runs) { const idx = [...r, r.at(-1) + step]; g.poly([...idx.map((i) => P(i, 0)), ...[...idx].reverse().map((i) => P(i, span))], { fill: look.dope, stroke: look.edge, width: 2.6 }); }
  for (const i of seen) { const c = tone(i, look.dope, 0.25); g.poly([P(i, 0), P(i + step, 0), P(i + step, span), P(i, span)], { fill: c, stroke: c, width: 0.9 }); }
  // the ribs under the cloth, each under its strip of tape
  for (const r of runs) {
    const idx = [...r, r.at(-1) + step];
    for (let k = 1; k <= ribs; k++) {
      const y = (span * (k - 0.35)) / ribs, L = (d) => idx.map((i) => P(i, y + d));
      g.poly([...L(-tape), ...L(tape).reverse()], { fill: mix(look.dope, look.cream, 0.34), stroke: shade(look.dope, -0.34), width: 0.7 }).line(L(0), { stroke: shade(look.dope, -0.42), width: 0.9, dash: [2.5, 4.5] });
      g.line(L(tape + 5), { stroke: alpha(look.wood, 0.32), thick: 7 });
    }
  }
}
