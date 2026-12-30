import { P, add, clamp, dist, hash, lerp, phase, polar, rad, range, through } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { STARS } from "./_dusk.mjs";
import { called, clear, falling, hill, rain } from "./_magnitude.mjs";
import { JOIN, SKY, starSize, watcher } from "./parts.mjs";

// A real evening: looking west from latitude 40 north in the middle of April. `sun` is the Sun's height in degrees, below zero once it has
// set. Everything else, the turn of the sky and which stars can be seen, follows from it. Once it is dark, `rain` calls six stars out of the
// sky, one of each class, and lets their light come down in grains (_magnitude.mjs).
const LAT = rad(40), SUN = { ra: 20.25, dec: 8.5 }, WEST = 255, R = 229, sin = Math.sin, cos = Math.cos;
const klass = (mag) => clamp(Math.round(mag), 1, 6), FIGURE = [0, 34, 27, 21, 16.5, 13, 11];
/** How far the sky has turned (degrees) when the Sun stands at this height. */
const turned = (sun) => SUN.ra + (Math.acos((sin(rad(sun)) - sin(LAT) * sin(rad(SUN.dec))) / (cos(LAT) * cos(rad(SUN.dec)))) * 180) / Math.PI;
/** Where a star stands on the page. The horizon is the line y = 0, south is to the left and north to the right. */
function place(ra, dec, sky) {
  const H = rad(sky - ra), d = rad(dec), up = sin(LAT) * sin(d) + cos(LAT) * cos(d) * cos(H), az = Math.atan2(sin(H), cos(H) * sin(LAT) - Math.tan(d) * cos(LAT)) + Math.PI - rad(WEST), c = Math.sqrt(1 - up * up), k = (2 * R) / (1 + c * cos(az));
  return [c * sin(az) * k, -up * k];
}
/** Stars too close to a brighter one for both to be written as numbers. They stay dots. */
const CROWD = [3.05, 1.48].map((scale) => { const put = [], out = new Set(), sky = turned(-18); STARS.forEach((q, i) => { const p = place(q.ra, q.dec, sky), f = FIGURE[klass(q.mag)] / scale; if (put.some((o) => Math.abs(o.p[0] - p[0]) < (o.f + f) * 0.3 && Math.abs(o.p[1] - p[1]) < (o.f + f) * 0.42)) out.add(i); else put.push({ p, f }); }); return out; });
/** Faint stars right beside one of the first class, whose number would run into its number. */
const SHY = new Set(STARS.flatMap((q, i) => (klass(q.mag) > 2 && STARS.some((o) => o.mag < 1.45 && dist([o.ra, o.dec], [q.ra, q.dec]) < 3.4) ? [i] : [])));
/** The faintest magnitude the eye can pick out while the Sun is `d` degrees below the horizon. */
const DARK = [[-1, -4], [0, -2.5], [4, -1], [7, 1.5], [9, 2.5], [11, 3.5], [13, 4.5], [15.5, 5.5], [18, 6.6], [30, 6.6]];
const faintest = (d) => { const i = clamp(DARK.findIndex((q) => q[0] > d), 1, 9) - 1; return lerp(DARK[i][1], DARK[i + 1][1], clamp((d - DARK[i][0]) / (DARK[i + 1][0] - DARK[i][0]))); };

/** One real star of each class, the one nearest to a chosen spot, as its place in the list. These six are called out of the sky. */
const PICK = [null, [69, 16.5], [95.7, -18], [84.4, 21.1], [87.4, -14.8], [81.1, 3.1], [92, 2.5]].map((c, n) => c && STARS.reduce((a, q, i) => { const d = klass(q.mag) === n ? dist([q.ra, q.dec], c) : 1e9; return d < a.d ? { d, i } : a; }, { d: 1e9 }).i);
/** Where the words of a screen stand, in parts of the page: 1 on the right, -1 on the left. Stars go out there. */
const WORDS = { 1: [0.63, 0.33, 1, 0.67], "-1": [0, 0.33, 0.36, 0.67] };

const WIDE = { room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1], frame: [-252, -210, 504, 315], tall: [-54, -337, 238, 515] };
const ORION = { ...WIDE, tall: [-104, -362, 286, 612] };
export default {
  ask: "Why does a brighter star get a smaller number?",
  live: true, still: 1,
  opening: { sun: -12, show: 0, num: 0, lines: 0, hush: 0, rain: 0, near: 0, extra: 0, place: 0, free: 0 },
  ...WIDE,
  title: { set: { sun: -12.5, lines: 1 }, ...ORION },
  beats: [
    { say: "After sunset, the brightest stars come out first. Long ago, Greek astronomers put these in the first class.", at: "bl", set: { sun: -7.6, show: 1 }, ...WIDE, frame: [-300, -228, 600, 375] },
    { say: "The sky darkens and fainter stars appear. Those are the second class, and then the third.", at: "r", set: { sun: -11.4, show: 3, hush: 1 }, ...WIDE, frame: [-215, -186, 330, 206], tall: [-84, -290, 172, 372] },
    { say: "The sixth class holds the faintest stars an eye can see. A star's class is called its apparent magnitude, which is how bright it looks from Earth.", at: "bl", set: { sun: -18, show: 6, num: 1 }, ...ORION },
    { say: "Now count the light. For one grain from a star of magnitude 6, about 2.5 come down from a star of magnitude 5. Every class up multiplies it by 2.5 again.", at: "l", set: { sun: -18, rain: 2, near: 1, hush: -1 }, ...WIDE, frame: [-36, -136, 310, 194], tall: [50, -181, 140, 303] },
    { say: "For every grain from a sixth class star, a first class star sends a hundred.", size: "l", at: "bl", set: { sun: -18, rain: 6 }, ...WIDE, frame: [-272, -200, 560, 350] },
    { say: "The Greeks sorted by eye, and an eye notices how many times brighter a thing is. One more grain doubles the faint star. In the bright star it gets lost.", at: "bl", set: { sun: -18, rain: 6, extra: 1 }, ...WIDE },
    { say: "The number is a place in line, counted from the brightest.", at: "bl", set: { sun: -18, rain: 6, place: 1 }, ...WIDE, frame: [-272, -222, 560, 350] },
  ],
  play: { say: "Drag the Sun deeper until the stars of the sixth class come out. Find how far below the horizon that is.", at: "bl", set: { sun: -9, rain: 0, place: 0, free: 1 }, ...WIDE, frame: [-300, -205, 600, 375], tall: [-62, -335, 258, 560] },
  handles: [{ key: "sun", min: -18, max: -5, label: "Height of the Sun, in degrees", value: (s) => { const n = clamp(Math.floor(faintest(-s.sun) + 0.2), 0, 6); return `The Sun is ${Math.round(-s.sun)} degrees below the horizon, and ${n > 1 ? `classes 1 ${n > 2 ? "to" : "and"} ${n} are out` : n ? "the first class is out" : "only the very brightest stars are out"}`; }, from: 8, at: (s) => place(SUN.ra, SUN.dec, turned(s.sun)) }],
  thumb: 0, strip: [1, 3, 5, 7],
  draw(g, s, env) {
    dusk(g, env.look, s, env.t, env);
  },
  notes: {
    answer: "Because the number is a rank, like first place in a race. Greek astronomers put the brightest stars in the first class and the faintest an eye can see in the sixth. Each step down the list means about two and a half times less light, so a first class star sends a hundred times the light of a sixth.",
    meet: [["A night in the city", "Street lights keep the sky as bright as late dusk, all night long. In the middle of a big city only stars of the first two or three classes get through."], ["A pair of binoculars", "They gather more light than the opening in your eye. Point them up and you can see stars down to about magnitude 9, far past the old six classes."], ["Earthquake reports", "That scale is called magnitude too, and its steps also multiply. One step up means the ground shakes about ten times as far."], ["Venus after sunset", "At its brightest it is close to magnitude minus 5, and it comes out before any star. On the scale, brighter than zero has to go below zero."]],
    number: ["−27", "The Sun's magnitude, to the nearest whole number. The brighter a thing is, the lower its number, so the scale runs past zero. Sirius, the brightest star of the night, is −1.5 and the full Moon about −12.7."],
    wrong: ["A star of magnitude 1 is six times as bright as a star of magnitude 6.", "It sends us a hundred times as much light. There are five steps between them, and each one multiplies by about 2.5. Norman Pogson fixed that rule in 1856, to fit the classes the Greeks had made by eye."],
    about: { name: "Apparent magnitude", wiki: "https://en.wikipedia.org/wiki/Apparent_magnitude" }, see: ["astronomy/light-year", "music/fret"],
  },
};

// ---- The evening
/** A bare tree, grown once: each branch splits in two and gets thinner. */
const TREE = (() => { const out = []; const grow = (p, a, l, w, n, id) => { const m = add(add(p, polar(l * 0.5, a)), polar(l * 0.07 * (hash(id, 81) - 0.5) * 2, a + 1.57)), q = add(p, polar(l, a)); out.push({ pts: through([p, m, q], 4), w }); if (n > 0) for (const [j, d] of [[1, -1], [2, 1]]) grow(q, a + d * (0.24 + 0.34 * hash(id * 3 + j, 82)) + 0.05 * (-Math.PI / 2 - a), l * (0.66 + 0.2 * hash(id * 3 + j, 83)), w * 0.68, n - 1, id * 2 + j); }; grow([0, 0], -Math.PI / 2 + 0.05, 22, 3.6, 7, 1); return out; })();
function dusk(g, look, s, t, env) {
  const { view, tall } = env, px = g.px, [x0, y0, x1, y1] = view, d = -s.sun, sky = turned(s.sun), pour = falling(s), S = place(SUN.ra, SUN.dec, sky), day = 1 - phase(d, 2, 17.5), lim = faintest(d), top = Math.min(y0, -200);
  // the sky: midnight above, the last of the day low over the place where the Sun went down
  const high = mix(look.ground, look.sea, 0.32 * day), mid = mix(look.ground, look.sea, 0.85 * day), low = mix(mid, mix(look.light, look.sea, 0.25), 0.72 * day);
  g.rect(x0 - 2, top - 2, x1 - x0 + 4, 40 - top, { fill: g.linear([0, Math.max(top, -330)], [0, 8], [[0, high], [0.45, mix(high, mid, 0.7)], [0.78, mix(mid, low, 0.4)], [1, low]]) });
  g.with({ at: [S[0], 0], scale: [1, 0.42] }, () => { g.circle([0, 0], 330, { fill: g.radial([0, 0], 330, [[0, alpha(look.sun, 0.95 * day)], [0.25, alpha(mix(look.sun, look.rust, 0.35), 0.62 * day)], [0.6, alpha(mix(look.rust, look.sea, 0.5), 0.22 * day)], [1, alpha(look.sea, 0)]]) }); });
  g.rect(x0, y0, x1 - x0, 330 * px, { fill: g.linear([0, y0], [0, y0 + 330 * px], [[0, look.ground], [0.3, alpha(look.ground, 0.8)], [1, alpha(look.ground, 0)]]), alpha: 0.9 * (1 - clamp(s.lines)) });

  // the stars, each where it really stands that evening
  const crowd = CROWD[env.tall ? 1 : 0], near = (p) => p[0] > x0 - 9 && p[0] < x1 + 9 && p[1] > y0 - 9 && p[1] < 12, box = !tall && s.hush && WORDS[Math.sign(s.hush)];
  const quiet = ([x, y]) => { const u = (x - x0) / (x1 - x0), v = (y - y0) / (y1 - y0); return box && u > box[0] && u < box[2] && v > box[1] && v < box[3] ? 1 - clamp(2.4 * Math.abs(s.hush)) : 1; };
  if (s.lines > 0) { const O = SKY.orion.map((q) => place(q[1] * 15, q[2], sky)); g.line(JOIN.orion.map(([a, b]) => { const u = 7 * px / dist(O[a], O[b]); return [P(O[a], O[b], u), P(O[a], O[b], 1 - u)]; }), { stroke: look.cream, width: 1, alpha: 0.32 * s.lines }); }
  for (const [i, q] of STARS.entries()) {
    if (q.mag > lim + 0.5) break;
    const p = place(q.ra, q.dec, sky); if (!near(p)) continue;
    const c = klass(q.mag), out = quiet(p) * (PICK[c] === i ? 1 - phase(called(s, c), 0, 0.1) * (1 - phase(s.free, 0.08, 0.5)) : 1) * (pour > 0 ? (1 - 0.42 * pour) * clear(p, s, tall, px) : 1) * clamp((lim - q.mag) / 0.7 + 0.35) * phase(-p[1], 2, 22) * (0.88 + 0.12 * sin(t * (1.1 + hash(i, 91)) + i * 2.3)), fresh = s.free * Math.min(1, 1.6 * Math.exp(-(((lim - c - 0.15) / 0.55) ** 2))), dig = Math.max(clamp(s.show - c + 1), fresh) * clamp((Math.min(p[0] - x0, x1 - p[0]) / px - 5) / 9), r = clamp(starSize(q.mag, 1.05), 0.6, 5) * px, color = hash(i, 92) > 0.82 ? look.light : look.cream;
    const dot = crowd.has(i) ? 1 - 0.35 * s.num : 1 - s.num;
    if (dot > 0.02) { if (c < 3) g.glow(p, r * 5, color, 0.55 * out * dot); g.circle(p, r, { fill: mix(color, shade(look.cream, 0.7), 0.35), alpha: out * dot * (c > 4 ? 0.8 : 1) }); if (q.mag < 1.6) g.line([[add(p, [-r * 2.6, 0]), add(p, [r * 2.6, 0])], [add(p, [0, -r * 2.6]), add(p, [0, r * 2.6])]], { stroke: color, width: 1, alpha: 0.8 * out * dot }); }
    if (dig > 0.02 && !env.thumb && !(crowd.has(i) && s.num + s.free > 0.01) && !(SHY.has(i) && s.num < 0.01)) { const f = FIGURE[c] * (c > 4 ? 0.9 + 0.1 * s.num : 0.86 + 0.14 * s.num) * px; if (s.num > 0.5 && c < 3) g.glow(p, f * 0.9, look.light, 0.3 * out * (s.num - 0.5) * 2); g.type(String(c), add(p, [0, (r * (q.mag < 1.6 ? 2.6 : 1) + f * 0.42 + 4 * px) * (1 - s.num) + f * 0.05]), f, { fill: fresh > 0.02 ? mix(look.light, look.sun, 0.4) : c < 3 ? look.light : look.cream, alpha: out * dig * (c > 4 ? 0.8 : 1) }); }
  }

  // hills, one behind the other
  const ridge = (k) => range(121, (i) => { const x = lerp(x0 - 4, x1 + 4, i / 120); return [x, hill(x, k)]; }), body = (k) => [...ridge(k), [x1 + 4, y1 + 4], [x0 - 4, y1 + 4]];
  const tint = [mix(look.ground, mix(look.sea, look.rust, 0.25), 0.2 + 0.4 * day), mix(look.ground, look.sea, 0.08 + 0.22 * day), mix(look.edge, look.ground, 0.7)];
  g.poly(body(0), { fill: tint[0] }).poly(body(1), { fill: tint[1] }).poly(body(2), { fill: g.linear([0, 10], [0, 100], [[0, tint[2]], [1, look.edge]]) });
  g.line(ridge(0), { stroke: mix(look.sun, tint[0], 1 - 0.55 * day), width: 1, alpha: 0.7 }).line(ridge(1), { stroke: mix(look.sea, look.light, 0.3), width: 0.9, alpha: 0.35 });
  // the Sun, seen through the ground, with lines of depth
  const seen = 1 - Math.max(s.num, pour), lowSun = phase(-s.sun, 0, 3) * seen, deep = (h) => range(41, (i) => { const az = rad(lerp(-70, 78, i / 40)), c = cos(rad(h)), k = (2 * R) / (1 + c * cos(az)); return [c * sin(az) * k, -sin(rad(h)) * k]; });
  g.with({ clip: body(2) }, () => {
    g.glow(S, 95, look.sun, 0.5 * lowSun).glow(S, 40, look.light, 0.4 * lowSun);
    for (const h of [-6, -12, -18]) g.line(deep(h), { stroke: look.cream, width: 0.9, dash: [2, 6], alpha: 0.35 * s.free * (1 - pour) });
  });
  g.circle(S, 9.5, { fill: g.radial(S, 9.5, [[0, mix(look.sun, look.light, 0.7)], [0.7, look.sun], [1, mix(look.sun, look.rust, 0.6)]]), alpha: 0.95 * seen });
  if (s.free > 0.01) g.label(`${Math.round(d)}° below the horizon`, add(S, [(9.5 + 16 * px) * (env.tall ? -1 : 1), 0]), { anchor: env.tall ? "end" : "start", size: 16, color: look.cream, alpha: s.free * (1 - phase(pour, 0, 0.4)) });
  if (pour > 0) rain(g, look, s, env, (n) => place(STARS[PICK[n]].ra, STARS[PICK[n]].dec, sky));
  // a bare tree and somebody looking up. When the light comes down, it catches their edges.
  const T = [-168, hill(-168, 2) + 2], man = tall ? 65 : 42, M = [man, hill(man, 2) + 1], B = P(place(88.8, 7.4, sky), [man + (tall ? 70 : 110) * (s.near * 2 - 1), -150], pour), wood = (at, color) => g.with({ at, scale: 1.05 }, () => { for (const b of TREE) g.line(b.pts, { stroke: color, thick: Math.max(b.w, 0.45), cap: "round" }); }), bright = phase(called(s, 1), 0.7, 1);
  if (bright > 0) wood(add(T, [0.7, -0.2]), mix(look.edge, look.sun, 0.75 * bright));
  wood(T, look.edge);
  watcher(g, look, M, 30, B, { color: look.edge, point: 0.9 * Math.max(1 - pour, s.place), rim: mix(mix(look.sun, look.ground, 0.55 - 0.4 * day), look.light, 0.45 * pour) });
}
