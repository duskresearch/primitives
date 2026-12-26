// The Joinery page: one board of cherry, from inside the tree to a finished box.
// u is the place in the story: a whole number at each stop. Every position and angle is worked out from it. 1 unit is 1 mm.
import { add3, space, turned } from "../../engine/solid.mjs";
import { P, add, clamp, hash, lerp, part, phase, rad, smooth, spread } from "../../engine/math.mjs";
import { shade } from "../../engine/color.mjs";
import { MOVES, TREE, box, carve, cast, chalk, chalkArrow, dovetails, log, screw, section, sheen, straws, timbers, tree, warm } from "./parts.mjs";

// ---- The board, and where it is cut. Its own space: x along the grain, y across, z up toward the bark
const W = 150, T = 22, SIDE = 210, FRONT = 320, LONG = 2 * (SIDE + FRONT), RINGS = tree({ ...TREE, at: [0, -18] }), Y0 = -W / 2, cherry = { wood: "cherry", rings: RINGS };
const PART = [[0, SIDE], [SIDE, FRONT], [SIDE + FRONT, SIDE], [2 * SIDE + FRONT, FRONT]], boards = [0, 1, 2, 3]; // left end, front, right end, back: in the order they lie along the board
const WHOLE = [box(0, LONG, Y0, W / 2, 0, T)], TRUNK = carve(log({ length: 1500, rings: RINGS }), box(-1, 1600, Y0 - 0.6, W / 2 + 0.6, -0.6, T + 0.6));
const DT = dovetails({ width: W, thick: [T, T], count: 3, slope: 1 / 5, pin: 12 }), GROOVE = 10, waste = PART.map(([x, L], i) => { const ends = i % 2 ? DT.pins : DT.tails; return [...ends(x, 1), ...ends(x + L, -1)]; });
const TAILED = carve(WHOLE, DT.tails(0, 1)); // for the title: the joint is already in the tree
const PLAIN = PART.map(([x, L]) => [box(x, x + L, Y0, W / 2, 0, T)]), SHAPED = PLAIN.map((b, i) => carve(b, waste[i])), SIDES = SHAPED.map((b, i) => carve(b, box(PART[i][0] + T - GROOVE, PART[i][0] + PART[i][1] - T + GROOVE, Y0 + 14, Y0 + 24, -1, GROOVE)));
const CHIPS = boards.flatMap((i) => waste[i].map((c, k) => { const blocks = carve(PLAIN[i], carve(PLAIN[i], c)), xs = c.faces.flatMap((f) => f.pts.map((p) => p[0])), ys = c.faces.flatMap((f) => f.pts.map((p) => p[1])); return { i, blocks, mid: [(Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2, 0], seed: i * 10 + k }; }));
// the box: x along the front, y toward the back, z up. The bottom is maple, a little too small for its grooves
const GAP = 4, LO = T - GROOVE + GAP, HI = SIDE - LO, BOTTOM = [box(T - GROOVE + 0.5, FRONT - T + GROOVE - 0.5, LO, HI, 14.2, 23.8)], FLAT = tree({ at: [SIDE / 2 + 20, -70], gap: 8, seed: 3 });
// cut open at x = CUT for the view of the groove: the left end and a slice of everything else come away
const CUT = 84, cutAt = (b, i, keep) => (i === 1 ? section(b, "x", PART[1][0] + CUT, { keep: keep ? 1 : -1 }) : i === 3 ? section(b, "x", PART[3][0] + FRONT - CUT, { keep: keep ? -1 : 1 }) : (i === 0) === !keep ? b : null);
const KEPT = SIDES.map((b, i) => cutAt(b, i, true)), OFF = SIDES.map((b, i) => cutAt(b, i, false)), BOTTOM_KEPT = section(BOTTOM, "x", CUT, { keep: 1 }), BOTTOM_OFF = section(BOTTOM, "x", CUT);
// the hinge: two brass leaves, three screws, and a piece cut away from the wood in front of them
const HX = 68, HY = SIDE - T / 2, THREAD = 3.2, SCREWS = [HX - 27, HX, HX + 27], hole = (z0, z1) => box(PART[3][0] + FRONT - HX - 44, PART[3][0] + FRONT - HX + 44, W / 2 - 50, W / 2 + (z0 < 0 ? 1 : 0), z0, z1), OPENED = carve(SIDES[3], hole(-1, T / 2)), PLUG = [hole(0, T / 2)];
const PIN = [SIDE + 5, W + 1], LID = [box(-8, FRONT + 8, -SIDE - 13, -5, 0, 15)], LIDTREE = tree({ at: [-SIDE / 2 + 20, -95], gap: 9, seed: 8, sway: 12 });
const LATER = [...PLAIN, ...CHIPS.map((c) => c.blocks), ...SIDES, ...KEPT, ...OFF, OPENED].filter(Boolean).map((blocks) => ({ ...cherry, blocks })).concat({ blocks: BOTTOM, rings: FLAT }, { blocks: LID, rings: LIDTREE }); // worked out ahead of time

// ---- The path
const keys = (u, k) => { let i = 0; while (i < k.length - 2 && u > k[i + 1][0]) i++; return lerp(k[i][1], k[i + 1][1], smooth(part(u, k[i][0], k[i + 1][0]))); };
const YAW = [[0, 62], [1, 54], [2, 54], [3, 24], [3.4, 18], [4, 40], [5, 40], [6, 36], [7, 66], [8, 20], [9, 40]], PITCH = [[0, 25], [1, 34], [2, 30], [3, 46], [3.5, 34], [4, 24], [5, 20], [6, 30], [7, 17], [8, 27], [9, 27]];
const YAW2 = [[0, 73], [1, 68], [2, 54], [3, 66], [3.4, 60], [4, 46], [5, 42], [6, 58], [7, 64], [8, 20], [9, 58]], PITCH2 = [[0, 37], [1, 44], [2, 30], [3, 50], [3.5, 46], [4, 36], [5, 27], [6, 42], [7, 32], [8, 27], [9, 40]]; // a tall page looks along the board from higher up, so that it is filled from top to bottom
const S = [[0, 0], [0, 0], [0, 0], [-120, 900], [60, 1650], [60, 1850], [0, 2150], [60, 2600], [0, 3000], [0, 3500]];
const where = (u) => { const i = clamp(Math.floor(u), 0, 8), f = u - i; return P(S[i], S[i + 1], (smooth(f) + f) / 2); };
const see = (u, tall = false, g = { look: {} }, shift = [0, 0]) => space(g, { yaw: keys(u, tall ? YAW2 : YAW), pitch: keys(u, tall ? PITCH2 : PITCH), at: add(where(u), shift) });
/** A frame around a point of the scene, as it stands at u: size, and how far the point sits from the middle. */
const on = (u, p, w, h, dx = 0, dy = 0, high) => { const q = see(u, high).p(p); return [q[0] - w / 2 + dx, q[1] - h / 2 + dy, w, h]; }, tall = (u, p, w, h, dx, dy) => on(u, p, w, h, dx, dy, true);
/** A frame for a tall page: these points of the scene, as they stand at u, with room to spare around them. */
const up = (u, pts, pad = 0) => { const q = pts.map(see(u, true).p), lo = (i) => Math.min(...q.map((p) => p[i])) - pad, hi = (i) => Math.max(...q.map((p) => p[i])) + pad; return [lo(0), lo(1), hi(0) - lo(0), hi(1) - lo(1)]; };
const corners = (x0, x1, y0, y1, z0, z1) => [x0, x1].flatMap((x) => [y0, y1].flatMap((y) => [[x, y, z0], [x, y, z1]])), FACE = [0, 45, 90, 135, 180, 225, 270, 315].map((a) => [0, 122 * Math.cos(rad(a)), -18 + 122 * Math.sin(rad(a))]);
/** How damp it is: a full summer at stops 3 and 6. Indoors, wood takes up about four points of moisture from winter to summer. The drawing shows eight times the real growth. */
const damp = (u) => keys(u, [[2.42, 0], [2.95, 1], [3.03, 1], [3.17, 0], [5.45, 0], [5.95, 1], [6.05, 1], [6.34, 0]]), SWELL = MOVES.cherry.t * 4 * 8, grow = (u) => 1 + SWELL * damp(u);
/** How far the board has come out of the trunk, and the far top corner of its end. */
const out = (u) => keys(u, [[0, 235], [0.36, -52], [0.4, -52], [0.5, 0], [1, 330], [1.7, 430], [2, 430], [2.6, 620]]), corner = (u) => [-out(u), (W / 2) * grow(u), T];
/** Small moves of the whole picture, on top of the camera's. */
const hold = (u, env) => {
  const [x0, y0, x1, y1] = env.view, k = phase(u, 1.02, 1.4) * (1 - phase(u, 2.34, 2.9)), [a, b] = env.tall ? [0.1, 0.24] : [0.41, 0.256];
  if (!k) return env.tall ? [0, -0.1 * (y1 - y0) * phase(u, 8.04, 8.23) * (1 - phase(u, 8.4, 8.9))] : [0.11 * (x1 - x0) * phase(u, 7.35, 7.7) * (1 - phase(u, 7.74, 8)), 0]; // around the hinge the box keeps clear of the words: beside them on a wide page, above them on a tall one
  const p = see(u, env.tall).p(corner(u)); return [(lerp(x0, x1, a) - p[0]) * k, (lerp(y0, y1, b) - p[1]) * k]; // on the way into the wood and out again, the corner stays at one spot of the page while everything grows around it
};

export default {
  flow: true, cover: 0, thumb: 5,
  ask: "Wood swells and shrinks with the weather, long after it is cut. A good joint allows for it.",
  opening: { u: 0 },
  frame: [-300, -260, 560, 480], tall: [-240, -260, 440, 520],
  title: { set: { u: 0 }, at: "bl", room: [0.2, 0.08, 1, 0.97], frame: on(0, [-60, 0, 0], 480, 372, 22, 24), tall: up(0, [...FACE, ...corners(-235, -235, -75, 75, 0, T)]), tallRoom: [0.06, 0.18, 0.95, 0.82] },
  stops: [
    { stop: "Wood", say: "A cherry tree adds a ring of wood every year. Cut a board from its trunk, and the rings become the lines along the face.", go: 0, set: { u: 1 }, frame: on(1, [-170, 0, 10], 400, 300, -6, 14), tall: up(1, [...FACE, ...corners(-330, -330, -75, 75, 0, T)]), tallRoom: [0.05, 0.1, 0.97, 0.75], at: "l" },
    { say: "Up close, wood is a bundle of hollow straws that run up the tree. In damp air their walls soak up water, shown in blue. The straws swell fatter, by less than you see here, and hardly any longer.", set: { u: 2 }, frame: on(2, corner(2), 11, 9), tall: tall(2, corner(2), 8, 10), at: "l" },
    { say: "The whole board grows wider, and hardly any longer. From winter to summer this one gains a millimeter and a half. The blue strips show eight times that.", set: { u: 3 }, frame: on(3, [-436, 0, 0], 402, 256, 14, 12), tall: up(3, corners(-620, -330, -81, 81, 0, T)), tallRoom: [0.05, 0.16, 0.98, 0.85], at: "br" },
    { stop: "Joints", say: "Cut the board in four and shape the ends. One piece gets tails shaped like fans. The next gets sockets to fit them.", go: 1, set: { u: 4 }, frame: on(4, [0, 0, 75], 440, 330, 50, -16), tall: up(4, corners(-74, 90, 0, 120, 0, W)), tallRoom: [0, 0.1, 1, 0.72], at: "br" },
    { say: "Each tail is widest at its tip. Pull the front toward you and the tails jam in their sockets, with no nails and no glue.", set: { u: 5 }, frame: on(5, [0, 0, 75], 260, 170, 20, 2), tall: up(5, corners(0, 118, 0, 72, 0, W)), tallRoom: [0, 0.16, 1, 0.8], at: "bl" },
    { say: "The grain runs around all four sides, so in summer they all grow taller together, and no corner is forced apart. The blue again shows eight times the real growth.", set: { u: 6 }, frame: on(6, [FRONT / 2, SIDE / 2, 70], 450, 340), tall: up(6, corners(0, FRONT, 0, SIDE, 0, W + 12)), tallRoom: [0.05, 0.1, 0.95, 0.79], at: "l" },
    { say: "The bottom swells from front to back, while the sides around it only get taller. So it sits loose in a groove. The blue gap is its room to grow.", set: { u: 7 }, frame: on(7, [CUT, SIDE / 2, 60], 330, 190, 20, 10), tall: up(7, corners(CUT, CUT, 0, SIDE, 0, W)), tallRoom: [0.05, 0.3, 0.95, 0.79], at: "bl" },
    { stop: "Fixing", say: "A brass hinge needs screws. Each one cuts a spiral into the wood, and the wood caught between its turns keeps it from pulling out.", go: 2, set: { u: 8 }, frame: on(8, [HX, HY, W - 8], 126, 104, -5), tall: tall(8, [HX, HY, W - 14], 104, 120), at: "l" },
    { say: "Follow the grain around the corner. It is still one board. It will swell every summer and shrink every winter, and the box will hold, because every joint lets the wood move.", set: { u: 9 }, frame: on(9, [FRONT / 2, SIDE / 2, 78], 455, 340), tall: up(9, corners(-8, FRONT + 8, -8, SIDE + 13, 0, W + 16)), tallRoom: [0.05, 0.16, 0.95, 0.83], at: "l" },
  ],
  draw(g, s, env) {
    const u = s.u, w = see(u, env.tall, g, hold(u, env)); if (u > 0.25) warm(LATER, 40);
    (u < 3.2 ? fromTheTree : intoABox)(w, env.look, u); w.done();
  },
};

/** The trunk, the board that comes out of it, its straws, and its summer. */
function fromTheTree(w, look, u) {
  const [x, H] = corner(u), k = grow(u), h = W / 2, z = T + 0.05, board = { ...cherry, blocks: u < 0.38 ? TAILED : WHOLE, at: [x, 0, 0], warp: k > 1 ? ([a, b, c]) => [a, b * k, c] : undefined };
  const open = (part(u, 1.44, 1.97) * (1 - part(u, 2.06, 2.42))) ** 1.6, wet = phase(u, 1.76, 1.98), cell = 0.55 * (1 + 0.08 * wet); // the end of the board comes apart into straws, from the corner outward
  if (open < 1) { if (u >= 2.2) cast(w, look, [board], 0, { soft: 30 }); timbers(w, look, [u < 2.3 && open < 0.5 && { ...cherry, blocks: TRUNK }, { ...board, alpha: clamp((1 - open) * 7) }]); }
  if (k > 1) chalk(w, look, [[[x, -H, z], [x + LONG, -H, z], [x + LONG, -h, z], [x, -h, z]], [[x, h, z], [x + LONG, h, z], [x + LONG, H, z], [x, H, z]], [[x, -H, 0], [x, -h, 0], [x, -h, T], [x, -H, T]], [[x, h, 0], [x, H, 0], [x, H, T], [x, h, T]]], { alpha: clamp(damp(u) * 6) });
  if (open > 0) straws(w, look, { at: [x - 0.05, H - 34.5 * cell, T], cell: 0.55, cols: 34, rows: 34, wet, within: open < 1 ? [H, T, 42 * open] : undefined });
}

/** Where each quarter of the board is: fold 0 is a straight strip, 1 is a box. gap: how far the pieces stand apart. */
function stand(i, { up = 0, fold = 0, gap }) {
  const [x, L] = PART[i], a = [-90, 0, 90, 180][i] * fold, dir = (d) => [Math.cos(rad(d)), Math.sin(rad(d))], k = [[-1, -1], [0, 0], [1, 1], [2, 0]][i], push = lerp(k[0], k[1], fold) * gap;
  const from = i === 0 ? add([0, 0], dir(a), -L) : i === 1 ? [0, 0] : i === 2 ? [FRONT, 0] : add([FRONT, 0], dir(90 * fold), SIDE), turn = [["x", up], ["z", a]];
  // the lower outside corner at the start of this piece, turned, lands on that spot
  const t = rad(up), yz = [Y0 * Math.cos(t) - T * Math.sin(t), Y0 * Math.sin(t) + T * Math.cos(t)], c = dir(a), q = [x * c[0] - yz[0] * c[1], x * c[1] + yz[0] * c[0]];
  return { turn, at: [from[0] - q[0] + push, from[1] - q[1], lerp(T, 0, up / 90) - yz[1]] };
}
/** The four pieces: laid out, stood up, folded into a box and joined. Then cut open, hinged and closed. */
function intoABox(w, look, u) {
  const up = 90 * keys(u, [[3.54, 0], [3.8, 1]]), fold = keys(u, [[3.62, 0], [3.97, 1]]), gap = keys(u, [[3.18, 0], [3.42, 16], [3.62, 16], [3.97, 74], [4.05, 74], [4.72, 0]]);
  const shift = [keys(u, [[3.2, SIDE - 620], [3.95, 0]]), keys(u, [[3.2, Y0], [3.95, 0]]), 0], k = grow(u), warp = k > 1 ? ([x, y, z]) => [x, Y0 + (y - Y0) * k, z] : undefined, place = (i, o) => { const q = stand(i, o); return { ...cherry, warp, turn: q.turn, at: add3(q.at, shift) }; };
  const put = boards.map((i) => place(i, { up, fold, gap })), slide = [-900 * phase(u, 6.34, 6.92) * (1 - phase(u, 7.2, 7.62)), 0, 0], open = slide[0] < 0, plug = part(u, 7.63, 7.86) * (1 - part(u, 8.2, 8.46));
  const list = boards.map((i) => { const blocks = u < 3.41 ? PLAIN[i] : open ? KEPT[i] : i === 3 && plug > 0 ? OPENED : SIDES[i]; return blocks && { ...put[i], blocks }; });
  if (open) for (const i of boards) if (OFF[i]) list.push({ ...put[i], blocks: OFF[i], at: add3(put[i].at, slide), off: true });
  // the offcuts, swept off the bench one after another
  if (u >= 3.41 && u < 3.72) for (const c of CHIPS) {
    const from = 0.1 * (c.mid[0] / LONG) + 0.02 * hash(c.seed, 3), t = part(u, 3.41 + from, 3.6 + from), go = part(t, 0.16, 1); if (t >= 1) continue; // each one hops up out of its slot first
    const q = place(c.i, { gap }), turn = [["z", 110 * spread(c.seed, 4) * go * go]];
    list.push({ ...q, blocks: c.blocks, turn, at: add3(add3(q.at, add3(c.mid, turned(c.mid, turn), -1)), [70 * spread(c.seed, 5) * go, -(480 + 120 * hash(c.seed, 6)) * go * go, 50 * Math.sin(Math.PI * clamp(t / 0.9))]) });
  }
  if (u > 3.78 && u < 8.9) { const at = [gap, 0, 300 * (1 - phase(u, 3.78, 3.98))], bed = { wood: "maple", rings: FLAT }, floor = { ...bed, at, blocks: open ? BOTTOM_KEPT : BOTTOM }; if (at[2] > 0) { floor.over = [list[2], list[3]]; for (const i of [0, 1]) list[i] = { ...list[i], over: [floor] }; } list.push(floor); // it comes down behind the two near sides and in front of the two far ones
    if (open) list.push({ ...bed, at: slide, blocks: BOTTOM_OFF, off: true }); }
  if (plug > 0) list.push({ ...put[3], blocks: PLUG, at: add3(put[3].at, [0, -17 * smooth(plug * 2.6), -76 * part(plug, 0.36, 1) ** 2]) });
  const lift = u > 7.4 ? 230 * (1 - phase(u, 7.4, 7.68)) : null, angle = keys(u, [[8.12, 98], [8.9, 0]]), lid = lift != null && { blocks: LID, wood: "maple", rings: LIDTREE, turn: [["x", -angle]], at: [0, PIN[0], PIN[1] + lift] };
  // the slab's shadow comes and goes with the slab: a shadow whose owner is off the page is only a smudge
  const [x0, , x1] = w.g.env.view, seen = clamp((w.p([CUT + slide[0], 0, 75])[0] - x0) / (0.3 * (x1 - x0))), alone = open && seen < 1;
  cast(w, look, [...list, lid].filter((p) => p && !(alone && p.off)), 0, { soft: 26 }); if (alone && seen) cast(w, look, list.filter((p) => p?.off), 0, { soft: 26, strength: 0.34 * seen });
  timbers(w, look, [lid, ...list, ...rim(w, look, u), ...(lid && angle > 1 ? hinge(look, u, lift, angle) : [])]);
  if (open) { const x = CUT - 0.05, room = (y0, y1) => [[x, y0, 14], [x, y1, 14], [x, y1, 24], [x, y0, 24]]; chalk(w, look, [room(T - GROOVE, LO), room(HI, SIDE - T + GROOVE)], { alpha: part(-slide[0], 640, 860) }); }
  const pull = phase(u, 4.78, 4.98), [ax, az, al] = w.g.env.tall ? [40, 24, 66] : [104, 30, 100]; if (pull > 0 && u < 5.24 && !w.g.env.thumb) chalkArrow(w, look, [ax, -3, az], [ax, -3 - al * pull, az], { thick: 7, alpha: clamp(pull * 3) * (1 - part(u, 5.08, 5.22)) });
}
/** The blue around the rim: how much taller the four sides have grown. */
function rim(w, look, u) {
  const z = W * grow(u), wall = (x0, y0, x1, y1) => ({ blocks: [box(Math.min(x0, x1 - 0.05), Math.max(x0 + 0.05, x1), Math.min(y0, y1 - 0.05), Math.max(y0 + 0.05, y1), W, z)], draw: (v, l) => v.g.poly([[x0, y0, W], [x1, y1, W], [x1, y1, z], [x0, y0, z]].map(v.p), { fill: l.chalk, alpha: clamp(damp(u) * 6), stroke: l.edge, width: 0.9 }) });
  return u < 5 || z - W < 0.02 ? [] : [wall(T, SIDE - T, FRONT - T, SIDE - T), wall(FRONT - T, T, FRONT - T, SIDE - T), wall(0, 0, 0, SIDE), wall(0, 0, FRONT, 0)];
}
/** How high each screw is above its seat: it comes down from off the page, touches the wood and turns itself in. */
const DRIVE = [[[7.62, 150], [7.75, 36], [7.87, 0]], [[7.67, 150], [7.8, 36], [7.92, 0]], [[7.72, 150], [7.85, 36], [7.96, 17.6], [8.04, 17.6], [8.2, 0]]];
/** The hinge and its screws, as pieces that timbers() sorts with the wood. */
function hinge(look, u, lift, angle) {
  const brass = { color: look.brass, gloss: 0.45 }, turn = [["x", -angle]], at = [0, PIN[0], PIN[1] + lift], on = (p) => add3(turned(p, turn), at), x0 = HX - 41, x1 = HX + 41;
  const drive = (v, i, above) => { const up = keys(u, DRIVE[i]); screw(v, look, { at: [SCREWS[i], HY, W + 1.2 + up], len: 38, r: 2.7, pitch: THREAD, head: 5.4, spin: (-360 * Math.min(up, 36)) / THREAD + 25 * i, above: above ? -0.02 - up : undefined }); };
  return [
    { blocks: [box(x0, x1, -24, -4, -1, 0)], turn, at, draw: (v) => { v.box({ at: on([HX, -14, -1]), size: [82, 20, 1], turn, ...brass }).done(); sheen(v, look.brass, [[x0, -24, -1], [x1, -24, -1], [x1, -4, -1], [x0, -4, -1]].map(on), turned([0, 0, -1], turn), 0.27); SCREWS.forEach((x, i) => screw(v, look, { at: on([x, -14, -1.2]), turn: [["x", 180 - angle]], len: 12, r: 2.7, head: 5.4, spin: 40 * i, above: -0.02 })); } },
    { blocks: [box(x0, x1, -3.4, 3.4, -3.4, 3.4)], at, draw: (v) => { for (let k = 0; k < 5; k++) v.cylinder({ at: add3(at, [x0 + k * 16.4, 0, 0]), r: 3.4, h: 16.4, axis: "x", ...brass, color: shade(look.brass, k % 2 ? -0.1 : 0.04) }); } },
    { blocks: [box(x0, x1, SIDE - 19, SIDE - 0.5, W, W + 1)], at: [0, 0, lift], draw: (v) => { v.box({ at: [HX, SIDE - 9.5, W + lift], size: [82, 19, 1], ...brass }).done(); sheen(v, look.brass, [[x0, SIDE - 19, W + 1 + lift], [x1, SIDE - 19, W + 1 + lift], [x1, SIDE, W + 1 + lift], [x0, SIDE, W + 1 + lift]], [0, 0, 1], 0.36); SCREWS.forEach((x, i) => keys(u, DRIVE[i]) > 0.8 && v.cylinder({ at: [x, HY, W + 1.02 + lift], r: 5, h: 0.05, color: look.edge })); } },
    ...SCREWS.map((x, i) => u > DRIVE[i][0][0] && { blocks: [box(x - 5.5, x + 5.5, HY - 5.5, HY + 5.5, W + 1.05, W + 1.3 + keys(u, DRIVE[i]))], draw: (v) => drive(v, i, true) }),
    u > 7.62 && u < 8.46 && { blocks: [box(x0 + 1, x1 - 1, SIDE - T, HY, W - 44, W)], draw: (v) => SCREWS.forEach((x, i) => u > DRIVE[i][0][0] && drive(v, i)) },
  ];
}
