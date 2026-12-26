// Drawing for the Certificate page: a page that hangs from a ring by its seal.
// The sums are real, only small. A signer's stamp is an RSA private key, its ring the public one. Stamp the hash of the words,
// test the seal with the ring, and the same hash comes back. The lines in the seal are drawn from what comes back, the lines around it from the words.
import { TAU, clamp, hash, lerp, phase, polar, range } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { VIEW, hover, phone } from "./parts.mjs";

export const W = 400, H = 360, CY = -70, STEP = 376, R = 80; // a page, its seal above the middle, and the way down to the next page
const RIM = 0.5, N = 40, WARP = 0.045, E = 65537n;

// ---- Signers: how many waves their mark has, and their two secret primes
export const SIGNERS = { Lighthouse: { n: 16, p: 32717n, q: 32713n, mark: "L" }, Harbor: { n: 12, p: 32749n, q: 32719n, mark: "H" }, bank: { n: 9, p: 32707n, q: 32693n, mark: "B" }, thief: { n: 7, p: 32687n, q: 32653n, mark: "B" } };
const power = (b, e, m) => { let r = 1n; b %= m; while (e > 0n) { if (e & 1n) r = (r * b) % m; b = (b * b) % m; e >>= 1n; } return r; };
const inverse = (a, m) => { let [x, y, u, v] = [a, m, 1n, 0n]; while (y) { const k = x / y; [x, y, u, v] = [y, x - k * y, v, u - k * v]; } return ((u % m) + m) % m; };
const digest = (text) => { let h = 2166136261; for (const c of text) h = Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0; h ^= h >>> 15; h = Math.imul(h, 2246822519) >>> 0; h ^= h >>> 13; return BigInt((h >>> 0) % 1000003000); };
const stampOn = (text, who) => { const { p, q } = SIGNERS[who]; return power(digest(text), inverse(E, (p - 1n) * (q - 1n)), p * q); };
const testWith = (mark, who) => { const { p, q } = SIGNERS[who]; return power(mark, E, p * q); };
// a number becomes the sway of every line: three waves of different length
const swayOf = (h) => { const v = (i) => hash(Number(h % 99991n) + i * 7.3, Number(h / 99991n) % 9973); return [0.55, 1.05, 1.7].map((k, i) => [(0.27 - i * 0.075) * (0.7 + 0.6 * v(i)), k * (0.85 + 0.3 * v(i + 3)), v(i + 6)]); };
export const sway = (ws, u) => ws.reduce((a, [amp, k, f]) => a + amp * Math.sin(TAU * (k * u + f)), 0);
const kept = new Map(), once = (key, f) => { if (!kept.has(key)) kept.set(key, f()); return kept.get(key); };
/** The lines the words ask for. */
export const fromWords = (text) => once("w" + text, () => swayOf(digest(text)));
/** The lines cut in a seal, as the ring of `ring` reads them. `by` is whose stamp made it. */
export const fromSeal = (text, by, ring = by) => once(`s${by}${ring}${text}`, () => swayOf(testWith(stampOn(text, by), ring)));

const lobe = (r, a, n) => polar(r * (1 + WARP * Math.cos(n * a)), a);
const lobed = (r, n, m = 180) => range(m, (i) => lobe(r, (i / m) * TAU, n));
function weave(sw, n, u0, u1, steps) { // two families of lines that cross; sw(u) is how far a line has swayed at u. u0 may differ from line to line
  const out = [];
  for (const d of [1, -1]) for (let i = 0; i < N; i++) { const a = (i / N) * TAU, from = typeof u0 === "function" ? u0(i + (d > 0 ? 0 : N)) : u0; if (u1 - from < 0.004) continue; out.push(range(steps + 1, (j) => { const u = lerp(from, u1, j / steps); return lobe(R * u, a + d * sw(u), n); })); }
  return out;
}
/** Seal, and around it the lines drawn from the words. lines: 0 none, 1 all the way in to the seal. words: [pattern, pattern, blend] */
export function rosette(g, look, { by, n = SIGNERS[by].n, words, cut, lines = 1, mark = SIGNERS[by].mark }) {
  const ink = mix(look.navy, look.paper, 0.08), [a, b, t] = words, near = g.px < 0.5 ? 2 : 1; // finer curves when the camera is close
  for (const j of range(6)) g.poly(range(240 * near, (i) => { const th = (i / (240 * near)) * TAU; return polar(R * (1 + WARP * Math.cos(n * th)) + 2.6 + 2.2 * Math.cos(n * 4 * th + (j * TAU) / 6), th); }), { stroke: mix(ink, look.paper, 0.2), thick: 0.45 });
  if (lines > 0) g.line(weave((u) => (t ? lerp(sway(a, u), sway(b, u), t) : sway(a, u)), n, (i) => lerp(1, RIM, phase(lines, hash(i, 3) * 0.45, hash(i, 3) * 0.45 + 0.55)), 1, 22 * near), { stroke: ink, thick: 0.85 });
  // the seal: a thick disc of brass, cut with the same kind of lines
  const rim = lobed(R * RIM, n), sn = SIGNERS[by].n, edge = sn === n ? rim : lobed(R * RIM, sn), at = (o) => edge.map(([x, y]) => [x + o, y + o * 1.2]);
  g.poly(at(3.4), { fill: look.shadow, alpha: 0.3 }).poly(at(1.3), { fill: shade(look.brass, -0.5) });
  g.poly(edge, { fill: g.linear([-34, -34], [34, 36], [[0, shade(look.brass, 0.34)], [0.45, look.brass], [1, shade(look.brass, -0.2)]]), stroke: look.edge, width: 1 });
  g.with({ clip: edge }, () => {
    const cuts = weave((u) => sway(cut, u), sn, 0.2, RIM, 16 * near);
    g.with({ at: [0.45, 0.55] }, () => g.line(cuts, { stroke: shade(look.brass, 0.6), thick: 0.6 }));
    g.line(cuts, { stroke: shade(look.brass, -0.56), thick: 0.85 });
  });
  g.circle([0.5, 0.7], 16.5, { fill: shade(look.brass, 0.5) }).circle([0, 0], 16.3, { fill: g.linear([-12, -12], [12, 12], [[0, shade(look.brass, -0.08)], [1, shade(look.brass, 0.22)]]), stroke: shade(look.brass, -0.5), thick: 0.8 });
  g.type(mark, [0.4, 7.9], 22, { fill: shade(look.brass, 0.6), base: "alphabetic", weight: 600 }).type(mark, [0, 7.4], 22, { fill: shade(look.brass, -0.6), base: "alphabetic", weight: 600 });
}

/** A signer's ring, for testing seals. 0,0 is its middle. */
export function ring(g, look, { who, name, n = SIGNERS[who].n, k = 1, lift = 0 }) {
  g.with({ scale: k }, () => {
    const o = range(120, (i) => polar(104, (i / 120) * TAU)), q = lobed(85.5, n), B = look.brass, body = { fill: g.linear([-75, -75], [75, 80], [[0, shade(B, 0.36)], [0.35, B], [0.7, shade(B, -0.1)], [1, shade(B, -0.26)]]), rule: "evenodd", stroke: look.edge, width: 1.2 }, sh = 5 + lift * 14;
    g.with({ at: [sh, sh * 1.3] }, () => g.poly([o, q], { fill: look.shadow, alpha: 0.34, rule: "evenodd" }));
    g.poly([o, q], body);
    g.arc([0, 0], 101.6, 2.5, 5.5, { stroke: shade(B, 0.72), thick: 1.5, cap: "round" }).arc([0, 0], 101.8, -0.5, 2.1, { stroke: shade(B, -0.5), thick: 1.4, cap: "round" });
    g.poly(lobed(87.4, n), { stroke: shade(B, -0.42), thick: 0.9 });
    if (name) { const T = name.toUpperCase(), step = 0.118; for (const side of [-Math.PI / 2, Math.PI / 2]) [...T].forEach((c, i) => { const s = side < 0 ? 1 : -1, a = side + s * (i - (T.length - 1) / 2) * step, r = side < 0 ? 92.6 : 98.4; g.type(c, polar(r, a), 9.4, { rot: a + (s * Math.PI) / 2, fill: shade(B, -0.62), weight: 700, font: '"Libre Franklin", sans-serif', base: "alphabetic" }); }); }
  });
}
/** The brass strap from the thing above down to the ring. */
export function strap(g, look, y0, y1) {
  if (y1 - y0 < 1) return; const B = look.brass, x = 15;
  g.rect(-x + 5, y0, 2 * x, y1 - y0, { fill: look.shadow, alpha: 0.3 }).rect(-x, y0, 2 * x, y1 - y0, { fill: g.linear([-x, 0], [x, 0], [[0, shade(B, 0.3)], [0.3, B], [1, shade(B, -0.28)]]), stroke: look.edge, width: 1.1 }).line([[-x + 4, y0], [-x + 4, y1]], { stroke: shade(B, 0.65), thick: 1.1 });
}

const rows = (w, h, inset) => [[[-w + inset, -h + inset], [w - inset, -h + inset]], [[w - inset, -h + inset], [w - inset, h - inset]], [[w - inset, h - inset], [-w + inset, h - inset]], [[-w + inset, h - inset], [-w + inset, -h + inset]]];
function sheet(g, look, w, h, paper, dim) { // paper with an engraved border
  const x = w / 2, y = h / 2, pale = mix(look.navy, paper, 0.42);
  g.rect(-x + 7, -y + 10, w, h, { r: 3, fill: look.shadow, alpha: 0.34 });
  g.rect(-x, -y, w, h, { r: 3, fill: g.linear([-x, -y], [x, y], [[0, shade(paper, 0.18)], [0.6, paper], [1, shade(paper, -0.07)]]), stroke: look.edge, width: 1.2 });
  const cords = []; for (const [a, b] of rows(x, y, 15)) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) - 16, d = [(b[0] - a[0]) / (L + 16), (b[1] - a[1]) / (L + 16)], waves = Math.round(L / 15), m = waves * (g.px < 0.5 ? 14 : 8); for (const f of [0, 1 / 3, 2 / 3]) cords.push(range(m + 1, (i) => { const s = 8 + (i / m) * L, o = 4.2 * Math.sin(TAU * ((waves * i) / m + f)); return [a[0] + d[0] * s - d[1] * o, a[1] + d[1] * s + d[0] * o]; })); }
  g.line(cords, { stroke: pale, thick: 0.6 });
  for (const i of [8.5, 21.5]) g.rect(-x + i, -y + i, w - 2 * i, h - 2 * i, { stroke: pale, thick: i < 9 ? 1.1 : 0.7 });
  for (const sx of [-1, 1]) for (const sy of [-1, 1]) { const c = [sx * (x - 15), sy * (y - 15)]; g.rect(c[0] - 6.5, c[1] - 6.5, 13, 13, { fill: paper, stroke: pale, thick: 0.8 }); for (const k of range(4)) g.ellipse(c, 5.2, 1.9, { stroke: pale, thick: 0.6 }, (k * Math.PI) / 4); }
}
const SIZE = 50, seen = {};
/** Where letter i of a name stands, from the middle of the page. */
export const letterAt = (name, i) => seen[name + i] ?? 0;
function lettering(g, look, name, i, from, to, t, y, fill) { // one letter can roll on to another, like the wheel of a counter
  const word = (c) => name.slice(0, i) + c + name.slice(i + 1), o = { fill, weight: 500, base: "alphabetic", anchor: "start" }, wide = lerp(g.measure(word(from), SIZE, o), g.measure(word(to), SIZE, o), t), x = -wide / 2, x1 = x + g.measure(name.slice(0, i), SIZE, o), gap = lerp(g.measure(from, SIZE, o), g.measure(to, SIZE, o), t);
  seen[name + i] = x1 + gap / 2;
  g.type(name.slice(0, i), [x, y], SIZE, o).type(name.slice(i + 1), [x1 + gap, y], SIZE, o);
  if (t < 0.001) return g.type(from, [x1, y], SIZE, o);
  g.with({ clip: [[x1 - 3, y - 27], [x1 + gap + 3, y - 27], [x1 + gap + 3, y + 7], [x1 - 3, y + 7]] }, () => g.type(from, [x1, y - 38 * t], SIZE, o).type(to, [x1, y + 38 * (1 - t)], SIZE, o));
}
/** A certificate. name with letter `i` turned from its own to another: { from, to, t }. by: who sealed it */
export function page(g, look, { name, i = 1, roll, by, lines, paper = look.paper, tail, dim = 0 }) {
  const { from = name[i], to = from, t = 0 } = roll ?? {}, word = (c) => name.slice(0, i) + c + name.slice(i + 1) + tail, ink = mix(look.navy, look.edge, 0.4), small = { fill: ink, font: '"Libre Franklin", sans-serif', weight: 500, base: "alphabetic" };
  sheet(g, look, W, H, paper);
  g.with({ at: [0, CY] }, () => rosette(g, look, { by, words: [fromWords(word(from)), fromWords(word(to)), t], cut: fromSeal(name + tail, by), lines }));
  lettering(g, look, name, i, from, to, t, 84, ink);
  g.type(`sealed by ${by}`, [0, 121], 15, small).type(tail, [0, 140], 11.5, { ...small, weight: 400 });
  if (dim) g.rect(-W / 2, -H / 2, W, H, { r: 3, fill: look.edge, alpha: 0.22 * dim });
}
export const SLIP = { w: 236, h: 272, cy: -44 };
/** A fresh number, sealed by whoever answers. */
export function slip(g, look, { by, number, paper = look.paper }) {
  sheet(g, look, SLIP.w, SLIP.h, paper);
  g.with({ at: [0, SLIP.cy] }, () => rosette(g, look, { by, n: SIGNERS.bank.n, words: [fromWords(number), null, 0], cut: fromSeal(number, by, "bank") }));
  g.type(number, [0, 104], 38, { fill: mix(look.navy, look.edge, 0.4), weight: 500, base: "alphabetic" });
}

/** A stamp, seen from in front of the page. lift: how far it is off the seal. lean: which way its handle points on the page */
export function stamp(g, look, { at, lift, lean = [1, 1], n = 12 }) {
  const sh = 6 + lift * 0.32; if (lift < 420) g.with({ at: [at[0] + sh, at[1] + sh * 1.25], alpha: 0.36 * (1 - lift / 420) }, () => g.poly(lobed(42, n, 90), { fill: look.shadow }));
  const w = space(g, { yaw: 0, pitch: 90, at }), turn = [["x", -36 * lean[1]], ["y", 40 * lean[0]]], q = turnZ(turn), p = q.map((v) => v * lift);
  w.extrude({ at: p, turn, shape: lobed(41, n, 108), h: 13, smooth: true, color: look.brass, gloss: 0.5, depth: 0 });
  w.lathe({ at: p.map((v, i) => v + q[i] * 13), turn, profile: [[34, 0], [34, 5], [17, 13], [12, 24], [12, 48]], color: look.brass, gloss: 0.6, creases: [1], layer: 1 });
  w.lathe({ at: p.map((v, i) => v + q[i] * 44), turn, profile: [[15, 0], [19, 5], [20, 12], [25, 34], [32, 58], [35, 78], [33, 95], [25, 108], [13, 115], [0.5, 117]], color: shade(look.deep, -0.1), gloss: 0.45, layer: 2 });
  w.done();
}
const turnZ = (turn) => { let v = [0, 0, 1]; for (const [ax, d] of turn) { const a = (d * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a), [x, y, z] = v; v = ax === "x" ? [x, y * c - z * s, y * s + z * c] : [x * c + z * s, y, -x * s + z * c]; } return v; };

function padlock(g, look, [x, y], k, open, color) {
  g.with({ at: [x, y], scale: k }, () => { g.with({ at: [5, 0], rot: open * 0.5 }, () => g.line([[0, 1], [0, -5], ...range(9, (i) => polar(5, (-i / 8) * Math.PI, [-5, -5])), [-10, lerp(1, -3, open)]], { stroke: color, thick: 2.2 })); g.rect(-8, 0, 16, 12, { r: 2.4, fill: color }); });
}
const solid = (g, k, at, draw) => g.with({ at, scale: k }, () => { const w = space(g, VIEW); draw(w); w.done(); });
/** Your phone, with the bank's page not opened yet. */
export function asking(g, look, at) {
  g.rect(at[0] - 108, at[1] - 224, 240, 480, { r: 34, fill: look.shadow, alpha: 0.34 });
  solid(g, 1, at, (w) => phone(w, look, { at: hover(w, [0, 0]), screen: (g) => {
    const ink = look.navy, F = '"Libre Franklin", sans-serif', pale = mix(look.paper, look.sky, 0.38);
    g.rect(-94, -190, 188, 34, { r: 17, fill: mix(look.paper, look.sky, 0.24) }); padlock(g, look, [-74, -177], 0.85, 1, ink); g.type("bank.example", [-54, -167.5], 16, { fill: ink, font: F, weight: 600, base: "alphabetic", anchor: "start" });
    g.type("Your bank", [-88, -92], 34, { fill: ink, weight: 500, base: "alphabetic", anchor: "start" });
    for (const [y, t] of [[-54, "Name"], [14, "Password"]]) g.type(t, [-88, y], 12, { fill: ink, font: F, base: "alphabetic", anchor: "start" }).rect(-88, y + 8, 176, 36, { r: 5, fill: shade(look.paper, 0.4), stroke: mix(ink, look.paper, 0.5), thick: 1 });
    g.rect(-88, 92, 176, 42, { r: 21, fill: pale }).type("waiting", [0, 118.5], 15, { fill: mix(ink, look.paper, 0.3), font: F, weight: 600, base: "alphabetic" });
  } }));
}
export const BK = 1.75, COLS = 9, ROWS = 17, PITCH = 23.2, HOME = [5, 12]; // the phone that holds the rings, and the place of the one we need
export const slotAt = ([c, r]) => [(c - 4) * PITCH, -192 + r * PITCH];
/** Your phone from close by: the rings it came with, and the bar that says whether the chain holds. */
export function keeper(g, look, at, { open = 0, lit = 0 }) {
  g.rect(at[0] - 210 + 12, at[1] - 420 + 16, 420, 840, { r: 60, fill: look.shadow, alpha: 0.34 });
  solid(g, BK, at, (w) => phone(w, look, { at: hover(w, [0, 0]), screen: (g) => {
    g.rect(-108, -228, 216, 456, { fill: look.deep });
    for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
      const p = slotAt([c, r]), i = r * COLS + c, ours = c === HOME[0] && r === HOME[1], n = 6 + Math.floor(hash(i, 5) * 13), B = shade(look.brass, (hash(i, 8) - 0.5) * 0.2 - 0.1 - 0.24 * lit);
      g.circle(p, 10.6, { fill: shade(look.deep, -0.32) }).arc(p, 10.6, 0.4, 2.7, { stroke: mix(look.deep, look.sky, 0.35), width: 0.9 }); if (ours) { g.type("L", [p[0], p[1] + 2.9], 8, { fill: look.brass, base: "alphabetic", weight: 600 }); continue; }
      g.with({ at: p }, () => { g.poly([range(36, (j) => polar(9.4, (j / 36) * TAU)), lobed(7.6, n, 72)], { rule: "evenodd", fill: B, stroke: look.edge, width: 0.8 }); g.arc([0, 0], 9, 2.7, 5.2, { stroke: shade(B, 0.45), thick: 0.45 }); g.type(String.fromCharCode(65 + Math.floor(hash(i, 21) * 26)), [0, 2.9], 8, { fill: B, base: "alphabetic", weight: 600 }); });
    }
    g.rect(-108, 199, 216, 40, { fill: look.paper }); padlock(g, look, [-57, 209.6], 0.7, open, look.navy); g.type(open > 0.5 ? "not the bank" : "bank.example", [-42, 217.5], 14, { fill: look.navy, font: '"Libre Franklin", sans-serif', weight: 600, base: "alphabetic", anchor: "start" });
  } }));
}
