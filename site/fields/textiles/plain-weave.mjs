// Plain weave: what holds cloth together. Every thread is solved in space (_plain-weave.mjs); the last picture is a sail (_plain-weave-sail.mjs).
import { lerp, phase } from "../../engine/math.mjs";
import { along, bolt, cloth3, flat, head, pinch, tip } from "./_plain-weave.mjs";
import { K, boat } from "./_plain-weave-sail.mjs";

const PULLED = 6, SAIL = 7, HANDS = 8; // the screens on either side of the long zoom
/** A phone looks down a little more steeply and turns the cloth, so it fills a tall page. */
const seen = (s, env) => (env.tall ? { ...s, yaw: s.yaw + s.turn, pitch: s.pitch + s.rise } : s);
/** The camera moves in a straight line while it zooms, which would carry the cloth off the page and back. This much of a shift keeps it in sight: near the middle on the way out, clear of the words on the way back. */
function drift(page, s, env) {
  if (s.sail <= 0 || s.sail >= 1) return [0, 0];
  const { w, h, tall } = env, view = (n) => { const b = n === HANDS ? page.play : page.beats[n - 1], [x, y, fw, fh] = tall ? b.tall : b.frame, r = tall ? b.tallRoom : b.room, k = Math.min(((r[2] - r[0]) * w) / fw, ((r[3] - r[1]) * h) / fh); return { k, c: [x + fw / 2 + (w * (1 - r[0] - r[2])) / 2 / k, y + fh / 2 + (h * (1 - r[1] - r[3])) / 2 / k] }; };
  const a = view(s.back > 0 ? HANDS : PULLED), b = view(SAIL), k = Math.exp(lerp(Math.log(a.k), Math.log(b.k), s.sail));
  const back = s.back > 0, want = tall ? (back ? [0, -0.12 * h] : [0, -0.05 * h]) : back ? [0.17 * w, 0] : [0, 0.02 * h], hold = phase(s.sail, 0, 0.18) * (1 - phase(s.sail, 0.3, 0.78));
  return [0, 1].map((i) => { const C = lerp(a.c[i] * a.k, b.c[i] * b.k, s.sail) / k; return lerp(a.c[i], b.c[i], s.sail) - C + (hold * (want[i] + C * k)) / k; });
}
const sized = (v) => v.map((n) => n * K);

export default {
  ask: "What holds cloth together, if nothing is glued or tied?",
  even: true, // drift() does the steering during the long zoom
  // laid: one layer on top of the other. same: every row takes the same path. wavy: how much of the bending the rows do. others: the other rows are there
  opening: { laid: 0, lift: 0, same: 0, open: 0, wavy: 0.5, others: 1, pull: 0, tail: 0, yaw: -34, pitch: 38, turn: 0, rise: 0, squeeze: 0, sail: 0, back: 0 },
  frame: [-170, -130, 340, 260], tall: [-90, -150, 180, 300],
  title: { set: { yaw: -34, pitch: 36, tail: 190 }, frame: [-110, -96, 260, 190], tall: [-90, -150, 180, 300] },
  beats: [
    { say: "Lay threads side by side, then lay more across them. It looks like cloth, but the top half lifts right off.", at: "bl", room: [0.33, 0.03, 0.98, 0.97], set: { laid: 1, lift: 60, yaw: -38, pitch: 30, rise: 16 }, frame: [-205, -182, 459, 320], tall: [-150, -220, 300, 440] },
    { say: "Take one blue thread over a white one, under the next, over, under, all the way across. Now it can't lift off.", at: "bl", set: { same: 1, others: 0, wavy: 0.72, yaw: -20, pitch: 34, turn: -24, rise: 6 }, frame: [-110, -67, 220, 150], tall: [-64, -105, 128, 210] },
    { say: "Give every row the same path and it falls apart again. Half the white threads end up on top, half underneath, and the rows lie loose between them.", at: "br", room: [0.02, 0.02, 0.68, 0.9], set: { same: 1, wavy: 0, open: 34, pull: 60, tail: 60, yaw: -58, pitch: 22, turn: -10, rise: 14 }, frame: [-200, -158, 400, 316], tall: [-150, -190, 300, 400] },
    { say: "So every other row does the opposite.", size: "l", at: "tl", set: { yaw: -66, pitch: 18 }, frame: [-116, -58, 232, 120], tall: [-70, -90, 140, 190], room: [0, 0.27, 1, 1], tallRoom: [0, 0.24, 1, 1] },
    { say: "From the edge, each white thread bends over one row and under the next. The one behind it does the reverse. Between them they pinch every row from above and below.", at: "tl", set: { yaw: -90, pitch: 0, squeeze: 1 }, frame: [-64.3, -35.7, 102.9, 64.3], tall: [-24, -32, 48, 64], room: [0, 0, 1, 1], tallRoom: [0, 0.27, 1, 1] },
    { say: "The blue thread holds. Pull it, and every white thread it bends around rubs on it and takes a share of the pull.", at: "bl", set: { yaw: -90, pitch: 62, pull: 160, tail: 260 }, frame: [-260, 0, 400, 250], tall: [-90, -30, 180, 300], room: [0, 0, 1, 1], tallRoom: [0, 0.06, 1, 0.8] },
    { say: "Nothing is tied. Each thread is held because its neighbors go the other way. The harder the wind pulls on a sail, the harder they pinch.", at: "l", set: { yaw: -90, pitch: 90, sail: 1 }, frame: sized([-323, -455, 760, 946]), tall: sized([-290, -445, 672, 1003]), room: [0.34, 0, 1, 1], tallRoom: [0, 0.05, 1, 0.74] },
  ],
  play: { say: "Pull the blue thread. Then give every row the same path, and pull again.", at: "l", set: { yaw: -64, pitch: 42, turn: -14, rise: 8, tail: 60, pull: 20, sail: 0, back: 1 }, frame: [-212, -160, 424, 400], tall: [-128, -148, 256, 350], room: [0.36, 0.06, 0.97, 0.94], tallRoom: [0.05, 0.08, 0.95, 0.64] },
  handles: [{ key: "pull", min: 0, max: 120, label: "Pull the blue thread", from: HANDS, value: (s) => (s.same > 0.5 ? (s.pull > 60 ? "The blue thread slides out. Nothing holds it" : "The blue thread lies loose between two layers") : s.pull < 15 ? "The blue thread hangs loose" : "The blue thread holds. Every white thread it bends around takes a share of the pull"), at: (s, env) => tip(seen(s, env)),
    drag: (p, s, env) => { const v = seen(s, env), a = tip({ ...v, pull: 30, same: 1 }), d = along(v); return 30 + ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / (d[0] * d[0] + d[1] * d[1]); } }],
  choices: true, buttons: [
    { name: "same", label: "Every row the same path", from: HANDS, set: { same: 1, wavy: 0, open: 12 }, says: "The cloth comes apart. Half the white threads lie on top, half underneath, and the rows are loose between them" },
    { name: "turns", label: "Every other row opposite", from: HANDS, set: { same: 0, wavy: 0.5, open: 0 }, says: "The rows are woven again, and the white threads pinch every one of them" },
  ],
  thumb: 0, strip: [1, 3, 5, 6],
  draw(g, s, env) {
    const L = env.look, over = phase(s.sail, 0, 0.17), v = seen({ ...s, rise: s.rise * (1 - over), pitch: lerp(s.pitch, 90, over) }, env), out = phase(s.sail, 0, 0.14), calm = { ...v, pull: s.pull * (1 - out), tail: s.tail * (1 - out) }, d = drift(this, s, env), was = g.env;
    g.env = { ...env, view: env.view.map((n, i) => n - d[i % 2]) };
    g.with({ at: d }, () => {
      if (s.sail > 0.4) flat(g, v, () => g.with({ scale: K }, () => boat(g, L)));
      const grow = 2600 * phase(s.sail, 0.2, s.back > 0 ? 0.42 : 0.36) ** 2; // from here the cloth goes on past the threads drawn one by one
      if (s.sail < 0.2) { cloth3(g, L, calm, { dim: 1 - phase(s.sail, 0.08, 0.17) }); head(g, L, calm); }
      bolt(g, L, v, grow, s.sail < 0.2 ? 0 : 1 - phase(g.px, 2.4, 4.6));
      pinch(g, L, v, phase(s.squeeze, 0.75, 1));
    });
    g.env = was;
  },
  notes: {
    answer: "Crossing. Each thread goes over one thread and under the next, and its neighbors do the opposite. So every thread is bent around the ones that cross it, and pinched from above and below. Pull on one and it rubs at every crossing, so the pull is shared out among them. The harder you pull, the harder the threads pinch.",
    meet: [
      ["A bedsheet", "Percale sheets are plain weave. Hold a phone camera close and zoom in: the crossings make a tiny checkerboard."],
      ["A frayed edge", "The last thread at a cut edge has a neighbor on one side only, so it slips out. That is why cloth frays, and why a hem is folded over."],
      ["A cherry pie", "A woven lattice crust is strips of dough, over one and under one. Lay the strips without weaving them and the top ones lift off."],
      ["A navy sail", "By a British law of 1875, canvas with a wavy blue line in it belonged to the Crown. Stolen sailcloth gave itself away."],
    ],
    number: ["1,550", "crossings in one square centimeter of a bedsheet with a thread count of 200, if half the threads run each way."],
    wrong: ["Something must join the threads where they cross.", "Nothing does. You can pull a thread out of the edge of a cloth and it comes away whole. They hold by bending around each other and rubbing."],
    about: { name: "Plain weave", wiki: "https://en.wikipedia.org/wiki/Plain_weave" },
    see: ["textiles/heddle", "mechanics/capstan", "architecture/arch", "flight/points-of-sail"],
  },
};
