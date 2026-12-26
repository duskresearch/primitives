// A loaf baked in a tin, cut into slices of any thickness. Each slice is one solid: a band of crust with its own light, and a cut face full of holes.
import { TAU, clamp, hash, rad, range } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { cam, cast, curve } from "./parts.mjs";

const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
// ---- The outline of the loaf seen from its end: [sideways, up]. Straight sides from the tin, then the top that rose over the edge
const HALF = curve([[0, 0], [38, 0], [57, 0.4], [63.5, 5], [65.5, 20], [67, 44], [68, 61], [70.5, 67], [75.6, 75], [76.6, 88], [71, 102], [57, 113], [33, 119.6], [0, 121.4]], 3);
export const TALL = 121.4, WIDE = 76.6;
const OUT = [...HALF, ...HALF.slice(1, -1).reverse().map(([y, z]) => [-y, z])], N = OUT.length;
const NOR = OUT.map((_, i) => { const a = OUT[(i + N - 1) % N], b = OUT[(i + 1) % N], d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...d) || 1; return [d[1] / l, -d[0] / l]; });
const INN = OUT.map((p, i) => [p[0] - NOR[i][0] * 3, p[1] - NOR[i][1] * 3]);
const inside = ([y, z], pad) => { let c = false; for (let i = 0, j = N - 1; i < N; j = i++) { const a = OUT[i], b = OUT[j]; if (a[1] > z !== b[1] > z && y < ((b[0] - a[0]) * (z - a[1])) / (b[1] - a[1]) + a[0]) c = !c; } return c && OUT.every((q) => Math.hypot(q[0] - y, q[1] - z) > pad); };

// ---- The holes the gas left: many small, a few large, uneven, pressed flat along the crust. Four different cuts. The light always comes from the top of the slice
const HOLES = range(4, (v) => {
  const l = []; for (let i = 0; i < 2600 && l.length < 250; i++) { const p = [(hash(i, 40 + v) - 0.5) * 152, hash(i, 50 + v) * 121], big = i < 420 ? hash(i, 60 + v) ** 5 : 0, r = (0.4 + 0.75 * hash(i, 61 + v) ** 2 + 5.4 * big) * (0.7 + (0.55 * p[1]) / 121); if (!inside(p, r + 5) || l.some((h) => Math.hypot(h.p[0] - p[0], h.p[1] - p[1]) < h.r + r + 0.8)) continue; l.push({ p, r, k: 0.42 + 0.4 * hash(i, 62 + v), a: Math.atan2(p[1] - 52, p[0]) + Math.PI / 2 + (hash(i, 63 + v) - 0.5) * 1.3, b: [hash(i, 64 + v) * 6, hash(i, 65 + v) * 6] }); }
  return l;
});
/** Uneven rounds: move shifts each one by a share of its own size, k scales it. */
const rounds = (list, k = 1, move = [0, 0]) => (p) => { for (const h of list) { const n = h.r > 1.4 ? 10 : 6, c = Math.cos(h.a), d = Math.sin(h.a), at = range(n, (i) => { const t = (i / n) * TAU, q = h.r * k * (1 + 0.17 * Math.sin(2 * t + h.b[0]) + 0.13 * Math.sin(3 * t + h.b[1])), x = q * Math.cos(t), y = q * h.k * Math.sin(t); return [h.p[0] + move[0] * h.r + x * c - y * d, h.p[1] + move[1] * h.r * h.k + x * d + y * c]; }), mid = (i) => [(at[i % n][0] + at[(i + 1) % n][0]) / 2, (at[i % n][1] + at[(i + 1) % n][1]) / 2]; p.moveTo(...mid(0)); for (let i = 1; i <= n; i++) p.quadraticCurveTo(...at[i % n], ...mid(i)); p.closePath(); } return p; };
const stamp = (make) => { let path; return (x) => { if (typeof Path2D === "undefined") { x.beginPath(); make(x); return []; } return [(path ??= make(new Path2D()))]; }; };
const LIPS = HOLES.map((l) => stamp(rounds(l, 1.1, [0.05, -0.2]))), PITS = HOLES.map((l) => stamp(rounds(l))), DEEP = HOLES.map((l) => stamp(rounds(l.filter((h) => h.r > 1.1), 0.78, [-0.04, 0.24]))), OPEN = HOLES.map((l) => stamp(rounds(l.filter((h) => h.r > 1.9), 0.82)));

/** Slices that all lean by the same angle: 0 stands as in the loaf, 90 lies on its left face. */
export function slicer(w, look, lean = 0) {
  const g = w.g, x = g.ctx, px = g.px, k = cam(w).k, th = rad(lean), A3 = [Math.cos(th), 0, Math.sin(th)], U3 = [-Math.sin(th), 0, Math.cos(th)], Y3 = [0, 1, 0], o = w.p([0, 0, 0]), flat = (d) => { const p = w.p(d); return [p[0] - o[0], p[1] - o[1]]; }, A = flat(A3), Y = flat(Y3), U = flat(U3);
  const on = ([y, z]) => [y * Y[0] + z * U[0], y * Y[1] + z * U[1]], Q = OUT.map(on), I = INN.map(on), up = dot3(U3, w.eye), front = dot3(A3, w.eye) >= 0, wall = ([a, b]) => [Y3[0] * a + U3[0] * b, a, U3[2] * b];
  // baked: dark at the bottom, paler where the tin held it, brown on top, with the pale split that opens along the middle as it rises
  const bake = (() => { const s = [[0, shade(look.wheat, -0.5)], [6, mix(look.wheat, look.wood, 0.42)], [36, mix(look.wheat, look.wood, 0.14)], [59, shade(look.wheat, 0.08)], [68, mix(look.wheat, look.paper, 0.56)], [76, mix(look.wheat, look.paper, 0.1)], [88, mix(look.wheat, look.wood, 0.4)], [106, mix(look.wheat, look.wood, 0.68)], [119, mix(look.wheat, look.wood, 0.5)]]; return ([y, z]) => { if (z > 119.5) return Math.abs(y) < 6 ? mix(look.wheat, look.paper, 0.5) : Math.abs(y) < 16 ? mix(look.wheat, look.wood, 0.85) : s.at(-1)[1]; const i = Math.max(1, s.findIndex((q) => q[0] >= z)); return mix(s[i - 1][1], s[i][1], clamp((z - s[i - 1][0]) / (s[i][0] - s[i - 1][0]))); }; })();
  // the part of the crust that faces the reader, and its light, which only changes across the loaf and never along it
  const seen = NOR.map(([a, b]) => a * w.eye[1] + b * up > 0), runs = range(N).filter((i) => seen[i] && !seen[(i + N - 1) % N]).map((i) => { const run = [(i + N - 1) % N]; for (let c = 0; seen[(i + c) % N] && c < N; c++) run.push((i + c) % N); run.push((run.at(-1) + 1) % N); return run; });
  const la = Math.hypot(...A) || 1, across = [-A[1] / la, A[0] / la];
  // seen from its end the shoulder hides the waist below it, so the crust is one band or two: the wall first, then the top that hangs over it
  const bands = runs.map((run) => { const q = run.map((i) => Q[i][0] * across[0] + Q[i][1] * across[1]), lo = Math.min(...q), hi = Math.max(...q); let m = 0; const stops = run.map((i, j) => [(q[j] - lo) / (hi - lo || 1), w.tone(wall(NOR[i]), bake(OUT[i]), 0.26)]); if (q[0] > q.at(-1)) stops.reverse(); for (const s of stops) s[0] = m = clamp(Math.max(m, s[0]));
    return { run, wide: run.map((i) => Q[i]), crust: g.linear(across.map((v) => v * lo), across.map((v) => v * hi), stops), high: Math.max(...run.map((i) => OUT[i][1])) }; }).sort((a, b) => a.high - b.high);
  const face = A3.map((v) => (front ? v : -v)), crumb = w.tone(face, shade(look.paper, 0.16), 0), rim = w.tone(face, mix(look.wheat, look.wood, 0.4), 0), soft = mix(crumb, look.wheat, 0.42), pit = mix(crumb, look.wheat, 0.62), deep = mix(mix(crumb, look.wheat, 0.6), look.wood, 0.62), lit = shade(crumb, 0.6), gloom = mix(look.wood, look.shadow, 0.28);
  const L = [dot3(w.light, Y3), dot3(w.light, U3)], reach = Math.abs(dot3(w.light, A3)) || 1, path = (l, a = 0) => { x.beginPath(); l.forEach((p, i) => (i ? x.lineTo(p[0] + a * A[0], p[1] + a * A[1]) : x.moveTo(p[0] + a * A[0], p[1] + a * A[1]))); x.closePath(); };
  const ends = [0, 1].map((i) => [Math.min(...Q.map((v) => v[i])), Math.max(...Q.map((v) => v[i]))]), V = g.env.view, local = () => x.transform(Y[0], Y[1], U[0], U[1], 0, 0);
  return {
    /** at: the lower left edge. t: how thick. cap: 0 hides the cut face, 1 leaves it plain, 2 shows its holes. dark: how far the slice in front of the light stands. holes: 0 to 1, see the cloth through it. on: a coin lying on it, [sideways, up] */
    slab(at, t, { seed = 0, cap = 2, dark = 0, dim = 1, holes = 0, on: coinAt = null, press = 1 } = {}) {
      if (t < 0.02) return; const p = w.p(at), edge = 6 * px; if ([0, 1].some((i) => p[i] + ends[i][1] + Math.max(0, t * A[i]) < V[i] - edge || p[i] + ends[i][0] + Math.min(0, t * A[i]) > V[i + 2] + edge)) return; const jig = on([(hash(seed, 71) - 0.5) * 2, 0]); x.save(); x.translate(p[0] + jig[0], p[1] + jig[1]); x.lineJoin = "round";
      const h = hash(seed, 72) - 0.5, pen = clamp((t * la) / px / 6, 0.3, 1); for (const { run, wide, crust } of bands) { // pen: very thin slices get thinner outlines, or the loaf turns black
      x.beginPath(); wide.forEach((v, i) => (i ? x.lineTo(v[0], v[1]) : x.moveTo(v[0], v[1]))); for (let i = wide.length - 1; i >= 0; i--) x.lineTo(wide[i][0] + t * A[0], wide[i][1] + t * A[1]); x.closePath();
      x.strokeStyle = look.edge; x.lineWidth = 2.2 * px * pen; x.stroke(); x.fillStyle = crust; x.fill(); x.fillStyle = h > 0 ? alpha(look.wood, h * 0.3) : alpha(look.paper, -h * 0.22); x.fill();
      // blisters in the crust, only near enough to see them
      if (k / px > 2.2) { x.save(); x.clip(); for (let i = 0; i < 170; i++) { const c = Math.floor(hash(i, seed + 80) * N); if (!run.includes(c)) continue; const a = hash(i, seed + 81) * t, v = Q[c], r = (0.25 + 0.75 * hash(i, seed + 82) ** 2) * k; x.beginPath(); x.ellipse(v[0] + a * A[0], v[1] + a * A[1], r, r * 0.6, 0, 0, TAU); x.fillStyle = alpha(look.wood, 0.3); x.fill(); } x.restore(); } }
      if (cap) {
        const a = front ? t : 0; path(Q, a); x.strokeStyle = look.edge; x.lineWidth = 1.6 * px * (cap < 2 ? pen : 1); x.stroke(); x.fillStyle = rim; x.fill(); if (cap < 2) { x.restore(); return; } path(I, a); x.fillStyle = crumb; x.fill(); x.save(); x.clip();
        x.strokeStyle = soft; x.globalAlpha = 0.5; x.lineWidth = 5 * k; x.stroke(); x.globalAlpha = 0.45; x.lineWidth = 1.8 * k; x.stroke(); x.globalAlpha = 1; x.translate(a * A[0], a * A[1]);
        { x.save(); local(); const n = seed % 4, put = (color, kind) => { x.fillStyle = color; x.fill(...kind[n](x)); }; if (k / px > 0.9) put(lit, LIPS); put(pit, PITS); put(deep, DEEP); if (holes > 0) put(alpha(mix(look.ground, look.shadow, 0.3), holes), OPEN); x.restore(); }
        if (dark && dim > 0) { const s = dark / reach, d = on([-L[0] * s, -L[1] * s]); x.beginPath(); Q.forEach((v, i) => (i ? x.lineTo(v[0] + d[0], v[1] + d[1]) : x.moveTo(v[0] + d[0], v[1] + d[1]))); x.closePath(); x.fillStyle = alpha(gloom, 0.46 * dim); x.fill(); }
        if (coinAt) for (const v of [0.2, 0.62]) { const c = on([coinAt[0] - (L[0] / reach) * 5 * v, coinAt[1] - (L[1] / reach) * 5 * v]); x.save(); x.translate(...c); local(); x.beginPath(); x.arc(0, 0, 20.4, 0, TAU); x.restore(); x.fillStyle = alpha(gloom, 0.42 * press); x.fill(); }
        x.restore();
      }
      x.restore();
    },
    /** The shadow on the cloth of everything from at to at + t. */
    shade: (at, t) => cast(w, OUT.filter((_, i) => i % 4 === 0).flatMap(([y, z]) => [0, t].map((a) => [at[0] + a * A3[0] + z * U3[0], at[1] + y, at[2] + a * A3[2] + z * U3[2]]))),
  };
}

/** Crumbs on the cloth, most of them where the knife has been. */
export function crumbs(w, look, span) {
  w.paint([0, 0, 0], () => { const g = w.g, k = cam(w).k; for (let i = 0; i < 64; i++) { const at = [-128 + (span + 128) * hash(i, 91) ** 1.7, (hash(i, 92) > 0.4 ? -1 : 1) * (84 + 30 * hash(i, 93) ** 1.6), 0], r = (0.5 + 1.5 * hash(i, 94) ** 2) * k, p = w.p(at), pts = range(5, (j) => { const a = (j / 5) * TAU + hash(i, 95) * 6, q = r * (0.7 + 0.5 * hash(i * 5 + j, 96)); return [q * Math.cos(a), q * Math.sin(a) * 0.75]; }); g.with({ at: p }, () => { g.poly(pts.map(([a, b]) => [a + r * 0.5, b + r * 0.45]), { fill: look.shadow, alpha: 0.5 }); g.poly(pts, { fill: mix(shade(look.paper, 0.05), look.wheat, hash(i, 97) * 0.8) }); }); } }, { layer: -2 });
}
