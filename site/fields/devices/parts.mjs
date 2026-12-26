// Objects shared by the Devices drawings. g is the flat surface, w is a space() from engine/solid.mjs, K is the palette. Space is x right, y away, z up.
//   1. The message    hello, thread, waveLine, ripple                       amber, always the same wave
//   2. Charge         electron, plus, runners                               mint beads, coral crosses
//   3. The phone      phone, sheet, board, chip                             a solid, lying on its back
//   4. Inside it      capsule, fork, pins, boxes, speaker, speakerCut, flatCoil
//   5. Across a gap   loops (radio), ringField and ringLine (magnetism), oven, bowl
//   6. People         head, ear, finger                                     flat
// Scale: 2 units are 1 mm for the phone and all that lies in it. The tiny parts (skin, fork, boxes) are drawn far too large, so the words must say so.
import { P, TAU, add, along, clamp, dist, hash, lerp, mod, polar, rad, range, smooth, through } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";

/** The view the field is drawn from: space(g, { ...VIEW, at: [x, y] }). The long side of a phone runs up to the right. */
export const VIEW = { yaw: -36, pitch: 44 };
const SANS = `"Libre Franklin", sans-serif`;
/** Outline of a rectangle with round corners, counterclockwise with y up, from the right end of its lower side. n points to a corner. */
export const round = (x0, y0, x1, y1, r, n = 12) => [[x1 - r, y0 + r, -90], [x1 - r, y1 - r, 0], [x0 + r, y1 - r, 90], [x0 + r, y0 + r, 180]].flatMap(([x, y, a]) => range(n + 1, (i) => polar(r, rad(a + (90 * i) / n), [x, y])));

// ---------------------------------------------------------------- the message

const bump = (u, m, s) => Math.exp(-(((u - m) / s) ** 2));
/** The wave of a spoken "hello", -1 to 1. One hello lasts while u goes from 0 to 1, then it says it again. CYCLES swings in each, loud in the middle of "hel" and of "lo". Everything amber in the field follows it. */
export const hello = (u) => { u = mod(u, 1); const a = TAU * CYCLES * u; return clamp((0.86 * bump(u, 0.26, 0.1) + bump(u, 0.67, 0.165)) * (0.8 * Math.sin(a) + 0.32 * Math.sin(2 * a + 0.25)) * 1.02 + 0.09 * bump(u, 0.08, 0.04) * Math.sin(TAU * 31 * u), -1, 1); };
/** How loud that hello is at u, 0 to 1: for a mouth that opens, or a light that swells. */
export const loud = (u) => { u = mod(u, 1); return clamp(0.86 * bump(u, 0.26, 0.1) + bump(u, 0.67, 0.165)); };
export const CYCLES = 9;
/** The message as a glowing amber line through page points. thick in world units, k its brightness 0 to 1. Pass color for a line that is not the message. */
export function thread(g, K, pts, { thick = 1.4, k = 1, glow = 1.5, color = K.voice } = {}) {
  if (k <= 0 || pts.length < 2) return g; const t = Math.max(thick, 1.5 * g.px), big = t / g.px > 4, halo = big ? [[9.6, 0.018], [8.2, 0.02], [7, 0.024], [5.9, 0.028], [4.9, 0.034], [4, 0.04], [3.2, 0.05], [2.5, 0.06], [1.8, 0.08]] : [[9, 0.035], [5, 0.07], [2.6, 0.14]];
  for (const [q, a] of halo) g.line(pts, { stroke: color, thick: t * q, alpha: a * glow * k, blend: K.dark ? "screen" : undefined, cap: big ? "round" : "butt" });
  return g.line(pts, { stroke: mix(color, K.ink, 0.45), thick: t, alpha: k });
}
/** Page points of a wave standing on edge over a straight track: from a to b (points in space), high in z, value(distance from a) gives -1 to 1. */
export const waveLine = (w, a, b, high, value, step = 0.6) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(2, Math.ceil(L / step)); return range(n + 1, (i) => { const u = i / n; return w.p([lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u) + high * value(u * L)]); }); };
/** Sound in air: fine arcs around a page point, bright where the air is squeezed. dir and spread in radians, r0 and r1 the first and last radius, value(r) gives -1 to 1. A ripple in the air is round in every view. */
export function ripple(g, K, at, { dir = 0, spread = 0.8, r0 = 10, r1 = 200, gap = 3, value = () => 1, k = 1, color = K.voice } = {}) {
  const n = Math.floor((r1 - r0) / gap), side = [Math.cos(dir + Math.PI / 2), Math.sin(dir + Math.PI / 2)];
  for (let i = 0; i <= n; i++) {
    const r = r0 + i * gap, v = value(r), far = clamp(Math.min(i + 1, n - i + 1) / 5), a = k * far * (0.07 + 0.93 * clamp(v) ** 1.3), h = r * Math.sin(Math.min(spread, 1.5)); if (a < 0.02) continue;
    const c = (q) => alpha(color, a * q);
    g.arc(at, r, dir - spread, dir + spread, { stroke: g.linear(add(at, side, -h), add(at, side, h), [[0, c(0)], [0.22, c(0.55)], [0.5, c(1)], [0.78, c(0.55)], [1, c(0)]]), thick: Math.max(0.8 * g.px, gap * (0.2 + 0.5 * clamp(v))), cap: "butt" });
  }
  return g;
}

// ---------------------------------------------------------------- charge

/** One electron: a mint bead at a page point, r in world units. Its minus sign shows when it is large enough. */
export function electron(g, K, c, r = 2, { k = 1, glow = 0.5 } = {}) {
  if (k <= 0) return g; const big = r / g.px;
  g.with({ alpha: k }, () => { if (glow) g.glow(c, r * 3.4, K.charge, glow); g.circle(c, r, { fill: big > 4 ? g.radial(c, r, [[0, shade(K.charge, 0.45)], [0.6, K.charge], [1, shade(K.charge, -0.3)]], add(c, [-0.35, -0.4], r)) : K.charge, stroke: big > 3 ? K.edge : undefined, width: 0.8 }); if (big > 6) g.line([add(c, [-0.45, 0], r), add(c, [0.45, 0], r)], { stroke: K.edge, thick: r * 0.24 }); });
  return g;
}
/** A place that is short of an electron: a coral bead with a plus. */
export function plus(g, K, c, r = 2, { k = 1 } = {}) { if (k <= 0) return g; return g.with({ alpha: k }, () => { g.circle(c, r, { fill: K.coral, stroke: K.edge, width: 0.8 }); if (r / g.px > 5) g.line([[add(c, [-0.45, 0], r), add(c, [0.45, 0], r)], [add(c, [0, -0.45], r), add(c, [0, 0.45], r)]], { stroke: K.ink, thick: r * 0.24 }); }); }
/** Electrons in a wire that follows page points. run is how far they have moved, counted in gaps, so a wave can push them to and fro: run: 0.4 * hello(u). */
export function runners(g, K, pts, { run = 0, gap = 6, r = 1.6, k = 1, glow = 0.5 } = {}) {
  let L = 0; for (let i = 1; i < pts.length; i++) L += dist(pts[i - 1], pts[i]);
  const n = Math.max(1, Math.round(L / gap)); for (let i = -1; i <= n + 1; i++) { const u = (i + 0.5 + run - Math.round(run)) / n; if (u > 0 && u < 1) electron(g, K, along(pts, u).p, r, { k: k * clamp(Math.min(u, 1 - u) * n * 2.5), glow }); }
  return g;
}

// ---------------------------------------------------------------- the phone

/** The phone, measured from the middle of its back: 150 wide, 304 long, 16 thick (75 x 152 x 8 mm). Its top end is at +y, its screen faces up (+z).
 *  hole: the pinhole at the bottom end. mic: the skin behind it. track: x of the trace the message takes. speaker, grille: the loudspeaker and its holes. antenna: the strip of the case at the top end.
 *  In full: hole [30, -152, 8], mic [30, -138, 8], gate [30, -86, 5], fork [52, -108, 7], boxes [38, -40, 5], radio chip [46, 84, 5], speaker [-40, -121, 2], grille [-40, -152, 8], antenna [0, 152, 8], track x = 30, top of the board z = 5, battery x -66 to 12, y -94 to 94, z 2 to 11. */
export const PHONE = { w: 150, l: 304, d: 16, r: 24, top: 5, track: 30, hole: [30, -152, 8], mic: [30, -138, 8], gate: [30, -86, 5], fork: [52, -108, 7], boxes: [38, -40, 5], radio: [46, 84, 5], speaker: [-40, -121, 2], grille: [-40, -152, 8], antenna: [0, 152, 8] };
const cut = (pts, y) => [[50, y], ...pts, [14, y]], OUT = cut(round(-75, -152, 75, 152, 24, 28), -152), INN = cut(round(-70, -147, 70, 147, 19, 28), -147), RIM = [...OUT, ...[...INN].reverse()];
const BOARD = [[-52, -143], [52, -143], [66, -129], [66, 129], [52, 143], [-52, 143], [-66, 129], [-66, 100], [18, 100], [18, -100], [-66, -100], [-66, -129]];
const TRACES = [
  ...range(4, (i) => [[36 + i * 2.6, -92], [36 + i * 2.6, -84 + i * 2.6], [47 + i * 2.6, -73 + i * 2.6], [47 + i * 2.6, -42]]), ...range(7, (i) => [[37 + i * 3.6, 36], [37 + i * 3.6, 62]]),
  [[62, -136], [62, -60], [64, -58], [64, 60], [60, 64], [60, 70]], [[24, -128], [24, -20], [21, -17], [21, 90], [16, 104], [-24, 104]], ...range(3, (i) => [[-6 + i * 4, -130], [-6 + i * 4, -126 + i * 1.5], [16 + i * 2, -104 + i * -2.5]]), ...range(3, (i) => [[36, 100 + i * 3], [22 - i * 2, 100 + i * 3], [8 - i, 114 + i * 3]]), [[56, 98], [56, 122], [44, 134], [44, 141]],
];
/** A phone lying on its back with its screen off, so the inside shows. All of this is optional:
 *  door (0 to 1) slides out the piece of the case with the pinhole. lid: false leaves the glass off, or { z, y, lit, draw, grid } goes to sheet(): z is how high the glass floats above the case, lit 1 is a screen that is on.
 *  mic, fork, boxes, speaker: false leaves that part out, so that you can draw it yourself. inside: false paints only the case (enough under a lit screen). To lay it another way round, give the space another yaw: yaw + 180 turns it end for end. pitch 90 shows it upright from the front. */
export function phone(w, K, { door = 0, lid = false, inside = true, mic = true, fork: hasFork = true, boxes: hasBoxes = true, speaker: hasSpeaker = true, shadow = 0.7, layer = 0 } = {}) {
  const { g } = w, dark = mix(K.graphite, K.shell, 0.1), L = (n) => layer + n, H = PHONE.d;
  const walls = (pts, sign, z0, z1) => { for (let i = 0; i < pts.length - 1; i++) { const a = pts[i], b = pts[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, n = [(sign * (b[1] - a[1])) / l, (sign * (a[0] - b[0])) / l, 0]; if (l < 1e-6 || !w.faces(n)) continue; const c = w.tone(n, K.shell, 0.25); g.poly([[...a, z0], [...b, z0], [...b, z1], [...a, z1]].map(w.p), { fill: c, stroke: c, width: 0.7 }); } };
  if (shadow > 0) w.decal([5, -7, 0], [1, 0, 0], [0, 1, 0], () => g.with({ scale: [1, 1.86] }, () => g.circle([0, 0], 104, { fill: g.radial([0, 0], 104, [[0, alpha(K.shadow, 0.75 * shadow)], [0.62, alpha(K.shadow, 0.6 * shadow)], [0.82, alpha(K.shadow, 0.2 * shadow)], [1, alpha(K.shadow, 0)]]) })), { layer: L(-0.1) });
  w.paint([0, 0, 0], () => {
    g.poly(INN.map((q) => w.p([...q, 2])), { fill: dark }); walls(INN, -1, 2, H);
    g.poly(INN.map((q) => w.p([...q, 2])), { stroke: K.edge, width: 0.8, alpha: 0.6 });
  }, { layer: L(0) });
  // the case, painted after what lies in it
  const near = w.faces([0, -1, 0]), band = (x, y0, y1) => { const s = Math.sign(y0 + y1), y = s * 152; if (w.faces([0, s, 0])) g.poly([[x - 1.1, y, 0], [x + 1.1, y, 0], [x + 1.1, y, H], [x - 1.1, y, H]].map(w.p), { fill: shade(K.graphite, 0.12) }); g.poly([[x - 1.1, y0, H], [x + 1.1, y0, H], [x + 1.1, y1, H], [x - 1.1, y1, H]].map(w.p), { fill: shade(K.graphite, 0.12) }); };
  w.paint([0, 0, 0], () => {
    walls(OUT, 1, 0, H);
    const base = [], up = w.faces([0, 0, 1]); OUT.forEach((a, i) => { const b = OUT[i + 1]; if (b && w.faces([b[1] - a[1], a[0] - b[0], 0])) base.push([w.p([...a, 0]), w.p([...b, 0])]); });
    g.line(base, { stroke: K.edge, width: 1.4 });
    if (up) { g.poly(RIM.map((q) => w.p([...q, H])), { fill: w.tone([0, 0, 1], K.shell, 0.2), stroke: K.edge, width: 1.1 }); g.line(OUT.slice(1, -1).map(([x, y]) => w.p([x * 0.985, y * 0.992, H])), { stroke: shade(K.shell, 0.5), width: 0.9, alpha: 0.8 }); }
    for (const [x, y] of [[-50, 1], [50, 1], [-50, -1]]) band(x, y > 0 ? 147 : -152, y > 0 ? 152 : -147);
  }, { layer: L(2) });
  const slide = -26 * door, piece = near ? 2.2 : 0.4;
  w.box({ at: [32, -149.5 + slide, 0], size: [36, 5, H], color: K.shell, layer: L(piece) });
  if (near) {
    w.decal([30, -152 + slide, 8], [1, 0, 0], [0, 0, -1], () => { g.circle([0, 0], 1.5, { fill: shade(K.shell, -0.35) }).circle([0.12, 0.12], 1.15, { fill: K.edge }); }, { layer: L(2.4) });
    w.decal([0, -152, 8], [1, 0, 0], [0, 0, -1], () => { g.rect(-9, -2.7, 18, 5.4, { r: 2.7, fill: K.edge, stroke: shade(K.shell, -0.3), width: 0.9 }).rect(-6.4, -0.7, 12.8, 1.4, { r: 0.4, fill: K.copper }); for (let i = 0; i < 6; i++) g.circle([-60 + i * 7, 0], 1.7, { fill: K.edge, stroke: shade(K.shell, -0.3), width: 0.8 }); }, { layer: L(2.3) });
  }
  if (w.faces([1, 0, 0])) w.box({ at: [76, 52, 5], size: [2, 30, 6], color: shade(K.shell, -0.06), layer: L(2.5) }); else for (const y of [36, 66]) w.box({ at: [-76, y, 5], size: [2, 20, 6], color: shade(K.shell, -0.06), layer: L(2.5) });
  if (inside) {
    // the battery
    const cell = mix(K.graphite, K.silicon, 0.2);
    w.extrude({ at: [0, 0, 2], shape: round(-66, -94, 12, 94, 4, 5), h: 9, color: cell, layer: L(0.8) });
    w.decal([-27, 0, 11], [0, 1, 0], [1, 0, 0], () => {
      g.rect(-86, -31, 172, 62, { r: 2, stroke: mix(cell, K.ink, 0.35), width: 0.8 });
      g.type("3.85 V", [-77, 2], 25, { font: SANS, weight: 700, anchor: "start", fill: mix(cell, K.ink, 0.42), track: -0.5 }).type("LITHIUM-ION", [-76, 21], 8, { font: SANS, weight: 600, anchor: "start", fill: mix(cell, K.ink, 0.36), track: 1.2 });
      g.line([[[66, -20], [78, -20]], [[72, -26], [72, -14]]], { stroke: K.coral, thick: 2 }).line([[66, 20], [78, 20]], { stroke: K.charge, thick: 2 });
    }, { layer: L(0.85) });
    // the board, and what is soldered to it
    board(w, K, { shape: BOARD, z: 2, h: 3, traces: TRACES, layer: L(0.5) });
    w.decal([0, 0, 5], [1, 0, 0], [0, 1, 0], () => g.line([[30, -130], [30, 143]], { stroke: shade(K.copper, 0.12), thick: 2.2 }), { layer: L(0.62) });
    const Z = { layer: L(1) };
    w.extrude({ at: [46, 84, 5], shape: round(-12, -15, 14, 15, 2, 4), h: 5, color: K.silicon, ...Z }); w.decal([47, 84, 10], [0, 1, 0], [1, 0, 0], () => g.rect(-12, -10, 24, 20, { r: 1.5, stroke: shade(K.silicon, -0.3), width: 0.8 }).type("2.4 GHz", [0, 0.4], 5, { font: SANS, weight: 600, anchor: "middle", fill: shade(K.silicon, -0.55) }), { layer: L(1.1) });
    for (const [x, r] of [[-42, 16], [-6, 13]]) { w.cylinder({ at: [x, 121, 5], r, h: 7, color: mix(K.graphite, K.silicon, 0.35), ...Z }).cylinder({ at: [x, 121, 12], r: r * 0.72, h: 1.4, color: K.silicon, rim: 0.12, ...Z }); w.paint([x, 121, 14], () => { const c = w.p([x, 121, 13.6]), q = r * 0.56, s = Math.abs(w.eye[2]); g.ellipse(c, q, q * s, { fill: K.graphite, stroke: K.edge, width: 0.8 }).ellipse(add(c, [-q * 0.3, -q * 0.25 * s]), q * 0.3, q * 0.2 * s, { fill: K.glass, alpha: 0.6 }); }, { layer: L(1.2) }); }
    w.box({ at: [0, -139, 5], size: [22, 14, 6], color: K.silicon, ...Z });
    for (const [x, y] of [[-60, 108], [24, 135], [60, 118], [60, -124], [-60, -106], [22, -108]]) w.cylinder({ at: [x, y, 5], r: 2.6, h: 1.4, n: 32, color: K.silicon, ...Z });
    range(26, (i) => { const x = i < 13 ? 21 + 2 * (i % 2) : 38 + (i % 5) * 5, y = i < 13 ? -92 + i * 13.5 : 50 + 3 * (i % 3) + (i > 19 ? 58 : 0); w.box({ at: [x, y, 5], size: [1.8, 3.2, 1.6], color: i % 3 ? K.shell : K.copper, width: 0.7, ...Z }); });
    if (hasBoxes) w.extrude({ at: [51, 0, 5], shape: round(-14.5, -42, 14.5, 36, 1.5, 4), h: 3.4, color: K.graphite, ...Z });
    w.box({ at: [30, 145, 5], size: [6, 4, 7], color: K.copper, ...Z });
    if (hasFork) fork(w, K, { at: PHONE.fork, ...Z });
    if (mic) capsule(w, K, { at: PHONE.mic, ...Z });
    if (hasSpeaker) speaker(w, K, { at: PHONE.speaker, r: 13.5, ...Z });
  }
  if (lid) sheet(w, K, { ...lid, at: [0, lid.y ?? 0, H - 2 + (lid.z ?? 0)], layer: L(lid.layer ?? 8) });
  return w;
}
const PANE = round(-73.5, -150.5, 73.5, 150.5, 22.5, 14), LIVE = round(-69, -146, 69, 146, 18.5, 10);
/** The front glass of the phone, by itself. lit 0 is clear glass, 1 is a screen that is on. draw(g) paints on the screen in units of the phone, middle at [0, 0], x -69 to 69, y -146 (top end) to 146.
 *  grid (0 to 1) shows the hidden wires, a crossing every 12 units, and touch: [[x, y, strength]] (phone coordinates, y up) is where fingers dim them. */
export function sheet(w, K, { at = [0, 0, 0], lit = 0, draw, grid = 0, touch = [], layer = 8, k = 1 } = {}) {
  const { g } = w, up = (pts, z) => pts.map(([x, y]) => w.p([at[0] + x, at[1] + y, at[2] + z]));
  return w.paint(at, () => g.with({ alpha: k }, () => {
    for (let i = 0; i < PANE.length; i++) { const a = PANE[i], b = PANE[(i + 1) % PANE.length], n = [b[1] - a[1], a[0] - b[0], 0], l = Math.hypot(...n) || 1; if (l < 1e-6 || !w.faces(n)) continue; const c = mix(K.glass, K.ground, lit ? 0.45 : clamp(0.25 + 0.4 * (n[1] / l) ** 2)); g.poly([...up([a, b], 0), ...up([b, a], 2.6)], { fill: c, stroke: c, width: 0.6 }); }
    const top = up(PANE, 2.6), c = w.p([at[0], at[1], at[2] + 2.6]), a = w.p([at[0] - 75, at[1] + 152, at[2]]), b = w.p([at[0] + 75, at[1] - 152, at[2]]);
    g.poly(top, { fill: g.linear(a, b, [[0, alpha(K.glass, 0.26)], [0.45, alpha(K.glass, 0.1)], [1, alpha(K.glass, 0.17)]]) });
    if (lit > 0) { g.poly(top, { fill: K.graphite, alpha: lit }); g.poly(up(LIVE, 2.6), { fill: shade(K.graphite, -0.35), alpha: lit }); }
    const o = w.p([at[0], at[1], at[2] + 2.6]), ux = w.p([at[0] + 1, at[1], at[2] + 2.6]), uy = w.p([at[0], at[1] - 1, at[2] + 2.6]), px = g.px, m = [ux[0] - o[0], ux[1] - o[1], uy[0] - o[0], uy[1] - o[1]], area = Math.abs(m[0] * m[3] - m[1] * m[2]);
    if (area > 1e-3) {
      g.ctx.save(); g.ctx.transform(...m, o[0], o[1]); g.px = px / Math.sqrt(area);
      const face = LIVE.map(([x, y]) => [x, -y]);
      if (grid > 0) g.with({ clip: face, alpha: grid }, () => {
        g.line([...range(11, (i) => [[-60 + 12 * i, -146], [-60 + 12 * i, 146]]), ...range(25, (i) => [[-69, -144 + 12 * i], [69, -144 + 12 * i]])], { stroke: K.charge, width: 0.8, alpha: 0.42 });
        for (let i = 0; i < 11; i++) for (let j = 0; j < 25; j++) { const q = [-60 + 12 * i, -144 + 12 * j]; let v = 1; for (const [x, y, s = 1] of touch) v -= 0.92 * s * Math.exp(-((q[0] - x) ** 2 + (q[1] + y) ** 2) / 800); g.circle(q, 1.7 * (0.55 + 0.45 * clamp(v)), { fill: K.charge, alpha: 0.12 + 0.8 * clamp(v) }); }
      });
      if (lit > 0 && draw) g.with({ clip: face, alpha: lit }, () => draw(g));
      g.rect(-13, -139, 26, 8, { r: 4, fill: shade(K.graphite, -0.6), alpha: lit > 0 ? 1 : 0.8 });
      if (!lit) g.with({ clip: PANE.map(([x, y]) => [x, -y]) }, () => { g.poly([[-90, 40], [30, -160], [62, -160], [-90, 96]], { fill: K.glass, alpha: 0.1 }).poly([[-90, 112], [74, -160], [84, -160], [-90, 128]], { fill: K.glass, alpha: 0.1 }); });
      g.ctx.restore(); g.px = px;
    }
    g.poly(top, { stroke: K.glass, width: 1.2, alpha: lit ? 0.55 : 0.95 });
  }), { layer });
}
/** A circuit board: a flat outline (or size: [x, y] around at), h thick, with copper traces (lists of points in the board's own x and y) that end in soldered dots. */
export function board(w, K, { at = [0, 0, 0], shape, size, z = 0, h = 3, traces = [], thick = 1, layer = 0 } = {}) {
  const { g } = w, s = shape ?? round(-size[0] / 2, -size[1] / 2, size[0] / 2, size[1] / 2, 6, 6), o = [at[0], at[1], at[2] + z];
  w.extrude({ at: o, shape: s, h, color: K.board, layer });
  return w.decal([o[0], o[1], o[2] + h], [1, 0, 0], [0, 1, 0], () => { g.line(traces, { stroke: mix(K.board, K.copper, 0.62), thick, join: "round" }); for (const t of traces) for (const q of [t[0], t.at(-1)]) g.circle(q, thick * 1.25, { fill: K.copper }).circle(q, thick * 0.5, { fill: shade(K.board, -0.5) }); }, { layer: layer + 0.1 });
}
/** A chip in black plastic, size: [x, y, z], with legs on its two long sides and lettering that reads along x. at is the middle of its base. */
export function chip(w, K, { at = [0, 0, 0], size = [40, 28, 7], legs = 6, name = "", layer = 0 } = {}) {
  const [x, y, z] = size, { g } = w, leg = (s) => range(legs, (i) => w.box({ at: [at[0] - x / 2 + ((i + 0.5) * x) / legs, at[1] + s * (y / 2 + 1.6), at[2]], size: [(x / legs) * 0.42, 4, z * 0.3], color: K.silicon, width: 0.8, layer }));
  if (legs) { leg(1); leg(-1); }
  w.box({ at: [at[0], at[1], at[2] + z * 0.12], size: [x, y, z * 0.88], color: mix(K.graphite, K.silicon, 0.1), layer });
  return w.decal([at[0], at[1], at[2] + z], [1, 0, 0], [0, -1, 0], () => { const c = mix(K.graphite, K.ink, 0.55); g.circle([-x / 2 + y * 0.14, y / 2 - y * 0.14], y * 0.05, { fill: shade(K.graphite, -0.4) }); if (name) g.type(name, [0, y * 0.02], y * 0.24, { font: SANS, weight: 600, anchor: "middle", fill: c, track: 0.3 }); }, { layer: layer + 0.1 });
}

// ---------------------------------------------------------------- inside the phone

/** How far the skin of the microphone bulges at a distance q (0 middle, 1 rim) from its middle. */
export const bulge = (q) => (1 - Math.min(1, q * q)) ** 2;
/** The works of a microphone, taken out of its can: a thin skin on a ring, a hard back with holes and charge on it, and a wire. Sound comes from -y and pushes the skin toward the back at +y.
 *  sway -1 to 1 bends the skin (drawn far too large, up to 0.55 of the gap). gap is the space between skin and back, r the radius. The wire's electrons move with sway, for as far as wire says (units along y, 0 for none). */
export function capsule(w, K, { at = [0, 0, 0], r = 6.4, gap = 4.4, sway = 0, wire = 0, layer = 0, slack = 1.3 } = {}) {
  const { g } = w, [x, y, z] = at, big = Math.abs(w.p([r, 0, 0])[0] - w.p([0, 0, 0])[0]) / g.px, n = big > 60 ? 48 : 24, s = sway * gap * 0.55;
  const pt = (q, a, y0) => w.p([x + r * q * Math.cos(a), y + y0, z + r * q * Math.sin(a)]), ring = (q, y0) => range(n + 1, (i) => pt(q, (i / n) * TAU, y0)), front = w.faces([0, -1, 0]);
  const back = () => {
    w.cylinder({ at: [x, y + gap, z], axis: "y", r: r * 1.04, h: r * 0.2, n: 64, color: K.silicon, layer });
    if (big > 14) w.paint([x, y + gap - 0.1, z], () => {
      g.poly(ring(0.94, gap - 0.02), { fill: shade(K.silicon, -0.34) });
      for (let i = -3; i <= 3; i++) for (let j = -3; j <= 3; j++) { const u = (i + (j % 2) / 2) * 0.27, v = j * 0.235, q = Math.hypot(u, v); if (q > 0.84) continue; g.poly(range(18, (k) => { const a = (k / 18) * TAU; return w.p([x + r * (u + 0.062 * Math.cos(a)), y + gap - 0.03, z + r * (v + 0.062 * Math.sin(a))]); }), { fill: shade(K.graphite, -0.3) }); }
      range(16, (i) => { const u = (((i * 7) % 16) / 16 - 0.47) * 1.62 + 0.03, v = (((i * 5) % 16) / 16 - 0.47) * 1.5, q = Math.hypot(u, v); if (q < 0.86) electron(g, K, w.p([x + r * u, y + gap - 0.1, z + r * v]), r * 0.055, { glow: 0.35 }); });
    }, { layer: layer + 0.01, nudge: -0.05 });
  };
  const posts = () => { if (big > 14) for (const a of [40, 140, 220, 320]) w.line([[x + r * Math.cos(rad(a)), y, z + r * Math.sin(rad(a))], [x + r * Math.cos(rad(a)), y + gap, z + r * Math.sin(rad(a))]], { stroke: shade(K.shell, -0.1), thick: r * 0.09, layer: layer + 0.02 }); };
  const skin = () => w.paint([x, y, z], () => {
    const rows = big > 26 ? 8 : 3; g.poly(ring(1, 0), { fill: K.glass, alpha: 0.2 });
    // each band of the skin catches the light by its slope
    for (let j = rows; j > 0; j--) { const a = j / rows, q = (j - 0.5) / rows, tilt = 4 * q * (1 - q * q) * (s / r); for (let i = 0; i < n; i++) { const t = ((i + 0.5) / n) * TAU, lit = clamp(0.42 + 1.5 * tilt * Math.cos(t - rad(140)) * (front ? 1 : -1), 0.08, 0.95); g.poly([pt(a, (i / n) * TAU, s * bulge(a)), pt(a, ((i + 1) / n) * TAU, s * bulge(a)), pt(a - 1 / rows, ((i + 1) / n) * TAU, s * bulge(a - 1 / rows)), pt(a - 1 / rows, (i / n) * TAU, s * bulge(a - 1 / rows))], { fill: alpha(mix(K.silicon, K.glass, lit), 0.24 + 0.36 * lit) }); } }
    if (big > 14) for (let j = 1; j < rows; j++) g.line(ring(j / rows, s * bulge(j / rows)), { stroke: K.glass, width: 0.8, alpha: 0.5 });
  }, { layer: layer + 0.03 });
  const rim = () => w.cylinder({ at: [x, y - r * 0.1, z], axis: "y", r: r * 1.08, inner: r * 0.96, h: r * 0.2, n: 64, color: K.silicon, layer: layer + 0.04 });
  const lead = () => { if (!wire) return; const a = [x, y + gap + r * 0.2, z], b = [x, a[1] + wire, z], pts = [w.p(a), w.p(b)]; w.paint([x, (a[1] + b[1]) / 2, z], () => { g.line(pts, { stroke: K.edge, thick: r * 0.34 + 2 * g.px, cap: "butt" }).line(pts, { stroke: K.copper, thick: r * 0.34, cap: "butt" }).line(pts.map((q) => add(q, [-0.3, -0.5], r * 0.12)), { stroke: shade(K.copper, 0.35), thick: r * 0.07, cap: "butt" }); if (big > 14) runners(g, K, pts, { run: sway * slack, gap: r * 0.42, r: r * 0.1 }); }, { layer: layer - 0.01 }); };
  lead(); back(); posts(); skin(); rim();
  return w;
}
/** A quartz tuning fork lying along y, its foot in a steel plug. long is the whole length of the quartz. bend -1 to 1 swings its two prongs apart and together (drawn far too wide). can (0 to 1) slides its steel can over it. */
export function fork(w, K, { at = [0, 0, 0], long = 24, bend = 0, can = 0, layer = 0 } = {}) {
  const { g } = w, [x, y, z] = at, W = long * 0.24, S = long * 0.055, root = long * 0.36, h = long * 0.05, N = 10, off = (v, s) => s * bend * long * 0.045 * (v * v * (3 - v)) / 2;
  const edge = (u, s) => range(N + 1, (i) => { const v = i / N; return [u + off(v, s), root + (long - root) * v]; }), prong = (s) => [edge(s * W / 2, s), edge(s * S / 2, s)];
  const [ro, ri] = prong(1), [lo, li] = prong(-1), shape = [[-W / 2, 0], [W / 2, 0], ...ro, ...[...ri].reverse(), ...li, ...[...lo].reverse()];
  w.cylinder({ at: [x, y - long * 0.24, z + h / 2], axis: "y", r: long * 0.17, h: long * 0.24, n: 40, color: K.silicon, layer });
  for (const s of [-1, 1]) w.line([[x + s * long * 0.06, y - long * 0.24, z + h / 2], [x + s * long * 0.06, y - long * 0.5, z + h / 2]], { stroke: shade(K.silicon, 0.2), thick: long * 0.03, layer: layer - 0.01 });
  w.extrude({ at: [x, y, z], shape, h, color: K.glass, top: mix(K.glass, K.silicon, 0.25), smooth: true, layer: layer + 0.01 });
  w.decal([x, y, z + h], [1, 0, 0], [0, 1, 0], () => { // the thin metal that carries the charge
    const strip = (s) => range(N, (i) => { const v = 0.04 + (0.82 * i) / (N - 1); return [s * (W + S) / 4 + off(v, s), root + (long - root) * v]; }), c = mix(K.copper, K.voice, 0.18);
    g.line([[-W * 0.28, long * 0.02], [-W * 0.28, long * 0.2], strip(-1)[0], ...strip(-1)], { stroke: c, thick: W * 0.17, cap: "butt", join: "round" }).line([[W * 0.28, long * 0.02], [W * 0.28, long * 0.2], strip(1)[0], ...strip(1)], { stroke: c, thick: W * 0.17, cap: "butt", join: "round" });
  }, { layer: layer + 0.02 });
  if (can > 0) { const L = long * 1.12, y0 = y + (1 - can) * long * 1.5; w.cylinder({ at: [x, y0, z + h / 2], axis: "y", r: long * 0.18, h: L, n: 40, color: K.silicon, gloss: 0.3, layer: layer + 0.03 }); }
  return w;
}
/** The number, 0 to 255, that a height of the wave (-1 to 1) is written down as. Silence is 128. */
export const number = (v) => Math.round(clamp(127.5 + 127.5 * v, 0, 255));
/** Measurements of the wave, as pins with amber heads. list: [{ y, v }], y along the track, v -1 to 1. A pin stands on [x, y, z] and is base + high * v tall. figures (0 to 1) prints each number on the board beside its pin. */
export function pins(w, K, { x = 0, z = 0, list, base = 10, high = 8, figures = 0, size = 1.7, r = 0.62, k = 1, layer = 0 } = {}) {
  const { g } = w;
  for (const { y, v, k: own = 1 } of list) {
    const a = k * own; if (a <= 0) continue; const h = base + high * v;
    w.paint([x, y, z], () => g.with({ alpha: a }, () => { const f = w.p([x, y, z]), t = w.p([x, y, z + h]); g.line([f, t], { stroke: mix(K.voice, K.copper, 0.35), thick: r * 0.5, cap: "butt" }).glow(t, r * 5, K.voice, 0.5).circle(t, r, { fill: mix(K.voice, K.ink, 0.35) }); }), { layer: layer + 0.1 });
    if (figures > 0) w.decal([x + 1.8, y, z], [1, 0, 0], [0, -1, 0], () => g.type(String(number(v)), [0, 0], size, { font: SANS, weight: 600, anchor: "start", fill: K.ink, alpha: a * figures }), { layer });
  }
  return w;
}
/** Boxes that hold electrons: flash memory with its lid off. at is the front left corner of the first box on the board, rows run up along +y, eight boxes to a row along +x. fill(row, column) gives 0 (empty) to 1 (full).
 *  In a real chip a full box stands for 0 and an empty one for 1: fill: (r, c) => 1 - bit(number, c). pitch: [x, y] from box to box. */
export function boxes(w, K, { at = [0, 0, 0], rows = 8, cols = 8, pitch = [3.6, 4], size = [2.9, 3.1, 2], fill = () => 0, slab = true, layer = 0 } = {}) {
  const { g } = w, [X, Y, Z] = at, W = cols * pitch[0], L = rows * pitch[1], big = Math.abs(w.p([size[0], 0, 0])[0] - w.p([0, 0, 0])[0]) / g.px, rim = K.glass, m = 1.6;
  if (slab) w.extrude({ at: [X, Y, Z], shape: round(-m, -m, W + m - pitch[0] + size[0], L + m - pitch[1] + size[1], 1, 3), h: 1, color: mix(K.graphite, K.silicon, 0.12), layer });
  const list = range(rows * cols, (i) => { const r = Math.floor(i / cols), c = i % cols, x = X + c * pitch[0], y = Y + r * pitch[1]; return { r, c, x, y, d: w.depth([x, y, Z]) }; }).sort((a, b) => b.d - a.d);
  return w.paint([X + W / 2, Y + L / 2, Z + 1], () => { for (const { r, c, x, y } of list) {
    const f = fill(r, c), z = Z + 1, q = (u, v, h) => w.p([x + u * size[0], y + v * size[1], z + h * size[2]]), top = [q(0, 0, 1), q(1, 0, 1), q(1, 1, 1), q(0, 1, 1)], hull = [q(0, 0, 0), q(1, 0, 0), q(1, 1, 0), q(1, 1, 1), q(0, 1, 1), q(0, 0, 1)];
    const near = clamp((big - 5) / 5); if (near < 1) g.poly(top, { fill: mix(mix(K.graphite, K.glass, 0.22), K.charge, 0.8 * f), alpha: 0.85 * (1 - near) }); if (near <= 0) continue;
    g.with({ alpha: near }, () => {
    g.poly([q(0, 0, 0), q(1, 0, 0), q(1, 1, 0), q(0, 1, 0)], { fill: mix(shade(K.graphite, -0.3), K.charge, 0.34 * f) });
    if (f > 0) { g.poly(hull, { fill: g.radial(q(0.5, 0.5, 0.3), size[0] * 0.8, [[0, alpha(K.charge, 0.42 * f)], [1, alpha(K.charge, 0.1 * f)]]) }); for (const [u, v, h] of [[0.7, 0.75, 0.25], [0.25, 0.6, 0.3], [0.55, 0.45, 0.62], [0.78, 0.28, 0.28], [0.3, 0.22, 0.42]].slice(0, Math.ceil(5 * f))) electron(g, K, q(u, v, h), size[0] * 0.115, { glow: 0, k: clamp(f * 2) }); }
    g.poly(top, { fill: alpha(rim, 0.09), stroke: rim, width: 0.9, alpha: 0.9 }).line([[q(0, 0, 1), q(0, 0, 0), q(1, 0, 0), q(1, 0, 1)], [q(1, 0, 0), q(1, 1, 0), q(1, 1, 1)]], { stroke: rim, width: 0.8, alpha: 0.55 });
    });
  } }, { layer: layer + 0.1 });
}
/** Bit c (0 is the first, worth 128) of a number from 0 to 255. */
export const bit = (n, c) => (n >> (7 - c)) & 1;
/** A flat coil: one copper wire wound in a spiral. at is its middle. Round, from inner to r, or box: [half wide, half long, corner radius] for one that follows the edge of a card. electrons: true shows them, run (in gaps) moves them around.
 *  Returns the two ends in space. */
export function flatCoil(w, K, { at = [0, 0, 0], r = 60, inner = 26, turns = 8, box, pitch = 3, thick, run = 0, electrons = false, gap = 7, layer = 0 } = {}) {
  const n = box ? 52 : Math.max(24, Math.min(60, Math.round(r))), step = box ? pitch : (r - inner) / turns, t = thick ?? step * 0.62;
  const pts = range(turns * n + 1, (i) => { const d = (i / n) * step, j = i % n; if (!box) return [...polar(r - d, (j / n) * TAU - Math.PI / 2), 0]; const [a, b, c] = box, q = round(-a + d, -b + d, a - d, b - d, Math.max(1, c - d)); return [...q[j], 0]; }).map((q) => [q[0] + at[0], q[1] + at[1], at[2]]);
  w.tube({ points: pts, r: t / 2, color: K.copper, width: 0.7, layer });
  if (electrons) { let L = 0; const at = pts.map((p, i) => (L += i ? Math.hypot(p[0] - pts[i - 1][0], p[1] - pts[i - 1][1]) : 0)), m = Math.floor(L / gap); let j = 1; for (let i = 0; i < m; i++) { const s = mod((i + run) * gap, m * gap); if (s < at[j - 1]) j = 1; while (j < at.length - 1 && at[j] < s) j++; const u = (s - at[j - 1]) / (at[j] - at[j - 1] || 1), q = [0, 1, 2].map((k) => lerp(pts[j - 1][k], pts[j][k], u)); w.paint([q[0], q[1], q[2] + t / 2], () => electron(w.g, K, w.p([q[0], q[1], q[2] + t / 2]), t * 0.3, { glow: 0.3 }), { layer: layer + 0.01, nudge: -0.4 }); } }
  return { start: pts[0], end: pts.at(-1) };
}
/** A loudspeaker lying on its back, r its radius (13.5 in the phone). lift (in units) raises the paper cone with its coil out of the ring magnet, so that you see how they fit. push -1 to 1 moves cone and coil out (up) and in. electrons: run moves them around the coil. */
export function speaker(w, K, { at = [0, 0, 0], r = 18, lift = 0, push = 0, run, layer = 0 } = {}) {
  const { g } = w, [x, y, z] = at, h = r * 0.46, tall = r * 0.58, c = z + h * 0.42 + lift + push * r * 0.09, paper = mix(K.shell, K.skin, 0.1), Z = { layer, n: 64 };
  w.cylinder({ at: [x, y, z], r: r * 0.84, h: h * 0.3, color: K.silicon, ...Z }).cylinder({ at: [x, y, z + h * 0.3], r: r * 0.84, inner: r * 0.56, h: h * 0.62, color: K.coral, side: K.coral, ...Z, layer: layer + 0.01 }).cylinder({ at: [x, y, z + h * 0.3], r: r * 0.4, h: h * 0.62, color: K.silicon, ...Z, layer: layer + 0.02 });
  w.cylinder({ at: [x, y, c], r: r * 0.5, inner: r * 0.45, h: tall, color: K.copper, lines: 0, ...Z, layer: layer + 0.03 });
  w.paint([x, y, c], () => { const near = (z0) => range(61, (i) => { const a = (i / 60) * TAU; return [r * 0.505 * Math.cos(a), r * 0.505 * Math.sin(a), z0]; }).filter(([u, v]) => w.faces([u, v, 0])).sort((a, b) => w.p(a)[0] - w.p(b)[0]).map(([u, v, q]) => w.p([x + u, y + v, q])); const rows = range(6, (i) => near(c + tall * (0.1 + 0.15 * i))); g.line(rows, { stroke: shade(K.copper, -0.45), width: 0.9, alpha: 0.8 }); if (run != null) for (const l of rows.filter((_, i) => i % 2)) runners(g, K, l, { run, gap: r * 0.16, r: r * 0.028 }); }, { layer: layer + 0.04 });
  if (lift > r * 0.1) for (const s of [-1, 1]) { // the two soft wires that feed the coil
    const pts = through([[r * 1.02, s * r * 0.3, 0], [r * 1.06, s * r * 0.3, h + lift * 0.18], [r * 0.86, s * r * 0.26, h + lift * 0.62], [r * 0.5, s * r * 0.12, c - z + tall * 0.3]], 10).map((q) => w.p([x + q[0], y + q[1], z + q[2]])), k = clamp(lift / r - 0.1) * 4;
    w.paint([x + r, y, c], () => g.line(pts, { stroke: K.edge, thick: r * 0.05 + 2 * g.px, alpha: clamp(k) }).line(pts, { stroke: K.copper, thick: r * 0.05, alpha: clamp(k) }), { layer: layer + 0.045 });
  }
  w.lathe({ at: [x, y, c + tall], profile: [[r * 0.5, 0], [r * 0.62, r * 0.1], [r * 0.78, r * 0.2], [r * 0.9, r * 0.25]], open: true, color: paper, inside: shade(paper, 0.06), gloss: 0.1, layer: layer + 0.05 });
  w.lathe({ at: [x, y, c + tall], profile: [[r * 0.9, r * 0.25], [r * 0.94, r * 0.29], [r * 0.99, r * 0.29], [r * 1.03, r * 0.25]], open: true, color: shade(K.graphite, 0.12), gloss: 0.3, layer: layer + 0.06 });
  w.lathe({ at: [x, y, c + tall], profile: [[r * 0.5, 0], [r * 0.44, r * 0.08], [r * 0.3, r * 0.14], [r * 0.14, r * 0.17], [0, r * 0.175]], color: mix(paper, K.copper, 0.25), gloss: 0.2, layer: layer + 0.07 });
  return w;
}
/** The same loudspeaker cut in half and seen from the side, facing +x, at a page point. r is its radius, push -1 to 1 moves the cone out and in, electrons: run. Returns where the coil's wires end and where the cone's middle is. */
export function speakerCut(g, K, { at = [0, 0], r = 100, push = 0, run } = {}) {
  const p = push * r * 0.09, paper = mix(K.shell, K.skin, 0.1), steel = K.silicon, face = (pts, c, o = {}) => { g.poly(pts, { fill: c, stroke: K.edge, width: 1.2 }); g.hatch(pts, { gap: r * 0.055, stroke: shade(c, -0.5), width: 0.8, alpha: 0.45, ...o }); };
  g.with({ at }, () => {
    const box = (x, y, a, b) => [[x, y], [x + a, y], [x + a, y + b], [x, y + b]];
    face([[-r * 0.49, -r * 0.84], [-r * 0.38, -r * 0.84], [-r * 0.38, -r * 0.4], [-r * 0.02, -r * 0.4], [-r * 0.02, r * 0.4], [-r * 0.38, r * 0.4], [-r * 0.38, r * 0.84], [-r * 0.49, r * 0.84]], steel);
    for (const s of [-1, 1]) {
      face(box(-r * 0.38, s < 0 ? -r * 0.84 : r * 0.56, r * 0.28, r * 0.28), K.coral, { slope: Math.PI / 4 }); face(box(-r * 0.1, s < 0 ? -r * 0.84 : r * 0.54, r * 0.09, r * 0.3), steel);
      const basket = [[-r * 0.03, s * r * 0.8], [r * 0.1, s * r * 0.84], [r * 0.32, s * r * 1.06], [r * 0.38, s * r * 1.06]], roll = range(17, (i) => { const u = i / 16; return [r * 0.35 + p * (1 - u) + Math.sin(u * Math.PI) * r * 0.075, s * r * lerp(0.89, 1.045, u)]; });
      for (const [l, c, t] of [[basket, shade(steel, -0.22), 0.035], [roll, mix(K.graphite, K.silicon, 0.4), 0.034]]) g.line(l, { stroke: K.edge, thick: r * t + 2.4 * g.px }).line(l, { stroke: c, thick: r * t });
      g.line([[p - r * 0.3, s * r * 0.47], [p + r * 0.1, s * r * 0.47]], { stroke: shade(paper, -0.25), thick: r * 0.022, cap: "butt" });
      g.line(through([[p + r * 0.1, s * r * 0.47], [p + r * 0.16, s * r * 0.6], [p + r * 0.26, s * r * 0.78], [p + r * 0.34, s * r * 0.9]], 8), { stroke: K.edge, thick: r * 0.05 }).line(through([[p + r * 0.1, s * r * 0.47], [p + r * 0.16, s * r * 0.6], [p + r * 0.26, s * r * 0.78], [p + r * 0.34, s * r * 0.9]], 8), { stroke: paper, thick: r * 0.034 });
      range(9, (i) => { const c = [p - r * 0.29 + i * r * 0.042, s * r * 0.495]; g.circle(c, r * 0.021, { fill: K.copper, stroke: K.edge, width: 0.8 }); });
      if (run != null) range(9, (i) => electron(g, K, [p - r * 0.29 + i * r * 0.042, s * r * 0.495], r * 0.009, { glow: 0.2 }));
    }
    const dome = range(25, (i) => { const a = lerp(-1, 1, i / 24); return [p + r * 0.1 + r * 0.11 * (1 - a * a), a * r * 0.47]; }); g.line(dome, { stroke: K.edge, thick: r * 0.045 }).line(dome, { stroke: mix(paper, K.copper, 0.25), thick: r * 0.03 });
  });
  return { wires: [add(at, [p - r * 0.29, -r * 0.495]), add(at, [p - r * 0.29, r * 0.495])], cone: add(at, [p + r * 0.21, 0]) };
}

// ---------------------------------------------------------------- across a gap

/** Loops of a radio wave leaving a short upright rod, computed from the rod's own field (a Hertz dipole). The rod stands at [0, 0] along x, the wave leaves along +y. wave is its length, phase (radians) grows with time, 2 pi for one swing of the charge.
 *  Returns [{ pts: [[x, y], ...], r, level, side, open }], r the middle distance from the rod, side 1 or -1 the direction of the push, open: still tied to the rod. They lie flat: draw pts.map(([x, y]) => w.p([x, y, 0])). The charge in the rod stands at sin(phase): + is the +x end. */
export function loops({ wave = 100, phase = 0, from = 12, to = 600, levels = [0.16, 0.5, 0.82] } = {}) {
  const k = TAU / wave, F = (r) => Math.sin(phase - k * r) / (k * r) + Math.cos(phase - k * r), out = [], step = wave / 40;
  for (const c of levels) for (const s of [1, -1]) {
    let a = s * F(from) >= c ? from : null, r0 = from, f0 = s * F(from);
    const add = (b, open) => { // the loop between two distances, with its points crowded where it turns
      const n = Math.round(clamp(24 + b / 14, 26, 64)), half = range(n + 1, (i) => { const u = open ? 1 - Math.cos((i / n) * (Math.PI / 2)) : (1 - Math.cos((i / n) * Math.PI)) / 2, r = open ? lerp(b, a, u) : lerp(a, b, u); return [r, i === 0 || (i === n && !open) ? Math.PI / 2 : Math.asin(Math.sqrt(clamp(c / Math.max(c, s * F(r)))))]; });
      if (open) half.reverse(); out.push({ r: (a + b) / 2, level: c, side: s, open, pts: [...half.map(([r, q]) => [r * Math.cos(q), r * Math.sin(q)]), ...half.reverse().map(([r, q]) => [-r * Math.cos(q), r * Math.sin(q)])] });
    };
    for (let r = from + step; r <= to; r += step) { const f = s * F(r), x = lerp(r0, r, (c - f0) / (f - f0 || 1)); if (f >= c && a == null) a = x; else if (f < c && a != null) { add(x, a === from); a = null; } r0 = r; f0 = f; }
  }
  return out;
}
const whole = (m) => { let a = 1, b = Math.sqrt(1 - m), c = Math.sqrt(m), s = m / 2, p = 1; for (let i = 0; i < 12 && Math.abs(c) > 1e-10; i++) { const t = (a + b) / 2; c = (a - b) / 2; b = Math.sqrt(a * b); a = t; p *= 2; s += (p * c * c) / 2; } const K = Math.PI / 2 / a; return [K, K * (1 - s)]; };
/** The magnetic field of a ring of wire of radius a, in a cut through its middle. [x, z] is measured from the middle of the ring, z along its axis. Returns [bx, bz], 1 at the middle of the ring. Add rings for a coil with more turns. */
export function ringField(a, [x, z]) {
  const q = Math.max(Math.abs(x), 1e-6 * a), s = x < 0 ? -1 : 1, n = a * a + q * q + z * z, A = Math.max(n - 2 * a * q, 1e-6 * a * a), B = Math.sqrt(n + 2 * a * q), [K1, E] = whole(clamp(1 - A / (B * B), 0, 1 - 1e-12)), C = (2 * a) / Math.PI;
  return [(s * C * z * (n * E - A * K1)) / (2 * A * B * q), (C * ((a * a - q * q - z * z) * E + A * K1)) / (2 * A * B)];
}
/** One closed line of that field, starting at [x0, 0] inside the ring (0 < |x0| < a). Points [x, z]. field lets you pass the sum of several rings instead. far stops lines that wander off. */
export function ringLine(a, x0, { field = (p) => ringField(a, p), step = a / 30, far = a * 9, n = 1600 } = {}) {
  const half = [[x0, 0]]; let p = [x0, 0];
  for (let i = 0; i < n; i++) { const go = (q) => { const b = field(q), l = Math.hypot(...b) || 1; return [b[0] / l, b[1] / l]; }, h = step * clamp(Math.hypot(...p) / a, 0.4, 6), m = go(add(p, go(p), h / 2)), q = add(p, m, h); if (q[1] <= 0 && i > 2) { half.push([lerp(p[0], q[0], p[1] / (p[1] - q[1] || 1)), 0]); return [...half, ...[...half].reverse().slice(1).map(([x, z]) => [x, -z])]; } half.push(q); p = q; if (Math.hypot(...p) > far) break; }
  return [...[...half].reverse().map(([x, z]) => [x, -z]), ...half.slice(1)];
}
/** A bowl of soup on [x, y, z], r its radius. turn (degrees) moves the leaves of basil around. soup: a color, or false for an empty bowl. */
export function bowl(w, K, { at = [0, 0, 0], r = 60, turn = 0, soup = K.coral, layer = 0 } = {}) {
  const [x, y, z] = at, { g } = w;
  const wall = through([[0.34, 0], [0.5, 0.045], [0.66, 0.13], [0.8, 0.25], [0.91, 0.4], [1, 0.6]], 3).map(([a, b]) => [a * r, b * r]), c0 = w.p([x, y, z + r * 0.6]), wide = Math.hypot(w.p([x + r, y, z])[0] - w.p([x, y, z])[0], (w.p([x, y + r, z])[0] - w.p([x, y, z])[0]));
  w.lathe({ at, profile: [[0, 0], ...wall], open: true, n: 72, color: K.shell, inside: shade(K.shell, -0.1), gloss: 0.15, creases: [], layer });
  w.paint([x, y, z + r * 0.6], () => g.ellipse(c0, wide, wide * Math.abs(w.eye[2]), { stroke: shade(K.shell, 0.4), width: 1.6 }).ellipse(c0, wide + 1.2 * g.px, (wide + 1.2 * g.px) * Math.abs(w.eye[2]), { stroke: K.edge, width: 1 }), { layer: layer + 0.02 });
  if (soup) w.paint([x, y, z + r * 0.5], () => { g.with({ clip: range(72, (i) => w.p([x + r * Math.cos((i / 72) * TAU), y + r * Math.sin((i / 72) * TAU), z + r * 0.6])) }, () => { const c = w.p([x, y, z + r * 0.47]), s = Math.abs(w.eye[2]), q = wide * 0.945; g.ellipse(c, q, q * s, { fill: g.linear(add(c, [-q, -q * s]), add(c, [q, q * s]), [[0, shade(soup, 0.06)], [1, shade(soup, -0.2)]]), stroke: shade(soup, -0.5), width: 1 }); g.ellipse(c, q * 0.9, q * 0.9 * s, { stroke: shade(soup, 0.25), width: 0.9, alpha: 0.5 }); for (const [a, d] of [[20, 0.36], [140, 0.2], [255, 0.42]]) { const m = w.p([x + r * d * Math.cos(rad(a + turn)), y + r * d * Math.sin(rad(a + turn)), z + r * 0.47]); g.ellipse(m, r * 0.12, r * 0.055, { fill: mix(K.board, K.charge, 0.35), stroke: K.edge, width: 0.8 }, rad(a + turn * 0.7)); } }); }, { layer: layer + 0.01 });
  return w;
}
/** A microwave oven, open to the front (-y): at is the middle of its base. 460 wide, 340 deep, 280 high at scale 1, which is 1 unit to the mm. on (0 to 1) lights it, swing (0 to 1) is how strongly its standing wave shows at this moment: spots a half wave (61 units) apart that never move.
 *  soup: the bowl on the turntable, turn in degrees. spots: false hides the wave. glass (0 to 1) is the door with its fine metal mesh. */
export const OVEN = { size: [460, 340, 280], room: [-212, -160, 305, 305, 236], floor: 18, table: [-59.5, -7.5, 24] };
export function oven(w, K, { at = [0, 0, 0], on = 1, swing = 1, soup = true, turn = 0, spots = true, glass = 1, layer = 0 } = {}) {
  const { g } = w, [X, Y, Z] = at, [W, D, H] = OVEN.size, [rx, ry, rw, rd, rh] = OVEN.room, f = OVEN.floor, q = (x, y, z) => w.p([X + x, Y + y, Z + z]), white = mix(K.shell, K.field, 0.3 + 0.25 * on), dim = lerp(-0.62, -0.36, on), body = mix(K.silicon, K.ground, 0.42);
  const x1 = rx + rw, y1 = ry + rd, z1 = f + rh, wall = (n, pts, k) => { if (w.faces(n)) g.poly(pts, { fill: shade(w.tone(n, white), dim * k), stroke: K.edge, width: 0.8 }); };
  w.paint([X, Y, Z], () => {
    g.poly([q(rx, -D / 2, f), q(x1, -D / 2, f), q(x1, y1, f), q(rx, y1, f)], { fill: shade(w.tone([0, 0, 1], white), dim * 1.1), stroke: K.edge, width: 0.8 });
    wall([0, -1, 0], [q(rx, y1, f), q(x1, y1, f), q(x1, y1, z1), q(rx, y1, z1)], 1.5); wall([1, 0, 0], [q(rx, -D / 2, f), q(rx, y1, f), q(rx, y1, z1), q(rx, -D / 2, z1)], 2); wall([-1, 0, 0], [q(x1, -D / 2, f), q(x1, y1, f), q(x1, y1, z1), q(x1, -D / 2, z1)], 2);
  }, { layer });
  w.cylinder({ at: [X + rx + rw / 2, Y + ry + rd / 2, Z + f], r: 128, h: 5, n: 72, color: mix(K.glass, white, 0.4), alpha: 0.8, layer: layer + 0.1 });
  if (spots && on > 0) w.decal([X + rx, Y + ry, Z + f + 6], [1, 0, 0], [0, 1, 0], () => { for (let i = 0; i < 5; i++) for (let j = 0; j < 5; j++) g.circle([30.5 + 61 * i, 30.5 + 61 * j], 30, { fill: g.radial([30.5 + 61 * i, 30.5 + 61 * j], 30, [[0, alpha(shade(K.field, 0.35), 0.95 * on * swing)], [0.4, alpha(K.field, 0.6 * on * swing)], [1, alpha(K.field, 0)]]), blend: "screen" }); }, { layer: layer + 0.12 });
  if (soup) { w.paint([X, Y, Z], () => { const c = q(rx + rw / 2, ry + rd / 2, f + 5); g.shadow(c, 74, 74 * w.eye[2], 0.6); }, { layer: layer + 0.14 }); bowl(w, K, { at: [X + rx + rw / 2, Y + ry + rd / 2, Z + f + 5], r: 72, turn, layer: layer + 0.2 }); }
  w.paint([X, Y, Z], () => {
    const F = -D / 2, out = [[-W / 2, 0], [W / 2, 0], [W / 2, H], [-W / 2, H]].map(([x, z]) => q(x, F, z)), hole = round(rx, f, x1, z1, 14, 8).map(([x, z]) => q(x, F, z)), side = (n, pts, c = body) => { if (w.faces(n)) g.poly(pts, { fill: w.tone(n, c, 0.15), stroke: K.edge, width: 1.3 }); };
    side([0, 0, 1], [q(-W / 2, F, H), q(W / 2, F, H), q(W / 2, D / 2, H), q(-W / 2, D / 2, H)]);
    if (w.faces([0, 0, 1])) g.poly([q(-W / 2, F, H), q(W / 2, F, H), q(W / 2, D / 2, H), q(-W / 2, D / 2, H)], { fill: g.linear(q(-W / 2, D / 2, H), q(W / 2, F, H), [[0, alpha(K.glass, 0.24)], [0.5, alpha(K.glass, 0.04)], [1, alpha(K.edge, 0.22)]]), stroke: K.edge, width: 1.3 }); side([1, 0, 0], [q(W / 2, F, 0), q(W / 2, D / 2, 0), q(W / 2, D / 2, H), q(W / 2, F, H)]); side([-1, 0, 0], [q(-W / 2, F, 0), q(-W / 2, D / 2, 0), q(-W / 2, D / 2, H), q(-W / 2, F, H)]);
    if (w.faces([1, 0, 0])) g.line(range(9, (i) => [q(W / 2, 20 + i * 14, H * 0.62), q(W / 2, 20 + i * 14, H * 0.82)]), { stroke: shade(body, -0.5), thick: 4 });
    if (!w.faces([0, -1, 0])) return;
    if (glass > 0) g.with({ clip: hole }, () => { g.poly(hole, { fill: K.graphite, alpha: 0.16 * glass }); g.poly([q(rx + 20, F, f), q(rx + 90, F, f), q(rx + 190, F, z1), q(rx + 120, F, z1)], { fill: K.glass, alpha: 0.08 * glass }); });
    g.poly([out, hole], { fill: w.tone([0, -1, 0], body, 0.15), stroke: K.edge, width: 1.3, rule: "evenodd" }); g.poly(hole, { stroke: K.graphite, thick: 7 });
    const panel = (x, z) => q(x1 + x, F, z); g.line([panel(18, 8), panel(18, H - 8)], { stroke: K.edge, width: 1, alpha: 0.6 });
  }, { layer: layer + 0.5 });
  if (w.faces([0, -1, 0])) w.cylinder({ at: [X + 172, Y - D / 2 - 14, Z + 92], axis: "y", r: 30, h: 14, n: 48, color: K.shell, layer: layer + 0.6 }).decal([X + 172, Y - D / 2 - 14.2, Z + 92], [1, 0, 0], [0, 0, -1], () => g.line([[0, -4], [0, -26]], { stroke: K.coral, thick: 5 }), { layer: layer + 0.7 }).decal([X + 172, Y - D / 2, Z + 200], [1, 0, 0], [0, 0, -1], () => { g.rect(-34, -26, 68, 34, { r: 5, fill: K.graphite, stroke: K.edge, width: 1 }).type("1:30", [0, -8], 24, { font: SANS, weight: 600, anchor: "middle", fill: mix(K.charge, K.ink, 0.2 + 0.2 * on) }); }, { layer: layer + 0.7 });
  return w;
}

// ---------------------------------------------------------------- people

const EAR = through([[4, -13], [6, -26], [1, -37], [-11, -43], [-24, -39], [-32, -27], [-32, -11], [-27, 5], [-19, 16], [-12, 25], [-4, 26], [1, 18], [2, 9], [5, 3], [4, -5]], 8, true);
/** An ear seen from the side, k units to the mm (it is 70 mm high). at is the hole. flip: 1 when the face is to the right, -1 when it is to the left. */
export function ear(g, K, { at = [0, 0], k = 2, flip = 1, color = K.skin } = {}) {
  const dark = shade(color, -0.4), deep = shade(color, -0.68), line = (pts, t, c = dark, a = 1) => g.line(through(pts, 8), { stroke: c, thick: t, alpha: a });
  return g.with({ at, scale: [k * flip, k] }, () => {
    g.poly(EAR, { fill: shade(color, 0.09), stroke: shade(color, -0.6), width: 1.3 });
    g.with({ clip: EAR }, () => {
      g.poly(through([[4, -12], [1, -24], [-3, -33], [-12, -37], [-21, -33], [-27, -24], [-27, -10], [-22, 4], [-15, 13], [-7, 13], [2, 8]], 8, true), { fill: shade(color, -0.12) }); // the hollow inside the rim
      g.poly(through([[-5, -33], [-14, -31], [-20, -21], [-20, -7], [-16, 6], [-9, 12], [-4, 10], [-8, 5], [-13, -5], [-13, -16], [-8, -23]], 8, true), { fill: shade(color, 0.12) }); // the ridge
      g.poly(through([[-1, -17], [-8, -19], [-13, -12], [-13, -1], [-8, 7], [-1, 9], [3, 4], [2, -6]], 8, true), { fill: dark });
      g.poly(through([[2, -8], [-4, -7], [-7, -1], [-5, 5], [0, 6], [3, 2]], 8, true), { fill: deep });
      line([[4, -13], [0, -15], [-7, -14]], 3.2, shade(color, 0.05)); line([[2, -14], [5, -26], [0, -36], [-11, -41], [-22, -37.5], [-30, -26], [-30, -11], [-25, 5]], 1.1, shade(color, 0.38), 0.75);
      g.poly(through([[9, -9], [2.5, -6], [-0.5, -0.5], [2, 5], [9, 9]], 8, true), { fill: shade(color, 0.06), stroke: dark, width: 1 });
      g.ellipse([-7, 20], 6, 4.5, { fill: shade(color, 0.2), alpha: 0.6 });
    });
  });
}
const FACE = (m) => { const o = m * 0.5, low = [[-60, 165], [-57, 110], [-51, 66], [-38, 47], [-16, 43 + o], [-5, 40 + o], [2, 33 + o], [2, 25 + o], [-2, 18 + o], [2, 13 + o], [7, 8 + o], [5, 3 + o]], high = [[4, -2 - o], [8.5, -7 - o], [5, -12 - o * 0.6], [4, -17], [13, -20], [22, -25], [21.5, -31], [12, -45], [3, -60], [1.5, -67], [6, -77], [5, -92], [-1, -118], [-20, -148], [-58, -175], [-104, -181], [-148, -162], [-177, -124], [-184, -84], [-177, -42], [-156, -6], [-142, 32], [-143, 90], [-154, 165]]; return [...through(low, 6), [-6, 1 + o * 0.6], [-13, 0], [-6, -1 - o * 0.6], ...through(high, 6)]; };
/** A head seen from the side, no features beyond its outline, hair and ear. at is the opening of the lips, k units to the mm (the head is 220 mm high). flip: 1 looks to the right, -1 to the left. open is how wide the lips part, in mm. lit (0 to 1) puts amber light on the edge of the face. bun: 1 ties the hair in a knot, so that two people differ. The neck melts into the page: fade is the flat color behind it (the ground). Pass fade: false when anything else is behind, such as a seat, and hide the cut end of the neck.
 *  HEAD.ear is where the hole of the ear lies, in mm from the lips: [lips x + flip * k * HEAD.ear[0], lips y + k * HEAD.ear[1]]. */
export const HEAD = { ear: [-93, -46] };
export function head(g, K, { at = [0, 0], k = 1.4, flip = 1, open = 0, color = K.skin, hair = mix(K.graphite, K.skin, 0.12), lit = 0, bun = 0, fade = K.ground, withEar = true } = {}) {
  const pts = FACE(open);
  g.with({ at, scale: [k * flip, k] }, () => {
    if (bun > 0) { const c = [-176, -150]; g.circle(c, 33 * bun, { fill: hair, stroke: K.edge, width: 1.3 }).line([0.3, 0.55, 0.78].map((q) => range(20, (i) => polar(33 * bun * q, 0.4 + i * 0.2 + q, c))), { stroke: shade(hair, 0.22), width: 1, alpha: 0.6 }); }
    g.poly(pts, { fill: g.linear([-190, 0], [30, 0], [[0, shade(color, -0.34)], [0.6, shade(color, -0.1)], [1, shade(color, 0.08)]]) });
    g.with({ clip: pts }, () => {
      g.poly(through([[-52, 60], [-66, 40], [-84, 14], [-90, -14], [-60, 20], [-30, 36], [0, 60], [-20, 90]], 8, true), { fill: shade(color, -0.3), alpha: 0.35 }); // under the jaw
      g.poly(through([[10, -140], [-9, -124], [-24, -112], [-46, -104], [-60, -90], [-70, -66], [-80, -44], [-88, -62], [-104, -84], [-122, -70], [-126, -36], [-124, -10], [-136, 14], [-150, 34], [-200, 40], [-220, -60], [-190, -210], [-40, -210]], 8, true), { fill: hair });
      g.line(range(9, (i) => through([[-20 - i * 13, -176 - i], [-60 - i * 9, -150 + i * 4], [-100 - i * 7, -116 + i * 8], [-128 - i * 4, -70 + i * 9]], 8)), { stroke: shade(hair, 0.22), width: 1, alpha: 0.5 });
    });
    if (withEar) ear(g, K, { at: HEAD.ear, k: 1, color });
    g.poly(pts, { stroke: fade ? g.linear([0, 78], [0, 150], [[0, K.edge], [1, alpha(K.edge, 0)]]) : K.edge, width: 1.3 });
    if (fade) g.with({ clip: pts }, () => g.poly([[-185, 78], [-20, 78], [-20, 172], [-185, 172]], { fill: g.linear([0, 78], [0, 158], [[0, alpha(fade, 0)], [0.5, alpha(fade, 0.6)], [1, fade]]) }));
    if (fade) g.poly(pts, { stroke: g.linear([0, 100], [0, 158], [[0, alpha(fade, 0)], [1, fade]]), width: 2.6 });
    if (lit > 0) for (const [t, a] of [[7, 0.12], [3.6, 0.25], [1.4, 0.9]]) g.with({ clip: pts }, () => g.line(pts.filter(([x, y]) => x > -24 && y > -100 && y < 48 && x < 40), { stroke: g.radial([10, 0], 95, [[0, alpha(K.voice, a * lit)], [1, alpha(K.voice, 0)]]), thick: t }));
  });
  return g;
}
const FINGER = (() => { const side = [[0, 0], [1.6, -4.4], [5.5, -7.3], [12, -8.4], [20, -8.2], [27, -9], [36, -8.6], [47, -8.9], [55, -9.9], [64, -9.5], [82, -10.2], [120, -11.6], [280, -14]]; return through([...[...side].reverse(), ...side.slice(1).map(([x, y]) => [x, -y * 1.04])], 8); })();
/** A finger from above, nail up. tip is the very end of it on the page, angle (radians) the way it comes from: 0 comes in from the right. k units to the mm (it is 17 mm wide and runs on for 280 mm). press (0 to 1) flushes the tip where it is pushed flat. */
export function finger(g, K, { tip = [0, 0], angle = -0.6, k = 2, color = K.skin, press = 0 } = {}) {
  const lit = Math.cos(angle) < 0 ? -1 : 1; // the light stays at the upper left, whichever way the finger points
  return g.with({ at: tip, rot: angle, scale: k }, () => {
    g.poly(FINGER, { fill: g.linear([0, -9 * lit], [0, 9 * lit], [[0, shade(color, 0.16)], [0.45, color], [1, shade(color, -0.36)]]), stroke: K.edge, width: 1.4 });
    if (press > 0) g.with({ clip: FINGER }, () => g.circle([0, 0], 9, { fill: g.radial([0, 0], 9, [[0, alpha(shade(color, 0.42), press)], [1, alpha(shade(color, 0.42), 0)]]) }));
    const nail = through([[2.6, 0], [3.6, -3.9], [7, -5.4], [12.5, -5.3], [15.4, -3.4], [16.2, 0], [15.4, 3.4], [12.5, 5.3], [7, 5.4], [3.6, 3.9]], 8, true); g.poly(nail, { fill: mix(shade(color, 0.3), K.shell, 0.35), stroke: shade(color, -0.4), width: 1 }); g.line(through([[4.4, -3 * lit], [7.4, -4.2 * lit], [12, -4.1 * lit]], 8), { stroke: K.ink, width: 1.2, alpha: 0.7 }).line(through([[14.2, -3], [13.4, 0], [14.2, 3]], 8), { stroke: K.ink, width: 1, alpha: 0.5 });
    for (const [x, h] of [[26, 5], [28.6, 6.4], [31, 4.6], [53, 6], [56, 7.4], [59, 5.4]]) g.line(through([[x, -h], [x + 1.1, 0], [x, h]], 8), { stroke: shade(color, -0.42), width: 1, alpha: 0.65 });
  });
}
