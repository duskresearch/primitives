// Three ballots, three rounds of two names each, then the ballots again as wooden chains that fold onto one triangle.
import { space, add3 } from "../../engine/solid.mjs";
import { shade } from "../../engine/color.mjs";
import { clamp, hash, lerp, part, phase, polar, rad, range, smooth, TAU } from "../../engine/math.mjs";
import { W, H, ballot, candidate, cast, emblem, marksOf, prefer } from "./parts.mjs";

const PRINT = ["fish", "tulip", "sun"], ALL = ["sun", "tulip", "fish"];
const THREE = [["sun", "tulip", "fish"], ["fish", "sun", "tulip"], ["tulip", "fish", "sun"]], YOURS = 2; // the last one is the yellow ballot
const ROUNDS = [["sun", "tulip"], ["tulip", "fish"], ["fish", "sun"]], GAP = 120, STEP = 28; // STEP is the height of one vote, or one round won
const won = (ballots) => Object.fromEntries(ALL.map((a) => [a, ALL.filter((b) => b !== a && prefer(ballots, a, b) > ballots.length / 2).length]));
// ---- The triangle: each name has a corner. Clockwise it runs Sun, Tulip, Fish.
const SIDE = 196, R = SIDE / Math.sqrt(3), C = [-230, -470, 0], CORNER = { sun: 210, tulip: 90, fish: -30 }, OUT = R + 98, LEVEL = 13, NODE = 25;
// ---- Changing the yellow order by swinging its chain a third of the way around
const SWING = { "-1": ["fish", "sun", "tulip"], 0: THREE[YOURS], 1: ["sun", "tulip", "fish"] }, WINS = Object.fromEntries(Object.entries(SWING).map(([k, b]) => [k, won([...THREE.slice(0, 2), b])]));

// where each candidate stands: outside its corner, or on a phone in front of it or behind it, so that the picture is taller than it is wide
const STAND = (n, tall) => (tall ? add3(add3(C, dir(CORNER[n], R)), n === "tulip" ? [0, 88, 0] : [0, -168, 0]) : add3(C, dir(CORNER[n], n === "fish" ? OUT + 14 : OUT)));
const see = (x, y, z, yaw, pitch, yaw2 = yaw, pitch2 = pitch) => ({ fx: x, fy: y, fz: z, yaw, pitch, yaw2, pitch2 }), BLANK = { look: { ink: "#000", edge: "#000" } }, frame = (w, h, dx = 0, dy = 0) => [dx - w / 2, dy - h / 2, w, h];
const room = (s, g = BLANK, tall = false) => { const a = tall ? { yaw: s.yaw2, pitch: s.pitch2 } : { yaw: s.yaw, pitch: s.pitch }, q = space(g, a).p([s.fx, s.fy, s.fz]); return space(g, { ...a, at: [-q[0], -q[1]] }); };
const DONE = { lay: 1, fold: 3 }, big = (n) => n[0].toUpperCase() + n.slice(1);

export default {
  ask: "How can every voter have a clear order and the crowd have none?",
  opening: { ...see(0, 60, 0, 0, 44), r1: 0, r2: 0, r3: 0, lay: 0, fold: 0, stage: 0, wins: 0, swing: 0 },
  frame: frame(440, 330), tall: frame(420, 440),
  title: { set: { ...see(C[0], C[1], 24, -22, 33, -6, 46), ...DONE, stage: 1, wins: 1 }, room: [0.25, 0.05, 1, 1], tallRoom: [0, 0.07, 1, 0.8], frame: frame(424, 356, 4, -22), tall: frame(312, 440, -17, -26), at: "bl" },
  beats: [
    { say: "Three people put three names in order. The yellow ballot wants Tulip, then Fish, then Sun.", set: see(GAP - 44, 0, 0, -13, 56), frame: frame(280, 140, 0, 4), tallRoom: [0, 0.07, 1, 0.85], tall: frame(180, 200, 20, 0), at: "br" },
    { say: "Take Fish away. Two of the three put Sun above Tulip, so Sun wins this round.", set: { ...see(6, 74, 30, 9, 40, 6, 56), r1: 1 }, frame: frame(376, 316, 0, -4), tallRoom: [0, 0.07, 1, 0.87], tall: frame(362, 420, 0, -16), at: "r" },
    { say: "Bring Fish back and take Sun away. Two of the three put Tulip above Fish.", set: { ...see(-6, 60, 30, -11, 40, -7, 56), r2: 1 }, frame: frame(376, 316, 0, -4), tallRoom: [0, 0.07, 1, 0.87], tall: frame(362, 420, 0, -16), at: "l" },
    { say: "Sun beat Tulip and Tulip beat Fish, so Sun ought to beat Fish. Take Tulip away, and Fish beats Sun, two to one.", set: { ...see(0, 66, 34, 0, 30, 0, 50), r3: 1 }, room: [0.04, 0.06, 0.96, 0.83], tallRoom: [0, 0.07, 1, 0.86], frame: frame(360, 290, 0, -20), tall: frame(358, 400, 0, -14), at: "bl" },
    { say: "Lay out each ballot as a chain, best name first. Every chain is straight, with a top and a bottom.", set: { ...see(0, -246, 0, 0, 58), lay: 1 }, room: [0, 0.105, 0.7, 1], tallRoom: [0, 0.07, 1, 0.84], frame: frame(370, 520, 0, 0), tall: frame(370, 540, 0, 0), at: "r" },
    { say: "Bend the chains at the middle name and set them on one triangle. The first two lie together only on the side from Sun to Tulip.", set: { ...see(C[0], C[1] + 8, 6, 8, 48, 24, 62), lay: 1, fold: 2 }, frame: frame(270, 210, 0, 0), tallRoom: [0, 0.07, 1, 0.85], tall: frame(248, 300, 22, 0), at: "r" },
    { say: "The yellow chain lands on the other two sides. Now every side carries two chains out of three, which is a majority.", set: { ...see(C[0], C[1], 14, -24, 42, -28, 54), ...DONE }, frame: frame(276, 210, 0, 0), tallRoom: [0, 0.07, 1, 0.85], tall: frame(250, 300, -20, 0), at: "l" },
    { say: "Sun beats Tulip, Tulip beats Fish, and Fish beats Sun.", size: "l", set: { ...see(C[0] + 6, C[1] - R / 2, 14, -14, 26), ...DONE }, frame: frame(170, 96, 0, 0), tall: frame(130, 140, 24, 0), at: "bl" },
    { say: "This is the Condorcet paradox. No name stands highest, because a different two voters agree on each side. Three straight orders have closed into a circle.", set: { ...see(C[0], C[1], 24, 4, 36, 0, 46), ...DONE, stage: 1, wins: 1 }, room: [0, 0.03, 0.62, 0.97], frame: frame(484, 340, 8, -20), tallRoom: [0, 0.07, 1, 0.84], tall: frame(300, 430, 0, -26), at: "r" },
  ],
  play: { say: "Swing the yellow chain to change that voter's order and break the circle. One name can never come out on top. Find it.", set: { ...see(C[0], C[1], 24, 9, 42, 5, 48), ...DONE, stage: 1, wins: 1 }, frame: frame(472, 390, 10, -34), tallRoom: [0, 0.07, 1, 0.85], tall: frame(302, 440, 10, -28), at: "l" },
  handles: [{ key: "swing", min: -1, max: 1, step: 1, glide: true, label: "Where the yellow chain bends", from: 10, value: (s) => { const k = Math.round(s.swing), n = WINS[k], top = ALL.find((c) => n[c] === 2); return `The yellow order is ${SWING[k].map(big).join(", ")}. ${top ? `${big(top)} wins both its rounds` : "Each name wins one round, in a circle"}`; }, at: (s, env) => room(s, BLANK, env.tall).p(chainAt(YOURS, { ...s, ...DONE }).nodes[1].map((v, i) => (i === 2 ? v + LEVEL : v))) }],
  thumb: 0, strip: [2, 4, 5, 9],
  draw(g, s, { look: K, tall }) {
    const pick = ROUNDS.map((r, i) => phase([s.r1, s.r2, s.r3][i], 0.5, 1)), floor = room(s, g, tall), votes = Object.fromEntries(ALL.map((n) => [n, 0])), gone = {};
    ROUNDS.forEach(([a, b], i) => { const n = prefer(THREE, a, b); votes[a] += n * pick[i]; votes[b] += (3 - n) * pick[i]; gone[ALL.find((x) => x !== a && x !== b)] = pick[i]; });
    THREE.forEach((b, i) => {
      const on = {}; ROUNDS.forEach((r, j) => { const c = b.find((n) => r.includes(n)); on[c] = Math.max(on[c] ?? 0, pick[j]); });
      ballot(floor, K, { at: [(i - 1) * GAP, 520 * phase(s.stage, 0.5, 1), 0.4], turn: [["z", (hash(i, 14) - 0.5) * 4]], bend: 0.12 + 0.1 * hash(i, 4), names: PRINT, marks: marksOf(b, PRINT), yellow: i === YOURS, pick: on, out: gone });
    });
    const m = Math.abs(s.swing), to = WINS[s.swing < 0 ? -1 : 1], people = ALL.map((n, i) => {
      const t = part(s.stage, 0.07 * i, 0.86 + 0.07 * i), e = smooth(t) ** 0.6, a = [(i - 1) * (tall ? 118 : 124), tall ? 200 : 146, 0], b = STAND(n, tall), at = a.map((v, k) => lerp(v, b[k], e)); at[2] += 64 * Math.sin(Math.PI * t); // they walk with the camera, so somebody is always on the page
      return { name: n, at, n: votes[n] + lerp(WINS[0][n], to[n], phase(m, 0.3, 0.95)) * part(s.wins, 0.62 + 0.06 * i, 0.88 + 0.06 * i), tip: gone[n], way: [44, -62, -34][i], off: i === 1 ? -48 : 0 };
    });
    person(floor, K, people[1]); floor.done(); // Tulip stands behind the triangle
    const mid = room(s, g, tall); if (s.lay > 0) THREE.forEach((b, i) => chain(mid, K, i, s)); mid.done();
    const near = room(s, g, tall); person(near, K, people[0]); person(near, K, people[2]); near.done();
  },
  notes: {
    answer: "Each voter's order runs from a top name to a bottom name. When a crowd compares names two at a time, a different majority can win each round. With three voters, two can prefer Sun to Tulip, two Tulip to Fish, and two Fish to Sun. The crowd's order then goes in a circle, with no winner.",
    meet: [
      ["Rock, paper, scissors", "Each one beats the next and none is best. Three ordinary ballots can add up to the same thing."],
      ["Minneapolis, 2021", "A city council race in Ward 2 ran in a circle among its three leading candidates. Of 538 ranked elections checked in the United States, only two had no clear winner this way."],
      ["Committees", "If a group votes on two options at a time and the order is a circle, whoever sets the agenda can pick the winner. With three options, the one that enters last wins."],
      ["Paris, 1785", "The Marquis de Condorcet described the circle in a book on the mathematics of voting. Ramon Llull had compared candidates two at a time as early as the 1200s."],
    ],
    number: ["1 in 11", "How often three names end in a circle when a very large crowd votes completely at random. In large real elections it is much rarer."],
    wrong: ["If a crowd prefers A to B and B to C, it must prefer A to C.", "That holds for one person with a clear order. For a crowd, each round can be won by a different majority."],
    about: { name: "Condorcet paradox", wiki: "https://en.wikipedia.org/wiki/Condorcet_paradox" }, see: ["perception/penrose-triangle", "voting/ranked-choice", "statistics/simpsons-paradox"],
  },
};

/** A candidate on a drum. The drum rises through the table, one counter for each vote or each round won. */
function person(w, K, { name, at: [x, y, z], n, tip = 0, way, off }) {
  const N = Math.ceil(n - 0.001), f = n - N + 1, at = [x + off * tip, y, z];
  range(N, (i) => w.cylinder({ at: add3(at, [0, 0, i ? (i - 1 + f) * STEP : 0]), r: 38, h: i ? STEP : STEP * f, color: shade(K[name], (N - 1 - i) % 2 ? 0.26 : 0), n: 56, rim: 0.05 }));
  w.shadow([at[0] + 10 - 56 * tip * Math.sin(rad(way)), at[1] - 6 + 56 * tip * Math.cos(rad(way)), 0], 56 + 10 * tip, 54 + 6 * tip, 0.55 * clamp(1 - at[2] / 200));
  if (tip > 0) w.shadow(add3(at, [-46 * Math.sin(rad(way)), 46 * Math.cos(rad(way)), 0]), 40, 12, 0.6 * tip); // where it touches the ground
  candidate(w, K, { name, at: add3(at, [0, 0, n * STEP + 27 * Math.sin(rad(96 * tip))]), turn: tip ? [["x", -96 * tip], ["z", way * tip]] : [] });
}
const dir = (deg, r) => [r * Math.cos(rad(deg)), r * Math.sin(rad(deg)), 0];
/** Where chain i is: three nodes, best name first. It comes in from below, lies under its ballot, then folds and travels to the triangle. */
function chainAt(i, s) {
  const t = part(s.fold, i + 0.04, i + 0.96), go = smooth(part(t, 0.12, 1)), shut = lerp(180, 60, smooth(part(t, 0, 0.72))), swing = i === YOURS ? s.swing * 120 : 0, slide = 1 - smooth(part(s.lay, 0.12 + 0.14 * i, 0.68 + 0.14 * i));
  const home = CORNER[THREE[i][1]] + swing, end = add3(C, dir(home, R)), face = home + 180, from = [(i - 1) * GAP, -112 - SIDE - 860 * slide, 0], M = from.map((v, k) => lerp(v, end[k], go));
  M[2] = i * LEVEL * smooth(part(t, 0.3, 1)) + 90 * Math.sin(Math.PI * t) + (i === YOURS ? 34 * Math.sin(Math.PI * Math.abs(s.swing)) : 0);
  const turn = 180 + ((((face - swing - 180 + 180) % 360) + 360) % 360 - 180) * go + swing; return { nodes: [add3(M, dir(turn - shut / 2, SIDE)), M, add3(M, dir(turn + shut / 2, SIDE))], turn, t };
}
function chain(w, K, i, s) {
  const { nodes } = chainAt(i, s), yours = i === YOURS, paint = yours ? K.yellow : i ? shade(K.paper, -0.1) : K.paper, layer = i * 0.1, flip = yours ? phase(Math.abs(s.swing), 0.25, 0.75) : 0, next = yours ? SWING[s.swing < 0 ? -1 : 1] : THREE[i];
  range(2, (k) => {
    const a = nodes[k], b = nodes[k + 1], deg = (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI, m = a.map((v, j) => (v + b[j]) / 2), long = SIDE - 2 * NODE + 8, u = dir(deg, 1), v = dir(deg - 90, 1);
    w.box({ at: add3(m, [0, 0, 2]), size: [long, 25, 8], turn: [["z", deg]], color: paint, layer });
    w.decal(add3(m, [0, 0, 10.1]), u, v, (g) => range(5, (j) => { const x = (j - 2) * 25; g.poly([[x - 9, -8], [x - 1, -8], [x + 9, 0], [x - 1, 8], [x - 9, 8], [x + 1, 0]], { fill: K.lead, alpha: 0.86 }); }), { layer: layer + 0.02 });
    cast(w, K, [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([p, q]) => add3(add3(m, u.map((z) => (z * p * long) / 2)), v.map((z) => z * q * 12))), { on: 0, strength: 0.9 });
  });
  nodes.forEach((p, k) => { // a counter at each name. It turns over when the yellow voter changes order.
    const old = THREE[i][k], T = 180 * flip, c = Math.cos(rad(T)), q = Math.sin(rad(T)), name = flip < 0.5 ? old : next[k], at = add3(p, [0, 0, 6]);
    w.cylinder({ at: add3(at, [6 * -q, 0, -6 * c]), r: NODE, h: 12, turn: [["y", T]], color: K[name], n: 48, rim: 0.05, layer: layer + 0.03 });
    const f = c < 0 ? -1 : 1; if (Math.abs(c) > 0.05) w.decal(add3(at, [6.1 * q * f, 0, 6.1 * c * f]), [c * f, 0, -q * f], [0, -1, 0], (g) => emblem(g, K, name, [0, 0], NODE * 0.74, { color: K.paper, cut: K[name] }), { layer: layer + 0.04 });
    cast(w, K, range(14, (j) => add3(p, dir((j * 360) / 14, NODE))), { on: 0, strength: 0.7 });
  });
}
