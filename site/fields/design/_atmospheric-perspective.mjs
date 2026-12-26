import { clamp, hash, lerp, phase, range, rad, TAU } from "../../engine/math.mjs";
import { mix, shade, alpha } from "../../engine/color.mjs";
import look from "./look.mjs";

// The view is a toy theater: five hills cut from one green paper, a sheet of air in every gap, five red balloons.
// x is right, y is away, z is up. Hill k stands k gaps away, and one gap is ten kilometers of air.
export const CREST = [150, 226, 293, 351, 408], FLEET = [[350, 630], [92, 556], [-78, 512], [214, 484], [-196, 470]], TALLFLEET = [[92, 668], [-86, 580], [44, 530], [-140, 508], [-26, 484]];
const SWELL = [40, 30, 24, 20, 40], TREE = [64, 32, 21, 16, 13], WAVE = [430, 330, 260, 210, 300];
export const gap = (tall) => (tall ? 118 : 150), wide = (s, tall) => lerp(1750, tall ? 250 : 430, s.stage);
export const size = (d, tall) => (tall ? 88 : 126) / (1 + d);

export function camera(yaw, pitch) {
  const c = Math.cos(rad(yaw)), n = Math.sin(rad(yaw)), C = Math.cos(rad(pitch)), S = Math.sin(rad(pitch));
  const p = (x, y, z) => [x * c + y * n, -(z * C + (y * c - x * n) * S)];
  return Object.assign(p, { c, n });
}
/** The frame that holds these points of the theater. */
export function around(yaw, pitch, pts, [l, t, r, b] = [0, 0, 0, 0]) {
  const q = pts.map((p) => camera(yaw, pitch)(...p)), xs = q.map((p) => p[0]), ys = q.map((p) => p[1]);
  const x = Math.min(...xs) - l, y = Math.min(...ys) - t; return [x, y, Math.max(...xs) + r - x, Math.max(...ys) + b - y];
}

// ---- the hills: rolling ground with spruces along the top, cut in one line
export const ground = (k, x) => {
  const flat = [250, 430].reduce((m, e) => m * (1 - 0.9 * Math.exp(-(((Math.abs(x) - e) / 60) ** 2))), 1), w = WAVE[k];
  return CREST[k] + SWELL[k] * flat * (0.62 * Math.sin(x / w + k * 2.1 + 0.6) + 0.34 * Math.sin((x / w) * 2.37 + k * 4.4) + 0.14 * Math.sin((x / w) * 6.1 + k));
};
const spruce = (x, z, h) => [[-0.21, 0], [-0.09, 0.31], [-0.16, 0.31], [-0.06, 0.62], [-0.1, 0.62], [0, 1], [0.1, 0.62], [0.06, 0.62], [0.16, 0.31], [0.09, 0.31], [0.21, 0]].map(([a, b]) => [x + a * h, z + (b - 0.04) * h]);
const profile = (k, drop, seed, thin) => {
  const out = [], h = TREE[k], reach = 1780; let x = -reach, i = 0;
  while (x < reach) {
    const t = h * lerp(0.62, 1.12, hash(i, seed + k)), stand = Math.sin(x / (h * 5.2) + k * 1.7 + seed) + 0.5 * Math.sin(x / (h * 2.1) + seed);
    if (stand > thin && hash(i, seed + 40 + k) > 0.16) { out.push(...spruce(x + t * 0.21, ground(k, x + t * 0.21) - drop, t)); x += t * 0.42 + h * 0.05 * hash(i, seed + 9); }
    else { out.push([x, ground(k, x) - drop]); x += h * 0.3; }
    i++;
  }
  return out;
};
const TOPS = range(5, (k) => profile(k, 0, 3, -0.25)), LOWER = range(3, (k) => profile(k, [62, 40, 32][k], 21, 0.35));
const seek = (pts, x) => { let lo = 0, hi = pts.length; while (lo < hi) { const m = (lo + hi) >> 1; if (pts[m][0] <= x) lo = m + 1; else hi = m; } return lo; };
const cutTo = (pts, k, a, b, drop = 0) => [[a, ground(k, a) - drop], ...pts.slice(seek(pts, a), seek(pts, b)), [b, ground(k, b) - drop]];

// ---- the air. Each color of light is dimmed by its own share, and air adds sky light in its place:
// seen = hill x t + sky x (1 - t), with t = exp(-share x sheets). Blue is swapped fastest.
const rgb = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), SHARE = [0.27, 0.357, 0.52];
export const SKY = mix(look.cyan, look.paper, 0.56), MIST = mix(look.paper, look.cyan, 0.1);
const airNow = (air) => { const fog = clamp((air - 1) / 1.6); return { sky: rgb(mix(SKY, MIST, fog)), share: SHARE.map((v) => lerp(v, 0.357, fog) * air) }; };
const css = (v) => `rgb(${v.map((q) => Math.round(q)).join(",")})`;
const passes = (air, n) => { const { sky, share } = airNow(air), t = share.map((v) => Math.exp(-v * n)); return { keep: css(t.map((v) => v * 255)), add: css(sky.map((v, i) => v * (1 - t[i]))), see: (c) => css(rgb(c).map((v, i) => v * t[i] + sky[i] * (1 - t[i]))) }; };

/** The share of red light that gets through n sheets of air. */
export const through = (air, n) => Math.exp(-airNow(air).share[0] * n);

/** Sheet k hangs in front of hill k. Its foot is `lift` above the floor. */
function airSheet(g, P, s, k, D, half, base, tall) {
  const y = (k - 0.5) * D, lift = clamp(s.up - (4 - k)) * 1500, z0 = s.stage < 0.001 && lift === 0 ? CREST[k - 1] - 90 : base + lift, top = 830 + lift, X = half + 14 * s.stage, q = [P(-X, y, z0), P(X, y, z0), P(X, y, top), P(-X, y, top)];
  const depth = (z) => lerp(z < CREST[k - 1] ? 1.25 : z < CREST[k] ? lerp(1.25, 1, (z - CREST[k - 1]) / (CREST[k] - CREST[k - 1])) : 1 - phase(z, 560, 820), 1, s.stage);
  const zs = s.stage > 0.98 ? [z0, top] : [z0, CREST[k - 1], CREST[k], 560, 610, 655, 700, 750, 790, top], a = P(0, y, z0), b = P(0, y, top), paint = (key) => g.linear(a, b, zs.map((z) => [clamp((z - z0) / (top - z0)), passes(s.air, depth(z))[key]]));
  g.poly(q, { fill: paint("keep"), blend: "multiply" }).poly(q, { fill: paint("add"), blend: "lighter" });
  if (s.stage > 0.01) {
    g.poly(q, { stroke: mix(look.cyan, look.edge, 0.25), width: 1, alpha: 0.75 * s.stage });
    g.line([P(X, y, z0), P(X, y, top)], { stroke: mix(look.paper, look.cyan, 0.12), thick: 2.6, alpha: s.stage }).line([P(-X, y, z0), P(X, y, z0)], { stroke: mix(look.paper, look.cyan, 0.12), thick: 2.6, alpha: s.stage });
  }
}

function hill(g, P, s, k, D, half, base, view) {
  const y = k * D, reach = (v) => (v - P.dx - y * P.n) / Math.max(0.06, P.c), a = Math.max(-half, reach(view[0]) - 40), b = Math.min(half, reach(view[2]) + 40); if (b <= a) return;
  const top = cutTo(TOPS[k], k, a, b), c = look.enamel, body = [...top, [b, base], [a, base]], at = (dy) => body.map(([x, z]) => P(x, y + dy, z));
  if (s.stage > 0.02) g.poly([P(-half, y + 3, base), P(half, y + 3, base), P(half + 26, y + 30, base), P(-half + 26, y + 30, base)], { fill: look.shadow, alpha: 0.26 * s.stage }).poly(at(5), { fill: shade(c, -0.42), stroke: look.edge, width: 0.8 });
  const p0 = P(0, y, CREST[k] + 40), p1 = P(0, y, CREST[k] - 190);
  g.poly(at(0), { fill: g.linear(p0, p1, [[0, shade(c, 0.07)], [0.35, c], [1, shade(c, -0.2)]]), stroke: shade(c, -0.6), width: [1.3, 0.9, 0.7, 0.6, 0.6][k] });
  if (k < 3) { const d = [62, 40, 32][k], low = cutTo(LOWER[k], k, a, b, d); g.poly([...low, [b, base], [a, base]].map(([x, z]) => P(x, y, z)), { fill: g.linear(P(0, y, CREST[k] - d + 20), P(0, y, CREST[k] - d - 130), [[0, shade(c, -0.08)], [1, shade(c, -0.24)]]) }); }
}

// ---- one balloon, cut from red paper. haze: air in front of it that no sheet stands for yet
const TURN = rad(41.9), FOOT = 1.32, girth = (v) => (v < Math.sin(TURN) ? Math.sqrt(Math.max(0, 1 - v * v)) : lerp(Math.cos(TURN), 0.16, (v - Math.sin(TURN)) / (FOOT - Math.sin(TURN))));
const VS = range(33, (i) => { const u = i / 32; return u < 0.6 ? -Math.cos((u / 0.6) * (Math.PI / 2 + TURN)) : lerp(Math.sin(TURN), FOOT, (u - 0.6) / 0.4); });
export function balloon(g, P, [x, y, z], r, { haze = 0, air = 1, wire = 0, base = 0 } = {}) {
  const m = (u, v) => P(x + u * r, y, z - v * r), seen = passes(air, haze).see, red = look.red, big = r / g.px > 26, ink = seen(look.edge), side = (k) => VS.map((v) => m(girth(v) * k, v));
  if (wire > 0.01) g.line([m(0, 2.1), P(x, y, base)], { stroke: seen(shade(look.brass, -0.12)), thick: 3 * wire });
  const gore = [-1, -0.866, -0.5, 0, 0.5, 0.866, 1];
  g.line([[m(-0.15, FOOT), m(-0.13, 1.76)], [m(0.15, FOOT), m(0.13, 1.76)], [m(0, FOOT), m(0, 1.76)]], { stroke: ink, width: clamp(r / g.px / 45, 0.5, 1.2) });
  for (let i = 0; i < 6; i++) g.poly([...side(gore[i]), ...side(gore[i + 1]).reverse()], { fill: seen(shade(red, [0.17, 0.2, 0.1, 0, -0.13, -0.28][i])) });
  // a cream belt of cloth, one piece to a gore, and the seams
  const belt = (v0, v1) => [...range(25, (i) => { const a = lerp(-Math.PI / 2, Math.PI / 2, i / 24); return m(girth(v0) * Math.sin(a), v0 + 0.09 * Math.cos(a)); }), ...range(25, (i) => { const a = lerp(Math.PI / 2, -Math.PI / 2, i / 24); return m(girth(v1) * Math.sin(a), v1 + 0.09 * Math.cos(a)); })];
  g.poly(belt(0.2, 0.36), { fill: g.linear(m(-1, 0), m(1, 0), [[0, seen(look.paper)], [0.45, seen(look.paper)], [1, seen(shade(look.paper, -0.3))]]) });
  if (big) for (const k of gore.slice(1, 6)) g.line(side(k), { stroke: seen(shade(red, -0.5)), width: 0.8, alpha: 0.75 });
  if (big) g.line(range(17, (i) => { const a = lerp(-2.7, -1.95, i / 16); return m(0.8 * Math.cos(a), 0.8 * Math.sin(a)); }), { stroke: seen(shade(red, 0.62)), thick: r * 0.06, alpha: 0.8 });
  g.poly([...side(-1), ...side(1).reverse()], { stroke: ink, width: clamp(r / g.px / 40, 0.6, 1.5) });
  const w = 0.17, a = 1.76, b = 2.08;
  g.poly([m(-w, a), m(w, a), m(w * 0.86, b), m(-w * 0.86, b)], { fill: g.linear(m(-w, a), m(w, a), [[0, seen(shade(look.brass, 0.2))], [1, seen(shade(look.brass, -0.25))]]), stroke: ink, width: clamp(r / g.px / 50, 0.5, 1.2) });
  if (big) g.line([1.86, 1.94, 2.02].map((v) => [m(-w * 0.94, v), m(w * 0.94, v)]), { stroke: seen(shade(look.brass, -0.4)), width: 0.8 });
}

// ---- ten threads of light leave each hill for the reader. Of the threads still green, about three in ten are lost at every sheet: 10, 7, 5, 3, 2.
const LOST = [[2, 5, 8], [0, 6], [3, 9], [4]], LANE = 5.1, crossing = (j) => LOST.findIndex((l) => l.includes(j));
export const laneZ = (k, j) => CREST[k] - 6 - j * LANE;
function threads(g, P, s, out, D, half) {
  const X = half + 16, end = -16 * D, green = shade(look.enamel, 0.06), blue = mix(look.cyan, look.paper, 0.3), sun = mix(look.yellow, look.paper, 0.5), late = shade(look.yellow, -0.06), at = (y, z) => P(X, y, z);
  if (s.sun > 0.01 || s.hit > 0.01) for (const j of LOST[0]) {
    const y = 3.5 * D, z = laneZ(4, j), u = phase(s.sun, 0, 0.55), v = phase(s.sun, 0.55, 1), w = phase(s.hit, 0.72, 1), from = at(y - 0.45 * 420, z + 420), hit = at(y, z), go = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t)];
    if (u > 0.001) g.line([from, go(from, hit, u)], { stroke: shade(sun, -0.35), thick: 4 }).line([from, go(from, hit, u)], { stroke: sun, thick: 3.2 });
    if (v > 0.01) { const L = (62 + 5 * j) * v; g.line([hit, at(y + 0.45 * L, z - L)], { stroke: shade(late, -0.35), thick: 4 }).line([hit, at(y + 0.45 * L, z - L)], { stroke: late, thick: 3.2 }); }
    if (w > 0.01) { const L = (62 + 5 * j) * w; g.line([hit, at(y - 0.55 * L, z - L)], { stroke: shade(green, -0.5), thick: 4.2 }).line([hit, at(y - 0.55 * L, z - L)], { stroke: shade(green, 0.16), thick: 3 }); }
  }
  for (let k = 0; k < 5; k++) for (let j = 0; j < 10; j++) {
    const z = laneZ(k, j), front = lerp(k * D, end + k * D * 0.4, out), n = crossing(j), turn = n >= 0 && n < k ? (k - 0.5 - n) * D : -1e9, start = k * D - 1;
    if (front > start - 1) continue;
    const cord = (a, b, c) => { g.line([at(a, z), at(b, z)], { stroke: shade(c, -0.32), thick: 3.7, cap: "butt" }).line([at(a, z + 0.35), at(b, z + 0.35)], { stroke: c, thick: 2.7, cap: "butt" }); if (1 / g.px > 2.2) g.line([at(a, z + 0.9), at(b, z + 0.9)], { stroke: shade(c, 0.45), thick: 0.6, cap: "butt", alpha: 0.8 }); };
    cord(start, Math.max(turn, front), green);
    if (front < turn) { if (s.blue > 0.56) cord(turn, lerp(turn, front, phase(s.blue, 0.55, 1)), blue); g.circle(at(turn, z), 2.7, { fill: look.paper, stroke: look.edge, width: 0.8 }); }
  }
}

/** The whole theater. s: yaw, pitch, stage (0 a landscape, 1 the toy), up (sheets lifted, 0 to 4), air, far (how many gaps away the near balloon is), rays, sun, km */
export function theater(g, s, env) {
  const tall = !!env.tall, D = gap(tall), lead = phase(s.rays, 0, 0.72) - s.rays, eye = camera(s.yaw + 94 * lead, s.pitch), dx = -(tall ? 420 : 620) * lead, P = Object.assign((x, y, z) => { const p = eye(x, y, z); return [p[0] + dx, p[1]]; }, { c: eye.c, n: eye.n, dx }), half = wide(s, tall), base = lerp(-700, 0, s.stage), view = env.view, spots = tall ? TALLFLEET : FLEET;
  g.flood(look.ground); // lead: the toy turns and moves aside ahead of the camera, so that the words of the thread step find empty ground
  const land = 1 - phase(s.stage, 0, 0.8), sky = 1 - Math.exp(-3 * s.air), fog = clamp((s.air - 1) / 1.6), low = mix(look.ground, mix(SKY, MIST, fog), sky);
  if (land > 0.01) g.flood(g.linear(P(0, 4 * D, 800), P(0, 4 * D, 410), [[0, alpha(low, 0)], [0.3, alpha(low, 0.2)], [0.65, alpha(low, 0.72)], [1, low]]), { alpha: land });
  if (s.stage > 0.02) { // the floor
    const a = half + 34, y0 = -64, y1 = 4 * D + 60, h = 16, f = look.paper, e = P.n < 0 ? -a : a;
    const c = P(0, 2 * D, base - h); g.shadow([c[0] + 14, c[1] + 16], (a * P.c + 2 * D * P.n) * 1.12, 190, 0.5 * s.stage);
    g.poly([P(-a, y0, base), P(a, y0, base), P(a, y0, base - h), P(-a, y0, base - h)], { fill: shade(f, -0.1), stroke: look.edge, width: 1.2 });
    g.poly([P(e, y0, base), P(e, y1, base), P(e, y1, base - h), P(e, y0, base - h)], { fill: shade(f, -0.24), stroke: look.edge, width: 1.2 });
    g.poly([P(-a, y0, base), P(a, y0, base), P(a, y1, base), P(-a, y1, base)], { fill: f, stroke: look.edge, width: 1.2 });
    for (let k = 0; k < 5; k++) g.line([P(-a, k * D, base), P(a, k * D, base)], { stroke: look.cyan, width: 0.9, alpha: 0.7 });
  }
  for (let k = 4; k >= 0; k--) {
    for (let i = 4; i >= 0; i--) {
      const far = i ? i : s.far; if (Math.floor(far + 1e-6) !== k) continue;
      const [x, z] = i ? spots[i] : hero(far, tall); balloon(g, P, [x, far * D + 12, z], size(far, tall), { haze: far - k, air: s.air, wire: s.stage, base });
    }
    hill(g, P, s, k, D, half, base, view);
    if (k) airSheet(g, P, s, k, D, half, base, tall);
  }
  const out = phase(s.rays, 0.3, 1) * phase(s.stage, 0.74, 1); if (P.n > 0 && out > 0.001) threads(g, P, s, out, D, half); // the threads draw back into the hills before the toy turns into a view
  const apart = (P(half, D, 0)[0] - P(half, 0, 0)[0]) / g.px; // 10 and 30 km fade out where there is no room for all five
  if (s.km > 0.02) for (let k = 0; k < 5; k++) if (k % 2 === 0 || apart > 44) g.label(k ? `${k * 10} km` : "Near", P(half + 34, k * D, -34), { size: 14, alpha: s.km * (k % 2 ? clamp((apart - 44) / 6) : 1), color: look.ink });
}
/** Where the near balloon hangs when it is d gaps away. */
export const hero = (d, tall) => { const [x, z] = (tall ? TALLFLEET : FLEET)[0], X = tall ? 168 : 505, Z = 438; return [X + (x - X) / (1 + d), Z + (z - Z) / (1 + d)]; };
