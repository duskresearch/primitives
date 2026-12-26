// The real SHA-256, kept short, with every round written down so the drawing can show them.
import { clamp, polar, rad, range } from "../../engine/math.mjs";
import { shade } from "../../engine/color.mjs";
const PRIMES = []; for (let n = 2; PRIMES.length < 64; n++) if (PRIMES.every((p) => n % p)) PRIMES.push(n);
const part32 = (x) => Math.floor((x - Math.floor(x)) * 2 ** 32) | 0, K = PRIMES.map((p) => part32(Math.cbrt(p))), START = PRIMES.slice(0, 8).map((p) => part32(Math.sqrt(p))), rot = (x, n) => (x >>> n) | (x << (32 - n));
const round = ([a, b, c, d, e, f, g, h], w, i) => { const t1 = (h + (rot(e, 6) ^ rot(e, 11) ^ rot(e, 25)) + ((e & f) ^ (~e & g)) + K[i] + w) | 0, t2 = ((rot(a, 2) ^ rot(a, 13) ^ rot(a, 22)) + ((a & b) ^ (a & c) ^ (b & c))) | 0; return [(t1 + t2) | 0, a, b, c, (d + t1) | 0, e, f, g]; };
const bitsOf = (state) => state.flatMap((v) => range(32, (i) => (v >>> (31 - i)) & 1)), memo = new Map(), keep = (key, make) => { let v = memo.get(key); if (!v) { if (memo.size > 400) memo.clear(); memo.set(key, (v = make())); } return v; };
/** run(word): { pins: the 256 pins after 0, 1 ... 64 rounds, and at 65 the finished fingerprint, hex: the same 66 written down }. One block, so up to 55 letters. */
export const run = (word) => keep(word, () => {
  const b = [...word].map((c) => c.charCodeAt(0)), L = b.length * 8; b.push(128); while (b.length < 60) b.push(0); b.push(0, 0, L >> 8, L & 255);
  const W = range(16, (i) => (b[4 * i] << 24) | (b[4 * i + 1] << 16) | (b[4 * i + 2] << 8) | b[4 * i + 3]);
  for (let i = 16; i < 64; i++) { const p = W[i - 15], q = W[i - 2]; W.push((W[i - 16] + (rot(p, 7) ^ rot(p, 18) ^ (p >>> 3)) + W[i - 7] + (rot(q, 17) ^ rot(q, 19) ^ (q >>> 10))) | 0); }
  const S = [START]; for (let i = 0; i < 64; i++) S.push(round(S[i], W[i], i)); S.push(S[64].map((v, i) => (v + START[i]) | 0));
  return { W, S, pins: S.map(bitsOf), hex: S.map((s) => s.map((v) => (v >>> 0).toString(16).padStart(8, "0")).join("")) };
});
/** The finished fingerprint of a text of any length: { pins, hex }. The text goes in 64 letters at a time, and each lot starts from where the last one stopped. */
export const whole = (text) => keep("#" + text, () => {
  const b = [...text].map((c) => c.charCodeAt(0)), L = b.length * 8; b.push(128); while (b.length % 64 !== 56) b.push(0); b.push(0, 0, 0, 0, L >>> 24, (L >> 16) & 255, (L >> 8) & 255, L & 255); let H = START;
  for (let o = 0; o < b.length; o += 64) { const W = range(16, (i) => (b[o + 4 * i] << 24) | (b[o + 4 * i + 1] << 16) | (b[o + 4 * i + 2] << 8) | b[o + 4 * i + 3]); for (let i = 16; i < 64; i++) { const p = W[i - 15], q = W[i - 2]; W.push((W[i - 16] + (rot(p, 7) ^ rot(p, 18) ^ (p >>> 3)) + W[i - 7] + (rot(q, 17) ^ rot(q, 19) ^ (q >>> 10))) | 0); } let s = H; for (let i = 0; i < 64; i++) s = round(s, W[i], i); H = s.map((v, i) => (v + H[i]) | 0); }
  return { pins: bitsOf(H), hex: H.map((v) => (v >>> 0).toString(16).padStart(8, "0")).join("") };
});
/** Which pins differ between two words after round k. */
export const moved = (a, b, k) => keep(`${a}/${b}/${k}`, () => { const p = run(a).pins[k], q = run(b).pins[k]; return p.flatMap((v, i) => (v !== q[i] ? [i] : [])); });
/** The way a change travels in round k + 1: [[from pin, to pin], ...]. Each changed pin is flipped alone, to see which pins it flips in turn. */
export const threads = (a, b, k) => keep(`${a}>${b}>${k}`, () => {
  const A = run(a), next = new Set(moved(a, b, k + 1)), base = bitsOf(round(A.S[k], A.W[k], k));
  return moved(a, b, k).flatMap((i) => { const s = [...A.S[k]]; s[i >> 5] ^= 1 << (31 - (i & 31)); return bitsOf(round(s, A.W[k], k)).flatMap((v, j) => (v !== base[j] && next.has(j) ? [[i, j]] : [])); });
});
export const slab = (W, H, r, n = 6) => { const x = W / 2, y = H / 2; return [[x - r, y - r, 0], [r - x, y - r, 90], [r - x, r - y, 180], [x - r, r - y, 270]].flatMap(([a, b, d]) => range(n + 1, (i) => polar(r, rad(d + (90 * i) / n), [a, b]))); };
/** Draw on a plane in space right away: origin, and the directions of its x and y axes. */
export function plane(w, o, u, v, draw) {
  const g = w.g, a = w.p(o), b = w.p(o.map((c, i) => c + u[i])), c = w.p(o.map((q, i) => q + v[i])), m = [b[0] - a[0], b[1] - a[1], c[0] - a[0], c[1] - a[1]], area = Math.abs(m[0] * m[3] - m[1] * m[2]), px = g.px; if (area < 1e-3) return;
  g.ctx.save(); g.ctx.transform(...m, a[0], a[1]); g.px = px / Math.sqrt(area); draw(g); g.ctx.restore(); g.px = px;
}

// ---- The book: a public domain page from 1865, about a book without pictures. One letter in it is wrong.
const PAGE = `Alice was beginning to get very tired of sitting by her sister on the bank, and of having nothing to do: once or twice she had peeped into the book her sister was reading, but it had no pictures or conversations in it, "and what is the use of a book," thought Alice "without pictures or conversations?" So she was considering in her own mind (as well as she could, for the hot day made her feel very sleepy and stupid), whether the pleasure of making a daisy-chain would be worth the trouble of getting up and picking the daisies, when suddenly a White Rabbit with pink eyes ran`;
const LINES = PAGE.split(" ").reduce((out, word) => { const n = out.length - 1; out[n].length + word.length < 35 ? (out[n] += (out[n] ? " " : "") + word) : out.push(word); return out; }, [""]), SPOT = LINES.findIndex((l) => l.includes("Rabbit")), CHAR = LINES[SPOT].indexOf("Rabbit") + 4;
const RIGHT = whole(LINES.join(" ")), BAD = whole(LINES.map((l, i) => (i === SPOT ? l.slice(0, CHAR) + "e" + l.slice(CHAR + 1) : l)).join(" "));
export const BOOK = { pins: BAD.pins, off: BAD.pins.map((v, i) => (v !== RIGHT.pins[i] ? 1 : 0)) }; // off: the pins that one wrong letter moved
/** The paper that carries the book: up out of the slot, over the wheels, and away over the floor. fed: 0 to 1. It shows what the machine has read. */
export function scroll(w, look, { at, y: Y, z: Z, r: R, lip, read, fed }) {
  if (fed < 1e-5) return; const g = w.g, r = R + 4, back = 15, arc = rad(lip + back) * r, drop = Z + r * Math.cos(rad(back)) - 3, slope = drop / Math.sin(rad(back)), all = arc + slope + 900, end = fed * all, X = 268, L = 42, s0 = rad(lip - read) * r;
  const spot = (s) => { if (s < arc) { const a = rad(lip) - s / r; return { y: Y - r * Math.sin(a), z: Z + r * Math.cos(a), a }; } const q = Math.min(s - arc, slope), a = -rad(back), y = Y + r * Math.sin(rad(back)) + q * Math.cos(a); return s - arc <= slope ? { y, z: 3 + drop - q * Math.sin(-a), a } : { y: y + s - arc - slope, z: 3, a: 0 }; };
  const p = (s, x) => { const q = spot(s); return w.p([at[0] + x, at[1] + q.y, q.z]); }, cuts = [...range(19, (i) => (i / 18) * arc), arc + slope, all].map((s) => Math.min(s, end)).filter((s, i, l) => !i || s > l[i - 1]), rim = [...cuts.map((s) => p(s, -X)), ...[...cuts].reverse().map((s) => p(s, X))];
  const lift = Math.min(1, end / 160); g.poly(rim.map(([x, y]) => [x + 12 * lift, y + 15 * lift]), { fill: look.shadow, alpha: 0.4 * lift });
  cuts.slice(1).forEach((s, i) => { const { a } = spot((s + cuts[i]) / 2), c = shade(look.paper, clamp(w.tone ? (0.635 * Math.sin(a) + 0.719 * Math.cos(a) - 0.86) * 0.4 : 0, -0.3, 0.1)); g.poly([p(cuts[i], -X), p(cuts[i], X), p(s, X), p(s, -X)], { fill: c, stroke: c, width: 0.8 }); });
  g.poly(rim, { stroke: look.edge, width: 1.1 });
  LINES.forEach((line, i) => { const s = s0 + (LINES.length - 1 - i) * L - (1 - fed) * all; if (s < 14 || s > end - 14) return; const q = spot(s), o = [at[0], at[1] + q.y, q.z], x0 = -238, z = 31;
    plane(w, o, [1, 0, 0], [0, -Math.cos(q.a), -Math.sin(q.a)], () => { const say = (t, x, fill, weight = 500) => g.type(t, [x, 10], z, { fill, anchor: "left", base: "alphabetic", weight }); if (i !== SPOT) return say(line, x0, look.edge); const a = line.slice(0, CHAR), m = x0 + g.measure(a, z), n = g.measure("e", z); say(a, x0, look.edge); g.rect(m - 0.8, -13, n + 1.6, 29, { r: 3, fill: look.coral }); say("e", m, look.paper); say(line.slice(CHAR + 1), m + n, look.edge); }); });
}
