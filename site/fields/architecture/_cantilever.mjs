// The waterfront of the cantilever page: a quay and its water, a house cut through its balconies, a tower crane, and the boat it loads.
// Each thing is drawn around its own origin and set down with place(). They all stand in one drawing, and the camera walks between them.
import { P, clamp, hash, length, lerp, range, spread, through, upto } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { F, block, force, ibeam, near, page, person, wall, yard } from "./parts.mjs";

export const SEA = -205, WIDE = 460; const BED = 3016;                                  // the water is 2 meters below the top of the quay, and the quay is 4.6 meters deep
/** Draw something around its own origin, set down at a page point. What is off the screen is worked out from there. */
export function place(g, env, [x, y], fn) { const v = env.view; env.view = [v[0] - x, v[1] - y, v[2] - x, v[3] - y]; g.with({ at: [x, y] }, fn); env.view = v; }

// ---- The water and the quay
const wave = (x, t, k = 1) => Math.sin(x * 0.021 + t * 0.9) * 2.6 * k + Math.sin(x * 0.047 - t * 0.6) * 1.4 * k, SUN = 1 / 1.2;      // light comes over your left shoulder: a thing 1.2 high throws a shadow 1 long
const FISH = through([[26, 0], [14, -7], [0, -9], [-14, -5], [-23, -1.5], [-23, 1.5], [-14, 6], [0, 9.5], [14, 7]], 5, true);
/** shades: what throws a shadow on the water, as [left, right, front, back] at the height of the quay */
export function water(g, look, env, t, shades = []) {
  const x1 = Math.min(9000, env.view[2] + 60), deep = mix(look.slate, look.ground, 0.16), far = page([0, 900, SEA])[1], n = Math.ceil(x1 / 26); if (x1 < 0) return;
  const line = range(n + 1, (i) => [i * 26, -SEA + wave(i * 26, t)]), drop = -SEA * SUN;
  g.poly([[0, far], [0, -SEA], ...line, [n * 26, far]], { fill: g.linear([0, far], [0, -SEA], [[0, alpha(deep, 0)], [0.3, alpha(deep, 0.35)], [1, deep]]) });
  for (const [a, b, y0, y1] of [[-drop, 0, 0, WIDE], ...shades]) g.poly([[a, y0], [b, y0], [b, y1], [a, y1]].map(([x, y]) => page([x + drop, y, SEA])), { fill: shade(deep, -0.42), alpha: 0.34 });
  const W = 5200, glints = []; for (const i of range(260)) { const y = 24 + 700 * ((i % 23) / 23) ** 1.3, x = 30 + ((i * 263) % W) + spread(i, 4) * 60, p = page([x, y, SEA]), l = 22 + 46 * Math.abs(spread(i, 7)) * (1 - y / 900); if (near(env, p[0] - 5, p[1] - 9, p[0] + l + 5, p[1] + 9)) glints.push(range(6, (j) => [p[0] + (j / 5) * l, p[1] + wave(p[0] + (j / 5) * l + i * 90, t, 0.8)])); }
  g.line(glints, { stroke: look.linen, width: 1.4, alpha: 0.6 });
  g.poly([...line, [n * 26, BED], [0, BED]], { fill: g.linear([0, -SEA], [0, -SEA + 2000], [[0, shade(deep, -0.14)], [0.14, shade(deep, -0.34)], [1, shade(deep, -0.6)]]) }).line(line, { stroke: look.edge, width: 1.4 });
  // a few fish in the shade of the wall
  if (g.px < 4) for (const i of range(9)) { const a = t * (0.1 + 0.05 * hash(i, 3)) + i * 1.9, x = 175 + 26 * (i % 4) + 104 * Math.sin(a), y = 372 + i * 47 + 9 * Math.sin(t * 0.4 + i), k = 0.62 + 0.4 * hash(i, 8), turn = clamp(Math.cos(a) * 9, -1, 1), face = Math.sign(turn) * Math.max(0.3, Math.abs(turn)), wag = Math.sin(t * 3 + i * 2) * 4; if (near(env, x - 40, y - 20, x + 40, y + 20)) g.with({ at: [x, y], scale: [k * (face || 0.3), k] }, () => g.poly([[-20, 0], [-37, -10 + wag], [-32, wag * 0.6], [-37, 10 + wag]], { fill: mix(deep, look.linen, 0.18) }).poly(FISH, { fill: mix(deep, look.linen, 0.3) })); }
}
export function quay(g, look, env) {
  const w = yard(g), y = [0, WIDE], cut = { y, course: 58, long: 136 }; if (env.view[0] < -5900) wall(w, look, { ...cut, foot: [-12000, -6000], z: [-BED, 0], seed: 13, depth: 11 }); wall(w, look, { ...cut, foot: [-6000, 0], z: [-BED, 0], seed: 12, depth: 10 }); w.done();
  const a = Math.max(-12000, Math.floor(env.view[0] / 100) * 100 - 200), b = Math.min(0, env.view[2]), joints = []; if (b < a || !near(env, -12000, -70, 200, BED)) return;
  for (const j of range(4)) { if (j) joints.push([page([a, j * 115, 0]), page([b, j * 115, 0])]); for (let x = a + (j % 2) * 50; x < b; x += 100) joints.push([page([x, j * 115, 0]), page([x, (j + 1) * 115, 0])]); }
  g.line(joints, { stroke: shade(look.stone, -0.45), width: 0.8, alpha: 0.45 });
  // below the high-water mark the stone is stained, and it gets darker with depth
  const weed = shade(look.slate, -0.5), rim = (i) => 126 + spread(i, 33) * 5, n = Math.ceil((60 - a) / 24), top = [...range(n + 1, (i) => [(i - n) * 24, rim(i - n)]), ...range(8, (i) => page([0, ((i + 1) / 8) * WIDE, -rim(i + 1)]))];
  g.poly([...top, page([0, WIDE, -BED]), [0, BED], [-n * 24, BED]], { fill: g.linear([0, 120], [0, 2204], [[0, alpha(weed, 0.2)], [0.04, alpha(weed, 0.34)], [0.3, alpha(weed, 0.66)], [1, alpha(weed, 0.86)]]) });
}

// ---- The house: four floors, with a concrete balcony 1.5 meters long and 18 centimeters thick on each, its tail in a wall 45 centimeters thick
const OUT = 150, IN = 45, T = 18, STORY = 300, D = 200, L = -600, ROOF = 3, SAG = 15, reach = (f) => (f < ROOF ? OUT : 34);
/** How hard the slab is bent at x, against its worst place: the outer face of the wall. The load is spread along it, with one person near the end. */
const bent = (x) => (x > OUT ? 0 : x >= 0 ? 0.62 * ((OUT - x) / OUT) ** 2 + 0.38 * Math.max(0, (OUT - 30 - x) / (OUT - 30)) : Math.max(0, 1 + x / IN));
/** The shape it bends into: how far down it is at x, and how steep, against 1 at the tip. */
const [drop, steep] = (() => { const n = 75, h = OUT / n, y = [0], a = [0]; for (let i = 1; i <= n; i++) { a.push(a[i - 1] + bent((i - 0.5) * h) * h); y.push(y[i - 1] + ((a[i] + a[i - 1]) / 2) * h); } const at = (q) => (x) => { const u = clamp(x / h, 0, n), i = Math.min(n - 1, Math.floor(u)); return lerp(q[i], q[i + 1], u - i) / y[n]; }; return [at(y), at(a)]; })();
// The push in the wall, in tons for each meter of its length. Every wall adds its brick (1.9 tons a cubic meter), every floor its concrete (2.4): the balcony, the tail and half of a five-meter room.
const PUSH = (() => { const c = (T / 100) * 2.4, brick = (IN / 100) * ((STORY - T) / 100) * 1.9, pts = [], tons = []; let n = 0, m = 0; const add = (w, x) => { n += w; m += w * x; }, put = (z) => { const h = (n * F) / 2 + 2; pts.push([clamp(m / n, h - IN, -h), -z]); tons.push(n); };
  for (const f of [3, 2, 1, 0]) { add((reach(f) / 100) * c, reach(f) / 2); add((IN / 100) * c, -IN / 2); add(2.5 * c, -IN * 0.85); put(f * STORY - T); add(brick, -IN / 2); put((f - 1) * STORY); } return { pts, tons }; })();
/** The floor of the lowest balcony is at 0, and the ground one story below. s: bend 0-1 how much of the bend is drawn, tint 0-1, bars 0-1 how far the steel runs, press 0-1 the weight in the wall */
export function house(g, look, env, s, t) {
  const inside = mix(look.linen, look.earth, 0.16), glass = mix(look.slate, look.linen, 0.62), back = (x, z) => page([x, D, z]), pane = (x0, x1, z0, z1, o) => g.poly([back(x0, z0), back(x1, z0), back(x1, z1), back(x0, z1)], o), line = { stroke: look.edge, width: 0.9 };
  g.poly([page([0, 6, -STORY]), page([190, 6, -STORY]), page([190, D, -STORY]), page([0, D, -STORY])], { fill: g.linear([0, 0], [190, 0], [[0, alpha(look.shadow, 0.34)], [1, alpha(look.shadow, 0)]]) });
  for (const f of range(ROOF + 2, (i) => i - 1)) {
    const z = f * STORY, up = z + STORY - T; if (!near(env, L - 60, -z - STORY - 120, 260, -z + 40)) continue; const w = yard(g);
    if (f < ROOF) {                                                     // the room: back wall, a door, a window, a lamp and somebody's furniture
      g.poly([back(L, z), back(-IN, z), back(-IN, up), back(L, up)], { fill: g.linear([0, -up], [0, -z], [[0, shade(inside, -0.16)], [0.35, inside], [1, inside]]) });
      pane(-300, -215, z, z + 210, { ...line, fill: mix(look.timber, look.ground, 0.25) }); g.circle(back(-226, z + 100), 3, { fill: look.iron });
      pane(-480, -370, z + 82, z + 214, { ...line, fill: look.linen }); for (const i of [0, 1]) pane(-473 + i * 50, -427 + i * 50, z + 90, z + 206, { ...line, fill: glass });
    }
    if (f > -1) { w.extrude({ shape: [[L - IN, -z], [-IN, -z], [-IN, -z + T], [L - IN, -z + T]], at: [0, 0, 0], h: D, axis: "y", color: look.stone, depth: 60 }); w.done(); if (f) { w.box({ at: [(reach(f) - IN) / 2, D / 2, z - T], size: [reach(f) + IN, D, T], color: look.stone, depth: 40 }); w.done(); } else slab(g, look, s); }
    if (f === ROOF) { for (const [x, h] of [[-330, 74], [-272, 60]]) { w.box({ at: [x, 120, z], size: [46, 60, h], color: look.brick, depth: -h }); w.box({ at: [x, 120, z + h], size: [56, 70, 8], color: look.stone, depth: -h - 1 }); } w.done(); continue; }
    g.poly([page([L, 2, z]), page([-IN, 2, z]), back(-IN, z), back(L, z)], { fill: mix(look.timber, look.linen, 0.35) }).line([[back(L, z), back(-IN, z)], ...range(7, (i) => [page([L, (i + 1) * 25, z]), page([-IN, (i + 1) * 25, z])])], { ...line, alpha: 0.35 });
    furnish(g, w, look, f, z); const [X, Y] = page([-150, 100, up]); g.line([[X, Y], [X, Y + 62]], line).ellipse([X, Y + 84], 7, 6, { ...line, fill: look.linen }).poly([[X - 6, Y + 60], [X + 6, Y + 60], [X + 24, Y + 84], [X - 24, Y + 84]], { ...line, fill: look.iron });
    for (const x of [L - IN, -IN]) wall(w, look, { foot: [x, x + IN], z: [z, up], y: [0, D], brick: true, course: 15, long: 45, seed: f + 7, depth: 30 }); w.done();
    if (f > -1) { const q = (y, h) => page([0, y, z + h]); g.poly([q(48, 0), q(150, 0), q(150, 212), q(48, 212)], { ...line, fill: mix(look.timber, look.linen, 0.3) }).poly([q(60, 12), q(138, 12), q(138, 200), q(60, 200)], { ...line, fill: shade(glass, -0.3) }); balcony(g, look, z, f ? { bend: 0 } : s, f === 0); }
  }
  // the weight in the wall, in two lengths that meet halfway down a wall, so that the marks fit the width of each
  const { pts, tons } = PUSH, half = P(pts[2], pts[3], 0.5), ton = (tons[2] + tons[3]) / 2, A = [...pts.slice(0, 3), half], B = [half, ...pts.slice(3)], a = length(A), b = length(B), far = s.press * (a + b), full = s.press > 0.999;
  force(g, look, A, { tons: [...tons.slice(0, 3), ton], to: full ? 1 : Math.min(1, far / a), t }); if (far > a) force(g, look, B, { tons: [ton, ...tons.slice(3)], to: full ? 1 : (far - a) / b, t });
}
/** A bookcase on every other floor, a table and two chairs on the rest. */
function furnish(g, w, look, f, z) {
  const wood = mix(look.timber, look.edge, 0.3), books = [look.slate, look.earth, look.iron, look.timber, look.linen, look.brick];
  if (f % 2 === 0) { w.box({ at: [-128, 176, z], size: [112, 34, 196], color: wood }); w.done(); for (const i of range(5)) { let x = -178; g.poly([page([-180, 159, z + 8 + i * 37]), page([-76, 159, z + 8 + i * 37]), page([-76, 159, z + 40 + i * 37]), page([-180, 159, z + 40 + i * 37])], { fill: shade(wood, -0.45) }); for (let j = 0; x < -92; j++) { const b = 6 + 6 * hash(i * 9 + j, f + 5), h = 20 + 11 * hash(i * 7 + j, f + 9); if (hash(i + j * 3, f + 2) > 0.12) g.poly([[x, 0], [x + b, 0], [x + b, h], [x, h]].map(([u, v]) => page([u, 158, z + 8 + i * 37 + v])), { fill: shade(books[Math.floor(hash(j, i + f + 40) * 6)], -0.1), stroke: look.edge, width: 0.6 }); x += b; } } return; }
  const leg = (x, y, h, k = 5) => w.box({ at: [x, y, z], size: [k, k, h], color: wood }), chair = (x, side) => { for (const a of [-17, 17]) for (const b of [84, 118]) leg(x + a, b, a * side > 0 ? 92 : 44, 4); w.box({ at: [x, 101, z + 44], size: [40, 40, 4], color: wood }); w.box({ at: [x + 17 * side, 101, z + 68], size: [4, 36, 22], color: wood }); };
  chair(-452, -1); chair(-318, 1); w.done(); for (const x of [-434, -336]) for (const y of [70, 132]) leg(x, y, 72); w.box({ at: [-385, 101, z + 72], size: [116, 80, 5], color: look.timber }); w.cylinder({ at: [-372, 101, z + 77], r: 8, h: 17, color: look.slate }); w.done();
}
/** The rail around the far side and the end, and the person who lives here. The near rail went with the front of the house. */
function balcony(g, look, z, s, home) {
  const H = 98, up = (x) => z - drop(x) * SAG * s.bend, P = (x, y, h) => page([x + steep(x) * SAG * s.bend * h, y, up(x) + h]), X = OUT - 5, far = range(15, (i) => [lerp(3, X, i / 14), D - 5]), end = range(14, (i) => [X, lerp(D - 5, 5, i / 13)]);
  const rail = (q) => { g.line(q.map(([x, y]) => [P(x, y, 0), P(x, y, H)]), { stroke: look.iron, thick: 1.9 }).line(q.map(([x, y]) => P(x, y, 9)), { stroke: look.iron, thick: 2.6 }); g.cord(q.map(([x, y]) => P(x, y, H)), 4.6, look.iron, { light: 0.35 }); };
  rail(far); if (home) { const who = { face: 1, step: 0, coat: look.earth }, [u, v] = P(70, 104, 0); g.with({ clip: [[u - 8, v - 57], [u + 15, v - 57], [u + 14, v + 0.6], [u - 5, v + 0.6]] }, () => person(g, look, [u, v], who)); person(g, look, P(80, 96, 0), who); } rail(end);
}
/** The slab: its cut face is blue where it is stretched and red where it is squeezed. Straight lines across it stay straight and turn with the bend, so they spread at the top. */
function slab(g, look, s) {
  const w = yard(g), n = 90, xs = range(n + 1, (i) => lerp(-IN, OUT, i / n)), put = (x, v) => [x + steep(x) * SAG * s.bend * T * (0.5 - v), v * T + drop(x) * SAG * s.bend], top = xs.map((x) => put(x, 0)), low = xs.map((x) => put(x, 1)), away = page([0, D, 0]), move = (p) => [p[0] + away[0], p[1] + away[1]], front = w.tone([0, -1, 0], look.stone), edge = { stroke: look.edge, width: 1 };
  g.poly([...top, ...top.map(move).reverse()], { ...edge, fill: w.tone([0, 0, 1], look.stone) }).poly([top[n], low[n], move(low[n]), move(top[n])], { ...edge, fill: w.tone([1, 0, 0], look.stone) }).poly([...top, ...[...low].reverse()], { fill: front });
  if (s.tint > 0) for (const i of range(n)) { const x = (xs[i] + xs[i + 1]) / 2, k = clamp(bent(x) * 1.05) * s.tint, a = put(x, 0), b = put(x, 1), o = Math.min(1, 0.7 * g.px); g.poly([top[i], [top[i + 1][0] + o, top[i + 1][1]], [low[i + 1][0] + o, low[i + 1][1]], low[i]], { fill: g.linear(a, b, [[0, mix(front, look.pull, k)], [0.5, front], [1, mix(front, look.load, k)]]) }); }
  if (s.bend > 0) g.line(range(26, (i) => { const x = -IN + 7.5 * (i + 1); return [put(x, 0), put(x, 1)]; }), { stroke: look.edge, width: 0.9, alpha: 0.32 * s.bend });
  if (s.bars > 0) g.cord(upto([[-IN + 7, 14], [-IN + 5, 9], ...xs.slice(4, -4).map((x) => put(x, 0.2))], s.bars), 2.3, look.iron, { light: 0.6, twist: 2.4 });
  g.poly([...top, ...low.reverse()], { stroke: look.edge, width: 1.4 });
}

// ---- The crane: a long arm of 50 meters and a short one of 13, both 25 meters up. Loads are in tons.
const POSTS = 15, JIB = 60 + POSTS * 165, HEAD = JIB + 680, NEAR = 1750, FAR = 3650, BACK = 1130, BLOCKS = 1132;
// The long arm weighs 6 tons, the short one 2.5, the top 2 and the mast 0.6 a meter. The load is the steel beam on the hook.
const HOOK = { h: 60, b: 30, tf: 5, tw: 3, long: 960 }, LOAD = ((2 * HOOK.b * HOOK.tf + (HOOK.h - 2 * HOOK.tf) * HOOK.tw) / 1e4) * (HOOK.long / 100) * 7.85, ARM = 6, SHORT = 2.5, rise = (x, z) => (HEAD - z) / Math.hypot(HEAD - z, x);
/** The forces when the hook hangs at cart. The blocks are as heavy as it takes to balance the arms on the mast. Each arm hangs from its tie and turns on the mast, and the long one is taken as two pieces that meet at the near tie. */
const forces = (cart) => {
  const blocks = (ARM * 2555 + LOAD * cart - SHORT * 720) / BLOCKS, q = ARM / 4890, outer = q * (5000 - NEAR), share = (cart - NEAR) / (FAR - NEAR), out = (outer * ((5000 + NEAR) / 2 - NEAR)) / (FAR - NEAR), mid = outer - out + (q * (NEAR - 110)) / 2 + LOAD * (1 - share);
  return { blocks, mast: ARM + SHORT + LOAD + blocks + 2, back: (blocks * BLOCKS + SHORT * 720) / BACK / rise(BACK, JIB + 40), near: mid / rise(NEAR, JIB + 118), far: (out + LOAD * share) / rise(FAR, JIB + 118) };
};
/** cart: how far out the hook hangs. s: push 0-1 the forces, low 0-1 the beam comes down to the pile on the boat */
export function crane(g, look, cart, s, t) {
  const N = forces(cart), BLOCK = { w: 84, d: 130, h: (N.blocks / 4 / 2.4 / (0.84 * 1.3)) * 100 };
  const yellow = mix(look.timber, look.linen, 0.12), deep = shade(yellow, -0.34), P = (x, y, z) => page([x, y, z]), beam = (a, b, k = 15, c = yellow) => g.cord([a, b], k, c, { light: 0.35, outline: 0.7 }), lace = (q, c = deep) => g.line(q, { stroke: c, thick: 7 });
  const zig = (n, a, b) => range(n, (i) => [i % 2 ? b(i) : a(i), i % 2 ? a(i + 1) : b(i + 1)]);
  // the mast, four posts laced together, on a concrete foot
  const w = yard(g); w.box({ at: [0, 90, 0], size: [520, 400, 60], color: look.stone }); w.done();
  const W = 90, B = 180, Z = (i) => 60 + i * 165, n = POSTS;
  for (const [y, c] of [[B, deep], [0, yellow]]) { lace(zig(n, (i) => P(-W, y, Z(i)), (i) => P(W, y, Z(i))), shade(c, -0.2)); lace(range(n + 1, (i) => [P(-W, y, Z(i)), P(W, y, Z(i))]), shade(c, -0.2)); if (y) for (const x of [-W, W]) beam(P(x, y, 60), P(x, y, JIB), 18, c); }
  lace(zig(n, (i) => P(W, 0, Z(i)), (i) => P(W, B, Z(i))), deep); if (s.push > 0) force(g, look, [[0, -JIB], [0, -60]], { tons: [N.mast, N.mast + 15], to: s.push, t }); for (const x of [-W, W]) beam(P(x, 0, 60), P(x, 0, JIB), 18);
  // the two arms, each a long triangle in section
  const arm = (x0, x1, n, h) => { const X = (i) => lerp(x0, x1, i / n), top = (i) => P(clamp(X(i) + (x1 - x0) / n / 2, Math.min(x0, x1), Math.max(x0, x1)), 80, JIB + h); lace(range(n, (i) => [P(X(i), 160, JIB), top(i), P(X(i + 1), 160, JIB)])); lace(range(n + 1, (i) => [P(X(i), 0, JIB), P(X(i), 160, JIB)])); beam(P(x0, 160, JIB), P(x1, 160, JIB), 13, deep); beam(top(0), top(n - 1), 15); lace(range(n, (i) => [P(X(i), 0, JIB), top(i), P(X(i + 1), 0, JIB)]), shade(yellow, -0.18)); beam(P(x0, 0, JIB), P(x1, 0, JIB), 15); };
  const tie = (a, b, tons) => { g.cord([a, b], 13, look.iron, { light: 0.4, outline: 0.6 }); if (s.push > 0) force(g, look, [a, b], { tons, pull: true, to: s.push, t }); }, head = P(0, 80, HEAD);
  tie(P(-BACK, 80, JIB + 40), head, N.back); tie(head, P(NEAR, 80, JIB + 118), N.near); tie(head, P(FAR, 80, JIB + 118), N.far);
  arm(110, 5000, 30, 120); arm(-110, -1330, 7, 60);
  for (const y of [160, 0]) for (const x of [-W, W]) beam(P(x, y, JIB), head, 17, y ? deep : yellow); lace(range(4, (i) => { const u = (i + 1) / 5; return [P(-W * (1 - u), 0, lerp(JIB, HEAD, u)), P(W * (1 - u), 0, lerp(JIB, HEAD, u))]; }));
  // concrete blocks on the short arm, the cab, and the load on its trolley
  const v = yard(g); for (const i of range(4)) block(v, look, { at: [-BLOCKS + (i - 1.5) * 92, 15, JIB + 20 - BLOCK.h], size: [BLOCK.w, BLOCK.d, BLOCK.h], seed: 30 + i, color: shade(look.stone, -0.05) }); v.box({ at: [205, 40, JIB - 235], size: [170, 130, 200], color: yellow }); v.done();
  g.poly([P(150, -25, JIB - 160), P(278, -25, JIB - 160), P(278, -25, JIB - 60), P(150, -25, JIB - 60)], { fill: mix(look.slate, look.linen, 0.45), stroke: look.edge, width: 1 });
  const x = cart + Math.sin(t * 0.7) * 14 * (1 - s.low), hook = lerp(1320, PILE + 320, s.low) + bob(t) * s.low, S = P(x, 80, hook), R = 330; g.cord([P(cart - 60, 80, JIB - 14), P(cart + 60, 80, JIB - 14)], 34, look.iron, { outline: 0.7 }); g.line([[P(cart - 22, 80, JIB - 20), P(x - 14, 80, hook)], [P(cart + 22, 80, JIB - 20), P(x + 14, 80, hook)]], { stroke: look.edge, width: 1.4 });
  g.line([[S, P(x - R, 60, hook - 260)], [S, P(x + R, 60, hook - 260)]], { stroke: look.edge, width: 1.4 }); g.poly([[S[0] - 26, S[1] - 44], [S[0] + 26, S[1] - 44], [S[0] + 18, S[1] + 16], [S[0] - 18, S[1] + 16]], { fill: look.iron, stroke: look.edge, width: 1 });
  const u = yard(g); ibeam(u, look, { at: [x, 65, hook - 320], ...HOOK }); u.done();
}

// ---- The boat, already carrying three beams and two. The one on the hook will finish the pile. Its origin is on the waterline.
const bob = (t) => Math.sin(t * 0.7) * 2.2, PILE = SEA + 112 + 120;
export function boat(g, look, t) {
  const W = 290, hull = shade(look.iron, -0.24), deck = [[-690, 122], [-640, 116], [-300, 108], [150, 110], [470, 124], [640, 146], [742, 170]], at = (y, m = 0) => deck.map(([x, z]) => page([x + m, y, z]));
  g.poly([[-640, 4], [640, 4], [790, -6], [820, -30], [-600, -34]], { fill: alpha(look.shadow, 0.34) });
  g.with({ at: [0, -bob(t)], rot: Math.sin(t * 0.5) * 0.0016 }, () => {
    const w = yard(g); w.extrude({ shape: [[-652, 0], [612, 0], ...deck.map(([x, z]) => [x, -z]).reverse()], at: [0, 0, 0], h: W, axis: "y", color: hull }); w.done();
    g.poly([...at(14, 4), ...at(W - 14, 4).reverse()], { fill: mix(look.timber, look.stone, 0.35), stroke: look.edge, width: 0.9 }).line(deck.map(([x, z]) => page([x, 0, z - 26])), { stroke: look.linen, thick: 8, cap: "butt", alpha: 0.85 });
    for (const [z, ys] of [[112, [214, 150, 86]], [172, [182, 118]]]) for (const y of ys) ibeam(w, look, { at: [-180, y, z], ...HOOK, depth: 9 - z / 100 + y / 1000 }); w.done();
    w.box({ at: [470, 150, 128], size: [180, 190, 170], color: look.linen, depth: 3 }); w.box({ at: [470, 150, 298], size: [210, 220, 12], color: hull, depth: 2 }); w.done();
    for (const x of [394, 476]) g.poly([page([x, 55, 215]), page([x + 66, 55, 215]), page([x + 66, 55, 275]), page([x, 55, 275])], { fill: mix(look.slate, look.linen, 0.3), stroke: look.edge, width: 1 }); g.line([page([470, 150, 310]), page([470, 150, 440])], { stroke: look.edge, thick: 5 });
  });
}
