// A spoken word as a ribbon of breath: wide where it is loud, long where it is held, higher on the page where the voice climbs, and rippled more tightly there too.
// Used by stress.mjs and syllabary.mjs.
import { TAU, clamp, hash, lerp, range, smooth } from "../../engine/math.mjs";
import { shade } from "../../engine/color.mjs";

const kept = new Map(), names = new WeakMap(); let next = 0;
/** What never changes about a word: how loud, how high and how buzzing it is at n + 1 moments, and where its ripples fall. */
function trace(say, from, to, n, step, climbs, sharp) {
  if (!names.has(say)) names.set(say, next++); const id = [names.get(say), from, to, n, climbs, sharp].join(); if (kept.has(id)) return kept.get(id);
  const loud = (q) => (q < 0 || q > say.total ? 0 : say.loud(q) * smooth(clamp(Math.min(q, say.total - q) / 0.06))), T = range(n + 1, (i) => lerp(from, to, i / n));
  const push = say.syllables.map((_, i) => { const v = say.sounds.find((q) => q.syl === i && q.kind === "vowel"); return v.loud * (v.b - v.a); }), top = Math.max(...push);
  const mark = [[0, 0], ...say.syllables.map((y, i) => [y.peak, push[i] / top]), [say.total, 0]];
  const high = (q) => { let i = 0; while (i < mark.length - 2 && q > mark[i + 1][0]) i++; const [a, b] = [mark[i], mark[i + 1]]; return lerp(a[1], b[1], smooth(clamp((q - a[0]) / (b[0] - a[0])))); };
  let p = 0; const out = { T, high, loud: T.map((q) => (range(7, (j) => loud(q + (j - 3) * (sharp > 1 ? 0.007 : 0.011))).reduce((a, b) => a + b, 0) / 7) ** sharp), voice: T.map((q) => (q < 0 || q > say.total ? 0 : say.voice(q))), pitch: T.map(high), turn: [] };
  for (const h of out.pitch) { out.turn.push(p); p += (TAU * step) / lerp(17, climbs ? 11.5 : 17, h); }
  kept.set(id, out); return out;
}
/** Where a moment of the word lies between x0 and x1. */
export const along = (say, { x0, x1, from = 0, to = say.total }) => (q) => lerp(x0, x1, (q - from) / (to - from));
/**
 * spoken(g, look, say, { x0, x1, y, h, climb, flat, tape, out, t, print })
 * h: half its width at loudness 1. climb: how far the ribbon rises where the voice is highest. flat: 0..1 irons it into an even tape, tape its half width.
 * sharp: above 1 deepens the dips between swells. out: the moment it has been let out to. print: [[text, moment, size, options]] lettering on the ribbon. Gives { x, mid, half } at a moment.
 */
export function spoken(g, look, say, o) {
  const { x0, x1, y = 0, h = 100, from = 0, to = say.total, ends = 6, climb = 0, flat = 0, tape = 60, out = to, t = 0, sharp = 1, print = [], cast = [7, 11] } = o, c = look.breath;
  const n = Math.ceil((x1 - x0) / 1.5), step = (x1 - x0) / n, K = trace(say, from, to, n, step, climb > 0, sharp), x = along(say, { x0, x1, from, to }), gone = clamp((to - out) / 0.05);
  const at = (q) => clamp(Math.round(((q - from) / (to - from)) * n), 0, n), mid = (q) => y - climb * K.high(q) * (1 - flat);
  const wide = (i) => { const q = K.T[i], w = Math.hypot(ends, h * K.loud[i]), e = lerp(ends, tape, smooth(clamp(Math.min(i, n - i) / (lerp(0.3, 0.04, flat) * n)))); return lerp(w, e, flat) * lerp(1, smooth(clamp((out - q) / 0.13)), gone); };
  const last = Math.min(n, at(out) + 1), A = [], B = [], cuts = []; let was = null;
  for (let i = 0; i <= last; i++) {
    const w = wide(i), turn = K.turn[i] - t * 6, r = w - 0.17 * Math.min(w, 92) * K.voice[i] * (1 - flat) * (0.5 - 0.5 * Math.cos(turn)), X = x0 + i * step, Y = y - climb * K.pitch[i] * (1 - flat); A.push([X, Y - r]); B.push([X, Y + r]);
    const k = Math.floor(turn / TAU); if (was != null && k !== was && w > 9) { const d = r * (0.16 + 0.3 * hash(k & 1023, 3)) * (1 - flat), e = r * 0.02 + 1; cuts.push([[X, Y - r + e], [X, Y - r + d]], [[X, Y + r - e], [X, Y + r - d]]); } was = k;
  }
  if (A.length < 3) return { x, mid, half: (q) => wide(at(q)) };
  const shape = [...A, ...[...B].reverse()], H = Math.max(h * 1.15, tape);
  g.poly(shape.map((p) => [p[0] + cast[0], p[1] + cast[1]]), { fill: look.shadow, alpha: 0.24 });
  g.poly(shape, { fill: g.linear([0, y - climb * 0.5 - H], [0, y - climb * 0.5 + H], [[0, shade(c, 0.26)], [0.36, shade(c, 0.05)], [0.6, c], [1, shade(c, -0.2)]]) });
  if (cuts.length) g.line(cuts, { stroke: shade(c, -0.42), width: 1.1, alpha: 0.6, cap: "butt" });
  if (print.length) g.with({ clip: shape }, () => print.forEach(([text, q, size, more]) => g.type(text, Array.isArray(q) ? q : [x(q), mid(q)], size, { fill: look.ink, ...more })));
  g.line([A, B], { stroke: look.edge, width: 1.4, cap: "butt" });
  return { x, mid, half: (q) => wide(at(q)) };
}
