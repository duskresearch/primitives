// The Typography page: one lowercase a, from a block of metal to a page of print, and the camera only ever pulls back from it.
// The printed a sits at 0,0 for the whole film. Metal stands beyond the hinge line y = h, and its print lies on this side of it, the mirror image.
import { space, add3 } from "../../engine/solid.mjs";
import { TAU, clamp, hash, lerp, mod, phase, rad, range, smooth } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { BODY, PEN_A, bed, breakLines, cast, chase, corners, cutLine, glyph, ink, kern, landings, pen, pencil, print, ribs, seat, setBlock, setLine, sort } from "./parts.mjs";

const TEXT = "Take one letter. On its own it is a few strokes around a little empty paper, and it says almost nothing. Put three more beside it and they make a word, and now the gaps count as much as the ink. Too tight, and the letters run together. Too loose, and the word falls apart. Set the word in a line, and the line needs room above it and below it, so the eye can run to the end and find its way back. Stop the line after about sixty letters, before the eye gets lost. Stack up enough lines, all the same length and the same distance apart, and something odd happens. The letters disappear. You look at a page like this one and you do not see twenty-six shapes used over and over. You hear a voice. Someone chose every one of these distances, many of them smaller than a grain of salt, so that you would never have to think about them. Done well, the work cannot be seen. For centuries, printers in Europe cut each letter in steel by hand, struck it into copper, and cast it in lead, one small block at a time. They stood the blocks in rows, upside down and backward, locked them in an iron frame, dabbed ink across the top with leather balls, and pressed a damp sheet of paper down on all of them at once. The paper came away with a page on it. More than five hundred years later the blocks are mostly gone, and the distances are still here. They are in the sentence you have read, and in the small white gap before this one.";
const E = 100, LEAD = 128, WIDE = 2400, H = BODY.tall * E, UP = BODY.up * E, DN = BODY.down * E, A = glyph("a"), K = kern("T", "a") * E;
const X0 = (-(A.box[0] + A.box[2]) / 2) * E, BASE = -20;                      // where the a starts, and the baseline it stands on
const ragged = setBlock(TEXT, { measure: WIDE, lead: LEAD }), square = setBlock(TEXT, { measure: WIDE, lead: LEAD, justify: 1 }), N = square.length, XL = X0 - ragged[0].glyphs[1].x;
const justified = (j) => (j <= 0 ? ragged : j >= 1 ? square : setBlock(TEXT, { measure: WIDE, lead: LEAD, justify: Math.round(j * 40) / 40 }));
const FAR = (N - 1) * LEAD, MARGIN = 230, WOOD = 200, OPEN = 370, SHEET = [XL - MARGIN, XL + WIDE + MARGIN]; // the sheet's left and right edges

// ---- What happens when. p runs from 0 (the title) to 8 (the last stop)
const LOOKS = [[-27, 57], [0, 90], [0, 90], [13, 55], [0, 74], [-23, 50], [-9, 57], [0, 68], [0, 90]];
const view = (p) => { const i = Math.min(7, Math.floor(p)), u = smooth(p - i); return [0, 1].map((k) => lerp(LOOKS[i][k], LOOKS[i + 1][k], u)); };
const hinge = (p) => p < 4 ? lerp(92, 66, phase(p, 3.1, 3.9)) : p < 5 ? lerp(66, 92, phase(p, 4, 4.4)) : lerp(92, OPEN, phase(p, 5.05, 5.95)), gapOf = (p, n) => (LEAD - E) * phase(p, 4.4 + 0.025 * Math.min(n, 7), 4.62 + 0.025 * Math.min(n, 7));
const metalY = (p, n) => { let y = 2 * hinge(p) - BASE; for (let i = 0; i < n; i++) y += E + gapOf(p, i); return y; };
/** The frame that holds these points of space at stop p, with room around them: [left, top, right, bottom] */
const fit = (p, pts, [l, t, r, b] = [0, 0, 0, 0]) => { const [yaw, pitch] = LOOKS[p].map(rad), q = pts.map(([x, y, z = 0]) => [x * Math.cos(yaw) - y * Math.sin(yaw), -((x * Math.sin(yaw) + y * Math.cos(yaw)) * Math.sin(pitch) + z * Math.cos(pitch))]), xs = q.map((v) => v[0]), ys = q.map((v) => v[1]), x0 = Math.min(...xs) - l, y0 = Math.min(...ys) - t; return [x0, y0, Math.max(...xs) + r - x0, Math.max(...ys) + b - y0]; };
const M5 = metalY(5, 0), M6 = metalY(6, 0), H7 = hinge(7);

// ---- The eye's path over the first lines of the page
const pathOver = (rows) => square.slice(0, rows).flatMap((l, n) => landings(l).map((q) => ({ x: XL + q.x, y: BASE - l.y, n }))), PATHS = { 7: pathOver(7), [N]: pathOver(N) }, STAY = 0.46, HOP = 0.17;
const hopAt = (a, b, u) => { const same = a.n === b.n, up = same ? 30 + Math.abs(b.x - a.x) * 0.045 : 10; return [lerp(a.x, b.x, u), lerp(a.y, b.y, u) + 52 + 4 * u * (1 - u) * up]; };

export default {
  flow: true, live: true, still: 5.2, cover: 0, thumb: 0, strip: [1, 3, 5, 8],
  ask: "Your eye crosses this line in jumps. Letters and gaps are drawn to help it land.",
  opening: { p: 0 },
  frame: [-100, -100, 200, 200],
  title: { set: { p: 0 }, room: [0.46, 0.03, 1, 0.92], frame: [-30, -100, 170, 158], tall: [-31, -100, 146, 162] },
  stops: [
    { stop: "Letterforms", go: 0, say: "A letter is strokes wrapped around a bit of empty paper. It stands on one line and reaches up to another.", at: "l", flood: "paper", set: { p: 1 }, room: [0.36, 0.04, 0.98, 1], frame: [-27, -28, 54, 56], tall: [-24, -34, 48, 66] },
    { say: "The thick and thin come from a broad pen. Pulled down, its edge leaves a wide stroke. Moved along its own edge, it leaves a thin one.", at: "l", flood: "paper", set: { p: 2 }, room: [0.36, 0.04, 0.98, 1], frame: [-27, -25, 54, 56], tall: [-23, -26, 45, 60] },
    { stop: "Spacing", go: 1, say: "Each letter here is cast on its own metal block. Most blocks are wider than their letter, so they bring some empty space with them.", at: "l", set: { p: 3 }, room: [0.36, 0.1, 0.98, 0.98], frame: fit(3, [[XL + K, BASE - DN], [XL + 175, BASE - DN], [XL + K, 204, H], [XL + 175, 204, H]], [4, 14, 10, 0]), tall: fit(3, [[XL + K, BASE - DN], [XL + 175, BASE - DN], [XL + K, 204, H], [XL + 175, 204, H]], [2, 14, 12, 14]) },
    { say: "T and a still leave a hole. Saw a corner off each block and the two slide together, with the a tucked under the arm of the T.", at: "r", room: [0.02, 0.12, 0.66, 1], set: { p: 4 }, frame: fit(4, [[XL + K, BASE - 24], [XL + 175, 152 + DN, H]], [4, 6, 4, 0]), tall: fit(4, [[XL + K, BASE - 24], [XL + 175, 152 + DN, H]], [8, 6, 20, 6]) },
    { say: "Strips of lead go between the lines, so printers call the gap leading. It opens a clear path for the eye to reach the end and find its way back.", at: "l", room: [0.4, 0, 1, 1], set: { p: 5 }, frame: fit(5, [[XL - 34, M5 + 90, H], [XL + 420, M5 + 200, H]], [0, 90, 0, 120]), tall: fit(5, [[XL - 30, M5 - UP], [XL + 330, M5 + 430, H]]) },
    { stop: "Setting", go: 2, say: "The gaps between words are widened until every line is the same length. Then the whole page is locked in an iron frame.", at: "l", room: [0.39, 0.05, 1, 1], set: { p: 6 }, frame: fit(6, [[XL - 300, M6 - 480], [XL + WIDE + 300, M6 - 480], [XL + WIDE + 300, M6 + 1500]]), tall: fit(6, [[XL - 250, M6 - 1500], [XL + WIDE + 250, M6 - 420], [XL + WIDE + 250, M6 + 2700], [XL - 250, M6 + 2700]]) },
    { say: "Press a sheet of paper on top and every letter lands at once. Each line keeps the same distance from the next, so the page reads as one.", at: "r", room: [0.02, 0, 0.6, 1], set: { p: 7 }, frame: fit(7, [[SHEET[0], H7 + 420], [SHEET[1], -1500]]), tall: fit(7, [[SHEET[0], H7 + 800], [SHEET[1], -FAR - 280]]) },
    { say: "Your eye hops along the line, about eight letters at a time. The shapes tell it what it is looking at. The gaps tell it where to land next.", at: "bl", flood: "paper", set: { p: 8 }, frame: [XL - 60, -120, WIDE + 120, 1020], tall: [XL - 40, -110, WIDE + 80, 3380] },
  ],
  draw(g, s, env) {
    const { look } = env, p = s.p, [yaw, pitch] = view(p), w = space(g, { yaw, pitch }), h = hinge(p), red = look.vermilion, near = p < 5.4, printed = p > 6.35, block = justified(phase(p, 5.3, 5.85));
    const flat = (at, paint, layer = -4) => w.decal([at[0], at[1], 0.01], [1, 0, 0], [0, -1, 0], paint, { layer });
    // ---- the sheet, hinged at y = h
    const swing = p < 6.06 || p > 6.96 ? 180 : p < 6.36 ? 180 * (1 - phase(p, 6.06, 6.32)) : 180 * phase(p, 6.38, 6.96), long = OPEN - BASE + 128 + FAR + MARGIN;
    if (swing > 179.9) leaf(w, look, { h, long, swing, layer: -6 });
    if (p > 5.4 && p < 6.5 && swing > 179.9) flat([XL, BASE], () => ink(g, look, cutLine(ragged[0], 0, 4), [0, 0], { hot: { 1: red } }));
    // ---- one letter, its lines and its counter
    const alone = phase(p, 0.55, 0.95) * (1 - phase(p, 2.15, 2.5));
    if (near) {
      flat([X0, BASE], () => print(g, look, "a", [0, 0], E, { fill: red }));
      if (alone > 0) flat([X0, BASE], () => {
        const hole = A.rings[1].map(([x, y]) => [x * E, y * E]), only = phase(p, 0.6, 0.95) * (1 - phase(p, 1.25, 1.55));
        if (only) g.hatch(hole, { stroke: look.pencil, gap: 1.25, width: 1.6, alpha: 0.85 * only }).poly(hole, { stroke: look.pencil, width: 1.6, alpha: only });
        const run = 120 * phase(p, 0.55, 1); pencil(g, look, [-14, 0], [-14 + run, 0], { alpha: alone, width: 2 }); pencil(g, look, [-14, -40.5], [-14 + run, -40.5], { alpha: alone, width: 2 });
        // the pen, and a mark for every place its edge has been
        const strokes = PEN_A.map((l) => l.map(([x, y]) => [x * E, y * E])), done = [phase(p, 1.28, 1.64), 0.6 * phase(p, 1.72, 1.97)], hop = phase(p, 1.64, 1.72), off = phase(p, 2.05, 2.42), shape = A.rings.map((r) => r.map(([x, y]) => [x * E, y * E]));
        if (p > 1.02) {
          let tip = strokes[0][0]; const [from, to] = [strokes[0].at(-1), strokes[1][0]], up = 6 * Math.sin(hop * Math.PI);
          strokes.forEach((pts, i) => { if (done[i] <= 0) return; const some = partOf(pts, done[i]); tip = some.at(-1); g.with({ clip: shape }, () => g.line(ribs(some, 11.4, 30, 1.25).marks, { stroke: look.paper, width: 1.5, alpha: 0.85 * alone, cap: "butt" })); });
          if (hop > 0 && done[1] <= 0) tip = [lerp(from[0], to[0], hop) + up * 0.5, lerp(from[1], to[1], hop) + up * 0.87];
          const away = 2.1 * (1 - phase(p, 1.03, 1.27) + off); pen(g, look, [tip[0] + away * 34, tip[1] + away * 58], { width: 10.5, long: 190 });
        }
      }, -3);
    }
    // ---- Take: four blocks of metal and what they print
    const word = setLine("Take", { size: E }), tuck = phase(p, 3.62, 3.86), saw = phase(p, 3.25, 3.5), y0 = 2 * h - BASE, rest = p > 5.4;
    const X = word.glyphs.map((q, i) => XL + q.x + (i ? 0 : K * (1 - tuck))), dive = phase(p, 0.2, 0.98);
    if (!rest) {
      const solids = [];
      word.glyphs.forEach((q, i) => {
        let mid = seat(q.ch, E, [X[i], y0], { flip: true }), turn = [["z", 180]], layer = 2, away = 0;
        if (i === 1 && dive < 1) { const from = [72, 3, H / 2]; mid = [0, 1, 2].map((k) => lerp(from[k], mid[k], dive)); mid[2] += Math.sin(dive * Math.PI) * 70; turn = [["z", 180 * dive]]; }
        if (i !== 1) {
          if (p < 2.05) return; const d = i === 0 ? 0 : 0.04 * (i - 1); away = 1 - phase(p, 2.08 + d, 2.32 + d); mid[0] += (i ? 1 : -1) * (300 + 60 * i) * away;
          const turnOver = 180 * (phase(p, 2.3 + d, 2.46 + d) - phase(p, 2.56 + d, 2.84 + d)), r = mid[1] - h; if (turnOver > 0) { const f = rad(turnOver); mid = [mid[0], h + r * Math.cos(f), H / 2 + r * Math.sin(f)]; turn = [["z", 180], ["x", turnOver]]; layer = 5; }
          if (p > 2.5 + d) flat([X[i], BASE], () => print(g, look, q.ch, [0, 0], E));
        }
        const cut = i === 0 ? { right: [-K / E * saw, -DN / E, 0.42] } : i === 1 ? { left: [-K / E * saw, 0.42, UP / E] } : {};
        sort(w, look, { ch: q.ch, size: E, mid, turn, cut, face: i === 1 ? red : look.ink, layer, nicks: i === 1 && dive < 1 ? 3 : 0, shadow: false }); if (away < 0.9) solids.push(standing(q.ch, mid, turn));
      });
      if (p < 4.6) cast(w, look, solids, { layer: -2 });
      // the corners that were sawn off
      if (saw > 0 && p < 4.1) { const go = phase(p, 3.4, 3.8), gone = 1 - phase(p, 3.62, 3.86), z = H - BODY.relief * E, d = -K; if (gone > 0) { w.box({ at: [X0 - d, y0 - 42 + go * 90, 0], size: [d, 42 + DN, z], center: false, color: shade(look.lead, 0.1), alpha: gone, layer: 2.2 }); w.box({ at: [X0, y0 - UP - go * 90, 0], size: [d, UP - 42, z], center: false, color: shade(look.lead, 0.1), alpha: gone, layer: 6 }); } }
      // the width of each block, carried down onto the paper
      const rule = phase(p, 2.86, 3) * (1 - phase(p, 4.02, 4.3));
      if (rule > 0) flat([0, 0], () => { const top = -(y0 - UP), low = -(BASE - DN - 6); word.glyphs.forEach((q, i) => { const a = X[i], b = X[i] + glyph(q.ch).adv * E; for (const x of i === 3 || Math.abs(b - X[i + 1]) > 3 ? [a, b] : [a]) pencil(g, look, [x, top], [x, low], { alpha: rule, width: 1.6 }); }); if (tuck > 0) g.poly(glyph("T").rings.map((r) => r.map(([x, y]) => [XL + K + x * E, -BASE + y * E])), { stroke: look.pencil, width: 1.5, dash: [5, 5], alpha: tuck * rule }); }, -3.5);
    }
    // ---- the page in metal, line after line
    if (p > 4) {
      const late = (n) => 1 - phase(p, 4.04 + 0.03 * Math.min(n, 8), 4.4 + 0.03 * Math.min(n, 8)), push = lerp(34, 0, phase(p, 5.5, 5.9)), ys = range(N, (n) => metalY(p, n));
      const strips = range(N, (n) => { const t = gapOf(p, n), u = 1 - phase(p, 4.5 + 0.025 * Math.min(n, 7), 4.86 + 0.025 * Math.min(n, 7)); return { x0: XL - push - 3300 * u, x1: XL + WIDE - push - 3300 * u, t: n === N - 1 ? 0 : t, h: 72 }; });
      const rows = block.map((line, n) => ({ line, x: XL + 2600 * late(n), y: ys[n] })), hot = (n) => (n ? null : { 1: red });
      if (p > 4.6) cast(w, look, [corners(XL, ys[0] - UP, XL + WIDE, ys[N - 1] + DN, H * 0.85)], { layer: -2 });
      if (rest) bed(w, look, rows, { strips, hot, layer: 1 });
      else { bed(w, look, rows.map((r, n) => (n ? r : { ...r, line: { ...r.line, w: 0 } })), { strips, layer: 1 }); const tail = cutLine(rows[0].line, 4); bed(w, look, [{ line: tail, x: rows[0].x + tail.x, y: ys[0] }], { layer: 3 }); }
      const lock = 1 - phase(p, 5.55, 5.92); if (p > 5.02) chase(w, look, [XL, ys[0] - UP, XL + WIDE, ys[N - 1] + DN], { wood: WOOD, bar: 84, slack: lock * 60, layer: 0, off: 3200 * (1 - phase(p, 5.02, 5.62)) });
    }
    // ---- the sheet in the air
    if (swing <= 179.9) leaf(w, look, { h, long, swing, layer: 9, lag: p < 6.35 ? 1 : -1, text: printed ? square : null, through: phase(p, 6.31, 6.37) });
    // ---- the page in print
    if (p >= 6.96) {
      const rails = phase(p, 6.86, 7) * (1 - phase(p, 7.35, 7.7)), read = phase(p, 7.6, 7.95), thin = phase(p, 7.3, 7.66), rows = env.tall ? N : 7, PATH = PATHS[rows], now = mod(env.t, PATH.length * (STAY + HOP)), k = Math.floor(now / (STAY + HOP)), a = PATH[k], b = PATH[(k + 1) % PATH.length], u = smooth((now - k * (STAY + HOP) - STAY) / HOP), ball = hopAt(a, b, u);
      flat([XL, 0], () => {
        if (rails > 0) { square.forEach((l) => pencil(g, look, [-MARGIN * 0.6, l.y - BASE], [WIDE + MARGIN * 0.6, l.y - BASE], { alpha: rails * 0.75, width: 1 })); for (const x of [0, WIDE]) pencil(g, look, [x, -230], [x, FAR + 200], { alpha: rails * 0.75, width: 1 }); }
        const fresh = (i) => Math.max(env.tall ? 0 : 0.2, 1 - mod(k - i, PATH.length) / 11), hops = (row) => { for (let i = 1; i < PATH.length; i++) if ((PATH[i].n === PATH[i - 1].n) === row && fresh(i) > 0) g.line(range(row ? 17 : 2, (v) => { const q = hopAt(PATH[i - 1], PATH[i], v / (row ? 16 : 1)); return [q[0] - XL, -q[1]]; }), { stroke: red, width: row ? 1.8 : 1.2, dash: row ? undefined : [2, 7], alpha: read * fresh(i) * (row ? 1 : 0.8) }); };
        if (read > 0) hops(false);
        square.forEach((l, n) => { const far = (q) => { const m = XL + q.x + q.w / 2, at = u < 0.5 ? a : b; return at.n === n ? clamp((Math.abs(m - at.x) - 90) / 260) : 1; }; ink(g, look, l, [0, l.y - BASE], { alpha: 1 - thin * clamp((n - rows + 1) / 1.6), fill: read > 0 ? (q) => mix(look.ink, look.paper, 0.5 * read * far(q)) : look.ink, hot: n ? null : { 1: red } }); });
        if (read > 0) { hops(true); PATH.forEach((q, i) => fresh(i) > 0 && g.circle([q.x - XL, -q.y - 52], Math.max(5.5, 1.5 * g.px), { fill: red, alpha: read * fresh(i) })); g.circle([ball[0] - XL, -ball[1]], Math.max(13, 4.2 * g.px), { fill: red, stroke: look.paper, width: 2, alpha: read }); }
      });
    }
    w.done();
  },
};
/** The beginning of a path, u from 0 to 1. */
function partOf(pts, u) { const n = (pts.length - 1) * u, i = Math.min(pts.length - 2, Math.floor(n)), f = n - i; return [...pts.slice(0, i + 1), [lerp(pts[i][0], pts[i + 1][0], f), lerp(pts[i][1], pts[i + 1][1], f)]]; }
/** The corners of a block, wherever it is, for its shadow. */
function standing(ch, mid, turn) { const a = glyph(ch).adv * E / 2, f = turn.map(([ax, d]) => [ax, rad(d)]); return corners(-a, -E / 2, a, E / 2, H / 2 - 8, -H / 2).map((q) => add3(f.reduce((v, [ax, t]) => { const c = Math.cos(t), i = Math.sin(t); return ax === "z" ? [v[0] * c - v[1] * i, v[0] * i + v[1] * c, v[2]] : [v[0], v[1] * c - v[2] * i, v[1] * i + v[2] * c]; }, q), mid)); }
/** The sheet of paper, turning about its hinge. swing: 180 lies open on this side, 0 lies on the type. It bends as it moves. */
function leaf(w, look, { h, long, swing, layer, lag = 1, text, through = 1 }) {
  const { g } = w, M = 40, step = long / M, bend = 70 * lag * Math.sin((swing / 180) * Math.PI), at = [[h, (H + 3) * (1 - swing / 180)]], angles = [];
  for (let i = 0; i < M; i++) { const t = rad(clamp(swing + bend * ((i + 0.5) / M), 0, 180)); angles.push(t); at.push([at[i][0] + Math.cos(t) * step, Math.max(0, at[i][1] + Math.sin(t) * step)]); }
  const [x0, x1] = SHEET, where = (d) => { const i = clamp(Math.floor(d / step), 0, M - 1), f = d / step - i; return { y: lerp(at[i][0], at[i + 1][0], f), z: lerp(at[i][1], at[i + 1][1], f), t: angles[i] }; };
  cast(w, look, [at.flatMap(([y, z]) => [[x0, y, z], [x1, y, z], [x0, y, 0], [x1, y, 0]])], { layer: swing > 179.9 ? layer - 1 : layer - 0.5, strength: swing > 179.9 ? 0 : 0.16 });
  w.paint([0, h, 0], () => {
    if (swing > 179.9) { const q = [[x0, h, 0], [x1, h, 0], [x1, h - long, 0], [x0, h - long, 0]].map(w.p); for (let i = 3; i > 0; i--) g.poly(q.map(([x, y]) => [x + 5 * i, y + 5 * i]), { fill: look.shadow, alpha: 0.05 }); g.poly(q, { fill: look.paper, stroke: mix(look.shadow, look.paper, 0.45), width: 0.9 }); return; }
    const order = range(M).sort((a, b) => w.depth([0, ...at[b]]) - w.depth([0, ...at[a]]));
    for (const i of order) { const t = angles[i], n = [0, Math.sin(t), -Math.cos(t)], front = w.faces(n), c = mix(look.paper, w.tone(front ? n : n.map((v) => -v), look.paper), 0.55), q = [[x0, ...at[i]], [x1, ...at[i]], [x1, ...at[i + 1]], [x0, ...at[i + 1]]].map(w.p); g.poly(q, { fill: c, stroke: c, width: 0.8 }); g.line([[q[0], q[3]], [q[1], q[2]]], { stroke: look.edge, width: 0.9 }); }
    g.line([[x0, ...at[M]], [x1, ...at[M]]].map(w.p), { stroke: look.edge, width: 0.9 });
    const lines = text ?? [ragged[0]];
    lines.forEach((l, n) => { const v = where(h - BASE + l.y - 22), c = Math.cos(v.t), i = Math.sin(v.t); const facing = w.faces([0, i, -c]), seen = facing ? 1 : 0.17 * through; if (seen < 0.01) return; const a = w.p([XL, v.y + c * 22, v.z + i * 22]), b = w.p([XL + 1, v.y + c * 22, v.z + i * 22]), d = w.p([XL, v.y + c * 23, v.z + i * 23]), px = g.px, m = [b[0] - a[0], b[1] - a[1], d[0] - a[0], d[1] - a[1]]; g.ctx.save(); g.ctx.transform(...m, a[0], a[1]); g.px = px / Math.sqrt(Math.abs(m[0] * m[3] - m[1] * m[2]) || 1); ink(g, look, text ? l : cutLine(l, 0, 4), [0, 0], { alpha: seen, hot: n ? null : { 1: look.vermilion } }); g.ctx.restore(); g.px = px; });
  }, { layer });
}
