import { clamp, hash, lerp, part, phase, polar, range, smooth, through } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { force } from "./parts.mjs";
import { DEEP, END, MM, R, REST, ROLL, RT, SUB, bent, bumps, flow, glowing, leaves, lid, pour, room, sheet, speed, thick } from "./_float-glass.mjs";

// A puddle of the same glass, left alone on the tin: half its width when it has settled, and its middle.
const HALF = 250, PX = 470, LEVER = ROLL[1], HUB = RT + R, arm = (env) => (env?.tall ? 150 : 176);
const lean = (pull) => (-52 + (104 * Math.log(pull / 0.5)) / Math.log(8)) * (Math.PI / 180), grip = (pull, r) => [LEVER + r * Math.sin(lean(pull)), HUB + r * Math.cos(lean(pull))];
const mm = (pull) => (6.8 / Math.max(1, pull)).toFixed(1);
const FIRES = [[-90, -110, 430, 0.62], [130, -20, 330, 0.4], [330, -10, 260, 0.26], [500, 0, 200, 0.12]];

export default {
  ask: "What makes a window so flat?",
  live: true, still: 2, thumb: 4, strip: [1, 3, 5, 10],
  // shore: how far in front of the glass the lake ends. At 0 the tank is cut open right through the glass. fat: how much too thick the glass is drawn, near: much closer, on a phone
  opening: { old: 0, young: 0, bed: 1, hang: 0, far: 3000, shore: 190, pud: 0, pull: 1, stir: 0.3, fat: 0, near: 0 },
  frame: [-430, -340, 940, 587], tall: [-240, -340, 316, 540],
  title: { flood: "night", at: "tr", room: [0, 0, 1, 1] },
  beats: [
    { say: "An old window bends the garden. Its glass was blown like a bottle, cut open and laid flat, and the waves stayed in it.", set: { old: 1, bed: 0, hang: 1, far: 700 }, frame: [-470, -372, 1000, 625], tall: [-62, -326, 400, 540], at: "l", room: [0, 0, 1, 1], flood: "night" },
    { say: "New glass starts as sand, soda ash and limestone. At about 1,500 °C they melt together, as thick as honey.", set: { old: 2, bed: 0, hang: 1, far: 700 }, frame: [-345, -508, 720, 450], tall: [-300, -430, 380, 420], at: "r", room: [0, 0, 1, 1], flood: "night" },
    { say: "Pour it on a steel table, and its underside takes on every bump and scratch. (They are drawn far too big.)", set: { old: 2, bed: 0, far: 700, stir: 0.12 }, frame: [10, -190, 380, 238], tall: [70, -170, 210, 262], at: "tr", room: [0, 0, 1, 1], flood: "night" },
    { say: "So it lands on a lake\nof melted tin.", size: "l", set: { old: 2, stir: 0.6, shore: 165 }, frame: [-400, -272, 770, 481], tall: [-250, -330, 360, 560], at: "tr", room: [0, 0, 1, 1], flood: "night" },
    { say: "Tin melts at 232 °C, and it weighs nearly three times as much as the same amount of glass. The glass floats on it, about a third of the way in.", set: { old: 2, shore: 0, stir: 1 }, frame: [-120, -200, 470, 294], tall: [-30, -190, 240, 320], at: "tr", room: [0, 0, 1, 1], flood: "night" },
    { say: "A liquid at rest lies level. The tin has no bumps to give the glass, and the weight of the glass evens out its top.", set: { old: 2, shore: 0, stir: 0 }, frame: [88, -250, 640, 400], tall: [210, -230, 320, 420], at: "tl", room: [0, 0, 1, 1], flood: "night" },
    { say: "Left alone, a puddle of it widens until it is about 6.8 millimeters thick, and stops. There its skin pulls in as hard as its weight pushes out.", set: { old: 2, shore: 0, pud: 1 }, frame: [95, -290, 780, 488], tall: [420, -210, 400, 420], at: "tl", room: [0, 0, 1, 1], flood: "night" },
    { say: "Rollers at the far end pull the sheet along. The faster they turn, the thinner it gets. (The glass is drawn far too thick, and the tank far too short.)", set: { old: 2, pud: 2, pull: 1.7, shore: 130, fat: 1 }, frame: [-300, -528, 1730, 1081], tall: [770, -270, 550, 700], at: "tr", room: [0, 0, 1, 1], flood: "night" },
    { say: "At 600 °C the glass is stiff enough to lift. The tin under it is still liquid, and lets go without a scratch.", set: { old: 2, pud: 2, pull: 1.7, shore: 124, fat: 1 }, frame: [380, -262, 735, 459], tall: [590, -160, 345, 440], at: "tl", room: [0, 0, 1, 1], flood: "night" },
    { say: "The glass lay on a level lake until it was hard. Now the garden stands straight.", set: { old: 2, pud: 2, pull: 1.7, shore: 124, fat: 1, young: 1 }, frame: [1370, -372, 1000, 625], tall: [1468, -326, 400, 540], at: "r", room: [0, 0, 1, 1], flood: "night" },
  ],
  play: { say: "Swing the lever to set how fast the rollers turn. Find the speed that makes a 4 millimeter windowpane. Then slow down, and find where the glass stops getting thicker.", set: { young: 0, pull: 3, near: 1, shore: 130 }, frame: [-255, -535, 1685, 1053], tall: [1082, -356, 332, 545], at: "tr", room: [0, 0, 1, 1], flood: "night" },
  handles: [{ key: "pull", min: 0.5, max: 4, label: "How fast the rollers turn", from: 11, value: (s) => (s.pull <= 1 ? "The rollers turn slowly, and the glass stays 6.8 millimeters thick" : `The glass comes out ${mm(s.pull)} millimeters thick`), at: (s, env) => grip(s.pull, arm(env)), drag: (p) => 0.5 * 8 ** ((Math.atan2(p[0] - LEVER, p[1] - HUB) * (180 / Math.PI) + 52) / 104) }],
  draw(g, s, env) {
    const { look, view } = env, t = env.t ?? 0, first = s.old <= 1 ? 1 - phase(s.old, 0, 0.5) : -phase(s.old, 1.5, 2), last = 1 - phase(s.young, 0.24, 0.8);
    g.flood(look.night);
    // a dark wall comes in from the right and goes on to the left, or back
    const walls = [], pass = (k, x, blown) => { if (Math.abs(k) >= 1) return; const far = (v) => Math.max(340, lerp(v + 70, 340, Math.abs(k))), x0 = -far(x - view[0]), x1 = far(view[2] - x); const at = x + k * (k > 0 ? view[2] - x - x0 : x + x1 - view[0]); walls.push({ at, x0, x1, blown }); };
    pass(first, 170, true); pass(last, 1700, false);
    if (!walls.some((w) => w.at + w.x0 + 30 < view[0] && w.at + w.x1 - 30 > view[2])) tank(g, s, env, t);
    for (const w of walls) room(g, look, [w.at, -60], w.blown, w.x0, w.x1);
  },
  notes: {
    answer: "Window glass is poured onto a lake of melted tin and floats there as a sheet. The tin is liquid and lies level, so it has no bumps to press into the glass, and the top levels itself. The glass hardens while the tin is still liquid. The result is called float glass.",
    meet: [["Old shop windows", "Before float glass, large panes were cast on an iron table. Both sides then had to be ground and polished."], ["A household mirror", "It is usually a sheet of float glass with a thin layer of metal on its back."], ["The edge of a pane", "Look at it from the side and it is green. The color comes from a little iron in the glass."], ["Under a UV lamp", "In short-wave ultraviolet light, the face that lay on the tin can glow a cloudy green or white. That is how glassworkers tell the two faces apart."]],
    number: ["6.8 mm", "About how thick a sheet of melted glass comes to rest on tin. With rollers that hold on to its edges, tanks today make everything from less than 1 to 25 millimeters."],
    about: { name: "Float glass", wiki: "https://en.wikipedia.org/wiki/Float_glass" }, see: ["materials/glass", "materials/tempered-glass", "chemistry/melting", "water/communicating-vessels"],
  },
};

const clocks = new WeakMap(), HERE = {};
/** How far the rollers have turned and the stream has run, added up from frame to frame so that a change of speed never makes them jump. */
function turned(g, t, pull) { const key = g.ctx?.canvas ?? HERE, old = clocks.get(key), dt = old ? t - old.t : -1, near = dt >= 0 && dt < 0.6, a = near ? old.a + (dt * speed(2000, pull)) / R : 0.3, run = near ? old.run + dt * 46 * flow(pull) : t * 46; clocks.set(key, { t, a, run }); return { a, run }; }
const ring = (b) => [...b.top, ...[...b.low].reverse()], ALL = 9e3;

function tank(g, s, env, t) {
  const { look, view, px } = env, close = env.tall ? s.near : 0, S = 1 + s.fat + 0.7 * close, D = DEEP.map((v) => v * (1 + 1.03 * close)), BACK = D[1], back = (q, f = 1) => [q[0] + D[0] * f, q[1] + D[1] * f];
  const tin = phase(s.bed, 0, 0.5), wet = tin > 0, B = lerp(900, -400, tin), F = s.shore * phase(s.bed, 0.45, 1), lean0 = (F / BACK) * D[0], cutIn = smooth(1 - clamp(F / 40)), run = 1 - phase(s.hang, 0.5, 1), { a: roll, run: stream } = turned(g, t, s.pull), p = s.pud, deep = mix(look.fire, look.squeeze, 0.55), silver = mix(look.steel, look.cream, 0.55);
  const paint = glowing(g, look, p > 1 ? 1 - phase(p, 1, 1.4) : 0), warm = glowing(g, look, 1), h = REST + 226 * (1 - part(p, 0.34, 1)) ** 2.6, calm = p > 0.3 && p < 1.7 ? 0 : 1;
  const ripple = (x) => { const a = 8 * Math.exp(-Math.max(0, x - 30) / 165) * smooth(clamp((x - 10) / 90)) * calm * s.stir; return [a * Math.sin(x / 15 - t * 1.6), 0.8 * a * Math.sin(x / 18.5 - t * 1.3 + 1)]; };
  // ---- the glass: a stream, a sheet, or a puddle that was left alone
  const T = (x) => S * thick(x, s.pull), foot = (1 - SUB) * REST * S, fall = pour(clamp(run / 0.45), foot), front = lerp(-80, s.far, smooth(clamp((run - 0.4) / 0.6))), bodies = [], o = { T, rim: 0.8 * REST * S, wave: ripple, deep: (x) => (x < B - 20 ? 16 : 0) };
  const body = (a, b, bend, fill, opt) => { const q = sheet(a, b, view, opt); if (q) bodies.push({ ...q, a, b, bend, fill, T: opt.T }); return q; };
  if (run > 0.4 && p < 0.6) body(lerp(lerp(-88, -240, part(run, 0.4, 0.75)), 3000, phase(p, 0, 0.6)), front, 100, paint, o);
  if (p > 1) body(lerp(PX - HALF, -240, phase(p, 1, 1.8)), lerp(PX + HALF, 3000, phase(p, 1, 1.9)), lerp(HALF, 100, phase(p, 1, 1.8)), paint, o);
  let blob = null; if (p > 0.004 && p <= 1) { const round = smooth(clamp((h - REST) / 226)), w = Math.sqrt((HALF * HALF * REST * Math.PI) / (lerp(Math.PI, 2.094, round) * h)), air = clamp((p + 0.16) / 0.5), dy = -760 * (1 - air * air), b = body(PX - w, PX + w, w / Math.max(0.05, 1 - round), warm, { T: () => h, sink: lerp(SUB, 0.5, round * (1 - air ** 4)), rim: lerp(0.8 * REST, w, round), flat: true }); if (b) { for (const q of [...b.top, ...b.low]) q[1] += dy; bodies.at(-1).f = 1 - round; blob = { ...b, w, round }; } }
  const away = p <= 1 ? phase(p, 0, 0.35) : 1 - phase(p, 1, 1.7), fires = [FIRES[0], ...(run > 0.4 ? FIRES.slice(1).map(([x, y, r, a]) => [x, y, r, a * (1 - away) * clamp((front - x + 60) / 160)]) : []), [PX, -10, 420, 0.5 * away]].filter((f) => f[3] > 0.003);
  const lit = (k) => { for (const [x, y, r, a] of fires) g.circle([x, y], r, { fill: g.radial([x, y], r, [[0, alpha(look.fire, a * k)], [0.4, alpha(look.fire, a * k * 0.4)], [1, alpha(look.fire, 0)]]), blend: "screen" }); };
  const brick = (shape, k = 0, w = g) => w.poly(shape, { fill: w.radial([-90, -150], 620, [[0, mix(look.clay, look.fire, 0.42)], [0.35, shade(look.clay, -0.36 + k)], [1, mix(look.night, look.clay, 0.2)]]), stroke: look.edge, width: w === g ? 1.4 : 0.01, join: "round" });

  /** The glass. w: the brush, k: 1 for the glass itself, -1 for its image in the tin, which has no outlines and no bright edges. */
  const glass = (w, k) => {
    const real = k > 0, pen = real ? { stroke: look.edge, width: 1.3, join: "round" } : {}, rim = w.linear([440, 0], [680, 0], [[0, deep], [1, look.bottle]]), shift = (pts, f = 1) => pts.map(([x, y]) => [x + D[0] * f, y + BACK * f * k]);
    for (const b of bodies) { const edge = real ? b : { top: b.low.filter((q) => q[1] < 0) }; if (edge.top.length < 2) continue; const f = b.f ?? 1, far = lid(edge, b.a, b.b, b.bend, f, k, D), roof = [...edge.top, ...[...far].reverse()], along = (u) => lid(edge, b.a, b.b, b.bend, u * f, k, D); w.poly(roof, { fill: b.fill, ...pen, alpha: real ? 1 : 0.45 });
      if (real) { w.poly(roof, { fill: look.spark, alpha: 0.13 });
        // ripples take the light on one side
        if (s.stir > 0.2 && calm) for (let i = 4; i < b.top.length && b.top[i][0] < 520; i += 4) { const v = (b.top[i][1] - b.top[i - 4][1]) / (b.top[i][0] - b.top[i - 4][0] || 1); if (Math.abs(v) > 0.035 && b.top[i - 4][0] > 0) w.poly([b.top[i - 4], b.top[i], far[i], far[i - 4]], { fill: v < 0 ? look.spark : deep, alpha: Math.min(0.5, Math.abs(v)) }); }
        w.with({ clip: roof }, () => w.line(along(0.55), { stroke: look.spark, thick: 9, alpha: 0.16 }).line(along(0.95), { stroke: b.fill === warm ? deep : rim, thick: 7, alpha: 0.22 })); } }
    // glints ride along with the glass, farther apart and faster where it is thin
    if (real && run > 0.99 && (p === 0 || p > 1.98)) w.with({ clip: [...bodies[0].top, ...lid(bodies[0], bodies[0].a, bodies[0].b, 100, 1, 1, D).reverse()] }, () => { const P = 1.9; let tau = 0, next = t % P, n = 0; for (let x = -20; x < Math.min(view[2], 2400); x += 20) { const v = speed(x, s.pull), dt = 20 / v; while (next < tau + dt) { const q = x + (next - tau) * v, id = Math.floor(t / P) - n++, l = leaves(q), at = back([q, lerp((SUB - 1) * T(q), RT - T(q), l) + ripple(q)[0]], 0.16 + 0.68 * hash(id, 9)), r = Math.min(150, v * (0.8 + 0.7 * hash(id, 4))); if (q > view[0] - 330) w.poly([[at[0] - r, at[1]], [at[0] - r * 0.3, at[1] - 0.9], [at[0] + r, at[1]], [at[0] - r * 0.3, at[1] + 0.9]], { fill: look.spark, alpha: 0.62 * smooth(clamp((q + 20) / 80)) * clamp(1 - 7 * l * (1 - l)) }); next += P; } tau += dt; } });
    // the stream is as wide as the sheet: its outer face goes back into the tank
    const over = real ? fall.outer : fall.outer.filter(([x, y], i, all) => { const [u, v] = all[i + 1] ?? all[i - 1]; return Math.abs(v - y) > 0.42 * Math.abs(u - x) && y > -262; }), face = [...over, ...shift([...over].reverse())];
    if (real) w.poly([[-4000, -318], [-262, -318], ...shift([[-262, -318], [-4000, -318]])], { fill: paint, ...pen });
    w.poly(face, { fill: paint }).poly(face, { fill: w.linear([-100, 0], [90, 0], [[0, alpha(look.spark, 0.4)], [1, alpha(deep, 0.32)]]) }); if (real) w.line(shift(over), pen);
    w.with({ clip: face }, () => { for (const [f, u, a, d] of [[0.16, 6, 0.36, 0], [0.4, 10, 0.22, 60], [0.66, 5, 0.3, 130], [0.86, 7, 0.16, 20]].slice(0, real ? 4 : 2)) w.line(shift(over, f), { stroke: look.spark, thick: u, alpha: a, dash: [150, 46], dashAt: d - stream, cap: "round" }); });
    if (!real) { w.poly(fall.shape.filter((q) => q[1] > -230 && q[1] < 0), { fill: paint }); for (const b of bodies) w.poly([...b.top, ...[...b.low].reverse().map(([x, y]) => [x, Math.min(0, y)])], { fill: b.fill }); return; }
    const solid = [[[-4000, -318], [-262, -318], [-262, -206], [-4000, -206]], fall.shape, ...bodies.map(ring)];
    for (const q of solid) w.poly(q, { stroke: look.edge, width: 3, join: "round" }); solid.forEach((q, i) => w.poly(q, { fill: i > 1 ? bodies[i - 2].fill : paint }));
    for (const b of bodies) { const band = (u) => b.top.map(([x, y], i) => [x, y + (b.low[i][1] - y) * u]).filter(([x], i) => b.low[i][1] - b.top[i][1] > 0.55 * b.T(x) * (b.f ?? 1)); w.with({ clip: ring(b) }, () => w.line(band(0.86), { stroke: b.fill === warm ? deep : rim, thick: 15, alpha: 0.3 * (b.f ?? 1) }).line(band(0.06), { stroke: look.spark, thick: 3.6 * S ** 0.5, alpha: 0.7 * (b.f ?? 1) })); }
    if (blob && blob.round > 0.01) { const q = [PX - blob.w * 0.36, blob.top[95][1] + h * 0.24]; w.with({ clip: ring(blob) }, () => w.circle(q, h, { fill: w.radial(q, h * 1.05, [[0, alpha(look.spark, 0.62 * blob.round)], [0.4, alpha(look.spark, 0.12 * blob.round)], [1, alpha(deep, 0.5 * blob.round)]]) })); }
    w.with({ clip: fall.shape }, () => w.line(fall.inner, { stroke: w.linear([0, -140], [0, run > 0.44 ? -62 : 0], [[0, alpha(deep, 0.32)], [1, alpha(deep, 0)]]), thick: 18 }).line(fall.outer, { stroke: look.spark, thick: 7, alpha: 0.8 })); w.line([[-4000, -314], [-272, -314]], { stroke: look.spark, thick: 3.4, alpha: 0.8 });
  };
  /** The furnace: its floor ends in a lip, and a gate sets how much runs out. */
  const nose = [[-4000, -206], [-206, -206], ...through([[-206, -206], [-172, -202], [-148, -188], [-140, -168], [-150, -148], [-180, -140]], 6), [-4000, -140]];
  const furnace = () => {
    brick([[-400, -140], [-400, wet ? -6 : 1500], back([-400, wet ? -6 : 1500]), back([-400, -140])], -0.16); brick(nose); brick([[-4000, -140], [-400, -140], [-400, 1500], [-4000, 1500]], -0.1); g.line(range(24, (i) => [[-316 - i * 150, -140], [-316 - i * 150, -206]]), { stroke: look.edge, width: 1.1 });
    const post = (x, y, w, u) => { brick([[x + w, -3000], [x + w, y], back([x + w, y]), back([x + w, -3000])], u - 0.24); brick([[x, -3000], [x + w, -3000], [x + w, y], [x, y]], u); }; post(-4000, -376, 3700, 0); post(-272, -256, 44, 0.16); post(-190, -350, 122, 0.06);
  };

  // ---- the back wall, lit by the glass. Daylight comes in at the far end.
  { const c = g.radial([-60, -120], 700, [[0, alpha(mix(look.clay, look.fire, 0.4), 0.46)], [0.5, alpha(look.clay, 0.13)], [1, alpha(look.clay, 0)]]);
    g.line([...range(8, (j) => [[-760, BACK - j * 62], [700, BACK - j * 62]]), ...range(8, (j) => range(9, (i) => [[-740 + i * 168 + (j % 2) * 84, BACK - j * 62], [-740 + i * 168 + (j % 2) * 84, BACK - j * 62 - 62]])).flat()], { stroke: c, width: 1.2 });
    lit(1); g.circle([1400, -150], 780, { fill: g.radial([1400, -150], 780, [[0, alpha(look.glass, 0.2)], [0.5, alpha(look.glass, 0.07)], [1, alpha(look.glass, 0)]]) }); }
  if (wet) lake();
  if (view[2] > END) rollers();
  g.with({ clip: wet ? [[-ALL, -ALL], [ALL, -ALL], [ALL, ALL], [END, ALL], [END, 90 * S * cutIn], [B, 90 * S * cutIn], [B, ALL], [-ALL, ALL]] : [[-ALL, -ALL], [ALL, -ALL], [ALL, ALL], [-ALL, ALL]] }, () => { glass(g, 1); furnace(); });
  // where the glass meets the lake: a dark line under it, and the lake's bright rim
  if (wet && F > 0) for (const b of bodies) { const to = b.low.reduce((u, q) => (q[1] > 0 ? q[0] : u), b.a), a = 1 - cutIn; g.line([[b.a + 1, 0.4], [to, 0.4]], { stroke: look.edge, width: 1.8, alpha: a }).line([[b.a + 4, 3.4], [to, 3.4]], { stroke: silver, thick: 2.4, alpha: 0.9 * a }); }
  // ---- the table, pushed out of the way by the end of the tank
  if (tin < 1) { const x1 = B - 50 - 900 * phase(tin, 0.6, 1), x0 = Math.max(x1 - 1500, view[0] - 30), xe = Math.min(x1, view[2] + 30), y = SUB * REST, top = range(260, (i) => { const x = lerp(x0, xe, i / 259); return [x, y + bumps(x - x1)]; }), iron = mix(look.steel, look.carbon, 0.62), face = [...top, [xe, y + 128], [x0, y + 128]];
    if (xe > x0) { if (run < 0.6) g.poly([...top, ...top.map((q) => back(q)).reverse()], { fill: g.linear([0, y], [0, y + BACK], [[0, shade(iron, 0.34)], [1, shade(iron, -0.2)]]), stroke: look.edge, width: 1.3, alpha: 1 - part(run, 0.4, 0.6) }); g.rect(x1 - 90, y + 110, 40, 900, { fill: shade(iron, -0.5), stroke: look.edge, width: 1.4 }); g.poly(face, { fill: g.linear([0, y - 8], [0, y + 128], [[0, shade(iron, 0.3)], [0.14, iron], [0.7, shade(iron, -0.32)], [1, shade(iron, -0.5)]]), stroke: look.edge, width: 1.9 }); if (run > 0.4) g.with({ clip: face }, () => g.rect(-236, y - 20, clamp(front + 216, 0, 3000), 98, { fill: g.linear([0, y - 10], [0, y + 60], [[0, alpha(look.fire, 0.26)], [1, alpha(look.fire, 0)]]) })); g.line(top.map(([x, v]) => [x, v + 2.2 + 1.2 * px]), { stroke: mix(look.steel, look.spark, 0.6), width: 1.6 }); } }
  if (wet) { const u = B + lean0; g.poly([[B - 44, -6], [B, -6], [u, F - 6], [u - 44, F - 6]], { fill: mix(look.night, look.clay, 0.42), stroke: look.edge, width: 1.3 }); brick([[u - 44, F - 6], [u, F - 6], [u, F + 260], [u - 44, F + 260]], 0.05); }

  // ---- what holds a puddle at its thickness: its weight pushes out, its skin pulls in. Both arrows come from its thickness.
  const pool = blob && h < 150 ? { ...blob, a: PX - blob.w, b: PX + blob.w, k: smooth(clamp((150 - h) / 60)) } : p > 1 && p < 1.3 ? { ...bodies[0], k: 1 - part(p, 1, 1.3) } : null;
  if (pool?.top) { const { k, a, b } = pool, H = blob ? h : REST * S, push = 0.62 * (blob ? h / REST : 1) ** 2, words = px < 1.5 ? k * phase(p, 0.9, 1) : 0; g.poly(ring(pool), { stroke: look.pull, thick: 4.6, alpha: k, join: "round" });
    for (const [x, d] of [[a, -1], [b, 1]]) { force(g, look, { at: [x + d * 5, -17], dir: [d, 0], size: push, kind: "squeeze", wide: 13, alpha: k }); force(g, look, { at: [x - d * 16, -8], dir: [-d, 0], size: 0.62, kind: "pull", wide: 13, alpha: k }); g.label("weight", [x + d * 36, 14], { color: look.edge, size: 15, alpha: words }); g.label("skin", [x - d * 100, -8], { color: look.edge, size: 15, alpha: words }); }
    g.dim([PX, (SUB - 1) * H], [PX, SUB * H], `${(H / S / MM).toFixed(1)} mm`, { stroke: look.edge, color: look.edge, size: 16, alpha: k }); }
  if (view[2] > END) lever();

  /** The lake of tin: a bright surface that ends in a clean edge, and below it the metal cut open. shore says how far in front of the glass that edge lies. */
  function lake() {
    const L = B + lean0, E = END + lean0, top = [back([B, 0]), back([END, 0]), [E, F], [L, F]], st = look.steel, x0 = Math.max(L, view[0] - 10), x1 = Math.min(E, view[2] + 10);
    g.with({ clip: top }, () => {
      g.poly(top, { fill: g.linear([0, BACK], [0, 190], [[0, shade(st, -0.26)], [0.14, shade(st, 0.06)], [0.27, shade(st, 0.34)], [0.46, shade(st, 0.12)], [0.7, shade(st, 0.46)], [0.86, shade(st, 0.2)], [1, shade(st, 0.3)]]) });
      if (F > 1) { // the image hangs in it: cooler, fainter the farther down it reaches, and shaken near the pour
        const shake = ([x, y]) => { const d = Math.max(0, -y), a = (0.8 + 5.5 * Math.exp(-Math.abs(x + 40) / 200)) * clamp(d / 26); return [x + a * (Math.sin(d / 6.2 - t * 1.7) + 0.5 * Math.sin(d / 2.9 + t * 1.1)), y + clamp(d / 26) * (1.7 * Math.sin(x / 17 + t * 1.2) + 1.1 * Math.sin(x / 6.7 - t * 0.9))]; }, w = bent(g, shake, 5), dim = shade(st, 0.02), veil = (a, b) => g.poly(top, { fill: g.linear([0, 0], [0, 190], [[0, alpha(dim, a)], [1, alpha(dim, b)]]) });
        g.with({ scale: [1, -1] }, () => brick(nose.map(([x, y]) => [Math.max(x, -900), y]), 0, w)); veil(0.5, 0.62); g.with({ scale: [1, -1] }, () => glass(w, -1)); veil(0.4, 0.76);
        // level streaks of light lie across it, and nibble at the edge of the sheet's image all the way along
        for (const i of range(34)) { const x = -210 + i * 36 + 10 * Math.sin(t * 0.7 + i * 1.7); if (x < END) streak(x, (0.3 + 0.8 * hash(i, 41)) * (1 - SUB) * T(x), 13 + 34 * hash(i, 42), 1 + 1.1 * hash(i, 43), 0.5); }
        for (const i of range(16)) { const y = 9 + (F - 14) * hash(i, 31) ** 1.15, x = -120 + 330 * (hash(i, 32) - 0.5) + 9 * Math.sin(t * 0.8 + i * 2), l = (14 + 46 * hash(i, 33)) * (0.6 + y / 190); streak(x, y, l, 1.1 + 1.3 * hash(i, 34), 0.62); }
      }
      const near = [p > 0.02 && p < 1.98 ? lerp(-60, PX, away) : -60, 40]; g.poly(top, { fill: g.radial(near, 900, [[0, alpha(mix(look.spark, look.fire, 0.18), 0.4)], [0.2, alpha(mix(look.spark, look.fire, 0.3), 0.16)], [0.42, alpha(look.night, 0.02)], [1, alpha(look.night, 0.15)]]) }); // brighter near the fire
      for (const i of range(17)) { const y = BACK + 8 + (F - BACK - 12) * hash(i, 5), x = lerp(-330, END + 40, hash(i, 6)) + 14 * Math.sin(t * 0.4 + i); streak(x, y, 60 + 90 * hash(i, 7), 1.3, 0.55); }
    });
    g.line([back([B, 0]), back([END, 0])], { stroke: g.linear([-100, 0], [700, 0], [[0, mix(look.spark, look.fire, 0.35)], [0.6, silver], [1, silver]]), width: 1.5, alpha: 0.8 });
    // the metal, cut open: a bright skin over a dark band, and level lines that carry the ripples down until they die
    const deepest = F + 218, cut = [[L, F], [E, F], [E, deepest], [L, deepest]], dip = SUB * REST * cutIn; g.poly(cut, { fill: g.linear([0, F], [0, F + 300], [[0, shade(st, 0.3)], [0.05, shade(st, 0.02)], [0.12, shade(st, -0.26)], [0.26, shade(st, -0.02)], [0.36, shade(st, 0.06)], [0.62, shade(st, -0.36)], [1, shade(st, -0.66)]]) });
    g.with({ clip: cut }, () => { for (const [d, w, c, k] of [[11, 9, shade(st, -0.6), 0.34], [21, 3, look.spark, 0.4], [38, 7, shade(st, 0.6), 0.2], [62, 12, shade(st, -0.55), 0.2], [92, 5, look.spark, 0.16], [130, 9, shade(st, 0.5), 0.1]]) g.line(range(90, (i) => { const x = lerp(x0, x1, i / 89); return [x, F + dip + d + ripple(x)[1] * cutIn * Math.exp(-d / 50)]; }), { stroke: c, thick: w, alpha: k }); });
    g.line([[L, F], [E, F]], { stroke: shade(silver, 0.45), width: 2.6 }); const base = deepest + 42; brick([[L - 44, deepest], [E + 44, deepest], [E + 44, base], [L - 44, base]], 0.1); g.line(range(40, (i) => [[E - 40 - i * 96, deepest], [E - 40 - i * 96, base]]), { stroke: look.edge, width: 1.1 });
    // the end of the tank
    const u = [END + 44, -6], v = [E + 44, F - 6], side = (f, y) => [lerp(v[0], back(u)[0], f), lerp(v[1], back(u)[1], f) + y], tall = base - F + 6, clay = mix(look.night, look.clay, 0.5); g.poly([side(0, 0), side(1, 0), side(1, tall), side(0, tall)], { fill: g.linear(side(0, 0), side(1, 0), [[0, shade(clay, -0.14)], [1, shade(clay, -0.46)]]), stroke: look.edge, width: 1.4 });
    g.line([...range(5, (n) => [side(0, 42 * (n + 1)), side(1, 42 * (n + 1))]), ...range(6, (n) => range(6, (q) => [side((q + (n % 2 ? 0.75 : 0.25)) / 6, 42 * n), side((q + (n % 2 ? 0.75 : 0.25)) / 6, Math.min(tall, 42 * (n + 1)))])).flat()], { stroke: look.edge, width: 1, alpha: 0.75 });
    g.poly([[E, F - 6], v, back(u), back([END, -6])], { fill: shade(clay, 0.2), stroke: look.edge, width: 1.3 }).poly([[E, F - 6], v, [v[0], base], [E, base]], { fill: shade(clay, 0.04), stroke: look.edge, width: 1.4 });
  }
  function streak(x, y, l, thin, a) { const r = Math.min(thin, l / 22); g.poly([[x - l, y], [x - l / 2, y - r * 0.8], [x, y - r], [x + l / 2, y - r * 0.8], [x + l, y], [x + l / 2, y + r * 0.8], [x, y + r], [x - l / 2, y + r * 0.8]], { fill: shade(silver, 0.5), alpha: a }); }
  function rollers() {
    g.rect(ROLL[0] - 48, 96, 2600, 34, { fill: g.linear([0, 96], [0, 130], [[0, shade(look.steel, -0.3)], [1, shade(look.steel, -0.66)]]), stroke: look.edge, width: 1.4 });
    const l = Math.hypot(...D), n = [(-D[1] / l) * R, (D[0] / l) * R];
    for (const x of ROLL) { if (x - R > view[2]) break; const c = [x, HUB], pen = { stroke: look.edge, width: 1.7 }; g.poly([[x - 20, 96], [x - 11, HUB], [x + 11, HUB], [x + 20, 96]], { fill: shade(look.steel, -0.5), stroke: look.edge, width: 1.3 });
      const e = back(c), u = [c[0] - n[0], c[1] - n[1]], v = [c[0] + n[0], c[1] + n[1]]; g.circle(e, R, { fill: shade(look.steel, -0.5), ...pen }).poly([u, back(u), back(v), v], { fill: g.linear(u, v, [[0, shade(look.steel, 0.1)], [0.18, shade(look.steel, 0.55)], [0.42, look.steel], [0.8, shade(look.steel, -0.6)], [1, shade(look.steel, -0.42)]]), ...pen });
      g.circle(c, R, { fill: g.linear([x - R, HUB - R], [x + R * 0.6, HUB + R], [[0, shade(look.steel, 0.5)], [0.4, look.steel], [1, shade(look.steel, -0.55)]]), ...pen }).circle(c, R * 0.8, { fill: g.linear([x - R, HUB - R], [x + R * 0.6, HUB + R], [[0, shade(look.steel, 0.12)], [1, shade(look.steel, -0.42)]]), stroke: look.edge, width: 1.1 });
      for (const i of range(6)) g.circle(polar(R * 0.55, roll + (i * Math.PI) / 3, c), R * 0.1, { fill: shade(look.steel, -0.62), stroke: look.edge, width: 0.9 }); g.circle(c, R * 0.2, { fill: shade(look.steel, 0.25), stroke: look.edge, width: 1.1 }); }
  }
  /** The lever that sets their speed, on a brass quadrant, and the thickness of the glass that comes out. */
  function lever() {
    const A = arm(env), c = [LEVER, HUB], arc = (r) => range(25, (i) => polar(r, Math.PI / 2 - ((-58 + (116 * i) / 24) * Math.PI) / 180, c)), brass = look.resin, q = grip(s.pull, A); g.poly([...arc(A - 24), ...arc(A - 48).reverse()], { fill: g.linear([LEVER - 120, 60], [LEVER + 100, 190], [[0, shade(brass, 0.35)], [0.5, brass], [1, shade(brass, -0.4)]]), stroke: look.edge, width: 1.4 });
    g.line(range(14, (i) => { const a = Math.PI / 2 - lean(0.5 + (i * 3.5) / 13), l = i % 2 ? 7 : 12; return [polar(A - 26, a, c), polar(A - 26 - l, a, c)]; }), { stroke: look.edge, width: 1.2 });
    g.line([c, q], { stroke: look.edge, thick: 13, cap: "round" }).line([c, q], { stroke: look.steel, thick: 9.5, cap: "round" }).line([[c[0] - 1.6, c[1]], [q[0] - 1.6, q[1]]], { stroke: shade(look.steel, 0.6), thick: 2 }).circle(c, 15, { fill: brass, stroke: look.edge, width: 1.4 }).circle(q, 15, { fill: g.radial([q[0] - 5, q[1] - 6], 24, [[0, shade(look.squeeze, 0.4)], [0.5, look.squeeze], [1, shade(look.squeeze, -0.45)]]), stroke: look.edge, width: 1.5 });
    if (p > 1.4) { const x = ROLL[0] + 74, H = T(x), y = RT - H, a = phase(p, 1.5, 2); g.arrow([x, y - 44], [x, y - 2], { stroke: look.edge, width: 2.2, head: 12, alpha: a }).arrow([x, RT + 50], [x, RT + 2], { stroke: look.cream, width: 2.2, head: 12, alpha: a }).label(`${mm(s.pull)} mm`, [x + 12, y + H * 0.52], { color: look.edge, size: env.tall ? 24 : 21, anchor: "start", bold: true, alpha: a }); }
  }
}
