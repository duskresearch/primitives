// One molecule of sugar, atom by atom. Twelve waters and six carbon dioxides hold 54 atoms, and each of them is followed from where it came in to where it goes.
// Oxygen from water stays blue and ends up in the air. Oxygen from carbon dioxide stays coral and ends up in the sugar and in new water.
import { add, clamp, hash, lerp, polar, rad, range, smooth, spread, turn, unit, TAU } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { slice, sliceAt, sunlight, viewOf } from "./parts.mjs";

const LIT = unit([-0.8, -0.6]), oval = (a, b, n = 60) => range(n, (i) => { const q = (i / n) * TAU, c = Math.cos(q), s = Math.sin(q); return [a * Math.sign(c) * Math.abs(c) ** 0.86, b * Math.sign(s) * Math.abs(s) ** 0.9]; });
// the stacks: x, y and how many discs. The first is the one the story looks at.
const STACKS = [[-6, 0, 10, 17], [-114, 3, 6, 15], [-82, 36, 8, 16], [-78, -30, 6, 16], [-42, 50, 7, 14], [-42, -44, 4, 15], [-4, 53, 6, 14], [32, 50, 8, 15], [72, 40, 6, 14], [104, 22, 8, 15], [101, -20, 5, 15], [62, -48, 3, 13], [-48, 12, 4, 11]], DISC = 5.6, RD = 17;
const TIES = [[1, 2, 1], [1, 3, 2], [3, 12, 1], [12, 0, 2], [2, 12, 3], [2, 4, 4], [4, 6, 2], [6, 7, 3], [7, 8, 2], [8, 9, 4], [9, 10, 1], [3, 5, 1], [0, 7, 4], [10, 11, 1]];
const eye = (s, g) => space(g ?? { look: { ink: "#000", edge: "#000" } }, { yaw: s.yaw, pitch: s.pitch });

// ---- The atoms. Waters give 12 blue oxygens (w) and 24 hydrogens, carbon dioxides give 6 carbons and 12 coral oxygens.
const WATER = [[0, 0], [-13, 11], [13, 11]], sp = (r, a) => polar(r, rad(a));
const SUGAR = (() => { const C = range(5, (i) => sp(27, -30 + 60 * i)), C6 = add(C[4], sp(25, -150)); return {
  C: [...C, C6], O: [...range(4, (i) => sp(51, -24 + 60 * i)), sp(27, -90), add(C6, sp(24, -146))],
  H: [...range(4, (i) => sp(65, -10 + 60 * i)), ...range(4, (i) => sp(44, -52 + 60 * i)), sp(45, 180), add(C6, sp(21, 155)), add(C6, sp(21, -72)), add(C6, add(sp(24, -146), sp(18, -100)))] }; })();
const ATOMS = [...range(12, (j) => ({ e: "O", from: "water", j })), ...range(12, (i) => ({ e: "O", from: "gas", j: i >> 1, two: i % 2 })), ...range(6, (i) => ({ e: "C", from: "gas", j: i })), ...range(24, (h) => ({ e: "H", from: "water", j: h >> 1, two: h % 2 }))];
const put = ([at, rot = 0], p, m) => add(at, turn([p[0] * m, p[1] * m], rot));
/** Where atom a sits when every molecule is still whole (before) or when everything is made (after). place(kind, i) gives a molecule's middle and turn. */
const before = (a, place, m) => (a.from === "gas" ? put(place("gas", a.j), [a.e === "C" ? 0 : a.two ? 23 : -23, 0], m) : put(place("water", a.j), a.e === "O" ? WATER[0] : WATER[1 + a.two], m));
const after = (a, place, m) => {
  if (a.e === "O" && a.from === "water") return put(place("oxygen", a.j >> 1), [a.j % 2 ? 10 : -10, 0], m);
  if (a.e === "C") return put(place("sugar", 0), SUGAR.C[a.j], m);
  if (a.e === "O") return a.two ? put(place("wet", a.j), WATER[0], m) : put(place("sugar", 0), SUGAR.O[a.j], m);
  return a.two ? put(place("wet", a.j >> 1), WATER[1 + (a.j % 2)], m) : put(place("sugar", 0), SUGAR.H[a.j], m);
};
// ---- The last picture: what went in on one side, what came out on the other
const grid = (c, n, cols, dx, dy, i) => [c[0] + ((i % cols) - (cols - 1) / 2) * dx, c[1] + (Math.floor(i / cols) - (Math.ceil(n / cols) - 1) / 2) * dy];
const tray = (tall) => (kind, i) => { const k = tall ? 0.92 : 1; return {
  gas: () => [grid(tall ? [-78, -262] : [-268, -88], 6, 2, 60 * k, 33, i)], water: () => [grid(tall ? [72, -262] : [-268, 52], 12, 3, 43 * k, 33 * k, i)],
  sugar: () => [tall ? [-88, 192] : [272, -72]], oxygen: () => [grid(tall ? [28, 192] : [222, 66], 6, 2, 44 * k, 32, i)], wet: () => [grid(tall ? [122, 192] : [322, 66], 6, 2, 43 * k, 32, i)] }[kind](); };
const LEDGER = 0.66, turnOf = (a) => (a.from === "gas" ? a.j : a.j >> 1), DIR = unit([0.5, 0.87]), ROW = 16;
const aim = (s) => eye(s).p([STACKS[0][0], STACKS[0][1], STACKS[0][2] * DISC]), tail = (s) => add(aim(s), DIR, -(8.6 * ROW + 6) * (1 - s.go) - 6);

// ---- The steps on the way, inside the grain
const HERO = STACKS[0], POOL = [48, -8, 12];
function steps(s, w, t) {
  const pool = add(w.p(POOL), [0, -14]), bob = (i) => [1.6 * Math.sin(t * 0.7 + i * 2), 1.6 * Math.cos(t * 0.6 + i)], side = (j) => (j < 6 ? -1 : 1), edge = (j, far, z) => w.p([HERO[0] + side(j) * far, HERO[1] - 8, z]);
  const water = (j) => [add(edge(j, 27 + 5 * (j % 2), 4 + (j % 6) * 9.6), bob(j), 0.3), 0.5 * spread(j, 3) + (j < 6 ? 0.5 : -0.5)], studs = (a) => { const n = a.j * 2 + a.two, d = Math.floor((n * 10) / 24), q = rad(-158 + 136 * hash(n, 8) * 0.25 + 136 * 0.75 * ((n % 3) / 2)); return w.p([HERO[0] + RD * Math.cos(q), HERO[1] + RD * Math.sin(q), d * DISC + 2.6]); };
  const air = (k) => [add(s.tallTray ? [-92 + (k % 3) * 90 + 16 * spread(k, 6), -196 + 62 * Math.floor(k / 3) + 12 * spread(k, 5)] : [-158 + k * 63, -126 - 30 * hash(k, 5)], bob(k)), 0.9 * spread(k, 6)], o2 = (k) => [add(edge(k < 3 ? 0 : 6, 34 + 6 * (k % 2), 14 + (k % 3) * 17), bob(k), 0.4), 0.7 * spread(k, 7)], round = (i) => { const q = rad(-90 + 60 * i); return [add(add(pool, polar(27, q)), bob(i), 0.3), q + Math.PI / 2]; };
  const far = (kind, i) => (kind === "water" ? [[-520 - 30 * (i % 4), 40 + 34 * Math.floor(i / 4)]] : [[430 + 60 * (i % 2), -330 + 50 * (i >> 1)]]), done = (kind, i) => (kind === "sugar" ? [pool] : kind === "wet" ? [add(add(pool, polar(36, rad(-60 + 60 * i))), bob(i), 0.4), 0.6 * spread(i, 4)] : [[-150 + k6(i) * 46, -330 - 30 * (i % 2)]]);
  const T = tray(s.tallTray);
  return [
    (a, m) => before(a, far, m),
    (a, m) => (a.from === "gas" ? before(a, far, m) : before(a, (k, j) => water(j), m)),
    (a, m) => (a.from === "gas" ? before(a, far, m) : a.e === "H" ? studs(a) : after(a, (k, i) => o2(i), m)),
    (a, m) => (a.from === "gas" ? before(a, far, m) : a.e === "H" ? studs(a) : after(a, (k, i) => air(i), m)),
    (a, m) => (a.from === "gas" ? before(a, (k, i) => round(i), m) : a.e === "H" ? add(pool, polar(42 + 3 * a.two, rad(15 * (a.j * 2 + a.two) + 6 * Math.sin(t * 0.4)))) : after(a, done, m)),
    (a, m) => after(a, done, m),
    (a, m) => { const u = clamp((s.go - turnOf(a) * 0.13) / 0.33), e = smooth(u), A = before(a, T, m), B = after(a, T, m), k = turnOf(a) * 3 + a.j + (a.two ?? 0) * 7, c = add(add(aim(s), [0, 22]), [34 * spread(k, 21), 20 * spread(k, 22)]), q = [0, 1].map((i) => 2 * c[i] - (A[i] + B[i]) / 2); return [0, 1].map((i) => (1 - e) ** 2 * A[i] + 2 * e * (1 - e) * q[i] + e * e * B[i]); },
  ];
}
const k6 = (i) => i % 6;

const GRAIN = (() => { const G = sliceAt().grains, near = G.reduce((b, q, i) => (q.column === 5 && Math.abs(spread(i, 14)) < Math.abs(spread(b, 14)) ? i : b), 5 * 12 + 3); return { at: G[near].at, lean: 0.3 * spread(near, 14) }; })(), BIG = 300 / 17.2;
const page = {
  live: true, still: 2,
  ask: "How does a leaf make sugar out of air and water?",
  opening: { yaw: -12, pitch: 36, light: 0.55, q: 0, m: 0.2, wide: 0, turn: 0, go: 1, tray: 0, train: 0, glow: 0, veil: 0, west: 1 },
  frame: [-170, -120, 340, 220], tall: [-160, -170, 320, 360],
  title: { set: { yaw: -20, pitch: 40, light: 1, glow: 1 }, frame: [-150, -98, 300, 186], tall: [-100, -120, 200, 230], room: [0.3, 0.1, 1.08, 0.79], tallRoom: [0, 0.1, 1, 0.78] },
  beats: [
    { say: "The cells of a leaf are packed with green grains. Each grain is about five thousandths of a millimeter long, and each one makes sugar.", set: { wide: 1, turn: 1, light: 0.9, glow: 1, pitch: 60, yaw: 0 }, frame: [-2500, -2150, 5000, 3300], tall: [-1500, -2150, 3000, 3900], at: "tr" },
    { say: "Cut one open. It is full of stacks of thin green discs that catch the light. Water from the roots collects around them.", set: { q: 1, light: 0.9, glow: 0.8, m: 0.24, veil: 1 }, frame: [-66, -78, 120, 100], tall: [-54, -92, 96, 124], at: "l" },
    { say: "The caught light pulls the water apart. The small pale pieces, hydrogen, stay on the discs. The oxygen pairs up and lets go.", set: { q: 2, light: 1, glow: 1, m: 0.24, veil: 1, west: 0 }, frame: [-60, -64, 108, 80], tall: [-50, -78, 88, 104], at: "r" },
    { say: "The oxygen you breathe was once part of water.", size: "l", set: { q: 3, light: 0.75, glow: 0.4, m: 0.86, yaw: -6 }, frame: [-190, -178, 380, 262], tall: [-150, -245, 300, 330], at: "bl" },
    { say: "Carbon dioxide drifts in from the air, and six molecules gather between the stacks. The hydrogen goes to them, along with energy from the light.", set: { q: 4, light: 0.6, m: 0.3, pitch: 44, veil: 1 }, frame: [-34, -76, 156, 104], tall: [-10, -86, 116, 130], at: "l" },
    { say: "The carbons are joined one at a time, and hydrogen and oxygen settle around them. This is sugar, made from air and water. The spare oxygen turns back into water.", set: { q: 5, light: 0.5, m: 0.4, pitch: 44, veil: 1, west: 0 }, frame: [2, -62, 92, 98], tall: [6, -66, 84, 92], at: "r" },
    { say: "Count them. Six carbon dioxides and twelve waters went in, and the same 54 atoms came out. The light did the moving, and the sugar keeps some of its energy.", set: { q: 6, m: LEDGER, tray: 1, train: 1, light: 0.85, glow: 0.6, yaw: 0, pitch: 38 }, frame: [-335, -178, 716, 312], tall: [-160, -325, 330, 590], at: "bl" },
  ],
  play: { say: "Push the light in to make sugar. Pull it back and every atom returns, and the energy comes out again. That is sugar burning, in a fire or in you.", set: { q: 6, m: LEDGER, tray: 1, train: 1, light: 0.85, glow: 0.6, yaw: 0, pitch: 38, go: 0.5 }, frame: [-335, -178, 716, 312], tall: [-160, -325, 330, 590], at: "bl" },
  handles: [{ key: "go", min: 0, max: 1, from: 8, label: "How much of the light has gone in", value: (s) => { const n = clamp(Math.floor((s.go - 0.33) / 0.13 + 1.001), 0, 6); return `${Math.round(s.go * 48)} of 48 packets of light have gone in. ${n === 6 ? "The sugar is finished" : n ? `${n} of its 6 carbons ${n > 1 ? "are" : "is"} in place` : "Nothing is built yet"}`; }, at: tail }],
  draw(g, s, env) { scene(g, { ...s, tallTray: env.tall }, env); },
  notes: {
    answer: "Green discs inside the leaf's cells catch sunlight and use its energy to pull water apart. The oxygen from the water goes off into the air. The hydrogen is added to carbon dioxide, and six carbons go into each sugar. The atoms are only rearranged. The sugar keeps some of the light's energy. Making sugar with light is called photosynthesis.",
    meet: [
      ["A log on the fire", "Its weight came mostly from the air. Burning puts the carbon back there, and the heat is old sunlight."],
      ["A willow in a tub", "In the 1600s Jan van Helmont grew a willow for five years. It gained about 75 kilograms and the soil lost almost nothing. He credited the water, and never suspected the air."],
      ["Bubbles on pondweed", "Put a sprig in water in bright sun and strings of tiny bubbles rise from it. They are rich in oxygen."],
      ["A marked atom", "In 1941 Samuel Ruben and Martin Kamen fed algae water with a heavier kind of oxygen. The heavy oxygen came out as gas, which showed where it comes from."],
    ],
    number: ["48", "packets of light, at the very least, go into one molecule of sugar: eight for each molecule of oxygen set free."],
    wrong: ["Plants turn carbon dioxide into oxygen.", "The oxygen they give off comes out of water. The oxygen in carbon dioxide ends up in sugar and in new water."],
    about: { name: "Photosynthesis", wiki: "https://en.wikipedia.org/wiki/Photosynthesis" }, see: ["plants/stoma", "chemistry/covalent-bond", "cells/enzyme", "objects/lighter"],
  },
};

function scene(g, s, env) {
  const { look, t } = env, V = viewOf(g), W = V[2] - V[0], Hh = V[3] - V[1], ang = (s.turn * Math.PI) / 2;
  const cellA = smooth(clamp((W - (env.tall ? 300 : 520)) / (env.tall ? 330 : 420))) * Math.min(1, s.wide * 5);
  if (cellA > 0) g.with({ rot: ang - Math.PI / 2, scale: BIG }, () => g.with({ at: [-GRAIN.at[0], -GRAIN.at[1]] }, () => slice(g, look, { light: 0.4 + 0.5 * s.light, reach: 900, alpha: cellA })));
  if (s.glow > 0) sunlight(g, look, { from: [V[0] - 0.05 * W, V[1] - 0.2 * Hh], to: s.wide > 0.5 ? [lerp(V[0], V[2], 0.5), lerp(V[1], V[3], 0.9)] : [lerp(V[0], V[2], 0.62), lerp(V[1], V[3], 0.86)], wide: Hh * 0.9, strength: s.glow * 0.9, t });
  if (s.tray > 0) hollows(g, look, s);
  g.with({ rot: ang + GRAIN.lean * s.turn }, () => grain(g, look, s, t));
  // the grain sinks into the page on the side where the words are
  if (s.veil > 0 && !env.tall) g.flood(g.linear([V[0], 0], [V[2], 0], range(11, (i) => { const x = i / 10, d = lerp(1 - x, x, s.west); return [x, alpha(look.ground, 0.97 * s.veil * smooth(clamp((0.56 - d) / 0.26)))]; })));
  if (s.glow > 0 && s.wide < 1) g.glow(eye(s).p([HERO[0], HERO[1], HERO[2] * DISC]), 62, look.petal, 0.34 * s.glow * (1 - s.wide));
  if (s.train > 0) train(g, look, s, t);
  if (s.q > 0) atoms(g, look, s, t);
}
/** The grain, opened like a dish: two skins, green fluid, and stacks of discs tied together by thin sheets. */
function grain(g, look, s, t) {
  const w = eye(s, g), skin = mix(look.leaf, look.stem, 0.42), deep = mix(look.leaf, look.ground, 0.5);
  if (s.wide < 0.5) g.shadow(add(w.p([0, 0, -34]), [10, 16]), 165, 62, 0.6);
  for (const [i, [k, z]] of [[0.74, -36], [0.9, -26], [0.98, -14]].entries()) w.extrude({ shape: oval(152 * k, 88 * k), at: [0, 0, z], h: 14, smooth: true, color: shade(skin, -0.1), layer: i * 0.1, edge: i === 0 ? look.edge : shade(skin, -0.32), width: i ? 0.7 : 1.3 });
  w.face(oval(148, 84).map(([x, y]) => [x, y, 0.4]), { color: deep, fill: deep, flat: true, layer: 1 });
  w.extrude({ shape: oval(152, 88), holes: [oval(145, 81)], at: [0, 0, 0], h: 7, smooth: true, color: skin, layer: 2 });
  w.extrude({ shape: oval(142, 78), holes: [oval(137, 73)], at: [0, 0, 0], h: 5, smooth: true, color: shade(look.leaf, 0.12), layer: 2.1 });
  const disc = mix(look.leaf, look.stem, 0.2 + 0.25 * s.light), order = STACKS.map((_, i) => i).sort((a, b) => STACKS[b][1] - STACKS[a][1]);
  for (const [a, b, z] of TIES) { const A = STACKS[a], B = STACKS[b], L = Math.hypot(B[0] - A[0], B[1] - A[1]); w.box({ size: [L, 11, 1.8], at: [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2, z * DISC + 1], turn: [["z", (Math.atan2(B[1] - A[1], B[0] - A[0]) * 180) / Math.PI]], color: shade(look.leaf, -0.02), layer: 3, width: 0.9 }); }
  // two grains of starch, sugar the leaf has put by
  for (const [x, y, r] of [[-66, 64, 6], [-128, -20, 5.5]]) w.sphere({ at: [x, y, 0], r, color: shade(mix(look.root, look.stem, 0.65), -0.16), layer: 3.5, gloss: 0.3 });
  for (const i of order) { const [x, y, n, rd] = STACKS[i]; w.shadow([x + 4, y - 4, 0.8], rd * 1.35, rd * 1.35, 0.4); for (let d = 0; d < n; d++) { const lit = s.light * (0.25 + 0.75 * (d / (n - 1)) ** 2), shimmer = 0.06 * Math.sin(t * 1.4 + d * 0.9 + i * 2) * s.light; w.cylinder({ at: [x, y, d * DISC], r: rd, h: 4.3, color: mix(shade(disc, -0.12), look.petal, clamp(0.36 * lit * (d === n - 1 ? 1.3 : 0.8) + shimmer)), layer: 4 + (order.indexOf(i) * 12 + d) / 400, width: 1, gloss: 0.3 }); } }
  w.done();
}
function ball(g, look, a, p, m) { const r = { O: 14, C: 15, H: 8.5 }[a.e] * m, c = a.e === "O" ? (a.from === "water" ? look.water : look.coral) : a.e === "C" ? mix(look.hull, look.root, 0.24) : look.root; g.circle(p, r, { fill: shade(c, -0.26), stroke: look.edge, width: 1.1 }).circle(add(p, LIT, r * 0.14), r * 0.84, { fill: c }).circle(add(p, LIT, r * 0.42), r * 0.26, { fill: shade(c, 0.62), alpha: 0.9 }); }
function atoms(g, look, s, t) {
  const S = steps(s, eye(s), t), k = Math.min(5, Math.floor(s.q)), f = s.q - k;
  for (const a of ATOMS) { if (a.from === "gas" && s.q <= 3) continue; const id = a.e === "H" ? a.j * 2 + a.two + 40 : a.j + (a.from === "gas" ? 20 : 0), late = 0.42 * (k === 3 && a.from === "gas" ? a.j / 5 : k === 4 && !(a.e === "O" && a.from === "water") ? (a.e === "H" ? (a.two ? a.j >> 1 : a.j % 6) : a.j) / 5 : hash(id, 51)), size = a.e === "H" ? lerp(s.m, 0.3, clamp(1 - Math.abs(s.q - 3))) : s.m, u = f <= 0 ? 0 : smooth(clamp((f - late) / 0.58)), A = S[k](a, s.m), B = u > 0 ? S[k + 1](a, s.m) : A, L = [B[0] - A[0], B[1] - A[1]], sway = 0.12 * spread(id, 52) * Math.sin(Math.PI * u); ball(g, look, a, [A[0] + L[0] * u - L[1] * sway, A[1] + L[1] * u + L[0] * sway], size); }
}
/** The places of the molecules that went in and of the ones that come out, pressed into the page. */
function hollows(g, look, s) { const T = tray(s.tallTray), k = s.tray; for (const a of ATOMS) for (const f of [before, after]) { const p = f(a, T, LEDGER), r = ({ O: 14, C: 15, H: 8.5 }[a.e] + 1.6) * LEDGER * smooth(k); g.circle(add(p, [0.7, 0.9]), r, { fill: shade(look.ground, 0.13) }); } for (const a of ATOMS) for (const f of [before, after]) { const p = f(a, T, LEDGER), r = ({ O: 14, C: 15, H: 8.5 }[a.e] + 1.4) * LEDGER * smooth(k); g.circle(p, r, { fill: shade(look.ground, -0.3) }); } }
/** 48 packets of light, eight for each molecule of oxygen, marching into the tallest stack. */
function train(g, look, s, t) {
  const B = aim(s), side = [-DIR[1], DIR[0]]; for (let n = 0; n < 48; n++) {
    const row = Math.floor(n / 6), col = n % 6, d = 8 + (row + 0.5 * (col % 2)) * ROW - s.go * 8.6 * ROW, a = smooth(clamp(d / 9)) * s.train; if (a <= 0) continue; const c = add(add(B, DIR, -d - 4 - (1 - s.train) * 260), side, (col - 2.5) * 8.4 * lerp(0.62, 1, clamp(d / 90)));
    const wave = range(15, (i) => { const u = i / 14 - 0.5; return add(add(c, DIR, u * 12.5), side, 2.3 * Math.sin(u * TAU * 2.5 - t * 3) * Math.cos(u * Math.PI)); }); g.line(wave, { stroke: look.petal, thick: 3.4, alpha: 0.2 * a, cap: "round" }).line(wave, { stroke: shade(look.petal, 0.25), thick: 1.15, alpha: a, cap: "round" });
  }
}
export default page;
