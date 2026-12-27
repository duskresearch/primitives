import { TAU, clamp, hash, lerp, part, phase, rad, range, smooth, spread, sub, unit } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { R, bend, dusk, yarn, yarns } from "./parts.mjs";
import { FRAMES } from "./_sheet-bend.mjs";

// Two ropes pulled apart along x. y down, z toward you. The place where the thin end is pinned stays at x = 0.
// The knot comes from a rope solver, so it closes where the ropes really touch. BIG is half the thickness of the thick rope. MESH: how far apart the knots of the net are along a row, and from row to row.
const BIG = 14, MESH = [190, 105], END = 92, STUB = 205, TIGHT = 7.2, LEG = 26;
const memo = (f, m = new Map()) => (...a) => { const k = a.join(); if (!m.has(k)) { if (m.size > 300) m.clear(); m.set(k, f(...a)); } return m.get(k); }, step = (v, n) => Math.round(v * n) / n;
const triples = (l) => range(l.length / 3, (i) => [l[i * 3] / 10, l[i * 3 + 1] / 10, l[i * 3 + 2] / 10]), KNOT = FRAMES.map((f) => f.map(triples)), blend = (P, Q, u) => (u <= 0 ? P : u >= 1 ? Q : P.map((p, i) => p.map((v, j) => lerp(v, Q[i][j], u))));

/** A leg of rope that leaves the knot at p, coming from q, and arrives at T heading along D. */
const leg = (q, p, T, D, n) => { const t = unit(sub([p[0], p[1]], [q[0], q[1]])), l = Math.hypot(T[0] - p[0], T[1] - p[1]); return range(n, (i) => { const u = ((i + 1) / n) ** 1.5, a = 2 * u ** 3 - 3 * u * u + 1, b = u ** 3 - 2 * u * u + u, c = 1 - a, d = u ** 3 - u * u; return [0, 1].map((j) => a * p[j] + b * t[j] * l + c * T[j] + d * D[j] * l).concat(p[2] * (1 - smooth(clamp(u * 3)))); }); };
/** The knot between two ropes, one long path for each: [thick, thin]. f: 0 loose, 8 tight. slack lets the ropes lie in easy curves. */
const single = (f, slack) => {
  const i = Math.min(7, Math.floor(f)), [A, B] = [0, 1].map((k) => blend(KNOT[i][k], KNOT[i + 1][k], f - i)), ease = (P, h, w) => P.map((p) => { const d = Math.max(0, Math.abs(p[0]) - 90); return [p[0], p[1] + slack * h * Math.sin(d / w) * smooth(clamp(d / 130)), p[2]]; });
  const go = (P, i, j, T, D, n) => leg(P[i], P[j], T, D, n), last = A.at(-1), tip = B.at(-1), up = unit(sub([tip[0], tip[1]], [B[50][0], B[50][1]]));
  const thick = [...go(A, 1, 0, [-900, 0], [-1, 0], LEG - 8).reverse(), ...A, ...go(A, 21, 22, [last[0] - 700, last[1] - 70], [-1, -0.1], LEG - 8)], thin = [...go(B, 1, 0, [900, 0], [1, 0], LEG - 2).reverse(), ...B, ...go(B, 52, 53, [tip[0] + up[0] * 700, tip[1] + up[1] * 700], up, LEG - 7)];
  return [ease(thick, -9, 95), ease(thin, 15, 62)];
};
/** One knot of the net and half of each of its four legs. close: 0 loose, 1 tight. open: how many times its real size the mesh is. */
const mesh = (close, open) => {
  const [A, B] = [0, 1].map((k) => blend(KNOT[9][k], KNOT[10][k], close)), x = (MESH[1] / 2) * open, y = (MESH[0] / 4) * open, d = unit([x, y]);
  return [[...leg(A[9], A[8], [-x, y], [-d[0], d[1]], LEG).reverse(), ...A.slice(8, 15), ...leg(A[13], A[14], [-x, -y], [-d[0], -d[1]], LEG)], [...leg(B[3], B[2], [x, y], d, LEG).reverse(), ...B.slice(2, 47), ...leg(B[45], B[46], [x, -y], [d[0], -d[1]], LEG)]];
};
const lay = (P, deep = 0) => { const run = [0]; for (let k = 1; k < P.length; k++) run.push(run[k - 1] + Math.hypot(P[k][0] - P[k - 1][0], P[k][1] - P[k - 1][1], deep * (P[k][2] - P[k - 1][2]))); return run; };

/** The two ropes as drawn. net: 0 one knot in two ropes, 1 one knot of a net. roll turns them over about the line of the pull.
 *  Along the thin one: up, where it has come through the bend; swap, where its end stops lying over it and starts to pass under it; top and low, the two ends of the turn behind; red, where the red end begins, hidden behind the lower leg. */
const ropes = memo((f, slack, roll, net, open) => {
  const A = single(f, slack), M = net > 0 ? mesh(1, open) : A, c = Math.cos(rad(roll)), s = Math.round(Math.sin(rad(roll)) * 1e6) / 1e6, n = 3, row = (k) => (k + LEG - 2) * n, turned = (P) => P.map(([x, y, z]) => [x, y * c - z * s, z * c + y * s]);
  const [thick, flat] = [0, 1].map((k) => bend(blend(A[k], M[k], net), n)), end = flat.slice(row(33), row(48)), gap = (i) => Math.min(...end.map((q) => Math.hypot(q[0] - flat[i][0], q[1] - flat[i][1])));
  const wide0 = lerp(BIG, R, net), clear = (q) => { let d = 1e9; for (let i = (LEG - 8 + 4) * n; i < (LEG - 8 + 19) * n; i++) d = Math.min(d, Math.hypot(thick[i][0] - q[0], thick[i][1] - q[1])); return d > wide0 + R; };
  let up = row(3) + 3; while (up < row(12) && flat[up][2] < lerp(4, 0.5, clamp(f / 7)) && !clear(flat[up])) up++;
  let pass = row(33), swap = up + 2, wide = 0; for (let i = up + 2, d = 1e9; i < row(17) && d > 2; i++) { d = gap(i); if (d > wide) { wide = d; swap = i; } }
  for (let i = pass, d = 1e9; i < row(44); i++) { const e = Math.hypot(flat[i][0] - flat[swap][0], flat[i][1] - flat[swap][1]); if (e < d) { d = e; pass = i; } }
  const thin = turned(flat.map(([x, y, z], i) => { const d = i <= up || (i >= row(17) && i < row(33)) ? -1 : 1; return [x, y, d * Math.max(1.2, d * z)]; })); // behind the thick rope or in front of it
  const run = lay(thin, 1), at = (k) => { const j = clamp(row(k), 0, thin.length - 1), m = Math.floor(j); return lerp(run[m], run[Math.min(m + 1, thin.length - 1)], j - m); };
  return { thick: fine(turned(thick.map((p) => [p[0], p[1], 0])), 1.2), thin, line: fine(thin, 0.7), run, at, up: run[up], swap: run[swap], pass: run[pass], top: at(17), red: at(29), low: at(33), mid: lay(thick)[(LEG - 8 + 11) * n], roll, long: run.at(-1) };
});
const about = (P, a) => { const c = Math.cos(rad(a)), s = Math.sin(rad(a)); return P.map((p) => [p[0] * c - p[1] * s, p[0] * s + p[1] * c, p[2] ?? 0]); };
/** One knot of the net as a list for yarns(). The twist is stretched a little, so it runs on from knot to knot. */
const tile = memo((close, open, turn) => { const [a, b] = mesh(close, open).map((p) => about(bend(p, 2), turn)), l = [a, b].map((p) => lay(p).at(-1)), long = (3 * (l[0] + l[1])) / Math.round((l[0] + l[1]) / (R * 3)); return [{ pts: a, turn: long, start: l[1] }, { pts: b, turn: long }]; });
/** A mesh that has nothing tied to it yet hangs down in a loop. */
const loop = memo((open, turn) => { const x = (MESH[1] / 2) * open, y = (MESH[0] / 4) * open, d = unit([x, -y]), half = [[-x, y, 0], ...leg([-x - d[0], y - d[1]], [-x, y, 0], [9, 0], [0, -1], 14)]; return about(bend([...half, ...half.slice(0, -1).reverse().map((p) => [p[0], -p[1], 0])], 2), turn); });
/** Notes down everything that is drawn for one knot, so that it can be printed at every crossing at once. At this size one soft shade does the work of two,
 *  points closer than three pixels are dropped, and an outline is a darker shape underneath. */
const few = (p, d) => { let q = p[0]; return p.filter((v, i) => { const keep = !i || i === p.length - 1 || Math.hypot(v[0] - q[0], v[1] - q[1]) > d; if (keep) q = v; return keep; }); };
const wider = (A, B, w) => { const m = A.length >> 1, o = B[B.length >> 1], n = A.map((_, i) => { const a = A[Math.max(0, i - 1)], b = A[Math.min(A.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }), k = (A[m][0] - o[0]) * n[m][0] + (A[m][1] - o[1]) * n[m][1] > 0 ? w : -w; return A.map((p, i) => [p[0] + n[i][0] * k, p[1] + n[i][1] * k]); };
const tape = (px, draw) => {
  const rings = (l) => (typeof l[0][0] === "number" ? [l] : l).map((p) => few(p, 2.8 * px)), ops = [], g = { px, env: { px, view: [-1e5, -1e5, 1e5, 1e5] }, ctx: { getTransform: () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 }) } };
  g.poly = (l, o) => { if (l.length && o.alpha !== 0.13) ops.push(["poly", rings(l), o.alpha === 0.17 ? { ...o, alpha: 0.25 } : o]); return g; };
  g.line = (l, o) => { if (!l.length || o.stroke.endsWith("0.129)")) return g; const r = rings(l); ops.push(r.length === 2 && o.width >= 1.6 ? ["poly", [[...wider(r[0], r[1], (o.width * px) / 2), ...wider(r[1], r[0], (o.width * px) / 2).reverse()]], { fill: o.stroke }] : ["line", r, { ...o, join: "bevel" }]); return g; };
  g.with = (_, fn) => { fn(); return g; }; draw(g); return ops;
};
const print = (g, ops, at) => { for (const [k, l, o] of ops) g[k](at.flatMap(([x, y]) => l.map((r) => r.map((p) => [p[0] + x, p[1] + y]))), o); };
const stamps = new Map(), stamp = (px, key, draw) => { const q = Math.round(Math.log2(px) * 6), k = key + "," + q; if (!stamps.has(k)) { if (stamps.size > 60) stamps.clear(); stamps.set(k, tape(2 ** (q / 6), draw)); } return stamps.get(k); };

export default {
  thumb: 0, strip: [1, 3, 6, 7],
  ask: "How can a thin rope hold on to a thick one?",
  opening: { tie: 3, pull: 0, roll: 0, red: 0, net: 0 },
  frame: [-190, -118, 380, 214], tall: [-112, -176, 230, 306],
  title: { set: { pull: 0.4 }, frame: [-190, -122, 380, 200], tall: [-78, -122, 154, 236], room: [0, 0.07, 1, 0.69], tallRoom: [0, 0.08, 1, 0.82] },
  beats: [
    { say: "A thick rope is stiff. All it has to do here is bend back on itself, like a hairpin.", at: "bl", set: { tie: 0 } },
    { say: "The thin rope does the turning. It comes up through the bend and goes around behind both legs.", at: "bl", set: { tie: 2 }, frame: [-130, -100, 260, 190], tall: [-78, -128, 154, 238] },
    { say: "Then it tucks under itself. That is a sheet bend.", at: "tr", set: {}, frame: [-120, -112, 240, 200], tall: [-76, -118, 150, 226] },
    { say: "On the back, one blue turn holds both legs together.", at: "tl", set: { roll: 180 }, frame: [-130, -92, 260, 200], tall: [-76, -116, 150, 226] },
    { say: "Pull, and the turn closes like a belt. The legs can't get apart.", at: "tl", set: { roll: 180, pull: 1 }, frame: [-96, -70, 192, 146], tall: [-52, -82, 116, 168] },
    { say: "The thin rope pins its own end, here in red. Pull harder and it pins harder.", at: "r", size: "l", set: { pull: 1, red: 1 }, frame: [-44, -76, 88, 84], tall: [-32, -62, 64, 92] },
    { say: "This fishing net is tied with the same knot at every crossing. The pull itself does the pinning, so a heavier catch makes it hold harder.", at: "bl", set: { pull: 1, net: 1 }, frame: [-512, -352, 1190, 580], tall: [-270, -500, 540, 720] },
  ],
  play: { say: "Lead the blue end through, then pull. If you pull too soon, it slides back out.", at: "bl", set: { tie: 1, pull: 0, net: 0 }, frame: [-150, -118, 330, 210], tall: [-78, -150, 218, 276] },
  handles: [
    { key: "tie", keys: ["tie", "pull"], ranges: [[0, 3], [0, 1]], min: 0, max: 3, label: ["Lead the blue end", "Let go of the pull"], from: 8, value: (s) => (s.tie < 0.9 ? "The blue end lies outside the bend" : s.tie < 1.9 ? "The blue end has come up through the bend" : s.tie < 2.7 ? "The blue end has gone around behind both legs" : "The blue end is tucked under its own rope"), at: (s) => { const V = pose(s); return spot(V.K.line, V.to).p; }, drag: (p, s) => lead(p, s) },
    { key: "pull", min: 0, max: 1, label: "Pull the blue rope", from: 8, value: (s) => (s.pull < 0.1 ? "No pull yet" : s.tie > 2.7 ? (s.pull > 0.7 ? "The knot is tight, and it holds" : "The blue turn closes around both legs") : "The blue rope slides back out of the bend"), at: (s, env) => { const V = pose(s), x = Math.max((env?.tall ? 88 : 118) + (env?.tall ? 34 : 46) * s.pull, spot(V.K.line, V.to).p[0] + 16), i = V.K.thin.findIndex((p) => p[0] < x); return [x, V.K.thin[Math.max(0, i)][1]]; } },
  ],
  draw(g, s, env) {
    const V = pose(s), turn = 90 * smooth(part(s.net, 0.04, 0.92));
    if (s.net > 0.12) net(g, env, V, step(turn, 1));
    if (V.w < 1) g.with({ rot: rad(turn) }, () => knot(g, env.look, s, V));
    if (s.net > 0.5) shuttle(g, env, V, turn);
  },
  notes: {
    answer: "The thick rope only bends back like a hairpin. The thin rope comes up through that bend, goes around behind both legs and tucks under itself. When you pull, the thin rope closes around the legs and presses its own end against the thick rope, so the harder the pull, the better it holds. But a slack knot can shake loose, and a much thicker rope needs a second turn.",
    meet: [["On a sailboat", "A sheet is the rope that sets the angle of a sail, and a bend is a knot that joins two ropes. The rope is named after the corner of the sail it pulls on."], ["At the loom", "Weavers mend a broken thread with it, because it makes a small knot. They call it the weaver's knot."], ["In fishing nets", "People were already tying nets with this knot in the Stone Age."]],
    number: ["1", "Its number in the Ashley Book of Knots, a sailor's catalog with more than 3,800 entries."],
    wrong: ["Once it is tied, it stays tied.", "It holds while something pulls. A slack sheet bend can shake loose, and if one rope is much thicker than the other, sailors take the thin one around twice."],
    about: { name: "Sheet bend", wiki: "https://en.wikipedia.org/wiki/Sheet_bend" }, see: ["textiles/bowline", "textiles/reef-knot", "mechanics/static-friction"],
  },
};
/** The numbers that the drawing and the grips share. Until the thin end is tucked, a pull slides it back out the way it came. */
const MARKS = [-2, 9, 33, 43];
function pose(s) {
  const held = phase(s.tie, 2.55, 2.85), pull = s.pull * held, w = step(smooth(part(s.net, 0, 0.45)), 500), open = step(1 + 3 * (1 - smooth(part(s.net, 0.2, 0.95))), 300), roll = step(180 * smooth(part(s.roll, 34, 128)), 4), K = ropes(step(pull * TIGHT, 60), step(1 - s.pull, 200), roll, w, open);
  const at = (t) => { const i = Math.min(2, Math.floor(t)), e = K.at(43) + END; return lerp(K.at(MARKS[i]), i === 2 ? e : K.at(MARKS[i + 1]), t - i); }, to = lerp(at(clamp(s.tie, 0, 3)), at(0), s.pull * (1 - held));
  return { K, held, pull, at, to, w, open, roll, grow: phase(s.net, 0, 0.08) };
}
/** Dragging the blue end: it follows the path it has to take. A pull that has not caught yet is let go. Once the knot is tight, the end is pinned. */
function lead(p, s) {
  const V = pose(s); if (V.pull > 0.12) return {};
  const W = pose({ ...s, pull: 0 }); let now = 0, near = 1e9; for (let t = 0; t <= 3; t += 0.03) { const d = Math.abs(W.at(t) - V.to); if (d < near) { near = d; now = t; } }
  let best = now, bd = 1e9; for (let t = Math.max(0, now - 0.42); t <= Math.min(3, now + 0.42); t += 0.012) { const q = spot(W.K.line, W.at(t)).p, d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < bd) { bd = d; best = t; } }
  return { tie: best, pull: 0 };
}

/** The knot between the two ropes. Seen flat, from the front or from the back, the order of the pieces is known. While it turns over, yarns() sorts them by depth. */
function knot(g, look, s, V) {
  const { K, w } = V, r = lerp(BIG, R, w), to = lerp(V.to, K.long, V.grow), stub = lerp(K.mid + STUB, K.thick.long, V.grow), tip = -Math.min(V.to, K.at(43) + END), back0 = V.roll > 90 ? 1.5 : 0, twist = tip + R * back0, red = mix(look.yarn, look.madder, smooth(part(s.red, 0.6, 1))), ends = V.grow < 0.5, h = spot(K.line, to);
  const path = (T, a, b, off = 0) => { const p = []; for (let t = a; ; t = Math.min(b, t + 2.4)) { const q = spot(T, t).p; p.push([q[0] + off * 0.55, q[1] + off * 0.85]); if (t >= b) return p; } }, fade = 1 - part(Math.min(V.roll, 180 - V.roll), 1, 7), over = (T, rr, a, b) => (b - a > 1 && fade > 0 ? [{ r: rr, pts: path(T, a, b), fade }] : []);
  for (const [t, a] of [[lerp(2.7, 2.3, w), lerp(0.09, 0.085, w)], [lerp(1.9, 2.3, w), lerp(0.14, 0.09, w)]]) g.line(path(K.thick, 0, stub, lerp(6, 16.4, w)), { stroke: look.shadow, thick: r * t, alpha: a, cap: "butt" }).line(path(K.line, 0, to, lerp(6, 16.4, w)), { stroke: look.shadow, thick: R * t, alpha: a, cap: "butt" });
  const thick = (a, b, cast) => { cable(g, look, K.thick, { r, color: look.wool, start: -K.mid - STUB + r * back0, from: a, to: Math.min(b, stub), cast }); if (b >= stub && ends) whip(g, look, spot(K.thick, stub), r, look.wool); };
  const piece = (a, b, more, cast) => { // the thin rope from a to b. more: how far it runs on under its neighbors, so that no join shows
    if (to > a) for (const [i, j, color] of [[a - more[0], Math.min(b, K.red) + (b > K.red ? 2 : more[1]), look.yarn], [Math.max(a - more[0], K.red), b + more[1], red]]) if (j > i && to > i) cable(g, look, K.line, { r: R, color, start: twist, from: i, to: Math.min(j, to), cast });
    if (to > a && to <= b && ends) whip(g, look, h, R, look.yarn);
  };
  const nub = (d) => { // where the thin rope goes over the edge of the bend you see its round side
    const { p, dir } = spot(K.line, K.up), a0 = Math.atan2(dir[1] * d, dir[0] * d), rim = (o) => range(41, (i) => spot(K.thick, K.mid - 60 + i * 3, o).p);
    g.with({ clip: range(33, (i) => [p[0] + R * Math.cos((i / 32) * TAU), p[1] + R * Math.sin((i / 32) * TAU)]) }, () => cable(g, look, K.line, { r: R, color: look.yarn, start: twist, from: K.up - 8, to: Math.min(to, K.up + 8), cast: [] }));
    g.with({ clip: [...rim(-r * 1.08), ...rim(r * 1.08).reverse()] }, () => g.arc(p, R, a0 - 1.5, a0 + 1.5, { stroke: mix(look.edge, look.yarn, 0.18), width: clamp((R / g.px) * 0.3, 1.6, 3) / 2 + 0.6, cap: "butt" }));
  };
  const legs = over(K.thick, r * 0.75, 0, stub), lead = over(K.line, R, 0, Math.min(to, K.up)), front = over(K.line, R, K.up, Math.min(to, K.top)), cross = over(K.line, R, K.swap + 6, Math.min(to, K.top)), back = over(K.line, R, K.top, Math.min(to, K.low)), tail = over(K.line, R, K.low, to), low = over(K.line, R * 0.7, K.low, Math.min(to, K.pass - 7)), inside = to > K.up + 3;
  const near = Math.min(V.roll, 180 - V.roll), flat = clamp((13 - near) / 6); // almost flat: the flat drawing takes over from the solid one while the two look the same
  if (flat < 1) tubes(g, look, V.roll, [{ T: K.thick, r, color: () => look.wool, start: -K.mid - STUB, to: stub, busy: [K.mid - 70, K.mid + 70], ends }, { T: K.line, r: R, color: (t) => (t < K.red ? look.yarn : red), start: tip, to, busy: [K.up - 45, K.long], ends }]);
  if (flat > 0) g.with({ alpha: flat }, () => { if (V.roll < 90) {
    piece(0, K.up, [0, 3], legs); piece(K.top, K.low, [3, 3], legs); thick(0, 1e9, [...front, ...tail]);
    if (inside) nub(-1); piece(K.up, K.swap, [0, 2], low); piece(K.low, 1e9, [5, 0], cross); piece(K.swap, K.top, [0, 5], []);
  } else {
    piece(K.swap, K.top, [2, 3], [...legs, ...tail]); piece(K.low, 1e9, [3, 0], [...legs, ...over(K.line, R, K.up, Math.min(to, K.swap - 6))]); piece(K.up, K.swap, [2, 0], legs); thick(0, 1e9, [...lead, ...back]);
    piece(K.top, K.low, [7, 7], []); piece(0, K.up, [0, 0], []); if (inside) nub(1);
  } });
}
/** The net hangs from the top of the page. Blue ties the newest row; the loops to its right still wait. turn is how far it has swung from the pull of the first knot. */
function net(g, env, V, turn) {
  const { look, view } = env, last = env.tall ? 0 : 1, dx = MESH[1] * V.open, dy = MESH[0] * V.open, corners = about([[view[0], view[1]], [view[2], view[1]], [view[2], view[3]], [view[0], view[3]]], -turn), X = corners.map((p) => p[0]), Y = corners.map((p) => p[1]), lots = { wool: [], blue: [], loops: [], fresh: [] };
  for (let q = Math.floor(Math.min(...X) / dx) - 1; q <= 1; q++) for (let i = Math.floor(-Math.max(...Y) / dy) - 2; i <= Math.ceil(-Math.min(...Y) / dy) + 1; i++) {
    const at = [q * dx, -(i + (q & 1 ? 0.5 : 0)) * dy]; if (at[0] > Math.max(...X) + dx * 0.7 || at[0] < Math.min(...X) - dx * 0.7 || at[1] < Math.min(...Y) - dy * 0.35 || at[1] > Math.max(...Y) + dy * 0.35) continue;
    const lot = q === 1 ? (i < last ? "fresh" : null) : q === 0 ? (i > last ? "loops" : i || V.w >= 1 ? "blue" : null) : "wool"; if (lot) lots[lot].push(about([at], turn)[0]);
  }
  const T = tile(1, V.open, turn), L = loop(V.open, turn), key = [V.open, turn], few = (P) => P.filter((_, i) => i % 5 === 0 || i === P.length - 1), off = (l, P) => { const Q = P.map(few); return l.flatMap((at) => Q.map((pts) => pts.map((p) => [p[0] + at[0] + 9, p[1] + at[1] + 14]))); };
  g.line([...off([...lots.wool, ...lots.blue], T.map((y) => y.pts)), ...off([...lots.loops, ...lots.fresh], [L])], { stroke: look.shadow, thick: R * 2.3, alpha: 0.17, cap: "butt", join: "bevel" });
  for (const [lot, color] of [["loops", look.wool], ["fresh", look.yarn]]) if (lots[lot].length) print(g, stamp(g.px, [lot, ...key], (t) => yarn(t, look, L, { color })), lots[lot]);
  for (const [lot, color] of [["wool", look.wool], ["blue", look.yarn]]) if (lots[lot].length) print(g, stamp(g.px, [lot, ...key], (t) => { T[0].color = look.wool; T[1].color = color; yarns(t, look, T); }), lots[lot]);
}
/** The netting needle: a flat wooden blade that carries the twine. It hangs from the last knot tied. */
function shuttle(g, env, V, turn) {
  const { look } = env, last = env.tall ? 0 : 1, from = about([[(MESH[1] / 2) * V.open, -(last * MESH[0] + MESH[0] / 4) * V.open]], turn)[0], d = unit([MESH[0] / 2, MESH[1]]), heel = [from[0] + 92, from[1] + 78], rot = env.tall ? 0.5 : 0.16, c = Math.cos(rot), n = Math.sin(rot), at = (u, v) => [heel[0] + u * c - v * n, heel[1] + u * n + v * c];
  const W = 25, L = 330, round = (cu, cv, r, a, b, k = 9) => range(k, (i) => { const t = lerp(a, b, i / (k - 1)); return [cu + r * Math.cos(t), cv + r * Math.sin(t)]; });
  const nose = (w, u0, u1, k = 13) => range(k, (i) => { const t = i / (k - 1); return [lerp(u0, u1, Math.sin((t * Math.PI) / 2)), -w * Math.cos((t * Math.PI) / 2) ** 0.8]; }), blade = [...round(8, -W + 8, 8, Math.PI, Math.PI * 1.5, 5), ...nose(W, 215, L), ...nose(W, 215, L).reverse().map(([u, v]) => [u, -v]), ...round(8, W - 8, 8, Math.PI / 2, Math.PI, 5), ...round(24, 0, 9, Math.PI / 2, -Math.PI / 2, 9).map(([u, v]) => [24 + (u - 24), v])];
  const hole = [...nose(15, 236, 296), ...nose(15, 236, 296).reverse().map(([u, v]) => [u, -v]), [172, 15], [168, 9], [166, 4.5], [246, 3.2], [254, 0], [246, -3.2], [166, -4.5], [168, -9], [172, -15]], put = (l) => l.map(([u, v]) => at(u, v));
  const lead = bend([[...from, 0], [from[0] + d[0] * 30, from[1] + d[1] * 34, 0], [heel[0] - 30, heel[1] - 6, 0], [...at(8, 5), 0], [...at(40, 9), 0]], 8);
  g.with({ at: [9, 15] }, () => g.poly(put(blade), { fill: look.shadow, alpha: 0.2 }).line(lead, { stroke: look.shadow, thick: R * 2.3, alpha: 0.17, cap: "butt" }));
  g.poly([put(blade), put(hole)], { fill: g.linear(at(0, -W), at(0, W), [[0, shade(look.wood, 0.34)], [0.4, look.wood], [1, dusk(look, look.wood, 0.34)]]), stroke: look.edge, width: 1.3, rule: "evenodd" });
  g.with({ clip: [put(blade), put(hole)], rule: "evenodd" }, () => g.line(range(9, (i) => range(24, (k) => at(k * 15, -W + 3 + i * 5.8 + 1.8 * Math.sin(k * 0.5 + i * 2.1) + (i - 4) * Math.max(0, k - 14) * -0.3))), { stroke: dusk(look, look.wood, 0.55), width: 0.9, alpha: 0.5 }).line(put(blade.map(([u, v]) => [u + 1.5, v * 0.93 + 1.2])), { stroke: shade(look.wood, 0.5), width: 1.2, alpha: 0.5 }));
  for (const [i, v] of [-13.5, 13.5, -4.5, 5].entries()) yarn(g, look, [[...at(13, v * 0.55), 0], [...at(40, v), 0], [...at(140, v), 0], [...at(186, v * 0.7), 0]], { color: look.yarn, start: i * 7, r: 5 });
  yarn(g, look, lead, { color: look.yarn });
}

// ---- Rope drawn like the shared yarn, but finely enough for a close look at a tight bend.
function fine(pts, h) {
  const run = lay(pts, 1), long = run.at(-1), n = Math.ceil(long / h), P = [], d = long / n; let k = 1;
  for (let i = 0; i <= n; i++) { const s = d * i; while (k < pts.length - 1 && run[k] < s) k++; const u = (s - run[k - 1]) / (run[k] - run[k - 1] || 1); P.push([0, 1, 2].map((j) => lerp(pts[k - 1][j], pts[k][j], u))); }
  const e = Math.round(4 / h), D = P.map((_, i) => { const a = P[Math.max(0, i - e)], b = P[Math.min(n, i + e)], v = [0, 1, 2].map((j) => b[j] - a[j]), l = Math.hypot(...v) || 1; return v.map((x) => x / l); }), N = D.map((t) => { const l = Math.hypot(t[0], t[1]) || 1; return [-t[1] / l, t[0] / l]; });
  const W = N.map((m, i) => { const a = N[Math.max(0, i - 1)], b = N[Math.min(n, i + 1)]; return ((b[0] - a[0]) * m[1] - (b[1] - a[1]) * m[0]) / (2 * d) / Math.max(0.05, Math.hypot(D[i][0], D[i][1])); }); return { P, D, N, W, h: d, n, long };
}
const hue = (look, c, z) => { const k = (clamp(z, -1.4, 1.4) + 1) * 0.15 - 0.24; return k < 0 ? dusk(look, c, -k) : shade(c, k); }; // what is nearer is lighter
const spot = (T, s, off = 0) => { const f = clamp(s / T.h, 0, T.n), i = Math.min(T.n - 1, Math.floor(f)), u = f - i, m = (a, j) => lerp(a[i][j], a[i + 1][j], u), nx = m(T.N, 0), ny = m(T.N, 1); return { p: [m(T.P, 0) + nx * off, m(T.P, 1) + ny * off], dir: [ny, -nx], z: m(T.P, 2) }; };
function cable(g, look, T, { r, color, start, from, to, cast }) {
  const v = g.env.view, q = r / g.px, ds = clamp(g.px * 6, 0.5, 1.7), turn = r * 9, sp = turn / 3, half = turn / 2, sh = -(((start % sp) + sp) % sp), e = r * 6, seen = (s) => { const { p } = spot(T, clamp(s, from, to)); return p[0] > v[0] - e && p[0] < v[2] + e && p[1] > v[1] - e && p[1] < v[3] + e; };
  let a = from, b = to; if (Math.abs(g.ctx.getTransform().b) < 1e-9) { while (a < b && !seen(a)) a += r; while (b > a && !seen(b)) b -= r; a = Math.max(from, a - r); b = Math.min(to, b + r); } if (b - a < 1) return;
  const at = (s, o) => { const t = clamp(s, a, b); return 1 + o * T.W[Math.round(clamp(t / T.h, 0, T.n))] < 0.04 ? null : spot(T, t, o).p; }, real = (l) => l.filter(Boolean), // nothing where the inside of a tight bend folds back
     facing = (s) => { const n = spot(T, s).dir; return -n[1] * -0.5 + n[0] * -0.866; }, tone = (z) => hue(look, color, z / r);
  const wave = (k, f, p0, p1, w, n = 18) => { const o = (k + f) * sp + sh, lo = clamp(((a - o) * TAU) / turn, p0, p1), hi = clamp(((b - o) * TAU) / turn, p0, p1); if (hi - lo < 0.02) return null; const l = real(range(n + 1, (j) => { const t = lerp(lo, hi, j / n); return at(o + (turn * t) / TAU, -r * w * Math.cos(t)); })); return l.length > 1 ? l : null; };
  const bulge = (f) => 0.95 + 0.15 * Math.sin(Math.PI * f), side = (sd, get) => { const p = []; for (let s = a; ; s = Math.min(b, s + ds)) { const f = (((s - sh - (sd > 0 ? half : 0)) / sp) % 1 + 1) % 1; p.push(get(s, sd * r * bulge(f))); if (s >= b) return real(p); } }, rims = [side(-1, at), side(1, at)], flat = (s, o) => { const w = T.W[Math.round(clamp(s / T.h, 0, T.n))]; return spot(T, s, 1 + o * w < 0.06 ? -0.94 / w : o).p; }, body = [...side(-1, flat), ...side(1, flat).reverse()];
  g.line(rims, { stroke: mix(look.edge, color, 0.18), width: clamp(q * 0.3, 1.6, 3), cap: "butt" }).poly(body, { fill: tone(spot(T, (a + b) / 2).z) });
  const seams = [], shine = [], hair = [], lit = [], close = clamp((q - 27) / 6), k0 = Math.floor((a - sh - half) / sp) - 1, k1 = Math.ceil((b - sh) / sp);
  g.with({ clip: body }, () => {
    for (let k = k0; k <= k1; k++) {
      const o = k * sp + sh; if (o + sp + half < a || o > b) continue; const z = spot(T, o + sp / 2 + half / 2).z, ring = real([...range(19, (j) => { const t = (Math.PI * j) / 18; return at(o + (turn * t) / TAU, -r * 1.12 * Math.cos(t)); }), ...range(19, (j) => { const t = Math.PI * (1 - j / 18); return at(o + sp + (turn * t) / TAU, -r * 1.12 * Math.cos(t)); })]); g.poly(ring, { fill: tone(z) });
      const c0 = Math.acos(clamp(-facing(o + sp / 2 + half / 2) * 0.42, -1, 1)); for (const [l, w] of [[seams, wave(k, 0, 0.1, Math.PI - 0.1, 0.97)], [shine, wave(k, 0.5, c0 - 0.62, c0 + 0.62, 0.96, 10)]]) if (w) l.push(w);
      if (close > 0) for (const f of [0.17, 0.33, 0.67, 0.83]) { const j = hash(k * 7 + f * 100, 3), w = wave(k, f, 0.25 + j * 0.5, 2.5 + j * 0.5, 0.97, 14); if (w) (f < 0.5 ? lit : hair).push(w); }
    }
    if (hair.length) g.line(hair, { stroke: dusk(look, color, 0.42), thick: r * 0.045, alpha: 0.5 * close }).line(lit, { stroke: shade(color, 0.4), thick: r * 0.05, alpha: 0.5 * close });
    for (const [w, al] of q > 28 ? [[1, 0.07], [0.8, 0.07], [0.6, 0.08], [0.4, 0.09]] : [[0.95, 0.13], [0.5, 0.17]]) for (const sd of [-1, 1]) { const p = [], m = []; for (let s = a; ; s = Math.min(b, s + ds * 2)) { const d = Math.max(0, -sd * facing(s)); p.push(at(s, sd * r * 1.14)); m.push(at(s, sd * r * (1.02 - w * d))); if (s >= b) break; } g.poly(real([...p, ...m.reverse()]), { fill: look.shadow, alpha: al }); }
    g.line(seams, { stroke: dusk(look, color, 0.66), thick: Math.max(r * 0.09, g.px * 0.8), alpha: 0.9 }).line(shine, { stroke: shade(color, 0.55), thick: r * 0.2, alpha: 0.62 });
    for (const [w, al] of [[1.7, 0.1], [1.1, 0.13], [0.5, 0.18]]) for (const c of cast) g.line(c.pts, { stroke: alpha(look.shadow, al * c.fade), thick: 2 * c.r + R * w }); // the shade of whatever lies on top
  });
  if (close > 0) { const f = []; for (let k = Math.floor(a / (r * 0.8)); k * r * 0.8 < b; k++) { const s = k * r * 0.8, d = spread(k, 5) > 0 ? 1 : -1, l = r * (0.18 + hash(k, 6) ** 2 * 0.6), w = spread(k, 8) * r; const o = [at(s, d * r * 0.9), at(s + w * 0.6 + l * 0.5, d * (r + l * 0.35)), at(s + w + l, d * (r + l * (0.1 + 0.5 * hash(k, 9))))]; if (s >= a && o.every(Boolean)) f.push(bend(o, 5)); } g.line(f, { stroke: shade(color, 0.12), thick: r * 0.022, alpha: 0.6 * close }); }
}
/** Ropes part way through a turn, when some of the rope points at the reader. They are real tubes here, cut in slices and painted from the farthest to the nearest, and the plies stay fixed to the rope. */
function tubes(g, look, roll, list) {
  const bits = [], up = [0, -Math.sin(rad(roll)), Math.cos(rad(roll))], v = g.env.view;
  for (const { T, r, color, start, to, busy, ends } of list) {
    const q = r / g.px, turn = r * 9, sp = turn / 3, sh = -(((start % sp) + sp) % sp), close = clamp((q - 27) / 6), stop = ends ? to + r * 0.6 : to, bound = ends ? to - r * 1.5 : 1e9, line = clamp(q * 0.3, 1.6, 3);
    const station = (s) => { // where the rope is at s, which way it runs, and how far its plies have rolled away from the reader
      const f = clamp(s / T.h, 0, T.n), i = Math.min(T.n - 1, Math.floor(f)), u = f - i, m = (a) => [0, 1, 2].map((j) => lerp(a[i][j], a[i + 1][j], u)), d = m(T.D), p = m(T.P), over = Math.max(0, s - T.long); if (over) d.forEach((x, j) => { p[j] += x * over; });
      const l = Math.hypot(d[0], d[1] + 0.02), n = [-(d[1] + 0.02) / l, d[0] / l], w = [-d[2] * n[1], d[2] * n[0], l], c = up[1] * d[2] - up[2] * d[1], e = up[2] * d[0], h = -up[1] * d[0], b = Math.atan2(c * w[0] + e * w[1] + h * w[2], c * n[0] + e * n[1]);
      return { s, p, n, w, b, z: p[2] };
    };
    const stops = []; for (let s = 0; s < stop; ) { stops.push(s); s += s > busy[0] && s < busy[1] ? r * 0.45 : r * 1.1; } stops.push(stop); if (ends) stops.push(...range(6, (i) => lerp(bound, to + r * 0.25, i / 5))); stops.sort((a, b) => a - b);
    const S = []; for (const s of stops) { const b = station(s), a = S.at(-1); if (a && s - a.s < 1e-6) continue; if (a) { const k = Math.ceil(Math.acos(clamp(a.n[0] * b.n[0] + a.n[1] * b.n[1], -1, 1)) / 0.2); for (let i = 1; i < k; i++) S.push(station(lerp(a.s, s, i / k))); } S.push(b); }
    const rad3 = (a) => (a.s > to + r * 0.26 ? r * 0.86 : a.s > bound - 0.01 ? r * 1.06 : r), at = (a, t, k = 1) => { const c = -Math.cos(t) * k, e = Math.sin(t) * k, m = rad3(a); return [a.p[0] + m * (c * a.n[0] + e * a.w[0]), a.p[1] + m * (c * a.n[1] + e * a.w[1])]; };
    const lump = (a, sd) => (a.s > bound - 0.01 ? 1 : 0.95 + 0.15 * Math.sin(Math.PI * ((((((a.s - sh - (sd > 0 ? turn / 2 : 0)) / sp - (a.b * 3) / TAU) % 1) + 1) % 1)))), side = (a, sd) => at(a, sd > 0 ? Math.PI : 0, lump(a, sd));
    for (let i = 1; i < S.length; i++) {
      const a = S[i - 1], b = S[i], [px, py] = a.p, e = r * 3 + (b.s - a.s); if (px < v[0] - e || px > v[2] + e || py < v[1] - e || py > v[3] + e) continue;
      bits.push({ z: (a.z + b.z) / 2 + (r === R ? 0.01 : 0), draw() {
        const wrap = a.s > bound - 0.02 && a.s < to + r * 0.24, c = wrap ? look.ochre : color(a.s), k = g.px * 0.7, t = [b.n[1], -b.n[0]], ahead = (p, m) => [p[0] + t[0] * k * m, p[1] + t[1] * k * m], L = [ahead(side(a, -1), -1), ahead(side(b, -1), 1)], M = [ahead(side(a, 1), -1), ahead(side(b, 1), 1)], lit = -(a.n[0] + b.n[0]) * 0.25 - (a.n[1] + b.n[1]) * 0.433; // lit: how much the first side faces the light, times -1
        g.line([L, M], { stroke: mix(look.edge, c, 0.18), width: line, cap: "round" }).poly([...L, M[1], M[0]], { fill: wrap ? c : hue(look, c, (a.z + b.z) / 2 / r) });
        for (const [w, al] of q > 28 ? [[1, 0.07], [0.8, 0.07], [0.6, 0.08], [0.4, 0.09]] : [[0.95, 0.13], [0.5, 0.17]]) { const sd = lit > 0 ? -1 : 1, d = Math.abs(lit), cut = (m) => { const o = sd * (1.02 - w * d) * rad3(m); return [m.p[0] + m.n[0] * o, m.p[1] + m.n[1] * o]; }, E = sd < 0 ? L : M; g.poly([E[0], E[1], ahead(cut(b), 1), ahead(cut(a), -1)], { fill: look.shadow, alpha: al * (wrap ? 1.6 : 1) }); }
        if (wrap) { g.line([[0, a], [0.5, station((a.s + b.s) / 2)]].map(([, m]) => range(9, (j) => at(m, (j / 8) * Math.PI))), { stroke: dusk(look, look.ochre, 0.8), width: 0.8, alpha: 0.8 }); return; } if (a.s >= to + r * 0.24) return;
        const turnAt = (m, f) => ((m.s - sh) / turn) * TAU - m.b - f * (TAU / 3), seg = (f, lo, hi) => { const out = []; for (let j = 0; j < 3; j++) { const A = turnAt(a, f + j), B0 = turnAt(b, f + j), B = A + ((((B0 - A + Math.PI) % TAU) + TAU) % TAU) - Math.PI; for (const o of [0, 1, -1]) { const l = [A, B].map((x) => x - (Math.floor(A / TAU) + o) * TAU); if (Math.max(...l) <= lo || Math.min(...l) >= hi || Math.abs(l[1] - l[0]) < 1e-6) continue; const [x, y] = l.map((x) => clamp(x, lo, hi)), way = (x) => { const u = (x - l[0]) / (l[1] - l[0]); return { p: [0, 1].map((h) => lerp(a.p[h], b.p[h], u)), n: [0, 1].map((h) => lerp(a.n[h], b.n[h], u)), w: [0, 1].map((h) => lerp(a.w[h], b.w[h], u)), s: a.s }; }; out.push(range(4, (h) => { const g0 = lerp(x, y, h / 3); return at(way(g0), g0, 0.97); })); } } return out; };
        const face = Math.acos(clamp(lit * 0.84, -1, 1)); if (close > 0) g.line([0.67, 0.83].flatMap((f) => seg(f, 0.4, 2.7)), { stroke: dusk(look, c, 0.42), thick: r * 0.045, alpha: 0.5 * close }).line([0.17, 0.33].flatMap((f) => seg(f, 0.4, 2.7)), { stroke: shade(c, 0.4), thick: r * 0.05, alpha: 0.5 * close });
        g.line(seg(0, 0.1, Math.PI - 0.1), { stroke: dusk(look, c, 0.66), thick: Math.max(r * 0.09, g.px * 0.8), alpha: 0.9 }).line(seg(0.5, face - 0.62, face + 0.62), { stroke: shade(c, 0.55), thick: r * 0.2, alpha: 0.62 });
      } });
    }
    const tip = station(stop); if (ends && tip.w[2] < 0.995 && T.D.at(-1)[2] > 0) bits.push({ z: tip.z + r, draw: () => g.poly(range(24, (i) => { const t = (i / 24) * TAU; return at(tip, t); }), { fill: shade(color(to), 0.12), stroke: look.edge, width: 1.1 }) });
  }
  bits.sort((a, b) => a.z - b.z).forEach((x) => x.draw());
}
/** The end of a rope, bound with thread so it can't untwist. */
function whip(g, look, { p, dir }, r, color) {
  const n = [-dir[1], dir[0]], at = (u, v) => [p[0] + (dir[0] * u + n[0] * v) * r, p[1] + (dir[1] * u + n[1] * v) * r], w = 1.06, lit = n[0] * -0.5 + n[1] * -0.87 > 0;
  g.poly([at(0.16, -w * 0.9), at(0.56, -w * 0.72), at(0.66, 0), at(0.56, w * 0.72), at(0.16, w * 0.9)], { fill: shade(color, 0.1), stroke: look.edge, width: 1.1 });
  g.poly([at(-1.5, -w), at(0.25, -w), at(0.25, w), at(-1.5, w)], { fill: g.linear(at(0, -w), at(0, w), lit ? [[0, dusk(look, look.ochre, 0.4)], [0.7, look.ochre], [1, shade(look.ochre, 0.3)]] : [[0, shade(look.ochre, 0.3)], [0.3, look.ochre], [1, dusk(look, look.ochre, 0.4)]]), stroke: look.edge, width: 1.1 });
  const k = r > 9 ? 8 : 5; g.line(range(k, (i) => [at(-1.32 + (i * 1.45) / k, -w), at(-1.26 + (i * 1.45) / k, w)]), { stroke: dusk(look, look.ochre, 0.8), width: 0.8, alpha: 0.8 });
}
