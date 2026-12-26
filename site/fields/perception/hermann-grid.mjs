import { TAU, clamp, lerp, polar, range } from "../../engine/math.mjs";
import { shade } from "../../engine/color.mjs";
import { answer, card, cell } from "./parts.mjs";

// Black tiles on a cream panel. The middles of the streets run along every multiple of S. Bent streets still meet squarely at every crossing.
const S = 100, COLS = 11, TOP = -6, ROWS = 12, EDGE = 41, K = TAU / S, X = 1000, OFF = 1400;
const wave = (bend, t) => bend * Math.sin(K * t), half = (bend, gap, t) => (gap / 2) * Math.hypot(1, bend * K * Math.cos(K * t)); // the same width all the way along the bend
const panel = [-EDGE, TOP * S - EDGE, COLS * S + 2 * EDGE, ROWS * S + 2 * EDGE], [PX, PY, PW, PH] = panel;
/** 1 on a street, 0 on a tile */
const bright = (s) => (x, y) => { const u = x - wave(s.bend, y), v = y + wave(s.bend, x); return Math.abs(u - Math.round(u / S) * S) < half(s.bend, s.gap, y) || Math.abs(v - Math.round(v / S) * S) < half(s.bend, s.gap, x) ? 1 : 0; };
// a phone puts the words under the drawing, so there everything happens near the bottom edge of the panel
const low = (env) => (env.tall ? 500 : 0), lie = (env) => (env.tall ? [100, 300] : [100, 0]);
const RIGHT = [0, -0.05, 0.64, 1.05], CLOSE = [-0.05, -0.05, 0.64, 1.05];

export default {
  ask: "Why do gray spots flicker where nobody drew them?",
  opening: { bend: 0, gap: 22, cover: -OFF, east: 0, one: -OFF, two: OFF, long: -OFF },
  frame: [-EDGE, -330, 640, 660], tall: [-EDGE, 100, 480, 560],
  title: { set: {}, frame: [-EDGE, -480, 660, 960], tall: [-EDGE, -197, 480, 852], room: [0.575, -0.05, 1.02, 1.05], tallRoom: [0, 0, 1, 0.82], at: "bl" },
  beats: [
    { say: "Black tiles, with cream streets between them. Gray spots flicker at the crossings. Look straight at one and it goes out.", at: "r", set: {}, frame: [361, -390, 780, 780], tall: [581, -385, 560, 1042], room: RIGHT, tallRoom: [0, 0, 1, 0.86] },
    { say: "Go right up to a crossing. Lay a card over it with three holes: two on crossings and one on the street between them. All three show the same clean cream.", at: "r", set: { cover: 0 }, frame: [X - 118, -180, 259, 256], tall: [X - 95, 226, 236, 429], room: CLOSE, tallRoom: [0, 0, 1, 0.84] },
    { say: "One idea begins in the eye. Many cells there each watch a small round patch. Light in the middle speeds them up. Light around the edge slows them down.", at: "r", set: { east: 50, one: 0 }, frame: [X + 2.5, -41, 87, 82], tall: [X + 2, 430, 96, 140], room: [0, 0, 0.652, 1] },
    { say: "On a street, light reaches the edge from two sides. At a crossing it comes from four, and the cell drops to a third. So the crossing should look darker.", at: "r", set: { one: -150, two: 0 }, frame: [X - 118, -224, 259, 282], tall: [X - 105, 208, 246, 447], room: CLOSE, tallRoom: [0, 0, 1, 0.84] },
    { say: "Now bend the streets, and the spots fade.", size: "l", at: "tl", set: { bend: 11 }, frame: [160, PY, 780, 420], tall: [270, PY, 560, 960], room: [0, 0.28, 1, 1.1], tallRoom: [0, 0.23, 1, 1.03] },
    { say: "Put the two cells back. They fire almost exactly as they did before, so they can't be the whole answer.", at: "r", set: { bend: 11, one: -150, two: 0 }, frame: [X - 175, -235, 316, 320], tall: [X - 135, 143, 276, 514], room: CLOSE, tallRoom: [0, 0, 1, 0.86] },
    { say: "Farther in, the brain has cells that watch long, thin patches. They answer to straight edges, and the spots seem to need them. How these cells make gray is still being worked out.", at: "l", set: { long: 0 }, frame: [-EDGE, -222, 330, 430], tall: [-EDGE, 15, 370, 640], room: [0.36, 0.06, 1, 1], tallRoom: [0, 0, 1, 0.8] },
  ],
  play: { say: "Pull a street sideways to bend them all. Find the smallest bend that puts out every spot. Then try it with wider streets.", at: "l", set: { bend: 0, long: 0 }, frame: [-EDGE, -300, 600, 600], tall: [-EDGE, -190, 460, 846], room: [0.36, -0.05, 1.02, 1.05], tallRoom: [0, 0, 1, 0.85] },
  handles: [
    { key: "bend", min: -15, max: 15, label: "How far the streets bend", from: 8, keeps: true, value: (s, env) => { const at = lie(env), best = along(bright({ bend: 0, gap: s.gap }), at, s.gap), k = Math.round((100 * Math.max(0, along(bright(s), at, s.gap))) / best); return Math.abs(s.bend) < 0.5 ? "The streets are straight, and the long cell fires at full strength" : `The streets swing ${Math.round(Math.abs(s.bend))} percent of a block to each side, and the long cell fires at ${k} percent`; }, at: (s, env) => [300 + s.bend, lie(env)[1] + 25] },
    { key: "gap", min: 8, max: 46, label: "Width of the streets", from: 8, keeps: true, value: (s) => `Each street is ${Math.round((100 * s.gap) / (S - s.gap))} percent as wide as a tile`, at: (s, env) => { const y = lie(env)[1] - 50; return [300 + half(s.bend, s.gap, y), y]; } },
  ],
  strip: [1, 4, 5, 7],
  draw(g, s, env) {
    const { look } = env, [x0, y0, x1, y1] = env.view, near = clamp((0.62 - g.px) / 0.3), lit = bright(s);
    for (let i = 0; i < 14; i++) { const d = 3 + i * 1.3; g.rect(PX + d * 0.7, PY + d, PW, PH, { r: 3 + i, fill: look.shadow, alpha: 0.035 }); }
    g.rect(PX, PY + 5, PW, PH, { r: 3, fill: shade(look.enamel, -0.3), stroke: look.edge, width: 1.1 }).rect(PX, PY, PW, PH, { r: 3, fill: look.enamel, stroke: look.edge, width: 1.1 });

    // every tile has the same shape, bent or straight, so one outline is worked out and laid down everywhere
    const shape = tile(s.bend, s.gap), inner = shape.map(([x, y]) => [50 + (x - 50) * 0.955, 50 + (y - 50) * 0.955]), spots = [];
    for (let j = TOP; j < TOP + ROWS; j++) for (let i = 0; i < COLS; i++) if ((i + 1.3) * S > x0 && (i - 0.3) * S < x1 && (j + 1.3) * S > y0 && (j - 0.3) * S < y1) spots.push([i * S, j * S]);
    const lay = (v) => spots.map((o) => v.map((p) => [p[0] + o[0], p[1] + o[1]]));
    g.poly(lay(shape), { fill: look.jet });
    if (near > 0) { const n = shape.length / 4, q = [...shape.slice(3 * n), ...shape.slice(0, n + 1)], r = [...inner.slice(3 * n), ...inner.slice(0, n + 1)]; g.poly(lay([...q, ...r.reverse()]), { fill: shade(look.jet, 0.16), alpha: near }).line(lay([...inner, inner[0]]), { stroke: shade(look.jet, 0.3), width: 0.8, alpha: 0.6 * near }); }

    const Y = low(env);
    if (s.cover > -OFF + 1) card(g, look, [X - 44, Y + s.cover - 146, 88, 192], [-100, -50, 0].map((y) => [X, Y + s.cover + y, 10.4]), { color: look.petrol, lift: 2.4 });
    const r = s.gap / 0.9;
    for (const [x, y] of [[s.east, s.one], [0, s.two]]) if (Math.abs(y) < OFF - 1) { const at = [X + x + wave(s.bend, y), Y + y]; cell(g, look, at, r, { fires: Math.max(0, answer(lit, at, r)) * 1.5 }); }
    if (s.long > -OFF + 1) { const [cx, cy] = lie(env); long(g, look, [cx, cy + s.long], s.gap, Math.max(0, along(lit, [cx, cy + s.long], s.gap))); }
  },
  notes: {
    answer: "The spots are made by your visual system, since the crossings are the same cream as the streets. The old explanation was cells in the eye that dim a point with light all around it. But bent streets give those cells the same light, and the spots fade. Cells deeper in the brain that answer to straight edges are now the main suspects.",
    meet: [
      ["A book about sound", "Ludimar Hermann reported the spots in 1870. He had noticed them between dark pictures printed in rows in a book on sound by John Tyndall."],
      ["Office towers", "Dark windows in a pale stone front can do it too. The spots sit where the stone strips cross."],
      ["Bathroom tiles", "Dark square tiles with wide, pale grout make a full-size Hermann grid. The spots move as your eyes move."],
      ["A stronger cousin", "Put a white dot on every crossing of gray streets and black sparks jump from dot to dot. This is the scintillating grid, from 1994."],
    ],
    number: ["2008", "The year János Geier and his team published the bent streets. A small wave was enough to make the spots go."],
    wrong: ["Cells in the eye explain the spots completely.", "Many books still say so. Those cells get almost the same light when the streets bend, yet the spots fade."],
    about: { name: "Grid illusion", wiki: "https://en.wikipedia.org/wiki/Grid_illusion" }, see: ["perception/mach-bands", "perception/cafe-wall", "optics/blind-spot"],
  },
};

function tile(bend, gap) {
  const V = (y, k) => (k ? S : 0) + wave(bend, y) + (k ? -1 : 1) * half(bend, gap, y), H = (x, k) => (k ? S : 0) - wave(bend, x) + (k ? -1 : 1) * half(bend, gap, x);
  const corner = (a, b) => { let x = a ? 85 : 15, y = b ? 85 : 15; for (let i = 0; i < 60; i++) { x = lerp(x, V(y, a), 0.6); y = lerp(y, H(x, b), 0.6); } return [x, y]; }, n = 18;
  const [p, q, r, t] = [corner(0, 0), corner(1, 0), corner(1, 1), corner(0, 1)], run = (a, b, f) => range(n, (i) => f(lerp(a, b, i / n)));
  return [...run(p[0], q[0], (x) => [x, H(x, 0)]), ...run(q[1], r[1], (y) => [V(y, 1), y]), ...run(r[0], t[0], (x) => [x, H(x, 1)]), ...run(t[1], p[1], (y) => [V(y, 0), y])];
}

// ---- A cell farther in, in the brain. It adds up the light along a thin strip and takes away the light on both sides of it.
const REACH = 165;
export function along(f, [x, y], gap) { let c = 0, e = 0; for (let j = 0; j < 90; j++) for (let i = 0; i < 6; i++) { const v = y - REACH + ((j + 0.5) / 90) * 2 * REACH, k = (i + 0.5) / 6; c += f(x + (k - 0.5) * gap, v); e += f(x + (i % 2 ? 1 : -1) * gap * (0.5 + 0.85 * k), v); } return (c - e) / 540; }
function long(g, look, [x, y], gap, fires) {
  const w = gap * 1.35, slot = (k, m) => [...range(17, (i) => polar(k, Math.PI + (i / 16) * Math.PI, [x, y - REACH + m])), ...range(17, (i) => polar(k, (i / 16) * Math.PI, [x, y + REACH - m]))], n = 23;
  g.poly(slot(w, 0), { fill: look.petrol, alpha: 0.34 }).poly(slot(gap / 2, 0), { fill: look.iris, alpha: 0.72 }).poly(slot(gap / 2, 0), { stroke: look.edge, width: 1.1 }).poly(slot(w, 0), { stroke: look.edge, thick: 3.2 }).poly(slot(w, 0), { stroke: look.brass, thick: 2.1 });
  if (fires > 0.01) g.line(range(n * 2, (i) => { const side = i % 2 ? 1 : -1, v = y + lerp(-REACH, REACH, Math.floor(i / 2) / (n - 1)); return [[x + side * (w + 4), v], [x + side * (w + 4 + 34 * fires), v]]; }), { stroke: look.iris, thick: 2 });
}
