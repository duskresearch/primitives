// The escape wheel, the fork and the line of light for this page. The shapes are the ones in parts.mjs. The camera comes so close here that their curves are drawn with more points and the light with a softer edge.
import { TAU, add, clamp, lerp, mod, polar, rad, range, smooth, sub, through, turn, unit } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { ESC, bar, circle, crossings, onPlane, rounded, slab } from "./parts.mjs";

const back = (r) => [...r].reverse();
/** Cut every corner of a closed outline twice, so that short straight pieces become a curve. */
const soft = (pts, times = 2) => { for (; times > 0; times--) pts = pts.flatMap((p, i) => { const q = pts[(i + 1) % pts.length]; return [[lerp(p[0], q[0], 0.25), lerp(p[1], q[1], 0.25)], [lerp(p[0], q[0], 0.75), lerp(p[1], q[1], 0.75)]]; }); return pts; };

// one of the 15 hooked teeth, from its sharp front corner around the valley to the heel of the next tooth
const HOOK = [[46, 0], [44.6, -1.4], [42.4, -2.3], [39.6, -2.9], [37, -2.9], [34.9, -1.9], [33.6, 0.6], [33.1, 4], [33.2, 10.6], [33.7, 14], [34.9, 16.2], [37, 17.6], [40, 18.2], [43, 18.1], [45.4, 17.8], [47.44, 19.5]].map(([r, a]) => polar(r, rad(a)));
const VALLEY = [...through(HOOK, 5).slice(0, 75), HOOK[15]];
const WHEEL = [range(15, (i) => VALLEY.map((p) => turn(p, rad(60 + i * 24)))).flat(), ...crossings(4, 11, 28.5, 5).map((r) => soft(r, 1)), circle(2.4, 32)];
export const steps = (w, look, o) => slab(w, look, WHEEL, { color: look.steel, h: 5, grooves: [7], ...o });

const E = [0, -ESC.d], stone = (L, D, u) => { const U = polar(1, rad(u)), a = polar(ESC.r + 1.62, rad(L), E), b = polar(ESC.r - 0.7, rad(D), E); return [a, b, add(b, U, 10.5), add(a, U, 10.5)]; };
const STONES = [stone(60, 66, 48), stone(120, 126, 108)];
const BODY = (() => {
  const band = (r, a, b, n) => range(n + 1, (i) => polar(r, rad(lerp(a, b, i / n)), E)), arm = [...through([[12.6, 7.6], [7.4, 12.6], [4.4, 19], [2.8, 28], [2.3, 38], [2.4, 48], [4.6, 53.4], [10.4, 57], [13.2, 61], [13, 66.5]], 5), [10.4, 67.4], [7.6, 65], [3.3, 64.6], [3.1, 56.5]];
  return [soft(rounded([...band(50.6, 131.5, 98, 9), ...band(47.8, 95, 85, 3), ...band(50.6, 82, 49.5, 9), ...band(60, 48.5, 72, 7), ...arm, ...back(arm).map(([p, q]) => [-p, q]), ...band(60, 108, 132.5, 7)], 2.4)), circle(2.2, 24)];
})();
/** The fork with its two ruby stones. o: { at, dir, lever, cast } as for palletFork in parts.mjs. */
export function fork(w, look, { at: [x, y, z], dir, lever = 0, h = 6, cast }) {
  const T = dir - Math.PI / 2 + lever, mid = (s, i, j, u) => [lerp(s[i][0], s[j][0], u), lerp(s[i][1], s[j][1], u)];
  slab(w, look, BODY, { at: [x, y, z], h, color: look.steel, angle: T, cast });
  for (const s of STONES) {
    slab(w, look, [s], { at: [x, y, z + 0.4], h, color: look.ruby, angle: T, shine: 0.3 });
    // a cut stone: one bright band across it, and a thin bright edge on the side of the light
    w.paint([x, y, z + h], (g) => onPlane(w, [x, y, z + h + 0.4], () => { const band = (a, b, k) => w.g.poly([mid(s, 0, 3, a), mid(s, 1, 2, a), mid(s, 1, 2, b), mid(s, 0, 3, b)].map((p) => turn(p, T)), { fill: shade(look.ruby, 0.6), alpha: k }); band(0.2, 0.4, 0.5); band(0.46, 0.5, 0.4); }), { layer: z + h + 0.45 });
  }
  return bar(w, look, [x, y, z + h], [x, y, z + h + 10], 2.4, { layer: z + h + 0.4 });
}

/** The push of the spring: a line of light with brighter pulses running along it, soft at its edges however close the reader is. o: { thick, run, gap, alpha, layer } as for push in parts.mjs. tail: the part of it, counted from its end, over which it grows thin. */
export function light(w, look, pts, { thick = 3, run = 0, gap = 60, alpha: a = 1, layer, tail = 0 }) {
  if (a < 0.004) return w;
  const { g } = w, q = pts.map((p) => w.p(p)), v = g.env.view, far = thick * 4, last = q.length - 1;
  if ([0, 1].some((k) => q.every((p) => p[k] < v[k] - far) || q.every((p) => p[k] > v[k + 2] + far))) return w;
  return w.paint(pts[pts.length >> 1], () => {
    const big = clamp((thick / g.px - 5) / 20), rings = Math.round(lerp(5, 16, big)), base = shade(look.blue, 0.14), long = [0]; for (let i = 1; i <= last; i++) long.push(long[i - 1] + Math.hypot(q[i][0] - q[i - 1][0], q[i][1] - q[i - 1][1]));
    const bright = q.map((_, i) => { const u = mod((long[i] - run) / gap, 1); return 0.2 + 0.8 * smooth(clamp(1 - Math.abs(u - 0.5) / 0.4)); }), out = q.map((_, i) => { const n = unit(sub(q[Math.min(last, i + 1)], q[Math.max(0, i - 1)])), h = (thick / 2) * (tail ? Math.max(0.05, smooth(clamp((1 - i / last) / tail))) : 1); return [-n[1] * h, n[0] * h]; });
    const side = (k) => q.map((p, i) => add(p, out[i], k)), whole = (k, o) => (tail ? g.poly([...side(k), ...side(-k).reverse()], { fill: o.stroke, ...o, stroke: null }) : g.line(q, { ...o, thick: thick * k, join: "round", cap: "round" }));
    for (let i = 0; i < rings; i++) { const k = (i + 0.5) / rings; whole(lerp(5.2, 1.1, k ** 0.7), { stroke: look.blue, alpha: ((0.62 * k) / rings) * a, blend: "screen" }); }
    whole(1, { stroke: shade(look.blue, -0.05), alpha: a }); whole(0.84, { stroke: base, alpha: a });
    for (let j = 0, N = Math.round(lerp(3, 9, big)); j < N; j++) {
      const t = (j + 1) / N, wide = lerp(0.84, 0.16, t), top = mix(look.wind, shade(look.wind, 0.8), t), A = side(wide), B = side(-wide);
      for (let i = 1; i <= last; i++) { const k = clamp(((bright[i] + bright[i - 1]) / 2) * 1.7 - t * 0.7), c = mix(base, top, k); if (k > 0.02) g.poly([A[i - 1], A[i], B[i], B[i - 1]], { fill: c, stroke: c, width: 0.5, alpha: a }); }
    }
  }, { layer });
}
