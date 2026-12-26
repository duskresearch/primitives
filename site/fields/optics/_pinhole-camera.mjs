// The harbor and the dark room. Units are centimeters, and everything stands at its true size and distance.
// x runs from the harbor (minus) through the hole at x = 0 into the room (plus). y runs across, z is up.
import { add3, space } from "../../engine/solid.mjs";
import { P, clamp, hash, lerp, range, smooth, through, wobble, polar } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";

export const HOLE = [0, 0, 150], TOWER = [-900, 150], SHIP = -1250, SEA = -60, SHEET = { w: 340, top: 262, low: 22 }, GAP = 90, WALL = 300, NEAR = -320, FAR = 330;
export const LAMP = [-872, 150, 402], DOOR = [-840, 150, 40]; // the two points whose light we follow
/** Where light from a point lands, once it has gone through the hole (or past any other point q) to the sheet at x = far. */
export const lands = (a, far, q = HOLE) => add3(q, [q[0] - a[0], q[1] - a[1], q[2] - a[2]], (far - q[0]) / (q[0] - a[0]));
/** A phone looks more along the light and from higher up, so the harbor stands above the room. */
export const camera = (g, s, tall) => { const u = 1 - s.cut, m = (1 - s.spots) * u; return space(g, { yaw: tall ? lerp(s.yaw, -90, 0.56 * m) : s.yaw, pitch: tall ? s.pitch + lerp(11, 17, m) * u * smooth((s.yaw + 90) / 50) : s.pitch }); };

// ---- The harbor light: rings of radius and height, the same ones for the solid tower and for its picture
const BANDS = range(5, (i) => [i * 72, (i + 1) * 72]), rad = (z) => lerp(62, 40, z / 360);
const stripe = (look, i) => (i % 2 ? look.bone : look.enamel);
export function tower(w, look) {
  const at = [...TOWER, 0], o = { at, n: 40 };
  w.lathe({ profile: [[128, SEA - 6], [116, -10], [116, 0], [0, 0]], ...o, color: shade(look.iron, -0.06), creases: [1, 2], depth: 9 });
  BANDS.forEach(([a, b], i) => w.lathe({ profile: [[rad(a), a], [rad(b), b]], ...o, color: stripe(look, i), depth: 8 - i * 0.1, gloss: 0.1 }));
  w.lathe({ profile: [[40, 352], [60, 364], [60, 372], [0, 372]], ...o, color: look.iron, creases: [1, 2], depth: 5 });
  w.lathe({ profile: [[29, 372], [29, 430]], ...o, color: mix(look.light, look.glass, 0.2), depth: 4, gloss: 0 });
  w.line(range(8, (i) => { const a = (i / 8) * Math.PI * 2; return [[at[0] + 29 * Math.cos(a), at[1] + 29 * Math.sin(a), 372], [at[0] + 29 * Math.cos(a), at[1] + 29 * Math.sin(a), 430]]; }).filter(([p]) => (p[0] - at[0]) * w.eye[0] + (p[1] - at[1]) * w.eye[1] > 0), { stroke: look.edge, width: 1.2, depth: 3 });
  w.lathe({ profile: [[38, 428], [34, 444], [18, 460], [5, 466], [5, 478], [0, 482]], ...o, color: look.enamel, depth: 2 });
  w.line([1, 0.5].map((k) => range(41, (i) => { const a = (i / 40) * Math.PI * 2; return [at[0] + 57 * Math.cos(a), at[1] + 57 * Math.sin(a), 372 + 20 * k]; })), { stroke: look.edge, width: 1, depth: 1 });
  w.decal([TOWER[0] + 61, TOWER[1], 0], [0, 1, 0], [0.062, 0, -1], (g) => door(g, look), { layer: 1 });
}
const door = (g, look) => g.poly([[-17, 0], [-17, -52], ...range(9, (i) => [-17 * Math.cos((i / 8) * Math.PI), -52 - 15 * Math.sin((i / 8) * Math.PI)]), [17, 0]], { fill: shade(look.deep, 0.05), stroke: look.edge, width: 1 }).circle([9, -34], 2.4, { fill: look.light });
/** Seen straight on from the hole: y to the right, height up the page, in centimeters. */
function towerFlat(g, look) {
  const tone = (c, r) => g.linear([-r, 0], [r, 0], [[0, shade(c, 0.12)], [0.35, c], [1, shade(c, -0.42)]]), pen = { stroke: look.edge, width: 0.9 };
  g.poly([[-128, -SEA + 6], [-116, 10], [-116, 0], [116, 0], [116, 10], [128, -SEA + 6]], { fill: tone(shade(look.iron, -0.06), 120), ...pen }).ellipse([0, 0], 116, 12, { fill: shade(look.iron, 0.14), ...pen });
  BANDS.forEach(([a, b], i) => g.poly([[-rad(a), -a], [rad(a), -a], [rad(b), -b], [-rad(b), -b]], { fill: tone(stripe(look, i), 60), ...pen }));
  g.with({ at: [0, -2] }, () => door(g, look)); g.rect(-29, -430, 58, 60, { fill: tone(mix(look.light, look.glass, 0.12), 60), ...pen }).line([-15, 0, 15].map((x) => [[x, -430], [x, -372]]), { ...pen });
  g.poly([[-40, -352], [-60, -364], [-60, -372], [60, -372], [60, -364], [40, -352]], { fill: tone(look.iron, 60), ...pen }).line([[[-57, -372], [-57, -392], [57, -392], [57, -372]]], pen);
  g.poly([[-38, -428], [-34, -444], [-18, -460], [-5, -466], [-5, -480], [5, -480], [5, -466], [18, -460], [34, -444], [38, -428]], { fill: tone(look.enamel, 38), ...pen });
}
// ---- The boat, sailing along y
const HULL = [[-165, -52], [-120, -44], [-40, -40], [60, -46], [130, -58], [178, -74]], SAILS = [[[-8, -470], [-14, -70], [-150, -78]], [[8, -430], [168, -84], [12, -76]]], hull = [...HULL, [150, 0], [-140, 0]];
const sails = (g, look) => { g.rect(-6, -482, 9, 440, { fill: shade(look.brass, -0.1), stroke: look.edge, width: 0.9 }); SAILS.forEach(([a, b, c], i) => g.poly([a, b, ...range(7, (k) => { const p = P(b, c, k / 6); return [p[0], p[1] + Math.sin((k / 6) * Math.PI) * 9]; }), ...range(9, (k) => { const p = P(c, a, k / 8), d = Math.sin((k / 8) * Math.PI) * 15; return [p[0] + (i ? d : -d), p[1]]; })], { fill: g.linear(b, c, i ? [[0, shade(look.enamel, -0.1)], [1, shade(look.enamel, 0.16)]] : [[0, shade(look.bone, 0.2)], [1, shade(look.bone, -0.16)]]), stroke: look.edge, width: 1 })); };
export function boat(w, look, y) {
  const beam = (v) => 58 * Math.max(0, 1 - Math.abs((v + 20) / 200) ** 2.6), rim = (k) => HULL.map(([v, z]) => [SHIP + k * beam(v), y + v, SEA - z]), low = (k) => [[150, 0.1], [60, 0.8], [-40, 0.9], [-140, 0.6]].map(([v, b]) => [SHIP + k * 40 * b, y + v, SEA]);
  w.paint([SHIP, y, 0], (g = w.g) => { const f = (l) => l.map(w.p); g.poly(f([...rim(1), ...rim(-1).reverse()]), { fill: shade(look.brass, -0.5), stroke: look.edge, width: 1 }); }, { nudge: 2 });
  w.decal([SHIP, y, SEA], [0, 1, 0], [0, 0, -1], (g) => sails(g, look), { nudge: 1 });
  w.paint([SHIP, y, 0], () => { const n = rim(1).map(w.p), q = low(1).map(w.p); w.g.poly([...n, ...q], { fill: w.g.linear(n[0], q[1], [[0, shade(look.bone, -0.12)], [1, shade(look.bone, -0.45)]]), stroke: look.edge, width: 1 }).line(n, { stroke: look.enamel, width: 3 }); }, { nudge: -2 });
}
const boatFlat = (g, look) => { sails(g, look); g.poly(hull, { fill: g.linear([0, -60], [0, 0], [[0, look.bone], [1, shade(look.bone, -0.4)]]), stroke: look.edge, width: 0.9 }).line(HULL, { stroke: look.enamel, width: 2 }); };

const skies = (look) => [[0, mix(look.light, look.ink, 0.6)], [0.26, mix(look.light, look.glass, 0.5)], [0.6, look.glass], [1, mix(look.glass, look.iron, 0.4)]], seas = (look) => [[0, mix(look.glass, look.iron, 0.3)], [0.3, look.iron], [1, mix(look.iron, look.deep, 0.5)]];
/** The view from the hole, the right way up, as large as the hole paints it on a sheet far centimeters behind. */
export function view(g, look, far, y, t) {
  const X = 260, k = far / 300;
  g.with({ scale: k }, () => {
    g.rect(-X * 2, -300, X * 4, 301, { fill: g.linear([0, 0], [0, -130], skies(look)) });
    [[-150, -84, 1], [96, -100, 0.8], [30, -44, 0.55], [-62, -30, 0.4], [170, -36, 0.5]].forEach(([x, v, z], i) => { for (let j = 0; j < 4; j++) { const u = (j - 1.5) * 15 * z; g.ellipse([x + u, v - 5 * z * hash(i, j)], (15 + 7 * hash(i, j + 9)) * z, (6 + 4 * hash(i, j + 5)) * z, { fill: mix(look.ink, look.glass, 0.2) }); } });
    g.poly([[-X * 2, 1], ...range(60, (i) => { const x = lerp(-X * 2, X * 2, i / 59); return [x, -11 * clamp(0.5 + wobble(x / 40, 4)) * smooth((Math.abs(x + 20) - 20) / 120)]; }), [X * 2, 1]], { fill: mix(look.glass, look.deep, 0.5) });
    g.rect(-X * 2, 0, X * 4, 300, { fill: g.linear([0, 0], [0, 120], seas(look)) });
    if (t != null) for (let i = 0; i < 44; i++) { const v = 3 + 118 * hash(i, 1) ** 1.7, x = (hash(i, 2) - 0.5) * 460 + 3 * Math.sin(t * 0.8 + i); g.ellipse([x, v], (3 + 9 * hash(i, 3)) * (0.35 + v / 90), 0.35 + v / 160, { fill: i % 3 ? mix(look.light, look.ink, 0.4) : look.deep, alpha: 0.28 + 0.2 * Math.sin(t * 1.4 + i * 2) }); }
    const K = 300 / -SHIP, T = 300 / -TOWER[0];
    g.with({ at: [y * K, (150 - SEA) * K], scale: K }, () => { g.with({ scale: [1, -0.4], alpha: 0.25 }, () => sails(g, look)); boatFlat(g, look); });
    g.with({ at: [TOWER[1] * T, 150 * T], scale: T }, () => towerFlat(g, look));
  });
}
/** The color of the view at one spot, for painting it dot by dot. x and v are on a sheet 300 behind the hole. */
export function tint(look, x, v, y) {
  const T = 300 / -TOWER[0], K = 300 / -SHIP, a = x / T - TOWER[1], z = 150 - v / T, r = Math.abs(a), b = x / K - y, h = v / K - 150 + SEA;
  const dark = (c, w) => shade(c, lerp(0.1, -0.36, clamp((a / w + 1) / 2)));
  if (z > SEA && z < 0 && r < 120) return dark(look.iron, 120); if (z >= 0 && z < 68 && r < 17) return look.deep; if (z >= 0 && z < 352 && r < rad(z)) return dark(stripe(look, Math.floor(z / 72)), 60);
  if (z >= 352 && z < 374 && r < 60) return look.iron; if (z >= 374 && z < 430 && r < 29) return look.light; if (z >= 430 && z < 470 && r < lerp(38, 5, (z - 430) / 40)) return dark(look.enamel, 38);
  if (h < 0 && h > -56 && b > -160 && b < 165) return look.bone; if (h <= -56 && h > -470) { const u = (h + 470) / 400; if (b < -5 && b > -150 * u) return look.bone; if (b > 5 && b < 165 * u) return look.enamel; }
  const pick = (l, u) => { let i = 1; while (i < l.length - 1 && l[i][0] < u) i++; return mix(l[i - 1][1], l[i][1], clamp((u - l[i - 1][0]) / (l[i][0] - l[i - 1][0]))); };
  return v < 0 ? pick(skies(look), clamp(-v / 130)) : pick(seas(look), clamp(v / 120));
}

/** Daylight: a pool of bright sea and sky that fades into the page, with the tower and the boat standing in it. */
export function harbor(g, w, look, y, t) {
  const c = w.p([-1180, 40, 150]), R = 900; g.with({ at: c, scale: [1, 0.8] }, () => g.circle([0, 0], R, { fill: g.radial([0, 0], R, [[0, alpha(mix(look.light, look.ink, 0.35), 0.95)], [0.3, alpha(mix(look.light, look.glass, 0.5), 0.8)], [0.58, alpha(look.glass, 0.42)], [0.82, alpha(look.glass, 0.1)], [1, alpha(look.glass, 0)]]) }));
  w.decal([-1060, -60, SEA], [1, 0, 0], [0, 1, 0], (h) => { h.circle([0, 0], 760, { fill: h.radial([0, 0], 760, [[0, mix(look.glass, look.iron, 0.4)], [0.55, mix(look.iron, look.glass, 0.2)], [0.8, alpha(look.iron, 0.55)], [1, alpha(look.iron, 0)]]) }); }, { layer: -3 });
  for (let i = 0; i < 90; i++) { const r = 660 * Math.sqrt(hash(i, 41)), a = hash(i, 42) * 6.283, x = -1060 + r * Math.cos(a), v = -60 + r * Math.sin(a) + 9 * Math.sin(t * 0.7 + i), l = 14 + 34 * hash(i, 43); w.line([[x, v - l, SEA], [x, v + l, SEA]], { layer: -2, stroke: i % 3 ? mix(look.light, look.ink, 0.5) : look.deep, width: 1.4, alpha: (0.22 + 0.2 * Math.sin(t * 1.3 + i * 2)) * (1 - r / 700) }); }
  if (y > TOWER[1] + 900) return; w.done(); boat(w, look, y); w.done(); tower(w, look); w.done();
}

/** The dark room: floor, far wall, and the window wall with its shutter. open swings the shutter in. cut takes away the near half. */
export function room(g, w, look, { hole, open, cut, day }) {
  const near = lerp(NEAR, 0, cut), F = (pts, o) => g.poly(pts.map(w.p), { stroke: look.edge, width: 1, ...o }), wood = mix(look.brass, look.ground, 0.62), wall = mix(look.iron, look.ground, 0.58), dim = (c, k) => mix(c, look.light, 0.16 * day * k);
  const lip = 14 * clamp(-w.eye[1] * 3), deep = 560, tone = (c, a, b, k = 1) => g.linear(w.p(a), w.p(b), [[0, dim(shade(c, 0.05), k)], [1, shade(c, -0.55)]]);
  F([[-16, NEAR, 0], [deep, NEAR, 0], [deep, FAR, 0], [-16, FAR, 0]], { fill: tone(wood, [40, 0, 0], [deep, 0, 0], 1.6) });
  g.line(range(13, (i) => { const y = lerp(NEAR, FAR, (i + 0.5) / 13); return [w.p([0, y, 0]), w.p([deep, y, 0])]; }), { stroke: look.edge, width: 1, alpha: 0.6 });
  F([[-16, NEAR, 0], [deep, NEAR, 0], [deep, NEAR, -12], [-16, NEAR, -12]], { fill: shade(wood, -0.3) }); F([[deep, NEAR, 0], [deep, FAR, 0], [deep, FAR, -12], [deep, NEAR, -12]], { fill: shade(wood, -0.15) });
  F([[0, FAR, 0], [deep, FAR, 0], [deep, FAR, WALL], [0, FAR, WALL]], { fill: tone(shade(wall, -0.14), [0, FAR, 150], [deep, FAR, 150]) }); F([[-16, FAR, WALL], [deep, FAR, WALL], [deep, FAR + lip, WALL], [-16, FAR + lip, WALL]], { fill: shade(wall, 0.16) });
  // the window wall
  const a = Math.max(near, -GAP), sill = 150 - GAP, head = 150 + GAP, inner = [[near, 0], [FAR, 0], [FAR, WALL], [near, WALL]].map(([y, z]) => w.p([0, y, z])), win = [[a, sill], [GAP, sill], [GAP, head], [a, head]].map(([y, z]) => w.p([0, y, z]));
  F([[-16, near, WALL], [0, near, WALL], [0, FAR, WALL], [-16, FAR, WALL]], { fill: shade(wall, 0.16) });
  g.poly(win, { fill: g.linear(w.p([0, 0, sill]), w.p([0, 0, head]), [[0, mix(look.glass, look.light, 0.45)], [1, mix(look.light, look.ink, 0.3)]]) });
  F([[-16, GAP, sill], [0, GAP, sill], [0, GAP, head], [-16, GAP, head]], { fill: mix(wall, look.light, 0.35) }); F([[-16, a, sill], [0, a, sill], [0, GAP, sill], [-16, GAP, sill]], { fill: mix(wall, look.light, 0.5) });
  g.poly([inner, win], { fill: g.linear(w.p([0, NEAR, 150]), w.p([0, FAR, 150]), [[0, dim(wall, 0.4)], [0.5, dim(shade(wall, 0.05), 1)], [1, shade(wall, -0.22)]]), rule: "evenodd", stroke: look.edge, width: 1.1 });
  g.line(range(16, (i) => lerp(NEAR, FAR, (i + 0.5) / 16)).filter((y) => y > near).flatMap((y) => (Math.abs(y) < GAP + 8 ? [[0, sill - 6], [head + 6, WALL]] : [[0, WALL]]).map(([p, q]) => [w.p([0, y, p]), w.p([0, y, q])])), { stroke: look.edge, width: 0.9, alpha: 0.55 });
  const over = clamp((-near - GAP) / 40); for (const [p, q, a] of [[0, sill, 1], [sill, head, over], [head, WALL, 1]]) if (a > 0) g.with({ alpha: a }, () => { const f = [[-16, near, p], [0, near, p], [0, near, q], [-16, near, q]].map(w.p); g.poly(f, { fill: shade(wall, 0.02) }); g.hatch(f, { stroke: look.edge, gap: 7, alpha: 0.5 }); g.line([[f[0], f[3]], [f[1], f[2]]], { stroke: look.edge, width: 1.1 }); });
  // the shutter, hinged on the far side
  const th = (open * 104 * Math.PI) / 180, S = (d, u, z) => [Math.sin(th) * d + Math.cos(th) * u, GAP + 6 - Math.cos(th) * d + Math.sin(th) * u, z], long = GAP + 6 - Math.max(near, -GAP - 6), z0 = sill - 6, z1 = head + 6, leaf = mix(look.brass, look.ground, 0.4), back = open > 0.55;
  const sawn = clamp(-near / hole), slot = hole * Math.sqrt(1 - sawn * sawn), u = back ? 0 : 4, sheet = (r) => [[0, z0], [long, z0], ...(sawn < 1 ? range(17, (i) => { const f = lerp(-1, 1, i / 16) * (Math.PI - Math.acos(sawn)); return [GAP + 6 - r * Math.cos(f), 150 + r * Math.sin(f)]; }) : []), [long, z1], [0, z1]];
  g.poly(sheet(hole).map(([d, z]) => w.p(S(d, u, z))), { fill: back ? mix(leaf, look.light, 0.3) : g.linear(w.p(S(0, u, 150)), w.p(S(190, u, 150)), [[0, shade(leaf, -0.2)], [0.5, dim(leaf, 1.2)], [1, shade(leaf, -0.16)]]), stroke: look.edge, width: 1.2 });
  g.line([...range(5, (i) => (i + 1) * 32).filter((d) => d < long).map((d) => [w.p(S(d, u, z0)), w.p(S(d, u, z1))]), ...[z0 + 22, z1 - 22].flatMap((z) => [-7, 7].map((k) => [w.p(S(0, u, z + k)), w.p(S(long, u, z + k))]))], { stroke: look.edge, width: 0.9, alpha: 0.6 });
  if (near > -GAP - 6) for (const [p, q] of slot > 0 ? [[z0, 150 - slot], [150 + slot, z1]] : [[z0, z1]]) { const f = [S(long, 0, p), S(long, 4, p), S(long, 4, q), S(long, 0, q)].map(w.p); g.poly(f, { fill: shade(look.brass, -0.12), stroke: look.edge, width: 1.2 }); g.hatch(f, { stroke: look.edge, gap: 2.2, alpha: 0.5 }); }
  if (sawn >= 1) { const c = S(GAP + 6, u, 150), ring = range(33, (i) => { const f = (i / 32) * Math.PI * 2; return w.p(S(GAP + 6 + hole * Math.cos(f), u, 150 + hole * Math.sin(f))); }); if (open < 0.3) g.glow(w.p(c), (34 + hole * 3) * (1 - 0.7 * smooth(cut)), look.light, 0.75 * (1 - open / 0.3) * (1 - smooth(cut * 1.25))); g.poly(ring, { fill: open < 0.4 ? mix(look.light, look.ink, 0.5) : look.deep, stroke: look.edge, width: 0.8 }); }
}
/** The bedsheet on its line. paint draws what lands on it, with (0, 0) at the height of the hole. */
export function sheet(g, w, look, far, paint, t) {
  const { w: W, top, low } = SHEET, y0 = 150 - top, y1 = 150 - low, H = W / 2, pegs = range(7, (i) => lerp(-H + 6, H - 6, i / 6));
  const cord = range(41, (i) => { const y = lerp(NEAR, FAR, i / 40), k = clamp((y + H) / W); return w.p([far, y, top + 6 + (y < -H ? ((-H - y) / (H * -1 - NEAR)) * 14 : y > H ? ((y - H) / (FAR - H)) * 20 : 0) - 0 * k]); });
  g.line(cord, { stroke: look.edge, width: 3.4 }).line(cord, { stroke: look.bone, width: 1.6 });
  const edge = [...range(6, (i) => i).flatMap((i) => range(8, (k) => [lerp(pegs[i], pegs[i + 1], k / 8), y0 - 3 + 7 * Math.sin((k / 8) * Math.PI)])), [H - 6, y0 - 3], [H, y0], ...range(9, (k) => [H + 1.6 * Math.sin(k * 0.8 + t * 0.6), lerp(y0, y1, k / 8)]), ...range(25, (k) => [lerp(H, -H, k / 24), y1 + 2.4 * Math.sin(k * 1.1 + t * 0.7)]), ...range(9, (k) => [-H + 1.6 * Math.sin(k * 0.9 + t * 0.6), lerp(y1, y0, k / 8)])];
  w.decal([far, 0, 150], [0, 1, 0], [0, 0, -1], () => {
    g.poly(edge, { fill: shade(look.bone, -0.62) }); g.with({ clip: edge }, () => paint());
    g.with({ clip: edge }, () => { for (let i = 0; i < 12; i++) { const x = lerp(-H, H, (i + hash(i, 61)) / 12), v = 9 + 10 * hash(i, 62), k = i % 2; g.rect(x - v, y0 - 9, v * 2, y1 - y0 + 20, { fill: g.linear([x - v, 0], [x + v, 0], [[0, alpha(k ? look.ink : look.edge, 0)], [0.5, alpha(k ? look.ink : look.edge, k ? 0.07 : 0.13)], [1, alpha(k ? look.ink : look.edge, 0)]]) }); } });
    g.poly(edge, { stroke: look.edge, width: 1.2 }).line([[-H, y1 - 6], [H, y1 - 6]], { stroke: look.edge, width: 0.8, alpha: 0.4 });
    for (const x of pegs) g.rect(x - 2.6, y0 - 12, 5.2, 17, { fill: look.brass, stroke: look.edge, width: 0.9, r: 1.4 });
  }); w.done();
}
/** A cat that has noticed the picture, from behind. The picture lights it around the edge, most at the ears. */
const CAT = (() => { const side = [...through([[17, 0.5], [19.5, -7], [18, -17], [13.6, -27], [9.8, -34.5], [9.2, -38], [11.6, -42], [12.2, -47], [11, -51.5]], 5), [11.8, -61.5], [4.6, -55.4], [0, -55.8]]; return [...side, ...side.slice(0, -1).reverse().map(([x, y]) => [-x, y])]; })();
export function cat(g, look, at, t) {
  const fur = mix(look.ground, look.brass, 0.2), sway = Math.sin(t * 1.1) * 2.4, hot = mix(look.light, look.brass, 0.25);
  const tail = through([[13, -3.4], [25, -1.6], [36, -4.4], [42 + sway * 0.4, -12], [40 + sway, -20], [44 + sway * 1.3, -25]], 7), over = (l, k) => l.map(([x, y]) => [x - 0.4 * k, y - k]);
  g.shadow([at[0] + 6, at[1]], 32, 6, 0.8); g.with({ at }, () => {
    g.line(tail, { stroke: look.edge, thick: 8, cap: "round" }).line(tail, { stroke: shade(fur, -0.1), thick: 6, cap: "round" }).line(over(tail, 2.3), { stroke: hot, width: 1.2, alpha: 0.6 });
    g.poly(CAT, { fill: g.linear([0, -60], [0, 0], [[0, shade(fur, 0.12)], [0.5, fur], [1, shade(fur, -0.5)]]), stroke: look.edge, width: 3.4 });
    g.with({ clip: CAT }, () => { g.line([[-7.6, -36], [0, -33.4], [7.6, -36]], { stroke: look.edge, width: 1.2, alpha: 0.6 }); for (const k of [-1, 1]) g.line(through([[k * 7, 0], [k * 6.4, -8], [k * 10.5, -16]], 6), { stroke: look.edge, width: 1.2, alpha: 0.6 }); });
    g.poly(CAT, { stroke: g.linear([0, -61], [0, 1], [[0, hot], [0.45, alpha(hot, 0.75)], [1, alpha(hot, 0.12)]]), width: 1.6 });
  });
}

/** The picture once for every part of a wide hole, each a little to one side, and every one counting the same. */
export function soften(g, r, draw, n) {
  const px = g.px; g.px = px * 1e-4; // light has no pen lines
  for (let i = 0; i < n; i++) g.with({ at: polar(r * Math.sqrt((i + 0.5) / n), i * 2.39996), alpha: 1 / (i + 1) }, draw);
  g.px = px;
}
