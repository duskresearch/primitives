// Glare on a pond, and the filter that stops it. Every wave is a real sine wave in a real plane. A filter keeps the part of each wave
// that points its own way, so what comes out is worked out from what goes in: cos for the size of the shake, cos squared for the light.
import { TAU, add, clamp, lerp, phase, polar, rad, range, sub } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { add3, space, turned } from "../../engine/solid.mjs";
import { R, back, pond, where } from "./_polarizer.mjs";

// Three pictures close together on one page: the pond, the bench below it, and the water's surface to the right. Between them the camera
// moves and each picture slides out of its way, so none of them fades through another.
const BENCH = [30, 290], SURFACE = [600, 230], A = 46, LONG = 96, K = TAU / LONG, FACE = 70, HOLE = 60, TWO = 190;
const PLANES = range(6, (i) => (i * 180) / 6); // the directions of the shakes in sunlight, in degrees from upright
const tint = (look, deg) => mix(look.light, look.glass, Math.sin(rad(deg)) ** 2);

/** A wave from o along d, shaking along u. size(q) is how far it swings after q units; its phase counts from o. */
function wave(g, w, { o, d, u, from = 0, to, size, color, ph = 0, k = K, t, fill = 0.2, comb = 1, front }) {
  if (to - from < 1) return;
  const n = Math.max(2, Math.ceil((to - from) / 3)), far = w.depth(u) > 0 ? 1 : -1, c0 = t * 1.5 - ph, still = range(Math.floor((k * to - c0) / Math.PI) - Math.ceil((k * from - c0) / Math.PI) + 1, (i) => ((Math.ceil((k * from - c0) / Math.PI) + i) * Math.PI + c0) / k); // the places where it crosses the beam
  const pts = [...range(n + 1, (i) => [lerp(from, to, i / n), 1, i]), ...still.map((q) => [q, 0, 1])].sort((a, b) => a[0] - b[0]).map(([q, v, i]) => ({ b: w.p(add3(o, d, q)), v: v && size(q) * Math.sin(k * q - c0), q, i }));
  const tip = (p) => { const e = w.p(u), z = w.p([0, 0, 0]); return [p.b[0] + (e[0] - z[0]) * p.v, p.b[1] + (e[1] - z[1]) * p.v]; };
  // the half behind the beam first, then the half in front of it
  for (const side of front == null ? [far, -far] : [front ? -far : far]) {
    const on = pts.map((p) => ({ ...p, v: p.v * side > 0 ? p.v : 0 })), top = on.map(tip);
    g.poly([...top, ...on.map((p) => p.b).reverse()], { fill: alpha(color, fill) });
    if (comb) g.line(on.filter((p) => p.i % 3 === 0 && Math.abs(p.v) > 1).map((p) => [p.b, tip(p)]), { stroke: color, width: 1, alpha: 0.42 * comb });
    const runs = []; on.forEach((p, i) => { if (p.v || on[i - 1]?.v || on[i + 1]?.v) (i && runs.length && runs.at(-1).i === i - 1 ? runs.at(-1) : (runs.push({ l: [] }), runs.at(-1))).l.push(top[i]), (runs.at(-1).i = i); });
    g.line(runs.map((r) => r.l).filter((l) => l.length > 1), { stroke: color, width: side === far ? 1.6 : 2.1 });
  }
}
const axis = (g, w, look, a, b) => g.line([w.p(a), w.p(b)], { stroke: look.light, width: 5, alpha: 0.14 }).line([w.p(a), w.p(b)], { stroke: look.ink, width: 1.2, alpha: 0.8 });

/** A filter in its brass ring, standing across the beam. deg: the direction it lets through, from upright. chains 0-1 opens it up. */
function filter(g, w, look, { x, deg, chains = 0, push = 0, t, a = 1 }) {
  const turn = [["x", -deg]], T = ([y, z], out = 0) => w.p(add3([x + out, 0, 0], turned([0, y, z], turn)));
  const film = range(72, (i) => T([HOLE * Math.cos((i / 72) * TAU), HOLE * Math.sin((i / 72) * TAU)]));
  g.with({ alpha: a }, () => {
    g.poly(film, { fill: alpha(mix(look.iron, look.edge, 0.55), lerp(0.62, 0.4, chains)) });
    if (chains < 1) g.poly(film, { fill: g.linear(film[45], film[9], [[0, alpha(look.glass, 0.3 * (1 - chains))], [0.4, alpha(look.glass, 0.06 * (1 - chains))], [0.41, alpha(look.glass, 0)], [1, alpha(look.glass, 0.1 * (1 - chains))]]) });
    // the long molecules lie across the direction that gets through. Their electrons slide when a wave shakes along them
    if (chains > 0) for (let j = -3; j <= 3; j++) {
      const z = j * 16, l = Math.sqrt(HOLE * HOLE - z * z) - 1, m = Math.floor(l / 5), zig = range(2 * m + 1, (i) => T([(i - m) * 5, z + ((i + m) % 2 ? 2.2 : -2.2)]));
      g.line([T([-l, z]), ...zig, T([l, z])], { stroke: look.edge, thick: 4, alpha: chains }).line([T([-l, z]), ...zig, T([l, z])], { stroke: look.silver, thick: 1.5, alpha: chains });
      for (const [i, p] of zig.entries()) g.circle(p, i % 2 ? 1.7 : 2.3, { fill: i % 2 ? look.iron : look.silver, stroke: look.edge, width: 0.9, alpha: chains });
      for (let i = -2; i <= 2; i++) {
        const y = i * 30 + (j % 2 ? 15 : 0), r = 9.5 * push; if (Math.abs(y) > l - 12) continue; const q = T([y + r * Math.sin(-t * 1.5), z]);
        if (push > 0.02) g.line([T([y - r, z]), T([y + r, z])], { stroke: look.light, thick: 5, alpha: 0.42 * chains });
        g.glow(q, 11, look.light, chains * (0.35 + 0.5 * push)).circle(q, 3.4, { fill: look.light, stroke: look.edge, width: 0.9, alpha: chains });
      }
    }
  });
  w.cylinder({ at: [x - 6, 0, 0], r: FACE, inner: HOLE, h: 12, axis: "x", turn, color: look.brass, lines: 2, gloss: 0.4, alpha: a });
  w.done();
  // the marks on the ring show the direction that gets through
  for (const s of [-1, 1]) g.poly([[-3.4, FACE - 1.4], [3.4, FACE - 1.4], [0, HOLE + 1.6]].map(([y, r]) => T([y, s * r], 6)), { fill: look.edge, alpha: a });
}

function bench(g, look, s, t, tall) {
  const w = space(g, { yaw: tall ? -57 : lerp(-34, -56, s.chains), pitch: tall ? 32 : lerp(17, 21, s.chains), at: add(BENCH, [-(tall ? 40 : 200) * s.water, (tall ? 290 : 150) * Math.max(0, 1 - s.bench - s.water) ** 2]) }), d = [1, 0, 0], L = 620;
  // both filters ride in along the beam from the right, and each one stops what it stops wherever it is
  const X1 = lerp(L + 90, 0, s.one), X2 = lerp(L + 90, TWO, phase(s.two, 0, 0.66)), clip = (x) => Math.min(x, L);
  // how much of each plane of the incoming light is shown
  const all = PLANES.map((deg, i) => ({ deg, k: deg === 0 ? Math.max(s.all, s.up) : deg === 90 ? Math.max(s.all, s.side) : s.all, ph: i * 2.1 * s.all }));
  const u = (deg) => [0, Math.sin(rad(deg)), Math.cos(rad(deg))], order = [...all].sort((a, b) => Math.abs(w.depth(u(a.deg))) - Math.abs(w.depth(u(b.deg)))), sum = all.reduce((q, p) => q + p.k, 0) || 1;
  const crowd = lerp(0.2, 0.11, s.all);
  axis(g, w, look, [-L, 0, 0], [clip(X1), 0, 0]);
  for (const front of [false, true]) for (const p of order) if (p.k > 0.01) wave(g, w, { o: [0, 0, 0], d, u: u(p.deg), from: -L, to: clip(X1), size: () => A * p.k, color: tint(look, p.deg), ph: p.ph, t, fill: crowd * p.k, comb: p.k * lerp(1, 0.6, s.all), front });
  if (s.one <= 0) return;
  // what gets through the first filter: from each wave the part that shakes its way
  const one = Math.sqrt(all.reduce((q, p) => q + p.k * Math.cos(rad(p.deg)) ** 2, 0) / sum), two = Math.cos(rad(s.turn2)), side = all[3].k * (1 - s.all);
  filter(g, w, look, { x: X1, deg: 0, chains: s.chains, push: side, t });
  if (one < 0.02) return;
  axis(g, w, look, [X1, 0, 0], [clip(X2), 0, 0]);
  wave(g, w, { o: [0, 0, 0], d, u: u(0), from: X1, to: clip(X2), size: () => A * one, color: look.light, t, fill: 0.24 * one });
  if (s.two <= 0) return;
  filter(g, w, look, { x: X2, deg: s.turn2, t });
  const left = one * two; if (Math.abs(left) > 0.02) { axis(g, w, look, [Math.min(X2, L), 0, 0], [L, 0, 0]); wave(g, w, { o: [0, 0, 0], d, u: u(s.turn2), from: X2, to: L, size: () => A * left, color: tint(look, s.turn2), t, fill: 0.24 * left }); }
}

// Light that meets water 53 degrees from upright. There the part that shakes up and down all goes in, and 7.7 percent of the light that
// shakes from side to side bounces. The shakes drawn are the square roots of those shares.
const WATER = 1.33, SLANT = Math.atan(WATER), INTO = Math.asin(Math.sin(SLANT) / WATER), BOUNCE = (WATER ** 2 - 1) / (WATER ** 2 + 1);
/** come: 0 to 1 as the block arrives from the right and the light reaches it. go: 0 to 1 as the light runs out and the block sinks away. */
function surface(g, look, t, tall, come, go) {
  const lit = phase(come, 0.35, 0.8), after = phase(come, 0.7, 1), last = phase(go, 0, 0.42), sent = phase(go, 0.12, 0.5);
  const w = space(g, { yaw: -9, pitch: 33, at: add(SURFACE, [(tall ? 80 : 300) * (1 - come), 340 * go * go]) }), O = [0, 0, 0], a = SLANT, b = INTO;
  const down = [Math.sin(a), 0, -Math.cos(a)], up = [Math.sin(a), 0, Math.cos(a)], under = [Math.sin(b), 0, -Math.cos(b)], across = [0, 1, 0], X = 250, Y = 105, D = tall ? 330 : 190, Z = 52;
  const tall1 = [Math.cos(a), 0, Math.sin(a)], tall2 = [Math.cos(b), 0, Math.sin(b)], water = mix(look.iron, look.glass, 0.25), q = (...l) => l.map((p) => w.p(p));
  g.poly(q([-X, Y, 0], [X, Y, 0], [X, Y, -D], [-X, Y, -D]), { fill: alpha(water, 0.12) });
  // in the water
  for (const [v, k, c] of [[across, Math.sqrt(1 - BOUNCE ** 2), look.glass], [tall2, 1, look.light]]) wave(g, w, { o: O, d: under, u: v, from: (sent * D) / Math.cos(b), to: (after * D) / Math.cos(b), size: () => Z * k, color: c, ph: 0, k: K * WATER, t, fill: 0.16 });
  const wash = (p, r, c0, c1) => g.linear(w.p(p), w.p(r), [[0, c0], [1, c1]]);
  g.poly(q([-X, -Y, 0], [X, -Y, 0], [X, -Y, -D], [-X, -Y, -D]), { fill: wash([0, -Y, 0], [0, -Y, -D], alpha(water, 0.42), alpha(look.ground, 0.75)) });
  g.poly(q([X, -Y, 0], [X, Y, 0], [X, Y, -D], [X, -Y, -D]), { fill: wash([X, -Y, 0], [X, -Y, -D], alpha(water, 0.62), alpha(look.ground, 0.8)) });
  g.poly(q([-X, -Y, 0], [X, -Y, 0], [X, Y, 0], [-X, Y, 0]), { fill: wash([-X, Y, 0], [X, -Y, 0], alpha(mix(look.glass, look.ink, 0.3), 0.42), alpha(water, 0.5)), stroke: look.glass, width: 1.2 });
  g.line(range(26, (i) => { const x = lerp(-X + 26, X - 26, ((i * 0.618) % 1)), y = lerp(-Y + 8, Y - 8, (i + 0.5) / 26), l = 14 + ((i * 7) % 5) * 7, sh = 4 * Math.sin(t * 0.6 + i); return range(7, (j) => w.p([clamp(x + sh + (j / 6 - 0.5) * 2 * l, -X, X), y + 1.6 * Math.sin(j * 1.05), 0])); }), { stroke: look.ink, width: 1.1, alpha: 0.4 });
  g.line([[w.p([X, -Y, 0]), w.p([X, -Y, -D])], [w.p([-X, -Y, 0]), w.p([-X, -Y, -D * 0.8])]], { stroke: look.glass, width: 1, alpha: 0.4 });
  // coming down
  const top = lerp(-640, 0, last), tip = lerp(-640, 0, lit); if (tip - top > 1) axis(g, w, look, add3(O, down, top), add3(O, down, tip));
  for (const front of [false, true]) for (const [v, c] of [[across, look.glass], [tall1, look.light]]) wave(g, w, { o: O, d: down, u: v, from: top, to: tip, size: () => Z, color: c, t, fill: 0.16, front });
  // bounced toward you
  const from = 640 * sent, far = 640 * after; if (far - from > 1) axis(g, w, look, add3(O, up, from), add3(O, up, far));
  wave(g, w, { o: O, d: up, u: across, from, to: far, size: () => Z * BOUNCE, color: mix(look.glass, look.ink, 0.35), t, fill: 0.4 });
  g.glow(w.p(O), 26, look.ink, 0.5 * after * (1 - last));
}

export default {
  ask: "How can a gray filter take the glare off water?",
  live: true, still: 1,
  opening: { rx: 74, ry: -20, turn: 0, pond: 1, bench: 0, water: 0, all: 1, up: 0, side: 0, one: 0, chains: 0, two: 0, turn2: 0 },
  frame: [-300, -210, 600, 380], tall: [-60, -190, 268, 340],
  title: { set: {}, frame: [-150, -190, 420, 262], tall: [-110, -190, 288, 330] },
  beats: [
    { say: "The sky shines off this pond and hides what is in it. Through a gray filter called a polarizer, the shine is gone, and there are the koi.", at: "bl", frame: [-330, -230, 760, 440], tall: [-130, -240, 330, 420] },
    { say: "Give the filter a quarter turn and the glare is back. Same filter, same light. Only the direction has changed.", at: "bl", set: { turn: 90 }, frame: [-160, -186, 520, 320], tall: [-126, -216, 340, 400] },
    { say: "Light shakes as it travels. Sunlight is many waves together, each shaking in its own direction across its path. Here each direction has its own color.", at: "bl", set: { pond: 0, bench: 1, turn: 90 }, frame: [BENCH[0] - 250, BENCH[1] - 150, 500, 300], tall: [BENCH[0] - 115, BENCH[1] - 170, 230, 320] },
    { say: "A polarizer lets one direction through. Of every other wave, only the part that shakes that way gets by. Less light comes out, and all of it shakes in the same direction.", at: "bl", set: { pond: 0, bench: 1, one: 1 }, frame: [BENCH[0] - 270, BENCH[1] - 160, 560, 320], tall: [BENCH[0] - 125, BENCH[1] - 165, 260, 340] },
    { say: "Inside, drawn far too big, are long molecules lying side by side. A wave that shakes along them drives their electrons back and forth, and its energy ends up as heat.", at: "bl", set: { pond: 0, bench: 1, one: 1, all: 0, side: 1, chains: 1 }, frame: [BENCH[0] - 150, BENCH[1] - 92, 280, 176], tall: [BENCH[0] - 76, BENCH[1] - 106, 152, 214] },
    { say: "A wave that shakes across them can hardly move an electron. It loses almost nothing on the way through, and it is the only kind that comes out.", at: "bl", set: { pond: 0, bench: 1, one: 1, all: 0, up: 1, chains: 1 }, frame: [BENCH[0] - 130, BENCH[1] - 92, 280, 176], tall: [BENCH[0] - 70, BENCH[1] - 106, 160, 224] },
    { say: "Give a second filter\na quarter turn,\nand nothing gets through.", size: "l", at: "tr", room: [0, 0.1, 1, 1], set: { pond: 0, bench: 1, one: 1, two: 1, turn2: 90 }, frame: [BENCH[0] - 128, BENCH[1] - 104, 350, 212], tall: [BENCH[0] - 78, BENCH[1] - 140, 250, 340] },
    { say: "Now the water. Where light meets it at a slant like this one, the up-and-down part all goes in. A little of the sideways part bounces, and that is the glare.", at: "bl", set: { pond: 0, water: 1, one: 1, two: 1, turn2: 90 }, frame: [SURFACE[0] - 340, SURFACE[1] - 250, 700, 430], tall: [SURFACE[0] - 200, SURFACE[1] - 250, 400, 560] },
    { say: "A filter that passes only up-and-down light stops the glare. Light from the koi shakes in every direction, so about half of it still reaches you.", at: "bl", set: {}, frame: [-96, -200, 400, 306], tall: [-84, -176, 236, 310] },
  ],
  play: { say: "Turn the brass knob until the water clears. Then slide the ring over the pond and find the turtle.", at: "bl", set: { turn: 62 }, frame: [-460, -240, 900, 480], tall: [-190, -300, 400, 520] },
  handles: [
    { key: "turn", min: -90, max: 90, label: "How far the filter is turned, in degrees", value: (s) => { const left = Math.round(Math.sin(rad(s.turn)) ** 2 * 100); return `Turned ${Math.round(Math.abs(s.turn))} degrees from upright, ${left < 1 ? "and the glare is gone" : left > 98 ? "and all the glare comes through" : `with ${left} percent of the glare coming through`}`; }, from: 10, at: (s, env) => polar(R + 28, rad(s.turn) - Math.PI / 2, where(s, env.tall)) },
    { keys: ["rx", "ry"], ranges: [[-300, 330], [-130, 20]], label: ["Filter, left and right", "Filter, up and down"], value: (s, env) => { const [x, y] = sub(env?.tall ? [-70, -204] : [-286, -80], where(s, env?.tall)), clear = Math.abs(s.turn) < 30; return Math.hypot(x, y) < 62 ? (clear ? "The turtle is in the ring, in clear water" : "The turtle is in the ring, but glare hides it") : `The turtle is farther ${[Math.abs(y) > 40 && (y < 0 ? "up" : "down"), Math.abs(x) > 40 && (x < 0 ? "left" : "right")].filter(Boolean).join(" and ")}`; }, from: 10, at: (s, env) => add(where(s, env.tall), [0, R - 8]), drag: (p, s, env) => back([p[0], p[1] - R + 8], env.tall) },
  ],
  draw(g, s, env) {
    const { look, t, tall } = env;
    if (s.pond > 0) g.with({ at: [0, -(tall ? 460 : 340) * (1 - s.pond) ** 2] }, () => pond(g, look, t, s, tall));
    if (s.water > 0) surface(g, look, t, tall, s.pond > 0 ? 1 : 1 - s.bench, s.pond);
    if (s.bench > 0) bench(g, look, s, t, tall);
  },
  notes: {
    answer: "A polarizer holds long molecules lined up side by side. Light that shakes along them drives their electrons back and forth and is used up. Light that shakes across them passes. Glare off water shakes mostly sideways, so a filter turned to pass only up-and-down light takes it away.",
    meet: [
      ["Fishing glasses", "Polarized sunglasses are set to stop light that shakes sideways. Tip your head onto your shoulder beside a pond, and the glare comes back."],
      ["Phone and laptop screens", "Many flat screens send out light that all shakes one way. Look at one through polarized sunglasses and tilt your head, and at some angle it may go dark."],
      ["Bees", "Light from the blue sky is partly polarized, in a pattern that circles the sun. Bees can see that pattern, and use it to find their way when a cloud hides the sun."],
      ["Photographs", "A polarizer on a camera makes a blue sky darker, and takes the shine off leaves so that their green comes through."],
    ],
    number: ["53\u00b0", "The angle, measured from straight down, at which light bounced off still water shakes only sideways. Look down at that slant, and a polarizer can stop the whole reflection."],
    wrong: ["Light slips between the molecules like a rope shaken through a picket fence.", "It is the other way around. Light that shakes along the molecules is the light that gets stopped. Light that shakes across them goes through."],
    about: { name: "Polarizer", wiki: "https://en.wikipedia.org/wiki/Polarizer" }, see: ["weather/blue-sky", "animals/compound-eye", "color/structural-color", "optics/reflection"],
  },
};
