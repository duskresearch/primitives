// Light runs down a falling stream of water and cannot get out of its side. A lamp in still water shows why: past 49 degrees there is
// no flatter way out. Every bounce is traced, and the share of light turned back at each one comes from the Fresnel equations.
import { P, add, clamp, dist, dot, lerp, mirror, mod, polar, rad, range, refract, smooth, sub, unit } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { block, into, lamp, lampAt, light, parallel, ray, slab, trace, turned, wall } from "./parts.mjs";

const WATER = 1.333, GLASS = 1.5, UP = -Math.PI / 2, LIMIT = Math.asin(1 / WATER);
/** Light inside a clear thing meets the air at angle i. Gives the share that is turned back, 0 to 1. */
const turnedBack = (i, n) => { const s = n * Math.sin(i); if (s >= 1) return 1; const c = Math.cos(i), k = Math.sqrt(1 - s * s); return (((n * c - k) / (n * c + k)) ** 2 + ((c - n * k) / (c + n * k)) ** 2) / 2; };
/** Follows one ray from edge to edge inside. Gives the points, the light left on each piece, and what gets out on the way. */
function inside(o, d, faces, n, max = 60) {
  const path = [o], left = [1], out = []; let I = 1, end = null; d = unit(d);
  for (let k = 0; k < max; k++) {
    let best = null; for (const f of faces) { const h = f.meet(o, d); if (h && h.t > 1e-3 && (!best || h.t < best.t)) best = { ...h, end: f.end }; }
    if (!best) break; path.push(best.p); if (best.end) { end = { p: best.p, d, n: best.n, share: I }; break; }
    const R = turnedBack(Math.acos(clamp(Math.abs(dot(d, best.n)))), n), e = R < 1 && refract(d, best.n, n); if (e) out.push({ p: best.p, d: e, share: I * (1 - R) });
    I *= R; left.push(I); d = mirror(d, best.n); o = best.p;
  }
  return { path, left, out, end };
}

// ---- the stream: water leaves the hole level, falls on a parabola, and thins as it speeds up
const K = 0.00175, WIDE = 54, FALL = 424, FAR = Math.sqrt(FALL / K);
const flow = (x) => { const m = 2 * K * x, l = Math.hypot(1, m); return { p: [x, K * x * x], n: [m / l, -1 / l], w: WIDE / Math.sqrt(l) }; };
const edge = (k, a = 0, b = FAR, n = 90) => range(n + 1, (i) => { const f = flow(lerp(a, b, i / n)); return add(f.p, f.n, (k * f.w) / 2); });
const TOP = edge(1, 0, FAR, 200), LOW = edge(-1, 0, FAR, 200), faces = (pts) => pts.slice(1).map((p, i) => wall(pts[i], p));
const RAYS = range(13, (i) => inside([-120, lerp(-17, 17, i / 12)], [1, 0], [...faces(TOP), ...faces(LOW), { ...wall(TOP.at(-1), LOW.at(-1)), end: true }], WATER));

// ---- the glass thread: straight, then an arc of fixed length bent through any angle, then straight again
const ARC = 280, TAIL = 70, THICK = 46;
function threadAt(bend) {
  const a = rad(bend), R = ARC / a, c = [0, R], u = [Math.cos(a), Math.sin(a)], v = [u[1], -u[0]], e = polar(R, UP + a, c), H = THICK / 2;
  const bow = (r) => ({ meet(p, d) { const w = sub(p, c), b = dot(w, d), q = b * b - dot(w, w) + r * r; if (q < 0) return null; for (const t of [-b - Math.sqrt(q), -b + Math.sqrt(q)]) { if (t < 1e-3) continue; const h = add(p, d, t), k = mod(Math.atan2(h[1] - c[1], h[0] - c[0]) - UP + 1e-6, 2 * Math.PI); if (k <= a + 2e-6) return { t, p: h, n: unit(sub(h, c)) }; } return null; } });
  const side = (k) => [[-900, -k * H], ...range(61, (i) => polar(R + k * H, UP + (a * i) / 60, c)), add(add(e, v, k * H), u, TAIL)], A = side(1), B = side(-1);
  return { A, B, u, v, end: add(e, u, TAIL), H, R, faces: [wall(A[0], A[1]), wall(B[0], B[1]), bow(R + H), bow(R - H), wall(A.at(-2), A.at(-1)), wall(B.at(-2), B.at(-1)), { ...wall(A.at(-1), B.at(-1)), end: true }], strip: (k) => range(A.length, (i) => P(B[i], A[i], (k + 1) / 2)) };
}
const SLANTS = range(11, (i) => [lerp(-17, 17, (i * 4 % 11) / 10), lerp(-11, 11, i / 10)]);

// ---- the page is one tall scene: the stream falls into its bowl, and the still water and the glass thread wait below. The camera follows
// the water down. Each place is measured from the hole in the tank. via: the point the camera bends toward on its way there.
const PLACE = { tank: { at: [492, 900], via: [428, 256] }, thread: { at: [350, 800], via: [401, 306] } }, PLACE_TALL = { tank: { at: [492, 1200], via: [508, 340] }, thread: { at: [350, 1080], via: [315, 470] } };
const along2 = ({ at, via }, k) => [2 * k * (1 - k) * via[0] + k * k * at[0], 2 * k * (1 - k) * via[1] + k * k * at[1]];
/** Draws a scene moved by d. What is off the page is skipped, so the page's edges have to move with it. */
function moved(g, d, draw) { const keep = g.env.view; g.env.view = keep.map((v, i) => v - d[i % 2]); g.with({ at: d }, draw); g.env.view = keep; }
const runs = (T) => SLANTS.map(([y, d]) => inside([-880, y], [Math.cos(rad(d)), Math.sin(rad(d))], T.faces, GLASS, 90)), arrived = (list) => list.reduce((k, r) => k + (r.end?.share ?? 0), 0) / list.length, through = (bend) => arrived(runs(threadAt(bend)));
/** A large line in rows that hold together, so a phone gives it the full width. */
const rows = (...r) => r.map((s) => s.replaceAll(" ", "\u00a0")).join("\n");

export default {
  ask: "How can falling water carry light around a bend?",
  live: true, still: 0.6,
  opening: { bench: 1, look: 0, tank: 0, a: 0, fan: 0, thread: 0, bend: 78 },
  frame: [-400, -235, 960, 740], tall: [-276, -470, 876, 1100],
  title: { frame: [-424, -250, 1024, 768], room: [0.335, 0.093, 0.996, 0.887], tall: [-58, -250, 664, 770], tallRoom: [0, 0.06, 1, 0.75] },
  beats: [
    { say: "A lamp shines through a tank of water and out of a hole. The water falls in a curve, and the light goes with it.", at: "r", set: {}, frame: [-436, -270, 1060, 800], tall: [-276, -520, 876, 1100] },
    { say: "Look inside. Light runs straight until it meets the edge of the water, and there it turns back. Outside there is only air.", at: "r", set: { look: 1 }, frame: [70, -34, 236, 226], tall: [92, -60, 190, 280] },
    { say: "Take a tank of still water. Shine a lamp straight up, and nearly all the light goes out into the air.", at: "l", set: { tank: 1, a: 0 }, frame: [-292, -250, 622, 530], tall: [-218, -375, 482, 740] },
    { say: "Lean the lamp over. The light that gets out leans over even more.", at: "l", set: { tank: 1, a: 36 } },
    { say: "At 49 degrees the light that gets out lies flat along the water. There is no flatter way to go.", at: "l", set: { tank: 1, a: 48.55 }, frame: [-290, -160, 500, 410], tall: [-218, -375, 482, 740] },
    { say: rows("Lean past 49 degrees,", "and no light gets out", "at all."), size: "l", at: "l", set: { tank: 1, a: 62 }, frame: [-292, -250, 622, 530], tall: [-218, -375, 482, 740] },
    { say: "A bare bulb shines at every slant at once. The light in the middle gets out. All the rest is trapped, under a surface that sends back more light than a silver mirror.", at: "bl", set: { tank: 1, a: 62, fan: 1, bench: 0 }, frame: [-300, -190, 600, 380], tall: [-200, -300, 400, 690] },
    { say: "In the stream, light always meets the edge at a flat slant. So it turns back again and again, all the way down.", at: "l", set: { bench: 0, fan: 1, a: 62 }, frame: [150, 60, 440, 450], tall: [190, -70, 400, 590] },
    { say: "Glass does this too. Light only grazes the edge of a thread as thin as a hair, so it stays in, around corners and under an ocean.", at: "r", set: { bench: 0, thread: 1, bend: 78 }, frame: [-300, -150, 590, 560], tall: [-150, -280, 460, 690] },
  ],
  play: { say: "Pull the end of the glass around and find the bend where light starts to get out. There it meets the edge too steeply to stay in.", at: "r", set: { bench: 0, thread: 1, bend: 166 }, tall: [-200, -280, 460, 690] },
  handles: [{ key: "bend", min: 64, max: 225, label: "How far the glass thread is bent, in degrees", from: 10, value: (s) => `Bent ${Math.round(s.bend)} degrees, and ${Math.round(through(s.bend) * 100)} percent of the light gets through`, at: (s) => { const T = threadAt(s.bend); return add(T.end, T.u, -26); } }],
  draw(g, s, env) {
    const to = env.tall ? PLACE_TALL : PLACE, cam = add(along2(to.tank, s.tank), along2(to.thread, s.thread));
    if (s.tank < 0.999 && s.thread < 0.999) moved(g, [-cam[0], -cam[1]], () => stream(g, s, env));
    if (s.tank > 0) moved(g, sub(to.tank.at, cam), () => tank(g, s, env));
    if (s.thread > 0) moved(g, sub(to.thread.at, cam), () => thread(g, s, env));
  },
  notes: {
    answer: "Light leaving water tips over toward the surface, and the more it slants, the flatter it comes out. Past 49 degrees there is no flatter direction left, so the surface turns all of it back. That is called total internal reflection. In a thin stream that bends gently, the light meets the edge past that angle, so it bounces along inside.",
    meet: [
      ["Undersea cables", "Most messages between continents cross the ocean as flashes of light in threads of glass, each about as thick as a hair."],
      ["Looking up from a pool", "From underwater, the whole sky fits into one round window above you. Around it, the surface is a mirror that shows the pool."],
      ["Diamonds", "Light inside a diamond is turned back at any slant past 24 degrees. It bounces from face to face before it finds a way out, and the stone sparkles."],
      ["A lecture hall", "In the early 1840s Jean-Daniel Colladon lit up a falling stream of water like this one, so that a full hall could see it. The light stayed inside and followed the curve."],
    ],
    number: ["49°", "The slant past which light cannot leave water, measured from a line straight up. For ordinary glass it is 42 degrees."],
    wrong: ["The moving water carries the light along.", "Light goes straight from edge to edge, about a hundred million times faster than the water. The stream only gives it a shape to stay inside."],
    about: { name: "Total internal reflection", wiki: "https://en.wikipedia.org/wiki/Total_internal_reflection" }, see: ["optics/refraction", "internet/fiber", "optics/reflection"],
  },
};

/** Water or glass drawn as a round rope: strips from one side to the other, bright at the rims. at(k) gives the line at k, -1 to 1. */
function rope(g, look, at, { glow = 0, clear = 1 } = {}) {
  const n = 14, ks = range(n + 1, (i) => Math.sin((-0.5 + i / n) * Math.PI)), lines = ks.map(at), tint = mix(look.glass, look.light, 0.5 * glow);
  for (let i = 0; i < n; i++) { const k = (ks[i] + ks[i + 1]) / 2, rim = Math.abs(k) ** 5, up = clamp(k * 0.9 + 0.1); g.poly([...lines[i], ...[...lines[i + 1]].reverse()], { fill: alpha(mix(tint, look.ground, 0.35 * (1 - up)), (0.13 + 0.42 * rim + 0.1 * up) * clear) }); }
  g.line(at(0.62), { stroke: look.ink, thick: 3, alpha: 0.3 * clear, cap: "round" }).line([at(1), at(-1)], { stroke: mix(look.glass, look.ink, 0.35), width: 1.2, alpha: 0.9 });
}
/** Rays that run inside, each piece as bright as the light left on it. */
function threads(g, look, list, { width = 1.6, strength = 1 } = {}) {
  g.with({ blend: "screen" }, () => { for (const r of list) for (let j = 1; j < r.path.length; j++) { const I = r.left[Math.min(j - 1, r.left.length - 1)] * strength; if (I < 0.03) continue; const q = [r.path[j - 1], r.path[j]]; g.line(q, { stroke: look.light, width: width * 4, alpha: 0.12 * I, cap: "butt" }).line(q, { stroke: mix(look.light, look.ink, 0.3), width, alpha: 0.85 * I, cap: "butt" }); } });
}
function leaks(g, list, color, L, k = 1, least = 0.02) {
  g.with({ blend: "screen" }, () => { for (const r of list) for (const o of r.out) { if (o.share < least) continue; const b = add(o.p, o.d, L); for (const [w, a] of [[5, 0.14], [1.7, 1]]) g.line([o.p, b], { stroke: g.linear(o.p, b, [[0, alpha(color, a * k * Math.sqrt(o.share))], [1, alpha(color, 0)]]), width: w, cap: "butt" }); } });
}

function stream(g, s, { look, t, tall }) {
  const L = tall ? -132 : -236, X = L - (tall ? 22 : 60), M = tall ? -140 : -190; // a shorter tank on a phone, so the whole scene fits
  const S = lampAt({ at: [X, 0], dir: 0, wide: 38 }), floor = 494, bowl = flow(FAR).p, box = [[L, -214], [-6, -214], [-6, 62], [L, 62]], e = into(74);
  const near = s.look, D = [bowl[0], FALL + 2];
  // table and bowl
  const bench = (f) => s.bench > 0 && g.with({ alpha: s.bench }, f); g.shadow([bowl[0], floor + 6], 150, 24, 0.75);
  bench(() => { g.shadow([M, floor + 4], 150, 24, 0.75);
  g.with({ at: [M, floor], rot: UP }, () => turned(g, look, [[0, 78], [10, 78], [16, 66], [26, 24], [40, 15], [floor - 168, 11], [floor - 128, 16], [floor - 112, 30], [floor - 84, 74]], look.brass, { rot: UP, creases: [1, 2, 4, 6, 7] }));
  slab(g, look, [[X - 124, 66], [-4, 66], [-4, 84], [X - 124, 84]], look.iron, { deep: 78, hatch: 6 }); });
  basin(g, look, D, floor, "back", t);
  // tank, lamp and light
  bench(() => { g.poly(box.map((p) => add(p, e)), { fill: alpha(look.glass, 0.05), stroke: look.glass, width: 0.9, alpha: 0.6 });
  lamp(g, look, S, { stand: 32, part: "back" });
  const pool = [[L, -178], [-6, -178], [-6, 62], [L, 62]]; block(g, look, pool, { deep: 74 });
  const beam = parallel([X, -17], [X, 17], 0, 13, [], { far: -X }); g.with({ alpha: 1 - 0.6 * near }, () => light(g, look, beam, { strength: 0.85, lines: 0.3, soft: 1, reach: 330, halo: 70 })); });
  rope(g, look, (k) => edge(k), { glow: 0.7 });
  for (let i = 0; i < 26; i++) { const f = flow((FAR * (i + 0.7)) / 26); g.glow(f.p, 88, look.light, 0.17 * smooth(i / 5) * (1 - near)); }
  threads(g, look, RAYS.map((q) => ({ ...q, path: [[L, q.path[0][1]], ...q.path.slice(1)] })), { width: 1.3, strength: lerp(0.8, 0.16, near) }); leaks(g, RAYS, look.light, 90, 0.7 * (1 - near));
  // water on the move: every drop keeps its sideways speed, so marks travel evenly across the page
  g.with({ blend: "screen" }, () => { for (let i = 0; i < 26; i++) { const x = mod(i * 77.7 + t * 90, FAR + 30) - 15, a = clamp(x, 0, FAR), b = clamp(x + 16, 0, FAR); if (b - a > 2) g.line(edge(lerp(-0.8, 0.8, mod(i * 0.618, 1)), a, b, 6), { stroke: look.ink, thick: 1.4, alpha: 0.26, cap: "round" }); } });
  if (near > 0) g.with({ alpha: near }, () => { // two rays picked out, with the slant marked where one of them turns
    for (const i of [3, 10]) { const q = RAYS[i], n = q.path.length; ray(g, look, q.path.slice(0, n - 1), { width: i === 10 ? 3.2 : 2, strength: i === 10 ? 1 : 0.55 }); }
    const q = RAYS[10].path, j = q.findIndex((v, i) => i > 1 && v[0] > 150), at = q[j], to = (v) => Math.atan2(v[1] - at[1], v[0] - at[0]), a = to(q[j - 1]), b = to(q[j + 1]), f = flow(at[0]), wallOn = Math.atan2(2 * K * at[0], 1), flat = [wallOn, wallOn + Math.PI], near2 = (v) => flat.reduce((m, w) => (Math.abs(Math.sin((v - w) / 2)) < Math.abs(Math.sin((v - m) / 2)) ? w : m), flat[0]);
    for (const v of [a, b]) { const w = near2(v), k = v + mod(w - v + Math.PI, 2 * Math.PI) - Math.PI; g.wedge(at, 34, Math.min(v, k), Math.max(v, k), { fill: look.enamel, alpha: 0.5 }).arc(at, 34, Math.min(v, k), Math.max(v, k), { stroke: look.enamel, width: 2.4 }); }
    g.glow(at, 13, look.light, 0.8);
  });
  // front of the tank: a brass collar around the hole
  bench(() => { g.poly([[-6, -214], [0, -214], [0, 62], [-6, 62]], { fill: alpha(look.glass, 0.5), stroke: mix(look.glass, look.ink, 0.2), width: 1 }).poly([[L - 6, -214], [L, -214], [L, 62], [L - 6, 62]], { fill: alpha(look.glass, 0.4), stroke: mix(look.glass, look.ink, 0.2), width: 1 });
  g.line([[[L, -214], [-6, -214], add([-6, -214], e)], [[L, -214], add([L, -214], e)]], { stroke: look.glass, width: 1, alpha: 0.6 });
  for (const k of [-1, 1]) g.rect(-12, k > 0 ? WIDE / 2 : -WIDE / 2 - 12, 24, 12, { fill: g.linear([0, k * 27], [0, k * 39], [[0, shade(look.brass, 0.2)], [1, shade(look.brass, -0.3)]]), stroke: look.edge, width: 1 });
  lamp(g, look, S, { stand: 32, part: "front" }); });
  basin(g, look, D, floor, "front", t);
}
/** The bowl the water lands in. */
function basin(g, look, [x, y], floor, part, t) {
  const R = 96, q = 0.2, top = y - 8, half = (a, b, r = R) => range(33, (i) => { const k = lerp(a, b, i / 32); return [x + r * Math.cos(k), top + r * q * Math.sin(k)]; });
  if (part === "back") {
    g.ellipse([x, top], R, R * q, { fill: shade(look.enamel, -0.45), stroke: look.edge, width: 1 });
    g.ellipse([x, top + 5], R - 7, (R - 7) * q, { fill: g.radial([x, top + 5], R, [[0, mix(look.glass, look.light, 0.85)], [0.35, mix(look.glass, look.light, 0.5)], [1, mix(look.ground, look.glass, 0.5)]]) });
    for (let i = 0; i < 3; i++) { const k = mod(t * 0.5 + i / 3, 1); g.ellipse([x, top + 5], lerp(16, R - 9, k), lerp(16, R - 9, k) * q, { stroke: look.ink, width: 1.2, alpha: 0.5 * (1 - k) }); }
    return;
  }
  const b = floor - top, body = range(21, (i) => { const k = i / 20; return [R * Math.sqrt(1 - (k * 0.94) ** 2.4), top + k * (b - 12)]; });
  const shape = [...half(Math.PI, 0), ...body.map(([r, v]) => [x + r, v]), ...body.map(([r, v]) => [x - r, v]).reverse()];
  g.rect(x - 34, floor - 16, 68, 16, { fill: g.linear([x - 34, 0], [x + 34, 0], [[0, shade(look.brass, 0.1)], [1, shade(look.brass, -0.45)]]), stroke: look.edge, width: 1.1 });
  g.poly(shape, { fill: g.linear([x - R, top], [x + R * 0.8, floor], [[0, shade(look.enamel, 0.08)], [0.3, look.enamel], [1, shade(look.enamel, -0.55)]]), stroke: look.edge, width: 1.2 }).line(half(Math.PI, 0), { stroke: shade(look.enamel, 0.4), width: 1.8 });
  g.glow([x, top + 2], 120, look.light, 0.55);
}

/** Still water with a lamp under it, on a brass arc that measures its slant. */
function tank(g, s, { look, t, tall }) {
  const W = lerp(268, 470, s.fan), B = lerp(tall ? 400 : 236, tall ? 420 : 300, s.fan), rimY = -46, a = rad(s.a), O = [0, 0], away = [Math.sin(a), Math.cos(a)], R0 = 172, S = lampAt({ at: [-away[0] * R0, away[1] * R0], dir: Math.atan2(-away[1], away[0]), wide: 38 }), sky = wall([-900, 0], [900, 0], { does: "glass", index: [1, WATER] }), e = into(80), r0 = R0 + 34;
  const body = [[-W, 0], [W, 0], [W, B], [-W, B]];
  g.shadow([20, B + 26], W + 70, 30, 0.7); slab(g, look, [[-W - 16, B + 2], [W + 16, B + 2], [W + 16, B + 22], [-W - 16, B + 22]], look.brass, { deep: 90, hatch: 6 });
  // from one lamp to a bulb: the lamp goes dark and is lifted out through the top, the bulb is let down, and then its light spreads
  const LIFT = tall ? 1000 : 760, dark = clamp(s.fan / 0.1), up = smooth((s.fan - 0.05) / 0.42) * LIFT, down = (1 - smooth((s.fan - 0.2) / 0.45)) * LIFT, far = clamp((s.fan - 0.7) / 0.3) * 790, lit = 1 - dark;
  g.line([[add([-W, rimY], e), add([W, rimY], e), add([W, B], e)], [add([-W, rimY], e), add([-W, B], e)]], { stroke: look.glass, width: 1, alpha: 0.5 });
  block(g, look, body, { deep: 80 });
  if (up < LIFT) moved(g, [0, -up], () => {
    if (tall) g.with({ at: [0, B], rot: UP }, () => turned(g, look, [[0, 40], [8, 40], [13, 7], [B - r0 - 8, 7]], look.brass, { rot: UP, creases: [1, 2] }));
    // the arc the lamp slides on, with a mark every ten degrees
    const r = R0 + 34, from = -8, to = 78, on = (d, q) => [-Math.sin(rad(d)) * q, Math.cos(rad(d)) * q], band = (q, a0 = from, a1 = to) => range(41, (i) => on(lerp(a0, a1, i / 40), q));
    g.poly([...band(r - 11), ...band(r + 11).reverse()], { fill: g.linear(on(0, r), on(78, r), [[0, shade(look.brass, -0.22)], [0.5, look.brass], [1, shade(look.brass, 0.12)]]), stroke: look.edge, width: 1.1 });
    for (let d = 0; d <= 70; d += 10) g.line([on(d, r - 11), on(d, r + (d % 30 ? -1 : 4))], { stroke: look.edge, width: 1.4 });
    const m = (LIMIT * 180) / Math.PI; g.poly([...band(r - 11, m, to), ...band(r + 11, m, to).reverse()], { fill: alpha(look.enamel, 0.85), stroke: look.edge, width: 1 });
    lamp(g, look, S, { stand: 0, on: lit });
  });
  if (lit > 0) g.with({ alpha: lit }, () => {
    const back = turnedBack(a, WATER), go = parallel(S.pt(0, -44), S.pt(0, 44), S.dir, 17, [sky], { far: 330 }), stay = parallel(S.pt(0, -44), S.pt(0, 44), S.dir, 17, [sky], { far: 330, plan: ["bounce"] });
    light(g, look, go, { strength: 0.95, lines: 0.4, only: (j) => j === 1 });
    if (back < 1) light(g, look, go, { strength: 0.95 * Math.sqrt(1 - back), lines: 0.4, only: (j) => j > 1, reach: R0 + 270, soft: 190 });
    light(g, look, stay, { strength: 0.95 * Math.sqrt(back), lines: 0.4 * Math.sqrt(back), only: (j) => j > 1, reach: R0 + 250, soft: 170 });
    g.glow(O, 60, look.light, 0.5).line([[0, -205], [0, tall ? 192 : B - 8]], { stroke: look.ink, width: 1.2, dash: [3, 5], alpha: 0.7 });
    if (s.a > 4) { const mid = polar(lerp(120, 90, clamp((s.a - 34) / 14)), Math.PI / 2 + a / 2); g.wedge(O, 66, Math.PI / 2, Math.PI / 2 + a, { fill: look.enamel, alpha: 0.4 }).arc(O, 66, Math.PI / 2, Math.PI / 2 + a, { stroke: look.enamel, width: 2.4 }).label(`${Math.round(s.a)}°`, mid, { size: 17, bold: true }); }
    // how the light is shared out
    const out = Math.asin(clamp(WATER * Math.sin(a))), pct = Math.round((1 - back) * 100), px = g.px;
    // each number keeps clear of its beam: it is set off square to the light, far enough for its own width at that slant. Below a beam it has two lines
    // light that lies nearly flat runs along the water lines, so its number moves up clear of them
    const lift = smooth((out - rad(66)) / rad(20)) * (tall ? 46 : 26) * px;
    const beside = (dir, n, L, thick) => { const two = n[1] > 0, q = Math.abs(n[0]) * (two ? 30 : 54) * px + Math.abs(n[1]) * (two ? 18 : 9) * px + thick + 9 * px; return [dir[0] * L + n[0] * q, dir[1] * L + n[1] * q]; };
    g.label(`${pct}% gets out`, add(beside([Math.sin(out), -Math.cos(out)], [-Math.cos(out), -Math.sin(out)], 182, (17 * Math.cos(out)) / Math.cos(a)), [0, -lift]), { size: 16, bold: true, alpha: clamp((1 - back) * 12) });
    g.label(`${100 - pct}%${tall ? "\n" : " "}stays in`, tall ? add(beside([Math.sin(a), Math.cos(a)], [-Math.cos(a), Math.sin(a)], 206, 17), [16 * px, 8 * px]) : beside([Math.sin(a), Math.cos(a)], [Math.cos(a), -Math.sin(a)], 158, 17), { size: 16, bold: true, alpha: clamp((s.a - 30) / 5) * clamp((back - 0.02) * 40) });
  });
  if (down < LIFT) moved(g, [0, -down], () => {
    const L = [0, 124];
    for (const d of range(37, (i) => lerp(-73.5, 73.5, i / 36))) {
      const dir = [Math.sin(rad(d)), -Math.cos(rad(d))], back = turnedBack(Math.abs(rad(d)), WATER), go = trace(L, dir, [sky], { far: 420 }), stay = trace(L, dir, [sky], { far: 420, plan: ["bounce"] }), trapped = back === 1;
      if (far <= 0) break; const first = dist(L, go[1]), rest = clamp(far - first, 0, 330);
      ray(g, look, go.slice(0, 2), { width: 1.8, strength: 0.9, glow: 0.7, heads: false, reach: Math.min(far, first) }); if (rest < 2) continue;
      const fade = (p, c, k, n) => g.with({ blend: "screen" }, () => { const q = add(p[1], unit(sub(p[2], p[1])), n); for (const [w, m] of [[6, 0.12], [1.9, 1]]) g.line([p[1], q], { stroke: g.linear(p[1], q, [[0, alpha(c, m * k)], [0.45, alpha(c, m * k)], [1, alpha(c, 0)]]), width: w, cap: "butt" }); });
      if (back < 1) fade(go, look.light, 0.95 * Math.sqrt(1 - back), rest); if (back > 0.03) fade(stay, trapped ? look.enamel : look.light, Math.sqrt(back) * 0.9, rest);
    }
    g.glow(L, 90, look.light, 0.5 + 0.4 * clamp(far / 200));
    g.with({ at: [L[0], B], rot: UP }, () => turned(g, look, [[0, 26], [8, 26], [12, 6], [B - L[1] - 24, 6], [B - L[1] - 22, 12], [B - L[1] - 10, 12]], look.brass, { rot: UP, creases: [2, 4] }));
    g.circle(L, 15, { fill: g.radial(L, 15, [[0, mix(look.light, look.ink, 0.6)], [0.6, look.light], [1, mix(look.light, look.brass, 0.4)]]), stroke: look.edge, width: 1 });
  });
  // the glass in front
  g.line([[-W + 16, 22], [-W + 16, B - 20]], { stroke: look.ink, thick: 3, alpha: 0.25, cap: "round" }).line([[-W, rimY], [-W, B], [W, B], [W, rimY]], { stroke: mix(look.glass, look.ink, 0.35), width: 1.8 }).line([[-W, rimY], [W, rimY], add([W, rimY], e)], { stroke: look.glass, width: 1, alpha: 0.6 }).line([add([-W, rimY], e), [-W, rimY]], { stroke: look.glass, width: 1, alpha: 0.6 });
}

function thread(g, s, { look }) {
  const T = threadAt(s.bend), list = runs(T), gone = arrived(list);
  leaks(g, list, look.enamel, 170);
  // light leaving the end
  const outs = list.filter((r) => r.end).map((r) => ({ out: [{ p: r.end.p, d: refract(r.end.d, r.end.n, GLASS) ?? r.end.d, share: r.end.share }] })); leaks(g, outs, look.light, 230, 0.9, 0.01); g.glow(T.end, 120, look.light, 0.75 * gone);
  rope(g, look, T.strip, { glow: 0.5 }); threads(g, look, list, { width: 1.8 });
  g.with({ at: T.end, rot: rad(s.bend) }, () => g.ellipse([0, 0], 6, T.H, { fill: g.radial([0, 0], T.H, [[0, mix(look.ink, look.light, 0.35)], [0.55, mix(look.glass, look.light, 0.9 * gone)], [1, mix(look.glass, look.light, 0.35 * gone)]]), stroke: mix(look.glass, look.ink, 0.6), width: 1.4 }));
  // the number sits inside a gentle bend and outside a tight one
  const c = polar(T.H + 58 * g.px, rad(s.bend) + (Math.PI / 2) * lerp(1, -1, smooth((s.bend - 96) / 34)), T.end); c[0] = Math.max(c[0], g.env.view[0] + 66 * g.px); g.label(`${Math.round(gone * 100)}%`, [c[0], c[1] - 11 * g.px], { size: 24, bold: true }).label("gets through", [c[0], c[1] + 11 * g.px], { size: 15 });
}
