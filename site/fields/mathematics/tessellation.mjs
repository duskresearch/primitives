// Floors of thick tiles. The corner everyone looks at is the origin, and a ball rolls around it.
// The hexagon floor can bend: each pair of opposite sides shares one bump (ax, ay), (bx, by), (cx, cy), in units of the page.
import { space } from "../../engine/solid.mjs";
import { TAU, clamp, lerp, mod, part, polar, rad, range, smooth } from "../../engine/math.mjs";
import { shade } from "../../engine/color.mjs";
import { R, SUN, point, trail3 } from "./parts.mjs";

const H = 11, RING = 34, HEX = 62, R3 = Math.sqrt(3);
const view = (s, env, g) => space(g ?? { look: { ink: "#000", edge: "#000" } }, { yaw: s.yaw, pitch: s.pitch + (env?.tall ? s.up : 0) });
/** A regular shape: n sides of length l, one corner at `at`, its first side leaving at angle a (degrees), the rest to the left of it. */
const shapeAt = (n, l, a, at = [0, 0]) => { const out = [at]; for (let i = 0; i < n - 1; i++) { const p = polar(l, rad(a + (i * 360) / n), out.at(-1)); out.push(p); } return out; };
const mid = (q) => [0, 1].map((k) => q.reduce((m, p) => m + p[k], 0) / q.length);
const move = (q, [x, y]) => q.map((p) => [p[0] + x, p[1] + y]);

// ---- The floors. Each is a list of { q: outline, c: center, tone: which color }
const grid = (n) => range(2 * n + 1).flatMap((i) => range(2 * n + 1, (j) => [i - n, j - n]));
const near = (list) => list.map((t) => ({ ...t, c: mid(t.q), touch: t.q.some((p) => Math.hypot(...p) < 0.5) }));
const SQ = 86, TRI = 104, PENT = 78, OCT = 50, STEP = OCT * (1 + Math.SQRT2);
const FLOORS = {
  sq: near(grid(6).map(([i, j]) => ({ q: move(shapeAt(4, SQ, 0), [i * SQ, j * SQ]), tone: mod(i + j, 2) }))),
  tri: near(grid(7).flatMap(([i, j]) => [0, 1].map((up) => { const at = [TRI * (i + j / 2), (TRI * j * R3) / 2]; return { q: up ? shapeAt(3, TRI, 60, at) : shapeAt(3, TRI, 0, at), tone: up }; }))),
  pent: near(range(3, (i) => ({ q: shapeAt(5, PENT, 108 + i * 108), tone: i }))),
  oct: near(grid(5).flatMap(([i, j]) => { const q = move(shapeAt(8, OCT, 0), [i * STEP, j * STEP]); return [{ q, tone: mod(i + j, 2) }, { q: move(shapeAt(4, OCT, -45), [(i + 0) * STEP + OCT, j * STEP]), tone: 2 }]; })),
};
/** One bent side from p to q, with its middle pushed by d. It leaves both corners in the old direction, so the corners keep their size. */
const side = (p, q, d, n = 16) => range(n, (i) => { const t = i / n, m = Math.sin(Math.PI * t) ** 1.6; return [lerp(p[0], q[0], t) + d[0] * m, lerp(p[1], q[1], t) + d[1] * m]; });
const hexAt = (i, j) => [HEX * (1.5 * i - 1), HEX * R3 * (j + i / 2)];
const bent = (c, D, flat) => range(6).flatMap((k) => { const p = polar(HEX, (k * TAU) / 6, c), q = polar(HEX, ((k + 1) * TAU) / 6, c), d = D[k % 3]; return flat ? [p] : side(p, q, d); });
const NIL = [[0, 0], [0, 0], [0, 0]];
/** The three bumps. A push along the side counts half, which keeps the bent sides of a tile from ever crossing, and no push goes farther than FAR. */
const FAR = 28.5, bumps = (s) => [[s.ax, s.ay], [s.bx, s.by], [s.cx, s.cy]].map((d, k) => { const [x, y] = polar(1, ((k + 0.5) * TAU) / 6), c = Math.min(1, FAR / (Math.hypot(...d) || 1)), out = c * (d[0] * x + d[1] * y), on = (c * (d[1] * x - d[0] * y)) / 2; return [x * out - y * on, y * out + x * on]; });
const middle = (s, k, c = hexAt(0, 0)) => { const p = polar((HEX * R3) / 2, ((k + 0.5) * TAU) / 6, c), d = bumps(s)[k]; return [p[0] + d[0], p[1] + d[1]]; };
/** What side k does, in words. */
const told = (s, k) => { const d = bumps(s)[k], [x, y] = polar(1, ((k + 0.5) * TAU) / 6), out = d[0] * x + d[1] * y, on = d[1] * x - d[0] * y, by = Math.round((100 * Math.hypot(...d)) / HEX), name = `Side ${k + 1}`; return by < 2 ? `${name} is straight, and so is its twin. No gap.` : `${name} is pushed ${by} percent of its length ${Math.abs(out) < Math.abs(on) ? "along the edge of" : out > 0 ? "out of" : "into"} the white tile. Its twin moves with it. No gap.`; };
/** Undo the view and the bump: from a point on the page to the push that puts side k there. */
const pushed = (p, k, w, n) => {
  const at = (x, y) => w.p([x, y, H + R]), o = at(0, 0), u = at(1, 0).map((v, i) => v - o[i]), v = at(0, 1).map((q, i) => q - o[i]), det = u[0] * v[1] - u[1] * v[0], q = [p[0] - o[0], p[1] - o[1]];
  const base = middle(NONE, k), d = [(q[0] * v[1] - q[1] * v[0]) / det - base[0], (u[0] * q[1] - u[1] * q[0]) / det - base[1]], [x, y] = polar(1, ((k + 0.5) * TAU) / 6), out = d[0] * x + d[1] * y, on = 2 * (d[1] * x - d[0] * y);
  return { [n + "x"]: x * out - y * on, [n + "y"]: y * out + x * on };
};
/** The shadow of a tile standing at height z: its outline where the bottom and the top fall, and the strip each far side sweeps between them. */
const cast = (Q, z, every = 1) => { const q = Q.length > 12 ? Q.filter((_, i) => i % every === 0) : Q, lo = SUN * z, hi = SUN * (z + H), at = ([x, y], d) => [x + d, -y]; return [q.map((p) => at(p, lo)), q.map((p) => at(p, hi)), ...q.flatMap((p, i) => { const r = q[(i + 1) % q.length]; return r[1] > p[1] ? [[at(p, lo), at(p, hi), at(r, hi), at(r, lo)]] : []; })]; };
/** Which floor lies there at each stop. floor counts the stops, so halfway between two of them the old tiles lift off and the new ones land, from the corner outward. */
const LAID = ["hex", "sq", "sq", "tri", "hex", "pent", "oct", "hex", "hex", "hex"];
const HEXES = grid(6).map(([i, j]) => { const c = hexAt(i, j); return { q: [c], c, tone: mod(i - j, 3), touch: Math.abs(Math.hypot(...c) - HEX) < 1 }; });
const BEND = { ax: 10, ay: 26, bx: 18, by: -22, cx: -26, cy: -5 }, NONE = { ax: 0, ay: 0, bx: 0, by: 0, cx: 0, cy: 0 };

export default {
  ask: "Why can regular hexagons cover a whole floor by themselves when regular pentagons cannot?",
  opening: { yaw: -18, pitch: 58, up: 6, fl: 0.36, fr: 1.3, fb: 1.4, floor: 0, four: 0, go: 0, nums: 0, one: 0, balls: 0, from: 0, ...NONE },
  frame: [-110, -100, 220, 200], tall: [-110, -140, 220, 280],
  title: { set: { ...BEND, yaw: -24, pitch: 52, fl: 0.417 }, frame: [-220, -170, 440, 340], tall: [-170, -238, 340, 400], room: [0.3, 0, 1, 1] },
  beats: [
    { say: "Squares cover a floor and leave no gaps. Look at one corner where the tiles meet.", at: "l", set: { floor: 1 }, frame: [-160, -150, 320, 300], tall: [-150, -190, 300, 360], room: [0.34, 0, 1, 1] },
    { say: "Roll a ball around that point. It crosses four corners and comes back to where it began. They fill one full turn.", at: "l", set: { floor: 2, go: 1, nums: 1, yaw: -10, pitch: 66 }, frame: [-102, -92, 214, 184], tall: [-86, -110, 172, 220], room: [0.36, 0, 1, 1] },
    { say: "The corner of a triangle is narrower. It takes six to fill the turn.", at: "r", set: { floor: 3, go: 2, nums: 1, fl: -1, fr: 0.62, yaw: 14, pitch: 62 }, frame: [-110, -100, 220, 200], tall: [-100, -130, 200, 260], room: [0, 0, 0.64, 1] },
    { say: "The corner of a hexagon is wider. Three are enough.", at: "l", set: { floor: 4, go: 3, nums: 1, yaw: -16, pitch: 58 }, frame: [-130, -112, 260, 224], tall: [-110, -140, 220, 280], room: [0.36, 0, 1, 1] },
    { say: "Three pentagons leave a gap too narrow for a fourth.", size: "l", at: "r", set: { floor: 5, four: 1, go: 3.9, from: 108, nums: 1, fl: -1, fr: 2, yaw: 0, pitch: 60 }, frame: [-140, -201, 280, 310], tall: [-140, -200, 280, 340], room: [0.02, 0.06, 0.64, 0.98] },
    { say: "Past six sides, corners are so wide that not even three fit around a point. Octagons need squares to fill the holes.", at: "l", set: { floor: 6, go: 4, from: 108, yaw: -20, pitch: 56 }, frame: [-160, -150, 320, 300], tall: [-150, -190, 300, 360], room: [0.34, 0, 1, 1] },
    { say: "So with equal sides and corners, only triangles, squares and hexagons do it alone. But a side can bend. Two tiles share it, so what one gains the other loses.", at: "r", set: { floor: 7, one: 1, ax: 20.8, ay: 12, fl: -1, fr: 0.64, yaw: -6, pitch: 66 }, frame: [-150, -110, 252, 200], tall: [-90, -120, 170, 220], room: [0, 0, 0.64, 1] },
    { say: "Bend every side this way. It is still a tessellation, a floor with no gaps, because the corners never moved. Three of them still fill the turn at every point.", at: "l", set: { floor: 8, ...BEND, balls: 1, yaw: -30, pitch: 50 }, frame: [-260, -230, 520, 460], tall: [-210, -270, 420, 500], room: [0.32, 0, 1, 1] },
  ],
  play: { say: "Push a ball to bend a side. Its twin across the tile bends the same way. Try to force a gap open.", at: "l", set: { floor: 9, ...BEND, balls: 1, yaw: -10, pitch: 68 }, frame: [-236, -128, 316, 260], tall: [-175, -170, 226, 320], room: [0.36, 0, 1, 1] },
  handles: ["a", "b", "c"].map((n, k) => ({ keys: [n + "x", n + "y"], ranges: [[-26, 26], [-26, 26]], label: ["across", "up and down"].map((way) => `How far side ${k + 1} is bent ${way}`), value: (s) => told(s, k), from: 8, at: (s, env) => view(s, env).p([...middle(s, k), H + R]), drag: (p, s, env) => pushed(p, k, view(s, env), n) })),
  draw(g, s, env) {
    const { look } = env, w = view(s, env, g), D = bumps(s), straight = D.every(([x, y]) => Math.hypot(x, y) < 0.05), [X0, Y0, X1, Y1] = env.view, tiles = [];
    const limit = env.tall || env.thumb ? { l: X0 - 999, r: X1 + 999, b: lerp(Y0, Y1, env.thumb ? 2 : 0.76) } : { l: lerp(X0, X1, s.fl), r: lerp(X0, X1, s.fr), b: lerp(Y0, Y1, s.fb) };
    /** Lay a floor. there(g) is how much of a tile lies there, when the change reaches it at g. It also stays clear of the words. */
    const lay = (list, there, paint) => {
      for (const t of list) {
        const Q = (t.q.length > 1 ? t.q : bent(t.c, NIL, true)).map((q) => w.p([...q, 0])), xs = Q.map((q) => q[0]), ys = Q.map((q) => q[1]), l = Math.min(...xs), r = Math.max(...xs), b = Math.max(...ys); if (r < X0 - 30 || l > X1 + 30 || b < Y0 - 30 || Math.min(...ys) > Y1 + 60) continue;
        const keep = s.nums + s.one > 0.5 && t.touch, room = keep ? 1 : smooth(clamp(Math.min(l - limit.l, limit.r - r, limit.b - b) / 8 + 0.5)), a = there(0.02 + 0.28 * clamp(Math.hypot(...t.c) / 260)) * room;
        if (a > 0.01) tiles.push({ ...t, floor: list, a: Math.min(1, a * 1.8), color: paint[t.tone], z: 90 * (1 - a) });
      }
    };
    const PAINT = { hex: [look.plaster, look.indigo, look.rose], sq: [look.plaster, look.indigo], tri: [look.rose, look.plaster], pent: [look.pine, look.pine, look.pine], oct: [look.plaster, look.box, look.indigo] };
    const i = clamp(Math.floor(s.floor), 0, 8), u = s.floor - i, old = LAID[i], next = LAID[i + 1], set = (k) => FLOORS[k] ?? HEXES;
    if (old === next) lay(set(old), () => 1, PAINT[old]);
    else { if (u < 0.999) lay(set(old), (g) => 1 - smooth(part(u, g, g + 0.2)), PAINT[old]); if (u > 0.001) lay(set(next), (g) => smooth(part(u, g + 0.2, g + 0.5)), PAINT[next]); } // the old floor lifts away in a ring that opens from the corner, and the new one lands in the gap
    for (const t of tiles) if (t.q.length === 1) t.q = bent(t.c, D, straight);
    w.decal([0, 0, 0], [1, 0, 0], [0, -1, 0], () => g.poly(tiles.flatMap((t) => cast(t.a > 0.99 ? t.q : t.q.map((p) => [lerp(t.c[0], p[0], t.a), lerp(t.c[1], p[1], t.a)]), t.z, tiles.length > 36 ? 4 : 2)), { fill: look.shadow, alpha: 0.32 }), { layer: -1 });
    // the tiles that touch the corner are counted, in the order the ball meets them
    for (const f of new Set(tiles.map((t) => t.floor))) tiles.filter((t) => t.touch && t.floor === f).map((t) => ({ t, a: mod(Math.atan2(t.c[1], t.c[0]) - rad(f === FLOORS.pent ? 108 : 0), TAU) })).sort((p, q) => p.a - q.a).forEach(({ t }, i) => { t.text = String(i + 1); });
    for (const t of tiles) slab(w, look, t, s.nums);
    const four = smooth(part(s.four, 0.5, 1)); if (four > 0.01) { const q = shapeAt(5, PENT, 36, [0, 58]), z = 36 + 60 * (1 - four); w.decal([0, 0, 0], [1, 0, 0], [0, -1, 0], () => g.poly(cast(q, z), { fill: look.shadow, alpha: 0.3 * four }), { layer: -1 }); slab(w, look, { q, c: mid(q), a: four, z, color: look.rose }, 0); }
    w.done();
    // the ball that rolls around the corner. Every whole number is one time around
    if (s.go > 0.001) {
      const lap = Math.ceil(s.go - 1e-6), u = s.go - lap + 1, start = rad(s.from), ring = (v) => range(Math.max(2, Math.ceil(v * 72)) + 1, (i) => [...polar(RING, start + (v * TAU * i) / Math.max(2, Math.ceil(v * 72))), H + 2]), old = lap > 1 ? 1 - part(u, 0, 0.2) : 0, a = s.nums;
      if (old * a > 0.01) trail3(w, look, ring(1), { alpha: old * a }); if (a > 0.01) { trail3(w, look, ring(u), { alpha: a }); point(w, look, [...polar(RING, start + u * TAU), H + R], { alpha: a, floor: H }); } w.done();
    }
    const one = smooth(part(s.one, 0.6, 1)); if (one > 0.01) { const c = hexAt(0, 0), p = polar(HEX, 0, c), q = polar(HEX, TAU / 6, c), m = middle(s, 0); trail3(w, look, [...side(p, q, D[0], 28), q].map((v) => [...v, H + 1.5]), { alpha: one }); point(w, look, [...m, H + R], { alpha: one, floor: H }); w.done(); }
    if (s.balls > 0.01) { for (const k of [0, 1, 2]) point(w, look, [...middle(s, k), H + R], { alpha: s.balls, floor: H }); w.done(); }
  },
  notes: {
    answer: "Where tiles meet corner to corner, the corners must add up to one full turn. Four squares do it, and so do six triangles or three hexagons. Regular pentagons leave a gap, and regular shapes with more than six sides cannot fit three to a point. Bend a side and both neighbors change together, so a bent floor stays closed.",
    meet: [
      ["Honeycomb", "Honeybees build cells with six sides. They fill the comb with no gaps, and take less wax than squares or triangles holding the same honey."],
      ["Octagon floors", "Many old bathroom and hallway floors pair octagons with small squares, because octagons alone would leave square holes."],
      ["Soccer balls", "In the classic ball, a pentagon meets two hexagons at every corner. They fall short of a full turn, so the sheet curls up and closes into a ball."],
      ["The Alhambra", "Walls in this palace in Granada, Spain, carry tiles with bent sides that lock together. M. C. Escher copied them in 1936, then drew fish and birds that fit the same way."],
    ],
    number: ["36°", "The gap where three regular pentagons meet. It is a tenth of a full turn."],
    wrong: ["No shape with five sides can cover a floor.", "The one with equal sides and equal corners cannot. But 15 kinds of uneven pentagon can, counting only those without a dent, and the last was found in 2015."],
    about: { name: "Tessellation", wiki: "https://en.wikipedia.org/wiki/Tessellation" }, see: ["mathematics/regular-polygon", "animals/honeycomb", "mathematics/pythagorean-theorem"],
  },
};
/** One tile, a hair smaller than its place so a line of shadow shows between neighbors. */
function slab(w, look, { q, c, a, z, color, text }, nums) {
  const g = w.g, k = 1 - 1.5 / Math.hypot(q[0][0] - c[0], q[0][1] - c[1]), shape = q.map(([x, y]) => [lerp(c[0], x, k), lerp(c[1], y, k)]), o = [c[0], c[1], z + H], d = w.depth([c[0], c[1], z + H / 2]), layer = z > 1 ? 1 : 0;
  w.extrude({ shape, at: [0, 0, z], h: H, color, alpha: a, gloss: 0.06, width: 1.1, layer, depth: d, smooth: q.length > 12 });
  w.decal(o, [1, 0, 0], [0, -1, 0], () => { const b = q.map(([x, y]) => [(x - c[0]) * 0.92, -(y - c[1]) * 0.92]); g.line([...b, b[0]], { stroke: shade(color, color === look.indigo ? 0.5 : color === look.plaster ? -0.12 : 0.6), width: 1, alpha: 0.7 * a }); if (text && nums > 0.01) { const l = Math.hypot(...c), f = 1 - Math.min(0.86, 62 / l); g.type(text, [-c[0] * f, c[1] * f], 24, { fill: color === look.plaster || color === look.rose || color === look.box ? look.edge : look.plaster, alpha: nums * a }); } }, { nudge: d - w.depth(o) - 0.3, layer });
}
