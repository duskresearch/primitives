import { TAU, add, clamp, hash, lerp, phase, polar, range, through, wobble } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { ball, molecule, pack, pull } from "./parts.mjs";

// One red blood cell in water that runs from fresh to salty. Its skin keeps the same area (135 square microns), and its volume follows
// the salt outside, so the shape is worked out: a dented disc in blood, a ball when full, a spiky burr when dry. Micron = 40 units.
const U = 40, AREA = 135, V0 = 94, SOLID = 0.42; // V0: volume in blood, cubic microns. SOLID: the share of it that is no use to osmosis
const form = (m) => [lerp(0.207, 2, m), lerp(2.003, 0, m), lerp(-1.123, 0, m)]; // Evans and Fung's measured disc at 0, a sphere at 1
const half = (m, a) => { const [c0, c1, c2] = form(m), u = Math.sin(a) ** 2; return 0.5 * Math.cos(a) * (c0 + c1 * u + c2 * u * u); };
const TABLE = range(41, (i) => { const m = i / 40; let area = 0, vol = 0; for (let j = 0; j < 400; j++) { const a = (j / 400) * Math.PI, b = ((j + 1) / 400) * Math.PI, r0 = Math.sin(a), r1 = Math.sin(b), z0 = half(m, a), z1 = half(m, b); area += Math.PI * (r0 + r1) * Math.hypot(r1 - r0, z1 - z0); vol += Math.PI * ((r0 + r1) / 2) ** 2 * (z0 - z1); } const R = Math.sqrt(AREA / area); return { m, R, vol, V: vol * R ** 3 }; });
const FULL = TABLE[40].V, saltAt = (x) => 0.9 * Math.exp(x / (x < 0 ? 420 : 260)), volume = (S) => V0 * (SOLID + (1 - SOLID) * (0.9 / S));
const INKS = [[0, 15], [7, 24], [14, 33], [23, 43], [38, 50], [50, 57], [66, 70]]; // from which tone on, and which step of the ramp
/** Shape for a volume: m how round, R its radius, q how spiky. */
const shapeFor = (S) => { const V = Math.min(FULL, volume(S)); if (V >= TABLE[0].V) { const i = Math.max(1, TABLE.findIndex((e) => e.V >= V - 1e-6)), a = TABLE[i - 1], b = TABLE[i], k = clamp((V - a.V) / (b.V - a.V)); return { m: lerp(a.m, b.m, k), R: lerp(a.R, b.R, k), q: 0 }; }
  const q = clamp((TABLE[0].V - V) / 40), m = 0.5 * q, i = m * 40, a = TABLE[Math.floor(i)], b = TABLE[Math.ceil(i)]; return { m, R: Math.cbrt(V / lerp(a.vol, b.vol, i % 1)), q }; };
const N1 = 46, N2 = 92, DIR = range(N1 + 1, (i) => range(N2 + 1, (j) => { const a = (i / N1) * Math.PI, b = (j / N2) * TAU; return [Math.sin(a) * Math.cos(b), Math.sin(a) * Math.sin(b), Math.cos(a)]; }));
const dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit3 = (v) => { const l = Math.hypot(...v) || 1; return v.map((q) => q / l); };
const TIPS = range(30, (i) => { const z = 1 - (2 * (i + 0.5)) / 30, a = i * 2.39996, r = Math.sqrt(1 - z * z); return [r * Math.cos(a), r * Math.sin(a), z]; });
const BUMP = DIR.map((row) => row.map((v) => TIPS.reduce((s, p, i) => s + (0.8 + 0.4 * hash(i, 4)) * Math.exp(-(Math.acos(clamp(dot3(v, p), -1, 1)) ** 2) / (2 * 0.15 ** 2)), 0)));
const HOLE = unit3([0.46, 0.888, 0.06]), E1 = unit3([HOLE[1], -HOLE[0], 0]), E2 = [HOLE[1] * E1[2] - HOLE[2] * E1[1], HOLE[2] * E1[0] - HOLE[0] * E1[2], HOLE[0] * E1[1] - HOLE[1] * E1[0]];
const L = unit3([-0.52, -0.62, 0.6]), HALFWAY = unit3([L[0], L[1], L[2] + 1]), RAMPS = new Map();
const ramp = (look, pale) => { const key = Math.round(pale * 12); if (!RAMPS.has(key)) { const b = mix(shade(look.oxygen, -0.06), mix(look.cream, look.oxygen, 0.42), (key / 12) * 0.75), st = [[0, mix(b, look.edge, 0.62)], [0.3, mix(shade(b, -0.24), look.edge, 0.12)], [0.62, b], [0.84, mix(b, look.cream, 0.26)], [1, mix(b, look.cream, 0.8)]]; RAMPS.set(key, range(72, (i) => { const u = i / 71, n = Math.max(1, st.findIndex((e) => e[0] >= u)); return mix(st[n - 1][1], st[n][1], (u - st[n - 1][0]) / (st[n][0] - st[n - 1][0])); })); } return RAMPS.get(key); };
/** Draws a cell in water with S percent of salt. torn 0-1 opens its skin. */
function cell(g, look, c, S, { t = 0, k = 1, torn = 0, seed = 0, lean = 48, roll = -20 } = {}) {
  const { m, R, q } = shapeFor(S), T = ((lean + 5 * Math.sin(t * 0.5 + seed)) * Math.PI) / 180, Q = ((roll + 4 * Math.sin(t * 0.37 + seed * 2)) * Math.PI) / 180, ct = Math.cos(T), st = Math.sin(T), cq = Math.cos(Q), sq = Math.sin(Q), ctx = g.ctx, col = ramp(look, torn * 0.8), sc = R * U * k;
  const place = ([x, y, z]) => { const v = y * ct - z * st, w = y * st + z * ct; return [c[0] + sc * (x * cq - v * sq), c[1] - sc * (x * sq + v * cq), sc * w]; };
  const gap = (f) => { const u = ((f / TAU) * 13 + 26) % 1; return torn * 0.7 * (0.26 + 0.74 * Math.abs(Math.cos(f)) ** 2.4 + 0.1 * (Math.abs(2 * u - 1) - 0.5)); }, cut = [];
  const P = DIR.map((row, i) => row.map((v, j) => { let d = v; if (torn > 0) { const h = dot3(v, HOLE), a = dot3(v, E1), b = dot3(v, E2), f = Math.atan2(b, a), w = gap(f); if (Math.acos(clamp(h, -1, 1)) < w) { cut.push(i * 1000 + j); d = range(3, (n) => HOLE[n] * Math.cos(w) + (E1[n] * Math.cos(f) + E2[n] * Math.sin(f)) * Math.sin(w)); } }
    const s = Math.hypot(d[0], d[1]), z = m > 0.999 ? d[2] : half(m, (i / N1) * Math.PI), up = 1 + q * 0.24 * BUMP[i][j] - q * 0.05; return place([d[0] * up, d[1] * up, z * up]); })), gone = new Set(cut);
  // smooth light: each corner of the mesh has its own tone, and a face is cut finer where the tone runs fast
  const o = place([0, 0, 0]), tone = P.map((row, i) => row.map((v, j) => { let n; if (torn > 0 || i === 0 || i === N1) { const q = place(torn > 0 ? DIR[i][j] : [0, 0, i ? -1 : 1]); n = unit3([q[0] - o[0], q[1] - o[1], q[2] - o[2]]); } else { const a = P[i + 1][j], b = P[i - 1][j], d = row[(j + 1) % N2], e = row[(j - 1 + N2) % N2], ti = [a[0] - b[0], a[1] - b[1], a[2] - b[2]], tj = [d[0] - e[0], d[1] - e[1], d[2] - e[2]]; n = unit3([tj[1] * ti[2] - tj[2] * ti[1], tj[2] * ti[0] - tj[0] * ti[2], tj[0] * ti[1] - tj[1] * ti[0]]); } return clamp((0.5 + 0.5 * dot3(n, L)) ** 1.25 * 0.86 + Math.max(0, dot3(n, HALFWAY)) ** 26 * 0.24) * 71; }));
  const front = [], back = [], flip = range(N1, () => new Array(N2));
  for (let i = 0; i < N1; i++) for (let j = 0; j < N2; j++) { const a = P[i][j], b = P[i][j + 1], d = P[i + 1][j + 1], e = P[i + 1][j]; if (torn > 0 && gone.has(i * 1000 + j) && gone.has(i * 1000 + j + 1) && gone.has((i + 1) * 1000 + j) && gone.has((i + 1) * 1000 + j + 1)) { flip[i][j] = 0; continue; }
    const p = [d[0] - a[0], d[1] - a[1], d[2] - a[2]], r = [e[0] - b[0], e[1] - b[1], e[2] - b[2]], n = unit3([p[1] * r[2] - p[2] * r[1], p[2] * r[0] - p[0] * r[2], p[0] * r[1] - p[1] * r[0]]), out = n[2] * SIDE; flip[i][j] = out > 0 ? 1 : -1; if (out <= 0 && !(torn > 0)) continue;
    const deep = 71 * (0.12 + 0.34 * (0.5 + 0.5 * dot3(n, L) * -SIDE)); (out > 0 ? front : back).push([a, b, d, e, a[2] + b[2] + d[2] + e[2], ...(out > 0 ? [tone[i][j], tone[i][j + 1], tone[i + 1][j + 1], tone[i + 1][j]] : [deep, deep, deep, deep])]); }
  // printed in flat inks, like the atoms: each face is cut exactly where one tone gives way to the next
  const ink = (pts, c) => { ctx.beginPath(); pts.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); ctx.fillStyle = ctx.strokeStyle = c; ctx.fill(); ctx.stroke(); };
  const paint = (list, col) => { list.sort((a, b) => a[4] - b[4]); ctx.lineWidth = 0.9 * g.px; ctx.lineJoin = "round"; const gleam = []; for (const [a, b, d, e, , ta, tb, td, te] of list) { const lo = Math.min(ta, tb, td, te), hi = Math.max(ta, tb, td, te); let n = INKS.length - 2; while (n && INKS[n][0] > lo) n--; ink([a, b, d, e], col[INKS[n][1]]);
    for (n++; n < INKS.length && INKS[n][0] < hi; n++) { const T = INKS[n][0], V = [[a, ta], [b, tb], [d, td], [e, te]], cutout = []; V.forEach(([p, v], k) => { const [q, w] = V[(k + 1) % 4]; if (v >= T) cutout.push(p); if (v >= T !== w >= T) { const u = (T - v) / (w - v); cutout.push([p[0] + (q[0] - p[0]) * u, p[1] + (q[1] - p[1]) * u]); } }); if (cutout.length > 2) { if (n === INKS.length - 1) gleam.push(cutout); else ink(cutout, col[INKS[n][1]]); } } } for (const p of gleam) ink(p, col[INKS.at(-1)[1]]); };
  ctx.save(); ctx.lineCap = "round"; ctx.strokeStyle = look.edge; ctx.lineWidth = 3.6 * g.px; ctx.beginPath();
  for (let i = 0; i < N1; i++) for (let j = 0; j < N2; j++) { const f = flip[i][j]; if (f !== 1) continue; if (flip[i][(j + 1) % N2] !== 1) { ctx.moveTo(P[i][j + 1][0], P[i][j + 1][1]); ctx.lineTo(P[i + 1][j + 1][0], P[i + 1][j + 1][1]); } if (flip[i][(j + N2 - 1) % N2] !== 1) { ctx.moveTo(P[i][j][0], P[i][j][1]); ctx.lineTo(P[i + 1][j][0], P[i + 1][j][1]); } if (i + 1 < N1 && flip[i + 1][j] !== 1) { ctx.moveTo(P[i + 1][j][0], P[i + 1][j][1]); ctx.lineTo(P[i + 1][j + 1][0], P[i + 1][j + 1][1]); } if (i && flip[i - 1][j] !== 1) { ctx.moveTo(P[i][j][0], P[i][j][1]); ctx.lineTo(P[i][j + 1][0], P[i][j + 1][1]); } }
  ctx.stroke(); if (torn > 0) paint(back, ramp(look, torn * 0.25)); paint(front, col); ctx.restore();
  if (torn > 0) { const lip = range(61, (i) => { const f = (i / 60) * TAU, w = gap(f); return place(range(3, (n) => HOLE[n] * Math.cos(w) + (E1[n] * Math.cos(f) + E2[n] * Math.sin(f)) * Math.sin(w))).slice(0, 2); }); g.line(lip, { stroke: look.edge, width: 3.4, alpha: clamp(torn * 5) }).line(lip, { stroke: mix(look.oxygen, look.cream, 0.62), width: 1.5, alpha: clamp(torn * 5) }); }
  return place(HOLE);
}
/** An arrow with a body, w pixels wide. */
function fat(g, look, a, b, w, al) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), W = w * g.px; if (L < W * 0.3) return; const u = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], n = [-u[1], u[0]], h = Math.min(L * 0.7, W * 1.9), q = (k, s) => add(add(a, u, k), n, s); g.poly([q(0, -W / 2), q(L - h, -W / 2), q(L - h, -W * 1.2), b, q(L - h, W * 1.2), q(L - h, W / 2), q(0, W / 2)], { fill: look.cream, stroke: look.edge, width: 1.6, join: "round", alpha: al }); }
const INSIDE = (look) => mix(look.cream, look.oxygen, 0.2); // the color of the salty water inside the cell, up close
const SIDE = 1; // which way round the mesh is wound

// ---- the skin, up close. x runs through it (minus is outside), y along it. Oxygen is 10 units, so the skin is about true to scale
const CX = -300, R1 = TABLE[40].R * U, ZOOM = 60, STEP = 27, PERIOD = 5;
const hub = (tall) => (tall ? [0, CX - R1] : [CX - R1, 0]);
const near = (x, y, w, h) => [CX - R1 + x, y, w, h], nearT = (x, y, w, h) => [x, CX - R1 + y, w, h]; // frames around the hole
const lane = (x) => (x < -90 ? (x + 90) * 0.55 : x > 90 ? -(x - 90) * 0.9 : 0); // the way water goes, outside and inside
const AWAY = [226, 104], HIT = [131, 15], CROWD = 44;
const SALTS = [["K", [252, -30]], ["Cl-", [206, -192]], ["Cl-", [318, 150]], ["K", [128, 196]], ["Cl-", [212, 226]], ["K", [330, -160]]];
const far = (p, a, b) => { const d = [b[0] - a[0], b[1] - a[1]], u = clamp(((p[0] - a[0]) * d[0] + (p[1] - a[1]) * d[1]) / (d[0] ** 2 + d[1] ** 2 || 1)); return Math.hypot(p[0] - a[0] - d[0] * u, p[1] - a[1] - d[1] * u); };
const open = (p) => Math.abs(p[1] - lane(p[0])) > 25 * Math.hypot(1, 0.7) && far(p, AWAY, HIT) > CROWD && SALTS.every(([, q]) => far(p, q, q) > CROWD), CROWDS = [...pack(open, [-420, -330, 292, 660], 33, 5), ...pack(open, [130, -330, 290, 660], 33, 7)];
const LOBE = through([[-118, -60], [-100, -37], [-70, -17], [-40, -13], [0, -12.6], [40, -13], [70, -17], [100, -37], [118, -60], [106, -82], [54, -77], [0, -84], [-54, -77], [-106, -82]], 120, true);
/** Salt against the hole: it drifts in, the skin turns it back. Water steps out once as it comes and in twice as it goes. */
const beat = (t) => { const c = Math.floor(t / PERIOD), u = t / PERIOD - c; return { close: phase(u, 0, 0.42) * (1 - phase(u, 0.47, 0.96)), step: STEP * (c - phase(u, 0.08, 0.4) + 2 * phase(u, 0.5, 0.92)), shove: phase(u, 0.24, 0.4) * (1 - phase(u, 0.64, 0.94)) }; };

export default {
  ask: "Why does a blood cell burst in pure water?",
  live: true, still: 2.75,
  opening: { x: 0, dive: 0, trio: 0, side: 0, shove: 0, net: 0, left: 420, right: 420, big: 0, top: 0 },
  frame: [-450, -190, 940, 380], tall: [-175, -430, 350, 900],
  title: { set: { trio: 1 }, frame: [-446, -165, 910, 330], tall: [-170, -500, 340, 985], at: "bl", room: [0, 0.12, 1, 0.76] },
  beats: [
    { say: "A red blood cell floats in water that is as salty as the water inside it. The dots are the salt.", at: "l", set: { side: -1 }, frame: [-200, -165, 400, 330], tall: [-165, -200, 330, 400] },
    { say: "Move it into saltier water, and it loses water. Its skin crumples into points.", at: "l", set: { x: 330, side: -1 }, frame: [165, -150, 330, 300], tall: [-150, 160, 300, 340] },
    { say: "Move it into water half as salty as blood, and it takes water in until it is round as a ball. That is all its skin can hold.", at: "r", set: { x: CX, side: 1 }, frame: [CX - 180, -165, 360, 330], tall: [-165, CX - 195, 330, 390] },
    { say: "Up close, the skin is two layers of oily molecules. Holes run through it, so narrow that water has to pass in single file.", at: "l", set: { x: CX, dive: 1, side: -1, left: 176 }, frame: near(-160, -165, 380, 330), tall: nearT(-150, -200, 300, 400) },
    { say: "Salt stays behind. Every charged atom of salt holds a coat of water around it, and the coat is too wide for the hole.", at: "r", set: { x: CX, dive: 1, side: 1, right: 226 }, frame: near(62, -62, 200, 190), tall: nearT(-70, 58, 200, 225) },
    { say: "The skin pushes the salt away, and the salt shoves the water beside it the same way. So on the salty side, water presses less hard on the hole.", at: "r", set: { x: CX, dive: 1, side: 1, shove: 1, right: 226 }, frame: near(-20, -105, 270, 240), tall: nearT(-105, -20, 270, 300) },
    { say: "Water steps both ways, all the time. With less push from the salty side, more of it steps in than out. In pure water that never evens out.", at: "r", set: { x: CX, dive: 1, side: 1, net: 1, right: 174 }, frame: near(-240, -160, 430, 320), tall: nearT(-150, -225, 300, 400) },
    { say: "More water comes in than goes out, until the skin tears.", size: "l", at: "tl", set: { x: -415, top: 1 }, frame: [-846, -300, 738, 461], tall: [-140, -640, 280, 460], room: [0, 0, 1, 1] },
  ],
  play: { say: "Drag the cell out of the salt. Find how fresh the water must be to tear its skin.", at: "bl", set: { x: 190, big: 1 }, frame: [-620, -215, 1130, 430], tall: [-210, -640, 420, 1170], room: [0, 0.08, 1, 0.88] },
  handles: [{ key: "x", min: -430, max: 340, label: "Where the cell floats, from fresh water to salty", from: 9, value: (s) => { const S = saltAt(s.x); return `${S.toFixed(1)} percent salt, ${S < 0.4 ? "the skin has torn" : S < 0.52 ? "round as a ball" : S < 1.1 ? "a dented disc" : "crumpled into points"}`; }, at: (s, env) => (env.tall ? [0, s.x] : [s.x, 0]) }],
  thumb: 1, strip: [2, 3, 4, 8],
  draw(g, s, { look, view, t, tall }) {
    const M = ([x, y]) => (tall ? [y, x] : [x, y]), [x0, y0, x1, y1] = view, H = hub(tall), Z = Math.exp(Math.log(ZOOM) * s.dive), z = Z / ZOOM, from = (p) => [H[0] + (p[0] - H[0]) * Z, H[1] + (p[1] - H[1]) * Z];
    // words need quiet water behind them: salt and molecules thin out there
    const calm = (p) => { const u = (p[0] - x0) / (x1 - x0), v = (p[1] - y0) / (y1 - y0), w = tall ? 0 : s.side, a = w < 0 ? 1 + w * (1 - phase(u, 0.31, 0.39)) : 1 - w * phase(u, 0.62, 0.7), b = tall ? 1 : Math.abs(w); const over = 1 - s.top * (1 - phase(v, 0.24, 0.32)) * (tall ? 1 : 1 - phase(u, 0.58, 0.66)); return over * a * lerp(1 - phase(v, 0.74 - 0.08 * s.trio, 0.82 - 0.08 * s.trio), tall ? 1 - phase(v, 0.72, 0.8) : 1, tall ? 1 : b); };
    if (s.dive < 0.999) this.water(g, look, view, t, M, from, Z, calm, tall, H);
    const pos = lerp(s.x, CX, phase(s.dive, 0.02, 0.34)), S = saltAt(pos), torn = phase((0.422 - S) / 0.085, 0, 1), c = from(M([pos, 0])), show = 1 - phase(s.dive, 0.28, 0.5);
    if (s.trio > 0) { const off = (1 - phase(s.trio, 0, 1)) * 800, sway = tall ? 34 : 0; cell(g, look, M([-298 - off, tall ? -sway : 12]), 0.46, { t, seed: 2 }); cell(g, look, M([318 + off, tall ? -sway * 0.6 : 14]), 3, { t, seed: 5, lean: 40 }); }
    if (s.dive > 0.01) { const f = shapeFor(S), r = f.R * U * Z, in0 = mix(look.oxygen, INSIDE(look), phase(s.dive, 0.3, 0.8)); g.circle(c, r, { fill: in0, stroke: look.edge, width: 1.8, alpha: clamp(s.dive * 20) }); }
    if (show > 0) g.with({ alpha: show }, () => { const K = Z * (1 + 0.35 * s.big), h = cell(g, look, c, S, { t, k: K, torn }); if (torn > 0) this.leak(g, look, h, c, torn, t, 1 + 0.35 * s.big); });
    if (s.big > 0) g.label(S.toFixed(1) + "% salt", [c[0], c[1] + shapeFor(S).R * U * 1.35 + 24 * g.px], { size: 18, bold: true, halo: look.ground, alpha: phase(s.big, 0.6, 1) });
    if (s.dive > 0.3) this.skin(g, s, look, view, t, (p) => { const q = M(p); return [H[0] + q[0] * z, H[1] + q[1] * z]; }, z, tall, phase(s.dive, 0.32, 0.55));
  },
  water(g, look, [x0, y0, x1, y1], t, M, from, Z, calm, tall, H) {
    const d = 24, inv = (v, o) => o + (v - o) / Z, a = [inv(x0, H[0]), inv(y0, H[1])], b = [inv(x1, H[0]), inv(y1, H[1])];
    for (let i = Math.floor(a[0] / d) - 1; i <= b[0] / d + 1; i++) for (let j = Math.floor(a[1] / d) - 1; j <= b[1] / d + 1; j++) {
      const n = i * 131 + j * 17 + 9000, p = [(i + 0.1 + 0.8 * hash(n, 1)) * d, (j + 0.1 + 0.8 * hash(n, 2)) * d], S = saltAt(tall ? p[1] : p[0]); if (hash(n, 3) > S / 3.8 || Math.hypot(p[0] - H[0], p[1] - H[1]) < 30) continue;
      const q = from([p[0] + 5 * wobble(t * 0.35 + n, 4), p[1] + 5 * wobble(t * 0.35 + n, 5)]), k = calm(q); if (k < 0.02) continue; const cl = hash(n, 6) > 0.5, r = (cl ? 5 : 3) * Z * (0.35 + 0.65 * k), c = mix(cl ? look.chlorine : look.sodium, look.ground, 0.12);
      g.circle(q, r, { fill: c, stroke: mix(c, look.edge, 0.55), width: 0.9, alpha: k }).circle([q[0] - r * 0.3, q[1] - r * 0.34], r * 0.27, { fill: look.cream, alpha: 0.7 * k });
    }
  },
  leak(g, look, h, c, torn, t, k = 1) { // the red stuff inside, hemoglobin, spills out
    const u = [h[0] - c[0], h[1] - c[1]], a = Math.atan2(u[1], u[0]);
    for (let i = 0; i < 380; i++) { const age = (t * 0.05 + hash(i, 61)) % 1, on = clamp(torn * 1.5 - hash(i, 62) * 0.5), d = (210 * age ** 0.8 - 14) * k, w = (hash(i, 63) - 0.5) * (0.5 + 0.85 * age), p = add([h[0], h[1]], polar(d, a + w + 0.25 * wobble(age * 4 + 2, 9))), r = (1.7 + 2.2 * hash(i, 64)) * k * on * Math.min(1, age * 14) * (1 - 0.6 * age); if (r > 0.05) g.circle(p, r, { fill: shade(look.oxygen, -0.12 - 0.2 * hash(i, 65)), alpha: 0.9 * (1 - age ** 3) }); }
  },
  skin(g, s, look, view, t, at, z, tall, a) {
    const k = 0.1 * z, line = (pts, o) => g.line(pts.map(at), o), poly = (pts, o) => g.poly(pts.map(at), o), crowd = phase(z, 0.42, 0.95), aim = (d) => (tall ? 90 - d : d), { close, step, shove } = beat(t), Y = 4000 * ZOOM * 0.02, seen = ([x, y], r) => x > view[0] - r && x < view[2] + r && y > view[1] - r && y < view[3] + r, K = { r: 91, c: shade(look.sodium, 0.06), charge: 1 };
    const water = (p, turn, q, home) => { const w = at(home ? aside(p, home) : p); if (seen(w, 30 * z)) molecule(g, look, "water", { at: w, k, turn: aim(turn), quiet: q, alpha: q || Math.abs(p[0]) > 112 ? crowd : undefined }); }, aside = ([x, y], [rest]) => (tall ? [x, y] : [x + 420 * phase(rest, s.right, s.right + 9) - 420 * phase(-rest, s.left, s.left + 9), y]); // judged by where it rests, so the clock never throws one across the words
    g.with({ alpha: a }, () => {
      poly([[-90, -Y], [90, -Y], [90, Y], [-90, Y]], { fill: mix(look.wax, look.wood, 0.32) });
      for (let i = 0; i < 40; i++) for (const e of [-1, 1]) { const y = e * (98 + i * 21.5); if (!seen(at([0, y]), 130 * z)) continue; // two oily tails to every round head
        for (const h of [-1, 1]) for (const f of [-1, 1]) { const tail = range(13, (n) => [h * lerp(78, 7 + 5 * hash(i, 71 + h), n / 12), y + f * 5.2 + 2.1 * wobble(n * 0.42 + i * 3 + f + t * 0.8, 72 + h + e)]); line(tail, { stroke: mix(look.wood, look.edge, 0.45), thick: 5.8 * z, cap: "round" }); line(tail, { stroke: mix(look.wax, look.cream, 0.3), thick: 4.1 * z, cap: "round" }); }
        for (const h of [-1, 1]) ball(g, look, { r: 104, c: look.brass }, at([h * (87 + 1.6 * wobble(t * 0.7 + i, 75 + h)), y]), k); }
      // the hole: one protein, its channel pinched to the width of a water molecule
      const body = mix(look.nitrogen, look.water, 0.35), ends = [at([-110, -80]), at([110, 80])];
poly([[-98.4, -84], [98.4, -84], [98.4, 84], [-98.4, 84]], { fill: g.linear(at([-98, 0]), at([98, 0]), [[0, look.ground], [0.3, mix(look.ground, look.cream, 0.4)], [0.7, mix(INSIDE(look), look.cream, 0.4)], [1, INSIDE(look)]]) });
      for (const e of [1, -1]) { const lobe = LOBE.map(([x, y]) => at([x, y * e])); g.poly(lobe, { fill: g.linear(ends[0], ends[1], [[0, shade(body, 0.16)], [0.55, body], [1, shade(body, -0.3)]]), stroke: look.edge, width: 1.7 });
        g.with({ clip: lobe }, () => { for (let i = 0; i < 6; i++) { const x = -88 + i * 33, rib = [at([x, -14 * e]), at([x + 17, -88 * e])]; g.line(rib, { stroke: shade(body, -0.42), thick: 19 * z, cap: "round" }).line(rib, { stroke: shade(body, 0.04), thick: 15.5 * z, cap: "round" }).line(rib.map((p) => add(p, [-3.6 * z, -3.6 * z])), { stroke: shade(body, 0.3), thick: 4 * z, cap: "round", alpha: 0.8 }); } }); g.line([...lobe, lobe[0]], { stroke: look.edge, width: 1.7 }); }
      // crowds of water, and salt in its coats of water: oxygen turns to the positive ones, hydrogen to the negative
      CROWDS.forEach((p, i) => { const b = p[0] > 0 ? 9 * shove * Math.exp(-(far(p, HIT, HIT) ** 2) / 9000) : 0; water([p[0] + 3 * wobble(t * 1.1 + i, 81) + b, p[1] + 3 * wobble(t * 1.1 + i, 82) + b], hash(i, 83) * 360 + 24 * wobble(t * 0.6 + i * 3, 84), 0.75, p); });
      const salt = (kind, p, i, home = p) => { const o = at(aside(p, home)), pos = kind === "K"; if (!seen(o, 60 * z)) return; range(6, (j) => { const d = j * 60 + 20 * i + 9 * wobble(t * 0.6 + j + i, 86), w = [o[0] + Math.cos((d * Math.PI) / 180) * (pos ? 19.6 : 27) * z, o[1] + Math.sin((d * Math.PI) / 180) * (pos ? 19.6 : 27) * z]; molecule(g, look, "water", { at: w, k, turn: pos ? d : d + 127.75, quiet: 0.32, alpha: crowd }); }); ball(g, look, pos ? K : "Cl-", o, k, { sign: true, alpha: crowd }); };
      SALTS.forEach(([e, p], i) => salt(e, [p[0] + 4 * wobble(t * 0.4 + i, 87), p[1] + 4 * wobble(t * 0.4 + i, 88)], i, p));
      // the single file. Its waters turn over halfway, as they do in the real hole
      const row = range(34, (i) => { const j = Math.ceil((-440 - step) / STEP) + i, x = j * STEP + step, b = phase(Math.abs(x), 96, 170); return { x, p: [x, lane(x) + b * 9 * (hash(j + 500, 91) - 0.5) + 1.2 * wobble(t + j, 92)], turn: lerp(180, 0, phase(x, -22, 22)) + b * 130 * (hash(j + 500, 93) - 0.5) }; });
      row.forEach((w, i) => { if (i && Math.abs(w.x) < 112 && Math.abs(row[i - 1].x) < 112) pull(g, look, at(row[i - 1].p), at(w.p), { n: 5, r: 0.9 * z }); }); row.forEach((w) => water(w.p, w.turn, 0));
      const ion = [lerp(AWAY[0], HIT[0], close), lerp(AWAY[1], HIT[1], close)]; salt("K", ion, 1, HIT);
      if (s.shove > 0) { const len = 74 * s.shove * shove, d = [AWAY[0] - HIT[0], AWAY[1] - HIT[1]], l = Math.hypot(...d), p = (n) => at([ion[0] + (d[0] / l) * n, ion[1] + (d[1] / l) * n]); if (len > 1) fat(g, look, p(42), p(42 + len), tall ? 11 : 15, clamp(len / 16)); }
      if (s.net > 0) { const w = phase(s.net, 0.2, 1), way = (x, y, n, word) => { const p = at([x, y]), q = at([x + n * 62 * w, y]); fat(g, look, p, q, tall ? 10 : 12, clamp(w * 4)); g.label(word, at([x - Math.sign(n) * 17, y]), { size: 17, bold: true, color: look.cream, alpha: phase(w, 0.5, 1), halo: shade(body, -0.45) }); }; way(-56, -46, 2, "In"); way(36, 46, -1, "Out"); }
    });
  },
  notes: {
    answer: "A blood cell is salty inside, and its skin lets water through but holds salt back. The skin pushes the salt away from its holes, so water presses less hard from that side. More water steps in than out. In pure water this never evens out. The cell swells into a ball, and its skin tears.",
    meet: [["A hospital drip", "It is often salt water with 9 grams of salt in each liter, the strength at which a blood cell keeps its shape."], ["Cherries", "Rain on a ripe cherry soaks toward the sugar through tiny cracks in its skin, and the cracks run open."], ["Salted cucumbers", "Salt sprinkled on the slices draws a puddle out of them within minutes."], ["Wrinkled fingers", "This one is not osmosis. Nerves tighten the vessels under the skin. When the nerve to a finger is cut, it stays smooth in the bath."]],
    number: ["0.9%", "The share of salt in water at which a red blood cell neither swells nor shrinks. Below about half of that, it bursts."],
    wrong: ["The salt sucks the water in.", "Salt has no such pull. The skin pushes the salt away from each hole, which leaves less water pressure on that side, and water comes through from the other."],
    about: { name: "Osmosis", wiki: "https://en.wikipedia.org/wiki/Osmosis" }, see: ["body/alveolus", "chemistry/solubility", "chemistry/hydrogen-bond", "chemistry/ph"],
  },
};
