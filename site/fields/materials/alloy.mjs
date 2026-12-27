import { TAU, add, clamp, hash, lerp, phase, range, smooth, spread } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { ball, force } from "./parts.mjs";
import { A, B, HI, TINS, X0, axe, crucible, drawRows, lattice, log, stopAt } from "./_alloy.mjs";

const K = 0.012, SOFT = [-318, -58], HARD = [262, -58], TURN = -0.4, inside = (c, x, y, w, h) => [c[0] + x * K, c[1] + y * K, w * K, h * K]; // each blade has its own atoms inside it
const POT = [-28, -40]; // where the copper is melted: the axes make way, one to each side
const START = X0 - 7 * B, RUN = -2 * X0 + 14 * B, STUCK = stopAt(TINS.length), FULL = TINS.length;
const PLUNGE = (n) => -498 + n * 27; // the tube of tin atoms above the rows: where its plunger stands with n of ten pushed out

export default {
  ask: "How can two soft metals make a hard one?",
  opening: { soft: 0, hard: 0, tin: 1, push: 0, tube: 0, melt: 0 },
  frame: [-700, -430, 1400, 875], tall: [-560, -420, 700, 900],
  title: { at: "tl", room: [0, 0, 1, 1], tallRoom: [0, 0.2, 1, 1], frame: [-800, -590, 1400, 875], tall: [-560, -370, 560, 690] },
  beats: [
    { say: "Two axes have hit two logs. The copper one has folded its edge. The bronze one is still sharp, and its cut goes deep.", set: {}, frame: [-470, -200, 940, 440], tall: [-426, -250, 806, 640], at: "bc" },
    { say: "Inside the copper, atoms sit in smooth rows, drawn here far too big. A push starts a wrinkle in them, and it runs right through.", set: { soft: 0.56, push: 1 }, frame: inside(SOFT, -560, -200, 700, 437), tall: inside(SOFT, -70, -200, 280, 400), at: "bl", room: [0, 0, 1, 1] },
    { say: "Behind it, the rows have moved over. More wrinkles follow with little to stop them, and that is how the edge folds.", set: { soft: 3, push: 1 }, frame: inside(SOFT, 26, -215, 760, 430), tall: inside(SOFT, 240, -200, 280, 400), at: "r", room: [0, 0, 1, 1] },
    { say: "Bronze is the same copper with a little tin melted into it. Tin is softer still.", set: { soft: 3, melt: 1 }, frame: [POT[0] - 300, POT[1] - 300, 600, 600], tall: [POT[0] - 235, POT[1] - 380, 470, 700], at: "l", room: [0, 0, 1, 1] },
    { say: "Every tin atom\nmakes a bump.", size: "l", set: { soft: 3 }, frame: inside(HARD, -664, -205, 700, 437), tall: inside(HARD, -160, -200, 290, 400), at: "l", room: [0, 0, 1, 1] },
    { say: "Tin atoms are about a fifth wider than copper atoms, and drawn a little wider still. The wrinkle comes to a place where the rows don't fit, and it stops.", set: { soft: 3, hard: 1, push: 1 }, frame: inside(HARD, STUCK - 190, -120, 380, 235), tall: inside(HARD, STUCK - 110, -120, 230, 280), at: "bl", room: [0, 0, 1, 1] },
    { say: "About one atom in 15 is tin, so a wrinkle rarely gets far. Copper bends because its rows are smooth. Bronze holds its edge because they are bumpy.", set: { soft: 3, hard: 1 }, frame: [HARD[0] - 420, HARD[1] - 170, 760, 420], tall: [HARD[0] - 190, HARD[1] - 200, 420, 520], at: "l", room: [0, 0, 1, 1] },
  ],
  play: { say: "Press tin into the copper, one atom at a time, and push the rows after each. Find how few it takes to stop them.", set: { soft: 3, tube: 1, push: 1 }, frame: inside(HARD, -440, -585, 880, 790), tall: inside(HARD, -432, -600, 892, 840), at: "l" },
  handles: [{ key: "tin", min: 0, max: 10, step: 1, glide: true, label: "Number of tin atoms", from: 8, value: (s) => `${Math.round(s.tin)} tin ${Math.round(s.tin) === 1 ? "atom" : "atoms"} in the copper`, at: (s) => inside(HARD, 250, PLUNGE(s.tin) - 22, 0, 0).slice(0, 2), drag: (p) => ((p[1] - HARD[1]) / K + 22 + 498) / 27 }],
  buttons: [{ name: "push", label: "Push the rows", from: 8, lasts: 2.6, says: (s) => (stopAt(Math.round(s.tin)) === null ? "The wrinkle runs right through, and the top rows move over by one atom" : "The wrinkle stops at the tin, and the rows stay where they are") }],
  draw(g, s, env) {
    const { look, view } = env, w = view[2] - view[0], seen = clamp(Math.log(90 / w) / Math.log(90 / 22));
    g.flood(look.ground);
    if (seen < 1) g.with({ alpha: 1 - seen }, () => {
      const a = -1.95, r = 205, part = 1050 * phase(s.melt, 0.64, 1); for (const [c, deep, seed, soft] of [[add(SOFT, [-part, 0]), 26, 3, true], [add(HARD, [part, 0]), 122, 8, false]]) { const top = add(c, [Math.sin(-TURN) * 176, Math.cos(TURN) * 176]), m = add(top, [-Math.cos(a) * r, -Math.sin(a) * r]); log(g, look, m, r, a, deep, seed); axe(g, look, c, TURN, soft);
        for (const i of range(soft ? 2 : 8)) { const q = add(top, [-70 - 130 * hash(i, seed) + (i % 2 ? 210 : 0), -10 - 95 * hash(i, seed + 1)]), l = 13 + 13 * hash(i, seed + 2); g.with({ at: q, rot: 3 * spread(i, seed + 3) }, () => g.poly([[-l, -4], [l * 0.7, -7], [l, 3], [-l * 0.6, 7]], { fill: mix(look.wood, look.cream, 0.6), stroke: look.edge, width: 1.3 })); } }
      if (s.melt > 0.25) crucible(g, look, POT, s.melt);
    });
    if (seen <= 0) return;
    const hardSide = (view[0] + view[2]) / 2 > (SOFT[0] + HARD[0]) / 2, c = hardSide ? HARD : SOFT, v = [0, 1, 2, 3].map((i) => (view[i] - c[i % 2]) / K);
    g.with({ at: c, scale: K, alpha: seen }, () => {
      if (!hardSide) { const n = Math.floor(s.soft), k = s.soft - n, x = k > 0 ? START + k * RUN : null; drawRows(g, look, lattice({ passed: n, x }), v, { x }); arrow(X0 + n * B + (x === null ? 0 : B * clamp((x - X0) / 120)), 1); return; }
      const t = env.since?.push ?? Infinity, on = env.hands && t < 1e6, count = s.tube > 0.001 ? s.tin : FULL, stop = stopAt(Math.round(count)), end = stop ?? START + RUN;
      let x = null, passed = 0; if (on) { const u = clamp(t / 2.1), far = START + RUN * u; x = stop === null ? far : Math.min(far, stop + 3 * Math.sin(t * 16) * Math.exp(-3 * Math.max(0, t - (stop - START) / RUN * 2.1))); if (stop === null && u >= 1) { x = null; passed = 1; } } else if (s.hard > 0.001 && s.tube <= 0.001) x = lerp(START, STUCK, s.hard);
      drawRows(g, look, lattice({ x, passed, count }), v, { x });
      const from = X0 + passed * B + (x === null ? 0 : B * clamp((x - X0) / 120)); arrow(from, on ? 1 : s.tube > 0.5 ? 0 : 1);
      if (stop !== null && x !== null && Math.abs(x - end) < 14) g.glow([x, 0], 70, look.fire, 0.55);
      if (s.tube > 0.001) tube(count);
    });
    /** The push is the same size every time */
    function arrow(x, k) { const a = s.push * k; if (a > 0.01) force(g, look, { at: [x - 128, -HI * 3.4], dir: [1, 0], size: 1.05, kind: "squeeze", wide: 36, alpha: a }); }
    /** Ten tin atoms in a glass tube, and a plunger that presses them into the copper one at a time */
    function tube(n) {
      const dy = -700 * (1 - smooth(s.tube)), x = 250, y1 = -205 + dy, y0 = -480 + dy, p = PLUNGE(n) + dy, r = A * 1.25;
      g.rect(x - 24, y0, 48, y1 - y0, { fill: look.glass, alpha: 0.5 }); for (const i of range(10)) { const y = p + 20 + (i + 0.5) * 27; if (y < y1 - 8) { g.circle([x, y], r * 1.05, { fill: look.edge }); ball(g, look, [x, y], r, look.tin); } }
      g.line([[[x - 24, y0], [x - 24, y1 - 8], [x - 40, y1 + 4]], [[x + 24, y0], [x + 24, y1 - 8], [x + 40, y1 + 4]]], { stroke: look.edge, width: 2, join: "round" }).line([[x - 17, y0 + 6], [x - 17, y1 - 14]], { stroke: look.spark, width: 2.2, alpha: 0.8 });
      const steel = g.linear([x - 24, 0], [x + 24, 0], [[0, shade(look.steel, 0.5)], [0.45, look.steel], [1, shade(look.steel, -0.5)]]); g.rect(x - 22, p - 2, 44, 16, { r: 3, fill: steel, stroke: look.edge, width: 1.5 }).rect(x - 6, p - 60, 12, 58, { fill: steel, stroke: look.edge, width: 1.4 }).rect(x - 34, p - 74, 68, 16, { r: 8, fill: steel, stroke: look.edge, width: 1.6 });
      const k = n % 1; if (k > 0.02 && k < 0.98) { const j = TINS[Math.floor(n)], q = lattice({ count: 0 })[j].p, a = [x, y1 + 8], u = smooth(k), b = [lerp(a[0], q[0], u), lerp(a[1], q[1], u) - 40 * Math.sin(Math.PI * u)]; g.circle(b, r * 1.12, { fill: look.edge, alpha: 1 - phase(k, 0.8, 1) }); ball(g, look, b, r, look.tin, { alpha: 1 - phase(k, 0.8, 1) }); }
    }
  },
  notes: {
    answer: "Pure copper is soft because its atoms lie in smooth rows that slide past each other. Tin atoms are larger. Mix a few into the copper, and each one makes a bump that holds back the sliding, so the metal keeps its shape better. A mix of metals like this is called an alloy.",
    meet: [["The Bronze Age", "It is named after this one mix. For more than a thousand years, bronze made the best blades there were."], ["Gold rings", "Pure gold bends in your fingers. An 18-karat ring is a quarter other metals, to hold its shape."], ["Nickels", "A US nickel is three quarters copper. The nickel mixed into it makes it silver-colored, and hard enough to last for decades."], ["Church bells", "Bell bronze has more tin, about a fifth. It is hard enough to ring for a long time, and it can crack."]],
    number: ["1 in 15", "The share of tin atoms in bronze that is 12 percent tin by weight."],
    about: { name: "Alloy", wiki: "https://en.wikipedia.org/wiki/Alloy" }, see: ["materials/slip", "materials/steel", "mechanics/static-friction"],
  },
};
