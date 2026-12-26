// A round board with twelve bobbins, one for each note, topped in ivory or ebony like the keys of a piano. One red string runs from bobbin to bobbin.
import { TAU, clamp, hash, lerp, mod, phase, polar, range, smooth } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { isBlack, note } from "./parts.mjs";

export const NOTES = ["C", "D♭", "D", "E♭", "E", "F", "F♯", "G", "A♭", "A", "B♭", "B"], R = 164, TOP = 18, WAIST = TOP + 13, STONE = 213;
const FACE = 200, RIM = 234, SHARPS = { 1: "C♯", 3: "D♯", 8: "G♯", 10: "A♯" };
/** A place on the board: slot 0 is at the top and slots go around like a clock. */
export const spot = (slot, r = R, z = TOP) => { const a = (slot / 12) * TAU; return [r * Math.sin(a), r * Math.cos(a), z]; };
/** The frame rests on whole places: near one it hardly moves, between two it slips across. */
export const settle = (v) => { const k = Math.round(v), x = v - k; return k + Math.sign(x) * 0.5 * (2 * Math.abs(x)) ** 2.4; };
/** The note the red stone stands at, 0 for C. */
export const home = (turn) => mod(Math.round(turn) * 7, 12);
// What is played on each kind of screen, in semitones above middle C: the climb, one fifth, the jumps of four and of three, the jumps of seven. Empty places are rests.
const REST = [], one = (list, rests) => [...list.map((n) => [n]), ...range(rests, () => REST)];
const TUNES = { 1: one(range(13), 3), 2: [[0], REST, [7], REST, [0, 7], REST, REST, REST], 3: [...one([0, 4, 8, 12], 1), ...one([0, 3, 6, 9, 12], 2)], 4: one([0, 7, 2, 9, 4, 11, 6, 1, 8, 3, 10, 5, 12], 3) };
/** Seconds from one note to the next. */
export const PACE = 0.44;
/** The notes in turn, and how loud. From song 5 on it is the scale of the key inside the frame. Between two songs it is quiet. */
export function tune(s) {
  const i = Math.round(s.song), h = home(s.turn), low = h > 6 ? h - 12 : h, still = i < 5 ? 1 : smooth(clamp(1.5 - 4 * Math.abs(s.turn - Math.round(s.turn))));
  return { list: i < 5 ? TUNES[Math.max(1, i)] : one([0, 2, 4, 5, 7, 9, 11, 12].map((d) => low + d), 4), loud: still * smooth(clamp(1.5 - 4 * Math.abs(s.song - i))) };
}
/** How high bobbin n hops at this moment, 0 to 1: up as its note is struck, then down again. */
const hopOf = (n, s, { list, loud }) => { const c = (s.t ?? 0) / PACE, k = Math.floor(c); return list[mod(k, list.length)].some((m) => mod(m, 12) === n) ? loud * Math.sin(Math.PI * (c - k) ** 0.6) : 0; };
/** Where note n stands. fold 0: in order of pitch. fold 1: in jumps of seven. Even notes never move, odd ones trade places across the board, all keeping to one side. */
export function stand(n, fold) {
  if (n % 2 === 0) return spot(n); const u = smooth(fold), a = spot(n), b = spot(n + 6), k = 66 * Math.sin(Math.PI * u), d = [-(b[1] - a[1]) / (2 * R), (b[0] - a[0]) / (2 * R)];
  return [lerp(a[0], b[0], u) + d[0] * k, lerp(a[1], b[1], u) + d[1] * k, TOP];
}

/** s: { fold, laid: how many jumps of seven the string has made (0-12), short: 0-1 jumps of four and of three, hop: 0-1 counting to seven, frame: 0-1, turn, song, t: seconds } */
export function board(w, look, s) {
  const { g } = w, k = Math.abs(w.p([1, 0, 0])[0] - w.p([0, 0, 0])[0]), sq = w.eye[2], disc = (r, z = TOP) => range(120, (i) => w.p([...polar(r, (i / 120) * TAU), z]));
  w.shadow([18, -26, -8], 268, 268, 0.85);
  w.cylinder({ at: [0, 0, 0], r: 242, h: TOP, n: 120, color: look.rosewood, layer: -0.9, width: 1.3 });
  w.paint([0, 0, TOP], () => {
    const face = disc(FACE), [x0, y0] = w.p([-FACE, FACE, TOP]), [x1, y1] = w.p([FACE, -FACE, TOP]), c = w.p([0, 0, TOP]);
    g.poly(disc(RIM), { fill: look.ebony, stroke: look.edge, width: 1 }).poly(disc(RIM - 3.5), { stroke: look.brass, thick: 1.2 });
    g.poly(face, { fill: g.linear([x0, y0], [x1, y1], [[0, shade(look.spruce, 0.44)], [0.5, shade(look.spruce, 0.14)], [1, shade(look.spruce, -0.14)]]) });
    const step = Math.max(4.6, 4.5 * g.px); g.with({ clip: face }, () => g.line(range(Math.floor((x1 - x0) / step), (i) => { const x = x0 + (i + 0.5 + (hash(i, 3) - 0.5) * 0.7) * step; return [[x, y0], [x + (hash(i, 4) - 0.5) * 2, c[1]], [x, y1]]; }), { stroke: shade(look.spruce, -0.34), width: 0.8, alpha: 0.32 }));
    g.poly(disc(R), { stroke: shade(look.spruce, -0.36), thick: 2.2, alpha: 0.7 }).poly(face, { stroke: look.brass, thick: 3.6 }).poly(face, { stroke: look.edge, width: 0.9 });
    range(12, (i) => { const q = w.p(spot(i)); g.ellipse(q, 6 * k, 6 * k * sq, { fill: shade(look.brass, -0.1), stroke: look.edge, width: 0.9 }); const e = w.p(spot(i, 217)); g.ellipse(e, 1.8 * k, 1.8 * k * sq, { fill: look.brass, alpha: 1 - s.hop }); });
    range(24, (i) => { const a = (i / 24) * TAU, p = w.p([...polar(i % 2 ? 15 : 27, a), TOP]), q = w.p([...polar(i % 2 ? 27 : 15, a + TAU / 24), TOP]); g.line([p, q], { stroke: shade(look.rosewood, 0.1), thick: 1.4 * k, alpha: 0.5 }); });
  }, { layer: -0.8 });
  // the places counted, one to seven
  if (s.hop > 0) for (let i = 1; i <= 7; i++) { const a = clamp(s.hop * 7.6 - i + 0.4); w.decal(spot(i, 217), [1, 0, 0], [0, -1, 0], () => g.type(String(i), [0, 1], i === 7 ? 27 : 22, { fill: i === 7 ? shade(look.string, 0.35) : look.ivory, alpha: a }), { layer: -0.7 }); }
  const P = range(12, (n) => stand(n, s.fold)), turn = s.turn, song = tune(s), held = phase(s.frame, 0.86, 1), key = mod(turn + 5, 12) - 5, sharp = smooth(clamp(key)) * smooth(clamp(6.9 - key));
  // shadows of the bobbins, then the frame, the string and the bobbins themselves
  w.paint([0, 0, TOP], () => P.forEach(([x, y]) => g.shadow(w.p([x + 9, y - 12, TOP]), 36 * k, 34 * k * sq, 0.75)), { layer: -0.6 });
  if (s.frame > 0.002) frame(w, look, turn, s.frame);
  const run = (seq, upto, color, layer) => { for (let i = 1; i < seq.length; i++) { const u = clamp(upto - i + 1); if (u <= 0) break; const A = P[seq[i - 1]], B = P[seq[i]], E = [lerp(A[0], B[0], u), lerp(A[1], B[1], u)], z = WAIST; w.paint([0, 0, 0], () => g.line([w.p([A[0] + 7, A[1] - 9, TOP]), w.p([E[0] + 7, E[1] - 9, TOP])], { stroke: look.shadow, thick: 5.4 * k, alpha: 0.26, cap: "butt" }), { layer: 0.4 }).paint([0, 0, 0], () => g.cord([w.p([A[0], A[1], z]), w.p([...E, z])], 5 * k, color, { light: 0.5 }), { layer: layer + i * 0.001 }); } };
  const FIFTHS = range(13, (i) => (i * 7) % 12);
  if (s.short > 0) { run([0, 3, 6, 9, 0], s.short * 4, look.cobalt, 1); run([0, 4, 8, 0], s.short * 3, look.amber, 1.1); }
  run(FIFTHS, s.laid, look.string, 1.2);
  if (s.hop > 0) w.paint([0, 0, 0], () => { const n = clamp(s.hop * 1.1) * 7, arcs = []; for (let i = 0; i < 7; i++) { const u = clamp(n - i); if (u > 0) arcs.push(range(15, (j) => { const v = (j / 14) * u, q = spot(i + v, 197 + 15 * Math.sin(Math.PI * v)); return w.p([q[0], q[1], TOP + 2]); })); } for (const a of arcs) if (a.length) g.cord(a, 4 * k, shade(look.brass, 0.12), { light: 0.6, cap: "round" }); }, { layer: 1.6 });
  P.forEach(([x, y], n) => {
    const slot = (Math.atan2(x, y) / TAU) * 12, rel = (((slot - turn + 1.5) % 12) + 12) % 12, inside = held * smooth(clamp(rel * 2)) * smooth(clamp((7 - rel) * 2)), up = 9 * inside + 13 * hopOf(n, s, song), c = isBlack(n) ? look.ebony : look.ivory, d = -y, o = { layer: 2, depth: d };
    const wound = clamp((s.laid - FIFTHS.indexOf(n) + 0.02) * 6);
    w.cylinder({ at: [x, y, TOP], r: 20, h: 5, n: 40, color: look.rosewood, ...o }).cylinder({ at: [x, y, TOP + 5], r: 11, h: 15 + up, n: 32, color: mix(look.spruce, look.string, wound), ...o, depth: d - 0.1 });
    w.cylinder({ at: [x, y, TOP + 19 + up], r: 26, h: 9, n: 56, color: c, side: isBlack(n) ? shade(c, 0.1) : shade(c, -0.12), top: isBlack(n) ? shade(c, 0.08) : shade(c, 0.2), rim: 0.13, ...o, depth: d - 0.2, width: 1.2 });
    w.decal([x, y, TOP + 28.2 + up], [1, 0, 0], [0, -1, 0], () => {
      const o = { fill: n === 0 ? mix(look.string, look.ink, smooth(s.frame)) : isBlack(n) ? look.ivory : look.ink }, k = SHARPS[n] ? sharp * inside : 0; // in the keys that have sharps, D♭ is called C♯
      if (k < 0.99) note(g, NOTES[n], [0, 1.5], NOTES[n][1] ? 29 : 34, { ...o, alpha: 1 - k }); if (k > 0.01) note(g, SHARPS[n], [0, 1.5], 29, { ...o, alpha: k });
    }, { layer: 2 + 0.001, nudge: -1000 + d });
  });
}
/** An open brass frame around seven places. Its red stone stands at the home note, second from the left end. a: 0 it is off the page, 1 it lies on the board. It is carried in above the bobbins, then set down around them. */
function frame(w, look, turn, a) {
  const r0 = 130, r1 = 198, W = 8, sector = (q0, q1, e) => { const a0 = turn - 1.5 + e, a1 = turn + 5.5 - e, n = 64; return [...range(n + 1, (i) => spot(lerp(a0, a1, i / n), q1).slice(0, 2)), ...range(n + 1, (i) => spot(lerp(a1, a0, i / n), q0).slice(0, 2))]; };
  const y0 = 980 * (1 - phase(a, 0, 0.76)), z = TOP + 1 + 66 * (1 - phase(a, 0.66, 1)), lift = z - TOP - 1, L = lift > 26 ? 3.4 : 0.5, { g } = w, out = sector(r0, r1, 0.02), hole = sector(r0 + W, r1 - W, 0.11);
  w.paint([0, 0, 0], () => g.poly([out, [...hole].reverse()].map((q) => q.map(([x, y]) => w.p([x + 6 + lift * 0.4, y + y0 - 8 - lift * 0.5, TOP]))), { fill: look.shadow, alpha: 0.3 - lift * 0.0015, rule: "evenodd" }), { layer: 0.1 });
  w.extrude({ shape: out, holes: [hole], h: 9, at: [0, y0, z], color: look.brass, top: shade(look.brass, 0.2), smooth: true, layer: L, width: 1.2 });
  const [x, y] = spot(turn, STONE); w.cylinder({ at: [x, y + y0, z], r: 17, h: 11, n: 40, color: look.brass, layer: L + 0.1, top: shade(look.brass, 0.3) }).cylinder({ at: [x, y + y0, z + 11], r: 11, h: 3, n: 32, color: look.string, layer: L + 0.2, top: shade(look.string, 0.1), rim: 0.3 });
}
