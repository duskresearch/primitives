// Why can nothing get out of a black hole, not even light?  The letters stand far behind the hole, and what you see is their light, bent on its way past it.
import look from "@fields/spacetime/look.mjs"; import { blackHole } from "@fields/spacetime/parts.mjs"; import { alpha, mix, shade } from "@engine/color.mjs"; import { clamp, hash, lerp, phase, range, smooth, wobble } from "@engine/math.mjs";
import { letters as bent, seen } from "../lens.mjs"; 
export { look }; export const live = true, still = 0;
const DARK = shade(look.ground, -0.12); export const dark = DARK;
/** We look at it from a little higher and a little lower. sway: how much of that there is */
const pitch = (S, sway = 1) => 9 + 1.5 * sway * wobble(S.t * 0.2, 5);
export const gas = (S, c, rs, disc, sway = 0) => blackHole(S.g(look), look, { at: c, rs, pitch: pitch(S, sway), t: S.t * 0.6, disc });
export const size = (S) => (S.tall ? { rs: 16, E: 64 } : { rs: 35, E: 142 });
/** It keeps clear of the words, and drifts a little while the reader goes by. */
export function path(S, a) { const t = S.t; return S.tall ? [lerp(236, 214, a) + 3 * wobble(t * 0.3, 1), S.H * lerp(0.79, 0.775, a) + 3 * wobble(t * 0.27, 2)] : [lerp(1092, 1050, a) + 6 * wobble(t * 0.3, 1), lerp(688, 672, a) + 6 * wobble(t * 0.27, 2)]; }
let hand = null;
/** It drifts along its way, and follows a hand that reaches for it. */
export function where(S, a) { const p = path(S, a); if (S.calm || !S.ptr) return p; const on = clamp(1 - (S.t - (S.ptrAt ?? -9)) / 2.4); hand ??= p; const to = on > 0 ? [lerp(p[0], S.ptr[0], smooth(on)), lerp(p[1], S.ptr[1], smooth(on))] : p, k = 1 - Math.exp(-(S.dt ?? 0.016) * 3.2); hand = [lerp(hand[0], to[0], k), lerp(hand[1], to[1], k)]; return hand; }
/** In a passage nobody holds it: it goes back to its way. */
export function rest(S, a) { const p = path(S, a), k = 1 - Math.exp(-(S.dt ?? 0.016) * 9); hand = hand ? [lerp(hand[0], p[0], k), lerp(hand[1], p[1], k)] : p; return hand; }
export function sky(S, c, E, k = 1) {
  const g = S.g(look), out = seen(c, E, 1), dots = [[], [], []]; for (let i = 0; i < 240; i++) { const h = hash(i, 3) ** 3, p = out([S.x0 + hash(i, 1) * S.W, S.y0 + hash(i, 2) * (S.y1 - S.y0)]); dots[h > 0.5 ? 2 : h > 0.12 ? 1 : 0].push([p, [p[0] + 0.01, p[1]]]); }
  dots.forEach((d, i) => g.line(d, { stroke: i === 1 ? look.light : look.ink, width: [1, 1.6, 2.4][i], alpha: k * [0.4, 0.6, 0.85][i] }));
}
/** shine: how far out from the hole the letters can be seen (Infinity: all of them). */
export function words(S, c, E, { shine = Infinity, ink = 1 } = {}) {
  const g = S.g(look), p = bent(S.letters("hole"), c, E, 3 * S.px), ring = new Path2D(); ring.arc(c[0], c[1], E, 0, Math.PI * 2); const R = 9 * size(S).E, warm = [[0, mix(look.ink, look.light, 0.75)], [0.12, mix(look.ink, look.light, 0.6)], [0.4, look.ink], [1, look.ink]], fade = (r) => (shine === Infinity ? 1 : clamp((shine - r) / (shine * 0.35)));
  const paint = g.radial(c, R, range(13, (i) => { const u = i / 12; return [u, alpha(u < 0.12 ? warm[0][1] : u < 0.4 ? mix(warm[1][1], look.ink, (u - 0.12) / 0.28) : look.ink, ink * fade(u * R))]; }));
  S.out(ring, () => S.ink(p.out, paint)); S.in(ring, () => { S.ctx.fillStyle = paint; S.ctx.fill(p.back, "evenodd"); });
}
export function draw(S, a) { const { rs, E } = size(S), c = where(S, a); S.fill(DARK); sky(S, c, E); words(S, c, E); blackHole(S.g(look), look, { at: c, rs, pitch: pitch(S), t: S.t * 0.6 }); }
/** From the ball, which has gone dark: it is the hole. First the stars, then its light bends into a disc. That light runs out over the page, there are letters in it, and as they come they begin to bend. */
export function enter(S, v) {
  const { rs, E } = size(S), c = rest(S, 0), disc = phase(v, 0.1, 0.62), far = phase(v, 0.56, 0.98), wide = Math.hypot(Math.max(c[0] - S.x0, S.x1 - c[0]), c[1] - S.y0) * 1.6;
  S.fill(DARK); sky(S, c, E, phase(v, 0, 0.2)); if (far > 0) words(S, c, E * lerp(0.12, 1, phase(v, 0.62, 1)), { shine: far < 1 ? wide * far : Infinity });
  S.g(look).circle(c, rs * 2.6, { fill: look.shadow }); if (disc > 0) blackHole(S.g(look), look, { at: c, rs, pitch: lerp(48, pitch(S), phase(v, 0.1, 0.7)), t: S.t * 0.6, disc });
}
