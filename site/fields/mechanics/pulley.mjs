// One rope, some wheels and an iron anvil. The strands above the anvil share its weight, and all of them are the same rope.
// The rope is one path of fixed length, measured from its tied end, so every mark on it travels exactly as far as it should.
// To change the tackle, the anvil is set down first. Then the old wheels go up off the page and the new ones come down. Four loose ropes stay where they are: wheels come down between them, and their ends run around the wheels and meet.
import { space } from "../../engine/solid.mjs";
import { TAU, clamp, lerp, phase, polar, range, smooth, through } from "../../engine/math.mjs";
import { shade } from "../../engine/color.mjs";
import { PUSH, block, floor, hand, hose, pushOn, rope, ropeLine, spot } from "./parts.mjs";

const VIEW = { yaw: -15, pitch: 10 }, FLAT = space({ look: { ink: "#000", edge: "#000" } }, VIEW), K = 1.08; // K: how big the anvil is
const FLOOR = -860, TALL = 165 * K, SLING = 60, LOAD = 4 * PUSH, FIST = -330, B = 3;            // the floor, the anvil, its sling, its weight, where the hand starts, the tackle's layer
const TACKLES = [["one", 1], ["two", 2], ["four", 4]], wheelR = (n) => (n === 1 ? 110 : n === 2 ? 84 : 66), strand = (n, k) => (2 * k + 1 - n) * wheelR(n); // the size of the wheels, and where strand k of n hangs
const tight = (q) => phase(q, 0.8, 1), away = (q, from = 0.44) => 1100 * (1 - phase(q, from, 0.78)) ** 2; // q: how much a tackle is in use. It comes down once the old one has gone, by .78, and then it takes the weight
const used = (s) => TACKLES.reduce((a, [key, n]) => (s[key] > a.q ? { n, q: s[key] } : a), { n: 4, q: 0 }); // the tackle in use
/** After a button is pressed: the old tackle goes and the new one comes, over about a second. */
const change = (s, env) => { const next = TACKLES.find(([key]) => env?.since?.[key] < 0.98 && s[key] < 1)?.[0]; if (!next) return s; const e = smooth(env.since[next] / 0.98), was = TACKLES.map(([key]) => key).filter((key) => key !== next).reduce((a, b) => (s[b] > s[a] ? b : a)); return { ...s, one: 0, two: 0, four: 0, [was]: 1 - e, [next]: e }; };
const hold = (s) => { const { n, q } = used(s); return [(n + 1) * wheelR(n), 0, FIST - s.pull * tight(q)]; }; // where the hand holds the rope

// ---- The anvil, 40 kg of it: a body cut from this outline, 67 deep, and a round horn
const big = (list) => list.map((p) => p.map((v) => v * K)), DEEP = 62 * K, side = big([[-98, 0], [-98, 20], ...through([[-90, 26], [-74, 40], [-66, 60], [-66, 84], [-73, 102], [-86, 110]], 6), [-86, 150], [-64, 150], [-64, 165], [165, 165], [165, 134], ...through([[150, 131], [112, 124], [82, 112], [67, 94], [65, 66], [74, 40], [90, 26]], 6), [98, 20], [98, 0]]);
const horn = big([[21.5, 0], [21.8, 20], [21.5, 48], [17.5, 78], [12, 104], [6, 122], [0.1, 128]]), HEEL = -86 * K;
const clipX = (poly, x, keep) => poly.flatMap((p, i) => { const q = poly[(i + 1) % poly.length], a = keep * (p[0] - x), b = keep * (q[0] - x), out = a >= 0 ? [p] : []; if (a >= 0 !== b >= 0) out.push([x, lerp(p[1], q[1], a / (a - b))]); return out; });
const area = (poly) => { let A = 0, m = 0; poly.forEach((p, i) => { const q = poly[(i + 1) % poly.length], c = p[0] * q[1] - q[0] * p[1]; A += c / 2; m += ((p[0] + q[0]) * c) / 6; }); return [Math.abs(A) * DEEP, (Math.abs(A) * DEEP * m) / A]; };
const cone = horn.slice(1).reduce(([v, m], [q, x], i) => { const [p, y] = horn[i], d = (Math.PI * (x - y) * (p * p + p * q + q * q)) / 3; return [v + d, m + d * (HEEL - (x + y) / 2)]; }, [0, 0]);
const total = area(side)[0] + cone[0], MID = (area(side)[1] + cone[1]) / total;                                        // its volume and the middle of its weight
const cutAt = (part) => { let a = HEEL, b = 165 * K; for (let i = 0; i < 40; i++) { const x = (a + b) / 2; if (area(clipX(side, x, -1))[0] + cone[0] < part * total) a = x; else b = x; } return a; }; // where a cut leaves this part of the weight on its left
const cuts = [-999, cutAt(0.25), cutAt(0.5), cutAt(0.75), 999], quarters = range(4, (i) => { const body = clipX(clipX(side, cuts[i], 1), cuts[i + 1], -1), [v, m] = area(body); return { body, mid: i ? m / v : (m + cone[1]) / (v + cone[0]) }; });

const ALL = { frame: [-270, -96, 740, 1006], tall: [-252, -96, 660, 1006], room: [0.34, 0.11, 1, 0.985], tallRoom: [0, 0.07, 1, 0.83] };

export default {
  ask: "How can one hand lift a 40 kilogram anvil?",
  // one, two, four: which tackle is in use, by how many strands hold the anvil. cut: the anvil in quarters, each on its own rope. pull: how far the rope has been pulled. pile: the red pieces stand under the anvil, or beside the strands. tags: how much each strand carries
  opening: { one: 0, two: 0, four: 1, cut: 0, pull: 200, pile: 1, tags: 0 },
  ...ALL,
  title: { at: "tl", set: {}, frame: [-203, 318, 700, 606], tall: [-252, -96, 660, 1006], room: [0.36, 0.08, 1, 1], tallRoom: [0, 0.25, 1, 0.985] },
  beats: [
    { say: "Run a rope over one wheel and pull. The wheel only turns your pull around, so 40 kilograms still takes a pull of 40.", at: "l", set: { one: 1, four: 0, pull: 190, tags: 1 }, ...ALL },
    { say: "Hang it from four ropes, and each one holds a quarter.", size: "l", at: "r", set: { four: 0, cut: 1, pull: 12, tags: 1 }, frame: [-280, 236, 600, 690], tall: [-262, 0, 520, 940], tallRoom: [0, 0, 1, 0.85] },
    { say: "Now make the four ropes into one, running over wheels. Its loose end carries a quarter as well, and that is all the hand has to pull.", at: "l", set: { pull: 12, pile: 0, tags: 1 }, ...ALL },
    { say: "The pull is the same all along the rope. If one side of a wheel pulled harder, the wheel would turn until both sides matched.", at: "r", set: { pull: 12, pile: 0, tags: 1 }, frame: [70, -40, 340, 352], tall: [134, -60, 260, 420] },
    { say: "To raise the anvil one step, all four ropes above it must get one step shorter. So the hand pulls in four steps of rope.", at: "l", set: { pull: 360, pile: 0 }, ...ALL },
    { say: "Stand those four red steps side by side. Four ropes share the weight, so a quarter of the pull is enough, as long as it goes four times as far.", at: "l", set: { pull: 360 }, frame: [-250, 212, 700, 704], tall: [-150, 200, 560, 720], room: ALL.room, tallRoom: ALL.tallRoom },
  ],
  play: { say: "Pull the rope all the way down. Then switch to one rope, and see what the extra height costs the hand.", at: "l", buttons: "left", set: { pull: 200, tags: 1 }, frame: ALL.frame, tall: ALL.tall, room: ALL.room, tallRoom: [0, 0.07, 1, 0.755] },
  handles: [{ key: "pull", min: 0, max: 360, label: "How far the rope is pulled", from: 7, keeps: true, value: (s) => { const { n } = used(s), cm = (u) => Math.round(u * 0.15); return `The hand pulls with ${40 / n} kilograms and has pulled in ${cm(s.pull)} centimeters of rope. The anvil is ${cm(s.pull / n)} centimeters off the floor.`; }, at: (s, env) => FLAT.p(hold(change(s, env))), drag: (p, s) => FIST - (FLAT.p([hold(s)[0], 0, 0])[1] - p[1]) / FLAT.p([0, 0, -1])[1] }],
  buttons: [{ name: "one", label: "One rope", from: 7, lasts: 1, set: { one: 1, two: 0, four: 0 } }, { name: "two", label: "Two ropes", from: 7, lasts: 1, set: { one: 0, two: 1, four: 0 } }, { name: "four", label: "Four ropes", from: 7, lasts: 1, set: { one: 0, two: 0, four: 1 } }],
  draw(g, state, env) {
    const s = change(state, env), { look } = env, w = space(g, VIEW), { n, q } = used(s), rise = (s.pull / n) * tight(q), lift = 50 * tight(s.cut), foot = FLOOR + rise + lift, apart = smooth(phase(s.cut, 0.5, 0.8));
    floor(w, look, { x: [-300, 300], y: [-130, 130], z: FLOOR, layer: -3 });
    w.paint([0, 0, FLOOR], () => range(apart > 0 ? 4 : 1, (k) => { const x = apart > 0 ? lerp(0, strand(4, k), apart) : 0, half = lerp(118, 46, apart), up = rise + lift; g.poly(range(40, (i) => { const c = Math.cos((i / 40) * TAU), d = Math.sin((i / 40) * TAU); return w.p([x + 10 + up * 0.25 + half * Math.sign(c) * Math.abs(c) ** 0.5, 14 + up * 0.1 + 46 * Math.sign(d) * Math.abs(d) ** 0.5, FLOOR]); }), { fill: look.edge, alpha: 0.42 * (1 - up / 480) }); }), { layer: -2.9 });
    timber(w, look);
    anvil(w, look, foot, apart, 1 - phase(s.cut, 0.35, 0.5));
    reds(w, look, s, n, rise);
    for (const [key, m] of TACKLES) if (s[key] > 0.44 && !(m === 4 && s.cut > 0 && s.four < 0.8)) w.paint([0, 0, 0], () => tackle(g, look, m, s[key], s), { layer: B });
    if (s.cut > 0.3 || (s.cut > 0 && s.four > 0 && s.four < 0.8)) w.paint([0, 0, 0], () => ropes(g, look, s, lift), { layer: B });
    w.done();
    const [x, y, z] = hold(s); hand(g, look, { at: w.p([x + 1100 * (1 - phase(q, 0.6, 0.8)) ** 1.5, y, z]), pose: "grip", sleeve: 1400 });
  },
  notes: {
    answer: "The rope runs back and forth over the wheels, so four strands of it hold up the anvil and each strand carries a quarter. The wheels turn freely, so the pull is equal all along the rope, and the hand carries a quarter too. In return, it must pull in four times as much rope.",
    meet: [
      ["Cranes", "The hook hangs from several strands of the same steel cable. Count the strands above the hook and you know how many times lighter the pull on the cable is."],
      ["Sailboats", "The rope that pulls in the big sail runs back and forth between two sets of wheels, so one person can hold it against the wind."],
      ["Elevators", "In many of them the cable passes under a wheel on the car, so the motor pulls half as hard and moves twice as much cable."],
      ["Mountain rescue", "Rescuers run one rope back and forth through a few small wheels, so that a small team can raise a person on a stretcher."],
    ],
    number: ["4 to 1", "Each strand holds 10 of the anvil's 40 kilograms. Raising the anvil by one meter takes four meters of rope. Real wheels rub a little, so the hand pulls slightly more than a quarter."],
    wrong: ["Any pulley makes a load lighter.", "One wheel fixed to a beam only changes the direction of the pull. The load gets lighter for you when a wheel moves with it, because then more than one strand holds it up."],
    about: { name: "Pulley", wiki: "https://en.wikipedia.org/wiki/Pulley" }, see: ["mechanics/leverage", "mechanics/wheel-and-axle", "mechanics/capstan", "motion/action-and-reaction"],
  },
};

const eye = (w, look, [x, y, z], layer = 0) => hose(w, look, range(21, (i) => { const a = (i / 20) * TAU; return [x + 10 * Math.cos(a), y, z + 10 * Math.sin(a)]; }), { r: 3.4, color: look.steel, layer });
/** A round card on a rope: how many kilograms it is holding. */
const tag = (w, look, at, kg, alpha) => alpha > 0 && w.decal([at[0], at[1] - 10, at[2]], [1, 0, 0], [0, 0, -1], () => w.g.with({ alpha }, () => w.g.circle([0, 0], 29, { fill: look.cream, stroke: look.edge, width: 1.2 }).type(String(kg), [0, -4], 30, { fill: look.edge, weight: 600 }).type("kg", [0, 15.5], 14.5, { fill: look.edge, weight: 500 })), { layer: 0.6 });

/** The push. Beside the hand its width is one strand's share, and it has one piece for every strand: the rope pulled in. The same pieces, side by side, are the whole weight times the climb. */
function reds(w, look, s, n, rise) {
  if (rise < 5) return;
  const width = LOAD / n, band = (x, y, z, len, layer) => pushOn(w, look, [x, y, z], { from: [0, 0], to: [0, len], width, layer }), hx = hold(s)[0] + 13 + width / 2, tip = Math.min(width * 0.34, rise / 2);
  range(n, (k) => band(hx, 0, FIST - k * rise, rise, B - 1));
  range(n, (k) => { // from beside their strands the pieces come down in front of the anvil, then slide back under it
    const m = smooth(phase(s.pile, k * 0.08, 0.76 + k * 0.08)), down = phase(m, 0, 0.82), back = phase(m, 0.82, 1), under = -DEEP / 2 + 4;
    band(lerp(strand(n, k) + 13 + width / 2, (k - (n - 1) / 2) * width, down), back > 0 ? lerp(-105, under, back) : lerp(0, -105, down), lerp(-196 - rise, FLOOR + tip, down), -rise, back > 0 ? 0.5 : B + 1);
  });
}
/** The timber overhead, with a steel rod under it for the hooks. */
function timber(w, look) {
  const { g } = w, c = look.wood, x0 = -300, x1 = 400, z = 14, h = 58, y0 = -12, deep = 90;
  w.box({ at: [(x0 + x1) / 2, y0 + deep / 2, z], size: [x1 - x0, deep, h], color: c, layer: -1 });
  w.decal([x0, y0, z + h], [1, 0, 0], [0, 0, -1], () => {
    const L = x1 - x0, knot = (x) => 13 * Math.exp(-(((x - 480) / 60) ** 2)), grain = (i) => range(50, (k) => { const x = (L * k) / 49, v = 5 + i * 7.2; return [x, clamp(v + (v < 30 ? -1 : 1) * knot(x) * (1 - Math.abs(v - 30) / 34) + 1.6 * Math.sin(x * 0.012 + i), 2, h - 2)]; });
    g.line(range(8, grain), { stroke: shade(c, -0.4), width: 0.9, alpha: 0.6 }).ellipse([480, 30], 13, 5, { fill: shade(c, -0.45), alpha: 0.8 }).line([[1, 1.6], [L - 1, 1.6]], { stroke: shade(c, 0.5), width: 1.4, alpha: 0.8 });
  }, { layer: -0.98 });
  w.decal([x1, y0, z + h], [0, 1, 0], [0, 0, -1], () => g.with({ clip: [[0, 0], [deep, 0], [deep, h], [0, h]] }, () => g.line(range(7, (i) => range(30, (k) => polar(12 + i * 13, (k / 29) * TAU, [deep * 0.46, h * 0.9]))), { stroke: shade(c, -0.62), width: 0.9, alpha: 0.7 })), { layer: -0.97 });
  hose(w, look, ropeLine([x0 + 24, 0, -16], [x1 - 24, 0, -16], 40), { r: 4.6, color: look.steel, layer: -0.6 });
  for (const x of [-262, -139, 55, 212, 362]) w.box({ at: [x, 0, -25], size: [13, 12, 40], color: look.iron, layer: -0.5 });
}
/** The anvil, or its four equal quarters, each moved under its own rope. */
function anvil(w, look, z, apart, letters) {
  const { g } = w, iron = shade(look.iron, -0.28), one = (body, x, l) => {
    const flat = body.map(([a, b]) => [a, -b]), top = body.filter((p) => Math.abs(p[1] - TALL) < 0.01).map((p) => p[0]), a = Math.min(...top), b = Math.max(...top);
    w.extrude({ at: [x, -DEEP / 2, z], axis: "y", shape: flat, h: DEEP, color: iron, layer: l });
    w.decal([x, -DEEP / 2, z], [1, 0, 0], [0, 0, -1], () => { g.poly(flat, { fill: g.linear([-110, -TALL], [70, 10], [[0, shade(iron, 0.26)], [0.42, shade(iron, 0.06)], [1, shade(iron, -0.3)]]), stroke: look.edge, width: 1 }); if (top.length) g.line([[a + 1, -TALL + 1.8], [b - 1, -TALL + 1.8]], { stroke: shade(look.steel, 0.2), width: 1.6, alpha: 0.75 }); }, { layer: l + 0.04 });
    if (top.length) w.face([[a, -1], [b, -1], [b, 1], [a, 1]].map(([u, v]) => [x + u, (v * DEEP) / 2, z + TALL + 0.3]), { normal: [0, 0, 1], color: look.steel, solid: true, layer: l + 0.05 });
    if (b > 160 * K) w.decal([x + 132 * K, 0, z + TALL + 0.5], [1, 0, 0], [0, 1, 0], () => g.rect(-9, -9, 18, 18, { fill: shade(iron, -0.5) }).circle([22, 4], 6, { fill: shade(iron, -0.5) }), { layer: l + 0.06 }); // the square and round holes that smiths work through
  };
  const tip = (x, l) => w.lathe({ at: [x + HEEL, 0, z + 127 * K], axis: "x", turn: [["z", 180], ["y", -4]], profile: horn, n: 40, color: iron, gloss: 0.4, layer: l });
  if (apart < 0.01) { tip(-MID, 1); one(side, -MID, 1.1); return w.decal([-MID, -DEEP / 2 - 0.5, z + 76], [1, 0, 0], [0, 0, -1], () => g.type("40", [0, 0], 46, { fill: look.cream, weight: 600, alpha: letters }).type("kg", [0, 30], 19, { fill: look.cream, weight: 500, alpha: letters }), { layer: 1.4 }); }
  quarters.forEach(({ body, mid }, i) => { const x = lerp(-MID, strand(4, i) - mid, apart); if (!i) tip(x, 1); one(body, x, 1.1 + i * 0.1); });
}
/** Points every 9 units along a path, counted from its tied end, so the marks on the rope move with the rope. */
function even(path) { const out = [path[0]]; let left = 9; for (let i = 1; i < path.length; i++) { let a = path[i - 1]; const b = path[i]; for (let d; (d = Math.hypot(b[0] - a[0], b[2] - a[2])) >= left; left = 9) { a = a.map((v, k) => lerp(v, b[k], left / d)); out.push(a); } left -= Math.hypot(b[0] - a[0], b[2] - a[2]); } return out; }
/** A whole tackle with n strands: the wheels, the rope from its tied end to the hand, and the sling for the anvil. */
function tackle(g, look, n, q, s) {
  const w = space(g, { ...VIEW, at: [0, -away(q)] }), pull = s.pull * tight(q), rise = pull / n, foot = FLOOR + rise, r = wheelR(n), apex = foot + TALL + SLING, low = apex + r + (n === 4 ? 90 : 68), top = -(r + 66), end = [(n + 1) * r, 0, FIST - pull], tied = n === 1 ? [0, 0, apex + 8] : [strand(n, 0), 0, -30];
  const wheels = range(n, (k) => ({ up: n === 1 || k % 2 === 1, x: (2 * k + 2 - n) * r })), path = [tied]; // in order, from the tied end to the hand
  wheels.forEach(({ up, x }, k) => { const at = [x, 0, up ? top : low], t = up ? 1 : -1; block(w, look, { at, r, angle: (t * (k + 1) * rise) / r, hook: t }); path.push([x - r, 0, at[2]], ...range(40, (i) => spot(at, r, Math.PI + (t * Math.PI * (i + 1)) / 40))); });
  path.push([end[0], 0, end[2] - 130]);
  const pts = even(path); rope(w, look, pts, { layer: 0.05 });
  for (let i = 11; i < pts.length - 3; i += 22) hose(w, look, pts.slice(i, i + 3), { r: 8.6, color: look.iron, layer: 0.06 });
  whip(w, look, end);
  if (n > 1) eye(w, look, [tied[0], 0, -22]);
  sling(w, look, apex, n === 4 && 4 * r + 40, q);
  const kg = 40 / n, seen = s.tags * tight(q), mid = (top + low) / 2 + 6; range(n, (k) => tag(w, look, [strand(n, k), 0, n === 1 ? (top + apex) / 2 : mid], kg, seen)); tag(w, look, [end[0], 0, n === 1 ? (top + end[2]) / 2 + 30 : Math.max(mid, end[2] + 84)], kg, seen);
  w.done();
}
/** Twine around the loose end, so that the rope doesn't come undone. */
const whip = (w, look, [x, y, z]) => hose(w, look, ropeLine([x, y, z - 102], [x, y, z - 122], 5), { r: 8.7, color: shade(look.wood, 0.12), twist: 1, layer: 0.07 });
/** What takes hold of the anvil: a sling with two legs, under a bar if there are two wheels to hang it from. It hangs limp until its eyes are on the anvil. */
function sling(w, look, apex, bar, q) {
  if (bar) { w.box({ at: [0, 0, apex + 8], size: [bar, 20, 22], color: look.iron, layer: -0.3 }); hose(w, look, ropeLine([0, 0, apex + 12], [0, 0, apex - 4]), { r: 5, color: look.steel, layer: -0.4 }); }
  const legs = 64 * K * smooth(phase(q, 0.72, 0.8)), leg = Math.hypot(64 * K, SLING - 14), z = apex - 6 - Math.sqrt(leg * leg - legs * legs);
  hose(w, look, [[-legs, 0, z], [0, 0, apex - 6], [legs, 0, z]], { r: 5, layer: -0.6 }); eye(w, look, [0, 0, apex - 2], 0.3); for (const x of [-legs, legs]) eye(w, look, [x, 0, z - 3], -0.55);
}
/** Four ropes, each with its own quarter of the anvil. As the tackle of four comes into use (t) they become one: their ends draw back, wheels come down between them, and each end runs around a wheel until it meets the next. */
function ropes(g, look, s, lift) {
  const t = s.four, v = (up) => space(g, { ...VIEW, at: [0, -up] }), w = v(t > 0 ? 0 : away(s.cut, 0.3) - 50 + lift), r = wheelR(4), up = t > 0 ? lift : 50, apex = FLOOR + TALL + SLING, low = apex + r + 90, top = -(r + 66), Q = Math.PI / 2;
  const down = 1000 * (1 - phase(t, 0.08, 0.52)) ** 2, high = 800 * (1 - phase(t, 0.3, 0.6)) ** 2; // the lower wheels come first, the upper ones after them
  if (t > 0) for (const [far, ks] of [[down, [0, 2]], [high, [1, 3]]]) if (far < 900) { const u = v(far); for (const k of ks) block(u, look, { at: [(2 * k - 2) * r, 0, k % 2 ? top : low], r, hook: k % 2 ? 1 : -1 }); if (ks[0] === 0) sling(u, look, apex, 4 * r + 40, t); u.done(); }
  // the one rope they turn into, measured from its tied end. Only the pieces that are there already are drawn
  const path = [[strand(4, 0), 0, -30]], ends = [], len = [0]; range(4, (k) => { const over = k % 2, at = [(2 * k - 2) * r, 0, over ? top : low], d = over ? 1 : -1; path.push([at[0] - r, 0, at[2]], ...range(40, (i) => spot(at, r, Math.PI + (d * Math.PI * (i + 1)) / 40))); });
  path.push([5 * r, 0, FIST - 130]); const pts = even(path); let sum = 0; for (const l of [low + 30, ...range(3, () => low - top), 0]) { sum += Math.abs(l); ends.push([len.at(-1), sum]); sum += Math.PI * r; len.push(sum); }
  const last = (pts.length - 1) * 9, near = (q) => { const i = clamp(q / 9, 0, pts.length - 1), a = Math.floor(i), b = Math.min(pts.length - 1, a + 1); return pts[a].map((c, j) => lerp(c, pts[b][j], i - a)); };
  const lowTurn = Q * r * phase(t, 0.48, 0.7), topTurn = Q * r * phase(t, 0.56, 0.76), over = Math.PI * r * phase(t, 0.56, 0.72), fall = phase(t, 0.7, 0.8), back = phase(t, 0.2, 0.44), draw = phase(t, 0.4, 0.58);
  range(4, (k) => {
    const x = strand(4, k), [a, b] = ends[k], even4 = k % 2 === 0, from = Math.max(0, a - (k ? (even4 ? topTurn : lowTurn) : 0)), to = k === 3 ? b + over + (last - b - Math.PI * r) * fall : b + (even4 ? lowTurn : topTurn), i0 = Math.ceil(from / 9 + 0.01), i1 = Math.floor(to / 9 - 0.01);
    rope(w, look, [near(from), ...pts.slice(i0, i1 + 1), near(to)], { layer: 0.05, first: i0 - 1 });
    for (let i = 11; i < pts.length - 3; i += 22) if (i * 9 >= from && i * 9 + 18 <= to) hose(w, look, pts.slice(i, i + 3), { r: 8.6, color: look.iron, layer: 0.06 });
    // above and below the wheels, the loose lengths that draw back, each with the eye at its end
    const foot = lerp(FLOOR + up + (k ? TALL : 150 * K) + 5, low, back), head = k ? lerp(-22, top, draw) : -22, tail = (z0, z1) => Math.abs(z1 - z0) > 9 && rope(w, look, ropeLine([x, 0, z0], [x, 0, z1]), { layer: 0.04 });
    tail(low, foot + 9); if (k) tail(top, head - 6);
    const eyeAt = (q) => { const [ex, , ez] = near(q); return [ex, 0, ez]; }, lowEnd = back < 1 ? [x, 0, foot] : eyeAt(even4 ? to : from), topEnd = !k || draw < 1 ? [x, 0, head] : eyeAt(even4 ? from : to);
    if (t < 0.7) eye(w, look, lowEnd, 0.08); if (!k) eye(w, look, topEnd); else if (t < (k === 3 ? 0.64 : 0.76)) eye(w, look, topEnd, 0.08);
    tag(w, look, [x, 0, FLOOR + TALL + 210], 10, s.tags * tight(s.cut));
  });
  if (fall > 0.6) whip(w, look, [5 * r, 0, near(last - (last - ends[3][1] - Math.PI * r) * (1 - fall))[2] + 130]);
  w.done();
}
