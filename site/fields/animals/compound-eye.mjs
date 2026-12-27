// A housefly, face on. Its eye is a dome of about 3,400 lenses, and every one of them is drawn. Each lens tops a narrow tube that sees one spot,
// so the colors on the dome are worked out by following a line from each lens to whatever it points at.
// The eye is 100 units in radius (about half a millimeter in life), so 1 unit is about 5.5 thousandths of a millimeter there. The bird is drawn small: only its angles count.
import { clamp, hash, lerp, phase, polar, range, smooth, spread, through, TAU } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { beeEater, grass, mark, skin } from "./parts.mjs";
import LOOK from "./look.mjs";

const R = 100, STEP = 0.0462, EYE = [-104, 0]; // STEP: the angle between one tube and the next, 2.65 degrees
// ---- Every lens: a honeycomb laid over half a ball with no stretching of areas. A direction is [right, down, toward the reader].
const lay = ([x, y]) => { const r = Math.hypot(x, y), th = 2 * Math.asin(Math.min(1, r / 2)), k = r ? Math.sin(th) / r : 1; return [x * k, y * k, Math.cos(th)]; };
const LENSES = range(75, (j) => range(65, (i) => { const c = [STEP * (i - 32 + (j % 2) / 2), STEP * 0.8660254 * (j - 37)]; return Math.hypot(...c) > Math.SQRT2 ? null : { n: lay(c), ring: range(6, (q) => lay(polar((STEP / Math.sqrt(3)) * 0.93, ((q + 0.5) / 6) * TAU, c))), h: hash(i * 91 + j, 4) }; })).flat().filter(Boolean);
const SUN = (() => { const v = [-0.56, -0.62, 0.55], m = Math.hypot(...v); return v.map((a) => a / m); })();

// ---- What there is to see. The bird is drawn once onto a list of shapes, so the eye can ask what color any point of it is.
function tracing(look, o) {
  const shapes = [], stack = [{ s: [1, 1], at: [0, 0] }]; let clip = null;
  const put = (ring, fill) => { const { s, at } = stack.at(-1), p = ring.map(([x, y]) => [x * s[0] + at[0], y * s[1] + at[1]]), xs = p.map((q) => q[0]), ys = p.map((q) => q[1]); return { p, fill, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], clip }; };
  const fake = { px: 99, look, with(t, fn) { const b = stack.at(-1), k = t.scale ?? 1, s = Array.isArray(k) ? k : [k, k], at = t.at ?? [0, 0], old = clip; stack.push({ s: [b.s[0] * s[0], b.s[1] * s[1]], at: [b.at[0] + at[0] * b.s[0], b.at[1] + at[1] * b.s[1]] }); if (t.clip) clip = put(t.clip); fn(); clip = old; stack.pop(); return fake; },
    poly(p, q) { if (typeof q.fill === "string") shapes.push(put(p, q.fill)); return fake; }, line: () => fake, circle: () => fake, ellipse: () => fake };
  beeEater(fake, look, o); shapes.box = [0, 1, 2, 3].map((k) => (k < 2 ? Math.min : Math.max)(...shapes.map((q) => q.box[k]))); return shapes;
}
const inside = (x, y, { p, box }) => { if (x < box[0] || y < box[1] || x > box[2] || y > box[3]) return false; let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; return c; };
const onBird = (shapes, x, y) => { const b = shapes.box; if (x < b[0] || y < b[1] || x > b[2] || y > b[3]) return null; for (let i = shapes.length - 1; i >= 0; i--) if (inside(x, y, shapes[i]) && (!shapes[i].clip || inside(x, y, shapes[i].clip))) return shapes[i].fill; return null; };
/** The color of the world in a direction with nothing in the way: sky above, dry grass below. */
const around = (look, x, y) => { const k = Math.round(1000 * hash(Math.round(x * 60), 8)) / 1000; return y > 0.34 + 0.3 * k ? (k > 0.4 ? shade(look.tawny, -0.25) : shade(look.tawny, -0.48)) : y > 0.24 + 0.24 * k ? mix(look.tawny, look.honey, 0.35) : [mix(look.ground, look.ember, 0.3), mix(look.ground, look.ember, 0.16), look.ground, mix(look.ground, look.bone, 0.2), mix(look.ground, look.bone, 0.38)][Math.round(clamp(0.38 - y * 0.8) * 4)]; };
const skies = new Map(); /** What every lens sees when there is no bird, worked out once. */
const plain = (look) => skies.get(look) ?? skies.set(look, LENSES.map(({ n }) => around(look, n[0], n[1]))).get(look);

/** One eye. open: 0 shut, 1 its front half has swung up and away. see: 0 plain red, 1 every lens shows the color it sees. Returns how many lenses see the bird. */
function eye(g, look, c, { open = 0, see = 0, shapes, bird, view }) {
  const red = mix(look.carmine, look.coal, 0.34), turnBy = smooth(open) * 3.5, cs = Math.cos(turnBy), sn = Math.sin(turnBy), lift = -480 * phase(open, 0.35, 1), big = clamp((STEP * R * 0.5 / g.px - 7) / 9), cache = new Map(), out = new Map(), back = [], gleam = [], shadeSide = []; let count = 0;
  const place = ([x, y, f]) => { const Y = y + 1; return [c[0] + x * R, c[1] - R + lift + (Y * cs - f * sn) * R]; };
  const sky = plain(look); let index = -1; g.circle(c, R, { fill: shade(red, -0.62), alpha: 1 - phase(open, 0, 0.12) });
  for (const { n, ring, h } of LENSES) { index++;
    const at = place(n); if (at[0] < view[0] - 5 || at[0] > view[2] + 5 || at[1] < view[1] - 5 || at[1] > view[3] + 5) { if (!see || !shapes) continue; }
    let seen = null; if (shapes && n[2] > 0.03) { const t = bird[2] / n[2]; seen = onBird(shapes, n[0] * t - bird[0], n[1] * t - bird[1]); if (seen) count++; }
    const f = n[1] * sn + n[2] * cs, y = n[1] * cs - n[2] * sn, pts = ring.map(place); if (f < 0) { back.push(pts); continue; }
    const k = Math.round(4 * clamp(see * 2 - h)) / 4, l = n[0] * SUN[0] + y * SUN[1] + f * SUN[2], tone = Math.round(clamp((l + 0.35) / 1.35) * 36), dark = open === 0 && !k ? (f > 0.99 ? 2 : f > 0.976 ? 1 : 0) : 0, what = k ? seen ?? sky[index] : "", key = what + k + "|" + tone + dark;
    let color = cache.get(key); if (!color) { const u = tone / 36; color = shade(mix(red, what || red, k * 0.93), lerp(-0.6, 0.2, u) * lerp(1, 0.72, k) - dark * 0.13); if (u > 0.92) color = mix(color, look.bone, (u - 0.9) * 2.6 * (1 - 0.6 * k)); cache.set(key, color); }
    if (!out.has(color)) out.set(color, []); out.get(color).push(pts);
    if (big && f > 0.2) { const q = pts.map(([X, Y]) => [lerp(at[0], X, 0.78), lerp(at[1], Y, 0.78)]), i = [[lerp(at[0], q[3][0], 0.62), lerp(at[1], q[3][1], 0.62)], [lerp(at[0], q[4][0], 0.62), lerp(at[1], q[4][1], 0.62)]]; gleam.push([q[2], q[3], q[4], i[1], i[0]]); const r = pts.map(([X, Y]) => [lerp(at[0], X, 0.72), lerp(at[1], Y, 0.72)]); shadeSide.push([pts[5], pts[0], pts[1], pts[2], r[2], r[1], r[0], r[5]]); }
  }
  if (back.length) g.poly(back, { fill: shade(red, -0.42), stroke: shade(red, -0.62), width: 0.8 });
  for (const [color, list] of out) if (list.length) g.poly(list, { fill: color });
  if (big) g.poly(shadeSide, { fill: look.edge, alpha: 0.2 * big }).poly(gleam, { fill: look.bone, alpha: 0.42 * big });
  g.circle(c, R, { stroke: look.edge, width: 1.6, alpha: 1 - phase(open, 0, 0.12) });
  return count;
}

const ACROSS = range(13, (i) => 0.94 * Math.sin(((i - 6) / 6) * 1.5708));
/** The eye cut through the middle: a fan of tubes, each with a lens, a clear cone and one thin rod, wrapped in dark walls. */
const TUBES = range(89, (i) => Math.PI + (i - 44) * STEP);
function section(g, look, c, rods, { glow = 0 }) {
  const at = (r, a) => polar(r, a, c), wall = mix(look.carmine, look.coal, 0.78), w = STEP / 2, flesh = shade(look.tawny, -0.12), nerve = mix(look.bone, look.honey, 0.25);
  g.circle(c, R - 2.6, { fill: flesh, stroke: look.edge, width: 1.4 });
  g.poly([...range(60, (i) => at(R - 3, lerp(TUBES[0] - w, TUBES[88] + w, i / 59))), ...range(60, (i) => at(50, lerp(TUBES[88] + w, TUBES[0] - w, i / 59)))], { fill: look.coal });
  g.poly(TUBES.map((a) => [at(95, a - w * 0.86), at(95, a + w * 0.86), at(51, a + w * 0.8), at(51, a - w * 0.8)]), { fill: wall });
  g.poly(TUBES.map((a) => [at(95, a - w * 0.86), at(95, a - w * 0.62), at(51, a - w * 0.5), at(51, a - w * 0.8)]), { fill: shade(wall, 0.16) });
  g.poly(TUBES.map((a) => [at(95, a - w * 0.84), at(95, a + w * 0.84), at(92, a + w * 0.7), at(87.4, a + w * 0.2), at(87.4, a - w * 0.2), at(92, a - w * 0.7)]), { fill: mix(look.bone, look.honey, 0.42), stroke: look.edge, width: 0.6 });
  TUBES.forEach((a, i) => g.poly([at(87.6, a - w * 0.2), at(87.6, a + w * 0.2), at(51, a + w * 0.3), at(51, a - w * 0.3)], { fill: rods[i], stroke: look.edge, width: 0.6 }));
  if (glow > 0) g.poly([at(87.6, Math.PI - w * 0.2), at(87.6, Math.PI + w * 0.2), at(lerp(87.6, 51, glow), Math.PI + w * 0.28), at(lerp(87.6, 51, glow), Math.PI - w * 0.28)], { fill: shade(look.carmine, 0.12) });
  g.poly(TUBES.map((a) => [...ACROSS.map((k) => at(100.8 - 1.9 * k ** 4, a + w * k)), ...ACROSS.map((k) => at(93.6 + 1.9 * k * k, a - w * k))]), { fill: look.bone, stroke: look.edge, width: 0.9 });
  g.poly(TUBES.map((a) => [at(99.9, a + w * 0.2), at(99.2, a + w * 0.66), at(97.4, a + w * 0.62), at(98.2, a + w * 0.2)]), { fill: shade(look.bone, 0.6) });
  g.poly([...range(50, (i) => at(51, lerp(TUBES[0] - w, TUBES[88] + w, i / 49))), ...range(50, (i) => at(43, lerp(TUBES[88] + w, TUBES[0] - w, i / 49)))], { fill: mix(look.tawny, look.bone, 0.38), stroke: look.edge, width: 0.9 });
  g.line(TUBES.map((a) => { const p = at(47, a), y = p[1] - c[1]; return through([at(51, a), p, at(26, a + (a > Math.PI ? 0.25 : -0.25) * Math.abs(a - Math.PI)), [c[0] + 34, c[1] + y * 0.32], [c[0] + 96, c[1] + y * 0.2]], 5); }), { stroke: nerve, width: 1 });
}

// ---- The rest of the fly
const pair = (fn) => { fn(-1); fn(1); }, flipX = (list, s) => list.map(([x, y]) => [x * s, y]);
/** off: 0 standing, 1 in the air with its wings a blur. */
function behind(g, look, off = 0) {
  const gray = mix(look.bone, look.coal, 0.5), hair = [];
  pair((s) => {
    const W = through(flipX([[86, -96], [170, -186], [300, -246], [430, -262], [486, -226], [452, -172], [340, -112], [210, -72], [110, -60]], s), 6, true); if (off > 0) for (const a of [-0.8, -0.55, -0.28]) g.with({ at: [96 * s, -82], rot: a * s * off }, () => g.poly(W.map(([x, y]) => [x - 96 * s, y + 82]), { fill: alpha(look.bone, 0.3 * off), stroke: look.edge, width: 0.8, alpha: smooth(off * 2) * 0.6 })); g.poly(W, { fill: alpha(look.bone, 0.5 - 0.15 * off), stroke: look.edge, width: 1.2 });
    g.with({ clip: W }, () => g.poly(flipX([[86, -96], [300, -246], [486, -250], [486, -262], [300, -270], [80, -110]], s), { fill: look.tawny, alpha: 0.35 }).line([[[92, -92], [190, -178], [310, -226], [480, -240]], [[92, -88], [200, -156], [330, -192], [476, -206]], [[94, -84], [200, -130], [330, -152], [420, -190]], [[98, -78], [200, -104], [330, -120]], [[214, -160], [226, -122]], [[330, -192], [344, -150]]].map((v) => through(flipX(v, s), 5)), { stroke: look.edge, width: 1.1, alpha: 0.65 }));
    for (const [k, v] of [[0, [[80, 80], [440, 38], [530, 188], [566, 224]]], [1, [[44, 98], [424, 84], [462, 192], [492, 224]]]]) leg(g, look, flipX(v, s), k ? 1 : 0.86);
  });
  const T = through([[-150, -40], [-138, -116], [-82, -166], [0, -180], [82, -166], [138, -116], [150, -40], [100, 40], [-100, 40]], 7, true);
  for (let i = 0; i < 26; i++) { const a = -Math.PI * (0.08 + 0.84 * ((i + 0.5 * hash(i, 2)) / 26)), p = [146 * Math.cos(a), -40 + 138 * Math.sin(a)], b = a + spread(i, 3) * 0.3; hair.push(mark([p, [p[0] + 13 * Math.cos(b), p[1] + 13 * Math.sin(b)], [p[0] + 24 * Math.cos(b + 0.25), p[1] + 24 * Math.sin(b + 0.25)]], (t) => 1.5 * (1 - t) + 0.15, 3)); }
  g.poly(hair, { fill: look.coal }).poly(T, { fill: g.radial([-40, -120], 210, [[0, shade(gray, 0.3)], [0.55, gray], [1, shade(gray, -0.4)]]), stroke: look.edge, width: 1.6 });
  g.with({ clip: T }, () => g.poly([-1, 1].flatMap((s) => [[26, 34, 9], [78, 96, 11]].map(([a, b, w]) => mark([[a * 0.62 * s, -184], [a * s, -130], [b * s, -30]], (t) => w * (0.55 + 0.5 * t), 5))), { fill: look.coal, alpha: 0.85 }));
}
/** A leg: thigh, shin and foot, with bristles and two small claws. */
function leg(g, look, p, k = 1, back = false) {
  const col = back ? shade(look.coal, 0.1) : look.coal, segs = [[p[0], p[1], 8, 6], [p[1], p[2], 5.2, 3.4], [p[2], p[3], 3, 2.2]], hairs = [];
  for (const [a, b, w0] of segs.slice(0, 2)) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], m = [-d[1], d[0]]; for (let i = 1; i < 11; i++) for (const s of [-1, 1]) { const q = [lerp(a[0], b[0], i / 11), lerp(a[1], b[1], i / 11)], l = (w0 + 6 + 5 * hash(i, 7)) * k; hairs.push([[q[0], q[1]], [q[0] + (m[0] * s + d[0] * 0.7) * l, q[1] + (m[1] * s + d[1] * 0.7) * l]]); } }
  g.line(hairs, { stroke: look.coal, width: 0.9 });
  segs.forEach(([a, b, w0, w1], i) => g.poly(skin(range(7, (j) => [lerp(a[0], b[0], j / 6), lerp(a[1], b[1], j / 6)]), (t) => k * (lerp(w0, w1, t) + (i < 2 ? 1.6 * Math.sin(Math.PI * t) : 0))).outline, { fill: col, stroke: look.edge, width: 1 }));
  segs.slice(0, 2).forEach(([a, b, w0]) => g.poly(mark([[a[0] - w0 * 0.25, a[1] - w0 * 0.42], [b[0] - w0 * 0.2, b[1] - w0 * 0.3]], w0 * 0.17 * k), { fill: look.bone, alpha: 0.4 }));
  const q = p[3], d = Math.sign(q[0] - p[2][0]) || 1; g.line([[q, [q[0] + d * 7, q[1] - 2], [q[0] + d * 9, q[1] + 3]], [q, [q[0] + d * 3, q[1] + 1], [q[0] + d * 3, q[1] + 5]]], { stroke: look.edge, width: 1.4 });
}
function face(g, look, t) {
  const pale = mix(look.bone, look.coal, 0.13), H = through([[-22, -100], [22, -100], [34, -50], [44, 0], [62, 44], [60, 82], [34, 106], [0, 112], [-34, 106], [-60, 82], [-62, 44], [-44, 0], [-34, -50]], 6, true), O = { stroke: look.edge, width: 1.4 };
  // the mouth: a stalk that ends in a sponge
  g.poly(through([[-15, 100], [15, 100], [12, 128], [16, 142], [-16, 142], [-12, 128]], 5, true), { fill: shade(look.tawny, -0.2), ...O }).poly(through([[-30, 146], [-18, 138], [0, 136], [18, 138], [30, 146], [26, 154], [0, 157], [-26, 154]], 5, true), { fill: mix(look.tawny, look.bone, 0.25), ...O }).line(range(9, (i) => [[(i - 4) * 5, 141], [(i - 4) * 6, 153]]), { stroke: look.edge, width: 0.8, alpha: 0.7 });
  g.poly(H, { fill: g.linear([-60, 0], [60, 0], [[0, shade(pale, 0.3)], [0.4, pale], [1, shade(pale, -0.24)]]), ...O });
  g.with({ clip: H }, () => g.poly(through([[-14, -110], [14, -110], [19, -50], [23, -12], [0, -4], [-23, -12], [-19, -50]], 5, true), { fill: look.coal }).poly([mark([[-34, 40], [-26, 74], [-14, 96]], 4), mark([[34, 40], [26, 74], [14, 96]], 4)], { fill: look.coal, alpha: 0.4 }).ellipse([0, 34], 26, 36, { fill: shade(pale, -0.3), alpha: 0.55 }));
  g.circle([0, -92], 3, { fill: mix(look.honey, look.bone, 0.5), ...O }).circle([-7, -82], 3, { fill: mix(look.honey, look.bone, 0.5), ...O }).circle([7, -82], 3, { fill: mix(look.honey, look.bone, 0.5), ...O }); // the three small single eyes on top
  const hairs = []; pair((s) => { for (let i = 0; i < 7; i++) hairs.push(mark(flipX([[25 + i * 1.8, -84 + i * 11], [15 + i, -92 + i * 11], [4 + i, -90 + i * 11]], s), (u) => 1.2 * (1 - u) + 0.15, 3)); for (let i = 0; i < 6; i++) hairs.push(mark(flipX([[52 - i * 6, 88 + i * 3], [46 - i * 6, 104 + i * 3], [i ? 34 - i * 6 : 24, 116 + i * 3]], s), (u) => (i ? 1 : 1.8) * (1 - u) + 0.15, 3)); }); g.poly(hairs, { fill: look.edge });
  pair((s) => { // the feelers: short and thick, each with a feathered bristle
    const q = through(flipX([[11, 6], [30, 2], [50, -8], [66, -26]], s), 5); g.line(q, { stroke: look.edge, width: 1.6 }).line(range(12, (i) => { const p = q[3 + i], l = 9 * Math.sin(Math.PI * (0.14 + 0.8 * (i / 12))); return [[p[0] - s * 1, p[1] - l], p, [p[0] + s * 5, p[1] + l * 0.8]]; }), { stroke: look.edge, width: 0.8 });
    g.ellipse([8 * s, -6], 6, 5, { fill: look.tawny, ...O }).poly(through(flipX([[3, -2], [13, -2], [17, 22], [14, 42], [7, 44], [3, 24]], s), 6, true), { fill: g.linear([-18, 0], [18, 0], [[0, mix(look.tawny, look.bone, 0.3)], [1, shade(look.tawny, -0.3)]]), ...O });
  });
  const rub = Math.sin(t * 5) * 7; // it cleans its front feet
  leg(g, look, [[-54, 96], [-84, 152], [-26 + rub * 0.3, 196 + rub], [22, 222 + rub]], 0.95, true); leg(g, look, [[54, 96], [84, 152], [26 - rub * 0.3, 196 - rub], [-22, 222 - rub]], 0.95);
}

/** How many tubes point at the bird while the reader holds it. */
const tally = (s) => { const shapes = tracing(LOOK, { at: [0, 0], size: s.bs, phase: 0.02, pitch: 30, climb: 2, amp: 0.62 }); return LENSES.filter(({ n }) => n[2] > 0.03 && onBird(shapes, (n[0] * s.bf) / n[2] - s.bx, (n[1] * s.bf) / n[2] - s.by)).length; };
const WORLD = { bx: -230, by: 0, bf: 0, bs: 5 }, NEAR = { bx: -284, by: -46, bf: 270, bs: 10, see: 1 };
export default {
  ask: "Does a fly see thousands of copies of everything?",
  live: true, still: 0.25,
  opening: { open: 0, see: 0, aim: 0, rays: 0, straight: 0, side: 0, bx: -760, by: -40, bf: 0, bs: 5, flap: 1, off: 0 },
  frame: [-420, -150, 560, 350], tall: [-204, -260, 330, 500],
  title: { set: {}, room: [0, 0, 1, 1] },
  beats: [
    { say: "A housefly's eye is a dome packed with lenses, about 3,400 of them. Every one is drawn here.", at: "l", set: {}, frame: [-210, -58, 116, 104], tall: [-208, -84, 104, 124] },
    { say: "The front of the dome swings away. Under each lens is a narrow tube. The tubes fan out, so no two point the same way.", at: "l", set: { open: 1, rays: 1 }, frame: [-216, -112, 236, 224], tall: [-222, -128, 210, 250] },
    { say: "Light from straight ahead goes down a tube to the thin rod in the middle. The rod senses it.", at: "bl", set: { open: 1, rays: 1, straight: 1 }, frame: [-232, -13, 62, 24], tall: [-218, -21, 44, 42] },
    { say: "Light from the side hits the dark wall and stops.", at: "bl", set: { open: 1, rays: 1, straight: 1, side: 1 }, frame: [-219, -7.5, 36, 12.6], tall: [-214, -11, 23, 21] },
    { say: "Here comes a bee-eater, drawn far too small. Each tube sees only the spot it points at, and sends one color to the brain.", at: "bl", set: { open: 1, rays: 1, aim: 1, ...WORLD }, frame: [-440, -118, 430, 226], tall: [-424, -300, 330, 460] },
    { say: "Close the dome, and paint each lens with the color its tube sees.", at: "br", set: NEAR, frame: [-560, -184, 580, 306], tall: [-428, -290, 336, 500] },
    { say: "The spots make one bird.", size: "l", at: "l", set: { see: 1, bx: -960, by: -300, bf: 1440, bs: 52 }, frame: [-207, -66, 104, 92], tall: [-210, -76, 90, 110] },
    { say: "Each spot is about as wide as your thumb at arm's length, so the picture is rough. But the two domes point almost every way at once.", at: "bl", set: { see: 1, bx: -270, by: -120, bf: 250, bs: 10 }, frame: [-560, -230, 900, 480], tall: [-400, -470, 620, 740] },
    { say: "Each tube has a spot of its own, so thousands of tubes make a single picture. A bird on the move changes spot after spot, and the fly is often gone in time.", at: "tl", set: { see: 1, off: 1, bx: -170, by: 16, bf: 330, bs: 15 }, frame: [-560, -372, 1010, 590], tall: [-440, -350, 700, 700], room: [0, 0, 1, 1] },
  ],
  play: { say: "Drag the bird toward the eye, and its picture grows on the dome. Find the place where the most tubes see it.", at: "bl", set: { ...NEAR, flap: 0, off: 0 }, frame: [-560, -190, 580, 312], tall: [-436, -290, 344, 500] },
  handles: [{ key: "bx", keys: ["bx", "by"], ranges: [[-318, -215], [-90, 40]], label: ["The bird, nearer or farther", "The bird, up or down"], value: (s) => `${tally(s)} tubes see the bird`, from: 10, at: (s) => [EYE[0] + s.bx, EYE[1] + s.by], drag: ([x, y]) => ({ bx: clamp(x - EYE[0], -318, -215), by: clamp(y - EYE[1], -90, 40) }) }],
  thumb: 6, strip: [1, 2, 4, 7],
  draw(g, s, env) {
    const { look } = env, t = env.t ?? 0.25, view = env.view, near = s.bx > -755 || s.see > 0, flies = { phase: s.flap ? t * 1.6 * s.flap : 0.02, pitch: 30, climb: 2, amp: lerp(0.62, 1, s.flap) }, bird = [s.bx, s.by, s.bf], bob = s.flap * 3 * Math.sin(t * 1.6 * TAU);
    const fly = [270 * smooth(s.off), -225 * Math.sin((Math.PI / 2) * smooth(s.off)) + 5 * s.off * Math.sin(t * 7)], held = (fn) => (s.off > 0 ? g.with({ at: fly }, fn) : fn()), seenFrom = s.off > 0 ? [view[0] - fly[0], view[1] - fly[1], view[2] - fly[0], view[3] - fly[1]] : view, toBird = [bird[0] - fly[0], bird[1] - fly[1], bird[2]];
    const shapes = near ? tracing(look, { at: [0, 0], size: s.bs, ...flies }) : null;
    {
      for (const [x, k] of [[-492, 1], [492, 1], [-566, 1.2], [566, 1.2]]) g.shadow([x, 228], 40 * k, 7, 0.5 * (1 - s.off));
      if (s.see > 0) range(18, (i) => grass(g, look, [-690 + i * 74 + 30 * spread(i, 6), 236 + 260 * (1 - phase(s.see, 0, 0.8)) + 20 * hash(i, 9)], { size: 100 + 70 * hash(i, 1), seed: i, n: 10, sway: 4 * Math.sin(t * 0.8 + i) }));
      held(() => behind(g, look, s.off));
    }
    // ---- the lines each tube looks along, running off the page
    if (s.rays > 0) g.line(TUBES.map((a) => [polar(R, a, EYE), polar(R + 620 * phase(s.rays, 0.3, 1), a, EYE)]), { stroke: look.shadow, width: 0.9, alpha: 0.42 - 0.2 * s.aim });
    const dim = mix(look.bone, look.tawny, 0.55), hits = [];
    if (s.open > 0) {
      const rods = TUBES.map((a, i) => { if (!s.aim) return dim; const d = [Math.cos(a), Math.sin(a)]; let seen = null; if (shapes && Math.abs(i - 44) < 22) for (let r = R + 4; r < 470 && !seen; r += 2.5) { seen = onBird(shapes, d[0] * r - s.bx, d[1] * r - s.by); if (seen) hits.push([a, r, seen]); } return mix(dim, seen ?? around(look, d[0], d[1]), phase(s.aim, 0.8, 1)); });
      if (hits.length) for (const [a, r, color] of hits) { const end = lerp(r, R, phase(s.aim, 0.66, 0.96) * smooth((470 - r) / 110)); g.poly([polar(r, a - STEP * 0.45, EYE), polar(r, a + STEP * 0.45, EYE), polar(end, a + STEP * 0.42, EYE), polar(end, a - STEP * 0.42, EYE)], { fill: color, alpha: 0.72 * phase(s.aim, 0.6, 0.8) }); }
      section(g, look, EYE, rods, { glow: phase(s.straight, 0.6, 1) * (1 - phase(s.aim, 0, 0.4)) });
      if (s.straight > 0 || s.side > 0) light(g, look, s, t);
    }
    let count = 0;
    if (s.open < 1) held(() => { count = eye(g, look, EYE, { open: s.open, see: s.see, shapes, bird: toBird, view: seenFrom }); });
    held(() => { if (seenFrom[2] > 30) eye(g, look, [-EYE[0], 0], { see: s.see, shapes, bird: [toBird[0] + 2 * EYE[0], toBird[1], s.bf], view: seenFrom }); face(g, look, t); });
    if (near) beeEater(g, look, { at: [EYE[0] + s.bx, EYE[1] + s.by + bob * (s.open > 0 ? 0 : 0.4)], size: s.bs, ...flies });
    if (env.hands) g.label(count + (count === 1 ? " tube" : " tubes"), env.tall ? [Math.max(EYE[0] + s.bx - 40, env.view[0] + 74 * g.px), EYE[1] + s.by + 58 * g.px] : env.low ? [EYE[0] + s.bx - 96, EYE[1] + s.by + 62] : [EYE[0] + s.bx - 114, EYE[1] + s.by - 34], { size: env.tall ? 26 : 27, serif: true, color: look.ink, anchor: "middle" });
  },
  notes: {
    answer: "No. Each lens in a fly's eye sits on a narrow tube that sees one small spot, the one it points at. The tubes fan out, so each reports a different spot. A housefly's eye has about 3,400 of them. Put together, the spots make one rough picture of nearly everything around the fly.",
    meet: [
      ["Swatting a fly", "A fly's eyes react far faster than ours. Blowflies can follow a light that flickers more than 200 times a second, so your hand seems to come slowly."],
      ["A praying mantis", "A dark dot on its eye seems to follow you around. You are looking straight down the few tubes that point at you, and light that goes in there does not come back."],
      ["A dragonfly", "It hunts in the air and needs a finer picture, so a big one has close to 30,000 tubes in each eye."],
      ["Inside a fly's tube", "Around the rod in the middle stand six more, not drawn here. Each looks at the spot a neighboring tube points at. The fly's nerves add up the rods that share a spot, which helps in poor light."],
    ],
    number: ["1 meter", "How wide a human head's compound eyes would have to be, at the least, to see as sharply as our own eyes do."],
    wrong: ["A fly sees thousands of tiny copies of the same picture.", "Each tube sends the brain one spot of light and color. Thousands of different spots make a single picture."],
    about: { name: "Compound eye", wiki: "https://en.wikipedia.org/wiki/Compound_eye" }, see: ["optics/eye", "optics/pinhole-camera", "optics/cone-cells", "design/vector-and-pixel"],
  },
};
/** Two lots of light arriving at one lens: red from straight ahead, which reaches the rod, and blue from the side, which ends on the wall. */
function light(g, look, s, t) {
  const [x0] = EYE, at = (r, y) => [x0 - r, y], run = (pts, color, k) => { if (k <= 0) return; const all = pts.slice(1).map((p, i) => Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1])), len = all.reduce((a, b) => a + b, 0) * k, out = [pts[0]]; let left = len; for (let i = 0; i < all.length && left > 0; i++) { const u = Math.min(1, left / all[i]); out.push([lerp(pts[i][0], pts[i + 1][0], u), lerp(pts[i][1], pts[i + 1][1], u)]); left -= all[i]; } g.line(out, { stroke: color, thick: 0.34, alpha: 0.5 }).line(out, { stroke: color, thick: 0.42, dash: [2.2, 2.2], dashAt: -t * 9, cap: "round" }); };
  const a = phase(s.straight, 0.1, 1), b = phase(s.side, 0.1, 1), fade = 1 - phase(s.aim, 0, 0.35);
  if (fade <= 0) return;
  g.with({ alpha: fade }, () => {
    for (const y of [-1.35, 0, 1.35]) run([at(190, y), at(99.6, y), at(94.2, y * 0.8), at(87.6, y * 0.1), at(53, y * 0.12)], shade(look.carmine, 0.06), a);
    for (const y of [-1.2, 0.1, 1.4]) run([at(99.6 + 80, y - 80 * Math.tan(0.3)), at(99.6, y), at(94.2, y * 0.7 + 1.1), at(90.6, 1.86 + y * 0.12)], look.river, b);
  });
}
