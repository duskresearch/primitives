import { TAU, add, clamp, hash, lerp, phase, rad, range, smooth } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { hello, number } from "./parts.mjs";
import { voices } from "../music/_sound.mjs";

// A slice of sound as a ribbon that runs along x, its height the squeeze of the air. y is the width of the ribbon, z is up.
const BASE = 62, HIGH = 40, WIDE = 22, SWING = 156, NOTE = 100; // SWING: one swing of the hello. NOTE: one swing of the single note on the last screens
const VIEW = { d: [15, 25], t: [47, 33] }, view = (tall) => VIEW[tall ? "t" : "d"];
const on = ([yaw, pitch], [x, y, z = 0]) => { const c = Math.cos(rad(yaw)), s = Math.sin(rad(yaw)); return [x * c - y * s, -((x * s + y * c) * Math.sin(rad(pitch)) + z * Math.cos(rad(pitch)))]; };
const see = (k, p, w, h, u = 0.5, v = 0.5) => { const c = on(VIEW[k], p); return [c[0] - u * w, c[1] - v * h, w, h]; };
/** The sound itself, -1 to 1, at x. note blends from the hello to one pure note. */
const wave = (s, x) => (s.note < 1 ? (1 - s.note) * hello(0.672 + x / (9 * SWING)) : 0) + (s.note > 0 ? s.note * 0.86 * Math.sin((TAU * x) / NOTE + 0.6) : 0);
/** The one ribbon without fast wiggles that passes through every pin. Each pin adds a small wave of its own that is zero at all the other pins. */
function redraw(s) {
  const N = 30, at = new Map(), pin = (k) => { if (!at.has(k)) at.set(k, wave(s, k * s.gap)); return at.get(k); };
  return (x) => { const q = x / s.gap, m = Math.floor(q); let v = 0; for (let k = m - N + 1; k <= m + N; k++) { const d = q - k; v += pin(k) * (Math.abs(d) < 1e-9 ? 1 : (Math.sin(Math.PI * d) / (Math.PI * d)) * Math.cos((Math.PI * d) / (2 * N)) ** 2); } return v; };
}
const perSwing = (s) => NOTE / s.gap;
/** How far the redrawn note is from the one that was sung, and the length of its swing: the distance from the note to the nearest whole multiple of the measuring rate. */
function heard(s) { const f = 1 / NOTE, r = 1 / s.gap, a = Math.abs(f - Math.round(f / r) * r); return { ratio: a / f, wrong: perSwing(s) < 2 }; }
const FALSE = (s) => smooth(clamp((2.06 - perSwing(s)) / 0.12)) * s.note;

export default {
  ask: "How can a song be nothing but numbers?",
  opening: { old: 1, pins: 0, tape: 0, lay: 0, gap: 22, note: 0, tell: 0 },
  frame: see("d", [0, 0, 50], 520, 325), tall: see("t", [0, 0, 50], 260, 380),
  title: { set: { pins: 1, tape: 1 }, frame: see("d", [10, -10, 50], 372, 232, 0.5, 0.4), tall: see("t", [0, -10, 54], 196, 330, 0.5, 0.43), at: "br", room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1] },
  beats: [
    { say: "A hello squeezes and thins the air, over and over. Draw the squeeze as height, and a slice of the hello becomes a ribbon.", set: {}, frame: see("d", [0, 0, 40], 560, 350, 0.5, 0.56), tall: see("t", [0, 0, 46], 262, 390, 0.5, 0.5), at: "tl", room: [0, 0, 1, 1] },
    { say: "A machine measures its height at even steps, many thousands of times a second.", set: { pins: 1 }, frame: see("d", [0, 0, 40], 420, 262, 0.5, 0.52), tall: see("t", [0, 0, 46], 230, 340, 0.5, 0.5), at: "br", room: [0, 0, 1, 1] },
    { say: "Every height is written down as a number.", set: { pins: 1, tape: 1 }, frame: see("d", [44, -30, 34], 178, 111, 0.5, 0.51), tall: see("t", [22, -30, 34], 92, 132, 0.5, 0.52), at: "br", room: [0, 0, 1, 1] },
    { say: "Take the sound away, and only the numbers are left.", set: { pins: 1, tape: 1, old: 0 }, frame: see("d", [0, -20, 40], 470, 294, 0.5, 0.52), tall: see("t", [0, -20, 40], 250, 370, 0.5, 0.5), at: "br", room: [0, 0, 1, 1] },
    { say: "The smoothest ribbon through\nthe pins is the old one.", size: "l", set: { pins: 1, tape: 1, old: 0, lay: 1 }, frame: see("d", [0, -20, 40], 430, 269, 0.5, 0.6), tall: see("t", [0, -20, 40], 256, 380, 0.5, 0.5), at: "tl", room: [0, 0, 1, 1] },
    { say: "The fastest swings people hear come about 20,000 times a second. A CD measures 44,100 times, so each swing gets more than two pins, and nothing you could hear slips between them.", set: { pins: 1, tape: 0, old: 0, lay: 1, note: 1, gap: NOTE / 2.205 }, frame: see("d", [20, 0, 50], 330, 206, 0.42, 0.42), tall: see("t", [0, 0, 60], 190, 290, 0.5, 0.52), at: "br", room: [0, 0, 1, 1] },
  ],
  play: { say: "Here is one steady note. Pull the pins apart until the ribbon breaks away and shows a slow note that nobody sang.", set: { gap: 27, old: 0, tell: 1 }, frame: see("d", [0, -10, 40], 480, 300, 0.5, 0.55), tall: see("t", [10, -10, 44], 262, 390, 0.5, 0.5), at: "tl", room: [0, 0, 1, 1] },
  handles: [{ key: "gap", min: 17, max: 118, label: "Space between the pins", from: 7,
    value: (s) => { const h = heard(s); return `${perSwing(s).toFixed(1)} pins for each swing. ${h.wrong ? (h.ratio < 0.02 ? "Every pin has the same height, and the ribbon is flat" : `The ribbon shows a false note, ${(1 / h.ratio).toFixed(1)} times slower than the real one`) : "The ribbon shows the note that was sung"}`; },
    at: (s, env) => on(view(env.tall), [s.gap, 0, 0]), drag: (p, s, env) => clamp(p[0] / Math.cos(rad(view(env.tall)[0])), 17, 118) }],
  audioLabel: "Hear the ribbon",
  audio(ac, out) { const v = voices(ac, out, 2, "pure"); return { update(s) { const say = Math.max(s.old, s.lay), n = s.note; v.shape(0, [0.8, 0.32]); v.set(0, 196, 0.8 * say * (1 - n)); const h = heard(s); v.set(1, Math.max(30, 587 * h.ratio), 0.8 * s.lay * n * smooth(clamp(h.ratio * 12))); }, stop() { v.stop(); } }; },
  draw(g, s, env) {
    const { look: K, tall } = env, [yaw, pitch] = view(tall), w = space(g, { yaw, pitch }), [vx0, vy0, vx1, vy1] = env.view, c = Math.cos(rad(yaw)), X0 = Math.min(vx0 / c, -150) - 60, X1 = Math.max(vx1 / c, 150) + 60, fresh = redraw(s);
    const up = (v) => BASE + HIGH * v, off = 1 - s.old, lift = 420 * off * off, bad = FALSE(s), color = mix(K.voice, K.field, bad), end = s.lay >= 1 ? X1 : lerp(X0, X1, smooth(s.lay));
    // the bench: a rail that the pins stand in, and the shadow of whatever hangs over it
    const flat = (x0, x1, y0, y1, z, o) => g.poly([[x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]].map(w.p), o);
    if (s.old > 0) shadow(g, w, K, X0, X1, 0.42 * s.old ** 2, 14 + 60 * off); if (s.lay > 0) shadow(g, w, K, X0, end, 0.42, 14);
    const rail = smooth(clamp(s.pins * 3)); if (rail > 0) { const from = lerp(X1, X0, rail); flat(from, X1, -5, 5, 0, { fill: mix(K.graphite, K.ground, 0.25) }); flat(from, X1, -5, -5, 0, {}); g.poly([[from, -5, 0], [X1, -5, 0], [X1, -5, -5], [from, -5, -5]].map(w.p), { fill: shade(K.graphite, -0.3) }); g.line([[w.p([from, -5, 0]), w.p([X1, -5, 0])], [w.p([from, 5, 0]), w.p([X1, 5, 0])]], { stroke: mix(K.graphite, K.silicon, 0.4), width: 1.1 }); }
    if (s.tape > 0) tape(g, w, K, s, X0, X1);
    // pins, from the far end to the near end
    const ks = range(Math.ceil((X1 - X0) / s.gap) + 1, (i) => Math.floor(X1 / s.gap) - i).filter((k) => k * s.gap > X0), grown = (k) => smooth(clamp(s.pins * 1.9 - 0.9 * clamp((k * s.gap - X0) / (X1 - X0)))), pins = ks.map((k) => ({ x: k * s.gap, v: wave(s, k * s.gap), k: grown(k) })).filter((p) => p.k > 0);
    for (const p of pins) { const a = w.p([p.x, 0, 0]), b = w.p([p.x, 0, up(p.v) * p.k]); g.ellipse(a, 2.6, 1.3, { fill: K.shadow, alpha: 0.7 }).line([a, b], { stroke: K.edge, thick: 2.5, cap: "butt" }).line([a, b], { stroke: mix(K.copper, K.voice, 0.45), thick: 1.5, cap: "butt" }).line([add(a, [-0.35, 0]), add(b, [-0.35, 0])], { stroke: shade(K.voice, 0.3), thick: 0.4, cap: "butt" }); }
    // the ribbon that was sung, the ribbon that is drawn again, and a thin line for the true note where the two part
    if (s.old > 0) ribbon(g, w, K, K.voice, (x) => up(wave(s, x)) + lift, X0, X1);
    if (s.lay > 0) {
      if (bad > 0) { const pts = range(Math.round((X1 - X0) / 2.5), (i) => w.p([X0 + i * 2.5, 0, up(wave(s, X0 + i * 2.5))])); g.line(pts, { stroke: K.voice, thick: 6, alpha: 0.12 * bad, blend: "screen" }).line(pts, { stroke: K.voice, width: 1.8, alpha: 0.9 * bad }); }
      ribbon(g, w, K, color, (x) => up(fresh(x)), X0, end, 1 - 0.22 * bad);
      if (s.lay < 1) { const r = 5 + 15 * (1 - smooth(s.lay)), v = space(g, { yaw, pitch }); v.cylinder({ at: [end, -WIDE, up(fresh(end)) + r], axis: "y", r, h: 2 * WIDE, n: 40, color: K.voice, inner: r * 0.25 }); v.done(); const o = [end, -WIDE - 0.2, up(fresh(end)) + r]; g.line(range(90, (i) => { const a = i * 0.32, q = r * (1 - i / 110); return w.p([o[0] + q * Math.cos(a), o[1], o[2] + q * Math.sin(a)]); }), { stroke: shade(K.copper, -0.45), width: 1 }); }
    }
    for (const p of pins) { const q = w.p([p.x, 0, up(p.v) * p.k]); g.glow(q, 9, K.voice, 0.5 * p.k).circle(q, 3.1, { fill: g.radial(q, 3.1, [[0, mix(K.voice, K.ink, 0.75)], [0.6, K.voice], [1, shade(K.voice, -0.35)]], add(q, [-1, -1.1])), stroke: K.edge, width: 1 }); }
    if (s.tell > 0) g.label(`${perSwing(s).toFixed(1)} pins for each swing`, w.p([tall ? -62 : -150, -34, 0]), { size: tall ? 18 : 26, serif: true, anchor: tall ? "start" : "middle", color: mix(K.ink, K.field, bad), alpha: s.tell });
  },
  notes: {
    answer: "A machine measures the height of the sound wave many thousands of times a second and writes each height down as a number. Played back in order, the numbers draw the same wave again, because between two measurements the air had no time to do anything you could hear. Sound kept this way is digital sound.",
    meet: [["Compact discs", "A CD holds 44,100 heights for every second and each ear. Each height is one of 65,536 steps."], ["Phone calls", "An old-fashioned call measures 8,000 times a second. Everything above 4,000 swings is cut off, so s and f sound alike."], ["False notes", "A recorder filters out swings that are too fast before it measures. Any that slipped through would come back as slow notes nobody played."]],
    number: ["44,100", "Measurements in one second of a CD. That is a little more than two for the fastest swing a young ear can hear."],
    wrong: ["Digital sound is a staircase, and the parts between the steps are lost.", "A staircase never reaches your ear. The player smooths the steps away, and only one smooth wave fits the numbers. It is almost exactly the one that went in, as long as no swing was too fast for the pins."],
    about: { name: "Digital audio", wiki: "https://en.wikipedia.org/wiki/Digital_audio" }, see: ["perception/wagon-wheel-effect", "music/sound-wave", "devices/quartz-crystal", "devices/flash-memory"],
  },
};

/** A satin ribbon over the line z = h(x), from x0 to x1. Every piece takes the light by its slope. */
function ribbon(g, w, K, color, h, x0, x1, k = 1) {
  const n = Math.max(2, Math.ceil((x1 - x0) / 2.6)), xs = range(n + 1, (i) => lerp(x0, x1, i / n)), z = xs.map(h), near = xs.map((x, i) => w.p([x, -WIDE, z[i]])), far = xs.map((x, i) => w.p([x, WIDE, z[i]])), edge = xs.map((x, i) => w.p([x, -WIDE, z[i] - 1.7]));
  const dark = mix(shade(mix(color, K.copper, 0.7), -0.3), K.ground, 0.16), order = range(n, (i) => i); if (w.depth([1, 0, 0]) > w.depth([0, 0, 0])) order.reverse();
  g.with({ alpha: k }, () => {
    for (const i of order) {
      const dz = (z[i + 1] - z[i]) / (xs[i + 1] - xs[i]), l = Math.hypot(dz, 1), m = [-dz / l, 0, 1 / l], up = w.faces(m), nrm = up ? m : m.map((v) => -v), lit = clamp(0.42 - 0.66 * nrm[0] + 0.14 * nrm[2]), sheen = Math.exp(-(((dz - 0.5) / 0.34) ** 2)), base = mix(dark, shade(color, 0.1), smooth(lit));
      const c = up ? mix(base, mix(color, K.ink, 0.62), 0.6 * sheen) : mix(dark, K.edge, 0.35); g.poly([near[i], near[i + 1], far[i + 1], far[i]], { fill: c, stroke: c, width: 0.8 });
      g.poly([near[i], near[i + 1], edge[i + 1], edge[i]], { fill: mix(dark, K.edge, 0.2), stroke: mix(dark, K.edge, 0.2), width: 0.6 });
    }
    g.line(edge, { stroke: K.edge, width: 1.3 }).line(far, { stroke: K.edge, width: 1.1, alpha: 0.85 }).line(near, { stroke: mix(color, K.ink, 0.55), width: 1.3 });
    if (x1 - x0 > 60) g.line([[near[0], far[0]], [near.at(-1), far.at(-1)]], { stroke: K.edge, width: 1 });
  });
}
function shadow(g, w, K, x0, x1, k, off) { const P = (x, y) => w.p([x + off, y - off * 0.5, 0]); for (const [q, a] of [[1.35, 0.35], [1.1, 0.35], [0.85, 0.5]]) g.poly([P(x0, -WIDE * q), P(x1, -WIDE * q), P(x1, WIDE * q), P(x0, WIDE * q)], { fill: K.shadow, alpha: a * k }); }
/** A paper tape in front of the rail, one number under each pin. */
function tape(g, w, K, s, X0, X1) {
  const slide = (X1 - X0 + 40) * (1 - smooth(clamp(s.tape * 1.4))), paper = mix(K.shell, K.ink, 0.25), a = X0 + slide, b = X1 + slide, P = (x, y, z = 0) => w.p([x, y, z]);
  g.poly([P(a + 5, -52), P(b + 5, -52), P(b + 5, -21), P(a + 5, -21)].map((p) => add(p, [1.5, 3])), { fill: K.shadow, alpha: 0.6 }); g.poly([P(a, -50), P(b, -50), P(b, -19), P(a, -19)], { fill: g.linear(P(0, -19), P(0, -50), [[0, shade(paper, -0.12)], [0.3, paper], [1, shade(paper, 0.08)]]), stroke: K.edge, width: 1.2 });
  const holes = range(Math.ceil((X1 - X0) / 7.3), (i) => [Math.ceil(a / 7.3) * 7.3 + i * 7.3 + (slide % 7.3), -23]); for (const [x, y] of holes) if (x < b) g.poly(range(12, (i) => P(x + 1.15 * Math.cos((i / 12) * TAU), y + 1.15 * Math.sin((i / 12) * TAU))), { fill: K.ground });
  const n0 = Math.ceil(X0 / s.gap), n1 = Math.floor(X1 / s.gap);
  w.decal([0, 0, 0.1], [1, 0, 0], [0, -1, 0], (q) => { for (let k = n0; k <= n1; k++) { const x = k * s.gap, e = smooth(clamp(s.tape * 2.4 - 1 - 0.4 * clamp((x - X0) / (X1 - X0)))); if (e <= 0) continue; g.type(String(number(wave(s, x))), [x, 37.5 - 2 * (1 - e)], 8.6, { font: `"Libre Franklin", sans-serif`, weight: 700, anchor: "middle", base: "middle", fill: K.edge, alpha: e }); g.line([[x, 5.6], [x, 18]], { stroke: K.voice, width: 1, alpha: 0.45 * e, dash: [2, 3] }); } }); w.done();
}
