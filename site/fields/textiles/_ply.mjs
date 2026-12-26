// The cord of two strands, worked out in three dimensions, and the big rope.
// A cord lies along x. y is down the page and z points at the reader. Everything is turned a little (YAW) so a spinning stick reads as spinning.
import { TAU, clamp, hash, lerp, range, smooth, spread } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { dusk, rod } from "./parts.mjs";

export const S = 400, D = 44, RS = 12, T0 = 5.2, REST = (T0 * (S - D)) / (2 * S), STICK = 62, YAW = 0.32; // strand length, the part left open at the stick, half a strand's thickness, turns put into each strand, turns at which the cord rests
const L2 = [-0.5, -0.866], N = 260, OPEN = 27;
/** Local 3D to the page: turned about the upright, then to the angle the cord lies at. */
export const placer = (ang) => { const c = Math.cos(ang), s = Math.sin(ang), cy = Math.cos(YAW), sy = Math.sin(YAW); return ([x, y, z = 0]) => { const u = x * cy + z * sy; return [u * c - y * s, u * s + y * c, z * cy]; }; };

/** Where the cord is when the stick has gone round `wind` times. A strand keeps its length, so the cord gets shorter as it winds. */
export function cord(wind) {
  const W = S - D, sin = clamp((TAU * RS * wind) / W, -0.98, 0.98), cos = Math.sqrt(1 - sin * sin), long = W * cos + D * 0.93, end = Math.PI / 2 - TAU * wind;
  const phi = (s) => { const u = s / W, k = 26; return Math.PI / 2 - TAU * wind * (u - Math.log1p(Math.exp((u - 1) * k)) / k); };
  return { sin, cos, long, end, x: (s) => (s < W ? s * cos : W * cos + (s - W) * 0.93), phi, rho: (s) => lerp(RS * 0.98, OPEN, smooth((s - W + 16) / (D + 16))) };
}

/** One strand as points down its middle, and its hairs winding around it. j: 0 blue, 1 undyed. loose: 0 to 1, how far its free end has come undone. */
function strand(C, to, j, o) {
  const { loose = 0, solo = 0, off = 0, x0 = 0 } = o, out = []; let turnAt = 0, ps = 0;
  for (let i = 0; i <= N; i++) {
    const s = lerp(x0, S, i / N), u = s / S, open = loose * smooth((u - 0.3) / 0.42), a = C.phi(Math.max(0, s)) + j * Math.PI, rho = C.rho(s) * (1 - solo), sa = Math.sin(a), ca = Math.cos(a);
    turnAt += ((s - ps) * TAU * T0 * (1 - 0.94 * open)) / S; ps = s; if (!i) turnAt = (s * TAU * T0) / S;
    const P = [C.x(s), rho * sa + off, rho * ca], cb = C.cos, sb = C.sin, r = RS * (1 + 0.9 * open * smooth((u - 0.4) / 0.6));
    const at = (th, k = 1) => { const c = Math.cos(th) * r * k, d = Math.sin(th) * r * k; return [P[0] + d * sb, P[1] + c * sa + d * ca * cb, P[2] + c * ca - d * sa * cb]; };
    out.push({ s, u, p: to(P), mid: P, r, open, turn: turnAt, at, z: P[2], front: ca >= -1e-6 || solo > 0.5 });
  }
  for (let i = 0; i <= N; i++) { const a = out[Math.max(0, i - 2)].p, b = out[Math.min(N, i + 2)].p, dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1; out[i].n = [-dy / l, dx / l]; }
  return out;
}
const side = (q, k) => [q.p[0] + q.n[0] * q.r * k, q.p[1] + q.n[1] * q.r * k];

const HAIRS = 20;
/** A run of one strand: outline, body, hairs, shade. */
function run(g, look, q, to, color, o1, marked) {
  const edge = mix(look.edge, color, 0.18), deep = (k) => 0.18 - 0.18 * smooth(k.z / RS) + 0.24 * smooth(-k.z / RS), grad = (f) => g.linear(q[0].p, q.at(-1).p, range(7, (i) => { const k = q[Math.round((i / 6) * (q.length - 1))]; return [i / 6, f(dusk(look, color, deep(k) * (1 - o1)))]; })), last = q.findIndex((k) => k.open > 0.16), solid = last < 0 ? q : q.slice(0, last); if (q.length < 2) return;
  if (solid.length > 1) {
    const up = solid.map((k) => side(k, 1)), dn = solid.map((k) => side(k, -1)), torn = last < 0 ? [] : range(23, (i) => side(q[clamp(last - 1 + Math.round((i % 2 ? 15 : 2) + 9 * hash(i, 31)), 0, q.length - 1)], 0.96 - (i / 22) * 1.92));
    g.line([up, dn], { stroke: edge, width: 2.6, cap: "butt" }).poly([...up, ...torn, ...[...dn].reverse()], { fill: grad((c) => dusk(look, c, 0.1)) });
    for (const [k, w2, c] of [[0.2, 1.25, 0], [0.34, 0.8, 0.12], [0.46, 0.36, 0.26]]) g.line(solid.map((d) => { const f = d.n[0] * L2[0] + d.n[1] * L2[1]; return [d.p[0] + d.n[0] * d.r * k * Math.sign(f) * Math.min(1, Math.abs(f) * 1.6), d.p[1] + d.n[1] * d.r * k * Math.sign(f) * Math.min(1, Math.abs(f) * 1.6)]; }), { stroke: torn.length ? g.linear(solid[0].p, solid.at(-1).p, [[0, shade(color, c)], [0.72, shade(color, c)], [1, dusk(look, color, 0.1)]]) : grad((d) => shade(d, c)), thick: RS * w2, cap: "butt" });
  }
  const seams = [], shine = [], cy = Math.cos(YAW), sy = Math.sin(YAW);
  for (let h = 0; h < HAIRS; h++) { const th = (h / HAIRS) * TAU + 0.06 * spread(h, 3); let cur = null, lit = null; for (const k of q) { if (k.open > 0.2 + 0.12 * hash(h, 9)) break; const a = k.at(th + k.turn), m = k.mid, nz = (a[2] - m[2]) * cy - (a[0] - m[0]) * sy; if (nz > k.r * 0.1) { const p = to(a); if (!cur) { seams.push((cur = [])); if (h % 2) shine.push((lit = [])); else lit = null; } cur.push(p); if (nz > k.r * 0.4) lit?.push([p[0] - 0.5, p[1] - 0.7]); } else cur = lit = null; } }
  g.line(seams.filter((l) => l.length > 1), { stroke: grad((c) => dusk(look, c, 0.5)), thick: Math.max(0.62, 0.75 * g.px), cap: "butt" }).line(shine.filter((l) => l.length > 1), { stroke: grad((c) => shade(c, 0.36)), thick: 0.5, cap: "butt" });
  if (marked > 0.01) for (const l of trace(q, to, true)) stroke(g, look, l, look.madder, marked);
  if (solid.length > 1) for (const [w, al] of [[0.9, 0.1], [0.6, 0.1], [0.34, 0.12]]) { const f = (k) => k.n[0] * L2[0] + k.n[1] * L2[1], sd = (k) => (f(k) > 0 ? -1 : 1), d = solid; g.poly([...d.map((k) => side(k, sd(k) * 1.02)), ...d.map((k) => side(k, sd(k) * (1.02 - w * Math.abs(f(k))))).reverse()], { fill: look.shadow, alpha: al }); }
}
/** The marked hair. It comes up out of the crease between the strands and goes down into the next, so both its ends are thin. */
function stroke(g, look, l, c, a = 1, r = 1.25) {
  const n = l.length - 1; if (n < 4) return; const nor = l.map((_, i) => { const p = l[Math.max(0, i - 1)], q = l[Math.min(n, i + 1)], d = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(p[1] - q[1]) / d, (q[0] - p[0]) / d]; });
  const body = (w) => { const at = (k) => l.map(([x, y], i) => { const v = w * k * smooth(Math.min(i / 9, (n - i) / 15)); return [x + nor[i][0] * v, y + nor[i][1] * v]; }); return [...at(1), ...at(-1).reverse()]; };
  g.poly(body(r + 0.9 * g.px), { fill: shade(c, -0.6), alpha: a }).poly(body(r), { fill: c, alpha: a }); if (n > 12) g.line(l.slice(4, -4).map(([x, y]) => [x - r * 0.25, y - r * 0.4]), { stroke: shade(c, 0.45), thick: r * 0.45, alpha: 0.8 * a });
}
/** One hair of the undyed strand, the one that lies outermost where the strand comes to the front. The parts you can see, or the parts you can't. */
function trace(q, to, shown) { const out = []; let cur = null; for (const k of q) { const a = k.at(Math.PI + k.turn, 1.03), vis = a[2] - k.mid[2] > -0.5; if (shown ? vis : !(vis && k.front)) { if (!cur) out.push((cur = [])); cur.push(to(a)); } else cur = null; } return out; }

/** The loose hairs of a strand that has come undone. */
function fray(g, look, q, color, to) {
  const LV = 5, bins = range(LV, () => []), i0 = q.findIndex((k) => k.open > 0.14); if (i0 < 0) return;
  range(74, (h) => { const th = hash(h, 11) * TAU, k0 = Math.sqrt(hash(h, 12)), from = i0 + Math.floor(hash(h, 13) * 46), till = N - Math.floor(hash(h, 14) ** 2 * 60), l = []; let z = 0;
    for (let i = from; i <= till; i += 2) { const k = q[i], w = k.open * (2.4 * Math.sin(k.s / 21 + th * 3) + 1.3 * Math.sin(k.s / 9 + th * 7)), a = k.at(th + k.turn, k0 * 0.95), p = to(a); z += a[2] - k.mid[2]; l.push([p[0] + k.n[0] * w, p[1] + k.n[1] * w]); }
    if (l.length > 1) bins[clamp(Math.floor(((z / l.length / RS + 1) / 2) * LV), 0, LV - 1)].push(l); });
  bins.forEach((l, i) => l.length && g.line(l, { stroke: dusk(look, color, 0.75), thick: 1.5 + 1.4 * g.px }).line(l, { stroke: i < 3 ? dusk(look, color, 0.36 - i * 0.12) : shade(color, (i - 2) * 0.14), thick: 1.5 }));
}

/** Strand wound around a rod: rings around `axis`, centered on c, in 3D. */
function rings(g, look, to, c, axis, u, v, r, color, n = 3) {
  range(n, (i) => { const o = (i - (n - 1) / 2) * RS * 0.95, l = range(25, (k) => { const t = (k / 24) * TAU; return [0, 1, 2].map((m) => c[m] + axis[m] * o + r * (u[m] * Math.cos(t) + v[m] * Math.sin(t))); }), near = l.filter((_, k) => { const t = (k / 24) * TAU; return u[2] * Math.cos(t) + v[2] * Math.sin(t) - (u[0] * Math.cos(t) + v[0] * Math.sin(t)) * Math.tan(YAW) > -0.12; });
    const order = near.length < 25 ? [...near] : near, k = l.findIndex((p, m) => !near.includes(p) && near.includes(l[m + 1])), p = (k >= 0 ? range(24, (m) => l[(k + 1 + m) % 24]).filter((q) => near.includes(q)) : order).map(to);
    g.line(p, { stroke: look.edge, thick: RS * 0.92 + 2.6 * g.px }).line(p, { stroke: color, thick: RS * 0.92 }).line(p.map(([x, y]) => [x - 1.1, y - 1.6]), { stroke: shade(color, 0.3), thick: RS * 0.3 }).line([-0.24, 0.02, 0.27].map((m) => p.map(([x, y], i) => { const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [x - ((b[1] - a[1]) / l) * m * RS, y + ((b[0] - a[0]) / l) * m * RS]; })), { stroke: dusk(look, color, 0.42), thick: 0.6, cap: "butt" }); });
}

/** Everything: post, two strands, stick. o: { ang, wind, loose, two (0-1, the second strand is there), mark, gap (how far the second strand still has to come) } */
export function rig(g, look, o) {
  const { ang, wind, loose = 0, two = 1, mark = 0, shift = [0, 0] } = o, C = cord(wind), turnTo = placer(ang), Z = 200 * Math.cos(YAW), to = (p) => { const q = turnTo([p[0], p[1], p[2]]); return [q[0] - Z * Math.cos(ang) + shift[0], q[1] - Z * Math.sin(ang) + shift[1]]; };
  const solo = 1 - smooth(two), list = [strand(C, to, 0, { loose, solo }), ...(two > 0.01 ? [strand(C, to, 1, { off: -(1 - smooth(two)) * 150 })] : [])], colors = [look.yarn, look.wool];
  g.line(list.map((q) => q.filter((k) => k.u < 1 - 0.1 * loose).map((k) => [k.p[0] + 4, k.p[1] + 7])), { stroke: look.shadow, thick: 2.2 * RS, alpha: 0.16, cap: "butt" });
  const runs = list.flatMap((q, j) => { const out = []; let cur = null; q.forEach((k, i) => { if (!cur || cur.front !== k.front) { out.push((cur = { j, front: k.front, q: q.slice(Math.max(0, i - 2), i) })); } cur.q.push(k); }); return out; });
  if (loose > 0.01) fray(g, look, list[0], colors[0], to);
  for (const f of [false, true]) for (const R of runs) if (R.front === f) run(g, look, R.q, to, colors[R.j], solo, R.j ? mark : 0);
  if (mark > 0.01 && list[1]) for (const l of trace(list[1], to, false)) if (l.length > 1) g.line(l, { stroke: mix(look.madder, look.wool, 0.25), thick: 1.1, dash: [3.2, 2.6], cap: "butt", alpha: mark * 0.85 });
  // the post the strands are tied to
  const top = to([-15, -78, 0]), low = to([-15, 78, 0]); rod(g, look, top, low, 13, { shadow: 8 });
  list.forEach((_, j) => (j || true) && rings(g, look, to, [-15, (j ? -1 : 1) * RS * 1.5 * (j ? 1 : smooth(two)) - (j ? (1 - smooth(two)) * 150 : 0), 0], [0, 1, 0], [1, 0, 0], [0, 0, 1], 13 + RS * 0.4, colors[j], 3));
  if (two > 0.01) stick(g, look, to, C, smooth(two), colors);
  return { C, to };
}
function stick(g, look, to, C, a, colors) {
  const s = Math.sin(C.end), c = Math.cos(C.end), e = (k) => to([C.long + 5 + (1 - a) * 300, k * s, k * c]), l = [e(-STICK), e(STICK)], w = look.wood, r = 8.5, dir = [0, s, c], n = [0, c, -s];
  g.line(l.map(([x, y]) => [x + 6, y + 10]), { stroke: look.shadow, thick: 2 * r, alpha: 0.18 }).line(l, { stroke: look.edge, thick: 2 * r + 2.6 * g.px }).line(l, { stroke: shade(w, -0.2), thick: 2 * r });
  for (const [k, t, q] of [[1.2, 1.5, 0], [2.4, 0.9, 0.14], [3.4, 0.35, 0.32]]) g.line(l.map(([x, y]) => [x - k * 0.75, y - k * 0.75]), { stroke: shade(w, q), thick: r * t });
  [1, -1].forEach((k, j) => rings(g, look, to, [C.long + 5 + (1 - a) * 300, k * OPEN * s, k * OPEN * c], dir, [1, 0, 0], n, r + RS * 0.32, colors[j], 3));
}

/** A curved arrow around the end of the cord, drawn to the size of a push. way 1 winds the cord up, -1 unwinds it. */
export function push(g, look, to, x, amount, way, color, a, name) {
  const R = 58, half = Math.min(1.45, amount * 1.5) * smooth(a), k = smooth(half / 0.24); if (half < 0.01) return; // it grows out along its own curve
  const arc = (h) => range(33, (i) => to([x, R * Math.sin(way * lerp(half, -half, (i / 32) * h)), R * Math.cos(way * lerp(half, -half, (i / 32) * h))])), body = arc(1 - Math.min(0.5, 0.12 / half)), tip = to([x, R * 1.0 * Math.sin(-way * half), R * Math.cos(-way * half)]), q = body.at(-1), d = [tip[0] - q[0], tip[1] - q[1]], l = Math.hypot(...d) || 1, u = [d[0] / l, d[1] / l], m = [-u[1], u[0]], h = 19 * k, w = 11 * k, b = [q[0] - u[0] * 1.5, q[1] - u[1] * 1.5];
  const head = [[b[0] + u[0] * h, b[1] + u[1] * h], [b[0] + m[0] * w, b[1] + m[1] * w], [b[0] - m[0] * w, b[1] - m[1] * w]];
  g.line(body, { stroke: color, thick: 7.5 * k, cap: "butt" }).poly(head, { fill: color });
  const across = Math.abs(to([x, 1, 0])[1] - to([x, 0, 0])[1]) < 0.5;
  if (name) g.label(name, across ? [head[0][0] + way * 9 * g.px, head[0][1]] : [head[0][0], head[0][1] - way * 15 * g.px], { alpha: a * k, size: 15, anchor: across ? (way > 0 ? "start" : "end") : "middle" });
}

// ---- The big rope: three strands, three yarns in each, and every layer wound the other way from the one inside it. It opens up at one end.
// It is laid as nearly all rope is: the strands rise to the right when it hangs, their yarns to the left, the hairs to the right again.
// The yarns are cut into short pieces and painted from the back to the front, so every over and under is right.
const RY = 12.2, P2 = RY * 1.36, P1 = (P2 + RY) * 1.1, LONG = 1240, HEAD = 520, A1 = 590, A2 = 800, STEP = 4.4, LAY = 372, LAY2 = 172, HAIR = 0.052, TOP = [2.7, 1];
const onto = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const pieces = (ang) => {
  const c = Math.cos(ang), s = Math.sin(ang), out = [];
  for (let i = 0; i < 9; i++) {
    const j = Math.floor(i / 3), k = i % 3, n = Math.round((LONG + HEAD) / STEP), path = range(n + 1, (m) => {
      const u = m * STEP - HEAD, u1 = A1 - Math.log1p(Math.exp((A1 - u) / 30)) * 30, u2 = A2 - Math.log1p(Math.exp((A2 - u) / 30)) * 30, a = (u1 / LAY) * TAU - (j / 3) * TAU - TOP[0], b = -(u2 / LAY2) * TAU - (k / 3) * TAU - TOP[1], f = smooth((u - A1 + 60) / 300), h = smooth((u - A2 + 40) / 300), t = clamp((u - A1) / (LONG - A1));
      const ca = Math.cos(a), sa = Math.sin(a), ny = Math.sin(a + b), nz = Math.cos(a + b), fan = [0, -1, 1][j], y = lerp(lerp(P1 * sa, fan * (64 + 150 * t), f), fan * (64 + 150 * t) - (k - 1) * (24 + 40 * t), h) + P2 * ny * (1 - h), z = P1 * ca * (1 - f) + P2 * nz * (1 - h) + (j ? -16 : 16) * Math.sin(Math.PI * f), x = u - 500; // where the strands part, the middle one stays on top
      return { p: [x * c - y * s, x * s + y * c], z, u, dim: 0.34 * (1 - f) * (1 - ca) / 2 + 0.62 * (1 - h) * ((1 - nz) / 2) ** 1.3 };
    });
    path.forEach((e, m) => { const p = path[Math.max(0, m - 1)].p, q = path[Math.min(n, m + 1)].p, d = [q[0] - p[0], q[1] - p[1]], l = Math.hypot(...d) || 1; e.d = [d[0] / l, d[1] / l]; e.n = [-e.d[1], e.d[0]]; });
    for (let m = 1; m < n - 1; m += 2) {
      const q = path.slice(m - 1, m + 3), mid = q[1]; if (q.every((e) => e.dim > 0.85) && mid.u < A1 - 90) continue; // deep inside, where nobody can see it
      const hairs = range(10, (h) => { const l = q.map((e) => { const o = e.u * HAIR + (h / 10) * TAU, k = RY * Math.sin(o); return Math.cos(o) > 0.06 ? [e.p[0] + e.n[0] * k, e.p[1] + e.n[1] * k] : null; }).filter(Boolean); return l.length > 1 ? [onto(l[0], l[1], -0.3), ...l, onto(l.at(-1), l.at(-2), -0.3)] : null; }).filter(Boolean);
      out.push({ i, hairs, z: mid.z, dim: [q[0].dim, q.at(-1).dim], l: q.map((e) => e.p), ns: q.map((e) => e.n), n: mid.n, d: mid.d, end: m + 2 >= n - 1 ? q.at(-1) : null });
    }
  }
  return out.sort((a, b) => a.z - b.z);
};
const kept = {};
/** ang in radians, off: how far the rope has slid. The one blue yarn lies in the middle strand. */
export function rope(g, look, ang, off = [0, 0]) {
  const all = (kept[ang.toFixed(3)] ??= pieces(ang)), [x0, y0, x1, y1] = g.env.view, tone = (i, k) => { const c = i === 1 ? look.yarn : mix(look.wool, look.linen, 0.35 * hash(i, 8)); return k < 0 ? shade(c, -k) : dusk(look, c, k); }, tones = new Map(), col = (i, dim, k) => { const q = Math.round((dim + k) * 64) / 64, id = i * 1000 + q * 64; if (!tones.has(id)) tones.set(id, tone(i, q)); return tones.get(id); };
  const list = all.filter((e) => { const [x, y] = e.l[0]; return x + off[0] > x0 - 40 && x + off[0] < x1 + 40 && y + off[1] > y0 - 40 && y + off[1] < y1 + 40; });
  g.with({ at: off }, () => {
    g.line(list.map((e) => e.l.map(([x, y]) => [x + 9, y + 15])), { stroke: look.shadow, thick: RY * 2.1, alpha: 0.16, cap: "butt" });
    for (const e of list) {
      const f = e.n[0] * L2[0] + e.n[1] * L2[1], mv = (k) => e.l.map(([x, y], m) => [x + e.ns[m][0] * RY * k, y + e.ns[m][1] * RY * k]), up = Math.sign(f) * Math.min(1, Math.abs(f) * 1.5), w = (l) => [[l[0][0] - e.d[0] * 1.1, l[0][1] - e.d[1] * 1.1], ...l.slice(1, -1), [l.at(-1)[0] + e.d[0] * 1.1, l.at(-1)[1] + e.d[1] * 1.1]]; // a little longer than its outline, so no join shows
      const [a, b] = e.dim, ink = (k) => (Math.abs(a - b) < 0.016 ? col(e.i, a, k) : g.linear(e.l[0], e.l.at(-1), [[0, col(e.i, a, k)], [1, col(e.i, b, k)]])); // the shade runs on from piece to piece
      g.line(e.l, { stroke: look.edge, thick: 2 * RY + 2.6 * g.px, cap: "butt" }).line(w(e.l), { stroke: ink(0.26), thick: 2 * RY, cap: "butt" });
      g.line(w(mv(0.2 * up)), { stroke: ink(0.06), thick: RY * 1.5, cap: "butt" }).line(w(mv(0.38 * up)), { stroke: ink(-0.12), thick: RY * 0.74, cap: "butt" });
      if (e.end) { const { p, d, n } = e.end, at = (r, s = 1) => range(28, (m) => { const w = (m / 28) * TAU, x = Math.cos(w) * r * 0.36 * s, y = Math.sin(w) * r; return [p[0] + d[0] * x + n[0] * y, p[1] + d[1] * x + n[1] * y]; }); g.poly(at(RY), { fill: col(e.i, 0, 0.16), stroke: look.edge, width: 1.5 }).line([0.72, 0.42, 0.16].map((k) => { const l = at(RY * k); return [...l, l[0]]; }), { stroke: col(e.i, 0, 0.5), width: 0.8 }); }
      g.line(e.hairs, { stroke: col(e.i, (a + b) / 2, 0.44), thick: Math.max(0.55, 0.8 * g.px), cap: "butt" });
    }
  });
}
export const settle = (t) => Math.exp(-t * 1.5) * Math.sin(t * 6.4) * 0.62;
