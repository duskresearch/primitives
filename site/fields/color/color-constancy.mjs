// A whitewashed wall that faces south, seen square on, at the equinox. H is how far the Sun has moved past noon, in degrees (15 to the hour).
// Every color is a cloth or a paint times the sunlight of that hour. Nothing is tinted by hand.
import { add, clamp, hash, lerp, phase, range, rad, spread, through } from "../../engine/math.mjs";
import { mix, shade, alpha } from "../../engine/color.mjs";
import { PAINT, paint, planck, seen } from "./parts.mjs";
import look from "./look.mjs";

const LAT = rad(40), LATE = 80, NOON = 6500, EASED = 5700; // EASED is the light you seem to see at sunset, once most of the orange is taken off
const CLOTH = { wall: PAINT.white.map((_, i) => 0.7 + (0.09 * i) / 35), panel: PAINT.white.map(() => 0.86), white: PAINT.white, blue: paint({ blue: 1, white: 8 }).map((v, i) => v * (1 - 0.2 * Math.exp(-0.5 * ((380 + i * 10 - 552) / 30) ** 2))), wood: paint({ red: 0.5, yellow: 1.6, white: 5, black: 0.25 }), ochre: paint({ red: 4, yellow: 1, black: 0.6 }), dark: paint({ black: 3, red: 1 }), steel: PAINT.white.map(() => 0.42) };
/** Sunlight in kelvin. High Sun and sky together make daylight, a Sun close to the ground is orange. */
const kelvin = (H) => { const up = (Math.asin(Math.cos(rad(H)) * Math.cos(LAT)) * 180) / Math.PI, f = (a) => 1 - Math.exp(-(a - 7.6) / 12); return clamp(3100 + ((NOON - 3100) * f(up)) / f(50), 3100, NOON); };
const memo = new Map();
/** The color a surface sends when light of T kelvin falls on it, k of it. sky is the share that comes from the blue sky, which is all a shadow gets. */
function sent(name, T, k = 1, sky = 0) {
  const key = name + Math.round(T / 8) + "," + k + "," + sky; let c = memo.get(key);
  if (!c) { if (memo.size > 6000) memo.clear(); const S = planck(T), B = planck(9500); memo.set(key, (c = seen(CLOTH[name], { light: S.map((v, i) => v * (1 - sky) + B[i] * sky), adapt: 0, power: k }))); }
  return c;
}
/** How far a shadow falls from something that stands d away from the wall: to the right as the Sun goes west, and down. */
const thrown = (H, d) => [(d * Math.tan(rad(H))) / Math.sin(LAT), d / Math.tan(LAT)];
const lean = (H) => Math.atan(Math.cos(LAT) * Math.tan(rad(H))), root = (env) => (env.tall ? [6, 240] : [432, -112]), ray = (H, r, o) => [o[0] + r * Math.sin(lean(H)), o[1] + r * Math.cos(lean(H))];

const flip = (l) => l.map(([x, y]) => [-x, y]).reverse(), side = through([[80, -96], [74, -58], [72, 0], [75, 70], [79, 124]], 24), hem = through([[79, 124], [66, 139], [36, 152], [0, 156]], 14);
const half = [[20, -148], [48, -138], [74, -126], ...side, ...hem], BODY = [...half, ...flip(half)];
const SLEEVE = [...through([[66, -130], [92, -106], [106, -40], [115, 24], [119, 84]], 24), [116, 114], [88, 112], ...through([[86, 84], [80, 24], [77, -30], [70, -76]], 20)], LEFT = flip(SLEEVE);
const SOCK = [[21, -168], ...through([[20, -100], [20, -30], [22, 2], [17, 28], [-4, 40], [-36, 44], [-60, 42], [-68, 27], [-54, 11], [-30, 3], [-20, -16], [-20, -70], [-21, -120]], 48), [-21, -168]];
const SOCKS = [-146, -232], move = (l, x, y = 0) => l.map((p) => [p[0] + x, p[1] + y]);
/** The two places the holes sit over: flat white sleeve and flat blue sock. */
const patches = (env) => (env.tall ? [[-95, 6], [-151, -88]] : [[-93, -30], [-151, -30]]), HOLE = 13.5;
const round = (p, r = HOLE) => range(72, (i) => [p[0] + r * Math.cos((i / 72) * 2 * Math.PI), p[1] + r * Math.sin((i / 72) * 2 * Math.PI)]);
/** A hole punched in card, d above the wall: the card's shadow shows inside it at the upper left, and its own cut edge catches the light at the lower right. */
function punched(g, look, p, d) {
  const box = [[-30, -30], [30, -30], [30, 30], [-30, 30]].map((q) => add(p, q));
  g.with({ clip: round(p) }, () => { for (let i = 1; i < 15; i++) g.poly([box, round([p[0] + d * i * 0.066, p[1] + d * i * 0.082])], { fill: look.shadow, alpha: 0.05, rule: "evenodd" }); g.poly([box, round([p[0] - d * 0.2, p[1] - d * 0.24])], { fill: look.cream, rule: "evenodd" }); });
  g.circle(p, HOLE, { stroke: look.edge, width: 1.4 });
}
const ribbon = (pts, w) => { const l = through(pts, 22), n = l.length - 1; return [...l.map(([x, y], i) => [x - w * Math.sin((i / n) * Math.PI), y]), ...l.map(([x, y], i) => [x + w * Math.sin((i / n) * Math.PI), y]).reverse()]; };
const FOLDS = [[[66, -14], [46, 24], [44, 80], [50, 146]], [[24, 10], [30, 70], [28, 154]], [[-70, -84], [-46, -52], [-42, 0], [-46, 50]], [[-20, 20], [-27, 84], [-24, 154]], [[-72, 30], [-60, 84], [-58, 144]]].map((p, i) => ribbon(p, [6, 4, 4.5, 4, 5][i]));
const LEAVES = range(38, (i) => { const t = i / 37, p = [-800 + 520 * t, -262 + 150 * t + 26 * Math.sin(t * 6)], a = 0.9 + (i % 2 ? -1.25 : 1.05) + 0.4 * spread(i, 3), l = 44 - 14 * t; return { p, q: range(17, (j) => { const u = j / 8, k = j <= 8 ? u : 2 - u, s = (j <= 8 ? 1 : -1) * 6.5 * Math.sin(Math.PI * k ** 0.8); return [p[0] + l * k * Math.cos(a) - s * Math.sin(a), p[1] + l * k * Math.sin(a) + s * Math.cos(a)]; }) }; });
const HOURS = ["VI", "VII", "VIII", "IX", "X", "XI", "XII", "I", "II", "III", "IIII", "V", "VI"];

/** The whole wall at hour H, in light of T kelvin. */
function wall(g, env, H, T) {
  const c = (n, k, sky) => sent(n, T, k, sky), edge = c("dark", 0.55), dim = c("wall", 0.56, 0.3), [x0, y0, x1, y1] = env.view, ink = { stroke: edge, width: 1.2 }, thin = { stroke: edge, width: 0.8, alpha: 0.7 };
  g.flood(c("wall", 1)).flood(g.linear([x0, y0], [lerp(x0, x1, 0.75), y1], [[0, alpha(c("wall", 1.16), 0.75)], [0.4, alpha(c("wall", 1.08), 0)], [0.6, alpha(c("wall", 0.86), 0)], [1, alpha(c("wall", 0.86), 0.6)]]));
  for (let i = 0; i < 40; i++) { const col = c("wall", i % 2 ? 1.07 : 0.93), r = 70 + 110 * hash(i, 3); g.with({ at: [lerp(-640, 760, hash(i, 1)), lerp(-420, 520, hash(i, 2))], rot: 0.5 * spread(i, 5), scale: [1, 0.35 + 0.3 * hash(i, 4)] }, () => g.circle([0, 0], r, { fill: g.radial([0, 0], r, [[0, alpha(col, 0.42)], [0.5, alpha(col, 0.22)], [1, alpha(col, 0)]]) })); }
  // the lower the Sun, the longer the shadow of every bump in the plaster
  const bump = thrown(H, 1.1), bumps = range(300, (i) => [[lerp(-640, 760, hash(i, 6)), lerp(-420, 520, hash(i, 7))], 0.12 + 0.6 * hash(i, 8) ** 2]); g.line(bumps.map(([p, q]) => [p, add(p, [1.1 + bump[0] * q, bump[1] * q])]), { stroke: dim, thick: 1, alpha: 0.3, cap: "round" }).line(bumps.map(([p]) => [add(p, [-1.1, -0.5]), add(p, [0.2, -0.3])]), { stroke: c("wall", 1.2), thick: 1, alpha: 0.55, cap: "round" });
  const br = thrown(H, 26); g.with({ at: [br[0] - 236, br[1]] }, () => { g.poly(LEAVES.map((l) => l.q), { fill: dim, alpha: 0.6 }); g.line(LEAVES.map((l) => l.p), { stroke: dim, thick: 3, alpha: 0.6 }); });
  dial(g, env, H, c, edge, dim);
  // shadows first: one shape for everything on the line
  const o = thrown(H, 10), hung = [BODY, SLEEVE, LEFT, [[-27, -152], [-14, -163], [14, -163], [27, -152], [40, -130], [-40, -130]], ...SOCKS.map((x) => move(SOCK, x))].map((l) => move(l, ...o));
  const spin = (l) => (l.reduce((a, p, i) => { const q = l[(i + 1) % l.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0) > 0 ? l : [...l].reverse()), cast = hung.map(spin), rope = (d) => [[x0 - 200, -175 + d[1]], [x1 + 200, -171 + d[1]]];
  for (const k of [1.6, 3.2, 4.8, 6.4]) g.line(cast.map((l) => [...l, l[0]]), { stroke: dim, thick: k, alpha: 0.2, join: "round" });
  g.line(rope(o), { stroke: dim, thick: 3 }).poly(cast, { fill: dim });
  g.line(rope([0, 0]), { stroke: edge, thick: 3.6 }).line(rope([0, -0.5]), { stroke: c("white", 0.85), thick: 1.8 });
  // socks, knitted in white at the heel and toe
  for (const x of [...SOCKS].reverse()) g.with({ at: [x, 0] }, () => {
    g.poly(SOCK, { fill: c("blue", 1) }).with({ clip: SOCK }, () => {
      g.poly([...through([[17, -172], [11, -110], [9, -50], [12, 2], [0, 27], [-34, 33], [-68, 34]], 40), [-60, 50], [26, 44], [26, -172]], { fill: c("blue", 0.68), alpha: 0.75 });
      g.circle([24, 26], 23, { fill: c("white", 0.94), ...ink }).circle([-72, 30], 26, { fill: c("white", 0.97), ...ink });
      g.rect(-24, -170, 48, 30, { fill: c("white", 0.97), stroke: edge, width: 1 }).line(range(11, (i) => [[-20 + i * 4, -168], [-20 + i * 4, -141]]), { ...thin, alpha: 0.35 }).line([[-22, -132], [22, -132]], { stroke: c("white", 0.97), thick: 4 });
      g.line([-12, -4, 4, 12].map((k) => [[k, -126], [k, -104]]), { stroke: c("blue", 0.75), width: 0.7, alpha: 0.5 });
    }).poly(SOCK, { stroke: edge, width: 1.5 });
    for (const k of [-11, 11]) peg(g, [k, -170], c, edge);
  });
  shirt(g, c, edge, ink, thin);
}
function peg(g, [x, y], c, edge) { g.poly([[x - 4, y - 12], [x - 1, y - 12], [x, y - 4], [x + 1, y - 12], [x + 4, y - 12], [x + 3.6, y + 15], [x - 3.6, y + 15]], { fill: c("wood", 1), stroke: edge, width: 1 }).line([[x - 4, y + 1], [x + 4, y + 1]], { stroke: c("steel", 1.4), thick: 2.2, cap: "butt" }).line([[x + 2.4, y - 9], [x + 2.4, y + 14]], { stroke: c("wood", 0.55), width: 1, alpha: 0.7 }); }
function shirt(g, c, edge, ink, thin) {
  // the hook of the hanger goes over the line, and the back of the collar is behind everything
  g.line(through([[0, -150], [0, -166], [7, -172], [8, -180], [0, -186], [-8, -180]], 30), { stroke: edge, thick: 4 }).line(through([[0, -150], [0, -166], [7, -172], [8, -180], [0, -186], [-8, -180]], 30), { stroke: c("steel", 1.5), thick: 2.2 });
  g.poly([[-27, -152], [-14, -163], [14, -163], [27, -152], [0, -118]], { fill: c("white", 0.62), ...ink }).rect(-8, -156, 16, 8, { fill: c("blue", 0.9), stroke: edge, width: 0.8 });
  for (const [q, k] of [[LEFT, 1], [SLEEVE, 0.88]]) { const m = q === LEFT ? -1 : 1; g.poly(q, { fill: c("white", k) }).with({ clip: q }, () => { g.poly(ribbon(m < 0 ? [[-104, 24], [-103, 44], [-108, 66]] : [[88, -96], [98, -40], [104, 50]], 4), { fill: c("white", k * 0.8), alpha: 0.6 }).poly(ribbon([[m * 100, 20], [m * 97, 56], [m * 104, 92]], 4), { fill: c("white", k * 0.8), alpha: 0.7 }); g.poly(m < 0 ? [[-122, 87], [-84, 85], [-84, 118], [-122, 118]] : [[122, 87], [84, 85], [84, 118], [122, 118]], { fill: c("white", k * 0.97), ...thin }).line([[m * 120, 91], [m * 84, 89]], { ...thin, dash: [3, 2.5] }); }).poly(q, { stroke: edge, width: 1.5 }).circle([m * 93, 100], 2.6, { fill: c("panel", 0.8), stroke: edge, width: 0.8 }); }
  g.poly(BODY, { fill: c("white", 1) }).with({ clip: BODY }, () => {
    g.poly([[52, -140], [90, -140], [90, 170], [58, 170], [66, 90], [58, 10], [62, -60]], { fill: c("white", 0.86), alpha: 0.85 });
    g.poly([[82, -100], [70, -60], [67, 0], [70, 70], [73, 160], [92, 160], [92, -100]], { fill: c("white", 0.72), alpha: 0.7 });
    FOLDS.forEach((f, i) => g.poly(f, { fill: c("white", 0.78), alpha: [0.75, 0.65, 0.55, 0.6, 0.6][i] }));
    g.line([hem.map(([x, y]) => [x, y - 5]), flip(hem).map(([x, y]) => [x, y - 5])], { ...thin, dash: [3, 2.5] }).line([through([[-80, -106], [-40, -101], [0, -103]], 12), through([[0, -103], [40, -101], [80, -106]], 12)], thin);
    g.poly([[-8, -126], [9, -126], [9, 160], [-8, 160]], { fill: c("white", 0.97) }).poly([[9, -126], [13, -126], [12, 160], [9, 160]], { fill: c("white", 0.7), alpha: 0.8 }).line([[[9, -126], [9, 160]], [[-8, -126], [-8, 160]]], thin).line([[[6.4, -120], [6.4, 158]], [[-5.4, -120], [-5.4, 158]]], { ...thin, dash: [3, 2.5], alpha: 0.45 });
  });
  for (let i = 0; i < 6; i++) { const y = -84 + i * 40; g.circle([1.6, y + 1.2], 4, { fill: c("white", 0.6), alpha: 0.8 }).circle([0.5, y], 3.9, { fill: c("panel", 0.94), stroke: edge, width: 0.9 }).line([[[-0.8, y - 1.3], [1.8, y + 1.3]], [[1.8, y - 1.3], [-0.8, y + 1.3]]], { stroke: edge, width: 0.8 }); }
  g.poly([[25, -74], [59, -74], [59, -38], [42, -30], [25, -38]], { fill: c("white", 0.95), stroke: edge, width: 1 }).line([[25, -67], [59, -67]], thin).line([[59, -73], [59, -38], [42, -30]], { stroke: c("white", 0.6), thick: 1.6, alpha: 0.8 });
  g.poly(BODY, { stroke: edge, width: 1.5 });
  for (const m of [-1, 1]) { const w = [[0, -122], [m * 27, -153], [m * 39, -139], [m * 24, -101]]; g.poly(move(w, 2, 3), { fill: c("white", 0.62), alpha: 0.55 }).poly(w, { fill: c("white", m < 0 ? 1 : 0.92), stroke: edge, width: 1.3 }).line([[m * 3.5, -121], [m * 23, -105.5], [m * 35, -138.5]], { ...thin, dash: [3, 2.5] }); }
  g.circle([0, -118], 3.6, { fill: c("panel", 0.94), stroke: edge, width: 0.9 });
}
/** A sundial painted on the plaster. Its rod points at the pole, so the shadow swings to the hour. */
function dial(g, env, H, c, edge, dim) {
  const o = root(env), R = 126, rim = (r, n = 40) => range(n + 1, (i) => [o[0] + r * Math.cos((i / n) * Math.PI), o[1] + r * Math.sin((i / n) * Math.PI)]), red = c("ochre", 1);
  g.poly([[o[0] - R, o[1] - 13], [o[0] + R, o[1] - 13], ...rim(R)], { fill: c("panel", 1), stroke: red, thick: 3.4 }).line([rim(88), rim(R - 6)], { stroke: red, thick: 1.4 });
  HOURS.forEach((n, i) => { const h = (i - 6) * 15, u = Math.abs(h) === 90 ? Math.sign(h) * 90 : (lean(h) * 180) / Math.PI, d = [Math.sin(rad(u)), Math.cos(rad(u))], at = (r) => add(o, d, r); g.line([at(i === 6 ? 16 : 24), at(88)], { stroke: red, thick: i === 6 ? 1.8 : 1 }); g.type(n, at(105), 11.5, { fill: red, weight: 600, rot: rad(-u) }); });
  // the shadow of the rod runs from its foot, and grows long as the Sun drops
  const far = Math.min(174, 92 / Math.cos(lean(H))), a = o, b = ray(H, far, o); g.line([a, b], { stroke: g.linear(a, b, [[0, dim], [Math.min(0.98, 92 / far), dim], [1, alpha(dim, far > 100 ? 0 : 1)]]), thick: 5.4, cap: "butt" });
  g.line([o, [o[0], o[1] + 40]], { stroke: edge, thick: 6 }).line([o, [o[0], o[1] + 40]], { stroke: c("steel", 1.3), thick: 3.8 }).line([[o[0] - 1, o[1]], [o[0] - 1, o[1] + 39]], { stroke: c("white", 1), thick: 1 }).circle(o, 5, { fill: c("steel", 1), stroke: edge, width: 1.1 });
}

const EVE = seen(CLOTH.wall, { light: planck(kelvin(LATE)), adapt: 0 }), DAY = seen(CLOTH.wall, { adapt: 0 }), wide = { frame: [-262, -200, 832, 372], tall: [-168, -214, 336, 584], room: [0.02, 0.1, 0.98, 0.84] }, CLEAR = EVE + "00";
// ---- What the two grips say aloud: the hour, and what the hole is over
const sends = (cloth, H) => { const T = kelvin(H), i = T > 6000 ? 0 : T > 4800 ? 1 : T > 3700 ? 2 : 3; return { white: ["white", "cream", "pale orange", "orange"], blue: ["blue", "blue", "grayish blue", "gray"] }[cloth][i]; };
const clock = (H) => { const m = Math.round((H * 4) / 5) * 5; return m === 0 ? "Noon" : `${Math.floor(m / 60) || 12}:${String(m % 60).padStart(2, "0")} in the afternoon`; };
const inside = ([x, y], l) => l.reduce((v, a, i) => { const b = l[(i + 1) % l.length]; return a[1] > y !== b[1] > y && x < a[0] + ((y - a[1]) / (b[1] - a[1])) * (b[0] - a[0]) ? !v : v; }, false);
const under = (s) => {
  const p = [s.cx, s.cy], sock = SOCKS.find((x) => inside(p, move(SOCK, x)));
  if ([BODY, SLEEVE, LEFT].some((l) => inside(p, l))) return `the shirt, which sends ${sends("white", s.H)}`;
  if (sock === undefined) return `the wall, which sends ${sends("white", s.H)}`;
  const q = [p[0] - sock, p[1]], pale = q[1] < -140 || Math.hypot(q[0] - 24, q[1] - 26) < 23 || Math.hypot(q[0] + 72, q[1] - 30) < 26;
  return pale ? `the white part of a sock, which sends ${sends("white", s.H)}` : `the blue of a sock, which sends ${sends("blue", s.H)}`;
};
export default {
  ask: "At sunset a white shirt sends orange light to your eye. Why does it still look white?",
  opening: { H: LATE, cover: 0, ring: 0, film: 0, card: 0, cx: -146, cy: -30 },
  frame: [-262, -196, 480, 372], tall: [-190, -200, 380, 400],
  title: { frame: [-512, -230, 640, 400], tall: [-168, -214, 336, 584], room: [0, 0, 1, 1], flood: EVE },
  beats: [
    { say: "At noon a white shirt sends nearly all of the sunlight on to your eye, every color alike. You see white.", at: "r", set: { H: 0 }, frame: [-196, -197, 330, 214], tall: [-114, -236, 228, 410], room: [0, 0.03, 0.68, 1], flood: DAY },
    { say: "Late in the day the sunlight turns orange, so the shirt sends orange too. You would still call it white, and the socks blue.", at: "bl", ...wide, flood: EVE },
    { say: "The blue sock\nsends gray, and\nthe white sleeve\nsends orange.", size: "l", at: "c", set: { cover: 1 }, frame: [-167, -49, 90, 42], tall: [-167, -106, 88, 134], room: [0.04, 0.06, 0.96, 0.94] },
    { say: "Take the cover away. Nothing inside the rings has changed, yet next to all that orange the gray leans toward blue again.", at: "bl", set: { ring: 1 }, frame: [-346, -132, 444, 277], tall: [-218, -200, 206, 372], room: [0, 0, 1, 1], flood: EVE },
    { say: "The wall, the shirt and the socks all lean toward orange by the same amount. So your eyes and brain blame the light, and take most of that orange off everything.", at: "bl", set: { film: 1 }, frame: [-430, -212, 640, 400], tall: [-168, -214, 336, 584], room: [0, 0, 1, 1], flood: CLEAR },
    { say: "Through a hole there is nothing to compare, so the sock stays gray. The shirt looks white because you see everything around it in the same light.", at: "bl", set: { card: 1, cx: -151 }, frame: [-338, -146, 480, 300], tall: [-226, -205, 214, 380], room: [0, 0, 1, 1], flood: EVE },
  ],
  play: { say: "Slide the hole over the shirt and the socks to see the light they really send. Then swing the shadow on the sundial until the gray turns blue.", at: "bl", set: { card: 1, cx: -40, cy: 96 }, ...wide, flood: CLEAR },
  handles: [
    { keys: ["cx", "cy"], ranges: [[-150, 150], [-130, 130]], label: ["The hole in the card, left and right", "The hole in the card, up and down"], from: 7, value: (s) => `The hole is over ${under(s)}`, at: (s) => [s.cx, s.cy + 33], drag: (p) => ({ cx: p[0], cy: p[1] - 33 }) },
    { key: "H", min: 0, max: LATE, label: "Shadow on the sundial, in degrees the Sun has moved since noon", from: 7, value: (s) => `${clock(s.H)}. The shirt sends ${sends("white", s.H)}, the socks ${sends("blue", s.H)}`, at: (s, env) => ray(s.H, 72, root(env)) },
  ],
  thumb: 0, strip: [2, 3, 5, 6],
  draw(g, s, env) {
    const { look } = env, T = kelvin(s.H), [x0, y0, x1, y1] = env.view, W = x1 - x0, h = y1 - y0;
    wall(g, env, s.H, T);
    // the orange comes off like a sheet of clear film, rolled up from below
    if (s.film > 0.001) {
      const Y = lerp(y1 + h * 0.12, -22, s.film), a = [x0 - 5, Y + W * 0.018], b = [x1 + 5, Y - W * 0.018], r = Math.max(6, h * 0.018), tint = sent("white", T);
      g.with({ clip: [a, b, [x1 + 5, y1 + 200], [x0 - 5, y1 + 200]] }, () => wall(g, env, s.H, EASED));
      const band = (l, q) => [add(a, [0, l]), add(b, [0, l]), add(b, [0, q]), add(a, [0, q])];
      g.poly(band(r * 0.6, r * 2.6), { fill: g.linear([0, Y + r * 0.6], [0, Y + r * 2.6], [[0, alpha(look.shadow, 0.4)], [1, alpha(look.shadow, 0)]]) });
      g.poly(band(-r, r), { fill: g.linear([0, Y - r], [0, Y + r], [[0, shade(tint, -0.1)], [0.22, shade(tint, 0.55)], [0.36, shade(tint, 0.3)], [0.6, shade(tint, -0.12)], [0.86, shade(tint, -0.4)], [0.93, shade(tint, 0.35)], [1, shade(tint, -0.3)]]), alpha: 0.84 }).line([band(-r, r).slice(0, 2), band(-r, r).slice(2, 4)], { stroke: shade(tint, -0.6), width: 1.1 }).line([add(a, [0, r * 0.35]), add(b, [0, r * 0.35])], { stroke: shade(tint, -0.4), width: 0.9, alpha: 0.6 });
    }
    if (s.ring > 0.01) for (const p of patches(env)) g.circle(p, HOLE, { stroke: look.cream, width: 3.4, alpha: clamp(s.ring * 3) }).circle(p, HOLE + 1.4 * g.px, { stroke: look.edge, width: 1, alpha: clamp(s.ring * 3) });
    // the cover slides up from below with its two holes
    if (s.cover > 0.001) {
      const dy = (1 - phase(s.cover, 0, 0.66)) * h * 1.25, hole = patches(env).map(([x, y]) => [x, y + dy]), top = y0 - h * 0.08 + dy, big = [[x0 - W, top], [x1 + W, top], [x1 + W, y1 + h * 2], [x0 - W, y1 + h * 2]];
      for (let i = 1; i < 5; i++) g.rect(x0 - W, top - i * 5 * g.px, 3 * W, i * 5 * g.px, { fill: look.shadow, alpha: 0.06 });
      g.poly([big, ...hole.map((p) => round(p))], { fill: look.ground, rule: "evenodd" }).line([big[0], big[1]], { stroke: look.edge, width: 1.2 });
      hole.forEach((p, i) => { punched(g, look, p, 1.35); g.label(["the white sleeve", "the blue sock"][i], [p[0], p[1] + HOLE + (env.tall ? 6 : 3.4)], { size: env.tall ? 18 : 22, serif: true, italic: true, alpha: clamp(s.cover * 4 - 3) }); });
    }
    // the small card with one hole. It is held close to your own eye, so it keeps its own color
    if (s.card > 0.001) {
      const p = [s.cx, s.cy + (1 - s.card) * h * 1.3], q = (d) => [[-44, -28], [44, -28], [44, 50], [-44, 50]].map(([x, y]) => [p[0] + x + d * Math.sign(x), p[1] + y + d * Math.sign(y)]), ring = round(p);
      for (let i = 1; i < 6; i++) g.poly([move(q(i * 1.5), 4, 6), ring], { fill: look.shadow, alpha: 0.09, rule: "evenodd" });
      g.poly([q(0), ring], { fill: look.cream, rule: "evenodd", stroke: look.edge, width: 1.3 }).line([q(0)[3], q(0)[0], q(0)[1]].map(([x, y]) => [x + (x < p[0] ? 1.2 : -1.2), y + (y < p[1] ? 1.2 : 0)]), { stroke: shade(look.cream, 0.7), width: 1.6 }); punched(g, look, p, 2.4);
    }
  },
  notes: {
    answer: "Your eye receives the light a thing sends, and at sunset a white shirt sends orange. But everything around it leans orange by the same amount. Your eyes and brain take that shared tint for the color of the light and remove most of it, so the shirt still looks white. This is called color constancy.",
    meet: [
      ["The dress", "In 2015 a photo of one dress split the internet. It looked blue and black to people whose brains took off yellow light, and white and gold to those who took off blue shade."],
      ["Cameras", "A camera measures light and has no opinion about it. Its white balance setting has to guess the color of the light, and when it guesses wrong the whole photo turns orange or blue."],
      ["Sunglasses", "Put on brown lenses and the world turns brown. After a few minutes you stop noticing. Take them off and everything looks a little blue for a moment."],
      ["Buying paint", "Constancy is not perfect. A wall color picked under shop lights can look different at home, so take a sample and look at it morning and evening."],
    ],
    number: ["3,100 K", "The color of the late sunlight on this wall, in kelvin. Midday light, with the blue sky added, is about 6,500 K."],
    wrong: ["The eye sees the color of the light that reaches it.", "It sees a guess about the thing itself. The same gray light can be a gray stone at noon or a blue sock at sunset."],
    about: { name: "Color constancy", wiki: "https://en.wikipedia.org/wiki/Color_constancy" }, see: ["color/simultaneous-contrast", "color/pigment", "color/glowing-heat"],
  },
};
