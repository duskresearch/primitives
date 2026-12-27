// The gap between two nerve cells. A wave arrives, small sacks open into the gap, molecules cross it and open gates on the far side. The next cell adds up what it gets.
import { add, clamp, gauss, hash, lerp, mod, phase, polar, rad, range, smooth, spread, TAU, through, turn } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { near, ribbon, track, wax } from "./parts.mjs";

// ---- Units: about 1 nanometer near the gap. The next cell is a round body, center C, radius RC. An ending sits on it at some angle, its flat face RB from the center.
const C = [0, 1500], RC = 1500, RB = 1566, SACK = 21, HALF = 232, DEG = Math.PI / 180;
const floor = (x) => -Math.sqrt(RB * RB - x * x); // the ending's flat face, measured from C
const WIDTH = [[0, 232], [90, 276], [190, 314], [320, 300], [440, 205], [505, 80]], wide = (h) => { for (let i = 1; i < WIDTH.length; i++) if (h < WIDTH[i][0]) return lerp(WIDTH[i - 1][1], WIDTH[i][1], (h - WIDTH[i - 1][0]) / (WIDTH[i][0] - WIDTH[i - 1][0])); return 60; };
const FUSE = [90, -20, -130], CALC = [36, -75], GATES = range(7, (k) => (k - 3) * 65), MITO = [-105, -RB - 372];
const SACKS = [[145, floor(145) - SACK - 6], [-188, floor(188) - SACK - 6], ...range(7, (r) => range(11, (c) => { const h = 78 + r * 53, x = (c - 5) * 53 + (r % 2) * 26 + spread(r * 20 + c, 3) * 9; return [x, -RB - h + spread(r * 20 + c, 4) * 8, h]; })).flat().filter(([x, y, h]) => Math.abs(x) < wide(h) - 36 && Math.hypot((x - MITO[0]) / 118, (y - MITO[1]) / 66) > 1 && !(h < 100 && FUSE.some((f) => Math.abs(f - x) < 34)))];
const ring = (c, r, n = 16) => range(n, (i) => [c[0] + r * Math.cos((i / n) * TAU), c[1] + r * Math.sin((i / n) * TAU)]);

// ---- One ending, from quiet to quiet. go runs 0 to 1.5: the wave comes in (0.3), calcium enters (0.4), sacks open (0.45 on), molecules cross, gates open (0.85), then everything is swept back up.
const back = (go, k = 0) => phase(go, 1.05 + 0.12 * k, 1.28 + 0.12 * k), opened = (go, i) => 0.94 * phase(go, 0.42 + i * 0.035, 0.74 + i * 0.05) * (1 - phase(go, 1.24, 1.42));
const dock = (go, i) => phase(go, 0.26 + i * 0.02, 0.4 + i * 0.02) * (1 - phase(go, 1.42, 1.5)), charge = (go) => phase(go, 0.22, 0.32) * (1 - phase(go, 0.6, 0.95));
const gateOpen = (go, k) => phase(go, 0.78 + 0.05 * hash(k, 31), 0.88 + 0.05 * hash(k, 31)) * (1 - phase(go, 1.02, 1.12));
/** The ending's outline. Where a sack has joined the wall, the wall runs up around the inside of the sack: a circle whose skin keeps its length while its mouth widens. */
function face(go) {
  const out = []; let x = HALF;
  const holes = FUSE.map((x0, i) => { const f = opened(go, i), p = Math.PI * f, r = ((Math.PI * SACK) / (Math.PI - p)) * (1 - 0.27 * f ** 3); // the last of the skin melts into the wall, or neighbors would run into each other
     return { x0, p, r, a: r * Math.sin(p), on: f > 0.004 }; }).filter((h) => h.on);
  for (; x >= -HALF; x -= 9) {
    const h = holes.find((q) => x < q.x0 + q.a && x > q.x0 - q.a - 9 && !q.done);
    if (h) { h.done = true; const y = floor(h.x0), n = 26; for (let i = 0; i <= n; i++) { const t = lerp(h.p, TAU - h.p, i / n); const q = h.x0 + h.r * Math.sin(t); out.push([q, y - h.r * Math.cos(h.p) + h.r * Math.cos(t) + floor(clamp(q, h.x0 - h.a, h.x0 + h.a)) - y]); } while (x > h.x0 - h.a) x -= 9; }
    else out.push([x, floor(x)]);
  }
  return out;
}
const lines = new Map(); // each ending's long fiber: out from the cell, then up and off the page
function fiberOf(th) {
  if (!lines.has(th)) { const up = [-Math.sin(th), -Math.cos(th)], side = [Math.cos(th), -Math.sin(th)], at = (r, u, w) => [up[0] * u + side[0] * w, -r + up[1] * u + side[1] * w], lean = th < 0 ? -1 : 1; lines.set(th, track(through([at(2400, 4600, 520 * lean), at(2400, 2600, 300 * lean), at(2400, 1200, 60 * lean), at(2360, 420, 0), at(2320, 90, 0), at(2210, 0, 0), at(2075, 0, 0)], 10))); }
  return lines.get(th);
}
const tri = (c, r, a, plain) => range(plain ? 3 : 6, (i) => { const b = a + (i / (plain ? 3 : 6)) * TAU, q = plain ? r * 1.5 : i % 2 ? r * 0.72 : r * 1.12; return [c[0] + q * Math.cos(b), c[1] + q * Math.sin(b)]; });

function ending(g, look, env, th, go, kind) {
  const hold = kind < 0, skin = hold ? mix(look.vein, look.bone, 0.1) : shade(look.nerve, -0.06), dark = hold ? mix(look.deep, look.vein, 0.34) : mix(look.deep, look.nerve, 0.26), lit = charge(go), t = env.t, F = fiberOf(th), px = g.px, far = phase(px, 1.2, 3.5);
  const mol = hold ? shade(look.vein, 0.5) : shade(look.bone, 0.12), body = mix(dark, hold ? shade(look.vein, 0.1) : look.nerve, 0.62 * lit), jig = (i, w) => w * Math.sin(t * (1.3 + hash(i, 4) * 1.4) + hash(i, 5) * 9);
  g.with({ at: C, rot: th }, () => {
    // charge that has come through the gates, on the far side of the gap
    const came = GATES.reduce((a, _, k) => a + gateOpen(go, k), 0) / 7; if (came > 0.01) g.with({ clip: [[-900, -1497], [900, -1497], [900, -700], [-900, -700]] }, () => g.glow([0, -1490], lerp(170, 560, far), hold ? look.vein : look.nerve, 0.62 * came));
    // the outline: down one side of the fiber, around the ending, up the other side
    const half = (v) => lerp(58, 64, v), tube = ribbon(F.pts, half), n = F.pts.length, right = tube.slice(n).reverse(), left = tube.slice(0, n), one = right.at(-1)[0] > left.at(-1)[0] ? [right, left] : [left, right];
    const flank = (s) => through([[s * 66, -2062], [s * 84, -RB - 478], [s * 205, -RB - 430], [s * 300, -RB - 318], [s * 314, -RB - 190], [s * 280, -RB - 90], [s * (HALF + 14), -RB - 22]], 7);
    const shape = [...one[0], ...flank(1), ...face(go), ...flank(-1).reverse(), ...[...one[1]].reverse()];
    g.poly(shape, { stroke: look.edge, thick: 13 + 2.4 * px, join: "round" }).poly(shape, { stroke: skin, thick: 13, join: "round" }).poly(shape, { fill: dark });
    if (lit > 0.01) g.with({ clip: shape }, () => g.poly([[-340, -2090], [340, -2090], [340, -1500], [-340, -1500]], { fill: g.linear([0, -2090], [0, -2040], [[0, alpha(body, 0)], [1, body]]) }));
    // the wave in the fiber
    const d = lerp(F.L - 3300, F.L + 420, clamp(go / 0.32)); if (go > 0.004 && go < 0.32) g.with({ alpha: 1 - phase(go, 0.27, 0.32) }, () => { const seg = range(19, (i) => F.at(d - 330 + i * 24).p); g.with({ clip: shape }, () => { for (let i = 6; i > 0; i--) g.line(seg, { stroke: skin, thick: 60 + i * 9, alpha: 0.12, cap: "round" }); g.line(seg, { stroke: shade(skin, 0.6), thick: 74, cap: "round" }); }); g.glow(F.at(d - 110).p, 620, skin, 0.7); });
    if (lit > 0.01) g.glow([0, -RB - 230], 640, skin, 0.4 * lit);
    // one power station, folded inside
    const M = ribbon(range(13, (i) => [MITO[0] - 74 + i * 12.3, MITO[1] + 12 * Math.sin(i / 3.4)]), (v) => 34 * Math.sin(Math.PI * clamp(v, 0.03, 0.97)) ** 0.4), mc = mix(look.muscle, body, 0.25); wax(g, M, mc, { depth: 9, width: 1.1 }); g.line(through(range(15, (i) => [MITO[0] - 60 + i * 8.7, MITO[1] + 12 * Math.sin((i * 8.7 + 14) / 42) + (i % 2 ? 19 : -19)]), 5), { stroke: shade(mc, -0.4), thick: 4.4 });
    // the sacks, each packed with molecules
    const at = (i) => { const k = dock(go, i), x = FUSE[i], y = floor(x); return [x + (1 - k) * 9, lerp(y - 74, y - SACK, k)]; }, sacks = [...SACKS.map(([x, y], i) => [x + jig(i, 2), y + jig(i + 50, 2)]), ...FUSE.flatMap((_, i) => (opened(go, i) > 0.004 ? [] : [at(i)]))], list = sacks.map((c) => ring(c, SACK, px < 1.2 ? 48 : 16));
    g.poly(list, { stroke: look.edge, thick: 8 + 2 * px }).poly(list, { fill: look.ground, stroke: shade(skin, 0.06), thick: 7 });
    const loose = [], still = sacks.slice(0, SACKS.length).flatMap((c, i) => range(px > 2 ? 10 : 20, (j) => { const a = j * 2.4, r = 14 * Math.sqrt((j + 0.5) / (px > 2 ? 10 : 20)); return tri([c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)], px > 2 ? 3.2 : 2.6, a + i, px > 2); }));
    // the molecules on their way: out of the mouth, into the gap, and some onto the gates
    for (let i = 0; i < 3; i++) { const c = at(i), yb = floor(FUSE[i]); for (let j = 0; j < 28; j++) {
      const id = i * 40 + j, a = j * 2.4, r = 14 * Math.sqrt((j + 0.5) / 28), from = [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)], rel = 0.45 + 0.04 * i + 0.17 * hash(id, 1) + 0.05 * (r / 14), u = clamp((go - rel) / 0.2) * (1 - back(go, hash(id, 2)));
      const site = j < 5 && i * 5 + j < 14 ? i * 5 + j : -1, gx = site >= 0 ? GATES[6 - (site >> 1)] : 0, k = 6 - (site >> 1), to = site >= 0 ? [gx + (site % 2 ? 1 : -1) * (8.5 + 5 * gateOpen(go, k)), -1534] : [clamp(FUSE[i] + gauss(id, 6) * 72, -228, 228), lerp(-1557, -1541, hash(id, 7))], mouth = [FUSE[i] + spread(id, 8) * 9, yb + 2];
      const p = u < 0.4 ? [lerp(from[0], mouth[0], smooth(u / 0.4)), lerp(from[1], mouth[1], (u / 0.4) ** 1.4)] : [lerp(mouth[0], to[0], 1 - (1 - (u - 0.4) / 0.6) ** 2), lerp(mouth[1], to[1], smooth((u - 0.4) / 0.6))], w = site >= 0 ? 2.4 * (1 - u) : 0.6 + 2 * u; loose.push(tri([p[0] + jig(id, w), p[1] + jig(id + 200, w * 0.8)], 2.6 + (site >= 0 ? 1.9 * phase(u, 0.6, 1) : 0.4 * u), a + u * 5 + (site >= 0 && u === 1 ? -a - 5 + Math.PI / 6 : jig(id, 0.5)))); } }
    const cloud = phase(go, 0.46, 0.66) * (1 - phase(go, 1.05, 1.35)); if (cloud > 0) g.glow([0, -1540], lerp(200, 420, far), mol, lerp(0.3, 0.75, far) * cloud);
    // gates of the next cell, and the calcium gates of this one: pairs of halves that slide apart
    const pill = (x, y0, y1, w) => through([[x - w, y0 + 5], [x, y0], [x + w, y0 + 5], [x + w - 2, (y0 + y1) / 2], [x + w, y1 - 5], [x, y1], [x - w, y1 - 5], [x - w + 2, (y0 + y1) / 2]], 4, true);
    const mouths = GATES.map((x, k) => { const o = 7 + 6 * gateOpen(go, k); return [[x - o, -1530], [x + o, -1530], [x + o, -1483], [x - o, -1483]]; }); g.poly(mouths, { fill: g.linear([0, -1530], [0, -1483], [[0, alpha(look.deep, 0)], [0.3, look.deep], [0.72, look.deep], [1, alpha(look.deep, 0)]]) });
    GATES.forEach((x, k) => { const o = 7 + 6 * gateOpen(go, k); for (const s of [-1, 1]) { const q = pill(x + s * o, -1531, -1484, 6.4), c = hold ? shade(look.vein, -0.1) : mix(look.muscle, look.bone, 0.3); px < 1.6 ? wax(g, q, c, { depth: 3.4, width: 1.1 }) : g.poly(q, { fill: c, stroke: look.edge, width: 0.8 }); } });
    const ca = phase(go, 0.31, 0.37) * (1 - phase(go, 0.6, 0.68)); for (const x of CALC) { const y = floor(x), o = 5.6 + 4.5 * ca; g.poly([[x - 6, y - 9], [x + 6, y - 9], [x + 6, y + 9], [x - 6, y + 9]], { fill: look.deep }); for (const s of [-1, 1]) { const q = pill(x + s * o, y - 14, y + 13, 5), c = mix(look.guard, look.vein, 0.72); px < 1.6 ? wax(g, q, c, { depth: 3, width: 1.1 }) : g.poly(q, { fill: c, stroke: look.edge, width: 0.8 }); } }
    const near1 = clamp((1.5 - px) / 0.7); if (px < 2.6) { // calcium in, then sodium into the next cell. Both carry their plus sign
      const calcium = CALC.flatMap((x, k) => range(6, (j) => { const id = k * 10 + j + 300, y = floor(x), u = clamp((go - 0.34 - j * 0.018) / 0.14), h = [x - 30 + j * 11 + 5 * hash(id, 1), y + 16 + (j % 3) * 8 + 4 * hash(id, 2)], f = [x + (j % 2 ? 1 : -1) * (15 + 13 * hash(id, 3)), y - 14 - 50 * hash(id, 4)]; const p = u < 0.4 ? [lerp(h[0], x, smooth(u / 0.4)), lerp(h[1], y + 12, smooth(u / 0.4))] : u < 0.6 ? [x, lerp(y + 12, y - 12, (u - 0.4) / 0.2)] : [lerp(x, f[0], smooth((u - 0.6) / 0.4)), lerp(y - 12, f[1], smooth((u - 0.6) / 0.4))]; return [p[0] + jig(id, 1.2), p[1] + jig(id + 9, 1.2)]; }));
      const sodium = hold ? [] : GATES.flatMap((x, k) => range(6, (j) => { const id = k * 10 + j + 500, u = clamp((go - 0.83 - 0.05 * hash(k, 31) - j * 0.022) / 0.15), h = [x - 29 + j * 11.6 + 5 * hash(id, 1), -1549 + (j % 3) * 9 + 6 * hash(id, 2)], f = [x + spread(id, 3) * 26, -1476 + 13 * j + 6 * hash(id, 4)]; const p = u < 0.35 ? [lerp(h[0], x, smooth(u / 0.35)), lerp(h[1], -1537, smooth(u / 0.35))] : u < 0.65 ? [x, lerp(-1537, -1480, (u - 0.35) / 0.3)] : [lerp(x, f[0], smooth((u - 0.65) / 0.35)), lerp(-1480, f[1], smooth((u - 0.65) / 0.35))]; return [p[0] + jig(id, 1), p[1] + jig(id + 9, 1)]; }));
      for (const [q, c, r] of [[calcium, mix(look.guard, look.bone, 0.3), 4], [sodium, shade(look.nerve, 0.2), 4.4]]) g.poly(q.map((p) => ring(p, r, px < 0.6 ? 32 : 16)), { fill: c, stroke: alpha(look.edge, near1), width: 1.1 }).poly(q.map((p) => ring([p[0] - r * 0.3, p[1] - r * 0.36], r * 0.28, 8)), { fill: shade(c, 0.6) }).line(q.flatMap((p) => [[[p[0] - r * 0.5, p[1]], [p[0] + r * 0.5, p[1]]], [[p[0], p[1] - r * 0.5], [p[0], p[1] + r * 0.5]]]), { stroke: alpha(look.edge, near1), width: 1.3 });
    }
    if (px < 0.6) g.poly([...still, ...loose], { stroke: look.edge, width: 2, join: "round" }); g.poly([...still, ...loose], { fill: mol });
  });
}

// ---- The next cell. Each puff nudges its charge up (or down), and the nudge leaks away. At 1 it fires.
const ENDS = [{ th: -42 * DEG, kind: 1, slow: 0.9, quick: 0 }, { th: 0, kind: 1, slow: 3.1, quick: 0.14 }, { th: 84 * DEG, kind: 1, slow: 0, quick: 0.28 }, { th: 42 * DEG, kind: -1, slow: 4.4, quick: 4 }], RATE = 0.95, LAG = 0.86 / RATE, PERIOD = 6;
const ARMS = [[-126, -1], [-158, -1], [164, -0.5]], DEND = ARMS.map(([a, b]) => { const u = [Math.sin(a * DEG), -Math.cos(a * DEG)], p = (r, s) => [C[0] + u[0] * r + s * b, C[1] + u[1] * r]; return ribbon(through([p(1200, 0), p(1560, 20), p(2200, 260), p(3200, 700), p(5200, 1500), p(9500, 2900)], 8), (v) => lerp(300, 90, v ** 0.5)); });
const SOMA = range(140, (i) => { const a = (i / 140) * TAU, big = [-126, -158, 164, 116].reduce((s, d) => s + 190 * Math.exp(-((Math.atan2(Math.sin(a - d * DEG), Math.cos(a - d * DEG)) / 0.2) ** 2)), 0); return [C[0] + (RC + big) * Math.sin(a), C[1] - (RC + big) * Math.cos(a)]; });
// where its own long fiber goes: across the page to the left side of one more cell, or down to the top of it on a phone
const onto = (c, a, r) => [c[0] + r * Math.sin(a * DEG), c[1] - r * Math.cos(a * DEG)];
const roadTo = (c, turned, line, fork, tips) => { const T = track(through([[1000, 1960], [1450, 2170], ...line, fork], 12)), ends = tips.map((a) => track(through([T.at(T.L - 160).p, add(fork, [0, 0]), onto(c, a, 2010), onto(c, a, 1790), onto(c, a, 1590)], 9))); return { c, turned, T, tail: ribbon(T.pts, (v) => 96 + 190 * (1 - clamp(v * 9)) ** 2), ends, knobs: ends.map((e) => ribbon(range(31, (i) => e.at((i / 30) * e.L).p), (v) => 64 + 130 * phase(v, 0.6, 0.86) - 34 * phase(v, 0.9, 1))) }; };
const ROAD = { wide: roadTo([7300, 1150], -100, [[2050, 2300], [2900, 2290], [3700, 1980], [4400, 1420]], [4960, 1060], [-104, -80, -56]), tall: roadTo([2560, 6700], -40, [[1900, 2480], [2280, 3050], [2460, 3700]], [2530, 4180], [-24, 0, 24]) };
// ---- Quiet endings all over it, strung along their fibers like beads. A real cell carries thousands
const strand = (pts, seed, kind, bare = 0) => { const T = track(pts), beads = []; for (let d = bare + 60; d < T.L - 50; d += 190 + 90 * hash(beads.length, seed)) beads.push(d); const L = beads.at(-1) + 44, n = Math.floor(L / 14), line = range(n, (i) => T.at((i / (n - 1)) * L).p), shape = ribbon(line, line.map((_, i) => 12 + 46 * beads.reduce((m, b) => Math.max(m, Math.exp(-((((i / (n - 1)) * L - b) / 58) ** 4))), 0)), true), X = shape.map((p) => p[0]), Y = shape.map((p) => p[1]); return { kind, shape, beads: beads.map((d) => T.at(d).p), box: [Math.min(...X) - 20, Math.min(...Y) - 20, Math.max(...X) + 20, Math.max(...Y) + 20] }; };
const besides = (i, side) => { const D = DEND[i], n = D.length / 2, near0 = D.slice(0, n), far0 = D.slice(n).reverse(), [p, q] = side > 0 ? [near0, far0] : [far0, near0]; return range(n - 11, (k) => { const j = n - 1 - k, d = Math.hypot(p[j][0] - q[j][0], p[j][1] - q[j][1]); return add(p[j], [(p[j][0] - q[j][0]) / d, (p[j][1] - q[j][1]) / d], 122); }); };
const along = (lead, a0, a1, seed, kind) => { const q = through([...lead, onto(C, a0, 1632)], 8); return strand([...q, ...range(24, (i) => onto(C, lerp(a0, a1, (i + 1) / 24), 1632))], seed, kind, track(q).L); };
const STRANDS = [along([[-12000, 2700], [-5200, 2300], [-3300, 2240], [-2250, 2090], onto(C, -106, 1690)], -98, -56, 3, 1), along([[1700, -9000], [1320, -4900], [1100, -2900], [860, -1450], [600, -480]], 19, 31.5, 5, 1), along([[-1000, -9000], [-950, -4900], [-900, -2900], [-820, -1450], [-600, -480]], -19, -31.5, 6, -1), along([[3100, -9000], [2480, -3350], [2150, -1450], [1960, -250]], 58, 72, 8, 1), ...[[0, 1], [0, -1], [1, 1], [1, -1], [2, 1], [2, -1]].map(([i, side], k) => strand(besides(i, side), 11 + k, k === 2 || k === 5 ? -1 : 1))];
// what fills the cell: flecks where it builds its proteins, and long threads that run from its branches past the nucleus into the fiber
const NC = [-60, 1980], FLECKS = range(150, (i) => polar(1370 * Math.sqrt(hash(i, 61)), hash(i, 62) * TAU, C)).filter((p) => Math.hypot(p[0] - NC[0], p[1] - NC[1]) > 520 && !(p[1] < 900 && p[0] < 520)).map((p, i) => range(3, (k) => { const a = 0.5 * spread(i, 63) + 0.2, L = 26 + 34 * hash(i, 64) - 9 * Math.abs(k - 1), c = [p[0] + (k - 1) * -6, p[1] + (k - 1) * 21]; return through([polar(-L, a, c), add(c, [0, -6]), polar(L, a, c)], 4); })).flat();
const THREADS = ARMS.flatMap(([a, b]) => range(5, (k) => { const j = (k - 2) * 46, u = [Math.sin(a * DEG), -Math.cos(a * DEG)], p = (r, s) => [C[0] + u[0] * r + s * b + j * u[1], C[1] + u[1] * r - j * u[0]], low = a === -126 ? -1 : 1; return through([p(9500, 2900), p(5200, 1500), p(3300, 750), p(2200, 260), p(1500, 20), [NC[0] - 420 + 200 * (a !== -126), NC[1] + low * (470 + 38 * k)], [NC[0] + 420, NC[1] + low * (430 + 34 * k) * (low < 0 ? 0.92 : 0.8)], [1010, 1965 + j * 1.2], [1450, 2170 + j * 0.8], [1850, 2270 + j * 0.8]], 8); }));
/** The next cell. warm: the color inside it now. px decides how much of what is in it can be seen. */
function nextCell(g, look, env, { warm, base, shapes, light, here = !light }) {
  light ??= [-420, -560]; const { px } = g, wall = mix(look.muscle, look.bone, 0.16), fine = clamp((px - 1.3) / 1.2), paint = g.radial(add(C, light), 2900, [[0, shade(warm, 0.1)], [0.4, mix(warm, base, 0.3)], [1, shade(base, -0.42)]]), all = [...DEND, ...shapes, SOMA];
  for (const p of all) g.poly(p, { stroke: look.edge, thick: 30 + 3 * px, join: "round" }); for (const p of all) g.poly(p, { stroke: wall, thick: 30, join: "round" }); for (const p of all) g.poly(p, { fill: paint });
  const rim = (r, a0, a1) => range(50, (i) => onto(C, lerp(a0, a1, i / 49), r)); g.line(rim(RC + 9, -104, 60), { stroke: shade(wall, 0.5), thick: 5, alpha: 0.6 }).line(rim(RC - 9, -104, 104), { stroke: shade(wall, -0.42), thick: 9, alpha: 0.5 });
  if (fine > 0) g.with({ alpha: fine }, () => { g.line(THREADS, { stroke: mix(warm, look.nerve, 0.45), width: 1, alpha: 0.42 }).line(FLECKS, { stroke: mix(warm, mix(look.vein, look.spent, 0.45), 0.5), thick: 11, cap: "round", alpha: 0.7 }); });
  if (near(env, NC[0] - 700, NC[1] - 700, NC[0] + 700, NC[1] + 700) || !here) { wax(g, ring(NC, 430, 60), mix(warm, look.muscle, 0.34), { depth: 90, steps: 7, width: 1.6 }); wax(g, ring([NC[0] + 90, NC[1] + 40], 120, 30), mix(warm, look.muscle, 0.66), { depth: 34, width: 1.1 }); if (here) range(26, (i) => g.ellipse(polar(380 * Math.sqrt(hash(i, 66)), hash(i, 67) * TAU, NC), 26 + 26 * hash(i, 68), 15, { fill: look.deep, alpha: 0.2 }, hash(i, 69) * 3)); }
  for (const q of here ? STRANDS.filter((q, i) => (i > 0 && i < 4) || near(env, ...q.box)) : STRANDS.slice(4)) { const k = STRANDS.indexOf(q), up = k > 0 && k < 4 ? 1900 * (1 - phase(px, 0.95, 1.95)) : 0; if (up < 1890) g.with({ at: [0, -up] }, () => { // the three that stand between the big endings hang down into the gap as the view widens
     const hold = q.kind < 0, skin = mix(hold ? mix(look.vein, look.bone, 0.1) : shade(look.nerve, -0.06), look.deep, 0.22), dark = hold ? mix(look.deep, look.vein, 0.34) : mix(look.deep, look.nerve, 0.26); g.poly(q.shape, { stroke: look.edge, thick: 13 + 2.6 * px, join: "round" }).poly(q.shape, { stroke: skin, thick: 13, join: "round" }).poly(q.shape, { fill: dark }); if (px < 6) g.poly(q.beads.flatMap((c, i) => range(7, (k) => ring(polar(13.5 * Math.sqrt(k + 0.2), k * 2.4 + i, c), 6.4, 8))), { fill: mix(skin, look.bone, 0.2) }); }); }
}
function levels(s, env) {
  if (env.hands && s.auto < 0.01) {
    const S = [env.since?.left, env.since?.middle, null, env.since?.blue].map((v) => (Number.isFinite(v) ? v : -1)), go = S.map((v) => (v < 0 ? 0 : Math.min(1.5, v * RATE))), hit = S.map((v) => (v < 0 ? -1 : v - LAG)), amp = (i) => (ENDS[i].kind > 0 ? 0.62 : -0.6), sum = (ago) => hit.reduce((a, h, i) => a + (S[i] >= 0 && h - ago >= 0 ? amp(i) * Math.exp(-(h - ago) / 2.2) : 0), 0);
    let fired = -1; for (const i of [0, 1]) if (hit[i] >= 0 && sum(hit[i]) >= 1) fired = Math.max(fired, hit[i]);
    const now = hit.reduce((a, h, i) => a + (S[i] >= 0 ? amp(i) * smooth(h / 0.25) * Math.exp(-Math.max(0, h) / 2.2) : 0), 0); return { go, level: fired >= 0 ? now * Math.exp(-fired * 2.5) : now, fired };
  }
  const start = ENDS.map((e) => lerp(e.slow, e.quick, s.crowd)), go = start.map((a) => Math.min(1.5, mod(env.t - a, PERIOD) * RATE)), lag = start.map((a) => mod(env.t - a - LAG, PERIOD)), fired = s.crowd > 0.6 ? lag[2] : -1;
  const now = lag.reduce((a, h, i) => a + (ENDS[i].kind > 0 ? 0.42 : -0.36) * smooth(h / 0.25) * Math.exp(-h / 1.3), 0) * s.auto; return { go: go.map((v, i) => (i === 1 ? lerp(s.go, v, s.auto) : v * s.auto)), level: fired >= 0 ? now * Math.exp(-fired * 2 * phase(s.crowd, 0.6, 1)) : now, fired, show: phase(s.crowd, 0.6, 1) };
}

const WIDE = [-1560, -1150, 3300, 2650], WIDETALL = [-1560, -1500, 3300, 4500];
export default {
  ask: "Most nerve cells never touch. So how does a signal get from one to the next?",
  live: true, still: 1.72,
  opening: { go: 0, auto: 0, crowd: 0, away: 0 },
  frame: WIDE, tall: WIDETALL,
  title: { set: { go: 0.66 }, frame: [-350, -600, 700, 800], tall: [-335, -590, 670, 800], at: "tl", room: [0.34, 0, 1, 1], tallRoom: [0, 0.27, 1, 0.98] },
  beats: [
    { say: "A wave of charge runs to the end of a nerve cell and has to stop. There is a gap before the next cell. The endings are drawn much too big here.", at: "l", set: { go: 0.245 } },
    { say: "The ending is packed with tiny sacks. Each one holds a few thousand molecules, ready to go.", at: "r", set: { go: 0.29 }, frame: [-350, -610, 700, 740], tall: [-335, -640, 670, 800] },
    { say: "The wave opens gates for calcium. Calcium makes the nearest sacks join the wall and open outward, and the molecules spill into the gap.", at: "bl", set: { go: 0.55 }, frame: [-48, -146, 226, 176], tall: [-10, -152, 150, 178] },
    { say: "The signal crosses the gap\nas a puff of molecules.", size: "l", at: "bl", set: { go: 0.7 }, frame: [-250, -132, 500, 150], tall: [-170, -200, 340, 260] },
    { say: "The molecules fit onto gates in the next cell and hold them open. Sodium flows in, and its plus charge nudges that cell.", at: "br", set: { go: 0.965 }, frame: [6, -74, 118, 94], tall: [22, -78, 88, 108] },
    { say: "One nudge is small, and it fades. The cell adds up nudges from thousands of endings. Some, drawn blue here, send a different molecule that holds the cell back.", at: "l", room: [0, 0, 1, 1], set: { auto: 1 }, frame: [-670, -530, 2880, 1800], tall: [-460, -700, 2050, 2900] },
    { say: "When enough nudges add up, the cell fires its own wave.", at: "l", set: { auto: 1, crowd: 1 }, frame: [-1560, -950, 4300, 3500], tall: [-1300, -1300, 3700, 4500] },
    { say: "Molecules carry the signal over a gap like this. A wire has to pass everything on. A nerve cell first adds up what it gets, and it can stay quiet.", at: "br", set: { auto: 1, crowd: 1, away: 1 }, frame: [-2300, -1700, 11900, 6300], tall: [-1750, -1300, 5900, 9200] },
  ],
  play: { say: "Make the cell fire. One signal alone is too weak. Then send the blue one first and try again.", at: "l", buttons: "left", set: { auto: 0, crowd: 0, away: 0 }, frame: WIDE, tall: WIDETALL },
  buttons: [{ name: "left", label: "Left", from: 9, lasts: 6, says: "The left ending sends a puff, and the cell rises a little. Alone it fades. Close behind another, it makes the cell fire" }, { name: "middle", label: "Middle", from: 9, lasts: 6, says: "The middle ending sends a puff, and the cell rises a little. Alone it fades. Close behind another, it makes the cell fire" }, { name: "blue", label: "Blue", from: 9, lasts: 6, says: "The blue ending sends its own molecule, and for a while the cell is harder to fire" }],
  strip: [1, 3, 5, 8],
  draw(g, s, env) {
    const { look } = env, { go, level, fired, show = 1 } = levels(s, env), W = env.tall ? ROAD.tall : ROAD.wide, OUT = W.T, base = mix(look.deep, mix(look.nerve, look.muscle, 0.6), 0.25), up = clamp(level), low = clamp(-level * 1.6), flash = fired >= 0 ? show * Math.exp(-fired * 2.2) * clamp(fired * 12) : 0, tint = (u, l, f) => mix(mix(base, look.nerve, 0.68 * u ** 1.2 + 0.35 * f), look.vein, 0.46 * l);
    // one more cell, at the far end of this one's fiber. The wave reaches it and gives it a nudge
    const there = fired >= 0 ? Math.max(0, fired - (OUT.L + 900) / 2300) : 0, far = show * (there > 0 ? smooth(there / 0.25) * Math.exp(-there / 1.3) : 0), a = W.turned * DEG;
    if (near(env, W.c[0] - 1900, W.c[1] - 1900, W.c[0] + 1900, W.c[1] + 1900)) g.with({ at: W.c, rot: a }, () => g.with({ at: [0, -1500] }, () => nextCell(g, look, env, { warm: tint(0.55 * far, 0, 0), base, shapes: [W.tail], light: turn([-430, -560], -a) })));
    nextCell(g, look, env, { warm: tint(up, low, flash), base, shapes: [W.tail, ...W.knobs] });
    if (near(env, ...W.ends[1].at(0).p, ...add(W.c, [0, 0])) || g.px > 5) g.poly(W.ends.flatMap((e, k) => range(11, (i) => ring(add(e.at(e.L - 60 - 210 * hash(i, 71 + k)).p, [spread(i, 74 + k) * 95, spread(i, 77 + k) * 95]), 22, 10))), { fill: mix(look.muscle, look.bone, 0.4), stroke: look.edge, width: 0.7 });
    if (flash > 0.01) g.glow([C[0], C[1] + 200], 2300, look.nerve, 0.6 * flash);
    if (fired >= 0 && show > 0) { const d = fired * 2300 - 100, run = (T, x, clip) => { if (x < -300 || x > T.L + 260) return; const seg = range(19, (i) => T.at(x - 260 + i * 32).p); g.with({ alpha: show, clip }, () => { for (let i = 6; i > 0; i--) g.line(seg, { stroke: look.nerve, thick: 100 + i * 22, alpha: 0.14, cap: "round" }); g.line(seg, { stroke: shade(look.nerve, 0.6), thick: 120, cap: "round" }); }); g.glow(T.at(x).p, 900, look.nerve, 0.8 * show * (1 - phase(x, T.L - 200, T.L + 260))); }; run(OUT, d, W.tail); W.ends.forEach((e, k) => run(e, d - OUT.L + 160, W.knobs[k])); if (there > 0) W.ends.forEach((e) => g.glow(e.at(e.L).p, 620, shade(look.bone, 0.12), 0.7 * show * Math.exp(-there * 1.6) * clamp(there * 5))); }
    ENDS.forEach((e, i) => { const R0 = 2500, x = C[0] + 1800 * Math.sin(e.th), y = C[1] - 1800 * Math.cos(e.th); if (i === 1 || near(env, x - 900, y - R0 * 2, x + 900, y + 420)) ending(g, look, env, e.th, go[i], e.kind); });
  },
  notes: {
    answer: "By chemistry. When the wave reaches the end of one cell, small sacks open and spill molecules into the gap. They drift across and fit onto gates in the next cell. The gates open and charge flows in. If enough arrives close together, the next cell fires a wave of its own. The place where two cells meet like this is called a synapse.",
    meet: [
      ["Coffee", "All day a molecule called adenosine builds up in the brain and makes you sleepy. Caffeine sits in the places meant for it, so the message never gets through."],
      ["Every movement", "Where a nerve meets a muscle there is the same kind of gap. The nerve lets go of a molecule called acetylcholine, and the muscle pulls."],
      ["Learning", "A gap that is used often gets stronger. The next cell adds more gates there, so the same puff gives a bigger nudge."],
      ["Cells that do touch", "A few nerve cells are joined by tiny tunnels, and charge passes straight through. Some fish use them to flick away from danger."],
    ],
    number: ["20 nm", "The width of a typical gap, 20 millionths of a millimeter. A hair is about 4,000 times wider. The molecules drift across in about a millionth of a second."],
    wrong: ["Nerve cells are joined end to end, like wires.", "Nearly all of them stop short of each other. The signal crosses the gap as molecules, and the next cell starts it again."],
    about: { name: "Chemical synapse", wiki: "https://en.wikipedia.org/wiki/Chemical_synapse" }, see: ["body/nerve-impulse", "body/reflex", "computing/neuron", "electricity/relay"],
  },
};
