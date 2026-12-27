import { along, clamp, hash, lerp, length, phase, range, spread, through } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { GRAV, bend, bubbles, collar, drop, earth, floatPose, floatValve, jet, jetPath, pan, pipe, rings, splash, turned, water } from "./parts.mjs";

// An old bathtub in a field, cut open along its length, with a float valve at one end and a cow at the other.
const AT = [-95, -2.6], FULL = 40.4, BRIM = 17, GROUND = 304, ARM = 215;
const TUB = bend([[-175, 14], [-175, 240], [545, 240], [704, 14]], 62, 14), PIPE = bend([[-3600, 372], [-235, 372], [-235, -62], [-95, -62], [-95, 0]], 30);
const PIVOT = floatPose({ at: AT, level: FULL }).pivot, TIMES = ARM / (AT[0] - PIVOT[0]);
// the way of the red drop: along the pipe, out through the gap, across the tub, to the cow
const WAY = [...PIPE.slice(0, -1), [-95, -9.5], [-88, 4], [-76, 17], [-69, 40], [-64, 75], [-56, 120], [-30, 156], [30, 172], [110, 168], [200, 140], [280, 104], [346, 78]], TOTAL = length(WAY);
const upTo = (i) => length(WAY.slice(0, i)) / TOTAL, N = PIPE.length, SEAT = upTo(N), GAP = upTo(N + 2.0), POOL = upTo(N + 8), MOUTH = 1, SWALLOWED = 1.2, COMING = SEAT - 250 / TOTAL, FAR = SEAT - 760 / TOTAL;

const SINK = GAP + 70 / TOTAL, along01 = (u) => (u - POOL) / (1 - POOL); // it passes under the surface, then crosses the tub

// What one drink does to the water, worked out in small steps: the cow takes some, and the valve lets in as much as its gap allows.
const LAST = 10.5, STEP = 1 / 60, sips = (t) => 88 * phase(t, 1.1, 1.5) * (1 - phase(t, 4, 4.4)) * (1 + 0.4 * Math.sin(t * 9.5));
const DRINK = (() => { let l = FULL; return range(Math.ceil(LAST / STEP) + 2, (i) => { const now = l; l = Math.max(FULL, l + STEP * (sips(i * STEP) - 52 * floatPose({ at: AT, level: l }).open)); return now; }); })();
const head = (t) => phase(t, 0, 1.2) * (1 - phase(t, 4.3, 5.8));

/** The whole scene for these numbers: the water, the ball, the cow. */
function scene(s, env) {
  const t = env?.since?.drink ?? Infinity, live = t < LAST, i = live ? Math.floor(t / STEP) : 0;
  const drunk = live ? (lerp(DRINK[i], DRINK[i + 1], t / STEP - i) - FULL) * (1 - phase(t, LAST - 1.6, LAST)) : 0;
  const level = s.level + drunk - (FULL - BRIM) * phase(s.hold, 0, 70), ball = Math.max(level, FULL + s.hold), pose = floatPose({ at: AT, level: ball });
  return { level, ball, open: pose.open, pose, cow: live ? lerp(s.cow, 1, head(t)) : s.cow, spill: phase(s.hold, 60, 110), dry: live ? clamp((t - 4.4) / 2.4) : 1 };
}

const VALVE = [-262, -112, 470, 372], VTALL = [-196, -112, 350, 400], CLOSE = [-186, -92, 214, 184], CTALL = [-176, -100, 170, 220], WIDE = [-262, -330, 860, 660], WTALL = [-185, -560, 650, 1000];
export default {
  ask: "How does a trough fill itself up, and why doesn't it spill over?",
  live: true, still: 0.4,
  opening: { level: FULL, cow: 0, drop: FAR, next: SEAT - 2600 / TOTAL, lever: 0, hold: 0 },
  frame: WIDE, tall: WTALL,
  title: { at: "tl", set: { level: 84, cow: 1 }, room: [0, 0.22, 1, 1], frame: [-100, -232, 700, 552], tall: [-150, -876, 600, 760] }, thumb: 4,
  beats: [
    { say: "A cow drinks from her trough, an old bathtub. The water goes down, and nobody is around to turn a tap.", at: "tl", set: { level: 96, cow: 1, drop: FAR }, frame: WIDE, tall: WTALL },
    { say: "A hollow brass ball floats at the other end. When the water sinks, the ball sinks with it, and its arm swings down.", at: "tr", set: { level: 146, cow: 0, drop: COMING }, frame: VALVE, tall: VTALL },
    { say: "Close to its hinge, the arm carries a small plug. The plug has dropped away from the mouth of the pipe, so water pours in around it.", at: "r", set: { level: 130, drop: GAP }, frame: CLOSE, tall: CTALL },
    { say: "The water rises and lifts the ball. The ball lifts the arm, the plug closes in on the pipe, and the stream gets thinner.", at: "tr", set: { level: 72, drop: POOL, next: COMING }, frame: [-190, -84, 372, 300], tall: [-186, -92, 330, 370] },
    { say: "At the full line, the water shuts off its own tap.", size: "l", at: "r", set: { drop: POOL, next: SEAT }, frame: [-160, -78, 132, 120], tall: [-160, -84, 130, 170] },
    { say: `The ball sits ${["", "", "", "", "", "", "six", "seven", "eight"][Math.round(TIMES)]} times as far from the hinge as the plug does. So a gentle lift at the ball becomes a push seven times as strong at the plug, and that holds back the pipe.`, at: "tr", set: { drop: POOL, next: SEAT, lever: 1 }, frame: [-196, -84, 372, 262], tall: [-182, -92, 324, 340] },
    { say: "The cow takes a drink, the ball dips, and the pipe gives back what she took. Then the ball rises and shuts it again.", at: "tl", set: { level: 62, cow: 1, drop: MOUTH, next: GAP }, frame: WIDE, tall: WTALL },
  ],
  play: { say: "Give the cow a drink. Then find a way to make the trough spill over.", at: "tl", set: { level: FULL, cow: 0.5, drop: SWALLOWED, next: SEAT, lever: 0 }, frame: WIDE, tall: [-185, -470, 650, 1000] },
  handles: [{ key: "hold", min: 0, max: 150, label: "How far the ball is pushed under", value: (s, env) => { const w = scene(s, env), cm = Math.round(s.hold / 5); return cm < 1 ? (w.level > FULL + 1 ? "The ball has dipped with the water, and the pipe is filling the trough." : "The ball floats at the full line, and the plug shuts the pipe.") : `The ball is held ${cm} centimeters under, so the pipe stays open. ${w.spill > 0 ? "Water spills over the rim" : "The water rises past the full line"}.`; }, from: 8, at: (s, env) => scene(s, env).pose.ball }],
  buttons: [{ name: "drink", label: "Let the cow drink", from: 8, lasts: LAST, set: { hold: 0, next: SEAT }, says: "The cow drinks, the ball sinks with the water, and the pipe opens. Then the trough fills, and the ball shuts the pipe again" }],
  strip: [1, 3, 5, 7],
  draw(g, s, env) {
    const { look } = env, t = env.t ?? 0, w = scene(s, env), { level, open } = w, wet = Math.min(1, open * 5);
    meadow(g, look);
    for (const x of [-96, 520]) turned(g, look, [[24, 0], [19, 7], [10, 18], [8.5, 29], [15, 37], [17, 45], [13, 53]], look.iron, { at: [x, 252] });
    pan(g, look, TUB, { wall: 15 });
    g.with({ clip: TUB }, () => g.rect(-180, FULL - 1, 900, 9, { fill: g.linear([0, FULL - 1], [0, FULL + 8], [[0, alpha(look.porcelain, 0.42)], [0.25, alpha(look.porcelain, 0.2)], [1, alpha(look.porcelain, 0)]]) })); // the ring of lime left where the water always stops
    water(g, look, TUB, { level, t, amp: 1.7, over: 340 });
    pipe(g, look, PIPE, { from: -190, over: 520, flow: 150 * open, t });
    const bead = (k) => { if (s[k] <= 0.2) return; const u = clamp(s[k], 0, 1), a = along(WAY, u).p, b = inside(w), m = Math.max(phase(along01(s[k]), 0.5, 1) * phase(w.cow, 0.8, 1), phase(s[k], 1, 1.02)); return [lerp(a[0], b[0], m), lerp(a[1], b[1], m)]; }, red = (k, o) => { const q = bead(k); if (q) drop(g, look, q, Math.max(9.5, 6.5 * g.px), o); };
    for (const k of ["drop", "next"]) if (s[k] <= SEAT) red(k);
    for (const y of [236, 96]) collar(g, look, [-235, y], [0, 1]); collar(g, look, [-168, -62], [1, 0], { r: 25, long: 16 });
    const V = 34 + 40 * open, reach = 15 + V * Math.sqrt((2 * Math.max(1, level - 4)) / GRAV), falls = [-1, 1].map((k) => [AT[0] + k * reach, level]);
    if (wet > 0) for (const f of falls) bubbles(g, look, [f[0] - 13, level + 3, f[0] + 13, level + 24 + 50 * open], { n: 9, t, r: 2.6, alpha: 0.75 * wet });
    if (s.drop > GAP) red("drop");
    if (w.cow > 0) { const a = w.cow * clamp((level + 12 - 30) / 20 + 0.4); if (w.cow > 0.97) for (const o of [0, 0.5]) rings(g, look, [336, level], 78, (t * 0.55 + o) % 1, 0.1); cow(g, look, w, t); if (w.dry < 1) for (let i = 0; i < 7; i++) { const u = (w.dry * 2.4 + i * 0.37) % 1, m = muzzle(w); g.circle([m[0] + 14 + 9 * spread(i, 2), m[1] + 34 + 170 * u * u], 2.6 + hash(i, 3) * 1.6, { fill: look.foam, stroke: look.edge, width: 0.8, alpha: Math.min(1, a + 1) * (1 - w.dry) }); } }
    floatValve(g, look, { at: AT, level: w.ball, t }); for (const k of ["drop", "next"]) if (s[k] > SEAT && s[k] <= SINK) red(k, { alpha: 1 - phase(s[k], GAP, SINK) }); collar(g, look, [AT[0], -34], [0, 1], { r: 37, long: 13 });
    water(g, look, TUB, { level, t, amp: 1.7, over: 340, alpha: 0.4, glints: 0 });
    if (s.drop > SINK && along01(s.drop) < 0.9) red("drop", { alpha: phase(s.drop, SINK, POOL) * (1 - phase(along01(s.drop), 0.5, 0.9)) });
    if (wet > 0) for (const [i, f] of falls.entries()) splash(g, look, f, { size: 7 + 7 * open, t: t + i * 0.6, alpha: wet, n: 12 });
    if (w.spill > 0) for (const [x, k] of [[-196, -1], [724, 1]]) { const path = jetPath([x, 9], 26, GROUND - 2, k); jet(g, look, path, { thick: 15 * w.spill, v: 190, t, until: clamp(w.spill * 1.6) }); splash(g, look, [path.at(-1)[0], GROUND - 2], { size: 13, t, alpha: clamp(w.spill * 3 - 2) }); }
    if (s.lever > 0) lever(g, look, w.pose, s.lever);
    grass(g, look, 1);
  },
  notes: {
    answer: "A hollow ball floats on the water at the end of an arm. When the water drops, the ball drops too, and the arm lets a small plug fall away from the supply pipe. As the trough fills, the rising ball lifts the plug back against the pipe until no more water gets through.",
    meet: [
      ["Toilets", "Lift the lid of the tank. Inside there is either a ball on an arm or a cup that slides up a post, doing the same job."],
      ["Roof tanks", "In many cities a tank on the roof fills this way, day and night, and nobody has to go up and turn a tap."],
      ["Old cars", "A carburetor keeps a small bowl of gasoline at one level with a float and a tiny needle in place of the plug."],
      ["Mexico, 1790", "José Antonio de Alzate, a priest and scientist, described a float valve like this one in his own journal."],
    ],
    number: [`${Math.round(TIMES)}×`, "On this valve the ball sits seven times as far from the hinge as the plug, so the plug presses seven times as hard as the ball lifts."],
    wrong: ["The water runs at full speed until the tank is full.", "With a valve like this it slows down little by little. The nearer the water gets to the line, the thinner the stream, so the last bit takes the longest."],
    about: { name: "Float valve", wiki: "https://en.wikipedia.org/wiki/Float_valve" }, see: ["objects/toilet", "mechanics/leverage", "water/buoyancy", "water/water-tower"],
  },
};

const LAND = [[-1300, GROUND], ...range(60, (i) => [-1300 + i * 54, GROUND + 3 * Math.sin(i * 1.3) + 2 * Math.sin(i * 0.47)]), [1900, GROUND], [1900, 1100], [-1300, 1100]];
function meadow(g, look) { g.rect(-1300, 1000, 3200, 2200, { fill: mix(look.ground, look.edge, 0.55) }); earth(g, look, LAND, { stones: 190, dark: 0.55 }); g.line(LAND.slice(1, 61), { stroke: mix(look.deep, look.brass, 0.3), thick: 5 }); grass(g, look, 0); }
/** Grass in tufts, some behind the tub and some in front of it. */
function grass(g, look, front) {
  const [x0, , x1] = g.env.view, c = mix(look.deep, look.brass, front ? 0.42 : 0.2);
  for (let i = Math.floor(x0 / 46) - 1; i < x1 / 46 + 1; i++) { if (hash(i, 20 + front) < (front ? 0.5 : 0.2)) continue; const x = i * 46 + 30 * hash(i, 5 + front); for (let k = 0; k < 6; k++) { const h = 11 + 22 * hash(i * 7 + k, 8 + front), a = spread(i * 7 + k, 9), b = [x + k * 3.4, GROUND + 4], e = [b[0] + a * 13, b[1] - h], m = [b[0] + a * 3, b[1] - h * 0.6]; g.poly([[b[0] - 1.6, b[1]], [m[0] - 1.1, m[1]], e, [m[0] + 1.1, m[1]], [b[0] + 1.6, b[1]]], { fill: shade(c, 0.22 * spread(i + k, 4)) }); } }
}

/** How far each end of the arm is from the hinge, and what the lift at the ball becomes at the plug. Arrow length is computed from the lever. */
function lever(g, look, pose, k) {
  const { pivot: v, ball: b } = pose, reach = AT[0] - v[0], small = 15, big = (small * (b[0] - v[0])) / reach;
  range(7, (i) => i + 1).forEach((i) => { const u = phase(k, 0.08 * i, 0.08 * i + 0.3), x = i === 7 ? b[0] : v[0] + reach * i, r = Math.max(3.6, 3.4 * g.px); if (u <= 0) return; g.circle([x, v[1]], r * u, { fill: look.foam, stroke: look.edge, width: 1.1 }); g.label(String(i), i === 1 ? [x + 9, v[1] - 9] : [x, (i === 7 ? b[1] - 40 : v[1] - 13)], { size: 17, anchor: i === 1 ? "start" : "middle", color: look.ink, alpha: u, bold: true }); });
  for (const [x, y, l, a] of [[b[0], b[1] + 39, small, 0.45], [AT[0], v[1] + 12, big, 0.55]]) { const L = l * phase(k, a, 1), h = Math.min(13, L * 0.75), m = Math.min(1, L / 14); if (L > 0.4) g.poly([[x, y], [x + 11 * m, y + h], [x + 4.4 * m, y + h], [x + 4.4 * m, y + L], [x - 4.4 * m, y + L], [x - 4.4 * m, y + h], [x - 11 * m, y + h]], { fill: look.dye, stroke: look.edge, width: 1.3 }); }
}

// ---- The cow, a Jersey, drawn lying along x with her nose at the origin, then turned down to the water.
const TILT = -0.76, HEAD = through([[3200, -640], [1500, -340], [1000, -250], [720, -196], [560, -172], [450, -160], [392, -162], [348, -160], [306, -142], [264, -112], [214, -90], [150, -78], [92, -70], [50, -65], [20, -54], [3, -34], [-4, -10], [0, 12], [10, 27], [16, 42], [34, 58], [64, 64], [104, 62], [152, 70], [204, 92], [250, 120], [292, 140], [336, 150], [410, 176], [540, 232], [720, 316], [1000, 440], [1500, 640], [3200, 1300]], 6, false);
const EAR = through([[330, -112], [366, -146], [424, -158], [486, -138], [452, -106], [396, -86], [338, -84]], 7, true), INNER = through([[350, -112], [384, -134], [428, -142], [468, -134], [436, -114], [392, -98]], 7, true), HORN = through([[296, -138], [304, -168], [296, -196], [272, -218], [238, -228], [276, -240], [314, -226], [336, -194], [338, -154]], 6, false);
const muzzle = (w) => { const u = 1 - w.cow; return [300 + 120 * u + 1000 * Math.max(0, u - 0.45) ** 1.5, 50 + (w.level - FULL) * w.cow - 300 * u ** 0.9]; }, lean = (w) => TILT + 0.35 * (1 - w.cow);
const inside = (w) => { const m = muzzle(w), a = lean(w); return [m[0] + 120 * Math.cos(a), m[1] + 120 * Math.sin(a)]; };
function cow(g, look, w, t) {
  const at = muzzle(w), T = look.timber, dark = mix(look.edge, T, 0.16), pale = look.porcelain; if (at[0] > g.env.view[2] + 40) return;
  g.with({ at, rot: lean(w) + 0.008 * Math.sin(t * 4.2) * w.cow }, () => {
    const horn = (dx, dy, k) => g.with({ at: [dx, dy] }, () => g.poly(HORN, { fill: g.linear([238, -228], [320, -146], [[0, shade(dark, 0.1)], [0.22, shade(pale, -0.34 - k)], [0.6, shade(pale, 0.05 - k)], [1, shade(pale, -0.24 - k)]]), stroke: look.edge, width: 1.3 }));
    horn(-34, 2, 0.24);
    g.poly(HEAD, { fill: g.linear([250, -160], [330, 170], [[0, shade(T, 0.34)], [0.3, shade(T, 0.06)], [0.62, shade(T, -0.22)], [1, shade(T, -0.58)]]), stroke: look.edge, width: 1.5 });
    g.with({ clip: HEAD }, () => {
      g.ellipse([120, 78], 170, 52, { fill: g.radial([120, 78], 150, [[0, alpha(pale, 0.42)], [1, alpha(pale, 0)]]) }).circle([228, -48], 58, { fill: g.radial([228, -48], 58, [[0, alpha(pale, 0.62)], [0.5, alpha(pale, 0.3)], [1, alpha(pale, 0)]]) });
      g.circle([26, -4], 100, { fill: g.radial([26, -4], 100, [[0, alpha(pale, 1)], [0.62, alpha(pale, 0.92)], [1, alpha(pale, 0)]]) });
      // the big flat cheek and the folds of the neck
      g.poly(through([[372, -96], [340, -30], [334, 40], [300, 120], [296, 160], [420, 200], [470, 60], [440, -70]], 8, true), { fill: g.linear([310, 0], [470, 30], [[0, alpha(shade(T, -0.72), 0.55)], [1, alpha(shade(T, -0.72), 0)]]) });
      for (const [x, k] of [[430, 1], [520, 1.15], [625, 1.3]]) g.line(through([[x - 24, -80 * k], [x, 10], [x - 6, 90 * k], [x - 46, 160 * k]], 8, false), { stroke: shade(T, -0.6), width: 1.2, alpha: 0.4 });
      for (let i = 0; i < 210; i++) { const x = 90 + 640 * hash(i, 1), y = lerp(-150 - 0.05 * x, 60 + 0.34 * x, hash(i, 2)), a = 0.12 + (y / 420) + 0.2 * spread(i, 3), l = 8 + 12 * hash(i, 4); if (Math.hypot(x - 228, y + 48) < 34) continue; g.line([[x, y], [x + l * Math.cos(a), y + l * Math.sin(a)]], { stroke: shade(T, i % 2 ? -0.42 : 0.42), width: 1, alpha: 0.32 }); }
      // the wet nose
      const nose = through([[34, -66], [6, -44], [-12, -8], [-4, 14], [12, 26], [34, 14], [48, -8], [50, -38]], 7, true); g.poly(nose, { fill: g.linear([4, -56], [40, 24], [[0, shade(dark, 0.34)], [0.4, dark], [1, shade(dark, -0.3)]]) });
      g.line(through([[12, -48], [4, -34], [1, -16]], 6, false), { stroke: look.foam, thick: 3, alpha: 0.6 });
      g.poly(through([[14, -32], [26, -36], [36, -26], [32, -14], [24, -20], [16, -22]], 6, true), { fill: look.edge, stroke: shade(dark, 0.5), width: 1 });
      g.line(through([[8, 27], [30, 35], [56, 38], [82, 34]], 6, false), { stroke: look.edge, width: 1.6 });
      for (let i = 0; i < 9; i++) g.dot([50 + 24 * hash(i, 30), -12 + 34 * hash(i, 31)], 1.1, shade(pale, -0.6));
    });
    // the eye
    const eye = through([[206, -48], [218, -61], [236, -63], [252, -50], [238, -40], [220, -39]], 7, true);
    g.poly(eye, { fill: g.radial([229, -51], 20, [[0, look.edge], [0.7, mix(look.edge, T, 0.2)], [1, look.edge]]), stroke: look.edge, width: 1.6 }).line(through([[200, -46], [215, -65], [238, -68], [258, -52]], 7, false), { stroke: look.edge, thick: 4, cap: "round" });
    g.circle([222, -55], 3.6, { fill: look.foam }).ellipse([238, -46], 5, 1.8, { fill: look.water, alpha: 0.6 }, 0.3); for (let i = 0; i < 6; i++) { const x = 205 + i * 7; g.line([[x, -58 - 4 * Math.sin(i * 0.62)], [x - 9 + i, -72 - 4 * Math.sin(i * 0.62)]], { stroke: look.edge, width: 1.3 }); }
    horn(0, 0, 0);
    for (let i = 0; i < 24; i++) { const x = 298 + i * 3; g.line(through([[x, -148 - 6 * Math.sin(i * 0.2)], [x - 14, -156 - 5 * hash(i, 6)], [x - 34 - 14 * hash(i, 7), -140 + 16 * hash(i, 8)]], 5, false), { stroke: shade(T, [-0.36, 0.26, -0.12][i % 3]), thick: 4.6, cap: "round" }); }
    // the ear, with its tag
    g.with({ at: [336, -100], rot: 0.36 + 0.05 * Math.sin(t * 1.3) }, () => g.with({ at: [-336, 100] }, () => {
      g.poly(EAR, { fill: g.linear([400, -160], [410, -84], [[0, shade(T, 0.24)], [1, shade(T, -0.4)]]), stroke: look.edge, width: 1.4 }).poly(INNER, { fill: mix(pale, T, 0.45) });
      for (let i = 0; i < 12; i++) g.line([[356 + i * 6, -108 - 2 * i * 0.4], [384 + i * 6, -118 - 8 * hash(i, 3)]], { stroke: i % 2 ? pale : shade(T, -0.3), width: 1, alpha: 0.7 });
      g.rect(408, -122, 26, 32, { r: 5, fill: g.linear([408, -122], [434, -90], [[0, shade(look.brass, 0.5)], [1, shade(look.brass, -0.05)]]), stroke: look.edge, width: 1.2 }).circle([421, -116], 2.4, { fill: look.edge }).type("7", [421, -101], 17, { fill: look.edge, weight: 700 });
    }));
  });
}
