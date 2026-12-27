// One battery, two lamps, two ways to wire them. Teal wire is at the battery's minus end, red at its plus end, and the wire between two
// lamps in a row is halfway, in color and in volts. Rates come from the wiring: a filament at half the push passes about 0.68 of the current.
import { space } from "../../engine/solid.mjs";
import { clamp, lerp, phase, through } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { CELL, LAMP, VIEW, cell, contour, lamp, post, route, wire } from "./parts.mjs";
import { tally } from "./_circuit.mjs";

const se = Math.sin((VIEW.pitch * Math.PI) / 180), ce = Math.cos((VIEW.pitch * Math.PI) / 180), on = (o, [x, y, z]) => [o[0] + x, o[1] - y * se - z * ce];
// Left lamp A, right lamp B. Electrons go through both from left to right. T is teal, R is red.
function layout(tall) {
  const A = tall ? [-190, 0] : [-330, 0], B = tall ? [190, 0] : [330, 0], C = tall ? [0, 700] : [0, 24], am = on(A, LAMP.minus), ap = on(A, LAMP.plus), bm = on(B, LAMP.minus), bp = on(B, LAMP.plus), cm = on(C, CELL.minus), cp = on(C, CELL.plus), y = am[1];
  if (tall) {
    const J = [60, 130], Q = [-60, 215], o = 348;
    return { A, B, C, J, Q, lift: 90, T: [cm, J], TB: route([J, [60, y], bm], 28), TA: route([J, [-o, 130], [-o, y], am], 34), RA: route([ap, [-60, y], Q], 28), RB: route([bp, [o, y], [o, 215], Q], 34), R: route([Q, [-60, 285], [0, 285], cp], 28), M: route([bp, [o, y], [o, -470], [-o, -470], [-o, y], am], 60), cross: [[60, 215], [-60, 130]] };
  }
  const J = [150, 98], Q = [-150, y - 62], o = 492, top = -440;
  return { A, B, C, J, Q, lift: 120, T: route([cm, [60, top], [150, top], J], 34), TB: route([J, [195, 98], [195, y], bm], 30), TA: route([J, [-o, 98], [-o, y], am], 36), RA: route([ap, [-150, y], Q], 34), RB: route([bp, [o, y], [o, 178], [-150, 178], Q], 36), R: route([Q, [-150, top], [0, top], cp], 34), M: route([bp, [o, y], [o, 124], [-o, 124], [-o, y], am], 40), cross: [[-150, 98]] };
}
const LAY = [layout(false), layout(true)];
const BULB = [[43, 38], [43, 104], ...through([[37, 104], [37.5, 120], [47, 146], [68, 176], [95, 208], [113, 238], [118, 264]], 5), ...Array.from({ length: 27 }, (_, i) => [118 * Math.cos(((i + 1) / 27) * Math.PI / 2), 264 + 118 * Math.sin(((i + 1) / 27) * Math.PI / 2)])];
const count = tally(), SERIES = 0.68, ok = (v) => phase(v, 0.86, 1);
// Which wires are in place: pa and pb are the two that make separate paths, m is the one in the middle, a is the left lamp itself.
const ROW = { pa: 0, pb: 0, m: 1 }, ONE = { pa: 0, pb: 1, m: 0, a: 0 }, grip = (k) => (s, env) => { const L = LAY[+env.tall], o = L[k]; return [o[0], o[1] - 330 * ce - L.lift * s[k === "A" ? "upA" : "upB"]]; };

const tell = (mine, other) => (s) => { const out = s[mine] > 0.14, gone = s[other] > 0.14, row = s.m > 0.5; return out ? `Lifted out. The other lamp ${gone ? "is out too" : row ? "is dark" : "stays bright"}` : `In its socket, ${row ? (gone ? "dark" : "dim") : "bright"}`; };

export default {
  ask: "Why do two lamps in a row go dim, when two side by side stay bright?",
  live: true, still: 0.7,
  opening: { a: 1, pa: 1, pb: 1, m: 0, upA: 0, upB: 0, volts: 0 },
  frame: [-540, -470, 1080, 675], tall: [-362, -490, 724, 1225],
  title: { frame: [-540, -450, 1080, 645], tall: [-372, -385, 744, 1115], room: [0.22, 0.05, 1.02, 0.78], tallRoom: [0, 0.06, 1, 0.82] },
  beats: [
    { say: "One lamp on a battery. Electrons leave by the teal wire, cross the lamp and come home by the red one. The lamp gets the whole push, 1.5 volts.", set: { ...ONE, volts: 1 }, frame: [-170, -470, 690, 670], tall: [-160, -385, 530, 1125], at: "l" },
    { say: "Put a second lamp of the same kind in the same path, one after the other. Now both are dim.", set: { ...ROW, volts: 1 }, frame: [-540, -470, 1080, 675], tall: [-362, -490, 724, 1225], at: "bl" },
    { say: "Every electron has to get through both lamps, so the two share one push. Each gets half, and its filament barely glows.", set: ROW, frame: [-450, -302, 240, 112], tall: [-248, -318, 116, 130], at: "l", room: [0, 0, 1.333, 1], tallRoom: [0, 0.08, 1, 0.84] },
    { say: "Lift one lamp out of the only path, and both go dark.", size: "l", set: { ...ROW, upA: 1 }, frame: [-540, -500, 1080, 640], tall: [-362, -490, 724, 1225], at: "bl", room: [0.03, 0.07, 0.97, 0.73] },
    { say: "Give each lamp its own way out from the battery and its own way home. Each one gets the whole push, and both shine.", set: { volts: 1 }, frame: [-540, -470, 1080, 675], tall: [-362, -450, 724, 1185], at: "tr" },
    { say: "Here the path splits. Half the electrons go to one lamp and half to the other, so the battery has to send out twice as many.", set: {}, frame: [54, 17, 196, 122], tall: [-55, 40, 200, 210], at: "bl" },
    { say: "Take one out now and the other never notices. Its own path is still whole, and so is its push.", set: { upA: 1 }, frame: [-540, -500, 1080, 705], tall: [-362, -450, 724, 1185], at: "bl" },
  ],
  play: { say: "Lift one lamp and make both go dark. Only one of the two wirings lets you.", set: { volts: 1, upA: 0, upB: 0 }, frame: [-540, -500, 1080, 710], tall: [-362, -490, 724, 1225], at: "bl" },
  handles: [
    { key: "upA", min: 0, max: 1, label: "Lift the left lamp out", from: 8, keeps: true, value: tell("upA", "upB"), at: grip("A") },
    { key: "upB", min: 0, max: 1, label: "Lift the right lamp out", from: 8, keeps: true, value: tell("upB", "upA"), at: grip("B") },
  ],
  choices: true, buttons: [{ name: "row", label: "One path", from: 8, lasts: 1.6, set: ROW }, { name: "side", label: "Two paths", from: 8, lasts: 1.6, set: { pa: 1, pb: 1, m: 0 } }],
  draw(g, s, env) {
    const { look: K, t, view } = env, L = LAY[+env.tall], stand = (o, f) => { const w = space(g, { ...VIEW, at: o }); f(w); w.done(); };
    // ---- what the wiring does
    const inA = 1 - phase(s.upA, 0, 0.16), inB = 1 - phase(s.upB, 0, 0.16), a = ok(s.a), row = ok(s.m) * a * (1 - ok(s.pb)) * (1 - ok(s.pa)), I = SERIES * row * inA * inB, sideA = ok(s.pa) * a * inA * (1 - ok(s.m)), sideB = ok(s.pb) * inB * (1 - ok(s.m)), one = 4.2;
    const [trunk, nA, nB] = count(t, [(sideA + sideB + I) * one, (sideA + I) * one, (sideB + I) * one], env.thumb), litA = sideA + 0.42 * row * inA * inB, litB = sideB + 0.42 * row * inA * inB;
    const slide = [(1 - phase(s.a, 0, 1)) * -900, 0], A = [L.A[0] + slide[0], L.A[1]], red = shade(K.vermilion, -0.08), half = mix(K.teal, K.vermilion, 0.5), mv = (pts, k, far = 1000) => pts.map(([x, y]) => [x, y + (1 - k) * far]);
    // ---- lamps. A lifted lamp leaves its porcelain base behind
    const one1 = (o, lit, run, up) => {
      if (o[0] < view[0] - 700) return; g.shadow([o[0], o[1] + 10], 140, 46, 0.7);
      if (up < 0.004) return stand(o, (w) => lamp(w, K, { lit, run }));
      const heart = on([o[0], o[1] - up * L.lift], LAMP.heart), warm = mix(K.vermilion, K.charge, 0.52), near = lerp(1, 0.08, clamp((1 / g.px - 2.4) / 5)); if (lit > 0.01) { if (near > 0.3) g.glow(heart, 620, warm, 0.3 * lit * near); g.glow(heart, lerp(80, 260, near), warm, lerp(0.42, 0.34, near) * lit); } // the same haze as in lamp()
      stand(o, (w) => { w.lathe({ profile: [[104, 0], [112, 5], [112, 24], [106, 34], [96, 40], [58, 44], [54, 52], [47, 52]], color: mix(shade(K.porcelain, -0.1), mix(K.porcelain, K.charge, 0.25), lit), n: 120, gloss: 0, creases: [1, 3, 5] }).cylinder({ at: [0, 0, 40], r: 47, h: 12, inner: 42, color: K.brass, top: shade(K.brass, 0.1), layer: 1 }); w.paint([0, 0, 40], () => { const c = w.p([0, 0, 50]); g.ellipse(c, 42, 42 * se, { fill: shade(K.brass, -0.8), stroke: K.edge, width: 1 }).ellipse([c[0], c[1] + 3], 11, 11 * se, { fill: shade(K.brass, -0.15) }); }, { layer: 2 }); });
      const w = space(g, { ...VIEW, at: [o[0], o[1] - up * L.lift] }); g.with({ clip: contour(w, [0, 0, 0], BULB).shape }, () => { lamp(w, K, { lit, run, posts: false, halo: false }); w.done(); });
      if (lit > 0.01 && near > 0.1) g.glow(heart, 135, shade(warm, 0.35), 0.5 * lit * near);
    };
    one1(A, litA, nA, s.upA); one1(L.B, litB, nB, s.upB);
    g.shadow([L.C[0], L.C[1] + 8], 122, 40, 0.7); if (view[3] > L.C[1] - 420) stand(L.C, (w) => cell(w, K, { posts: false }));
    // ---- wires. The two that come and go rise from below the page, or slide in from the sides on a phone, where the battery stands below. The middle one leaves the way it came
    const into = (pts, k, side) => (env.tall ? pts.map(([x, y]) => [x + side * (1 - k) * 900, y]) : mv(pts, k)), midUp = env.tall ? -1 : 1, run = (l, color, n) => wire(g, K, l, { color, run: n });
    if (s.m > 0.002) run(mv(L.M, phase(s.m, 0, 1), 760 * midUp), half, nA);
    if (s.pa > 0.002) run(into(L.TA, phase(s.pa, 0, 0.92), -1), K.teal, nA);
    run(L.T, K.teal, trunk); run(L.TB, K.teal, nB);
    if (s.pb > 0.002) for (const c of L.cross) g.ellipse([c[0] + 1.5, c[1] + 2], 10, 10, { fill: K.shadow, alpha: 0.4 * phase(s.pb, 0.8, 1) * phase(s.pa, 0.8, 1) });
    if (s.a > 0.002) run(L.RA.map(([x, y]) => [x + slide[0], y]), red, nA);
    if (s.pb > 0.002) run(into(L.RB, phase(s.pb, 0.08, 1), 1), red, nB);
    run(L.R, red, trunk);
    for (const [c, k] of [[L.J, ok(s.pa)], [L.Q, ok(s.pb) * a]]) if (k > 0) { const r = 11 * k, tilt = [r * 0.62, -r * 0.3]; // a brass screw clamps the wires where they part
      g.circle([c[0] + 1.5, c[1] + 2], r * 1.12, { fill: K.shadow, alpha: 0.4 }).circle(c, r, { fill: shade(K.brass, -0.22), stroke: K.edge, width: 1.2 }).circle([c[0] - r * 0.04, c[1] - r * 0.05], r * 0.86, { fill: g.linear([c[0] - r, c[1] - r], [c[0] + r, c[1] + r], [[0, shade(K.brass, 0.42)], [0.5, K.brass], [1, shade(K.brass, -0.3)]]) }).line([[c[0] - tilt[0], c[1] - tilt[1]], [c[0] + tilt[0], c[1] + tilt[1]]], { stroke: K.edge, thick: r * 0.24, cap: "round" }); }
    // ---- brass on top of the wire ends
    if (A[0] > view[0] - 200) stand(A, (w) => { for (const x of [-90, 90]) post(w, K, { at: [x, 0, 38] }); });
    stand(L.B, (w) => { for (const x of [-90, 90]) post(w, K, { at: [x, 0, 38] }); });
    if (view[3] > L.C[1] - 420) stand(L.C, (w) => { post(w, K, { at: [0, 0, 398] }); post(w, K, { at: [60, -14, 380] }); });
    // ---- the push across each lamp. In one path, an empty socket takes all of it
    if (s.volts > 0.01) {
      const gapA = 1 - inA, gapB = 1 - inB, both = gapA > 0.5 && gapB > 0.5, inRow = row > 0.5, v = (gap, other) => (inRow ? (gap > 0.5 ? 1.5 : other > 0.5 ? 0 : 0.75) : 1.5), say = (n) => `${n === 0 ? "0" : n} volts`, y = 70, set = (x, n, k) => g.label(say(n), [x, y], { size: env.tall ? 14 : 17, bold: true, alpha: s.volts * k });
      if (!(both && inRow)) { set(A[0], v(gapA, gapB), Math.max(row, ok(s.pa)) * a); set(L.B[0], v(gapB, gapA), Math.max(row, ok(s.pb) * (1 - ok(s.m)))); }
    }
  },
  notes: {
    answer: "In a row, or in series, there is one path, so every electron has to get through both lamps. They share the battery's push, and two equal lamps get half each. Side by side, or in parallel, each lamp has its own path to the battery and gets the whole push. Both shine as if the other weren't there, and the battery sends out twice the current.",
    meet: [["Outlets at home", "The outlets and lamps in a house are wired side by side. That is why you can switch off the kettle and the refrigerator keeps running."], ["Holiday lights", "In old strings one dead lamp put out the whole row. Many newer lamps hide a tiny shunt that closes the gap when the filament breaks."], ["A TV remote", "Its two batteries sit in a row, so their pushes add up: 1.5 volts and 1.5 volts make 3."], ["A power strip", "Each thing you plug in opens another path, and all their currents add up in one cord. Too much, and the cord can overheat and start a fire. A heater belongs straight in the wall outlet."]],
    number: ["2.4 V", "What each lamp gets when 50 of the same kind share one path across a 120-volt outlet. Old strings of small holiday lights were wired that way."],
    wrong: ["A battery sends out a fixed current, and the lamps divide it among themselves.", "A battery gives a nearly fixed push. Every new path draws a current of its own, so two lamps side by side drain it about twice as fast."],
    about: { name: "Series and parallel circuits", wiki: "https://en.wikipedia.org/wiki/Series_and_parallel_circuits" }, see: ["electricity/circuit", "electricity/resistance", "electricity/battery"],
  },
};
