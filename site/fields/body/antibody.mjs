// One germ, one Y that fits it, and the white cell that takes hold of the stems. Units: the germ is 400 thick (in life about a thousandth of a millimeter).
// The Y is the one from parts.mjs with its two real joints working: at the fork, and halfway along each arm. Both tips are placed on knobs by solving those joints.
import { TAU, add, clamp, hash, lerp, part, phase, polar, range, smooth, spread, sub, through } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import palette from "./look.mjs";
import { cell, germ, germKnobs, wax } from "./parts.mjs";

const R = 185, ARM = 0.62, WIDE = 0.38, HALF = 220, FAT = 200, SHELL = 392, THICK = 118, N = 16;
const G = { at: [0, 0], r: FAT, rot: 0.1, long: 1.1, knobs: N }, KNOBS = germKnobs(G), PAIRS = range(N / 2, (i) => bound(KNOBS[2 * i], KNOBS[2 * i + 1])), HERO = 4;
const mateOf = (tall) => ({ at: tall ? [-250, 1420] : [-1580, 800], r: FAT, rot: -0.35, long: 1.1, knobs: N, shape: "square" }), REACH = [[-2020, -700, 2880, 1600], [-960, -680, 1500, 2200]];
// the reader's grip is kept as two numbers from 0 to 1 across the free part of the page, which is wide on a desk and tall on a phone
const place = (s, tall) => { const [x, y, w, h] = REACH[tall ? 1 : 0]; return [x + s.ax * w, y + s.ay * h]; };
const wrapTo = (a, b, k) => a + Math.atan2(Math.sin(b - a), Math.cos(b - a)) * k;
/** From the fork to a tip, for the arm on side sd. */
const reach = (p, sd, r = R) => add(polar(r / 2, p.rot + sd * p.al), polar(r / 2, p.rot + sd * p.be));
/** Both tips on two neighboring knobs: the pose of the whole Y. */
function bound(a, b) {
  const mid = [(a.p[0] + b.p[0]) / 2, (a.p[1] + b.p[1]) / 2], d = sub(b.p, a.p), L = Math.hypot(...d), n = [d[1] / L, -d[0] / L], out = n[0] * Math.cos(a.dir) + n[1] * Math.sin(a.dir) > 0 ? n : [-n[0], -n[1]];
  const al = Math.asin(WIDE * 2), be = Math.asin(clamp((L / 2 - WIDE * R) / (R / 2), -1, 1));
  return { at: add(mid, out, (R / 2) * (Math.cos(al) + Math.cos(be))), rot: Math.atan2(-out[1], -out[0]), al, be, out };
}
const free = (at, rot) => ({ at, rot, al: ARM, be: ARM });
const blend = (a, b, k) => ({ at: [lerp(a.at[0], b.at[0], k), lerp(a.at[1], b.at[1], k)], rot: wrapTo(a.rot, b.rot, k), al: lerp(a.al, b.al, k), be: lerp(a.be, b.be, k) });
/** The left tip holds knob 9. two: 0 to 1 swings the right tip up onto knob 8, and the left one never lets go. */
function swing(two) {
  const K = KNOBS[9], a = free([0, 0], K.dir + Math.PI + ARM), p = blend(a, { ...PAIRS[HERO], at: [0, 0] }, two); return { ...p, at: sub(K.p, reach(p, -1)) };
}
/** Distance to a germ's skin. */
const skin = ([x, y], q = G) => { const c = Math.cos(q.rot), n = Math.sin(q.rot), dx = x - q.at[0], dy = y - q.at[1], u = dx * c + dy * n, v = -dx * n + dy * c, m = clamp(u, -HALF, HALF); return { d: Math.hypot(u - m, v) - FAT, near: [q.at[0] + m * c, q.at[1] + m * n], u, v }; };
/** The Y in the reader's hand. It turns toward the nearest germ, stops at the skin, and settles only where it fits. */
function held(s, tall) {
  const MATE = mateOf(tall), hand = place(s, tall); let p = hand; for (const q of [G, MATE]) { const h = skin(p, q), least = q === G ? 200 : 218; if (h.d < least) { const v = sub(p, h.near), l = Math.hypot(...v) || 1; p = add(h.near, [v[0] / l, v[1] / l], FAT + least); } }
  let dir = [0, 0]; for (const q of [G, MATE]) { const h = skin(p, q); dir = add(dir, sub(h.near, p), 1 / Math.max(60, h.d) ** 3); }
  const slip = clamp((360 - skin(p, MATE).d) / 142), f = free(p, Math.atan2(dir[1], dir[0]) + 0.34 * smooth(slip));
  let best = 0, far = 1e9; PAIRS.forEach((q, i) => { const d = Math.hypot(hand[0] - q.at[0], hand[1] - q.at[1]); if (d < far) { far = d; best = i; } });
  const k = smooth(clamp(1 - (far - 45) / 80)); return { pose: k > 0 ? blend(f, PAIRS[best], k) : f, on: k > 0.5 ? best : -1 };
}
const CELL = mix(palette.guard, palette.bone, 0.45), all = [0, 0, 1, 1], PLAY = [-2230, -930, 3300, 2060], PTALL = [-1130, -900, 1880, 2640];

export default {
  ask: "An antibody has no teeth and no poison. So how does it stop a germ?",
  live: true, still: 1,
  opening: { one: 0, two: 0, crowd: 0, other: 0, miss: 0, slip: 0, load: 0, come: 0, wrap: 0, gone: 0, free: 0, tie: 0, ax: 0.27, ay: 0.742, haze: 0 },
  frame: [-560, 40, 1000, 625], tall: [-290, 20, 720, 720],
  title: { set: { one: 1, two: 1 }, frame: [-500, 80, 880, 550], tall: [-117, 39, 348, 600], at: "bl", room: all },
  beats: [
    { say: "A germ swims in. Knobs stick out all over its skin, and each kind of germ has knobs of its own shape.", set: { other: 1 }, frame: [-1180, -640, 2100, 1312], tall: [-640, -1215, 1150, 2130], at: "bl", room: all },
    { say: "Every drop of your blood holds about a thousand trillion antibodies. Each one is a tiny Y, drawn about a hundred times too big next to a germ. The notches in its two tips fit one shape.", set: { crowd: 1, haze: 1 }, frame: [-1060, 330, 1980, 1238], tall: [-760, 400, 1330, 1240], at: "r", room: all },
    { say: "A Y with square notches bumps a round knob. The knob does not go in, and the Y drifts off.", set: { crowd: 1, miss: 1 }, frame: [-400, 135, 640, 400], tall: [-330, 120, 420, 470], at: "r", room: all },
    { say: "This one fits. The round knob sinks into the round notch, and many tiny pulls between the two surfaces hold it there.", set: { one: 1, tie: 1 }, frame: [-240, 162, 400, 250], tall: [-105, 140, 270, 290], at: "l", room: all },
    { say: "Its second tip swings up and takes the next knob. Now if one tip slips, the other still holds.", set: { one: 1, two: 1, slip: 1, tie: 1 }, frame: [-430, 140, 760, 475], tall: [-120, 14, 354, 656], at: "l", room: all },
    { say: "More of the same kind arrive, and every stem points outward.", size: "l", set: { one: 1, two: 1, load: 1, other: 1 }, frame: [-850, -810, 2700, 1690], tall: [-820, -1805, 1640, 3030], at: "r", room: all },
    { say: "The germ is still alive. But a white cell is covered in small cups that fit those stems. On a bare germ it slides about. Here it gets a grip.", flood: CELL, set: { one: 1, two: 1, load: 1, come: 1 }, frame: [250, -330, 1120, 700], tall: [260, -420, 860, 860], at: "r", room: all },
    { say: "Cup after cup closes on stem after stem, and the white cell pulls itself around the germ like a zipper.", set: { one: 1, two: 1, load: 1, come: 1, wrap: 0.64 }, frame: [-2080, -1060, 3350, 2095], tall: [-880, -1785, 1800, 3330], at: "l", room: all },
    { say: "Sealed inside, the germ is broken to pieces. The antibody gave a slippery germ handles, so that a white cell could hold it and eat it.", set: { one: 1, two: 1, load: 1, come: 1, wrap: 1, gone: 0.72 }, frame: [-2020, -760, 2560, 1600], tall: [-1090, -1600, 1650, 3050], at: "l", room: all },
  ],
  play: { say: "Carry the Y to both germs and find the one it fits. Then send in the rest.", set: { one: 1, two: 1, free: 1, load: 0, come: 0, wrap: 0, gone: 0 }, frame: PLAY, tall: PTALL, at: "l", room: all, tallRoom: [0, 0.08, 1, 0.78] },
  handles: [{ keys: ["ax", "ay"], ranges: [[0, 1], [0, 1]], label: ["Antibody, left and right", "Antibody, up and down"], from: 10, keeps: true, at: (s, env) => held(s, env.tall).pose.at, drag: (p, s, env) => { const [x, y, w, h] = REACH[env.tall ? 1 : 0]; return { ax: (p[0] - x) / w, ay: (p[1] - y) / h }; }, value: (s, env) => { const { pose, on } = held(s, env.tall); return on >= 0 ? "Both tips hold round knobs" : skin(pose.at, mateOf(env.tall)).d < 300 ? "It slides off the square knobs" : skin(pose.at).d < 300 ? "It touches the germ with round knobs" : "It drifts in the blood"; } }],
  buttons: [{ name: "rest", label: "Send in the rest", from: 10, lasts: 9, set: {}, says: "Many more arrive. They hold on to the germ they fit and slide off the other" }],
  strip: [0, 3, 6, 8],
  draw(g, s, env) {
    const { look, px, view } = env, t = env.t ?? 1, q = env.since?.rest ?? Infinity, run = q < 1e6 ? q : 0, mine = held(s, env.tall), MATE = mateOf(env.tall);
    g.flood(look.ground); // the page takes the white cell's color once, for its words. The blood behind stays as it is
    const load = Math.max(s.load, part(run, 0, 3)), come = Math.max(s.come, smooth(part(run, 2.4, 4.2))), wrap = Math.max(s.wrap, smooth(part(run, 3.8, 7))), gone = Math.max(s.gone * smooth(part(wrap, 0.9, 1)), 0.8 * smooth(part(run, 7, 9)));
    // far behind, a red cell. In life it is seven times as wide as a germ is thick
    if (s.haze > 0.01) cell(g, look, { at: [930 + 900 * (1 - s.haze), 1080 + 700 * (1 - s.haze)], r: 760, tilt: 34, rot: 0.6, oxygen: 0.6, dim: 0.8 });
    if (s.other > 0.01) swimmer(g, look, { at: add(env.tall ? [430, -860 - 260 * s.load] : [780 + 900 * s.load, -500 - 900 * s.load], [900, -700], 1 - s.other), r: FAT, rot: 0.62, long: 1.1, knobs: N, shape: "point" }, t + 3, 1);
    if (s.free > 0.01) swimmer(g, look, { ...MATE, at: add(MATE.at, env.tall ? [-300, 1700] : [-1500, 500], 1 - s.free) }, t + 1.4, 1);
    const shut = part(wrap, 0.8, 1); if (shut > 0) g.poly(ring(SHELL + 8), { fill: look.deep, alpha: shut });
    broken(g, look, t, wrap, gone);
    if (gone < 0.002 && px < 1.4) for (const K of KNOBS) wax(g, range(44, (i) => polar(0.121 * FAT, (i / 44) * TAU, K.p)), shade(look.germ, 0.32), { depth: 14, steps: 6 });
    for (const [i, [x, y, a, shape]] of LOOSE.entries()) if (s.crowd > 0.01) loose(g, look, [x, y], a, shape, i, s.crowd, t);
    // the one with square notches, bumping at a round knob
    if (s.crowd > 0.01) { const K = KNOBS[10], tap = 13 * Math.abs(Math.sin(t * 1.7)) + 0.1, a = K.dir + Math.PI - ARM - 0.1 * Math.sin(t * 1.7), from = drift([-600, 700], 0.6, 9, s.crowd, t), touch = free([0, 0], a); touch.at = add(sub(K.p, polar(R, a + ARM)), polar(1, K.dir), 12.7 + tap); const k = smooth(s.miss); antibody2(g, look, { ...blend(from, touch, k), rot: lerp(from.rot, wrapTo(0.6, a, 1), k) }, "square"); } // it always turns the same way round
    // the seven others of the right kind
    const taken = s.free > 0.5 ? mine.on : HERO; let j = 0;
    PAIRS.forEach((P, i) => { if (i === taken) return; const k = smooth(part(load, j * 0.075, j * 0.075 + 0.52)); j++; if (k < 0.001) return; const off = add(P.at, P.out, 1900 * (1 - k)), turnIn = 1.7 * (1 - k) * (i % 2 ? 1 : -1), side = [-P.out[1], P.out[0]]; antibody2(g, look, loosen({ ...blend(free(off, P.rot + turnIn), { ...P, at: off }, smooth(part(k, 0.86, 1))), at: add(off, side, 260 * Math.sin(Math.PI * k) * (i % 2 ? 1 : -1)) }, i, gone), "round", 1, 0.42 * gone); });
    // the one to follow
    const slip = s.slip * Math.max(0, Math.sin(t * 1.3)) ** 6, away = drift([-70, 830], -1.45, 3, clamp(s.crowd + s.one), t), rise = smooth(clamp(s.one * 1.45)), first = blend(away, swing(0), rise), hero = s.one > 0.999 ? swing(smooth(s.two) * (1 - 0.42 * slip)) : { ...swing(smooth(s.two)), ...blend(away, swing(smooth(s.two)), rise) };
    antibody2(g, look, s.free > 0 ? blend(hero, mine.pose, s.free) : loosen(s.two > 0 ? hero : first, HERO, gone), "round", 1, 0.42 * gone * (1 - s.free));
    if (s.tie > 0) { ties(g, look, KNOBS[9], s.tie * part(s.one, 0.8, 1), t); ties(g, look, KNOBS[8], s.tie * part(s.two, 0.9, 1) * (1 - part(slip, 0.02, 0.2)), t); }
    if (come > 0.001) eater(g, look, view, t, come, wrap);
  },
  notes: {
    answer: "It holds on. The two tips of an antibody are notched to fit knobs of one shape, found on one kind of germ and sometimes on its close relatives. Once the tips have gripped, the stem of the Y points outward. White blood cells have cups that fit those stems, so they can take hold of the germ, wrap around it and break it down.",
    meet: [
      ["Snakebite medicine", "Antivenom is made of antibodies. An animal such as a horse is given small, safe amounts of venom, and the antibodies are collected from its blood."],
      ["Pregnancy tests", "The line in the window appears where antibodies, fixed to the strip, catch a hormone and the colored beads stuck to it."],
      ["Newborn babies", "A mother's antibodies pass into her baby before birth. They help guard it for the first months, while it learns to make its own."],
      ["Blood types", "Your antibodies grip the knobs on blood cells of the wrong type and clump them together. That is why a donor has to match."],
    ],
    number: ["10 nm", "About the size of an antibody. A hundred in a row would reach across a common germ."],
    wrong: ["Antibodies kill germs.", "They hold on. That marks the germ and can keep it from sticking to your cells. Other parts of the body do the killing."],
    about: { name: "Antibody", wiki: "https://en.wikipedia.org/wiki/Antibody" }, see: ["mechanics/pin-tumbler-lock", "objects/hook-and-loop"],
  },
};

// ---- The Y. Two long chains make the stem and the inner half of each arm, two short ones the outer half ----------------------
const LINE = 32, FROM = -0.2, TO = 1.05;
/** Bends a straight arm: x runs from the fork to the tip, y across it. The turn sits between 0.36 and 0.64 of the way. */
const bow = (p, sd) => { const ds = (TO - FROM) / LINE, dir = (x) => sd * lerp(p.al, p.be, smooth(clamp((x - 0.36) / 0.28))), pts = [polar(FROM, dir(FROM))]; for (let i = 0; i < LINE; i++) pts.push(add(pts[i], polar(ds, dir(FROM + (i + 0.5) * ds)))); return ([x, y]) => { const k = clamp((x - FROM) / ds, 0, LINE - 0.001), i = Math.floor(k), q = [lerp(pts[i][0], pts[i + 1][0], k - i), lerp(pts[i][1], pts[i + 1][1], k - i)]; return add(q, polar(y, dir(x) + Math.PI / 2)); }; };
const SIDE = [0.1, 0.22, 0.32, 0.38, 0.42, 0.46, 0.5, 0.54, 0.58, 0.62, 0.68, 0.8, 0.965];
function antibody2(g, look, p, shape, a = 1, dim = 0) {
  const c = shade(look.guard, -dim), w = 0.2, big = R / g.px > 190, paint = { depth: 0.13, steps: big ? 8 : 4, dark: big ? 0.55 : 1, light: big ? 0.6 : 1, width: 1.4 };
  const cut = shape === "square" ? [[1, -0.11], [0.8, -0.11], [0.8, 0.11], [1, 0.11]] : shape === "point" ? [[1, -0.13], [0.76, 0], [1, 0.13]] : range(25, (i) => polar(0.13, -Math.PI / 2 - (i / 24) * Math.PI, [1, 0])), deep = shape === "round" ? 0.87 : shape === "point" ? 0.78 : 0.8;
  g.with({ at: p.at, rot: p.rot, scale: R, alpha: a }, () => {
    wax(g, through([[0.1, -0.15], [-0.1, -0.17], [-0.24, -0.19], [-0.6, -0.205], [-0.9, -0.2], [-1.02, -0.13], [-1.06, 0], [-1.02, 0.13], [-0.9, 0.2], [-0.6, 0.205], [-0.24, 0.19], [-0.1, 0.17], [0.1, 0.15]], 6, true), shade(c, -0.12), paint);
    // the stem is two long chains side by side, tied together below the fork by two bridges of sulfur
    g.line([[-0.99, 0], [-0.17, 0]], { stroke: shade(c, -0.52), width: 1.1 });
    for (const x of [-0.24, -0.32]) g.line([[x, -0.055], [x, 0.055]], { stroke: shade(c, -0.52), thick: 0.034, cap: "round" }).line([[x, -0.055], [x, 0.055]], { stroke: mix(look.nerve, look.bone, 0.3), thick: 0.02, cap: "round" });
    for (const sd of [-1, 1]) {
      const f = bow(p, sd), limb = [...SIDE.map((x) => [x, -w]), [0.99, -w + 0.012], [1, -w + 0.03], ...cut, [1, w - 0.03], [0.99, w - 0.012], ...[...SIDE].reverse().map((x) => [x, w]), ...range(13, (i) => polar(0.185, Math.PI / 2 + (i / 12) * Math.PI))].map(f);
      wax(g, limb, c, paint);
      // the short chain lies along the outside of the arm
      const seam = [...range(7, (i) => [0.27 - 0.09 * Math.sin((i / 6) * (Math.PI / 2)), 0.11 + 0.09 * Math.cos((i / 6) * (Math.PI / 2))]), ...range(6, (i) => [0.27 - 0.09 * Math.cos(((i + 1) / 6) * (Math.PI / 2)), 0.11 - 0.09 * Math.sin(((i + 1) / 6) * (Math.PI / 2))]), ...SIDE.filter((x) => x > 0.3 && x < deep - 0.04).map((x) => [x, 0.02]), [deep, 0.02]].map(([x, y]) => [x, sd * y]);
      g.with({ clip: limb }, () => g.poly([...seam, [1.03, sd * 0.02], [1.03, sd * 0.3], ...[...SIDE].reverse().filter((x) => x > 0.3).map((x) => [x, sd * 0.3]), [0.27, sd * 0.3]].map(f), { fill: shade(c, 0.34), alpha: 0.42 }));
      g.line(seam.map(f), { stroke: shade(c, -0.5), width: 1.1 });
    }
    wax(g, range(40, (i) => polar(0.1, (i / 40) * TAU)), shade(c, -0.24), { depth: 0.045, steps: big ? 6 : 3, dark: big ? 0.6 : 1, light: big ? 0.7 : 1, width: 1.1 });
  });
}
/** The small pulls between a knob and the notch around it: short ties across the seam. k: how many have caught. */
function ties(g, look, K, k, t) {
  if (k <= 0.01) return;
  for (let i = 0; i < 13; i++) { const j = (i * 5) % 13, on = smooth(clamp(k * 3.2 - j * 0.17)); if (on < 0.02) continue; const a = K.dir + lerp(-1.36, 1.36, i / 12), len = (4.4 + 0.9 * Math.sin(t * 3 + i * 2.3)) * on, l = [polar(24.2 - len, a, K.p), polar(24.2 + len, a, K.p)]; g.line(l, { stroke: look.edge, thick: 3.1, cap: "round" }).line(l, { stroke: look.bone, thick: 1.8, cap: "round" }); }
}
const LOOSE = [[330, 610, -1.1, "point"], [-300, 1270, -2, "square"], [-860, 1120, -0.7, "point"], [40, 1250, -1.9, "square"], [-930, 520, 0.4, "square"], [560, 1420, -2.6, "point"]];
/** Somewhere to float. crowd: 0 is off the page, 1 is here. */
const drift = ([x, y], a, i, crowd, t) => { const k = 1 - smooth(crowd); return free([x * (1 + 2.6 * k) + 14 * Math.sin(t * 0.5 + i * 2), y + 1500 * k + 12 * Math.cos(t * 0.43 + i)], a + 0.12 * Math.sin(t * 0.37 + i * 1.7) + 1.4 * k * (i % 2 ? 1 : -1)); };
const loose = (g, look, at, a, shape, i, crowd, t) => antibody2(g, look, drift(at, a, i, crowd, t), shape, 1, 0.36);
const loosen = (p, i, gone) => (gone > 0 ? { ...p, at: add(p.at, [spread(i, 3) * 60, spread(i, 4) * 60], gone), rot: p.rot + spread(i, 5) * 0.8 * gone } : p);

// ---- The germ, with tails that can be tucked in, and the germ in pieces
function swimmer(g, look, q, t, tail) {
  if (tail > 0.02) g.with({ at: q.at, rot: q.rot, scale: q.r }, () => { for (const k of [-1, 0, 1]) { const L = range(34, (i) => { const u = i / 33; return [-1.9 - u * 2.7 * tail, k * 0.42 * (1 + u * 0.8) + 0.24 * u * Math.sin(u * 13 * (0.4 + 0.6 * tail) - t * 5 + k * 1.7)]; }); g.line(L, { stroke: look.edge, thick: 0.085 }).line(L, { stroke: shade(look.germ, -0.18), thick: 0.055 }); } });
  germ(g, look, { ...q, tails: 0, t });
}
const ROD = [...range(25, (i) => polar(1, -Math.PI / 2 + (i / 24) * Math.PI, [1.1, 0])), ...range(25, (i) => polar(1, Math.PI / 2 + (i / 24) * Math.PI, [-1.1, 0]))];
const CUTS = [-2.3, -1.25, -0.5, 0.22, 0.95, 2.3];
function broken(g, look, t, wrap, gone) {
  const tail = 1 - smooth(part(wrap, 0, 0.88)); if (gone < 0.002) return swimmer(g, look, G, t, tail);
  const edge = (x, i) => range(12, (k) => [x + 0.12 * spread(i * 12 + k, 2) + 0.16 * Math.sin(k * 0.9 + i * 2), -1.5 + (k / 11) * 3]);
  for (let i = 0; i < CUTS.length - 1; i++) for (const half of [0, 1]) {
    const id = i * 2 + half, L = edge(CUTS[i], i), Q = edge(CUTS[i + 1], i + 1), mid = range(5, (k) => [lerp(CUTS[i], CUTS[i + 1], (k + 0.5) / 5), 0.1 * spread(i * 5 + k, 7) + 0.14 * Math.sin(k + i * 1.7)]), band = half ? [...L.filter((p) => p[1] > 0), ...Q.filter((p) => p[1] > 0).reverse(), ...[...mid].reverse()] : [...L.filter((p) => p[1] <= 0), ...mid, ...Q.filter((p) => p[1] <= 0).reverse()], c = [clamp((CUTS[i] + CUTS[i + 1]) / 2, -1.6, 1.6), half ? 0.55 : -0.55];
    g.with({ rot: G.rot, scale: FAT }, () => g.with({ at: add(c, [c[0] * 0.3 + spread(id, 1) * 0.2, c[1] * (0.1 + 1.5 * hash(id, 8)) + spread(id, 2) * 0.15], gone), rot: spread(id, 4) * 1.3 * gone, scale: 1 - 0.3 * gone }, () => g.with({ at: [-c[0], -c[1]] }, () => g.with({ clip: band }, () => { germ(g, look, { ...G, at: [0, 0], rot: 0, r: 1, tails: 0, t, color: mix(look.germ, look.muscle, 0.35 * gone) }); g.with({ clip: ROD }, () => g.line([...band, band[0]], { stroke: look.edge, width: 2.6, alpha: clamp(gone * 6) })); }))));
  }
}

// ---- The white cell. Its outline is where a field of distances crosses zero: a round body, plus two arms that run around the germ, less the room the stems take up
const ring = (off) => { const r = FAT + off; return [...range(25, (i) => polar(r, -Math.PI / 2 + (i / 24) * Math.PI, [HALF, 0])), ...range(25, (i) => polar(r, Math.PI / 2 + (i / 24) * Math.PI, [-HALF, 0]))].map((p) => polar(Math.hypot(...p), Math.atan2(p[1], p[0]) + G.rot)); };
const MID = FAT + SHELL + THICK, QUART = (Math.PI / 2) * MID, LONG = 2 * QUART + 2 * HALF;
const onRing = (v) => (v < QUART ? polar(MID, v / MID, [HALF, 0]) : v < QUART + 2 * HALF ? [HALF - (v - QUART), MID] : polar(MID, Math.PI / 2 + (v - QUART - 2 * HALF) / MID, [-HALF, 0]));
const smin = (a, b, k) => { const h = clamp(0.5 + (0.5 * (b - a)) / k); return lerp(b, a, h) - k * h * (1 - h); };
function field(t, come, wrap) {
  const bx = lerp(4700, 2010, come), top = clamp(wrap * 1.06) * LONG, low = clamp(wrap * 1.06 - 0.09 * Math.sin(Math.PI * wrap)) * LONG, ends = [onRing(low), onRing(top)].map(([x, y], i) => [x, i ? -y : y]);
  return (p) => {
    const { d, u, v } = skin(p), w = Math.abs(v), m = u > HALF ? Math.atan2(w, u - HALF) * MID : u > -HALF ? QUART + HALF - u : QUART + 2 * HALF + Math.atan2(-HALF - u, w) * MID, up = v < 0 ? 1 : 0;
    const arm = (m < (up ? top : low) ? Math.abs(d - SHELL - THICK) : Math.hypot(u - ends[up][0], v - ends[up][1])) - THICK + (1 - come) * 1400;
    const a = Math.atan2(p[1] - 60, p[0] - bx), body = Math.hypot(p[0] - bx, p[1] - 60) - 1500 - 26 * Math.sin(5 * a + t * 0.6) - 16 * Math.sin(11 * a - t * 0.8);
    const round = -smin(-body, d - SHELL, 110); return -smin(-smin(round, arm, 260), d - SHELL, 24);
  };
}
/** Closed outlines of where f is below zero, inside a box. */
function outline(f, [x0, y0, x1, y1], h) {
  const W = Math.ceil((x1 - x0) / h) + 1, H = Math.ceil((y1 - y0) / h) + 1, V = new Float32Array(W * H), next = new Map(), pos = new Map();
  for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) V[j * W + i] = i && j && i < W - 1 && j < H - 1 ? f([x0 + i * h, y0 + j * h]) || 1e-6 : 1;
  const cross = (i, j, I, J) => { const lo = Math.min(j * W + i, J * W + I), id = lo * 2 + (i === I ? 1 : 0); if (!pos.has(id)) { const a = V[j * W + i], b = V[J * W + I], k = a / (a - b); pos.set(id, [x0 + h * lerp(i, I, k), y0 + h * lerp(j, J, k)]); } return id; };
  for (let j = 0; j < H - 1; j++) for (let i = 0; i < W - 1; i++) { const C = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], on = C.map(([a, b]) => V[b * W + a] < 0), go = []; for (let k = 0; k < 4; k++) if (on[k] !== on[(k + 1) % 4]) go.push([on[k], cross(...C[k], ...C[(k + 1) % 4])]); for (let k = 0; k < go.length; k += 2) { const [m, n] = go[k][0] ? [go[k], go[k + 1]] : [go[k + 1], go[k]]; next.set(m[1], n[1]); } }
  const loops = []; for (const s of [...next.keys()]) { const l = []; let k = s; while (next.has(k)) { l.push(pos.get(k)); const n = next.get(k); next.delete(k); k = n; } if (l.length > 5) loops.push(l); } return loops;
}
function eater(g, look, view, t, come, wrap) {
  const f = field(t, come, wrap), h = clamp((view[2] - view[0]) / 100, 8, 40), loops = outline(f, [Math.max(-1300, view[0]) - 3 * h, Math.max(-1700, view[1]) - 3 * h, view[2] + 3 * h, view[3] + 3 * h], h); if (!loops.length) return;
  const c = CELL, bx = lerp(4700, 2010, come);
  wax(g, loops, c, { depth: 46, steps: 6, width: 1.6 });
  g.with({ clip: loops, rule: "evenodd" }, () => {
    for (let i = 0; i < 150; i++) { const p = [bx - 1450 * Math.sqrt(hash(i, 1)) * Math.cos(spread(i, 2) * 1.5), 60 + 1400 * Math.sqrt(hash(i, 1)) * Math.sin(spread(i, 2) * 1.5)], d = -f(p); if (d < 70 || (p[0] > bx - 1160 && p[0] < bx - 560 && Math.abs(p[1]) < 200)) continue; g.circle(p, 13 + 15 * hash(i, 3), { fill: shade(c, -0.3), alpha: 0.42 * clamp((d - 70) / 80) }); }
    for (const [x, y, q] of [[-330, -560, 300], [-60, -120, 270], [-250, 420, 290]]) { const at = [bx + x + 60, y]; g.circle(at, q + 12, { fill: look.edge, alpha: 0.5 }); wax(g, range(48, (i) => polar(q, (i / 48) * TAU, at)), mix(look.vein, look.spent, 0.35), { depth: 60, steps: 5, edge: null }); }
  });
  // the cups. One waits at every stem, and one more between each two
  const at = PAIRS.map((P) => ({ p: add(P.at, P.out, R * 1.06), a: Math.atan2(P.out[1], P.out[0]) })), more = at.map((q, i) => { const n = at[(i + 1) % at.length], b = skin([(q.p[0] + n.p[0]) / 2, (q.p[1] + n.p[1]) / 2]), v = sub([(q.p[0] + n.p[0]) / 2, (q.p[1] + n.p[1]) / 2], b.near), l = Math.hypot(...v), o = [v[0] / l, v[1] / l]; return { p: add(b.near, o, FAT + SHELL - 8), a: Math.atan2(o[1], o[0]) }; });
  for (const { p, a } of [...at, ...more]) { const k = smooth(clamp((-f(add(p, polar(1, a), 60)) - 14) / 40)); if (k > 0.01) g.with({ at: add(p, polar(1, a), 30 * (1 - k)), rot: a, scale: R * k }, () => wax(g, through([[-0.2, -0.33], [-0.23, -0.25], [-0.1, -0.23], [0.03, -0.12], [0.05, 0], [0.03, 0.12], [-0.1, 0.23], [-0.23, 0.25], [-0.2, 0.33], [0.02, 0.3], [0.17, 0.13], [0.34, 0.09], [0.34, -0.09], [0.17, -0.13], [0.02, -0.3]], 5, true), mix(look.guard, look.vein, 0.5), { depth: 0.07, width: 1.2 })); }
}
