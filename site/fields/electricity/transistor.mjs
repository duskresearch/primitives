// A 2N3055 power transistor on a porcelain bench, 10 units to the millimeter (the chip is drawn about twice as large as it is).
// GAIN electrons cross the thin layer for every one that stops in it, and every count of beads on the page follows from that.
import { space } from "../../engine/solid.mjs";
import { TAU, clamp, lerp, mod, part, polar, rad, range, smooth } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { SANS } from "../../engine/draw.mjs";
import { CELL, LAMP, cell, electron, hole, lamp, post, route, slab, tie, wire } from "./parts.mjs";
import { tally } from "./_circuit.mjs";

const GAIN = 20, M = 2 * (GAIN + 1), CHIP = 46, C = 42, T = 36; // chip: its floor, half its width, its height
const PE = [-140, 0, 26], PB = [140, 0, 26], SC = [0, 151, 54];
// two benches: battery and lamp stand to the sides on a desktop, behind the transistor on a phone
const WIDE = { CE: [-470, 240, 0], LA: [440, 210, 0], KN: [285, -215, 0], J: [-640, 20, 12], back: 420, right: 600, front: -330, drop: [[-318, 226, 452], [-318, 166, 12], [-318, 0, 12]], coll: [[0, 226, 60], [300, 226, 60]] };
const TALL = { CE: [-196, 500, 0], LA: [196, 500, 0], KN: [226, -300, 0], J: [-326, 200, 12], back: 660, right: 330, front: -590, drop: [[-62, 486, 452], [-62, 330, 12], [-236, 330, 12], [-236, 0, 12]], coll: [[0, 226, 60], [44, 226, 60], [44, 500, 58]] };
const up3 = (o, q) => [o[0] + q[0], o[1] + q[1], o[2] + q[2]], dial = (k) => rad(210 - 60 * k);
// The trickle grows with the knob, from 0 to 4. The flood is GAIN times as large until the transistor is wide open, at 3. After that the lamp sets the limit.
const OPEN = 3, flood = (k) => Math.min(Math.max(0, k), OPEN), START = 13.2, count = tally(START);
/** Electrons that have entered the chip. It starts afresh whenever the way is closed, so nothing jumps when it opens. */
const entered = (() => { let last = null, n = START; return (t, rate, shut, still) => { if (still) return START; const dt = last == null ? 0 : t - last; last = t; if (shut) n = START; else if (dt > 0 && dt < 1.1) n += rate * dt; return n; }; })();

export default {
  live: true, still: 2.2,
  ask: "How can a trickle of current switch a flood on and off?",
  opening: { yaw: 0, pitch: 27, lid: 0, cut: 0, k: 0, loop: 1 },
  frame: [-660, -520, 1290, 700], tall: [-250, -560, 830, 850],
  title: { set: { yaw: 34, pitch: 27, lid: 0.42, cut: 1, k: 0, loop: 0 }, frame: [-205, -375, 420, 480], tall: [-170, -385, 340, 490], room: [0.4, 0.05, 1, 0.99], tallRoom: [0, 0.08, 1, 0.72] },
  beats: [
    { say: "A battery pushes, but the lamp stays dark. This steel can stands in the way of the current. It is a transistor.", at: "bl", frame: [-660, -520, 1290, 700], tall: [-345, -700, 690, 970] },
    { say: "Turn the small knob and a trickle runs through the thin wire. At once the thick wires carry a flood, and the lamp lights.", set: { k: 3 }, at: "tr", frame: [-250, -455, 880, 610], tall: [-345, -700, 690, 970] },
    { say: "Under the lid is a chip of silicon smaller than a pea. Two fine wires touch its top, and its underside sits on the metal case.", set: { yaw: 8, pitch: 40, lid: 1.6 }, at: "bl", frame: [-296, -174, 600, 378], room: [0, 0, 1, 1], tall: [-138, -232, 276, 330] },
    { say: "Cut the chip in half. Its top and bottom have electrons to spare. The thin layer between has empty places instead, the red rings, and it keeps the two apart.", set: { yaw: 0, pitch: 12, lid: 1.6, cut: 1 }, at: "bl", frame: [-54, -103, 108, 66], tall: [-44, -118, 88, 112] },
    { say: "Now the thin wire draws a few electrons out of the middle. That leaves the middle more positive, and it lets electrons in from the top.", set: { yaw: 0, pitch: 12, lid: 1.6, cut: 1, k: 3 }, at: "br", frame: [-50, -100, 100, 60], tall: [-44, -118, 88, 112] },
    { say: "But the middle is so thin that most shoot straight through.", size: "l", set: { yaw: 0, pitch: 12, lid: 1.6, cut: 1, k: 3 }, at: "bl", frame: [-31, -87, 46, 27], tall: [-28, -93, 36, 42] },
    { say: "Here, for every 20 that get across, one falls into an empty place. It would soon close the way, but the thin wire carries it off. That trickle keeps the way open for the flood.", set: { yaw: 0, pitch: 12, lid: 1.6, cut: 1, k: 3 }, at: "br", frame: [-18, -97, 66, 42], tall: [-12, -108, 56, 74] },
  ],
  play: { say: "Open the knob mark by mark. Past one of them the way is wide open, and the lamp gets no brighter. Find it.", at: "bl", set: { yaw: 0, pitch: 27, k: 1, lid: 0.3, cut: 1, loop: 1 }, frame: [-660, -520, 1290, 700], tall: [-345, -700, 690, 970] },
  handles: [{ key: "k", min: 0, max: 4, step: 1, label: "How far the small knob is open, from 0 to 4", from: 8, value: (s) => { const k = Math.round(s.k), f = GAIN * flood(k); return k ? `Trickle ${k}, flood ${f}. The lamp is ${k > OPEN ? "no brighter than before" : ["", "dim", "brighter", "at its brightest"][k]}` : "No trickle, no flood. The lamp is dark"; }, at: (s, env) => { const { KN } = env?.tall ? TALL : WIDE; return view(s).p([KN[0] + 45 * Math.cos(dial(s.k)), KN[1] + 45 * Math.sin(dial(s.k)), 46]); } }],
  draw(g, s, env) {
    const { look: K, t } = env, w = view(s, g), v = env.view, wide = v[2] - v[0], { CE, LA, KN, J, back: Y, right: X, front: F, drop, coll } = env.tall ? TALL : WIDE, pace = 2 * flood(s.k), [run, small] = count(t, [pace, (2 * s.k) / GAIN], env.thumb), chipRun = entered(t, pace, s.k <= 0, env.thumb), lit = (flood(s.k) / OPEN) ** 0.9 * 0.95;
    // the battery, the lamp and the knob each come in from off the page with their own wires on, one after another
    const haze = smooth(part(wide, 190, 400)), late = (a, b) => 1 - smooth(part(s.loop, a, b)), dc = [-1700 * late(0, 0.72), 0, 0], dl = [1900 * late(0.14, 0.86), 0, 0], dk = [1500 * late(0.3, 1), -500 * late(0.3, 1), 0], ce = up3(CE, dc), la = up3(LA, dl), kn = up3(KN, dk);
    const lay = (pts, d, r, o) => { if (haze > 0.01) wire(g, K, route(pts.map((p) => w.p(up3(p, d))), r), { ...o, a: haze }); };
    slab(w, { at: [0, 0, 0], size: [352, 420, 26], r: 34, color: K.porcelain, rim: 0.03, layer: -3 }); w.shadow([10, -12, 26], 150, 190, 0.45); w.done();
    if (s.loop > 0.01) {
      const p = up3(CE, CELL.plus), m = up3(CE, CELL.minus), a = up3(LA, LAMP.minus), b = up3(LA, LAMP.plus), z = 12, box = (o, r, h) => { const [q, e] = w.p(o); return q + r > v[0] && q - r < v[2] && e + r > v[1] && e - h < v[3]; };
      // behind: the lamp's way home
      lay([b, [X, b[1], b[2]], [X, Y, z], [J[0], Y, z], J], dl, 34, { run });
      if (box(la, 700, 700)) lamp(w, K, { at: la, lit, run, posts: false }); if (box(ce, 110, 460)) cell(w, K, { at: ce, posts: false }); w.done();
      lay([J, [J[0], CE[1], 452], [p[0], p[1], 452], p], dc, 34, { run: run + small });
      lay([m, up3(m, [0, 0, 52]), ...drop, [-206, 0, 12], [-184, 0, 36], tie(PE)], dc, 34, { run: run + small });
      lay([SC, ...coll, a], dl, 26, { run });
      lay([[KN[0], KN[1] - 40, 8], [KN[0], F, z], [J[0], F, z], J], dk, 40, { thick: 6, r: 4.4, run: small });
      lay([tie(PB), [184, 0, 36], [206, 0, 12], [KN[0], 0, z], [KN[0], KN[1] + 40, 8]], dk, 34, { thick: 6, r: 4.4, run: small });
      for (const x of [-90, 90]) post(w, K, { at: up3(la, [x, 0, 38]) }); post(w, K, { at: up3(ce, [0, 0, 398]) }); post(w, K, { at: up3(ce, [60, -14, 380]) }); post(w, K, { at: up3([J[0], J[1], 0], dc), layer: 1 }); w.done();
      knob(w, K, kn, s.k); w.done();
    }
    device(w, K, s, { run: chipRun, on: clamp(s.k), t, wide });
    // up close the light stays on the chip and falls off below it, and the words stand in the dark
    const dusk = 1 - smooth(part(wide, 150, 330)), h = v[3] - v[1], y0 = v[1] + h * 0.56; if (dusk > 0) g.rect(v[0] - 1, y0, wide + 2, h * 0.44 + 1, { fill: g.linear([0, y0], [0, v[1] + h * 0.88], [[0, alpha(K.ground, 0)], [0.32, alpha(K.ground, 0.3)], [0.7, alpha(K.ground, 0.84)], [1, K.ground]]), alpha: dusk });
  },
  notes: {
    answer: "A transistor is a sandwich of silicon. Its thin middle layer keeps electrons in the top from reaching the bottom. Draw a few electrons out through the middle, and it lets more in from above. The layer is so thin that most of them shoot straight across. So a trickle through the middle lets a flood pass.",
    meet: [
      ["Your phone", "The main chip holds more than ten billion of them. They are a later kind, opened by a push of charge on a tiny gate, so they hardly use any trickle at all."],
      ["The first one", "At Bell Labs in December 1947, two strips of gold foil, slit apart with a razor blade, were pressed on a piece of germanium by a spring."],
      ["The pocket radio", "The Regency TR-1 of 1954 worked with four transistors. Most radios before it needed glass tubes that had to be heated until they glowed."],
      ["This one", "The 2N3055 has driven loudspeakers and power supplies since the 1960s. It can carry 15 amps at the very most, about what a wall socket in America gives."],
    ],
    number: ["20 to 1", "The flood against the trickle as drawn here. The real one manages 20 to 70 to 1 at 4 amps, and a small transistor can pass 100 to 1."],
    wrong: ["A transistor turns a small current into a large one.", "All of the large current comes from the battery. The small one only decides how much of it gets through."],
    about: { name: "Transistor", wiki: "https://en.wikipedia.org/wiki/Transistor" }, see: ["electricity/diode", "computing/logic-gate", "water/float-valve", "computing/adder"],
  },
};

const view = (s, g) => space(g ?? { look: { ink: "#000", edge: "#000" } }, { yaw: s.yaw, pitch: s.pitch });
function knob(w, K, at, k) {
  const A = (q) => up3(at, q); w.shadow(A([4, -6, 0]), 84, 84, 0.4);
  w.cylinder({ at, r: 78, h: 14, color: K.porcelain, rim: 0.05 }); const a = dial(k);
  w.decal(A([0, 0, 14]), [1, 0, 0], [0, -1, 0], (g) => { for (let i = 0; i < 5; i++) { const b = -dial(i); g.line([polar(42, b), polar(50, b)], { stroke: K.edge, width: 1.4 }); g.type(String(i), polar(62, b), 19, { fill: K.edge, anchor: "middle", base: "middle" }); } }, { layer: 0.5 });
  w.lathe({ at: A([0, 0, 14]), profile: [[36, 0], [36, 5], [30, 9], [30, 30], [26, 34], [0, 34]], color: K.vermilion, lines: 2, creases: [1, 2, 3], layer: 1 });
  w.decal(A([0, 0, 48.4]), [1, 0, 0], [0, -1, 0], (g) => g.line([polar(4, -a), polar(27, -a)], { stroke: K.porcelain, thick: 4, cap: "round" }), { layer: 1.2 });
  w.tube({ points: [A([30 * Math.cos(a), 30 * Math.sin(a), 30]), A([48 * Math.cos(a), 48 * Math.sin(a), 30])], r: 5, color: K.vermilion, layer: 1.1 });
}
// ---- the flange: two small ends joined to a wide middle by straight sides
const FLANGE = (() => { const R = 126, r = 42, D = 151, f = Math.acos((R - r) / D), arc = (cy, q, a, b, n) => range(n + 1, (i) => { const t = lerp(a, b, i / n); return [q * Math.cos(t), cy + q * Math.sin(t)]; }), H = Math.PI / 2; return [...arc(0, R, -H + f, H - f, 20), ...arc(D, r, H - f, H + f, 18), ...arc(0, R, H + f, 3 * H - f, 20), ...arc(-D, r, 3 * H - f, 3 * H + f, 18)]; })();
function device(w, K, s, o) {
  const steel = shade(K.iron, 0.2), open = s.lid, z = 42 + 400 * open, g = w.g, px = g.px;
  {
    post(w, K, { at: PE, layer: -1 }); post(w, K, { at: PB, layer: -1 });
    w.extrude({ at: [0, 0, 26], shape: FLANGE, h: 16, smooth: true, color: steel, gloss: 0.4, rim: 0.03, layer: 0 });
    for (const y of [-151, 151]) w.cylinder({ at: [0, y, 42], r: 26, h: 4, color: K.brass, layer: y > 0 ? 0.1 : 3 }).cylinder({ at: [0, y, 46], r: 19, h: 10, n: 6, color: K.brass, layer: y > 0 ? 0.12 : 3.1 });
  }
  if (open > 0.02) {
    w.cylinder({ at: [0, 0, 42], r: 103, h: 4, color: shade(K.copper, 0.05), rim: 0.03, layer: 1 });
    w.paint([0, 0, 50], () => { const c = w.p([5, -8, 50]), e = Math.max(0.25, Math.sin(rad(s.pitch))); g.shadow(c, 66, 50 * e, 0.62); }, { layer: 1.05 }); // the chip stands on the copper
    for (const x of [-72, 72]) w.cylinder({ at: [x, 10, 46], r: 14, h: 3, color: mix(K.glass, K.teal, 0.45), layer: 1.1 }).cylinder({ at: [x, 10, 46], r: 5.5, h: 42, color: K.brass, layer: 1.2 });
    chip(w, K, s, o);
    // aluminum wire, pressed flat onto its pad at the end: a wedge bond
    const al = shade(K.iron, 0.5), bond = (x0, x1, x2) => { const z1 = CHIP + T + 3, l = range(61, (i) => { const u = i / 60; return [lerp(x0, x1, u), lerp(10, 12, u), lerp(87, z1, u) + 22 * Math.sin(Math.PI * u) ** 0.8]; }), foot = [[x1, 12, z1], [x2, 12, z1 - 0.7]].map(w.p), q = [...l.map(w.p), foot[1]];
      w.paint([x1, 12, z1], () => { const o = { cap: "round", join: "round" }; g.line(foot, { stroke: K.edge, thick: 5 + 2.6 * px, ...o }).line(foot, { stroke: shade(al, -0.1), thick: 5, ...o }); g.line(q, { stroke: K.edge, thick: 4 + 2.6 * px, ...o }); for (let i = 0; i < 12; i++) { const m = i / 11, k = 0.2 * m; g.line(q.map(([x, y]) => [x - 3.4 * k, y - 4 * k]), { stroke: shade(al, lerp(-0.44, 0.5, m ** 1.2)), thick: 4 * lerp(1, 0.1, m), ...o }); } }, { layer: 2 }); };
    bond(-72, -17, -4); bond(72, 31, 22);
  }
  const top = w.p([0, 0, z + 90])[1];
  if (top > g.env.view[1] - 260) {
    if (open > 0.02 && open < 0.6) w.shadow([18, -20, 47], 100, 100, 0.3 * (1 - open / 0.6));
    w.cylinder({ at: [0, 0, z], r: 117, h: 5, n: 120, color: steel, rim: 0.03, layer: 3.9 });
    w.lathe({ at: [0, 0, z], profile: [[107, 5], [106, 14], [106, 66], [103, 74], [96, 79], [84, 81], [0, 81]], color: steel, gloss: 0.62, n: 120, creases: [], layer: 4 });
    w.decal([0, 0, z + 81.5], [1, 0, 0], [0, -1, 0], () => { g.circle([0, 0], 84, { stroke: shade(steel, 0.35), width: 1, alpha: 0.6 }); g.type("2N3055", [0, 0], 33, { fill: K.edge, font: SANS, anchor: "middle", base: "middle", weight: 600, track: 2, alpha: 0.85 }); g.type("SILICON  NPN", [0, 30], 11, { fill: K.edge, font: SANS, anchor: "middle", base: "middle", weight: 600, track: 1.6, alpha: 0.7 }); }, { layer: 4.2 });
  }
  w.done();
}
/** The chip: a back half that stays and a front half that slides away. Its cut face shows the three layers. */
function chip(w, K, s, { run, on, t, wide }) {
  const N = shade(mix(K.iron, K.teal, 0.5), -0.5), P = shade(mix(K.iron, K.vermilion, 0.4), -0.5), al = shade(K.iron, 0.42), g = w.g, slide = smooth(part(s.cut, 0.42, 1)), rise = 90 * smooth(part(s.cut, 0.35, 0.6)), body = shade(mix(K.iron, K.teal, 0.3), -0.25);
  const top = (y, z, layer, pads) => w.decal([0, y, z + 0.2], [1, 0, 0], [0, -1, 0], () => g.with({ clip: y > 0.01 || pads ? [[-C, -C], [C, -C], [C, 0], [-C, 0]] : [[-C, 0], [C, 0], [C, C], [-C, C]] }, () => {
    g.rect(-36, -36, 72, 72, { r: 5, fill: shade(P, 0.25), stroke: K.edge, width: 0.8 }); g.rect(-29, -30, 41, 60, { r: 4, fill: shade(N, 0.28), stroke: K.edge, width: 0.8 });
  }), { layer });
  // two pads of aluminum lie on top and are cut through with the chip
  const pad = (y, deep, z, layer) => { for (const [x, wide] of [[-9, 28], [26, 14]]) w.box({ at: [x, y, z], size: [wide, deep, 1.6], color: al, layer }); };
  w.box({ at: [0, C / 2, CHIP], size: [2 * C, C, T], color: body, layer: 1.3 }); top(0, CHIP + T, 1.4, true); pad(11, 22, CHIP + T, 1.6);
  if (s.cut < 0.999) { const y = -2600 * slide, z = CHIP + rise; w.box({ at: [0, y - C / 2, z], size: [2 * C, C, T], color: body, layer: 3.4 }); top(y, z + T, 3.5, false); pad(y - 7, 14, z + T, 3.6); }
  if (s.cut > 0.01) w.decal([0, 0, CHIP], [1, 0, 0], [0, 0, -1], () => section(g, K, { N, P, run, on, t, wide }), { layer: 1.5 });
}
/** The cut face, x across and y from 0 (its floor) to -T (its top). */
function section(g, K, { N, P, run, on, t, wide }) {
  const e = K.edge, box = [[-C, 0], [C, 0], [C, -T], [-C, -T]], tub = (x0, x1, y, r, o) => g.rect(x0, y - 40, x1 - x0, 40, { r, ...o });
  const fine = clamp((150 - wide) / 60), b1 = lerp(1.5, 0.5, on), b2 = 1.7, gap = shade(mix(K.edge, K.iron, 0.16), -0.1);
  g.poly(box, { fill: g.linear([-C, -T], [C * 0.5, 4], [[0, shade(N, 0.14)], [0.5, N], [1, shade(N, -0.22)]]) });
  g.with({ clip: box }, () => {
    tub(-35 - b2, 37 + b2, -20.6 + b2, 6, { fill: gap, stroke: shade(K.iron, 0.1), width: 0.9 }); tub(-35, 37, -20.6, 5, { fill: P });
    tub(-29 - b1, 12 + b1, -27.6 + b1 * 0.6, 4, { fill: gap, stroke: shade(K.iron, 0.1), width: 0.8 }); tub(-29, 12, -27.6, 3.5, { fill: N });
    if (fine > 0) for (let i = 0; i < 28 * 12; i++) g.circle([-C + 1.5 + (i % 28) * 3, -1.5 - Math.floor(i / 28) * 3], 0.3, { fill: K.iron, alpha: 0.4 * fine });
    const jig = (j, z) => [0.16 * Math.sin(t * 2.7 + j * 2.4 + z), 0.16 * Math.sin(t * 3.2 + j * 1.7)], gold = (j, z = 0) => mod(j * 0.6180339887 + z, 1), add = (p, q) => [p[0] + q[0], p[1] + q[1]];
    // empty places in the middle layer: always some, and more once the thin wire draws electrons out. The new ones come in from the wire's side
    const home = (i) => { const u = (i + 0.5) / 13; return u < 0.68 ? [lerp(-31, 13, u / 0.68), -24.1 + 1.1 * Math.sin(i * 2.6)] : [lerp(16, 33, (u - 0.68) / 0.32), -23.5 - 9 * gold(i, 0.2)]; };
    for (let i = 0; i < 13; i++) { const extra = i % 2, k = extra ? smooth(part(on, 0.05 + (12 - i) * 0.03, 0.6 + (12 - i) * 0.03)) : 1, h = home(i), from = [26, -T - 2]; if (k > 0.01) hole(g, K, add([lerp(from[0], h[0], k), lerp(from[1], h[1], Math.min(1, k * 1.6))], jig(i, 3)), 1.15); }
    // where each electron waits while the way is closed. When it opens, they set off from there
    const wait = (j) => { const q = mod(j + Math.floor(START), M), top = q < 18; return top ? [lerp(-27, 10, gold(q)), lerp(-35, -29.4, (q + 0.5) / 18)] : [lerp(-40, 40, gold(q)), lerp(-17.2, -1.5, (q - 17.5) / 24)]; };
    for (let j = 0; j < M; j++) {
      const u = mod((j + run) / M, 1), x0 = lerp(-26, 9, gold(j)), stops = j % (GAIN + 1) === 10; let p, a = 1;
      if (!stops) p = u < 0.4 ? [x0, lerp(-T - 1.5, -28.4, u / 0.4)] : u < 0.48 ? [x0, lerp(-28.4, -19.4, (u - 0.4) / 0.08)] : [lerp(x0, x0 * 2.1 + 14, smooth((u - 0.48) / 0.52)), lerp(-19.4, 1.5, (u - 0.48) / 0.52)];
      else { const c = part(u, 0.46, 0.98); p = u < 0.4 ? [2.9, lerp(-T - 1.5, -28.4, u / 0.4)] : u < 0.46 ? [2.9, lerp(-28.4, -23.6, (u - 0.4) / 0.06)] : [lerp(2.9, 26, smooth(part(c, 0.12, 0.7))), lerp(-23.6, -T - 1.5, smooth(part(c, 0.62, 1)))]; hole(g, K, p, 1.75, { a: on * part(u, 0.44, 0.47) }); }
      if (on < 1) { const h = wait(j); p = [lerp(h[0], p[0], on), lerp(h[1], p[1], on)]; } electron(g, K, add(p, jig(j, 0)), 1.1, { a, glow: 0.9 });
    }
  });
  g.poly(box, { stroke: e, width: 1.4 });
}
