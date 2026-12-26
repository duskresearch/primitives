// A drawer: cherry front, maple sides. x runs along the front, y from the front to the back, z up. 1 unit is 1 mm.
// The tails are cut on the ends of the sides, and stop 8 mm short of the face of the front, as on most good drawers.
import { add3, space } from "../../engine/solid.mjs";
import { clamp, dot, lerp, part, phase, range, sub, through } from "../../engine/math.mjs";
import { alpha, shade } from "../../engine/color.mjs";
import { box, cast, chalk, chalkArrow, prism, timbers, tree, warm } from "./parts.mjs";

const W = 340, H = 120, BACK = 310, S = 14, LAP = 8, NECK = 32, LEN = NECK - LAP, STEP = H / 3, HALF = 8, MIDS = [0, 1, 2].map((k) => STEP * (k + 0.5)), GAP = 3, KNOB = [W / 2, 0, H / 2];
const cherry = { wood: "cherry", rings: tree({ at: [62, 70], gap: 7, seed: 4, sway: 9 }) }, maple = { wood: "maple", rings: tree({ at: [70, -80], gap: 8, seed: 6 }) }, walnut = { wood: "walnut", rings: tree({ at: [150, -90], gap: 11, seed: 5 }) };
const SIDE = [["x", 90], ["z", 90]], FACE = [["x", 90]], UP = [["y", -90]]; // a side's length runs back along y, a front's face looks toward you, a panel's grain stands up

// ---- The joint, worked out once for each flare. flare: how far each edge of a tail slopes out per mm of length
const wide = (flare) => HALF + flare * LEN, memo = {};
function joint(flare, slack) {
  const f = Math.round(flare * 100) / 100, c = Math.round(slack * 5) / 5; return (memo[f + "/" + c] ??= build(f, c));
}
function build(f, c) {
  const n = HALF - c, t = wide(f) - c, body = box(NECK, BACK, 0, H, 0, S), tail = (m, a, b) => prism([[LAP, m - b], [NECK, m - a], [NECK, m + a], [LAP, m + b]], "z", 0, S), T = wide(f);
  const pins = range(4, (k) => { const y = k * STEP, a = STEP / 2 - T, b = STEP / 2 - HALF, lo = (d) => (k ? y - d : 0), hi = (d) => (k < 3 ? y + d : H); return [[lo(a), -LAP], [hi(a), -LAP], [hi(b), -NECK], [lo(b), -NECK]]; });
  return {
    side: [body, ...MIDS.map((m) => tail(m, n, t))], stub: [body, ...MIDS.map((m) => tail(m, n, n))],
    corners: MIDS.flatMap((m) => [1, -1].map((q) => prism([[LAP, m + q * n], [LAP, m + q * Math.max(t, n + 0.02)], [NECK, m + q * n]], "z", 0, S))),
    front: [box(S, W - S, 0, H, -NECK, 0), box(0, S, 0, H, -LAP, 0), box(W - S, W, 0, H, -LAP, 0), ...pins.flatMap((p) => [prism(p, "x", 0, S), prism(p, "x", W - S, W)])],
  };
}
/** How far the front comes when it is pulled: until the sloping sides meet. No slope, no stop. With too much slope the corners of the tails shear off, and go with it. */
const jam = (s) => s.slack / Math.max(s.flare, 1e-4), came = (s) => (s.free > 0 ? s.pull * phase(s.free, 0.4, 1) : Math.min(s.pull, jam(s) + 420 * Math.max(0, s.flare - 0.34)));
/** free: the tails turn into straight fingers first, and only then the front slides off them. */
const slope = (s) => s.flare * (1 - phase(s.free, 0, 0.4));
const BACKING = [box(S, W - S, BACK - S, BACK, 0, H)], BOTTOM = [box(S, W - S, NECK, BACK - S, 8, 14)];

// ---- The chest: everything above z = 121 lifts off as one
const panel = (x0, z0, z1) => ({ ...walnut, turn: UP, blocks: [box(z0, z1, 0, 336, -x0 - 26, -x0)] }), blade = (z0, z1) => ({ ...walnut, blocks: [box(-GAP, W + GAP, 1, 34, z0, z1)] }), L = -GAP - 26, R = W + GAP;
const front = (z, seed) => ({ wood: "cherry", rings: tree({ at: [z + 60, 74 - seed * 3], gap: 7, seed, sway: 11 }), turn: FACE, blocks: [box(0, W, z, z + H, -26, 0)], knob: [W / 2, 0, z + H / 2] });
const BEHIND = { ...walnut, blocks: [box(-GAP, W + GAP, 322, 332, -166, 121)] }, LOWER = [panel(L, -166, 121), panel(R, -166, 121), blade(-20, -1), blade(-166, -142), front(-141, 7), BEHIND], UPPER = [panel(L, 121, 262), panel(R, 121, 262), blade(121, 140), front(141, 9), { ...walnut, rings: tree({ at: [120, -60], gap: 10, seed: 8 }), blocks: [box(L - 12, R + 38, -16, 344, 262, 286)] }], ONE = [panel(L, -166, 262), panel(R, -166, 262)];

const see = (s, g) => space(g ?? { look: { ink: "#000", edge: "#000" } }, { yaw: s.yaw, pitch: s.pitch });
const cube = (x0, x1, y0, y1, z0, z1) => [x0, x1].flatMap((x) => [y0, y1].flatMap((y) => [[x, y, z0], [x, y, z1]]));
const fit = (yaw, pitch, pts, [l, t, r, b] = [0, 0, 0, 0]) => { const w = see({ yaw, pitch }), q = pts.map(w.p), lo = (i) => Math.min(...q.map((p) => p[i])), hi = (i) => Math.max(...q.map((p) => p[i])); return [lo(0) - l, lo(1) - t, hi(0) - lo(0) + l + r, hi(1) - lo(1) + t + b]; };
const onSide = { yaw: 84, pitch: 9 }, face = (y0, y1, z0, z1) => fit(84, 9, cube(0, 0, y0, y1, z0, z1));
/** Come closer: cut these shares off the left, top, right and bottom of a frame. */
const crop = ([x, y, w, h], l = 0, t = 0, r = 0, b = 0) => [x + l * w, y + t * h, w * (1 - l - r), h * (1 - t - b)];
const turned = (pts, n) => through(pts, n).map(([r, z]) => [Math.max(0.1, r), z]), STEM = turned([[7.8, 0], [7, 3.4], [7.4, 7.6], [10.5, 12]], 13), HEAD = turned([[0.1, 0], [8, 0.7], [12.6, 3], [15, 7.4], [14.2, 12], [9.4, 16.4]], 21);
const CHEST = cube(L - 12, R + 38, -16, 344, -166, 286), SIXTH = 1 / 6;
const knobAt = (s, d = came(s)) => [KNOB[0], -d - s.open - 27, KNOB[2]];

export default {
  ask: "Why don't old drawers fall apart after a lifetime of being pulled?",
  opening: { yaw: 84, pitch: 9, flare: SIXTH, free: 0, slack: 0, pull: 0, out: 0, open: 0, chest: 0, lid: 0, arrow: 0 },
  frame: face(-40, 150, -10, 130), tall: face(-40, 90, -10, 130),
  title: { set: { yaw: 56, pitch: 30 }, frame: fit(56, 30, [...cube(0, 150, -20, 150, 0, H)]), tall: fit(56, 30, cube(0, 110, -20, 120, 0, H)), at: "bl" },
  beats: [
    { say: "Pull a drawer open. Your hand moves the front, and the front has to drag everything else along behind it.", at: "l", set: { yaw: 32, pitch: 22, chest: 1, open: 170 }, frame: fit(32, 22, [...CHEST, ...cube(0, W, -200, 0, 0, H)]), tall: crop(fit(32, 22, [...CHEST, ...cube(0, W, -200, 0, 0, H)]), 0.2, 0, -0.03) },
    { say: "If the corner were cut into straight fingers, only glue would hold it. When the glue gives out, the front slides off in your hand.", at: "r", set: { ...onSide, free: 1, pull: 34, arrow: 1 }, frame: face(-128, 106, 3, 135), tall: face(-112, 46, -10, 130) },
    { say: "So flare each finger, narrow at the neck and wide at the tip. It looks like a dove's tail, and that is its name. Now it can only go in from the side.", at: "bl", set: { yaw: 47, pitch: 27, out: 74 }, frame: fit(47, 27, cube(-80, 110, -10, 130, 0, H)), tall: fit(47, 27, cube(-80, 70, -10, 100, 0, H)) },
    { say: "Pull, and the wide tail jams in its socket's narrow mouth.", at: "l", size: "l", on: "maple", set: { ...onSide, slack: 0.4, pull: 6 }, frame: face(-8, 38, 38, 82), room: [0.44, 0, 1, 1], tall: face(-3, 38, 36, 84) },
    { say: "Flare the tails too far, and the thin corners split off along the grain. A slope of about one in six is steep enough to lock and gentle enough to last.", at: "r", set: { ...onSide, flare: 0.45, slack: 0.4, pull: 17, arrow: 1 }, frame: face(-112, 62, -2, 122), tall: face(-94, 48, -8, 128) },
    { say: "The tails can leave only sideways, the way they came in, and the chest is in the way. The blue strips are all the room they have. Every pull goes the one way the joint can't open, and wedges it tighter.", at: "l", set: { yaw: 16, pitch: 56, chest: 1, lid: 1, open: 120 }, frame: fit(16, 56, cube(L, R + 26, -150, 344, -30, H)), tall: fit(16, 56, cube(L, R + 26, -150, 344, -120, H)) },
  ],
  play: { say: "Drag the corner of a tail to change its flare, then pull the knob. Find the two ways to get the front off.", at: "r", set: { ...onSide, slack: 0.4, chest: 0, lid: 0, open: 0 }, frame: face(-112, 66, -4, 124), tall: face(-92, 46, -8, 128) },
  handles: [
    { key: "flare", min: 0, max: 0.45, label: "Flare of the tails", from: 7, value: (s) => (s.flare < 0.005 ? "Straight fingers, with no flare" : `Each side of a tail slopes 1 in ${+(1 / s.flare).toFixed(1)}${s.flare > 0.34 ? ", steep enough for its corners to split off" : ""}`), at: (s) => see(s).p([0, LAP - s.open - (s.flare > 0.34 ? Math.max(0, came(s) - jam(s)) : 0), MIDS[2] + wide(s.flare)]) },
    { key: "pull", min: 0, max: 44, label: "Pull on the front", from: 7, value: (s) => { const d = came(s); return d < 0.05 ? "The front is closed" : d > LEN ? "The front has come off" : `The front has moved ${d.toFixed(1)} millimeters${s.pull <= d ? "" : " and jammed"}`; }, at: (s) => see(s).p(knobAt(s)), drag: (p, s) => { const w = see(s), a = w.p(knobAt(s, 0)), u = sub(w.p(knobAt(s, 1)), a); return dot(sub(p, a), u) / dot(u, u); } },
  ],
  thumb: 0, strip: [1, 3, 4, 6],

  draw(g, s, env) {
    const w = see(s, g), { look } = env, f = slope(s), J = joint(f, s.slack), d = came(s), broke = Math.max(0, d - jam(s)), snapped = !s.free && f > 0.34 && broke > 0.05, list = [], y = -s.open;
    warm(LATER, 24);
    // the chest slides up behind the drawer, and its upper half lifts away
    const off = 2600 * (1 - s.chest) ** 1.5, knob = (at) => ({ blocks: [box(-16, 16, -27, 0, -16, 16)], at, draw: (v) => { v.lathe({ n: 48, creases: [], profile: STEM, axis: "y", at: add3(at, [0, -12, 0]), color: look.brass, gloss: 0.6 }).done(); v.lathe({ n: 48, creases: [], profile: HEAD, axis: "y", at: add3(at, [0, -27, 0]), color: look.brass, gloss: 0.6 }); } });
    if (s.chest > 0.02) {
      const lift = [0, off, 1000 * phase(s.lid, 0, 1)], here = [0, off, 0], put = (t, at) => { list.push({ ...t, at }); if (t.knob) list.push(knob(add3(t.knob, at))); };
      LOWER.slice(s.lid ? 0 : 2).forEach((t) => put(t, here)); if (!s.lid) ONE.forEach((t) => put(t, here)); if (s.lid < 0.999) UPPER.slice(s.lid ? 0 : 2).forEach((t) => put(t, lift));
    }
    const F = { ...cherry, blocks: J.front, turn: FACE, at: [0, y - d, 0] }, side = { ...maple, turn: SIDE };
    list.push(F, knob([KNOB[0], y - d, KNOB[2]]), { ...maple, blocks: BACKING, at: [0, y, 0] }, { ...walnut, blocks: BOTTOM, at: [0, y, 0] });
    for (const x of [-s.out, W - S]) { list.push({ ...side, blocks: snapped ? J.stub : J.side, at: [x, y, 0] }); if (snapped) list.push({ ...side, blocks: J.corners, at: [x, y - broke, 0] }); }
    if (s.chest > 0.4) cast(w, look, list.filter((t) => t.blocks !== J.corners), -166, { soft: 40, strength: 0.34 * phase(s.chest, 0.4, 1) }); else cast(w, look, list.filter((t) => t.at[1] < 400), 0, { soft: 22, strength: 0.34 * (1 - phase(s.chest, 0, 0.4)) });
    timbers(w, look, list);
    // an empty socket is in shade
    const deep = 0.42 * clamp((d - 3) / 6) * (1 - clamp(s.out / 4)); if (deep > 0.01) w.paint([0, 0, 0], () => MIDS.forEach((m) => { const a = y + LAP - d, b = Math.min(y + LAP, y + NECK - d - 1.7), t = snapped ? HALF : wide(f), q = snapped ? HALF : t - f * (b - a); g.poly([[0, a, m - t], [0, b, m - q], [0, b, m + q], [0, a, m + t]].map(w.p), { fill: g.linear(w.p([0, a, m + t]), w.p([0, a, m - t]), [[0, shade(look.edge, -0.1)], [1, alpha(look.edge, 0.08)]]), alpha: deep }); }), { layer: 1 });
    const e = -s.out - 0.08, moved = d * clamp((LEN - d) / 8) * clamp(1 - broke / 3) * (1 - clamp(s.out / 4)) * (1 - clamp(s.free * 8));
    if (moved > 0.3) chalk(w, look, MIDS.map((m) => { const t = wide(f), q = t - f * d; return [[e, y + LAP - d, m - t], [e, y + LAP, m - q], [e, y + LAP, m + q], [e, y + LAP - d, m + t]]; }), { alpha: clamp(moved - 0.3) });
    if (s.lid > 0.6) { const z = H + 0.1, q = clamp((s.lid - 0.6) * 4); chalk(w, look, [[-GAP, 0], [W, W + GAP]].map(([a, b]) => [[a, 0, z], [b, 0, z], [b, BACK + y, z], [a, BACK + y, z]]), { alpha: q }); }
    if (s.arrow > 0.02 && !env.hands) { const [a, b, c] = knobAt(s); chalkArrow(w, look, [a, b - 5, c], [a, b - 5 - 34 * s.arrow, c], { thick: 7 }); }
    w.done();
  },
  notes: {
    answer: "The sides of a good drawer end in dovetails: fingers that flare, wider at the tip than at the neck, locked into sockets in the front. A pull drives the front straight against those slopes, so the joint wedges tighter. It can only come apart sideways, and the chest leaves no room for that.",
    meet: [
      ["The back of a drawer front", "Pull a drawer out and look at the corner. If the tails are slightly uneven, they were probably cut by hand."],
      ["Ancient Egypt", "Some of the oldest dovetails known are on furniture from Egyptian tombs, made about 5,000 years ago."],
      ["Jet engines", "The big fan blades at the front slide into dovetail slots in the hub. As it spins, the blades pull outward and wedge tight."],
      ["Cameras", "A quick-release tripod holds the camera on a sliding dovetail made of metal."],
    ],
    number: ["1 in 6", "A common slope for the sides of a tail. Many makers use 1 in 8 for hard woods, which crush less."],
    about: { name: "Dovetail joint", wiki: "https://en.wikipedia.org/wiki/Dovetail_joint" }, see: ["joinery/finger-joint", "mechanics/wedge", "joinery/grain"],
  },
};

const LATER = [...LOWER, ...UPPER, ...ONE, { ...cherry, blocks: joint(SIXTH, 0).front }, { ...maple, blocks: joint(SIXTH, 0).side }, ...range(17, (i) => ({ ...maple, blocks: joint(i / 100, 0).side.slice(1) })), ...range(17, (i) => ({ ...cherry, blocks: joint(i / 100, 0).front.slice(3) }))];
