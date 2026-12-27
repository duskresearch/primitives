// One flash of lightning, at night, over a village. In the village 2.5 units are 1 m, so the steeple is 40 m and the thread's reach (45 m,
// the distance lightning rods are planned with) is 112 units. The cloud hangs far lower than life so both fit on a page.
import { clamp, dist, hash, lerp, mod, phase, polar, range, smooth, spread, TAU, unit, sub, upto } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import look0 from "./look.mjs";
import { bolt, house, ice, land, onLand, rain, tower, tree, wind } from "./parts.mjs";

const REACH = 112, hill = (x) => 30 * Math.exp(-((x / 300) ** 2)) + 4 * Math.sin(x * 0.013), on = (x, z) => onLand(x, z, { hill, depth: 44 });
const CLOUD = { at: [0, -610], w: 900, h: 900, anvil: 640, seed: 6 };
// what stands in the village: [x, depth, kind, size]. Its highest point is where a spark can start.
const CHURCH = { at: on(0, 0.42), w: 67 }, OAK = { at: on(206, 0.3), h: 66 }, HOMES = [[-196, 0.62, 33, "house", 1], [-128, 0.34, 36, "house", 0], [66, 0.66, 32, "house", 0], [118, 0.36, 35, "house", 1], [318, 0.5, 40, "barn", 0], [-300, 0.42, 34, "house", 0]].map(([x, z, w, kind, flip]) => ({ at: on(x, z), w, kind, flip: !!flip }));
const TREES = [[-250, 0.8, 40, "poplar", 1], [-232, 0.86, 34, "poplar", 2], [160, 0.86, 30, "round", 3], [-66, 0.9, 30, "round", 4], [404, 0.7, 34, "round", 5], [-392, 0.6, 36, "round", 6], [470, 0.86, 40, "poplar", 7], [-520, 0.7, 30, "pine", 8], [-546, 0.8, 36, "pine", 9], [570, 0.5, 32, "round", 10]];
const STEEPLE = [CHURCH.at[0] - 0.06 * CHURCH.w, CHURCH.at[1] - 1.48 * CHURCH.w];
const HIGH = [STEEPLE, [OAK.at[0], OAK.at[1] - OAK.h * 0.97], ...HOMES.map((q) => [q.at[0] + (q.flip ? -0.2 : 0.2) * q.w, q.at[1] - (q.kind === "barn" ? 0.62 : 0.66) * q.w])], ground = (x) => [x, -hill(x) - 14];
/** Where the thread's tip is when the first thing comes within its reach, and what that thing is. */
function meets(x) { let y = ground(x)[1] - REACH, hit = ground(x); for (const p of HIGH) { const d = Math.abs(p[0] - x); if (d >= REACH) continue; const v = p[1] - Math.sqrt(REACH ** 2 - d ** 2); if (v < y) { y = v; hit = p; } } return { tip: [x, y], hit }; }
const leaderFrom = (x) => [x * 0.55 - 96, -650], light = (look) => mix(look.cloud, look.sun, 0.22);

/** A channel full of light. k is how bright. */
function blaze(g, look, pts, k, thick) { if (pts.length < 2 || k <= 0) return; const c = light(look); const n = 40; for (let i = 0; i < n; i++) { const j = (i * 17) / n; g.line(pts, { stroke: c, thick: thick * 30 * 0.835 ** j, alpha: ((0.014 + 0.0042 * j) * k * 17) / n, blend: "screen", cap: "round", join: "round" }); } g.line(pts, { stroke: shade(c, 0.85), thick: thick * (0.75 + 0.35 * k), alpha: clamp(k * 1.6), join: "round" }); }
/** The same path with finer kinks between its corners, so it holds up seen from close by. */
const crackle = (pts) => pts.flatMap((p, i) => { const b = pts[i + 1]; if (!b) return [p]; const a = pts[i - 1] ?? p, c = pts[i + 2] ?? b; return range(5, (j) => { const u = j / 5, h = (k) => 0.5 * (2 * p[k] + (b[k] - a[k]) * u + (2 * a[k] - 5 * p[k] + 4 * b[k] - c[k]) * u * u + (3 * p[k] - a[k] - 3 * b[k] + c[k]) * u ** 3); return [h(0) + 0.2 * spread(i * 5 + j, 121), h(1) + 0.12 * spread(i * 5 + j, 122)]; }); });
/** A small spark reaching from a high point toward the tip. */
const feeler = (from, to, L, seed, t, live = 0) => { const d = unit(sub(to, from)), n = 9; return range(n + 1, (i) => { const u = i / n, w = (i && 0.11) * L * u ** 0.5 * (spread(i, seed) + 0.25 * live * Math.sin(t * 7 + i * 2 + seed)); return [from[0] + d[0] * L * u - d[1] * w, from[1] + d[1] * L * u + d[0] * w]; }); };
/** A plus or minus sign on a small round token. */
const sign = (g, look, p, r, plus, a = 1) => { if (a <= 0.01) return; const c = plus ? mix(look.sun, look.cloud, 0.25) : mix(look.cold, look.cloud, 0.42); g.circle(p, r, { fill: c, stroke: look.edge, width: 1.1, alpha: a }); g.line(plus ? [[[p[0] - r * 0.55, p[1]], [p[0] + r * 0.55, p[1]]], [[p[0], p[1] - r * 0.55], [p[0], p[1] + r * 0.55]]] : [[p[0] - r * 0.55, p[1]], [p[0] + r * 0.55, p[1]]], { stroke: look.edge, thick: r * 0.24, alpha: a }); };

/** A place on the path of the story's flash, for the close-up. */
const NEAR = bolt(null, look0, { from: [leaderFrom(40)[0], -640], to: meets(40).tip, seed: 9, rough: 0.17, alpha: 0 })[29];

/** A lump of soft hail: many frozen drops stuck together, so it is dull, pitted and never quite round. */
const LUMP = range(72, (i) => { const n = (i / 72) * TAU; return polar(1 + 0.045 * Math.sin(2 * n + 0.6) + 0.035 * Math.sin(3 * n + 2.1) + 0.022 * Math.sin(7 * n) + 0.016 * Math.sin(11 * n + 1) + 0.01 * spread(i, 131), n); });
const PITS = range(64, (i) => [polar(0.9 * Math.sqrt((i + 0.5) / 64), i * 2.39996), 0.045 + 0.05 * hash(i, 132)]).filter(([p]) => Math.abs(p[0]) > 0.5 || Math.abs(p[1]) > 0.21);
function hail(g, look, at, r, mark = 0, a = 1, plain = false) {
  const B = LUMP.map(([x, y]) => [x * r, y * r]), dull = mix(look.cloud, look.storm, 0.5), near = clamp(r / g.px / 26 - 0.5);
  g.with({ at, alpha: a }, () => {
    g.poly(B, { fill: g.radial([0, 0], r * 1.25, [[0, shade(look.cloud, 0.85)], [0.45, look.cloud], [0.8, mix(look.cloud, look.storm, 0.32)], [1, dull]], [-r * 0.42, -r * 0.48]) });
    if (!plain) g.with({ clip: B }, () => PITS.forEach(([[x, y], q], i) => { const k = i % 4 ? near : 1; if (k <= 0) return; g.circle([x * r, y * r], q * r, { fill: mix(look.cloud, look.storm, 0.42), alpha: 0.55 * k }).circle([(x + 0.24 * q) * r, (y + 0.28 * q) * r], q * r * 0.86, { fill: mix(shade(look.cloud, 0.6), look.storm, 0.06 + 0.3 * clamp(x + y)), alpha: 0.9 * k }); }));
    g.poly(B, { stroke: look.edge, width: 1.3 });
    if (mark > 0) g.line([[-0.36 * r, 0], [0.36 * r, 0]], { stroke: look.ink, thick: r * 0.15, alpha: mark });
  });
}
// inside the cloud: hail hangs in the rising air, crystals fly up and glance off it. [x, y, size, when, and which side it is struck on]
const HAIL = [0, -1060], PAIRS = [[-20, 0, 1, 0.43], [-94, 30, 0.8, 0.31], [-92, -58, 0.74, 0.12], [26, -70, 0.78, 0.2], [-140, -18, 0.9, 0.78], [-62, 98, 0.72, 0.85], [-122, 84, 0.86, 0.4], [-36, -98, 0.7, 0.7], [-178, 44, 0.8, 0.05], [-182, -66, 0.74, 0.55]], HIT = 0.45;
const KNOCKS = PAIRS.flatMap(([x, y, k, w], i) => (i ? [[x, y, k, w, i % 2 ? -1 : 1]] : [[x, y, k, w, -1], [x, y, k * 0.9, w + 0.42, 1], [x, y, k * 0.8, w + 0.84, -1]]));
/** Where a lump hangs. In the close-up the others stand farther off. */
const rest = ([x, y, , w], t, q) => [HAIL[0] - 20 + (x + 20) * (1 + 0.6 * q), HAIL[1] + y * (1 + 0.6 * q) + 1.6 * Math.sin(t * 1.3 + w * 9)];
function knock(g, look, [x, y, k, w, m], t, q) {
  const u = mod(t * 0.2 + w, 1), big = PAIRS.find((p) => p[0] === x && p[1] === y), R = 15 * big[2], r = 11 * k, P = rest(big, t, q), a = Math.PI / 2 + m * -1.05, touch = [P[0] + Math.cos(a) * (R + r * 0.8), P[1] + Math.sin(a) * (R + r * 0.8)];
  const c = u < HIT ? [touch[0] + m * 22 * k * (1 - u / HIT) ** 1.2, touch[1] + 92 * k * (1 - u / HIT)] : (() => { const v = (u - HIT) / (1 - HIT); return [touch[0] + m * (big === PAIRS[0] ? 12 : 25) * k * smooth(clamp(v * 3.2)), touch[1] - 118 * k * v ** 1.35]; })();
  const end = clamp(Math.min(u, 1 - u) * 11), sign = q * phase(u, HIT + 0.02, HIT + 0.1) * (1 - phase(u, 0.93, 1)), rot = u * 4 + w * 6, hop = clamp((u - HIT) / 0.13);
  ice(g, look, { at: c, r, rot, alpha: end }); if (sign > 0) ice(g, look, { at: c, r, rot, charge: 1, alpha: end * sign });
  const pop = Math.exp(-Math.abs(u - HIT - 0.012) * 42) * q, e = [P[0] + Math.cos(a) * R, P[1] + Math.sin(a) * R];
  if (pop > 0.03) { g.glow(e, 20 * k, look.sun, 0.9 * pop); g.line(range(7, (i) => { const n = a + ((i - 3) * TAU) / 14; return [[e[0] + Math.cos(n) * 4 * k, e[1] + Math.sin(n) * 4 * k], [e[0] + Math.cos(n) * (6 + 6 * pop) * k, e[1] + Math.sin(n) * (6 + 6 * pop) * k]]; }), { stroke: shade(look.sun, 0.4), width: 1.6, alpha: pop }); }
  if (q > 0.01 && hop > 0 && hop < 1) { const z = smooth(hop), A = [touch[0], touch[1] - 2 * k]; sign2(g, look, [lerp(A[0], P[0], z), lerp(A[1], P[1], z) - 7 * k * Math.sin(z * Math.PI)], 3.1 * k, q * clamp(hop * 6) * clamp((1 - hop) * 5)); }
}
/** The little share of minus charge that hops from the crystal to the hail. */
const sign2 = (g, look, p, r, a) => sign(g, look, p, r, false, a);
/** The ragged underside of the storm. */
const RAGS = range(50, (i) => { const u = ((i + 0.5) / 50) * 2 - 1, k = hash(i, 143) ** 1.4; return [u * 534 + 8 * spread(i, 141), -609 - 8 * k + 4 * spread(i, 142), (17 + 26 * k) * (1 - 0.3 * Math.abs(u) ** 9)]; }).sort((a, b) => hash(Math.round(a[0]), 144) - hash(Math.round(b[0]), 144));
function rags(g, look, lit, x0) {
  const v = g.env.view, L = RAGS.filter(([x, y, r]) => x + r > v[0] && x - r < v[2] && y + r > v[1]), dark = mix(look.storm, look.night, 0.42);
  for (const [x, y, r] of L) { g.circle([x, y], r, { fill: dark, stroke: look.edge, width: 1.2 }); }
  for (const [x, y, r] of L) { const c = mix(mix(look.storm, look.night, 0.2), look.cloud, 0.08 + 0.4 * lit * Math.exp(-(((x - x0) / 330) ** 2))); g.circle([x, y], r, { fill: g.linear([x - r * 0.4, y - r], [x + r * 0.3, y + r], [[0, shade(c, 0.1)], [0.5, c], [1, mix(c, look.night, 0.55)]]) }); }
}
const NAMES = ["the steeple", "the big tree", "a house", "a house", "the house behind the church", "the house in front", "the barn", "a house"], struck = (x) => { const i = HIGH.indexOf(meets(x).hit); return i < 0 ? "open ground" : NAMES[i]; };

export default {
  ask: "Lightning seems to fall from the sky. What if the bright flash climbs?",
  live: true, still: 0.42,
  opening: { ice: 0, q: 0, sort: 0, charge: 0, pull: 0, lead: 0, feel: 0, flash: 0, after: 0, blast: 0, x: 40, mine: 0, far: 0 },
  frame: [-520, -760, 1040, 860], tall: [-330, -760, 660, 900],
  title: { set: { lead: 1, feel: 1, flash: 1, after: 0.12 }, at: "l", flood: "night", frame: [-440, -720, 820, 770], room: [0.24, 0, 1.08, 1.02], tall: [-250, -700, 500, 770] },
  beats: [
    { say: "High in a storm cloud, lumps of soft hail hang in the rising air. Light ice crystals blow up past them, and the two keep knocking together.", set: { ice: 1 }, flood: "night", frame: [-176, -1146, 224, 172], tall: [-96, -1160, 148, 200], at: "r" },
    { say: "Each knock rubs off a little electric charge. The hail is left negative and the crystal flies off positive.", set: { ice: 1, q: 1 }, frame: [-70, -1095, 92, 72], tall: [-58, -1106, 76, 96], at: "r", flood: "night" },
    { say: "The wind carries the crystals to the top. The heavy hail stays low. Soon the top of the cloud is positive and the bottom is negative.", set: { q: 1, sort: 1, charge: 1 }, frame: [-560, -1570, 1140, 1000], tall: [-470, -1560, 940, 1050], at: "l", flood: "night" },
    { say: "Opposites attract. The negative bottom of the cloud, far higher up than drawn here, pulls positive charge through the ground into the steeple and the trees. The air between them blocks the way.", set: { q: 1, sort: 1, charge: 1, pull: 1 }, frame: [-470, -790, 940, 870], tall: [-320, -790, 640, 900], at: "r", flood: "night" },
    { say: "Then the pull grows too strong and the air begins to give way. A faint thread feels downward, about 50 meters (160 feet) at a time, and forks as it goes.", set: { q: 1, sort: 1, charge: 0.7, pull: 1, lead: 0.74 }, frame: [-330, -700, 640, 640], tall: [-240, -690, 480, 700], at: "l", flood: "night" },
    { say: "Close to the ground, its pull is so strong that sparks rise to meet it from the highest things around. The first to touch it wins.", set: { charge: 0, pull: 1, lead: 1, feel: 1 }, frame: [-128, -262, 384, 250], tall: [-92, -270, 200, 262], at: "r", flood: "night" },
    { say: "They touch. The charge drains from the bottom first, so the bright flash climbs.", size: "l", set: { lead: 1, feel: 1, flash: 1 }, frame: [-440, -700, 820, 760], tall: [-260, -700, 520, 770], at: "l", flood: "night" },
    { say: "The path is about as wide as your thumb, and the air in it reaches 30,000 °C (54,000 °F). That air bursts outward faster than sound. You hear the burst as thunder.", set: { lead: 1, feel: 1, flash: 1, after: 0.1, blast: 1 }, frame: [NEAR[0] - 15, NEAR[1] - 13, 32, 26], tall: [NEAR[0] - 12, NEAR[1] - 16, 24, 32], at: "r", flood: "night" },
    { say: "The climb is over\ntoo fast for anyone to see.", set: { lead: 1, feel: 1, flash: 1, after: 0.12, far: 1 }, frame: [-700, -1590, 1400, 1700], tall: [-600, -1620, 1200, 1760], at: "l", flood: "night" },
  ],
  play: { say: "Drag the thread and press Strike. It takes the first thing within its reach, about 45 meters (150 feet). In this drawing one of the two houses beside the church is never hit. Find it.", set: { lead: 1, feel: 1, mine: 1, x: 96, flash: 0, after: 0, blast: 0, far: 0 }, frame: [-420, -440, 860, 490], tall: [-324, -690, 648, 620], at: "bl", flood: "night" },
  handles: [{ key: "x", min: -300, max: 300, label: "Where the thread comes down", value: (s) => `The thread is ${Math.round(Math.abs(s.x - STEEPLE[0]) / 2.5)} meters to the ${s.x < STEEPLE[0] ? "left" : "right"} of the steeple. The first thing in its reach is ${struck(s.x)}`, from: 10, at: (s) => meets(s.x).tip }],
  buttons: [{ name: "strike", label: "Strike", says: (s) => `The spark from ${struck(s.x)} meets the thread, and the flash climbs from there to the cloud`, from: 10, lasts: 2.6 }],
  thumb: 0, strip: [2, 6, 7, 9],
  draw(g, s, env) {
    const { look, view, t, px } = env, T = env.since?.strike ?? Infinity, hit = T < Infinity, wide = view[2] - view[0], all = [[view[0], view[1]], [view[2], view[1]], [view[2], view[3]], [view[0], view[3]]];
    // how bright: a flash, then two or three more down the same path, as real ones flicker
    const beat = mod(t, 6), flick = 0.62 + 0.38 * Math.max(...[0.3, 0.62, 0.86, 1.3].map((q, i) => (beat > q ? Math.exp(-(beat - q) * 7) * [1, 0.7, 0.85, 0.5][i] : 0)));
    const run = hit ? phase(T, 0.12, 0.42) : clamp((s.flash - 0.3) / 0.7), joined = hit ? phase(T, 0, 0.12) : phase(s.flash, 0.04, 0.3), glowing = hit ? run * (0.42 + 0.58 * Math.max(...[0.42, 0.72, 1.02].map((q) => (T > q - 0.05 ? Math.exp(-Math.max(0, T - q) * 6) : 0)))) : run * lerp(1, flick, clamp(s.after * 8));
    const M = meets(s.x), from = leaderFrom(s.x), top = [from[0], -640];
    g.poly(all, { fill: g.radial([M.tip[0] + 60, -330], 640, [[0, alpha(mix(look.storm, look.ground, 0.4), 0.7 * glowing)], [1, alpha(look.storm, 0)]]) });
    const inside = phase(s.ice, 0.3, 0.8), high = view[3] - view[1], hush = env.tall ? () => 1 : ([x, y]) => clamp(Math.max(0.63 - (x - view[0]) / wide, Math.abs((y - view[1]) / high - 0.5) - 0.12) / 0.03);
    if (s.far > 0.01) for (let i = 0; i < 90; i++) { const p = [spread(i, 151) * 2300, -1000 - 1500 * hash(i, 152)]; g.dot(p, 0.6 + 1.1 * hash(i, 153) ** 3, look.cloud, { alpha: 0.75 * s.far * (0.3 + 0.7 * hash(i, 154)) }); }
    // the village, painted for daylight and then covered with night
    if (view[3] > -262) {
      land(g, look, { x0: -4000, x1: 4000, hill, depth: 44, cut: 420, patch: 74, seed: 5 });
      const things = [...HOMES.map((q) => ({ y: q.at[1] + hill(q.at[0]), f: () => house(g, look, q) })), ...TREES.map(([x, z, h, kind, seed]) => ({ y: -z * 44, f: () => tree(g, look, { at: on(x, z), h: h * 1.25, kind, seed, lean: 0.05 + 0.02 * Math.sin(t * 1.7 + seed) }) })), { y: -0.42 * 44, f: () => house(g, look, { ...CHURCH, kind: "church" }) }, { y: -0.3 * 44, f: () => tree(g, look, { ...OAK, seed: 11, lean: 0.03 + 0.015 * Math.sin(t * 1.5) }) }].sort((a, b) => a.y - b.y);
      for (const q of things) q.f();
      g.poly(all, { fill: g.linear([0, -250], [0, -150], [[0, alpha(look.night, 0)], [1, look.night]]), alpha: 0.64 * (1 - 0.72 * glowing) });
      if (glowing > 0) g.glow([M.hit[0], M.hit[1]], 330, light(look), 0.32 * glowing);
      HOMES.forEach((q, i) => { if (q.kind === "barn") return; for (const x of i % 2 ? [0.52] : [0.2, 0.84]) { const W = q.w, f = q.flip ? -1 : 1, P = (a, b) => [q.at[0] + f * a * W, q.at[1] + b * W], c = 0.4 + 0.62 * x, k = -0.06 * x; g.poly([P(c - 0.043, k - 0.13), P(c + 0.043, k - 0.13), P(c + 0.043, k - 0.245), P(c - 0.043, k - 0.245)], { fill: shade(look.sun, 0.25) }); g.glow(P(c, k - 0.19), W * 0.34, look.sun, 0.5); } });
    }
    // the cloud, lit from inside when it flashes
    if (view[1] < -560) {
      if (s.far > 0.01) rain(g, look, { x0: 120, x1: 420, y0: -610, y1: -10, t, n: 190, slant: 0.12, alpha: 0.5 * s.far, long: 0.05 });
      tower(g, look, { ...CLOUD, dark: 1, flash: [top[0] + 60 * s.far, lerp(-760, -900, s.far), lerp(560, 760, s.far), Math.max(lerp(0.8, 0.95, s.far) * glowing, 0.16 * s.sort * (1 - s.ice))] });
      rags(g, look, Math.max(glowing, 0.12 * s.sort), top[0]);
    }
    if (inside > 0) {
      g.poly(all, { fill: g.linear([0, view[1]], [0, view[3]], [[0, mix(look.storm, look.night, 0.45)], [1, mix(look.storm, look.night, 0.86)]]), alpha: inside });
      if (inside > 0.02 && wide < 900) {
        for (let i = 0; i < 8; i++) wind(g, look, range(30, (k) => [-190 + i * (env.tall ? 25 : 27) + 5 * Math.sin(k * 0.42 + i), -890 - k * 11.6]), { t, n: 3, thick: 2.2, long: 0.3, speed: 0.12, color: mix(look.storm, look.ground, 0.5), alpha: 0.32 * inside, seed: i });
        for (let i = 0; i < 130; i++) { const p = [spread(i, 61) * 190, -930 - mod(hash(i, 62) * 260 + t * 9, 260)], k = hush(p); if (k > 0) g.circle(p, 0.4 + 0.8 * hash(i, 63), { fill: look.ground, alpha: 0.4 * inside * k }); }
        g.with({ alpha: inside }, () => {
          for (let i = 0; i < 16; i++) { const p = [-190 + 200 * hash(i, 161), -960 - mod(210 * hash(i, 162) + t * (i % 2 ? 7 : 1), 210)], e = clamp(Math.min(-960 - p[1], p[1] + 1170) / 20); if (i % 2) ice(g, look, { at: p, r: 4, rot: i + t * 0.3, alpha: 0.4 * e }); else hail(g, look, p, 5, 0, 0.4 * e, true); } // farther off
          for (const p of [...PAIRS].reverse()) hail(g, look, rest(p, t, s.q), 15 * p[2], s.q); for (const p of [...KNOCKS].reverse()) knock(g, look, p, t, s.q);
        });
      }
    }
    // the charge, sorted by the wind
    if (s.charge > 0.01) { const a = s.charge * phase(1 - s.ice, 0.45, 0.85); for (let i = 0; i < 64; i++) {
      const plus = i % 2 === 0, j = i >> 1, u = hash(j, plus ? 81 : 82), v = (j + 0.5) / 32, x0 = spread(i, 83) * 330, y0 = -1000 - 190 * spread(i, 84), y1 = plus ? lerp(-1120, -1430, v) : lerp(-660, -890, v), half = plus ? 220 : 340, x1 = (mod(j * 0.618 + 0.13 * u, 1) * 2 - 1) * half, k = phase(s.sort, 0.15 * u, 0.6 + 0.4 * u), p = [lerp(x0, x1, k) + 5 * Math.sin(t * 0.7 + i), lerp(y0, y1, k) + 6 * Math.sin(t * 0.9 + i * 2)];
      if (plus) ice(g, look, { at: p, r: 25 * (0.85 + 0.3 * u), rot: i + t * 0.2 * spread(i, 85), charge: 1, alpha: a }); else hail(g, look, p, 22 * (0.85 + 0.3 * u), 1, a); } }
    // the ground answers: minus is pushed away, plus gathers and climbs
    if (s.pull > 0.01 && view[3] > -160) { const a = clamp(s.pull * 4) * (1 - 0.9 * glowing) * (s.mine > 0 ? 0 : 1) * (1 - 0.35 * s.feel); for (let i = 0; i < 44; i++) { const home = lerp(-620, 620, (i + 0.5) / 44), plus = i % 2, k = phase(s.pull, 0.1 + 0.3 * hash(i, 91), 0.7 + 0.3 * hash(i, 92)), x = plus ? home * lerp(1, 0.56, k) : home + Math.sign(home || 1) * 760 * k * k; sign(g, look, [x, -hill(x) + 12 + 9 * hash(i, 93)], lerp(9.5, 7.6, s.feel), plus, a); }
      const climb = phase(s.pull, 0.55, 1); for (const [p, n, len, off] of [[STEEPLE, 4, 78, 0], [[OAK.at[0], OAK.at[1] - OAK.h], 3, 44, 0]]) for (let i = 0; i < n; i++) sign(g, look, [p[0] + off, p[1] + 13 + (i * len) / n + (len > 60 && i > 1 ? 17 : 0) + (1 - climb) * (len + 20)], 4.4, true, a * phase(climb, 0.15 + 0.1 * (n - i), 0.6 + 0.1 * (n - i))); }
    // the thread, the sparks that rise to it, and the flash
    if (s.lead > 0.01) {
      const n = 11, z = s.lead * n, step = clamp((Math.floor(z) + smooth(clamp((z % 1) * 2.2))) / n), dim = 1 - 0.75 * glowing, main = bolt(g, look, { from: top, to: M.tip, seed: 9, thick: 1.5, grow: step, glow: 0.42, alpha: 0.72 * dim * (1 - s.blast), rough: 0.17 }), tip = step >= 1 ? M.tip : main[Math.min(64, Math.max(1, Math.ceil(65 * step) - 1))];
      if (glowing < 1) g.glow(tip, 34, light(look), 0.8 * dim * (0.8 + 0.2 * Math.sin(t * 9)));
      if (s.mine > 0.01 && !hit) { g.circle(M.tip, REACH, { fill: alpha(light(look), 0.06 * s.mine), stroke: light(look), width: 1.4, dash: [2, 6], alpha: 0.75 * s.mine }); }
      const near = s.feel * phase(s.lead, 0.9, 1); if (near > 0.01) for (const p of [...HIGH, ...(HIGH.includes(M.hit) ? [] : [M.hit])]) { const d = dist(p, M.tip), won = p === M.hit; if (d > REACH * 1.9 && !won) continue; const L = near * (won ? lerp(0.5, 1, joined) * d : clamp(1.9 - d / REACH) * 46), S = feeler(p, M.tip, L, p[0] | 0, t, won ? 1 - joined : 1); if (L < 2) continue; g.glow(S.at(-1), 14, light(look), 0.7 * (won ? 1 : dim)); g.line(S, { stroke: light(look), thick: 4.4, alpha: 0.22 * dim, blend: "screen" }).line(S, { stroke: shade(light(look), 0.6), thick: won ? 1.7 : 1.2, alpha: won ? 1 : dim }); }
      if (run > 0) {
        const d = dist(M.hit, M.tip), way = crackle([...feeler(M.hit, M.tip, d, M.hit[0] | 0, 0), ...[...main].reverse().slice(1)].map((p, i, A) => { const n = s.blast > 0 && i > 1 && i < A.length - 2 ? 2 : 0; return n ? [0, 1].map((j) => lerp(p[j], (A[i - 2][j] + A[i - 1][j] + p[j] + A[i + 1][j] + A[i + 2][j]) / 5, s.blast)) : p; })), k = 0.35 + 0.65 * glowing;
        if (run > 0.55) bolt(g, look, { from: top, to: M.tip, seed: 9, thick: 1.7, glow: 0.7, alpha: phase(run, 0.55, 1) * 0.8 * k * (1 - s.blast), rough: 0.17 });
        blaze(g, look, upto(way, run), k, 3.1 * lerp(1, 0.75, s.blast)); if (run < 1) g.glow(upto(way, run).at(-1), 90, light(look), 0.9 * clamp(run * 8) * clamp((1 - run) * 8));
        g.glow(M.hit, 60, light(look), 0.8 * glowing);
        // the burst of air that becomes thunder, close up
        if (s.blast > 0.01 && wide < 260) { const a = s.blast * phase(wide, 260, 90), yAt = (y) => { let i = 1; while (i < way.length - 1 && way[i][1] > y) i++; const A = way[i - 1], C = way[i]; return lerp(A[0], C[0], clamp((y - A[1]) / (C[1] - A[1] || 1))); }, Y = range(41, (i) => lerp(view[3] + 2, view[1] - 2, i / 40)), spine = Y.map((y) => [range(9, (j) => yAt(y + (j - 4) * 1.1)).reduce((p, q) => p + q, 0) / 9, y]);
          const W = 34, fronts = [0, 1, 2].map((i) => ({ R: 2 + W * mod(t * 0.16 + i / 3, 1), u: mod(t * 0.16 + i / 3, 1) }));
          for (const { R, u } of fronts) for (const m of [-1, 1]) { const k = clamp(u * 6) * (1 - u) ** 0.7 * a; g.line(spine.map(([x, y]) => [x + m * R, y]), { stroke: mix(look.ground, look.cloud, 0.5), thick: 1.6, alpha: 0.13 * k }).line(spine.map(([x, y]) => [x + m * R, y]), { stroke: look.cloud, thick: 0.22, alpha: 0.9 * k }); }
          for (let i = 0; i < 1700; i++) { const j = hash(i, 101) * 40, m = i % 2 ? 1 : -1, y0 = lerp(view[1], view[3], hash(i, 102)), x0 = 2.3 + hash(i, 103) * W; let x = x0; for (const { R } of fronts) { const e = x0 - R; if (e < 0 && e > -W / 3) x += 2.6 * (1 + e / (W / 3)) ** 2 * (1 - R / (W + 8)); } const [sx] = spine[Math.round(j)]; const ix = Math.round(((view[3] + 2 - y0) / (view[3] - view[1] + 4)) * 40); g.dot([(spine[ix]?.[0] ?? sx) + m * x, y0], 1.1 + 1.1 * hash(i, 104), look.ground, { alpha: a * 0.75 }); }
          if (!env.tall) g.poly(all, { fill: g.linear([view[2] - wide * 0.46, 0], [view[2], 0], [[0, alpha(look.night, 0)], [0.34, alpha(look.night, 0.88)], [1, look.night]]), alpha: a }); }
      }
    }
  },
  notes: {
    answer: "Inside a storm, soft hail and ice crystals knock together and separate electric charge. The bottom of the cloud turns negative and the ground below turns positive. A faint thread of charge feels down through the air in steps. When a spark rising from the ground touches it, the charge drains, and the bright flash runs from the ground up.",
    meet: [
      ["Flicker", "One flash climbs from the ground to the cloud in less than a thousandth of a second. Often several run up the same path, a few hundredths of a second apart, and then lightning seems to shake."],
      ["Counting the seconds", "Light arrives at once and thunder takes about 3 seconds for each kilometer (5 seconds a mile). If you can count at all, the storm is close enough to be dangerous."],
      ["Lightning rods", "A rod doesn't push lightning away. It sends up the first spark, takes the strike, and leads the charge down a thick wire into the ground."],
      ["Fossil lightning", "Where lightning strikes sand it can melt it into a hollow glass tube, shaped like the path it took. It is called a fulgurite."],
    ],
    number: ["30,000 °C", "How hot the air in the path gets, 54,000 °F. That is about five times as hot as the surface of the Sun."],
    wrong: ["Lightning never strikes the same place twice.", "It often does. The Empire State Building in New York is struck about 23 times a year, because it is tall enough to send up the first spark."],
    about: { name: "Lightning", wiki: "https://en.wikipedia.org/wiki/Lightning" }, see: ["weather/thunderstorm", "electricity/static-charge", "electricity/capacitor"],
  },
};
