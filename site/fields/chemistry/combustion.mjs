import { TAU, add, hash, lerp, mod, phase, polar, rad, range, wobble } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { candle, chain, flame, molecule, speed, table, tumble } from "./parts.mjs";

const W = 52, BURN = 270, K = 0.02, SHORT = 170, REACH = 135; // REACH: how far above the wick the wax smoke is still thick enough to catch
const Q = [0, -139]; // the wax molecule we follow, measured from the top of the candle

export default {
  ask: "Where does a candle go when it burns?",
  live: true, still: 0.4,
  // h: height of the wax. gas: wax leaving the wick. lay: the followed molecule turns level (on a phone it stays upright, to fill the page). brk: the chain parts. oxy: oxygen arrives. swap: atoms change partners.
  // fly: the new molecules shoot off. hot: others doing the same. plume: gas in and out of the whole flame. match, high: the match on the last screen.
  opening: { h: 520, lit: 1, gas: 0, lay: 0, oxy: 0, brk: 0, swap: 0, fly: 0, hot: 0, names: 0, plume: 0, ghost: 0, match: 0, high: 88 },
  frame: [-330, -570, 660, 640], tall: [-230, -590, 460, 660],
  title: { set: {}, frame: [-250, -808, 460, 372], tall: [-140, -835, 280, 430], flood: "night" },
  beats: [
    { say: "A candle burns for hours and gets shorter. Hardly a drop of its wax is left behind.", at: "r", flood: "night", set: { h: SHORT, ghost: 1 }, frame: [-330, -590, 660, 650], tall: [-240, -600, 480, 660] },
    { say: "Heat melts the wax and the wick soaks it up. At the hot tip it boils and drifts off as gas. That gas is what burns.", at: "l", flood: "night", set: { h: SHORT, gas: 1 }, frame: [-78, -345, 156, 200], tall: [-66, -345, 132, 205] },
    { say: "Here is one molecule of that gas, inside the flame. Wax is a long chain of carbon atoms, charcoal here, with ivory hydrogen all along it.", at: "bl", flood: "wax", set: { h: SHORT, gas: 1, lay: 1, hot: 1 }, frame: [-15, -318, 30, 17], tall: [-5.8, -319, 11.6, 20] },
    { say: "In here it is so hot that the chain shakes itself to pieces. Then oxygen flies in from the air, two red atoms at a time, and meets the bits.", at: "bl", flood: "wax", set: { h: SHORT, gas: 1, lay: 1, hot: 1, oxy: 1, brk: 1 }, frame: [-14, -320.5, 28, 20], tall: [-11.7, -324, 17.4, 30] },
    { say: "The atoms swap partners, and none is lost.", size: "l", at: "bl", flood: "wax", set: { h: SHORT, gas: 1, lay: 1, hot: 1, oxy: 1, brk: 1, swap: 1, names: 1 }, frame: [-14, -318.2, 28, 18.4], tall: [-10, -323.5, 20, 29], room: [0, 0.05, 1, 0.62] },
    { say: "Breaking the old grips takes energy. When oxygen grips carbon and hydrogen, more comes back. So the new molecules shoot off fast, and the gas is very hot.", at: "bl", flood: "wax", set: { h: SHORT, gas: 1, lay: 1, hot: 1, oxy: 1, brk: 1, swap: 1, fly: 1 }, frame: [-31, -338, 62, 50], tall: [-22, -341, 44, 62] },
    { say: "The hot gas melts the next bit of wax, and the flame feeds itself. Atom by atom, the wax joins with oxygen and drifts off as water vapor and carbon dioxide, two gases nobody can see.", at: "r", flood: "night", set: { h: SHORT, gas: 1, lay: 1, hot: 1, oxy: 1, brk: 1, swap: 1, fly: 1, plume: 1, ghost: 1 }, frame: [-280, -690, 560, 730], tall: [-210, -720, 420, 760] },
  ],
  play: { say: "The candle is out, and the white smoke is wax. Raise the match and light the smoke. Find the highest place where it still lights the candle. (With a real candle, have an adult beside you.)", at: "l", flood: "night", set: { h: SHORT, lit: 0, gas: 0, plume: 0, ghost: 0, match: 1 }, frame: [-140, -478, 340, 350], tall: [-115, -490, 260, 410] },
  handles: [{ key: "high", min: 34, max: 215, from: 8, label: "Height of the match above the wick", value: (s) => (s.high / (2 * W)).toFixed(1) + " candle widths up", at: (s, env) => { const T = env?.since?.light ?? 0; return [104 + (T < 99 && s.high <= REACH ? 84 * phase(T, 1.7, 3) : 0), -s.h - 20 - s.high]; } }],
  buttons: [{ name: "light", label: "Light the smoke", from: 8, lasts: 3.4, says: (s) => (s.high <= REACH ? "A flame runs down the smoke and lights the candle" : "Up here the smoke is too thin to catch, and the candle stays out") }],
  thumb: 0, strip: [1, 3, 5, 7],
  draw(g, s, env) {
    const { look, t = 0 } = env, top = [0, -s.h], T = env.since?.light ?? Infinity, tip = add(top, [4.7, -40]);
    g.flood(look.night);
    // the last screen: a match, the smoke, and a flame that runs down it
    const lights = s.match > 0.5 && s.high <= REACH, go = T < 99 ? T : 0, ran = lights ? phase(go, 0.75, 1.35) : 0, caught = lights ? phase(go, 1.3, 2.1) : 0, lit = Math.max(phase(s.lit, 0, 0.45), caught);
    const touch = phase(go, 0.05, 0.7) * (1 - phase(go, 1.7, 3)), mt = add(top, [lerp(1150, lerp(46 + 84 * caught, 3, touch), phase(s.match, 0.42, 1)), -36 - s.high]);
    const bright = Math.max(lit, 0.28 * s.match);
    g.glow(add(top, [0, -120]), 620, look.flame, 0.16 * bright);
    table(g, look, 0, { deep: 46, back: 34 }); g.rect(env.view[0] - 5, -34, env.view[2] - env.view[0] + 10, 5000, { fill: look.night, alpha: lerp(0.62, 0.4, bright) }).glow([0, 0], 420, look.flame, 0.2 * bright);
    dish(g, look, "back");
    // where the wax used to be
    if (s.h < 519 && s.ghost > 0.01) g.line([[[-W, top[1]], [-W, -520]], [[W, -520], [W, top[1]]]], { stroke: look.wax, width: 1.3, dash: [2, 7], alpha: 0.75 * s.ghost }).ellipse([0, -520], W, W * 0.2, { stroke: look.wax, width: 1.3, dash: [2, 7], alpha: 0.75 * s.ghost });
    stream(g, look, top, t, phase(s.plume, 0.45, 1));
    smoke(g, look, tip, t, (1 - phase(s.lit, 0, 0.25)), s.high, ran, caught);
    flame(g, look, add(top, [0, -BURN * 0.05]), BURN, { t, lit, glow: 1 });
    if (s.gas > 0) inside(g, look, s, env, top, t);
    candle(g, look, { at: [0, -14], w: W, h: s.h - 14, burn: BURN, t, lit, flameless: true });
    // melted wax climbing the wick
    if (s.gas > 0.01) g.line([add(top, [0, 5]), add(top, [0.4, -BURN * 0.07]), add(top, [W * 0.09, -BURN * 0.145])], { stroke: look.wax, thick: 1.5, dash: [3, 5], dashAt: -t * 4, alpha: 0.8 * s.gas });
    g.circle(add(top, [W * 0.09, -BURN * 0.15]), 2.9, { fill: look.flame, alpha: 0.9 * Math.max(lit, 0.5 * (1 - ran)) });
    dish(g, look, "front");
    if (s.match > 0.001) match(g, look, mt, t);
  },
  notes: {
    answer: "A candle goes into the air. The flame melts its wax and boils it into a gas. There oxygen takes the carbon and hydrogen out of the wax, and they leave as carbon dioxide and water vapor. Breaking the old grips takes energy, and the new ones give back more. The rest is the heat and light of the flame. Chemists call burning combustion.",
    meet: [
      ["A cold spoon", "Hold one high above a candle for a second or two. It mists over with water that was made in the flame."],
      ["Gas stoves", "Natural gas is mostly methane, one carbon with four hydrogens. With plenty of air it goes through the same swap and gives the same two gases. With too little air it also gives carbon monoxide, a poison you can't smell."],
      ["Car engines", "Gasoline is made of shorter chains, about 4 to 12 carbons long. A liter of it leaves the tailpipe as about 2.3 kilograms of carbon dioxide."],
      ["Your own body", "Your cells join food with oxygen and end up with the same water and carbon dioxide. They do it in many small steps, with no flame."],
    ],
    number: ["4.4 g", "of gas come from each gram of wax. The extra weight is oxygen that the wax picked up from the air."],
    wrong: ["The wick is what burns, and the wax only holds it up.", "The wick is a pump. It lifts melted wax into the flame, and nearly all the light and heat come from the wax."],
    about: { name: "Combustion", wiki: "https://en.wikipedia.org/wiki/Combustion" }, see: ["chemistry/covalent-bond", "chemistry/reaction-rate"],
  },
};

const brass = (g, look, a, b, k = 0) => { const c = shade(look.brass, k); return g.linear([a, 0], [b, 0], [[0, shade(c, -0.3)], [0.16, shade(c, 0.42)], [0.3, shade(c, 0.1)], [0.62, shade(c, -0.18)], [0.86, shade(c, -0.5)], [1, shade(c, -0.28)]]); };
/** A brass chamber candlestick: a dish to catch drips, a cup for the candle and a ring for the finger. */
function dish(g, look, part) {
  const o = { stroke: look.edge, width: 1.4 };
  if (part === "back") {
    g.with({ at: [22, 2], scale: [1, 0.1] }, () => g.circle([0, 0], 262, { fill: g.radial([0, 0], 262, [[0, alpha(look.edge, 0.85)], [0.72, alpha(look.edge, 0.7)], [1, alpha(look.edge, 0)]]) })).circle([222, -42], 27, { stroke: look.edge, thick: 13 }).circle([222, -42], 27, { stroke: shade(look.brass, -0.12), thick: 10 }).arc([222, -42], 29, 3.5, 5.2, { stroke: shade(look.brass, 0.55), thick: 2.4 });
    return g.poly([...range(25, (i) => [204 * Math.cos((i / 24) * Math.PI), -26 + 26 * Math.sin((i / 24) * Math.PI) * 0.5]), [-120, 4], [120, 4]].slice(0, 25), { fill: brass(g, look, -204, 204), ...o }).ellipse([0, -26], 204, 21, { fill: brass(g, look, -204, 204, 0.1), ...o }).ellipse([0, -23], 184, 16, { fill: brass(g, look, 204, -204, -0.22) }).ellipse([0, -20], 92, 9, { fill: look.edge, alpha: 0.4 });
  }
  const u = (y, w, n) => range(17, (i) => [w * Math.cos((i / 16) * Math.PI * n), y + w * 0.13 * Math.sin((i / 16) * Math.PI)]);
  g.poly([...u(-22, 56, 1), [-58, -66], ...u(-66, 58, 1).reverse().slice(1)], { fill: brass(g, look, -58, 58), ...o });
  return g.line(u(-60, 58, 1), { stroke: look.edge, width: 1 }).line(u(-64, 62, 1), { stroke: look.edge, thick: 9 }).line(u(-64, 62, 1), { stroke: shade(look.brass, 0.16), thick: 6.6 }).line(u(-65, 61, 1).slice(9), { stroke: shade(look.brass, 0.7), thick: 1.6 });
}

/** Out of the melted wax, up the wick, then off to a place in the flame. */
const rise = (top, u, to) => (u < 0.45 ? add(top, [3 * (u / 0.45), lerp(46, -34, u / 0.45)]) : add(add(top, [3, -34]), [to[0] - 3, to[1] + 34], phase(u, 0.45, 1)));
const GAS = [[-15, -56, 70], [15, -72, 118], [27, -44, 62], [-29, -78, 100], [-30, -160, 40], [33, -108, 110], [9, -212, 84], [-14, -192, 75]];

/** Everything that happens inside the flame, at a scale where an oxygen atom is 2 units across the radius. */
function inside(g, look, s, env, top, t) {
  const see = Math.min(1, Math.max(0, ((100 * K) / g.px - 2.2) / 2.4)); if (see < 0.01 || s.match > 0) return; g.with({ alpha: see }, () => within(g, look, s, top, t, env.tall));
}
function within(g, look, s, top, t, tall) {
  const c = add(top, Q), M = (p) => [c[0] + p[0] * K, c[1] + p[1] * K], up = lerp(-84, tall ? -90 : 0, phase(s.lay, 0, 1)), roll = ([x, y]) => [x * Math.cos(rad(up)) - y * Math.sin(rad(up)), x * Math.sin(rad(up)) + y * Math.cos(rad(up))];
  GAS.forEach(([x, y, a], i) => { const u = phase(s.gas, i * 0.05, 0.62 + i * 0.05); if (u > 0.01) molecule(g, look, CH, { at: rise(top, u, [x + 1.2 * wobble(t * 0.7, i), y + 1.6 * wobble(t * 0.6, i + 20)]), k: K, mid: true, turn: [["x", 40 * wobble(t * 0.4, i + 7)], ["z", lerp(90, a, u) + 9 * wobble(t * 0.5, i + 40)]] }); });
  // others that have just been made, each with a streak as long as its speed at 1000 degrees
  if (s.hot > 0.01) for (let i = 0; i < 20; i++) {
    const a = (i / 20) * TAU + 0.16 * (hash(i, 3) - 0.5), r = (i % 2 ? 2260 : 1600) + 240 * (hash(i, 4) - 0.5), dir = polar(1, a), name = i % 4 < 2 ? "water" : "carbonDioxide", p = [dir[0] * r, dir[1] * r], to = [Q[0] + p[0] * K, Q[1] + p[1] * K], at = rise(top, s.hot, to);
    if (p[1] * K > (tall ? 36 : p[0] < 500 ? 9 : 99) || GAS.some((q) => Math.hypot(q[0] - to[0], q[1] - to[1]) < 20)) continue; // the words stand there, or a wax molecule does
    streak(g, look, at, dir, speed(1000, i % 4 < 2 ? 18 : 44) * 0.75 * s.fly * K, K); molecule(g, look, name, { at, k: K, turn: tumble(i, t, 2, 5) });
  }
  // the one we follow: 21 carbons long. Its middle two are the ones to count
  const atoms = [], bonds = [], put = (el, x, y, z = 0) => atoms.push({ el, p: [x, y, z] }) - 1, sw = s.swap, p = (a, b) => phase(sw, a, b), shake = phase(s.brk, 0, 0.16) * (1 - phase(s.brk, 0.4, 0.75)), wave = (j) => (17 * Math.sin(t * 1.5 + j * 0.8) + 52 * shake * Math.sin(t * 9 + j * 1.7)) * (1 - p(0, 0.3));
  const drop = phase(s.brk, 0.84, 1), slide = 640 * phase(s.brk, 0.14, 0.5) + 3000 * phase(s.fly, 0, 0.8), go = (d, k = 1) => [d[0] * 360 * s.fly * k, d[1] * 360 * s.fly * k], dL = [-0.92, -0.4], dR = [0.92, 0.4], dT = [0.42, -0.9], dB = [-0.42, 0.9], [fl, fr, ft, fb] = [dL, dR, dT, dB].map((d) => go(d));
  let last = -1; const row = {};
  for (let j = -10; j <= 11; j++) { if (j === 0 || j === 1 || s.fly > 0.999) continue; const x = 188 * j - 94 + (j < 0 ? -slide : slide), y = wave(j), i = put("C", x, y); row[j] = i; if (row[j - 1] != null) bonds.push([row[j - 1], i]); for (const v of [-1, 1]) bonds.push([i, put("H", x, y + v * 144)]); if (j === -10 || j === 11) bonds.push([i, put("H", x + Math.sign(j) * 144, y)]); }
  const cx = lerp(94, 470, p(0.12, 0.74)), C1 = put("C", -cx + fl[0], wave(0) + fl[1]), C2 = put("C", cx + fr[0], wave(1) + fr[1]);
  bonds.push([C1, C2]); if (row[-1] != null) bonds.push([row[-1], C1], [C2, row[2]]);
  // heat has already parted the chain. Then come two oxygens for each carbon, one pair from each side, and drop into the gaps
  const far = (a, b) => 1 - phase(s.oxy, a, b), side = (v, f, C, e) => { const X = v * lerp(lerp(345, 560, drop), 470, p(0.3, 0.8)) + v * 30000 * e, Y = v * (385 * (1 - drop) + 13000 * e), half = lerp(lerp(62, 208, p(0, 0.36)), 140, p(0.52, 0.88)), lean = 0.2 * v * p(0.4, 1); const o = [-1, 1].map((q) => put("O", X + q * half * Math.sin(lean) + f[0], q * half * Math.cos(lean) + f[1] + Y)); bonds.push([o[0], o[1]], [C, o[0]], [C, o[1]]); };
  side(-1, fl, C1, far(0.38, 0.84)); side(1, fr, C2, far(0.42, 0.88));
  // one more pair for the four hydrogens: one oxygen waits above, the other dives through the gap
  const e = far(0.46, 0.94), q = p(0.1, 0.78), m1 = put("O", lerp(-62, 0, p(0.1, 0.7)) + 6000 * e + ft[0], lerp(-440, -330, p(0.2, 0.8)) - 42000 * e + ft[1]), m2 = put("O", lerp(62, 0, q) + 6000 * e + fb[0], lerp(-440, 330, q) - 42000 * e + fb[1], 170 * Math.sin(Math.PI * q));
  bonds.push([m1, m2]);
  for (const v of [-1, 1]) for (const [w, o, f] of [[-1, m1, ft], [1, m2, fb]]) { const u = p(0.18, 0.84), h = put("H", v * lerp(94, 114, u) + v * 40 * Math.sin(Math.PI * u) * -0.4 + f[0], w * lerp(144, 242, u) + wave(v < 0 ? 0 : 1) + f[1]); bonds.push([v < 0 ? C1 : C2, h], [o, h]); }
  if (s.fly > 0.01) for (const [q0, d, m] of [[[-470, 0], dL, 44], [[470, 0], dR, 44], [[0, -330], dT, 18], [[0, 330], dB, 18]]) streak(g, look, M(roll(add(q0, d, 360 * s.fly))), roll(d), speed(1000, m) * 0.75 * s.fly * K, K);
  const at = rise(top, s.gas, Q);
  molecule(g, look, { atoms, bonds }, { at, k: K, turn: up });
  if (s.names > 0.01) { const near = !tall && M([470, 340])[0] - M([270, 375])[0] < 80 * g.px, o = { size: 15, color: look.ink, alpha: phase(s.names, 0.75, 1) }; for (const [text, p, q] of [["carbon dioxide", [-470, 340], [0, -640]], ["carbon dioxide", [470, 340], [0, 690]], ["water", [270, -345], [-330, 270]], ["water", near ? [0, 560] : [270, 375], [330, 270]]]) g.label(text, M(tall ? q : p), o); }
}
const CH = chain(5);
/** Where a molecule has been just now. Its length is its speed. */
function streak(g, look, at, d, L, k) { if (L < 3 * k) return; const n = [-d[1], d[0]], w = 74 * k, b = add(at, d, -L); g.poly([add(at, n, w), add(at, n, -w), b], { fill: g.linear(b, at, [[0, alpha(look.oxygen, 0)], [1, alpha(mix(look.oxygen, look.flame, 0.45), 0.75)]]) }); }

/** The whole candle at work: oxygen in at the sides, water and carbon dioxide out at the top. Three pairs of oxygen for every two of each, as in the wax. */
function stream(g, look, top, t, on) {
  if (on < 0.004) return; const k = 0.115, y0 = top[1] - 66;
  for (let i = 0; i < 12; i++) { const c = mod(t * 0.05 + (i + 0.5 * (i % 2) + 1.7 * hash(i, 12)) / 12, 1), v = i % 2 ? 1 : -1, d = 1 - c * on, y = v > 0 ? 40 * Math.min(1, d * 5) + 170 * Math.min(1, d * 1.7) * hash(i, 8) : 60 * Math.min(1, d * 5) + 560 * d * (0.3 - hash(i, 8)); molecule(g, look, "oxygen", { at: [v * 1050 * d, y0 + y + 6 * Math.sin(d * 9 + i)], k, mid: true, turn: tumble(i, t, 1.4, 60) }); }
  for (let i = 0; i < 16; i++) { const c = mod(t * 0.05 + (i + 0.5 * hash(i, 13)) / 16, 1), u = c * on; molecule(g, look, i % 2 ? "water" : "carbonDioxide", { at: [(hash(i, 9) - 0.5) * 420 * u + 22 * Math.sin(u * 9 + i), y0 - 1000 * u], k, turn: tumble(i, t, 1.6, 80) }); }
}

/** A thread of wax smoke from the wick, straight at first, then curling. A flame can run down it. */
function smoke(g, look, tip, t, on, high, ran, caught) {
  if (on < 0.01 || caught > 0.995) return;
  const x = (y) => (0.5 + y * 0.012) * Math.sin(y * 0.034 - t * 1.6) * Math.min(1, y / 60) * (1 + Math.max(0, y - 130) * 0.028) + 0.045 * y * wobble(t * 0.3 + y * 0.002, 9), H = 560 * on, from = ran > 0 ? high * ran + 620 * caught : 0;
  for (const [w, o, a] of [[1, 0, 0.3], [0.34, 1, 0.5], [0.2, -1, 0.62]]) { const n = 60, L = range(n, (i) => { const y = from + (H - from) * (i / (n - 1)); return [y, tip[0] + x(y) + o * (1.2 + y * 0.022) * Math.sin(y * 0.021 + o + t * 0.5), (2.4 + Math.max(0, y - 40) * 0.05) * w]; }); if (H - from > 4) g.poly([...L.map(([y, X, r]) => [X - r, tip[1] - y]), ...[...L].reverse().map(([y, X, r]) => [X + r, tip[1] - y])], { fill: g.linear([0, tip[1]], [0, tip[1] - 560], [[0, alpha(look.cream, a)], [0.4, alpha(look.cream, a * 0.6)], [1, alpha(look.cream, 0)]]) }); }
  if (ran > 0 && caught < 0.6) { const y = high * (1 - ran); flame(g, look, [tip[0] + x(y), tip[1] - y + 14], 62, { t: t * 1, glow: 1 }); }
}
/** A wooden match, burning, held from the right. */
function match(g, look, at, t) {
  const a = rad(16), end = add(at, polar(330, a)), mid = add(at, polar(58, a)), wood = mix(look.wood, look.wax, 0.62);
  flame(g, look, add(at, [6, 8]), 74, { t: t + 5, glow: 0.8, wide: 1.2 });
  g.line([at, end], { stroke: look.edge, thick: 12.5, cap: "butt" }).line([at, end], { stroke: g.linear(at, end, [[0, look.edge], [0.1, shade(look.wood, -0.6)], [0.17, wood], [1, shade(wood, -0.12)]]), thick: 10, cap: "butt" }).line([add(mid, [0, -3]), add(end, [0, -3])], { stroke: shade(wood, 0.5), thick: 2.2 });
  g.circle(add(at, [1, 0]), 8.4, { fill: mix(look.carbon, look.edge, 0.4), stroke: look.edge, width: 1.2 }).ellipse(add(at, [-2, -3]), 3, 2, { fill: look.flame, alpha: 0.8 });
}
