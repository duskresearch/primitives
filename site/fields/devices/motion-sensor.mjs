import { TAU, add, clamp, hash, lerp, phase, polar, rad, range, smooth, spread, through } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { thread } from "./parts.mjs";

// A yard at night, 40 units to the meter. The house wall is the plane y = 0, the lamp hangs at x = 0, the lawn runs toward the reader (-y).
const M = 40, HANG = 104, EYE = [0, -9, 84], YAW = 20, PITCH = 40, UP = Math.cos(rad(PITCH));
// The sensor: six lenses side by side, 12 mm in front of two plates that are 1 mm wide and stand 2 mm apart. That fixes where every strip lies.
const HALF = (Math.atan(0.5 / 12) * 180) / Math.PI, OFF = (Math.atan(1 / 12) * 180) / Math.PI, LENS = range(6, (k) => (k - 2.5) * 4 * OFF), REACH = 10 * M;
const STRIPS = LENS.flatMap((a) => [{ a: a - OFF, side: 1 }, { a: a + OFF, side: -1 }]);
const on = (yaw, pitch, [x, y, z = 0]) => { const c = Math.cos(rad(yaw)), s = Math.sin(rad(yaw)); return [x * c - y * s, -((x * s + y * c) * Math.sin(rad(pitch)) + z * Math.cos(rad(pitch)))]; };
const see = (p, w, h, u = 0.5, v = 0.5) => { const c = on(YAW, PITCH, p); return [c[0] - u * w, c[1] - v * h, w, h]; };
/** How much of each strip a person at x, y fills: the warmth that falls on the two plates. */
function warmth([x, y]) {
  const r = Math.hypot(x, y), a = (Math.atan2(x, -y) * 180) / Math.PI, w = (Math.atan((0.22 * M) / r) * 180) / Math.PI, near = smooth(clamp((r - 45) / 60)) * smooth(clamp((REACH + 20 - r) / 60));
  const each = STRIPS.map((s) => (near * Math.max(0, Math.min(a + w, s.a + HALF) - Math.max(a - w, s.a - HALF))) / (2 * HALF)), sum = (k) => each.reduce((n, v, i) => n + (STRIPS[i].side === k ? v : 0), 0);
  return { each, left: Math.min(1, sum(1)), right: Math.min(1, sum(-1)) };
}
const PACE = 1.35 * M, TRIP = 0.6, WAIT = 2.4;
/** A walk from [ax, ay] to [bx, by] after t seconds. The plates answer to change only: a warmth that stays is forgotten in about half a second. */
function walk(s, t) {
  const L = Math.hypot(s.bx - s.ax, s.by - s.ay) || 1, at = (u) => { const k = Math.min(1, (PACE * u) / L); return [lerp(s.ax, s.bx, k), lerp(s.ay, s.by, k)]; }, dt = 0.03; let last = null, v = 0, first = Infinity, lit = -Infinity;
  for (let u = 0; u <= t; u += dt) { const q = warmth(at(u)), d = q.left - q.right; if (last !== null) v += d - last; v *= Math.exp(-dt / 0.5); last = d; if (Math.abs(v) > TRIP) { first = Math.min(first, u); lit = u; } }
  return { p: at(Math.max(0, t)), gone: Math.min(PACE * Math.max(0, t), L), L, first, light: smooth(clamp((t - first) / 0.18)) * (1 - smooth(clamp((t - lit - WAIT) / 0.5))) };
}
// The walk of the story: it crosses the fan from left to right, 5 meters out.
const PATH = (u) => [lerp(-250, 260, u), -205];
const at5 = (deg, r) => [r * Math.sin(rad(deg)), -r * Math.cos(rad(deg))];

export default {
  ask: "How does a porch light know somebody is coming?",
  live: true, still: 1.2,
  opening: { u: 0.62, strips: 0.6, beams: 0, heat: 0.7, light: 0, plates: 0, trace: 0, ax: -108, ay: -140, bx: 108, by: -196, walks: 0 },
  frame: see([40, -200, 0], 760, 475, 0.5, 0.5), tall: see([0, -180, 0], 380, 560, 0.5, 0.5),
  title: { frame: see([40, -150, 20], 500, 312, 0.735, 0.605), tall: see([30, -150, 20], 290, 500, 0.5, 0.56), at: "tl", room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1] },
  beats: [
    { say: "A warm body gives off light day and night. It is infrared, and no eye can see it. (Here it is drawn in violet.)", set: { strips: 0, heat: 1 }, frame: see([...PATH(0.62), 36], 150, 94, 0.36, 0.5), tall: see([...PATH(0.62), 34], 84, 122, 0.5, 0.5), at: "r", room: [0, 0, 1, 1] },
    { say: "The dome under the lamp is ribbed. Every rib is a lens, and each one looks out at two strips of the yard.", set: { strips: 1, beams: 1, heat: 0.8, u: 0.12 }, frame: see([46, -40, 62], 300, 187, 0.3, 0.42), tall: see([10, -60, 50], 150, 220, 0.44, 0.44), at: "br", room: [0, 0, 1, 1] },
    { say: "Behind the lenses are two small pads that feel warmth. When you stand in a strip, a lens throws a tiny picture of you onto one of them, upside down.", flood: "edge", set: { u: 0.523, plates: 1, strips: 1, heat: 0.8 }, frame: see(EYE, 10.4, 6.5, 0.35, 0.46), tall: see(EYE, 5.5, 7.6, 0.5, 0.5), at: "r", room: [0, 0, 1, 1] },
    { say: "Take a step, and the picture slides off one and onto the other. The two are wired against each other, so the signal swings up, then down.", flood: "edge", set: { u: 0.592, plates: 1, strips: 1, heat: 0.8, trace: 1 }, frame: see([0, -9, 83], 12.4, 7.75, 0.35, 0.44), tall: see([0, -9, 83], 5.7, 8.2, 0.5, 0.44), at: "r", room: [0, 0, 1, 1] },
    { say: "One pad warms before the other, and the lamp comes on.", size: "l", set: { u: 0.62, strips: 0.12, light: 1, heat: 0.2 }, frame: see([30, -170, 20], 560, 350, 0.64, 0.54), tall: see([40, -160, 10], 310, 480, 0.5, 0.5), at: "bl", room: [0, 0, 1, 1] },
  ],
  play: { say: "Move the start and the flag, then walk. Find a way to the foot of the lamp that stays dark.", set: { strips: 1, light: 0, heat: 1, walks: 1 }, frame: [-232, -112, 580, 362], tall: [-116, -150, 352, 440], at: "bl", room: [0, 0, 1, 1] },
  buttons: [{ name: "walk", label: "Walk", from: 6, lasts: 11, says: (s) => { const w = walk(s, 11); return w.first < 60 ? `The lamp came on after ${w.first.toFixed(1)} seconds. Then the walker stood still, and it went out again` : "The walker arrived in the dark"; } }],
  handles: [
    { keys: ["ax", "ay"], ranges: [[-120, 120], [-275, -42]], label: ["Start of the walk, left and right", "Start of the walk, far from the wall or close to it"], from: 6, value: (s) => told(s), at: (s) => on(YAW, PITCH, [s.ax, s.ay, 0]), drag: (p) => { const q = ground(p); return { ax: clamp(q[0], -120, 120), ay: clamp(q[1], -275, -42) }; } },
    { keys: ["bx", "by"], ranges: [[-120, 120], [-275, -42]], label: ["End of the walk, left and right", "End of the walk, far from the wall or close to it"], from: 6, value: (s) => told(s), at: (s) => on(YAW, PITCH, [s.bx, s.by, 0]), drag: (p) => { const q = ground(p); return { bx: clamp(q[0], -120, 120), by: clamp(q[1], -275, -42) }; } },
  ],
  draw(g, s, env) {
    const { look: K, t, view } = env, w = space(g, { yaw: YAW, pitch: PITCH }), wide = view[2] - view[0];
    const since = env.hands ? env.since.walk ?? Infinity : Infinity, W = s.walks > 0.5 ? walk(s, since < 60 ? Math.min(since, 11) : -1) : null, light = W ? Math.max(s.light, W.light) : s.light, p = W ? W.p : PATH(s.u), q = warmth(p);
    const into = smooth(clamp((60 - wide) / 40)); // 1 inside the dome
    if (into < 1) {
      yard(g, w, K, light, view);
      strips(g, w, K, s.strips * (1 - 0.55 * light), q, s.heat, t);
      if (W) { const a = w.p([s.ax, s.ay, 0]), b = w.p([s.bx, s.by, 0]); g.line([a, b], { stroke: K.ink, width: 1.8, dash: [2, 7], cap: "round", alpha: 0.8 * s.walks }); flag(g, w, K, [s.bx, s.by, 0], s.walks); }
      if (light > 0) shadowOf(g, w, K, p, light);
      const sits = [24, -318, 0]; if (light > 0) shadowOf(g, w, K, sits, light, 11, 5); cat(g, w, K, sits, s.heat, light);
      const dir = W ? Math.sign(on(YAW, PITCH, [s.bx - s.ax, s.by - s.ay, 0])[0]) || 1 : 1; walker(g, w, K, p, W ? W.gone / 15 : s.u * 510 / 15, dir, s.heat, light, wide < 260 ? t : null);
      if (s.beams > 0) beams(g, w, K, s.beams);
      lamp(g, w, K, light, t);
    }
    if (into > 0) this.inside(g, w, s, env, into, q, p);
    w.done(); if (into * s.trace > 0) this.swing(g, K, s, into * s.trace);
  },
  /** Within the dome: a steel can with a window, two plates behind it, and the picture that a lens throws on them. */
  inside(g, w, s, env, k, q, p) {
    const { look: K } = env; g.with({ alpha: k }, () => g.flood(K.edge));
    w.decal(EYE, [1, 0, 0], [0, 0, -1], () => g.with({ alpha: k }, () => {
      g.glow([0, 0], 7, K.ground, 0.9); g.circle([0.1, 0.14], 2.72, { fill: K.shadow }).circle([0, 0], 2.6, { fill: g.linear([-1.8, -1.8], [1.8, 1.8], [[0, shade(K.silicon, 0.25)], [0.5, K.silicon], [1, shade(K.silicon, -0.45)]]), stroke: K.edge, width: 1.6 }).circle([0, 0], 2.34, { stroke: shade(K.silicon, -0.35), width: 1.4 }).circle([0, 0], 2.3, { stroke: shade(K.silicon, 0.4), width: 1, alpha: 0.6 });
      const hole = [[-1.78, -1.2], [1.78, -1.2], [1.78, 1.2], [-1.78, 1.2]]; g.poly(hole, { fill: shade(K.graphite, -0.4), stroke: K.edge, width: 1.6 });
      for (const [x, c, v] of [[1, K.coral, q.left], [-1, K.charge, q.right]]) { // 1 unit is 1 mm here. A lens swaps the sides: the strip on the left of each pair falls on the plate on the right
        g.rect(x - 0.52 + 0.05, -1.0 + 0.06, 1.04, 2.0, { fill: K.shadow }).rect(x - 0.52, -1, 1.04, 2, { fill: g.linear([x - 0.5, -1], [x + 0.5, 1], [[0, mix(shade(K.silicon, -0.35), c, 0.18 + 0.78 * v)], [1, mix(shade(K.silicon, -0.55), c, 0.12 + 0.7 * v)]]), stroke: mix(shade(K.silicon, 0.2), c, 0.5), width: 1.4 });
        if (v > 0.02) g.glow([x, 0], 1.9, c, 0.5 * v);
      }
      // the picture: the lens turns it by half a turn, so it hangs head down, faces the other way and moves the other way
      const a = (Math.atan2(p[0], -p[1]) * 180) / Math.PI, near = LENS.reduce((b, l) => (Math.abs(a - l) < Math.abs(a - b) ? l : b), 99), x = -12 * Math.tan(rad(a - near));
      g.with({ clip: hole }, () => g.with({ at: [x, -0.82], scale: [-0.0245, -0.0245] }, () => figure(g, K, 0, 1, 1, 0, 0)));
      g.line([[-1.3, -1.15], [-0.6, 1.15]], { stroke: K.glass, thick: 0.16, alpha: 0.12 }).line([[-0.95, -1.15], [-0.25, 1.15]], { stroke: K.glass, thick: 0.05, alpha: 0.14 });
    }), { layer: 9 });
  },
  /** The signal so far, as the picture crossed, over a level line. An amplifier rounds its corners off. */
  swing(g, K, s, e) {
    const c = on(YAW, PITCH, EYE), y0 = c[1] + 3.3, u0 = 0.476, u1 = 0.625, raw = signal(u0, u1, 160), pts = raw.map(([u], i) => { let n = 0, v = 0; for (let j = Math.max(0, i - 24); j <= Math.min(160, i + 24); j++) { const k = Math.exp(-(((j - i) / 9) ** 2)); n += k; v += k * raw[j][1]; } return [u, v / n]; }).filter(([u]) => u <= s.u + 1e-6).map(([u, v]) => [c[0] + lerp(-2.45, 2.75, (u - u0) / (u1 - u0)), y0 - 1.05 * v]);
    g.line([[c[0] - 2.6, y0], [c[0] + 2.8, y0]], { stroke: K.soft, width: 1.2, alpha: 0.7 * e }); if (pts.length < 2) return;
    thread(g, K, pts, { thick: 0.075, color: K.shell, glow: 0.8, k: e }); g.circle(pts.at(-1), 0.11, { fill: K.ink, alpha: e });
  },
  notes: {
    answer: "Your body gives off infrared light that no eye can see. The ribbed dome on a motion sensor splits the yard into strips and sends each strip to one of two small pads. When you cross from strip to strip, first one pad warms and then the other. That swing turns on the lamp.",
    meet: [["Public restrooms", "Sit still for long enough and the light goes out. The sensor feels change, and you stopped changing."], ["Museums and alarms", "The small white box in the corner of a room often holds the same sensor, which only takes in. Some add a radar that sends out waves of its own."], ["Cats", "A cat is as warm as you are. Alarms made for homes with pets are built to overlook small animals near the floor."]],
    number: ["10 m", "About how far a common sensor reaches. Farther away, a person no longer fills a strip, and the change is too small."],
    wrong: ["The lamp sees you with a beam or a camera.", "This kind is called a passive infrared sensor, or PIR sensor, because it sends out nothing. It takes no picture that anybody could look at. Two pads feel warmth, and that is all."],
    about: { name: "Passive infrared sensor", wiki: "https://en.wikipedia.org/wiki/Passive_infrared_sensor" }, see: ["animals/compound-eye", "optics/refraction"],
  },
};
/** The signal while somebody walks the path of the story from u0 to u1, as [u, height]. */
function signal(u0, u1, n) { const out = []; let last = null, v = 0; const dt = ((u1 - u0) * 510) / PACE / n; for (let i = 0; i <= n; i++) { const u = lerp(u0, u1, i / n), q = warmth(PATH(u)), d = q.left - q.right; if (last !== null) v += d - last; v *= Math.exp(-dt / 0.5); last = d; out.push([u, v]); } return out; }
const ground = (p) => { const c = Math.cos(rad(YAW)), s = Math.sin(rad(YAW)), v = -p[1] / Math.sin(rad(PITCH)); return [p[0] * c + v * s, -p[0] * s + v * c]; };
const told = (s) => { const w = walk(s, 11), far = (x, y) => (Math.hypot(x, y) / M).toFixed(1); return `The walk starts ${far(s.ax, s.ay)} meters from the lamp and ends ${far(s.bx, s.by)} meters from it. ${w.first < 60 ? "It will set off the lamp" : "It will stay dark"}`; };

/** Lawn, wall, door, stepping stones and bushes, by night or in the light of the lamp. */
function yard(g, w, K, light, [x0, y0, x1, y1]) {
  const lawn = mix(shade(K.board, -0.5), K.ground, 0.74), wall = mix(K.ground, K.shell, 0.17), foot = (x) => w.p([x, 0, 0]);
  g.flood(lawn);
  range(520, (i) => { const x = lerp(-620, 760, hash(i, 1)), y = -6 - 640 * hash(i, 2), a = w.p([x, y, 0]), h = 2.4 + 2.6 * hash(i, 3); if (a[0] < x0 || a[0] > x1 || a[1] < y0 || a[1] > y1 + 6) return; g.line([[add(a, [-1.4, 0]), add(a, [-2.4, -h])], [a, add(a, [0.3, -h * 1.25])], [add(a, [1.4, 0]), add(a, [2.6, -h * 0.9])]], { stroke: mix(lawn, K.board, 0.75), width: 0.9, alpha: 0.6 }); });
  for (let i = 0; i < 8; i++) { const c = [106 + 27 * i, -34 - i * 44], pts = through(range(9, (j) => { const a = (j / 9) * TAU, r = 1 + 0.12 * spread(j, i + 20); return w.p([c[0] + 21 * r * Math.cos(a), c[1] + 14 * r * Math.sin(a), 0]); }), 6, true); g.poly(pts.map((p) => add(p, [0.6, 2.2])), { fill: shade(lawn, -0.5) }).poly(pts, { fill: mix(K.silicon, lawn, 0.62), stroke: K.edge, width: 1 }); }
  const quad = (a, b, z0, z1, o) => g.poly([[a, 0, z0], [b, 0, z0], [b, 0, z1], [a, 0, z1]].map(w.p), o);
  quad(-1400, 1400, 0, 900, { fill: wall }); quad(-1400, 1400, 0, 14, { fill: shade(wall, -0.3) }); g.line([foot(-1400), foot(1400)], { stroke: K.edge, width: 1.6 });
  quad(78, 128, 4, 92, { fill: mix(K.coral, K.ground, 0.55), stroke: K.edge, width: 1.4 }); quad(85, 121, 52, 84, { fill: shade(K.graphite, 0.05), stroke: K.edge, width: 1 }); quad(85, 121, 12, 44, { stroke: K.edge, width: 1, alpha: 0.7 }); g.circle(w.p([121, -1, 48]), 1.5, { fill: K.copper });
  const v = space(g, { yaw: YAW, pitch: PITCH }), leaf = mix(shade(K.board, -0.3), K.ground, 0.3); for (const [x, y, r] of [[176, -14, 20], [204, -18, 15], [232, -14, 18]]) { v.shadow([x, y, 0], r * 1.3, r * 0.6, 0.5); v.sphere({ at: [x, y, r * 0.8], r, color: leaf, gloss: 0.05 }); } v.done();
  if (light > 0) { // what the lamp lights up
    const c = w.p([0, -30, 0]), lamp = w.p([0, -14, HANG]); g.with({ blend: "screen" }, () => { g.with({ at: c, scale: [1, 0.66] }, () => g.circle([0, 0], 560, { fill: g.radial([0, 0], 560, [[0, alpha(K.shell, 0.58 * light)], [0.22, alpha(K.shell, 0.34 * light)], [0.45, alpha(K.shell, 0.15 * light)], [0.7, alpha(K.shell, 0.05 * light)], [1, alpha(K.shell, 0)]]) })); g.circle(lamp, 190, { fill: g.radial(lamp, 190, [[0, alpha(K.shell, 0.36 * light)], [1, alpha(K.shell, 0)]]) }); });
  }
}
/** The strips on the lawn: each color leads to the plate of the same color. The one that somebody stands in shines. */
function strips(g, w, K, k, q, heat, t) {
  if (k <= 0) return; const c = w.p([0, -9, 0]);
  STRIPS.forEach((s, i) => { const P = (a, r) => w.p([r * Math.sin(rad(a)), -9 - r * Math.cos(rad(a)), 0]), a = s.a - HALF, b = s.a + HALF, col = s.side > 0 ? K.coral : K.charge, hot = q.each[i], pts = [...range(5, (j) => P(lerp(a, b, j / 4), 52)), ...range(9, (j) => P(lerp(b, a, j / 8), REACH))], far = P(s.a, REACH), near = P(s.a, 52);
    const f = (v) => [[0, alpha(col, 0)], [0.14, alpha(col, v)], [0.6, alpha(col, v * 0.75)], [1, alpha(col, v * 0.12)]]; g.poly(pts, { fill: g.linear(near, far, f((0.42 + 0.4 * hot) * k)) }); g.line([[P(a, 60), P(a, REACH)], [P(b, 60), P(b, REACH)]], { stroke: g.linear(near, far, f(0.7 * k)), width: 1 }); });
}
/** The same strips on their way through the air, from the ribs of the dome down to the lawn. */
function beams(g, w, K, k) { const o = w.p([EYE[0], EYE[1] - 2, EYE[2] - 2]); STRIPS.forEach((s) => { const P = (r) => w.p([r * Math.sin(rad(s.a)), -9 - r * Math.cos(rad(s.a)), 0]), col = s.side > 0 ? K.coral : K.charge, a = P(56), b = P(230); g.poly([o, a, b], { fill: g.linear(o, b, [[0, alpha(col, 0.42 * k)], [0.5, alpha(col, 0.1 * k)], [1, alpha(col, 0)]]), blend: "screen" }); g.line([o, a], { stroke: g.linear(o, a, [[0, alpha(col, 0.9 * k)], [1, alpha(col, 0.15 * k)]]), width: 1 }); }); }
/** The lamp on its bracket, with the ribbed dome under it. */
function lamp(g, w, K, light) {
  const v = space(g, { yaw: YAW, pitch: PITCH }), steel = mix(K.shell, K.silicon, 0.3), c = w.p([0, -14, HANG + 6]);
  v.cylinder({ at: [0, 0, HANG + 2], axis: "y", r: 9, h: 2, color: shade(steel, -0.25), turn: [["z", 180]] }); v.box({ at: [0, -9, HANG + 1], size: [4, 14, 4], color: shade(steel, -0.2) });
  v.lathe({ at: [0, -15, HANG - 5], profile: [[7.5, 0], [8.5, 3], [8.5, 12], [6, 17], [0.1, 19]], n: 40, color: steel, gloss: 0.4, creases: [2] }); v.cylinder({ at: [0, -15, HANG - 7], r: 7.4, h: 2, color: mix(K.shell, K.ink, 0.5) }); v.cylinder({ at: [0, -9, HANG - 14], r: 3.4, h: 9, color: shade(steel, -0.1), layer: -1 }); v.done();
  if (light > 0) { g.glow(add(c, [0, 6]), 100, K.shell, 0.75 * light); g.ellipse(w.p([0, -15, HANG - 7]), 7.4, 7.4 * Math.sin(rad(PITCH)), { fill: K.ink, alpha: light }); }
  const d = w.p(EYE), r = 5.2; g.circle(d, r, { fill: g.radial(d, r, [[0, mix(K.shell, K.ink, 0.5)], [0.7, mix(K.shell, K.silicon, 0.4)], [1, shade(K.silicon, -0.3)]], add(d, [-1.6, -1.8])), stroke: K.edge, width: 1.3 });
  g.with({ clip: range(40, (i) => polar(r, (i / 40) * TAU, d)) }, () => { for (let i = 1; i < 6; i++) { const x = r * Math.sin(rad(-60 + i * 20)) + 0.6; g.line(range(13, (j) => { const a = -Math.PI / 2 + (Math.PI * j) / 12; return add(d, [x * Math.cos(a), r * Math.sin(a)]); }), { stroke: shade(K.silicon, -0.35), width: 1.1 }); } g.line(range(13, (j) => add(d, [r * Math.cos((Math.PI * j) / 12), 1.4 + 1.6 * Math.sin((Math.PI * j) / 12)])), { stroke: shade(K.silicon, -0.35), width: 1.1 }); });
}
/** Whoever stands in the light throws a long shadow away from the lamp. */
function shadowOf(g, w, K, [x, y], k, tall = 70, wide = 8) { const r = Math.hypot(x, y) || 1, d = [x / r, y / r], L = Math.min(300, (tall * r) / Math.max(20, HANG - tall)), n = [-d[1], d[0]], P = (a, b) => w.p([x + d[0] * a + n[0] * b, y + d[1] * a + n[1] * b, 0]); g.poly(through([P(-3, 0), P(2, wide * 0.8), P(L * 0.55, wide * 1.35), P(L * 0.86, wide * 0.9), P(L, 0), P(L * 0.86, -wide * 0.9), P(L * 0.55, -wide * 1.35), P(2, -wide * 0.8)], 6, true), { fill: g.linear(P(0, 0), P(L, 0), [[0, alpha(K.edge, 0.75 * k)], [1, alpha(K.edge, 0.12 * k)]]) }); }
/** A figure on foot, drawn upright at its place on the lawn. run counts steps. */
function walker(g, w, K, [x, y], run, dir, heat, light, t) {
  const c = w.p([x, y, 0]), chest = add(c, [0, -44 * UP]); g.with({ at: c, scale: [1, Math.sin(rad(PITCH))] }, () => g.shadow([0, 0], 14, 9, 0.55));
  if (heat > 0) { g.glow(chest, 62, K.field, 0.75 * heat); if (t != null) for (let i = 0; i < 6; i++) { const u = ((t * 0.32 + i / 6) % 1 + 1) % 1, r = 16 + 74 * u; g.with({ at: chest, scale: [0.82, 1] }, () => g.circle([0, 0], r, { stroke: K.field, width: 1.3, alpha: 0.5 * heat * clamp(u * 6) * (1 - u) ** 1.2 })); } }
  g.with({ at: c, scale: [dir, UP * 1.12] }, () => figure(g, K, run, 1, heat, light, 1));
}
/** 72 units tall, feet at [0, 0], walking to the right. Warm skin shines more than cloth does. */
function figure(g, K, run, alphaK, heat, light, edge) {
  const a = run * Math.PI, sw = Math.sin(a), out = edge ? { stroke: K.edge, width: 1.2 } : {}, day = (night, lit) => mix(night, lit, light), hot = (v) => mix(mix(K.graphite, K.field, 0.25 + 0.6 * v * heat), K.ink, 0.5 * Math.max(0, v - 0.6) * heat);
  const coat = day(hot(0.55), shade(K.coral, -0.08)), dark = day(hot(0.35), mix(K.graphite, K.silicon, 0.3)), skin = day(hot(1), K.skin), hair = day(hot(0.45), shade(K.graphite, 0.1));
  const limb = (pts, w0, w1, c) => { const [p, q, r] = pts, b = through([p, q, r], 8), n = b.length; const L = [], R = []; b.forEach((v, i) => { const m = b[Math.min(n - 1, i + 1)], l = b[Math.max(0, i - 1)], d = Math.hypot(m[0] - l[0], m[1] - l[1]) || 1, k = lerp(w0, w1, i / (n - 1)) / 2, o = [(-(m[1] - l[1]) / d) * k, ((m[0] - l[0]) / d) * k]; L.push(add(v, o)); R.unshift(add(v, o, -1)); }); g.poly([...L, ...R], { fill: c, ...out }); };
  const leg = (q, c) => { const f = [13 * q, -Math.max(0, -q) * 2.2 - 1.6], bend = Math.max(0, -q) * 3 + 1.2; limb([[0, -36], [6.2 * q + bend, -19], f], 8.4, 4.6, c); g.poly(through([add(f, [-2.6, -1.4]), add(f, [2, -2]), add(f, [6.6, 0.4]), add(f, [6.2, 1.8]), add(f, [-2.8, 1.8])], 5, true), { fill: day(hot(0.3), K.graphite), ...out }); };
  const arm = (q, c) => { limb([[0.6, -56], [6 * q - 1.4, -45], [10 * q + 2.6, -36.5]], 5.4, 4, c); g.circle([10.4 * q + 3.2, -35], 2.1, { fill: skin, ...out }); };
  arm(-sw, shade(coat, -0.25)); leg(-sw, shade(dark, -0.2)); leg(sw, dark);
  g.poly(through([[-1.4, -60], [3.4, -59.6], [6, -54], [6.3, -44], [7.2, -31], [0, -29.6], [-7.2, -30.6], [-6.6, -44], [-5.8, -54]], 7, true), { fill: g.linear([-7, -55], [7, -35], [[0, shade(coat, 0.18)], [1, shade(coat, -0.2)]]), ...out });
  g.poly([[-1.8, -62.5], [2.6, -62.5], [3, -58.5], [-2.4, -58.5]], { fill: shade(skin, -0.15) }); g.poly(through([[0.4, -73.6], [4.4, -72.4], [5.2, -69.4], [6.5, -67.2], [5.3, -66.2], [5, -63.6], [2.4, -62], [-1.6, -62.6], [-4, -66], [-3.8, -71]], 6, true), { fill: skin, ...out }); g.poly(through([[4.6, -72.2], [1, -74.8], [-3.6, -73.4], [-5.2, -68.6], [-3.6, -63.6], [-1.6, -64], [-1.2, -68], [1.6, -70.6]], 6, true), { fill: hair, ...out });
  arm(sw, coat); g.poly(through([[-3.4, -61.4], [1, -60.2], [4.4, -61], [4.6, -57.6], [0, -56.4], [-4, -57.8]], 6, true), { fill: day(hot(0.7), K.shell), ...out });
}
function cat(g, w, K, at, heat, light) { const c = w.p(at), f = mix(mix(K.graphite, K.field, 0.65 * heat + 0.1), mix(K.graphite, K.silicon, 0.4), light); g.glow(add(c, [0, -6]), 18, K.field, 0.6 * heat); g.poly(through([[-4.5, 0], [-4.6, -5], [-2, -9.5], [-2.6, -13], [-1.8, -15.6], [-0.2, -14], [1.6, -14.2], [3, -15.8], [3.6, -12.6], [2.4, -9.6], [3.8, -4], [3.6, 0]], 5, true).map((p) => add(c, p)), { fill: f, stroke: K.edge, width: 1 }); g.line(through([[-4, -0.8], [-8, -0.4], [-10, -3], [-9, -6]], 6).map((p) => add(c, p)), { stroke: f, thick: 1.8 }); }
/** A small flag where the walk ends. */
function flag(g, w, K, at, k) { const a = w.p(at), b = add(a, [0, -30]); g.with({ alpha: k }, () => { g.line([a, b], { stroke: K.edge, thick: 2.4 }).line([a, b], { stroke: K.shell, thick: 1.4 }); g.poly([b, add(b, [16, 5]), add(b, [0, 11])], { fill: K.coral, stroke: K.edge, width: 1.2 }); }); }
