// The clarinet for reed.mjs: its physics, its shape in space, and the same shape cut in half. Millimeters.
// x runs along the instrument from the tip of the mouthpiece. y runs down the page, and 0 is the flat side of the reed.
import { add3, space, turned, unit3 } from "../../engine/solid.mjs";
import { TAU, add, along, clamp, hash, lerp, mod, part, polar, range, ring, smooth, through } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { cast } from "./parts.mjs";

// ---- The physics. A wave runs down the tube, comes back upside down from the open end, and meets the reed.
// The reed is a door: the harder the breath wins over the air inside, the less it lets through.
export const BREATH = 0.52, STEPS = 240; // one swing of the note is four trips along the tube, 60 steps each
const WAVE = (() => {
  const T = STEPS / 2, lets = (d) => (d <= 0 || d >= 1 ? 0 : 0.4 * (1 - d) * Math.sqrt(d)), out = new Array(200 * T).fill(0), one = [];
  for (let n = 0; n < out.length; n++) {
    let back = 0; if (n > T + 3) for (const [k, w] of [[-2, 0.1], [-1, 0.2], [0, 0.4], [1, 0.2], [2, 0.1]]) back -= 0.93 * w * out[n - T + k];
    let lo = -3, hi = 3; for (let i = 0; i < 34; i++) { const p = (lo + hi) / 2; if (p - 2 * back - lets(BREATH - p) > 0) hi = p; else lo = p; }
    out[n] = (lo + hi) / 2 - back; if (n >= out.length - STEPS) one.push([out[n], back, clamp(1 - BREATH + (lo + hi) / 2)]);
  }
  const start = one.findIndex((q, i) => q[2] > 0.5 && one[mod(i - 1, STEPS)][2] <= 0.5), w = range(STEPS, (i) => one[(i + start) % STEPS]), sum = (j) => { const m = w.reduce((a, q) => a + q[j], 0) / STEPS; let s = 0; const r = w.map((q) => (s += (q[j] - m) / STEPS)), c = r.reduce((a, v) => a + v, 0) / STEPS; return r.map((v) => v - c); };
  return { out: w.map((q) => q[0]), back: w.map((q) => q[1]), open: w.map((q) => q[2]), sumOut: sum(0), sumBack: sum(1) };
})();
const look1 = (list, u) => { const v = mod(u, 1) * STEPS, i = Math.floor(v); return lerp(list[i % STEPS], list[(i + 1) % STEPS], v - i); };
export const LONG = 300; // the tube as drawn. A real one is 585 mm to its open end
export const HOLES = [0, 2, 4, 5, 7, 9, 11], endOf = (n) => LONG / 2 ** (HOLES[n] / 12), hertzOf = (n) => (343000 / 4 / 585) * 2 ** (HOLES[n] / 12);
/** Everything that moves, at phase f of a swing (0 is the moment the reed opens), when the tube ends at `end`. */
export const swingAt = (f, end = LONG) => ({ open: look1(WAVE.open, f), p: (x) => (x >= end ? 0 : look1(WAVE.out, f - (0.25 * x) / end) + look1(WAVE.back, f + (0.25 * x) / end)), move: (x) => { const a = (0.25 * Math.min(x, end)) / end, fade = x > end ? Math.exp(-(x - end) / 14) : 1; return fade * 1.1 * end * (look1(WAVE.sumOut, f - a) - look1(WAVE.sumBack, f + a)); } });
export const REST = { open: 1, p: () => 0, move: () => 0 };
/** A blend of two moments, for scrolling between them. */
export const blendOf = (a, b, k) => (k <= 0 ? a : k >= 1 ? b : { open: lerp(a.open, b.open, k), p: (x) => lerp(a.p(x), b.p(x), k), move: (x) => lerp(a.move(x), b.move(x), k) });

// ---- The shape
export const AX = -12.3, BORE = 7.3, GAP = 1.1; // the middle line of the tube, its radius, and the gap at the tip
const table = (pts) => (x) => { for (let i = 1; i < pts.length; i++) if (x <= pts[i][0]) return lerp(pts[i - 1][1], pts[i][1], part(x, pts[i - 1][0], pts[i][0])); return pts.at(-1)[1]; };
export const lay = (x) => -GAP * clamp((19 - x) / 19) ** 2;
const roofOut = table(through([[-1, -1.6], [0, -1.9], [8, -5.6], [20, -12.4], [34, -19.8], [43, -23.8], [50, -25.7], [60, -26], [90, -26]], 6)), roofIn = table(through([[-1, -1.3], [0, -1.35], [3, -2.2], [10, -5.2], [20, -10.6], [29, -16], [36, -19.3], [42, -19.6], [310, -19.6]], 6)), wide = table([[0, 6.8], [10, 8.4], [25, 11], [40, 13.2], [50, 13.7], [100, 13.7]]);
export const REED = 63, thick = (x) => (x < 33 ? 0.1 + 2.2 * (x / 33) ** 1.12 : x < 34.4 ? lerp(2.3, 3, (x - 33) / 1.4) : x < 60 ? 3.05 : lerp(3.05, 1.2, (x - 60) / 3)), CORD = range(9, (i) => 36.6 + i * 2), CR = 0.95;
const body = (x) => (x < 69 ? 15 : x < 100 ? lerp(15.2, 16.2, smooth(part(x, 70, 98))) : x < 132 ? lerp(16.2, 14.6, smooth(part(x, 100, 131))) : x < 250 ? 14 : 14 + 21 * smooth(part(x, 246, 305)) ** 1.5), boreAt = (x) => (x < 244 ? BORE : BORE + 24 * smooth(part(x, 240, 304)) ** 1.5);

// ---- In space. One long skin through rings of points, with an outline where it turns away.
function skin(w, rings, color, o = {}) {
  const { g } = w, n = rings[0].length, N = [], quads = [];
  for (let i = 0; i + 1 < rings.length; i++) N.push(range(n, (k) => { const a = rings[i][k], b = rings[i][(k + 1) % n], c = rings[i + 1][(k + 1) % n], d = rings[i + 1][k], u = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], v = [b[0] - d[0], b[1] - d[1], b[2] - d[2]], m = unit3([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]); return { m, f: m[0] * w.eye[0] + m[1] * w.eye[1] + m[2] * w.eye[2] }; }));
  const lines = [], sharp = (a, b) => (a.f > 0 !== b.f > 0) || (a.f > 0 && a.m[0] * b.m[0] + a.m[1] * b.m[1] + a.m[2] * b.m[2] < 0.72);
  N.forEach((row, i) => row.forEach((q, k) => {
    const a = rings[i][k], b = rings[i][(k + 1) % n], c = rings[i + 1][(k + 1) % n], d = rings[i + 1][k];
    if (q.f > 0) quads.push({ d: w.depth(a) + w.depth(c), p: [a, b, c, d].map(w.p), c: w.tone(q.m, color(i, k), o.gloss ?? 0.3) });
    if (sharp(q, row[(k + 1) % n])) lines.push([w.p(b), w.p(c)]); if (i + 1 < N.length && sharp(q, N[i + 1][k])) lines.push([w.p(d), w.p(c)]);
    if ((i === 0 || i === N.length - 1) && q.f > 0) lines.push(i ? [w.p(d), w.p(c)] : [w.p(a), w.p(b)]);
  }));
  quads.sort((a, b) => b.d - a.d); for (const q of quads) g.poly(q.p, { fill: q.c, stroke: q.c, width: 0.8 }); g.line(lines, { stroke: g.look.edge, width: 1.2 });
}
/** The whole clarinet as a solid. v: { yaw, pitch, roll }. roll 0 shows the side, with the reed underneath. 90 turns the reed toward you. */
export function solid(g, look, v) {
  const w = space(g, { yaw: v.yaw, pitch: v.pitch, at: [40, AX] }), T = ([x, y, z]) => turned([x - 40, z, AX - y], [["x", -v.roll]]), rubber = mix(look.ebony, look.ground, 0.07);
  const xs = [...range(15, (i) => i * 1.4), ...range(15, (i) => 22 + i * 2.9), 64];
  const side = (x, up, low, W, n) => { const at = (y) => Math.asin(clamp((y - AX) / 13.7, -1, 1)), a0 = at(low), a1 = at(up); return range(n, (k) => { const a = lerp(a0, a1, k / (n - 1)); return [W * Math.cos(a), AX + 13.7 * Math.sin(a)]; }); }; // one flank, from the flat side up
  const section = (x, low = lay(x)) => { const R = side(x, roofOut(x), low, wide(x), 26); return [...R, ...[...R].reverse().map(([z, y]) => [-z, y])]; }, ringAt = (x, low) => section(x, low).map(([z, y]) => T([x, y, z]));
  // the tube behind it, with its rings of brass
  const tube = (pts, color, creases) => w.lathe({ at: [-40, 0, 0], axis: "x", profile: pts.map(([x, r]) => [r, x]), n: 110, color, gloss: 0.5, creases });
  const V = g.env.view; if (Math.hypot(V[2] - V[0], V[3] - V[1]) > 130) { tube([[250, 14], ...range(12, (i) => [255 + i * 4.2, body(255 + i * 4.2)]), [304, 33]], rubber, []); tube([[245, 15.4], [252, 15.4]], look.brass, [1]); }
  tube([[132, 14.2], [250, 14]], rubber, []);
  tube([[130.5, 13], [131, 15.6], [135, 15.6], [135.5, 13]], look.brass, [1, 2]); tube([...range(9, (i) => [73 + i * 6.6, body(73 + i * 6.6)]), [130, 14.6]], rubber, []); tube([[68.6, 13], [69, 16.2], [73, 16.2], [73.4, 14]], look.brass, [1, 2]);
  w.done(); if (w.faces([-1, 0, 0])) g.poly(range(90, (i) => w.p([25.65, ...polar(14.6, (i / 90) * TAU)])), { fill: w.tone([-1, 0, 0], rubber, 0.5) });
  tube([[65.65, 14.6], [66.1, 14.9], [68.6, 14.9], [69, 13.4]], rubber, [1, 2]).done();
  // the cord pulls tight, so it follows the outer hull of mouthpiece and reed together
  const see = (n) => n[0] * w.eye[0] + n[1] * w.eye[1] + n[2] * w.eye[2], down = (n) => turned(n, [["x", -v.roll]]), loops = CORD.map((x) => {
    const pts = [...section(x), [-5.9, 1.2], [5.9, 1.2], [-3, 2.6], [3, 2.6], [0, 3.05]].sort((a, b) => a[0] - b[0] || a[1] - b[1]), chain = (list) => { const h = []; for (const q of list) { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (q[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (q[0] - h.at(-2)[0]) <= 0) h.pop(); h.push(q); } return h.slice(0, -1); };
    const H = [...chain(pts), ...chain([...pts].reverse())], ringed = [...H, H[0]], n = 72, c = range(n, (i) => along(ringed, i / n).p), out = range(n, (i) => { const p = c[(i + 2) % n], q = c[(i + n - 2) % n], l = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1; return [(p[1] - q[1]) / l, -(p[0] - q[0]) / l]; });
    const all = range(n, (i) => ({ p: w.p(T([x + 0.02 * c[i][0], c[i][1] + out[i][1] * CR, c[i][0] + out[i][0] * CR])), on: see(down([0, out[i][0], -out[i][1]])) > 0 })), hid = all.findIndex((q, i) => !q.on && all[(i + 1) % n].on); return { all: all.map((q) => q.p), front: range(n + 1, (i) => all[(hid + i) % n]).slice(0, all.filter((q) => q.on).length + 2).map((q) => q.p) };
  });
  const wind = (pts, dark) => g.cord(pts, 2 * CR, shade(look.string, dark), { twist: dark ? 0 : 2.1, light: 0 }), scraped = (x) => part(x, 0, 33);
  for (const l of loops) wind([...l.all, ...l.all.slice(0, 3)], -0.4); // past its own start, so the ring closes without a nick
  skin(w, [64, 65.6].map((x) => ringAt(x, 1.2)), () => rubber, { gloss: 0.45 }); skin(w, xs.map((x) => ringAt(x)), () => rubber, { gloss: 0.45 });
  // the reed: flat underneath, scraped to nothing at the tip, with its bark left on at the heel
  const rx = [0, 1, 3, 6, 10, 15, 20, 26, 33, 34.4, 42, 50, 60, 63], half = (x) => lerp(6.5, 5.8, x / 63), round = (x) => (x >= 34 ? 0.62 : 0.14), under = (x, u) => T([x, 0.03 + thick(x) * (1 - round(x) * u * u), u * half(x)]), cane = look.spruce, bark = mix(cane, look.amber, 0.45), P3 = (x, u) => w.p(under(x, u));
  skin(w, rx.map((x) => [...range(11, (k) => under(x, 1 - k / 5)), T([x, 0, -half(x)]), T([x, 0, half(x)])]), (i, k) => (k > 9 ? shade(cane, -0.2) : i < 9 ? shade(cane, 0.34 - 0.02 * i) : bark), { gloss: 0.12 });
  if (see(down([0, 0, -1])) > 0.12) {
    // where the knife stopped: the bark runs a little farther forward along both edges
    const stop = (u) => 34.4 - 7.5 * Math.abs(u) ** 3.2, us = range(33, (i) => -1 + i / 16); for (let i = 0; i < 10; i++) { const a = -1 + i / 5, l = Math.hypot(1, 0.65 * (a + 0.1)), c = w.tone(down([0, (0.65 * (a + 0.1)) / l, -1 / l]), bark, 0.12); g.poly([...range(7, (j) => P3(stop(a + j / 30), a + j / 30)), P3(34.6, a + 0.2), P3(34.6, a)], { fill: c, stroke: c, width: 0.6 }); }
    g.line(us.map((u) => P3(stop(u), u)), { stroke: shade(cane, -0.5), width: 1 }).line(us.map((u) => P3(stop(u) - 0.7, u)), { stroke: shade(cane, 0.6), width: 1.4, alpha: 0.7 });
    for (let i = 0; i < 7; i++) { const k = 0.9 - i * 0.09; g.poly(us.map((u) => P3(stop(u * k) - 2 - (17 - 2 * i) * (1 - u * u), u * k)), { fill: shade(cane, -0.2), alpha: 0.07 }); } // the thicker heart of the scrape
    g.line(range(27, (k) => { const u = lerp(-0.95, 0.95, k / 26) + 0.02 * (hash(k, 5) - 0.5), x0 = 1 + 13 * hash(k, 3) ** 2; return range(6, (i) => P3(lerp(x0, stop(u), i / 5), u)); }), { stroke: shade(cane, -0.36), width: 0.8, alpha: 0.42 }).line(range(21, (k) => { const u = lerp(-0.95, 0.95, k / 20); return [34.6, 62.6].map((x) => P3(x, u)); }), { stroke: shade(cane, -0.5), width: 0.8, alpha: 0.34 });
    g.line([[P3(0, 1), P3(33, 1), P3(63, 1), P3(63, 0), P3(63, -1), P3(33, -1), P3(0, -1)]], { stroke: look.edge, width: 1.2 });
    w.decal(under(56.8, v.flip ? -0.5 : 0.5), down([0, v.flip ? -1 : 1, 0]), [-1, 0, 0], () => g.with({ scale: [v.flip ? -1 : 1, 1] }, () => g.type("3", [0, 0], 4.6, { fill: shade(look.rosewood, -0.2) }))).done(); // its strength, stamped on the heel
  }
  for (const l of loops) { g.line(l.front.map((p) => add(p, [0.35, 0.5])), { stroke: look.edge, thick: 2 * CR, alpha: 0.3, cap: "butt" }); wind(l.front, 0); g.line(l.front.slice(4, -5).map((p) => add(p, [-0.24, -0.34])), { stroke: shade(look.string, 0.55), thick: 0.42, alpha: 0.75 }); }
}

// ---- Cut in half
export const tint = (look, p) => { const k = clamp(Math.abs(p) / BREATH), base = mix(look.ivory, look.ground, 0.58); return p > 0 ? mix(base, look.string, 0.8 * k) : mix(base, look.cobalt, 0.78 * k); };
const hatch = (g, look, shape, c, slope) => g.poly(shape, { fill: c }).hatch(shape, { gap: 7 * g.px, slope, stroke: shade(c, 0.4), width: 0.9, alpha: 0.4 }).poly(shape, { stroke: look.edge, width: 1.2 });
/** The shadow the clarinet drops on the page, k strong. */
export function fall(g, look, k = 1) { const xs = (a, b, n) => range(n + 1, (i) => lerp(a, b, i / n)); if (k > 0) cast(g, look, [...xs(0, 66, 40).map((x) => [x, roofOut(x)]), ...xs(69, 304, 60).map((x) => [x, AX - body(x)]), ...xs(304, 69, 60).map((x) => [x, AX + body(x)]), [60, 3], [34, 3]], [7, 10].map((v) => v * clamp(g.px / 0.2, 0.1, 1)), 0.36 * k); }
/** m: a moment from swingAt. o: { holes: how many are open, blow: 0-1, t, fine: 0-1 small specks for close-ups } */
export function cut(g, look, m, o = {}) {
  const { holes = 0, blow = 0, t = 0 } = o, xs = (a, b, n) => range(n + 1, (i) => lerp(a, b, i / n)), roofPts = xs(0, 42, 30).map((x) => [x, roofIn(x)]), shut = 1 - m.open, reedTop = (x) => lay(x) * shut, R = xs(0, 19, 24).concat(xs(20, REED, 24));
  const bellT = xs(240, 304, 16), up = (x) => AX - boreAt(x), dn = (x) => AX + boreAt(x);
  // the air inside, colored by how tightly it is packed
  const air = [...roofPts, ...bellT.map((x) => [x, up(x)]), ...[...bellT].reverse().map((x) => [x, dn(x)]), [42, AX + BORE], [35, 0], ...[...R].reverse().filter((x) => x < 35).map((x) => [x, reedTop(x)])];
  g.poly(air, { fill: g.linear([0, 0], [304, 0], range(77, (i) => [i / 76, tint(look, m.p((i / 76) * 304))])) });
const roofLine = [...roofPts, ...bellT.map((x) => [x, up(x)])], floorLine = [[42, AX + BORE], ...bellT.map((x) => [x, dn(x)])]; g.with({ clip: air }, () => { const z = Math.min(1, g.px / 0.12); for (let i = 0; i < 9; i++) { const th = 11 * (1 - i / 9.5) ** 1.3, a = 0.026 + 0.004 * i; g.line(roofLine, { stroke: look.edge, thick: th * z, alpha: a }).line(floorLine, { stroke: look.edge, thick: th * 0.5 * z, alpha: a * 0.6 }); } });
  const flare = (x) => (BORE / boreAt(Math.max(0, x))) ** 0.7;
  // specks of air, at the size that suits the zoom
  const ink = mix(look.ink, look.cobalt, 0.2), V = g.env.view, small = o.lens ? 1 : smooth((52 - Math.min(V[2] - V[0], V[3] - V[1])) / 20), zoom = clamp((Math.log2(0.27 / g.px) - 0.42) * 6), lv = (j) => (1 - small) * smooth(j ? zoom : 1 - zoom);
  for (const j of [0, 1]) if (lv(j) > 0) g.with({ clip: air, alpha: lv(j) }, () => { const s = 3.7 / 2 ** j; for (let i = 0; i < 306 / s; i++) { const R = Math.ceil((boreAt(i * s) + 9) / s); for (let k = -R; k <= R; k++) { const id = i * 97 + k + 40, x0 = (i + 0.5 * (k & 1) + (hash(id, 1) - 0.5) * 0.7) * s; g.circle([x0 + m.move(x0) * flare(x0), AX + (k + (hash(id, 2) - 0.5) * 0.7) * s * 0.95], 0.16 * s, { fill: ink, alpha: 0.72 }); } } });
  if (small > 0) g.with({ clip: air, alpha: small }, () => { const s = 1.02 / Math.sqrt(1 + (0.5 * m.p(4)) / BREATH); const far = o.lens ? 10 : clamp(Math.max(V[2], V[3]) + 4, 12, 304); for (let i = -2; i < far / s; i++) for (let j = 0; j < 24; j++) { const id = i * 131 + j; g.circle([(i + 0.5 * (j & 1) + (hash(id, 5) - 0.5) * 0.8) * s, (-j + (hash(id, 6) - 0.5) * 0.8) * s * 0.9 + 0.6], 0.13, { fill: ink, alpha: 0.6 }); } });
  // the room outside the open end, pushed by what spills out
  if (small < 1) { const out = m.move(300) * flare(304), s = lerp(3.7, 1.85, zoom); g.with({ alpha: 1 - small }, () => { for (let i = -6; i < 44 / s; i++) for (let k = -46 / s; k < 46 / s; k++) { const id = Math.round(i * 97 + k) + 9000, q = [(i + (hash(id, 3) - 0.5) * 0.8) * s, (k + (hash(id, 4) - 0.5) * 0.8) * s], d = Math.hypot(q[0] + 6, q[1]); if (q[0] < 1.2 || d > 44) continue; const push = Math.max(-0.2 * d, (out * 900) / (d * d + 900)); g.circle([304 + q[0] + (push * (q[0] + 6)) / d, AX + q[1] + (push * q[1]) / d], 0.16 * s, { fill: ink, alpha: 0.6 * (1 - smooth(d / 44)) }); } }); }
  // the walls
  const rub = shade(look.ebony, 0.1), wood = shade(look.ebony, 0.26), out = xs(0, 66, 40), H = HOLES.map((_, i) => endOf(i)).slice(1);
  hatch(g, look, [...out.map((x) => [x, roofOut(x)]), [66, AX - 11], [89, AX - 11], [89, AX - BORE], ...[...roofPts].reverse()], rub, -0.8);
  hatch(g, look, [[35, 0], [42, AX + BORE], [89, AX + BORE], [89, AX + 11], [67, AX + 11], [67, 1.4], [64, 1.4], [64, 0]], rub, -0.8);
  const joint = (x0, x1, side) => { const s = side, wall = (x) => [x, AX + s * body(x)], inn = (x) => [x, AX + s * (x < 89 ? 11 : boreAt(x))], q = xs(x0, x1, x1 > 250 ? 70 : 24); return [...q.map(wall), ...[...q].reverse().flatMap((x) => (Math.abs(x - 89) < 2.6 ? [inn(89.01), [89, AX + s * 11]] : [inn(x)]))]; };
  for (const s of [-1, 1]) { hatch(g, look, joint(69, 131, s), wood, 0.8); const cuts = s < 0 ? [131, ...[...H].reverse().flatMap((x) => [x - 3.4, x + 3.4]), 304] : [131, 304]; for (let i = 0; i < cuts.length; i += 2) hatch(g, look, joint(cuts[i], cuts[i + 1], s), rub, -0.8); }
  for (const [x, r] of [[69, 16.4], [129, 16], [245, 15.6]]) for (const s of [-1, 1]) g.rect(x, Math.min(AX + s * r, AX + s * (r - 2.6)), 5, 2.6, { r: 0.8, fill: g.linear([0, AX + s * r - 2], [0, AX + s * r + 2], [[0, shade(look.brass, 0.4)], [1, shade(look.brass, -0.2)]]), stroke: look.edge, width: 1.1 });
  // pads over the holes, open from the far end
  H.forEach((x, i) => { const y = -0.6 - 7.5 * smooth(clamp(holes - i)), up0 = (v) => AX - body(v), F = g.linear([-5, 0], [5, 0], [[0, shade(look.brass, 0.45)], [0.5, look.brass], [1, shade(look.brass, -0.3)]]), arm = [[3, y - 2.4], [8, -3.4]]; g.with({ at: [x, up0(x)], rot: Math.atan2(up0(x + 5) - up0(x - 5), 10) }, () => g.line(arm, { stroke: look.edge, thick: 2 + 2 * g.px }).line(arm, { stroke: look.brass, thick: 2 }).rect(6.6, -4.6, 2.8, 5, { r: 0.8, fill: shade(look.brass, -0.15), stroke: look.edge, width: 1 }).rect(-3.9, y - 0.6, 7.8, 1.9, { r: 0.8, fill: look.ivory, stroke: look.edge, width: 1 }).rect(-4.9, y - 3.6, 9.8, 3.4, { r: [1.6, 1.6, 0.4, 0.4], fill: F, stroke: look.edge, width: 1.1 })); });
  // the reed and the cord that ties it on
  const Q = [...R.map((x) => [x, reedTop(x)]), ...[...R].reverse().map((x) => [x, reedTop(x) + thick(x)])]; g.poly(Q, { fill: g.linear([0, 0], [0, 3], [[0, shade(look.spruce, 0.2)], [1, shade(look.spruce, -0.16)]]) });
  g.with({ clip: Q }, () => g.line(range(7, (j) => R.map((x) => [x, reedTop(x) + (j + 0.5) * 0.44])), { stroke: shade(look.spruce, -0.42), width: 0.8, alpha: 0.5 })).poly(Q, { stroke: look.edge, width: 1.2 });
  for (const x of CORD) for (const y of [roofOut(x) - CR, 3.05 + CR]) g.circle([x, y], CR, { fill: g.radial([x, y], CR, [[0, shade(look.string, 0.4)], [0.5, look.string], [1, shade(look.string, -0.3)]], [x - 0.3, y - 0.35]), stroke: look.edge, width: 1 });
  if (blow > 0) breath(g, look, m, blow, t, small);
}
/** Breath comes from the left, always packed, and pours in whenever the reed is off the rails. */
const cloud = ([x, y]) => 1 - smooth((Math.hypot((x + 9) / 1.9, y - 1.2) - 4.2) / 4);
function breath(g, look, m, k, t, small) {
  const shut = 1 - m.open, gap = [0.2, (lay(0) + lay(0) * shut) / 2 + 0.05], c = shade(look.string, -0.12), go = smooth(m.open * 1.3), s = 0.74;
  const free = (p) => (p[0] < -0.2 || p[1] > lay(p[0]) * shut + thick(Math.max(0, p[0])) + 0.12) && !(p[0] > -0.6 && p[1] < 0); if (small <= 0) return;
  g.with({ alpha: k * small }, () => {
    for (let i = -36; i < 10; i++) for (let j = -14; j < 17; j++) { const id = i * 131 + j + 9000, p = [(i + 0.5 * (j & 1) + (hash(id, 5) - 0.5) * 0.8) * s, (j + (hash(id, 6) - 0.5) * 0.8) * s * 0.9], a = cloud(p); if (a > 0.02 && free(p)) g.circle(p, 0.1, { fill: c, alpha: 0.75 * a * (Math.hypot(...p) < 5 ? lerp(1, 0.45, go) : 1) }); }
    for (let i = 0; i < 170; i++) { const u = mod(t * 0.5 + hash(i, 11), 1), f = hash(i, 12) - 0.5; let p; if (u < 0.6) p = add([gap[0], gap[1] + f * 0.5], polar(13 * Math.sqrt(1 - u / 0.6), Math.PI - 0.16 + f * 1.05)); else { const v = (u - 0.6) / 0.4, x = 13 * v ** 0.8; p = [x, lerp(lay(x) * shut - 0.15, lay(x) - 0.25 - 1.7 * v, 0.5 - f)]; } g.circle(p, 0.12, { fill: c, alpha: go * Math.min(1, u * 5, (1 - u) * 5) }); }
  });
}
/** The breath behind it as a soft red cloud. */
export const pool = (g, look, k) => k > 0 && g.with({ at: [-9, 1.2], scale: [1.9, 1] }, () => g.circle([0, 0], 8.2, { fill: g.radial([0, 0], 8.2, [[0, alpha(look.string, 0.5 * k)], [0.5, alpha(look.string, 0.4 * k)], [0.75, alpha(look.string, 0.16 * k)], [1, alpha(look.string, 0)]]) }));
/** A brass ring that shows the tip larger. l: { at: its middle, r: its radius, k: how many times larger, from: the spot it shows }. lensTail goes behind the clarinet. */
export function lensTail(g, look, { at, r, k, from, a, tie = 1 }) { const small = r / k, dir = Math.atan2(at[1] - from[1], at[0] - from[0]), off = Math.acos((small - r) / Math.hypot(at[0] - from[0], at[1] - from[1])); if (a > 0 && tie > 0) g.line([1, -1].map((e) => { const p = polar(small, dir + e * off, from); return [p, along([p, polar(r, dir + e * off, at)], tie).p]; }), { stroke: shade(look.brass, -0.3), width: 1.4, alpha: a }); }
export function lens(g, look, { at, r, k, from, a }, draw) {
  if (a > 0) g.with({ alpha: a }, () => {
    g.circle(from, r / k, { stroke: look.edge, width: 4 }).circle(from, r / k, { stroke: look.brass, width: 2.2 });
    cast(g, look, ring(at, r + 3), [6, 9], 0.45); g.circle(at, r, { fill: look.ground });
    g.with({ clip: ring(at, r) }, () => g.with({ at: add(at, [-from[0] * k, -from[1] * k]), scale: k }, () => draw()));
    g.circle(at, r + 1.6, { stroke: look.edge, thick: 4.6 + 2.4 * g.px }).circle(at, r + 1.6, { stroke: g.linear(polar(r, -2.4, at), polar(r, 0.75, at), [[0, shade(look.brass, 0.55)], [0.5, look.brass], [1, shade(look.brass, -0.35)]]), thick: 4.6 }).circle(at, r - 0.6, { stroke: look.edge, width: 1 });
  });
}
