// The field's dry cell with its front cut away: a zinc can, wet paste, black powder, a carbon rod. Zinc atoms go into the paste and leave
// their electrons in the metal. The paste won't carry electrons, so the wire is their only way to the powder that takes them in.
import { clamp, hash, lerp, mod, phase, range, wobble } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { CELL, GAP, KNIFE, LAMP, VIEW, cell, electron, ion, knife, lamp, post, route, wire } from "./parts.mjs";

const CE = [-150, 220], CUT = -24, W = 88.8; // where the cell stands, and how deep its front is cut off
const TILT = (VIEW.pitch * Math.PI) / 180, at = (o, [x, y, z]) => [o[0] + x, o[1] - z * Math.cos(TILT) - y * Math.sin(TILT)], face = (x, z) => at(CE, [x, CUT, z]);
const P = { minus: at(CE, CELL.minus), plus: at(CE, CELL.plus) };
/** Lamp and switch, and the three wires. On a phone the switch moves under the cell and the lamp comes close. */
const lay = (x, KN, right, foot) => { const LA = [x, P.minus[1] - at([0, 0], LAMP.minus)[1]], lm = at(LA, LAMP.minus), lp = at(LA, LAMP.plus), kl = at(KN, KNIFE.left), kr = at(KN, KNIFE.right); return { LA, KN, wires: [[P.minus, lm], route([lp, [right, lp[1]], [right, kr[1]], kr], 40), route([kl, ...foot(kl[1]), [-282, P.plus[1]], P.plus], 40)] }; };
const WIDE = lay(140, [140, 180], 322, (y) => [[-26, y], [-26, 292], [-282, 292]]), TALL = lay(84, [-6, 392], 222, (y) => [[-282, y]]);
const ALL = { frame: [-298, -446, 632, 756], tall: [-298, -452, 536, 895] };
const RATE = 2.4;
let clock = -1, gone = 0; // electrons that have gone by, added up from frame to frame, so they stop where they are when the switch opens
const flow = (t, rate) => { const dt = t - clock; clock = t; if (dt > 0 && dt < 0.25) gone += rate * dt; else if (dt && rate > 0) gone = RATE * t; return gone; };
// The camera moves in a straight line, which leaves the wall of the can off the page on the long way in. This slides the drawing so the wall crosses the page evenly.
function pan(leg, v, tall) {
  const u = leg - 2; if (u < 1e-4 || u > 1 - 1e-4) return [0, 0];
  const [a, b] = tall ? [[0.8, 0.455], [0.47, 0.45]] : [[0.753, 0.519], [0.68, 0.51]], k = phase(u, tall ? 0 : 0.05, tall ? 0.06 : 0.45) * (1 - phase(u, 0.94, 1));
  return [0, 1].map((i) => k * (v[i] + lerp(a[i], b[i], u) * (v[i + 2] - v[i]) - [EDGE, 44][i]));
}

// ---- What the clock and the buttons say: how used up the battery is, and how many electrons have gone by.
function now(s, env) {
  const D = env.since?.drain ?? Infinity, F = env.since?.fresh ?? Infinity, open = s.open, LIFE = 6.5, x = Math.min(D, LIFE) / LIFE, use = D < F ? x : F < Infinity ? 0 : s.use, closed = 1 - phase(open, 0, 0.05), power = closed * (1 - phase(use, 0.62, 0.98));
  return { use, open, lit: power, run: flow(env.t, RATE * power) };
}

// ---- Inside. x from the middle, z from the floor. The can is eaten from its inner side.
const ZINC = 10, eaten = (z, use, side) => clamp(use * (8 + 3.6 * wobble(z * 0.035 + side * 9, 3) + 1.8 * wobble(z * 0.13 + side * 5, 8)), 0, ZINC);
const inner = (z, use, side) => side * (86 - ZINC + eaten(z, use, side));
function inside(g, K, use, near) { // drawn on the cut face: y is minus z
  const band = (z0, z1, x0, x1, c) => g.rect(x0, -z1, x1 - x0, z1 - z0, { fill: c }), red = K.vermilion, zinc = shade(K.iron, 0.3), zs = range(75, (i) => 20 + i * 4.7);
  g.rect(-W, -380, 2 * W, 380, { fill: K.edge });
  for (const [z0, z1, c] of [[0, 10, K.iron], [10, 102, red], [102, 252, K.porcelain], [252, 368, red]]) band(z0, z1, -W, W, shade(c, -0.12));
  // the paste shows wherever the zinc is gone, then the zinc over it
  const wet = mix(K.porcelain, K.brass, 0.2 + 0.25 * use), can = [...zs.map((z) => [inner(z, use, -1), -z]).reverse(), ...zs.map((z) => [inner(z, use, 1), -z])];
  g.rect(-86, -368, 172, 358, { fill: g.linear([-86, 0], [86, 0], [[0, shade(wet, 0.06)], [1, shade(wet, -0.18)]]) });
  g.poly([[-86, -10], [-86, -368], [inner(368, use, -1), -368], ...can, [inner(368, use, 1), -368], [86, -368], [86, -10]], { fill: g.linear([-86, 0], [86, 0], [[0, shade(zinc, 0.16)], [1, shade(zinc, -0.1)]]), stroke: K.edge, width: 1.1 });
  g.poly([...zs.map((z) => [Math.min(-62, inner(z, use, -1)), -z]).reverse(), ...zs.map((z) => [Math.max(62, inner(z, use, 1)), -z])], { fill: null, stroke: K.edge, width: 0.6, alpha: 0.4 });
  // the black powder, packed to a flat top
  const black = mix(shade(K.iron, -0.74), mix(K.copper, K.edge, 0.55), 0.75 * use); g.rect(-62, -330, 124, 296, { r: 5, fill: g.linear([-62, -330], [62, -34], [[0, shade(black, 0.12)], [1, shade(black, -0.2)]]), stroke: K.edge, width: 1 });
  for (let i = 0; i < 520; i++) { const x = lerp(-59, 59, hash(i, 1)), z = lerp(37, 327, hash(i, 2)); if (Math.abs(x) > 23 && near < 1) g.circle([x, -z], 0.7 + 1.5 * hash(i, 3), { fill: shade(black, hash(i, 4) > 0.45 ? 0.2 : -0.45), alpha: 0.8 * (1 - near) }); }
  // air, then a plug of pitch and the lid
  g.rect(-76, -346, 152, 16, { fill: mix(K.edge, K.ground, 0.5) }).rect(-76, -368, 152, 22, { fill: mix(K.copper, K.edge, 0.7), stroke: K.edge, width: 1 }).rect(-W, -380, 2 * W, 12, { fill: g.linear([-W, 0], [W, 0], [[0, shade(K.iron, 0.2)], [1, shade(K.iron, -0.3)]]), stroke: K.edge, width: 1.1 });
  // the carbon rod, left whole
  const rod = shade(K.iron, -0.34); g.rect(-21, -380, 42, 336, { r: 4, fill: g.linear([-21, 0], [21, 0], [[0, shade(rod, -0.15)], [0.24, shade(rod, 0.36)], [0.5, rod], [1, shade(rod, -0.6)]]), stroke: K.edge, width: 1.3 });
  g.line([[-W, 0], [-W, -380], [W, -380], [W, 0], [-W, 0]], { stroke: K.edge, width: 1.5 });
}

// ---- Electrons inside. On the way out each one starts at some spot in the zinc. On the way in each one leaves the rod at some depth.
const LANE = route([face(-82.5, 330), face(-82.5, 15), face(82.5, 15), face(82.5, 374), at(CE, [81, -24, 380]), P.minus], 8);
const walk = (pts) => { const cum = [0]; for (let i = 1; i < pts.length; i++) cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])); return { L: cum.at(-1), p: (s) => { let i = 1; while (i < pts.length - 1 && cum[i] < s) i++; const u = clamp((s - cum[i - 1]) / (cum[i] - cum[i - 1] || 1)); return [lerp(pts[i - 1][0], pts[i][0], u), lerp(pts[i - 1][1], pts[i][1], u)]; } }; };
const lane = walk(LANE), roll = (id, k) => hash(mod(id, 9973), k);
function going(g, K, run, a) {
  const f = mod(run, 1), n = Math.floor(run);
  for (let m = 0; m < lane.L / GAP; m++) { const p = lane.L + (f - 1 - m) * GAP, born = roll(n + m, 21) * (lane.L - 130), k = phase(p - born, 0, 26); if (p > 0 && k > 0) electron(g, K, lane.p(p), 4.2 * lerp(0.3, 1, k), { a: a * k }); }
  for (let m = 0; m < 26; m++) {
    const id = n - m, p = (m + f) * GAP, deep = lerp(70, 300, roll(id, 22)), side = roll(id, 23) > 0.5 ? 1 : -1, far = 34 + 18 * roll(id, 24), q = Math.max(0, p - deep), u = clamp(q / 62), k = 1 - phase(q, 52, 78); if (k <= 0) continue;
    const top = P.plus, x = side * far * u, y = Math.min(p, deep) + 16 * Math.sin((u * Math.PI) / 2); electron(g, K, [top[0] + x, top[1] + y], 4.2 * lerp(0.3, 1, k), { a: a * k });
  }
}

// ---- Close up on the inner face of the can. The metal creeps toward the paste as fast as its front atoms leave, so the front stays in view.
const EDGE = CE[0] + 76, ROWS = 1.66, STEP = 1.92, EACH = 6.4;
function closeUp(g, K, t, a) {
  const v = g.env.view, zinc = shade(K.iron, 0.34), x1 = CE[0] + 86, wet = mix(K.porcelain, K.brass, 0.24), y0 = 44;
  g.with({ alpha: a }, () => {
    g.rect(CE[0] + 62, y0 - 200, 24, 400, { fill: g.linear([CE[0] + 62, 0], [EDGE, 0], [[0, mix(wet, K.edge, 0.7)], [1, mix(wet, K.edge, 0.56)]]) });
    for (let i = 0; i < 150; i++) { const x = lerp(CE[0] + 62.5, EDGE - 0.6, hash(i, 31)), y = y0 + lerp(-26, 26, hash(i, 32)); g.circle([x + 0.12 * Math.sin(t + i), y + 0.12 * Math.cos(t * 0.8 + i * 2)], 0.12 + 0.3 * hash(i, 33) ** 2, { fill: wet, alpha: 0.26 }); }
    g.rect(EDGE + 2.1, y0 - 200, x1 - EDGE - 2.1, 400, { fill: mix(K.iron, K.edge, 0.72) });
  });
  const loose = [], free = [];
  g.with({ clip: [[v[0] - 5, v[1] - 5], [x1, v[1] - 5], [x1, v[3] + 5], [v[0] - 5, v[3] + 5]] }, () => {
    for (let j = -64; j <= 24; j++) {
      const y = y0 + j * ROWS, w = t / EACH + (j & 1) / 2, f = mod(w, 1), n = Math.floor(w), go = 0.15 + 0.7 * hash(j + 70, 34); if (y < v[1] - 12 || y > v[3] + 22) continue;
      for (let m = 6; m >= -3; m--) {
        const age = f - m, id = n - 0 + m, x = EDGE + STEP * (1.25 - age), q = Math.max(0, age - go), H = (k) => hash(mod(m - n + 5000, 5000) + (j + 70) * 57, k); // the same atom keeps its number as it moves up a place
        const drift = q ** 1.35 * 4.6, p = [x - drift, y + q * lerp(-1.3, 1.3, H(35)) + 0.35 * Math.sin(q * 3 + j)], fade = 1 - phase(p[0], CE[0] + 67, CE[0] + 62.5);
        if (q <= 0) ion(g, K, p, 0.95, { color: zinc, a }); else loose.push([p, a * fade, q]);
        for (const k of [0, 1]) { const e0 = [x + 0.42 - 0.75 * k, y + 0.42 + 0.12 * k], up = q ** 1.15 * 15; if (q <= 0) electron(g, K, e0, 0.29, { a, glow: 0 }); else free.push([[EDGE + 1.2 + 6.4 * phase(q, 0, 0.6) * (0.1 + 0.9 * H(36 + k)) + 0.4 * Math.sin(q * 6 + k * 2 + j), e0[1] - up], a]); }
      }
    }
    for (const [p, b] of free) electron(g, K, p, 0.4, { a: b });
  });
  for (const [p, b, q] of loose) if (b > 0.01) { const r = lerp(0.95, 0.64, phase(q, 0, 0.3)); ion(g, K, p, r, { color: zinc, a: b, sign: q < 0.1 }); g.type("2+", [p[0], p[1] + 0.04], 0.98 * r, { fill: K.edge, weight: 700, alpha: b * 0.8 * phase(q, 0.1, 0.13) }); } // a zinc atom that has lost two electrons is about half as wide
}

export default {
  live: true, still: 2.3,
  ask: "What pushes electricity out of a battery?",
  opening: { front: 1, use: 0, open: 0, leg: 0 },
  ...ALL,
  title: { at: "br", set: {}, frame: [-262, -196, 224, 236], tall: [-255, -212, 210, 270], room: [-0.05, 0.03, 0.66, 1.04] },
  beats: [
    { say: "A battery lights a lamp. The electrons were in the wire all along, and the battery pushes them around.", set: { front: 0, leg: 1 }, ...ALL, at: "r" },
    { say: "Here it is, cut open. (Never cut a real one. What is inside can burn you.) The gray can is zinc. Inside it is a layer of wet paste, then black powder packed around a rod of carbon.", set: { leg: 2 }, frame: [-262, -200, 224, 470], tall: [-262, -196, 224, 460], at: "l" },
    { say: "Where the zinc is wet, atoms come loose and drift off into the paste. Each leaves two electrons behind, and they crowd the metal and push each other away.", set: { leg: 3 }, frame: [EDGE - 13.6, 34, 25, 19.5], tall: [EDGE - 6.4, 34, 13.6, 18], at: "l" },
    { say: "The paste won't carry them. The wire is their only way out.", size: "l", set: { leg: 4 }, frame: [-142, -160, 88, 100], tall: [-150, -186, 140, 170], room: [-0.15, 0, 0.45, 1], at: "br" },
    { say: "It takes them the long way, to the rod in the middle. The powder around the rod grabs them, because its atoms hold electrons harder than zinc does.", set: { leg: 5 }, frame: [-246, -30, 192, 140], tall: [-218, -80, 136, 190], at: "r" },
    { say: "Zinc gives electrons up at one end, and powder takes them in at the other. That is the push, and it only goes one way.", set: { use: 0.3, leg: 6 }, ...ALL, at: "r" },
    { say: "A dead battery still has all its electrons. What is used up is the zinc that gave them away and the powder that took them in, so nothing moves.", set: { use: 1, leg: 7 }, frame: [-268, -190, 400, 480], tall: [-296, -190, 264, 470], at: "l" },
  ],
  play: { say: "Lift the red handle, and everything stops, inside the battery too. Then leave the lamp on, and find what gets used up.", set: { use: 0, front: 1, open: 0 }, ...ALL, at: "l" },
  handles: [{ key: "open", min: 0, max: 1, label: "Switch, closed to open", from: 8, keeps: true, value: (s) => (s.open < 0.05 ? "The switch is shut, and electrons go around" : "The switch is open, and no current flows"), at: (s, env) => at((env.tall ? TALL : WIDE).KN, KNIFE.tip(s.open)), drag: (p, s, env) => { const o = at((env.tall ? TALL : WIDE).KN, [-78, 0, 52]); return clamp(Math.atan2((o[1] - p[1]) / Math.cos(TILT), Math.max(1, p[0] - o[0])) / ((62 * Math.PI) / 180), 0, 1); } }],
  buttons: [{ name: "drain", label: "Leave the lamp on", from: 8, lasts: 6.6, set: { open: 0 }, says: "The zinc can is eaten away, and the lamp goes out" }, { name: "fresh", label: "New battery", from: 8, lasts: 0.6, says: "The new battery has all its zinc, and the lamp is bright" }],
  thumb: 0, strip: [0, 2, 3, 7],
  draw(g, s, env) {
    const raw = env.view, [x, y] = pan(s.leg, raw, env.tall); env.view = [raw[0] - x, raw[1] - y, raw[2] - x, raw[3] - y];
    g.with({ at: [x, y] }, () => this.scene(g, s, env)); env.view = raw;
  },
  scene(g, s, env) {
    const { look: K, view: v, px } = env, { LA, KN, wires } = env.tall ? TALL : WIDE, S = now(s, env), near = phase(Math.log(0.08 / px), 0, 0.55), has = (x0, y0, x1, y1) => v[2] > x0 && v[0] < x1 && v[3] > y0 && v[1] < y1, stand = (o, f) => { const w = space(g, { ...VIEW, at: o }); f(w); w.done(); };
    if (near < 1 && has(-500, -900, 780, 600)) stand(LA, (w) => lamp(w, K, { lit: S.lit, run: S.run, posts: false }));
    if (has(KN[0] - 190, KN[1] - 230, KN[0] + 200, KN[1] + 80)) stand(KN, (w) => knife(w, K, { open: S.open, run: S.run }));
    // ---- the back of the cell: the cut face, half the lid, the rod
    stand(CE, (w) => {
      w.paint([0, CUT, 190], () => g.shadow([CE[0] + 14, CE[1] + 14], 120, 20, 0.5), { layer: -1 });
      w.decal([0, CUT, 0], [1, 0, 0], [0, 0, -1], (h) => inside(h, K, S.use, near), { layer: 0 });
      const a0 = Math.asin(CUT / 92), lid = (r) => range(61, (i) => { const a = lerp(a0, Math.PI - a0, i / 60); return [r * Math.cos(a), Math.max(CUT, r * Math.sin(a)), 380]; });
      w.paint([0, 0, 380], () => { g.poly(lid(92).map(w.p), { fill: g.linear(w.p([-92, 0, 380]), w.p([92, 0, 380]), [[0, shade(K.iron, 0.3)], [1, shade(K.iron, -0.2)]]), stroke: K.edge, width: 1.4 }).poly(lid(83).map(w.p), { fill: shade(K.iron, -0.62) }); }, { layer: 1 });
      w.cylinder({ at: [0, 0, 380], r: 21, h: 18, color: shade(K.iron, -0.55), n: 40, layer: 2 });
    });
    // ---- the wires, and the electrons inside the cell
    for (const l of wires) if (near < 1) wire(g, K, l, { run: S.run });
    if (near < 1 && s.front > 0) going(g, K, S.run, (1 - phase(near, 0, 0.45)) * phase(s.front, 0.1, 0.5));
    if (near > 0.3) closeUp(g, K, env.t, phase(near, 0.3, 1)); // the big electrons go before the atoms come
    stand(CE, (w) => { post(w, K, { at: [0, 0, 398] }); post(w, K, { at: [60, -14, 380] }); });
    if (has(LA[0] - 120, LA[1] - 114, LA[0] + 120, LA[1] + 26)) stand(LA, (w) => { for (const x of [-90, 90]) post(w, K, { at: [x, 0, 38] }); });
    stand(KN, (w) => { for (const x of [-128, 128]) post(w, K, { at: [x, 0, 22] }); });
    // ---- the front half slides toward the reader and off the foot of the page
    const d = 1900 * s.front ** 2, chord = at(CE, [0, CUT - d, 380])[1];
    if (s.front < 1 && chord < v[3]) g.with({ clip: [[CE[0] - 95, chord], [CE[0] + 95, chord], [CE[0] + 95, chord + 900], [CE[0] - 95, chord + 900]] }, () => stand(CE, (w) => cell(w, K, { at: [0, -d, 0], posts: false })));
  },
  notes: {
    answer: "A chemical reaction. In a common dry cell, zinc atoms drift off into a wet paste and leave their electrons behind in the metal. A black powder on the other side of the paste takes electrons in. The paste won't carry electrons, so they go the long way, out through the wire. That steady push is the battery's voltage.",
    meet: [
      ["Flashlights", "The cheapest AA cells are built this way. The zinc is the can itself, so an old one can wear through and leak. Alkaline cells keep their zinc as a powder in the middle."],
      ["Lemons", "Push a zinc nail and a copper coin into a lemon and you have a weak battery. (Don't eat that lemon afterward.) The juice does the job of the paste, and the energy comes from the zinc."],
      ["Phones", "Charging pushes the reaction backward. In a lithium battery the same atoms move across and back hundreds of times."],
      ["Oxford", "An electric bell in a university laboratory has been ringing on the same pair of batteries since about 1840. Nobody knows exactly what is inside them."],
    ],
    number: ["1.5 V", "The push from zinc and this black powder. A bigger can of the same two lasts longer but pushes no harder."],
    wrong: ["A battery is a can full of electricity.", "It is a can of chemicals. The electrons go around and come back, and the chemicals get used up."],
    about: { name: "Electric battery", wiki: "https://en.wikipedia.org/wiki/Electric_battery" }, see: ["electricity/circuit", "electricity/capacitor", "chemistry/reaction-rate", "chemistry/ionic-bond"],
  },
};
