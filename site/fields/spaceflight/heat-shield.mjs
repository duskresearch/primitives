// A ship coming home, cut in half, in a stream of air. Everything stands in the ship's own frame: x across, y ahead, the middle of its front at [0, 0].
// The front is a paraboloid L units deep. Its nose radius sets how far ahead the shock stands (standoff grows with radius, after Billig)
// and how hot the skin gets (heating falls with the square root of the radius, after Sutton and Graves). 1 unit is 10 cm.
import { add, clamp, hash, lerp, noise2, part, phase, range, rad, smooth, spread, through, turn, upto } from "../../engine/math.mjs";
import { alpha, mix, ramp, shade } from "../../engine/color.mjs";
import { CAP, capsule, craft, earth, reentry, stars, trail } from "./parts.mjs";

const RB = 29, S0 = -5.3, WIDE = 5.3, SHARP = 98, LANE = 3.6, GAP = 8;
const front = (x, L) => S0 + L * (1 - (x / RB) ** 2), radius = (L) => (RB * RB) / (2 * L);
/** Skin temperature in degrees Celsius: heating at 6.7 km a second in air of 0.0002 kg per cubic meter, all of it glowed away again. */
const nose = (L) => { const R = 1 / (1 / radius(L) + 1 / (5 * RB)) / 10, q = 1.7415e-4 * Math.sqrt(2e-4 / R) * 6700 ** 3; return (q / (0.85 * 5.67e-8)) ** 0.25; };
const skin = (x, L) => nose(L) * (1 / Math.hypot(1, (2 * L * x) / (RB * RB))) ** 0.3 - 273;
const word = (n) => String(Math.round(n / 10) * 10).replace(/(\d)(\d{3})$/, "$1,$2");

const memo = new Map();
/** The squeezed layer between the front and the shock, as a row of stations [on the ship, on the shock], and the way each lane of air takes through it. */
function flow(L) {
  const key = L.toFixed(2); if (memo.has(key)) return memo.get(key); if (memo.size > 6) memo.clear();
  const Rn = radius(L), off = (0.143 * Rn) / (1 + Rn / (3 * RB)), Rc = 1 / (1 / (1.28 * Rn) + 1 / (5 * RB)), top = S0 + L + off, shock = (x) => top - (x * x) / (2 * Rc), X0 = Math.sqrt(2 * Rc * (L + off)), hot = (x) => (Rc * Rc) / (Rc * Rc + x * x);
  const st = [...range(27, (i) => { const u = (i / 26) ** 1.25, b = RB * u, x = X0 * u; return { b: [b, front(b, L)], s: [x, shock(x)], d: 0 }; }), ...range(26, (j) => { const d = 1.5 * (j + 1) + 0.42 * (j + 1) ** 2, y = S0 - d; return { b: [RB * (1 - 0.3 * smooth(d / 150)), y], s: [Math.sqrt(2 * Rc * (top - y)), y], d }; })];
  const lane = (x0) => { // points along one lane, with the time each is reached. Outside the shock the air does one unit of length in one unit of time
    const y0 = shock(x0), pts = [{ p: [x0, y0 + 400], t: 0, h: 0 }, { p: [x0, y0], t: 400, h: 0 }], T = hot(x0); let a = [x0, y0], t = 400;
    for (const q of st) { if (q.s[0] <= x0) continue; const p = [lerp(q.b[0], q.s[0], x0 / q.s[0]), lerp(q.b[1], q.s[1], x0 / q.s[0])], h = Math.hypot(q.s[0] - q.b[0], q.s[1] - q.b[1]), v = lerp(clamp(q.s[0] / (6 * h), 0.09, 0.8), 0.9, smooth(q.d / 70)); t += Math.hypot(p[0] - a[0], p[1] - a[1]) / v; pts.push({ p, t, h: T * (1 - smooth(q.d / 170)) }); a = p; }
    return pts;
  };
  const out = { st, off, top, hot, lanes: range(46, (i) => lane((i + 0.5) * LANE)) }; memo.set(key, out); return out;
}
const fireRamp = (look, k) => ramp([look.char, shade(look.flame, -0.25), look.flame, look.fire, mix(look.fire, look.hull, 0.6)], clamp(k));
const rotOf = (s, env) => (env?.tall ? s.trot : s.rot);
const toPage = (s, env, p) => turn(p, rad(rotOf(s, env)), [0, 0]);

export default {
  ask: "Why does a ship come home from space with its widest, flattest side in front?",
  live: true, still: 2.3,
  opening: { rot: 42, trot: 24, pitch: 12, L: WIDE, cut: 0, air: 0.35, blaze: 0.66, sheath: 0, paths: 0, sky: 0, burnt: 0.35, temp: 0, quiet: 0 },
  frame: [-66, -66, 132, 100], tall: [-52, -84, 104, 150],
  title: { set: {}, frame: [-52, -58, 104, 86], tall: [-44, -92, 88, 138], room: [0.3, 0, 1, 1], at: "bl" },
  beats: [
    { say: "The ship meets the air at 28,000 kilometers (17,500 miles) an hour. The air in front has no time to get out of the way.", at: "bl", set: { rot: 90, trot: 0, pitch: 0, air: 1, blaze: 0.35, sheath: 0.7 }, frame: [-150, -72, 270, 130], tall: [-78, -84, 156, 230] },
    { say: "It piles up, and gets about as hot as the surface of the Sun.", size: "l", at: "r", set: { rot: 90, trot: 0, pitch: 0, air: 1, blaze: 0.2, sheath: 1 }, frame: [-23, -34, 70, 68], tall: [-34, -46, 68, 80] },
    { say: "The crew rides about a meter behind it, backs to the fire.", at: "r", set: { rot: 90, trot: 0, pitch: 0, air: 1, blaze: 0.12, sheath: 1, cut: 1 }, frame: [-15, -30, 60, 58], tall: [-31, -44, 62, 62] },
    { say: "Follow the orange lines. Most of the hot air turns aside before it reaches the ship, slides out around the edge and takes its heat with it.", at: "l", set: { rot: 90, trot: 0, pitch: 0, air: 0.5, blaze: 0.08, sheath: 0.8, cut: 1, paths: 1, quiet: 1 }, frame: [-11, -46, 46, 42], tall: [-1, -30, 44, 52] },
    { say: "A sharp nose slips through more easily, but no cushion of air builds up ahead of it. The hot air runs right along the skin, and the tip glows white.", at: "r", set: { rot: 90, trot: 0, pitch: 0, air: 0.9, blaze: 0, sheath: 1, cut: 1, L: SHARP, temp: 1 }, frame: [-112, -40, 160, 80], tall: [-40, -46, 80, 160] },
    { say: "A little heat still crosses the gap, and the wide front is made to burn slowly. It turns to char and gas, and the gas pushes the hot air back.", at: "r", set: { rot: 90, trot: 0, pitch: 0, air: 0, blaze: 0, sheath: 1, cut: 1 }, frame: [-1, 3.9, 6.5, 6], tall: [4.3, -4.4, 5.6, 7.4] },
    { say: "Minutes later nearly all of that speed has turned to heat, strung out across the sky. The wide front holds a cushion of air ahead of it, and most of the heat never touches the ship.", at: "l", set: { rot: 71, trot: 71, pitch: 10, air: 0, blaze: 0.4, sheath: 0, burnt: 0.8, sky: 1 }, frame: [-120, -250, 620, 390], tall: [-120, -400, 420, 640] },
  ],
  play: { say: "Steel melts at about 1,500 °C (2,700 °F). Find how far the nose can stick out before a steel tip would melt.", at: "bl", set: { rot: 90, trot: 0, pitch: 0, air: 0.9, blaze: 0, sheath: 1, cut: 1, L: 34, temp: 1, sky: 0, burnt: 0.35, paths: 0 }, frame: [-112, -40, 164, 80], tall: [-42, -46, 84, 158] },
  handles: [{ key: "L", min: WIDE, max: SHARP, label: "How far the nose sticks out", from: 8, value: (s) => `The tip is at ${word(skin(0, s.L))} degrees Celsius${skin(0, s.L) > 1500 ? ", hot enough to melt steel" : ", and a steel tip would hold"}`, at: (s, env) => toPage(s, env, [0, S0 + s.L]) }],
  thumb: 0, strip: [0, 3, 5, 7],
  draw(g, s, env) {
    const { look, t = 0, view } = env, size = Math.max(view[2] - view[0], view[3] - view[1]); s = { ...s, L: lerp(WIDE, s.L, phase(size, 42, 130)), blaze: s.blaze * phase(size, 48, 80) }; // the nose is flat again before the camera reaches it
    const rot = rotOf(s, env), A = { rot, pitch: s.pitch, yaw: 18 }, F = flow(s.L), wide = view[2] - view[0], close = 1 - (env.tall ? phase(size, 14.8, 19) : phase(view[3] - view[1], 8.8, 11.9)), t2 = t * 26, tag = s.temp > 0.55 && toPage(s, env, env.tall ? [19, S0 + s.L * 0.92 + 9] : [-17, S0 + s.L + 4 + 14 * (1 - phase(s.L, 5, 32))]);
    g.flood(look.ground); stars(g, look, { alpha: Math.max(1 - s.air * 1.2 - close, 0) * (s.sky > 0 ? 1 : 0.8), n: 150, t });
    if (s.sky > 0.01 && wide > 170) { // the Earth far below, and the heat left hanging in the air
      earth(g, look, { c: [330, 2790], r: 2620, over: [-20, -60], sun: [-0.5, 0.25, -0.35], alpha: clamp(s.sky * 2) * phase(wide, 170, 250), air: 1 });
      const way = upto(range(60, (i) => { const u = i / 59, x = 1500 * u; return [x, 2790 - Math.sqrt((2809.4 + 0.22 * x) ** 2 - (x - 330) ** 2)]; }), s.sky), seen = phase(wide, 170, 250);
      for (const [k, c, a] of [[62, look.flame, 0.05], [40, look.flame, 0.08], [25, look.flame, 0.14], [15, mix(look.flame, look.fire, 0.5), 0.24], [8, look.fire, 0.5], [3.4, mix(look.fire, look.hull, 0.6), 0.9]]) if (way.length > 2) { // one ribbon for each coat of light, widening and fading as it cools
        const n = way.length - 1, e = way.map((p, i) => { const u = i / 59, q = way[Math.min(n, i + 1)], b = way[Math.max(0, i - 1)], d = Math.hypot(q[0] - b[0], q[1] - b[1]) || 1, h = 0.5 * k * (0.55 + 2.2 * u) * (0.8 + 0.4 * noise2(u * 9, k, 3)); return [[-(q[1] - b[1]) / d * h, ((q[0] - b[0]) / d) * h], p]; });
        g.poly([...e.map(([v, p]) => add(p, v)), ...e.map(([v, p]) => add(p, v, -1)).reverse()], { fill: g.linear(way[0], way[n], range(9, (j) => [j / 8, alpha(c, seen * a * Math.max(0, 1 - (1.1 * j * n) / 472) ** (k < 10 ? 4 : 1) * s.sky)])), blend: "screen" });
      }
    }
    if (s.blaze > 0.01) reentry(g, look, { rot, r: RB, heat: s.blaze, t, part: "back", len: 260 });
    g.with({ rot: rad(rot) }, () => { sheath(g, look, F, s); if (s.air > 0.01) grains(g, look, F, s, env, t2, rot, tag); });
    const edge = lerp(-40, 40, s.cut), half = (a, b) => [[a, -90], [b, -90], [b, 140], [a, 140]].map((p) => turn(p, rad(rot), [0, 0]));
    const whole = () => craft(g, A, (w) => capsule(w, look, { burnt: s.burnt })); if (s.cut < 0.005) whole(); else if (s.cut < 0.995) g.with({ clip: half(edge, 90) }, whole);
    if (s.cut > 0.005) g.with({ clip: half(-90, edge) }, () => g.with({ rot: rad(rot) }, () => { inside(g, look, s, t); if (close > 0.01) ember(g, look, s, close, t); }));
    if (s.blaze > 0.2) reentry(g, look, { rot, r: RB, heat: (s.blaze - 0.2) * 1.25, t, part: "front", len: 260 });
    if (s.paths > 0.01) g.with({ rot: rad(rot), scale: [env.tall ? 1 : -1, 1] }, () => { for (const [i, k] of [2, 4, 6, 8].entries()) { const q = F.lanes[k].filter((p) => p.t >= 400 - 26).map((p) => p.p), all = [[q[0][0], q[0][1] + 70], q[0], ...through(q.slice(1), 5)], u = smooth(part(s.paths, i * 0.12, 0.55 + i * 0.12)), way = upto(all, Math.max(u, 0.001)); if (u > 0.005) trail(g, look, way, { thick: 0.6, tail: 0.85, color: look.flame, glow: 0 }); if (u > 0.02) g.circle(way.at(-1), 0.75, { fill: look.fire, stroke: look.edge, width: 1 }); } });
    if (s.quiet > 0.01 && !env.tall) { const [x0, , x1] = view, W = x1 - x0, clear = alpha(look.ground, 0); g.flood(g.linear([x0 + W * 0.3, 0], [x0 + W * 0.43, 0], [[0, look.ground], [0.35, alpha(look.ground, 0.85)], [1, clear]]), { alpha: s.quiet }); }
    if (s.temp > 0.01 && !env.thumb) { g.label(`${word(skin(0, s.L))} °C`, tag, { size: env.tall ? 21 : 32, serif: true, color: look.fire, alpha: phase(s.temp, 0.55, 1) }); }
  },
  notes: {
    answer: "A wide, flat front traps air ahead of the ship. That air is squeezed until it glows, but it forms a cushion that keeps the hottest layer away from the surface, and most of its heat flows off around the edge. A sharp nose has no cushion. The hot air runs along its skin and heats it far more.",
    meet: [
      ["Shooting stars", "Most are grains no bigger than a pea. They hit the air even faster than the ship does, and the heat burns them up some 80 to 100 kilometers (50 to 60 miles) above you."],
      ["The first warheads", "In the early 1950s engineers drew missiles with needle noses. Harvey Allen at NACA, the agency that became NASA, showed that a blunt one would stay far cooler, and the idea was kept secret for years."],
      ["A bicycle pump", "Pump hard and the end gets warm. Most of that heat comes from squeezing the air, as it does in front of the ship, only far more gently."],
      ["Apollo", "The crews came back from the Moon lying on their backs, feet up, with the heat shield behind them. It was at most about 7 centimeters (under 3 inches) thick."],
    ],
    number: ["7 ×", "The energy of motion in a ship at orbital speed, compared with the energy in its own weight of TNT. Nearly all of it has to end up in the air."],
    wrong: ["Rubbing against the air makes the ship hot.", "Rubbing plays a small part here. Most of the heat comes from air being squeezed in front of the ship, faster than it can move away."],
    about: { name: "Atmospheric entry", wiki: "https://en.wikipedia.org/wiki/Atmospheric_entry" }, see: ["spaceflight/parachute", "spaceflight/orbit", "motion/terminal-velocity"],
  },
};
/** The glowing layer itself, brightest where the shock stands square to the stream. */
function sheath(g, look, F, s) {
  if (s.sheath < 0.01) return; const a = s.sheath, tip = [0, F.top - F.off / 2], n = 26, X0 = F.st[n].s[0], white = mix(look.fire, look.hull, 0.6), col = (T, k) => alpha(fireRamp(look, 0.28 + 0.42 * T), clamp(a * k * lerp(0.3, 0.95, T)));
  g.glow(tip, 14 + F.off * 5, look.flame, 0.5 * a).glow(tip, 7 + F.off * 2, look.fire, 0.55 * a);
  const nose = F.st.slice(0, n + 1), all = (f, L) => [...[...L].reverse().map((q) => [-f(q)[0], f(q)[1]]), ...L.map(f)], across = range(17, (i) => { const u = i / 16, x = (u * 2 - 1) * X0; return [u, col(F.hot(x), 1)]; });
  g.poly([...all((q) => q.s, nose), ...all((q) => q.b, nose).reverse()], { fill: g.linear([-X0, 0], [X0, 0], across) });
  const back = F.st.slice(n), y0 = back[0].s[1], T = F.hot(X0), down = g.linear([0, y0], [0, y0 - 130], range(9, (i) => { const u = i / 8; return [u, col(T * (1 - 0.5 * u), (1 - u) ** 1.6)]; }));
  for (const m of [1, -1]) g.poly([...back.map((q) => [q.s[0] * m, q.s[1]]), ...[...back].reverse().map((q) => [q.b[0] * m, q.b[1]])], { fill: down });
  g.line(all((q) => q.s, nose), { stroke: g.linear([-X0, 0], [X0, 0], range(9, (i) => { const u = i / 8; return [u, alpha(mix(look.fire, white, F.hot((u * 2 - 1) * X0)), a)]; })), thick: 0.45 });
}
/** Grains of air at equal times along every lane, so they crowd where the air is squeezed. Lines are as long as the air is fast. */
function grains(g, look, F, s, env, t, rot, tag) {
  const { view, px } = env, c = turn([(view[0] + view[2]) / 2, (view[1] + view[3]) / 2], -rad(rot), [0, 0]), R = Math.hypot(view[2] - view[0], view[3] - view[1]) / 2 + 6, bins = range(9, () => []), ctx = g.ctx;
  F.lanes.forEach((L, i) => { if (L[0].p[0] - Math.abs(c[0]) > R) return; for (const m of [1, -1]) {
    const end = L.at(-1).t; let k = 1; for (let u = ((t + hash(i * 2 + (m > 0), 7) * GAP) % GAP) + 400 - Math.min(R * 2 + 20, 392); u < end; u += GAP) {
      while (L[k].t < u) k++; const a = L[k - 1], b = L[k], f = (u - a.t) / (b.t - a.t), p = [lerp(a.p[0], b.p[0], f) * m, lerp(a.p[1], b.p[1], f)]; if (Math.hypot(p[0] - c[0], p[1] - c[1]) > R) continue; if (tag) { const q = turn(p, rad(rot), [0, 0]); if (Math.hypot((q[0] - tag[0]) / 62, (q[1] - tag[1]) / 24) < 1.25 * px * 1.15) continue; }
      const v = Math.hypot(b.p[0] - a.p[0], b.p[1] - a.p[1]) / (b.t - a.t || 1), len = 4.2 * v, n = Math.hypot(b.p[0] - a.p[0], b.p[1] - a.p[1]) || 1, h = lerp(a.h, b.h, k > 1 ? f : 0), out = S0 - p[1];
      const fade = 1 - smooth((out - 40) / 100); if (fade < 0.03) continue; bins[h < 0.02 ? 0 : 1 + Math.min(3, Math.floor(h * 4)) + (fade < 0.6 ? 4 : 0)].push([p[0], p[1], p[0] - ((b.p[0] - a.p[0]) * m * len) / n, p[1] - ((b.p[1] - a.p[1]) * len) / n]);
    } } });
  ctx.save(); ctx.lineCap = "round";
  bins.forEach((L, j) => { if (!L.length) return; const T = j === 0 ? -1 : ((j - 1) % 4) / 3, dim = j > 4 ? 0.4 : 1; ctx.strokeStyle = T < 0 ? look.air : mix(fireRamp(look, 0.6 + 0.4 * T), shade(look.hull, 0.6), 0.45); ctx.globalAlpha = s.air * dim * (T < 0 ? 0.62 : 0.95); ctx.lineWidth = clamp(T < 0 ? 0.42 : 0.62, 1.1 * px, 6 * px); ctx.beginPath(); for (const [a, b, c2, d] of L) { ctx.moveTo(a, b); ctx.lineTo(c2, d); } ctx.stroke(); });
  ctx.restore();
}
/** The ship cut down the middle: shield, tanks, cabin and two of the crew on their backs. */
function inside(g, look, s, t) {
  const both = (q) => [...q, ...q.map(([x, y]) => [-x, y]).reverse()], wall = both(CAP.slice(4).map(([r, z]) => [r, -z])), hull = look.flame, base = range(41, (i) => -RB + (i / 40) * 2 * RB);
  g.poly(wall, { fill: g.linear([-RB, 0], [RB, 0], [[0, shade(hull, -0.3)], [0.4, hull], [1, shade(hull, 0.12)]]), stroke: look.edge, width: 1.4 });
  const cabin = both([[25.4, -12.6], [11.6, -35], [7.4, -35], [7.4, -40.4]]);
  g.poly(both([[27, -8], [25.7, -11.4]]), { fill: shade(look.char, -0.45), stroke: look.edge, width: 1 });
  g.poly(cabin, { fill: g.radial([0, -27], 32, [[0, mix(look.sea, look.air, 0.22)], [0.5, mix(look.sea, look.char, 0.45)], [1, mix(look.char, look.ground, 0.35)]]), stroke: look.edge, width: 1.1 });
  g.line([[-9, -40], [9, -40]], { stroke: look.steel, thick: 1.6 });
  for (const x of [-22, -13, -4, 4, 13, 22]) g.circle([x, -9.7], 1.5, { fill: g.radial([x, -9.7], 1.8, [[0, shade(look.foil, 0.35)], [1, shade(look.foil, -0.35)]]), stroke: look.edge, width: 0.9 });
  g.line([[-25.6, -12.1], [25.6, -12.1]], { stroke: look.edge, thick: 1.5 }).line([[-25.4, -12.1], [25.4, -12.1]], { stroke: look.steel, thick: 0.9 });
  // the panel the crew looks up at, two windows and the packed parachutes beside the tunnel
  for (const m of [-1, 1]) { g.poly([[13.9 * m, -29.6], [10 * m, -36.2], [8 * m, -36.2], [8 * m, -31]], { fill: look.hull, stroke: look.edge, width: 0.9 }); g.line([[[12.2 * m, -30.4], [9 * m, -36]], [[10.2 * m, -30.8], [8 * m, -34.6]]], { stroke: look.flame, thick: 0.7 }); g.line([[23.9 * m, -18], [21 * m, -23]], { stroke: look.edge, thick: 2.4 }).line([[23.8 * m, -18.2], [21.1 * m, -22.8]], { stroke: look.air, thick: 1.5 }); }
  g.line([[0, -34.6], [0, -27]], { stroke: look.edge, thick: 1.3 }).line([[0, -34.6], [0, -27]], { stroke: look.steel, thick: 0.8 }); g.poly([[-11, -28.4], [11, -28.4], [9.6, -25.9], [-9.6, -25.9]], { fill: look.char, stroke: look.edge, width: 1 });
  for (let i = 0; i < 8; i++) g.rect(-8.9 + i * 2.3, -27.6, 1.6, 1.1, { fill: i % 3 === 1 ? look.fire : look.air, alpha: 0.75 + 0.2 * Math.sin(t * 1.3 + i * 2) });
  person(g, look, -21.4, -13.4); person(g, look, 1.6, -13.4);
  // the front: a wide shield, or whatever nose has been pulled out of it
  g.poly([[-27, -7.6], [27, -7.6], ...[...base].reverse().filter((x) => Math.abs(x) < 27).map((x) => [x, front(x, WIDE) - 2.6])], { fill: shade(look.steel, -0.45), stroke: look.edge, width: 0.9 });
  const face = base.map((x) => [x, front(x, s.L)]), back = [...base].reverse().map((x) => [x, front(x, WIDE) - 3 * (1 - 0.3 * (x / RB) ** 6)]), T = base.map((x) => (skin(x, s.L) - 500) / 1500);
  g.poly([...face, [RB, -6.5], ...back.slice(1, -1), [-RB, -6.5]], { fill: g.linear([-RB, 0], [RB, 0], [[0, shade(look.char, 0.1)], [1, shade(look.char, -0.25)]]), stroke: look.edge, width: 1.4 });
  g.with({ clip: [...face, ...back] }, () => { g.hatch([...face, ...back], { gap: 1.5, slope: 1, stroke: shade(look.char, 0.35), width: 0.7, alpha: 0.35 }); const k = clamp((skin(0, s.L) - 1330) / 600); g.glow([0, S0 + s.L], 8 + 22 * k, look.flame, 0.95 * k).glow([0, S0 + s.L], 3 + 9 * k, look.fire, k); });
  for (let i = 0; i < 40; i++) { const c = fireRamp(look, (T[i] + T[i + 1]) / 2 + 0.05), q = [face[i], face[i + 1]].map(([x, y]) => [x, y - 0.35]); g.line(q, { stroke: c, thick: 1, cap: "round" }); }
}
/** One of the crew, on a seat, in profile. x is the back of the helmet, y the seat. */
function person(g, look, x, y) {
  const q = (u, v) => [x + u, y - v], limb = (pts, thick, c) => g.line(pts, { stroke: look.edge, thick: thick + 0.45, cap: "round", join: "round" }).line(pts, { stroke: c, thick, cap: "round", join: "round" }), suit = look.hull, dim = shade(suit, -0.22);
  limb([q(-0.6, -0.1), q(10.4, -0.1), q(12, 4.1), q(17, 3.6)], 0.9, look.steel);
  limb([q(9.6, 2), q(12.3, 6.8), q(17, 5.9)], 2.1, dim); limb([q(16.8, 5.6), q(17.2, 8)], 1.5, look.char);
  limb([q(4.6, 2.1), q(9.6, 2)], 3.5, suit); g.line([q(8.4, 0.5), q(8.4, 3.6)], { stroke: look.flame, thick: 0.6 });
  limb([q(9.4, 2.2), q(12, 7.4), q(16.6, 6.7)], 2.1, suit); limb([q(16.5, 6.4), q(17, 8.8)], 1.5, look.char);
  limb([q(4.8, 3), q(7.6, 5), q(10.6, 5.4)], 1.4, suit); g.circle(q(10.9, 5.5), 0.75, { fill: look.char, stroke: look.edge, width: 0.8 });
  g.circle(q(1.9, 2.3), 2.3, { fill: g.radial(q(1.9, 2.6), 2.8, [[0, shade(suit, 0.1)], [1, shade(suit, -0.2)]]), stroke: look.edge, width: 1.1 }); g.poly(range(9, (i) => { const a = rad(-138 + i * 12); return q(1.9 + 2.05 * Math.cos(a), 2.3 - 2.05 * Math.sin(a)); }), { fill: look.foil, stroke: look.edge, width: 0.8 });
}
/** The outer few centimeters of the shield while it works: glowing char, a zone turning to gas, and fresh material in its honeycomb, on a steel skin. */
function ember(g, look, s, k, t) {
  const top = (x) => front(x, s.L), rough = (x) => top(x) - 0.1 + 0.13 * noise2(x * 2.6, 1, 5) + 0.05 * noise2(x * 10, 4, 9), xs = range(411, (i) => -0.9 + i * 0.04), cell = 0.5, raw = mix(look.foil, look.hull, 0.3), y0 = top(6.6), band = (a, b, o) => g.poly([...xs.map((x) => [x, a(x)]), ...[...xs].reverse().map((x) => [x, b(x)])], o), deepen = (a, b, stops) => g.linear([0, y0 + a], [0, y0 + b], stops);
  const burn = (x) => top(x) - 1.05 - 0.16 * noise2(x * 1.2, 8, 3), fresh = (x) => top(x) - 1.7, end = (x) => top(x) - 3, white = mix(look.fire, look.hull, 0.6);
  g.with({ alpha: k }, () => {
    // hot air outside, and the thinner, cooler skirt of gas that holds it off
    band((x) => top(x) + 9, (x) => top(x) - 0.3, { fill: deepen(4.4, -0.1, [[0, mix(look.flame, look.fire, 0.55)], [0.28, white], [0.5, look.fire], [0.68, mix(look.flame, look.fire, 0.35)], [0.84, shade(look.flame, -0.3)], [1, shade(look.flame, -0.55)]]) });
    band(end, (x) => end(x) - 14, { fill: mix(look.char, look.ground, 0.5) }); band(end, (x) => end(x) - 0.42, { fill: deepen(-3, -3.42, [[0, shade(look.steel, 0.25)], [0.3, look.steel], [1, shade(look.steel, -0.4)]]) }); band((x) => end(x) - 1.5, (x) => end(x) - 1.75, { fill: shade(look.steel, -0.15) });
    g.line(range(22, (i) => { const x = 1.5 + i * 0.72, z = i % 2 ? 0.42 : 1.5; return [x, end(x) - z]; }), { stroke: shade(look.steel, -0.3), thick: 0.09, join: "round" });
    band(end, fresh, { fill: deepen(-3, -1.7, [[0, shade(raw, 0.08)], [0.75, raw], [1, shade(mix(raw, look.flame, 0.3), -0.18)]]) }); band(fresh, burn, { fill: deepen(-1.75, -1.05, [[0, shade(mix(raw, look.flame, 0.3), -0.18)], [0.6, shade(mix(look.char, look.flame, 0.3), -0.5)], [1, shade(look.char, -0.5)]]) });
    band(burn, rough, { fill: deepen(-1.05, 0, [[0, shade(look.char, -0.55)], [0.45, mix(shade(look.char, -0.5), look.flame, 0.2)], [0.78, shade(look.flame, -0.15)], [1, look.fire]]) });
    for (let i = 0; i < 330; i++) { const x = 1.5 + 13 * hash(i, 31), d = 1.62 + 1.32 * hash(i, 32), r = 0.022 + 0.034 * hash(i, 33); g.circle([x, top(x) - d], r, { fill: shade(raw, d < 1.8 ? -0.5 : hash(i, 34) > 0.45 ? 0.35 : -0.28), stroke: shade(raw, -0.4), width: 0.5 }); }
    for (let i = 0; i < 27; i++) { // the honeycomb the filling sits in, whole at the back and burning away at the front
      const x = 1.55 + i * cell; g.line([[x, end(x)], [x, burn(x)]], { stroke: shade(raw, -0.6), thick: 0.055 }).line([[x + 0.03, end(x)], [x + 0.03, fresh(x)]], { stroke: shade(raw, 0.4), thick: 0.018 }).line([[x, burn(x)], [x, rough(x) - 0.02]], { stroke: shade(look.char, -0.7), thick: 0.07 });
      for (const m of [0, 1]) { const c = x + cell * (0.3 + 0.4 * m) + spread(i * 2 + m, 42) * 0.05, d = 0.5 + 0.45 * hash(i * 2 + m, 43), q = range(6, (j) => [c + spread(i * 12 + m * 6 + j, 44) * 0.07 * (1 - j / 6), rough(c) - d * (1 - j / 5)]); g.line(q, { stroke: shade(look.char, -0.75), width: 2.2, join: "round" }).line(q.slice(2), { stroke: look.fire, width: 1, join: "round" }); }
      g.circle([x + cell / 2, burn(x) - 0.22 - 0.2 * hash(i, 45)], 0.05 + 0.03 * hash(i, 46), { fill: shade(look.char, -0.6), stroke: shade(raw, -0.2), width: 0.7 });
    }
    g.line(xs.map((x) => [x, rough(x)]), { stroke: white, thick: 0.045, join: "round" });
    // gas leaves through the cracks and is bent over by the stream
    for (let i = 0; i < 84; i++) { const x = 0.4 + i * 0.165, h = 0.5 + 0.75 * hash(i, 51), L = 1.5 + 1.5 * hash(i, 53), way = range(20, (j) => { const u = j / 19; return [x + L * u ** 1.9 + 0.03 * Math.sin(u * 8 - t * 3 + i), lerp(rough(x), top(x + L * u ** 1.9), Math.min(1, u * 2)) + h * (1 - (1 - u) ** 2.4) + 0.04 * Math.sin(u * 5 + i * 1.7 + t * 1.2) * u]; }); g.line(way, { stroke: g.linear(way[0], way[19], [[0, alpha(look.hull, 0.75)], [0.4, alpha(mix(look.char, look.flame, 0.25), 0.55)], [1, alpha(look.char, 0)]]), thick: 0.03 + 0.03 * hash(i, 54), cap: "round", join: "round" }); if (i % 2) { const u = (t * 0.35 + hash(i, 52)) % 1, p = way[Math.floor(u * 19)]; g.circle(p, 0.035, { fill: look.hull, alpha: Math.sin(Math.PI * u) }); } }
    for (let i = 0; i < 100; i++) { const lane = 1.5 + 2.6 * hash(i, 61), u = (hash(i, 62) + t * (0.05 + 0.05 * lane)) % 1, x = lerp(0.5, 15, u), y = top(x) + lane; g.line([[x, y], [x + 0.2 + 0.2 * lane, y - 0.02 * lane]], { stroke: shade(look.hull, 0.6), thick: 0.05, alpha: 0.9 * Math.sin(Math.PI * u), cap: "round" }); }
  });
}
