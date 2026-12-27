// A heavy chest on a long plank. Pushed flat, it sticks and then slides. Tipped, its own weight does the pushing.
// Forces are in hundredths of the chest's weight: wood resting on wood lets go at 50, and 30 keeps it sliding (OpenStax, College Physics 2e, table 5.1).
// Up close the two woods are real rough profiles. The gap between them is solved so that the wanted share of the surface touches.
import { space } from "../../engine/solid.mjs";
import { angle, clamp, deg, dist, hash, lerp, mod, phase, range, rad, smooth, wobble } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { hand, rope, ropeLine } from "./parts.mjs";
import look from "./look.mjs";

const START = 50, KEEP = 30, REST = 0.15, RUB = (REST * KEEP) / START, TALL = 2; // the pushes, the share of the surface that touches after a rest and while sliding (the grip follows it), and how tall one hundredth of the weight is drawn
const DEEPWOOD = shade(look.wood, -0.3);                      // the lower wood up close, and the ground its words stand on
const X0 = -330, LONG = 240, DEEP = 160, SIDE = 112, END = 300; // the chest: where its left side starts, its size, the height of its sides, and the low end of the plank
const PLANK = { x: [-640, END], y: [-132, 132], h: 40 }, STOP = 26, FAR = END - STOP - (X0 + LONG); // how far it can slide before the block
const G = 6540, NUDGE = 170;                                 // gravity and the speed a nudge gives, in units (1.5 mm) and seconds
const VIEW = { yaw: -14, pitch: 16 }, flat = space({ look }, VIEW);
/** A point on the plank: d along it, y away from you, up from its top. The plank turns on its low end. */
const on = (tilt) => { const a = rad(tilt), c = Math.cos(a), s = Math.sin(a); return (d, y, up) => [END + (d - END) * c + up * s, y, -(d - END) * s + up * c]; };
/** How far a nudged chest has gone after t seconds. It speeds up only where the slope pulls harder than sliding wood grips. */
export function slid(tilt, t) {
  if (!(t > 0)) return 0; const a = G * (Math.sin(rad(tilt)) - (KEEP / 100) * Math.cos(rad(tilt))), stop = a < 0 ? NUDGE / -a : Infinity, u = Math.min(t, stop); return Math.min(FAR, NUDGE * u + (a * u * u) / 2);
}
/** Past this slope the chest's own weight pulls harder than the resting grip, and it goes without a nudge. */
const LIMIT = deg(Math.atan(START / 100)), falls = (s) => Math.max(s.slide, FAR * phase(s.tilt, LIMIT, LIMIT + 1.8));
const where = (s, env) => { const t = env?.since?.go ?? Infinity; return Math.min(FAR, falls(s) + (t === Infinity ? 0 : slid(s.tilt, t))); };
/** The push it takes when the chest has moved x: a peak, then a quick drop. */
const need = (x) => lerp(KEEP, START, Math.exp(-Math.max(0, x) / 7));
const grip = (s) => flat.p(on(s.tilt)(-520, PLANK.y[0], -PLANK.h / 2));
const tip = (p, s) => { let best = 0, d = Infinity; for (let i = 0; i <= 300; i++) { const q = dist(grip({ tilt: i / 10 }), p); if (q < d) { d = q; best = i / 10; } } return { tilt: best, slide: falls({ tilt: best, slide: s.slide }) }; }; // a chest that has gone down stays down

export default {
  ask: "Why is a heavy chest harder to start than to keep moving?",
  live: true, still: 0,
  opening: { tilt: 0, slide: 0, push: 0, hand: 1, rough: 0, touch: RUB, mark: 1, run: 0 },
  frame: [-470, -270, 640, 350], tall: [-470, -660, 430, 780],
  title: { set: { tilt: 21 }, room: [0, 0, 1, 1], frame: [-841, -446, 960, 600], tall: [-430, -650, 400, 745] },
  beats: [
    { say: "Push a heavy chest and it stays put. The red bar is your push. The pale bar is the floor's grip, pushing back exactly as hard.", at: "br", set: { push: 18 } },
    { say: "Push harder and both bars grow. But the grip has a limit.", at: "br", set: { push: 47 } },
    { say: "Past the limit the chest breaks loose, and the push it needs drops at once. The red band is tall where it stuck and low where it slides.", at: "bl", set: { push: START, slide: 230 }, frame: [-440, -300, 760, 460], tall: [-420, -850, 640, 980] },
    { say: "Up close, even smooth wood is all hills.", size: "l", at: "bl", on: DEEPWOOD, set: { slide: 230, rough: 1, mark: 0, push: KEEP }, frame: [-6.3, 17.6, 13.6, 8.6], tall: [-4.7, 12.6, 8.4, 15.4] },
    { say: "The two sides touch only at a few tips, marked pale. The whole weight of the chest rests on those.", at: "bl", on: DEEPWOOD, set: { slide: 230, rough: 1, push: KEEP }, frame: [-4.9, 18.4, 10.8, 6.6], tall: [-4.4, 14, 6.8, 12.6] },
    { say: "While the chest rests, its weight squashes the tips. They flatten and widen, so more and more wood touches wood. Every patch that touches takes hold.", at: "br", on: DEEPWOOD, set: { slide: 230, rough: 1, touch: REST, push: 0 }, frame: [-0.95, 21.15, 3.4, 2.15], tall: [-0.68, 20.1, 2.9, 4.3] },
    { say: "To start, you have to tear all of those patches loose. After that each tip slides past the next in a moment, with no time to widen. So the grip stays weak.", at: "bl", on: DEEPWOOD, set: { slide: 230, rough: 1, run: 1, push: KEEP }, frame: [-4.1, 19, 9, 5.5], tall: [-3.9, 14.6, 6, 11.2] },
    { say: "Tip the plank and the chest's own weight does the pushing. On this slope the grip still holds. One nudge would send it all the way down.", at: "l", set: { tilt: 22, hand: 0 }, frame: [-560, -420, 870, 540], tall: [-420, -650, 420, 790] },
  ],
  play: { say: "Tip the plank and nudge the chest. On a gentle slope it soon sticks again. Find the slope where it goes without a nudge.", at: "l", set: { tilt: 22, hand: 1 }, frame: [-600, -430, 960, 580], tall: [-580, -1130, 910, 1320] },
  handles: [{ keys: ["tilt", "slide"], ranges: [[0, 30], [0, FAR]], label: ["Tilt of the plank, in degrees", null], from: 9, at: (s) => grip(s), drag: tip, value: (s) => `The plank is tipped ${Math.round(s.tilt)} degrees. ${falls(s) > 1 ? "The chest has slid down" : "The chest stays where it is"}` }],
  buttons: [{ name: "go", label: "Nudge", from: 9, lasts: 2.5, says: (s, env) => (where(s, env) > FAR - 2 ? "The chest slides all the way down" : "The chest slides a little way and sticks again") }, { name: "back", label: "Put it back", from: 9, lasts: 0.8, set: { tilt: 22, slide: 0 }, says: "The chest is back at the top of the plank" }],
  thumb: 0, strip: [1, 3, 6, 8],
  draw(g, state, env) {
    const late = phase(state.rough, 0.85, 0), s = { ...state, tilt: state.tilt * late, slide: lerp(230, state.slide, late) }; // on the way out of the wood the plank waits to tip until it is in sight
    const { look } = env, T = on(s.tilt), x = where(s, env), go = env.since?.go ?? Infinity, [x0, y0, x1, y1] = env.view, seam = flat.p(T(X0 + s.slide + 120, -DEEP / 2, 0)), keep = phase(state.rough, 0.15, 0.6); // on the way in and out the line where the two woods meet stays in the middle of the page
    const shift = [(clamp(seam[0], lerp(x0, x1, 0.2), lerp(x0, x1, 0.8)) - seam[0]) * keep, (clamp(seam[1], lerp(y0, y1, 0.42), lerp(y0, y1, 0.6)) - seam[1]) * keep], eye = { ...VIEW, at: shift }, w = space(g, eye), near = s.rough > 0 ? Math.max(x1 - x0, (y1 - y0) * 0.75) : 999; // near: how much of the wood is in sight
    if (near > 62) {
      plank(w, look, T, s.tilt); chest(w, look, T, s.tilt, X0 + x); w.done();
      const back = go === Infinity ? 0 : phase(go, 0.12, 0.6), reach = lerp(x, Math.min(x, 14), go === Infinity ? phase(s.tilt, 1, 8) : 1), p = w.p(T(X0 + reach, -30, 92)), out = 620 * Math.max(1 - s.hand, back);
      if (out < 619) hand(g, look, { at: [p[0] - out * 0.8, p[1] - out * 0.5], pose: "press", flip: true, rot: -Math.PI / 2 + rad(s.tilt), sleeve: 1500 });
      const f = space(g, eye); band(f, look, T, s, x); f.done();
    }
    if (near < 90) section(g, look, T, s, env, near, shift);
  },
  notes: {
    answer: "At rest, the weight of the chest squashes the rough tips where it meets the floor. They widen and take hold, and to start you must tear them all loose. A sliding tip touches for only a moment and has no time to widen, so it takes less push to keep going. The grip before the chest moves is called static friction.",
    meet: [
      ["Car brakes", "On a paved road, a rolling tire grips better than one that skids. Antilock brakes keep letting go for a moment, so the wheels keep turning."],
      ["Violins", "The bow drags the string aside until it slips, then catches it again, hundreds of times a second."],
      ["Earthquakes", "Two sides of a fault can stay stuck for centuries while they are pushed. Then they break loose and slide."],
      ["Squeaky hinges", "Dry metal sticks and slips over and over. Oil keeps the two sides apart."],
    ],
    number: ["0.5", "Push wood that rests on wood with about half of its weight and it starts to slide. After that about 0.3 of its weight keeps it going."],
    wrong: ["A wider chest grips the floor harder.", "For hard things like wood the width hardly matters. The same weight shared over more floor squashes each tip less, so about the same amount of wood touches."],
    about: { name: "Friction", wiki: "https://en.wikipedia.org/wiki/Friction" }, see: ["mechanics/bearing", "mechanics/screw", "wheels/contact-patch"],
  },
};

// ---- The plank and the chest
const block = (w, T, tilt, [x0, x1], [y0, y1], [z0, z1], o) => w.box({ at: T((x0 + x1) / 2, (y0 + y1) / 2, z0), size: [x1 - x0, y1 - y0, z1 - z0], turn: [["y", tilt]], ...o });
const dirs = (tilt) => { const c = Math.cos(rad(tilt)), s = Math.sin(rad(tilt)); return { u: [c, 0, -s], down: [-s, 0, -c] }; };
function plank(w, look, T, tilt) {
  const { g } = w, c = shade(look.wood, -0.16), { u, down } = dirs(tilt), { x, y, h } = PLANK, L = x[1] - x[0];
  block(w, T, tilt, x, y, [-h, 0], { color: c, layer: 0 });
  const grain = (x0, y0, n, high, amp) => range(n, (i) => range(60, (k) => { const q = k / 59; return [x0 + L * q, y0 + (high * (i + 0.5)) / n + amp * Math.sin(q * 17 + i * 2.1) * Math.sin(q * 5 + i)]; }));
  w.decal(T(x[0], y[0], 0), u, [0, 1, 0], () => { g.line(grain(0, 0, 13, y[1] - y[0], 2.4), { stroke: shade(c, -0.32), width: 0.8, alpha: 0.6 }).line([1, 2].map((i) => [[0, (i * (y[1] - y[0])) / 3], [L, (i * (y[1] - y[0])) / 3]]), { stroke: shade(c, -0.55), width: 1 }); }, { layer: 0.1 });
  w.decal(T(x[0], y[0], 0), u, down, () => g.line(grain(0, 0, 5, h, 1.3), { stroke: shade(c, -0.45), width: 0.8, alpha: 0.6 }), { layer: 0.1 });
  block(w, T, tilt, [END - STOP, END], [y[0] + 8, y[1] - 8], [0, 46], { color: look.iron, layer: 1 });
  { const a = T(x[0] + 34, 0, 6); rope(w, look, ropeLine(a, [a[0], a[1], a[2] + 1500]), { r: 7, layer: 1.2 }); block(w, T, tilt, [x[0] + 16, x[0] + 52], [-24, 24], [0, 9], { color: look.iron, layer: 1.1 }); }
}
function chest(w, look, T, tilt, x) {
  const { g } = w, c = shade(look.wood, 0.16), { u, down } = dirs(tilt), D = DEEP / 2, X = [x, x + LONG], turn = [["y", tilt]], iron = look.iron, pen = { stroke: look.edge, width: 1.1 };
  const arch = (e) => range(25, (i) => { const a = Math.PI * (i / 24); return [-(44 + e) * Math.sin(a), -(D + 4 + e) * Math.cos(a)]; });
  w.decal(T(x, 0, 0.2), u, [0, 1, 0], () => g.poly([[-6, -D - 7], [LONG + 16, -D - 7], [LONG + 22, D], [0, D]], { fill: look.shadow, alpha: 0.35 }), { layer: 1.5 });
  block(w, T, tilt, X, [-D, D], [0, SIDE], { color: c, layer: 3 });
  w.extrude({ at: T(x - 4, 0, SIDE), axis: "x", turn, shape: arch(0), h: LONG + 8, smooth: true, color: c, layer: 4 });
  for (const a of [30, LONG - 58]) { // two iron straps, up the front and over the lid
    const rim = arch(3).map(([z, y]) => [y, SIDE - z]), at = (i, q) => T(x + a + q, rim[i][0], rim[i][1]); // the outside only, a run of flat pieces that overlap
    const o = T(0, 0, 0), out = range(24, (i) => { const n = Math.PI * ((i + 0.5) / 24), q = T(0, -Math.cos(n), Math.sin(n)); return [q[0] - o[0], q[1] - o[1], q[2] - o[2]]; }), last = out.findLastIndex((n) => w.faces(n));
    w.paint(at(12, 14), () => {
      for (let i = 0; i <= last; i++) { const j = Math.min(i + 2, last + 1); g.poly([at(i, 0), at(i, 28), at(j, 28), at(j, 0)].map(w.p), { fill: w.tone(out[i], iron) }); }
      const side = (q) => range(last + 2, (i) => w.p(at(i, q))); g.line([...side(0), ...side(28).reverse(), w.p(at(0, 0))], pen);
    }, { layer: 4.2 });
  }
  w.decal(T(x, -D, 0), u, down, () => {
    g.line(range(3, (i) => [[0, -28 * (i + 1)], [LONG, -28 * (i + 1)]]), { stroke: shade(c, -0.55), width: 1 }).line(range(12, (i) => range(30, (k) => [(LONG * k) / 29, -4 - i * 9.2 + 1.2 * Math.sin(k * 0.6 + i * 1.7)])), { stroke: shade(c, -0.35), width: 0.7, alpha: 0.55 });
    for (const a of [30, LONG - 58]) { g.rect(a, -SIDE, 28, SIDE, { fill: iron, ...pen }); for (const y of [-14, -42, -70, -98]) g.circle([a + 14, y], 4, { fill: shade(iron, 0.35), stroke: look.edge, width: 0.8 }); }
    for (const a of [0, LONG - 14]) g.rect(a, -20, 14, 20, { fill: iron, ...pen });
    g.poly([[LONG / 2 - 19, -SIDE + 2], [LONG / 2 + 19, -SIDE + 2], [LONG / 2 + 19, -SIDE + 34], [LONG / 2, -SIDE + 48], [LONG / 2 - 19, -SIDE + 34]], { fill: look.steel, ...pen }).circle([LONG / 2, -SIDE + 19], 5, { fill: look.ink }).poly([[LONG / 2 - 2.2, -SIDE + 19], [LONG / 2 + 2.2, -SIDE + 19], [LONG / 2 + 4, -SIDE + 33], [LONG / 2 - 4, -SIDE + 33]], { fill: look.ink });
  }, { layer: 3.2 });
}
/** The push, standing on the near edge of the plank, a little behind the hand: as tall as it is hard, as long as the chest has moved. In front of the chest stands the grip, pushing back. */
function band(w, look, T, s, x) {
  if (s.push < 0.5 || s.tilt > 0.5) return; const { g } = w, { u, down } = dirs(s.tilt), y = -DEEP / 2 - 26, n = 60, now = Math.min(s.push, x > 0 ? need(x) : s.push), high = (q) => (x > 1 ? need(q) : s.push) * TALL, fade = phase(s.push, 0, 6);
  const top = x > 1 ? range(n + 1, (i) => { const q = x * (i / n) ** 2; return [q, -high(q)]; }) : [[0, -high(0)]];
  w.decal(T(X0 - 58, y, 0), u, down, () => g.poly([[-13, 0], [-13, -high(0)], ...top, [x, 0]], { fill: look.push, stroke: look.edge, width: 1.4, alpha: fade }), { layer: 2 });
  w.decal(T(X0 + LONG + x, y, 0), u, down, () => g.poly([[0, 0], [0, -now * TALL], [13, -now * TALL], [13, 0]], { fill: look.cream, stroke: look.edge, width: 1.4, alpha: fade }), { layer: 2 });
}

// ---- Where the two woods meet, cut open and far closer
// The hills repeat every WIDE units, so they can slide for ever without a seam. The two seeds were searched for a stretch with well spaced tips
const WIDE = 24, N = 480;
const ring = (x, n, k) => { const u = (x / WIDE) * n, i = Math.floor(u); return lerp(wobble(mod(i, n), k), wobble(mod(i + 1, n), k), smooth(u - i)); };
const hills = (x, k) => 1.5 * (0.55 * ring(x, 14, k) + 0.42 * ring(x, 30, k + 1) + 0.15 * ring(x, 70, k + 2) + 0.045 * ring(x, 170, k + 3));
const low = range(N, (i) => hills((i * WIDE) / N, 29));
function section(g, look, T, s, env, near, shift) {
  const [vx, vy, vx1, vy1] = env.view, W = vx1 - vx, px = g.px, slip = s.run * mod(env.t * 1.1, WIDE), amp = phase(near, 66, 22), close = phase(W, 9, 5.4), [O, O1] = [120, 130].map((u) => flat.p(T(X0 + s.slide + u, -DEEP / 2, 0)).map((v, i) => v + shift[i])), lean = angle(O, O1) * (1 - phase(s.rough, 0.7, 1)), more = 1 + Math.max(W, vy1 - vy) * Math.min(0.4, Math.abs(lean) * 1.6);
  // d lifts the chest until only that share of the two surfaces would overlap. Where they do, both are squashed to the middle
  const gap = low.map((v, i) => v - hills((i * WIDE) / N - slip, 117)).sort((a, b) => b - a), d = gap[Math.round(clamp(s.touch, 0.001, 0.5) * N)] * amp;
  const step = clamp(W / 480, 0.006, 0.12), i0 = Math.floor((vx - O[0] - more) / step), n = Math.ceil((W + 2 * more) / step), xs = range(n + 1, (i) => (i0 + i) * step), under = xs.map((x) => hills(x, 29) * amp), over = xs.map((x) => hills(x - slip, 117) * amp + d);
  const meet = xs.map((_, i) => over[i] <= under[i]), a = over.map((v, i) => (meet[i] ? (v + under[i]) / 2 : v)), b = under.map((v, i) => (meet[i] ? (v + over[i]) / 2 : v));
  const pale = flat.tone([0, -1, 0], shade(look.wood, 0.16)), dark = mix(flat.tone([0, 0, 1], shade(look.wood, -0.16)), DEEPWOOD, amp), sky = vy - O[1] - 8 - more, deep = vy1 - O[1] + 8 + more, line = (p) => p.map((v, i) => [xs[i], -v]), body = (p, y, u = 0, v = 0) => [...p.map(([q, r]) => [q + u, r + v]), [xs[n], y], [xs[0], y]];
  const roof = line(a), ground = line(b), pen = { stroke: look.edge, width: 1.7 }, at = (p, i, e, q) => [xs[i], -(lerp(e < 0 ? d + 0.2 * amp : -0.2 * amp, p[i], Math.exp(-q * 0.5))) + e * q]; // q: how deep in the wood. The layers follow the hills, and flatten away from them
  g.with({ at: O, rot: lean, alpha: phase(near, 90, 66) }, () => {
    g.poly(body(roof, deep), { fill: look.ground }).poly(body(roof, sky, 0.09, 0.2 * amp), { fill: look.shadow, alpha: 0.3 }).poly(body(roof, sky), { fill: pale }).poly(body(ground, deep), { fill: dark });
    const pick = range(Math.floor(n / 3) + 1, (i) => i * 3), last = Math.max(-sky, deep) + 1;
    for (const [p, e, c, seed] of [[a, -1, pale, 60], [b, 1, dark, 70]]) {
      const layer = (j) => { const q = 0.2 + j * 0.4 + 0.02 * j * j; return pick.map((i) => at(p, i, e, q)); }, J = Math.min(26, Math.ceil(Math.sqrt(100 + 50 * last) - 10));
      for (let j = 0; j < J; j += 2) g.poly([...layer(j), ...layer(j + 0.85 + 0.3 * hash(j, seed)).reverse()], { fill: shade(c, e < 0 ? -0.16 : -0.2), alpha: 0.5 * amp });
      g.line(range(J, layer), { stroke: shade(c, -0.42), width: 1, alpha: 0.65 * amp });
      if (close > 0) g.line(range(Math.min(J, 8) * 4, (j) => (j % 4 ? layer(j / 4) : [])).filter((l) => l.length), { stroke: shade(c, -0.3), width: 0.8, alpha: 0.45 * close });
      const dash = [[], []]; // short fibers, a few pale and more dark. They belong to the wood, so they travel with it
      for (const i of range(420)) { const x0 = hash(i, seed) * WIDE + (e < 0 ? slip : 0), q = 0.12 + 7.5 * hash(i, seed + 1) ** 1.5, l = 0.25 + 0.9 * hash(i, seed + 2); for (let x = x0 - WIDE * Math.ceil((x0 - xs[0]) / WIDE); x < xs[n]; x += WIDE) { const m = close > 0 ? 24 : 7, f = range(m + 1, (k) => Math.round((x + (l * k) / m - xs[0]) / step)).filter((k) => k >= 0 && k <= n); if (f.length > 1) dash[i % 3 ? 0 : 1].push(f.map((k) => at(p, k, e, q))); } }
      g.line(dash[0], { stroke: shade(c, -0.5), width: 1.1, alpha: 0.5 * amp }).line(dash[1], { stroke: shade(c, 0.35), width: 1.1, alpha: 0.55 * amp });
    }
    g.line(ground.map(([x, y]) => [x, y + 3.2 * px]), { stroke: shade(dark, 0.42), width: 2.2, alpha: 0.7 * amp }).line(roof.map(([x, y]) => [x, y - 3 * px]), { stroke: shade(pale, -0.34), width: 2, alpha: 0.6 * amp }); // light falls from above
    g.line(roof, pen).line(ground, pen);
    const runs = []; let r = null; for (let i = 0; i <= n; i++) if (meet[i]) (r ??= [i, i])[1] = i; else if (r) { runs.push(r); r = null; }
    if (close > 0) g.line(runs.flatMap(([i, j]) => [under, over].map((p) => range(j - i + 1, (k) => [xs[i + k], -p[i + k]]))), { stroke: look.edge, width: 1.3, dash: [5, 5], alpha: 0.75 * close }); // where the tips would reach if they were not squashed
    for (const [i, j] of runs) { // the patch that touches: a pale sliver, thickest in the middle
      const m = (i + j) / 2, h = ((j - i) / 2) * phase(s.mark, 0, 0.9), L = (2 * h * step) / px; if (L < 1.5) continue;
      const pts = range(25, (k) => { const u = k / 12 - 1, q = clamp(m + u * h, 0, n), f = Math.min(n - 1, Math.floor(q)), v = lerp(a[f], a[f + 1], q - f), slope = clamp((a[Math.min(n, f + 4)] - a[Math.max(0, f - 4)]) / (8 * step), -2, 2), l = Math.hypot(1, slope), t = Math.min(7.5, L * 0.3) * px * Math.max(0, 1 - u * u) ** 0.45; return [[xs[f] + (q - f) * step + (slope / l) * -t, -v - t / l], [xs[f] + (q - f) * step + (slope / l) * t, -v + t / l]]; });
      g.poly([...pts.map((q) => q[0]), ...pts.map((q) => q[1]).reverse()], { fill: look.cream, stroke: look.edge, width: 1.5 });
    }
  });
}
