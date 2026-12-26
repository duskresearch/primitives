// The horizon as a ring, seen from straight above whoever stands in the middle. Every place on it has an azimuth and a
// height above the skyline. `ring(open)` returns H(azimuth, height), which can also cut the ring at north and lay it flat.
import { TAU, clamp, deg, hash, lerp, mod, noise2, P, phase, polar, rad, range, smooth, through } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";

export const R = 320, IN = 168, OUT = 224; // the skyline, and the two edges of the dial
const EYE = 26000; // sets how far below the skyline a point on the ground appears: nearer is lower

/** Places in meters, [east, south], from where the walker first stands. */
const at = (azimuth, d) => [d * Math.sin(rad(azimuth)), -d * Math.cos(rad(azimuth))];
export const THINGS = [
  { name: "Ship", p: at(84, 2600), s: 0.62 }, { name: "Village", p: at(176, 1500), s: 0.9 }, { name: "Church", p: at(148, 1200), s: 0.95 },
  { name: "Lighthouse", p: at(64, 1000), s: 1.02 }, { name: "Windmill", p: at(285, 900), s: 1 }, { name: "Pines", p: at(214, 700), s: 0.95 }, { name: "Barn", p: at(252, 820), s: 0.8 },
];
/** The azimuth of p from a walker `north` meters up the road, and how far away it is. */
export const sight = (p, north = 0) => { const x = p[0], y = p[1] + north; return { az: mod(deg(Math.atan2(x, -y)), 360), d: Math.hypot(x, y) }; };
export const LIGHT = THINGS[3], MILL = THINGS[4];

export function ring(open = 0, taller = 0.5) {
  const b = Math.max(1 - open, 1e-4), r = R / b, turn = Math.PI * (1 - open), c = Math.cos(turn), s = Math.sin(turn), slide = R * (1 - open), grow = 1 + taller * open;
  const H = (az, h0 = 0) => { const h = h0 * grow, a = b * rad(az - 180), x = (r + h) * Math.sin(a), y = 2 * r * Math.sin(a / 2) ** 2 - h * Math.cos(a) - slide; return [x * c - y * s, x * s + y * c]; };
  H.tilt = (az) => b * rad(az - 180) + turn; H.open = open; H.grow = grow;
  H.band = (h0, h1, from = 0, to = 360, step = 3) => { const n = Math.max(2, Math.ceil(Math.abs(to - from) / step)), f = (h) => (typeof h === "function" ? h : () => h); return [...range(n + 1, (i) => { const q = lerp(from, to, i / n); return H(q, f(h1)(q)); }), ...range(n + 1, (i) => { const q = lerp(to, from, i / n); return H(q, f(h0)(q)); })]; };
  H.arc = (h, from = 0, to = 360, step = 2) => { const n = Math.max(2, Math.ceil(Math.abs(to - from) / step)); return range(n + 1, (i) => H(lerp(from, to, i / n), h)); };
  return H;
}
const low = (d) => Math.max(-R * 0.985, -EYE / Math.max(d, 1));
/** A ground point on the page. `near` keeps an azimuth on the same side of north as its neighbor. */
const ground = (H, p, north, near) => { const { az, d } = sight(p, north); return H(near == null ? az : near + mod(az - near + 180, 360) - 180, low(d)); };
const patch = (H, pts, north) => { const mid = sight([pts.reduce((a, q) => a + q[0], 0) / pts.length, pts.reduce((a, q) => a + q[1], 0) / pts.length], north).az; return pts.flatMap((a, i) => range(8, (k) => ground(H, P(a, pts[(i + 1) % pts.length], k / 8), north, mid))); };

const SHORE = through([[1500, -2300], [1180, -1500], [880, -900], [800, -620], [960, -520], [985, -400], [820, -330], [660, -90], [650, 220], [820, 600], [1350, 1100], [2600, 1750]], 6);
const FIELDS = [[[-1010, -640], [-420, -560], [-360, -300], [-760, -60]], [[-270, 330], [-170, 720], [-720, 940], [-880, 450]], [[190, 310], [560, 470], [640, 940], [160, 860]], [[170, -760], [560, -800], [620, -1240], [190, -1330]], [[-210, -960], [-820, -900], [-900, -1500], [-220, -1540]], [[190, 40], [500, 110], [560, -420], [210, -430]], [[-190, 120], [-620, 210], [-560, -180], [-200, -230]]];
const SCATTER = range(230, (i) => { const a = hash(i, 71) * TAU, d = 190 + 2300 * hash(i, 72) ** 1.7; return { p: [d * Math.sin(a), d * Math.cos(a) - 300], r: 4 + 5 * hash(i, 73), dark: hash(i, 74) }; }).filter(({ p }) => Math.abs(p[0]) > 60 && p[0] < 560);
const TUFTS = range(420, (i) => [(hash(i, 81) * 2 - 1) * 560, hash(i, 82) * 1900 - 1350]).filter(([x]) => Math.abs(x) > 14);

/** The whole country around the walker. o: { north: meters walked, inner: the lowest height drawn } */
export function country(g, look, H, o = {}) {
  const { north = 0, t = 0, edge = -R } = o, { px } = g, line = Math.min(1.5, 1.5);
  const wrap = H.open > 0.004 ? [0, -360, 360] : [0];
  g.with({ clip: H.open > 0.004 ? H.band(edge, 420) : undefined }, () => {
    // sky haze, then the far country
    for (const [h, a] of [[70, 0.2], [42, 0.26], [20, 0.3]]) g.poly(H.band(0, h), { fill: look.paper, alpha: a, rule: "evenodd" });
    for (const w of wrap) mountains(g, look, H, w);
    const cape = [sight(SHORE[0], north).az, sight(SHORE.at(-1), north).az];
    const away = (q) => smooth(Math.max(mod(cape[0] - q, 360) < 180 ? mod(cape[0] - q, 360) / 9 : 0, mod(q - cape[1], 360) < 180 ? mod(q - cape[1], 360) / 9 : 0));
    const roll = (k, seed) => (q) => away(q) * k * (0.55 + 0.45 * noise2(3.2 * Math.cos(rad(q)) * 2.1 + 9, 3.2 * Math.sin(rad(q)) * 2.1 + 9, seed) + 0.16 * noise2(9 * Math.cos(rad(q)), 9 * Math.sin(rad(q)), seed + 1));
    for (const [k, seed, c] of [[34, 5, mix(look.pine, look.paper, 0.5)], [21, 8, mix(look.pine, look.meadow, 0.45)]]) { g.poly(H.band(-2, roll(k, seed), 0, 360, 1.5), { fill: c, rule: "evenodd" }); g.line(range(241, (i) => H(i * 1.5, roll(k, seed)(i * 1.5))), { stroke: look.edge, width: 0.9 }); }
    // the ground, darker toward the skyline
    g.poly(H.band(-R + 0.01, 0), { fill: look.meadow, rule: "evenodd" });
    for (let i = 0; i < 6; i++) g.poly(H.band(-R + 0.01, -[8, 20, 40, 72, 120, 190][i]), { fill: shade(look.meadow, 0.32), alpha: 0.2, rule: "evenodd" });
    FIELDS.forEach((f, i) => {
      const crop = i % 3 === 0 ? look.straw : i % 3 === 1 ? mix(look.meadow, look.pine, 0.28) : mix(look.straw, look.meadow, 0.45), q = patch(H, f, north), mid = sight([(f[0][0] + f[2][0]) / 2, (f[0][1] + f[2][1]) / 2], north).az;
      g.poly(q, { fill: crop, stroke: shade(look.pine, -0.1), width: 1.3 });
      g.line(range(9, (k) => range(7, (j) => ground(H, P(P(f[0], f[1], (k + 1) / 10), P(f[3], f[2], (k + 1) / 10), j / 6), north, mid))), { stroke: shade(crop, -0.24), width: 0.8, alpha: 0.75 });
    });
    // the sea
    const shore = SHORE.map((p) => sight(p, north)), first = shore[0].az; let last = first; const coast = shore.map(({ az, d }, i) => { last = last + mod(az - last + 180, 360) - 180; return H(last, low(d) * smooth(Math.min(i, shore.length - 1 - i) / 6)); }); // both ends run out into the horizon
    g.poly([...coast, ...H.arc(0.6, last, first)], { fill: look.sea, stroke: look.edge, width: 1.3 }); g.line(coast, { stroke: look.paper, thick: 3.4, alpha: 0.85 });
    for (let i = 0; i < 46; i++) { const p = [1050 + 3200 * hash(i, 41) ** 1.4, -2300 + 3900 * hash(i, 42)], q = sight(p, north); if (q.az < first + 4 || q.az > last - 4) continue; const w = 260 / q.d * 8; g.line(H.arc(low(q.d), q.az - w * 0.5, q.az + w * 0.5, 1), { stroke: shade(look.sea, 0.45), width: 1, alpha: 0.7 }); }
    // the road runs north and south through the walker
    for (const [az, w] of [[0, wrap], [180, [0]]]) for (const k of w) { const side = (e) => range(18, (i) => { const d = 82 + 60 * (i / 17) ** 3 * 60; return H(az + k + e * deg(Math.atan(5 / d)), low(d)); }); g.poly([...side(-1), ...side(1).reverse()], { fill: look.paper, stroke: shade(look.wood, 0.1), width: 1 }); }
    if (H.open < 0.5) g.line([H(0, -R + 1), H(0, -R + 6)], { stroke: look.paper, width: 1 });
    for (const p of TUFTS) { const { az, d } = sight(p, north); if (d < 86 || d > 700) continue; const h = low(d), q = H(az, h), up = H.tilt(az), z = 760 / d; g.line([[-0.5, -1.4], [0.35, -1.7]].map(([x, y]) => [q, [q[0] + z * (x * Math.cos(up) - y * Math.sin(up)), q[1] + z * (x * Math.sin(up) + y * Math.cos(up))]]), { stroke: shade(look.pine, 0.05), width: 0.9, alpha: 0.55 }); }
    // everything that stands up, far things first
    const all = [...SCATTER.map((q) => ({ ...q, ...sight(q.p, north) })), ...THINGS.map((q) => ({ ...q, ...sight(q.p, north) }))].sort((a, b) => b.d - a.d);
    for (const q of all) {
      const h = low(q.d); if (h < (o.dial ? OUT - R + 4 : -R * 0.62) || h < edge) continue;
      const k = q.name ? q.s * Math.hypot(...q.p) / q.d : clamp(620 / q.d, 0.16, 2.4) * (q.r / 7);
      for (const w of q.az < 14 || q.az > 346 ? wrap : [0]) g.with({ at: H(q.az + w, h), rot: H.tilt(q.az + w), scale: k * H.grow }, () => (q.name ? DRAW[q.name](g, look, t) : bush(g, look, q.dark)));
    }
    CLOUDS.forEach(([az, h, z], i) => cloud(g, look, H, az, h, z, i));
  });
}

const PEAKS = [[318, 62, 13], [332, 92, 14], [24, 70, 13], [12, 104, 13], [346, 128, 15], [358, 88, 12]];
function mountains(g, look, H, w) {
  for (const [c, h, wide] of PEAKS) {
    const side = (dir, n = 9) => range(n + 1, (i) => { const u = i / n; return [c + dir * wide * u, h * (1 - u) ** 0.92 + (i && i < n ? (hash(i, c + dir) - 0.5) * h * 0.09 : 0)]; });
    const l = side(-1), r = side(1), spine = [[c, h], [c + wide * 0.1, h * 0.8], [c - wide * 0.02, h * 0.6], [c + wide * 0.14, h * 0.36], [c + wide * 0.06, 0]], pt = ([q, y]) => H(q + w, y);
    const rock = mix(look.slate, look.paper, 0.48);
    g.poly([...l.slice().reverse(), ...r.slice(1)].map(pt), { fill: rock, stroke: look.edge, width: 1.4 });
    g.poly([...spine, ...r.slice().reverse()].map(pt), { fill: shade(rock, -0.3) });
    const cap = (pts, col) => g.poly(pts.map(pt), { fill: col });
    cap([...l.slice(0, 4), [c - wide * 0.2, h * 0.76], [c - wide * 0.13, h * 0.62], [c - wide * 0.04, h * 0.74], [c + wide * 0.05, h * 0.68], [c + wide * 0.1, h * 0.8]], look.paper);
    cap([[c, h], [c + wide * 0.1, h * 0.8], [c + wide * 0.05, h * 0.68], [c + wide * 0.17, h * 0.7], [c + wide * 0.22, h * 0.6], ...r.slice(1, 4).reverse()], mix(look.paper, look.slate, 0.22));
    g.line([...l.slice().reverse(), ...r.slice(1)].map(pt), { stroke: look.edge, width: 1.4 });
  }
}
const CLOUDS = [[104, 122, 1], [40, 118, 0.75], [195, 126, 0.85], [232, 116, 1.05], [262, 106, 0.6], [304, 124, 0.7]];
function cloud(g, look, H, az, h, z, i) {
  g.with({ at: H(az, h), rot: H.tilt(az), scale: z * H.grow }, () => {
    const puffs = [[-34, 0, 11], [-18, -8, 15], [2, -13, 18], [22, -6, 14], [36, 1, 10]].map(([x, y, r], k) => [x, y, r * (0.9 + 0.2 * hash(i, k))]);
    for (const [grow, c] of [[1.3, look.edge], [0, shade(look.paper, 0.4)]]) { for (const [x, y, r] of puffs) g.circle([x, y], r + grow, { fill: c }); g.rect(-40 - grow, 0, 80 + grow * 2, 11 + grow, { fill: c, r: 6 }); }
    g.line([[[-26, 6], [8, 6]], [[14, 2], [30, 2]]], { stroke: look.rule, width: 1.3 });
  });
}
function bush(g, look, k) { const c = k > 0.5 ? look.pine : mix(look.pine, look.meadow, 0.4); g.ellipse([2, 0], 9, 2.4, { fill: look.shadow, alpha: 0.28 }).rect(-1, -6, 2, 6, { fill: look.wood }).circle([0, -11], 7.6, { fill: c, stroke: look.edge, width: 1 }).circle([-2.3, -13.4], 3.4, { fill: shade(c, 0.2) }); }
const ink = (look, w = 1.2) => ({ stroke: look.edge, width: w });
const DRAW = {
  Lighthouse(g, look) {
    g.poly([[-46, 5], [-38, -7], [-22, -13], [0, -16], [24, -12], [38, -3], [48, 6]], { fill: mix(look.slate, look.wood, 0.35), ...ink(look) }).poly([[-38, -7], [-22, -13], [0, -16], [6, -9], [-14, -4]], { fill: mix(look.meadow, look.straw, 0.3) });
    const w = (y) => lerp(12.5, 7.6, clamp((-y - 12) / 80)), wall = shade(look.paper, 0.2);
    g.poly([[-w(-12), -12], [-w(-92), -92], [w(-92), -92], [w(-12), -12]], { fill: g.linear([-13, 0], [13, 0], [[0, shade(wall, 0.1)], [0.45, wall], [1, shade(wall, -0.26)]]), ...ink(look) });
    for (const y of [-30, -62]) g.poly([[-w(y), y], [-w(y - 15), y - 15], [w(y - 15), y - 15], [w(y), y]], { fill: g.linear([-13, 0], [13, 0], [[0, look.sea], [1, shade(look.sea, -0.4)]]), ...ink(look, 0.9) });
    g.rect(-2.6, -24, 5.2, 10, { fill: look.wood, ...ink(look, 0.8) }).rect(-11, -97, 22, 5, { fill: look.slate, ...ink(look) }).rect(-6, -110, 12, 13, { fill: look.straw, ...ink(look) }).line([[[0, -110], [0, -97]]], { stroke: look.edge, width: 0.8 }).poly([[-8.5, -110], [0, -120], [8.5, -110]], { fill: look.slate, ...ink(look) }).line([[0, -120], [0, -126]], { stroke: look.edge, width: 1.4 });
    g.rect(16, -24, 20, 12, { fill: wall, ...ink(look, 1) }).poly([[14, -24], [26, -33], [38, -24]], { fill: look.wood, ...ink(look, 1) });
  },
  Church(g, look) {
    const wall = shade(look.paper, 0.1), roof = look.wood; g.ellipse([8, 1], 52, 4, { fill: look.shadow, alpha: 0.25 });
    g.rect(-6, -24, 48, 25, { fill: wall, ...ink(look) }).poly([[-6, -24], [2, -41], [36, -41], [44, -24]], { fill: roof, ...ink(look) }); for (const x of [8, 20, 32]) g.poly([[x - 2.6, -5], [x - 2.6, -15], [x, -18.5], [x + 2.6, -15], [x + 2.6, -5]], { fill: look.slate, ...ink(look, 0.7) });
    g.rect(-26, -52, 21, 53, { fill: g.linear([-26, 0], [-5, 0], [[0, shade(wall, 0.2)], [1, shade(wall, -0.16)]]), ...ink(look) }).poly([[-28, -52], [-15.5, -94], [-3, -52]], { fill: shade(roof, -0.16), ...ink(look) }).poly([[-28, -52], [-15.5, -94], [-14, -52]], { fill: shade(roof, 0.12) }).line([[[-15.5, -94], [-15.5, -104]], [[-19, -100], [-12, -100]]], { stroke: look.edge, width: 1.6 }).circle([-15.5, -40], 4.6, { fill: look.straw, ...ink(look, 0.9) }).rect(-19.5, -12, 8, 13, { fill: look.wood, r: 3, ...ink(look, 0.8) });
  },
  Windmill(g, look, t) {
    const body = shade(look.wood, 0.12); g.ellipse([6, 1], 34, 4, { fill: look.shadow, alpha: 0.25 });
    g.poly([[-19, 1], [-11, -58], [11, -58], [19, 1]], { fill: g.linear([-18, 0], [18, 0], [[0, shade(body, 0.2)], [1, shade(body, -0.34)]]), ...ink(look) }).line([[[-16.4, -18], [16.4, -18]], [[-13.6, -38], [13.6, -38]]], { stroke: shade(body, -0.45), width: 0.9 });
    g.poly(range(13, (i) => [-14 * Math.cos((i / 12) * Math.PI), -58 - 17 * Math.sin((i / 12) * Math.PI)]), { fill: look.slate, ...ink(look) }).rect(-4.5, -13, 9, 14, { fill: shade(look.wood, -0.5), ...ink(look, 0.8) }).rect(-3.5, -34, 7, 8, { fill: look.paper, ...ink(look, 0.8) });
    for (let i = 0; i < 4; i++) g.with({ at: [0, -62], rot: (i * Math.PI) / 2 + 0.38 + t * 0.35 }, () => { g.poly([[1.4, -12], [12, -12], [12, -54], [1.4, -54]], { fill: look.paper, ...ink(look, 1) }).line([[[1.4, -26], [12, -26]], [[1.4, -40], [12, -40]], [[6.7, -12], [6.7, -54]]], { stroke: shade(look.wood, 0.1), width: 0.8 }).line([[0, 0], [0, -56]], { stroke: look.edge, width: 2.4 }); });
    g.circle([0, -62], 3.4, { fill: look.brass, ...ink(look, 1) });
  },
  Village(g, look) { for (const [x, y, w, h, c] of [[-44, -3, 20, 12, 0], [24, -4, 22, 13, 0.1], [-20, 0, 24, 15, -0.1], [8, 1, 20, 12, 0.14], [42, 2, 22, 14, -0.06]]) { g.rect(x, y - h, w, h, { fill: shade(look.paper, 0.06), ...ink(look, 1) }).poly([[x - 2, y - h], [x + 4, y - h - 10], [x + w - 4, y - h - 10], [x + w + 2, y - h]], { fill: shade(look.wood, c), ...ink(look, 1) }).rect(x + w - 8, y - h - 14, 3.4, 7, { fill: look.wood, ...ink(look, 0.8) }).rect(x + 4, y - h + 4, 4, 4, { fill: look.slate }).rect(x + w - 8, y - h + 4, 4, 4, { fill: look.slate }); } },
  Barn(g, look) { g.rect(-22, -20, 44, 21, { fill: look.wood, ...ink(look) }).poly([[-25, -20], [-16, -37], [16, -37], [25, -20]], { fill: look.slate, ...ink(look) }).rect(-8, -14, 16, 15, { fill: shade(look.wood, -0.35), ...ink(look, 0.9) }).line([[[-8, -14], [8, 1]], [[8, -14], [-8, 1]]], { stroke: look.paper, width: 1 }); },
  Pines(g, look) { for (const [x, y, k] of [[-30, -4, 0.8], [18, -5, 0.86], [-12, -1, 1.12], [36, 0, 0.94], [6, 3, 1]]) { g.rect(x - 1.8 * k, y - 10 * k, 3.6 * k, 10 * k, { fill: look.wood, ...ink(look, 0.7) }); for (const [b, w, h] of [[-7, 15, 24], [-22, 12, 20], [-36, 8.5, 18]]) { const q = (u, v) => [x + u * k, y + v * k]; g.poly([q(-w, b), q(0, b - h), q(w, b)], { fill: look.pine, ...ink(look, 1) }).poly([q(-w, b), q(0, b - h), q(-w * 0.15, b)], { fill: shade(look.pine, 0.18) }); } } },
  Ship(g, look) { g.poly([[-34, -10], [-26, 4], [24, 4], [36, -11]], { fill: look.wood, ...ink(look) }).line([[[-9, -9], [-9, -68]], [[14, -9], [14, -58]]], { stroke: look.edge, width: 2 }).poly([[-7, -66], [-7, -14], [12, -14], [6, -44]], { fill: shade(look.paper, 0.2), ...ink(look, 1) }).poly([[-11, -62], [-31, -13], [-11, -13]], { fill: look.paper, ...ink(look, 1) }).poly([[16, -56], [16, -15], [33, -15]], { fill: look.paper, ...ink(look, 1) }); },
};

/** The dial. sweep 0-1 draws it round from north. */
export function dial(g, look, H, sweep = 1) {
  if (sweep < 0.004) return; const to = 360 * sweep, lo = IN - R, hi = OUT - R, face = mix(look.brass, look.paper, 0.72), all = { rule: "evenodd" };
  g.poly(H.band(lo - 3, hi + 4, 0, to), { fill: look.shadow, alpha: 0.22, ...all });
  g.poly(H.band(lo, hi, 0, to), { fill: face, ...all });
  for (const [a, b] of [[lo, lo + 5], [hi - 5, hi]]) g.poly(H.band(a, b, 0, to), { fill: look.brass, ...all });
  for (const h of [lo, lo + 5, hi - 5, hi]) g.line(H.arc(h, 0, to), { stroke: look.edge, width: h === lo || h === hi ? 1.6 : 0.8 });
  const n = Math.floor(to + 0.01), tick = (step, l, w, skip) => g.line(range(Math.floor(n / step) + 1).filter((i) => !skip || (i * step) % skip).map((i) => [H(i * step, hi - 6), H(i * step, hi - 6 - l)]), { stroke: look.edge, thick: w });
  tick(1, 6, 0.55, 5); tick(5, 9, 0.9, 10); tick(10, 13, 1.5);
  for (let q = 0; q <= n; q += 30) { if (q === 360 && H.open < 0.02) continue; g.type(String(q), H(q, lo + 18.5), 20 * H.grow, { rot: H.tilt(q), fill: look.edge, weight: 600 }); }
}
/** The walker from above, facing `aim`. */
export function walker(g, look, aim, alpha = 1) {
  g.with({ rot: rad(aim), alpha }, () => {
    g.with({ at: [7, 9] }, () => g.ellipse([0, 4], 34, 20, { fill: look.shadow, alpha: 0.26 }));
    g.poly(through([[10, -6], [9, -30], [5, -48], [11, -50], [18, -32], [24, -4]], 6, true), { fill: look.sea, ...ink(look, 1.4) }).circle([7.5, -52], 5, { fill: mix(look.straw, look.wood, 0.3), ...ink(look, 1.2) });
    g.poly(through([[-32, 2], [-26, -9], [0, -12], [26, -9], [32, 2], [24, 12], [0, 14], [-24, 12]], 6, true), { fill: look.sea, ...ink(look, 1.4) }).rect(-15, 6, 30, 21, { fill: look.wood, r: 6, ...ink(look, 1.4) }).rect(-15, 11, 30, 4, { fill: shade(look.wood, -0.35) });
    g.circle([0, 0], 21, { fill: look.straw, ...ink(look, 1.5) }).line([17.5, 14.5].map((r) => range(41, (i) => polar(r, (i / 40) * TAU))), { stroke: shade(look.straw, -0.25), width: 1 }).circle([0, 0], 11.5, { fill: shade(look.straw, 0.12), stroke: look.slate, thick: 2.6 }).ellipse([-2, -3], 4.5, 3, { fill: shade(look.straw, 0.35) });
  });
}
