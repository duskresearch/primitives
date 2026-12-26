// Breath that hisses, shared by the pages on single sounds. A voice ripples evenly, a hiss is torn at the edges.
import { P, TAU, add, clamp, dist, hash, lerp, length, mod, perp, smooth, sub, through, unit, wobble } from "../../engine/math.mjs";
import { shade } from "../../engine/color.mjs";

/**
 * gust(g, look, pts, { w, rag, t, seed, cast })  a stream of breath along evenly spaced points. w(i) is half its width, rag(i) from 0 to 1 how torn it is.
 * The two edges tear separately, and small eddies ride along inside. For a view from close up, fine cuts every step into that many and fizz adds a finer tear.
 */
export function gust(g, look, pts, { w, rag = () => 1, t = 0, seed = 1, step = 2, cast = [8, 12], fine = 1, fizz = 0 } = {}) {
  const A = [], B = [], K = []; let first = -1;
  for (let j = 0; j <= (pts.length - 1) * fine; j++) {
    const i = j / fine, k = w(i); if (k < 0.25) { if (first >= 0) break; continue; } if (first < 0) first = j;
    const lo = Math.floor(i), here = lo === i ? pts[i] : P(pts[lo], pts[lo + 1], i - lo);
    const d = perp(unit(sub(pts[Math.min(pts.length - 1, lo + 1)], pts[Math.max(0, lo === i ? i - 1 : lo)]))), x = i * step, r = rag(i), tear = (n) => 1 + r * (0.26 * wobble(x / 19 - t * 2.6, seed + n) + 0.24 * wobble(x / 5.5 - t * 5, seed + n + 5) + (fizz ? fizz * 0.2 * wobble(x / 1.8 - t * 11, seed + n + 9) : 0));
    A.push(add(here, d, k * tear(1))); B.push(add(here, d, -k * tear(2))); K.push(k);
  }
  const n = A.length; if (n < 3) return;
  const body = [...A, ...[...B].reverse()];
  if (cast) g.poly(body.map((p) => add(p, cast)), { fill: look.shadow, alpha: 0.24 });
  g.poly(body, { fill: look.breath, stroke: look.breath, width: 0.5 });
  g.with({ clip: body }, () => {
    for (let j = 0; j < 26; j++) {
      const at = mod(hash(j, seed) * 26 * 34 + t * 60, 26 * 34) / (step / fine) - first, i = Math.round(at); if (i < 2 || i > n - 3) continue;
      const r = rag((i + first) / fine), k = K[i], side = j % 2 ? 1 : -1, c = P(P(A[i], B[i], 0.5), side > 0 ? A[i] : B[i], 0.25 + 0.4 * hash(j, seed + 2)), R = k * (0.2 + 0.16 * hash(j, seed + 3)), a0 = hash(j, 9) * TAU - t * 1.4 * side; if (k < 6 || r < 0.05) continue;
      g.line(Array.from({ length: 22 }, (_, q) => { const u = q / 21, a = a0 + side * u * 5.2; return add(c, [Math.cos(a), Math.sin(a)], R * (1 - u * 0.8)); }), { stroke: shade(look.breath, -0.34), width: 1.2, alpha: 0.6 * r * clamp((k - 6) / 8) });
    }
  });
  g.line([A, B], { stroke: look.edge, width: 1.3, cap: "round" });
}
/** The ribbon of breath inside the mouth, the way head() draws it, from station `from` up. It goes on top of anything laid in the airway. */
export function air(g, look, T, ribbon, { buzz = 0, k = 1, cut = 330, above = 150 } = {}) {
  const low = Array.from({ length: 8 }, (_, i) => [149.5, lerp(cut, 190, i / 7), 11]);
  let line = through([...low, ...T.way.map((q) => [...q.p, Math.min(11, q.room * 0.34)])], 6);
  for (let n = 0; n < 3; n++) line = line.map((q, i) => (i < 3 || i > line.length - 4 ? q : q.map((_, j) => (line[i - 3][j] + line[i - 2][j] + line[i - 1][j] + q[j] + line[i + 1][j] + line[i + 2][j] + line[i + 3][j]) / 7)));
  const all = length(line), N = Math.ceil(all / 1.1), run = []; let j = 1, run0 = 0;
  for (let i = 0; i <= N; i++) { const want = (all * i) / N; while (j < line.length - 1 && run0 + dist(line[j - 1], line[j]) < want) run0 += dist(line[j - 1], line[j++]); const u = clamp((want - run0) / (dist(line[j - 1], line[j]) || 1)), q = line[j].map((v, m) => lerp(line[j - 1][m], v, u)), up = clamp((want - (cut - 184)) / 12); run.push([q[0], q[1], Math.max(0.5, q[2]) * lerp(1, k, smooth(clamp((all - want) / 26))) * (1 - 0.34 * T.s.voice * up * clamp((all - want) / 18) * (0.5 - 0.5 * Math.cos((want * TAU) / 10.5 - buzz)) ** 2)]); }
  const top = run.filter((q) => q[1] < above); ribbon(g, look, top.map((q) => [q[0], q[1]]), { w: (i) => top[i][2] });
}
/** How far a puff has come. o runs from 0 (still behind the gate) to 2 (gone). Gives the ends of the puff and how strong it is d units from the lips. */
export function puff(o, reach = 640) {
  const front = reach * clamp((o - 0.2) / 0.8, 0, 3) ** 0.7, tail = reach * 1.5 * Math.max(0, o - 0.62);
  return { front, tail, at: (d) => (o <= 0.2 || o >= 2 ? 0 : smooth(clamp((front - d) / 46)) ** 0.6 * smooth(clamp((d - tail + 150) / 150)) * clamp((2 - o) / 0.4)) };
}
/** The neck, carried on below the place where head() cuts it, for views that reach further down. cast: where its shadow starts. The head's own shadow ends at 342. */
export function neck(g, look, ribbon, end = 640, cast = 329) {
  const c = shade(look.skin, -0.22), E = look.edge, y = 329, box = (a, b) => [[a, y], [b, y], [b, end], [a, end]];
  g.poly([[128, cast], [340, cast], [340, end], [128, end]], { fill: look.shadow, alpha: 0.28 }).poly(box(118, 330), { fill: c }).line([[[118, y], [118, end]], [[330, y], [330, end]]], { stroke: E, width: 1.3, cap: "butt" });
  g.poly(box(132, 166), { fill: look.hollow }).line([[[132, y], [132, end]], [[166, y], [166, end]]], { stroke: E, width: 1.3, cap: "butt" });
  for (let r = 328; r < end - 12; r += 19) for (const x of [122, 166]) g.rect(x, r, 8, 11, { r: 3.4, fill: look.bone, stroke: E, width: 1.1 });
  ribbon(g, look, [[149.5, y - 1], [149.5, end]], { w: 11 });
}
