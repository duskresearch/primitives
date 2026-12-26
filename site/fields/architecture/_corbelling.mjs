// The Treasury of Atreus at Mycenae, cut in half: a round room 14.5 meters wide and 13.2 meters high, in 33 rings of stone under a mound.
import { clamp, hash, lerp, range, spread, unit } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { earth, near, page, person, stone, yard } from "./parts.mjs";

const RINGS = 33, C = 40, WIDE = 725, HIGH = RINGS * C, OFF = (HIGH * HIGH - WIDE * WIDE) / (2 * WIDE);
/** The inside radius at a height: the arc of a circle, so that the two sides meet in a point. */
const radius = (z) => Math.max(0, Math.sqrt(Math.max(0, (WIDE + OFF) ** 2 - z * z)) - OFF);
const ring = (k) => Math.max(26, radius((k + 0.62) * C)), hill = (x, wide) => 1530 * Math.max(0, 1 - (x / wide) ** 2) ** 1.25;
/** How high the mound stands at x. It goes up along with the rings, so its top is flat until they close. */
export const mound = (x, s) => Math.min(hill(x, s.hill), s.rings * C * 1.2 + 60);

/** Draw something around its own origin, set down at a page point. What is off the screen is worked out from there. */
export function place(g, env, [x, y], fn) { const v = env.view; env.view = [v[0] - x, v[1] - y, v[2] - x, v[3] - y]; g.with({ at: [x, y] }, fn); env.view = v; }

/** The ground, the mound and the slope behind the cut. left: how far the flat part runs on. */
export function land(g, look, s, left) {
  const xs = range(61, (i) => (i / 30 - 1) * s.hill), top = (x) => -mound(x, s);
  g.poly([...xs.map((x) => [x + 80, top(x) - 24]), [s.hill + 80, 40], [80 - s.hill, 40]], { fill: mix(look.earth, look.ground, 0.5), stroke: look.edge, width: 1 });
  earth(g, look, [[-left, 0], ...xs.map((x) => [x, top(x)]), [6000, 0]], s.deep, { fade: 1 });
}
/** s.rings: how many rings lie in place. Past 26 the next ones come down from off the page, three at a time, and at 36 the last stone closes the top. */
export function tomb(g, look, env, s) {
  const rock = look.stone, dark = look.edge, up = (k) => (k < 26 ? 0 : 900 * (1 - clamp((s.rings - k) / 3)) ** 2);
  // ---- the room behind the cut, ring by ring from the floor up. Every ring hides the top of the one below it.
  const P = (r, a, z) => page([r * Math.cos(a), r * Math.sin(a), z]), r0 = ring(0), half = range(41, (i) => P(r0, (i / 40) * Math.PI, 0));
  g.poly(half, { fill: g.linear([0, 0], [0, -110], [[0, mix(rock, dark, 0.2)], [1, mix(rock, dark, 0.52)]]) });
  g.with({ clip: half }, () => g.line(range(12, (i) => [page([-900 + i * 150, 0, 0]), page([-900 + i * 150, 720, 0])]), { stroke: dark, width: 0.8, alpha: 0.18 }));
  const lit = unit([-0.5, -0.86]), tone = (a, z, i) => { const d = clamp(-Math.cos(a) * lit[0] - Math.sin(a) * lit[1]); return mix(dark, rock, clamp((0.36 + 0.46 * d) * (1 - 0.6 * clamp(z / HIGH) ** 1.6) + spread(i, 3) * 0.045)); };
  const show = (k, z) => { const r = ring(k); return near(env, -r - 20, -z - C - 110, r + 190, -z + 10); };
  for (const k of range(RINGS)) {
    const z = k * C + up(k); if (!show(k, z)) continue; const r = ring(k), m = Math.max(3, Math.round((Math.PI * r) / 86)), cuts = [0.2, ...range(m, (i) => 0.2 + ((i + 0.6 + spread(k * 50 + i, 2) * 0.22) / m) * (Math.PI - 0.2)), Math.PI], joints = [];
    for (let i = 0; i < cuts.length - 1; i++) { const a = cuts[i], b = cuts[i + 1], n = Math.max(1, Math.ceil(((b - a) * r) / 46)), arc = (h) => range(n + 1, (j) => P(r, lerp(a, b, j / n), h)), c = tone((a + b) / 2, k * C, k * 61 + i); g.poly([...arc(z), ...arc(z + C).reverse()], { fill: c, stroke: c, width: 0.6 }); if (i) joints.push([P(r, a, z), P(r, a, z + C)]); }
    const arc = (h) => range(37, (j) => P(r, lerp(0.2, Math.PI, j / 36), h)), next = ring(k + 1);
    g.poly([...arc(z + C), ...arc(z + C - clamp((r - next) * 0.9, 5, 20)).reverse()], { fill: dark, alpha: 0.3 });   // the shadow under the next ring
    g.line([...joints, arc(z)], { stroke: dark, width: 0.9, alpha: 0.62 });
  }
  // ---- the doorway, its lintel and the empty triangle that keeps the weight off it, with daylight at the far end
  const on = (x, z) => page([x, Math.sqrt(Math.max(0, radius(z) ** 2 - x * x)), z]), door = [[-134, 0], [134, 0], [123, 540], [-123, 540]], tri = [[-128, 662], [128, 662], [0, 1010]], lintel = [[-390, 542], [390, 542], [390, 660], [-390, 660]];
  const dense = (q) => q.flatMap((p, i) => { const n = q[(i + 1) % q.length]; return range(8, (j) => on(lerp(p[0], n[0], j / 8), lerp(p[1], n[1], j / 8))); });
  if (near(env, -300, -1160, 600, 0)) {
    g.poly(dense(lintel), { fill: tone(1.57, 560, 5), stroke: dark, width: 1.2 });
    for (const q of [door, tri]) { const hole = dense(q), away = [74, -43]; g.poly(hole, { fill: mix(rock, dark, 0.42) }); g.with({ clip: hole }, () => { if (q === door) g.poly([on(-134, 0), on(134, 0), [on(134, 0)[0] + away[0], on(134, 0)[1] + away[1]], [on(-134, 0)[0] + away[0], on(-134, 0)[1] + away[1]]], { fill: mix(rock, dark, 0.12) }); const far = hole.map(([x, y]) => [x + away[0], y + away[1]]); g.poly(far, { fill: look.linen, stroke: dark, width: 0.9 }); }); g.poly(hole, { stroke: dark, width: 1.4 }); }
    g.poly([page([-128, 700, 0]), page([132, 700, 0]), page([30, 60, 0]), page([-400, 60, 0])], { fill: g.linear(page([0, 700, 0]), page([-160, 60, 0]), [[0, alpha(look.linen, 0.75)], [1, alpha(look.linen, 0)]]) });
    const at = page([-30, 330, 0]); g.poly([[at[0] - 6, at[1]], [at[0] + 12, at[1] + 1], [at[0] - 128, at[1] + 40], [at[0] - 160, at[1] + 38]], { fill: alpha(look.shadow, 0.35) }); person(g, look, at, { face: 1, step: 0.12 });
  }
  // ---- the cut stones, a long one at the face and shorter ones behind it, and the one that closes the top
  const w = yard(g);
  for (const k of range(RINGS)) for (const m of [-1, 1]) {
    let x = ring(k); const z = k * C + up(k); for (const i of range(3)) { const L = (i ? 46 + 44 * hash(k * 9 + i, m + 4) : 84 + 62 * hash(k * 9, m + 4)), a = Math.min(m * x, m * (x + L)), b = Math.max(m * x, m * (x + L)); if (near(env, a, -z - C, b, -z)) stone(w, look, { shape: [[a, z], [b, z], [b, z + C], [a, z + C]], y: [0, 3], seed: k * 7 + i * 3 + m, color: i ? mix(rock, look.earth, 0.22 * i) : rock, depth: 10 }); x += L; }
  }
  const last = HIGH + up(RINGS); stone(w, look, { shape: [[-118, last], [118, last], [118, last + 46], [-118, last + 46]], y: [0, 3], seed: 400, depth: 9 }); w.done();
  g.line([[-r0, 0], [r0, 0]], { stroke: look.edge, width: 1.4 });
}
