import { TAU, clamp, lerp, rad, range, smooth } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import look from "./look.mjs";
import { electron, plus } from "./parts.mjs";

// One dot of a screen is 100 units wide. x runs from the lamp to your eye, y to the right on the screen, z up. The letter is a small b.
// The light through the liquid crystal is worked out slice by slice, for a layer 4.8 micrometers thick and green light.
const SLICES = 44, LAYER = 80, GLASS = 95, COMB = 165, LAMP = -285, WAVE = 46, HIGH = 27;
const upright = (u, v) => rad(89) * (1 - (1 - Math.sin(Math.PI * u)) ** (0.02 + 5 * v ** 2.5)); // how far a molecule at depth u (0 to 1) has stood up. The ones at the walls hold on and hardly move.
const spinBy = ([a, b], p) => [a * Math.cos(p) - b * Math.sin(p), a * Math.sin(p) + b * Math.cos(p)];
/** The light at every depth of the layer: two swings, up-and-down and side to side, each with its size and its timing. */
function through(v) {
  let up = [1, 0], side = [0, 0]; const out = [[up, side]], G = (TAU * 0.1 * 4.76) / 0.55;
  for (let i = 0; i < SLICES; i++) { const u = (i + 0.5) / SLICES, a = v > 0 ? upright(u, v) : 0, slow = 1 / Math.sqrt((Math.cos(a) / 1.6) ** 2 + (Math.sin(a) / 1.5) ** 2), d = (G * (slow - 1.5)) / 0.1 / SLICES, f = rad(90 * u), c = Math.cos(f), s = Math.sin(f), A = spinBy([c * up[0] + s * side[0], c * up[1] + s * side[1]], -d / 2), B = spinBy([-s * up[0] + c * side[0], -s * up[1] + c * side[1]], d / 2); up = [c * A[0] - s * B[0], c * A[1] - s * B[1]]; side = [s * A[0] + c * B[0], s * A[1] + c * B[1]]; out.push([up, side]); }
  return out;
}
const pass = (s) => rad(90 - s.turn), after = (s, [up, side] = through(s.v).at(-1)) => { const c = Math.cos(pass(s)), n = Math.sin(pass(s)); return [c * up[0] + n * side[0], c * up[1] + n * side[1]]; };
const bright = (s) => { const e = after(s); return e[0] ** 2 + e[1] ** 2; };
// ---- the letter: how much of each dot its shape covers, 0 to 1, counted on a fine grid
const INK = (() => { const m = new Map(), on = (x, z) => (x > -1.7 && x < 1.25 && z > -5.6 && z < 9.6) || (z < 4.7 && ((x - 3.1) / 5.1) ** 2 + ((z + 0.55) / 5.2) ** 2 < 1 && ((x - 2.75) / 2.35) ** 2 + ((z + 0.55) / 4.1) ** 2 > 1 && x > 0); for (let x = -3; x < 10; x++) for (let z = -7; z < 11; z++) { let n = 0; for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) if (on(x - 0.417 + i / 6, z - 0.417 + j / 6)) n++; if (n) m.set(x + "," + z, n / 36); } return m; })();
const SIDE = { side: 1, apart: 1, out: 1 }, view = (s, tall, g = { px: 1, look }) => space(g, { yaw: -90 + s.side * (tall ? 18 : 50), pitch: s.side * (tall ? 44 : 18), at: [0, 0] }), edge = (s) => [GLASS, -50, -46 + 92 * s.v];

export default {
  ask: "How does a screen make black with its lamp on?",
  live: true, still: 0.4,
  opening: { side: 0, apart: 0, out: 0, v: 0, turn: 0, light: 0, stop: 1, room: 0 },
  frame: [-420, -1000, 1500, 1640], tall: [-260, -1060, 1180, 1700],
  title: { set: {}, frame: [-300, -960, 1300, 1560], tall: [-260, -1080, 1180, 1660], at: "l", room: [0.3, 0, 1.02, 1], flood: "edge", tallRoom: [0, 0, 1, 1] },
  beats: [
    { say: "Up close, a letter on a screen is made of dots. One lamp burns behind them all, the black ones too.", at: "l", flood: "edge", set: {}, frame: [-340, -330, 720, 640], tall: [-260, -420, 560, 840] },
    { say: "Pull one dot apart. Behind it stands the lamp. In front come two dark filters, with a layer of long molecules between them.", at: "bl", set: { ...SIDE, room: 1 }, frame: [-256, -124, 424, 226], tall: [-142, -238, 284, 440] },
    { say: "Light from the lamp swings in every direction. The first filter lets only the swings that go up and down pass.", at: "tr", room: [0, 0, 1, 1], tallRoom: [0, 0.2, 1, 1], set: { ...SIDE, room: 1, light: 1, stop: 0 }, frame: [-262, -158, 262, 176], tall: [-144, -244, 184, 256] },
    { say: "The second filter lets only sideways swings pass. The molecules stand like a spiral staircase, and the light turns with them until it fits.", at: "bl", room: [0, 0, 1, 1], set: { ...SIDE, room: 1, light: 1 }, frame: [-132, -112, 366, 226], tall: [-96, -122, 236, 356] },
    { say: "Now charge comes onto the glass on both sides. It pulls the molecules around until they point along the light.", at: "tr", room: [0, 0, 1, 1], tallRoom: [0, 0.2, 1, 1], set: { ...SIDE, room: 1, light: 1, v: 1 }, frame: [-122, -122, 262, 184], tall: [-96, -118, 200, 284] },
    { say: "Nothing turns the light now,\nand the second filter stops it.", size: "l", at: "bl", set: { ...SIDE, room: 1, light: 1, v: 1 }, room: [0, 0, 1, 0.94], frame: [-256, -130, 480, 262], tall: [-142, -238, 284, 446] },
    { say: "That dot is black, with the lamp still burning behind it. Half the charge makes a gray.", at: "l", flood: "edge", set: { v: 1 }, frame: [-340, -330, 720, 640], tall: [-260, -420, 560, 840] },
  ],
  play: { say: "Add charge, and find the grays on the way to black. Then turn the second filter by a quarter, and black and white trade places.", at: "bl", set: { ...SIDE, room: 1, light: 1, v: 0.3, turn: 0 }, room: [0, 0, 1, 0.94], frame: [-206, -120, 446, 250], tall: [-112, -160, 256, 392] },
  handles: [
    { key: "v", min: 0, max: 1, label: "Charge on the glass", from: 8, at: (s, env) => view(s, env.tall).p(edge(s)), value: (s) => `${Math.round(100 * s.v)} percent of the charge. The dot is ${Math.round(100 * bright(s))} percent as bright as white` },
    { key: "turn", min: 0, max: 90, label: "Turn of the second filter, in degrees", from: 8, at: (s, env) => { const a = rad(45 + s.turn); return view(s, env.tall).p([COMB, 71 * Math.cos(a), 71 * Math.sin(a)]); }, value: (s) => `Turned by ${Math.round(s.turn)} degrees. The dot is ${Math.round(100 * bright(s))} percent as bright as white` },
  ],
  draw(g, s, env) {
    const { look: K, t, view: [x0, y0, x1, y1] } = env, w = view(s, env.tall, g), white = mix(K.ink, K.glass, 0.35), T = bright(s), a = lerp(0.1, 1, s.apart), Q = (x, y, z) => w.p([x * a, y, z]), O = w.p([0, 0, 0]);
    g.flood(mix(K.edge, K.ground, s.room)); if (s.room > 0) g.glow([O[0] - 60, O[1]], 330, mix(K.ground, K.field, 0.25), 0.55 * s.room);
    if (s.out < 0.995) this.wall(g, w, K, s, white, [x0, y0, x1, y1]);
    // the parts of one dot, from the lamp forward. Each is a square, 50 to each side.
    const k = smooth(clamp(s.apart * 4)), sq = (x, turn = 0, h = lerp(43, 50, k)) => [[-h, -h], [h, -h], [h, h], [-h, h]].map(([y, z]) => Q(x, y * Math.cos(turn) - z * Math.sin(turn), y * Math.sin(turn) + z * Math.cos(turn))), slab = (x, thick, fill, o = {}) => { const f = sq(x, o.turn, o.h), b = sq(x - thick, o.turn, o.h); for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; g.poly([f[i], f[j], b[j], b[i]], { fill: o.rim ?? shade(K.glass, -0.45), alpha: o.rimAlpha ?? 0.5, stroke: K.edge, width: 0.8 }); } g.poly(f, { fill, alpha: o.alpha ?? 1, stroke: o.line ?? K.glass, width: 1.3 }); };
    const states = through(s.v), run = (x) => (TAU * x) / WAVE - TAU * 0.55 * t, at = (x) => { const u = clamp((x + LAYER) / (2 * LAYER)) * SLICES, i = Math.min(SLICES - 1, Math.floor(u)), f = u - i, p = run(x), get = (n, m) => { const [re, im] = states[n][m]; return re * Math.cos(p) + im * Math.sin(p); }; return [lerp(get(i, 0), get(i + 1, 0), f), lerp(get(i, 1), get(i + 1, 1), f)]; };
    const wave = (from, to, f, q = 1) => { if (s.light * k * q <= 0.01) return; const n = Math.max(2, Math.round((to - from) / 2)), pts = range(n + 1, (i) => { const x = lerp(from, to, i / n), [up, side] = f(x); return Q(x, side * HIGH, up * HIGH); }), mids = range(n + 1, (i) => Q(lerp(from, to, i / n), 0, 0)); g.line(range(n + 1, (i) => [mids[i], pts[i]]).filter((_, i) => i % 2 === 0), { stroke: white, width: 1, alpha: 0.42 * s.light * k * q }); g.beam(pts, white, { thick: 1.9, glow: 1.5, alpha: s.light * k * q }); };
    // the lamp
    const L = Q(LAMP, 0, 0); if (s.apart > 0) { g.glow(L, 118, white, 0.75 * k); slab(LAMP, 12, g.radial(L, 78, [[0, white], [0.6, mix(white, K.shell, 0.45)], [1, mix(K.shell, K.silicon, 0.5)]]), { rim: K.silicon, rimAlpha: 1, line: K.ink }); }
    // light swinging every way at once, drawn as four of its directions
    for (const d of [118, 60, 0]) wave(LAMP + 2, -COMB - 5, (x) => { const v = Math.cos(run(x) + d * 0.05); return [v * Math.cos(rad(d)), v * Math.sin(rad(d))]; }, 0.85);
    if (s.apart > 0) this.comb(g, K, Q, sq, slab, -COMB, 0, 0.1);
    const beads = (x, draw) => { if (s.v > 0) for (let i = 0; i < 7; i++) for (const y of [-50, -17, 17, 50]) { const z = -46 + 15.3 * i, q = clamp((s.v * 92 - 15.3 * i) / 8 + (i ? 0 : s.v * 8)) * k; if (q > 0.02) draw(g, K, Q(x, y, z), 3.1, { k: q }); } };
    if (s.apart > 0) { slab(-GLASS, 5, K.glass, { alpha: 0.14 }); beads(-GLASS, electron); }
    // the molecules, in steps of three, with the light running through the middle of them
    const N = 15; for (let i = 0; i < N; i++) {
      const u = (i + 0.5) / N, x = -LAYER + 2 * LAYER * u, f = rad(90 * u), b = s.v > 0 ? upright(u, s.v) : 0, dir = [Math.sin(b), Math.cos(b) * Math.sin(f), Math.cos(b) * Math.cos(f)], half = 12.4;
      if (k > 0) for (const m of [-1, 0, 1]) { const c = [x, 28 * m * Math.sin(f), 28 * m * Math.cos(f)], p = Q(c[0] - dir[0] * half, c[1] - dir[1] * half, c[2] - dir[2] * half), q = Q(c[0] + dir[0] * half, c[1] + dir[1] * half, c[2] + dir[2] * half), tone = mix(shade(K.silicon, -0.28), K.silicon, 0.4 + 0.6 * u); g.line([p, q], { stroke: K.edge, thick: 8.2, cap: "round", alpha: k }).line([p, q], { stroke: tone, thick: 6.4, cap: "round", alpha: k }).line([[p[0] - 1, p[1] - 1.5], [q[0] - 1, q[1] - 1.5]], { stroke: mix(tone, K.ink, 0.6), thick: 1.3, cap: "round", alpha: 0.85 * k }); }
    }
    if (s.apart > 0) { slab(GLASS, 5, K.glass, { alpha: 0.14 }); beads(GLASS, plus); }
    wave(-COMB + 1, COMB - 5, at);
    // the second filter, which is also the face of the dot that you see
    if (s.out > 0.001 || s.apart > 0) { this.comb(g, K, Q, sq, slab, COMB, rad(90 + s.turn), T * s.stop, white, k, T); if (s.stop > 0) { const c = Q(COMB, 0, 0); g.glow(c, 92, white, 0.8 * T * k * s.light); } }
    const [re, im] = after(s, states.at(-1)), A = pass(s); if (s.stop > 0) wave(COMB + 1, COMB + 118, (x) => { const p = run(x), v = re * Math.cos(p) + im * Math.sin(p), end = smooth(clamp((COMB + 118 - x) / 50)); return [v * Math.cos(A) * end, v * Math.sin(A) * end]; }, s.stop * clamp(Math.sqrt(T) * 1.6));
    if (s.apart > 0.6 && s.light > 0 && env.hands) g.label(`${Math.round(100 * T)} percent of white`, (([a, b]) => (env.tall ? [a - 14 * g.px, b + 6 * g.px] : [clamp(a, x0 + 90 * g.px, x1 - 90 * g.px), b]))(Q(COMB, 0, env.tall ? -72 : -81)), { size: 17, bold: true, halo: K.ground, anchor: env.tall ? "end" : "middle" });
  },
  /** A filter, drawn as a dark comb. Its lines run the way that light may swing. lit: how much light comes out of its face. */
  comb(g, K, Q, sq, slab, x, turn, lit, white = K.ink, k = 1, dot = 0) {
    slab(x, 5, mix(mix(K.graphite, K.edge, 0.4), white, lerp(dot, 0.86 * lit, k)), { turn, alpha: lerp(1, lerp(0.72, 0.94, lit), k), rim: K.graphite, rimAlpha: 1, line: mix(K.silicon, K.ink, 0.3) }); const c = Math.cos(turn), n = Math.sin(turn);
    g.line(range(11, (i) => { const y = -42 + 8.4 * i; return [-45, 45].map((z) => Q(x + 0.3, y * c - z * n, y * n + z * c)); }), { stroke: mix(K.silicon, K.edge, 0.75 * lit), width: 1.5, alpha: 0.75 * k });
  },
  /** The screen itself, a wall of dots. When one dot is taken out, the wall swings aside and is left behind. */
  wall(g, w, K, s, white, [x0, y0, x1, y1]) {
    const X = 17 - 3000 * s.out ** 1.5, off = mix(K.edge, K.graphite, 0.75), P = (y, z) => w.p([X, y, z]), c = P(180, 100), lots = new Map(); g.glow(c, 900, white, 0.13);
    for (let x = -26; x <= 26; x++) for (let z = -16; z <= 18; z++) {
      const mid = P(100 * x, 100 * z); if (mid[0] < x0 - 90 || mid[0] > x1 + 90 || mid[1] < y0 - 90 || mid[1] > y1 + 90) continue; if (!x && !z && s.apart > 0) continue;
      const v = (INK.get(x + "," + z) ?? 0) * (!x && !z ? bright(s) : 1), key = Math.round(v * 24); if (!lots.has(key)) lots.set(key, []); lots.get(key).push([[-43, -43], [43, -43], [43, 43], [-43, 43]].map(([a, b]) => P(100 * x + a, 100 * z + b)));
    }
    for (const [key, list] of lots) { const v = key / 24; if (v > 0.3 && g.px < 2.4) g.poly(list, { stroke: white, thick: 26, alpha: 0.09 * v, join: "round" }); g.poly(list, { fill: mix(off, white, v) }); }
  },
  notes: {
    answer: "Every dot has two filters in front of the lamp that would block all light between them. A layer of long molecules in the middle twists the light, so it slips through the second filter. Charge pulls the molecules upright, the twist is gone, and the light stops there. This kind of screen is an LCD.",
    meet: [["Black in a dark room", "A little light always leaks past the second filter, so the black of such a screen glows faintly at night."], ["Screens without a lamp", "In an OLED screen every dot makes its own light. A black dot is off, and nothing glows behind it."], ["Sunglasses", "Many sunglasses are a filter of the same kind. Tilt your head in front of a screen and it may go dark."], ["Newer screens", "Many turn their molecules flat, like the hand of a clock, and don't stand them up. The picture then looks right from the side too."]],
    number: ["90°", "How far the molecules turn the light between the first filter and the second when there is no charge."],
    wrong: ["A black dot on this kind of screen is switched off.", "On most of them the lamp burns as brightly as ever. The light is stopped at the last filter. The best ones also dim the lamps behind large dark patches."],
    about: { name: "Liquid-crystal display", wiki: "https://en.wikipedia.org/wiki/Liquid-crystal_display" }, see: ["optics/polarizer", "color/additive-color", "devices/touchscreen"],
  },
};
