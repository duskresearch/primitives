// A cat in 28 by 26 tiles, each tile a number from 0 to 9. A brass window three tiles wide slides over it: the sum of the side that adds, less the side that takes away.
// Every sum is a tower on the next board, which is one tile smaller all round, because the window has to fit. Sums below zero stay down.
// A second window does the same over the first answers. All of it is worked out here from the tiles. Nothing is placed by hand.
import { space } from "../../engine/solid.mjs";
import { clamp, lerp, phase, range, smooth } from "../../engine/math.mjs";
import { mix, shade, unlab } from "../../engine/color.mjs";
import look from "./look.mjs";
import { convolve, light, strand } from "./parts.mjs";
import { cat, tiles } from "./_pictures.mjs";
import { fit, onto } from "./_fit.mjs";

const T = 20, C = 28, R = 26, HIGH = 4.4, FLAT = 5, W = C * T, D = R * T;
const pic = tiles(cat({ tilt: 0.07 }), C, R, [-1.45, -1.55, 2.9, 2.69]), num = pic.lab.map((c) => Math.round(light(c) * 9));
const GX = convolve(num, C, R, [[-1, 0, 1], [-1, 0, 1], [-1, 0, 1]]), GY = convolve(num, C, R, [[-1, -1, -1], [0, 0, 0], [1, 1, 1]]), cw = GX.cols;
// the second window: left edges on its left, right edges on its right, nothing in the row above. An answer has to pass 22 to count
const EAR = (() => { const a = convolve(GX.v.map((q) => Math.max(0, q)), cw, GX.rows, [[-1, -1, -1], [1, 0, -1], [1, 0, -1]]), b = convolve(GX.v.map((q) => Math.max(0, -q)), cw, GX.rows, [[-1, -1, -1], [-1, 0, 1], [-1, 0, 1]]); return { ...a, v: a.v.map((q, i) => Math.max(0, q + b.v[i] - 22)) }; })();
/** What the window finds with its middle on tile c, r, when light is on the side th (0 right, 90 down). Slides smoothly between tiles. */
const at1 = (G, c, r) => { const x = clamp(c - 1, 0, cw - 1.001), y = clamp(r - 1, 0, GX.rows - 1.001), i = Math.floor(x), j = Math.floor(y), q = (a, b) => G.v[b * cw + a]; return lerp(lerp(q(i, j), q(i + 1, j), x - i), lerp(q(i, j + 1), q(i + 1, j + 1), x - i), y - j); };
const rad = (d) => (d * Math.PI) / 180, sum = (s) => Math.cos(rad(s.th)) * at1(GX, s.wc, s.wr) + Math.sin(rad(s.th)) * at1(GY, s.wc, s.wr);

const wall = (c) => [c, shade(c, -0.34), shade(c, -0.58)], bed = mix(look.plum, look.night, 0.66);
const INK = pic.lab.map((c, i) => wall(unlab([c[0] + ((i * 37) % 11) * 0.0016 - 0.008, c[1], c[2]])));
const ladder = (color) => range(30, (i) => wall(i < 1 ? bed : mix(shade(color, -0.5), shade(color, 0.16), smooth(clamp(0.12 + i / 21)))));
const GREEN = ladder(look.celadon), ROSE = ladder(look.rose), GOLD = range(30, (i) => wall(i < 1 ? bed : mix(shade(look.spark, -0.35), look.spark, clamp(i / 12))));

const eye = (tall, tip = 0) => ({ yaw: tall ? -14 : -26, pitch: (tall ? 60 : 50) + tip });
/** The middle of board i. They stand in a row, or one below the other on a phone. */
const far = { by: 0 }, mid = (i, tall) => { const k = i + (i === 2 ? far.by : 0); return tall ? [0, -k * (D + 84)] : [k * (W + 84), 0]; };
const spot = (i, tall, c, r, z = 0) => { const [x, y] = mid(i, tall); return [x + (c - C / 2 + 0.5) * T, y - (r - R / 2 + 0.5) * T, z]; };
/** A frame around tiles c0 to c1 and r0 to r1 of one or more boards: [board, c0, r0, c1, r1, height]. */
const see = (tall, tip, list, grow = 0) => fit(eye(tall, tip), list.flatMap(([i, a, b, c, d, z = 0]) => [[a, b], [c, b], [a, d], [c, d]].flatMap(([x, y]) => [spot(i, tall, x, y, 0), spot(i, tall, x, y, z)])), grow);
const all = (i, z = 40) => [i, -1, -1, C, R, z];
const V = (g, s, env) => space(g ?? { look }, eye(env?.tall, s.tip));

/** One board of tiles. high(c, r) is how tall, ink(c, r) gives [top, front, right]. Far tiles first. */
function field(g, w, look, i, n, high, ink) {
  const tall = g.env.tall, o = w.p(spot(i, tall, 0, 0)), a = w.p(spot(i, tall, 1, 0)), b = w.p(spot(i, tall, 0, 1)), z = w.p(spot(i, tall, 0, 0, 1))[1] - o[1], ax = a[0] - o[0], ay = a[1] - o[1], bx = b[0] - o[0], by = b[1] - o[1], [X0, Y0, X1, Y1] = g.env.view, x = g.ctx;
  const m = w.p([...mid(i, tall), 0]); if (Math.abs(m[0] - (X0 + X1) / 2) > (X1 - X0) / 2 + 520 || Math.abs(m[1] - (Y0 + Y1) / 2) > (Y1 - Y0) / 2 + 460) return;
  w.box({ at: [...mid(i, tall), -20], size: [W + 26, D + 26, 20], color: mix(look.plum, look.night, 0.5), edge: look.edge }); w.done();
  const k = 0.475, near = T / g.px > 15, cut = (p) => { x.beginPath(); x.moveTo(p[0], p[1]); for (let q = 2; q < p.length; q += 2) x.lineTo(p[q], p[q + 1]); x.closePath(); x.fill(); };
  for (let r = n; r < R - n; r++) for (let c = n; c < C - n; c++) {
    const px = o[0] + ax * c + bx * r, py = o[1] + ay * c + by * r, h = high(c, r), zt = z * h; if (px < X0 - T || px > X1 + T || py < Y0 - T || py + zt > Y1 + T) continue;
    const [top, front, right] = ink(c, r, h), A = [px - (ax + bx) * k, py - (ay + by) * k], B = [px + (ax - bx) * k, py + (ay - by) * k], E = [px + (ax + bx) * k, py + (ay + by) * k], F = [px + (bx - ax) * k, py + (by - ay) * k];
    x.fillStyle = front; cut([F[0], F[1], E[0], E[1], E[0], E[1] + zt, F[0], F[1] + zt]);
    x.fillStyle = right; cut([E[0], E[1], B[0], B[1], B[0], B[1] + zt, E[0], E[1] + zt]);
    x.fillStyle = top; cut([A[0], A[1] + zt, B[0], B[1] + zt, E[0], E[1] + zt, F[0], F[1] + zt]);
    if (near || h > 9) { x.globalAlpha = 0.34; x.strokeStyle = look.flare; x.lineWidth = g.px; x.beginPath(); x.moveTo(F[0], F[1] + zt); x.lineTo(A[0], A[1] + zt); x.lineTo(B[0], B[1] + zt); x.stroke(); x.globalAlpha = 1; }
  }
}
/** The brass window: three tiles wide, in a ring. pane(q, a, b) paints in pane a, b with 0, 0 as its middle. th: where the pointer on the ring stands. */
function frame(g, w, look, [x, y, z], pane, { th, stem = 0, shade: dark = 1 } = {}) {
  const q = 1.5 * T, o = q + 8.5, n = range(48, (i) => (i / 48) * Math.PI * 2);
  g.with({ alpha: 0.42 * dark }, () => g.poly([n.map((a) => w.p([x + 7 + 60 * Math.cos(a), y - 5 + 60 * Math.sin(a), FLAT])), n.map((a) => w.p([x + 7 + 53 * Math.cos(a), y - 5 + 53 * Math.sin(a), FLAT])).reverse()], { fill: look.shadow, rule: "evenodd" }));
  w.decal([x, y, z + 2], [1, 0, 0], [0, -1, 0], () => range(9, (i) => { const a = i % 3, b = Math.floor(i / 3); g.with({ at: [(a - 1) * T, (b - 1) * T] }, () => pane(a, b)); }), { layer: 1 });
  w.cylinder({ at: [x, y, z], r: 60, inner: 54.5, h: 5, color: look.brass, gloss: 0.5, layer: 2 });
  w.extrude({ shape: [[x - o, y - o], [x + o, y - o], [x + o, y + o], [x - o, y + o]], holes: [[[x - q, y - q], [x + q, y - q], [x + q, y + q], [x - q, y + q]]], at: [0, 0, z], h: 7, color: look.brass, gloss: 0.4, layer: 3 });
  if (stem) { w.cylinder({ at: [x, y - 60, z + 3], r: 4, h: 34, turn: [["x", 90]], color: look.brass, layer: 3.2 }); w.sphere({ at: [x, y - 60 - 40, z + 3], r: 10, color: look.bone, layer: 3.4 }); }
  if (th != null) w.sphere({ at: [x + 57 * Math.cos(rad(th)), y - 57 * Math.sin(rad(th)), z + 6], r: 7, color: look.bone, layer: 4 });
  w.done();
}
const sign = (g, look, at, k, r, a = 1) => { const n = Math.min(1, Math.abs(k)) * r, o = { stroke: look.ink, thick: 1.9, cap: "round", alpha: a }; if (n < 0.4) return; g.line([[at[0] - n, at[1]], [at[0] + n, at[1]]], o); if (k > 0) g.line([[at[0], at[1] - n], [at[0], at[1] + n]], o); };
const knob = (s, env, th) => { const [x, y] = spot(0, env?.tall, s.wc, s.wr); return th == null ? [x, y - 100, 10] : [x + 57 * Math.cos(rad(th)), y - 57 * Math.sin(rad(th)), 13]; };

export default {
  ask: "How does a computer find a cat in a picture that is only numbers?",
  opening: { tip: 0, win: 1, wc: 5, wr: 5, th: 0, trace: 1, fill: 0, mir: 0, free: 0, low: 1, two: 0, vc: 7, vr: 3, ears: 0, sum: 1, tell: 0 },
  frame: see(false, 0, [all(0), all(1, 90)]), tall: see(true, 0, [all(0), all(1, 60)]),
  title: { set: { fill: 1, mir: 1, sum: 0 }, frame: see(false, 0, [[0, -1, -1, C, R, 30], [1, -1, -1, C, R, 60]], [0, 30, -60, -40]), tall: see(true, 0, [[0, -1, -1, C, R], [1, -1, -1, C, 14, 60]]), at: "bl", room: [0.09, 0.05, 1.05, 0.93] },
  beats: [
    { say: "Every tile of a picture reaches the computer as a number. Bright tiles are high and dark tiles are low.", at: "l", set: { win: 0, tip: 14, trace: 0, sum: 0 }, frame: see(false, 14, [[0, -0.6, 1, 14, 9]]), tall: see(true, 14, [[0, -0.6, 0, 11, 12]]) },
    { say: "A small brass window slides over the tiles. It adds up the three on its right and takes away the three on its left. Here both sides match, so the answer is 0.", at: "l", set: { wc: 2, tip: 14, trace: 0 }, frame: see(false, 14, [[0, -0.6, 1.6, 10, 8]]), tall: see(true, 14, [[0, -0.8, 0, 8.6, 10]]) },
    { say: "At the ear the right side is bright and the left side is dark. The answer jumps to 20, and a second board keeps it as a tower.", at: "bl", set: {}, frame: see(false, 0, [[0, 2, 0, 12, 8, 60], [1, 0, 0, 12, 10, 100]], [40, 60, 40, 0]), tall: see(true, 0, [[0, -1, 1, 16, 12], [1, -1, 0, 16, 9, 90]]) },
    { say: "Stop at every tile and write down every answer. Towers rise along each edge that has light on its right.", at: "r", set: { fill: 1, tip: -14, sum: 0 }, frame: see(false, -14, [[1, -1, 0, C, R, 60]], [0, 0, 36, -40]), tall: see(true, -16, [[1, 0, 1, 21, 25, 80]]) },
    { say: "Turn the pattern around and the same window finds the edges with light on their left. They stand in pink.", at: "tr", set: { fill: 1, mir: 1, th: 180, wc: 23, sum: 0 }, frame: see(false, 0, [[0, 6, -1, C, R - 5, 40], [1, -1, -1, C, R, 90]]), tall: see(true, 0, [all(0), all(1, 60)]) },
    { say: "Now a second window slides over those answers. It wants a green edge on its left, a pink edge on its right and nothing above.", at: "bl", set: { fill: 1, mir: 1, th: 180, wc: 23, win: 0, sum: 0, low: 0.3, two: 1, tip: 14 }, frame: see(false, 14, [[1, 0, -1, 19, 10]]), tall: see(true, 14, [[1, -1, -1, 13, 13]]) },
    { say: "Only two spots light up, the tips of the two ears.", size: "l", at: "tr", room: [-0.03, 0.18, 0.93, 1.04], tallRoom: [0, 0.2, 1, 1], set: { fill: 1, mir: 1, th: 180, wc: 23, win: 0, sum: 0, low: 0.3, two: 1, ears: 1, tip: -10 }, frame: see(false, -10, [[2, -1, -1, C, 18, 90]]), tall: see(true, -10, [[2, -1, -1, C, 20, 100]], [0, 60, 0, 0]) },
    { say: "Each window does one small sum and knows nothing about cats. But stacked up, tiles make edges and edges make ears. A few boards further on, ears and eyes make a cat.", at: "bl", set: { fill: 1, mir: 1, th: 180, wc: 23, sum: 0, two: 1, ears: 1, low: 0.6 }, frame: see(false, 0, [all(0, 30), all(1, 60), all(2, 80)]), tall: see(true, 0, [all(0), all(1, 40), all(2, 40)]) },
  ],
  play: { say: "Slide the window by its handle and turn the pointer on its ring. The highest answer hidden in this picture is 22. Find it.", at: "bl", set: { fill: 1, free: 1, th: 40, wc: 5, wr: 8, mir: 0, two: 0, ears: 0, low: 1, sum: 0, tell: 1, tip: 0, win: 1 }, frame: see(false, 0, [all(0, 40), all(1, 90)]), tall: see(true, 0, [all(0), all(1, 60)]) },
  handles: [
    { key: "wc", keys: ["wc", "wr"], min: 1, max: C - 2, ranges: { wc: [1, C - 2], wr: [1, R - 2] }, label: ["Where the window is, from left to right", "Where the window is, from bottom to top"], from: 9, value: (s) => `Column ${Math.round(s.wc) + 1}, row ${Math.round(s.wr) + 1}. The answer is ${Math.round(sum(s))}`, at: (s, env) => V(null, s, env).p(knob(s, env)), drag: (p, s, env) => { const [x, y] = onto(V(null, s, env), p, 10), [a, b] = spot(0, env.tall, 0, 0); return { wc: clamp((x - a) / T, 1, C - 2), wr: clamp((b - y - 100) / T, 1, R - 2) }; } },
    { key: "th", min: 0, max: 360, label: "The side the window wants light on, in degrees", from: 9, value: (s) => `Light wanted at ${Math.round(s.th)} degrees. The answer is ${Math.round(sum(s))}`, at: (s, env) => V(null, s, env).p(knob(s, env, s.th)), drag: (p, s, env) => { const [x, y] = onto(V(null, s, env), p, 13), [a, b] = spot(0, env.tall, s.wc, s.wr); return ((Math.atan2(b - y, x - a) * 180) / Math.PI + 360) % 360; } },
  ],
  thumb: 0,
  draw(g, s, env) {
    far.by = 1.6 * (1 - smooth(s.two)); const { tall } = env, w = V(g, s, env), look = env.look, zoom = T / env.px, rise = Math.max(900, ((env.view[3] - env.view[1]) * 1.25) / Math.cos(rad(eye(tall, s.tip).pitch))), lift = (1 - smooth(s.win)) * rise, cos = Math.cos(rad(s.th * s.free)), sin = Math.sin(rad(s.th * s.free)), here = [Math.round(s.wc), Math.round(s.wr)], total = sum(s);
    // the picture, and its numbers when we are close enough to read them
    field(g, w, look, 0, 0, () => FLAT, (c, r) => INK[r * C + c]);
    const read = smooth(clamp((zoom - 21) / 9)); if (read > 0.01) { w.decal(spot(0, tall, 0, 0, FLAT), [1, 0, 0], [0, -1, 0], () => num.forEach((n, i) => { const c = i % C, r = Math.floor(i / C), p = w.p(spot(0, tall, c, r)), v = env.view; if (p[0] > v[0] - T && p[0] < v[2] + T && p[1] > v[1] - T && p[1] < v[3] + T) g.type(String(n), [c * T, r * T + 0.6], 11.5, { fill: pic.lab[i][0] > 0.5 ? look.edge : look.bone, alpha: read * (pic.lab[i][0] > 0.5 ? 0.86 : 0.72) }); })); w.done(); }
    // the answers of the first window: green for edges with light on the right, pink for light on the left
    const val = (c, r) => { const i = (r - 1) * cw + c - 1; return cos * GX.v[i] + sin * GY.v[i]; }, row = Math.round(s.wr);
    const up = (c, r) => Math.max(phase(s.fill, Math.abs(r - 5) * 0.034, Math.abs(r - 5) * 0.034 + 0.3), r === row && s.free < 0.01 ? s.trace * clamp(s.wc - c + 0.9) : 0);
    const deck = (c, r) => { const v = val(c, r); return v >= 0 ? v * up(c, r) : -v * phase(s.mir, Math.abs(c - 23) * 0.024, Math.abs(c - 23) * 0.024 + 0.4); }, onPicture = s.win > 0.5;
    field(g, w, look, 1, 1, (c, r) => 2 + deck(c, r) * HIGH * s.low, (c, r, h) => { const n = clamp(Math.round((h - 2) / HIGH / s.low), 0, 29); return onPicture && c === here[0] && r === here[1] && s.trace > 0.5 ? GOLD[Math.max(6, n)] : val(c, r) >= 0 ? GREEN[n] : ROSE[n]; });
    // the second window, and the board it fills
    if (s.two > 0.01) {
      const [x, y] = spot(1, tall, s.vc, s.vr), z = 24 + (1 - smooth(s.two)) * rise, K = [["-", "-", "-"], ["g", "", "p"], ["g", "", "p"]];
      frame(g, w, look, [x, y, z], (a, b) => { const k = K[b][a]; if (!k) return; g.rect(-T / 2, -T / 2, T, T, { fill: k === "g" ? look.celadon : k === "p" ? look.rose : look.night, alpha: k === "-" ? 0.5 : 0.42 }); g.circle([-5.5, -5.5], 4.2, { fill: look.edge, alpha: 0.85 }); sign(g, look, [-5.5, -5.5], k === "-" ? -1 : 1, 3); }, { shade: s.two });
    }
    if (s.two > 0.01) field(g, w, look, 2, 2, (c, r) => 2 + EAR.v[(r - 2) * EAR.cols + c - 2] * phase(s.ears, c > 14 ? 0.35 : 0, c > 14 ? 1 : 0.7) * HIGH, (c, r, h) => GOLD[clamp(Math.round((h - 2) / HIGH), 0, 29)]);
    if (s.ears > 0.01) for (const [c, r] of [[7, 2.6], [22, 3.6]]) { const p = w.p(spot(2, tall, c, r, 50)); g.glow(p, 150, look.spark, 0.34 * smooth(s.ears)); }
    if (s.two > 0.6 && s.ears > 0.01) strand(g, look, w.p(spot(1, tall, s.vc, s.vr, 30)), w.p(spot(2, tall, s.vc, s.vr, 2 + EAR.v[(s.vr - 2) * EAR.cols + s.vc - 2] * HIGH * smooth(s.ears))), 0.45, { grow: phase(s.ears, 0, 0.6), rise: 0.3 });
    // the first window on the picture, and the thread that carries its answer across
    if (s.win > 0.01) {
      const [x, y] = spot(0, tall, s.wc, s.wr), k = (a, b) => Math.cos(rad(s.th)) * (a - 1) + Math.sin(rad(s.th)) * (b - 1), on = s.trace * phase(s.win, 0.7, 1), v = Math.max(0, total), top = w.p(spot(1, tall, s.wc, s.wr, 4 + v * HIGH * s.low));
      if (on > 0.01) strand(g, look, w.p([x, y, 7 + lift]), top, clamp(v / 27) * 0.6, { grow: on, rise: 0.3 });
      frame(g, w, look, [x, y, 7 + lift], (a, b) => { const q = k(a, b); if (Math.abs(q) < 0.04) return; g.rect(-T / 2, -T / 2, T, T, { fill: q > 0 ? look.celadon : look.night, alpha: (q > 0 ? 0.3 : 0.5) * Math.min(1, Math.abs(q)) }); g.circle([-5.8, -5.8], 3.9 * Math.min(1, Math.abs(q)), { fill: look.edge, alpha: 0.85 }); sign(g, look, [-5.8, -5.8], q, 2.5); }, { th: s.th, stem: 1, shade: smooth(s.win) });
      const told = s.tell * phase(s.win, 0.7, 1); if (told > 0.01) { const n = Math.round(total); g.label(n < 0 ? `\u2212${-n}` : String(n), [top[0] + 16 * env.px, top[1] - 14 * env.px], { size: tall ? 21 : 26, bold: true, anchor: "start", color: look.spark, halo: look.ground, alpha: told }); }
      const seen = s.sum * phase(s.win, 0.7, 1); if (seen > 0.3) {
        const col = (d) => [-1, 0, 1].reduce((t, e) => t + num[clamp(here[1] + e, 0, R - 1) * C + clamp(here[0] + d, 0, C - 1)], 0), a = smooth((seen - 0.3) / 0.7), p = w.p(tall ? [x - 26, y + 64, 7] : [x - 63, y + 33, 7]), o = { size: tall ? 17 : 22, bold: true, anchor: "end", color: look.spark, halo: look.ground, alpha: a };
        g.label(`${col(1)}  \u2212  ${col(-1)}  =  ${col(1) - col(-1)}`, [p[0], p[1] - (tall ? 16 : 6) * env.px], o); if (v > 1 && on > 0.01) g.label(String(col(1) - col(-1)), [top[0] + 18 * env.px, top[1] + 2 * env.px], { ...o, anchor: "start", alpha: a * phase(on, 0.9, 1) });
      }
    }
  },
  notes: {
    answer: "One way is to slide a small window, often nine numbers, over the picture. At each stop the computer multiplies the tiles by those numbers and adds them up. A large answer means the pattern is there. The answers form a new picture of edges. More windows slide over that and find ears, then a cat. This sliding sum is called convolution.",
    meet: [
      ["Reading checks", "In the 1990s a network of sliding windows built by Yann LeCun's group at Bell Labs read the handwritten amounts on bank checks."],
      ["Phone cameras", "The blur, sharpen and edge filters in photo apps are the same sum, with the numbers chosen by a person."],
      ["A cat's brain", "In 1959 David Hubel and Torsten Wiesel reported brain cells in cats that answer to edges at one slant. The idea of small edge finders in layers comes from there."],
      ["Hospital scans", "Networks of this kind mark spots on X-rays and eye scans for a doctor to look at again."],
    ],
    number: ["9", "Numbers in a common window, three by three. It uses the same nine at every stop, so it can find an ear anywhere in the picture."],
    wrong: ["Programmers tell the computer what an ear looks like.", "Nobody writes the patterns. The numbers in each window start out random, and the network adjusts them after every batch of labeled pictures, more when its guess was further off."],
    about: { name: "Convolutional neural network", wiki: "https://en.wikipedia.org/wiki/Convolutional_neural_network" }, see: ["computing/neural-network", "design/vector-and-pixel", "perception/mach-bands", "ai/backpropagation"],
  },
};
