// The page the drawings are drawn on. It always has every pixel the screen has. World units: a wide page is 1440 by 900, centered; a tall one is 390 wide and as high as the phone, measured from its top.
import { G } from "@engine/draw.mjs";
/** The styles ask the same question, so words and drawings always agree. */
export const isTall = () => matchMedia("(max-aspect-ratio: 86/100)").matches; // asked afresh each time: in WebKit a saved query can still give the old answer while a phone is being turned
/** A G that leaves the page alone: the site's drawings paint their own ground first, and here the ground is already there. */
class Bare extends G { flood() { return this; } }
export class View {
  constructor(canvas) { this.canvas = canvas; this.ctx = canvas.getContext("2d"); this.t = 0; }
  size(w, h, dpr) {
    this.w = w; this.h = h; this.dpr = dpr; const W = Math.round(w * dpr), H = Math.round(h * dpr); if (this.canvas.width !== W || this.canvas.height !== H) { this.canvas.width = W; this.canvas.height = H; }
    this.tall = isTall(); const [bw, bh] = this.tall ? [390, 844] : [1440, 900]; this.k = this.tall ? Math.min(w / bw, h / 730) : Math.min(w / bw, h / bh); this.px = 1 / this.k;
    this.x0 = bw / 2 - (w / 2) * this.px; this.x1 = bw / 2 + (w / 2) * this.px; this.y0 = this.tall ? 0 : bh / 2 - (h / 2) * this.px; this.y1 = this.y0 + h * this.px; this.box = [this.x0, this.y0, this.x1, this.y1]; this.high = this.y1 - this.y0;
  }
  /** One value for a wide page, another for a tall one. */
  pick(wide, tall) { return this.tall ? tall : wide; }
  /** A point of this page in pixels of its canvas. */
  dot([x, y]) { return [(x - this.x0) * this.k * this.dpr, (y - this.y0) * this.k * this.dpr]; }
  begin() { const c = this.ctx, d = this.dpr * this.k; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; c.clearRect(0, 0, this.canvas.width, this.canvas.height); c.setTransform(d, 0, 0, d, -this.x0 * d, -this.y0 * d); }
  env(look, o) { return { ctx: this.ctx, look, px: this.px, w: this.w, h: this.h, tall: this.tall, view: this.box, t: this.t, pos: 0, thumb: false, since: {}, hands: false, still: false, type: 1, ...o }; }
  /** The drawing kit in a field's colors, with its origin at `at` and k of this page's units to one of its own. */
  in(look, { at = [0, 0], k = 1, rot = 0, bare = true, ...o }, fn) {
    const c = this.ctx, C = Math.cos(-rot), S = Math.sin(-rot), q = [[0, 1], [2, 1], [2, 3], [0, 3]].map(([i, j]) => { const a = (this.box[i] - at[0]) / k, b = (this.box[j] - at[1]) / k; return [a * C - b * S, a * S + b * C]; }), xs = q.map((p) => p[0]), ys = q.map((p) => p[1]);
    const e = this.env(look, { px: this.px / k, view: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], ...o }); c.save(); c.translate(at[0], at[1]); if (rot) c.rotate(rot); c.scale(k, k); const g = new (bare ? Bare : G)(c, e); fn(g, e); c.restore();
  }
}
/** The kit on a canvas of its own, for things that are drawn once. size: how many units across, px: how many pixels. */
export function plate(look, size, pixels, fn) { const c = document.createElement("canvas"); c.width = c.height = pixels; const x = c.getContext("2d"), k = pixels / size; x.setTransform(k, 0, 0, k, pixels / 2, pixels / 2); fn(new G(x, { ctx: x, look, px: 1 / k, w: pixels, h: pixels, view: [-size / 2, -size / 2, size / 2, size / 2], t: 0, thumb: false, since: {} })); return c; }
