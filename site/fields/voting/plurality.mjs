// Fifty votes for five names. Every vote is one counter, and it pushes its candidate up through a wooden bench.
// The thirty-seven votes that went to someone else fly together into one tower, which the count itself never builds.
import { space, add3 } from "../../engine/solid.mjs";
import { clamp, hash, lerp, phase, rad, range } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { COUNTER, ballot, candidate, counter, seats } from "./parts.mjs";

const LIST = ["sun", "fish", "tulip", "tree", "boat"], PRINT = ["boat", "fish", "sun", "tree", "tulip"], SUN = 13, REST = 37, HALF = 25, MINE = 3; // the yellow vote was the fourth one for Fish
const EARLY = { sun: 6, fish: 4, tulip: 5, tree: 3, boat: 2 };
/** The final count when Fish has f of the 37 votes that Sun did not get. The other three share what is left in proportion to 10, 9 and 7. */
const whole = (f) => ({ sun: SUN, fish: f, ...seats({ tulip: 10, tree: 9, boat: 7 }, REST - f) });
const tally = (s) => { const a = whole(Math.floor(s.f + 1e-6)), b = whole(Math.ceil(s.f - 1e-6)), k = s.f - Math.floor(s.f + 1e-6); return Object.fromEntries(LIST.map((n, j) => [n, lerp(EARLY[n], lerp(a[n], b[n], k), phase(s.c, j * 0.07, 0.66 + j * 0.07))])); };
const gap = (tall) => (tall ? 90 : 130), home = (n, tall) => (LIST.indexOf(n) - 2) * gap(tall), cam = (s, tall) => ({ yaw: s.yaw + (tall ? 8 * s.turn : 0), pitch: s.pitch + (tall ? 18 * s.turn : 0) }); // a phone looks down on the bench a little more, which fills its taller page
const STEP = { sun: 0, fish: -0.08, tulip: 0.92, tree: 0.62, boat: 0.36 }; // how far each one moves aside when it steps down
const TOWER = [["fish", 11], ["tree", 9], ["boat", 7]].flatMap(([n, m]) => range(m, (id) => ({ n, id }))).map((q, k) => ({ ...q, k })); // id 0 is the top counter of a drum, and leaves first

export default {
  ask: "How can someone win when most people voted for somebody else?",
  opening: { yaw: 20, pitch: 11, turn: 0, c: 1, f: 11, t: 0, b: 0, bar: 0 },
  frame: [-395, -262, 790, 350], tall: [-236, -300, 472, 470],
  title: { set: {}, room: [0.17, 0, 1, 0.7], tallRoom: [0, 0.08, 1, 0.76], frame: [-300, -246, 500, 330], tall: [-226, -262, 300, 370] },
  beats: [
    { say: "Each voter marks one name. This ballot is for Fish, and it pushes Fish up by one counter.", at: "tr", set: { c: 0, b: 1, yaw: 8, pitch: 20 }, frame: [-205, -146, 300, 196], tall: [-148, -160, 186, 214] },
    { say: "Fifty people vote. Sun gets thirteen, Fish gets eleven, and the others get fewer. Most votes wins, so Sun wins.", at: "tl", set: { yaw: 0, pitch: 14, turn: 1 }, tallRoom: [0, 0.18, 1, 0.98], frame: [-385, -250, 770, 335], tall: [-236, -286, 472, 440] },
    { say: "Thirty-seven of the fifty people did not pick Sun.", size: "l", at: "r", set: { t: 1, yaw: -16, pitch: 12 }, frame: [-345, -386, 600, 480], tall: [-232, -392, 464, 490] },
    { say: "The count never builds that tower. It only holds one pile against the next. Sun stands two counters above Fish, and that is enough.", at: "l", set: { yaw: 12, pitch: 9 }, frame: [-318, -250, 270, 200], tall: [-228, -248, 190, 250] },
    { say: "This string marks half of the votes, twenty-five. Anything above it is a majority. Nobody gets there, and nobody has to.", at: "tl", set: { bar: 1, yaw: 6, pitch: 12, turn: 0.85 }, tallRoom: [0, 0.16, 1, 0.98], frame: [-390, -290, 780, 375], tall: [-238, -350, 476, 480] },
    { say: "Sun won because the other thirty-seven votes were split four ways. Move five of them to Fish, and Fish wins.", at: "br", set: { bar: 1, f: 16, yaw: 24, pitch: 13 }, frame: [-372, -304, 560, 392], tall: [-232, -310, 330, 420] },
  ],
  play: { say: "Pull Fish up or push it down. Its counters come from Tulip, Tree and Boat. Find the fewest votes that beat everyone.", at: "tr", set: { bar: 1, f: 19, yaw: 14, pitch: 12, turn: 0.6 }, room: [0, 0.05, 1, 1], tallRoom: [0, 0.18, 1, 0.98], frame: [-385, -364, 770, 445], tall: [-238, -390, 476, 520] },
  handles: [{ key: "f", min: 5, max: 27, step: 1, glide: true, label: "Votes for Fish, out of fifty", from: 7, value: (s) => { const f = Math.round(s.f), v = Object.entries(whole(f)).sort((a, b) => b[1] - a[1]); return `${f} votes for Fish. ${v[0][1] === v[1][1] ? `Fish and Sun are level at ${f}` : `${v[0][0] === "fish" ? "Fish" : "Sun"} leads with ${v[0][1]}`}`; }, at: (s, env) => space({ look: {} }, cam(s, env.tall)).p([home("fish", env.tall), -36, s.f * COUNTER - 5]), drag: (p, s, env) => { const q = space({ look: {} }, cam(s, env.tall)), a = q.p([home("fish", env.tall), -36, 0])[1], b = q.p([home("fish", env.tall), -36, 100])[1]; return ((p[1] - a) / (b - a)) * 10 + 0.5; } }],
  thumb: 0, strip: [1, 2, 3, 6],
  draw(g, s, { look, tall }) {
    const w = space(g, cam(s, tall)), G = gap(tall), V = tally(s), X = (n) => home(n, tall), L = 4 * G + (tall ? 116 : 200), BASE = 46;
    // the bench, deep enough in front for a candidate to step down onto
    w.paint([0, 0, 0], () => { g.shadow(w.p([10, -44, -BASE]), L * 0.54, 34, 0.75); }, { layer: -6 });
    w.box({ at: [0, -34, -BASE], size: [L, 196, BASE], color: look.wood, layer: -2 });
    w.decal([0, -34, 0], [1, 0, 0], [0, -1, 0], (d) => d.line(range(11, (i) => range(9, (k) => [-L / 2 + 3 + ((L - 6) * k) / 8, -86 + i * 17.2 + 5 * (hash(k, i) - 0.5)])), { stroke: shade(look.wood, -0.3), width: 0.8, alpha: 0.4 }), { layer: -1.9 });
    const flown = (q) => clamp((s.t - 0.17 - 0.56 * (q.k / (TOWER.length - 1))) / 0.25);
    const here = Object.fromEntries(LIST.map((n) => [n, V[n]]));
    // the counters. The newest one is always at the bottom, coming up through the bench
    const paint = (n, id) => (n === "fish" && id === MINE ? look.yellow : look[n]);
    const lone = (at, n, id, h = COUNTER) => counter(w, look, { at, color: paint(n, id), h, light: id % 2 ? 0.26 : 0 });
    for (const n of LIST) {
      const v = V[n], N = Math.ceil(v - 0.02), f = Math.min(1, v - N + 1), moves = s.t > 0 && n !== "sun" && n !== "tulip";
      if (!moves) range(N, (i) => lone([X(n), 0, i ? (i - 1 + f) * COUNTER : 0], n, N - 1 - i, i ? COUNTER : COUNTER * f));
    }
    if (s.t > 0) for (const q of TOWER) {
      const k = flown(q), n = Math.round(V[q.n]), z0 = (n - 1 - q.id) * COUNTER, z1 = (10 + q.k) * COUNTER, top = Math.max(z0, z1) + 42;
      if (k > 0.5) { here[q.n]--; here.tulip++; }
      lone([lerp(X(q.n), X("tulip"), phase(k, 0.22, 0.86)), -10 * Math.sin(Math.PI * k), k < 0.6 ? lerp(z0, top, phase(k, 0, 0.5)) : lerp(top, z1, phase(k, 0.68, 1))], q.n, q.id);
    }
    // the candidates, on top of their votes or on the bench beside the tower
    LIST.forEach((n, j) => {
      const q = n === "sun" ? 0 : phase(s.t, 0.01 + 0.03 * j, 0.17 + 0.05 * j), z = V[n] * COUNTER, a = phase(q, 0.12, 0.62);
      candidate(w, look, { name: n, at: [X(n) + STEP[n] * G * a, -86 * a, lerp(z, 0, phase(q, 0.4, 1)) + 34 * Math.sin(Math.PI * Math.min(1, q * 1.1))] });
      if (q > 0.7) w.shadow([X(n) + STEP[n] * G * a + 4, -88, 0], 34, 26, 0.35 * phase(q, 0.7, 1));
    });
    // the counts, painted on the front of the bench, each nudged toward the place below its own pile as the camera turns
    w.decal([0, -132.2, -BASE / 2], [1, 0, 0], [0, 0, -1], (d) => { for (const n of LIST) { const v = Math.round(here[n]); if (v > 0) d.type(String(v), [X(n) - 66 * Math.tan(rad(cam(s, tall).yaw)), 1], 30, { weight: 600, fill: look.paper }); } }, { layer: -1.8 });
    // half of the votes: a string between two posts
    if (s.bar > 0) {
      const e = L / 2 - 20, up = 640 * (1 - phase(s.bar, 0, 1)), z = HALF * COUNTER, y = 46, at = (k) => [lerp(-e, e, k), y, z + up - 7 * Math.sin(Math.PI * k)];
      for (const x of [-e, e]) { w.cylinder({ at: [x, y, up], r: 13, h: 8, color: look.wood }); w.cylinder({ at: [x, y, up + 8], r: 4.5, h: z + 4, color: shade(look.wood, 0.16) }); w.sphere({ at: [x, y, up + z + 12], r: 8, color: look.wood }); }
      w.tube({ points: range(25, (i) => at(i / 24)), r: 1.7, color: look.lead });
      const m = at(tall ? 0.62 : 0.64);
      w.face([[-31, 0], [31, 0], [31, -27], [0, -34], [-31, -27]].map(([a, b]) => add3(m, [a, -2.4, b])), { color: look.paper, layer: 0.1 });
      w.decal(add3(m, [0, -2.6, -15]), [1, 0, 0], [0, 0, -1], (d) => d.type("HALF", [0, 1], 16, { weight: 600, fill: look.lead, track: 1 }), { layer: 0.2 });
    }
    // the yellow ballot, leaning on the drum it helped to raise
    if (s.b > 0) {
      const k = tall ? 0.72 : 0.84, q = phase(s.b, 0, 0.8), at = [X("fish") + G * 0.5 + 220 * (1 - q), -84, 62 * k + (tall ? 900 : 480) * (1 - q)];
      ballot(w, look, { at, k, turn: [["x", 72], ["z", -5 + 40 * (1 - q)]], bend: 0.12 + 0.7 * (1 - q), yellow: true, names: PRINT, marks: [null, "x", null, null, null], head: "VOTE FOR ONE NAME", write: phase(s.b, 0.8, 1), shade: 0.8 });
    }
    w.done();
  },
  notes: {
    answer: "Under plurality voting, each person marks one name and the name with the most votes wins. The winner does not need more than half. When votes against the leader are divided among several other candidates, each of those piles stays small, so the leader's pile can be the tallest even though most people voted for somebody else.",
    meet: [
      ["Taiwan, 2000", "Chen Shui-bian became president with 39.3 percent of the vote. Most of the rest was split between the ruling party's candidate and a man that party had thrown out for running on his own."],
      ["The House of Commons", "Each seat goes to whoever has the most votes in that place. Many British members of Parliament win with less than half."],
      ["Choosing a film with friends", "Three want the comedy, two the thriller, two the western. The comedy wins, though four of the seven asked for something else."],
    ],
    number: ["23.6%", "The share of the vote that made Fidel Ramos president of the Philippines in 1992. About three in four voters had picked somebody else."],
    wrong: ["The winner of an election is the person most people voted for.", "Under plurality voting, the winner is the person with more votes than any other single candidate. With three or more names, that can be far less than half."],
    about: { name: "Plurality voting", wiki: "https://en.wikipedia.org/wiki/Plurality_voting" }, see: ["voting/spoiler-effect", "voting/ranked-choice", "voting/approval-voting"],
  },
};
