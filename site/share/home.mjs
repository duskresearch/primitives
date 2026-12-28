// Runs in the browser: the cards of the pages that have no drawing of their own. The front page shows its eight painted pieces, drawn with its own code (site/landing/primitive), and the Index a wall of drawings.
import { clamp, lerp, smooth, smoother } from "../engine/math.mjs"; import { mix, contrast } from "../engine/color.mjs"; import { View } from "../landing/primitive/view.mjs"; import { INK, N, PAPER, dot, slerp } from "../landing/primitive/solids.mjs"; import { tracer } from "../landing/primitive/trace.mjs"; import { ink } from "../landing/primitive/ink.mjs"; import { scene } from "../landing/primitive/story.mjs"; import fallWide from "../landing/primitive/fall-wide.mjs";
import { H, LOW, M, W, faces, markWord, say, setWords, spotsFor } from "./draw.mjs";
const CREAM = "#efe6d2", VIEW = 2 / 3, canvas = (w, h) => { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; };
const bytes = (() => { const s = atob(fallWide.data), u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return new Int16Array(u.buffer); })();
/** The pieces s seconds after the first of them was let go (as in client.mjs). */
function fallen(s) { const f = clamp(s * 30, 0, fallWide.n - 1), a = Math.floor(f), b = Math.min(fallWide.n - 1, a + 1), g = f - a, P = [], Q = []; for (let i = 0; i < N; i++) { const r = (n) => { const o = (n * 8 + i) * 6, q = [0, 1, 2].map((k) => bytes[o + 3 + k] / 32000); return [[0, 1, 2].map((k) => bytes[o + k] / 24), [...q, Math.sqrt(Math.max(0, 1 - q[0] ** 2 - q[1] ** 2 - q[2] ** 2))]]; }, [p0, q0] = r(a), [p1, q1] = r(b); P.push(p0.map((v, k) => (s < fallWide.on[i] ? v + (k === 2 ? 900 : 0) : lerp(v, p1[k], g)))); Q.push(slerp(q0, q1, g)); } return { P, Q }; }

/** What the front page shows. stop: the place in the front page's story. way: [second, place], and between two of them the pieces fly. view: [zoom, right, down], then: the view at later places, when the words are gone. */
const SHOWS = {
  primitives: { stop: 1, view: [1.2, -0.025, 0.135], then: { 2: [1.06, -0.1, 0], 3: [1, -0.16, 0.02] }, at: "tl", way: [[0, 1], [1.2, 1], [2.9, 2], [3.7, 2], [5.4, 3], [6.4, 3]], melt: 0.45, fall: 1.3 },
};
export class Pieces {
  constructor({ name, ask, show }) { this.name = name; this.ask = ask; this.o = SHOWS[show]; this.base = fallen(1e3); }
  async open() {
    await faces(); const o = this.o; this.words = setWords(this.name, this.ask, o.wide); this.deep = canvas(4, 4); this.near = canvas(4, 4); this.gl = this.deep.getContext("webgl2", { alpha: false, antialias: false, preserveDrawingBuffer: true }); if (!this.gl) throw new Error("no WebGL"); const gl = this.gl, b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    this.trace = await tracer(gl); this.at = [o.at[1] === "r" ? W - M - this.words.w : M, o.at[0] === "t" ? M - 6 : H - LOW - this.words.h];
    this.tail = o.way ? o.way.at(-1)[0] : 0; this.drop = o.fall ? fallWide.n / 30 / o.fall : 0; this.length = o.length ?? this.tail + this.drop + 0.25; const c = this.paint(0, 1, false), s = spotsFor(c.getContext("2d"), { corner: o.at, at: this.at, look: { ink: INK, cream: CREAM }, alone: this.name === "Primitives", want: this.name === "Primitives" ? "tr" : undefined /* chosen by eye */ }); this.mark = s.at; this.markInk = s.ink; this.ink = INK;
    return { length: this.length, at: o.at, zoom: o.view[0], shift: o.view.slice(1), hit: 0, kept: 1, rough: 0, contrast: +contrast(INK, PAPER).toFixed(1), mark: s.k };
  }
  /** The place in the story at second t. */
  place(t) { const w = this.o.way; if (!w || t < 0) return this.o.stop; for (let i = 1; i < w.length; i++) if (t < w[i][0]) return lerp(w[i - 1][1], w[i][1], clamp((t - w[i - 1][0]) / (w[i][0] - w[i - 1][0]))); return w.at(-1)[1]; }
  view(q) { const o = this.o; if (!o.then) return o.view; const i = Math.floor(q), a = o.then[i] ?? o.view, b = o.then[Math.ceil(q)] ?? o.view, u = smoother(q - i); return a.map((v, k) => lerp(v, b[k], u)); }
  table(q, t, px, home, x) {
    const px2 = px * 2, V = (this.V ??= new View(this.near)); V.size(W * VIEW, H * VIEW, px / VIEW); const [z, sx, sy] = this.view(q); V.k *= z; V.px = 1 / V.k; V.x0 = 720 - (V.w * V.px) / 2 - sx * V.w * V.px; V.y0 = 450 - (V.h * V.px) / 2 - sy * V.h * V.px; V.x1 = V.x0 + V.w * V.px; V.y1 = V.y0 + V.h * V.px; V.box = [V.x0, V.y0, V.x1, V.y1];
    const D = px2 / VIEW; if (this.deep.width !== W * px2) { this.deep.width = W * px2; this.deep.height = H * px2; } const S = scene(V, q, t, { rest: home, home, life: 1, goal: { at: [900, 412], r: 144 } }), at = [(S.at[0] - V.x0) * V.k, (S.at[1] - V.y0) * V.k]; this.trace({ ...S, at: at.map((v) => v * D), k: S.k * V.k * D, paper: PAPER, count: 40 }); x.imageSmoothingQuality = "high"; x.drawImage(this.deep, 0, 0, W * px, H * px);
    const shade = 1 - S.night; if (shade > 0.02) { x.save(); x.setTransform(px / VIEW, 0, 0, px / VIEW, 0, 0); const s = S.k * V.k; ink(x, { P: S.P, Q: S.Q, V: S.V, k: s, light: S.sun, color: INK, width: 1, strength: () => shade, to: (v) => [at[0] + dot(v, S.V.R) * s, at[1] - dot(v, S.V.U) * s] }); x.restore(); } return S;
  }
  paint(t, px = 1, words = true, into) {
    const c = into ?? canvas(W * px, H * px), x = c.getContext("2d", { willReadFrequently: true }), o = this.o; x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; const falling = o.fall && t >= this.tail - o.melt;
    if (!falling || t < this.tail) this.table(this.place(t), t + 0.4, px, this.base, x);
    if (falling) { const over = clamp((t - this.tail + o.melt) / o.melt); this.spare ??= canvas(W * px, H * px); const y = this.spare.getContext("2d"); this.table(o.stop, 0.4, px, fallen(Math.max(0, t - this.tail + o.melt * 0.4) * o.fall), y); x.globalAlpha = smooth(over); x.drawImage(this.spare, 0, 0); x.globalAlpha = 1; }
    x.setTransform(px, 0, 0, px, 0, 0); if (words) { const a = this.shown(t); if (a > 0.004) { x.globalAlpha = a; say(x, this.words.rows, this.at, this.ink); x.globalAlpha = a; if (this.mark) markWord(x, this.mark, this.markInk, this.name === "Primitives"); /* the front page has its name in large letters already, so there the bird stands alone, as in its header */ x.globalAlpha = 1; } } return c;
  }
  shown(t) { const w = this.o.way; if (!w) return 1; return Math.max(1 - smooth(clamp((t - w[1][0]) / 0.5)), smooth(clamp((t - (this.length - 0.75)) / 0.6))); }
  frame(t, px, into) { return this.paint(t, px, true, into); }
}
/** The Index: columns of drawings that slide past each other for ever. */
export class Wall {
  constructor({ name, ask, tiles }) { this.name = name; this.ask = ask; this.tiles = tiles; this.length = 9; }
  async open() { await faces(); this.words = setWords(this.name, this.ask, 430); this.at = [M, (H - this.words.h) / 2 + 6]; this.pics = await Promise.all(this.tiles.map(async (u) => { const i = new Image(); i.src = u; await i.decode(); const c = canvas(500, 500), x = c.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(i, 0, 0, 500, 500); return c; })); return { length: this.length, at: "l", zoom: 1, shift: [0, 0], hit: 0, kept: 1, rough: 0, contrast: 14, mark: "tl" }; }
  paint(t, px = 1, words = true, into) {
    const c = into ?? canvas(W * px, H * px), x = c.getContext("2d", { willReadFrequently: true }), S = 226, G = 10, X = 508, n = 3, m = this.pics.length / n, L = m * (S + G); x.setTransform(px, 0, 0, px, 0, 0); x.globalAlpha = 1; x.imageSmoothingQuality = "high"; x.fillStyle = "#11100d"; x.fillRect(0, 0, W, H);
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const go = (t / this.length) * L * (i % 2 ? 1 : -1), y = ((((j * (S + G) + go - 40 + i * 78) % L) + L) % L) - S - G; for (const Y of [y, y + L]) if (Y < H && Y > -S) x.drawImage(this.pics[i * m + j], X + i * (S + G), Y, S, S); }
    if (words) { say(x, this.words.rows, this.at, CREAM); markWord(x, [M, M + 24], CREAM); } return c;
  }
  frame(t, px, into) { return this.paint(t, px, true, into); }
}
