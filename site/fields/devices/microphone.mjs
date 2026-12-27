import { TAU, add, clamp, dist, lerp, phase, polar, rad, range, smooth } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { bulge, electron, hello, phone, ripple, round, thread } from "./parts.mjs";

// Two worlds in one drawing. Outside: the end of a phone, 2 units to the mm, with its pinhole at [0, 0]. Inside: the works of the microphone, cut in half,
// drawn so small that they fit in that hole. The camera flies in through the hole and finds them.
const YAW = 27, PITCH = 26, HOLE = [30, -152, 8], ca = Math.cos(rad(YAW)), sa = Math.sin(rad(YAW)), se = Math.sin(rad(PITCH)), ce = Math.cos(rad(PITCH));
const OFF = [-(HOLE[0] * ca - HOLE[1] * sa), (HOLE[0] * sa + HOLE[1] * ca) * se + HOLE[2] * ce]; // puts the hole at the origin
const Q = 0.00098, SHIFT = 40; // one unit of the inside in units of the outside
const inside = (f) => [f[0] * Q - SHIFT * Q, f[1] * Q, f[2] * Q, f[3] * Q];
const hole = range(49, (i) => { const u = 1.15 * Math.cos((i / 48) * TAU), v = 1.15 * Math.sin((i / 48) * TAU); return [u * ca, -u * sa * se + v * ce]; });

// ---- inside: the skin at x = 0, the hard back from x = GAP, the wire along x. Units are free, the skin is 200 high. y runs away from the reader, z is up.
const R = 100, GAP = 40, BACK = 62, CAN = [-34, 122], RI = 118, RO = 127, DEEP = 22, LONG = 390; // LONG: the length of one hello, in the air and in the wire alike
const YC = Math.cos(rad(24)), YS = Math.sin(rad(24)), PC = Math.cos(rad(13)), PS = Math.sin(rad(13));
const WIDE = [[YC, -YS * PS, -YS * PC], [-YS, -YC * PS, -YC * PC], [0, -PC, PS]], TALL = WIDE.map(([x, y, z]) => [-y, x, z]); // held upright, the sound comes from above
const view = (tall) => { const [a, b, c] = tall ? TALL : WIDE; return { p: ([x, y = 0, z = 0]) => [x * a[0] + y * b[0] + z * c[0], x * a[1] + y * b[1] + z * c[1]], n: ([x, y, z]) => [0, 1, 2].map((i) => x * a[i] + y * b[i] + z * c[i]) }; };
const LIGHT = [-0.5, -0.66, 0.56];
/** What the wave does now: u is the moment of the hello at the skin, k its strength. In the air it is still to come, in the wire it has been. */
function now(s, env) {
  if (s.hold < 0.5) return { u: 0.2 * env.t, k: 1 - 2 * s.hold, at: (x) => hello(0.2 * env.t - x / LONG) };
  const t = env.hands ? env.since.say ?? Infinity : Infinity, u = t < 60 ? lerp(-0.22, 1.3, clamp(t / 5)) : s.run, one = (v) => (v > 0 && v < 1 ? hello(v) : 0);
  return { u, k: (2 * s.hold - 1) * s.loud, at: (x) => one(u - x / LONG) };
}
const TOP = 0.684, HIGH = 46, LIMIT = (GAP - 3) / DEEP; // TOP: the tallest crest of the hello. LIMIT: the skin lies against the back
const crest = (s, env) => { const x = (now(s, env).u - TOP) * LONG, a = s.loud * hello(TOP); return [x, 0, HIGH * (x > 0 ? Math.min(a, LIMIT) : a)]; };

export default {
  ask: "How does your voice get into a wire?",
  live: true, still: 3.42,
  opening: { air: 1, back: 0, wire: 0, wave: 0, hold: 0, run: 0.24, loud: 1 },
  frame: [-70, -62, 120, 100], tall: [-60, -80, 92, 130],
  title: { frame: [-70, -80, 172, 122], tall: [-62, -96, 96, 150], at: "tr", room: [0, 0, 1, 1], tallRoom: [0, 0.16, 1, 1] },
  beats: [
    { say: "A voice squeezes the air, then thins it, over and over. The ripple slips in through a hole no wider than a pinhead.", frame: [-26, -13, 46, 29], tall: [-13, -18, 26, 38], at: "br", room: [0, 0, 1, 1] },
    { say: "Behind the hole hangs a skin many times thinner than a hair, drawn here far too large. The ripple leans on it, and it sways.", flood: "edge", frame: inside([-215, -128, 350, 260]), tall: inside([-140, -240, 340, 440]), at: "r" },
    { say: "A hard metal back stands right behind the skin. The gap between them is far narrower than a hair.", flood: "edge", set: { back: 1 }, frame: inside([-250, -170, 470, 340]), tall: inside([-150, -200, 330, 420]), at: "br", room: [0, 0, 1, 1] },
    { say: "The skin is kept full of extra electrons. Electrons shove each other away.", flood: "edge", set: { back: 1, wire: 1, air: 0.3 }, frame: inside([-34, -58, 128, 84]), tall: inside([-50, -42, 88, 122]), at: "bl" },
    { say: "When the skin swings closer, it shoves electrons out of the back and down the wire. When it swings away, they run back.", flood: "edge", set: { back: 1, wire: 1 }, frame: inside([-150, -150, 590, 330]), tall: inside([-150, -150, 310, 480]), at: "br", room: [0, 0, 1, 1] },
    { say: "The skin copies the air, and the electrons copy the skin.", size: "l", flood: "edge", set: { back: 1, wire: 1, wave: 1 }, frame: inside([-400, -178, 850, 380]), tall: inside([-190, -420, 380, 860]), at: "tl", tallRoom: [0, 0, 1, 0.9] },
  ],
  play: { say: "Drag the hello through the skin and into the wire. Then pull it taller, until the wire gets it wrong.", flood: "edge", set: { hold: 1 }, frame: inside([-400, -178, 850, 380]), tall: inside([-190, -420, 380, 860]), at: "tl", tallRoom: [0, 0, 1, 0.9] },
  buttons: [{ name: "say", label: "Say hello", from: 7, lasts: 5, says: (s) => (s.loud * hello(TOP) > LIMIT ? "The hello crosses into the wire with its tallest tops cut off flat, because the skin struck the back" : "The hello has crossed from the air into the wire, in the same shape") }],
  handles: [{ keys: ["run", "loud"], ranges: [[0.02, 1.4], [0.25, 3.4]], label: ["Where the hello is, from the air on the left to the wire on the right", "How loud it is"], from: 7,
    value: (s) => `${s.run < TOP ? "The loudest part is still in the air" : "The loudest part is in the wire"}, ${s.loud * hello(TOP) > LIMIT ? "and it is so loud that the skin hits the back and the wave goes flat on top" : "and the wire copies its shape"}`,
    at: (s, env) => { const q = view(env.tall).p(crest(s, env)); return [(q[0] - SHIFT) * Q, q[1] * Q]; },
    drag: (p, s, env) => { const x = p[0] / Q + SHIFT, y = p[1] / Q, [a, , c] = env.tall ? TALL : WIDE, d = a[0] * c[1] - a[1] * c[0], along = (x * c[1] - y * c[0]) / d, up = (a[0] * y - a[1] * x) / d; return { run: clamp(TOP + along / LONG, 0.02, 1.4), loud: clamp(up / HIGH / hello(TOP), 0.25, 3.4) }; } }],
  draw(g, s, env) {
    const { look: K, tall } = env, wide = env.view[2] - env.view[0], W = now(s, env);
    g.flood(K.ground);
    const [x0, y0, x1, y1] = env.view, deep = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].every(([x, y]) => Math.hypot(x / ca, (y + (x / ca) * sa * se) / ce) < 1.1); // nothing but the hole in sight
    if (!deep) outside(g, s, env);
    const show = clamp((34 - wide) / 14); if (show <= 0) return;
    const clip = deep ? {} : { clip: hole };
    g.with(clip, () => { g.flood(K.edge); g.with({ at: [-SHIFT * Q, 0], scale: Q, alpha: show }, () => works(g, K, s, W, view(tall), tall)); });
  },
  notes: {
    answer: "In a phone's microphone, your voice pushes on a skin thinner than a hair, hung very close to a hard metal back. The skin is kept full of extra electrons. When it swings toward the back, they shove other electrons out and along a wire. When it swings away, those run back. The charge in a microphone's wire copies your voice.",
    meet: [["The end of your phone", "Beside the charging socket is a hole no wider than a pinhead. A microphone sits behind it."], ["Bell Labs, 1962", "Gerhard Sessler and James West published a microphone with a plastic film that keeps its electrons for many years. Microphones could then be tiny and cheap."], ["On a stage", "A singer's microphone often works another way. Its skin carries a coil that swings beside a magnet, like a loudspeaker running backward."]],
    number: ["0.002 mm", "About how thick the skin is in a microphone chip. The gap behind it is a few times wider. A hair is about thirty times thicker than the skin."],
    about: { name: "Microphone", wiki: "https://en.wikipedia.org/wiki/Microphone" }, see: ["music/sound-wave", "electricity/capacitor", "devices/loudspeaker", "body/hearing"],
  },
};

/** The end of the phone, a voice being recorded on its screen, and the ripple on its way to the hole. */
function outside(g, s, env) {
  const { look: K, t, tall } = env, u = 0.2 * t, mouth = tall ? [40, 118] : [92, 96], D = dist(mouth, [0, 0]);
  const w = space(g, { yaw: YAW, pitch: PITCH, at: OFF });
  phone(w, K, { inside: false, lid: { lit: 1, draw: (g) => {
    g.line([[-56, 18], [56, 18]], { stroke: K.voice, width: 1, alpha: 0.4 });
    thread(g, K, range(200, (i) => { const v = i / 199; return [lerp(-56, 56, v), 18 - 40 * hello(u - (1 - v) * 0.9) * smooth(clamp(Math.min(v, 1 - v) * 12))]; }), { thick: 2, glow: 1.3 });
    g.circle([0, 112], 13, { stroke: K.shell, thick: 1.6 }).circle([0, 112], 9.4, { fill: K.coral });
  } } });
  w.done();
  ripple(g, K, mouth, { dir: Math.atan2(-mouth[1], -mouth[0]), spread: 0.62, r0: 16, r1: D - 1.6, gap: 2.1, value: (r) => hello(u + (D - r) / 150) * 1.35 });
}

/** The microphone, cut in half. Painted from the far side to the near side, with the cut faces last. */
function works(g, K, s, W, { p, n }, tall) {
  const c3 = (color, m, k = 1) => { const q = n(m), l = q[0] * LIGHT[0] + q[1] * LIGHT[1] + q[2] * LIGHT[2]; return shade(color, lerp(-0.62, 0.3, clamp(0.5 + 0.55 * l)) * k); };
  const half = (x, r, m = 40) => range(m + 1, (i) => { const a = -Math.PI / 2 + (Math.PI * i) / m; return [x, r * Math.cos(a), r * Math.sin(a)]; });
  const disc = (x, r, o) => g.poly(half(x, r).map(p), o), cut = (x0, x1, z0, z1, o) => g.poly([[x0, 0, z0], [x1, 0, z0], [x1, 0, z1], [x0, 0, z1]].map(p), { stroke: K.edge, width: 1.2, ...o });
  const steel = K.silicon, in0 = 900 * (1 - smooth(s.back)), S = (x) => x + in0; // the back and its can come in from the right, in one piece
  const k = Math.max(s.wave, s.hold), push = (x) => Math.min(W.k * W.at(x), LIMIT), raw = (x) => W.k * W.at(x), sway = push(0), skin = (q) => Math.min(sway * DEEP * bulge(q), GAP - 3);

  g.glow(p([20, 0, 0]), 330, K.ground, 0.75);
  if (s.back > 0.001) {
    // the can: its far half, seen from within
    const m = 36; for (let i = 0; i < m; i++) { const a = -Math.PI / 2 + (Math.PI * i) / m, b = a + Math.PI / m, mid = (a + b) / 2, pt = (x, q) => p([S(x), RI * Math.cos(q), RI * Math.sin(q)]), c = c3(steel, [0, -Math.cos(mid), -Math.sin(mid)], 1.1); g.poly([pt(CAN[0], a), pt(CAN[1], a), pt(CAN[1], b), pt(CAN[0], b)], { fill: mix(c, K.edge, 0.3), stroke: mix(c, K.edge, 0.3), width: 0.6 }); }
    g.poly([...half(S(CAN[0]), RI), ...half(S(CAN[0]), RO).reverse()].map(p), { fill: c3(steel, [-1, 0, 0]), stroke: K.edge, width: 1.2 });
    disc(S(CAN[1] - 9), RI, { fill: mix(c3(steel, [-1, 0, 0]), K.edge, 0.55) });
    // the hard back, with holes that let the air behind the skin out
    disc(S(GAP), 107, { fill: mix(c3(steel, [-1, 0, 0]), K.graphite, 0.28), stroke: K.edge, width: 1.2 });
    for (let i = 0; i < 5; i++) for (let j = -4; j <= 4; j++) { const y = 17 + i * 21 + (j % 2 ? 10.5 : 0), z = j * 21; if (Math.hypot(y, z) < 94) g.poly(range(20, (k) => p([S(GAP), y + 5.6 * Math.cos((k / 20) * TAU), z + 5.6 * Math.sin((k / 20) * TAU)])), { fill: K.edge }); }
    cut(S(CAN[1] - 9), S(CAN[1]), 14, RO, { fill: shade(steel, 0.12) }); cut(S(CAN[1] - 9), S(CAN[1]), -RO, -14, { fill: shade(steel, 0.12) });
    for (const e of [-1, 1]) { cut(S(CAN[0]), S(CAN[1] - 9), e * RI, e * RO, { fill: shade(steel, e > 0 ? 0.3 : 0.05) }); cut(S(8), S(BACK + 4), e * 101, e * RI, { fill: K.shell }); }
    cut(S(CAN[1] - 9), S(CAN[1]), -14, 14, { fill: K.shell });
    cut(S(GAP), S(BACK), -107, 107, { fill: g.linear(p([S(GAP), 0, 0]), p([S(BACK), 0, 0]), [[0, shade(steel, 0.22)], [1, shade(steel, -0.12)]]) });
    // the wire
    const a = p([S(BACK - 1), 0, 0]), b = p([S(1300), 0, 0]), side = (z) => [p([S(BACK - 1), 0, z]), p([S(1300), 0, z])];
    g.line([a, b], { stroke: K.edge, thick: 21, cap: "butt" }).line([a, b], { stroke: K.copper, thick: 18, cap: "butt" }).line(side(tall ? -5 : 5), { stroke: shade(K.copper, 0.34), thick: 3.4, cap: "butt" }).line(side(tall ? 6 : -6), { stroke: shade(K.copper, -0.3), thick: 4.5, cap: "butt" });
    if (k > 0) thread(g, K, range(361, (i) => { const x = lerp(BACK + 62, 1000, i / 360); return p([S(x), 0, HIGH * push(x) * smooth(clamp((x - BACK - 62) / 26))]); }), { thick: 3.4, glow: 1.3, k });
    if (s.hold > 0) { let run = []; const lost = () => { if (run.length > 1) g.line(run, { stroke: K.voice, width: 1.8, dash: [2, 5], cap: "round", alpha: 0.8 * k }); run = []; }; for (let x = BACK + 62; x < 1000; x += 1.2) if (raw(x) > LIMIT) run.push(p([S(x), 0, HIGH * raw(x)])); else lost(); lost(); } // the tops that the skin had no room for
    // the electrons of the back, free to move: up and down its height, then along the wire. A wire is full, so they all move together, with a little of the wave on top as it passes
    const gap = 15, shove = (x) => 12 * push(0) + 1.6 * clamp(push(Math.max(0, x)), -1, 1);
    for (const e of [1, -1]) range(5, (i) => electron(g, K, p([S(51), 0, e * (82 - i * gap - 0.3 * shove(0))]), 5.2, { glow: 0.4 }));
    range(70, (i) => { const x = 51 + i * gap, d = x + shove(x - GAP); if (d > 43) electron(g, K, p([S(d), 0, 0]), 5.2, { k: clamp((d - 43) / 6), glow: 0.4 }); });
  }
  // the ring that the skin is stretched on, then the skin itself: each band catches the light by its slope
  const ring = (x) => [...half(x, 101), ...half(x, 109).reverse()];
  const rows = 9, cols = 26, pt = (q, a) => p([skin(q), R * q * Math.cos(a), R * q * Math.sin(a)]); disc(0, R, { fill: K.glass, alpha: 0.1 });
  for (let j = 0; j < rows; j++) { const q0 = j / rows, q1 = (j + 1) / rows, q = (q0 + q1) / 2, tilt = (skin(q0) - skin(q1)) / (R / rows); for (let i = 0; i < cols; i++) { const a = -Math.PI / 2 + (Math.PI * i) / cols, b = a + Math.PI / cols, m = (a + b) / 2, v = n([-1, -tilt * Math.cos(m), -tilt * Math.sin(m)]), l = clamp(0.36 + 0.75 * (v[0] * LIGHT[0] + v[1] * LIGHT[1] + v[2] * LIGHT[2]) / Math.hypot(...v)), f = alpha(mix(steel, K.glass, l), 0.16 + 0.3 * l); g.poly([pt(q0, a), pt(q1, a), pt(q1, b), pt(q0, b)], { fill: f }); } }
  for (let j = 2; j < rows; j += 2) g.line(range(25, (i) => pt(j / rows, -Math.PI / 2 + (Math.PI * i) / 24)), { stroke: K.glass, width: 0.8, alpha: 0.35 });
  g.poly(ring(-7).map(p), { fill: c3(steel, [-1, 0, 0], 0.6), stroke: K.edge, width: 1.2 });
  for (const e of [-1, 1]) cut(-7, 7, e * 100, e * 110, { fill: shade(steel, 0.25) });
  const line = range(61, (i) => { const z = -R + (2 * R * i) / 60; return p([skin(Math.abs(z) / R), 0, z]); });
  g.line(line, { stroke: K.edge, thick: 5.4 }).line(line, { stroke: mix(K.glass, K.ink, 0.4), thick: 3 });
  range(9, (i) => { const z = -80 + i * 20; electron(g, K, p([skin(Math.abs(z) / R), 0, z]), 5.2, { glow: 0.4 }); });

  // sound in the air on one side, the same wave in the wire on the other
  const D = 760, from = p([-D, 0, 0]), to = p([0, 0, 0]);
  if (s.air > 0) ripple(g, K, from, { dir: Math.atan2(to[1] - from[1], to[0] - from[0]), spread: 0.24, r0: 90, r1: D - 46, gap: 8, value: (r) => W.k * W.at(r - D) * 1.2, k: 0.85 * s.air });
  if (k > 0) g.with({ alpha: k }, () => { g.line([p([-560, 0, 0]), p([-52, 0, 0])], { stroke: K.voice, width: 1, alpha: 0.35 }); thread(g, K, range(261, (i) => { const x = lerp(-560, -52, i / 260); return p([x, 0, HIGH * raw(x) * smooth(clamp((-52 - x) / 22))]); }), { thick: 3.4, glow: 1.3 }); });
}
