import { TAU, add, clamp, dist, hash, length, lerp, mod, part, perp, phase, polar, range, smooth, smoother, sub, unit } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { PUSH, VIEW, floor, hand, push, shaft, stand, wheel } from "./parts.mjs";

// A shaft under the ceiling turns a grindstone across the room. Page points are [right, down], the big wheel's center is 0,0, and everything turns clockwise.
const R1 = 200, R2 = R1 / 3, THIN = 6, WIDE = 44, DEEP = 60, STONE = 128, BENCH = 158, SPIN = 0.75;
const PULL = PUSH * 0.75, GRIP = 0.3;                       // the pull that reaches the stone, and how well leather grips iron
const HOME = [[498, 372], [205, 700]], LOOP = [0, 0];       // where the small wheel stands: on a wide screen, on a phone
const home = (tall) => HOME[+!!tall], PAGE = { room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1] }; // the drawing may use the whole page

/** One free piece of belt between two wheels: a parabola that leaves both rims without a kink. c is its weight over its pull: 0 is dead straight. */
function run(a, ra, b, rb, c) {
  let d0 = Math.atan2(b[1] - a[1], b[0] - a[0]), d1 = d0, p, q;
  for (let i = 0; i < 14; i++) {
    p = polar(ra, d0 - Math.PI / 2, a); q = polar(rb, d1 - Math.PI / 2, b);
    const s = Math.sign(q[0] - p[0]), m = (q[1] - p[1]) / (q[0] - p[0]), k = (c * (q[0] - p[0])) / 2;
    d0 = Math.atan2(s * (m + k), s); d1 = Math.atan2(s * (m - k), s);
  }
  return { a0: d0 - Math.PI / 2, a1: d1 - Math.PI / 2, pts: range(29, (i) => { const x = lerp(p[0], q[0], i / 28); return [x, lerp(p[1], q[1], i / 28) + (c / 2) * (x - p[0]) * (q[0] - x)]; }) };
}
/** The whole loop for a small wheel at S. even: 0 while it pulls (one side straight, one side slack), 1 when it only hangs. */
function shape(S, c, even) {
  const r1 = R1 + THIN / 2, r2 = R2 + THIN / 2, top = run([0, 0], r1, S, r2, c), low = run(S, r2, [0, 0], r1, c * lerp(0.12, 1, even));
  const on2 = [top.a1, low.a0 + (low.a0 < top.a1 ? TAU : 0)], on1 = [low.a1, top.a0 + (top.a0 < low.a1 ? TAU : 0)], bow = (o, r, [a, b]) => range(41, (i) => polar(r, lerp(a, b, i / 40), o));
  const pts = [...top.pts, ...bow(S, r2, on2).slice(1), ...low.pts.slice(1), ...bow([0, 0], r1, on1).slice(1)];
  return { top, low, on1, on2, pts, long: length(pts) };
}
const TIGHT = 0.00045, belts = new Map();
/** The belt never changes length, so moving the wheels together leaves some to hang. */
export function belt(S, tall) {
  const key = S.join() + tall; if (belts.has(key)) return belts.get(key);
  const L = (LOOP[+!!tall] ||= shape(home(tall), TIGHT, 0).long), loose = clamp((home(tall)[0] - S[0]) / 24);
  let lo = 0, hi = 0.03; for (let i = 0; i < 26; i++) { const m = (lo + hi) / 2; shape(S, m, loose).long < L ? (lo = m) : (hi = m); }
  const out = { ...shape(S, (lo + hi) / 2, loose), hold: 1 - loose, slip: smooth(part(loose, 0.2, 1)) }; if (belts.size > 300) belts.clear(); belts.set(key, out); return out;
}

const leather = (look) => mix(look.wood, look.skin, 0.6);
/** Belt as a strip of leather with a front edge. back: the parts whose inside faces you, painted before the wheels. */
function strap(w, look, b, S, travel, back, layer) {
  const { g } = w, color = leather(look), y0 = (DEEP - WIDE) / 2, y1 = y0 + WIDE, P3 = ([x, y], v) => w.p([x, v, -y]), pts = b.pts, n = pts.length - 1;
  const dir = range(n + 1, (i) => unit(sub(pts[Math.min(n, i + 1)], pts[Math.max(0, i - 1)]))), out = dir.map((d) => [d[1], -d[0]]); dir[0] = dir[n] = unit(sub(pts[1], pts[n - 1])); out[0] = out[n] = [dir[0][1], -dir[0][0]];
  const see = out.map((o) => w.faces([o[0], 0, -o[1]])), side = (i, k) => add(pts[i], out[i], (k * THIN) / 2);
  return w.paint([0, back ? 1 : 0, 0], () => {
    for (let i = 0; i < n; i++) {
      const front = see[i]; if (front === back) continue;
      const k = front ? 1 : -1, q = [P3(side(i, k), y0), P3(side(i + 1, k), y0), P3(side(i + 1, k), y1), P3(side(i, k), y1)], c = w.tone([k * out[i][0], 0, -k * out[i][1]], front ? color : shade(color, -0.2));
      g.poly(q, { fill: c, stroke: c, width: 0.8 });
    }
    const runs = []; for (let i = 0; i < n; i++) if (see[i] !== back) { if (runs.length && runs.at(-1).at(-1) === i) runs.at(-1).push(i + 1); else runs.push([i, i + 1]); }
    for (const r of runs) {
      const k = back ? -1 : 1, far = r.map((i) => P3(side(i, k), y1)), near = r.map((i) => P3(side(i, k), y0)), rim = [...r.map((i) => P3(side(i, 1), y0)), ...r.map((i) => P3(side(i, -1), y0)).reverse()];
      g.line(far, { stroke: look.edge, width: 1.2 }).poly(rim, { fill: shade(color, 0.16) }).line([rim.slice(0, r.length), rim.slice(r.length)], { stroke: look.edge, width: 1.1 });
      for (const v of [0.14, 0.86]) g.line(r.map((i) => P3(side(i, k), lerp(y0, y1, v))), { stroke: shade(color, back ? -0.45 : 0.45), width: 1, dash: [5, 4], alpha: 0.8 });
      if (near.length > 1) g.line(near, { stroke: look.edge, width: 1 });
    }
    // the joint, laced with cream cord, rides around with the belt
    const at = mod(travel, b.long); let l = 0; for (let i = 0; i < n; i++) { const d = dist(pts[i], pts[i + 1]); if (at < l + d) { if (see[i] !== back) { const k = back ? -0.5 : 0.5, o = add(pts[i], dir[i], at - l), e = (s, v) => P3(add(add(o, dir[i], s), out[i], k * THIN), v); g.line([e(0, y0), e(0, y1)], { stroke: look.edge, width: 1.4 }); g.line(range(5, (j) => { const v = y0 + 6 + j * 8; return [e(-8, v), e(8, v)]; }), { stroke: look.cream, thick: 3.4 }); } break; } l += d; }
  }, { layer });
}
/** The grindstone: a thick wheel of sandstone. */
function grind(w, look, S, angle, layer) {
  const at = [S[0], 104, -S[1]], c = mix(look.stone, look.cream, 0.18); w.cylinder({ at, axis: "y", r: STONE, h: 52, n: 100, color: c, layer });
  w.decal(at, [1, 0, 0], [0, 0, -1], () => { const { g } = w; g.circle([0, 0], STONE - 7, { stroke: shade(c, 0.5), width: 1 }); for (let i = 0; i < 90; i++) { const p = polar(STONE * 0.94 * Math.sqrt(hash(i, 3)), hash(i, 4) * TAU + angle); g.ellipse(p, 1 + 2.4 * hash(i, 5), 0.8 + 1.3 * hash(i, 6), { fill: shade(c, i % 3 ? -0.32 : 0.5), alpha: 0.6 }, hash(i, 7) * 3); } g.arc([0, 0], STONE * 0.72, angle, angle + 0.9, { stroke: shade(c, -0.3), width: 1.2, alpha: 0.7 }).circle([0, 0], 34, { fill: shade(look.steel, -0.1), stroke: look.edge, width: 1.1 }); }, { layer: layer + 0.01 });
}
/** The red band laid along a path in front of the wheels. */
function along(w, look, pts, from, to, width, layer, o = {}) {
  const n = 40, tip = Math.min(width * 0.34, (to - from) / 2), L = length(pts), at = (s) => { let l = clamp(s, 0, L), i = 1; while (i < pts.length - 1 && l > dist(pts[i - 1], pts[i])) { l -= dist(pts[i - 1], pts[i]); i++; } const d = unit(sub(pts[i], pts[i - 1])); return [add(pts[i - 1], d, l), perp(d)]; }, put = (s, v) => { const [p, q] = at(s); return add(p, q, v); };
  if (to - from < 1 || width < 0.6) return; const h = width / 2, shape = [...range(n + 1, (i) => put(lerp(from, to - tip, i / n), -h)), put(to, 0), ...range(n + 1, (i) => put(lerp(to - tip, from, i / n), h)), put(from + tip, 0)];
  w.decal([0, o.y ?? -4, 0], [1, 0, 0], [0, 0, -1], () => { const { g } = w; g.poly(shape, { fill: o.color ?? look.push, stroke: look.edge, width: 1.3, alpha: o.alpha }); if (o.part) g.with({ clip: shape }, () => g.poly([...range(n + 1, (i) => put(lerp(from, to, i / n), h + 1)), ...range(n + 1, (i) => put(lerp(to, from, i / n), h - o.part[1]))], { fill: look.push, stroke: look.edge, width: 1.1, alpha: o.alpha })); }, { layer });
}

export default {
  ask: "How can a smooth belt turn a wheel that has no teeth?",
  live: true, still: 1.7,
  opening: { near: 0, strip: 0, squeeze: 0, pulls: 0, work: 1 },
  frame: [-737, -337, 1516, 947], tall: [-205, -352, 640, 1385],
  title: { ...PAGE, frame: [-570, -330, 1440, 900], tall: [-223, -366, 703, 1521] },
  beats: [
    { say: "A shaft under the ceiling turns the big wheel, and the wheel pulls a loop of leather along.", at: "l", set: {}, ...PAGE, frame: [-530, -286, 900, 562], tall: [-200, -290, 400, 866] },
    { say: "Every part of the loop moves equally far. The same red strip goes a third of the way around the big wheel and all the way around the small one, so the grindstone turns three times as fast.", at: "r", set: { strip: 1, work: 0 }, ...PAGE, frame: [-245, -330, 1440, 900], tall: [-223, -366, 703, 1521] },
    { say: "Neither wheel has teeth. Let the belt hang loose, and it slides over the small wheel without turning it.", at: "r", set: { near: 34, work: 0 }, ...PAGE, frame: [130, 195, 758, 474], tall: [-10, 200, 355, 767] },
    { say: "Pull the loop tight, and it squeezes the rim.", size: "l", at: "r", set: { squeeze: 1, work: 0 }, ...PAGE, frame: [337, 201, 514, 321], tall: [90, 431, 236, 511] },
    { say: "Pressed that hard, the leather grips instead of sliding, and the rim has to move along with it. The side going back to the big wheel pulls harder than the other, and the difference turns the stone.", at: "l", set: { pulls: 1 }, ...PAGE, frame: [-422, -90, 1200, 750], tall: [-14, 200, 390, 844] },
  ],
  play: { say: "Slide the stone toward the big wheel,\na little at a time. Find the place where\nthe belt runs on but the stone stops.", at: "bl", set: { pulls: 1 }, ...PAGE, frame: [-440, -213, 1270, 794], tall: [-205, -352, 640, 1385] },
  handles: [{ key: "near", min: 0, max: 40, label: "How far the stone is moved toward the big wheel", from: 6, value: (s, env) => { const { slip } = belt(seat(s, env), env.tall); const cm = Math.round(s.near * 0.15); return `Moved ${cm} centimeter${cm === 1 ? "" : "s"}. ${slip < 0.02 ? "The belt is tight, and the stone turns with it" : slip < 0.98 ? "The belt slips, and the stone turns in jerks" : "The belt hangs loose, and the stone stands still"}`; }, at: (s, env) => grip(s.near, env), drag: (p, s, env) => (40 * (grip(0, env)[0] - p[0])) / (grip(0, env)[0] - grip(40, env)[0]) }],
  draw(g, s, env) {
    const { look, t, tall } = env, w = space(g, { ...VIEW }), S = seat(s, env), b = belt(S, tall), a = SPIN * t, travel = a * R1, Z = -S[1];
    // the shaft under the ceiling
    shaft(w, look, { at: [0, 40, 0], r: 24, length: 2600, layer: -12 });
    w.extrude({ at: [0, 150, 0], axis: "y", shape: [...range(17, (i) => polar(46, (Math.PI * i) / 16)), [-40, -120], [-70, -900], [70, -900], [40, -120]], h: 40, smooth: true, color: look.iron, layer: -11 });
    // the bench and the stone
    floor(w, look, { x: [home(tall)[0] - 150, home(tall)[0] + 2000], y: [-40, 210], z: Z - BENCH, layer: -10 });
    w.paint([S[0], 110, Z - BENCH], () => g.shadow(w.p([S[0], 110, Z - BENCH]), 140, 26, 0.4), { layer: -9.5 });
    // Three turns for one of the big wheel. As the grip goes, the stone turns in jerks, then rocks in one place, then stands still while the belt runs on.
    const spin = Math.atan2(lerp(Math.sin(3 * a), Math.sin(0.35), b.slip), lerp(Math.cos(3 * a), Math.cos(0.35), b.slip)); grind(w, look, S, spin, -8);
    stand(w, look, { at: [S[0], 72, Z], r: 17, h: BENCH, depth: 26, layer: -6 }); shaft(w, look, { at: [S[0], 50, Z], r: 13, length: 60, layer: -5 });
    strap(w, look, b, S, travel, true, -3);
    wheel(w, look, { at: [0, 0, 0], r: R1, angle: a, depth: DEEP, layer: 0 });
    wheel(w, look, { at: [S[0], 0, Z], r: R2, angle: spin, depth: DEEP, spokes: 3, thick: 17, bend: 0, rim: 10, bore: 13, layer: 1 });
    strap(w, look, b, S, travel, false, 2);
    if (s.strip > 0.01) {
      const L = TAU * R2, u = mod((a * R1) / L, 3), full = clamp(u) * smoother(s.strip), al = clamp(4 * s.strip) * (u > 2.7 ? 1 - (u - 2.7) / 0.3 : 1);
      along(w, look, range(91, (i) => polar(R1, -2.5 + (i / 90) * TAU)), 0, L * full, PULL, 4, { alpha: al });
      along(w, look, range(91, (i) => polar(R2, -2.5 + (i / 90) * TAU * 1.01, S)), 0, L * full, PULL, 4, { alpha: al });
      along(w, look, b.low.pts, 100, 100 + L * full, PULL, 4, { alpha: al });
    }
    const wrap = b.on2[1] - b.on2[0], extra = PULL * b.hold, T2 = extra / (Math.exp(GRIP * wrap) - 1), T1 = T2 + extra; // a slack belt pulls less, so it grips less
    // every short piece of the belt presses inward with its pull times the angle it covers
    if (s.squeeze > 0.01) range(7, (i) => { const q = lerp(b.on2[0], b.on2[1], (i + 0.5) / 7), k = part(s.squeeze, 0.05 * i, 0.7 + 0.05 * i), far = 70 * (1 - smoother(k)); along(w, look, [polar(R2 + 36 + far, q, S), polar(R2 + 7.4 + far, q, S)], 0, 28.6, (smoother(k) * ((T1 + T2) / 2) * wrap) / 7, 4, { y: (DEEP - WIDE) / 2 }); });
    if (s.pulls > 0.01) {
      const pale = mix(look.push, look.cream, 0.62), up = [...b.top.pts].reverse(), o = { alpha: clamp(3 * s.pulls) }, run = (from) => smoother(part(s.pulls, from, from + 0.7));
      along(w, look, up, 46, 46 + 224 * run(0), T2, 4, { ...o, color: pale }); along(w, look, b.low.pts, 46, 46 + 224 * run(0.1), T1, 4, { ...o, color: pale, part: [T2, extra] });
      along(w, look, range(41, (i) => polar(R2, 0.3 + (i / 40) * 2.2, S)), 0, R2 * 2.2 * run(0.3), extra, 4, o);
    }
    w.done();
    if (s.work > 0.51) work(g, look, w, S, t, smoother(part(s.work, 0.5, 1)), b.slip, tall ? -1.2 : -0.8);
  },
  notes: {
    answer: "By grip. The belt is a loop pulled tight, so it presses hard on the rim of each wheel, and pressed surfaces resist sliding. When the big wheel turns, one side of the belt pulls harder than the other. That difference drags the rim of the small wheel around.",
    meet: [
      ["Old factories", "One engine turned a long shaft under the ceiling. A belt ran down from it to every machine in the room."],
      ["Cars", "A ribbed rubber belt at the front of the engine turns the alternator, which charges the battery."],
      ["Washing machines", "In many of them a small wheel on the motor drives a big wheel on the drum, so a fast motor turns heavy laundry slowly."],
      ["Threshing machines", "Farmers drove them from a steam tractor with a long belt, often crossed into a figure eight. A crossed belt turns the second wheel the opposite way."],
    ],
    number: ["3×", "The big wheel here is three times as wide as the small one. For each turn it makes, the small wheel makes three, with a third of the turning force."],
    wrong: ["A belt must never slip.", "Slipping can be a safety catch. If a machine jams, the belt slides over the wheel, and nothing else has to break."],
    about: { name: "Belt (mechanical)", wiki: "https://en.wikipedia.org/wiki/Belt_(mechanical)" }, see: ["wheels/derailleur", "mechanics/capstan", "mechanics/gear-ratio"],
  },
};
const null_ = { look: { ink: "#000", edge: "#000" } }, seat = (s, env) => { const h = home(env.tall); return [h[0] - s.near, h[1]]; };
const grip = (near, env) => { const S = seat({ near }, env); return space(null_, VIEW).p([S[0], -14, -S[1]]); };
/** A chisel held to the stone, and the sparks it throws while the stone turns. up: which way the arm leaves, and it goes and comes along that line. */
function work(g, look, w, S, t, show, slip, up) {
  const a = -1.25, y = 128, off = (1 - show) * 1100, tip = polar(STONE + 1, a, S), tan = [-Math.sin(a), Math.cos(a)], rad = [Math.cos(a), Math.sin(a)], ax = unit(add(tan, rad, 0.5)), n = perp(ax);
  const at = (p) => w.p([p[0], y, -p[1]]), q = (d, v) => add(at(add(add(tip, ax, d), n, v)), [Math.cos(up), Math.sin(up)], off), fly = part(show, 0.9, 1) * (1 - part(slip, 0.15, 0.5));
  if (fly > 0) range(46, (i) => { const life = 0.55 + 0.35 * hash(i, 1), u = mod(t / life + hash(i, 2), 1), v = 420 + 330 * hash(i, 3), d = unit(add(tan, rad, 0.05 + 0.5 * (hash(i, 4) - 0.3))), f = (k) => { const s = Math.max(0, k) * life; return at([tip[0] + d[0] * v * s, tip[1] + d[1] * v * s + 420 * s * s]); }; g.line([f(u - 0.09), f(u)], { stroke: look.edge, thick: 4.6 * (1 - u * 0.6), alpha: fly * (1 - u) }).line([f(u - 0.09), f(u)], { stroke: look.cream, thick: 2.8 * (1 - u * 0.6), alpha: fly * clamp(2 - 2 * u) }); });
  g.poly([q(0, 1), q(16, -7), q(98, -7), q(98, 7), q(4, 7)], { fill: look.steel, stroke: look.edge, width: 1.3 });
  g.poly([q(98, -8), q(112, -11), q(222, -13), q(234, 0), q(222, 13), q(112, 11), q(98, 8)], { fill: look.wood, stroke: look.edge, width: 1.3 });
  hand(g, look, { at: q(62, 0), pose: "pinch", rot: up - Math.atan2(0.31, 0.95), sleeve: 2200 });
}
