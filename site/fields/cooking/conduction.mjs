// An iron pan over a gas flame, with five pats of butter along its handle. They melt in order, because heat walks along the iron.
// Go inside the metal: atoms shake their neighbors and stay home, and loose electrons run ahead. Then cut the egg open, where the same heat only creeps.
import { P, TAU, add, along, clamp, hash, lerp, part, phase, range, smooth, spread, wobble } from "../../engine/math.mjs";
import { alpha, mix, ramp, shade } from "../../engine/color.mjs";
import { flameShape, roundStops, whiteAt, yolkAt } from "./parts.mjs";

// ---- Sizes. One unit is half a millimeter. The pan is 23 cm across, its handle 13.6 cm long and 8 mm thick.
const R = 230, FOOT = 194, H = 50, X0 = 228, X1 = 500, STUB = 260, THICK = 16, ZT = 44, PATS = [286, 326, 366, 406, 446];
// ---- Heat along the handle, worked out from the clock: it spreads along the bar and leaks into the kitchen air on the way.
const N = 68, DX = 0.136 / N, EVERY = 6, LAST = 12, LEAK = (12 * 0.054) / 1.5e-4; // half centimeters of handle, and watts lost for each degree and cubic meter
const panAt = (min) => 20 + 170 * (1 - Math.exp((-min * 60) / 80));
function history(wood) {
  const k = range(N + 1, (i) => (wood && i * DX * 2000 > STUB - X0 ? 0.15 : 50)), c = k.map((v) => (v < 1 ? 1e6 : 50 / 1.4e-5)), dt = 0.12, rows = []; let T = Array(N + 1).fill(20);
  for (let n = 0, all = (LAST * 60) / dt; n <= all; n++) {
    if (n % Math.round(EVERY / dt) === 0) rows.push(T); const U = [...T]; T[0] = U[0] = panAt((n * dt) / 60);
    for (let i = 1; i <= N; i++) { const a = (2 * k[i] * k[i - 1]) / (k[i] + k[i - 1]), b = i < N ? (2 * k[i] * k[i + 1]) / (k[i] + k[i + 1]) : 0; U[i] = T[i] + (dt / c[i]) * ((a * (T[i - 1] - T[i]) + b * ((T[i + 1] ?? 0) - T[i])) / DX ** 2 - LEAK * (T[i] - 20)); }
    T = U;
  }
  return rows;
}
const PAST = [history(false), history(true)];
const row = (wood, min) => { const u = clamp((min * 60) / EVERY, 0, PAST[0].length - 1), a = Math.floor(u), A = PAST[wood][a], B = PAST[wood][Math.min(a + 1, PAST[0].length - 1)]; return A.map((v, i) => lerp(v, B[i], u - a)); };
const read = (T, x) => { const u = clamp((x - X0) / (X1 - X0)) * N, i = Math.min(N - 1, Math.floor(u)); return lerp(T[i], T[i + 1], u - i); };
const SOFT = 34; // butter gives way at about this many degrees
const front = (T) => { if (T[N] >= SOFT) return X1; for (let i = N; i > 0; i--) if (T[i - 1] >= SOFT) return X0 + ((i - 1 + (T[i - 1] - SOFT) / Math.max(1e-6, T[i - 1] - T[i])) / N) * (X1 - X0); return X0; };
const FRONTS = PAST.map((h) => h.map(front)); // 34 degrees reaches the tip of the iron handle after 4 minutes
/** The egg over the hot iron: degrees at a height of mm above the pan. */
const erfc = (z) => { const t = 1 / (1 + 0.5 * z); return t * Math.exp(-z * z - 1.26551223 + t * (1.00002368 + t * (0.37409196 + t * (0.09678418 + t * (-0.18628806 + t * (0.27886807 + t * (-1.13520398 + t * (1.48851587 + t * (-0.82215223 + t * 0.17087277))))))))); };
const eggAt = (min, mm) => 20 + (Math.min(100, panAt(min)) - 20) * erfc(mm / 2 / Math.sqrt(0.14 * Math.max(0.5, min * 60)));

// ---- Seen from any side: yaw turns the pan, pitch 90 looks straight down on it and 0 from the side.
const view = (yaw, pitch) => { const a = yaw / 57.2958, b = pitch / 57.2958, ca = Math.cos(a), sa = Math.sin(a), s = Math.sin(b), c = Math.cos(b); return { s, c, far: (x, y) => x * sa + y * ca, p: (x, y, z) => [x * ca - y * sa, -(x * sa + y * ca) * s - z * c], flat: (r, z, n = 96) => range(n, (i) => [r * Math.cos((i / n) * TAU), r * Math.sin((i / n) * TAU) * s - z * c]) }; };
const hull = (pts) => { const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (L) => { const h = []; for (const q of L) { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (q[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (q[0] - h.at(-2)[0]) <= 0) h.pop(); h.push(q); } return h.slice(0, -1); }; return [...half(p), ...half(p.reverse())]; };
/** A flat shape with a thickness: its sides are drawn as a stack, so the outline is right from every side. */
function slab(g, C, shape, z0, z1, { top, side, edge, width = 1.4 }) {
  const n = Math.max(2, Math.min(14, Math.ceil(((z1 - z0) * C.c) / (1.6 * g.px)))), at = (z) => shape.map(([x, y]) => C.p(x, y, z)), L = range(n + 1, (i) => at(lerp(z0, z1, i / n)));
  for (const l of L) g.poly(l, { stroke: edge, width: width * 2, join: "round" }); for (const l of L) g.poly(l, { fill: side }); g.poly(L[n], { fill: top, stroke: edge, width: width * 0.6 });
}
const hot = (look, T, base = look.iron) => mix(base, look.heat, 0.64 * part(T, 26, 185));
const half = (x) => lerp(lerp(36, 15, smooth(part(x, X0 - 10, 292))), 24, smooth(part(x, 300, 452)));
const outline = (x0, x1, grow = 0) => { const n = 26, w = (x) => half(x) + grow, end = x1 - w(x1), up = range(n, (i) => { const x = lerp(x0, end, i / (n - 1)); return [x, w(x)]; }), tip = range(13, (i) => { const a = Math.PI / 2 - (i / 12) * Math.PI; return [end + w(end) * Math.cos(a), w(end) * Math.sin(a)]; }); return [...up, ...tip, ...up.map(([x, y]) => [x, -y]).reverse()]; };
const TEAR = range(30, (i) => { const a = (i / 30) * TAU; return [479 + 11 * Math.cos(a) - (Math.cos(a) < 0 ? 9 * Math.cos(a) ** 2 : 0), 8.4 * Math.sin(a) * (Math.cos(a) < 0 ? 1 - 0.55 * Math.cos(a) ** 2 : 1)]; });
function handle(g, look, C, T, { wood, slide }) {
  g.with({ at: wood ? C.p(0, -slide, 0) : C.p(slide, 0, 0) }, () => {
    const body = outline(wood ? STUB - 6 : X0 - 24, X1), a = C.p(X0, 0, ZT), b = C.p(X1, 0, ZT), base = wood ? look.wood : look.iron, run = (k) => g.linear(a, b, range(15, (i) => [i / 14, shade(hot(look, read(T, lerp(X0, X1, i / 14)), base), k)]));
    if (wood) slab(g, C, outline(X0 - 24, STUB).slice(0, 26).concat(outline(X0 - 24, STUB).slice(-26)), ZT - THICK + 3, ZT - 2, { top: hot(look, read(T, X0 + 12)), side: shade(hot(look, read(T, X0 + 12)), -0.35), edge: look.edge });
    slab(g, C, body, ZT - THICK, ZT, { top: run(wood ? 0.1 : 0.12), side: run(-0.38), edge: look.edge });
    const on = (pts, z = ZT) => pts.map(([x, y]) => C.p(x, y, z));
    if (wood) {
      g.with({ clip: on(body) }, () => { for (let i = 0; i < 11; i++) g.line(on(range(30, (j) => { const x = lerp(STUB, X1, j / 29); return [x, (i - 5) * 4.4 + 2.2 * wobble(x * 0.02 + i * 0.5, 7)]; })), { stroke: shade(look.wood, i % 3 ? -0.28 : -0.45), width: 1, alpha: 0.7 }); });
      slab(g, C, [[STUB - 12, half(STUB) + 2], [STUB + 6, half(STUB) + 1], [STUB + 6, -half(STUB) - 1], [STUB - 12, -half(STUB) - 2]], ZT - THICK - 1, ZT + 1.5, { top: g.linear(C.p(STUB, 24, ZT), C.p(STUB, -24, ZT), [[0, shade(look.butter, 0.1)], [0.35, shade(look.butter, 0.6)], [1, shade(look.butter, -0.3)]]), side: shade(look.butter, -0.4), edge: look.edge });
    } else { const rim = outline(X0 + 14, X1 - 6, -5.5); g.poly(on(rim, ZT - 0.5), { fill: run(-0.16) }).line(on(rim.slice(0, 32)), { stroke: look.edge, width: 1, alpha: 0.7 }).line(on(rim.slice(32)), { stroke: shade(look.iron, 0.6), width: 1, alpha: 0.7 }); }
    const c = C.p(479, 0, ZT), d = C.p(479, 0, ZT - THICK); g.poly(on(TEAR), { fill: shade(base, -0.6), stroke: look.edge, width: 1.2 }); g.with({ clip: on(TEAR) }, () => g.with({ at: [d[0] - c[0], d[1] - c[1]] }, () => g.poly(on(TEAR), { fill: mix(look.ground, look.shadow, 0.27) })));
    PATS.forEach((x, i) => pat(g, look, C, x, smooth(part(read(T, x), 31, 46)), i));
  });
}
/** A pat of butter: a cold square, then a slumping one, then a pool that runs over the edge. */
function pat(g, look, C, x, m, i) {
  const w = half(x), pool = smooth(part(m, 0.12, 0.95)), liquid = mix(look.butter, look.yolk, 0.32), round = (rx, ry, z, k, wob = 0) => range(44, (j) => { const a = (j / 44) * TAU, c = Math.cos(a), s = Math.sin(a), q = 1 + wob * wobble(j * 0.35 + i * 9, i) * Math.sin((j / 44) * Math.PI); return C.p(x + rx * q * Math.sign(c) * Math.abs(c) ** k, ry * q * Math.sign(s) * Math.abs(s) ** k, z); });
  if (m < 0.98) g.with({ at: [3.5 * (1 - m), 3.5 * (1 - m)] }, () => g.poly(round(13.5, 13.5, ZT, 0.3), { fill: look.edge, alpha: 0.45 * (1 - m) }));
  if (pool > 0) {
    const near = C.p(x, -w, ZT), long = (i % 2 ? 26 : 44) * smooth(part(m, 0.6, 1)); // it drips over the near edge
    if (long > 0.5) { const e = [near[0] + (i % 2 ? 1.5 : -1.5), near[1] - 1], L = long * Math.max(C.c, 0.25), A = C.p(x - 8, -w + 1.5, ZT), B = C.p(x + 8, -w + 1.5, ZT), d = [A, [e[0] - 2.4, e[1] + 6], [e[0] - 2, e[1] + L * 0.7], ...range(11, (j) => { const a = Math.PI - (j / 10) * Math.PI; return [e[0] + 3.6 * Math.cos(a), e[1] + L + 3.8 * Math.sin(a)]; }), [e[0] + 2, e[1] + L * 0.7], [e[0] + 2.4, e[1] + 6], B]; g.poly(d, { fill: g.linear([e[0] - 4, 0], [e[0] + 4, 0], [[0, shade(liquid, 0.45)], [1, shade(liquid, -0.15)]]), stroke: shade(liquid, -0.6), width: 1.1 }); g.poly([C.p(x - 8, -w * 0.4, ZT), C.p(x + 8, -w * 0.4, ZT), B, A], { fill: liquid }); }
    g.poly(round(lerp(11, 19, pool), lerp(11, w - 1.5, pool), ZT, 1, 0.12), { fill: g.linear(C.p(x - 10, 14, ZT), C.p(x + 10, -14, ZT), [[0, shade(liquid, 0.35)], [1, shade(liquid, -0.08)]]), stroke: shade(liquid, -0.55), width: 1.1 });
    g.line(range(9, (j) => C.p(x - 11 * pool + j * 1.3, (w - 7) * (0.55 + 0.06 * j), ZT)), { stroke: shade(look.white, 0.7), width: 2, alpha: 0.9 * pool });
  }
  const s = 13 * Math.sqrt(1 - m ** 1.5), h = 12 * (1 - m); if (s < 0.6) return; const k = lerp(0.24, 1, smooth(m * 1.6)), L = range(25, (j) => round(s, s, ZT + (h * j) / 24, k));
  for (const l of L) g.poly(l, { stroke: look.edge, width: 2.4, join: "round" }); for (const l of L) g.poly(l, { fill: shade(look.butter, -0.14) }); g.poly(L[24], { fill: shade(look.butter, 0.34), stroke: shade(look.butter, -0.35), width: 0.8 });
}
// ---- The fire and its stand, under the pan
const FIRE = -95, HOB = -132;
function fire(g, look, C, t, cut = false) {
  const legs = range(4, (i) => (i / 4) * TAU + 0.62), away = (a) => C.far(Math.cos(a), Math.sin(a)), jets = range(24, (i) => ((i + 0.31) / 24) * TAU).filter((a) => !cut || away(a) > 0).sort((a, b) => away(b) - away(a)), leg = (a) => { const c = Math.cos(a), s = Math.sin(a), pts = [C.p(120 * c, 120 * s, -5), C.p(206 * c, 206 * s, -5), C.p(214 * c, 214 * s, -14), C.p(214 * c, 214 * s, HOB)]; g.line(pts, { stroke: look.edge, thick: 12, join: "round" }).line(pts, { stroke: look.iron, thick: 9.4, join: "round" }).line(pts.map(([x, y]) => [x - 2.4, y - 1.6]), { stroke: shade(look.iron, 0.4), thick: 1.8, join: "round" }); };
  if (!cut) legs.filter((a) => away(a) > 0).forEach(leg);
  g.shadow(C.p(0, 0, HOB), 210, Math.max(8, 210 * C.s), 0.5);
  g.poly(hull([...C.flat(104, HOB), ...C.flat(92, FIRE - 14)]), { fill: g.linear([-104, 0], [104, 0], roundStops(look.iron)), stroke: look.edge, width: 1.3 }).poly(hull([...C.flat(84, FIRE - 14), ...C.flat(80, FIRE)]), { fill: g.linear([-84, 0], [84, 0], roundStops(look.butter)), stroke: look.edge, width: 1.2 }).poly(C.flat(80, FIRE), { fill: shade(look.butter, 0.2), stroke: look.edge, width: 0.9 });
  for (const a of jets) { const c = Math.cos(a), s = Math.sin(a), foot = C.p(84 * c, 84 * s, FIRE - 3), i = Math.round(a * 9), tall = (cut ? 110 : 90) * (0.93 + 0.09 * wobble(t * 6 + i, i)), tip = C.p((cut ? 98 : 136) * c, (cut ? 98 : 136) * s, FIRE + tall), h = Math.max(6, foot[1] - tip[1]), lean = tip[0] - foot[0] + 3 * wobble(t * 4 + i * 2, i + 30);
    if (cut) g.with({ clip: [[-400, 0], [400, 0], [400, 60], [-400, 60]] }, () => { const wide = 13 + 1.5 * wobble(t * 5 + i, i + 60), edge = (e) => range(15, (j) => [lerp(tip[0], foot[0], 0.012 * j) + e * (2.2 + wide * (1 - j / 14) ** 3.2), -0.6 + 1.5 * j]); g.poly([...edge(-1), ...edge(1).reverse()], { fill: g.linear([0, 0], [0, 20], [[0, mix(look.flame, look.water, 0.45)], [0.5, mix(look.flame, look.water, 0.7)], [1, alpha(look.water, 0)]]) }).line([edge(-1).slice(0, 8), edge(1).slice(0, 8)], { stroke: look.flame, width: 1 }); });
    g.poly(flameShape(foot, h, cut ? 31 : 21, lean), { fill: g.linear([0, foot[1]], [0, foot[1] - h], [[0, look.flame], [0.6, mix(look.flame, look.water, 0.4)], [1, alpha(look.water, cut ? 0.8 : 0.35)]]), stroke: look.flame, width: 1 }).poly(flameShape(foot, h * (cut ? 0.7 : 0.46), cut ? 17 : 13, lean * (cut ? 0.66 : 0.42)), { fill: mix(look.water, look.white, 0.78) }); }
  if (!cut) legs.filter((a) => away(a) <= 0).forEach(leg);
}
const LACE = (a) => 1 + 0.07 * Math.sin(2 * a + 0.6) + 0.055 * Math.sin(3 * a + 2) + 0.035 * Math.sin(5 * a) + 0.012 * Math.sin(11 * a);
function pan(g, look, C, min) {
  const T = panAt(min), lip = (r, z) => range(120, (i) => { const a = (i / 120) * TAU, spout = Math.exp(-(((Math.abs(((a / TAU) * 360) % 180 - 90)) / 9) ** 2)); return C.p((r + 13 * spout) * Math.cos(a), (r + 13 * spout) * Math.sin(a), z); }), skin = hot(look, T - 8), out = hull([...lip(R, H), ...C.flat(FOOT + 6, 10), ...C.flat(FOOT, 0)]);
  g.poly(out, { fill: g.linear([-R, 0], [R, 0], roundStops(skin)), stroke: look.edge, width: 1.6 });
  return () => {
    g.poly(lip(R, H), { fill: shade(skin, 0.3), stroke: look.edge, width: 1.4 }).poly(lip(R - 9, H - 1), { fill: g.linear([-R, 0], [R, 0], [[0, shade(skin, -0.52)], [0.4, shade(skin, -0.34)], [1, shade(skin, 0.02)]]), stroke: look.edge, width: 1 });
    g.with({ clip: lip(R - 9, H - 1) }, () => {
      const at = [0, -6 * C.c], floor = hot(look, T); g.poly(C.flat(FOOT - 6, 6), { fill: g.radial(at, FOOT, [[0, shade(floor, 0.08)], [0.75, floor], [1, shade(floor, -0.22)]]), stroke: shade(skin, -0.6), width: 1.1 });
      for (let r = 20; r < FOOT - 10; r += 7) g.poly(C.flat(r, 6), { stroke: shade(floor, r % 2 ? 0.14 : -0.2), width: 0.8, alpha: 0.6 }); // the marks of the lathe
      const blob = (k, z) => range(120, (i) => { const a = (i / 120) * TAU; return C.p(-6 + 122 * k * LACE(a) * Math.cos(a), 122 * k * LACE(a) * Math.sin(a), z); }), done = eggAt(min, 3.4), w = whiteAt(look, done), firm = part(done, 58, 70), crisp = part(min, 4, 11);
      g.with({ at: [7, 8] }, () => g.poly(blob(1, 6), { fill: look.edge, alpha: 0.42 }));
      g.poly(blob(1, 7), { fill: mix(shade(w, -0.24), look.crust, 0.75 * crisp), stroke: look.edge, width: 1.3, alpha: lerp(0.35, 1, firm) }).poly(blob(0.975 - 0.03 * crisp, 13), { fill: g.radial(C.p(-40, 50, 14), 190, [[0, shade(w, 0.45)], [0.6, w], [1, mix(shade(w, -0.1), look.crust, 0.35 * crisp)]]), alpha: lerp(0.3, 1, firm) });
      for (let i = 0; i < 16; i++) { const a = hash(i, 3) * TAU, d = 122 * LACE(a) * (0.62 + 0.3 * hash(i, 4)); g.circle(C.p(-6 + d * Math.cos(a), d * Math.sin(a), 13), 1.6 + 3 * hash(i, 5), { fill: shade(w, 0.4), stroke: shade(w, -0.35), width: 0.9, alpha: firm * 0.9 }); }
      const Y = [12, 6], a = 40, h = 28, base = C.p(...Y, 13), ry = Math.hypot(a * C.s, h * C.c), dome = range(72, (i) => { const u = (i / 72) * TAU; return [base[0] + a * Math.cos(u), base[1] + (Math.sin(u) > 0 ? a * C.s : ry) * Math.sin(u)]; }), y = yolkAt(look, eggAt(min, 9));
      g.with({ at: [5, 5] }, () => g.poly(dome, { fill: look.crust, alpha: 0.3 })).poly(dome, { fill: g.radial(base, 56, [[0, shade(y, 0.42)], [0.45, y], [1, shade(y, -0.3)]], add(base, [-15, -ry * 0.55])), stroke: shade(look.yolk, -0.5), width: 1.3 }).ellipse(add(base, [-15, -ry * 0.55]), 9, 5.5 * ry / a, { fill: shade(look.white, 0.7), alpha: 0.95 }, -0.5);
    });
  };
}
// ---- The pan and the egg cut in half, seen from the side
const topOf = (x) => 11.5 * Math.sqrt(Math.max(0, 1 - Math.abs((x + 6) / 124) ** 5)) + 5 * Math.exp(-(((Math.abs(x - 12) - 40) / 9) ** 2));
function section(g, look, min, tag) {
  const T = panAt(min), iron = hot(look, T), Y = [12, -7], q = (x) => [x, -8 - topOf(x)], face = [[-130, -8], ...range(121, (i) => q(lerp(-130, 118, i / 120))), [118, -8]], yolk = [...range(49, (i) => { const u = Math.PI + (i / 48) * Math.PI; return [Y[0] + 40 * Math.cos(u), -13 + 33 * Math.sin(u)]; }), ...range(25, (i) => { const u = (i / 24) * Math.PI; return [Y[0] + 40 * Math.cos(u), -13 + 3.4 * Math.sin(u)]; })];
  g.rect(-R, -H, 2 * R, H, { fill: g.linear([-R, 0], [R, 0], [[0, shade(iron, -0.55)], [0.5, shade(iron, -0.42)], [1, shade(iron, -0.3)]]) }).rect(-R, -H, 2 * R, 2.2, { fill: shade(iron, 0.28) }).line([[-R, -H + 2.2], [R, -H + 2.2]], { stroke: look.edge, width: 1 });
  const wall = [[-R, -H], [-FOOT - 4, -7], [-FOOT + 6, 0], [FOOT - 6, 0], [FOOT + 4, -7], [R, -H], [R - 9, -H], [FOOT - 8, -8], [-FOOT + 8, -8], [-R + 9, -H]];
  g.poly(wall, { fill: g.linear([0, 0], [0, -H], [[0, shade(iron, 0.1)], [1, shade(iron, -0.05)]]) }).hatch(wall, { stroke: shade(iron, -0.5), gap: 5, width: 0.9, alpha: 0.6 }).poly(wall, { stroke: look.edge, width: 1.6 });
  const bands = (shape, tone, z1) => g.with({ clip: shape }, () => { for (let z = 0; z < z1; z += 0.6) g.rect(-140, -8.7 - z - 0.6, 280, 1.3, { fill: tone(eggAt(min, z / 2)) }); });
  g.poly(face, { stroke: look.edge, width: 3.4, join: "round" }); bands(face, (d) => whiteAt(look, d), 20);
  g.with({ clip: face }, () => { for (let i = 0; i < 70; i++) { const x = lerp(-122, 112, hash(i, 81)), z = 1 + 9 * hash(i, 82); g.circle([x, -8 - z], 0.35 + 0.8 * hash(i, 83), { fill: shade(whiteAt(look, eggAt(min, z / 2)), 0.5), stroke: shade(look.clear, -0.3), width: 0.7, alpha: 0.7 }); } });
  g.poly(yolk, { stroke: look.edge, width: 3 }); bands(yolk, (d) => yolkAt(look, d), 42);
  const skin = (a, b, k) => range(30, (i) => { const u = lerp(a, b, i / 29); return [Y[0] + (40 - k) * Math.cos(u), -13 + (33 - k) * Math.sin(u)]; });
  g.with({ clip: yolk }, () => g.line(skin(3.5, 5.0, 2.6), { stroke: shade(look.white, 0.5), thick: 1.5, alpha: 0.85, cap: "round" }).line(skin(5.12, 5.24, 2.6), { stroke: shade(look.white, 0.5), thick: 1.5, alpha: 0.85, cap: "round" }).line(skin(-0.75, 0, 1.2), { stroke: shade(look.yolk, -0.35), thick: 2.4, alpha: 0.4 }));
  // how far up the heat has set it
  if (tag > 0.01) { let lo = 0, hi = 20; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (eggAt(min, m) > 62) lo = m; else hi = m; } const z = -8 - 2 * lo; g.with({ clip: [face, yolk] }, () => g.line([[-140, z], [140, z]], { stroke: look.heat, width: 1.5, dash: [6, 5], alpha: tag })); g.with({ alpha: tag }, () => g.arrow([-46, -8.6], [-46, z + 0.1], { stroke: look.heat, width: 2.2, head: 9 }).label(`${Math.round(lo)} mm`, [-44, (z - 8) / 2], { size: 16, anchor: "start", bold: true, color: look.ink })); }
}
// ---- Inside the iron. Atoms at the corners of cubes, with one more in the middle of each cube, a step further back.
const CELL = 66, BALL = 27;
const toneOf = (look, u) => ramp([mix(look.iron, look.white, 0.42), mix(look.iron, look.heat, 0.55), look.heat, mix(look.heat, look.yolk, 0.16)], u);
function iron(g, look, t, { reach, loose, box }) {
  const heatAt = (x) => 1 - smooth(part(x, reach - 190, reach + 190)), jump = (i, j, a) => [a * (0.75 * Math.sin(t * 13 + 40 * hash(i * 31 + j, 1)) + 0.5 * Math.sin(t * 21 + 40 * hash(i * 31 + j, 2))), a * (0.75 * Math.cos(t * 14.5 + 40 * hash(i * 31 + j, 3)) + 0.5 * Math.sin(t * 19 + 40 * hash(i * 31 + j, 4)))];
  const [x0, y0, x1, y1] = box, i0 = Math.floor(x0 / CELL) - 1, i1 = Math.ceil(x1 / CELL) + 1, j0 = Math.floor(y0 / CELL) - 1, j1 = Math.ceil(y1 / CELL) + 1;
  const ball = (c, r, col) => g.circle(c, r, { fill: g.radial(c, r, [[0, shade(col, 0.6)], [0.42, col], [1, shade(col, -0.45)]], add(c, [-r * 0.36, -r * 0.4])), stroke: look.edge, width: 1.3 });
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const h = [(i + 0.5) * CELL, (j + 0.5) * CELL], u = heatAt(h[0]); ball(add(h, jump(i + 200, j, lerp(0.7, 9, u))), BALL * 0.92, shade(toneOf(look, u), -0.48)); }
  if (loose > 0) for (let i = 0; i < 54; i++) { // loose electrons: quick, straight, turned aside by the atoms, carrying heat to the right
    const T = 1.5 + 1.1 * hash(i, 41), v = (t / T + hash(i, 42)) % 1, back = i % 2, y = lerp(-330, 330, hash(i, 43)), a = lerp(-620, 150, hash(i, 44)), pts = range(7, (k) => [a + k * 95 + 24 * spread(i * 9 + k, 45), y + 34 * spread(i * 9 + k, 46)]), way = back ? pts.reverse() : pts, u = heatAt(back ? 500 : lerp(-500, 200, v)), show = smooth(clamp(loose * 2 - hash(i, 47))) * Math.sin(Math.PI * v) ** 0.4;
    const trail = range(9, (k) => along(way, clamp(v - 0.017 * k)).p); g.line(trail, { stroke: look.yolk, thick: 4.4, alpha: 0.7 * show, cap: "round" }).circle(trail[0], 9, { fill: mix(look.butter, look.yolk, 0.25 + 0.75 * u), stroke: look.edge, width: 1.2, alpha: show });
  }
  for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const h = [i * CELL, j * CELL], u = heatAt(h[0]), r = lerp(BALL, BALL * 0.8, loose); ball(add(h, jump(i, j, lerp(0.8, 11, u))), r, toneOf(look, u)); g.circle(h, r + 1, { stroke: look.white, width: 1.1, alpha: 0.5 * u + 0.12, dash: [3, 4] }); }
}
// ---- Where the camera stands
const YAW = -24, TILT = 24, TALLYAW = -62, IN = 346, K = 0.022, D = view(YAW, TILT), V = view(TALLYAW, TILT), at = D.p(IN, 0, ZT), atT = V.p(IN, 0, ZT);
const box = (c, x, y, w, h) => [c[0] + (x - w / 2) * K, c[1] + (y - h / 2) * K, w * K, h * K], UNDER = [12, -4], TIP = view(-58, 32), TIPT = view(-66, 32), round = (c, w, h, dx = 0, dy = 0) => [c[0] - w / 2 + dx, c[1] - h / 2 + dy, w, h];

export default {
  ask: "Why does the handle of a pan get hot when no flame touches it?",
  live: true, still: 0.4,
  opening: { min: 0, yaw: YAW, yawT: TALLYAW, pitch: TILT, dive: 0, reach: -170, loose: 0, cut: 0, wood: 0 },
  frame: [-236, -210, 700, 420], tall: [-240, -220, 480, 640],
  title: { set: { min: 2.2 }, frame: [-112, -232, 610, 381], tall: [-126, -150, 350, 400], at: "tr", room: [0, 0, 1, 1], tallRoom: [0, 0.25, 1, 1] },
  beats: [
    { say: "Set five pats of butter along the handle of an iron pan, and light the gas. The flame only touches the bottom of the pan.", at: "tr", set: {}, frame: round(D.p(340, 0, ZT), 440, 270, -24, 26), tall: round(V.p(330, 0, ZT), 260, 330, -10, 10) },
    { say: "The butter melts one pat at a time. Heat is walking along the handle.", size: "l", at: "tr", set: { min: 1.9 } },
    { say: "Inside the iron, atoms sit in rows. Near the flame they shake hard, and that shaking is what heat is. (Hot is drawn in red.)", at: "bl", set: { min: 1.9, dive: 1 }, flood: "iron", frame: box(at, 0, 0, 640, 470), tall: box(atT, 0, 0, 400, 520) },
    { say: "Each atom knocks its neighbors and sets them shaking too. The shaking travels from row to row, but every atom stays in its own place. This is conduction.", at: "bl", set: { min: 1.9, dive: 1, reach: 330 }, flood: "iron" },
    { say: "Iron also has loose electrons, far smaller than its atoms. They dart between the rows and carry the shaking ahead. That is why metals pass heat on so well.", at: "bl", set: { min: 4, dive: 1, reach: 170, loose: 1, pitch: 0, cut: 1 }, flood: "iron", frame: box(UNDER, 0, 0, 400, 270), tall: box(UNDER, 0, 0, 250, 330) },
    { say: "Heat passes into the egg too, but an egg has no loose electrons. In the four minutes heat takes to reach the end of the handle, it sets about 5 millimeters (a fifth of an inch) of egg.", at: "tl", set: { min: 4, pitch: 0, cut: 1, reach: 6000, loose: 1 }, frame: [-86, -59, 196, 98], tall: [-50, -54, 124, 214] },
    { say: "Wood has none either, and eight minutes soften only one pat.", at: "tr", room: [0, 0, 1, 1], set: { min: 8, pitch: 52, wood: 1, yaw: -14, yawT: -70 }, frame: [-122, -222, 684, 427], tall: [-138, -212, 340, 560] },
    { say: "An iron handle gets hot because its atoms and electrons pass the shaking along, all the way to your hand.", at: "r", set: { min: 6, pitch: 32, yaw: -58, yawT: -66 }, frame: round(TIP.p(330, 0, ZT), 400, 300, -30, -10), tall: round(TIPT.p(352, 0, ZT), 230, 330, -6, 0) },
  ],
  play: { say: "Drag the melting edge to the end of the handle. Then fit the wooden handle and try it again.", at: "tr", room: [0, 0, 1, 1], tallRoom: [0, 0.2, 1, 0.82], set: { min: 2.4, pitch: 52, wood: 0, yaw: -14, yawT: -70 }, frame: [-122, -222, 684, 427], tall: [-138, -212, 340, 560] },
  handles: [{ key: "min", min: 0.4, max: LAST, label: "Minutes on the flame", from: 9, keeps: true, value: (s) => { const w = s.wood > 0.5 ? 1 : 0, T = row(w, s.min), n = PATS.filter((x) => read(T, x) > 38).length; return `After ${s.min.toFixed(1)} minutes, ${n} of the 5 pats on the ${w ? "wooden" : "iron"} handle ${n === 1 ? "has" : "have"} melted`; },
    at: (s, env) => { const w = s.wood > 0.5 ? 1 : 0, x = Math.min(X1 - 2, frontAt(w, s.min)), C = view(env.tall ? s.yawT : s.yaw, s.pitch); return C.p(x, 19, ZT + 1); },
    drag: (p, s, env) => { const w = s.wood > 0.5 ? 1 : 0, C = view(env.tall ? s.yawT : s.yaw, s.pitch), a = C.p(X0, 19, ZT), b = C.p(X1, 19, ZT), d = [b[0] - a[0], b[1] - a[1]], u = ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2), x = lerp(X0, X1, u), F = FRONTS[w], end = X1 - 14;
      if (!w && x > end) { const t = (F.findIndex((v) => v >= end) * EVERY) / 60; return lerp(t, LAST, clamp((x - end) / 44)); } const i = F.findIndex((v) => v >= x); return i < 0 ? LAST : (i * EVERY) / 60; } }],
  buttons: [{ name: "iron", label: "Iron handle", says: "The iron handle is on. The butter melts pat by pat, from the pan outward", from: 9, lasts: 1.4, set: { wood: 0 } }, { name: "wood", label: "Wooden handle", says: "The wooden handle is on. The butter stays firm, except for the pat nearest the pan", from: 9, lasts: 1.4, set: { wood: 1 } }],
  strip: [2, 4, 6, 7],
  draw(g, s, env) {
    const { look } = env, t = env.t, C = view(env.tall ? s.yawT : s.yaw, s.pitch), v = env.view, W = Math.sqrt((v[2] - v[0]) * (v[3] - v[1])), sliced = s.cut > 0.5 && s.pitch < 1 && s.dive > 0, near = s.dive > 0 && !sliced ? smooth(part(W, 70, 36)) : 0;
    if (s.cut > 0) g.flood(look.ground);
    if (near < 1 && !(sliced && W < 13)) {
      const slideI = 900 * smooth(part(s.wood, 0, 0.7)), slideW = 900 * (1 - smooth(part(s.wood, 0.3, 1))), side = smooth(part(s.pitch, 26, 4));
      const shade2 = mix(look.ground, look.shadow, 0.27), under = (pts, d, e) => pts.map(([x, y]) => add(C.p(x + d, y - e, HOB), [26, 20 * C.s])); // one flat shadow on the stove
      g.with({ alpha: 1 - side }, () => { g.poly(add2(C.flat(R, HOB), [26, 20 * C.s]), { fill: shade2 }); for (const [d, e] of [[slideI, 0], [0, slideW]]) if (d + e < 880) g.poly(under(outline(X0 - 24, X1), d, e), { fill: shade2 }); });
      fire(g, look, C, t); const bowl = pan(g, look, C, s.min);
      if (slideI < 880) handle(g, look, C, row(0, s.min), { wood: false, slide: slideI }); if (slideW < 880) handle(g, look, C, row(1, s.min), { wood: true, slide: slideW });
      bowl();
      // the near half of the stove is cut away with the pan
      if (s.cut > 0) { const w = 300 * s.cut * smooth(part(s.pitch, 7, 0.5)); if (w > 0.5) g.with({ clip: [[12 - w, -H - 30], [12 + w, -H - 30], [12 + w, 170], [12 - w, 170]] }, () => { g.rect(-400, 0, 800, 200, { fill: look.ground }); fire(g, look, C, t, true); section(g, look, s.min, smooth(part(s.dive, 0.3, 0)) * smooth(part(w, 200, 290))); }); }
      if (env.hands) { const w = s.wood > 0.5 ? 1 : 0, x = Math.min(X1 - 2, frontAt(w, s.min)), a = C.p(env.tall ? Math.min(x, 436) : x, env.tall ? -30 : 42, ZT); g.label(`${s.min.toFixed(1)} min`, add(a, env.tall ? [-14, 4] : [0, -10]), { size: 15, bold: true, alpha: smooth(part(Math.abs(s.wood - 0.5), 0.44, 0.5)), anchor: env.tall ? "end" : "middle" }); }
    }
    const inside = (c, a, edge) => g.with({ at: c, scale: K, alpha: a }, () => iron(g, look, t, { reach: s.reach * (env.tall ? 0.42 : 1), loose: s.loose, box: [Math.max(v[0], -edge[0]) - c[0], Math.max(v[1], edge[1]) - c[1], Math.min(v[2], edge[0]) - c[0], Math.min(v[3], edge[2]) - c[1]].map((q) => q / K) }));
    if (sliced) {
      const out = smooth(part(s.dive, 0.99, 0.75)), m = 30 * (1 - out * smooth(part(W, 11, 34))), top = -8 - m, a = 1 - smooth(part(W, 48, 105)), c = [lerp(v[0], v[2], 0.5), lerp(lerp(v[1], v[3], 0.44), -4, out)]; if (a <= 0) return;
      g.with({ clip: [[-FOOT, top], [FOOT, top], [FOOT, m], [-FOOT, m]] }, () => { g.rect(-FOOT, top, 2 * FOOT, 8 + 2 * m, { fill: mix(look.iron, hot(look, panAt(s.min)), smooth(part(W, 24, 60))), alpha: a }); inside(c, a, [FOOT, top, m]); });
      return void g.line([[[-FOOT, top], [FOOT, top]], [[-FOOT, m], [FOOT, m]]], { stroke: look.edge, width: 1.6, alpha: a });
    }
    if (near <= 0) return;
    g.flood(look.iron, { alpha: near }); if (W >= 40) return;
    inside([lerp(v[0], v[2], 0.5), lerp(v[1], v[3], 0.44)], smooth(part(W, 40, 24)), [1e5, -1e5, 1e5]);
  },
  notes: {
    answer: "The handle and the pan are joined, and metal passes heat along. Heat is the shaking of atoms. Over the flame, the iron's atoms shake hard. They set their neighbors shaking, and loose electrons carry the shaking ahead, until it reaches the end of the handle. The atoms stay where they are. This is conduction.",
    meet: [
      ["A spoon in soup", "Leave a silver or aluminum spoon and a wooden one in a hot pot. In a few minutes the metal handle is too hot to hold, and the wooden one is still cool. Stainless steel carries heat badly for a metal, so its handle warms slowly."],
      ["Copper pans", "Copper passes heat along about eight times better than cast iron, so the whole base heats evenly, even over a small flame."],
      ["Diamonds", "A diamond has no loose electrons, yet a pure one carries heat about five times better than copper. Its atoms are held so stiffly that the shaking races through. Jewelers test stones this way."],
    ],
    number: ["100×", "How much better cast iron passes heat along than an egg does."],
    wrong: ["Metal is colder than wood.", "In the same room they are at the same temperature. Metal feels colder because it carries the heat out of your hand faster."],
    about: { name: "Thermal conduction", wiki: "https://en.wikipedia.org/wiki/Thermal_conduction" }, see: ["cooking/convection", "chemistry/crystal-lattice", "color/glowing-heat"],
  },
};
function add2(pts, d) { return pts.map((p) => add(p, d)); }
function frontAt(w, min) { const u = clamp((min * 60) / EVERY, 0, FRONTS[w].length - 1), i = Math.floor(u); return lerp(FRONTS[w][i], FRONTS[w][Math.min(i + 1, FRONTS[w].length - 1)], u - i); }
