import { TAU, add, clamp, hash, lerp, phase, polar, range, rad, smooth, spread, through, turn } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { antibody, germ, germKnobs, near, track, wax } from "./parts.mjs";

// The loose points of a germ go in, and the one white cell that fits them makes copies of itself.
// The second meeting is computed: germs double once a day, cells that fit double twice a day once they have woken up.
// Waking takes 3 days for a lone cell and about 1 day for a crowd that has met the shape before. 64 cells make enough antibodies.
const NEED = 6, lag = (L) => 1 + 2 / 2 ** L, stopDay = (L) => lag(L) + (NEED - L) / 2;

const PACK = 0.575;
// ---- layouts: a crowd that grows by doubling, each newcomer starting inside the nearest parent
function brood(gens, gap) {
  const P = range(2 ** gens, (i) => polar(i ? PACK * gap * Math.sqrt(i + 1.6) : 0, i * 2.39996 + 0.4)); // packed the way seeds sit in a sunflower
  const out = [{ p: P[0], from: 0, born: -1 }];
  for (let k = 0; k < gens; k++) { const n = 2 ** k, free = new Set(range(n, (i) => i)); for (let i = n; i < 2 * n; i++) { let best = -1, d = 1e9; for (const j of free) { const q = Math.hypot(P[i][0] - out[j].p[0], P[i][1] - out[j].p[1]); if (q < d) (d = q), (best = j); } free.delete(best); out.push({ p: P[i], from: best, born: k + 0.62 * ((i - n) / n) }); } }
  return out;
}
const spot = (B, i, g) => { const b = B[i]; if (i === 0) return b.p; const u = smooth(clamp((g - b.born) / 0.38)), a = spot(B, b.from, g); return [lerp(a[0], b.p[0], u), lerp(a[1], b.p[1], u)]; };

// ---- white cells: every one wears grips cut to its own shape. Shape 0 fits the germ's points
const ARM = 0.62, AL = 22, HW = 4.7;
const CUTS = [[[AL, -3.4], [AL - 7, 0], [AL, 3.4]], range(7, (i) => polar(3.3, -Math.PI / 2 - (i / 6) * Math.PI, [AL, 0])), [[AL, -2.6], [AL - 5, -2.6], [AL - 5, 2.6], [AL, 2.6]], [[AL + 3.5, -2.4], [AL + 3.5, 2.4]], [[AL, -3.6], [AL - 4.5, -1.8], [AL, 0], [AL - 4.5, 1.8], [AL, 3.6]], range(7, (i) => polar(3.6, -Math.PI / 2 + (i / 6) * Math.PI, [AL, 0]))];
const turned = (pts, a, at) => pts.map((p) => add(turn(p, a), at));
const ringOf = (kind, off, n = 9) => range(n, (i) => { const a = off + (i / n) * TAU, base = polar(47, a), fork = polar(58, a), limb = [[-1, -HW], [AL, -HW], ...CUTS[kind], [AL, HW], [-1, HW]]; return [turned([[0, -4], [12, -4], [12, 4], [0, 4]], a, base), turned(limb, a - ARM, fork), turned(limb, a + ARM, fork)]; }).flat();
const RINGS = new Map(), ring = (kind, off) => { const k = kind + ":" + off.toFixed(3); if (!RINGS.has(k)) RINGS.set(k, ringOf(kind, off)); return RINGS.get(k); };
const round = (r, seed, wob = 0.03) => range(44, (i) => { const a = (i / 44) * TAU; return polar(r * (1 + wob * Math.sin(3 * a + seed) + wob * 0.6 * Math.sin(5 * a - seed * 2)), a); });
function white(g, look, { at, size = 1, kind = 0, off = 0, lit = 0, dim = 0, seed = 1 }) {
  const big = (50 * size) / g.px, c = mix(mix(mix(look.guard, hash(seed, 3) > 0.5 ? look.vein : look.muscle, 0.42), look.body, 0.28), look.guard, lit), body = mix(c, look.deep, dim), arms = mix(mix(shade(c, 0.12), look.bone, 0.16 * (1 - lit)), look.deep, dim), R = ring(kind, off);
  g.with({ at, scale: size }, () => {
    g.poly(R, { stroke: look.edge, width: big > 90 ? 2.6 : 1.8 }).poly(R, { fill: arms });
    if (big > 90) g.with({ clip: R }, () => g.poly(R.map((q) => q.map((p) => add(p, [2.4, 2.8]))), { fill: shade(arms, -0.26), alpha: 0.55 }));
    if (big < 20) { g.circle([0, 0], 50, { fill: shade(body, -0.14), stroke: look.edge, width: 1 }).circle([-6, -7], 40, { fill: body }).circle([3, 3], 28, { fill: mix(mix(look.vein, look.spent, 0.42), look.deep, dim * 0.8 + 0.12) }).circle([-5, -6], 17, { fill: shade(mix(look.vein, look.spent, 0.42), 0.2), alpha: 0.6 * (1 - dim) }); return; }
    wax(g, round(50, seed), body, { depth: 15, steps: big > 90 ? 8 : 3, width: 1.4 });
    if (big > 90) g.poly(round(46.6, seed), { stroke: shade(body, 0.4), width: 1, alpha: 0.5 }), range(30, (i) => g.circle(polar(39 + 5 * hash(i, 5), hash(i, 6) * TAU), 0.8 + 0.8 * hash(i, 7), { fill: shade(body, -0.35), alpha: 0.5 }));
    g.with({ at: [3, 3] }, () => { wax(g, round(33, seed + 2, 0.045), mix(mix(look.vein, look.spent, 0.42), look.deep, dim * 0.8 + 0.1), { depth: 10, steps: big > 90 ? 7 : 3, width: 1 }); if (big > 90) range(9, (i) => g.ellipse(polar(22 * Math.sqrt(hash(i, 8)), hash(i, 9) * TAU), 5 + 3 * hash(i, 10), 3, { fill: look.deep, alpha: 0.3 }, hash(i, 11) * 3)); });
  });
}
// a germ's point, on its own. w: half its width where it is widest
const PT = [[-1.25, -0.5], [-1.1, -0.82], [0, -1], [2.1, 0], [0, 1], [-1.1, 0.82], [-1.25, 0.5]];
function point(g, look, at, dir, w, a = 1) { const c = shade(look.germ, 0.32); g.with({ at, rot: dir, scale: w, alpha: a }, () => { g.poly(PT, { fill: c, stroke: look.edge, width: 1.2 }); const s = Math.cos(dir) - 0.7 * Math.sin(dir) > 0 ? -1 : 1; if (w / g.px > 2.5) g.poly([[-1.15, 0], [2.1, 0], [0, -s], [-1.1, -0.82 * s]], { fill: shade(look.germ, -0.28), alpha: 0.6 }); }); }

// ---- the syringe: x runs from the tip of the needle back to the thumb
const AXW = rad(-42), AXT = rad(-64), HOME = [0, 0], NK = 212, B0 = 236, B1 = 470, BR = 41, ROD = 262;
const stop = (push) => lerp(B1 - 26, B0 + 14, push), away = (syr, AX) => polar((1 - syr) * 1150, AX, HOME), axis = (env) => (env?.tall ? AXT : AXW), skinY = (x) => -96 + 9 * Math.sin(x / 210 + 0.6) + 3 * Math.sin(x / 57);
function syringe(g, look, push, front) {
  const steel = mix(look.vein, look.ink, 0.35), S = stop(push);
  if (!front) {
    g.poly([[0, 7.5], [26, -7.5], [NK, -7.5], [NK, 7.5]], { fill: g.linear([0, -8], [0, 8], [[0, shade(steel, 0.1)], [0.2, shade(steel, 0.6)], [0.42, steel], [0.72, shade(steel, -0.62)], [1, shade(steel, -0.3)]]), stroke: look.edge, width: 1.3 });
    g.ellipse([14, 0.4], 11, 2.6, { fill: look.edge }, rad(-28));
    g.poly([[S, -10], [S + ROD, -10], [S + ROD, 10], [S, 10]], { fill: g.linear([0, -10], [0, 10], [[0, shade(look.bone, 0.15)], [0.45, look.bone], [0.5, shade(look.bone, -0.4)], [1, shade(look.bone, -0.22)]]), stroke: look.edge, width: 1.1 });
    g.rect(B0, -BR + 4, S - B0, 2 * BR - 8, { fill: mix(look.ground, look.ink, 0.2) }).rect(B0, -BR + 4, S - B0, 14, { fill: look.ink, alpha: 0.09 });
    return;
  }
  for (const [x, w] of [[S, 24]]) g.rect(x, -BR + 3, w, 2 * BR - 6, { r: 5, fill: g.linear([0, -BR], [0, BR], [[0, shade(look.body, 0.2)], [0.22, shade(look.body, 0.42)], [0.5, look.body], [1, look.deep]]), stroke: look.edge, width: 1.1 }).line([[[x + 8, -BR + 5], [x + 8, BR - 5]], [[x + 16, -BR + 5], [x + 16, BR - 5]]], { stroke: look.edge, width: 1, alpha: 0.7 });
  g.poly(through([[B0, -BR], [B1, -BR], [B1, BR], [B0, BR], [B0 - 9, 20], [B0 - 9, -20]], 1, true), { fill: alpha(look.ink, 0.07), stroke: mix(look.ink, look.vein, 0.35), width: 1.5 });
  g.rect(B0 + 6, -BR + 5, B1 - B0 - 16, 6, { r: 3, fill: look.ink, alpha: 0.6 }).rect(B0 + 6, BR - 9, B1 - B0 - 16, 3, { r: 1.5, fill: look.ink, alpha: 0.2 });
  // half a milliliter, the usual dose, marked in tenths
  for (let i = 0; i <= 5; i++) { const x = lerp(B0 + 14, B1 - 26, i / 5); g.line([[x, 8], [x, BR - 12]], { stroke: look.ink, thick: 1.6 }); if (i < 5) { const m = lerp(B0 + 14, B1 - 26, (i + 0.5) / 5); g.line([[m, 18], [m, BR - 12]], { stroke: look.ink, thick: 1, alpha: 0.8 }); } if (i) g.type(i === 5 ? "0.5 mL" : `0.${i}`, [x, 2], 9.5, { fill: look.ink, anchor: "middle", rot: Math.PI / 2 * 0, weight: 600 }); }
  wax(g, [[NK - 14, -10], [B0 - 14, -17], [B0 - 6, -22], [B0 - 6, 22], [B0 - 14, 17], [NK - 14, 10]], mix(look.vein, look.bone, 0.3), { depth: 5 });
  wax(g, [[B1 - 4, -72], [B1 + 9, -72], [B1 + 9, 72], [B1 - 4, 72]], mix(look.vein, look.ink, 0.45), { depth: 4 });
  wax(g, through([[S + ROD, -38], [S + ROD + 13, -36], [S + ROD + 16, 0], [S + ROD + 13, 36], [S + ROD, 38]], 5, true), look.bone, { depth: 5 });
}

const G0 = { at: [-1900, -1000], r: 150, rot: rad(164), long: 1.1, knobs: 16 }, KN = germKnobs(G0).map((k) => ({ p: add(k.p, polar(-13, k.dir)), dir: k.dir })).map((k) => ({ p: add(k.p, polar(-13, k.dir)), dir: k.dir })), NP = 46;
// where point j of the dose is: on the germ, in the barrel, or out under the skin
const LAND = range(NP, (j) => { const a = lerp(0.05, 1.05, hash(j, 21)) * Math.PI, d = 34 + 185 * Math.sqrt(hash(j, 22)); return [Math.cos(a) * d * 1.05, 26 + Math.sin(a) * d * 0.72]; });
function dose(j, s, push, t, AX) {
  const f = (j + 0.5) / NP, S = stop(push), base = away(s.syr, AX), q = clamp((push - f * 0.86) / 0.14), x0 = lerp(B0 + 8, S - 10, clamp(0.03 + 0.94 * ((f - push * 0.86) / Math.max(0.05, 1 - push * 0.86)))), y0 = spread(j, 23) * (BR - 13);
  const loc = q <= 0 ? [x0, y0] : q < 0.75 ? [lerp(x0, 12, q / 0.75), y0 * (1 - phase(q, 0, 0.16))] : null, w = 5.4;
  let p = loc ? add(turn(loc, AX), base) : (() => { const u = smooth((q - 0.75) / 0.25); return [lerp(base[0] + 8, LAND[j][0], u), lerp(base[1] - 8, LAND[j][1], u)]; })();
  const sway = hash(j, 24) * TAU + 0.35 * Math.sin(t * 0.7 + j), dir = q > 0.05 && q < 0.8 ? AX + Math.PI : q >= 0.8 ? lerp(AX + Math.PI, sway, phase(q, 0.8, 1)) : sway;
  if (q >= 1) p = add(p, [3 * Math.sin(t * 0.8 + j * 2), 3 * Math.cos(t * 0.6 + j)]);
  if (j < KN.length) { const k = KN[j], u = phase(s.loose, 0.3 * hash(j, 25), 0.65 + 0.35 * hash(j, 26)); return { p: [lerp(k.p[0], p[0], u), lerp(k.p[1], p[1], u) - 260 * Math.sin(u * Math.PI)], dir: lerp(k.dir, k.dir + Math.atan2(Math.sin(dir - k.dir), Math.cos(dir - k.dir)), u), w: lerp(19.5, w, u) }; }
  return { p, dir, w };
}

function bigGerm(g, look, t) {
  const { at, r, rot, long } = G0, L = long * r, c = look.germ, rod = [...range(33, (i) => polar(r, -Math.PI / 2 + (i / 32) * Math.PI, [L, 0])), ...range(33, (i) => polar(r, Math.PI / 2 + (i / 32) * Math.PI, [-L, 0]))];
  g.with({ at, rot }, () => {
    for (let k = -1; k < 2; k++) g.line(range(40, (i) => { const u = i / 39; return [-L - 130 - u * 330, k * 70 * (1 + u * 0.8) + 36 * u * Math.sin(u * 13 - t * 7 + k * 1.7)]; }), { stroke: shade(c, -0.2), thick: 9, cap: "round" });
    wax(g, rod, c, { depth: 74, steps: 26, width: 2, dark: 0.24, light: 0.24 });
    for (let i = 0; i < 90; i++) { const x = spread(i, 5) * (L + 90), y = spread(i, 6) * 118, d = 3 + 9 * hash(i, 7) ** 3; if (Math.abs(x) > L && Math.hypot(Math.abs(x) - L, y) > r - 22) continue; g.ellipse([x, y], d * 1.4, d, { fill: shade(c, -0.36), alpha: 0.42 }, hash(i, 8) * 3); }
  });
}

// ---- the lymph node
const C = [0, 2600], GAP = 156, COPIES = brood(5, GAP), HEX = range(23 * 23, (k) => { const i = (k % 23) - 11, j = Math.floor(k / 23) - 11; return [(i + j / 2) * GAP, j * 0.866 * GAP]; }).filter((p) => { const r = Math.hypot(...p); return r > 1 && r < 745; });
const CROWD = HEX.map((p, i) => ({ p: add(p, [spread(i, 31), spread(i, 32)], 9), kind: 1 + Math.floor(hash(i, 33) * 5), off: hash(i, 34), seed: i }));
const swell = (n) => 125 * (Math.sqrt(2 ** n) - 1), OFF0 = -0.72;
const DOCKS = [[0, 1], [1, -1], [8, 1], [0, -1]].map(([k, side]) => { const a = OFF0 + (k / 9) * TAU, d = a + side * ARM; return { p: add(polar(58, a), polar(AL, d)), dir: d + Math.PI }; });
const DUCT = track(through([[60, 250], [100, 520], [-60, 900], [30, 1400], [-130, 1810], [-120, 1900]], 14));

// antibodies out in the open, each at its own place beside the crowd of copies. Every other one has caught a loose point
const FREE = [[655, -196, 2.3], [742, -120, 0.5], [640, -92, -0.5], [812, -214, 3.6], [716, -14, 1.5], [830, -42, 4.6], [648, 62, 0.2], [776, 92, 2.6], [890, -128, 1.2], [700, 168, 5.2], [872, 38, 0.9], [735, -290, 4.2], [866, 160, 3.2]];

const LIVE = brood(NEED, 56), GERMS = brood(NEED + 1, 54).map((b, i) => ({ ...b, born: i ? Math.log2(i + 0.5) : -1 })); // so that the number on the page is the number of germs in the picture
const days = (s, env) => (Number.isFinite(env.since?.go) ? Math.min(7, env.since.go) : s.day);

export default {
  ask: "How does a vaccine get you ready for a germ you have never met?",
  live: true, still: 0.4,
  opening: { syr: 1, loose: 1, push: 0.62, dose: 0, side: 0, drift: 0, fit: 0, gen: 0, pour: 0, leave: 0, fight: 0, day: 0, mem: 0 },
  frame: [-330, -330, 720, 520], tall: [-250, -430, 500, 640],
  title: { set: {}, frame: [-400, -462, 940, 640], tall: [-112, -604, 392, 820], at: "tl", room: [0, 0.03, 1, 1], tallRoom: [0, 0.19, 1, 1] },
  beats: [
    { say: "A germ grips your cells with the points on its coat. Each kind of germ has points of its own shape.", at: "l", set: { syr: 0, loose: 0, push: 0 }, frame: [-2262, -1204, 560, 540], tall: [-2220, -1240, 440, 600] },
    { say: "This vaccine carries the points, drawn far too large here, and leaves the germ out. Loose points can't multiply, so they can't give you the infection.", at: "tl", room: [0.2, 0.04, 1, 1], set: { push: 0.94 }, frame: [-200, -200, 430, 340], tall: [-200, -260, 400, 520] },
    { say: "They drift into a lymph node, a small gland packed with white cells. Each cell wears grips of a different shape, and chance picked every one.", at: "l", set: { push: 1, drift: 1 }, frame: [-880, 2260, 760, 680], tall: [-560, 2000, 760, 1040] },
    { say: "Almost none of them fit.\nThis one does.", size: "l", at: "l", room: [0.36, 0, 1, 1], set: { push: 1, drift: 1, fit: 1 }, frame: [-104, 2496, 212, 208], tall: [-96, 2446, 192, 280] },
    { say: "The point locks in. The cell wakes and splits in two, and the two split again. In a week or two there are thousands, all wearing the grip that fits.", at: "bl", set: { push: 1, drift: 1, fit: 1, gen: 5 }, frame: [-720, 2060, 1440, 1010], tall: [-500, 2000, 1000, 1200] },
    { say: "The copies pour out loose grips of the same shape. These are antibodies. Each one can clamp onto a germ's point, so the germ can't hold on.", at: "br", set: { push: 1, drift: 1, fit: 1, gen: 5, pour: 1 }, frame: [330, 2330, 580, 400], tall: [420, 2260, 440, 590] },
    { say: "Weeks later most copies are gone, but a few stay for years.", at: "bl", set: { push: 1, drift: 1, fit: 1, gen: 5, pour: 1, leave: 1 }, frame: [-430, 2290, 860, 580], tall: [-300, 2230, 600, 720] },
    { say: "Without the vaccine, very few cells fit a real germ. The one drawn here needs days to wake up and copy itself. Meanwhile the germs double, once a day in this drawing.", at: "tl", room: [0, 0.23, 1, 1], tallRoom: [0, 0.2, 1, 1], set: { syr: 0, push: 0, fight: 1, day: 7, mem: 0 }, frame: [-640, -130, 1280, 590], tall: [-310, -130, 620, 1130] },
    { say: "After the vaccine, a crowd that remembers the shape is already waiting. It wakes in a day, and the germs are caught while they are few.", at: "tl", room: [0, 0.23, 1, 1], tallRoom: [0, 0.2, 1, 1], set: { syr: 0, push: 0, fight: 1, day: 7, mem: 5 } },
  ],
  play: { say: "Push the plunger to leave more bright cells that remember. Then let a germ in, and try to stop it at three germs.", at: "tl", room: [0, 0.06, 1, 1.06], set: { syr: 1, push: 0, mem: 0, dose: 0.36, side: 1, fight: 1, day: 7 }, frame: [-714, -506, 1552, 970], tall: [-375, -670, 750, 1050], tallRoom: [0, 0.165, 1, 0.82] },
  handles: [{ key: "dose", min: 0, max: 1, label: "How far the plunger is pushed", from: 10, value: (s) => { const L = 5 * s.dose, d = stopDay(L), n = Math.round(2 ** L), m = Math.round(2 ** d); return `${n} cell${n > 1 ? "s remember" : " fits"}, and the germs are stopped on day ${Math.round(d)} at ${m}`; }, at: (s, env) => polar(stop(Math.max(s.push, s.dose)) + ROD + 10, axis(env), away(s.syr, axis(env))) }],
  buttons: [{ name: "go", label: "Let a germ in", from: 10, lasts: 7 }],
  strip: [0, 3, 5, 9],
  draw(g, s, env) {
    const { look, view, t, tall } = env, push = Math.max(s.push, s.dose);
    let count = () => {}; // the day and the number of germs, written last so that no loose point covers them
    // ---- under the skin
    if (near(env, -3000, -400, 3000, 1900)) {
      const x0 = view[0] - 20, x1 = view[2] + 20, n = 240, top = range(n + 1, (i) => { const x = lerp(x0, x1, i / n); return [x, skinY(x)]; }), low = top.map(([x, y]) => [x, y + 30 + 5 * Math.sin(x / 13)]);
      g.poly([...top, [x1, 1700], [x0, 1700]], { fill: g.linear([0, -90], [0, 1700], [[0, mix(look.body, look.muscle, 0.16)], [0.1, mix(look.body, look.ground, 0.35)], [0.34, mix(look.ground, look.deep, 0.22)], [1, look.ground]]) });
      if (near(env, -3000, -200, 3000, 600)) g.line(range(26, (k) => range(24, (i) => { const x = lerp(x0, x1, i / 23), y = -40 + k * 21; return [x, y + 9 * Math.sin(x / (70 + 40 * hash(k, 41)) + k * 2.1) + 5 * Math.sin(x / 31 + k)]; })), { stroke: look.muscle, width: 1, alpha: 0.13 });
      if (s.fight < 0.999 && s.drift > 0.02) g.with({ alpha: (1 - s.fight) * phase(s.drift, 0.02, 0.3) }, () => g.line(DUCT.pts, { stroke: look.edge, thick: 62, alpha: 0.55 }).line(DUCT.pts, { stroke: mix(look.muscle, look.bone, 0.3), thick: 58, alpha: 0.5 }).line(DUCT.pts, { stroke: look.deep, thick: 46, alpha: 0.85 }));
      wax(g, [...top, ...low.reverse()], mix(look.muscle, look.bone, 0.42), { depth: 9, steps: 4, width: 1.5 });
      g.line(top.map(([x, y]) => [x, y + 7]), { stroke: look.bone, width: 1.2, alpha: 0.5 });
      if (s.fight > 0.001) count = fight(g, s, env, push);
    }
    const AX = axis(env), base = away(s.syr, AX), rig = (f) => s.syr > 0.001 && near(env, -400, -1600, 1700, 300) && g.with({ at: base, rot: AX }, () => syringe(g, look, push, f));
    rig(false);
    if (near(env, -2600, -1300, -1050, -100)) ownCell(g, look);
    for (let j = 0; j < NP; j++) { const o = dose(j, s, push, t, AX); if (near(env, o.p[0] - 60, o.p[1] - 60, o.p[0] + 60, o.p[1] + 60)) point(g, look, o.p, o.dir, o.w); }
    rig(true); count();
    if (near(env, -2600, -1400, -800, -600)) bigGerm(g, look, t);
    // ---- the lymph node, a gland the size of a bean, drawn round
    if (!near(env, -1500, 1100, 1500, 4100)) return;
    const n = lerp(s.gen, 3, s.leave), out = swell(n), wall = 850 + out, wake = phase(s.fit, 0.55, 1), shy = wake * (1 - phase(s.gen, 0, 2)), open = phase(s.pour, 0, 0.7) * (1 - s.leave);
    wax(g, range(90, (i) => polar(wall * (1 + 0.02 * Math.sin(3 * (i / 90) * TAU + 1)), (i / 90) * TAU, C)), mix(look.muscle, look.body, 0.25), { depth: 14, steps: 5, width: 1.5 });
    g.circle(C, wall - 34, { fill: look.deep, stroke: look.edge, width: 1.4 });
    const seen = (p, r) => near(env, p[0] - r, p[1] - r, p[0] + r, p[1] + r);
    if (s.pour > 0) loosen(g, look, s, t, seen), caught(g, look, s, t, seen);
    // the others step back from the one that woke up, most of all on the left, where the words are, and later from the open place where antibodies gather
    for (const c of CROWD) { const r = Math.hypot(...c.p), west = Math.max(0, -c.p[0] / r) ** 3, bay = Math.exp(-((Math.atan2(c.p[1], c.p[0]) + 0.1) ** 2) / 0.16), p = add(C, c.p, (r + out + shy * (14 + 185 * west) + 200 * open * bay) / r); if (seen(p, 90)) white(g, look, { at: p, kind: c.kind, off: c.off, seed: c.seed, dim: 0.42 * wake }); }
    // the one that fits, and its copies
    for (let i = 31; i >= 0; i--) { if (i && s.gen <= COPIES[i].born) continue; let o = spot(COPIES, i, s.gen); if (i > 7 && s.leave > 0) { const r = Math.hypot(...o); o = add([0, 0], o, 1 + (phase(s.leave, 0.4 * hash(i, 61), 0.6 + 0.4 * hash(i, 62)) * 1500) / r); } const p = add(C, o); if (seen(p, 90)) white(g, look, { at: p, off: OFF0, seed: 7, lit: wake }); }
    // points that have washed in
    const fade = 1 - phase(s.leave, 0, 0.8);
    for (let i = 0; i < 40; i++) { const h = CROWD[(i * 3) % CROWD.length].p, r0 = Math.hypot(...h), k = i < 4 ? null : add(h, [GAP / 2, -GAP * 0.29]), dock = DOCKS[i], u = phase(s.drift, 0.35 * hash(i, 71), 0.6 + 0.4 * hash(i, 72));
      let to = k ? add(C, k, (Math.hypot(...k) + out) / (Math.hypot(...k) || 1)) : add(C, add(dock.p, polar(46 + 16 * i, dock.dir + Math.PI + 0.2)));
      const way = DUCT.at(DUCT.L * clamp(u / 0.55)).p, v = phase(u, 0.55, 1); let p = [lerp(way[0], to[0], v), lerp(way[1], to[1], v)], dir = hash(i, 73) * TAU + 0.3 * Math.sin(t * 0.7 + i * 2);
      if (!k) { const f = phase(s.fit, 0.12 * i, 0.5 + 0.1 * i); p = [lerp(p[0], C[0] + dock.p[0], f), lerp(p[1], C[1] + dock.p[1], f)]; dir = lerp(dir, dir + Math.atan2(Math.sin(dock.dir - dir), Math.cos(dock.dir - dir)), Math.max(f, 0.6)); }
      if (u > 0 && fade > 0.003 && seen(p, 20)) { if (k && g.px > 0.5) g.glow(p, 30, look.germ, 0.75 * fade); point(g, look, p, dir, lerp(3.4, 6.4, k ? clamp((g.px - 0.3) / 0.4) : 0), fade); } }
  },
  notes: {
    answer: "This kind of vaccine shows your body a harmless part of a germ. Among billions of white cells, the few whose grips fit that part wake up and make copies of themselves. Some of the copies stay for years. When the real germ arrives, a crowd that fits it is already waiting, so antibodies come sooner.",
    meet: [["A sore arm", "The ache after a shot comes from white cells gathering where the needle went in. It usually passes in a day or two."], ["The flu shot", "Flu viruses keep changing the shape of their coats, and protection fades. The vaccine is checked and given again every year."], ["The word itself", "Vacca is Latin for cow. In 1796 Edward Jenner used cowpox, a mild disease of cows, to protect a boy from smallpox."], ["mRNA vaccines", "These carry written instructions. Your own cells read them and make the germ's points themselves."]],
    number: ["1980", "The year the world was declared free of smallpox. A vaccine wiped it out, and it is still the only human disease ever ended that way."],
    wrong: ["A vaccine is a medicine that kills the germ.", "It kills nothing. It gives your own white cells an early look at the germ, and they do the rest when the real one comes."],
    about: { name: "Vaccine", wiki: "https://en.wikipedia.org/wiki/Vaccine" }, see: ["body/antibody", "body/herd-immunity"],
  },
};

// ---- antibodies that pour out from behind the copies, and the ones that reach the open
function loosen(g, look, s, t, seen) {
  for (let i = 0; i < 88; i++) { const o = spot(COPIES, i % 32, s.gen), a = i % 32 ? Math.atan2(o[1], o[0]) + 1.1 * spread(i, 55) : i, u = phase(s.pour, 0.35 * hash(i, 51), 0.65 + 0.35 * hash(i, 52)), d = (80 + 470 * hash(i, 53)) * u * (1 + 4 * s.leave) + 5 * Math.sin(t * 0.8 + i), p = add(add(C, o), polar(d, a)); if (u > 0 && Math.hypot(p[0] - C[0] - 760, p[1] - C[1] + 40) > 250 - 250 * s.leave && seen(p, 40)) antibody(g, look, { at: p, r: 29, rot: a + 0.5 * spread(i, 54) + 0.12 * Math.sin(t * 0.6 + i) + 2 * (1 - u), shape: "point" }); }
}
const HOMES = FREE.map(([, y]) => COPIES.map((c) => c.p).reduce((a, p) => (Math.hypot(p[0] - 420, p[1] - y * 1.1) < Math.hypot(a[0] - 420, a[1] - y * 1.1) ? p : a)));
function caught(g, look, s, t, seen) {
  FREE.forEach(([x, y, rot0], i) => { const u = phase(s.pour, 0.04 * (i % 5), 0.6 + 0.4 * hash(i, 91)), from = HOMES[i], k = 1 + 2.6 * s.leave, p = add(C, [lerp(from[0], x, u) * k, lerp(from[1], y, u) * k + 4 * Math.sin(t * 0.7 + i * 2)]), r = 40, rot = rot0 + 1.6 * (1 - u) + 0.1 * Math.sin(t * 0.5 + i); if (u <= 0 || !seen(p, 70)) return;
    if (i % 2 === 0) { const arm = rot + (i % 4 ? ARM : -ARM), w = 5.6, near0 = 1 - phase(u, 0.7, 1); point(g, look, add(p, polar(0.76 * r + 2.1 * w + 90 * near0, arm)), arm + Math.PI + near0, w, phase(s.pour, 0, 0.2)); }
    antibody(g, look, { at: p, r, rot, shape: "point" }); });
}
// ---- one of your own cells, with a cup for every point the germ can reach
const AX0 = [Math.cos(G0.rot), Math.sin(G0.rot)], UNDER = [AX0[1], -AX0[0]], onGerm = (a, b) => [G0.at[0] + AX0[0] * a + UNDER[0] * b, G0.at[1] + AX0[1] * a + UNDER[1] * b];
const CUPS = KN.map((k) => ({ p: add(k.p, polar(41, k.dir)) })).map((k) => ({ a: (k.p[0] - G0.at[0]) * AX0[0] + (k.p[1] - G0.at[1]) * AX0[1], b: (k.p[0] - G0.at[0]) * UNDER[0] + (k.p[1] - G0.at[1]) * UNDER[1] })).filter((c) => c.b > 170).map((c) => c.a);
function ownCell(g, look) {
  // the cell is a flattened oval, its near side level under the germ
  const c = mix(look.muscle, look.bone, 0.3), bow = (v) => Math.sign(v) * Math.abs(v) ** (2 / 2.8), oval = (k) => range(121, (i) => { const q = (i / 120) * TAU; return onGerm(20 + (610 - k) * bow(Math.cos(q)), 214 + 300 - (300 - k) * bow(Math.sin(q))); });
  for (const a of CUPS) wax(g, through([[-33, 232], [-36, 196], [-32, 163], [-24, 158]], 5).concat([[0, 200]], through([[24, 158], [32, 163], [36, 196], [33, 232]], 5)).map(([x, b]) => onGerm(a + x, b)), mix(look.muscle, look.bone, 0.55), { depth: 9, steps: 5, width: 1.4 });
  wax(g, oval(0), c, { depth: 46, steps: 12, width: 2 });
  g.line(oval(14).slice(2, 59), { stroke: shade(c, 0.4), width: 1.2, alpha: 0.5 });
  for (let i = 0; i < 46; i++) { const q = hash(i, 95) * TAU, m = 0.9 * Math.sqrt(hash(i, 96)), a = 20 + 520 * m * Math.cos(q), b = 520 + 235 * m * Math.sin(q); g.ellipse(onGerm(a, b), 5 + 9 * hash(i, 97), 4 + 3 * hash(i, 98), { fill: shade(c, -0.3), alpha: 0.32 }, G0.rot + spread(i, 99)); }
}

// the second meeting: germs on the left, the white cells that fit on the right. A phone puts one above the other until the syringe needs the room
function fight(g, s, env, push) {
  const { look, t, tall } = env, L0 = s.mem + 5 * s.dose, T = stopDay(L0), day = days(s, env), d = Math.min(day, T), come = 1 - s.fight;
  const q = tall ? smooth(clamp(s.side)) : 0, K = tall ? lerp(1, 0.65, q) : 1, GC = tall ? [lerp(-14, -190, q) - 900 * come, lerp(286, 206, q)] : [-318 - 1200 * come, 262], WC = tall ? [lerp(14, 186, q) + 900 * come, lerp(860, 206, q)] : [276 + 1200 * come, 262];
  const grown = clamp(L0 + 2 * Math.max(0, day - lag(L0)), 0, NEED);
  const at = (i) => add(WC, spot(LIVE, i, grown));
  for (let i = LIVE.length - 1; i >= 0; i--) { if (i && grown <= LIVE[i].born) continue; const p = at(i); white(g, look, { at: [WC[0] + (p[0] - WC[0]) * K, WC[1] + (p[1] - WC[1]) * K], size: 0.37 * K, off: i * 0.4, seed: 7, lit: 1, dim: i ? 0.34 * (1 - smooth(clamp((L0 - Math.log2(i)) / 0.3))) : 0 }); }
  const here = GERMS.map((b, i) => i && d <= b.born ? null : add(GC, spot(GERMS, i, Math.min(day, T + 0.5)), K));
  const held = (i) => phase(day, T - 0.25 + 0.5 * hash(i, 81), T + 0.35 + 0.5 * hash(i, 81));
  for (let i = GERMS.length - 1; i >= 0; i--) { if (!here[i]) continue; const [x, y] = here[i], a = hash(i, 82) * TAU + 0.1 * Math.sin(t * 2 + i) * (1 - held(i)), c = mix(look.germ, look.body, 0.42 * held(i)), r = 10 * K, u = polar(1.1 * r, a), A = [x - u[0], y - u[1]], B = [x + u[0], y + u[1]];
    g.line(range(9, (k) => { const q = k / 8; return add([x, y], polar(1, a + Math.PI), r * (1.9 + 2 * q)).map((v, m) => v + (m ? Math.cos(a) : -Math.sin(a)) * r * 0.4 * q * Math.sin(q * 9 - t * 8 * (1 - held(i)) + i)); }), { stroke: shade(c, -0.1), width: 1.1 });
    g.poly(range(10, (k) => { const v = (k + 0.5) / 10, side = k < 5 ? 1 : -1, o = k % 5 === 4 ? null : ((k % 5) / 3) * 2 - 1, b = o === null ? [side * 2.05, 0] : [o * 1.35, side], n = o === null ? [side, 0] : [o * 0.4, side], q = [-n[1], n[0]]; return [add(b, q, 0.22), add(b, n, 0.5), add(b, q, -0.22)].map((p) => add([x, y], turn(p, a), r)); }), { fill: shade(c, 0.32), stroke: look.edge, width: 0.8 });
    g.line([A, B], { stroke: look.edge, thick: 2 * r + 2.4 * g.px, cap: "round" }).line([A, B], { stroke: shade(c, -0.25), thick: 2 * r, cap: "round" }).line([add(A, [-1.2, -1.6]), add(B, [-1.2, -1.6])], { stroke: c, thick: 1.5 * r, cap: "round" }).line([add(A, [-2, -3.2]), add(B, [-2, -3.2])], { stroke: shade(c, 0.35), thick: 0.4 * r, cap: "round", alpha: 0.8 }); }
  // antibodies cross over and take hold
  for (let i = 0; i < here.length; i++) if (here[i]) for (let k = 0; k < 3; k++) { const u = phase(held(i), 0.12 * k, 0.76 + 0.12 * k); if (u <= 0) continue; const a = hash(i, 83) * TAU + (k / 3) * TAU, end = add(here[i], polar(28 * K, a)), src = at((i * 5 + k * 7) % 2 ** Math.floor(grown)), p = [lerp(src[0], end[0], u), lerp(src[1], end[1], u) - 40 * Math.sin(u * Math.PI) * (k - 1)], f = a + Math.PI, r = 13 * K, al = phase(u, 0, 0.12), Y = [[add(p, polar(-0.7 * r, f)), p, add(p, polar(r, f - 0.62))], [p, add(p, polar(r, f + 0.62))]]; g.line(Y, { stroke: look.edge, thick: 5.4 * K, cap: "round", alpha: al }).line(Y, { stroke: shade(look.guard, 0.12), thick: 3.4 * K, cap: "round", alpha: al }); }
  const n = Math.round(2 ** d), y = GC[1] - (PACK * 54 * Math.sqrt(2 ** d) + 34) * K - 16 * g.px;
  return () => g.label(`Day ${Math.max(1, Math.round(d))}: ${n} germ${n > 1 ? "s" : ""}`, [GC[0], y], { size: 17, bold: true, anchor: "middle", alpha: s.fight, halo: true });
}
