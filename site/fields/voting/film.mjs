// The Voting page: nine ballots, one of them yellow. The same nine are counted three ways, climb a staircase with no top, stand on a map and share out ten chairs.
// Everything stands in one space. The camera moves by moving the point it looks at, and u is the place in the story: a whole number at each stop.
import { space, add3 } from "../../engine/solid.mjs";
import { TAU, clamp, cubic, hash, lerp, part, phase, polar, rad, range, smooth } from "../../engine/math.mjs";
import { BOX, COUNTER, H, NINE, TENT, W, ballot, box, candidate, cellAt, chair, counter, drum, firsts, land, loop, loose, marksOf, points, seated, step, tent } from "./parts.mjs";

const ALL = ["sun", "fish", "tulip"], PRINT = ["fish", "tulip", "sun"], YOURS = 8, MARKS = NINE.map((b) => marksOf(b, PRINT));
// ---- The table: a candidate at the head of each column, and under it the ballots that count for it
const HEAD = -640, COL = { sun: -138, fish: 0, tulip: 138 }, place = (name, i) => [COL[name], HEAD - 128 - i * 136, 0.4];
const SLOT = NINE.map((b, i) => { const mates = NINE.map((x, j) => j).filter((j) => NINE[j][0] === b[0]); return b[0] === "tulip" ? YOURS - i : mates.indexOf(i); }), HOME = NINE.map((b, i) => place(b[0], SLOT[i]));
const LATER = { 8: place("fish", 3), 7: place("fish", 4) };
const ORDER = [0, 4, 8, 1, 5, 7, 2, 6, 3], leave = (i) => 0.3 + 0.035 * ORDER.indexOf(i), AIR = 0.32, land1 = (i) => leave(i) + AIR;
// points: a ballot pushes two counters out beside its first choice and one beside its second, and each flies to that candidate
const POINTS = points(NINE, ALL), COINS = ALL.flatMap((c) => NINE.flatMap((b, i) => range(2 - b.indexOf(c), (k) => ({ c, i, k, row: PRINT.indexOf(c) })).reverse()).map((q, j) => ({ ...q, j, at: 2.4 + 0.34 * (j / POINTS[c]) + 0.02 * COL[c] / 138 })));
// ---- The stairs: six ballots put Tulip above Fish, five put Sun above Tulip, five put Fish above Sun
const STAIRS = [0, -2080, 0], CLIMB = ["fish", "tulip", "sun"], AGREE = CLIMB.map((a, k) => { const b = CLIMB[(k + 1) % 3]; return NINE.map((_, i) => i).filter((i) => NINE[i].indexOf(b) < NINE[i].indexOf(a)); });
const FLIGHT = AGREE.map((l, k) => (k === 0 ? [0, 1, 7, 8, 2, 3] : k === 2 ? [4, 8, 5, 6, 7] : l)), MINE = 3;
const stairs = (s) => loop({ at: STAIRS, yaw: s.yaw, pitch: s.pitch, corners: s.tall ? [[-20, -250], [-185, 210], [185, 80]] : [[-50, -240], [-230, 190], [280, 50]], rise: 17, flights: FLIGHT.map((l) => l.length) });
// ---- The map: who lives where, and two ways to cut it into three
const LIVES = [0, 1, 2, 4, 8, 3, 5, 6, 7], MAP = { at: [0, -2950, 0], cols: 3, rows: 3, spin: 0, size: 1 }, DEEP = { ...MAP, at: [0, -3150, 0], cell: [126, 256], spin: -15, size: 0.9 }, side = (i) => (NINE[i].indexOf("sun") < NINE[i].indexOf("fish") ? "sun" : "fish");
const ROWS = (i) => Math.floor(i / 3), BENT = (i) => [0, 0, 1, 0, 1, 1, 2, 2, 2][i], wins = (cut) => (d) => { const n = range(9, (i) => i).filter((i) => cut(i) === d && side(LIVES[i]) === "sun").length; return n > 1 ? "sun" : "fish"; };
// ---- The chairs, filled from left to right: two rows in a half circle, or four short rows on a phone. sit: whose ballot is there, null for the tenth seat
const HALL = [0, -4400, 0], FAR = -620, WIDE = [...range(6, (i) => [440, 165 - i * 30]), ...range(4, (i) => [250, 157.5 - i * 45])].sort((a, b) => b[1] - a[1]).map(([r, a], j) => ({ at: add3(HALL, [...polar(r, rad(a)), 0]), turn: a - 90, sit: [4, 5, 6, 8, 7, null, 0, 1, 2, 3][j] }));
const HIGH = [[-76, 0, 8], [76, 0, 0], [-150, 1, 4], [0, 1, null], [150, 1, 1], [-76, 2, 7], [76, 2, 2], [-150, 3, 5], [0, 3, 6], [150, 3, 3]].map(([x, row, sit]) => ({ at: add3(HALL, [x, FAR + 10 + 218 * row - 0.0011 * x * x, 0]), turn: -0.08 * x, sit })), mySeat = (chairs) => chairs.find((c) => c.sit === YOURS);

const look = (x, y, z, yaw, pitch, yaw2 = yaw, pitch2 = pitch, y2 = y) => ({ fx: x, fy: y, fz: z, yaw, pitch, yaw2, pitch2, fy2: y2 }), // the last three are for phones, where the scenes are deeper and stand farther apart
  frame = (w, h, dx = 0, dy = 0) => [dx - w / 2, dy - h / 2, w, h];
const P3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t)), hop = (a, b, t, high) => add3(P3(a, b, smooth(t)), [0, 0, high * 4 * t * (1 - t)]);

export default {
  flow: true, cover: 0, thumb: 0,
  ask: "The same ballots can elect different winners. It depends on how you count them.",
  opening: { u: 0, ...look(0, 0, 206, -24, 24) },
  title: { room: [0.38, 0.05, 1, 1], tallRoom: [0, 0.08, 1, 0.66], frame: frame(236, 262, 6, 34), tall: frame(190, 250, 0, 30) },
  frame: frame(236, 262), tall: frame(190, 250),
  stops: [
    { stop: "Counting", say: "Nine people put three names in order. Count only their first choices and Sun wins with four. But five of the nine wanted someone else.", go: 0, set: { u: 1, ...look(0, -900, 0, -12, 46, -6, 46) }, frame: frame(520, 580, -10, -42), tall: frame(470, 600, -7, -36), tallRoom: [0, 0.075, 1, 0.69], at: "l" },
    { say: "Now drop whoever came last. The yellow ballot and one other move to their second choice, and Fish wins, five to four.", set: { u: 2, ...look(10, -940, 0, 13, 40, 6, 46) }, frame: frame(520, 610, -26, -16), tall: frame(462, 650, -9, -6), tallRoom: [0, 0.075, 1, 0.85], at: "r" },
    { say: "Or give two points for a first choice and one for a second. Tulip came last a moment ago. Now Tulip wins, with ten.", set: { u: 3, ...look(0, HEAD, 88, 7, 13, 6, 42) }, frame: frame(470, 270, 16, 4), tall: frame(436, 620, 19, 191), tallRoom: [0, 0.18, 1, 0.97], at: "tl" },
    { stop: "Paradoxes", say: "Each step is one ballot's choice between two names. Six put Tulip above Fish, five put Sun above Tulip, and five put Fish above Sun. The stairs only go up, and they end where they began.", go: 1, set: { u: 4, ...look(...STAIRS, 0, 42) }, frame: frame(700, 590, 0, -36), tall: frame(518, 640, 0, -24), tallRoom: [0, 0.075, 1, 0.71], at: "r" },
    { say: "The yellow ballot has a plain order: Tulip, then Fish, then Sun. Every other ballot has one too. The circle appears only when you add them all up.", set: { u: 5, ...look(...STAIRS, -16, 46) }, frame: frame(330, 330, -120, 66), tall: frame(300, 400, -100, 70), tallRoom: [0, 0.075, 1, 0.82], at: "l" },
    { stop: "Drawing lines", say: "Fold each ballot and stand it where its voter lives. Five of the nine put Fish above Sun. Cut the map into three districts this way, and Fish wins two.", go: 2, set: { u: 6, ...look(...MAP.at, 26, 46, -9, 42, -3150) }, frame: frame(590, 460, 0, -14), tall: frame(526, 640, 0, -6), tallRoom: [0, 0.075, 1, 0.69], at: "r" },
    { say: "Bend one line and Sun wins two of the three, with four votes out of nine. The yellow voter never moved. The line did.", set: { u: 7, ...look(-50, -2920, 30, -20, 33, -3, 40, -3120) }, frame: frame(560, 390, 37, 24), tall: frame(460, 640, 48, 38), tallRoom: [0, 0.075, 1, 0.86], at: "l" },
    { say: "Share ten seats by votes, and nine fill at once. The tenth needs a rule for the leftovers. The most common rules give it to Sun.", set: { u: 8, ...look(0, -4180, 60, 0, 38, 0, 38, -4180 + FAR) }, frame: frame(1060, 480, 0, -42), tall: frame(464, 640, 0, -86), tallRoom: [0, 0.175, 1, 0.98], at: "tl" },
    { say: "No ballot changed on this page. The winner did, because someone chose how to count and where to draw the lines.", set: { u: 9, ...look(0, mySeat(WIDE).at[1], 60, 0, 52, 0, 52, mySeat(WIDE).at[1] + FAR) }, frame: frame(530, 365, 0, -5), tall: frame(312, 400, 0, 94), tallRoom: [0, 0.075, 1, 0.87], at: "bc" },
  ],
  draw(g, given, { look: K, tall, view: v }) {
    const s = tall ? { ...given, tall, yaw: given.yaw2, pitch: given.pitch2, fy: given.fy2 } : given, u = s.u, a = { yaw: s.yaw, pitch: s.pitch }, q = space(g, a).p([s.fx, s.fy, s.fz]), open = () => space(g, { ...a, at: [-q[0], -q[1]] });
    // a scene is drawn for as long as any of it is on the page, so none of them starts or stops in plain sight
    const w0 = open(), seen = (at, r) => { const [x, y] = w0.p(at); return x + r > v[0] && x - r < v[2] && y + r > v[1] && y - r < v[3]; }, M = tall ? DEEP : MAP;
    if (u < 4) { const w = open(), box = u < 1.2 && seen([0, 0, 90], 300); if (box) urn(w, K, u, s.pitch); if (box || seen([0, HEAD - 250, 40], 560)) table(w, K, u, s); w.done(); }
    if (u > 3 && u < 6 && seen(STAIRS, 460)) { const w = open(); climb(w, K, u, s); w.done(); }
    if (u > 3.02 && u < 3.72) { const w = open(); leap(w, K, u, s); w.done(); }
    if (u > 5 && u < 8.7 && (u < 5.8 || seen(M.at, 480))) { const w = open(); map(w, K, u, s); w.done(); }
    if (u > 6.6 && ((u > 7.03 && u < 7.9) || seen(HALL, 900))) { const w = open(); hall(w, K, u, tall ? HIGH : WIDE, M); w.done(); }
  },
};

/** The box. While we still see the top of its lid, the lid covers everything in the box, so it is painted last. Once it tips past our line of sight it goes behind. */
const urn = (w, K, u, pitch) => { const lid = 108 * phase(u, 0.2, 0.31), over = lid < pitch; box(over ? { ...w, extrude: (o) => w.extrude({ ...o, layer: 2.5 }), decal: (a, b, c, d, o) => w.decal(a, b, c, d, { ...o, layer: 2.6 }) } : w, K, { lid }); w.shadow([14, -10, 0], 190, 190, 0.5); };
/** Where ballot i is while the box is emptied: in the slot, on the heap, in the air, on the table. */
function early(i, u) {
  const h = loose(i), z0 = h.turn[0][1], t = part(u, leave(i), land1(i));
  if (i === YOURS && u < 0.2) { const d = part(u, 0.02, 0.2) ** 1.6, z = lerp(BOX.top + 52, h.at[2] + 60, d); return { at: [0, 0, z], turn: [["x", 90], ["y", 0]], anchor: "mid", cut: BOX.top, bend: (v) => -0.86 * clamp((0.62 - v) / 0.62) ** 1.3 * (1 - d), n: 40, shade: 0, nudge: h.nudge }; }
  if (i === YOURS && u < 0.26) { const d = smooth(part(u, 0.2, 0.26)); return { at: P3([0, 0, h.at[2] + 60], h.at, d), turn: [["x", 90 * (1 - d)], ["z", z0 * d]], bend: (v) => h.bend(v) * d, shade: 0, nudge: h.nudge }; }
  if (t <= 0) return h;
  const e = smooth(t), P = cubic(h.at, [h.at[0], -40, 430], [lerp(0, HOME[i][0], 0.9), lerp(0, HOME[i][1], 0.72), 250], HOME[i], 40), k = e * 40, j = Math.min(39, Math.floor(k)), arc = Math.sin(Math.PI * e), way = hash(i, 6) > 0.5 ? 1 : -1;
  return { at: P3(P[j], P[j + 1], k - j), turn: [["y", (14 + 22 * hash(i, 5)) * arc * way], ["x", 62 * arc], ["z", z0 * (1 - e) - 16 * way * Math.sin(TAU * e)]], bend: (v) => h.bend(v) * (1 - e) + (0.16 * e + 0.8 * arc) * (v - 0.5), cut: BOX.top, nudge: h.nudge * (1 - phase(t, 0.1, 0.5)), layer: P[j][1] < -100 ? 3 : 0, shade: t > 0.3 ? 1 : 0 };
}
function table(w, K, u, s) {
  const back = phase(u, 2.04, 2.22), gone = phase(u, 1.16, 1.34) * (1 - back), sit = firsts(NINE, ALL), move = (i) => part(u, 1.36 + (i === 7 ? 0.12 : 0), 1.66 + (i === 7 ? 0.12 : 0)), landed = (i) => phase(u, land1(i) - 0.01, land1(i) + 0.04), fade = 1 - phase(u, 2.06, 2.24);
  NINE.forEach((b, i) => {
    if (i === YOURS && u > 3.02) return;
    let pose = u < land1(i) ? early(i, u) : { at: HOME[i], bend: 0.16 + 0.12 * hash(i, 30), turn: [["z", (hash(i, 14) - 0.5) * 3]] }; const later = LATER[i], m = later ? move(i) : 0, r = later ? part(u, 2.02, 2.22) : 0;
    if (m > 0 && r < 1) pose = { ...pose, at: r > 0 ? hop(later, HOME[i], r, 60) : hop(HOME[i], later, m, 90), bend: pose.bend + 0.7 * Math.sin(Math.PI * (r > 0 ? r : m)), layer: 3 };
    const on = phase(u, land1(i), land1(i) + 0.08) * fade, swap = later ? phase(u, 1.2, 1.36) * (1 - phase(u, 2.02, 2.1)) : 0;
    ballot(w, K, { ...pose, names: PRINT, marks: MARKS[i], yellow: i === YOURS, pick: { [b[0]]: on * (1 - swap), ...(later ? { fish: on * swap } : {}) }, out: later ? { tulip: swap } : {} });
  });
  ALL.forEach((c) => {
    const first = NINE.reduce((n, b, i) => n + (b[0] === c ? landed(i) : 0), 0) * (c === "tulip" ? 1 - gone : 1) + (c === "fish" ? phase(move(8), 0.9, 1) + phase(move(7), 0.9, 1) : 0);
    const n = u < 2.3 ? first * fade : COINS.filter((k) => k.c === c && u >= k.at + 0.15).length, tip = c === "tulip" ? gone : 0;
    // it steps back while its points are stacked, then climbs up behind them and steps on
    const j = ALL.indexOf(c), down = part(u, 2.05, 2.2), up = part(u, 2.87 + 0.012 * j, 2.97 + 0.012 * j), top = [COL[c], HEAD, n * COUNTER], behind = [COL[c], HEAD + 72, 0], at = up > 0 ? [COL[c], HEAD + 72 * (1 - phase(up, 0.36, 0.86)), (n * COUNTER + 5) * phase(up, 0, 0.55) - 5 * phase(up, 0.8, 1)] : hop(top, behind, down, 30), off = (at[1] - HEAD) / 72;
    drum(w, K, { at: [COL[c], HEAD, 0], n, color: K[c], rise: u < 2.3 }); w.shadow([at[0] + 12 + 46 * tip, at[1] - 6, 0], 58 + 20 * tip, 58 - 18 * tip, 0.55); if (tip > 0) w.shadow([at[0] + 72 * tip, at[1] + 22 * tip, 0], 52, 13, 0.6 * tip); if (off > 0 && n > 0) w.shadow([COL[c] + 12, HEAD - 6, 0], 58, 58, 0.55 * Math.min(1, n) * Math.min(1, 3 * off));
    candidate(w, K, { name: c, at: add3(at, [22 * tip, 6 * tip, 27 * Math.sin(rad(86 * tip)) * tip]), turn: tip ? [["z", 20 * tip], ["y", 86 * tip]] : [] });
  });
  if (u > 2.03 && u < 2.95) for (const k of COINS) { // the points
    const t = part(u, k.at, k.at + 0.15), from = LATER[k.i] ? 2.23 : 2.04 + 0.014 * k.i, out = phase(u, from, from + 0.14), rest = add3(HOME[k.i], [lerp(W / 2 - 18, W / 2 + 11, out), H / 2 - 19 - 36 * (k.row + 0.5), 6 * k.k]); if (t >= 1 || out <= 0) continue;
    counter(w, K, { at: hop(rest, [COL[k.c], HEAD, k.j * COUNTER], t, 60), color: K[k.c], r: lerp(15, 36, smooth(t)), h: lerp(6, COUNTER, t), light: k.j % 2 ? 0.26 : 0, layer: t > 0 ? 4 : -0.3 });
  }
}
function leap(w, K, u, s) { const S = stairs(s), t = part(u, 3.02, 3.72); if (t < 1) fly(w, K, HOME[YOURS], add3(S.steps[MINE].at, [0, 0, 1]), t, { k: lerp(1, 0.52, smooth(t)), z: S.steps[MINE].turn * smooth(t), high: 150, wide: 190 }); }
/** The yellow ballot in the air between two scenes. */
const fly = (w, K, a, b, t, { k = 1, z = 0, high = 200, wide = 0, layer = 6, ...o }) => { const arc = Math.sin(Math.PI * t); return ballot(w, K, { names: PRINT, marks: MARKS[YOURS], yellow: true, at: add3(hop(a, b, t, high), [wide * arc, 0, 0]), turn: [["y", -22 * arc], ["x", 56 * arc], ["z", z]], bend: 0.9 * arc, k, layer, ...o }); };

function climb(w, K, u, s) {
  const S = stairs(s); let mine = 0;
  S.steps.forEach((p) => {
    const i = FLIGHT[p.leg][p.i], yours = i === YOURS, first = yours && !mine++; step(w, K, p, yours ? { color: K.yellow } : { side: K[CLIMB[(p.leg + 1) % 3]] });
    if (!(first && (u < 3.72 || u > 5.04))) ballot(w, K, { at: add3(p.at, [0, 0, 0.6]), turn: [["z", p.turn]], k: Math.min(0.52, (p.tread - 12) / H), names: PRINT, marks: MARKS[i], yellow: yours, shade: 0, nudge: -14 });
  });
  S.corners.forEach((c, k) => { w.cylinder({ at: add3(c, [0, 0, -46]), r: 62, h: 46, color: K[CLIMB[k]], n: 60 }); candidate(w, K, { name: CLIMB[k], at: c, k: 1.1 }); });
}
const HERE = LIVES.indexOf(YOURS);
function map(w, K, u, s) {
  const t = part(u, 6.18, 6.88), M = { ...(s.tall ? DEEP : MAP), district: ROWS, to: BENT, t, color: (d) => K[wins(ROWS)(d)], colorTo: (d) => K[wins(BENT)(d)] };
  land(w, K, M);
  LIVES.forEach((i, c) => { if (i !== YOURS) tent(w, K, { at: cellAt(M, c), on: side(i), k: M.size, turn: M.spin + (hash(i, 40) - 0.5) * 16 * M.size }); });
  const home = cellAt(M, HERE), top = add3(home, [0, 0, (H / 2) * M.size * Math.sin(rad(TENT))]), v = (f) => ({ anchor: "mid", n: 2, bend: (q) => (q < 0.5 ? -1 : 1) * rad(TENT) * f, on: "fish" });
  if (u < 5.8) { const S = stairs(s), p = S.steps[MINE], q = part(u, 5.04, 5.8), e = smooth(q); if (q > 0) ballot(w, K, { names: PRINT, marks: MARKS[YOURS], yellow: true, at: hop(p.at, top, q, 130), turn: [["x", -180 * e], ["z", lerp(p.turn, M.spin, e)]], k: lerp(0.52, M.size, e), layer: q < 0.94 ? 6 : 0, ...v(phase(q, 0.45, 0.95)) }); } else if (u < 7.04) tent(w, K, { at: home, on: "fish", yellow: true, turn: M.spin, k: M.size });
}
function hall(w, K, u, chairs, map) {
  const home = add3(cellAt(map, HERE), [0, 0, (H / 2) * map.size * Math.sin(rad(TENT))]);
  chairs.forEach((c) => {
    const i = c.sit, away = part(u, 8.16, 8.5), near = 1 - part(u, 8.4, 8.84), high = (k) => ({ ...c, at: add3(c.at, [0, 0, 900 * k ** 2.2]) });
    if (i == null) { if (away < 1) chair(w, K, high(away)); if (near < 1) chair(w, K, { ...high(near), color: K.sun, name: "sun" }); return; } // the bare chair goes up and a red one comes down
    const who = NINE[i][0]; chair(w, K, { ...c, color: K[who], name: who });
    if (i !== YOURS) ballot(w, K, { ...seated(c), names: PRINT, marks: MARKS[i], pick: { [who]: 1 } });
  });
  const c = mySeat(chairs), q = part(u, 7.04, 7.8), e = smooth(q), f = 1 - phase(q, 0.05, 0.5), end = seated(c);
  if (q > 0) ballot(w, K, { ...end, names: PRINT, marks: MARKS[YOURS], yellow: true, at: q < 1 ? hop(home, end.at, q, 170) : end.at, turn: [["x", 180 * (1 - e)], ["z", lerp(map.spin, c.turn, e)]], k: lerp(map.size, 1, e), pick: { tulip: phase(u, 7.6, 7.9) }, shade: q < 1 ? 1 : 0, layer: q < 0.95 ? 6 : 0, ...(f > 0 ? { anchor: "mid", n: 2, bend: (v) => (v < 0.5 ? -1 : 1) * rad(TENT) * f, on: "fish" } : {}) });
}
