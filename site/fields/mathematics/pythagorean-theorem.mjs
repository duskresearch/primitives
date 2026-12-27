// One square tray, side A + B, and four copies of a triangle with legs A and B. Everything is placed from A alone.
// The first triangle has its square corner at (S, 0). The square on its long side is the gap the four copies leave in the tray.
import { space } from "../../engine/solid.mjs";
import { along, clamp, lerp, part, range, smooth, upto } from "../../engine/math.mjs";
import { shade } from "../../engine/color.mjs";
import { R, SUN, blockShadow, inset, point, trail3 } from "./parts.mjs";

const U = 30, S = 7 * U, FLOOR = 6, H = 13, TOP = FLOOR + H, RIM = 11, NEXT = S + 62;
const view = (s, env, g) => space(g ?? { look: { ink: "#000", edge: "#000" } }, env?.tall ? { yaw: s.ty, pitch: s.tp } : { yaw: s.yaw, pitch: s.pitch });
/** Where the second tray stands. It slides in from outside the page as come goes from 0 to 1. */
const other = (env, come = 1) => { const d = NEXT * (1 + 1.4 * (1 - smooth(part(come, 0, 0.62)))); return env?.tall ? [0, d] : [-d, 0]; };
const box = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
/** What the three gaps cover, in words. a is one short side, in steps. */
const told = (side) => { const to = (v, k) => Math.round(v * k) / k, a = to(side, 10), b = to(7 - a, 10), p = to(a * a, 100), q = to(b * b, 100); return `Short sides of ${a} and ${b} steps, long side ${to(Math.hypot(a, b), 10)}. The small gaps cover ${p} and ${q} tiles, the big one ${to(p + q, 100)}.`; };
/** The four triangles, slid by 0 to 3: one goes straight across the gap, then two along the walls. */
const four = (A, slide) => {
  const B = S - A, u = [0, 1, 2].map((i) => smooth(slide - i)), at = (pts, x, y) => pts.map((p) => [p[0] + x, p[1] + y]);
  return [[[S, 0], [S, A], [A, 0]], at([[0, 0], [A, 0], [0, B]], 0, A * u[1]), at([[S, S], [B, S], [S, A]], -B * u[2], 0), at([[0, S], [0, B], [B, S]], A * u[0], -B * u[0])];
};

export default {
  ask: "Walk 3 steps, turn a square corner and walk 4 more. Why is home exactly 5 steps straight back?",
  opening: { yaw: -24, pitch: 50, ty: -24, tp: 58, A: 3 * U, walk: 0, small: 0, fly: 0, boards: 0, copies: 0, slide: 0, drop: 0, two: 0, both: 0 },
  frame: [-60, -200, 420, 330], tall: [-40, -240, 330, 420],
  title: { set: { walk: 1, small: 1, boards: 1, fly: 0 }, frame: [33, -114, 277, 264], tall: [28, -124, 284, 340], tallRoom: [0.03, 0.12, 0.97, 0.8], room: [0.42, 0.09, 0.975, 0.9] },
  beats: [
    { say: "Walk three steps, turn a square corner and walk four more.", at: "l", set: { walk: 7 / 12, pitch: 60 }, frame: [74, -34, 160, 118], tall: [74, -80, 160, 210], tallRoom: [0.03, 0.12, 0.97, 0.8] },
    { say: "The straight way home is five steps, with nothing left over.", at: "bl", set: { walk: 1, pitch: 62, yaw: -36 }, frame: [64, 14, 172, 92], tall: [74, -80, 160, 210], tallRoom: [0.03, 0.12, 0.97, 0.8], room: [0.12, 0.05, 0.93, 0.8] },
    { say: "Build a square on each short side, with one tile for every step along its edge. They take 9 tiles and 16.", at: "l", set: { walk: 1, small: 1 }, frame: [30, -20, 284, 176], tall: [28, -80, 284, 330], tallRoom: [0.03, 0.12, 0.97, 0.8] },
    { say: "The same 25 tiles fill the square on the long side exactly.", size: "l", at: "r", set: { walk: 1, small: 1, boards: 1, fly: 1 }, frame: [28, -120, 287, 276], tall: [28, -124, 284, 340], tallRoom: [0.03, 0.12, 0.97, 0.8], room: [0, 0.1, 0.65, 0.97] },
    { say: "One neat triangle could be luck. Lift the tiles out, and set three more copies of the triangle around the gap in a square tray.", at: "l", set: { copies: 1, boards: 1 }, frame: [-20, -176, 316, 262], tall: [-24, -200, 330, 330], tallRoom: [0.03, 0.12, 0.97, 0.8] },
    { say: "Slide one triangle straight across. It fits exactly, because the gap is as wide as the triangle's long side.", at: "r", set: { copies: 1, boards: 1, slide: 0.52, pitch: 64 }, frame: [66, -152, 235, 195], tall: [36, -190, 200, 270], tallRoom: [0.03, 0.12, 0.97, 0.8], room: [0, 0, 0.64, 1] },
    { say: "Slide two more along the walls. Now there are two smaller gaps, and the 9 tiles and the 16 tiles drop straight in.", at: "l", set: { copies: 1, boards: 1, slide: 3, drop: 1 }, frame: [-20, -176, 316, 262], tall: [-24, -200, 330, 330], tallRoom: [0.03, 0.12, 0.97, 0.8] },
    { say: "The same tray and the same four triangles leave the same floor both ways. So 9 tiles and 16 make exactly 25, and a square of 25 is five steps along each side.", at: "bl", set: { copies: 1, boards: 1, slide: 3, drop: 1, two: 1, both: 1, yaw: -8, pitch: 58, ty: -5, tp: 50 }, frame: [-288, -226, 546, 256], tall: [-17, -396, 280, 416], tallRoom: [0.03, 0.12, 0.97, 0.8], room: [0.02, 0.12, 0.98, 0.775] },
  ],
  play: { say: "Drag the ball. The big gap always shows as much floor as the two small ones together. That is the Pythagorean theorem. Find the triangle that makes the two small gaps equal.", at: "bl", set: { copies: 1, boards: 1, slide: 3, drop: 0, two: 1, both: 0, A: 2.4 * U, yaw: -8, pitch: 58, ty: -5, tp: 50 }, frame: [-288, -226, 546, 256], tall: [-17, -396, 280, 416], tallRoom: [0.03, 0.12, 0.97, 0.8], room: [0.02, 0.12, 0.98, 0.775] },
  handles: [{ key: "A", min: 0.7 * U, max: 6.3 * U, label: "Where the two sides meet along the wall of the tray", value: (s) => told(s.A / U), from: 9, at: (s, env) => { const [x, y] = other(env); return view(s, env).p([x + s.A, y, TOP + R]); } }],
  draw(g, s, env) {
    const { look } = env, w = view(s, env, g), A = s.A, B = S - A, C = Math.hypot(A, B), e1 = [B / C, A / C], e2 = [-A / C, B / C], cell = (i, j) => [A + e1[0] * i * U + e2[0] * j * U, e1[1] * i * U + e2[1] * j * U];
    const boards = s.boards * (1 - smooth(part(s.copies, 0, 0.4))), rise = Math.max(boards, smooth(s.small)) * (1 - smooth(part(s.copies, 0, 0.4)));
    // the square on the long side, a board with room for 25 tiles, and two boards for the short sides
    const inlay = s.boards * (1 - part(s.slide, 0, 0.25)); if (inlay > 0.01) board(w, look, [[A, 0], [S, A], [B, S], [0, B]], look.indigo, inlay, 5, true);
    if (rise > 0.01) { board(w, look, box(S, 0, S + A, A), look.plaster, rise, 3, true); board(w, look, box(A, -B, S, 0), look.plaster, rise, 4, true); }
    if (s.two > 0.01) tray(w, look, other(env, s.two), A, 0, clamp(s.two * 8));
    if (s.copies > 0.01) tray(w, look, [0, 0], A, s.slide, 1, s.copies);
    else block(w, look, four(A, 0)[0], 0, TOP, look.plaster, 1, 2, (q) => { for (const [n, a, b, m] of [[3, [S, 0], [S, A], [-1, 0]], [4, [A, 0], [S, 0], [0, 1]], [5, [A, 0], [S, A], [A / C, -B / C]]]) { const at = (t, d) => [lerp(a[0], b[0], t) + m[0] * d, -lerp(a[1], b[1], t) - m[1] * d]; q.line(range(n - 1, (i) => [at((i + 1) / n, 2), at((i + 1) / n, 7)]), { stroke: look.edge, width: 1.1 }); q.type(String(n), at(n === 5 ? 0.62 : n === 4 ? 0.62 : 0.5, 15), 17, { fill: look.edge }); } });
    // tiles: 9 and 16 on the short sides, 25 on the long one, then back in the two gaps
    const lifted = smooth(part(s.copies, 0, 0.35)), back = s.drop > 0;
    for (let i = 0; i < 25; i++) {
      const nine = i < 9, k = nine ? i : i - 9, n = nine ? 3 : 4, cx = (k % n) + 0.5, cy = Math.floor(k / n) + 0.5, u = smooth(part(s.fly, i * 0.022, i * 0.022 + 0.45)), slot = nine ? [1 + (k % 3), 1 + Math.floor(k / 3)] : RING[k];
      const home = nine ? [S + cx * U, cy * U] : [A + cx * U, -cy * U], big = cell(slot[0] + 0.5, slot[1] + 0.5), gap = nine ? [cx * U, cy * U] : [A + cx * U, A + cy * U];
      if (s.both > 0) { const d = smooth(part(s.both, 0.4 + i * 0.012, 0.7 + i * 0.012)), o = other(env, s.two); if (d > 0.01) tile(w, look, [o[0] + big[0], o[1] + big[1]], Math.atan2(A, B), FLOOR + 110 * (1 - d), nine, d, d > 0.98 ? 2 : 5); }
      if (back) { const d = smooth(part(s.drop, 0.35 + i * 0.012, 0.65 + i * 0.012)); if (d > 0.01) tile(w, look, gap, 0, FLOOR + 110 * (1 - d), nine, d, d > 0.98 ? 2 : 5); continue; }
      const up = smooth(part(s.small, i * 0.02, i * 0.02 + 0.45)), a = up * (1 - lifted); if (a < 0.01) continue;
      tile(w, look, [lerp(home[0], big[0], u), lerp(home[1], big[1], u)], Math.atan2(A, B) * u, FLOOR + 60 * (1 - up) + 120 * Math.sin(Math.PI * u) + 90 * lifted, nine, a, u > 0.01 && u < 0.99 ? 5 : u < 0.5 ? 2.2 : 1.9);
    }
    w.done();
    // the walk: three sides of the first triangle, and the ball that made them
    const path = [[S, A], [S, 0], [A, 0], [S, A]], gone = 1 - smooth(part(s.copies, 0, 0.3)), z = TOP + 2;
    if (gone > 0.01 && s.walk > 0) { const u = clamp(s.walk); trail3(w, look, upto(path, u).map((p) => [...p, z]), { step: 99, alpha: gone }); point(w, look, [...along(path, u).p, z + R - 2], { alpha: gone, layer: 2, floor: TOP }); w.done(); }
    else if (gone > 0.01) point(w, look, [...path[0], z + R - 2], { alpha: gone, floor: TOP }).done();
    if (s.two > 0.01) { const [x, y] = other(env, s.two); point(w, look, [x + A, y, TOP + R], { alpha: clamp(s.two * 8), floor: TOP }).done(); }
  },
  notes: {
    answer: "Four copies of any triangle with a square corner fit in a square tray two ways. One way leaves a gap that is the square on the long side. The other leaves the squares on the two short sides. The triangles cover the same amount both times, so the gaps match. With sides of 3 and 4, 9 and 16 make 25.",
    meet: [
      ["Square corners", "Builders mark 3 feet along one wall and 4 along the next. If the straight line between the marks is 5 feet, the corner is square."],
      ["Television screens", "A screen is sold by its length from corner to corner. One sold as 55 inches is about 48 inches wide and 27 inches tall."],
      ["Baseball", "In the major leagues the bases are the corners of a square, 90 feet on a side. A throw from home base to second base covers a little over 127 feet."],
      ["A clay tablet", "Plimpton 322, written in what is now Iraq around 1800 BC, lists numbers that fit together like 3, 4 and 5, more than a thousand years before Pythagoras."],
    ],
    number: ["3, 4, 5", "The smallest whole steps that make a square corner. 5, 12, 13 and 8, 15, 17 work too."],
    wrong: ["It works for every triangle.", "Only for those with a square corner. Open that corner wider and the third side grows too long. Close it and the third side comes up short."],
    about: { name: "Pythagorean theorem", wiki: "https://en.wikipedia.org/wiki/Pythagorean_theorem" }, see: ["mathematics/tessellation", "mathematics/pi", "mathematics/regular-polygon"],
  },
};
/** The 16 places around the edge of a five by five board. */
const RING = [...range(5, (i) => [i, 0]), ...range(4, (i) => [4, i + 1]), ...range(4, (i) => [3 - i, 4]), ...range(3, (i) => [0, 3 - i])];
/** A solid with a pale line around its top. marks draws on the top, with y toward the back as minus. */
function block(w, look, shape, z, h, color, a, layer, marks, at = [0, 0]) {
  const o = [at[0], at[1], z + h], mid = [0, 1].map((k) => shape.reduce((q, p) => q + p[k], 0) / shape.length + at[k]), d = w.depth([...mid, z + h / 2]), g = w.g;
  w.extrude({ shape, at: [at[0], at[1], z], h, color, alpha: a, gloss: 0.06, width: 1.1, layer, depth: d });
  w.decal(o, [1, 0, 0], [0, -1, 0], () => g.with({ alpha: a }, () => { const b = inset(shape, 2.2).map(([x, y]) => [x, -y]); g.line([...b, b[0]], { stroke: shade(color, color === look.plaster ? -0.12 : 0.5), width: 0.9, alpha: 0.7 }); marks?.(g); }), { nudge: d - w.depth(o) - 0.3, layer });
}
function board(w, look, shape, color, a, n, grid) {
  blockShadow(w, look, shape, FLOOR, { strength: 0.3 * a });
  block(w, look, shape, 0, FLOOR, color, a, 1, (g) => { if (!grid) return; const P = shape.map(([x, y]) => [x, -y]), on = (p, q, t) => [lerp(p[0], q[0], t), lerp(p[1], q[1], t)]; g.line(range(n - 1, (i) => (i + 1) / n).flatMap((t) => [[on(P[0], P[1], t), on(P[3], P[2], t)], [on(P[0], P[3], t), on(P[1], P[2], t)]]), { stroke: shade(color, color === look.plaster ? -0.3 : 0.4), width: 0.9, alpha: 0.75 }); });
}
/** One square tile, lying on a board or on its way to another. */
function tile(w, look, [x, y], turn, z, nine, come, layer) {
  const a = clamp(come * 3);
  const c = Math.cos(turn), n = Math.sin(turn), q = U / 2 - 1, shape = [[-q, -q], [q, -q], [q, q], [-q, q]].map(([p, m]) => [p * c - m * n, p * n + m * c]), color = nine ? look.rose : look.brass;
  blockShadow(w, look, shape, 8, { at: [x, y, z], floor: FLOOR, strength: 0.26 * a, layer: 1.5 });
  block(w, look, shape, z, 8, color, a, layer, null, [x, y]);
}
/** The tray with its four triangles. come: 0 to 1 brings in the three copies, the floor and the walls. */
function tray(w, look, at, A, slide, a, come = 1) {
  const g = w.g, floor = a * smooth(part(come, 0.1, 0.4)), wall = a * smooth(part(come, 0.7, 1)), T = four(A, slide), far = [[0, 0], [-1, -1], [1, 1], [-1, 1]], K = [0, 1, 2, 3].map((i) => (i ? smooth(part(come, 0.2 + i * 0.12, 0.5 + i * 0.12)) : 1));
  const sit = (pts, i) => pts.map((p) => [p[0] + far[i][0] * 80 * (1 - K[i]), p[1] + far[i][1] * 80 * (1 - K[i])]);
  if (floor > 0.01) { blockShadow(w, look, box(-RIM, -RIM, S + RIM, S + RIM), lerp(FLOOR, TOP, wall), { at: [...at, 0], strength: 0.3 * floor }); block(w, look, box(0, 0, S, S), 0, FLOOR, look.indigo, floor, 1, null, at); }
  const cast = [...T.flatMap((q, i) => (K[i] > 0.5 ? range(5, (j) => sit(q, i).map(([x, y]) => [x + (SUN * H * j) / 4, -y])) : [])), box(0, 0, SUN * H * wall, S).map(([x, y]) => [x, -y])];
  w.decal([...at, FLOOR], [1, 0, 0], [0, -1, 0], () => g.with({ clip: box(0, -S, S, 0) }, () => g.poly(cast, { fill: look.edge, alpha: 0.32 * floor })), { layer: 1.4 });
  T.forEach((q, i) => K[i] * a > 0.01 && block(w, look, sit(q, i), i || come > 0.4 ? FLOOR : 0, i || come > 0.4 ? H : TOP, look.plaster, i ? clamp(K[i] * 2.5) * a : a, [2.1, 1.9, 1.85, 2.05][i], null, at));
  if (wall > 0.01) for (const [q, n] of [[[[-RIM, -RIM], [S + RIM, -RIM], [S, 0], [0, 0]], [0, -1, 0]], [[[S + RIM, -RIM], [S + RIM, S + RIM], [S, S], [S, 0]], [1, 0, 0]], [[[S + RIM, S + RIM], [-RIM, S + RIM], [0, S], [S, S]], [0, 1, 0]], [[[-RIM, S + RIM], [-RIM, -RIM], [0, 0], [0, S]], [-1, 0, 0]]]) block(w, look, q, 0, TOP, look.box, wall, w.faces(n) ? 2.8 : 1.2, null, at);
}
