import { clamp, hash, lerp, phase, range } from "../../engine/math.mjs";
import { space, turned } from "../../engine/solid.mjs";
import { mix } from "../../engine/color.mjs";
import { box, cast, chalkArrow, chisel, prism, saw, timbers, tree, warm } from "./parts.mjs";

// Millimeters. Two boards 64 wide and 32 thick. The camera looks at (x, y, z) and three scenes stand side by side along x:
// the finished joint at 0 (and again at 2620), the bench where it is made at 850, and a paper screen at 1730. On the way from one to the next they move closer together, so that one is always in view.
const W = 32, T = 32, H = T / 2, L = 235, BENCH = 850, SCREEN = 1730, AGAIN = 2620;
const R = Math.PI / 180, RED = tree({ at: [14, -62], gap: 6, seed: 2, sway: 8 }), PALE = tree({ at: [-20, -74], gap: 7, seed: 6, sway: 6 });
const flat = (p, s) => { const a = s.yaw * R, b = s.pitch * R; return [p[0] * Math.cos(a) - p[1] * Math.sin(a), -(p[0] * Math.sin(a) + p[1] * Math.cos(a)) * Math.sin(b) - p[2] * Math.cos(b)]; };
const page = (p, s) => { const o = flat([s.x, s.y, s.z], s), q = flat(p, s); return [q[0] - o[0], q[1] - o[1]]; };
/** How far apart the scenes stand while the camera travels: 1 at rest, less on the way. */
const apart = (x) => { const c = [0, BENCH, SCREEN, AGAIN], i = clamp(c.findIndex((v) => v > x) - 1, 0, 2), u = clamp((x - c[i] - 60) / (c[i + 1] - c[i] - 120)); return 1 - 0.36 * Math.sin(Math.PI * u) ** 2; };
/** On a phone the camera looks from higher up and further round, so that long boards run up the page. */
const held = (s, env) => (env?.tall ? { ...s, yaw: s.yaw + s.side, pitch: s.pitch + s.up } : s);
const F = (w, h) => [-w / 2, -h / 2, w, h];

// ---- one board with a gap for another that crosses it at an angle. low: the gap is in the top, otherwise underneath
const lap = (deg, low) => {
  const c = Math.cos(deg * R), s = Math.sin(deg * R), at = (e, y) => (e * W + y * c * (low ? 1 : -1)) / s, a = [at(-1, -W), at(-1, W)], b = [at(1, -W), at(1, W)];
  return [prism([[-L, -W], [a[0], -W], [a[1], W], [-L, W]], "z", 0, T), prism([[b[0], -W], [L, -W], [L, W], [b[1], W]], "z", 0, T), prism([[a[0], -W], [b[0], -W], [b[1], W], [a[1], W]], "z", low ? 0 : H, low ? H : T)];
};
const seen = new Map(), pair = (deg) => { const k = Math.round(deg); if (!seen.has(k)) seen.set(k, { low: lap(k, true), up: lap(k, false) }); return seen.get(k); };

/** How long each gap is, measured along its board. */
const gapAt = (deg) => Math.round((2 * W) / Math.sin(Math.round(deg) * R));

// ---- the bench: slots sawn across the lower board, one after another, and the slivers left between them
const N = 8, KERF = 1.6, SL = (2 * W - N * KERF) / (N - 1), slot = (i) => -W + i * (SL + KERF);
const ENDS = [box(-L, -W, -W, W, 0, T), box(W, L, -W, W, 0, T)], FLOOR = box(-W, W, -W, W, 0, H), SLIVER = range(N - 1, (i) => box(slot(i) + KERF, slot(i) + KERF + SL, -W, W, H, T)), FILL = range(N, (i) => box(slot(i), slot(i) + KERF, -W, W, H, T));
const states = new Map();
/** The lower board with k slots cut, slot k cut to a depth d, and the first `gone` slivers broken out. */
const sawn = (k, d, gone) => { const q = Math.round(d * 2), key = `${k} ${q} ${gone}`; if (!states.has(key)) states.set(key, [...ENDS, FLOOR, ...SLIVER.slice(gone), ...range(N, (i) => (i < k ? null : i > k || !q ? FILL[i] : q >= 2 * H ? null : box(slot(i), slot(i) + KERF, -W, W, H, T - q / 2))).filter(Boolean)]); return states.get(key); };
const WHOLE = [box(-L, L, -W, W, 0, T)], loose = SLIVER.map((b, i) => [box(-SL / 2, SL / 2, -W, W, -H / 2, H / 2)]);

// ---- the same two boards cut open down the middle, front and back halves apart
const half = (y0, y1) => ({ low: [box(-L, -W, y0, y1, 0, T), box(W, L, y0, y1, 0, T), box(-W, W, y0, y1, 0, H)] });
const BACK = half(0, W), FRONT = half(-W, 0), upBack = [box(W, L, -W, W, 0, T), box(0, W, -W, W, H, T)], upFront = [box(-L, -W, -W, W, 0, T), box(-W, 0, -W, W, H, T)], uneven = new Map([[H, { low: BACK.low, up: upBack }]]);
/** The back half with the split somewhere else: h is what is left of the lower board. */
const splitAt = (h) => { const k = Math.round(h * 2) / 2; if (!uneven.has(k)) uneven.set(k, { low: [BACK.low[0], BACK.low[1], box(-W, W, 0, W, 0, k)], up: [upBack[0], box(0, W, -W, W, k, T)] }); return uneven.get(k); };

// ---- the screen: long sticks notched on top, cross sticks notched underneath
const S = 7, SX = range(6, (i) => (i - 2.5) * 74), SY = range(4, (i) => (i - 1.5) * 92), stick = (len, cuts, low) => { const xs = [-len, ...cuts.flatMap((c) => [c - S, c + S]), len]; return range(xs.length - 1, (i) => box(xs[i], xs[i + 1], -S, S, i % 2 && !low ? S : 0, i % 2 && low ? S : 2 * S)); };
const LONG = SY.map((y, i) => ({ blocks: stick(232, SX, true), wood: "cherry", rings: tree({ at: [10 + 9 * i, -40], gap: 5, seed: i }), y })), CROSS = SX.map((x, i) => ({ blocks: stick(186, SY, false), wood: "maple", rings: tree({ at: [8 - 7 * i, -46], gap: 5, seed: 20 + i }), x }));
const LATER = [{ blocks: BACK.low, rings: RED }, { blocks: FRONT.low, rings: RED }, { blocks: upBack, wood: "maple", rings: PALE }, { blocks: upFront, wood: "maple", rings: PALE }, ...LONG, ...CROSS];

export default {
  ask: "How can two boards cross and still lie flat?",
  opening: { side: 4, up: 18, night: 0, rule: 0, yaw: 38, pitch: 30, x: 0, y: 0, z: 46, lift: 74, turn: 90, away: 0, cut: -4, lay: 0, fit: 0, open: 0, deep: H, set: 0 },
  frame: F(480, 330), tall: F(330, 370),
  title: { set: {}, room: [0.255, 0.07, 0.997, 0.82], frame: F(400, 280), tall: F(352, 380) },
  beats: [
    { say: "Lay one board across another, and the crossing stands two boards high.", at: "r", set: { x: BENCH + 45, z: 30, yaw: 26, pitch: 16, side: 12 }, frame: F(366, 240), tall: [-150, -188, 300, 330] },
    { say: "To bring it down to one, saw a row of slots across the lower board. Stop each slot halfway down.", at: "tl", set: { side: 0, up: 0, x: BENCH - 40, y: -4, z: 48, yaw: 36, pitch: 30, away: 1, cut: 5.62 }, frame: F(200, 122), tall: F(136, 168) },
    { say: "Then tap a chisel in at the bottom of the slots. The slivers split off along the grain and leave a level floor.", at: "tl", set: { side: 0, up: 0, x: BENCH + 16, y: -26, z: 22, yaw: 28, pitch: 38, away: 1, cut: 13.45 }, frame: F(240, 140), tall: F(168, 205) },
    { say: "Cut the same gap in the other board.", at: "bl", set: { x: BENCH, y: 46, z: 16, yaw: 27, pitch: 38, side: 28, up: 6, away: 1, cut: 18, lay: 1 }, frame: F(450, 270), tall: F(330, 420) },
    { say: "Turn it over and drop it in. Now the crossing is one board high, and the walls of each gap keep the other board from twisting.", at: "l", set: { x: BENCH, z: 14, yaw: 42, pitch: 27, away: 1, cut: 18, lay: 1, fit: 1 }, frame: F(400, 270), tall: [-184, -212, 374, 390] },
    { say: "Cut the crossing open.\nHalf and half make one board.", size: "l", at: "bl", set: { side: 0, up: 6, x: BENCH, y: 0, z: 14, yaw: 16, pitch: 20, away: 1, cut: 18, lay: 1, fit: 1, open: 1 }, frame: F(230, 100), tall: [-60, -92, 120, 150] },
    { say: "Cut one gap deeper than half, and that board is left so thin that it cracks first. Equal halves leave neither board weaker than the other.", at: "bl", set: { side: 0, up: 6, x: BENCH, y: 0, z: 12, yaw: 16, pitch: 20, away: 1, cut: 18, lay: 1, fit: 1, open: 1, deep: 25 }, frame: F(168, 78), tall: [-46, -88, 116, 146] },
    { say: "A Japanese paper screen has a half lap at every crossing. Each stick gives up half its thickness there, so the whole lattice is no thicker than one stick.", at: "l", flood: "edge", room: [0.52, 0.06, 1.18, 1], set: { side: 0, up: 0, night: 1, x: SCREEN, y: -6, z: 18, yaw: 33, pitch: 40, away: 1, cut: 18, lay: 1, fit: 1, open: 1, set: 0.8, turn: 117 }, frame: F(440, 330), tall: F(330, 420) },
  ],
  play: { say: "Set square, each gap is 64 millimeters long. Swing the pale board until the gaps are twice that, then drop it in.", at: "bl", set: { x: AGAIN, y: 0, z: 36, yaw: 26, pitch: 38, side: 16, up: 14, night: 0, rule: 1, turn: 117, lift: 66, set: 1 }, frame: F(500, 300), tall: [-196, -236, 392, 430] },
  handles: [
    { key: "turn", min: 90, max: 156, step: 3, from: 9, label: "Angle between the boards, in degrees", value: (s) => `The boards cross at ${Math.round(180 - s.turn)} degrees, and each gap is ${gapAt(s.turn)} millimeters long`, at: (s, env) => page([AGAIN - 208 * Math.cos(s.turn * R), -208 * Math.sin(s.turn * R), T + s.lift], held(s, env)) },
    { key: "lift", min: 0, max: 105, from: 9, label: "Height of the upper board, in millimeters", value: (s) => (s.lift < 1 ? "The upper board is down, and the crossing is one board high" : `The upper board hangs ${Math.round(s.lift)} millimeters above its place`), at: (s, env) => page([AGAIN, 0, T + s.lift], held(s, env)) },
  ],
  draw(g, s, env) {
    s = held(s, env);
    const { look } = env, o = flat([s.x, s.y, s.z], s), near = apart(s.x), at = (x) => s.x + (x - s.x) * near, w = space(g, { yaw: s.yaw, pitch: s.pitch, at: [-o[0], -o[1]] });
    warm(LATER);
    if (s.x < BENCH - 60 || s.x > SCREEN + 60) {
      const x = at(s.x < BENCH ? 0 : AGAIN), p = pair(s.turn), list = [{ blocks: p.low, rings: RED, at: [x, 0, 0] }, { blocks: p.up, wood: "maple", rings: PALE, at: [x, 0, s.lift], turn: [["z", Math.round(s.turn)]] }];
      cast(w, look, list, 0);
      const k = Math.round(s.turn) * R, a = x + (-W - W * Math.cos(k)) / Math.sin(k), y = -W - 16, drawn = phase(s.rule, 0.6, 1), b = a + (2 * W * drawn) / Math.sin(k);
      if (drawn > 0) { // how long the gap is, chalked on the bench in front of it
        w.done(); g.line([a, b].map((u) => [[u, y - 7, 0], [u, -W, 0]].map(w.p)), { stroke: look.chalk, width: 1.3, alpha: drawn });
        chalkArrow(w, look, [a, y, 0], [b, y, 0], { thick: 2.8, both: true, layer: 0 }).done();
      }
      timbers(w, look, list);
      if (drawn > 0) w.label(`${gapAt(s.turn)} mm`, [a, y - 7, 0], { size: 18, bold: true, anchor: env.tall ? "middle" : "end", shift: env.tall ? [2, 22] : [6, 18], color: look.edge, alpha: phase(drawn, 0.5, 1) });
      w.done();
    }
    if (s.x > 60 && s.x < SCREEN - 60) bench(w, look, s, at(BENCH));
    if (s.x > BENCH + 60 && s.x < AGAIN - 60) { // the paper screen, seen at night with a lamp behind it
      const X = at(SCREEN), n = s.night, dusk = (c, k) => mix(c, look.walnut, k * n), sticks = CROSS.map((c, i) => { const u = phase(s.set * 1.75 - i * 0.15, 0, 1); return { ...c, color: dusk(look.maple, 0.42), at: [X + c.x, 0, (1 - u) * (420 + 60 * i)], turn: [["z", 90]] }; }), all = [...LONG.map((l) => ({ ...l, color: dusk(look.cherry, 0.5), at: [X, l.y, 0] })), ...sticks], sheet = [[-250, -204], [250, -204], [250, 204], [-250, 204]].map(([a, b]) => w.p([X + a, b, 0])), mid = w.p([X, 0, 0]);
      if (n > 0) g.glow(mid, 430, mix(look.brass, look.cherry, 0.55), 0.55 * n);
      if (n < 1) w.shadow([X + 14, -16, -2], 290, 150, 0.22 * (1 - n)).done();
      g.poly(sheet, { fill: g.radial(mid, 290, [[0, look.glue], [0.55, mix(look.glue, look.sapwood, 0.55 * n)], [1, mix(look.glue, look.brass, 0.55 * n)]]), stroke: look.edge, width: 1 });
      if (n < 1) cast(w, look, all, 0, { soft: 5, strength: 0.3 * (1 - n) });
      timbers(w, look, all); w.done();
    }
  },
  notes: {
    answer: "Each board gives up half its thickness where they meet. One is cut away from the top and the other from underneath, so the two halves that are left fill each other's gaps and add up to one board. The joint is flat on both sides, and its walls keep the boards from twisting.",
    meet: [["Shoji screens", "The thin strips that hold the paper are called kumiko. Some makers cut the gaps on alternate sides, so the strips weave over and under each other."], ["Bottle crates", "The cardboard dividers in a case of wine use the same idea on edge. Each strip has slots cut halfway, and they slide together."], ["Halving a corner", "Put the same cut at the ends of two boards and they make a flat corner for a picture frame or a workbench."]],
    number: ["1/4", "The most bending strength a board can keep where it is cut to half its thickness. Strength goes with the thickness times itself, and the sharp corners of the gap take away more still. So a joint like this belongs where the load is light or the crossing is held up from below."],
    wrong: ["The notch is there to hook the boards together.", "It lets them share one thickness. Lift the upper board and it comes straight out. Glue or a peg keeps it down, and the wide flat faces inside give the glue plenty to hold."],
    about: { name: "Lap joint", wiki: "https://en.wikipedia.org/wiki/Lap_joint" }, see: ["architecture/i-beam", "textiles/plain-weave", "joinery/glue-line"],
  },
};

/** Where the work happens. The order: the upper board leaves, eight slots are sawn (cut 0 to 8), seven slivers are split off (9 to 16), the upper board comes back with its own gap, turns over and drops in. */
function bench(w, look, s, X) {
  const c = Math.max(0, s.cut), k = Math.min(N, Math.floor(c)), f = c - k, list = [], cracks = [], out = phase(s.open, 0, 1);
  if (s.open > 0) { // cut open: the front of both boards has been lifted away
    const back = splitAt(T - s.deep), up = 330 * out ** 1.4;
    list.push({ blocks: back.low, rings: RED, at: [X, 0, 0] }, { blocks: back.up, wood: "maple", rings: PALE, at: [X, 0, 0], turn: [["z", 90]] });
    if (s.deep > 20) cracks.push(clamp((s.deep - 20) / 5));
    if (out < 0.995) list.push({ blocks: FRONT.low, rings: RED, at: [X, -0.4 - 40 * out, up] }, { blocks: upFront, wood: "maple", rings: PALE, at: [X, -0.4 - 40 * out, up], turn: [["z", 90]] });
  } else {
    // sawing: each slot goes down with a few strokes, then the saw is lifted across to the next
    const sawing = c < N, go = clamp((f - 0.12) / 0.7), depth = sawing ? H * go : 0, gone = clamp(Math.floor(c - 9 + 1e-6), 0, N - 1), breaking = c > 9 && gone < N - 1;
    list.push({ blocks: sawn(k, depth, Math.min(N - 1, gone + (breaking && c - 9 - gone > 0.35 ? 1 : 0))), rings: RED, at: [X, 0, 0] });
    if (c < 9 && s.cut > -1.6) { const next = f > 0.82 && sawing ? (f - 0.82) / 0.18 : 0, enter = 700 * (1 - phase(s.cut, -1.6, 0.2)) ** 1.5, leave = 420 * phase(c, 8, 9), hop = next > 0 ? 6 * Math.sin(Math.PI * next) : 0, z = T - (next > 0 ? H * (1 - phase(next, 0, 0.5)) : depth) + hop + enter + leave, x = slot(sawing ? k : N - 1) + KERF / 2 + phase(next, 0.4, 1) * (k < N - 1 ? SL + KERF : 0), y = 74 + 24 * Math.sin(f * 19) * go * (1 - next);
      list.push(...saw({ at: [X + x, y, z + 0.1], turn: [["z", -90]] })); }
    // the chisel comes in level from the front, flat side down, and one sliver at a time jumps out onto the bench
    if (c > 8 && c < 17) { const i = clamp(c - 9, 0, N - 2), n = Math.floor(i), u = i - n, x = slot(n) + KERF + SL / 2 + phase(u, 0.6, 1) * (SL + KERF), tap = u < 0.35 ? lerp(-5, 14, (u / 0.35) ** 2) : lerp(14, -5, phase(u, 0.4, 0.8)), far = 220 * (1 - phase(c, 8.2, 9)) + 260 * phase(c, 16, 17);
      list.push(...chisel({ at: [X + x, -W + tap - far, H + 0.3], turn: [["z", -90], ["x", 90]], width: 9 })); }
    const gone0 = phase(s.away, 0, 0.62);
    if (gone0 < 1) list.push({ blocks: WHOLE, wood: "maple", rings: PALE, at: [X, 0, T + 640 * gone0 ** 1.7], turn: [["z", 90], ["y", 5 * Math.sin(Math.PI * gone0)]] });
    if (s.lay > 0) list.push(upper(X, s));
  }
  loose.forEach((b, i) => { const u = clamp((c - 9 - i - 0.35) / 1.5); if (u <= 0) return; const q = 1 - (1 - u) ** 1.6, x0 = slot(i) + KERF + SL / 2, x1 = -84 - (i % 4) * 27 - 8 * hash(i, 4) - 520 * phase(s.open, 0, 0.8) ** 1.5, y1 = -74 - 30 * Math.floor(i / 4) - 16 * hash(i, 5), z = lerp(H + H / 2, i % 2 ? H / 2 : SL / 2, q) + 74 * Math.sin(Math.PI * q);
    list.push({ blocks: b, rings: RED, at: [X + lerp(x0, x1, q), lerp(0, y1, q), z], turn: [["y", (i % 2 ? 360 : 270) * q], ["z", (50 + 70 * hash(i, 6)) * q]] }); });
  cast(w, look, list, 0, { soft: 11 }); timbers(w, look, list); w.done();
  // chalk: how high the crossing stands, two boards at first and one in the end
  const tall = Math.max(2 * T * phase(s.x, BENCH - 330, BENCH - 40) * (1 - phase(s.away, 0, 0.12)), T * phase(s.fit, 0.86, 1) * (1 - phase(s.open, 0, 0.12)));
  if (tall > 4) { const x = X + W + 13, y = -L + 3; w.done(); w.g.line([[x + 6, y, tall], [X + W, y, tall]].map(w.p), { stroke: look.chalk, width: 1.3, alpha: clamp(tall / 20) }); chalkArrow(w, look, [x, y, 0], [x, y, tall], { thick: 3.4, both: true }); w.done(); }
  // a split starts in the sharp corner of a gap that is too deep, and runs along the grain
  for (const k of cracks) { const h = T - s.deep, run = 88 * k, n = 12, at = (i, e) => { const u = i / n; return w.p([X + W + run * u, -0.3, h + 3.4 * u - 1.1 * Math.sin(u * 9) * u + e * 1.9 * k * (1 - u) ** 0.8 + (i % n ? 0.5 * (hash(i, 9) - 0.5) : 0)]); }; w.g.poly([...range(n + 1, (i) => at(i, 0.5)), ...range(n, (i) => at(n - 1 - i, -0.5))], { fill: look.edge, stroke: look.edge, width: 0.6 }); }
}
/** The upper board with its gap cut: it comes in lying on its back, then rises, turns over, swings across and settles. */
function upper(X, s) {
  const f = s.fit, turn = [["x", 180 * (1 - phase(f, 0.18, 0.62))], ["z", 90 * phase(f, 0.24, 0.72)]], drop = phase(f, 0.72, 1), z = H + 620 * (1 - phase(s.lay, 0, 1)) ** 1.5 + 96 * phase(f, 0, 0.34) * (1 - drop ** 1.5), c = turned([0, 0, H], turn);
  return { blocks: UP, wood: "maple", rings: PALE, at: [X - c[0], 118 * (1 - phase(f, 0.2, 0.7)) - c[1], z - c[2]], turn };
}
const UP = lap(90, false);
