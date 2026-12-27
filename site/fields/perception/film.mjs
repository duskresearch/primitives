// The Perception page: one glass eye, drawn at the same size from top to bottom. Only what surrounds it changes.
// `u` is the place in the story. It is a whole number at each stop, and every movement is computed from it.
import { TAU, add, clamp, lerp, mod, part, phase, range, smooth } from "../../engine/math.mjs";
import { mix } from "../../engine/color.mjs";
import { R, aim, checker, eye, penrose, plumb, rolled, spun, track } from "./parts.mjs";
import palette from "./look.mjs";

// ---- Where everything stands
const STUB = { look: palette, env: {} };
const FAR = 14, NEAR = 430; // how far below the horizon the eye touches the track
const SPOT = [-80, 90], A = [5, 2], B = [3, 3], LAND = 1130; // the board: where the eye rests, a dark square in the light, a light one in the shade
const first = checker(STUB, STUB.look, { draw: false, ball: { at: SPOT } }).ball, BOARD = [-first[0], LAND - first[1]], onBoard = checker(STUB, STUB.look, { draw: false, at: BOARD }), EDGE = -232;
const TRI = { at: [60, 1660], unit: 84, n: 5 }, TURN = -56, up = TRI.unit / 2 + R; // the triangle, and the turn that gives it away
const whole = penrose(STUB, STUB.look, { ...TRI, draw: false }), CORNER = whole.on(1, up), BRINK = -0.09, LIP = penrose(STUB, STUB.look, { ...TRI, turn: TURN, draw: false }).on(BRINK, up);
// ---- The last fall. One unit of time is one glimpse. Gravity is the same all the way, and each bounce keeps the same share of the height.
const FLOOR = 2870, HIT = 6, SPEED = 80, KEEP = (7 / 12) ** 2, DROP = FLOOR - LIP[1], PULL = (2 * DROP) / HIT ** 2, UPS = [1, 2, 3].map((i) => DROP * KEEP ** i); // six glimpses down, seven for the first bounce
const ENDS = UPS.reduce((a, h) => [...a, a.at(-1) + 2 * Math.sqrt((2 * h) / PULL)], [HIT]);
function flight(k) {
  const x = LIP[0] + SPEED * k; if (k < HIT) return [x, LIP[1] + 0.5 * PULL * k * k];
  const i = UPS.findIndex((_, j) => k < ENDS[j + 1]); if (i < 0) return [x, FLOOR];
  const t = k - ENDS[i]; return [x, FLOOR - Math.sqrt(2 * PULL * UPS[i]) * t + 0.5 * PULL * t * t];
}
const LAST = Math.ceil(ENDS.at(-1)), SHOWN = range(LAST + 1).filter((k) => k >= HIT - 1), HX = flight(HIT)[0], HERO = HIT + 3, SINK = 225, HERE = [flight(HERO)[0], flight(HERO)[1] + SINK];

// ---- What the eye does
const AHEAD = [0, 0.05], SHADE = [0.44, 0.26], TOP = [0.36, -0.22], OVER = [0.42, 0.12];
/** Eyes jump from place to place and hold still in between. */
function glance(t) { const spots = [AHEAD, [-0.21, 0.17], [-0.17, 0.2], AHEAD, [0.18, -0.03]], k = t / 1.7, i = Math.floor(k), f = smooth(part(k - i, 0.92, 1)); return lookNum(spots[mod(i, 5)], spots[mod(i + 1, 5)], f); }
const lookNum = (a, b, f) => [lerp(a[0], b[0], f), lerp(a[1], b[1], f)];
/** The axis a ball turns about when it rolls along dir on a level floor, as seen on the page. */
function axle(w, dir) { const o = w.p([0, 0, 0]), v = (d) => { const p = w.p(d); return [p[0] - o[0], p[1] - o[1], w.depth([0, 0, 0]) - w.depth(d)]; }, n = v([0, 0, 1]), t = v(dir); return [n[1] * t[2] - n[2] * t[1], n[2] * t[0] - n[0] * t[2], n[0] * t[1] - n[1] * t[0]]; }
const inAir = (k) => spun(aim(...OVER), [0, 0, 1], (k * SPEED) / R);
/** Where the eye is and which way it points, down to the edge of the triangle. */
function now(u, t) {
  if (u < 2.08) { const k = phase(u, 0.1, 0.92); return { at: [0, lerp(FAR, NEAR, k) - R], pose: rolled(aim(...(u < 0.1 ? glance(t) : AHEAD)), [0, 1], TAU * (k - 1)), pupil: 0.3 }; }
  if (u < 4.03) { // dropped onto the board, with one small bounce
    const y0 = NEAR - R, T = 0.52, a = (2 * (LAND - y0)) / T ** 2, v = 0.26 * a * T, d = u - 2.08, y = d < T ? y0 + 0.5 * a * d * d : Math.min(LAND, LAND - v * (d - T) + 0.5 * a * (d - T) ** 2), b = d - T > (2 * v) / a ? LAND : y;
    return { at: [0, b], foot: SPOT, lift: LAND - b, pose: aim(...lookNum(AHEAD, SHADE, phase(u, 2.2, 2.85))), pupil: lerp(0.3, 0.5, phase(u, 2.6, 2.9)) };
  }
  // off the edge of the board and down to the triangle's left corner: one full turn
  const roll = part(u, 4.03, 4.2) ** 1.4, air = part(u, 4.2, 4.62), x = lerp(SPOT[0], EDGE, roll), from = onBoard.p([x, SPOT[1], R]), hop = 40 * Math.sin(Math.PI * part(u, 4.62, 4.78));
  const at = air <= 0 ? from : [lerp(from[0], CORNER[0], air), lerp(from[1], CORNER[1], 0.12 * air + 0.88 * air * air) - hop];
  return { at, foot: [x, SPOT[1]], lift: Math.max(0, at[1] - from[1]) + 900 * part(u, 4.2, 4.26), pose: spun(aim(...lookNum(SHADE, TOP, phase(u, 4.4, 4.9))), axle(onBoard.w, [-1, 0, 0]), TAU * (0.4 * roll + 0.6 * smooth(air))), pupil: 0.45 };
}

export default {
  flow: true, live: true, still: 0.2,
  ask: "Most of these fool you even after you know how. Each mistake shows a rule the brain relies on.",
  opening: { u: 0 },
  frame: [-148, -122, 260, 172], tall: [-84, -190, 168, 250],
  cover: 0, thumb: 0,
  stops: [
    { stop: "Size", say: "These two eyes are the same size on the page. The far one looks like a giant, probably because the track makes it seem far away and the brain allows for the distance.", go: 0, set: { u: 1 }, frame: [-210, -125, 420, 585], tall: [-190, -130, 380, 590], at: "l" },
    { say: "Take the track away and hang two plumb lines. Both eyes fit exactly between them.", set: { u: 2 }, frame: [-210, -145, 420, 660], tall: [-175, -130, 350, 650], tallRoom: [0, 0.07, 1, 0.87], at: "r" },
    { stop: "Light and dark", say: "Squares A and B are the same gray. B looks lighter because the brain takes the shadow out before you see the shade.", go: 1, set: { u: 3 }, frame: [-350, 1012, 672, 504], tall: [-90, 960, 370, 500], tallRoom: [0, 0.07, 1, 0.69], at: "bl" },
    { say: "Lay one strip of flat gray across the picture. It matches both squares.", set: { u: 4 }, frame: [-60, 1070, 330, 190], tall: [-68, 930, 312, 560], tallRoom: [0, 0.07, 1, 0.9], at: "br" },
    { stop: "Shape", say: "Each corner of this triangle looks right, and the whole thing is impossible. Where two ends meet in a picture, the brain takes them to meet in the world.", go: 2, set: { u: 5 }, frame: [-330, 1560, 470, 520], tall: [-318, 1540, 460, 540], tallRoom: [0, 0.07, 1, 0.62], at: "l" },
    { say: "Turn it, and the top corner comes apart. Its two ends only lined up from where you stood.", set: { u: 6 }, frame: [-560, 1400, 760, 560], tall: [-502, 1440, 684, 440], tallRoom: [0, 0.28, 1, 0.84], at: "br" },
    { stop: "Motion", say: "Nothing here moves. One eye lights up after another, and the brain fills in the movement between them.", go: 3, set: { u: 7 }, frame: [HX - 140, FLOOR - 540, 1340, 690], tall: [HX - 66, FLOOR - 560, 690, 760], room: [0.02, 0.14, 0.98, 1], tallRoom: [0, 0.33, 1, 1], at: "tr", flood: "night" },
    { say: "Now you have seen how each one is made. Scroll back up and they will fool you again.", set: { u: 8 }, frame: [HERE[0] - 62, HERE[1] - 62, 124, 100], tall: [HERE[0] - 52, HERE[1] - 62, 104, 130], room: [0.3, 0.2, 1.06, 1.25], at: "tl", flood: "night" },
  ],
  draw(g, s, env) {
    const { look, view, t } = env, u = s.u, near = (y0, y1) => view[1] < y1 && view[3] > y0, me = u < 5.12 ? now(u, t) : null;
    // ---- the track, and the first eye left behind on the horizon
    if (near(-900, 900) && u < 3) {
      const there = 1 - phase(u, 1.12, 1.62), drop = phase(u, 1.4, 1.86), lift = phase(u, 2.02, 2.36);
      track(g, look, { alpha: there });
      if (u > 0.1) eye(g, look, [0, FAR - R], R, { pose: aim(...AHEAD), pupil: 0.3 });
      eye(g, look, me.at, R, { ...me, shadow: there * clamp(me.at[1] / 200) });
      if (drop > 0) for (const x of [-R, R]) plumb(g, look, [x, -460 - 1000 * (1 - drop) - 1000 * lift], 975, { swing: (x > 0 ? 1.1 : -0.8) * Math.sin(u * 30) * (1 - phase(u, 1.6, 1.97)) });
    }
    // ---- the board, and the eye's own shadow on it
    if (u > 2 && u < 5.8 && near(850, 1500)) { // once the eye has left, the board slides up off the page
      const b = checker(g, look, { at: [BOARD[0], BOARD[1] - 1000 * phase(u, 4.85, 5.8)], ball: { at: me?.foot ?? SPOT, lift: me?.lift ?? 700 }, dark: 1 - clamp((me?.lift ?? 700) / 420) });
      const mid = ([i, j]) => { const q = b.square(i, j); return [(q[0][0] + q[2][0]) / 2, (q[0][1] + q[2][1]) / 2]; }, a = mid(A), c = mid(B), k = phase(u, 3.3, 3.8) * (1 - phase(u, 4.03, 4.2)), e = [lerp(a[0], c[0], k), lerp(a[1], c[1], k)];
      if (k > 0) g.poly([[a[0], a[1] - 9], [e[0], e[1] - 9], [e[0], e[1] + 9], [a[0], a[1] + 9]], { fill: look.gray });
      for (const [name, q] of [["A", a], ["B", c]]) g.type(name, q, 20, { fill: look.jet, weight: 600 });
    }
    if (u > 2.4 && me && near(me.at[1] - 90, me.at[1] + 90)) { if (u < 4.62) eye(g, look, me.at, R, me); }
    // ---- the triangle: whole from one spot, then turned
    if (u > 4 && u < 6.5 && near(1300, 2300)) {
      const turn = TURN * phase(u, 5.12, 5.8), go = phase(u, 5.25, 5.95), at = lerp(1, BRINK, go), w = penrose(STUB, look, { ...TRI, turn, draw: false }).w;
      const pose = u < 5.12 ? me.pose : spun(aim(...lookNum(TOP, OVER, phase(u, 5.4, 5.9))), axle(w, [1, 0, 0]), TAU * go);
      penrose(g, look, { ...TRI, turn, alpha: 1 - phase(u, 6.3, 6.5), ride: u > 4.62 && u < 6.04 ? { s: at, draw: (p) => eye(g, look, u < 5.12 ? me.at : p, R, { pose, pupil: 0.4 }) } : null });
    }
    // ---- the page itself turns dark at 6.5, all at once. From the floor on there are only glimpses
    if (u <= 6.04) return;
    const dusk = phase(u, 6.5, 6.64), base = FLOOR + R, k = u < 6.72 ? HIT * part(u, 6.04, 6.72) : lerp(HIT, LAST, part(u, 6.72, 6.95) ** 2.2);
    if (dusk > 0) { const [x0, , x1] = view; if (view[3] > base) g.with({ alpha: dusk }, () => g.rect(x0 - 2, base, x1 - x0 + 4, view[3] - base + 4, { fill: g.linear([0, base], [0, base + 260], [[0, mix(look.night, look.steel, 0.24)], [1, look.night]]) }).line([[x0 - 2, base], [x1 + 2, base]], { stroke: look.steel, width: 1, alpha: 0.7 })); }
    const mirrored = (p, o, lit) => { const h = FLOOR - p[1]; if (h < 300) g.with({ at: [0, 2 * base], scale: [1, -1] }, () => eye(g, look, p, R, { ...o, lit: lit * 0.36 * (1 - h / 300) })); };
    if (u < 6.72) { const p = flight(k), o = { pose: inAir(k), pupil: lerp(0.4, 0.6, dusk) }; if (dusk > 0.9) mirrored(p, o, 1); return void eye(g, look, p, R, o); }
    // while you scroll, the newest glimpse is the bright one. After that they take turns, ten a second, and the last one waits. A phone has room for one bounce
    const close = phase(u, 7.06, 7.42), seen = SHOWN.filter((i) => i < k + 0.5), newest = seen.at(-1), run = env.tall ? HIT + 7 : LAST, first = SHOWN[0];
    const turn = Math.min(run, first + Math.floor(mod(t * 10, run - first + 7))), GLOW = [1, 0.62, 0.48], rest = part(u, 6.955, 7), glow = (i) => (env.still ? 0.75 : lerp(GLOW[newest - i] ?? 0.36, GLOW[turn - i] ?? 0.36, rest));
    const list = seen.map((i) => ({ i, lit: i === HERO ? lerp(glow(i), 1, close) : glow(i) * (1 - close) })).filter(({ i }) => { const x = flight(i)[0]; return x + R > view[0] && x - R < view[2]; }).sort((a, b) => a.lit - b.lit || a.i - b.i);
    for (const { i, lit } of list) {
      if (lit <= 0.002) continue;
      const hero = i === HERO, p = add(flight(i), [0, hero ? SINK * phase(u, 7.06, 7.5) : 0]), o = { pose: hero ? spun(aim(...lookNum(OVER, [0, 0.03], close)), [0, 0, 1], (((i * SPEED) / R) % TAU) * (1 - close)) : inAir(i), pupil: hero ? 0.62 + 0.08 * Math.sin(t * 1.3) * close : 0.62, alpha: clamp(lit / 0.08) * part(k, i - 0.5, i) };
      if (view[3] > base) mirrored(p, o, lit); eye(g, look, p, R, { ...o, lit });
    }
  },
};
