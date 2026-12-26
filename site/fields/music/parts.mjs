// Objects shared by the Music drawings. Instruments are drawn in millimeters, seen from the front with the strings running up the page:
// place them with { at: [x, y], k: scale }. The note to follow is always the red string.
// t is always counted in swings of the lowest note, so 1 is one full swing. About 0.6 swings a second looks right (t: env.t * 0.6).
import { TAU, add, clamp, dist, hash, lerp, part, perp, polar, rad, range, ring, smooth, sub, through, unit } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";

// ---- Numbers
/** The twelve notes by semitone, 0 is C. For flats pass your own list to dial, or a name to note. */
export const NAMES = ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];
/** How many times faster a note swings when it is this many semitones higher (equal steps). */
export const ratio = (semis) => 2 ** (semis / 12);
/** Swings a second. 0 is middle C, 9 is the A that orchestras tune to (440). */
export const hertz = (semis) => 440 * 2 ** ((semis - 9) / 12);
/** Distance from the nut to fret n on a string this long. */
export const fretAt = (n, long = 650) => long * (1 - 2 ** (-n / 12));
/** Sideways shift of a string at u (0 to 1 along it). modes is a list of [n, size, phase]: mode n has n loops and swings n times as fast. */
export const swing = (u, t, modes) => { let y = 0; for (const [n, a, ph = 0] of modes) y += a * Math.sin(n * Math.PI * u) * Math.cos(TAU * n * t + ph); return y; };
/** The modes of a string pulled aside by `size` at the point `at` (0 to 1) and let go. */
export const plucked = (at = 0.2, size = 1, count = 9) => range(count, (i) => { const n = i + 1; return [n, (2 * size * Math.sin(n * Math.PI * at)) / (n * n * Math.PI * Math.PI * at * (1 - at))]; });
/** Shift of a bowed string at u, measured from the bridge: two straight pieces with a corner that runs round and round. */
export const bowed = (u, t) => { const p = ((t % 1) + 1) % 1, up = p < 0.5, c = clamp(up ? 2 * p : 2 - 2 * p, 1e-4, 1 - 1e-4), h = 4 * c * (1 - c) * (up ? 1 : -1); return u < c ? (h * u) / c : (h * (1 - u)) / (1 - c); };

// ---- Small helpers
/** Soft shadow of a flat object lying on the page: the same outline, moved. */
export function cast(g, look, shape, by = [10, 14], strength = 0.34) { const n = clamp(Math.round(Math.hypot(...by) / (2.6 * g.px)), 5, 20); for (let i = 1; i <= n; i++) g.with({ at: [(by[0] * i) / n, (by[1] * i) / n] }, () => g.poly(shape, { fill: look.shadow, alpha: (strength / n) * 1.5 })); return g; }
/** A note name with a drawn sharp or flat sign (the fonts have none). name: "F♯", "B♭", "C". o as in g.type. */
export function note(g, name, at, size, o = {}) {
  const [l, m] = [name[0], name[1]], { fill = g.ink, rot = 0, alpha: a = 1 } = o, w = m ? size * 0.36 : 0;
  return g.with({ at, rot, alpha: a }, () => {
    g.type(l, [-w / 2, 0], size, { ...o, rot: 0, alpha: 1 }); if (!m) return;
    const x = size * ({ A: 0.34, B: 0.3, C: 0.33, D: 0.38, E: 0.28, F: 0.27, G: 0.37 }[l] + 0.13) - w / 2, y = -size * 0.2, h = size * 0.24, q = size * 0.075;
    if (m === "♯") g.line([[[x - q, y - h], [x - q, y + h * 1.12]], [[x + q, y - h * 1.12], [x + q, y + h]]], { stroke: fill, thick: size * 0.035, cap: "butt" }).line([[[x - q * 2.2, y - q * 0.9], [x + q * 2.2, y - q * 1.9]], [[x - q * 2.2, y + q * 1.9], [x + q * 2.2, y + q * 0.9]]], { stroke: fill, thick: size * 0.072, cap: "butt" });
    else g.line([[x - q, y - h * 1.3], [x - q, y + h * 0.9]], { stroke: fill, thick: size * 0.04, cap: "butt" }).line(through([[x - q, y + h * 0.05], [x + q * 0.7, y - h * 0.22], [x + q * 1.5, y + h * 0.12], [x - q, y + h * 0.9]], 8), { stroke: fill, thick: size * 0.055 });
  });
}
const grainStep = (g, want) => Math.max(want, 4.5 * g.px);
/** Straight wood grain running up the page inside a shape. */
function grain(g, look, shape, [x0, y0, x1, y1], color, o = {}) {
  const s = grainStep(g, o.gap ?? 3), n = Math.floor((x1 - x0) / s);
  g.with({ clip: shape }, () => g.line(range(n, (i) => { const x = x0 + (i + 0.5 + (hash(i, 3) - 0.5) * 0.7) * s, k = (hash(i, 4) - 0.5) * 1.6; return [[x, y0], [x + k, (y0 + y1) / 2], [x, y1]]; }), { stroke: shade(color, -0.34), width: 0.8, alpha: o.alpha ?? 0.34 }));
}
const mirrored = (pts, n = 9) => { const r = Array.isArray(pts[0][0]) ? pts.flatMap((p) => (p.length > 2 ? through(p, n) : p)) : through(pts, n); return [...r, ...[...r].reverse().map(([x, y]) => [-x, y])]; };

// ---- The string. Draws a long exposure of a moving string (ghosts) and the string itself at time t, from a to b.
// o: { modes, or shape: (u, t) => shift; amp, t, thick, color, ghosts (how many positions blur together, 0 for none), live 0-1, wound, shadow: [dx, dy] }
// A positive shift is to the right of a string running down the page, and up from one running to the right.
export function string(g, look, a, b, o = {}) {
  const { t = 0, thick = 4, color = look.string, ghosts = 17, amp = 1, modes, live = 1, light = 0.5 } = o, L = dist(a, b), d = unit(sub(b, a)), m = [d[1], -d[0]];
  const f = o.shape ?? (modes ? (u, q) => swing(u, q, modes) : () => 0), still = !amp || (!modes && !o.shape), N = still ? 1 : o.n ?? 72;
  const at = (q) => range(N + 1, (i) => { const u = i / N, p = add(a, d, L * u); return still ? p : add(p, m, amp * f(u, q)); });
  if (!still && ghosts) for (let i = 0; i < ghosts; i++) g.line(at((i + 0.3) / ghosts), { stroke: color, thick: Math.max(thick * 0.9, 1.1 * g.px), alpha: (o.blur ?? 1) * clamp(4.2 / ghosts, 0.05, 0.5), cap: "butt" });
  if (live <= 0) return g;
  const now = at(t); if (o.shadow) g.line(now.map((p) => add(p, o.shadow)), { stroke: look.shadow, thick: thick * 1.2, alpha: 0.3, cap: "butt" });
  const e = m[1] < -0.01 || (Math.abs(m[1]) <= 0.01 && m[0] < 0) ? 1 : -1;
  return g.with({ alpha: live }, () => g.cord(now, thick, color, { light: 0, twist: o.wound ? Math.max(thick * 0.5, 3 * g.px) : 0, outline: thick / g.px > 2.4 ? 1 : 0.6 }).line(now.map((p) => add(p, m, e * thick * 0.22)), { stroke: shade(look.ivory, 0.6), thick: thick * 0.15, alpha: light, cap: "butt" }));
}
/** Where the live string is at u. Same options as string. */
export const onString = (a, b, u, o = {}) => { const d = unit(sub(b, a)), y = (o.amp ?? 1) * (o.shape ? o.shape(u, o.t ?? 0) : o.modes ? swing(u, o.t ?? 0, o.modes) : 0); return add(add(a, d, dist(a, b) * u), [d[1], -d[0]], y); };
/** A brass pin seen from above, for a string to turn around or end on. */
export function pin(g, look, p, r = 8, color = look.brass) { return g.circle(add(p, [r * 0.35, r * 0.5]), r * 1.12, { fill: look.shadow, alpha: 0.3 }).circle(p, r, { fill: g.radial(p, r, [[0, shade(color, 0.6)], [0.45, color], [1, shade(color, -0.36)]], add(p, [-r * 0.35, -r * 0.4])), stroke: look.edge, width: 1.1 }).circle(p, r * 0.36, { fill: shade(color, 0.35), stroke: shade(color, -0.45), width: 0.8 }); }

// ---- The guitar, front view, in millimeters. The origin is the middle of the sound hole. Strings run from the nut (y = NUT) to the saddle (y = SADDLE), 650 mm.
// s: { at, k, t, amp (mm), modes, red: which string is the red one (0 the lowest, at the left, to 5) or -1, fret: where the red string is held down (0 open; only the part below the fret swings), thick (mm), ghosts, shadow: 0-1 }
// guitarString(i, y) is the x of string i at height y.
export const NUT = -481, SADDLE = 169;
export const guitarString = (i, y) => (i - 2.5) * lerp(8.5, 11.6, (y - NUT) / 650);
const GUITAR = mirrored([[0, -156], [52, -156], [94, -150], [126, -124], [140, -82], [135, -38], [122, 4], [117.5, 36], [123, 70], [143, 110], [167, 150], [182, 184], [185.5, 216], [177, 258], [151, 296], [108, 321], [56, 333], [0, 335]]);
const TILE = (() => { const M = 34, out = { ivory: [], string: [], ebony: [], amber: [] }; for (let m = 0; m < M; m++) for (let c = 0; c < 7; c++) for (let r = 0; r < 5; r++) { const q = Math.abs(c - 3) + Math.abs(r - 2), key = q < 1 ? "string" : q < 2 ? "ivory" : q === 2 ? "amber" : "ebony", a0 = ((m + c / 7) / M) * TAU, a1 = ((m + (c + 1) / 7) / M) * TAU, r0 = 52.5 + r * 1.9, r1 = r0 + 1.9; if (key !== "ebony") out[key].push([polar(r0, a0), polar(r0, a1), polar(r1, a1), polar(r1, a0)]); } return out; })();
export function guitar(g, look, s = {}) {
  const { at = [0, 0], k = 1, t = 0, amp = 0, modes = [[1, 1]], red = 3, fret = 0, shadow = 1 } = s;
  return g.with({ at, scale: k }, () => {
    const [vx0, vy0, vx1, vy1] = g.env.view.map((v, i) => (v - at[i % 2]) / k), fine = g.px < 0.9;
    if (shadow) cast(g, look, GUITAR, [12, 17], 0.36 * shadow);
    g.poly(GUITAR, { fill: g.linear([-190, -160], [190, 330], [[0, shade(look.spruce, 0.34)], [0.42, look.spruce], [1, shade(look.spruce, -0.17)]]) });
    grain(g, look, GUITAR, [-186, -158, 186, 336], look.spruce, { gap: 3.1, alpha: 0.3 });
    g.with({ clip: GUITAR }, () => { for (const [w, c] of [[17, look.ebony], [15.4, look.ivory], [12, look.ebony], [10.6, look.rosewood]]) g.poly(GUITAR, { stroke: c, thick: w }); });
    g.poly(GUITAR, { stroke: look.edge, width: 1.4 });
    // the rosette and the hole
    g.circle([0, 0], 57.2, { stroke: look.ebony, thick: 15.6 });
    for (const [r, w, c] of [[63.4, 1.5, look.ivory], [51.2, 1.5, look.ivory], [48, 1.3, look.ivory], [66.8, 1.2, look.rosewood], [45.2, 2.2, look.rosewood]]) g.circle([0, 0], r, { stroke: c, thick: w });
    if (fine) for (const c in TILE) if (TILE[c].length) g.poly(TILE[c], { fill: look[c] });
    if (!fine) g.circle([0, 0], 57.2, { stroke: look.amber, thick: 5 });
    const dark = mix(look.ebony, look.rosewood, 0.3);
    g.circle([0, 0], 43.5, { fill: g.radial([0, 0], 44, [[0, shade(dark, -0.12)], [0.75, shade(dark, -0.3)], [1, shade(dark, -0.5)]], [12, 16]) }).with({ clip: ring([0, 0], 43.5) }, () => g.poly([ring([0, 0], 46), ring([-1.8, -2.4], 43.5)], { fill: shade(look.spruce, 0.12), rule: "evenodd" }).circle([-1.8, -2.4], 43.5, { stroke: look.edge, width: 0.9 })).circle([0, 0], 43.5, { stroke: look.edge, width: 1.2 });
    // fingerboard and frets
    const end = range(17, (i) => { const x = lerp(31.5, -31.5, i / 16); return [x, -Math.sqrt(49 * 49 - x * x)]; }), wide = (y) => lerp(26, 31.5, (y - NUT) / 430), board = [[-26, NUT], [26, NUT], ...end];
    g.poly(board.map(([x, y]) => [x + 5, y + 4]), { fill: look.shadow, alpha: 0.28 }).poly(board, { fill: g.linear([-31, 0], [31, 0], [[0, shade(look.ebony, 0.2)], [0.3, look.ebony], [1, shade(look.ebony, -0.25)]]), stroke: look.edge, width: 1.2 });
    for (let n = 1; n <= 18; n++) { const y = NUT + fretAt(n), w = wide(y); g.line([[-w, y + 0.9], [w, y + 0.9]], { stroke: look.edge, thick: 2.6, cap: "butt" }).line([[-w, y], [w, y]], { stroke: shade(look.brass, 0.3), thick: 1.9, cap: "butt" }); }
    // head, with slots and six tuners
    if (vy0 < NUT + 10) { const H = [[-26, NUT], [26, NUT], [33, NUT - 24], [36, NUT - 178], [22, NUT - 186], [0, NUT - 196], [-22, NUT - 186], [-36, NUT - 178], [-33, NUT - 24]]; for (const e of [-1, 1]) range(3, (j) => { const y = NUT - 48 - j * 46; g.rect(e > 0 ? 34 : -52, y - 2.5, 18, 5, { fill: look.brass, stroke: look.edge, width: 0.9 }).ellipse([e * 57, y], 8, 10, { fill: look.ivory, stroke: look.edge, width: 1.1 }); }); g.poly(H, { fill: g.linear([-36, 0], [36, 0], [[0, shade(look.rosewood, 0.18)], [1, shade(look.rosewood, -0.2)]]), stroke: look.edge, width: 1.3 }); for (const e of [-1, 1]) { g.rect(e * 17 - 6, NUT - 160, 12, 128, { r: 6, fill: shade(look.ebony, -0.3), stroke: look.edge, width: 1 }); range(3, (j) => g.rect(e * 17 - 6, NUT - 52 - j * 46, 12, 8, { fill: look.ivory, stroke: look.edge, width: 0.9 })); } }
    // bridge
    const B = mirrored([[[42, 153], [44, 158]], [[90, 160], [94, 166], [94, 174], [90, 180]], [[44, 181], [42, 186]]]).filter((p) => p); cast(g, look, B, [4, 6], 0.4);
    g.poly(B, { fill: g.linear([0, 152], [0, 187], [[0, shade(look.rosewood, 0.22)], [0.4, look.rosewood], [1, shade(look.rosewood, -0.28)]]), stroke: look.edge, width: 1.2 }).rect(-41, SADDLE - 1.9, 82, 3.8, { fill: look.ivory, stroke: look.edge, width: 0.9 }).rect(-41, 176, 82, 7, { fill: shade(look.rosewood, -0.3) }).line([[[-41, 176], [41, 176]], [[-41, 183], [41, 183]]], { stroke: look.ivory, thick: 1.2, cap: "butt" });
    // strings: three wound, three gut
    for (let i = 0; i < 6; i++) { if (i === red) continue; const w = 2.1 - i * 0.19, y0 = Math.max(NUT, vy0 - 20), a = [guitarString(i, y0), y0], b = [guitarString(i, SADDLE), SADDLE], c = i < 3 ? look.brass : look.ivory; g.line([add(a, [3, 0]), add([b[0], b[1] - 8], [3, 0])], { stroke: look.shadow, thick: w, alpha: 0.25, cap: "butt" }).cord([a, b, [b[0], 180]], w, c, { outline: 0.8, light: 0.5, twist: i < 3 && w / g.px > 4 ? 2.2 : 0 }); }
    if (red >= 0) { const y0 = NUT + (fret ? fretAt(fret) : 0), a = [guitarString(red, y0), y0], b = [guitarString(red, SADDLE), SADDLE]; if (fret) g.cord([[guitarString(red, NUT), NUT], a], s.thick ?? 1.8, look.string, { outline: 0.8, light: 0.4 }); string(g, look, a, b, { t, amp, modes, thick: s.thick ?? 1.8, ghosts: s.ghosts ?? 18 }); g.cord([b, [b[0], 180]], s.thick ?? 1.8, look.string, { outline: 0.8 }); }
    g.rect(-27, NUT - 3, 54, 5, { fill: look.ivory, stroke: look.edge, width: 1 });
  });
}

// ---- The violin, front view, in millimeters. The origin is where the red string crosses the bridge. Strings run from the nut (y = -328) to the bridge (y = 0).
// s: { at, k, t, amp (mm), shape (u, t) with u from the bridge, red: which string (0 the lowest, at the left, to 3) or -1, thick (mm), ghosts, shadow: 0-1 }
// violinString(i, y) is the x of string i at height y. varnish(look) is the color of the body.
// violinTop, violinStrings are the two halves, for drawing a bow between or over them.
export const VNUT = -328;
const V0 = -5.65; // the middle of the violin, when string 2 stands at x = 0
export const violinString = (i, y) => V0 + (i - 1.5) * lerp(5.6, 11.3, clamp((y - VNUT) / 328));
const VIOLIN = mirrored([[[0, -196], [14, -196.5], [36, -194], [60, -183], [77, -162], [83.5, -134], [80, -106], [70.5, -83], [67.5, -70], [70, -62.5], [78.5, -59.5]], [[78.5, -59.5], [77.5, -54]], [[77.5, -54], [66, -50], [58, -38], [54.5, -20], [56, -2], [63, 13], [77, 21.5], [93, 22.5]], [[93, 22.5], [94.5, 28.5]], [[94.5, 28.5], [87.5, 33], [87, 41], [94, 56], [101.5, 74], [103.5, 92], [99, 118], [84, 140], [60, 152.5], [30, 159], [0, 160]]], 8);
const FHOLE = (() => { const c = through([[23.5, -29], [23, -36], [29, -40.5], [34.5, -35], [36.2, -20], [37, 0], [39.6, 17], [44, 30], [51, 35.5], [56.5, 30], [55, 23.5]], 7), n = c.length - 1, w = (u) => 0.7 + 2.1 * Math.sin(Math.PI * clamp((u - 0.12) / 0.76)) ** 0.8, side = (s) => c.map((p, i) => add(p, perp(unit(sub(c[Math.min(n, i + 1)], c[Math.max(0, i - 1)]))), s * w(i / n))); return [...side(1), ...side(-1).reverse()]; })();
export const varnish = (look) => mix(look.amber, look.rosewood, 0.42);
const inV = (g, s, fn) => g.with({ at: s.at ?? [0, 0], scale: s.k ?? 1 }, () => g.with({ at: [V0, 0] }, fn));
/** Everything but the strings: body, neck, scroll, pegs, bridge and tailpiece. */
export function violinTop(g, look, s = {}) {
  const V = varnish(look);
  return inV(g, s, () => {
    if ((s.shadow ?? 1) > 0) cast(g, look, VIOLIN, [9, 13], 0.4);
    g.poly(VIOLIN, { fill: g.linear([-105, -190], [105, 160], [[0, shade(V, 0.3)], [0.4, V], [1, shade(V, -0.24)]]) });
    g.with({ clip: VIOLIN }, () => { // the arched top: darker toward the edge, lighter down the middle
      for (let i = 0; i < 14; i++) g.poly(VIOLIN, { stroke: shade(look.rosewood, -0.1), thick: 14 + i * 3.4, alpha: 0.028 });
      g.rect(-16, -200, 26, 364, { fill: g.linear([-16, 0], [10, 0], [[0, alpha(shade(look.amber, 0.5), 0)], [0.5, alpha(shade(look.amber, 0.5), 0.34)], [1, alpha(shade(look.amber, 0.5), 0)]]) });
    });
    grain(g, look, VIOLIN, [-104, -198, 104, 162], V, { gap: 1.9, alpha: 0.28 });
    g.with({ clip: VIOLIN }, () => { g.poly(VIOLIN, { stroke: shade(look.ebony, -0.1), thick: 11.4, alpha: 0.9 }).poly(VIOLIN, { stroke: shade(look.spruce, -0.12), thick: 9.6 }).poly(VIOLIN, { stroke: shade(look.ebony, -0.1), thick: 8.4, alpha: 0.9 }).poly(VIOLIN, { stroke: shade(V, 0.16), thick: 7 }).poly(VIOLIN, { stroke: shade(V, -0.25), thick: 2.4, alpha: 0.7 }); });
    g.poly(VIOLIN, { stroke: look.edge, width: 1.4 });
    for (const e of [1, -1]) g.with({ scale: [e, 1] }, () => { const dark = shade(look.ebony, -0.35); g.poly(FHOLE, { fill: dark, stroke: look.edge, width: 0.9 }).circle([23.8, -28.4], 3.3, { fill: dark }).circle([54.6, 23.4], 4.4, { fill: dark }).line([[[33, 0.6], [41, -0.6]]], { stroke: dark, thick: 1.1 }).line(range(13, (i) => [23.8 + 3.3 * Math.cos(0.4 + i * 0.16), -28.4 + 3.3 * Math.sin(0.4 + i * 0.16)]), { stroke: shade(V, 0.45), thick: 0.7 }).arc([54.6, 23.4], 4.4, 0.3, 1.9, { stroke: shade(V, 0.45), thick: 0.8 }); });
    // tailpiece and end button
    const T = mirrored([[0, 56], [19, 56], [21, 62], [17, 92], [11.5, 130], [9.5, 150], [0, 153]], 7); cast(g, look, T, [3.5, 5], 0.5);
    g.rect(-17, 153.5, 34, 5.5, { r: 2, fill: look.ebony, stroke: look.edge, width: 1 }).line([[-4, 150], [-4, 162]], { stroke: look.edge, thick: 2.4 }).line([[4, 150], [4, 162]], { stroke: look.edge, thick: 2.4 }).circle([0, 162.5], 5, { fill: look.ebony, stroke: look.edge, width: 1 });
    g.poly(T, { fill: g.linear([-20, 0], [20, 0], [[0, shade(look.ebony, 0.08)], [0.32, shade(look.ebony, 0.34)], [0.5, look.ebony], [1, shade(look.ebony, -0.3)]]), stroke: look.edge, width: 1.2 }).line([[-19.4, 63], [19.4, 63]], { stroke: shade(look.brass, 0.2), thick: 1.4, cap: "butt" });
    // scroll and pegbox
    const maple = mix(look.spruce, look.rosewood, 0.45), box = mirrored([[12.4, VNUT + 6], [12.4, VNUT - 6], [11, VNUT - 40], [9, VNUT - 66], [10, VNUT - 76]], 6), curl = mirrored([[0, -436], [8, -434], [12, -426], [12.5, -414], [11, -398], [0, -392]], 7);
    for (const [e, y] of [[-1, -346], [1, -358], [-1, -372], [1, -384]]) { g.poly([[e * 8, y - 2.6], [e * 26, y - 3.6], [e * 26, y + 3.6], [e * 8, y + 2.6]], { fill: shade(look.ebony, 0.1), stroke: look.edge, width: 1 }).ellipse([e * 34, y], 10, 7, { fill: g.linear([0, y - 7], [0, y + 7], [[0, shade(look.ebony, 0.35)], [0.5, look.ebony], [1, shade(look.ebony, -0.3)]]), stroke: look.edge, width: 1.1 }).circle([e * 44.4, y], 1.9, { fill: look.ivory, stroke: look.edge, width: 0.8 }); }
    for (const e of [-1, 1]) g.ellipse([e * 14, -408], 7.6, 11, { fill: g.linear([-22, -418], [22, -398], [[0, shade(maple, 0.3)], [1, shade(maple, -0.25)]]), stroke: look.edge, width: 1.2 }, e * 0.12).ellipse([e * 16.4, -407.5], 3.8, 6.2, { fill: shade(maple, -0.12), stroke: look.edge, width: 0.9 }, e * 0.12).ellipse([e * 17.6, -407], 1.5, 2.6, { fill: shade(maple, 0.2), stroke: look.edge, width: 0.8 }, e * 0.12);
    g.poly(curl, { fill: g.linear([-13, 0], [13, 0], [[0, shade(maple, -0.05)], [0.4, shade(maple, 0.34)], [1, shade(maple, -0.28)]]), stroke: look.edge, width: 1.2 }).line([-4.5, 4.5].map((x) => through([[x * 0.4, -434], [x, -426], [x, -410], [x * 0.9, -396]], 6)), { stroke: shade(maple, -0.45), thick: 1.1 });
    g.poly(box, { fill: g.linear([-12, 0], [12, 0], [[0, shade(maple, 0.22)], [1, shade(maple, -0.2)]]), stroke: look.edge, width: 1.2 }).poly(mirrored([[0, -394], [5, -392], [7.4, -372], [8.4, VNUT - 8], [0, VNUT - 7]], 6), { fill: shade(look.rosewood, -0.55), stroke: look.edge, width: 1 });
    for (const y of [-346, -358, -372, -384]) g.line([[-9, y], [9, y]], { stroke: look.edge, thick: 5.6, cap: "butt" }).line([[-9, y], [9, y]], { stroke: shade(look.ebony, 0.16), thick: 4.2, cap: "butt" });
    // fingerboard and bridge
    const F = [[-12, VNUT], [12, VNUT], [21, -58], ...range(9, (i) => { const x = lerp(21, -21, i / 8); return [x, -54 - 4 * (x / 21) ** 2]; }), [-21, -58]]; g.poly(F.map(([x, y]) => [x + 6, y + 8]), { fill: look.shadow, alpha: 0.3 });
    g.poly(F, { fill: g.linear([-21, 0], [21, 0], [[0, look.ebony], [0.28, shade(look.ebony, 0.32)], [0.55, look.ebony], [1, shade(look.ebony, -0.3)]]), stroke: look.edge, width: 1.2 }).rect(-12.5, VNUT - 5, 25, 5.4, { fill: shade(look.ebony, 0.24), stroke: look.edge, width: 1 });
    g.poly([[-21, -1], [21, -1], [26, 9], [-16, 9]], { fill: look.shadow, alpha: 0.32 }).poly([[-21.5, -2.6], [21.5, -2.6], [20.5, 2.8], [-20.5, 2.8]], { fill: g.linear([0, -3], [0, 3], [[0, shade(look.spruce, 0.45)], [0.45, shade(look.spruce, 0.15)], [1, shade(look.spruce, -0.3)]]), stroke: look.edge, width: 1.2 });
  });
}
const PEGY = [-346, -372, -384, -358];
/** The four strings, from the pegs to the tailpiece. */
export function violinStrings(g, look, s = {}) {
  const { red = 2, t = 0, amp = 0, shape = bowed, thick = 1.7 } = s;
  return g.with({ at: s.at ?? [0, 0], scale: s.k ?? 1 }, () => {
    const order = [0, 1, 2, 3].filter((i) => i !== red); if (red >= 0) order.push(red);
    for (const i of order) {
      const on = i === red, w = on ? thick : 1.5 - i * 0.18, c = on ? look.string : i === 3 ? look.ivory : mix(look.brass, look.ivory, 0.45), nut = [violinString(i, VNUT), VNUT - 3], br = [violinString(i, 0), 0], tail = [V0 + (i - 1.5) * 8.4, 60], py = PEGY[i], e = i < 2 ? -1 : 1, peg = [V0 + e * 2.5, py + 2.4], o = { outline: 0.7, light: 0.5 };
      g.line([add(nut, [3, 10]), add(br, [6, -4]), add(tail, [2, 0])], { stroke: look.shadow, thick: w * 1.1, alpha: 0.3, cap: "butt" });
      g.cord([nut, peg], w, c, o); for (let j = 0; j < 4; j++) g.cord([[peg[0] - 1.4 + j * e * w * 1.05, py - 2.7], [peg[0] - 1.4 + j * e * w * 1.05, py + 2.7]], w, c, o);
      if (on && amp) string(g, look, br, nut, { shape, amp, t, thick: w, ghosts: s.ghosts ?? 16 }); else g.cord([nut, br], w, c, o);
      g.cord([br, tail], w, c, o).circle(tail, w * 0.95, { fill: shade(look.brass, 0.2), stroke: look.edge, width: 0.9 });
    }
  });
}
export const violin = (g, look, s = {}) => { violinTop(g, look, s); return violinStrings(g, look, s); };

// ---- The bow, seen from above: 650 mm of hair with the stick leaning over it. The origin is the middle of the hair; the hand end (the frog) is on the right.
// s: { at, k, rot, shadow: [dx, dy] }
export function bow(g, look, s = {}) {
  const { at = [0, 0], k = 1, rot = 0, shadow = [10, 14] } = s, stick = (x) => -10.5 - 7 * (x / 330) ** 2, wide = (x) => lerp(5.6, 8.8, part(x, -330, 380)), W = mix(look.rosewood, look.amber, 0.22);
  const xs = range(49, (i) => lerp(-336, 384, i / 48)), rod = [...xs.map((x) => [x, stick(x) - wide(x) / 2]), ...[...xs].reverse().map((x) => [x, stick(x) + wide(x) / 2])], hair = [[-328, -4.4], [302, -5], [302, 5], [-328, 4]];
  return g.with({ at, scale: k, rot }, () => {
    if (shadow) for (const q of [hair, rod]) cast(g, look, q, shadow, 0.25);
    g.poly(hair, { fill: g.linear([0, -5], [0, 5], [[0, shade(look.ivory, 0.3)], [0.6, look.ivory], [1, shade(look.ivory, -0.2)]]), stroke: look.edge, width: 1 });
    const n = clamp(Math.round(9 / (3.2 * g.px)), 4, 30); g.line(range(n, (i) => { const u = (i + 0.5) / n, y0 = lerp(-4.3, 3.9, u), y1 = lerp(-4.8, 4.8, u); return [[-328, y0], [-90, y0 + (hash(i, 8) - 0.5) * 0.5], [120, y1 + (hash(i, 9) - 0.5) * 0.5], [302, y1]]; }), { stroke: shade(look.ivory, -0.42), width: 0.8, alpha: 0.6, cap: "butt" });
    // head, frog and button
    g.poly([[298, -6], [303, stick(303)], [346, stick(346)], [348, -1], [343, 6.5], [298, 6]], { fill: g.linear([0, -14], [0, 7], [[0, shade(look.ebony, 0.3)], [1, shade(look.ebony, -0.25)]]), stroke: look.edge, width: 1.2 }).rect(296, -5.6, 9, 11.4, { fill: shade(look.brass, 0.25), stroke: look.edge, width: 1 }).circle([326, -2.6], 4.1, { fill: look.ivory, stroke: look.edge, width: 1 }).circle([326, -2.6], 2, { fill: shade(look.ivory, 0.5), stroke: shade(look.ivory, -0.35), width: 0.7 });
    g.poly(rod, { fill: g.linear([0, -20], [0, -6], [[0, shade(W, 0.42)], [0.5, W], [1, shade(W, -0.34)]]), stroke: look.edge, width: 1.2 }).line(xs.slice(1, -4).map((x) => [x, stick(x) - wide(x) * 0.2]), { stroke: shade(W, 0.7), thick: 1, alpha: 0.7 });
    const H = through([[-316, stick(-316) - 3.1], [-338, -21], [-349, -19], [-345, -9], [-338, 4.6], [-329, 5], [-326, -5], [-314, stick(-314) + 2.9]], 6);
    g.poly(H, { fill: g.linear([-345, -20], [-325, 5], [[0, shade(W, 0.3)], [1, shade(W, -0.3)]]) }).line(H, { stroke: look.edge, width: 1.2 }).line([[-345, -9], [-338.6, 4.2]], { stroke: look.ivory, thick: 2 });
    const wrap = [256, 292]; g.poly([[wrap[0], stick(256) - 5], [wrap[1], stick(292) - 5.2], [wrap[1], stick(292) + 5.2], [wrap[0], stick(256) + 5]], { fill: shade(look.brass, 0.2), stroke: look.edge, width: 1 }).line(range(12, (i) => { const x = 258 + i * 3; return [[x, stick(x) - 5], [x, stick(x) + 5]]; }), { stroke: shade(look.brass, -0.45), width: 0.8 });
    g.rect(368, stick(376) - 5, 16, 10, { r: 2, fill: g.linear([0, stick(376) - 5], [0, stick(376) + 5], [[0, shade(look.brass, 0.5)], [1, shade(look.brass, -0.3)]]), stroke: look.edge, width: 1.1 });
  });
}

// ---- The ring of twelve notes: a round board with a brass pin for each semitone, C at the top, going around like a clock.
// Give it a space, best with yaw 0 and pitch 60 to 90. s: { order: "semitones" or "fifths", caps: { 0: color } (painted pin heads, by semitone), names: 0-1 to fade them, or a list of twelve names }
// pinOf(n) is where the pin of semitone n stands, for w.p. lace() runs a string through a list of semitones.
// DIAL holds its sizes: r of the board, r of the ring of pins, height of the board, height of the string.
export const DIAL = { r: 230, pins: 146, top: 20, string: 30 };
const slot = (n, order) => (order === "fifths" ? (n * 7) % 12 : n);
export const pinOf = (n, order, r = DIAL.pins, z = DIAL.string) => { const a = (slot(((n % 12) + 12) % 12, order) / 12) * TAU; return [r * Math.sin(a), r * Math.cos(a), z]; };
export function dial(w, look, s = {}) {
  const { order, caps = {}, names = 1 } = s, list = Array.isArray(names) ? names : NAMES, show = Array.isArray(names) ? 1 : names, { g } = w, { r, pins, top } = DIAL, disc = (q) => range(120, (i) => polar(q, (i / 120) * TAU)), k = Math.abs(w.p([1, 0, 0])[0] - w.p([0, 0, 0])[0]), sq = w.eye[2];
  w.shadow([14, -20, -6], r * 1.13, r * 1.13, 0.75);
  w.cylinder({ at: [0, 0, 0], r, h: top, n: 120, color: look.rosewood, layer: -0.9, width: 1.3 });
  w.paint([0, 0, top], () => {
    const at = (q) => disc(q).map((p) => w.p([...p, top])), c = w.p([0, 0, top]);
    g.poly(at(r - 5), { fill: look.ebony, stroke: look.edge, width: 1 }).poly(at(r - 8), { stroke: look.brass, width: 1, alpha: 0.8 });
    const face = at(178), [x0, y0] = w.p([-178, 178, top]), [x1, y1] = w.p([178, -178, top]);
    g.poly(face, { fill: g.linear([x0, y0], [x1, y1], [[0, shade(look.spruce, 0.42)], [0.5, shade(look.spruce, 0.12)], [1, shade(look.spruce, -0.14)]]) });
    grain(g, look, face, [x0, y0, x1, y1], look.spruce, { gap: 5 * k, alpha: 0.32 });
    g.poly(face, { stroke: look.brass, thick: 3.4 * k }).poly(face, { stroke: look.edge, width: 1 }).ellipse(c, 3 * k, 3 * k * sq, { fill: look.brass, stroke: look.edge, width: 0.9 });
    range(12, (n) => { const [x, y] = pinOf(n, order); g.shadow(w.p([x + 5, y - 6, top]), 15 * k, 13 * k * sq, 0.55); });
  }, { layer: -0.8 });
  if (show > 0) range(12, (n) => { const [x, y] = pinOf(n, order, 203, top); w.decal([x, y, top], [1, 0, 0], [0, -1, 0], () => note(g, list[n], [0, 1], list[n].length > 1 ? 27 : 32, { fill: caps[n] && caps[n] !== look.ebony ? shade(caps[n], 0.35) : look.ivory, alpha: show }), { layer: -0.7 }); });
  range(12, (n) => { const [x, y] = pinOf(n, order), c = caps[n] ?? look.brass, big = caps[n] ? 1.35 : 1; w.cylinder({ at: [x, y, top], r: 4.4, h: 18, n: 24, color: look.brass, layer: 2, depth: -y }).cylinder({ at: [x, y, top + 15], r: 8.2 * big, h: 6, n: 32, color: c, layer: 2, depth: -y - 1, rim: 0.2, gloss: 0.3 }); });
  return w;
}
/** A string run through the pins of the dial. seq: semitones in order. o: { upto: how many stretches are laid (3.5 is halfway through the fourth), order, thick, color, layer } */
export function lace(w, look, seq, o = {}) {
  const { upto = seq.length - 1, thick = 5, color = look.string, order } = o, { g } = w;
  for (let i = 1; i < seq.length; i++) { const u = clamp(upto - i + 1); if (u <= 0) break; const A = pinOf(seq[i - 1], order, DIAL.pins + 5), B = pinOf(seq[i], order, DIAL.pins + 5), E = A.map((v, j) => lerp(v, B[j], u)), low = (p) => w.p([p[0] + 5, p[1] - 6, DIAL.top]); w.paint([0, 0, 0], () => g.line([low(A), low(E)], { stroke: look.shadow, thick: thick * 1.1, alpha: 0.26, cap: "butt" }), { layer: 0.4 }); w.paint([0, 0, 0], () => g.cord([w.p(A), w.p(E)], thick, color, { light: 0.5 }), { layer: 1 + i * 0.001 }); }
  return w;
}

// ---- The drum: a rope-tightened drum, laced with the red string. Give it a space with pitch 18 to 34. Heights are up from the floor.
// s: { at, r, h, laced: how much of the lacing is done (0-1), hits: [[x, y, strength 0-1], ...] (rings on the skin), color, thick }
// laceAt(u) is the place [x, y, z] on the lacing, u from 0 to 1. It starts and ends at the bottom rim, nearest the reader. LACES is how many V shapes go around.
export const LACES = 10;
export const laceAt = (u, { r = 150, h = 170 } = {}) => { const v = u * LACES * 2, i = Math.floor(v), f = v - i, a = -Math.PI / 2 + 0.0001 + (v / (LACES * 2)) * TAU, z = i % 2 ? lerp(h - 9, 9, f) : lerp(9, h - 9, f); return [(r + 9) * Math.cos(a), (r + 9) * Math.sin(a), z]; };
export function drum(w, look, s = {}) {
  const { at = [0, 0, 0], r = 150, h = 170, laced = 1, hits = [], color = look.cobalt, thick = 4.4 } = s, { g } = w, [X, Y, Z] = at, P3 = ([x, y, z]) => w.p([x + X, y + Y, z + Z]), ell = (q, z) => range(72, (i) => P3([...polar(q, (i / 72) * TAU), z]));
  w.shadow([X + 14, Y - 14, Z], r * 1.36, r * 1.36, 0.6);
  w.cylinder({ at: [X, Y, Z], r: r + 9, h: 20, n: 96, color: look.rosewood, layer: -0.1, rim: 0.02, width: 1.2 }).lathe({ at, profile: [[r, 20], [r, h - 18]], n: 96, color, gloss: 0.35, layer: 0 });
  // brass tacks up the seam and a painted band
  w.paint([X, Y, Z], () => { const front = (z) => range(49, (i) => P3([...polar(r + 0.6, -Math.PI + (i / 48) * Math.PI), z])); g.line([front(34), front(h - 34)], { stroke: look.ivory, thick: 3.2, cap: "butt" }).line([front(41), front(h - 41)], { stroke: look.amber, thick: 1.6, cap: "butt" }); }, { layer: 0.1 });
  w.cylinder({ at: [X, Y, Z + h - 20], r: r + 9, h: 20, n: 96, color: look.rosewood, layer: 0.3, rim: 0.02, width: 1.2 });
  w.paint([X, Y, Z], () => {
    const skin = ell(r + 1, h + 0.5), [x0, y0] = P3([-r, r, h]), [x1, y1] = P3([r, -r, h]);
    g.poly(skin, { fill: g.linear([x0, y0], [x1, y1], [[0, shade(look.ivory, 0.35)], [0.6, look.ivory], [1, shade(look.ivory, -0.16)]]), stroke: look.edge, width: 1.1 }).poly(ell(r - 5, h), { stroke: shade(look.ivory, -0.35), width: 0.9 });
    for (const [x, y, k] of hits) if (k > 0.01) { const c = P3([x, y, h]); for (const q of [1, 0.62, 0.3]) g.with({ clip: skin }, () => g.ellipse(c, (1 - k) * 120 * q + 10, ((1 - k) * 120 * q + 10) * w.eye[2], { stroke: shade(look.ivory, -0.5), width: 1.5, alpha: k * 0.8 })); }
  }, { layer: 0.4 });
  // the lacing: the far side first, the near side last
  const strands = range(Math.ceil(LACES * 2 * laced - 1e-6), (i) => range(9, (j) => laceAt(Math.min(laced, (i + j / 8) / (LACES * 2)), { r, h }))), near = (q) => q[4][0] * w.eye[0] + q[4][1] * w.eye[1] > 0;
  for (const front of [false, true]) w.paint([X, Y, Z], () => {
    const some = strands.filter((q) => near(q) === front && dist(q[0], q[8]) > 0.5).map((q) => q.map(P3)); if (!some.length) return;
    if (front) g.line(some.map((q) => q.map((p) => add(p, [2.5, 3.5]))), { stroke: look.edge, thick, alpha: 0.3 });
    for (const q of some) g.cord(q, thick, look.string, { light: 0.5, cap: "round" });
  }, { layer: front ? 0.5 : -0.05 });
  return w;
}
/** Where a drumstick is at time t (seconds) when it strikes at these moments of a loop: { lift 0-1, since: seconds since it struck, k: which stroke }. times go up, from 0 to below loop. */
export function strokes(t, times, loop) {
  const all = [-1, 0, 1].flatMap((c) => times.map((q, k) => ({ at: q + c * loop, k }))), T = ((t % loop) + loop) % loop, last = all.filter((q) => q.at <= T).at(-1), next = all.find((q) => q.at > T), since = T - last.at, gap = next.at - last.at, top = clamp(gap / 0.6, 0.3, 1);
  return { lift: top * Math.min(smooth(since / Math.min(0.3, gap * 0.5)), 1 - (1 - clamp((next.at - T) / Math.min(0.2, gap * 0.4))) ** 2), since, k: last.k };
}
/** A drumstick. tip: the spot it strikes [x, y, z]; turn: where the hand is, in degrees around the drum (0 right, 90 away, 180 left); lift 0-1; tilt: slope at rest */
export function stick(w, look, { tip = [0, 0, 0], turn = 20, lift = 0, tilt = 14, long = 330, color = look.spruce, layer = 3 }) {
  const a = rad(tilt), b = rad(tilt - lift * 36), hand = long * 0.86, out = hand * (Math.cos(a) - Math.cos(b)), up = 6 + hand * (Math.sin(a) - Math.sin(b)), d = [Math.cos(rad(turn)), Math.sin(rad(turn))];
  return w.lathe({ at: [tip[0] + d[0] * out, tip[1] + d[1] * out, tip[2] + up], turn: [["y", 90 - tilt + lift * 36], ["z", turn]], profile: [[0.1, -5], [3.6, -3.5], [5.6, 1], [6.2, 6], [5.4, 12], [3.6, 17], [3.4, 21], [4.6, 50], [7.4, 150], [8, long - 6], [7, long - 1], [0.1, long]], n: 24, color, gloss: 0.4, layer });
}

// ---- Time as beads. Every stroke drops a painted bead on a string that keeps moving, so equal times become equal gaps.
/** One wooden bead on a string that runs in direction dir. */
export function bead(g, look, p, r = 11, color = look.ivory, dir = [0, 1]) {
  const a = Math.atan2(dir[1], dir[0]) - Math.PI / 2;
  return g.circle(add(p, [r * 0.35, r * 0.45]), r * 1.02, { fill: look.shadow, alpha: 0.22 }).with({ at: p, rot: a }, () => {
    g.ellipse([0, 0], r, r * 0.92, { fill: g.radial([0, 0], r * 1.05, [[0, shade(color, 0.6)], [0.3, shade(color, 0.14)], [0.66, color], [1, shade(color, -0.36)]], turnBack([-r * 0.36, -r * 0.4], a)), stroke: look.edge, width: 1.1 });
    for (const e of [-1, 1]) g.ellipse([0, e * r * 0.84], r * 0.34, r * 0.13, { fill: shade(color, -0.62) });
  });
}
const turnBack = ([x, y], a) => [x * Math.cos(-a) - y * Math.sin(-a), x * Math.sin(-a) + y * Math.cos(-a)];
/** Beads that have left the start since they were struck: [{ s: distance gone, k: which stroke of the loop }]. times and loop in seconds, speed in units a second, long: length of string shown */
export function beadsAt(t, times, loop, speed, long) { const out = [], c0 = Math.floor(t / loop); for (let c = c0; c >= c0 - Math.ceil(long / (speed * loop)) - 1; c--) times.forEach((q, k) => { const s = (t - (c * loop + q)) * speed; if (s >= 0 && s <= long) out.push({ s, k }); }); return out; }

// ---- Piano keys from above, in millimeters (a white key is 23.5 wide and 150 long). at is the back left corner of the key `from`.
// s: { at, k, from: first white key in semitones (0 is a C), whites: how many, down: { semitone: 0-1 }, paint: { semitone: color } }
// isBlack(n) says whether semitone n is a black key. Black keys at the very edge of the range are left out.
const WHITE = [0, 2, 4, 5, 7, 9, 11], whiteOf = (i) => WHITE[((i % 7) + 7) % 7] + 12 * Math.floor(i / 7), indexOf = (n) => { const o = Math.floor(n / 12), m = n - o * 12, i = WHITE.indexOf(m); return (i < 0 ? { 1: 0.93, 3: 2.07, 6: 3.9, 8: 5, 10: 6.1 }[m] : i + 0.5) + o * 7; };
export const isBlack = (n) => !WHITE.includes(((n % 12) + 12) % 12);
/** The place a finger presses key n, on the page. */
export const keyAt = (n, s = {}) => { const { at = [0, 0], k = 1, from = 0 } = s, d = s.down?.[n] ?? 0; return [at[0] + (indexOf(n) - indexOf(from) + 0.5) * 23.5 * k, at[1] + (isBlack(n) ? 78 : 124) * k + d * 4 * k]; };
export function keys(g, look, s = {}) {
  const { at = [0, 0], k = 1, from = 0, whites = 8, down = {}, paint = {} } = s, i0 = Math.round(indexOf(from) - 0.5), W = 23.5, all = range(whites, (i) => whiteOf(i0 + i)), dip = (n) => clamp(down[n] ?? 0);
  return g.with({ at, scale: k }, () => {
    const wide = whites * W; cast(g, look, [[0, 0], [wide, 0], [wide, 164], [0, 164]], [10, 16], 0.36);
    all.forEach((n, i) => {
      const d = dip(n), x = i * W, y = d * 4, c = paint[n] ? mix(look.ivory, paint[n], 0.25 + 0.6 * d) : look.ivory, lip = 14 - d * 7;
      g.rect(x, 0, W, 164, { fill: shade(look.ebony, -0.2) }).rect(x + 0.4, 150 + y - 1, W - 0.8, lip + 1, { r: [0, 0, 2.5, 2.5], fill: shade(c, -0.24), stroke: look.edge, width: 1 }).rect(x + 0.4, 0, W - 0.8, 150 + y, { r: [0, 0, 2.5, 2.5], fill: g.linear([0, 0], [0, 150], [[0, shade(c, -0.12 - 0.2 * d)], [0.3, shade(c, -0.05 * d)], [1, shade(c, 0.25)]]), stroke: look.edge, width: 1 });
      if (d > 0.02) { if (i && dip(all[i - 1]) < d) g.rect(x + 0.6, 0, 3.2 * d, 149, { fill: look.shadow, alpha: 0.4 * d }); if (i < whites - 1 && dip(all[i + 1]) < d) g.rect(x + W - 0.6 - 1.6 * d, 0, 1.6 * d, 149, { fill: look.shadow, alpha: 0.24 * d }); }
    });
    for (let n = all[0]; n < all.at(-1); n++) if (isBlack(n)) {
      const d = dip(n), x = (indexOf(n) - indexOf(from) + 0.5) * W, c = paint[n] ? mix(look.ebony, paint[n], 0.25 + 0.7 * d) : look.ebony, h = 7 * (1 - d * 0.62), y1 = 96;
      g.poly([[x - 6.5, 0], [x + 6.5 + h, 0], [x + 6.5 + h, y1 + h], [x - 5 + h, y1 + 4 + h], [x - 6.5, y1]], { fill: look.shadow, alpha: 0.3 }).rect(x - 6.6, 0, 13.2, y1 + 4 + d * 3, { r: [0, 0, 2, 2], fill: g.linear([x - 7, 0], [x + 7, 0], [[0, shade(c, 0.22)], [0.18, shade(c, -0.12)], [1, shade(c, -0.36)]]), stroke: look.edge, width: 1.1 }).rect(x - 4.8, 0, 9.6, y1 - 10 + d * 4, { r: [0, 0, 2, 2], fill: g.linear([0, 0], [0, y1], [[0, shade(c, -0.05)], [0.75, shade(c, 0.12)], [1, shade(c, 0.34)]]) });
    }
    g.rect(-3, -9, wide + 6, 11, { fill: look.string, stroke: look.edge, width: 1.1 }).rect(-3, -9, wide + 6, 4, { fill: shade(look.string, 0.22) });
  });
}

// ---- A tuning fork, 210 units tall. at: the ball at the bottom of its handle. o: { k, rot, t, amp: how far the tips swing (units), ghosts, color }
// steel(look) is its color. forkTip(e, t, amp, o) is the end of a tine: e is 1 for the right one, -1 for the left. t in swings.
export const steel = (look) => mix(look.ebony, look.ground, 0.42);
export const forkTip = (e, t = 0, amp = 0, o = {}) => { const k = o.k ?? 1, a = o.rot ?? 0, x = e * (17 + amp * Math.cos(TAU * t)), y = -210, at = o.at ?? [0, 0]; return [at[0] + k * (x * Math.cos(a) - y * Math.sin(a)), at[1] + k * (x * Math.sin(a) + y * Math.cos(a))]; };
export function fork(g, look, o = {}) {
  const { at = [0, 0], k = 1, rot = 0, t = 0, amp = 0, ghosts = 12 } = o, c = o.color ?? steel(look), T = 11, tines = (q) => [1, -1].map((e) => range(25, (i) => { const u = i / 24; return [e * (17 + amp * Math.cos(TAU * q) * u ** 2), -88 - 122 * u]; }));
  return g.with({ at, scale: k, rot }, () => {
    if (amp) for (let i = 0; i < ghosts; i++) g.line(tines((i + 0.5) / ghosts / 2), { stroke: c, thick: T, alpha: 0.1, cap: "butt" });
    const U = (q) => { const [R, L] = tines(q); return [...[...R].reverse(), ...range(21, (i) => polar(17, (i / 20) * Math.PI, [0, -88])).slice(1, -1), ...L]; }, body = U(t);
    for (const [w2, col] of [[T + 2.4 * g.px, look.edge], [T, c]]) g.line([[0, -76], [0, -8]], { stroke: col, thick: w2 * 0.86, cap: "butt" });
    g.line(body, { stroke: look.edge, thick: T + 2.4 * g.px, cap: "butt" }).line(body, { stroke: c, thick: T, cap: "butt" });
    for (const [dx, w2, k2] of [[-3, 2.2, 0.5], [3.6, 2.6, -0.3]]) g.line(tines(t).map((l) => l.map(([x, y]) => [x + dx, y])), { stroke: shade(c, k2), thick: w2, alpha: 0.8, cap: "butt" });
    g.line([[-2.4, -70], [-2.4, -12]], { stroke: shade(c, 0.5), thick: 2, alpha: 0.8 });
    for (const l of tines(t)) { const [x, y] = l.at(-1); g.line([[x - T / 2, y], [x + T / 2, y]], { stroke: look.edge, width: 1.2, cap: "butt" }); }
    g.circle([0, 0], 9, { fill: g.radial([0, 0], 9, [[0, shade(c, 0.6)], [0.5, c], [1, shade(c, -0.35)]], [-3, -3.5]), stroke: look.edge, width: 1.1 });
  });
}

// ---- The sound box: a long spruce box with strings from left to right, seen from above and in front. For comparing string lengths, notes and pulls.
// s: { at: middle of its top on the page, long: from bridge to bridge (640), strings: [{ stop: length that sounds, 0-1; modes or shape, t, amp, color, thick, ghosts }], gap: page distance between strings }
// boxString(s, i) gives the two ends of string i, for string helpers and for handles. The movable bridge stands at the end of the sounding part.
export const boxString = (s, i) => { const { at = [0, 0], long = 640, gap = 58, strings = [{}] } = s, y = at[1] + (i - (strings.length - 1) / 2) * gap; return [[at[0] - long / 2, y], [at[0] - long / 2 + long * (strings[i].stop ?? 1), y]]; };
export function soundBox(g, look, s = {}) {
  const { at = [0, 0], long = 640, gap = 58, strings = [{}] } = s, H = strings.length * gap + 34, L = long + 120, F = 40, x0 = at[0] - L / 2, x1 = at[0] + L / 2, y0 = at[1] - H / 2, y1 = at[1] + H / 2, wedge = (x, a, b, c) => g.poly([[x - 5, a], [x + 5, a], [x + 5, b], [x - 5, b]].map((p) => add(p, [5, 6])), { fill: look.shadow, alpha: 0.32 }).rect(x - 5, a, 10, b - a, { r: 2, fill: g.linear([x - 5, 0], [x + 5, 0], [[0, shade(c, 0.4)], [0.45, shade(c, 0.1)], [1, shade(c, -0.34)]]), stroke: look.edge, width: 1.1 });
  g.shadow([at[0] + 14, y1 + F + 4], L * 0.56, 30, 0.6);
  g.rect(x0, y1 - 2, L, F, { fill: g.linear([0, y1], [0, y1 + F], [[0, look.rosewood], [1, shade(look.rosewood, -0.34)]]), stroke: look.edge, width: 1.3 }).line(range(5, (j) => plotLine(x0 + 4, x1 - 4, y1 + 6 + j * 6.6, j)), { stroke: shade(look.rosewood, -0.45), width: 0.8, alpha: 0.5 });
  const top = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]]; g.poly(top, { fill: g.linear([x0, y0], [x1, y1], [[0, shade(look.spruce, 0.36)], [0.5, shade(look.spruce, 0.06)], [1, shade(look.spruce, -0.14)]]), stroke: look.edge, width: 1.3 });
  g.with({ clip: top }, () => g.line(range(Math.floor(H / Math.max(4, 4.5 * g.px)), (j) => plotLine(x0, x1, y0 + (j + 0.5) * Math.max(4, 4.5 * g.px), j)), { stroke: shade(look.spruce, -0.34), width: 0.8, alpha: 0.32 }));
  g.poly([[x0 + 5, y0 + 5], [x1 - 5, y0 + 5], [x1 - 5, y1 - 5], [x0 + 5, y1 - 5]], { stroke: look.rosewood, thick: 2.4 });
  wedge(at[0] - long / 2, y0 + 12, y1 - 12, look.rosewood); wedge(at[0] + long / 2, y0 + 12, y1 - 12, look.rosewood);
  strings.forEach((q, i) => {
    const [a, b] = boxString(s, i), end = [at[0] + long / 2, a[1]], c = q.color ?? look.string, th = q.thick ?? 4, stop = q.stop ?? 1;
    for (const e of [-1, 1]) { const p = [at[0] + e * (long / 2 + 38), a[1]]; g.line([add(p, [2, 4]), [at[0] + (e * long) / 2, a[1] + 4]], { stroke: look.shadow, thick: th, alpha: 0.25 }).cord([p, [at[0] + (e * long) / 2, a[1]]], th, c, { light: 0.5 }); pin(g, look, p, 8.5); }
    if (stop < 0.999) { g.line([add(b, [0, 6]), add(end, [0, 6])], { stroke: look.shadow, thick: th, alpha: 0.25 }); g.cord([b, end], th, mix(c, look.ivory, 0.45), { light: 0.4 }); wedge(b[0], a[1] - gap * 0.36, a[1] + gap * 0.36, look.ebony); }
    g.line([add(a, [0, 7]), add(b, [0, 7])], { stroke: look.shadow, thick: th * 1.3, alpha: 0.22, cap: "butt" });
    string(g, look, a, b, { ...q, thick: th, color: c });
  });
  return g;
}
const plotLine = (x0, x1, y, j) => range(9, (i) => [lerp(x0, x1, i / 8), y + (hash(i + j * 17, 6) - 0.5) * 1.6]);

// ---- Air. Thousands of specks, each pushed from its resting place by shift([x, y]) => [dx, dy], so they bunch and thin out as real air does.
// Specks are darker where the air is squeezed. Rest is an even gray.
// o: { area: [x0, y0, x1, y1] (default what is visible), step: space between specks, r, color, skip: (p) => true where there is no air, mark: (p, n) => color for the few specks to watch (n is a fixed number from 0 to 1 for each speck, so n < 0.01 marks one in a hundred), fade: (p) => 0-1, jitter }
export function air(g, look, shift, o = {}) {
  const v = g.env.view, A = o.area ?? v, pad = 40, step = Math.max(o.step ?? 12, 7 * g.px), r = o.r ?? step * 0.17, x0 = Math.max(A[0], v[0] - pad), y0 = Math.max(A[1], v[1] - pad), x1 = Math.min(A[2], v[2] + pad), y1 = Math.min(A[3], v[3] + pad), c = g.ctx, sets = range(8, () => []), marks = [], jit = o.jitter ?? 0.46, e = step * 0.25;
  const row = step * 0.866; for (let j = Math.ceil(y0 / row); j * row < y1; j++) for (let i = Math.ceil(x0 / step); i * step < x1; i++) {
    const id = i * 7919 + j * 104729, p = [(i + (j & 1) * 0.5 + (hash(id, 1) - 0.5) * jit) * step, (j + (hash(id, 2) - 0.5) * jit) * row]; if (o.skip?.(p)) continue;
    const d = shift(p), q = [p[0] + d[0], p[1] + d[1]], f = o.fade ? o.fade(p) : 1; if (f <= 0.02) continue; const m = o.mark?.(p, hash(id, 7)); if (m) { marks.push([q, m]); continue; }
    const thin = (shift([p[0] + e, p[1]])[0] - d[0] + shift([p[0], p[1] + e])[1] - d[1]) / e; // below 0 where the air is squeezed
    sets[Math.min(7, Math.floor(f * (0.3 + 0.7 * smooth(0.36 - thin * 0.85)) * 7.99))].push(q);
  }
  const col = o.color ?? mix(look.ink, look.cobalt, 0.35); sets.forEach((set, k) => { const a = (k + 0.6) / 8; if (!set.length) return; c.beginPath(); for (const [x, y] of set) { c.moveTo(x + r, y); c.arc(x, y, r, 0, TAU); } c.save(); c.globalAlpha *= a; c.fillStyle = col; c.fill(); c.restore(); });
  for (const [q, m] of marks) g.circle(q, r * 2.1, { fill: m, stroke: look.edge, width: 0.9 });
  return g;
}
/** A shift for air around a source at c: ripples that move out. A: size of the push, wave: distance between two crests, t in swings, lean: angle the push is strongest toward (or null for all around) */
export const ripples = (c, { A = 6, wave = 90, t = 0, lean = null, near = 40, far = 1e9 } = {}) => (p) => { const x = p[0] - c[0], y = p[1] - c[1], d = Math.hypot(x, y) || 1e-6, k = A * Math.min(1, d / near) * Math.min(1, (near * 6) / d) ** 0.5 * (lean == null ? 1 : Math.cos(Math.atan2(y, x) - lean)) * clamp((far - d) / wave) * Math.sin(TAU * (t - d / wave)); return [(x / d) * k, (y / d) * k]; };
