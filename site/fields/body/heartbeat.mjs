import { TAU, add, clamp, dist, hash, lerp, mod, part, perp, phase, polar, range, smooth, spread, sub, through, unit } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { HEART, beat, cell, heart, track, wax } from "./parts.mjs";

// One lap of the ring is one beat, and w is the place in it: 0 is the spark. At rest a lap takes 0.9 seconds.
// w 0 to 0.09 the spark crosses the upper chambers (a tenth of a second at the knot follows), to 0.2 it waits at the knot, by 0.3 it has run to the tip and up the outside.
const PERIOD = [0.9, 0.4], BUSY = 0.6, C = [10, 55], RING = [246, 292];
const busyPart = (rate) => lerp(BUSY, 0.75, rate); // running shortens the rest far more than the work
const toW = (x, rate) => { const b = busyPart(rate); return x < b ? (x * BUSY) / b : BUSY + ((x - b) * (1 - BUSY)) / (1 - b); };
const toLap = (w, rate) => { const b = busyPart(rate); return w < BUSY ? (w * b) / BUSY : b + ((w - BUSY) * (1 - b)) / (1 - BUSY); };
const face = (lap) => lap * TAU - Math.PI / 2;

// the wiring, in the heart's own coordinates
const NODE = [-150, -80], KNOT = [-61, 21];
const WIRES = [
  { pts: [NODE, [-126, -58], [-104, -26], [-84, 2], KNOT], a: 0, b: 0.09 }, { pts: [NODE, [-160, -40], [-170, 16], [-168, 70]], a: 0.01, b: 0.11 },
  { pts: [NODE, [-122, -101], [-90, -98], [-66, -70], [-22, -63], [22, -78], [58, -103], [108, -119], [152, -108], [172, -72]], a: 0, b: 0.125 },
  { pts: [KNOT, [-36, 8], [-12, 10], [4, 26]], a: 0.185, b: 0.2 },
  { pts: [[4, 26], [20, 70], [38, 112], [56, 154], [64, 196], [56, 216], [10, 200], [-50, 167], [-104, 136], [-142, 108]], a: 0.2, b: 0.3 },
  { pts: [[4, 26], [30, 68], [52, 112], [74, 154], [98, 194], [126, 206], [152, 172], [168, 104], [170, 36], [162, -14]], a: 0.2, b: 0.3 },
].map((q) => ({ ...q, pts: through(q.pts, 8) }));
const TWIGS = [[[172, 60], [156, 48]], [[169, 100], [153, 88]], [[158, 150], [144, 134]], [[52, 112], [64, 118]], [[30, 68], [42, 82]], [[-50, 167], [-52, 156]], [[-104, 136], [-96, 122]], [[10, 200], [6, 188]], [[20, 70], [12, 80]], [[38, 112], [28, 122]]];
const BODY = through([[-152, -100], [-176, -46], [-182, 20], [-176, 84], [-150, 122], [-106, 150], [-48, 178], [14, 210], [76, 234], [126, 226], [170, 176], [194, 104], [200, 30], [186, -30], [180, -84], [156, -116], [108, -128], [60, -112], [22, -84], [-20, -70], [-68, -74], [-90, -102]], 7, true);
// the outside of the heart draws in a little as the lower chambers squeeze, and the wiring goes with it
const axis = unit([112, 250]), hug = (V) => ([x, y]) => { const d = [x, y + 40], q = d[0] * axis[0] + d[1] * axis[1], n = [d[0] - q * axis[0], d[1] - q * axis[1]], k = q > 0 ? 1 - 0.07 * V * smooth(clamp(q / 60)) : 1, l = q * (q > 0 ? 1 - 0.05 * V : 1); return [axis[0] * l + n[0] * k, -40 + axis[1] * l + n[1] * k]; };

// the blood. A cell waits in each room and moves on when the squeeze or the refill comes, one room or so to a beat.
const near = (T, p) => { let best = 0, m = 1e9; for (let d = 0; d < T.L; d += 2) { const q = dist(T.at(d).p, p); if (q < m) { m = q; best = d; } } return best; };
const mid = ([a, b]) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
// half the blood from the lungs comes in by the second vein
const JOIN = (() => { const i = HEART.left.findIndex(([x, y]) => x < 114 && y > -66); return [...through([[250, -30], [205, -44], [150, -56], [124, -58], HEART.left[i]], 8), ...HEART.left.slice(i + 1)]; })();
const SIDES = [[HEART.right, HEART.inRight, HEART.outRight, 0, [60, 250], 300], [HEART.left, HEART.inLeft, HEART.outLeft, 1, [6, 90], 112, 8], [JOIN, HEART.inLeft, HEART.outLeft, 1, [6, 80], 104, 8]].map(([pts, i, o, oxygen, vein, room, count = 15], who) => { const T = track(pts), In = near(T, mid(i)), Out = near(T, mid(o)), L = T.L; return { who, count, T, In, Out, oxygen, zones: [[-160, -20], vein, [room, In - 12], [In + 26, Out - 26], [Out + 22, Out + (L - Out) * 0.5], [Out + (L - Out) * 0.55, L - 6], [L + 10, L + 160]] }; });
const MOVES = [[0.25, 0.6], [1.25, 1.6], [1.62, 2.16], [2.26, 2.52], [3.26, 3.56], [4.26, 4.56]];
const SMALL = [[HEART.lowVein, 0, 0, 14, 15], [HEART.lungArteryRight, 0, 1, 12, 15], [HEART.toHead, 1, 1, 9, 13], [HEART.toHead2, 1, 1, 6, 12], [HEART.aorta.slice(60), 1, 1, 18, 15]].map(([pts, oxygen, pushed, r, gap]) => ({ T: track(pts), oxygen, pushed, r, gap }));

// the buttons play whole laps, so the spark ends where it began
const laps = (since) => [[since?.rest, 0.9], [since?.running, 0.4]].reduce((a, [x, p]) => a + (x < 1e6 ? Math.min(x, 3.6) / p : 0), 0);

export default {
  ask: "What makes the parts of a heart squeeze in the right order?",
  live: true, still: 0.17,
  opening: { lap: 0, run: 0, wires: 1, ring: 0, rate: 0 },
  frame: [-205, -340, 425, 590], tall: [-215, -330, 440, 580],
  title: { set: { run: 1 }, frame: [-200, -262, 410, 520], tall: [-205, -300, 420, 540], room: [-0.06, 0.03, 0.55, 1], at: "br" },
  beats: [
    { say: "A small spot at the top of the heart fires a spark. No order has come from the brain. The spot does this by itself, beat after beat.", set: { lap: 0.004 }, frame: [-186, -168, 180, 160], tall: [-200, -165, 175, 190], room: [0.36, 0, 1, 1], at: "l" },
    { say: "The spark runs over the two upper chambers. Muscle squeezes where it passes, and tops up the lower chambers with blood.", set: { lap: 0.118 }, frame: [-196, -118, 410, 350], tall: [-200, -190, 410, 440], room: [0, 0, 0.66, 1], at: "r" },
    { say: "Then the spark has to wait a tenth of a second.", size: "l", set: { lap: 0.145 }, frame: [-148, -29, 160, 100], tall: [-116, -52, 104, 150], room: [0, 0, 1, 1], at: "l" },
    { say: "A knot of cells holds it back. That gives the last blood time to get through the valves before the lower chambers squeeze.", set: { lap: 0.186 }, frame: [-184, -78, 200, 190], tall: [-186, -110, 260, 330], room: [0.36, 0, 1, 1], at: "l" },
    { say: "The knot lets go. The spark races down the middle, all the way to the tip, and turns up the outside.", set: { lap: 0.252 }, frame: [-70, 20, 280, 232], tall: [-110, -40, 320, 340], room: [0, 0, 0.66, 1], at: "r" },
    { say: "So the big squeeze starts at the bottom and climbs. Blood is pushed up, and up is where the ways out are.", set: { lap: 0.46 }, frame: [-205, -305, 425, 550], tall: [-215, -340, 440, 590], room: [0.34, 0, 1, 1], at: "l" },
    { say: "Bend one beat, nine tenths of a second, into a ring. For almost half of it the whole heart rests, and fills again for the next spark.", set: { lap: 0.83, ring: 1 }, frame: [-305, -190, 470, 470], tall: [-306, -290, 420, 640], room: [0.34, 0, 1, 1], at: "l" },
    { say: "The spark crosses the upper chambers first, waits at the knot, then runs to the tip and up the outside. Muscle squeezes when the spark arrives, so its path sets the order.", set: { lap: 1.262, ring: 1 }, frame: [-292, -250, 604, 610], tall: [-292, -330, 604, 790], room: [0, 0.075, 0.67, 0.99], at: "r" },
  ],
  play: { say: "Drag the spark around the ring to play a beat slowly. Then press Running, and find out which part of the beat the heart gives up.", set: { lap: 2.36, ring: 1 }, frame: [-292, -250, 604, 610], tall: [-292, -330, 604, 790], room: [0, 0.075, 0.67, 0.99], at: "r" },
  handles: [{ key: "lap", min: 1, max: 4, label: "Place in the beat", from: 9, value: (s) => { const lap = mod(s.lap, 1), w = toW(lap, s.rate); return `${(lap * lerp(...PERIOD, s.rate)).toFixed(2)} seconds into the beat. ${w < 0.09 ? "The spark crosses the upper chambers" : w < 0.2 ? "The spark waits at the knot" : w < 0.3 ? "The spark races to the tip" : w < BUSY ? "The lower chambers squeeze" : "The whole heart rests"}`; }, at: (s, env) => polar(RING[1] + 4, face(s.lap + laps(env?.since)), C), drag: (p, s) => { const a = mod((Math.atan2(p[1] - C[1], p[0] - C[0]) + Math.PI / 2) / TAU, 1); return a + Math.round(s.lap - a); } }],
  buttons: [{ name: "rest", label: "At rest", from: 9, lasts: 3.6, set: { rate: 0 } }, { name: "running", label: "Running", from: 9, lasts: 3.6, set: { rate: 1 } }],
  thumb: 0, strip: [1, 3, 5, 8],
  draw(g, s, { look, t, since, px, thumb }) {
    const lap = mod(s.lap + s.run * mod(t / PERIOD[0], 1) + laps(since), 1), w = toW(lap, s.rate), u = mod(w - 0.06, 1), state = beat(u, 1), fit = hug(state.ventricles);
    const pushed = 0.8 * phase(u, 0.25, 0.56) + 0.2 * u, drawn = 0.65 * phase(u, 0.2, 0.62) + 0.35 * u, drop = (at, r, id, oxygen, a) => a > 0.01 && cell(g, look, { at, r: r * (0.88 + 0.2 * hash(id, 3)), tilt: 14 + 46 * hash(id, 1), rot: hash(id, 2) * TAU, oxygen, dim: 0.12 + 0.24 * hash(id, 4), alpha: a });
    const small = (list) => { for (const q of list) { const N = Math.round(q.T.L / q.gap), step = q.T.L / N, k = q.pushed ? pushed : drawn, dirn = q === SMALL[0] ? -1 : 1; for (let i = 0; i < N; i++) { const d = (i + mod(dirn * 3 * k, 3)) * step, x = mod(d, q.T.L), id = mod(i, 3) + q.r * 7, { p, dir } = q.T.at(x); if (p[1] > 330 || p[1] < -520) continue; drop(add(p, perp(dir), spread(id , 9) * q.r * 0.5), q.r * 0.44, id, q.oxygen, clamp((Math.min(x, q.T.L - x) - 6) / 10)); } } };
    const main = (want) => { for (const q of SIDES) for (let n = 0; n < 5; n++) for (let i = 0; i < q.count; i++) {
      const id = i + q.who * 40, f = (i + 0.5) / q.count, time = n + u; let d = lerp(...q.zones[0], f);
      MOVES.forEach(([a, b], k) => { const late = (b - a) * 0.45, m = phase(time, a + (1 - f) * late, b - f * late); if (m > 0) d = lerp(d, lerp(...q.zones[k + 1], f), m); });
      const where = d < q.In - (q.oxygen ? 100 : 160) || (q.oxygen && d > q.Out + 14) ? "back" : d > q.Out + 14 ? "front" : "chambers"; if (where !== want || d < 0 || d > q.T.L) continue;
      const gate = Math.min(Math.abs(d - q.In), Math.abs(d - q.Out)), room = d > q.In - 90 && d < q.Out, wide = (room ? 34 : d < q.In ? 12 : 12) * smooth(clamp(0.2 + gate / 45)) * (d > q.In ? 1 - 0.45 * state.ventricles : 1 - 0.3 * state.atria), { p, dir } = q.T.at(d);
      drop(add(p, perp(dir), spread(id, 9) * wide), 7.6, id, q.oxygen, clamp((Math.min(d, q.T.L - d) - 8) / 12));
    } };
    const wiring = (rooms) => {
      const walls = [BODY.map(fit), ...rooms], cords = (list, k) => g.line(list, { stroke: mix(look.edge, look.muscle, 0.18), thick: 5.4 * k, cap: "round" }).line(list, { stroke: mix(look.nerve, look.muscle, 0.35), thick: 3.2 * k, cap: "round" });
      const lit = WIRES.map((q) => { const T = track(q.pts.map(fit)), h = part(w, q.a, q.b), fade = 1 - phase(w, q.b, q.b + 0.09), long = 95, tail = Math.max(0, h * T.L - long); return { T, h, on: w >= q.a ? fade * clamp(h * 8) : 0, bits: range(12, (i) => { const a = lerp(tail, h * T.L, (i / 12) * 0.86), b = lerp(h * T.L, tail, (i / 12) * 0.08); return range(16, (j) => T.at(lerp(a, b, j / 15)).p); }) }; });
      // the wave is a stack of strokes, each a little shorter than the last, so it swells toward the front without a seam
      // the muscle itself lights up around the wire as the charge washes through it
      g.with({ clip: walls, rule: "evenodd" }, () => { for (const q of lit) if (q.on > 0) for (const [th, a] of [[66, 0.07], [48, 0.09], [32, 0.13], [18, 0.2]]) for (let i = 0; i < 12; i++) { const H = q.h * q.T.L, from = Math.max(0, H - 95) + i * 6.6 + th * 0.3, to = H - th * 0.4; if (to > from + 1) g.line(range(12, (j) => q.T.at(lerp(from, to, j / 11)).p), { stroke: look.nerve, thick: th, alpha: (a * (2 * i + 1) * q.on) / 110, blend: "screen", cap: "round" }); } });
      cords(TWIGS.map((q) => q.map(fit)), 0.55); cords(lit.map((q) => q.T.pts), 1);
      for (const q of lit) if (q.on > 0) { for (const [th, a] of [[14, 0.014], [10.5, 0.018], [7.5, 0.024]]) for (const b of q.bits) g.line(b, { stroke: look.nerve, thick: th, alpha: a * q.on, blend: "screen", cap: "butt" }); for (const b of q.bits) g.line(b, { stroke: shade(look.nerve, 0.6), thick: 4, alpha: 0.2 * q.on, cap: "butt" }); if (q.h < 1) g.glow(q.T.at(q.h * q.T.L).p, 34, look.nerve, 0.8 * q.on); }
      // the spot charges slowly all through the rest, then fires. The knot holds the spark before it lets go
      const spot = w > 0.5 ? part(w, BUSY, 1) ** 2 * 0.9 : 1 - phase(w, 0.03, 0.16), hold = phase(w, 0.09, 0.13) * (1 - phase(w, 0.19, 0.25)), flick = 1 + 0.06 * Math.sin(t * 9) + 0.04 * Math.sin(t * 23);
      const lump = (at, r, k, n) => { const p = fit(at); if (k > 0.01) g.glow(p, r * 5.2 * flick, look.nerve, 0.9 * k); const blob = range(30, (i) => { const a = (i / 30) * TAU; return polar(r * (1 + 0.09 * Math.sin(3 * a + n) + 0.06 * Math.sin(5 * a)), a, p); }); wax(g, blob, mix(mix(look.nerve, look.muscle, 0.25), shade(look.nerve, 0.75), k), { depth: r * 0.5, steps: 4 }); if (k > 0.01) g.glow(p, r * 2, shade(look.nerve, 0.6), 0.8 * k); g.line(range(3, (j) => { const y = (j - 1) * r * 0.42; return through([[-r * 0.62, y + 1], [0, y - 1.4], [r * 0.6, y + 0.6]].map((q) => add(p, q)), 5); }), { stroke: shade(look.nerve, -0.5), width: 1, alpha: 0.55 * (1 - k * 0.6) }); };
      lump(NODE, 10.5, spot, 1); lump(KNOT, 9, hold, 2);
    };
    heart(g, look, { state, inside: (layer, rooms) => {
      if (layer === "back") { small(SMALL); main("back"); }
      if (layer === "chambers") { g.with({ clip: rooms }, () => main("chambers")); wiring(rooms); }
      if (layer === "front") main("front");
    } });
    if (s.ring > 0.004) ringOf(g, look, s, lap, w, t);
  },
  notes: {
    answer: "The heart carries its own wiring. A spot at the top fires a spark that crosses the two upper chambers, and they squeeze first. A knot in the middle holds the spark for about a tenth of a second. Then it races to the tip, and the lower chambers squeeze from the bottom up. One round of this is a heartbeat.",
    meet: [["A doctor's trace", "The bumps on an ECG are this spark. The small bump is the upper chambers, the flat bit is the wait, and the tall spike is the lower chambers."], ["A pacemaker", "When the spot at the top grows slow or the wiring breaks, a device the size of a matchbox or smaller fires the spark instead."], ["Transplants", "A transplanted heart beats with its nerves cut, because the spark comes from the heart itself. At rest it even beats faster than yours, since no nerve is slowing it down."], ["Running", "At 150 beats a minute, one beat lasts 0.4 seconds. Most of the time saved comes out of the rest."]],
    number: ["0.1 s", "How long the knot in the middle holds the spark. The upper chambers use that time to finish emptying."],
    wrong: ["The brain tells the heart to beat.", "The heart fires its own spark. Nerves change how fast and how hard it beats. While you rest, they slow it to about 70 beats a minute."],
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
    word("the whole heart rests", 0.6, 1, 17, mix(shade(ivory, -0.45), look.edge, rest), false);
    // the spark, riding the rim
    const p = polar(r1 + 4, face(lap)); g.line([polar(r1 - 15, face(lap)), p], { stroke: look.edge, thick: 4.6, cap: "round" }).line([polar(r1 - 15, face(lap)), p], { stroke: look.nerve, thick: 2.6, cap: "round" });
    g.glow(p, 40, look.nerve, 0.7).circle(p, 9, { fill: g.radial(p, 9, [[0, shade(look.nerve, 0.75)], [0.6, look.nerve], [1, shade(look.nerve, -0.25)]]), stroke: look.edge, width: 1.2 });
  });
}
