// The eye from outside, opened like a bowl, and with everything taken away but its lens. Also the ladybug it looks at.
// Units: 10 to a millimeter, as in parts.mjs. Everything lies along the x axis, with the front of the eye to the left.
// turn: 0 is the side view, 1 looks straight into the eye.
import { TAU, add, clamp, cubic, hash, lerp, perp, polar, rad, range, smooth, sub, through, unit } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";

const WALL = 122, RETINA = 107, SUN = [-0.5, -0.62];
const sincos = (turn) => [Math.sin((turn * Math.PI) / 2), Math.cos((turn * Math.PI) / 2)];
/** Where a point on a ring around the axis shows up. x: how far along the axis, r: how far out, a: which way around. */
const spot = (x, r, a, [sn, cs]) => [x * cs + r * Math.cos(a) * sn, r * Math.sin(a)];
/** How much a point leans toward the reader. Below 0 it is on the far side. */
const toward = (x, r, a, [sn, cs]) => r * Math.cos(a) * cs - x * sn;
const hoop = (x, r, t, n = 96) => range(n, (i) => spot(x, r, (i / n) * TAU, t));
/** The outline of a round thing seen at a slant, from its profile [[x, r], ...]. */
function hull(profile, [sn, cs], n = 96) {
  return range(n, (i) => { const a = (i / n) * TAU, u = Math.cos(a), v = Math.sin(a); let best = -Infinity, p; for (const [x, r] of profile) { const l = Math.hypot(r * sn * u, r * v) || 1e-9, h = x * cs * u + l; if (h > best) { best = h; p = [x * cs + ((r * sn) ** 2 * u) / l, (r * r * v) / l]; } } return p; });
}
/** A line that thins from w0 to w1, as a shape. */
function taper(pts, w0, w1) {
  const n = pts.length - 1, off = (i, s) => { const d = unit(sub(pts[Math.min(n, i + 1)], pts[Math.max(0, i - 1)])); return add(pts[i], perp(d), (s * lerp(w0, w1, i / n)) / 2); };
  return [...range(n + 1, (i) => off(i, 1)), ...range(n + 1, (i) => off(n - i, -1))];
}
/** The depth of the clear front of the eye, r out from the middle. */
const dome = (E) => { const f = E.front.pts(60).filter((p) => p[1] >= -1e-6).sort((a, b) => a[1] - b[1]); return (r) => { let i = f.findIndex((p) => p[1] >= r); if (i < 1) i = i ? f.length - 1 : 1; const [p, q] = [f[i - 1], f[i]]; return lerp(p[0], q[0], clamp((r - p[1]) / (q[1] - p[1] || 1))); }; };

/** The white ball and the nerve behind it. */
function white(g, look, E, t, sun) {
  const cs = t[1], d = E.disc, bone = look.bone, c = [sun[0] * 76, sun[1] * 76], n0 = [d[0] * cs, d[1]], n3 = [(d[0] + 760) * cs, d[1] + 128], run = cubic(n0, [n0[0] + 120 * cs, n0[1] + 50], [n3[0] - 420 * cs, n3[1] - 4], n3, 40);
  if (cs > 0.1) {
    const side = (s) => range(41, (i) => { const q = unit(sub(run[Math.min(40, i + 1)], run[Math.max(0, i - 1)])); return add(run[i], perp(q), s); });
    g.poly([...side(17), ...side(-17).reverse()], { fill: shade(bone, -0.42), stroke: look.edge, width: 1.3 }).poly([...side(-16), ...side(-3).reverse()], { fill: shade(bone, -0.16) }).poly([...side(-13), ...side(-8).reverse()], { fill: shade(bone, 0.06) });
    g.line([-10, -5, 0, 5, 10].map((s) => side(s)), { stroke: shade(bone, -0.66), width: 1, alpha: 0.6 });
  }
  g.circle([0, 0], WALL, { fill: g.radial([0, 0], WALL * 1.04, [[0, shade(bone, 0.55)], [0.22, shade(bone, 0.24)], [0.56, shade(bone, -0.08)], [0.84, shade(bone, -0.36)], [0.95, shade(bone, -0.5)], [1, shade(bone, -0.42)]], c), stroke: look.edge, width: 1.3 });
}
/** Fine red vessels on the white, branching as they come forward and stopping short of the iris. */
function veins(g, look, t) {
  const line = (x0, a0, len, bend, i, w) => {
    const pts = range(19, (j) => { const u = j / 18, x = x0 - len * u, a = a0 + bend * u + 0.06 * Math.sin(u * 5 + i * 1.7) + 0.028 * Math.sin(u * 12 + i * 2.9), r = Math.sqrt(Math.max(0, (WALL * 0.996) ** 2 - x * x)); return { p: spot(x, r, a, t), z: toward(x, r, a, t), x, a }; });
    const seen = pts.filter((q) => q.z > 24); if (seen.length > 3) g.poly(taper(seen.map((q) => q.p), w, w * 0.3), { fill: mix(look.enamel, look.bone, 0.16), alpha: 0.62 }); return pts;
  };
  for (let i = 0; i < 15; i++) {
    const a = (i / 15) * TAU + 0.24 * (hash(i, 21) - 0.5), len = 92 + 34 * hash(i, 23), main = line(52 - 26 * hash(i, 22), a, len, 0.3 * (hash(i, 24) - 0.5), i, 1.9);
    [[5, 0.34, 44], [9, -0.3, 40], [12, 0.26, 26]].forEach(([at, turn, l], k) => { const q = main[at]; line(q.x, q.a, l * (0.8 + 0.4 * hash(i, 30 + k)), turn * (i % 2 ? 1 : -1), i * 3 + k, 1.1); });
  }
}
/** The colored iris, face on: a thin curtain of fibers around the pupil. R: its radius. p: radius of the pupil. */
export function irisFace(g, look, R, p) {
  const tint = mix(look.glass, look.iron, 0.3), warm = mix(look.brass, look.light, 0.25);
  g.circle([0, 0], R, { fill: g.radial([0, 0], R, [[0, shade(tint, -0.5)], [p / R, shade(tint, -0.55)], [p / R + 0.08, mix(tint, warm, 0.55)], [0.5, mix(tint, warm, 0.22)], [0.62, tint], [0.86, shade(tint, -0.12)], [0.95, shade(tint, -0.5)], [1, shade(tint, -0.72)]]) });
  const sets = [[mix(look.ink, look.glass, 0.35), 0.7, 0], [shade(tint, 0.38), 1.05, 1], [warm, 0.9, 2], [shade(tint, -0.62), 0.9, 3], [shade(tint, -0.3), 1.4, 4]], lines = sets.map(() => []);
  for (let i = 0; i < 340; i++) {
    const a = (i / 340) * TAU + (hash(i, 3) - 0.5) * 0.03, k = i % 5, inner = k === 2, r0 = p + 0.6 + hash(i, 4) * (inner ? 1 : R * 0.09), r1 = inner ? lerp(p, R, 0.3 + 0.2 * hash(i, 5)) : lerp(p, R, 0.72 + 0.25 * hash(i, 5)), w = 0.012 + 0.03 * hash(i, 6), f = 4 + 5 * hash(i, 7);
    lines[k].push(range(9, (j) => { const u = j / 8; return polar(lerp(r0, r1, u), a + w * Math.sin(u * f + i)); }));
  }
  [3, 4, 1, 2, 0].forEach((k) => g.line(lines[k], { stroke: sets[k][0], thick: sets[k][1], alpha: k === 0 ? 0.65 : 0.8 }));
  // gaps between the fibers, and the ruff at the edge of the pupil
  for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU + hash(i, 11) * 0.2, r = lerp(p, R, 0.5 + 0.2 * hash(i, 12)), l = R * (0.045 + 0.05 * hash(i, 13)); g.ellipse(polar(r, a), l, l * 0.34, { fill: shade(tint, -0.66), alpha: 0.65 }, a); }
  g.line(range(121, (i) => polar(p + 1.2 + 0.7 * Math.sin(i * 2.6), (i / 120) * TAU)), { stroke: shade(warm, -0.62), thick: 2 });
  g.circle([0, 0], p, { fill: look.shadow });
}
/** The whole eyeball. E: from eyeAt, looking left. */
export function outside(g, look, E, turn, { sun = SUN } = {}) {
  const t = sincos(turn), [sn, cs] = t, depth = dome(E), profile = [...range(25, (i) => [depth((57 * i) / 24), (57 * i) / 24]), [-107, 58]], edge = hull(profile, t);
  white(g, look, E, t, sun); veins(g, look, t);
  // where the white turns clear, then the iris behind its clear dome
  g.with({ clip: range(96, (i) => polar(WALL, (i / 96) * TAU)) }, () => g.ellipse([-107.4 * cs, 0], 74 * sn, 74, { fill: g.radial([-107.4 * cs, 0], 74, [[0.8, alpha(look.shadow, 0.5)], [0.87, alpha(look.shadow, 0.2)], [1, alpha(look.shadow, 0)]]) }));
  g.with({ clip: edge }, () => {
    g.poly(edge, { fill: shade(look.ground, -0.4) });
    g.with({ at: [E.pupil[0] * cs, 0], scale: [Math.max(sn, 0.02), 1] }, () => irisFace(g, look, 60, E.pupilWide * 5));
    g.poly(edge, { fill: g.linear([sun[0] * 95 - 60, sun[1] * 95], [30, 50], [[0, alpha(look.shadow, 0.55)], [0.4, alpha(look.shadow, 0.08)], [1, alpha(look.shadow, 0)]]) });
  });
  g.poly(edge, { fill: alpha(look.glass, 0.1), stroke: mix(look.glass, look.edge, 0.55), width: 1.3 });
  // a mountain and a bright sky, mirrored small in the clear front
  const on = (u, v) => { const r = Math.min(56, Math.hypot(u, v)); return spot(depth(r), r, Math.atan2(v, u), t); }, ridge = [[-41, -15], [-35, -21], [-31, -17], [-23, -31], [-17, -23], [-13, -26], [-5, -16], [0, -18], [6, -13]], sky = range(25, (i) => { const a = lerp(rad(199), rad(296), i / 24); return [48 * Math.cos(a), 46 * Math.sin(a)]; });
  const fine = (pts) => pts.flatMap((p, i) => (i ? range(5, (k) => [lerp(pts[i - 1][0], p[0], (k + 1) / 5), lerp(pts[i - 1][1], p[1], (k + 1) / 5)]) : [p]));
  g.poly([...sky, ...fine([sky.at(-1), ...[...ridge].reverse(), sky[0]]).slice(1)].map(([u, v]) => on(u, v)), { fill: g.linear(on(-20, -46), on(-14, -16), [[0, alpha(look.ink, 0.74)], [0.6, alpha(mix(look.ink, look.light, 0.4), 0.62)], [1, alpha(mix(look.ink, look.light, 0.6), 0.5)]]) });
  g.line(range(25, (i) => on(48 * Math.cos(rad(18 + i * 2.6)), 48 * Math.sin(rad(18 + i * 2.6)))), { stroke: look.ink, thick: 1.8, alpha: 0.3 });
}

/** The front half of the eyeball, cut loose behind the lens: the same drawing, up to the rim of the cut. */
export function cap(g, look, E, turn, o) {
  const t = sincos(turn), rim = range(49, (i) => spot(0, WALL, rad(-90 + (i / 48) * 180), t));
  g.with({ clip: [[-420, -WALL - 1], [0, -WALL - 1], ...rim, [0, WALL + 1], [-420, WALL + 1]] }, () => outside(g, look, E, turn, o));
  g.line(rim, { stroke: look.edge, width: 1.6 });
}
/** The vessels on the outside of the half that stays. */
export function back(g, look, turn) {
  const t = sincos(turn); g.with({ clip: [...range(49, (i) => polar(WALL, rad(-90 + (i / 48) * 180))), ...range(49, (i) => spot(0, WALL, rad(90 - (i / 48) * 180), t))] }, () => veins(g, look, t));
}

/** The back half of the eye, open like a bowl, with whatever lands on its wall.
 *  paint(put): draws the picture. size: how tall it is. spill: how far the light from one point misses.
 *   put([u, v]) turns a point of the picture, in units along the wall from its middle, into a place on the page. */
export function bowl(g, look, E, turn, { sun = SUN, paint, color = look.light, size = 40, spill = 0, glow = 1 } = {}) {
  const t = sincos(turn), [sn, cs] = t, flesh = look.enamel, bone = look.bone, pole = [RETINA * cs, 0], mouth = hoop(0, RETINA, t, 120);
  white(g, look, E, t, sun);
  const cut = (r0, r1, fill) => g.poly([hoop(0, r1, t, 120), hoop(0, r0, t, 120)], { fill, stroke: look.edge, width: 1.1, rule: "evenodd" });
  cut(114, WALL, g.linear([-WALL * sn, -60], [WALL * sn, 60], [[0, shade(bone, 0.3)], [0.5, shade(bone, 0.04)], [1, shade(bone, -0.26)]])); cut(110.3, 114, shade(flesh, -0.42)); cut(RETINA, 110.3, shade(flesh, 0.16));
  // a place on the wall, u and v degrees away from the middle of sight
  const at = (u, v) => { const q = rad(Math.hypot(u, v)), a = Math.atan2(v, u); return spot(RETINA * Math.cos(q), RETINA * Math.sin(q), a, t); }, D = 23.5;
  g.with({ clip: mouth }, () => {
    g.poly(mouth, { fill: g.radial(pole, 196, [[0, mix(look.ground, flesh, 0.66)], [0.2, mix(look.ground, flesh, 0.52)], [0.45, mix(look.ground, flesh, 0.34)], [0.75, mix(look.shadow, flesh, 0.2)], [1, mix(look.shadow, flesh, 0.1)]]) });
    const twig = (pts, w0, w1, c) => g.poly(taper(through(pts, 9).map((p) => at(...p)), w0, w1), { fill: c, alpha: 0.8 }), dark = shade(flesh, -0.5), red = shade(flesh, -0.26);
    for (const s of [-1, 1]) {
      const c = s > 0 ? dark : red, d = s > 0 ? red : dark;
      twig([[s, D], [s * 10, D - 3], [s * 19, 8], [s * 20, -10], [s * 13, -29], [s * 9, -52]], 4.2, 1, c); twig([[0, D], [s * 8, D + 9], [s * 20, D + 22], [s * 30, D + 42]], 3.8, 1.2, c);
      twig([[s, D], [s * 7, D - 5], [s * 15.5, 7], [s * 16.5, -8], [s * 19, -25], [s * 30, -45]], 2.6, 0.7, d); twig([[0, D], [s * 5, D + 12], [s * 9, D + 28], [s * 6, D + 48]], 2.6, 0.8, d);
      twig([[s * 19, 8], [s * 31, 5], [s * 46, -4], [s * 62, -8]], 2.4, 0.7, c); twig([[s * 20, -10], [s * 31, -16], [s * 41, -30]], 2, 0.6, c); twig([[s * 14, D + 15], [s * 30, D + 13], [s * 48, D + 20]], 2, 0.6, c);
      twig([[s * 16.4, 3], [s * 11.5, 1], [s * 8.5, 2]], 1.2, 0.4, d); twig([[s * 15, -13], [s * 9.5, -11], [s * 7, -7.5]], 1.2, 0.4, d); twig([[s * 13, -29], [s * 3, -34], [s * -4, -44]], 1.6, 0.5, c); twig([[s * 20, D + 22], [s * 19, D + 34], [s * 13, D + 46]], 1.5, 0.5, c);
    }
    const disc = range(40, (i) => at(4 * Math.cos((i / 40) * TAU), D + 4 * Math.sin((i / 40) * TAU))); g.poly(disc, { fill: mix(look.bone, flesh, 0.28), stroke: shade(flesh, -0.3), width: 1 }).poly(range(30, (i) => at(1.6 * Math.cos((i / 30) * TAU), D + 1.6 * Math.sin((i / 30) * TAU))), { fill: mix(look.bone, look.ink, 0.4) });
    if (paint) {
      g.glow(pole, size * 2.1, color, 0.3 * glow);
      const put = ([u, v]) => { const q = Math.hypot(u, v) / RETINA, a = Math.atan2(v, u); return spot(RETINA * Math.cos(q), RETINA * Math.sin(q), a, t); }; paint(put);
    }
    g.poly(mouth, { stroke: alpha(look.shadow, 0.5), thick: 9 });
  });
  g.line(range(31, (i) => spot(0, 118, rad(196 + i * 2.4), t)), { stroke: look.ink, thick: 2.2, alpha: 0.6 });
  if (!paint) return;
  // the lens still hangs in its place. Light from the head, the middle and the tail of the thing leaves all of it and closes in on the wall
  const from = [E.lens[0] * cs, 0], P = E.pupilWide * 5 - 1, oval = (c, a, b) => range(40, (i) => add(c, [a * Math.cos((i / 40) * TAU), b * Math.sin((i / 40) * TAU)]));
  g.with({ blend: "screen", alpha: glow, clip: [...range(49, (i) => spot(0, RETINA, rad(-90 + (i / 48) * 180), t)), [-400, RETINA], [-400, -RETINA]] }, () => { for (const v of [-0.42, 0.42, 0]) { const q = (v * size) / RETINA, to = [RETINA * Math.cos(q) * cs, RETINA * Math.sin(q)]; g.poly(wrap([...oval(from, P * sn, P), ...oval(to, spill * sn + 0.3, spill + 0.3)]), { fill: g.linear(from, to, [[0, alpha(color, 0.2)], [0.6, alpha(color, 0.3)], [1, alpha(color, spill > 2 ? 0.26 : 0.75)]]) }); } });
  jelly(g, look, E, t, sun, 0.55);
}
/** The outline that wraps a set of points. */
function wrap(pts) {
  const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), side = (list) => { const h = []; for (const q of list) { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (q[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (q[0] - h.at(-2)[0]) <= 0) h.pop(); h.push(q); } return h.slice(0, -1); };
  return [...side(p), ...side(p.reverse())];
}

/** The lens on its threads inside the ring of muscle, with the white of the eye and the iris taken away.
 *  E gives the shape of the lens. squeeze: 0 the muscle rests, 1 it pulls as hard as it can. */
export function sling(g, look, E, turn, squeeze, { sun = SUN } = {}) {
  const t = sincos(turn), flesh = look.enamel, N = 72, inner = lerp(66, 57, squeeze), mid = lerp(82, 74, squeeze), out = lerp(101, 97, squeeze), at = (x, r, a) => spot(x, r, a, t);
  const ring = (x, r, wave = 0, n = N * 6) => range(n, (i) => { const a = (i / n) * TAU; return at(x, r + wave * Math.abs(Math.cos((a * N) / 2)) ** 1.5, a); });
  const lit = g.linear([sun[0] * 110, sun[1] * 110], [-sun[0] * 110, -sun[1] * 110], [[0, shade(flesh, 0.16)], [0.45, shade(flesh, -0.14)], [1, shade(flesh, -0.5)]]), dim = shade(flesh, -0.62);
  g.with({ at: [-40 * t[1], 0], scale: [Math.max(t[0], 0.02), 1], alpha: 0.9 }, () => g.circle([0, 0], out * 1.35, { fill: g.radial([0, 0], out * 1.35, [[0.4, alpha(look.shadow, 0.6)], [1, alpha(look.shadow, 0)]]) }));
  // the back of the ring, then its near face: muscle outside, soft folds inside
  const tail = -52; g.poly(hull([[tail, out - 3], [-70, out], [-88, out]], t, 140), { fill: g.linear([0, -out], [0, out], [[0, shade(flesh, -0.3)], [0.5, shade(flesh, -0.5)], [1, shade(flesh, -0.66)]]), stroke: look.edge, width: 1.3 });
  g.poly(ring(-88, mid, 0, 140), { fill: mix(look.ground, look.shadow, 0.55) });
  g.with({ clip: ring(-88, mid, 0, 140) }, () => g.poly([ring(tail, mid + 2, 0, 140), ring(tail, inner + 5, 5)], { fill: dim, stroke: look.edge, width: 1.2, rule: "evenodd" }));
  g.poly([ring(-88, out), ring(-88, mid)], { fill: lit, stroke: look.edge, width: 1.3, rule: "evenodd" });
  g.line(range(7, (i) => [...ring(-88, lerp(mid + 2.6, out - 2.4, i / 6), 0, 120), at(-88, lerp(mid + 2.6, out - 2.4, i / 6), 0)]), { stroke: shade(flesh, -0.55), width: 1, alpha: 0.75 });
  // threads: straight when they pull, loose when they don't
  const eq = E.lensHalf * 10, xl = -(E.xl - E.lensT * 0.42) * 10, wave = [];
  for (let i = 0; i < N; i++) for (const s of [-1, 1]) { const a = ((i + 0.5) / N) * TAU, x1 = xl + s * 5.5; wave.push(range(13, (j) => { const u = j / 12, sag = squeeze * Math.sin(u * Math.PI) * (1.9 * Math.sin(u * 10 + i * 1.3 + s) + 1.6 * (hash(i, 31 + s) - 0.5)); return at(lerp(-84, x1, u), lerp(inner + 5, eq - (s < 0 ? 2.5 : 1), u), a + sag / 62); })); }
  g.line(wave, { stroke: look.edge, thick: 1.7, alpha: 0.6 }).line(wave, { stroke: look.bone, thick: 0.85, alpha: 0.95 });
  g.poly([ring(-88, mid + 0.4), ring(-85, inner, 7)], { fill: lit, stroke: look.edge, width: 1.2, rule: "evenodd" });
  g.line(range(N, (i) => { const a = (i / N) * TAU; return [at(-86, inner + 7.6, a), at(-88, mid - 1, a)]; }), { stroke: shade(flesh, 0.35), width: 1.2, alpha: 0.55 }).line(range(N, (i) => { const a = ((i + 0.5) / N) * TAU; return [at(-86, inner + 1, a), at(-88, mid - 2, a)]; }), { stroke: shade(flesh, -0.6), width: 1.2, alpha: 0.8 });
  jelly(g, look, E, t, sun);
}
/** The lens as a clear solid. */
function jelly(g, look, E, t, sun, solid = 1) {
  const F = E.lensFront.pts(28).map(([x, y]) => [x, Math.abs(y)]), B = E.lensBack.pts(28).map(([x, y]) => [x, Math.abs(y)]), shape = hull([...F, ...B], t, 120), m = [E.lens[0] * t[1], 0], H = E.lensHalf * 10, line = mix(look.glass, look.ink, 0.5), c = add(m, [sun[0] * 30 * t[0] - 10 * t[1], sun[1] * 30]);
  if (solid === 1) g.poly(shape, { fill: mix(look.ground, look.shadow, 0.4) });
  g.poly(shape, { fill: g.radial(m, H * 1.05, [[0, alpha(look.glass, 0.72 * solid)], [0.4, alpha(look.glass, 0.5 * solid)], [0.78, alpha(look.glass, 0.34 * solid)], [0.94, alpha(look.glass, 0.62 * solid)], [1, alpha(mix(look.glass, look.ink, 0.4), 0.8 * solid)]], c), stroke: line, width: 1.6 });
  // its layers, like an onion
  for (const [k, a] of [[0.8, 0.22], [0.6, 0.26], [0.38, 0.3]]) g.with({ at: m, scale: k }, () => g.poly(shape.map((p) => [p[0] - m[0], p[1]]), { stroke: look.ink, width: 1, alpha: a, fill: alpha(look.glass, 0.09) }));
  const near = (r) => F.reduce((b, q) => (Math.abs(q[1] - r) < Math.abs(b[1] - r) ? q : b)), shine = (r, a0, a1, w, al) => g.line(range(19, (i) => { const a = lerp(a0, a1, i / 18); return spot(near(r)[0], r, a, t); }), { stroke: look.ink, thick: w, alpha: al });
  shine(H * 0.72, rad(196), rad(262), 4.2, 0.62); shine(H * 0.72, rad(268), rad(278), 4.2, 0.62); shine(H * 0.82, rad(20), rad(70), 1.8, 0.3);
}
/** The outline of a lens cut from the side, for a ghost of its other shape. */
export const lensEdge = (E) => { const f = E.lensFront.pts(24), b = E.lensBack.pts(24), gap = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]); return [...f, ...(gap(f.at(-1), b[0]) < gap(f.at(-1), b.at(-1)) ? b : b.reverse())]; };

/** A blade of grass along a line, w wide at the root and pointed at the tip. */
function blade(g, look, pts, w, color) {
  const run = through(pts, 12), n = run.length - 1, wide = (i) => w * Math.sin(Math.acos(clamp(i / n) ** 2.4)), off = (i, s) => add(run[i], perp(unit(sub(run[Math.min(n, i + 1)], run[Math.max(0, i - 1)]))), s * wide(i));
  const left = range(n + 1, (i) => off(i, -1)), right = range(n + 1, (i) => off(i, 1));
  g.poly([...left, ...[...right].reverse()], { fill: color, stroke: look.edge, width: 1.2 }).poly([...run, ...[...right].reverse()], { fill: shade(color, -0.3) }).line(run, { stroke: shade(color, 0.4), width: 1.1, alpha: 0.7 });
}
/** A ladybug from the side, climbing the right side of a blade of grass. The top of its back is at 0,0. It is 10 mm long. */
export function ladybug(g, look) {
  const red = look.enamel, dark = shade(look.iron, -0.74), green = mix(look.glass, look.iron, 0.45), ink = { stroke: look.edge, width: 1.3 };
  blade(g, look, [[-128, 420], [-112, 220], [-92, 60], [-86, -60], [-100, -170], [-138, -250]], 6, shade(green, -0.46));
  blade(g, look, [[-78, 420], [-74, 200], [-71, 60], [-70, -60], [-62, -150], [-40, -215], [2, -262]], 10.5, green);
  g.with({ rot: Math.PI / 2 }, () => g.with({ at: [-12, 44] }, () => {
    for (const leg of [[[-30, 0], [-38, 7], [-40, 16], [-47, 17]], [[-4, 4], [-4, 11], [-13, 17], [-20, 17]], [[24, 4], [32, 9], [36, 17], [43, 17]]]) { const l = through(leg, 6); g.line(l, { stroke: look.edge, thick: 5.4 }).line(l, { stroke: dark, thick: 3.4 }); }
    g.poly(through([[-32, -8], [-20, 5], [4, 10], [30, 9], [50, 2], [40, -8], [-32, -8]], 8), { fill: dark, ...ink });
    // head, feelers, and the dark shield behind them with its white corner
    for (const a of [[[-56, -10], [-63, -20], [-72, -22]], [[-58, -6], [-67, -11], [-76, -10]]]) g.line(through(a, 6), { stroke: look.edge, thick: 2.4 }).circle(a[2], 2.6, { fill: look.edge });
    g.poly(through([[-46, -16], [-56, -15], [-62, -7], [-59, 1], [-48, 3], [-42, -4], [-46, -16]], 7), { fill: dark, ...ink }).ellipse([-55, -8], 2.6, 3.4, { fill: look.bone }, 0.3);
    g.poly(through([[-28, -31], [-40, -26], [-51, -13], [-50, -1], [-30, 0], [-28, -31]], 8), { fill: dark, ...ink }).poly(through([[-40, -23], [-48, -13], [-48, -3], [-41, -5], [-36, -15], [-40, -23]], 7), { fill: look.bone });
    // the round red wing case and its spots
    const shell = [...through([[-34, -3], [-35, -16], [-26, -31], [-9, -42], [12, -44], [33, -35], [47, -18], [53, -1]], 9), ...through([[53, -1], [40, 1], [10, 0], [-34, -3]], 6)];
    g.poly(shell, { fill: g.radial([4, -14], 62, [[0, shade(red, 0.4)], [0.28, shade(red, 0.1)], [0.62, shade(red, -0.16)], [1, shade(red, -0.52)]], [-14, -22]), ...ink });
    g.with({ clip: shell }, () => { for (const [x, y, a, b, r] of [[-26, -31, 9, 5, -0.7], [4, -27, 10.5, 9, 0], [-10, -9, 7, 6.5, 0], [33, -17, 8, 9, 0.5], [22, -43, 8, 3.4, 0.3]]) g.ellipse([x, y], a, b, { fill: shade(look.edge, 0.03) }, r); g.line(through([[-29, -4], [10, -3.4], [50, -4]], 8), { stroke: shade(red, -0.6), thick: 2, alpha: 0.7 }); });
    g.line(through([[-24, -23], [-17, -31], [-6, -36.6]], 8), { stroke: look.ink, thick: 3.6, alpha: 0.8 }).line(through([[0, -38.6], [6, -39.6]], 4), { stroke: look.ink, thick: 3.4, alpha: 0.8 });
  }));
}
/** The ladybug as the eye sees it, from above on its blade of grass, painted through put. k: how big one unit is drawn. faint: how far its spots have washed out, when the light of each is spread wide. */
export function bug(g, look, put, k = 1, fine = true, faint = 0) {
  const red = look.enamel, green = mix(look.glass, look.iron, 0.42), dark = shade(look.edge, 0.03), P = (pts) => pts.map(put), oval = (x, y, a, b, r = 0, from = 0, to = TAU) => P(range(33, (i) => { const q = lerp(from, to, i / 32), u = a * Math.cos(q), v = b * Math.sin(q); return [x + u * Math.cos(r) - v * Math.sin(r), y + u * Math.sin(r) + v * Math.cos(r)]; }));
  const edge = (x, y0, y1) => range(25, (i) => [x * Math.sqrt(1 - Math.abs(i / 12 - 1) ** 5), lerp(y0, y1, i / 24)]);
  const fade = (c) => g.linear(put([0, -170]), put([0, 170]), [[0, alpha(c, 0)], [0.24, alpha(c, 0.9)], [0.76, alpha(c, 0.9)], [1, alpha(c, 0)]]);
  g.poly(P([...edge(-12, -170, 170), ...edge(12, -170, 170).reverse()]), { fill: fade(green) }).poly(P([...edge(0, -170, 170), ...edge(12, -170, 170).reverse()]), { fill: fade(shade(green, -0.32)) });
  if (fine) g.line([-1, 1].flatMap((s) => [-22, 4, 26].map((y) => P([[s * 24, y], [s * 44, y + (y - 4) * 0.34 - 4], [s * 50, y + (y - 4) * 0.5]]))), { stroke: dark, thick: 4.6 * k });
  if (fine) g.line([-1, 1].map((s) => P([[s * 5, -56], [s * 12, -66], [s * 19, -68]])), { stroke: dark, thick: 2.6 * k });
  g.poly(oval(0, -52, 12, 8), { fill: dark }).poly(oval(0, -38, 25, 14), { fill: dark }); for (const s of [-1, 1]) g.poly(oval(s * 18, -40, 5.4, 7.6, s * 0.5), { fill: look.bone });
  g.poly(oval(0, 8, 39, 43), { fill: shade(red, -0.12) }).poly(oval(-6, 2, 30, 34), { fill: red }).poly(oval(-13, -8, 15, 18), { fill: shade(red, 0.24) });
  g.line(P([[0, -35], [0, 51]]), { stroke: dark, thick: 2.4 * k }).poly(oval(0, -27, 7.5, 7), { fill: dark });
  for (const s of [-1, 1]) for (const [x, y, r] of [[19, -7, 8], [25, 16, 7.6], [11, 29, 7]]) g.poly(oval(s * x, y, r, r), { fill: mix(dark, shade(red, -0.2), faint) });
}
