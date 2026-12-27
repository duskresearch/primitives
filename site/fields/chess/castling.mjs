// Castling: a king and a rook share one move. The rook's leap leaves its earlier places behind, like a photograph taken with a flashing light.
// One set of pieces plays every scene. Which squares Black attacks, and whether the king may castle, is worked out by the rules in parts.mjs.
import { clamp, dist, lerp, part, phase, range, smooth } from "../../engine/math.mjs";
import { alpha } from "../../engine/color.mjs";
import { at, beside, board, controlled, controls, fileRank, flat, piece, pieces, rim, square, table, trail } from "./parts.mjs";

/** Where every other piece stands: at first, when three black lines reach the king's way, and when the middle is open. null: taken off for the last screen. */
const CAST = [
  ["B", "c4", "b3", "e2", null], ["N", "b5", "f3", "f3", null], ["P", "a2", "a2", "a2", null], ["P", "b2", "b2", "b2", null], ["P", "c2", "c2", "c2", null], ["P", "f2", "f4", "f2", null], ["P", "g2", "g2", "g2", null], ["P", "h2", "h2", "h2", null],
  ["r", "a8", "a8", "d8", null], ["b", "c8", "a6", "b7", null], ["b", "f8", "c5", "f8", null], ["p", "a7", "a7", "a7", null], ["p", "b6", "b6", "b6", null], ["p", "c7", "c7", "c7", null],
  ["r", "d8", "e8", "e8", "rook"], ["k", "g8", "g8", "g8", "g8"], ["p", "f7", "f7", "f7", "f7"], ["p", "g7", "g7", "g7", "g7"], ["p", "h7", "h7", "h7", "h7"],
];
const HOME = { e1: "K", a1: "R", h1: "R" }, scene = (n) => ({ ...HOME, ...Object.fromEntries(CAST.filter((c) => c[n] && c[n] !== "rook").map((c) => [c[n], c[0]])) });
const FIRE = scene(2), OPEN = scene(3), LAST = scene(4), ROW = 4; // ROW: the black rook slides along row 5
/** The squares a piece attacks from its own square down to `to`, nearest first. */
const line = (pos, from, to) => { const [f, r] = fileRank(from), [a, b] = fileRank(to), x = Math.sign(a - f), y = Math.sign(b - r); return controls(pos, from).filter((q) => { const [c, d] = fileRank(q), n = Math.max(Math.abs(c - f), Math.abs(d - r)); return c === f + x * n && d === r + y * n; }); };
const AIM = [["e8", "e1", 0.42], ["a6", "f1", 0.5], ["c5", "g1", 0.6]].map(([a, b, t]) => [line(FIRE, a, b), t]), DOWN = ["d8", "e8"].map((q) => line(OPEN, q, q[0] + "1"));
/** The squares the king touches when he castles right or left, and the first of them that Black attacks from each place of the rook (or null). */
const WAY = { right: ["e1", "f1", "g1"], left: ["e1", "d1", "c1"] }, stop = (way) => range(8, (f) => { const n = controlled({ ...LAST, [square(f, ROW)]: "r" }, "black"); return way.find((q) => q in n) ?? null; }), STOP = { right: stop(WAY.right), left: stop(WAY.left) };
/** How far castling is allowed, 0 to 1, while the black rook slides from one square to the next. */
const free = (side, file) => { const i = clamp(Math.floor(file), 0, 6), k = (n) => (STOP[side][n] ? 0 : 1); return lerp(k(i), k(i + 1), smooth(part(file - i, 0.25, 0.75))); };

// ---- The move. c goes 0 to 1: first the king slides, then the rook leaps over him
const slid = (c) => smooth(part(c, 0, 0.45)), leapt = (c) => smooth(part(c, 0.4, 1));
const arc = (from, to, high, u) => { const p = at([lerp(from, to, u), 0]); return [p[0], p[1], high * Math.sin(Math.PI * clamp(u)) ** 0.85]; };
const right = (u) => arc(7, 5, 130, u), left = (u) => arc(0, 3, 162, u);
/** Turns an even walk along the arc, 0 to 1, into u, so that the flashes stand equally far apart. */
const EVEN = (() => { const n = 240, L = [0]; for (let i = 1; i <= n; i++) L.push(L[i - 1] + dist(right(i / n).slice(0, 3).filter((_, k) => k !== 1), right((i - 1) / n).filter((_, k) => k !== 1))); return (t) => { const want = clamp(t) * L[n], i = clamp(L.findIndex((v) => v >= want), 1, n); return (i - 1 + (want - L[i - 1]) / (L[i] - L[i - 1])) / n; }; })();
/** How much he has castled to each side. By hand he does it only where the rules allow, and goes home when the black rook takes that away. */
const done = (s) => ({ r: Math.max(s.go, clamp(s.way) * free("right", s.file)), l: clamp(-s.way) * free("left", s.file) });
/** A forbidden try: he starts out, meets the attacked square and turns back. In check he can't even start. */
function tried(s, env) {
  if (!env.hands) return 0;
  let x = 0; for (const [side, k] of [["right", 1], ["left", -1]]) {
    const t = env.since[side] ?? Infinity, q = STOP[side][Math.round(s.file)]; if (!q || !(t < 1.3)) continue;
    const n = WAY[side].indexOf(q); x += k * (n ? (n - 0.6) * phase(t, 0, 0.45) * (1 - phase(t, 0.65, 1.3)) : 0.07 * Math.sin(t * 24) * (1 - part(t, 0, 0.6)));
  } return x;
}
const steps = (s) => part(s.out, 0.5, 1), kingAt = (s, env) => { const d = done(s); return at([4 + 2 * slid(d.r) - 2 * slid(d.l) + tried(s, env), Math.sin(Math.PI * smooth(steps(s)))]); };

/** Every other piece in its place for now. They set off one after another. */
function others(s, tall) {
  const n = { white: 0, black: 0 }, home = phase(s.fill, 0.5, 1);
  return CAST.map(([p, a, b, c, d], i) => {
    const late = (v, k = 0.4) => smooth(clamp((v * (1 + k) - (k * (i % 7)) / 6))), go = (A, B, t, lift = 0) => (t <= 0 ? A : t >= 1 ? B : [lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t) + lift * Math.sin(Math.PI * t)]);
    let q = at(a); if (i === 0) q = go(q, at("f1"), home); if (i === 1) q = home < 0.5 ? go(q, at("f3"), smooth(2 * home), 90) : go(at("f3"), at("g1"), smooth(2 * home - 1), 90); // a knight gets there in two leaps
    q = go(q, at(b), smooth(part(s.fire, 0, 0.4)), i === 1 ? 80 : 0); q = go(q, at(c), smooth(part(s.mid, 0.12, 0.55)), p < "a" ? 80 : 0); // white pieces are lifted into a new position
    const side = p < "a" ? "white" : "black", end = d === "rook" ? at([s.file, ROW]) : d ? at(d) : beside(n[side]++, side), spot = d ? end : [(tall ? -120 : 16) - Math.abs(end[0]), end[1], end[2]]; // everything taken off stands on the left, on a phone out of sight
    return { p, at: go(q, spot, late(s.hand), d === "rook" || !d ? 95 : 0) };
  });
}
/** The colored squares: teal where Black attacks, red where he may go and where his rook looks once it is out. */
function tiles(s) {
  const teal = {}, red = {}, put = (o, q, v) => (o[q] = Math.max(o[q] ?? 0, clamp(v))), d = done(s);
  AIM.forEach(([list, t], i) => list.forEach((q, k) => put(teal, q, phase(s.fire, t + 0.035 * k, t + 0.1 + 0.035 * k) * (1 - phase(s.mid, 0.02 + 0.025 * (list.length - k), 0.12 + 0.025 * (list.length - k))))));
  DOWN.forEach((list, i) => list.forEach((q, k) => put(teal, q, phase(s.mid, 0.52 + 0.04 * k, 0.68 + 0.04 * k) * (1 - phase(s.hand, 0, 0.3)))));
  if (s.hand > 0.6) { const f = Math.floor(s.file + 1e-6), a = Math.max(0, s.file - f); for (const [n, w] of [[f, 1 - a], [f + 1, a]]) if (w > 1e-3) for (const q of controls({ ...LAST, [square(n, ROW)]: "r" }, square(n, ROW))) teal[q] = (teal[q] ?? 0) + w * phase(s.hand, 0.75, 1); }
  put(red, "g1", s.red * (1 - phase(s.go, 0, 0.4))); put(red, "f1", s.chart * 1.6 - 0.6);
  ["e1", "d1", "c1", "b1"].forEach((q, k) => put(red, q, s.mid * phase(s.go, 0.8 + 0.03 * k, 0.9 + 0.03 * k) * (1 - s.hand)));
  const open = phase(s.hand, 0.8, 1) * (1 - Math.max(slid(d.r), slid(d.l))); if (open > 0.01) { put(red, "g1", open * free("right", s.file)); put(red, "c1", open * free("left", s.file)); }
  return { teal, red };
}
const view = (g, look, s, env) => { const k = env.tall ? 1 : 0; return table(g, look, { yaw: s.yaw + k * s.ty, pitch: s.pitch + k * s.tp, focus: [s.fx, s.fy, s.fz] }); };
/** The five turns it takes on foot, numbered like the steps of a dance: from, to, whose, where on the arrow the number sits. */
const DANCE = [[[4, 0.5], [4, 1.42], "ink", 0.46], [[6.62, -0.03], [4.4, -0.03], "brass", 0.24], [[4.2, 1.02], [5.04, 0.34], "ink", 0.42], [[5.1, 0.28], [6.02, 0.28], "ink", 0.36], [[4.4, -0.34], [5.12, -0.34], "brass", 0.26]];
const row1 = -210, castles = (f) => { const r = !STOP.right[f], l = !STOP.left[f]; return r && l ? "The king may castle to either side" : r ? "The king may castle to the right only" : l ? "The king may castle to the left only" : "The king is in check and can't castle"; };
const says = (side) => (s) => { const f = Math.round(s.file), q = STOP[side][f]; return !q ? `The king moves two squares to the ${side}, and the rook jumps over him` : q === "e1" ? "The king is in check, so he stays" : `The king turns back, because Black attacks ${q}`; };

export default {
  ask: "When do two chess pieces get to move at once?",
  opening: { yaw: -14, pitch: 13, ty: 0, tp: 0, fx: 150, fy: row1, fz: 70, lx: 130, ly: -180, lr: 235, lk: 1, tl: 1, go: 0, expo: 1, red: 0, ring: 0, chart: 0, fill: 0, out: 0, step: 0, fire: 0, track: 0, mid: 0, hand: 0, file: 3, way: 0 },
  frame: [-150, -127, 250, 206], tall: [-98, -150, 184, 290],
  title: { at: "tl", set: { go: 0.7, lx: 122, ly: -236, lr: 150 }, frame: [-148, -124, 246, 224], room: [0.27, 0.02, 1, 1], tall: [-88, -150, 168, 282], tallRoom: [0, 0.2, 1, 1] },
  beats: [
    { say: "A king and a rook wait at home. Neither has moved yet, and nothing stands between them.", at: "bl", set: { yaw: -26, pitch: 31, fx: 120, fy: -190, fz: 20, lx: 145, lr: 194, tp: 20, tl: 1.25, red: 1, ring: 1 }, frame: [-180, -112, 360, 222], tall: [-110, -228, 222, 340] },
    { say: "The king slides two squares toward the rook, and the rook jumps over him to the square he crossed. That is castling, and it counts as one move.", at: "r", set: { yaw: 17, pitch: 20, fx: 120, fz: 75, go: 1, lx: 122, ly: -236, lr: 165, ty: 15, tp: 10 }, frame: [-135, -126, 265, 214], tall: [-94, -196, 186, 292] },
    { say: "One at a time, they would need five turns.", at: "l", size: "l", room: [0.375, 0, 1, 1], set: { yaw: -4, pitch: 72, fx: 120, fy: -180, fz: 0, lx: 148, ly: -165, lr: 172, tl: 1.3, red: 1, chart: 1 }, frame: [-126, -110, 270, 205], tall: [-126, -292, 252, 392] },
    { say: "Early in a game, a bishop and a knight still stand between them. Both have to leave first.", at: "tl", set: { yaw: 38, pitch: 17, fx: 120, fy: -205, fz: 46, tp: 24, tl: 1.4, expo: 0, fill: 1, ring: 1 }, frame: [-128, -92, 256, 160], tall: [-90, -190, 180, 290] },
    { say: "The king and that rook must never have moved. A king who steps out and comes back can't castle for the rest of the game.", at: "br", set: { yaw: 62, pitch: 32, fx: 60, fy: -170, fz: 30, lx: 165, ly: -170, lr: 200, tp: 8, expo: 0, out: 1, step: 1, ring: 1 }, frame: [-120, -95, 250, 175], tall: [-82, -192, 204, 304] },
    { say: "A king may never step onto a square Black attacks. Here three lines reach his way: where he stands, where he crosses and where he lands. Any one of them is enough to stop him.", at: "l", room: [0.312, 0.035, 0.994, 0.985], set: { yaw: 12, pitch: 57, fx: 0, fy: 0, fz: 0, tp: 18, lx: 0, ly: 0, lr: 520, lk: 0.9, expo: 0, out: 1, fire: 1, track: 1 }, frame: [-300, -270, 600, 545], tall: [-262, -400, 524, 722] },
    { say: "The middle pawns are usually the first to go. Here Black's rooks attack every teal square, right up to the king.", at: "tl", room: [0.03, 0.17, 1.01, 1.07], set: { yaw: 156, pitch: 27, fx: 10, fy: 10, fz: 20, tp: 26, lx: 20, ly: -20, lr: 430, expo: 0, out: 1, fire: 1, mid: 1, red: 1, ring: 1 }, frame: [-197, -192, 450, 326], tall: [-160, -240, 320, 420] },
    { say: "Once per player in a game, if nothing stands between them and the king's way is safe, one turn moves them both. He hides behind his pawns, and the rook leaves its corner to fight for the open middle.", at: "bl", set: { yaw: 203, pitch: 21, fx: 120, fy: -190, fz: 40, ty: 18, tp: 18, tl: 1.2, lx: 120, ly: -170, lr: 280, expo: 0, out: 1, fire: 1, mid: 1, go: 1 }, frame: [-150, -100, 310, 196], tall: [-84, -186, 208, 330] },
  ],
  play: { say: "Slide the black rook along its row. A framed square turns red when the king may castle there. From three places the rook can't stop him on either side. Find them.", at: "r", room: [0, 0.02, 0.622, 0.98], set: { yaw: 352, pitch: 54, fx: 0, fy: 0, fz: 0, tl: 1, ty: 0, tp: 7, lr: 900, lk: 0, go: 0, hand: 1, ring: 1 }, frame: [-392, -270, 672, 540], tall: [-272, -330, 544, 600] },
  handles: [{ key: "file", min: 0, max: 7, step: 1, glide: true, keeps: true, from: 9, label: "The black rook's column", value: (s) => { const f = Math.round(s.file); return `Black rook on ${square(f, ROW)}. ${castles(f)}`; }, at: (s, env) => { const p = at([s.file, ROW]); return view(null, env.look, s, env).p([p[0], p[1], 32]); } }],
  buttons: [{ name: "left", label: "Castle left", from: 9, lasts: 1.6, set: { way: -1 }, says: says("left") }, { name: "right", label: "Castle right", from: 9, lasts: 1.6, set: { way: 1 }, says: says("right") }, { name: "back", label: "Back home", from: 9, lasts: 1, set: { way: 0 }, says: "The king and the rook stand at home again" }],
  thumb: 0, strip: [2, 3, 6, 8],
  draw(g, s, env) {
    const { look } = env, w = view(g, look, s, env), d = done(s), K = kingAt(s, env), R = right(EVEN(leapt(d.r))), L = left(EVEN(leapt(d.l))), { teal, red } = tiles(s), flash = s.expo > 0.001 || s.step > 0.001;
    board(w, look, { tiles: teal, color: look.teal, more: [{ tiles: red, color: look.red }], names: clamp(3 * Math.cos((w.yaw * Math.PI) / 180)), lamp: [s.lx, s.ly, s.lr * (env.tall ? s.tl : 1), s.lk] });
    if (s.lk > 0.001) flat(w, (g) => g.rect(-258, -280, 548, 548, { r: 10, fill: g.radial([s.lx, -s.ly], s.lr * (env.tall ? s.tl : 1) * 1.2, range(13, (i) => [i / 12, alpha(look.ground, Math.min(1, s.lk) * smooth(part((i / 12) * 1.2, 0.45, 1.2)))])) }), { z: -18, layer: -4.9 }); // the shadow on the table ends where the light does
    const frame = (a, b, k, color = look.brass) => { if (k > 0.01) rim(w, look, a, b, { wide: 5 * k, alpha: Math.min(1, 4 * k), color }); };
    frame("g1", "g1", s.ring); frame("c1", "c1", phase(s.hand, 0.5, 1)); frame("e1", "g1", s.track);
    for (const [side, k] of [["right", 1], ["left", -1]]) { const q = STOP[side][Math.round(s.file)]; if (q && env.hands) frame(q, q, phase(k * s.way * (1 - free(side, s.file)), 0.3, 0.8), look.ink); } // the square that stops him
    if (s.chart > 0.01) {
      const t = (i) => part(s.chart, 0.72 + 0.056 * i, 0.776 + 0.056 * i); DANCE.forEach(([a, b, c], i) => trail(w, look, [a, b], { t: t(i), color: look[c], wide: 5, start: 0, end: 0 }));
      flat(w, (g) => DANCE.forEach(([a, b, c, k], i) => { const [x, y] = at([lerp(a[0], b[0], k), lerp(a[1], b[1], k)]), n = smooth(part(t(i), 0.35, 1)); if (n > 0.01) g.circle([x, -y], 8.4 * n, { fill: look[c], stroke: look.edge, width: 1.1 }).type(String(i + 1), [x, -y + 0.4], 13.5 * n, { fill: look.edge, weight: 700, align: "center" }); }), { layer: -0.4, z: 0.5 });
    }
    if (s.step > 0.01) [[[3.52, 0], [3.52, 1.12]], [[3.2, 1.12], [3.2, 0]]].forEach(([a, b], i) => trail(w, look, [a, b], { t: part(steps(s), i / 2, i / 2 + 0.5) * s.step, color: look.ink, wide: 6, start: 0, end: 0 }));
    const pair = [{ p: "K*", at: K }, { p: "R*", at: R }]; // while there are flashes, only the shadows of these two go in now, and they stand in front
    pieces(w, look, [...others(s, env.tall), { p: "R*", at: L }, ...(flash ? pair.map((e) => ({ ...e, night: 1 })) : pair)]); w.done();
    if (!flash) return;
    // Earlier places, the oldest the darkest. Each stays hidden inside its piece until the piece has moved on, and the king's steps fold back into him.
    const shot = (p, q, night) => { const v = view(g, look, s, env); piece(v, look, p, { at: q, night }); v.done(); }, u = leapt(d.r), v = slid(d.r), rise = Math.sin(Math.PI * smooth(steps(s))), far = steps(s) > 0.5 ? 1 : rise;
    if (s.expo > 0) for (let i = 0; i < 3; i++) if (v > i / 3 + 0.004) shot("K*", at([4 + (2 * i) / 3, 0]), 0.42 + 0.3 * (v - i / 3) + 0.14 * u);
    if (s.expo > 0) for (let i = 0; i < 8; i++) if (u > i / 8 + 0.004) shot("R*", right(EVEN(i / 8)), 0.2 + 0.56 * (u - i / 8));
    for (const [r, n] of [[1, 0.44], [0.5, 0.54]]) { const y = Math.min(r, far) * s.step; if (s.step > 0 && y > kingAt(s, env)[1] / 60 + 3.504) shot("K*", at([4, y]), n); }
    for (const e of pair) shot(e.p, e.at, 0);
  },
  notes: {
    answer: "Each player's king may castle once in a game, with a rook, if neither of the two has moved. The king goes two squares toward the rook, and the rook jumps over him to the square he crossed. Nothing may stand between them, and the other side may not attack the squares where he starts, crosses or lands.",
    meet: [
      ["Adelaide, 1960", "Cecil Purdy castled, and his opponent Yuri Averbakh, a grandmaster, objected because the rook had crossed an attacked square. That is allowed. Only the king's squares count."],
      ["Written as zeros", "Players write 0-0 when the king castles toward the nearer rook and 0-0-0 toward the farther one. The zeros match the squares the rook travels, two or three."],
      ["At a tournament", "Castling counts as a move of the king, so players must touch the king first, and one hand moves both pieces."],
      ["The king's leap", "Before castling, the king could leap two squares on his first move. In the 1600s that leap and the rook's move became one."],
    ],
    number: ["5", "Turns the king and the rook would need to reach the same squares one at a time, with three pawns standing in front of them. Castling does it in one."],
    wrong: ["You can't castle while the rook is attacked.", "You can. Only the squares the king touches have to be safe. The rook may be attacked, and on its way from the far corner it may even cross an attacked square."],
    about: { name: "Castling", wiki: "https://en.wikipedia.org/wiki/Castling" }, see: ["chess/king", "chess/rook", "chess/pawn"],
  },
};
