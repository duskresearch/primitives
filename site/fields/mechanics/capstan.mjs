// A rope around an iron post. Each bit of iron takes the same share of whatever pull reaches it, so the pull shrinks like the rooms of a shell.
import { space } from "../../engine/solid.mjs";
import { TAU, add, clamp, lerp, mod, part, phase, range, smooth, sub } from "../../engine/math.mjs";
import { shade } from "../../engine/color.mjs";
import { hand, rope } from "./parts.mjs";

// Seen from above: x to the right, y away from you. The ship pulls to the right, along the near side of the post. 1 unit is 1.5 mm.
const R = 60, Q = 9, RHO = R + Q, LOW = 62, RISE = 2.15 * Q, TOP = 176, HEAD = 40;
// The capstan equation: pull = first pull / e^(grip x angle). With this grip, near what rope on smooth iron has, one full turn leaves one fifth.
const GRIP = 0.256, SHIP = 625, KG = 5, left = (turns) => Math.exp(-GRIP * TAU * turns); // KG: one unit of red width is 5 kg
const STEPS = 24, quay = (env) => (env?.tall ? 150 : 250); // how many slices of a turn are drawn, and how far off the edge of the quay is. On a phone everything stands closer.

const at = (turns) => -Math.PI / 2 - turns * TAU;                              // where on the post the rope is after this many turns, counted from the ship
const bow = (u) => [1500 * u, 40 - 380 * (1 - (1 - u) ** 2)], hullAt = (y) => 1500 * (1 - Math.sqrt(1 - clamp((40 - y) / 380))); // the near side of the ship: from the stem back, and how far back it is at y
const plan = (r, a) => [r * Math.cos(a), r * Math.sin(a)], along = (a) => [Math.sin(a), -Math.cos(a)];
/** The red band lies outside the rope, a true shell: its inner edge after each turn meets the outer edge of the turn before, since (w5 - w)/4 = w when w5 = 5w. */
const band = (N, turns, k = 1) => { const w = (SHIP / KG) * k * left(turns), end = (SHIP / KG) * k * left(N), r = RHO + Q + 5 + (w - end) / 4; return [r, r + w]; };
const view = (s, g) => space(g ?? { look: { ink: "#000", edge: "#000" } }, { yaw: s.yaw, pitch: s.pitch });
const height = (s, turns) => LOW + turns * RISE;
/** The numbers for this screen and this moment: how far off the hand and the ship are, how loose the rope is once the hand lets go, and how much of it has run out. */
const fit = (q, env) => {
  const slip = env?.hands && env.since.slip < 1e4 ? env.since.slip : 0, slack = Math.max(q.slack, smooth(slip / 1.1)), red = q.red * (slip ? 1 - smooth(slip * 3) : 1), gone = 190 * smooth(slip / 3), adrift = q.ship * (env?.tall && q.ship > 0 ? 0.5 : 1) + (env?.tall ? 26 * q.head : 0); // on a phone the ship stays in sight, and clear of the bars
  return { ...q, slack, red, tags: q.tags * part(red, 0.7, 1), reach: q.reach * (env?.tall ? q.near : 1), run: Math.max(0, adrift) + gone, stem: quay(env) + (env?.tall ? 45 : 70) + adrift + gone, edge: quay(env), bar: env?.tall ? 182 : 252 };
};
/** Once the hand lets go: how far a turn springs away from the iron, and how far it sags. */
const off = (s, t) => [s.slack * (14 + 12 * Math.sin(t * 9)) * Math.min(1, t * 3), s.slack * 14 * Math.sin(t * 5)];
/** A point on the loose end, l past the post. Beyond the hand it hangs, and with no hand it drops to the ground. */
const tail = (s, l) => { const a = at(s.turns), k = 1 - smooth(clamp(l / 150)), [out, sag] = off(s, s.turns), p = add(plan(RHO + out * k, a), along(a), l), z = height(s, s.turns); return [p[0], p[1] - s.slack * 34 * (1 - Math.cos(l / 72)), z - sag * k - (l > s.reach ? Math.min(z - Q, ((l - s.reach) ** 2) / 420) : 0) * (1 - s.slack) - s.slack * (z - 18) * (1 - Math.exp(-((l / 95) ** 2)))]; };
/** Where the hand holds the loose end. */
const grip = (s) => tail(s, s.reach);

const kg = (v) => `${Math.round(v)} kg`, above = { yaw: 0, pitch: 90 }, deck = { yaw: -14, pitch: 52 };
export default {
  ask: "How can a few turns of rope let one hand hold back a ship?",
  live: true, still: 0.6,
  opening: { yaw: -24, pitch: 17, turns: 3, red: 0, ship: 0, reach: 250, squeeze: 0, marks: 0, tags: 0, slack: 0, head: 0, walk: 0, near: 0.62 },
  frame: [-330, -330, 900, 560], tall: [-300, -360, 560, 640],
  title: { at: "tl", set: { yaw: -24, pitch: 26, ship: -30, near: 0.54 }, frame: [-250, -300, 700, 420], tall: [-212, -330, 450, 560], room: [0.12, 0.2, 1.02, 1.02], tallRoom: [0, 0.24, 1, 1] },
  beats: [
    { say: "Wind pushes a ship away from the land. The red band is the pull in its rope: 625 kg, the weight of about eight people. No hand can hold that.", set: { ...deck, turns: 0, red: 1, tags: 1 }, frame: [-420, -330, 900, 580], tall: [-275, -400, 530, 760] },
    { say: "Bend the rope around an iron post, and the pull squeezes it against the iron.", at: "l", set: { ...above, turns: 0.25, red: 1, squeeze: 1, reach: 190 }, frame: [-240, -250, 480, 470], tall: [-190, -300, 380, 560] },
    { say: "Squeezed rope grips. Each bit of iron takes a small share of the pull, and leaves a little less for the next bit.", at: "bl", set: { ...above, turns: 1, red: 1, squeeze: 1, marks: 1 }, frame: [-370, -138, 640, 398], tall: [-215, -250, 400, 580] },
    { say: "One full turn leaves only a fifth.", size: "l", at: "tl", room: [0, 0.06, 1, 1], set: { ...deck, turns: 1, red: 1, marks: 1, tags: 1, near: 0.8 }, frame: [-420, -350, 900, 600], tall: [-275, -400, 530, 760] },
    { say: "The next turn leaves a fifth of that, and the next a fifth again. After three, 5 kg from a hand is enough to hold the ship.", at: "bl", set: { ...above, turns: 3, red: 1, marks: 1, tags: 1, reach: 270, near: 0.78 }, frame: [-370, -136, 640, 410], tall: [-272, -340, 500, 760] },
    { say: "The hand still matters. Let go, and nothing squeezes the rope against the iron. All the turns slip at once.", at: "bl", set: { ...deck, turns: 3, slack: 1, ship: 160 }, frame: [-420, -330, 900, 580], tall: [-195, -400, 530, 760] },
    { say: "Make a post that turns, and you have a capstan. People push the bars, and the ship comes in. The turns carry nearly all of its pull, so one hand can keep the end tight.", at: "bl", set: { yaw: -20, pitch: 38, head: 1, walk: 1, red: 1, reach: 350, near: 0.68, ship: -20 }, frame: [-470, -375, 960, 620], tall: [-300, -410, 540, 710] },
  ],
  play: { say: "Walk the loose end around the post until less than 10 kg is left for the hand. Then let go.", at: "bl", set: { yaw: -10, pitch: 62, head: 0, walk: 0, ship: 0, turns: 1.4, red: 1, marks: 1, tags: 1, reach: 210, near: 0.8 }, frame: [-420, -290, 800, 590], tall: [-265, -400, 530, 760] },
  handles: [{ key: "turns", min: 0, max: 3.25, label: "Turns of rope around the post", from: 8, value: (q) => `${(Math.round(q.turns * 10) / 10).toFixed(1)} turns, ${kg(SHIP * left(q.turns))} left for the hand`, at: (q, env) => view(q).p(grip(fit(q, env))), drag: (p, q, env) => {
    const s = fit(q, env), w = view(s), o = w.p([0, 0, grip(s)[2]]), i = w.p([1, 0, grip(s)[2]]), j = w.p([0, 1, grip(s)[2]]), a = i[0] - o[0], b = i[1] - o[1], c = j[0] - o[0], d = j[1] - o[1], k = a * d - b * c, u = p[0] - o[0], v = p[1] - o[1];
    const turns = (-Math.PI / 2 - Math.atan(s.reach / RHO) - Math.atan2((a * v - b * u) / k, (d * u - c * v) / k)) / TAU; return turns + Math.round(s.turns - turns); } }], // the pointer's angle, on the turn nearest to where the hand already is
  buttons: [{ name: "slip", label: "Let go", from: 8, lasts: 3, says: "The rope goes slack, all the turns slip at once, and the ship drifts away" }],
  draw(g, q, env) {
    const { look } = env, s = fit(q, env), w = view(s, g), turned = env.t * 0.3, hauled = s.walk > 0.5 ? turned * RHO : 0;
    ship(w, look, s, s.stem, env.t);
    post(w, look, s, turned);
    if (s.red > 0) pull(w, look, s);
    line(w, look, s, hauled);
    w.done();
    const a = at(s.turns), h = grip({ ...s, slack: 0 }), o = w.p([0, 0, h[2]]), d = along(a), e = w.p([d[0], d[1], h[2]]), go = clamp(s.slack / 0.9), h1 = add(h, d, 1300 * go ** 1.5); // once it lets go, the hand is drawn back along its own arm
    if (s.tags > 0) g.label(kg(SHIP * s.red), w.p([env.tall ? 165 : 215, -(band(s.turns, 0, s.red)[0] + band(s.turns, 0, s.red)[1]) / 2, 40]), { size: 16, bold: true, alpha: s.tags, color: look.cream });
    if (go < 1) hand(g, look, { at: w.p([h1[0], h1[1], h[2]]), pose: "pinch", rot: Math.atan2(e[1] - o[1], e[0] - o[0]) - 0.31, sleeve: 700 });
    if (s.tags > 0 && s.turns > 0.6) { const n = plan(1, a), m = w.p([h[0] - n[0], h[1] - n[1], h[2]]); const t = sub(e, o); g.label(kg(SHIP * s.red * left(s.turns)), add(add(w.p(h), sub(m, w.p(h)), env.tall ? 66 : g.px > 1.4 ? -36 * g.px : 52), t, env.tall ? 24 : g.px > 1.4 ? -14 * g.px : 12), { size: 16, bold: true, alpha: s.tags, halo: true }); }
  },
  notes: {
    answer: "The pull squeezes the rope against the post, and the rope grips. Each bit of the post takes the same share of whatever pull reaches it. Here one turn leaves a fifth, so three turns leave one part in 125, and a hand can hold that. A capstan is such a post, made to turn.",
    meet: [
      ["Climbing walls", "The rope runs over a bar at the top and bends through a metal catch on the belt of the person below. That lets one person hold another. A climber who is much heavier can still pull the person below off the ground."],
      ["Sailboats", "The rope that pulls a sail in goes around a winch, often three or four turns. With too many, it can climb over itself and jam."],
      ["Broad Street, London", "The old freight station here was full of tight curves and small turntables, no place for a locomotive. About two dozen capstans pulled the cars along by rope instead."],
      ["Cassette players", "The thin steel pin that draws the tape along at a steady speed is called a capstan too."],
    ],
    number: ["125 to 1", "What three turns do in this drawing. How much one turn takes depends on how well the rope grips. Rougher rope on rougher iron leaves even less."],
    wrong: ["A thicker post holds better.", "Its size makes no difference. A thick post touches more rope but squeezes every bit of it less. What counts is how far around the rope goes, and how well it grips."],
    about: { name: "Capstan equation", wiki: "https://en.wikipedia.org/wiki/Capstan_equation" }, see: ["mechanics/static-friction", "mechanics/belt-drive"],
  },
};
/** The bow of a ship, a straight wall of iron too big for the page, and the edge of the quay. */
function ship(w, look, s, x, time) {
  const side = range(21, (i) => { const q = bow(i / 20); return [x + q[0], q[1]]; }), other = side.map(([a, b]) => [a, 80 - b]).reverse(), { g } = w;
  w.extrude({ shape: [[s.edge - 34, -1600], [s.edge, -1600], [s.edge, 1600], [s.edge - 34, 1600]], at: [0, 0, -16], h: 16, color: look.stone, layer: -6 });
  w.paint([0, 0, 0], () => { for (const [k, d] of [[26, 0.32], [62, 0.24], [112, 0.17]]) g.line(range(26, (i) => { const u = (i / 25) * d, q = bow(u); return w.p([x + q[0] - k * 0.9, q[1] - k * 0.75 + 4 * Math.sin(i * 0.9 + time * 1.1 + k), -90]); }), { stroke: look.cream, width: 2, alpha: 0.9 }); }, { layer: -5.5 });
  w.extrude({ shape: [...side, ...other.slice(0, -1)], at: [0, 0, -90], h: 1300, color: look.iron, smooth: true, layer: -5 });
  const l = Math.hypot(...bow(0.1).map((v, i) => v - bow(0)[i])), u = [(bow(0.1)[0]) / l, (bow(0.1)[1] - 40) / l, 0], wall = (a, z) => w.p([x + bow(a)[0], bow(a)[1], z]);
  w.paint([0, 0, 0], () => { const pale = shade(look.iron, 0.34), dark = shade(look.iron, -0.4);
    for (const z of [70, 330, 590, 850]) { const row = range(30, (i) => wall(i / 40, z)); g.line(row, { stroke: dark, width: 1.1 }); for (let i = 1; i < 60; i++) g.dot(wall(i / 100, z - 13), 1.7, pale, { alpha: 0.8 }); }
    const c = [x + hullAt(-RHO), -RHO, 150], ring = (r) => range(40, (i) => { const q = (i / 40) * TAU; return w.p([c[0] + r * Math.cos(q) * u[0], c[1] + r * Math.cos(q) * u[1], c[2] + r * Math.sin(q)]); });
    g.poly(ring(34), { fill: look.bronze, stroke: look.edge, width: 1.2 }).poly(ring(21), { fill: shade(look.iron, -0.7), stroke: look.edge, width: 1 }); }, { layer: -4.8 });
  w.decal([x, 40, 0], u, [0, 0, -1], () => { for (let i = 1; i < 7; i++) g.type(String(7 + i), [62, -10 - i * 130], 78, { fill: look.cream, weight: 600 }); }, { layer: -4.7 });
}
/** What the post and its stone keep from the light, which comes from the upper left: on the ground, on the stone, on the iron foot. */
function shade3(w, look) {
  const { g } = w, D = [0.62, -0.34], f = Math.atan2(D[1], D[0]), disc = (r, z) => range(60, (i) => w.p([...plan(r, (i / 60) * TAU), z])), box = (k, z) => [[-120, -120], [120, -120], [120, 120], [-120, 120]].map(([x, y]) => w.p([x + D[0] * k, y + D[1] * k, z]));
  const post = (z) => [[0, 1], [TOP - z, -1]].flatMap(([k, side]) => range(25, (i) => { const q = plan(R + 4, f + side * Math.PI / 2 + (i / 24) * Math.PI); return w.p([q[0] + D[0] * k, q[1] + D[1] * k, z]); })), brown = { fill: look.shadow, alpha: 0.3 }, deep = { fill: shade(look.iron, -0.75), alpha: 0.45 };
  for (const [z, clip, layer, pen] of [[-8, null, -4.5, brown], [12, box(0, 12), -3.9, brown], [22, disc(104, 22), -2.95, deep]]) w.paint([0, 0, z], () => g.with(clip ? { clip } : {}, () => g.poly(clip ? post(z) : [post(z), box(20, z)], pen)), { layer });
}
/** The iron post on its foot. As a capstan it also gets a head with holes, let down from above, and bars pushed into the holes. */
function post(w, look, s, turned) {
  const { g } = w, c = look.iron, drum = { n: 72, color: c, gloss: 0.4 };
  w.extrude({ shape: [[-120, -120], [120, -120], [120, 120], [-120, 120]], at: [0, 0, -8], h: 20, color: look.stone, layer: -4 }); shade3(w, look);
  w.lathe({ ...drum, profile: [[104, 12], [104, 22], [R + 8, 34], [R, 40]], creases: [1], layer: -3 });
  for (let i = 0; i < 6; i++) { const q = plan(90, (i * TAU) / 6 + 0.5); w.cylinder({ at: [q[0], q[1], 22], r: 7, h: 5, n: 6, color: look.steel, layer: -2.9 }); }
  w.lathe({ ...drum, profile: [[R, 40], [R, TOP - 20]], layer: 0 }).lathe({ ...drum, profile: [[R, TOP - 22], [R + 6, TOP - 14], [R + 6, TOP - 6], [R - 6, TOP + 4], [R * 0.5, TOP + 9], [0.1, TOP + 10]], creases: [2], layer: 1.5 });
  if (s.head < 0.002) return;
  const z = TOP - 6 + 1150 * (1 - phase(s.head, 0, 0.55)), shy = 62 * (1 - phase(s.head, 0.52, 0.86)), work = phase(s.head, 0.84, 1), far = s.bar - 20;
  w.lathe({ ...drum, at: [0, 0, z], profile: [[88, 0], [94, 5], [94, HEAD - 5], [88, HEAD], [30, HEAD], [26, HEAD + 7], [0.1, HEAD + 9]], creases: [1, 2, 3, 4, 5], layer: 2 });
  const wide = ((SHIP - KG) * RHO) / (far * 6) / KG, arc = (r, a) => range(19, (i) => w.p([...plan(r, a + (i / 18) * 0.62 * work), z + 18])); // six people share the work: the same red area as the rope's, only longer and thinner
  for (let i = 0; i < 6; i++) {
    const a = (i * TAU) / 6 - turned, d = plan(1, a), P = (r, k) => [d[0] * r - d[1] * k, d[1] * r + d[0] * k], front = w.faces([d[0], d[1], 0]);
    if (front) w.paint([0, 0, z], () => g.poly([[-13, 5.5], [13, 5.5], [13, 31], [-13, 31]].map(([k, h]) => w.p([...P(93.6, k), z + h])), { fill: shade(c, -0.7), stroke: look.edge, width: 1 }), { layer: 2.1 }); // the hole a bar goes into
    w.extrude({ shape: [P(86 + shy, 10), P(86 + shy, -10), P(s.bar + shy, -10), P(s.bar + shy, 10)], at: [0, 0, z + 8], h: 20, color: look.wood, layer: front ? 2.2 : 1.8 });
    if (work > 0.01) w.paint([0, 0, z], () => g.poly([...arc(far - wide / 2, a + 0.05), ...arc(far + wide / 2, a + 0.05).reverse()], { fill: look.push, stroke: look.edge, width: 1 }), { layer: 2.3 });
  }
}
/** The rope: in from the ship, up around the post, out to the hand. The far half of each turn is painted before the post. */
function line(w, look, s, hauled) {
  const N = s.turns, gap = 9, a1 = at(N), far = s.stem + hullAt(-RHO), wrap = N * TAU * RHO, all = far + wrap + s.reach + 235 - s.run;
  const spot = (l) => { // l: how far along the rope, from the ship
    if (l < far) return [far - l, -RHO, lerp(150, LOW, l / far), true];
    if (l < far + wrap) { const t = (l - far) / TAU / RHO, a = at(t), [out, sag] = off(s, t); return [...plan(RHO + out, a), height(s, t) - sag, w.faces([Math.cos(a), Math.sin(a), 0])]; }
    return [...tail(s, l - far - wrap), w.faces([Math.cos(a1), Math.sin(a1), 0])]; };
  const f = mod(hauled, 2 * gap), pts = [spot(0), ...range(Math.floor((all - f) / gap), (i) => spot(f + i * gap))];
  for (let i = 0; i < pts.length;) { let j = i; while (j + 1 < pts.length && pts[j + 1][3] === pts[i][3]) j++; const from = Math.max(0, i - 2); rope(w, look, pts.slice(from, j + 3), { r: Q, first: from + 1, layer: pts[i][3] ? 1 : -1 }); i = j + 1; }
}
/** The pull in the rope as a red band beside it, with a line across for every equal bit of iron. */
function pull(w, look, s) {
  const { g } = w, N = s.turns, z = 40, a1 = at(N), d = along(a1), k = s.red, on = clamp(k * 8), pen = { fill: look.push, stroke: look.edge, width: 1.3, alpha: on }, end = (y) => w.p([s.stem + hullAt(-y), -y, z]);
  const flat = (r, a, q = [0, 0], l = 0) => { const p = add(plan(r, a), q, l); return w.p([p[0], p[1], z]); };
  w.paint([0, 0, z], () => {
    const [i0, o0] = band(N, 0, k), [i1, o1] = band(N, N, k), n = Math.ceil(N * 72), arc = range(n + 1, (i) => { const t = n ? (N * i) / n : 0; return [at(t), ...band(N, t, k)]; });
    g.poly([end(i0), ...arc.map(([a, r]) => flat(r, a)), flat(i1, a1, d, s.reach), flat(o1, a1, d, s.reach), ...arc.map(([a, , r]) => flat(r, a)).reverse(), end(o0)], pen);
    const thin = arc.filter(([, r0, r1]) => r1 - r0 < 4 * g.px).map(([a, r0, r1]) => flat((r0 + r1) / 2, a)); if (o1 - i1 < 4 * g.px) g.line([...thin, flat((i1 + o1) / 2, a1, d, s.reach)], { stroke: look.push, thick: Math.max(o1 - i1, 2 * g.px), alpha: on, cap: "butt" }); // too thin for a band: a red thread
    if (s.marks > 0) g.line(range(Math.floor(N * STEPS) + 1, (i) => { const t = i / STEPS, [r0, r1] = band(N, t, k); return [flat(r0, at(t)), flat(r1, at(t))]; }), { stroke: look.edge, width: 0.9, alpha: s.marks * 0.75 * on, cap: "butt" });
  }, { layer: -2 });
  if (s.squeeze > 0) w.paint([0, 0, TOP], () => { for (let t = 0.5 / 16; t < N; t += 1 / 16) { const a = at(t), p = (r) => { const q = plan(r, a); return w.p([q[0], q[1], TOP]); }; g.arrow(p(R - 3), p(R - 3 - 44 * left(t) * s.squeeze), { stroke: look.cream, width: 2.2, head: 9, alpha: clamp(s.squeeze * 2.5) }); } }, { layer: 5 });
}
