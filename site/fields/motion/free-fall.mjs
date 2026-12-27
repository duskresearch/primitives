import { clamp, hash, lerp, part, phase, polar, range, smooth } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { force } from "./parts.mjs";

// Meters, drawn at 100 units each. A hammer and a feather let go from 1 m, on Earth and on the Moon.
const TOP = 100, HX = -15, FX = 23, G = { earth: 9.81, moon: 1.62 }, V = { hammer: 45, feather: 1.1 }; // V: the speed at which air holds each one up, m/s
/** Height fallen after t seconds. Air pushes back with the square of the speed. */
const fell = (t, g, v, from = TOP) => Math.min(from, 100 * (v ? (v * v / g) * Math.log(Math.cosh((g * t) / v)) : 0.5 * g * t * t));

export default {
  ask: "Does a hammer fall faster than a feather?",
  live: true, still: 0,
  opening: { moon: 0, fall: 0, strobe: 0, heavy: 0, light: 0, bits: 0, stick: 1, lift: TOP },
  frame: [-62, -148, 112, 166], tall: [-58, -146, 106, 168],
  title: { set: { stick: 0 }, frame: [-31, -141, 68, 45], tall: [-28.5, -148, 63, 62], room: [0.3, 0, 0.98, 0.94], tallRoom: [0, 0.22, 1, 0.94], at: "tl" },
  beats: [
    { say: "Hold a hammer and a feather one meter up, and let go of both at once.", at: "r", set: {} },
    { say: "On Earth the hammer lands first. The feather drifts down after it.", at: "r", set: { fall: 0.5 } },
    { say: "Air pushes back on anything that moves through it. On the hammer, that push is tiny next to the weight.", at: "l", set: { fall: 0.36, heavy: 1, stick: 0 }, frame: [-33, -87, 80, 72], tall: [-38, -84, 47, 76] },
    { say: "On the feather, the push is nearly as big as the weight. The feather stops speeding up, and drifts.", at: "r", set: { fall: 0.36, light: 1, stick: 0 }, frame: [6, -87, 44, 47], tall: [8, -93, 40, 58] },
    { say: "Take the air away. On the Moon there is none.", at: "l", flood: "night", set: { moon: 1 }, frame: [-60, -150, 112, 172], tall: [-58, -160, 106, 176] },
    { say: "Now they fall side by side.", size: "l", at: "r", flood: "night", set: { moon: 1, fall: 0.86, strobe: 1 }, frame: [-58, -116, 104, 134], tall: [-58, -128, 106, 150] },
    { say: "Think of the hammer as a thousand small pieces, each as heavy as the feather. Gravity pulls every piece as hard as it pulls the feather, so every piece falls as fast as the feather does.", at: "l", flood: "night", set: { moon: 1, fall: 0.86, bits: 1, stick: 0 }, frame: [-29, -86, 62, 58], tall: [-29, -96, 60, 72] },
    { say: "Joined together they still fall that way. With no air to push back, heavy things and light things land at the same moment.", at: "r", flood: "night", set: { moon: 1, fall: 1.111, strobe: 1 }, frame: [-58, -114, 104, 134], tall: [-58, -128, 106, 150] },
  ],
  play: { say: "Lift them by the hammer, then let go. They leave a mark every tenth of a second. Try to make the feather land first.", at: "r", flood: "night", set: { moon: 1, fall: 0, strobe: 1 }, frame: [-62, -148, 112, 166], tall: [-58, -151, 106, 173] },
  buttons: [{ name: "earth", label: "Let go on Earth", from: 9, lasts: 3, set: { moon: 0 }, flood: "ground" }, { name: "moon", label: "Let go on the Moon", from: 9, lasts: 3, set: { moon: 1 }, flood: "night" }],
  handles: [{ key: "lift", min: 25, max: TOP, label: "Height, in centimeters", from: 9, value: (s) => `${Math.round(s.lift)} centimeters up. On Earth the hammer lands after ${landing(G.earth, V.hammer, s.lift).toFixed(1)} seconds and the feather after ${landing(G.earth, V.feather, s.lift).toFixed(1)}. On the Moon both take ${landing(G.moon, 0, s.lift).toFixed(1)}`, at: (s, env) => [HX - 1, where(s, env)(drop(s, env).t).h - 39], drag: (p) => -p[1] - 39 }],
  draw(g, s, env) {
    const { look } = env, { t, onMoon } = drop(s, env), at = where(s, env), now = at(t), K = onMoon;
    place(g, look, env, s.moon);
    // the meter stick slides in from the left when there is something to measure
    if (s.stick > 0.01) g.with({ at: [-48 * (1 - smooth(part(s.stick, 0.3, 1))), 0] }, () => meter(g, look));
    // in air the feather turns flat and rocks. In a vacuum it keeps its pose until it lands, then tips over
    const down = smooth(part(t, landing(G.earth, V.feather, s.lift), landing(G.earth, V.feather, s.lift) + 0.22)), lands = landing(G.moon, 0, s.lift);
    const rot = lerp(lerp(now.flat * (1.12 + 0.3 * Math.sin(t * 6.5)), 1.5, down), 1.5 * part(t, lands + 0.05, lands + 1.1) ** 2, K), near = (y) => 1 - clamp(-y / 130);
    g.shadow([HX, 0.6], 11 + 7 * near(now.h), 2.4, 0.16 + 0.34 * near(now.h)).shadow([now.x, 0.6], 6 + 9 * near(now.f), 2, 0.1 + 0.26 * near(now.f));
    // where they were, every tenth of a second. A dotted line joins the two marks made at the same moment
    if (s.strobe > 0) { const ink = env.hands && K < 0.5 ? look.edge : mix(look.ink, look.cream, smooth(s.moon)); for (let k = 0; k <= 12 && k / 10 <= t + 1e-6; k++) { const q = at(k / 10), up = q.h < -0.01, high = q.f < -0.01; if (up && high) g.line([[HX - 9, q.h], [HX, q.h], [q.x, q.f], [q.x + 9, q.f]], { stroke: ink, width: 0.9, alpha: s.strobe * 0.55, dash: [2, 4] }); if (up) g.circle([HX, q.h], 0.9, { fill: look.marble, alpha: s.strobe }); if (high) g.circle([q.x, q.f], 0.9, { fill: look.marble, alpha: s.strobe }); } }
    hammer(g, look, [HX, now.h], 1 - part(s.bits, 0.2, 0.36));
    if (s.bits > 0.01) pieces(g, look, now, s.bits);
    feather(g, look, [now.x, now.f], rot);
    // on the underside of each: its weight pulling down, and the air pushing up. Both weights are drawn the same length
    for (const [x, y, v, a] of [[HX, now.h + 0.05, V.hammer, s.heavy], [now.x, now.f + 0.5, V.feather, s.light]]) {
      const show = a * (1 - part(K, 0, 0.4)); if (show < 0.02) continue;
      const L = 22, share = Math.tanh((G.earth * t) / v) ** 2, grow = smooth(part(show, 0, 0.9)), up = L * share * grow, words = part(show, 0.75, 1);
      force(g, look, { at: [x - 2.7, y], dir: [0, 1], size: grow, per: L, thick: 1.5, color: look.edge });
      force(g, look, { at: [x + 2.7, y + up], dir: [0, -1], size: share * grow, per: L, thick: 1.5 });
      if (words > 0) g.label("weight", [x - 5.4, y + L - 3], { anchor: "end", alpha: words, size: 16 }).label("air", [x + 4.6, y + Math.max(1.6, 22 * g.px, L * share - 3)], { anchor: "start", alpha: words, size: 16, color: shade(look.marble, -0.45) });
    }
  },
  notes: {
    answer: "Only because of air. Air pushes back on both, and for a feather that push is soon as big as its weight, so it drifts. In free fall, with no air in the way, they land together. Gravity pulls harder on the hammer, but the hammer is harder to get moving by the same amount.",
    meet: [["The Moon, 1971", "Astronaut David Scott let go of a hammer and a falcon feather on Apollo 15. They landed together, on live television."], ["Drop towers", "Pumping the air out of a tall chamber lets engineers test equipment in free fall for a few seconds."], ["Coins and paper", "Lay a small scrap of paper on top of a coin and drop the coin flat. The paper stays with it, because the coin moves the air aside."]],
    number: ["9.8", "Meters per second, gained every second you fall near the Earth. On the Moon it is 1.6, so the same drop takes about two and a half times as long."],
    wrong: ["Heavier things fall faster.", "Only in air, which holds back things that are light for their size. In a vacuum a bowling ball and a feather hit the floor at the same moment."],
    about: { name: "Free fall", wiki: "https://en.wikipedia.org/wiki/Free_fall" }, see: ["mechanics/pendulum", "spaceflight/orbit"],
  },
};
/** Seconds a fall from lift centimeters takes. v is the speed at which air would hold the thing up, or 0 without air. */
const landing = (g, v, lift) => (v ? (v / g) * Math.acosh(Math.exp(((lift / 100) * g) / (v * v))) : Math.sqrt((2 * lift) / 100 / g));
/** What is falling now: for how long, and whether it is on the Moon (1) or on Earth (0). Between the two the story blends them. */
function drop(s, env) {
  const { earth = Infinity, moon = Infinity } = env.since, run = Math.min(earth, moon), going = env.hands && run < 60;
  return { t: going ? run : s.fall, onMoon: going ? (moon <= earth ? 1 : 0) : smooth(part(s.moon, 0.1, 0.8)) };
}
/** Both heights after u seconds, and how far the feather has rocked to the side. */
const where = (s, env) => { const { onMoon: K } = drop(s, env), fall = (u, v) => -s.lift + lerp(fell(u, G.earth, v, s.lift), fell(u, G.moon, 0, s.lift), K); return (u) => { const flat = smooth(part(u, 0.02, 0.4)); return { h: fall(u, V.hammer), f: fall(u, V.feather), flat, x: FX + (1 - K) * flat * Math.sin(u * 6.5) * 7 }; }; };
/** The floor: oak boards on Earth, dust and craters on the Moon. On the way between them the boards drop away, the air drains out from the top, and the dust comes up. */
function place(g, look, { view: [x0, y0, x1, y1], hands, tall }, m) {
  const w = x1 - x0 + 4, back = -7, X = x0 - 2, move = hands ? 0 : 1, low = Math.max(0, y1 + 26);
  if (m > 0 && m < 1 && move) g.flood(look.ground);
  if (m < 1) g.with({ at: [0, move * low * smooth(part(m, 0, 0.45))] }, () => {
    g.rect(X, back, w, 16, { fill: g.linear([0, back], [0, 9], [[0, shade(look.wood, -0.1)], [1, shade(look.wood, 0.16)]]) }); g.line([-3.6, 0.4, 4.9].map((y) => [[X, y], [x1 + 2, y]]), { stroke: shade(look.wood, -0.5), width: 1 });
    g.line(range(60, (i) => { const x = Math.floor(x0 / 20) * 20 + hash(i, 4) * w, y = back + 0.6 + hash(i, 5) * 15, l = 5 + hash(i, 6) * 16; return [[x, y], [x + l, y + 0.15]]; }), { stroke: shade(look.wood, -0.3), width: 0.7, alpha: 0.6 });
    g.rect(X, 18, w, 9, { fill: g.linear([0, 18], [0, 27], [[0, alpha(look.shadow, 0.4)], [1, alpha(look.shadow, 0)]]) }).rect(X, 9, w, 9.4, { fill: g.linear([0, 9], [0, 18.4], [[0, shade(look.wood, -0.18)], [1, shade(look.wood, -0.36)]]), stroke: look.edge, width: 1.2 }).line([[X, 9], [x1 + 2, 9]], { stroke: look.edge, width: 1.2 }).line([[X, back], [x1 + 2, back]], { stroke: look.edge, width: 1.2 });
  });
  if (m <= 0) return;
  // stars are points at any distance, and they stay dim where the words sit
  const quiet = (x, y) => { const u = (x - x0) / (x1 - x0), v = (y - y0) / (y1 - y0); return tall ? 1 : clamp(Math.max((Math.abs(v - 0.5) - 0.13) / 0.06, Math.min(u - 0.35, 0.6 - u) / 0.03)); };
  const sky = () => {
    g.rect(X, y0 - 2, w, y1 - y0 + 4, { fill: look.night });
    for (let i = 0; i < 130; i++) { const q = [-190 + hash(i, 1) * 380, -190 + hash(i, 2) * 175], a = (0.35 + hash(i, 6) * 0.6) * quiet(...q); if (a > 0.02) g.circle(q, g.px * (0.7 + hash(i, 3) ** 3 * 1.5), { fill: look.cream, alpha: a }); }
    const E = tall ? [37, -139] : [67, -96], R = tall ? 9 : 12; g.glow(E, R * 2.2, look.sea, 0.35); g.circle(E, R, { fill: look.sea });
    g.with({ clip: range(60, (i) => polar(R, (i / 60) * 6.2832, E)) }, () => { for (let i = 0; i < 9; i++) g.ellipse([E[0] + (hash(i, 21) - 0.5) * 1.7 * R, E[1] + (hash(i, 22) - 0.5) * 1.7 * R], R * (0.23 + hash(i, 23) * 0.46), R * (0.08 + hash(i, 24) * 0.115), { fill: look.cream, alpha: 0.8 }, -0.3); g.circle([E[0] + R * 0.69, E[1] + R * 0.38], R * 1.12, { fill: look.night, alpha: 0.82 }); });
  };
  const dust = () => { // low hills, then the dust
    const hill = (h, s, c) => g.poly([[X, 12], ...range(61, (i) => { const x = lerp(X, x1 + 2, i / 60); return [x, -7 - h * (0.5 + 0.5 * Math.sin(x * 0.021 + s) * Math.cos(x * 0.013 + s * 2))]; }), [x1 + 2, 12]], { fill: c, stroke: look.edge, width: 1 });
    hill(13, 1.2, shade(look.steel, -0.42)); hill(4, 3.1, shade(look.steel, -0.22));
    g.rect(X, -7, w, Math.max(1, y1 + 12), { fill: g.linear([0, -7], [0, 40], [[0, shade(look.steel, 0.04)], [1, shade(look.steel, 0.22)]]) });
    for (let i = 0; i < 34; i++) { const q = [-190 + hash(i, 7) * 380, 7 + hash(i, 8) ** 1.4 * 60], r = 1.5 + hash(i, 9) ** 2 * 11 * (0.4 + q[1] / 60); g.ellipse(q, r, r * 0.3, { fill: shade(look.steel, -0.34) }).ellipse([q[0] + r * 0.05, q[1] + r * 0.07], r * 0.92, r * 0.23, { fill: shade(look.steel, -0.08) }).line(range(13, (k) => { const a = 0.25 + (k / 12) * 2.6; return [q[0] + Math.cos(a) * r * 1.03, q[1] + Math.sin(a) * r * 0.33]; }), { stroke: shade(look.steel, 0.55), width: 1 }); }
  };
  if (!move) return g.with({ alpha: smooth(m) }, () => { sky(); dust(); });
  const edge = lerp(y0 - 3, y1 + 3, smooth(part(m, 0.08, 0.72)));
  g.with({ clip: [[X, y0 - 3], [x1 + 2, y0 - 3], [x1 + 2, edge], [X, edge]] }, sky);
  if (m < 0.72) g.line([[X, edge], [x1 + 2, edge]], { stroke: look.edge, width: 1.6 });
  if (m > 0.4) g.with({ at: [0, low * (1 - smooth(part(m, 0.4, 1)))] }, dust);
}
/** A wooden meter stick standing behind them. */
function meter(g, look) {
  const x = -46, w = space(g, { yaw: -24, pitch: 10, at: [x, -1.5] }); w.box({ at: [0, 0, 0], size: [7, 1.4, 103], color: mix(look.wood, look.cream, 0.35) }).done();
  const c = Math.cos(0.4189), r = x + 3.2 * c + 0.2; g.line(range(101, (i) => [[r, -1.6 - i], [r - (i % 10 ? (i % 5 ? 1.1 : 1.8) : 2.8), -1.6 - i - (i % 10 ? 0 : 0)]]), { stroke: look.edge, width: 0.8 });
  for (let i = 1; i <= 10; i++) g.type(String(i * 10), [x - 1.1, -1.6 - i * 10 + 0.1], 2.5, { fill: look.edge, align: "center" });
}
// Both are placed by their lowest point.
function hammer(g, look, at, a) {
  if (a < 0.02) return; g.with({ alpha: a }, () => {
    const w = space(g, { yaw: -24, pitch: 12, at });
    w.extrude({ shape: [[-10, 0], [-10, -5.6], [-5.8, -5.6], [-4.9, -4.9], [3, -4.9], [7.5, -3.6], [11.5, -1.3], [11.5, -0.7], [7, -0.5], [3, -0.4], [-4.9, -0.6], [-5.8, 0]], h: 5, axis: "y", at: [0, -2.5, 0], color: look.steel, gloss: 0.5 });
    w.lathe({ profile: [[2.3, 4.6], [2.2, 8.2]], n: 28, color: shade(look.steel, -0.15), creases: [1], layer: 1 }).lathe({ profile: [[1.6, 8], [1.55, 14], [1.9, 21], [2.25, 27], [2.1, 31], [2.5, 35.5], [2.3, 37.6], [1.2, 38.6], [0.1, 38.8]], n: 32, color: look.wood, gloss: 0.35, layer: 2 }).done();
    // light along the upper edge of the steel, and a pale band where the cheek is worn smooth
    const cheek = (list) => list.map(([x, z]) => w.p([x, -2.5, z])); g.poly(cheek([[-9.9, 3.9], [-5.6, 3.9], [-4.9, 3.6], [3, 3.6], [6.6, 2.7], [8.8, 1.7], [4, 2.4], [-9.9, 2.5]]), { fill: shade(look.steel, 0.5), alpha: 0.3 });
    g.line(cheek([[-9.8, 5.4], [-5.9, 5.4], [-5, 4.7], [2.9, 4.7], [7.4, 3.4], [11.2, 1.25]]), { stroke: shade(look.steel, 0.7), width: 1.5 }).line(cheek([[-9.8, 0.2], [-5.7, 0.2], [-4.8, 0.8], [3, 0.6], [11.2, 0.85]]), { stroke: shade(look.steel, -0.35), width: 1.5, alpha: 0.7 });
    const c = Math.cos(0.2094); g.line([-0.7, 0.2, 0.9].map((k, i) => range(12, (j) => [at[0] + k + Math.sin(j * 0.5 + i) * 0.12, at[1] - (10 + i * 2 + j * 1.9) * c])), { stroke: shade(look.wood, -0.4), width: 0.7, alpha: 0.6 });
  });
}
// how wide the handle is, z centimeters up
const GIRTH = [[8, 1.6], [14, 1.55], [21, 1.9], [27, 2.25], [31, 2.1], [35.5, 2.5], [37.6, 2.3], [38.8, 1.1]], girth = (z) => { const i = clamp(GIRTH.findIndex((q) => q[0] >= z), 1, 7), [a, b] = [GIRTH[i - 1], GIRTH[i]]; return lerp(a[1], b[1], clamp((z - a[0]) / (b[0] - a[0]))); };
/** The same hammer as a thousand pieces of equal weight, coming slightly apart: 930 of steel, and 70 of wood, which are bigger because wood is so much lighter. One of them moves over to the feather. */
function pieces(g, look, { h: y, f, x }, k) {
  const a = part(k, 0, 0.22), e = smooth(part(k, 0.25, 0.85)), put = (px, pz, w, h, fill) => g.rect(HX + px * (1 + 0.16 * e) - w / 2, y - pz * 0.978 * (1 + 0.12 * e) - h / 2, w, h, { fill, alpha: a }), lone = 50 * 15 + 8;
  const head = (i) => { const v = i % 15, px = -9.85 + Math.floor(i / 15) * 0.37, hi = px < -5.6 ? 5.5 : px < 3 ? 4.8 : 4.8 - (px - 3) * 0.42; return [px, lerp(px < -5.6 ? 0.1 : 0.5, hi, (v + 0.5) / 15), (hi / 15) * 0.8]; };
  for (let i = 0; i < 870; i++) if (i !== lone) { const [px, pz, h] = head(i); put(px, pz, 0.31, h, shade(look.steel, 0.4 - hash(i, 31) * 0.42)); }
  for (let i = 0; i < 60; i++) put(-2 + (i % 10) * 0.444, 5.1 + Math.floor(i / 10) * 0.56, 0.37, 0.45, shade(look.steel, 0.2 - hash(i, 32) * 0.4));
  for (let i = 0; i < 70; i++) { const z = 8.75 + Math.floor(i / 2) * 0.865, r = girth(z); put((i % 2 ? 0.5 : -0.5) * r, z, r * 0.88, 0.7, shade(look.wood, 0.28 - hash(i, 33) * 0.36)); }
  const go = smooth(part(k, 0.45, 0.95)), [px, pz] = head(lone), q = [lerp(HX + px * (1 + 0.16 * e), x - 10.5, go), lerp(y - pz * (1 + 0.12 * e), f - 1.4, go) - 5 * Math.sin(Math.PI * go)], pull = 8 * smooth(part(k, 0.8, 1));
  g.rect(q[0] - 0.22, q[1] - 0.18, 0.44, 0.36, { fill: look.marble, alpha: a }).circle(q, 1.1, { stroke: look.marble, width: 1.5, alpha: part(k, 0.4, 0.7) });
  if (pull > 0.4) for (const c of [q[0], x]) g.arrow([c, f + 0.6], [c, f + 0.6 + pull], { stroke: look.cream, thick: 0.5 });
}
const curve = (u) => [2.6 * Math.sin(u * 1.9) - 0.6, -29 * u], vane = (u, wide) => { const v = part(u, 0.17, 1); return (wide ? 4.7 : 2) * Math.sin(Math.PI * clamp(v) ** 0.72) ** 0.62 * (wide ? 1 - 0.42 * Math.max(0, 1 - Math.abs(v - 0.56) / 0.045) : 1); };
function feather(g, look, [x, y], rot) {
  const half = 14.5; g.with({ at: [x, y - half * Math.abs(Math.cos(rot)) - 1.6 * Math.abs(Math.sin(rot))], rot }, () => g.with({ at: [0, half] }, () => {
    const us = range(61, (i) => 0.17 + (0.83 * i) / 60), up = 2.4, L = us.map((u) => { const c = curve(u); return [c[0] - vane(u, 0), c[1] - up * Math.min(1, vane(u, 0) / 2)]; }), R = us.map((u) => { const c = curve(u); return [c[0] + vane(u, 1), c[1] - up * Math.min(1, vane(u, 1) / 3)]; }), mid = us.map(curve);
    const bar = mix(look.wood, look.edge, 0.42);
    g.poly([...L, ...[...R].reverse()], { fill: g.linear([-3, 0], [6, 0], [[0, shade(look.cream, -0.1)], [0.45, look.cream], [1, shade(look.cream, -0.2)]]) });
    for (let k = 0; k < 8; k++) { const a = 5 + k * 6.4, f = (v, i) => { const j = clamp(i, 0, 59.99), n = Math.floor(j), t = j - n; return [lerp(v[n][0], v[n + 1][0], t), lerp(v[n][1], v[n + 1][1], t)]; }; g.poly([f(mid, a), f(R, a - 1.2), f(R, a + 2.1), f(mid, a + 2.2)], { fill: bar, alpha: 0.62 }).poly([f(mid, a), f(L, a - 0.6), f(L, a + 1.8), f(mid, a + 2.2)], { fill: bar, alpha: 0.5 }); }
    g.line(range(58, (i) => [mid[i], R[Math.min(60, i + 2)]]).concat(range(58, (i) => [mid[i], L[Math.min(60, i + 2)]])), { stroke: shade(look.cream, -0.5), width: 0.6, alpha: 0.55 });
    g.poly([...L, ...[...R].reverse()], { stroke: look.edge, width: 1.1 });
    g.line(range(26, (i) => { const u = 0.115 + i * 0.0032, c = curve(u), k = i % 2 ? 1 : -1, l = 0.24 + 0.2 * hash(i, 41) + i * 0.004, lift = 0.7 + 0.6 * hash(i, 42); return range(7, (j) => [c[0] + k * j * l, c[1] - Math.sin(j * 0.42) * lift + (j / 6) ** 2 * 1.3 * hash(i, 43)]); }), { stroke: shade(look.cream, -0.06), width: 0.8, alpha: 0.9 }); // the down at the foot of the vane
    const shaft = range(41, (i) => curve(i / 40)); g.line(shaft, { stroke: look.edge, thick: 0.62, cap: "round" }).line(shaft, { stroke: shade(look.cream, 0.2), thick: 0.3, cap: "round" });
  }));
}
