// One glass diode in a loop with a battery and a lamp. Its angle (turn) decides which way the battery pushes on the chip inside,
// and the push decides the width of the empty band at the seam: d = D0 * sqrt(1 - V / 0.7), the rule for a silicon junction.
import { space } from "../../engine/solid.mjs";
import { TAU, clamp, lerp, mod, part, polar, rad, range, smooth, turn as spinPoint, upto } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { tally } from "./_circuit.mjs";
import { CELL, LAMP, VIEW, cell, electron, hole, lamp, post, route, wire } from "./parts.mjs";

const REACH = 230, R = 80, H = 48, V = 52, D0 = 10, N = 30, RATE = 5, LIFT = 170, LOW = 120; // LOW: how far it lifts on a phone, where the lamp hangs above it
const se = Math.sin(rad(VIEW.pitch)), ce = Math.cos(rad(VIEW.pitch)), on = (o, [x, y, z]) => [o[0] + x, o[1] - y * se - z * ce];
const count = tally(); // how many electrons have gone by. It stands still while no current flows
const gold = (j) => mod(j * 0.6180339887, 1);

// ---- the loop: wide on a desktop, tall on a phone. On the phone the diode is mounted the other way around (flip).
// far: how far the battery and the outer wires have moved off the page, so that the diode and the lamp can have it to themselves.
const wide = (far) => {
  const C = [-470 - 700 * far, 210], out = -335 - 700 * far, right = 646 + 600 * far, top = -290 - 400 * far, L = [470, 130], m = on(C, CELL.minus), p = on(C, CELL.plus), a = on(L, LAMP.minus), b = on(L, LAMP.plus);
  return { C, L, flip: 0, away: [[-760, 0], [760, 0]], wires: [route([[-REACH, 0], [out, 0], [out, -218], [m[0], -218], m], 34).reverse(), route([[REACH, 0], [310, 0], [310, a[1]], a], 34), route([p, [p[0], top], [right, top], [right, b[1]], b], 40).reverse()] };
}, WIDE = wide(0);
const high = (far) => {
  const C = [0, 700 + 700 * far], right = 292 + 400 * far, left = -332 - 400 * far, down = 700 * far, L = [0, -330], m = on(C, CELL.minus), p = on(C, CELL.plus), a = on(L, LAMP.minus), b = on(L, LAMP.plus);
  return { C, L, flip: 180, away: [[0, 800], [0, -800]], wires: [route([[REACH, 0], [right, 0], [right, 292 + down], [m[0], 292 + down], m], 34).reverse(), route([[-REACH, 0], [-272, 0], [-272, -262], [160, -262], [160, b[1]], b], 34), route([p, [p[0], 268 + down], [left, 268 + down], [left, a[1]], a], 34).reverse()] };
}, TALL = high(0);

/** What the battery does to the chip at this angle: f is how well current flows (0 to 1), d the half width of the empty band. */
function state(s) {
  const a = mod(s.turn, 360), end = (x) => 1 - smooth(part(Math.min(Math.abs(a - x), 360 - Math.abs(a - x)), 0.5, 9)), held = 1 - smooth(part(s.out, 0.02, 0.55));
  const f = end(0) * held, b = end(180) * held, volts = 0.61 * f - 1.5 * b;
  return { f, b, d: D0 * Math.sqrt(1 - volts / 0.7) };
}

export default {
  live: true, still: 1.3,
  ask: "Nothing inside a diode swings shut. So why does current pass only one way?",
  opening: { turn: 0, out: 0, loop: 1, band: 1, far: 0 },
  frame: [-590, -315, 1260, 545], tall: [-352, -705, 664, 1265],
  title: { set: { turn: 27, out: 1, loop: 0 }, frame: [-196, -300, 400, 270], tall: [-150, -295, 300, 360], room: [0.1, 0.03, 1, 0.97], tallRoom: [0, 0.07, 1, 0.7] },
  beats: [
    { say: "Electrons leave the battery, slip through a glass diode and light the lamp.", set: {}, at: "bl", frame: [-590, -315, 1260, 545], tall: [-352, -705, 664, 1265] },
    { say: "Turn the diode around, and the lamp goes dark.", size: "l", set: { turn: 180 }, at: "br" },
    { say: "Between the copper studs sits a chip of silicon, made in two halves. One half has electrons to spare. The other has empty places for them, the red rings.", set: { out: 1, band: 0 }, at: "bl", frame: [-66, -226, 132, 126], tall: [-50, -200, 100, 160] },
    { say: "Along the seam, electrons fall into the nearest empty places. That leaves a thin band with nothing in it that can move.", set: { out: 1, band: 1 }, at: "tl", frame: [-34, -229, 68, 50], tall: [-29, -180, 58, 82] },
    { say: "The battery pushes electrons in on their own side, and both crowds are driven to the seam. Electron after electron drops into an empty place, and the current flows.", set: {}, at: "bl", frame: [-66, -56, 132, 126], tall: [-50, -80, 100, 160] },
    { say: "Turn it around, and the battery pulls both crowds away from the seam. The band grows wide, and nothing in it can carry a current.", set: { turn: 180 }, at: "br", frame: [-66, -56, 132, 126], tall: [-50, -80, 100, 160] },
    { say: "One way around, the battery pushes the two crowds together, and they pass the current across. The other way, it pulls them apart and leaves a gap, as good as a cut in the wire.", set: { far: 1 }, at: "bl", frame: [-175, -235, 790, 440], tall: [-235, -690, 470, 790], room: [0, 0.07, 1, 0.96] },
  ],
  play: { say: "Swing the end of the diode around until the lamp goes out. Then look for what has changed inside the chip.", at: "bl", set: { turn: 0, out: 0, loop: 1, band: 1, far: 1 }, frame: [-250, -232, 860, 480], tall: [-287, -700, 564, 950] },
  handles: [{ key: "turn", min: 0, max: 180, label: "Which way around the diode sits, in degrees", from: 8, value: (s) => { const q = state(s); return q.f > 0.5 ? "The band is almost closed, and the lamp is lit" : q.b > 0.5 ? "The band is wide open, and the lamp is dark" : `Turned ${Math.round(s.turn)} degrees and out of the loop, the lamp is dark`; }, at: (s, env) => polar(REACH - 8, rad(s.turn + (env?.tall ? 180 : 0)), [0, -(env?.tall ? LOW : LIFT) * s.out]) }],
  draw(g, s, env) {
    const { look: K, t, tall, view } = env, P = s.far > 0.001 ? (tall ? high : wide)(s.far) : tall ? TALL : WIDE, q = state(s), [run] = count(t, [RATE * q.f], env.thumb), lit = 0.86 * q.f, gone = 1 - smooth(clamp(s.loop));
    const off = (p, k) => [p[0] + P.away[k][0] * gone, p[1] + P.away[k][1] * gone], C = off(P.C, 0), L = off(P.L, 1), solid = (at, f) => { const w = space(g, { ...VIEW, at }); f(w); w.done(); };
    const near = view[2] - view[0] < (tall ? 118 : 240), up = -(tall ? LOW : LIFT) * s.out; // this close, nothing but the diode is on the page
    if (!near && s.loop > 0.01) {
      solid(L, (w) => lamp(w, K, { lit, run: tall ? -run : run, posts: false })); solid(C, (w) => cell(w, K, { posts: false }));
      const grown = (l, from) => { const k = smooth(part(s.loop, 0.25, 1)); return k > 0.995 ? l : k < 0.02 ? null : from ? upto([...l].reverse(), k).reverse() : upto(l, k); };
      for (const [i, end] of [[0, 1], [1, 0], [2, 0]]) { const l = grown(P.wires[i], end); if (l) wire(g, K, l, { run }); }
      solid(L, (w) => { for (const x of [-90, 90]) post(w, K, { at: [x, 0, 38] }); }); solid(C, (w) => { post(w, K, { at: [0, 0, 398] }); post(w, K, { at: [60, -14, 380] }); });
      for (const x of [-1, 1]) solid([x * (REACH + 900 * gone), 13], (w) => w.cylinder({ at: [0, 0, 0], r: 25, h: 6, color: K.porcelain, rim: 0.12 }).cylinder({ at: [0, 0, 6], r: 15, h: 8, color: K.brass, lines: 2 }));
    }
    diode(g, K, { at: [0, up], a: rad(s.turn + P.flip), long: lerp(REACH, 420, gone), ...q, band: s.band, run, flow: run, t });
    if (!near && s.loop > 0.6) for (const x of [-1, 1]) { const k = Math.max(q.f, q.b); if (k > 0.02) g.with({ at: [x * (REACH - 5), 0], scale: k }, () => { g.rect(-7, -12, 14, 24, { r: 4, fill: K.brass, stroke: K.edge, width: 1.1 }); g.line([[-3, -9], [-3, 8]], { stroke: shade(K.brass, 0.5), width: 1.2 }); }); } // the spring clip that takes hold of the end
  },
  notes: {
    answer: "A diode joins two kinds of silicon. One has loose electrons, the other has empty places for them. Push the electrons toward the seam and they drop into the empty places one after another, so current flows. Push the other way and both are pulled back from the seam. Nothing is left there to carry a current.",
    meet: [
      ["Every small light", "An LED is a diode. Each electron that drops into an empty place at the seam can let go of its energy as a speck of light."],
      ["Phone chargers", "The wall socket pushes back and forth. Four diodes in the charger turn every push the same way, because a battery can only be filled in one direction."],
      ["Solar panels", "The same seam, worked backward. Sunlight knocks electrons loose near it, and the seam sends them off to one side."],
      ["Crystal radios", "A hundred years ago people heard radio with no battery at all. A fine wire touching a lump of lead ore let current through one way only."],
    ],
    number: ["0.7 V", "About how hard you must push before a silicon diode lets a good current through."],
    wrong: ["The stripe on a diode marks the plus end.", "It marks the end where electrons go in. When the diode conducts, that end is on the minus side."],
    about: { name: "Diode", wiki: "https://en.wikipedia.org/wiki/Diode" }, see: ["water/check-valve", "electricity/ac-and-dc", "photography/photosite", "chemistry/covalent-bond"],
  },
};

// ---- The diode itself, along x with its striped end at the left. Light always comes from the upper left of the page, whatever the angle.
const outline = (x) => (Math.abs(x) >= 152 ? 0 : 9 + (R - 9) * (1 - Math.abs(x / 152) ** 7) ** 0.5);
const skin = (a, b, n = 60, k = 1) => { const xs = range(n + 1, (i) => lerp(a, b, a === -b ? 0.5 - 0.5 * Math.cos((Math.PI * i) / n) : i / n)); return [...xs.map((x) => [x, -outline(x) * k]), ...xs.reverse().map((x) => [x, outline(x) * k])]; };
function diode(g, K, { at, a, long, f, b, d, band, run, flow, t }) {
  const Lt = spinPoint([-0.5, -0.86], -a), hi = clamp(0.5 + 0.34 * Lt[1], 0.12, 0.88), v = g.env.view, wide = (v[2] - v[0]) / 132;
  const round = (r, c, gloss = 0.4) => g.linear([0, -r], [0, r], [[0, shade(c, -0.18 - 0.42 * hi)], [hi * 0.55, shade(c, 0.02)], [hi, shade(c, gloss)], [lerp(hi, 1, 0.4), shade(c, -0.08)], [1, shade(c, -0.6 + 0.42 * hi)]]);
  const bar = (x0, x1, r, c, o = {}) => g.rect(x0, -r, x1 - x0, 2 * r, { fill: round(r, c, o.gloss), stroke: K.edge, width: 1.2, r: o.r ?? 0 });
  g.with({ at, rot: a }, () => {
    const tin = shade(K.iron, 0.22);
    for (const m of [-1, 1]) bar(m < 0 ? -long : 118, m < 0 ? -118 : long, 7.5, tin, { gloss: 0.6 });
    g.poly(skin(-152, 152), { fill: K.edge, alpha: 0.5 });
    for (const m of [-1, 1]) { const X = (x) => m * x, two = (p, q, r, c, o) => bar(Math.min(X(p), X(q)), Math.max(X(p), X(q)), r, c, o); two(112, 138, 16, tin); two(100, 116, 38, shade(K.copper, -0.12), { r: 3 }); two(H + 1, 104, 58, K.copper, { r: 4 }); g.line([[X(H + 7), -57], [X(H + 7), 57]], { stroke: shade(K.copper, -0.5), width: 1, alpha: 0.7 }); }
    chip(g, K, { f, d, band, run: flow, t, wide });
    // beads run down each lead, through the stud, to the chip
    if (wide < 6) for (const m of [-1, 1]) for (const k of range(Math.ceil((long - H) / 20), (i) => i)) { const u = mod(run, 1), x = m < 0 ? -H - 4 - (k + 1 - u) * 20 : H + 4 + (k + u) * 20; if (Math.abs(x) < long - 6) electron(g, K, [x, 0], 4.4); }
    // glass: seen by its edges, with one long window of light on the upper side
    const c = K.glass; g.poly(skin(-152, 152), { fill: g.linear([0, -R], [0, R], [[0, shade(c, 0.1)], [0.16, mix(c, K.ground, 0.72)], [0.5, K.ground], [0.84, mix(c, K.ground, 0.72)], [1, shade(c, 0.1)]]), alpha: 0.34, blend: "screen" });
    const paint = shade(K.porcelain, -0.02), S = skin(-141, -116, 16); g.poly(S, { fill: round(R, paint, 0.25), stroke: K.edge, width: 1 });
    g.poly(skin(-152, 152), { stroke: shade(c, 0.15), width: 1.6, alpha: 0.9 });
    const y0 = lerp(-R, R, hi), streak = (y, h, x0, x1, al) => g.line([[x0, y], [x1, y]], { stroke: shade(c, 0.6), thick: h, alpha: al, cap: "round" });
    streak(y0 * 1.42, 5, -104, 92, 0.42); streak(y0 * 1.42, 5, 104, 116, 0.42); streak(-y0 * 1.5, 2.4, -90, 112, 0.22);
  });
}
/** The chip: striped-end half rich in electrons, other half rich in empty places. */
function chip(g, K, { f, d, band, run, t, wide }) {
  const n = shade(mix(K.iron, K.teal, 0.5), -0.52), p = shade(mix(K.iron, K.vermilion, 0.36), -0.56), box = [[-H, -V], [H, -V], [H, V], [-H, V]], fine = clamp((3.2 - wide) / 1.4);
  g.rect(-H, -V, H, 2 * V, { fill: n }); g.rect(0, -V, H, 2 * V, { fill: p });
  g.with({ clip: box }, () => {
    const w = d * smooth(band);
    // the crystal: atoms in rows, each joined to four others
    if (fine > 0.01) { const S = 8, col = shade(K.iron, 0.1); g.line([...range(13, (i) => [[-H, -V + 4 + i * S], [H, -V + 4 + i * S]]), ...range(12, (i) => [[-H + 4 + i * S, -V], [-H + 4 + i * S, V]])], { stroke: col, width: 0.8, alpha: 0.16 * fine }); for (let i = 0; i < 156; i++) g.circle([-H + 4 + (i % 12) * S, -V + 4 + Math.floor(i / 12) * S], 1.05, { fill: col, alpha: 0.42 * fine }); }
    if (w > 0.05) { g.rect(-w, -V, 2 * w, 2 * V, { fill: K.edge, alpha: 0.66 }); g.line([[[-w, -V], [-w, V]], [[w, -V], [w, V]]], { stroke: shade(K.iron, 0.2), width: 1, alpha: 0.55 }); }
    g.line([[0, -V], [0, V]], { stroke: K.ink, width: 1, alpha: 0.4, dash: [4, 5] });
    const y = (j, z) => (mod(gold(j) + z, 1) - 0.5) * 2 * (V - 6), re = 3.5, jig = (j, z) => [0.55 * Math.sin(t * 2.6 + j * 2.4 + z), 0.55 * Math.sin(t * 3.1 + j * 1.7 + z * 2)];
    const both = (j, e, o, ae, ao) => { const q = jig(j, 0), r = jig(j, 5); if (ao > 0.01) hole(g, K, [o[0] + r[0], o[1] + r[1]], re * 1.12, { a: ao }); if (ae > 0.01) electron(g, K, [e[0] + q[0], e[1] + q[1]], re, { a: ae, glow: 0.8 }); };
    for (let j = 0; j < N; j++) {
      const u = (j + 0.5) / N, x0 = -H + 4 + u * (H - 6);
      // at rest: spread out, or drawn back from the seam. The ones that start nearest the seam fall across it when the band forms
      const falls = -x0 < D0 - 0.5, ye = y(j, 0), k = falls ? smooth(part(band, 0.08 + 0.09 * (N - 1 - j), 0.42 + 0.09 * (N - 1 - j))) : 0, end = falls ? 1 - smooth(part(k, 0.8, 1)) : 1;
      const back = (x) => (falls ? x : lerp(-H + 4, -lerp(D0, d + 4, smooth(band)), (x + H - 4) / (H - 4 - D0))), hr = -back(x0) + (falls ? 1.5 : 0), er = lerp(back(x0), hr, k);
      // flowing: each electron meets its own empty place a little past the seam
      const c = mod((j + run) / N, 1), hop = part(c, 0.9, 1), xe = c < 0.9 ? lerp(-H - 5, -d - 1, c / 0.9) : lerp(-d - 1, 1.5, smooth(hop)), xo = lerp(H + 5, 1.5, c ** 1.25), yo = lerp(clamp(ye + 10 * Math.sin(j * 1.9), -V + 6, V - 6), ye, smooth(part(c, 0.2, 0.9)));
      // when the push comes or goes, every one of them travels from the one place to the other
      const a = lerp(end, (1 - part(c, 0.975, 1)) * lerp(part(c, 0, 0.06), 1, f), f);
      both(j, [lerp(er, xe, f), ye], [lerp(hr, xo, f), lerp(ye, yo, f)], a, a);
      if (f > 0.01 && wide < 2.2 && hop > 0.6) g.glow([1.5, ye], 9, mix(K.charge, K.vermilion, 0.3), 0.5 * f * Math.sin(Math.PI * part(hop, 0.6, 1)));
    }
  });
  g.poly(box, { stroke: K.edge, width: 1.3 });
}
