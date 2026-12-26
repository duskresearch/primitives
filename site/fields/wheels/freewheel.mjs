import { TAU, add, clamp, dist, lerp, mod, phase, polar, rad, range, smooth, through, unit } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { KIND, LINK, chain, chainPath, chainPins, seat, sprocketR, sprocketShape } from "./parts.mjs";

// Seen from the chain's side, cut open. Millimeters, angles clockwise from the right. The bicycle rides to the right.
// The steel ring carries the cog's teeth outside and 24 sloped teeth inside. The blue hub, screwed to the wheel, carries three pawls.
const N = 24, STEP = TAU / N, ROOT = 25.6, TIP = 22.5, SEAT = 25.3, PIVOT = 19.2, LONG = 12.2, TEETH = 18, RING = [425, 64], W = 0.62;
const behind = (r) => Math.acos(clamp((PIVOT * PIVOT + r * r - LONG * LONG) / (2 * PIVOT * r), -1, 1)); // the pawl's tip trails its pivot by this much
const REST = behind(SEAT), DROP = STEP + behind(TIP) - REST; // coasting this far past a tooth, the tip falls off its slope
const PAWL = rad(-60), FACE = PAWL - REST;
/** Where a pawl's tip rides, when the hub is `d` ahead of the tooth it last fell behind. */
const ride = (d) => { let r = SEAT; for (let i = 0; i < 14; i++) r = lerp(SEAT, TIP, clamp((d + REST - behind(r)) / STEP)); return r; };
const PATH = chainPath([{ at: [0, 0], teeth: TEETH }, { at: RING, teeth: 48 }]), LINKS = chainPins(PATH).length - 1;
const LEN = PATH.reduce((s, p, i) => s + dist(p, PATH[(i + 1) % PATH.length]), 0), PITCH = LEN / LINKS, SEAT0 = seat(chainPins(PATH), [0, 0], TEETH);
const TICK = (KIND.bike.roll * TAU) / N, half = (a) => mod(a + Math.PI, TAU) - Math.PI;

// The last beat pedals, rests and pedals again. A, B, C, D: how far the wheel turns while the feet push, while the ring slows down, while it waits, and while it hurries to catch up.
const A = 1.9, B = 0.6, D = 0.9, C = TAU / 3 - B / 2 - 0.1 * D, LOOP = A + B + C + D, EDGE = DROP - STEP, FLICK = 0.024;
function rest(t) {
  const all = W * t + 2.55, x = mod(all, LOOP), b = clamp((x - A) / B), d = clamp((x - A - B - C) / D);
  return { gain: B * (b ** 3 - b ** 4 / 2) + clamp(x - A - B, 0, C) + D * (d - 0.9 * d * d), away: x > A && d < 0.555, rounds: Math.floor(all / LOOP) };
}
/** Up close, the feet push, ease off by half a tooth and push again: how far the ring has backed away, and how hard it pushes. */
const foot = (t) => { const q = mod(t / 3.6, 1); return { gap: 0.55 * STEP * (q < 0.8 ? smooth((q - 0.55) / 0.2) : 1 - clamp((q - 0.8) / 0.09) ** 2), force: q > 0.5 ? clamp((q - 0.89) / 0.08) + 1 - clamp((q - 0.5) / 0.05) : 1 }; };

/** Every angle, from the numbers of the page and the clock. The hub is never behind the ring. ticks: how many times a pawl has fallen. fell: 1 as a tip leaves its slope, 0 once the spring has set it down. */
function turns(s, t) {
  const live = half(W * t) * (1 - s.hold) * (1 - s.hand), P = rest(t), F = foot(t), free = 1 - s.hand;
  const lag = (s.coast * mod(W * t, TAU / 3) + s.pump * P.gain + s.push * F.gap) * free, k = clamp(s.coast + (P.away ? s.pump : 0));
  const hub = live + rad(s.wheel) * s.hand, cog = live - lag + rad(s.cog) * s.hand, d = hub - cog, byHand = s.hand > 0.99;
  let m = byHand ? Math.round(s.tooth) : Math.floor((d - EDGE * k) / STEP + 1e-6); if (m < 0 && s.coast < 0.5) m = 0;
  const e = d - m * STEP - EDGE * k, sure = byHand ? 0 : m > 0 ? (s.pump > 0.5 && !P.away ? 0 : 1) : s.coast ** 8;
  return { hub, cog, d: clamp(d - m * STEP, 0, DROP), fell: sure * (1 - smooth(e / FLICK)), top: Math.min(DROP, STEP + EDGE * k), sound: sure * smooth(e / FLICK) * clamp(1 - e / (STEP * 0.6)), force: s.push * F.force,
    ticks: byHand ? m : s.pump > 0.5 ? P.rounds * 8 + (P.away ? m : 8) : Math.floor((W * t - EDGE) / STEP),
    crank: half((W * t - s.pump * (P.rounds * TAU / 3 + P.gain)) * TEETH / 48) * (1 - s.coast) * free * (1 - s.hold) + rad(s.cog) * s.hand * TEETH / 48 };
}

function wheel(g, look, hub, view) {
  const R = KIND.bike.R, ring = (r) => range(120, (i) => polar(r, (i / 120) * TAU)), wide = view[2] - view[0], big = wide > 260, corner = Math.max(...[0, 2].flatMap((i) => [1, 3].map((j) => Math.hypot(view[i], view[j]))));
  const far = lerp(0.08, 1, phase(wide, 260, 640)), soft = (c) => g.radial([0, 0], 300, [[0, c], [0.14, c], [0.3, alpha(c, far)], [1, alpha(c, far)]]); // up close, the spokes melt into the page
  const spokes = [[], []];
  for (let j = 0; j < 36; j++) { const a = hub + (j / 36) * TAU, lead = (j >> 1) % 2 ? 1 : -1; spokes[j % 2].push([polar(27, a + lead * rad(60)), polar(298, a)]); }
  spokes.forEach((l, k) => { const c = k ? look.steel : shade(look.steel, -0.34); g.line(l, { stroke: soft(look.edge), thick: 2 + 1.5 * g.px }).line(l, { stroke: soft(c), thick: 2 }); if (!big) g.line(l.map((q) => q.map(([x, y]) => [x - 0.4, y - 0.4])), { stroke: soft(shade(c, 0.5)), thick: 0.5 }); });
  if (corner < 288) return;
  g.poly([ring(R), ring(316)], { fill: g.linear([-R, -R], [R, R], [[0, shade(look.rubber, 0.24)], [0.5, look.rubber], [1, shade(look.rubber, -0.3)]]), stroke: look.edge, width: 1.4, rule: "evenodd" });
  g.poly([ring(325), ring(314)], { fill: look.tan, stroke: look.edge, width: 0.8, rule: "evenodd" });
  g.poly([ring(314), ring(296)], { fill: g.linear([-300, -300], [300, 300], [[0, shade(look.steel, 0.4)], [0.5, look.steel], [1, shade(look.steel, -0.35)]]), stroke: look.edge, width: 1.1, rule: "evenodd" }).circle([0, 0], 308, { stroke: shade(look.steel, -0.35), width: 0.7 });
  g.line(range(36, (j) => [polar(294, hub + (j / 36) * TAU), polar(303, hub + (j / 36) * TAU)]), { stroke: look.brass, thick: 3.4 });
  const m = hub + rad(-14); g.poly([...range(9, (i) => polar(R, m + rad(-3 + i * 0.75))), ...range(9, (i) => polar(316, m + rad(3 - i * 0.75)))], { fill: look.mark, stroke: look.edge, width: 0.9 });
}

function crankset(g, look, turn, pins, front) {
  const arm = (a, c) => { const e = polar(170, a, RING), n = polar(1, a + Math.PI / 2), o = (p, k) => add(p, n, k); g.poly([o(RING, -13), o(e, -9), polar(11, a, e), o(e, 9), o(RING, 13), polar(-14, a, RING)], { fill: g.linear(o(RING, -13), o(RING, 13), [[0, shade(c, 0.3)], [1, shade(c, -0.3)]]), stroke: look.edge, width: 1.2 }); g.rect(e[0] - 44, e[1] - 11, 88, 22, { r: 5, fill: g.linear([0, e[1] - 11], [0, e[1] + 11], [[0, shade(look.rubber, 0.25)], [1, shade(look.rubber, -0.3)]]), stroke: look.edge, width: 1.1 }).circle(e, 6, { fill: look.steel, stroke: look.edge, width: 0.9 }); };
  if (!front) return arm(turn + Math.PI, shade(look.steel, -0.3));
  const R = sprocketR(48), at = (r, a) => polar(r, a, RING), hole = range(60, (i) => at(R - 17, (i / 60) * TAU));
  for (let i = 0; i < 5; i++) { const a = turn + ((i + 0.5) / 5) * TAU; g.poly([at(20, a - 0.6), at(R - 14, a - 0.09), at(R - 14, a + 0.09), at(20, a + 0.6)], { fill: look.steel, stroke: look.edge, width: 1 }); }
  g.poly([sprocketShape(48, seat(pins, RING, 48)).map((p) => add(p, RING)), hole], { fill: g.linear(at(R, -2.3), at(R, 0.8), [[0, shade(look.steel, 0.28)], [0.5, look.steel], [1, shade(look.steel, -0.28)]]), stroke: look.edge, width: 1.2, rule: "evenodd" });
  g.circle(RING, 24, { fill: shade(look.steel, 0.1), stroke: look.edge, width: 1.1 }); arm(turn, look.steel); g.circle(RING, 8, { fill: shade(look.steel, -0.4), stroke: look.edge, width: 1 });
}

function road(g, look, view, hub, k) {
  const y = KIND.bike.R - 2, [x0, , x1, y1] = view; if (y1 < y) return;
  g.poly([[x0, y], [x1, y], [x1, y + 30], [x0, y + 30]], { fill: mix(look.ground, look.rule, 0.5) }).poly([[x0, y + 30], [x1, y + 30], [x1, y1 + 9], [x0, y1 + 9]], { fill: look.rule }).line([[x0, y], [x1, y]], { stroke: look.edge, width: 1.1 });
  g.ellipse([4, y + 9], 120, 10, { fill: alpha(look.shadow, 0.36) });
  const run = mod((hub - DROP) / STEP, 1) * TICK, n0 = Math.ceil((x0 - 40) / TICK), top = (n) => -n * TICK - run;
  for (let n = 0; n < -n0 + 1; n++) { const x = top(n), h = 26 * k * clamp((-x + 1) / 26); if (h > 0.5) g.poly([[x - 5, y + 2], [x + 5, y + 2], [x + 5 - h * 0.35, y + 2 + h], [x - 5 - h * 0.35, y + 2 + h]], { fill: look.mark, stroke: look.edge, width: 0.8 }); }
  if (k > 0.6) { const a = top(1) - 11, b = top(2) - 11; g.with({ alpha: phase(k, 0.6, 0.95) }, () => g.dim([b, y + 44], [a, y + 44], "9 cm", { size: 15 })); }
}

/** The freewheel itself: ring, hub, pawls, springs. */
function core(g, look, { hub, cog, d, fell, top, sound, force }, s) {
  const steel = look.steel, dark = shade(steel, -0.62), blue = look.enamel, ring = (r, n = 90) => range(n, (i) => polar(r, (i / n) * TAU)), close = 1 / g.px > 7;
  g.circle([0, 0], ROOT + 1.6, { fill: shade(look.edge, 0.06) });
  // hub, with a pocket for each pawl
  const pocket = (a) => [polar(21.9, a + 0.2), polar(17, a + 0.17), polar(15.9, a - 0.05), polar(16.2, a - 0.4), polar(17.2, a - 0.8), polar(21.9, a - 0.87)];
  g.circle([0, 0], 21.4, { fill: g.linear([-19, -19], [19, 19], [[0, shade(blue, 0.3)], [0.45, blue], [1, shade(blue, -0.32)]]), stroke: look.edge, width: 1.3 });
  for (let i = 0; i < 3; i++) { const a = hub + PAWL + (i * TAU) / 3, q = pocket(a); g.poly([...q, ...range(12, (j) => polar(21.9, a - 0.87 + (j / 11) * 1.07))], { fill: shade(blue, -0.6) }).line(q, { stroke: look.edge, width: 1.3 }); } // cut into the rim, so the pawl can swing out
  g.poly(range(3, (i) => { const a = hub + PAWL + (i * TAU) / 3; return [...range(25, (j) => polar(21.3, a + 0.24 + (j / 24) * 0.96)), ...range(25, (j) => polar(20.75, a + 1.2 - (j / 24) * 0.96))]; }), { fill: shade(blue, 0.36) });
  const m = hub + PAWL + 0.7; g.poly([...range(5, (i) => polar(21.4, m - 0.15 + i * 0.075)), ...range(5, (i) => polar(13.4, m + 0.15 - i * 0.075))], { fill: look.mark, stroke: look.edge, width: 0.9 });
  g.circle([0, 0], 14.6, { stroke: shade(blue, -0.45), width: 1 }).circle([0, 0], 13.2, { fill: g.linear([-10, -10], [10, 10], [[0, shade(blue, -0.3)], [1, shade(blue, 0.12)]]), stroke: look.edge, width: 0.9 });
  g.poly(range(6, (i) => polar(9.8, hub + (i / 6) * TAU)), { fill: g.linear([-9, -9], [9, 9], [[0, shade(steel, 0.35)], [0.5, shade(steel, -0.05)], [1, shade(steel, -0.35)]]), stroke: look.edge, width: 1.1, join: "round" });
  g.circle([0, 0], 5, { fill: shade(steel, -0.2), stroke: look.edge, width: 1 }).circle([0, 0], 3.9, { stroke: shade(steel, -0.5), width: 0.7 }).circle([-0.5, -0.5], 1.5, { fill: shade(steel, -0.5) });
  // the ring: each inner tooth is a steep face and a long slope
  const inner = range(N, (k) => { const a = cog + FACE + k * STEP; return [polar(ROOT, a), ...range(5, (j) => polar(lerp(ROOT, TIP + 0.3, (j + 1) / 5), a + (STEP * 0.95 * (j + 1)) / 5)), polar(TIP + 0.5, a + STEP * 0.998)]; }).flat();
  const outer = sprocketShape(TEETH, SEAT0 + cog), metal = g.linear([-30, -30], [30, 30], [[0, shade(steel, 0.3)], [0.4, steel], [1, shade(steel, -0.3)]]);
  g.with({ at: [0.5, 0.7] }, () => g.poly([ring(27.4), inner], { fill: alpha(look.edge, 0.55), rule: "evenodd" }));
  // pawls and their springs
  const r = lerp(ride(d), ride(top), fell), lag = behind(r);
  for (let i = 0; i < 3; i++) {
    const a = hub + PAWL + (i * TAU) / 3, P = polar(PIVOT, a), T = polar(r, a - lag), ax = unit([T[0] - P[0], T[1] - P[1]]), rd = unit(T), up = [-ax[1], ax[0]], n = up[0] * rd[0] + up[1] * rd[1] > 0 ? up : [-up[0], -up[1]], at = (u, v) => [P[0] + ax[0] * u + n[0] * v, P[1] + ax[1] * u + n[1] * v];
    const touch = at(LONG * 0.76, -2.3), leaf = through([polar(17.7, a - 0.01), polar(16.7, a - 0.36), polar(17.1, a - 0.6), polar(18.2, a - 0.72), polar(19.2, a - 0.68).map((v, k) => lerp(v, touch[k], 0.25)), touch], 10); // a hairpin, squeezed between the hub and the pawl
    g.line(leaf, { stroke: look.edge, thick: 0.62 + 1.6 * g.px, cap: "round" }).line(leaf, { stroke: shade(look.brass, 0.4), thick: 0.62, cap: "round" });
    const back = Math.atan2(-ax[1], -ax[0]), sg = n[0] * -ax[1] + n[1] * ax[0] > 0 ? 1 : -1, boss = range(21, (j) => polar(2.4, back + sg * (1.7 - (j / 20) * 3.4), P)), lo = add(T, rd, -2.7);
    const top = dist(boss[0], T) < dist(boss[0], lo) ? boss : [...boss].reverse(), shape = [...top, at(LONG * 0.45, -2.05), at(LONG * 0.82, -2.2), lo, T, at(LONG * 0.84, 0.05), at(LONG * 0.6, 0), at(LONG * 0.36, 0.9)];
    const outline = n[0] * (boss[0][0] - P[0]) + n[1] * (boss[0][1] - P[1]) > 0 ? shape : [...[...boss].reverse(), ...shape.slice(21)];
    g.poly(outline, { fill: g.linear(at(0, 3), at(0, -3), [[0, shade(look.brass, 0.36)], [0.45, look.brass], [1, shade(look.brass, -0.34)]]), stroke: look.edge, width: 1.3, join: "round" });
    g.circle(P, 1.15, { fill: shade(look.brass, -0.42), stroke: look.edge, width: 0.9 }); if (close) g.line([at(LONG * 0.5, -0.4), at(LONG * 0.84, -0.4)], { stroke: shade(look.brass, 0.7), width: 1.4, alpha: 0.8, cap: "round" });
  }
  g.poly([outer, inner], { fill: metal, stroke: look.edge, width: 1.35, rule: "evenodd" });
  // the edge of every tooth is filed. The light comes from the upper left, so it catches the edges that look that way
  if (close) {
    const n = inner.length, out = inner.map((p, i) => { const q = inner[(i + 1) % n], u = unit([q[0] - p[0], q[1] - p[1]]); return [u[1], -u[0]]; }); // the way into the metal, for each edge
    const rim = inner.map((p, i) => { const a = out[(i + n - 1) % n], b = out[i], f = 0.4 / Math.max(0.35, 1 + a[0] * b[0] + a[1] * b[1]); return [p[0] + (a[0] + b[0]) * f, p[1] + (a[1] + b[1]) * f]; }); // corners are mitered
    inner.forEach((p, i) => { const e = (i + 1) % n, x = 0.6 * out[i][0] + 0.8 * out[i][1], c = shade(steel, x > 0 ? 0.75 * x : 0.42 * x); g.poly([p, inner[e], rim[e], rim[i]], { fill: c, stroke: c, width: 0.6 }); });
  }
  g.line([...inner, inner[0]], { stroke: look.edge, width: 1.35 });
  g.circle([0, 0], 30.9, { stroke: shade(steel, -0.35), width: 0.8 }).circle([0, 0], 27.3, { stroke: shade(steel, -0.3), width: 0.7 });
  // the sound: short strokes on the ring, fresh after each fall
  if (sound > 0.01) for (let i = 0; i < 3; i++) { const a = hub + PAWL + (i * TAU) / 3 - lag, out = 28 + (1 - sound) * 0.7; g.line([-0.1, 0, 0.1].map((q) => [polar(out, a + q), polar(out + (q ? 2.2 : 2.7) * Math.sqrt(sound), a + q * 1.25)]), { stroke: look.ink, width: 4, alpha: sound, cap: "round" }); }
  if (force > 0.01) { const T = hub + FACE, k = force; g.arrow(polar(28.4, T - 0.5), polar(27.4, T - 0.5 + 0.42 * k), { stroke: look.ink, width: 6, head: 22, alpha: phase(k, 0, 0.3) }).arrow(polar(19.4, hub + PAWL + 0.17), polar(19, hub + PAWL + 0.17 + 0.33 * k), { stroke: look.cream, width: 6, head: 22, alpha: phase(k, 0.3, 0.6) }); }
}

/** The cover, screwed to the hub. It travels off to the upper left. */
function cover(g, look, hub, s) {
  const steel = look.steel, dark = shade(steel, -0.62), blue = look.enamel, ring = (r) => range(90, (i) => polar(r, (i / 90) * TAU));
  const c = s.open * s.open; if (s.open < 0.995) g.with({ at: [-430 * c, -330 * c], rot: hub - s.open * 1.4 }, () => {
    g.with({ at: polar(0.8 + 26 * c, Math.PI / 4 - hub + s.open * 1.4) }, () => g.circle([0, 0], 26.2, { fill: alpha(look.shadow, 0.35) }));
    g.poly([ring(26.2), ring(10.6)], { fill: g.linear(polar(26, -2.36 - hub), polar(26, 0.78 - hub), [[0, shade(blue, 0.38)], [0.5, blue], [1, shade(blue, -0.3)]]), stroke: look.edge, width: 1.3, rule: "evenodd" });
    for (const q of [24.4, 13]) g.circle([0, 0], q, { stroke: shade(blue, -0.4), width: 0.8 });
    for (const q of [0, Math.PI]) g.circle(polar(18.6, q + 0.4), 1.7, { fill: dark, stroke: look.edge, width: 0.9 });
    const e = PAWL + 0.7; g.poly([...range(5, (i) => polar(25.6, e - 0.15 + i * 0.075)), ...range(5, (i) => polar(13.4, e + 0.15 - i * 0.075))], { fill: look.mark, stroke: look.edge, width: 0.9 });
  });
}

const GRIP = 48, whole = [-58, -50, 116, 100], full = [0, 0, 1, 1];
export default {
  ask: "Why can a bicycle roll on after the pedals stop?",
  live: true, still: 1.33,
  opening: { coast: 1, hold: 0, open: 1, push: 0, pump: 0, marks: 0, hand: 0, cog: 0, wheel: 0, tooth: 0, left: 0, right: 0 },
  frame: whole, tall: [-46, -56, 92, 112],
  title: { set: { left: 0.85 }, frame: [-108, -47, 160, 100], tall: [-47, -58, 94, 112], room: full },
  beats: [
    { say: "The pedals have stopped, and so has the chain. The back wheel rolls on without them.", at: "tl", set: { open: 0 }, frame: [-420, -330, 1120, 730], tall: [-215, -800, 870, 1330] },
    { say: "Under the cover is a steel ring that the chain turns, and a blue hub fixed to the wheel. Three brass fingers, called pawls, stand between them.", at: "l", set: { coast: 0, left: 1 }, frame: [-46, -46, 94, 92], tall: [-43, -50, 86, 100] },
    { say: "Pedal, and a steep tooth of the ring meets the end of each pawl. The tooth pushes the pawl, the pawl pushes the hub, and the wheel turns.", at: "bl", on: "enamel", set: { coast: 0, hold: 1, push: 1 }, frame: [-16.6, -34.4, 41.6, 26], tall: [-9, -57, 26, 56.3], room: full, tallRoom: full },
    { say: "Stop pedaling, and the hub runs ahead of the ring. Seen from the hub, the slope of each tooth presses the pawl down. At the end of the slope a spring flicks it up. Tick.", at: "bl", on: "enamel", set: { hold: 1 }, frame: [-15, -30.5, 32.8, 20.5], tall: [-7.5, -46.5, 20, 43.3], room: full, tallRoom: full },
    { say: "Now stand beside the bicycle. The ring waits with the chain while the hub turns inside it, ticking 24 times in every turn. That is one tick for each 9 centimeters of road.", at: "l", on: "rule", set: { marks: 1 }, frame: [-350, -80, 520, 480], tall: [-235, -200, 330, 625] },
    { say: "The teeth push only one way, so the wheel can run ahead.", size: "l", at: "r", set: { coast: 0, pump: 1, right: 1 }, frame: [-50, -55, 116, 110], tall: [-44, -54, 88, 108], room: [0, 0, 0.66, 1] },
  ],
  play: { say: "Turn the steel ring forward, and the wheel comes with it. Then turn it back, and try to take the wheel along.", at: "l", set: { hand: 1, coast: 0, hold: 1, pump: 0, left: 1, right: 0 }, frame: [-52, -50, 118, 100], tall: [-44, -54, 88, 108] },
  handles: [{ keys: ["cog", "wheel", "tooth"], ranges: [[-1080, 1080], [-1080, 1440], [-300, 300]], label: ["Steel ring, in degrees", null, null], from: 7, at: (s) => polar(29.2, rad(s.cog + GRIP)),
    value: (s) => { const way = (d) => (Math.abs(d) < 1 ? "where it began" : `${Math.abs(Math.round(d))} degrees ${d > 0 ? "forward" : "back"}`), n = Math.round(s.tooth); return `The steel ring stands ${way(s.cog)}, the wheel ${way(s.wheel)}. ${n > 0 ? `${n} tick${n > 1 ? "s" : ""} so far` : "No ticks yet"}`; },
    drag: (p, s) => {
      const cog = clamp(s.cog + (mod((Math.atan2(p[1], p[0]) * 360) / TAU - GRIP - s.cog + 180, 360) - 180), -1080, 1080), deg = 360 / N, fall = (DROP * 360) / TAU; let m = Math.round(s.tooth), wheel = s.wheel;
      while (wheel - cog >= m * deg + fall) m++; // the pawl drops behind the next tooth
      if (wheel - cog < m * deg) wheel = cog + m * deg; // the tooth pushes
      return { cog, wheel, tooth: m };
    } }],
  audioLabel: "Hear the ticks",
  audio(ac, out) {
    // a sprung pawl landing on steel: a short scratch, and the hub ringing for a moment after it
    const long = Math.floor(ac.sampleRate * 0.07), buf = ac.createBuffer(1, long, ac.sampleRate), d = buf.getChannelData(0); let was = null;
    for (let i = 0, q = 5; i < long; i++) { q = (q * 16807) % 2147483647; const k = i / ac.sampleRate; d[i] = 0.9 * (q / 1073741823.5 - 1) * Math.exp(-k * 1100) + 0.3 * Math.sin(TAU * 2900 * k) * Math.exp(-k * 130) + 0.16 * Math.sin(TAU * 5200 * k) * Math.exp(-k * 200); }
    return { update(s, env) {
      const n = turns(s, env.t).ticks, some = was == null || n - was > 6 ? 0 : clamp(n - was, 0, 3); was = n; if (s.hand < 0.99 && s.coast < 0.5 && s.pump < 0.5) return; // when the pedals push, there is nothing to hear
      for (let i = 0; i < some; i++) { const b = ac.createBufferSource(); b.buffer = buf; b.playbackRate.value = 0.96 + 0.03 * ((n + i) % 3); b.connect(out); b.start(ac.currentTime + i * 0.03); }
    }, stop() { } };
  },
  thumb: 0, strip: [1, 2, 4, 5],
  draw(g, s, { look, view, t, tall, thumb }) {
    const a = turns(s, t), far = view[2] > 200, run = (a.cog / (TAU / TEETH)) * PITCH, all = chainPins(PATH, { run });
    { // the far side of the frame, seen through the wheel
      const wide = view[2] - view[0], near = lerp(0.1, 1, phase(wide, 180, 560)), blue = mix(look.ground, look.enamel, near), line = mix(look.ground, look.edge, near), tube = (p, q, w) => g.line([p, q], { stroke: line, thick: w + 2.4 * g.px }).line([p, q], { stroke: shade(blue, -0.22 * near), thick: w }).line([add(p, [-w * 0.14, -w * 0.2]), add(q, [-w * 0.14, -w * 0.2])], { stroke: shade(blue, 0.24), thick: w * 0.2 });
      road(g, look, view, a.hub, s.marks); tube([0, 0], [298, -430], 15); tube([0, 0], RING, 19); if (view[1] < -420) { tube([294, -440], [900, -486], 28); g.line([[290, -455], [252, -628]], { stroke: look.edge, thick: 24 + 2.4 * g.px, cap: "butt" }).line([[290, -455], [252, -628]], { stroke: look.steel, thick: 24, cap: "butt" }); }
      tube(RING, [277, -520], 30); tube(RING, [900, -420], 34);
      if (view[1] < -600) { const seat = through([[118, -662], [150, -676], [230, -664], [330, -668], [412, -664], [420, -652], [340, -640], [262, -622], [180, -618], [126, -634]], 8, true); g.line([[190, -624], [250, -606], [330, -640]], { stroke: look.edge, thick: 8 }); g.poly(seat, { fill: g.linear([0, -676], [0, -616], [[0, shade(look.tan, 0.3)], [0.5, look.tan], [1, shade(look.tan, -0.35)]]), stroke: look.edge, width: 1.3 }); for (const x of [140, 152, 398]) g.circle([x, -660], 3.2, { fill: look.brass, stroke: look.edge, width: 0.7 }); }
      if (far) crankset(g, look, a.crank, all, false);
    }
    wheel(g, look, a.hub, view);
    if (far) crankset(g, look, a.crank, all, true);
    // where words stand beside the cog, everything behind it sinks into the page
    if (!tall && !thumb) for (const [k, x0, x1, xe] of [[s.left, -38, -61, view[0]], [s.right, 38, 61, view[2]]]) if (k > 0.002) g.poly([[x0, view[1] - 9], [xe + (xe < 0 ? -9 : 9), view[1] - 9], [xe + (xe < 0 ? -9 : 9), view[3] + 9], [x0, view[3] + 9]], { fill: g.linear([x0, 0], [x1, 0], [0, 0.16, 0.5, 0.82, 0.96, 1].map((v, i) => [i / 5, alpha(look.ground, v * k)])) });
    g.with({ at: [1.6, 2.4] }, () => g.circle([0, 0], 37, { fill: alpha(look.shadow, 0.35) }));
    core(g, look, a, s);
    // only the links the reader can see, in pairs, so that inner and outer links keep their turn
    const pad = 16, seen = (p) => p && p[0] > view[0] - pad && p[0] < view[2] + pad && p[1] > view[1] - pad && p[1] < view[3] + pad;
    for (let i = 0; i < all.length - 1;) { if (!seen(all[i]) && !seen(all[i + 2])) { i += 2; continue; } const run = []; while (i < all.length - 1 && (seen(all[i]) || seen(all[i + 2]))) { run.push(all[i], all[i + 1]); i += 2; } run.push(all[Math.min(i, all.length - 1)]); chain(g, look, run, { color: shade(look.steel, -0.17) }); }
    cover(g, look, a.hub, s);
  },
  notes: {
    answer: "A freewheel sits between the cog and the wheel. The cog's ring has sloped teeth inside, and the wheel's hub carries small sprung fingers called pawls. When you pedal, the teeth push the pawls and the wheel turns. When you stop, the hub runs ahead, the pawls slide over the slopes, and the wheel rolls on.",
    meet: [["A coasting bicycle", "The ticking is the pawls falling behind one tooth after another. At 20 kilometers an hour this hub ticks about 60 times a second, so it sounds like a buzz."], ["A socket wrench", "The handle turns the bolt one way and clicks back the other way. Inside is the same pair, a toothed ring and a pawl."], ["Track bicycles", "They have no freewheel. As long as the wheel turns, the pedals turn, and the rider's legs go with them."], ["Helicopters", "A freewheel sits between the engine and the rotor. If the engine stops, the rotor keeps spinning, and the pilot can still land."]],
    number: ["24", "Ticks in one turn of this wheel. It also means the pedals never have far to go before a tooth catches: the ring turns 15 degrees at most."],
    wrong: ["The ticking is the chain slipping.", "The chain is standing still. The ticks come from inside the hub, where springs flick the pawls up behind each tooth."],
    about: { name: "Freewheel", wiki: "https://en.wikipedia.org/wiki/Freewheel" }, see: ["wheels/derailleur", "mechanics/lever-lock", "mechanics/gear-ratio"],
  },
};
