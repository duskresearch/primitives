// The set for "Home router": a house at night with its front taken off, the garden, the street with its excavator, and the ground cut open under all of it.
// A room is 620 high and stands for 2.6 meters, so METER units are a meter. The phone, the box and the cards are drawn much larger than the house.
// Everything is painted from the back to the front in a fixed order, so nothing here has to be sorted.
import { TAU, clamp, cubic, hash, lerp, part, polar, range, smooth, through } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { hose } from "./parts.mjs";

const METER = 238;
/** A phone held upright is too narrow for the long garden. There everything from the gate on stands this much nearer to the house, on every step. */
export const near = (env) => (env?.tall ? 310 : 0);
export const VIEW = { yaw: -20, pitch: 20 }, BOX = [-130, 150, 136], EAR = [-130, 300]; // where the box stands, and the point its antennas hear with (x, z)
const L = -900, R = 800, T = 46, D = 530, U = 670, TOP = 1330, MID = -50, SLOPE = 0.53, RIDGE = TOP + 850 * SLOPE;
const DEEP = -205; // how deep the cable lies
/** Where things are along the street, for a garden that is shorter by S: the gate, the curb, the far side, the place where the excavator bites, the tree. */
export const street = (S = 0) => ({ GATE: 1530 - S, CURB: 1650 - S, FAR: 2700 - S, DIG: 1860 - S, TREE: 1040 - S / 3 });

const front = (w, x0, x1, z0, z1, y = 0) => [[x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]].map(w.p);
const side = (w, x, y0, y1, z0, z1) => [[x, y0, z0], [x, y1, z0], [x, y1, z1], [x, y0, z1]].map(w.p);
const flat = (w, z, x0, x1, y0, y1) => [[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]].map(w.p);
/** A shape in the plane of the cut, [x, z], pushed back from y0 by h. */
const push = (w, shape, y0, h, o) => w.extrude({ at: [0, y0, 0], turn: [["x", -90]], shape: shape.map(([x, z]) => [x, -z]), h, ...o });

// ---- the sky and the ground
export function sky(w, g, look, view) {
  const far = mix(look.ground, look.navy, 0.42);
  for (let i = 0; i < 170; i++) { const p = [lerp(-3200, 5200, hash(i, 3)), lerp(-4400, -700, hash(i, 4))]; if (p[0] < view[0] || p[0] > view[2] || p[1] < view[1] || (p[0] > 950 && p[0] < 3000 && p[1] > -1800 && p[1] < -790)) continue; /* none behind the words */ g.circle(p, 2.5 + 4 * hash(i, 5) ** 3, { fill: look.paper, alpha: 0.25 + 0.5 * hash(i, 6) }); }
  // the neighbors, asleep
  for (let i = -3; i < 11; i++) { const x = i * 520 + 150 * hash(i, 9), W = 330 + 120 * hash(i, 8), h = 330 + 150 * hash(i, 7), y = 1000; g.poly([[x, y, -60], [x + W, y, -60], [x + W, y, h], [x + W / 2, y, h + W * 0.42], [x, y, h]].map(w.p), { fill: far }); if (hash(i, 12) > 0.45) g.poly(front(w, x + W * 0.58, x + W * 0.58 + 38, h - 160, h - 104, y), { fill: mix(look.flash, look.brass, 0.4), alpha: 0.8 }); }
}
/** The top of the ground: lawn, path, sidewalks and street, with everything that stands behind the house and in the garden. */
export function ground(w, g, look, S) {
  const { GATE, CURB, FAR, TREE } = street(S), lawn = mix(look.mint, look.navy, 0.66), walk = mix(look.paper, look.ground, 0.62), road = mix(look.navy, look.soft, 0.16), line = { stroke: look.edge, width: 0.9 };
  g.poly(flat(w, -30, -6000, GATE, 0, 900), { fill: lawn }).poly(flat(w, -30, FAR + 120, 8000, 0, 900), { fill: lawn });
  g.poly(flat(w, -50, CURB, FAR, 0, 900), { fill: g.linear(w.p([CURB, 0, -50]), w.p([CURB, 900, -50]), [[0, shade(road, 0.1)], [1, road]]), ...line });
  for (const [a, b] of [[GATE, CURB], [FAR, FAR + 120]]) { g.poly(flat(w, -22, a, b, 0, 900), { fill: walk, ...line }); g.line(range(8, (i) => [[a, i * 112, -22], [b, i * 112, -22]].map(w.p)), { stroke: look.edge, width: 0.8, alpha: 0.5 }); }
  g.poly(side(w, CURB, 0, 900, -50, -22), { fill: shade(walk, -0.34), ...line }).poly(side(w, FAR + 120, 0, 900, -30, -22), { fill: shade(walk, -0.34) });
  for (const y of [40, 360, 680]) g.poly(flat(w, -49, CURB + 520, CURB + 542, y, y + 170), { fill: look.paper, alpha: 0.5 });
  range(Math.floor((GATE - 846) / 112), (i) => g.poly(flat(w, -27, 846 + i * 112, 940 + i * 112, 62 + 14 * hash(i, 2), 176 + 14 * hash(i, 5)), { fill: walk, ...line })); // stepping stones, from the door to the gate
  for (let i = 0; i < 40; i++) { const x = 840 + (GATE - 870) * hash(i, 21), y = 230 + 400 * hash(i, 22), p = w.p([x, y, -30]); g.line([[-5, 0], [0, -1], [6, 0]].map(([a, b]) => [[p[0] + a * 0.5, p[1]], [p[0] + a * 1.6, p[1] - 17 + 5 * Math.abs(b)]]), { stroke: shade(lawn, 0.22), thick: 2.6 }); }
  const leaf = mix(look.mint, look.navy, 0.5); // a hedge along the back, and one tree
  w.box({ at: [(805 + GATE - 5) / 2, 690, -30], size: [GATE - 810, 90, 150], color: leaf }).done();
  for (let i = 0; i < 60; i++) { const p = w.p([815 + (GATE - 830) * hash(i, 31), 644, -20 + 128 * hash(i, 32)]); g.circle(p, 7, { fill: shade(leaf, hash(i, 33) > 0.5 ? 0.12 : -0.14) }); }
  w.cylinder({ at: [TREE, 520, -30], r: 12, h: 300, color: mix(look.brass, look.navy, 0.62), n: 20 }).done(); const c = w.p([TREE, 520, 300]);
  for (const [x, y, r, k] of [[44, 24, 80, -0.2], [-54, 18, 74, -0.1], [0, -46, 94, 0], [-30, -70, 52, 0.12]]) g.circle([c[0] + x, c[1] + y], r, { fill: shade(leaf, k) });
  for (let i = 0; i < 40; i++) { const a = polar(118 * Math.sqrt(hash(i, 41)), TAU * hash(i, 42), [c[0] - 6, c[1] - 16]); g.circle(a, 6, { fill: shade(leaf, a[0] + a[1] < c[0] + c[1] - 26 ? 0.24 : -0.26) }); }
  // the back post of the gate, and the lamp in the street
  w.box({ at: [GATE - 14, 200, -30], size: [20, 20, 96], color: mix(look.paper, look.ground, 0.35) });
  w.cylinder({ at: [GATE + 66, 420, -22], r: 17, h: 60, color: look.navy, n: 20 }).cylinder({ at: [GATE + 66, 420, 30], r: 8, h: 690, color: look.navy, n: 14 }).tube({ points: through([[GATE + 66, 420, 710], [GATE + 74, 420, 766], [GATE + 120, 420, 790], [GATE + 190, 420, 790]], 6), r: 8, color: look.navy }).done();
  const p = w.p([GATE + 206, 420, 774]); g.with({ at: w.p([GATE + 210, 420, -50]), scale: [1, 0.35] }, () => g.circle([0, 0], 330, { fill: g.radial([0, 0], 330, [[0, alpha(look.flash, 0.32)], [0.5, alpha(look.flash, 0.13)], [1, alpha(look.flash, 0)]]) }));
  g.glow(p, 330, look.flash, 0.5).poly([[-46, 2], [-30, -16], [34, -16], [46, 2]].map(([a, b]) => [p[0] + a, p[1] + b]), { fill: look.navy, stroke: look.edge, width: 1 }).ellipse([p[0], p[1] + 3], 40, 8, { fill: look.flash });
}
/** The front post of the gate: whoever goes through passes behind it. */
export const post = (w, look, S) => w.box({ at: [street(S).GATE - 14, 40, -30], size: [20, 20, 96], color: mix(look.paper, look.ground, 0.35) }).done();
/** The hole, open: 0 to 1. Its edge in the plane of the cut, from left to right. */
const pit = (DIG, open) => [[-168, 0], [-158, 0.4], [-128, 0.78], [-60, 1], [40, 1.04], [118, 0.82], [172, 0.4], [200, 0]].map(([x, z]) => [DIG + x * lerp(0.7, 1, open), -50 - 222 * z * open]);
/** The ground cut open: grass, road, stones and pipes, down to where the words lie. */
export function earth(w, g, look, open, S) {
  const { GATE, CURB, FAR, DIG, TREE } = street(S), edge = [[-6000, -30], [GATE, -30], [GATE, -22], [CURB, -22], [CURB, -50], ...(open > 0.01 ? pit(DIG, open) : []), [FAR, -50], [FAR, -22], [FAR + 120, -22], [FAR + 120, -30], [8000, -30]], at = ([x, z], y = 0) => w.p([x, y, z]);
  if (open > 0.01) { // inside the hole: its back, then its left side and its floor
    const q = pit(DIG, open), soil = mix(look.deep, look.brass, 0.17); g.poly([...q.map((p) => at(p, 170))], { fill: shade(soil, -0.12), stroke: look.edge, width: 1 });
    q.slice(1).forEach((b, i) => { const a = q[i], n = b[1] - a[1]; if (i < 5) g.poly([at(a), at(b), at(b, 170), at(a, 170)], { fill: shade(soil, n < -40 ? -0.02 : 0.14), stroke: look.edge, width: 0.6 }); });
    for (let i = 0; i < 22; i++) { const x = DIG - 110 + 260 * hash(i, 51), z = -70 - 150 * open * hash(i, 52); g.circle(at([x, z], 169), 4 + 6 * hash(i, 53), { fill: shade(soil, 0.2 * hash(i, 54)), alpha: open }); }
  }
  g.poly([...edge.map((p) => at(p)), at([8000, -4000]), at([-6000, -4000])], { fill: look.deep });
  const band = (x0, x1, z0, z1, fill) => { if (open < 0.01 || x1 < DIG - 170 || x0 > DIG + 200) return g.poly(front(w, x0, x1, z0, z1), { fill }); const q = pit(DIG, open); g.poly(front(w, x0, q[0][0] + 6 * open, z0, z1), { fill }).poly(front(w, q[7][0] - 14 * open, x1, z0, z1), { fill }); };
  band(-6000, GATE, -52, -30, mix(look.mint, look.navy, 0.42)); band(FAR + 120, 8000, -52, -30, mix(look.mint, look.navy, 0.42));
  band(CURB, FAR, -92, -50, mix(look.navy, look.soft, 0.3)); band(CURB, FAR, -122, -92, mix(look.deep, look.soft, 0.14));
  for (const [a, b] of [[GATE, CURB], [FAR, FAR + 120]]) g.poly(front(w, a, b, -56, -22), { fill: mix(look.paper, look.ground, 0.42), stroke: look.edge, width: 0.9 });
  for (const x of [CURB - 26, FAR]) g.poly(front(w, x, x + 26, -110, -22), { fill: mix(look.paper, look.ground, 0.28), stroke: look.edge, width: 0.9 });
  for (let i = 0; i < 74; i++) { const x = lerp(-1500, 3600, hash(i, 61)), z = lerp(-84, -330, hash(i, 62)), r = 5 + 13 * hash(i, 63) ** 2, p = at([x, z]); if (Math.abs(z - DEEP) < 34 + r || (Math.abs(x - DIG) < 215 && open > 0.01) || (x > CURB && z > -140)) continue; g.ellipse(p, r * 1.5, r, { fill: mix(look.deep, look.soft, 0.1 + 0.12 * hash(i, 64)) }, 0.5 * hash(i, 65)); }
  g.line(range(5, (i) => through([[TREE + (i - 2) * 7, -52], [TREE + (i - 2) * 34, -92], [TREE + (i - 2) * (44 + 9 * i), -128 - 14 * ((i * 2) % 3)]], 6).map((p) => at(p))), { stroke: mix(look.brass, look.navy, 0.62), thick: 7 }); // roots
  for (const [x, z, r, c] of [[DIG + 470, -300, 40, look.mint], [DIG + 630, -250, 27, look.brass]]) g.circle(at([x, z]), r, { fill: shade(c, -0.42), stroke: look.edge, width: 1.1 }).circle(at([x, z]), r * 0.76, { fill: look.edge }); // water and gas, going along the street
  g.line(edge.map((p) => at(p)), { stroke: look.edge, width: 1.5 });
  for (const x of [L - 14, R - T - 14]) { const q = front(w, x, x + T + 28, -128, -34); g.poly(q, { fill: shade(look.paper, 0.1), stroke: look.edge, width: 1.2 }).hatch(q, { gap: 15, slope: -0.9, stroke: look.brass, width: 0.8, alpha: 0.5 }); } // the feet of the house
}

// ---- the house
/** How far the front door stands open for a phone at x. It falls shut behind whoever goes out. */
export const door = (x) => smooth(part(x, 545, 690)) * (1 - smooth(part(x, 1010, 1190)));
/** What the radio has lost on its way from the box to a point of the cut, in decibels: distance, then every wall and floor in between. */
export function lost(x, z) {
  const [bx, bz] = EAR, d = Math.hypot(x - bx, z - bz), across = (v) => bz + ((z - bz) * (v - bx)) / (x - bx || 1e-6);
  let l = 35 * Math.log10(Math.max(0.5, d / METER));
  if (z > 645) l += 6 * smooth(part(bx + ((x - bx) * (645 - bz)) / (z - bz), 100, 30)); // the floor
  if (x < -300) l += 3 * smooth(part(x, -300, -350)) * smooth(part(across(-315), 660, 600)); // the wall of the hall
  if (x > 640) l += 10 * smooth(part(x, 640, 750)); // the front of the house, from where the edge of the phone gets to it
  return l;
}
/** How much may be lost and still light each bar, first to fourth. No standard sets these lines, so here they give every bar its share of the garden, the long one and the short one. */
const NEEDS = (S) => (S ? [36.8, 34.9, 32.7, 29.6] : [39.8, 37, 33.8, 29.6]);
export const bars = (x, z, S) => NEEDS(S).map((n) => smooth(part(lost(x, z), n + 0.35, n - 0.35)));
export const count = (x, z, S) => NEEDS(S).filter((n) => lost(x, z) < n).length;

/** One room without its front: the wall at the back, the wall on the left and the floor. */
function room(w, g, look, { x0, x1, z0, z1, lamp, tone, floor, boards = 74 }) {
  const c = w.p([lamp[0], D, lamp[1]]), night = mix(tone, look.ground, 0.4), wall = (n) => g.radial(c, 900, [[0, mix(tone, look.flash, 0.55)], [0.25, mix(tone, look.flash, 0.18)], [0.62, shade(tone, -0.06 - n)], [1, shade(night, -n)]]);
  g.poly(front(w, x0, x1, z0, z1, D), { fill: wall(0) }).poly(side(w, x0, 0, D, z0, z1), { fill: wall(0.13) });
  const f = w.p([lamp[0], D * 0.5, z0]); g.poly(flat(w, z0, x0, x1, 0, D), { fill: g.radial(f, 760, [[0, mix(floor, look.flash, 0.3)], [0.5, floor], [1, mix(floor, look.ground, 0.42)]]) });
  g.with({ clip: flat(w, z0, x0, x1, 0, D) }, () => g.line(range(Math.ceil(D / boards), (i) => [[x0, i * boards, z0], [x1, i * boards, z0]].map(w.p)), { stroke: shade(floor, -0.34), width: 0.8, alpha: 0.6 }));
  g.poly(front(w, x0, x1, z0, z0 + 26, D), { fill: shade(tone, 0.25), stroke: shade(tone, -0.35), width: 0.7 }).poly(side(w, x0, 0, D, z0, z0 + 26), { fill: shade(tone, 0.05), stroke: shade(tone, -0.4), width: 0.7 }); // the skirting board
  g.line([[x0, D, z0], [x0, D, z1]].map(w.p), { stroke: shade(tone, -0.4), width: 0.9 });
}
/** A lamp on a cord from the ceiling, and its light. */
function lamp(w, g, look, x, y, z, top, r = 58) {
  g.line([[x, y, top], [x, y, z + 60]].map(w.p), { stroke: look.edge, width: 1.3 }); const p = w.p([x, y, z]);
  g.glow([p[0], p[1] - 6], 320, look.flash, 0.5); w.lathe({ at: [x, y, z], profile: [[r, 0], [r * 0.8, 22], [r * 0.3, 52], [8, 66]], color: look.navy, gloss: 0.3 }).done(); g.ellipse([p[0], p[1]], r * 0.94, r * 0.32, { fill: look.flash, stroke: look.edge, width: 0.9 });
}
const frame = (w, g, look, x, z, W, H, draw) => { g.poly(front(w, x - 12, x + W + 12, z - 12, z + H + 12, D), { fill: look.brass, stroke: look.edge, width: 1 }); draw(front(w, x, x + W, z, z + H, D)); };

/** The house, room by room, from the back to the front. shut: 0 open to 1 shut, for the front door. sheet: how far the photo is out of the printer. */
export function house(w, g, look, { open = 0, sheet = 0, photo }) {
  const wood = mix(look.brass, look.paper, 0.34), pen = { stroke: look.edge, width: 1 }, cutFace = shade(look.paper, 0.34), at = (x, z, y = 0) => w.p([x, y, z]);
  // the left half of the roof, seen from above as a sliver
  const tile = mix(look.navy, look.sky, 0.2), roofTop = (x) => RIDGE + 58 - Math.abs(x - MID) * SLOPE, slope = (x0, x1, y0, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(([x, y]) => at(x, roofTop(x), y));
  g.poly(slope(L - 80, MID, 0, D + 40), { fill: shade(tile, 0.16), ...pen });
  // downstairs, left: the living room with the printer
  const blue = mix(look.paper, look.sky, 0.42), green = mix(look.paper, look.mint, 0.42), warm = mix(look.paper, look.brass, 0.2);
  room(w, g, look, { x0: L + T, x1: -315, z0: 0, z1: 640, lamp: [-560, 440], tone: blue, floor: wood });
  g.ellipse(at(-560, 1, 210), 205, 62, { fill: shade(look.mint, -0.3), stroke: look.edge, width: 0.9 }).ellipse(at(-560, 1, 210), 172, 50, { stroke: look.paper, width: 1.2, alpha: 0.6 });
  g.shadow(at(-640, 1, 380), 230, 56, 0.4); w.box({ at: [-640, 400, 34], size: [330, 170, 150], color: mix(look.brass, look.navy, 0.3) });
  for (const x of [-790, -490]) for (const y of [330, 470]) w.box({ at: [x, y, 0], size: [16, 16, 34], color: look.navy }); w.done();
  g.line([[[-640, 315, 50], [-640, 315, 172]], [[-796, 315, 112], [-484, 315, 112]]].map((l) => l.map(w.p)), { stroke: look.edge, width: 0.9 }); for (const x of [-712, -568]) for (const z of [142, 82]) g.circle(at(x, z, 314), 6, { fill: look.brass, stroke: look.edge, width: 0.8 });
  printer(w, g, look, sheet, photo);
  lamp(w, g, look, -470, 250, 440, 640, 50);
  // downstairs, right, and all the way up: the hall with the stairs
  room(w, g, look, { x0: -300, x1: R - T, z0: 0, z1: 1300, lamp: [330, 960], tone: warm, floor: wood });
  frame(w, g, look, 480, 860, 120, 160, (q) => { g.poly(q, { fill: shade(look.sky, -0.1), ...pen }); g.with({ clip: q }, () => { const c = [(q[0][0] + q[2][0]) / 2, (q[0][1] + q[2][1]) / 2]; g.ellipse([c[0], c[1] + 70], 46, 48, { fill: look.navy }).ellipse([c[0], c[1] - 4], 21, 26, { fill: look.paper }); }); });
  stairs(w, g, look, wood, warm);
  lamp(w, g, look, 330, 300, 930, 1300, 74);
  // upstairs: the bedroom, a wall with a doorway, and the landing
  g.poly(flat(w, U, L + T, 60, 0, D), { fill: wood }); room(w, g, look, { x0: L + T, x1: -170, z0: U, z1: 1300, lamp: [-420, 1090], tone: green, floor: wood });
  g.line(range(15, (i) => [at(L + T + 24 + i * 46, U + 28, D), at(L + T + 24 + i * 46, 1300, D)]), { stroke: shade(green, -0.2), width: 0.9, alpha: 0.45 });
  const pane = front(w, -770, -600, 890, 1130, D); g.poly(front(w, -786, -584, 874, 1146, D), { fill: cutFace, ...pen }).poly(pane, { fill: g.linear(pane[3], pane[0], [[0, look.navy], [1, look.ground]]), ...pen }); g.with({ clip: pane }, () => { const m = [pane[3][0] + 116, pane[3][1] + 74]; g.glow(m, 90, look.paper, 0.35).circle(m, 25, { fill: look.paper }).circle([m[0] + 12, m[1] - 7], 22, { fill: look.navy }); }); g.line([[at(-685, 890, D), at(-685, 1130, D)], [at(-770, 1010, D), at(-600, 1010, D)]], { stroke: cutFace, thick: 9 });
  g.shadow(at(-350, U + 1, 330), 220, 70, 0.4); w.box({ at: [-352, 380, U + 20], size: [310, 230, 44], color: mix(look.brass, look.navy, 0.35) }).done().box({ at: [-352, 380, U + 64], size: [300, 220, 46], color: look.paper }).done().box({ at: [-398, 378, U + 108], size: [214, 232, 16], color: look.sky }).done().box({ at: [-242, 390, U + 110], size: [70, 150, 26], color: cutFace }).done().box({ at: [-190, 380, U], size: [16, 250, 230], color: mix(look.brass, look.navy, 0.35) }).done();
  g.line(range(4, (i) => [[-490 + i * 56, 262, U + 125], [-490 + i * 56, 494, U + 125]].map(w.p)), { stroke: look.navy, width: 1, alpha: 0.6 });
  lamp(w, g, look, -430, 220, 1090, 1300, 60);
  g.poly(flat(w, U, -170, 60, 0, D), { fill: g.radial(at(330, 900, 300), 760, [[0, mix(wood, look.flash, 0.4)], [1, shade(wood, -0.12)]]) }).poly(front(w, -155, -140, U, 1300, D), { fill: warm });
  g.poly([[-155, 200, U], [-155, D, U], [-155, D, 1300], [-155, 0, 1300], [-155, 0, 1230], [-155, 200, 1230]].map(w.p), { fill: g.linear(at(-155, 900, 0), at(-155, 900, D), [[0, shade(warm, -0.02)], [1, shade(warm, -0.2)]]), ...pen }); // the doorway to the landing
  g.line([[60, 20, U], [60, D, U]].map(w.p), { stroke: look.edge, width: 1 }); rail(w, g, look, [[60, 330, U], [60, D, U]], 4);
  // the attic, dark, with what nobody has unpacked
  const attic = [[L + T, TOP], [R - T, TOP], [R - T, TOP + 24], [MID, RIDGE], [L + T, TOP + 24]], dark = mix(look.navy, look.edge, 0.35);
  g.poly(attic.map(([x, z]) => at(x, z)), { fill: dark }).poly(attic.map(([x, z]) => at(x, z, D)), { fill: shade(dark, 0.1) }).poly(flat(w, TOP, L + T, R - T, 0, D), { fill: mix(look.navy, look.brass, 0.16) }).line(range(7, (i) => [at(L + T, TOP, i * 78), at(R - T, TOP, i * 78)]), { stroke: look.edge, width: 0.8, alpha: 0.6 });
  g.line(range(7, (i) => { const x = MID + (i - 3) * 200; return [at(x, TOP, D), at(x, RIDGE - Math.abs(x - MID) * SLOPE, D)]; }), { stroke: mix(wood, look.edge, 0.7), thick: 15, cap: "butt" });
  w.box({ at: [-330, 330, TOP], size: [190, 130, 110], color: mix(look.brass, look.edge, 0.5) }).box({ at: [-150, 300, TOP], size: [120, 110, 84], color: mix(look.mint, look.edge, 0.62) }).box({ at: [-320, 330, TOP + 110], size: [110, 90, 70], color: mix(look.paper, look.edge, 0.6) }).done();
  outside(w, g, look, open);
  // the roof over all of it
  g.poly(side(w, R + 80, 0, D + 40, roofTop(R + 80) - 58, roofTop(R + 80)), { fill: shade(tile, -0.3), ...pen }).poly(slope(MID, R + 80, 0, D + 40), { fill: tile, ...pen });
  const rows = 15, step = (R + 80 - MID) / rows; for (let i = 0; i < rows; i++) for (let j = 0; j < 9; j++) { const x = MID + i * step, y = clamp((j - (i % 2) / 2) * 67, 0, D + 40), y1 = clamp((j + 1 - (i % 2) / 2) * 67, 0, D + 40), k = hash(i * 9 + j, 71); if (y1 > y && k > 0.45) g.poly(slope(x, x + step, y, y1), { fill: shade(tile, (k - 0.7) * 0.34) }); }
  g.line(range(rows - 1, (i) => [at(MID + (i + 1) * step, roofTop(MID + (i + 1) * step), 0), at(MID + (i + 1) * step, roofTop(MID + (i + 1) * step), D + 40)]), { stroke: look.edge, width: 0.9, alpha: 0.8 });
  g.line(range(rows, (i) => range(8, (j) => { const y = (j + 1 - (i % 2) / 2) * 67; return y < D + 40 ? [at(MID + i * step, roofTop(MID + i * step), y), at(MID + (i + 1) * step, roofTop(MID + (i + 1) * step), y)] : null; }).filter(Boolean)).flat(), { stroke: look.edge, width: 0.7, alpha: 0.45 });
  w.box({ at: [300, 400, roofTop(300) - 40], size: [120, 110, 290], color: mix(look.paper, look.ground, 0.5) }).box({ at: [300, 400, roofTop(300) + 250], size: [140, 130, 24], color: mix(look.paper, look.ground, 0.35) }).done();
  g.line([at(MID, roofTop(MID), 0), at(MID, roofTop(MID), D + 40)], { stroke: shade(tile, 0.3), thick: 13 });
  // what the saw went through
  const body = [[L, -50], [R, -50], [R, 0], [-300, 0], [-300, 620], [60, 620], [60, U], [L + T, U], [L + T, 1290], [-185, 1290], [-185, 1230], [-155, 1230], [-155, 1290], [R - T, 1290], [R - T, 570], [R, 570], [R, TOP], [R + 80, roofTop(R + 80) - 58], [R + 80, roofTop(R + 80)], [MID, RIDGE + 58], [L - 80, roofTop(L - 80)], [L - 80, roofTop(L - 80) - 58], [L, TOP]], rings = [body, [[L + T, 0], [-330, 0], [-330, 620], [L + T, 620]], attic].map((r) => r.map(([x, z]) => at(x, z)));
  g.poly(rings, { fill: cutFace, stroke: look.edge, width: 1.6, rule: "evenodd" }).hatch(rings, { gap: 15, slope: -0.9, stroke: look.brass, width: 0.8, alpha: 0.5, rule: "evenodd" });
}
function printer(w, g, look, sheet, photo) {
  const x = -640, y = 400, z = 184, c = shade(look.paper, 0.2);
  w.box({ at: [x, y, z], size: [250, 150, 92], color: c }).box({ at: [x, y + 20, z + 92], size: [214, 96, 14], color: look.navy }).done();
  g.poly([[x - 92, y + 50, z + 106], [x + 92, y + 50, z + 106], [x + 92, y + 84, z + 214], [x - 92, y + 84, z + 214]].map(w.p), { fill: look.paper, stroke: look.edge, width: 0.9 });
  const slot = [[x - 92, z + 22], [x + 92, z + 22], [x + 92, z + 44], [x - 92, z + 44]].map(([a, b]) => w.p([a, y - 75.5, b])); g.poly(slot, { fill: look.edge }).circle(w.p([x + 96, y - 76, z + 72]), 6, { fill: look.mint });
  if (sheet > 0.01 && photo) { const n = 178 * sheet; g.with({ clip: [w.p([x - 200, y - 75, z + 34]), w.p([x + 200, y - 75, z + 34]), w.p([x + 200, y - 420, z - 200]), w.p([x - 200, y - 420, z - 200])] }, () => w.decal([x, y - 75 - n * 0.55 + 49, z + 36 - n * 0.42 + 37], [1, 0, 0], [0, -0.796, -0.605], (q) => photo(q, 168, 124)).done()); }
}
function stairs(w, g, look, wood, wall) {
  const n = 11, x0 = 560, dx = 500 / n, dz = U / n, y0 = 330, y1 = 526, at = (x, z, y) => w.p([x, y, z]), pen = { stroke: look.edge, width: 0.8 };
  for (let i = n - 1; i >= 0; i--) { // from the top down: the lower steps stand in front
    const a = x0 - i * dx, b = a - dx, z = i * dz;
    g.poly([[b, z + dz, y0], [a, z + dz, y0], [a, z + dz, y1], [b, z + dz, y1]].map((p) => at(...p)), { fill: shade(wood, 0.16), ...pen }).poly([[a, z, y0], [a, z, y1], [a, z + dz, y1], [a, z + dz, y0]].map((p) => at(...p)), { fill: shade(wood, -0.22), ...pen });
    g.poly([[b, z + dz, y0 + 42], [a, z + dz, y0 + 42], [a, z + dz, y1 - 42], [b, z + dz, y1 - 42]].map((p) => at(...p)), { fill: shade(look.sky, -0.12) }).poly([[a, z, y0 + 42], [a, z, y1 - 42], [a, z + dz, y1 - 42], [a, z + dz, y0 + 42]].map((p) => at(...p)), { fill: shade(look.sky, -0.38) });
  }
  const saw = range(n, (i) => [[x0 - i * dx, i * dz], [x0 - i * dx, (i + 1) * dz]]).flat(), flank = [...saw, [x0 - n * dx, U], [x0 - n * dx, 0]].map(([x, z]) => at(x, z, y0));
  g.poly(flank, { fill: g.linear(at(560, 0, y0), at(60, 600, y0), [[0, shade(wall, 0.06)], [1, shade(wall, -0.16)]]), stroke: look.edge, width: 1.1 });
  g.poly([[96, 14], [250, 14], [250, 300], [96, 400]].map(([x, z]) => at(x, z, y0 - 1)), { fill: shade(wall, -0.1), ...pen }).circle(at(228, 170, y0 - 2), 7, { fill: look.brass, ...pen }); // the cupboard under the stairs
  rail(w, g, look, [[x0 - 12, y0, dz], [x0 - n * dx + 12, y0, U]], n);
}
/** Banisters: a rail 150 above a line, on n thin posts. */
function rail(w, g, look, [a, b], n) {
  const m = (t, h) => w.p([lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t) + h]);
  g.line(range(n + 1, (i) => [m(i / n, 0), m(i / n, 150)]), { stroke: look.navy, thick: 6 }).line([m(0, 150), m(1, 150)], { stroke: look.edge, thick: 15 }).line([m(0, 151), m(1, 151)], { stroke: shade(look.navy, 0.2), thick: 10 });
  for (const t of [0, 1]) g.line([m(t, -8), m(t, 168)], { stroke: look.edge, thick: 17 }).line([m(t, -6), m(t, 166)], { stroke: look.navy, thick: 13 }).circle(m(t, 180), 13, { fill: look.brass, stroke: look.edge, width: 0.9 });
}
/** The end wall, seen from the street, with its windows and the front door. */
function outside(w, g, look, open) {
  const brick = mix(look.paper, look.ground, 0.6), pen = { stroke: look.edge, width: 1 }, B = D + 30;
  g.poly([[R, 210, -30], [R, B, -30], [R, B, TOP], [R, 0, TOP], [R, 0, 570], [R, 210, 570]].map(w.p), { fill: g.linear(w.p([R, 0, 500]), w.p([R, B, 500]), [[0, shade(brick, 0.06)], [1, shade(brick, -0.16)]]), stroke: look.edge, width: 1.3 });
  g.line(range(22, (i) => [[R, i < 10 ? 212 : 2, i * 60 - 20], [R, B, i * 60 - 20]].map(w.p)), { stroke: look.edge, width: 0.7, alpha: 0.28 });
  g.poly(side(w, R, 0, 210, -30, 0), { fill: shade(look.paper, -0.1), ...pen }).poly([[R - T, 210, 0], [R, 210, 0], [R, 210, 570], [R - T, 210, 570]].map(w.p), { fill: shade(brick, 0.2), ...pen });
  for (const [y0, y1, z0, z1] of [[300, 460, 230, 470], [210, 390, 850, 1110]]) { const q = side(w, R + 1, y0, y1, z0, z1); g.poly(side(w, R + 2, y0 - 14, y1 + 14, z0 - 26, z1 + 14), { fill: mix(look.paper, look.ground, 0.25), ...pen }).poly(q, { fill: g.linear(q[3], q[0], [[0, look.flash], [1, mix(look.flash, look.brass, 0.5)]]), ...pen }).line([[[R + 2, (y0 + y1) / 2, z0], [R + 2, (y0 + y1) / 2, z1]], [[R + 2, y0, (z0 + z1) / 2], [R + 2, y1, (z0 + z1) / 2]]].map((l) => l.map(w.p)), { stroke: mix(look.paper, look.ground, 0.25), thick: 8 }); g.glow([(q[0][0] + q[2][0]) / 2, (q[0][1] + q[2][1]) / 2], 190, look.flash, 0.28); }
  const a = open * 1.75, d = [Math.sin(a), -Math.cos(a)], leaf = (u, z) => w.p([R - 12 + d[0] * u, 208 + d[1] * u, z]), paint = shade(mix(look.mint, look.navy, 0.34), 0.1 * Math.sin(a) - 0.05); // the door turns on its hinges at the back
  if (open > 0.02) g.poly([w.p([R, 0, -29]), w.p([R, 210, -29]), w.p([R + 330, 240, -29]), w.p([R + 330, -60, -29])], { fill: alpha(look.flash, 0.3 * open) });
  g.poly([leaf(0, 0), leaf(206, 0), leaf(206, 566), leaf(0, 566)], { fill: paint, ...pen }); for (const [z0, z1] of [[40, 250], [290, 530]]) g.poly([leaf(36, z0), leaf(170, z0), leaf(170, z1), leaf(36, z1)], { fill: shade(paint, -0.12), stroke: look.edge, width: 0.8 }); g.circle(leaf(186, 270), 8, { fill: look.brass, ...pen });
  const l = w.p([R + 26, 236, 640]); g.glow(l, 210, look.flash, 0.5).rect(l[0] - 13, l[1] - 24, 26, 42, { r: 5, fill: look.flash, ...pen }).poly([[l[0] - 18, l[1] - 24], [l[0], l[1] - 40], [l[0] + 18, l[1] - 24]], { fill: look.navy, ...pen });
}

// ---- the cable
const LINE = through([[62, 0, 4], [64, 0, -70], [96, 0, -160], [190, 0, -203], [420, 0, DEEP], [900, 0, DEEP], [1500, 0, DEEP]], 8), HOME = through([[-18, 150, 158], [34, 132, 150], [64, 70, 84], [66, 14, 44], [62, 0, 2]], 7);
/** The way of the message once the box lets go of it: off the box, down through the floor, and along the cable out of the page. */
const ROAD = [...through([[-130, 40, 292], [-30, 10, 300], [44, -10, 200], [64, -12, 20]], 8), ...LINE.slice(6).map(([x, , z]) => [x, -12, z]), [3400, -12, DEEP]];
export const road = (u) => { const m = clamp(u, 0, 1), far = ROAD.slice(1).reduce((s, p, i) => (s.push(s[i] + Math.hypot(...p.map((v, k) => v - ROAD[i][k]))), s), [0]), at = m * far.at(-1), i = Math.max(1, far.findIndex((v) => v >= at)), k = (at - far[i - 1]) / (far[i] - far[i - 1] || 1); return ROAD[i].map((v, j) => lerp(ROAD[i - 1][j], v, k)); };
const tone = (look, lives) => mix(mix(look.sky, look.navy, 0.45), look.sky, lives);
const beam = (w, g, look, q, a, t) => { const p = q.map(w.p), o = { cap: "butt" }; if (a > 0.01) g.line(p, { ...o, stroke: look.flash, thick: 64, alpha: 0.09 * a }).line(p, { ...o, stroke: look.flash, thick: 38, alpha: 0.13 * a }).line(p, { ...o, stroke: mix(look.flash, look.brass, 0.35), thick: 12, alpha: a }).line(p, { ...o, stroke: shade(look.flash, 0.45), thick: 8, dash: [40, 90], dashAt: -t * 210, alpha: a }); };
/** The last bit of cable in the hall, from the box to the floor. lives: 1 with light in it, 0 dead. */
export const lead = (w, g, look, lives, t) => { hose(w, look, { points: HOME, r: 13, color: tone(look, lives) }); w.done(); beam(w, g, look, HOME, lives, t); };
/** The cable in the ground. cut: 0 whole to 1 parted. mend: 1 with a sleeve over the joint. The light comes from the street, so it dies on the side of the house. */
export function line(w, g, look, { cut = 0, mend = 0, t = 0, S = 0 }) {
  const { DIG } = street(S), r = 13, c = smooth(cut), gap = 112 * c, bend = (s) => [[DIG + s * (gap + 26 * c), 0, DEEP], [DIG + s * gap, 0, DEEP + 4 * c], [DIG + s * (gap - 34 * c), 0, DEEP + 26 * c], [DIG + s * (gap - 52 * c), 0, DEEP + 66 * c]];
  const west = [...LINE.filter((p) => p[0] < DIG - 170), ...(c ? through(bend(-1), 6) : [[DIG, 0, DEEP]])], east = [...(c ? through(bend(1), 6).reverse() : [[DIG, 0, DEEP]]), [2600, 0, DEEP], [5200, 0, DEEP], [8000, 0, DEEP]];
  const glass = (q, s, on) => { const e = w.p(q.at(-1)), b = w.p(q.at(-3)), d = [e[0] - b[0], e[1] - b[1]], l = Math.hypot(...d) || 1, u = d.map((v) => v / l), n = [-u[1], u[0]]; if (on) g.glow([e[0] + u[0] * 26, e[1] + u[1] * 26], 120, look.flash, 0.75 * c); for (let i = 0; i < 6; i++) { const k = (i - 2.5) / 2.5, m = (24 + 11 * ((i * 2) % 3)) * c, tip = [e[0] + u[0] * m + n[0] * k * 24 * c, e[1] + u[1] * m + n[1] * k * 24 * c]; g.line([[e[0] + n[0] * k * 7, e[1] + n[1] * k * 7], tip], { stroke: on ? look.flash : look.sky, thick: 3.4 }); if (on) g.circle(tip, 4.6, { fill: look.flash }); } };
  if (c > 0.02) { glass(west, -1, false); glass([...east].reverse(), 1, true); }
  const lives = 1 - smooth(part(cut, 0, 0.45)); hose(w, look, { points: west, r, color: tone(look, lives) }); hose(w, look, { points: east, r }); w.done(); beam(w, g, look, west, lives, t); beam(w, g, look, east, 1, t); g.ellipse(w.p([62, 0, 0]), 24, 8, { fill: look.navy, stroke: look.edge, width: 1 });
  if (mend > 0.01) w.cylinder({ at: [DIG - 62, 0, DEEP], axis: "x", r: 23, h: 124, color: look.brass, gloss: 0.5, alpha: mend }).cylinder({ at: [DIG - 74, 0, DEEP], axis: "x", r: 18, h: 13, color: look.navy, alpha: mend, layer: -1 }).cylinder({ at: [DIG + 62, 0, DEEP], axis: "x", r: 18, h: 13, color: look.navy, alpha: mend, layer: 1 }).done();
}

// ---- the excavator
const PIN = [2205, 165], REACH = [440, 310], SEAT = 2340; // where the arm is hinged, the lengths of its two parts, and the middle of the machine
/** Where the bucket hangs and how it is turned: parked, raised, teeth on the cable, dragging, torn through, raised again. */
const MOVES = [[0, 1915, 330, 12], [0.55, 1868, 392, -50], [1, 1850, 6, -58], [1.45, 1895, -30, -22], [2, 1975, 96, 34], [3, 1868, 392, -50]];
const pose = (q) => { const i = Math.max(1, MOVES.findIndex((m) => m[0] >= q - 1e-9)), [a, b] = [MOVES[i - 1], MOVES[i]], k = (q - a[0]) / (b[0] - a[0]); return a.slice(1).map((v, j) => lerp(v, b[j + 1], i === 2 ? k * k : smooth(k))); };
const turnBy = (deg) => { const c = Math.cos((deg * TAU) / 360), s = Math.sin((deg * TAU) / 360); return ([x, z], k = 1.15) => [(x * c - z * s) * k, (x * s + z * c) * k]; };
/** q: 0 parked, 1 the teeth touch the cable, 2 torn through, 3 the arm raised again over the open hole. */
export function digger(w, g, look, q) {
  const [px, pz, deg] = pose(clamp(q, 0, 3)), yellow = look.brass, S = SEAT, Z = -50, o = { color: yellow, gloss: 0.2, width: 1.1 }, steel = mix(look.soft, look.navy, 0.35);
  const d = Math.hypot(px - PIN[0], pz - PIN[1]), a0 = Math.atan2(pz - PIN[1], px - PIN[0]), a1 = Math.acos(clamp((REACH[0] ** 2 + d * d - REACH[1] ** 2) / (2 * REACH[0] * d), -1, 1)), A = a0 - a1, E = [PIN[0] + Math.cos(A) * REACH[0], PIN[1] + Math.sin(A) * REACH[0]]; // two bars and a target: the elbow is where their circles meet
  g.shadow(w.p([S + 10, 190, Z]), 380, 120, 0.6);
  const track = (y) => { const n = 9, ring = [...range(n, (i) => polar(62, Math.PI / 2 + (i / (n - 1)) * Math.PI, [S - 210, Z + 62])), ...range(n, (i) => polar(62, -Math.PI / 2 + (i / (n - 1)) * Math.PI, [S + 210, Z + 62]))]; push(w, ring, y, 86, { color: mix(look.navy, look.edge, 0.45), smooth: true, width: 1.1 }).done(); g.poly(ring.map(([x, z]) => w.p([S + (x - S) * 0.93, y - 1, Z + 62 + (z - Z - 62) * 0.72])), { fill: look.navy, stroke: look.edge, width: 0.9 }); range(6, (i) => g.circle(w.p([S - 205 + i * 82, y - 2, Z + 62]), i % 5 ? 21 : 34, { fill: steel, stroke: look.edge, width: 0.9 }).circle(w.p([S - 205 + i * 82, y - 2, Z + 62]), 8, { fill: look.edge })); };
  track(270); w.cylinder({ at: [S, 190, Z + 112], r: 100, h: 40, color: look.navy, n: 40 }).done();
  push(w, [[S - 226, 100], [S + 214, 100], [S + 262, 140], [S + 262, 250], [S + 226, 292], [S - 226, 292]], 66, 250, o).done();
  g.line(range(6, (i) => [w.p([S + 90 + i * 20, 64, 160]), w.p([S + 90 + i * 20, 64, 246])]), { stroke: look.edge, thick: 7 }); g.poly(front(w, S - 226, S + 262, 112, 126, 65), { fill: look.edge, alpha: 0.75 });
  push(w, [[S - 206, 290], [S - 210, 430], [S - 172, 574], [S + 20, 584], [S + 28, 290]], 84, 214, { color: look.navy, width: 1.1 }).done(); // the cab, with the light on
  const glass = [[S - 186, 306], [S - 190, 430], [S - 158, 556], [S - 72, 560], [S - 72, 306]].map(([x, z]) => w.p([x, 83, z])), pane = [[S - 56, 306], [S - 56, 560], [S + 6, 562], [S + 10, 306]].map(([x, z]) => w.p([x, 83, z])), warm = g.linear(w.p([S, 83, 560]), w.p([S, 83, 300]), [[0, look.flash], [1, mix(look.brass, look.navy, 0.35)]]);
  g.poly(glass, { fill: warm, stroke: look.edge, width: 1 }).poly(pane, { fill: warm, stroke: look.edge, width: 1 }).with({ clip: [glass, pane] }, () => { const h = w.p([S - 66, 83, 462]); g.poly([[h[0] - 62, h[1] + 190], [h[0] - 48, h[1] + 48], [h[0] - 14, h[1] + 24], [h[0] + 26, h[1] + 26], [h[0] + 58, h[1] + 58], [h[0] + 66, h[1] + 190]], { fill: look.edge }).circle(h, 26, { fill: look.edge }).poly([[h[0] - 40, h[1] - 4], [h[0] - 28, h[1] - 26], [h[0], h[1] - 34], [h[0] + 28, h[1] - 20], [h[0] + 30, h[1] - 2]], { fill: look.edge }); }).line([w.p([S - 64, 82, 300]), w.p([S - 64, 82, 566])], { stroke: look.navy, thick: 13 });
  push(w, [[S - 196, 574], [S + 36, 584], [S + 30, 602], [S - 184, 594]], 72, 238, { ...o, width: 1 }).done(); track(34);
  // the arm. Each rod slides in its cylinder, so the two together are always as long as the joint asks
  const ram = (p, r, y, k = 1) => { const m = [lerp(p[0], r[0], 0.56), lerp(p[1], r[1], 0.56)]; g.line([w.p([p[0], y, p[1]]), w.p([r[0], y, r[1]])], { stroke: look.edge, thick: 15 * k, cap: "butt" }).line([w.p([p[0], y, p[1]]), w.p([r[0], y, r[1]])], { stroke: shade(look.soft, 0.3), thick: 11 * k, cap: "butt" }).line([w.p([p[0], y, p[1]]), w.p([m[0], y, m[1]])], { stroke: look.edge, thick: 32 * k, cap: "butt" }).line([w.p([p[0], y, p[1]]), w.p([m[0], y, m[1]])], { stroke: steel, thick: 26 * k, cap: "butt" }); };
  const along2 = (a, b, t, off) => { const v = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...v), n = [v[1] / l, -v[0] / l]; return [a[0] + v[0] * t + n[0] * off, a[1] + v[1] * t + n[1] * off]; }, bow = cubic(PIN, along2(PIN, E, 0.3, 150), along2(PIN, E, 0.62, 128), E, 14);
  const fat = (pts, wide) => { const s = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], v = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...v), h = wide(i / (pts.length - 1)); return [[p[0] - (v[1] / l) * h, p[1] + (v[0] / l) * h], [p[0] + (v[1] / l) * h, p[1] - (v[0] / l) * h]]; }); return [...s.map((q) => q[0]), ...s.map((q) => q[1]).reverse()]; };
  const P = [px, pz], tail = along2(E, P, -0.2, 26), B = turnBy(deg), bolt = (p, y, r = 17) => g.circle(w.p([p[0], y, p[1]]), r, { fill: steel, stroke: look.edge, width: 1 }).circle(w.p([p[0], y, p[1]]), r * 0.36, { fill: look.edge }), on = (p) => { const v = B(p); return [px + v[0], pz + v[1]]; };
  ram([PIN[0] - 34, PIN[1] - 62], bow[6], 62, 1.1);
  push(w, [tail, along2(E, P, 0.02, 34), along2(E, P, 1.04, 20), along2(E, P, 1.04, -20), along2(E, P, 0.05, -34)], 50, 46, { ...o, smooth: true }).done();
  push(w, fat(bow, (t) => 26 + 20 * Math.sin(Math.PI * clamp(t * 0.9 + 0.08))), 44, 58, { ...o, smooth: true }).done();
  ram(along2(PIN, E, 0.42, 186), tail, 74); ram(along2(E, P, 0.1, 46), on([-8, 10]), 48, 0.8); bolt(PIN, 43, 24); bolt(E, 43, 22);
  // the bucket, with what it has just bitten off
  const full = smooth(part(q, 1.25, 1.75)) * (1 - smooth(part(q, 2.2, 2.7))), cup = [[-20, 26], [18, 26], [34, -8], [92, -140], [60, -160], [6, -166], [-46, -140], [-70, -92], [-62, -34]].map(on), heap = [[36, -14], [70, -34], [104, -72], [112, -112], [92, -142], [40, -120], [20, -60]].map(on);
  if (full > 0.01) g.with({ alpha: full }, () => { g.poly(heap.map(([x, z]) => w.p([x, 70, z])), { fill: mix(look.deep, look.brass, 0.3), stroke: look.edge, width: 1 }); range(9, (i) => { const p = on([44 + 52 * hash(i, 81), -36 - 84 * hash(i, 82)]); g.circle(w.p([p[0], 68, p[1]]), 5 + 7 * hash(i, 83), { fill: mix(look.deep, look.brass, 0.42) }); }); });
  push(w, cup, 16, 118, { color: shade(yellow, -0.16), gloss: 0.2, smooth: true, width: 1.2 }).done();
  for (const y of [120, 86, 52, 18]) push(w, [[92, -138], [128, -164], [66, -166]].map(on), y, 14, { color: mix(look.soft, look.navy, 0.2), width: 0.9 }).done();
  g.line([on([-54, -44]), on([-60, -90]), on([-38, -130]), on([6, -152])].map(([x, z]) => w.p([x, 15, z])), { stroke: shade(yellow, -0.42), width: 1.2 }); bolt(P, 15, 18);
}
