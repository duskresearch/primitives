import { TAU, clamp, hash, lerp, mod, phase, rad, range, smooth, spread } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { cell, wallColor } from "./parts.mjs";

// The valve between the heart and the aorta, as one surface in space. World: x right, y away, z up. 100 units are 12 millimeters.
// Each flap hangs from a curved line on the wall (z = H u²) and has a free edge of fixed length, two radii long: shut, it runs from
// the wall to the middle and back. Open, the same length lies along the wall. That is why the opening is a rounded triangle.
const R = 100, H = 105, TOP = 1.55 * H, SIXTY = Math.PI / 3, MID = [rad(90), rad(210), rad(330)], RC = 10.5, STROKE = 250, ROWS = 3;
const wrap = (a) => mod(a + Math.PI, TAU) - Math.PI;
const which = (th) => { let k = 0, u = 9; MID.forEach((m, i) => { const d = wrap(th - m) / SIXTY; if (Math.abs(d) < Math.abs(u)) { u = d; k = i; } }); return [k, clamp(u, -1, 1)]; };
// the wall bulges out behind each flap, above the line the flap hangs from
const inner = (th, z) => { const [, u] = which(th), a = H * u * u, t = clamp((z - a) / (TOP - a)); return R * (1 + 0.34 * Math.cos((u * Math.PI) / 2) * Math.sin(Math.PI * t) ** 0.9); };
const thick = (z) => (z < 0 ? lerp(17, 48, smooth(clamp(-z / 110))) : 17);
const pol = (r, th, z) => [r * Math.cos(th), r * Math.sin(th), z];
const mixP = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
/** A point of flap k: u runs along it (-1 to 1), v from the wall to the free edge. o: 0 shut to 1 open. leak: how far its edge has dropped. */
function flap(k, u, v, o, leak = 0) {
  const m = MID[k], th = m + u * SIXTY, w = Math.abs(u), c = Math.cos((u * Math.PI) / 2), A = pol(R, th, H * u * u);
  const soft = (Math.sqrt(w * w + 0.0002) - 0.0141) / 0.986, shut = pol(R * Math.hypot(0.5 * soft, 0.866 * w), m + Math.atan2(0.866 * u, 0.5 * soft + 1e-9), H * (1 - 0.15 * (1 - w))), open = pol(R * (1 - 0.07 * c), th, H * (1 - 0.05 * c)), rip = Math.sin(Math.PI * o) * 7 * Math.sin(3 * Math.PI * w) * (1 - w), d = (1 - w) ** 1.3 * leak * (1 - o);
  const F = mixP(shut, open, o); F[0] += Math.cos(m) * (rip + d * 34); F[1] += Math.sin(m) * (rip + d * 34); F[2] -= d * H * 0.62;
  const q = mixP([lerp(A[0], shut[0], 0.9), lerp(A[1], shut[1], 0.9), A[2] - 5 * c], pol(R * 0.965, th, (A[2] + open[2]) / 2), o); q[2] -= d * 22;
  const a = (1 - v) ** 2, b = 2 * v * (1 - v), e = v * v; return [0, 1, 2].map((i) => A[i] * a + q[i] * b + F[i] * e);
}
/** One slow beat: how open the valve is, how far the blood has moved (it ends one full stroke on, so it can repeat), and how full the pockets are. */
const pulse = (x) => ({ o: phase(x, 0, 0.24) * (1 - phase(x, 1.0, 1.5)), D: 1.07 * phase(x, 0.08, 1.05) - 0.07 * phase(x, 1.05, 1.35), c: 1 - phase(x, 0.03, 0.8) * (1 - phase(x, 1.0, 1.62)) });
const LASTS = 1.8;
// The wall is a mesh whose lines follow the curve each flap hangs from, so that crease stays a clean curve however close we get.
const NA = 84, MESH = new Map(), RAMPS = new Map();
const ramp = (c) => { if (!RAMPS.has(c)) { if (RAMPS.size > 400) RAMPS.clear(); RAMPS.set(c, range(129, (i) => shade(c, lerp(-0.62, 0.3, i / 128)))); } return RAMPS.get(c); };
function wallMesh(zb, zt) {
  const key = zb.toFixed(1) + "/" + zt.toFixed(1); if (MESH.has(key)) return MESH.get(key); if (MESH.size > 8) MESH.clear();
  const hi = Math.min(zt, TOP), low = [zb, ...[-300, -190, -120, -85, -55, -28].filter((z) => z > zb + 4)], crease = low.length + 2;
  const cols = range(NA, (i) => {
    const a = (i / NA) * TAU, [, u] = which(a), hang = Math.min(H * u * u, hi), ca = Math.cos(a), sa = Math.sin(a), z = [...low, ...range(2, (k) => (hang * k) / 2), ...range(7, (k) => lerp(hang, hi, k / 7)), hi, ...(zt > TOP + 1 ? [(hi + zt) / 2, zt] : [])];
    const normal = (q, f) => { const r = f(a, q), s = (f(a + 0.015, q) - f(a - 0.015, q)) / 0.03 / r; return [ca + s * sa, sa - s * ca, -(f(a, q + 1.5) - f(a, q - 1.5)) / 3]; }, outer = (x, q) => inner(x, q) + thick(q);
    // the flaps keep the light off the wall behind them
    const dim = z.map((q) => 1 - 0.24 * smooth(clamp((q - hang) / 22)) * (1 - smooth(clamp((q - 0.8 * H) / (0.45 * H)))));
    return { z, dim, in: z.map((q) => pol(inner(a, q), a, q)), out: z.map((q) => pol(outer(a, q), a, q)), ni: z.map((q, j) => (j === crease ? [normal(q + 2.5, inner), normal(q - 2.5, inner)] : Array(2).fill(normal(Math.min(q, hi > TOP - 1 ? 1e9 : hi - 2), inner)))), no: z.map((q, j) => (j === crease ? [normal(q + 2.5, outer), normal(q - 2.5, outer)] : Array(2).fill(normal(q, outer)))) };
  });
  MESH.set(key, cols); return cols;
}
// How cells pile up in a full pocket, where the tube is cut: each stands on the flap or on the cell below. u, v is the place on the flap under it.
const PILE = (() => {
  const S = [], out = []; for (let i = 0; i <= 90; i++) for (let j = 0; j <= 90; j++) { const p = flap(2, i / 90, j / 90, 0); if (Math.abs(p[1]) < 1.2) S.push([p[0], p[2], i / 90, j / 90]); }
  [27, 46, 65, 84, 101].forEach((x, c) => { const near = S.filter((q) => Math.abs(q[0] - Math.min(x, 95)) < 4); if (!near.length) return; const z0 = near.reduce((a, q) => a + q[1], 0) / near.length, q = near[near.length >> 1]; let floor = z0 + RC; while (floor < H && S.some((p) => Math.hypot(p[0] - x, p[1] - floor) < RC + 3.2)) floor += 1; for (let r = 0; r < 6; r++) { const id = out.length, z = floor + 6 * hash(c, 5) + r * 19 + 2.5 * spread(id, 6); if (z > 0.98 * H) break; if (inner(0, z) >= x + RC - 1) out.push({ x: x + 1 + 5 * spread(id, 4), y: RC + 15 * hash(id, 7), z, u: q[2], v: q[3], at0: flap(2, q[2], q[3], 0), stay: c === 3 && r < 2 ? r + 1 : 0 }); } });
  return out;
})();

export default {
  ask: "How does the heart keep blood from flowing backward?",
  live: true, still: 0.62,
  opening: { pitch: 56, yaw: -14, plane: 1, tall: 0, bare: 0, o: 0, D: 0, leak: 0, run: 0 },
  frame: [-160, -150, 320, 300], tall: [-165, -190, 330, 380],
  title: { set: { run: 1 }, frame: [-150, -128, 300, 268], tall: [-152, -215, 304, 380], room: [0.42, 0.02, 1.08, 1], at: "bl" },
  beats: [
    { say: "Three thin flaps meet edge to edge and shut the way out of the heart. The ring around them is about as wide as a quarter.", set: { pitch: 86, yaw: 0, bare: 1 }, frame: [-158, -158, 316, 316], tall: [-158, -225, 316, 400], at: "l" },
    { say: "The heart squeezes. Blood pushes from below and shoves the flaps aside. The red cells are drawn far too big.", set: { pitch: 74, yaw: 10, o: 1, D: 0.42 }, frame: [-115, -128, 230, 256], tall: [-116, -180, 232, 340], room: [0, 0, 0.56, 1], at: "r" },
    { say: "Cut the tube open. The flaps fold back toward the wall while blood rushes past. Nothing pulls them. They have no muscles of their own.", set: { pitch: 14, yaw: 0, plane: 0, tall: 1, o: 1, D: 0.8 }, frame: [-160, -165, 320, 320], tall: [-160, -210, 320, 420], room: [0.36, 0, 1, 1], at: "l" },
    { say: "Then the squeeze ends, and the blood above starts to fall back. Some of it drops in behind each flap.", set: { pitch: 18, yaw: 0, plane: 0, tall: 1, o: 0.56, D: 1.02 }, frame: [-160, -145, 320, 270], tall: [-160, -210, 320, 400], room: [0.36, 0, 1, 1], at: "l" },
    { say: "Each flap is a pocket, open at the top. The falling blood fills it, and it swells toward the middle.", set: { pitch: 12, yaw: 0, plane: 0, tall: 1, o: 0.1, D: 1 }, frame: [-52, -92, 200, 176], tall: [-46, -140, 196, 270], room: [0, 0, 0.65, 1], at: "r" },
    { say: "The blood that falls back shuts the door on itself.", size: "l", set: { pitch: 26, yaw: 0, plane: 0, tall: 1, D: 1 }, frame: [-185, -190, 370, 370], tall: [-160, -230, 320, 440], room: [0, 0, 0.62, 1], at: "r" },
    { say: "Three full pockets press against each other, and nothing gets back into the heart. The harder the blood pushes down, the tighter they hold.", set: { pitch: 66, yaw: -8, D: 1 }, frame: [-122, -112, 244, 226], tall: [-118, -172, 236, 360], room: [0.4, 0, 1.04, 1], at: "l" },
  ],
  play: { say: "Squeeze to send blood through. Then make it leak: pull one flap down until blood slips back.", set: { pitch: 20, yaw: 0, plane: 0, tall: 1, D: 1 }, frame: [-160, -160, 320, 310], tall: [-160, -210, 320, 420], room: [0, 0, 0.64, 1], at: "r" },
  handles: [{ key: "leak", min: 0, max: 1, label: "How far one flap has dropped", from: 8, keeps: true, at: (s) => view(s)(flap(2, 0, 1, 0, s.leak)).p, value: (s) => (s.leak < 0.02 ? "The flap is shut tight, and no blood slips back" : `The flap has dropped ${Math.max(1, Math.round(s.leak * 7.8))} millimeters, and blood slips back past it`) }],
  buttons: [{ name: "squeeze", label: "Squeeze", from: 8, lasts: LASTS, says: "The flaps swing open, blood goes through, and they fall shut behind it" }],
  thumb: 0, strip: [1, 3, 5, 6],
  draw(g, s, env) {
    const { look, t } = env, beatNow = pulse(mod(t, 2.4)), hit = env.since.squeeze < LASTS ? pulse(env.since.squeeze) : { o: 0, D: 0, c: 1 };
    const o = clamp(Math.max(lerp(s.o, beatNow.o, s.run), hit.o)), full = Math.min(lerp(1 - s.o, beatNow.c, s.run), hit.c), D = s.D + s.run * beatNow.D + hit.D, V = view(s), Y = (1 - phase(1 - s.plane, 0, 0.62)) * 215, zt = lerp(126, 420, phase(s.tall, 0.42, 1)), zb = lerp(-62, -520, phase(s.tall, 0.3, 1)), cp = Math.cos(rad(s.pitch)), sp = Math.sin(rad(s.pitch));
    const artery = mix(wallColor(look, "artery"), look.muscle, 0.35), items = [], cut = [], V0 = env.view, seen = (P) => { let a = 1e9, b = -1e9, c = 1e9, d = -1e9; for (const [x, y] of P) { if (x < a) a = x; if (x > b) b = x; if (y < c) c = y; if (y > d) d = y; } return b > V0[0] - 4 && a < V0[2] + 4 && d > V0[1] - 4 && c < V0[3] + 4; };
    // how bright a surface is, for a normal already turned to the camera. f: -1 looks at its other side
    const lum = (n, f = 1) => { const x = n[0] * f, up = (n[2] * cp + n[1] * sp) * f, to = (-n[1] * cp + n[2] * sp) * f; return clamp(((-0.5 * x + 0.62 * up + 0.6 * to) / (Math.hypot(x, up, to) || 1)) * 0.62 + 0.36); }, under = [], at = (c, v) => ramp(c)[Math.round(clamp(v) * 128)];
    // one patch of a surface, sliced by the cutting plane. I: how bright each corner is, so the light runs on smoothly from patch to patch
    const patch = (all, I, color, o1 = {}) => {
      let q = all; if (o1.face) { const n = cross(q); if ((-n[1] * cp + n[2] * sp) * o1.face <= 0) return; }
      if (q.some((p) => p[1] < -Y)) { const out = [], hitAt = []; q.forEach((p, i) => { const r = q[(i + 1) % q.length], a = p[1] + Y, b = r[1] + Y; if (a >= 0) out.push(p); if (a >= 0 !== b >= 0) { const c = mixP(p, r, a / (a - b)); out.push(c); hitAt.push(c); } }); if (o1.sliced && hitAt.length === 2) cut.push(hitAt.map(V.flat)); q = out; if (q.length < 3) return; }
      const P = q.map(V.flat); if (!seen(P)) { if (o1.outline) under.push(P); return; }
      const E = all.map(V.flat), m = (I[0] + I[1] + I[2] + I[3]) / 4, du = (I[1] + I[2] - I[0] - I[3]) / 2, dv = (I[2] + I[3] - I[0] - I[1]) / 2, x0 = (E[0][0] + E[1][0] + E[2][0] + E[3][0]) / 4, y0 = (E[0][1] + E[1][1] + E[2][1] + E[3][1]) / 4;
      const ux = (E[1][0] + E[2][0] - E[0][0] - E[3][0]) / 2, uy = (E[1][1] + E[2][1] - E[0][1] - E[3][1]) / 2, vx = (E[2][0] + E[3][0] - E[0][0] - E[1][0]) / 2, vy = (E[2][1] + E[3][1] - E[0][1] - E[1][1]) / 2, det = ux * vy - uy * vx;
      let paint = at(color, m);
      if (Math.abs(det) > 0.3 && Math.abs(du) + Math.abs(dv) > 0.022) { // the light changes across a patch along one line: find it, and run the color along it
        const bx = (du * vy - dv * uy) / det, by = (dv * ux - du * vx) / det, B = Math.hypot(bx, by), s0 = E.map(([x, y]) => (bx * (x - x0) + by * (y - y0)) / B), lo = Math.min(...s0), up = Math.max(...s0);
        if (B * (up - lo) < 1.5) paint = g.linear([x0 + (bx / B) * lo, y0 + (by / B) * lo], [x0 + (bx / B) * up, y0 + (by / B) * up], [[0, at(color, m + B * lo)], [1, at(color, m + B * up)]]);
      }
      items.push([q.reduce((a, p) => a + V.depth(p), 0) / q.length + (o1.near ?? 0), () => g.poly(P, { fill: paint, stroke: Math.abs(du) + Math.abs(dv) < 0.05 ? at(color, m) : paint, width: 0.9 })]); if (o1.outline) under.push(P);
    };
    // seen from above, the narrow neck under the bulges is behind them, and so is the blood under a shut valve
    const neck = -85 * phase(s.pitch, 58, 65), sunk = 1 - phase(s.pitch, 40, 60) * phase(Y, 90, 200) * phase(1 - o, 0.8, 1);
    const turnW = -rad(s.yaw), th = (i) => (i / NA) * TAU, flesh = mix(look.muscle, artery, 0.5), low = mix(mix(look.muscle, artery, 0.25), look.deep, 0.42), high = mix(artery, look.deep, 0.24);
    g.poly(range(48, (i) => { const p = V.turn(pol(R, (i / 48) * TAU, zb)); return V.flat([p[0], Math.max(p[1], -Y), p[2]]); }), { fill: look.deep });
    const cols = wallMesh(zb, zt).map((c) => ({ z: c.z, in: c.in.map(V.turn), out: Y > 2 ? c.out.map(V.turn) : null, li: c.ni.map((n, j) => n.map((v) => lum(V.turn(v), -1) * c.dim[j])), lo: Y > 2 ? c.no.map((n) => n.map((v) => lum(V.turn(v)))) : null }));
    const CREASE = cols[0].z.length - (zt > TOP + 1 ? 10 : 8); // the rows below this one lie under the flaps
    for (let i = 0; i < NA; i++) { const A = cols[i], B = cols[(i + 1) % NA]; for (let j = 0; j < A.z.length - 1; j++) {
      if (A.z[j + 1] - A.z[j] < 0.3 && B.z[j + 1] - B.z[j] < 0.3) continue; const zm = (A.z[j] + A.z[j + 1] + B.z[j] + B.z[j + 1]) / 4;
      if (sunk > 0.01 || j >= CREASE) patch([A.in[j], B.in[j], B.in[j + 1], A.in[j + 1]], [A.li[j][0], B.li[j][0], B.li[j + 1][1], A.li[j + 1][1]], zm < 0 ? low : high, { face: -1, near: -70 });
      if (Y > 2) patch([A.out[j], B.out[j], B.out[j + 1], A.out[j + 1]], [A.lo[j][0], B.lo[j][0], B.lo[j + 1][1], A.lo[j + 1][1]], zm < 0 ? flesh : artery, { face: 1, outline: true, near: neck * (1 - smooth(clamp((zm - 0.25 * H) / (0.2 * H)))) });
    } }
    const rim = mix(artery, look.bone, 0.3), flatUp = Array(4).fill(lum([0, 0, 1])); for (let i = 0; i < NA; i++) { const a = th(i), b = th(i + 1), z = zt, r = (x, e) => V.turn(pol(inner(x, z) + e, x, z)), T = thick(z); patch([r(a, 0), r(b, 0), r(b, T), r(a, T)], flatUp, rim, { near: 8, outline: true }); }
    // the flaps
    const NU = 26, NV = 6, U = (i) => -1 + (2 * i) / NU, minus = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], times = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
    for (let k = 0; k < 3; k++) {
      const lk = k === 2 ? s.leak : 0, grid = range(NU + 1, (i) => range(NV + 1, (j) => V.turn(flap(k, U(i), j / NV, o, lk)))), N = range(NU + 1, (i0) => { const i = Math.min(NU - 1, Math.max(1, i0)); return range(NV + 1, (j) => times(minus(grid[i + 1][j], grid[i - 1][j]), minus(grid[i][Math.min(NV, j + 1)], grid[i][Math.max(0, j - 1)]))); });
      const L = [-1, 1].map((f) => N.map((row) => row.map((n, j) => lum(n, f) * lerp(0.74, 1.04, j / NV))));
      for (let i = 0; i < NU; i++) for (let j = 0; j < NV; j++) { const q = [grid[i][j], grid[i + 1][j], grid[i + 1][j + 1], grid[i][j + 1]], n = cross(q), l = L[-n[1] * cp + n[2] * sp < 0 ? 0 : 1]; patch(q, [l[i][j], l[i + 1][j], l[i + 1][j + 1], l[i][j + 1]], look.bone, { sliced: true, near: 5 }); }
      for (let i = 0; i < NU; i++) { const a = grid[i][NV], b = grid[i + 1][NV]; if (a[1] < -Y || b[1] < -Y) continue; const P = [V.flat(a), V.flat(b)]; items.push([(V.depth(a) + V.depth(b)) / 2 + 5.5, () => g.line(P, { stroke: look.edge, thick: 5.6, alpha: 1, cap: "round" })]); items.push([(V.depth(a) + V.depth(b)) / 2 + 17, () => g.line(P, { stroke: shade(look.bone, 0.4), thick: 3.4, cap: "round" })]); }
    }
    // two of the three bulges have a hole: the heart's own supply of blood starts here
    for (const k of [0, 2]) { const ring = range(20, (i) => { const a = (i / 20) * TAU, x = MID[k] + (Math.cos(a) * 8.5) / (R * 1.25), z = 1.1 * H + Math.sin(a) * 8.5; return V.turn(pol(inner(x, z), x, z)); }), n = MID[k] - turnW; if (ring.every((p) => p[1] > -Y) && Math.sin(n) * cp - 0 > -sp * 0.2) items.push([V.depth(ring[0]) - 50, () => g.poly(ring.map(V.flat), { fill: look.deep, stroke: shade(artery, 0.2), width: 1.4 })]); }
    // blood. Once the tube stands cut open, a cell is either behind the cut and whole, or not there at all
    const done = phase(1 - s.plane, 0.6, 0.92);
    const drop = (p, i, a = 1, r = RC, lift = r * 0.6) => { const q = V.turn(p), k = a * lerp(clamp((q[1] + Y - 1) / 9), q[1] > 0.02 * Math.hypot(q[0], q[1]) ? 1 : 0, done); if (k <= 0.02) return; const at = V.flat(q); if (at[0] < V0[0] - 14 || at[0] > V0[2] + 14 || at[1] < V0[1] - 14 || at[1] > V0[3] + 14) return; items.push([V.depth(q) + lift, () => cell(g, look, { at, r: r * (0.9 + 0.2 * hash(i, 3)), tilt: 12 + 48 * hash(i, 1), rot: hash(i, 2) * TAU + D * 1.6 * (hash(i, 5) - 0.5) + 0.06 * Math.sin(t * 1.7 + i), oxygen: 1, dim: 0.06 + 0.22 * hash(i, 4), alpha: k })]); };
    const pin = phase(1 - o, 0.3, 1), M = 46, zlo = -330, far = 300, top = H + 13, split = 0.42 * H;
    for (let n = 0; n < ROWS; n++) for (let i = 0; i < M; i++) {
      const x = mod(n + (i + 0.5) / M + D, ROWS), Z = zlo + x * STROKE, f = clamp(Math.min(x, ROWS - x) * 7), z = Z > split ? (Z < split + far ? lerp(Z, top + ((Z - split) * (far - top + split)) / far, pin) : Z) : Z > split - far ? lerp(Z, -15 - ((split - Z) * (far - 15 - split)) / far, pin) : Z;
      // with nothing but the flaps to show, the blood above them has risen out of the tube
      const rise = Z > split ? z + s.bare * 330 * (0.7 + 0.6 * hash(i, 11)) : z, ang = i * 2.39996, rho = Math.sqrt(mod(i * 0.7548 + 0.31, 1)) * 0.84, near = clamp(1 - Math.abs(z - H * 0.75) / (H * 0.7)), r = rho * R * lerp(1, lerp(0.3, 1, o), near * (1 - pin)); if (rise > zt + 60 || z < zb) continue;
      drop(pol(r, ang, rise + 1.4 * Math.sin(t * 2 + i)), i, f * clamp((zt + 60 - rise) / 12) * clamp((z - zb) / 14) * (Z > split ? 1 : sunk));
    }
    // blood behind the flaps: it falls in from above and comes to rest in the pockets, and a squeeze washes most of it out again
    const wash = (rest, id, a, stay, lift) => {
      const e = phase(stay ? 1 - s.bare : full * (1 - s.bare), 0.04 + 0.32 * hash(id, 8), 0.64 + 0.32 * hash(id, 8)), from = pol(R * (0.25 + 0.5 * hash(id, 10)), a, 300 + 210 * hash(id, 9)), side = 1 - (1 - e) ** 2;
      let p = [lerp(from[0], rest[0], side), lerp(from[1], rest[1], side), lerp(from[2], rest[2], e)]; const r = Math.hypot(p[0], p[1]), q = Math.atan2(p[1], p[0]), most = inner(q, p[2]) - RC - 1; if (r > most) p = pol(most, q, p[2]);
      drop(p, id, clamp((zt + 40 - p[2]) / 30), RC, lift);
    };
    for (let k = 0; k < 3; k++) for (let i = 0; i < (k ? 12 : 18); i++) {
      const id = 100 + k * 30 + i, lay = i % 3, u = 0.74 * (2 * mod(i * 0.618 + 0.2, 1) - 1) * (1 - 0.12 * lay) * (1 - 0.4 * o), v = lerp(lerp(0.14, 0.78, mod(i * 0.7548 + 0.1, 1)), 0.6, o * 0.7), lk = k === 2 ? s.leak : 0, Q = flap(k, u, v, o, lk), a = MID[k] + u * SIXTY;
      // it lies on the flap: off the surface by its own size, never through the wall
      let N = cross([Q, flap(k, u + 0.02, v, o, lk), flap(k, u + 0.02, v + 0.02, o, lk), flap(k, u, v + 0.02, o, lk)]); const nl = Math.hypot(...N) || 1, sg = N[2] + (N[0] * Math.cos(a) + N[1] * Math.sin(a)) * 0.6 < 0 ? -1 : 1, off = RC + 1.5 + lay * 19 * (1 - o); N = N.map((c) => (c / nl) * sg * off);
      wash([Q[0] + N[0], Q[1] + N[1], Math.min(Q[2] + N[2], H * 1.12)], id, a, i < 6, k ? undefined : 6 - 16 * o);
    }
    for (const k of [1, 2]) PILE.forEach((c, i) => {
      const side = k === 2 ? 1 : -1, id = 200 + k * 40 + i, Q = flap(k, side * c.u, c.v, o, k === 2 ? s.leak : 0), x = c.x + Math.abs(Q[0]) - Math.abs(c.at0[0]), z = c.z + Q[2] - c.at0[2];
      // two cells drift in the gap behind an open flap
      const p = c.stay ? [lerp(c.x, 109, o), lerp(z, H * (0.32 + 0.24 * c.stay) + 5 * Math.sin(t * 1.3 + c.stay * 2 + k), o)] : [x, Math.min(z, H * 1.05)]; if (c.stay && o < 0.999) p[0] = lerp(x, 109, o);
      // when the tube closes again, they sink and scatter through the whole pocket
      const q = phase(Y, 40, 210); p[1] *= 1 - 0.35 * q;
      wash([side * p[0], lerp(c.y, RC, o) - q * (14 + 58 * hash(id, 12)), p[1]], id, side > 0 ? 0.25 : Math.PI - 0.25, !!c.stay, 45 * (1 - o) + 6);
    });
    // what slips back past a flap that has dropped
    if (s.leak > 0.02) for (let i = 0; i < 12; i++) { const x = mod(i / 12 + t * 0.42, 1), wide = (0.3 + 1.5 * x) * 12, z = lerp(1.5 * H, -2.1 * H, x), g0 = 15 * s.leak, a = (1 - o) * clamp(s.leak * 14 - i) * clamp(Math.min(x * 6, (1 - x) * 5)); drop([g0 + (hash(i, 21) - 0.5) * wide * 2, 13 + hash(i, 22) * wide, z], 300 + i, a, RC * 0.95, 70); }
    if (under.length) g.poly(under, { stroke: look.edge, width: 3.4 });
    items.sort((a, b) => a[0] - b[0]); for (const it of items) it[1]();
    // the faces made by the cut: the wall, then the flaps in section
    if (Y < 200) {
      const edgeX = (z, e, side) => { let x = R; for (let i = 0; i < 6; i++) { const r = inner(Math.atan2(-Y, side * x) + turnW, z) + e; x = Math.sqrt(Math.max(0, r * r - Y * Y)); } return side * x; }, zz = [...range(9, (i) => lerp(zb, -120, i / 9)), ...range(56, (i) => lerp(-120, Math.min(zt, 180), i / 55)), zt];
      const y0 = V.flat([0, -Y, -70])[1], y1 = V.flat([0, -Y, 40])[1], paint = g.linear([0, y0], [0, y1], [[0, shade(look.muscle, -0.06)], [1, mix(artery, look.bone, 0.22)]]);
      for (const side of [-1, 1]) {
        const out = zz.map((z) => V.flat([edgeX(z, thick(z), side), -Y, z])), inn = zz.map((z) => V.flat([edgeX(z, 0, side), -Y, z])), face = [...out, ...[...inn].reverse()];
        if (Math.max(...out.map((p) => Math.abs(p[0]))) < 1) continue;
        g.poly(face, { fill: paint, stroke: look.edge, width: 1.6 });
        g.with({ clip: face }, () => { const lay = (k) => out.map((p, i) => [lerp(inn[i][0], p[0], k), p[1]]); g.line([lay(0.3), lay(0.62)], { stroke: shade(look.muscle, -0.35), width: 0.9, alpha: 0.45 }); g.line(lay(0.06), { stroke: look.bone, thick: 2.4, alpha: 0.7 }); });
      }
      if (Y < 0.01 && Math.abs(s.yaw) < 0.01) { cut.length = 0; for (const k of [1, 2]) { const lk = k === 2 ? s.leak : 0, sd = k === 2 ? 1 : -1; cut.push(range(29, (j) => { const v = j / 28; let a = -0.02, b = 1; for (let n = 0; n < 13; n++) { const c = (a + b) / 2; flap(k, sd * c, v, o, lk)[1] > 0 ? (b = c) : (a = c); } return V(flap(k, sd * b, v, o, lk)).p; })); } }
      g.line(cut, { stroke: look.edge, thick: 6.8, cap: "round" }).line(cut, { stroke: shade(look.bone, 0.12), thick: 4.8, cap: "round" });
    }
  },
  notes: {
    answer: "Blood itself works the valves. Each one is a ring of thin flaps with no muscle of its own. The two on the way out open when the heart squeezes and blood pushes the flaps aside. When the squeeze ends, blood starts to fall back, fills the pockets behind the flaps, and presses their edges together. The way back is shut.",
    meet: [["A doctor's stethoscope", "The lub-dub of a heartbeat comes from valves shutting. Lub is the two between the upper and lower chambers. Dub is the two on the way out."], ["Your forearm", "Long veins have valves too, with two small flaps. When your arm muscles squeeze, blood moves on, and the flaps keep it from sinking back toward your hand."], ["Leonardo da Vinci", "Around 1513 he drew the swirls that form in the bulges behind the flaps, and planned a glass model to watch them."], ["The other two doors", "The valves between upper and lower chambers have strings on their edges, tied to small muscles, so they cannot turn inside out like an umbrella."]],
    number: ["100,000", "Times each valve in your heart opens and shuts in a day, at 70 beats a minute."],
    wrong: ["The heart opens and shuts its valves with muscles.", "The flaps are thin sheets that swing whichever way blood pushes them. The heart's muscle pushes the blood, and the blood moves the flaps."],
    about: { name: "Heart valve", wiki: "https://en.wikipedia.org/wiki/Heart_valve" }, see: ["water/check-valve", "body/heartbeat", "music/brass-valve", "body/blood-pressure"],
  },
};

function cross(q) { const a = [0, 1, 2].map((i) => q[2][i] - q[0][i]), b = [0, 1, 2].map((i) => q[3][i] - q[1][i]); return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
/** The camera: turn() into view space (x right, y away, z up), flat() onto the page, depth() toward the reader. */
function view(s) {
  const cy = Math.cos(rad(s.yaw)), sy = Math.sin(rad(s.yaw)), cp = Math.cos(rad(s.pitch)), sp = Math.sin(rad(s.pitch)), z0 = H / 2;
  const turn = ([x, y, z]) => [x * cy - y * sy, x * sy + y * cy, z], flat = ([x, y, z]) => [x, -((z - z0) * cp + y * sp)], depth = ([, y, z]) => -y * cp + z * sp, f = (p) => ({ p: flat(turn(p)) });
  return Object.assign(f, { turn, flat, depth });
}
