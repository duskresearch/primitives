// The strip inside the coiled ear. 40 units are a millimeter. x runs from the door at 0 to the far end at -1400, y away from us, z up.
// Where each note peaks is Greenwood's measured map. The shape of the ripple is worked out from it (see _hearing.mjs).
import { TAU, add, clamp, lerp, mod, part, polar, range, smooth, through } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { near, ribbon, wax } from "./parts.mjs";
import { voices } from "../music/_sound.mjs";
import { CELLS, KEYS, LONG, PIVOT, camera, coil, hz, keyX, placeOf, ripple, tones } from "./_hearing.mjs";

const see = (yaw, pitch, p, w, h) => { const [x, y] = camera(yaw, pitch).p(p); return [x - w / 2, y - h / 2, w, h]; };
const C2 = placeOf(65.41), C3 = placeOf(130.81), C5 = placeOf(523.25), C7 = placeOf(2093), C8 = placeOf(4186.01), HILL = [PIVOT[0], PIVOT[1], 8];
const TY = 64, TP = 50, flat = { roll: 1, lid: 1, yaw: -8, pitch: 42, ty: TY, tp: TP }, notes = { ...flat, hull: 0, keys: 1 }, TSPAN = see(TY, TP, [-960, 10, 0], 620, 900);
const low = ([x, y, w, h], d) => [x, y + d, w, h];
const told = (n) => `${Math.round(hz(n)).toLocaleString("en-US")} hertz, ${Math.round(n)} millimeters from the far end${hz(n) > 4400 ? ", past the end of the piano" : ""}`;

export default {
  ask: "How does your ear tell a high note from a low one?",
  live: true, still: 5.92,
  // n1 to n3: where three notes peak, in millimeters from the far end. a1 to a3: how far each has come, 0 to 1.
  // clip: 1 when the paper clip lies beside the strip.
  opening: { clip: 0, yaw: -24, pitch: 42, ty: -20, tp: 44, roll: 0, lid: 0, hull: 1, sway: 0, knock: 1, keys: 0, nerves: 0, big: 1, n1: C8, n2: C5, n3: C3, a1: 0, a2: 0, a3: 0 },
  frame: see(-24, 42, [-20, 125, 50], 420, 390), tall: see(-20, 44, [-14, 120, 50], 330, 440),
  title: { set: {}, frame: see(-24, 42, [-20, 120, 50], 400, 370), tall: see(-20, 44, [6, 116, 50], 306, 380), at: "tr", room: [0, 0, 0.66, 1], tallRoom: [0, 0.2, 1, 0.8] },
  beats: [
    { say: "Sound shakes your eardrum, and the smallest bone in your body passes the shaking on. It knocks at the door of a shell the size of a pea.", at: "br", frame: see(-24, 42, [44, 70, 6], 250, 150), tall: low(see(-20, 44, [44, 60, 10], 168, 240), -18), room: [0, 0, 1, 1] },
    { say: "The top of the shell lifts off. A thin strip follows the whole coil, from the door to the tip.", at: "r", set: { lid: 1, pitch: 60, tp: 60 }, frame: see(-24, 60, [-26, 130, 50], 360, 350), tall: low(see(-20, 60, [-24, 125, 50], 262, 380), -8) },
    { say: "Unrolled, the strip is about as long as a paper clip.", size: "l", at: "bl", set: { ...flat, yaw: -20, ty: 74, tp: 58, clip: 1 }, frame: see(-20, 42, [-695, 240, 0], 1650, 720), tall: see(74, 58, [-696, 252, 0], 925, 1290), room: [0, 0, 1, 0.94] },
    { say: "By the door it is narrow and stiff, and shakes fast. The far end is five times wider and loose, and shakes slowly. The strip is drawn wider than life.", at: "tl", set: { ...flat, sway: 1, hull: 0, yaw: 26, pitch: 40 }, frame: see(26, 40, [-590, 60, 0], 1560, 780), tall: see(TY, TP, [-660, 60, 0], 860, 1240), room: [0, 0.04, 1, 1], tallRoom: [0, 0.2, 1, 0.8] },
    { say: "A high note knocks fast. A ripple runs in from the door, swells where the strip shakes at the same speed, and dies out there.", at: "tl", set: { ...notes, pitch: 36, yaw: -14, a1: 1 }, frame: see(-14, 36, [-330, 10, 10], 900, 420), tall: see(TY, TP, [-400, 10, 0], 560, 800), tallRoom: [0, 0.18, 1, 1] },
    { say: "A low note knocks slowly. Its ripple runs nearly to the far end before it swells.", at: "tl", set: { ...notes, pitch: 36, yaw: 12, n1: C2, a1: 1 }, frame: see(12, 36, [-1010, 0, 10], 900, 420), tall: see(TY, TP, [-1010, 0, 0], 560, 800), tallRoom: [0, 0.18, 1, 0.84] },
    { say: "Three notes at once raise three hills.", at: "bl", set: { ...notes, pitch: 24, yaw: -14, n1: C7, a1: 1, a2: 1, a3: 1 }, frame: see(-14, 24, [-930, 20, 20], 960, 380), tall: TSPAN },
    { say: "Tiny hairs stand along the strip.\nWhere it shakes they bend,\nand the nerve under them fires.", at: "bl", set: { ...notes, keys: 0, yaw: -36, pitch: 30, n1: C7, a1: 1, a2: 1, a3: 1, big: 0.075, nerves: 1 }, frame: low(see(-36, 30, [PIVOT[0] + 4, PIVOT[1] - 14, 0], 140, 74), 9), tall: see(TY, TP, HILL, 84, 130) },
    { say: "Every nerve starts at its own place on the strip, so which nerves fire tells your brain the note. For low notes, how fast they fire may help too.", at: "bl", set: { ...notes, pitch: 58, tp: 58, yaw: -5, n1: C7, a1: 1, a2: 1, a3: 1, nerves: 1 }, frame: see(-5, 58, [-630, 170, 0], 1590, 670), tall: see(TY, 58, [-690, 130, 0], 900, 1330) },
  ],
  play: { say: "Slide both fingers along the keys. Then turn the sound on, keep the volume low, and go past the end of the piano. Find the highest note you can still hear.", at: "bl", set: { ...notes, pitch: 50, tp: 56, yaw: -6, n1: C7, n2: C3, a1: 1, a2: 1, a3: 0, nerves: 1 }, frame: see(-6, 50, [-630, 130, 0], 1590, 610), tall: see(TY, 56, [-690, 100, 0], 880, 1300) },
  handles: ["n2", "n1"].map((key, i) => ({ key, min: 1, max: 34, from: 10, label: `The ${i ? "right" : "left"} finger on the keys`, value: (s) => told(s[key]), at: (s, env) => eye(s, env).p([-LONG * (1 - s[key] / 35), -112, 6]) })),
  audioLabel: "Hear the notes",
  audio(ac, out) { const v = voices(ac, out, 3, "pure"); return { update(s) { [1, 2, 3].forEach((k) => v.set(k - 1, hz(s[`n${k}`]), 0.55 * smooth(s[`a${k}`] ?? 0))); }, stop() { v.stop(); } }; },
  strip: [2, 3, 7, 9], thumb: 0,
  draw(g, s, env) {
    const { look } = env, t = env.t ?? 5.92, cam = eye(s, env), W = shape(s, t, turned(g, s, t), env.tall ? 0.72 : 1), shell = coil(g, look, cam, s);
    if (s.clip > 0.3) paperclip(g, look, cam, 1500 * (1 - smooth((s.clip - 0.3) / 0.7)));
    if (s.roll < 0.999) { shell.wound(() => stirrup(g, look, cam, s, t, shell.D0, W)); return; }
    stirrup(g, look, cam, s, t, shell.D0, W);
    shell.shelf();
    if (s.nerves > 0.01) fibers(g, look, cam, s, t, W, shell, env);
    strip(g, look, cam, W, shell, env, t);
    shell.hull(); shell.rim();
    if (s.keys > 0.01) piano(g, look, cam, s, env);
  },
  notes: {
    answer: "Hearing begins on a coiled strip inside the ear, narrow and stiff at one end, wide and loose at the other. Each note shakes it hardest at one place, high notes near the entrance and low ones near the far end. Hairs there set off a nerve, and which nerve fires is a big clue to the note. The strip is called the basilar membrane.",
    meet: [
      ["Growing older", "About 3,500 cells send the notes to the brain, and lost ones never grow back. The high notes usually go first."],
      ["Cochlear implants", "A thin wire goes up the coil and wakes the nerves with electricity. Contacts near the entrance make high sounds, and contacts farther in make low ones."],
      ["A piano", "Near the top of the keyboard, every octave gets almost 5 millimeters of the strip. The lowest octave gets only one."],
      ["A whine for teenagers", "Some shops play a tone at about 17,000 hertz to keep teenagers from hanging around. Most adults never notice it."],
    ],
    number: ["35 mm", "The length of the strip that sorts every sound you hear. The last key of a piano peaks 24 millimeters from its far end."],
    wrong: ["You hear with the hairs you can see in an ear.", "Those keep out dust. The hairs that hear are far too small to see, and they stand on a strip deep inside the skull."],
    about: { name: "Hearing", wiki: "https://en.wikipedia.org/wiki/Hearing" }, see: ["music/sound-wave", "music/harmonics", "devices/microphone", "body/nerve-impulse"],
  },
};
const eye = (s, env) => (env.tall ? camera(s.ty, s.tp) : camera(s.yaw, s.pitch));
/** A high note knocks faster than a low one: radians a second for the note that belongs mm millimeters from the far end. Slowed down until the eye can follow. */
const rate = (mm) => 2.6 + 0.36 * mm, clocks = new WeakMap(), HERE = {};
/** How far each note has knocked since its hill last stood at its highest, added up from frame to frame so that a change of note never makes it jump. */
function turned(g, s, t) {
  const key = g.ctx?.canvas ?? HERE, old = clocks.get(key), dt = old ? t - old.t : -1, ok = dt >= 0 && dt < 0.6, turn = [1, 2, 3].map((k, i) => (ok ? old.turn[i] + rate(s[`n${k}`]) * dt : [0, -0.5, 0.4][i]));
  clocks.set(key, { t, turn }); return turn;
}

/** How high the strip stands at u (0 the door, 1 the far end), and how far it swings there. */
function shape(s, t, turn, size) {
  const list = [1, 2, 3].filter((k) => s[`a${k}`] > 0.004).map((k) => { const f = ripple(s[`n${k}`], s[`a${k}`]); return { ...f, angle: f.crest + turn[k - 1], come: s[`a${k}`], rate: rate(s[`n${k}`]) }; }), tall = (u) => (84 + 40 * u) * s.big * size, sw = s.sway;
  // plucked at both ends: the narrow end trembles, the wide end sways
  const pluck = (u, at, w) => Math.exp(-(((u - at) / w) ** 2)) * smooth(clamp(u * 40)) * smooth(clamp((1 - u) * 40));
  return {
    z: (u) => { let z = 0; for (const f of list) z += f.at(u, f.angle); return z * tall(u) + (sw > 0.01 ? sw * size * (26 * pluck(u, 0.08, 0.05) * Math.sin(t * 24) - 96 * pluck(u, 0.86, 0.08) * Math.sin(t * 3.4)) : 0); },
    swing: (u) => { let e = 0; for (const f of list) e = Math.max(e, f.swing(u)); return clamp(e + (sw > 0.01 ? sw * 0.7 * (pluck(u, 0.08, 0.05) + pluck(u, 0.86, 0.08)) : 0)); }, tall, list,
  };
}
const BULGE = [0, 0.25, 0.5, 0.75, 1].map((v) => Math.max(0, Math.sin(Math.PI * v)) ** 0.85);
/** The strip, as a cloth of small faces lit from the upper left, with the fibers that cross it like the strings of a harp. */
function strip(g, look, cam, W, shell, env, t) {
  const close = env.px < 0.22, [u0, u1] = close ? [0.55, 0.87] : [0.002, 0.985], n = close ? 300 : 250, skin = mix(look.bone, look.muscle, 0.5), R = range(9, (k) => tones(k ? mix(skin, look.nerve, (k / 8) * 0.85) : skin, look));
  const row = range(n + 1, (i) => { const u = lerp(u0, u1, i / n), { m, b } = shell.at(u), z = W.z(u); return { u, e: W.swing(u), z, b, P: BULGE.map((k, j) => cam.p([-LONG * u, m + (b * j) / 4, z * k])) }; }), dx = (LONG * (u1 - u0)) / n;
  // fibers and cells wait a slice or two, so that the next slice doesn't cut them, and a hill in front still hides them
  const fib = range(close ? 380 : 95, (i) => i / (close ? 380 : 95)).filter((u) => u > u0 && u < u1).map((u) => { const { m, b } = shell.at(u), z = W.z(u), L = range(9, (j) => cam.p([-LONG * u, m + (b * j) / 8, z * Math.max(0, Math.sin((Math.PI * j) / 8)) ** 0.85])), top = L.reduce((q, p, j) => (p[1] < L[q][1] ? j : q), 0); return [u, top < 1 ? L : L.slice(0, top + 1)]; });
  const first = cam.near([-1, 0, 0]) > 0, turnOf = (u) => { const i = clamp(Math.floor(((u - u0) / (u1 - u0)) * n), 0, n - 1); return first ? i : n - 1 - i; }, later = range(n + 3, () => ({ fib: [], cells: [] })); for (const [u, L] of fib) later[turnOf(u) + 1].fib.push(L); if (!close) for (let i = 0; i < CELLS - 1; i++) later[turnOf((i + 0.5) / CELLS) + 2].cells.push(i);
  const S = range(n, (i) => range(4, (j) => { const p = row[i].P, q = row[i + 1].P; return (q[j + 1][0] - p[j][0]) * (p[j + 1][1] - q[j][1]) > (q[j + 1][1] - p[j][1]) * (p[j + 1][0] - q[j][0]); }));
  g.line(row.map((r) => r.P[4]), { stroke: look.edge, width: 2.4 });
  for (let h = 0; h < n + 3; h++) {
    const wait = () => { if (later[h].fib.length) g.line(later[h].fib, { stroke: look.edge, width: close ? 1 : 0.8, alpha: 0.34 }); for (const k of later[h].cells) cellAt(g, look, cam, W, shell, env, t, k); }; if (h >= n) { wait(); continue; }
    const i = first ? h : n - 1 - h, a = row[i], c = row[i + 1], ramp = R[Math.round(((a.e + c.e) / 2) * 8)];
    for (let j = 3; j >= 0; j--) { const k = (BULGE[j] + BULGE[j + 1]) / 2, sx = ((c.z - a.z) / dx) * k, sy = (((a.z + c.z) / 2) * (BULGE[j + 1] - BULGE[j]) * 4) / a.b, l = Math.hypot(1, sx, sy), e = [c.P[j][0] - a.P[j][0], c.P[j][1] - a.P[j][1]], f = (0.5 * g.px) / (Math.hypot(...e) || 1), up = [a.P[j + 1][0] - a.P[j][0], a.P[j + 1][1] - a.P[j][1]], v = (0.6 * g.px) / (Math.hypot(...up) || 1); g.poly([a.P[j], add(a.P[j + 1], up, v), add(add(c.P[j + 1], e, f), up, v), add(c.P[j], e, f)], { fill: ramp(cam.lit([sx / l, -sy / l, 1 / l])) }); }
    const o = S[first ? i - 1 : i + 1], e = first ? a : c, crest = [...[1, 2, 3].filter((j) => S[i][j - 1] !== S[i][j]).map((j) => [a.P[j], c.P[j]]), ...[0, 1, 2, 3].filter((j) => o && o[j] !== S[i][j]).map((j) => [e.P[j], e.P[j + 1]])]; if (crest.length) g.line(crest, { stroke: look.edge, width: 1.2, cap: "round" });
    wait();
  }
  g.line(row.map((r) => r.P[0]), { stroke: look.edge, width: 1.2 });
  if (close) for (let i = CELLS - 2; i >= 0; i--) cellAt(g, look, cam, W, shell, env, t, i);
  // how far the strip swings, drawn over the top of every hill
  const far = clamp((env.px - 0.3) / 0.3); if (far > 0.01) for (const f of W.list) { const top = range(400, (i) => (i / 399) * 0.985).filter((u) => f.swing(u) > 0.035); if (top.length > 3) g.line(top.map((u) => { const { m, b } = shell.at(u); return cam.p([-LONG * u, m + b / 2, f.swing(u) * W.tall(u)]); }), { stroke: look.nerve, width: 1.5, alpha: 0.6 * far }); }
}
/** One of the cells that listen: they stand in a row, each with its tuft of hairs in three heights. */
function cellAt(g, look, cam, W, shell, env, t, i) {
  const k = clamp((0.5 - env.px) / 0.22), u = (i + 0.5) / CELLS, { m, b } = shell.at(u), z = W.z(u), at = cam.p([-LONG * u, m + b * 0.62, z * 0.94]), e = W.swing(u); if (!near(env, at[0] - 14, at[1] - 26, at[0] + 14, at[1] + 14)) return;
  const lean = clamp(z / (W.tall(u) || 1), -1, 1), fire = e * clamp(lean * 1.6), c = mix(mix(look.bone, look.muscle, 0.18), look.nerve, clamp(e * 0.4 + fire));
  if (k < 1) g.circle([at[0], at[1] - 2], 3.1, { fill: c, stroke: look.edge, width: 0.8 });
  if (k > 0.01) g.with({ alpha: k }, () => listener(g, look, at, lean, fire, c, t, i));
}
function listener(g, look, at, lean, fire, c, t, i) {
  if (fire > 0.02) g.glow([at[0], at[1] - 5], 15, look.nerve, fire * 0.5);
  g.shadow([at[0] + 0.6, at[1] + 0.6], 4.8, 1.7, 0.6);
  // short, middle and tall hairs stand like stairs. When they lean toward the tall side, fine threads between them pull tiny gates open
  const hair = (row, deep) => { const len = [3.6, 6.2, 9][row], root = [at[0] + (row - 1) * 2.1 + deep * 0.62 - 0.9, at[1] - 10.6 - deep * 0.42], a = -Math.PI / 2 + lean * 0.6 + 0.03 * Math.sin(t * 1.1 + i), knee = polar(len * 0.22, -Math.PI / 2 + lean * 0.2, root); return [root, knee, polar(len * 0.78, a, knee)]; };
  const tuft = (deep, thick, tint) => { const H = [0, 1, 2].map((r) => hair(r, deep)); g.line(H, { stroke: look.edge, thick: thick + 0.26, cap: "round" }); g.line(H, { stroke: tint, thick, cap: "round" }); if (deep === 0) g.line([0, 1].map((r) => [H[r][2], [lerp(H[r + 1][1][0], H[r + 1][2][0], 0.72), lerp(H[r + 1][1][1], H[r + 1][2][1], 0.72)]]), { stroke: shade(look.nerve, 0.4), thick: 0.16, cap: "round" }); };
  const pale = mix(look.bone, look.nerve, 0.1 + 0.6 * fire); for (const d of [3, 2, 1]) tuft(d, 0.55, shade(pale, -0.1 * d));
  const body = through([[-3.3, -10.3], [0, -11.1], [3.3, -10.3], [3.5, -8.4], [5.1, -5], [4.7, -1.7], [2.4, 0.4], [-2.4, 0.4], [-4.7, -1.7], [-5.1, -5], [-3.5, -8.4]].map((p) => add(p, at)), 5, true);
  wax(g, body, c, { depth: 1.9, steps: 5, width: 1.3 }); wax(g, range(22, (j) => [at[0] + 1.9 * Math.cos((j / 22) * TAU), at[1] - 3.9 + 2 * Math.sin((j / 22) * TAU)]), mix(c, look.muscle, 0.62), { depth: 0.8, width: 0.9 });
  g.ellipse([at[0], at[1] - 10.4], 3.1, 0.75, { fill: shade(c, -0.2), stroke: look.edge, width: 0.9 });
  tuft(0, 0.58, pale);
}
/** The nerve: one fiber from each cell, over the shelf and into the cord that goes to the brain. */
function fibers(g, look, cam, s, t, W, shell, env) {
  const all = range(CELLS - 1, (i) => { const u = (i + 0.5) / CELLS, x = -LONG * u, { m, b, D } = shell.at(u), z = W.z(u) * 0.9, y0 = m + b * 0.64, end = -690 + (i - CELLS / 2) * -3.1, bow = range(13, (j) => { const v = j / 12, w = 1 - v, a = w ** 3 + 3 * w * w * v, c = 1 - a, y = D + 6, top = 640; return [x * a + end * c, y * w ** 3 + (y + 190) * 3 * w * w * v + (top - 250) * 3 * w * v * v + top * v ** 3, 1]; }), P = [[x, y0, z], [x, lerp(y0, D + 6, 0.5), z * 0.2], ...bow, [end, 900, 1], [end, 1500, 1]]; return { u, e: W.swing(u), pts: through(P.map((p) => cam.p(p)), 3) }; }), far = Math.max(2, Math.round(smooth(s.nerves) * all[0].pts.length)), px = env.px;
  const thick = 2.7, cut = all.map((f) => f.pts.slice(0, far)), c = mix(shade(look.nerve, -0.3), look.muscle, 0.3);
  g.line(cut, { stroke: look.edge, thick: thick + 2 * px, cap: "round" }); g.line(cut, { stroke: c, thick, cap: "round" });
  g.with({ at: [-0.15 * thick, -0.25 * thick] }, () => g.line(cut, { stroke: mix(c, look.nerve, 0.55), thick: thick * 0.45 }));
  all.forEach((f, i) => {
    if (f.e < 0.3 || !W.list.length) return; const k = smooth(part(f.e, 0.3, 0.8)), P = cut[i], beat = W.list.reduce((q, r) => (r.swing(f.u) > q.swing(f.u) ? r : q)); g.line(P, { stroke: look.nerve, thick: thick * 0.9, alpha: k * 0.75 });
    // a pulse leaves each time the strip comes up under the cell
    const n = P.length - 1, step = 36 / beat.rate; for (let j = 0; j < 14; j++) { const v = (mod((beat.angle - beat.phase(f.u)) / TAU, 1) + j) * step + 1; if (v >= n) continue; const a = P[Math.floor(v)], b = P[Math.floor(v) + 1], w = v % 1, p = [lerp(a[0], b[0], w), lerp(a[1], b[1], w)]; const from = Math.max(0, v - 0.55), seg = range(6, (h) => { const o = lerp(from, Math.min(n - 0.01, v + 0.55), h / 5), i0 = Math.floor(o); return [lerp(P[i0][0], P[i0 + 1][0], o - i0), lerp(P[i0][1], P[i0 + 1][1], o - i0)]; }); g.glow(p, thick * 5, look.nerve, 0.6 * k); g.line(seg, { stroke: shade(look.nerve, 0.45), thick: thick * 0.95, cap: "round", alpha: k }); g.line(seg.slice(1, 5), { stroke: shade(look.nerve, 0.8), thick: thick * 0.45, cap: "round", alpha: k }); }
  });
}
/** The stirrup, the smallest bone in the body, with its foot in the door, and the tip of the next bone along. */
function stirrup(g, look, cam, s, t, D0, W) {
  // it knocks in time with the notes, and each knock starts a ripple
  const sum = W.list.reduce((q, f) => q + f.come, 0), beat = W.list.reduce((q, f) => q + f.come * Math.cos(f.angle), 0) / Math.max(1, sum), k = D0 / 114, y = D0 / 2, dx = 3.2 * (beat + (1 - Math.min(1, sum)) * Math.sin(t * 7)) * s.knock * k, at = (x, a, z = 0) => cam.p([x * k + (x > 1 ? dx : 0), y + a * k, z * k]), bone = look.bone, oval = (x, ry, rz) => range(40, (i) => at(x, ry * Math.cos((i / 40) * TAU), rz * Math.sin((i / 40) * TAU)));
  if (cam.faces([1, 0, 0])) { g.poly(oval(0.5, 55, 26), { fill: look.deep, stroke: look.edge, width: 1.2 }); wax(g, oval(0.8, 52, 24), look.muscle, { depth: 4 * k, hollow: true }); }
  const arm = (m) => through([at(9, 40 * m), at(36, 45 * m), at(68, 33 * m), at(96, 11 * m), at(108, 2 * m)], 7), leg = (m) => wax(g, ribbon(arm(m).reverse(), (u) => k * (5.4 + 3 * u ** 3 + 2.6 * (1 - u) ** 3), true), bone, { depth: 5.4 * k, steps: 6, width: 1.4 });
  wax(g, ribbon(through([at(124, 0), at(156, 2, 10), at(214, 8, 44), at(330, 14, 124), at(520, 20, 262), at(800, 20, 460)], 8), (u) => k * (7.4 + 8.5 * smooth(clamp(u * 1.8)))), shade(bone, -0.06), { depth: 7 * k, steps: 5, width: 1.4 });
  leg(1);
  g.poly(oval(2, 47, 20), { fill: shade(bone, -0.4), stroke: look.edge, width: 1.3 }); wax(g, oval(9, 46, 19), bone, { depth: 4 * k, steps: 4, width: 1.2 });
  leg(-1);
  const h = at(114, 0); wax(g, range(30, (i) => polar(13.5 * k * (1 + 0.08 * Math.cos((i / 15) * TAU)), (i / 30) * TAU, h)), bone, { depth: 5 * k, steps: 6, width: 1.3 });
}
/** A paper clip at its true size beside the strip, a common one: 32.5 millimeters long, 7.1 wide, of wire 0.91 thick. away: how far it is still off to the side. */
const TURN = (x, y, r, a, b) => range(15, (i) => polar(r, lerp(a, b, i / 14) * Math.PI, [x, y])), WIRE = 36.4;
/** Its four legs from the far side to the near side. Every bend is shared by two of them, and the light runs on past the joint by `over`. */
const legs = (over) => [
  [[7.5, 3.1], [18, 3.1], ...TURN(28.95, 0, 3.1, 0.5, -0.1)],
  [...TURN(3.03, -0.525, 2.575, 1.1, 0.5), [14, 2.05], ...TURN(23.6, 0, 2.05, 0.5, -0.1)],
  [...TURN(23.6, 0, 2.05, over, -0.5), [9.5, -2.05]],
  [...TURN(28.95, 0, 3.1, over, -0.5), [16, -3.1], ...TURN(3.03, -0.525, 2.575, 1.5, 1 - over)],
], LEGS = legs(0), LIT = legs(0.07);
function paperclip(g, look, cam, away) {
  const at = (list, z) => list.map((L) => L.map(([x, y]) => cam.p([-x * 40, 366 + y * 40 + away, z]))), steel = mix(look.vein, look.bone, 0.5), P = at(LEGS, -38), Q = at(LIT, -38), W = WIRE;
  g.with({ at: [7, 15] }, () => g.line(at(LEGS, -56), { stroke: look.shadow, thick: W, alpha: 0.5, cap: "round" }));
  P.forEach((L, i) => {
    const end = i === 0 ? 0 : i === 2 ? L.length - 1 : -1, edge = L.slice(); // the cut ends of the wire get an outline too
    if (end >= 0) { const a = L[end], b = L[end ? end - 1 : 1], d = Math.hypot(a[0] - b[0], a[1] - b[1]), e = add(a, [a[0] - b[0], a[1] - b[1]], (1.4 * g.px) / d); end ? edge.push(e) : edge.unshift(e); }
    g.line(edge, { stroke: look.edge, thick: W + 2.8 * g.px, cap: "butt", join: "round" });
    for (const [off, thick, c] of [[0, 1, -0.5], [0.09, 0.8, -0.12], [0.17, 0.42, 0.4], [0.2, 0.16, 0.85]]) g.with({ at: [-off * W * 0.7, -off * W] }, () => g.line(off ? Q[i] : L, { stroke: shade(steel, c), thick: W * thick, cap: "butt", join: "round" }));
  });
}
/** A piano's keyboard bent to the strip: every key lies beside the place that answers to it. It crowds together at the low end and stops well short of the door. */
function piano(g, look, cam, s, env) {
  const off = -760 * (1 - smooth(s.keys)), P = (x, y, z) => cam.p([x, y + off, z]), T = tones(look.bone, look), ivory = T(cam.lit([0, 0, 1]) * 1.04), front = T(cam.lit([0, -1, 0]) * 0.8), down = [1, 2, 3].filter((k) => s[`a${k}`] > 0.02).map((k) => [s[`n${k}`], smooth(clamp(s[`a${k}`] * 1.6))]);
  const f = down.map(([n, a]) => [12 * Math.log2(hz(n) / 27.5), a]), press = (k) => Math.max(0, ...f.map(([q, a]) => a * clamp(1.5 - 1.6 * Math.abs(q - k)))), wood = mix(look.body, look.deep, 0.25);
  g.poly([P(-1406, -16, -9), P(14, -16, -9), P(14, -172, -9), P(-1406, -172, -9)], { fill: wood, stroke: look.edge, width: 1.4 }); g.poly([P(-1406, -172, -9), P(14, -172, -9), P(14, -172, -30), P(-1406, -172, -30)], { fill: shade(wood, -0.35), stroke: look.edge, width: 1.2 });
  g.poly([P(-1406, -16, -9), P(14, -16, -9), P(14, -22, -9), P(-1406, -22, -9)], { fill: look.muscle, alpha: 0.8 });
  // past the piano: a groove for the finger, with a notch at every whole tone the strip can still answer
  g.line([P(keyX(88.4), -112, -9), P(-8, -112, -9)], { stroke: look.edge, width: 2.4 }); g.line(range(13, (i) => 89 + i * 2).map((k) => [P(keyX(k), -100, -9), P(keyX(k), -124, -9)]), { stroke: shade(wood, 0.3), width: 1.2 });
  for (const q of KEYS.white) { const lit = press(q.k), d = 9 * lit, gap = Math.min(0.7, (q.x1 - q.x0) * 0.06), a = q.x0 + gap, b = q.x1 - gap; g.poly([P(a, -154, -d), P(b, -154, -d), P(b, -154, -13), P(a, -154, -13)], { fill: mix(front, look.nerve, 0.5 * lit), stroke: look.edge, width: 0.7 }); g.poly([P(a, -24, 0), P(b, -24, 0), P(b, -154, -d), P(a, -154, -d)], { fill: mix(ivory, look.nerve, 0.8 * lit), stroke: look.edge, width: 0.8 }); }
  for (const q of KEYS.black) { const lit = press(q.k), h = 10 - 7 * lit, c = mix(mix(look.edge, look.deep, 0.5), look.nerve, 0.75 * lit), a = q.x0, b = q.x1; g.poly([P(a, -104, h), P(b, -104, h), P(b, -108, 0), P(a, -108, 0)], { fill: shade(c, 0.12), stroke: look.edge, width: 0.7 }); g.poly([P(a, -24, 10), P(b, -24, 10), P(b, -104, h), P(a, -104, h)], { fill: shade(c, 0.1), stroke: look.edge, width: 0.9 }); if ((b - a) / env.px > 4) g.poly([P(lerp(a, b, 0.2), -28, 10), P(lerp(a, b, 0.42), -28, 10), P(lerp(a, b, 0.42), -98, h), P(lerp(a, b, 0.2), -98, h)], { fill: shade(c, 0.34), alpha: 0.6 }); }
  for (const [n, a] of down) if (hz(n) > 4200) g.glow(P(-LONG * (1 - n / 35), -112, 0), 34, look.nerve, 0.7 * a * clamp((hz(n) - 4200) / 300));
}
