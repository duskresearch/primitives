// The two close-ups of the page on pollination: the tube inside one silk, in thousandths of a millimeter, and the kernel cut open.
import { TAU, add, along, clamp, hash, length, lerp, mod, phase, rad, range, smooth, spread, through, turn, unit, upto, wobble } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { viewOf } from "./parts.mjs";
import { LEAN, SPOT, WAY, sizeOf } from "./_pollination.mjs";

export const MU = 0.002; // one thousandth of a millimeter on the page
const HALF = 120, FILES = 11, LIT = turn(unit([-0.8, -0.6]), -WAY), G = [0, HALF + 45]; // light and grain, as seen along the silk
const TUBE = [...through([[8, 156], [30, 131], [45, 107], [66, 77], [106, 45], [176, 22], [280, 10], [420, 4]], 20), ...range(260, (i) => { const x = 20 * (i + 1); return [420 + x, 4 + 10 * Math.sin(x / 190) + 4 * Math.sin(x / 77)]; })], TL = length(TUBE);
/** Page point of a spot inside the silk: x along it toward the kernel, y across it. */
export const inSilk = (p) => add(SPOT, turn(p, WAY), MU);
export const tubeAt = (l) => inSilk(along(TUBE, l / TL).p);
const bit = (a, b) => { const n = Math.max(2, Math.ceil((b - a) / 14)); return range(n + 1, (i) => along(TUBE, clamp(lerp(a, b, i / n) / TL)).p); };

export function silkInside(g, look, s, t, px, tall = false) {
  const A = 1 - smooth((px - 0.006) / 0.014); if (A <= 0) return;
  g.with({ at: SPOT, rot: WAY, scale: MU, alpha: A }, () => {
    const V = viewOf(g), x0 = Math.max(V[0] - 40, -1600), x1 = Math.min(V[2] + 40, 3150); if (x1 <= x0) return;
    const body = mix(look.stem, look.root, 0.2), w = (2 * HALF) / FILES, edge = (d) => range(Math.ceil((x1 - x0) / 8) + 1, (i) => { const x = x0 + i * 8; return [x, d * (HALF + 3 * wobble(x / 70, d > 0 ? 3 : 4))]; }), silk = [...edge(1), ...edge(-1).reverse()];
    const dusk = s.dusk * (tall ? 0.4 : 1), sprout = s.tube < 262 ? 262 * clamp((s.tube / 262 - 0.4) / 0.6) : s.tube; // first it swells, then the tube comes
    // ---- other grains, out of focus, going by on the wind
    for (let i = 0; i < 4; i++) { const u = mod(t * 0.035 + i / 4 + 0.1, 1), p = add(G, turn([lerp(-620, 760, u), lerp(-330, 260, u) + [0, 210, -190, 330][i]], -WAY)), r = 34 + 16 * hash(i, 71); g.circle(p, r, { fill: g.radial(add(p, LIT, r * 0.4), r * 1.3, [[0, mix(look.petal, look.ground, 0.45)], [1, mix(look.petal, look.ground, 0.8)]]), alpha: 0.75 * Math.sin(Math.PI * u) }); }
    // ---- the hairs that catch pollen
    const hair = (x, d, L, lean) => { const q = through([[x, d * (HALF - 14)], [x - lean * L * 0.35, d * (HALF + L * 0.45)], [x - lean * L * 0.9, d * (HALF + L)]], 14), n = q.length - 1, off = (k) => q.map((p, i) => [p[0] + k * lerp(12, 1, (i / n) ** 0.8), p[1]]), c = shade(mix(look.stem, look.root, 0.45), d > 0 ? 0.02 : -0.32); g.poly([...off(-1), ...off(1).reverse()], { fill: c, stroke: look.edge, width: 1.2, alpha: d < 0 ? 1 - dusk : 1 }).line(off(-0.35), { stroke: shade(c, 0.5), width: 1.4, alpha: 0.6 * (d < 0 ? 1 - dusk : 1) }).line(range(4, (i) => { const k = Math.round(((i + 1) / 5) * n); return [off(-1)[k], off(1)[k]]; }), { stroke: look.edge, width: 0.8, alpha: 0.6 * (d < 0 ? 1 - dusk : 1) }); };
    for (let i = Math.floor(x0 / 118) - 2; i * 118 < x1 + 200; i++) for (const d of [1, -1]) { const x = i * 118 + 26 * spread(i, d > 0 ? 72 : 73) + (d > 0 ? 0 : 50); if (d > 0 && x > -150 && x < 128) continue; hair(x, d, ((d > 0 ? 130 : 74) + 70 * hash(i, 74 + d)) * (d > 0 && x > 0 ? 0.58 : 1), 0.55 + 0.4 * hash(i, 76)); }
    hair(-37, 1, 150, 0.36); hair(66, 1, 176, 0.72); // the two hairs that hold the grain: it lies across one and leans on the other
    // ---- the silk: long cells, end to end
    g.poly(silk, { fill: shade(body, -0.35) });
    g.with({ clip: silk }, () => { for (let q = 0; q < FILES; q++) { const y = -HALF + (q + 0.5) * w, L = q > 3 && q < 7 ? 210 : 158, o = L * hash(q, 77), h = w / 2 - 0.6;
      for (let i = Math.floor((x0 - o) / L); i * L + o < x1; i++) { const a = i * L + o, b = a + L, z = q % 2 ? 17 : -17, c = shade(mix(body, look.leaf, 0.3 + 0.3 * hash(i * 31 + q, 78)), 0.2 * (y / HALF) - 0.2 + 0.1 * spread(i * 17 + q, 79)); g.poly([[a + z, y + h], [b + z, y + h], [b + z * 0.4, y + h * 0.3], [b - z, y - h], [a - z, y - h], [a + z * 0.4, y + h * 0.3]], { fill: c, stroke: look.edge, width: 0.9 }).line([[a + 24, y + h * 0.5], [b - 26, y + h * 0.5]], { stroke: shade(c, 0.4), width: 1.4, alpha: 0.42 }); if (q % 2 === 0) g.ellipse([a + L * (0.35 + 0.3 * hash(i * 7 + q, 80)), y - 1], 11, 5, { fill: shade(c, -0.24), alpha: 0.55 }); } } });
    g.poly(silk, { fill: g.linear([0, -HALF], [0, HALF], [[0, alpha(look.edge, 0.72)], [0.38, alpha(look.edge, 0.12)], [0.7, alpha(look.edge, 0)], [0.9, alpha(look.ink, 0.1)], [1, alpha(look.ink, 0.3)]]) }).line(edge(1), { stroke: look.edge, width: 1.6 }).line(edge(-1), { stroke: look.edge, width: 1.6, alpha: 1 - dusk });
    if (dusk > 0) g.poly(silk, { fill: g.linear([0, -24], [0, -88], [[0, alpha(look.ground, 0)], [0.5, alpha(look.ground, 0.62 * dusk)], [1, alpha(look.ground, 0.985 * dusk)]]), stroke: alpha(look.ground, 0.985 * dusk), width: 1 }); // the thread is round, and its far side is in the dark
    grain(g, look, s, t, sprout);
    if (sprout > OUT) tube(g, look, sprout, t, silk, body);
  });
}
/** One cell, long as it is. Its living part rides at the front, closed off behind by plugs. It leaves the grain by its pore, thin, and widens at once. */
const PORE = [30, -34], OUT = length(TUBE.slice(0, 21)); // how far along the tube the pore is
const half = (p) => lerp(5, 13.5, smooth((p - OUT) / 46));
/** The outline of the tube from a to b, k wider than its wall. round: with its tip. */
const hose = (a, b, k = 0, round = false, grow = 1) => {
  const m = Math.max(2, Math.ceil((Math.min(b, 440) - a) / 5) + Math.max(0, Math.ceil((b - 440) / 14))), q = range(m + 1, (i) => { const p = lerp(a, b, i / m), z = along(TUBE, clamp(p / TL)); return { ...z, h: Math.max(0.2, half(p) * grow + k) }; }), side = (d) => q.map(({ p, dir, h }) => add(p, [-dir[1], dir[0]], d * h)), e = q[m];
  return [...side(1), ...(round ? range(15, (i) => { const w = Math.PI * (0.5 - (i + 1) / 16); return add(add(e.p, e.dir, e.h * Math.cos(w)), [-e.dir[1], e.dir[0]], e.h * Math.sin(w)); }) : []), ...side(-1).reverse()];
};
function tube(g, look, l, t, silk, body) {
  const gold = look.petal, tip = along(TUBE, l / TL), grow = smooth((l - OUT) / 14), inner = mix(shade(gold, -0.34), look.soil, 0.25);
  g.with({ clip: silk }, () => g.poly(hose(OUT, l, 7.5, true, grow), { fill: shade(body, -0.68), stroke: shade(body, 0.12), width: 1.1 }).poly(hose(OUT, l, 4.5, true, grow), { fill: look.edge, alpha: 0.55 })); // the way it has made for itself between the cells
  g.poly(hose(OUT, l, 1.5, true, grow), { fill: look.edge }).poly(hose(OUT, l, 0, true, grow), { fill: shade(gold, -0.06) }).poly(hose(OUT, l, -3.5, true, grow), { fill: inner });
  for (let k = 1; k * 340 < l - 150; k++) { const a = smooth((l - 150 - k * 340) / 70); g.poly(hose(k > 1 ? (k - 1) * 340 + 6 : OUT, k * 340, -3.5), { fill: mix(look.ground, gold, 0.3), alpha: a }).line(bit(k * 340 - 5, k * 340 + 5), { stroke: look.root, thick: 20 * a, cap: "butt" }); }
  // the stream inside: up along the sides, back down the middle
  range(66, (i) => { const lane = i % 3, dir = lane === 1 ? 1 : -1, u = mod(i * 3.37 + dir * t * (lane === 1 ? 13 : 17), 224), p = l - 16 - u; if (p < OUT + 4) return; const q = along(TUBE, p / TL), y = ([7.2, 0.6, -7.2][lane] + 1.4 * spread(i, 81)) * clamp((half(p) - 4.6) / 8.9); g.circle([q.p[0] - q.dir[1] * y, q.p[1] + q.dir[0] * y], 1 + 1.1 * hash(i, 82), { fill: i % 4 ? shade(gold, 0.16) : look.root, alpha: 0.85 * smooth(u / 10) * smooth((224 - u) / 40) * smooth((p - OUT - 4) / 16) }); });
  g.glow(add(tip.p, tip.dir, 4), 24 * grow, look.ink, 0.5 * grow); const full = grow * clamp((half(l) - 3.5) / 10); range(30, (i) => { const r = 11 * full * Math.sqrt(hash(i, 83)), a = TAU * hash(i, 84) + 0.5 * Math.sin(t * 2 + i), p = add(tip.p, tip.dir, -1); g.circle([p[0] + r * Math.cos(a), p[1] + r * Math.sin(a)], (0.8 + 0.6 * hash(i, 85)) * full, { fill: shade(gold, 0.6), alpha: 0.9 }); });
  const shine = range(Math.max(2, Math.ceil((l - OUT) / 9)) + 1, (i, n = Math.max(2, Math.ceil((l - OUT) / 9))) => { const p = lerp(OUT, l, i / n), z = along(TUBE, clamp(p / TL)); return add(z.p, LIT, (half(p) - 2.4) * grow); }); if (grow > 0.9) g.line(shine, { stroke: shade(gold, 0.6), thick: 2, alpha: 0.75 * smooth((grow - 0.9) / 0.1) });
  // the sperm cells leave the grain late, once the tube is well on its way, and catch up with the tip
  for (const [k, back] of [[0, 56], [1, 86]]) { const p = l - back - 200 * (1 - smooth((l - 300) / 560)) + 1.6 * Math.sin(t * 1.1 + k * 2), z = smooth((p - OUT) / 14) * lerp(0.4, 1, smooth((p - OUT) / 46)); if (z < 0.02) continue; const q = along(TUBE, p / TL), a = Math.atan2(q.dir[1], q.dir[0]); g.glow(q.p, 22 * z, look.coral, 0.45).ellipse(q.p, 12.5 * z, 7 * z, { fill: g.radial(add(q.p, LIT, 4 * z), 15 * z, [[0, shade(look.coral, 0.42)], [0.5, look.coral], [1, shade(look.coral, -0.3)]]), stroke: look.edge, width: 1.4 }, a).ellipse(q.p, 5 * z, 3.6 * z, { fill: shade(look.coral, 0.6), alpha: 0.9 }, a); }
}
function grain(g, look, s, t, l) {
  const u = phase(s.land, 0.4, 1); if (u <= 0) return; const off = turn([-640 * (1 - u), -470 * (1 - u) ** 1.3], -WAY), c = add(G, off), full = phase(s.swell, 0, 0.42), rx = lerp(41, 50, full), ry = lerp(50, 50, full), a = lerp(0.5, 0, full) + (1 - u) * 2.4, gold = look.petal, L = turn(LIT, -a);
  g.with({ at: c, rot: a }, () => {
    g.ellipse([0, 0], rx, ry, { fill: g.radial([L[0] * rx * 0.42, L[1] * ry * 0.42], rx * 1.55, [[0, shade(gold, 0.62)], [0.3, shade(gold, 0.18)], [0.62, shade(gold, -0.14)], [1, mix(shade(gold, -0.6), look.soil, 0.4)]]), stroke: look.edge, width: 1.6 });
    range(150, (i) => { const r = Math.sqrt((i + 0.5) / 150), b = i * 2.39996, q = [r * rx * 0.96 * Math.cos(b), r * ry * 0.96 * Math.sin(b)]; g.circle(q, 1.3 * Math.sqrt(1 - r * r * 0.8), { fill: shade(gold, -0.45), alpha: 0.36 }); });
    if (full < 1) g.line([-0.35, 0.05, 0.42].map((v) => range(9, (i) => { const y = lerp(-0.8, 0.8, i / 8); return [rx * (v + 0.07 * Math.sin(y * 4 + v * 5)) * Math.sqrt(1 - y * y * 0.8), y * ry]; })), { stroke: shade(gold, -0.5), width: 1.5, alpha: 0.6 * (1 - full) }); // it lands a little dry, so its coat is creased
    const pore = [(rx * PORE[0]) / 50, (ry * PORE[1]) / 50], pa = Math.atan2(pore[1], pore[0]); g.ellipse(pore, 6.5, 11, { fill: shade(gold, 0.35), stroke: look.edge, width: 1.3 }, pa).ellipse(pore, 3.8, 6.6, { fill: mix(gold, look.soil, 0.75), stroke: look.edge, width: 0.9 }, pa);
  });
}

// ---- The kernel, cut open the long way. Spots in it go from -1 to 1 both ways: left is the cob, up is the tip of the ear.
const E0 = [-0.56, -0.42], EX = unit([0.86, 0.58]), EY = [-EX[1], EX[0]], LS = 1.04;
const inSac = (q, w = 0) => add(add(E0, EX, q), EY, w), sacWide = (q) => 0.32 * Math.sin(Math.PI * clamp(q / LS) ** 0.72);
const SAC = range(56, (i) => { const a = (i / 56) * TAU, q = (LS * (1 - Math.cos(a))) / 2; return inSac(q, Math.sign(Math.sin(a) || 1) * sacWide(q)); }), MID = inSac(0.5);
export const inKernel = (k, f, p) => { const z = sizeOf(k, f); return add(z.at, turn([p[0] * z.hx, p[1] * z.hy], LEAN)); };
export const SACMID = inSac(0.36);
export function kernelInside(g, look, k, s, f, t, px, silk) {
  if (s.cut <= 0) return; const { at, hx, hy } = sizeOf(k, f), n = lerp(2, 2.9, f), M = ([x, y]) => [x * hx, y * hy], fine = 1 - smooth((px - 0.025) / 0.07), young = 1 - f;
  const rim = (a, q = 1) => { const c = Math.cos(a), d = Math.sin(a), r = q * (Math.abs(c) ** n + Math.abs(d) ** n) ** (-1 / n); return [c * r, d * r]; }, ring = (q, m = 200) => range(m, (i) => M(rim((i / m) * TAU, q)));
  const wall = lerp(0.888, 0.955, f), seed = lerp(0.866, 0.95, f), skin = mix(mix(look.stem, look.root, 0.3), shade(look.petal, -0.18), f), pulp = mix(mix(look.stem, look.root, 0.1), shade(look.petal, 0.1), f), open = lerp(1.35, -1.9, smooth(s.cut)) * hx;
  const ball = (p, r, c, o = {}) => { const q = M(p), R = r * hy; g.circle(q, R, { fill: g.radial(add(q, [-0.4, -0.35], R), R * 1.6, [[0, shade(c, 0.5)], [0.5, c], [1, shade(c, -0.35)]]), stroke: look.edge, width: 1.1, ...o }); };
  g.with({ at, rot: LEAN }, () => g.with({ clip: [[open, -hy * 1.7], [hx * 1.6, -hy * 1.7], [hx * 1.6, hy * 1.7], [open, hy * 1.7]] }, () => {
    g.shadow(M([0.08, 0.14]), hx * 1.18, hy * 1.2, 0.75);
    const foot = mix(shade(look.stem, -0.12), look.soil, 0.3), curve = (v) => through([[-0.7, v * 0.3], [-1.1, v * 0.34], [-1.5, v * 0.5], [-2, v * 0.95]], 6).map(M), fade = (c, a = 1) => g.linear(M([-1.95, 0]), M([-0.9, 0]), [[0, alpha(c, 0)], [0.32, alpha(c, 0.94 * a)], [1, alpha(c, a)]]); // the short stalk that holds it on the cob
    g.poly([...curve(-1), ...curve(1).reverse()], { fill: fade(foot) }).line([curve(-1), curve(1)], { stroke: fade(look.edge), width: 1.4 }).line([-0.6, -0.2, 0.2, 0.6].map(curve), { stroke: fade(look.root, 0.6), width: 1.1 });
    g.poly(ring(1), { fill: g.linear([-hx, -hy], [hx, hy], [[0, shade(skin, 0.3)], [0.5, skin], [1, shade(skin, -0.35)]]), stroke: look.edge, width: 1.7 });
    const s0 = turn(add(silk[0], at, -1), -LEAN), s1 = turn(add(silk[Math.min(4, silk.length - 1)], at, -1), -LEAN), sd = unit([s1[0] - s0[0], s1[1] - s0[1]]), join = range(121, (i) => M(rim(rad(-90 + i * 0.75)))).filter((p) => Math.abs((p[0] - s0[0]) * sd[1] - (p[1] - s0[1]) * sd[0]) < 0.44); if (young > 0 && fine > 0 && join.length > 1) g.line(join, { stroke: mix(shade(skin, 0.1), shade(mix(look.petal, look.root, 0.72), 0.12), 0.5), thick: 0.09, cap: "butt", alpha: young * fine });
    if (fine > 0) g.line([...range(64, (i) => [M(rim((i / 64) * TAU, 0.99)), M(rim((i / 64) * TAU + 0.02, wall))]), [...ring(0.948), M(rim(0, 0.948))]], { stroke: look.edge, width: 0.8, alpha: 0.4 * fine * (1 - 0.6 * f) });
    g.poly(ring(wall), { fill: shade(mix(look.stem, look.soil, 0.5), -0.45) }).poly(ring(seed), { fill: g.radial(M([-0.3, -0.35]), hx * 1.5, [[0, shade(pulp, 0.16)], [0.55, pulp], [1, shade(pulp, -0.1)]]), stroke: look.edge, width: 1.1 });
    if (young > 0 && fine > 0) { const rows = [0.86, 0.79, 0.715, 0.635, 0.55, 0.46]; g.line([...rows.slice(1).map((q) => [...ring(q, 60), M(rim(0, q))]), ...rows.slice(0, 5).flatMap((q, r) => range(46 - r * 5, (i) => { const a = ((i + (r % 2) / 2 + 0.24 * spread(i + r * 50, 91)) / (46 - r * 5)) * TAU; return [M(rim(a, q)), M(rim(a, rows[r + 1]))]; }))], { stroke: shade(pulp, -0.5), width: 0.9, alpha: 0.42 * young * fine }); }
    const gate = rim(rad(-141), 0.885), L = length(silk), way = through([...[3.2, 2.2, 1.1].map((d) => turn(add(along(silk, d / L).p, at, -1), -LEAN)), ...[rim(rad(-52), 0.9), ...range(8, (i) => rim(rad(lerp(-62, -128, i / 7)), 0.876)), lerp2(gate, E0, 0.3), E0, inSac(0.1, -0.06)].map(M)], 7); // from inside the silk, under the skin, around the top
    if (young > 0) g.line(way.slice(-15), { stroke: shade(mix(look.stem, look.soil, 0.5), -0.45), thick: 0.5, cap: "butt", alpha: young });
    // ---- the sac that holds the egg. Later the food grows in it and fills the kernel
    const F = smooth(f * 1.15), room = through(SAC.map((p) => { const q = rim(Math.atan2(p[1] - MID[1], p[0] - MID[0]), seed * 0.985); return M([lerp(p[0], q[0], F), lerp(p[1], q[1], F)]); }), 4, true), deep = mix(look.ground, look.water, 0.24), fill = mix(deep, look.petal, F), food = phase(s.join, 0.7, 1);
    g.poly(room, { fill: g.radial(M(MID), hx * lerp(0.62, 1.2, F), [[0, mix(shade(fill, 0.16), look.petal, 0.3 * food * (1 - F))], [0.7, fill], [1, shade(fill, -0.25)]]), stroke: look.edge, width: 1.5 }); if (F < 1) g.line([...room, room[0]], { stroke: look.water, width: 1.3, alpha: 0.65 * (1 - F) });
    const later = smooth((f - 0.45) / 0.45); if (later > 0) {
      g.poly(range(40, (i) => M(add([0.24, 0.17], rim((i / 40) * TAU, 1), 0.7))), { fill: g.radial(M([0.24, 0.17]), hx * 0.6, [[0, mix(look.root, look.petal, 0.12)], [0.62, alpha(mix(look.root, look.petal, 0.3), 0.7)], [1, alpha(look.petal, 0)]]), alpha: later });
      range(230, (i) => { const r = Math.sqrt((i + 0.5) / 230) * 0.9, a = i * 2.39996, p = rim(a, r); g.circle(M(p), hy * (0.013 + 0.012 * hash(i, 93)), { fill: i % 3 ? shade(look.petal, 0.55) : shade(look.petal, -0.3), alpha: 0.6 * later }); });
      g.line(range(54, (i) => { const a = (i / 54) * TAU; return [M(rim(a, 0.93)), M(rim(a + 0.015, 0.93 - 0.12 - 0.05 * hash(i, 94)))]; }), { stroke: shade(look.petal, -0.4), width: 0.9, alpha: 0.6 * later });
    }
    const early = 1 - smooth(f / 0.3), j1 = phase(s.join, 0.2, 0.75), j2 = phase(s.join, 0.3, 0.95), polar2 = inSac(0.5), eggAt = inSac(0.27, 0.05), helper = inSac(0.13, -0.075);
    if (early > 0) g.with({ alpha: early }, () => {
      const turnTo = Math.atan2(EX[1] * hy, EX[0] * hx), cell = (p, a, b, c, o = {}) => g.ellipse(M(p), a * hx, b * hy, { fill: g.radial(add(M(p), [-0.3, -0.3], b * hy), a * hx * 1.5, [[0, shade(c, 0.4)], [0.55, c], [1, shade(c, -0.3)]]), stroke: look.edge, width: 1.3, ...o }, turnTo);
      g.line([0, 1, 2, 3, 4, 7, 8, 9, 10].map((i) => { const e = SAC[(6 + i * 4) % 56]; return through([polar2, add(lerp2(polar2, e, 0.5), [0.02 * spread(i, 95), 0.03 * spread(i, 96)]), e], 4).map(M); }), { stroke: mix(look.water, look.ink, 0.35), width: 1.2, alpha: 0.34 }); range(60, (i) => { const e = SAC[Math.floor(56 * hash(i, 97))], q = lerp2(polar2, e, 0.3 + 0.62 * hash(i, 98)); if (Math.hypot(q[0] - inSac(0.655)[0], q[1] - inSac(0.655)[1]) < 0.12) return; g.circle(M(add(q, [0.012 * Math.sin(t * 0.7 + i), 0.012 * Math.cos(t * 0.6 + i)])), 0.008 * hy, { fill: look.water, alpha: 0.7 }); });
      for (const [q, w] of [[0.775, -0.108], [0.765, -0.036], [0.77, 0.037], [0.78, 0.108], [0.838, -0.07], [0.832, 0.002], [0.842, 0.072], [0.9, -0.034], [0.902, 0.036]]) ball(inSac(q, w), 0.039, mix(look.stem, look.water, 0.45)); // the small cells at the far end, a dozen or more in corn
      cell(inSac(0.12, 0.125), 0.1, 0.062, mix(look.stem, look.water, 0.35)); cell(helper, 0.105, 0.068, mix(mix(look.stem, look.water, 0.35), look.petal, 0.4 * smooth(s.join * 4)));
      for (const p of [inSac(0.055, 0.1), inSac(0.05, -0.06)]) g.line(range(4, (i) => [M(add(p, EY, (i - 1.5) * 0.016)), M(add(add(p, EY, (i - 1.5) * 0.024), EX, 0.045))]), { stroke: look.root, width: 1, alpha: 0.7 });
      if (j1 > 0.8) g.glow(M(eggAt), 0.4 * hy, look.coral, 0.55 * smooth((j1 - 0.8) / 0.2)); cell(eggAt, 0.15, 0.125, look.root); ball(inSac(0.3, 0.05), 0.06, mix(look.root, look.petal, 0.35));
      if (food > 0) g.glow(M(polar2), 0.55 * hy, look.petal, 0.55 * food); for (const d of [-1, 1]) ball(inSac(0.5 + 0.01 * d, 0.062 * d * (1 - 0.35 * j2)), 0.064, look.petal);
    });
    const plant = smooth((f - 0.1) / 0.8); if (f > 0.04) embryo(g, look, M, plant, smooth((f - 0.04) / 0.12), eggAt, (1 - smooth((px - 0.075) / 0.03)) * smooth((f - 0.82) / 0.18));
    // ---- the tube comes in under the skin, around the top and through the gap
    if (s.arrive > 0 && young > 0) { const q = upto(way, s.arrive), end = q[q.length - 1], W = 0.36, a = 1 - smooth(f / 0.3);
      g.with({ alpha: a }, () => { const burst = smooth(s.join * 5), D = along(way, s.arrive).dir, torn = [[0, -0.5], [0.4, -0.86], [0.34, -0.38], [0.8, -0.2], [0.42, 0.04], [0.7, 0.44], [0.24, 0.36], [0.26, 0.84], [0, 0.5]].map((v, i) => { const b = Math.PI * (i / 8 - 0.5), z = [lerp(0.5 * Math.cos(b), v[0], burst) * W, lerp(0.5 * Math.sin(b), v[1], burst) * W]; return add(add(end, D, z[0]), [-D[1], D[0]], z[1]); }), mouth = through(torn, 5); // the round tip, and what the burst leaves of it
        g.line(q.slice(1), { stroke: look.edge, thick: W + 0.07, cap: "butt" }).poly(mouth, { fill: look.edge, stroke: look.edge, thick: lerp(0.07, 0.045, burst) }).line(q, { stroke: look.petal, thick: W, cap: "butt" }).poly(mouth, { fill: look.petal }).ellipse(add(end, D, 0.06 * W), 0.13 * W, 0.36 * W, { fill: mix(shade(look.petal, -0.4), look.soil, 0.35), alpha: burst }, Math.atan2(D[1], D[0])).line(q.slice(1, -2).map((p) => add(p, [-0.05, -0.07])), { stroke: shade(look.petal, 0.6), thick: W * 0.22, alpha: 0.8 });
        if (burst > 0) range(30, (i) => { const b = i * 2.4, r = 0.135 * Math.sqrt((i + 1) / 30) * burst; g.circle(M(add(inSac(0.15, -0.09), [Math.cos(b), Math.sin(b)], r)), (0.005 + 0.008 * hash(i, 86)) * hy, { fill: shade(look.petal, 0.3), alpha: 0.85 }); });
        const paths = [[helper, inSac(0.2, -0.02), inSac(0.3, 0.05)], [helper, inSac(0.3, -0.16), inSac(0.5, -0.005)]].map((p) => through(p.map(M), 8));
        paths.forEach((p, i) => { const j = [j1, j2][i], from = along(way, clamp(s.arrive - 0.03 - 0.075 * i)).p, start = smooth(s.join * 6), z = j > 0 ? along(p, j).p : [lerp(from[0], p[0][0], start), lerp(from[1], p[0][1], start)]; if (j > 0) g.line(upto(p, j), { stroke: look.coral, width: 2, dash: [2, 6], cap: "round", alpha: 0.9 }); const R = 0.037 * hy; if (s.arrive > 0.1 + 0.075 * i) g.glow(z, R * 3, look.coral, 0.5).circle(z, R, { fill: g.radial(add(z, [-0.4, -0.35], R), R * 1.6, [[0, shade(look.coral, 0.5)], [0.5, look.coral], [1, shade(look.coral, -0.3)]]), stroke: look.edge, width: 1.3 }); }); });
    }
  }));
  const a = fine * smooth((s.arrive - 0.7) / 0.3) * (1 - smooth(f / 0.3)); if (a <= 0) return;
  g.label("egg", inKernel(k, f, inSac(0.29, 0.32)), { anchor: "end", size: 27, serif: true, italic: true, color: look.edge, alpha: a, halo: shade(pulp, 0.06) }); if (s.join > 0.6) g.label("food cell", inKernel(k, f, inSac(0.66, 0)), { size: 27, serif: true, italic: true, color: look.ink, alpha: a * smooth(s.join * 3 - 2) });
}
const lerp2 = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
/** The plant to be: its shoot, wrapped in folded leaves, points at the crown, its root at the cob, and a pale shield draws food for both. */
function embryo(g, look, M, k, a, from, named = 0) {
  const c = lerp2(from, [-0.2, -0.47], k), z = lerp(0.09, 1, k), rot = lerp(0.5, -0.05, k), P = ([u, v]) => M(add(c, turn([u * 0.67 * z, v * 0.38 * z], rot))), shape = (pts, o, n = 6) => g.poly(through(pts, n, true).map(P), { stroke: look.edge, width: 1.3, ...o }), pale = look.root, shoot = mix(look.stem, look.root, 0.3);
  g.with({ alpha: a }, () => {
    shape([[-1, 0.1], [-0.8, -0.6], [-0.2, -0.9], [0.5, -0.86], [1, -0.4], [1.05, 0.15], [0.62, 0.72], [-0.1, 0.95], [-0.72, 0.72]], { fill: g.linear(P([-0.4, -1]), P([0.3, 1]), [[0, shade(pale, 0.4)], [0.5, pale], [1, shade(pale, -0.22)]]) });
    shape([[-0.02, -0.38], [-0.4, -0.42], [-0.78, -0.28], [-0.88, -0.05], [-0.76, 0.16], [-0.38, 0.24], [-0.02, 0.2]], { fill: shade(pale, 0.16) }); shape([[-0.1, -0.22], [-0.42, -0.25], [-0.68, -0.13], [-0.72, -0.05], [-0.64, 0.05], [-0.4, 0.1], [-0.1, 0.06]], { fill: g.linear(P([-0.1, 0]), P([-0.72, 0]), [[0, pale], [1, mix(pale, look.coral, 0.75)]]) });
    for (const [w, l, d] of [[0.4, 0.9, 0], [0.29, 0.76, 0.1], [0.19, 0.6, 0.2], [0.1, 0.42, 0.34]]) shape([[-0.08, -0.12 - w], [l * 0.45, -0.18 - w * 0.95], [l * 0.85, -0.24 - w * 0.4], [l, -0.24], [l * 0.85, -0.2 + w * 0.34], [l * 0.45, -0.1 + w * 0.8], [-0.08, -0.06 + w * 0.8]], { fill: g.linear(P([-0.1, 0]), P([l, -0.2]), [[0, shade(shoot, 0.24 - d)], [0.7, shade(shoot, 0.12 - d)], [1, mix(shoot, look.coral, 0.6)]]) }, 5);
    const [p0, p1] = [P([0, 0]), P([1, 0])], lie = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]); for (const [text, u, v] of [["root", -0.47, 0.49], ["shoot", 0.46, 0.47]]) g.type(text, P([u, v]), 1.08, { italic: true, fill: look.edge, rot: lie, alpha: named }); // each name lies along its part
  });
}
