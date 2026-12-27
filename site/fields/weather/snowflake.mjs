import { TAU, clamp, hash, lerp, mod, polar, rad, range, smooth, spread } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { crowd } from "./parts.mjs";

// Lengths: a finished flake reaches 100 units from its middle, about 1 mm. The first tile reaches 4, so it is 0.08 mm across, as wide as a hair.
// One arm points straight up. The clock of the story is the age of the flake, 0 to 1, about 45 minutes of falling and drifting.
const UP = -Math.PI / 2, SIX = TAU / 6, bell = (T, at, w) => Math.exp(-(((T - at) / w) ** 2));

// ---- The growth rule. The air's temperature sets how fast each part of the crystal grows (after Nakaya and Libbrecht):
// tips race near -15, faces spread near -11, -19 and -2, and near -6 the crystal grows tall instead of wide.
const habit = (T) => {
  const fern = bell(T, -15, 1.9), tile = Math.max(bell(T, -11.2, 1.9), bell(T, -19.4, 2), 0.7 * bell(T, -2, 1.7)), post = bell(T, -6, 2.1);
  return { tip: (18 + 118 * fern + 26 * tile) * (1 - 0.94 * post), face: (2.5 + 41 * tile) * (1 - 0.95 * post), twigs: 0.6 + 21 * fern, rise: 3 + 135 * post };
};
const KNOTS = [0, 0.26, 0.52, 0.76, 1], END = -13.4, KEYS = ["t0", "t1", "t2", "t3"];
/** The temperature the flake meets at moment m: a smooth line through the five stops of its trip. */
function air(k, m) {
  let i = 0; while (i < 3 && m > KNOTS[i + 1]) i++;
  const h = KNOTS[i + 1] - KNOTS[i], u = clamp((m - KNOTS[i]) / h), sl = (j) => (j < 1 || j > 3 ? 0 : (0.8 * (k[j + 1] - k[j - 1])) / (KNOTS[j + 1] - KNOTS[j - 1])), a = u * u * (3 - 2 * u);
  return k[i] * (1 - a) + k[i + 1] * a + h * (sl(i) * u * (1 - u) ** 2 - sl(i + 1) * u * u * (1 - u));
}
const N = 160, SHADE = 24, lives = new Map();
/** The whole life of a flake that made this trip: how far its tips reach (R), its middle tile (C), its height (H), and every twig. */
function life(k) {
  const key = k.map((v) => v.toFixed(2)).join("|"); let o = lives.get(key); if (o) return o;
  const R = [4], C = [4], H = [1], G = [0], twigs = []; let phi = 0.35;
  for (let n = 0; n < N; n++) {
    const h = habit(air(k, (n + 0.5) / N)), d = 1 / N, r = R[n], r1 = r + h.tip * d, apart = smooth((r - 11) / 7), p1 = phi + h.twigs * d * smooth((r - 15) / 8);
    // while the tile is small its sides keep up with its corners. Later the sides are left behind in air that has given up its water
    R.push(r1); C.push(C[n] + h.tip * d * (1 - apart + apart * 0.3 * Math.exp(-(r - C[n]) / 6))); H.push(H[n] + h.rise * d); G.push(G[n] + h.face * d * Math.exp(-r / SHADE));
    for (const w of twigs) { const L = w.L.at(-1), damp = Math.exp(-Math.max(0, r - w.r - L / 2) / 32); w.L.push(L + 0.95 * h.tip * d * damp * w.vigor * clamp((w.r * 0.86 - L) / 7)); w.G.push(w.G.at(-1) + h.face * d * Math.exp(-L / 18) * damp); }
    if (Math.floor(p1) > Math.floor(phi)) { const f = (Math.ceil(phi) - phi) / (p1 - phi || 1), i = twigs.length; twigs.push({ n0: n + f, r: lerp(r, r1, f), L: [0, 0.95 * h.tip * d * (1 - f) * 0.8], G: [0, h.face * d * (1 - f)], from: n, vigor: 0.6 + 0.4 * hash(i, 21) + (i % 3 === 1 ? 0.12 : 0) }); }
    phi = p1;
  }
  if (lives.size > 60) lives.clear(); lives.set(key, (o = { R, C, H, G, twigs })); return o;
}
const read = (list, x) => { const i = clamp(Math.floor(x), 0, list.length - 1), j = Math.min(list.length - 1, i + 1); return lerp(list[i], list[j], clamp(x - i)); };
/** Every bit of ice spreads as a small hexagon from the line where it was laid down. The outline of a blade is the outline of them all. */
function blade(nodes) {
  const last = nodes.at(-1), xs = [...nodes.map((n) => n[0]), last[0] + last[1] * 0.5, last[0] + last[1] * 0.75].sort((a, b) => a - b), top = xs.map((x) => { let h = 0; for (const [l, q] of nodes) { const e = Math.abs(x - l); if (e < q) h = Math.max(h, e < q / 2 ? 0.866 * q : (q - e) * 1.732); } return [x, h]; });
  return [[xs[0], 0], ...top, [last[0] + last[1], 0]];
}
const cuts = new Map();
/** The shapes of one arm at an age, lying along x: the arm itself, and its twigs with their own small teeth. */
function cut(k, age) {
  const key = k.map((v) => v.toFixed(2)).join("|") + "|" + age.toFixed(4); let o = cuts.get(key); if (o) return o;
  const f = life(k), now = age * N, R = read(f.R, now), C = read(f.C, now), H = read(f.H, now), G = read(f.G, now), slim = Math.min(1.5, R * 0.09);
  const arm = blade(range(30, (i) => { const r = (i / 29) * (R - slim); let a = 0, b = N; while (b - a > 0.05) { const m = (a + b) / 2; read(f.R, m) < r ? (a = m) : (b = m); } return [r, Math.min(slim + Math.exp(r / SHADE) * Math.max(0, G - read(f.G, Math.min(a, now))), Math.max(slim, Math.min(r * 0.5, R - r)))]; }));
  const twigs = f.twigs.filter((w) => w.n0 < now).map((w) => {
    const at = now - w.from, L = read(w.L, at), g = read(w.G, at), s = Math.min(0.85, L * 0.16), m = Math.max(5, Math.min(18, Math.ceil(L / 1.6)));
    const line = blade(range(m, (i) => { const l = (i / (m - 1)) * Math.max(0, L - s); let a = 0, b = at; while (b - a > 0.05) { const c = (a + b) / 2; read(w.L, c) < l ? (a = c) : (b = c); } return [l, Math.min(s + Math.exp(l / 18) * Math.max(0, g - read(w.G, a)), Math.max(s, Math.min(2.5, 0.5 * s + (l + w.r) * 0.13, L - l)))]; }));
    const teeth = range(Math.max(0, Math.floor((L - 5) / 4.6) + 1), (i) => { const l = 5.2 + i * 4.6, q = Math.min(3.6, Math.max(0, L - l - 1.5) * 0.42) * (0.7 + 0.5 * hash(i, 31 + w.from)); return [l, q]; }).filter((q) => q[1] > 0.15);
    return { r: w.r, L, line, teeth };
  });
  if (cuts.size > 40) cuts.clear(); cuts.set(key, (o = { R, C, H, arm, twigs })); return o;
}

const tall0 = (pts, x) => { for (let i = 1; i < pts.length; i++) if (pts[i][0] >= x) { const [a, b] = [pts[i - 1], pts[i]]; return lerp(a[1], b[1], clamp((x - a[0]) / (b[0] - a[0] || 1))); } return 0; };
/** A snow crystal. o: { at, k: its trip, age, size, alpha, seed }. It is seen from above until it has grown tall, then at a slant. */
function flake(g, look, { at = [0, 0], k, age, size = 1, alpha: a = 1, fine = 1, calm = 0 }) {
  if (a <= 0.003) return;
  const { R, C, H, arm, twigs } = cut(k, age), lean = smooth((H - 16) / 34), pitch = rad(90 - 56 * lean), sy = Math.sin(pitch), tall = (H * Math.cos(pitch)) / 2, white = shade(look.cloud, 0.85), pale = mix(look.cloud, look.ground, 0.74), deep = mix(look.ground, look.cold, 0.74), line = mix(look.cold, look.night, 0.5);
  const tone = (dir, side) => { const n = dir + (side * Math.PI) / 2, q = Math.cos(n) * -0.6 + Math.sin(n) * -0.8; return q > 0 ? mix(pale, white, q ** 0.9) : mix(pale, deep, -q); };
  const arms = R - C < 0.12 ? 0 : clamp((a - 0.42) / 0.22), tile = clamp(a / 0.55), ribs = clamp((size * 3) / g.px / 9 - 0.6);
  const cap = (up) => {
    const put = (q, r) => { const c = Math.cos(r), s = Math.sin(r); return q.map(([x, y]) => [x * c - y * s, (x * s + y * c) * sy + up]); };
    const small = { fill: Array.from({ length: 12 }, () => []), in: Array.from({ length: 12 }, () => []), ridge: [] }, big = [], all = [], veins = [];
    const lay = (pts, move, dir, box, ridge = true) => { // one blade: two slopes that meet in a ridge, each with a raised inner step
      for (const side of [-1, 1]) { const n = mod(dir, 6) * 2 + (side > 0 ? 1 : 0); box.fill[n].push(move(pts.map(([x, h]) => [x, h * side]))); if (fine) box.in[n].push(move(pts.map(([x, h]) => [x, h * side * 0.42]))); }
      if (ridge) box.ridge.push(move([pts[0], pts.at(-1)])); all.push(move([...pts, ...[...pts].reverse().map(([x, h]) => [x, -h])]));
    };
    if (arms > 0) for (let i = 0; i < 6; i++) {
      const dir = UP + i * SIX, me = 1 + 0.02 * spread(i, 41);
      for (const [j, w] of twigs.entries()) for (const s of [-1, 1]) {
        const e = 1 + 0.13 * spread(i * 40 + j * 2 + s, 42), c = Math.cos(s * SIX), z = Math.sin(s * SIX), move = (q) => put(q.map(([x, y]) => [w.r * me + x * e * c - y * z, x * e * z + y * c]), dir);
        if (fine) for (const [l, q] of w.teeth) for (const [turn, len] of [[-s, q]]) { const T = [[0, 0.34], [len * 0.9, 0.34], [len + 0.3, 0]], b = s * SIX + turn * SIX, bc = Math.cos(b), bz = Math.sin(b); lay([[0, 0], ...T], (p) => put(p.map(([x, y]) => [w.r * me + l * e * c + x * bc - y * bz, l * e * z + x * bz + y * bc]), dir), i + s + turn, small, false); }
        lay(w.line, move, i + s, small);
      }
      const box = { fill: Array.from({ length: 12 }, () => []), in: Array.from({ length: 12 }, () => []), ridge: [] }; lay(arm.map(([x, h]) => [x * me, h]), (q) => put(q, dir), i, box); big.push(box);
      if (ribs > 0) for (let r = C + 2; r < R - 2; r += 2.2) for (const s of [-1, 1]) { const h = tall0(arm, r) * 0.96; if (h > 3.2) veins.push(put([[r * me, 0], [(r + h * 0.3) * me, h * s]], dir)); }
    }
    const hex = (r) => range(6, (i) => { const [x, y] = polar(r, UP + i * SIX); return [x, y * sy + up]; }), body = hex(C);
    if (arms > 0) g.with({ alpha: arms }, () => {
    g.poly([...all, body], { stroke: shade(look.night, -0.45), width: 6, alpha: 0.55, join: "round" }).poly([...all, body], { fill: white, stroke: white, width: 2.2, join: "round" });
    const paint = (box, w) => { for (let n = 0; n < 12; n++) { const c = tone(UP + (n >> 1) * SIX, n % 2 ? 1 : -1); if (box.fill[n].length) g.poly(box.fill[n], { fill: c }); if (box.in[n].length) g.poly(box.in[n], { fill: mix(c, n % 2 ? white : pale, 0.42) }); } if (box.ridge.length) g.line(box.ridge, { stroke: white, width: w, alpha: 0.9 }); };
    paint(small, 0.9); for (const b of big) { g.poly(b.fill.flat(), { stroke: line, width: 1.3, alpha: 0.7 }); paint(b, 1.3); }
    if (veins.length) g.line(veins, { stroke: line, width: 0.8, alpha: 0.42 * ribs }); });
    g.with({ alpha: tile }, () => {
    // the middle: the tile it started as, with the steps left by its first layers
    g.poly(body, { fill: pale, stroke: line, width: 1.2 });
    const ringOf = (r0, r1, flip) => { const p = hex(r0), q = hex(r1); for (let i = 0; i < 6; i++) { const j = (i + 1) % 6, n = UP + (i + 0.5) * SIX, l = (Math.cos(n) * -0.6 + Math.sin(n) * -0.8) * flip; g.poly([p[i], p[j], q[j], q[i]], { fill: l > 0 ? mix(pale, white, l) : mix(pale, deep, -l * 0.9) }); } };
    ringOf(C * 0.985, C * 0.86, 1); if (calm < 1) g.with({ alpha: 1 - calm }, () => { ringOf(C * 0.62, C * 0.54, -1); ringOf(C * 0.3, C * 0.24, 1); });
    g.line(range(6, (i) => [hex(C * 0.24)[i], hex(C * 0.86)[i]]), { stroke: white, width: 1.1, alpha: 0.85 });
    if (calm > 0) g.poly(hex(C * 0.86), { fill: g.linear([0, -C * 0.8], [0, -C * 0.56], [[0, alpha(look.ground, 0)], [1, alpha(look.ground, calm)]]) }); // still ice, where the words lie
    if (lean > 0) { const q = hex(C * 0.7), o = lean * clamp((30 - R) / 14); if (o > 0) g.poly(q, { fill: deep, alpha: o }).poly([...q.slice(2, 5), ...range(3, (i) => { const [x, y] = hex(C * 0.28)[4 - i]; return [x, y + C * 0.12]; })], { fill: mix(deep, look.night, 0.35), alpha: o }); } // columns are hollow at the ends
    });
  };
  g.with({ at, scale: size }, () => {
    if (lean > 0) {
      cap(tall);
      const p = range(6, (i) => { const [x, y] = polar(C, UP + i * SIX); return [x, y * sy]; });
      for (const [i, c] of [[4, mix(pale, white, 0.75)], [1, deep], [3, mix(pale, white, 0.35)], [2, mix(pale, deep, 0.6)]]) { const j = (i + 1) % 6; g.poly([[p[i][0], p[i][1] - tall], [p[j][0], p[j][1] - tall], [p[j][0], p[j][1] + tall], [p[i][0], p[i][1] + tall]], { fill: c, stroke: line, width: 1.1 }); }
      g.line([[p[3][0], p[3][1] - tall], [p[3][0], p[3][1] + tall]], { stroke: white, width: 1.8 });
    }
    cap(-tall);
  });
}

// ---- Damp air around the ice. Water wanders in the air and sticks to the ice it meets. The paths it takes on average are found exactly by a
// Schwarz-Christoffel map from the outside of a circle to the outside of a six-cornered star (b = 0 is a hexagon): f'(w) = (1 - 1/w^6)^(1/3 + b) (1 + 1/w^6)^-b.
const J = 20, K = 132, FAR = 1.75, stars = new Map();
function star(b) {
  const key = b.toFixed(2); let o = stars.get(key); if (o) return o; b = +key;
  const cols = range(J + 1, (j) => {
    const th = (Math.PI / 6) * (j / J) ** 1.25, w0 = Math.exp(FAR), a1 = (1 / 3 + 2 * b) / 5; let x = w0 * Math.cos(th) + a1 * w0 ** -5 * Math.cos(5 * th), y = w0 * Math.sin(th) - a1 * w0 ** -5 * Math.sin(5 * th), time = 0; const list = [[0, x, y]];
    for (let i = 0; i < 220; i++) { const u0 = FAR * (1 - i / 220) ** 1.7, u1 = FAR * (1 - (i + 1) / 220) ** 1.7, u = (u0 + u1) / 2, q = Math.exp(-6 * u), c = q * Math.cos(6 * th), s = -q * Math.sin(6 * th), w = Math.exp(u), m = w * Math.hypot(1 - c, s) ** (1 / 3 + b) * Math.hypot(1 + c, s) ** -b, an = th + (1 / 3 + b) * Math.atan2(-s, 1 - c) - b * Math.atan2(s, 1 + c); x -= m * Math.cos(an) * (u0 - u1); y -= m * Math.sin(an) * (u0 - u1); time += u * m * m * (u0 - u1); list.push([time, x, y]); }
    return list;
  });
  const P = Math.min(...cols.map((c) => c.at(-1)[0])), tip = cols[0].at(-1)[1], end = cols[J].at(-1);
  const Z = cols.map((c) => { const all = c.at(-1)[0]; let i = 220; return range(K + 1, (n) => { const T = all - P * (n / K) ** 2; while (i > 1 && c[i - 1][0] > T) i--; const [p, q] = [c[i - 1], c[i]], f = clamp((T - p[0]) / (q[0] - p[0] || 1)); return [lerp(p[1], q[1], f) / tip, lerp(p[2], q[2], f) / tip]; }); });
  stars.set(key, (o = { Z, cols, tip, notch: Math.hypot(end[1], end[2]) / tip })); return o;
}
let NOTCH; const bFor = (ratio) => { NOTCH ??= range(33, (i) => star(i * 0.02).notch); let i = 0; while (i < 31 && NOTCH[i + 1] > ratio) i++; return clamp((i + clamp((NOTCH[i] - ratio) / (NOTCH[i] - NOTCH[i + 1] || 1))) * 0.02, 0, 0.64); };
/** How damp the air is around the ice, in steps, with the paths the water takes. The dry air lies thick along the sides and thin at the corners. */
function vapor(g, look, { R, C, k }) {
  if (k <= 0.003) return;
  const { cols, tip } = star(bFor((0.866 * C) / R)), v = g.env.view, dry = shade(look.night, -0.42), wet = mix(look.night, look.sea, 0.72), S = R / tip;
  const put = (x, y, i) => { const q = UP + i * SIX, c = Math.cos(q), s = Math.sin(q); return [(x * c - y * s) * S, (x * s + y * c) * S]; };
  const tone = (u) => mix(look.night, mix(dry, wet, (1 - Math.exp(-2.3 * u)) / (1 - Math.exp(-2.3))), k);
  g.with({ alpha: clamp(k * 3) }, () => {
    g.rect(v[0], v[1], v[2] - v[0], v[3] - v[1], { fill: tone(1) });
    for (let l = 0; l < 17; l++) { const u = (1 - l / 17) ** 1.25, n = Math.round(220 * (1 - (u / FAR) ** (1 / 1.7))); g.poly(range(6, (i) => range(2 * J + 1, (j) => { const p = cols[Math.abs(j - J)][n]; return put(p[1], j < J ? -p[2] : p[2], i); })).flat(), { fill: tone(u * 0.94) }); }
    const lines = []; for (let i = 0; i < 6; i++) for (const s of [-1, 1]) for (let m = 0; m < 8; m++) { const f = J * ((m + 0.5) / 8) ** 0.8, j = Math.min(J - 1, Math.floor(f)); lines.push(range(37, (q) => { const n = 40 + q * 5, A = cols[j][n], B = cols[j + 1][n]; return put(lerp(A[1], B[1], f - j), s * lerp(A[2], B[2], f - j), i); })); }
    g.line(lines, { stroke: mix(look.sea, look.ground, 0.5), width: 1, alpha: 0.42 * k });
  });
}
/** A human hair, as wide as the tile. Its skin is made of scales that lie like roof tiles and point to the tip. */
function hair(g, look, at, turn, w) {
  const brown = mix(look.soil, look.night, 0.52), lit = mix(look.soil, look.paper, 0.36), dark = shade(look.night, -0.5), L = 34, gap = w * 0.052, bow = (y) => 0.009 * y * y, ys = range(35, (i) => lerp(-L, L, i / 34)), edge = (u) => ys.map((y) => [(u - 0.5) * w + bow(y), y]);
  const sheen = (u) => mix(mix(shade(brown, -0.5 * u), lit, 0.95 * bell(u, 0.27, 0.13)), lit, 0.22 * bell(u, 0.9, 0.05)); // one soft band of light, and a little come back from below
  const rows = range(Math.ceil((2 * L) / gap), (i) => { const y0 = -L + i * gap + 0.35 * gap * spread(i, 84); return range(21, (k) => { const u = k / 20, f = u * 3.4 + 4 * hash(i, 85), c = Math.floor(f), step = lerp(spread(i * 9 + c, 86), spread(i * 9 + c + 1, 86), smooth(f - c)), y = y0 - w * 0.05 * (1 - (2 * u - 1) ** 2) - gap * 0.62 * step; return [(u - 0.5) * w + bow(y), y]; }); });
  g.with({ at, rot: turn }, () => {
    for (let j = 0; j < 110; j++) g.poly([...edge(j / 110), ...edge(Math.min(1, (j + 1.7) / 110)).reverse()], { fill: sheen((j + 0.5) / 110) });
    g.line(rows, { stroke: dark, width: 1, alpha: 0.34 }).line(rows.map((q) => q.map(([x, y]) => [x, y + 1.3 * g.px])), { stroke: mix(lit, look.paper, 0.3), width: 0.8, alpha: 0.2 });
    g.line([edge(0), edge(1)], { stroke: dark, width: 1.8 });
  });
}
function damp(g, look, { R, C, t, alpha: a, flow = 0 }) {
  if (a <= 0.003) return;
  const { Z } = star(bFor((0.866 * C) / R)), v = g.env.view, M = 720, Q = 16, r = Math.max(1.7 * g.px, 0.085 * (1 - 0.3 * flow)), c = g.ctx;
  const where = (n, k) => { const th = ((n + 0.5) / M) * TAU, i = Math.round(th / SIX), d = th - i * SIX, j = J * (Math.abs(d) / (SIX / 2)) ** 0.8, j0 = Math.min(J - 1, Math.floor(j)), k0 = Math.min(K - 1, Math.floor(k)), A = Z[j0], B = Z[j0 + 1], f = j - j0, h = k - k0, mixed = (e) => lerp(lerp(A[k0][e], A[k0 + 1][e], h), lerp(B[k0][e], B[k0 + 1][e], h), f), x = mixed(0) * R, y = mixed(1) * R * Math.sign(d || 1), q = UP + i * SIX; return [x * Math.cos(q) - y * Math.sin(q), x * Math.sin(q) + y * Math.cos(q)]; };
  c.save(); c.globalAlpha *= a; c.beginPath();
  for (let n = 0; n < M; n++) {
    const run = t * 0.55 + hash(n, 51), step = Math.floor(run), f = run - step;
    for (let i = 0; i < Q; i++) {
      const left = (i + 1 - f) / Q, k = K * Math.sqrt(left), p = where(n, k), id = n * 131 + mod(i + step, 997), w = R * 0.05 * clamp(left * 14), s = t * 1.3;
      const x = p[0] + w * (Math.sin(s * (1 + hash(id, 52)) + id) + 0.6 * Math.sin(s * 2.7 + id * 1.7)), y = p[1] + w * (Math.cos(s * (1 + hash(id, 53)) + id * 2.1) + 0.6 * Math.sin(s * 2.3 + id * 0.7));
      if (x < v[0] || x > v[2] || y < v[1] || y > v[3]) continue; const q = r * (0.7 + 0.6 * hash(id, 54)) * clamp((1 - left) * 12); c.moveTo(x + q, y); c.arc(x, y, q, 0, TAU);
    }
  }
  // close to the ice, the same drift with nine times as many drawn, so the empty air beside the flat sides shows
  if (flow > 0) for (let n = 0; n < 1440; n++) {
    const run = t * 2.2 + hash(n, 55), step = Math.floor(run), f = run - step, a0 = UP + ((n + 0.5) / 1440) * TAU; if (Math.sin(a0) > 0.1) continue;
    for (let i = 0; i < 9; i++) { const left = ((i + 1 - f) / 9) * 0.14, p = where(n / 2, K * Math.sqrt(left)); if (p[0] < v[0] || p[0] > v[2] || p[1] < v[1] || p[1] > v[3]) continue; const id = n * 17 + mod(i + step, 991), w = R * 0.03 * clamp(left * 40), s = t * 1.3, q = r * (0.6 + 0.6 * hash(id, 56)) * clamp((0.14 - left) * 40) * flow, x = p[0] + w * Math.sin(s * (1 + hash(id, 57)) + id), y = p[1] + w * Math.cos(s * (1 + hash(id, 58)) + id * 2.1); c.moveTo(x + q, y); c.arc(x, y, q, 0, TAU); }
  }
  c.fillStyle = mix(look.sea, look.cloud, 0.6); c.fill(); c.restore();
}

// ---- Water molecules, locked in rings of six. Each lends its two hydrogens (white) to its neighbors, so every link holds exactly one.
const DIRS = [0, TAU / 3, (2 * TAU) / 3], SIDE = 14; let links;
function donors() { // which end of each link the hydrogen belongs to. No molecule gives fewer than one or more than two inside the sheet
  if (links) return links; const W = 2 * SIDE + 1, id = (i, j) => (i + SIDE) * W + j + SIDE, own = range(W * W * 3, (n) => hash(n, 61) > 0.5);
  const ofA = (i, j) => DIRS.map((_, d) => id(i, j) * 3 + d), ofB = (i, j) => [[i - 1, j, 0], [i, j, 1], [i, j - 1, 2]].filter(([a, b]) => Math.abs(a) <= SIDE && Math.abs(b) <= SIDE).map(([a, b, d]) => id(a, b) * 3 + d);
  for (let pass = 0; pass < 60; pass++) for (let i = -SIDE; i <= SIDE; i++) for (let j = -SIDE; j <= SIDE; j++) for (const [L, mine] of [[ofA(i, j), true], [ofB(i, j), false]]) { if (L.length < 3) continue; const n = L.filter((e) => own[e] === mine).length; if (n === 0 || n === 3) { const e = L[Math.floor(hash(pass * 977 + i * 57 + j, 62) * 3)]; own[e] = !own[e]; } }
  return (links = { own, ofA, ofB });
}
function lattice(g, look, { a, G, t, alpha: al }) {
  if (al <= 0.003) return;
  const px = a / g.px, near = clamp((px - 9) / 16), show = al * clamp((px - 3) / 7); if (show <= 0) return;
  const n = Math.ceil((G + 7 * a) / (1.5 * a)), atoms = [], v = g.env.view, D = donors(), s3 = Math.sqrt(3) * a, hexd = (x, y) => Math.max(Math.abs(x), Math.abs(x * 0.5 + y * 0.866), Math.abs(x * -0.5 + y * 0.866)) / 0.866;
  for (let i = -n; i <= n; i++) for (let j = -2 * n; j <= 2 * n; j++) { const cx = 1.5 * a * i, cy = -s3 * (j + i * 0.5); if (hexd(cx, cy) > G + 9 * a) continue; for (const A of [true, false]) { const x = cx + (A ? a : a / 2), y = cy + (A ? 0 : 0.866 * a), d = hexd(x, y); if (d < G + 7 * a) atoms.push({ i, j, A, x, y, e: Math.max(0, d - G) / a }); } }
  const face = G + 0.42 * a; g.poly(range(6, (i) => polar(face, UP + i * SIX)), { fill: alpha(look.ground, 0.13 * show), stroke: mix(look.ground, look.cold, 0.3), width: 1.2, alpha: show * clamp((G / a - 1.6) / 2) });
  const nets = [], O = mix(look.sea, look.ground, 0.16), rim = shade(look.night, -0.4);
  for (const m of atoms) if (m.e <= 0.02 && m.A) for (const d of DIRS) { const q = [m.x + a * Math.cos(d), m.y + a * Math.sin(d)]; if (hexd(...q) <= G + 0.02 * a) nets.push([[m.x, m.y], q]); }
  if (nets.length) g.line(nets, { stroke: mix(look.ground, look.sea, 0.3), width: lerp(1.1, 2.2, near), alpha: show * 0.85, dash: near > 0.5 ? [2, 5] : undefined });
  if (near <= 0) { g.with({ alpha: show }, () => { const c = g.ctx; c.beginPath(); for (const m of atoms) if (m.e <= 0.02) { c.moveTo(m.x + 0.2 * a, m.y); c.arc(m.x, m.y, 0.2 * a, 0, TAU); } c.fillStyle = mix(look.cloud, look.ground, 0.3); c.fill(); }); return; }
  g.with({ alpha: show * near }, () => { for (const m of atoms) {
    const id = (m.i + 40) * 97 + (m.j + 60) * 2 + (m.A ? 1 : 0), free = smooth(m.e / 1.1), h1 = hash(id, 391), far = m.e * a * (0.42 + 3.1 * h1 ** 1.5), l = Math.hypot(m.x, m.y) || 1, w = free * a * 0.22;
    const x = m.x * (1 + far / l) + w * Math.sin(t * (0.5 + h1) + id), y = m.y * (1 + far / l) + w * Math.cos(t * (0.4 + hash(id, 64)) + id * 1.3); if (x < v[0] - a || x > v[2] + a || y < v[1] - a || y > v[3] + a) continue;
    const list = Math.abs(m.i) < SIDE - 2 && Math.abs(m.j) < SIDE - 2 ? (m.A ? D.ofA(m.i, m.j) : D.ofB(m.i, m.j)) : [], base = m.A ? DIRS : [Math.PI, (5 * TAU) / 6, TAU / 6]; let mine = list.map((e, d) => (D.own[e] === m.A ? base[d] : null)).filter((d) => d != null); if (!mine.length) mine = [base[0], base[1]];
    const spin = free * (spread(id, 65) * 3 + t * 0.3 * spread(id, 66)), one = mine.length === 1, r = (m.A ? 0.36 : 0.325) * a, hr = 0.2 * a, hs = [[mine[0] + spin, 0.4 * a]]; if (!one) hs.push([mine[1] + spin, 0.4 * a]); else hs.push([mine[0] + spin + rad(104.5), 0.4 * a * free, true]);
    // a lone hydrogen in the sheet means the other points up at you, or down out of sight
    const ball = (p, q, col) => { g.circle(p, q, { fill: g.radial(p, q * 1.03, [[0, shade(col, 0.55)], [0.3, shade(col, 0.2)], [0.64, col], [0.9, shade(col, -0.42)], [1, shade(col, -0.24)]], [p[0] - q * 0.34, p[1] - q * 0.4]), stroke: rim, width: 1.2 }); const wet = clamp((q / g.px - 14) / 20); if (wet > 0) { const h = [p[0] - q * 0.38, p[1] - q * 0.44], w = shade(look.cloud, 0.9); g.circle(h, q * 0.34, { fill: g.radial(h, q * 0.34, [[0, alpha(w, 0.62)], [0.35, alpha(w, 0.3)], [1, alpha(w, 0)]]), alpha: wet }); } }, H = shade(look.cloud, 0.3), under = hs.filter((q) => !q[2] || free > 0.5 || !m.A), over = hs.filter((q) => q[2] && free <= 0.5 && m.A);
    for (const [d, q] of under) ball([x + q * Math.cos(d), y + q * Math.sin(d)], hr, H); const dusk = clamp((r / g.px - 18) / 20); if (dusk > 0) for (const [d, q] of under) g.with({ clip: range(24, (i) => polar(hr, (i / 24) * TAU, [x + q * Math.cos(d), y + q * Math.sin(d)])) }, () => g.circle([x + r * 0.05, y + r * 0.07], r * 1.1, { fill: rim, alpha: 0.32 * dusk })); ball([x, y], r, O); for (const [d, q] of over) ball([x + q * Math.cos(d), y + q * Math.sin(d)], hr * 0.86, H);
  } });
}

// ---- The trip through the cloud: left to right is time, up is higher and colder. The flake hangs at the end of it.
const place = (T, m, tall) => (tall ? [lerp(-92, 74, m), -212 + (T - END) * 7.4] : [lerp(-400, 0, m), (T - END) * 10.2]);
const trip = (s) => [...KEYS.map((q) => s[q]), END];
const kind = (k) => { const { R, H } = cut(k, 1); return H > 45 ? (R > 24 ? "a column with a star on each end" : "a column with no arms") : R > 78 ? "a star with branches" : R > 45 ? "a star with broad arms" : "a small tile"; };

export default {
  ask: "Why does a snowflake have six arms?",
  live: true, still: 2.3, thumb: 0, strip: [2, 5, 7, 9],
  opening: { t0: -12.4, t1: -15.2, t2: -11.4, t3: -15.2, age: 1, ice: 1, mol: 0, a: 0.62, G: 0.75, damp: 0, flow: 0, trip: 0, ring: 0, when: 0.3, hair: 0 },
  frame: [-100, -100, 200, 200], tall: [-72, -100, 144, 200],
  title: { at: "l", room: [0.33, -0.13, 1.13, 1.13], flood: "night", frame: [-100, -100, 200, 200], tall: [-72, -98, 144, 196] },
  beats: [
    { say: "High in a cold cloud, a speck of mist freezes. Its water molecules lock together in rings of six.", flood: "night", at: "bl", set: { age: 0, ice: 0, mol: 1 }, room: [0, 0, 1, 0.94], frame: [-1.9, -1.15, 3.8, 2.3], tall: [-1.14, -1.7, 2.28, 3.3] },
    { say: "More molecules fill the gaps along the edge. The patch keeps six straight sides and six corners.", flood: "night", at: "br", set: { age: 0, ice: 0, mol: 1, G: 3.98 }, room: [-0.1, -0.12, 0.84, 1.1], frame: [-4.4, -4.5, 8.8, 9], tall: [-4.3, -5.2, 8.6, 10.4] },
    { say: "A thousand trillion molecules later it is a flat tile, as wide as this human hair. It still has six corners.", flood: "night", at: "l", set: { age: 0, mol: 0.4, G: 3.98, a: 0.15, hair: 1 }, room: [0.36, 0, 1, 1], frame: [-4.3, -5, 17.5, 10], tall: [-5.1, -5.7, 10.2, 18.4] },
    { say: "Damp air surrounds it. Water drifts in and freezes to the first ice it touches, and the corners stick out the farthest.", flood: "night", at: "bl", set: { age: 0.115, G: 3.98, a: 0.15, damp: 1 }, frame: [-32, -16, 64, 32], tall: [-20, -30, 40, 60] },
    { say: "Beside the flat sides, the air has already given up some of its water. A corner always has fresh, damp air around it.", flood: "night", on: "ground", at: "bc", set: { age: 0.115, G: 3.98, a: 0.15, damp: 1, flow: 1 }, room: [0, 0, 1, 1], frame: [-9, -15.9, 18, 11.2], tall: [-6.5, -23.2, 13, 19] },
    { say: "Each corner runs ahead\nand becomes an arm.", size: "l", flood: "night", at: "l", set: { age: 0.27, G: 3.98, a: 0.15, damp: 1 }, room: [0.32, 0, 1, 1], frame: [-42, -42, 84, 84], tall: [-36, -46, 72, 92] },
    { say: "Wind carries it up into colder air and down into warmer air. Near −15 °C (5 °F) the arms branch like a fern. A few degrees warmer, they spread into flat tiles.", flood: "night", at: "bl", set: { trip: 1 }, frame: [-418, -106, 526, 224], tall: [-104, -300, 208, 404] },
    { say: "The arms can't feel each other. But they all make the same trip, so all six change at the same moment.", flood: "night", at: "r", set: { trip: 1, ring: 1, when: 0.64 }, room: [-0.05, 0, 0.64, 1], frame: [-206, -104, 304, 208], tall: [-104, -300, 208, 404] },
    { say: "Rings of six gave the ice six corners. The corners reached the damp air first, so six arms grew.", flood: "night", at: "r", set: {}, room: [-0.62, -0.29, 0.82, 1.29], frame: [-100, -100, 200, 200], tall: [-100, -62, 116, 170] },
  ],
  play: { say: "Bend the trip up or down to shape the flake. Then keep all of it near −6 °C (21 °F), and find what grows instead of a star.", flood: "night", at: "bl", set: { trip: 1 }, frame: [-418, -106, 526, 224], tall: [-104, -300, 208, 404] },
  handles: KEYS.map((key, i) => ({ key, min: -20, max: -2, from: 10, label: `Temperature ${["at the start", "early on", "halfway", "near the end"][i]}, in degrees Celsius`, value: (s) => `${Math.round(s[key])} degrees Celsius. It grows into ${kind(trip(s))}`.replace("-", "−"), at: (s, env) => place(s[key], KNOTS[i], env.tall) })),
  draw(g, s, { look, view, t, tall, px }) {
    g.flood(look.night);
    const k = trip(s), now = cut(k, s.age), gold = look.sun;
    g.glow([0, 0], Math.max(now.R * 1.7, 9), look.cold, 0.5);
    if (s.trip > 0) {
      const T = [-5, -10, -15, -20], at = (q, m) => place(q, m, tall), [x0, , x1] = view, slide = (1 - s.trip) * (tall ? -260 : -300), dx = tall ? 0 : slide, dy = tall ? slide : 0;
      crowd(g, look, { x0: Math.floor(x0 / 7) * 7, x1, y0: Math.floor(view[1] / 7) * 7, y1: view[3], gap: 7, keep: () => 0.42, color: mix(look.night, look.ground, 0.55), r: 0.6, alpha: 0.7 * s.trip });
      const yb = (q) => at(q, 0)[1] + dy; g.with({ alpha: s.trip }, () => { // the band where arms branch
        g.poly([[x0, yb(-18)], [x1, yb(-18)], [x1, yb(-12)], [x0, yb(-12)]], { fill: g.linear([0, yb(-18)], [0, yb(-12)], [[0, alpha(look.cold, 0)], [0.5, alpha(look.cold, 0.62)], [1, alpha(look.cold, 0)]]) });
        g.line(T.map((q) => [[x0, yb(q)], [x1, yb(q)]]), { stroke: look.ground, width: 0.9, alpha: 0.42, dash: [2, 6] });
        for (const q of T) g.label(`−${-q} °C`, [tall ? -102 : -416, yb(q) - 5 * px], { size: 13, anchor: "start", color: look.ground });
      });
      g.with({ at: [dx, dy], alpha: clamp(s.trip * 3) }, () => {
        const line = range(121, (i) => at(air(k, i / 120), i / 120)); const near = []; if (tall) near.push(line[120], ...range(16, (i) => { const u = (i + 1) / 16, [a, b] = line[120]; return [a * (1 - u) ** 3 + 3 * (a + 26) * u * (1 - u) ** 2 + 3 * 10 * u * u * (1 - u), b * (1 - u) ** 3 + 3 * (b + 4) * u * (1 - u) ** 2 + 3 * (b * 0.45) * u * u * (1 - u)]; }));
        g.line(line, { stroke: shade(look.night, -0.5), width: 7, alpha: 0.6, join: "round" }).line(line, { stroke: gold, width: 3, cap: "round", join: "round" }); if (tall) g.line(near, { stroke: gold, width: 2.2, cap: "round", dash: [0.1, 7], alpha: 0.75 }); // on phones the last flake is shown close up, below
        for (const i of [0, 1, 2]) flake(g, look, { at: at(k[i], KNOTS[i]), k, age: KNOTS[i], size: tall ? 0.44 : 0.92 });
      });
    }
    if (s.hair > 0.01) hair(g, look, tall ? [0, 8.7 + 80 * (1 - s.hair)] : [9.2 + 36 * (1 - s.hair), 0], tall ? Math.PI / 2 : rad(4), 7.2);
    vapor(g, look, { R: now.R, C: now.C, k: s.flow * s.damp });
    damp(g, look, { R: now.R, C: now.C, t, alpha: s.damp, flow: s.flow });
    flake(g, look, { k, age: s.age, alpha: s.ice, calm: s.flow });
    lattice(g, look, { a: s.a, G: s.G, t, alpha: s.mol });
    if (s.ring > 0) { // one moment of the trip, and the six places that grew in it
      const r = read(life(k).R, s.when * N), six = range(6, (i) => polar(r, UP + i * SIX)), o = s.ring, p = place(air(k, s.when), s.when, tall), bead = (c, q) => g.circle(c, q + 1.6 * px, { fill: shade(look.night, -0.4), alpha: o }).circle(c, q, { fill: g.radial(c, q * 1.4, [[0, shade(gold, 0.55)], [0.5, gold], [1, shade(gold, -0.35)]], [c[0] - q * 0.4, c[1] - q * 0.4]), alpha: o });
      g.poly(six, { stroke: shade(look.night, -0.4), width: 5, alpha: 0.5 * o }).poly(six, { stroke: gold, width: 2.2, dash: [7, 6], alpha: o }); for (const c of six) bead(c, 2.6); bead(p, 5.5 * px + 1.4);
    }
  },
  notes: {
    answer: "Water molecules freeze together in rings of six, so an ice crystal starts out as a flat tile with six corners. The corners stick out into the damp air and catch more water than the sides. They run ahead and grow into six arms. The arms match because they all drift through the same air.",
    meet: [["Your sleeve", "Catch flakes on a cold, dark sleeve. The big branching stars grow where the cloud is near −15 °C (5 °F)."], ["A tiny spool", "Some snow looks like a column with a star at each end. It grew as a column near −6 °C, then rose into colder air and changed shape."], ["Frost on a window", "The ferns on cold glass grow the same way. A tip that sticks out into damp air catches more water and gets longer."], ["A real snowfall", "Few flakes are this even. Most have a broken arm, or one that grew a little faster than the rest."]],
    number: ["−15 °C", "About 5 °F. At this temperature the arms of a snowflake grow fastest and branch the most."],
    wrong: ["A snowflake is a frozen raindrop.", "A frozen raindrop is a small ball of ice. A snowflake starts as a speck of frozen mist, thinner than a hair. Nearly all the rest of it grows straight from the water hidden in the air, one molecule at a time."],
    about: { name: "Snowflake", wiki: "https://en.wikipedia.org/wiki/Snowflake" }, see: ["chemistry/crystallization", "mathematics/fractal", "weather/cloud", "weather/rain"],
  },
};
