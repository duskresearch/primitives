// The balance and its hairspring as the pages on them need it: a spring that bends the way a real one bends, a rim with weights that move, and the pace that follows from both.
import { TAU, clamp, lerp, polar, rad, range, smooth, turn } from "../../engine/math.mjs";
import { mix, alpha as see, shade } from "../../engine/color.mjs";
import { balance, bar, bridge, circle, onPlane, rounded, screw, slab } from "./parts.mjs";

// ---- The spring at rest: a flat spiral of 11 turns, from the hub at radius A to the pinned end at radius B.
export const SPRING = { a: 13, b: 56, turns: 11 };
const { a: A, b: B, turns: N } = SPRING;
/** Radius of the resting spiral `psi` radians back from its pinned end, and the length of spring left from there to the hub. */
const radiusAt = (psi) => B - ((B - A) * psi) / (TAU * N), lengthTo = (psi) => { const q = TAU * N - psi; return A * q + ((B - A) * q * q) / (2 * TAU * N); };

function rest(a, b, turns, per) {
  const n = Math.round(turns * per), P = range(n + 1, (i) => polar(lerp(a, b, i / n), -TAU * turns * (1 - i / n))), l = [], q = [];
  for (let i = 0; i < n; i++) { const dx = P[i + 1][0] - P[i][0], dy = P[i + 1][1] - P[i][1]; l.push(Math.hypot(dx, dy)); q.push(Math.atan2(dy, dx)); }
  const k = q.map((v, i) => { if (!i) return 0; const d = v - q[i - 1]; return d - TAU * Math.round(d / TAU); });
  return { P, l, k, q0: q[0], end: P[n], long: l.reduce((s, v) => s + v, 0), bent: k.reduce((s, v) => s + v, 0) };
}
let last = { key: "" };
/** Points of the spring when the hub has turned by `angle`. Its length never changes and both ends are held, so every step bends by an equal share of the turn, plus what the side forces at the ends ask for.
 *  psi: how far back from the pinned end the spring is held instead. The coils crowd to one side as it winds, as they do in a real watch. */
export function coil(angle, { psi = 0, stud = 0, per = 36 } = {}) {
  const turns = N - psi / TAU, key = `${turns},${per}`, S = (last.key === key ? last : (last = { key, ...rest(A, radiusAt(psi), turns, per) })), n = S.l.length;
  const go = (m, fx, fy, out) => { // walk along the spring from the hub, held by a twist m and a side force fx, fy
    let x = A * Math.cos(-TAU * turns + angle), y = A * Math.sin(-TAU * turns + angle), q = S.q0 + angle; if (out) out.push([x, y]);
    for (let i = 0; i < n; i++) { if (i) q += S.k[i] + (m + fx * y - fy * x) * S.l[i]; x += S.l[i] * Math.cos(q); y += S.l[i] * Math.sin(q); if (out) out.push([x, y]); }
    return [x - S.end[0], y - S.end[1], q - S.q0 - S.bent];
  };
  const det = (M) => M[0][0] * (M[1][1] * M[2][2] - M[1][2] * M[2][1]) - M[0][1] * (M[1][0] * M[2][2] - M[1][2] * M[2][0]) + M[0][2] * (M[1][0] * M[2][1] - M[1][1] * M[2][0]);
  let v = [-angle / S.long, 0, 0];
  for (let it = 0; it < 6; it++) {
    const e = go(...v); if (Math.hypot(...e) < 0.02) break;
    const step = [1e-6, 1e-8, 1e-8], J = step.map((h, j) => { const w = [...v]; w[j] += h; return go(...w).map((z, i) => (z - e[i]) / h); }), D = det(J);
    v = v.map((z, j) => z - det(J.map((r, i) => (i === j ? e : r))) / D);
  }
  const out = []; go(...v, out);
  const at = stud - psi, c = Math.cos(at), s = Math.sin(at); return out.map(([x, y]) => [x * c - y * s, x * s + y * c]);
}

// ---- The pace. One swing takes as long as the square root of (how hard the wheel is to turn) over (how hard the spring pulls), both worked out from the parts as they are drawn.
export const WEIGHT = { n: 12, r: 6.6, long: 12, gap: 3, far: 24 }; // far: how far the weights can be drawn out. At the end of it the lever can still win back what they lose
const metal = (() => { const ring = (Math.PI / 2) * (98 ** 4 - 85 ** 4) * 9, arms = (3 * 9 * 9 * (85 ** 3 - 15 ** 3)) / 3; return ring + arms; })();
export const weightAt = (out) => 98 + WEIGHT.gap + WEIGHT.long / 2 + WEIGHT.far * out;
/** How hard a wheel of radius r is to turn: the metal in its rim and arms, and its weights. */
export const heft = (r = 98, out = 0) => metal * (r / 98) ** 4 + WEIGHT.n * Math.PI * WEIGHT.r ** 2 * WEIGHT.long * (weightAt(out) + r - 98) ** 2;
const inertia = (out) => heft(98, out);
export const PSI = [rad(16), rad(322)]; // the lever can slide this far along the last turn of the spring
/** Swings compared with the watch as it was set: 1 keeps time. out and pin run from 0 to 1. */
export const pace = (out, psi) => Math.sqrt((inertia(0) / inertia(out)) * (lengthTo(PSI[0]) / lengthTo(psi)));

// ---- The parts. th: how far the wheel has turned from rest, in radians.
/** Rim, arms, staff and weights. go: how fast it is turning, -1 to 1, drawn as the streak each weight leaves in a photograph. The first weight is blue, so that a turn can be followed. */
export function rim(w, K, { at: [x, y, z] = [0, 0, 0], r = 98, th = 0, out = 0, go = 0, alpha: a = 1 }) {
  const { g } = w, n = WEIGHT.n, R = weightAt(out) + r - 98, H = WEIGHT.long / 2, step = TAU / n, mid = z + 4.5;
  if (Math.abs(go) > 0.02) w.paint([x, y, mid], () => onPlane(w, [x, y, mid], () => {
    const long = (0.96 * Math.abs(go)) / n, q = g.ctx.createConicGradient?.(th + step / 2, 0, 0), ray = mix(K.gold, K.ink, 0.2); if (!q) return;
    const fade = [[0, 0.92], [0.12, 0.66], [0.35, 0.34], [0.65, 0.12], [1, 0]].map(([u, v]) => [u * long, see(ray, v * Math.abs(go) ** 1.3 * a)]);
    for (let i = 0; i < n; i++) for (const [u, c] of go < 0 ? [...fade, [1 / n - 1e-4, fade[4][1]]] : [[1e-4, fade[4][1]], ...fade.map(([u, c]) => [1 / n - u, c]).reverse()]) q.addColorStop(clamp(i / n + u), c);
    g.poly([circle(R + H - 0.6, 120), circle(R - H + 0.6, 120)], { fill: q, rule: "evenodd" });
  }), { layer: z + 7 });
  for (let i = 0; i < n; i++) {
    const q = th + (i + 0.5) * step, p = (r) => [...polar(r, q, [x, y]), mid], near = w.depth(p(R)) < w.depth([x, y, mid]), color = i ? K.brass : K.blue, layer = near ? z + 9.2 : z + 8.2, end = p(R + H), t = polar(WEIGHT.r * 0.86, q + Math.PI / 2);
    bar(w, K, p(r - 2), p(R - H + 1), 2.1, { color: K.steel, alpha: a, layer });
    bar(w, K, p(R - H), end, WEIGHT.r, { color, alpha: a, layer: layer + 0.1 });
    const face = Math.cos(q) * w.eye[0] + Math.sin(q) * w.eye[1];
    if (face > 0.25 && WEIGHT.r / g.px > 9) w.paint(end, () => g.line([w.p([end[0] + t[0], end[1] + t[1], mid]), w.p([end[0] - t[0], end[1] - t[1], mid])], { stroke: K.edge, thick: 2.2 * Math.hypot(w.eye[0], w.eye[1]), cap: "butt", alpha: a }), { layer: layer + 0.2 }); // the slot for the screwdriver
  }
  return balance(w, K, { at: [x, y, z], r, angle: th, dir: 0, screws: 0, roller: false, rollerZ: z + 40, alpha: a });
}

/** The hairspring, its hub and the steel block that holds its outer end. held: the energy in it, 0 to 1, shown as light. spin turns the whole of it, pinned end included. */
export function spring(w, K, { at: [x, y, z] = [0, 0, 0], th = 0, psi = 0, stud: foot = 0, spin = 0, held = 0, alpha: a = 1 }) {
  const { g } = w, high = 5, t = 1.2, top = z + high, hub = [circle(12.6, 48)], stud = foot + spin;
  slab(w, K, hub, { at: [x, y, z - 1], h: high + 1, color: K.gold, alpha: a, layer: top - 0.1 });
  w.paint([x, y, top], () => {
    const pts = [polar(10, th - TAU * (N - psi / TAU) + stud - psi), ...coil(th, { psi, stud, per: clamp(Math.round(20 / g.px), 40, 72) })], idle = psi > 0.01 ? range(80, (i) => { const u = (psi * (79 - i)) / 79; return polar(radiusAt(u), stud - u); }) : null;
    const lit = mix(shade(K.blue, -0.16), K.wind, held * 0.86), wall = mix(shade(K.blue, -0.48), shade(K.wind, -0.4), held * 0.8), down = w.p([x, y, z])[1] - w.p([x, y, top])[1];
    g.with({ alpha: a }, () => {
      for (const [line, c, side] of idle ? [[idle, K.steel, shade(K.steel, -0.3)], [pts, lit, wall]] : [[pts, lit, wall]]) {
        if (down / g.px > 0.8) { // the sides of the ribbon, from far to near, each lit by the way it faces
          const P = line.map((p) => w.p([x + p[0], y + p[1], top])), rows = new Map(), far = Math.max(1.5, down * 0.4);
          for (let i = 1; i < P.length; i++) {
            const dx = line[i][0] - line[i - 1][0], dy = line[i][1] - line[i - 1][1], e = -dy * w.eye[0] + dx * w.eye[1] > 0 ? 1 : -1, b = Math.round(Math.atan2(dx * e, -dy * e) * 6) / 6, c = w.tone([Math.cos(b), Math.sin(b), 0], side, 0.3), [p, q] = [P[i - 1], P[i]], row = Math.round((p[1] + q[1]) / far);
            if (!rows.has(row)) rows.set(row, new Map()); const m = rows.get(row); (m.get(c) ?? m.set(c, []).get(c)).push([p, q, [q[0], q[1] + down], [p[0], p[1] + down]]);
          }
          for (const k of [...rows.keys()].sort((p, q) => p - q)) for (const [c, qs] of rows.get(k)) g.poly(qs, { fill: c, stroke: c, width: 0.6 });
        }
        if (held > 0.02 && line === pts) onPlane(w, [x, y, top], () => { for (const [k, v] of [[11, 0.025], [9, 0.03], [7, 0.04], [5, 0.06], [3.4, 0.09], [2.2, 0.13]]) g.line(pts, { stroke: K.blue, thick: t * k, alpha: v * held, join: "bevel", blend: "screen" }); });
        onPlane(w, [x, y, top], () => g.line(line, { stroke: K.edge, thick: t + 0.8, alpha: 0.8, join: "bevel" }).line(line, { stroke: c, thick: t, join: "bevel" }).line(line, { stroke: shade(c, 0.8), thick: t * 0.34, alpha: 0.85, join: "bevel" }));
      }
    });
  }, { layer: top });
  slab(w, K, hub, { at: [x, y, top - 0.2], h: 1.2, color: K.gold, angle: th + spin, alpha: a, grooves: [8.4] });
  return slab(w, K, [rounded([[-4.4, -4.6], [7, -4.6], [7, 4.6], [-4.4, 4.6]], 1.5)], { at: [...polar(B, stud, [x, y]), z - 1], h: high + 6, color: K.steel, angle: stud, alpha: a });
}

/** The path the weights run along, and the shorter one they ran along before they were moved. */
export function track(w, K, { at: [x, y, z] = [0, 0, 0], out = 0, alpha: a = 1 }) {
  const { g } = w, mid = z + 4.5;
  return w.paint([x, y, mid], () => onPlane(w, [x, y, mid], () => { for (const [r, v] of [[weightAt(0), 0.42], [weightAt(out), 0.62]]) g.poly(circle(r, 120), { stroke: K.soft, width: 1, alpha: v * a }); }), { layer: z + 6.9 });
}

/** The nickel arm that reaches in over the rim and holds the spring's outer end. long: how far out it goes. */
export function arm(w, K, { at: [x, y, z] = [0, 0, 0], stud = 0, long = 168, alpha: a = 1 }) {
  const wide = (r) => lerp(9, 26, smooth((r - 60) / 80)), rs = [60, 66, 78, 92, 106, 120, 134, 148, long], side = (s) => rs.map((r) => [r, s * wide(r)]);
  bridge(w, K, { shape: rounded([...side(-1), ...side(1).reverse()], 5).map((p) => turn(p, stud)), at: [x, y, z], h: 8, stripes: 13, alpha: a, cast: 14 });
  return screw(w, K, { at: [...polar(136, stud, [x, y]), z + 8], r: 9, turn: 0.9, alpha: a });
}

/** The lever that sets the pace. It turns around the same center as the wheel, and two pins under it hold the spring. */
export function lever(w, K, { at: [x, y, z] = [0, 0, 0], psi, stud = 0, alpha: a = 1 }) {
  const q = stud - psi, r = radiusAt(psi), rs = (s) => [[22, 3.6], [r - 12, 3.2], ...range(9, (i) => polar(9.6, rad(158 - i * 17), [r, 0])), [r + 12, 3.2], [96, 3], [128, 2.6], [150, 4.4], [158, 5]].map(([p, v]) => [p, s * v]);
  for (const s of [-1, 1]) bar(w, K, [...polar(r + s * 2.6, q, [x, y]), z - 14], [...polar(r + s * 2.6, q, [x, y]), z + 1], 1.5, { color: K.gold, alpha: a, layer: z - 9 });
  return slab(w, K, [[...rs(-1), ...rs(1).reverse(), ...range(41, (i) => polar(17, rad(16 + (i * 328) / 40)))], circle(9, 40), circle(6.4, 32).map((p) => [p[0] + r, p[1]])], { at: [x, y, z], h: 4, color: K.steel, angle: q, alpha: a, cast: 12 });
}
