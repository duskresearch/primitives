// The village of the light-year page: a house at night, friends who walk away from it, and the country around it seen from higher and higher up.
import { TAU, add, hash, lerp, mod, phase, polar, range } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";

// ---- A village at night. One minute's walk is 20 units.
const FOLK = range(26, (i) => ({ a: (i / 26) * TAU + 0.12, h: 15 + 2.6 * hash(i, 41), c: i % 4, ph: hash(i, 43) * TAU }));
const TREES = range(34, (i) => ({ p: polar(42 + 190 * hash(i, 51) ** 0.7, hash(i, 52) * TAU), h: 17 + 13 * hash(i, 53), f: hash(i, 54) })).filter((q) => (q.p[1] < 0 || Math.hypot(...q.p) > 128) && !(q.p[0] > 118 && Math.abs(q.p[1]) < 108) && [5, 10].every((n) => Math.hypot(q.p[0] - n * 20 * Math.cos(1.16), q.p[1] - 14 - n * 20 * Math.sin(1.16)) > 44));
/** How far the ground is laid down: 1 is a map seen from straight above, 0 is seen from its edge. */
export const FLAT = 0.52;
// Other houses, villages and towns, seen from higher and higher up. The same scatter is used at every scale, turned and about three times wider each time.
const TOWNS = range(190, (i) => ({ p: polar(13 * Math.sqrt((i + 1.6) / 190), i * 2.39996 + 1.1 * hash(i, 61)), big: hash(i, 62) ** 3, c: hash(i, 63) }));
export function country(g, look, K, k, view) {
  if (k <= 0.01) return; const px = g.px;
  for (let n = -18; n <= 2; n++) {
    const d = 10 ** (n / 2) * K, a = k * phase(d, 6, 17) * (1 - phase(d, 80, 230)), c = Math.cos(n * 2.1), z = Math.sin(n * 2.1); if (a <= 0.01) continue;
    for (const [i, q] of TOWNS.entries()) {
      const p = [(q.p[0] * c - q.p[1] * z) * d, (q.p[0] * z + q.p[1] * c) * d * FLAT]; if (p[0] < view[0] - 20 || p[0] > view[2] + 20 || p[1] < view[1] - 20 || p[1] > view[3] + 20) continue;
      const tone = mix(look.sun, look.light, q.c), w = (1.2 + 2 * q.big) * px; g.glow(p, w * 8, look.sun, 0.6 * a * (0.5 + q.big)).circle(p, w, { fill: tone, alpha: a * (0.75 + 0.25 * q.big) });
      if (q.big > 0.12) for (let j = 0; j < 4; j++) g.circle(add(p, polar((6 + 9 * hash(i * 5 + j, 64)) * px, TAU * hash(i * 5 + j, 65))), 0.8 * px, { fill: tone, alpha: 0.7 * a });
    }
  }
}
/** f is the size of the village: 1 when you stand in front of it, less as you rise away. */
export function village(g, look, s, t, f) {
  const flat = (r, a) => [r * Math.cos(a), r * Math.sin(a) * FLAT], fade = phase(s.town, 0, 0.5) * phase(f, 0.004, 0.03), u = mod(t / 15 + 0.66, 1), r = lerp(18, 100, Math.min(1, u / 0.6)), go = 1 - phase(u, 0.58, 0.62), on = Math.min(phase(u, 0, 0.06), 1 - phase(u, 0.94, 1));
  if (fade <= 0.01) return;
  g.with({ scale: f, alpha: fade }, () => {
    const px = g.px, warm = mix(look.sun, look.light, 0.5);
    g.with({ scale: [1, FLAT] }, () => {
      g.circle([0, 0], 420, { fill: g.radial([0, 0], 420, [[0, alpha(mix(look.sea, look.land, 0.5), 0.34)], [0.3, alpha(look.sea, 0.2)], [1, alpha(look.sea, 0)]]) }).glow([0, 0], 74, look.sun, 0.5);
      for (let i = 1; i <= 14; i++) g.circle([0, 0], i * 20, { stroke: mix(look.light, look.sea, 0.35), width: i % 5 ? 0.8 : 1.6, alpha: (i % 5 ? 0.3 : 0.8) * (1 - i / 17) });
      g.circle([0, 0], r, { stroke: look.light, thick: 6, alpha: 0.2 * on });
    });
    const things = [{ y: 8, d: () => house(g, look, warm) }, ...TREES.map((q) => { const p = [q.p[0], q.p[1] * FLAT]; return { y: p[1], d: () => tree(g, look, p, q.h, q.f) }; }), ...FOLK.map((q) => { const p = flat(r, q.a); return { y: p[1], d: () => walker(g, look, p, q.h, Math.cos(q.a), Math.sin(q.a), t * 5.4 + q.ph, q.c, on, warm, go) }; })];
    for (const q of things.sort((a, b) => a.y - b.y)) q.d();
    for (const n of [5, 10]) g.label(`${n} minutes`, flat(n * 20 + (n > 5 ? 11 : 14), 1.2), { halo: mix(look.sea, look.ground, 0.72), size: 15, alpha: phase(s.town, 0.8, 1) });
  });
}
function tree(g, look, [x, y], h, f) {
  const green = mix(look.sea, look.land, 0.25 + 0.35 * f), pts = range(13, (i) => { const a = Math.PI + (i / 12) * Math.PI; return [x + Math.cos(a) * h * 0.34 * (1 + 0.08 * Math.sin(i * 2.4 + f * 9)), y - h * 0.42 + Math.sin(a) * h * 0.6]; });
  g.shadow([x, y], h * 0.4, h * 0.14, 0.5).line([[x, y], [x, y - h * 0.5]], { stroke: look.edge, thick: 1.8 }).poly([...pts, [x + h * 0.2, y - h * 0.3], [x - h * 0.2, y - h * 0.3]], { fill: g.linear([x - h * 0.35 * Math.sign(x || 1), 0], [x + h * 0.35 * Math.sign(x || 1), 0], [[0, shade(green, -0.3)], [1, shade(green, -0.72)]]), stroke: look.edge, width: 1.1 });
  // tufts of leaves, brighter toward the house
  const s = -Math.sign(x || 1); g.line(range(11, (i) => { const c = [x + s * h * (0.26 - 0.5 * hash(i, 61 + f * 99)), y - h * (0.42 + 0.44 * hash(i, 62 + f * 99))]; return range(6, (j) => polar(h * 0.075, Math.PI * (1.05 + 0.18 * j), c)); }), { stroke: shade(green, 0.15), width: 0.9, alpha: 0.55 });
}
function house(g, look, warm) {
  const L = [[-19, -2], [4, 9], [4, -9], [-19, -20]], R = [[4, 9], [22, -1], [22, -19], [4, -9]], roof = [[-22, -18.5], [4, -6], [13, -25], [-12, -37]], gable = [[4, -9], [22, -19], [13, -27]], wall = mix(look.cream, look.brass, 0.45);
  g.shadow([2, 2], 34, 13, 0.6);
  g.poly(L, { fill: shade(wall, -0.42), stroke: look.edge, width: 1.1 }).poly([...R.slice(0, 3), [13, -28], R[3]], { fill: shade(wall, -0.62), stroke: look.edge, width: 1.1 });
  g.poly([[-9, -30], [-9, -42], [-4, -44], [-4, -28]], { fill: shade(look.brass, -0.5), stroke: look.edge, width: 1 });
  g.poly(roof, { fill: g.linear([-20, -30], [8, -8], [[0, shade(look.sea, -0.3)], [1, shade(look.sea, -0.6)]]), stroke: look.edge, width: 1.1 }).poly([[13, -25], [4, -6], [5.4, -5.2], [14.5, -26]], { fill: shade(look.sea, -0.65) }).poly([[13, -25], [24, -17.6], [23, -16.6], [12.4, -23.4]], { fill: shade(look.sea, -0.65), stroke: look.edge, width: 0.8 });
  for (let i = 1; i < 6; i++) g.line([[lerp(-22, -12, i / 6), lerp(-18.5, -37, i / 6)], [lerp(4, 13, i / 6), lerp(-6, -25, i / 6)]], { stroke: look.edge, width: 0.7, alpha: 0.6 });
  const pane = (x, w, y, h, sx) => { const p = [[x, y], [x + w, y + w * sx], [x + w, y + w * sx - h], [x, y - h]]; g.glow([x + w / 2, y - h / 2], 15, look.sun, 0.5).poly(p, { fill: warm, stroke: look.edge, width: 1 }).line([[[x + w / 2, y + (w * sx) / 2], [x + w / 2, y + (w * sx) / 2 - h]], [[x, y - h / 2], [x + w, y + w * sx - h / 2]]], { stroke: look.edge, width: 0.9 }); };
  pane(-15.5, 5, -7, 6, 0.48); pane(-1.6, 4, 0, 6, 0.48); g.poly([[-8, 3.3], [-3.6, 5.4], [-3.6, -4.6], [-8, -6.7]], { fill: warm, stroke: look.edge, width: 1 }); pane(10, 5.4, -3.4, 7, -0.55);
}
/** Somebody walking away from the house with a lantern. dx and dy: which way they go. go: 1 walking, 0 standing still. */
function walker(g, look, p, h, dx, dy, f, c, k, warm, go) {
  const s = dx < 0 ? -1 : 1, side = 0.25 + 0.75 * Math.abs(dx), q = (x, y) => [p[0] + s * x * h * side, p[1] - y * h], coat = [mix(look.sea, look.cream, 0.15), look.rust, look.brass, mix(look.moon, look.sea, 0.35)][c === 1 ? 2 : c], dark = shade(coat, -0.45), bob = 0.02 * go * Math.abs(Math.sin(f));
  g.with({ alpha: k }, () => {
    g.shadow(p, h * 0.3, h * 0.1, 0.5);
    for (const [j, a] of [[0, lerp(0.35, Math.sin(f), go)], [1, lerp(-0.35, -Math.sin(f), go)]]) { const hip = q(0, 0.46 + bob), knee = q(0.1 * a + 0.05, 0.25 + bob), foot = q(0.2 * a, go * Math.max(0, 0.07 * Math.cos(f + j * Math.PI))); g.line([hip, knee, foot], { stroke: look.edge, thick: h * 0.115 }).line([hip, knee, foot], { stroke: shade(look.moon, -0.65), thick: h * 0.075 }); }
    const body = [q(-0.09, 0.8 + bob), q(0.09, 0.8 + bob), q(0.17, 0.36 + bob), q(-0.16, 0.36 + bob)]; g.poly(body, { fill: g.linear(q(-0.2, 0), q(0.2, 0), [[0, dark], [1, shade(coat, 0.1)]]), stroke: look.edge, width: 1 });
    const hand = q(0.33, 0.52 + bob); g.line([q(0.02, 0.74 + bob), q(0.17, 0.6 + bob), hand], { stroke: look.edge, thick: h * 0.085 }).line([q(0.02, 0.74 + bob), q(0.17, 0.6 + bob), hand], { stroke: coat, thick: h * 0.055 });
    g.circle(q(0.02, 0.91 + bob), h * 0.085, { fill: dy < -0.3 ? shade(look.edge, 0.2) : shade(look.brass, 0.25), stroke: look.edge, width: 1 }).poly([q(-0.1, 0.93 + bob), q(0.13, 0.95 + bob), q(0.08, 1.04 + bob), q(-0.07, 1.03 + bob)], { fill: dark, stroke: look.edge, width: 0.8 });
    const l = add(hand, [0, h * 0.13]); g.glow(l, h * 1.15, look.sun, 0.75).line([hand, l], { stroke: look.edge, width: 1 }).rect(l[0] - h * 0.05, l[1] - h * 0.06, h * 0.1, h * 0.13, { fill: warm, stroke: look.edge, width: 0.8 });
  });
}
