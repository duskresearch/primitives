// A frame with a brass screen, cut in half toward us, over a tub of cloudy water. What lies on the screen and what falls from it come from the same row of numbers.
import { lerp, phase } from "../../engine/math.mjs";
import { mix } from "../../engine/color.mjs";
import { hand } from "./parts.mjs";
import { DEEP, HOLE, PANE, PILE, POOL, RISE, TOP, adrift, cloud, ending, felt, finger, float, floatAt, floatTo, follow, frame, held, mat, now, pane, pile, rain, screen, sheet, show, stream, taken, tub, under, water } from "./_papermaking.mjs";

const TIP = 0.96, MID = (HOLE[0] + HOLE[1]) / 2;
/** What the frame holds, seen from its cut side: the mat, the water over it, and the fibers on their way down. */
function fill(g, look, S, s, view, t, milk, a) {
  const D = [172, -57], lv = S.level, low = Math.min(0, POOL - s.down), wet = a * (1 - phase(S.T, 0.93, 1));
  g.with({ clip: [[-800, -900], [800, -900], [800, 40], [-800, 40]] }, () => {
    felt(g, look, S, held([0, 0]), a * phase(S.mean, 0, 1));
    if (wet > 0 && lv < low) g.poly([[-800, lv], [800, lv], [800 + D[0], lv + D[1]], [-800 + D[0], lv + D[1]]], { fill: g.linear([0, lv], [0, lv + D[1]], [[0, mix(look.cream, look.water, 0.1 + 0.08 * (1 - milk))], [1, mix(look.cream, look.water, 0.24)]]), alpha: wet }).poly([[-800, lv], [800, lv], [800, low], [-800, low]], { fill: cloud(g, look, -DEEP - 20, 90, milk), alpha: wet }).line([[-800, lv], [800, lv]], { stroke: look.spark, width: 2, alpha: wet });
    if (s.lines > 0) stream(g, look, S, view, t, s.lines);
    g.with({ alpha: a }, () => mat(g, look, S, view, { t, show: 1 - 0.8 * milk, milk }));
  });
}
/** The papermaker's hand, halfway along the side of the frame. It turns over with it. low: 0 holds the rim, 1 the frame under it. */
const grip = (g, look, X, low = 0) => { const p = X.to([lerp(-842, -872, low), lerp(-DEEP - 26, 36, low)]); hand(g, look, { at: [p[0] + X.D[0] * 0.34, p[1] + X.D[1] * 0.34], scale: 2.15, rot: X.rot + 0.08, flip: true, sleeve: 420 }); };
const side = (env) => (env.tall ? -105 : -215);
/** What the last screen shows now, in words. */
function said(s, env) {
  const S = now(s, env), p = Math.round(S.T * 100);
  if (!S.on) return `${p > 99 ? "No water is left above the sheet" : `${p} percent of the water has run out`}. ${S.bare > 1 ? "There is still a gap under the finger" : "The sheet has no hole"}`;
  if (S.deep < 1) return S.deep > 0 ? "The finger pushes through the wet sheet" : "The finger comes down";
  if (S.T >= 1) return ending(s, env).said;
  return S.bare > 1 ? (S.T > 0.95 ? "The last of the water runs out, and the hole is still open" : "Water runs through the hole and carries fibers into it") : "Fibers reach all the way across the hole";
}
export default {
  ask: "How does cloudy water turn into an even sheet of paper?",
  live: true, still: 0.4, even: true,
  // T: how much of the water has run out. down and tip: where the frame is. full: 1 when it holds water. shake: runs from 0 to 1 while the frame is shaken. knot: 1 while one clump in the water is still tangled. poked: 1 from a press until the reader leaves the last screen. couch: the frame turns over onto the felts. up: the dry sheet rises to the window; a tub for the last screen then stands where the felts were
  opening: { T: 0.16, down: 0, tip: 0, full: 1, shake: 0, lines: 0, couch: 0, up: 0, dark: 0, knot: 0, play: 0, poked: 0 },
  frame: [-430, -230, 860, 540], tall: [-270, -300, 540, 700],
  title: { set: {}, frame: [-1040, -460, 1930, 1206], tall: [-300, -330, 640, 1180], room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1], at: "br", on: "cream" },
  beats: [
    { say: "A screen in a wooden frame dips into a tub of cloudy water.", set: { T: 0, down: 640, tip: TIP, full: 0 }, frame: [-1150, -520, 2300, 1300], tall: [-1110, -480, 1250, 1900], at: "tl" },
    { say: "The cloud is wood, pulled apart into fibers. (They are drawn far too big.) A liter of this mixture holds about enough fiber for one or two sheets of printer paper.", set: { T: 0, down: 1080, dark: 1, knot: 1 }, frame: [-300, 385, 520, 325], tall: [-130, 385, 250, 420], at: "bl", flood: "night" },
    { say: "Lift the screen, and the water runs out through it. Many fibers land across several wires and stay there.", set: { T: 0.07, dark: 1, knot: 1 }, frame: [-430, -240, 860, 540], tall: [-190, -240, 360, 620], at: "bl", flood: "night" },
    { say: "A quick shake pulls this clump apart. Another has already landed in a heap, and beside it is a gap.", set: { T: 0.16, shake: 1, dark: 1 }, frame: [-250, -120, 440, 275], tall: [-160, -190, 290, 500], at: "bl", flood: "night" },
    { say: "Water can hardly get through the heap. Through the gap, it pours.", set: { T: 0.16, shake: 1, dark: 1 }, frame: [-400, -100, 760, 475], tall: [-195, -110, 370, 600], at: "bl", flood: "night" },
    { say: "And the water carries fibers with it, so the gap gets the most.", set: { T: 0.19, shake: 1, lines: 1, dark: 1 }, frame: [-290, -190, 560, 350], tall: [-170, -195, 310, 520], at: "bl", flood: "night" },
    { say: "The water mends the sheet on its way out.", size: "l", set: { T: 0.62, shake: 1 }, frame: [-1040, -460, 1930, 1206], tall: [-400, -330, 800, 1240], room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1], at: "bc", on: "cream" },
    { say: "Turn the screen over onto a damp piece of felt. Lift it away, and the wet sheet stays behind. Pressing and drying bring the fibers together.", set: { T: 1, shake: 1, couch: 1 }, frame: [PILE - 960, -760, 2080, 1420], tall: [PILE - 960, -780, 1050, 1720], at: "l" },
    { say: "A shake pulls the worst clumps apart. The water does the fine work: it runs fastest where the fibers lie thin and leaves the most there, until the sheet is nearly even.", set: { T: 0.3, shake: 1, couch: 1, up: 1, dark: 1 }, frame: [PILE - 1180, PANE[1] - 860, 2360, 1720], tall: [PILE - 1010, PANE[1] - RISE - 860, 1180, 1760], at: "r", flood: "night" },
  ],
  play: { say: "Poke a hole and see it close. Drag the red float down to let more water out, and poke again. How late can you leave it?", set: { play: 1 }, frame: [PILE - 370, -330, 740, 500], tall: [PILE - 150, -330, 380, 620], at: "bl", flood: "night" },
  handles: [{ key: "T", min: 0.2, max: 1, label: "How much water runs out before the poke", from: 10, value: said, grab: taken, drag: (p) => floatTo(p[1]), at: (s, env) => [PILE + side(env), floatAt(now(s, env).T)] }],
  buttons: [{ name: "poke", label: "Poke a hole", from: 10, lasts: 5.4, set: { poked: 1 } }], // the mark goes back when the reader leaves, as the poke does, and with it the page takes back what it told
  thumb: 0, strip: [1, 5, 7, 9],
  draw(g, s, env) {
    follow(s, env); const { look, view, tall } = env, t = env.t ?? 0, wide = Math.min(view[2] - view[0], (view[3] - view[1]) * (tall ? 9 : 1.6)), milk = tall ? phase(wide, 440, 620) : phase(wide, 900, 1500), c = s.couch, S = now(c > 0 && !s.up ? { ...s, T: Math.max(s.T, lerp(0.62, 1, phase(c, 0, 0.1))) } : s, env), last = s.up >= 1, x0 = last ? PILE : -1000 * phase(c, 0.25, 0.85), home = c < 0.1 || last, Y = PANE[1] - (tall ? RISE : 0);
    if (env.since?.beat !== undefined) show(S); g.flood(mix(look.ground, look.night, s.dark));
    if (view[0] < x0 + 1400) g.with({ at: [x0, 0] }, () => {
      const at = [34 * Math.sin(s.shake * Math.PI * 4) * Math.sin(s.shake * Math.PI), s.down], here = [view[0] - x0, view[1], view[2] - x0, view[3]], v = [here[0] - at[0], view[1] - at[1], here[2] - at[0], view[3] - at[1]], u = s.tip / TIP, a = s.full * (1 - phase(u, 0.04, 0.4));
      tub(g, look, here, milk); water(g, look, milk);
      if (home) { const X = held(at, { tip: TIP * phase(u, 0.3, 1) }); frame(g, look, X, 0, null, a < 1 || s.down > 200); if (!last) grip(g, look, X); }
      if (s.down > 0) water(g, look, milk, lerp(1, 0.8, milk) * phase(s.down, 0, 60)); if (s.down > 306) under(g, look, milk, 1 - phase(u, 0, 0.3)); if (milk < 1) adrift(g, look, here, t, (1 - milk) * phase(view[3], 380, 640));
      if (home) g.with({ at }, () => { if (a > 0) { fill(g, look, S, s, v, t, milk, a); rain(g, look, S, v, { t, a, bottom: POOL - s.down }); } if (u < 0.3) screen(g, look, v); });
      if (s.play > 0.6) { float(g, look, [side(env), floatAt(S.T)], S.T); finger(g, look, MID, lerp(-1200, S.tip, phase(s.play, 0.6, 1))); }
      if (S.done > 0) g.label(ending(s, env).word, [MID, 40], { anchor: "middle", size: 21, serif: true, italic: true, color: look.cream, alpha: S.done });
    });
    if (c > 0 && view[2] > PILE - 1300) { if (s.up > 0) pane(g, look, s.up, Y); if (!last) pile(g, look); }
    if (c >= 0.1 && s.up < 1 || s.up > 0) {
      const wet = now({ ...s, T: 1, play: 0 }), e = phase(c, 0.14, 0.76), off = phase(c, 0.8, 1), rot = Math.PI * phase(c, 0.24, 0.74) + 0.16 * off, flat = lerp(1, 0.3, phase(c, 0.7, 0.8)), away = phase(s.up, 0, 0.6), X = held([PILE * e + 60 * off + 3000 * away, lerp(0, TOP - 26, e) - 420 * Math.sin(Math.PI * e) - 420 * off - 900 * away], { rot, high: phase(c, 0.12, 0.75) });
      const lay = (at, turn) => g.with({ at, rot: turn, scale: [1, flat] }, () => mat(g, look, wet, [-900, 0, 900, 0], { milk: 1 }));
      if (off > 0) { sheet(g, look, s.up, Y); if (s.up < 0.2) g.with({ alpha: 1 - phase(s.up, 0, 0.2) }, () => lay([PILE, TOP - 26], Math.PI)); }
      if (away < 1) { frame(g, look, X, phase(c, 0.1, 0.24), () => { if (off === 0) felt(g, look, wet, X); }); if (off === 0) lay(X.at, rot); screen(g, look, [-900, 0, 900, 0], { at: X.at, rot }); grip(g, look, X, phase(c, 0.1, 0.24)); }
      if (s.up > 0.5) { const k = 1 - phase(s.up, 0.5, 1); hand(g, look, { at: [PILE - 785 - 1700 * k, Y - 300 + 500 * k], scale: 3, rot: 0.3, flip: true, sleeve: 420 }); }
    }
  },
  notes: {
    answer: "Papermaking starts with fibers, in this example from wood, in a great deal of water. A screen lets the water out and holds the fibers back. Water runs fastest where few fibers lie, and brings more of them there, so thin places fill up first. Paper researchers call it healing. Pressed and dried, the nearly even sheet is paper.",
    meet: [
      ["A sheet held up to a window", "Dark patches can form where fibers clump together in the water."],
      ["Watermarks", "A wire sewn onto the screen takes up room, so fewer fibers settle there. The sheet is thinner along it and lets more light through."],
      ["A paper mill", "Machines pour the pulp onto a moving screen. What arrives is usually more than 99 percent water. What leaves the screen is about 75 percent."],
    ],
    number: ["99%", "of what was in the tub was water at Hayle Mill in England, where paper was made by hand. The press got that down to about half.", "Papermaking by hand at Hayle Mill, 1976"],
    about: { name: "Papermaking", wiki: "https://en.wikipedia.org/wiki/Papermaking" }, see: ["materials/paper", "bookbinding/paper-grain", "textiles/felting", "electricity/resistance"],
  },
};
