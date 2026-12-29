// Why won’t a zipper close without its slider?  The zipper runs through the middle of the word "close". Where the slider has been, the word is whole. Where it hasn't, the upper halves of the letters ride up with the upper tape and the lower halves go down with the lower one.
import look from "@fields/objects/look.mjs"; import study from "@fields/objects/zipper.mjs"; import { TAU, clamp, lerp, phase, rad, range, smooth } from "@engine/math.mjs";
import { alpha } from "@engine/color.mjs"; import { bent } from "../type.mjs"; import * as hole from "./hole.mjs";
export { look }; export const still = 0.56;
// the way a tape runs past the slider, as the field's own drawing has it: a bend of 27 degrees, a straight piece, and a bend back
const C = 34, R = 130, TH = rad(27), L1 = 100, L3 = 200;
function walk(u) { let x = -C, y = 0, f = 0; if (u <= 0) return [x, -u]; for (const [l, a] of [[R * TH, TH], [L1, 0], [L3, -TH], [1e5, 0]]) { const d = Math.min(u, l), k = a / l; if (Math.abs(a) < 1e-6) { x -= Math.sin(f) * d; y -= Math.cos(f) * d; } else { const g = f + k * d; x += (Math.cos(g) - Math.cos(f)) / k; y -= (Math.sin(g) - Math.sin(f)) / k; f = g; } u -= d; if (u <= 0) break; } return [x, y]; }
/** Where the zipper lies: its line, its scale, and how far the slider runs in the act. */
export const lie = (S) => (S.tall ? { x: 92, y: S.H * 0.47, k: 0.32, from: 0, to: 660 } : { x: 110, y: 456, k: 0.72, from: -100, to: 1400 });
/** The cloth with the slider at s. half 1 is above the zipper, -1 below. */
const cloth = (z, s, half, amp = 1) => { const xs = z.x + s * z.k; return ([x, y]) => { const u = (x - xs) / z.k, d = ((z.y - y) * half) / z.k; if (u <= 0) return [x, y]; const [a, b] = walk(u), up = (-a - C) * z.k * amp * lerp(1, 0.55, smooth((d - 230) / 260)); return [lerp(x, xs - b * z.k, amp), y - half * up]; }; };
const edge = (S, z, s, half, amp = 1) => { const m = cloth(z, s, half, amp), y = z.y - half * C * z.k, far = z.y - half * 3000; return [[S.x0 - 90, far], [S.x0 - 90, y], ...range(90, (i) => m([lerp(z.x + s * z.k - 4, S.x1 + 140, i / 89), y])), [S.x1 + 140, far]]; };
/** The page behind the cloth, seen through the open mouth: space, until the zipper is shut. */
let behind = null; export const show = (f) => { behind = f; };
export const space = (S, c, gas = true) => { S.fill(hole.dark); const { rs, E } = hole.size(S), z = lie(S); c ??= [S.tall ? 262 : 850, z.y]; hole.sky(S, c, E); if (gas) hole.gas(S, c, rs, 1); return c; };
const mouth = (S, z, s, lift) => { const a = edge(S, z, s, 1).slice(2, -1).map(([x, y]) => [x, y - lift]), b = edge(S, z, s, -1).slice(2, -1).map(([x, y]) => [x, y + lift]); return [...a, ...b.reverse()]; };
/** The zipper is drawn once for each place of its slider, on a sheet of its own, and laid on the page as often as it is needed. */
let sheet = null; export const free = () => { sheet = null; };
function lay(S, s, tab, fn, up = 0) {
  const z = lie(S), d = S.dpr * S.k, top = Math.round((z.y - 300 * z.k - S.y0) * d), W = S.canvas.width, H = Math.ceil(600 * z.k * d), key = [W, H, top, s, tab].join(); sheet ??= document.createElement("canvas");
  if (sheet.key !== key) { const c = sheet.getContext("2d"), was = S.ctx; if (sheet.width !== W || sheet.height !== H) { sheet.width = W; sheet.height = H; } c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, W, H); c.setTransform(d, 0, 0, d, -S.x0 * d, -S.y0 * d - top); S.ctx = c; fn(); S.ctx = was; sheet.key = key; }
  S.ctx.save(); S.ctx.setTransform(1, 0, 0, 1, 0, 0); S.ctx.drawImage(sheet, 0, top - Math.round(up * d)); S.ctx.restore();
}
export function paint(S, s, { amp = 1, tab = 0, letters = S.letters("zipper"), lift = 0, ground = look.ground, ink = look.ink, zip = true, open = true } = {}) {
  const z = lie(S), c = S.ctx, halves = [1, -1]; if (lift > 0) { const d = (z.y - lift - S.y0) / S.px, half = (120 * z.k) / S.px; if (d - half > 70) S.band = ground; /* the words pass behind the menu */ S.menu = Math.max(1 - clamp((d + half + 40) / 40), clamp((d - half - 74) / 30)); } // and the zipper wipes it away as it goes over it: 1 is all there
  if (lift <= 0) S.fill(ground); else for (const h of halves) S.in(edge(S, z, s, h).map(([x, y]) => [x, y - h * lift]), () => S.fill(ground));
  if (open && lift <= 0) S.in(mouth(S, z, s, 0), () => behind(S));
  // the field's zipper is long, but a wide screen is longer: at its ends it is drawn again, a whole number of teeth farther on
  const one = (n) => S.study(study, look, { S: s - 36 * n, splay: 0, tab }, { at: [z.x + 36 * n * z.k, z.y], k: z.k, rot: TAU / 4, tall: false }), xs0 = z.x + s * z.k, zipper = () => {
    const far = S.x1 >= z.x + 1250 * z.k, wide = S.x0 < z.x - 150 * z.k; if (!far && !wide) return one(0); const with0 = Math.floor((s + 330) / 36), n = Math.max(20, with0), cut = n > with0 ? Math.max(xs0 + 420 * z.k, z.x + (36 * n + 20) * z.k) : xs0 + 60 * z.k, start = z.x + 20 * z.k, end = far ? cut : S.x1 + 9, piece = (a, b, m) => S.in([[a, S.y0 - 2000], [b, S.y0 - 2000], [b, S.y1 + 2000], [a, S.y1 + 2000]], () => one(m)); if (wide) piece(S.x0 - 9, start, -20); if (s <= 1400) piece(wide ? start : S.x0 - 9, end, 0); else for (let i = 0; start + 720 * i * z.k < end; i++) piece(i || wide ? start + 720 * i * z.k : S.x0 - 9, Math.min(end, start + 720 * (i + 1) * z.k + 0.5), 20 * i); /* on its way to the books the slider runs past the end of the zipper, and the shut part goes on behind it */ if (far) piece(cut, S.x1 + 9, n); };
  // the tapes and their teeth, then the words on the cloth, then the teeth again on top of the words
  if (zip) for (const h of lift > 0 ? halves : [0]) { c.save(); if (h) { const p = new Path2D(); p.rect(S.x0 - 9, h > 0 ? S.y0 - 2000 : z.y, S.W + 18, h > 0 ? z.y - S.y0 + 2000 : 3000); c.translate(0, -h * lift); c.clip(p); } lay(S, s, tab, zipper, h * lift); c.restore(); }
  for (const h of halves) { c.save(); c.translate(0, -h * lift); S.in(edge(S, z, s, h, amp), () => S.ink(bent(letters.filter((l) => l.s > (S.tall ? 110 : 300) || (h > 0) === l.y < z.y), cloth(z, s, h, amp)), ink)); c.restore(); }
  if (zip && lift <= 0) { const xs = z.x + s * z.k, box = new Path2D(); box.rect(S.x0 - 9, z.y - C * z.k * 1.2, xs - S.x0 + 9, C * z.k * 2.4); box.rect(xs - 80 * z.k, z.y - 118 * z.k, 420 * z.k, 236 * z.k); S.in(box, () => lay(S, s, tab, zipper)); }
}
const slide = (S, a) => { const z = lie(S); return lerp(z.from, z.to, phase(a, 0.1, 0.96)); };
export function draw(S, a) { show(space); const s = slide(S, a), z = lie(S); paint(S, s, { tab: phase(a, 0.05, 0.12) }); S.grip = { x: z.x + s * z.k, y: z.y, k: z.k, from: z.x + z.from * z.k, to: z.x + z.to * z.k }; }
/** How far the act is when the slider has gone v of its way: slide() the other way around. */
export const actOf = (v) => 0.1 + (0.5 - Math.sin(Math.asin(1 - 2 * clamp(v)) / 3)) * 0.86;
/** From the black hole: the page is only what lies inside. Two halves of cloth close over it from above and below, with teeth along their edges. */
export function enter(S, b) {
  const z = lie(S), shut = phase(b, 0.06, 0.96), lift = (S.H * 0.64) * (1 - shut) ** 1.15, from = hole.rest(S, 1), to = [S.tall ? 262 : 850, z.y], go = phase(b, 0, 0.7), c = [lerp(from[0], to[0], go), lerp(from[1], to[1], go)], { E } = hole.size(S);
  show((S) => space(S, c)); if (lift > 0.01) { space(S, c, false); hole.words(S, c, E, { ink: 1 - phase(b, 0.5, 0.8) }); hole.gas(S, c, hole.size(S).rs, 1, 1 - phase(b, 0, 0.5)); } paint(S, z.from, { lift }); S.top = z.y - lift > S.y0 + 40 + C * z.k ? (S.H * 0.64 - lift > S.H * 0.2 ? 1 : 0) : 0;
}
/** To the books: the slider runs on, off the page, the zipper is shut from end to end, and the words go out of the cloth. What is left is a page in the color of the book about objects, and client.mjs folds it into that book. */
export function leave(S, b) { show(space); const z = lie(S), out = (S.x1 - z.x) / z.k + 420, s = lerp(z.to, out, phase(b, 0, 0.48)), k = 1 - phase(b, 0.12, 0.5); paint(S, s, { letters: [] }); if (k > 0) S.ink(bent(S.letters("zipper"), cloth(z, s, 1)), alpha(look.ink, k)); }
