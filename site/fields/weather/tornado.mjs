import { TAU, clamp, hash, lerp, mod, rad, range, smooth, spread } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { house, land, middle, onLand, parcel, rain, string, tower, tree, warm, wind } from "./parts.mjs";

// 300 units are 1 km, upward and sideways. Houses, trees and the red parcel are drawn larger than life.
// The rule of the page: speed times distance from the middle stays the same. Here 40 km/h at 500 m, so 200 km/h at 100 m.
const M = 0.3, WIDE = 150, BASE = 330, SPIN = 20000, LAP = 14, HOME = 29;
const MIDDLE = -262, speed = (r) => SPIN / (r / M), turn = (r) => ((TAU / LAP) * (WIDE / r) ** 2); // km/h, and radians a second on screen: 20 times faster than life
/** Wind at x units from the middle: outside the wall it falls away as 1/x, inside it the air turns like a wheel. */
const windAt = (x, r) => (x > r ? speed(x) : (speed(r) * x) / r);

// ---- The camera. From the side the page is the plane through the middle of the column. With up = 1 it stands inside the column and looks straight up.
function camera(s) {
  const u = smooth(s.up), far = 1500 * s.dist, D = far * (1 - u) ** 3, F = lerp(far, 320, u ** 0.45), p = rad(lerp(-4 / s.dist, 90, smooth(clamp((u - 0.12) / 0.88)))), cp = Math.cos(p), sp = Math.sin(p), cy = Math.cos(rad(s.yaw)), sy = Math.sin(rad(s.yaw)), cz = lerp(170 + far * Math.sin(rad(4 / s.dist)), 0, u);
  const raw = ([x, y, z]) => { const X = x * cy + y * sy, Y = -x * sy + y * cy + D, Z = z - cz; return [X, Z * cp - Y * sp, Y * cp + Z * sp]; }, page = ([X, v, d]) => [(X * F) / d, -170 - (v * F) / d];
  const at = (q) => page(raw(q)), size = (q) => F / Math.max(1, raw(q)[2]);
  /** A flat shape in space, cut off where it passes behind the eye. */
  const flat = (pts, near = 60) => { const q = pts.map(raw), out = []; q.forEach((a, i) => { const b = q[(i + 1) % q.length], A = a[2] >= near, B = b[2] >= near; if (A) out.push(page(a)); if (A !== B) { const f = (near - a[2]) / (b[2] - a[2]); out.push(page([lerp(a[0], b[0], f), lerp(a[1], b[1], f), near])); } }); return out; };
  return { u, raw, page, at, size, flat };
}
const ring = (r, z, x = 0, n = 48, a0 = 0, a1 = TAU) => range(n, (i) => { const a = lerp(a0, a1, i / (a1 - a0 < TAU ? n - 1 : n)); return [x + r * Math.cos(a), r * Math.sin(a), z]; });

// ---- The body of turning air: a line through its middle and a radius. e runs from its right end (0) to its left end (1).
const LEG = 0.32, TOP = 380, LONG = TOP / LEG, bent = { key: null, list: null }, part = (s) => lerp(BASE / LONG, 1, s.mate); // part: how much of the roll is left
const sway = (z, r, t) => { const a = clamp(1 - r / 90), h = clamp(z / BASE, 0, 1.2); return a * (24 * h * h + 11 * h * Math.sin(z / 62 - 0.7 * t) + 3 * h * Math.sin(z / 24 - 1.3 * t)); };
function core(s, e, t) {
  const l = clamp(s.lift), key = l.toFixed(4); if (bent.key !== key) { // the bend is worked out once for each amount of lift
    const list = [[lerp(240, 0, smooth(l)), WIDE * Math.cos((l * Math.PI) / 2) + 18 * (1 - l)]]; for (let i = 0; i < 120; i++) { const e = (i + 0.5) / 120, g = 1 - 2 * smooth((e - LEG) / (1 - 2 * LEG)), a = Math.PI - (Math.PI / 2) * l * g, [x, z] = list[i]; list.push([x + (LONG / 120) * Math.cos(a), z + (LONG / 120) * Math.sin(a)]); } bent.key = key; bent.list = list; }
  const f = clamp(e) * 120, i = Math.min(119, Math.floor(f)), [p, q] = [bent.list[i], bent.list[i + 1]], x = lerp(p[0], q[0], f - i), z = lerp(p[1], q[1], f - i); return [x + sway(z, s.r, t) * smooth((l - 0.8) * 5), z];
}
/** Middle, direction, sideways and radius of the body at e. */
function body(s, e, t) {
  const c = core(s, e, t), p = core(s, Math.max(0, e - 0.006), t), q = core(s, Math.min(1, e + 0.006), t), l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, T = [(q[0] - p[0]) / l, (q[1] - p[1]) / l];
  const narrow = clamp(1 - s.r / WIDE), r = lerp(WIDE, s.r * (1 + 1.5 * narrow * clamp(c[1] / BASE) ** 4), smooth(s.lift) * clamp((0.6 - e) * 5)); return { c, T, N: [T[1], -T[0]], r };
}
const spot = (b, a, q = 1, along = 0) => [b.c[0] + b.r * q * Math.cos(a) * b.N[0] + b.T[0] * along, b.r * q * Math.sin(a), b.c[1] + b.r * q * Math.cos(a) * b.N[1] + b.T[1] * along];

/** A streak of wind or dust: full near its head, drawn out to nothing behind. The first point is the head. */
const SLIM = [0.3, 0.86, 1, 0.98, 0.92, 0.84, 0.75, 0.64, 0.52, 0.39, 0.26, 0.13, 0.03];
const taper = (pts, w, full = 0) => { const n = pts.length - 1, L = [], R = []; pts.forEach(([x, y], i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n, i + 1)], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, h = (w / 2) * SLIM[Math.round((i / n) * 12)] * (full ? clamp(0.25 + (0.75 * d) / (full * (i && i < n ? 2 : 1)), 0, 1) : 1), X = ((b[1] - a[1]) / d) * h, Y = ((b[0] - a[0]) / d) * h; L.push([x - X, y + Y]); R.push([x + X, y - Y]); }); return [...L, ...R.reverse()]; };
const lies = (i, s) => (0.012 + 0.97 * hash(i, 11)) * part(s), labelAt = (s, cam, t) => cam.at([sway(62, s.r, t), -s.r, 62]); // where a streak lies along the body, and where the speed is written

// ---- What has turned how far. Angles are added up from frame to frame, because the speed changes while the reader scrolls.
const S = 300, clock = { t: null, a: new Float64Array(S), p: 0, dust: 0, sky: 0 };
function tick(t, s) {
  const d = clock.t == null ? 9 : t - clock.t; clock.t = t; if (d < 0 || d > 0.6) { clock.a.fill(0); clock.p = clock.dust = clock.sky = 0; return; }
  const w = turn(s.r); for (let i = 0; i < S; i++) { const e = lies(i, s), z = e * LONG; clock.a[i] += d * (e < 0.5 && s.lift > 0.5 ? turn(s.r * (1 + 1.5 * clamp(1 - s.r / WIDE) * clamp(z / BASE) ** 4)) : turn(WIDE)); }
  clock.p += d * (s.lift > 0.5 ? w : turn(WIDE)); clock.dust += d * Math.min(w * 0.42, 5); clock.sky += d * 0.12;
}

/** Streaks of wind wrapped around the body. half: -1 the far side, 1 the near side. */
function streaks(g, look, s, cam, t, half, a) {
  if (a <= 0.01) return; const { u } = cam, lit = shade(look.cloud, 0.5), slate = mix(look.storm, look.night, 0.3), lots = new Map(), W = clamp(0.34 + s.r / 130, 0.55, 1.15) * 1.35, [bx, by] = labelAt(s, cam, t), px = g.px, bw = speed(s.r) * 0.5 + 92 * px;
  for (let i = 0; i < S; i++) {
    const b = body(s, lies(i, s), t), inner = i % 4 === 0, q = inner ? 0.35 + 0.55 * hash(i, 12) : 0.97, a0 = hash(i, 13) * TAU + clock.a[i], long = 0.5 + 0.95 * hash(i, 14), rise = b.r * 0.08, pts = []; let near = 1e9, over = 0;
    const front = cam.raw(spot(b, a0 - long / 2, q))[2] < cam.raw(spot(b, 0, 0))[2]; if (front !== half > 0) continue;
    for (let k = 0; k < 13; k++) { const w = cam.raw(spot(b, a0 - (long * k) / 12, q, (-rise * k) / 12)); near = Math.min(near, w[2]); if (w[2] > 30) pts.push(cam.page(w)); } if (pts.length < 13) continue;
    if (half > 0 && s.show > 0 && u < 0.3) for (const [x, y] of pts) over += clamp(Math.min(x - bx + 12, bx + bw - x) / 16) * clamp((24 * px - Math.abs(y - by)) / (10 * px)); // quiet air behind the number
    const dark = i % 5 < 2 && !inner, k = Math.round(clamp((near - 30) / 90) * (1 - 0.92 * s.show * clamp(over / 2)) * lerp(half < 0 ? 0.38 : inner ? 0.5 : 1, inner ? 0.6 : 1, smooth((u - 0.2) * 2)) * 16) / 16, key = `${dark ? 1 : 0}|${k}`; if (k <= 0) continue; if (!lots.has(key)) lots.set(key, []); lots.get(key).push(taper(pts, (1.1 + 2.3 * hash(i, 15) ** 1.4) * (inner ? 0.8 : 1.15) * W, u < 0.02 ? (b.r * q * long) / 12 : 0));
  }
  for (const [key, list] of lots) { const [dark, k] = key.split("|").map(Number); g.poly(list, { fill: dark ? mix(slate, look.ground, 0.25 * (1 - u)) : lit, alpha: a * k * (dark ? 0.7 : 0.95) }); }
}
/** The body as clear air: nested skins, darker toward the edge, lighter where the light falls. Its outline is where the surface turns away from the eye. */
function skins(g, look, s, cam, t, a) {
  if (a <= 0.01) return; const f = [-Math.sin(rad(s.yaw)), Math.cos(rad(s.yaw))], mids = range(65, (i) => { const b = body(s, (i / 64) * part(s), t), c = [b.c[0], 0, b.c[1]], w = Math.atan2(-b.N[0] * f[0], f[1]), p = cam.at(c), A = cam.at(spot(b, w)), B = cam.at(spot(b, w + Math.PI)), l = Math.hypot(A[0] - B[0], A[1] - B[1]) || 1; return { p, A: [A[0] - p[0], A[1] - p[1]], B: [B[0] - p[0], B[1] - p[1]], sun: (((A[0] - B[0]) * -0.6 + (A[1] - B[1]) * -0.8) / l) }; });
  const b0 = body(s, 0, t), w0 = Math.atan2(-b0.N[0] * f[0], f[1]), away = [mids[0].p[0] - mids[2].p[0], mids[0].p[1] - mids[2].p[1]], half = (d) => range(15, (i) => cam.at(spot(b0, w0 + Math.PI + (d * Math.PI * (i + 1)) / 16)).map((q, k) => q - mids[0].p[k])), h1 = half(1), round = h1[7][0] * away[0] + h1[7][1] * away[1] > 0 ? h1 : half(-1), bz = body(s, part(s), t), wz = Math.atan2(-bz.N[0] * f[0], f[1]), off2 = [mids[64].p[0] - mids[62].p[0], mids[64].p[1] - mids[62].p[1]], rim = (d) => range(15, (i) => cam.at(spot(bz, wz + (d * Math.PI * (i + 1)) / 16)).map((q, k) => q - mids[64].p[k])), z1 = rim(1), last = z1[7][0] * off2[0] + z1[7][1] * off2[1] > 0 ? z1 : rim(-1); // both ends are circles, not straight cuts
  const skin = (w, off) => [...mids.map((m) => [m.p[0] + m.A[0] * (w + off * m.sun), m.p[1] + m.A[1] * (w + off * m.sun)]), ...last.map((q, i) => { const m = mids[64], e = w + off * m.sun * Math.cos((Math.PI * (i + 1)) / 16); return [m.p[0] + q[0] * e, m.p[1] + q[1] * e]; }), ...[...mids].reverse().map((m) => [m.p[0] + m.B[0] * (w - off * m.sun), m.p[1] + m.B[1] * (w - off * m.sun)]), ...round.map((q, i) => { const m = mids[0], e = w + off * m.sun * Math.cos(Math.PI * (1 - (i + 1) / 16)); return [m.p[0] + q[0] * e, m.p[1] + q[1] * e]; })];
  g.poly(skin(1, 0), { fill: alpha(look.storm, 0.42 * a) }); for (let i = 1; i < 9; i++) { const w = Math.cos((i / 9) * 1.42); g.poly(skin(w, 0.62 * (1 - w)), { fill: alpha(mix(look.ground, look.cloud, 0.35), 0.09 * a) }); }
  const o = { stroke: alpha(look.edge, 0.55 * a), width: 1.2 }, end = body(s, 0, t), cap = range(56, (i) => cam.at(spot(end, (i / 56) * TAU))), open = a * (1 - smooth(s.lift * 1.6)); g.line([skin(1, 0).slice(0, 65), skin(1, 0).slice(80, 145)], o);
  if (open > 0) g.poly(cap, { fill: alpha(mix(look.ground, look.cloud, 0.3), 0.34 * open), stroke: alpha(look.edge, 0.6 * open), width: 1.3 });
}
/** The funnel: cloud that forms where the wind is fast and the pressure low. It hangs lower as the wind grows. */
function funnel(g, look, s, cam, t) {
  const v = speed(s.r), reach = s.funnel * smooth((v - 55) / 125); if (reach <= 0.01) return; const tip = lerp(BASE - 4, -75, reach), n = 44, z0 = Math.max(0, tip);
  const cut = range(n + 1, (i) => { const z = lerp(z0, BASE - 2, i / n), h = z / BASE, r = s.r * (0.66 + 0.2 * h) * clamp((z - tip) / 75) ** 0.62 + (14 + s.r * 1.35) * h ** 5 + s.r * 0.04 * Math.sin(z / 17 - 2.2 * t), c = [sway(z, s.r, t), 0, z]; return { p: cam.at(c), r: r * cam.size(c), z }; });
  const skin = (w, off) => [...cut.map((q) => [q.p[0] + q.r * (w + off), q.p[1]]), ...[...cut].reverse().map((q) => [q.p[0] - q.r * (w - off), q.p[1]]), ...(tip < 0 ? range(9, (i) => { const q = cut[0], a = Math.PI * (1 - (i + 1) / 10); return [q.p[0] + q.r * (off + w * Math.cos(a)), q.p[1] + q.r * w * 0.17 * Math.sin(a)]; }) : [])], dark = mix(look.storm, look.night, 0.86), light = mix(look.storm, look.ground, 0.34);
  g.poly(skin(1, 0), { fill: dark, stroke: look.edge, width: 1.4 }); for (let i = 1; i < 12; i++) { const k = i / 11; g.poly(skin(0.97 - 0.8 * k, -0.02 - 0.42 * k), { fill: mix(dark, light, 0.84 * smooth(k)) }); }
  const turns = [[], []]; for (let i = 0; i < 150 * reach; i++) { const f = hash(i, 31), q = cut[Math.min(n, Math.floor(f * n))], a0 = hash(i, 32) * TAU + clock.a[i] * 1, long = 0.6 + 0.9 * hash(i, 33); if (Math.sin(a0 - long / 2) > 0.1) continue; const pts = range(9, (k) => { const a = a0 - (long * k) / 8; return Math.sin(a) > 0.02 ? null : [q.p[0] + q.r * 0.97 * Math.cos(a), q.p[1] - Math.sin(a) * q.r * 0.07 + k * q.r * 0.035]; }).filter(Boolean); if (pts.length > 2) turns[i % 5 < 3 ? 0 : 1].push(pts); }
  g.poly(turns[0].map((q) => taper(q, clamp(s.r / 17, 1, 2.6))), { fill: mix(look.cloud, look.storm, 0.35), alpha: 0.6 }).poly(turns[1].map((q) => taper(q, clamp(s.r / 14, 1.1, 3.2))), { fill: look.night, alpha: 0.6 });
}
/** Dust and broken things thrown around the foot. half: -1 behind the funnel, 1 in front. */
function dust(g, look, s, cam, half) {
  const k = s.dust * clamp((speed(s.r) - 85) / 110); if (k <= 0.01) return; const puffs = [], bits = [], R = s.r, tan = mix(look.soil, look.paper, 0.46), dim = mix(tan, look.soil, 0.62), wide = R + 84;
  const haze = (z, r, flat, a) => { const c = cam.at([0, 0, z]); g.with({ at: c, scale: [1, flat] }, () => g.circle([0, 0], r, { fill: g.radial([0, 0], r, [[0, alpha(tan, 1)], [0.45, alpha(tan, 0.8)], [0.75, alpha(tan, 0.32)], [1, alpha(tan, 0)]]), alpha: a * k })); }; // fine dust: low and wide, and a thicker skirt around the foot
  if (half < 0) { haze(4, wide, 0.34, 0.9); haze(16 * k, R + 34, 0.62, 0.85); } else haze(2, R + 58, 0.2, 0.6);
  for (let i = 0; i < 220; i++) { const far = hash(i, 41), a = hash(i, 42) * TAU + clock.dust * (1.4 - 0.8 * far), r = (R * 0.9 + 30 * far ** 1.4) * lerp(0.7, 1, k), z = (1 + 30 * hash(i, 43) ** 1.7 * (1 - 0.8 * far)) * k; if ((Math.sin(a) < 0) !== half > 0) continue; const q = (2.4 + 4.6 * hash(i, 44) ** 1.6) * (1 - 0.3 * far) * k; puffs.push([cam.at([r * Math.cos(a), r * Math.sin(a), z + q * 0.4]), q, Math.sin(a), hash(i, 45)]); }
  puffs.sort((a, b) => b[2] - a[2]);
  for (const [p, q] of puffs) g.ellipse(p, q * 1.45 + 0.8 * g.px, q * 0.86 + 0.8 * g.px, { fill: mix(look.soil, look.edge, 0.2) });
  for (const [p, q, , h] of puffs) g.ellipse(p, q * 1.45, q * 0.86, { fill: g.radial(p, q * 1.9, [[0, shade(tan, 0.3)], [0.4, shade(tan, 0.08 + 0.1 * h)], [0.85, mix(tan, dim, 0.55)], [1, dim]], [p[0] - q * 0.5, p[1] - q * 0.8]) });
  // streaks of dust wound around the foot: tight and high by the wall, flat and wide on the ground
  const swirl = [[], [], []]; for (let i = 0; i < 120; i++) { const h = hash(i, 46), up = hash(i, 47) ** 1.3 * (1 - h) ** 1.2, r = R * 0.98 + 3 + 84 * h ** 1.3 + 16 * up, z = (1 + 62 * up) * k, a0 = hash(i, 48) * TAU + clock.dust * (1.7 - 0.8 * h), long = 0.6 + 0.9 * hash(i, 49); if ((Math.sin(a0 - long / 2) < 0) !== half > 0) continue; swirl[i % 3].push(taper(range(13, (n) => { const a = a0 - (long * n) / 12, q = r * (1 + 0.01 * n); return cam.at([q * Math.cos(a), q * Math.sin(a), z - n * 0.25 * up]); }), 1.3 + 2.6 * hash(i, 50))); }
  g.poly(swirl[2], { fill: mix(look.soil, look.night, 0.12), alpha: 0.6 * k }).poly(swirl[1], { fill: tan, alpha: 0.9 * k }).poly(swirl[0], { fill: shade(tan, 0.45), alpha: 0.9 * k });
  for (let i = 0; i < 34; i++) { const far = hash(i, 51), a = hash(i, 52) * TAU + clock.dust * (1.7 - far), r = R * 1.1 + 6 + 40 * far, z = (8 + 150 * hash(i, 53) ** 1.7) * k; if ((Math.sin(a) < 0) !== half > 0) continue; const p = cam.at([r * Math.cos(a) + sway(z, R, 0), r * Math.sin(a), z]), l = 0.8 + 2 * hash(i, 54), b = a * 3 + i; bits.push([[p[0] - l * Math.cos(b), p[1] - l * Math.sin(b)], [p[0] + l * Math.cos(b), p[1] + l * Math.sin(b)]]); }
  g.line(bits, { stroke: mix(look.edge, look.soil, 0.3), thick: 1.1, alpha: k, cap: "butt" });
}
/** The dark underside of the storm, with its lowered collar around the column. */
function ceiling(g, look, s, cam, t) {
  if (s.storm <= 0) return; const { u } = cam, x = -(1 - smooth(s.storm)) * 2700, rim = cam.flat(range(150, (i) => { const a = (i / 150) * TAU, r = 1000 * (1 + 0.012 * Math.abs(Math.sin(a * 21)) + 0.01 * Math.abs(Math.sin(a * 34 + 1))); return [x + r * Math.cos(a), r * Math.sin(a), BASE]; })); if (rim.length < 3) return;
  const yf = cam.at([x, 1000, BASE])[1], night = look.night, lo = mix(mix(look.storm, look.ground, 0.12), night, u), mid = mix(mix(look.storm, night, 0.42), night, u); g.poly(rim, { fill: g.linear([0, yf], [0, yf - lerp(120, 400, u)], [[0, lo], [0.5, mid], [1, mix(mid, night, 0.45)]]), stroke: look.edge, width: 1.5 });
  const curl = (z, r0, r1, n, seed, a) => { const list = [[], []]; for (let i = 0; i < n; i++) { const r = lerp(r0, r1, hash(i, seed) ** 1.3), a0 = hash(i, seed + 1) * TAU + clock.sky * (260 / (r + 90)) * 3, long = 0.25 + 0.6 * hash(i, seed + 2), q = range(12, (k) => { const an = a0 - (long * k) / 11; return cam.raw([x + (r + k * r * 0.012) * Math.cos(an), (r + k * r * 0.012) * Math.sin(an), z]); }); if (q.every((p) => p[2] > 70)) list[i % 2].push(q.map(cam.page)); } g.line(list[0], { stroke: mix(look.storm, look.ground, 0.4), width: 1.5, alpha: a, cap: "round" }).line(list[1], { stroke: mix(night, look.edge, 0.4), width: 2, alpha: a, cap: "round" }); };
  curl(BASE, 120, 960, 170, 71, 0.5);
  const drop = smooth((s.lift - 0.62) * 2.7) * smooth((s.storm - 0.8) * 5); if (drop <= 0) return; const R = s.r * 1.25 + 48, n = 16;
  const lip = (f) => [R * (0.98 + 0.75 * (1 - f) ** 2.4 - 0.2 * f ** 7), BASE - 32 * drop * (1 - (1 - f) ** 1.5)], tint = (f) => mix(mix(mix(look.storm, look.ground, 0.05), night, 0.3 + 0.4 * f), night, u);
  if (u < 0.3) { const L = range(n + 1, (i) => cam.at([-lip(i / n)[0], 0, lip(i / n)[1]])), Q = range(n + 1, (i) => cam.at([lip(i / n)[0], 0, lip(i / n)[1]])); g.poly([...L, ...Q.reverse()], { fill: tint(0.6), stroke: look.edge, width: 1.4 }); }
  for (let i = 0; i <= n; i++) { const f = i / n, [r, z] = lip(f); g.poly(cam.flat(range(72, (k) => { const a = (k / 72) * TAU, q = r; return [q * Math.cos(a), q * Math.sin(a), z]; })), { fill: tint(f), ...(i === n ? { stroke: look.edge, width: 1, alpha: 0.8 } : {}) }); }
  curl(BASE - 32 * drop, 16, R * 0.66, 60, 81, 0.6);
}
/** A house whose roof can leave. off 0-1, to: where the roof has flown and how it is turned. */
function home(g, look, at, w, off, to) {
  const o = { stroke: look.edge, width: 1.1 }, f = 0.4, b = 0.62, H = 0.34, G = 0.3, k = -0.06, W = look.paper, R = mix(look.soil, look.storm, 0.25); g.shadow([at[0] + 0.62 * w, at[1] + w * 0.01], w * 0.72, w * 0.12, 0.42);
  g.with({ at, scale: w }, () => {
    g.poly([[b, k - H], [b + f / 2, k - H - G], [b + f, k - H]], { fill: shade(W, -0.38), ...o }).poly([[0, -H], [b, k - H], [b + f, k - H], [f, -H]], { fill: shade(look.soil, -0.5), ...o });
    g.poly([[f, 0], [f + b, k], [f + b, k - H], [f, -H]], { fill: shade(W, -0.2), ...o }).poly([[0, 0], [f, 0], [f, -H], [f / 2, -H - G], [0, -H]], { fill: shade(W, 0.2), ...o }).rect(f * 0.38, -H * 0.56, f * 0.25, H * 0.56, { fill: shade(look.soil, -0.3), ...o });
    for (const x of [0.2, 0.52, 0.84]) g.poly([[f + b * (x - 0.07), k * x - H * 0.38], [f + b * (x + 0.07), k * x - H * 0.38], [f + b * (x + 0.07), k * x - H * 0.72], [f + b * (x - 0.07), k * x - H * 0.72]], { fill: shade(look.night, 0.05), stroke: look.edge, width: 0.8 });
  });
  const c = [at[0] + (f / 2 + b / 2) * w, at[1] - (H + G / 2) * w], p = [lerp(c[0], to[0], off), lerp(c[1], to[1], off) - 26 * Math.sin(off * Math.PI) * w / 34];
  g.with({ at: p, rot: to[2] * off, scale: w }, () => { const X = -(f / 2 + b / 2), Y = H + G / 2; if (off > 0) g.poly([[-0.03 + X, -H + 0.035 + Y], [b - 0.03 + X, k - H + 0.035 + Y], [f / 2 + b + X, k - H - G - 0.02 + Y], [f / 2 + X, -H - G - 0.02 + Y]], { fill: shade(look.soil, -0.5), stroke: look.edge, width: 1.1, alpha: clamp(off * 6) }); g.poly([[f + 0.03 + X, -H + 0.035 + Y], [f + b + 0.03 + X, k - H + 0.035 + Y], [f / 2 + b + X, k - H - G - 0.02 + Y], [f / 2 + X, -H - G - 0.02 + Y]], { fill: shade(R, -0.06), ...o }).line([[-0.035 + X, -H + 0.045 + Y], [f / 2 + X, -H - G - 0.02 + Y]], { stroke: look.edge, thick: 0.05 }).line([[-0.03 + X, -H + 0.04 + Y], [f / 2 + X, -H - G - 0.02 + Y]], { stroke: shade(R, 0.1), thick: 0.026 }).line(range(5, (i) => { const q = (i + 1) / 6, x = lerp(f / 2, f + 0.03, q) + X, y = lerp(-H - G - 0.02, -H + 0.035, q) + Y; return [[x, y], [x + b, y + k]]; }), { stroke: shade(R, -0.4), width: 0.8, alpha: 0.7 }); });
}

/** Seen from below, the parcel runs in on a spiral that turns a steady 19 degrees inward. Its speed grows as 1/r, so it reaches the middle after RUN seconds. */
const BEND = 0.34, IN = 232, RUN = 9, inward = (t) => { const f = mod(t + 0.59, RUN) / RUN, r = IN * Math.sqrt(1 - f); return { r, a: Math.log(IN / Math.max(r, 1)) / BEND - 1.2, f }; };
/** The parcel's whole path on the ground: wide turns, then narrow ones that climb. */
const THREAD = range(260, (i) => { const f = i / 259, a = 1.08 + f * 42, r = Math.max(35, 150 * Math.exp(-0.068 * f * 42)); return [r * Math.cos(a), r * Math.sin(a), 5 + 165 * clamp((f - 0.42) / 0.58) ** 1.2]; });

const kmh = (r) => { const v = speed(r); return `${Math.round(v / 5) * 5} km/h\n${Math.round((v * 0.6214) / 5) * 5} mph`; }, wide = (r) => { const w = (2 * r) / M; return w >= 995 ? "1 km" : `${Math.round(w / 10) * 10} m`; };
export default {
  ask: "Why does a tornado spin so fast?",
  live: true, still: 2, thumb: 0, strip: [2, 3, 5, 7],
  opening: { r: 30, lift: 1, mate: 0, yaw: 0, storm: 1, dist: 1, up: 0, shear: 0, plume: 0, air: 0, hoops: 0, funnel: 0, dust: 0, ride: 0, thread: 0, show: 0, spiral: 0, pull: 0, far: 0 },
  frame: [-255, -318, 430, 352], tall: [-150, -345, 290, 420],
  title: { at: "l", set: { r: 33, funnel: 1, dust: 1 }, room: [0, 0, 1.06, 1.03], frame: [-255, -324, 430, 364], tall: [-120, -378, 250, 446] },
  beats: [
    { say: "An hour earlier, the storm is still far away. High up, the wind blows much faster than it does near the ground.", at: "tr", set: { r: 150, lift: 0, mate: 1, yaw: 55, storm: 0, shear: 1 }, frame: [-470, -345, 900, 410], tallRoom: [0, 0.17, 1, 1], tall: [-450, -560, 370, 630] },
    { say: "Caught between the two, the air rolls over and over, like a pencil under your palm.", at: "r", set: { r: 150, lift: 0, mate: 1, yaw: 55, storm: 0, shear: 0.35, air: 1, ride: 1 }, room: [-0.14, -0.02, 0.65, 1.02], frame: [-270, -375, 560, 425], tall: [-105, -540, 350, 608] },
    { say: "Then the storm arrives. Warm air rushing up into it lifts the middle of the roll, until one end stands upright.", at: "bl", set: { r: 150, lift: 0.56, mate: 1, storm: 1, air: 1, plume: 1, ride: 1 }, frame: [-700, -640, 860, 752], tall: [-440, -805, 500, 880] },
    { say: "Now a column of air is turning under the storm, 1 kilometer (0.6 miles) wide. It is slow. One turn takes about five minutes. (Shown 20 times faster.)", at: "l", set: { r: 150, air: 1, hoops: 1, ride: 1, show: 1 }, room: [0.3, -0.02, 1, 1.02], frame: [-190, -350, 400, 415], tall: [-180, -570, 360, 640] },
    { say: "Stretched to half the width, it blows twice as fast.", size: "l", at: "r", set: { r: 75, air: 1, hoops: 1, ride: 1, show: 1, pull: 1 }, room: [-0.04, -0.02, 0.66, 1.02], frame: [-200, -350, 400, 415], tall: [-155, -500, 320, 570] },
    { say: "Look straight up the column. Rising air leaves a pull toward the middle, so each bit of air follows a spiral. The pull points partly ahead along that path, and speeds it up.", at: "l", flood: "night", set: { r: 235, up: 1, air: 1, spiral: 1 }, room: [0.3, -0.04, 1.06, 1.04], frame: [-225, -395, 450, 450], tall: [-190, -400, 380, 460] },
    { say: "Air is invisible. What you see is cloud, formed in the chilly low pressure inside, and dust picked up from the ground.", at: "l", set: { r: 30, air: 0.4, funnel: 1, dust: 1, show: 1 }, room: [0.28, 0, 1.02, 1.02], frame: [-95, -205, 285, 262], tall: [-85, -262, 185, 330] },
    { say: "The storm is 12 kilometers (7.5 miles) tall, and the tornado hangs from it like a thread. On average one lasts five minutes. How the turning reaches the ground is a puzzle, and nobody can yet tell which storms will make one.", at: "l", set: { r: 30, dist: 8, funnel: 1, dust: 1, far: 1 }, room: [0.24, 0, 1.02, 1.02], frame: [-1500, -3950, 3900, 4120], tall: [-1350, -3950, 2700, 4200] },
    { say: "The air was turning all along, wide and slow. The storm drew it toward the middle, and the pull that drew it in made it fast.", at: "r", set: { r: 30, funnel: 1, dust: 0.5, thread: 1, ride: 1 }, room: [-0.02, -0.02, 0.72, 1.02], frame: [-190, -325, 380, 380], tall: [-170, -540, 340, 605] },
  ],
  play: { say: "Squeeze the column by its wall. Find the width at which the house loses its roof.", at: "l", set: { r: 96, funnel: 1, dust: 1, thread: 0, air: 1, ride: 1, show: 1 }, room: [0.28, -0.02, 1, 1.02], frame: [-190, -350, 400, 415], tall: [-180, -570, 360, 640] },
  handles: [{ key: "r", min: 12.5, max: 150, from: 10, label: "Distance from the middle of the column to its wall", value: (s) => `The column is ${Math.round((2 * s.r) / M)} meters wide and blows at ${Math.round(speed(s.r))} kilometers an hour. The roof is ${windAt(HOME, s.r) > 180 ? "gone" : "on"}`, at: (s) => [s.r, -215] }],
  draw(g, s, { look, view, t, tall, px }) {
    tick(t, s); g.flood(look.ground); const cam = camera(s), { u } = cam, v = speed(s.r), foot = cam.raw([0, 0, 0])[2] < 12 ? 1600 : clamp(cam.at([0, 0, 0])[1], -20, 1600), low = -26 - foot, hill = () => low, ground = { x0: -6000, x1: 6000, hill, depth: 50, cut: 66 - low - 26 + (tall ? 34 : lerp(220, 34, clamp(2.6 - 2.6 * s.lift) * smooth(s.storm))), patch: 46 }, hot = warm(look);
    if (u < 0.5) g.rect(view[0], -190, view[2] - view[0], 200, { fill: g.linear([0, -190], [0, 0], [[0, alpha(look.paper, 0)], [1, alpha(look.paper, 0.5)]]) }); // a paler sky low down, behind the storm
    // the storm: far off at first, then overhead, then seen whole
    { const n = smooth(s.storm), k = lerp(0.075, 1, n ** 3), over = cam.raw([0, -1000, BASE]), y = lerp(-20, over[2] > 160 ? cam.page(over)[1] : -9999, n ** 2), x = lerp(-365, -60, n); if (y > view[1]) tower(g, look, { at: [x, y], w: 2050 * k, h: 3270 * k, anvil: 2300 * k, dark: 0.12, seed: 3 }); }
    ceiling(g, look, s, cam, t);
    if (s.far > 0) rain(g, look, { x0: -1000, x1: -420, y0: -BASE + 10, y1: -10, t, n: 260, slant: 0.05, thick: 1.4, alpha: 0.7 * s.far });
    if (low > -700) land(g, look, ground);
    const put = (x, z) => onLand(x, z, ground), bend = (x) => 0.5 * clamp(windAt(Math.abs(x), s.r) / 220) * (s.lift > 0.9 ? 1 : 0.15);
    if (foot < 900) { for (const [x, z, h, kind, i] of [[-226, 0.8, 24, "round", 2], [-204, 0.75, 21, "round", 5], [168, 0.85, 27, "poplar", 3], [180, 0.8, 24, "poplar", 4], [-330, 0.7, 26, "round", 7], [330, 0.8, 24, "round", 8], [-520, 0.7, 26, "poplar", 9]]) tree(g, look, { at: put(x, z), h, kind, seed: i, lean: bend(x) }); house(g, look, { at: put(-268, 0.55), w: 26, kind: "barn" }); house(g, look, { at: put(246, 0.6), w: 26, kind: "church" }); }
    // wind that is faster high up: each streak is as long, and moves as fast, as the wind at its height
    if (s.shear > 0) for (const [i, z] of [44, 100, 165, 230, 296, ...(tall ? [365, 435, 505] : [])].entries()) for (const x of i < 2 ? [-430, -180] : [-430, 60]) { const q = 8 + 32 * (z / 300), from = i < 2 ? -330 : -620, len = 2300 - from; wind(g, look, range(49, (k) => cam.at([x + spread(i, 5) * 60, lerp(from, 2300, k / 48), z])), { t, n: 5, long: (13 * q) / len, speed: (6.4 * q) / len, thick: 6.5, color: z > 200 ? shade(look.cloud, 0.6) : mix(look.cloud, look.ground, 0.25), alpha: s.shear, seed: i * 3 + (x > 0 ? 1 : 0) }); }
    const seen = smooth(s.mate * 2 - 0.4) * smooth(s.storm * 2 - 1);
    if (s.plume > 0 && seen > 0) { const T = lerp(-20, 640, smooth(s.plume)), W = (z) => 78 + 210 * Math.exp(-z / 38) + 50 * clamp(z / 640) ** 3, zs = range(41, (i) => lerp(2, T, (i / 40) ** 1.6)); if (T > 8) for (let j = 0; j < 9; j++) { const w = 1.12 - j * 0.115; g.poly([...zs.map((z) => [MIDDLE - W(z) * w, -z]), ...[...zs].reverse().map((z) => [MIDDLE + W(z) * w, -z])], { fill: g.linear([0, 0], [0, -640], [[0, alpha(hot, 0.13 * seen)], [0.6, alpha(hot, 0.1 * seen)], [1, alpha(hot, 0)]]) }); } }
    const gone = (c) => g.linear([0, -330], [0, -650], [[0, c], [1, alpha(c, 0)]]), rising = (front) => { if (s.plume > 0) for (let i = 0; i < 13; i++) { if ((i % 2 === 0) !== front) continue; const x = (i - 6) / 6, y = Math.abs(x); wind(g, look, [[MIDDLE + x * 500, -5 - 9 * y], [MIDDLE + x * 290, -14 - 6 * y], [MIDDLE + x * 128, -58], [MIDDLE + x * 80, -150], [MIDDLE + x * 68, -320], [MIDDLE + x * 84, -620], [MIDDLE + x * 130, -960]], { t, n: 4, long: 0.21, speed: 0.13 + 0.03 * hash(i, 91), thick: 10 + 5 * hash(i, 92), color: gone(i % 3 === 1 ? mix(look.sun, look.cloud, 0.25) : shade(hot, -0.04)), alpha: (front ? 0.92 : 0.8) * smooth(s.plume * 2 - 1) * seen, seed: 90 + i * 5 }); } };
    rising(false);
    // the turning air, back to front
    const near = clamp(1 - u * 3.2), seat = lerp(0.03, 0.115, smooth(s.lift)), P = body(s, seat, t), phi = -1.9 + clock.p, behind = (q) => cam.raw(q)[2] > cam.raw([P.c[0], 0, P.c[1]])[2];
    const rideAt = (k) => spot(P, phi - k, 1, k * lerp(7, -5, smooth(s.lift * 1.5 - 0.25))), tail = range(60, (i) => rideAt((i / 59) * 5.2)), end = THREAD[Math.round(s.thread * 259)], seatAt = s.thread > 0 ? rideAt(0).map((q, i) => lerp(q, end[i], smooth(s.thread * 3))) : rideAt(0), back = behind(seatAt);
    const runs = (pts, far) => { const out = []; let run = []; for (const q of pts) if (behind(q) === far) run.push(cam.at(q)); else { if (run.length > 1) out.push(run); run = []; } if (run.length > 1) out.push(run); return out; };
    const threads = (far) => { if (s.ride <= 0 || near <= 0) return; const a = near * s.ride * (1 - smooth(s.thread * 3)); if (a > 0.02) g.with({ alpha: a * (far ? 0.6 : 1) }, () => runs(tail, far).forEach((q) => string(g, look, q, 3))); if (s.thread > 0) runs(THREAD.slice(0, Math.round(s.thread * 259) + 1), far).forEach((q) => string(g, look, q, 3)); };
    const rider = () => { if (s.ride <= 0 || near <= 0) return; const p = cam.at(seatAt), r = lerp(0, 15, smooth(s.ride)) * cam.size(seatAt); if (r > 0.5) g.with({ alpha: near }, () => parcel(g, look, { at: [p[0], p[1] + r * 0.6], r, t, clear: 0.12 })); };
    const hoops = (far) => { if (s.hoops <= 0 || near <= 0) return; const gap = 18.3 * (WIDE / s.r) ** 2, list = []; for (let z = gap * 0.5; z < BASE - 30; z += gap) { const x = sway(z, s.r, t), r = body(s, (z / TOP) * LEG, t).r; list.push(ring(r, z, x, 30, far ? 0 : Math.PI, far ? Math.PI : TAU).map(cam.at)); } g.line(list, { stroke: mix(look.cloud, look.paper, 0.4), thick: 1.7, alpha: near * s.hoops * (far ? 0.25 : 0.7) }); if (!far) g.line(list.map((l) => l.map(([x, y]) => [x, y + 1.2])), { stroke: look.edge, width: 0.9, alpha: 0.28 * near * s.hoops }); };
    if (s.funnel > 0 && u < 0.3) dust(g, look, s, cam, -1);
    streaks(g, look, s, cam, t, -1, s.air); hoops(true); threads(true); if (back) rider();
    skins(g, look, s, cam, t, s.air * (1 - clamp(u * 3)));
    rising(true);
    if (s.pull > 0) for (const [x, k] of [[-1, 1], [1, 1], [-0.35, 0.5], [0.4, 0.55]]) wind(g, look, [[x * 260, -8 - 12 * k], [x * 150, -12 - 10 * k], [x * 70, -30], [x * 38, -90], [x * 30, -200], [x * 28, -318]], { t, n: 3, long: 0.3, speed: 0.22, thick: 7.5, color: hot, alpha: 0.95 * s.pull * (1 - clamp(u * 5)), seed: 40 + x * 9 });
    if (s.funnel > 0 && near > 0) g.with({ alpha: clamp(s.funnel * 2) * near }, () => funnel(g, look, s, cam, t));
    hoops(false); streaks(g, look, s, cam, t, 1, s.air * (s.funnel > 0 ? 0.8 : 1)); threads(false); if (!back) rider();
    if (s.funnel > 0 && u < 0.3) dust(g, look, s, cam, 1);
    if (foot < 900) { const blow = s.lift > 0.98 ? windAt(HOME, s.r) : 0, off = smooth((blow - 178) / 16), a = 0.7 + clock.dust * 1.1, o = [(s.r + 34) * Math.cos(a), (s.r + 34) * Math.sin(a), 150 + 22 * Math.sin(a * 0.6)], p = cam.at(o), at = put(HOME + 3, 0.1); home(g, look, at, 36, off, [p[0], p[1], a * 1.3]); }
    if (u > 0.5 && !tall) g.rect(view[0], view[1], view[2] - view[0], view[3] - view[1], { fill: g.linear([view[0], 0], [lerp(view[0], view[2], 0.5), 0], [[0, look.night], [0.62, alpha(look.night, 0.94)], [1, alpha(look.night, 0)]]), alpha: smooth(u * 2 - 1) }); // quiet ground for the words
    // looking up: the parcel's spiral, the pull toward the middle, and its speed along the path
    if (s.spiral > 0) { const now = inward(t), c = [0, -170], on = (r, a) => [c[0] + r * Math.cos(a), c[1] + r * Math.sin(a)], o = smooth((s.spiral - 0.72) / 0.28) * clamp(now.f * 14), p = on(now.r, now.a), size = 20 * clamp(now.r / 60), path = range(150, (i) => { const a = now.a - (i / 149) * (now.a + 1.2); return on(now.r * Math.exp(BEND * (now.a - a)), a); }), b = now.a + Math.PI / 2 + Math.atan(BEND), dir = [Math.cos(b), Math.sin(b)], L = (4300 / Math.max(now.r, 24)) * 1.35, halo = (A, B, col, w) => g.arrow(A, B, { stroke: look.night, width: w + 4, head: 20, alpha: o }).arrow(A, B, { stroke: col, width: w, head: 16, alpha: o });
      g.with({ alpha: o }, () => string(g, look, path, 3.4)); const k = clamp((now.r - 30) / 30); if (k > 0) g.with({ alpha: k }, () => { halo([p[0] + dir[0] * size, p[1] + dir[1] * size], [p[0] + dir[0] * (size + L), p[1] + dir[1] * (size + L)], shade(look.cloud, 0.6), 4); const q = Math.min(now.r - 8, 30 + now.r * 0.5); halo([p[0] - Math.cos(now.a) * size, p[1] - Math.sin(now.a) * size], on(now.r - q, now.a), look.sun, 4); });
      if (size > 0.8) g.with({ alpha: o }, () => parcel(g, look, { at: [p[0], p[1] + size * 1.27], r: size, t, clear: 0.1 })); }
    // numbers: how wide, how fast
    if (s.show > 0) { const y = foot + 44, L = v * 0.5, f = labelAt(s, cam, t), e = [f[0] + L, f[1]], ink = shade(look.paper, 0.3), w = s.r * cam.size([0, 0, 0]); g.with({ alpha: s.show * (1 - clamp(u * 4)) }, () => {
      g.line([[[-w, y], [w, y]], [[-w, y - 5], [-w, y + 5]], [[w, y - 5], [w, y + 5]]], { stroke: ink, width: 1.8 }).label(wide(s.r), [0, y + 19 * px], { size: 17, bold: true, color: ink });
      g.arrow(f, e, { stroke: look.ground, width: 9, head: 25 }).arrow(f, e, { stroke: look.ink, width: 4.5, head: 18 }).label(kmh(s.r), [Math.min(e[0] + 10 * px, view[2] - 86 * px), e[1] + (e[0] + 96 * px > view[2] ? -34 : -4) * px], { size: 17, bold: true, anchor: "start", halo: look.ground }); }); }
  },
  notes: {
    answer: "Air under a big storm is already turning, slowly and in a wide circle. The storm's rising air stretches that column and draws it narrow. As the air moves in, the pull toward the middle points partly along its path, so it speeds up. At half the width, it blows twice as fast.",
    meet: [["An office chair", "Spin with your arms out, then pull them in. You turn faster for the same reason."], ["A bathtub drain", "Water far from the hole drifts around it slowly. The same water whips around once it is close."], ["Kansas, 1928", "A tornado passed right over a farmer named Will Keller. He looked up into it and described a round, hollow tube with turning walls, lit by lightning."], ["Safe places", "Go to a basement, or a small room without windows on the lowest floor of a sturdy building, never a mobile home. Get as many walls as you can between you and the wind."]],
    number: ["480 km/h", "About 300 mph. The strongest tornadoes blow faster than this. Most stay under 180 km/h (110 mph)."],
    wrong: ["Opening the windows saves a house, because it lets the pressure out.", "Open windows let the wind in. The wind is what tears a house apart, and it gets under the roof more easily from inside."],
    about: { name: "Tornado", wiki: "https://en.wikipedia.org/wiki/Tornado" }, see: ["weather/hurricane", "weather/thunderstorm", "sports/spin", "weather/lightning"],
  },
};
