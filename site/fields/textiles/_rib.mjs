// The geometry of a ribbed cuff, and of the wooden hand that goes through it.
import { TAU, add, clamp, lerp, mod, perp, range, smooth, sub, through, unit } from "../../engine/math.mjs";
import { shade } from "../../engine/color.mjs";
import { LOOP, R, knit } from "./parts.mjs";

export const N = 32, ROWS = 14, [W, H] = LOOP, ALL = N * W; // stitches around (two raised, two sunken), rows, and how long the cloth is, measured along its folds
export const purl = (c) => mod(c, 4) > 1;
// A bent strip takes the shape whose slope swings like a sine. Its length never changes, only its width. th is its steepest slope.
const K = 64, fold = (th) => { const x = [0], z = [0]; for (let i = 0; i < K; i++) { const a = -th * Math.sin((TAU * (i + 0.5)) / K); x.push(x[i] + Math.cos(a) / K); z.push(z[i] + Math.sin(a) / K); } const lo = Math.min(...z), hi = Math.max(...z); return { th, x: x.map((v) => v / x[K]), z: z.map((v) => (v - (lo + hi) / 2) * 4 * W), wide: x[K], half: ((hi - lo) / 2) * 4 * W }; };
const FOLDS = range(481, (i) => fold(0.02 + (1.62 * i) / 480)); // from flat to tightly folded
/** The fold that makes the cloth this wide, as a share of its full length. */
export const foldFor = (share) => { let a = 0, b = FOLDS.length - 1; while (a < b) { const m = (a + b) >> 1; if (FOLDS[m].wide > share) a = m + 1; else b = m; } return FOLDS[a]; };
export const REST = 0.49, OPEN = 0.985; // how wide the cloth is when nothing pulls it, and when its folds are flat
const at = (f, u) => { const v = (u - 1) / 4, k = Math.floor(v), s = (v - k) * K, i = Math.min(K - 1, Math.floor(s)), t = s - i; return [k + lerp(f.x[i], f.x[i + 1], t), lerp(f.z[i], f.z[i + 1], t), -f.th * Math.sin((TAU * s) / K)]; };

// ---- The wooden hand, for stretching gloves. s is the height above the wrist, x to the right. 52 units are 1 cm.
const finger = (b, t, wb, wt) => { const d = unit(sub(t, b)), n = [d[1], -d[0]], side = (k) => through([add(b, n, wb * k), add([lerp(b[0], t[0], 0.45), lerp(b[1], t[1], 0.45)], n, wb * 0.97 * k), add(t, n, wt * k)], 6), a0 = Math.atan2(n[1], n[0]); return [...side(1).slice(0, -1), ...range(13, (i) => { const a = a0 + (Math.PI * i) / 12; return [t[0] + wt * Math.cos(a), t[1] + wt * 1.12 * Math.sin(a)]; }), ...side(-1).reverse().slice(1)]; };
export const HAND = [...through([[190, -2600], [164, -900], [152, -420], [126, -130], [122, -20], [146, 100], [188, 250], [208, 380]], 6), ...finger([164, 470], [196, 700], 46, 35), ...finger([62, 505], [76, 850], 49, 39), ...finger([-42, 510], [-50, 905], 50, 41), ...finger([-146, 490], [-176, 815], 48, 39), ...through([[-198, 440], [-202, 380], [-206, 342]], 4), ...finger([-222, 215], [-286, 398], 46, 37).slice(4), ...through([[-258, 180], [-206, 90], [-146, 6], [-126, -60], [-130, -150], [-154, -420], [-166, -900], [-190, -2600]], 6)];
export const THICK = 84, TOP = 960;
const SHARP = range(200, (i) => { const s = -900 + (i / 199) * (900 + TOP); let l = 1e9, r = -1e9; for (let k = 0; k < HAND.length; k++) { const a = HAND[k], b = HAND[(k + 1) % HAND.length]; if ((a[1] - s) * (b[1] - s) <= 0 && a[1] !== b[1]) { const x = lerp(a[0], b[0], (s - a[1]) / (b[1] - a[1])); l = Math.min(l, x); r = Math.max(r, x); } } return l < r ? [l, r] : [0, 0]; });
// cloth can't follow a sharp corner, such as the tip of the thumb, so it meets a softer outline
const EDGE = SHARP.map((_, i) => { let l = 0, r = 0, w = 0; for (let j = -8; j <= 8; j++) { const q = SHARP[clamp(i + j, 0, 199)], m = 9 - Math.abs(j); l += q[0] * m; r += q[1] * m; w += m; } return [l / w, r / w]; });
const edge = (s) => { const f = clamp(((s + 900) / (900 + TOP)) * 199, 0, 198.999), i = Math.floor(f), t = f - i; return [lerp(EDGE[i][0], EDGE[i + 1][0], t), lerp(EDGE[i][1], EDGE[i + 1][1], t)]; };

// ---- The cuff. Each row is a ring: a circle when it hangs free, an oval when it lies around the hand.
const round = (a, b) => Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b)));
/** pull: 0 (at rest) to 1 (folds flat). hand: how high the wrist stands above the rim of the cuff, or null. */
export function rings(pull, hand) {
  const free = lerp(REST, OPEN, pull) * ALL, raw = range(ROWS + 1, (r) => {
    if (hand == null) return { p: free, x: 0, e: 1 };
    const s = -r * H - hand, e = edge(s), a0 = (e[1] - e[0]) / 2, held = smooth(clamp((a0 - 4) / 50)); if (held <= 0) return { p: free, x: 0, e: 1 };
    let p = free; for (let i = 0; i < 4; i++) { const f = foldFor(p / ALL), pad = f.half * 0.8 + R; p = Math.max(free, Math.min(OPEN * ALL, round(a0 + pad, THICK * 0.62 + pad))); }
    const pad = foldFor(p / ALL).half * 0.8 + R; return { p, x: (held * (e[0] + e[1])) / 2, e: lerp(1, (THICK * 0.62 + pad) / (a0 + pad), held) };
  });
  // knitted cloth can't step from narrow to wide at once, so it lies in a smooth curve over the hand
  const soft = (k) => raw.map((_, i) => { let s = 0, w = 0; for (let j = -3; j <= 3; j++) { const q = raw[clamp(i + j, 0, ROWS)], m = 4 - Math.abs(j); s += q[k] * m; w += m; } return s / w; }), P = soft("p"), X = soft("x"), E = soft("e");
  return P.map((p, i) => { const e = clamp(E[i], 0.2, 1), a = p / round(1, e), M = 72, tab = range(M + 1, (k) => { const t = (k / M) * TAU; return [a * Math.sin(t), -a * e * Math.cos(t), 0, 0, 0]; }); for (let k = 1; k <= M; k++) tab[k][2] = tab[k - 1][2] + Math.hypot(tab[k][0] - tab[k - 1][0], tab[k][1] - tab[k - 1][1]); const L = tab[M][2]; for (let k = 0; k <= M; k++) { const t = (k / M) * TAU, n = unit([Math.sin(t) * e, -Math.cos(t)]); tab[k][2] /= L; tab[k][3] = n[0]; tab[k][4] = n[1]; } return { f: foldFor(p / ALL), a, b: a * e, x: X[i], tab, M }; });
}
/** A point of the cloth in space: u stitches around from the front, y down from the rim, z out from its middle. Gives [across, away, up, nx, ny, how far out it lies]. */
export function spot(R3, u, y, z) {
  const r = clamp(y / H, 0, ROWS - 0.001), i = Math.floor(r), t = r - i, one = (g) => { const [v, d, a] = at(g.f, u), w = mod(v * (4 / N), 1) * g.M, k = Math.min(g.M - 1, Math.floor(w)), q = w - k, A = g.tab[k], B = g.tab[k + 1], nx = lerp(A[3], B[3], q), ny = lerp(A[4], B[4], q), ca = Math.cos(a), sa = Math.sin(a), o = d + ca * z, l = -sa * z; return [g.x + lerp(A[0], B[0], q) + nx * o - ny * l, lerp(A[1], B[1], q) + ny * o + nx * l, nx * ca + ny * sa, ny * ca - nx * sa, d]; };
  const a = one(R3[i]), b = one(R3[i + 1]); return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), -y, lerp(a[2], b[2], t), lerp(a[3], b[3], t), lerp(a[4], b[4], t)];
}
// every row of stitches laid flat, and the finishing yarn that runs through the top loops and keeps them from slipping out
const FLAT = range(ROWS, (r) => { const l = knit({ cols: N, rows: ROWS, row: ROWS - 1 - r, purl: (c) => purl(mod(c, N)), n: 12 }); if ((ROWS - 1 - r) % 2) l.reverse(); return l.map(([x, y, z]) => [x / W, y + ROWS * H - 4, z]); });
const LAST = range(N * 12 + 1, (i) => { const u = i / 12; return [u, 9 + 1.5 * Math.cos(u * TAU), 6.6 * Math.sin(u * TAU) * (purl(Math.floor(u) % N) ? -1 : 1)]; });
/** The yarns of the cuff for strands(). tell: 0-1 (knit columns lighter, purl columns darker). Gives { back, front }: the far half and the near half. */
export function cuff(look, R3, pitch, tell = 0, rows = ROWS) {
  const s = Math.sin(pitch), c = Math.cos(pitch), back = [], front = [], top = smooth((s - 0.72) / 0.26), deep = Math.ceil((2.3 * Math.max(...R3.slice(0, 5).map((q) => q.b)) * s) / (H * Math.max(c, 0.01))) + 2, put = (line, n, far) => { // rows of the far half that the near half hides are left out
    const Q = line.map(([u, y, z]) => spot(R3, u, y, z)), P = Q.map(([x, y, h]) => [x, -(y * s + h * c), h * s - y * c]);
    const T = Q.map((q, i) => { const inside = smooth(q[4] * 1.6 + 0.5), k = 1 - 2 * inside, lit = (-0.5 * q[3] - 0.62 * q[4]) * k, side = 0.02 + 0.2 * (lit - 0.3) - inside * 0.2 + (q[5] / 60) * k * 0.3, down = 0.16 - Math.min(1, -q[2] / 260) * 0.62 - 0.1 * q[3]; return lerp(side, down, top) + tell * (0.24 * Math.tanh(Math.cos((line[i][0] - 1) * (TAU / 4)) * 5) - 0.06); });
    let run = 0; for (let i = 0, m = 0; i < line.length - 1; i += n, m++) { const e = Math.min(line.length - 1, i + n), a = Math.max(0, i - 1), b = Math.min(line.length, e + 2), seg = P.slice(a, b), q = Q[Math.round((i + e) / 2)]; if (q[1] <= 0 || far) (q[1] > 0 ? back : front).push({ pts: seg, color: look.yarn, tone: (j) => { const k = Math.min(T.length - 2, a + Math.floor(j)), t = clamp(a + j - k); return lerp(T[k], T[k + 1], t); }, start: run, over: m % 2 }); for (let j = a + 1; j <= Math.min(line.length - 1, a + n); j++) run += Math.hypot(P[j][0] - P[j - 1][0], P[j][1] - P[j - 1][1]); }
  };
  for (let r = 0; r < rows; r++) put(FLAT[r], 6, r < deep); put(LAST, 12, true); return { back, front };
}
/** The wooden hand, seen from the front. up: how high its wrist stands. */
export function woodenHand(g, look, up, pitch) {
  const c = look.wood, s = Math.sin(pitch), k = Math.cos(pitch), put = (y) => HAND.map(([x, h]) => [x, -(y * s + (h + up) * k)]), T = THICK / 2, face = put(-T), n = 9;
  for (let i = n; i > 0; i--) g.poly(put(lerp(-T, T, i / n)), { fill: shade(c, 0.34 - 0.1 * (i / n)), stroke: i === n ? look.edge : undefined, width: 1.6 });
  g.poly(face, { fill: g.linear([-300, 0], [240, 0], [[0, shade(c, 0.3)], [0.35, shade(c, 0.12)], [0.75, c], [1, shade(c, -0.2)]]) });
  g.with({ clip: face }, () => {
    g.line(range(26, (i) => { const x = -300 + i * 21; return range(52, (j) => { const h = -1500 + j * 48; return [x + 7 * Math.sin(h / 190 + i * 0.5) + (i % 3) * 5 + 26 * Math.exp(-(((h - 230) / 90) ** 2)) * Math.sin((x + 40) / 60), -(-T * s + (h + up) * k)]; }); }), { stroke: shade(c, -0.42), width: 0.9, alpha: 0.42 });
    g.line([...face, face[0]], { stroke: shade(c, 0.55), thick: 15, alpha: 0.35 }).with({ at: [7, 9] }, () => g.line([...face, face[0]], { stroke: shade(c, -0.4), thick: 9, alpha: 0.35 }));
  });
  return g.line([...face, face[0]], { stroke: look.edge, width: 1.3 });
}
