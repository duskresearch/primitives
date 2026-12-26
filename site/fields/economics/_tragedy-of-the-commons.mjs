// The meadow as a thing with weight: a thick slab cut out of the ground, with earth, roots and stones on its cut side.
import { hash, range, TAU, wobble } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { cam, meadow } from "./parts.mjs";

/** r, deep: half its width and depth. low: how far below the grass the cloth lies. bare(x, y): 0 grass, 1 earth. */
export function turf(w, look, { r, deep, low, bare, sway }) {
  const rim = range(73, (i) => { const a = (i / 72) * TAU, q = 1 + 0.05 * wobble(4 + 5 * Math.cos(a), 5) + 0.04 * wobble(9 + 4 * Math.sin(a), 8); return [r * q * Math.cos(a), deep * q * Math.sin(a)]; });
  const soil = mix(look.wood, look.ground, 0.3), L = w.light, k = (0.62 / L[2]) * -low, at = ([x, y], z) => w.p([x, y, z]);
  // its shadow on the cloth
  w.paint([0, 0, low], () => w.g.poly(range(5, (j) => rim.map(([x, y]) => w.p([x - (L[0] * k * j) / 4, y - (L[1] * k * j) / 4, low]))), { fill: look.shadow, alpha: 0.5 }), { layer: -4 });
  const sides = range(72, (i) => { const a = rim[i], b = rim[i + 1], n = [b[1] - a[1], a[0] - b[0], 0], l = Math.hypot(...n); return { i, a, b, n: n.map((v) => v / l) }; }).filter((s) => w.faces(s.n));
  w.paint([0, 0, low / 2], () => {
    const g = w.g, K = cam(w).k, m = (s, u) => [s.a[0] + (s.b[0] - s.a[0]) * u, s.a[1] + (s.b[1] - s.a[1]) * u];
    for (const s of sides) { const c = w.tone(s.n, shade(soil, 0.06), 0); g.poly([at(s.a, 0), at(s.b, 0), at(s.b, low), at(s.a, low)], { fill: c, stroke: c, width: 0.8 }); }
    for (const s of sides) { const c = w.tone(s.n, shade(soil, -0.34), 0), z = (i) => -2.6 - 1.6 * hash(i, 21); g.poly([at(s.a, 0), at(s.b, 0), at(s.b, z(s.i + 1)), at(s.a, z(s.i))], { fill: c, stroke: c, width: 0.6 }); }
    for (const s of sides) {
      if (s.n.reduce((a, v, j) => a + v * w.eye[j], 0) < 0.3) continue; // too close to the turn of the slab
      if (hash(s.i, 31) > 0.45) { const p = m(s, hash(s.i, 32)), z = low * (0.5 + 0.3 * hash(s.i, 33)); g.ellipse(at(p, z), (1.2 + 1.3 * hash(s.i, 34)) * K, (0.9 + 0.7 * hash(s.i, 35)) * K, { fill: mix(soil, look.paper, 0.38), stroke: shade(soil, -0.5), width: 0.7 }); }
      if (hash(s.i, 36) > 0.35) { const p = m(s, hash(s.i, 37)), q = m(s, hash(s.i, 38)); g.line([at(p, -2), at([(p[0] * 2 + q[0]) / 3, (p[1] * 2 + q[1]) / 3], low * 0.4), at([(p[0] + q[0]) / 2, (p[1] + q[1]) / 2], low * (0.5 + 0.3 * hash(s.i, 39)))], { stroke: mix(soil, look.paper, 0.3), width: 0.9, alpha: 0.75 }); }
    }
    if (sides.length) { const l = [...sides].sort((p, q) => p.i - q.i); g.line(l.map((s) => [at(s.a, low), at(s.b, low)]), { stroke: look.edge, width: 1.3, cap: "round" }); }
  }, { layer: -3.5 });
  meadow(w, look, { at: [0, 0], r, deep, bare, sway });
  // grass that hangs over the cut
  w.paint([0, 0, 0], () => {
    const g = w.g, K = cam(w).k, blades = [[], []];
    for (const s of sides) range(4, (j) => { const u = (j + hash(s.i * 4 + j, 41)) / 4, p = [s.a[0] + (s.b[0] - s.a[0]) * u, s.a[1] + (s.b[1] - s.a[1]) * u], full = 1 - bare(p[0] * 0.94, p[1] * 0.94); if (full < 0.5) return; const o = at(p, 0.6), h = (3 + 4 * hash(s.i * 4 + j, 42)) * full, e = at(p, -h); blades[j % 2].push([[o[0] - 1.3 * K, o[1]], [o[0] + 1.3 * K, o[1]], [e[0] + (hash(s.i + j, 43) - 0.5) * 3 * K, e[1]]]); });
    blades.forEach((l, i) => l.length && g.poly(l, { fill: shade(look.grass, i ? 0.12 : -0.16) }));
  }, { layer: -2.9 });
}
