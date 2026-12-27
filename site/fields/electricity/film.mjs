// The Electricity page: one loop of copper, and everything on it. It is a real circuit, a lamp that blinks by itself:
// battery, lamp, then a coil and a capacitor side by side, then a switch that the coil opens, then back to the battery.
// Everything that moves follows from one number, the voltage on the capacitor.
import { space } from "../../engine/solid.mjs";
import { along, clamp, dist, easeOut, lerp, phase, range, through } from "../../engine/math.mjs";
import { BRIDGE, CELL, LAMP, PLATES, VIEW, bridge, cell, coil, coilEnds, fieldAt, lamp, needle, plates, post, route, spark, wire } from "./parts.mjs";

// ---- The circuit. Voltages are parts of the battery's 1. Lamp and coil have resistance 2 each, so a full capacitor would sit at 0.5.
// The coil lifts the bridge when it reaches PULL and drops it at LET, because iron that is already close is easier to hold.
const R = 2, C = 1.1, PULL = 0.46, LET = 0.2, ON = C * Math.log((0.5 - LET) / (0.5 - PULL)), OFF = R * C * Math.log(PULL / LET), T = ON + OFF;
const IN = (u) => 0.25 * u + 0.5 * (0.5 - LET) * C * (1 - Math.exp(-u / C)), EACH = IN(ON), BEADS = 23 / EACH, RATE = 23 / T; // 23 electrons go round per blink
function cycle(t) { // the state of the running circuit at t seconds. Counts are in beads since t = 0
  const n = Math.floor(t / T), u = t - n * T, on = u < ON, v = on ? 0.5 - (0.5 - LET) * Math.exp(-u / C) : PULL * Math.exp(-(u - ON) / (R * C));
  const main = on ? IN(u) : EACH, held = C * (v - LET);
  return { v, main: BEADS * (n * EACH + main), coil: BEADS * (n * EACH + main - held), current: on ? (1 - v) / R : 0, gone: on ? 0 : u - ON,
    lift: on ? 0 : u < T - 0.13 ? easeOut((u - ON) / 0.14) : 1 - clamp((u - T + 0.13) / 0.13) ** 2,
    lit: on ? lerp(Math.exp(-u / 0.1) * Math.exp(-OFF / 0.24), 1, 1 - Math.exp(-u / 0.1)) : Math.exp(-(u - ON) / 0.24) };
}

// ---- Where everything stands, and the loop itself, in the order the electrons take it
const LA = [0, 250], CE = [-390, 770], CO = [450, 640], CA = [-10, 1055], SW = [450, 1165];
const se = Math.sin((VIEW.pitch * Math.PI) / 180), ce = Math.cos((VIEW.pitch * Math.PI) / 180), on = (o, [x, y, z]) => [o[0] + x, o[1] - y * se - z * ce];
const ends = coilEnds({ at: [0, 0, 22] }), P = { cm: on(CE, CELL.minus), cp: on(CE, CELL.plus), lm: on(LA, LAMP.minus), lp: on(LA, LAMP.plus), ct: on(CO, ends.top), cf: on(CO, ends.foot), foot: on(CA, PLATES().foot), top: on(CA, PLATES().top), sl: on(SW, BRIDGE.left), sr: on(SW, BRIDGE.right) };
const A = [240, P.ct[1]], B = [240, P.cf[1]];
const W = {
  up: route([P.cm, [P.cm[0], 348], [-158, 348], [-158, P.lm[1]], P.lm], 40),
  over: route([P.lp, [A[0], P.lp[1]], A], 46),
  toCoil: [A, P.ct], fromCoil: [P.cf, B],
  toPlate: route([A, [-215, A[1]], [-215, 1156], [P.foot[0], 1156], P.foot], 40),
  fromPlate: route([P.top, [P.top[0], B[1]], B], 40),
  down: route([B, [B[0], P.sl[1]], P.sl], 40),
  home: route([P.sr, [628, P.sr[1]], [628, 1296], [-560, 1296], [-560, P.cp[1]], P.cp], 46),
};
const near = (p, pts) => { let m = 1e9; for (let i = 1; i < pts.length; i++) { const a = pts[i - 1], b = pts[i], l = dist(a, b) ** 2 || 1, u = clamp(((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / l); m = Math.min(m, dist(p, [lerp(a[0], b[0], u), lerp(a[1], b[1], u)])); } return m; };

// ---- Compass needles, wherever there is room for one. At rest they point right, along the pull of the Earth.
const solid = [[-500, 380, -285, 800], [322, 350, 578, 760], [-125, 150, 125, 260], [-190, 700, 252, 1190], [280, 1060, 620, 1300], [440, 760, 460, 1070]], GRID = 54, POLES = [{ at: [CO[0], 628], q: 1 }, { at: [CO[0], 398], q: -1 }];
const NEEDLES = range(26 * 22, (i) => { const c = i % 26, r = Math.floor(i / 26); return [-180 + (c + (r % 2) / 2) * GRID, 60 + r * GRID * 0.87]; }).filter((p) => !solid.some(([a, b, c, d]) => p[0] > a - 26 && p[0] < c + 26 && p[1] > b - 24 && p[1] < d + 24) && !Object.values(W).some((l) => near(p, l) < 31)).map((p) => ({ p, d: dist(p, [CO[0], 513]) })).filter((n) => n.d < 470);

// ---- The camera moves in a straight line, which leaves the subject off the page on a long zoom. pan() slides the drawing back under it:
// into the lamp, then out again along the wire, the way the charge goes. The other moves bring the next thing in before its words arrive.
const HEART = [0, -2], THREAD = through([HEART, [46, 34], [88, 150], [94, P.lp[1]], [228, P.lp[1]], [240, 300], [250, A[1]], [350, A[1]], [CO[0], 513]], 60);
const SEEN = [[[0.796, 0.188], [0.5, 0.64], [0.337, 0.5]], [[0.79, 0.14], [0.5, 0.415], [0.5, 0.337]]], NUDGE = { 3: [0.74, 0.17], 4: [0.28, 0.2], 6: [0.75, 0.1] };
function pan(leg, v, tall) {
  const i = Math.floor(leg), u = leg - i, size = [v[2] - v[0], v[3] - v[1]]; if (u < 1e-4 || u > 1 - 1e-4) return [0, 0];
  if (i === 1 || i === 2) { const e = i === 1 ? u : Math.min(1, u * 1.3), F = i === 1 ? HEART : along(THREAD, e).p, a = SEEN[tall ? 1 : 0][i - 1], b = SEEN[tall ? 1 : 0][i], k = phase(u, 0, 0.07) * (1 - phase(u, 0.93, 1)); return [0, 1].map((j) => k * (v[j] + lerp(a[j], b[j], e) * size[j] - F[j])); }
  const [top, far] = NUDGE[i] ?? [0.5, 0]; return [tall ? 0 : far * size[0] * (u < top ? phase(u, 0, top) : 1 - phase(u, top, 1)), 0];
}

export default {
  flow: true, live: true, still: 1.9, cover: 0, thumb: 0, strip: [1, 3, 4, 5],
  ask: "A steady current needs a loop. Break the loop anywhere and it stops everywhere.",
  opening: { v: 0.3, auto: 0, shift: 0, compass: 0, leg: 0 },
  frame: [-300, -150, 600, 440], tall: [-170, -125, 340, 420],
  title: { frame: [-170, -124, 340, 408], tall: [-150, -118, 300, 380], room: [0.522, 0.05, 1, 0.99], tallRoom: [0, 0.06, 1, 0.66] },
  stops: [
    { stop: "Circuits", say: "A battery pushes charge out of one end and takes it back in at the other. The yellow beads are electrons, the part of a metal that can move.", go: 0, set: { v: 0.32, leg: 1 }, frame: [-590, -112, 720, 915], tall: [-575, -135, 705, 930], at: "l" },
    { say: "The wire inside the lamp is thinner than a hair. Charge crowding through it heats it until it glows.", set: { v: 0.34, leg: 2 }, frame: [-55, -52, 110, 72], tall: [-42, -58, 84, 96], at: "bl" },
    { stop: "Magnetism", say: "Charge that moves makes a little magnetism. Send it around and around a coil and it adds up, and every compass nearby swings into line.", go: 1, set: { v: 0.45, compass: 1, leg: 3 }, frame: [150, 240, 600, 540], tall: [190, 220, 520, 600], at: "r" },
    { stop: "Storing", say: "Some of the charge turns off here and piles up on the lower plate. It pushes the same amount off the upper one.", go: 2, set: { auto: 1, compass: 1, leg: 4 }, frame: [-238, 836, 400, 350], tall: [-172, 830, 324, 400], at: "l" },
    { stop: "Switching", say: "The magnet pulls an iron bar up into the coil. The bar lifts a copper bridge off its two contacts, and the loop is open.", go: 3, set: { auto: 1, shift: 0.62, compass: 1, leg: 5 }, frame: [200, 560, 500, 680], tall: [240, 540, 420, 700], at: "r" },
    { say: "Nothing can cross the gap. All the way back to the battery, the current stops.", size: "l", set: { auto: 1, shift: 0.42, compass: 1, leg: 6 }, frame: [288, 1008, 324, 192], tall: [318, 985, 264, 270], tallRoom: [0, 0.19, 1, 0.83], at: "bl" },
    { say: "The lamp goes out. The stored charge keeps the magnet on a little longer, then runs down. The bridge drops, the loop closes, and the lamp lights again.", set: { auto: 1, compass: 1, leg: 7 }, frame: [-570, -130, 1400, 1440], tall: [-570, -130, 1210, 1440], tallRoom: [0, 0.09, 1, 0.8], at: "l" },
  ],
  draw(g, s, env) {
    const raw = env.view, [x, y] = pan(s.leg, raw, env.tall); env.view = [raw[0] - x, raw[1] - y, raw[2] - x, raw[3] - y];
    g.with({ at: [x, y] }, () => this.scene(g, s, env)); env.view = raw;
  },
  scene(g, s, env) {
    const { look: K, t, view } = env, a = s.auto, L = cycle(t + s.shift), v = lerp(s.v, L.v, a), lift = L.lift * a, lit = lerp(1, L.lit, a) * lerp(1, 0.82, clamp((v - LET) / 0.3));
    const main = lerp(RATE * t, L.main, a), around = lerp(RATE * t, L.coil, a), held = BEADS * C * v;
    const has = (x0, y0, x1, y1) => view[2] > x0 && view[0] < x1 && view[3] > y0 && view[1] < y1;
    const stand = (o, f) => { const w = space(g, { ...VIEW, at: o }); f(w); w.done(); };
    // ---- compasses, lying under everything
    const by = (n) => 1 - clamp((Math.abs(s.leg - n) - 0.42) / 0.12), quiet = env.tall ? 0 : Math.max(by(3), by(5)); // no compass lies under the words
    if (s.compass > 0.01) for (const [i, { p, d }] of NEEDLES.entries()) {
      const f = fieldAt(p, POLES.map((m) => ({ ...m, q: m.q * v * 6.2e5 })), [1, 0]), k = clamp(s.compass * 3 - d / 300), clear = 1 - quiet * clamp(((p[0] - view[0]) / (view[2] - view[0]) - 0.59) / 0.05); if (k * clear < 0.01) continue;
      needle(g, K, p, 43 * k, Math.atan2(f[1], f[0]) + 0.05 * Math.sin(t * 1.3 + i * 2.4), { a: clamp(k * 1.4) * clear * clamp((480 - d) / 90) });
    }
    // ---- the light of the lamp falls on everything near it
    if (has(-700, -600, 700, 900)) stand(LA, (w) => lamp(w, K, { lit, run: main }));
    // ---- things the wires run over, then the wires, then the things that hold them
    const works = has(280, 340, 640, 1300), rise = BRIDGE.rise * lift, run = (l, n, o) => wire(g, K, l, { run: n, ...o });
    if (has(-500, 380, -280, 800)) stand(CE, (w) => cell(w, K, { posts: false }));
    if (works) stand(SW, (w) => bridge(w, K, { part: "block" }));
    run(W.up, main); run(W.over, main); run(W.home, main); run(W.down, main); run(W.toPlate, held); run(W.toCoil, around); run(W.fromCoil, around);
    stand(LA, (w) => { for (const x of [-90, 90]) post(w, K, { at: [x, 0, 38] }); });
    stand(CE, (w) => { post(w, K, { at: [0, 0, 398] }); post(w, K, { at: [60, -14, 380] }); });
    // ---- the capacitor
    if (has(-180, 810, 160, 1130)) stand(CA, (w) => plates(w, K, { n: held, full: 18, field: 1 }));
    run(W.fromPlate, held);
    // ---- the switch, then the iron bar that lifts it, then the coil around the bar
    if (works) {
      stand(SW, (w) => bridge(w, K, { part: "works", lift, run: main, rod: (SW[1] - CO[1]) / ce - 113 - 86 }));
      if (L.gone > 0 && L.gone < 0.24 && a > 0.5) for (const x of [-95, 95]) spark(g, K, on(SW, [x, 0, 66]), on(SW, [x, 0, 66 + rise]), { k: (1 - L.gone / 0.24) * a, seed: Math.floor(L.gone * 30) * 9 + x, wild: 0.42, thick: 2.2 });
      stand(CO, (w) => { w.cylinder({ at: [0, 0, -118 + rise], r: 38, h: 150, color: K.iron }).cylinder({ at: [0, 0, -132 + rise], r: 14, h: 14, color: K.brass, n: 6 }); });
      stand(CO, (w) => coil(w, K, { at: [0, 0, 22], run: around, core: { r: 40, from: -21, to: 252 } }));
    }
    for (const o of [A, B]) stand(o, (w) => post(w, K, { at: [0, 0, -10], r: 13, h: 28 }));
  },
};
