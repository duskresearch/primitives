// Two towers of wooden blocks. Height is pitch: ten units for each step of a piano, so a block is as tall as the jump it stands for.
// Left, octaves (the speed doubles). Right, fifths (the speed goes up by half). Nothing is exaggerated: the camera goes in instead.
import { TAU, clamp, hash, lerp, mod, part, range, smooth } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { cast, isBlack, note } from "./parts.mjs";

const steps = (r) => 120 * Math.log2(r), GAP = 2, W = 200;
export const OCTAVE = 120, FIFTH = steps(1.5), TOP = 7 * OCTAVE, OVER = 12 * FIFTH - TOP, WOLF = FIFTH - OVER;
const NOTES = ["C", "D♭", "D", "E♭", "E", "F", "F♯", "G", "A♭", "A", "B♭", "B"];

const box = (x, y, w, h) => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];
/** Grain that stays fine however close the camera comes: three sizes of line, each fading in as the last grows too coarse. */
function grain(g, view, [x, y, w, h], color, seed) {
  const x0 = Math.max(x, view[0]), x1 = Math.min(x + w, view[2]), y0 = Math.max(y, view[1]), y1 = Math.min(y + h, view[3]); if (x0 >= x1 || y0 >= y1) return;
  g.with({ clip: box(x, y, w, h) }, () => { for (const gap of [4.2, 0.62, 0.11]) { const on = gap / g.px, a = smooth(clamp((on - 3) / 4)) * (1 - smooth(clamp((on - 34) / 60))); if (a < 0.02) continue;
    const i0 = Math.floor((y0 - y) / gap) - 1, i1 = Math.ceil((y1 - y) / gap) + 1; g.line(range(i1 - i0 + 1, (j) => { const i = i0 + j, q = y + (i + (hash(i, seed + gap) - 0.5) * 0.8) * gap, k = gap * 0.9, p = hash(i, 7) * 6; return range(9, (m) => { const u = lerp(x0, x1, m / 8); return [u, q + k * Math.sin(p + u / (gap * 9)) * 0.45]; }); }), { stroke: shade(color, -0.34), width: 0.8, alpha: 0.36 * a }); } });
}
/** One block, standing on y, h tall. */
function block(g, view, x, y, h, color, seed) {
  const b = box(x, y - h, W, h); if (y < view[1] - 30 || y - h > view[3] + 30) return;
  g.poly(b, { fill: g.linear([x, 0], [x + W, 0], [[0, shade(color, 0.22)], [0.5, shade(color, 0.05)], [1, shade(color, -0.09)]]) }); grain(g, view, [x, y - h, W, h], color, seed);
  const e = Math.min(1.6, 12 * g.px); g.rect(x, y - h, W, e, { fill: shade(color, 0.3), alpha: 0.55 }).rect(x, y - e, W, e, { fill: shade(color, -0.4), alpha: 0.3 });
  g.line([[x, y - h + 1.6 * g.px], [x + W, y - h + 1.6 * g.px]], { stroke: shade(color, 0.42), width: 1.5, alpha: 0.75, cap: "butt" }).line([[x, y - 1.8 * g.px], [x + W, y - 1.8 * g.px]], { stroke: shade(color, -0.4), width: 2, alpha: 0.5, cap: "butt" }).poly(b, { stroke: g.look.edge, width: 1.1 });
}
/** An ivory inlay with two waves: the low note in red, the high one in blue. They start and end together when the two notes agree. */
function waves(g, look, at, [w, h], low, high, t) {
  g.with({ at }, () => { g.rect(-w / 2 + 0.7, -h / 2 + 1, w, h, { r: h / 2, fill: look.shadow, alpha: 0.4 }).rect(-w / 2, -h / 2, w, h, { r: h / 2, fill: g.linear([0, -h / 2], [0, h / 2], [[0, shade(look.ivory, -0.1)], [0.4, look.ivory]]), stroke: look.edge, width: 1 });
    const u = w * 0.39, a = h * 0.3, wave = (n, s) => range(73, (i) => { const v = i / 72; return [lerp(-u, u, v), s * a * Math.sin(TAU * n * v)]; });
    g.line([[-u, 0], [u, 0]], { stroke: look.rule, width: 1 }).line(wave(high, -1), { stroke: look.cobalt, thick: 2.1 }).line(wave(low, -1), { stroke: look.string, thick: 2.1 }); for (const x of [-u, u]) g.circle([x, 0], 2.7, { fill: look.ink }); });
}
/** The note at a joint between two blocks: ivory for a white key, ebony for a black one. */
function disc(g, look, at, n, a = 1) {
  if (a <= 0) return; const c = isBlack(n) ? look.ebony : look.ivory, r = 19; g.with({ at, alpha: a }, () => { g.circle([1.6, 2.6], r, { fill: look.shadow, alpha: 0.42 }).circle([0, 0], r, { fill: g.radial([-6, -7], r * 1.7, [[0, shade(c, isBlack(n) ? 0.2 : 0.4)], [1, shade(c, -0.08)]]), stroke: look.edge, width: 1.1 }).circle([0, 0], r - 3, { stroke: isBlack(n) ? look.ivory : look.brass, width: 0.8, alpha: 0.5 }); note(g, NOTES[n], [0, 1], 25, { fill: isBlack(n) ? look.ivory : n ? look.ink : look.string }); });
}
/** The brass comb with three teeth that plays the same chord from one key after another. k: the key it starts on, y: where it is now, out: how far it is pulled back while it travels. */
export const CHORD = [0, 4, 7]; const STARTS = [60, 67, 62, 57, 65, 61, 58], EACH = 1.5;
export const chordAt = (t) => { const i = Math.floor(t / EACH), u = t / EACH - i, k = STARTS[mod(i, 7)], was = STARTS[mod(i - 1, 7)], go = smooth(part(u, 0.1, 0.34)); return { i, k, down: u > 0.4, y: lerp(was, k, go), out: smooth(part(u, 0, 0.12)) * (1 - smooth(part(u, 0.32, 0.42))) }; };
export const heightOf = (s) => 12 * FIFTH - OVER * (s.trim + s.wolf);

/** s: { oct 0-7, fif 0-12: blocks in place; trim 0-1: share of the error taken evenly; wolf 0-1: taken from the top block alone; slices 0-1; line, gap, counts, keys 0-1 } */
export function towers(g, look, env, s) {
  // on a deep zoom the camera would lose the red string on its way, so the drawing is moved to keep it in sight
  const [x0, y0, x1, y1] = env.view, e = clamp(s.near), fx = -x0 / (x1 - x0), fy = (-TOP - y0) / (y1 - y0), deep = e > 0 && e < 1, dx = deep ? (clamp(fx, lerp(0.3, 0.44, e), lerp(0.7, 0.56, e)) - fx) * (x1 - x0) : 0, dy = deep ? (Math.max(fy, lerp(lerp(0.08, 0.33, clamp(s.sky)), 0.44, e)) - fy) * (y1 - y0) : 0;
  // between the first blocks and the whole towers, the bench comes into sight early and stays long
  const b = clamp(s.base), foot = env.tall ? 0.7 : 0.73, low = b > 0 && b < 1 ? (foot + y0 / (y1 - y0)) * 0.985 * smooth(part(b, 0.43, 0.63)) * (1 - part(b, 0.8, 1) ** 4) * (y1 - y0) : 0;
  if (low) return g.with({ at: [0, low] }, () => stack(g, look, env, s, [x0, y0 - low, x1, y1 - low]));
  g.with({ at: [dx, dy] }, () => stack(g, look, env, s, [x0 - dx, y0 - dy, x1 - dx, y1 - dy]));
}
function stack(g, look, env, s, v) {
  const L = -GAP / 2 - W, R = GAP / 2, each = FIFTH - (OVER / 12) * s.trim, drop = (i, n, h) => { const u = smooth(clamp(n - i)); return { u, dy: -(1 - u) * (i ? 46 : Math.max(46, -h - v[1] + 12)) }; }; // the first block comes in from above the page
  // the bench and the shadow the towers throw on the page
  const hl = Math.min(s.oct, 7) * OCTAVE, hr = Math.min(s.fif, 12) * each; if (g.px > 0.2) { if (hl) cast(g, look, box(L, -hl, W, hl), [13, 9], 0.4); if (hr) cast(g, look, box(R, -hr, W, hr), [15, 11], 0.42); }
  g.rect(L - 34, 0, 2 * W + GAP + 68, 20, { r: 3, fill: g.linear([0, 0], [0, 20], [[0, shade(look.ebony, 0.16)], [1, look.ebony]]), stroke: look.edge, width: 1.1 }).line([[L - 28, 4], [-L + 28, 4]], { stroke: look.brass, thick: 1.3 });
  for (let i = 0; i < 7; i++) { const { u, dy } = drop(i, s.oct, OCTAVE); if (u > 0) g.with({ alpha: Math.min(1, u * (i ? 5 : 99)) }, () => { const y = -i * OCTAVE + dy; block(g, v, L, y, OCTAVE, look.spruce, i); if (s.keys < 1 && y > v[1] && y - OCTAVE < v[3]) waves(g, look, [L + W * 0.62, y - OCTAVE / 2], [112, 50], 1, 2, env.t); }); }
  if (s.oct > 6) g.rect(-GAP / 2, -TOP, GAP, TOP, { fill: look.shadow, alpha: 0.5 * clamp(s.oct - 6) });
  range(7, (i) => s.oct >= i - 0.02 && s.oct > 0 && disc(g, look, [L + 38, -Math.max(i * OCTAVE, 1)], 0, clamp((s.oct - i) * 8 + 1)));
  if (s.keys > 0) keys(g, look, v, L, s.keys);
  for (let i = 0; i < 12; i++) { const { u, dy } = drop(i, s.fif, each), wolf = i === 11 ? s.wolf : 0, h = each - OVER * wolf, y = -i * each + dy; if (u > 0) g.with({ alpha: Math.min(1, u * (i ? 5 : 99)) }, () => { block(g, v, R, y, h, mix(look.rosewood, look.ebony, smooth(wolf)), 20 + i); if (y > v[1] && y - h < v[3]) waves(g, look, [R + W * 0.38, y - h / 2], [112, 44], 2, 2 * 2 ** (h / 120), env.t); }); }
  const top = -heightOf(s);
  // what stands too high
  if (s.gap > 0 && top < -TOP) g.rect(R, top, W, -TOP - top, { fill: look.amber, alpha: 0.62 * s.gap }).with({ clip: box(R, top, W, -TOP - top) }, () => g.hatch(box(R, top, Math.min(W, v[2] - R + 1), -TOP - top), { stroke: look.edge, width: 1, gap: 11 * g.px, alpha: 0.4 * s.gap }));
  // what was cut off, true to size
  const slice = (h, lift) => { const y = top - lift - h; cast(g, look, box(R, y, W, h), [lift * 0.25, lift * 0.5], 0.3); g.with({}, () => g.rect(R, y, W, h, { fill: g.linear([0, y], [0, y + h], [[0, shade(look.amber, 0.25)], [1, look.amber]]), stroke: look.edge, width: 1.1 })); };
  { const b = s.slices * s.trim * (1 - s.wolf); if (b > 0) slice((OVER / 12) * smooth(b * 3), 1.3 * smooth(b)); if (s.wolf > 0) slice(OVER * s.wolf, 9 * smooth(part(s.wolf, 0.6, 1))); } // what one block loses lies on top of it, and then it is lifted off
  if (s.counts > 0) { const x = env.tall ? 4.5 : 7.6, q = env.tall ? 1.8 : 2.5; g.type("524,288", [-x, -TOP + 2.4], q, { fill: shade(look.rosewood, -0.2), alpha: s.counts }).type("531,441", [x, -TOP + 2.4], q, { fill: look.ivory, alpha: s.counts }); }
  if (s.ruler > 0) ruler(g, look, s.ruler);
  // the red string, level with the top of the octaves, right across the page
  if (s.line > 0) { const q = Math.min(3.4, (5 + 6 * s.near) * g.px), y = -TOP, x1 = lerp(v[0] - 5 * q, v[2] + 5 * q, smooth(s.line)); g.line([[v[0], y + q * 1.1], [x1, y + q * 1.1]], { stroke: look.shadow, thick: q, alpha: 0.28 }).cord([[v[0] - 5 * q, y], [x1, y]], q, look.string, { light: 0.55, twist: s.near > 0.02 ? q * 0.62 : 0 }); }
  if (s.oct > 6.98) disc(g, look, [L + 38, -TOP], 0, clamp((s.oct - 7) * 8 + 1)); range(13, (i) => i > 1 && s.fif >= i - 0.02 && disc(g, look, [-L - 38, -i * each + (i === 12 ? OVER * s.wolf : 0)], (i * 7) % 12, clamp((s.fif - i) * 8 + 1)));
  if (s.fif > 0) { const { dy } = drop(0, s.fif, each); disc(g, look, [-L - 38, -1 + dy], 0); disc(g, look, [-L - 38, -each + dy], 7); }
  if (s.comb > 0) comb(g, look, L, s.comb, env.t);
}
/** An ivory rule standing on the octaves. It is one piano step tall, true to size, with a mark at every quarter. */
function ruler(g, look, a) {
  const x = -6.4, w = 3.4, y = -TOP - 10 - (1 - smooth(a)) * 26, b = box(x, y, w, 10); g.with({}, () => { cast(g, look, b, [0.4, 0], 0.4); g.poly(b, { fill: g.linear([x, 0], [x + w, 0], [[0, shade(look.ivory, 0.3)], [1, shade(look.ivory, -0.06)]]), stroke: look.edge, width: 1.2 });
    range(21, (i) => i && i < 20 && g.line([[x + w, y + 10 - i / 2], [x + w - (i % 5 ? 0.35 : 1), y + 10 - i / 2]], { stroke: look.ink, width: i % 5 ? 0.9 : 1.5, cap: "butt" })); ["¼", "½", "¾"].forEach((q, i) => g.type(q, [x + 1.2, y + 10 - (i + 1) * 2.5 + 0.06], 1.5, { fill: look.ink })); });
}
/** The octaves cut into twelve equal steps each, like the keys of a piano seen from above. A key is centered on its note. */
function keys(g, look, v, L, a) {
  const edges = [], blacks = []; for (let k = 0; k <= 84; k++) { if (isBlack(k % 12)) { blacks.push(k); edges.push(k); } else if (k % 12 === 4 || k % 12 === 11) edges.push(k + 0.5); }
  const low = -TOP + TOP * smooth(part(a, 0.05, 1)); g.rect(L, low, W, Math.min(5, (low + TOP) * 0.3), { fill: look.shadow, alpha: 0.4 }).with({ clip: box(L, -TOP, W, low + TOP) }, () => { g.rect(L, -TOP, W, TOP, { fill: g.linear([L, 0], [L + W, 0], [[0, shade(look.ivory, 0.3)], [1, shade(look.ivory, -0.12)]]) });
    for (const k of edges) g.line([[L, -k * 10], [L + W, -k * 10]], { stroke: look.edge, width: 1.1, cap: "butt" }).line([[L, -k * 10 - 1.4], [L + W, -k * 10 - 1.4]], { stroke: shade(look.ivory, -0.24), thick: 1.6, alpha: 0.6, cap: "butt" });
    for (const k of blacks) g.rect(L + 74, -k * 10 - 1.6, W, 7.6, { fill: look.shadow, alpha: 0.4 }).rect(L + 72, -k * 10 - 3.5, W, 7, { r: 1.4, fill: look.ebony, stroke: look.edge, width: 1 }).line([[L + 76, -k * 10 - 2], [L + W, -k * 10 - 2]], { stroke: shade(look.ebony, 0.35), thick: 0.9 }); });
  g.poly(box(L, -TOP, W, low + TOP), { stroke: look.edge, width: 1.1 }).with({ clip: box(L, -TOP, W, low + TOP) }, () => { for (let i = 0; i < 7; i++) g.type("C", [L + 14, -i * OCTAVE + (i === 7 ? 3 : i === 0 ? -4.6 : -2)], i % 7 ? 13 : 8, { fill: look.string }); });
}
/** Three teeth, four steps and three steps apart. The comb never changes, and it fits wherever it is put down. */
function comb(g, look, L, a, t) {
  const c = chordAt(t), x = L + 4 - (1 - smooth(a)) * 260 - c.out * 34, y = (k) => -(c.y + k) * 10, tip = x + 98, back = x - 30, up = 2 + 6 * c.out;
  const body = [[back, y(7) - 11], [back + 17, y(7) - 11], [back + 17, y(0) + 11], [back, y(0) + 11]]; cast(g, look, body, [up * 0.8, up], 0.4);
  for (const k of CHORD) g.line([[back + 14, y(k) + up], [tip, y(k) + up]], { stroke: look.shadow, thick: 4.6, alpha: 0.34 }).line([[back + 14, y(k)], [tip, y(k)]], { stroke: look.edge, thick: 4.6 + 2 * g.px }).line([[back + 14, y(k)], [tip, y(k)]], { stroke: look.brass, thick: 4.6 }).line([[back + 14, y(k) - 1.2], [tip - 6, y(k) - 1.2]], { stroke: shade(look.brass, 0.6), thick: 1 });
  g.poly(body, { fill: g.linear([back, 0], [back + 17, 0], [[0, shade(look.brass, 0.45)], [0.4, look.brass], [1, shade(look.brass, -0.3)]]), stroke: look.edge, width: 1.2 });
  CHORD.forEach((k, i) => { const col = [look.string, look.cobalt, look.amber][i]; g.circle([tip + 1, y(k) + up], 6.6, { fill: look.shadow, alpha: 0.34 }).circle([tip, y(k)], 6.4, { fill: g.radial([tip, y(k)], 7, [[0, shade(col, 0.5)], [0.5, col], [1, shade(col, -0.3)]], [tip - 2, y(k) - 2.4]), stroke: look.edge, width: 1.1 }); });
}
