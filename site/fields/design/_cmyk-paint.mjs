// A scarlet macaw, painted as four amounts of ink and then turned into four lists of dots.
// The picture is 660 wide and 800 tall. This takes a computer a third of a second, so no page loads it:
// `node site/fields/design/_cmyk-paint.mjs` paints the bird and writes its dots into _cmyk.mjs, which the page reads.
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { clamp, cubic, hash, lerp, noise2, rad, smooth, through } from "../../engine/math.mjs";
import { dotFor } from "./parts.mjs";

export const BOX = [-330, -300, 330, 500], PITCH = 6.4, ANGLES = [0, 75, 15, 45]; // yellow, magenta, cyan, black
const CELL = 2.5, W = 264, H = 320, art = new Float32Array(W * H * 4), o = [0, 0, 0, 0];

// ---- painting: fill a shape point by point. put(x, y) leaves the four amounts in o, or adds to them
function fill(shape, put, add) {
  let a = 1e9, b = -1e9; for (const p of shape) { a = Math.min(a, p[1]); b = Math.max(b, p[1]); }
  for (let j = Math.max(0, Math.ceil((a - BOX[1]) / CELL - 0.5)); j <= Math.min(H - 1, Math.floor((b - BOX[1]) / CELL - 0.5)); j++) {
    const y = BOX[1] + (j + 0.5) * CELL, xs = [];
    for (let i = 0, k = shape.length - 1; i < shape.length; k = i++) { const p = shape[k], q = shape[i]; if (p[1] > y !== q[1] > y) xs.push(p[0] + ((y - p[1]) * (q[0] - p[0])) / (q[1] - p[1])); }
    xs.sort((m, n) => m - n);
    for (let h = 0; h + 1 < xs.length; h += 2) for (let i = Math.max(0, Math.ceil((xs[h] - BOX[0]) / CELL - 0.5)); i <= Math.min(W - 1, Math.floor((xs[h + 1] - BOX[0]) / CELL - 0.5)); i++) {
      const n = (j * W + i) * 4; for (let c = 0; c < 4; c++) o[c] = art[n + c]; put(BOX[0] + (i + 0.5) * CELL, y); for (let c = 0; c < 4; c++) art[n + c] = clamp(o[c]);
    }
  }
}
const set = (y, m, c, k) => { o[0] = y; o[1] = m; o[2] = c; o[3] = k; };

/** One feather, from its root along angle a. root and tip are amounts of [yellow, magenta, cyan, black]. It drops a shadow on whatever lies under it. */
function feather([bx, by], a, L, w, root, tip, { drop = 0.2, warm = false, rim = 0.16, turn = 0.5 } = {}) {
  const c = Math.cos(a), s = Math.sin(a), wide = (t) => (t < 0.62 ? 0.62 + 0.38 * Math.sin((t / 0.62) * 1.571) : Math.sqrt(Math.max(0, 1 - ((t - 0.62) / 0.38) ** 2))), shape = [];
  for (let i = 0; i <= 14; i++) shape.push([(i / 14) * L, (-w / 2) * wide(i / 14)]); for (let i = 14; i >= 0; i--) shape.push([(i / 14) * L, (w / 2) * wide(i / 14)]);
  const on = (dx, dy) => shape.map(([u, v]) => [bx + dx + u * c - v * s, by + dy + u * s + v * c]);
  if (drop) fill(on(0.1 * w + 1.5, 0.14 * w + 2), () => { if (warm) o[1] += drop * 1.5 * (1 - o[1]); else { o[3] += drop * (1 - o[3]); o[2] += drop * 0.4 * (1 - o[2]); } });
  fill(on(0, 0), (x, y) => {
    const u = ((x - bx) * c + (y - by) * s) / L, v = ((y - by) * c - (x - bx) * s) / (w / 2), k = smooth(clamp((u - turn + 0.22) / 0.44)), edge = clamp((Math.max(Math.abs(v) / wide(clamp(u)), (u - 0.62) / 0.38) - 0.74) / 0.26), barb = 0.05 * Math.sin((u * L + Math.abs(v) * w * 0.7) * 0.55), light = 1 - rim * edge * (v < 0 ? 1.2 : 0.6) + barb;
    const Y = lerp(root[0], tip[0], k); set(Y > 0.9 ? Y : Y * light, lerp(root[1], tip[1], k) * light, lerp(root[2], tip[2], k) * light, lerp(root[3], tip[3], k) + (warm ? 0 : (Math.abs(v) * w < 2.4 ? 0.13 : 0) + (v > 0.3 ? 0.06 : 0))); if (warm) o[1] += (Math.abs(v) * w < 2.4 ? 0.16 : 0) + (v > 0.3 ? 0.06 : 0);
  });
}

const curve = (pts, closed = true) => through(pts, 10, closed);
const CREST = curve([[-92, -204], [-62, -240], [-8, -258], [52, -248], [98, -212], [124, -158], [136, -98], [160, -36], [206, 8], [262, 40], [336, 70]], false), CHEST = curve([[-140, 506], [-160, 400], [-171, 300], [-166, 216], [-150, 146], [-128, 86], [-112, 40], [-102, 0]], false);
const BODY = [...CREST, [336, 506], ...CHEST];
const UPPER = curve([[-86, -206], [-128, -216], [-176, -196], [-211, -152], [-227, -100], [-226, -50], [-210, -6], [-201, -34], [-190, -66], [-168, -88], [-138, -95], [-104, -90], [-88, -120], [-80, -166]]);
const LOWER = curve([[-100, -92], [-140, -95], [-170, -84], [-187, -58], [-184, -26], [-164, 0], [-134, 12], [-104, 8], [-86, -18], [-86, -60]]);
const FACE = curve([[-84, -204], [-44, -218], [8, -202], [46, -164], [56, -112], [40, -62], [6, -28], [-40, -8], [-84, 0], [-104, -30], [-96, -90], [-84, -150]]);
const EYE = [-20, -160];

const RED = [1, 0.86, 0, 0.03], DEEP = [1, 0.95, 0.12, 0.14], ORANGE = [1, 0.52, 0, 0], GOLD = [1, 0.3, 0, 0], YELLOW = [1, 0.05, 0, 0], LIME = [0.82, 0, 0.36, 0], LEAF = [0.88, 0, 0.66, 0.02], TEAL = [0.4, 0.04, 0.84, 0.03], BLUE = [0.02, 0.34, 0.9, 0.04], NIGHT = [0, 0.62, 0.96, 0.16];

// ---- the small feathers of the body, from the tail end up to the head, all lying away from the beak
const FROM = [-160, -345], inside = (p) => { let c = false; for (let i = 0, k = BODY.length - 1; i < BODY.length; k = i++) { const a = BODY[k], b = BODY[i]; if (a[1] > p[1] !== b[1] > p[1] && p[0] < a[0] + ((p[1] - a[1]) * (b[0] - a[0])) / (b[1] - a[1])) c = !c; } return c; };
fill(BODY, () => set(...DEEP));
for (let row = 58; row >= 0; row--) {
  const d = 96 + row * 15.5, size = lerp(21, 46, clamp(row / 44)), n = Math.ceil((1.75 * d) / size);
  for (let i = 0; i < n; i++) {
    const a = 0.02 + ((i + (row % 2) / 2) / n) * 1.75, p = [FROM[0] + d * Math.cos(a), FROM[1] + d * Math.sin(a)]; if (!inside(p)) continue;
    const tip = [p[0] + size * Math.cos(a), p[1] + size * Math.sin(a)], shadow = clamp(((tip[0] - 0.45 * tip[1]) / 420) * 0.5 + 0.1) * 0.3, j = 0.08 * (hash(i + row * 91, 3) - 0.5);
    feather(p, a + j, size * 1.2, size * 1.14, [1, 1, 0.1, 0.24 + shadow], [1, 0.82 + j, 0, shadow * 0.4], { drop: 0.16, rim: 0.34, turn: 0.4 });
  }
}
// ---- the wing: rows of feathers around the shoulder, the outer rows first
const S = [44, 52], WARM = [YELLOW, GOLD, ORANGE], ROWS = [[446, 190, 70, NIGHT, NIGHT], [374, 184, 66, NIGHT, BLUE], [308, 154, 60, BLUE, BLUE], [254, 122, 54, BLUE, TEAL], [208, 100, 50, LEAF, TEAL], [168, 86, 46, YELLOW, LIME], [134, 72, 42, GOLD, YELLOW], [102, 62, 38, ORANGE, GOLD], [72, 54, 34, RED, ORANGE], [44, 46, 31, DEEP, RED], [16, 42, 28, DEEP, RED]];
ROWS.forEach(([r, L, w, root, tip], row) => {
  const a0 = rad(-14 + 0.07 * r), a1 = rad(116 - 0.045 * r), n = Math.max(3, Math.round(((a1 - a0) * (r + L * 0.55)) / (w * 0.76)));
  for (let i = n; i >= 0; i--) { const t = (i + (row % 2) / 2) / n, a = lerp(a0, a1, t), b = lerp(a, rad(62), 0.16) + 0.05 * (hash(i, row) - 0.5), p = [S[0] + r * Math.cos(a), S[1] + r * Math.sin(a)]; feather(p, b, L * (0.95 + 0.1 * hash(i, row + 20)), w, root, tip, { drop: 0.26, warm: WARM.includes(root), rim: 0.2 }); }
});
// nothing sticks out past the outline of the bird
for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) if (!inside([BOX[0] + (i + 0.5) * CELL, BOX[1] + (j + 0.5) * CELL])) art.fill(0, (j * W + i) * 4, (j * W + i) * 4 + 4);
// ---- the head
fill(FACE.map(([x, y]) => [x + 3, y + 4]), () => { o[3] += 0.12; });
fill(FACE, (x, y) => { const low = clamp((y + 90) / 90), k = 0.02 + 0.12 * low + 0.04 * noise2(x * 0.05, y * 0.05, 3); set(0.05 + 0.1 * low, 0.04 + 0.06 * low, 0, k); });
for (const [a, b, c, d] of [[[-62, -134], [-30, -122], [6, -126], [34, -150]], [[-70, -112], [-34, -98], [10, -100], [42, -122]], [[-74, -88], [-38, -74], [4, -74], [38, -94]], [[-78, -64], [-46, -50], [-6, -50], [26, -66]], [[-78, -40], [-52, -28], [-22, -28], [6, -42]], [[-64, -190], [-34, -196], [-2, -188], [22, -168]]]) cubic(a, b, c, d, 9).forEach((p, i) => feather(p, 0.7, 10, 6.5, [0.9, 0.8, 0, 0], [0.9, 0.7, 0, 0], { drop: 0, rim: 0 }));
fill(LOWER, (x, y) => { const shine = Math.exp(-(((x + 166) / 10) ** 2) - ((y + 40) / 26) ** 2); set(0.55, 0.55, 0.55, 0.96 - 0.62 * shine); });
fill(UPPER.map(([x, y]) => [x + 4, y + 6]), (x, y) => { if (x > -110) o[3] += 0.2; });
fill(UPPER, (x, y) => {
  const r = Math.hypot((x + 96) / 1.02, (y + 92) / 0.98), out = clamp((r - 40) / 92), base = clamp((x + 128) / 40), low = clamp((y + 150) / 130), gape = smooth(clamp((x + 172) / 40)) * smooth(clamp((y + 128 - 0.18 * (x + 130)) / 26)), tip = smooth(clamp((y + 44) / 34));
  const dark = Math.max(gape, tip * 0.85), glow = Math.exp(-(((r - 104) / 12) ** 2)) * clamp((-60 - y) / 80);
  const rim = smooth(clamp((r - 112) / 18)), horn = 0.2 + 0.2 * low + 0.35 * rim; set(lerp(horn, 0.55, dark), lerp(horn * 0.5, 0.55, dark), lerp(0.16 * rim, 0.5, dark), clamp(lerp(0.03 + 0.16 * low * (1 - out) + 0.14 * base + 0.2 * rim, 0.95, dark) - 0.12 * glow));
});
fill(curve([[-86, -200], [-98, -206], [-104, -186], [-97, -168], [-84, -170]]), () => set(0.12, 0.14, 0.02, 0.1)); // the soft skin over the nostril
const round = (c, r) => Array.from({ length: 28 }, (_, i) => [c[0] + r * Math.cos((i / 28) * 6.2832), c[1] + r * Math.sin((i / 28) * 6.2832)]);
fill(round(EYE, 23), () => set(0.3, 0.3, 0.2, 0.7)); fill(round(EYE, 19), (x) => set(0.85, 0.08 + 0.014 * (x - EYE[0] + 14), 0, 0.02)); fill(round(EYE, 11), () => set(0.5, 0.5, 0.5, 1)); fill(round([EYE[0] - 5.5, EYE[1] - 6], 4.4), () => set(0, 0, 0, 0));

// ---- from amounts to dots. Each ink has its own slanted grid, and each dot covers as much of its square as the picture asks for
const amount = (x, y, c) => { let v = 0; for (const [a, b] of [[0, 0], [1.7, 0.7], [-0.7, 1.7], [-1.7, -0.7], [0.7, -1.7]]) { const i = Math.floor((x + a - BOX[0]) / CELL), j = Math.floor((y + b - BOX[1]) / CELL); if (i >= 0 && j >= 0 && i < W && j < H) v += art[(j * W + i) * 4 + c]; } return v / 5; };
/** Four lists of rows. A row holds [x, y, r] for a dot and [x, y, 0, x1, y1] for a stretch where the dots run into solid ink. */
export const DOTS = ANGLES.map((deg, c) => {
  const u = [Math.cos(rad(deg)), Math.sin(rad(deg))], v = [-u[1], u[0]], at = [EYE[0], EYE[1]], far = Math.ceil(1000 / PITCH), out = [];
  for (let j = -far; j <= far; j++) {
    let run = null; const row = [];
    for (let i = -far; i <= far; i++) {
      const x = at[0] + (u[0] * i + v[0] * j) * PITCH, y = at[1] + (u[1] * i + v[1] * j) * PITCH, inside = x > BOX[0] - 3 && x < BOX[2] + 3 && y > BOX[1] - 3 && y < BOX[3] + 3, k = inside ? amount(clamp(x, BOX[0] + 1, BOX[2] - 1), clamp(y, BOX[1] + 1, BOX[3] - 1), c) : 0;
      if (k > 0.965) { if (run) { run[3] = x; run[4] = y; } else row.push((run = [x, y, 0, x, y])); continue; }
      run = null; const r = dotFor(k, PITCH); if (r > 0.55) row.push([x, y, r]);
    }
    if (row.length) out.push(row);
  }
  return out;
});

// ---- write them down: one letter for each place on an ink's grid. "." is bare paper, "~" is solid ink, any other letter is the size of the dot
const KEY = Array.from({ length: 93 }, (_, i) => String.fromCharCode(33 + i)).filter((c) => !"\"\\`$.<&".includes(c)).join(""), LEAST = 0.55, MOST = Math.max(...DOTS.flat(2).filter((d) => d.length === 3).map((d) => d[2])), STEP = (MOST - LEAST) / (KEY.length - 1);
const INK = DOTS.map((rows, c) => {
  const u = [Math.cos(rad(ANGLES[c])), Math.sin(rad(ANGLES[c]))], at = (x, y) => [Math.round(((x - EYE[0]) * u[0] + (y - EYE[1]) * u[1]) / PITCH), Math.round(((y - EYE[1]) * u[0] - (x - EYE[0]) * u[1]) / PITCH)], lines = new Map();
  for (const row of rows) for (const d of row) { const [i, j] = at(d[0], d[1]), l = lines.get(j) ?? lines.set(j, new Map()).get(j); if (d.length === 3) l.set(i, KEY[Math.round((d[2] - LEAST) / STEP)]); else for (let q = i; q <= at(d[3], d[4])[0]; q++) l.set(q, "~"); }
  const js = [...lines.keys()], j0 = Math.min(...js); return [j0, Array.from({ length: Math.max(...js) - j0 + 1 }, (_, n) => { const l = lines.get(j0 + n); if (!l) return ""; const is = [...l.keys()], i0 = Math.min(...is); return (i0 + 500).toString(36).padStart(2, "0") + Array.from({ length: Math.max(...is) - i0 + 1 }, (_, m) => l.get(i0 + m) ?? ".").join(""); }).join(" ")];
});
if (process.argv[1] === fileURLToPath(import.meta.url)) writeFileSync(fileURLToPath(new URL("./_cmyk.mjs", import.meta.url)), `// The dots of the macaw, written by _cmyk-paint.mjs. Change the bird there, not here.
export const PITCH = ${PITCH};
const EYE = ${JSON.stringify(EYE)}, ANGLES = ${JSON.stringify(ANGLES)}; // the grids all pass through the eye, each at its own slant: yellow, magenta, cyan, black
const KEY = ${JSON.stringify(KEY)}, LEAST = ${LEAST}, STEP = ${STEP.toFixed(6)}; // one letter for each place: "." is bare paper, "~" is solid ink, any other is the size of its dot
const INK = [
${INK.map((l) => "  " + JSON.stringify(l)).join(",\n")},
];
/** Four lists of rows. A row holds [x, y, r] for a dot and [x, y, 0, x1, y1] for a stretch where the dots run into solid ink. */
export const DOTS = INK.map(([j0, text], c) => {
  const t = (ANGLES[c] * Math.PI) / 180, u = Math.cos(t) * PITCH, v = Math.sin(t) * PITCH;
  return text.split(" ").map((line, n) => {
    const row = [], i0 = parseInt(line.slice(0, 2), 36) - 500, j = j0 + n; let run = null;
    for (let q = 2; q < line.length; q++) {
      const a = line[q], i = i0 + q - 2, x = EYE[0] + u * i - v * j, y = EYE[1] + v * i + u * j;
      if (a === "~") { if (run) { run[3] = x; run[4] = y; } else row.push((run = [x, y, 0, x, y])); continue; }
      run = null; if (a !== ".") row.push([x, y, LEAST + KEY.indexOf(a) * STEP]);
    }
    return row;
  }).filter((row) => row.length);
});
`);
