import { TAU, add, clamp, lerp, mod, part, phase, polar, range, smooth, through, unit } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { beat, heart, track, wax } from "./parts.mjs";

// One lap of the ring is one beat, and w is the place in it: 0 is the spark. At rest a lap takes 0.9 seconds.
// w 0 to 0.09 the spark crosses the upper chambers (a tenth of a second at the knot follows), to 0.2 it waits at the knot, by 0.3 it has run to the tip and up the outside.
const PERIOD = [0.9, 0.4], BUSY = 0.6, C = [10, 55], RING = [246, 292];
const busyPart = (rate) => lerp(BUSY, 0.75, rate); // running shortens the rest far more than the work
const toW = (x, rate) => { const b = busyPart(rate); return x < b ? (x * BUSY) / b : BUSY + ((x - b) * (1 - BUSY)) / (1 - b); };
const toLap = (w, rate) => { const b = busyPart(rate); return w < BUSY ? (w * b) / BUSY : b + ((w - BUSY) * (1 - b)) / (1 - BUSY); };
const face = (lap) => lap * TAU - Math.PI / 2;

// the wiring, in the heart's own coordinates
// Front cutaway. The SA node sits at the upper caval junction. The AV node
// is on the septal side of the right atrium, just above the tricuspid valve.
// Atrial tracks indicate the advancing wave in muscle, not free-standing wires.
const NODE = [-143, -94], KNOT = [-64, 15];
const WIRES = [
  { pts: [NODE, [-101, -91], [-78, -61], [-67, -23], KNOT], a: 0, b: 0.09 }, { pts: [NODE, [-160, -40], [-170, 16], [-168, 70]], a: 0.01, b: 0.11 },
  { pts: [NODE, [-116, -101], [-92, -98], [-66, -70], [-22, -63], [22, -78], [58, -103], [108, -119], [152, -108], [172, -72]], a: 0, b: 0.125 },
  { pts: [KNOT, [-42, 0], [-16, -14], [-1, -7], [9, 15]], a: 0.19, b: 0.2 },
  { pts: [[9, 15], [20, 70], [38, 112], [56, 154], [64, 196], [56, 216], [10, 200], [-50, 167], [-104, 136], [-142, 108]], a: 0.2, b: 0.3 },
  { pts: [[9, 15], [30, 68], [52, 112], [74, 154], [98, 194], [126, 206], [152, 172], [168, 104], [170, 36], [162, -14]], a: 0.2, b: 0.3 },
].map((q) => ({ ...q, pts: through(q.pts, 8) }));
const TWIGS = [[[172, 60], [156, 48]], [[169, 100], [153, 88]], [[158, 150], [144, 134]], [[52, 112], [64, 118]], [[30, 68], [42, 82]], [[-50, 167], [-52, 156]], [[-104, 136], [-96, 122]], [[10, 200], [6, 188]], [[20, 70], [12, 80]], [[38, 112], [28, 122]]];
const BODY = through([[-152, -100], [-176, -46], [-182, 20], [-176, 84], [-150, 122], [-106, 150], [-48, 178], [14, 210], [76, 234], [126, 226], [170, 176], [194, 104], [200, 30], [186, -30], [180, -84], [156, -116], [108, -128], [60, -112], [22, -84], [-20, -70], [-68, -74], [-90, -102]], 7, true);
// the outside of the heart draws in a little as the lower chambers squeeze, and the wiring goes with it
const axis = unit([112, 250]), hug = (V) => ([x, y]) => { const d = [x, y + 40], q = d[0] * axis[0] + d[1] * axis[1], n = [d[0] - q * axis[0], d[1] - q * axis[1]], k = q > 0 ? 1 - 0.07 * V * smooth(clamp(q / 60)) : 1, l = q * (q > 0 ? 1 - 0.05 * V : 1); return [axis[0] * l + n[0] * k, -40 + axis[1] * l + n[1] * k]; };

// the buttons play whole laps, so the spark ends where it began
const laps = (since) => [[since?.rest, 0.9], [since?.running, 0.4]].reduce((a, [x, p]) => a + (x < 1e6 ? Math.min(x, 3.6) / p : 0), 0);

export default {
  ask: "What makes the parts of a heart squeeze in the right order?",
  live: true, still: 0.17,
  opening: { lap: 0, run: 0, ring: 0, rate: 0 },
  frame: [-205, -340, 425, 590], tall: [-215, -330, 440, 580],
  title: { set: { run: 1 }, frame: [-200, -262, 410, 520], tall: [-205, -300, 420, 540], room: [-0.06, 0.03, 0.55, 1], at: "br" },
  beats: [
    { say: "High in the upper right chamber, a cluster of cells starts an electrical signal. This is the sinus node. It sets the pace without waiting for the brain.", set: { lap: 0.004 }, frame: [-186, -168, 180, 160], tall: [-200, -165, 175, 190], room: [0.36, 0, 1, 1], at: "l" },
    { say: "The signal travels through the walls of both upper chambers. They squeeze, topping up the lower chambers with blood.", set: { lap: 0.118 }, frame: [-196, -118, 410, 350], tall: [-200, -190, 410, 440], room: [0, 0, 0.66, 1], at: "r" },
    { say: "For about a tenth of a second, the signal slows.", size: "l", set: { lap: 0.145 }, frame: [-148, -29, 160, 100], tall: [-116, -52, 104, 150], room: [0, 0, 1, 1], at: "l" },
    { say: "A second cluster of cells, the AV node, slows the signal. That gives the upper chambers time to finish squeezing.", set: { lap: 0.186 }, frame: [-184, -78, 200, 190], tall: [-186, -110, 260, 330], room: [0.36, 0, 1, 1], at: "l" },
    { say: "The signal speeds down the wall between the lower chambers. Two branches carry it to a fine network along their inner walls.", set: { lap: 0.252 }, frame: [-70, 20, 280, 232], tall: [-110, -40, 320, 340], room: [0, 0, 0.66, 1], at: "r" },
    { say: "The lower chambers squeeze almost together. The right one sends blood to the lungs. The left one sends it to the rest of the body.", set: { lap: 0.46 }, frame: [-205, -305, 425, 550], tall: [-215, -340, 440, 590], room: [0.34, 0, 1, 1], at: "l" },
    { say: "This ring marks one beat at rest, nine tenths of a second here. As the lower chambers relax, they fill again.", set: { lap: 0.83, ring: 1 }, frame: [-305, -190, 470, 470], tall: [-306, -290, 420, 640], room: [0.34, 0, 1, 1], at: "l" },
    { say: "Watch the two colored bands. First the upper chambers squeeze, then the lower ones. The slow passage through the AV node keeps them in order.", set: { lap: 1.262, ring: 1 }, frame: [-292, -250, 604, 610], tall: [-292, -330, 604, 790], room: [0, 0.075, 0.67, 0.99], at: "r" },
  ],
  play: { say: "Drag the signal around the ring to play a beat slowly. Press Running. Which part of the beat gets shorter?", set: { lap: 2.36, ring: 1 }, frame: [-292, -250, 604, 610], tall: [-292, -330, 604, 790], room: [0, 0.075, 0.67, 0.99], at: "r" },
  handles: [{ key: "lap", min: 1, max: 4, label: "Place in the beat", from: 9, value: (s) => { const lap = mod(s.lap, 1), w = toW(lap, s.rate); return `${(lap * lerp(...PERIOD, s.rate)).toFixed(2)} seconds into the beat. ${w < 0.09 ? "The signal crosses the upper chambers" : w < 0.2 ? "The signal slows at the AV node" : w < 0.3 ? "The signal travels through the lower chambers" : w < BUSY ? "The lower chambers squeeze" : "The lower chambers relax"}`; }, at: (s, env) => polar(RING[1] + 4, face(s.lap + laps(env?.since)), C), drag: (p, s) => { const a = mod((Math.atan2(p[1] - C[1], p[0] - C[0]) + Math.PI / 2) / TAU, 1); return a + Math.round(s.lap - a); } }],
  buttons: [{ name: "rest", label: "At rest", from: 9, lasts: 3.6, set: { rate: 0 } }, { name: "running", label: "Running", from: 9, lasts: 3.6, set: { rate: 1 } }],
  thumb: 0, strip: [1, 3, 5, 8],
  draw(g, s, { look, t, since }) {
    const lap = mod(s.lap + s.run * mod(t / PERIOD[0], 1) + laps(since), 1), w = toW(lap, s.rate), u = mod(w - 0.06, 1), state = beat(u, 1), fit = hug(state.ventricles);
    const wiring = (rooms) => {
      const walls = [BODY.map(fit), ...rooms], cords = (list, k) => g.line(list, { stroke: mix(look.edge, look.muscle, 0.18), thick: 5.4 * k, cap: "round" }).line(list, { stroke: mix(look.nerve, look.muscle, 0.35), thick: 3.2 * k, cap: "round" });
      const lit = WIRES.map((q) => { const T = track(q.pts.map(fit)), h = part(w, q.a, q.b), fade = 1 - phase(w, q.b, q.b + 0.09), long = 95, tail = Math.max(0, h * T.L - long); return { T, h, on: w >= q.a ? fade * clamp(h * 8) : 0, bits: range(12, (i) => { const a = lerp(tail, h * T.L, (i / 12) * 0.86), b = lerp(h * T.L, tail, (i / 12) * 0.08); return range(16, (j) => T.at(lerp(a, b, j / 15)).p); }) }; });
      // the wave is a stack of strokes, each a little shorter than the last, so it swells toward the front without a seam
      // the muscle itself lights up around the wire as the charge washes through it
      g.with({ clip: walls, rule: "evenodd" }, () => { for (const q of lit) if (q.on > 0) for (const [th, a] of [[66, 0.07], [48, 0.09], [32, 0.13], [18, 0.2]]) for (let i = 0; i < 12; i++) { const H = q.h * q.T.L, from = Math.max(0, H - 95) + i * 6.6 + th * 0.3, to = H - th * 0.4; if (to > from + 1) g.line(range(12, (j) => q.T.at(lerp(from, to, j / 11)).p), { stroke: look.nerve, thick: th, alpha: (a * (2 * i + 1) * q.on) / 110, blend: "screen", cap: "round" }); } });
      cords(TWIGS.map((q) => q.map(fit)), 0.55); cords(lit.slice(4).map((q) => q.T.pts), 0.8);
      // The short connecting bundle is behind the right ventricular outflow
      // tract in this view. Show its projection as a broken line.
      g.line(lit[3].T.pts, { stroke: look.nerve, thick: 2, dash: [4, 4], alpha: 0.58 });
      for (const q of lit) if (q.on > 0) { for (const [th, a] of [[14, 0.014], [10.5, 0.018], [7.5, 0.024]]) for (const b of q.bits) g.line(b, { stroke: look.nerve, thick: th, alpha: a * q.on, blend: "screen", cap: "butt" }); for (const b of q.bits) g.line(b, { stroke: shade(look.nerve, 0.6), thick: 4, alpha: 0.2 * q.on, cap: "butt" }); if (q.h < 1) {
          const front = q.T.at(q.h * q.T.L).p;
          g.glow(front, 46, look.nerve, q.on).circle(front, 4.1, { fill: look.bone, alpha: q.on });
        } }
      // the spot charges slowly all through the rest, then fires. The impulse slows at the AV node
      const spot = w > 0.5 ? part(w, BUSY, 1) ** 2 * 0.9 : 1 - phase(w, 0.03, 0.16), hold = phase(w, 0.08, 0.105) * (1 - phase(w, 0.19, 0.215)), flick = 1 + 0.06 * Math.sin(t * 9) + 0.04 * Math.sin(t * 23);
      const lump = (at, r, k, n) => { const p = fit(at); if (k > 0.01) g.glow(p, r * 5.2 * flick, look.nerve, 0.9 * k); const blob = range(30, (i) => { const a = (i / 30) * TAU; return polar(r * (1 + 0.09 * Math.sin(3 * a + n) + 0.06 * Math.sin(5 * a)), a, p); }); wax(g, blob, mix(mix(look.nerve, look.muscle, 0.25), shade(look.nerve, 0.75), k), { depth: r * 0.5, steps: 4 }); if (k > 0.01) g.glow(p, r * 2, shade(look.nerve, 0.6), 0.8 * k); g.line(range(3, (j) => { const y = (j - 1) * r * 0.42; return through([[-r * 0.62, y + 1], [0, y - 1.4], [r * 0.6, y + 0.6]].map((q) => add(p, q)), 5); }), { stroke: shade(look.nerve, -0.5), width: 1, alpha: 0.55 * (1 - k * 0.6) }); };
      lump(NODE, 8.5, spot, 1); lump(KNOT, 7, hold, 2);
    };
    heart(g, look, { state, inside: (layer, rooms) => {
      if (layer !== "chambers") return;
      // Oxygen-rich and oxygen-poor blood are both red. Keep the cavities
      // quiet so the moving signal cannot be mistaken for blood flow.
      rooms.forEach((room, i) => {
        const color = i % 2 ? look.blood : look.spent;
        const center = [[-114, 0], [111, -63], [-31, 98], [99, 64]][i];
        g.poly(room, { fill: g.radial(center, i < 2 ? 110 : 160,
          [[0, alpha(color, 0.46)], [0.7, alpha(color, 0.23)], [1, alpha(color, 0)]]) });
      });
      wiring(rooms);
    } });
    if (s.ring > 0.004) ringOf(g, look, s, lap, w, t);
  },
  notes: {
    answer: "The sinus node starts a normal heartbeat. Its signal crosses the upper chambers, slows at the AV node and travels down the bundle of His. Two branches and a web of Purkinje fibers carry it through the lower chambers. The gold traces mark the route and timing in a simplified cutaway.",
    meet: [["A doctor's trace", "An ECG records electrical activity. The P wave marks activation of the upper chambers. The sharp QRS complex marks activation of the lower ones. Each comes before the corresponding squeeze."], ["A pacemaker", "When the spot at the top grows slow or the wiring breaks, a device the size of a matchbox or smaller sends the signal instead."], ["Transplants", "A transplanted heart beats with its nerves cut, because the signal comes from the heart itself. At rest it even beats faster than yours, since no nerve is slowing it down."], ["Running", "At 150 beats a minute, one beat lasts 0.4 seconds. Most of the time saved comes out of the rest."]],
    number: ["0.1 s", "Roughly how long the signal takes to pass through the AV node at rest."],
    wrong: ["The brain tells the heart to beat.", "The sinus node starts each normal beat. Nerves and hormones can change the pace."],
    about: { name: "Heartbeat", wiki: "https://en.wikipedia.org/wiki/Cardiac_cycle" }, see: ["body/heart-valves", "body/nerve-impulse", "wheels/firing-order", "watches/escapement"],
  },
};

/** One beat as an ivory ring, engraved in tenths of a second. Its two inlaid bands are the squeezes. */
function ringOf(g, look, s, lap, w, t) {
  const k = lerp(3.1, 1, s.ring), [r0, r1] = RING, period = lerp(...PERIOD, s.rate), at = (x) => face(toLap(x, s.rate)), ivory = mix(look.bone, look.muscle, 0.08);
  g.with({ at: C, scale: k }, () => {
    const O = [0, 0], ring = (r) => range(140, (i) => polar(r, (i / 140) * TAU));
    g.with({ at: [5, 9] }, () => g.arc(O, (r0 + r1) / 2, 0, TAU, { stroke: look.shadow, thick: r1 - r0 + 8, alpha: 0.4 }));
    wax(g, [ring(r1), ring(r0)], ivory, { depth: 7, steps: 4, width: 1.5 });
    g.arc(O, r0 + 5, 0, TAU, { stroke: shade(ivory, -0.4), width: 0.9 }).arc(O, r1 - 16, 0, TAU, { stroke: shade(ivory, -0.4), width: 0.9 });
    // the scale: fine marks every hundredth of a second, long ones every tenth
    const fine = [], long = []; for (let i = 0; i / 100 < period - 0.004; i++) { const a = face(i / 100 / period), big = i % 10 === 0; (big ? long : fine).push([polar(r1 - (big ? 15 : i % 5 ? 6 : 9), a), polar(r1 - 1.5, a)]); }
    g.line(fine, { stroke: look.edge, width: 0.9, alpha: 0.6 }).line(long, { stroke: look.edge, width: 1.6 });
    for (let i = 1; i / 10 < period - 0.02; i++) { const a = face(i / 10 / period), low = Math.sin(a) > 0.2; g.type(`.${i}`, polar(r1 - 9, a + 0.032 * (low ? -1 : 1)), 9, { fill: look.edge, anchor: "middle", base: "middle", rot: a + Math.PI / 2 + (low ? Math.PI : 0) }); }
    const band = (a, b, color, on) => { const p = range(50, (i) => polar(r0 + 8, lerp(at(a), at(b), i / 49))), q = range(50, (i) => polar(r1 - 19, lerp(at(a), at(b), i / 49))).reverse(); g.poly([...p, ...q], { fill: mix(mix(color, look.deep, 0.42), color, on), stroke: look.edge, width: 1.1 }); g.arc(O, r0 + 9.4, at(a) + 0.006, at(b) - 0.006, { stroke: look.edge, thick: 1.6, alpha: 0.35 }); };
    const top = phase(w, 0.05, 0.08) * (1 - phase(w, 0.2, 0.24)), low = phase(w, 0.23, 0.27) * (1 - phase(w, 0.57, 0.62)), rest = w > 0.4 ? phase(w, 0.58, 0.63) : 1 - phase(w, 0.03, 0.06);
    band(0.06, 0.2, look.muscle, top); band(0.24, 0.6, look.blood, low);
    // letters engraved along the ring, turned over in the lower half so they can be read
    const word = (text, a, b, size, color, under) => { const c = (at(a) + at(b)) / 2, r = (r0 + r1) / 2 - 5.5, W = [...text].map((q) => g.measure(q, size) + 1.3), all = W.reduce((x, y) => x + y, 0); let x = -all / 2; [...text].forEach((q, i) => { const m = x + W[i] / 2, a1 = c + ((under ? -1 : 1) * m) / r; x += W[i]; g.type(q, polar(r, a1), size, { fill: color, anchor: "middle", base: "middle", rot: a1 + (under ? -Math.PI / 2 : Math.PI / 2) }); }); };
    word("upper squeeze", 0.06, 0.2, 15, mix(shade(look.ink, -0.14), look.ink, top), false); word("lower chambers squeeze", 0.24, 0.6, 17, mix(shade(look.ink, -0.25), look.ink, low), true);
    word("the heart relaxes", 0.6, 1, 17, mix(shade(ivory, -0.45), look.edge, rest), false);
    // the spark, riding the rim
    const p = polar(r1 + 4, face(lap)); g.line([polar(r1 - 15, face(lap)), p], { stroke: look.edge, thick: 4.6, cap: "round" }).line([polar(r1 - 15, face(lap)), p], { stroke: look.nerve, thick: 2.6, cap: "round" });
    g.glow(p, 40, look.nerve, 0.7).circle(p, 9, { fill: g.radial(p, 9, [[0, shade(look.nerve, 0.75)], [0.6, look.nerve], [1, shade(look.nerve, -0.25)]]), stroke: look.edge, width: 1.2 });
  });
}
