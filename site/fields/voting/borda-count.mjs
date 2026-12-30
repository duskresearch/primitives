// Nine ballots around a table. Every place on a ballot lays down counters, and the counters fly to the middle and pile up against a chart.
import { space, add3 } from "../../engine/solid.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { clamp, cubic, hash, lerp, part, phase, polar, rad, range, smooth } from "../../engine/math.mjs";
import { NINE, ballot, candidate, emblem, marksOf } from "./parts.mjs";

const ALL = ["sun", "fish", "tulip"], PRINT = ["fish", "tulip", "sun"], X = { sun: -50, fish: 0, tulip: 50 }, YOURS = 8, LIARS = [1, 0], LIE = ["sun", "fish", "tulip"];
const P = 8, CHIP = 14.6, RING = 250, TABLE = 356, HINGE = 16, TOP = 17; // P is the height of one point, on the counters and on the chart
const LEVEL = 3.3; // the chart stands behind the piles, so seen from a little above, its lines are printed this much lower to meet the tops of the piles
// ---- Who sits where: slot 0 is nearest the reader, then on around the table
const SEATS = [8, 0, 1, 4, 2, 5, 3, 6, 7], SEAT = NINE.map((_, i) => { const a = -90 + 40 * SEATS.indexOf(i); return { at: [...polar(RING, rad(a)), 0], turn: a + 90, a }; });
const spot = (i, name) => { const { at, turn } = SEAT[i], [x, y] = [-32.5, 29 - 36 * PRINT.indexOf(name)], c = Math.cos(rad(turn)), q = Math.sin(rad(turn)); return [at[0] + x * c - y * q, at[1] + x * q + y * c, 0.6]; };
// ---- The counters. A first place lays down two dark ones, a second place one pale one. Those of the two who will cheat are piled last.
const FIRST = ALL.flatMap((c) => NINE.map((b, i) => i).filter((i) => NINE[i][0] === c).flatMap((i) => [0, 1].map((j) => ({ c, i, j }))).map((q, n) => ({ ...q, n })));
const SECOND = ALL.flatMap((c) => NINE.map((b, i) => i).filter((i) => NINE[i][1] === c).sort((a, b) => LIARS.includes(a) - LIARS.includes(b)).map((i, n) => ({ c, i, j: 0, n, second: true })));
const count = (list, c) => list.filter((q) => q.c === c).length, FALSE = LIARS.map((i, n) => ({ c: "fish", i, j: 0, n: count(SECOND, "fish") + n, second: true }));
const height = (c, worth) => P * (count(FIRST, c) + worth * count(SECOND, c));

const see = (x, y, z, yaw, pitch) => ({ fx: x, fy: y, fz: z, yaw, pitch }), room = (s, g) => { const a = { yaw: s.yaw, pitch: s.pitch }, q = space(g ?? BLANK, a).p([s.fx, s.fy, s.fz]); return space(g ?? BLANK, { ...a, at: [-q[0], -q[1]] }); };
const BLANK = { look: { ink: "#000", edge: "#000" } }, frame = (w, h, dx = 0, dy = 0) => [dx - w / 2, dy - h / 2, w, h];
const FRONT = SEAT[YOURS].at, LOW = { drop: 1, board: 1, one: 1 };

export default {
  ask: "What changes when second place counts too?",
  opening: { ...see(...FRONT, 0, -14, 42), drop: 0, board: 0, one: 0, two: 0, lie: 0, swap: 0, worth: 1, say: 0 },
  frame: frame(300, 210), tall: frame(170, 250),
  title: { set: see(8, -240, 8, -22, 33), room: [0.3, 0, 1, 0.8], tallRoom: [0, 0.07, 1, 0.8], frame: frame(250, 176, 0, 6), tall: frame(166, 262, 4, 2), at: "bl" },
  beats: [
    { say: "This ballot puts Tulip first, Fish second and Sun last. First place is worth two points, second place one, and last place nothing.", set: see(FRONT[0], FRONT[1], 0, 9, 62), frame: frame(236, 158, 0, 2), tall: frame(150, 172, 0, 0), at: "bl" },
    { say: "Nine people vote. Each ballot hands out the same three points, and its order decides who gets them.", set: { ...see(0, 0, 0, 0, 64), drop: 1 }, frame: frame(720, 670, 0, -4), tall: frame(640, 860), at: "l" },
    { say: "Pile up the points from first places alone. Sun is highest with four first places, and Tulip is lowest with two.", set: { ...see(0, 0, 62, 6, 13), ...LOW }, room: [0.2, 0.25, 1, 1], tallRoom: [0, 0.19, 1, 1], frame: frame(206, 152, 0, -2), tall: frame(202, 250, 0, 24), at: "tl" },
    { say: "Add the second places, and last becomes first.", size: "l", set: { ...see(0, 0, 76, 20, 9), ...LOW, two: 1 }, room: [0, 0.04, 0.61, 1], tallRoom: [0, 0.07, 1, 0.86], frame: frame(202, 176, 0, 0), tall: frame(200, 270, 0, 10), at: "r" },
    { say: "The pale counters are second places. Six of them carry Tulip to ten points. This is a Borda count. It rewards a name that most people put near the top.", set: { ...see(40, 0, 66, 15, 8), ...LOW, two: 1 }, room: [0, 0.08, 0.64, 1], tallRoom: [0, 0.07, 1, 0.82], frame: frame(110, 138, 0, -3), tall: frame(106, 140, -8, 0), at: "r" },
    { say: "Two people who want Sun try a trick. They like Tulip second, but they write it last.", set: { ...see(...polar(268, rad(-30)), 0, -60, 50), ...LOW, two: 1, lie: 1 }, room: [0, 0.03, 1, 0.84], tallRoom: [0, 0.07, 1, 0.84], frame: frame(330, 190, 0, 2), tall: frame(272, 330, 0, -30), at: "br" },
    { say: "Each lie takes a point from Tulip and hands it to Fish. Now Fish wins, the name those two like least. Every place but the last earns points, so even a lie about second can pick the winner.", set: { ...see(0, 0, 66, -4, 15), ...LOW, two: 1, lie: 1, swap: 1 }, room: [0.24, 0.27, 1, 1], tallRoom: [0, 0.22, 1, 1], frame: frame(206, 154, 0, -2), tall: frame(202, 250, 0, 36), at: "tl" },
  ],
  play: { say: "Drag Tulip down to make second place worth less. Stop where it stands level with Sun.", set: { ...see(0, 0, 84, 12, 14), ...LOW, two: 1, lie: 0, swap: 0, say: 1, worth: 1 }, room: [0.25, 0.05, 1, 1], tallRoom: [0, 0.18, 1, 1], frame: frame(214, 230, 0, 11), tall: frame(202, 262, 0, 38), at: "tl" },
  handles: [{ key: "worth", min: 0, max: 2, label: "What second place is worth, in points", from: 8, value: (s) => { const v = ALL.map((c) => height(c, s.worth) / P), n = (x) => x.toFixed(1), gap = v[2] - v[0]; return `Second place is worth ${n(s.worth)}. Sun has ${n(v[0])}, Fish ${n(v[1])} and Tulip ${n(v[2])}. ${Math.abs(gap) < 0.2 ? "Tulip is level with Sun" : gap > 0 ? "Tulip is ahead" : "Sun is ahead"}`; }, at: (s) => room(s).p([X.tulip, -6, height("tulip", s.worth) + 30]) }],
  thumb: 0, strip: [1, 2, 4, 7],
  draw(g, s, { look: K }) {
    const w = room(s, g);
    table(w, K, s.pitch);
    chart(w, K, s.board);
    NINE.forEach((b, i) => {
      const { at, turn } = SEAT[i], n = LIARS.indexOf(i), t = n < 0 ? 0 : part(s.lie, 0.18 + 0.2 * n, 0.62 + 0.2 * n), e = smooth(t), up = Math.sin(Math.PI * t);
      ballot(w, K, { at: add3(at, [0, 0, 0.4 + 96 * up]), turn: [["y", 360 * e], ["z", turn + (hash(i, 14) - 0.5) * 3 * (i === YOURS ? 0 : 1)]], anchor: "mid", bend: 0.5 * up, shade: 0.8, names: PRINT, marks: marksOf(e < 0.5 ? b : n < 0 ? b : LIE, PRINT), yellow: i === YOURS, layer: up > 0.02 ? 1 : -0.7 });
    });
    const rise = { sun: 0, fish: 0, tulip: 0 }, hop = { sun: 0, fish: 0, tulip: 0 };
    for (const q of [...FIRST, ...SECOND, ...FALSE]) {
      const thick = P * (q.second ? s.worth : 1), base = q.second ? P * count(FIRST, q.c) + P * s.worth * q.n : P * q.n, mostly = q.second ? s.two : s.one, false_ = q.second && FALSE.includes(q), lost = q.second && q.c === "tulip" && LIARS.includes(q.i);
      const start = false_ ? 0.34 + 0.24 * (q.n - 2) : q.second ? 0.1 * q.n + 0.03 * ALL.indexOf(q.c) : 0.076 * q.n + 0.03 * ALL.indexOf(q.c), t = part(false_ ? s.swap : mostly, start, start + 0.4), back = lost ? part(s.swap, 0.04 + 0.16 * (5 - q.n), 0.5 + 0.16 * (5 - q.n)) : 0;
      rise[q.c] += thick * phase(t, 0.62, 0.84) * (1 - phase(back, 0.1, 0.34)); hop[q.c] = Math.max(hop[q.c], 10 * Math.sin(Math.PI * part(t, 0.6, 1)), 9 * Math.sin(Math.PI * part(back, 0, 0.34)));
      if (thick < 0.12 || back >= 1) continue;
      const lay = q.i === YOURS && !false_ ? 1 : false_ ? part(s.lie, 0.6 + 0.16 * (q.n - 2), 0.82 + 0.16 * (q.n - 2)) : part(s.drop, 0.12 + 0.07 * SEATS.indexOf(q.i) + 0.03 * q.j, 0.36 + 0.07 * SEATS.indexOf(q.i) + 0.03 * q.j); if (lay <= 0) continue;
      const rest = add3(spot(q.i, q.c), [0, 0, q.j * P]), into = [X[q.c], 0, base], from = lay < 1 ? 620 * (1 - lay ** 1.7) : 0;
      let at = add3(rest, [0, 0, from]), turn = SEAT[q.i].turn;
      if (t > 0) { at = fly(rest, into, t); turn = 0; }
      if (back > 0) at = away(into, back);
      chip(w, K, { at, h: thick, c: q.c, pale: q.second, turn, show: t < 1 || back > 0, lean: 26 * Math.sin(Math.PI * clamp(t / 0.7)) + 40 * back, layer: at[1] > HINGE ? -0.6 : 0 }); // behind the chart, or in front of it
    }
    ALL.forEach((c) => candidate(w, K, { name: c, at: [X[c], 0, rise[c] + hop[c]], k: 0.52 }));
    if (s.say > 0) sign(w, K, s.worth, phase(s.say, 0.35, 1));
    w.done();
  },
  notes: {
    answer: "In a Borda count, a higher place on a ballot earns more points. With three names, first place can earn two, second place one and last place nothing. The most points win. A name that few people put first can win if most people put it second, because all those second places add up.",
    meet: [
      ["Eurovision", "Each jury ranks the songs and gives 12, 10, 8 and then 7 down to 1. A song can win without being the favorite of most countries."],
      ["Sports awards", "Voters for college football's Heisman Trophy name three players. First is worth three points, second two and third one."],
      ["Nauru", "This island nation in the Pacific elects its parliament with a relative of the Borda count. First place is worth one point, second a half, third a third, and so on."],
      ["Paris, 1770", "Jean-Charles de Borda, a naval officer, later said he took it to the Academy of Sciences that year. It was printed in the 1780s. Told that voters could cheat, he is said to have answered that it was meant for honest men."],
    ],
    number: ["0.8", "Once second place is worth more than 0.8 points on these nine ballots, Tulip beats Sun. First place is worth two the whole time."],
    wrong: ["The winner is the name most people like best.", "Tulip has the fewest first places here. It wins because only one person of the nine put it last."],
    about: { name: "Borda count", wiki: "https://en.wikipedia.org/wiki/Borda_count" }, see: ["voting/plurality", "voting/ranked-choice", "statistics/mean-and-median"],
  },
};

/** One counter, with its candidate's emblem printed on top. */
function chip(w, K, { at, h, c, pale, turn = 0, show, lean = 0, layer }) {
  const color = pale ? mix(K[c], K.paper, 0.5) : K[c], T = [["x", lean], ["z", turn]], a = rad(turn), b = rad(lean), n = [Math.sin(b) * Math.sin(a), -Math.sin(b) * Math.cos(a), Math.cos(b)];
  w.cylinder({ at, r: CHIP, h, turn: T, color, n: 40, width: 0.9, rim: 0.06, layer });
  if (show && w.faces(n)) w.decal(add3(at, n.map((v) => v * (h + 0.1))), [Math.cos(a), Math.sin(a), 0], [Math.cos(b) * Math.sin(a), -Math.cos(b) * Math.cos(a), -Math.sin(b)], (g) => emblem(g, K, c, [0, 0], CHIP * 0.72, { color: mix(K.paper, color, 0.06), cut: color }), { nudge: -h, layer });
}
/** From its ballot, up and over, down in front of the pile and in under the candidate. */
function fly(a, b, t) {
  const door = add3(b, [0, -52, 9]), over = a[1] > 20 ? 270 : 150;
  if (t >= 0.66) { const e = smooth(part(t, 0.6, 1)), z = smooth(part(0.66, 0.6, 1)); return door.map((v, i) => lerp(v, b[i], (e - z) / (1 - z))); }
  const Q = cubic(a, add3(a, [0, 0, over]), add3(door, [0, 0, over]), door, 30), k = smooth(t / 0.66) * 30, j = Math.min(29, Math.floor(k)); return Q[j].map((v, i) => lerp(v, Q[j + 1][i], k - j));
}
const away = (a, t) => { const o = phase(t, 0, 0.36), f = part(t, 0.24, 1) ** 1.7; return add3(a, [420 * f, -52 * o - 60 * f, 9 * o + 90 * f]); };

function table(w, K, pitch) {
  w.paint([0, 0, 0], () => w.g.shadow(w.p([26, -26, -TOP - 14]), 392, 392 * Math.sin(rad(pitch)), 0.5), { layer: -3 });
  w.cylinder({ at: [0, 0, -TOP], r: TABLE, h: TOP, color: shade(K.wood, -0.17), n: 120, layer: -2, rim: 0.012 });
  w.decal([0, 0, 0.05], [1, 0, 0], [0, -1, 0], (g) => { // planks and grain
    const dark = shade(K.wood, -0.46), edge = (y) => Math.sqrt(Math.max(0, (TABLE - 7) ** 2 - y * y));
    range(8, (i) => { const y = -356 + 89 * i, tone = hash(i, 3) - 0.5; const top = Math.max(y, 8 - TABLE), low = Math.min(y + 89, TABLE - 8); if (top < low) g.poly([...range(9, (j) => { const v = lerp(top, low, j / 8); return [edge(v), v]; }), ...range(9, (j) => { const v = lerp(low, top, j / 8); return [-edge(v), v]; })], { fill: tone > 0 ? K.paper : dark, alpha: Math.abs(tone) * 0.16 }); });
    g.line(range(7, (i) => { const y = -267 + 89 * i, e = edge(y); return [[-e, y], [e, y]]; }), { stroke: dark, width: 1, alpha: 0.6 });
    g.line(range(66, (i) => { const y = -340 + 680 * hash(i, 7), e = edge(y), x = lerp(-e, e, hash(i, 9)), l = 40 + 130 * hash(i, 11), z = 3 * (hash(i, 13) - 0.5); return range(9, (j) => [clamp(x + (l * j) / 8, -e, e), y + z * Math.sin((j / 8) * Math.PI)]); }), { stroke: dark, width: 0.8, alpha: 0.32 });
  }, { layer: -1.9 });
}
/** A folded card in front of the piles that says what second place is worth. It slides in from the right. */
function sign(w, K, worth, t) {
  const at = [300 * (1 - t), -132, 0], a = rad(66), up = [0, Math.cos(a), Math.sin(a)], q = (x, h) => add3(at, [x, up[1] * h, up[2] * h]), [X1, Y1] = [70, 25];
  w.paint(add3(at, [0, 8, 0]), () => { const c = w.p(add3(at, [5, 2, 0])); w.g.shadow(c, 84, 11, 0.55); }, { layer: 0.5 });
  w.face([q(-X1, Y1), q(X1, Y1), add3(at, [X1, 2 * up[1] * Y1, 0]), add3(at, [-X1, 2 * up[1] * Y1, 0])], { color: shade(K.paper, -0.16), layer: 0.6 });
  w.face([q(-X1, 0), q(X1, 0), q(X1, Y1), q(-X1, Y1)], { color: K.paper, layer: 0.7 });
  w.decal(q(0, Y1 / 2), [1, 0, 0], [0, -up[1], -up[2]], (g) => g.type("Second place is worth", [-61, 0.4], 9.6, { fill: K.ink, anchor: "left" }).type(worth.toFixed(1), [62, 0.6], 20, { fill: K.ink, anchor: "right" }), { layer: 0.8 });
}
/** A card printed with a line for every point. It lies on the table, then stands up behind the piles. */
function chart(w, K, up) {
  const a = rad(90 * phase(up, 0, 0.4)), R = 17 * P, c = Math.cos(a), q = Math.sin(a), n = [0, -q, c], mid = [0, HINGE + (R / 2) * c, (R / 2) * q];
  w.box({ at: mid, size: [196, R, 1.6], turn: [["x", 90 * phase(up, 0, 0.4)]], color: K.paper, layer: -0.45 });
  w.decal(add3(mid, n.map((v) => v * 1.7)), [1, 0, 0], [0, -c, -q], (g) => {
    range(16, (i) => { const y = R / 2 - (i + 1) * P + LEVEL, big = i % 2; g.line([[-78, y], [92, y]], { stroke: K.lead, thick: big ? 0.55 : 0.3, alpha: big ? 0.6 : 0.4 }); g.type(String(i + 1), [-82, y + 0.2], 6.6, { fill: K.ink, anchor: "right" }); });
  }, { layer: -0.44 });
}
