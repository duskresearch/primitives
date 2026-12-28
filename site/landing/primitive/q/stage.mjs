// The one canvas behind the questions. It always has every pixel the screen has. World units: a wide page is 1440 by 900, centered; a tall one is 390 wide and as high as the phone, measured from its top.
import { G } from "@engine/draw.mjs"; import { BOX, SETS, yOf } from "./sets.mjs"; import { set } from "./type.mjs";
/** A G that leaves the page alone: the drawings of the site paint their own ground first, and here the ground is already there. */
class Bare extends G { flood() { return this; } }
export class Page {
  constructor(canvas) { this.canvas = canvas; this.ctx = canvas.getContext("2d"); this.t = 0; this.sets = {}; }
  size(w, h, safe, dpr) {
    this.w = w; this.h = h; this.dpr = dpr; const W = Math.round(w * dpr), H = Math.round(h * dpr); if (this.canvas.width !== W || this.canvas.height !== H) { this.canvas.width = W; this.canvas.height = H; }
    this.tall = matchMedia("(max-aspect-ratio: 86/100)").matches; const [bw, bh] = this.tall ? BOX.tall : BOX.wide; this.k = this.tall ? Math.min(w / bw, safe / 730) : Math.min(w / bw, safe / ((this.low = matchMedia("(max-height:520px)").matches) ? 1030 : bh)); this.px = 1 / this.k; this.safe = safe;
    this.x0 = bw / 2 - (w / 2) * this.px; this.x1 = bw / 2 + (w / 2) * this.px; this.y0 = this.tall ? 0 : bh / 2 - (safe / 2 + (this.low ? 2 : 0)) * this.px; /* on a phone held sideways the words keep clear of the menu and of the label below them, as in style.css */ this.y1 = this.y0 + h * this.px; this.foot = this.y0 + safe * this.px; this.H = safe * this.px; this.W = w * this.px; this.cx = bw / 2; this.cy = this.y0 + this.H / 2; this.sets = {};
  }
  /** The letters of a question, where they stand on this page. */
  letters(id) { return (this.sets[id] ??= SETS[id][this.tall ? "tall" : "wide"].flatMap((l, i) => set({ ...l, y: yOf(l.y, this.H) }, i))); }
  begin() { const c = this.ctx; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = "source-over"; this.home(); }
  clear() { const c = this.ctx; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, this.canvas.width, this.canvas.height); c.restore(); }
  home(dx = 0, dy = 0) { const d = this.dpr * this.k; this.ctx.setTransform(d, 0, 0, d, -this.x0 * d + dx * d, -this.y0 * d + dy * d); }
  get view() { return [this.x0, this.y0, this.x1, this.y1]; }
  env(look, o = {}) { return { ctx: this.ctx, look, px: this.px, w: this.w, h: this.h, tall: this.tall, view: this.view, t: this.t, pos: 0, thumb: false, since: {}, hands: false, still: false, type: 1, ...o }; }
  /** The drawing kit on this page, in a field's colors. */
  g(look, o) { return new G(this.ctx, this.env(look, o)); }
  fill(paint, box = this.view) { const c = this.ctx; c.fillStyle = paint; c.fillRect(box[0] - 1, box[1] - 1, box[2] - box[0] + 2, box[3] - box[1] + 2); }
  ink(path, paint) { this.ctx.fillStyle = paint; this.ctx.fill(path); }
  /** fn inside a clip. A clip can be a Path2D or a list of points. */
  in(clip, fn, rule = "nonzero") { const c = this.ctx; c.save(); if (clip instanceof Path2D) c.clip(clip, rule); else { c.beginPath(); clip.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); c.closePath(); c.clip(rule); } fn(); c.restore(); }
  /** Everything but the clip. */
  out(path, fn) { const p = new Path2D(); const [a, b, c, d] = this.view; p.rect(a - 900, b - 900, c - a + 1800, d - b + 1800); p.addPath(path); this.in(p, fn, "evenodd"); }
  /** One of the site's own studies, drawn with my numbers. at: where its origin goes, k: how many of my units one of its units is. */
  study(study, look, state, { at = [0, 0], k = 1, rot = 0, t = this.t, bare = true, tall = this.tall, ...env } = {}) {
    const c = this.ctx, C = Math.cos(-rot), S = Math.sin(-rot), q = [[this.x0, this.y0], [this.x1, this.y0], [this.x1, this.y1], [this.x0, this.y1]].map(([x, y]) => { const a = (x - at[0]) / k, b = (y - at[1]) / k; return [a * C - b * S, a * S + b * C]; }), xs = q.map((p) => p[0]), ys = q.map((p) => p[1]);
    const e = this.env(look, { px: this.px / k, view: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], t, tall, ...env }); for (const b of study.buttons ?? []) e.since[b.name] ??= Infinity;
    c.save(); c.translate(at[0], at[1]); c.rotate(rot); c.scale(k, k); study.draw(new (bare ? Bare : G)(c, e), { ...study.opening, ...state }, e); c.restore();
  }
}
