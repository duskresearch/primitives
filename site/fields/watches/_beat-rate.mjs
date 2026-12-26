// A wheel that keeps its own diary: a brush on the rim paints one stroke on a moving strip of paper at every swing, which is at every tick.
// The paper moves 320 units for each second of the watch and has a pair of holes for each tenth of a second, so lengths on it are times.
import { TAU, clamp, hash, lerp, mod, polar, rad, range, smooth, solve, wobble } from "../../engine/math.mjs";
import { alpha as see, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { bar, circle, onPlane, slab } from "./parts.mjs";
import { WEIGHT, arm, heft, rim, spring } from "./_balance-wheel.mjs";

export const AMP = rad(270), PAPER = { run: 320, half: 42, z: -16, roll: 96 / TAU, reach: 36, ink: 30 };
const sizes = new Map(), FIRST = TAU / WEIGHT.n / 2;
/** The radius of a wheel that makes `rate` swings a second on the same spring. To swing in half the time it has to be four times easier to turn. */
export const sizeOf = (rate) => { const k = Math.round(rate * 100) / 100; if (!sizes.has(k)) sizes.set(k, solve((r) => heft(r) / heft(98) - (5 / k) ** 2, 30, 180)); return sizes.get(k); };

/** The wheel after n swings: x is its angle against the watch, v its speed (1 in the middle of a normal swing).
 *  hit: { ago: swings since the watch was turned, turn: how far }. A sudden turn moves the watch and leaves the wheel behind, so the wheel goes on from where it was, with the speed it had.
 *  late: how much later every tick comes from then on, as a part of a swing. */
export function swing(n, hit) {
  if (!hit || !hit.turn || hit.ago < 0) return { x: AMP * Math.sin(Math.PI * n), v: Math.cos(Math.PI * n), late: 0, odd: 0 };
  const m = n - hit.ago, b = AMP * Math.sin(Math.PI * m) - hit.turn, a = AMP * Math.cos(Math.PI * m), q = m - Math.atan2(b, a) / Math.PI, k = Math.round(q), big = 1 + (Math.hypot(a, b) / AMP - 1) * Math.exp(-hit.ago / 14);
  return { x: AMP * big * Math.sin(Math.PI * (n - q)), v: big * Math.cos(Math.PI * (n - q)), late: q - k, odd: mod(k, 2) };
}
/** The strokes on the paper, newest first. age and due are in swings: how long ago the brush came past, and how long ago it would have without the turn. */
export function strokes(n, count, hit) {
  const { late, odd } = swing(n, hit), out = [];
  for (let k = Math.floor(n - Math.min(0, late)); k > n - count; k--) {
    const after = hit && n - k < hit.ago + 1e-9, age = n - k - (after ? late : 0);
    if (age >= -0.02) out.push({ k, age, due: n - k, dir: mod(k + (after ? odd : 0), 2) ? -1 : 1, after });
  }
  return out;
}

/** A path for the paper, from the brush outward: [[length, how many degrees it bends upward], ...]. cuts: where a straight piece can end. */
export function bend(segs) {
  const P = [[0, 0, 0, 0]]; let a = 0, x = 0, z = 0, s = 0;
  for (const [long, turn] of segs) { if (long < 0.5) continue; const m = Math.max(1, Math.ceil(Math.abs(turn) / 3.5)), l = long / m, d = rad(turn) / m; for (let i = 0; i < m; i++) { const k = Math.abs(d) < 1e-6 ? 1 : Math.sin(d / 2) / (d / 2); x += k * l * Math.cos(a + d / 2); z += k * l * Math.sin(a + d / 2); a += d; s += l; P.push([x, z, a, s]); } }
  const N = P.length - 1, at = (s) => { let lo = 0, hi = N - 1; while (lo < hi) { const m = (lo + hi + 1) >> 1; P[m][3] <= s ? (lo = m) : (hi = m - 1); } const p = P[lo], q = P[lo + 1], u = (s - p[3]) / (q[3] - p[3]); return [lerp(p[0], q[0], u), lerp(p[1], q[1], u), lerp(p[2], q[2], u)]; };
  return Object.assign(at, { cuts: P.map((p) => p[3]), long: s });
}
const FLAT = bend([[1200, 0]]);

/** The strip, the drum with teeth that pulls it along, and everything written on it.
 *  o: { r: radius of the wheel, rate, n: swings made so far, hit, turn: which way the strip points, path, ghost: show where late strokes should have been, grid } */
export function paper(w, K, o) {
  const { r, rate, n, hit, turn = 0, path = FLAT, long = path.long, ghost = 0, grid = 0, alpha: a = 1 } = o, { g } = w, { half: H, run, roll, z: Z, ink } = PAPER, R = r + PAPER.reach, per = run / rate, c = Math.cos(turn), q = Math.sin(turn);
  const P = (s, y, lift = 0) => { let x, z, t; if (s < 0) { t = -s / roll; x = -roll * Math.sin(t); z = roll * (Math.cos(t) - 1); } else [x, z, t] = path(s), (t = -t); x += R - lift * Math.sin(t); z += Z + lift * Math.cos(t); return [x * c - y * q, x * q + y * c, z]; }, at = (s, y, lift) => w.p(P(s, y, lift));
  const drum = (y0, y1, rr, color) => { const e = (y) => [R * c - y * q, R * q + y * c, Z - roll]; bar(w, K, e(y0), e(y1), rr, { color, alpha: a, layer: Z - 1 }); };
  drum(-60, 60, 4, K.steel); drum(-48, 48, roll - 0.8, K.brass);
  const tau = n / rate, cream = K.enamel, black = mix(K.edge, K.ground, 0.35), near = g.px < 0.3;
  return w.paint([0, 0, Z], () => g.with({ alpha: a }, () => {
    const cuts = [...range(8, (i) => -roll * 1.7 * (1 - i / 8)), ...path.cuts], quads = [];
    for (let i = 1; i < cuts.length; i++) {
      const [s, e] = [cuts[i - 1], cuts[i]], A = P(s, -H), B = P(e, -H), C = P(e, H), D = P(s, H), u = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], v = [D[0] - A[0], D[1] - A[1], D[2] - A[2]], N = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...N) || 1, m = N.map((k) => k / l), up = w.faces(m);
      const [pa, pb, pc, pd] = [A, B, C, D].map(w.p), dx = pb[0] - pa[0], dy = pb[1] - pa[1], over = i < cuts.length - 1 ? (1.4 * g.px) / (Math.hypot(dx, dy) || 1) : 0;
      quads.push({ i, d: w.depth([(A[0] + C[0]) / 2, (A[1] + C[1]) / 2, (A[2] + C[2]) / 2]), p: [pa, [pb[0] + dx * over, pb[1] + dy * over], [pc[0] + dx * over, pc[1] + dy * over], pd], c: up ? w.tone(m, cream) : w.tone(m.map((k) => -k), shade(cream, -0.2)) });
    }
    if (o.folds) quads.sort((p, q) => q.d - p.d); // far to near, needed only where the paper hangs in front of itself
    const thin = 1.1, seen = [-0.75 * roll, ...cuts.filter((s) => s > -0.7 * roll)], edge = [-H, H].map((y) => seen.map((s) => at(s, y))), low = edge.map((l) => l.map(([a, b]) => [a, b + thin / 2]));
    g.line(low, { stroke: K.edge, thick: thin + 2 * g.px, cap: "butt" }).line(low, { stroke: shade(cream, -0.5), thick: thin, cap: "butt" });
    for (const { p, c } of quads) g.poly(p, { fill: c }); g.line(edge, { stroke: shade(cream, 0.6), width: 1, cap: "butt" });
    const band = (s, t, y = H) => [at(s - t, -y), at(s + t, -y), at(s + t, y), at(s - t, y)], S0 = -roll * 1.5;
    // the printed lines: one across for each second, set halfway between two strokes, and finer ones for the tenths
    const tenth = [], full = []; for (let j = Math.floor(tau * 10 + 2); ; j--) { const s = run * (tau - j / 10); if (s > long - 5) break; if (s > S0) tenth.push(s); } for (let j = Math.floor(tau + 2); ; j--) { const s = run * (tau - j + 0.5 / rate); if (s > long) break; if (s > S0) full.push(s); }
    if (grid > 0.01) g.poly(tenth.map((s) => band(s, 0.35, ink + 1)), { fill: K.leather, alpha: 0.7 * grid });
    g.poly(full.map((s) => band(s, 0.9)), { fill: K.leather });
    // the strokes
    const W = 4.4, wide = Math.asin(ink / R), T = wide / (AMP * Math.PI), bodies = [], hairs = [], dry = [], pale = [], fine = g.px < 0.62;
    // one stroke: a round wet start, a body, and a dry end where the hairs of the brush part. Every second one runs the other way
    const line = (list, { k, dir }, age, out, plain) => {
      const now = clamp((age + T) / (2 * T)) * 2 - 1, id = mod(k, 2 * Math.round(rate)), N = near ? 34 : 14, split = out ? 0.12 : 1, end = Math.min(now, split), C = (u) => { const y = dir * u * ink; return [per * (age - T * u) + Math.sqrt(R * R - y * y) - R, y]; };
      const half = (u) => W * Math.sqrt(1 - clamp((-0.86 - u) / 0.14) ** 2) * (1.05 - 0.13 * (u + 1)) * (out ? 1 : 1 - 0.8 * smooth((u - 0.2) / 0.8)), pt = (u, v) => { const [s, y] = C(u), e = near ? 0.07 * wobble(u * 9 + id * 7, v > 0 ? 3 : 4) * Math.abs(v) : 0; return at(s + (v + e * Math.sign(v)) * half(u), y); };
      if (now <= -0.98) return;
      const us = range(N + 1, (i) => lerp(-1, end, (i / N) ** 1.4)); list.push([...us.map((u) => pt(u, -1)), ...us.reverse().map((u) => pt(u, 1))]);
      if (!out || now < split + 0.05) return;
      for (let j = 0, J = near ? 13 : 6; j < J; j++) {
        const e = Math.min(now, 0.56 + 0.46 * hash(j, id + 11)), v0 = -1 + (2 * j) / J, v1 = v0 + 2 / J, m = (v0 + v1) / 2, h = 1 / J, us = near ? [0, 0.2, 0.45, 0.7, 0.88, 1] : [0, 0.5, 1], side = (q) => us.map((t) => pt(lerp(split - 0.12, e, t), m * (1 - 0.1 * t) + q * h * (1.3 - 1.02 * t ** 1.2 - (t === 1 ? 0.26 : 0))));
        out.push([...side(-1), ...side(1).reverse()]);
        if (near && !plain && hash(j, id + 50) > 0.35) dry.push(range(4, (i) => pt(lerp(split + 0.3 * hash(j, id + 70) - 0.12, -0.5 * hash(j, id + 90) - 0.05, i / 3), v1)));
      }
    };
    const all = strokes(n, (long + 40) / per + 1, hit).filter((q) => q.age * per < long - 14);
    if (ghost > 0.01) { for (const q of all) if (q.after) line(pale, q, q.due, pale, 1); g.poly(pale, { fill: K.brass, alpha: 0.75 * ghost }); }
    for (const q of all) line(bodies, q, q.age, fine ? hairs : null);
    g.poly(bodies, { fill: black }); if (fine) g.poly(hairs, { fill: black }); if (dry.length) g.line(dry, { stroke: cream, width: 0.8, alpha: 0.5 });
    // the holes, with a tooth of the drum in each one that is still over it
    const hole = (s, y, rr) => range(near ? 24 : 12, (i) => { const t = (i / (near ? 24 : 12)) * TAU; return at(s + rr * Math.cos(t), y + rr * Math.sin(t)); }), dark = mix(K.ground, K.edge, 0.5);
    const holes = tenth.flatMap((s) => [-1, 1].map((k) => hole(s, k * 36.4, 2.9))); g.poly(holes, { fill: dark }); if (near) g.poly(holes, { stroke: shade(cream, -0.35), width: 0.8 });
    for (const s of tenth) if (s > -24 && s < 17) for (const k of [-1, 1]) g.poly(hole(s, k * 36.4, 2.1), { fill: shade(K.steel, 0.2), stroke: K.edge, width: 0.7 });
  }), { layer: Z + 0.1 });
}

/** The brush: a steel holder on the blue weight and a pointed tuft that bends down to the paper and trails behind the turn. q: its angle, v: how fast it goes. */
export function brush(w, K, { r, q, v = 0, alpha: a = 1 }) {
  const { g } = w, at = (rr, side, z) => { const [x, y] = polar(rr, q); return [x - side * Math.sin(q), y + side * Math.cos(q), z]; }, lag = -5 * clamp(v, -1, 1), layer = 9.25;
  bar(w, K, at(r + 14, 0, 4.5), at(r + 25, 0, 3.4), 3.7, { color: K.steel, alpha: a, layer });
  return w.paint(at(r + 30, 0, 0), () => {
    const B = [r + 24.5, 0, 3.4], M = [r + 34, lag * 0.2, 1], E = [r + 36.5, lag, PAPER.z + 0.5], pts = range(13, (i) => { const t = i / 12, f = (j) => (1 - t) ** 2 * B[j] + 2 * t * (1 - t) * M[j] + t * t * E[j]; return w.p(at(f(0), f(1), f(2))); });
    const wide = (t) => 4.2 * (1 + 0.5 * Math.sin(Math.PI * Math.min(1, t * 1.15)) * 0.5) * (1 - t ** 2.4) + 0.5, L = [], Q = []; pts.forEach((p, i) => { const o = pts[Math.max(0, i - 1)], e = pts[Math.min(12, i + 1)], l = Math.hypot(e[0] - o[0], e[1] - o[1]) || 1, h = wide(i / 12); L.push([p[0] - ((e[1] - o[1]) / l) * h, p[1] + ((e[0] - o[0]) / l) * h]); Q.push([p[0] + ((e[1] - o[1]) / l) * h, p[1] - ((e[0] - o[0]) / l) * h]); });
    g.poly([...L, ...Q.reverse()], { fill: g.linear(pts[0], pts[12], [[0, K.leather], [0.36, shade(K.leather, -0.25)], [0.52, K.edge], [1, K.edge]]), stroke: K.edge, width: 1, alpha: a });
    g.line(pts.slice(1, 9).map((p, i) => [p[0] - 0.8, p[1] - 0.9 + i * 0.05]), { stroke: shade(K.leather, 0.5), width: 1, alpha: 0.6 * a });
  }, { layer: layer + 0.1 });
}

/** What the eye sees of a wheel at full speed: the rim stays sharp, the arms melt into a haze, and the blue weight and the brush leave a trail. */
function spun(w, K, { r, q, v, fast, span }) {
  const { g } = w, s = -Math.sign(v) * span * clamp(Math.abs(v)), inner = r * 0.867;
  slab(w, K, [circle(r, 120), circle(inner, 100)], { at: [0, 0, 0], h: 9, color: K.gold, layer: 8.9, grooves: [r * 0.93] });
  w.paint([0, 0, 9], () => onPlane(w, [0, 0, 9], () => g.circle([0, 0], inner, { fill: g.radial([0, 0], inner, [[0, see(K.gold, 0.5)], [0.4, see(K.gold, 0.24)], [1, see(K.gold, 0.14)]]), alpha: fast })), { layer: 8.8 });
  return w.paint([0, 0, 5], () => onPlane(w, [0, 0, 5], () => { for (let i = 1; i <= 26; i++) for (const [R, thick, c, k] of [[r + 9, 11, K.blue, 0.085], [r + 29, 7, K.leather, 0.062]]) g.arc([0, 0], R, q, q + s * (i / 26) ** 1.4, { stroke: c, thick: thick * (1 - 0.3 * (i / 26)), alpha: k * fast, cap: "butt" }); }), { layer: 9.6 });
}

/** One whole watch with its paper, in a space of its own. x, y: where its middle is on the page. yaw: which way the paper runs, in degrees. turn: how far the watch has been turned since, in radians. */
export function rig(g, K, o) {
  const { x = 0, y = 0, pitch = 60, yaw = 0, rate = 5, n = 0, hit, turn = 0, reach = 168, alpha: a = 1, amp = 1, blur = 0 } = o, r = sizeOf(rate), Y = rad(yaw) + turn, S = swing(n, hit); S.x *= amp; S.v *= amp;
  const th = S.x + Y;
  g.with({ alpha: a }, () => {
    const w = space(g, { yaw: 0, pitch, at: [x, y + 14 * Math.cos(rad(pitch))] });
    o.under?.(w, { r, Y });
    paper(w, K, { ...o, r, rate, n, hit, turn: Y, alpha: 1 });
    const fast = blur * clamp(Math.abs(S.v)); if (fast > 0.03) spun(w, K, { r, q: th, v: S.v, fast, span: Math.min(1.25, (AMP * Math.PI * rate) / 60) });
    rim(w, K, { r, th: th - FIRST, go: S.v, alpha: 1 - 0.8 * fast }); brush(w, K, { r, q: th, v: S.v, alpha: 1 - 0.55 * fast });
    spring(w, K, { at: [0, 0, 19], th: S.x, stud: Math.PI, spin: Y, held: clamp((S.x / AMP) ** 2) });
    arm(w, K, { at: [0, 0, 29], stud: Math.PI + Y, long: reach });
    o.more?.(w, { r, Y, th, S });
    w.done();
  });
}

/** The paper a watch has used, folded back and forth into a pile. R: where the paper comes down, low and top: heights of the floor and of the pile. */
export function pile(w, K, { R, Y, low, top, long = 128 }) {
  const { g } = w, c = Math.cos(Y), q = Math.sin(Y), H = PAPER.half, at = (x, y, z) => w.p([x * c - y * q, x * q + y * c, z]), cream = K.enamel, fold = 3.6, N = Math.max(0, Math.round((top - low) / fold));
  const tone = (x, y) => w.tone([x * c - y * q, x * q + y * c, 0], cream), front = [[c, q], [-c, -q]].findIndex(([x, y]) => w.faces([x, y, 0])) ? -1 : 1, side = w.faces([q, -c, 0]) ? -1 : 1, F = tone(front, 0), S = tone(0, side);
  w.paint([0, 0, low], () => { const p = at(R + long / 2, 0, low); g.shadow([p[0] + 14, p[1] + 5], 120, 44, 0.75); }, { layer: low - 1 });
  return w.paint([(R + long / 2) * c, (R + long / 2) * q, low], () => {
    for (let i = 0; i < N; i++) {
      const z = low + i * fold, z1 = z + fold, j = (k) => 2.2 * (hash(i, k) - 0.5), x0 = R + j(1), x1 = R + long + j(2), y = side * (H + 0.5 * j(3)), e = front > 0 ? x1 : x0, dark = 0.1 * hash(i, 4);
      g.poly([at(x0, y, z), at(x1, y, z), at(x1, y, z1), at(x0, y, z1)], { fill: shade(S, -dark), stroke: shade(S, -0.42), width: 0.7 });
      g.poly([at(e, -H, z), at(e, H, z), at(e, H, z1), at(e, -H, z1)], { fill: shade(F, -dark), stroke: shade(F, -0.42), width: 0.7 });
    }
    if (N) g.poly([at(R, -H, top), at(R + long, -H, top), at(R + long, H, top), at(R, H, top)], { fill: w.tone([0, 0, 1], cream), stroke: K.edge, width: 1 });
  }, { layer: low });
}
/** A steel post that holds the arm up from the floor. up: how far the whole stand still has to rise. */
export function post(w, K, { Y, reach, low, up = 0 }) {
  const p = polar(reach - 30, Y + Math.PI);
  bar(w, K, [...p, low + up], [...p, low + up + 7], 44, { color: K.nickel, layer: low }); return bar(w, K, [...p, low + up + 7], [...p, 30 + up], 8, { layer: low + 1 });
}
/** Lettering cut into the arm. */
export function cut(w, K, text, { Y, at = 104, size = 21 }) {
  return w.paint([0, 0, 37.2], () => onPlane(w, [0, 0, 37.2], (g) => g.with({ rot: -Y }, () => { g.type(text, [-at, 1.4], size, { fill: shade(K.nickel, 0.7), alpha: 0.7 }); g.type(text, [-at, 0.7], size, { fill: K.edge }); }), true), { layer: 40 });
}
/** The watch's own clock in seconds, folded so that it never runs far: two seconds hold a whole number of swings and of pairs, at every rate. */
export const fold = (v) => mod(v + 1, 2) - 1;
