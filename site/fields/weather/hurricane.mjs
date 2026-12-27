// A hurricane from above, then with a slice taken out, then on a map of the storm it really was. The storm is 400 units (about 400 km) from
// middle to rim. In the slice, height is drawn about 13 times too tall. Every point of the slice goes through F, so it tilts with the storm.
import { add, along, clamp, hash, lerp, mod, perp, phase, polar, range, smooth, spread, TAU, through, unit, sub, wobble } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { cloud, heat, lift, parcel, string, tag, warm } from "./parts.mjs";
import { LAKES, LAND, STEPS, dateAt, gale, place, where, windAt } from "./_hurricane.mjs";

const R = 400, TALL = 205, OUT = 1.08, WALL = 0.155, CROSS = 0.36;
/** Wind at a distance q from the middle (1 is the rim), in km/h: 240 at the wall, falling off with the 0.6 power of distance, as measured in real storms. */
const speed = (q) => 240 * (WALL / q) ** 0.6;
/** One stream of air on its way in. tau runs evenly in time, so equal steps are longer where the air is faster. bend 0 runs straight in, 1 spirals. */
const E = 1.6, inward = (tau, from, bend) => { const q = (OUT ** E - clamp(tau) * (OUT ** E - WALL ** E)) ** (1 / E), u = Math.log(OUT / q) / CROSS; return [q, from - u * bend]; };
/** The slice: q outward, z up (0 the sea, 1 the top), on the right (1) or left (-1) face. */
const slice = ({ sq, cut }) => { const phi = lerp(Math.PI / 2, 0.2, cut), deep = TALL * Math.sqrt(Math.max(0, 1 - sq * sq)), F = (q, z, m = 1) => [m * q * R * Math.cos(phi), q * R * Math.sin(phi) * sq + deep * (1 - z)]; return { phi, deep, F }; };
/** The round trip of the parcel through the slice: in along the sea, up the wall, out along the top, and down far away. */
const LOOP = through([[1.02, 0.05], [0.72, 0.045], [0.42, 0.045], [0.23, 0.06], [0.152, 0.2], [0.152, 0.45], [0.182, 0.72], [0.27, 0.885], [0.46, 0.93], [0.74, 0.935], [0.98, 0.88], [1.08, 0.62]], 28), trip = (u) => along(LOOP, clamp(u)).p;
const cream = (look) => shade(look.cloud, 0.45);
/** How warm the parcel is at a height z in the slice: 28 degrees at the sea, then cooled by the climb. The storm is 14.5 km tall. */
const warmth = (z) => lift(14.5 * clamp((z - 0.06) / 0.94), 28, 25).T, kmh = (step) => Math.round((windAt(step) * 1.852) / 5) * 5, mph = (step) => Math.round((windAt(step) * 1.15078) / 5) * 5;

/** One tapered streak through a list of points, thin tail first, round at the head. */
function streak(g, Q, thick, o) {
  const n = Q.length - 1; if (Math.hypot(Q[n][0] - Q[0][0], Q[n][1] - Q[0][1]) < 1) return;
  const N = Q.map((p, i) => perp(unit(sub(Q[Math.min(n, i + 1)], Q[Math.max(0, i - 1)])))), h = Math.atan2(N[n][1], N[n][0]), side = N[n][0] * (Q[n][1] - Q[n - 1][1]) - N[n][1] * (Q[n][0] - Q[n - 1][0]) > 0 ? 1 : -1;
  g.poly([...Q.map((p, i) => add(p, N[i], (thick / 2) * (i / n) ** 0.7)), ...range(7, (k) => polar(thick / 2, h + (side * Math.PI * (k + 1)) / 8, Q[n])), ...[...Q].reverse().map((p, i) => add(p, N[n - i], (-thick / 2) * ((n - i) / n) ** 0.7))], o);
}
/** A body of cloud on the slice: [q, z] points, given a knobbly edge. */
const lumpy = (pts, seed, gap = 21) => {
  const P = through(pts.map(([q, z]) => [q * R, z * 188]), 12, true), area = P.reduce((s, p, i) => { const b = P[(i + 1) % P.length]; return s + p[0] * b[1] - b[0] * p[1]; }, 0), turn = area > 0 ? -1 : 1, out = [];
  let i = 0; while (i < P.length) { let j = i + 1, far = gap * (0.55 + 0.95 * hash(i, seed)); while (j < P.length && Math.hypot(P[j][0] - P[i][0], P[j][1] - P[i][1]) < far) j++; const a = P[i], b = P[j % P.length], n = perp(unit(sub(b, a))), L = Math.hypot(b[0] - a[0], b[1] - a[1]), flat = (a[1] < 21 && b[1] < 21) || (a[1] > 184 && b[1] > 184); for (let k = 0; k < 7; k++) { const h = flat ? 0 : 0.2 * L * Math.sin((k / 7) * Math.PI) ** 0.75 * turn, u = k / 7; out.push([(lerp(a[0], b[0], u) + n[0] * h) / R, Math.min(1, (lerp(a[1], b[1], u) + n[1] * h) / 188)]); } i = j; }
  return out; };
const WALLS = lumpy([[0.082, 0.1], [0.088, 0.4], [0.1, 0.72], [0.118, 1], [0.24, 1.0], [0.42, 1.0], [0.6, 0.995], [0.76, 0.975], [0.62, 0.93], [0.46, 0.87], [0.35, 0.78], [0.3, 0.62], [0.33, 0.4], [0.32, 0.15], [0.26, 0.1], [0.17, 0.1]], 1);
const BANDS = [[0.485, 74, 104, 3], [0.71, 62, 74, 6], [0.9, 48, 40, 9]];

export default {
  ask: "What feeds a hurricane, and why is it calm in the middle?",
  live: true, still: 1.4,
  // cut 0 looks straight down, 1 looks in from the side with a slice taken out: first the storm tilts, then it opens. words: where they lie on the screen, kept clear of water and wind.
  opening: { cut: 0, form: 1, bend: 1, streams: 0, ride: 0.93, trip: 0.3, warmth: 0, eye: 0, speeds: 0, map: 0, step: 20, size: 0.05, quiet: 0, top: 0, wx: 0.02, wy: 0.4, ww: 0.34, wh: 0.2 },
  frame: [-430, -380, 860, 760], tall: [-330, -400, 660, 800],
  title: { set: { cut: 1, trip: 0.44, streams: 0.6, size: 0.07, warmth: 0.6, eye: 1, ride: 0.64, top: 1, wy: 0.13, ww: 0.47, wh: 0.215 }, at: "tl", flood: "deep", frame: [-420, -172, 840, 480], room: [0.03, 0.31, 0.99, 1.07], tall: [-215, -170, 430, 450], tallRoom: [0, 0.31, 1, 1] },
  beats: [
    { say: "Over a warm sea, a crowd of storms sends air up into the sky. That leaves less air pressing down on the water there, so air from all around rushes in.", set: { form: 0, bend: 0, streams: 1, ride: 0.64, size: 0.078 }, frame: [-232, -222, 500, 444], tall: [-204, -270, 486, 540], tallRoom: [0, 0.07, 1, 0.8], flood: "deep", at: "l" },
    { say: "The Earth is turning, so nothing gets to run straight. Every stream is bent to its right, and together they begin to spin. South of the equator it all goes the other way.", set: { streams: 1, ride: 0.7, wx: 0.64, ww: 0.33 }, frame: [-430, -380, 860, 760], tall: [-330, -400, 660, 800], tallRoom: [0, 0.07, 1, 0.8], at: "r", flood: "deep" },
    { say: "Closer in, the circles are smaller and the air goes faster, like a skater pulling in her arms.", set: { streams: 1, ride: 0.93, speeds: 1, size: 0.09, quiet: 1 }, frame: [-150, -165, 456, 300], tall: [-170, -190, 300, 370], tallRoom: [0, 0.07, 1, 0.8], room: [0.38, 0.04, 1.02, 1], at: "l", flood: "deep" },
    { say: "Now it spins too fast to get any closer, so it climbs.", size: "l", set: { cut: 1, trip: 0.47, streams: 0.8, size: 0.06, eye: 0.35, top: 1, wy: 0.1, ww: 0.62, wh: 0.2 }, frame: [-420, -172, 840, 480], room: [0.03, 0.24, 0.99, 1.04], tall: [-215, -170, 430, 450], tallRoom: [0, 0.26, 1, 1], at: "tl", flood: "deep" },
    { say: "This ring of cloud is the eyewall, and warm sea is its fuel. Water evaporates into the wind, turns back to drops in the cloud and gives off heat, which lifts the air harder.", set: { cut: 1, trip: 0.365, streams: 1, warmth: 1, size: 0.15, wx: 0.48, wy: 0.8, ww: 0.6, wh: 0.3 }, frame: [16, 40, 260, 178], tall: [16, 14, 150, 216], tallRoom: [0, 0.07, 1, 0.78], at: "br", flood: "deep" },
    { say: "At the top most of the air spills out. A little sinks down the middle, warms and dries, and the clouds there melt away. Hardly any wind gets past the ring, and that calm hole is the eye.", set: { cut: 1, trip: 0.62, streams: 0.6, warmth: 0.4, eye: 1, quiet: 1 }, frame: [-116, -84, 232, 310], room: [0.42, 0.03, 1, 1], tall: [-92, -84, 216, 330], tallRoom: [0, 0.07, 1, 0.8], at: "l", flood: "deep" },
    { say: "Take away the warm sea and the storm starves. In August 2005 Hurricane Katrina crossed the Gulf, and its wind more than doubled. Over land, most of that wind was gone in a day.", set: { map: 1, trip: 0.62, step: 26 }, frame: [-900, -1080, 2280, 1580], tall: [-770, -1130, 1320, 1730], tallRoom: [0, 0.07, 1, 0.8], at: "bl", flood: "deep" },
  ],
  play: { say: "Drag the storm along its path. The yellow band is as wide as its wind was strong. Find the day it blew hardest, and the place where it first lost strength.", set: { map: 1, streams: 0, step: 15 }, frame: [-900, -1080, 2280, 1580], tall: [-520, -1100, 1880, 1900], tallRoom: [0, 0.07, 1, 0.8], at: "bl", flood: "deep" },
  handles: [{ key: "step", min: 0, max: 26, label: "The storm along its path, in steps of six hours", value: (s) => `${dateAt(s.step)}, wind ${kmh(s.step)} kilometers an hour, ${mph(s.step)} miles an hour`, from: 8, at: (s) => where(s.step) }],
  thumb: 0, strip: [2, 4, 6, 7],
  draw(g, s, env) {
    const { look, view, t, px } = env, VH = view[3] - view[1], VW = view[2] - view[0], hot = warm(look), white = cream(look), on = s.map;
    const u = on > 0 ? 1 : s.cut, sq = on > 0 ? lerp(0.4, 1, phase(on, 0.12, 0.5)) : lerp(1, 0.4, phase(u, 0, 0.66)), cut = on > 0 ? 1 - phase(on, 0, 0.32) : phase(u, 0.3, 1), { F, phi, deep } = slice({ sq, cut });
    const spin = t * 0.07, go = phase(on, 0.4, 1), step = on > 0 && on < 1 ? lerp(20, s.step, go) : s.step, wind0 = windAt(step), at = where(step), big = R * lerp(1, lerp(0.36, 0.86, clamp(wind0 / 150)), go);
    // nothing runs behind the words
    const box = env.tall ? [0, 0.05, 1, 0.19] : [s.wx, s.wy, s.ww, s.wh], hush = ([x, y]) => { const a = (x - view[0]) / VW, b = (y - view[1]) / VH, k = clamp(Math.max(box[0] - a, a - box[0] - box[2], (box[1] - b) * 0.7, (b - box[1] - box[3]) * 0.7) / 0.05); return env.tall ? lerp(1, k, s.top) : k; };
    const sea = mix(look.deep, look.sea, 0.42);
    // open water: long swells, engraved
    if (on < 1) for (const L of range(150, (i) => { const x = lerp(view[0] - 40, view[2], hash(i, 1)), y = lerp(view[1], view[3], hash(i, 2)), w = (10 + 26 * hash(i, 3)) * Math.min(1.6, VH / 600); return range(7, (k) => [x + (w * k) / 6 + 3 * Math.sin(t * 0.3 + i), y + w * 0.05 * Math.sin(k + t * 0.8 + i)]); })) { const a = 0.4 * (1 - on) * Math.min(hush(L[0]), hush(L[6])); if (a > 0.01) g.line(L, { stroke: shade(look.sea, 0.35), width: 1, alpha: a }); }
    if (on > 0) chart(g, look, { ...s, step }, env, big);

    // streams of air over the water, before the cloud is painted over them. Equal times, so the fast ones are long
    const flat = on > 0 ? 0 : 1 - phase(u, 0, 0.3), long = lerp(0.19, 0.1, s.form);
    const stream = (from, tau) => { const [q, a] = inward(tau, from, s.bend); return [q * R * Math.cos(a), q * R * Math.sin(a) * sq + deep]; };
    const streams = (alpha0, n = 14) => { for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) { const tau = mod(j / 3 + hash(i, 6) + t * 0.05, 1) * 1.1, from = (i / n) * TAU, Q = range(20, (k) => stream(from, tau - long * (1 - k / 19))); streak(g, Q, lerp(6.4, 4.6, s.form) * Math.min(1, Math.max(0.42, VH / 700)) * (sq < 0.9 ? 0.8 : 1), { fill: white, alpha: alpha0 * clamp((tau - 0.16 * (1 - s.form)) * 8) * clamp((1.1 - tau) * 9) * Math.min(hush(Q[0]), hush(Q[10]), hush(Q[19])) }); } };

    if (cut > 0.005) { // the floor of the slice: warm sea, and the air racing over it
      const far = 1500, wedge = [[0, 0], [far * Math.cos(phi), far * Math.sin(phi) * sq], [far, 2000], [-far, 2000], [-far * Math.cos(phi), far * Math.sin(phi) * sq]];
      g.with({ clip: wedge }, () => {
        g.ellipse([0, deep], R * 0.98, R * 0.98 * sq, { fill: g.radial([0, deep], R, [[0, alpha(mix(look.sea, look.sun, 0.26 * s.warmth), 1)], [0.35, alpha(mix(look.sea, look.sun, 0.12 * s.warmth), 0.9)], [1, alpha(look.sea, 0)]]) });
        for (const q of [0.3, 0.5, 0.72, 0.95]) g.ellipse([0, deep], q * R, q * R * sq, { stroke: shade(look.sea, 0.4), width: 0.9, alpha: 0.35 });
        if (s.streams > 0) streams(0.75 * s.streams * phase(cut, 0.3, 1), 16);
      });
      // the far wall of the eye, a funnel wider at the top
      const top = 0.118, low = 0.082, W = (u, k) => { const q = lerp(low, top, u); return [q * R * Math.cos(k), q * R * Math.sin(k) * sq + deep * (1 - u)]; }, a0 = -phi, a1 = -Math.PI + phi, arc = (u, a, b) => range(25, (i) => W(u, lerp(a, b, i / 24)));
      g.with({ alpha: phase(cut, 0, 0.12) }, () => { const shell = [...arc(1, phi, -Math.PI - phi), ...arc(0.06, -Math.PI - phi, phi)];
      g.poly(shell, { fill: g.linear([-top * R, 0], [top * R, 0], [[0, mix(look.storm, look.night, 0.34)], [0.45, mix(look.storm, look.cloud, 0.42)], [1, shade(look.cloud, 0.35)]]), stroke: look.edge, width: 1.1 });
      g.with({ clip: shell }, () => { for (let i = 0; i < 26; i++) { const k = -Math.PI * mod(hash(i, 11) + spin * 0.2, 1), u = hash(i, 12) * 0.9; g.line(range(8, (j) => W(clamp(u + j * 0.018), k - j * 0.07)), { stroke: i % 2 ? white : look.storm, width: 1.6, alpha: 0.5 }); } });
      g.ellipse([0, deep - 0.06 * deep], low * R * 1.02, low * R * 1.02 * sq, { fill: mix(look.sea, look.deep, 0.25), stroke: look.edge, width: 1 }); });
    } else if (s.streams > 0) streams(0.8 * s.streams * flat);

    // the storm from above, all but the slice
    const M = Math.max(VW, VH) * 2, cutOut = [[at[0], at[1]], [at[0] + M * Math.cos(phi), at[1] + M * Math.sin(phi) * sq], [at[0] + 2 * M, at[1]], [at[0] + 2 * M, at[1] - 2 * M], [at[0] - 2 * M, at[1] - 2 * M], [at[0] - 2 * M, at[1]], [at[0] - M * Math.cos(phi), at[1] + M * Math.sin(phi) * sq]];
    const whole = () => gale(g, look, { at, r: big, squash: sq, turn: spin + 1.2 * s.form + step * 0.5 * on, form: s.form, hush, alpha: lerp(1, clamp(0.7 + wind0 / 260), go) });
    if (cut > 0.005) g.with({ clip: cutOut }, whole); else whole();
    if (on > 0) { const shut = (1 - phase(wind0, 62, 100)) * on; if (shut > 0.01) for (let i = 0; i < 9; i++) { const n = (i * TAU) / 8 - spin, d = i ? 0.075 * big : 0, c = [at[0] + d * Math.cos(n), at[1] + d * Math.sin(n)], r = big * 0.062; g.circle(c, r, { fill: g.radial(c, r, [[0, alpha(white, shut)], [0.6, alpha(mix(white, look.storm, 0.2), shut * 0.9)], [1, alpha(white, 0)]]) }); } }
    if (s.streams > 0 && flat > 0) over(g, look, s, { stream, t, VH, white, tall: env.tall, k: flat * s.streams * phase(s.form, 0.5, 1) });

    // the two cut faces
    if (cut > 0.005) for (const m of [-1, 1]) {
      // the bands of storm cloud farther out, smaller toward the rim: [q, width, height, seed]
      for (const [q, w, h, seed] of BANDS) g.with({ at: F(q, 0.1, m), scale: [Math.max(0.02, Math.cos(phi)) * m, 1] }, () => cloud(g, look, { at: [0, 0], w, h, seed, humps: 3, gloom: 0.95, dark: 0.12, flip: m < 0 }));
      const map = (pts) => pts.map(([q, z]) => F(q, z, m)), skin = { stroke: look.edge, width: 1.4 }, lit = m > 0 ? 0 : 0.16, body = g.linear([0, F(0.3, 1)[1]], [0, F(0.3, 0)[1]], [[0, mix(white, look.storm, 0.12 + lit)], [0.35, mix(white, look.storm, 0.42 + lit)], [1, mix(look.storm, look.night, 0.42 + lit)]]);
      const falls = (q0, q1, n) => g.line(range(n, (i) => { const q = lerp(q0, q1, (i + 0.5) / n), z = 0.13 - 0.13 * mod(hash(i, 21) + t * 0.9, 1); return [F(q, z + 0.05, m), F(q - 0.004, Math.max(0, z), m)]; }), { stroke: mix(look.sea, look.cloud, 0.62), width: 1.3, alpha: 0.75 });
      falls(0.09, 0.32, 60); falls(0.42, 0.555, 26); falls(0.66, 0.775, 20); falls(0.865, 0.945, 12);
      for (const b of [WALLS]) { const P = map(b); g.poly(P, { fill: body, ...skin }); g.with({ clip: P }, () => { g.line([...P, P[0]], { stroke: white, thick: 4, alpha: 0.5 }); for (let i = 0; i < 70; i++) g.dot(F(hash(i, 24) * 0.9, hash(i, 25), m), 1.5, white, { alpha: 0.35 }); }); }
      // the engine: warm air in along the sea, up inside the wall, out along the top
      const path = LOOP.map(([q, z]) => F(q, z, m)), at0 = (u) => along(path, clamp(u)), wide = (u) => lerp(9, 17, phase(u, 0.2, 0.42)) * lerp(1, 0.75, phase(u, 0.6, 1)), n = 150, a = 0.02, b = 0.02 + 0.96 * phase(cut, 0.35, 1);
      if (b > 0.08) { const L = range(n + 1, (i) => { const u = lerp(a, b, i / n), q = at0(u), e = Math.sqrt(clamp((b - u) / 0.06)) * Math.sqrt(clamp((u - a) / 0.05)); return [q.p, perp(q.dir), (wide(u) / 2) * e]; }), [x0] = F(0.12, 0, m), [x1] = F(1, 0, m); g.poly([...L.map(([p, q, w]) => add(p, q, w)), ...L.reverse().map(([p, q, w]) => add(p, q, -w))], { fill: g.linear([0, F(0.2, 0.02)[1]], [0, F(0.2, 1)[1]], [[0, hot], [0.55, mix(hot, look.sun, 0.55)], [1, mix(look.sun, look.cloud, 0.65)]]), stroke: shade(hot, -0.5), width: 1.1, alpha: 0.94 }); if (x0 === x1) return;
        for (let j = 0; j < 6; j++) { const u = mod(j / 6 + t * 0.07, 1) * 0.92 + 0.04; streak(g, range(12, (k) => at0(u - 0.06 * (1 - k / 11)).p), 4.2, { fill: mix(look.sun, look.cloud, 0.7), alpha: phase(b, 0.8, 0.98) * clamp((0.97 - u) * 12) * clamp((u - 0.05) * 14) }); } }
    }
    if (s.warmth > 0 && cut > 0.05) heat(g, look, { x0: F(0.14, 0)[0], x1: F(0.92, 0)[0], y: (x) => F(0, 0)[1] + (x / R) * R * Math.tan(phi) * sq * 0.96 + 1, h: 38, n: 30, t, alpha: s.warmth * phase(cut, 0.6, 1), thick: 2.6 });
    // air sinking in the eye, slow and dry
    if (s.eye > 0 && cut > 0.05) for (let j = 0; j < 6; j++) { const u = mod(j / 6 + hash(j, 31) * 0.1 + t * 0.045, 1), x = spread(j, 32) * 0.035 + (j % 3 - 1) * 0.024, z = lerp(1.0, 0.24, u); streak(g, range(10, (k) => { const v = z + 0.13 * (1 - k / 9); return [x * R * lerp(0.8, 1.15, v) + 1.5 * Math.sin(v * 9 + j), deep * (1 - v) - 8 * sq]; }), 3.4, { fill: mix(look.sun, look.cloud, 0.35), alpha: 0.95 * s.eye * phase(cut, 0.6, 1) * clamp(Math.min(u, 1 - u) * 6) }); }

    if (s.quiet > 0 && !env.tall) { const x0 = view[0], w = view[2] - x0; g.rect(x0 - 2, view[1] - 2, w * 0.62, VH + 4, { fill: g.linear([x0, 0], [x0 + w * 0.6, 0], [[0, look.deep], [0.58, look.deep], [0.76, alpha(look.deep, 0.62)], [1, alpha(look.deep, 0)]]), alpha: s.quiet }); } // the words need a quiet side

    // the parcel: on its way in, seen from above, then around the loop, and at last let go
    const gone = phase(on, 0, 0.4), pr = VH * s.size * (env.tall ? 0.72 : 1);
    if (gone < 1) {
      const w = phase(cut, 0.05, 0.9) * (on > 0 ? 0 : 1) + (on > 0 ? 1 : 0), way = range(60, (i) => { const k = i / 59, a = stream(0.55, s.ride * k), c = F(...trip(lerp(s.trip * gone, s.trip, k))); return [lerp(a[0], c[0], w), lerp(a[1], c[1], w) - gone * VH * 1.5]; }), p = way[59], z = lerp(0.05, trip(s.trip)[1], w), lean = 0.08 * Math.sin(t * 0.9) + 0.12 * (1 - w);
      string(g, look, way, 3);
      parcel(g, look, { at: p, r: pr, fog: phase(z, 0.08, 0.2), lean, t }); tag(g, look, { at: p, size: Math.max(pr * 0.9, VH * 0.085), T: warmth(z), swing: 0.05 * Math.sin(t * 1.2) - lean * 0.5 });
    }
  },
  notes: {
    answer: "A hurricane feeds on warm sea. Water evaporates into the air rushing in, and gives off its heat as it turns to drops in a ring of cloud. The turning Earth makes the air spin, too fast near the middle to get any closer. There a little air sinks, warms and dries. That calm, clear hole is the eye.",
    meet: [
      ["One storm, three names", "It is a hurricane in the Atlantic, a typhoon in the northwestern Pacific and a cyclone in the South Pacific and Indian Ocean. The storm is the same."],
      ["The false ending", "When the eye passes over a town the wind drops and the sky may clear. Then the other side of the ring arrives, with the wind blowing the opposite way. So people stay inside until all of it has passed."],
      ["Cold wakes", "A hurricane usually needs a sea of about 27 °C (80 °F) or warmer. It stirs up colder water from below, so a storm that stops moving can weaken itself."],
      ["Birds in the eye", "Seabirds get caught in the calm middle and are carried along. After landfall, ocean birds turn up on lakes far inland."],
    ],
    number: ["119 km/h", "The steady wind that makes a tropical storm a hurricane, 74 miles an hour."],
    wrong: ["The middle is the most violent part.", "The middle is calm. The strongest wind and the heaviest rain are in the ring of cloud around it."],
    about: { name: "Tropical cyclone", wiki: "https://en.wikipedia.org/wiki/Tropical_cyclone" }, see: ["weather/coriolis-effect", "motion/angular-momentum", "weather/pressure", "weather/thunderstorm"],
  },
};

/** Air seen racing over the cloud tops' edge, with its speed written along it. */
function over(g, look, s, { stream, t, VH, white, tall, k }) {
  if (k <= 0) return; const thick = 4.4 * Math.min(1, Math.max(0.4, VH / 700));
  for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) { const tau = mod(j / 3 + hash(i, 7) + t * 0.05, 1) * 1.08, Q = range(20, (m) => stream((i / 9) * TAU + 0.2, tau - 0.1 * (1 - m / 19))); streak(g, Q, thick, { fill: mix(look.sea, look.deep, 0.6), alpha: 0.8 * k * clamp(tau * 8) * clamp((1.08 - tau) * 9) }); }
  // three runners from one starting line: each arrow is as long as its air travels in the same time
  if (s.speeds > 0) for (const [q, a] of tall ? [[0.36, 1.62], [WALL, 1.62]] : [[0.62, 0.36], [0.36, 0.36], [WALL, 0.36]]) {
    const v = speed(q), r = q * R, run = (v * 0.62 * s.speeds) / r, w = VH / 100, P = range(33, (i) => polar(r, a - (run * i) / 32)), n = a - run, tip = polar(r, n - (3.6 * w) / r), A = polar(r + 2 * w, n + (0.5 * w) / r), B = polar(r - 2 * w, n + (0.5 * w) / r), ink = mix(look.deep, look.night, 0.5), o = { alpha: k * clamp(s.speeds * 3) };
    g.line(P, { stroke: white, thick: 2.6 * w, cap: "round", ...o }).poly([tip, A, B], { fill: white, stroke: white, thick: 1.4 * w, join: "round", ...o }).line(P, { stroke: ink, thick: 1.2 * w, cap: "round", ...o }).poly([tip, A, B], { fill: ink, ...o });
    const m = Math.round(v / 10) * 10; g.label(`${m} km/h\n${Math.round((m * 0.6214) / 5) * 5} mph`, [P[0][0], P[0][1] + 24 * g.px], { size: g.env.low ? 12.5 : 16, anchor: "middle", color: look.night, bold: true, alpha: phase(s.speeds, 0.6, 1), halo: white });
  }
}
/** The Gulf, printed like an old chart, with the path of the storm as a band whose width is its wind. */
function chart(g, look, s, env, big) {
  const { view, px, tall } = env, a = phase(s.map, 0.12, 0.5), land = mix(look.paper, look.grass, 0.4), rim = look.edge;
  g.with({ alpha: a }, () => {
    for (const [w, k] of [[70, 0.1], [40, 0.14], [18, 0.2]]) g.line(LAND.map((p) => [...p, p[0]]), { stroke: mix(look.sea, look.ground, 0.4), thick: w, alpha: k, join: "round" });
    for (const p of LAND) g.poly(p, { fill: land, stroke: rim, width: 1.4 });
    for (const p of LAKES) g.poly(p, { fill: mix(look.sea, look.ground, 0.25), stroke: rim, width: 1.1 });
    for (const p of LAND.slice(0, 4)) g.with({ clip: p }, () => g.line([...p, p[0]], { stroke: mix(land, look.soil, 0.55), thick: 16, alpha: 0.35, join: "round" }));
    g.line([5, 10, 15, 20, 25, 30, 35, 40, 45, 50].map((n) => [place(n, 116), place(n, 58)]).concat([115, 110, 105, 100, 95, 90, 85, 80, 75, 70, 65, 60].map((w) => [place(4, w), place(56, w)])), { stroke: look.edge, width: 0.8, alpha: 0.28 });
    for (const [name, n, w, size, wet, rot] of [["Gulf", 24.9, 94, 96, 1, 0], ["Florida", 28.3, 81.55, 38, 0, 1.15], ["Cuba", 21.95, 79.2, 36, 0, 0.42], ["Mexico", 23.6, 100.6, 54, 0, 0], ["Atlantic", 29.6, 76.2, 74, 1, 0], ["Louisiana", 31.3, 92.6, 38, 0, 0], ["Mississippi", 32.6, 91, 38, 0, 0], ["Alabama", 32.7, 86.1, 38, 0, 0], ...(tall ? [] : [["Georgia", 32.7, 83.2, 38, 0, 0]]), ["Texas", 31.6, 98.4, 54, 0, 0]]) if (size / px > 10) g.type(name, place(n, w), size, { italic: true, fill: wet ? mix(look.sea, look.ground, 0.6) : shade(look.soil, -0.45), anchor: "middle", rot, alpha: wet ? 0.8 : 0.9 });
    const W = (q) => windAt(q) * 0.62, band = (from, to, o) => { if (to - from < 0.05) return; const n = Math.ceil((to - from) * 8), P = range(n + 1, (i) => { const q = lerp(from, to, i / n), p = where(q), d = perp(unit(sub(where(q + 0.12), where(q - 0.12)))); return [p, d, W(q) / 2]; }); g.poly([...P.map(([p, d, w]) => add(p, d, w)), ...P.reverse().map(([p, d, w]) => add(p, d, -w))], o); };
    const eye = where(s.step), clear = (q, d) => { while (q > 0 && q < STEPS && Math.hypot(where(q)[0] - eye[0], where(q)[1] - eye[1]) < big * 0.16) q += d; return clamp(q, 0, STEPS); }, drawn = phase(s.map, 0.35, 0.95); band(clear(s.step, 0.05), STEPS, { fill: alpha(look.sun, 0.2), stroke: look.sun, width: 1.2, dash: [5, 4] }); band(lerp(clear(s.step, -0.05), 0, drawn), clear(s.step, -0.05), { fill: look.sun, stroke: shade(look.soil, -0.35), width: 1.3 });
    for (let q = 1; q <= STEPS; q += 4) { const p = where(q); g.dot(p, 3, look.edge); }
    const nola = place(29.95, 90.07); g.circle(nola, 9, { fill: look.paper, stroke: rim, width: 1.4 });
    if (34 / px > 10) g.type("New Orleans", [nola[0] - 18, nola[1] - 8], 34, { fill: rim, anchor: "end", weight: 600 });
  });
  // the date and the wind, always over open water or over open land: above the storm, left of it, below it on a phone, and right of it once it is ashore
  const p = where(s.step), at = (a, b) => phase(s.step, a, b), late = at(17.5, 19), west = at(9.4, 10.2) * (1 - at(11.5, 13)) + (tall ? 0 : late), south = tall ? late : 0, inland = at(22.6, 23.4), end = view[2] - (tall ? 52 : 110) * px;
  const over = Math.min(p[0] + 130 * at(7.2, 8.6) * (1 - at(11, 13)) - (tall ? 190 : 75) * at(11.5, 13) * (1 - at(14.5, 16)), end), x = lerp(lerp(over - 0.5 * big * south, p[0] - big * 1.04, west), p[0] + big * 1.04, inland), side = p[1] - 26 * px, high = p[1] - big * (tall ? 0.8 : 0.95) - (tall ? 50 : 58) * px;
  const y = lerp(lerp(lerp(high, side - 0.62 * big * (1 - at(16, 19)), west), p[1] + big * 0.8 + 30 * px, south), side, inland), yy = Math.max(y, view[1] + 118 * px), anchor = inland > 0.5 ? "start" : west > 0.5 ? "end" : "middle";
  g.label(`${dateAt(s.step)}\n${kmh(s.step)} km/h\n${mph(s.step)} mph`, [x, yy], { size: tall ? 15 : 20, serif: true, anchor, color: mix(look.cloud, look.edge, inland), halo: inland > 0.5 ? mix(look.paper, look.grass, 0.4) : look.deep, alpha: phase(s.map, 0.7, 1) });
}
