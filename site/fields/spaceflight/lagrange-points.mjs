import { TAU, add, clamp, dist, lerp, phase, polar, rad, range } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { craft, earth, stars, sun, trail } from "./parts.mjs";
import { ALL, EARTH, L1, L2, L4, L5, M, RE, RS, S, SUN, drift, ground, needles, pulls, rocks, watcher, webb } from "./_lagrange-points.mjs";

// The whole pattern turns like a wheel, once a year. On the page 1 is 1000. On a phone the line from the Sun to the Earth stands upright.
const YEARS = 4, SLIP = 0.012;
const lean = (s, env) => rad(s.turn - (env?.tall ? 90 : 0));
const place = (s, env) => { const a = lean(s, env), co = Math.cos(a), si = Math.sin(a); return ([x, y]) => [S * (x * co - y * si), S * (x * si + y * co)]; };
/** Where the reader's craft is held: anywhere on the map, but not inside the Sun. */
const held = (s) => { const r = Math.hypot(s.x, s.y); if (r < 0.01) return [0.17, 0]; const k = clamp(r, 0.17, 1.22) / r; return [s.x * k, s.y * k]; };
let kept; const LOST = () => (kept ??= [drift([L1[0] - SLIP, 0.004], 3.4), drift([L1[0] + SLIP, 0.004], 3), drift([L4[0] + 0.003, L4[1] + 0.005], 25)]);

export default {
  ask: "How can a spacecraft nearer the Sun keep pace with the Earth?",
  // map: how far the Sun lights the ground. race: how much of a quarter lap has been flown. own: 1 when only the Sun decides how fast. fan: earlier moments of the same lap
  opening: { turn: 0, map: 0, race: 0, own: 0, fan: 0, two: 1, marks: 0, tri: 0, pull1: 0, pull2: 0, field: 0, lost: 0, corner: 0, webb: 0.5, craft: 0.95, shade: 0, mine: 0, veil: 0, hide: 0, x: 0.5, y: 0.7 },
  frame: [-1330, -1210, 2660, 2420], tall: [-1290, -1290, 2580, 2580],
  title: { set: { turn: -10, map: 1, marks: 1, craft: 1.1, webb: 0.66, hide: 1 }, frame: [-1100, -1130, 2300, 2230], tall: [-960, -1300, 1920, 2240], room: [0.28, 0, 1, 0.96], at: "bl" },
  beats: [
    { say: "Close to the Sun things go around faster. Left to itself, a craft on the inside track runs ahead of the Earth, and one on the outside falls behind.", at: "r", set: { turn: -40, race: 1, own: 1, craft: 1.5, webb: 0.95 }, frame: [-150, -1230, 1420, 1330], tall: [-1190, -1210, 1330, 1330] },
    { say: "On the line from the Sun to the Earth, the Earth pulls back against the Sun. With less pull inward, the craft goes around more slowly.", at: "bl", set: { pull1: 1, craft: 0.8 }, frame: [610, -108, 430, 226], tall: [-95, -1000, 190, 372] },
    { say: "At one distance, a lap takes exactly a year.", size: "l", at: "r", set: { turn: -26, race: 1, fan: 1, craft: 1.25, two: 0 }, frame: [-150, -1120, 1420, 1250], tall: [-1060, -1130, 1290, 1290] },
    { say: "Beyond the Earth both pull the same way. The extra pull swings a craft around faster than it could go alone, and it keeps up from the outside.", at: "br", set: { pull2: 1, webb: 0.5 }, frame: [900, -108, 430, 226], tall: [-95, -1262, 190, 330] },
    { say: "The Webb telescope works there. The Sun and the Earth are always on the same side of it, so one shield keeps it in the shade.", at: "r", set: { webb: 1, shade: 1 }, frame: [1040, -112, 252, 220], tall: [-92, -1284, 184, 224] },
    { say: "There is a third place on that line, on the far side of the Sun. The last two make triangles with equal sides. (The Sun, the Earth and the gaps beside it are drawn far too big.)", at: "l", set: { tri: 1, marks: 1, craft: 1.05, webb: 0.62 }, frame: [-1150, -1060, 2480, 2120], tall: [-990, -1330, 1980, 2440] },
    { say: "The two places beside the Earth are hard to keep. A craft that slips toward the Sun or away from it keeps going, so it needs a small push every few weeks or months.", at: "l", set: { map: 1, marks: 1, lost: 1, veil: -1 }, frame: [560, -290, 700, 560], tall: [-330, -1250, 640, 960] },
    { say: "Around the two corners, whatever slides off a little is bent around and comes back. Jupiter has two corners as well, and rocks have stayed there for billions of years.", at: "r", set: { map: 1, marks: 1, lost: 1, corner: 1, veil: 1 }, frame: [90, 540, 760, 580], tall: [540, -830, 620, 760] },
    { say: "The needles show which way a craft would start to drift, from light ground to dark. In five places they shrink to nothing. There the two pulls add up to exactly what one lap a year takes.", at: "l", set: { map: 1, marks: 1, field: 1, craft: 1.05, webb: 0.62 }, frame: [-1330, -1270, 2660, 2540], tall: [-1010, -1290, 2020, 2580] },
  ],
  play: { say: "Drag the craft anywhere. The line shows where it drifts in the next four years. Find a place where it stays.", at: "l", tall: [-1120, -1300, 2240, 2600], set: { mine: 1, x: 0.4, y: 0.92 } },
  handles: [{ keys: ["x", "y"], key: "x", ranges: [[-1.2, 1.2], [-0.96, 0.96]], label: ["Craft, along the line from the Sun to the Earth", "Craft, across that line"], from: 10, at: (s, env) => place(s, env)(held(s)), drag: (p, s, env) => { const a = -lean(s, env), c = Math.cos(a), i = Math.sin(a); return { x: (p[0] * c - p[1] * i) / S, y: (p[0] * i + p[1] * c) / S }; }, value: (s) => fate(drift(held(s), YEARS * TAU)) }],
  thumb: 0, strip: [2, 3, 5, 9],
  draw(g, s, env) {
    const { look, px, tall } = env, a = lean(s, env), at = place(s, env), O = at(SUN), E = at(EARTH), u = [Math.cos(a), Math.sin(a)], side = tall ? [-u[1], u[0]] : [u[1], -u[0]], mv = (p, k, q = 0) => add(add(p, u, k), side, q);
    const { view: [x0, y0, x1, y1] } = env, A0 = (a * 180) / Math.PI, W = x1 - x0, H = y1 - y0, reach = s.map * (tall ? 2.35 : 1.57), haze = (k) => alpha(look.ground, k);
    g.flood(look.ground); ground(g, look, a, reach, tall ? 0.7 : 0.4); stars(g, look, { n: 170, seed: 21, clear: (p) => clamp((dist(p, O) - Math.max(130, reach * S * 0.94)) / 260) });
    const veil = () => { const d = Math.sign(s.veil), m = (x0 + x1) / 2; if (!tall && Math.abs(s.veil) > 0.01) g.flood(g.linear([m + d * W * 0.02, 0], [m + d * W * 0.2, 0], [[0, haze(0)], [0.6, haze(0.8)], [1, look.ground]]), { alpha: Math.abs(s.veil) }); };
    veil();
    if (s.shade > 0.01) g.glow(mv(at(L2), -210), 250, look.fire, 0.5 * s.shade); // sunlight, always from the same side
    if (s.field > 0) needles(g, look, at, s.field, 1.36);
    g.circle([0, 0], dist(E, [0, 0]), { stroke: mix(look.steel, look.hull, 0.3), width: 1.2, dash: [3, 6], alpha: 0.8 });
    if (!tall && s.hide > 0.01) g.with({ at: [x0 + W * 0.27, y1 - H * 0.1], scale: [1, 0.52], alpha: s.hide }, () => g.circle([0, 0], W * 0.5, { fill: g.radial([0, 0], W * 0.5, [[0, look.ground], [0.55, haze(0.93)], [0.75, haze(0.55)], [1, haze(0)]]) }));
    // two triangles with equal sides, hinged on the line from the Sun to the Earth
    if (s.tri > 0.004) for (const [i, p] of [[0, L5], [1, L4]]) {
      const k = Math.sin((phase(s.tri, i * 0.22, 0.78 + i * 0.22) * Math.PI) / 2), c = at([p[0], p[1] * k]); if (k < 0.004) continue;
      g.poly([O, c, E], { fill: g.linear(O, c, [[0, alpha(look.fire, 0.3)], [0.35, alpha(look.air, 0.34)], [1, alpha(look.air, 0.2)]]) }).line([O, c, E], { stroke: look.air, width: 1.8, join: "round" }).line([O, E], { stroke: look.air, width: 1.8 });
      for (const [m, n] of [[O, c], [c, E], [O, E]]) { const h = [(m[0] + n[0]) / 2, (m[1] + n[1]) / 2], d = dist(m, n), v = [-(n[1] - m[1]) / d, (n[0] - m[0]) / d]; g.line([add(h, v, 9 * px * k), add(h, v, -9 * px * k)], { stroke: look.air, width: 1.8 }); }
    }
    sun(g, look, O, S * RS, { strength: 0.8 }); if (s.veil < 0) veil();
    // a quarter of a lap. On its own, each craft keeps the time that only the Sun would give it
    const swing = 80 * s.race, spots = ALL.map(at), arc = (r, d0, d1) => range(61, (k) => polar(r, rad(lerp(d0, d1, k / 60)))), out = (1 - s.two) * 1500;
    if (s.fan > 0.01) for (let j = 4; j >= 1; j--) { // the same three, a little earlier each time, and always in line
      const d = [Math.cos(rad(A0 - (swing * j) / 4)), Math.sin(rad(A0 - (swing * j) / 4))], e = [d[0] * EARTH[0] * S, d[1] * EARTH[0] * S], c = [d[0] * L1[0] * S, d[1] * L1[0] * S], k = s.fan * (0.72 - 0.11 * j), R = S * RE;
      g.line([add(O, d, S * RS), e], { stroke: look.air, width: 1.6, alpha: k }); g.circle(e, R, { fill: look.ground }).circle(e, R, { fill: g.linear(add(e, d, -R), add(e, d, R), [[0, mix(look.sea, look.air, 0.45)], [0.5, look.sea], [0.62, shade(look.sea, -0.6)], [1, look.edge]]), stroke: look.air, width: 0.9, alpha: k });
      g.with({ alpha: k }, () => craft(g, { at: c, rot: A0 - (swing * j) / 4 - 90, scale: s.craft, yaw: 20, pitch: 24 }, (w) => watcher(w, look)));
    }
    if (s.fan > 0.01) g.line([O, E], { stroke: look.air, width: 2, alpha: s.fan }), sun(g, look, O, S * RS, { strength: 0.3 });
    if (s.race > 0.004) {
      g.line(arc(EARTH[0] * S, A0 - swing, A0), { stroke: look.air, width: 3, alpha: 0.9 });
      for (const [i, p] of [[0, L1], [1, L2]]) { const r = p[0], w = lerp(1, Math.sqrt((1 - M) / r ** 3), s.own), from = A0 - swing, to = from + swing * w, R = r * S + (i ? out : 0); spots[i] = polar(R, rad(to)); if (!i || s.two > 0.5) trail(g, look, arc(R, from, to), { width: 3.6, tail: 0.25, alpha: i ? clamp(s.two * 2 - 1) : 1 }); }
    } else if (out) spots[1] = mv(spots[1], out);
    // the Earth, its lit half always toward the Sun
    earth(g, look, { c: E, r: S * RE, sun: [-u[0] * 0.86, u[1] * 0.86, 0.5], over: [-12, -60] });
    if (s.lost > 0) { // a craft left a little to either side, and what wanders off near a corner
      const [near, far, ring] = LOST(), k = clamp(s.lost * 1.15 - 0.15), cut = (q, n) => q.slice(0, Math.max(2, Math.ceil(q.length * n))).map(at); if (k > 0) { trail(g, look, cut(near.pts, k), { width: 3, tail: 0.65 }); trail(g, look, cut(far.pts, clamp(k * 2)), { width: 3, tail: 0.65 }); }
      if (s.corner > 0) { trail(g, look, cut(ring.pts, s.corner), { width: 2.2, tail: 0.5, glow: 0.4 }); rocks(g, look, at, s.corner); }
    }
    // the five places
    if (s.marks > 0.01) spots.forEach((p, i) => { const k = phase(s.marks, i * 0.1, 0.6 + i * 0.1); if (k > 0.01) { const r = (tall ? 14 : 21) * px * (2.4 - 1.4 * k); g.circle(p, r, { stroke: look.edge, width: 6, alpha: 0.5 * k }).circle(p, r, { stroke: look.flame, width: 2.6, alpha: k }); if (i > 1) g.dot(p, 6.5 * k, look.edge, { alpha: 0.5 }).dot(p, 4.4 * k, look.flame); } });
    // pulls, all to one scale: 100 units is the pull that holds the Earth on its circle
    for (const [p, grown, b] of [[L1, s.pull1, 27], [L2, s.pull2, 21]]) {
      const k = phase(grown, 0.55, 1); if (k < 0.02) continue; const [q, e] = pulls(p), n = Math.abs(q[0]) * 100, m = e[0] * 100, T = { thick: 6.5, head: 19 }, c = at(p), words = (t, l, o, color) => g.label(t, add(mv(c, l, o), [0, tall ? 5 * px : o < 0 ? 17 * px : 0]), { anchor: tall ? "start" : "middle", size: tall ? 16 : 19, color, alpha: phase(k, 0.5, 1) });
      g.arrow(mv(c, -b), mv(c, -b - n * k), { stroke: look.fire, ...T }); words("Sun", -b - n * 0.5, 7 + 9 * px, look.fire);
      const x = m > 0 ? b : -b - n - 2; g.arrow(mv(c, x), mv(c, x + m * k), { stroke: look.air, ...T }); words("Earth", x + m * 0.5, 7 + 9 * px, look.air);
      g.arrow(mv(c, -b, -74), mv(c, -b + (m - n) * k, -74), { stroke: look.flame, ...T }); words(tall ? "Both\ntogether" : "Both together", -b + (m - n) * 0.5, tall ? -67 + 9 * px : -81 - 9 * px, look.flame);
    }
    const rot = (p) => (Math.atan2(p[1] - O[1], p[0] - O[0]) * 180) / Math.PI + 90;
    craft(g, { at: spots[0], rot: rot(spots[0]) + 180, scale: s.craft, yaw: 20, pitch: 24 }, (w) => watcher(w, look));
    craft(g, { at: spots[1], rot: rot(spots[1]), scale: s.webb, yaw: 24, pitch: 30 }, (w) => webb(w, look, g));
    if (s.mine > 0.01) { // your turn: a craft left anywhere, and its next four years. The line turns gold where it stays
      const home = held(s), k = phase(s.mine, 0, 0.55), p = home.map((v) => v * lerp(2.6, 1, k)), go = phase(s.mine, 0.5, 1), c = at(p);
      if (go > 0.01) { const q = drift(home, YEARS * TAU * go), gone = q.pts.findIndex((v) => Math.hypot(...v) > 1.5), pts = (gone > 0 ? q.pts.slice(0, gone) : q.pts).map(at), e = pts.at(-1), calm = 1 - phase(q.far, 0.12, 0.34); if (calm > 0) g.glow(c, 210, look.fire, 0.55 * calm * go); trail(g, look, pts, { width: 2.8, tail: 0.75, glow: 0.7, color: mix(look.flame, look.fire, calm) }); if (q.hit) g.glow(e, 90, look.fire, 1); else if (gone < 0) g.dot(e, 5, look.fire); }
      craft(g, { at: c, rot: rot(c) + 180, scale: 1.05, yaw: 20, pitch: 24 }, (w) => watcher(w, look));
    }
  },
  notes: {
    answer: "It sits where the Earth's gravity pulls against the Sun's. With less pull toward the Sun, the craft circles more slowly than it would alone, and at the right distance one lap takes exactly a year. There are five such places around the Sun and any planet, called Lagrange points.",
    meet: [
      ["Watching the Sun", "The SOHO observatory began watching the Sun in 1996 from the point between it and the Earth, where night never falls."],
      ["The Webb telescope", "It loops around the point beyond the Earth, 1.5 million kilometers (930,000 miles) away, four times as far as the Moon."],
      ["Jupiter's Trojans", "More than ten thousand known asteroids share Jupiter's path, gathered around the two corners of its triangles."],
      ["The Earth's own", "Two small asteroids are known to travel around the corner ahead of the Earth. The first was found in 2010."],
    ],
    number: ["1%", "How far the first two points really are from the Earth, as a share of the way to the Sun. They are drawn much farther out here, so there is room to see them."],
    wrong: ["At the point between the Sun and the Earth, their pulls cancel out.", "The Sun still pulls much harder there. What is left is exactly enough to bend the craft's path into one lap a year."],
    about: { name: "Lagrange point", wiki: "https://en.wikipedia.org/wiki/Lagrange_point" }, see: ["motion/centripetal-force", "spaceflight/orbit", "spaceflight/solar-sail"],
  },
};
/** What becomes of a craft, for somebody who can't see the line. */
function fate({ hit, far, t, pts }) {
  if (hit) return `It falls into the ${hit} after ${Math.max(1, Math.round((t / TAU) * 12))} ${(t / TAU) * 12 < 1.5 ? "month" : "months"}`;
  if (far < 0.25) return "It stays close by for all four years"; return Math.hypot(...pts.at(-1)) > 1.6 ? "It is thrown out, far beyond the Earth" : "It wanders far from where it was left";
}
