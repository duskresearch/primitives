// One dive, true to scale from the whole gut down to single cells. One unit is a thousandth of a millimeter, and the origin is the tip of
// one finger on the wall of the small intestine, so numbers stay small where the camera is close. Only the sugars, their doors and their cutters are too big.
import { TAU, add, clamp, hash, lerp, mod, part, polar, range, smooth, spread, sub, through, unit } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { ribbon, stream, track, vessels, wax } from "./parts.mjs";
import { gut, slice } from "./_digestion.mjs";

const wide = gut(false), tall = gut(true), box = (G) => (x, y, w, h) => [(x - G.B[0]) * 1000, (y - G.B[1]) * 1000, w * 1000, h * 1000], F = box(wide), T = box(tall);
const N = 12, GAP = 4.75, BEAD = 2.25, END = 20.3; // sugars in the chain, the distance between them, their size, how far the cutter can go

export default {
  ask: "How does a slice of bread get into your blood?",
  live: true, still: 3.1,
  opening: { open: 0, snip: -17, push: 0, fiber: 0, rich: 0 },
  frame: F(-502, -200, 625, 696), tall: T(-385, -146, 512, 1024),
  title: { set: {}, frame: F(-502, -200, 625, 696), tall: T(-385, -146, 512, 1024), at: "tl", room: [0.42, 0, 1, 1], tallRoom: [0, 0.225, 1, 1] },
  beats: [
    { say: "You swallow, and a ring of muscle closes behind the bite. The ring travels down the tube and pushes the bread ahead of it.", at: "r", frame: F(-44, 48, 88, 84), tall: T(-27, 58, 54, 100) },
    { say: "The stomach is a bag of the same muscle. It kneads the bread with acid for hours, until all of it is a thick soup.", at: "r", frame: F(-92, 200, 220, 262), tall: T(-82, 185, 208, 290) },
    { say: "The soup moves on into the small intestine, as wide as your thumb and 3 to 5 meters long. None of it has reached your blood yet.", at: "bl", frame: F(-244, 398, 148, 80), tall: T(-126, 740, 72, 92) },
    { say: "Its wall is a forest of tiny fingers, each about a millimeter tall.", size: "l", at: "tl", room: [0, 0, 1, 1], frame: [-1500, -800, 3000, 2000], tall: [-480, -200, 960, 1400], flood: "deep" },
    { say: "Every finger is full of blood. Only a wall one cell thick stands between that blood and the soup.", at: "l", set: { open: 1 }, frame: [-150, -44, 300, 340], tall: [-120, -60, 240, 440], flood: "deep" },
    { say: "Bread is mostly starch, which is sugars joined in long chains. Here they are drawn 5,000 times too big.", at: "tl", set: { open: 1 }, room: [0, 0, 1, 1], frame: [-82, -52, 140, 88], tall: [-31, -27, 62, 100], flood: "deep" },
    { say: "A door in the wall takes in one sugar and shuts behind it before the inner side opens. A sugar still on its chain can't get through.", at: "tl", set: { open: 1, push: 1 }, room: [0, 0, 1, 1], frame: [-37, -30, 60, 39], tall: [-21, -22, 38, 58], flood: "deep" },
    { say: "Cutters in the juice snip the chain into pairs. Cutters on the wall split every pair in two.", at: "l", set: { open: 1, snip: 6.6 }, frame: [-36, -36, 78, 70], tall: [-34, -40, 68, 100], flood: "deep" },
    { say: "One at a time, the sugars go through the doors, across a single cell and into the blood.", at: "tr", set: { open: 1, snip: 14.6 }, room: [0, 0, 1, 1], frame: [-38, -32, 88, 74], tall: [-46, -14, 78, 110], flood: "deep" },
    { say: "The doors let in one sugar at a time, so all the starch in the slice has to be cut that small. Then the blood carries the sugar to every part of you.", at: "l", set: { open: 1, snip: 18.6, rich: 1 }, frame: [-96, -40, 560, 400], tall: [-110, 24, 420, 600], tallRoom: [0, 0, 1, 1], flood: "deep" },
  ],
  play: { say: "Drag the cutter along the chain until every sugar is in the blood. Then try to cut the straight chain. That one is fiber.", at: "tl", set: { open: 1, snip: 3, fiber: 1, rich: 0 }, room: [0, 0.1, 1, 1], frame: [-80, -34, 132, 82], tall: [-68, -13, 110, 130], flood: "deep" },
  handles: [{ key: "snip", min: 0, max: END, from: 11, label: "The cutter, from one end of the chains to the other", value: (s) => { const n = range(N, (i) => i).filter((i) => ageOf(i, s.snip) > 5.6).length, left = N - 2 * range(N / 2, (i) => i).filter((i) => ageOf(2 * i, s.snip) >= 0).length; return `${n} sugars in the blood, ${left} still in the chain${s.snip > 13 ? ". The cutter is on the fiber, and nothing comes off" : ""}`; }, at: (s) => cutterAt(s.snip).p }],
  strip: [2, 4, 8, 9], thumb: 6,
  draw(g, s, env) {
    const { look } = env, t = env.t ?? 3.1, G = env.tall ? tall : wide, q = 1 / env.px; // q: pixels to a thousandth of a millimeter
    const V = [env.view[0] / 1000 + G.B[0], env.view[1] / 1000 + G.B[1], env.view[2] / 1000 + G.B[0], env.view[3] / 1000 + G.B[1]];
    if (q > 0.45) g.flood(look.deep);
    if (q < 1) g.with({ at: [-G.B[0] * 1000, -G.B[1] * 1000], scale: 1000 }, () => { G.draw(g, look, t, V, q * 1000); if (V[1] < 0) slice(g, look, [6, -76]); });
    if (q > 0.006) forest(g, look, env, s, t, q);
  },
  notes: {
    answer: "Muscles squeeze the bread along a tube more than 5 meters long, and juices cut its starch into smaller and smaller pieces. In the small intestine the last cut leaves single sugars. Only those fit through the doors in the wall, which is one cell thick, and blood waits on the other side. This is digestion.",
    meet: [
      ["Bread that turns sweet", "Chew a bite of plain bread for a minute. It starts to taste sweet, because your spit holds the same kind of cutter and has begun on the starch."],
      ["Milk", "Milk sugar is a pair. Many adults no longer make the cutter that splits it, so it stays in the gut, and bacteria turn it into gas."],
      ["Fiber", "The kind drawn here, cellulose, is a chain of the same sugar with every second one turned over. No cutter of yours fits it, so most of it goes all the way through."],
      ["Eating upside down", "The ring of muscle pushes food along without any help from gravity. That is how astronauts swallow, and how a horse drinks with its head down."],
    ],
    number: ["4 grams", "All the sugar dissolved in your blood at any moment, about a teaspoon. One slice of bread holds about three times as much."],
    wrong: ["Food gets into your body in the stomach.", "The stomach mostly mixes and stores it. Nearly all of the food goes in through the wall of the small intestine."],
    about: { name: "Digestion", wiki: "https://en.wikipedia.org/wiki/Digestion" }, see: ["cells/enzyme", "body/alveolus", "cells/cell-membrane", "body/heartbeat"],
  },
};

// ---- The forest: fingers on the bottom of one bend ------------------------------------------------------------------------------
const HIGH = { 0: 800, "-1": 470, "-2": 420, "-3": 440, "-4": 520, "-5": 640, 1: 690, 2: 755, 3: 610, 4: 720 }, BOW = 31000, PITCH = 186, MOST = 22;
const tallOf = (i, row) => (HIGH[i] ?? 500 + 340 * hash(i, 3)) * (row ? 0.92 - 0.03 * row : 1);
/** The middle line of finger i, from its root on the wall to the middle of its round tip. row: 0 in front, 1 and 2 behind. */
function finger(i, row, t) {
  const a = ((i + row * 0.37) * PITCH) / BOW, n = [-Math.sin(a), -Math.cos(a)], root = [BOW * Math.sin(a), 800 - BOW * (1 - Math.cos(a)) - row * 46], h = tallOf(i, row), r = i || row ? 54 + 12 * hash(i, row + 5) : 65, k = i || row ? 1 : 0;
  const sway = k * (spread(i, row + 9) * 36 + 20 * Math.sin(t * 0.8 + i * 1.3 + row)), end = h - r;
  return { r, pts: range(9, (j) => { const u = j / 8; return [root[0] + n[0] * end * u + sway * u * u, root[1] + n[1] * end * u + (row ? 130 : 40) * (j === 0)]; }) };
}
function forest(g, look, env, s, t, q) {
  const skin = mix(look.muscle, look.bone, 0.3), [x0, , x1] = env.view, all = range(2 * MOST + 1, (k) => k - MOST).filter((i) => i * PITCH > x0 - 250 && i * PITCH < x1 + 250), base = (i, up = 0) => { const a = (i * PITCH) / BOW; return [(BOW - up) * Math.sin(a), 800 - BOW + (BOW - up) * Math.cos(a)]; };
  const come = smooth(part(q, 0.03, 0.075));
  if (come < 1) g.line(all.map((i) => { const f = finger(i, 0, t); return [f.pts[0], f.pts[8]]; }), { stroke: skin, thick: 130, cap: "round" });
  if (come > 0.01) g.with({ alpha: come }, () => woods(g, look, env, s, t, q, skin, all, base));
}
function woods(g, look, env, s, t, q, skin, all, base) {
  const [x0, , x1] = env.view, round = (f) => { const o = ribbon(f.pts, f.r, true); return q > 0.9 ? through(o, 4, true) : o; };
  for (const row of [3, 2, 1]) for (const i of all) { const f = finger(i, row, t); wax(g, round(f), mix(skin, look.deep, 0.32 + 0.18 * row), { depth: 22, steps: 2 }); }
  if (s.rich < 0.99) g.with({ alpha: 1 - s.rich }, () => crumbs(g, look, env, t));
  for (const i of all) {
    if (!i && s.open > 0.98) continue;
    const f = finger(i, 0, t); wax(g, round(f), skin, { depth: f.r * 0.42, steps: q > 0.9 ? 7 : 4, width: 1.2 });
    // the blood inside goes up one side and down the other, and shows faintly through the skin
    const loop = [...f.pts.map((p) => [p[0] - 0.5 * f.r, p[1]]), ...range(11, (j) => polar(0.5 * f.r, Math.PI * (1 + (j + 1) / 12), f.pts[8])), ...f.pts.map((p) => [p[0] + 0.5 * f.r, p[1]]).reverse()], red = mix(look.blood, look.muscle, 0.35);
    g.line(loop, { stroke: red, thick: 17, alpha: 0.2 }); g.line(loop, { stroke: red, thick: 8, alpha: 0.4 });
  }
  // fingers cut open from the tip down: the one in the middle, and its neighbors at the end of the story
  for (const i of [-2, -1, 1, 2, 3, 0]) {
    const k = i ? smooth(part(s.rich, 0.1 + 0.12 * Math.abs(i), 0.6 + 0.12 * Math.abs(i))) : s.open; if (k < 0.01 || (i && (i * PITCH > x1 + 120 || i * PITCH < x0 - 120))) continue;
    const f = finger(i, 0, t), low = lerp(-30, 1000, k), draw = () => cut(g, look, env, s, t, q, i);
    if (!i) g.with({ clip: [[-120, -60], [120, -60], [120, low - 24], [-120, low + 24]] }, draw);
    else { const top = f.pts[8], lean = (f.pts[8][0] - f.pts[2][0]) / (f.pts[2][1] - f.pts[8][1]); g.with({ clip: [[top[0] - 150, top[1] - 90], [top[0] + 150, top[1] - 90], [top[0] + 150, top[1] + low], [top[0] - 150, top[1] + low]] }, () => g.with({ at: [top[0], top[1] - f.r], rot: Math.atan(lean), scale: f.r / R }, draw)); }
  }
  if (env.view[3] > 700) ground(g, look, all, base, skin, q);
  if (q > 2.5) sugars(g, look, s, t, smooth(part(q, 2.5, 3.5)));
}
/** The wall the fingers stand on, cut across: a dip between every two of them, and the two vessels that feed them all. */
function ground(g, look, all, base, skin, q) {
  const dip = (i) => range(11, (j) => { const v = j / 10; return base(i + lerp(finger(i, 0, 0).r / PITCH, 1 - finger(i + 1, 0, 0).r / PITCH, v), 34 - 122 * Math.sin(Math.PI * v) ** 0.72); }), gaps = all.slice(0, -1).map(dip), top = [base(all[0] - 0.5, 26), ...gaps.flat(), base(all.at(-1) + 0.5, 26)];
  g.poly([...top, base(all.at(-1) + 0.5, -900), base(all[0] - 0.5, -900)], { fill: skin });
  // under the lining, the same muscle that squeezed the bread along
  const under = (up) => range(41, (j) => base(lerp(all[0] - 0.5, all.at(-1) + 0.5, j / 40), up + 7 * Math.sin(j * 1.7 + up))); g.poly([...under(-430), ...range(41, (j) => base(lerp(all.at(-1) + 0.5, all[0] - 0.5, j / 40), -900))], { fill: mix(look.muscle, look.body, 0.18), stroke: look.edge, width: 1.1 }); g.line(range(7, (j) => under(-486 - j * 58)), { stroke: shade(look.muscle, -0.32), thick: 5, alpha: 0.6 });
  g.line(gaps, { stroke: look.edge, width: 1.2 }); g.line(gaps.map((p) => p.map(([x, y]) => [x + 5, y + 9])), { stroke: shade(skin, 0.4), thick: 9, alpha: 0.6 });
  const pipe = (pts, thick, c) => { g.line(pts, { stroke: look.edge, thick: thick + 2.4 / q, cap: "round" }); g.line(pts, { stroke: shade(c, -0.22), thick, cap: "round" }); }, lit = (pts, thick, c) => g.line(Array.isArray(pts[0][0]) ? pts.map((p) => p.map(([x, y]) => [x - thick * 0.14, y - thick * 0.16])) : pts.map(([x, y]) => [x, y - thick * 0.16]), { stroke: c, thick: thick * 0.5, cap: "round" });
  const run = (up) => range(41, (j) => base(lerp(all[0] - 0.5, all.at(-1) + 0.5, j / 40), up)), red = mix(look.blood, look.muscle, 0.25), blue = mix(look.spent, look.vein, 0.25), feed = (k, up) => all.map((i) => through([base(i + k * 3.1, up), base(i + k * 1.6, up + 74), base(i + k * 0.9, 40), base(i + k * 0.9, 120 + 30 * Math.abs(k))], 6));
  for (const [k, up, w, c] of [[0.1, -300, 58, blue], [-0.1, -196, 40, red]]) { const f = feed(k, up); pipe(f, 13, c); pipe(run(up), w, c); lit(f, 13, c); lit(run(up), w, shade(c, 0.14)); }
}
/** What is left of the bread, drifting over the fingers. */
function crumbs(g, look, env, t) {
  const c = mix(look.nerve, look.bone, 0.42);
  for (let i = 0; i < 54; i++) { const r = 13 + 46 * hash(i, 2) ** 2.4, x = mod(hash(i, 4) * 5200 + t * (26 + 30 * hash(i, 6)), 5200) - 2600, y = -50 - r - (130 - r) * hash(i, 8) + 18 * Math.sin(t * 0.6 + i); wax(g, range(9, (j) => polar(r * (0.74 + 0.4 * hash(i * 9 + j, 5)), (j / 9) * TAU + t * 0.12 * spread(i, 7), [x, y])), c, { depth: r * 0.4, steps: 2 }); }
}

// ---- One finger, cut open --------------------------------------------------------------------------------------------------------
const R = 65, DEEP = 20, CELL = 10, BLOOD = 36, SIDE = R * (Math.PI / 2);
/** A point of the wall. a: distance along it from the very top, to the right. up: distance out of the wall, minus for into it. */
const wall = (a, up = 0) => (Math.abs(a) <= SIDE ? [(R + up) * Math.sin(a / R), R - (R + up) * Math.cos(a / R)] : [Math.sign(a) * (R + up), R + Math.abs(a) - SIDE]);
const lane = (k) => through([[0, 790], [0, 400], [0, 120], [0, 62], [k * 1.6, 42], [k * 8, 30.6], ...[24, 36, 50, 66, 80, 90].map((d) => [k * BLOOD * Math.sin((d / 180) * Math.PI), R - BLOOD * Math.cos((d / 180) * Math.PI)]), [k * BLOOD, 130], [k * BLOOD, 400], [k * BLOOD, 790]], 8);
const LANE = { 1: track(lane(1)), "-1": track(lane(-1)) }, FORK = 740, FLOW = 14, RUNGS = range(18, (i) => [104 + (i >> 1) * 74 + (i % 2) * 31, i % 2 ? 1 : -1]).map(([y, k]) => through([[0, y + 9], [k * 12, y + 1], [k * 24, y + 4], [k * BLOOD, y + 15]], 6));
const outline = (up) => range(241, (i) => wall((i - 120) * 7, up));

function cut(g, look, env, s, t, q, i) {
  const meat = mix(look.muscle, look.bone, 0.42), near = smooth(part(q, 2.5, 3.5));
  g.poly(outline(0), { fill: meat, stroke: look.edge, width: 1.3 });
  if (near < 1) {
    g.line(range(168, (k) => [wall((k - 84) * CELL, -DEEP), wall((k - 84) * CELL, 0)]), { stroke: shade(meat, -0.42), width: 0.9, alpha: 0.8 });
    g.poly(range(168, (k) => range(14, (j) => polar(2.1, (j / 14) * TAU, wall((k - 83.5) * CELL, -13.5)))), { fill: mix(look.muscle, look.deep, 0.5) });
    g.line(outline(-1.4), { stroke: shade(meat, 0.45), thick: 2, alpha: 0.8 });
  }
  const core = mix(look.body, look.deep, 0.35); g.poly(outline(-DEEP), { fill: core, stroke: look.edge, width: 1.1 });
  vessels(g, look, RUNGS.map((pts) => ({ pts, r: 2.5, wall: 0.7, kind: "capillary", color: mix(look.blood, look.muscle, 0.45) })), { open: false });
  vessels(g, look, [{ pts: LANE[1].pts, r: 5.4, wall: 0.9, kind: "capillary" }, { pts: LANE[-1].pts, r: 5.4, wall: 0.9, kind: "capillary" }]);
  for (const k of [1, -1]) stream(g, look, LANE[k], { r: 5.2, size: 3.75, gap: 18, go: t * FLOW + (k > 0 ? 0 : 9) + i * 7, dim: 0.06, oxygen: (u) => 1 - 0.55 * smooth(part(u, 0.4, 1)), seed: 3 + k });
  if (s.rich > 0.01) for (const k of [1, -1]) for (let j = 0; j < 30; j++) { const d = FORK + mod(t * FLOW + j * 25 + i * 9, 750), { p, dir } = LANE[k].at(d); const c = add(p, [-dir[1], dir[0]], 2.6 * spread(j, 5)), o = { fill: sugarOf(look), stroke: look.edge, width: 0.8 }, a = clamp((d - FORK) / 12) * clamp((s.rich * 800 - d + FORK) / 40); if (a > 0.01) g.with({ at: c, rot: d * 0.08, scale: lerp(3.3, 2.5, near), alpha: a }, () => (q > 1.6 ? g.poly(HEX, o) : g.circle([0, 0], 1, o))); }
  if (near < 0.01 || i) return;
  g.with({ alpha: near }, () => {
    for (let k = -84; k < 84; k++) { const a = k * CELL, mid = a + CELL / 2, v = env.view, m = wall(mid, -8); if (m[0] < v[0] - 16 || m[0] > v[2] + 16 || m[1] > v[3] + 16 || m[1] < v[1] - 16) continue; cellOf(g, look, mid, k, q, meat, s, t); }
  });
}
/** One cell of the wall: tall, with a brush on the soup side, a door at each end and its nucleus low down. */
function cellOf(g, look, mid, k, q, meat, s, t) {
  const h = CELL / 2 - 0.12, side = [mid - h, mid + h], in0 = (a) => wall(a, -DEEP + 0.3), tint = mix(meat, look.bone, 0.1 * hash(k, 3));
  if (q > 5) g.line([-4.75, -4.5, 4.5, 4.75].map((d) => mid + d).map((a, j) => [wall(a, -0.3), wall(a, 1.5 + 0.3 * hash(j, k))]), { stroke: shade(meat, 0.25), thick: 0.3, cap: "round" });
  wax(g, [...range(5, (j) => wall(lerp(side[0], side[1], j / 4), 0)), ...range(5, (j) => in0(lerp(side[1], side[0], j / 4)))], tint, { depth: 2.4, steps: q > 6 ? 5 : 2 });
  const c = wall(mid + (hash(k, 4) > 0.5 ? 0.9 : -0.9), -13.2), rot = Math.abs(mid) < SIDE ? mid / R : (Math.sign(mid) * Math.PI) / 2;
  g.with({ at: c, rot }, () => { wax(g, range(26, (j) => [2.1 * Math.cos((j / 26) * TAU), 3 * Math.sin((j / 26) * TAU)]), mix(look.muscle, look.deep, 0.42), { depth: 0.9, width: 1 }); g.circle([0.4, 0.6], 0.6, { fill: look.deep, alpha: 0.6 }); });
  const [top, low, up2, low2] = doors(mid, s, t);
  door(g, look, wall(mid, 0), rot, 1, top, low, q); door(g, look, wall(mid, -DEEP), rot, 0.74, up2, low2, q);
}
const JAW = [[0.02, -2.6], [0.02, -3.5], [0.35, -4.4], [1.7, -4.8], [3.3, -4.1], [4.25, -2.1], [4.35, 0], [4.25, 2.1], [3.3, 4.1], [1.7, 4.8], [0.35, 4.4], [0.02, 3.5], [0.02, 2.6], [1.3, 2.1], [2.3, 1.1], [2.5, 0], [2.3, -1.1], [1.3, -2.1]];
/** A door like an airlock: two jaws that can open at the top or at the bottom. */
function door(g, look, at, rot, scale, top, low, q) {
  g.with({ at, rot, scale }, () => {
    g.ellipse([0, 0], 2.9, 3.6, { fill: look.deep });
    for (const m of [1, -1]) wax(g, through(JAW.map(([x, y]) => { const a = (y < 0 ? top : -low) * 0.74 * clamp(Math.abs(y) / 2.6), u = x - 3.6, c = Math.cos(a), n = Math.sin(a); return [m * (3.6 + u * c - y * n), u * n + y * c]; }), q > 6 ? 6 : 3, true), look.bone, { depth: 1, steps: q > 14 ? 9 : q > 6 ? 5 : 2, width: 1.1 });
  });
}

// ---- The chain, its cutter, and the way of every sugar ---------------------------------------------------------------------------
const sugarOf = (look) => mix(look.nerve, look.bone, 0.16), HOLD = 20, HALF = ((N * GAP) / 2) * (R / (R + HOLD));
/** How long ago (in links of the cutter's way) the pair with sugar i was cut free. Below 0 it is still in the chain. */
function ageOf(i, snip) { return snip - (2 * Math.floor(i / 2) + 1.8); }
const SITE = [20, 20, 0, 0, -20, -20], doorOf = (i) => SITE[i >> 1] + (i % 2 ? -5 : 5), slide = (a, x, y) => smooth(part(a, x, y));
const doors = (mid, s, t) => {
  let top = 0, low = 0, up2 = 0, low2 = 0;
  for (let i = 0; i < N; i++) if (doorOf(i) === mid) { const a = ageOf(i, s.snip); if (a < 2 || a > 6) continue; top = Math.max(top, slide(a, 2.1, 2.6) * (1 - slide(a, 3.2, 3.5))); low = Math.max(low, slide(a, 3.5, 3.8) * (1 - slide(a, 4.2, 4.5))); up2 = Math.max(up2, slide(a, 4.4, 4.7) * (1 - slide(a, 5.05, 5.2))); low2 = Math.max(low2, slide(a, 5.15, 5.35) * (1 - slide(a, 5.7, 5.95))); }
  if (mid === -5 && s.push > 0) top = Math.max(top, slide(s.push, 0.2, 0.8) * (0.84 - 0.16 * Math.max(0, Math.sin(t * 5)) * Math.max(0, Math.sin(t * 1.1))));
  return [top, low, up2, low2];
};
const hang = range(11, (j) => wall(lerp(HALF, -HALF, j / 10), HOLD)), stuck = [[37, 15.4], [31.6, 16.8], [26, 17.8], [20.4, 18.4], [14.6, 18.7], [9, 18.6], [3.6, 18.6], [-1.6, 16.6], [-5, 12.2], [-5.7, 6], [-5, 0]].map(([a, up]) => wall(a, up));
const tail = unit(sub(wall(-HALF - 0.5, HOLD), wall(-HALF + 0.5, HOLD))), last = wall(-HALF, HOLD);
/** Where the cutter is when it has gone past `snip` sugars: along the chain, then straight on along the fiber. */
function cutterAt(snip) {
  if (snip > N) return { p: add(last, tail, (snip - N) * GAP), rot: Math.atan2(-tail[1], -tail[0]) };
  const a = HALF - (snip / N) * 2 * HALF, out = snip < 0 ? -3.4 * snip : 0; return { p: wall(a, HOLD + out), rot: a / R };
}
const HEX = range(48, (i) => { const a = (i / 48) * TAU; return polar(0.975 + 0.04 * Math.cos(6 * a), a); });
function bead(g, look, p, rot, over = 1, color = sugarOf(look)) {
  g.with({ at: p, rot, scale: BEAD }, () => {
    wax(g, range(14, (j) => polar(0.3, (j / 14) * TAU, [0.5, -0.98 * over])), shade(color, 0.12), { depth: 0.12, width: 1 });
    wax(g, HEX, color, { depth: 0.4, steps: g.px < 0.03 ? 9 : 5, width: 1.2 });
  });
}
const links = (g, look, P, c) => { g.line(P, { stroke: look.edge, thick: 1.5 }); g.line(P, { stroke: shade(c, -0.3), thick: 1 }); };
function sugars(g, look, s, t, a) {
  const c = sugarOf(look), T0 = track(through(hang.map((p, j) => [lerp(p[0], stuck[j][0], s.push), lerp(p[1], stuck[j][1], s.push)]), 5)), first = range(N / 2, (i) => i).filter((i) => ageOf(2 * i, s.snip) >= 0).length * 2;
  g.with({ alpha: a }, () => {
    // cutters that stand on the wall
    for (const site of [20, 0, -20]) { const bite = Math.max(0, ...range(N, (i) => (SITE[i >> 1] === site ? slide(ageOf(i, s.snip), 1, 1.45) * (1 - slide(ageOf(i, s.snip), 1.9, 2.3)) : 0))); g.with({ at: wall(site, 9.2), rot: site / R }, () => wax(g, through([[-0.7, 9.4], [-0.75, 4.6], [-1.5, 3], [-3.1, 1.5], [-3.2, -0.9], [-1.9, -1.9], [-0.7, -1], [0, -2.3 - 2.3 * bite], [0.7, -1], [1.9, -1.9], [3.2, -0.9], [3.1, 1.5], [1.5, 3], [0.75, 4.6], [0.7, 9.4]], 6, true), look.vein, { depth: 1, steps: 6, width: 1.2 })); }
    // sugars already free
    for (let i = 0; i < first; i++) { const p = wayOf(i, ageOf(i, s.snip), t); if (i % 2 === 0 && ageOf(i, s.snip) < 1.5) links(g, look, [p.p, wayOf(i + 1, ageOf(i + 1, s.snip), t).p], c); g.with({ alpha: p.a }, () => bead(g, look, p.p, p.rot)); }
    const cutter = cutterAt(s.snip), closing = s.snip > 0 && s.snip < N ? Math.exp(-(((mod(s.snip + 1, 2) - 1) / 0.32) ** 2)) : 0.3 + 0.3 * Math.sin(t * 4) * clamp(s.snip - N);
    jaws(g, look, cutter, 0, closing);
    // the chain, and the fiber: the same sugars, but every second one upside down
    const P = range(N - first, (j) => { const i = j + first, w = T0.at(T0.L - (N - 1 - i + lerp(0.5, 0, s.push)) * GAP), n = [w.dir[1], -w.dir[0]]; return { p: add(w.p, n, 0.45 * Math.sin(t * 1.3 + i * 0.55) * clamp((N - 1 - i) / 3 + 1 - s.push)), rot: Math.atan2(-w.dir[1], -w.dir[0]) }; });
    if (P.length) { links(g, look, P.map((b) => b.p), c); for (const b of P) bead(g, look, b.p, b.rot); }
    if (s.fiber > 0.01) { const f = mix(c, look.bone, 0.34), off = [-70 * (1 - smooth(s.fiber)), -46 * (1 - smooth(s.fiber))], Q = range(7, (j) => add(add(last, tail, (j + 1.5) * GAP), off)); links(g, look, Q, f); Q.forEach((p, j) => bead(g, look, p, Math.atan2(-tail[1], -tail[0]), j % 2 ? -1 : 1, f)); }
    jaws(g, look, cutter, 1, closing);
  });
}
/** The cutter that swims in the juice, several sugars wide, as the real one is. front: 0 the part behind the chain, 1 its two lips. */
function jaws(g, look, { p, rot }, front, closing) {
  g.with({ at: p, rot }, () => {
    if (!front) { wax(g, through([[-8.6, -1], [-7.6, -6], [-3, -9.2], [3.4, -8.8], [8, -5.4], [8.8, 0.4], [6.8, 5], [2, 7.2], [-3.6, 6.8], [-7.6, 4]], 5, true), shade(look.vein, -0.42), { depth: 2.4 }); return; }
    for (const m of [-1, 1]) { const k = m < 0 ? 1 : 0.8; const end = m < 0 ? 8.5 : 7.7; wax(g, through([[m < 0 ? -8.3 : -7.9, 2.9 * m], [-7.6 * k, 6 * m * k], [-3, 9.2 * m * k], [3.4, 8.8 * m * k], [8 * k, 5.6 * m * k], [end, 2.9 * m], [4, 3 * m], [1.5, 2.9 * m], [0, m * (2.7 - 2.5 * closing)], [-1.5, 2.9 * m], [-4, 3 * m]], 5, true), look.vein, { depth: 2, steps: 5, width: 1.3 }); }
  });
}
/** Where sugar i is, a links after its pair was cut free: down to the wall, split, through a door, across the cell, into the blood and away. */
function wayOf(i, a, t) {
  const b = i % 2 ? -1 : 1, from = HALF - ((2 * (i >> 1) + 1) / N) * 2 * HALF, site = SITE[i >> 1], goal = doorOf(i), k = Math.sign(goal);
  const mid = lerp(from, site, slide(a, 0, 1.2)), gap = lerp(lerp((GAP / 2) * (R / (R + 15)), 6.3, slide(a, 1.4, 2)), 5, slide(a, 2.2, 2.9));
  let up = lerp(HOLD, 14.2, slide(a, 0, 1.2)); up = lerp(up, 6, slide(a, 1.9, 2.8)); up = lerp(up, 0, slide(a, 2.8, 3.2)); up = lerp(up, -DEEP, slide(a, 3.75, 5)); up = lerp(up, BLOOD - R, slide(a, 5.2, 5.7));
  if (a < 5.6) return { p: wall(mid + b * gap, up), rot: (mid + b * gap) / R + slide(a, 1.4, 3) * b * 0.5, a: 1 };
  const e = slide(a, 5.6, 6.6), here = FORK + Math.max(0, Math.abs(goal / R) * BLOOD - 6), span = 190, d1 = FORK + mod(t * FLOW + ((i * 5) % 12) * (span / 12), span), d = lerp(here, d1, e), { p, dir } = LANE[k].at(d), q = wall(goal, BLOOD - R), f = slide(a, 5.6, 5.9);
  return { p: add([lerp(q[0], p[0], f), lerp(q[1], p[1], f)], [-dir[1], dir[0]], 2.4 * spread(i, 5) * e), rot: b * 0.5 + d * 0.08, a: lerp(1, clamp(Math.min((d - FORK) / 10 + 0.05, (FORK + span - d) / 14)), e) };
}
