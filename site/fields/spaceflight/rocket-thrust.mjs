import { TAU, add, clamp, dot, easeOut, hash, hit, lerp, mirror, mod, part, phase, rad, range, smooth, spread } from "../../engine/math.mjs";
import { BELL, alpha, craft, earth, engineCut, mix, onPage, plume, puff, rocket, shade, stars } from "./parts.mjs";

// One engine cut in half. x is across and z is up from the mouth of the bell, in units of 10 centimeters. The page is ten times that.
const S = 10, THROAT = 26, HOLE = 3.6, Z = (x, z) => [x * S, -z * S];

// ---- The gas in the chamber: particles that really bounce off the real wall. Each path is worked out once, then played forward and back.
const WALL = BELL.filter(([, z]) => z >= THROAT - 0.01), ROOM = [...WALL, ...[...WALL].reverse().map(([r, z]) => [-r, z])], LAST = 9;
const PATHS = range(84, (i) => {
  let p = [spread(i, 1) * 6, 32 + hash(i, 2) * 7], a = hash(i, 3) * TAU, d = [Math.cos(a), Math.sin(a)], t = 0; const v = 13 + 12 * hash(i, 4), out = [{ t, p }];
  while (t < LAST) {
    let best = null; ROOM.forEach((q, j) => { const h = hit(p, d, q, ROOM[(j + 1) % ROOM.length]); if (h && (!best || h.t < best.t)) best = h; });
    if (!best) { d = [-d[0], -d[1]]; if (!hit(p, d, [-30, 36], [30, 36.1]) && out.length > 60) break; best = { t: 0.01, p: add(p, d, 0.01), n: null }; }
    t += best.t / v; p = best.p; out.push({ t, p, wall: !!best.n }); if (best.n) { d = mirror(d, best.n); p = add(p, d, 1e-3); } if (out.length > 400) break;
  }
  return out;
});

// ---- Pushes on the wall. All the same length, because the gas presses equally hard everywhere. Each one in the middle of the top has a partner on the gate.
const turnAt = (x) => { const a = Math.acos(1 - (Math.abs(x) - HOLE) / 4), n = [5 * Math.cos(a), -4 * Math.sin(a)], l = Math.hypot(...n); return { p: [x, THROAT + 5 * Math.sin(a)], n: [(Math.sign(x) * n[0]) / l, n[1] / l] }; };
const PUSHES = [...[-6.3, -4.2, -2.1, 0, 2.1, 4.2, 6.3].map((x) => ({ p: [x, 40], n: [0, 1], top: true })), ...[-1, 1].flatMap((k) => [36.2, 34].map((z) => ({ p: [k * 7.6, z], n: [k, 0] }))), ...[-6.3, -5, 5, 6.3].map(turnAt), ...[-2.1, 0, 2.1].map((x) => ({ p: [x, THROAT + 0.9], n: [0, -1], gate: true }))];
// Thrust with and without the bell, over (pressure x size of the hole). From the standard nozzle equations for this bell, 13 times wider in area than its throat.
const BARE = 1.242, BELLED = 1.774, AIR = 0.085; // AIR: the share of its push in space that an engine with this bell loses at sea level (Falcon 9's first stage: 7,607 of 8,227 kilonewtons, the Saturn V's a little more)

const bellAt = (d) => { const u = clamp(d / THROAT); return HOLE + 9.4 * (1.62 * u - 0.62 * u * u) - 0.25 + Math.max(0, d - THROAT) * 0.16; };
/** The gas below the throat: a wide spray, or a straight column when the bell is on. */
function jet(g, look, o, bell, t, a) {
  if (o * a < 0.01) return;
  const L = lerp(30, 118, bell) * easeOut(o), W = (d) => lerp(HOLE * o, lerp(HOLE + 1.75 * d, bellAt(d), bell), smooth(d / 5)), white = mix(look.fire, "#fffaf0", 0.6);
  g.with({ blend: "screen", alpha: a * lerp(0.45, 1, o) }, () => {
    for (let j = 0; j < 16; j++) {
      const k = 1 - j * 0.058, l = L * (1 - j * 0.035), ds = range(30, (i) => (i / 29) ** 1.5 * l), c = mix(look.flame, look.fire, Math.min(1, 0.15 + j * 0.09)), b = lerp(0.6, 1, bell);
      g.poly([...ds.map((d) => Z(-W(d) * k, THROAT - d)), ...ds.reverse().map((d) => Z(W(d) * k, THROAT - d))], { fill: g.linear(Z(0, THROAT), Z(0, THROAT - l), [[0, alpha(white, 0.36)], [0.12, alpha(mix(c, white, 0.3), 0.17 * b)], [0.4, alpha(c, 0.105 * b)], [1, alpha(look.flame, 0)]]) });
    }
    for (let i = 0; i < 120; i++) { // the gas itself, faster and faster as it falls
      const f = spread(i, 11) * 0.95, u = (hash(i, 12) + t * (0.75 + 0.3 * hash(i, 13))) % 1, d = L * u ** 1.5, e = Math.min(L, d + 0.5 + L * 0.055 * u);
      g.line([Z(f * W(d), THROAT - d), Z(f * W(e), THROAT - e)], { stroke: white, thick: 2.6, cap: "round", alpha: Math.min(1, u * 9) * (1 - u) ** 0.7 * 0.9 });
    }
  });
}
function chamber(g, look, o, push, t) {
  const c = mod(t, 2 * LAST);
  for (const [i, path] of PATHS.entries()) {
    const end = path.at(-1).t, q = c < LAST ? c : 2 * LAST - c, tau = (q / LAST) * end; let k = 1; while (k < path.length - 1 && path[k].t < tau) k++;
    const A = path[k - 1], B = path[k], u = part(tau, A.t, B.t), p = [lerp(A.p[0], B.p[0], u), lerp(A.p[1], B.p[1], u)], gone = o * (1 - smooth(part(Math.hypot(p[0], p[1] - THROAT), 1.6, 5)));
    g.circle(Z(p[0] * 0.965, lerp(33, p[1], 0.965)), 2.1 + 1.1 * hash(i, 6), { fill: mix(look.fire, "#fffaf0", 0.5), alpha: 0.95 * (1 - gone) });
    const last = c < LAST ? A : B, since = Math.abs(tau - last.t); // a spark where it struck the wall
    if (last.wall && since < 0.15 && !(last.p[1] < THROAT + 0.2 && o > 0.02)) g.glow(Z(...last.p), 13, look.fire, 0.9 * (1 - since / 0.15) * lerp(0.5, 1, push));
  }
}
const steel = (g, look, pts, k = 0) => g.poly(pts, { fill: shade(look.steel, k), stroke: look.edge, width: 1.1 });
function flange(g, look, z0, z1) {
  for (const k of [-1, 1]) { const q = [Z(k * 5.1, z0), Z(k * 11.6, z0), Z(k * 11.6, z1), Z(k * 5.1, z1)]; steel(g, look, q, k < 0 ? 0.1 : -0.12); g.hatch(q, { stroke: shade(look.steel, -0.6), gap: 13, width: 0.7, alpha: 0.7 }); }
}
// The gate: two steel halves, and a lever that pulls them apart. Up is open.
const PIV = [15.6, 29.8], ARM = 14.5, swing = (o) => -Math.PI / 6 + Math.asin(clamp(o * 2 - 1, -1, 1) * 0.5) + Math.PI / 6;
const gripAt = (o) => { const a = swing(o); return Z(PIV[0] + ARM * Math.cos(a), PIV[1] + ARM * Math.sin(a)); };
function gate(g, look, o, off) {
  const gap = HOLE * o + off; // off slides both halves clear of the engine
  for (const k of [-1, 1]) { const q = [Z(k * gap, 25.1), Z(k * (gap + 13.8), 25.1), Z(k * (gap + 13.8), 26.9), Z(k * gap, 26.9)]; g.poly(q, { fill: g.linear(Z(0, 26.9), Z(0, 25.1), [[0, shade(look.steel, 0.45)], [0.3, shade(look.steel, 0.15)], [1, shade(look.steel, -0.35)]]), stroke: look.edge, width: 1.2 }); }
  const a = swing(o), P = add([off, 0], PIV), short = [gap + 12.9, 26], far = [P[0] + ARM * Math.cos(a), P[1] + ARM * Math.sin(a)], u = [Math.cos(a), Math.sin(a)];
  steel(g, look, [Z(10 + off, 27.1), Z(17.2 + off, 27.1), Z(17.2 + off, 30.6), Z(14.4 + off, 31.2), Z(12 + off, 28.6), Z(10 + off, 28.5)], -0.4);
  g.line([Z(...short), Z(...P), Z(...add(P, u, ARM - 5))], { stroke: look.edge, thick: 19, join: "round", cap: "round" }).line([Z(...short), Z(...P), Z(...add(P, u, ARM - 5))], { stroke: shade(look.steel, 0.12), thick: 15, join: "round", cap: "round" });
  g.line([Z(...add(P, u, 1)), Z(...add(P, u, ARM - 5))], { stroke: shade(look.steel, 0.5), thick: 2.4, alpha: 0.8, cap: "round" });
  g.line([Z(...add(P, u, ARM - 5.4)), Z(...far)], { stroke: look.edge, thick: 27, cap: "round" }).line([Z(...add(P, u, ARM - 5.4)), Z(...far)], { stroke: look.char, thick: 22, cap: "round" });
  for (const q of [short, P]) g.circle(Z(...q), 7.5, { fill: look.steel, stroke: look.edge, width: 1.1 }).circle(Z(...q), 3, { fill: shade(look.steel, -0.55) });
}

// The rocket is drawn at the scale of the engine, so the cut engine is its middle one. Its two halves close over the engine, the gate and the lever as the camera backs away.
const K = S / 0.9, HULL = 37 * K, SHUT = 0.66, thrust = (high) => 1 - AIR * (1 - high) ** 3;
export default {
  ask: "What does a rocket push against in space, where there is nothing around?",
  live: true, still: 1.3,
  opening: { lean: 0, open: 1, gate: 0, bell: 1, push: 0, up: 0, ride: 0, high: 0 },
  frame: [-190, -670, 380, 440], tall: [-150, -680, 300, 460],
  title: { set: { lean: -30 }, frame: [-520, -520, 930, 590], tall: [-190, -600, 440, 700], room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 0.78] },
  beats: [
    { say: "Fuel and oxygen pour into a small metal chamber and burn. The gas gets hotter than 3,000 degrees Celsius (5,400 °F), and it slams into every wall.", set: {}, at: "l", frame: [-170, -640, 340, 420], tall: [-140, -640, 280, 440] },
    { say: "Shut the way out with a steel gate. The gas hits every wall equally hard, and every push has a partner on the wall across from it. The engine goes nowhere.", at: "r", set: { open: 0, gate: 1, bell: 0, push: 1 }, frame: [-122, -468, 400, 262], tall: [-138, -620, 335, 490] },
    { say: "Open the gate, and the push on the top loses its partner.", size: "l", at: "r", set: { gate: 1, bell: 0, push: 1 }, frame: [-100, -468, 440, 282], tall: [-138, -620, 335, 490] },
    { say: "At the hole the gas flies away instead of pushing down. Nothing holds the top back anymore, and up goes the engine.", at: "r", set: { gate: 1, bell: 0, push: 1, up: 1 }, frame: [-190, -620, 500, 600], tall: [-190, -640, 500, 650] },
    { say: "Gas that sprays out sideways is wasted. A bell turns it straight down, and the gas pushes on the bell as it turns. That adds almost half as much push again.", at: "l", set: { gate: 1, push: 1, up: 1 }, frame: [-200, -640, 500, 720], tall: [-200, -670, 510, 860] },
    { say: "Five of these lift a rocket. Every second they throw down more than three tons of gas, about three times as fast as a rifle bullet.", at: "r", set: { ride: 1, gate: 1, up: 1 }, frame: [-1500, -3500, 3100, 4300], tall: [-1250, -3500, 2500, 4500] },
    { say: "Above the air the gas fans out freely, and the same engines push about a tenth harder. The air was only in the way. A rocket pushes on its own gas, and it brings that along.", at: "l", set: { ride: 1, high: 1, gate: 1, up: 1 }, frame: [-2700, -6300, 6600, 9500], tall: [-3300, -6500, 6900, 10300] },
  ],
  play: { say: "Work the lever. Try to get a push out of the engine with the gate shut.", at: "r", set: { gate: 1, push: 1, up: 1, open: 0.45, ride: 0, high: 0 }, frame: [-230, -670, 560, 760], tall: [-200, -670, 510, 800] },
  handles: [{ key: "open", min: 0, max: 1, label: "How far the gate is open", value: (s) => (s.open < 0.02 ? "The gate is shut. The gas pushes on every wall, and the engine gets no push at all" : `The gate is ${Math.round(s.open * 100)} percent open, and the engine gets ${Math.round(s.open * 100)} percent of its push`), from: 8, at: (s) => gripAt(s.open) }],
  strip: [0, 2, 4, 7],
  draw(g, s, env) {
    const { look, t, view } = env, { bell: b } = s;
    g.flood(look.ground); // solid ground, so that the glow of the gas has the same color inside the bell and below it
    stars(g, look, { t, n: 170, shift: [0, 0.25 * s.up + 0.25 * s.ride], alpha: lerp(1, lerp(0.35, 1, s.high), s.ride) });
    // what the gate and the bell are doing. The gate shuts while the bell comes in or goes
    const off = (1 - phase(s.gate, 0, 0.5)) * 62, dip = 1 - phase(b, 0, 0.1) + phase(b, 0.6, 1), want = s.open * (s.gate > 0 ? dip : 1), o = clamp((HOLE * want + off) / HOLE), on = b > 0.3 ? 1 : 0, down = (1 - phase(b, 0.1, 0.5)) * 1000;
    const ride = s.ride;
    if (ride > 0) sky(g, look, s, view);
    if (ride < SHUT + 0.02) g.with({ at: Z(0, 30), rot: rad(s.lean) }, () => g.with({ at: Z(0, -30) }, () => {
      const fade = 1 - phase(ride, 0.5, SHUT + 0.02);
      const pipes = () => { for (const k of [-1, 1]) { const c = k < 0 ? look.foil : look.air, pipe = [Z(k * 5, 45.1), Z(k * 5, 420)]; g.cord(pipe, 44, look.steel, { light: 0.2 }).line(pipe, { stroke: c, thick: 28, cap: "butt" }).line(pipe, { stroke: shade(c, 0.45), thick: 5, dash: [34, 46], dashAt: t * 90, cap: "round", alpha: 0.7 }); } };
      const hot = mix(look.flame, look.fire, 0.35), dim = mix(look.char, look.flame, 0.5), heat = 1 - 0.85 * s.push;
      if (down < 990) g.with({ at: [0, down] }, () => { g.with({ clip: [[-400, -THROAT * S], [400, -THROAT * S], [400, 60], [-400, 60]] }, () => engineCut(g, look, { s: S, fill: g.linear(Z(0, THROAT), Z(0, 1), [[0, shade(look.char, -0.5)], [1, look.ground]]) })); });
      jet(g, look, o, on, t, fade);
      g.with({ clip: [[-400, -THROAT * S], [400, -THROAT * S], [400, -900], [-400, -900]] }, () => engineCut(g, look, { s: S, fill: g.radial(Z(0, 33), 90, [[0, mix(shade(dim, -0.12), look.fire, heat)], [0.55, mix(shade(dim, -0.42), hot, heat)], [1, mix(shade(dim, -0.62), shade(look.flame, -0.25), heat)]]) }));
      pipes();
      // fuel and oxygen come through the holes in the top as two sprays, and turn to fire
      if (s.push < 1) for (let i = 0; i < 70; i++) { const u = (hash(i, 21) + t * 1.7) % 1, x = ((i % 7) - 3) * 2.2 + spread(i, 22) * u * 1.1; if (Math.abs(x) < 7.4) g.circle(Z(x, 40 - u * 6.5), 3.6 * (1 - u * 0.5), { fill: mix(shade(i % 2 ? look.sea : look.foil, i % 2 ? 0.25 : -0.1), look.fire, u), alpha: (1 - u) * (1 - s.push) }); }
      if (o > 0) g.glow(Z(0, 25.8), 82, look.fire, 0.75 * o * fade); // the gas brightens as it rushes for the hole
      chamber(g, look, o, s.push, t);
      flange(g, look, 27, 28.5); if (down < 990) g.with({ at: [0, down] }, () => flange(g, look, 23.5, 25));
      if (s.gate > 0) gate(g, look, want, off);
      for (const [z0, z1, y] of [[28.5, 29.4, 0], [22.6, 23.5, down]]) if (y < 990) for (const k of [-1, 1]) steel(g, look, [Z(k * 7.6, z0), Z(k * 9.6, z0), Z(k * 9.6, z1), Z(k * 7.6, z1)].map((p) => add(p, [0, y])), k < 0 ? 0.3 : 0);
      if (s.push > 0) for (const q of PUSHES) {
        const free = q.top || q.gate ? smooth(part(HOLE * o, Math.abs(q.p[0]) - 0.2, Math.abs(q.p[0]) + 1.3)) : 0, l = 2.5 * s.push * (q.gate ? 1 - free : 1); if (l < 0.5) continue;
        const tip = add(q.p, q.n, -0.15); g.arrow(Z(...add(tip, q.n, -l)), Z(...tip), { stroke: q.top ? mix(look.hull, look.flame, free) : look.hull, thick: 5 + 2 * (q.top ? free : 0), head: 13 });
      }
      const F = o * lerp(BARE, BELLED, on) * s.push * s.up * (1 - phase(ride, 0, 0.3)); // the whole push on the engine, in the middle of the top
      if (F > 0.03) g.arrow(Z(0, 45.1), Z(0, 45.1 + 9.4 * F), { stroke: look.flame, thick: Math.min(15, 26 * F), head: Math.min(38, 50 * F) });
    }));
    if (ride > 0) {
      const O = { at: [0, 0], scale: K, yaw: 0, pitch: -16 }, thin = 1 - (1 - s.high) ** 3, p = phase(ride, SHUT - 0.02, 0.96), apart = 2600 * (1 - phase(ride, 0.08, SHUT));
      const mouths = [[0, 0], ...range(4, (i) => [21 * Math.cos(rad(45 + i * 90)), 21 * Math.sin(rad(45 + i * 90))])].map(([x, y]) => onPage(O, [x, y, 0]));
      if (p > 0) { g.glow([0, 500], 2600, look.flame, 0.5 * p); for (const [i, m] of mouths.entries()) plume(g, look, { at: m, r: 11.5 * K, len: lerp(2500, 3300, thin), vac: thin * 0.8, power: p * lerp(1, 0.6, thin), t: t + i * 0.37, seed: i, glow: i ? 0.25 : 1 }); }
      const body = () => craft(g, O, (w) => rocket(w, look, { burn: p }));
      if (apart < 1) body(); else for (const k of [-1, 1]) if (k < 0 ? -apart > view[0] : apart < view[2]) g.with({ at: [k * apart, 0] }, () => {
        g.with({ clip: [[0, 900], [k * 900, 900], [k * 900, -6400], [0, -6400]] }, body);
        const wall = [[0, onPage(O, [0, -37, 18])[1]], [k * 26, onPage(O, [0, -37, 18])[1]], [k * 26, onPage(O, [0, -34, 372])[1]], [0, onPage(O, [0, -34, 372])[1]]]; // the skin, cut through
        g.poly(wall, { fill: shade(look.steel, k < 0 ? -0.3 : 0.25), stroke: look.edge, width: 1.1 });
      });
      const y0 = O.at[1] - 500, len = 3000 * thrust(s.high) * phase(ride, 0.75, 1), x = HULL + 330;
      if (len > 40) { g.arrow([x, y0], [x, y0 - len], { stroke: look.flame, thick: Math.min(130, len * 0.12), head: Math.min(330, len * 0.3) }); const m = phase(s.high, 0.3, 0.7), y = y0 - 3000 * thrust(0), a = x + 190; if (m > 0) g.line([[a, y], [a + 26 * g.px * m, y]], { stroke: look.hull, width: 1.6 }).label("Push at liftoff", [a + 34 * g.px, y], { size: 15, anchor: "start", alpha: m }); }
      if (s.high < 1) clouds(g, look, s, true);
    }
  },
  notes: {
    answer: "A rocket pushes on its own gas. Burning fuel fills a chamber with hot gas that presses on every wall. At the bottom there is a hole, so the push on the top has no partner, and the rocket goes up while the gas flies down. Air is not needed. It only gets in the way.",
    meet: [["A balloon let go", "Air inside presses on the rubber all the way around, except at the neck. The side across from the neck gets pushed, and off it goes."], ["A newspaper's mistake", "In 1920 the New York Times wrote that a rocket could not work in empty space. It printed a correction in July 1969, with Apollo 11 on its way to the Moon."], ["A fire hose", "The water leaves so fast that the hose pushes back hard, and it often takes two people to hold it."], ["Ion engines", "The Dawn spacecraft reached an asteroid and then a dwarf planet with a push about equal to the weight of a sheet of paper. It kept pushing for years."]],
    number: ["4.4 km/s", "How fast gas left the main engines of the Space Shuttle once it was in space. That is almost 10,000 miles an hour."],
    wrong: ["A rocket pushes against the ground, or the air behind it.", "It pushes against the gas it throws out. Above the air, the same engine pushes harder."],
    about: { name: "Rocket engine", wiki: "https://en.wikipedia.org/wiki/Rocket_engine" }, see: ["motion/momentum", "spaceflight/rocket-equation", "spaceflight/booster-landing"],
  },
};
/** Low down: blue air and a deck of cloud. High up: the edge of the Earth. */
function sky(g, look, s, [x0, y0, x1, y1]) {
  const a = s.ride * (1 - s.high); if (a > 0) g.flood(g.linear([0, y0], [0, y1], [[0, alpha(look.sea, 0.12 * a)], [1, alpha(look.sea, 0.75 * a)]]));
  if (s.high > 0) earth(g, look, { c: [2600, 2500 + 15000 + (1 - s.high) * 9000], r: 15000, clouds: 0.6 });
  if (s.high < 1) clouds(g, look, s, false);
}
function clouds(g, look, s, front) {
  for (let i = 0; i < 26; i++) { if ((i % 3 === 0) !== front) continue; const r = 300 + 330 * hash(i, 31), k = i % 2 ? 1 : -1, x = k * (front ? 900 : 350) + k * hash(i, 32) * 3600, y = (front ? 1150 : 700) + spread(i, 33) * 160 + s.high * 16000 + (1 - s.ride) * 5000; if (y - r > g.env.view[3]) continue; puff(g, look, [x, y], r, [0, 500], 2100, mix(look.steel, look.sea, 0.3), 1, i); }
}
