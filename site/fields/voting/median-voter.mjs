import { clamp, lerp, part, range, smooth } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { candidate, cast, emblem, sheet } from "./parts.mjs";

// A ruler of closing times. Each voter stands at the hour they want, and each candidate stands at the hour it promises.
const V = [5, 5.5, 6, 6.5, 7, 8.5, 9.3, 10, 10.6], MID = 4, UNIT = 150, TOP = 18, FRONT = -46, BACK = 52, LO = 4.55, HI = 11.45, NEAR = -132, FAR = 104, OPEN = 52, K = 0.68;
const X = (h) => (h - 7) * UNIT, half = (s) => (s.fish + s.sun) / 2;
/** Which way a voter faces: 0 for Fish, 1 for Sun. It turns as the halfway mark passes, and stands edge-on when the two are equally close. */
const leans = (s, v) => { const k = clamp((v - half(s)) / 0.2 + 0.5); return s.fish < s.sun ? k : 1 - k; };
const PEN = { look: {}, px: 1 }; // stands in for the drawing when only a place on the page is needed
const cam = (g, s, tall) => { const yaw = s.yaw - (tall ? s.steep : 0), o = { yaw, pitch: tall ? Math.min(56, s.pitch + Math.abs(s.steep) * 0.3) : s.pitch }, p = space(PEN, o).p([0, FRONT, TOP]); return space(g, { ...o, at: [-p[0], -p[1]] }); };
/** The rectangle that holds these places on the ruler (hours), from this side. */
const around = (from, to, v, tall, pad = [30, 30, 30, 30], z = 118) => { const w = cam(PEN, v, tall), P = [from, to].flatMap((h) => [[NEAR, 0], [FAR, 0], [BACK, z]].map(([y, up]) => w.p([X(h), y, up]))), x = P.map((p) => p[0]), y = P.map((p) => p[1]), a = Math.min(...x) - pad[0], b = Math.min(...y) - pad[1]; return [a, b, Math.max(...x) + pad[2] - a, Math.max(...y) + pad[3] - b]; };
const A = { yaw: 24, pitch: 40, steep: -50 }, B = { yaw: -22, pitch: 36, steep: 52 }, C = { yaw: 7, pitch: 30, steep: 0 }, E = { yaw: 0, pitch: 50, steep: -74 }; // steep: how much further the ruler turns on a phone
const both = (from, to, v, pad) => ({ frame: around(from, to, v, false, pad), tall: around(from, to, v, true, pad) });
/** For somebody who can't see it: the hour, and who has how many votes. */
const tell = (key) => (s) => { const n = V.filter((v) => leans(s, v) < 0.45).length, m = V.filter((v) => leans(s, v) > 0.55).length, q = Math.round(s[key] * 60); return `${Math.floor(q / 60)}:${String(q % 60).padStart(2, "0")}. Fish has ${n} votes and Sun has ${m}${n + m < 9 ? ", and one voter can't decide" : ""}`; };
/** Keep the two from standing on the same spot: whoever is dragged past the other lands on the far side. */
const apart = (h, other) => (Math.abs(h - other) >= 0.6 ? h : h < other ? (other - 0.6 >= 5 ? other - 0.6 : other + 0.6) : other + 0.6 <= 11 ? other + 0.6 : other - 0.6);
const grip = (key, z) => (s, env) => cam(PEN, s, env.tall).p([X(s[key]), BACK, TOP + z]);
const slide = (key, other, z) => (p, s, env) => { const w = cam(PEN, s, env.tall), a = w.p([X(5), BACK, TOP + z]), b = w.p([X(11), BACK, TOP + z]), d = [b[0] - a[0], b[1] - a[1]]; return apart(clamp(5 + (6 * ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1])) / (d[0] ** 2 + d[1] ** 2), 5, 11), s[other]); };

export default {
  ask: "Why do rival politicians end up sounding alike?",
  opening: { fish: 6, sun: 10, run: 1, ...A },
  ...both(LO, HI, A),
  title: { set: { fish: 6.6, sun: 7.4, ...C }, frame: [-168, -135, 296, 210], tall: [-115, -218, 224, 312], at: "bl" },
  beats: [
    { say: "A town votes on when its park should close. Each of the nine voters stands at the hour they like best.", at: "tl", room: [0, 0.1, 1, 1], set: { run: 0 }, ...both(LO, HI, A) },
    { say: "Fish promises 6 o'clock and Sun promises 10. Every voter turns to the closer one. The dark bar marks the point halfway between them.", at: "tl", room: [0, 0.1, 1, 1], set: {}, ...both(LO, HI, A) },
    { say: "Sun steps toward the middle. The bar slides too, past the yellow voter, who turns around.", at: "bl", set: { sun: 7.8, ...C }, frame: [-170, -150, 350, 235], tall: [-74, -212, 218, 310] },
    { say: "The voters at the far end stay with Sun. They may grumble, but Fish is even farther away.", at: "bl", set: { sun: 7.8, ...B }, ...both(8.3, 11.3, B, [10, 40, 0, 30]) },
    { say: "Fish steps in as well, and the yellow voter turns back.", at: "tr", room: [0, 0.1, 1, 1], set: { fish: 6.6, sun: 7.8, ...B }, ...both(LO, HI, B) },
    { say: "They stop side by side, with the yellow voter right between them.", size: "l", at: "bl", set: { fish: 6.6, sun: 7.4, yaw: 0, pitch: 34, steep: 0 }, frame: [-150, -150, 300, 226], tall: [-115, -218, 224, 312] },
    { say: "Four voters stand on one side of yellow and four on the other. The one in the middle of the line is called the median voter.", at: "tl", set: { fish: 6.6, sun: 7.4, ...E }, ...both(LO, HI, E) },
    { say: "Whoever wins the median voter also wins everyone on one side. That makes five votes of nine. Both need that one voter, and they end up making nearly the same promise.", at: "tr", room: [0, 0.14, 1, 1], set: { fish: 6.5, sun: 7.3, ...B }, ...both(LO, 9.6, B) },
  ],
  play: { say: "Sun stands with the median voter. Slide Fish along the ruler and try to win five. Then move Sun away and try again.", at: "tl", room: [0, 0.1, 1, 1], set: { fish: 5.5, sun: 7, ...A }, ...both(LO, HI, A) },
  handles: [{ key: "fish", min: 5, max: 11, label: "The hour Fish promises", from: 9, value: tell("fish"), asHand: true, at: grip("fish", 62), drag: slide("fish", "sun", 62) }, { key: "sun", min: 5, max: 11, label: "The hour Sun promises", from: 9, value: tell("sun"), asHand: true, at: grip("sun", 60), drag: slide("sun", "fish", 60) }],
  draw(g, s, env) {
    const { look } = env, w = cam(g, s, env.tall), run = s.run, h = half(s), x0 = X(LO), x1 = X(HI), wood = mix(look.wood, look.paper, 0.42);
    const face = env.tall ? s.steep : 0, come = smooth(part(run, 0, 0.55)), front = smooth(part(run, 0.45, 1)); // candidates walk on from the two ends, then their color runs out along the ruler
    const spot = { fish: lerp(LO - 5.5, s.fish, come), sun: lerp(HI + 5.5, s.sun, come) };
    // the ruler
    cast(w, look, [[x0, NEAR, TOP], [x1, NEAR, TOP], [x1, FAR, TOP], [x0, FAR, TOP]], { on: 0, strength: 1.3, layer: -1 });
    w.box({ at: [(x0 + x1) / 2, (NEAR + FAR) / 2, 0], size: [x1 - x0, FAR - NEAR, TOP], color: wood, layer: -0.6 });
    const lane = [-84, FAR - 8], strip = (a, b, c) => b > a + 0.01 && w.face([[a, lane[0], TOP], [b, lane[0], TOP], [b, lane[1], TOP], [a, lane[1], TOP]], { fill: mix(wood, look[c], 0.66), edge: null, layer: -0.5 });
    const lo = s.fish < s.sun ? "fish" : "sun", hi = lo === "fish" ? "sun" : "fish", m = X(h), a0 = x0 + 8, a1 = x1 - 8;
    if (front > 0) { strip(lerp(X(s[lo]), a0, front), lerp(X(s[lo]), m, front), lo); strip(lerp(X(s[hi]), m, front), lerp(X(s[hi]), a1, front), hi); }
    w.decal([0, 0, TOP], [1, 0, 0], [0, -1, 0], (f) => {
      f.line([[[x0 + 8, 84], [x1 - 8, 84]], [[x0 + 8, 8 - FAR], [x1 - 8, 8 - FAR]]], { stroke: shade(wood, -0.35), thick: 1.4 });
      for (let i = 0; i < 7; i++) f.line(range(24, (k) => [lerp(x0 + 6, x1 - 6, k / 23), 90 + i * 6 + Math.sin(k * 0.9 + i * 2) * 1.6]), { stroke: shade(wood, -0.22), width: 0.8, alpha: 0.4 });
      f.line(range(61, (i) => [[X(5 + i / 10), 132], [X(5 + i / 10), 132 - (i % 10 ? (i % 5 ? 9 : 15) : 22)]]), { stroke: look.edge, thick: 1.5, cap: "butt" });
      for (let i = 5; i <= 11; i++) f.type(String(i), [X(i) + 17 * Math.cos((face * Math.PI) / 90), 107], 25, { weight: 600, fill: look.edge, rot: (-face * Math.PI) / 180 });
    }, { layer: -0.45 });
    // the halfway mark
    const bar = smooth(part(run, 0.7, 1)); if (bar > 0) w.box({ at: [m, (lane[0] + lane[1]) / 2, TOP + 700 * (1 - bar) ** 2], size: [8, lane[1] - lane[0] + 10, 8], color: look.lead, layer: bar < 1 ? 2 : -0.3 });
    for (const n of ["fish", "sun"]) if (come > 0) { const x = X(spot[n]), d = Math.abs(spot.fish - spot.sun), hop = n === "fish" && d < 0.6 ? 150 * Math.cos((Math.PI * d) / 1.2) ** 2 : 0, step = Math.sin(spot[n] * 10 * Math.PI) * 2.6; w.shadow([x + 9, BACK - 3, TOP], 40, 32, 0.42); candidate(w, look, { name: n, at: [x, BACK, TOP + hop], turn: [["y", step], ["z", face]] }); }
    // the voters: Fish is printed on one slope of each tent and Sun on the other
    V.forEach((v, i) => {
      const k = smooth(leans(s, v)), at = X(v), yellow = i === MID, paper = yellow ? look.yellow : look.paper, mine = v < h ? X(s[lo]) : X(s[hi]), end = v < h ? (at < mine ? a0 : m) : at > mine ? a1 : m;
      const seen = clamp((front * (Math.abs(end - mine) + 90) - Math.abs(at - mine) - 6) / 70); // printed as the color runs past
      const back = (f, tone, side) => { const n = side ? "sun" : "fish"; if (seen <= 0) return; const draw = () => emblem(f, look, n, [0, 34], 25, { color: tone(look[n]), cut: tone(paper) }); seen < 1 ? f.with({ clip: [[-30, 0], [-30 + 60 * seen, 0], [-30 + 60 * seen, 66], [-30, 66]] }, draw) : draw(); };
      sheet(w, look, { at: [at, FRONT, TOP + 66 * K * Math.sin((OPEN * Math.PI) / 180)], k: K, turn: [["x", 180], ["z", face - 180 * k]], anchor: "mid", n: 2, bend: (t) => ((t < 0.5 ? -1 : 1) * OPEN * Math.PI) / 180, floor: TOP, shade: 1, paper, back });
    });
    w.done();
  },
  notes: {
    answer: "Because each one is after the voter in the middle. If people pick whoever stands closer to their own view, the candidate nearest the middle voter also wins everyone on one side, and that is more than half. A candidate who stays far away loses, so both move in and their promises grow alike.",
    meet: [["Gas stations", "Two often stand at the same crossroads. The economist Harold Hotelling explained in 1929 why rival shops crowd together, and saw that political parties do it too."], ["Ice cream on a beach", "Two carts would serve everyone with the shortest walks if they stood far apart. Each can win customers by moving in, so they end up back to back in the middle."], ["A vote with friends", "If five friends vote on what to spend on dinner, the third-highest budget beats any other amount, one against one."], ["Where it breaks", "Real parties often stay apart. Some voters stay home when nobody is near them, a third party can step in, and many choices don't fit on one line."]],
    number: ["5 of 9", "The least Sun can get while standing with the median voter, wherever Fish goes."],
    wrong: ["The average voter decides an election.", "The nine hours on this page average 7:36, but the vote to win belongs to the person in the middle of the line, at 7. Move the last voter to midnight and the average shifts. The median voter stays the same."],
    about: { name: "Median voter theorem", wiki: "https://en.wikipedia.org/wiki/Median_voter_theorem" }, see: ["statistics/mean-and-median", "economics/prisoners-dilemma", "voting/condorcet-paradox"],
  },
};
