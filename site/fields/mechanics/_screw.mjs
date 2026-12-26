// A screw jack and the small house it lifts. 1 unit is 1.5 mm, and a push 1 unit wide is about 1 kilogram of force, as everywhere in this field.
// The post turns inside a base that stays put, so every point on its ridge slides along the same winding path and the ridge as a whole never seems to move.
import { P, TAU, clamp, hash, lerp, phase, polar, range } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { PUSH, beam, pushOn } from "./parts.mjs";

export const R = 52, ROOT = 39, STEP = 36, ARM = 300, MOST = 5;       // the ridge's outside, the post under it, one step per turn, the handle, turns it can climb
const TOP = 280, BORE = 170, HEAD = 166, CREST = 7.5, FOOT = 10.5;   // the base's top, where its thread ends, collar to beam, half the ridge at its edge and at the post
export const lift = (turn) => STEP * turn, under = (turn) => TOP + 10 + HEAD + lift(turn), START = -Math.PI / 2; // under: the bottom of the timber
// Oiled steel on iron: the ridge rubs with 0.144 of the weight on it, tan(atan(slope / gets) - atan(slope)). The slope is less than that, so the screw stays put when the hand lets go.
const TIMES = 24, gets = (TIMES * STEP) / (TAU * ARM); // the load is 24 times the push of one hand. gets: the share of the push that lifts, .46
/** The angle of the handle, seen from above, counterclockwise. That way a post like this one climbs. */
export const armAt = (turn, a0 = -0.92) => a0 + turn * TAU;
export const grip = (turn) => [ARM * Math.cos(armAt(turn)), ARM * Math.sin(armAt(turn)), TOP + 10 + 64 + lift(turn)];

// ---- The post
const LOW = TOP + 12;                                                 // a height where the ridge crosses the front of the post
const ridge = (t, zs) => zs + (STEP * (t - START)) / TAU;
/** z: [bottom, top] of the post. from: the ridge starts at the front, this high. trace: 0 to 1 paints one trip around. */
export function post(w, look, { at = [0, 0], z, from = null, first = null, trace = 0, layer = 0, alpha, clip = null }) {
  const { g } = w, front = Math.atan2(w.eye[1], w.eye[0]), pt = (r, t, h) => w.p([at[0] + r * Math.cos(t), at[1] + r * Math.sin(t), h]), c = pt(0, 0, 0)[0];
  const round = (r, col, gloss, k = 0) => g.linear([c - r, 0], [c + r, 0], range(13, (i) => { const u = Math.sin(((i / 12) * 2 - 1) * Math.PI / 2), a = front + Math.asin(clamp(u, -1, 1)); return [(u + 1) / 2, shade(w.tone([Math.cos(a), Math.sin(a), 0], col, gloss), k)]; }));
  const zs = from ?? LOW, lo = first ?? z[0], t0 = from != null ? START : START + ((lo - zs) / STEP) * TAU, t1 = START + ((z[1] - zs) / STEP) * TAU, lim = (h) => clamp(h, z[0], z[1]);
  const D = TAU / 60, runs = { near: [], far: [] }; let cur = null; // the ridge in half turns, in front of the post and behind it
  for (let t = t0; ; t = Math.min(t1, t + D)) { const near = Math.cos(t - front) > 0, key = near ? "near" : "far"; if (!cur || cur.key !== key) { if (cur) cur.ts.push(t); cur = { key, ts: cur ? [cur.ts.at(-2) ?? t, t] : [t] }; runs[key].push(cur); } else cur.ts.push(t); if (t >= t1) break; }
  const lineOf = (ts, r, d) => ts.map((t) => pt(r, t, lim(ridge(t, zs) + d))), pen = { stroke: look.edge, width: 1.1 };
  const steel = look.steel, crest = round(R, steel, 0.35), flank = g.linear([c - R, 0], [c + R, 0], [[0, shade(steel, 0.34)], [0.5, shade(steel, 0.26)], [1, shade(steel, -0.06)]]);
  const box = clip == null ? undefined : [pt(0, 0, clip), pt(0, 0, z[1] + 60)].flatMap(([x, y], i) => (i ? [[x + 90, y], [x - 90, y]] : [[x - 90, y], [x + 90, y]])); // only the part above this height
  return w.paint([at[0], at[1], lerp(z[0], z[1], 0.5)], () => g.with({ alpha, clip: box }, () => {
    for (const { ts } of runs.far) { const a = lineOf(ts, R, CREST), b = lineOf(ts, ROOT, FOOT); g.poly([...a, ...b.reverse()], { fill: flank }).line(a, pen); }
    const arc = (h, r = ROOT) => range(25, (i) => pt(r, front - Math.PI / 2 + (Math.PI * i) / 24, h)), body = [...arc(z[0]), ...arc(z[1]).reverse()];
    g.poly(body, { fill: round(ROOT, steel, 0.2, -0.2), ...pen });
    for (const { ts } of runs.near) {
      const inner = lineOf(ts, ROOT, FOOT), top = lineOf(ts, R, CREST), low = lineOf(ts, R, -CREST), below = lineOf(ts, ROOT, -FOOT - 5);
      g.poly([...lineOf(ts, ROOT, -FOOT), ...below.reverse()], { fill: look.edge, alpha: 0.22 }); // the shade under the ridge
      g.poly([...inner, ...[...top].reverse()], { fill: flank }).poly([...top, ...[...low].reverse()], { fill: crest }).line(inner, { ...pen, width: 0.8, alpha: 0.7 }).line(top, pen).line(low, pen);
      g.line([[top[0], low[0]], [top.at(-1), low.at(-1)]], pen);
    }
    if (trace > 0) for (const { ts } of runs.near) { const a = START + 2 * TAU, q = ts.filter((t) => t >= a - 0.02 && t <= a + TAU * trace + 0.02); if (q.length > 1) { const top = lineOf(q, R, CREST), low = lineOf(q, R, -CREST); g.poly([...top, ...[...low].reverse()], { fill: round(R, look.bronze, 0.2) }).line(top, pen).line(low, pen).line([[top[0], low[0]], [top.at(-1), low.at(-1)]], pen); } }
    if (trace > 0.9) { const k = (trace - 0.9) * 10, e = [LOW + 2 * STEP, LOW + 3 * STEP].map((h) => pt(R, START, h - CREST)), X = c - R - 11; g.line(e.map((p) => [[X - 4, p[1]], [c - R - 2, p[1]]]), { stroke: look.ink, width: 1, alpha: k }).arrow([X, e[0][1]], [X, e[1][1]], { stroke: look.ink, width: 1.4, alpha: k }).label("One step", [X - 6, (e[0][1] + e[1][1]) / 2], { anchor: "end", size: 15, alpha: k }); }
  }), { layer });
}
/** The ridge unwound to the left: a ramp of card with the steel ridge along its top. turns: how much has come off. */
export function ramp(w, look, { turns, layer = 0, alpha }) {
  const L = TAU * R * turns, y = -R, z = LOW, x = (l) => -(L - l), h = (l) => z + (STEP * l) / (TAU * R), { g } = w; if (L < 1) return w;
  const q = (l, d) => w.p([x(l), y, h(l) + d]), a = q(0, -CREST), b = q(L, -CREST), low = w.p([0, y, z - CREST]);
  return w.paint([0, y, z], () => g.with({ alpha }, () => {
    g.poly([a, b, low], { fill: g.linear(a, b, [[0, shade(look.cream, 0.1)], [0.93, look.cream], [1, shade(look.cream, -0.25)]]), stroke: look.edge, width: 1.2 });
    for (let k = 1; k < turns; k++) { const l = L - k * TAU * R; g.line([w.p([x(l), y, z - CREST]), q(l, -CREST)], { stroke: shade(look.cream, -0.45), width: 1, dash: [4, 4] }); }
    const s = [q(0, -CREST), q(0, CREST), q(L, CREST), q(L, -CREST)], back = (l) => w.p([x(l), y + R - ROOT, h(l) + FOOT]);
    g.poly([q(0, CREST), q(L, CREST), back(L), back(0)], { fill: shade(look.steel, 0.3), stroke: look.edge, width: 1.1 }).poly(s, { fill: w.tone([0, -1, 0], look.steel, 0.35), stroke: look.edge, width: 1.1 });
  }), { layer });
}
export const onRamp = (turns, k, up = 0) => { const L = TAU * R * turns; return [-(L * (1 - k)), -R + (R - ROOT) / 2, LOW + STEP * turns * k + CREST + up]; };
export const rampLow = LOW;

// ---- The jack
const SHELL = [[150, 0], [150, 20], [122, 40], [101, 110], [90, 200], [88, 256], [96, 262], [96, TOP]];
/** cut: 0 to 1 opens the base. Only the front is taken away, so the post inside is whole. */
function base(w, look, { at, turn, cut, layer }) {
  const { g } = w, [x, y] = at, right = [w.eye[1] * -1, w.eye[0]], n = Math.hypot(...right), u = [right[0] / n, right[1] / n, 0], face = Math.atan2(w.eye[1], w.eye[0]);
  if (cut > 0) {
    const half = (s) => { // the cut iron on one side, with the same winding groove inside it
      const t = face + (s * Math.PI) / 2, zs = range(12, (i) => { const n0 = Math.ceil((BORE - ridge(t, LOW)) / STEP); return ridge(t, LOW) + (n0 + i) * STEP; }).filter((z) => z < TOP + STEP), teeth = [];
      for (const z of zs) for (const [d, r] of [[-FOOT - 0.4, ROOT + 2], [-CREST - 0.4, R + 1.5], [CREST + 3, R + 1.5], [FOOT + 3, ROOT + 2]]) if (z + d > BORE + 1 && z + d < TOP - 0.5) teeth.push([r, z + d]);
      return [...SHELL, [teeth.at(-1)[0], TOP], ...teeth.reverse(), [teeth.at(-1)[0], BORE], [70, BORE - 10], [84, 60], [126, 16], [126, 0]].map(([r, z]) => [s * r, -z]);
    }, dark = shade(look.iron, -0.55);
    w.decal([x, y, 0], u, [0, 0, -1], () => { g.poly([[-126, 0], [126, 0], [126, -16], [84, -60], [70, -BORE + 10], [R + 6, -BORE], [R + 6, -TOP + 1], [-R - 6, -TOP + 1], [-R - 6, -BORE], [-70, -BORE + 10], [-84, -60], [-126, -16]], { fill: g.linear([-90, 0], [90, 0], [[0, dark], [0.6, shade(look.iron, -0.4)], [1, dark]]) }); }, { layer: layer + 0.02 });
    post(w, look, { at, z: [4 + lift(turn), TOP], layer: layer + 0.04 });
    w.decal([x, y, 0], u, [0, 0, -1], () => { for (const s of [-1, 1]) { const q = half(s); g.poly(q, { fill: shade(look.iron, 0.12), stroke: look.edge, width: 1.3 }).hatch(q, { gap: 9, stroke: shade(look.iron, -0.4), width: 1, alpha: 0.7 }); } }, { layer: layer + 0.06 });
  }
  const lip = (z) => range(25, (i) => { const a = face - Math.PI / 2 + (Math.PI * i) / 24; return w.p([x + 170 * Math.cos(a), y + 170 * Math.sin(a), z]); });
  if (cut < 1) w.paint([x, y, 100], () => g.with({ clip: cut > 0 ? [...lip(TOP * (1 - cut)), ...lip(-60).reverse()] : undefined }, () => { const v = space(g, w.view); v.lathe({ at: [x, y, 0], profile: SHELL, n: 64, color: look.iron, gloss: 0.35, creases: [1, 2, 5, 6] }).cylinder({ at: [x, y, TOP - 1], r: 95.5, h: 1, color: look.iron, edge: null }).cylinder({ at: [x, y, TOP], r: R + 5, h: 0.5, color: shade(look.iron, -0.6), n: 48 }).done(); }), { layer: layer + 0.08 });
}
/** One jack. handle: the angle of its bar. */
export function jack(w, look, { at = [0, 0], turn = 0, cut = 0, handle = armAt(turn), layer = 0, behind = layer + 0.4, trace = 0, part = 0 }) { // part: 1 is the base alone, 2 what turns above it
  const [x, y] = at, up = lift(turn), h = TOP + 10 + up, c = Math.cos(handle), s = Math.sin(handle), near = c * w.eye[0] + s * w.eye[1] > 0, put = (a, b) => [a * c - b * s, a * s + b * c], over = (d) => (near ? layer + 1 + d : behind + d);
  if (part < 2) { w.shadow([x + 14, y, 0], 205, 190, 0.5); base(w, look, { at, turn, cut, layer }); }
  if (part === 1) return w;
  if (!part) post(w, look, { at, z: [cut > 0 ? 4 + up : TOP, h + 2], trace, layer: layer + 0.2, clip: cut > 0 ? TOP - 14 : null });
  w.cylinder({ at: [x, y, h], r: 66, h: 44, n: 56, color: look.iron, layer: layer + 0.8 }).cylinder({ at: [x, y, h + 44], r: 33, h: HEAD - 66, n: 40, color: look.steel, gloss: 0.3, layer: layer + 0.82 }).cylinder({ at: [x, y, h + HEAD - 22], r: 82, h: 22, n: 60, color: look.bronze, layer: layer + 1.6 });
  const bar = [put(50, -13), put(ARM, -11), ...range(9, (i) => put(ARM + 16 * Math.sin((i / 8) * Math.PI), -11 * Math.cos((i / 8) * Math.PI))), put(ARM, 11), put(50, 13)], end = put(ARM, 0);
  w.extrude({ at: [x, y, h + 11], shape: bar, h: 20, smooth: true, color: look.steel, gloss: 0.3, layer: over(0) });
  w.lathe({ at: [x + end[0], y + end[1], h + 31], profile: [[9, 0], [13, 5], [15.5, 30], [14, 62], [16, 84], [10, 96], [0.1, 98]], n: 28, color: look.wood, creases: [5], layer: over(0.02) });
  return w;
}
/** The hand's push along its real path, which climbs with the handle: width is how hard, length is how far. lost: 0 to 1 drains the share that rubbing takes, from its start. */
export function coil(w, look, { from, to, lost = 0, alpha = 1, layer, behind }) {
  const { g } = w, L = (to - from) * TAU * ARM, tip = 13, n = Math.ceil(L / 17), h = PUSH / 2; if (L < 2 || alpha <= 0) return w;
  const q = (l, v) => { const t = from + l / (TAU * ARM), p = grip(t); return w.p([p[0], p[1], p[2] + v]); }, cut = L * (1 - gets) * lost, ahead = w.faces([Math.cos(armAt(to)), Math.sin(armAt(to)), 0]);
  const draw = (back) => () => g.with({ alpha }, () => { let rim = [], gone = [], last = null, full = false; const ink = () => { g.line(rim, { stroke: look.edge, width: 1.3, cap: "butt" }).line(gone, { stroke: look.push, width: 1.8, dash: [5, 5], cap: "butt" }); rim = []; gone = []; };
    for (let i = 0; i < n; i++) { const l0 = lerp(0, L, i / n), l1 = lerp(0, L, (i + 1) / n), a = armAt(from) + (l0 + l1) / 2 / ARM, nn = [Math.cos(a), Math.sin(a), 0], seen = w.faces(nn); const k = l1 <= cut + 0.01 ? 1 : 0, starts = !k && !full; full = !k; if (seen === back) { last = null; continue; }
      const e = [[q(l0, h), q(l1, h)], [q(l0, -h), q(l1, -h)]], c = seen ? w.tone(nn, look.push, 0.1) : shade(look.push, -0.32); if (!k) g.poly([...e[0], e[1][1], e[1][0]], { fill: c, stroke: c, width: 0.6 });
      const list = k ? gone : rim; if (last && last.list === list) { last.a.push(e[0][1]); last.b.push(e[1][1]); } else { last = { list, a: [...e[0]], b: [...e[1]] }; list.push(last.a, last.b); } if (starts) rim.push([e[0][0], e[1][0]]); }
    ink(); if (ahead !== back) { const e = [q(L, h), q(L + tip, 0), q(L, -h)]; g.poly(e, { fill: ahead ? look.push : shade(look.push, -0.32) }).line(e, { stroke: look.edge, width: 1.3 }); }
  });
  return w.paint([0, 0, 0], draw(true), { layer: behind }).paint([0, 0, 0], draw(false), { layer });
}
/** The push the timber gets: 24 of the hand's own, side by side on the old stones, one step high for every turn. stand: 0 to 1 and they rise one after another. */
export function slab(w, look, { from, to, stand = 1, layer }) {
  const long = under(to) - under(from), tip = Math.min(PUSH * 0.34, long / 2); // the points go in behind the timber
  range(TIMES, (k) => { const up = long * phase(stand, 0.3 + 0.4 * (k / TIMES), 0.6 + 0.4 * (k / TIMES)); if (up > 0.5) pushOn(w, look, [HOUSE.x + 76 + PUSH * (k + 0.5), -48, 0], { from: [0, -under(from) - tip], to: [0, -under(from) - tip - up], width: PUSH, layer }); });
  return w;
}

// ---- The house
export const HOUSE = { x: 330, w: 2200, d: 2000, wall: 1500, peak: 2450 }, FAR = 2 * HOUSE.x + HOUSE.w, BACK = HOUSE.d - 120;
export function house(w, look, { turn, layer = 0, alpha = 1 }) {
  if (alpha <= 0) return w;
  const { g } = w, H = HOUSE, b = under(turn), s = b + 110, x1 = H.x + H.w, y0 = -72, wall = shade(look.cream, 0.06), line = { stroke: shade(look.cream, -0.42), width: 0.9 }, dim = shade(look.wood, -0.62);
  // the old footing stays on the ground
  w.face([[H.x + 60, 20, 0], [x1 - 60, 20, 0], [x1 - 60, 20, b], [H.x + 60, 20, b]], { color: dim, flat: true, edge: null, layer: layer - 0.9 }).face([[x1 - 50, 0, 0], [x1 - 50, H.d - 60, 0], [x1 - 50, H.d - 60, b + 112], [x1 - 50, 0, b + 112]], { color: dim, flat: true, edge: null, layer: layer - 0.9 });
  const low = under(0); stones(w, look, { x: [H.x + 70, x1], y: [-62, 60], h: low, layer: layer - 0.6 }); stones(w, look, { x: [x1 - 122, x1], y: [60, H.d - 62], h: low, side: true, layer: layer - 0.7 });
  for (const [i, d] of [[0, 400], [1, 270], [2, 140]]) w.box({ at: [H.x + 1585, -62 - d / 2, (i * (low + 90)) / 3], size: [720, d, (low + 90) / 3], color: look.stone, layer: layer - 0.5 + i * 0.02 });
  // timbers, front and back
  beam(w, look, { at: [FAR / 2, BACK, b + 55], left: FAR / 2 + 110, right: FAR / 2 + 110, h: 110, depth: 130, layer: layer - 0.95, straps: false });
  beam(w, look, { at: [FAR / 2, 0, b + 55], left: FAR / 2 + 110, right: FAR / 2 + 110, h: 110, depth: 130, layer: layer });
  // walls
  const gable = [[0, 0], [H.w, 0], [H.w, -H.wall], [H.w / 2, -H.peak], [0, -H.wall]]; w.extrude({ at: [H.x, y0, s], axis: "y", shape: gable, h: H.d, color: wall, layer: layer + 0.1 });
  w.decal([H.x, y0, s], [1, 0, 0], [0, 0, -1], () => {
    g.with({ clip: gable }, () => g.line(range(52, (i) => [[0, -i * 47], [H.w, -i * 47]]), line).rect(0, -12, H.w, 12, { fill: shade(look.cream, -0.3) }));
    g.rect(0, -H.wall, 40, H.wall, { fill: wall, stroke: look.edge, width: 1 }).rect(H.w - 40, -H.wall, 40, H.wall, { fill: wall, stroke: look.edge, width: 1 });
    // the door, and a window with the curtains open
    const door = [1330, 510, 1240]; g.rect(door[0] - 46, -door[2] - 46, door[1] + 92, door[2] + 46, { fill: wall, stroke: look.edge, width: 1.1 }).rect(door[0], -door[2], door[1], door[2], { fill: look.wood, stroke: look.edge, width: 1.2 });
    for (const [px, py, pw, ph] of [[50, 90, 180, 420], [280, 90, 180, 420], [50, 600, 180, 540], [280, 600, 180, 540]]) g.rect(door[0] + px, -py - ph, pw, ph, { fill: shade(look.wood, -0.18), stroke: shade(look.wood, -0.55), width: 1 }).line([[door[0] + px, -py], [door[0] + px + pw, -py], [door[0] + px + pw, -py - ph]], { stroke: shade(look.wood, 0.35), width: 1 });
    g.circle([door[0] + 474, -590], 19, { fill: look.bronze, stroke: look.edge, width: 1 });
    pane(g, look, 400, -1160, 560, 680, wall); g.poly([[340, -470], [1020, -470], [1020, -430], [340, -430]], { fill: wall, stroke: look.edge, width: 1.1 });
    pane(g, look, H.w / 2 - 170, -2020, 340, 330, wall);
  }, { layer: layer + 0.12 });
  w.decal([x1, y0, s], [0, 1, 0], [0, 0, -1], () => { g.line(range(32, (i) => [[0, -i * 47], [H.d, -i * 47]]), { ...line, stroke: shade(look.cream, -0.55) }).rect(0, -H.wall, 40, H.wall, { fill: shade(wall, -0.24), stroke: look.edge, width: 1 }).rect(0, -12, H.d, 12, { fill: shade(look.cream, -0.5) }); for (const x of [360, 1130]) pane(g, look, x, -1160, 500, 680, shade(wall, -0.2)); }, { layer: layer + 0.12 });
  // roof: standing seams of iron
  const t = 62, k = (H.peak - H.wall) / (H.w / 2), o = 170, m = H.w / 2, e = -H.wall + k * o, roof = [[-o, e], [m, -H.peak], [H.w + o, e], [H.w + o, e - t], [m, -H.peak - t * 1.35], [-o, e - t]], A = y0 - 130, B = y0 + H.d + 130;
  w.box({ at: [H.x + H.w * 0.68, y0 + 1500, s + H.wall + 250], size: [230, 230, 900], color: look.bronze, layer: layer + 0.18 }).box({ at: [H.x + H.w * 0.68, y0 + 1500, s + H.wall + 1150], size: [280, 280, 60], color: shade(look.bronze, -0.2), layer: layer + 0.182 });
  w.extrude({ at: [H.x, A, s], axis: "y", shape: roof, h: B - A, color: look.iron, layer: layer + 0.2 });
  return w.line(range(15, (i) => { const y = lerp(A, B, (i + 0.5) / 15); return [[H.x + m, y, s + H.peak + t * 1.35], [H.x + H.w + o, y, s - e + t]]; }), { stroke: shade(look.iron, 0.3), width: 1.1, layer: layer + 0.22 });
}
function pane(g, look, x, y, a, b, trim) {
  g.rect(x - 42, y - 42, a + 84, b + 84, { fill: trim, stroke: look.edge, width: 1.1 }).rect(x, y, a, b, { fill: shade(look.iron, -0.5), stroke: look.edge, width: 1.1 });
  g.poly([[x, y], [x + a * 0.34, y], [x + a * 0.1, y + b * 0.72], [x, y + b]], { fill: shade(look.cream, -0.12) }).poly([[x + a, y], [x + a * 0.66, y], [x + a * 0.9, y + b * 0.72], [x + a, y + b]], { fill: shade(look.cream, -0.2) });
  g.rect(x + a / 2 - 11, y, 22, b, { fill: trim, stroke: look.edge, width: 0.8 }).rect(x, y + b / 2 - 11, a, 22, { fill: trim, stroke: look.edge, width: 0.8 });
}
/** A low wall of cut stone. */
function stones(w, look, { x, y, h, side, layer }) {
  w.box({ at: [(x[0] + x[1]) / 2, (y[0] + y[1]) / 2, 0], size: [x[1] - x[0], y[1] - y[0], h], color: look.stone, layer });
  const L = side ? y[1] - y[0] : x[1] - x[0], { g } = w, col = w.tone(side ? [1, 0, 0] : [0, -1, 0], look.stone);
  w.decal(side ? [x[1], y[0], 0] : [x[0], y[0], 0], side ? [0, 1, 0] : [1, 0, 0], [0, 0, -1], () => { const rows = 3, rh = h / rows;
    for (let r = 0; r < rows; r++) for (let a = 0, i = 0; a < L; i++) { const b = Math.min(L, a + 170 + 130 * hash(i, r + (side ? 9 : 2)) - (i ? 0 : 70 * r)); g.rect(a + 3, -(r + 1) * rh + 3, b - a - 6, rh - 6, { r: 9, fill: shade(col, (hash(i, r + 20) - 0.5) * 0.3), stroke: shade(look.stone, -0.6), width: 0.9 }); a = b; }
  }, { layer: layer + 0.02 });
}
