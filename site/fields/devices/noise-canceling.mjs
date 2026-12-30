import { TAU, clamp, hash, lerp, range, smooth, through } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { voices } from "../music/_sound.mjs";
import { HEAD, head, round, speakerCut } from "./parts.mjs";

// Two scenes in one place. A passenger, whose ear is at [0, 0], and the same ear cut open, drawn S times smaller around the same point: its earphone lies on the one you see from outside.
// In the cut the sound runs along x, from the open air on the left to the eardrum at DRUM. On a phone it runs downward.
// Waves are drawn far too short for their pitch, and the words say so. What counts is true: how far the copy lags behind, as a part of one wave, is pitch times delay.
const S = 0.13, DRUM = 520, FROM = 158, MEET = [385, 478], HIGH = 31, K1 = 1.75, LIPS = [-K1 * HEAD.ear[0], -K1 * HEAD.ear[1]];
const length = (f) => 190 * Math.sqrt(100 / f), pitch = (lam) => 100 * (190 / lam) ** 2, lag = (s) => (s.f * s.late) / 1000; // late is in thousandths of a second, lag in waves
const left = (s, f = s.f) => Math.sqrt(Math.max(0, 1 + s.on ** 2 - 2 * s.on * Math.cos((TAU * f * s.late) / 1000))); // what the eardrum still feels: 1 is the bare noise, 2 is twice as much
const clock = { t: null, q: 0 }; function count(t, rate) { const d = clock.t == null ? -1 : t - clock.t; clock.q = d < 0 || d > 0.25 ? t * rate : clock.q + d * rate; clock.t = t; return clock.q; } // waves gone by, added up so that nothing jumps when the pitch changes
/** The two waves in the ear at x: the noise, the copy, and both added. They ease into their sum on the way to the eardrum. */
function waves(s, q, x) { const lam = length(s.f), p = TAU * ((x - FROM) / lam - q), n = Math.sin(p), c = -s.on * Math.sin(p + TAU * lag(s)), m = smooth(clamp((x - MEET[0]) / (MEET[1] - MEET[0]))); return { n: lerp(n, n + c, m), c: lerp(c, n + c, m), sum: n + c }; }
const spin = ([x, y], tall) => (tall ? [-y, x] : [x, y]), out = (p, tall) => spin(p, tall).map((v) => v * S), into = ([x, y], tall) => (tall ? [y / S, -x / S] : [x / S, y / S]), cut = (x, y, w, h) => [x * S, y * S, w * S, h * S], down = (x, y, w, h) => [-(y + h) * S, x * S, h * S, w * S];
// The grip on the copy sits on one of its hollows. A higher pitch crowds the waves, so it takes a later one, and never slides back into the earphone.
const crest = (f) => 1.25 + Math.ceil(clamp((1.5 * f) / 1000 - 0.7, 0, 3)), still = { x: (s) => FROM + length(s.f) * (crest(s.f) - lag(s)), hum: (s) => FROM + length(s.f) * 1.25 };

export default {
  ask: "How can adding sound make it quieter?",
  live: true, still: 0.7,
  opening: { open: 0, f: 100, late: 0.05, on: 0, go: 1, wire: 0, tag: 0, pan: 0 },
  frame: [-330, -250, 700, 440], tall: [-210, -330, 420, 560],
  title: { set: {}, frame: [-232, -390, 790, 486], tall: [-190, -300, 380, 560], at: "tr", room: [0, 0, 1, 1], tallRoom: [0, 0.1, 1, 1] },
  beats: [
    { say: "The roar of the engines comes through the wall as a wave in the air. It pushes at your ear and then pulls, about 100 times a second.", at: "r", set: { pan: 1 }, frame: [-176, -132, 372, 262], tall: [-150, -190, 260, 350] },
    { say: "Cut the ear open. Some of the roar slips past the earphone and shakes the eardrum. (Waves drawn far too short: this one is 3.4 meters long.)", at: "bl", set: { open: 1, pan: 1 }, frame: cut(-300, -190, 960, 380), tall: down(-150, -190, 700, 380) },
    { say: "A tiny microphone on the outside hears the roar coming. A chip turns the wave upside down and fits its strength and timing to what slips past the tip. The earphone plays that copy.", at: "br", set: { open: 1, wire: 1, on: 1 }, frame: cut(-190, -124, 400, 226), tall: down(-160, -124, 380, 248) },
    { say: "When the noise pushes,\nthe copy pulls.", size: "l", at: "bl", set: { open: 1, wire: 1, on: 1 }, frame: cut(60, -160, 590, 320), tall: down(70, -170, 530, 340) },
    { say: "Now a baby cries. This shrill part of the cry swings 3,000 times a second. The copy, 50 millionths of a second late in this example, hardly fits any more, and takes away less than a tenth.", at: "br", set: { open: 1, wire: 1, on: 1, f: 3000, tag: 1 }, frame: cut(60, -160, 590, 320), tall: down(90, -160, 620, 320) },
    { say: "Back to the low hum of the engines. For so slow a wave the copy is hardly late at all, so push and pull undo each other. The plane is as loud as ever, but the hum pushes on the eardrum only 3 percent as hard.", at: "bl", set: { open: 1, wire: 1, on: 1, tag: 1 }, frame: cut(338, -100, 330, 200), tall: down(340, -130, 350, 260) },
  ],
  play: { say: "Slide the white copy until the eardrum stands still. Then leave it a little late and raise the pitch of the purple noise. Find where the copy makes it louder.", at: "bl", set: { open: 1, wire: 1, on: 1, go: 0, f: 260, late: 1, tag: 1 }, frame: cut(80, -140, 560, 290), tall: down(90, -160, 600, 320) },
  handles: [
    { key: "late", min: -1, max: 1.5, label: "The copy, in thousandths of a second late", from: 7, at: (s, env) => { const x = still.x(s); return out([x, -HIGH * waves(s, 0, x).c], env.tall); }, drag: (p, s, env) => { const x = into(p, env.tall)[0]; const v = ((crest(s.f) - (x - FROM) / length(s.f)) * 1000) / s.f; return Math.abs(v) < 0.09 ? 0 : v; }, value: (s) => `${Math.abs(s.late).toFixed(2)} thousandths of a second ${s.late < 0 ? "early" : "late"}. ${Math.round(100 * left(s))} percent of the push is left at the eardrum` },
    { key: "f", min: 100, max: 2100, label: "Pitch of the noise, in swings a second", from: 7, at: (s, env) => { const x = still.hum(s); return out([x, -HIGH * waves(s, 0, x).n], env.tall); }, drag: (p, s, env) => pitch(clamp((into(p, env.tall)[0] - FROM) / 1.25, 41.4, 190)), value: (s) => `${Math.round(s.f)} swings a second. ${Math.round(100 * left(s))} percent of the push is left at the eardrum` },
  ],
  audioLabel: "Hear it at the eardrum",
  audio(ac, out2) { // The slow hum of the engines gets overtones, or a small loudspeaker couldn't play it. The copy meets each of them at its own pitch. Everything higher is the one pure tone of the drawing.
    const v = voices(ac, out2, 1, "pure"), B = [1, 0.5, 0.35, 0.25, 0.18], sum = (l) => l.reduce((a, b) => a + b, 0);
    return { update(s) { const rough = clamp((240 - s.f) / 120), tones = B.map((b, i) => (i ? b * rough : b)), rest = tones.map((b, i) => b * (s.open > 0.5 ? left(s, s.f * (i + 1)) : 1)); v.shape(0, rest); v.set(0, s.f, clamp((0.5 * sum(rest)) / sum(tones))); }, stop: v.stop };
  },
  draw(g, s, env) {
    const { look: K, t, tall, view: [x0, y0, x1, y1] } = env, q = count(t, s.go * lerp(0.55, 1.5, clamp((s.f - 100) / 2900))) % 1 * smooth(s.go), far = Math.hypot(x1 - x0, y1 - y0) + 60, ring = lerp(100 * S, far, smooth(s.open) ** 3), hole = range(64, (i) => [ring * Math.cos((i / 64) * TAU), ring * Math.sin((i / 64) * TAU)]);
    g.flood(K.ground);
    if (s.open < 0.995) this.cabin(g, K, s, q, [x0, y0, x1, y1]);
    if (s.open > 0.002) { g.with({ clip: hole }, () => { g.poly(hole, { fill: K.ground }); g.glow([0, 0], 70, mix(K.ground, K.field, 0.3), 0.4); g.with({ rot: tall ? Math.PI / 2 : 0 }, () => g.with({ scale: S }, () => this.inside(g, K, s, q, t, tall))); }); if (s.open < 0.98) g.poly(hole, { stroke: K.shell, width: 2.4, alpha: 0.9 }); }
  },
  /** A thick line of sound with a light upper edge. */
  ribbon(g, K, pts, color, thick, k = 1) { g.line(pts, { stroke: color, thick: thick * 2.5, alpha: 0.13 * k, join: "round" }).line(pts, { stroke: K.edge, thick: thick * 1.18, alpha: 0.55 * k, join: "round", cap: "round" }).line(pts, { stroke: color, thick, alpha: k, join: "round", cap: "round" }).line(pts.map(([x, y]) => [x - thick * 0.05, y - thick * 0.22]), { stroke: K.ink, thick: thick * 0.16, alpha: 0.6 * k, join: "round", cap: "round" }); },

  cabin(g, K, s, q, [x0, , x1]) {
    const wall = mix(K.ground, K.silicon, 0.1), panel = mix(K.ground, K.silicon, 0.26); g.flood(wall);
    // windows: night outside, a wing with its light
    for (const x0 of [-566, -268, 418, 716]) { const x = x0 + 130 * smooth(s.pan), o = round(x - 74, -150, x + 74, 66, 60, 10), i = round(x - 55, -130, x + 55, 46, 46, 10); g.poly(o, { fill: panel, stroke: mix(K.edge, K.ground, 0.4), width: 1.2 }).poly(i, { fill: g.linear([0, -130], [0, 46], [[0, shade(K.graphite, -0.45)], [1, mix(K.graphite, K.field, 0.3)]]), stroke: K.edge, width: 1.4 }); g.with({ clip: i }, () => { for (let n = 0; n < 9; n++) g.dot([x - 50 + 100 * hash(n, x0 + 9), -126 + 110 * hash(n, x0 + 3)], 1.3, K.ink, { alpha: 0.7 }); if (x0 === 418) { g.circle([x + 18, -86], 17, { fill: K.shell }).poly([[x - 84, 34], [x + 86, 4], [x + 86, 18], [x - 84, 60]], { fill: shade(K.silicon, -0.35), stroke: K.edge, width: 1 }); g.glow([x + 42, 8], 16, K.coral, 0.9); g.circle([x + 42, 8], 2.4, { fill: K.coral }); } g.poly([[x - 55, 30], [x + 30, -130], [x + 50, -130], [x - 55, 70]], { fill: K.glass, alpha: 0.06 }); }); }
    g.line([[-900, 104], [900, 104]], { stroke: mix(K.edge, K.ground, 0.3), width: 1.3 }).line([[-900, 106.5], [900, 106.5]], { stroke: panel, width: 1.2 }); g.rect(-900, 107, 1800, 500, { fill: shade(wall, -0.14) });
    // the seat, then the passenger
    const seat = mix(K.board, K.graphite, 0.42), rest = round(-262, -196, -112, 40, 34, 8); g.poly(through([[-250, -40], [-262, 120], [-246, 420], [-60, 420], [-78, 200], [-116, 60], [-116, -40]], 8, true), { fill: g.linear([-260, 0], [-70, 0], [[0, shade(seat, 0.08)], [1, shade(seat, -0.32)]]), stroke: K.edge, width: 1.4 });
    g.poly(rest, { fill: g.linear([-262, -196], [-112, 40], [[0, shade(seat, 0.2)], [1, shade(seat, -0.24)]]), stroke: K.edge, width: 1.5 }).poly(round(-250, -200, -110, -86, 20, 6), { fill: g.linear([-250, -200], [-110, -86], [[0, mix(K.shell, K.ink, 0.35)], [1, shade(K.shell, -0.26)]]), stroke: K.edge, width: 1.2 }).line(range(12, (i) => [[-236 + 11 * i, -92], [-236 + 11 * i, -86]]), { stroke: shade(K.shell, -0.4), width: 1 });
    head(g, K, { at: LIPS, k: K1, fade: false, withEar: true, hair: mix(K.graphite, K.coral, 0.1) });
    const coat = shade(K.coral, -0.32); g.poly(through([[-150, 206], [-104, 176], [-40, 158], [6, 172], [66, 196], [112, 236], [146, 330], [150, 460], [-190, 460], [-186, 300]], 10, true), { fill: g.linear([-150, 160], [130, 400], [[0, shade(coat, 0.12)], [1, shade(coat, -0.36)]]), stroke: K.edge, width: 1.5 }).line(through([[-104, 178], [-52, 196], [2, 194], [64, 200]], 10), { stroke: shade(coat, -0.45), width: 1.6 });
    // the roar, and the earphone it runs into
    const lam = 150, n = 220, a = Math.min(x0, -420) - 20, pts = range(n, (i) => { const x = lerp(a, -17, i / (n - 1)); return [x, -44 * Math.sin(TAU * (x / lam - q)) * smooth(clamp((-10 - x) / 66))]; }); this.ribbon(g, K, pts, K.field, 11);
    g.circle([1.5, 2.5], 14.5, { fill: K.shadow, alpha: 0.4 }).poly(round(-4.4, 4, 5, 46, 4.6, 5), { fill: g.linear([-5, 0], [6, 0], [[0, mix(K.shell, K.ink, 0.5)], [1, shade(K.shell, -0.3)]]), stroke: K.edge, width: 1.2 }).circle([0, 0], 100 * S, { fill: g.radial([-4, -5], 20, [[0, mix(K.shell, K.ink, 0.6)], [0.6, K.shell], [1, shade(K.shell, -0.3)]]), stroke: K.edge, width: 1.3 }).circle([-3, -2], 1.3, { fill: K.edge });
  },

  /** The ear cut open: earphone, canal, eardrum and the three small bones behind it. */
  inside(g, K, s, q, t, tall) {
    const flesh = mix(K.skin, K.ground, 0.3), bone = mix(K.shell, K.skin, 0.4), sum = waves(s, q, DRUM - 4).sum, size = left(s), d = 15 * lerp(size * Math.sin(t * 13), sum, smooth(s.go)), P = { fill: K.graphite, stroke: K.edge, width: 1.2 };
    const slab = through([[84, -168], [300, -176], [560, -170], [690, -150], [712, 0], [690, 150], [560, 170], [300, 176], [92, 168], [66, 128], [100, 92], [122, 62], [122, -62], [96, -96], [62, -130]], 10, true), walls = [through([[112, -66], [170, -56], [260, -53], [380, -56], [DRUM - 26, -58]], 10), through([[DRUM + 14, 58], [380, 56], [260, 57], [170, 58], [112, 68]], 10)], room = through([[DRUM - 27, -58], [DRUM - 12, -76], [DRUM + 36, -88], [DRUM + 96, -66], [DRUM + 126, -16], [DRUM + 124, 30], [DRUM + 90, 62], [DRUM + 44, 76], [DRUM + 14, 58]], 10);
    g.poly(slab.map(([x, y]) => [x + 10, y + 14]), { fill: K.shadow, alpha: 0.4 }).poly(slab, { fill: g.linear([0, -170], [0, 170], [[0, mix(flesh, K.ink, 0.14)], [1, shade(flesh, -0.2)]]), stroke: K.edge, width: 1.6 });
    g.with({ clip: slab }, () => { const b = through([[330, -110], [420, -128], [560, -134], [672, -120], [686, 0], [668, 122], [540, 132], [420, 126], [330, 108], [306, 70], [306, -72]], 10, true); g.poly(b, { fill: bone, stroke: shade(bone, -0.45), width: 1.2 }); for (let i = 0; i < 70; i++) { const p = [326 + 340 * hash(i, 5), (hash(i, 7) > 0.5 ? 1 : -1) * (78 + 44 * hash(i, 6))]; if ((Math.abs(p[0] - 430) < 74 && p[1] < -78) || p[0] > 636) continue; g.ellipse(p, 3 + 4 * hash(i, 8), 2 + 2.4 * hash(i, 9), { fill: shade(bone, -0.22) }, hash(i, 4) * 3); } });
    const skin = shade(K.skin, 0.12); g.poly(room, { fill: shade(K.graphite, -0.32) }).line(room, { stroke: skin, thick: 5, join: "round" }).poly([...walls[0], ...walls[1]], { fill: shade(K.graphite, -0.2) }); for (const L of walls) g.line(L, { stroke: skin, thick: 7 }).line(L, { stroke: K.edge, width: 1 });
    // the bones, carried along by the eardrum
    // hammer, anvil and stirrup, in their real shapes: the first two rock together, and the stirrup is pushed along
    const M = [DRUM + 4, 4], hard = mix(K.shell, K.ink, 0.35), axis = [30, -54], lean = -d / 58, rock = ([x, y]) => { const u = x - axis[0], v = y - axis[1]; return [M[0] + axis[0] + u * Math.cos(lean) - v * Math.sin(lean), M[1] + axis[1] + u * Math.sin(lean) + v * Math.cos(lean)]; };
    const solid = (list, k = 0) => { const P = through(list.map(rock), 8, true); g.poly(P, { fill: g.linear(rock([10, -70]), rock([60, 10]), [[0, mix(hard, K.ink, 0.4)], [0.5, shade(hard, -0.04 - k)], [1, shade(hard, -0.26 - k)]]), stroke: K.edge, width: 1.5 }); };
    const head = rock([66, 5]), foot = [DRUM + 97 + d * 0.92, 9]; for (const m of [1, -1]) { const bow = through([head, [lerp(head[0], foot[0], 0.36), lerp(head[1], foot[1], 0.4) + 10.5 * m], [foot[0] - 1, foot[1] + 13 * m]], 10); g.line(bow, { stroke: K.edge, thick: 6, cap: "round" }).line(bow, { stroke: m > 0 ? shade(hard, -0.16) : hard, thick: 3.6, cap: "round" }); }
    g.ellipse(foot, 3.6, 17, { fill: g.linear([foot[0], foot[1] - 17], [foot[0], foot[1] + 17], [[0, mix(hard, K.ink, 0.3)], [1, shade(hard, -0.26)]]), stroke: K.edge, width: 1.4 }).circle(head, 4.4, { fill: hard, stroke: K.edge, width: 1.3 });
    solid([[37, -64], [49, -67], [62, -60], [64, -48], [58, -36], [60, -16], [66, 0], [63, 6], [56, 3], [51, -14], [47, -30], [38, -38], [33, -50]], 0.07); solid([[-3, 3], [2, 4], [8, -10], [16, -26], [22, -38], [34, -43], [39, -54], [34, -67], [22, -70], [12, -62], [11, -50], [13, -42], [5, -24], [-2, -8]]);
    // the eardrum, with the breadth of its swing behind it
    const drum = (e) => through([[DRUM - 26, -58], [DRUM - 6 + e * 0.75, -26], [DRUM + 4 + e, 4], [DRUM + 11 + e * 0.7, 34], [DRUM + 14, 58]], 12), reach = 15 * size; g.poly([...drum(reach), ...drum(-reach).reverse()], { fill: K.ink, alpha: 0.13 }); if (size < 0.2) g.beam(drum(d), K.charge, { thick: 2, glow: 1.4, alpha: 0.5 * s.on }); g.line(drum(d), { stroke: K.edge, thick: 8.4, cap: "round" }).line(drum(d), { stroke: mix(K.skin, K.ink, 0.62), thick: 5.6, cap: "round" });
    this.phone(g, K, s, q);
    // both waves in the ear. The noise leaks past the tip; the copy starts at the paper cone.
    const xs = range(230, (i) => lerp(FROM - 4, DRUM - 12 + Math.min(0, d), i / 229)), fade = (x) => smooth(clamp((x - FROM + 8) / 34)), tube = [[60, 48], [60, -48], ...walls[0], ...drum(d).slice(2, -2), ...walls[1]]; g.with({ clip: tube }, () => { this.ribbon(g, K, xs.map((x) => [x, -HIGH * waves(s, q, x).n * fade(x)]), K.field, 8.5);
    if (s.on > 0.01) this.ribbon(g, K, range(230, (i) => lerp(FROM - 62, DRUM - 12 + Math.min(0, d), i / 229)).map((x) => [x, -HIGH * waves(s, q, x).c * smooth(clamp((x - FROM + 62) / 60))]), mix(K.glass, K.ink, 0.3), 6.5, clamp(s.on * 1.5)); });
    if (s.tag > 0) g.with({ alpha: s.tag, at: tall ? [667, 0] : [430, -96], rot: tall ? -Math.PI / 2 : 0 }, () => g.label(`${Math.round(100 * size)} percent is left`, [0, 0], { size: 19, bold: true, color: K.edge }));
    // the noise outside
    const lam = length(s.f) * 1.35, pts = range(260, (i) => { const x = lerp(-900, -106, i / 259); return [x, -64 * Math.sin(TAU * ((x + 106) / lam - q)) * smooth(clamp((-100 - x) / 60))]; }); this.ribbon(g, K, pts, K.field, 12);
  },
  /** The earphone: a microphone looking out, a chip, a small loudspeaker looking in, and a soft tip that seals the ear. */
  phone(g, K, s, q) {
    const body = [...range(97, (i) => { const a = 0.62 + (i / 96) * (TAU - 1.24); return [100 * Math.cos(a), 100 * Math.sin(a)]; }), [104, -38], [150, -30], [150, 30], [104, 38]], inner = [...range(97, (i) => { const a = 0.6 + (i / 96) * (TAU - 1.2); return [86 * Math.cos(a), 86 * Math.sin(a)]; }), [92, -27], [152, -20], [152, 20], [92, 27]];
    for (const m of [-1, 1]) g.poly(through([[152, m * 32], [160, m * 44], [148, m * 58], [118, m * 65], [100, m * 58], [118, m * 52], [130, m * 42], [132, m * 32]], 8, true), { fill: mix(K.graphite, K.silicon, 0.3), stroke: K.edge, width: 1.3 });
    g.poly(body, { fill: shade(K.graphite, 0.02) }).poly([body, inner], { fill: g.linear([0, -100], [0, 100], [[0, mix(K.shell, K.ink, 0.45)], [1, shade(K.shell, -0.26)]]), rule: "evenodd", stroke: K.edge, width: 1.4 }); g.hatch([body, inner], { gap: 7, width: 0.7, alpha: 0.2, stroke: K.edge });
    // the pinhole, the microphone behind it, and the board
    g.rect(-102, -6, 18, 12, { fill: shade(K.graphite, -0.4) }); g.rect(-84, -24, 22, 48, { r: 3, fill: K.silicon, stroke: K.edge, width: 1.2 }).rect(-79, -18, 4, 36, { r: 2, fill: mix(K.skin, K.ink, 0.5), stroke: K.edge, width: 0.9 }).rect(-72, -18, 6, 36, { fill: shade(K.silicon, -0.4) });
    g.rect(-52, 30, 66, 8, { fill: K.board, stroke: K.edge, width: 1.1 }).rect(-46, -24, 44, 48, { r: 3, ...{ fill: K.graphite, stroke: mix(K.silicon, K.graphite, 0.3), width: 1.4 } }); for (let i = 0; i < 4; i++) g.rect(-41 + 10 * i, 24, 4, 7, { fill: K.copper });
    g.rect(-44, -70, 82, 28, { r: 5, fill: mix(K.graphite, K.silicon, 0.22), stroke: K.edge, width: 1.3 }).rect(38, -62, 5, 12, { r: 1.5, fill: K.silicon, stroke: K.edge, width: 1 }).line([[-38, -66], [32, -66]], { stroke: K.ink, thick: 1.4, alpha: 0.3, cap: "round" }).line([[24, -60], [24, -50]], { stroke: K.coral, thick: 2.4 }).line([[19, -55], [29, -55]], { stroke: K.coral, thick: 2.4 }).line([[-34, -55], [-26, -55]], { stroke: K.charge, thick: 2.4 });
    speakerCut(g, K, { at: [48, 0], r: 38, push: s.on * waves(s, q, FROM - 62).c });
    if (s.wire > 0) { // the wave on its way through the chip, which turns it over
      const f = 0.16, small = (x, m) => [x, -15 * m * Math.sin(TAU * (x / 24 - q))]; g.with({ alpha: s.wire }, () => { this.ribbon(g, K, range(40, (i) => small(lerp(-62, -26, i / 39), clamp((i / 39) * 6) * clamp((39 - i) / 5))), K.field, 3); this.ribbon(g, K, range(40, (i) => small(lerp(-22, 12, i / 39), -clamp((i / 39) * 6) * clamp((39 - i) / 5))), mix(K.glass, K.ink, 0.3), 3); g.line([[-24, -20], [-24, 20]], { stroke: K.silicon, thick: 1.6, dash: [3, 4] }); });
    }
  },
  notes: {
    answer: "Sound is air that pushes and pulls. A small microphone on the earphone hears the noise, and the earphone plays it again upside down, pulling whenever the noise pushes. The two land on your eardrum together and undo each other, so it hardly moves. This is how noise-canceling headphones work, and they do best with low, steady sounds.",
    meet: [["Airplanes and trains", "Their noise is low and steady, which is the easiest kind to match. That is where the difference is easiest to hear."], ["Voices in the next row", "They get through better than the engines do. The high parts of speech change faster than the copy can follow."], ["The soft tip", "High sounds are softened by the seal in your ear. The electronics take care of the low ones, which slip past the seal more easily."], ["Pilots", "Headsets that cancel engine noise were made for pilots before they were sold to passengers."]],
    number: ["3%", "How hard a hum of 100 swings a second still pushes on the eardrum when the copy comes 50 millionths of a second late, as in this example. At 1,000 swings a second it is 31 percent."],
    wrong: ["The earphones block the sound out.", "The soft tip blocks some of it. The rest is met by a second sound, played on purpose."],
    about: { name: "Active noise control", wiki: "https://en.wikipedia.org/wiki/Active_noise_control" }, see: ["optics/interference", "devices/loudspeaker", "music/beats"],
  },
};
