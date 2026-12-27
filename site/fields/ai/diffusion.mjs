// A real run, worked out here. The model knows 25 small pictures. For any spoiled picture its best guess is a mix of them, each counted by how well it fits.
// What is left over is the noise it points at. Take a little of that away, ask again, 30 times. Which picture the static turns into depends only on the static.
// A big model has millions of pictures and never holds them one by one. Its certainty also grows slowly, so ours is divided by CALM to match.
// On the page a pane is a picture made of tiles. Noise is a curtain of loose chips that lands on a pane or is lifted off it.
import { space } from "../../engine/solid.mjs";
import { clamp, easeOut, gauss, hash, lerp, phase, range, smooth } from "../../engine/math.mjs";
import { mix, shade, unlab } from "../../engine/color.mjs";
import look from "./look.mjs";
import { boat, cat, jug, moon, peaks, tiles } from "./_pictures.mjs";
import { corners, fit, onto } from "./_fit.mjs";

const COLS = 28, ROWS = 35, N = COLS * ROWS, M = N * 3, Q = 10, W = COLS * Q, H = ROWS * Q, STEPS = 30, CALM = 100, ZERO = [0.45, 0.02, 0.02], SPAN = [0.15, 0.034, 0.034];
const flat = (p) => { const x = new Float32Array(M); p.lab.forEach((c, i) => { for (let e = 0; e < 3; e++) x[i * 3 + e] = (c[e] - ZERO[e]) / SPAN[e]; }); return x; };
const sum = (n, f) => { let t = 0; for (let i = 0; i < n; i++) t += f(i); return t; };
const known = [[cat, 1], [moon, 1], [boat, 1], [peaks, 1], [jug, 1]].flatMap(([f, k]) => [[0, 0, 1], [0.1, 0.06, 1.05], [-0.1, 0.05, 0.95], [0.06, -0.08, 0.92], [-0.05, -0.05, 1.08]].map(([dx, dy, q], j) => flat(tiles(f({ dx, dy, k: k * q, tilt: (j - 2) * 0.05 }), COLS, ROWS, undefined, 2))));
const mean = Float32Array.from({ length: M }, (_, j) => sum(25, (i) => known[i][j]) / 25), apart = known.map((x) => { const y = x.map((v, j) => v - mean[j]), l = Math.sqrt(sum(M, (j) => y[j] * y[j])); return y.map((v) => (v / l) * 50); });
/** The model's best guess at the picture inside x, when a share n of x is noise. */
const guess = (x, n) => { const keep = Math.sqrt(1 - n), fits = apart.map((q) => ((keep / n) * sum(M, (j) => q[j] * (x[j] - keep * mean[j]))) / CALM), top = Math.max(...fits), e = fits.map((v) => Math.exp(v - top)), t = sum(25, (i) => e[i]), o = new Float32Array(M); e.forEach((w, i) => { if (w / t > 1e-4) for (let j = 0; j < M; j++) o[j] += (w / t) * known[i][j]; }); return o; };
const SHARE = range(STEPS + 1, (i) => (i === 0 ? 0.9995 : Math.max(1e-3, 0.5 + 0.5 * Math.cos((Math.PI * i) / STEPS))));
const runs = new Map();
/** The whole way from one piece of static to its picture: at every step the spoiled picture x, the guess o and the noise e. */
const run = (seed) => { if (runs.has(seed)) return runs.get(seed); let x = Float32Array.from({ length: M }, (_, i) => gauss(i, seed)); const out = []; for (let k = 0; k <= STEPS; k++) { const n = SHARE[k], o = guess(x, n), e = x.map((v, j) => (v - Math.sqrt(1 - n) * o[j]) / Math.sqrt(n)); out.push({ x, o, e }); if (k < STEPS) { const m = SHARE[k + 1]; x = o.map((v, j) => Math.sqrt(1 - m) * v + Math.sqrt(m) * e[j]); } } runs.set(seed, out); return out; };
const BOAT = flat(tiles(boat(), COLS, ROWS)), DUST = Float32Array.from({ length: M }, (_, i) => gauss(i, 77)), JUG = 2;
const css = (a, b, c, i) => unlab([clamp(ZERO[0] + a * SPAN[0], 0.1, 0.96) + (hash(i, 31) - 0.5) * 0.022, ZERO[1] + b * SPAN[1], ZERO[2] + c * SPAN[2]]);
const kept = new Map(), keep = (key, f) => { if (!kept.has(key)) { if (kept.size > 90) kept.clear(); kept.set(key, f()); } return kept.get(key); };
const inks = (x, y, t) => range(N, (i) => { const j = i * 3; return y ? css(lerp(x[j], y[j], t), lerp(x[j + 1], y[j + 1], t), lerp(x[j + 2], y[j + 2], t), i) : css(x[j], x[j + 1], x[j + 2], i); });
/** Tile colors of a run at time T (0 static, 1 the picture). peek 0 to 1 shows the guess in place of the spoiled picture. */
const at = (seed, T, peek = 0) => keep(`${seed}|${T.toFixed(3)}|${peek.toFixed(2)}`, () => { const r = run(seed), k = clamp(T) * STEPS, i = Math.min(STEPS - 1, Math.floor(k)), a = r[i], b = r[i + 1]; if (!peek) return inks(a.x, b.x, k - i); return inks(a.x.map((v, j) => lerp(v, a.o[j], peek))); });
/** The boat with a share n of noise in it. */
const spoiled = (n) => keep(`boat|${n.toFixed(3)}`, () => inks(BOAT.map((v, j) => Math.sqrt(1 - n) * v + Math.sqrt(n) * DUST[j])));
const chipInk = (e) => range(N, (i) => unlab([clamp(0.56 + e[i * 3] * 0.17, 0.2, 0.95), e[i * 3 + 1] * 0.05, 0.01 + e[i * 3 + 2] * 0.05])), chips = new Map();
const dust = (key) => { if (!chips.has(key)) { const e = key === "boat" ? DUST : run(key)[0].e; chips.set(key, { ink: chipInk(e), big: range(N, (i) => clamp(Math.hypot(e[i * 3], e[i * 3 + 1], e[i * 3 + 2]) / 3)) }); } return chips.get(key); };

/** Lays the page axes along a standing pane, with 0, 0 in its top left corner. */
const upright = (g, w, [x, y, z], draw) => { const o = w.p([x, y, z]), a = w.p([x + 1, y, z]), b = w.p([x, y, z - 1]), c = g.ctx; c.save(); c.transform(a[0] - o[0], a[1] - o[1], b[0] - o[0], b[1] - o[1], o[0], o[1]); draw(c); c.restore(); };
const seen = (g, w, [x, y, z]) => { const p = w.p([x, y, z + H / 2]), [a, b, c, d] = g.env.view; return p[0] > a - W * 0.8 && p[0] < c + W * 0.8 && p[1] > b - H * 0.8 && p[1] < d + H * 0.8; };
/** A pane standing with the middle of its foot at [x, y, z]. */
function pane(g, w, look, [x, y, z], ink, a = 1) {
  if (!seen(g, w, [x, y, z]) || a < 0.01) return;
  const f = 7;
  for (const s of [-1, 1]) w.box({ at: [x + s * W * 0.32, y + 6, z - 16], size: [34, 40, 9], color: look.brass, layer: 0 });
  w.box({ at: [x, y + 7, z - f], size: [W + f * 2, 14, H + f * 2], color: mix(look.plum, look.night, 0.35), layer: 1 }); w.done();
  upright(g, w, [x - W / 2, y, z + H], (c) => { c.fillStyle = look.edge; c.fillRect(-1.5, -1.5, W + 3, H + 3); const fine = Q / g.px > 13; for (let i = 0; i < N; i++) { const X = (i % COLS) * Q + 0.22, Y = Math.floor(i / COLS) * Q + 0.22; c.fillStyle = ink[i]; c.fillRect(X, Y, Q - 0.44, Q - 0.44); if (fine) { c.globalAlpha = 0.13; c.fillStyle = look.flare; c.fillRect(X, Y, Q - 0.44, 0.9); c.fillRect(X, Y, 0.9, Q - 0.44); c.globalAlpha = 0.2; c.fillStyle = look.shadow; c.fillRect(X, Y + Q - 1.35, Q - 0.44, 0.9); c.globalAlpha = 1; } } });
}
/** The curtain of chips in front of a pane, each as big as the noise in its tile. off: how far it has come toward us, aside: how far it has moved left, much: size of the chips. */
function curtain(g, w, look, [x, y, z], { ink, big }, { off = 0, aside = 0, much = 1, a = 1 }) {
  if (much < 0.02 || a < 0.01) return;
  upright(g, w, [x - W / 2 - aside, y - 1 - off, z + H], (c) => { for (const under of [1, 0]) for (let i = 0; i < N; i++) { const loose = off + aside, s = (0.3 + 0.62 * big[i]) * Q * much, X = ((i % COLS) + 0.5) * Q - loose * 0.05 * (hash(i, 5) - 0.3), Y = (Math.floor(i / COLS) + 0.5) * Q + loose * 0.05 * (hash(i, 6) - 0.4); c.globalAlpha = under ? 0.5 * a * clamp(off / 20) : a; c.fillStyle = under ? look.shadow : ink[i]; c.fillRect(X - s / 2 + under * 1.3, Y - s / 2 + under * 1.8, s, s); } c.globalAlpha = 1; });
}
const cam = (yaw, pitch, tall) => ({ yaw: tall ? yaw * 0.62 : yaw, pitch: tall ? pitch * 1.3 : pitch }), V = (g, s, tall) => space(g ?? { look }, cam(s.yaw, s.pitch, tall)), GAP = 190, FAN = 7;
const view = (yaw, pitch, wide, tall, grow = 0, room = 0) => ({ frame: fit(cam(yaw, pitch), wide, grow), tall: fit(cam(yaw, pitch, true), tall, room) });
const box = (x, y, z = 0) => corners([x - W / 2, y, z], [x + W / 2, y, z + H]);
const FARTHEST = (tall) => (tall ? 400 : 560), rail = (T, tall) => (1 - T) * FARTHEST(tall);
/** Time and static while a button runs, or where the reader left them. */
const now = (s, env) => { const hit = [["peaks", 1], ["moon", 22], ["cat", 27]].map(([k, v]) => [env?.since?.[k] ?? Infinity, v]).sort((a, b) => a[0] - b[0])[0]; return env?.hands && Number.isFinite(hit[0]) ? [smooth(clamp(hit[0] / 5)), hit[1]] : [s.T, [JUG, 1, 22, 27].reduce((a, b) => (Math.abs(b - s.seed) < Math.abs(a - s.seed) ? b : a))]; };
/** Where the four other pictures stand: beside the jug, or around it on a phone. */
const seats = (tall) => (tall ? [[1, W + 40, 0, 0], [22, 0, 0, H + 46], [27, W + 40, 0, H + 46]] : [[1, -W - 40, 0, 0], [22, W + 40, 0, 0], [23, 2 * W + 80, 0, 0], [27, -2 * W - 80, 0, 0]]);

export default {
  ask: "How does a machine turn static into a picture nobody took?",
  opening: { yaw: 0, pitch: 8, boat: 0, n: 0, fan: 0, land: 0, split: 0, T: 0, peek: 0, off: 0, others: 0, row: 0, rails: 0, track: 0, seed: JUG },
  title: { set: { yaw: 40, pitch: 16, row: 1, rails: 1, T: 1 }, ...view(40, 16, [...box(0, 0), ...box(0, GAP * 5.4)], [...box(0, 0), ...box(0, GAP * 4.2)], [0, -10, 16, 40], [-40, 0, 6, 10]), at: "bl", room: [0.16, 0.09, 1, 0.99] },
  beats: [
    { say: "Take a picture and scatter noise on it: nudge the color of every tile a little, up or down, by chance.", at: "r", set: { boat: 1, yaw: 24, pitch: 10, land: 0.52, n: 0.1 }, ...view(24, 10, [...box(0, 0), ...box(0, -330)], [...box(0, 0), ...box(0, -230)]) },
    { say: "Do it again and again, until nothing of the boat is left.", at: "bl", set: { boat: 1, yaw: 40, pitch: 16, fan: 1, rails: 1 }, ...view(40, 16, [...box(0, 0), ...box(0, GAP * 6)], [...box(0, 0), ...box(0, GAP * 4.6)], 10, [-30, 0, 0, 0]) },
    { say: "A model gets millions of pictures spoiled like this one, and has to point out the noise in each. We put the noise there, so every answer can be marked.", at: "l", set: { boat: 1, n: 0.42, split: 1, yaw: -16, pitch: 6 }, ...view(-16, 6, [[-W * 0.56, 0, H * 0.96], [W * 1.42, 0, H * 0.04]], [[-W * 0.1, 0, H], [W * 1.12, 0, -30]]) },
    { say: "Now hand it pure static. It points out noise all the same.", size: "l", at: "bl", room: [0, 0, 1, 0.79], set: { off: 0.3, yaw: 14, pitch: 6 }, ...view(14, 6, [[-W * 0.6, 0, H * 0.47], [W * 0.46, 0, -14]], [[-W * 0.5, 0, H * 0.95], [W * 0.35, 0, H * 0.2]]) },
    { say: "Take off all of that at once and a smear is left. It is a mix of every picture this static could still become.", at: "r", set: { peek: 1, off: 1, yaw: 14, pitch: 6 }, ...view(14, 6, box(0, 0), box(0, 0), [60, 24, 0, 30], 14) },
    { say: "So take off only a little, and ask again. By chance the static leans toward one picture, and every pass makes it lean further.", at: "r", set: { T: 0.64, yaw: 26, pitch: 8 }, ...view(26, 8, [[-W * 0.5, 0, H * 0.99], [W * 0.56, 0, H * 0.3]], box(0, 0)) },
    { say: "Pass after pass, fewer pictures still fit. At the end one is left.", at: "l", set: { T: 1, yaw: -14, pitch: 6 }, ...view(-14, 6, [[-W * 0.55, 0, H * 1.02], [W * 0.55, 0, H * 0.02]], box(0, 0), 0, 8) },
    { say: "Other static ends as another picture. None of them was hiding in the noise. The model has learned what pictures look like, and each pass pulls the static a little closer to that.", at: "bl", set: { T: 1, others: 1, yaw: 0, pitch: 6 }, ...view(0, 6, [...box(-1.3 * W, 0), ...box(1.3 * W, 0)], [...box(0, 0), ...box(W + 40, 0, H + 46)], [0, 24, 0, 24], 16) },
  ],
  play: { say: "Pull the pane along its rails and stop where you first know what it will be. Then try new static.", at: "bl", set: { T: 0.62, rails: 1, row: 0, others: 0, yaw: 40, pitch: 14, track: 1 }, ...view(40, 14, [...box(0, 0, -34), ...box(0, FARTHEST())], [...box(0, 0, -40), ...box(0, FARTHEST(true))], 2, 4) },
  handles: [{ key: "T", min: 0, max: 1, label: "How far the static has come", from: 9, value: (s, env) => `${Math.round(now(s, env)[0] * STEPS)} of ${STEPS} passes done`, at: (s, env) => V(null, s, env?.tall).p([0, rail(now(s, env)[0], env?.tall), -11]), drag: (p, s, env) => { const w = V(null, s, env?.tall), a = w.p([0, 0, -11]), b = w.p([0, FARTHEST(env?.tall), -11]), d = [b[0] - a[0], b[1] - a[1]]; return clamp(1 - ((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2)); } }],
  buttons: [["peaks", "New static", 1], ["moon", "Another", 22], ["cat", "One more", 27]].map(([name, label, seed]) => ({ name, label, from: 9, lasts: 5, set: { seed, T: 1 } })),
  thumb: 7, strip: [2, 5, 6, 8],
  draw(g, s, env) {
    const w = V(g, s, env.tall), look = env.look, track = clamp(s.track), [T, seed] = now(s, env), y0 = lerp(0, rail(T, env.tall), track);
    // two brass rails for the panes to walk along
    if (s.rails > 0.01) { for (const k of [-1, 1]) w.box({ at: [k * W * 0.32, -80 + 1260 * s.rails * 0.5, -26], size: [12, 1260 * s.rails, 10], color: shade(look.brass, -0.25), alpha: clamp(s.rails * 6), layer: -1 }); w.done(); }
    // the title: one run, seven stops, the oldest at the back. On the second screen the same row shows the boat being spoiled
    for (let i = FAN - 1; i >= 1; i--) {
      const k = i / (FAN - 1), stop = [1, 0.83, 0.7, 0.585, 0.47, 0.34, 0][i];
      if (s.row > 0.01) pane(g, w, look, [(760 + 740 * s.row + 520 * s.land) * smooth(s.boat), GAP * i * smooth(s.row), 0], at(JUG, stop), clamp(s.row * 5));
      if (s.fan > 0.01) pane(g, w, look, [(smooth(s.boat) - 1) * 760, GAP * i * phase(s.fan, 0.1 * (1 - k), 0.7 + 0.3 * k), 0], spoiled([0, 0.05, 0.14, 0.3, 0.52, 0.78, 1][i]), clamp(s.fan * 8));
    }
    // the four other pictures come in from the sides, still turning from static into what they are
    if (s.others > 0.01) seats(env.tall).forEach(([other, x, y, z], i) => { const u = phase(s.others, i * 0.06, 0.62 + i * 0.06); pane(g, w, look, [x + (1 - u) * 1700 * Math.sign(x || -1), y, z], at(other, clamp(phase(s.others, 0.15, 0.97) * 1.02))); });
    // the boat comes from the left and leaves that way. The pane we follow makes room for it on the right
    const b = smooth(s.boat), go = 760 + 740 * s.row + 520 * s.land, foot = [b * go, y0, 0], other = [(b - 1) * go, 0, 0], landed = phase(s.land, 0.9, 1);
    if (b > 0.001) {
      pane(g, w, look, other, spoiled(s.land > 0 || s.fan > 0 ? s.n * landed : s.n * (1 - 0.94 * s.split)));
      if (s.land > 0.01 && s.land < 0.999) curtain(g, w, look, other, dust("boat"), { off: (1 - s.land) * 520, aside: (1 - s.land) * 90, much: 0.62 * clamp(s.land * 5) * (1 - landed) });
      if (s.split > 0.01) curtain(g, w, look, other, dust("boat"), { off: 30 * Math.sin(Math.PI * clamp(s.split)), aside: -s.split * (W + 26), much: 0.95 * clamp(s.split * 6) });
    }
    if (b < 0.999) {
      if (s.others > 0.01 && !env.tall) { w.box({ at: [0, 10, -34 - 420 * (1 - smooth(s.others))], size: [2600, 90, 18], color: mix(look.plum, look.night, 0.5), layer: -1 }); w.done(); }
      pane(g, w, look, foot, at(seed, T, s.peek));
      if (s.off > 0.01) curtain(g, w, look, foot, dust(seed), { off: 170 * easeOut(s.off), aside: s.off ** 2 * 640, much: 0.95 * clamp(s.off * 7) * (1 - phase(s.off, 0.85, 1)) });
    }
    // while it runs, every few passes one thin curtain of noise leaves the pane
    if (b < 0.01 && s.off < 0.01 && T > 0.02 && T < 0.985 && s.others < 0.01) { const f = (T * 7) % 1, share = 1 - T; curtain(g, w, look, foot, dust(seed), { off: 30 + 210 * f, aside: 330 * f * f, much: 0.85 * Math.sin(Math.PI * f) * lerp(0.45, 1, share) }); }
  },
  notes: {
    answer: "A model learns from millions of pictures that were spoiled with noise on purpose, until it can point out the noise in any of them. Then it is given pure static. It points out noise, a little is taken away, and it looks again. After many passes only something that looks like a picture is left. This is called diffusion.",
    meet: [
      ["Image makers", "Stable Diffusion, released in 2022, starts from static each time. Ask twice with the same words and you usually get two different pictures, because the static was different."],
      ["Words as a guide", "When you type a request, the words go in with the static at every pass, and pull each guess toward pictures that fit them."],
      ["A drop of ink", "The name comes from physics. Ink in water drifts apart until the water is one even color. The 2015 paper behind this idea learned to run that backward."],
      ["New proteins", "The same steps shape more than pictures. RFdiffusion, from 2023, starts with pieces scattered at random and ends with the backbone of a new protein."],
    ],
    number: ["1,000", "Passes from static to picture in the 2020 paper that made the method work well. Many models now need a few dozen, and some need fewer than five."],
    wrong: ["It cuts up stored pictures and pastes the pieces together.", "It starts from random static and holds no library to cut from. It can still come very close to a picture it was shown many times. The tiny model drawn on this page knows only 25 pictures, so it always does."],
    about: { name: "Diffusion model", wiki: "https://en.wikipedia.org/wiki/Diffusion_model" }, see: ["photography/noise", "cooking/convection", "ai/latent-space", "ai/loss"],
  },
};
