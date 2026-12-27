// Two cells around a hole. Each is a capsule whose girth stays the same. Water makes it 8 percent longer, and because its ends can't move,
// the extra length has to go into a bow. The bow is solved from the length, so the width of the pore is computed, never set.
import { add, clamp, dot, hash, lerp, polar, range, smooth, solve, spread, turn, unit } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { flow, skin, sunlight, viewOf } from "./parts.mjs";
import { PORES } from "./_stoma.mjs";

const HALF = 48, R = 11.5, FREE = 44, EXTRA = 0.08, TILT = -0.42, AWAY = [1040, -30], N = 52, HOOPS = 17, LIT = unit([-0.8, -0.6]);
const T = range(N + 1, (i) => (1 - Math.cos((i / N) * Math.PI)) / 2);
const bump = (y) => Math.max(0, 1 - (y / FREE) ** 2) ** 1.08, girth = (p) => R * (0.955 + 0.045 * p), long = (p) => 2 * HALF * (1 + EXTRA * p);
const arcOf = (H) => { let L = 0, q = null; for (let i = 0; i <= 160; i++) { const y = -HALF + (i / 160) * 2 * HALF, x = H * bump(y); if (q) L += Math.hypot(x - q[0], y - q[1]); q = [x, y]; } return L; };
const BOW = range(41, (i) => (i ? solve((H) => arcOf(H) - long(i / 40), 0, 30) : 0)), bow = (p) => { const i = clamp(p) * 40, k = Math.min(39, Math.floor(i)); return k ? lerp(BOW[k], BOW[k + 1], i - k) : BOW[1] * Math.sqrt(i); };

/** One cell as points along it: the middle c, the way out n, the way along d, and how far its walls lie to either side. join: 0 lies free, 1 is held at both ends. */
function cellAt(p, join, side, at, rot, held = 1) {
  const r = girth(p), H = bow(p) * join ** 3 * held, L = long(p), base = T.map((t) => { const y = lerp((t - 0.5) * L, (t - 0.5) * 2 * HALF, join); return [r + H * bump(y), y]; });
  return base.map((c, i) => {
    const a = base[Math.max(0, i - 1)], b = base[Math.min(N, i + 1)], d = unit([b[0] - a[0], b[1] - a[1]]), e = Math.min(T[i], 1 - T[i]) * L, k = lerp(1, smooth(clamp(e / 34)), join), n = unit([lerp(1, d[1], k), -d[0] * k]);
    const round = Math.sqrt(Math.max(0, 1 - (1 - Math.min(1, e / r)) ** 2)), blunt = Math.sqrt(Math.max(0, 1 - (1 - Math.min(1, e / 21)) ** 2)), put = (v) => turn([v[0] * side, v[1]], rot);
    return { c: add(at, put(c)), n: put(n), d: put(d), t: T[i], in: -r * lerp(round, 1, join), out: r * lerp(round, 2 * blunt - 1, join) };
  });
}
const off = (q, k) => add(q.c, q.n, lerp((q.in + q.out) / 2, k < 0 ? q.in : q.out, Math.abs(k)));
const find = (C, t) => { const i = Math.max(1, T.findIndex((v) => v >= t)), k = (t - T[i - 1]) / (T[i] - T[i - 1]), a = C[i - 1], b = C[i], m = (u, v) => [lerp(u[0], v[0], k), lerp(u[1], v[1], k)]; return { c: m(a.c, b.c), n: m(a.n, b.n), d: m(a.d, b.d), in: lerp(a.in, b.in, k), out: lerp(a.out, b.out, k) }; };
const strip = (C, a, b) => [...C.map((q, i) => off(q, typeof a === "function" ? a(q, i) : a)), ...C.map((q, i) => off(q, typeof b === "function" ? b(q, i) : b)).reverse()];

function guard(g, look, C, { p, join, hoop, lit, id }) {
  const c = mix(mix(look.leaf, look.ground, 0.3), look.stem, 0.12 + 0.34 * lit), ring = strip(C, -1, 1), lean = (q) => dot(q.n, LIT), fine = smooth((HALF / g.px - 70) / 60);
  g.poly(ring, { fill: shade(c, -0.06) });
  g.with({ clip: ring }, () => {
    g.poly(strip(C, (q) => -Math.sign(lean(q)), (q) => -Math.sign(lean(q)) * (1 - 0.62 * Math.abs(lean(q)))), { fill: look.edge, alpha: 0.34 });
    // the store of water inside, which is what grows
    const f = lerp(0.3, 0.8, p), sac = C.filter((q) => q.t > 0.055 && q.t < 0.945), end = (q) => f * Math.sqrt(clamp(Math.min(q.t - 0.055, 0.945 - q.t) / 0.06)), wet = mix(look.water, look.ground, 0.24 - 0.2 * lit);
    if (fine > 0) g.poly(strip(sac, (q) => -end(q), end), { fill: shade(wet, -0.18), stroke: mix(look.edge, look.water, 0.25), width: 0.9, alpha: fine }).poly(strip(sac, (q) => Math.sign(lean(q)) * end(q) * 0.86, (q) => Math.sign(lean(q)) * end(q) * (0.86 - 0.8 * Math.abs(lean(q)))), { fill: shade(wet, 0.26), alpha: 0.7 * fine });
    // green grains, pushed to the walls as the water swells
    if (fine > 0) for (let i = 0; i < 20; i++) { const q = find(C, 0.09 + 0.82 * ((i + 0.5 * hash(i, id)) / 20)), s = i % 2 ? 1 : -1, at = off(q, s * lerp(0.56 + 0.12 * hash(i, id + 2), 0.84, p * 0.7)), z = 2.5 + 0.9 * hash(i, id + 3), a = Math.atan2(q.d[1], q.d[0]); g.ellipse(at, z * 1.25, z * 0.86, { fill: shade(look.leaf, -0.12 + 0.12 * lit), stroke: look.edge, width: 0.8, alpha: fine }, a).ellipse(add(at, LIT, z * 0.34), z * 0.5, z * 0.28, { fill: shade(look.stem, 0.2), alpha: 0.8 * fine }, a); }
    // hoops of stiff fiber, always the same ones, so their spacing shows how far the cell has stretched
    if (hoop * fine > 0) for (let i = 0; i < HOOPS; i++) { const q = find(C, (i + 0.95) / (HOOPS + 0.9)), w = (q.out - q.in) / 2, line = (z) => range(15, (j) => { const k = -1 + j / 7; return add(add(q.c, q.n, (q.in + q.out) / 2 + k * w), q.d, z + 0.3 * R * Math.sqrt(Math.max(0, 1 - k * k))); }); g.line(line(0.95), { stroke: look.edge, thick: 1.5, alpha: 0.3 * hoop * fine }).line(line(0), { stroke: mix(look.root, c, 0.5 * (1 - hoop)), thick: 1.5, alpha: (0.25 + 0.7 * hoop) * fine }); }
    g.poly(strip(C, (q) => Math.sign(lean(q)) * 0.94, (q) => Math.sign(lean(q)) * (0.94 - 0.24 * Math.abs(lean(q)))), { fill: shade(look.stem, 0.55), alpha: 0.36 + 0.2 * lit });
  });
  g.poly(ring, { stroke: look.edge, width: 1.7 });
  if (join > 0) g.line(C.filter((q) => Math.abs(q.t - 0.5) < 0.478).map((q) => add(off(q, -1), q.n, 0.9)), { stroke: shade(look.root, 0.05), thick: 1.9, alpha: 0.9 * join });
}

const told = (p) => [`${(100 * EXTRA * p).toFixed(1)}% longer`, `${Math.round((100 * bow(p)) / bow(1))}% open`];
const page = {
  live: true, still: 2.2,
  ask: "How does a leaf open a hole in its own skin?",
  opening: { p: 0, salt: 0, lit: 0.5, reach: 620, sun: 0, right: 0, left: 0, join: 1, hoop: 0.35, pour: 0, mark: 0, air: 0, veil: 0, west: 1, tell: 0 },
  frame: [-60, -52, 120, 104], tall: [-52, -66, 104, 132],
  title: { set: { p: 0.85, lit: 0.85, reach: 620, sun: 0.35, veil: 1 }, frame: [-40, -55, 80, 110], tall: [-46, -60, 92, 118], room: [0.4, 0.05, 1, 0.96] },
  beats: [
    { say: "Wax seals the skin of a leaf, drawn here hundreds of times larger than life. Every small oval is a pore. In the dark, these pores are shut.", set: { lit: 0.16, reach: 640, veil: 1, west: 0 }, frame: [-290, -235, 600, 470], tall: [-220, -260, 440, 520], at: "r" },
    { say: "Up close, each pore is two long cells, lying side by side with no gap between them.", set: { lit: 0.42 }, frame: [-62, -54, 124, 108], tall: [-50, -64, 100, 128], at: "bl" },
    { say: "When light falls on them, the two cells pull in salts from their neighbors. Water follows the salts.", set: { p: 0, lit: 0.8, pour: 1, sun: 0.4, salt: 1 }, frame: [-54, -46, 108, 92], tall: [-46, -58, 92, 116], at: "bl" },
    { say: "The cells swell, and instead of closing, the gap opens.", size: "l", set: { p: 1, lit: 0.9, pour: 1, sun: 0.3, veil: 1, west: 0 }, frame: [-45, -34, 96, 68], tall: [-40, -52, 80, 104], at: "r" },
    { say: "Take one cell out and straighten it. Stiff hoops run around it, like the hoops on a barrel.", set: { right: 1, join: 0, hoop: 1, lit: 0.75 }, frame: [AWAY[0] - 62, AWAY[1] - 44, 124, 62], tall: [AWAY[0] - 18, AWAY[1] - 56, 60, 112], at: "bl" },
    { say: "Now fill it. The hoops stop it from getting fatter, so the water can only push it longer. It slides past the mark and the hoops move apart.", set: { p: 1, right: 1, join: 0, hoop: 1, lit: 0.9, mark: 1 }, frame: [AWAY[0] + 2, AWAY[1] - 34, 60, 42], tall: [AWAY[0] - 11.5, AWAY[1] - 64, 46, 68], at: "bl" },
    { say: "Let some water out and join it to a second cell, end to end. The walls are stiff where the two meet, so those ends stay put.", set: { right: 1, left: 1, hoop: 1, lit: 0.75, mark: 1 }, frame: [AWAY[0] - 60, AWAY[1] - 42, 120, 84], tall: [AWAY[0] - 36, AWAY[1] - 58, 72, 116], at: "tl" },
    { say: "Fill both. They still get longer, and the ends still can't move, so both have to bow. The hole is the space between two bent cells.", set: { p: 1, right: 1, left: 1, hoop: 1, lit: 0.95, mark: 1 }, frame: [AWAY[0] - 52, AWAY[1] - 45, 104, 86], tall: [AWAY[0] - 40, AWAY[1] - 58, 80, 116], at: "tl" },
    { say: "On a bright morning, pores open all over the leaf. Carbon dioxide drifts in, and the leaf makes it into sugar. Water drifts out the same way.", set: { p: 1, lit: 0.9, reach: 640, sun: 0.7, air: 1, veil: 1, west: 0 }, frame: [-290, -235, 600, 470], tall: [-220, -260, 440, 520], at: "r" },
    { say: "If the roots can't replace that water, a signal makes the two cells let their salts go. Water follows. Full cells bow and open the pore. Empty ones straighten and shut it.", set: { p: 0, lit: 0.45, veil: 1, pour: -1 }, frame: [-40, -40, 82, 78], tall: [-40, -50, 80, 98], at: "l" },
  ],
  play: { say: "Pull the wall of the cell outward. Find out how little longer it has to grow to open the hole halfway.", set: { p: 0.06, lit: 0.8, veil: 1, sun: 0.3, hoop: 0.75, pour: 0, tell: 1 }, frame: [-60, -54, 122, 106], tall: [-50, -64, 104, 124], at: "l" },
  handles: [{ key: "p", from: 11, min: 0, max: 1, label: "How full of water the cells are", value: (s) => `The cells are ${told(s.p)[0]}, the hole ${told(s.p)[1]}`, at: (s) => turn([2 * girth(s.p) + bow(s.p), 0], TILT) }],
  draw(g, s, env) {
    const { look, t } = env, V = viewOf(g), up = env.tall, both = 1 - clamp(Math.abs(s.right - s.left) * 30), far = up ? 6.1 : 5.4;
    // on the way back the pair keeps to the middle of the picture while the skin slides in under it: the camera's middle moves in step with its scale, and so does the pair
    const fly = (k) => { const e = smooth(k), z = lerp(k, 1 - (far ** (1 - k) - 1) / (far - 1), both); return { at: [lerp(0, AWAY[0], z), lerp(0, AWAY[1], z) - 12 * Math.sin(Math.PI * k)], rot: lerp(TILT, up ? 0 : -Math.PI / 2, e) }; };
    const opened = (i) => clamp(s.p * 1.5 - 0.5 * hash(i, 71)) * (0.82 + 0.18 * hash(i, 72));
    if (V[0] < s.reach) {
      skin(g, look, { rot: TILT, open: (i) => (i === 0 ? 0 : opened(i)), reach: s.reach, lit: s.lit });
      // what shows when the two cells are away: the air space behind the skin
      const hole = range(48, (i) => { const a = (i / 48) * 2 * Math.PI; return turn([21.5 * Math.cos(a), 47 * Math.sin(a)], TILT); });
      g.poly(hole, { fill: look.shadow }); g.with({ clip: hole }, () => { for (const [x, y, r] of [[-17, -25, 20], [15, 5, 19], [-12, 36, 22], [20, -40, 13]]) { const c = turn([x, y], TILT), near = smooth((0.45 - g.px) / 0.25); if (near > 0) g.circle(c, r * near, { fill: mix(look.shadow, look.leaf, 0.12 + 0.1 * s.lit) }).circle(add(c, LIT, r * 0.24), r * 0.62 * near, { fill: mix(look.shadow, look.leaf, 0.2 + 0.12 * s.lit), alpha: 0.8 }); } });
    }
    // the skin sinks into the page on the side where the words are
    if (s.veil > 0 && V[0] < s.reach) { const w = V[2] - V[0], e = (x) => lerp(V[0], V[2], x), c = look.ground; g.flood(g.linear([e(0), 0], [e(1), 0], range(9, (i) => { const x = i / 8, d = lerp(1 - x, x, s.west); return [x, alpha(c, s.veil * smooth(clamp((env.tall ? 0 : 0.62 - d) / 0.34)))]; }))); void w; }
    // a cell on its own has nothing to bow against: it bends only once its partner is there
    const A = fly(s.right), B = fly(s.left), held = lerp(lerp(1, s.left ** 6, s.right), 1, both), C = [cellAt(s.p, s.join, 1, A.at, A.rot, held), cellAt(s.p, s.join, -1, s.left ? add(B.at, up ? [-30 * Math.sin(Math.PI * s.left) * clamp((s.right - s.left) * 3), 0] : [0, 30 * Math.sin(Math.PI * s.left) * clamp((s.right - s.left) * 3)]) : B.at, B.rot)];
    if (s.right > 0.02) up ? g.shadow(add(A.at, [R * (1 - s.left) + 6, 7]), R * lerp(1.7, 2.7, s.left), HALF * 1.1, 0.55 * s.right) : g.shadow(add(A.at, [3, 9]), HALF * 1.15, R * lerp(2, 1.7, s.left), 0.55 * s.right);
    guard(g, look, C[1], { ...s, join: 1, id: 9 });
    guard(g, look, C[0], { ...s, id: 4 });
    if (s.mark > 0) g.with({ at: AWAY, rot: up ? Math.PI / 2 : 0 }, () => { for (const x of [-HALF, HALF]) { const h = lerp(2, 19, s.mark), m = [x + Math.sign(x) * 0.4, -(1 - s.left) * R]; for (const d of [-1, 1]) g.line([add(m, [0, d * lerp(R + 2, 2 * R + 3, s.left)]), add(m, [0, d * (lerp(R + 2, 2 * R + 3, s.left) + h * 0.45)])], { stroke: look.coral, thick: 0.9, alpha: Math.min(1, s.mark * 3), cap: "round" }); } });
    // salts (pale) go in first and water (blue) follows them. When the cells let go, both come out again
    if (s.pour) for (const side of [-1, 1]) for (const [j, y] of [-30, -20, -10, 0, 10, 20, 30].entries()) { const e = 2 * R + bow(s.p) * bump(y), q = (x, z) => turn([side * x, z], TILT), salt = j % 2 === 0; flow(g, look, [q(e + 30, y * 1.45), q(e + 14, y * 1.2 + 2), q(e - 7, y)], { t: t + hash(y, 3) * 5, speed: salt ? 9.5 : 8, gap: salt ? 9 : 12, size: salt ? 1.05 : 1.9, color: salt ? look.root : look.water, taper: 0.22, back: s.pour < 0, alpha: Math.abs(s.pour) * (up ? 1 : 1 - s.veil * (side < 0 ? s.west : 1 - s.west)) }); }
    if (s.salt > 0) for (const [word, y, c] of (up ? [["salts", -30, look.root], ["water", -20, look.water]] : [["salts", 10, look.root], ["water", 20, look.water]])) g.label(word, turn([2 * R + (up ? 32 : 31), y * 1.45], TILT), { size: up ? 15 : 18, color: shade(c, 0.4), halo: look.edge, anchor: "start", alpha: s.salt });
    if (s.tell > 0) g.label(told(s.p).join("\n"), [27, -45], { size: up ? 15 : 18, color: look.ink, halo: look.edge, anchor: "start", alpha: s.tell });
    if (s.air > 0) motes(g, look, s, t, V, env.tall);
    if (s.sun > 0) sunlight(g, look, { from: [V[0] - 0.1 * (V[2] - V[0]), V[1] - 0.12 * (V[3] - V[1])], to: [lerp(V[0], V[2], 0.72), lerp(V[1], V[3], 0.95)], wide: (V[3] - V[1]) * 0.95, strength: s.sun, t });
  },
  notes: {
    answer: "Each pore, called a stoma, sits between two cells joined at both ends. In light they pull in salts, and water follows. Stiff hoops keep each cell from getting fatter, so it gets longer, and with its ends held it has to bow outward. The two bend apart and leave a hole. When salts and water leave, it closes.",
    meet: [
      ["A lettuce leaf", "Peel off a scrap of the thin lower skin and look at it under a school microscope. The pores show up as pairs of green, lip-shaped cells."],
      ["A cactus at night", "Most cacti keep their pores shut in the heat of the day and open them after dark, when far less water escapes. They store the carbon dioxide until morning."],
      ["A water lily", "Its pores are on the top of the leaf, because the underside is lying on water."],
      ["A fossil leaf", "Many plants grow fewer pores when the air holds more carbon dioxide, so counting them on fossils hints at ancient air."],
    ],
    number: ["2", "cells open and shut each pore. They have no muscle, only salts and water moving in and out."],
    about: { name: "Stoma", wiki: "https://en.wikipedia.org/wiki/Stoma" }, see: ["chemistry/osmosis", "cells/cell-membrane", "plants/transpiration", "architecture/arch"],
  },
};
// Specks in the air, over every pore. Coral ones, carbon dioxide, sink into it. Blue ones, water, rise out of it and spread, and there are many more of them.
function motes(g, look, s, t, V, tall) {
  const wide = V[2] - V[0], EACH = 9;
  PORES.forEach((pore, n) => {
    const home = turn(pore.c, TILT); if (home[0] < V[0] - 130 || home[0] > V[2] + 130 || home[1] < V[1] - 130 || home[1] > V[3] + 130) return;
    for (let j = 0; j < EACH; j++) {
      const i = n * EACH + j, out = j > 1, u = (t * (0.085 + 0.04 * hash(i, 1)) + hash(i, 2)) % 1, k = out ? u : 1 - u, a0 = 6.283 * hash(i, 6), start = turn([0, 15 * spread(i, 5)], TILT + pore.turn), at = add(add(home, start), polar((30 + 80 * hash(i, 7)) * k ** 1.25, a0 + 0.7 * Math.sin(k * 2.4 + i)));
      const z = lerp(2.7, 5.2, k), words = tall ? 1 : 1 - s.veil * smooth(clamp(((at[0] - V[0]) / wide - 0.5) / 0.12)), a = s.air * smooth(Math.min(u, 1 - u) * 6) * words * smooth((560 - Math.hypot(...at)) / 120), c = out ? look.water : look.coral;
      if (a > 0.01) g.circle(at, z, { fill: c, stroke: look.edge, width: 0.8, alpha: a }).circle(add(at, LIT, z * 0.38), z * 0.32, { fill: shade(c, 0.6), alpha: a });
    }
  });
}
export default page;
