// Earth passing Mars, seen by one camera that also shows the stars behind them.
// The stars are so far off that only the way we look moves them. Where we stand moves the planets and nothing else, so the
// sky in the opening and the sky behind the orbits are the same sky, and the line from Earth through Mars ends on Mars's spot in it.
import { TAU, clamp, deg, hash, lerp, mod, rad, range, turn } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { earth, planet, sun } from "./parts.mjs";
import { STOP, earthAt, marsAt, seen } from "./_mars.mjs";

const F = 441, MID = F * Math.tan(rad(3.4)); // page units at 45 degrees (7.7 to a degree), and the middle of Mars's track, which sits at the origin
const minus = (a, b, k = 1) => a.map((v, i) => v - k * b[i]), PAST = -161446; // the pass of 1585, almost the twin of the one in 2027

/** s: over (how high we stand, degrees), back (log of how far off), high and off (more of each on a tall page), aim (how far past the Sun we look), nod (how far we look down), lean (tilt of the head). */
export function camera(s, env) {
  const a = rad(s.nod), D = Math.exp(s.back + (env.tall ? s.off : 0)), up = rad(s.over + (env.tall ? s.high : 0)), C = [0, s.aim - D * Math.cos(up), D * Math.sin(up)], ca = Math.cos(a), sa = Math.sin(a);
  const put = ([x, y, z]) => { const d = y * ca - z * sa; return turn([(F * x) / d, (-F * (y * sa + z * ca)) / d + MID], s.lean); }, depth = (q) => (q[1] - C[1]) * ca - (q[2] - C[2]) * sa;
  return {
    depth, p: (q) => put(minus(q, C)), scale: (q) => F / depth(q),
    /** A direction among the stars: degrees left of straight ahead, degrees up. */
    star: (left, up) => { const l = rad(left), u = rad(up); return put([-Math.sin(l) * Math.cos(u), Math.cos(l) * Math.cos(u), Math.sin(u)]); },
    /** Small spaces for round things, turned the way we really see them from here. */
    ball: (g, q) => { const r = minus(q, C), k = s.nod / 90, flat = Math.hypot(r[0], r[1]); return space(g, { yaw: deg(Math.atan2(r[0], r[1])) * (1 - k), pitch: lerp(deg(Math.atan2(-r[2], flat)), s.nod, k), at: put(r), scale: F / depth(q) }); },
  };
}
/** Mars among the stars on a given day. */
export const spot = (cam, d) => { const q = seen(d); return cam.star(q.left, q.up); };
/** Days that run by while a screen is open. They start over after 780, when Earth has caught Mars again. */
export const passing = (s, t) => { const u = t * (s.spin > s.hold ? 11 : 26), k = Math.max(s.spin, s.hold); return { days: k * mod(u, 780), seen: k > 0.02 ? lerp(1, clamp(mod(u, 780) / 14) * clamp((780 - mod(u, 780)) / 14), clamp(k * 2)) : 1 }; };

/** Runs of points in front of the camera. */
const front = (cam, pts, near = 9) => { const out = []; let run = []; for (const q of pts) { if (cam.depth(q) > near) run.push(q); else { if (run.length > 1) out.push(run); run = []; } } if (run.length > 1) out.push(run); return out; };
/** A flat metal lane along an orbit, with a notch every ten days, and the light trail of whatever runs in it. */
function lane(g, look, cam, at, year, half, color, day, hold, grow) {
  const k = 1 - grow, side = (q, w) => { const r = Math.hypot(q[0], q[1]) || 1; return [q[0] * (1 + w / r), q[1] * (1 + w / r), q[2]]; }, N = 200, all = range(N + 1, (i) => minus(at((i / N) * year), [0, 0, 0]).map((v) => v * k)), strip = (pts, w0, w1 = w0) => [...pts.map((q, i) => cam.p(side(q, lerp(w0, w1, i / (pts.length - 1))))), ...pts.map((q, i) => cam.p(side(q, -lerp(w0, w1, i / (pts.length - 1))))).reverse()];
  const base = mix(look.ground, color, 0.42);
  for (const run of front(cam, all)) {
    g.poly(strip(run, half), { fill: base, alpha: hold });
    const notch = range(Math.floor(year / 10), (i) => at(i * 10).map((v) => v * k)).filter((q) => cam.depth(q) > 9); g.line(notch.map((q) => [cam.p(side(q, half * 0.86)), cam.p(side(q, -half * 0.86))]), { stroke: color, width: 1, alpha: 0.55 * hold, cap: "butt" });
    g.line([run.map((q) => cam.p(side(q, half))), run.map((q) => cam.p(side(q, -half)))], { stroke: look.edge, width: 3, alpha: 0.8 * hold }).line([run.map((q) => cam.p(side(q, half))), run.map((q) => cam.p(side(q, -half)))], { stroke: shade(color, 0.3), width: 1.2, alpha: 0.9 * hold });
  }
  const tail = range(41, (i) => at(day - 1.6 * i).map((v) => v * k)), lit = shade(color, 0.26);
  for (let i = 0; i < 40; i++) { const q = [tail[i], tail[i + 1]]; if (cam.depth(q[0]) > 9 && cam.depth(q[1]) > 9) g.poly(strip(q, half * (1 - i / 40), half * (1 - (i + 1) / 40)), { fill: lit, stroke: lit, width: 0.5, alpha: hold * (1 - i / 40) ** 1.2 }); }
}
/** Sunlight running out across the level of the orbits. */
function rays(g, look, cam, k) {
  if (k <= 0.01) return; const N = 132, col = mix(look.sun, look.light, 0.5);
  for (const [r0, r1, a] of [[17, 60, 0.42], [60, 92, 0.26], [92, 126, 0.14], [126, 168, 0.06]]) { const lines = []; for (let i = 0; i < N; i++) { const f = (i / N) * TAU, end = lerp(74, 168, hash(i, 91) ** 1.6), e = Math.min(r1, end); if (e <= r0) continue; const p = [Math.cos(f) * r0, Math.sin(f) * r0, 0], q = [Math.cos(f) * e, Math.sin(f) * e, 0]; if (cam.depth(p) > 14 && cam.depth(q) > 14) lines.push([cam.p(p), cam.p(q)]); } g.line(lines, { stroke: col, width: 1, alpha: a * k, blend: "screen", cap: "butt" }); }
}
/** Where everything stands on a day. hold 1 keeps Earth still and lets the rest move around it. */
export function places(s, day) {
  const h = s.hold, blend = (f) => (h > 0 ? f(day).map((v, i) => lerp(v, f(day + PAST)[i], h)) : f(day)), E = blend(earthAt), M = blend(marsAt);
  return { E: E.map((v) => v * (1 - h)), M: minus(M, E, h), S: E.map((v) => -h * v) };
}
/** The Sun, both lanes and both planets. */
export function above(g, look, cam, s, env, day, show) {
  const h = s.hold, { E, M, S } = places(s, day), big = env.tall ? 1.35 - 0.35 * s.near : 1, least = (q, r, n) => (env.thumb ? r : Math.max(r, (n * g.px) / cam.scale(q))), blue = look.sea, red = mix(look.rust, look.brass, 0.25), fade = clamp(1 - h * 1.6);
  rays(g, look, cam, clamp(1 - h * 3) * s.rays);
  if (fade > 0) lane(g, look, cam, marsAt, 686.98, 3.2, red, day, fade, 0);
  if (h < 0.97) lane(g, look, cam, earthAt, 365.26, 3.8, blue, day, clamp((0.97 - h) * 4), h);
  if (h > 0) pretzel(g, look, cam, s, env);
  const looking = clamp(1 - h * 6);
  if (s.fan * looking > 0) fan(g, look, cam, s.fan * looking, day);
  if (s.line * looking > 0) sight(g, look, cam, E, day, s.line * looking);
  const things = [
    { q: S, go: (w) => sun(w, look, { r: lerp(21, 25, h) * (env.tall ? 1.1 : 1), shine: 0.75, alpha: (h > 0 ? show : 1) * clamp((cam.depth(S) - 18) / 40) }) },
    { q: M, go: (w) => planet(w, look, { kind: "mars", r: least(M, lerp(7.4, 15, h) * big, 13), sun: minus(S, M), night: 0.72, spin: 40 + env.t * 9, alpha: show }) },
    { q: E, go: (w) => earth(w, look, { r: least(E, lerp(12, 24, h) * big, 28), sun: minus(S, E), night: 0.72, spin: 215 + env.t * 9, lean: 29.6, alpha: h > 0.5 ? 1 : show }) },
  ].map((o) => ({ ...o, d: cam.depth(o.q) })).filter((o) => o.d > 16).sort((a, b) => b.d - a.d);
  for (const o of things) { const w = cam.ball(g, o.q); o.go(w); w.done(); }
}
const back = (d) => d > STOP[0] && d < STOP[1];
/** The line from Earth, through Mars, and on to the stars. */
function sight(g, look, cam, E, day, k) {
  if (cam.depth(E) < 12) return; const a = cam.p(E), b = spot(cam, day);
  g.line([a, b], { stroke: look.light, width: 9, alpha: 0.13 * k, cap: "butt" }).line([a, b], { stroke: look.light, width: 4.5, alpha: 0.2 * k, cap: "butt" }).line([a, b], { stroke: mix(look.light, look.cream, 0.3), width: 2, alpha: k, cap: "butt" });
}
/** Everything the line has swept so far, with the line itself left standing on every tenth day. */
function fan(g, look, cam, k, now) {
  const at = (d) => { const e = earthAt(d); return cam.depth(e) < 12 ? null : [cam.p(e), spot(cam, d)]; };
  for (let d = -100; d < now; d += 3) { const a = at(d), b = at(Math.min(now, d + 3)), r = back(d + 1.5); if (a && b) g.poly([a[0], a[1], b[1], b[0]], { fill: r ? look.rust : look.sea, alpha: (r ? 0.085 : 0.07) * k, blend: "screen", rule: "evenodd" }); }
  for (let d = -100; d < now - 1; d += 10) { const l = at(d), r = back(d); if (l) g.line(l, { stroke: r ? look.rust : mix(look.sea, look.cream, 0.5), width: r ? 1.5 : 1, alpha: (r ? 0.85 : 0.42) * k * clamp((now - d) / 8) }); }
}

// Mars's path from 1580 to 1596, as Johannes Kepler drew it, with some share of Earth's own motion taken away (all of it holds Earth still).
const T0 = -163270, YEARS = 5844, LONG = range(975, (i) => { const d = T0 + i * 6; return { m: marsAt(d), e: earthAt(d), back: seen(d + 1).left < seen(d - 1).left !== Math.abs(seen(d + 1).left - seen(d - 1).left) > 180 }; });
function pretzel(g, look, cam, s, env) {
  const h = s.hold, p = LONG.map((q) => cam.p(minus(q.m, q.e, h))), runs = [], a = clamp(h * 2.2), ring = range(121, (i) => cam.p(earthAt((i / 120) * 365.26).map((v) => -h * v)));
  LONG.forEach((q, i) => { if (!i || q.back !== LONG[i - 1].back) runs.push({ back: q.back, pts: i ? [p[i - 1]] : [] }); runs.at(-1).pts.push(p[i]); });
  g.line(ring, { stroke: look.sun, width: 1.6, dash: [3, 7], alpha: 0.7 * clamp(h * 2 - 1) });
  const wire = (r, w, c, k = 1) => g.line(r.pts, { stroke: c, thick: w, alpha: k * a, cap: r.back ? "round" : "butt" });
  for (const r of runs) if (r.pts.length > 1) { const w = (r.back ? 2.1 : 1.35) * (env.tall ? 1.35 : 1), c = r.back ? look.rust : look.brass; wire(r, w + 1.5, look.ground, 0.85); wire(r, w, shade(c, -0.45)); wire(r, w * 0.72, c); wire(r, w * 0.3, shade(c, 0.45)); }
}
