// Red boots land in a puddle. Every drop is thrown and falls as real water does. A camera takes pictures of that half second: 12 of them, or 120. The projector shows 24 a second either way.
import { clamp, hash, lerp, mod, phase, range, TAU, through } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { person, strip } from "./parts.mjs";

// ---- The splash. She is 140 units tall, so a meter is 85. Time e is in seconds from the moment the boots hit the water.
const M = 85, G = 9.81 * M, TILT = 0.3, HOP = 0.4, MID = 3, R0 = 17, WALL = 160;
const LAMP = -58, page = (x, y, z) => [MID + x, -y * TILT - z];                      // x right, y away, z up
const hop = (e) => (e > -HOP && e < 0 ? (G / 2) * (e + HOP) * -e : 0);    // she is in the air for 0.4 seconds
// Ten big drops, five to a side, thrown up at slightly different speeds and outward by different amounts, so their paths open like a fan. The first is the one the reader holds.
const DROPS = range(10, (i) => { const side = i < 5 ? 0 : Math.PI, n = i % 5; return { a: side - 0.1 + 0.34 * (hash(i, 1) - 0.5) * (n ? 1 : 0), v: (i < 5 ? [206, 184, 198, 170, 190] : [195, 204, 176, 200, 182])[n], u: [97, 77, 57, 37, 16][n] + (i < 5 ? 0 : -5), r: lerp(1.2, 1.5, hash(i, 4)) }; });
const MIST = range(54, (i) => ({ a: hash(i, 5) * TAU, v: lerp(60, 196, hash(i, 6)), u: lerp(20, 104, hash(i, 7)), r: lerp(0.35, 0.8, hash(i, 8)) }));
const flight = (d) => (2 * d.v) / G;
const where = (d, e) => { const r = R0 + d.u * e; return page(Math.cos(d.a) * r, Math.sin(d.a) * r, Math.max(0, d.v * e - (G / 2) * e * e)); };
const [PUDDLE, POOL] = [4, 12].map((n) => through(range(18, (i) => { const a = (i / 18) * TAU, r = 1 + 0.07 * Math.sin(a * 3 + 1) + 0.05 * Math.sin(a * 5); return [MID + Math.cos(a) * 86 * r, 2 + Math.sin(a) * 25 * r]; }), n, true));
// The hem of her coat, the same curve as in person(): her legs come out from under it.
const HEM = through([[10.97, -40], [12.76, -26], [1.54, -23.6], [-9.68, -25.4], [-8.71, -42]], 7).slice(7, 22).map(([x, y]) => [x * 1.4, y * 1.4 + 0.12]), BELOW = [...HEM, [-30, 0], [30, 0]];

const water = (look) => mix(look.night, look.plaster, 0.78);
function drop(g, look, p, r, color = water(look)) { g.circle(p, r, { fill: color, stroke: look.edge, width: 0.8 }); if (r / g.px > 3) g.circle([p[0] - r * 0.32, p[1] - r * 0.36], r * 0.3, { fill: shade(look.plaster, 0.5) }); }
/** The thin wall of water that stands up around the boots. Its rim was thrown first and is highest. half: 1 is the far side, -1 the near side. */
function crown(g, look, e, half) {
  if (e <= 0 || e > 0.42) return; const n = g.px > 0.7 ? 20 : 56, T = 0.15;
  const at = (a, q) => { const tau = q * Math.min(e, T), v = WALL * (1 + 0.17 * Math.abs(Math.cos(a * 8 + 0.6))) * (1 - 0.55 * (tau / T)), d = e - tau, r = R0 + 62 * d * (1 - 0.35 * (tau / T)); return page(Math.cos(a) * r, Math.sin(a) * r, Math.max(0, v * d - (G / 2) * d * d)); };
  const as = range(n + 1, (i) => (half > 0 ? 0 : Math.PI) + (i / n) * Math.PI), rim = as.map((a) => at(a, 0)), foot = as.map((a) => at(a, 1)).reverse(), qs = [0.2, 0.4, 0.6, 0.8], high = WALL * e - (G / 2) * e * e, a = phase(high, -1, 5);
  const c = water(look), shape = [...rim, ...qs.map((q) => at(as[n], q)), ...foot, ...[...qs].reverse().map((q) => at(as[0], q))];
  g.with({ alpha: a }, () => { g.poly(shape, { fill: g.linear([0, -18], [0, 6], [[0, alpha(shade(c, 0.35), 0.72)], [1, alpha(mix(look.night, c, 0.5), half > 0 ? 0.85 : 0.42)]]) }); if (g.px < 0.7) g.line(range(13, (i) => { const b = as[Math.round(((i + 0.5) / 13) * n)]; return [0, 0.25, 0.5, 0.75, 1].map((q) => at(b, q)); }), { stroke: shade(c, half > 0 ? -0.3 : 0.4), width: 0.9, alpha: 0.5 }); g.line(rim, { stroke: shade(look.plaster, 0.35), width: half > 0 ? 1.2 : 1.8 }); });
}
/** The far side of a boot's mouth and the leg that goes down into it, drawn before the boot. */
function mouth(g, look, x, y, tone) { const c = shade(look.coat, tone), leg = shade(look.night, tone < -0.2 ? -0.62 : -0.5); g.with({ at: [x, y] }, () => g.ellipse([0, -29.6], 6.4, 1.5, { fill: shade(c, -0.62), stroke: look.edge, width: 1.4 }).line([[-0.4, -48], [0, -28]], { stroke: look.edge, thick: 9, cap: "butt" }).line([[-0.4, -48], [0, -28]], { stroke: leg, thick: 8.4, cap: "butt" })); }
/** A rubber boot from the side. x is the ankle. */
function boot(g, look, x, y, tone) {
  const c = shade(look.coat, tone), o = { stroke: look.edge, width: g.px > 0.7 ? 0.7 : 1.4 };
  g.with({ at: [x, y] }, () => {
    g.poly(through([[6, -28], [5.6, -14], [7.4, -9.6], [13.4, -7.4], [16.4, -3.4], [16, -0.6], [-6.6, -0.6], [-6.8, -6], [-5.6, -14], [-6, -28]], g.px > 0.7 ? 5 : 14), { fill: g.linear([-7, 0], [13, -4], [[0, shade(c, -0.3)], [0.35, c], [0.62, shade(c, 0.12)], [1, shade(c, -0.22)]]), ...o });
    if (g.px > 0.7) return;
    const lip = (y, r) => range(13, (i) => { const a = (i / 12) * Math.PI; return [-r * Math.cos(a), y + 1.5 * Math.sin(a)]; });
    g.poly([[-7, -2.6], [16.4, -2.6], [16.3, 0.4], [-7, 0.4]], { fill: shade(look.coat, -0.62), stroke: look.edge, width: 1 }).poly([...lip(-29.6, 6.4), ...lip(-26.4, 6.2).reverse()], { fill: shade(c, 0.16), stroke: look.edge, width: 1 });
    g.line([[-3.4, -24], [-3, -14], [-3.6, -7]], { stroke: shade(look.coat, 0.6), thick: 1.1, alpha: 0.75 * (tone < -0.2 ? 0.3 : 1) }).line([[8.4, -7.7], [12.8, -5.6], [14.6, -3.4]], { stroke: shade(look.coat, 0.6), thick: 0.8, alpha: tone < -0.2 ? 0.2 : 0.7 }).line([[-5.4, -11.6], [0, -10.6], [5.8, -12]], { stroke: shade(look.coat, -0.5), width: 0.9 });
  });
}
function her(g, look, up, small) {
  g.with({ at: [0, -up] }, () => {
    if (small) { const leg = shade(look.night, -0.5); g.line([[[-4, -62], [-4, -24]], [[4.4, -62], [4.4, -24]]], { stroke: leg, thick: 8 }); g.poly([[-9, -88], [9, -88], [15, -36], [-14, -36]], { fill: g.linear([-14, 0], [15, 0], [[0, shade(look.coat, -0.34)], [0.45, look.coat], [1, shade(look.coat, 0.14)]]), stroke: look.edge, width: 0.7 }); }
    if (!small) g.with({ clip: [[-120, -320], [120, -320], [120, -32.4], [-120, -32.4]] }, () => person(g, look, { stand: 1, legs: look.ground }));
    for (const b of [[-5, -1.6, -0.3], [4, 0.8, 0]]) { if (!small) g.with({ clip: BELOW }, () => mouth(g, look, ...b)); boot(g, look, ...b); }
  });
}
function scene(g, look, e, small) {
  const pool = small ? PUDDLE : POOL; g.poly(pool, { fill: g.linear([0, -24], [0, 28], [[0, mix(look.night, look.light, 0.16)], [0.35, look.night], [1, shade(look.night, -0.5)]]), stroke: small ? look.edge : shade(look.night, -0.6), width: small ? 0.7 : 1.4 });
  g.with({ clip: pool }, () => {
    if (!small) g.with({ alpha: 0.32 }, () => { g.with({ scale: [1, -1] }, () => her(g, look, hop(e), true)); });
    if (!small) range(8, (i) => g.ellipse([LAMP + 3 * Math.sin(i * 2.3), -13 + i * 3.6], 3 + 5 * hash(i, 31), 0.55 + 0.1 * i, { fill: look.light, alpha: 0.5 - 0.04 * i }));
    const rings = []; const add = (p, r, a) => { if (a > 0.02 && r > 0.3) rings.push([p, r, a]); };
    for (const q of [0, 0.07, 0.15]) if (e > q) add([MID, 0], R0 + 74 * (e - q), (1 - (e - q) / 0.9) * phase(e, q, q + 0.04));
    if (!small) for (const d of DROPS) { const l = flight(d); if (e > l && e < l + 0.45) add(where(d, l), 24 * (e - l), 1 - (e - l) / 0.45); }
    for (const [p, r, a] of rings) g.ellipse(p, r, r * TILT, { stroke: water(look), width: small ? 0.8 : 1.5, alpha: 0.75 * a });
  });
  if (!small) g.line(POOL.slice(114, 186), { stroke: mix(look.night, look.plaster, 0.5), width: 1.3, alpha: 0.8 });
  const wet = (far) => { if (e <= 0 || e > 0.56) return; for (const d of small ? DROPS : [...MIST, ...DROPS]) { if ((Math.sin(d.a) > 0) !== far) continue; const l = flight(d); if (e < l) drop(g, look, where(d, e), d.r * (small ? 1.25 : 1) * phase(l - e, 0, 0.025) * phase(e, 0, 0.02)); } };
  crown(g, look, e, 1); wet(true); her(g, look, hop(e), small); crown(g, look, e, -1); wet(false);
}
/** One picture on the film, 84 by 61. */
const still = (e) => (g) => { const { look } = g; g.rect(-42, -30.5, 84, 61, { fill: g.linear([0, -30], [0, 30], [[0, shade(look.night, -0.3)], [0.55, shade(look.night, -0.05)], [1, shade(look.night, -0.62)]]) }); g.with({ at: [-3, 21], scale: 0.98 }, () => scene(g, look, e, true)); };
/** The splash with every picture laid on top of the last: fps pictures a second, as far as time `to`. */
function beads(g, look, fps, to, size, tone) {
  const all = []; for (const d of DROPS) { const l = flight(d); for (let k = 1; k / fps < Math.min(l, to); k++) { const e = k / fps, r = size * d.r * phase(l - e, 0.004, 0.022) * phase(to - e, 0, 0.012); if (r > 0.17) all.push([where(d, e), r]); } }
  if (fps < 100) for (const [p, r] of all) drop(g, look, p, r, tone); else { const n = size * 1.3 > 4 * g.px ? 18 : 9; g.poly(all.map(([p, r]) => range(n, (i) => [p[0] + r * Math.cos((i / n) * TAU), p[1] + r * Math.sin((i / n) * TAU)])), { fill: tone, stroke: shade(look.night, -0.45), width: 0.8 }); }
}
function lamppost(g, look) {
  const c = shade(look.iron, -0.42), x = LAMP, y = -21; g.glow([x, -221], 150, look.light, 0.5);
  const metal = { fill: g.linear([x - 5, 0], [x + 5, 0], [[0, shade(c, 0.3)], [0.4, c], [1, shade(c, -0.4)]]), stroke: look.edge, width: 1.1 }; g.shadow([x, y], 13, 3.4, 0.5).poly([[x - 2.1, y - 14], [x - 1.6, y - 197], [x + 1.6, y - 197], [x + 2.1, y - 14]], metal).poly([[x - 5.4, y], [x - 5.4, y - 3], [x - 4, y - 4.4], [x - 3.4, y - 16], [x + 3.4, y - 16], [x + 4, y - 4.4], [x + 5.4, y - 3], [x + 5.4, y]], metal); for (const [q, r] of [[17, 4.2], [37, 3]]) g.rect(x - r, y - q - 1.1, r * 2, 2.2, { r: 0.8, ...metal });
  g.poly([[x - 8, y - 197], [x + 8, y - 197], [x + 13, y - 226], [x - 13, y - 226]], { fill: shade(look.light, 0.3), stroke: look.edge, width: 1.2 }).poly([[x - 17, y - 226], [x + 17, y - 226], [x, y - 242]], { fill: c, stroke: look.edge, width: 1.2 });
}
// ---- The film. An ordinary strip of 12 pictures, then the same half second on 120, cut into lengths so it fits.
const Q = 0.6, FR = 76 * Q, SX = 152, TOP = -270, LEN = (tall) => (tall ? 20 : 12), COL = (c) => SX + 128 + c * 90;
const HERO = DROPS[0], FIFTH = 5;
const pace = (fps) => { const k = fps / 24, n = (v) => v.toFixed(1).replace(".0", ""); return Math.abs(k - 1) < 0.04 ? "plays at normal speed" : k > 1 ? `plays ${n(k)} times slower` : `plays ${n(1 / k)} times faster`; };

export default {
  ask: "How can a camera make half a second last for five?",
  live: true, still: 0.4,
  opening: { real: 1, strobe: 0, one: 0, many: 0, fps: 240, play: 0, film: 0, away: 0, wall: 0, run: 0, free: 0 },
  frame: [-60, -82, 128, 104], tall: [-52, -100, 112, 124],
  title: { set: { real: 0 }, frame: [-44, -36, 100, 82], room: [0.38, 0.02, 1.02, 1.02], tall: [-35, -106, 76, 126] },
  beats: [
    { say: "She hops in a puddle. The water leaps up and falls back in half a second.", at: "r", set: {}, frame: [-98, -196, 196, 226], tall: [-70, -192, 140, 224] },
    { say: "A movie camera takes 24 pictures every second, so the whole splash gets 12. Nothing in between is on the film.", at: "l", set: { film: 1 }, frame: [-74, -160, 278, 192], tall: [-48, -276, 248, 560] },
    { say: "Lay the 12 pictures on top of each other. Between one and the next, every drop has jumped a long way.", at: "bl", set: { strobe: 1, one: 1, film: 1 }, frame: [-70, -44, 146, 62], tall: [-21, -109, 89, 106] },
    { say: "Play that film ten times slower and the gaps stay. Each drop waits, then jumps. It looks like a slide show.", at: "bl", set: { strobe: 1, one: 1, film: 1, play: 1 } },
    { say: "Run the camera ten times faster, and nine pictures fill every gap.", size: "l", at: "bl", set: { strobe: 1, one: 1, many: 1, film: 1, play: 1 }, frame: [6, -34, 76, 44], tall: [4, -74, 62, 92] },
    { say: "That is 240 pictures a second, so the splash fills 120. From one to the next, the water hardly moves.", at: "l", set: { strobe: 1, film: 1, away: 1, wall: 1 }, frame: [112, -262, 330, 200], tall: [110, -262, 222, 300] },
    { say: "The projector doesn't hurry. It shows 24 pictures a second, as always. Ten times as many pictures take ten times as long, so half a second lasts five.", at: "bl", set: { strobe: 1, film: 1, away: 1, wall: 1, run: 1 }, frame: [96, -284, 1050, 574], tall: [98, -290, 670, 950] },
  ],
  play: { say: "The red drop is the fifth picture. Close to the boots, many pictures fit in and the splash plays slowly. Pull it away until the splash plays faster than life.", at: "bl", set: { strobe: 1, one: 0, many: 1, fps: 60, play: 1, free: 1, film: 1, away: 0, wall: 1, run: 0 }, frame: [-70, -48, 146, 74], tall: [-22, -112, 91, 134] },
  handles: [{ key: "fps", min: 12, max: 240, label: "Pictures the camera takes each second", from: 8, value: (s) => `${Math.round(s.fps)} pictures a second, ${pace(s.fps)}`, at: (s) => where(HERO, FIFTH / s.fps),
    drag: (p) => { let best = 1e9, at = 0.1; for (let e = FIFTH / 240; e <= FIFTH / 12; e += 0.0008) { const q = where(HERO, e), d = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2; if (d < best) { best = d; at = e; } } return clamp(FIFTH / at, 12, 240); } }],
  thumb: 0, strip: [0, 2, 3, 7],
  draw(g, s, env) {
    const { look, t, view, tall } = env, slow = mod(t / 10 + 0.55, 1.5) - 0.42, real = mod(t + 0.65, 2.6) - 0.9, e = lerp(lerp(slow, real, s.real), 1.2, s.strobe);
    if (s.away < 1) g.with({ at: [-480 * phase(s.away, 0.42, 1), 0] }, () => {
      lamppost(g, look); scene(g, look, e, false);
      const c = water(look), sweep = (k) => phase(k, 0.2, 1) * 0.53;
      if (s.many > 0) beads(g, look, s.fps, sweep(s.many), lerp(0.3, lerp(0.95, 0.36, phase(s.fps, 24, 140)), s.free), mix(shade(look.plaster, 0.25), shade(c, 0.08), s.free));
      if (s.one > 0) beads(g, look, 24, sweep(s.one), lerp(1, 0.8, s.many), c);
      for (const [k, tone] of [[s.one, c], [s.many, look.light]]) if (k > 0.2 && k < 1) for (const d of DROPS) { const at = sweep(k), l = flight(d); if (at < l) drop(g, look, where(d, at), d.r * 1.1 * phase(l - at, 0, 0.02) * phase(k, 0.2, 0.34), tone); }
      if (s.play > 0) { // the film as the projector shows it: each drop stands in one picture, then in the next
        const u = mod(t / 10, 0.56), told = lerp(Math.floor(u * 24) / 24, Math.floor(u * 240) / 240, s.many), n = Math.ceil(s.fps * 0.5) + 10, mine = mod(Math.floor(t * 24), n) / s.fps, now = s.free > 0.5 ? mine : told;
        for (const d of DROPS) { const l = flight(d); if (now > 0 && now < l) { const p = where(d, now), r = d.r * 1.25 * s.play * phase(l - now, 0, 0.02); g.glow(p, r * 4, look.light, 0.5 * s.play); drop(g, look, p, r, look.light); } }
      }
      if (s.free > 0) { drop(g, look, where(HERO, FIFTH / s.fps), 2.1 * phase(s.free, 0.4, 1), look.coat); const say = pace(s.fps); g.label(`${Math.round(s.fps)} pictures a second`, [tall ? 38 : 50, tall ? 11 : 13], { size: tall ? 16 : 23, serif: true, alpha: s.free, color: look.ink }); g.label(say, [tall ? 38 : 50, tall ? 11 + Math.max(5, 18 * g.px) : 13 + Math.max(4, 21 * g.px)], { size: tall ? 13 : 16, alpha: s.free, color: look.ink }); }
    });
    // ---- the film
    const rows = LEN(tall), cols = 120 / rows, clock = Math.floor((mod(t + 0.9, 6.6) - 0.5) * 24);
    const hang = (x, y, from, count, fps, a = 1) => {
      const f0 = Math.max(0, Math.floor((view[1] - y) / FR)), f1 = Math.min(count, Math.ceil((view[3] - y) / FR)); if (f1 <= f0 || x + 46 < view[0] || x - 46 > view[2]) return;
      g.with({ at: [x, y], scale: Q, alpha: a }, () => strip(g, look, { from: f0, to: f1, numbers: false, picture: (_, j) => (j >= 0 && j < count ? still((from + j + 0.5) / fps)(g) : null), lit: (j) => 1 - 0.72 * s.run * (from + j > clock ? 1 : 0) }));
      const j = clock - from; if (s.run > 0 && j >= f0 && j < f1) { const c = [x + 3, y + (j + 0.5) * FR]; g.glow(c, 62, look.light, 0.8 * s.run).with({ at: c, scale: Q, alpha: s.run }, () => { g.with({ clip: [[-42, -30.5], [42, -30.5], [42, 30.5], [-42, 30.5]] }, () => still((clock + 0.5) / fps)(g)); g.rect(-42, -30.5, 84, 61, { stroke: look.light, width: 3.4, r: 3 }); }); }
    };
    if (s.film > 0) hang(SX, TOP + 900 * (1 - s.film), 0, 12, 24);
    if (s.wall > 0) for (let c = 0; c < cols; c++) { const p = phase(s.wall, (c / cols) * 0.45, 0.5 + (c / cols) * 0.45); if (p > 0) hang(COL(c), TOP - (1 - p) * (rows * FR + 420), c * rows, rows, 240); }
  },
  notes: {
    answer: "By taking more pictures, not by playing them slowly. A film camera normally takes 24 pictures a second and the projector shows 24 a second. If the camera takes 240 instead, half a second fills 120 pictures. Shown at the usual 24 a second, they need five seconds, and every small step is there to see.",
    meet: [
      ["Hand-cranked cameras", "Early cameras ran as fast as the operator turned the handle. Turning it faster gave slow motion. Film crews still call it overcranking."],
      ["Your phone", "Many phones film slow motion at 240 pictures a second. Played at 24, that is ten times slower than life."],
      ["Bright sets", "At 240 pictures a second, with the same shutter, each one gets a tenth of the light it had at 24. That is why slow shots need sunshine or very strong lamps."],
      ["Fast motion", "It works backward too. Take one picture a minute, play 24 a second, and a whole day of clouds goes by in one minute."],
    ],
    number: ["10×", "How much slower life looks when a camera takes 240 pictures a second and the projector shows 24."],
    wrong: ["Slow motion is a film played slowly.", "The film usually plays at its normal speed. The camera was the one that ran fast."],
    about: { name: "Slow motion", wiki: "https://en.wikipedia.org/wiki/Slow_motion" }, see: ["photography/motion-blur", "perception/apparent-motion", "motion/free-fall", "sports/projectile-arc"],
  },
};
