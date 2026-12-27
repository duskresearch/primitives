// Objects shared by the Cinema drawings. On film, 4 units are 1 millimeter, so a strip is 140 wide and one frame is 76 tall.
//   1. Film          STRIP, strip (flat), path + ribbon (in space), reel, soundtrack
//   2. The shot      shot (what is in a frame, seen by a real pinhole camera), SET and DEPTH (the scenery it is made of)
//   3. People        person (walks), head (a plaster head, lit by any lamps you give it), personTop
//   4. Machines      pull + intermittent (geneva and sprocket), gate, shutter, camera, dolly, tripod, lens, splicer, cameraTop, sight
//   5. The stage     lamp, theater (screen and curtains), seats, slate, flat (a painted board on a brace)
// Functions that start with (g, look) draw flat, y down. Functions that start with (w, look) are solids: x right, y away, z up.
// Solids take a rig: { at: [x,y,z], turn: [["z", 30]], k: 1 } to move, turn and scale the whole object. Lens and lamps point along +x.
import { P, TAU, add, arc, clamp, dist, hash, lerp, mod, perp, polar, rad, range, smooth, sub, through, unit } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { add3, turned, unit3 } from "../../engine/solid.mjs";

/** Build an object once, put it anywhere. const r = rig(w, { at, turn, k }); r.box({...}) takes the same options as w.box. */
export function rig(w, { at = [0, 0, 0], turn = [], k = 1, layer, alpha: a } = {}) {
  const T = (q) => add3(turned([q[0] * k, q[1] * k, (q[2] ?? 0) * k], turn), at), D = (n) => turned(n, turn);
  const base = (o) => ({ ...(layer != null ? { layer } : {}), ...(a != null ? { alpha: a } : {}), ...o, at: T(o.at ?? [0, 0, 0]), turn: [...(o.turn ?? []), ...turn] });
  const s = (v) => v * k, S = (l) => l.map((q) => q.map(s)), r = {
    w, T, D, k, p: (q) => w.p(T(q)),
    box: (o) => (w.box({ ...base(o), size: o.size.map(s) }), r),
    cylinder: (o) => (w.cylinder({ ...base(o), r: s(o.r), h: s(o.h), inner: s(o.inner ?? 0) }), r),
    extrude: (o) => (w.extrude({ ...base(o), shape: S(o.shape), holes: (o.holes ?? []).map(S), h: s(o.h) }), r),
    lathe: (o) => (w.lathe({ ...base(o), profile: S(o.profile) }), r),
    tube: (o) => (w.tube({ ...(layer != null ? { layer } : {}), ...o, points: o.points.map(T), r: s(o.r) }), r),
    face: (pts, o) => (w.face(pts.map(T), { ...(layer != null ? { layer } : {}), ...(a != null ? { alpha: a } : {}), ...o, normal: o.normal && D(o.normal) }), r),
    decal: (o, u, v, draw, x = {}) => { const a = D(u), b = D(v), n = [a[2] * b[1] - a[1] * b[2], a[0] * b[2] - a[2] * b[0], a[1] * b[0] - a[0] * b[1]]; if (n[0] * w.eye[0] + n[1] * w.eye[1] + n[2] * w.eye[2] > 0.004) w.decal(T(o), D(u).map(s), D(v).map(s), draw, { ...(layer != null ? { layer } : {}), ...x }); return r; }, // painted on one side, so it hides when that side faces away
    rig: (o) => rig(w, { at: T(o.at ?? [0, 0, 0]), turn: [...(o.turn ?? []), ...turn], k: k * (o.k ?? 1), layer: o.layer ?? layer, alpha: o.alpha ?? a }),
  };
  return r;
}

// ================================================================ 1. FILM
/** 35 mm film: width, height of one frame, distance between holes, the picture, and where its middle sits across the strip. */
export const STRIP = { wide: 140, frame: 76, hole: 19, pic: [84, 61], mid: 5, sound: -44.5 };
const W2 = STRIP.wide / 2, HX = 56.4, HOLE = (x, y) => { const a = 5.6, b = 4, c = 1.7; return [[x - a + c, y - b], [x + a - c, y - b], [x + a, y - b + c], [x + a, y + b - c], [x + a - c, y + b], [x - a + c, y + b], [x - a, y + b - c], [x - a, y - b + c]]; };
const wave = (y) => 0.5 + 0.28 * Math.sin(y * 0.21) * Math.sin(y * 0.047 + 1) + 0.2 * Math.sin(y * 0.83 + 2) * Math.sin(y * 0.031);
/** The sound printed beside the pictures, for one frame: 0,0 is the middle of the frame. loud(y) is 0 to 1. */
export function soundtrack(g, look, { frame = 0, loud = wave, x = STRIP.sound, h = STRIP.frame, color = look.light } = {}) {
  const ys = range(39, (i) => -h / 2 - 0.35 + (i / 38) * (h + 0.7)), at = (y) => 0.5 + 4 * clamp(loud(y + frame * STRIP.frame));
  g.rect(x - 5.2, -h / 2 - 0.35, 10.4, h + 0.7, { fill: mix(look.film, look.edge, 0.72) });
  return g.poly([...ys.map((y) => [x - at(y), y]), ...ys.reverse().map((y) => [x + at(y), y])], { fill: color, alpha: 0.85 });
}
/** Everything on one frame except the film itself: picture, sound, edge number. Draw it centered on 0,0. lit is 0 to 1. */
function content(g, look, j, { picture, lit = 1, sound = true, number }) {
  const [pw, ph] = STRIP.pic, x = STRIP.mid - pw / 2, y = -ph / 2, small = g.px > 0.9;
  if (sound && g.px < 1.6) soundtrack(g, look, { frame: j });
  g.rect(x, y, pw, ph, { fill: look.night, r: 3 });
  if (picture) g.with({ clip: box(x, y, pw, ph, 3) }, () => g.with({ at: [STRIP.mid, 0] }, () => picture(g, j)));
  if (lit < 1) g.rect(x, y, pw, ph, { fill: look.edge, alpha: 0.5 * (1 - lit), r: 3 });
  g.rect(x, y, pw, ph, { stroke: look.edge, width: small ? 0.8 : 1.2, r: 3 });
  if (number != null && g.px < 0.5) g.type(String(number), [66.2, 9.5], 5.4, { rot: Math.PI / 2, fill: shade(look.film, 0.55), font: '"Libre Franklin", sans-serif', weight: 600 });
}
const box = (x, y, w, h, r) => [[x + r, y], [x + w - r, y], [x + w, y + r], [x + w, y + h - r], [x + w - r, y + h], [x + r, y + h], [x, y + h - r], [x, y + r]];
/** A flat strip hanging straight down from `at` (top middle). from..to are frames; moved slides the film up by that many frames.
 *  picture(g, j) draws frame j in a box 84 by 61 around 0,0. lit(j) is 0 to 1. */
export function strip(g, look, { at = [0, 0], from = 0, to = 6, moved = 0, picture, lit, sound = true, numbers = true, color = look.film, alpha: a } = {}) {
  return g.with({ at, alpha: a }, () => { const f = STRIP.frame, y0 = from * f, y1 = to * f;
    g.with({ clip: [[-W2 - 2, y0], [W2 + 2, y0], [W2 + 2, y1], [-W2 - 2, y1]] }, () => {
      for (let j = Math.floor(from + moved); j <= Math.ceil(to + moved); j++) { const y = (j - moved + 0.5) * f; if (y + f < y0 || y - f > y1) continue;
        const holes = []; for (const k of [-28.5, -9.5, 9.5, 28.5]) for (const s of [-1, 1]) holes.push(HOLE(s * HX, k));
        g.with({ at: [0, y] }, () => { g.poly([[[-W2, -f / 2 - 0.4], [W2, -f / 2 - 0.4], [W2, f / 2 + 0.4], [-W2, f / 2 + 0.4]], ...holes], { fill: color, rule: "evenodd" }); if (g.px < 1.6) g.poly(holes, { stroke: look.edge, width: 0.8, alpha: 0.7 }); content(g, look, j, { picture, lit: lit?.(j) ?? 1, sound, number: numbers ? j : null }); });
      }
      g.line([[[-W2, y0], [-W2, y1]], [[W2, y0], [W2, y1]]], { stroke: look.edge, width: 1.4 }).line([[-W2 + 1.6, y0], [-W2 + 1.6, y1]], { stroke: shade(color, 0.5), width: 1, alpha: 0.7 });
    }); });
}
/** A path for film through space. The film keeps its width along y. pts are [x, z]; the side you can print on is to the left of travel...
 *  returns { length, at(s) } where at gives p, t (along the film) and n (out of its printed face). */
export function path(pts, y = 0) {
  const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + dist(pts[i - 1], pts[i]));
  const point = (s) => { s = clamp(s, 0, L.at(-1)); let a = 0, b = L.length - 1; while (b - a > 1) { const m = (a + b) >> 1; L[m] <= s ? (a = m) : (b = m); } return P(pts[a], pts[b], (s - L[a]) / (L[b] - L[a] || 1)); };
  return { length: L.at(-1), y, at: (s, dy = 0) => { const q = point(s), d = unit(sub(point(s + 6), point(s - 6))); return { p: [q[0], y + dy, q[1]], t: [d[0], 0, d[1]], n: [-d[1], 0, d[0]] }; }, near: (x, z) => { let best = 0, m = 1e9; for (let s = 0; s < L.at(-1); s += 4) { const d = dist(point(s), [x, z]); if (d < m) { m = d; best = s; } } return best; } };
}
/** Film along a path. moved slides it toward the start by that many frames. picture(g, j, slot): j is the frame number on the film, slot is
 *  where it sits along the path. lit(slot) 0 to 1. see: [x0,y0,x1,y1] on the page, to skip what is out of view. */
export function ribbon(w, look, way, { from = 0, to = way.length, moved = 0, picture, lit, shift = 0, sound = true, color = look.film, layer = 0, see, alpha: a = 1 } = {}) {
  const f = STRIP.frame, g = w.g, v = see ?? g.env.view, Y = [0, 1, 0];
  for (let j = Math.floor(from / f + moved); j * f - moved * f < to; j++) {
    const s0 = (j - moved) * f, a0 = Math.max(s0, from), a1 = Math.min(s0 + f, to); if (a1 - a0 < 0.5) continue;
    const c = way.at((a0 + a1) / 2, shift), q = w.p(c.p); if (q[0] < v[0] - 86 || q[0] > v[2] + 86 || q[1] < v[1] - 86 || q[1] > v[3] + 86) continue;
    w.paint(c.p, () => {
      const cut = [0, 1, 2, 3, 4].map((i) => clamp(s0 + i * STRIP.hole, a0, a1)), K = cut.map((s) => way.at(s, shift)), at = (k, x) => w.p(add3(k.p, Y, x)), L = [], R = [], front = K[2].n[0] * w.eye[0] + K[2].n[2] * w.eye[2] > 0;
      for (let i = 0; i < 4; i++) { if (cut[i + 1] - cut[i] < 0.3) continue; const A = K[i], B = K[i + 1], n = A.n, up = n[0] * w.eye[0] + n[2] * w.eye[2] > 0 ? n : n.map((x) => -x), tone = w.tone(up, color, 0.18);
        const q4 = [at(A, -W2), at(A, W2), at(B, W2), at(B, -W2)], whole = cut[i + 1] - cut[i] > STRIP.hole - 0.5, M = way.at((cut[i] + cut[i + 1]) / 2, shift), holes = whole ? [-1, 1].map((sd) => HOLE(sd * HX, 0).map(([x, y]) => w.p(add3(add3(M.p, Y, x), M.t, y)))) : [];
        g.poly([q4, ...holes], { fill: tone, stroke: tone, width: 1, rule: "evenodd", alpha: a }); if (holes.length && g.px < 1.6) g.poly(holes, { stroke: look.edge, width: 0.8, alpha: 0.7 * a });
        L.push(at(A, -W2), at(B, -W2)); R.push(at(A, W2), at(B, W2)); }
      // the picture is laid on flat, or in two or four pieces where the film bends
      const e0 = way.at(s0, shift).t, e1 = way.at(s0 + f, shift).t, bend = 1 - (e0[0] * e1[0] + e0[2] * e1[2]), n = bend < 0.0008 ? 1 : bend < 0.012 ? 2 : 4, whole = a1 - a0 > f * 0.99;
      for (let i = 0; i < n; i++) {
        const b0 = s0 + (i * f) / n, b1 = b0 + f / n, c0 = Math.max(b0, a0), c1 = Math.min(b1, a1); if (c1 - c0 < 0.2) continue;
        const A = way.at(b0, shift).p, B = way.at(b1, shift).p, mid = add3(A, add3(B, A, -1), 0.5), d = add3(B, A, -1).map((x) => (x * n) / f), o = w.p(mid), u = w.p(add3(mid, Y)), t = w.p(add3(mid, d)), M = [u[0] - o[0], u[1] - o[1], t[0] - o[0], t[1] - o[1]], area = Math.abs(M[0] * M[3] - M[1] * M[2]); if (area < 0.03 || a < 0.005) continue;
        const c2 = g.ctx, px = g.px, y0 = b0 - s0 - f / 2; c2.save(); c2.globalAlpha *= a; c2.transform(...M, o[0], o[1]); c2.translate(0, -y0 - f / n / 2);
        if (n > 1 || !whole) { c2.beginPath(); c2.rect(-W2 - 1, c0 - s0 - f / 2 - (c0 > a0 ? 0.35 : 0), STRIP.wide + 2, c1 - c0 + (c0 > a0 ? 0.35 : 0) + (c1 < a1 ? 0.35 : 0)); c2.clip(); }
        g.px = px / Math.sqrt(area); const slot = Math.floor(s0 / f + 0.5); content(g, look, j, { picture: picture && ((gg) => picture(gg, j, slot)), lit: (lit?.(slot, s0 / f) ?? 1) * (front ? 1 : 0.86), sound, number: mod(j, 1000) }); c2.restore(); g.px = px;
      }
      g.line([L, R], { stroke: look.edge, width: 1.3, alpha: a, cap: "butt" });
    }, { layer });
  }
  return w;
}
/** A film reel standing on edge, its axle along y. r is the rim, pack the radius of the film still on it, angle in radians, gap the space between the sides. */
export function reel(w, look, { r = 230, pack = 160, angle = 0, gap = 76, color = look.iron, holes = 5, layer = 0, back = true, front = true, ...o } = {}) {
  const R = rig(w, { layer, ...o }), hr = r * 0.235, hc = r * 0.61, spin = (l) => l.map(([x, y]) => [x * Math.cos(-angle) - y * Math.sin(-angle), x * Math.sin(-angle) + y * Math.cos(-angle)]);
  const rim = arc([0, 0], r, 0, TAU * 0.9999, 96).slice(0, -1), slots = range(holes, (i) => { const a = (i / holes) * TAU; return spin(range(30, (k) => polar(hr, (k / 30) * TAU, polar(hc, a)))); }), key = spin([[-9, -11], [9, -11], [9, 11], [-9, 11]]);
  const side = (y, l) => { R.extrude({ at: [0, y, 0], axis: "y", shape: rim, holes: [...slots, key], h: 5, color, smooth: true, layer: layer + l, gloss: 0.2 });
    R.decal([0, y - 0.3, 0], [1, 0, 0], [0, 0, -1], (g) => { g.poly([rim, ...slots, key], { fill: g.linear([-r * 0.75, -r * 0.75], [r * 0.7, r * 0.8], [[0, alpha(shade(color, 0.75), 0.42)], [0.34, alpha(shade(color, 0.75), 0.05)], [0.5, alpha(shade(color, 0.75), 0.2)], [0.6, alpha(look.edge, 0.02)], [1, alpha(look.edge, 0.42)]]), rule: "evenodd" }); for (const q of [r * 0.955, r * 0.925]) g.circle([0, 0], q, { stroke: shade(color, -0.4), width: 0.9, alpha: 0.7 }); g.circle([0, 0], r * 0.975, { stroke: shade(color, 0.6), width: 1, alpha: 0.6 }); for (const s of slots) g.line([...s, s[0]].map((q) => [q[0] * 1.0, q[1]]), { stroke: shade(color, 0.5), width: 0.9, alpha: 0.5 });
      g.poly([range(48, (i) => polar(r * 0.2, (i / 48) * TAU)), key], { fill: look.brass, stroke: look.edge, width: 1.1, rule: "evenodd" }).circle([0, 0], r * 0.165, { stroke: shade(look.brass, -0.45), width: 0.9 }); for (let i = 0; i < holes; i++) { const a = ((i + 0.5) / holes) * TAU - angle, q = polar(r * 0.8, a), b = polar(r * 0.34, a); for (const z of [q, b]) g.circle(z, r * 0.02, { fill: shade(color, 0.3), stroke: look.edge, width: 0.9 }); } }, { layer: layer + l + 0.1 }); };
  if (back) side(gap, 0);
  R.cylinder({ at: [0, -gap + 6, 0], axis: "y", r: pack, h: gap * 2 - 8, color: shade(look.film, -0.12), layer: layer + 1, n: 80 });
  R.decal([0, -gap + 5.4, 0], [1, 0, 0], [0, 0, -1], (g) => { for (let i = 1; i < 26; i++) { const q = lerp(r * 0.21, pack, i / 26); g.circle([0, 0], q, { stroke: i % 3 ? look.edge : shade(look.film, 0.4), width: i % 5 ? 0.8 : 1.3, alpha: 0.2 + 0.3 * hash(i, 4) }); } }, { layer: layer + 1.1 });
  if (front) side(-gap - 5, 3);
  return w;
}

// ================================================================ 2. THE SHOT
/** Distances of the scenery from the lens, in the units people are drawn in (she is 140 tall). The ground is 95 below the lens. */
export const DEPTH = { sky: 1300, moon: 1200, town: 1050, train: 800, post: 600, she: 450, rain: 400 }, GROUND = 95, LENS = 110, STEP = 12;
const near = (a, b, gap, f) => { const out = []; for (let i = Math.floor(a / gap); i <= Math.ceil(b / gap); i++) out.push(f(i)); return out; };
/** The scenery, back to front. Each paints itself at full size: x across, y down, 0,0 on the line through the lens. o.span is [left, right] to fill, o.along how far she has walked. */
export const SET = {
  sky(g, look, { span = [-520, 520] }) { const h = GROUND + 6, t = -380; g.rect(span[0], t, span[1] - span[0], h - t, { fill: g.linear([0, t], [0, h], [[0, shade(look.night, -0.42)], [0.55, look.night], [0.86, mix(look.night, look.light, 0.4)], [1, mix(look.coat, look.light, 0.55)]]) }); for (let i = 0; i < 34; i++) { const x = lerp(span[0], span[1], hash(i, 11)), y = t + 330 * hash(i, 12) ** 1.4; if (g.px < 9) g.circle([x, y], 1.6 + 2.4 * hash(i, 13), { fill: look.plaster, alpha: 0.35 + 0.5 * hash(i, 14) }); } },
  moon(g, look, { at = [205, -158], r = 74 }) { g.glow(at, r * 3.2, look.light, 0.42).circle(at, r, { fill: g.radial(at, r, [[0, shade(look.light, 0.75)], [0.8, shade(look.light, 0.5)], [1, look.light]], add(at, [-r * 0.3, -r * 0.3])) }); for (const [x, y, q] of [[0.3, 0.12, 0.2], [-0.2, 0.42, 0.13], [-0.36, -0.2, 0.17], [0.28, -0.42, 0.1]]) g.circle(add(at, [x * r, y * r]), q * r, { fill: look.film, alpha: 0.2 }); },
  town(g, look, { span = [-420, 420], along = 0 }) {
    const a = span[0], b = span[1], hill = range(61, (i) => { const x = lerp(a, b, i / 60), u = ((x + along) * TAU) / 2304; return [x, GROUND - 72 - 34 * Math.sin(u * 3 + 1) - 20 * Math.sin(u * 7) - 9 * Math.sin(u * 17 + 2)]; });
    g.poly([...hill, [b, GROUND + 4], [a, GROUND + 4]], { fill: mix(look.night, look.velvet, 0.42) });
    const homes = [], lit = []; near(a + along, b + along, 96, (i) => { const n = mod(i, 24), x = i * 96 - along + hash(n, 1) * 18, wide = 62 + hash(n, 2) * 40, h = 38 + hash(n, 3) * 62, y = GROUND + 4, pitch = 16 + hash(n, 4) * 24; homes.push(n % 6 === 4 ? [[x, y], [x, y - h - 34], [x + 13, y - h - 96], [x + 26, y - h - 34], [x + 26, y]] : [[x, y], [x, y - h], [x + wide / 2, y - h - pitch], [x + wide, y - h], [x + wide, y]]);
      for (let k = 0; k < 6; k++) if (hash(n * 7 + k, 5) > 0.52 && n % 6 !== 4) { const u = x + 11 + (k % 3) * ((wide - 22) / 3), v = y - 22 - (k > 2 ? 25 : 0); if (v > y - h) lit.push([[u, v - 9], [u + 9, v - 9], [u + 9, v + 4], [u, v + 4]]); } });
    g.poly(homes, { fill: mix(look.night, look.edge, 0.62) }); if (lit.length) g.poly(lit, { fill: look.light });
  },
  /** at is where its back end stands: the train runs left from there, `cars` long, 236 to a car. */
  train(g, look, { span = [-320, 320], at = 260, cars = 14 }) {
    const base = GROUND - 28, h = 66, len = 236, a = Math.max(span[0] - 20, at - cars * len + 10); g.rect(span[0], base, span[1] - span[0], 5, { fill: shade(look.iron, -0.5) }); if (at < span[0] || at - cars * len > span[1]) return;
    for (let i = 0; at - i * len > a; i++) { const x1 = at - i * len - 4, x0 = x1 - len + 8; g.rect(x0, base - h, len - 8, h - 9, { r: [15, 15, 3, 3], fill: g.linear([0, base - h], [0, base], [[0, shade(look.velvet, 0.25)], [0.3, look.velvet], [1, shade(look.velvet, -0.35)]]) }); g.rect(x0 - 8, base - 17, len, 4, { fill: look.edge }).rect(x0, base - 23, len - 8, 3, { fill: look.brass });
      const win = [], wheel = []; for (let k = 0; k < 6; k++) win.push(box(x0 + 14 + k * 35, base - h + 15, 25, 22, 3)); g.poly(win, { fill: look.light }); for (const k of [30, 56, len - 66, len - 40]) wheel.push(range(14, (q) => polar(9, (q / 14) * TAU, [x0 + k, base - 8]))); g.poly(wheel, { fill: shade(look.iron, -0.45) }); }
    g.glow([at - 2, base - 26], 60, look.coat, 0.8).circle([at - 7, base - 26], 5, { fill: shade(look.coat, 0.35) });
  },
  post(g, look, { span = [-240, 240], along = 0, light = 1 }) { near(span[0] + along - 60, span[1] + along, 288, (i) => { const x = i * 288 - along - 118, c = shade(look.iron, -0.55); if (x < span[0] - 60 || x > span[1] + 60) return; g.poly([[x - 9, GROUND], [x - 4, GROUND - 26], [x - 3, GROUND - 212], [x + 3, GROUND - 212], [x + 4, GROUND - 26], [x + 9, GROUND]], { fill: c }).poly([[x - 9, GROUND - 212], [x + 9, GROUND - 212], [x + 14, GROUND - 244], [x - 14, GROUND - 244]], { fill: mix(look.night, look.light, light) }).poly([[x - 18, GROUND - 244], [x + 18, GROUND - 244], [x, GROUND - 260]], { fill: c }); g.glow([x, GROUND - 228], 128, look.light, 0.62 * light); }); },
  she(g, look, { phase = 0, stand = 0, x = 0, turn = 1 }) { person(g, look, { at: [x, GROUND], h: 140, phase, stand, turn }); },
  rain(g, look, { span = [-170, 170], frame = 0 }) { const w = span[1] - span[0]; g.line(range(46, (i) => { const x = span[0] + w * hash(i + frame * 53, 21), y = -125 + 235 * hash(i + frame * 53, 22), l = 13 + 12 * hash(i, 23); return [[x, y], [x - l * 0.16, y + l]]; }), { stroke: look.plaster, width: 0.8, alpha: 0.34 }); },
};
/** One picture of the shot, 84 by 61 around 0,0, seen through a real pinhole: near things shift and grow more than far ones.
 *  frame: which still it is. She walks and the camera keeps up. cam: { in, side, up (all in her units), lens (110), roll (degrees), pan (degrees) }.
 *  show: a list of layer names. train: where its back end is, cars: how many. stand: 1 when she has stopped. steps: frames walked, if not the same as frame. */
export function shot(g, look, { frame = 0, cam = {}, show = ["sky", "moon", "town", "post", "she", "rain"], train = 260, cars = 14, stand = 0, steps = frame, turn = 1, x = 0 } = {}) {
  const { in: go = 0, side = 0, up = 0, lens = LENS, roll = 0, pan = 0 } = cam, along = steps * STEP * turn, slide = Math.tan(rad(pan)) * lens;
  return g.with({ rot: rad(roll) }, () => {
    const layer = (name, d, o, sx = side) => { const k = lens / (d - go); if (d - go < 45) return; const half = (roll ? 58 : 44) / k, c = sx + slide / k; g.with({ scale: k, at: [-c * k, up * k] }, () => SET[name](g, look, { span: [c - half, c + half], ...o })); };
    const has = (n) => show.includes(n), far = lens / (DEPTH.town - go), top = (GROUND + up) * far;
    if (has("sky")) { const k = Math.max(lens / (DEPTH.sky - go), 0.0846); g.with({ scale: k, at: [0, up * k] }, () => SET.sky(g, look, { span: [-700, 700] })); }
    if (has("moon")) layer("moon", DEPTH.moon, {}, side);
    if (has("town")) layer("town", DEPTH.town, { along });
    if (has("ground") || has("town")) { // the platform, with boards that run away from the lens
      g.rect(-62, top, 124, 90, { fill: g.linear([0, top], [0, 32], [[0, mix(look.night, look.velvet, 0.5)], [0.25, shade(mix(look.night, look.velvet, 0.4), -0.3)], [1, shade(look.night, -0.52)]]) });
      if (g.px < 0.75) { const at = (X, d) => [((X - along - side) * lens) / d - slide, ((GROUND + up) * lens) / d], c = side + along + (slide * 330) / lens; g.line(near(c - 420, c + 420, 48, (i) => [at(i * 48, 1050 - go), at(i * 48, 200)]), { stroke: look.edge, width: 0.8, alpha: 0.42 }); }
    }
    if (has("train")) layer("train", DEPTH.train, { at: train, cars });
    if (has("post")) layer("post", DEPTH.post, { along });
    if (has("she")) layer("she", DEPTH.she, { phase: steps / 8, stand, turn, x });
    if (has("rain") && g.px < 0.6) layer("rain", DEPTH.rain, { frame });
  });
}

// ================================================================ 3. PEOPLE
/** Someone in a long coat, seen from the side, feet at `at`, h tall without the umbrella. phase is the step (0 to 1 is two steps), stand 1 is standing still.
 *  turn 1 faces right, -1 left. all: one color for a silhouette. hat: "none" or "hat". umbrella and scarf can be switched off. */
export function person(g, look, { at = [0, 0], h = 140, phase = 0.12, stand = 0, turn = 1, coat = look.coat, hair = look.edge, legs = shade(look.night, -0.45), umbrella = true, canopy = look.plaster, scarf = true, hat = "none", hem = 26, all, alpha: a } = {}) {
  const k = h / 100, move = 1 - clamp(stand), bob = -1.1 * Math.cos(phase * TAU * 2) * move, hip = [0, -50 + bob], c = (x) => all ?? x, line = all ? undefined : look.edge, wo = g.px / k < 0.5 ? 1 : 0.7, skin = c(mix(look.plaster, look.film, 0.35));
  const leg = (p, still) => { p = mod(p, 1); const x = p < 0.5 ? lerp(17, -17, p * 2) : lerp(-17, 17, smooth(p * 2 - 1)), y = p < 0.5 ? 0 : -8.5 * Math.sin((p * 2 - 1) * Math.PI), f = [lerp(still, x, move), lerp(0, y, move) - 5], d = dist(hip, f), m = P(hip, f, 0.5), s = Math.sqrt(Math.max(0, Math.max(23.2, d / 2) ** 2 - (d / 2) ** 2)), u = unit(sub(f, hip)); return { f, knee: add(m, [u[1], -u[0]], s), tip: p < 0.5 ? 0 : lerp(0.5, -0.3, p * 2 - 1) * move }; };
  const A = leg(phase, 2.5), B = leg(phase + 0.5, -3.5);
  const drawLeg = (l, tone) => { g.line([hip, l.knee, l.f], { stroke: c(tone), thick: 5.8 }); g.with({ at: l.f, rot: l.tip }, () => g.poly(through([[-3.1, -4], [2.4, -4], [3.4, 0.4], [8, 2.6], [8.2, 5], [-3.2, 5]], 5, true), { fill: c(shade(tone, -0.35)) })); };
  return g.with({ at, scale: [k * turn, k], alpha: a }, () => {
    drawLeg(B, shade(legs, -0.25)); drawLeg(A, legs);
    const swing = Math.sin(phase * TAU) * move, fx = Math.max(A.knee[0], B.knee[0], 4) * 0.62 + 8.5, bx = Math.min(A.f[0], B.f[0], -4) * 0.42 - 8, y0 = bob;
    const arm = (s, tone) => { const l = through([[-1, -79 + y0], [s * 0.35 - 1.6, -65 + y0], [s + 1.4, -51 + y0]], 6); g.circle([s + 1.9, -48.4 + y0], 2.7, { fill: skin, stroke: line, width: wo * 0.8 }).line(l, { stroke: all ?? look.edge, thick: 7.4 }).line(l, { stroke: c(tone), thick: 6.2 }); };
    if (!umbrella) arm(-swing * 13 + 1.5, shade(coat, -0.42));
    const body = through([[-3, -85 + y0], [4, -84.5 + y0], [8, -73 + y0], [6.6, -61 + y0], [fx * lerp(1, 0.86, (hem - 61) / -35), lerp(-61, -hem, 0.6)], [fx * lerp(1, 0.75, clamp((hem - 26) / 25)), -hem], [lerp(bx, fx, 0.5), -hem + 2.4], [bx, -hem + 0.6], [bx * 0.9, lerp(-60, -hem, 0.53)], [-6.6, -60 + y0], [-8.6, -74 + y0]], 7, true);
    g.poly(body, { fill: all ?? g.linear([-10, 0], [11, 0], [[0, shade(coat, -0.34)], [0.42, coat], [1, shade(coat, 0.14)]]), stroke: line, width: wo });
    if (!all && g.px < 1.4 / 1) { g.line([[[5.4, -76 + y0], [4.6, -61 + y0], [fx * 0.62, -hem + 1.4]], [[-3.5, -57 + y0], [bx * 0.35, -hem + 2]]], { stroke: shade(coat, -0.55), width: 0.9, alpha: 0.8 }); g.line([[-6.9, -61 + y0], [6.7, -61.5 + y0]], { stroke: shade(coat, -0.5), thick: 2.2, cap: "butt" }); }
    // neck, head, hair
    g.line([[0.6, -84 + y0], [1.6, -90 + y0]], { stroke: skin, thick: 4.6, cap: "butt" });
    const H = [2.4, -93.6 + y0]; g.ellipse(H, 5.1, 6.2, { fill: skin, stroke: line, width: wo * 0.8 }, 0.12); if (!all) g.poly([[H[0] + 4.5, H[1] - 0.8], [H[0] + 6.2, H[1] + 1.1], [H[0] + 4.6, H[1] + 1.8]], { fill: skin });
    if (hat === "hat") { g.poly(through([[H[0] - 5.4, H[1] - 2.6], [H[0] - 5, H[1] - 9], [H[0] + 0.4, H[1] - 8], [H[0] + 5, H[1] - 8.6], [H[0] + 5.4, H[1] - 2.6]], 5), { fill: c(hair), stroke: line, width: wo }).ellipse([H[0] + 0.4, H[1] - 2.6], 10, 1.8, { fill: c(hair), stroke: line, width: wo }, 0.05); g.poly(through([[H[0] - 5, H[1] - 2], [H[0] - 1.4, H[1] - 2], [H[0] - 2.2, H[1] + 3.4], [H[0] - 4.6, H[1] + 3]], 5, true), { fill: c(hair) }); }
    else g.poly(through([[H[0] + 4.4, H[1] - 3.6], [H[0] + 1.6, H[1] - 7], [H[0] - 3.8, H[1] - 6.4], [H[0] - 6.8, H[1] - 1], [H[0] - 7.6 - swing * 0.8, H[1] + 6.4], [H[0] - 1.6, H[1] + 5.4], [H[0] - 0.4, H[1] - 0.6]], 6, true), { fill: c(hair) });
    if (scarf) { const w = phase * TAU, y = -83.6 + y0, tail = range(9, (i) => [-3 - i * 2.7 * lerp(0.35, 1, move), y + 1 + i * i * lerp(0.42, 0.12, move) + Math.sin(w - i * 0.8) * i * 0.34 * move]); g.line(tail, { stroke: all ?? look.edge, thick: 4.6 + (all ? 0 : 1.2), cap: "butt" }).line(tail, { stroke: c(shade(look.brass, 0.12)), thick: 4.4, cap: "butt" }).line([[-3.4, y + 0.6], [5.6, y - 0.4]], { stroke: c(look.brass), thick: 5 }); }
    if (!umbrella) arm(swing * 13, shade(coat, 0.04));
    if (!scarf && !all) g.poly([[-3.6, -86.5 + y0], [4.8, -86 + y0], [6.6, -78 + y0], [1.4, -82 + y0], [-4.6, -82.4 + y0]], { fill: shade(coat, -0.3), stroke: look.edge, width: wo });
    if (umbrella) {
      const hand = [12.6, -69 + y0], top = [8.6, -121 + y0], tilt = -0.09, dome = range(25, (i) => { const t = (i / 24) * Math.PI; return [-Math.cos(t) * 31, -(Math.sin(t) ** 0.82) * 16.5]; }), lip = []; for (let s = 4; s >= 0; s--) for (let q = 0; q < 6; q++) { const x = lerp(-31 + (s + 1) * 12.4, -31 + s * 12.4, q / 6); lip.push([x, -Math.sin((q / 6) * Math.PI) * 2.8]); }
      g.line([hand, top], { stroke: c(shade(look.wood, -0.2)), thick: 1.5 }).line(through([hand, add(hand, [0.4, 6]), add(hand, [3, 8.4]), add(hand, [5, 6])], 5), { stroke: c(look.wood), thick: 1.8 });
      g.with({ at: [top[0], top[1] + 14], rot: tilt }, () => { g.line([[0, -15], [0, -21]], { stroke: c(shade(look.wood, -0.2)), thick: 1.4 }).poly([...dome, ...lip], { fill: all ?? g.linear([-31, 0], [31, 0], [[0, shade(canopy, -0.36)], [0.45, canopy], [0.75, shade(canopy, 0.3)], [1, shade(canopy, -0.12)]]), stroke: line, width: wo }); if (!all) g.line([-18.6, -6.2, 6.2, 18.6].map((x) => range(9, (i) => [x * Math.sin((i / 8) * (Math.PI / 2)), lerp(-16.5, 0, 1 - Math.cos((i / 8) * (Math.PI / 2)))])), { stroke: shade(canopy, -0.5), width: 0.8, alpha: 0.75 }); });
      g.line(through([[1.6, -79 + y0], [8.4, -70.5 + y0], hand], 6), { stroke: all ?? look.edge, thick: 7.4 }).line(through([[1.6, -79 + y0], [8.4, -70.5 + y0], hand], 6), { stroke: c(shade(coat, 0.06)), thick: 6.2 }).circle(hand, 2.7, { fill: skin, stroke: line, width: wo * 0.8 });
    }
  });
}

// A plaster head in flat planes, like the casts used to teach lighting. Each row runs from the middle of the face around to the middle of the back:
// [forward, out, up], chin at 0, crown at 1. The other half is its mirror.
const PLANES = [
  [[0.1, 0, 0.978], [0.1, 0.045, 0.977], [0.085, 0.09, 0.974], [0.045, 0.13, 0.97], [0, 0.15, 0.968], [-0.06, 0.155, 0.966], [-0.13, 0.14, 0.962], [-0.2, 0.085, 0.958], [-0.225, 0, 0.956]],
  [[0.228, 0, 0.938], [0.224, 0.06, 0.936], [0.2, 0.125, 0.933], [0.145, 0.18, 0.93], [0.07, 0.216, 0.927], [-0.03, 0.23, 0.924], [-0.145, 0.216, 0.92], [-0.27, 0.136, 0.916], [-0.315, 0, 0.914]],
  [[0.325, 0, 0.872], [0.32, 0.07, 0.87], [0.295, 0.145, 0.866], [0.235, 0.21, 0.86], [0.125, 0.262, 0.855], [0, 0.285, 0.85], [-0.15, 0.275, 0.848], [-0.31, 0.175, 0.845], [-0.375, 0, 0.845]],
  [[0.392, 0, 0.71], [0.388, 0.075, 0.71], [0.36, 0.158, 0.706], [0.3, 0.238, 0.7], [0.17, 0.3, 0.695], [0, 0.332, 0.69], [-0.17, 0.324, 0.69], [-0.37, 0.205, 0.69], [-0.45, 0, 0.69]],
  [[0.412, 0, 0.572], [0.428, 0.048, 0.574], [0.418, 0.128, 0.592], [0.358, 0.21, 0.58], [0.215, 0.292, 0.56], [0.02, 0.335, 0.55], [-0.16, 0.336, 0.55], [-0.385, 0.215, 0.545], [-0.472, 0, 0.545]],
  [[0.386, 0, 0.516], [0.352, 0.042, 0.524], [0.352, 0.12, 0.54], [0.318, 0.198, 0.53], [0.214, 0.288, 0.512], [0.03, 0.33, 0.5], [-0.15, 0.332, 0.5], [-0.375, 0.215, 0.482], [-0.46, 0, 0.482]],
  [[0.408, 0, 0.476], [0.334, 0.05, 0.483], [0.378, 0.118, 0.488], [0.328, 0.186, 0.482], [0.222, 0.286, 0.46], [0.035, 0.328, 0.455], [-0.14, 0.328, 0.455], [-0.36, 0.21, 0.44], [-0.445, 0, 0.44]],
  [[0.446, 0, 0.432], [0.348, 0.052, 0.446], [0.35, 0.12, 0.446], [0.322, 0.2, 0.448], [0.234, 0.286, 0.41], [0.04, 0.324, 0.412], [-0.13, 0.32, 0.412], [-0.342, 0.2, 0.395], [-0.422, 0, 0.395]],
  [[0.498, 0, 0.372], [0.392, 0.05, 0.378], [0.36, 0.118, 0.382], [0.33, 0.198, 0.392], [0.226, 0.276, 0.36], [0.038, 0.316, 0.365], [-0.12, 0.306, 0.365], [-0.312, 0.185, 0.345], [-0.386, 0, 0.345]],
  [[0.53, 0, 0.334], [0.43, 0.054, 0.326], [0.364, 0.096, 0.325], [0.315, 0.182, 0.325], [0.208, 0.258, 0.305], [0.03, 0.306, 0.315], [-0.11, 0.292, 0.32], [-0.284, 0.17, 0.3], [-0.348, 0, 0.3]],
  [[0.42, 0, 0.294], [0.398, 0.044, 0.294], [0.358, 0.088, 0.288], [0.298, 0.168, 0.27], [0.19, 0.242, 0.252], [0.02, 0.294, 0.265], [-0.1, 0.276, 0.28], [-0.26, 0.156, 0.262], [-0.312, 0, 0.262]],
  [[0.432, 0, 0.246], [0.426, 0.03, 0.252], [0.354, 0.09, 0.224], [0.284, 0.158, 0.216], [0.172, 0.23, 0.206], [0.01, 0.282, 0.226], [-0.1, 0.262, 0.248], [-0.246, 0.146, 0.232], [-0.288, 0, 0.232]],
  [[0.402, 0, 0.22], [0.4, 0.034, 0.219], [0.346, 0.084, 0.217], [0.278, 0.152, 0.186], [0.162, 0.222, 0.178], [0, 0.272, 0.198], [-0.1, 0.25, 0.22], [-0.236, 0.138, 0.208], [-0.272, 0, 0.208]],
  [[0.418, 0, 0.186], [0.412, 0.034, 0.187], [0.342, 0.078, 0.19], [0.272, 0.146, 0.158], [0.15, 0.214, 0.152], [-0.01, 0.262, 0.172], [-0.1, 0.238, 0.196], [-0.228, 0.132, 0.186], [-0.26, 0, 0.186]],
  [[0.368, 0, 0.15], [0.364, 0.04, 0.15], [0.334, 0.082, 0.146], [0.264, 0.138, 0.124], [0.138, 0.204, 0.122], [-0.02, 0.25, 0.146], [-0.105, 0.224, 0.172], [-0.222, 0.126, 0.164], [-0.25, 0, 0.164]],
  [[0.398, 0, 0.082], [0.392, 0.046, 0.08], [0.35, 0.084, 0.076], [0.262, 0.128, 0.078], [0.126, 0.192, 0.094], [-0.03, 0.236, 0.12], [-0.11, 0.208, 0.146], [-0.218, 0.12, 0.14], [-0.245, 0, 0.14]],
  [[0.352, 0, 0.006], [0.346, 0.044, 0.006], [0.302, 0.078, 0.014], [0.222, 0.114, 0.032], [0.1, 0.17, 0.058], [-0.035, 0.212, 0.088], [-0.115, 0.192, 0.112], [-0.216, 0.114, 0.108], [-0.242, 0, 0.108]],
  [[0.132, 0, -0.04], [0.128, 0.036, -0.04], [0.116, 0.074, -0.036], [0.088, 0.112, -0.026], [0.042, 0.146, -0.01], [-0.045, 0.172, 0.012], [-0.13, 0.162, 0.03], [-0.214, 0.1, 0.03], [-0.244, 0, 0.03]],
  [[0.112, 0, -0.2], [0.108, 0.038, -0.2], [0.096, 0.08, -0.2], [0.07, 0.122, -0.2], [0.02, 0.156, -0.2], [-0.06, 0.176, -0.2], [-0.15, 0.164, -0.2], [-0.236, 0.102, -0.2], [-0.266, 0, -0.2]],
  [[0.17, 0, -0.32], [0.166, 0.06, -0.32], [0.15, 0.124, -0.32], [0.112, 0.19, -0.32], [0.04, 0.244, -0.32], [-0.06, 0.27, -0.32], [-0.17, 0.246, -0.32], [-0.27, 0.15, -0.32], [-0.304, 0, -0.32]],
];
const EAR = [[[0.02, 0.33, 0.5], [-0.02, 0.362, 0.53], [-0.075, 0.386, 0.52], [-0.1, 0.392, 0.465], [-0.07, 0.372, 0.4], [-0.02, 0.342, 0.35], [0.012, 0.322, 0.35], [0.02, 0.33, 0.42]], [[0.004, 0.345, 0.49], [-0.03, 0.366, 0.508], [-0.066, 0.38, 0.498], [-0.078, 0.383, 0.462], [-0.056, 0.369, 0.415], [-0.02, 0.35, 0.385]]];
const cross3 = (u, v) => unit3([u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]), sub3 = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const HEAD = (() => { const q = [], push = (p, s, o = {}) => { const m = p.map(([x, y, z]) => [x, y * s, z]), l = s > 0 ? m : m.reverse(), n = l.length > 3 ? cross3(sub3(l[2], l[0]), sub3(l[3], l[1])) : cross3(sub3(l[1], l[0]), sub3(l[2], l[0])); q.push({ p: l, n, ...o }); };
  for (const s of [1, -1]) { for (let i = 0; i < PLANES.length - 1; i++) for (let k = 0; k < 8; k++) { const [a, b] = [PLANES[i], PLANES[i + 1]]; push([b[k], b[k + 1], a[k + 1], a[k]], s, i === 6 && k === 1 ? { eye: s } : {}); } for (let k = 0; k < 8; k++) push([PLANES[0][k], PLANES[0][k + 1], [-0.05, 0, 1]], s); push([...EAR[0]].reverse(), s, { ear: 1 }); push([...EAR[1]].reverse(), s, { ear: 2 }); }
  return q; })();
const rgb = (c) => { const m = c.startsWith("#") ? [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16)) : c.match(/[\d.]+/g).slice(0, 3).map(Number); return m.map((v) => (v / 255) ** 2.2); };
const hexOf = (c) => "#" + c.match(/\d+/g).slice(0, 3).map((v) => (+v).toString(16).padStart(2, "0")).join("");
const EYE = [[0.342, 0.058, 0.47], [0.36, 0.084, 0.49], [0.379, 0.118, 0.497], [0.352, 0.158, 0.488], [0.328, 0.186, 0.468], [0.352, 0.152, 0.455], [0.364, 0.118, 0.451], [0.35, 0.084, 0.457]];
/** A plaster head and neck in flat planes. `at` is the middle of the head on the page, size its height from chin to crown. yaw 0 looks at the reader, 90 looks right, -90 left. pitch nods it (degrees, up is positive).
 *  lamps: [{ yaw, pitch, color, power }] say where each light stands as the reader sees it: yaw 0 is beside the reader, 90 right of the head, 180 behind it. pitch is its height in degrees.
 *  fill is the light that is everywhere (0 to 1). Every plane is lit by the angle it makes with each lamp, so moving a lamp really moves the light. hair paints a cap of hair in that color. eyes: how far the lids are open, 0 to 1. gaze: [right, up] moves where they look, -1 to 1. */
export function head(g, look, { at = [0, 0], size = 230, yaw = 25, pitch = 0, lamps = [{ yaw: -45, pitch: 40 }], fill = 0.2, fillColor = look.night, color = look.plaster, hair, eyes = 0.8, gaze = [0, 0], lines = 0.22, alpha: a } = {}) {
  const Y = rad(yaw), X = rad(pitch), cy = Math.cos(Y), sy = Math.sin(Y), cp = Math.cos(X), sp = Math.sin(X); // to the page: right, up, toward the reader
  const put = ([x, y, z]) => { const f = x * cy - y * sy, r = x * sy + y * cy; return [r, z * cp + f * sp, f * cp - z * sp]; }, warm = mix(look.light, look.plaster, 0.72), amb = rgb(mix(fillColor, color, 0.3)).map((v) => v * fill * 3.4), list = [];
  const L = lamps.map((l) => { const p = rad(l.pitch ?? 0), q = rad(l.yaw); return { d: [Math.sin(q) * Math.cos(p), Math.sin(p), Math.cos(q) * Math.cos(p)], c: rgb(l.color ?? warm).map((v) => v * 1.18 * (l.power ?? 1)) }; });
  for (const q of HEAD) { const n = put(q.n); if (n[2] <= 0.004) continue; const pts = q.p.map((p) => put([p[0], p[1], p[2] - 0.45])), v = [0, 0, 0], cap = hair && !q.ear && q.p.every((p) => p[2] > 0.69 - (p[0] < 0.1 ? (0.1 - p[0]) * 3.4 : 0) && p[2] > 0.1), base = rgb(cap ? hair : color);
    for (const l of L) { const k = Math.max(0, n[0] * l.d[0] + n[1] * l.d[1] + n[2] * l.d[2]); if (k) for (let c = 0; c < 3; c++) v[c] += l.c[c] * k; }
    const under = 0.72 + 0.34 * n[1] - (q.ear === 2 ? 0.2 : 0), c = v.map((x, i) => Math.round(255 * Math.min(1, base[i] * (x * (q.ear === 2 ? 0.6 : 1) + amb[i] * under)) ** (1 / 2.2)));
    list.push({ eye: q.eye, z: pts.reduce((s, p) => s + p[2], 0) / pts.length + (q.ear ? 0.05 + q.ear * 0.01 : 0), pts: pts.map((p) => [p[0] * size, -p[1] * size]), c: `rgb(${c.join(",")})` }); }
  list.sort((m, n) => m.z - n.z);
  return g.with({ at, alpha: a }, () => { for (const q of list) g.poly(q.pts, { stroke: look.edge, width: 3 }); for (const q of list) g.poly(q.pts, { fill: q.c, stroke: q.c, width: 0.9 }).poly(q.pts, { stroke: look.edge, width: 0.7, alpha: lines });
    for (const s of [1, -1]) { const N = put([0.88, 0.36 * s, 0]); if (N[2] < 0.24) continue; const on = (p) => { const v = put([p[0] + 0.006, p[1] * s, p[2] - 0.45]); return [v[0] * size, -v[1] * size]; }, lid = EYE.map((p, i) => [p[0], p[1], i > 0 && i < 4 ? lerp(EYE[(8 - i) % 8][2], p[2], eyes) : p[2]]), edgeOn = put([1, 0, 0])[2] < 0.3, shape = (edgeOn ? lid.slice(2, 7) : lid).map(on), side = list.find((q) => q.eye === s)?.c ?? color;
      if (eyes > 0.1) g.poly(shape, { fill: mix(shade(look.plaster, 0.1), side.startsWith("rgb") ? hexOf(side) : side, 0.72) }).with({ clip: shape }, () => { const c = on([0.373, 0.118 + 0.02 * gaze[0] * s, 0.474 + 0.012 * gaze[1]]), rx = size * 0.021 * Math.max(0.3, N[2]); g.ellipse(c, rx, size * 0.021, { fill: shade(look.night, -0.55) }).ellipse(c, rx * 0.45, size * 0.0095, { fill: look.edge }); });
      g.line(shape.slice(0, edgeOn ? 3 : 5), { stroke: look.edge, thick: size * 0.009, alpha: 0.85 }).line(shape.slice(edgeOn ? 2 : 4).concat([shape[0]]), { stroke: look.edge, width: 0.8, alpha: 0.5 }); }
  });
}
/** Someone seen from straight above: hat, shoulders, nose. rot is where they look, in radians, 0 is right. */
export function personTop(g, look, { at = [0, 0], r = 34, rot = 0, coat = look.coat, hat = look.plaster } = {}) {
  g.shadow(add(at, [r * 0.2, r * 0.3]), r * 1.7, r * 1.5, 0.5);
  return g.with({ at, rot }, () => { g.ellipse([-r * 0.06, 0], r * 0.62, r * 1.22, { fill: g.linear([-r, -r], [r, r], [[0, shade(coat, 0.2)], [1, shade(coat, -0.35)]]), stroke: look.edge, width: 1.2 }); g.poly(through([[r * 0.45, -r * 0.16], [r * 0.86, 0], [r * 0.45, r * 0.16]], 5), { fill: mix(look.plaster, look.film, 0.35), stroke: look.edge, width: 1 }); g.circle([0, 0], r * 0.62, { fill: hat, stroke: look.edge, width: 1.2 }).circle([-r * 0.02, 0], r * 0.36, { fill: shade(hat, 0.2), stroke: shade(hat, -0.45), width: 0.9 }); });
}

// ================================================================ 4. MACHINES
/** The angle of the star, in radians, while the pin is in its slot. u is the part of a driver turn, 0.375 to 0.625. pull uses it. */
export const slotTurn = (u) => { const a = rad(-(mod(u, 1) - 0.5) * 360); return Math.atan2(-Math.SQRT1_2 * Math.sin(a), 1 - Math.SQRT1_2 * Math.cos(a)); };
/** How far a four-slot geneva has moved the film, in frames, when the driver has made T turns: still for three quarters of each turn, then one quick pull. */
export const pull = (T) => { const u = mod(T, 1); return Math.floor(T) + (u <= 0.375 ? 0 : u >= 0.625 ? 1 : slotTurn(u) / (Math.PI / 2) + 0.5); };
/** The star wheel and the locking disc of a geneva whose centers are C apart, as outlines around 0,0. The star's first slot and the disc's pin point along +x. */
export function genevaShapes(C = 120, pin = 6.5) {
  const R = C * Math.SQRT1_2, w = pin + 0.8, deep = C - R - pin - 2, q = R - pin * 1.9, star = [], hit = Math.acos((C * C + R * R - q * q) / (2 * C * R));
  for (let k = 0; k < 4; k++) { const T = (p) => { const a = (k * Math.PI) / 2; return [p[0] * Math.cos(a) - p[1] * Math.sin(a), p[0] * Math.sin(a) + p[1] * Math.cos(a)]; }, m = Math.asin(w / R), c = polar(C, Math.PI / 4), s0 = polar(R, Math.PI / 4 - hit), s1 = polar(R, Math.PI / 4 + hit), a0 = Math.atan2(s0[1] - c[1], s0[0] - c[0]), a1 = Math.atan2(s1[1] - c[1], s1[0] - c[0]);
    star.push(...[[R * Math.cos(m), -w], ...arc([deep, 0], w, -Math.PI / 2, -Math.PI * 1.5, 10), [R * Math.cos(m), w], ...arc([0, 0], R, m, Math.PI / 4 - hit, 4), ...arc(c, q, mod(a0, TAU), mod(a1, TAU), 18).slice(1), ...arc([0, 0], R, Math.PI / 4 + hit, Math.PI / 2 - m, 4).slice(1, -1)].map(T)); }
  const lock = range(72, (i) => { const a = (i / 72) * TAU, d = Math.abs(((a + Math.PI) % TAU) - Math.PI), reach = d < Math.PI / 4 ? C * Math.cos(d) - Math.sqrt(R * R - (C * Math.sin(d)) ** 2) - 2 : q; return polar(Math.min(q - 0.8, reach), a); });
  return { star, lock, R, pin, C };
}
/** The radius of the sprocket: sixteen holes go around it once. */
export const SPROCKET = (16 * STRIP.hole) / TAU;
/** The drive that pulls film down one frame at a time: a 16-tooth sprocket on the same shaft as a four-slot star, and the driver with its pin.
 *  Turns by T (driver turns). Film rides on the +x side of the sprocket and moves up as T grows. toward is where the driver sits, in degrees around the star. */
export function intermittent(w, look, { T = 0, C = 120, toward = 200, layer = 0, drive = true, ...o } = {}) {
  const r = rig(w, { layer, ...o }), S = genevaShapes(C), d = rad(toward), star = d - Math.PI / 4 + (pull(T) * Math.PI) / 2, spin = (l, a) => l.map(([x, y]) => { const c = Math.cos(a), s = Math.sin(a); return [x * c - y * s, -(x * s + y * c)]; }), D = polar(C, d), pinA = d + Math.PI - (mod(T, 1) - 0.5) * TAU, P0 = polar(S.R, pinA, D), tooth = (Math.PI / 8), turnA = (pull(T) * Math.PI) / 2;
  const teeth = spin(range(16, (i) => { const a = (i + 0.5) * tooth; return [[SPROCKET - 1.5, -0.32], [SPROCKET + 5.5, -0.13], [SPROCKET + 5.5, 0.13], [SPROCKET - 1.5, 0.32]].map(([q, k]) => polar(q, a + k * tooth)); }).flat(), turnA);
  r.cylinder({ at: [0, -46, 0], axis: "y", r: SPROCKET - 9, h: 92, color: look.iron });
  for (const y of [-68, 46]) r.cylinder({ at: [0, y, 0], axis: "y", r: SPROCKET - 1.2, h: 22, color: look.iron, gloss: 0.3 }).extrude({ at: [0, y + (y < 0 ? 7.6 : 6.4), 0], axis: "y", shape: teeth, h: 8, color: look.brass });
  r.cylinder({ at: [0, -120, 0], axis: "y", r: 11, h: 62, color: shade(look.iron, 0.25) });
  if (!drive) return w;
  r.cylinder({ at: [D[0], -93, D[1]], axis: "y", r: S.R + 15, h: 6, color: look.iron, n: 96, layer: layer + 1 });
  r.decal([D[0], -93.3, D[1]], [1, 0, 0], [0, 0, -1], (g) => { g.circle([0, 0], S.R + 10, { stroke: shade(look.iron, -0.45), width: 0.9 }); for (let i = 0; i < 24; i++) { const a = -pinA + (i / 24) * TAU; g.line([polar(S.R + 10, a), polar(S.R + 14, a)], { stroke: shade(look.iron, -0.5), width: 0.9 }); } }, { layer: layer + 1.1 });
  r.extrude({ at: [D[0], -106, D[1]], axis: "y", shape: spin(S.lock, pinA), h: 12, color: shade(look.iron, 0.18), layer: layer + 1.2, smooth: true });
  r.extrude({ at: [0, -106, 0], axis: "y", shape: spin(S.star, star), h: 12, color: look.brass, layer: layer + 1.3, gloss: 0.25 });
  r.cylinder({ at: [P0[0], -112, P0[1]], axis: "y", r: S.pin, h: 18, color: look.coat, layer: layer + 1.4, n: 28 });
  r.cylinder({ at: [0, -114, 0], axis: "y", r: 13, h: 8, color: shade(look.brass, -0.1), layer: layer + 1.5, n: 40 }).cylinder({ at: [D[0], -114, D[1]], axis: "y", r: 13, h: 8, color: look.iron, layer: layer + 1.5, n: 40 });
  return w;
}
/** The window that holds one frame flat. Stands across x, film runs up through it. The hole is one picture wide and high. */
export function gate(w, look, { color = look.iron, layer = 0, ...o } = {}) {
  const r = rig(w, { layer, ...o }), [pw, ph] = STRIP.pic, m = STRIP.mid, hole = box(-ph / 2, m - pw / 2, ph, pw, 5), plate = box(-58, -88, 116, 176, 9);
  r.extrude({ at: [3, 0, 0], axis: "x", shape: plate, holes: [hole], h: 9, color, gloss: 0.2 });
  r.decal([12.3, 0, 0], [0, 1, 0], [0, 0, -1], (g) => { g.poly(box(-83, -53, 166, 106, 6), { stroke: shade(color, 0.5), width: 0.9, alpha: 0.7 }).poly(box(m - pw / 2 - 5, -ph / 2 - 5, pw + 10, ph + 10, 7), { stroke: look.brass, thick: 3.2 }).poly(box(m - pw / 2 - 7.4, -ph / 2 - 7.4, pw + 14.8, ph + 14.8, 8), { stroke: look.edge, width: 1 }); for (const [x, y] of [[-73, -44], [73, -44], [-73, 44], [73, 44]]) { g.circle([x, y], 6.4, { fill: look.brass, stroke: look.edge, width: 1 }).line([polar(4.6, x + y, [x, y]), polar(-4.6, x + y, [x, y])], { stroke: look.edge, width: 1.8 }); } }, { layer: layer + 0.1 });
  return w;
}
/** A camera's shutter: a disc with a wedge cut out, turning across x. open is the wedge in degrees (180 is half a disc), angle where the wedge's middle points, 0 is up, in degrees. */
export function shutter(w, look, { r = 120, open = 180, angle = 0, color = look.iron, layer = 0, ...o } = {}) {
  const R = rig(w, { layer, ...o }), h = rad(open) / 2, a = rad(angle), pts = [...arc([0, 0], r, h, TAU - h, 80), ...(open > 0 ? [...arc([0, 0], 16, TAU - h, h, 24)] : [])].map(([x, y]) => [-(x * Math.cos(a) - y * Math.sin(a)), x * Math.sin(a) + y * Math.cos(a)]);
  R.extrude({ axis: "x", shape: pts, h: 4, color, gloss: 0.2, smooth: true }).cylinder({ at: [4, 0, 0], axis: "x", r: 11, h: 7, color: look.brass });
  return w;
}
/** A lens on its own, glass toward +x, 0,0,0 at its back. ring turns the focus ring (degrees). */
export function lens(w, look, { ring = 0, r = 60, layer = 0, color = look.iron, ...o } = {}) {
  const R = rig(w, { layer, ...o }), k = r / 60;
  R.lathe({ axis: "x", profile: [[34, 0], [34, 16], [46, 20], [46, 44]].map((p) => p.map((v) => v * k)), color: shade(color, -0.1), creases: [1, 2] });
  R.cylinder({ at: [44 * k, 0, 0], axis: "x", r: 55 * k, h: 40 * k, color: look.brass, lines: 2, turn: [["x", ring]], n: 80 });
  R.lathe({ at: [84 * k, 0, 0], axis: "x", profile: [[48, 0], [48, 12], [58, 26], [60, 60], [54, 60], [48, 40]].map((p) => p.map((v) => v * k)), color, inside: shade(color, -0.6), open: true, n: 64, creases: [1, 2] });
  R.decal([124 * k, 0, 0], [0, 1, 0], [0, 0, -1], (g) => { const q = 48 * k; g.circle([0, 0], q, { fill: g.radial([0, 0], q, [[0, mix(look.night, look.light, 0.25)], [0.5, look.night], [1, look.edge]], [-q * 0.3, -q * 0.3]), stroke: look.edge, width: 1.2 }).ellipse([-q * 0.32, -q * 0.36], q * 0.3, q * 0.16, { fill: look.light, alpha: 0.5 }, -0.7).arc([0, 0], q * 0.74, 0.4, 1.3, { stroke: look.plaster, width: 1.4, alpha: 0.5 }); }, { layer: layer + 0.01, nudge: -30 * k });
  return w;
}
/** The movie camera: 150 long, 210 tall, lens along +x, 0,0,0 under the middle of its body. crank turns the handle (degrees), reels turn the film inside (degrees). */
export function camera(w, look, { crank = 30, reels = 0, color = look.iron, layer = 0, hood = true, ...o } = {}) {
  const r = rig(w, { layer, ...o }), dark = shade(color, -0.22);
  r.box({ at: [-4, 0, 0], size: [116, 64, 92], color });
  r.decal([-4, -32.2, 46], [1, 0, 0], [0, 0, -1], (g) => { g.poly(box(-51, -39, 102, 78, 6), { fill: shade(color, -0.12), stroke: look.edge, width: 1 }).poly(box(-46, -34, 92, 68, 4), { stroke: shade(color, 0.4), width: 0.8, alpha: 0.6 }); for (const x of [-51, 51]) for (const y of [-39, 39]) g.circle([x * 0.93, y * 0.9], 2, { fill: look.brass, stroke: look.edge, width: 0.7 }); g.circle([-22, -8], 15, { fill: look.plaster, stroke: look.edge, width: 1 }).circle([-22, -8], 11.5, { stroke: look.edge, width: 0.7 }); for (let i = 0; i < 12; i++) g.line([polar(9.5, (i / 12) * TAU, [-22, -8]), polar(12.5, (i / 12) * TAU, [-22, -8])], { stroke: look.edge, width: 0.8 }); g.line([[-22, -8], polar(9, rad(crank * 0.1 - 60), [-22, -8])], { stroke: look.coat, width: 1.8 }); g.rect(6, 14, 34, 9, { r: 2, fill: look.brass, stroke: look.edge, width: 0.8 }); }, { layer: layer + 0.1 });
  // crank, on the near side
  r.cylinder({ at: [24, -39, 40], axis: "y", r: 7, h: 7, color: look.brass, layer: layer + 0.3 }); const c = polar(27, rad(crank), [24, 40]); r.tube({ points: [[24, -41, 40], [c[0], -41, c[1]]], r: 3.2, color: look.brass, layer: layer + 0.4 }).cylinder({ at: [c[0], -60, c[1]], axis: "y", r: 5, h: 18, color: look.wood, layer: layer + 0.5 });
  // two round magazines
  r.box({ at: [-6, 0, 92], size: [92, 40, 8], color: dark, layer: layer + 0.05 });
  for (const [i, x] of [[0, -43], [1, 41]]) { r.cylinder({ at: [x, -23, 140], axis: "y", r: 47, h: 46, color: dark, n: 80, layer: layer + 0.2 + i * 0.02 }); r.decal([x, -23.3, 140], [1, 0, 0], [0, 0, -1], (g) => { g.circle([0, 0], 41, { fill: shade(color, 0.02), stroke: look.edge, width: 1 }).circle([0, 0], 37.5, { stroke: shade(color, 0.45), width: 0.8, alpha: 0.7 }); for (let q = 0; q < 6; q++) { const a = (q / 6) * TAU + rad(reels); g.line([polar(15, a), polar(33, a)], { stroke: shade(color, -0.35), thick: 4 }); } g.circle([0, 0], 13, { fill: look.brass, stroke: look.edge, width: 1 }).line([polar(8, rad(reels)), polar(-8, rad(reels))], { stroke: look.edge, width: 1.6 }); }, { layer: layer + 0.21 + i * 0.02 }); }
  // lens and hood
  r.lathe({ at: [54, 0, 50], axis: "x", profile: [[25, 0], [25, 8], [19, 10], [19, 24], [23, 26], [23, 34]], color: look.brass, n: 48, creases: [1, 2, 3, 4], layer: layer + 0.3 });
  r.decal([88.4, 0, 50], [0, 1, 0], [0, 0, -1], (g) => { g.circle([0, 0], 21, { fill: g.radial([0, 0], 21, [[0, mix(look.night, look.light, 0.5)], [0.6, look.night], [1, look.edge]], [-6, -7]), stroke: look.edge, width: 1 }).ellipse([-7, -8], 6, 3.4, { fill: look.plaster, alpha: 0.75 }, -0.7); }, { layer: layer + 0.31 });
  if (hood) { const a = 26, b = 44, x0 = 84, x1 = 116, z = 50, q = (x, s) => [[x, -s, z - s * 0.8], [x, s, z - s * 0.8], [x, s, z + s * 0.8], [x, -s, z + s * 0.8]], A = q(x0, a), B = q(x1, b), front = r.D([1, 0, 0]), seen = front[0] * w.eye[0] + front[1] * w.eye[1] + front[2] * w.eye[2] > 0; range(4, (i) => { const pts = [A[i], A[(i + 1) % 4], B[(i + 1) % 4], B[i]], m = r.T([(x0 + x1) / 2, (pts[0][1] + pts[2][1]) / 2, (pts[0][2] + pts[2][2]) / 2]), n = r.D([[0, -0.3, -1], [0, 1, 0], [0, 0, 1], [0, -1, 0]][i]), out = n[0] * w.eye[0] + n[1] * w.eye[1] + n[2] * w.eye[2] > 0; r.face(pts, { color: out ? dark : shade(color, -0.55), layer: layer + (out ? 0.45 : 0.32), depth: w.depth(m), width: 1 }); }); if (seen) r.w.line([...B, B[0]].map(r.T), { stroke: shade(color, 0.35), width: 1.6, layer: layer + 0.46 }); }
  return w;
}
/** A low cart on four wheels, 160 long, that carries the camera. Its wheels stand on z = 0, 112 apart, on the two rows of holes in the film. rolled is how far it has gone. Returns where the camera sits. */
export function dolly(w, look, { rolled = 0, layer = 0, ...o } = {}) {
  const r = rig(w, { layer, ...o });
  for (const y of [56, -56]) for (const x of [-52, 52]) { r.cylinder({ at: [x, y - 5, 15], axis: "y", r: 15, h: 10, color: look.brass, layer: layer - 0.3 + (y < 0 ? 0.35 : 0) }); r.decal([x, y - 5.2, 15], [1, 0, 0], [0, 0, -1], (g) => { g.circle([0, 0], 10.5, { fill: look.iron, stroke: look.edge, width: 0.9 }); for (let i = 0; i < 5; i++) g.line([[0, 0], polar(10, (i / 5) * TAU + rolled / 15)], { stroke: look.edge, width: 1.2 }); g.circle([0, 0], 3, { fill: look.brass, stroke: look.edge, width: 0.7 }); }, { layer: layer - 0.29 + (y < 0 ? 0.35 : 0) }); }
  r.box({ at: [0, 0, 20], size: [162, 96, 9], color: look.wood }).cylinder({ at: [0, 0, 29], r: 30, h: 8, color: look.iron, lines: 2, layer: layer + 0.02 }).cylinder({ at: [0, 0, 37], r: 15, h: 26, color: look.brass, layer: layer + 0.03 }).box({ at: [0, 0, 63], size: [70, 46, 7], color: look.iron, layer: layer + 0.04 });
  r.tube({ points: [[-74, -40, 28], [-104, -40, 92], [-104, 40, 92], [-74, 40, 28]], r: 3.4, color: look.iron, layer: layer - 0.02 });
  return [0, 0, 70];
}
/** Three wooden legs under a plate at height h. spread is how far the feet stand out. */
export function tripod(w, look, { h = 230, spread = 95, layer = 0, ...o } = {}) {
  const r = rig(w, { layer, ...o }), legs = [30, 150, 270].map((d) => polar(spread, rad(d)));
  for (const q of legs) { const n = perp(unit(q)); for (const s of [-7, 7]) r.tube({ points: [[q[0] * 0.14 + n[0] * s, q[1] * 0.14 + n[1] * s, h - 14], [q[0] * 0.6 + n[0] * s * 0.7, q[1] * 0.6 + n[1] * s * 0.7, h * 0.42]], r: 3.6, color: look.wood }); r.tube({ points: [[q[0] * 0.5, q[1] * 0.5, h * 0.52], [q[0] * 0.97, q[1] * 0.97, 8]], r: 4.4, color: shade(look.wood, 0.12) }).tube({ points: [[q[0] * 0.96, q[1] * 0.96, 9], [q[0], q[1], 0]], r: 2.6, color: look.brass }); }
  r.cylinder({ at: [0, 0, h - 20], r: 22, h: 14, color: look.brass, layer: layer + 0.01 }).cylinder({ at: [0, 0, h - 6], r: 30, h: 6, color: look.iron, lines: 2, layer: layer + 0.02 });
  return w;
}
/** The splicer: film lies along x on z = 0 and is held by pins through its holes. The knife stands over x = 0. down is 0 (raised) to 1 (cut). */
export function splicer(w, look, { down = 0, color = look.iron, long = 300, layer = 0, part = "all", ...o } = {}) {
  const r = rig(w, { layer, ...o }), L = long / 2;
  if (part !== "front") { r.box({ at: [0, 0, -34], size: [long, 214, 31], color }); r.box({ at: [0, 0, -3], size: [long, 144, 2.4], color: shade(color, -0.3), layer: layer + 0.01 }); for (const y of [-90, 90]) r.box({ at: [0, y, -3], size: [long, 32, 7], color: shade(color, 0.08), layer: layer + 0.02 }); r.face([[-1.5, -72, -0.4], [1.5, -72, -0.4], [1.5, 72, -0.4], [-1.5, 72, -0.4]], { color: look.edge, flat: true, edge: null, layer: layer + 0.03 }); for (const x of [-L + 14, L - 14]) for (const y of [-90, 90]) r.cylinder({ at: [x, y, 4], r: 6, h: 3, color: look.brass, n: 24, layer: layer + 0.04 }); }
  if (part !== "back") {
    for (const x of [-66.5, 66.5]) for (const y of [-HX, HX]) r.cylinder({ at: [x, y, 0], r: 3.4, h: 6, color: look.brass, n: 18, layer: layer + 0.5 });
    const arm = r.rig({ at: [0, 92, 15], turn: [["x", -lerp(58, 0, down)]], layer: layer + 0.6 });
    r.box({ at: [0, 92, 4], size: [44, 22, 20], color: shade(color, 0.12), layer: layer + 0.55 });
    arm.box({ at: [0, -106, -2], size: [26, 212, 12], color: look.brass }).box({ at: [0, -92, -13], size: [2.4, 156, 12], color: look.plaster, layer: layer + 0.59 }).box({ at: [0, -246, -4], size: [20, 72, 16], color: look.coat, layer: layer + 0.61 });
  }
  return w;
}
/** The camera from straight above, 0,0 at the lens, looking along rot (0 is right). l is its length. */
export function cameraTop(g, look, { at = [0, 0], rot = 0, l = 92 } = {}) {
  const k = l / 92; g.shadow(add(at, polar(-l * 0.5, rot)), l * 0.75, l * 0.5, 0.5);
  return g.with({ at, rot, scale: k }, () => { g.rect(-92, -25, 68, 50, { r: 5, fill: g.linear([0, -25], [0, 25], [[0, shade(look.iron, 0.2)], [1, shade(look.iron, -0.35)]]), stroke: look.edge, width: 1.2 }); for (const x of [-88, -56]) g.rect(x, -16, 29, 32, { r: 3, fill: shade(look.iron, -0.12), stroke: look.edge, width: 1 }).rect(x + 5, -11, 19, 22, { r: 2, stroke: shade(look.iron, 0.4), width: 0.8, alpha: 0.7 }); g.rect(-24, -13, 18, 26, { fill: look.brass, stroke: look.edge, width: 1.1 }).line([-20, -15, -10].map((x) => [[x, -12], [x, 12]]), { stroke: shade(look.brass, -0.5), width: 0.8 }).poly([[-7, -15], [6, -24], [6, 24], [-7, 15]], { fill: shade(look.iron, -0.4), stroke: look.edge, width: 1.1 }).rect(-70, 25, 12, 9, { fill: look.brass, stroke: look.edge, width: 1 }).circle([-64, 40], 5, { fill: look.wood, stroke: look.edge, width: 1 }); });
}
/** What a camera sees, from above: a wedge of light from `at` along rot, `angle` degrees wide and `far` long. The angle comes from the lens: see seen(). */
export function sight(g, look, { at = [0, 0], rot = 0, angle = 42, far = 600, color = look.light, strength = 0.34 } = {}) {
  const h = rad(angle) / 2, a = polar(far / Math.cos(h), rot - h, at), b = polar(far / Math.cos(h), rot + h, at);
  return g.poly([at, a, b], { fill: g.radial(at, far, [[0, alpha(color, strength)], [1, alpha(color, strength * 0.22)]]) }).line([[at, a], [at, b]], { stroke: color, width: 1.2, alpha: 0.75 });
}
/** Degrees a lens takes in from side to side, for a lens length in the units shot() uses (110 is normal, 220 is long, 60 is wide). */
export const seen = (lens = LENS) => (2 * Math.atan(STRIP.pic[0] / 2 / lens) * 180) / Math.PI;

// ================================================================ 5. THE STAGE
/** A stage lamp with barn doors. at is where it stands on the floor, h the height of the lamp, tilt tips it down (degrees), doors 0 (shut) to 1 (wide), on 0 to 1. Points along +x. Returns the middle of its glass in space. */
export function lamp(w, look, { h = 230, tilt = 18, doors = 0.7, on = 1, color = look.light, body = look.brass, stand = true, layer = 0, ...o } = {}) {
  const r = rig(w, { layer, ...o }), H = r.rig({ at: [0, 0, h], turn: [["y", tilt]] });
  if (stand) { r.tube({ points: [[0, 0, 26], [0, 0, h - 50]], r: 4.2, color: look.iron, layer: layer - 0.2 }).cylinder({ at: [0, 0, h * 0.45], r: 7, h: 14, color: look.brass, layer: layer - 0.19 }); for (const d of [20, 140, 260]) { const q = polar(58, rad(d)); r.tube({ points: [[0, 0, 60], [q[0], q[1], 0]], r: 3.2, color: look.iron, layer: layer - 0.21 }); } r.tube({ points: [[0, -47, h], [0, -47, h - 40], [0, 0, h - 52], [0, 47, h - 40], [0, 47, h]], r: 3.6, color: look.iron, layer: layer - 0.18 }); }
  const F = H.D([1, 0, 0]), ahead = F[0] * w.eye[0] + F[1] * w.eye[1] + F[2] * w.eye[2] > 0;
  H.lathe({ at: [-46, 0, 0], axis: "x", profile: [[0, 0], [28, 0], [38, 10], [38, 74]], color: body, n: 56, creases: [1], layer });
  H.lathe({ at: [-46, 0, 0], axis: "x", profile: [[38, 70], [42, 74], [42, 84], [38, 84]], color: body, n: 56, creases: [1, 2], layer: layer + (ahead ? 0.012 : -0.012) });
  for (const x of [-26, -14, -2, 10]) H.lathe({ at: [x, 0, 0], axis: "x", profile: [[38.4, 0], [38.4, 3.4]], color: shade(body, -0.4), n: 48, open: false, layer: layer + 0.01, edge: null });
  H.decal([38.4, 0, 0], [0, 1, 0], [0, 0, -1], (g) => { g.circle([0, 0], 38, { fill: g.radial([0, 0], 38, [[0, mix(look.iron, shade(color, 0.85), on)], [0.55, mix(look.iron, shade(color, 0.4), on)], [1, mix(shade(look.iron, -0.4), color, on)]]), stroke: look.edge, width: 1.1 }); for (const q of [10, 18, 25, 31]) g.circle([0, 0], q, { stroke: mix(look.edge, look.film, on), width: 0.8, alpha: 0.55 }); }, { layer: layer + 0.02 });
  const a = rad(lerp(-34, 62, doors)); for (const [i, u] of [[0, [0, 0, 1]], [1, [0, 1, 0]], [2, [0, 0, -1]], [3, [0, -1, 0]]]) { const s = i % 2 ? [0, 0, 1] : [0, 1, 0], c = [38.5, u[1] * 32, u[2] * 32], e = [38.5 + 50 * Math.cos(a), u[1] * (32 + 50 * Math.sin(a)), u[2] * (32 + 50 * Math.sin(a))], q = [add3(c, s, -29), add3(c, s, 29), add3(e, s, 40), add3(e, s, -40)], m = H.T(q.reduce((A, p) => add3(A, p, 0.25), [0, 0, 0])), n = H.D(unit3([0.5, u[1], u[2]])), out = n[0] * w.eye[0] + n[1] * w.eye[1] + n[2] * w.eye[2] > 0; H.face(q, { color: out ? shade(look.iron, -0.35) : mix(shade(look.film, -0.45), mix(look.film, color, 0.35), on), layer: layer + (ahead === out ? -0.05 : 0.05), depth: w.depth(m) }); }
  return H.T([40, 0, 0]);
}
/** Hanging velvet, flat: from x0 to x1, top to bottom y. folds repeat every `fold`. gather 0 to 1 makes them deeper. */
export function curtain(g, look, { x = [0, 200], y = [0, 500], fold = 34, color = look.velvet, lit = 0 } = {}) {
  const n = Math.max(1, Math.round(Math.abs(x[1] - x[0]) / fold)), f = (x[1] - x[0]) / n;
  for (let i = 0; i < n; i++) { const a = x[0] + i * f, b = a + f, d = 5 + 5 * hash(i, 8), L = lit * (1 - i / n); g.poly([[a, y[0]], [b, y[0]], [b, y[1]], [a + f * 0.5, y[1] + d], [a, y[1]]], { fill: g.linear([a, 0], [b, 0], [[0, shade(color, -0.55)], [0.3, shade(color, -0.05 + 0.3 * L)], [0.5, shade(color, 0.12 + 0.35 * L)], [0.75, shade(color, -0.18)], [1, shade(color, -0.58)]]), stroke: shade(color, -0.5), width: 0.6 }); }
  return g.rect(Math.min(...x), y[1] - 12, Math.abs(x[1] - x[0]), 4, { fill: look.brass, alpha: 0.75 });
}
/** The front of a movie theater: a white screen w wide around 0,0 with black around it, brass, and velvet at the sides. picture(g) paints in frame units (84 by 61). open 0 to 1 draws the curtains back. on is the light on the screen. */
export function theater(g, look, { w = 840, picture, open = 1, on = 1, wide = 1 } = {}) {
  const k = w / STRIP.pic[0], h = STRIP.pic[1] * k, x = w / 2, y = h / 2, m = w * 0.016;
  g.rect(-x - m, -y - m, w + 2 * m, h + 2 * m, { fill: look.edge }); g.rect(-x, -y, w, h, { fill: mix(shade(look.plaster, -0.62), look.plaster, on * 0.9) });
  if (on > 0 && picture) g.with({ clip: [[-x, -y], [x, -y], [x, y], [-x, y]], alpha: on }, () => g.with({ scale: k }, () => picture(g)));
  const c = lerp(0, x + m, open), out = x + w * 0.3 * wide; for (const s of [-1, 1]) curtain(g, look, { x: [s * c, s * out], y: [-y - m * 5, y + m * 5], fold: w * 0.04, lit: on * 0.7 });
  curtain(g, look, { x: [-out, out], y: [-y - m * 11, -y - m * 1.5], fold: w * 0.052, lit: on * 0.2 }); return g;
}
/** Rows of people in their seats, from behind. Each row is [y, size, seed], back rows first; x is [left, right]. lit is the edge of light from the screen. */
export function seats(g, look, { x = [-500, 500], rows = [[0, 60, 1]], lit = 1 } = {}) {
  for (const [y, s, seed] of rows) for (let i = Math.floor(x[0] / s); i <= x[1] / s; i++) { const c = (i + (seed % 2) * 0.5) * s, here = hash(i, seed) > 0.24, q = 0.92 + hash(i, seed + 9) * 0.16, body = shade(look.ground, -0.5);
    if (here) { const hy = y - s * 0.55 * q, hx = c + s * 0.1 * (hash(i, seed + 3) - 0.5); g.poly(through([[hx - s * 0.42, y + s * 0.2], [hx - s * 0.34, y - s * 0.16], [hx - s * 0.1, y - s * 0.27], [hx - s * 0.085, hy + s * 0.12], [hx + s * 0.085, hy + s * 0.12], [hx + s * 0.1, y - s * 0.27], [hx + s * 0.34, y - s * 0.16], [hx + s * 0.42, y + s * 0.2]], 5), { fill: body, stroke: look.film, width: 1 }).ellipse([hx, hy], s * 0.165, s * 0.21, { fill: body }).arc([hx, hy], s * 0.18, -Math.PI * 0.95, -Math.PI * 0.05, { stroke: mix(look.film, look.light, 0.5 * lit), width: 1.2 }); }
    g.poly(through([[c - s * 0.46, y + s * 1.2], [c - s * 0.45, y + s * 0.02], [c - s * 0.3, y - s * 0.09], [c + s * 0.3, y - s * 0.09], [c + s * 0.45, y + s * 0.02], [c + s * 0.46, y + s * 1.2]], 5), { fill: g.linear([0, y - s * 0.1], [0, y + s], [[0, shade(look.velvet, -0.12)], [1, shade(look.velvet, -0.6)]]), stroke: look.edge, width: 1.1 }).line(through([[c - s * 0.4, y - s * 0.02], [c - s * 0.28, y - s * 0.075], [c + s * 0.28, y - s * 0.075], [c + s * 0.4, y - s * 0.02]], 5), { stroke: mix(look.velvet, look.light, 0.55), width: 1.3, alpha: 0.8 * lit }); }
  return g;
}
/** The clapper board, flat, `size` wide, 0,0 at the hinge corner. open is degrees. The clap gives sound and picture one shared moment. */
export function slate(g, look, { at = [0, 0], size = 260, open = 24, scene = "12", take = "1" } = {}) {
  const k = size / 260, ink = look.edge, stripes = (y) => { g.rect(0, y, 260, 26, { r: 3, fill: look.plaster, stroke: ink, width: 1.2 }); g.with({ clip: [[1, y + 1], [259, y + 1], [259, y + 25], [1, y + 25]] }, () => { for (let i = -1; i < 7; i++) g.poly([[i * 44 + 6, y], [i * 44 + 28, y], [i * 44 + 46, y + 26], [i * 44 + 24, y + 26]], { fill: ink }); }); };
  return g.with({ at, scale: k }, () => { g.rect(0, 28, 260, 160, { r: 4, fill: shade(look.night, -0.5), stroke: ink, width: 1.4 }); stripes(2); g.line([[[14, 84], [246, 84]], [[14, 134], [246, 134]], [[92, 84], [92, 134]], [[172, 84], [172, 134]]], { stroke: look.plaster, width: 1, alpha: 0.7 }); g.type("ONE SHOT", [16, 60], 26, { anchor: "start", fill: look.plaster, track: 2 }); for (const [t, v, x] of [["SCENE", scene, 16], ["TAKE", take, 102], ["ROLL", "A", 182]]) g.type(t, [x, 95], 9, { anchor: "start", fill: look.plaster, font: '"Libre Franklin", sans-serif' }).type(v, [x, 117], 27, { anchor: "start", fill: look.plaster }); g.type("NIGHT, A PLATFORM", [16, 162], 15, { anchor: "start", fill: look.plaster, italic: true }); g.with({ at: [6, 2], rot: -rad(open) }, () => g.with({ at: [-6, -26] }, () => stripes(0))); g.circle([9, 2], 6, { fill: look.brass, stroke: ink, width: 1.2 }); });
}
/** A painted board standing across x, facing +x, held up by a wooden brace. draw(g) paints it flat with 0,0 at the middle of its foot. */
export function flat(w, look, { wide = 300, tall = 220, draw, color = look.plaster, layer = 0, ...o } = {}) {
  const r = rig(w, { layer, ...o }); for (const y of [-wide * 0.3, wide * 0.3]) r.tube({ points: [[-4, y, tall * 0.72], [-tall * 0.42, y, 0]], r: 4, color: look.wood, layer: layer - 0.1 }).tube({ points: [[-4, y, 4], [-tall * 0.42, y, 2]], r: 4, color: look.wood, layer: layer - 0.1 });
  r.box({ at: [-4, 0, 0], size: [7, wide, tall], color }); if (draw) r.decal([-0.2, 0, 0], [0, 1, 0], [0, 0, -1], draw, { layer: layer + 0.1 });
  return w;
}
