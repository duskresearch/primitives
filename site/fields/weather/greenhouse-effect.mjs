// Sunlight comes in along a straight line. Heat has to find its way out through the gas: every leg here is traced to the next molecule it really meets.
import { TAU, clamp, hash, lerp, mod, phase, polar, rad, range, spread } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { house, land, onLand, person, thermometer, tree, warm } from "./parts.mjs";

// ---- How warm the ground gets. Sunlight kept, spread over the globe, against heat leaving (Stefan and Boltzmann), with gray air above the ground
const BARE = ((1361 * 0.7) / 4 / 5.670374e-8) ** 0.25, THICK = ((288.15 / BARE) ** 4 - 1) / 0.75; // THICK is set so that today's gases give 15 degrees
const warmth = (n) => BARE * (1 + 0.75 * THICK * n) ** 0.25 - 273.15;

// ---- The gases: 24 molecules stand for today's air, 36 for half as much again
const WIDE = 236, TOP = -432, RHO = 15, NOW = 24, TRACK = -318;
const HOMES = (() => { const list = [[-186, -206], [-140, -172]]; while (list.length < 36) { const i = list.length; let best, far = -1; for (let c = 0; c < 40; c++) { const p = [lerp(-222, 222, hash(i * 50 + c, 3)), lerp(-410, -92, hash(i * 50 + c, 4) ** 0.92)]; if (Math.abs(p[1] - TRACK) < 30) continue; const d = Math.min(...list.map((q) => Math.hypot(p[0] - q[0], p[1] - q[1]))); if (d > far) { far = d; best = p; } } list.push(best); } return list; })();
const kindOf = (i) => (i === 0 || (i > 1 && hash(i, 8) < 0.42) ? "carbon" : "water"), leadAt = (n) => [lerp(226, -206, clamp(n / 1.5)), TRACK];
/** The way out for one packet of heat: up from the ground, on to the first molecule in its way, then off in a new direction, until it leaves at the top. */
function trace(x0, seed, gas) {
  let p = [x0, 0], at = -1, a = -Math.PI / 2 + 0.75 * spread(seed, 40); const way = [{ p, at: -1 }];
  for (let k = 1; k < 60; k++) {
    const d = [Math.cos(a), Math.sin(a)]; let near = Infinity, hit = -1;
    gas.forEach((m, j) => { if (j === at) return; const v = [m[0] - p[0], m[1] - p[1]], s = v[0] * d[0] + v[1] * d[1]; if (s > 4 && s < near && Math.abs(v[0] * d[1] - v[1] * d[0]) < RHO) { near = s; hit = j; } });
    const wall = d[0] > 0 ? (WIDE - p[0]) / d[0] : d[0] < 0 ? (-WIDE - p[0]) / d[0] : Infinity, floor = d[1] > 0 ? -p[1] / d[1] : Infinity, out = d[1] < 0 ? (TOP - 90 - p[1]) / d[1] : Infinity, s = Math.min(near, wall, floor, out);
    if (s === near) { p = gas[hit]; at = hit; a = hash(seed * 61 + k, 41) * TAU; way.push({ p, at }); continue; }
    p = [p[0] + d[0] * s, p[1] + d[1] * s]; at = -1; way.push({ p, at: -1, ground: s === floor }); if (s === out) break;
    a = s === wall ? Math.PI - a : -Math.PI / 2 + 0.8 * spread(seed * 61 + k, 42);
  }
  let L = 0; way.forEach((w, i) => { if (i) L += Math.hypot(w.p[0] - way[i - 1].p[0], w.p[1] - way[i - 1].p[1]); w.s = L; }); return way;
}
const LONG = 40, SHORT = 2; // the wave of heat is 20 times as long as the wave of sunlight, here as in life
/** A point on a path, moved sideways by the wave. The wave dies down at the corners. */
function onWay(way, s) { let i = 1; while (i < way.length - 1 && way[i].s < s) i++; const a = way[i - 1], b = way[i], L = b.s - a.s || 1, q = clamp((s - a.s) / L), d = [(b.p[0] - a.p[0]) / L, (b.p[1] - a.p[1]) / L], y = 3.6 * Math.sin((TAU * s) / LONG) * clamp(Math.min(s - a.s, b.s - s) / 16); return [a.p[0] + d[0] * L * q - d[1] * y, a.p[1] + d[1] * L * q + d[0] * y]; }
const HOT = (look) => warm(look), rope = (g, look, pts, w = 3.4, a = 1) => { if (pts.length > 1) g.with({ alpha: a }, () => g.line(pts, { stroke: shade(HOT(look), -0.55), thick: w + 2.2 * g.px, cap: "round" }).line(pts, { stroke: HOT(look), thick: w, cap: "round" }).line(pts.map(([x, y]) => [x - w * 0.14, y - w * 0.14]), { stroke: shade(HOT(look), 0.5), thick: w * 0.26, cap: "round", alpha: 0.8 })); };
/** One packet of heat: a wave that swells in the middle and thins out at both ends. */
const packet = (g, look, pts, w, a = 1) => { const n = pts.length - 1; if (n < 3 || a <= 0) return; const N = pts.map((_, k) => { const p = pts[Math.max(0, k - 1)], q = pts[Math.min(n, k + 1)], L = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; return [(p[1] - q[1]) / L, (q[0] - p[0]) / L]; }), side = (e) => pts.map((p, k) => { const r = (w / 2) * (0.05 + 0.95 * Math.sin((Math.PI * k) / n) ** 0.65) * e; return [p[0] + N[k][0] * r, p[1] + N[k][1] * r]; });
  g.with({ alpha: a }, () => g.poly([...side(1), ...side(-1).reverse()], { fill: HOT(look), stroke: shade(HOT(look), -0.55), width: 1.1, join: "round" }).line(side(-0.24).slice(Math.ceil(n * 0.14), Math.floor(n * 0.86) + 1), { stroke: shade(HOT(look), 0.5), thick: w * 0.2, cap: "round", alpha: 0.75 })); };
const HERO = trace(-60, 3347, HOMES.slice(0, NOW));

/** An atom. turn is how far its molecule is turned, so the light stays at the upper left. */
function ball(g, look, p, r, c, turn = 0) { const lx = -0.34 * Math.cos(turn) - 0.4 * Math.sin(turn), ly = 0.34 * Math.sin(turn) - 0.4 * Math.cos(turn); g.circle(p, r, { fill: g.radial(p, r * 1.1, [[0, shade(c, 0.6)], [0.5, c], [1, shade(c, -0.42)]], [p[0] + r * lx, p[1] + r * ly]), stroke: look.edge, width: 1.3 }); }
/** Carbon dioxide, three atoms in a row that can bend, or water, bent already. hot 0-1 is the heat it holds. */
function gasAt(g, look, at, i, t, hot) {
  const turn = hash(i, 9) * TAU + 0.12 * Math.sin(t * 0.7 + i), b = Math.sin(t * 17 + i) * (0.6 + 4.6 * hot) * (hot > 0 ? 1 : 0.4); if (hot > 0.02) g.glow(at, 34, HOT(look), 0.75 * hot);
  g.with({ at, rot: turn }, () => { if (kindOf(i) === "carbon") { ball(g, look, [-11.5, b], 6.6, look.sea, turn); ball(g, look, [11.5, b], 6.6, look.sea, turn); ball(g, look, [0, -b * 0.75], 7.2, look.storm, turn); } else { const h = rad(52.2) + b * 0.03; ball(g, look, [Math.sin(h) * 9.4, Math.cos(h) * 9.4 - 2], 4.7, look.cloud, turn); ball(g, look, [-Math.sin(h) * 9.4, Math.cos(h) * 9.4 - 2], 4.7, look.cloud, turn); ball(g, look, [0, -2], 7.6, look.sea, turn); } });
}
/** A ray of sunlight, straight from the top to the ground. Its waves are too short to see from far away. */
function ray(g, look, x, t, k, y1 = 0) {
  const lean = 0.2, y0 = TOP - 560, end = lerp(y0, y1, k), v = g.env.view, a = Math.max(y0, v[1] - 6), b = Math.min(end, v[3]); if (b - a < 1) return; const fine = SHORT / g.px > 7, step = fine ? 0.2 : b - a, n = Math.min(1400, Math.max(1, Math.round((b - a) / step)));
  const pts = range(n + 1, (i) => { const y = lerp(a, b, i / n); return [x + (y - y1) * lean + (fine ? 0.55 * Math.sin((TAU * (y - t * 3)) / SHORT) : 0), y]; }), w = fine ? 0.5 : 2.3;
  g.line(pts, { stroke: mix(look.soil, look.sun, 0.25), thick: w + (fine ? 1.4 : 2) * g.px }).line(pts, { stroke: shade(look.sun, 0.28), thick: w });
  if (!fine) for (let j = 0; j < 8; j++) { const q = mod(t * 0.15 + j / 8 + hash(Math.round(x), 5), 1), p = lerp(y0, y1, q), e = Math.min(end, p + 26); if (e > p) g.line([[x + (p - y1) * lean, p], [x + (e - y1) * lean, e]], { stroke: shade(look.cloud, 0.8), thick: 1.5, cap: "round" }); }
  if (k > 0.98) g.glow([x, y1], 15, shade(look.sun, 0.4), 0.8);
}
const DEPTH = 40, RAYS = [[-118, -12], [-46, -6], [30, -14], [142, -5], [208, -12]];
const PAIRS = range(110, (i) => [lerp(-232, 236, hash(i, 51)), lerp(-430, -52, hash(i, 52) ** 0.75), hash(i, 53) * TAU]).filter(([x, y]) => Math.hypot(x - HOMES[0][0], y - HOMES[0][1]) > 27 && Math.hypot(x - 232, y + 62) > 10);
const M0 = HOMES[0];

export default {
  ask: "Sunlight gets in through the air with little trouble. Why does heat take so long to get out?",
  live: true, still: 2.5,
  opening: { n: 1, T: 15, auto: 0, sunny: 1, run: 0, swarm: 0, rise: 0, catch: 0, lead: 0 },
  frame: [-215, -400, 430, 440], tall: [-190, -420, 380, 460],
  title: { set: { run: 1 }, at: "l", frame: [-222, -452, 444, 490], tall: [-112, -440, 312, 462], room: [0.52, 0, 1.03, 1.02] },
  beats: [
    { say: "Most sunlight comes straight down through clear air. It lands on the ground and warms it.", at: "r", set: {}, frame: [-52, -214, 290, 262], tall: [-10, -364, 226, 412] },
    { say: "Warm ground gives off heat as light you cannot see, called infrared. Its waves are about 20 times as long as the waves of sunlight.", at: "tr", set: { rise: 1 }, frame: [182, -60, 112, 70], tall: [166, -80, 72, 92] },
    { say: "Most of the air is nitrogen and oxygen, the small pale pairs. If it were all like that, the heat would fly straight out to space. The ground would average −18 °C (0 °F).", at: "l", set: { n: 0, T: BARE - 273.15, swarm: 1 }, frame: [-215, -400, 430, 440], tall: [-196, -418, 310, 440] },
    { say: "Air also holds a little water vapor and carbon dioxide. Heat sets these molecules shaking. They knock it on to their neighbors, and soon the warm air sends it off again, in any direction.", at: "l", set: { T: BARE - 273.15, catch: 1 }, frame: [M0[0] - 32, M0[1] - 28, 78, 56], tall: [M0[0] - 25, M0[1] - 33, 52, 63] },
    { say: "Heat finds its way out by a long and crooked path.", size: "l", at: "r", set: { T: BARE - 273.15, run: 1 }, frame: [-215, -446, 430, 484], tall: [-112, -440, 312, 462] },
    { say: "Part of that heat lands back on the ground. So the ground is warmed twice, by the Sun and by the air, until it gives off enough for as much heat to leave as arrives. That is at about 15 °C (59 °F).", at: "l", set: { T: warmth(1), swarm: 1 }, frame: [-228, -234, 296, 272], tall: [-222, -322, 224, 372] },
  ],
  play: { say: "Push the molecule right to take gas out of the air, or pull it left to add more. Find the point where the snow comes. (All the gases change at once here, so the change is far stronger than in life.)", at: "l", set: { rise: 0, run: 0, catch: 0, auto: 1, swarm: 1, lead: 1 }, frame: [-218, -402, 452, 444], tall: [-216, -606, 438, 680] },
  handles: [{ key: "n", min: 0, max: 1.5, label: "Amount of water vapor and carbon dioxide, compared with today", from: 7, value: (s) => { const T = Math.round(warmth(s.n) + 0.1); return `${Math.round(s.n * 100)} percent of today's gases, and the ground is at ${T < 0 ? "minus " : ""}${Math.abs(T)} degrees Celsius`; }, at: (s) => leadAt(s.n) }],
  draw(g, s, env) {
    const { look, t, view } = env, T = lerp(s.T, warmth(s.n), s.auto), snow = clamp((9 - T) / 24), hot = HOT(look);
    // ---- the air: darker and more crowded low down
    g.flood(g.linear([0, TOP], [0, 0], [[0, look.ground], [0.55, mix(look.ground, look.cloud, 0.16)], [1, mix(look.ground, look.cloud, 0.42)]]));
    const pale = mix(look.ground, look.storm, 0.42); PAIRS.forEach(([x, y, a], i) => { if (x < view[0] - 5 || x > view[2] + 5 || y < view[1] - 5 || y > view[3] + 5) return; const r = a + 0.3 * Math.sin(t * 0.5 + i), c = [x + 2 * Math.sin(t * 0.4 + i * 2), y + 2 * Math.cos(t * 0.33 + i)], d = [Math.cos(r) * 1.5, Math.sin(r) * 1.5]; for (const e of [-1, 1]) g.circle([c[0] + d[0] * e, c[1] + d[1] * e], 2.1, { fill: shade(pale, e < 0 ? 0.25 : 0.12), stroke: shade(pale, -0.35), width: 0.8 }); });
    // ---- the country, and its snow
    land(g, look, { x0: -900, x1: 900, depth: DEPTH, cut: env.tall ? 420 : 150, patch: 78, seed: 4, dry: 0.1 });
    if (snow > 0) { const white = shade(look.cloud, 0.45); g.with({ clip: [[-900, 1.6], [900, 1.6], [900 + DEPTH * 0.7, -DEPTH], [-900 + DEPTH * 0.7, -DEPTH]] }, () => range(5, (z) => range(44, (i) => { const n = i + z * 60, k = phase(snow, 0.5 * hash(n, 61), 0.45 + 0.5 * hash(n, 61)), p = onLand(-790 + i * 36 + z * 11, 1 - z * 0.25, { depth: DEPTH }); if (k > 0.01) g.ellipse(p, 40 * k, 9.5 * k, { fill: white }).line([[p[0] - 13 * k, p[1] + 3 * k], [p[0] + 15 * k, p[1] + 3.6 * k]], { stroke: mix(look.cold, look.cloud, 0.55), width: 1, alpha: 0.55 * k }); }))); }
    const cold = (c) => mix(c, shade(look.cloud, 0.4), clamp(snow * 1.3)), stand = (x, z) => onLand(x, z, { depth: DEPTH });
    for (const [x, z, h, kind] of [[-262, 0.85, 24, "pine"], [-246, 0.72, 29, "pine"], [34, 0.86, 34, "pine"], [52, 0.72, 44, "pine"], [300, 0.85, 28, "pine"], [-330, 0.8, 27, "pine"], [322, 0.75, 24, "pine"], [-392, 0.85, 22, "pine"], [410, 0.8, 30, "pine"], [-450, 0.75, 29, "pine"], [-466, 0.85, 22, "pine"]]) { const p = stand(x, z); tree(g, look, { at: p, h, kind, seed: Math.abs(x) }); if (snow > 0.05) for (let k = 0; k < 3; k++) { const y = p[1] - h * (0.42 + 0.23 * k), w = h * (0.17 - 0.045 * k) * clamp(snow * 1.6 - k * 0.15); if (w > 0.3) g.poly([[p[0] - w, y + w * 0.5], [p[0], y - w * 1.3], [p[0] + w * 0.7, y + w * 0.25], [p[0] + w * 0.2, y + w * 0.1], [p[0] - w * 0.2, y + w * 0.55]], { fill: shade(look.cloud, 0.5), stroke: look.edge, width: 0.8 }); } }
    house(g, look, { at: stand(98, 0.42), w: 50, roof: cold(mix(look.soil, look.storm, 0.35)) }); person(g, look, { at: stand(250, 0.24), h: 27, coat: look.sun });
    if (s.sunny > 0) RAYS.forEach(([x, y], i) => ray(g, look, x, t, s.sunny, y));
    g.poly([[-900, 0], [900, 0], [900, 7], [-900, 7]], { fill: g.linear([0, 0], [0, 7], [[0, alpha(hot, 0.75 * clamp((T + 19) / 45))], [1, alpha(hot, 0)]]) });
    // ---- which molecules are here
    const have = (i) => phase(clamp(s.n * NOW - i, 0, 1), 0, 1), gas = HOMES.map(([x, y], i) => [x + 560 * (1 - have(i)) + (i === 3 ? 95 * phase(s.rise, 0.3, 1) : 0), y]), here = gas.filter((_, i) => s.n * NOW > i + 0.7), lead = leadAt(s.n), L = [lerp(330, lead[0], phase(s.lead, 0, 1)), lead[1]]; if (s.lead > 0.9) here.push(L);
    const glow = new Map(), lit = (p, k) => { const key = p[0].toFixed(1) + p[1].toFixed(1); glow.set(key, Math.max(glow.get(key) ?? 0, k)); };
    // ---- heat on its way: every packet leaves the ground at an even pace, so the longer the way, the more of them are in the air
    if (s.swarm > 0.01) { const LIFE = 1700; for (let i = 0; i < 46; i++) {
      const way = trace(lerp(-WIDE + 8, WIDE - 8, mod(i * 0.618, 1)), i + 3, here), end = way.at(-1).s, q = mod(t * 0.055 + hash(i, 77), 1) * LIFE; if (q > end + 40) continue;
      const a = Math.max(0, q - 44), b = Math.min(q, end); if (b - a < 1) continue; for (const w of way) if (w.at >= 0 && q >= w.s && q < w.s + 60) lit(w.p, 1 - (q - w.s) / 60);
      const cut = way.filter((w) => w.s > a && w.s < b).map((w) => w.s), S = [...range(19, (k) => lerp(a, b, k / 18)), ...cut].sort((x, y) => x - y); packet(g, look, S.map((v) => onWay(way, v)), 4, phase(s.swarm, 0.6 + 0.2 * hash(i, 71), 0.8 + 0.2 * hash(i, 71)));
    } }
    // ---- one long wave after another leaving the ground, close up
    if (s.rise > 0.01) for (const [x, o] of [[176, 0.42], [225, 0.2], [176, 0.92], [225, 0.7], [128, 0.1], [84, 0.6]]) { const q = mod(t * 0.11 + o, 1) * 330, a = Math.max(0, q - 150) , b = q * phase(s.rise, 0, 0.8); if (b - a > 1) packet(g, look, range(150, (k) => { const y = lerp(a, b, k / 149); return [x + 5.4 * Math.sin((TAU * (y - q)) / LONG) * phase(y, 0, 34), -DEPTH * 0.12 - y]; }), 3); }
    // ---- the whole way out for one packet
    if (s.run > 0.002) {
      const end = HERO.at(-1).s, q = end * clamp(s.run), cut = HERO.filter((w) => w.s < q).map((w) => w.s), S = [...range(Math.ceil(q / 3.4) + 1, (k) => Math.min(q, k * 3.4)), ...cut].sort((a, b) => a - b); rope(g, look, S.map((v) => onWay(HERO, v)), 4.2);
      for (let i = 1; i < HERO.length; i++) { const a = HERO[i - 1], b = HERO[i], l = b.s - a.s, m = a.s + l * 0.55; if (m > q || l < 40) continue; const d = [(b.p[0] - a.p[0]) / l, (b.p[1] - a.p[1]) / l], c = onWay(HERO, m), z = 6.4; g.poly([[c[0] + d[0] * z * 1.5, c[1] + d[1] * z * 1.5], [c[0] - d[0] * z * 0.6 - d[1] * z, c[1] - d[1] * z * 0.6 + d[0] * z], [c[0] - d[0] * z * 0.6 + d[1] * z, c[1] - d[1] * z * 0.6 - d[0] * z]], { fill: hot, stroke: shade(hot, -0.55), width: 1.2, join: "round" }); }
      const run = mod(t * 0.09 + 0.36, 1) * end, dot = Math.min(run, q); g.glow(onWay(HERO, dot), 17, shade(look.sun, 0.5), 0.9 * clamp((q - run) / 30 + 0.2)); for (const w of HERO) if (w.at >= 0 && w.s < q) lit(w.p, 0.35 + 0.65 * clamp(1 - Math.abs(run - w.s - 25) / 45));
    }
    // ---- the close-up: heat comes in from below, shakes the molecule, and leaves some other way
    if (s.catch > 0.01) {
      const k = t / 4.6, turn = Math.floor(k), u = k - turn, outs = [-28, 152, -118, 64, -160], a = rad(outs[mod(turn, 5)]), b = rad(118), wave = (dir, q, far) => { const p = range(80, (i) => { const r = lerp(Math.max(7, q - 105), Math.max(7, q), i / 79); return polar(r, dir, [M0[0] - Math.sin(dir) * 4.6 * Math.sin((TAU * (r - q)) / LONG) * clamp((r - 7) / 12), M0[1] + Math.cos(dir) * 4.6 * Math.sin((TAU * (r - q)) / LONG) * clamp((r - 7) / 12)]); }); if (q > 8 && Math.max(7, q - 105) < far) packet(g, look, p, 3.4, s.catch); };
      const inn = lerp(80, -105, clamp(u / 0.5)); if (inn > -98) { const p = range(80, (i) => { const r = lerp(Math.max(7, inn), Math.max(7, inn + 105), i / 79), y = 4.6 * Math.sin((TAU * (r - inn)) / LONG) * clamp((r - 7) / 12); return polar(r, b, [M0[0] - Math.sin(b) * y, M0[1] + Math.cos(b) * y]); }); packet(g, look, p, 3.4, s.catch); }
      wave(a, lerp(0, 230, clamp((u - 0.5) / 0.5)), 110); lit(gas[0], s.catch * clamp((u - 0.18) / 0.14) * clamp((0.8 - u) / 0.22));
    }
    gas.forEach((p, i) => { if (p[0] < view[2] + 30 && have(i) > 0.001) gasAt(g, look, p, i, t, glow.get(p[0].toFixed(1) + p[1].toFixed(1)) ?? 0); });
    if (s.lead > 0.001) gasAt(g, look, L, 0, t, glow.get(L[0].toFixed(1) + L[1].toFixed(1)) ?? 0);
    thermometer(g, look, { at: [-166, -6], h: 128, T, stake: 30 });
  },
  notes: {
    answer: "Sunlight passes through clear air mostly untouched and warms the ground. The ground sends that energy back as infrared, and molecules of water vapor and carbon dioxide absorb it. The air they warm sends it out again in every direction, partly back down, so the ground has to get warmer before as much heat leaves as arrives. This is the greenhouse effect.",
    meet: [
      ["Cloudy nights", "A clear, dry night turns cold quickly. Under clouds it stays milder, because water droplets also absorb the ground's heat and send some of it back."],
      ["The desert", "Dry air holds little water vapor, so heat leaves easily. A desert that is baking at three in the afternoon can be close to freezing before dawn."],
      ["Venus", "Its thick air is almost all carbon dioxide. The ground there is about 465 °C (870 °F), hotter than on Mercury, which is far closer to the Sun."],
      ["Our own smoke", "Burning coal, oil and gas, and clearing forests, has raised the carbon dioxide in the air by about half since 1750. The ground and the sea are still warming toward a new balance."],
    ],
    number: ["33 °C", "How much warmer the ground is, on average, than it would be if the air held no greenhouse gases. That is 59 °F."],
    wrong: ["The gases work like a glass roof that holds warm air in.", "A garden greenhouse mostly works by stopping warm air from blowing away. In the sky nothing is shut in. The gases absorb heat and send part of it back down."],
    about: { name: "Greenhouse effect", wiki: "https://en.wikipedia.org/wiki/Greenhouse_effect" }, see: ["weather/blue-sky", "color/glowing-heat", "chemistry/covalent-bond", "astronomy/seasons"],
  },
};
