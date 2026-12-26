import { TAU, add, clamp, lerp, mod, part, phase, range, smooth, through } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { NAMES, cast, note } from "./parts.mjs";
import { clock, voices } from "./_sound.mjs";

// A toy fire truck pulled along the paper. The drawing rides with the truck, so the paper slides back under it.
// One loop of string leaves the siren every BEAT seconds and grows at speed C from the spot where it was made. mach: speed of the truck, as a share of the speed of sound.
const WAVE = 70, C = 112, BEAT = WAVE / C, SX = 30, KEEP = 15, SIDE = -138, GAP = 150, RINGED = 6;
const REAL = 20 / 343; // 72 km/h is 20 meters a second
/** top: 0 the toy seen from its side, 1 from straight above, with the road running across the page, or down it on a phone. */
const scene = (g, tall, top = 0) => space(g ?? { look: { ink: "#000", edge: "#000" } }, { yaw: tall ? lerp(-58, -90, top) : lerp(-25, 0, top), pitch: lerp(40, 84, top) });
const TOP = 0.48, beadX = (m) => 168 + m * 300; // under half the speed of sound, so no block runs past a whole octave
/** How far the truck has come. The speed changes under the reader's hand, so the way is added up from frame to frame. */
const odo = { t: null, d: 0 };
const road = (v, t, still) => { if (still) return v * t; odo.d = odo.t == null ? v * t : odo.d + v * clamp(t - odo.t, 0, 0.5); odo.t = t; return odo.d; };
/** Where block j stands, seen from the truck. Every sixth block has the brass ring. */
const place = (j, way) => SX + 20 + (j + 0.5) * GAP - way;
/** What a listener standing at x, y hears now: when that sound left, and how many times faster it swings. */
function heard(x, y, m) {
  const v = m * C, dx = x - SX, a = (dx * v + Math.sqrt(dx * dx * v * v + (C * C - v * v) * (dx * dx + y * y))) / (C * C - v * v);
  return { ago: a, ratio: 1 / (1 - m * clamp((dx + v * a) / (C * a || 1), -1, 1)) };
}
const semis = (x, m) => 12 * Math.log2(heard(x, SIDE, m).ratio);
/** What the reader hears, in semitones from the siren's own A, and how loud: the siren itself, somebody far ahead or behind (ear 1, -1), somebody the truck goes past every seven seconds (pass), or the block in the brass ring. */
function listen(s, way, t) {
  let k = Math.abs(s.ear) * semis(SX + 420 * Math.sign(s.ear || 1), s.mach), loud = 1;
  const mix2 = (x, edge, w) => { k = lerp(k, semis(SX + x, s.mach), w); loud = lerp(loud, clamp(230 / Math.hypot(x, SIDE), 0.4, 1) * edge, w); }, u = mod(t / 7, 1), all = RINGED * GAP, x = mod(place(0, way) - SX + all / 2, all) - all / 2;
  if (s.pass > 0) mix2(560 * (1 - 2 * u), smooth(clamp(u * 9)) * smooth(clamp((1 - u) * 9)), s.pass); if (s.ring > 0) mix2(x, smooth(clamp((all / 2 - Math.abs(x)) / 45)), s.ring);
  return { hz: 440 * 2 ** (k / 12), loud };
}

export default {
  ask: "Why does a siren sound higher as it comes and lower as it goes?",
  live: true, still: 2.2,
  opening: { mach: 0.4, tacks: 0, row: 0, ring: 0, pull: 1, top: 0, ear: 0, pass: 0, left: 0, right: 0, high: 0, low: 0, lowx: 0.26, wide: 0 },
  frame: [-330, -190, 720, 400], tall: [-190, -230, 380, 480],
  title: { set: { low: 1 }, frame: [-160, -122, 430, 250], tall: [-140, -185, 300, 370] },
  beats: [
    { say: "A siren shoves the air again and again. Each shove runs outward as a ring of sound, drawn here as a loop of red string.", at: "r", set: { mach: 0, pull: 0, right: 1 }, frame: [-95, -125, 250, 185], tall: [-115, -150, 230, 280] },
    { say: "While the truck stands still, everyone around it hears the same note.", at: "l", set: { mach: 0, pull: 0, left: 1 }, frame: [-250, -230, 520, 460], tall: [-190, -280, 380, 520] },
    { say: "Now it drives. Each loop still grows from the spot where it was made, marked by a brass tack. The next one starts a little farther on.", at: "tr", set: { tacks: 1, high: 1 }, frame: [-400, -170, 660, 330], tall: [-190, -330, 330, 480] },
    { say: "The truck chases the loops in front of it, so they crowd together. More of them reach a blue block every second, so it hears a higher note.", at: "bl", set: { row: 1, low: 1, ear: 1 }, frame: [-90, -112, 440, 300], tall: [-90, -60, 260, 350] },
    { say: "It runs away from the loops behind it, so they stretch apart. Fewer reach an amber block every second, so it hears a lower note.", at: "br", set: { row: 1, tacks: 1, low: 1, lowx: 0.76, ear: -1 }, frame: [-440, -170, 480, 320], tall: [-275, -345, 300, 400] },
    { say: "Follow the block in the brass ring. The note it hears stays high almost all the way in, then slides down as the truck goes past.", at: "tr", set: { row: 1, ring: 1, high: 1 }, frame: [-420, -150, 820, 380], tall: [-200, -300, 380, 600] },
    { say: "This toy drives at nearly half the speed of sound. A real truck is far slower, and you still hear it. At 72 kilometers an hour its A comes in as A sharp and leaves as G sharp.", at: "bl", set: { mach: REAL, row: 1, low: 1, pass: 1 }, frame: [-300, -165, 600, 350], tall: [-200, -240, 380, 500] },
    { say: "The siren sings one note. Driving squeezes the loops in front and stretches them behind.", size: "l", at: "bl", set: { row: 1, top: 1, ring: 1, wide: 1 }, frame: [-440, -180, 900, 430], tall: [-190, -280, 380, 640] },
  ],
  play: { say: "Pull the string until a blue block reads G. Then slow down until they all read A.", at: "bl", set: { mach: 0.36, row: 1, ring: 1, tacks: 1, low: 1, wide: 0, top: 0, pass: 0 }, frame: [-400, -200, 850, 420], tall: [-200, -270, 390, 560] },
  handles: [{ key: "mach", min: 0, max: TOP, label: "Speed of the truck, as a share of the speed of sound", from: 9, value: (s) => { const say = (k) => NAMES[mod(9 + Math.round(k), 12)].replace("♯", " sharp"); return `${Math.round(s.mach * 100)} percent of the speed of sound. Far in front the note is ${say(semis(900, s.mach))}, far behind it is ${say(semis(-900, s.mach))}.`; }, at: (s, env) => scene(null, env.tall, s.top).p([beadX(s.mach), 0, 12]), drag: (p, s, env) => { const w = scene(null, env.tall, s.top), a = w.p([beadX(0), 0, 12]), b = w.p([beadX(TOP), 0, 12]), d = [b[0] - a[0], b[1] - a[1]]; return (TOP * ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1])) / (d[0] ** 2 + d[1] ** 2); } }],
  thumb: 0, strip: [2, 4, 6, 8],
  audioLabel: "Hear the siren",
  audio(ac, out) {
    const v = voices(ac, out, 1, "soft");
    return { update(s, env) { const t = clock(ac, env), { hz, loud } = listen(s, road(s.mach * C, env.t ?? t), t); v.set(0, hz, 0.8 * loud); }, stop: v.stop };
  },
  draw(g, s, env) {
    const { look, t, tall } = env, w = scene(g, tall, s.top), v = s.mach * C, way = road(v, t, env.thumb), spin = tall ? (-Math.PI / 2) * s.top : 0, now = (((t / BEAT) % 1) + 1) % 1;
    // the loops, oldest first, lying on the paper
    for (let k = KEEP; k >= 0; k--) {
      const age = (now + k) * BEAT, r = C * age, x = SX - v * age, a = 1 - smooth(part(age / BEAT, KEEP - 4, KEEP)); if (a <= 0) continue;
      if (s.tacks > 0.01) tack(g, look, w, [x, 0, 0], s.tacks * a * phase(age / BEAT, 0, 0.3));
      const n = clamp(Math.round(r / 2.6), 56, 170), pts = range(n + 1, (i) => w.p([x + r * Math.cos((i / n) * TAU), r * Math.sin((i / n) * TAU), 2.6]));
      g.with({ alpha: a }, () => g.line(pts.map((p) => add(p, [3.4, 5])), { stroke: look.shadow, thick: 6, alpha: 0.26 }).line(pts, { stroke: look.edge, thick: 6 + 2.2 * g.px }).line(pts, { stroke: look.string, thick: 6 }).line(pts.map((p) => add(p, [-0.7, -1.7])), { stroke: shade(look.string, 0.62), thick: 1.3, alpha: 0.85 }));
    }
    // the loops melt away behind the words
    const [vx, vy, vX, vY] = env.view, short = (vY - vy) / g.px < 520; // a phone on its side
    if ((vX - vx) / (vY - vy) > 1.2) for (const [a, x, y, rx, ry] of [[s.left, 0.18, 0.5, 0.36, 0.22], [s.right, 0.815, 0.5, 0.36, 0.22], [s.high, short ? 0.72 : 0.74, short ? 0.28 : 0.165, short ? 0.42 : 0.5, short ? 0.24 : 0.17], [s.low, s.lowx, 0.86, 0.62, 0.27], [s.wide, 0.24, 0.9, 0.62, 0.24]]) if (a > 0.01) { const W = vX - vx, H = vY - vy; g.with({ at: [vx + W * x, vy + H * y], scale: [W * rx, H * ry], alpha: a }, () => g.circle([0, 0], 1, { fill: g.radial([0, 0], 1, [[0, look.ground], [0.6, look.ground], [0.8, alpha(look.ground, 0.55)], [1, alpha(look.ground, 0)]]) })); }
    truck(g, look, w, { roll: way / 24, siren: now, pull: s.pull, bead: beadX(s.mach), spin });
    // listeners standing beside the road, on their own spots of the paper. They slide in from off the page one after another, the ones in front first.
    if (s.row > 0.001) for (let j = Math.ceil((way - 760) / GAP); place(j, way) < 760; j++) {
      const x = place(j, way), d = 0.4 * (1 - clamp((x + 420) / 840)), y = SIDE - 820 * (1 - phase(s.row, d, d + 0.6)), [px, py] = w.p([x, y, 26]); if (px < vx - 60 || px > vX + 60 || py < vy - 60 || py > vY + 70) continue;
      const h = heard(x, y, s.mach), f = mod((t - h.ago) / BEAT, 1), hop = 44 * clamp(f / 0.62) * (1 - clamp(f / 0.62));
      if (s.ring > 0.001 && mod(j, RINGED) === 0) { const z = 620 * (1 - smooth(s.ring)) + 3, hoop = range(61, (i) => w.p([x + 45 * Math.cos((i / 60) * TAU), y + 45 * Math.sin((i / 60) * TAU), z])); g.line(hoop.map(([p, q]) => [p + 4 + z * 0.1, q + 5 + (z - 3) * 0.8]), { stroke: look.shadow, thick: 7, alpha: 0.28 }).line(hoop, { stroke: look.edge, thick: 7 + 2.4 * g.px }).line(hoop, { stroke: look.brass, thick: 7 }).line(hoop.map(([p, q]) => [p - 0.8, q - 1.8]), { stroke: shade(look.brass, 0.6), thick: 1.5 }); }
      block(g, look, w, [x, y, hop], 52, 12 * Math.log2(h.ratio), spin);
    }
  },
  notes: {
    answer: "A siren sends out waves at a steady rate, and they all travel at the same speed. When the siren moves, it follows the waves in front, so they crowd together and more reach you each second. That is a higher note. Behind it the waves are stretched apart and the note is lower. This is the Doppler shift.",
    meet: [
      ["A train in 1845", "To test the idea, the Dutch scientist Buys Ballot had a horn blown on a moving train between Utrecht and Maarssen, while people with trained ears listened from the platforms."],
      ["Speed cameras", "Radar bounces a radio wave off a car. The wave comes back shifted, and the size of the shift gives the speed."],
      ["Horseshoe bats", "They lower their call as they fly forward, so that the echo comes back at the note their ears hear best."],
      ["Heart scans", "Ultrasound that bounces off moving blood comes back shifted, so doctors can see which way it flows and how fast."],
    ],
    number: ["2 keys", "How far down the piano an A falls as a siren goes past you at 72 kilometers an hour: from A sharp to G sharp."],
    wrong: ["The note climbs higher and higher as the siren gets near.", "It grows louder, but the note holds almost steady all the way in. It drops as the siren goes past."],
    about: { name: "Doppler effect", wiki: "https://en.wikipedia.org/wiki/Doppler_effect" }, see: ["spacetime/redshift", "music/sound-wave"],
  },
};

function tack(g, look, w, at, a) {
  const [x, y] = w.p([at[0], at[1], 3]); if (a < 0.02) return;
  g.with({ alpha: a }, () => g.ellipse([x + 2, y + 3], 8, 5.4, { fill: look.shadow, alpha: 0.3 }).ellipse([x, y], 7.4, 5, { fill: g.radial([x, y], 8, [[0, shade(look.brass, 0.65)], [0.5, look.brass], [1, shade(look.brass, -0.35)]], [x - 2, y - 2]), stroke: look.edge, width: 1.1 }));
}
/** A painted wooden block with the name of a note on its faces. k: how far the note is from the siren's own A, in semitones. spin: how far the letter on top is turned, so that it can be read from above. */
function block(g, look, w, at, size, k, spin, inside) {
  const n = Math.round(k), name = NAMES[(((9 + n) % 12) + 12) % 12], col = mix(look.string, k > 0 ? look.cobalt : look.amber, smooth(clamp(6 * Math.abs(k) - 2.4))), ink = n < 0 ? look.edge : look.ivory, h = size / 2, [x, y, z] = at;
  const face = (rot = 0) => { g.rect(-h + 5, -h + 5, size - 10, size - 10, { r: 3, stroke: ink, thick: 1.8, alpha: 0.8 }); g.with({ rot }, () => note(g, name, [0, 1.5], name[1] ? size * 0.6 : size * 0.72, { fill: ink })); };
  const draw = (q) => q.box({ at, size: [size, size, size], color: col, layer: 5, width: 1.3 }).decal([x, y - h, z + h], [1, 0, 0], [0, 0, -1], () => face(), { layer: 5.1 }).decal([x + h, y, z + h], [0, 1, 0], [0, 0, -1], () => face(), { layer: 5.1 }).decal([x, y, z + size], [1, 0, 0], [0, -1, 0], () => face(spin), { layer: 5.1 });
  if (inside) return draw(w);
  const s = w.p([x + 12, y - 8, 0]); g.shadow(s, size * 0.98, size * 0.62, 0.55 - z * 0.015); return draw(w).done();
}
/** The toy: painted wood, brass and four ebony wheels, with the siren on its roof. It faces right. */
function truck(g, look, w, { roll = 0, siren = 0, pull = 1, bead = 250, spin = 0 }) {
  const red = look.string, side = (y0, y1, shape, color, o = {}) => w.extrude({ shape: shape.map(([x, z]) => [x, -z]), axis: "y", at: [0, y0, 0], h: y1 - y0, color, ...o });
  cast(g, look, [[-112, -46], [112, -46], [112, 40], [-112, 40]].map(([x, y]) => w.p([x, y, 0])), [16, 20], 0.3); g.shadow(w.p([12, -8, 0]), 150, 70, 0.6);
  // the pull string and the bead at the end of it
  const hook = [112, 0, 22];
  bead = lerp(56, bead, pull); // it is pulled out from under the truck
  if (pull > 0.002) g.with({}, () => { const pts = range(13, (i) => { const u = i / 12; return w.p([lerp(Math.min(112, bead), bead, u), 0, lerp(22, 12, u) - Math.sin(u * Math.PI) * 5]); }); g.line(pts.map((p) => add(p, [2, 14])), { stroke: look.shadow, thick: 4, alpha: 0.22 }).cord(pts, 4.4, look.ivory, { twist: 7, light: 0.3 }); const c = w.p([bead, 0, 12]); g.circle(add(c, [5, 9]), 13, { fill: look.shadow, alpha: 0.28 }); w.sphere({ at: [bead, 0, 12], r: 13, color: look.spruce, gloss: 0.5 }).done(); });
  const wheel = (x, y, near) => { const L = near ? 3 : -3; w.cylinder({ at: [x, y, 24], axis: "y", r: 24, h: 14, color: look.ebony, layer: L, width: 1.3, n: 60 }); if (near) w.decal([x, y - 0.2, 24], [1, 0, 0], [0, 0, -1], () => { g.circle([0, 0], 17, { fill: look.ivory, stroke: look.edge, width: 1 }); for (let i = 0; i < 5; i++) { const a = roll + (i / 5) * TAU; g.circle([11 * Math.cos(a), 11 * Math.sin(a)], 2.9, { fill: shade(look.ebony, 0.1) }); } g.circle([0, 0], 4.6, { fill: look.brass, stroke: look.edge, width: 1 }).circle([-1.2, -1.4], 1.4, { fill: shade(look.brass, 0.7) }); }, { layer: L + 0.1 }); };
  for (const x of [-68, 66]) { wheel(x, 38, false); wheel(x, -52, true); }
  side(-36, 36, [[-116, 20], [112, 20], [112, 36], [-116, 36]], look.rosewood, { layer: 0, width: 1.3 });
  // the bed, with the siren's own note riding in it
  w.box({ at: [-55, 0, 36], size: [118, 76, 7], color: look.spruce, layer: 1 }).box({ at: [-55, 35.5, 43], size: [118, 5, 15], color: red, layer: 1.1 }).box({ at: [-111.5, 0, 43], size: [5, 66, 15], color: red, layer: 1.1 });
  w.done(); block(g, look, w, [-56, 2, 43], 50, 0, spin, true); w.done();
  w.box({ at: [-55, -35.5, 43], size: [118, 5, 15], color: red, layer: 1.2 });
  // hood and cab, cut from one piece
  const nose = through([[84, 78], [100, 76], [111, 69], [114, 56], [114, 38]], 5), cab = [[6, 36], [6, 98], [7.5, 103], [12, 106], [50, 106], [55, 104], [58, 99], [66, 79], ...nose, [114, 36]];
  side(-38, 38, cab, red, { layer: 2, width: 1.3, smooth: true });
  w.face([[59, -31, 97], [59, 31, 97], [66, 31, 80.5], [66, -31, 80.5]].map(([x, y, z]) => [x + 0.5, y, z]), { fill: mix(look.ground, look.ivory, 0.62), layer: 2.1, width: 1 });
  w.decal([0, -38.1, 0], [1, 0, 0], [0, 0, -1], () => { const glass = through([[17, -72], [17, -97], [47, -97], [51, -94], [57.5, -76], [56, -72], [17, -72]], 1); g.poly(glass, { fill: g.linear([17, -98], [57, -70], [[0, shade(look.ivory, 0.5)], [0.5, mix(look.ground, look.ivory, 0.55)], [1, mix(look.ground, look.ivory, 0.2)]]), stroke: look.edge, width: 1.1 }).line([[[14, -40], [14, -68], [62, -68], [62, -40]]], { stroke: shade(red, -0.45), width: 1 }).circle([22, -60], 2.2, { fill: look.brass, stroke: look.edge, width: 0.8 }).line([[8, -44], [112, -44]], { stroke: look.ivory, thick: 2.6, cap: "butt" }).line([[[74, -56], [74, -70]], [[81, -56], [81, -70]], [[88, -56], [88, -70]], [[95, -56], [95, -69]]], { stroke: shade(red, -0.45), thick: 2.2 }); }, { layer: 2.2 });
  w.decal([114.2, 0, 0], [0, 1, 0], [0, 0, -1], () => { g.rect(-13, -57, 26, 17, { r: 2, fill: shade(look.brass, -0.25), stroke: look.edge, width: 1 }).line(range(5, (i) => [[-10 + i * 5, -55], [-10 + i * 5, -42]]), { stroke: shade(look.brass, 0.4), thick: 1.8, cap: "butt" }); for (const e of [-1, 1]) g.circle([e * 25, -50], 7.4, { fill: look.brass, stroke: look.edge, width: 1.1 }).circle([e * 25, -50], 5, { fill: shade(look.ivory, 0.5), stroke: look.edge, width: 0.8 }); }, { layer: 2.2 });
  w.box({ at: [31, 0, 106], size: [50, 70, 5], color: look.ivory, layer: 2.3 });
  // the siren: a slotted brass drum that spins under a cap
  const top = 111; w.cylinder({ at: [SX, 0, top], r: 21, h: 5, color: look.rosewood, layer: 2.4, n: 48 }).cylinder({ at: [SX, 0, top + 5], r: 17, h: 19, color: look.brass, layer: 2.5, n: 60, gloss: 0.3 });
  w.paint([SX, 0, top], () => { for (let i = 0; i < 12; i++) { const a = (i / 12) * TAU + siren * (TAU / 12), n = [Math.cos(a), Math.sin(a), 0]; if (n[0] * w.eye[0] + n[1] * w.eye[1] < 0.06) continue; const q = (da, z) => w.p([SX + 17.1 * Math.cos(a + da), 17.1 * Math.sin(a + da), top + z]); g.poly([q(-0.12, 9), q(0.12, 9), q(0.12, 21), q(-0.12, 21)], { fill: shade(look.brass, -0.72) }); } }, { layer: 2.6 });
  w.lathe({ at: [SX, 0, top + 24], profile: [[20, 0], [20, 3], [17, 8], [11, 12], [4, 14], [3.6, 17], [0.1, 18.5]], n: 48, color: look.brass, gloss: 0.6, layer: 2.7, creases: [1] });
  w.done();
}
