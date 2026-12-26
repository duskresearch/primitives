// Objects shared by the Perception drawings. The glass eye has radius 60 (R) wherever it is the subject, and everything is sized to it.
// Two things said to match must share one number or one color (look.gray). Never match by eye: these drawings fool you too.
import { P, TAU, add, clamp, dist, hash, lerp, perp, polar, rad, range, smooth, sub, unit } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { add3, space } from "../../engine/solid.mjs";

export const R = 60;

// ---- Which way the eye points. A pose is three directions on the page: x right, y down, z toward the reader.
const turn3 = (v, k, a) => { const c = Math.cos(a), s = Math.sin(a), d = (k[0] * v[0] + k[1] * v[1] + k[2] * v[2]) * (1 - c); return [v[0] * c + (k[1] * v[2] - k[2] * v[1]) * s + k[0] * d, v[1] * c + (k[2] * v[0] - k[0] * v[2]) * s + k[1] * d, v[2] * c + (k[0] * v[1] - k[1] * v[0]) * s + k[2] * d]; };
/** Look at the reader (0, 0), or off to a side: aim(1, 0) looks fully right, aim(0, -0.3) a little up. */
export const aim = (x = 0, y = 0) => { const l = Math.hypot(x, y); return l < 1e-6 ? [[1, 0, 0], [0, 1, 0], [0, 0, 1]] : [[1, 0, 0], [0, 1, 0], [0, 0, 1]].map((v) => turn3(v, [-y / l, x / l, 0], l * TAU / 4)); };
/** Turn a pose by an angle in radians about an axis. [0, 0, 1] spins it on the page like a wheel. */
export const spun = (pose, axis, a) => { const l = Math.hypot(...axis) || 1, k = axis.map((v) => v / l); return pose.map((v) => turn3(v, k, a)); };
/** Roll a pose as the side facing the reader moves along [dx, dy]: a ball rolling toward you down the page is [0, 1]. */
export const rolled = (pose, [dx, dy], a) => spun(pose, [-dy, dx, 0], a);
/** Where a ball rests its gaze between two poses given as aim numbers: lookAt([0,0], [0.4,0.3], 0.5). */
export const lookAt = (a, b, t) => aim(lerp(a[0], b[0], t), lerp(a[1], b[1], t));

const IRIS = rad(35), PANES = [[-41, -33], [-31.5, -22]].flatMap((x) => [[-45, -34.5], [-32.8, -21]].map((y) => [...x, ...y]));
// ---- The glass eye: a cream ball with an amber iris. at is its center.
// o: { pose: aim(..), pupil: 0 (pinpoint) to 1 (wide), alpha, lit: 1 to 0 (sinks into look.night), shadow: 0-1 (contact shadow under it) }
export function eye(g, look, at, r = R, o = {}) {
  const { pose = aim(), pupil = 0.35, lit = 1, shadow = 0, alpha: a = 1 } = o, [e, f, d] = pose, q = r / g.px, I = look.iris, dusk = mix(look.shadow, look.wood, 0.3);
  if (a <= 0.003 || r <= 0) return g;
  if (shadow) g.shadow([at[0] + r * 0.12, at[1] + r * 0.97], r * 1.2, r * 0.2, 0.62 * shadow * a);
  const on = (th, ph) => { const s = Math.sin(th), c = Math.cos(th), u = Math.cos(ph) * s, v = Math.sin(ph) * s; return [e[0] * u + f[0] * v + d[0] * c, e[1] * u + f[1] * v + d[1] * c, e[2] * u + f[2] * v + d[2] * c]; };
  const page = ([x, y, z]) => { if (z >= 0) return [at[0] + x * r, at[1] + y * r]; const l = Math.hypot(x, y) || 1; return [at[0] + (x / l) * r, at[1] + (y / l) * r]; };
  const cap = (th, n = 72) => range(n, (i) => page(on(th, (i / n) * TAU))), faces = Math.acos(clamp(d[2], -1, 1));
  const paint = () => {
    g.circle(at, r, { fill: g.radial(at, r, [[0, shade(look.enamel, 0.6)], [0.36, look.enamel], [0.62, mix(look.enamel, dusk, 0.12)], [0.84, mix(look.enamel, dusk, 0.32)], [0.96, mix(look.enamel, dusk, 0.5)], [1, mix(look.enamel, dusk, 0.46)]], [at[0] - r * 0.36, at[1] - r * 0.42]) });
    if (faces < rad(90) + IRIS) {
      const N = q > 140 ? 240 : q > 50 ? 96 : q > 22 ? 54 : 0, B = lerp(rad(8), rad(19), clamp(pupil)), rust = mix(I, look.edge, 0.66), h = Math.cos(IRIS), S = Math.sin(IRIS), ctx = g.ctx;
      const rim = cap(IRIS), soft = q > 300 ? 16 : q > 40 ? 7 : 3; g.poly(rim, { fill: mix(I, rust, 0.35) });
      for (let k = 0; k < soft; k++) g.poly([cap(IRIS + rad((soft > 3 ? 5 : 3) * (1 - k / soft))), rim], { fill: look.shadow, alpha: 0.38 / soft, rule: "evenodd" });
      g.with({ clip: rim }, () => {
        ctx.save(); ctx.transform(e[0] * S * r, e[1] * S * r, f[0] * S * r, f[1] * S * r, at[0] + d[0] * h * r, at[1] + d[1] * h * r);
        g.rect(-3, -3, 6, 6, { fill: g.radial([0, 0], 1, [[0, shade(I, -0.3)], [0.34, mix(I, look.lamp, 0.25)], [0.6, I], [0.84, shade(I, -0.16)], [0.95, rust], [1, mix(rust, look.edge, 0.5)]]) }); ctx.restore();
        if (N) {
          // light spikes run out from the pupil, dark ones run in from the rim
          const spike = (i, seed, from, to, wide) => { const c = ((i + 0.5 + (hash(i, seed + 7) - 0.5) * 0.6) / N) * TAU, w = (wide * TAU) / N / 2, t = on(to, c); return t[2] < 0 ? null : [page(on(from, c - w)), page(t), page(on(from, c + w))]; };
          const set = (seed, from, to, wide, o) => g.poly(range(N, (i) => spike(i, seed, from, to(hash(i, seed)), wide)).filter(Boolean), o), span = IRIS - B;
          set(1, IRIS, (k) => IRIS - span * (0.12 + 0.5 * k * k), 1.05, { fill: mix(rust, look.edge, 0.1), alpha: 0.75 });
          if (q > 140) set(9, IRIS, (k) => IRIS - span * (0.3 + 0.5 * k), 0.7, { fill: rust, alpha: 0.4 });
          set(2, B, (k) => B + span * (0.3 + 0.52 * k), 0.92, { fill: mix(I, look.lamp, 0.62), alpha: 0.62 });
          if (q > 140) set(12, B, (k) => B + span * (0.5 + 0.45 * k), 0.6, { fill: mix(I, look.lamp, 0.8), alpha: 0.4 });
          set(3, B, (k) => B + span * (0.1 + 0.3 * k), 1.25, { fill: rust, alpha: 0.5 });
          if (q > 60) g.line(range(N, (i) => { const c = ((i + hash(i, 4)) / N) * TAU, u = on(B + span * (0.2 + 0.3 * hash(i, 5)), c), v = on(B + span * (0.62 + 0.36 * hash(i, 6)), c + 0.02 * (hash(i, 8) - 0.5)); return u[2] > 0 && v[2] > 0 ? [page(u), page(v)] : null; }).filter(Boolean), { stroke: mix(I, look.enamel, 0.72), width: clamp(q / 420, 0.5, 1), alpha: q > 140 ? 0.34 : 0.5 });
        }
        // light bends through the glass and lands on the far side of the iris
        const c0 = Math.atan2(f[0] + f[1], e[0] + e[1]), arc = (th, k) => range(25, (i) => page(on(th, c0 + k * lerp(-0.95, 0.95, i / 24))));
        for (let k = 0; k < 6; k++) g.poly([...arc(IRIS * (0.87 - k * 0.018), 1.1 - k * 0.12), ...arc(IRIS * (0.56 + k * 0.055), 0.95 - k * 0.12).reverse()], { fill: look.lamp, alpha: 0.085 });
      });
      if (faces < rad(90) + B) for (let k = 0; k < (q > 60 ? 5 : 1); k++) g.poly(cap(B + rad(q > 60 ? 1.6 - k * 0.32 : 0.9)), { fill: rust, alpha: q > 60 ? 0.22 : 0.6 }); if (faces < rad(90) + B) g.poly(cap(B), { fill: mix(look.jet, look.edge, 0.8) });
      g.poly(rim, { stroke: look.edge, width: clamp(q / 130, 0.6, 1.4), alpha: 0.8 });
    }
    // the ball's own shade falls over the iris too, and the light it came in by stays where it is
    g.circle(at, r, { fill: g.radial(at, r, [[0, alpha(look.shadow, 0)], [0.55, alpha(look.shadow, 0.02)], [0.82, alpha(look.shadow, 0.12)], [1, alpha(look.shadow, 0.26)]], [at[0] - r * 0.36, at[1] - r * 0.42]) });
    if (q > 16) { const c = add(at, [0.66, 0.68], r); g.circle(at, r, { fill: g.radial(c, r * 0.5, [[0, alpha(look.enamel, 0.34)], [0.45, alpha(look.enamel, 0.16)], [1, alpha(look.enamel, 0)]]) }); }
    if (q > 7) { const at3 = (lo, la) => [at[0] + r * 0.98 * Math.sin(rad(lo)) * Math.cos(rad(la)), at[1] + r * 0.98 * Math.sin(rad(la))], k = q > 60 ? 6 : 2; g.poly(PANES.map(([x0, x1, y0, y1]) => [...range(k + 1, (i) => at3(lerp(x0, x1, i / k), y0)), ...range(k + 1, (i) => at3(x1, lerp(y0, y1, i / k))), ...range(k + 1, (i) => at3(lerp(x1, x0, i / k), y1)), ...range(k + 1, (i) => at3(x0, lerp(y1, y0, i / k)))]), { fill: g.linear([at[0] - r * 0.4, at[1] - r * 0.72], [at[0] - r * 0.5, at[1] - r * 0.3], [[0, alpha(shade(look.enamel, 0.95), 0.97)], [1, alpha(shade(look.enamel, 0.95), 0.62)]]) }); }
    g.circle(at, r, { stroke: look.edge, width: clamp(q / 60, 0.7, 1.4) });
    if (lit < 1) g.circle(at, r + g.px, { fill: look.night, alpha: 1 - lit });
  };
  return a < 1 ? g.with({ alpha: a }, paint) : (paint(), g);
}

// ---- A railway running to the horizon, in true perspective from 2 m above the rails. One unit of depth is 2 m.
// o: { at: the vanishing point, near: how far below the horizon it is drawn, alpha, land: 0-1, poles: 0-1 }. A ball standing on the track at page depth y touches it at [at.x, at.y + y].
const C = 1000, onTrack = (at, x, h, z) => [at[0] + (x * C) / z, at[1] + (C * (1 - h)) / z];
/** Half the distance between the rails at a page depth y below the horizon. */
export const railsAt = (y) => 0.36 * y;
export function track(g, look, o = {}) {
  const { at = [0, 0], near = 900, alpha: a = 1, land = a, poles = a } = o, [x0, y0, x1, y1] = g.env.view, q = (x, h, z) => onTrack(at, x, h, z), Z0 = C / Math.min(near, Math.max(20, y1 - at[1] + 90)), Z1 = 260, field = mix(look.ground, look.wood, 0.2);
  if (land > 0) g.rect(x0 - 2, at[1], x1 - x0 + 4, near, { fill: g.linear([0, at[1]], [0, at[1] + 70], [[0, mix(look.ground, look.wood, 0.42)], [1, field]]), alpha: land }).line([[x0 - 2, at[1]], [x1 + 2, at[1]]], { stroke: look.edge, width: 1.1, alpha: land });
  if (a > 0) g.with({ alpha: a }, () => {
    const bed = shade(mix(look.gray, look.ground, 0.5), 0.04), strip = (l, r, hl, hr = hl) => [q(l, hl, Z0), q(r, hr, Z0), q(r, hr, Z1), q(l, hl, Z1)];
    g.poly(strip(-1, 1, 0), { fill: bed });
    const stones = [[], [], []]; for (let i = 0; i < 1100; i++) { const z = 1.1 + (i / 1100) ** 1.6 * 15; if (z < Z0) continue; const k = C / z, s = (0.009 + 0.015 * hash(i, 3)) * k, u = hash(i, 1) * 2 - 1; if (s / g.px < 0.6 || Math.abs(u) < 0.56) continue; const p = q(u, 0, z), m = hash(i, 4) * 3; stones[i % 3].push(range(6, (j) => { const e = m + (j / 6) * TAU, w = s * (0.75 + 0.4 * hash(i * 6 + j, 8)); return [p[0] + w * Math.cos(e), p[1] + w * 0.62 * Math.sin(e)]; })); }
    stones.forEach((v, i) => g.poly(v, { fill: shade(bed, [-0.3, 0.42, -0.14][i]) }));
    const step = 0.3, far = Math.sqrt((C * step) / (1.35 * g.px)), n0 = Math.ceil(Z0 / step), n1 = Math.floor(Math.min(far, 150) / step), W = look.wood;
    g.poly([q(-0.62, 0.02, n1 * step), q(0.62, 0.02, n1 * step), q(0.62, 0.02, Z1), q(-0.62, 0.02, Z1)], { fill: g.linear(q(0, 0, Z1), q(0, 0, Math.max(1, n1 * step)), [[0, mix(field, W, 0.45)], [1, shade(W, -0.24)]]) });
    for (let i = n1; i >= n0 - 1; i--) { const z = i * step, big = (C * step) / z / z / g.px, c = shade(W, (hash(i, 5) - 0.5) * 0.22), t = big > 9 ? { stroke: look.edge, width: clamp(big / 26, 0.5, 1) } : {};
      if (z < 0.5) continue;
      g.poly([q(-0.62, 0, z), q(0.62, 0, z), q(0.62, 0.05, z), q(-0.62, 0.05, z)], { fill: shade(c, -0.42), ...t }).poly([q(-0.62, 0.05, z), q(0.62, 0.05, z), q(0.62, 0.05, z + 0.13), q(-0.62, 0.05, z + 0.13)], { fill: c, ...t });
      if (big > 22) g.line(range(5, (k) => { const v = z + 0.02 + 0.022 * k, l = -0.6 + 0.5 * hash(i * 5 + k, 6); return [q(l, 0.05, v), q(l + 0.3 + 0.4 * hash(i * 5 + k, 7), 0.05, v)]; }), { stroke: shade(c, -0.4), width: 0.8, alpha: 0.7 }); }
    for (const s of [-1, 1]) { const i = s * 0.342, k = s * 0.378, b = s * 0.42; g.poly([q(s * 0.3, 0.05, Z0), q(b, 0.05, Z0), q(b, 0.05, Z1), q(s * 0.3, 0.05, Z1)], { fill: shade(look.steel, -0.45) }).poly([q(i, 0.06, Z0), q(i, 0.14, Z0), q(i, 0.14, Z1), q(i, 0.06, Z1)], { fill: shade(look.steel, -0.3), stroke: look.edge, width: 0.8 }).poly(strip(i, k, 0.14), { fill: shade(look.steel, 0.5), stroke: look.edge, width: 0.9 }); }
  });
  if (poles > 0) g.with({ alpha: poles }, () => {
    const X = 2.3, H = 3.2, Z = range(13, (i) => 4 + 8.5 * i), arm = [-0.42, 0.42];
    for (const x of arm) g.line(Z.slice(1).map((z, i) => range(15, (k) => { const t = k / 14; return q(X + x, H - 0.3 - 0.34 * 4 * t * (1 - t), lerp(Z[i], z, t)); })), { stroke: look.edge, width: 0.8, alpha: 0.75 });
    for (const z of [...Z].reverse()) { const k = C / z, o = { stroke: look.edge, width: clamp(k / 90, 0.4, 1) }; g.poly([q(X - 0.075, 0, z), q(X + 0.075, 0, z), q(X + 0.055, H, z), q(X - 0.055, H, z)], { fill: g.linear(q(X - 0.075, 0, z), q(X + 0.075, 0, z), [[0, shade(look.wood, 0.1)], [1, shade(look.wood, -0.45)]]), ...o }).poly([q(X - 0.55, H - 0.42, z), q(X + 0.55, H - 0.42, z), q(X + 0.55, H - 0.3, z), q(X - 0.55, H - 0.3, z)], { fill: look.wood, ...o }); for (const x of arm) g.poly([q(X + x - 0.04, H - 0.3, z), q(X + x + 0.04, H - 0.3, z), q(X + x + 0.03, H - 0.16, z), q(X + x - 0.03, H - 0.16, z)], { fill: look.enamel, ...o }); }
  });
  return g;
}

// ---- Tools that settle it. Use one on every page where two things are said to match.
// A turned brass shape seen from the side: profile is [[half width, y], ...] from top to bottom.
export function turned(g, look, at, profile, color = look.brass) {
  const w = Math.max(...profile.map((p) => p[0])), shape = [...profile.map(([x, y]) => [at[0] - x, at[1] + y]), ...[...profile].reverse().map(([x, y]) => [at[0] + x, at[1] + y])];
  return g.poly(shape, { fill: g.linear([at[0] - w, 0], [at[0] + w, 0], [[0, shade(color, -0.25)], [0.16, shade(color, 0.1)], [0.3, shade(color, 0.7)], [0.44, shade(color, 0.08)], [0.75, shade(color, -0.3)], [1, shade(color, -0.45)]]), stroke: look.edge, width: 1.1 });
}
/** A plumb line: a string pulled dead straight by a brass weight. top is where it hangs from, long the length to the tip of the weight, swing in degrees. */
export function plumb(g, look, top, long, o = {}) {
  const { swing = 0, size = 1, alpha: a = 1, color = look.iris } = o;
  return g.with({ at: top, rot: rad(swing), alpha: a }, () => { const k = size, y = long - 62 * k; g.line([[0, 0], [0, y + 4]], { stroke: look.edge, thick: 1.7 + 1.6 * g.px, cap: "butt" }).line([[0, 0], [0, y + 4]], { stroke: color, thick: 1.7, cap: "butt" }); turned(g, look, [0, y], [[2.4, 0], [3.4, 2], [3.4, 6], [2.4, 8], [6, 10], [9.5, 15], [10.4, 22], [9.6, 31], [7, 43], [3.2, 55], [0.4, 62]].map(([x, v]) => [x * k, v * k])); g.line([[-9.4 * k, y + 15 * k], [9.4 * k, y + 15 * k]], { stroke: shade(look.brass, -0.5), width: 0.9 }); });
}
/** Brass calipers whose tips touch a and b. side: 1 puts the hinge above a level pair (left of a to b), -1 below. reach is the height of the hinge. */
export function calipers(g, look, a, b, o = {}) {
  const { side = 1, alpha: al = 1 } = o, L = dist(a, b), u = unit(sub(b, a)), n = [u[1] * side, -u[0] * side], m = P(a, b, 0.5), reach = o.reach ?? 118 + L * 0.35, top = add(m, n, reach), w = o.wide ?? 14;
  return g.with({ alpha: al }, () => {
    for (const s of [-1, 1]) {
      const tip = s < 0 ? a : b, bow = (t, k) => { const x = Math.sin(Math.PI * t) ** 0.8 * (22 + L * 0.1), p = P(top, tip, t); return add(add(p, u, s * (x + k * lerp(w, 1.2, t ** 1.6))), n, 0); };
      const out = range(25, (i) => bow(i / 24, 0.5)), inn = range(25, (i) => bow(i / 24, -0.5));
      g.poly([...out, ...inn.reverse()], { fill: g.linear(top, tip, [[0, shade(look.brass, 0.1)], [0.4, shade(look.brass, s < 0 ? 0.4 : -0.1)], [1, shade(look.brass, -0.2)]]), stroke: look.edge, width: 1.1 }).line(range(20, (i) => bow((i + 2) / 24, s * -0.2)), { stroke: shade(look.brass, 0.7), width: 1.2, alpha: 0.7 });
    }
    g.circle(top, w * 1.25, { fill: shade(look.brass, 0.15), stroke: look.edge, width: 1.1 }).circle(top, w * 0.6, { fill: shade(look.brass, -0.3), stroke: look.edge, width: 0.8 }).line([add(top, u, -w * 0.42), add(top, u, w * 0.42)], { stroke: look.edge, width: 1.4 });
  });
}
/** A steel straightedge lying from a to b (its marked edge runs along a to b). o: { wide, step: distance between marks, shadow } */
export function rule(g, look, a, b, o = {}) {
  const { wide = 26, step = 10, alpha: al = 1, shadow = 1 } = o, u = unit(sub(b, a)), n = perp(u), L = dist(a, b), e = 8, q = (x, y) => add(add(a, u, x), n, y), body = [q(-e, 0), q(L + e, 0), q(L + e, wide), q(-e, wide)];
  return g.with({ alpha: al }, () => { if (shadow) g.poly(body.map((p) => add(p, [3, 5])), { fill: look.shadow, alpha: 0.22 }); g.poly(body, { fill: g.linear(a, add(a, n, wide), [[0, shade(look.steel, 0.55)], [0.16, shade(look.steel, 0.3)], [0.6, shade(look.steel, 0.12)], [1, shade(look.steel, -0.12)]]), stroke: look.edge, width: 1.1 }).line(range(Math.floor(L / step) + 1, (i) => [q(i * step, 0), q(i * step, wide * (i % 5 ? 0.24 : 0.42))]), { stroke: look.edge, width: 0.9, cap: "butt" }); });
}
/** A card with openings cut in it, to hide everything but the things being compared. box: [x, y, w, h]. holes: [x, y, w, h] or [x, y, r]. */
export function card(g, look, box, holes = [], o = {}) {
  const { color = look.enamel, lift = 7, alpha: a = 1 } = o, [x, y, w, h] = box, sq = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], cut = holes.map((c) => (c.length === 3 ? range(48, (i) => polar(c[2], (i / 48) * TAU, c)) : sq(...c))), all = [sq(x, y, w, h), ...cut], by = (k) => all.map((r) => r.map((p) => add(p, [k * 0.7, k])));
  return g.with({ alpha: a }, () => { g.poly(by(lift), { fill: look.shadow, alpha: 0.2, rule: "evenodd" }).poly(by(2.4), { fill: shade(color, -0.4), rule: "evenodd" }).poly(all, { fill: color, stroke: look.edge, width: 1.1, rule: "evenodd" }); });
}

// ---- Painted things to compare. Faces are one flat color, so nothing but the setting can change how they look.
/** A flat painted disc. o: { color, bite: [from, to] (a slice cut out, radians, clockwise from the right), lift: height above the page, alpha } */
export function disc(g, look, at, r, o = {}) {
  const { color = look.iris, bite, lift = 3, alpha: a = 1 } = o, shape = bite ? [at, ...range(61, (i) => polar(r, lerp(bite[1], bite[0] + TAU, i / 60), at))] : range(84, (i) => polar(r, (i / 84) * TAU, at)), by = (k) => shape.map((p) => add(p, [k * 0.7, k]));
  return g.with({ alpha: a }, () => { if (lift) { for (const k of [2.6, 1.8]) g.poly(by(lift * k), { fill: look.shadow, alpha: 0.1 }); for (const k of [1, 0.75, 0.5, 0.25]) g.poly(by(lift * k), { fill: shade(color, -0.42), stroke: k === 1 ? look.edge : undefined, width: 1 }); } g.poly(shape, { fill: color, stroke: look.edge, width: 1.1 }); });
}
/** A painted rod from a to b, and fins at both ends. fin: degrees from the rod, 40 makes arrowheads (>), 140 makes tails (<). Leave it out for a bare rod. */
export function bar(g, look, a, b, o = {}) {
  const { color = look.jet, thick = 9, fin, size = 46, finColor = color, alpha: al = 1 } = o, u = unit(sub(b, a)), rod = (p, q, c, t) => { g.line([add(p, [2, 4]), add(q, [2, 4])], { stroke: look.shadow, thick: t, alpha: 0.2 }); g.cord([p, q], t, c, { cap: "round", light: 0.42 }); };
  return g.with({ alpha: al }, () => { if (fin != null) for (const [p, d] of [[a, u], [b, [-u[0], -u[1]]]]) for (const s of [-1, 1]) { const c = Math.cos(rad(fin)), v = Math.sin(rad(fin)) * s; rod(p, add(p, [d[0] * c - d[1] * v, d[0] * v + d[1] * c], size), finColor, thick * 0.8); } rod(a, b, color, thick); });
}
/** A wall of flat tiles with mortar between. o: { at: top left, cols, rows, size, gap, color(i, j), mortar, slide(j): sideways shift of a row }. Returns the page box of tile i, j. */
export function tiles(g, look, o) {
  const { at = [0, 0], cols, rows, size, gap = 4, color = () => look.jet, mortar = look.enamel, slide = () => 0, frame = 0 } = o, step = size + gap, [x0, y0, x1, y1] = g.env.view, W = cols * step + gap, H = rows * step + gap, box = (i, j) => [at[0] + gap + i * step + slide(j), at[1] + gap + j * step, size, size];
  if (frame) g.rect(at[0] - frame + 5, at[1] - frame + 9, W + 2 * frame, H + 2 * frame, { fill: look.shadow, alpha: 0.24 }).rect(at[0] - frame, at[1] - frame, W + 2 * frame, H + 2 * frame, { fill: look.wood, stroke: look.edge, width: 1.1 });
  g.rect(...at, W, H, { fill: mortar });
  g.with({ clip: [[at[0], at[1]], [at[0] + W, at[1]], [at[0] + W, at[1] + H], [at[0], at[1] + H]] }, () => { for (let j = 0; j < rows; j++) { const y = at[1] + gap + j * step; if (y > y1 || y + size < y0) continue; for (let i = -1; i <= cols; i++) { const b = box(i, j), c = color(i, j); if (!c || b[0] > x1 || b[0] + size < x0) continue; g.rect(...b, { fill: c }); } } });
  g.rect(...at, W, H, { stroke: look.edge, width: 1.1 });
  return box;
}

// ---- The checkerboard with a ball's shadow on it. Lit dark squares and shaded light squares come out as exactly look.gray.
// o: { at: page point of the board's middle, yaw, pitch, n: squares a side, cell, ball: { at: [x, y] on the board, r, lift }, sun: { from: degrees on the page the light travels toward, high: degrees up }, dark: 0-1 (how strong the shadow is) }
// Returns { p, w, foot (page point under the ball), ball (page center of the ball), square(i, j): its four page corners, tone(i, j): its color in full light, shaded(i, j) }. Draw the ball yourself afterwards.
const channels = (c) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)), veil = (from, to, k) => "#" + channels(from).map((v, i) => Math.round(lerp(255, (channels(to)[i] / v) * 255, k)).toString(16).padStart(2, "0")).join("");
export function checker(g, look, o = {}) {
  const { at = [0, 0], yaw = 32, pitch = 40, n = 8, cell = 50, ball, sun = {}, dark = 1, edge = 16 } = o, w = space(g, { yaw, pitch, at }), H = (n * cell) / 2, { from = 20, high = 33 } = sun;
  const tone = (i, j) => ((i + j) % 2 ? look.gray : look.bone), square = (i, j) => [[0, 0], [1, 0], [1, 1], [0, 1]].map(([a, b]) => w.p([(i + a) * cell - H, (j + b) * cell - H, 0]));
  // the sun's direction along the board, found from its direction on the page
  const pr = Math.sin(rad(pitch)), v = unit([Math.cos(rad(from)), -Math.sin(rad(from)) / pr]), ca = Math.cos(rad(yaw)), sa = Math.sin(rad(yaw)), dir = [v[0] * ca + v[1] * sa, -v[0] * sa + v[1] * ca], side = [-dir[1], dir[0]];
  const b = ball && { r: R, lift: 0, ...ball }, along = b && b.r / Math.sin(rad(high)), mid = b && add(b.at, dir, (b.r + b.lift) / Math.tan(rad(high))), local = (q) => { const m = sub(q, mid); return Math.hypot((m[0] * dir[0] + m[1] * dir[1]) / along, (m[0] * side[0] + m[1] * side[1]) / b.r); }, core = b ? lerp(0.8, 0.45, clamp(b.lift / 300)) : 0;
  const shaded = (i, j) => !!b && [[0, 0], [1, 0], [1, 1], [0, 1]].every(([p, q]) => local([(i + p) * cell - H, (j + q) * cell - H]) < core);
  if (o.draw !== false) {
    const under = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map((c) => w.p([c[0] * (H + edge - 3), c[1] * (H + edge - 3), -30]));
    for (let k = 0; k < 20; k++) { const m = H + edge - 24, d = 2 + k * 3, o = add([0, 0], dir, 20 + k * 1.4); g.poly([range(28, (i) => { const a = (i / 28) * TAU + 0.0001, c = [Math.sign(Math.cos(a)) * m, Math.sign(Math.sin(a)) * m]; return w.p([...add(o, polar(d, a, c)), -31]); }), under], { fill: look.shadow, alpha: 0.025, rule: "evenodd" }); }
    w.box({ at: [0, 0, -30], size: [n * cell + 2 * edge, n * cell + 2 * edge, 28], color: look.wood }).done();
    for (let j = n - 1; j >= 0; j--) for (let i = 0; i < n; i++) g.poly(square(i, j), { fill: tone(i, j), stroke: tone(i, j), width: 0.5 });
    if (b && dark > 0) { const M = veil(look.bone, look.gray, dark), top = [[-H, -H], [H, -H], [H, H], [-H, H]].map((q) => w.p([...q, 0])), c = w.p([...mid, 0]), A = sub(w.p([...add(mid, dir, along), 0]), c), B = sub(w.p([...add(mid, side, b.r), 0]), c), rim = 2 - core;
      g.with({ clip: top, blend: "multiply" }, () => { g.ctx.save(); g.ctx.transform(A[0], A[1], B[0], B[1], c[0], c[1]); g.circle([0, 0], rim, { fill: g.radial([0, 0], rim, [[0, M], [core / rim, M], ...range(9, (k) => [lerp(core, rim, (k + 1) / 9) / rim, mix(M, "#ffffff", smooth((k + 1) / 9))])]) }); g.ctx.restore(); }); }
    // browsers speckle a gradient by one step of gray, so light squares wholly in shade are painted flat: the match is exact
    if (dark >= 1) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) if (tone(i, j) === look.bone && shaded(i, j)) g.poly(square(i, j), { fill: look.gray });
    const q = [[-H, -H], [H, -H], [H, H], [-H, H]].map((c) => w.p([...c, 0])); g.poly(q, { stroke: look.edge, width: 1.1 });
  }
  return { p: w.p, w, tone, square, shaded, dir, foot: b && w.p([...b.at, 0]), ball: b && w.p([...b.at, b.r + b.lift]) };
}

// ---- A nerve cell in the eye. It adds up the light in the middle of its patch and takes away the light around it.
/** How strongly it answers, -1 to 1: f(x, y) is the brightness (0 to 1) at a page point. Computed over the whole patch. */
export function answer(f, at, r) { let c = 0, s = 0; for (let i = 0; i < 24; i++) { const a = i * 2.39996; c += f(at[0] + r * 0.45 * Math.sqrt((i + 0.5) / 24) * Math.cos(a), at[1] + r * 0.45 * Math.sqrt((i + 0.5) / 24) * Math.sin(a)); } for (let i = 0; i < 60; i++) { const a = i * 2.39996, q = r * Math.sqrt(lerp(0.2025, 1, (i + 0.5) / 60)); s += f(at[0] + q * Math.cos(a), at[1] + q * Math.sin(a)); } return c / 24 - s / 60; }
/** Draw its patch as tinted glass: amber adds, petrol takes away. fires: 0 to 1, how fast it answers, shown as rays around it. */
export function cell(g, look, at, r, o = {}) {
  const { fires = 0, alpha: a = 1 } = o, n = 28; if (a <= 0) return g;
  return g.with({ alpha: a }, () => { g.circle(at, r, { fill: look.petrol, alpha: 0.34 }).circle(at, r * 0.45, { fill: look.iris, alpha: 0.72 }).circle(at, r, { stroke: look.edge, thick: r * 0.09 }).circle(at, r, { stroke: look.brass, thick: r * 0.06 }).circle(at, r * 0.45, { stroke: look.edge, width: 1.1 }); if (fires > 0.01) g.line(range(n, (i) => [polar(r * 1.14, (i / n) * TAU, at), polar(r * (1.14 + 0.42 * clamp(fires)), (i / n) * TAU, at)]), { stroke: look.iris, thick: r * 0.055 }); });
}

// ---- The triangle that can't be built, built. Three square beams that meet at two corners and only line up at the third.
// o: { at: page point of the far corner, unit: beam width, n: length of a side in beams, turn: degrees away from the one spot where it lines up, tilt, color, ride: { s, draw(center on the page) } }
// The post's top is notched so the far beam can show past it. Turned to the left (-15 to -80) the notch is hidden; from the right it shows.
// Places along it: 0 the loose far end, 1 the left corner, 2 the bottom corner, 3 the top of the post (loose end near you). on(s, up) gives the page point `up` units above the beam's middle line.
const ORDERS = [[0, 1, 2], [0, 2, 1], [1, 0, 2], [1, 2, 0], [2, 0, 1], [2, 1, 0]], shells = new Map();
function shell(n) { // cubes cut in six along the line of sight, so the post's top can be notched exactly where the far beam shows past it
  if (shells.has(n)) return shells.get(n);
  const cubes = [...range(n + 1, (i) => [[-i, 0, 0]]), ...range(n, (i) => [[-n, -1 - i, 0]]), ...range(n, (i) => [[-n, -n, i + 1], i === n - 1 ? (o) => o[0] !== 0 : i === n - 2 ? (o) => o[2] !== 1 : null])], tris = new Map(), key = (p) => p.join(",");
  for (const [c, keep] of cubes) for (const ord of ORDERS) {
    if (keep && !keep(ord)) continue; // ord: which of x, y, z is smallest, middle, largest
    const u = [0, 0, 0], pts = [[...u]]; for (const k of [ord[2], ord[1], ord[0]]) { u[k] = 1; pts.push([...u]); }
    const q = pts.map(([a, b, d]) => [c[0] - 0.5 + a, c[1] - 0.5 + b, c[2] + 0.5 - d]);
    for (let i = 0; i < 4; i++) { const t = q.filter((_, k) => k !== i), id = t.map(key).sort().join("|"); if (tris.has(id)) tris.delete(id); else { const [A, B, D] = t, e = B.map((v, k) => v - A[k]), f = D.map((v, k) => v - A[k]); let m = [e[1] * f[2] - e[2] * f[1], e[2] * f[0] - e[0] * f[2], e[0] * f[1] - e[1] * f[0]]; const l = Math.hypot(...m), o = q[i].map((v, k) => A[k] - v); m = m.map((v) => (v / l) * (m[0] * o[0] + m[1] * o[1] + m[2] * o[2] > 0 ? 1 : -1)); tris.set(id, { t, m, cut: Math.abs(m[0] * m[1]) + Math.abs(m[0] * m[2]) + Math.abs(m[1] * m[2]) > 0.1 }); } }
  }
  const list = [...tris.values()], edges = new Map(); list.forEach((T, i) => [[0, 1], [1, 2], [2, 0]].forEach(([a, b]) => { const id = [key(T.t[a]), key(T.t[b])].sort().join("|"); edges.has(id) ? edges.get(id).push(i) : edges.set(id, [i]); }));
  list.forEach((T, i) => { T.edges = [[0, 1], [1, 2], [2, 0]].map(([a, b]) => ({ a, b, by: edges.get([key(T.t[a]), key(T.t[b])].sort().join("|")).filter((k) => k !== i) })).filter((e) => !e.by.some((k) => list[k].m.every((v, j) => Math.abs(v - T.m[j]) < 1e-6))).map((e) => ({ ...e, cut: T.cut || e.by.some((k) => list[k].cut) })); });
  shells.set(n, list); return list;
}
export const LINED_UP = [45, (Math.asin(1 / Math.sqrt(3)) * 360) / TAU]; // the yaw and pitch from which it looks whole
// alpha fades the beams into the page color (daylight pages only) and leaves whatever rides on them alone.
export function penrose(g, look, o = {}) {
  const { at = [0, 0], unit: U = 70, n = 5, turn = 0, tilt = 0, color = look.petrol, ride, alpha: a = 1 } = o, w = space(g, { yaw: LINED_UP[0] + turn, pitch: LINED_UP[1] + tilt, at }), seam = clamp((Math.abs(turn) + Math.abs(tilt)) / 7), items = [];
  const place = (s, up = 0) => { const L = n * U, k = clamp(s, 0, 3); return k <= 1 ? [-L * k + (s < 0 ? -s * L : 0), 0, up] : k <= 2 ? [-L, -L * (k - 1), up] : [-L, -L, L * (k - 2) + up]; };
  if (o.draw !== false) {
    const pale = (c) => (a < 1 ? mix(look.ground, c, a) : c); // it fades by color, so the faces hidden behind never show through
    for (const T of shell(n)) { const f = T.m[0] * w.eye[0] + T.m[1] * w.eye[1] + T.m[2] * w.eye[2]; if (f < 1e-4) continue; const v = T.t.map((p) => p.map((c) => c * U)), m = [0, 1, 2].map((k) => (v[0][k] + v[1][k] + v[2][k]) / 3), q = v.map(w.p), k = T.m[0] * w.light[0] + T.m[1] * w.light[1] + T.m[2] * w.light[2], c = shade(color, lerp(-0.5, 0.42, clamp((k + 0.3) / 1.28)));
      items.push({ d: w.depth(m), draw: () => { const f = pale(c); g.poly(q, { fill: f, stroke: f, width: 1.3 }); for (const e of T.edges) g.line([q[e.a], q[e.b]], { stroke: pale(look.edge), width: 1.2, cap: "round", alpha: e.cut ? seam : 1 }); } }); }
    if (ride) { const c = place(ride.s, U / 2 + (ride.r ?? R)), foot = place(ride.s, U / 2); items.push({ d: w.depth(foot) - U * 0.9, draw: () => { const O = w.p(foot), X = sub(w.p(add3(foot, [1, 0, 0])), O), Y = sub(w.p(add3(foot, [0, 1, 0])), O); if (ride.s >= -0.02) g.with({ clip: (ride.s <= 1 ? [[-n * U - U / 2, -U / 2], [U / 2, -U / 2], [U / 2, U / 2], [-n * U - U / 2, U / 2]] : [[-n * U - U / 2, -n * U - U / 2], [-n * U + U / 2, -n * U - U / 2], [-n * U + U / 2, U / 2], [-n * U - U / 2, U / 2]]).map((p) => w.p([...p, U / 2])) }, () => { g.ctx.save(); g.ctx.transform(X[0], X[1], Y[0], Y[1], O[0], O[1]); g.circle([10, -4], 62, { fill: g.radial([10, -4], 62, [[0, alpha(look.shadow, 0.7)], [0.4, alpha(look.shadow, 0.42)], [1, alpha(look.shadow, 0)]]) }); g.ctx.restore(); }); ride.draw(w.p(c)); } }); }
    items.sort((p, q) => q.d - p.d); if (a > 0.003) for (const i of items) i.draw();
  }
  return { p: w.p, w, place, on: (s, up = 0) => w.p(place(s, up)) };
}

// ---- Light that comes and goes
/** A glass bulb in a brass socket, standing on at (the middle of its base). r is the radius of the glass, on is 0 to 1. */
export function lamp(g, look, at, r = 34, o = {}) {
  const { on = 0, alpha: a = 1 } = o, k = r / 34, c = [at[0], at[1] - 74 * k], glass = [...range(41, (i) => polar(r, rad(130 + (i / 40) * 280), c)), [at[0] + 13 * k, at[1] - 30 * k], [at[0] - 13 * k, at[1] - 30 * k]];
  return g.with({ alpha: a }, () => { if (on > 0) g.glow(c, r * 3.4, look.lamp, 0.85 * on); g.shadow([at[0], at[1]], 32 * k, 8 * k, 0.4); turned(g, look, at, [[24, -7], [26, -5], [26, 0]].map((p) => p.map((v) => v * k)), look.wood); g.poly(glass, { fill: g.radial(c, r, [[0, mix(look.steel, look.lamp, on)], [0.7, mix(shade(look.steel, 0.35), mix(look.lamp, look.enamel, 0.5), on)], [1, mix(shade(look.steel, 0.1), look.lamp, on)]]), stroke: look.edge, width: 1.1 }); g.line([[-7, 40], [-7, 4], [-10, -4], [-5, 2], [0, -6], [5, 2], [10, -4], [7, 4], [7, 40]].map(([x, y]) => [c[0] + x * k, c[1] + y * k]), { stroke: mix(look.edge, look.enamel, on), thick: 1.6 * k }); g.arc(c, r * 0.78, rad(195), rad(250), { stroke: shade(look.enamel, 0.8), thick: r * 0.09, alpha: 0.8 }); turned(g, look, at, [[14, -32], [15, -30], [13.4, -27], [15, -24], [13.4, -21], [15, -18], [13.4, -15], [15, -12], [15, -7]].map((p) => p.map((v) => v * k))); });
}
/** A row of still pictures. o: { at: top left, w, h, n, gap, film: true for sprocket holes, color }. draw(i) paints picture i with [0, 0] at its middle. Returns the page middle of each. */
export function glimpses(g, look, o, draw) {
  const { at = [0, 0], w, h, n, gap = 10, film = false, color = look.enamel, down = false } = o, step = (down ? h : w) + gap, m = range(n, (i) => (down ? [at[0] + w / 2, at[1] + i * step + h / 2] : [at[0] + i * step + w / 2, at[1] + h / 2])), pad = film ? 22 : 0, W = down ? w : n * step - gap, H = down ? n * step - gap : h;
  if (film) { const [px, py] = down ? [pad, gap] : [gap, pad]; g.rect(at[0] - px + 4, at[1] - py + 7, W + 2 * px, H + 2 * py, { fill: look.shadow, alpha: 0.22 }).rect(at[0] - px, at[1] - py, W + 2 * px, H + 2 * py, { fill: look.jet, stroke: look.edge, width: 1.1 }); const L = (down ? H : W) + 2 * gap, c = Math.floor(L / 18); for (let i = 0; i < c; i++) for (const s of [0, 1]) { const u = -gap + (i + 0.5) * (L / c), v = s ? (down ? W : H) + pad / 2 : -pad / 2; g.rect(at[0] + (down ? v : u) - 4.5, at[1] + (down ? u : v) - 4.5, 9, 9, { r: 2, fill: look.ground }); } }
  m.forEach((c, i) => { const b = [[c[0] - w / 2, c[1] - h / 2], [c[0] + w / 2, c[1] - h / 2], [c[0] + w / 2, c[1] + h / 2], [c[0] - w / 2, c[1] + h / 2]]; if (!film) g.poly(b.map((p) => add(p, [3, 5])), { fill: look.shadow, alpha: 0.2 }); g.poly(b, { fill: color, stroke: look.edge, width: 1.1 }); g.with({ clip: b }, () => g.with({ at: c }, () => draw?.(i))); });
  return m;
}
