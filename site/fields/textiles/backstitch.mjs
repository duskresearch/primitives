import { clamp, dist, lerp, phase } from "../../engine/math.mjs";
import { C, N, PARKED, RIM, block, eye, hoop, rimAt } from "./_backstitch.mjs";

const ALL = [C[0] - RIM - 40, C[1] - RIM - 66, 2 * RIM + 80, 2 * RIM + 110];

export default {
  ask: "How can a single thread sew a line with no gaps in it?",
  opening: { n: N, loose: 0, turn: 0, cut: 0, pitch: 36, q: 10 },
  frame: ALL, tall: ALL,
  title: { set: { loose: 1 }, frame: ALL, tall: [C[0] - 376, C[1] - RIM - 70, 752, 1000], room: [0.35, 0.02, 1.04, 1.03], tallRoom: [0, 0.07, 1, 0.8] },
  beats: [
    { say: "One thread draws the whole snail. Every time it dips under the cloth it should leave a gap, and this line has none.", set: {}, frame: [-330, -98, 262, 164], tall: [-310, -150, 170, 250], at: "br" },
    { say: "Cut the cloth along the line and sew straight ahead: over, under, over, under. Every step underneath leaves a gap on top.", set: { cut: 1, q: -4.72 }, frame: [-262, -84, 262, 130], tall: [-188, -212, 158, 254], tallRoom: [0, 0, 1, 0.83], at: "bl" },
    { say: "So send the needle back. It comes up one step ahead, then goes down where the last stitch began.", set: { cut: 1, q: 5.74 }, frame: [-196, -84, 262, 130], tall: [-154, -212, 158, 254], tallRoom: [0, 0, 1, 0.83], at: "bl" },
    { say: "Underneath, it goes two steps forward for every step back on top.", size: "l", set: { cut: 1, q: 7.32, pitch: -34 }, frame: [-124, -60, 262, 150], tall: [-36, -64, 150, 230], tallRoom: [0, 0.2, 1, 1], at: "tr" },
    { say: "The back carries all the traveling, so the thread lies double there. The front gets only the steps back, end to end, and they make a solid line.", set: { turn: 1 }, frame: [C[0] - RIM - 40, C[1] - 330, 760, 660], tall: [C[0] - RIM - 30, C[1] - RIM - 74, 560, 976], tallRoom: [0, 0.03, 1, 0.86], room: [0.34, 0, 1.04, 1], at: "l" },
  ],
  play: { say: "Sew the snail with the needle. Then turn the hoop over by its rim to see the back.", at: "r", set: { turn: 0, n: 21.75 }, frame: ALL, tall: [C[0] - RIM - 66, C[1] - RIM - 60, 2 * RIM + 132, 2 * RIM + 110], tallRoom: [0, 0.1, 1, 0.84] },
  handles: [
    { key: "n", min: 0.2, max: N - 0.02, label: "Stitches sewn", from: 6, value: (s) => (s.n > N - 0.5 ? "The snail is finished, and its line has no gaps" : `${Math.floor(s.n)} of ${N} stitches sewn`), at: (s) => { const e = eye(s.n), c = Math.cos(angle(s)); return [C[0] + (e[0] - C[0]) * c, e[1]]; }, drag: (p, s) => { const c = Math.cos(angle(s)), q = [C[0] + (p[0] - C[0]) / (Math.abs(c) < 0.2 ? 0.2 * Math.sign(c || 1) : c), p[1]]; let best = s.n, d = Infinity; for (let i = -24; i <= 24; i++) { const n = clamp(s.n + i / 16, 0.2, N - 0.02), e = eye(n), k = dist(e, q) + Math.abs(i) * 0.05; if (k < d) { d = k; best = n; } } return best; } },
    { key: "turn", min: 0, max: 1, label: "Turn the hoop over", from: 6, value: (s) => (s.turn < 0.45 ? "The front: single stitches, end to end" : s.turn > 0.55 ? "The back: the thread lies double all the way" : "The hoop stands on edge"), at: (s) => rimAt(angle(s)), drag: (p) => Math.acos(clamp((p[0] - C[0]) / (RIM + 17), -1, 1)) / Math.PI },
  ],
  draw(g, s, env) {
    const { look } = env, detail = env.tall ? 14 : Math.min(34, env.w / 42), t = s.cut, back = s.turn, was = (v, end) => end + (v - end) / t; // was: where a number stood before this move began, or where it is going
    if (t > 0 && back > 0.3) hoop(g, look, { turn: 180, spin: 180 * (1 - phase(back, 0.3, 1)), n: N, detail }); // from under the cut edge to the whole back
    else if (t > 0 && back > 0) block(g, look, { q: lerp(was(s.q, 10), 10, phase(back, 0, 0.27)), pitch: lerp(was(s.pitch, 36), -90, phase(back, 0, 0.28)), open: 1 - phase(back, 0.04, 0.27), n: N });
    else if (t > 0) { const q = was(s.q, 10); if (t < 0.4) hoop(g, look, { turn: 0, n: N, foot: 10 * (1 - phase(t, 0.02, 0.4)), detail }); else block(g, look, { q: q < 0 ? Math.min(-1e-6, q * phase(t, 0.52, 1)) : q, rise: phase(t, 0.44, 0.56), pitch: lerp(90, s.pitch, phase(t, 0.4, 0.94)), open: phase(t, 0.4, 0.7), n: N }); }
    else hoop(g, look, { turn: s.turn * 180, n: s.loose > 0 ? Math.round(lerp(N, PARKED, phase(s.loose, 0, 0.4))) : s.n, loose: phase(s.loose, 0.4, 1), detail });
  },
  notes: {
    answer: "A thread that only moves forward has to go under the cloth between stitches, and that leaves gaps. In backstitch the needle goes two steps forward underneath and one step back on top. Each stitch ends in the hole where the last one began, so the front shows no gaps. The back carries twice the thread.",
    meet: [
      ["The reverse button on a sewing machine", "It sews back over the first few stitches so the end of a seam can't work loose. People call that backstitching too."],
      ["Cross-stitch pictures", "The colors are crosses, and the thin dark outline around them is usually backstitch."],
      ["The Norman Conquest, sewn in wool", "The Bayeux embroidery, nearly 70 meters long, has letters and outlines in stem stitch, a close cousin. Each stitch steps back too, but lies beside the last one."],
      ["Repairs by hand", "A split seam mended without a machine is best closed with backstitch, the strongest of the basic hand stitches."],
    ],
    number: ["3×", "A line of backstitch uses about three times its own length in thread: one length on the front and two on the back."],
    about: { name: "Backstitch", wiki: "https://en.wikipedia.org/wiki/Backstitch" }, see: ["textiles/running-stitch", "textiles/lockstitch", "bookbinding/kettle-stitch"],
  },
};
const angle = (s) => s.turn * Math.PI;
