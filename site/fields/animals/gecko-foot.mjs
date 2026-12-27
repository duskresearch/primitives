import { TAU, clamp, hash, lerp, range, smooth, spread, through, turn } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { skin } from "./parts.mjs";

// One zoom, from a whole tokay gecko (30 cm) to the end of one hair (a quarter of a thousandth of a millimeter), always about the same point F on one toe.
// Lengths are micrometers. s.z is the zoom: 10^z page units for each micrometer. In the side view the wall's surface is y = 0 and the toe's tip points right.
const HAIR = 110, GAP = 45, NEXT = 24, LET = GAP + 10, CURL = 7000, TIP = 6000, BASE = -14000, RIDGE = 1000, ROWS = 19, FIRST = -13400;
// a hair is 110 long. It lies at asin(45 / 110) = 24 degrees and lets go once its root is 55 above the wall, which is 30 degrees
// On a phone the page is taller than wide, so once the wall is clear the whole drawing lies on its side: the wall stands at the right and the toe points up it
const UP = -Math.PI / 2, held = (peel) => range(ROWS, (i) => front(peel) + Math.sqrt(2 * CURL * (LET - GAP)) > FIRST + i * RIDGE + 600).filter(Boolean).length;
const front = (peel) => lerp(TIP + 600, BASE, peel);
/** Where a piece of the toe is once the toe has curled: s along the wall, h above it. */
const curl = (sf) => (s, h) => { if (s <= sf) return [s, -h]; const a = (s - sf) / CURL; return [sf + (CURL - h) * Math.sin(a), -CURL + (CURL - h) * Math.cos(a)]; };
/** The wall is bumpy close up. */
const bump = (x) => 0.16 * Math.sin(x * 2.3 + 0.6) + 0.1 * Math.sin(x * 5.1 + 2) + 0.24 * Math.sin(x * 0.83);

export default {
  ask: "How does a gecko stick to a wall without glue?",
  opening: { z: -2.74, mid: 1, rot: 62, turn: 0, side: 0, peel: 0, strand: 0, tips: 0, pull: 0, angle: 0, ox: 0, oy: 0 },
  frame: [-330, -205, 660, 410], tall: [-190, -230, 380, 460],
  title: { set: { rot: 70 }, frame: [-265, -180, 530, 330], tall: [-166, -212, 366, 420], at: "bl" },
  beats: [
    { say: "A tokay gecko clings to a bare wall, head up. Its feet are dry. There is no glue on them, and there are no suction cups.", set: { rot: 6, z: -2.8 }, frame: [-250, -215, 500, 430], tall: [-150, -235, 300, 470], at: "r" },
    { say: "Make the wall clear and walk around behind it. Pale ridges cross the underside of every toe.", set: { rot: 0, mid: 0, turn: 1, z: -1.98, ox: 70 }, frame: [-250, -215, 500, 430], tall: [-182, -190, 364, 500], at: "r" },
    { say: "Now look at one toe from the side. About twenty ridges rest on the wall, one behind the other.", set: { rot: 0, mid: 0, turn: 1, side: 1, z: -1.62, ox: 130, oy: 40 }, frame: [-330, -140, 660, 260], tall: [-128, -352, 300, 556], at: "bl", flood: "bone" },
    { say: "Closer, every ridge is a brush.", size: "l", set: { rot: 0, mid: 0, turn: 1, side: 1, z: -0.06, ox: -10, oy: 60 }, frame: [-300, -170, 600, 300], tall: [-108, -236, 225, 416], at: "bl", flood: "bone" },
    { say: "The dark band is one hair from your head. The gecko's hairs are more than ten times thinner, and one foot has about half a million of them.", set: { rot: 0, mid: 0, turn: 1, side: 1, z: 0.36, strand: 1, ox: 0, oy: 70 }, frame: [-240, -150, 480, 260], tall: [-125, -262, 240, 444], at: "bl", flood: "bone" },
    { say: "Each hair splits again, into hundreds of flat ends. They are so thin that they bend to fit tiny bumps in the wall.", set: { rot: 0, mid: 0, turn: 1, side: 1, z: 1.24, tips: 1, ox: 55, oy: 45 }, frame: [-150, -108, 300, 185], tall: [-92, -116, 165, 304], at: "bl", flood: "bone" },
    { say: "Any two things pull on each other when they almost touch. The pull is tiny, and a small gap all but ends it. These ends leave almost no gap.", set: { rot: 0, mid: 0, turn: 1, side: 1, z: 1.86, tips: 1, pull: 1, ox: 50, oy: 35 }, frame: [-130, -95, 260, 150], tall: [-78, -120, 132, 244], at: "br", flood: "bone" },
    { say: "Added up over a whole foot, those tiny pulls can hold much more than the gecko weighs. The hard part is letting go.", set: { rot: 0, mid: 0, turn: 1, z: -1.76, pull: 1, ox: 20 }, frame: [-250, -215, 500, 430], tall: [-200, -186, 400, 650], at: "r" },
    { say: "A hair holds while it lies low along the wall. Tip it up past 30 degrees and its ends come off.", set: { rot: 0, mid: 0, turn: 1, side: 1, z: 0.16, peel: 0.3432, pull: 1, angle: 1, ox: -60, oy: 60 }, frame: [-260, -165, 520, 270], tall: [-135, -215, 235, 430], at: "bl", flood: "bone" },
    { say: "The gecko curls its toes up from the tips and lets go one row at a time. All those tiny pulls hold it up together, and it never has to beat them all at once.", set: { rot: 0, mid: 0, turn: 1, side: 1, z: -1.64, peel: 0.66, pull: 1, ox: 90, oy: 110 }, frame: [-330, -190, 660, 370], tall: [-235, -290, 430, 520], at: "tl", flood: "bone" },
  ],
  play: { say: "Pull the claw up and over until no row is left holding. Red rows still grip the wall.", set: { rot: 0, mid: 0, turn: 1, side: 1, z: -1.64, peel: 0.4, pull: 1, angle: 0, ox: 90, oy: 110 }, frame: [-330, -190, 660, 370], tall: [-235, -290, 430, 520], at: "tr", flood: "bone" },
  handles: [{ key: "peel", min: 0, max: 1, label: "How far the toe is curled up", value: (s) => `${held(s.peel)} of ${ROWS} rows are holding`, from: 11, at: (s, env) => { const k = 10 ** s.z, p = curl(front(s.peel))(TIP + 1900, 900), q = [s.ox + p[0] * k, s.oy + p[1] * k]; return env?.tall ? turn(q, UP) : q; } }],
  strip: [2, 4, 6, 9],
  draw(g, s, env) {
    const tilt = env.tall ? UP * smooth(clamp(s.turn * 2 - 1)) : 0, words = []; if (tilt) { const [x0, y0, x1, y1] = env.view, q = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map((p) => turn(p, -tilt)), X = q.map((p) => p[0]), Y = q.map((p) => p[1]); env = { ...env, view: [Math.min(...X), Math.min(...Y), Math.max(...X), Math.max(...Y)] }; }
    const { look } = env, k = 10 ** s.z, th = (s.rot * (env.tall ? 0.42 : 1) * Math.PI) / 180, mm = k * 1000, c = Math.cos(th), n = Math.sin(th);
    // the title keeps the middle of the gecko in the middle of the page. After that the page follows F
    const B = [64, 62], at = [s.ox - s.mid * mm * (B[0] * c - B[1] * n), s.oy - s.mid * mm * (B[0] * n + B[1] * c)];
    const side = Math.max(s.side, smooth((s.z + 1.72) / 0.2) * (s.turn > 0.5 ? 1 : 0)); s = { ...s, side }; g.flood(mix(look.ground, look.bone, smooth(side)));
    g.with({ rot: tilt }, () => {
      if (s.side < 1 && s.z < -1.2) wall(g, look, env, s, at, mm, th);
      if (s.side < 0.999) g.with({ at, rot: th }, () => { const f = Math.cos(Math.PI * s.turn), flat = Math.cos((s.side * Math.PI) / 2); gecko(g, look, mm, [Math.abs(f) < 0.02 ? 0.02 : f, flat], f, Math.sin(Math.PI * s.turn), s.z, s.pull); });
      if (s.side > 0.001) sideView(g, look, env, s, k, words);
    });
    for (const [text, p, o] of words) g.label(text, turn(p, tilt), o);
  },
  notes: {
    answer: "A climbing gecko's toes carry hundreds of thousands of tiny hairs, and every hair splits into hundreds of flat ends. The ends get so close to a wall that the weak pull between any two touching surfaces adds up to a strong grip. No glue is needed. To let go, the gecko curls its toes and peels them off row by row.",
    meet: [["On a ceiling or a window", "House geckos hold on upside down and on clean glass, where claws find nothing to grip."], ["Tape", "Pull sticky tape straight off and it fights you. Peel it from one end and only a thin line has to let go at a time. A gecko's toe comes off the same way."], ["Grippers", "Engineers make rubber pads covered in tiny wedges that hold when pulled sideways and release when relaxed. They have been tested on the International Space Station."], ["Dirty feet", "The hairs clean themselves. After a few steps on a clean surface, most of the dust is left behind on the wall."]],
    number: ["500,000", "The usual count of hairs on one foot of a tokay gecko. Some later counts are higher. Each hair is about a tenth of a millimeter long."],
    wrong: ["Geckos have sticky feet, or suction cups.", "Their feet are dry, and they hold on in a vacuum too, where suction cannot work. The grip comes from very close contact over hundreds of millions of hair ends."],
    about: { name: "Gecko feet", wiki: "https://en.wikipedia.org/wiki/Gecko_feet" }, see: ["animals/slithering", "mechanics/static-friction"],
  },
};

// ---------------------------------------------------------------- the whole animal, in millimeters around F. Climbing up the page, seen from outside, its left front foot at the left
const SPINE = through([[74, -62], [72, -48], [68, -26], [66, -8], [64, 18], [64, 48], [68, 76], [72, 98], [72, 122], [62, 150], [48, 174], [42, 200], [52, 224], [70, 238]], 7);
const WIDTH = [[0, 3.4], [0.03, 9.5], [0.075, 14.5], [0.115, 17], [0.15, 13], [0.18, 11.4], [0.25, 17], [0.36, 20], [0.45, 15.5], [0.5, 11], [0.56, 9.4], [0.7, 7.4], [0.85, 4.6], [1, 0.8]];
const wide = (t) => { let i = 0; while (i < WIDTH.length - 2 && WIDTH[i + 1][0] < t) i++; const [a, b] = [WIDTH[i], WIDTH[i + 1]]; return lerp(a[1], b[1], smooth((t - a[0]) / (b[0] - a[0]))); };
// every leg: hip, knee, palm, the way its middle toe points, and the bend between toes
const LEGS = [[[62, 4], [42, 15], [22, 0], 180, 1], [[72, 6], [96, -8], [112, -34], -62, -1], [[66, 84], [36, 76], [26, 104], 152, 1], [[76, 84], [104, 92], [106, 122], 36, -1]];
const FAN = [-82, -38, 0, 36, 84], REACH = [15, 19, 20, 19.5, 16];
const slate = (look) => mix(mix(look.river, look.bone, 0.42), look.coal, 0.12), sole = (look) => mix(look.bone, look.carmine, 0.13);

function toe(g, look, p, a, L, under, fine, pull) {
  const d = [Math.cos(a), Math.sin(a)], q = (u, v) => [p[0] + d[0] * u - d[1] * v, p[1] + d[1] * u + d[0] * v], w = (t) => (t < 0.22 ? lerp(2.2, 1.9, t / 0.22) : t < 0.55 ? lerp(1.9, 3.5, smooth((t - 0.22) / 0.33)) : 3.5 * Math.sqrt(Math.max(0, 1 - Math.max(0, (t - 0.72) / 0.28) ** 2.4))), top = range(29, (i) => q((L * i) / 28, -w(i / 28))), bot = range(29, (i) => q((L * i) / 28, w(i / 28))), line = [...top, ...bot.reverse()], c = under ? sole(look) : slate(look);
  g.poly([q(L - 1.6, -0.75), q(L + 0.9, -0.5), q(L + 2.6, 0.25), q(L + 0.7, 0.6), q(L - 1.6, 0.75)], { fill: look.coal });
  g.poly(line, { fill: shade(c, under ? -0.08 : -0.05), stroke: look.edge, width: 1.3 });
  if (under) { const rows = 18; for (let i = 0; i < rows; i++) { const t = 0.16 + (0.78 * i) / (rows - 1), x = L * t, h = w(t) * 0.86, b = L * 0.021; g.poly([...range(9, (j) => { const v = j / 4 - 1; return q(x + b * 1.3 - 0.5 * v * v, v * h); }), ...range(9, (j) => { const v = 1 - j / 4; return q(x - b * 0.55 - 0.5 * v * v, v * h); })], { fill: mix(shade(look.bone, 0.18), look.carmine, 0.9 * smooth(pull * 1.6 - 0.05 * i)), stroke: fine ? mix(look.shadow, look.carmine, 0.3) : null, width: 0.8 }); } }
  else g.poly(range(7, (i) => { const x = L * (0.2 + 0.1 * i); return [q(x, -w(0.2 + 0.1 * i) * 0.7), q(x + 0.5, 0), q(x, w(0.2 + 0.1 * i) * 0.7), q(x - 0.25, 0)]; }), { fill: shade(c, -0.3), alpha: 0.7 });
}
/** f and h are the cosine and sine of the turn. Halfway round we look along the wall, and its body stands out from it, a little flatter than round. */
function gecko(g, look, mm, [fx, fy], f, h, z, pull) {
  const under = f < 0, plump = (t) => 0.42 * wide(t), n = SPINE.length - 1, top = smooth(clamp(f / 0.4)), flank = smooth(clamp((f + 0.3) / 0.35)), belly = smooth(clamp(-f / 0.4)), c = mix(mix(look.bone, slate(look), 0.22), slate(look), flank), limbC = under ? mix(look.bone, slate(look), 0.22) : slate(look), O = { stroke: look.edge, width: 1.6 }, fine = z > -2.4;
  // the shadow first, on the wall
  const S = skin(SPINE.map(([x, y], i) => [x * f - plump(i / n) * h, y]), (t) => Math.hypot(wide(t) * f, plump(t) * h)), thigh = (t) => lerp(8.4, 4.2, smooth(t * 1.15)), limbs = LEGS.map(([hip, kn, p]) => skin(through([[hip, 7], [kn, 12], [p, 2.6]].map(([q, up]) => [q[0] * f - up * h, q[1]]), 12), (t) => thigh(t) * Math.hypot(f, 0.8 * h))), out = [mm, mm * fy], group = (o, f) => g.with({ scale: [mm * fx, mm * fy], at: o }, f);
  if (top > 0) group([5 * mm * Math.abs(fx), 6 * mm], () => { const o = { fill: look.shadow, alpha: 0.34 * top }; g.poly(skin(SPINE, wide).outline, o); for (const [hip, kn, p] of LEGS) g.poly(skin(through([hip, kn, p], 12), thigh).outline, o); });
  group([0, 0], () => {
    LEGS.forEach(([, , p, dir, m], i) => { FAN.forEach((f, j) => { const a = ((dir + f * m) * Math.PI) / 180; toe(g, look, [p[0] + Math.cos(a) * 2, p[1] + Math.sin(a) * 2], a, REACH[j] + 6, under, fine, under ? pull : 0); }); g.with({ scale: [1 / fx, 1] }, () => { const palm = [p[0] * f - 2.6 * h, p[1]], wide = Math.hypot(f, 0.42 * h); g.ellipse(palm, 6.2 * wide, 6.2, { fill: limbC, ...O }); g.poly(limbs[i].outline, { fill: limbC, ...O }); g.ellipse(palm, 5.5 * wide, 5.5, { fill: limbC }); }); if (under) { const pads = []; for (let n = 0; n < 46; n++) { const r = 5.6 * Math.sqrt((n + 0.5) / 46), t = n * 2.4; pads.push([p[0] + r * Math.cos(t), p[1] + r * Math.sin(t)]); } for (const q of pads) g.circle(q, 0.62, { fill: shade(sole(look), 0.12), stroke: fine ? mix(look.shadow, look.bone, 0.35) : null, width: 0.7 }); } });
  });
  g.with({ scale: out }, () => {
    if (flank > 0) for (const l of limbs) for (let i = 0; i < 6; i++) g.circle(l.at(0.24 + 0.11 * i, 0.5 * spread(i, 7)), 1.15, { fill: look.ember, alpha: flank });
    g.poly(S.outline, { fill: c, ...O });
    g.with({ clip: S.outline }, () => {
      g.poly([...range(60, (i) => S.at(i / 59, -0.35)), ...range(60, (i) => S.at(1 - i / 59, -1.2))], { fill: shade(c, -0.2), alpha: 0.55 });
      if (belly > 0) { g.line(range(46, (i) => { const t = 0.12 + i * 0.0085; return range(9, (j) => S.at(t + 0.004 * (1 - (j / 4 - 1) ** 2), (j / 4 - 1) * 0.86)); }), { stroke: shade(c, -0.24), width: 0.7, alpha: 0.7 * belly }); } if (flank <= 0) return;
      // rust spots in rows, a tokay's own pattern, with pale ones between them, and pale rings down the tail
      for (let i = 0; i < 34; i++) for (let j = -3; j <= 3; j++) { const t = 0.03 + i * 0.0142 + (j & 1 ? 0.007 : 0), v = j / 3.4 + 0.07 * spread(i, j + 9), q = S.at(t, v), r = (0.95 + 0.75 * hash(i, j + 20)) * (1 - 0.35 * Math.abs(v)); if (hash(i, j + 40) > 0.86) continue; const warm = (i + j + 90) % 3 !== 0; g.ellipse(q, r * (warm ? 1.25 : 0.7) * Math.max(f, 0.3), r * (warm ? 1.25 : 0.7), { fill: warm ? look.ember : look.bone, alpha: v > 0 ? flank : top }); }
      for (let i = 0; i < 8; i++) { const t = 0.55 + i * 0.054; g.poly([...range(7, (j) => S.at(t, j / 3 - 1)), ...range(7, (j) => S.at(t + 0.017, 1 - j / 3))], { fill: mix(look.bone, c, 0.2), alpha: flank }); for (const v of [-0.5, 0.1, 0.6]) g.circle(S.at(t + 0.036, v), 1.1 * (1 - i * 0.08), { fill: look.ember, alpha: v > 0 ? flank : top }); }
      g.line(range(24, (i) => S.at(0.02 + i * 0.02, 0.62)), { stroke: shade(c, 0.4), thick: 1, alpha: 0.4 * flank });
    });
    if (top > 0) { g.with({ alpha: top }, () => { for (const v of [-1, 1]) { const e = S.at(0.068, v * 0.72); g.circle(e, 4.1, { fill: shade(c, -0.1), ...O }).circle(e, 3.2, { fill: look.honey, stroke: look.edge, width: 1 }).ellipse(e, 0.75, 2.6, { fill: look.coal }, 0.12 * v).circle([e[0] - 1.1, e[1] - 1.2], 0.55, { fill: look.bone }); g.circle(S.at(0.014, v * 0.5), 0.6, { fill: look.coal }); } }); }
    if (belly > 0) g.line([-1, 1].map((v) => through([S.at(0.004, v * 0.2), S.at(0.05, v * 0.72), S.at(0.105, v * 0.8)], 8)), { stroke: shade(c, -0.45), width: 1.1, alpha: belly });
  });
}
/** The wall seen face on: brushed plaster. Behind the gecko it turns clear, and only its shine is left. */
function wall(g, look, env, s, at, mm, th) {
  let [x0, y0, x1, y1] = env.view; const solid = 1 - clamp(s.turn * 2), clear = clamp(s.turn * 2 - 1) * Math.cos((s.side * Math.PI) / 2);
  if (solid > 0) { const cell = 26, o = [((at[0] % cell) + cell) % cell, ((at[1] % cell) + cell) % cell], D = [], L = []; for (let i = -1; i < (x1 - x0) / cell + 1; i++) for (let j = -1; j < (y1 - y0) / cell + 1; j++) { const id = i * 57 + j + 400, x = x0 + i * cell + hash(id, 1) * cell, y = y0 + j * cell + hash(id, 2) * cell, a = spread(id, 3) * 0.5, l = 5 + 14 * hash(id, 4); (hash(id, 5) > 0.5 ? D : L).push([[x, y], [x + l * Math.cos(a), y + l * Math.sin(a)]]); } g.line(D, { stroke: shade(look.ground, -0.16), width: 1.1, alpha: 0.55 * solid, cap: "round" }).line(L, { stroke: shade(look.ground, 0.4), width: 1.1, alpha: 0.6 * solid, cap: "round" }); }
  if (clear > 0) g.poly([[-0.62, 0.06], [-0.5, 0.02], [0.1, 0.05]].map(([a, w]) => { const W = x1 - x0, x = (x0 + x1) / 2 + a * W; return [[x + W * 0.36, y0 - 4], [x + W * (0.36 + w), y0 - 4], [x + W * w, y1 + 4], [x, y1 + 4]]; }), { fill: look.bone, alpha: 0.24 * clear });
  // a pane of glass 8 mm thick, met edge on halfway round
  const f = Math.abs(Math.cos(Math.PI * s.turn)), h = Math.sin(Math.PI * s.turn), E = 1100 * f * mm, T = 8 * mm * h; if (h > 0.01 && f < 0.6 && s.side < 0.01) g.with({ at, rot: th }, () => { [y0, y1] = [-2400, 2400]; const glass = mix(look.river, look.bone, 0.55); g.rect(-1100 * f * mm, y0 - 9, 2200 * f * mm, y1 - y0 + 18, { fill: glass, alpha: 0.16 * (1 - f / 0.6) }).rect(E, y0 - 9, T, y1 - y0 + 18, { fill: g.linear([E, 0], [E + T, 0], [[0, shade(glass, 0.5)], [0.3, glass], [1, shade(glass, -0.25)]]), stroke: look.edge, width: 1.3 }); });
}

// ---------------------------------------------------------------- the toe from the side
function sideView(g, look, env, s, k, words) {
  const [X0, Y0, X1, Y1] = env.view, rise = Math.sin((s.side * Math.PI) / 2), oy = s.oy + (1 - rise) * (Y1 - s.oy + 30), P = ([x, y]) => [s.ox + x * k, s.oy + y * k * rise], sf = front(s.peel), M = curl(sf), at = (u, h) => P(M(u, h)), lo = (X0 - s.ox) / k, hi = (X1 - s.ox) / k, O = { stroke: look.edge, width: 1.5 };
  const slab = mix(look.bone, look.ground, 0.62), rough = k > 1.5 ? range(181, (i) => { const x = lerp(lo, hi, i / 180); return [s.ox + x * k, oy + bump(x) * k * clamp((k - 1.5) / 6)]; }) : [[X0 - 4, oy], [X1 + 4, oy]];
  // the wall, cut through. Its grain is drawn at every size, so it looks like the same plaster however close you are
  const W = [...rough, [X1 + 4, Math.max(Y1, oy) + 6], [X0 - 4, Math.max(Y1, oy) + 6]]; if (oy < Y1) { g.poly(W, { fill: g.linear([0, oy], [0, oy + (Y1 - Y0) * 0.3], [[0, slab], [0.35, mix(slab, look.bone, 0.45)], [1, look.bone]]) }); g.with({ clip: W }, () => { for (let d = -1; d <= 6; d++) { const cell = 10 ** (d / 1.5), px = cell * k, a = clamp(1 - Math.abs(Math.log(px / 30)) / 1.9); if (a <= 0) continue; const i0 = Math.floor(lo / cell), i1 = Math.ceil(hi / cell), j1 = Math.min(40, Math.ceil((Y1 - oy) / px)); if (i1 - i0 > 200) continue; const D = [[], [], []], L = [[], [], []]; for (let i = i0; i <= i1; i++) for (let j = 0; j <= j1; j++) { const id = (i + 5000) * 37 + j * 11 + d * 7, r = px * (0.05 + 0.14 * hash(id, 3)), q = [s.ox + (i + hash(id, 1)) * px, oy + (j + 0.25 + 0.7 * hash(id, 2)) * px]; const deep = (q[1] - oy) / (Y1 - Y0); if (deep > 0.26) continue; (hash(id, 4) > 0.35 ? D : L)[Math.floor(deep / 0.0867)]?.push(range(9, (n) => [q[0] + r * Math.cos(n * 0.698) * (1.1 + 0.3 * hash(id, n)), q[1] + r * Math.sin(n * 0.698) * 0.7])); } [1, 0.6, 0.25].forEach((f, n) => g.poly(D[n], { fill: mix(slab, look.tawny, 0.4), alpha: 0.75 * a * f }).poly(L[n], { fill: shade(slab, 0.6), alpha: 0.8 * a * f })); } }); g.line(rough, { stroke: look.edge, width: 1.7 }); }
  const T = (list) => list.flatMap(([u, h], i, q) => { const n = q[i + 1]; if (!n) return [at(u, h)]; const m = Math.max(1, Math.ceil(Math.abs(n[0] - u) / 260)); return range(m, (j) => at(lerp(u, n[0], j / m), lerp(h, n[1], j / m))); });
  if (k < 1) { // the toe itself, too big to see once the page is among the hairs
    g.poly(T([[TIP - 900, 1500], [TIP + 300, 1650], [TIP + 1500, 1300], [TIP + 2500, 500], [TIP + 1300, 720], [TIP + 200, 700], [TIP - 900, 700]]), { fill: look.coal, stroke: look.edge, width: 1.2 });
    const top = through([[-60000, 26000], [-34000, 13500], [-22000, 6400], [-15500, 3000], [-11500, 2350], [-5000, 2600], [1500, 2450], [4600, 1900], [TIP - 200, 1100], [TIP, 520]], 6), under = [[TIP - 500, 420], [BASE + 200, 420], [-18000, 700], [-24000, 1900], [-36000, 5200], [-60000, 15000]], ring = T([...top, ...under]);
    g.poly(ring, { fill: slate(look), ...O });
    g.with({ clip: ring }, () => { g.poly(T([[TIP, 0], [TIP, 1000], [1500, 1150], [-11000, 1050], [-15000, 1400], [-18000, 2300], [-24000, 4300], [-36000, 9000], [-60000, 19500], [-60000, 0], [-36000, 0], [-18000, 0], [TIP, 0]]), { fill: shade(slate(look), -0.2) }).line(T(top.map(([u, h]) => [u, h - 260])), { stroke: shade(slate(look), 0.45), thick: 210 * k, alpha: 0.8 }); const spots = 1 - smooth((k - 0.03) / 0.1); if (spots > 0) for (let i = 0; i < 40; i++) { const u = TIP - 1300 - i * 760 + 260 * spread(i, 8), h = 1250 + (i % 2 ? 620 : 0) + 160 * spread(i, 3) + Math.max(0, -u - 14000) * 0.46; g.circle(at(u, h), (i % 4 ? 110 + 130 * hash(i, 5) : 80) * k, { fill: i % 4 ? look.ember : look.bone, alpha: spots }); } });
  }
  // the ridges. Each is a soft flap that lies over the next, with a brush of hairs under it
  const near = (a, b) => b > lo - 300 && a < hi + 300, step = 1, show = smooth((NEXT * k - 1.6) / 2.4), holding = [];
  const pad = sole(look), bristly = mix(look.tawny, look.coal, 0.42), last = sf + Math.sqrt(2 * CURL * (LET - GAP));
  for (let i = 0; i < ROWS; i++) { const a = FIRST + i * RIDGE, p0 = a + 240, p1 = a + 960, low = M(p1, GAP), free = -low[1] > 400, rootsIn = near(p0, p1) || s.peel > 0; if (!rootsIn && s.peel <= 0) continue;
    const drawHairs = () => { const bristle = [], dots = []; for (let r = Math.ceil((p0 + 100) / NEXT); r * NEXT - 100 < p1; r += step) { const u = r * NEXT - 100, q = M(u, GAP); if (q[0] < lo - 150 || q[0] > hi + 150) { if (k > 0.09) continue; } hair(g, look, s, k, P, M, u, r, bristle, dots); } if (show < 1 && p0 < last) { const e = Math.min(p1, last); g.poly([P(M(p0, GAP + 6)), P(M(e, GAP + 6)), P([e + 100, 0]), P([p0 + 96, 0])], { fill: bristly, alpha: 1 - show }); } if (bristle.length && show > 0) g.line(bristle, { stroke: bristly, thick: 4.4 * k, alpha: show }); if (k < 0.5) { const e = Math.min(p1, last); if (e > p0) holding.push([P([p0 + 100, 0]), P([e + 100, 0])]); } };
    drawHairs();
    g.poly(T([[p0 - 160, 760], ...through([[p0 - 130, 600], [p0 - 82, 330], [p0 - 44, 150], [p0 - 14, 70], [p0 + 34, GAP]], 6), ...through([[p1 - 40, GAP], [p1 + 34, 66], [p1 + 82, 130], [p1 + 92, 230], [p1 + 66, 360], [p1 - 40, 600]], 6), [p1 - 120, 760]]), { fill: pad, stroke: look.edge, width: 1.3 }); const f = smooth((k - 0.04) / 0.12); g.poly(T([[p1 - 150, 760], [p1 - 40, 330], [p1 - 70, GAP + 8], ...through([[p1 - 40, GAP], [p1 + 34, 66], [p1 + 82, 130], [p1 + 92, 230], [p1 + 66, 360], [p1 - 40, 600]], 6), [p1 - 120, 760]]), { fill: shade(pad, -0.2), alpha: 0.7 }).line(T([[p0 - 105, 700], [p0 - 25, 262], [p0 + 34, GAP + 40]]), { stroke: shade(pad, 0.6), thick: Math.min(34 * k, 9), alpha: 0.9 * (1 - 0.5 * f), cap: "round" }); if (f > 0) { const fold = range(9, (n) => { const h = GAP + 22 + 15 * n + 5.2 * n * n; return T([[p0 + 60 - h * 0.12 + 26 * hash(n, i), h], [p0 + 330, h + 7 * spread(n, i)], [p1 - 40 - 60 * hash(n, i + 4), h + 5]]); }); g.line(fold, { stroke: mix(look.shadow, look.carmine, 0.4), width: 1, alpha: 0.5 * f }); } }
  // red marks what is still holding
  if (s.pull > 0.01) for (const [a, b] of holding) g.line([a, b], { stroke: look.carmine, thick: Math.max(3.4, 26 * k) * smooth(s.pull), cap: "butt", alpha: 1 - smooth((k - 0.22) / 0.26) });
  if (env.hands) { const n = held(s.peel), o = { anchor: "start", size: 17, color: shade(look.carmine, -0.15) }; words.push(env.tall ? [`${n} of ${ROWS}\nrows are\nholding`, [at(FIRST + 5200, 0)[0], oy + 14], o] : [`${n} of ${ROWS} rows holding`, [at(FIRST, 0)[0], oy + 34], o]); }
  if (s.angle > 0.01) angle(g, look, s, k, P, M, sf, words, env.tall);
  if (s.strand > 0.001) { const w = 70 * k, x = lerp(X1 + w, lerp(X0, X1, 0.7), smooth(s.strand)), lean = 26, rect = [[x - w / 2 + lean, Y0 - 6], [x + w / 2 + lean, Y0 - 6], [x + w / 2 - lean, Y1 + 6], [x - w / 2 - lean, Y1 + 6]], c = mix(look.coal, look.tawny, 0.16); g.poly(rect.map(([a, b]) => (env.tall ? [a - 8, b + 9] : [a + 9, b + 8])), { fill: look.shadow, alpha: 0.35 }).poly(rect, { fill: g.linear([x - w / 2, 0], [x + w / 2, 0], env.tall ? [[0, shade(c, -0.35)], [0.5, c], [0.72, shade(c, 0.3)], [1, shade(c, 0.02)]] : [[0, shade(c, 0.02)], [0.28, shade(c, 0.3)], [0.5, c], [1, shade(c, -0.35)]]) });
    g.with({ clip: rect }, () => g.line(range(26, (i) => { const y = Y0 - 10 + i * w * 0.24, m = x + lean * (1 - (2 * (y - Y0)) / (Y1 - Y0)); return range(13, (j) => [m + (j / 12 - 0.5) * w, y + w * 0.05 * Math.sin(j * 1.3 + i * 2.1) - w * 0.1 * Math.cos((j / 12 - 0.5) * 3)]); }), { stroke: shade(c, 0.35), width: 1, alpha: 0.75 })); g.poly(rect, { ...O }); }
}
/** One hair of the gecko, from its root u on the ridge to its end on the wall. It lets go when its root is lifted too high. */
function hair(g, look, s, k, P, M, u, id, thin) {
  const root = M(u, GAP), h = -root[1], off = smooth((h - LET) / 14), foot = [u + Math.sqrt(HAIR ** 2 - Math.min(h, LET) ** 2), 0], rest = M(u + 88, GAP - 34 + 22 * hash(id, 2)), loose = [rest[0], Math.min(rest[1], -4)], e = off <= 0 ? foot : [lerp(foot[0], loose[0], off), lerp(0, loose[1], off) - 5 * off];
  if (k < 0.5) { thin.push([P(root), P([(root[0] + e[0]) / 2 - 4, (root[1] + e[1]) / 2 + 3]), P(e)]); return; }
  const c = mix(look.tawny, look.coal, 0.3), split = k > 2.5 && off <= 0, stop = [e[0] + 1.6 - 4.6 * smooth(off * 2.5), e[1] - 1.25], held = [root, [lerp(root[0], e[0], 0.5), root[1] * 0.46], [e[0] - 17, -6.6], [e[0] - 7, -3], stop], free = [root, ...[0.38, 0.7, 0.88].map((q) => [lerp(root[0], stop[0], q), lerp(root[1], stop[1], q) + 14 * q * (1 - q)]), stop], go = smooth(off * 2.5), line = through(held.map((p, i) => [lerp(p[0], free[i][0], go), lerp(p[1], free[i][1], go)]), split ? 14 : 8), n = line.length - 1;
  const half = (t) => { const d = Math.max(0, stop[0] - line[Math.min(n, Math.round(t * n))][0]); return lerp(lerp(0.16, 2.2, smooth((d + 1) / 30)), lerp(0.7, 2.2, smooth(d / 50)), go) * k; }, S = skin(line.map(P), half);
  if (!split) {
    g.poly(S.outline, { fill: c, stroke: look.edge, width: 1.2 }).line(line.map((q) => P([q[0] + 0.2, q[1] - 0.75])), { stroke: shade(c, 0.5), thick: 0.6 * k, alpha: 0.85 });
    const fan = range(7, (i) => [P(stop), P([e[0] - 8 + i * 1.7 + 4 * off, e[1] + (off > 0 ? (i - 3) * 0.8 * off : 0)])]).map(([p, q], i) => [S.at(0.86 + i * 0.022), q]); g.line(fan, { stroke: look.edge, thick: 0.8 * k }).line(fan, { stroke: c, thick: 0.45 * k }); const grip = smooth(s.pull) * (1 - clamp(off * 9)); if (grip > 0.01) g.line([P([foot[0] - 4.4, 0]), P([foot[0] + 5.4, 0])], { stroke: look.carmine, thick: 1.7 * k * grip }); return;
  }
  // the end of the hair frays into branches along its underside, and every branch into stalks. Each stalk ends in a flat paddle that lies on the wall
  const [lo, hi] = [-700, 700], Y = (x) => bump(x) * clamp((k - 1.5) / 6), body = [S.outline, range(14, (i) => { const q = (i / 14) * TAU; return P([stop[0] + 0.15 * Math.cos(q), stop[1] + 0.15 * Math.sin(q)]); })], stalks = [], pads = [], under = [], on = (x) => { let i = 1; while (i < n && line[i][0] < x) i++; const a = line[i - 1], b = line[i], t = clamp((x - a[0]) / (b[0] - a[0] || 1)); return [x, lerp(a[1], b[1], t)]; };
  const limb = (a, b, wa, wb) => skin(through([a, [lerp(a[0], b[0], 0.42), lerp(a[1], b[1], 0.34)], [lerp(a[0], b[0], 0.84), lerp(a[1], b[1], 0.7)], b], 6).map(P), (t) => lerp(wa, wb, Math.sqrt(t)) * k).outline;
  if (P([foot[0] + 6, 0])[0] > lo && P([foot[0] - 18, 0])[0] < hi) for (let b = 0; b < 11; b++) { const x = e[0] - 13.6 + b * 1.42, a = on(Math.min(stop[0] - 0.4, x - 1.7 + b * 0.06)), fork = [x - 0.1, Math.max(-1.3, a[1] * 0.42) - 0.14 * hash(id, b)]; body.push(limb(a, fork, 0.42 - b * 0.018, 0.17), range(12, (i) => { const q = (i / 12) * TAU; return P([fork[0] + 0.175 * Math.cos(q), fork[1] + 0.175 * Math.sin(q)]); }));
    for (let m = 0; m < 3; m++) { const X = x - 0.02 + m * 0.47 + 0.07 * spread(b * 3 + m, id), F = range(9, (j) => { const v = X - 0.2 + (0.4 * j) / 8; return [v, Y(v) - 0.012]; }); stalks.push(limb(fork, [X - 0.13, Y(X - 0.13) - 0.06], 0.13, 0.045)); pads.push([...F, ...range(13, (j) => { const v = 1 - j / 12, w = X - 0.2 + 0.4 * v; return [w, Y(w) - 0.012 - 0.1 * Math.sqrt(Math.max(0, 1 - (2 * v - 1) ** 4)) * lerp(1.15, 0.55, v)]; })].map(P)); under.push(F.map(P)); } }
  // edges first and color after, so the branches grow out of the hair without seams
  g.poly([...stalks, ...body], { stroke: look.edge, width: 2.6, join: "round" }).poly(stalks, { fill: c }).poly(body, { fill: c }).poly([...range(n + 1, (i) => S.at(i / n, 0.3)), ...range(n + 1, (i) => S.at(1 - i / n, 1))], { fill: shade(c, -0.2), alpha: 0.8 }).line([-0.2, 0.02, 0.62].map((v) => range(n + 1, (i) => S.at(i / n, v))), { stroke: shade(c, -0.4), width: 1, alpha: 0.5 }); g.poly(pads, { fill: mix(look.tawny, look.honey, 0.4), stroke: look.edge, width: 1.1 });
  g.poly([...range(n + 1, (i) => S.at(i / n, -0.68)), ...range(n + 1, (i) => S.at(1 - i / n, -0.68 + 0.3 * smooth(i / n)))], { fill: shade(c, 0.4), alpha: 0.7 });
  if (s.pull > 0.01) g.line(under, { stroke: look.carmine, thick: 0.05 * k * smooth(s.pull), cap: "round" });
}
/** The angle between the wall and the last hair that still holds. It glides with the front, so it never hops from hair to hair (4.25 puts it on a hair when the page rests). */
function angle(g, look, s, k, P, M, sf, words, tall) {
  const last = sf + Math.sqrt(2 * CURL * (LET - GAP)), a = smooth(s.angle), u = last - 4.25, h = Math.min(LET, -M(u, GAP)[1]), t = Math.asin(h / HAIR), c = P([u + Math.sqrt(HAIR ** 2 - h ** 2), 0]), r = 92 * k; if (h < GAP - 1) return;
  g.wedge(c, r, Math.PI, Math.PI + t, { fill: look.carmine, alpha: 0.22 * a }).line([c, [c[0] - (HAIR + 34) * k * Math.cos(t), c[1] - (HAIR + 34) * k * Math.sin(t)]], { stroke: look.carmine, width: 1.6, dash: [5, 4], alpha: a }).arc(c, r, Math.PI, Math.PI + t, { stroke: look.carmine, width: 2.2, alpha: a });
  words.push([`${Math.round((t * 180) / Math.PI)}°`, tall ? [c[0] - r * 1.2, c[1] - r * 0.2] : [c[0] - r * 1.12, c[1] - r * 0.17], { anchor: tall ? "middle" : "end", size: 26, serif: true, color: shade(look.carmine, -0.1), alpha: a }]);
}
