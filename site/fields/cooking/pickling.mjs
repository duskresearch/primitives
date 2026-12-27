import { P, TAU, add, clamp, hash, lerp, phase, polar, range, spread, turn } from "../../engine/math.mjs";
import { alpha, mix, ramp, shade } from "../../engine/color.mjs";
import { bubbles, cells, cucumber, dill, jar, keeper, shelf } from "./parts.mjs";

// Vinegar walks into a cucumber from the outside. How far it has got is worked out from the diffusion equation for a long round thing:
// c = 1 - 2 sum J0(a q) / (a J1(a)) exp(-a a time / radius squared). Twice the radius needs four times the time. 4.5 units to the millimeter.
const bessel = (n, x) => { let s = 0; for (let i = 0; i < 60; i++) { const a = ((i + 0.5) / 60) * Math.PI; s += Math.cos(n * a - x * Math.sin(a)); } return s / 60; };
const ROOTS = [2.4048, 5.5201, 8.6537, 11.7915, 14.9309, 18.0711, 21.2116, 24.3525, 27.4935, 30.6346], Q = 40;
const TABLE = ROOTS.map((a) => range(Q + 1, (i) => (2 * bessel(0, (a * i) / Q)) / (a * bessel(1, a))));
/** How sour each depth is, 0 to 1. q: 0 middle, 1 skin. */
const soaked = (time) => { const e = ROOTS.map((a) => Math.exp(-a * a * time)), at = range(Q + 1, (i) => clamp(1 - TABLE.reduce((s, row, k) => s + row[i] * e[k], 0)) * clamp(time / 0.004)); return (q) => { const x = clamp(q) * Q, i = Math.min(Q - 1, Math.floor(x)); return lerp(at[i], at[i + 1], x - i); }; };
const STOPS = 0.4; // sour enough to stop a microbe: a share of the way from fresh to fully pickled
const R0 = 40, LONG = 240, SEAT = [-31, -276], OUT = [252, -250], K = 1 / 50, GERM = [1.5, -2];
const fleshAt = (look, c) => ramp([mix(look.leaf, look.white, 0.76), mix(mix(look.leaf, look.butter, 0.5), look.white, 0.25), mix(mix(look.leaf, look.butter, 0.62), look.yolk, 0.14)], c), skinAt = (look, c) => mix(shade(look.leaf, -0.18), mix(look.leaf, look.butter, 0.34), c);
const LIE = -0.55 * Math.sin(Math.PI * 0.86), hero = add(OUT, turn([GERM[0], GERM[1] * Math.sin((80 * Math.PI) / 180)], LIE)), micro = (cx, cy, w, h) => [hero[0] + (cx - w / 2) * K, hero[1] + (cy - h / 2) * K, w * K, h * K];
const CELLS = cells([-90, -90, 90, 90], { gap: 6.6, wall: 0.55, uneven: 0.75, seed: 9 }).map((c) => ({ ...c, d: Math.hypot(...c.at), h: hash(Math.round(c.at[0] * 7 + c.at[1] * 13), 3) }));
const DOTS = range(620, (i) => ({ d: Math.sqrt(i + 0.6) * 3.35, a: i * 2.39996 + 0.3 * spread(i, 5), h: hash(i, 6) }));
const GERMS = [[...GERM], [-15, 9], [17, 12], [-9, -19], [21, -17], [1, 27], [-31, -8], [35, 6], [-24, 33], [14, -37], [46, -20], [-46, 20], [30, 40], [-34, -38], [2, 55], [58, 22], [-62, -14], [18, -61]];

/** The cut face of a cucumber: skin, cells, three seed chambers, and the acid on its way in. Middle at [0, 0]. */
function face(g, look, r, sour, { px, dots = 1, germs = 0, t = 0, view, hide = false }) {
  const near = (p, m) => !view || (p[0] > view[0] - m && p[0] < view[2] + m && p[1] > view[1] - m && p[1] < view[3] + m), skin = skinAt(look, sour(0.98)), w = 2.6, k = r - w, fine = phase(px * 6.6, 10, 24);
  g.circle([0, 0], r, { fill: g.linear([-r, -r], [r, r], [[0, shade(skin, 0.12)], [0.5, skin], [1, shade(skin, -0.35)]]), stroke: look.edge, width: 1.5 });
  g.circle([0, 0], k, { fill: g.radial([0, 0], k, range(17, (i) => [i / 16, fleshAt(look, sour((i / 16) * 0.97))])) });
  if (fine > 0) g.with({ alpha: fine }, () => { g.circle([0, 0], k, { fill: g.radial([0, 0], k, range(17, (i) => [i / 16, shade(fleshAt(look, sour((i / 16) * 0.97)), -0.2)])) }); for (const c of CELLS) if (c.d < k - 2.6 && near(c.at, 9)) g.poly(c.shape, { fill: shade(fleshAt(look, sour(c.d / r)), 0.16 * c.h - 0.02 + (c.d > r * 0.6 ? 0.05 : 0.12)) }); });
  g.circle([0, 0], k, { stroke: shade(skin, 0.28), thick: 1.3, alpha: 0.8 });
  for (let i = 0; i < 12; i++) { const p = polar(r * 0.77, (i / 12) * TAU + 0.2); if (near(p, 4)) g.circle(p, 0.034 * r, { fill: shade(fleshAt(look, sour(0.77)), -0.14) }); }
  // three chambers, each with its seeds in two rows, pointed ends toward the wall between them
  for (let j = 0; j < 3; j++) { const a = -Math.PI / 2 + (j * TAU) / 3 + 0.35, m = fleshAt(look, sour(0.35)); g.with({ rot: a }, () => {
    const lobe = [[0.07, 0], [0.16, -0.17], [0.33, -0.31], [0.52, -0.31], [0.6, -0.14], [0.56, 0], [0.6, 0.14], [0.52, 0.31], [0.33, 0.31], [0.16, 0.17]].map((p) => [p[0] * r, p[1] * r]);
    g.poly(round(lobe), { fill: shade(m, -0.1), alpha: 0.55, stroke: shade(m, -0.34), width: 0.9 }); g.line([[0.07 * r, 0], [0.55 * r, 0]], { stroke: shade(m, 0.2), thick: 0.035 * r, alpha: 0.8 });
    for (const e of [-1, 1]) for (let i = 0; i < 4; i++) { const q = i / 3, c = [lerp(0.2, 0.52, q) * r, e * lerp(0.075, 0.2, Math.sin(q * 2.2)) * r], s = 0.066 * r; g.with({ at: c, rot: e * lerp(1.0, 0.75, q) }, () => g.poly(range(18, (n) => { const b = (n / 18) * TAU; return [s * 1.35 * Math.cos(b), s * 0.56 * Math.sin(b) * (1 - 0.35 * Math.cos(b))]; }), { fill: mix(look.white, m, 0.16), stroke: shade(m, -0.5), width: 1 }).line([[-s * 0.8, 0], [s * 0.7, 0]], { stroke: shade(m, -0.2), width: 0.8, alpha: 0.6 })); } }); }
  if (dots > 0) for (const o of DOTS) { const q = o.d / r; if (q > 0.93) break; const u = phase((sour(q) - 0.06 - 0.8 * o.h) / 0.16, 0, 1); if (u <= 0) continue; const d = lerp(r - 1.4, o.d, u), p = polar(d, o.a + 0.03 * Math.sin(t * 0.8 + o.h * 20)); if (near(p, 2)) g.circle(p, 0.92 * dots * Math.min(1, u * 3), { fill: look.yolk, stroke: shade(look.crust, -0.2), width: 0.8 }); }
  if (germs > 0) GERMS.forEach((p, i) => { if (!i && hide) return; const d = Math.hypot(...p); if (d > r * 0.86 - 3 || !near(p, 9)) return; const life = 1 - phase(sour(d / r), STOPS - 0.13, STOPS + 0.13), fit = clamp((r * 0.86 - 3 - d) / 3) * germs; germ(g, look, { at: p, s: K * (i ? 0.92 : 1) * fit, rot: i ? 3 * hash(i, 8) : 0.12 - LIE, life, t, seed: i }); });
}
const round = (pts) => pts.flatMap((p, i) => { const a = pts[(i + pts.length - 1) % pts.length], b = pts[(i + 1) % pts.length]; return range(6, (j) => { const t = j / 5, m = P(a, p, 0.5), n = P(p, b, 0.5); return P(P(m, p, t), P(p, n, t), t); }); });
/** A microbe. Its own units: 170 is half its width. */
function germ(g, look, { at = [0, 0], s = 1, rot = 0, life = 1, t = 0, seed = 0, close = 0, load = 0 }) {
  const r = 170, L = 230, b = mix(mix(look.leaf, look.iron, 0.42), shade(look.leaf, 0.06), life), dent = 1 - life, out = (d) => range(72, (i) => { const a = (i / 72) * TAU, k = 1 - (1 - close) * dent * (0.1 + 0.1 * Math.sin(a * 5 + seed)); return [(r + d) * Math.cos(a) * k + Math.sign(Math.cos(a)) * L, (r + d) * Math.sin(a) * k]; });
  g.with({ at, rot: rot + 0.05 * life * (1 - close) * Math.sin(t * 1.6 + seed), scale: s }, () => {
    for (const e of [-0.5, 0, 0.5]) g.line(range(22, (i) => [-L - r * 0.9 - i * 17, e * r + 34 * Math.sin(i * 0.6 - t * 4 * 1 + e * 3) * Math.min(1, i / 5) * (0.35 + 0.65 * life)]), { stroke: shade(b, -0.42), thick: 9, cap: "round" });
    g.poly(out(18), { fill: shade(b, -0.45) }).poly(out(9), { fill: mix(b, look.white, 0.35) }).poly(out(-10), { fill: g.radial([0, 0], L + r, [[0, shade(b, 0.46)], [0.6, shade(b, 0.2)], [1, shade(b, -0.08)]], [-90, -70]) });
    if (load > 0) g.poly(out(-10), { fill: look.yolk, alpha: 0.2 * load });
    g.line(range(110, (i) => { const u = i / 109; return [(u - 0.5) * 390 + 30 * Math.sin(i * 0.8 + seed), 62 * Math.sin(i * 0.43 + seed) * Math.sin(u * Math.PI) ** 0.5]; }), { stroke: shade(b, -0.36), thick: 9, alpha: 0.75, cap: "round" });
    if (close < 1) g.line([[-L - 20, -r * 0.6], [L * 0.2, -r * 0.63]], { stroke: shade(look.white, 0.7), thick: 24, alpha: 0.7 * life * (1 - close), cap: "round" });
  });
}
// ---- Inside one microbe. Whole vinegar comes through the skin, breaks in two, and the sour half has to be pumped out again.
const HOLD = range(40, (i) => { const a = i * 2.39996, q = Math.sqrt((i + 0.5) / 40); return [330 * q * Math.cos(a) + 12 * spread(i, 41), 128 * q * Math.sin(a) + 10 * spread(i, 42)]; }), GATES = [-255, -85, 85, 255], PUMPS = [-170, 0, 170];
const part = (look) => ({ stroke: look.edge, width: 1.2 });
const sourBit = (g, look, c, k = 1) => { g.circle(c, 14 * k, { fill: g.radial(c, 14 * k, [[0, shade(look.yolk, 0.55)], [0.5, look.yolk], [1, mix(look.yolk, look.crust, 0.35)]], add(c, [-5 * k, -5 * k])), ...part(look) }); };
const restBit = (g, look, c, a, k = 1) => { const f = add(c, polar(17 * k, a)); g.circle(f, 11 * k, { fill: shade(look.white, 0.2), ...part(look) }).circle(c, 14 * k, { fill: look.white, ...part(look) }).circle(add(c, [-4 * k, -5 * k]), 4 * k, { fill: shade(look.white, 0.8) }); };
function insideGerm(g, look, s, t, show) {
  g.with({ alpha: show, rot: 0.12 }, () => {
    const rim = (d, n) => range(n, (i) => { const per = 4 * 230 + TAU * (170 + d), u = (i / n) * per, h = 460, c = Math.PI * (170 + d); if (u < h) return { p: [-230 + u, 170 + d], a: Math.PI }; if (u < h + c) { const a = Math.PI / 2 - (u - h) / (170 + d); return { p: [230 + (170 + d) * Math.cos(a), (170 + d) * Math.sin(a)], a: a + Math.PI / 2 }; } if (u < 2 * h + c) return { p: [230 - (u - h - c), -170 - d], a: 0 }; const a = -Math.PI / 2 - (u - 2 * h - c) / (170 + d); return { p: [-230 + (170 + d) * Math.cos(a), (170 + d) * Math.sin(a)], a: a + Math.PI / 2 }; });
    for (const q of rim(13, 132)) keeper(g, look, { at: q.p, rot: q.a, size: 6.4, t: t * 0.5 }); for (const q of rim(-19, 122)) keeper(g, look, { at: q.p, rot: q.a + Math.PI, size: 6.4, t: t * 0.5 });
    const n = 40 * s.load, sway = (p, i) => add(p, [6 * Math.sin(t * 0.9 + i * 2), 6 * Math.cos(t * 0.8 + i)]);
    for (let i = 0; i < 40; i++) { const k = clamp(n - i); if (k > 0) { if (i % 2) sourBit(g, look, sway(HOLD[i], i), k); else restBit(g, look, sway(HOLD[i], i), i, k); } }
    // coming in: up through the lower skin
    for (let j = 0; j < 8; j++) { const x = GATES[j % 4] + 26 * spread(j, 43), u = (t * 0.085 + j * 0.375 + 0.06 * hash(j, 44)) % 1, a = -Math.PI / 2 + 0.5 * Math.sin(t * 0.7 + j), y = lerp(560, 96, clamp(u / 0.62)), c = [x + 10 * Math.sin(u * 16 + j), y], v = phase(u, 0.64, 1), i1 = (j * 2 + 1) % 14, i0 = (j * 2) % 14, bit = add(c, polar(26, a));
      restBit(g, look, P(c, sway(HOLD[i0], i0), v), lerp(a + Math.PI, i0, v)); sourBit(g, look, P(bit, sway(HOLD[i1], i1), v)); }
    // going out: one at a time, through the pumps in the upper skin
    PUMPS.forEach((x, j) => { const u = (t * 0.17 + j / 3) % 1, i = 1 + 2 * j, from = sway(HOLD[i], i), door = [x, -96], y = lerp(-96, -620, phase(u, 0.4, 1) ** 1.4), c = u < 0.4 ? P(from, door, phase(u, 0, 0.4)) : [x, y], grip = Math.sin(clamp((u - 0.32) / 0.3) * Math.PI);
      for (const e of [-1, 1]) g.poly(round([[x + e * (46 - 6 * grip), -128], [x + e * (17 - 3 * grip), -138], [x + e * (19 - 2 * grip), -170], [x + e * (17 + 5 * grip), -204], [x + e * (44 + 4 * grip), -214], [x + e * 52, -170]]), { fill: g.linear([x - 52, 0], [x + 52, 0], [[0, shade(look.copper, 0.3)], [0.5, look.copper], [1, shade(look.copper, -0.3)]]), ...part(look) });
      if (s.load > 0.05) sourBit(g, look, c, clamp(s.load * 5)); });
  });
}
/** A cucumber with its cut end toward us. dir: which way its body runs on the page. lean: 0 side on, 90 end on. */
function cuke(g, look, { at: c, r = R0, long = LONG, dir = Math.PI / 2, lean = 24, c1 = 0, end, shadow = 0, only }) {
  const S = Math.sin((lean * Math.PI) / 180), far = long * Math.cos((lean * Math.PI) / 180), skin = skinAt(look, c1);
  g.with({ at: c, rot: dir - Math.PI / 2 }, () => {
    const turned = Math.cos((lean * Math.PI) / 180), cap = lerp(r * 0.9, r, S), bulge = 1 + 0.04 * turned, tail = 1 - 0.04 * turned, side = (e) => range(13, (i) => { const u = i / 12; return [e * r * ((1 - u) * (1 - 2 * u) + 4 * u * (1 - u) * bulge + u * (2 * u - 1) * tail), far * u]; }), hull = [...side(-1), ...range(47, (i) => { const a = Math.PI - ((i + 1) / 48) * Math.PI; return [r * tail * Math.cos(a), far + cap * Math.sin(a)]; }), ...side(1).reverse(), ...range(47, (i) => { const a = -((i + 1) / 48) * Math.PI; return [r * Math.cos(a), r * S * Math.sin(a)]; })];
    if (shadow) g.poly(hull.map((p) => add(p, turn([13, 17], Math.PI / 2 - dir))), { fill: mix(look.ground, look.shadow, 0.27), alpha: shadow }); if (only) return;
    g.poly(hull, { fill: g.linear([-r, 0], [r, 0], [[0, shade(skin, 0.06)], [0.22, shade(skin, 0.32)], [0.55, skin], [1, shade(skin, -0.42)]]), stroke: look.edge, width: 1.4 });
    g.with({ clip: hull }, () => { for (let i = 0; i < 5; i++) g.line(range(12, (j) => [r * (-0.72 + i * 0.36) * (1 - (j / 11) ** 5 * 0.5), lerp(r * S, far + cap, j / 11)]), { stroke: shade(skin, 0.4), thick: 2.6, alpha: 0.38, dash: [34, 9, 12, 9] }); for (let i = 0; i < 30; i++) { const p = [r * 0.86 * spread(i, 51), far * hash(i, 52) + Math.sqrt(1 - (0.86 * spread(i, 51)) ** 2) * r * S]; g.ellipse(p, 2.5, 2.5 * lerp(0.35, 1, turned), { fill: shade(skin, 0.42), stroke: shade(skin, -0.4), width: 0.7 }); } });
    g.with({ scale: [1, S], rot: 0 }, () => end(1));
  });
}
/** A pickle fork. The tips of its two tines are at c and its handle runs off along rot. dark: only its shadow, that strong. */
function fork(g, look, c, rot, dark) {
  const both = (l) => [...l, ...[...l].reverse().map(([x, y]) => [x, -y])], steel = round([...both([[0, -5.6], [12, -6.8], [26, -6.6], [35, -5], [44, -2.7], [98, -2.5], [100, -2.5]]), [2, 4], [12, 3.7], [26, 3.5], [32, 1.8], [33, 0], [32, -1.8], [26, -3.5], [12, -3.7], [2, -4]]), wood = round(both([[106, -4.4], [128, -6.6], [180, -7], [250, -8.6], [286, -8], [300, -3]])), ring = both([[95, -4], [109, -5]]);
  g.with({ at: c, rot }, () => {
    if (dark !== undefined) { for (const p of [steel, ring, wood]) g.poly(p, { fill: mix(look.ground, look.shadow, 0.27), alpha: dark }); return; }
    const metal = mix(look.iron, look.white, 0.62); g.poly(steel, { fill: g.linear([0, -6], [0, 6], [[0, shade(metal, 0.3)], [0.4, shade(metal, 0.5)], [0.6, metal], [1, shade(metal, -0.35)]]), stroke: look.edge, width: 1.2 });
    g.poly(wood, { fill: g.linear([0, -8], [0, 8], [[0, shade(look.wood, 0.12)], [0.3, shade(look.wood, 0.42)], [0.6, look.wood], [1, shade(look.wood, -0.35)]]), stroke: look.edge, width: 1.3 }).line([[[124, 1], [210, 2.4], [290, 2]], [[140, -2.6], [230, -3.4], [282, -3]]], { stroke: shade(look.wood, -0.45), width: 0.8, alpha: 0.5 });
    g.poly(ring, { fill: g.linear([0, -5], [0, 5], [[0, shade(look.butter, 0.4)], [0.5, look.butter], [1, shade(look.butter, -0.4)]]), stroke: look.edge, width: 1.1 });
  });
}
const lift = (u) => { const a = phase(u, 0, 0.36), b = phase(u, 0.2, 0.74), up = [SEAT[0], lerp(SEAT[1], -640, a)]; return { at: P(up, P([150, -760], OUT, b), b), lean: lerp(24, 80, phase(u, 0.5, 1)), dir: Math.PI / 2 - 0.55 * Math.sin(phase(u, 0.35, 1) * Math.PI * 0.86) }; };
const SLICE = { frame: [178, -300, 150, 132], tall: [200, -304, 104, 150] };
export default {
  ask: "Why do cucumbers keep for months in vinegar?",
  live: true, still: 1.6,
  opening: { full: 1, pour: 0, up: 0, time: 0.02, near: 0, load: 0, germs: 0, life: 1, r: R0, lid: 0 },
  frame: [-250, -470, 800, 520], tall: [-180, -520, 360, 620],
  title: { at: "r", room: [0, 0, 1, 1], set: { full: 0.36, pour: 1, time: 0 }, frame: [-236, -462, 832, 520], tall: [-164, -462, 336, 506] },
  beats: [
    { say: "Pour vinegar over fresh cucumbers until it covers them. It is water with a little acid in it, about 5 parts in a hundred.", at: "r", set: { full: 0.74, pour: 1, time: 0 }, room: [0, 0, 0.72, 1], frame: [-190, -470, 380, 350], tall: [-160, -520, 320, 520] },
    { say: "Lift one out early and cut it across. The acid, in orange, has only reached the rim. The middle is still fresh.", at: "r", set: { up: 1, time: 0.022 }, ...SLICE },
    { say: "Microbes can live in that fresh middle. They are drawn here more than a thousand times too big.", at: "r", set: { up: 1, time: 0.026, germs: 1 }, frame: [192, -297, 122, 104], tall: [206, -300, 92, 132] },
    { say: "Where the acid reaches a microbe, the microbe stops.", size: "l", at: "l", set: { up: 1, time: 0.1, germs: 1 }, frame: [214, -286, 76, 74], tall: [210, -300, 84, 126] },
    { say: "Here is one of them up close. The acid in vinegar comes as two parts that travel together, an orange one and a white one. As a pair they slip straight through its skin.", at: "bl", flood: "clear", set: { up: 1, time: 0.32, germs: 1, near: 1, load: 0.35 }, room: [0, 0, 1, 1], frame: micro(-130, 176, 540, 338), tall: micro(-90, 160, 380, 560) },
    { say: "Inside, the pair breaks apart. The orange part is what makes things sour. On its own it can't get back through the skin.", at: "br", flood: "clear", set: { up: 1, time: 0.32, germs: 1, near: 1, load: 0.6 }, room: [0, 0, 1, 1], frame: micro(150, 90, 640, 400), tall: micro(0, 90, 360, 560) },
    { say: "The microbe has pumps that push the sour parts out one by one, and more keep coming in. All its energy goes into pumping. None is left for growing.", at: "bl", flood: "clear", set: { up: 1, time: 0.32, germs: 1, near: 1, load: 1, life: 0.35 }, room: [0, 0, 1, 1], frame: micro(-10, 20, 1080, 675), tall: micro(0, 90, 560, 960) },
    { say: "Give the acid time to reach the middle, and it is sour all the way through. Most microbes in there can do nothing but pump. They never grow, and the cucumber keeps.", at: "r", set: { up: 1, time: 1, germs: 1, lid: 1, life: 0.35 }, room: [0, 0, 0.62, 1], frame: [-10, -470, 330, 330], tall: [88, -430, 224, 330] },
  ],
  play: { say: "Fat or thin, each cucumber here has had the same time in the vinegar. Drag the edge to find the fattest one where every microbe has stopped.", at: "r", set: { up: 1, time: 0.15, germs: 1, r: 64, life: 1 }, frame: [120, -360, 250, 232], tall: [158, -360, 188, 240] },
  handles: [{ key: "r", min: 15, max: 84, label: "Half the width of the cucumber", from: 9, at: (s) => add(OUT, polar(s.r, -0.6)), value: (s) => { const c = soaked((s.time * R0 * R0) / (s.r * s.r))(0.04); return `${Math.round((s.r * 2) / 4.5)} millimeters across. ${c > STOPS + 0.1 ? "The acid has reached the middle, and every microbe has stopped" : c > STOPS - 0.1 ? "The microbes in the middle are close to stopping" : "Microbes are still growing in the fresh middle"}`; } }],
  strip: [1, 2, 4, 7],
  draw(g, s, env) {
    const { look, view, tall } = env, t = env.t ?? 0, [x0, y0, x1, y1] = view, wide = x1 - x0, px = 1 / g.px, inside = phase(px * K, 0.25, 0.62) * phase(s.near, 0.05, 0.7), sour = soaked((s.time * R0 * R0) / (s.r * s.r)), jarSour = soaked(s.time), mean = jarSour(0.72), tone = mix(look.clear, look.butter, 0.12 + 0.12 * mean);
    if (wide > 60) {
      shelf(g, look, { x0: -900, x1: 1400, y: 0, thick: 30, brackets: 4 });
      const level = lerp(24, 338, s.full), at = [0, 0], fell = phase(1 - s.pour, 0, 1);
      if (x0 < 200) {
        jar(g, look, { at, part: "shadow" }); jar(g, look, { at, part: "back", level, color: tone, fill: 0.8, t });
        const back = (x, h, rot) => dill(g, look, { at: [x, -16], h, rot, s: 1, color: mix(look.leaf, look.butter, 0.25 * mean) }); back(-96, 318, 0.04); back(88, 330, -0.06); back(8, 336, 0.03);
        const one = (x, y, r, long, k) => cuke(g, look, { at: [x, y], r, long, c1: mean, dir: Math.PI / 2 + k, end: () => face(g, look, r, jarSour, { px, dots: 0 }) });
        one(-72, -302, 33, 236, 0.02); one(60, -292, 35, 232, -0.02);
        const spice = (a, b) => { for (let i = a; i < b; i++) { const p = [112 * spread(i, 61), -14 - 10 * hash(i, 62)]; g.circle(p, i % 3 ? 4.2 : 6, { fill: i % 3 ? look.butter : shade(look.iron, 0.1), stroke: look.edge, width: 0.9 }); } }; spice(0, 26);
        if (s.up <= 0.37) lifted(); one(-98, -250, 31, 196, 0.03); one(28, -246, 36, 196, -0.01); one(97, -262, 32, 210, -0.03); spice(26, 60);
        garlic(g, look, [-50, -32], 0.5); garlic(g, look, [66, -26], -1.0);
        const body = [[-131, -level], [131, -level], [131, -34], [112, -9], [-112, -9], [-131, -34]]; g.poly(body, { fill: tone, alpha: 0.42 }); g.ellipse([0, -level], 124, 13, { fill: mix(tone, look.white, 0.45), alpha: 0.4, stroke: shade(tone, -0.35), width: 1 });
        // the stream: it comes from above the page, and when the pouring stops its tail falls into the jar
        if (s.pour > 0) { const yTop = lerp(-1100, -level, fell), side = (e) => range(40, (i) => { const y = lerp(yTop, -level + 3, i / 39); return [16 + e * (lerp(13, 8, i / 39) + 1.4 * Math.sin(y * 0.045 + t * 9 + e)), y]; }); const end = side(1).at(-1), tip = side(-1).at(-1); g.poly([...side(-1), ...range(9, (i) => { const u = (i + 1) / 10; return [lerp(tip[0], end[0], u), end[1] + 4 * Math.sin(u * Math.PI)]; }), ...side(1).reverse()], { fill: g.linear([4, 0], [28, 0], [[0, shade(tone, 0.15)], [0.35, shade(tone, 0.55)], [1, shade(tone, -0.2)]]) }).line([side(-1), side(1)], { stroke: shade(tone, -0.6), width: 1.2 }); const k = s.pour; g.ellipse([16, -level + 2], 34 * k, 6 * k, { stroke: shade(tone, -0.4), width: 1.1 }).ellipse([16, -level + 2], (52 + 8 * Math.sin(t * 5)) * k, 9 * k, { stroke: shade(tone, -0.4), width: 0.8, alpha: 0.6 }); bubbles(g, look, { box: [-18, -level + 6, 50, -level + 130], n: 16, r: 5 * k, t, speed: 0.7 }); }
        jar(g, look, { at, part: "front", lid: s.lid }); if (s.up > 0.37) lifted(); // once it is clear of the rim it is on our side of the glass
      } else lifted();
      // what is left on the shelf
      const spare = tall ? 346 : 308; if (!s.up) cucumber(g, look, { at: [spare, -37], long: 236, r: 36, rot: 0, shadow: [16, 14] }); else if (x0 < 200) cucumber(g, look, { at: [spare + 700 * phase(s.up, 0, 0.5), -37], long: 236, r: 36, shadow: [16, 14] });
    } else lifted();
    function lifted() { const l = lift(s.up), hide = s.near > 0, v = s.up > 0.98 && wide < 260 ? [-1, -1, 1, 1].map((e, i) => (i % 2 ? (y0 + y1) / 2 - l.at[1] : (x0 + x1) / 2 - l.at[0]) + e * (Math.hypot(wide, y1 - y0) / 2 + 12)) : null, r = lerp(37, s.r, phase(s.up, 0.2, 0.7)); const inFace = Math.max(...[x0, x1].flatMap((x) => [y0, y1].map((y) => Math.hypot(x - l.at[0], y - l.at[1])))) < r * 0.94; if (!inFace) { const dark = phase(s.up, 0.6, 1);
        if (s.up > 0.45) { // a fork comes in and holds it up: from the side, or from below where the page is narrow
          const far = LONG * Math.cos((l.lean * Math.PI) / 180), way = tall ? 1.28 : 0.5, tips = add(add(l.at, turn(tall ? [r * 0.22, far + r * 0.96] : [r * 0.98, far * 0.55], l.dir - Math.PI / 2)), polar(460 * (1 - phase(s.up, 0.5, 0.88)) - 12, way)); fork(g, look, add(tips, [13, 17]), way, dark); cuke(g, look, { ...l, r, long: LONG, shadow: dark, only: true }); fork(g, look, tips, way); }
        cuke(g, look, { ...l, r, long: LONG, c1: mean, end: () => face(g, look, r, s.up > 0 ? sour : jarSour, { px, t, view: v, dots: phase(s.up, 0.3, 0.9) * phase(wide, 24, 60), germs: s.germs, hide }) }); } else g.with({ at: l.at, rot: l.dir - Math.PI / 2, scale: [1, Math.sin((l.lean * Math.PI) / 180)] }, () => face(g, look, r, sour, { px, t, view: v, dots: phase(s.up, 0.3, 0.9) * phase(wide, 24, 60), germs: s.germs, hide })); }
    if (s.near > 0) { if (inside > 0) g.flood(look.clear, { alpha: 0.72 * inside }); g.with({ at: hero, scale: K }, () => { if (inside > 0) for (let i = 0; i < 14; i++) { const p = [760 * spread(i, 71) + 14 * Math.sin(t * 0.4 + i), 430 * Math.sign(spread(i, 72)) * (0.72 + 0.6 * hash(i, 73))], a = i + t * 0.2; g.with({ alpha: inside }, () => { restBit(g, look, p, a + Math.PI); sourBit(g, look, add(p, polar(26, a))); }); } germ(g, look, { rot: 0.12, life: lerp(1 - phase(sour(Math.hypot(...GERM) / s.r), STOPS - 0.13, STOPS + 0.13), s.life, inside), t, close: inside, load: s.load }); if (inside > 0) insideGerm(g, look, s, t, inside); }); }
    if (env.hands) { const y = OUT[1] - s.r - 12; g.dim([OUT[0] - s.r, y], [OUT[0] + s.r, y], `${Math.round((s.r * 2) / 4.5)} mm across`, { size: 17, above: true, bold: true }); }
  },
  notes: {
    answer: "Vinegar soaks into a cucumber until even the middle is sour. Its acid slips through the skin of any microbe there and breaks in two inside. One part, the sour one, cannot get back out by itself. The microbe spends its energy pumping it out and has none left to grow, so the cucumber keeps in the refrigerator.",
    meet: [["Barrel pickles", "Many of them never meet vinegar. They sit in salt water, and microbes on the cucumbers make the acid."], ["Ketchup", "It keeps well after opening because it is full of vinegar, sugar and salt."], ["Pickled eggs", "They are dense and thick, so the acid takes its time to reach the yolk. They belong in the refrigerator while it does, and after."], ["Thin slices", "Half as thick takes about a quarter of the time. Sliced onions turn sour while you cook the rest of dinner."]],
    number: ["pH 4.6", "The line food makers use. In food more sour than this, the microbe that causes botulism cannot grow. Cucumbers start above it and pickles end below it."],
    wrong: ["A coat of vinegar is enough.", "A sour outside protects only the outside. The acid has to reach the middle. Even then the jar belongs in the refrigerator. To keep one on a shelf, follow a tested canning recipe."],
    about: { name: "Pickling", wiki: "https://en.wikipedia.org/wiki/Pickling" }, see: ["cooking/fermentation", "chemistry/ph", "cells/cell-membrane", "cooking/salting"],
  },
};
/** A clove of garlic. */
function garlic(g, look, c, rot) { g.with({ at: c, rot }, () => { g.poly(round([[0, -26], [15, -12], [17, 10], [0, 18], [-15, 12], [-13, -10]]), { fill: g.linear([-15, -15], [16, 16], [[0, shade(look.white, 0.5)], [1, mix(look.white, look.dough, 0.7)]]), stroke: look.edge, width: 1.1 }).line([[2, -20], [7, -4], [5, 14]], { stroke: shade(look.dough, -0.3), width: 0.9 }); }); }
