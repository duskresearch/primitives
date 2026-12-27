// The drawing surface every primitive and film draws on: Canvas 2D with a few habits built in.
// Coordinates are world units. `width` is a pen weight in screen pixels, so outlines stay fine at any zoom.
// `thick` is a physical thickness in world units, for yarn, rope, wire and beams of light.
import { alpha as see, mix } from "./color.mjs";
import { curl } from "./text.mjs";
import { TAU, add, angle, dist, lerp, perp, sub, unit } from "./math.mjs";

export const SANS = '"Libre Franklin", "Helvetica Neue", Arial, sans-serif';
export const SERIF = '"EB Garamond", Garamond, Georgia, serif';

export class G {
  /** env: { ctx, look, px, view:[x0,y0,x1,y1], w, h, tall, ... }. px is one screen pixel in world units. */
  constructor(ctx, env) { this.ctx = ctx; this.env = env; this.px = env.px; this.look = env.look; this.ink = env.look.ink; }

  /** firm: join the end to the beginning with closePath. Chrome measures the whole path again at every closePath, which makes a shape of
   *  many small rings very slow, so a line back to the start does the same wherever the seam can't be seen. */
  _path(shape, close, firm = true) {
    const c = this.ctx;
    if (typeof shape === "string") return new Path2D(shape);
    c.beginPath();
    const lines = Array.isArray(shape[0]?.[0]) ? shape : [shape];
    for (const pts of lines) {
      if (pts.length === 2 && this.px < 1e-3) { c.moveTo(pts[0][0], pts[0][1]); c.lineTo((pts[0][0] + pts[1][0]) / 2, (pts[0][1] + pts[1][1]) / 2); c.lineTo(pts[1][0], pts[1][1]); if (close) c.closePath(); continue; } // far zoomed in, Safari takes a short straight line for a point and leaves it out
      for (let i = 0; i < pts.length; i++) i ? c.lineTo(pts[i][0], pts[i][1]) : c.moveTo(pts[i][0], pts[i][1]);
      if (close && pts.length) firm ? c.closePath() : c.lineTo(pts[0][0], pts[0][1]);
    }
    return null;
  }
  _paint(o, p) {
    const c = this.ctx, a = o.alpha ?? 1;
    if (a <= 0.003 || c.globalAlpha * a < 0.001) return; // too faint to change a pixel, and Safari on an iPhone paints a gradient this faint as solid white
    const soft = a < 1 || o.blend;
    if (soft) { c.save(); c.globalAlpha *= a; if (o.blend) c.globalCompositeOperation = o.blend; }
    if (o.fill) { c.fillStyle = o.fill; const rule = o.rule ?? "nonzero"; p ? c.fill(p, rule) : c.fill(rule); }
    if (o.stroke) {
      c.strokeStyle = o.stroke; c.lineWidth = o.thick ?? (o.width ?? 1) * this.px;
      c.lineCap = o.cap ?? "round"; c.lineJoin = o.join ?? "round"; c.miterLimit = 6;
      if (o.dash) { const k = o.thick ? 1 : this.px; c.setLineDash(o.dash.map((d) => d * k)); c.lineDashOffset = (o.dashAt ?? 0) * k; }
      p ? c.stroke(p) : c.stroke();
      if (o.dash) c.setLineDash([]);
    }
    if (soft) c.restore();
  }
  /** Closed shape from points, from a list of rings (use rule:"evenodd" for holes), or from an SVG path string. */
  poly(shape, o = {}) { if (!shape.length) return this; const p = this._path(shape, true, !!(o.stroke && ((o.cap && o.cap !== "round") || (o.join && o.join !== "round")))); this._paint(o, p); return this; }
  /** Open line through points, or an SVG path string. */
  line(shape, o = {}) { if (!shape.length) return this; const p = this._path(shape, false); this._paint({ stroke: this.ink, ...o }, p); return this; }
  circle(c, r, o = {}) { if (r <= 0) return this; const x = this.ctx; x.beginPath(); x.arc(c[0], c[1], r, 0, TAU); this._paint(o); return this; }
  ellipse(c, rx, ry, o = {}, rot = 0) { if (rx <= 0 || ry <= 0) return this; const x = this.ctx; x.beginPath(); x.ellipse(c[0], c[1], rx, ry, rot, 0, TAU); this._paint(o); return this; }
  arc(c, r, a, b, o = {}) { if (r <= 0) return this; const x = this.ctx; x.beginPath(); x.arc(c[0], c[1], r, a, b, b < a); this._paint({ stroke: o.fill ? undefined : this.ink, ...o }); return this; }
  /** Slice of a circle. */
  wedge(c, r, a, b, o = {}) { if (r <= 0) return this; const x = this.ctx; x.beginPath(); x.moveTo(c[0], c[1]); x.arc(c[0], c[1], r, a, b, b < a); x.closePath(); this._paint(o); return this; }
  rect(x, y, w, h, o = {}) { const c = this.ctx; c.beginPath(); o.r ? c.roundRect(x, y, w, h, o.r) : c.rect(x, y, w, h); this._paint(o); return this; }
  dot(c, r = 3, fill = this.ink, o = {}) { return this.circle(c, r * this.px, { fill, ...o }); }

  /** Draw with a transform, clip, transparency or blend: g.with({ at, rot, scale, clip, alpha, blend }, () => {...}) */
  with(o, fn) {
    if ((o.alpha ?? 1) <= 0.003 || this.ctx.globalAlpha * (o.alpha ?? 1) < 0.001) return this;
    const c = this.ctx, px = this.px;
    c.save();
    if (o.clip) { const p = this._path(o.clip, true, false); p ? c.clip(p, o.rule ?? "nonzero") : c.clip(o.rule ?? "nonzero"); }
    if (o.at) c.translate(o.at[0], o.at[1]);
    if (o.rot) c.rotate(o.rot);
    if (o.scale != null) { const [sx, sy] = Array.isArray(o.scale) ? o.scale : [o.scale, o.scale]; c.scale(sx || 1e-6, sy || 1e-6); this.px = px / (Math.abs(sx * sy) ** 0.5 || 1); }
    if (o.alpha != null) c.globalAlpha *= o.alpha;
    if (o.blend) c.globalCompositeOperation = o.blend;
    fn(this);
    c.restore();
    this.px = px;
    return this;
  }

  // Paints
  linear(a, b, stops) { const q = this.ctx.createLinearGradient(a[0], a[1], b[0], b[1]); for (const [t, c] of stops) q.addColorStop(Math.min(1, Math.max(0, t)), c); return q; }
  radial(c, r, stops, from = c, r0 = 0) { const q = this.ctx.createRadialGradient(from[0], from[1], r0, c[0], c[1], Math.max(r, 1e-6)); for (const [t, k] of stops) q.addColorStop(Math.min(1, Math.max(0, t)), k); return q; }

  // Light
  /** A soft pool of light. Adds on dark grounds, so overlapping lights build up. */
  glow(c, r, color, strength = 0.6) { if (strength <= 0 || r <= 0) return this; return this.circle(c, r, { fill: this.radial(c, r, [[0, see(color, strength)], [0.35, see(color, strength * 0.42)], [0.7, see(color, strength * 0.1)], [1, see(color, 0)]]), blend: this.look.dark ? "screen" : undefined }); }
  /** A beam or glowing wire: wide faint passes under a bright core. */
  beam(pts, color, o = {}) {
    const { thick = 3 * this.px, glow = 1, alpha = 1, core } = o, blend = this.look.dark ? "screen" : undefined;
    for (const [k, a] of [[9, 0.035], [5, 0.07], [2.6, 0.14]]) if (glow) this.line(pts, { stroke: color, thick: thick * k, alpha: a * glow * alpha, blend, cap: "butt" });
    return this.line(pts, { stroke: core ?? (this.look.dark ? mix(color, "#fffaf0", 0.45) : color), thick, alpha });
  }
  /** Contact shadow on the ground under a thing. */
  shadow(c, rx, ry = rx * 0.3, strength = 0.35) {
    const k = this.look.shadow ?? this.ink;
    return this.with({ at: c, scale: [1, ry / rx] }, () => this.circle([0, 0], rx, { fill: this.radial([0, 0], rx, [[0, see(k, strength)], [0.55, see(k, strength * 0.55)], [1, see(k, 0)]]) }));
  }
  /** Section lines across a cut face, as on an engineering drawing. */
  hatch(clip, o = {}) {
    const { gap = 7 * this.px, slope = -Math.PI / 4, stroke = this.ink, width = 0.8, alpha = 0.55, rule } = o;
    const all = Array.isArray(clip[0]?.[0]) ? clip.flat() : clip;
    const xs = all.map((p) => p[0]), ys = all.map((p) => p[1]), a = [Math.min(...xs), Math.min(...ys)], b = [Math.max(...xs), Math.max(...ys)], m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], R = dist(a, b) / 2 + gap;
    const d = [Math.cos(slope), Math.sin(slope)], n = perp(d), lines = [];
    // anchored to the origin so the lines hold still when the shape moves
    const off = (m[0] * n[0] + m[1] * n[1]) % gap;
    for (let k = -R - off; k < R; k += gap) { const q = add(m, n, k); lines.push([add(q, d, -R), add(q, d, R)]); }
    return this.with({ clip, rule }, () => this.line(lines, { stroke, width, alpha, cap: "butt" }));
  }

  // Marks
  arrow(a, b, o = {}) {
    const { head = 9, width = 1.6, stroke = this.ink, both = false, thick } = o, h = thick ? thick * 3 : head * this.px;
    if (dist(a, b) < h * 0.4) return this;
    const tip = (from, to) => { const d = unit(sub(to, from)), n = perp(d), k = add(to, d, -h); this.poly([to, add(k, n, h * 0.42), add(k, d, h * 0.22), add(k, n, -h * 0.42)], { fill: stroke, alpha: o.alpha }); return add(to, d, -h * 0.7); };
    const end = tip(a, b), start = both ? tip(b, a) : a;
    return this.line([start, end], { stroke, width, thick, alpha: o.alpha, dash: o.dash, cap: "butt" });
  }
  /** A bent arrow around a center. */
  spin(c, r, a, b, o = {}) {
    const { stroke = this.ink, width = 1.6, head = 9 } = o, h = head * this.px, s = Math.sign(b - a) || 1, e = [c[0] + r * Math.cos(b), c[1] + r * Math.sin(b)], back = (h * 0.8) / r;
    this.arc(c, r, a, b - s * back * 0.8, { stroke, width, alpha: o.alpha, dash: o.dash });
    const q = b - s * back, m = [c[0] + r * Math.cos(q), c[1] + r * Math.sin(q)], d = unit(sub(e, m)), n = perp(d);
    return this.poly([e, add(m, n, h * 0.42), add(m, n, -h * 0.42)], { fill: stroke, alpha: o.alpha });
  }
  /** A dimension line with end ticks and a number in the middle. */
  dim(a, b, text, o = {}) {
    const { off = 0, stroke = this.look.soft ?? this.ink, alpha = 1, size = 13 } = o, d = unit(sub(b, a)), n = perp(d), A = add(a, n, off), B = add(b, n, off), t = 5 * this.px;
    if (alpha <= 0) return this;
    this.line([[A, B], [add(A, n, -t), add(A, n, t)], [add(B, n, -t), add(B, n, t)]], { stroke, width: 1, alpha });
    if (off) this.line([[a, A], [b, B]], { stroke, width: 0.7, alpha: alpha * 0.5, dash: [2, 4] });
    if (text != null) { const m = [lerp(A[0], B[0], 0.5), lerp(A[1], B[1], 0.5)], horizontal = Math.abs(d[0]) > Math.abs(d[1]); this.label(text, add(m, horizontal ? [0, 1] : [1, 0], (horizontal ? (o.above ? -11 : 13) : 12) * this.px), { size, alpha, anchor: horizontal ? "middle" : "start", color: o.color, halo: o.halo }); }
    return this;
  }
  /** Small label, always the same size on screen (12px or more). `to` draws a fine leader to a point. */
  label(text, at, o = {}) {
    const { size = 13, anchor = "middle", alpha = 1, color = this.look.ink, serif = false, italic = false, bold = false, to, halo } = o;
    if (alpha <= 0.01 || text == null || text === "" || this.env.thumb) return this;
    const c = this.ctx, k = this.px * Math.max(12, size) * (this.env.type ?? 1);
    c.save(); c.globalAlpha *= alpha;
    if (to) { c.strokeStyle = this.look.soft ?? color; c.lineWidth = this.px; c.beginPath(); const s = [at[0] + (anchor === "start" ? -6 : anchor === "end" ? 6 : 0) * this.px, at[1] + (anchor === "middle" ? (to[1] > at[1] ? 9 : -9) * this.px : 0)]; c.moveTo(s[0], s[1]); c.lineTo(to[0], to[1]); c.stroke(); c.fillStyle = this.look.soft ?? color; c.beginPath(); c.arc(to[0], to[1], 2 * this.px, 0, TAU); c.fill(); }
    c.font = `${italic ? "italic " : ""}${bold ? 600 : serif ? 500 : 450} ${k}px ${serif ? SERIF : SANS}`;
    c.textAlign = anchor === "middle" ? "center" : anchor === "end" ? "right" : "left"; c.textBaseline = "middle";
    const lines = curl(text).split("\n");
    if (this.env.audit && c.globalAlpha > 0.3) { const w = Math.max(...lines.map((l) => c.measureText(l).width)), H = lines.length * k * 1.25, x0 = at[0] - (anchor === "middle" ? w / 2 : anchor === "end" ? w : 0), M = c.getTransform(), q = (x, y) => { const v = M.transformPoint({ x, y }); return [v.x, v.y]; }, a = q(x0, at[1] - H / 2), b = q(x0 + w, at[1] + H / 2); this.env.audit.push({ text: String(text).replace(/\n/g, " / "), box: [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[0], b[0]), Math.max(a[1], b[1])], size: k * Math.hypot(M.a, M.b) }); }
    lines.forEach((l, i) => { const y = at[1] + (i - (lines.length - 1) / 2) * k * 1.25; if (halo) { c.strokeStyle = halo === true ? this.look.ground : halo; c.lineWidth = 5 * this.px; c.lineJoin = "round"; c.strokeText(l, at[0], y); } c.fillStyle = color; c.fillText(l, at[0], y); });
    c.restore();
    return this;
  }
  /** Lettering that belongs to the drawing and scales with it: engraving on a dial, a letter as an object. */
  type(text, at, size, o = {}) {
    const { font = SERIF, weight = 500, italic = false, fill = this.ink, anchor = "center", base = "middle", rot = 0, alpha = 1, stroke, width = 1, track = 0 } = o, c = this.ctx;
    if (alpha <= 0.003) return this;
    text = curl(text); c.save(); c.globalAlpha *= alpha; c.translate(at[0], at[1]); if (rot) c.rotate(rot);
    c.font = `${italic ? "italic " : ""}${weight} ${size}px ${font}`; c.textAlign = anchor === "middle" ? "center" : anchor; c.textBaseline = base; if ("letterSpacing" in c) c.letterSpacing = track + "px";
    if (fill) { c.fillStyle = fill; c.fillText(text, 0, 0); }
    if (stroke) { c.strokeStyle = stroke; c.lineWidth = width * this.px; c.lineJoin = "round"; c.strokeText(text, 0, 0); }
    c.restore();
    return this;
  }
  measure(text, size, o = {}) { const c = this.ctx; c.save(); c.font = `${o.italic ? "italic " : ""}${o.weight ?? 500} ${size}px ${o.font ?? SERIF}`; if ("letterSpacing" in c) c.letterSpacing = (o.track ?? 0) + "px"; const w = c.measureText(curl(text)).width; c.restore(); return w; }
  /** Fill everything the reader can see. */
  flood(paint, o = {}) { const [x0, y0, x1, y1] = this.env.view; return this.rect(x0 - 1, y0 - 1, x1 - x0 + 2, y1 - y0 + 2, { fill: paint, ...o }); }

  // Things that turn up everywhere
  /** Yarn, rope or cable seen from the side: body, outline, twist lines and a lit edge. */
  cord(pts, thick, color, o = {}) {
    const { edge = this.look.edge ?? this.ink, twist = 0, light = 0.35, outline = 1 } = o;
    if (pts.length < 2) return this;
    const cap = o.cap ?? "butt";
    if (outline) this.line(pts, { stroke: edge, thick: thick + 2 * outline * this.px, cap });
    this.line(pts, { stroke: color, thick, cap });
    if (twist) {
      const marks = []; let run = o.twistAt ?? 0;
      for (let i = 1; i < pts.length; i++) { const L = dist(pts[i - 1], pts[i]), d = unit(sub(pts[i], pts[i - 1])), n = perp(d); for (let s = twist - (run % twist); s < L; s += twist) { const q = add(pts[i - 1], d, s); marks.push([add(add(q, n, -thick * 0.46), d, -thick * 0.32), add(add(q, n, thick * 0.46), d, thick * 0.32)]); } run += L; }
      this.line(marks, { stroke: edge, width: 0.9, alpha: 0.5, cap: "butt" });
    }
    if (light) this.line(pts.map((p, i) => { const q = pts[Math.min(i + 1, pts.length - 1)], r = pts[Math.max(i - 1, 0)], n = perp(unit(sub(q, r))); const s = n[1] > 0 ? -1 : 1; return add(p, n, s * thick * 0.24); }), { stroke: "#fffaf0", thick: thick * 0.14, alpha: light, cap });
    return this;
  }
  /** A coil spring between two points, seen from the side. */
  spring(a, b, o = {}) {
    const { turns = 9, r = 14, color = this.ink, thick = 3, edge = this.look.edge ?? this.ink } = o, L = dist(a, b), d = unit(sub(b, a)), n = perp(d), lead = Math.min(L * 0.08, r), pts = [];
    const N = turns * 24, at = (i) => { const t = i / N, u = lead + (L - 2 * lead) * t, w = t * turns * TAU; return { p: add(add(a, d, u + Math.cos(w) * r * 0.22 - r * 0.22), n, Math.sin(w) * r), back: Math.cos(w) < 0 }; };
    for (let i = 0; i <= N; i++) pts.push(at(i));
    const run = (back) => { let cur = [], out = []; pts.forEach((q, i) => { if (q.back === back) cur.push(q.p); else if (cur.length) { cur.push(q.p); out.push(cur); cur = []; } }); if (cur.length) out.push(cur); return out; };
    const paint = (lines, c) => { this.line(lines, { stroke: edge, thick: thick + 2 * this.px, cap: "butt" }); this.line(lines, { stroke: c, thick, cap: "butt" }); };
    this.line([a, pts[0].p], { stroke: color, thick }); paint(run(true), mix(color, this.look.ink, 0.35)); paint(run(false), color); this.line([pts.at(-1).p, b], { stroke: color, thick });
    return this;
  }
}
export { angle };
