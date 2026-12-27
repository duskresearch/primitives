// The skin of a cell in section, 24 units = 1 nm: 111 pairs of fat molecules in two layers. bow is how far the sheet has curled:
// 0 flat, 1 a closed ring of radius R. Places on it are given as [d, h]: d along the middle of the sheet, h up out of the cell.
import { clamp, hash, lerp, phase, range, spread, TAU, through } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { crowd, lumps, near, ringlet, water, wax } from "./parts.mjs";

const GAP = 18.6, HALF = 55, R = (111 * GAP) / TAU, KG = 0, SG = 172, SG2 = -250, KG2 = 420; // the gates: potassium, sugar, and two more further around
const LONE = 48; // which fat molecule the first close-up is about
const curl = (s) => s.bow / R;
let TURN = 0; // how far the whole view is turned, set before anything is placed
/** On a phone the last screen stands upright, so what the reader holds can be drawn larger. */
const lean = (s, env) => s.turn - (env.tall ? (s.hold * Math.PI) / 2 : 0);
/** Between the title and the first screen the cell unrolls into a sheet before the sheet comes apart. */
const inTurn = (s) => ({ ...s, bow: s.gather < 1 && s.bow > 0 ? 1 - phase(1 - s.gather, 0.1, 0.5) : s.bow, gather: clamp(s.gather + s.bow), cell: s.cell * clamp(1 - (1 - s.gather) * 6), gates: clamp(s.gates + (1 - s.gather) * clamp(s.bow * 3)), wet: clamp(s.wet - s.bow), shut: s.gather < 1 });
/** On that way the sheet is carried along, so that the one molecule we are going to stays in sight. */
function carried(s0, s, env) {
  const p = s0.gather < 1 && s0.bow > 0 ? 1 - s0.gather : 0, w = phase(p, 0.06, 0.42) * (1 - phase(p, 0.86, 1)); if (w <= 0) return [0, 0];
  const v = env.view, u = phase(p, 0.45, 0.95), [x, y] = spot(curl(s), LONE * GAP, 0); return [(lerp(v[0], v[2], lerp(0.5, env.tall ? 0.51 : 0.35, u)) - x) * w, (lerp(v[1], v[3], lerp(0.5, env.tall ? 0.6 : 0.82, u)) - y) * w];
}
const spin = ([x, y, ...o]) => [x * Math.cos(TURN) - y * Math.sin(TURN), x * Math.sin(TURN) + y * Math.cos(TURN), ...o.map((a) => a + TURN)];
/** The page point of [d, h], and the angle the sheet is turned there. */
function spot(k, d, h) { const a = k * d; return spin(k < 1e-6 ? [d, -h, 0] : [Math.sin(a) * (1 / k + h), 1 / k - Math.cos(a) * (1 / k + h), a]); }
const flat = (k, q) => { const p = [q[0] * Math.cos(TURN) + q[1] * Math.sin(TURN), q[1] * Math.cos(TURN) - q[0] * Math.sin(TURN)]; if (k < 1e-6) return [p[0], -p[1]]; const r = 1 / k, x = p[0], y = r - p[1]; return [Math.atan2(x, y) * r, Math.hypot(x, y) - r]; };
const GATES = [{ d: KG, w: 37, kind: "k" }, { d: SG, w: 37, kind: "sugar" }, { d: SG2, w: 37, kind: "sugar" }, { d: KG2, w: 37, kind: "k" }, { d: -560, w: 37, kind: "k" }, { d: 700, w: 37, kind: "sugar" }, { d: -840, w: 37, kind: "sugar" }];

/** One fat molecule: a round head and two tails. a: the way the head points. */
function fat(g, look, x, y, a, i, t, near1) {
  const c = Math.cos(a), s = Math.sin(a), P = (u, v) => [x + u * c - v * s, y + u * s + v * c], tails = [-4.2, 4.2].map((q) => range(9, (k) => { const u = k / 8; return P(-5 - u * 36, q + 1.7 * Math.sin(u * 9 + i * 1.3 + q + t * 1.3) * u); }));
  return { tails, head: [x, y, 8.6], P };
}
/** How far above its place gate number i still is. */
const sink = (s, i) => (1 - phase(s.gates, 0.03 * (i % 4), 0.9 + 0.03 * (i % 4))) * 520;
/** The whole skin. s.gather 0: scattered in the water, 1: in place. press: { d, by, side } a dent where something leans on it. */
function sheet(g, look, env, s, t, press = []) {
  const k = curl(s), v = env.view, heads = [], hairs = [], small = 8.6 < 1.6 * g.px, plugs = GATES.map((_, i) => { const p = clamp((128 - sink(s, i)) / 128); return 128 * p * (1 + 4.5 * p * p); });
  for (let i = -55; i <= 55; i++) for (const side of [1, -1]) {
    const d = i * GAP, n = i * 2 + (side > 0 ? 1 : 0), lone = i === LONE && side > 0, u = lone ? phase(s.gather, 0.5, 1) : phase(s.gather, 0.45 * hash(n, 1), 0.5 + 0.45 * hash(n, 2));
    // a gate on its way in pushes a plug of fat molecules ahead of it, and those left beside it close up
    const hole = GATES.findIndex((q) => Math.abs(q.d - d) < q.w + 8), away = hole < 0 ? 0 : plugs[hole]; if (away > 700) continue;
    const close = hole < 0 ? GATES.reduce((m, q, i) => { const e = Math.abs(d - q.d) - q.w - 11; return e < 80 ? m - Math.sign(d - q.d) * 6 * clamp(e / 18, 0, 1) * (1 - Math.max(0, e) / 80) * clamp(plugs[i] / 128) : m; }, 0) : 0;
    const j = 1.5 * Math.sin(t * 1.7 + i * 2.1 + side), dent = press.reduce((m, q) => m - q.side * q.by * Math.exp(-(((d - q.d) / 34) ** 2)), 0);
    let [x, y, a] = spot(k, d + close + 2 * side, side * 46 - away + j + dent); a += side > 0 ? -Math.PI / 2 : Math.PI / 2;
    if (lone && u < 1) { x = lerp(d + 2, x, u); y = lerp(-46 - j, y, u); a = lerp(-Math.PI / 2, a, u); } else if (u < 1) { const sx = d * 1.1 + 160 * spread(n, 3) + Math.sign(i || 1) * 60, sy = (120 + 330 * hash(n, 4)) * (hash(n, 6) < 0.5 ? -1 : 1), sa = a + 5 * spread(n, 5); x = lerp(sx + 5 * Math.sin(t * 0.6 + n), x, u); y = lerp(sy + 5 * Math.sin(t * 0.5 + n * 2), y, u); a = lerp(sa, a, u); }
    if (x < v[0] - 60 || x > v[2] + 60 || y < v[1] - 60 || y > v[3] + 60) continue;
    const f = fat(g, look, x, y, a, n, t); heads.push([...f.head, n]); if (!small) hairs.push(...f.tails);
  }
  const tone = look.wheat; g.line(hairs, { stroke: shade(tone, -0.42), thick: 3.7 }).line(hairs, { stroke: shade(tone, 0.22), thick: 2.2 }); const fine = clamp((0.44 - g.px) / 0.14); if (fine > 0) g.line(hairs.map((h) => h.map(([x, y]) => [x - 0.4, y - 0.4])), { stroke: shade(tone, 0.65), thick: 0.6, alpha: 0.7 * fine });
  for (const h of heads) lumps(g, look, [h.slice(0, 3)], look.skin);
}
/** The oil between the layers and the jelly of the cell, behind everything. */
function behind(g, look, env, s) {
  const k = curl(s), row = (h, m = 80) => range(m + 1, (i) => spot(k, lerp(-1032, 1032, i / m), h).slice(0, 2)), oil = phase(s.gather, 0.75, 1);
  if (s.cell > 0.01) {
    const inner = row(-44), far = s.shut ? 0 : 2600 * clamp((1 - s.bow) * 2.5), ends = [1032, -1032].map((d) => { const a = k * d; return k < 1e-6 ? [d, 44 + far] : [Math.sin(a) * (1 / k - 44), 1 / k - Math.cos(a) * (1 / k - 44) + far]; }), deep = [...inner, ...ends.map(spin)]; g.with({ alpha: phase(s.cell, 0, 0.6) }, () => { g.poly(deep, { fill: look.jelly }); });
    if (g.px < 3) crowd(g, look, { box: [-900, -900, 1100, 1100], gap: 46, keep: (p) => flat(k, p)[1] < -88 && hash(Math.round(p[0] * 7 + p[1] * 13), 3) < s.cell * 1.05 && words(env, s, p) > 0.5 });
  }
  if (oil > 0.01) g.poly([...row(46), ...row(-46).reverse()], { fill: mix(look.cream, look.wheat, 0.24), alpha: oil });
}
/** The gate for potassium, cut open. Four rows of oxygen line its narrow part, as in the real one. */
function kgate(g, look, at, a, big) {
  const half = (s) => through([[21, -64], [13, -44], [10.6, -32], [10.6, 14], [17, 28], [17, 44], [21, 64], [30, 73], [40, 62], [37, 30], [34, 0], [37, -30], [40, -62], [30, -73]].map(([x, y]) => [s * x, y]), 6, true);
  g.with({ at, rot: a }, () => {
    g.poly([...through([[-30, -47], [-15, -51.5], [0, -53], [15, -51.5], [30, -47]], 5), ...through([[30, 47], [15, 51.5], [0, 53], [-15, 51.5], [-30, 47]], 5)], { stroke: look.edge, width: 1.1, fill: g.linear([0, -58], [0, 58], [[0, shade(look.teal, -0.36)], [0.5, shade(look.teal, -0.62)], [1, shade(look.teal, -0.36)]]) });
    for (const s of [-1, 1]) wax(g, look, half(s), look.teal, { deep: 9 });
    if (big) lumps(g, look, range(4, (i) => [-1, 1].map((x) => [x * 8.6, -27 + i * 12, 3.2])).flat(), look.skin, { width: 0.9 });
  });
}
/** The gate for sugar. It is never open at both ends: tip 1 opens it to the outside, -1 to the inside. */
function sgate(g, look, at, a, tip) {
  const half = (s) => through([[8, -58], [6, -20], [5, 0], [6, 20], [8, 58], [24, 68], [35, 52], [31, 0], [35, -52], [24, -68]].map(([x, y]) => [s * x, y]), 6, true);
  const c = mix(look.teal, look.cream, 0.28);
  g.with({ at, rot: a }, () => { g.poly([...through([[-27, -44], [-13, -48], [0, -49.5], [13, -48], [27, -44]], 5), ...through([[27, 44], [13, 48], [0, 49.5], [-13, 48], [-27, 44]], 5)], { stroke: look.edge, width: 1.1, fill: g.linear([0, -52], [0, 52], [[0, shade(look.teal, -0.36)], [0.5, shade(look.teal, -0.6)], [1, shade(look.teal, -0.36)]]) }); for (const s of [-1, 1]) g.with({ at: [s * 3, 0], rot: s * tip * 0.17 }, () => wax(g, look, half(s), c, { deep: 9 })); });
}
const coat = (g, look, at, r, on, t, seed = 0, n = 6) => { for (let i = 0; i < n; i++) { const a = (i / n) * TAU + 0.12 * Math.sin(t * 1.3 + i + seed) + seed, q = r + 5.4 + (1 - on) * 34, k = phase(on, 0, 0.5); if (k > 0.03) water(g, look, { at: [at[0] + q * Math.cos(a), at[1] + q * Math.sin(a)], rot: a, scale: k }); } };
const potassium = (g, look, at) => lumps(g, look, [[at[0], at[1], 4.8]], look.wheat, { width: 1.1 }), sodium = (g, look, at) => lumps(g, look, [[at[0], at[1], 3.5]], mix(look.stain, look.cream, 0.16), { width: 1.1 });
const oxygen = (g, look, at, a = 0) => lumps(g, look, [[at[0] - 2.9 * Math.cos(a), at[1] - 2.9 * Math.sin(a), 4.9], [at[0] + 2.9 * Math.cos(a), at[1] + 2.9 * Math.sin(a), 4.9]], look.cream, { width: 1.1 });
const saw = (x) => ((x % 1) + 1) % 1;

/** 0 where the words stand on a wide screen, 1 elsewhere. */
const words = (env, s, p) => { if (env.tall) return 1; const x = (p[0] - env.view[0]) / (env.view[2] - env.view[0]); return s.dr > 0 ? phase(1 - x, s.dr - 0.05, s.dr + 0.02) : 1; };
/** Moves something the reader holds. free: it goes anywhere. gate: where along the skin its own gate is. */
function push(p, s, env, d, h, free, door, r) {
  TURN = lean(s, env); const k = curl(s), [x, y] = flat(k, p), D = clamp(x, -112, 226), H = clamp(y, -104, 112); if (free) return { [d]: D, [h]: H };
  const lim = HALF + r, was = s[h], side = was >= lim - 14 ? 1 : was <= -lim + 14 ? -1 : 0, over = side > 0 ? H < lim : H > -lim;
  if (door !== null && (side === 0 || (over && Math.abs(D - door) < 20))) return Math.abs(H) < lim ? { [d]: door, [h]: H } : { [d]: D, [h]: H };
  if (side && over) return { [d]: D, [h]: side * (lim - Math.min(13, Math.abs(lim - side * H) * 0.16)) };
  return { [d]: D, [h]: H };
}
const HELD = [["o", true, null, 6], ["na", false, null, 15], ["k", false, KG, 14], ["su", false, SG, 9]];
const VIEW = { frame: [-122, -126, 356, 246], tall: [-114, -238, 228, 374] };
const where = (name, h) => `The ${name} is ${h > HALF ? "outside the cell" : h > -HALF ? "in the skin" : "inside the cell"}`;

export default {
  ask: "Your cells are wrapped in a film of oil two molecules thick. How does it choose what gets through?",
  live: true, still: 1.1,
  opening: { gather: 1, bow: 1, gates: 0, cell: 0, wet: 0, o2: 0, salt: 0, pot: 0, sod: 0, hold: 0, turn: 0, dr: 0, od: -96, oh: 92, nad: -44, nah: 96, kd: 62, kh: 96, sud: 128, suh: 94 },
  frame: [-400, -70, 800, 800], tall: [-390, -70, 780, 860],
  title: { set: { cell: 1, gates: 1 }, frame: [-395, -66, 790, 800], tall: [-392, -70, 784, 860], room: [0.475, -0.17, 1.165, 0.93], tallRoom: [0.02, 0.09, 0.98, 0.78], at: "bl" },
  beats: [
    { say: "The film is made of fat molecules like this one. Its round head holds on to water. Its two tails are oily, and water leaves them alone.", at: "r", set: { gather: 0, bow: 0, wet: 1, dr: 0.36 }, frame: [839, -76, 108, 88], tall: [847, -86, 92, 108], room: [0, 0.02, 0.68, 1] },
    { say: "Drop many of them in water and they turn their tails to each other. They line up two deep, with the heads on the outside.", at: "bl", set: { gather: 1, bow: 0, wet: 0 }, frame: [560, -170, 560, 330], tall: [810, -200, 300, 380], room: [0, 0, 1, 0.86] },
    { say: "A loose edge would leave tails out in the water. So the sheet curls up until its two edges meet, and now it has an inside.", at: "l", set: { gather: 1, bow: 1 }, frame: [-395, -66, 790, 790], tall: [-392, -70, 784, 790], room: [0.36, 0.09, 1, 0.97] },
    { say: "Your cells are wrapped in the same film. If one were blown up to the size of a house, its skin would be as thin as a coin.", at: "tl", set: { bow: 0.34, cell: 1 }, frame: [-300, -110, 600, 400], tall: [-190, -190, 380, 460], room: [0, 0.16, 1, 1] },
    { say: "Oxygen mixes with oil. It slips in between the tails and out on the other side, anywhere it likes.", at: "l", set: { bow: 0.34, cell: 1, o2: 1, turn: -1.5708 }, frame: [-100, -84, 200, 168], tall: [-110, -110, 220, 260], room: [0.3, 0, 1, 1] },
    { say: "Salt in water comes apart into pieces with an electric charge. Water clings to each one like a coat. Oil can't hold it that tightly, so the coat stays on and the piece stays out.", at: "r", on: "jelly", set: { bow: 0.34, cell: 1, salt: 1, turn: -1.5708, dr: 0.36 }, frame: [-142, -74, 200, 148], tall: [-142, -100, 210, 230], room: [0, 0, 0.62, 1] },
    { say: "The cell needs those pieces, so it builds gates.", size: "l", at: "r", on: "jelly", set: { bow: 0.34, cell: 1, salt: 1, gates: 1, turn: -1.5708, dr: 0.36 }, frame: [-112, -84, 200, 168], tall: [-142, -100, 210, 230], room: [0, 0, 0.62, 1] },
    { say: "A gate is a protein, and this one is for potassium. Its walls hold potassium as closely as water does, so the coat comes off and the piece goes through.", at: "tl", set: { bow: 0.34, cell: 1, gates: 1, pot: 1 }, frame: [-90, -138, 180, 214], tall: [-74, -118, 148, 210], room: [0.38, 0, 1, 1] },
    { say: "Sodium, from table salt, is smaller, yet it hardly ever passes. It is too small to touch the walls all around. Its coat of water holds it better, so the coat stays on.", at: "tr", set: { bow: 0.34, cell: 1, gates: 1, sod: 1 }, frame: [-84, -130, 142, 120], tall: [-50, -122, 100, 120], room: [0, 0.04, 0.72, 1] },
    { say: "Oil stops what water holds on to tightly, such as salt and sugar. Those the cell needs get gates of their own. By building gates, opening them and shutting them, the cell chooses.", at: "tl", set: { bow: 0.34, cell: 1, gates: 1 }, frame: [-480, -110, 960, 560], tall: [-250, -200, 640, 620], room: [0, 0.18, 1, 1] },
  ],
  play: { say: "Push the oxygen, the purple sodium, the yellow potassium and the sugar ring through the skin. One of them finds no gate here and stays out. Find out which.", at: "bl", on: "jelly", set: { bow: 0.34, cell: 1, gates: 1, hold: 1 }, ...VIEW, room: [0, 0, 1, 0.86] },
  handles: HELD.map(([n, free, door, r], i) => ({ keys: [n + "d", n + "h"], ranges: [[-112, 226], [-104, 112]], key: n + "d", min: -112, max: 226, asHand: true, label: ["along the membrane", "through the membrane"].map((way) => `${["The oxygen", "The sodium", "The potassium", "The sugar"][i]}, ${way}`), from: 11, keeps: true, value: (s) => where(["oxygen", "sodium", "potassium", "sugar"][i], s[n + "h"]), at: (s, env) => { TURN = lean(s, env); return spot(curl(s), s[n + "d"], s[n + "h"]).slice(0, 2); }, drag: (p, s, env) => push(p, s, env, n + "d", n + "h", free, door, r) })),
  thumb: 0, strip: [2, 3, 6, 8],
  draw(g, s0, page) {
    const s = inTurn(s0); TURN = lean(s, page); const T = carried(s0, s, page), env = { ...page, view: page.view.map((v, i) => v - T[i % 2]) };
    g.with({ at: T }, () => paint(g, s, env));
  },
  notes: {
    answer: "The skin of a cell, its membrane, is a film of fat molecules two deep, with oil in the middle. Things that mix with oil, such as oxygen, slip straight through. Things that water holds on to tightly, such as salt and sugar, are stopped. For those the cell builds gates out of protein, most of them for one kind of thing.",
    meet: [
      ["Soap on your hands", "Soap molecules have a head and an oily tail too. They push into the film around many germs, including the flu virus, and pull it apart."],
      ["Numb at the dentist", "The injection slips through the skin of a nerve cell, then blocks its sodium gates from the inside. With those shut, no pain signal gets sent."],
      ["Salted cucumber", "Water has gates of its own and moves out toward the salt, which can't get in. The slices go limp and sit in a puddle."],
      ["A nerve at work", "Every thought runs on sodium and potassium passing through gates like these. A single one can pass tens of millions of pieces in a second."],
    ],
    number: ["5 nm", "thickness of a cell's skin. Twenty thousand of them stacked up would be as thick as a sheet of paper."],
    wrong: ["It is a sieve, and small things get through.", "Size alone does not decide. A piece of sodium is smaller than oxygen, and the skin stops it. What counts most is whether a thing will leave water for oil."],
    about: { name: "Cell membrane", wiki: "https://en.wikipedia.org/wiki/Cell_membrane" }, see: ["chemistry/osmosis", "body/nerve-impulse", "cooking/emulsion", "cells/protein-folding"],
  },
};
function paint(g, s, env) {
    const { look } = env, t = env.t ?? 0, k = curl(s), at = (d, h) => spot(k, d, h), press = [];
    behind(g, look, env, s);
    // what comes at the skin by itself in the story
    const things = [], bounce = (d, seed, r, lim) => { const u = saw(t / 5.2 + seed), h = lim + 62 * Math.abs(Math.sin(Math.PI * u)) ** 0.8, x = d + 9 * Math.sin(t * 0.5 + seed * 9); press.push({ d: x, side: 1, by: 9 * s.salt * clamp(1 - (h - lim) / 9) }); return [x, h - 5 * clamp(1 - (h - lim) / 9)]; };
    if (s.o2 > 0.01) for (let i = 0; i < 9; i++) { const u = saw(t / 9 + i * 0.618), h = lerp(165, -165, u) , d = -104 + i * 26 + 10 * Math.sin(u * 9 + i), far = (1 - phase(s.o2, 0.04 * i, 0.6 + 0.04 * i)) * 330; const p = at(d, h + far); things.push(() => g.with({ alpha: clamp(Math.min(u, 1 - u) * 12) }, () => oxygen(g, look, p, i + t * 0.5))); }
    if (s.salt > 0.01) range(4, (i) => { const [d, h] = bounce([-50, 6, 52, -96][i], [0.02, 0.43, 0.71, 0.3][i], 15, HALF + 17), p = at(d, h + (1 - phase(s.salt, 0.08 * i, 0.7 + 0.08 * i)) * 300); things.push(() => { sodium(g, look, p); coat(g, look, p, 3.6, 1, t, i); }); });
    sheet(g, look, env, s, t, [...press, ...(s.hold > 0 ? HELD.filter((q) => !q[1]).map(([n, , , r]) => { const h = s[n + "h"], lim = HALF + r; return { d: s[n + "d"], side: Math.sign(h), by: Math.abs(h) > lim - 14 && Math.abs(s[n + "d"] - GATES[n === "su" ? 1 : 0].d) > 34 ? 1.1 * s.hold * Math.max(0, lim - Math.abs(h)) : 0 }; }) : [])]);
    // the gates come down out of the water and settle into their places
    if (s.gates > 0.01) GATES.forEach((q, i) => {
      const [x, y, a] = at(q.d, sink(s, i)); if (!near(env, x - 90, y - 90, x + 90, y + 90)) return;
      if (q.kind === "k") return kgate(g, look, [x, y], a, g.px < 0.9);
      const held = q.d === SG && s.hold > 0 && Math.abs(s.sud - SG) < 24 ? s.hold : 0, own = Math.sin(t * 0.5 + i * 2); sgate(g, look, [x, y], a, lerp(Math.tanh(own * 3), clamp(s.suh / 22, -1, 1), held));
    });
    // potassium in single file, with a water between each two, as in the real gate
    if (s.pot > 0.01) { const step = 24, run = saw(t / 2.6); for (let i = -5; i <= 5; i++) { const h = (i - run) * -step * -1 + 0, H = h + 0, on = phase(Math.abs(H), 60, 88), wide = clamp((Math.abs(H) - 60) / 60), p = at(KG + 22 * wide * Math.sin(i * 2.4 + 1) * (H > 0 ? 1 : -1) * 0, H * (1 + 0.55 * wide)), far = (1 - phase(s.pot, 0.55, 1)) * 260; const pp = [p[0], p[1] - far * Math.sign(H || 1)]; if (i % 2 === 0) things.push(() => { potassium(g, look, pp); if (on > 0) coat(g, look, pp, 5, on, t, i); }); else if (Math.abs(H) < 52) things.push(() => water(g, look, { at: pp, rot: Math.PI / 2 + 0.4 * Math.sin(t + i), scale: 0.95 })); } }
    if (s.sod > 0.01) range(3, (i) => { const h = [80, 104, 92][i] + [2.5, 5, 6][i] * Math.sin(t * 1.1 + i * 2), p = at([0, -48, -88][i] + 3 * Math.sin(t * 0.7 + i), h + (1 - phase(s.sod, 0.1 * i, 0.7 + 0.1 * i)) * 240); things.push(() => { sodium(g, look, p); coat(g, look, p, 3.6, 1, t, i * 0.5); }); });
    if (s.hold > 0.01) {
      const far = (i) => (1 - phase(s.hold, 0.1 * i, 0.65 + 0.1 * i)) * 300, P = (n, i) => at(s[n + "d"], s[n + "h"] + far(i)).slice(0, 2);
      things.push(() => { oxygen(g, look, P("o", 0), 0.5); const na = P("na", 1), kp = P("k", 2); sodium(g, look, na); coat(g, look, na, 3.6, 1, t, 0.4); potassium(g, look, kp); coat(g, look, kp, 5, phase(Math.abs(s.kh), 58, 74), t, 0); ringlet(g, look, { at: P("su", 3), r: 9, rot: 0.3 }); });
    }
    things.forEach((f) => f());
    if (s.wet > 0.01) bath(g, look, env, s, t);
}
/** Water around the lone fat molecule: close about the head, and none that touches the tails. */
function bath(g, look, env, s, t) {
  const c = [LONE * GAP + 2, -46], out = (1 - phase(s.wet, 0, 0.55)) * 540, aside = env.tall ? 0 : 300 * phase(s.dr, 0, 0.36); // on a wide screen the water by the words drifts off the page
  range(6, (i) => { const a = -Math.PI / 2 + (i - 2.5) * 0.62 + 0.07 * Math.sin(t * 1.2 + i), r = 15 + 0.5 * Math.sin(t * 1.7 + i * 2) + out; water(g, look, { at: [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)], rot: a + 0.15 * Math.sin(t + i), scale: 1.1 }); });
  for (let i = -26; i <= 7; i++) for (let j = -7; j <= 5; j++) { const n = i * 31 + j * 77, x = LONE * GAP + (i + 0.5 + 0.28 * spread(n, 1)) * 21, y = (j + 0.5 + 0.28 * spread(n, 2)) * 21, dx = x - c[0], dy = y > -46 ? Math.max(0, y + 2) : y + 46; if (Math.hypot(dx, dy) < 28) continue; const X = x + clamp(dx, -120, 120) * out * 0.014 + (x > 931 ? aside : 0), Y = y + dy * out * 0.014; if (!near(env, X - 14, Y - 14, X + 14, Y + 14)) continue; water(g, look, { at: [X + 2 * Math.sin(t * 0.7 + n), Y + 2 * Math.sin(t * 0.8 + n * 2)], rot: hash(n, 3) * 6 + 0.5 * Math.sin(t * 0.6 + n), scale: 1.1 }); }
}
