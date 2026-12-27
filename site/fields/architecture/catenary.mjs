// A chain hangs under a beam. Turned over, the same curve stands on top of it as an arch.
// Every force is counted in links (or stones), so the chain and the arch are drawn to one scale. L is the length of one link and of one stone.
import { add, clamp, dist, lerp, perp, phase, range, solve, sub, unit } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { bar, force, near, page, person, shove, stone, yard } from "./parts.mjs";

const L = 44, B = 26, W = 0.6, FAR = 2600; // B: half the height of the beam, FAR: half its length. W: how wide one link's weight is drawn, against one ton elsewhere in the field
const { cosh, sinh, asinh, sqrt, hypot, sin, cos, PI } = Math;

/** The curve of a chain with its ends 2A apart and its lowest point D below them. s runs along it from the lowest point. */
function curve(A, D) {
  const c = solve((q) => q * (cosh(A / q) - 1) - D, A / 40, A * 40, 60), half = c * sinh(A / c);
  return { c, half, x: (s) => c * asinh(s / c), up: (s) => sqrt(c * c + s * s) - c, tan: (s) => unit([c, s]), pull: (s) => hypot(c, s) / L };
}
/** How deep a chain of this half length hangs when its hooks are 2A apart. */
const deep = (A, half) => { const c = solve((q) => q * sinh(A / q) - half, A / 40, A * 40, 60); return c * (cosh(A / c) - 1); };
/** The middle line of the arch, from the crown (s = 0) to either foot. round: 0 is the chain's curve, 1 is a half circle. */
function middle(K, s, S) {
  const a = [K.x(s), B + S.D - K.up(s)]; if (S.round <= 0) return a;
  const t = (s / K.half) * (PI / 2), b = [S.A * sin(t), B + S.A * cos(t)]; return [lerp(a[0], b[0], S.round), lerp(a[1], b[1], S.round)];
}
/** The path of the push through a row of equal stones: the hanging curve of their weights, fitted as closely to the stones as it will go. */
function thrust(pts) {
  const n = pts.length, M = [0]; let v = 0; for (let i = 1; i < n; i++) { v += 1; M.push(M[i - 1] - v * (pts[i][0] - pts[i - 1][0])); }
  const mm = M.reduce((a, b) => a + b, 0) / n, mz = pts.reduce((a, p) => a + p[1], 0) / n; let q = 0, r = 0; M.forEach((m, i) => { q += (m - mm) * (pts[i][1] - mz); r += (m - mm) ** 2; });
  const k = q / r, path = pts.map((p, i) => [p[0], mz + k * (M[i] - mm)]), [a, b] = path.slice(-2); path[n - 1] = add(a, sub(b, a), (B - a[1]) / (b[1] - a[1])); // it ends at the top of the beam
  return { path, side: 1 / k };
}
/** How the four parts of a falling round arch have turned about their hinges, once the crown has dropped by d. Returns a move for a point at angle t from the crown. */
function falling(A, T, d) {
  const h = 0.95, F = [A + T / 2, B], J = [(A - T / 2) * sin(h), B + (A - T / 2) * cos(h)], C = [0, B + A + T / 2], C2 = [0, C[1] - d], r1 = dist(F, J), r2 = dist(C, J), g = dist(F, C2), a = (r1 * r1 - r2 * r2 + g * g) / (2 * g), e = sqrt(Math.max(0, r1 * r1 - a * a)), u = unit(sub(C2, F)), m = perp(u);
  const J2 = add(add(F, u, a), m, -e), ang = (p, q) => Math.atan2(q[1] - p[1], q[0] - p[0]), w1 = ang(F, J2) - ang(F, J), w2 = ang(C2, J2) - ang(C, J), spin = (p, o, to, w) => { const x = p[0] - o[0], y = p[1] - o[1]; return [to[0] + x * cos(w) - y * sin(w), to[1] + x * sin(w) + y * cos(w)]; };
  return (p, t) => { const k = t < 0 ? -1 : 1, q = [p[0] * k, p[1]], v = Math.abs(t) > h ? spin(q, F, F, w1) : spin(q, C, C2, w2); return [v[0] * k, v[1]]; };
}
/** One link, seen flat or on edge, between two page points. */
function link(g, look, a, b, edgeOn, color) {
  const u = unit(sub(b, a)), q = dist(a, b) / L, d = L * 0.19, l = (L / 2 + d) * Math.max(q, 0.3), h = L * 0.37, big = d / g.px > 14;
  const coat = (put) => { put(look.edge, d + 2.4 * g.px, 0); put(shade(color, -0.3), d, 0); put(color, d * 0.8, -d * 0.07); put(shade(color, 0.2), d * 0.42, -d * 0.16); if (big) put(shade(color, 0.42), d * 0.2, -d * 0.2); put(shade(color, 0.85), d * 0.07, -d * 0.24); };
  g.with({ at: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], rot: Math.atan2(u[1], u[0]) }, () => {
    if (edgeOn) coat((c, t, o) => g.line([[-l + d / 2, o], [l - d / 2, o]], { stroke: c, thick: t }));
    else { coat((c, t, o) => g.rect(-l + d / 2, -h + d / 2 + o * 0.7, 2 * l - d, 2 * h - d, { r: h - d / 2, stroke: c, thick: t })); if (big) g.line([[-L * 0.05, h - d * 0.9], [-L * 0.035, h - d * 0.1]], { stroke: shade(color, -0.45), width: 1, alpha: 0.7 }).line([[L * 0.03, h - d * 0.9], [L * 0.045, h - d * 0.1]], { stroke: shade(color, -0.45), width: 1, alpha: 0.7 }); }
  });
}
/** Keep the part of a shape above height z. */
const above = (shape, z) => { const out = []; shape.forEach((p, i) => { const q = shape[(i + 1) % shape.length], a = p[1] >= z, b = q[1] >= z; if (a) out.push(p); if (a !== b) { const t = (z - p[1]) / (q[1] - p[1]); out.push([lerp(p[0], q[0], t), z]); } }); return out; };
const middlePull = (s) => `The middle is pulled with the weight of ${(curve(s.A, s.D).c / L).toFixed(1)} links`;
const ONE = 1; // the link, and the stone, looked at closely: the one next to the middle

export default {
  ask: "Why does a hanging chain make a perfect arch when you turn it over?",
  live: true, still: 0.9,
  // wide: the hooks further apart, with the same chain (big screens only, for the title). hang: the chain below the beam. flip: the copy swung up over it. stones: how many of its links are stones. pull, push: the forces
  opening: { A: 240, D: 415, wide: 0, hang: 1, flip: 0, stones: 0, pull: 0, push: 0, near: 0, own: 0, three: 0, press: 0, round: 0, thick: 58, drop: 0, sway: 0, walk: 0 },
  frame: [-300, -30, 600, 500], tall: [-285, -60, 570, 640],
  title: { set: { stones: 1, sway: 1, wide: 1 }, frame: [-386, -424, 850, 828], tall: [-290, -492, 580, 975], room: [0.37, 0.1, 0.99, 0.98], tallRoom: [0.03, 0.09, 0.97, 0.73] },
  beats: [
    { say: "Hang a chain from two hooks, let go, and wait. It settles into this curve.", at: "c", room: [0, 0.143, 1, 0.985], tallRoom: [0, 0.55, 1, 0.975], set: { sway: 1 }, frame: [-300, -34, 600, 500], tall: [-268, -34, 536, 490] },
    { say: "A chain cannot push, and every link turns freely. The neighbors of a link can only pull on it, along the line of the chain.", at: "tl", room: [0, 0, 1, 1], set: { near: 1 }, frame: [-80, 308, 300, 188], tall: [-70, 300, 226, 250] },
    { say: "Its own weight is the third force. Lay the three arrows end to end and they close up. Nothing is left over, so the link stays where it is.", at: "tl", room: [0, 0, 1, 1], set: { near: 1, own: 1, three: 1 }, frame: [-80, 332, 300, 188], tall: [-70, 303, 226, 250] },
    { say: "A link near a hook holds up more chain than a link at the bottom. It is pulled harder, and it hangs steeper.", at: "r", room: [0.02, 0.143, 0.72, 0.985], tallRoom: [0, 0.105, 1, 0.8], set: { pull: 1 }, frame: [-300, -34, 600, 500], tall: [-30, -40, 320, 510] },
    { say: "Now freeze the chain stiff, and swing it up over the beam.", size: "l", at: "tr", room: [0, 0.115, 0.44, 1], set: { flip: 1, hang: 0.25 }, frame: [-300, -480, 600, 960], tall: [-290, -492, 580, 975] },
    { say: "Put a stone in place of every link. Each pull becomes a push. Where the chain was pulled with the weight of ten links, the arch is pressed with the weight of ten stones.", at: "r", room: [0, 0.125, 0.74, 1], tallRoom: [0.02, 0.095, 0.98, 0.77], set: { hang: 0.25, flip: 1, stones: 1, push: 1, walk: 1 }, frame: [-320, -490, 660, 585], tall: [-290, -492, 580, 975] },
    { say: "Up close it is the same balance, turned over. Two neighbors press, the weight points down, and the three arrows close up again. The stone stays where it is.", at: "tr", room: [0, 0, 1, 1], set: { walk: 2, hang: 0, stones: 1, press: 1, own: 1, three: 1 }, frame: [-71, -525, 302, 189], tall: [-60, -500, 200, 250] },
    { say: "Many arches are half circles. They stand if the stones are thick enough to keep the chain's curve inside.", at: "l", room: [0.27, 0.06, 1, 1], tallRoom: [0, 0.12, 1, 0.886], set: { walk: 2, hang: 0, stones: 1, push: 1, round: 1, thick: 60 }, frame: [-312, -340, 652, 400], tall: [-100, -350, 434, 470] },
    { say: "Make a half circle too thin, and the push runs out of the stone. The joints open there, and the arch comes down.", at: "tr", room: [0, 0.06, 1, 1], tallRoom: [0, 0.15, 1, 0.9], set: { walk: 2, hang: 0, stones: 1, push: 1, round: 1, thick: 18, drop: 24 }, frame: [-34, -326, 384, 240], tall: [-30, -345, 343, 350] },
    { say: "A chain can only pull, and in this curve pulling is enough. Turn it over, and every pull becomes an equal push. Stones can only push, and now pushing is enough.", at: "br", room: [0.02, 0, 0.58, 1], tallRoom: [0, 0, 1, 0.8], set: { walk: 2, stones: 1, pull: 1, push: 1 }, frame: [75, -225, 240, 450], tall: [98, -232, 250, 440] },
  ],
  play: { say: "Drag the chain or a hook, and the arch copies every move. Try to get the chain flat. The flatter it is, the harder it is pulled in the middle, and the harder the arch is pressed.", at: "tl", room: [0.3, 0.12, 1, 1], frame: [-330, -506, 660, 1000], tall: [-300, -512, 600, 1012] },
  handles: [
    { key: "D", min: 60, max: 430, label: "How far the chain hangs down, in centimeters", value: (s) => `${Math.round(s.D)} centimeters. ${middlePull(s)}`, from: 11, at: (s) => [0, B + s.D], drag: (p) => p[1] - B },
    { key: "A", min: 160, max: 265, label: "Half the distance between the hooks, in centimeters", value: (s) => `${Math.round(s.A)} centimeters. ${middlePull(s)}`, from: 11, at: (s) => [s.A, 0], drag: (p) => p[0] },
  ],
  thumb: 0, strip: [1, 3, 6, 10],
  draw(g, s, env) {
    if (s.wide > 0 && !env.tall) { const A = s.A + 100 * s.wide; s = { ...s, A, D: deep(A, curve(s.A, s.D).half) }; }
    const { look, t } = env, K = curve(s.A, s.D), n = Math.floor(K.half / L + 0.25), ids = range(2 * n + 1, (i) => i - n), sway = 0.045 * s.sway * sin(t * 1.35), T = s.thick;
    const hung = (arc, f) => { const d = B + s.D - K.up(arc); return page([K.x(arc), d * sin(f), -d * cos(f)]); };
    const beam = () => { const w = yard(g); bar(w, look, { a: [-FAR, 0], b: [FAR, 0], thick: 2 * B, y: [-6, 104] }); w.done(); };
    const chain = (f, color, a = () => 1) => { for (const odd of [0, 1]) for (const k of ids) if (Math.abs(k % 2) !== odd && a(k) > 0) g.with({ alpha: a(k) }, () => link(g, look, hung((k - 0.5) * L, f), hung((k + 0.5) * L, f), odd, typeof color === "function" ? color(k) : color)); };
    const laid = (k) => (s.stones >= 1 ? 1 : clamp((s.stones * (n + 4) - (n - Math.abs(k))) / 4)); // stones come down from off the page, and are laid from both feet up
    const flip = phase(s.flip, 0.36, 1), pull = phase(s.pull, 0.55, 1), push = phase(s.push, 0.45, 1); // a force line is drawn in after the parts have landed, and runs back before they leave
    const sunk = s.hang < 0.25 ? (1 - s.hang * 4) ** 1.6 * (env.view[3] + 80) : 0; // the chain and its collars come up from under the page
    beam();

    // ---- under the beam
    if (s.hang > 0.01 && near(env, -500, 0, 500, 600)) {
      const pale = mix(look.ground, look.iron, s.hang), dim = mix(pale, look.ground, 0.62 * s.near);
      g.with({ at: [0, sunk] }, () => chain(sway, (k) => (k === ONE ? pale : dim), (k) => 1 - s.near * phase(-k, 1.6, 3.4)));
      for (const k of [-1, 1]) force(g, look, range(41, (i) => hung(k * (i ? (K.half * i) / 40 : -1), sway)), { tons: range(41, (i) => K.pull((K.half * i) / 40)), pull: true, scale: W, to: pull, t });
    }
    const face = [[-FAR, -B], [FAR, -B], [FAR, B], [-FAR, B]]; g.with({ clip: face }, beam);

    // ---- over the beam
    if (flip > 0 && s.stones < 1) { chain(PI * flip, look.iron, (k) => (laid(k) < 1 ? 1 : 0)); if (flip > 0.5) g.with({ clip: face }, beam); }
    if (s.hang > 0.01) g.with({ at: [0, sunk] }, () => { for (const k of [-1, 1]) collar(g, look, k * s.A, s.hang); });
    if (s.stones > 0 && near(env, -700, -600, 720, 40)) {
      const drop = s.drop * phase(s.round, 0.6, 1), fall = drop > 0.01 ? falling(s.A, T, drop) : (p) => p, S = { ...s, round: phase(s.round, 0.25, 1) }, at = (q) => middle(K, q, S), w = yard(g), fine = g.px < 0.5 ? 8 : 4;
      const joint = (q) => { const p = at(q), v = unit(sub(at(q + 1), at(q - 1))), m = [-v[1], v[0]]; return [add(p, m, T / 2), add(p, m, -T / 2)]; }; // outside, inside
      for (const [k, from, to] of ids.flatMap((k) => (k || drop <= 0.01 ? [[k, k === -n ? k - 1 : k - 0.5, k === n ? k + 1 : k + 0.5]] : [[0, -0.5, -1e-4], [0, 0, 0.5]]))) { // a falling arch cracks through its middle stone
        const a = laid(k); if (a <= 0) continue;
        const e = range(fine + 1, (i) => joint(lerp(from, to, i / fine) * L)), turn = (((from + to) * L) / 2 / K.half) * (PI / 2), shape = above([...e.map((p) => p[0]), ...e.map((p) => p[1]).reverse()].map((p) => fall(p, turn)), B + 0.01); if (shape.length < 3) continue;
        const up = a < 1 ? (1 - a) ** 1.7 * Math.max(60, 70 - env.view[1] - shape[0][1]) : 0, own = k === ONE || s.press <= 0, c = Math.abs(k) % 2 ? look.slate : look.stone;
        stone(w, look, { shape: shape.map((p) => add(p, [0, up])), y: [0, 92], color: own ? c : mix(c, look.ground, 0.55 * s.press), seed: 40 + k });
      }
      w.done();
      const slid = phase(s.stones, 0, 0.3); if (slid > 0) for (const k of [-1, 1]) { const x = k * (s.A + (T / 2) * 1.02); cleat(g, look, x + k * (1 - slid) * (70 + (k < 0 ? x - env.view[0] : env.view[2] - x)), k); } // pushed along the beam from off the page
      if (push > 0) {
        const m = 60, line = thrust(range(m + 1, (i) => at((K.half * i) / m))), unitPush = (line.side * K.half) / m / L; // tons in stones
        for (const k of [-1, 1]) force(g, look, line.path.map(([x, z], i) => [k * (i ? x : -1), -z]), { tons: range(m + 1, (i) => hypot(unitPush, (K.half * i) / m / L)), scale: W, to: push, t });
      }
      if (s.walk > 0 && s.walk < 2) { const x = s.walk < 1 ? lerp(env.view[0] - 60, -40, s.walk) : lerp(-40, env.view[2] + 60, s.walk - 1); person(g, look, [x, -B - 5], { step: (1.12 + (x + 40) / 108 + 20) % 1 }); } // walks in, and out on the other side
    }
    // ---- one link, and one stone, with everything that acts on it
    balance(g, look, K, s, 1, phase(s.near, 0.45, 1)); balance(g, look, K, s, -1, phase(s.press, 0.6, 1));
  },
  notes: {
    answer: "A chain can only pull, so it settles into the one curve where pulling alone balances the weight of every link. Turn that curve over and each pull becomes an equal push. Stones are good at being pushed and bad at being pulled or bent, so an arch in that shape carries its own weight on pushes alone. The curve is called a catenary, from the Latin word for chain.",
    meet: [
      ["St. Paul's Cathedral, London", "A hidden cone of brick carries the heavy stone lantern on top. Its architect, Christopher Wren, worked alongside Robert Hooke, who had worked out how a hanging chain gives the shape of an arch."],
      ["Gaudí's workshop", "For the church at Colònia Güell near Barcelona, Antoni Gaudí hung strings loaded with small bags of lead shot, then turned photographs of them upside down to see the building."],
      ["The Gateway Arch, St. Louis", "It follows the curve of a chain that is heavier near its ends, because the legs of the arch are thicker at the bottom."],
      ["Power lines", "Every wire between two pylons hangs in this curve. Pulling it flatter takes a much harder pull, so engineers leave it some sag."],
    ],
    number: ["1676", "The date on the book in which Robert Hooke hid the secret of the arch as a scrambled Latin sentence. Solved, it says: as hangs the flexible line, so but inverted will stand the rigid arch."],
    wrong: ["A hanging chain is a parabola.", "Galileo noted that it comes close, and for a shallow curve the two are hard to tell apart. A parabola carries equal weight for every step along the level, like a cable holding up a road. A chain carries equal weight for every link."],
    about: { name: "Catenary", wiki: "https://en.wikipedia.org/wiki/Catenary" }, see: ["architecture/arch", "architecture/suspension-bridge", "architecture/dome"],
  },
};
/** The three forces on one link (way = 1) or one stone (way = -1), and a copy of them laid end to end from the page point `from`. a: how far the arrows have grown. */
function balance(g, look, K, s, way, a) {
  if (a <= 0.07) return; const k = 34 * a, q = (arc) => [K.x(arc), way * (B + s.D - K.up(arc))], ends = [[(ONE - 0.5) * L, -1], [(ONE + 0.5) * L, 1]].map(([arc, out]) => { const [x, z] = K.tan(arc), T = K.pull(arc), d = [out * x, -way * out * z]; return way > 0 ? { tail: add(q(arc), d, 13), d, T, pull: true } : { tail: add(q(arc), d, T * k), d: [-d[0], -d[1]], T }; });
  const own = { tail: q(ONE * L), d: [0, 1], T: 1, a: phase(s.own, 0, 0.6) }, from = way > 0 ? (g.env.tall ? [10, 552] : [118, 510]) : g.env.tall ? [2, -340] : [-34, -396], [one, two] = ends, loop = way > 0 ? [two, own, one] : [one, own, two], last = loop[2], side = perp(last.d);
  let p = from; for (const f of loop) { f.at = [lerp(f.tail[0], p[0], s.three), lerp(f.tail[1], p[1], s.three)]; p = add(p, f.d, f.T * k); }
  const lay = (f) => shove(g, look, f.at, f.d, f.T, { k, pull: f.pull });
  if (s.three > 0) { [...loop].reverse().forEach(lay); const m = add(last.at, last.d, (last.T * k) / 2), e = add(m, last.d, 400); g.with({ clip: [add(m, side, 400), add(e, side, 400), add(e, side, -400), add(m, side, -400)] }, () => lay(last)); } // each head lies on top of the next tail, all the way round
  for (const f of [one, two, own]) shove(g, look, f.tail, f.d, f.T, { k: k * (f.a ?? 1), pull: f.pull });
}
/** The iron collar under the beam that a chain runs out of, and the cleat that stops the foot of an arch from sliding. */
function collar(g, look, x, a) {
  const c = mix(look.ground, look.iron, a), y = B; g.rect(x - 27, y - 3, 54, 9, { fill: shade(c, -0.2), stroke: look.edge, width: 1, r: 2 }).rect(x - 25, -B + 8, 50, 2 * B - 10, { fill: c, stroke: look.edge, width: 1.1, r: 3 }).line([[x - 22, -B + 10], [x + 22, -B + 10]], { stroke: shade(c, 0.6), width: 1.1, alpha: 0.8 });
  for (const [i, j] of [[-15, -8], [15, -8], [-15, 12], [15, 12]]) g.circle([x + i + 0.5, j + 0.7], 4, { fill: alpha(look.shadow, 0.5) }).circle([x + i, j], 4, { fill: shade(c, 0.15), stroke: look.edge, width: 0.9 });
}
function cleat(g, look, x, k) {
  const w = yard(g), q = [[0, 0], [30, 0], [30, 7], [9, 9], [7, 30], [0, 30]].map(([i, j]) => [x + k * i, B + j]); if (k < 0) q.reverse();
  stone(w, look, { shape: q, y: [6, 80], color: look.iron, plain: true }); w.done();
}
