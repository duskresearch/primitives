// Objects shared by the Sports drawings. 1 unit is 1 cm and speeds are cm per second, so every flight and jump can be real.
// Balls, air, bats and marks are drawn flat with g at page points. People, nets and stands go in a space(): w = space(g, { yaw, pitch }).
// In a space x is right, y is away from you, z is up. An athlete with face: 0 looks along x.
import { TAU, add, along, clamp, dist, hash, lerp, perp, rad, range, sub, through, unit } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { add3, turned, unit3 } from "../../engine/solid.mjs";

export const G = 981; // gravity
const LIT = (look) => shade(look.chalk, 0.9);
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len3 = (a) => Math.hypot(a[0], a[1], a[2]), mid3 = (a, b, t = 0.5) => [0, 1, 2].map((i) => lerp(a[i], b[i], t));
/** Turn a 3D direction about an axis by some degrees. */
export const about = (v, axis, d) => { const k = unit3(axis), c = Math.cos(rad(d)), s = Math.sin(rad(d)), x = cross(k, v), q = dot3(k, v) * (1 - c); return [0, 1, 2].map((i) => v[i] * c + x[i] * s + k[i] * q); };

// ================================================================ the balls
/** Real sizes: r in cm, m in grams, cd how much air holds it back (about), e how much of its speed a good one keeps when dropped on a hard floor (about). hollow: made of a skin around air. smooth is a golf ball with no dimples. */
export const BALLS = {
  golf: { r: 2.13, m: 45.9, cd: 0.27, e: 0.8 }, tennis: { r: 3.35, m: 58, cd: 0.55, e: 0.745, hollow: true }, baseball: { r: 3.7, m: 145, cd: 0.38, e: 0.55 },
  soccer: { r: 11, m: 430, cd: 0.25, e: 0.8, hollow: true }, basketball: { r: 12, m: 620, cd: 0.5, e: 0.77, hollow: true }, cricket: { r: 3.6, m: 160, cd: 0.45, e: 0.5 },
  smooth: { r: 2.13, m: 45.9, cd: 0.5, e: 0.8 },
};
/** The six games. */
export const KINDS = ["tennis", "soccer", "basketball", "baseball", "cricket", "golf"];

// How a ball is turned: a 3 by 3 matrix from the ball to the page (x right, y up, z toward you).
const mul = (A, B) => A.map((r) => [0, 1, 2].map((j) => r[0] * B[0][j] + r[1] * B[1][j] + r[2] * B[2][j]));
/** Turn a matrix (or the resting ball) by `a` radians about an axis given on the page: [0,0,1] points at you, [1,0,0] right, [0,1,0] up. Rolling to the right is spun([0,0,1], -distance / r). */
export const spun = (axis, a, from = REST) => { const c = [0, 1, 2].map((j) => about([0, 1, 2].map((i) => +(i === j)), axis, (a * 180) / Math.PI)); return mul([0, 1, 2].map((i) => c.map((v) => v[i])), from); };
export const REST = spun([1, 0, 0], 0.5, spun([0, 0, 1], -0.55, spun([0, 1, 0], 0.4, [[1, 0, 0], [0, 1, 0], [0, 0, 1]])));
/** Where a direction in a space() points on the page, for spun(): on(w, [0,0,1]) is the axis of a ball turning like a top. */
export const on = (w, d) => { const o = w.p([0, 0, 0]), q = w.p(d), s = zoom(w); return [(q[0] - o[0]) / s, -(q[1] - o[1]) / s, dot3(d, w.eye)]; };
const zoom = (w) => { const o = w.p([0, 0, 0]); return Math.hypot(w.p([1, 0, 0])[0] - o[0], w.p([0, 1, 0])[0] - o[0]); };

// Skins. Each is a set of strips and spots on a ball of radius 1, worked out once.
const strip = (pts, half) => pts.map((p, i) => { const t = [0, 1, 2].map((k) => pts[(i + 1) % pts.length][k] - pts[(i - 1 + pts.length) % pts.length][k]), s = unit3(cross(p, t)); return [unit3(add3(p, s, half)), unit3(add3(p, s, -half))]; });
const loop = (n, f) => range(n, (i) => unit3(f((i / n) * TAU)));
const seam = (n) => loop(n, (t) => [0.7 * Math.cos(t) + 0.3 * Math.cos(3 * t), 0.7 * Math.sin(t) - 0.3 * Math.sin(3 * t), 2 * Math.sqrt(0.21) * Math.sin(2 * t)]);
const SEAM = seam(120), FELT = strip(SEAM, 0.062), HIDE = strip(SEAM, 0.012), STITCH = strip(seam(108), 0.108), HOLES = strip(seam(108), 0.026);
const RIBS = [loop(72, (t) => [0, Math.cos(t), Math.sin(t)]), loop(72, (t) => [Math.cos(t), 0, Math.sin(t)]), ...[1, -1].map((s) => loop(72, (t) => { const x = s * (0.6 + 0.17 * Math.cos(2 * t)), q = Math.sqrt(1 - x * x); return [x, q * Math.cos(t), q * Math.sin(t)]; }))].map((c) => strip(c, 0.02));
const BELT = [-0.13, -0.085, -0.04, 0.04, 0.085, 0.13].map((z) => loop(80, (t) => [Math.cos(t), Math.sin(t), z])), RIDGE = strip(loop(80, (t) => [Math.cos(t), Math.sin(t), 0]), 0.022);
const ico = (() => { const f = (1 + Math.sqrt(5)) / 2, V = [[0, 1, f], [0, 1, -f], [0, -1, f], [0, -1, -f], [1, f, 0], [1, -f, 0], [-1, f, 0], [-1, -f, 0], [f, 0, 1], [-f, 0, 1], [f, 0, -1], [-f, 0, -1]].map(unit3), near = (a, b) => dot3(a, b) > 0.4 && dot3(a, b) < 0.5; const E = [], F = []; V.forEach((a, i) => V.forEach((b, j) => { if (j > i && near(a, b)) { E.push([i, j]); V.forEach((c, k) => k > j && near(a, c) && near(b, c) && F.push([i, j, k])); } })); return { V, E, F }; })();
const bow = (a, b, n) => range(n, (i) => unit3(mid3(a, b, i / n)));
const PANELS = ico.V.map((v, i) => { const u = unit3(cross(v, Math.abs(v[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0])), s = cross(v, u), c = ico.E.filter((e) => e.includes(i)).map((e) => unit3(mid3(v, ico.V[e[0] === i ? e[1] : e[0]], 1 / 3))).sort((a, b) => Math.atan2(dot3(a, s), dot3(a, u)) - Math.atan2(dot3(b, s), dot3(b, u))); return c.flatMap((a, k) => bow(a, c[(k + 1) % 5], 4)); });
const JOINS = ico.E.map(([i, j]) => bow(unit3(mid3(ico.V[i], ico.V[j], 1 / 3)), unit3(mid3(ico.V[i], ico.V[j], 2 / 3)), 5));
const DIMPLES = (() => { const seen = new Map(), n = 6; for (const [a, b, c] of ico.F) for (let i = 0; i <= n; i++) for (let j = 0; j <= n - i; j++) { const p = unit3([0, 1, 2].map((k) => ico.V[a][k] * i + ico.V[b][k] * j + ico.V[c][k] * (n - i - j))); seen.set(p.map((v) => Math.round(v * 500)).join(), p); } return [...seen.values()]; })(); // 362 of them
const DOTS = range(1500, (i) => { const z = 1 - (2 * i + 1) / 1500, a = i * 2.39996, q = Math.sqrt(1 - z * z); return [q * Math.cos(a), q * Math.sin(a), z]; }), HAIR = range(620, (i) => { const p = DOTS[Math.floor(hash(i, 3) * 1500)], s = unit3([hash(i, 4) - 0.5, hash(i, 5) - 0.5, hash(i, 6) - 0.5]), q = add3(p, s, 0.05 + 0.05 * hash(i, 7)); return [p, unit3(q)]; });

const put = (M, p) => [M[0][0] * p[0] + M[0][1] * p[1] + M[0][2] * p[2], -(M[1][0] * p[0] + M[1][1] * p[1] + M[1][2] * p[2]), M[2][0] * p[0] + M[2][1] * p[1] + M[2][2] * p[2]];
const over = ([x, y, z]) => { if (z >= 0) return [x, y]; const k = 1.25 / (Math.hypot(x, y) || 1); return [x * k, y * k]; }; // points on the far side are pushed out past the rim
const quads = (pairs, M, open) => { const q = pairs.map((e) => e.map((p) => put(M, p))), out = []; for (let i = open ? 1 : 0; i < q.length; i++) { const a = q[(i || q.length) - 1], b = q[i]; if (a[0][2] > 0 || a[1][2] > 0 || b[0][2] > 0 || b[1][2] > 0) out.push([over(a[0]), over(a[1]), over(b[1]), over(b[0])]); } return out; };
const seen = (pts, M) => { const out = []; let run = []; for (const p of pts) { const q = put(M, p); if (q[2] > 0) run.push([q[0], q[1]]); else if (run.length) { out.push(run); run = []; } } if (run.length > 1) out.push(run); return out.filter((r) => r.length > 1); };
const patchOf = (pts, M) => { const q = pts.map((p) => put(M, p)); return q.some((p) => p[2] > 0) ? q.map(over) : null; };
const skins = {
  tennis(g, look, M, s) {
    g.circle([0, 0], 1, { fill: look.felt });
    if (s > 50) { const n = s > 130 ? HAIR.length : 240, f = [[], []]; for (let i = 0; i < n; i++) { const a = put(M, HAIR[i][0]), b = put(M, HAIR[i][1]); if (a[2] > 0.05 && b[2] > 0) f[i % 2].push([[a[0], a[1]], [b[0], b[1]]]); } g.line(f[0], { stroke: shade(look.felt, -0.34), width: 1, alpha: 0.42 }).line(f[1], { stroke: shade(look.felt, 0.6), width: 1, alpha: 0.6 }); }
    const q = quads([...FELT, FELT[0]], M, true); if (s > 24) g.poly(q, { fill: shade(look.felt, -0.4), stroke: shade(look.felt, -0.4), width: Math.min(4, s / 36), alpha: 0.6 }); g.poly(q, { fill: look.chalk, stroke: look.chalk, width: 0.5 });
  },
  soccer(g, look, M, s) {
    g.circle([0, 0], 1, { fill: look.chalk });
    const J = JOINS.flatMap((j) => seen(j, M)), P = PANELS.map((p) => patchOf(p, M)).filter(Boolean);
    if (s > 16) g.line(J, { stroke: shade(look.chalk, -0.52), thick: 0.026 }); if (s > 90) g.line(J.map((l) => l.map((p) => add(p, [0.014, 0.018]))), { stroke: shade(look.chalk, 0.7), thick: 0.012, alpha: 0.9 });
    for (const p of P) { g.poly(p, { fill: look.coal, stroke: shade(look.coal, -0.35), thick: 0.024 }); if (s > 60) { const c = p.reduce((a, b) => add(a, b), [0, 0]).map((v) => v / p.length); g.line([...p, p[0]].map((q) => [lerp(c[0], q[0], 0.9), lerp(c[1], q[1], 0.9)]), { stroke: shade(look.coal, 0.34), thick: 0.01, alpha: 0.7, dash: s > 150 ? [0.045, 0.03] : undefined, cap: "butt" }); } }
  },
  basketball(g, look, M, s) {
    const c = mix(look.clay, look.ash, 0.34); g.circle([0, 0], 1, { fill: c });
    if (s > 60) { const a = [], b = []; for (const d of DOTS) { const p = put(M, d); if (p[2] > 0.12) { a.push([[p[0] + 0.006, p[1] + 0.007], [p[0] + 0.007, p[1] + 0.008]]); b.push([[p[0] - 0.004, p[1] - 0.005], [p[0] - 0.003, p[1] - 0.004]]); } } g.line(a, { stroke: shade(c, -0.36), thick: 0.03, alpha: 0.8 }).line(b, { stroke: shade(c, 0.3), thick: 0.022, alpha: 0.75 }); }
    for (const r of RIBS) { const q = quads([...r, r[0]], M, true); if (q.length) g.poly(q, { fill: look.coal, stroke: look.coal, width: s > 40 ? 1 : 0.6 }); }
  },
  baseball(g, look, M, s) {
    g.circle([0, 0], 1, { fill: shade(look.chalk, 0.16) }); const q = quads([...HIDE, HIDE[0]], M, true); g.poly(q, { fill: shade(look.chalk, -0.5), stroke: shade(look.chalk, -0.5), width: 0.4 });
    if (s < 12) return void g.line(seen([...SEAM, SEAM[0]], M), { stroke: look.clay, thick: 0.12 });
    const n = STITCH.length, step = s < 40 ? 3 : 1, L = []; for (let i = 0; i < n; i += step) for (const k of [0, 1]) { const a = put(M, HOLES[i][k]), b = put(M, STITCH[(i + 1) % n][k]); if (a[2] > 0 && b[2] > 0) L.push([[a[0], a[1]], [b[0], b[1]]]); }
    if (s > 70) g.line(L.map((l) => l.map((p) => add(p, [0.012, 0.02]))), { stroke: shade(look.chalk, -0.45), thick: 0.026, alpha: 0.8 });
    g.line(L, { stroke: look.clay, thick: s < 40 ? 0.05 : 0.034 }); if (s > 130) g.line(L.map(([a, b]) => [add(a, [-0.004, -0.007]), add([lerp(a[0], b[0], 0.7), lerp(a[1], b[1], 0.7)], [-0.004, -0.007])]), { stroke: shade(look.clay, 0.5), thick: 0.008, alpha: 0.8 });
  },
  cricket(g, look, M, s) {
    const c = shade(look.clay, -0.4); g.circle([0, 0], 1, { fill: c }); g.poly(quads([...RIDGE, RIDGE[0]], M, true), { fill: shade(c, -0.4), stroke: shade(c, -0.4), width: 0.5 });
    BELT.forEach((b, i) => { const l = seen([...b, b[0]], M); if (l.length) g.line(l, { stroke: look.chalk, thick: 0.02, dash: s > 30 ? [0.05, 0.028] : undefined, dashAt: i * 0.03, cap: "butt" }); });
  },
  smooth(g, look) { g.circle([0, 0], 1, { fill: shade(look.chalk, 0.34) }); },
  golf(g, look, M, s) {
    g.circle([0, 0], 1, { fill: shade(look.chalk, 0.34) }); if (s < 14) return;
    const k = 0.079, dark = [], lit = []; for (const d of DIMPLES) { const p = put(M, d); if (p[2] < 0.06) continue; const rho = Math.hypot(p[0], p[1]) || 1, u = [p[0] / rho, p[1] / rho], n = perp(u), z = p[2], c = [p[0] * 0.997, p[1] * 0.997], at = (a, q) => add(add(c, u, q * z * Math.cos(a)), n, q * Math.sin(a)); dark.push(range(s > 60 ? 16 : 9, (i, m = s > 60 ? 16 : 9) => at((i / m) * TAU, k)));
      if (s > 60) { const a0 = Math.atan2(0.75 * n[1] + 0.6 * n[0], 0.75 * u[1] + 0.6 * u[0]); lit.push(range(8, (i) => at(a0 - 1.15 + (i / 7) * 2.3, k * 0.86))); } }
    g.poly(dark, { fill: shade(look.chalk, -0.13) }); if (lit.length) g.line(lit, { stroke: shade(look.chalk, 0.85), thick: 0.026 }).line(dark.map((r) => [...r, r[0]]), { stroke: shade(look.chalk, -0.42), thick: 0.007, alpha: 0.6 });
  },
};
const GLOSS = { golf: 0.95, smooth: 1, cricket: 0.75, soccer: 0.5, baseball: 0.3, basketball: 0.24, tennis: 0 };
/** Any ball at any size. at: center, r: radius, kind: a name in BALLS, turn: a matrix from spun().
 *  kind can also be a list of slices, [["tennis", 0.4], ["golf", 0.6]], cut from pole to pole like an orange: one ball halfway between two games. EVERY is all six.
 *  squash: 0 to 0.5 flattens it against a surface that touches it at `down` (radians, down the page by default). pitch: how many degrees from above you are looking (the pitch of your space), so that a ball squashed on the ground shows a round flat side. ghost: 0 to 1 fades it into the page. */
export function ball(g, look, { at, r, kind = "soccer", turn = REST, squash = 0, down = Math.PI / 2, pitch = 0, ghost = 0, alpha: a = 1, edge = look.edge }) {
  if (ghost) look = faded(look, ghost);
  const s = r / g.px, lean = down - Math.PI / 2, M = lean ? spun([0, 0, 1], lean, turn) : turn, rx = 1 + 0.34 * squash, fat = 1 - 0.72 * squash, mid = 2 * (1 - squash) - fat, up = Math.cos(rad(pitch)), dip = Math.sin(rad(pitch)), above = pitch && squash > 0.002; // seen from the side it is an oval cut flat; from above, the flat side is a disk
  const ry = above ? Math.hypot(fat * up, rx * dip) : fat, cy = above ? (1 - mid) * up : 1 - mid, sides = s > 60 ? 96 : 40;
  const rim = above ? hull(range(25, (i) => { const z = 2 * (1 - squash) * (1 - Math.cos((i / 24) * Math.PI)) / 2, q = rx * Math.sqrt(Math.max(0, 1 - ((z - mid) / fat) ** 2)); return range(48, (k) => [q * Math.cos((k / 48) * TAU), (1 - z) * up + q * dip * Math.sin((k / 48) * TAU), 0]); }).flat(), 1) : range(sides, (i) => [rx * Math.cos((i / sides) * TAU), Math.min(1, cy + ry * Math.sin((i / sides) * TAU))]);
  const list = typeof kind === "string" ? [[kind, 1]] : kind.filter((k) => k[1] > 0.001), sum = list.reduce((t, k) => t + k[1], 0);
  return g.with({ at, rot: lean, scale: r, alpha: a }, () => {
    if (s > 3) g.with({ clip: rim }, () => g.with({ at: [0, cy], scale: [rx, ry] }, () => {
      if (list.length === 1 || s < 7) skins[list[0][0]](g, look, M, s); else {
        const pole = (l) => range(25, (i) => { const c = (i / 24) * Math.PI; return [Math.sin(c) * Math.cos(l), Math.sin(c) * Math.sin(l), Math.cos(c)]; }), cuts = []; let l = 0;
        for (const [k, share] of list) { const w = (share / sum) * TAU, n = Math.max(1, Math.ceil(w / 0.3)), z = range(n, (i) => { const p = pole(l + (w * i) / n), q = pole(l + (w * (i + 1)) / n); return quads(p.map((v, j) => [v, q[j]]), M, true); }).flat().map(windUp); if (z.length) g.with({ clip: z }, () => skins[k](g, look, M, s)); cuts.push(pole(l)); l += w; }
        g.line(cuts.flatMap((c) => seen(c, M)), { stroke: look.edge, width: s > 80 ? 1.8 : 1, cap: "butt" });
      }
    }));
    else g.poly(rim, { fill: { tennis: look.felt, basketball: look.clay, cricket: look.clay }[list[0][0]] ?? look.chalk });
    const gloss = list.length > 1 ? 0.45 : GLOSS[list[0][0]], c = [0, cy];
    if (s > 3) {
      const L = LIT(look), D = look.shadow; g.poly(rim, { fill: g.radial(c, 1.04, [[0, alpha(L, 0.24)], [0.16, alpha(L, 0.15)], [0.32, alpha(L, 0.05)], [0.44, alpha(L, 0)], [0.44, alpha(D, 0)], [0.58, alpha(D, 0.055)], [0.72, alpha(D, 0.17)], [0.86, alpha(D, 0.36)], [1, alpha(D, 0.64)]], [-0.34, cy - 0.41]) }); // light and shade in one coat
      if (gloss && s > 12) g.with({ at: [-0.42, cy - 0.5], rot: -0.72, scale: [0.26, 0.15] }, () => g.circle([0, 0], 1, { fill: g.radial([0, 0], 1, [[0, alpha(LIT(look), gloss)], [0.45, alpha(LIT(look), gloss * 0.6)], [1, alpha(LIT(look), 0)]]) }));
    }
    const fuzzy = list.length === 1 && list[0][0] === "tennis" && s > 40;
    if (fuzzy) g.line(range(300, (i) => { const q = rim[Math.floor((i / 300) * rim.length)], p = rim[(Math.floor((i / 300) * rim.length) + 1) % rim.length], m = mid3([...q, 0], [...p, 0], hash(i, 2)), u = unit([m[0], m[1] - cy]); return [[m[0], m[1]], add(add([m[0], m[1]], u, 0.012 + 0.016 * hash(i, 9)), perp(u), 0.034 * (hash(i, 8) - 0.5))]; }).filter((l) => l[0][1] < 0.98 || !squash), { stroke: mix(look.felt, look.edge, 0.25), width: 1.1, alpha: 0.9 });
    if (edge) g.poly(rim, { stroke: fuzzy ? shade(look.felt, -0.5) : edge, width: s > 90 ? 1.6 : s > 14 ? 1.15 : 0.8 });
  });
}
const windUp = (r) => { let a = 0; for (let k = 0; k < r.length; k++) { const p = r[k], q = r[(k + 1) % r.length]; a += p[0] * q[1] - q[0] * p[1]; } return a > 0 ? r : [...r].reverse(); };
export const EVERY = KINDS.map((k) => [k, 1]);
const pale = new Map();
/** The palette with every material mixed into the page by k: use it for earlier or later moments of the same thing. */
export function faded(look, k, into = look.ground) { const key = `${into}${Math.round(k * 40)}`; if (!pale.has(key)) pale.set(key, { ...look, ...Object.fromEntries(["edge", "turf", "chalk", "clay", "felt", "ash", "steel", "air", "skin", "coal"].map((n) => [n, mix(look[n], into, k)])) }); return pale.get(key); }

// ================================================================ how balls move
/** Fly a ball through real air until it is back down to z = its own radius (or `until(p, v)` says so). Everything is 3D: from, v (cm/s) and spin (radians/s about x, y, z).
 *  For a ball going along +x: spin [0, -60, 0] is backspin and lifts it, [0, 60, 0] is topspin, [0, 0, 60] bends it toward +y. air: 0 to 1. r: the radius it is drawn with, if not its own.
 *  Returns { pts: [{ t, p, v }], at(t), T: how long it flew, end: { p, v } }. The sideways push follows Sawicki, Hubbard and Stronge (2003), measured on baseballs. */
export function fly({ kind = "soccer", from, v, spin = [0, 0, 0], air = 1, r, until, max = 12, dt = 1 / 240 }) {
  const B = BALLS[kind], A = (Math.PI * B.r * B.r) / 1e4, k = (0.5 * 1.2 * A * air) / (B.m / 1000) / 100, w = len3(spin), floor = r ?? B.r, axis = w ? spin.map((x) => x / w) : [0, 0, 1];
  const push = (u) => { const s = len3(u) || 1e-6, S = (B.r * w) / s, cl = w ? Math.min(0.6, S < 0.1 ? 1.5 * S : 0.09 + 0.6 * S) : 0, m = cross(axis, u); return [0, 1, 2].map((i) => -k * B.cd * s * u[i] + k * cl * s * m[i] - (i === 2 ? G : 0)); };
  const pts = [{ t: 0, p: from, v }]; let p = from, u = v, t = 0;
  while (t < max) { const a = push(u), h = add3(u, a, dt / 2), b = push(h), n = add3(u, b, dt), q = add3(p, h, dt); t += dt; if (until ? until(q, n) : q[2] <= floor && n[2] < 0) { const f = until ? 1 : clamp((p[2] - floor) / (p[2] - q[2] || 1)); pts.push({ t: t - dt + dt * f, p: mid3(p, q, f), v: n }); break; } pts.push({ t, p: q, v: n }); p = q; u = n; }
  const T = pts.at(-1).t; return { pts, T, end: pts.at(-1), at: (x) => { x = clamp(x, 0, T); const i = Math.min(pts.length - 2, Math.floor(x / dt)), a = pts[i], b = pts[i + 1]; return mid3(a.p, b.p, clamp((x - a.t) / (b.t - a.t || 1))); } };
}
/** The throw that gets from one point to another in T seconds, through the air. Same options as fly(). */
export function aim(to, T, o) { let v = [0, 1, 2].map((i) => (to[i] - o.from[i]) / T + (i === 2 ? (G * T) / 2 : 0)); for (let i = 0; i < 12; i++) { const e = fly({ ...o, v, until: null, max: T, r: -1e6 }).at(T); v = add3(v, [0, 1, 2].map((k) => (to[k] - e[k]) / T)); } return v; }
/** A bounce on level ground: the new { v, spin }. The ground grips the ball, so speed along the ground and spin are traded for each other. grip: how rough the ground is (0.6 is usual). */
export function bounce(v, spin = [0, 0, 0], { kind = "tennis", e = BALLS[kind].e, grip = 0.6, r = BALLS[kind].r } = {}) {
  const b = BALLS[kind].hollow ? 2 / 3 : 2 / 5, slip = add3([v[0], v[1], 0], cross(spin, [0, 0, -r])), s = Math.hypot(slip[0], slip[1]) || 1e-9, j = Math.min(grip * (1 + e) * Math.abs(v[2]), s / (1 + 1 / b)), d = [(-slip[0] / s) * j, (-slip[1] / s) * j, 0];
  return { v: [v[0] + d[0], v[1] + d[1], -v[2] * e], spin: add3(spin, cross([0, 0, -r], d), 1 / (b * r * r)) };
}
/** The path a ball has drawn: chalk dashes, each lasting the same time, so long dashes mean fast. map: from a 3D point to the page (w.p, or ([x, y, z]) => [x, -z]).
 *  from, to: seconds. every: seconds from one dash to the next. thick: in cm. fade: the oldest dashes thin out to this. thread: 0 to 1, a hairline that joins the dashes. */
export function trail(g, look, map, flight, { from = 0, to = flight.T, every = 0.05, on: share = 0.56, thick = 2.4, color = look.chalk, alpha: a = 1, fade = 1, shift = 0, thread = 0 } = {}) {
  if (thread && to > from) g.line(range(61, (i) => map(flight.at(lerp(from, to, i / 60)))), { stroke: color, width: 1.1, alpha: a * thread, cap: "butt" });
  const first = Math.ceil((from - every * share) / every - shift), last = Math.floor(to / every - shift);
  for (let i = first; i <= last; i++) { const t0 = Math.max(from, (i + shift) * every), t1 = Math.min(to, (i + shift + share) * every); if (t1 - t0 < every * 0.04) continue; const n = 4; g.line(range(n + 1, (k) => map(flight.at(lerp(t0, t1, k / n)))), { stroke: color, thick, alpha: a * lerp(fade, 1, clamp((t0 - from) / (to - from || 1))) }); }
  return g;
}

// ---- Air passing a ball. The front half is the exact flow around a sphere. Behind it the air lets go and leaves a wake.
const LINES = [0.1, 0.36, 0.66, 1, 1.4, 1.85, 2.35], U = range(121, (i) => lerp(-4.2, 9, i / 120)), POT = LINES.map((b) => U.map((x) => { let lo = Math.sqrt(Math.max(0, 1 - x * x)), hi = 6; for (let i = 0; i < 26; i++) { const y = (lo + hi) / 2; y * y * (1 - 1 / Math.max(1, x * x + y * y) ** 1.5) < b * b ? (lo = y) : (hi = y); } return (lo + hi) / 2; }));
const BULGE = LINES.map((b, i) => POT[i][Math.round((4.2 / 13.2) * 120)] ** 2 - b * b); // how much room each line has made for the ball by the time it is beside it
/** Lines of air in units of the ball's radius: x downstream, y across. grip: how far around the ball the air holds on, in degrees from the front (80 on a smooth ball, 110 on a rough or dimpled one).
 *  spin: -1 to 1. At +1 the side at +y turns with the air, holds it longer and throws it toward -y, so the ball is pushed toward +y. A raised seam can lean the wake the same way on a ball that is not spinning: use spin for that too. Returns { lines: [{ side, b, pts }], wake: outline, lean }. */
export function airLines({ grip = 95, spin = 0 } = {}) {
  const lean = -0.27 * spin, drift = (x, b) => lean * (x > -1.2 ? ((x + 1.2) ** 2 / (x + 1.2 + 1.6)) : 0) / (1 + (b / 5) ** 2);
  const wide = (x, side) => { const g0 = rad(clamp(grip + 24 * spin * side, 62, 140)), xs = -Math.cos(g0), ys = Math.sin(g0); return x < xs ? Math.sqrt(Math.max(0, 1 - x * x)) : ys + (Math.cos(g0) / ys) * 0.5 * (1 - Math.exp(-(x - xs) / 0.5)) + 0.022 * (x - xs); };
  const lines = [1, -1].flatMap((side) => LINES.map((b, i) => ({ side, b, pts: U.map((x, k) => { const y = Math.max(POT[i][k], x > -0.3 ? Math.sqrt(b * b + BULGE[i] * wide(x, side) ** 2) : 0); return [x, side * y + drift(x, b)]; }) })));
  const edge = (side) => U.filter((x) => x > -Math.cos(rad(grip + 24 * spin * side)) + 0.02).map((x) => [x, side * wide(x, side) + drift(x, 0)]);
  return { lines, wake: [...edge(1), ...edge(-1).reverse()], lean };
}
/** Draw that air around a ball at `at` with radius r, streaming toward `dir` (radians on the page). t: the clock, for movement. map: replace the page with any plane, (x, y) in radii to a page point.
 *  part: "far" (the +y half), "near" (the -y half) or both. grip and spin as in airLines(). swirl: 0 to 1, the eddies in the wake. */
export function air(g, look, { at = [0, 0], r = 1, dir = 0, t = 0, grip, spin, swirl = 1, map, part, alpha: a = 1, color = look.air, reach = 9, thick = 0.045 }) {
  const c = Math.cos(dir), s = Math.sin(dir), m = map ?? ((x, y) => [at[0] + r * (x * c + y * s), at[1] + r * (x * s - y * c)]), F = airLines({ grip, spin }), own = (side) => !part || (part === "far") === side > 0, ink = g.linear(m(-4.2, 0), m(reach, 0), [[0, alpha(color, 0)], [0.16, color], [0.7, color], [1, alpha(color, 0)]]);
  if (swirl && a > 0.02) { const n = 7, L = []; for (let i = 0; i < n; i++) { const u = ((i + 0.62 * t) / n) % 1, side = i % 2 ? 1 : -1; if (!own(side)) continue; const x = 1.25 + u * (reach - 2.4), q = [x, side * 0.42 + F.lean * ((x + 1.2) ** 2 / (x + 2.8))], R = 0.3 + 0.26 * u; L.push([range(26, (k) => { const f = k / 25, w = side * (f * 9.5 - t * 1.6 + i); return m(q[0] + R * f * Math.cos(w), q[1] + R * f * Math.sin(w)); }), Math.min(1, u * 5) * (1 - u)]); } for (const [l, k] of L) g.line(l, { stroke: color, thick: thick * r * 0.8, alpha: 0.75 * a * swirl * k }); }
  for (const l of F.lines) { if (!own(l.side)) continue; const pts = l.pts.filter((p) => p[0] <= reach).map((p) => m(p[0], p[1])), soft = 1 - 0.55 * (l.b / 2.35); g.line(pts, { stroke: ink, thick: thick * r * 0.55, alpha: a * soft * 0.42, cap: "butt" }).line(pts, { stroke: ink, thick: thick * r, alpha: a * soft, dash: [r * 0.75, r * 0.95], dashAt: -r * (2.1 * t + l.b * 1.7 + (l.side > 0 ? 0.6 : 0)) }); }
  return g;
}

// ================================================================ people
// A body is a pose (joint angles) turned into points in space, with its real center of mass. Then athlete() draws flesh and cloth on it.
const LONG = { shank: 42, thigh: 43, ankle: 7, hip: 8.6, trunk: [15, 17, 16], shoulder: 16.5, upper: 28.5, fore: 25.5 };
/** Every number in a pose is in degrees. lean: trunk forward. side: trunk to its left. twist: shoulders to the left. arch: trunk bent backward (minus curls it forward). nod, look: head down, head to the left.
 *  armL, armR: [forward, out to the side, elbow, turn]. 90 forward is level, 180 is overhead. turn swings the forearm inward. legL, legR: [forward, out, knee, turn]. toeL, toeR: 0 flat on level ground, 0.25 square to the shin, 1 pointed. gripL, gripR: 0 open hand to 1 fist. */
export const POSES = {
  stand: { armL: [4, 9, 12, 0], armR: [4, 9, 12, 0], legL: [0, 3, 0, 0], legR: [0, 3, 0, 0] },
  run: { lean: 12, twist: 14, armL: [-48, 8, 88, 12], armR: [42, 6, 96, 20], legL: [62, 2, 78, 0], legR: [-24, 2, 16, 0], toeR: 0.7, toeL: 0.1, gripL: 0.7, gripR: 0.7 },
  kick: { lean: -14, side: 14, twist: 22, nod: 22, armL: [52, 62, 24, 10], armR: [-44, 40, 26, 0], legR: [66, 4, 12, 0], legL: [-9, 5, 14, 0], toeR: 0.85, toeL: 0, gripL: 0.2, gripR: 0.3 },
  bat: { lean: 14, side: -6, twist: 46, nod: 8, look: 40, armL: [84, 4, 12, 0], armR: [70, -26, 42, 34], legL: [24, 14, 8, 0], legR: [-22, 16, 40, 0], toeR: 0.6, gripL: 1, gripR: 1 },
  // the Fosbury flop, for a jumper crossing head first with the back to the bar. Tumble these with turn: [["y", degrees]].
  takeoff: { lean: -4, twist: -12, nod: -8, armL: [128, 14, 44, 0], armR: [140, 12, 36, 0], legL: [0, 2, 4, 0], legR: [78, -4, 98, 0], toeL: 1, toeR: 0.5 },
  rise: { lean: 0, arch: 18, nod: -14, armL: [30, 14, 30, 0], armR: [110, 20, 24, 0], legL: [4, 4, 34, 0], legR: [22, 4, 62, 0], toeL: 0.9, toeR: 0.9 },
  arch: { lean: 0, arch: 62, nod: -34, armL: [-10, 22, 12, 0], armR: [-4, 26, 14, 0], legL: [-30, 13, 64, 0], legR: [-26, 13, 60, 0], toeL: 0.9, toeR: 0.9 },
  clear: { lean: 14, arch: -26, nod: 38, armL: [30, 34, 14, 0], armR: [34, 36, 14, 0], legL: [76, 8, 14, 0], legR: [82, 8, 10, 0], toeL: 0.6, toeR: 0.6 },
  // skating: the same turn with everything far out, then drawn in
  wide: { lean: 0, nod: -4, armL: [22, 82, 6, 0], armR: [22, 82, 6, 0], legL: [0, 1, 3, 0], legR: [34, 46, 10, 0], toeR: 0.8, gripL: 0.1, gripR: 0.1 },
  tight: { lean: 0, nod: 6, armL: [34, 8, 118, 76], armR: [30, 8, 112, 80], legL: [0, 0, 2, 0], legR: [7, -5, 13, 0], toeR: 0.8, gripL: 0.6, gripR: 0.6 },
  // a swing: the ropes are held at shoulder height
  swingStand: { lean: 3, armL: [62, 18, 96, -18], armR: [62, 18, 96, -18], legL: [2, 2, 4, 0], legR: [2, 2, 4, 0], gripL: 1, gripR: 1 },
  swingSquat: { lean: 24, arch: -14, nod: -12, armL: [104, 12, 52, -10], armR: [104, 12, 52, -10], legL: [96, 6, 122, 0], legR: [96, 6, 122, 0], gripL: 1, gripR: 1 },
  swingSit: { lean: -8, nod: 8, armL: [52, 16, 92, -14], armR: [52, 16, 92, -14], legL: [84, 3, 60, 0], legR: [84, 3, 60, 0], toeL: 0.3, toeR: 0.3, gripL: 1, gripR: 1 },
};
const HOLD = { lean: 0, side: 0, twist: 0, arch: 0, nod: 0, look: 0, armL: [4, 9, 12, 0], armR: [4, 9, 12, 0], legL: [0, 3, 0, 0], legR: [0, 3, 0, 0], toeL: 0, toeR: 0, gripL: 0.35, gripR: 0.35 };
/** A pose between two others. blend(POSES.wide, POSES.tight, 0.5) */
export const blend = (a, b, t) => Object.fromEntries(Object.keys(HOLD).map((k) => { const p = a[k] ?? HOLD[k], q = b[k] ?? HOLD[k]; return [k, Array.isArray(p) ? p.map((v, i) => lerp(v, q[i], t)) : lerp(p, q, t)]; }));
// the middle joint of a two-part limb from a to c, bent toward `hint`
const elbow = (a, c, l1, l2, hint) => { const v = add3(c, a, -1), D = Math.min(l1 + l2 - 0.2, len3(v)), u = unit3(v), x = (l1 * l1 - l2 * l2 + D * D) / (2 * D), side = add3(hint, u, -dot3(hint, u)); return add3(add3(a, u, x), unit3(side), Math.sqrt(Math.max(0, l1 * l1 - x * x))); };
/** Work out where a body is. Standing it is 172 cm tall.
 *  at: a point in space. anchor: what sits on that point: "ground" (lowest foot, hips above it), "com" (center of mass), "hip", "footL", "footR", "handL", "handR". face: which way it looks, degrees, 0 is +x. turn: tumbles it first, such as [["y", -80]] onto its back.
 *  hands: { L, R } and feet: { L, R }: points in space to hold on to or stand on. The arm or leg bends to get there, as far as it can reach.
 *  Returns { J: joints, com: center of mass }. Shares of weight are the standard ones from Winter's biomechanics tables. */
export function body(pose = {}, { at = [0, 0, 0], anchor = "ground", face = 0, turn = [], hands = {}, feet = {} } = {}) {
  const q = { ...HOLD, ...pose }, X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], J = { hip: [0, 0, 0] };
  const up = (k) => { const a = (v) => about(about(v, Y, q.lean - q.arch * k), X, -q.side * k); return a; };
  J.waist = add3(J.hip, up(0.15)(Z), LONG.trunk[0]); J.ribs = add3(J.waist, up(0.6)(Z), LONG.trunk[1]); J.neck = add3(J.ribs, up(1)(Z), LONG.trunk[2]);
  const u = up(1)(Z), f = about(up(1)(X), u, q.twist), l = cross(u, f), ribF = up(0.6)(X), hipF = X;
  const uh = about(about(u, l, q.nod), f, 0), fh = about(about(f, l, q.nod), uh, q.look), lh = cross(uh, fh), un = about(u, l, q.nod * 0.4);
  J.nape = add3(J.neck, un, 7); J.skull = add3(add3(J.nape, uh, 9.5), fh, 1.6);
  const F = { chestF: f, chestL: l, chestU: u, ribF, hipF, uh, fh, lh };
  for (const [s, k] of [["L", 1], ["R", -1]]) {
    const [fw, out, bend, tw] = q["arm" + s], go = (v) => about(about(v, f, k * out), l, -fw), d = go(u.map((v) => -v)), h = about(go(l), d, k * tw), S = add3(add3(add3(J.neck, u, -4.5), l, k * LONG.shoulder), u, 5 * Math.max(0, dot3(d, u)));
    const E = add3(S, d, LONG.upper), e = about(d, h, -bend), W = add3(E, e, LONG.fore), grip = q["grip" + s];
    Object.assign(J, { ["shoulder" + s]: S, ["elbow" + s]: E, ["wrist" + s]: W, ["hand" + s]: add3(W, about(e, h, -12 * grip), 8.5 - 2 * grip) }); F["palm" + s] = about(e, h, -90); F["fore" + s] = e; F["hinge" + s] = h;
    const [lf, lo, lb, lt] = q["leg" + s], gl = (v) => about(about(v, X, k * lo), Y, -lf), dl = gl([0, 0, -1]), hl = about(gl(Y), dl, k * lt), H = add3(J.hip, Y, k * LONG.hip), K = add3(H, dl, LONG.thigh), sh = about(dl, hl, lb), A = add3(K, sh, LONG.shank), toe = q["toe" + s], level = unit3([hl[1], -hl[0], 0]), ft = unit3(mid3(level, about(sh, hl, -(90 - 62 * toe)), Math.min(1, toe * 4))), dn = about(ft, hl, 90);
    Object.assign(J, { ["hip" + s]: H, ["knee" + s]: K, ["ankle" + s]: A, ["heel" + s]: add3(add3(A, ft, -4.4), dn, 4), ["ball" + s]: add3(add3(A, ft, 11), dn, 4.6), ["toe" + s]: add3(add3(A, ft, 17), dn, 5) }); F["front" + s] = about(dl, hl, -90); F["back" + s] = about(sh, hl, 90); F["sole" + s] = dn;
  }
  const R = (v) => about(turned(v, turn), Z, face), P = Object.fromEntries(Object.entries(J).map(([k, v]) => [k, R(v)])), D = Object.fromEntries(Object.entries(F).map(([k, v]) => [k, R(v)]));
  const weigh = () => [[mid3(P.neck, P.skull, 0.8), 0.081], [mid3(P.hip, P.ribs, 0.78), 0.497], ...["L", "R"].flatMap((s) => [[mid3(P["shoulder" + s], P["elbow" + s], 0.436), 0.028], [mid3(P["elbow" + s], P["wrist" + s], 0.43), 0.016], [P["hand" + s], 0.006], [mid3(P["hip" + s], P["knee" + s], 0.433), 0.1], [mid3(P["knee" + s], P["ankle" + s], 0.433), 0.0465], [mid3(P["ankle" + s], P["toe" + s], 0.45), 0.0145]])], center = (l) => l.reduce((c, [p, m]) => add3(c, p, m), [0, 0, 0]);
  const com = center(weigh()), sole = Math.min(...["heelL", "ballL", "toeL", "heelR", "ballR", "toeR"].map((k) => P[k][2])) - 3.2;
  const base = anchor === "com" ? com : anchor === "ground" ? [P.hip[0], P.hip[1], sole] : P[{ footL: "ballL", footR: "ballR" }[anchor] ?? anchor] ?? P.hip, shift = [0, 1, 2].map((i) => at[i] - base[i]);
  for (const k in P) P[k] = add3(P[k], shift);
  for (const s of ["L", "R"]) {
    if (hands[s]) { const S = P["shoulder" + s], T = hands[s], W = add3(T, unit3(add3(T, S, -1)), -7.5), E = elbow(S, W, LONG.upper, LONG.fore, add3(P["elbow" + s], S, -1)), w2 = add3(E, unit3(add3(W, E, -1)), LONG.fore), d = unit3(add3(E, S, -1)), e = unit3(add3(w2, E, -1)), h = unit3(cross(e, d)); P["elbow" + s] = E; P["wrist" + s] = w2; P["hand" + s] = add3(w2, unit3(add3(T, w2, -1)), Math.min(8, len3(add3(T, w2, -1)))); D["fore" + s] = e; if (len3(cross(e, d)) > 0.02) { D["hinge" + s] = h; D["palm" + s] = about(e, h, -90); } }
    if (feet[s]) { const H = P["hip" + s], A = add3(feet[s], [0, 0, 1], LONG.ankle + 0.8), K = elbow(H, A, LONG.thigh, LONG.shank, add3(P["knee" + s], H, -1)), a = add3(K, unit3(add3(A, K, -1)), LONG.shank), m = add3(a, P["ankle" + s], -1), d = unit3(add3(K, H, -1)), e = unit3(add3(a, K, -1)), x = cross(d, e); P["knee" + s] = K; for (const k of ["ankle", "heel", "ball", "toe"]) P[k + s] = add3(P[k + s], m); if (len3(x) > 0.02) { D["front" + s] = about(d, x, -90); D["back" + s] = about(e, x, 90); } }
  }
  const parts = weigh();
  return { J: P, D, com: center(parts), parts, grip: { L: q.gripL, R: q.gripR } };
}
/** How hard a body is to spin about an upright line through its center of mass, in kg m2. The same push turns it slower when this is bigger: turns per second go as 1 / inertia. kg: its weight. extra: [[point, kg], ...] for things it holds. */
export const inertia = (b, { kg = 60, extra = [], about: c = b.com } = {}) => { const far = (p) => ((p[0] - c[0]) ** 2 + (p[1] - c[1]) ** 2) / 1e4; return b.parts.reduce((t, [p, m], i) => t + kg * m * (far(p) + ([0.007, 0.015][i] ?? 0.004)), 0) + extra.reduce((t, [p, m]) => t + m * far(p), 0); };

const hull = (cs, n) => { const pts = []; for (const [x, y, r] of cs) for (let i = 0; i < n; i++) { const a = (i / n) * TAU; pts.push([x + r * Math.cos(a), y + r * Math.sin(a)]); } pts.sort((a, b) => a[0] - b[0] || a[1] - b[1]); const half = (list) => { const h = []; for (const p of list) { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (p[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (p[0] - h.at(-2)[0]) <= 0) h.pop(); h.push(p); } h.pop(); return h; }; return [...half(pts), ...half(pts.reverse())]; };
const links = (list) => list.slice(1).map((c, i) => [list[i], c]), limb = (list, n = 3) => links(through(list.map(([p, r]) => [...p, r]), n).map((q) => [q.slice(0, 3), q[3]])); // limb() rounds the corners
/** What a person wears. Pass any of these to athlete(). hair: "short", "bun" or "tail". cap, sock and glove: a color, or left out. skates: true. sleeve and leg: how far down each limb the cloth reaches, 0 to 1. */
export const KIT = { top: "clay", bottom: "chalk", band: "chalk", shoe: "chalk", sock: null, glove: null, skin: "skin", hair: "short", locks: "coal", sleeve: 0.42, leg: 0.36 };
function flesh(b, kit, look, fine = 3) {
  const { J, D } = b, c = (k) => look[kit[k]] ?? kit[k], skin = c("skin"), out = [], at = (p, ...m) => m.reduce((a, [d, k]) => add3(a, d, k), p);
  for (const s of ["L", "R"]) {
    const S = J["shoulder" + s], E = J["elbow" + s], W = J["wrist" + s], H = J["hand" + s], fore = D["fore" + s], palm = D["palm" + s], hinge = D["hinge" + s], g = b.grip[s], thumb = s === "L" ? -1 : 1;
    const tip = at(H, [about(fore, hinge, -50 * g), 5.6], [about(fore, hinge, -125 * g), 4.6 - 1.5 * g]), arm = [[S, 5.7], [mid3(S, E, 0.35), 5.3], [mid3(S, E, 0.75), 4.3], [E, 3.8], [at(mid3(E, W, 0.24), [palm, 0.5]), 4.2], [mid3(E, W, 0.62), 3.3], [W, 2.5]];
    const hand = [[[W, 2.4], [H, 3.5]], [[H, 3.4], [at(H, [about(fore, hinge, -50 * g), 5.6]), 2.5]], [[at(H, [about(fore, hinge, -50 * g), 5.6]), 2.5], [tip, 1.7]], [[at(H, [hinge, thumb * 1.6]), 1.8], [at(H, [hinge, thumb * 4], [fore, 3], [palm, 1.5 + 2 * g]), 1.3]]];
    const cuff = mid3(S, E, kit.sleeve), pieces = [{ c: skin, h: [...limb(arm, fine), ...(kit.glove ? [] : hand)] }]; if (kit.glove) pieces.push({ c: c("glove"), h: [[[mid3(E, W, 0.7), 3.8], [W, 3.3]], ...hand.map((q) => q.map(([p, r]) => [p, r + 0.5]))], cut: [mid3(E, W, 0.84), H] }); if (kit.sleeve > 0) pieces.push({ c: c("top"), skip: "yoke", tone: [0.84, -0.18, -0.22], h: links([[S, 6.7], [mid3(S, E, 0.35), 6.4], [mid3(S, E, Math.max(0.5, kit.sleeve + 0.1)), 6], ...(kit.sleeve > 0.6 ? [[E, 4.7], [mid3(E, W, 0.3), 4.9], [W, 3.2]] : [])]), cut: kit.sleeve > 0.6 ? [mid3(E, W, 0.94), E] : [cuff, S] });
    out.push({ key: "arm" + s, p: mid3(mid3(S, E), H, 0.4), pieces });
    const P = J["hip" + s], K = J["knee" + s], A = J["ankle" + s], fr = D["front" + s], bk = D["back" + s], leg = [[P, 9], [at(mid3(P, K, 0.35), [fr, 1.2]), 8.4], [mid3(P, K, 0.8), 6.3], [at(K, [fr, 0.6]), 5.7], [at(mid3(K, A, 0.28), [bk, 1.8]), 5.6], [at(mid3(K, A, 0.62), [bk, 0.7]), 4.2], [A, 3.2]];
    const heel = J["heel" + s], bal = J["ball" + s], toe = J["toe" + s], foot = [[[A, 3.7], [heel, 3.3]], [[A, 3.7], [bal, 3.1]], [[heel, 3.3], [bal, 3.1]], [[bal, 3.1], [toe, 2.3]]], hem = mid3(P, K, kit.leg), pc = [{ c: skin, h: limb(leg, fine) }];
    if (kit.sock) pc.push({ c: c("sock"), h: links([[at(mid3(K, A, 0.28), [bk, 1.8]), 6], [at(mid3(K, A, 0.62), [bk, 0.7]), 4.7], [A, 3.9]]), cut: [mid3(K, A, 0.3), A] });
    pc.push({ c: c("shoe"), h: kit.skates ? [...foot, [[A, 3.8], [mid3(A, K, 0.26), 4.5]]] : foot, sole: [heel, bal, toe, D["sole" + s]], skate: kit.skates });
    if (kit.leg > 0) pc.push({ c: c("bottom"), skip: "seat", tone: [0.84, -0.18, -0.26], h: links([[P, 9.8], [at(mid3(P, K, 0.35), [fr, 1.2]), kit.leg > 0.7 ? 9 : 10.2], [mid3(P, K, Math.max(0.42, Math.min(0.8, kit.leg + 0.08))), kit.leg > 0.7 ? 7 : 10], ...(kit.leg > 0.7 ? [[K, 6.4], [at(mid3(K, A, 0.28), [bk, 1.8]), 6.2], [A, 4.2]] : [])]), cut: kit.leg > 0.7 ? [mid3(K, A, 0.93), K] : [hem, P] });
    out.push({ key: "leg" + s, p: mid3(P, K, 1.1), pieces: pc });
  }
  const lr = (p, d, k, r) => [[at(p, [d, k]), r], [at(p, [d, -k]), r]], side = mid3(J.shoulderL, J.shoulderR), across = unit3([0, 1, 2].map((i) => J.shoulderL[i] - J.shoulderR[i])), hx = unit3([0, 1, 2].map((i) => J.hipL[i] - J.hipR[i])), wx = unit3(add3(across, hx));
  const hipC = at(J.hip, [D.hipF, -1.6]), w0 = lr(J.waist, wx, 6, 8.3), r0 = lr(at(J.ribs, [D.ribF, 1]), across, 8.4, 9.1), s0 = lr(at(side, [D.chestF, 0.4]), across, 12, 6.3), n0 = [[J.neck, 5.4]];
  const seat = [...lr(hipC, hx, 7.4, 9.7), ...lr(J.waist, wx, 5.9, 8.5)], yoke = [...s0, ...n0]; out.hide = { yoke: [yoke], seat: [seat], legs: out.filter((p) => p.key.startsWith("leg")).map((p) => p.pieces.at(-1).h).flat() };
  out.push({ key: "trunk", p: J.ribs, pieces: [{ c: skin, h: [[[at(J.neck, [D.chestU, -3]), 5], [J.nape, 4.7]], [[J.nape, 4.7], [at(J.nape, [D.uh, 6]), 5]]] }, { c: c("top"), h: [[...w0, ...r0], [...r0, ...s0], [...s0, ...n0]], band: kit.band && [mid3(J.waist, J.ribs, 0.98), J.waist, c("band")] }, { c: c("bottom"), h: [seat], skip: kit.leg > 0 && "legs", tone: [0.88, -0.12, 0.2], cut: [mid3(J.hip, J.waist, 0.8), J.hip] }] });
  const K = J.skull, face = [[[at(K, [D.fh, 1.6], [D.uh, -0.6]), 8.3], [at(K, [D.fh, 4.6], [D.uh, -7.8]), 4.5]], [[at(K, [D.fh, 8.7], [D.uh, -0.6]), 1.4], [at(K, [D.fh, 9.9], [D.uh, -3]), 1.25]], [[at(K, [D.fh, 1], [D.uh, -6]), 5.4], [at(K, [D.fh, 4.6], [D.uh, -7.8]), 4.5]]];
  const locks = c("locks"), hair = [[[at(K, [D.uh, 1.9], [D.fh, -1.4]), 9.1], kit.hair === "short" ? [at(K, [D.uh, -4.6], [D.fh, -4]), 5.9] : [at(K, [D.uh, -2.4], [D.fh, -3.6]), 6.2]], ...(kit.cap || kit.hair !== "short" ? [] : [[[at(K, [D.uh, 1.9], [D.fh, -1.4]), 9.1], [at(K, [D.uh, 6.6], [D.fh, 4.2]), 4]]])], knot = [];
  if (kit.hair === "bun") knot.push([[at(K, [D.uh, 6.6], [D.fh, -10]), 4.9], [at(K, [D.uh, 5.2], [D.fh, -7.6]), 4.4]]);
  if (kit.hair === "tail") { let p = at(K, [D.uh, 5], [D.fh, -9]), q = [p, 3.6]; const down = kit.fall ?? [0, 0, -1]; for (let i = 1; i < 5; i++) { p = at(p, [unit3(add3(D.fh.map((v) => -v * (1.2 - i * 0.3)), down, 0.5 + i * 0.4)), 5]); const n = [p, 3.5 - i * 0.55]; knot.push([q, n]); q = n; } }
  const cap = kit.cap && { c: look[kit.cap] ?? kit.cap, h: [[[at(K, [D.uh, 2.6], [D.fh, -0.6]), 9.5], [at(K, [D.uh, 4], [D.fh, 1.4]), 8.6]], [[at(K, [D.uh, 3.6], [D.fh, 7]), 1.8], [at(K, [D.uh, 2.4], [D.fh, 16]), 1.2]]], cut: [at(K, [D.uh, 1.4]), at(K, [D.uh, 9])] };
  out.push({ key: "head", p: at(K, [D.uh, 1]), head: { face: { c: skin, h: face }, hair: { c: locks, h: hair }, knot: knot.length ? { c: locks, h: knot } : null, cap, fh: D.fh, ears: [1, -1].map((k) => [at(K, [D.lh, k * 7.6], [D.uh, -1.8], [D.fh, -0.4]), D.lh.map((v) => v * k)]) } });
  return out;
}
/** Draw a body in a space: athlete(w, look, body(POSES.kick, { at, face }), { top: "clay", hair: "bun" }). Call w.done() afterward.
 *  It sorts with everything else in the space. Any color in KIT can be a name from look.mjs. ghost: 0 to 1 fades it into the page, for earlier and later moments. hold: { L, R } functions drawn right after that hand, for a bat or a ball. */
export function athlete(w, look, b, o = {}) {
  const kit = { ...KIT, ...o }, g = w.g, ghost = o.ghost ?? 0, lk = ghost ? faded(look, ghost, o.into) : look, z = zoom(w), px = g.px, big = (9 * z) / px, n = big > 30 ? 22 : big > 9 ? 14 : 9, line = lk.edge, pen = o.width ?? (big > 24 ? 1.5 : big > 6 ? 1.1 : 0.7), P = (p) => w.p(p);
  const rings = (h, k = 1, dx = 0, dy = 0) => h.map((cs) => hull(cs.map(([p, r]) => { const q = P(p); return [q[0] + dx * r * z, q[1] + dy * r * z, r * z * k]; }), n));
  const flat = (cut) => { const a = P(cut[0]), b = P(cut[1]), d = unit(sub(b, a)), m = perp(d), R = 90 * z; return { box: [add(a, m, R), add(a, m, -R), add(add(a, m, -R), d, R), add(add(a, m, R), d, R)], a, m, d }; };
  const without = (hs, fn) => (hs?.length ? g.with({ clip: [[[-1e5, -1e5], [1e5, -1e5], [1e5, 1e5], [-1e5, 1e5]], hs[0]], rule: "evenodd" }, () => without(hs.slice(1), fn)) : fn());
  const cloth = (pc, dark) => {
    const all = rings(pc.h), c = dark ? shade(pc.c, -0.13) : pc.c, inner = () => {
      const [k, dx, dy] = pc.tone ?? [0.8, -0.15, -0.1]; g.poly(all, { fill: shade(c, -0.3) }); if (big > 2.5) { const lit = () => g.poly(rings(pc.h, k, dx, dy), { fill: c }); pc.tone ? g.with({ clip: all }, lit) : lit(); } if (big > 6 && !pc.tone) { const slim = pc.h.filter((h) => h.length === 2 && h.every((q) => q[1] > 2)); if (slim.length) g.poly(rings(slim, 0.34, -0.42, -0.34), { fill: shade(c, 0.16), alpha: 0.85 }); }
      if (pc.band && big > 3) { const f = flat(pc.band); g.with({ clip: all }, () => g.line([add(f.a, f.m, 40 * z), add(f.a, f.m, -40 * z)], { stroke: dark ? shade(pc.band[2], -0.13) : pc.band[2], thick: 6.4 * z, cap: "butt" })); } };
    if (!pc.cut) return inner();
    const f = flat(pc.cut); g.with({ clip: f.box }, () => { without(pc.skip && big > 5 ? rings(all3.hide[pc.skip]) : null, () => g.poly(all, { stroke: line, width: pen * 2 })); inner(); }); g.with({ clip: all }, () => g.line([add(f.a, f.m, 40 * z), add(f.a, f.m, -40 * z)], { stroke: line, width: pen }));
  };
  const outline = (list) => { const all = list.flatMap((pc) => rings(pc.h)); g.poly(all, { fill: line, stroke: line, width: pen * 2 }); };
  const mid = w.depth(b.J.ribs), wide = 12;
  const all3 = flesh(b, kit, lk, big > 9 ? 3 : 1);
  for (const part of all3) {
    const d = w.depth(part.p), dark = part.key !== "trunk" && part.key !== "head" && d > mid + 4;
    w.paint(part.p, () => {
      if (part.head) { const { face, hair, knot, cap, fh, ears } = part.head, front = dot3(fh, w.eye) > -0.25, order = front ? [hair, face] : [face, hair], tie = () => { if (knot) { outline([knot]); cloth(knot); } }; if (front) tie(); outline([hair, face]); order.forEach((pc) => cloth(pc));
        for (const [e, side] of ears) if (dot3(side, w.eye) > 0.2 && big > 4) { const q = P(e); g.ellipse(q, 1.9 * z, 2.7 * z, { fill: shade(face.c, -0.12), stroke: line, width: pen * 0.7 }); } if (cap) cloth(cap); if (!front) tie(); return; }
      outline(part.pieces.filter((p) => !p.cut)); for (const pc of part.pieces) { cloth(pc, dark);
        if (pc.sole && big > 5) { const [h, bl, t, dn] = pc.sole, s = [h, bl, t].map((p, i) => P(add3(p, dn, [2.7, 2.6, 1.7][i]))); if (pc.skate) { const lo = [h, t].map((p) => P(add3(p, dn, 7.4))), hi = [h, t].map((p) => P(add3(p, dn, 5.6))); g.line([[P(add3(h, dn, 2)), hi[0]], [P(add3(bl, dn, 2)), P(add3(bl, dn, 6))]], { stroke: line, thick: 2.6 * z, cap: "butt" }).poly([hi[0], hi[1], add(hi[1], sub(hi[1], hi[0]), 0.1), lo[1], lo[0]], { fill: lk.steel, stroke: line, width: pen * 0.7 }); } else g.line(s, { stroke: lk.edge, thick: 1.5 * z, alpha: 0.85 }); } }
      const s = part.key.at(-1); if (part.key.startsWith("arm")) o.hold?.[s]?.(b.J["hand" + s], dark);
    }, { nudge: part.key === "trunk" ? 0 : part.key === "head" ? -3 : d > mid ? wide * 0.4 : -wide * 0.4 });
  }
  return b;
}
/** The shadow a body throws on the ground z = 0. sun: how far a shadow runs along x and y for each cm of height. top: throw it on something flat this high instead, such as a mat. It runs on past the edge, so call it inside g.with({ clip: the corners of that flat top }, ...). */
export function shadowOf(g, look, map, b, { sun = SUN, strength = 0.42, alpha: a = 1, top = 0 } = {}) { if (top) { const m = map; map = (q) => m([q[0] - sun[0] * top, q[1] - sun[1] * top, top]); } const o = map([0, 0, 0]), k = Math.hypot(map([1, 0, 0])[0] - o[0], map([0, 1, 0])[0] - o[0]); return g.poly(flesh(b, KIT, look, 2).flatMap((p) => (p.head ? [p.head.face, p.head.hair, p.head.knot].filter(Boolean) : p.pieces).flatMap((q) => q.h)).map((h) => hull(h.map(([p, r]) => [...map(under(p, sun)), r * k * 0.82]), 14)), { fill: look.shadow, alpha: strength * a }); }
/** Late sun, from behind your left shoulder. Every shadow in the field falls this way. */
export const SUN = [0.62, 0.3];
/** The spot on the ground where the shadow of a point falls. */
export const under = (p, sun = SUN) => [p[0] + sun[0] * Math.max(0, p[2]), p[1] + sun[1] * Math.max(0, p[2]), 0];

// ================================================================ what they play with
/** A wooden bat, 84 cm long, from its knob to its tip (two page points). bend: u => cm sideways, u from 0 at the knob to 1 at the tip, for a bat that shakes. ghost: 0 to 1. */
export const BAT = [[0, 2.4], [0.012, 2.5], [0.022, 1.5], [0.05, 1.2], [0.3, 1.32], [0.44, 1.75], [0.58, 2.6], [0.7, 3.15], [0.8, 3.3], [0.93, 3.25], [0.975, 2.9], [0.995, 1.9], [1, 0.4]];
export function bat(g, look, knob, tip, { bend, ghost = 0, alpha: a = 1 } = {}) {
  const lk = ghost ? faded(look, ghost) : look, L = dist(knob, tip), d = unit(sub(tip, knob)), n = perp(d), k = L / 84, s = L / g.px, R = through(BAT, 5), R3 = (u) => { let i = 1; while (i < R.length - 1 && R[i][0] < u) i++; return lerp(R[i - 1][1], R[i][1], clamp((u - R[i - 1][0]) / (R[i][0] - R[i - 1][0] || 1))); };
  const at = (u, v) => add(add(knob, d, u * L), n, ((bend?.(u) ?? 0) + v) * k), side = (q) => R.map(([u, r]) => at(u, q * r)), out = [...side(1), ...side(-1).reverse()], top = n[1] < 0 ? 1 : -1, wood = lk.ash;
  return g.with({ alpha: a }, () => {
    g.poly(out, { fill: wood });
    if (s > 60) g.with({ clip: out }, () => {
      g.poly([...side(-0.28 * top), ...side(-1.1 * top).reverse()], { fill: shade(wood, -0.26) }).poly([...side(0.72 * top), ...side(0.42 * top).reverse()], { fill: shade(wood, 0.42), alpha: 0.8 });
      if (s > 240 && !ghost) g.line(range(7, (i) => range(60, (j) => { const u = lerp(0.04, 0.985, j / 59); return at(u, R3(u) * (-0.82 + i * 0.27) + 0.12 * Math.sin(u * 17 + i * 2.4)); })), { stroke: shade(wood, -0.38), width: 1, alpha: 0.4 });
      if (s > 200 && !ghost) { const o = (r) => range(40, (i) => { const t = (i / 40) * TAU; return at(0.545 + (r * 3.6 * Math.cos(t)) / 84, r * 1.15 * Math.sin(t)); }); g.line([[...o(1), o(1)[0]], [...o(0.78), o(0.78)[0]]], { stroke: shade(wood, -0.55), width: 1.1, alpha: 0.8 }); }
      g.poly([...R.filter(([u]) => u > 0.03 && u < 0.3).map(([u]) => at(u, 3)), ...R.filter(([u]) => u > 0.03 && u < 0.3).reverse().map(([u]) => at(u, -3))], { fill: lk.coal, alpha: 0.88 });
      if (s > 160) g.line(range(12, (i) => [at(0.05 + i * 0.02, -1.6), at(0.062 + i * 0.02, 1.6)]), { stroke: shade(lk.coal, 0.4), width: 1, alpha: 0.8 });
    });
    g.poly(out, { stroke: lk.edge, width: s > 300 ? 1.5 : s > 60 ? 1.1 : 0.8 });
  });
}
/** A tennis racket, 68.5 cm long, in a space. at: the middle of the strings. The face looks along +y and the handle hangs down until you turn it: turn: [["y", 90]]. color: its frame. */
export function racket(w, look, { at = [0, 0, 0], turn = [], color = look.clay, ghost = 0 } = {}) {
  const lk = ghost ? faded(look, ghost) : look, c = ghost ? mix(color, look.ground, ghost) : color, P = (x, z, y = 0) => add3(turned([x, y, z], turn), at), oval = range(56, (i) => { const t = (i / 56) * TAU; return P(12.6 * Math.cos(t) * (1 - 0.06 * Math.sin(t)), 16.4 * Math.sin(t)); }), in1 = (x) => 16 * Math.sqrt(Math.max(0, 1 - (x / 12.3) ** 2)), in2 = (z) => 12.3 * Math.sqrt(Math.max(0, 1 - (z / 16) ** 2));
  const g = w.g, z = zoom(w), rod = (pts, r, col) => { const q = pts.map(w.p), n = perp(unit(sub(q.at(-1), q[0]))), k = n[1] > 0 ? -1 : 1; g.line(q, { stroke: lk.edge, thick: 2 * r * z + 2.4 * g.px, cap: "butt" }).line(q, { stroke: col, thick: 2 * r * z, cap: "butt" }).line(q.map((p) => add(p, n, k * r * z * 0.4)), { stroke: shade(col, 0.4), thick: r * z * 0.4, alpha: 0.8, cap: "butt" }); };
  return w.paint(at, () => {
    g.line([...range(16, (i) => { const x = -11.2 + i * 1.493; return [P(x, -in1(x)), P(x, in1(x))].map(w.p); }), ...range(19, (i) => { const q = -14.9 + i * 1.655; return [P(-in2(q), q), P(in2(q), q)].map(w.p); })], { stroke: lk.chalk, width: 1, alpha: 0.9 });
    for (const k of [1, -1]) rod(through([P(k * 9.6, -11.4), P(k * 5.6, -19), P(k * 1.1, -26.5)], 5), 0.85, c);
    const o = [...oval, oval[0], oval[1]].map(w.p); g.line(o, { stroke: lk.edge, thick: 2 * z + 2.4 * g.px }).line(o, { stroke: c, thick: 2 * z }).line(oval.slice(4, 26).map(w.p), { stroke: shade(c, 0.42), thick: 0.45 * z, alpha: 0.85 });
    rod([P(0, -25.4), P(0, -32)], 1.45, c); rod([P(0, -32), P(0, -52)], 1.75, lk.coal); g.line(range(9, (i) => [P(-1.7, -33 - i * 2.2), P(1.7, -34.4 - i * 2.2)].map(w.p)), { stroke: shade(lk.coal, 0.4), width: 1, alpha: 0.7 }); rod([P(0, -51), P(0, -52.4)], 2.1, lk.coal);
  }, { nudge: 0 });
}
/** A net between two posts on the ground, 107 cm high at the posts and 91.4 in the middle, as in tennis. from, to: ground points. */
export function net(w, look, { from, to, high = 107, low = 91.4, posts = true }) {
  const top = (t) => lerp(high, low, 1 - Math.abs(2 * t - 1) ** 1.4), P = (t, z) => [lerp(from[0], to[0], t), lerp(from[1], to[1], t), z], L = Math.hypot(to[0] - from[0], to[1] - from[1]), n = Math.round(L / 16), g = w.g, mid = P(0.5, 50);
  w.paint(mid, () => { const e = range(25, (i) => P(i / 24, top(i / 24))).map(w.p), f = [w.p(P(1, 6)), w.p(P(0, 6))]; g.poly([...e, ...f], { fill: look.shadow, alpha: 0.28 }); g.line([...range(n, (i) => [P((i + 0.5) / n, 6), P((i + 0.5) / n, top((i + 0.5) / n))].map(w.p)), ...range(6, (j) => range(25, (i) => w.p(P(i / 24, 8 + (top(i / 24) - 8) * (j / 6)))))], { stroke: look.chalk, width: 0.8, alpha: 0.5 }); const k = range(25, (i) => w.p(P(i / 24, top(i / 24) - 3))); g.line(k, { stroke: look.edge, thick: 8.4, cap: "butt" }).line(k, { stroke: look.chalk, thick: 7, cap: "butt" }).line([P(0.5, 2), P(0.5, top(0.5) - 2)].map(w.p), { stroke: look.chalk, thick: 5, cap: "butt" }); });
  if (posts) for (const p of [from, to]) w.cylinder({ at: p, r: 3.6, h: high, color: look.steel });
  return w;
}
/** A high jump: two posts, the bar at `height`, and a mat behind it. at: the ground under the middle of the bar. The jumper travels along +x. half: half the length of the bar (200 is real). mat: { long, half, deep, off } or null. */
export function highJump(w, look, { at = [0, 0, 0], height = 200, half = 200, mat = { long: 240, half: 150, deep: 55, off: 14 }, ghost = 0 } = {}) {
  const [x, y] = at, lk = ghost ? faded(look, ghost) : look, g = w.g;
  if (mat) { const m = [x + mat.off + mat.long / 2, y, 0]; w.box({ at: m, size: [mat.long, mat.half * 2, mat.deep * 0.8], color: shade(lk.coal, 0.12), edge: lk.edge, layer: mat.layer ?? 0 }).box({ at: [m[0], m[1], mat.deep * 0.8], size: [mat.long + 4, mat.half * 2 + 4, mat.deep * 0.2], color: mix(lk.air, lk.ground, 0.35), edge: lk.edge, layer: mat.layer ?? 0, depth: w.depth([m[0], m[1], mat.deep]) - 1 }); }
  for (const k of [1, -1]) { const q = [x, y + k * (half + 5), 0]; w.box({ at: q, size: [44, 22, 5], color: lk.coal, edge: lk.edge }).box({ at: [q[0], q[1], 5], size: [5, 5, height + 26], color: lk.steel, edge: lk.edge }).box({ at: [q[0], q[1] - k * 5, height - 3.6], size: [4, 7, 2], color: lk.coal, edge: lk.edge }); }
  const n = 10; for (let i = 0; i < n; i++) { const a = [x, y - half + (i * 2 * half) / n, height], b = [x, y - half + ((i + 1) * 2 * half) / n, height]; w.tube({ points: [a, b], r: 1.5, color: i % 3 === 1 ? lk.clay : lk.chalk, edge: lk.edge }); }
  return w;
}
/** A swing. at: the middle of the beam in space. long: rope from beam to seat. angle: radians, swinging along x (0 hangs still). wide: between the ropes. frame: draws the posts down to `floor` below the beam.
 *  Returns { seat, dir, ropes(z): the two points on the ropes z cm above the seat }, to put a body on it. */
export function swing(w, look, { at = [0, 0, 240], long = 210, angle: a = 0, wide = 46, frame = true, floor = 240, ghost = 0 } = {}) {
  const lk = ghost ? faded(look, ghost) : look, d = [Math.sin(a), 0, -Math.cos(a)], seat = add3(at, d, long), f = [Math.cos(a), 0, Math.sin(a)], ropes = (z) => [1, -1].map((k) => add3(add3(seat, d, -z), [0, (k * wide) / 2, 0]));
  if (frame) { for (const k of [1, -1]) for (const q of [1, -1]) w.tube({ points: [[at[0], at[1] + k * (wide / 2 + 34), at[2] + 4], [at[0] + q * floor * 0.36, at[1] + k * (wide / 2 + 52), at[2] - floor]], r: 4.4, color: lk.ash, edge: lk.edge }); w.tube({ points: [[at[0], at[1] - wide / 2 - 44, at[2] + 4], [at[0], at[1] + wide / 2 + 44, at[2] + 4]], r: 5, color: lk.ash, edge: lk.edge }); }
  for (const k of [1, -1]) { const o = [at[0], at[1] + (k * wide) / 2, at[2]], e = add3(seat, [0, (k * wide) / 2, 0]); w.tube({ points: range(9, (i) => mid3(o, e, i / 8)), r: 1.1, color: lk.chalk, edge: lk.edge, twist: 1 }); }
  const q = (u, v, z) => add3(add3(add3(seat, f, u), [0, v, 0]), d, z); for (const [z, n] of [[-2, 1], [2, -1]]) w.face([q(-9, -wide / 2 - 4, z), q(9, -wide / 2 - 4, z), q(9, wide / 2 + 4, z), q(-9, wide / 2 + 4, z)], { color: n > 0 ? lk.clay : shade(lk.clay, -0.3), normal: d.map((v) => -v * n), solid: true, edge: lk.edge });
  for (const [u, n] of [[-9, -1], [9, 1]]) w.face([q(u, -wide / 2 - 4, -2), q(u, wide / 2 + 4, -2), q(u, wide / 2 + 4, 2), q(u, -wide / 2 - 4, 2)], { color: lk.clay, normal: f.map((v) => v * n), solid: true, edge: lk.edge });
  for (const n of [1, -1]) w.face([q(-9, (n * wide) / 2 + n * 4, -2), q(9, (n * wide) / 2 + n * 4, -2), q(9, (n * wide) / 2 + n * 4, 2), q(-9, (n * wide) / 2 + n * 4, 2)], { color: lk.clay, normal: [0, n, 0], solid: true, edge: lk.edge });
  return { seat: add3(seat, d, -2), dir: d, ropes };
}

// ================================================================ the ground and the marks on it
/** A line painted on the ground, as wide as it really is (12 for soccer, 5 for tennis). pts: ground points [x, y] or [x, y, z]. map: w.p. close joins the ends. */
export function paint(g, look, map, pts, { wide = 10, close = false, color = look.chalk, alpha: a = 0.95 } = {}) {
  const n = pts.length, side = (k) => pts.map((p, i) => { const q = close ? pts[(i + 1) % n] : pts[Math.min(n - 1, i + 1)], r = close ? pts[(i - 1 + n) % n] : pts[Math.max(0, i - 1)], d = unit(sub(q, r)), m = perp(d); return map([p[0] + (m[0] * k * wide) / 2, p[1] + (m[1] * k * wide) / 2, p[2] ?? 0]); });
  return close ? g.poly([side(1), side(-1)], { fill: color, alpha: a, rule: "evenodd" }) : g.poly([...side(1), ...side(-1).reverse()], { fill: color, alpha: a });
}
/** Mown grass: broad stripes running along x (or y), across everything in view. inv turns a page point back into a ground point. Pass wide in cm. */
export function mown(g, look, w, { wide = 180, along: ax = "y", alpha: a = 1, from = 0 } = {}) {
  const o = w.p([0, 0, 0]), i = w.p([1, 0, 0]), j = w.p([0, 1, 0]), A = [i[0] - o[0], i[1] - o[1]], B = [j[0] - o[0], j[1] - o[1]], det = A[0] * B[1] - A[1] * B[0], inv = (p) => { const x = p[0] - o[0], y = p[1] - o[1]; return [(x * B[1] - y * B[0]) / det, (y * A[0] - x * A[1]) / det]; }, [x0, y0, x1, y1] = g.env.view, c = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map(inv), k = ax === "y" ? 0 : 1, u0 = Math.min(...c.map((p) => p[k])), u1 = Math.max(...c.map((p) => p[k])), v0 = Math.min(...c.map((p) => p[1 - k])), v1 = Math.max(...c.map((p) => p[1 - k])), rows = [];
  for (let n = Math.floor((u0 - from) / wide); n * wide + from < u1; n++) if (n % 2 === 0) { const q = (u, v) => w.p(k ? [v, u, 0] : [u, v, 0]), a0 = n * wide + from; rows.push([q(a0, v0), q(a0 + wide, v0), q(a0 + wide, v1), q(a0, v1)]); }
  if (rows.length) g.poly(rows, { fill: look.turf, alpha: a });
  return inv;
}
/** Blades of grass, for close views, rooted in a fixed grid so that nothing jumps. w and inv: what mown() used and gave back. size: how tall, in cm. gap: between blades.
 *  skip(p) paints a blade chalk white, for a line marked on the grass. only(p) picks which blades to draw: draw the far ones, then the ball, then the near ones. Nothing is drawn when a blade would be under 5 pixels. */
export function blades(g, look, w, inv, { size = 3.4, gap = 1.3, alpha: a = 1, skip, only, most = 1900 } = {}) {
  const px = size / g.px; if (px < 5 || a <= 0) return g; a *= clamp((px - 5) / 9);
  const [x0, y0, x1, y1] = g.env.view, c = [[x0 - size, y0], [x1 + size, y0], [x1 + size, y1 + size], [x0 - size, y1 + size]].map(inv), next = (i) => c[(i + 1) % 4], ys = c.map((p) => p[1]), ground = Math.abs(c.reduce((t, p, i) => t + p[0] * next(i)[1] - p[1] * next(i)[0], 0)) / 2;
  const keep = (most * gap * gap) / ground, colors = [shade(look.turf, 0.16), shade(look.ground, -0.2), shade(look.chalk, -0.13), shade(look.chalk, -0.27)]; // seen from farther off, some blades shrink away, so that there are never too many to draw
  for (let j = Math.ceil(Math.max(...ys) / gap); j * gap >= Math.min(...ys); j--) {
    const xs = c.flatMap((p, i) => { const q = next(i), k = (j * gap - p[1]) / (q[1] - p[1] || 1e-9); return k >= 0 && k <= 1 ? [lerp(p[0], q[0], k)] : []; }), sets = [[], [], [], []]; if (!xs.length) continue;
    for (let i = Math.floor(Math.min(...xs) / gap); i * gap <= Math.max(...xs); i++) {
      const h = i * 7919 + j * 104729, fits = keep < 1.1 ? clamp((keep * 1.1 - hash(h, 7)) / 0.1) : 1; if (fits <= 0) continue; const p = [(i + hash(h, 1)) * gap, (j + hash(h, 2)) * gap, 0]; if (only && !only(p)) continue; const [x, y] = w.p(p);
      const l = (hash(h, 4) - 0.36) * size * 0.8 * fits, up = size * (0.5 + 0.6 * hash(h, 5)) * fits, b = size * (0.028 + 0.02 * hash(h, 6)) * fits; sets[(skip?.(p) ? 2 : 0) + (hash(h, 3) < 0.5 ? 0 : 1)].push([[x - b, y], [x - b * 0.8 + l * 0.16, y - up * 0.42], [x + l * 0.5 - b * 0.4, y - up * 0.78], [x + l, y - up], [x + l * 0.5 + b * 0.5, y - up * 0.76], [x + b * 0.9 + l * 0.16, y - up * 0.4], [x + b, y]]);
    }
    sets.forEach((list, i) => { for (let k = 0; k < list.length; k += 40) g.poly(list.slice(k, k + 40), { fill: colors[i], alpha: a }); });
  }
  return g;
}
/** The sign for a center of mass: a disk in quarters. */
export function middle(g, look, at, r = 4, { alpha: a = 1 } = {}) { return g.with({ alpha: a }, () => { g.circle(at, r, { fill: look.chalk }); for (const k of [0, 2]) g.wedge(at, r, (k * Math.PI) / 2, ((k + 1) * Math.PI) / 2, { fill: look.coal }); g.circle(at, r, { stroke: look.edge, width: 1.3 }); }); }
/** A push, drawn as a solid arrow from a page point along vec. Its length is the size of the push, so compute vec. thick: cm across the shaft. */
export function push(g, look, from, vec, { color = look.clay, thick = 3, alpha: a = 1 } = {}) {
  const L = Math.hypot(...vec), h = Math.min(L * 0.55, thick * 2.2); if (L < thick * 0.5 || a < 0.01) return g; const d = unit(vec), n = perp(d), e = add(from, vec), b = add(e, d, -h), t = thick / 2, s = [add(from, n, t), add(b, n, t), add(b, n, thick * 1.35), e, add(b, n, -thick * 1.35), add(b, n, -t), add(from, n, -t)];
  return g.poly(s.map((p) => add(p, [thick * 0.22, thick * 0.3])), { fill: look.shadow, alpha: 0.35 * a }).poly(s, { fill: color, stroke: look.edge, width: 1.2, join: "miter", alpha: a });
}
/** A flat curved arrow lying on the ground (or any plane), to show how far something turned. map: w.p. at: [x, y, z] of the middle. from, to: degrees, counterclockwise seen from above. r: how far out, wide: across the band. */
export function sweep(g, look, map, { at, r, from, to, wide = 9, color = look.clay, alpha: a = 1 }) {
  const L = to - from, tip = Math.min(Math.abs(L) * 0.6, (wide * 1.9 * 180) / (Math.PI * r)) * Math.sign(L), n = Math.max(6, Math.ceil(Math.abs(L) / 5)), q = (u, k) => map([at[0] + k * Math.cos(rad(u)), at[1] + k * Math.sin(rad(u)), at[2] ?? 0]); if (Math.abs(L) < 1 || a < 0.01) return g;
  const side = (k) => range(n + 1, (i) => q(lerp(from, to - tip, i / n), r + k * wide * 0.5));
  return g.poly([...side(1), q(to - tip, r + wide * 1.15), q(to, r), q(to - tip, r - wide * 1.15), ...side(-1).reverse()], { fill: color, stroke: look.edge, width: 1.1, join: "miter", alpha: a });
}
/** A closed hand around a bat, a racket or a rope, for close views: draw it over what it holds. at: a page point on the thing held, along: a page vector for 1 cm along it. scale: page units per cm. thumb: 1 or -1, which end the thumb is at. */
export function fist(g, look, at, along, { scale = 1, color = look.skin, thumb = 1 } = {}) {
  const n = perp(unit(along)), q = (u, v) => add(add(at, along, u), n, v * scale), px = g.px, rod = (list, thick, fill) => g.line(list, { stroke: look.edge, thick: thick * scale + 2.4 * px }).line(list, { stroke: fill, thick: thick * scale });
  rod([q(-2.6, -1.2), q(2.6, -1.2)], 6.2, shade(color, -0.12));
  for (let i = 0; i < 4; i++) { const u = (i - 1.5) * 2.05, k = [0.3, 0, 0.05, 0.5][i], l = [q(u, -2.9 + k), q(u + 0.15, 0.4), q(u, 2.5 - k)]; rod(l, 2, color); g.line([add(l[0], n, 0.4 * scale), l[1]], { stroke: shade(color, 0.18), thick: 0.6 * scale, alpha: 0.8 }); }
  rod([q(thumb * 3.6, -3), q(thumb * 3.5, 0.2), q(thumb * 1.7, 1.7)], 2.2, color);
  return g;
}
/** Where a body was, or will be: one flat shape with no lines inside, to stand behind the figure itself. map: w.p. */
export function echo(g, look, map, b, { color = mix(look.air, look.ground, 0.5), alpha: a = 1 } = {}) { const o = map([0, 0, 0]), k = Math.hypot(map([1, 0, 0])[0] - o[0], map([0, 1, 0])[0] - o[0]); return g.poly(flesh(b, KIT, look, 1).flatMap((p) => (p.head ? [p.head.face, p.head.hair, p.head.knot].filter(Boolean) : p.pieces).flatMap((q) => q.h)).map((h) => hull(h.map(([p, r]) => [...map(p), r * k]), 12)), { fill: color, alpha: a }); }
/** A golf hole and its flag, 213 cm tall. at: the ground point. */
export function flag(w, look, { at = [0, 0, 0], high = 213, color = look.clay, t = 0 } = {}) {
  const g = w.g, [x, y] = at, cup = range(28, (i) => w.p([x + 5.4 * Math.cos((i / 28) * TAU), y + 5.4 * Math.sin((i / 28) * TAU), 0])), cloth = (u, v) => w.p([x + 46 * u, y + 5 * Math.sin(u * 5 - t * 2.2) * u, high - 3 - 30 * v * (1 - 0.5 * u) - 15 * u * 0.5]);
  g.poly(cup, { fill: look.shadow, stroke: look.chalk, width: 1.2 }); w.cylinder({ at: [x, y, 0], r: 0.95, h: high, color: look.chalk });
  return w.paint([x, y, high], () => g.poly([...range(9, (i) => cloth(i / 8, 0)), ...range(9, (i) => cloth(1 - i / 8, 1))], { fill: color, stroke: look.edge, width: 1.1 }), { nudge: -1 });
}
