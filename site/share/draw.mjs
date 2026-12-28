// Runs in the browser: one page of the site as a picture to share, and as a video of a few seconds. site/share.mjs calls it.
// The picture is the title screen, composed again for a small wide card. The video starts on that very picture, lets the drawing make one move (site/share/moves.mjs) and comes home to it, so it can go around for ever.
import { Stage, fontsReady } from "../engine/stage.mjs"; import { inkOn, mix, contrast } from "../engine/color.mjs"; import { clamp, lerp, part, smooth } from "../engine/math.mjs";

export const W = 1200, H = 630, M = 54; // the card, in its own units
export const LOW = 106; // X lays a dark strip with the title over the bottom left of a card, 28 pixels high on a phone where the card is about 358 wide. Words stay above it
const VIEW = 2 / 3; // the drawing thinks its screen is 800 by 420, so that its lines are thick enough for a card 300 pixels wide
const SERIF = '"EB Garamond"', canvas = (w, h) => { const c = document.createElement("canvas"); c.width = Math.round(w); c.height = Math.round(h); return c; };

// ---- words
const wrap = (x, text, max) => { const lines = []; let l = ""; for (const w of text.split(" ")) { if (l && x.measureText(l + " " + w).width > max) { lines.push(l); l = w; } else l = l ? l + " " + w : w; } lines.push(l); return lines; };
/** Lines of about the same length, so that no word is left alone. */
const even = (x, text, max) => { const n = wrap(x, text, max).length; let lo = max * 0.4, hi = max; if (n < 2) return [text]; for (let i = 0; i < 14; i++) { const m = (lo + hi) / 2; if (wrap(x, text, m).length > n) lo = m; else hi = m; } return wrap(x, text, hi + 1); };
const nameFont = (x, s) => { x.letterSpacing = -0.032 * s + "px"; x.font = `500 ${s}px ${SERIF}`; }, askFont = (x, s) => { x.letterSpacing = -0.004 * s + "px"; x.font = `italic 400 ${s}px ${SERIF}`; }, markFont = (x) => { x.letterSpacing = "-0.3px"; x.font = `500 35px ${SERIF}`; };
/** Sets the name and its question, and says how much room they take: rows as [text, x, baseline, width, size, kind], measured from the top left of the block. */
export function setWords(name, ask, wide = 640) {
  const x = canvas(4, 4).getContext("2d"); let s = 176, T; for (; s > 84; s -= 4) { nameFont(x, s); T = name.length > 17 ? even(x, name, wide) : [name]; if (T.length < 3 && Math.max(...T.map((l) => x.measureText(l).width)) <= (T.length > 1 ? wide : 700)) if (T.length === 1 || s <= 118) break; }
  let q = 47, A; for (;; q -= 1) { askFont(x, q); A = ask.includes("\n") ? ask.split("\n") : even(x, ask, wide); if ((A.length < 3 && A.every((l) => x.measureText(l).width <= wide)) || q <= 40) break; }
  const rows = [], lead = s * 0.86; let y = s * 0.69; nameFont(x, s); T.forEach((l, i) => { rows.push([l, -s * 0.035, y, x.measureText(l).width, s, "name"]); if (i < T.length - 1) y += lead; });
  const tail = /[gjpqyQJ,]/.test(T.at(-1)) ? 0.27 : 0.12; y += s * tail + q * 0.98; askFont(x, q); A.forEach((l, i) => { rows.push([l, 0, y, x.measureText(l).width, q, "ask"]); if (i < A.length - 1) y += q * 1.12; });
  return { rows, w: Math.max(...rows.map((r) => r[1] + r[3])), h: y + q * 0.24 };
}
export const say = (x, rows, at, ink) => { x.fillStyle = ink; x.textBaseline = "alphabetic"; for (const [l, dx, dy, , s, kind] of rows) { (kind === "name" ? nameFont : askFont)(x, s); x.fillText(l, at[0] + dx, at[1] + dy); } };

export const faces = async () => { await fontsReady(); await Promise.all(['500 60px "EB Garamond"', 'italic 400 40px "EB Garamond"'].map((f) => document.fonts.load(f, "Aa"))); if (!bird) { bird = new Image(); bird.src = "/starling.png"; await bird.decode(); } };
// ---- the name of the site, with the starling before it as in every header (site/pages/starling.mjs): the same picture, cut the same way, as high as the letters are large
let bird = null; const inks = new Map(), CUT = [0, 15, 77, 81], SIZE = 35, WIDE = 0.95 * SIZE, GAP = 0.24 * SIZE;
/** The starling in one ink. Its paper is bright in the red channel and its ink dark, and the eye and the feathers stay clear. */
const inked = (ink) => { if (!inks.has(ink)) { const c = canvas(bird.width, bird.height), x = c.getContext("2d"); x.drawImage(bird, 0, 0); const d = x.getImageData(0, 0, c.width, c.height), v = d.data; for (let i = 0; i < v.length; i += 4) v[i + 3] = 255 * clamp(1.14 - (1.2 * v[i]) / 255); x.putImageData(d, 0, 0); x.globalCompositeOperation = "source-in"; x.fillStyle = ink; x.fillRect(0, 0, c.width, c.height); inks.set(ink, c); } return inks.get(ink); };
/** How wide the name is with its bird. alone: the bird by itself, where the name stands large on the card already. */
export const markLong = (x, alone) => { markFont(x); return WIDE + (alone ? 0 : GAP + x.measureText("Primitives").width); };
export const markWord = (x, at, ink, alone) => { x.imageSmoothingQuality = "high"; x.drawImage(inked(ink), ...CUT, at[0], at[1] - 0.96 * SIZE, WIDE, SIZE); if (alone) return; markFont(x); x.fillStyle = ink; x.fillText("Primitives", at[0] + WIDE + GAP, at[1]); };

// ---- the camera
const MARK = 202, CORNERS = [["tl", M, M + 24], ["tr", W - M - MARK, M + 24], ["br", W - M - MARK, H - M + 2], ["bl", M, H - M + 2]]; // about where the name of the site can stand
const fitTo = (f, box) => { const k = Math.min(box[2] / f[2], box[3] / f[3]); return { k, x: f[0] + f[2] / 2 + ((W * VIEW) / 2 - (box[0] + box[2] / 2)) / k, y: f[1] + f[3] / 2 + ((H * VIEW) / 2 - (box[1] + box[3] / 2)) / k }; };
const whole = (p) => fitTo(p.frame, [W * VIEW * 0.03, H * VIEW * 0.05, W * VIEW * 0.94, H * VIEW * 0.9]);
const stageFor = (study, look, dpr) => { const s = new Stage(canvas(4, 4), study, look, { thumb: true }); s.resize(W * VIEW, H * VIEW, H * VIEW, dpr, false); s.since = Object.fromEntries((study.buttons ?? []).map((b) => [b.name, Infinity])); return s; };
const groundOf = (look, p) => look[p.flood] ?? p.flood ?? look.ground;

/** Finds the camera and the corner in which the words stand free and the drawing stays large and whole. Looks at the drawing from farther back, sees where it is busy, and tries some thousands of framings. */
function compose(study, look, words, pose, clock, o) {
  const plain = new Stage(canvas(4, 4), study, look); plain.resize(W * VIEW, H * VIEW, H * VIEW, 1, false); const base = plain.fits[pose], far = 0.42, s = stageFor(study, look, 1), p = s.poses[pose];
  s.fits = s.poses.map(() => ({ ...base, k: base.k * far }));
  const w = Math.round(W * VIEW), h = Math.round(H * VIEW), c = canvas(w, h), x = c.getContext("2d", { willReadFrequently: true }), see = (t, still) => { s.render(pose, clock + t, { still }); x.fillStyle = groundOf(look, p); x.fillRect(0, 0, w, h); x.drawImage(s.canvas, 0, 0); return x.getImageData(0, 0, w, h).data; }, d = see(0, !study.live).slice(), runs = study.live && !o.go?.length;
  // how much happens at each spot, in cells of 3 pixels
  const n = 3, cw = Math.floor(w / n), ch = Math.floor(h / n), E = new Float32Array(cw * ch); for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) { let e = 0; for (let v = 0; v < n; v++) for (let u = 0; u < n; u++) { const a = ((j * n + v) * w + i * n + u) * 4, r = u + i * n + 1 < w ? a + 4 : a, b = v + j * n + 1 < h ? a + w * 4 : a; e += Math.abs(d[a] - d[r]) + Math.abs(d[a + 1] - d[r + 1]) + Math.abs(d[a + 2] - d[r + 2]) + Math.abs(d[a] - d[b]) + Math.abs(d[a + 1] - d[b + 1]) + Math.abs(d[a + 2] - d[b + 2]); } E[j * cw + i] = e / (n * n); }
  // rain, sand and stars are everywhere: what every quiet cell has is not the subject
  const sorted = [...E].sort((a, b) => a - b), hum = sorted[Math.floor(sorted.length * 0.4)], cap = 60; const S = new Float64Array((cw + 1) * (ch + 1)), X = new Float64Array(S.length); for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) { const e = Math.min(cap, Math.max(0, E[j * cw + i] - hum * 1.5)) / cap, q = (j + 1) * (cw + 1) + i + 1; S[q] = e + S[q - 1] + S[q - cw - 1] - S[q - cw - 2]; }
  const sum = (x0, y0, x1, y1) => { const a = clamp(Math.round(x0 / n), 0, cw), b = clamp(Math.round(y0 / n), 0, ch), c = clamp(Math.round(x1 / n), 0, cw), e = clamp(Math.round(y1 / n), 0, ch); return S[e * (cw + 1) + c] - S[b * (cw + 1) + c] - S[e * (cw + 1) + a] + S[b * (cw + 1) + a]; };
  // how even the color is: sums of each color and of its square, for the picture and, if the drawing runs by itself, for six more moments. Words need one even color behind them, whether that is the ground, the sky or the side of a box
  const table = (d) => Array.from({ length: 6 }, (_, m) => { const T = new Float64Array((cw + 1) * (ch + 1)), v0 = m % 3, sq = m > 2; for (let j = 0; j < ch; j++) for (let i = 0; i < cw; i++) { let e = 0; for (let v = 0; v < n; v++) for (let u = 0; u < n; u++) { const q = d[((j * n + v) * w + i * n + u) * 4 + v0]; e += sq ? q * q : q; } const q = (j + 1) * (cw + 1) + i + 1; T[q] = e / (n * n) + T[q - 1] + T[q - cw - 1] - T[q - cw - 2]; } return T; }), tables = [table(d), ...(runs ? [0.8, 1.7, 2.5, 3.4, 4.3, 5.1].map((t) => table(see(t, false))) : [])];
  const uneven = (x0, y0, x1, y1) => { const a = clamp(Math.floor(x0 / n), 0, cw), b = clamp(Math.floor(y0 / n), 0, ch), c = clamp(Math.ceil(x1 / n), 0, cw), e = clamp(Math.ceil(y1 / n), 0, ch), N = Math.max(1, (c - a) * (e - b)), P = e * (cw + 1) + c, Q = b * (cw + 1) + c, R = e * (cw + 1) + a, U = b * (cw + 1) + a; let most = 0; for (const T of tables) { let v = 0; for (let m = 0; m < 3; m++) { const A = (T[m][P] - T[m][Q] - T[m][R] + T[m][U]) / N, B = (T[m + 3][P] - T[m + 3][Q] - T[m + 3][R] + T[m + 3][U]) / N; v += Math.max(0, B - A * A); } if (v > most) most = v; } return Math.sqrt(most); };
  const vw = w * far, vh = h * far, mid = [w / 2, h / 2], home = sum(mid[0] - vw / 2, mid[1] - vh / 2, mid[0] + vw / 2, mid[1] + vh / 2) || 1; // what the title screen shows
  const corners = { bl: [M, H - LOW - words.h], tl: [M, M - 6], br: [W - M - words.w, H - LOW - words.h], tr: [W - M - words.w, M - 6], l: [M, (H - words.h) / 2], r: [W - M - words.w, (H - words.h) / 2] }, own = o.at ?? null, list = own ? [own] : ["bl", "tl", "l", "br", "tr", "r"], cost = { bl: 0, tl: 0.05, l: 0.12, br: 0.16, tr: 0.2, r: 0.2 }, zooms = o.zoom ? [o.zoom] : [0.6, 0.66, 0.72, 0.78, 0.84, 0.9, 0.96, 1.03, 1.1, 1.18, 1.26, 1.34];
  let best = null; for (const z of zooms) for (let a = -11; a <= 11; a++) for (let b = -11; b <= 11; b++) {
    const vw2 = vw / z, vh2 = vh / z, sx = o.shift ? o.shift[0] : a * 0.035, sy = o.shift ? o.shift[1] : b * 0.035, x0 = mid[0] - vw2 / 2 - sx * vw2, y0 = mid[1] - vh2 / 2 - sy * vh2; if (x0 < -1 || y0 < -1 || x0 + vw2 > w + 1 || y0 + vh2 > h + 1) continue; // sx to the right, sy down, as shares of the card
    const kept = sum(Math.max(x0, mid[0] - vw / 2), Math.max(y0, mid[1] - vh / 2), Math.min(x0 + vw2, mid[0] + vw / 2), Math.min(y0 + vh2, mid[1] + vh / 2)) / home, q = vw2 / W, base2 = 8 * Math.max(0, 0.98 - kept) - 0.75 * Math.log(z) + 0.28 * (Math.abs(sx) + Math.abs(sy)); if (best && base2 > best.v) continue;
    const free = CORNERS.map(([k, u, v]) => [k, uneven(x0 + (u - 16) * q, y0 + (v - 38) * q, x0 + (u + MARK + 16) * q, y0 + (v + 20) * q)]);
    for (const k of list) { const [wx, wy] = corners[k]; let hit = 0, area = 0, worst = 0, sumOf = 0, dirt = 0; for (const [, dx, dy, lw, ls] of words.rows) { const pad = ls * 0.16, X0 = x0 + (wx + dx - pad) * q, Y0 = y0 + (wy + dy - ls * 0.72 - pad * 0.6) * q, X1 = x0 + (wx + dx + lw + pad) * q, Y1 = y0 + (wy + dy + ls * 0.26 + pad * 0.6) * q, air = 20 * q; hit += sum(X0, Y0, X1, Y1); area += ((X1 - X0) * (Y1 - Y0)) / (n * n); const u = uneven(X0, Y0, X1, Y1), r = Math.min(1.6, Math.max(0, u - 5) / 24) + 0.4 * Math.min(1.2, Math.max(0, uneven(X0 - air, Y0 - air * 0.5, X1 + air, Y1 + air * 0.5) - 8) / 30); dirt = Math.max(dirt, u); worst = Math.max(worst, r); sumOf += r / words.rows.length; }
      const own = (k[0] === "t" ? "t" : k[0] === "b" ? "b" : "") + (k.at(-1) === "r" ? "r" : "l"), room = Math.min(...free.filter(([c]) => c !== own && !(k === "l" && c[1] === "l" && words.h > H - 260) && !(k === "r" && c[1] === "r" && words.h > H - 260)).map(([, u]) => u)), v = base2 + 5 * worst + 2 * sumOf + 3 * (hit / home) + 0.6 * Math.min(1, Math.max(0, room - 8) / 24) + cost[k]; if (!best || v < best.v) best = { v, k, z, sx, sy, hit: hit / area, dirt, kept, at: [wx, wy] }; }
    if (o.shift) { a = 99; b = 99; }
  }
  const k = base.k * best.z; return { ...best, cam: { k, x: base.x - (best.sx * W * VIEW) / k, y: base.y - (best.sy * H * VIEW) / k } };
}

/** The color that lies under a part of the card, and how uneven it is. */
function under(x, [x0, y0, x1, y1]) { const k = x.getTransform().a, w = Math.max(2, Math.round((x1 - x0) * k)), h = Math.max(2, Math.round((y1 - y0) * k)), d = x.getImageData(Math.round(x0 * k), Math.round(y0 * k), w, h).data, S = [0, 0, 0], Q = [0, 0, 0]; let n = 0; for (let i = 0; i < d.length; i += 28) { n++; for (let m = 0; m < 3; m++) { S[m] += d[i + m]; Q[m] += d[i + m] ** 2; } } const a = S.map((v) => v / n); return { hex: "#" + a.map((v) => Math.round(v).toString(16).padStart(2, "0")).join(""), rough: Math.sqrt(Q.reduce((s, q, m) => s + Math.max(0, q / n - a[m] ** 2), 0)) }; }

/** The color that covers most of a part of the card. */
function common(x, [x0, y0, x1, y1]) { const k = x.getTransform().a, d = x.getImageData(Math.round(x0 * k), Math.round(y0 * k), Math.round((x1 - x0) * k), Math.round((y1 - y0) * k)).data, B = new Map(); for (let i = 0; i < d.length; i += 20) { const q = ((d[i] >> 4) << 8) | ((d[i + 1] >> 4) << 4) | (d[i + 2] >> 4), b = B.get(q) ?? [0, 0, 0, 0]; b[0]++; b[1] += d[i]; b[2] += d[i + 1]; b[3] += d[i + 2]; B.set(q, b); } const [n, ...S] = [...B.values()].sort((a, b) => b[0] - a[0])[0]; return "#" + S.map((v) => Math.round(v / n).toString(16).padStart(2, "0")).join(""); }

/** The place for the name of the site, measured on what is drawn there: x is a card at one pixel to a unit. */
export function spotsFor(x, { corner, at, look, want, words, later = [], alone }) {
  const long = markLong(x, alone), right = corner[corner.length - 1] === "r", top = corner[0] === "t", spots = { tl: [M, M + 24], tr: [W - M - long, M + 24], br: [W - M - long, H - M + 2], bl: [M, H - M + 2] }, like = { tl: 4, tr: 5, br: 7, bl: 12, [(top ? "b" : "t") + (right ? "r" : "l")]: 0 }; // between two corners with the same space: the edge the title stands on, at its other end, as on the cover of a book
  // the free space around the name in each corner: its box grows away from the corner for as long as nothing of the drawing and nothing of the words comes into it. The name goes where that is largest
  const box = words && [at[0], at[1], at[0] + words.w, at[1] + words.h], room = (k, b, most) => { let n = 0; for (; n < 12; n++) { const dx = (n + 1) * 34, dy = (n + 1) * 24, g = [k[1] === "l" ? b[0] : Math.max(0, b[0] - dx), k[0] === "t" ? b[1] : Math.max(0, b[1] - dy), k[1] === "l" ? Math.min(W, b[2] + dx) : b[2], k[0] === "t" ? Math.min(H, b[3] + dy) : b[3]]; if (box && g[0] < box[2] && g[2] > box[0] && g[1] < box[3] && g[3] > box[1]) break; if ([x, ...later].some((y) => under(y, g).rough > most)) break; } return n; };
  const free = Object.entries(spots).filter(([k]) => k !== (top ? "t" : "b") + (right ? "r" : "l") && !(k === "tl" && at[1] < 130 && !right)).map(([k, [u, v]]) => { const b = [u - 14, v - 36, u + long + 14, v + 18], a = under(x, b), rough = Math.max(a.rough, ...later.map((y) => under(y, b).rough)); return { k, at: [u, v], hex: a.hex, rough, room: rough < 26 ? room(k, b, Math.max(12, rough + 5)) : -1 }; }).sort((a, b) => b.room - a.room || a.rough + like[a.k] - b.rough - like[b.k]), one = free.find((f) => f.k === want) ?? free[0]; return { ...one, free: one.rough < 26, ink: inkOn(look, one.hex) };
}

export class Card {
  constructor(study, look, { name, ask, move }) { this.study = study; this.look = look; this.name = name; this.ask = ask; this.move = move ?? {}; this.pose = this.move.pose ?? 0; this.clock = this.move.clock ?? study.still ?? 0; }
  /** Works out where everything stands. */
  async open() {
    await faces();
    this.words = setWords(this.name, this.ask, this.move.wide); this.set = compose(this.study, this.look, this.words, this.pose, this.clock, this.move);
    const s = (this.s = stageFor(this.study, this.look, 1)), all = s.poses, home = all[this.pose];
    // the way: home, the stations of the move, and home again (or the last station melts into home)
    const m = this.move, keys = [{ p: home, cam: this.set.cam }], legs = []; for (const k of m.go ?? []) { const p = all[k.to ?? this.pose]; keys.push({ p: { ...p, state: { ...p.state, ...(k.set ?? {}) } }, cam: k.to === undefined || k.still ? this.set.cam : whole(k.frame ? { frame: k.frame } : p) }); legs.push({ in: k.in ?? 2, rest: k.rest ?? 0.5, press: k.press, cut: k.cut }); }
    this.melts = m.melt ?? 0; if (legs.length && !this.melts) { keys.push(keys[0]); legs.push({ in: m.back ?? 2, rest: 0 }); }
    s.poses = keys.map((k) => k.p); s.fits = keys.map((k) => k.cam); s.trip = 1; this.keys = keys; this.first = m.first ?? (legs.length ? 1.3 : 0); let t = this.first; this.legs = legs.map((l) => { const a = t, b = a + l.in; t = b + l.rest; return { ...l, a, b }; }); this.length = m.length ?? t + (this.melts ? 0 : 0.2); if (!legs.length) { this.length = m.length ?? 6; const loop = m.length ? null : this.round(); if (loop) { this.length = loop[0]; this.joins = loop[1]; } }
    this.travels = keys.some((k) => Math.abs(Math.log(k.cam.k / keys[0].cam.k)) > 0.01 || Math.hypot(k.cam.x - keys[0].cam.x, k.cam.y - keys[0].cam.y) * k.cam.k > 6);
    // the ink of the words comes from the color they really lie on
    const c = this.paint(0, 1, false), x = c.getContext("2d"), box = [this.set.at[0], this.set.at[1], this.set.at[0] + this.words.w, this.set.at[1] + this.words.h], g = under(x, box); this.ink = this.move.ink ? this.look[this.move.ink] ?? this.move.ink : inkOn(this.look, g.hex); this.rough = g.rough; this.low = contrast(this.ink, g.hex);
    // the search above looks from farther back, and some drawings fade there. What counts is the finished card, at every moment if the drawing runs by itself
    { const rows = this.words.rows.map(([, dx, dy, lw, ls]) => [this.set.at[0] + dx - 8, this.set.at[1] + dy - ls * 0.72, this.set.at[0] + dx + lw + 8, this.set.at[1] + dy + ls * 0.26]), at = (y) => Math.max(...rows.map((b) => under(y, b).rough)); this.set.dirt = Math.max(at(x), ...(legs.length ? [] : [0.14, 0.28, 0.42, 0.57, 0.71, 0.86].map((q) => at(this.paint(q * this.length, 1, false).getContext("2d"))))); }
    this.veil = this.set.dirt > 15 && m.veil !== false ? { color: common(x, box), much: clamp(0.5 + (this.set.dirt - 15) / 40, 0, 0.86) } : null; if (this.veil) { this.ink = this.move.ink ? this.ink : inkOn(this.look, this.veil.color); this.low = contrast(this.ink, this.veil.color); }
    // the name of the site goes to the first corner that the drawing and the words leave free
    // where the camera stays, the drawing may still move under the words. Then they go for as long as it moves, as they do when the camera leaves
    const later = this.travels ? [] : [0.2, 0.35, 0.5, 0.65, 0.8].map((q) => this.paint(q * this.length, 1, false).getContext("2d")); this.leaves = this.travels || (legs.length > 0 && later.some((y) => under(y, box).rough > this.rough + 14));
    { const f = spotsFor(x, { corner: this.set.k, at: this.set.at, look: this.look, want: m.mark, words: this.words, later }); this.mark = f; this.markInk = f.ink; }
    return { length: this.length, at: this.set.k, zoom: +this.set.z.toFixed(2), shift: [+this.set.sx.toFixed(3), +this.set.sy.toFixed(3)], hit: +this.set.hit.toFixed(3), dirt: Math.round(this.set.dirt), veil: this.veil ? +this.veil.much.toFixed(2) : undefined, kept: +this.set.kept.toFixed(2), rough: Math.round(this.rough), contrast: +this.low.toFixed(1), mark: this.mark.free ? this.mark.k : null, joins: this.joins ? true : this.joined };
  }
  /** Many drawings that run by their own clock come around to the same picture. Looks for the second at which this one does, between 3 and 10, and likes six or seven best. */
  round() {
    const s = stageFor(this.study, this.look, 0.3), x = s.ctx, at = (t) => { s.fits = s.poses.map(() => this.set.cam); s.render(this.pose, this.clock + t, {}); return x.getImageData(0, 0, s.canvas.width, s.canvas.height).data; }, a = at(0).slice(), off = (t) => { const d = at(t); let n = 0; for (let i = 0; i < a.length; i += 4) n += Math.abs(a[i] - d[i]) + Math.abs(a[i + 1] - d[i + 1]) + Math.abs(a[i + 2] - d[i + 2]) + Math.abs(a[i + 3] - d[i + 3]); return n / a.length; };
    const all = []; for (let i = 90; i <= 300; i++) all.push([i / 30, off(i / 30)]); const usual = [...all].sort((p, q) => p[1] - q[1])[all.length >> 1][1]; if (usual < 0.02) return null; const worth = ([t, v]) => v * (1 + 0.05 * Math.abs(t - 6.5)); let best = [...all].sort((p, q) => worth(p) - worth(q))[0];
    for (let k = -2; k <= 2; k++) { const t = best[0] + k / 60, v = off(t); if (v < best[1]) best = [t, v]; } this.joined = +(best[1] / usual).toFixed(3); return [Math.round(best[0] * 60) / 60, best[1] < usual * 0.12]; // the very same picture, or the nearest there is, and the rest melts away
  }
  /** For site/share/choose.mjs: how much each step of the page changes, how far the camera goes, and whether there is something to see on the way and at the end. And how much the drawing moves by its own clock. Small gray pictures, compared one by one. */
  static async steps(study, look, info) {
    const c = new Card(study, look, { ...info, move: { ...info.move, go: undefined, length: 1 } }); await c.open(); const s = stageFor(study, look, 0.3), cam = c.set.cam, x = s.ctx, all = s.poses, home = all[c.pose], tone = (hex) => { const v = parseInt(hex.slice(1, 7), 16); return (v >> 16) * 0.3 + ((v >> 8) & 255) * 0.59 + (v & 255) * 0.11; };
    const shot = (q, t, still) => { s.render(q, c.clock + t, { still }); const { width: w, height: h } = s.canvas, d = x.getImageData(0, 0, w, h).data, o = new Float32Array(d.length / 4), g = tone(mix(groundOf(look, home), groundOf(look, home), 0)); for (let k = 0; k < o.length; k++) { const a = d[k * 4 + 3] / 255; o[k] = (d[k * 4] * 0.3 + d[k * 4 + 1] * 0.59 + d[k * 4 + 2] * 0.11) * a + g * (1 - a); } o.w = w; return o; };
    const off = (a, b) => { let n = 0; for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > 14) n++; return n / a.length; }, busy = (a) => { let n = 0; for (let i = a.w; i < a.length; i++) if (Math.abs(a[i] - a[i - 1]) + Math.abs(a[i] - a[i - a.w]) > 20) n++; return n / a.length; };
    /** What of the drawing touches the edge of the card: a subject that is cut off. */
    const edge = (a) => { const w = a.w, h = a.length / w; let n = 0; for (let i = 1; i < w; i++) { if (Math.abs(a[i] - a[i - 1]) > 12) n++; if (Math.abs(a[(h - 1) * w + i] - a[(h - 1) * w + i - 1]) > 12) n++; } for (let j = 1; j < h; j++) { if (Math.abs(a[j * w] - a[(j - 1) * w]) > 12) n++; if (Math.abs(a[j * w + w - 1] - a[(j - 1) * w + w - 1]) > 12) n++; } return n / (2 * (w + h)); };
    s.fits = all.map(() => cam); const first = shot(c.pose, 0, true), life = clamp(busy(first), 0.02, 0.1), r = (v) => +v.toFixed(3), run = study.live ? (() => { const a = shot(c.pose, 0, false); return Math.max(...Array.from({ length: 13 }, (_, i) => off(a, shot(c.pose, 0.37 + i * 0.47, false)))); })() : 0;
    const edge0 = edge(first), bright = (p) => tone(mix(groundOf(look, p), groundOf(look, p), 0));
    // from one step to the next, for pages where the way from the picture is empty
    const next = (i) => { const p = all[i], z = all[i + 1], f = whole(p), g = whole(z); s.poses = [p, z]; s.fits = [f, g]; const a = shot(0, 0, true), way = [0.3, 0.5, 0.7].map((q) => busy(shot(q, 0, true)) / life), b = shot(1, 0, true), here = busy(a) / life; return { i, next: true, moves: r(off(a, b)), shows: r(off(a, b)), near: +(g.k / f.k).toFixed(2), far: +((Math.hypot(g.x - f.x, g.y - f.y) * f.k) / (W * VIEW)).toFixed(2), way: +Math.min(here, ...way).toFixed(2), end: +(busy(b) / life).toFixed(2), cut: r(Math.max(edge(a), edge(b))), flash: Math.round(Math.abs(bright(p) - bright(z))) }; };
    return { run: r(run), edge: r(edge0), list: all.flatMap((p, i) => { if (!p.frame) return []; const f = whole(p); s.poses = all; s.fits = all.map(() => cam); const seen = shot(i, 0, true), moves = off(first, seen), flash = Math.round(Math.abs(bright(p) - bright(home))); s.poses = [home, p]; s.fits = [cam, cam]; const half = busy(shot(0.5, 0, true)) / life; s.fits = [cam, f]; const way = [0.3, 0.5, 0.7].map((q) => busy(shot(q, 0, true)) / life), end = shot(1, 0, true);
      return [{ i, moves: r(moves), shows: r(off(first, end)), near: +(f.k / cam.k).toFixed(2), far: +((Math.hypot(f.x - cam.x, f.y - cam.y) * cam.k) / (W * VIEW)).toFixed(2), way: +Math.min(...way).toFixed(2), end: +(busy(end) / life).toFixed(2), cut: r(edge(end)), flash }, { i, still: true, moves: r(moves), shows: r(moves), near: 1, far: 0, way: +half.toFixed(2), end: +(busy(seen) / life).toFixed(2), cut: r(edge(seen)), flash }, ...(i && all[i + 1]?.frame ? [next(i)] : [])]; }) };
  }
  /** Where the drawing is at second t: a place between two stations. */
  place(t) { for (let i = this.legs.length - 1; i >= 0; i--) { const l = this.legs[i]; if (t >= l.a) return i + clamp((t - l.a) / l.in); } return 0; }
  /** The drawing alone on its ground, at second t, on a canvas of the card's size times px. */
  paint(t, px = 1, words = true, into) {
    const s = this.s, q = this.place(t), D = px / VIEW, last = this.keys.length - 1, from = Math.floor(q), leg = this.legs[from];
    if (Math.abs(s.dpr - D) > 1e-6) { const f = s.fits; s.dpr = D; s.canvas.width = Math.round(W * px); s.canvas.height = Math.round(H * px); s.fits = f; }
    for (const l of this.legs) if (l.press) s.since[l.press] = t >= l.a ? t - l.a : Infinity;
    const one = (q, into) => { const i = Math.min(last, Math.floor(q)), j = Math.min(last, i + 1), u = smooth(part(q - i, 0.16, 0.84)), g = mix(groundOf(this.look, this.keys[i].p), groundOf(this.look, this.keys[j].p), u); s.render(q, Math.max(0, this.clock + t), { still: !this.study.live }); const c = into ?? canvas(W * px, H * px), x = c.getContext("2d", { alpha: false, willReadFrequently: true }); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = 1; x.fillStyle = g; x.fillRect(0, 0, c.width, c.height); x.drawImage(s.canvas, 0, 0); return c; };
    // a leg with `cut` does not travel: one station melts into the next
    const mixes = leg?.cut && q > from, c = one(mixes ? from : q, into), x = c.getContext("2d"); if (mixes) { this.over = one(from + 1, this.over?.width === c.width ? this.over : undefined); x.globalAlpha = smooth(q - from); x.drawImage(this.over, 0, 0); x.globalAlpha = 1; } x.setTransform(px, 0, 0, px, 0, 0);
    if (words) { const o = this.shown(t); if (o > 0.004) { if (this.veil) { x.save(); x.filter = `blur(${Math.round(30 * px)}px)`; x.globalAlpha = o * this.veil.much; x.fillStyle = this.veil.color; for (const [, dx, dy, lw, ls] of this.words.rows) x.fillRect(this.set.at[0] + dx - 26, this.set.at[1] + dy - ls * 0.72 - 12, lw + 52, ls * 0.98 + 24); x.restore(); } x.globalAlpha = o; say(x, this.words.rows, this.set.at, this.ink); if (this.mark.free) markWord(x, this.mark.at, this.markInk); x.globalAlpha = 1; } } return c;
  }
  /** The words belong to the title screen: they go when the camera leaves it and are back when it returns. If the camera stays, so do they. */
  shown(t) { if (!this.leaves || !this.legs.length) return 1; const a = this.legs[0], z = this.legs.at(-1), go = 1 - smooth(clamp((t - a.a) / Math.min(0.55, a.in * 0.3))), home = this.melts ? 0 : smooth(clamp((t - (z.b - Math.min(0.7, z.in * 0.34))) / Math.min(0.6, z.in * 0.3))); return Math.max(go, home); }
  /** One frame of the video. The end melts into what came before the beginning, so that a running clock joins up too. */
  frame(t, px, into) {
    const c = this.paint(t, px, true, into), over = this.melts || (this.study.live && !this.joins ? this.move.seam ?? 0.5 : 0), left = this.length - t; if (over && left < over) { const x = c.getContext("2d"); this.spare = this.paint(t - this.length, px, true, this.spare); x.setTransform(1, 0, 0, 1, 0, 0); x.globalAlpha = smooth(1 - left / over); x.drawImage(this.spare, 0, 0); x.globalAlpha = 1; } return c;
  }
}
