// A first stage coming down on a barge at night. 1 unit is 10 cm, so the rocket and the 91 by 52 meter deck are to scale.
// It falls at a steady 60 m/s until its engine lights at height `ign`. From then on thrust beats weight, and it slows by 15 m/s every second.
// Side by side, one picture every half second makes the curve of its height: too high and the curve turns up in the air, too low and it runs into the deck.
import { TAU, clamp, hash, lerp, mod, phase, range, rad, spread } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { booster, craft, onPage, plume, puff, smoke, stars, trail } from "./parts.mjs";

const V = 60, A = 15, TOP = 152, BEST = (V * V) / (2 * A), FOOT = 26, PUSH = 1 + A / 9.81, FROM = 0.6;
/** The whole fall for one ignition height. Time runs from the lowest point, where the rocket stops or hits. */
function fall(ign) {
  const free = (TOP - ign) / V, hit = Math.sqrt(Math.max(0, V * V - 2 * A * ign)), low = free + (V - hit) / A;
  return { hit, low, lit: free - low, stop: Math.max(0, ign - BEST), h: (u) => { const t = u + low; if (t < free) return ign + V * (free - t); if (hit > 0 && u >= 0) return 0; const b = t - free; return Math.max(0, ign - V * b + (A * b * b) / 2); } };
}
const apart = (env) => (env?.tall ? 235 : 480);
const spot = (s, env, F, u) => [apart(env) * u, -(F.h(u) * 10 + FOOT) * Math.cos(rad(s.pitch))]; // measured from the deck
/** The first screens ride along with one real fall, the one whose engine lights at 146 meters: the rocket stays in the middle and the sea slides by under it (`side`). ride gives a frame measured from the rocket. */
const EARLY = fall(146), FALLING = -4.05, BRAKING = -2.9, ride = (u, pitch, [x, y, w, h]) => [x, y - (EARLY.h(u) * 10 + FOOT) * Math.cos(rad(pitch)), w, h];
const ending = (F) => (F.stop > 2 ? `it stops ${Math.round(F.stop)} meters too high and climbs away` : F.hit > 8 ? `it hits the deck at ${Math.round((F.hit * 3.6) / 10) * 10} kilometers an hour` : "it comes to a stop on the deck");
const after = (ign) => 1.5 * phase(ign, BEST + 2, BEST + 14);

export default {
  ask: "How does a falling rocket come to a stop exactly where the deck begins?",
  live: true, still: 1.1,
  opening: { pitch: 31, yaw: 24, lift: 0, burn: 0, ign: BEST, u: 0, auto: 0, all: 0, legs: 0, arrows: 0, mark: 0, side: 0, away: 0 },
  frame: [-300, -372, 560, 560], tall: [-215, -400, 430, 560],
  title: { set: { lift: 80, legs: 0.82, burn: 1 }, frame: [-270, -362, 540, 470], tall: [-200, -400, 400, 560], room: [0.42, 0.05, 1, 1], tallRoom: [0.02, 0.25, 0.98, 0.97], at: "tl" },
  beats: [
    { say: "The first stage comes home almost empty, tail first, kept upright by four steel fins. It falls at 215 kilometers (135 miles) an hour here. Real ones come in faster and brake from higher up.", at: "l", set: { pitch: 26, yaw: -14, ign: 146, u: FALLING, side: -FALLING, away: 1, lift: EARLY.h(FALLING) * 10 }, frame: ride(FALLING, 26, [-98, -350, 210, 196]), tall: ride(FALLING, 26, [-84, -363, 168, 240]) },
    { say: "One of its five engines lights. The rocket is so light now that this one pushes up more than twice as hard as the weight pulls down. It can slow the fall, but it cannot hover.", at: "r", set: { pitch: 7, yaw: 0, ign: 146, u: BRAKING, side: -BRAKING, away: 1, lift: EARLY.h(BRAKING) * 10, arrows: 1, burn: 1 }, frame: ride(BRAKING, 7, [-165, -202, 330, 390]), tall: ride(BRAKING, 7, [-135, -222, 270, 420]) },
    { say: "Each picture is half a second after the last. This engine lit too early. The rocket stops in midair, and with the engine still pushing, it climbs away.", at: "tr", set: { pitch: 7, yaw: 0, auto: 1, all: 1, ign: 146, mark: 1, u: BRAKING, away: 1 }, frame: [-2260, -1880, 3080, 2095], tall: [-1230, -1890, 1660, 2060], room: [0, 0.065, 1, 1] },
    { say: "Light it too late, and the rocket hits the deck at 130 kilometers (80 miles) an hour.", at: "tr", set: { pitch: 7, yaw: 0, auto: 1, all: 1, ign: 76, mark: 1 }, room: [0, 0.065, 1, 1] },
    { say: "At one height in between, the speed runs out at the deck.", size: "l", at: "tr", set: { pitch: 7, yaw: 0, auto: 1, all: 1, ign: BEST, mark: 1, legs: 1 }, room: [0, 0.065, 1, 1] },
    { say: "It lit its engine at the one height where the last meter takes away the last of the speed. Then the engine shuts off, because it still pushes harder than the weight and would lift the rocket away again.", at: "l", set: { pitch: 13, yaw: 20, auto: 1, all: 0, legs: 1 }, frame: [-158, -208, 330, 256], tall: [-150, -340, 300, 420] },
  ],
  play: { say: "Drag the ring to choose where the engine lights, then let the rocket fall. Bring it to a stop on the deck.", at: "tr", set: { pitch: 7, yaw: 0, auto: 1, all: 1, ign: 134, mark: 1, legs: 0 }, frame: [-2260, -1880, 3080, 2095], tall: [-1230, -1890, 1660, 2060], room: [0, 0.065, 1, 1] },
  handles: [{ key: "ign", min: 66, max: 150, label: "Height where the engine lights, in meters", value: (s) => `The engine lights ${Math.round(s.ign)} meters up, and ${ending(fall(s.ign))}`, from: 7, at: (s, env) => { const F = fall(s.ign); return spot(s, env, F, F.lit); } }],
  buttons: [{ name: "drop", label: "Let it fall", from: 7, lasts: 7, says: (s) => `The rocket falls, its engine lights ${Math.round(s.ign)} meters up, and ${ending(fall(s.ign))}` }],
  thumb: 0, strip: [2, 3, 4, 5],
  draw(g, s, env) {
    const { look, t = 0, view, thumb } = env, [x0, y0, x1, y1] = view, F = fall(s.ign), going = env.since?.drop < 90, clock = going ? env.since.drop : 0, dx = apart(env), cos = Math.cos(rad(s.pitch));
    const end = after(s.ign), u = going ? Math.min(clock - F.low - FROM, end) : lerp(s.u, end, phase(s.auto, 0.3, 1)), climb = (0.39 ** s.away - 1) / (0.39 - 1), ox = dx * s.side, h = going || s.auto > 0 ? F.h(u) : s.away < 1 ? lerp(8, EARLY.h(FALLING), climb) : s.lift / 10, at = [dx * u, -(h * 10 + FOOT) * cos], soft = 1 - phase(Math.abs(s.ign - BEST), 2, 5), crash = clamp(F.hit / 28) * (going ? phase(clock - F.low - FROM, 0, 0.7) : phase(u, -0.4, 0) * s.auto);
    const lit = phase(u, F.lit, F.lit + 0.1), power = lerp(s.burn, lit * (1 - Math.max(soft * phase(u, -0.1, 0), crash)), going ? 1 : s.auto), high = h * 10, legs = Math.max(going ? 0 : s.legs, s.auto * phase(u, -1.3, -0.2) * (1 - 0.6 * crash) * (1 - end / 1.5));
    night(g, look, s, view, t, cos, power * clamp(1 - high / 500), ox);
    g.with({ at: [ox, 0] }, () => {
    barge(g, look, s, power * clamp(1 - high / 420) + crash * 0.8);
    // every half second of the fall, and the curve through all of them. The pictures fan out from the rocket along the curve, and fold back into it
    const past = range(24, (i) => -i * 0.5).concat([0.5, 1]).filter((q) => q > -F.low - 0.4);
    if (s.all > 0.01) {
      const last = Math.max(u, -F.low), seen = phase(s.all, 0, 0.3), way = range(61, (i) => spot(s, env, F, lerp(-F.low - 0.25, last, i / 60))), cut = clamp((F.lit + F.low + 0.25) / (last + F.low + 0.25)) * 60;
      const p1 = way.filter((_, i) => i <= cut), p2 = way.filter((_, i) => i >= cut); if (p1.length > 1) g.line(p1, { stroke: look.air, width: 1.4, alpha: 0.5 * seen, dash: [22, 16] }); if (p2.length > 2) trail(g, look, p2, { width: 2, alpha: 0.75 * seen, tail: 0.8, glow: 0.6 });
      for (const m of past) { const q = lerp(u, m, s.all), a = phase(u - q, 0.05, 0.24) * phase(TOP + 14 - F.h(q), 0, 14); if (a < 0.01) continue; const p = spot(s, env, F, q), on = phase(q, F.lit - 0.02, F.lit + 0.06); picture(g, look, p, { a: a * 0.92, on, legs: phase(q, -1.3, -0.2) * (1 - end / 1.5), room: F.h(q) * 10 + FOOT }); }
    }
    // the rocket itself
    const pose = { at, rot: 9 * crash, pitch: s.pitch, yaw: s.yaw }, deck = clamp(1 - high / 260) * power;
    const puffs = { at: [0, 10 * Math.sin(rad(s.pitch))], n: 60, t, seed: 3 }, dust = Math.max(deck, soft * 0.55 * phase(u, -0.6, 0) * s.auto * clamp(1 - high / 200));
    if (dust > 0.02) dusts(g, look, s, dust, Math.max(deck, 0.12), t, true);
    if (crash > 0.02) smoke(g, look, { ...puffs, w: 480, h: 430, light: [10, -120], reach: 460, lit: 1.15, grow: crash, alpha: clamp(crash * 3), part: "back" });
    if (power > 0.01) plume(g, look, { at: onPage(pose, [0, 0, 1]), rot: pose.rot, r: 11.5, len: Math.min(210, (high + FOOT) * 1.12) * cos, power, t });
    craft(g, pose, (w) => booster(w, look, { fins: 1, legs, soot: 0.34 * (1 - phase(g.px, 0.8, 1.6)), burn: power * 0.6 }));
    if (dust > 0.02) dusts(g, look, s, dust, Math.max(deck, 0.12), t, false);
    if (crash > 0.02) { g.glow([0, -90], 620 * crash, look.flame, 0.5 * crash).glow([0, -60], 260 * crash, look.fire, 0.7 * crash); smoke(g, look, { ...puffs, w: 430, h: 330, light: [10, -110], reach: 400, lit: 1.2, grow: crash, alpha: clamp(crash * 3), part: "front" }); }
    if (g.px < 0.4 && high > 200) rush(g, look, [x0 - ox, y0, x1 - ox, y1], at[0], t, (1 - phase(g.px, 0.25, 0.4)) * (1 - 0.4 * s.burn));
    if (thumb) return;
    if (s.arrows > 0.02) { const U = 64, y = at[1] - 34, o = { thick: 6, head: 19 }, a = s.arrows * (1 - phase(s.auto, 0, 0.3)); g.with({ alpha: a }, () => { g.arrow([at[0] - 74, y], [at[0] - 74, y + U], { stroke: look.hull, ...o }); g.arrow([at[0] + 74, y], [at[0] + 74, y - U * PUSH], { stroke: look.fire, ...o }); }); g.label("weight", [at[0] - 74, y - 12], { size: env.tall ? 15 : 20, serif: true, italic: true, color: look.hull, alpha: a }).label("engine", [at[0] + 74, y + 20], { size: env.tall ? 15 : 20, serif: true, italic: true, color: look.fire, alpha: a }); }
    if (s.mark > 0.02) {
      const p = spot(s, env, F, F.lit), k = g.px, done = !going || clock > F.low + FROM, a = s.mark * phase(s.auto, 0.7, 1); g.circle(p, 9 * k, { stroke: look.fire, width: 2, alpha: a }); g.label(`engine on\n${Math.round(s.ign)} m up`, [p[0] - (env.tall ? 17 : 26) * k, p[1] + 14 * k], { size: env.tall ? 13 : 18, serif: true, italic: true, anchor: "end", color: look.fire, alpha: a });
      if (done) { const e = Math.round(F.stop), v = Math.round((F.hit * 3.6) / 10) * 10, text = F.stop > 2 ? `stops ${e} m too high` : F.hit > 8 ? `hits at ${v} km/h` : "touchdown"; g.label(text, env.tall ? [0, 95 + 14 * k] : [0, 92 + 16 * k], { size: env.tall ? 17 : 24, serif: true, italic: true, color: look.ink, alpha: a * clamp(Math.abs(u - end) < 0.05 ? 1 : 0), halo: true }); }
    }
    });
  },
  notes: {
    answer: "A booster, the bottom part of a rocket, lights one engine at exactly the right height. Nearly empty, it weighs less than that engine's push, so it can slow down for a landing but cannot hover. The engine must start so that the speed runs out at the deck. Too early and the rocket stops in the air and climbs again. Too late and it crashes.",
    meet: [
      ["Falcon 9", "Its first stage first landed on 21 December 2015, about ten minutes after launch. It uses one of its nine engines for the last part, and even that one is too strong to let it hover."],
      ["The barges", "SpaceX names the ones it lands on after starships in Iain M. Banks's novels. One is called Of Course I Still Love You."],
      ["Stopping a car", "A driver who brakes evenly from the right spot stops right at the line. Twice the speed needs four times the distance, for a car and for a rocket."],
      ["The Moon", "Apollo's lander could throttle its engine down until it matched the weight. That is why Neil Armstrong could hover and look for a clear spot."],
    ],
    number: ["2 m", "How far off the lighting height can be here before the landing goes wrong. A real rocket corrects itself all the way down by turning its engine up and down."],
    wrong: ["A landing rocket hovers and then lowers itself gently.", "This one can't. Its engine is always stronger than its weight, so it is slowing hard until the instant it touches."],
    about: { name: "VTVL", wiki: "https://en.wikipedia.org/wiki/VTVL" }, see: ["spaceflight/rocket-thrust", "spaceflight/staging", "motion/free-fall", "spaceflight/parachute"],
  },
};
/** Night sky and a sea that turns from a line into a floor as the view tips down. */
function night(g, look, s, [x0, y0, x1, y1], t, cos, light, ox) {
  const sin = Math.sin(rad(s.pitch)), Y = (y) => -y * sin + 48 * cos, far = Y(3600), deep = mix(look.sea, look.ground, 0.72);
  g.flood(g.linear([0, Math.min(y0, far - 1900)], [0, far], [[0, look.ground], [0.6, look.ground], [1, mix(look.ground, look.char, 0.62)]])); stars(g, look, { alpha: 0.75, n: 150, t, clear: (p) => clamp((far - p[1]) / (0.25 * (y1 - y0))) });
  if (far > y1) return; const top = Math.max(far, y0 - 5); g.rect(x0, top, x1 - x0, y1 - top + 5, { fill: g.linear([0, far], [0, Math.max(Y(-900), far + 260)], [[0, mix(look.sea, look.ground, 0.5)], [1, deep]]) });
  g.line([[x0, far], [x1, far]], { stroke: look.air, width: 1, alpha: 0.4 });
  const near = Math.min(3600, (48 * cos - y0) / Math.max(sin, 0.05)), back = -(y1 - 48 * cos) / Math.max(sin, 0.05), rows = [[], []];
  for (let i = 0; i < 260; i++) { const x = lerp(x0, x1, hash(i, 31)), y = lerp(back, near, hash(i, 32)), p = [x + 6 * Math.sin(t * 0.6 + i), Y(y)], w = (8 + 26 * hash(i, 33)) * Math.max(1, g.px * 0.9); rows[i % 2].push([[p[0] - w, p[1] + 1.5], [p[0], p[1]], [p[0] + w, p[1] + 1.5]]); }
  g.line(rows[0], { stroke: look.air, width: 1, alpha: 0.2 }).line(rows[1], { stroke: look.air, width: 1.3, alpha: 0.1 });
  if (light > 0.02) g.with({ at: [ox, 40], scale: [1, Math.max(sin, 0.14)] }, () => g.circle([0, 0], 900, { fill: g.radial([0, 0], 900, [[0, alpha(look.flame, 0.5 * light)], [0.55, alpha(look.flame, 0.2 * light)], [1, alpha(look.flame, 0)]]), blend: "screen" }));
}
/** The barge: a steel deck with a landing mark, blast walls at the ends and a lamp on every corner. */
function barge(g, look, s, light) {
  const w = space(g, { yaw: s.yaw, pitch: s.pitch }), L = 455, D = 260, body = mix(look.char, look.steel, 0.12), lamps = [];
  w.box({ at: [0, 0, -44], size: [2 * L, 2 * D, 44], color: body, layer: 0 });
  w.decal([0, 0, 0.2], [1, 0, 0], [0, -1, 0], (q) => {
    q.rect(-L + 8, -D + 8, 2 * L - 16, 2 * D - 16, { stroke: look.hull, thick: 3, alpha: 0.5 }); q.line(range(9, (i) => [[-360 + i * 90, -D + 12], [-360 + i * 90, D - 12]]), { stroke: look.edge, width: 0.8, alpha: 0.5 });
    q.circle([0, 0], 205, { stroke: look.hull, thick: 13, alpha: 0.9 }).circle([0, 0], 92, { stroke: look.fire, thick: 7, alpha: 0.9 });
    for (const a of [0, 90, 180, 270]) q.with({ rot: rad(a) }, () => q.rect(118, -5, 66, 10, { fill: look.hull, alpha: 0.9 }));
    q.circle([0, 0], 110, { fill: q.radial([0, 0], 110, [[0, alpha(look.edge, 0.75)], [1, alpha(look.edge, 0)]]) });
    if (light > 0.02) q.with({ clip: [[-L, -D], [L, -D], [L, D], [-L, D]] }, () => q.circle([0, 0], 430, { fill: q.radial([0, 0], 430, [[0, alpha(look.fire, clamp(0.95 * light))], [0.25, alpha(look.fire, 0.45 * light)], [0.6, alpha(look.flame, 0.22 * light)], [1, alpha(look.flame, 0)]]), blend: "screen" }));
  }, { layer: 1 });
  for (const m of [-1, 1]) { w.box({ at: [m * 408, 0, 0], size: [40, 330, 38], color: look.steel, layer: 2 }); for (let i = 0; i < 4; i++) w.box({ at: [m * 408, -123 + i * 82, 38], size: [30, 60, 16], color: i % 2 ? look.hull : look.char, layer: 2 }); for (const n of [-1, 1]) { w.cylinder({ at: [m * (L - 14), n * (D - 14), 0], r: 3, h: 46, color: look.steel, layer: 2 }); lamps.push(w.p([m * (L - 14), n * (D - 14), 50])); } }
  w.done(); for (const p of lamps) g.glow(p, Math.max(26, 9 * g.px), look.fire, 0.75).circle(p, Math.max(3.4, 1.6 * g.px), { fill: look.fire });
}
/** Steam and spray blown outward over the deck, a ring of it, thickest where the jet spreads. back: the half behind the rocket. */
function dusts(g, look, s, k, lit, t, back) {
  const sin = Math.sin(rad(s.pitch)), cos = Math.cos(rad(s.pitch)), n = g.px > 1.2 ? 40 : 92, L = [0, -16];
  const all = range(n, (i) => { const a = (i / n) * TAU * 7 + hash(i, 61), far = 0.3 + 0.7 * hash(i, 62) ** 0.7, r = lerp(70, 262, far) * (0.45 + 0.55 * k), y = r * Math.sin(a), q = (15 + 21 * hash(i, 63)) * (1.15 - 0.55 * far) * (0.5 + 0.5 * k) * (1 + 0.03 * Math.sin(t + i)); return { p: [r * Math.cos(a), -y * sin - q * (0.45 + 0.5 * hash(i, 64)) * cos], q, y, i }; }).filter((c) => c.y > 0 === back).sort((a, b) => b.y - a.y);
  g.with({ alpha: clamp(k * 2.2) }, () => { for (const c of all) puff(g, look, c.p, c.q, L, 300, mix(look.steel, look.char, 0.45), lit, c.i * 13 + 5); });
}
/** One picture out of the fall: the rocket seen flat from the side, at the same size and in the same paint as the solid one. */
function picture(g, look, at, { a, on, legs, room }) {
  const tone = (c) => g.linear([-36, 0], [36, 0], [[0, shade(c, -0.12)], [0.25, shade(c, 0.12)], [0.6, shade(c, -0.12)], [1, shade(c, -0.5)]]), pen = { stroke: look.edge, width: 0.9 }, box = (x, y, X, Y, c) => g.poly([[x, -y], [X, -y], [X, -Y], [x, -Y]], { fill: tone(c), ...pen });
  if (on > 0.01) g.with({ at, alpha: a * on }, () => { const L = Math.min(190, room * 1.1), hot = mix(look.fire, "#fffaf0", 0.6), f = (w, l, c, k) => g.poly([[-w * 0.75, 2], [-w, l * 0.3], [-w * 0.6, l * 0.72], [0, l], [w * 0.6, l * 0.72], [w, l * 0.3], [w * 0.75, 2]], { fill: g.linear([0, 0], [0, l], [[0, alpha(c, k)], [0.5, alpha(c, k * 0.7)], [1, alpha(c, 0)]]), blend: "screen" }); g.glow([0, 30], 120, look.flame, 0.5); f(24, L, look.flame, 0.6); f(16, L * 0.85, look.fire, 0.85); f(9, L * 0.6, hot, 1); });
  g.with({ at, alpha: a }, () => {
    for (const x of [-15, 15, 0]) g.poly([[x - 3.5, -22], [x + 3.5, -22], [x + 11, 0], [x - 11, 0]], { fill: tone(look.foil), ...pen });
    g.poly([[-37, -18], [37, -18], [34, -60], [-34, -60]], { fill: tone(look.char), ...pen }); box(-34, 60, 34, 206, look.hull); box(-34, 206, 34, 262, look.hull); g.rect(-24, -262, 48, 56, { fill: look.char }); box(-34, 262, 34, 300, look.char);
    g.line([[[-34, -104], [34, -104]], [[-34, -156], [34, -156]]], { stroke: shade(look.hull, -0.5), width: 0.7, alpha: 0.7 });
    for (const m of [-1, 1]) { g.poly([[m * 35, -290], [m * 60, -293], [m * 60, -286], [m * 35, -282]], { fill: look.steel, ...pen }); const th = rad(lerp(0, 128, legs)), foot = [m * (26 + 65 * Math.sin(th)), -40 - 92 * Math.cos(th)]; g.poly([[m * 17, -40], [m * 34, -42], foot, [foot[0] - m * 5, foot[1]]], { fill: shade(look.hull, m < 0 ? 0 : -0.3), ...pen }); }
  });
}
/** Air going by, close up. */
function rush(g, look, [x0, y0, x1, y1], mid, t, a) { if (a < 0.02) return; const H = y1 - y0; g.line(range(26, (i) => { const x = mid + (x1 - x0) * 0.29 * (2 * hash(i, 51) - 1), L = 26 + 30 * hash(i, 52), y = y0 + mod(hash(i, 53) * H - t * H * (1.1 + 0.5 * spread(i, 54)), H + 60) - 60; return [[x, y], [x, y + L]]; }), { stroke: look.air, width: 1.1, alpha: 0.32 * a, cap: "round" }); }
