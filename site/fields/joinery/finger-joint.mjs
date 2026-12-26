// Two boards meet at a corner and stand like a tent, ridge up. 1 unit is 1 mm. The ridge runs along y.
// In the corner's own frame the cherry board lies along -X and the walnut board hangs along -Z, with the outside corner at 0. Then the whole corner is tipped 45 degrees.
import { add3, space, turned } from "../../engine/solid.mjs";
import { clamp, hash, lerp, part, phase, range, smooth, spread, TAU, through, unit } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { box, cast, straws, timbers, tree, warm } from "./parts.mjs";

const L = 180, W = 168, T = 20, FLOOR = -(L + T) * Math.SQRT1_2, TIP = [["y", -45]], HANG = [["y", -90], ["y", -45]], STRIP = -W / 2 - 50, DOWN = [-52, -W / 2 - 30]; // where the strip of glue lies: across the page, and on a phone toward the reader
const cherry = { wood: "cherry", rings: tree({ at: [30, -80], gap: 7, seed: 2, sway: 9 }) }, walnut = { wood: "walnut", rings: tree({ at: [-24, 90], gap: 8, seed: 5, sway: 9 }) };

// ---- The fingers. a[j] is how far finger j reaches on the cherry board, and the walnut board fills what is left
const memo = {}, cutOf = (n, reach) => { const w = W / n, y = (j) => -W / 2 + j * w; return { a: [box(-L, -T, -W / 2, W / 2, -T, 0), ...range(n, (j) => reach[j] > 0.05 && box(-T, -T + reach[j], y(j), y(j + 1), -T, 0)).filter(Boolean)], b: [box(-L, -T, -W / 2, W / 2, 0, T), ...range(n, (j) => reach[j] < T - 0.05 && box(-T, -reach[j], y(j), y(j + 1), 0, T)).filter(Boolean)] }; };
/** grown: 0 a plain butt corner, 1 seven fingers. fine: those seven, each cut in three. n: any odd number. Lengths go in whole millimeters, so each step is cut once. */
function cuts(s) {
  const n = Math.min(21, 2 * Math.round((s.n - 1) / 2) + 1), g = Math.round(s.grown * T), f = Math.round(clamp(s.fine / 0.5) * T);
  if (s.fine >= 1) return (memo["n" + n] ??= { n, ...cutOf(n, range(n, (j) => (j % 2 ? 0 : T))) });
  if (!f) return (memo["g" + g] ??= { n: 7, ...cutOf(7, range(7, (j) => (j % 2 ? 0 : g))) });
  return (memo["f" + f] ??= { n: 21, ...cutOf(21, range(21, (j) => { const was = Math.floor(j / 3) % 2 ? 0 : T, now = j % 2 ? 0 : T; return lerp(was, now, f / T); })) });
}
/** How far apart the boards stand. For the closer look the whole corner slides off to the right. */
const open = (s) => { const k = s.gap * Math.SQRT1_2, away = 900 * phase(s.straw, 0, 0.6), yaw = (s.yaw * Math.PI) / 180, off = [Math.cos(yaw) * away, -Math.sin(yaw) * away, k]; return { a: add3(turned([-s.gap, 0, 0], TIP), off), b: add3(turned([0, 0, -s.gap], TIP), off) }; };

// ---- A plain board, and the straws in its end. Its corner is the origin, so it stays put on the page while the camera turns
const FAR = 0, OVER = -W / 2, BOARD = [box(0, 320, -W / 2, W / 2, 0, T)], X0 = 0, Z0 = 0, Y0 = 0, CELL = 0.55, N = 34, YAW = 54, PITCH = 30;
/** The same cells that straws() draws, so that glue can go down the right holes. */
const CELLS = (() => { const big = new Set(), gone = new Set(), key = (i, j) => i + j * 1000, s = CELL, list = [];
  for (let j = 3; j < N; j++) for (let i = 2; i < N; i++) if (hash(i * 7 + j * 131, 0) < 0.045) { if (range(49, (k) => [i - 3 + (k % 7), j - 3 + Math.floor(k / 7)]).some(([a, b]) => big.has(key(a, b)))) continue; big.add(key(i, j)); const o = j % 2; for (const [a, b] of [[i - 1, j], [i + 1, j], [i - 1 + o, j - 1], [i + o, j - 1], [i - 1 + o, j + 1], [i + o, j + 1]]) gone.add(key(a, b)); }
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) if (!gone.has(key(i, j))) { const B = big.has(key(i, j)); list.push({ i, j, B, x: -s * (B ? 0.12 : 0.55 * hash(i * 13 + j * 7, 1) ** 2), y: Y0 - (N + 0.5) * s + (i + 0.5 + (j % 2) * 0.5) * s, z: Z0 - (j + 0.5) * s * 0.866 }); }
  return list; })();

const see = (s, g) => space(g ?? { look: { ink: "#000", edge: "#000" } }, { yaw: s.yaw, pitch: s.pitch });
const cube = (x0, x1, y0, y1, z0, z1) => [x0, x1].flatMap((x) => [y0, y1].flatMap((y) => [[x, y, z0], [x, y, z1]]));
const fit = (yaw, pitch, pts, [l, t, r, b] = [0, 0, 0, 0]) => { const w = see({ yaw, pitch }), q = pts.map(w.p), lo = (i) => Math.min(...q.map((p) => p[i])), hi = (i) => Math.max(...q.map((p) => p[i])); return [lo(0) - l, lo(1) - t, hi(0) - lo(0) + l + r, hi(1) - lo(1) + t + b]; };
const near = (p, wide, high, dx = 0, dy = 0) => { const q = see({ yaw: YAW, pitch: PITCH }).p(p); return [q[0] - wide / 2 + dx, q[1] - high / 2 + dy, wide, high]; }, CORNER = [X0, Y0, Z0];
const tent = (g = 0) => { const k = (L + T + g) * Math.SQRT1_2; return [...cube(-k, -k, -W / 2, W / 2, FLOOR, FLOOR), ...cube(k, k, -W / 2, W / 2, FLOOR, FLOOR), [0, -W / 2, g * 0.7], [0, W / 2, g * 0.7]]; };
const bench = { yaw: 20, pitch: 41, gap: 34 }, table = [...tent(34), [-200, STRIP - 24, FLOOR], [200, STRIP - 24, FLOOR]];
const tallFit = (tiles, x = 118, x0 = -112) => fit(20, 41, [...cube(x0, x, -W / 2, W / 2, -80, -80), [0, 0, 24], [DOWN[0] + 10, DOWN[1] - tiles * T, FLOOR]]);

export default {
  ask: "How can glue alone hold a wooden corner together?",
  opening: { yaw: 20, pitch: 41, gap: 0, grown: 1, fine: 0, n: 21, paint: 0, strip: 0, bead: 0, butt: 0, straw: 0, soak: 0, pool: 0 },
  frame: fit(20, 41, tent(34)), tall: fit(20, 41, tent(34)),
  title: { set: { yaw: 30, pitch: 40, gap: 15 }, frame: fit(30, 40, tent(15)), room: [0.4, 0.06, 1.04, 0.96], tall: fit(30, 40, [...cube(-95, 95, -W / 2, W / 2, -150, -150), [0, 0, 20]]), at: "bl" },
  beats: [
    { say: "Brush glue on the end of a board and it sinks out of sight. The end is a bundle of open straws, far thinner than hairs, and they drink it.", at: "l", set: { yaw: YAW, pitch: PITCH, straw: 1, soak: 1 }, frame: near(CORNER, 11, 9, 3.2, 2.4), tall: near(CORNER, 8, 10.5, 2.6, 2.6) },
    { say: "Along the side of the board, the straws lie flat. The glue sinks in only a few straws deep and stays there, ready to grip whatever is pressed against it.", at: "l", set: { yaw: YAW, pitch: PITCH, straw: 1, soak: 2, pool: 1 }, frame: near(CORNER, 11, 9, 4.2, -1.6), tall: near(CORNER, 8, 10.5, 3, -1.2) },
    { say: "At a corner, the end of one board has to meet the side of the other. The end drinks some of the glue, there is little of it to grip, and one good knock opens the joint.", at: "r", set: { ...bench, grown: 0, butt: 1, gap: 26 }, frame: fit(20, 41, tent(26)), tall: fit(20, 41, [...cube(-88, 98, -W / 2, W / 2, -110, -110), [0, 0, 24]]) },
    { say: "So cut both ends into fingers. Now each finger has sides, and they meet the sides of its neighbors. That is where glue grips.", at: "tl", set: { ...bench, paint: 1 }, room: [0.3, 0.06, 1.3, 0.9], tallRoom: [-0.04, 0.2, 1.04, 1], frame: fit(20, 41, [...cube(-70, 70, -W / 2, W / 2, -30, -30), [0, 0, 34]]), tall: fit(20, 41, [...cube(-75, 75, -W / 2, W / 2, -110, -110), [0, 0, 34]]) },
    { say: "Peel off those glued sides and lay them end to end. Six of them make a strip 12 centimeters long.", at: "r", set: { ...bench, paint: 1, strip: 1 }, frame: fit(20, 41, [...cube(-105, 158, -W / 2, W / 2, -60, -60), [0, 0, 24], [-64, STRIP - 34, FLOOR], [64, STRIP - 34, FLOOR]]), tallRoom: [0, 0.13, 1, 0.83], tall: tallFit(8, 100, -92) },
    { say: "Cut each finger into three, and the strip is 40 centimeters long.", size: "l", at: "r", set: { ...bench, paint: 1, strip: 1, fine: 1 }, frame: fit(20, 41, table), tall: tallFit(20, 126) },
    { say: "Press them together. The fingers are straight, so nothing in their shape stops them from sliding out again. The glue does, because it has so much side wood to grip.", at: "tr", set: { yaw: 52, pitch: 48, fine: 1, bead: 1, paint: 1, strip: 1 }, room: [-0.22, 0.3, 0.78, 1.3], frame: fit(52, 48, [[-26, -66, -26], [26, -66, -26], [-26, 30, -26], [26, 30, -26], [0, 0, 4]]), tallRoom: [0, 0.12, 1, 0.92], tall: fit(52, 48, [[-34, -50, -34], [34, -50, -34], [-34, 40, -34], [34, 40, -34], [0, 0, 8]]) },
  ],
  play: { say: "Drag the first cut along the ridge. Make a strip exactly 20 centimeters long.", at: "r", set: { ...bench, bead: 0, paint: 1, strip: 1, fine: 1 }, frame: fit(20, 41, table), tall: tallFit(20, 126) },
  handles: [{ key: "n", min: 3, max: 21, step: 2, label: "Number of fingers", from: 8, value: (s) => { const { n } = cuts({ ...s, fine: 1 }); return `${n} fingers, and ${((n - 1) * T) / 10} centimeters of glue`; }, at: (s) => see(s).p(add3(add3(turned([0, 0, 0], TIP), open(s).a), [0, -W / 2 + W / cuts({ ...s, fine: 1 }).n, 0])) }],
  thumb: 0, strip: [1, 3, 5, 6],

  draw(g, s, env) {
    const w = s.straw > 0 ? held(s, g, env, phase(s.straw, 0, 0.3)) : see(s, g), { look } = env, C = cuts(s), o = open(s), a = { ...cherry, blocks: C.a, turn: TIP, at: o.a }, b = { ...walnut, blocks: C.b, turn: HANG, at: o.b };
    warm(LATER, 24);
    if (s.straw > 0) { const near = held(s, g, env, 1 - phase(s.straw, 0.82, 1)); closeUp(near, look, s); near.done(); }
    if (s.straw < 0.9) {
      const tiles = glue(look, s, C, o, env.tall), list = [a, b, ...tiles];
      cast(w, look, [a, b, ...tiles.filter((t) => t.flat)], FLOOR, { soft: 26 });
      timbers(w, look, list);
      if (s.strip > 0.02) { const len = tiles.length ? shown(s, C) * T : 0, y = STRIP - 18, k = s.fine >= 1 ? 1 : phase(s.strip, 0.8, 1) * (1 - phase(s.fine, 0.02, 0.2)) + phase(s.fine, 0.93, 1); if (k > 0.02 && !env.thumb) w.paint([0, y, FLOOR], () => g.with({ alpha: k }, () => { const q = w.p([DOWN[0] - T / 2, DOWN[1] + T / 2 - len / 2, FLOOR]); if (env.tall) g.label(`${len / 10} cm`, [q[0] - 12 * g.px, q[1] + 5 * g.px], { size: 16, anchor: "end" }); else g.dim(w.p([-len / 2, y, FLOOR]), w.p([len / 2, y, FLOOR]), `${len / 10} cm`, { off: 10, size: 15 }); }), { layer: 4 }); }
      if (s.bead > 0.01) { w.done(); const at = (X, y, Z) => add3(turned([X, y, Z], TIP), o.a), n = C.n; squeezed(w, look, range(n - 1, (j) => { const y = -W / 2 + ((j + 1) * W) / n; return [[at(-T, y, 0.2), at(0, y, 0.2)], [at(0.2, y, -T), at(0.2, y, 0)]]; }).flat(), s.bead); }
    }
    w.done();
  },
  notes: {
    answer: "Glue alone makes a weak corner where the end of one board meets the side of another. The glued patch is small, open fiber ends soak up glue, and the two boards swell in different directions. Glue holds side to side very well. A finger joint cuts both ends into fingers, so that side meets side many times over, and the glue has a large surface to grip.",
    meet: [
      ["Wooden crates and boxes", "Machines cut all the fingers of a box corner in one pass. Factories used it for cheap packing boxes, so it is also called a box joint."],
      ["Long boards", "Look closely at the trim or the studs in a new house. A zigzag line across the wood is a finger joint, gluing short scraps into one long board."],
      ["Laser-cut kits", "Plywood models slot together with fingers. A laser cuts straight down through a sheet, and fingers need no sloping cuts, as a dovetail does."],
    ],
    number: ["3.3×", "Cut each of seven fingers into three, and this corner has 20 glued sides in place of 6."],
    wrong: ["The fingers lock the corner together.", "Without glue they slide straight apart. The fingers are there to make room for more glue."],
    about: { name: "Finger joint", wiki: "https://en.wikipedia.org/wiki/Finger_joint" }, see: ["joinery/glue-line", "joinery/dovetail", "animals/gecko-foot"],
  },
};

const LATER = [{ ...cherry, blocks: cuts({ n: 7, grown: 1, fine: 0 }).a }, { ...walnut, blocks: cuts({ n: 7, grown: 1, fine: 0 }).b }, { ...cherry, blocks: BOARD }, { ...cherry, blocks: cuts({ n: 21, grown: 1, fine: 1 }).a }, { ...walnut, blocks: cuts({ n: 21, grown: 1, fine: 1 }).b }];
const shown = (s, C) => (s.fine >= 1 ? C.n - 1 : s.fine > 0.5 ? 20 : 6);

/** The glue on the fingers' sides, and the same patches on their way to the strip on the bench. */
function glue(look, s, C, o, tall) {
  const out = [], n = C.n, step = W / n, cream = shade(look.glue, 0.35), warm = mix(look.glue, look.sapwood, 0.62), count = s.fine >= 1 ? C.n - 1 : lerp(6, 20, phase(s.fine, 0.5, 0.75)), first = 6, perRow = 20, rows = count <= perRow ? 1 : Math.min(2, 1 + (count - perRow) / 4);
  const seen = clamp((s.gap - 10) / 16), patch = (size, at, turn, k = 0, seed = 0) => { const alpha = k ? 1 : seen, color = mix(warm, cream, k), flat = k > 0.9; return { alpha, blocks: [box(-size[0] / 2, size[0] / 2, -size[1] / 2, size[1] / 2, 0, size[2])], at, turn, flat, draw: (v) => { v.box({ size, at, turn, color, alpha }); brushed(v, look, size, at, turn, color, alpha, seed); } }; };
  if (s.butt > 0.02) { const c = mix(look.glue, look.cherry, 0.5); out.push({ blocks: [box(-0.6, 0, -W / 2, W / 2, -T, 0)], at: add3(o.a, turned([-T + 0.6, 0, 0], TIP)), turn: TIP, draw: (v) => v.box({ size: [0.6, W - 3, T - 3], at: add3(o.a, turned([-T + 0.4, 0, -T + 1.5], TIP)), turn: TIP, color: c, edge: null, alpha: s.butt }) }); }
  if (s.paint < 0.02) return out;
  let late = first; const all = range(n - 1, (j) => { const old = n !== 21 || s.fine >= 1 ? true : (j + 1) % 3 === 0; return { j, old }; }), slots = n === 21 ? (() => { let e = 0; const m = {}; all.forEach(({ j }) => { m[j] = (j + 1) % 3 === 0 ? e++ : late++; }); return m; })() : Object.fromEntries(all.map(({ j }) => [j, j]));
  for (const { j, old } of all) {
    const onA = (j + 1) % 2 === 0, slot = slots[j], wet = old ? phase(s.paint, 0.35 + Math.min(slot, 5) * 0.05, 0.7 + Math.min(slot, 5) * 0.05) : phase(s.fine, 0.5, 0.62); if (wet < 0.02) continue;
    const y = -W / 2 + (j + 1) * step, reach = T * wet, base = onA ? o.a : o.b, mid = onA ? [-T + reach / 2, y, -T / 2] : [-T / 2, y, -T + reach / 2], src = add3(base, turned(mid, TIP)), stand = [["x", 90], ["y", -45]];
    const size = onA ? [reach, T, 0.5] : [T, reach, 0.5]; out.push(patch(size, src, stand, 0, j));
    const go = old && slot < first ? part(s.strip, 0.06 * slot, 0.55 + 0.09 * slot) : part(s.fine, 0.58 + 0.012 * (slot - first), 0.8 + 0.012 * (slot - first)), t = s.fine >= 1 && s.strip >= 1 ? 1 : go; if (t <= 0.001) continue;
    const row = Math.floor(slot / perRow), inRow = Math.min(count, perRow), dst = tall ? [DOWN[0], DOWN[1] - slot * T, FLOOR + 0.2] : [(slot - row * perRow - (inRow - 1) / 2) * T, STRIP - (row - (rows - 1) / 2) * -(T + 8), FLOOR + 0.2], up = 60 * smooth(clamp(t / 0.35)), k = smooth(part(t, 0.22, 1)), p = between(add3(src, [0, 0, up]), dst, k); p[2] += 40 * Math.sin(Math.PI * k);
    out.push(patch([T, T, 0.9], p, [["x", 90 * (1 - k)], ["y", -45 * (1 - k)]], Math.max(0.01, k), j));
  }
  return out;
}
/** The marks a brush leaves in wet glue. */
function brushed(v, look, [a, b, h], at, turn, color, alpha, seed) {
  const n = turned([0, 0, 1], turn); if (a < 3 || !v.faces(n)) return;
  const put = (x, y) => v.p(add3(at, turned([x * a, y * b, h + 0.02], turn)));
  const lit = mix(v.tone(n, color), look.glue, 0.45);
  v.paint(add3(at, turned([0, 0, h + 0.02], turn)), () => { v.g.poly([put(-0.5, -0.5), put(0.5, -0.5), put(0.5, 0.5), put(-0.5, 0.5)], { fill: lit, alpha, stroke: look.edge, width: 0.9 }); for (let i = 0; i < 5; i++) { const y = -0.36 + 0.18 * i + 0.05 * spread(i, seed), x0 = -0.42 + 0.2 * hash(i, seed + 3), x1 = 0.44 - 0.25 * hash(i, seed + 7); v.g.line([put(x0, y), put((x0 + x1) / 2, y + 0.025 * spread(i, seed + 5)), put(x1, y)], { stroke: shade(lit, i % 2 ? -0.13 : 0.5), thick: 0.55, alpha: alpha * 0.8 }); } }, { layer: 1 });
}
/** Glue that the clamps have pressed out along each seam: a thin uneven ribbon, with a drop that has begun to run here and there. */
function squeezed(w, look, lines, amount) {
  w.paint([0, 0, 0], () => { const g = w.g; lines.forEach(([a, b], k) => {
    const A = w.p(a), B = w.p(b), d = unit([B[0] - A[0], B[1] - A[1]]), n = d[0] >= 0 ? [-d[1], d[0]] : [d[1], -d[0]], M = 30, drop = hash(k, 71) < 0.45 ? 0.2 + 0.6 * hash(k, 72) : -9, big = 0.7 + 0.8 * hash(k, 73);
    const at = range(M + 1, (i) => { const t = i / M, r = 0.4 * amount * Math.min(1, 5 * t + 0.25, 5 * (1 - t) + 0.25) * (1 + 0.4 * Math.sin(t * 13 + k * 2.3) + 0.3 * Math.sin(t * 29 + k * 5.1)), run = amount * big * Math.exp(-(((t - drop) / 0.07) ** 2)); return { c: [lerp(A[0], B[0], t), lerp(A[1], B[1], t)], up: r * 0.8, down: r + run }; });
    const line = (f) => at.map((q) => { const m = f(q); return [q.c[0] + n[0] * m, q.c[1] + n[1] * m]; }), shape = [...line((q) => -q.up), ...line((q) => q.down).reverse()];
    g.poly(shape, { fill: look.glue, stroke: look.edge, width: 1.1 }).line(line((q) => q.down * 0.62), { stroke: shade(look.glue, -0.2), thick: 0.22 * amount, alpha: 0.7 }).line(line((q) => -q.up * 0.3), { stroke: shade(look.glue, 0.9), thick: 0.2 * amount });
  }); }, { layer: 1 });
}
const between = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));

/** The camera for the closer look: on the way in and out, the corner of the board is held at one spot of the page while everything grows around it. */
function held(s, g, env, k) {
  const [x0, y0, x1, y1] = env.view, p = see(s).p(CORNER), [a, b] = env.tall ? [0.2, 0.3] : [0.52, 0.3];
  return space(g, { yaw: s.yaw, pitch: s.pitch, at: [(lerp(x0, x1, a) - p[0]) * k, (lerp(y0, y1, b) - p[1]) * k] });
}

/** The end of a board comes apart into straws. Glue is brushed over their open ends and drains down them. On the side it lies in a pool. */
function closeUp(w, look, s) {
  const g = w.g, lift = 420 * (1 - phase(s.straw, 0, 0.24)), [v0, v1, v2, v3] = g.env.view, wide = Math.max(v2 - v0, (v3 - v1) * 0.8), open = s.straw < 0.5 ? 0 : part(-wide, -80, g.env.tall ? -14.5 : -21) ** 1.6, drain = Math.min(1, s.soak) * part(s.straw, 0.86, 1), gone = phase(s.soak, 1, 1.9), board = { ...cherry, blocks: BOARD, at: [FAR, OVER, lift - T] };
  if (open < 1) { cast(w, look, [board], -T, { soft: 26 }); timbers(w, look, [board]); }
  if (open > 0) straws(w, look, { at: [X0 - 0.05, Y0 - (N + 0.5) * CELL, Z0], cell: CELL, cols: N, rows: N, within: open < 1 ? [Y0, Z0, 27 * open] : undefined });
  if (drain > 0 && open > 0.6) w.paint(CORNER, () => {
    for (const c of CELLS) {
      const o = w.p([X0 - 0.05 + c.x, c.y, c.z]); if (o[0] < v0 - 1 || o[0] > v2 + 1 || o[1] < v1 - 1 || o[1] > v3 + 1) continue;
      const far = Y0 - c.y, down = Z0 - c.z, R = CELL * (c.B ? 1.42 : 0.5), rim = 5.4 + 0.9 * Math.sin(far * 1.7) - 0.5 * hash(c.i, 4); if (down < 0.5 + 0.3 * Math.sin(far * 2) || down > rim || far > 10) continue;
      // first a film over everything, brushed on from the top down. Then each straw swallows its share
      const on = part(drain, 0.05 * down, 0.05 * down + 0.08), sunk = smooth(part(drain, 0.42 + 0.3 * hash(c.i * 3 + c.j * 17, 6), 0.7 + 0.3 * hash(c.i * 3 + c.j * 17, 6))); if (on <= 0) continue;
      const deep = smooth(part(gone, 0.4 * hash(c.i * 5 + c.j * 3, 8), 0.6 + 0.4 * hash(c.i * 5 + c.j * 3, 8))); if (deep > 0.98) continue; const r = on * lerp(R * 1.3 + 0.03, R * (c.B ? 0.7 : 0.58), sunk) * lerp(1, 0.75, deep), dx = lerp(-0.05, CELL * 0.17, sunk) + CELL * 0.3 * deep;
      g.poly(range(16, (k) => w.p([X0 - 0.05 + c.x + dx, c.y + r * Math.cos((k / 16) * TAU), c.z + r * Math.sin((k / 16) * TAU)])), { fill: mix(mix(look.glue, look.brass, 0.3 * sunk), mix(look.cherry, look.edge, 0.88), deep) });
    }
  }, { layer: 2 });
  if (s.pool > 0.5) w.paint(CORNER, () => { // glue on the side goes only a few straws deep
    for (const c of CELLS) {
      const far = Y0 - c.y; if (c.j > 3 || far < 0.8 || far > 7.7 || hash(c.i * 11 + c.j * 5, 9) > [1, 0.8, 0.42, 0.14][c.j]) continue;
      const k = smooth(part(s.pool, 0.6 + 0.09 * c.j, 0.75 + 0.08 * c.j)), r = k * CELL * (c.B ? 1 : 0.31); if (k <= 0) continue;
      g.poly(range(16, (q) => w.p([X0 - 0.05 + c.x + CELL * 0.1, c.y + r * Math.cos((q / 16) * TAU), c.z + r * Math.sin((q / 16) * TAU)])), { fill: look.glue });
    }
  }, { layer: 2 });
  if (s.pool > 0.01) w.paint(CORNER, () => {
    const from = lerp(27, 0.32, smooth(s.pool)), put = (x, y, dz) => w.p([X0 + x, Y0 - y, Z0 + lift + dz]), N = 11, lip = through(range(N + 1, (i) => [from + 0.1 + 0.75 * hash(i, 67) + 1.7 * Math.abs(i / N - 0.45) ** 1.5 + (i === 0 || i === N ? 0.9 : 0), lerp(1, 7.5, i / N)]), 7);
    const edge = (y, k) => range(80, (i) => { const x = from + 3.2 + 0.5 * i; return [x, y + 0.13 * Math.sin(x * 0.9 + k) + 0.08 * Math.sin(x * 2.3 + k * 2)]; }), shape = (dz, d = 0) => [...lip.map(([x, y]) => [x + d, y]), ...edge(7.5 - d, 1), ...edge(1 + d, 4).reverse()].map(([x, y]) => put(x, y, dz));
    g.poly(shape(0, -0.12), { fill: look.edge, alpha: 0.32 }).poly(shape(0.04), { fill: shade(look.glue, -0.24), stroke: look.edge, width: 1.2 }).poly(shape(0.2, 0.05), { fill: look.glue });
    g.with({ clip: shape(0.2, 0.09) }, () => { for (let i = 0; i < 26; i++) { const y = lerp(1.25, 7.25, (i + 0.5) / 26), x0 = from + 0.7 + 1.5 * hash(i, 63), x1 = x0 + 7 + 26 * hash(i, 64); g.line(range(9, (k) => { const x = lerp(x0, x1, k / 8); return put(x, y + 0.05 * Math.sin(x * 0.8 + i), 0.21); }), { stroke: i % 3 === 0 ? shade(look.glue, 0.9) : shade(look.glue, -0.13), thick: 0.025 + 0.05 * hash(i, 65), alpha: 0.75 }); } });
  }, { layer: 3 });
}
