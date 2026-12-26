// Objects shared by the Economics drawings: coins, paper, people, goods, sheep and two buildings, all toys on one green cloth.
// Every solid takes a space first: const w = space(g, { yaw, pitch }); person(w, look, {...}); w.done(). z is up, the cloth is z = 0.
// Scale: a coin has radius 20 (R) and is 5 thick (H), so ten coins stand 50 high. A person is 84 tall, a loaf 34 wide, a stall 120.
// Layers: -3 things woven into or lying on the cloth, -1 the shadows (cast adds them, they never pile up), 0 everything that stands.
import { P, TAU, add, along, clamp, deg, hash, lerp, length, perp, polar, rad, range, smooth, sub, through, unit, wobble } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { add3, space, unit3 } from "../../engine/solid.mjs";

export const R = 20, H = 5;
const Z = [0, 0, 1], dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], mul = (a, k) => a.map((v) => v * k), P3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));

// ---- How the space is being looked at (worked out once per space)
export const cam = (w) => (w.cam ??= (() => { const o = w.p([0, 0, 0]), a = w.p([1, 0, 0])[0] - o[0], b = w.p([0, 1, 0])[0] - o[0], k = Math.hypot(a, b), ca = a / k, sa = -b / k; return { o, k, se: w.eye[2], right: [ca, -sa, 0], away: [sa, ca, 0], yaw: deg(Math.atan2(sa, ca)), pitch: deg(Math.asin(clamp(w.eye[2], -1, 1))) }; })());
/** Several solids that must be painted as one object, in their own order. draw(q) gets a space that looks the same way; use layer inside it. */
export const group = (w, at, draw, o = {}) => w.paint(at, () => { const c = cam(w), q = space(w.g, { yaw: c.yaw, pitch: c.pitch, at: c.o, scale: c.k }); q.ground = o.ground ?? w.ground; draw(q); q.done(); }, o);

// ---- Shadows. cast(w, points) drops the shadow of a solid with these outer points on the cloth. All parts call it for themselves.
// If things stand on a table, set w.ground to its height first (group takes ground: 32) and the shadows land there.
const hull = (pts) => { const s = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (l) => { const o = []; for (const p of l) { while (o.length > 1 && (o.at(-1)[0] - o.at(-2)[0]) * (p[1] - o.at(-2)[1]) - (o.at(-1)[1] - o.at(-2)[1]) * (p[0] - o.at(-2)[0]) <= 0) o.pop(); o.push(p); } o.pop(); return o; }; return [...half(s), ...half(s.reverse())]; };
export function cast(w, pts, { on = w.ground ?? 0 } = {}) {
  const L = w.light, k = 0.62 / L[2], q = hull(pts.map(([x, y, z]) => { const h = Math.max(0, z - on) * k; return w.p([x - L[0] * h, y - L[1] * h, on]); }));
  if (!w.casts?.length) { w.casts = []; w.paint([0, 0, 0], () => { w.g.poly(w.casts, { fill: w.g.look.shadow, alpha: 0.46 }); w.casts = []; }, { layer: -1 }); }
  w.casts.push(q); return w;
}
export const hoop = ([x, y, z = 0], r, n = 28) => range(n, (i) => [x + r * Math.cos((i / n) * TAU), y + r * Math.sin((i / n) * TAU), z]);

// ---- Turned wood. at: middle of the base. layers: [[color, [[radius, z], ...]], ...] from the bottom up. after(q) paints on top of it.
export const curve = (pts, n = 5) => through(pts, n);
export function spindle(w, o) {
  const { at, layers, shadow = true } = o, z0 = at[2] ?? 0, top = layers.at(-1)[1].at(-1)[1];
  if (shadow) cast(w, layers.flatMap(([, pts]) => pts.filter((_, i) => i % 4 === 0 || i === pts.length - 1).flatMap(([r, z]) => hoop([at[0], at[1], z0 + z], r, 22))));
  return w.paint([at[0], at[1], z0 + top * 0.4], () => { turnedShape(w, o); o.after?.(w); }, { layer: o.layer, nudge: o.nudge });
}
function turnedShape(w, { at, layers, width = 1.1, gloss = 0.22 }) {
  const g = w.g, c = cam(w), x = g.ctx, se = Math.max(c.se, 0.03), y = (z) => w.p([at[0], at[1], (at[2] ?? 0) + z])[1], cx = w.p([at[0], at[1], 0])[0], e = width * g.px;
  const band = ([r0, z0], [r1, z1], e) => {
    r0 *= c.k; r1 *= c.k; const a = y(z0), b = y(z1), D = (a - b) / se; x.beginPath(); x.ellipse(cx, a, r0 + e, r0 * se + e, 0, 0, TAU); x.moveTo(cx + r1 + e, b); x.ellipse(cx, b, r1 + e, r1 * se + e, 0, 0, TAU);
    if (D > Math.abs(r0 - r1)) { const s = (r0 - r1) / D, k = Math.sqrt(1 - s * s); x.moveTo(cx - r0 * k - e, a - r0 * se * s); x.lineTo(cx - r1 * k - e, b - r1 * se * s); x.lineTo(cx + r1 * k + e, b - r1 * se * s); x.lineTo(cx + r0 * k + e, a - r0 * se * s); x.closePath(); }
  };
  x.fillStyle = g.look.edge; for (const [, p] of layers) for (let i = 1; i < p.length; i++) { band(p[i - 1], p[i], e); x.fill(); }
  layers.forEach(([color, p], j) => {
    for (let i = 1; i < p.length; i++) {
      const [r0, z0] = p[i - 1], [r1, z1] = p[i], L = Math.hypot(r1 - r0, z1 - z0) || 1, nh = (z1 - z0) / L, nv = (r0 - r1) / L, m = Math.max(r0, r1) * c.k || 1;
      x.fillStyle = g.linear([cx - m, 0], [cx + m, 0], [-1, -0.8, -0.5, -0.15, 0.25, 0.65, 0.9, 1].map((u) => { const q = Math.sqrt(1 - u * u); return [(u + 1) / 2, w.tone([0, 1, 2].map((a) => (c.right[a] * u - c.away[a] * q) * nh + Z[a] * nv), color, gloss)]; }));
      band(p[i - 1], p[i], 0.3 * g.px); x.fill();
      if (i === 1 && j) g.ctx.beginPath(), x.ellipse(cx, y(z0), r0 * c.k, r0 * c.k * se, 0, 0.05, Math.PI - 0.05), x.strokeStyle = g.look.edge, x.lineWidth = 0.9 * g.px, x.stroke();
    }
    const [r, z] = p.at(-1); if (r > 0.6 && c.se > 0) g.ellipse([cx, y(z)], r * c.k, r * c.k * se, { fill: w.tone(Z, color, gloss), stroke: g.look.edge, width: 0.9 });
  });
}

/** A smooth round limb: an arm, a handle, a rope. { points: [x, y, z] list, r, color, ball: radius of a joint at its start, at: where it stands among other solids } */
export function limb(w, { points, r, color, ball, at = points[points.length >> 1], layer, nudge }) {
  return w.paint(at, () => { const g = w.g, k = r * cam(w).k, p = points.map(w.p), by = (d) => p.map((q) => [q[0] + d * k, q[1] + d * k * 0.7]), b = (ball ?? 0) * cam(w).k;
    if (b) g.circle(p[0], b + 1.1 * g.px, { fill: g.look.edge }); g.line(p, { stroke: g.look.edge, thick: 2 * k + 2.2 * g.px }).line(p, { stroke: color, thick: 2 * k }).line(by(0.36), { stroke: shade(color, -0.24), thick: k * 1.02 }).line(by(-0.36), { stroke: shade(color, 0.3), thick: k * 0.36 });
    if (b) g.circle(p[0], b, { fill: g.radial(p[0], b * 1.1, [[0, shade(color, 0.36)], [0.5, color], [1, shade(color, -0.26)]], add(p[0], [-b * 0.35, -b * 0.4])) }).arc(p[0], b, 0.1, 2.2, { stroke: g.look.edge, width: 0.8, alpha: 0.7 });
  }, { layer, nudge });
}

// ---- The coin, at any angle. at: its middle. axis: the way its front faces ([0,0,1] lies flat, [0,-1,0] stands facing you). up: the way the top of the "1" points.
// { r, h, metal: look.gold | look.copper | look.silver, above: hide what is below this height, for a coin going into a slot, shadow, layer, nudge }
const ear = (() => { const g = [], leaf = (b, a, L, W) => range(13, (i) => { const u = i / 6, s = u <= 1 ? 1 : -1, v = u <= 1 ? u : 2 - u; return add(add(b, [Math.cos(a), Math.sin(a)], v * L), [-Math.sin(a), Math.cos(a)], s * W * Math.sin(Math.PI * v ** 0.8)); }); for (let i = 0; i < 10; i++) { const a = rad(118 + i * 11.4), b = polar(0.5, a), t = a + Math.PI / 2; for (const s of [-1, 1]) g.push(leaf(add(b, [Math.cos(a), Math.sin(a)], s * 0.016), t + s * 0.42, 0.125 - i * 0.002, 0.03)); } g.push(leaf(polar(0.5, rad(232)), rad(232 + 92), 0.12, 0.028)); return [...g, ...g.map((l) => l.map(([x, y]) => [-x, y]))]; })();
const stems = [1, -1].map((s) => range(15, (i) => { const p = polar(0.5, rad(92 + i * 2.6)); return [p[0] * s, p[1]]; }));
function face(g, { r, metal, lit, back }) {
  const q = r / g.px, lo = shade(metal, -0.44), hi = shade(metal, 0.72), a0 = Math.atan2(lit[1], lit[0]), ramp = (a, b, k = r) => g.linear(mul(lit, k), mul(lit, -k), [[0, a], [0.5, mix(a, b, 0.5)], [1, b]]);
  const raise = (draw, body = shade(metal, 0.12), d = 0.011) => { draw(mul(lit, -d * r), lo); draw(mul(lit, d * r), hi); draw([0, 0], body); };
  g.circle([0, 0], r, { fill: shade(metal, 0.16) }).circle([0, 0], r * 0.975, { stroke: ramp(hi, shade(metal, -0.2)), thick: r * 0.035 });
  g.circle([0, 0], r * 0.89, { fill: shade(metal, -0.1) });
  if (q > 16) { const n = q > 90 ? 72 : 36; for (let i = 0; i < n; i++) { const a = ((i + 0.5) / n) * TAU, k = Math.cos(a - a0 - 0.35), b = Math.abs(k) ** 9, d = Math.abs(Math.sin(a - a0 - 0.35)) ** 9; const o = { fill: b > d ? hi : lo, alpha: b > d ? b * (k > 0 ? 0.55 : 0.4) : d * 0.2 }; g.wedge([0, 0], r * 0.885, a - (Math.PI / n) * 1.04, a + (Math.PI / n) * 1.04, o); } }
  g.circle([0, 0], r * 0.89, { stroke: ramp(lo, hi), thick: r * 0.03 });
  if (q > 46) { const n = 64, dots = (off, c) => range(n, (i) => g.circle(add(polar(r * 0.835, (i / n) * TAU), off), r * 0.017, { fill: c })); raise(dots, shade(metal, 0.3), 0.007); }
  if (back) {
    const rings = range(9, (k) => range(145, (i) => { const a = (i / 144) * TAU; return polar(r * (0.4 + 0.27 * Math.cos(12 * a + (k * TAU) / 9)), a); }));
    if (q > 14) { g.line(rings.map((l) => l.map((p) => add(p, lit, -r * 0.008))), { stroke: lo, thick: r * 0.008, alpha: 0.7 }); g.line(rings, { stroke: hi, thick: r * 0.007, alpha: 0.9 }); }
    return g.circle([0, 0], r * 0.115, { fill: shade(metal, 0.3), stroke: lo, thick: r * 0.012 });
  }
  if (q > 26) raise((off, c) => g.with({ at: off, scale: r }, () => { g.poly(ear, { fill: c }); g.line(stems, { stroke: c, thick: 0.018 }); }));
  if (q > 62) { const say = "FROM HAND TO HAND", size = r * 0.125, w = [...say].map((c) => g.measure(c, size, { weight: 600 }) + r * 0.028), all = w.reduce((a, b) => a + b, 0), rr = r * 0.715; raise((off, c) => { let s = -all / 2; [...say].forEach((ch, i) => { const a = -Math.PI / 2 + (s + w[i] / 2) / rr; s += w[i]; g.type(ch, add(polar(rr, a), off), size, { weight: 600, fill: c, rot: a + Math.PI / 2 }); }); }, shade(metal, 0.16), 0.007); }
  return raise((off, c) => g.type("1", add([0, r * 0.045], off), r * 0.98, { weight: 600, fill: c }), shade(metal, 0.2), 0.016);
}
export function coin(w, look, o) {
  const { at, axis = Z, up = [0, 1, 0], r = R, h = H, metal = look.gold, shadow = true } = o, n = unit3(axis), U = unit3(add3(up, n, -dot3(up, n))), F = cross3(U, n), rim = (k, t) => add3(add3(add3(at, n, (k * h) / 2), F, r * Math.cos(t)), U, r * Math.sin(t));
  if (shadow) cast(w, [-1, 1].flatMap((k) => range(40, (i) => rim(k, (i / 40) * TAU))));
  return w.paint(at, () => {
    const g = w.g, q = (r * cam(w).k) / g.px, N = q > 200 ? 168 : q > 60 ? 96 : q > 20 ? 48 : 28, s = dot3(n, w.eye) >= 0 ? 1 : -1, t = range(N, (i) => (i / N) * TAU), front = t.map((a) => w.p(rim(s, a))), rear = t.map((a) => w.p(rim(-s, a)));
    const paint = () => {
      g.poly(hull([...front, ...rear]), { fill: look.edge, stroke: look.edge, width: 2.2 });
      for (let i = 0; i < N; i++) { const a = ((i + 0.5) / N) * TAU, m = add3(mul(F, Math.cos(a)), U, Math.sin(a)); if (dot3(m, w.eye) <= 0) continue; const j = (i + 1) % N, c = shade(w.tone(m, metal, 0.4), q > 20 ? (i % 2 ? -0.2 : 0.14) : -0.05); g.poly([front[i], front[j], rear[j], rear[i]], { fill: c, stroke: c, width: 0.5 }); }
      g.poly(front, { fill: metal, stroke: look.edge, width: q > 40 ? 1 : 0.7 });
      const m = add3(at, n, (s * h) / 2), X = mul(F, s), a = w.p(m), b = w.p(add3(m, X)), c = w.p(add3(m, U, -1)), M = [b[0] - a[0], b[1] - a[1], c[0] - a[0], c[1] - a[1]], area = Math.abs(M[0] * M[3] - M[1] * M[2]);
      if (area > 0.02) { const px = g.px, l = [dot3(w.light, X), -dot3(w.light, U)]; g.ctx.save(); g.ctx.transform(...M, a[0], a[1]); g.px = px / Math.sqrt(area); face(g, { r: r * 0.995, metal, lit: unit(l), back: s < 0 }); g.ctx.restore(); g.px = px; }
    };
    if (o.above == null) paint(); else { const m = [at[0], at[1], o.above], v = cross3(Z, n), a = w.p(add3(m, v, -3 * r)), b = w.p(add3(m, v, 3 * r)), t = 5 * r * cam(w).k; g.with({ clip: [a, b, [b[0], b[1] - t], [a[0], a[1] - t]] }, paint); }
  }, { layer: o.layer, nudge: o.nudge });
}

/** The coin as a print, in ink on paper: a promise of a coin. Draw it inside sheet(...) or any decal, around [0, 0]. { r, tint, alpha } */
export function print(g, look, { at = [0, 0], r = R, tint = look.blue, alpha: a = 1, rot = 0 } = {}) {
  const ink = mix(tint, look.edge, 0.3); return g.with({ at, rot, alpha: a }, () => { g.circle([0, 0], r * 0.97, { stroke: ink, thick: r * 0.05 }).circle([0, 0], r * 0.88, { stroke: ink, thick: r * 0.022 }).circle([0, 0], r * 0.88, { fill: tint, alpha: 0.14 }); for (let i = 0; i < 48; i++) g.circle(polar(r * 0.8, (i / 48) * TAU), r * 0.018, { fill: ink }); g.with({ scale: r }, () => g.poly(ear, { fill: ink }).line(stems, { stroke: ink, thick: 0.02 })).type("1", [0, r * 0.045], r * 0.98, { weight: 600, fill: ink }); });
}

// ---- Moving a coin. All give { at, axis, up }, ready to pass on: coin(w, look, { ...rolling(path, s) }).
/** Rolling on its edge along a line of [x, y] points on the cloth, after s units. The turn of the coin is exactly s / R, and it leans into bends (lean: 0 to 1). z: height of the surface. */
export function rolling(path, s, { r = R, lean = 1, z = 0, start = 0 } = {}) {
  const L = length(path), at = (v) => along(path, v / L), a = at(s), d = unit(sub(at(s + 7).p, at(s - 7).p)), d0 = unit(sub(at(s - 5).p, at(s - 40).p)), d1 = unit(sub(at(s + 40).p, at(s + 5).p)), bend = Math.atan2(d0[0] * d1[1] - d0[1] * d1[0], d0[0] * d1[0] + d0[1] * d1[1]), q = clamp(bend * 0.55 * lean, -0.62, 0.62);
  const left = [-d[1], d[0], 0], stand = add3(mul(Z, Math.cos(q)), left, Math.sin(q)), t = start + s / r;
  return { at: add3([...a.p, z], stand, r), axis: add3(mul(left, -Math.cos(q)), Z, Math.sin(q)), up: add3(mul(stand, Math.cos(t)), [...d, 0], Math.sin(t)) };
}
/** Lying flat with its middle at [x, y] on height z. turn: degrees the "1" is turned. */
export const lying = ([x, y, z = 0], turn = 0) => ({ at: [x, y, z + H / 2], axis: Z, up: [-Math.sin(rad(turn)), Math.cos(rad(turn)), 0] });
const quat = ({ axis: n, up: u }) => { const f = cross3(u, n), m = [f, u, n], t = f[0] + u[1] + n[2], M = (i, j) => m[j][i]; let q; if (t > 0) { const s = Math.sqrt(t + 1) * 2; q = [s / 4, (M(2, 1) - M(1, 2)) / s, (M(0, 2) - M(2, 0)) / s, (M(1, 0) - M(0, 1)) / s]; } else { const i = f[0] > u[1] && f[0] > n[2] ? 0 : u[1] > n[2] ? 1 : 2, j = (i + 1) % 3, k = (i + 2) % 3, s = Math.sqrt(Math.max(1e-9, 1 + M(i, i) - M(j, j) - M(k, k))) * 2; q = [0, 0, 0, 0]; q[0] = (M(k, j) - M(j, k)) / s; q[i + 1] = s / 4; q[j + 1] = (M(j, i) + M(i, j)) / s; q[k + 1] = (M(k, i) + M(i, k)) / s; } return q; };
const swing = (q, v) => { const u = q.slice(1), t = mul(cross3(u, v), 2); return add3(add3(v, t, q[0]), cross3(u, t)); };
/** Thrown from one place to another: a and b are { at, axis, up }, u runs 0 to 1, high is the height of the arc, flips the number of extra whole turns end over end. */
export function tossed(a, b, u, { high = 40, flips = 1 } = {}) {
  u = clamp(u); const A = quat(a); let B = quat(b); if (A.reduce((s, v, i) => s + v * B[i], 0) < 0) B = B.map((v) => -v);
  let q = A.map((v, i) => lerp(v, B[i], smooth(u))); const l = Math.hypot(...q) || 1; q = q.map((v) => v / l);
  const d = unit([b.at[0] - a.at[0], b.at[1] - a.at[1]]), k = unit3([-d[1], d[0], 0]), t = u * flips * TAU, over = (v) => add3(add3(mul(v, Math.cos(t)), cross3(k, v), Math.sin(t)), k, dot3(k, v) * (1 - Math.cos(t)));
  return { at: add3(P3(a.at, b.at, u), Z, 4 * high * u * (1 - u)), axis: over(swing(q, Z)), up: over(swing(q, [0, 1, 0])) };
}

// ---- A pile of coins. { at: [x, y, z], n, metal (or a function of the coin's place, 0 at the bottom), loose: how untidy, seed }
// n may be a fraction: the last coin is then on its way down. The next coin goes at stackTop.
const nudge = (o, i) => { const k = o.loose ?? 1, s = o.seed ?? 0; return [(hash(i, s + 3) - 0.5) * 3.4 * k, (hash(i, s + 9) - 0.5) * 3.4 * k]; };
export const stackTop = (o, i = Math.floor(o.n)) => lying([o.at[0], o.at[1], (o.at[2] ?? 0) + i * H]);
export function stack(w, look, o) {
  const { at, n, metal = look.copper } = o, z0 = at[2] ?? 0, N = Math.floor(n + 1e-6), f = n - N, of = typeof metal === "function" ? metal : () => metal; if (n <= 0.001) return w;
  if (N) cast(w, [...hoop([at[0], at[1], z0], R), ...hoop([at[0], at[1], z0 + N * H], R)]);
  if (N > 1) w.paint([at[0], at[1], z0 + N * H * 0.4], () => {
    const g = w.g, x = g.ctx, c = cam(w), r = R * c.k, ry = r * c.se, q = r / g.px, tick = q > 14 ? range(q > 40 ? 40 : 22, (i, m = q > 40 ? 40 : 22) => ((i + 0.5) / m) * Math.PI) : [];
    for (let i = 0; i < N - 1; i++) {
      const [dx, dy] = nudge(o, i), a = w.p([at[0] + dx, at[1] + dy, z0 + i * H]), b = w.p([at[0] + dx, at[1] + dy, z0 + (i + 1) * H]), m = of(i), body = (e) => { x.beginPath(); x.ellipse(a[0], a[1], r + e, ry + e, 0, 0, Math.PI); x.ellipse(b[0], b[1], r + e, ry + e, 0, Math.PI, TAU); x.closePath(); };
      if (w.p([0, 0, 0])[1] && (a[1] < g.env.view[1] - r || b[1] > g.env.view[3] + r)) continue;
      x.fillStyle = look.edge; body(1.1 * g.px); x.fill();
      x.fillStyle = g.linear([a[0] - r, 0], [a[0] + r, 0], [[0, shade(m, -0.05)], [0.16, shade(m, 0.24)], [0.3, shade(m, 0.52)], [0.42, shade(m, 0.1)], [0.75, shade(m, -0.3)], [1, shade(m, -0.5)]]); body(0); x.fill();
      if (tick.length) g.line(tick.map((t) => { const X = r * Math.cos(t), Y = ry * Math.sin(t); return [[a[0] + X, a[1] + Y - g.px * 0.6], [b[0] + X, b[1] + Y + g.px * 1.2]]; }), { stroke: shade(m, -0.6), width: 0.8, alpha: 0.42, cap: "butt" });
      g.ellipse(b, r, ry, { fill: shade(m, 0.2), stroke: look.edge, width: 0.7 });
    }
  });
  if (N) { const [dx, dy] = N > 1 ? nudge(o, N - 1) : [0, 0]; coin(w, look, { ...lying([at[0] + dx, at[1] + dy, z0 + (N - 1) * H], o.turn ?? (hash(N, o.seed ?? 0) - 0.5) * 50), metal: of(N - 1), shadow: false, nudge: -(N * H * 0.6 + 6) * 0.4 }); }
  if (f > 0.001) coin(w, look, { ...lying([at[0], at[1], z0 + N * H + 90 * (1 - f) ** 2], 20), metal: of(N), nudge: -30 });
  return w;
}

// ---- Engraving: the fine woven lines of banknotes, which are also the track the coin leaves on the cloth.
/** Strands woven along a line of [x, y] points. { wide: half the width, wave: length of one weave, strands, from, to (lengths along the line) } gives a list of lines. */
export function lace(pts, { wide = 13, wave = 96, strands = 6, from = 0, to = length(pts), step = 4 } = {}) {
  const L = length(pts), n = Math.max(1, Math.ceil((to - from) / step)), run = range(n + 1, (i) => { const s = lerp(from, to, i / n), a = along(pts, s / L); return { s, p: a.p, m: perp(unit(sub(along(pts, (s + 6) / L).p, along(pts, (s - 6) / L).p))) }; });
  return range(strands, (k) => run.map(({ s, p, m }) => add(p, m, wide * (0.66 + 0.34 * Math.cos((s / wave) * TAU * 0.5)) * Math.sin((s / wave) * TAU + (k / strands) * TAU))));
}
/** A round woven ornament between two radii around [0, 0]: a list of closed lines. */
export const rosette = (r0, r1, { petals = 12, strands = 8, n = 24 } = {}) => range(strands, (k) => range(petals * n + 1, (i) => { const a = (i / (petals * n)) * TAU; return polar((r0 + r1) / 2 + ((r1 - r0) / 2) * Math.cos(petals * a + (k / strands) * TAU), a); }));
/** Draw lines of [x, y] points flat on the cloth. */
export const engrave = (w, look, lines, o = {}) => w.line(lines.map((l) => l.map(([x, y]) => [x, y, o.z ?? 0])), { stroke: look.gold, width: 0.9, alpha: 0.6, layer: -3, ...o });
/** The face of a banknote or a bond, drawn flat around [0, 0]: { w, h, value, title, tint }. */
export function note(g, look, { w = 120, h = 62, value = "1", title, tint = look.blue } = {}) {
  const x = w / 2, y = h / 2, ink = mix(tint, look.edge, 0.35), m = h * 0.075, side = (a, b) => lace([a, b], { wide: m * 0.72, wave: h * 0.22, strands: 4, step: h * 0.012 });
  g.rect(-x, -y, w, h, { fill: look.paper }).rect(-x + m * 0.4, -y + m * 0.4, w - m * 0.8, h - m * 0.8, { stroke: ink, width: 0.8 });
  const X = x - m * 1.5, Y = y - m * 1.5; for (const [a, b] of [[[-X, -Y], [X, -Y]], [[X, -Y], [X, Y]], [[X, Y], [-X, Y]], [[-X, Y], [-X, -Y]]]) g.line(side(a, b), { stroke: ink, width: 0.7, alpha: 0.8 });
  const c = title ? h * 0.055 : 0, k = Math.min(1, 2.3 / String(value).length); g.with({ at: [0, c] }, () => g.line(rosette(h * 0.12, h * 0.29, { petals: 9 }), { stroke: tint, width: 0.8 }).circle([0, 0], h * 0.18, { fill: look.paper, stroke: ink, width: 0.8 }).type(value, [0, h * 0.012], h * 0.27 * k, { fill: ink, weight: 600 }));
  if (title) g.type(title, [0, -h * 0.29], h * 0.095, { fill: ink, track: h * 0.014, weight: 600 });
  for (const s of [-1, 1]) for (const t of [-1, 1]) g.type(value, [s * (X - m * 1.1), t * (Y - h * 0.115)], h * 0.12, { fill: ink, weight: 600, anchor: s > 0 ? "right" : "left" });
  return g;
}
/** A sheet of paper lying on the cloth. { at: middle [x, y, z], size: [w, h], turn: degrees, lift }. draw(g) works in page units around its middle, y toward the reader. */
export function sheet(w, look, { at, size, turn = 0, lift = 0.7, layer = -3 }, draw) {
  const a = rad(turn), u = [Math.cos(a), Math.sin(a), 0], v = [Math.sin(a), -Math.cos(a), 0], z = (at[2] ?? 0) + lift, o = [at[0], at[1], z], c = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => add3(add3(o, u, (i * size[0]) / 2), v, (j * size[1]) / 2));
  w.paint(at, () => { const L = w.light, s = 3.2 + lift; w.g.poly(c.map((p) => w.p([p[0] - L[0] * s, p[1] - L[1] * s, 0])), { fill: look.shadow, alpha: 0.4 }).poly(c.map(w.p), { fill: look.paper, stroke: look.edge, width: 1 }); }, { layer, nudge: 1 });
  return w.decal(o, u, v, draw, { layer });
}
/** A paper price tag on a string, always facing the reader. at: the point it hangs from. { text, size, side: 1 right or -1 left } */
export function tag(w, look, { at, text, size = 26, side = 1, color = look.paper, layer = 5 }) {
  return w.paint(at, () => { const g = w.g, k = cam(w).k, p = w.p(at), s = size * k, c = add(p, [side * s * 1.25, s * 0.5]), W = s * (0.62 + 0.27 * String(text).length), b = side * W, pts = [[-b, 0], [-b * 0.62, -s * 0.52], [b, -s * 0.52], [b, s * 0.52], [-b * 0.62, s * 0.52]];
    const o = add(c, [side * W * 0.4, s * 0.55]), q = add(o, [-b * 0.72, -b * 0.72 * 0.09 * side]), tie = { at: o, rot: side * 0.09 };
    g.with(tie, () => { g.with({ at: [s * 0.07, s * 0.1] }, () => g.poly(pts, { fill: look.shadow, alpha: 0.4 })); g.poly(pts, { fill: color, stroke: look.edge, width: 1.1 }).type(String(text), [b * 0.16, s * 0.05], s * 0.82, { fill: look.edge, weight: 600 }); });
    const string = through([p, [lerp(p[0], q[0], 0.35), Math.max(p[1], q[1]) + s * 0.02], q], 10); g.line(string, { stroke: look.edge, thick: s * 0.035 + 2 * g.px }).line(string, { stroke: shade(look.wheat, 0.3), thick: s * 0.035 }).circle(q, s * 0.085, { fill: look.edge });
  }, { layer });
}

// ---- A person: a turned wooden figure without a face. at: [x, y] under the feet. face: degrees, -90 looks at the reader, 0 looks right.
// { coat, hat: "none" | "toque" | "straw" | "bowler" | "scarf", hatColor, apron: a color, h: 84, reach: [left hand, right hand] as [x, y, z] in the space, or null to let that arm hang }
const COAT = curve([[14.6, 0], [15.6, 2.5], [15, 8], [12.6, 22], [11.4, 34], [12.6, 45], [13, 51], [11, 56.5], [6.6, 60], [4.6, 61.4]], 6), HEAD = range(19, (i) => { const a = lerp(-1.1, Math.PI / 2, i / 18); return [10.4 * Math.cos(a), 72.6 + 10.4 * Math.sin(a)]; });
const HATS = {
  none: [], scarf: [[11, 75], [11.2, 78], [9.6, 81.6], [6, 84], [0, 85]],
  toque: [[9.6, 77], [9.8, 83], [13, 87], [14, 91.5], [11.6, 96], [6, 98.4], [0, 99]],
  straw: [[18.5, 76.6], [18.6, 77.6], [10.4, 79.6], [9.8, 84.6], [6.5, 87.4], [0, 88]],
  bowler: [[14, 77], [14.2, 78.2], [10.4, 79], [10.2, 84], [7.6, 88], [0, 89.6]],
};
export function person(w, look, o) {
  const { at, coat = look.red, hat = "none", face: f = -90, h = 84, reach = [] } = o, k = h / 84, z0 = at[2] ?? 0, sc = (p) => p.map(([r, z]) => [r * k, z * k]), skin = shade(look.wheat, 0.42), F = [Math.cos(rad(f)), Math.sin(rad(f)), 0], S = [F[1], -F[0], 0];
  const hatColor = o.hatColor ?? { toque: shade(look.paper, 0.3), straw: look.wheat, bowler: mix(look.wood, look.edge, 0.55), scarf: look.blue }[hat], hats = HATS[hat].length ? [[hatColor, sc(curve(HATS[hat], 5))]] : [[mix(look.wood, look.edge, 0.3), sc([[10.6, 77], [9.4, 80.6], [6, 83], [0, 84]])]];
  spindle(w, { at, layer: o.layer, layers: [[coat, sc(COAT)], [skin, sc(HEAD)], ...hats], after: () => {
    if (!o.apron) return; const e = Math.atan2(w.eye[1], w.eye[0]), a = rad(f); let m = Math.atan2(Math.sin(a - e), Math.cos(a - e)); const lo = Math.max(m - 0.95, -1.5), hi = Math.min(m + 0.95, 1.5); if (hi - lo < 0.1) return;
    const rad3 = (z) => { const i = COAT.findIndex((p) => p[1] >= z); const [a, b] = [COAT[Math.max(0, i - 1)], COAT[i]]; return lerp(a[0], b[0], (z - a[1]) / (b[1] - a[1] || 1)); }, on = (t, z) => w.p([at[0] + rad3(z) * k * Math.cos(e + t), at[1] + rad3(z) * k * Math.sin(e + t), z0 + z * k]), mid = clamp(m, lo, hi), bib = (t) => mid + (t - mid) * 0.62;
    w.g.poly([...range(9, (i) => on(lerp(lo, hi, i / 8), 5)), ...range(9, (i) => on(hi, lerp(5, 33, i / 8))), ...range(7, (i) => on(bib(hi), lerp(33, 47, i / 6))), ...range(7, (i) => on(bib(lo), lerp(47, 33, i / 6))), ...range(9, (i) => on(lo, lerp(33, 5, i / 8)))], { fill: w.tone([Math.cos(e + mid), Math.sin(e + mid), 0], o.apron), stroke: look.edge, width: 0.8 });
    w.g.line(range(13, (i) => on(lerp(lo, hi, i / 12), 33)), { stroke: shade(o.apron, -0.5), width: 0.9 });
  } });
  [1, -1].forEach((s, i) => { // s: his right hand is S * 1, listed second
    const j = i ? 0 : 1, sh = add3(add3([at[0], at[1], z0], S, s * 11.4 * k), Z, 50 * k), to = reach[j] ?? add3(add3(add3([at[0], at[1], z0], S, s * 15.4 * k), F, 5 * k), Z, 27 * k), el = add3(add3(P3(sh, to, 0.5), Z, reach[j] ? -5 * k : 0), S, s * (reach[j] ? 2.5 : 3) * k), pts = range(13, (n) => { const u = n / 12, a = P3(sh, el, u), b = P3(el, to, u); return P3(a, b, u); });
    limb(w, { points: pts, r: 3.5 * k, color: shade(coat, -0.04), ball: 4.7 * k, at: [(sh[0] + el[0]) / 2, (sh[1] + el[1]) / 2, z0 + 35 * k], layer: o.layer }); w.sphere({ at: to, r: 4 * k, color: skin, gloss: 0.2, layer: o.layer, depth: w.depth(to) - 1 });
  });
  return w;
}

// ---- Goods. Each stands on [x, y, z] and takes k to change its size.
/** A round loaf with three cuts. */
export function loaf(w, look, { at, k = 1, layer, nudge }) {
  const top = (x, y) => 5.5 + 11.5 * Math.sqrt(Math.max(0, 1 - (x * x + y * y) / 289)), pt = (x, y) => w.p([at[0] + x * k, at[1] + y * k, (at[2] ?? 0) + top(x, y) * k]);
  return spindle(w, { at, layer, nudge, gloss: 0.3, layers: [[look.wheat, curve([[13.4, 0], [16, 2], [17, 6], [16, 9.8], [13, 13], [8.4, 15.6], [3.5, 16.8], [0, 17]], 5).map(([r, z]) => [r * k, z * k])]], after: () => {
    const c = cam(w), a = -c.yaw - 24; for (const s of [-1, 0, 1]) { const L = s ? 9.4 : 13, e = (v, d) => { const p = [v * L, s * 6.6 + d * (1 - v * v) * 1.9]; const q = [p[0] * Math.cos(rad(a)) - p[1] * Math.sin(rad(a)), p[0] * Math.sin(rad(a)) + p[1] * Math.cos(rad(a))]; return pt(...q); }; w.g.poly([...range(11, (i) => e(i / 5 - 1, 1)), ...range(11, (i) => e(1 - i / 5, -1))], { fill: shade(look.paper, 0.1), stroke: shade(look.wheat, -0.45), width: 0.9 }); }
  } });
}
/** A linen sack of grain, tied at the neck. */
export const sack = (w, look, { at, k = 1, color = shade(look.paper, -0.12), layer }) => spindle(w, { at, layer, gloss: 0.05, layers: [[color, curve([[13, 0], [16.4, 3], [17, 10], [15.6, 19], [11.4, 26], [5.4, 30]], 4)], [look.red, [[5.6, 30], [5.6, 32]]], [color, curve([[4.8, 32], [7.4, 36.5], [8.4, 38]], 3)]].map(([c, p]) => [c, p.map(([r, z]) => [r * k, z * k])]) });
/** A glazed jug with one handle. */
export function jug(w, look, { at, k = 1, color = look.blue, layer }) {
  const s = cam(w).right, z = at[2] ?? 0, on = (r, h) => add3([at[0], at[1], z], [s[0] * r * k, s[1] * r * k, h * k]);
  limb(w, { points: curve([[8, 32], [15, 34], [19, 27], [17, 18], [12, 14]].map((p) => on(...p)), 6), r: 2 * k, color, at: on(4, 14), nudge: 2, layer });
  return spindle(w, { at, layer, gloss: 0.55, layers: [[look.paper, curve([[8, 0], [9.4, 1], [12.4, 6]], 3)], [color, curve([[12.4, 6], [14.6, 13], [13.6, 21], [8.8, 28], [7.4, 32], [9.2, 37]], 4)]].map(([c, p]) => [c, p.map(([r, h]) => [r * k, h * k])]), after: () => w.g.ellipse(w.p(on(0, 37)), 7.4 * k * cam(w).k, 7.4 * k * cam(w).k * cam(w).se, { fill: shade(color, -0.72) }) });
}
/** A roll of cloth lying across the page, its free end hanging down in front. */
export function cloth(w, look, { at, k = 1, color = look.red, layer }) {
  const [x, y, z = 0] = at, r = 9.5 * k, l = 42 * k; cast(w, [-1, 1].flatMap((s) => range(8, (i) => [x + (s * l) / 2, y + r * Math.cos((i / 8) * TAU), z + r + r * Math.sin((i / 8) * TAU)])));
  return group(w, [x, y, z + r * 0.5], (q) => {
    q.cylinder({ at: [x - l / 2 - 4 * k, y, z + r], r: r * 0.24, h: l + 8 * k, axis: "x", color: look.wood, layer: 0 }).cylinder({ at: [x - l / 2, y, z + r], r, h: l, axis: "x", color, layer: 1, n: 48 });
    for (const s of [-1, 1]) if (q.faces([s, 0, 0])) q.decal([x + (s * l) / 2, y, z + r], [0, s, 0], [0, 0, -1], (g) => { g.line(range(80, (i) => polar(r * (0.24 + 0.72 * (i / 79)), (i / 79) * TAU * 3.6)), { stroke: shade(color, -0.55), width: 0.9 }).circle([0, 0], r * 0.24, { fill: look.wood, stroke: look.edge, width: 0.9 }); }, { layer: 2 });
    q.line([[-0.36, 0.34], [0.3, 0.38]].map(([a, b]) => range(12, (i) => { const t = lerp(-2.6, 0.5, i / 11); return [x + l * (a > 0 ? b : a), y + r * 1.004 * Math.sin(t - 0.6), z + r + r * 1.004 * Math.cos(t - 0.6)]; })), { stroke: shade(look.paper, 0), width: 1.6, alpha: 0.85, layer: 2 });
  }, { layer });
}
/** A shallow basket heaped with apples. */
export function apples(w, look, { at, k = 1, layer }) {
  const [x, y, z = 0] = at, spot = (r, n, h, t = 0) => range(n, (i) => [x + r * k * Math.cos((i / n) * TAU + t), y + r * k * Math.sin((i / n) * TAU + t), z + h * k]);
  return spindle(w, { at, layer, gloss: 0, layers: [[look.wheat, curve([[12, 0], [15, 5], [17.6, 13]], 4).map(([r, h]) => [r * k, h * k])]], after: () => {
    const g = w.g, c = cam(w); g.line([3, 6, 9].map((h) => { const r = lerp(13, 17.2, h / 13) * k; return range(25, (i) => w.p(add3([x, y, z + h * k], c.right, r * Math.cos((i / 24) * Math.PI))).map((v, a) => v + (a ? r * c.k * c.se * Math.sin((i / 24) * Math.PI) : 0))); }), { stroke: shade(look.wheat, -0.55), width: 1, alpha: 0.7 });
    for (const p of [...spot(10.6, 7, 14, 0.3), ...spot(5, 3, 21, 1)].sort((a, b) => w.depth(b) - w.depth(a))) { const q = w.p(p), r = 6.1 * k * c.k; g.circle(q, r, { fill: g.radial(q, r * 1.05, [[0, shade(look.red, 0.42)], [0.4, look.red], [1, shade(look.red, -0.4)]], add(q, [-r * 0.35, -r * 0.42])), stroke: look.edge, width: 0.9 }).line([add(q, [0, -r * 0.62]), add(q, [r * 0.14, -r * 1.12])], { stroke: look.edge, thick: r * 0.1 }); }
  } });
}

// ---- Sheep and the grass they share.
/** at: [x, y] under it. face: degrees, 0 looks right, 180 left. graze: 0 head up, 1 head in the grass. k: size, bell: a color for a bell at its neck. */
const WOOL = [[-12, 0, 17, 9], [-8, -6, 20, 8.4], [-8, 6, 20, 8.4], [-9, 0, 25, 8], [0, -8, 18, 9], [0, 8, 18, 9], [0, -4, 26, 9], [0, 4, 26, 9], [0, 0, 14, 10], [8, -6, 19, 8.6], [8, 6, 19, 8.6], [8, 0, 25.4, 8.6], [13, 0, 20, 8]];
export function sheep(w, look, { at, face: f = 0, graze = 0.6, k = 1, bell, layer }) {
  const c = Math.cos(rad(f)), s = Math.sin(rad(f)), on = ([x, y, z]) => [at[0] + (x * c - y * s) * k, at[1] + (x * s + y * c) * k, (at[2] ?? 0) + z * k], dark = mix(look.wood, look.edge, 0.62), wool = shade(look.paper, 0.12), head = on([22 + 2 * graze, 0, lerp(27, 6.5, graze)]), nose = on([lerp(30, 27.5, graze), 0, lerp(23, 1.8, graze)]);
  cast(w, WOOL.flatMap(([x, y, z, r]) => hoop(on([x, y, z]), r * k, 14)));
  return w.paint(on([0, 0, 14]), () => {
    const g = w.g, K = cam(w).k * k, balls = WOOL.map(([x, y, z, r]) => ({ p: on([x, y, z]), r })).sort((a, b) => w.depth(b.p) - w.depth(a.p)), near = w.depth(head) < w.depth(on([0, 0, 20])) + 6;
    for (const [x, y] of [[-9, 5], [9, 5], [-9, -5], [9, -5]]) { const a = w.p(on([x, y, 13])), b = w.p(on([x, y, 0])); g.line([a, b], { stroke: look.edge, thick: 3.4 * K + 2 * g.px, cap: "butt" }).line([a, b], { stroke: dark, thick: 3.4 * K, cap: "butt" }); }
    const skull = () => { const a = w.p(on([14, 0, lerp(24, 17, graze)])), h = w.p(head), n = w.p(nose), e = on([19 + graze, 0, lerp(31, 11, graze)]); for (const [st, th] of [[look.edge, 2 * g.px], [dark, 0]]) { g.line([a, h], { stroke: st, thick: 7 * K + th }).line([h, n], { stroke: st, thick: 7.4 * K + th }); for (const d of [-1, 1]) { const q = w.p(add3(e, [-s, c, 0], d * 7.5 * k)), q0 = w.p(add3(e, [-s, c, 0], d * 2 * k)); g.line([q0, add(q, [0, 1.2 * K])], { stroke: st, thick: 3 * K + th }); } }
      g.line([add(h, [-1.6 * K, -1.8 * K]), add(n, [-1.4 * K, -1.8 * K])], { stroke: shade(dark, 0.32), thick: 1.8 * K }); if (bell) { const b = add(P(a, h, 0.45), [0, 5.5 * K]); g.circle(b, 3.4 * K, { fill: bell, stroke: look.edge, width: 1 }).circle(add(b, [-1.1 * K, -1.2 * K]), 0.9 * K, { fill: shade(bell, 0.7) }); } };
    if (!near) skull();
    for (const b of balls) g.circle(w.p(b.p), b.r * K + 1.2 * g.px, { fill: look.edge });
    for (const b of balls) { const p = w.p(b.p), r = b.r * K; g.circle(p, r, { fill: g.radial(p, r * 1.1, [[0, shade(wool, 0.3)], [0.55, wool], [1, shade(wool, -0.2)]], add(p, [-r * 0.35, -r * 0.45])) }); if (r / g.px > 5) g.arc(add(p, [r * 0.1, r * 0.05]), r * 0.5, 0.2, 2.6, { stroke: shade(wool, -0.36), width: 1, alpha: 0.7 }); }
    if (near) skull();
  }, { layer });
}
/** An open meadow: { at: middle, r: half its width, deep: half its depth, bare(x, y): 0 full grass to 1 bare earth, measured from the middle, sway: seconds, for wind }. */
export function meadow(w, look, { at, r = 200, deep = r * 0.8, bare = () => 0, sway = 0 }) {
  const rim = (k) => range(73, (i) => { const a = (i / 72) * TAU, q = k * (1 + 0.05 * wobble(4 + 5 * Math.cos(a), 5) + 0.04 * wobble(9 + 4 * Math.sin(a), 8)); return [at[0] + r * q * Math.cos(a), at[1] + deep * q * Math.sin(a), 0]; }), green = look.grass, soil = mix(look.wood, look.ground, 0.3), step = 9, spots = [];
  for (let y = deep; y > -deep; y -= step) for (let x = -r; x < r; x += step) { const i = Math.round(x / step) + Math.round(y / step) * 101, p = [x + (hash(i, 1) - 0.5) * step * 1.3, y + (hash(i, 2) - 0.5) * step * 1.3]; if ((p[0] / r) ** 2 + (p[1] / deep) ** 2 < 0.93) spots.push([...p, i, bare(p[0], p[1])]); }
  return w.paint(at, () => {
    const g = w.g, K = cam(w).k; g.poly(rim(1).map(w.p), { fill: green }).line(rim(1).map(w.p), { stroke: shade(green, 0.2), width: 1.2, alpha: 0.7 });
    const e = cam(w).se, V = g.env.view, m = 14 * K, seen = spots.map(([x, y, i, b]) => [w.p([at[0] + x, at[1] + y, 0]), x, y, i, b]).filter(([p]) => p[0] > V[0] - m && p[0] < V[2] + m && p[1] > V[1] - m && p[1] < V[3] + 2 * m);
    g.with({ clip: rim(1).map(w.p) }, () => { for (const [k, c] of [[1.5, mix(soil, green, 0.72)], [1, soil]]) for (const [p, , , i, b] of seen) if (b > 0.45) { const q = step * K * k * (0.7 + 0.5 * hash(i, 3)) * clamp((b - 0.45) * 5); g.ellipse(p, q, q * e, { fill: c }); } });
    const blades = [[], [], []], up = Math.sqrt(1 - e * e) * K; for (const [p, x, y, i, b] of seen) { const h = 11.5 * (1 - b) * (0.7 + 0.6 * hash(i, 4)); if (h < 2) continue; const v = Math.sin(sway * 1.3 + x * 0.03 + y * 0.02) * 0.18 * h; for (const d of [-3.4, 0.4, 3.6]) { const a = p[0] + d * 0.5 * K; blades[i & 1 ? 0 : hash(i, 6) > 0.5 ? 1 : 2].push([[a - 0.85 * K, p[1]], [a + 0.85 * K, p[1]], [p[0] + (d * 1.35 + v) * K, p[1] - h * (d === 0.4 ? 1 : 0.75) * up]]); } }
    blades.forEach((l, i) => l.length && g.poly(l, { fill: [shade(green, 0.16), shade(green, 0.36), shade(green, -0.26)][i] }));
  }, { layer: -3 });
}

// ---- Buildings.
/** A market stall. { at: middle, stripe: a color, wide, keeper(q): people behind the counter, goods(q): things on it (the counter top is z = 32, y from -16 to 12 around at) } */
export function stall(w, look, { at, stripe = look.red, wide = 120, keeper, goods, layer }) {
  const [x, y] = at, W = wide / 2, n = 2 * Math.round(wide / 24) + 1, box = (z) => [[x - W, y - 34, z], [x + W, y - 34, z], [x + W, y + 26, z + 16], [x - W, y + 26, z + 16]]; cast(w, [...box(112), ...box(0).map((p) => [p[0], p[1], 0])]);
  return group(w, [x, y, 20], (q) => {
    for (const s of [-1, 1]) q.box({ at: [x + s * (W - 5), y + 22, 0], size: [5, 5, 128], color: look.wood, layer: 0 }).box({ at: [x + s * (W - 5), y - 26, 0], size: [5, 5, 114], color: look.wood, layer: 5 });
    if (keeper) group(q, [x, y + 18, 0], keeper, { layer: 1 });
    q.box({ at: [x, y - 2, 0], size: [wide - 14, 30, 28], color: look.wood, layer: 2 }).box({ at: [x, y - 2, 28], size: [wide - 6, 36, 4], color: shade(look.wood, 0.16), layer: 3 });
    q.line(range(5, (i) => { const u = x - W + 7 + ((i + 1) * (wide - 14)) / 6; return [[u, y - 17, 1], [u, y - 17, 27]]; }), { stroke: look.edge, width: 0.9, alpha: 0.6, layer: 2 });
    if (goods) group(q, [x, y, 32], goods, { layer: 4, ground: 32 });
    range(n, (i) => { const a = x - W - 4 + (i * (wide + 8)) / n, b = a + (wide + 8) / n, c = i % 2 ? look.paper : stripe, m = (a + b) / 2, r = (b - a) / 2; q.face([[a, y - 34, 112], [b, y - 34, 112], [b, y + 28, 134], [a, y + 28, 134]], { color: c, layer: 6 }); q.face([[a, y - 34, 112], [a, y - 34, 104], ...range(9, (j) => [m - r * Math.cos((j / 8) * Math.PI), y - 34, 104 - r * 0.8 * Math.sin((j / 8) * Math.PI)]), [b, y - 34, 104], [b, y - 34, 112]], { color: shade(c, -0.12), layer: 7, normal: [0, -1, 0] }); });
  }, { layer });
}
/** A bank that is also a money box, 132 wide and 84 deep. A coin facing the reader drops through the slot in its roof (bankSlot gives its height and depth); money leaves by the door at bankDoor. */
export const bankSlot = ([x, y]) => [x, y + 12, 96], bankDoor = ([x, y]) => [x, y - 42, 0];
export function bank(w, look, { at, name = "BANK", layer }) {
  const [x, y] = at, stone = shade(look.paper, -0.06), sq = (a, b, z) => [[x - a, y - b, z], [x + a, y - b, z], [x + a, y + b, z], [x - a, y + b, z]]; cast(w, [...sq(66, 42, 0), ...sq(62, 38, 90), [x, y - 34, 112]]);
  return group(w, [x, y, 40], (q) => {
    q.box({ at: [x, y, 0], size: [132, 84, 5], color: stone, layer: 0 }).box({ at: [x, y, 5], size: [122, 74, 5], color: stone, layer: 1 }).box({ at: [x, y + 10, 10], size: [104, 48, 62], color: shade(stone, -0.3), layer: 2 });
    q.face([[x - 15, y - 14, 10], [x + 15, y - 14, 10], [x + 15, y - 14, 52], ...range(9, (i) => [x + 15 * Math.cos((i / 8) * Math.PI), y - 14, 52 + 9 * Math.sin((i / 8) * Math.PI)]), [x - 15, y - 14, 52]], { fill: look.edge, layer: 3 });
    for (const u of [-48, -25, 25, 48]) q.box({ at: [x + u, y - 28, 10], size: [15, 15, 3], color: stone, layer: 4 }).cylinder({ at: [x + u, y - 28, 13], r: 5.8, h: 53, color: stone, lines: 3, n: 36, layer: 5 }).box({ at: [x + u, y - 28, 66], size: [15, 15, 6], color: stone, layer: 6 });
    q.box({ at: [x, y, 72], size: [126, 78, 13], color: stone, layer: 7 }).decal([x, y - 39, 78.5], [1, 0, 0], [0, 0, -1], (g) => g.type(name, [0, 0.6], 11, { fill: look.edge, weight: 600, track: 3 }), { layer: 8 });
    q.box({ at: [x, y + 7, 85], size: [118, 58, 11], color: look.blue, layer: 8 }).decal([x, y + 12, 96], [1, 0, 0], [0, -1, 0], (g) => g.rect(-24, -4.5, 48, 9, { fill: look.edge, r: 3 }).line([[-22, 5], [22, 5]], { stroke: shade(look.blue, 0.4), thick: 1 }), { layer: 9 });
    q.extrude({ shape: [[-64, 0], [64, 0], [0, 26]].map(([a, b]) => [a, -b]), at: [x, y - 39, 85], axis: "y", h: 9, color: stone, layer: 10 });
    q.decal([x, y - 39.2, 94], [1, 0, 0], [0, 0, -1], (g) => g.poly([[-46, 5.6], [46, 5.6], [0, -13.4]], { fill: shade(stone, -0.26), stroke: look.edge, width: 0.8 }).circle([0, -0.6], 4.6, { fill: stone, stroke: look.edge, width: 0.8 }), { layer: 11 });
  }, { layer });
}
