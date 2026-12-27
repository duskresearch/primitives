// The Astronomy page: one beam of sunlight, from the edge of an eclipse to the nearest star, and back to the place where it was made.
// The beam runs along x from the Sun at 0,0,0. The view turns about the beam, so the beam holds still on the page while everything else swings.
// `u` is the place in the story. It is a whole number at each stop, and every movement is computed from it.
import { TAU, add, gauss, hash, len, lerp, part, phase, polar, rad, range, smooth, solve, sub, dist, unit, perp } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { EARTH, MOON, SKY, SUN, chart, comet, earth, facing, moon, orbit, path, planet, shade2, star, starfield, sun, sunbeam, watcher } from "./parts.mjs";

const AU = 1700, H = 200, E0 = [AU, 0, 0], RING = 172;
const LY = 6400, STAR = 4.2465 * LY; // Proxima Centauri
/** A value that eases from one key to the next: [[place, value], ...] */
const keys = (u, k) => { let i = 0; while (i < k.length - 2 && u > k[i + 1][0]) i++; return lerp(k[i][1], k[i + 1][1], smooth(part(u, k[i][0], k[i + 1][0]))); };
const YAW = [[0, 0], [0.4, 0], [1, 24], [2, 0], [3, 0], [4, 34], [5, 0], [6, 0], [6.26, -16], [8, -16]], TALL = [[0, 0], [0.4, 0], [1, 24], [2, 0], [3, 0], [4, 55], [5, -90], [6, -90], [6.26, -66], [8, -66]], PITCH = [[0, 0], [0.12, 0], [0.55, 42], [0.95, 3], [2, 0], [3, 90], [4, 13], [5, 36], [6, 90], [8, 90]], UPRIGHT = PITCH.map(([u, v]) => [u, u === 5 ? 90 : u === 4 ? 27 : v]);

// ---- The comet: a real ellipse, timed so that it crosses the beam at stop 6
const COMET = orbit({ a: 1560, e: 0.66, peri: -20 }), CROSS = solve((m) => COMET.at(m).angle, 0, 0.2), YEAR = 365.25, cometAt = (u) => CROSS + (day(u) - 55) / (YEAR * (1560 / AU) ** 1.5);
// Days that pass as you scroll. Mercury, Venus and the Earth keep their true distances and speeds
const day = (u) => (u < 3 ? 46 * (u - 0.5) : 55 * (u - 5)), INNER = [["mercury", 38, orbit({ a: 0.387 * AU, e: 0.2056, peri: 220 }), 88, 0.36, 0.95], ["venus", 95, orbit({ a: 0.723 * AU, e: 0.007 }), 224.7, 0.03, 0.62]];

// ---- The sky seen from Proxima Centauri: Cassiopeia, moved by the change of place, and the Sun, 4.2 light years behind us
const FROM = [14.495, -62.68, 4.2465], BACK = [2.495, 62.68], DEG = 1050, SPIN = rad(-24);
const W5 = chart(SKY.cassiopeia, BACK, FROM).map((s) => ({ ...s, p: [(s.p[0] * Math.cos(SPIN) - s.p[1] * Math.sin(SPIN)) * DEG, (s.p[0] * Math.sin(SPIN) + s.p[1] * Math.cos(SPIN)) * DEG] }));
const SUNMAG = 4.83 + 5 * Math.log10(4.2465 / 3.2616 / 10), GROUND = 14500, FOOT = [7000, GROUND];

// The Milky Way really does run behind Cassiopeia, so its stars are strewn along the true plane of the galaxy: l degrees around it, b degrees off it
const galaxy = (l, b) => { const B = rad(b), G = rad(27.1284), L = rad(122.9319 - l), d = Math.asin(Math.sin(B) * Math.sin(G) + Math.cos(B) * Math.cos(G) * Math.cos(L)), a = 192.8595 + (Math.atan2(Math.cos(B) * Math.sin(L), Math.sin(B) * Math.cos(G) - Math.cos(B) * Math.sin(G) * Math.cos(L)) * 180) / Math.PI; return ["", a / 15, (d * 180) / Math.PI, 6]; };
const turned = ({ p }) => [(p[0] * Math.cos(SPIN) - p[1] * Math.sin(SPIN)) * DEG, (p[0] * Math.sin(SPIN) + p[1] * Math.cos(SPIN)) * DEG];
const MILK = chart(range(760, (i) => galaxy(100 + 66 * hash(i, 701), 3.4 * gauss(i, 702) - 1.2)), BACK).map(turned), HAZE = chart(range(34, (i) => galaxy(100 + 2 * i, 1.6 * (hash(i, 703) - 0.5) - 1)), BACK).map(turned);

// ---- Inside the Sun. Lengths are shares of its radius. The core, where nearly all the light is made, is the innermost quarter, and rising gas carries the light through the last 29 percent
const CORE = 0.25, GAS = 0.713, SPREAD = (3100 - 30) / (1.25 * Math.hypot(...FOOT)); // how fast the beam widens on its way to the person on the hill
// How much of the Sun lies inside each distance from its middle (standard solar model BS2005: Bahcall, Serenelli and Basu). The rings each hold a twentieth of it, so they crowd together where it is squeezed
const MASS = [[0, 0], [0.05, 0.0124], [0.1, 0.0767], [0.15, 0.193], [0.2, 0.339], [0.25, 0.485], [0.3, 0.611], [0.35, 0.714], [0.4, 0.792], [0.45, 0.849], [0.5, 0.891], [0.55, 0.922], [0.6, 0.944], [0.7, 0.973], [0.8, 0.99], [1, 1]];
const SHELLS = range(18, (i) => { const m = (i + 1) / 20, j = MASS.findIndex((q) => q[1] > m); return lerp(MASS[j - 1][0], MASS[j][0], part(m, MASS[j - 1][1], MASS[j][1])); });
// Light inside the Sun is knocked aside again and again. Each way out is a random walk that starts at the core, at angle a, and ends where one line of the beam begins (k: -1 to 1 across it). The last one is the one to follow
const walk = (k, a, n, step, seed) => {
  const line = (x) => [x, (k * (30 + SPREAD * SUN * x)) / SUN], out = Math.sqrt(1 - line(0.95)[1] ** 2), last = line(0.88), z = Math.atan2(last[1], last[0]), low = CORE + 0.015, top = len(last), q = [0, 0];
  const W = range(n + 1, (i) => { if (i) { const l = -Math.log(1 - 0.97 * hash(seed * 211 + i, 83)) * step * (0.6 + (0.8 * i) / n), d = hash(seed * 211 + i, 84) * TAU; q[0] += l * Math.cos(d); q[1] += l * Math.sin(d); } return [...q]; }), Z = W[n];
  return [...W.map((v, i) => { const s = i / n, b = polar(lerp(low, top, s), lerp(a, z, smooth(s))), m = [b[0] + v[0] - Z[0] * s, b[1] + v[1] - Z[1] * s], r = len(m), f = r < low ? 2 * low - r : r > 0.9 ? 0.9 - 0.5 * (r - 0.9) : r; return i && i < n ? m.map((c) => (c * f) / r) : b; }), line(out)];
};
const ENDS = [...range(17, (i) => i / 8 - 1), 1 / 16], WAYS = ENDS.map((k, i) => (i < 17 ? walk(k, 1.15 * k, 84, 0.021, i) : walk(k, 2.6, 130, 0.027, 119)));
// The gas under the skin rolls over in cells, up on one side and down on the other
const CELLS = 26, ROLLS = range(CELLS, (i) => [1, 0.8, 0.6, 0.4, 0.2].map((m) => range(29, (j) => { const h = (j / 28) * TAU, c = Math.cos(h), n = Math.sin(h), p = lerp(0.55, 1, 1 - m); return polar((1 + GAS) / 2 + 0.122 * m * Math.sign(n) * Math.abs(n) ** p, ((i + 0.5 + 0.47 * m * Math.sign(c) * Math.abs(c) ** p) / CELLS) * TAU); }))).flat();
const NEEDLES = range(280, (i) => { const a = ((i + 0.4 * hash(i, 93)) / 280) * TAU, r = GAS - 0.09 * hash(i, 94) ** 2; return [polar(r, a - 0.0052), polar(0.29 + 0.2 * hash(i, 91) ** 1.5, a), polar(r, a + 0.0052)]; });

export default {
  flow: true, live: true, still: 0,
  ask: "The Moon makes no light, and neither do the planets. You see them because sunlight bounces off.",
  opening: { u: 0 },
  frame: [-430, -360, 860, 720], tall: [-330, -400, 660, 800],
  title: { set: { u: 0 }, room: [0.24, 0.02, 1, 0.94], frame: [-480, -400, 960, 800], tall: [-370, -420, 740, 840] },
  cover: 0, thumb: 0,
  stops: [
    { stop: "Earth and Sun", say: "Earth leans, and all year long the lean points the same way. In June the north leans into the beam. By December Earth is on the other side of the Sun, and the north leans away.", go: 0, set: { u: 1 }, frame: [AU - 230, -192, 440, 384], tall: [AU - 128, -170, 256, 340], at: "r" },
    { say: "Two equal slices of the beam. One lands straight down, and it is summer there. The other lands at a slant, so it has more ground to warm, and it is winter.", set: { u: 2 }, frame: [AU - 226, -34, 240, 148], tall: [AU - 128, -34, 130, 160], at: "tl" },
    { stop: "The Moon", say: "Outside an eclipse, the beam lights one half of the Moon. As the Moon circles us we see that half from the front, from the side and from behind.", go: 1, set: { u: 3 }, frame: [AU - 230, -222, 460, 430], tall: [AU - 206, -212, 412, 424], tallRoom: [0, 0.05, 1, 0.77], at: "r" },
    { say: "Most months the Moon passes a little above or below the middle of the beam. When it crosses the middle, its shadow can reach Earth, and inside that small spot the Sun goes out.", set: { u: 4 }, frame: [AU - 330, -148, 460, 270], tall: [AU - 234, -122, 352, 286], tallRoom: [0, 0.07, 1, 0.8], at: "bl" },
    { stop: "Orbits", say: "The beam is so fast that the Sun hardly bends it, too little to see here. These planets and this comet are slower, so the Sun bends their paths into loops.", go: 2, set: { u: 5 }, frame: [-2540, -1030, 4640, 1880], tall: [-1050, -2560, 2760, 4500], at: "bl" },
    { say: "A comet falls in, swings around the Sun and climbs away. Sunlight pushes its dust back into a tail, so it leaves tail first.", set: { u: 6 }, frame: [40, -330, 1180, 660], tall: [-300, 40, 600, 800], at: "tr" },
    { stop: "Measuring the sky", say: "From opposite sides of Earth's orbit, a near star seems to shift. That tiny angle, drawn far too wide here, gives its distance. The beam needs four years and three months to get there.", go: 3, set: { u: 7 }, frame: [-2500, -2400, 32000, 13200], tall: [-3600, -2500, 18200, 29800], at: "bl" },
    { say: "Look back from there. The W of Cassiopeia has one extra star on the end. That star is the Sun.", set: { u: 8 }, frame: [-8200, -8600, 30000, 26500], tall: [-3600, -9200, 21500, 27000], room: [0.03, 0.13, 0.97, 0.84], tallRoom: [0.02, 0.17, 0.98, 0.9], at: "bl", on: "edge" },
    { stop: "Stars", say: "The beam began here. The Sun's own weight squeezes its small core so hard that hydrogen turns into helium, and a little of its mass becomes light. That light wanders for about 170,000 years before it gets out.", go: 4, set: { u: 9 }, frame: [-106, -145, 606, 379], tall: [-175, -222, 350, 562], room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 0.74], at: "br" },
  ],
  draw(g, s, env) {
    const { look, t, tall, view } = env, u = s.u, px = g.px, yaw = keys(u, tall ? TALL : YAW), pitch = keys(u, tall ? UPRIGHT : PITCH), go = u > 5 ? (day(u) / YEAR) * TAU : 0, X = AU * (1 - phase(u, 4, 5)), c = Math.cos(rad(yaw)), n = Math.sin(rad(yaw));
    const w = space(g, { yaw, pitch, at: [X - X * c, X * n * Math.sin(rad(pitch))] }), p = w.p, O = p([0, 0, 0]), near = (q, r) => q[0] + r > view[0] && q[0] - r < view[2] && q[1] + r > view[1] && q[1] - r < view[3], far = phase(u, 6.25, 6.8), back = phase(u, 7.1, 7.85);
    starfield(g, look, { t, n: 170, drift: [u * 0.035, 0], alpha: 1 - 0.45 * phase(u, 0.6, 1) * (1 - phase(u, 4.2, 5)) - 0.6 * phase(u, 8.55, 8.95) });

    // ---- the beam. At first only a bead gets past the Moon. The wider the gap, the wider the beam
    const RM = 206, slide = 6.03 + 1250 * phase(u, 0.05, 0.62) ** 1.6, open = slide > 48 ? H : Math.sqrt(Math.max(0, SUN * SUN - ((RM * RM - SUN * SUN - slide * slide) / (2 * slide)) ** 2));
    const half = Math.max(open, 2.2 * px), o = { half, alpha: keys(u, [[0, 1], [1.3, 1], [1.9, 0.34], [2.2, 0.34], [2.8, 1], [8, 1]]), t: far > 0.5 ? undefined : t };
    const reach = Math.exp(lerp(Math.log(7000), Math.log(STAR), phase(u, 6.3, 6.98))), tip = p([reach, 0, 0]);
    const Ep = polar(AU, go).concat(0), worlds = u < 1.2 || u > 4.2 ? INNER.map(([kind, r, path, T, m0, m1]) => { const m = (u < 3 ? m0 : m1) + day(u) / T; return { kind, r, path, m, at: path.at(m).p }; }) : [];
    if (back < 0.001) {
      sunbeam(g, look, open < 199 ? p([SUN - 1, 0, 0]) : O, tip, o);
      // each world leaves a shadow behind it, narrowing to nothing because the Sun is wider than it is
      const far2 = Math.min(reach, 9000), A = p([far2, 0, 0]), side = perp(unit(sub(A, O))), band = [add(O, side, half), add(A, side, half), add(A, side, -half), add(O, side, -half)];
      if (far < 1 && u > 0.2) g.with({ clip: band }, () => { for (const { at, r } of [...worlds, { at: Ep, r: EARTH }]) if (at[0] > 0) { const L = Math.hypot(...at), d = [at[0] / L, at[1] / L, 0], q = (s, k) => p([at[0] + d[0] * s, at[1] + d[1] * s, 0]).map((v, i) => v + k * nrm[i]), nrm = perp(unit(sub(p(add3(at, d, 1)), p(at)))), len = (L * r) / (SUN - r); g.poly([q(0, r), q(len, 0), q(0, -r)], { fill: look.ground, alpha: 1 - far }); } });
    }
    if (far > 0) farAway(g, look, w, { u, tall, far, back, tip, reach, t });
    // as the hills drop away, the dark foreground stays until the words of stop 8 have gone
    const dusk = phase(u, 8, 8.14) * (1 - phase(u, 8.36, 8.6)); if (dusk > 0) { const [x0, y0, x1, y1] = view, top = tall ? 0.7 : 0.67, y = (k) => lerp(y0, y1, k); g.rect(x0, y(top), x1 - x0, y1 - y(top), { fill: g.linear([0, y(top)], [0, y(top + (tall ? 0.15 : 0.19))], [[0, alpha(look.edge, 0)], [1, look.edge]]), alpha: dusk }); }

    // ---- paths, all bent around the Sun
    const loops = phase(u, 4.25, 4.8);
    if (loops > 0) {
      const thin = { alpha: 0.85 * loops * (1 - back), layer: -1 }; path(w, look, orbit({ a: AU }).pts(0, 1, 240), { ...thin, stroke: mix(look.sea, look.cream, 0.35), width: 1.4 });
      const k = loops * (1 - far); if (k > 0) {
        for (const q of worlds) path(w, look, q.path.pts(0, 1, 120), { ...thin, alpha: 0.5 * k * (1 - 0.65 * phase(u, 5.6, 6)), width: 1.1 });
        // the piece of its path each world has just come along shines a little brighter
        for (const [q, m, c] of [[orbit({ a: AU }), go / TAU, mix(look.sea, look.cream, 0.55)], ...worlds.map((v) => [v.path, v.m, look.cream])]) for (let j = 0; j < 6; j++) path(w, look, q.pts(m - 0.03 * (j + 1), m - 0.03 * j, 10), { stroke: c, width: 3 - 0.35 * j, alpha: 0.8 * k * (1 - j / 6) * (1 - 0.5 * phase(u, 5.6, 6)), layer: -1 });
        path(w, look, COMET.pts(0, 1, 240), { alpha: 0.75 * k, layer: -1 });
        for (let i = 0; i < 40; i++) w.dot(COMET.at(i / 40).p, 1.9, look.cream, { alpha: k, layer: -1 });
        // Earth's own straight line, the one it would take if the Sun let go
        const q = part(u, 4.6, 5) * (1 - phase(u, 5.6, 5.95)); if (q > 0.02) g.arrow(p(E0), p([AU, 1500 * q, 0]), { stroke: look.rust, width: 1.8, dash: [6, 6], alpha: k });
        const m = cometAt(u), C = COMET.at(m); comet(w, look, { at: C.p, sun: [0, 0, 0], v: C.v, r: lerp(52, 30, phase(u, 5.2, 6)), tail: (900 * 579) / Math.max(C.r, 480), alpha: k });
      }
    }
    // ---- the Sun, and at the start the Moon that covers it
    if (near(O, SUN * 3.5) && back < 1) sun(w, look, { r: SUN * lerp(1, 0.5, back), corona: 1 - phase(slide, 12, 120), shine: phase(slide, 8, 160) * lerp(1, 0.5, phase(u, 5, 6)), alpha: 1 - back });
    if (u < 0.95) {
      moon(w, look, { at: [-slide, -450, 0], r: RM, earth: [-slide, -9e6, 0], sun: [0, 9e6, 0], night: 0.965, layer: 2 });
      w.paint([0, 0, 0], () => bead(g, look, [SUN, 0], 1 - phase(slide, 9, 60)), { layer: 3 });
    }

    // ---- the worlds
    for (const q of worlds) if (far < 1 && near(p(q.at), q.r)) planet(w, look, { kind: q.kind, at: q.at, r: q.r, sun: [0, 0, 0], night: 0.9, alpha: (1 - far) * (u < 3 ? 1 - phase(u, 0.95, 1.1) : 1) });
    if (far < 1 && near(p(Ep), 160)) {
      const E = { at: Ep, r: EARTH, sun: [0, 0, 0], lean: 180, axis: 1 - phase(u, 4.4, 5), cities: 0.9, air: 1, night: 0.92 }; E.spin = facing(E, 32, add3(Ep, w.eye, 1e4)) + t * 1.6;
      earth(w, look, { ...E, alpha: 1 - far });
    }
    // ---- the Moon comes out from behind the Earth and goes once around, leaving a copy at every eighth of the way. Then the copies catch up with it
    if (u > 2.08 && u < 5.2) {
      const turn = 540 - 450 * (1 - phase(u, 2.12, 2.96)), R = lerp(RING, 330, phase(u, 3.2, 4)), home = phase(u, 3.06, 3.56), from = Math.max(90, turn - 360), place = (a) => [AU + R * Math.cos(rad(a)), R * Math.sin(rad(a)), 0], come = 1 - phase(u, 4.6, 4.95), lean = rad(5.1);
      path(w, look, range(97, (i) => { const [x, y] = place(lerp(from, turn, i / 96)); return [x, y * Math.cos(lean), y * Math.sin(lean) * phase(u, 3.3, 4)]; }), { alpha: 0.55 * come, width: 1.1, stroke: look.moon, layer: u < 3.3 ? -1 : 0 });
      if (home < 1) for (let i = 1; i < 8; i++) { const a = 180 + i * 45; if (turn > a) moon(w, look, { at: place(lerp(a, 540, home)), earth: E0, sun: [0, 0, 0] }); }
      const at = place(turn), dark = phase(u, 3.35, 3.9) * come;
      if (dark > 0) w.paint([AU - 120, 0, 0], () => eclipse(g, look, w, at, dark), { layer: 1 });
      moon(w, look, { at, earth: E0, sun: [0, 0, 0], alpha: come, layer: u > 3.2 ? 2 : 0 });
    }
    w.done();
    if (u > 1.2 && u < 2.8) slices(g, look, part(u, 1.36, 1.84), part(u, 2.14, 2.4), view);
  },
};
const add3 = (a, b, k) => a.map((v, i) => v + b[i] * k);

/** The bead of sunlight that gets past the Moon's edge. */
function bead(g, look, c, k) {
  if (k <= 0) return; g.glow(c, 150, look.light, 0.75 * k).glow(c, 52, look.cream, 0.95 * k).circle(c, 11, { fill: shade(look.cream, 0.7), alpha: k });
  for (const [a, L, th] of [[-90, 104, 3], [90, 104, 3], [-38, 60, 2.2], [38, 60, 2.2], [-142, 44, 2], [142, 44, 2]]) { const d = polar(1, rad(a)), n = perp(d); g.poly([add(c, n, th), add(c, d, L), add(c, n, -th)], { fill: look.cream, alpha: 0.8 * k }); }
}
/** Two equal slices of the beam. The width of each footprint is worked out from the curve of the ground. come: how far the light has traveled in. gone: how much of it has already landed. */
function slices(g, look, come, gone, view) {
  if (come <= 0 || gone >= 1) return; const h = 7, C = [AU, 0];
  for (const [la, name, dy] of [[23.4, "Summer", -1], [-40, "Winter", 1]]) {
    const y = -EARTH * Math.sin(rad(la - 23.4)), a = Math.asin((y - h) / EARTH), b = Math.asin((y + h) / EARTH), foot = range(25, (i) => polar(EARTH, Math.PI - lerp(a, b, i / 24), C)), x0 = view[0] - 5, strong = (2 * h) / (EARTH * (b - a));
    const reach = (u) => { const x = lerp(x0, Math.max(foot[0][0], foot.at(-1)[0], foot[12][0]), u); return foot.map((p) => [Math.min(p[0], x), p[1]]); }, head = reach(come), tail = reach(gone), k = phase(come, 0.86, 1) * (1 - phase(gone, 0.8, 1));
    g.poly([...head, ...tail.toReversed()], { fill: look.light, alpha: 0.8 });
    g.line([[tail[0], head[0]], [tail.at(-1), head.at(-1)]], { stroke: look.cream, width: 1.4 });
    g.line(foot, { stroke: look.edge, thick: 4.4 + 2 * g.px, alpha: k, cap: "butt" }).line(foot, { stroke: mix(shade(look.brass, -0.45), shade(look.light, 0.3), strong ** 1.3), thick: 4.4, alpha: k, cap: "butt" });
    if ((2 * h) / g.px > 20) g.label(name, [view[0] + (g.env.tall ? 24 : 50) * g.px, y], { size: g.env.tall ? 14 : 18, anchor: "start", color: look.ground, halo: false, alpha: phase(come, 0.4, 0.7) * (1 - phase(gone, 0, 0.12)) });
  }
}
/** The Moon's shadow, narrowing to a spot on the Earth, with the paler shadow around it. */
function eclipse(g, look, w, at, k) {
  const spot = (r) => range(40, (i) => { const y = r * Math.cos((i / 40) * TAU), z = r * Math.sin((i / 40) * TAU); return w.p([AU - Math.sqrt(EARTH * EARTH - r * r) - 0.4, y, z]); });
  for (let i = 0; i < 26; i++) g.poly(spot(50 - i * 1.75), { fill: look.edge, alpha: 0.03 * k });
  shade2(g, look, w.p(at), w.p([AU - EARTH, 0, 0]), MOON, 4.5, { alpha: 0.62 * k });
  g.poly(spot(4.5), { fill: look.edge, alpha: k });
}
/** From a distance: the beam becomes a ruler marked in years, and then the view from its far end. */
function farAway(g, look, w, { u, tall, far, back, tip, reach, t }) {
  const px = g.px, O = w.p([0, 0, 0]), d = unit(sub(w.p([1, 0, 0]), O)), n = perp(d), S = w.p([STAR, 0, 0]), on = far * (1 - phase(u, 7, 7.14));
  if (on > 0) {
    const months = range(51, (i) => i).filter((i) => (i / 12) * LY < reach), at = (i, k) => add(add(O, d, (i / 12) * LY), n, k * px + H);
    g.line(months.filter((i) => i % 12).map((i) => [at(i, 0), at(i, i % 3 ? -4 : -7)]), { stroke: look.cream, width: 1.2, alpha: on, cap: "butt" }).line(months.filter((i) => i && i % 12 === 0).map((i) => [add(at(i, 0), n, -2 * H), at(i, 7)]), { stroke: look.cream, width: 1.8, alpha: on, cap: "butt" });
    for (let i = 1; i <= 4; i++) if (i * LY < reach) g.label(i === 1 ? "1 year" : `${i}`, add(at(i * 12, 20), n, Math.max(0, AU * (1 - (i * LY) / STAR) - H)), { alpha: on * phase(u, 6.7, 6.95), size: 15, color: mix(look.brass, look.cream, 0.5) });
    // two lines of sight, half a year apart
    const E2 = [AU, -AU].map((y) => w.p([0, y, 0])); g.poly([E2[0], tip, E2[1]], { // the two lines of sight meet at the tip of the light, all the way out
      fill: g.linear(O, S, [[0, alpha(look.sea, 0.42)], [1, alpha(look.sea, 0.16)]]), alpha: on }).circle(O, dist(O, E2[0]), { fill: g.radial(O, dist(O, E2[0]), [[0, alpha(look.sun, 0.3)], [0.5, alpha(look.sea, 0.2)], [1, alpha(look.sea, 0.3)]]), alpha: on }); for (const y of [AU, -AU]) { const e = w.p([0, y, 0]), v = unit(sub(S, e)); g.line([e, tip], { stroke: mix(look.sea, look.cream, 0.5), width: 1.5, alpha: on }).line([S, add(S, v, 3600 * phase(u, 6.9, 7))], { stroke: mix(look.sea, look.cream, 0.5), width: 1.2, dash: [3, 6], alpha: on }).circle(add(S, v, 3600), 6 * px, { fill: look.ground, stroke: mix(look.rust, look.light, 0.35), width: 1.4, alpha: on * phase(u, 6.94, 7) }); g.circle(e, 8 * px, { fill: g.radial(e, 8 * px, [[0, mix(look.sea, look.cream, 0.5)], [0.6, look.sea], [1, shade(look.sea, -0.45)]], [e[0] - 3 * px, e[1] - 3 * px]), stroke: look.edge, width: 1, alpha: on }); }
    if (reach < STAR * 0.98) star(g, look, tip, { size: 3.4, color: look.light, glow: 0.9, alpha: on });
    star(g, look, S, { size: 10, color: mix(look.rust, look.light, 0.35), glow: 1, rays: 30, alpha: on });
  }
  // the beam swings around until we are looking back up it, along the Milky Way. After stop 8 we fall toward the Sun, and everything turns about it until the beam runs level again
  const roll = phase(u, 8.26, 8.86) * ((tall ? Math.PI / 2 : rad(-7)) - Math.atan2(FOOT[1], FOOT[0])), R = SUN / px, [x0, y0, x1, y1] = g.env.view;
  g.with({ rot: roll }, () => {
    if (back > 0) {
      const dawn = phase(u, 7.2, 7.8), haze = dawn * (1 - phase(u, 8.04, 8.4)), wide = 8 * DEG; if (haze > 0) for (const c of HAZE) if (u <= 8 || (c[0] + wide > x0 && c[0] - wide < x1 && c[1] + wide > y0 && c[1] - wide < y1)) g.glow(c, 8 * DEG, mix(look.sea, look.cream, 0.45), 0.055 * haze);
      MILK.forEach((c, i) => { const h = hash(i, 704); g.circle(c, (0.6 + 1 * h ** 5) * px, { fill: h > 0.9 ? look.light : look.cream, alpha: dawn * (0.26 + 0.6 * h ** 3) }); });
      const a0 = Math.atan2(S[1] - O[1], S[0] - O[0]), a1 = Math.atan2(FOOT[1] - O[1], FOOT[0] - O[0]), L = Math.min(lerp(STAR, dist(O, FOOT) * 1.25, back), u > 8 ? 1.25 * Math.hypot(x1 - x0, y1 - y0) : Infinity), end = add(O, polar(L, lerp(a0, a1, back)));
      sunbeam(g, look, O, end, { half: lerp(H, 30, back), half2: u > 8 ? 30 + SPREAD * L : lerp(H, 3100, back), body: 0.9 });
      const seen = phase(u, 7.4, 7.95); g.line(range(4, (i) => [i, i + 1]).map(([a, b]) => { const A = W5[a].p, B = W5[b].p, v = unit(sub(B, A)); return [add(A, v, 13 * px), add(B, v, -13 * px)]; }), { stroke: look.cream, width: 1.1, alpha: 0.55 * seen });
      const A = W5[4].p, v = unit(sub(O, A)), let_go = phase(u, 8, 8.24); if (let_go < 1) g.line([add(A, v, 13 * px), add(O, v, -20 * px - let_go * (dist(O, A) - 33 * px))], { stroke: look.light, width: 1.3, dash: [3, 6], alpha: 0.9 * seen });
      for (const q of W5) star(g, look, q.p, { mag: q.mag, alpha: seen, glow: 0.6 });
    }
    if (R < 60 || u < 8) star(g, look, O, { mag: SUNMAG, color: look.light, glow: 0.9, rays: 34 * lerp(0.4, 1, back), alpha: far });
    if (u > 8) g.with({ rot: Math.atan2(FOOT[1], FOOT[0]) }, () => home(g, look, u, t));
  });
  if (back > 0.02) {
    const y = GROUND + (1 - back) * 9000, hill = (k, h, s) => [[x0, y1 + 10], ...range(61, (i) => { const x = lerp(x0, x1, i / 60); return [x, y + k + h * (Math.sin(x * 0.00021 + s) + 0.5 * Math.sin(x * 0.00052 + s * 3))]; }), [x1, y1 + 10]];
    const top = (x) => y + 350 + 260 * (Math.sin(x * 0.00021 + 2.6) + 0.5 * Math.sin(x * 0.00052 + 7.8)), man = [FOOT[0] + 300, top(FOOT[0] + 300) + 40];
    g.poly(hill(-900, 620, 1.1), { fill: mix(look.ground, look.edge, 0.45) }).poly(hill(350, 260, 2.6), { fill: look.edge });
    watcher(g, look, man, 7400, O, { color: shade(look.edge, -0.35), rim: look.light, point: phase(u, 7.6, 8) });
  }
}
/** The Sun as we fall into it, then opened along a seam like a fruit, down to the core. Drawn in the frame of the beam: x runs along it. */
function home(g, look, u, t) {
  const R = SUN, open = phase(u, 8.62, 8.98), slit = phase(u, 8.62, 8.7), lit = phase(u, 8.64, 8.86), kl = 0.86 * Math.sin((open * Math.PI) / 2), kr = 0.95 * Math.sin((open * Math.PI) / 2), out = shade(look.rust, -0.5);
  const fold = ([x, y]) => [x * R * (x < 0 ? kl : kr), y * R], cut = (k) => range(61, (i) => polar(R, rad(i * 3 - 90))).map(([x, y]) => [x * k, y]), whole = [...cut(kr), ...cut(-kl).toReversed()];
  // the skin, left out where the cut will cover it
  const [a, b, c, d] = g.env.view, far = 1.25 * Math.hypot(c - a, d - b), skin = () => { const w = space(g, { pitch: 90 }); sun(w, look, { shine: lerp(0.6, 0.3, phase(u, 8.4, 9)), alpha: phase(u, 8, 8.14) }); w.done(); };
  if (open > 0.05) g.with({ clip: [[[-far, -far], [far, -far], [far, far], [-far, far]], whole.map(([x, y]) => [x * 0.985, y * 0.985])], rule: "evenodd" }, skin); else skin();
  g.circle([0, 0], R * 1.003, { stroke: mix(look.sun, look.rust, 0.55), thick: 2.6, alpha: phase(u, 8.3, 8.6) }).circle([0, 0], R * 1.01, { stroke: look.edge, width: 1.2, alpha: phase(u, 8.3, 8.6) }); if (open <= 0) return;
  // the two cut faces, darker toward the skin. Needles press in from all around, and the rings crowd together where the weight is
  const big = (list) => list.map((l) => l.map(([x, y]) => [x * R, y * R])), needles = big(NEEDLES), rolls = big(ROLLS);
  for (const [s, k] of [[-1, kl], [1, kr]]) g.with({ clip: cut(s * k) }, () => {
    g.with({ scale: [Math.max(k, 1e-3), 1] }, () => {
      g.circle([0, 0], R * 1.01, { fill: g.radial([0, 0], R, [[0, look.light], [0.16, mix(look.light, look.sun, 0.6)], [0.27, look.sun], [0.47, mix(look.sun, look.rust, 0.62)], [0.7, shade(look.rust, -0.22)], [0.725, shade(look.rust, -0.36)], [1, out]]) });
      g.poly(needles, { fill: out, alpha: 0.6 }).line(SHELLS.map((r) => range(73, (i) => polar(R * r, (i / 72) * TAU))), { stroke: out, width: 0.9, alpha: 0.5 });
      g.line(rolls, { stroke: mix(look.rust, look.sun, 0.45), width: 0.8, alpha: 0.5 });
    });
    if (s < 0) g.rect(-R, -R, R, 2 * R, { fill: shade(look.rust, -0.25), alpha: 0.3 });
  });
  g.poly(whole, { stroke: look.edge, thick: 3.2, alpha: 0.75 * slit, join: "round" }).poly(whole, { stroke: mix(look.sun, look.light, 0.7), thick: 1.5, alpha: slit, join: "round" });
  // the light finds its way out, and leaves as the beam
  const go = phase(u, 8.7, 9), end = (k) => [far, k * (30 + SPREAD * far)], ways = WAYS.map((W) => W.map(fold)), lines = ways.map((P, i) => [...P, end(ENDS[i])]);
  const within = (r, f) => (kl > r ? f() : g.with({ clip: whole }, f)); within(0.67, () => g.glow([0, 0], R * 0.66, mix(look.light, look.sun, 0.45), 0.5));
  g.line(lines.slice(0, -1), { stroke: look.light, width: 1.1, alpha: 0.7 * lit, blend: "screen", join: "round" });
  g.line(ways.at(-1), { stroke: out, width: 4.4, alpha: 0.75 * lit, join: "round" }).line(lines.at(-1), { stroke: shade(look.cream, 0.4), width: 1.9, alpha: lit, join: "round" });
  lines.forEach((P, i) => g.line(P, { stroke: look.cream, thick: (i === 17 ? 4 : 1.8) * g.px, alpha: 0.9 * go, dash: [i === 17 ? 7 : 5, 105], dashAt: 110 * hash(i, 92) - t * 26, cap: "round" }));
  // the core, a ball of light sitting in the cut
  within(CORE * 1.2, () => {
    g.circle([0, 0], R * CORE, { fill: g.radial([0, 0], R * CORE, [[0, shade(look.cream, 0.8)], [0.3, shade(look.cream, 0.5)], [0.64, look.light], [1, mix(look.light, look.sun, 0.8)]]) }).line(SHELLS.filter((r) => r < CORE).map((r) => range(73, (i) => polar(R * r, (i / 72) * TAU))), { stroke: shade(look.sun, -0.12), width: 0.8, alpha: 0.4 });
    // each flash is hydrogen turning into helium. Most of them happen close to the middle
    for (let i = 0; i < 26; i++) { const c = polar(R * CORE * 0.92 * hash(i, 95) ** 0.8, hash(i, 96) * TAU), k = Math.max(0, Math.sin(t * (0.7 + 0.5 * hash(i, 97)) + hash(i, 98) * TAU)) ** 3; if (k > 0.02) star(g, look, c, { size: 1.8 * k, rays: 17 * k, color: shade(look.cream, 0.85), glow: 0.9 * k, alpha: k }); }
  });
}
