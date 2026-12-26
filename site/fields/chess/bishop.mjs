// The bishop: why half of the board is closed to it. The light squares lift out of the board as 32 loose tiles and the bishop goes with them.
// Every other piece here stands on a dark square, so none of them is ever in its way.
import { clamp, hash, lerp, phase, range, ring as circle, sub } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { S, at, board, controls, fileRank, flat, glide, piece, pieces, squares, table, trail } from "./parts.mjs";

const DEEP = 11; // how thick a loose tile is, in millimeters
const light = (q) => { const [f, r] = fileRank(q); return (f + r) % 2 === 1; }, LIGHT = squares.filter(light);
/** The other pieces, all on dark squares. foe: the black bishop comes from f8, its first square, to d6, a dark one again. */
const OTHERS = { g1: "K", e1: "R", f2: "P", h2: "P", g3: "P", d4: "P", c3: "N", a3: "P", g7: "k", d8: "r", h6: "p", f6: "p", b6: "p", d6: "b", a7: "p" };
/** A long walk on the slant. Every leg is one bishop move. */
const WALK = ["d5", "e6", "h3", "f1", "b5", "e8", "g6", "e4"];
const view = (s, g, env, up = 0) => { const k = env.tall ? 1 : 0; return table(g, env.look, { yaw: s.yaw + k * s.tyaw, pitch: s.pitch + k * s.tpitch, focus: [s.fx, s.fy, -up] }); }; // up: the space of the lifted layer, whose floor is the top of the tiles
/** How high the light squares are. A phone has height to spare, so they rise further there while you play. */
const rise = (s, env) => s.lift * (env.tall ? 1 + 0.6 * s.hand : 1);
const nearest = (f, r) => LIGHT.reduce((a, q) => { const [x, y] = fileRank(q), d = Math.hypot(x - f, y - r); return d < a.d ? { q, d } : a; }, { d: 1e9 }).q;
const touch = (p, w) => { const o = w.p([0, 0, 0]), a = sub(w.p([1, 0, 0]), o), b = sub(w.p([0, 1, 0]), o), q = sub(p, o), D = a[0] * b[1] - a[1] * b[0]; return [(q[0] * b[1] - q[1] * b[0]) / D / S + 3.5, (a[0] * q[1] - a[1] * q[0]) / D / S + 3.5]; };
const see = (q, x = 0, y = 0) => ({ fx: at(q)[0] + x, fy: at(q)[1] + y }), mid = { fx: 0, fy: 0 }, UP = [0, 0.055, 1, 0.83]; // UP: on a phone, everything above the words
/** Corners of a square, going around, m millimeters inside its edge. */
const ring = (q, m = 0) => { const [x, y] = at(q), h = S / 2 - m; return [[x - h, y - h], [x + h, y - h], [x + h, y + h], [x - h, y + h]]; };

/** The empty places the tiles came out of. */
function holes(w, look, lift) {
  w.paint([0, 0, 0], () => { for (const q of LIGHT) {
    const c = ring(q), top = c.map((v) => w.p([...v, 0])), low = c.map((v) => w.p([...v, -DEEP])), tint = (k) => mix(k, look.ground, w.night(...at(q)));
    w.g.with({ clip: top }, () => { w.g.poly(top, { fill: tint(shade(look.rosewood, -0.42)) }); c.forEach((v, i) => { const j = (i + 1) % 4, n = [[0, 1, 0], [-1, 0, 0], [0, -1, 0], [1, 0, 0]][i]; if (w.faces(n)) w.g.poly([top[i], top[j], low[j], low[i]], { fill: tint(w.tone(n, look.walnut)), stroke: tint(look.edge), width: 0.8 }); }); });
    w.g.poly(top, { stroke: tint(mix(look.walnut, look.edge, clamp(lift / 14))), width: 0.9 });
  } }, { layer: -1.8 });
}
/** The shadow the lifted tiles throw on what stays behind. It softens as they rise. */
function shade32(w, look, lift) {
  const k = [-w.light[0] / w.light[2], -w.light[1] / w.light[2]], a = lerp(0.5, 0.26, clamp(lift / 200)), clip = [w.p([-240, -240, 0]), w.p([240, -240, 0]), w.p([240, 240, 0]), w.p([-240, 240, 0])];
  w.paint([0, 0, 0], () => w.g.with({ clip }, () => { for (const m of [-lift * 0.02, lift * 0.012]) w.g.poly(LIGHT.map((q) => ring(q, m).map(([x, y]) => w.p([x + k[0] * lift, y + k[1] * lift, 0]))), { fill: look.shadow, alpha: a / 2 + 0.05 }); }), { layer: -1.2 });
}
// what each piece blocks of the light, from foot to tip: [radius, height]
const BULK = { p: [[15.4, 3], [6, 18], [9.6, 33], [8.4, 42], [3, 48]], r: [[18.4, 3], [10, 22], [13.8, 40], [13.9, 57]], b: [[17.6, 3], [7.2, 22], [10.6, 47], [8.8, 60], [2.6, 75]], k: [[20.6, 3], [8.6, 25], [12.4, 62], [7.4, 70], [11, 83], [4.6, 97]], n: [[17.8, 3], [12, 16], [11, 38], [10.5, 52], [4, 66]] };
/** The shadows pieces throw on a floor that lies `up` millimeters below their feet. Below zero the floor has risen past their feet, and only what stands above it throws a shadow. */
function thrown(w, look, list, up, k = 1) {
  const sun = [-w.light[0] / w.light[2], -w.light[1] / w.light[2]], close = S / w.g.px > 90, blobs = (e, soft) => { const [x, y] = typeof e.at === "string" ? at(e.at) : e.at, B = BULK[e.p[0].toLowerCase()], end = B.at(-1)[1]; return range(16, (i) => { const z = lerp(3, end, i / 15), h = up + z; if (h < 0) return null; const j = Math.max(1, B.findIndex((b) => b[1] >= z - 1e-6)), [a, b] = [B[j - 1], B[j]]; return circle([x + sun[0] * h, -(y + sun[1] * h)], Math.max(0.6, lerp(a[0], b[0], (z - a[1]) / (b[1] - a[1])) + soft * (1 + h * 0.022)), close ? 16 : 10); }).filter(Boolean); };
  flat(w, (g) => g.with({ clip: w.area }, () => { for (const [soft, a] of close ? [[1.5, 0.2], [0.9, 0.24], [0.3, 0.28], [-0.3, 0.3]] : [[1.8, 0.3], [0.2, 0.5]]) { const all = list.flatMap((e) => blobs(e, soft)); if (all.length) g.poly(all, { fill: mix(look.rosewood, look.walnut, 0.25), alpha: a * k, blend: "multiply" }); } }), { layer: -1 });
}
/** Everything a piece shows above the hole it stands in, as a shape on the page: the square at height z, pushed straight up. */
const above = (w, [x, y], z) => { const low = [[-30, -30], [30, -30], [30, 30], [-30, 30]].map(([a, b]) => w.p([x + a, y + b, z])), top = low.map((p) => [p[0], p[1] - 400]), turned = (p) => (p.reduce((n, a, i) => { const b = p[(i + 1) % p.length]; return n + a[0] * b[1] - b[0] * a[1]; }, 0) < 0 ? [...p].reverse() : p); return [low, ...low.map((p, i) => { const j = (i + 1) % 4; return [p, low[j], top[j], top[i]]; })].map(turned); };
/** One loose tile, with the same grain it had in the board. v: how far it has turned red. */
function tile(w, look, q, lift, v) {
  const { g } = w, [f, r] = fileRank(q), i = f + r * 8, x = (f - 4) * S, y = -(r - 3) * S, dark = w.night(...at(q)), tint = (k) => mix(k, look.ground, dark), edge = tint(mix(look.walnut, look.edge, clamp(lift / 14))), near = S / g.px > 90, h = Math.min(DEEP, lift), c = ring(q, 0.7);
  const base = shade(look.oak, 0.1 * hash(i, 7) - 0.05 + (0.05 * (3.5 - f + (3.5 - r) * 0.4)) / 3.5), top = c.map((v) => w.p([...v, 0])), low = c.map((v) => w.p([...v, -h]));
  c.forEach((_, i) => { const j = (i + 1) % 4, n = [[0, -1, 0], [1, 0, 0], [0, 1, 0], [-1, 0, 0]][i]; if (w.faces(n)) g.poly([top[i], top[j], low[j], low[i]], { fill: tint(shade(w.tone(n, look.oak), -0.12)), stroke: edge, width: 1 }); });
  g.poly(top, { fill: tint(base), stroke: edge, width: 1 });
  const grain = (n, seed, short) => range(n, (j) => { const u = x + 1 + ((j + 0.1 + 0.8 * hash(i * 31 + j, seed)) / n) * (S - 2), bend = 1.5 + 3 * hash(i, seed + 4), a = short * hash(i * 17 + j, seed + 1), b = 1 - short * hash(i * 13 + j, seed + 2), k = hash(i, 9) * 5; return range(5, (m) => { const t = lerp(a, b, m / 4); return w.p([clamp(u + bend * Math.sin(t * 2.6 + k + j * 0.12), x + 1.5, x + S - 1.5), -(y + 1 + t * (S - 2)), 0]); }); });
  if (dark < 0.9) g.line(grain(near ? 9 : 5, 11, near ? 0.25 : 0.1), { stroke: look.rosewood, width: 0.8, alpha: 0.3 * (1 - dark) });
  if (v > 0.01) { const b = ring(q, S / 2 - (S / 2 - 3.2) * v).map((p) => w.p([...p, 0])); g.poly(b, { fill: tint(shade(look.red, 0.08)), stroke: tint(look.edge), width: 1 }).line([b[0], b[3], b[2]], { stroke: tint(shade(look.red, 0.45)), width: 1, alpha: 0.5 }); }
}

/** A phone on its side is short. There the drawing shrinks toward the corner (ax, ay), away from the words. */
const aside = (s, env) => { if (!s.side || env.tall || env.thumb || env.h >= 480) return; const [x, y, X, Y] = env.view; env.ctx.translate((x + (X - x) * s.ax) * s.side, (y + (Y - y) * s.ay) * s.side); env.ctx.scale(1 - s.side, 1 - s.side); };
export default {
  ask: "Why can a bishop never reach half of the board?",
  opening: { yaw: 40, pitch: 27, tyaw: -14, tpitch: 6, ...mid, lamp: 900, go: 7, path: 0, reach: 0, other: 0, step: 0, lx: 0, ly: 0, lift: 250, foe: 1, pins: 0, sunk: 0, f: 4, r: 3, hand: 0, side: 0, ax: 1, ay: 1 },
  frame: [-390, -420, 780, 610], tall: [-280, -420, 560, 660],
  title: { at: "tl", set: { side: 0.14, reach: 1, pitch: 24, lift: 215, sunk: 0.3 }, frame: [-262, -380, 524, 440], tall: [-200, -370, 400, 490], room: [0.32, 0.12, 1.11, 1.11], tallRoom: [0, 0.27, 1, 1] },
  beats: [
    { say: "A bishop slides on the slant while the way is clear.", at: "bl", room: [0, 0.03, 1, 0.9], set: { lift: 0, go: 0, foe: 0, reach: 1, yaw: 45, tyaw: 0, tpitch: 20, pitch: 28, ...see("d5"), lamp: 430 }, frame: [-278, -222, 640, 350], tall: [-180, -290, 360, 580], tallRoom: UP },
    { say: "Every step crosses a corner. Squares that share a side never match in color. Squares that only share a corner always do.", at: "bl", room: [0, 0, 1, 0.9], set: { lift: 0, go: 0, foe: 0, step: 1, yaw: -45, tyaw: 0, tpitch: 8, pitch: 38, fx: 0, fy: 60, lamp: 140 }, frame: [-100, -78, 200, 138], tall: [-68, -128, 136, 220], tallRoom: UP },
    { say: "It can turn as often as it likes. Every step still ends on a light square.", at: "br", set: { lift: 0, go: 7, path: 1, yaw: 28, tyaw: -14, pitch: 48, tpitch: 24, ...see("e4"), lamp: 380 }, frame: [-300, -230, 600, 400], tall: [-236, -372, 460, 770], tallRoom: UP },
    { say: "Lift the light squares out of the board. The bishop and its whole walk go with them. Every other piece here stands on a dark square, so it stays behind.", at: "l", room: [0.32, 0.02, 1.0, 0.98], set: { path: 1 }, frame: [-366, -394, 772, 580], tall: [-262, -470, 524, 760], tallRoom: UP },
    { say: "Each side has two bishops.\nThey can never meet.", size: "l", at: "r", room: [0, 0, 0.66, 1], set: { reach: 1, other: 1, yaw: -20, pitch: 17, tyaw: 0, tpitch: 3, lx: -40, ly: 30, lamp: 198, lift: 222 }, frame: [-205, -312, 400, 372], tall: [-122, -322, 256, 400], tallRoom: [0, 0.055, 1, 0.82] },
    { say: "A bishop only ever crosses corners, and corners only join squares of its own color. These 32 are all it will ever have.", at: "tl", set: { side: 0.15, lift: 210, reach: 1, pins: 1, sunk: 0.85, yaw: 24, tyaw: 0, tpitch: 8, pitch: 44, ...mid, lamp: 620 }, room: [0, 0, 1, 1], frame: [-486, -425, 823, 514], tall: [-190, -398, 380, 636], tallRoom: [0, 0.225, 1, 1] },
  ],
  play: { say: "Drag the bishop and try to reach a piece below. The number counts its moves. One other square gives it 13 as well. Find it.", at: "r", room: [0, 0.04, 0.68, 1], set: { side: 0, lift: 150, hand: 1, reach: 1, other: 0, sunk: 0, pins: 0, yaw: 24, pitch: 30, tyaw: -10, tpitch: 8, ...mid, lamp: 900 }, frame: [-328, -372, 688, 610], tall: [-292, -545, 606, 850], tallRoom: UP },
  handles: [
    { keys: ["f", "r"], ranges: [[0, 7], [0, 7]], step: 1, label: ["Bishop's column", "Bishop's row"], from: 7, value: (s) => { const q = nearest(s.f, s.r); return `On ${q}, a light square, with ${controls({ ...OTHERS, [q]: "b" }, q).length} squares to go to and no piece on any of them`; }, at: (s, env) => view(s, null, env, rise(s, env)).p(at(nearest(s.f, s.r), 40)), drag: (p, s, env) => { const w = view(s, null, env, rise(s, env)), up = w.p([0, 0, 40])[1] - w.p([0, 0, 0])[1], [f, r] = fileRank(nearest(...touch([p[0], p[1] - up], w))); return { f, r }; } },
    { key: "lift", min: 0, max: 200, label: "Height of the light squares, in millimeters", from: 7, value: (s) => (s.lift < 1 ? "Level with the dark squares, one whole board" : `${Math.round(s.lift)} millimeters above the dark squares`), at: (s, env) => view(s, null, env, rise(s, env)).p(at("h1")) },
  ],
  thumb: 0, strip: [1, 2, 4, 6],
  draw(g, s, env) {
    aside(s, env);
    const { look } = env, w = view(s, g, env), lift = rise(s, env), n = WALK.length - 1, i = Math.min(n - 1, Math.floor(s.go)), here = s.hand > 0.5 ? nearest(s.f, s.r) : WALK[Math.round(s.go)];
    const place = s.hand > 0.5 ? at(here) : glide(WALK[i], WALK[i + 1], s.go - i), pos = { ...OTHERS, [here]: "b" }, tiles = {}, low = {};
    const grow = (q, from, k) => { const [a, b] = fileRank(q), [c, d] = fileRank(from), m = Math.hypot(a - c, b - d); return phase(k, 0.1 + 0.07 * m, 0.4 + 0.07 * m); };
    const over = phase(s.go - i, 0.25, 0.75), stands = s.hand > 0.5 ? [[here, 1]] : [[WALK[i], 1 - over], [WALK[i + 1], over]]; // between two squares it hands its slants over from the one to the other
    if (s.reach) for (const [sq, k] of stands) if (k > 0.002) for (const q of controls({ ...OTHERS, [sq]: "b" }, sq)) tiles[q] = Math.min(1, (tiles[q] ?? 0) + k * grow(q, sq, s.reach));
    if (s.other) for (const q of controls(pos, "d6")) low[q] = grow(q, "d6", s.other);
    const up = lift > 0.5, them = Object.entries(OTHERS).map(([q, p]) => ({ p, at: q === "d6" ? glide("f8", "d6", s.foe) : q })), hero = { p: "b*", at: place };
    board(w, look, { tiles: up ? low : { ...low, ...tiles }, lamp: [s.fx + s.lx, s.fy + s.ly, s.lamp, 1] });
    const walk = (on) => { const t = s.go * clamp(s.path * 4); WALK.slice(1).forEach((q, k) => { const u = Math.max(clamp(t - k), k ? 0 : phase(s.step, 0.2, 1)); if (u > 0) trail(on, look, [WALK[k], q], { t: u, wide: 8 + (k ? 0 : s.step), start: k ? 0 : 20, end: k === n - 1 ? 24 : k ? 0 : 10 * s.step }); }); };
    if (!up) walk(w);
    const pin = (on, x, y, k) => on.cylinder({ at: [x, y, -0.5], r: 5.5 * k, h: 2.8 * k, color: mix(look.brass, look.ground, w.night(x, y)), gloss: 0.5, rim: 0.2 * k, n: 20 }); // a brass pin at a corner where two squares meet
    if (s.step > 0.01) pin(w, 0, 60, s.step);
    const count = () => { const a = phase(s.hand, 0.6, 1); if (a < 0.01) return; const p = (up ? v : w).p([place[0], place[1], 78]); g.label(String(controls(pos, here).length), [p[0], p[1] - 17 * g.px], { size: 24, serif: true, anchor: "middle", color: look.ink, halo: true, alpha: a }); }; // how many squares it can go to, over its head
    let v; if (!up) { pieces(w, look, [...them, hero]); w.done(); count(); return; }
    holes(w, look, lift); shade32(w, look, lift); if (lift < 70) thrown(w, look, [hero], lift, 1 - lift / 70); pieces(w, look, them); w.done();
    if (s.sunk > 0.01) g.flood(look.ground, { alpha: s.sunk }); // the board below sinks into the dark
    // the tiles from far to near, then whatever stands taller than they lie
    v = Object.assign(view(s, g, env, lift), { night: w.night, area: LIGHT.map((q) => ring(q, 0.7).map(([x, y]) => [x, -y])) });
    for (const q of [...LIGHT].sort((a, b) => w.depth(at(b)) - w.depth(at(a)))) if (w.night(...at(q)) < 0.985) tile(v, look, q, lift, tiles[q] ?? 0);
    if (s.pins > 0.01) for (let x = -180; x < 200; x += S) for (let y = -180; y < 200; y += S) pin(v, x, y, s.pins);
    if (lift < 95) thrown(v, look, them, -lift);
    walk(v); v.done();
    const stand = [{ d: w.depth(place), draw: () => { pieces(v, look, [hero]); v.done(); } }, ...(lift < 110 ? them.map((e) => { const c = typeof e.at === "string" ? at(e.at) : e.at; return { d: w.depth(c), draw: () => g.with({ clip: above(w, c, lift) }, () => { piece(w, look, e.p, { ...e, night: Math.max(w.night(c[0], c[1]), s.sunk) }); w.done(); }) }; }) : [])].sort((a, b) => b.d - a.d);
    for (const e of stand) e.draw();
    count();
  },
  notes: {
    answer: "A bishop moves only on the slant, so every step crosses the corner of a square. Squares that meet at a corner are always the same color. However many moves it makes, it stays on the color it started on, and the other 32 squares are closed to it for the whole game.",
    meet: [
      ["The two bishops", "Each side starts with one on the light squares and one on the dark. Players try to keep both, because one alone leaves half of the board without a bishop to guard it."],
      ["A way to hold a draw", "When each side has one bishop left and they stand on different colors, neither can ever attack the other. The side that is behind can often save the game."],
      ["Dominoes on a chessboard", "Cut off two opposite corners and 62 squares are left, but 31 dominoes can't cover them. Opposite corners match in color, and every domino needs one light square and one dark."],
    ],
    number: ["32", "The squares a bishop can ever stand on, half of the board. From the middle it controls 13 of them at once, and from a corner 7."],
    wrong: ["A bishop could reach any square if it had enough moves.", "It has a path to every square of its own color and to none of the other. More moves don't change that."],
    about: { name: "Bishop (chess)", wiki: "https://en.wikipedia.org/wiki/Bishop_(chess)" }, see: ["chess/knight", "chess/queen", "computing/parity-bit"],
  },
};
