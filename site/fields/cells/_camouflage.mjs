// The trees of the camouflage page. Their bark is the same picture as the coat of a pale moth: wavy dark lines, and flecks of the same size
// laid as thick as the flecks on a wing. Every shape is worked out once for each tree and kept.
import { TAU, clamp, hash, lerp, noise2, polar, range, smooth, spread, through } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";

export const HALF = 150;
const TILE = 130, FLARE = 34, SETS = [0, 0.14, 0.44, 1], TREES = new Map(); // SETS: a few flecks from far away, all of them from close by
const lay = (lists) => { const p = new Path2D(); for (const l of lists) l.forEach((q, i) => (i ? p.lineTo(q[0], q[1]) : p.moveTo(q[0], q[1]))); return p; }, shut = (l) => [...l, l[0]];
const ink = (g, path, o) => g._paint(o, path), split = (list) => [0, 1, 2].map((k) => lay(list.slice(Math.round(SETS[k] * list.length), Math.round(SETS[k + 1] * list.length))));
const fleck = (p, id) => { const a = TAU * hash(id, 71), r = 0.4 + 0.85 * hash(id, 72) ** 2; return [[p[0] - r * Math.cos(a), p[1] - r * Math.sin(a)], [p[0] + r * Math.cos(a), p[1] + r * Math.sin(a)]]; };

function build(seed, top, base, spots) {
  const stands = base < 1e4, end = stands ? base : 900, flare = (y) => (stands ? FLARE * Math.exp((y - base) / 44) : 0), wide = (x, y) => x * (1 + flare(y) / HALF);
  const edge = (s) => range(Math.ceil((end - top) / 7) + 1, (i) => { const y = Math.min(end, top + i * 7); return [s * (HALF + flare(y)) + 8 * noise2(y / 90, s * 3 + 4, seed) + 2.6 * noise2(y / 19, s * 5 + 9, seed), y]; }), L = edge(-1), R = edge(1);
  const across = (y, u) => { const i = clamp(Math.round((y - top) / 7), 0, L.length - 1); return lerp(L[i][0] + 2.5, R[i][0] - 2.5, u); }; // u: 0 at the left edge of the trunk, 1 at the right
  const toes = stands ? range(41, (i) => { const u = i / 40, a = R.at(-1)[0], b = L.at(-1)[0]; return [lerp(a, b, u), end + 15 * Math.abs(Math.sin(u * Math.PI * 4)) ** 0.6 * (0.7 + 0.4 * hash(Math.floor(u * 3.99), seed))]; }) : [];
  // furrows run up the trunk, open and close, and touch each other here and there
  const cuts = [], pits = [], lips = [], open = (mid, w, id) => { const n = mid.length - 1, wid = range(n + 1, (k) => w * Math.sin((Math.PI * k) / n) ** 0.6 * (0.82 + 0.42 * noise2(k * 0.8, id % 61, 5))); cuts.push(shut([...mid.map((p, k) => [p[0] - wid[k], p[1]]), ...mid.map((p, k) => [p[0] + wid[k], p[1]]).reverse()])); pits.push(shut([...mid.map((p, k) => [p[0] - wid[k] * 0.86, p[1]]), ...mid.map((p, k) => [p[0] + wid[k] * 0.1, p[1]]).reverse()])); lips.push(mid.map((p, k) => [p[0] + wid[k] + 0.7, p[1]]).slice(1, -1)); };
  for (let c = 0; c < 9; c++) for (let y = top - 90 * hash(c, seed + 1), i = 0; y < end; i++) { const id = c * 97 + i * 13 + seed, h = Math.min(56 + 150 * hash(id, 2), end + 6 - y), n = Math.max(6, Math.round(h / 5)); if (h > 20) open(range(n + 1, (k) => { const Y = y + (k / n) * h; return [wide(-122 + c * 30.5 + 12 * noise2(Y / 58, c * 1.7, seed) + 3.4 * noise2(Y / 14, c * 2.3, seed + 1), Y), Y]; }), 1.5 + 5.4 * hash(id, 3) ** 1.5, id); y += h + 6 + 34 * hash(id, 4); }
  for (let i = 0; i < (end - top) / 13; i++) { const id = i + seed * 3, p = [122 * spread(id, 11), lerp(top, end - 30, hash(id, 12))], s = hash(id, 13) < 0.5 ? 1 : -1, l = 9 + 17 * hash(id, 14); open(range(8, (k) => { const u = k / 7 - 0.5; return [wide(p[0] + s * l * u * 0.8 + 1.6 * Math.sin(k * 1.9 + i), p[1]), p[1] + l * u * 1.5]; }), 0.8 + 1.5 * hash(id, 15), id); }
  const fine = range(Math.round((end - top) * 0.9), (i) => { const y = lerp(top, end, hash(i, seed + 22)), l = 5 + 11 * hash(i, 23), x = clamp(across(y, hash(i, seed + 21)), across(y, 0) + l / 2, across(y, 1) - l / 2), t = 0.5 * spread(i, 24); return through(range(5, (k) => [x + l * (k / 4 - 0.5), y + l * (k / 4 - 0.5) * t + (k % 2 ? 0.06 : -0.06) * l * (0.4 + hash(i + k, 25))]), 3); });
  const tiles = range(Math.ceil((end - top) / TILE), (j) => ({ y: top + j * TILE, sets: split(range(3000, (i) => { const id = i + j * 3001 + seed; const y = Math.min(top + (j + hash(id, 32)) * TILE, end); return fleck([across(y, hash(id, 31)), y], id); })) }));
  // lichen: some under every pale moth, none under a black one, and the rest where there is room
  const crusts = [], far = (c, r, k) => crusts.every((o) => Math.hypot(o.c[0] - c[0], o.c[1] - c[1]) > k * (o.r + r)), put = (c, r, id) => { const m = HALF - 9 - r * 1.12; crusts.push({ c: [clamp(c[0], -m, m), c[1]], r, id, hue: Math.floor(hash(id, 41) * 3) }); };
  spots.forEach(([x, y, black], i) => { if (!black) put([x + 25 * spread(i + seed, 42), y + (i % 2 ? 20 : -19)], 33 + 13 * hash(i + seed, 44), i * 7 + seed); });
  for (let i = 0; i < 900 && crusts.length < (end - top) / 13; i++) { const id = i + 200 + seed, r = 7 + 34 * hash(id, 45) ** 2, c = [138 * spread(id, 46), lerp(top, end - 40, hash(id, 47))]; if (Math.abs(c[0]) < HALF - 9 - r * 1.12 && far(c, r, 0.94) && spots.every(([x, y, black]) => !black || Math.hypot(x - c[0], y - c[1]) > r + 34)) put(c, r, id); }
  for (const o of crusts) {
    const { c, r, id } = o, rimmed = (k, dx = 0, dy = 0) => shut(through(range(24, (i) => { const t = (i / 24) * TAU, q = r * k * (1 + 0.13 * Math.sin(2 * t + id) + 0.09 * Math.sin(3 * t + id * 2.3) + 0.05 * Math.sin(5 * t + id * 3.1) + (i % 2 ? 0.045 : -0.045) + 0.045 * spread(i + id * 3, 48)); return [c[0] + dx + q * Math.cos(t), c[1] + dy + 1.12 * q * Math.sin(t)]; }), 5, true));
    o.rim = lay([rimmed(1)]); o.under = lay([rimmed(1, 1, 1.5)]); o.top = lay([rimmed(0.76, -0.05 * r, -0.06 * r)]); const spot = (i, k) => { const p = polar(r * k * Math.sqrt(hash(i, id + 51)), TAU * hash(i, id + 52), c); return [p[0], c[1] + (p[1] - c[1]) * 1.12]; };
    o.dots = split(range(Math.round(r * r * 0.85), (i) => fleck(spot(i, 0.93), i + id * 5))); o.cups = range(Math.round(r * 0.32), (i) => [spot(i + 5000, 0.72), 0.7 + 0.9 * hash(i, id + 53)]);
    o.folds = lay(range(Math.round(3 + r / 8), (i) => { const a = TAU * hash(i, id + 54), q = r * (0.36 + 0.44 * hash(i, id + 55)), n = 9; return through(range(n, (k) => { const p = polar(q * (1 + 0.05 * spread(k + i * 9, id)), a + (k / n) * (0.7 + 0.5 * hash(i, id + 56)), c); return [p[0], c[1] + (p[1] - c[1]) * 1.12]; }), 3); }));
  }
  const blades = [0, 1].map((k) => lay(range(stands ? 60 : 0, (i) => { const id = i * 2 + k + seed, x = lerp(-HALF - 62, HALF + 66, (i + hash(id, 61)) / 60), y = end + 8 + 13 * hash(id, 62), h = 7 + 17 * hash(id, 63) ** 1.6, b = 7 * spread(id, 64); return shut([[x - 1.1, y], [x + b * 0.3 - 0.8, y - h * 0.6], [x + b, y - h], [x + b * 0.4 + 0.9, y - h * 0.55], [x + 1.3, y]]); })));
  return { top, end, body: lay([shut([...L, ...toes.slice().reverse(), ...R.slice().reverse()])]), line: lay(stands ? [[...L, ...toes.slice().reverse(), ...R.slice().reverse()]] : [L, R]), cuts: lay(cuts), pits: lay(pits), lips: lay(lips), fine: lay(fine), tiles, crusts, blades };
}

/** One trunk, its middle at dx. soot(y): 0 clean, 1 black from smoke. base: where it stands on the ground, or Infinity. spots: [x, y, black] for every moth on it. id: its name in the store. */
export function trunk(g, look, { id, dx = 0, seed = 0, soot, top = -760, base = Infinity, spots = [] }) {
  const v = g.env.view; if (dx + HALF + 90 < v[0] || dx - HALF - 90 > v[2]) return;
  if (!TREES.has(id)) TREES.set(id, build(seed, top, base, spots)); const T = TREES.get(id), sees = (y0, y1) => y1 > v[1] && y0 < v[3];
  const S = 88 / g.px, fat = clamp(S / 520, 0.1, 1) ** -0.35, share = [1, clamp((S - 118) / 80), clamp((S - 270) / 170)], pale = mix(look.bark, look.cream, 0.6), black = mix(look.soot, look.bark, 0.14), coat = mix(look.cream, pale, 0.68), tone = (k) => mix(pale, black, k);
  const down = (fn) => g.linear([0, -260], [0, 260], range(14, (i) => [i / 13, fn(soot(lerp(-260, 260, i / 13)))]));
  g.with({ at: [dx, 0] }, () => {
    if (base < 1e4) for (const [k, a] of [[1.3, 0.1], [1.12, 0.12], [0.98, 0.16]]) g.ellipse([30 * k, T.end + 13], 178 * k, 17 * k, { fill: look.shadow, alpha: a });
    ink(g, T.body, { fill: down(tone) });
    ink(g, T.fine, { stroke: down((k) => shade(tone(k), -0.5)), thick: 0.55 * fat, alpha: 0.5 * share[1] });
    ink(g, T.cuts, { fill: down((k) => shade(tone(k), -0.36)), alpha: 0.85 }); ink(g, T.pits, { fill: down((k) => shade(tone(k), -0.6)), alpha: 0.55 }); ink(g, T.lips, { stroke: down((k) => shade(tone(k), 0.5)), thick: 0.9, alpha: 0.5 });
    const dark = down((k) => alpha(shade(look.bark, -0.58), 0.85 * (1 - smooth(clamp(k * 1.5))))), dots = (sets, stroke, a) => sets.forEach((p, k) => { if (share[k] > 0) ink(g, p, { stroke, thick: (k ? 0.36 : 0.5) * fat, alpha: a * share[k], cap: "butt" }); });
    for (const t of T.tiles) if (sees(t.y, t.y + TILE)) dots(t.sets, dark, 0.8);
    for (const o of T.crusts) {
      const a = 1 - smooth(clamp(soot(o.c[1]) * 1.3)); if (a < 0.02 || !sees(o.c[1] - o.r * 1.6, o.c[1] + o.r * 1.6)) continue; const col = shade(mix(coat, [look.ground, look.teal, look.cream][o.hue], [0.36, 0.15, 0.5][o.hue]), 0.06);
      ink(g, o.under, { fill: look.edge, alpha: 0.34 * a }); ink(g, o.rim, { fill: col, stroke: shade(col, -0.4), width: 0.7, alpha: a }); ink(g, o.top, { fill: shade(col, 0.32), alpha: 0.42 * a });
      if (share[1] > 0) { ink(g, o.folds, { stroke: shade(col, -0.45), thick: 0.5 * fat, alpha: 0.5 * a * share[1] }); for (const [p, r] of o.cups) g.circle(p, r, { fill: mix(look.bark, look.soot, 0.45), stroke: shade(col, 0.4), thick: 0.45, alpha: a * share[1] }); }
      dots(o.dots, mix(look.soot, look.bark, 0.3), 0.85 * a);
    }
    ink(g, T.body, { fill: g.linear([-HALF, 0], [HALF, 0], [[0, alpha(look.cream, 0.24)], [0.24, alpha(look.cream, 0)], [0.6, alpha(look.edge, 0)], [0.95, alpha(look.edge, 0.42)], [1, alpha(look.edge, 0.3)]]) });
    ink(g, T.line, { stroke: look.edge, width: 1.5 });
    T.blades.forEach((p, k) => ink(g, p, { fill: k ? shade(look.shadow, 0.12) : mix(look.shadow, look.ground, 0.42) }));
  });
}

/** The enamel tag a forester nails to a tree, with the year on it. */
export const tag = (g, look, at, text, scale = 1) => g.with({ at, rot: -0.035, scale }, () => {
  g.rect(-59.5, -20, 124, 50, { r: 8, fill: look.edge, alpha: 0.34 }).rect(-62, -25, 124, 50, { r: 8, fill: g.linear([-62, -25], [62, 25], [[0, shade(look.cream, 0.4)], [0.6, look.cream], [1, shade(look.cream, -0.12)]]), stroke: look.edge, width: 1.2 }).rect(-57.5, -20.5, 115, 41, { r: 5, stroke: look.soot, thick: 1.3, alpha: 0.75 });
  g.type(text, [0, 2], 36, { weight: 700, anchor: "middle", fill: look.soot });
  for (const x of [-50.5, 50.5]) g.line([[x, 3], [x + 0.6, 15]], { stroke: look.bark, thick: 2, alpha: 0.3 }).circle([x, 0], 3, { fill: mix(look.bark, look.soot, 0.5), stroke: look.edge, width: 0.8 }).circle([x - 0.9, -0.9], 0.9, { fill: look.cream, alpha: 0.7 });
});
