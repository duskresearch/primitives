import { TAU, add, clamp, lerp, mod, part, polar, range, smooth } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { CLOCK, clock, face, lightClock, mirrors, person, slow, stars } from "./parts.mjs";

// Two clocks set off from one place. `u` is how many ticks the clock that stays has made, and in that time light has gone UP units for every tick, whichever way it runs.
// So all the light that left the bottom mirror together lies on one circle. The moving clock stands at v * UP * u, and its flash has climbed slow(v) of a tick for every tick here.
const UP = CLOCK.high - CLOCK.low - 10, Z0 = CLOCK.low + 5, V = 0.8, BURN = 9; // UP: the way of the flash between the mirrors. BURN: how much candle goes in one tick
/** The hand jumps when the flash hits a mirror. */
const count = (x) => Math.floor(x + 1e-6) + smooth((mod(x + 1e-6, 1) - 0.86) / 0.14);
const ticksHere = (s, env) => { const k = env.since?.go ?? Infinity; return k < 60 ? Math.min(5, k) : s.u; };
const BLOOM = [...range(12, (i) => [8.4 - i * 0.64, 0.022]), [1, 1]]; // light around a line, in steps too small to see
const HUB = CLOCK.dial * Math.cos((7 * Math.PI) / 180) - 40 * Math.sin((7 * Math.PI) / 180); // how high the middle of the dial stands on the page
const tenths = (x) => String(Math.round(x * 10) / 10), EYE = { yaw: 0, pitch: 7 };
/** On the last screen the camera moves in while the two clocks are still close together, and pulls back as the flying one gets away. k: how far in, Z: how much larger, cx: the middle of the screen. */
const lens = (s, env) => { const k = s.free * (1 - smooth(part(ticksHere(s, env), 1, 3.4))), [x0, , x1] = env?.view ?? [0, 0, 0]; return { k, Z: lerp(1, env?.tall ? 2 : 1.12, k), cx: (x0 + x1) / 2 }; };
const X5 = V * UP * 5, WIDE = { frame: [-120, -306, 690, 352], tall: [-42, -650, 512, 740] };

export default {
  ask: "Why does a clock tick slower when it moves?",
  live: true, still: 0.74,
  thumb: 3, strip: [1, 2, 3, 4],
  opening: { v: V, u: 0, live: 0, stay: 0, move: 0, ghosts: 0, arc: 0, path: 0, harp: 0, room: 0, odd: 0, free: 0 },
  frame: [-190, -300, 380, 330], tall: [-90, -330, 180, 400],
  title: { set: { live: 1, move: 1, v: 0 }, frame: [-62, -262, 124, 132], tall: [-46, -274, 92, 172], room: [0.36, 0, 1, 1], tallRoom: [0, 0.075, 1, 0.78] },
  beats: [
    { say: "This clock runs on light. A flash bounces between two mirrors. Every time it hits one, the clock ticks.", at: "l", set: { live: 1, move: 1, v: 0 }, frame: [-120, -286, 240, 306], tall: [-78, -300, 156, 330] },
    { say: "Now it flies past you, at eight tenths of the speed of light. While the flash climbs, the clock moves on. You see the flash run along a slope, and that is a longer way.", at: "l", set: { move: 1, u: 5 / 3, path: 1, ghosts: 1 }, frame: [-52, -284, 246, 300], tall: [-46, -300, 240, 330] },
    { say: "Run it again beside a clock that stays. Light goes equally far for both, so when the still clock ticks, the other flash is not at its mirror yet. The red slice is how far behind it is.", at: "r", set: { stay: 1, move: 1, u: 1, path: 1, arc: 1 }, frame: [-62, -262, 240, 196], tall: [-56, -290, 222, 310] },
    { say: "By the fifth tick here, the flying clock has ticked three times.", at: "bl", set: { stay: 1, move: 1, u: 5, path: 1 }, ...WIDE },
    { say: "Suppose only this odd clock ran slow. The clock on the wall would get ahead of it, and the crew would know they were moving, even with the shutters closed. No crew has ever had such a sign.", at: "bl", set: { stay: 1, path: 1, move: 1, u: 5, room: 1, odd: 1 }, frame: [X5 - 232, -300, 464, 330], tall: [X5 - 170, -372, 356, 430] },
    { say: "The wall clock slows too, and the candle, and every heartbeat. Time itself slows.", size: "l", at: "r", set: { path: 1, move: 1, u: 5, room: 1 }, frame: [X5 - 166, -300, 384, 320], tall: [X5 - 60, -330, 250, 380] },
    { say: "Each string is the climb for a faster clock. Light has one speed, and the more of it goes into keeping up, the less is left for climbing. Near the speed of light, the clock almost stands still.", at: "r", set: { move: 1, u: 1, v: 0.96, path: 1, arc: 1, harp: 1 }, frame: [-26, -240, 176, 150], tall: [-24, -280, 160, 290] },
  ],
  play: { say: "Drag the flying clock to change its speed. How fast must it fly to tick only twice?", at: "bl", set: { stay: 1, move: 1, u: 5, v: 0.6, path: 1, arc: 1, harp: 0, free: 1 }, ...WIDE, tall: [-48, -650, 610, 740], tallRoom: [0.03, 0.08, 0.97, 0.79] },
  buttons: [{ name: "go", label: "Run it again", from: 8, lasts: 5.2, set: { u: 5 }, says: (s) => `The clock that stays has ticked five times, and the flying one ${tenths(5 * slow(s.v))}` }, { name: "one", label: "Stop after one tick", from: 8, set: { u: 1 }, says: (s) => `The clock that stays has ticked once. The flash in the flying clock is ${Math.round(100 * slow(s.v))} percent of the way to its mirror` }],
  handles: [{ key: "v", min: 0, max: 0.98, fine: 200, label: "Speed of the flying clock, as a share of the speed of light", from: 8, keeps: true, value: (s, env) => `${Math.round(s.v * 100)} percent of the speed of light. ${tenths(ticksHere(s, env) * slow(s.v))} ticks on the flying clock for ${tenths(ticksHere(s, env))} here`, at: (s, env) => { const { k, Z, cx } = lens(s, env); return [k * cx + Z * s.v * UP * (ticksHere(s, env) - k / 2), -HUB * Z]; }, drag: (p, s, env) => { const { k, Z, cx } = lens(s, env); return (p[0] - k * cx) / (Z * UP * Math.max(0.2, ticksHere(s, env) - k / 2)); } }],
  draw(g, s, env) {
    const { look, t } = env, q = slow(s.v), u = ticksHere(s, env), own = u * q, x = s.v * UP * u, sq = lerp(q, 1, s.room), { k: near, Z, cx } = lens(s, env), eye = { ...EYE, at: [near * (cx - (Z * s.v * UP) / 2), 0], scale: Z }, w = space(g, eye), swing = s.live * (mod(t + 1, 2) - 1), turn = s.live * (mod(count(mod(t, 12)) + 6, 12) - 6);
    stars(g, look, { alpha: 0.8, pan: [-x * 0.4, 0] });
    floor(g, look, env.view, Z);
    // the ship comes past from the left and takes us on board, and goes on to the right when we get off. Its wall hides everything outside
    const [x0, y0, x1, y1] = env.view, late = (env.pos ?? 0) > 6.001, wide = x1 - x0 + 60, gone = (late ? 1 : -1) * (1 - s.room) * wide, edge = late ? x0 - 30 + gone : x1 + 30 + gone, aboard = s.room > 0.001;
    if (aboard) { const box = late ? [edge, x1 + 40] : [x0 - 40, edge]; g.with({ clip: [[box[0], y0 - 9], [box[1], y0 - 9], [box[1], y1 + 9], [box[0], y1 + 9]] }, () => g.with({ at: [gone, 0] }, () => room(g, look, [x0 - wide, y0, x1 + wide], x, own, lerp(own, u, s.odd), t))); if (s.room < 0.999) jamb(g, look, edge, y0); }
    const free = aboard ? { clip: late ? [[x0 - 40, y0 - 9], [edge, y0 - 9], [edge, y1 + 9], [x0 - 40, y1 + 9]] : [[edge, y0 - 9], [x1 + 40, y0 - 9], [x1 + 40, y1 + 9], [edge, y1 + 9]] } : {};
    const outside = (layer, fn) => s.room < 0.999 && w.paint([0, 0, 0], () => g.with(free, () => { const o = space(g, eye); fn(o); o.done(); }), { layer });
    const P = (X, h) => w.p([X, 0, Z0 + h]), shift = late ? (1 - s.stay) * (x0 - 90) : 0;
    outside(1, (w) => {
    // where the moving clock was a moment ago
    if (s.ghosts > 0.01) for (const k of [0, 1]) { const m = (u * k) / 2; lightClock(w, look, { at: [s.v * UP * m, 0, 0], ticks: m * q, squash: q, alpha: s.ghosts * (0.2 + 0.14 * k), layer: 1 + k / 10 }); dial(w, look, [s.v * UP * m, 0], q, 0, 0, s.ghosts * (0.2 + 0.14 * k), 1.05 + k / 10); }
    if (s.path > 0.01) { const j = Math.ceil(own - 1e-6), step = (s.v / q) * UP; for (let i = 1; i <= Math.max(j - (own > j - 0.02 ? 1 : 0), s.arc * (1 - s.harp) > 0.5 && own < 1 ? 1 : 0); i++) mirrors(w, look, { at: [i * step, 0, 0], squash: q, alpha: 0.42 * s.path * (i > own ? s.arc * (1 - s.harp) : clamp((x - i * step) / 40)), layer: 1.5 }); }
    if (s.stay > 0.01) { const a = late ? 1 : s.stay; lightClock(w, look, { at: [shift, 0, 0], ticks: u, alpha: a, layer: 2 }); dial(w, look, [shift, 0], 1, count(u), 0, a, 2.5); }
    });
    if (s.move > 0.01) { lightClock(w, look, { at: [x, 0, 0], ticks: own + swing, squash: sq, alpha: s.move, layer: 3 }); dial(w, look, [x, 0], sq, count(own) + turn, (count(u) - count(own)) * (1 - s.room) * s.stay, s.move, 3.5); }
    outside(5, (w) => {
    if (s.harp > 0.01) w.paint([0, 0, 0], () => harp(g, look, P, s.harp), { layer: 5.5 });
    if (s.arc > 0.01) w.paint([0, 0, 0], () => reach(g, look, P, Math.min(1, u) * UP, s.arc * (1 - 0.75 * part(u, 1, 2)), Z), { layer: 6 });
    if (s.path > 0.01) w.paint([0, 0, 0], () => g.with({ alpha: s.path }, () => { way(g, look, P, s.v, own, x, Z); if (s.arc * (1 - s.harp) > 0.01 && own < 1) g.line([P(x, UP * own), P((s.v / q) * UP, UP)], { stroke: look.ember, width: 3.4, dash: [1, 8], alpha: s.arc * (1 - s.harp) * part(own, 1, 0.8) * part(own, 0.05, 0.2) }); }), { layer: 5 });
    });
    w.done();
    const told = part(env.pos, 7.6, 7.95), side = 74 * env.px; // the speed, once the clock is in the reader's hands
    if (told > 0) g.label(`${Math.round(s.v * 100)}% of light speed`, [clamp(eye.at[0] + Z * x, env.view[0] + side, env.view[2] - side - 12 * env.px), 34 * env.px], { size: 15, alpha: told });
  },
  notes: {
    answer: "The clock ticks when a flash of light hits a mirror. If the clock moves past you, the flash has to run along a slope, which is a longer way. Light never goes faster to make up for it, so every tick takes longer. Everything on board slows by the same amount, because time itself runs slower there. Physicists call this time dilation.",
    meet: [
      ["Around the world in 1971", "Two scientists took [four atomic clocks](https://doi.org/10.1126/science.177.4044.168) around the world on ordinary airliners. Back home, the clocks were off by billionths of a second, as speed and height together said they should be."],
      ["Clocks in orbit", "Satellites that guide your phone fly at about 3.9 kilometers per second. Their speed alone makes their clocks lose 7 millionths of a second a day, and engineers allow for it."],
      ["Particles that live longer", "Muons fall apart after about 2 millionths of a second. In a ring at CERN they circled at 99.94 percent of the speed of light, and lasted 29 times as long."],
    ],
    number: ["0.0045", "Seconds that an astronaut is younger, after six months on the International Space Station, than if they had stayed on the ground."],
    wrong: ["On board, you would feel time slowing down.", "You would notice nothing. For you the flash goes straight up and down and your heart beats as always. Look out of the window, and it is the clocks outside that run slow."],
    about: { name: "Time dilation", wiki: "https://en.wikipedia.org/wiki/Time_dilation" }, see: ["spacetime/speed-of-light", "spacetime/length-contraction", "spacetime/slow-clocks", "spacetime/twin-paradox"],
  },
};

/** The dial of a light clock again, with numbers that count ticks. A faint one is painted in dimmed colors, so the dial underneath never shows through. */
function dial(w, look, [x, z], sq, hand, lost, a, layer) {
  if (a < 0.02) return; const { g } = w, dim = (c) => mix(look.ground, c, a), faint = { ...look, bone: dim(look.bone), brass: dim(look.brass), ember: dim(look.ember), edge: dim(look.edge) };
  w.decal([x, -40, z + CLOCK.dial], [sq, 0, 0], [0, 0, -1], () => { face(g, faint, { r: 36.5, hand: hand / 12, lost: lost / 12, numerals: false }); numbers(g, faint, 36.5, hand, w.p([1, 0, 0])[0] - w.p([0, 0, 0])[0]); g.circle([0, 0], 36.5, { stroke: look.edge, width: 0.9 }); }, { layer, nudge: 60 });
}
function numbers(g, look, r, hand, Z = 1) { const seen = clamp((r * Z) / g.px / 3 - 8.3); if (seen > 0.01) for (let i = 1; i <= 12; i++) { const p = polar(r * 0.66, (i / 12) * TAU - Math.PI / 2); if (Math.abs(mod(hand, 12) - (i % 12)) < 0.35) g.circle(p, r * 0.13, { fill: look.bone }); g.type(String(i), p, r * 0.2, { fill: shade(look.ground, -0.15), weight: 600, alpha: seen }); } }
/** The way the flash of the moving clock has gone, seen by somebody who stays. */
function way(g, look, P, v, own, x, Z) {
  const step = (UP * v) / slow(v), pts = [...range(Math.floor(own + 1e-6) + 1, (i) => P(i * step, i % 2 ? UP : 0)), P(x, UP * (1 - Math.abs(mod(own, 2) - 1)))];
  for (const [m, a] of BLOOM) g.line(pts, { stroke: look.light, thick: 3 * m * Z, alpha: a, blend: m > 1 ? "screen" : undefined });
}
/** How far light has come from the bottom mirror: a quarter of a circle. */
function reach(g, look, P, r, a, Z) {
  const pts = range(61, (i) => { const q = (i / 60) * (Math.PI / 2); return P(r * Math.sin(q), r * Math.cos(q)); }), c = P(0, 0);
  g.with({ alpha: a }, () => { g.poly([c, ...pts], { fill: g.radial(c, r * Z, [[0, alpha(look.light, 0)], [0.7, alpha(look.light, 0.05)], [1, alpha(look.light, 0.2)]]) }); for (const [m, k] of BLOOM) g.line(pts, { stroke: look.light, thick: 1.6 * m * Z, alpha: k, blend: m > 1 ? "screen" : undefined }); });
}
/** Every string is a speed: how far the flash has climbed when the clock that stays has ticked once. k: they shoot up one after another. */
function harp(g, look, P, k) {
  for (let i = 0; i <= 12; i++) { const v = i / 12.5, h = slow(v) * UP * smooth(clamp(k * 1.6 - i * 0.05)); if (h < 0.5) continue; const a = P(v * UP, 0), b = P(v * UP, h); g.line([a, b], { stroke: g.linear(a, b, [[0, alpha(look.brass, 0.25)], [1, look.light]]), thick: 0.7 }).circle(b, 1.5, { fill: look.light }); }
  for (const [v, l] of [[0, "still"], [0.5, "half light speed"]]) g.label(l, add(P(v * UP, 0), [0, 24 * g.px]), { size: 14, alpha: part(k, 0.7, 1) });
}
/** The ground both clocks stand on. */
function floor(g, look, [x0, , x1, y1], Z = 1) {
  const Y = -14 * Z, top = mix(look.ground, look.web, 0.2); if (y1 < Y) return;
  g.rect(x0 - 5, Y, x1 - x0 + 10, y1 - Y + 6, { fill: g.linear([0, Y], [0, 90 * Z], [[0, top], [1, look.ground]]) }).line([[x0 - 5, Y], [x1 + 5, Y]], { stroke: mix(look.ground, look.web, 0.45), width: 1 });
}
/** The brass edge of the ship's wall, while it slides past. */
const jamb = (g, look, x, y0) => g.rect(x - 6, y0 - 9, 12, -14 - y0 + 9, { fill: g.linear([x - 6, 0], [x + 6, 0], [[0, shade(look.brass, 0.3)], [0.4, look.brass], [1, shade(look.brass, -0.45)]]), stroke: look.edge, width: 1.2 }).line(range(Math.ceil((-30 - y0) / 34), (i) => [[x, -40 - i * 34], [x, -40.1 - i * 34]]), { stroke: shade(look.brass, -0.55), thick: 4 });
/** Inside the ship, for somebody who flies along: a wall with its shutter closed, a wall clock, a candle with a mark for every tick, and a member of the crew. */
function room(g, look, [x0, y0, x1], x, own, wall, t) {
  g.rect(x0 - 5, y0 - 5, x1 - x0 + 10, -14 - y0 + 5, { fill: g.linear([0, -330], [0, -14], [[0, mix(look.ground, look.web, 0.42)], [1, mix(look.ground, look.web, 0.22)]]) });
  for (let i = Math.floor((x0 - x) / 74); i <= Math.ceil((x1 - x) / 74); i++) g.line([[x + 37 + i * 74, y0 - 5], [x + 37 + i * 74, -14]], { stroke: look.web, width: 1, alpha: 0.35 });
  g.rect(x0 - 5, -30, x1 - x0 + 10, 16, { fill: shade(look.brass, -0.45), stroke: look.edge, width: 1 });
  // the porthole, shut
  g.circle([x - 134, -240], 34, { fill: look.brass, stroke: look.edge, width: 1.2 }).circle([x - 134, -240], 26, { fill: g.linear([0, -267], [0, -205], [[0, shade(look.steel, 0.1)], [1, shade(look.steel, -0.4)]]), stroke: look.edge, width: 1 }).line(range(5, (i) => { const y = -258 + i * 9, h = Math.sqrt(26 ** 2 - (y + 240) ** 2); return [[x - 134 - h, y], [x - 134 + h, y]]; }), { stroke: look.edge, width: 1, alpha: 0.7 });
  person(g, look, { at: [x - 124, -4], h: 178, pose: "stand" });
  const c = [x + 130, -214], r = 42; clock(g, look, { at: c, r, hand: count(wall) / 12, numerals: false }); g.with({ at: c }, () => numbers(g, look, r, count(wall)));
  // the candle on its table
  const X = x + 130, top = -78, left = 74 - wall * BURN, y = top - 5 - left;
  g.rect(X - 4, top + 6, 8, -4 - top - 8, { fill: shade(look.brass, -0.3), stroke: look.edge, width: 1 }).rect(X - 24, -8, 48, 5, { fill: shade(look.brass, -0.2), stroke: look.edge, width: 1, r: 2 }).rect(X - 46, top, 92, 8, { fill: look.brass, stroke: look.edge, width: 1.1, r: 2 }).rect(X - 18, top - 5, 36, 5, { fill: look.steel, stroke: look.edge, width: 1, r: 2 });
  g.rect(X - 8, y, 16, left, { fill: g.linear([X - 8, 0], [X + 8, 0], [[0, shade(look.bone, 0.2)], [1, shade(look.bone, -0.3)]]), stroke: look.edge, width: 1 });
  for (let i = Math.ceil(wall); i < 8; i++) if (74 - i * BURN < left - 1) g.line([[X - 8, top - 5 - (74 - i * BURN)], [X + 8, top - 5 - (74 - i * BURN)]], { stroke: look.ember, width: 1.6 });
  const lean = Math.sin(t * 2.1) * 0.8 + Math.sin(t * 5.3) * 0.4; g.line([[X, y], [X, y - 5]], { stroke: look.edge, thick: 1.4 }).glow([X, y - 14], 120, look.light, 0.4).poly([[X, y - 27], [X + 3.4 + lean * 0.4, y - 16], [X + 4.6, y - 9], [X, y - 3], [X - 4.6, y - 9], [X - 3.4 + lean * 0.4, y - 16]].map(([a, b], i) => (i ? [a, b] : [a + lean * 1.6, b])), { fill: g.linear([0, y - 27], [0, y - 3], [[0, look.brass], [0.5, look.light], [1, mix(look.light, "#fffaf0", 0.6)]]) });
}
