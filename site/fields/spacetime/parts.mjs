// Objects shared by the Spacetime drawings.
//   1. Numbers        slow, doppler, tint, well, wellSum, climb, throwPath, lightPath, lensed, pair      no drawing, only physics
//   2. Clocks         face, clock (flat)   lightClock, mirrors, zigzag (solid, need a space)
//   3. Light          rings (on the sheet), ring, wave, flash (flat)
//   4. Space itself   sheet (solid), stars (flat)
//   5. Heavy things   star, earth, galaxy (solid)   blackHole (flat, traced)
//   6. Travelers      ship, carriage, person, ruler (flat, seen from the side)
// Scale: light covers HOP = 120 units in one tick, so the clock's two mirrors stand 120 apart and a square of the sheet is half a tick of light.
// Speeds are fractions of the speed of light, 0 to 1. Solids stand in space() from engine/solid.mjs: x right, y away, z up. Call w.done() to paint.
import { TAU, add, clamp, dist, hash, lerp, mod, part, perp, polar, rad, range, smooth, spread, sub, through, unit } from "../../engine/math.mjs";
import { alpha, mix, ramp, shade, wavelength } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { earth as globe } from "../astronomy/parts.mjs";

export const HOP = 120, CELL = 60;

// ---- 1. Numbers
/** How fast a clock runs at speed v, seen by someone standing still. Also how much its length shrinks along the way it moves. slow(0.6) = 0.8 */
export const slow = (v) => Math.sqrt(1 - Math.min(v, 0.99999) ** 2);
/** How much light is stretched when its source moves at v, for light leaving at `angle` radians from the way it is going. Below 1 is squeezed. */
export const doppler = (v, angle = 0) => (1 - v * Math.cos(angle)) / slow(v);
/** The color of the clock's light after it has been stretched k times: 1 is look.light, 2 is deep red, 0.5 is violet. */
export const tint = (look, k) => { const d = Math.log2(Math.max(k, 1e-3)), c = d > 0 ? mix(look.light, look.ember, clamp(d * 1.5)) : mix(look.light, wavelength(lerp(500, 410, clamp(-d))), clamp(-d * 1.5)); return d > 0.7 ? mix(c, shade(look.ember, -0.5), clamp((d - 0.7) / 1.6)) : c; };
/** A dent in the sheet around something heavy, with the true curved shape of space there (Flamm's paraboloid), flattened toward `out`.
 *  o: { at: [x, y], rs (the radius it would have as a black hole), r (its own radius, leave out for a black hole), out (where the dent ends) }
 *  gives { z(r), slope(r), hover(r) = rate of a clock held still at r, orbit(r) = rate of a clock circling at r, ...o } */
export function well({ at = [0, 0], rs = 60, r: R = 0, out = 900 }) {
  const r0 = Math.max(R, rs * 1.00001), N = 240, U = Math.sqrt(out - rs), u0 = Math.sqrt(r0 - rs), win = (r) => 1 - smooth((r - out * 0.3) / (out * 0.7)), zs = [0];
  for (let i = 1; i <= N; i++) { const u = lerp(U, u0, (i - 0.5) / N); zs.push(zs[i - 1] - 2 * Math.sqrt(rs) * win(rs + u * u) * ((U - u0) / N)); } // dz = sqrt(rs/(r-rs)) dr, with r = rs + u*u
  const a2 = R ? R ** 3 / rs : 0, ext = (r) => { const k = clamp((U - Math.sqrt(Math.max(0, r - rs))) / (U - u0)) * N, i = Math.min(N - 1, Math.floor(k)); return lerp(zs[i], zs[i + 1], k - i); };
  return { at, rs, R, out, z: (r) => (r >= out ? 0 : r >= r0 ? ext(r) : R ? zs[N] + Math.sqrt(a2 - R * R) - Math.sqrt(a2 - r * r) : zs[N]), slope: (r) => (r >= out ? 0 : r > r0 ? Math.sqrt(rs / (r - rs)) * win(r) : R ? r / Math.sqrt(a2 - r * r) : 1e3), hover: (r) => Math.sqrt(Math.max(0, 1 - rs / r)), orbit: (r) => Math.sqrt(Math.max(0, 1 - (1.5 * rs) / r)) };
}
/** Height of the sheet at a point, with several dents in it. */
export const wellSum = (wells, x, y) => wells.reduce((z, W) => z + W.z(Math.hypot(x - W.at[0], y - W.at[1])), 0);
/** How far out light has climbed, `age` ticks (on a far clock) after it left radius r0 heading straight away from the mass. It is stretched by hover(r) / hover(r0) by then. */
export function climb({ rs }, r0, age) { const far = (r) => r + rs * Math.log(r / rs - 1), want = far(r0) + age * HOP; let lo = r0, hi = r0 + age * HOP + 1; for (let i = 0; i < 36; i++) { const m = (lo + hi) / 2; if (far(m) < want) lo = m; else hi = m; } return (lo + hi) / 2; }
/** Where a thing goes that nobody steers, around a mass at [0,0]. o: { rs, r, angle, out (speed away from the mass), around (speed along the circle), steps, dt }.
 *  Points are { p: [x, y], r, own (its own clock), far (a clock far away) }, in units where light covers 1 unit per 1 of time. Stops at the edge of the hole. */
export function throwPath({ rs = 60, r = 400, angle = 0, out = 0, around = 0, steps = 600, dt = 6 }) {
  const L = r * around, f0 = 1 - rs / r, E = Math.sqrt(out * out + f0 * (1 + around * around)), acc = (q) => -rs / (2 * q * q) + (L * L) / q ** 3 - (1.5 * rs * L * L) / q ** 4, pts = []; let v = out, a = angle, own = 0, far = 0;
  for (let i = 0; i <= steps; i++) { pts.push({ p: polar(r, a), r, own, far }); if (r <= rs * 1.002) break; const h = dt * Math.min(1, (r - rs) / rs + 0.02), v2 = v + (acc(r) * h) / 2, m = r + (v2 * h) / 2; r = Math.max(rs * 1.001, r + v2 * h); v = v2 + (acc(r) * h) / 2; a += (L / (m * m)) * h; own += h; far += (E / (1 - rs / Math.max(m, rs * 1.0005))) * h; }
  return pts;
}
/** The path of light past a mass at [0,0], as points. o: { rs, from: [x, y], dir: [dx, dy], length } */
export function lightPath({ rs = 60, from, dir, length = 2000, step = 5 }) {
  let r = Math.hypot(...from), a = Math.atan2(from[1], from[0]); const d = unit(dir), er = [Math.cos(a), Math.sin(a)], L = r * (d[1] * er[0] - d[0] * er[1]); let v = d[0] * er[0] + d[1] * er[1]; const pts = [from], acc = (q) => (L * L) / q ** 3 - (1.5 * rs * L * L) / q ** 4;
  for (let s = 0; s < length; s += step) { const h = step * Math.min(1, r / (4 * rs) + 0.1), v2 = v + (acc(r) * h) / 2, m = r + (v2 * h) / 2; r += v2 * h; v = v2 + (acc(r) * h) / 2; a += (L / (m * m)) * h; if (r <= rs) { pts.push(polar(rs, a)); break; } pts.push(polar(r, a)); }
  return pts;
}
/** Where a far point p seems to be when a mass at c bends its light. ring is the radius of the full circle you see when they line up. Two images: [{ p, bright }, { p, bright }] */
export function lensed(p, c, ring) { const d = sub(p, c), b = Math.max(1e-4, Math.hypot(...d)), u = [d[0] / b, d[1] / b], q = Math.sqrt(b * b + 4 * ring * ring); return [(b + q) / 2, (b - q) / 2].map((x) => ({ p: add(c, u, x), bright: Math.abs(1 / (1 - (ring / x) ** 4)) })); }
/** Two heavy stars circling each other, and the ripples they send out. o: { at, apart, wide (length of one ripple), turn (turns made so far), high, out }
 *  gives { stars: [[x, y], [x, y]], h(x, y) = the stretch at a point, -1 to 1, z(x, y) = the height to draw it at }. Two ripples leave in every turn. */
export function pair({ at = [0, 0], apart = 170, wide = 300, turn = 0, high = 34, out = 1700 }) {
  const a = turn * TAU, h = (x, y) => { const dx = x - at[0], dy = y - at[1], r = Math.hypot(dx, dy); return Math.cos(2 * Math.atan2(dy, dx) - 2 * a + (TAU * r) / wide) * smooth((r - apart * 0.6) / (wide * 0.7)) * Math.sqrt(wide / Math.max(r, wide * 0.8)) * (1 - smooth((r - out * 0.55) / (out * 0.45))); };
  return { at, out, wide, turn, stars: [0, Math.PI].map((k) => add(at, polar(apart / 2, a + k))), h, z: (x, y) => h(x, y) * high };
}

// ---- 2. Clocks
/** Bounce of the flash: 0 at the bottom mirror, 1 at the top. One tick for every mirror it hits. */
export const bounce = (ticks) => 1 - Math.abs(mod(ticks, 2) - 1);
/** A dial, drawn around [0,0]. One turn of the hand is an hour. o: { r, hand (hours), lost (hours behind a clock that stayed home: the ember slice), hour (adds a short hand), numerals } */
export function face(g, look, { r = 40, hand = 0, lost = 0, hour, numerals = true, alpha: a = 1 } = {}) {
  const at = (k) => k * TAU - Math.PI / 2, H = at(hand), ink = shade(look.ground, -0.15), tick = (n, i0, i1, skip) => range(n, (i) => i).filter((i) => !skip || i % skip).map((i) => [polar(r * i0, at(i / n)), polar(r * i1, at(i / n))]);
  return g.with({ alpha: a }, () => {
    g.circle([0, 0], r, { fill: g.radial([0, 0], r * 1.15, [[0, shade(look.bone, 0.22)], [0.7, look.bone], [1, shade(look.bone, -0.2)]], [-r * 0.2, -r * 0.3]) });
    if (lost > 0.0005) g.wedge([0, 0], r * 0.8, H, at(hand + lost), { fill: look.ember }).line([[0, 0], polar(r * 0.8, at(hand + lost))], { stroke: shade(look.ember, -0.35), width: 1 });
    g.circle([0, 0], r * 0.8, { stroke: ink, width: 0.7, alpha: 0.45 }).line(tick(60, 0.84, 0.92, 5), { stroke: ink, thick: r * 0.012, cap: "butt" }).line(tick(12, 0.8, 0.95), { stroke: ink, thick: r * 0.032, cap: "butt" });
    if (numerals && r / g.px > 26) for (const [i, n] of ["60", "15", "30", "45"].entries()) g.type(n, polar(r * 0.62, at(i / 4)), r * 0.25, { fill: ink, weight: 600 });
    const point = (ang, L, w, c) => { const d = [Math.cos(ang), Math.sin(ang)], n = perp(d); g.poly([add([0, 0], d, -L * 0.2), add([0, 0], n, w), add(add([0, 0], d, L * 0.72), n, w * 0.62), add([0, 0], d, L), add(add([0, 0], d, L * 0.72), n, -w * 0.62), add([0, 0], n, -w)], { fill: c }); };
    if (hour != null) point(at(hour / 12), r * 0.5, r * 0.055, ink); point(H, r * 0.86, r * 0.045, ink);
    g.circle([0, 0], r * 0.085, { fill: look.brass, stroke: look.edge, width: 0.8 });
  });
}
/** A plain round clock in a brass case, seen from the front. o: everything face takes, and at */
export function clock(g, look, { at = [0, 0], r = 40, ...o } = {}) {
  return g.with({ at }, () => { const R = r * 1.17; g.circle([r * 0.05, r * 0.08], R, { fill: shade(look.brass, -0.6), stroke: look.edge, width: 1.2 }).circle([0, 0], R, { fill: g.linear([-R, -R], [R, R], [[0, shade(look.brass, 0.5)], [0.45, look.brass], [1, shade(look.brass, -0.4)]]), stroke: look.edge, width: 1.2 }).circle([0, 0], r * 1.04, { fill: shade(look.brass, -0.5) }); face(g, look, { r, ...o }); g.circle([0, 0], r, { stroke: look.edge, width: 1.1 }).arc([0, 0], r * 0.93, rad(200), rad(250), { stroke: "#fffaf0", thick: r * 0.03, alpha: 0.7 }); });
}
/** Draw inside a solid scene with its own small space, painted as one thing at depth(at). fn(v) gets a space with [0,0,0] at `at`. */
export function inside(w, at, size, fn, o = {}) {
  const c = w.p([0, 0, 0]), e = w.p([0, 0, 1]), x = w.p([1, 0, 0]), pitch = (Math.asin(clamp(w.eye[2], -1, 1)) * 180) / Math.PI, yaw = (Math.atan2(-w.eye[0], -w.eye[1]) * 180) / Math.PI, k = Math.abs(w.eye[2]) < 0.7 ? Math.abs(e[1] - c[1]) / Math.sqrt(1 - w.eye[2] ** 2) : Math.hypot(x[0] - c[0], (x[1] - c[1]) / (w.eye[2] || 1));
  return w.paint(at, () => { const v = space(w.g, { yaw, pitch, at: w.p(at), scale: k * size }); w.g.with({ alpha: o.alpha }, () => { fn(v); v.done(); }); }, { layer: o.layer, nudge: o.nudge });
}
const oval = (r, sq, n = 64) => range(n, (i) => [r * sq * Math.cos((i / n) * TAU), r * Math.sin((i / n) * TAU)]);
/** Heights inside the light clock: the two mirrors, the middle of the dial, and the top of the ring. */
export const CLOCK = { low: 104, high: 104 + HOP, dial: 50, top: 268, r: 40 };
/** The light clock: a flash bounces between two mirrors, and each hit is one tick on the dial below. 268 units tall, 96 wide.
 *  o: { at: [x, y, z] (under its foot), size, ticks (runs on and on: whole numbers are hits), hand and lost (hours, see face), squash (1/gamma: shorter along x when it moves),
 *  tall (1.2 stretches it upward), color of its flash (use tint), lit 0-1, alpha, layer } */
export function lightClock(w, look, o = {}) {
  const { at = [0, 0, 0], size = 1, ticks = 0.5, hand = 0, lost = 0, squash: sq = 1, tall = 1, color = look.light, lit = 1 } = o, B = look.brass;
  return inside(w, at, size, (v) => {
    const { g } = v, Z = (z) => z * tall, disc = (r, z, h, c, layer, x = {}) => v.extrude({ shape: oval(r, sq), h: Z(h), smooth: true, at: [0, 0, Z(z)], color: c, gloss: 0.3, layer, ...x }), up = bounce(ticks), z = lerp(CLOCK.low + 5, CLOCK.high - 5, up), near = (d) => clamp(1 - d * 5) ** 2 * lit, k = v.p([0, 0, 1])[1] - v.p([0, 0, 0])[1], s = Math.hypot(...sub(v.p([1, 0, 0]), v.p([0, 0, 0])));
    // foot, drum and dial
    disc(50, 0, 5, shade(B, -0.14), 1, { rim: 0.05 }); disc(44, 5, 4, B, 1.1);
    v.extrude({ shape: range(72, (i) => [42 * sq * Math.cos((i / 72) * TAU), 42 * tall * Math.sin((i / 72) * TAU)]), h: 66, axis: "y", at: [0, -40, Z(CLOCK.dial)], smooth: true, color: B, gloss: 0.35, layer: 2 });
    v.decal([0, -40, Z(CLOCK.dial)], [sq, 0, 0], [0, 0, -tall], () => { g.circle([0, 0], 38.6, { fill: shade(B, -0.5), stroke: look.edge, width: 0.8 }); face(g, look, { r: 36.5, hand, lost }); g.circle([0, 0], 36.5, { stroke: look.edge, width: 0.9 }).arc([0, 0], 34, rad(198), rad(246), { stroke: "#fffaf0", thick: 1.1, alpha: 0.6 }); }, { layer: 2.1 });
    // lower mirror
    disc(41, 91, 9, B, 3, { rim: 0 }); disc(37, 100, 4, look.steel, 3.1, { top: g.radial(v.p([0, 0, Z(104)]), 46 * s, [[0, mix(shade(look.steel, 0.35), color, 0.25 + 0.75 * near(up))], [1, shade(look.steel, -0.1 + 0.3 * near(up))]]) });
    // four rods, the glass between them, the flash
    for (const [i, a] of [45, 135, 225, 315].entries()) { const q = polar(35, rad(a)), L = i < 2 ? 4 : 6; v.cylinder({ r: 2.1, h: Z(HOP), n: 12, at: [q[0] * sq, q[1], Z(CLOCK.low)], color: B, gloss: 0.6, width: 0.9, layer: L }); for (const y of [0, HOP - 5]) v.cylinder({ r: 3.6, h: Z(5), n: 14, at: [q[0] * sq, q[1], Z(CLOCK.low + y)], color: shade(B, 0.1), width: 0.9, layer: L + 0.1 }); }
    v.paint([0, 0, 0], () => {
      const a = v.p([0, 0, Z(CLOCK.low)]), b = v.p([0, 0, Z(CLOCK.high)]), R = 23 * sq * s, e = R * Math.abs(v.eye[2]) / sq, c = v.p([0, 0, Z(z)]), dir = mod(ticks, 2) < 1 ? 1 : -1, tail = v.p([0, 0, Z(z - dir * 34 * clamp(Math.min(dir > 0 ? up : 1 - up) * 4))]), G = mix(look.sea, look.ink, 0.5);
      const tube = [...range(25, (i) => [a[0] + R * Math.cos((i / 24) * Math.PI), a[1] + e * Math.sin((i / 24) * Math.PI)]), ...range(25, (i) => [b[0] - R * Math.cos((i / 24) * Math.PI), b[1] - e * Math.sin((i / 24) * Math.PI)])];
      g.poly(tube, { fill: g.linear([a[0] - R, 0], [a[0] + R, 0], [[0, alpha(G, 0.3)], [0.18, alpha(G, 0.07)], [0.75, alpha(G, 0.03)], [1, alpha(G, 0.24)]]), stroke: alpha(G, 0.5), width: 0.9 });
      if (lit > 0) { g.glow(c, 74 * s, color, 0.62 * lit).glow(c, 26 * s, color, 0.9 * lit); g.poly([[tail[0], tail[1]], [c[0] - 5 * s, c[1]], [c[0] + 5 * s, c[1]]], { fill: g.linear(c, dist(tail, c) > 1 ? tail : add(c, [0, 1]), [[0, alpha(color, 0.9 * lit)], [1, alpha(color, 0)]]) }).circle(c, 6 * s, { fill: mix(color, "#fffaf0", 0.72), alpha: lit }); }
      g.line([[a[0] - R * 0.72, a[1] + e * 0.4 - 6 * s], [b[0] - R * 0.72, b[1] + e * 0.4 + 8 * s]], { stroke: "#fffaf0", thick: 1.6 * s, alpha: 0.34 });
    }, { layer: 5 });
    // upper mirror, dome and ring
    disc(37, 224, 3, shade(look.steel, 0.3 * near(1 - up)), 7); disc(41, 227, 8, B, 7.1, { rim: 0.06 });
    v.extrude({ shape: oval(27, sq), h: Z(6), smooth: true, at: [0, 0, Z(235)], color: B, gloss: 0.4, layer: 7.2 }).extrude({ shape: oval(9, sq, 28), h: Z(7), smooth: true, at: [0, 0, Z(241)], color: shade(B, 0.1), gloss: 0.4, layer: 7.3 });
    v.tube({ points: range(26, (i) => { const q = polar(10, (i / 26) * TAU); return [q[0] * sq, 0, Z(257 + q[1])]; }), r: 2.3, color: B, closed: true, layer: 7.25 });
    if (lit > 0 && near(1 - up) > 0) v.paint([0, 0, 0], () => g.glow(v.p([0, -30, Z(224)]), 60 * s, color, 0.5 * near(1 - up)), { layer: 8 });
  }, { layer: o.layer, nudge: o.nudge, alpha: o.alpha });
}
/** Only the two mirrors: where the clock was a moment ago. o: { at, squash, alpha } */
export function mirrors(w, look, { at = [0, 0, 0], squash: sq = 1, alpha: a = 0.5, layer } = {}) {
  return inside(w, at, 1, (v) => { for (const [z, h] of [[97, 7], [224, 7]]) v.extrude({ shape: oval(38, sq), h, smooth: true, at: [0, 0, z], color: mix(look.steel, look.ground, 0.25), layer: z }); }, { alpha: a, layer });
}
/** The way the flash has really gone while the clock moved along x at speed v. at and ticks are the clock's own. hits: how many ticks back to draw. */
export function zigzag(w, look, { at = [0, 0, 0], ticks = 0, v = 0.6, hits = 6, thick = 3.4, color = look.light, alpha: a = 1, layer } = {}) {
  const j0 = Math.floor(ticks), step = (HOP * v) / slow(v), H = (j) => at[2] + (mod(j, 2) ? CLOCK.high - 5 : CLOCK.low + 5), now = [at[0], at[1], at[2] + lerp(CLOCK.low + 5, CLOCK.high - 5, bounce(ticks))], pts = [now, ...range(hits, (i) => [at[0] - (ticks - j0 + i) * step, at[1], H(j0 - i)])];
  return w.paint(at, () => { const { g } = w, q = pts.map(w.p); for (let i = 1; i < q.length; i++) { const f = clamp(1 - (i - 1 + (ticks - j0)) / hits), f2 = clamp(1 - (i + (ticks - j0)) / hits); const p = g.linear(q[i - 1], dist(q[i - 1], q[i]) > 0.01 ? q[i] : add(q[i], [0.01, 0]), [[0, alpha(color, a * f)], [1, alpha(color, a * f2)]]); for (const [k, s] of [[7, 0.06], [3.4, 0.14], [1, 1]]) g.line([q[i - 1], q[i]], { stroke: p, thick: thick * k, alpha: s, blend: k > 1 ? "screen" : undefined }); } }, { layer, nudge: 40 });
}

// ---- 3. Light
const HALO = [[13, 0.03], [9, 0.04], [5.6, 0.06], [3, 0.12], [1, 1]];
/** The rings of light a clock has sent out, one for every tick, lying on the sheet. Every ring grows at the speed of light around the place where it started.
 *  o: { at (where the clock is now), ticks, v and heading (radians: its speed and direction), count, z(x, y) (height of the sheet), grow (stretching of space per tick, 0 for none), strength, thick } */
export function rings(w, look, { at = [0, 0, 0], ticks = 0, v = 0, heading = 0, count = 7, z, grow = 0, strength = 1, thick = 2.6, layer = -3 } = {}) {
  if (strength <= 0.01) return w;
  const { g } = w, f = mod(ticks, 1), G = 1 / slow(v), hd = [Math.cos(heading), Math.sin(heading)], M = 96;
  return w.paint(at, () => { for (let j = count; j >= 0; j--) {
    const age = (j + f) * G, a = strength * Math.min(1, age * 6) * clamp(1 - age / ((count + 0.6) * G)) ** 1.15; if (a < 0.01) continue;
    const r = grow ? (HOP / grow) * (Math.exp(grow * age) - 1) : HOP * age, c = [at[0] - hd[0] * v * HOP * age, at[1] - hd[1] * v * HOP * age], pt = (q, k = 1) => { const x = c[0] + r * k * Math.cos(q), y = c[1] + r * k * Math.sin(q); return w.p([x, y, z ? z(x, y) : at[2]]); };
    const seg = range(M + 1, (m) => pt((m / M) * TAU)), col = v > 0.01 ? g.linear(pt(heading + Math.PI), pt(heading), range(13, (i) => [i / 12, tint(look, doppler(v, Math.acos(clamp(i / 6 - 1, -1, 1))))])) : tint(look, grow ? Math.exp(grow * age) : 1);
    for (const [m, al] of HALO) g.line(seg, { stroke: col, thick: thick * m, alpha: a * al, blend: m > 1 ? "screen" : undefined });
  } }, { layer });
}
/** One ring of light on a flat page. k: how much it is stretched (see tint). */
export const ring = (g, look, c, r, { k = 1, alpha: a = 1, thick = 2.4 } = {}) => { const col = tint(look, k); for (const [m, s] of HALO) g.circle(c, r, { stroke: col, thick: thick * m, alpha: a * s, blend: m > 1 ? "screen" : undefined }); return g; };
/** A point of light. */
export const flash = (g, look, c, r = 6, { k = 1, alpha: a = 1 } = {}) => { const col = tint(look, k); return g.glow(c, r * 9, col, 0.5 * a).glow(c, r * 3.4, col, 0.8 * a).circle(c, r, { fill: mix(col, "#fffaf0", 0.7), alpha: a }); };
/** Light drawn as a wave along points. o: { length (of one wave where it starts), stretch(u) (how many times longer it is at u, 0 to 1 along the way), amp, phase (waves), thick } */
export function wave(g, look, pts, { length = 40, stretch = () => 1, amp = 14, phase = 0, thick = 3, alpha: a = 1, glow = 1 } = {}) {
  const L = pts.slice(1).reduce((s, p, i) => s + dist(p, pts[i]), 0), n = Math.max(24, Math.ceil((L / length) * 18)), out = []; let ph = -phase, i = 1, run = 0;
  for (let m = 0; m <= n; m++) { const u = m / n, s = u * L; while (i < pts.length - 1 && run + dist(pts[i - 1], pts[i]) < s) { run += dist(pts[i - 1], pts[i]); i++; } const A = pts[i - 1], d = unit(sub(pts[i], A)), k = stretch(u); if (m) ph += L / n / (length * k); out.push({ p: add(add(A, d, s - run), perp(d), Math.sin(ph * TAU) * amp * Math.min(1, u * 12, (1 - u) * 12)), k }); }
  if (glow) { const q = out.map((e) => e.p), far = dist(pts[0], pts.at(-1)) > L * 0.6; for (const [m, al] of [[6, 0.07], [3, 0.12]]) g.line(q, { stroke: far ? g.linear(pts[0], pts.at(-1), range(7, (i) => [i / 6, tint(look, stretch(i / 6))])) : tint(look, stretch(0.5)), thick: thick * m, alpha: a * al * glow, blend: "screen" }); }
  for (let m = 0; m < n; m += 6) { const seg = out.slice(m, m + 7), c = tint(look, seg[seg.length >> 1].k); if (seg.length < 2) break; g.line(seg.map((q) => q.p), { stroke: c, thick, alpha: a, cap: "butt" }); }
  return g;
}

// ---- 4. Space itself
/** The sheet that stands for space, ruled in squares of 60 (half a tick of light), fading into the dark around `center`. In a dent the ruling turns from
 *  violet to ember as time runs slower there. o: { wells: [well(...)] (dents must not overlap), waves: pair(...), center: [x, y, z], reach (how far the ruling shows),
 *  shift: [dx, dy] (slides the ruling), scale (grows the squares), minor 0-1 (how strong every second line is; leave it out and it follows the zoom), alpha, area: [x0, y0, x1, y1] (nothing outside is drawn) } */
export function sheet(w, look, { wells = [], waves, center = [0, 0, 0], reach = 900, shift = [0, 0], scale = 1, minor, alpha: a0 = 1, area, layer = -5 } = {}) {
  if (a0 <= 0.01) return w;
  const { g } = w, o = w.p([0, 0, 0]), ex = sub(w.p([1, 0, 0]), o), ey = sub(w.p([0, 1, 0]), o), ez = sub(w.p([0, 0, 1]), o), det = ex[0] * ey[1] - ex[1] * ey[0], [vx0, vy0, vx1, vy1] = g.env.view, low = Math.min(-1, ...wells.map((W) => W.z(0))), K = Math.hypot(...ex), away = [-w.eye[0], -w.eye[1]];
  // the part of the plane that can be seen
  const back = (q, z) => { const d = sub(sub(q, o), [ez[0] * z, ez[1] * z]); return [(d[0] * ey[1] - d[1] * ey[0]) / det, (d[1] * ex[0] - d[0] * ex[1]) / det]; }, C = [[vx0, vy0], [vx1, vy0], [vx1, vy1], [vx0, vy1]].flatMap((q) => [back(q, 0), back(q, low)]), pick = (k, f, lim) => (f < 0 ? Math.max(lim ?? -1e9, Math.min(...C.map((q) => q[k]))) : Math.min(lim ?? 1e9, Math.max(...C.map((q) => q[k]))));
  const X0 = pick(0, -1, area?.[0]), X1 = pick(0, 1, area?.[2]), Y0 = pick(1, -1, area?.[1]), Y1 = pick(1, 1, area?.[3]), pc = w.p(center), R = reach * K, px = K / g.px, see = (q) => clamp(1 - dist(q, pc) / R), flood = (c, k = 1) => g.radial(pc, R, [[0, 0.8], [0.3, 0.55], [0.65, 0.2], [1, 0]].map(([t, v]) => [t, alpha(c, Math.min(1, v * k))]));
  const L = [-0.52, -0.45, 0.73], nrm = (sx, sy) => { const l = Math.hypot(sx, sy, 1); return [-sx / l, -sy / l, 1 / l]; }, lit = (n) => n[0] * L[0] + n[1] * L[1] + n[2] * L[2] - L[2], front = (n) => n[0] * w.eye[0] + n[1] * w.eye[1] + n[2] * w.eye[2] > 0.015, cloth = (k, f) => (k > 0 ? mix(look.ground, mix(look.web, look.ink, 0.12), clamp(k * f, 0, 0.85)) : mix(look.ground, look.edge, clamp(-k * f * 1.1, 0, 0.8)));
  // the ruling. Lines too close together to see drop out one by one
  let gap = CELL * scale; while (gap * px < 26) gap *= 2; const flat = Math.abs(det) / Math.hypot(...ex) / g.px, thin = minor ?? clamp((gap * px - 26) / 26); let gapY = gap; const least = 13 + 13 * clamp(1 - Math.abs(w.eye[2]) * 2); while (gapY * flat < least) gapY *= 2; const fade = [thin, Math.min(thin, clamp((gapY * flat - least) / least))], plain = [[], [], []], runs = wells.map(() => [{}, {}]), LEVELS = 8;
  for (const along of [true, false]) {
    const [a, b, s0, s1, sh] = along ? [X0, X1, Y0, Y1, shift[1]] : [Y0, Y1, X0, X1, shift[0]], ai = along ? 0 : 1, step = along ? gapY : gap, lod = fade[along ? 1 : 0], hv = along ? 2 : 1;
    for (let i = Math.ceil((s0 - sh) / step); i <= Math.floor((s1 - sh) / step); i++) {
      const c = i * step + sh, h = i % 2 === 0 ? 0 : hv, P = (v) => (along ? [v, c] : [c, v]); if (h && lod < 0.05) continue;
      if (waves) { plain[h].push(range(Math.ceil((b - a) / 20) + 1, (k) => { const q = P(Math.min(b, a + k * 20)); return w.p([q[0], q[1], waves.z(...q)]); })); continue; }
      let v = a; const spans = wells.map((W, n) => { const e = c - W.at[1 - ai], m = Math.sqrt(Math.max(0, W.out ** 2 - e * e)); return { W, n, e, lo: Math.max(a, W.at[ai] - m), hi: Math.min(b, W.at[ai] + m) }; }).filter((q) => q.hi - q.lo > 0.01).sort((p, q) => p.lo - q.lo);
      for (const { W, n, e, lo, hi } of spans) {
        if (lo > v) plain[h].push([w.p([...P(v), 0]), w.p([...P(lo), 0])]); v = Math.max(v, hi); let run = null, key = null, p = lo;
        while (p <= hi) { // finer steps close to the middle, where the sheet turns steeply
          const u = p - W.at[ai], r = Math.hypot(u, e), hole = !W.R && r <= W.rs * 1.0005, sl = hole ? 0 : Math.min(60, W.slope(r)), d = along ? [u, e] : [e, u], q = w.p([...P(p), W.z(Math.max(r, W.R ? 0 : W.rs))]);
          const now = hole || (r > 1 && !front(nrm((sl * d[0]) / r, (sl * d[1]) / r))) ? null : `${d[0] * away[0] + d[1] * away[1] > 0 ? 0 : 1}|${h}|${Math.round((1 - W.hover(Math.max(r, W.R || W.rs))) * LEVELS)}`;
          if (now !== key) { if (run && now) run.push(q); run = now ? [q] : null; key = now; if (now) { const [half, hv, lv] = now.split("|"); ((runs[n][half][hv + "|" + lv] ??= []).push(run)); } } else run?.push(q);
          if (p >= hi) break; p = Math.min(hi, p + Math.max(3 / px, Math.min(24, Math.max(1.5, (r - (W.R ? 0 : W.rs)) * 0.12))));
        }
      }
      if (v < b) plain[h].push([w.p([...P(v), 0]), w.p([...P(b), 0])]);
    }
  }
  return w.paint(center, () => g.with({ alpha: a0 }, () => {
    if (waves) { // rippled cloth: every patch follows the spiral of the wave, so the light runs along it
      const n = 72, sub8 = 14, wide = waves.wide, tr = (i, j) => { const f = (i / n) * TAU, r = wide * (j / sub8 - f / Math.PI + mod(waves.turn, 0.5) * 2); return { r, f }; }, at = ({ r, f }) => { const x = waves.at[0] + r * Math.cos(f), y = waves.at[1] + r * Math.sin(f); return w.p([x, y, waves.z(x, y)]); };
      for (let i = 0; i < n; i++) for (let j = 0; j < (waves.out / wide + 2) * sub8 + 2; j++) { const a = tr(i, j), b = tr(i, j + 1), c = tr(i + 1, j + 1), d = tr(i + 1, j); if (a.r < 0 || d.r < 0 || a.r > waves.out) continue; const m = { r: (a.r + c.r) / 2, f: (a.f + c.f) / 2 }, x = waves.at[0] + m.r * Math.cos(m.f), y = waves.at[1] + m.r * Math.sin(m.f), pm = w.p([x, y, 0]); if (pm[0] < vx0 - 40 || pm[0] > vx1 + 40 || pm[1] < vy0 - 60 || pm[1] > vy1 + 60) continue; const f = see(pm); if (f < 0.02) continue; const e = 5, k = lit(nrm(((waves.z(x + e, y) - waves.z(x - e, y)) / (2 * e)) * 1.7, ((waves.z(x, y + e) - waves.z(x, y - e)) / (2 * e)) * 1.7)), col = cloth(k * 2.5, smooth(f * 1.35)); if (Math.abs(k * f) < 0.006) continue; g.poly([a, b, c, d].map(at), { fill: col, stroke: col, width: 0.8 }); }
    }
    wells.forEach((W, n) => { const rim = W.R ? 0 : W.rs, sect = 80, rows = 32, rr = (i) => rim + (W.out - rim) * (i / rows) ** 2.1;
      for (const half of [0, 1]) { // the far wall, then the near one
        for (let i = rows - 1; i >= 0; i--) { const r0 = rr(i), r1 = rr(i + 1), z0 = W.z(r0), z1 = W.z(r1), sl = (z1 - z0) / (r1 - r0), slowed = 1 - W.hover(Math.max((r0 + r1) / 2, W.R || W.rs)); for (let k = 0; k < sect; k++) { const a = (k / sect) * TAU, b = ((k + 1) / sect) * TAU, m = (a + b) / 2, cm = Math.cos(m), sm = Math.sin(m); if ((cm * away[0] + sm * away[1] > 0 ? 0 : 1) !== half) continue; const nn = nrm(sl * cm, sl * sm); if (!front(nn)) continue; const at = (r, q, z) => w.p([W.at[0] + r * Math.cos(q), W.at[1] + r * Math.sin(q), z]), q = [at(r0, a, z0), at(r1, a, z1), at(r1, b, z1), at(r0, b, z0)], f = clamp(see(q[0]) * 1.6); if (f < 0.02) continue; const shown = lit(nn) * 1.25 + slowed * 0.1; if (slowed < 0.08 && Math.abs(shown) * f < 0.012) continue; let c = cloth(shown, f); if (slowed > 0.1) c = mix(c, look.ember, (slowed - 0.1) * 0.3 * f); g.poly(q, { fill: c, stroke: c, width: 0.9 }); } }
        for (const key in runs[n][half]) { const [h, lv] = key.split("|").map(Number); g.line(runs[n][half][key], { stroke: flood(mix(mix(look.web, look.ink, 0.15), look.ember, clamp((lv / LEVELS) * 1.5)), 1.5), width: 1.05, alpha: h ? fade[h - 1] : 1, cap: "butt" }); }
      }
      if (!W.R) { const zt = W.z(W.rs); g.poly(range(72, (i) => w.p([W.at[0] + W.rs * Math.cos((i / 72) * TAU), W.at[1] + W.rs * Math.sin((i / 72) * TAU), zt])), { fill: look.shadow, stroke: look.ember, width: 1.6 }); }
    });
    g.line(plain[0], { stroke: flood(look.web), width: 1, cap: "butt" }); for (const h of [1, 2]) if (fade[h - 1] > 0.05) g.line(plain[h], { stroke: flood(look.web), width: 1, alpha: fade[h - 1], cap: "butt" });
  }), { layer });
}
/** Far stars behind everything, fixed to the screen. o: { alpha, pan: [x, y] in screen pixels, n } */
export function stars(g, look, { alpha: a = 1, pan = [0, 0], n = 230 } = {}) {
  if (a <= 0.01) return g; const [x0, y0, x1, y1] = g.env.view, W = (x1 - x0) * 1.1, H = (y1 - y0) * 1.1, sets = [[], [], []];
  for (let i = 0; i < n; i++) { const k = hash(i, 3) ** 3, x = x0 + mod(hash(i, 1) * W + pan[0] * g.px * (0.3 + k), W), y = y0 + mod(hash(i, 2) * H + pan[1] * g.px * (0.3 + k), H); sets[k > 0.5 ? 2 : k > 0.12 ? 1 : 0].push([[x, y], [x + g.px * 0.01, y]]); }
  sets.forEach((s, i) => g.line(s, { stroke: i === 1 ? look.light : look.ink, width: [1.1, 1.8, 2.8][i], alpha: a * [0.45, 0.65, 0.9][i] })); return g;
}

// ---- 5. Heavy things
/** A star: a ball of light. o: { at (its middle), r, t (seconds: it turns slowly), glow 0-1 }. It rests in its dent at z = W.z(0) + r. */
export function star(w, look, { at = [0, 0, 0], r = 150, t = 0, glow = 1, alpha: a = 1, layer, nudge } = {}) {
  return w.paint(at, () => w.g.with({ alpha: a }, () => {
    const { g } = w, c = w.p(at), R = r * Math.hypot(...sub(w.p([1, 0, 0]), w.p([0, 0, 0]))) , hot = mix(look.light, "#fffaf0", 0.45), up = w.eye[2], fl = Math.sqrt(1 - up * up);
    g.glow(c, R * 3, look.brass, 0.42 * glow).glow(c, R * 1.7, look.light, 0.5 * glow);
    g.circle(c, R, { fill: g.radial(c, R, [[0, hot], [0.45, look.light], [0.78, mix(look.light, look.brass, 0.75)], [0.94, mix(look.brass, look.ember, 0.6)], [1, look.ember]], [c[0] - R * 0.12, c[1] - R * 0.14]) });
    // cells of rising gas, lying on the ball
    const cells = [[], []]; for (let i = 0; i < 900; i++) { const z = spread(i, 11), q = hash(i, 12) * TAU + t * 0.04, k = Math.sqrt(1 - z * z), X = k * Math.sin(q), D = k * Math.cos(q), Y = z * fl - D * up, front = D * fl + z * up; if (front < 0.06) continue; const l = Math.hypot(X, Y) || 1, u = [X / l, -Y / l], size = R * (0.012 + 0.024 * hash(i, 13) ** 2); cells[i % 2].push(range(10, (m) => { const b = (m / 10) * TAU, e = size * (1 + 0.22 * Math.cos(2 * b + i)), x = Math.cos(b) * e * front, y = Math.sin(b) * e; return [c[0] + X * R + u[0] * x - u[1] * y, c[1] - Y * R + u[1] * x + u[0] * y]; })); }
    g.with({ clip: range(72, (i) => polar(R, (i / 72) * TAU, c)) }, () => g.poly(cells[0], { fill: mix(look.brass, look.ember, 0.45), alpha: 0.15 }).poly(cells[1], { fill: "#fffaf0", alpha: 0.17 }));
    g.circle(c, R, { stroke: mix(look.ember, look.light, 0.4), width: 1.2, alpha: 0.9 });
  }), { layer, nudge });
}
/** The Earth with real coastlines, from the Astronomy drawings. o: { at, r, spin and tilt (degrees), sun (a point the light comes from), clouds, cities, night, alpha, layer }. onEarth and facing in ../astronomy/parts.mjs place things on it. */
export const earth = (w, look, o = {}) => globe(w, { ...look, land: mix(look.brass, look.sea, 0.42), cream: look.bone, sun: look.brass, rust: look.ember, moon: look.steel }, o);
const SWIRL = new Map(), swirl = (seed, arms) => { const key = seed * 10 + arms; if (!SWIRL.has(key)) { const b = 2.1 + hash(seed, 71) * 1.3, at = (u, k) => polar(u, b * Math.log(u + 0.09) * 1.25 + (k / arms) * TAU); SWIRL.set(key, { arms: range(arms, (k) => range(40, (i) => at(0.1 + 0.88 * (i / 39), k))), spurs: range(arms * 7, (i) => { const k = (i % arms) + (hash(i, seed + 21) - 0.5) * 0.5, u0 = 0.2 + 0.55 * hash(i, seed + 22); return range(14, (m) => { const u = u0 + (0.12 + 0.14 * hash(i, seed + 23)) * (m / 13); return polar(u, b * Math.log(u0 + 0.09) * 1.25 + (k / arms) * TAU + (u - u0) * 3.4); }); }), dots: range(900, (i) => { const u = 0.06 + 0.95 * hash(i, seed) ** 0.75, k = i % arms, p = at(u, k), s = 0.085 * (0.4 + u) * (i % 5 ? 1 : 2.4); return { p: [p[0] + s * spread(i, seed + 5) * 1.6, p[1] + s * spread(i, seed + 6) * 1.6], c: hash(i, seed + 7), s: hash(i, seed + 8) }; }) }); } return SWIRL.get(key); };
/** A spiral galaxy. o: { at, r, turn (degrees), lean (degrees: 0 lies flat on the sheet, 90 stands facing you), arms, seed (each number is another galaxy), stretch (how much its light is stretched), alpha } */
export function galaxy(w, look, { at = [0, 0, 0], r = 100, turn = 0, lean = 0, arms = 2, seed = 1, stretch: k = 1, alpha: a = 1, layer } = {}) {
  if (a <= 0.01) return w; const c = rad(turn), l = rad(lean), u = [Math.cos(c), Math.sin(c) * Math.cos(l), Math.sin(c) * Math.sin(l)], v = [Math.sin(c), -Math.cos(c) * Math.cos(l), -Math.cos(c) * Math.sin(l)], S = swirl(seed, arms), warm = tint(look, k), cool = tint({ ...look, light: mix(look.sea, look.ink, 0.55) }, k), core = mix(warm, "#fffaf0", k > 1.15 ? 0.25 : 0.6);
  w.paint(at, () => { const q = w.p(at), R = r * Math.hypot(...sub(w.p([1, 0, 0]), w.p([0, 0, 0]))); w.g.glow(q, R * 1.25, warm, 0.2 * a).glow(q, R * 0.42, warm, 0.7 * a); }, { layer });
  return w.decal(at, u, v, (g) => g.with({ alpha: a, scale: r }, () => {
    const big = r / w.g.px > 22;
    g.circle([0, 0], 1, { fill: g.radial([0, 0], 1, [[0, alpha(warm, 0.5)], [0.35, alpha(cool, 0.2)], [1, alpha(cool, 0)]]), blend: "screen" });
    const thin = (c) => g.radial([0, 0], 1, [[0, c], [0.45, alpha(c, 0.7)], [0.97, alpha(c, 0)]]); for (const [th, al] of [[0.24, 0.13], [0.12, 0.2], [0.045, 0.3]]) g.line(S.arms, { stroke: thin(cool), thick: th, alpha: al, blend: "screen" }); g.line(S.spurs, { stroke: thin(cool), thick: 0.022, alpha: 0.3, blend: "screen" });
    if (big) for (const [lo, hi, col, th] of [[0, 0.5, mix(cool, look.ink, 0.35), 0.013], [0.5, 0.9, warm, 0.017], [0.9, 1, look.ember, 0.02]]) g.line(S.dots.slice(0, 60 + (r / w.g.px) * 6).filter((d) => d.c >= lo && d.c < hi).map((d) => [d.p, [d.p[0] + 0.0005, d.p[1]]]), { stroke: col, thick: th * 0.8, alpha: 0.8 });
    g.circle([0, 0], 0.17, { fill: g.radial([0, 0], 0.17, [[0, core], [0.5, alpha(core, 0.75)], [1, alpha(core, 0)]]) });
  }), { layer, nudge: -0.5 });
}
// A black hole as an eye would see it. Light is traced backward from the eye past the hole (u'' = 1.5 u^2 - u, u = rs/r), and TRACE keeps, for every
// angle around the hole and every ring of the disc, how far from the middle of the picture that ring appears.
const RIN = 3, ROUT = 9, RINGS = 40, PHI = 160; let TRACE;
const trace = () => (TRACE ??= (() => {
  const bs = [...range(60, (i) => 0.02 + (2.578 * i) / 60), ...range(130, (i) => 2.59808 + 10 ** lerp(-5, 1.02, i / 129))], tab = bs.map((b) => { let u = 0, v = 1 / b; const out = [0], sub = 8, h = TAU / PHI / sub, acc = (x) => 1.5 * x * x - x; for (let i = 1; i <= PHI; i++) { for (let k = 0; k < sub && u >= 0 && u < 1.2; k++) { const k1 = acc(u), u2 = u + (v * h) / 2, v2 = v + (k1 * h) / 2, k2 = acc(u2), u3 = u + (v2 * h) / 2, v3 = v + (k2 * h) / 2, k3 = acc(u3), u4 = u + v3 * h, v4 = v + k3 * h; u += (h / 6) * (v + 2 * v2 + 2 * v3 + v4); v += (h / 6) * (k1 + 2 * k2 + 2 * k3 + acc(u4)); } out.push(u < 0 ? -1 : u >= 1.2 ? 9 : u); } return out; });
  const rr = range(RINGS, (i) => RIN + (ROUT - RIN) * (i / (RINGS - 1)) ** 1.35);
  return { rr, b: rr.map((r) => range(PHI + 1, (p) => { for (let i = bs.length - 1; i > 0; i--) { const hi = tab[i][p], lo = tab[i - 1][p]; if (hi <= 1 / r && lo > 1 / r) return lerp(bs[i], bs[i - 1], clamp((1 / r - Math.max(hi, 0)) / (Math.min(lo, 1.2) - Math.max(hi, 0) || 1))); } return p ? 2.59809 : 0; })) };
})());
/** A black hole with a disc of hot gas around it, as it would really look, bent light and all. The side turning toward you is brighter.
 *  o: { at (its middle on the page), rs (the radius of its edge; the dark disc you see is 2.6 times as wide), pitch (degrees the eye stands above the disc, 4 to 80), t (seconds: the gas turns), disc 0-1 (how much gas is glowing), alpha (it fades in by lighting up) } */
export function blackHole(g, look, { at = [0, 0], rs = 60, pitch = 9, t = 0, disc = 1, alpha: a = 1 } = {}) {
  if (a <= 0.01) return g; const T = trace(), sp = Math.sin(rad(pitch)), cp = Math.cos(rad(pitch)), tp = Math.tan(rad(pitch)), M = 150, hot = [shade(look.ember, -0.62), shade(look.ember, -0.22), look.ember, look.brass, look.light, "#fffaf0"];
  // one direction around the picture: where along the traced light it meets the disc, and which part of the disc that is
  const spoke = (q, second) => { const tq = (q / M) * TAU, al = tq - 0.42 * Math.sin(2 * tq), s = Math.sin(al), c = Math.cos(al), ph = (s < 0 ? Math.atan(tp / -s) : Math.PI - Math.atan(tp / (s || 1e-9))) + (second ? Math.PI : 0), f = clamp(ph / TAU) * PHI, i = Math.min(PHI - 1, Math.floor(f)); return { s, c, i, f: f - i, az: Math.atan2(Math.sin(ph) * s * sp - Math.cos(ph) * cp, c * Math.sin(ph)) }; };
  disc *= a; return g.with({}, () => {
    g.glow(at, rs * 13, look.ember, 0.2 * disc).glow(at, rs * 7, look.brass, 0.22 * disc); g.circle(at, rs * 2.6, { fill: look.shadow, alpha: smooth(a * 1.6) });
    if (disc > 0.01) for (const second of [true, false]) {
      if (!second) g.circle(at, rs * 2.62, { stroke: look.light, width: 1.1, alpha: 0.5 * disc });
      const spokes = range(M + 1, (q) => spoke(q, second)), P = T.b.map((row) => spokes.map((o) => { const b = lerp(row[o.i], row[o.i + 1], o.f) * rs; return [at[0] + b * o.c, at[1] - b * o.s]; })), fill = Array.from({ length: 24 }, () => []), thread = Array.from({ length: 24 }, () => []);
      for (let k = 0; k < RINGS - 1; k++) {
        const r = (T.rr[k] + T.rr[k + 1]) / 2, om = Math.sqrt(0.5 / r ** 3), F = ((r ** -3 * (1 - Math.sqrt(RIN / (r + 0.12)))) / 0.0021) * (1 - smooth((r - ROUT * 0.72) / (ROUT * 0.3))), still = Math.sqrt(1 - 1.5 / r); let from = 0, was = -1;
        for (let q = 0; q <= M; q++) { // neighbors of one tone become one band
          let i = -1; if (q < M) { const o = spokes[q], z = (1 + (om * (P[k][q][0] - at[0]) * cp) / rs) / still, th = o.az - om * t * 9, n = 1 + 0.16 * Math.sin(th * (1 + (k % 3)) + k * 2.4) + 0.1 * Math.sin(th * (3 + (k % 2)) + k * 5.1); i = Math.round(clamp((F / z ** 4) ** 0.46 * n * 0.86 * disc) * 23); }
          if (i === was) continue; if (was > 0) { const near = P[k].slice(from, q + 1); fill[was].push([...near, ...P[k + 1].slice(from, q + 1).reverse()]); if (k % 2 === 0) thread[Math.min(23, was + 4)].push(near); } from = q; was = i;
        }
      }
      fill.forEach((f, i) => { if (!f.length) return; const c = mix(look.ground, ramp(hot, i / 23), Math.min(1, 0.2 + i / 8)); g.poly(f, { fill: c, stroke: c, width: 0.7 }); }); thread.forEach((f, i) => f.length && g.line(f, { stroke: ramp(hot, i / 23), width: 0.8, alpha: 0.6, cap: "butt" }));
    }
  });
}

// ---- 6. Travelers, seen from the side. All of them stand on `at` and take size.
const rounded = (g, len, R, col) => ({ fill: g.linear([0, -R], [0, R], [[0, shade(col, -0.05)], [0.22, shade(col, 0.4)], [0.5, col], [1, shade(col, -0.5)]]), stroke: g.look.edge, width: 1.2 });
/** A rocket, 420 long and 124 wide, flying toward +x. at is its middle. o: { size, rot (radians; -Math.PI/2 stands it upright), squash (1/gamma: shorter along the way it flies), flame 0-1, t,
 *  bay 0-1 (opens the big window), within: (g) => {...} draws in the cabin, floor at y = 44, ceiling at y = -46, x from -78 to 78 } */
export function ship(g, look, { at = [0, 0], size = 1, rot = 0, squash = 1, flame = 0, t = 0, bay = 0, within, alpha: a = 1 } = {}) {
  return g.with({ at, rot, scale: [size * squash, size], alpha: a }, () => {
    const half = [[-176, 34], [-160, 44], [-110, 57], [-40, 62], [40, 62], [100, 52], [150, 33], [185, 12], [198, 0]], top = [...range(8, (i) => i)].flatMap((i) => range(8, (m) => { const u = m / 8, [p0, p1, p2, p3] = [half[Math.max(0, i - 1)], half[i], half[i + 1], half[Math.min(8, i + 2)]], f = (j) => 0.5 * (2 * p1[j] + (p2[j] - p0[j]) * u + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * u * u + (3 * p1[j] - p0[j] - 3 * p2[j] + p3[j]) * u ** 3); return [f(0), -Math.max(0, f(1))]; })).concat([[198, 0]]), hull = [...top, ...[...top].reverse().map(([x, y]) => [x, -y])], R = (x) => { const q = top.find((p) => p[0] >= x); return q ? -q[1] : 0; };
    if (flame > 0) { const L = (150 + 14 * Math.sin(t * 23) + 9 * Math.sin(t * 37)) * flame; g.glow([-215, 0], 130, look.ember, 0.5 * flame); for (const [k, c, al] of [[1, look.ember, 0.75], [0.7, look.brass, 0.85], [0.42, "#fffaf0", 0.95]]) g.poly([...range(21, (i) => { const u = i / 20; return [-200 - L * k * u, -(22 + 26 * u) * k * (1 - u ** 1.6)]; }), ...range(21, (i) => { const u = 1 - i / 20; return [-200 - L * k * u, (22 + 26 * u) * k * (1 - u ** 1.6)]; })], { fill: g.linear([-200, 0], [-200 - L * k, 0], [[0, alpha(c, al)], [1, alpha(c, 0)]]) }); }
    for (const s of [1, -1]) g.poly([[-168, 38 * s], [-206, 92 * s], [-176, 94 * s], [-84, 58 * s]], { fill: s < 0 ? look.ember : shade(look.ember, -0.3), stroke: look.edge, width: 1.2 }).line([[-182, 88 * s], [-104, 58 * s]], { stroke: shade(look.ember, s < 0 ? 0.35 : -0.05), width: 1 });
    g.poly([[-174, -22], [-206, -30], [-206, 30], [-174, 22]], rounded(g, 0, 30, look.steel)).line([[-190, -26], [-190, 26]], { stroke: look.edge, width: 0.8, alpha: 0.6 });
    g.poly(hull, rounded(g, 0, 62, look.bone));
    const band = (x0, x1, col) => { const n = 20, pts = [...range(n + 1, (i) => { const y = lerp(-1, 1, i / n); return [x0 + 9 * Math.sqrt(1 - y * y), y * R(x0)]; }), ...(x1 > 200 ? [[220, 70], [220, -70]] : range(n + 1, (i) => { const y = lerp(1, -1, i / n); return [x1 + 9 * Math.sqrt(1 - y * y), y * R(x1)]; }))]; g.poly(pts, rounded(g, 0, 62, col)); };
    g.with({ clip: hull }, () => { band(128, 212, look.ember); band(-150, -136, look.ember); for (const x of [-100, 96]) g.line(range(21, (i) => { const y = lerp(-1, 1, i / 20); return [x + 9 * Math.sqrt(1 - y * y), y * R(x)]; }), { stroke: look.edge, width: 0.8, alpha: 0.55 }); g.line(range(17, (i) => [[-94 + i * 11.4, -53.5], [-93.9 + i * 11.4, -53.5]]), { stroke: look.edge, thick: 1.8, alpha: 0.4 }); });
    const pane = [[-88, -44], [-80, -50], [80, -50], [88, -44], [88, 42], [80, 48], [-80, 48], [-88, 42]];
    if (bay < 1) g.with({ alpha: 1 - bay }, () => { for (const x of [-62, 0, 62]) g.circle([x, -6], 21, { fill: look.brass, stroke: look.edge, width: 1.1 }).circle([x, -6], 15.5, { fill: g.linear([x, -22], [x, 10], [[0, mix(look.sea, look.ground, 0.55)], [1, look.ground]]), stroke: look.edge, width: 1 }).arc([x, -6], 11.5, rad(195), rad(255), { stroke: look.ink, thick: 1.8, alpha: 0.55 }); });
    if (bay > 0) g.with({ alpha: bay }, () => { g.poly(pane, { fill: look.brass, stroke: look.edge, width: 1.3 }); const inn = pane.map(([x, y]) => [x * 0.945, y * 0.92]); g.with({ clip: inn }, () => { g.rect(-90, -50, 180, 100, { fill: g.linear([0, -46], [0, 44], [[0, mix(look.ground, look.web, 0.34)], [1, mix(look.ground, look.web, 0.12)]]) }); g.line(range(5, (i) => [[-60 + i * 30, -50], [-60 + i * 30, 44]]), { stroke: look.web, width: 0.8, alpha: 0.3 }).rect(-90, 40, 180, 10, { fill: shade(look.steel, -0.35) }).line([[-90, 40], [90, 40]], { stroke: look.edge, width: 1 }); within?.(g); }); g.poly(inn, { stroke: look.edge, width: 1.1 }).line([[-74, -40], [-52, -40]], { stroke: "#fffaf0", thick: 2, alpha: 0.35 }); });
  });
}
/** A railway carriage with its side taken away, 460 long and 176 high. at is the middle of the rail under it. o: { size, squash, roll (radians the wheels have turned), within: (g) => {...} } The floor is at y = -40, the ceiling at y = -148, x from -216 to 216. */
export function carriage(g, look, { at = [0, 0], size = 1, squash = 1, roll = 0, within, alpha: a = 1 } = {}) {
  return g.with({ at, scale: [size * squash, size], alpha: a }, () => {
    for (const x of [-158, -112, 112, 158]) { g.circle([x, -18], 18, { fill: look.steel, stroke: look.edge, width: 1.2 }).circle([x, -18], 13.5, { fill: shade(look.steel, -0.42), stroke: look.edge, width: 0.8 }); g.line(range(6, (i) => [[x, -18], polar(13.5, roll + (i / 6) * TAU, [x, -18])]), { stroke: look.steel, thick: 2.4, cap: "butt" }).circle([x, -18], 4.6, { fill: look.brass, stroke: look.edge, width: 0.8 }); }
    for (const s of [-1, 1]) g.rect(s * 135 - 38, -25, 76, 6, { fill: shade(look.steel, -0.3), stroke: look.edge, width: 1, r: 2 }).rect(s > 0 ? 226 : -246, -44, 20, 7, { fill: look.steel, stroke: look.edge, width: 1 });
    g.rect(-226, -152, 452, 112, { fill: g.linear([0, -152], [0, -40], [[0, mix(look.ground, look.web, 0.42)], [1, mix(look.ground, look.web, 0.24)]]), stroke: look.edge, width: 1.2 });
    for (const x of [-166, -83, 0, 83, 166]) g.rect(x - 29, -134, 58, 46, { fill: look.brass, stroke: look.edge, width: 0.9, r: 6 }).rect(x - 25, -130, 50, 38, { fill: g.linear([0, -130], [0, -92], [[0, mix(look.ground, look.sea, 0.28)], [1, look.ground]]), stroke: look.edge, width: 0.9, r: 4 });
    g.line([[-216, -76], [216, -76]], { stroke: look.web, width: 1, alpha: 0.5 }); within?.(g);
    for (const s of [-1, 1]) g.rect(s > 0 ? 216 : -228, -152, 12, 112, { fill: g.linear([s > 0 ? 216 : -228, 0], [s > 0 ? 228 : -216, 0], [[0, shade(look.ember, 0.14)], [1, shade(look.ember, -0.25)]]), stroke: look.edge, width: 1.1 });
    g.rect(-232, -42, 464, 14, { fill: g.linear([0, -42], [0, -28], [[0, look.ember], [1, shade(look.ember, -0.38)]]), stroke: look.edge, width: 1.2, r: 2 }).line([[-228, -38.5], [228, -38.5]], { stroke: look.brass, thick: 1.6 });
    g.poly([[-238, -150], [-232, -160], [-206, -171], [-150, -176], [150, -176], [206, -171], [232, -160], [238, -150]], { fill: g.linear([0, -176], [0, -150], [[0, shade(look.bone, 0.2)], [1, shade(look.bone, -0.32)]]), stroke: look.edge, width: 1.2 }); for (const x of [-120, 0, 120]) g.rect(x - 12, -182, 24, 7, { fill: look.brass, stroke: look.edge, width: 1, r: 2 });
  });
}
const JOINTS = { // [hip lift, near leg, far leg, near arm, far arm] as [upper, lower] angles in degrees from straight down, forward positive
  stand: [0, [7, 2], [-9, -4], [-7, 8], [8, 20]], walk: [2, [24, 8], [-20, -44], [-26, -8], [24, 44]], hold: [0, [7, 2], [-9, -4], [78, 96], [4, 12]], point: [0, [6, 2], [-8, -4], [98, 100], [-6, 6]], reach: [0, [7, 2], [-9, -4], [150, 165], [6, 12]], sit: [22, [84, 2], [78, -4], [34, 80], [30, 74]], float: [-4, [26, -34], [-8, -52], [62, 100], [-48, -20]], fall: [0, [22, 40], [-18, -30], [128, 150], [-120, -150]],
};
const limb = (p, [a, b], l1, l2) => { const q = [p[0] + Math.sin(rad(a)) * l1, p[1] + Math.cos(rad(a)) * l1]; return [p, q, [q[0] + Math.sin(rad(b)) * l2, q[1] + Math.cos(rad(b)) * l2]]; };
const body = (pose, age) => { const [lift, l1, l2, a1, a2] = JOINTS[pose] ?? JOINTS.stand, hip = [0, -47 + lift], st = age * 9, sh = [st * 0.62, -79 + lift + age * 1.5]; return { hip, sh, head: [sh[0] + 0.8 + st * 0.4, sh[1] - 13.5 + age], legs: [limb([1.6, hip[1]], l1, 23.5, 22.5), limb([-1.6, hip[1]], l2, 23.5, 22.5)], arms: [limb([sh[0] + 0.6, sh[1] + 3], a1, 15.5, 15), limb([sh[0] - 0.6, sh[1] + 3], a2, 15.5, 15)] }; };
/** A small figure, 100 tall by default, standing on `at`. o: { h, pose: stand walk hold point reach sit float fall, face (1 looks right, -1 left), coat (a color), age 0-1 (gray hair, a stoop, a stick), rot, alpha } */
export function person(g, look, { at = [0, 0], h = 100, pose = "stand", face: f = 1, coat = look.sea, age = 0, rot = 0, alpha: a = 1 } = {}) {
  return g.with({ at, rot, scale: [(h / 100) * f, h / 100], alpha: a }, () => {
    const B = body(pose, age), dark = mix(look.ground, look.web, 0.5), skin = mix(look.brass, look.bone, 0.35), ln = (p, c, th) => g.line(p, { stroke: look.edge, thick: th + 1.7 * g.px }).line(p, { stroke: c, thick: th }), shoe = (l) => { const k = l[2]; g.poly([[k[0] - 3.4, k[1] - 2.6], [k[0] + 3.4, k[1] - 3.2], [k[0] + 9.6, k[1] - 0.4], [k[0] + 10, k[1] + 2], [k[0] - 4, k[1] + 2]], { fill: shade(look.brass, -0.55), stroke: look.edge, width: 0.8 }); };
    ln(B.arms[1], shade(coat, -0.42), 5.6); g.circle(B.arms[1][2], 2.9, { fill: shade(skin, -0.3) }); if (age > 0.4) { const q = B.arms[0][2]; g.line([[q[0] + 5, q[1] - 1], [q[0] + 1, q[1] - 2], [q[0] + 7, 1]], { stroke: look.brass, thick: 1.8 }); }
    shoe(B.legs[1]); ln(B.legs[1], shade(dark, -0.25), 7.4); shoe(B.legs[0]); ln(B.legs[0], dark, 7.8);
    const [hx, hy] = B.hip, [sx, sy] = B.sh, coatP = through([[sx - 7.8, sy + 3], [sx - 5.6, sy - 1.8], [sx, sy - 3.8], [sx + 5.6, sy - 1.8], [sx + 7.6, sy + 4], [hx + 6.4, hy - 13], [hx + 9.6, hy + 5], [hx + 9, hy + 8.4], [hx - 8.8, hy + 8.4], [hx - 9.4, hy + 5], [hx - 6.4, hy - 13]], 5, true);
    g.line([[sx, sy], B.head], { stroke: shade(skin, -0.2), thick: 5.4 }).poly(coatP, { fill: g.linear([sx - 9, 0], [sx + 9, 0], [[0, shade(coat, 0.2)], [0.5, coat], [1, shade(coat, -0.36)]]), stroke: look.edge, width: 1.1 }).line([[sx + 1.4, sy], [hx + 1.6, hy + 6.4]], { stroke: shade(coat, -0.5), width: 0.8 });
    ln(B.arms[0], shade(coat, 0.06), 6); g.circle(B.arms[0][2], 3.1, { fill: skin, stroke: look.edge, width: 0.8 });
    const [cx, cy] = B.head, hair = mix(mix(look.edge, look.brass, 0.34), look.bone, age); g.ellipse([cx, cy], 5.9, 7.2, { fill: skin, stroke: look.edge, width: 1 }).poly([[cx + 5.6, cy - 4.4], [cx + 4, cy - 7.4], [cx, cy - 8.8], [cx - 4.6, cy - 7.4], [cx - 7.2, cy - 3], [cx - 7, cy + 3.6], [cx - 3.8, cy + 5], [cx - 3, cy - 0.6], [cx - 0.6, cy - 3.6]], { fill: hair, stroke: look.edge, width: 0.8 });
  });
}
/** Where the near hand of a figure is, for giving it something to hold. Same options as person. */
export const handOf = ({ at = [0, 0], h = 100, pose = "stand", face: f = 1, age = 0 } = {}) => { const q = body(pose, age).arms[0][2]; return [at[0] + (q[0] * f * h) / 100, at[1] + (q[1] * h) / 100]; };
/** A brass measuring rod lying along x, its left end at `at`. o: { len, squash, n (marks), high } */
export function ruler(g, look, { at = [0, 0], len = 480, squash = 1, n = 8, high = 15, alpha: a = 1 } = {}) {
  return g.with({ at, scale: [squash, 1], alpha: a }, () => { g.poly([[0, 0], [7, -5], [len + 7, -5], [len, 0]], { fill: shade(look.brass, 0.5), stroke: look.edge, width: 1 }).rect(0, 0, len, high, { fill: g.linear([0, 0], [0, high], [[0, shade(look.brass, 0.16)], [1, shade(look.brass, -0.2)]]), stroke: look.edge, width: 1.1 }).line(range(n * 5 + 1, (i) => [[(i / (n * 5)) * len, 0], [(i / (n * 5)) * len, high * (i % 5 ? 0.34 : 0.66)]]), { stroke: look.edge, width: 1.1, cap: "butt" }); });
}
