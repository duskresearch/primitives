import { TAU, clamp, lerp, part, phase, polar, rad, range } from "../../engine/math.mjs";
import { add3, space, unit3 } from "../../engine/solid.mjs";
import { alpha as clear, shade } from "../../engine/color.mjs";

// A toy house on a hill, put together in five steps, and a rack that keeps one card for each step.
// The rim of the rack is z = 0. A card is 60 thick, and the spring gives by 60 for every card, so the top card always stands right on the rim.
const T = 60, W = 300, D = 180, FLOOR = -600, FOOT = FLOOR - 44, UP = 260, STEPS = ["HILL", "HOUSE", "ROOF", "CHIMNEY", "BIRD"], COLORS = (k) => [k.pine, k.blue, k.copper, k.cream, k.signal];
/** n cards, where 4.4 means the fifth card is 40 percent of the way down. Where the platform is, and how high each card stands. */
const rack = (n) => {
  const K = Math.ceil(n - 0.0015), f = K ? n - (K - 1) : 1, h = UP * (1 - f), sink = K > 1 ? Math.max(0, T - h) : 0, floor = -T * Math.max(0, K - 2) - sink, z = range(K - 1, (i) => floor + T * i);
  if (K) z.push(h); // the card on the move touches the pile when it is one card above its place
  return { K, f, floor: K > 1 ? floor : 0, z, h };
};
// The house stands on the same floor as the rack: to its left, or a long way behind it on a phone, which puts it higher on the page. The bird ends up level with the top card.
const place = (tall) => (tall ? [-990, 2032] : [-860, 0]), STUD = 124, BLANK = { look: { ink: "#000", edge: "#000" } };
const block = (x0, x1, y0, y1, z0, z1) => [x0, x1].flatMap((x) => [y0, y1].flatMap((y) => [[x, y, z0], [x, y, z1]])), RACK = block(-235, 235, -165, 165, FOOT, 0), pile = (z0, z1) => block(-W / 2, W / 2, -D / 2, D / 2, z0, z1);
const yard = (tall, r = 448, z = 80) => { const [x, y] = place(tall); return [...range(12, (i) => [...polar(r, (i / 12) * TAU, [x, y]), FOOT]), [x + 89, y, z], [x - 60, y, z]]; }, house = (tall, z0, z1, x0 = -170, x1 = 170) => { const [x, y] = place(tall); return block(x + x0, x + x1, y - 130, y + 130, z0, z1); };
/** The frame that holds these points in space, seen from here. */
const see = (yaw, pitch, pts) => { const w = space(BLANK, { yaw, pitch }), q = pts.map(w.p), xs = q.map((p) => p[0]), ys = q.map((p) => p[1]), x = Math.min(...xs), y = Math.min(...ys); return [x, y, Math.max(...xs) - x, Math.max(...ys) - y]; };
const beat = (say, at, [yaw, pitch], wide, tall, set, rest) => ({ say, at, set: { yaw, pitch, ...set }, frame: see(yaw, pitch, wide), tall: see(yaw, pitch, tall), ...rest });
const VIEW = [-26, 23], BOTH = [...yard(0), ...RACK, ...pile(0, 60)], TALL = [...yard(1), ...RACK], WIDE = { room: [0.04, 0.13, 0.98, 0.975], tallRoom: [0.04, 0.2, 0.96, 0.975] };

export default {
  ask: "How does undo always know which step to take back?",
  thumb: 0, strip: [2, 3, 4, 6],
  opening: { yaw: -26, pitch: 23, n: 0, pic: 1, gone: 0, bare: 0 },
  title: beat(undefined, "bl", [-30, 30], [...RACK, ...pile(0, 214)], [...RACK, ...pile(0, 214)], { n: 4.4, pic: 0, bare: 1 }, { room: [0.44, 0.13, 0.86, 0.965], tallRoom: [0.08, 0.12, 0.92, 0.66] }),
  beats: [
    beat("Put down a hill, and a card that says so goes into the rack.", "tl", VIEW, BOTH, TALL, { n: 1 }, WIDE),
    beat("Then a house, a roof, a chimney and a red bird. Every step leaves its card on top of the card before.", "tr", VIEW, BOTH, TALL, { n: 5 }, WIDE),
    beat("The cards sit on a spring. Each new one pushes the others down, so the only card in reach is the one on top.", "l", [-24, 26], block(-210, 210, -140, 140, -436, 60), [...RACK, ...pile(0, 60)], { n: 5, pic: 0 }, { flood: "pine", room: [0.36, 0.14, 0.98, 1], tallRoom: [0.05, 0.12, 0.95, 0.8] }),
    beat("Undo takes that top card and wipes out the step written on it. Last in, first out. A pile that works this way is called a stack.", "tr", VIEW, [...house(0, -200, 266), ...pile(-300, 198)], [...TALL, ...house(1, 0, 266)], { n: 4.47 }, { room: [0.06, 0.17, 0.95, 1], tallRoom: WIDE.tallRoom }),
    beat("Undo twice more, and the chimney goes, then the roof.", "tl", VIEW, BOTH, TALL, { n: 2 }, WIDE),
    beat("Take the house away first, and everything built on it hangs in the air.", "l", VIEW, yard(0), yard(1), { n: 7, gone: 1 }, { size: "l", flood: "cream", room: [0.4, 0.13, 0.98, 0.97], tallRoom: [0.04, 0.1, 0.96, 0.78] }),
    beat("Undo never has to choose. The card on top is always the newest step, and that is the only one with nothing resting on it.", "tr", VIEW, [...house(0, -160, 80), ...pile(-160, 60)], TALL, { n: 5 }, { flood: "cream", room: [0.06, 0.17, 0.95, 0.72], tallRoom: WIDE.tallRoom }),
  ],
  play: beat("Pull cards out. Try to lose the roof, not the chimney.", "tr", VIEW, [...BOTH, ...pile(0, 320)], TALL, { n: 5 }, { room: [0.02, 0.19, 0.925, 0.98], tallRoom: [0.04, 0.17, 0.96, 0.835] }),
  buttons: [{ name: "build", label: "Build it again", from: 8, lasts: 4, set: { n: 5 }, says: "The house stands on its hill again, and all five cards are back in the rack with the bird on top" }],
  handles: [{ key: "n", min: 0, max: 5, label: "Cards in the rack, from 0 to 5", from: 8, value: (s, env) => { const n = Math.round(count(s, env)); return n ? `${n} ${n > 1 ? "cards" : "card"} in the rack, ${STEPS[n - 1].toLowerCase()} on top` : "The rack is empty, and so is the base"; },
    at: (s, env) => { const w = space(BLANK, { yaw: s.yaw, pitch: s.pitch }), r = rack(count(s, env)); return w.p([STUD + aside(w, r, env), -D / 2, r.K ? r.z.at(-1) + T / 2 : 8]); },
    // the card in hand follows the pointer. Let go at the top, and the grip waits on the next card
    drag: (p, s) => { const w = space(BLANK, { yaw: s.yaw, pitch: s.pitch }), low = w.p([STUD, -D / 2, 0])[1], z = (low - p[1]) / Math.cos(rad(s.pitch)) - T / 2, K = Math.ceil(s.n - 0.0015), c = s.n - K > 0.0004 && z > UP * 0.6 ? K + 1 : K; return c < 1 ? s.n : c - 1 + clamp(1 - z / UP, 0.001, 1); } }],
  draw(g, s, env) {
    // on a phone that lies on its side the drawing keeps clear of the words above it
    const { tall, thumb, h, pos = 0, px, view: [x, , x1, y1] } = env, low = tall || thumb || !(h < 480) ? 0 : 1, near = (i) => low * (1 - phase(Math.abs(pos - i), 0.4, 0.95)), k = 1 - 0.18 * near(2);
    g.with({ at: [((x + x1) / 2) * (1 - k), y1 * (1 - k) + 30 * px * near(7)], scale: k }, () => scene(g, s, env));
  },
  notes: {
    answer: "Every step you take is written down and laid on top of a pile, and undo takes the top one. That is a stack, a data structure with one rule: last in, first out. The newest step is always the one in reach. It is also the right one to take back first, because later steps can be built on earlier ones.",
    meet: [
      ["The back button", "Each page you open goes on a stack. Going back takes the top page off and shows the one below."],
      ["Socks and shoes", "Socks go on first and shoes go on last, so the shoes have to come off first."],
      ["Inside every program", "When a program stops one job to do a smaller one, it puts its place on a stack. When the small job is done, the top of the stack says where to go on."],
      ["Cafeterias", "Spring-loaded wells in the counter hold a pile of trays at the same height. The last tray washed is the first one taken."],
    ],
    number: ["100", "steps are as many as Excel takes back, unless you change its settings. After that, every new card pushes the oldest one out at the bottom."],
    wrong: ["However far you undo, redo can bring it all back.", "Only until you do something new. The steps you undid wait on a second stack, and in most programs a new step throws that stack away."],
    about: { name: "Stack (abstract data type)", wiki: "https://en.wikipedia.org/wiki/Stack_(abstract_data_type)" }, see: ["computing/queue", "language/recursion", "mechanics/spring"],
  },
};
function scene(g, s, env) {
    const { look } = env, n = count(s, env), r = rack(n), view = { yaw: s.yaw, pitch: s.pitch };
    if (s.pic > 0) toy(space(g, view), look, s, env, s.bare ? Math.min(n, 1) : n);
    // the rack leaves the page to the right before the house does
    const w = space(g, view), o = w.p([0, 0, 0]), q = w.p([1700 * phase(s.gone, 0.5, 1) ** 2, 0, 0]);
    if (s.gone < 1) g.with({ at: [q[0] - o[0], q[1] - o[1]] }, () => { machine(w, look, r); const x = aside(w, r, env); r.z.forEach((z, i) => { const top = i === r.K - 1; card(w, look, i, z, top ? x : 0, top && z > UP * 0.42 ? 5 : 2, i === r.K - 2 && x < W ? r.h - z - T : 0, x); }); w.done(); });
  }
/** How many cards are in. On the way to the second screen they are all down before its words arrive. */
const count = (s, env) => { const f = (env.pos ?? 0) - 1; return Math.min(5, env.hands && env.since.build < 3.4 ? env.since.build * 1.5 : f > 0 && f < 1 ? lerp(1, 5, part(f, 0.03, 0.6)) : s.n); };
/** A card that has been lifted clear of the rack slides off the page to the right, and comes in the same way. */
const aside = (w, r, env) => { const u = clamp((r.K ? 1 - r.f - 0.62 : 0) / 0.38), [o, x] = [[0, 0, 0], [1, 0, 0]].map((q) => w.p(q)[0]); return u ? u ** 1.8 * Math.max(500, ((env.view?.[2] ?? 900) - o) / (x - o) + 240) : 0; };

/** One card: a painted block with its name on the front edge and a small picture on top. gap: how high the next card hangs over it, so that its shadow falls here. */
function card(w, look, i, z, x, layer, gap) {
  const { g } = w, c = COLORS(look)[i], light = i === 3, base = [x, 0, z], alpha = 1;
  w.box({ at: base, size: [W, D, T], color: c, layer, depth: -i * 10, width: 1.2 });
  const face = [x, -D / 2, z + T / 2], top = [x, 0, z + T];
  w.decal(face, [1, 0, 0], [0, 0, -1], () => { g.rect(-W / 2 + 8, -T / 2 + 8, W - 16, T - 16, { stroke: shade(c, light ? -0.25 : 0.35), width: 0.9, r: 4, alpha: alpha * 0.8 }).type(STEPS[i], [0, 3], 33, { fill: light ? look.ink : look.cream, weight: 550, track: 3, alpha }); for (const k of [-1, 1]) g.circle([k * STUD, 0], 9, { fill: g.radial([k * STUD, 0], 9.5, [[0, shade(look.copper, 0.6)], [0.55, look.copper], [1, shade(look.copper, -0.35)]], [k * STUD - 3, -4]), stroke: look.edge, width: 0.9, alpha }); }, { layer, nudge: -i * 10 - 1 - w.depth(face) });
  w.decal(top, [1, 0, 0], [0, -1, 0], () => g.with({ alpha }, () => { g.rect(-W / 2 + 10, -D / 2 + 10, W - 20, D - 20, { fill: shade(c, light ? -0.08 : 0.26), stroke: shade(c, -0.4), width: 0.9, r: 6 }); g.with({ clip: [[-W / 2 + 11, -D / 2 + 11], [W / 2 - 11, -D / 2 + 11], [W / 2 - 11, D / 2 - 11], [-W / 2 + 11, D / 2 - 11]] }, () => icon(g, look, i)); if (gap > 2) g.with({ clip: [[-W / 2, -D / 2], [W / 2, -D / 2], [W / 2, D / 2], [-W / 2, D / 2]] }, () => { for (const k of [0, 1, 2]) g.rect(-W / 2 + gap * 0.3 + k * gap * 0.05, -D / 2 + gap * 0.24 + k * gap * 0.05, W - k * gap * 0.1, D - k * gap * 0.1, { fill: look.shadow, alpha: 0.06, r: 4 }); }); }), { layer, nudge: -i * 10 - 2 - w.depth(top) });
}

/** A soft shadow under a block on the floor. */
const soft = (w, look, [x0, x1, y0, y1]) => w.paint([0, 0, FOOT], () => { for (let i = 0; i < 12; i++) w.g.poly([[x1, y0, -90], [x1, y1, 0], [x0, y1, 90], [x0, y0, 180]].flatMap(([x, y, a]) => range(5, (k) => { const [u, v] = polar(3 + i * 6, rad(a + k * 22.5), [x + 16, y - 26]); return w.p([u, v, FOOT]); })), { fill: look.shadow, alpha: 0.037 }); }, { layer: -1 });
/** The rack, with its front cut away: walls, a platform and the spring that holds it up. */
function machine(w, look, r) {
  const { g } = w, plum = look.plum, wall = 40, X = W / 2 + 10, Y = D / 2 + 10, H = -FLOOR - 18, cutAt = -D / 2 - 4, back = Y + 30;
  soft(w, look, [-235, 235, -165, 165]);
  w.box({ at: [0, 0, FOOT], size: [2 * X + 150, 2 * Y + 130, 44], color: plum, layer: -0.5, width: 1.3 }).decal([0, -Y - 65, FOOT + 22], [1, 0, 0], [0, 0, -1], () => g.rect(-X - 66, -13, 2 * X + 132, 26, { stroke: shade(plum, 0.4), width: 0.9, alpha: 0.75, r: 5 }), { layer: -0.4 });
  w.box({ at: [0, Y + 15, FLOOR], size: [2 * X + 2 * wall, 30, H], color: shade(plum, -0.5), layer: 0, depth: 10 });
  const side = (k, layer) => { w.box({ at: [k * (X + wall / 2), (back + cutAt) / 2, FLOOR], size: [wall, back - cutAt, H], color: plum, layer, width: 1.2 });
    const cut = [k * (X + wall / 2), cutAt, FLOOR + H / 2]; w.decal(cut, [1, 0, 0], [0, 0, -1], () => { const q = [[-wall / 2, -H / 2], [wall / 2, -H / 2], [wall / 2, H / 2], [-wall / 2, H / 2]]; g.poly(q, { fill: shade(plum, 0.35), stroke: look.edge, width: 1.2 }).hatch(q, { gap: 15, stroke: shade(plum, -0.45), width: 1, alpha: 0.8 }); }, { layer, nudge: -400 }); };
  side(-1, 0.2); side(1, 3);
  // a copper rim, cut away at the front like the walls
  const o = X + wall + 8, q = Y + 38, rim = (shape, layer) => w.extrude({ shape, h: 18, at: [0, 0, -18], color: look.copper, layer, gloss: 0.2, width: 1.2 }), f = cutAt;
  rim([[-o, f], [-X, f], [-X, Y], [X, Y], [o, q], [-o, q]], 0.4); rim([[X, f], [o, f], [o, q], [X, Y]], 4);
  coil(w, look, FLOOR + 9, r.floor - 25);
  w.box({ at: [0, 0, r.floor - 16], size: [W + 8, D + 8, 16], color: look.copper, layer: 1.5, depth: 0 });
}
/** The spring: eight turns between two flat ones, as a real one is made. Far halves first, then near ones, meeting where a turn is widest. */
function coil(w, look, z0, z1) {
  const { g } = w, R = 8.5, c = shade(look.copper, 0.12), [o, x, y] = [[0, 0, 0], [1, 0, 0], [0, 1, 0]].map((q) => w.p(q)[0]), a0 = Math.atan2(62 * (y - o), 88 * (x - o));
  const at = (u) => { const a = a0 + u * TAU; return [88 * Math.cos(a), 62 * Math.sin(a), lerp(z0, z1, clamp((u - 0.8) / 8.4))]; }, bent = shade(c, -0.24);
  w.paint([0, 0, z0], () => { for (const near of [0, 1]) for (let h = near; h < 20; h += 2) {
    const q = range(21, (i) => w.p(at((h + i / 20) / 2))), across = (list) => g.linear(q[0], q[20], list), mid = shade(c, near ? 0.04 : -0.42), shine = shade(c, 0.5);
    g.line(q, { stroke: look.edge, thick: 2 * R + 2.4 * g.px, cap: "butt" }).line(q, { stroke: across([[0, bent], [0.3, mid], [0.7, mid], [1, bent]]), thick: 2 * R, cap: "round" });
    if (near) g.line(q.map(([x, y]) => [x, y - R * 0.36]), { stroke: across([[0, clear(shine, 0)], [0.25, clear(shine, 0.9)], [0.7, clear(shine, 0.7)], [0.96, clear(shine, 0)]]), thick: R * 0.42, cap: "butt" });
  } }, { layer: 1 });
}

// ---- The toy: five painted blocks on a round base. Heights are measured from the floor.
const BASE = 42, HILL = [[430, 0], [425, 26], [406, 58], [368, 94], [314, 128], [252, 153], [204, 168], [188, 174], [0, 175]], TOP = BASE + 175, WALL = 180, EAVE = TOP + WALL, RIDGE = 135, HALF = 128, STACK = 205;
const slope = (r) => { const i = HILL.findIndex(([q], k) => k && q <= r), [r0, z0] = HILL[i - 1], [r1, z1] = HILL[i]; return { z: lerp(z0, z1, (r0 - r) / (r0 - r1)), k: (z1 - z0) / (r0 - r1) }; }; // height and steepness of the hill at this distance from its middle
const spline = (pts, m = 6) => pts.flatMap((p, i) => { const N = pts.length, a = pts[(i + N - 1) % N], b = pts[(i + 1) % N], c = pts[(i + 2) % N], d = p[2] ? [0, 0] : [(b[0] - a[0]) / 2, (b[1] - a[1]) / 2], e = b[2] ? [0, 0] : [(c[0] - p[0]) / 2, (c[1] - p[1]) / 2]; return range(m, (j) => { const t = j / m, t2 = t * t, t3 = t2 * t; return [0, 1].map((k) => (2 * t3 - 3 * t2 + 1) * p[k] + (t3 - 2 * t2 + t) * d[k] + (3 * t2 - 2 * t3) * b[k] + (t3 - t2) * e[k]); }); }); // a third entry of 1 marks a corner
const BIRD = spline([[-64, 57, 1], [-44, 66, 1], [-37, 79], [-21, 88], [-1, 80], [22, 63], [46, 47], [90, 36, 1], [87, 23, 1], [48, 26], [28, 15], [2, 8], [-26, 14], [-44, 33], [-47, 48], [-43, 53, 1]]), WING = spline([[-14, 54, 1], [8, 58], [34, 48], [62, 31, 1], [30, 25], [4, 32]]);

/** The five blocks. Each one comes down from above as its card goes into the rack, and leaves the same way. */
function toy(w, look, s, env, n) {
  const { g } = w, [sx, sy] = place(env.tall), off = 2200 * (env.tall ? phase(1 - s.pic, 0, 0.5) : 1 - s.pic) /* on a phone it is gone before it would pass behind the words */, at = (x, y, z) => [sx + x - off, sy + y, FOOT + z], up = range(5, (i) => (i ? 1250 : 1900) * (1 - clamp(n - i)) ** 3), on = (i) => n > i, thin = { stroke: look.edge, width: 1.2 };
  w.shadow(at(30, -50, 0), 590, 590, 0.55).cylinder({ at: at(0, 0, 0), r: 440, h: 32, n: 110, color: look.plum, layer: 0, width: 1.3 }).cylinder({ at: at(0, 0, 32), r: 449, h: 10, n: 110, color: look.copper, layer: 0.1, width: 1.2 });
  if (on(0)) hill(w, look, (x, y, z) => at(x, y, BASE + z + up[0]));
  if (on(1)) {
    const x0 = 1700 * phase(s.gone, 0.62, 1) ** 2, z = TOP + up[1], c = look.blue, roof = phase(n - 2, 0.7, 1) * (1 - phase(s.gone, 0.62, 0.8)), boards = (a, b) => g.line(range(8, (k) => [[a, -70 + k * 20], [b, -70 + k * 20]]), { stroke: shade(c, -0.34), width: 0.8, alpha: 0.7 });
    const pane = (x, y) => g.rect(x - 34, y - 38, 68, 76, { fill: look.cream, ...thin }).rect(x - 27, y - 31, 54, 62, { fill: g.linear([x - 27, y - 31], [x + 27, y + 31], [[0, shade(look.amber, 0.45)], [1, look.amber]]), stroke: shade(look.cream, -0.5), width: 0.9 }).line([[[x, y - 31], [x, y + 31]], [[x - 27, y], [x + 27, y]]], { stroke: look.cream, thick: 6, cap: "butt" });
    if (up[1] < 1 && !x0) w.face([[-135, -95], [-118, -116], [152, -116], [152, 74], [135, 95], [135, -95]].map(([x, y]) => at(x, y, TOP + 0.5)), { fill: look.shadow, alpha: 0.3, edge: null, layer: 1.9 });
    w.box({ at: at(x0, 0, z), size: [270, 190, WALL], color: c, layer: 2, width: 1.3 });
    w.decal(at(x0, -95, z + WALL / 2), [1, 0, 0], [0, 0, -1], () => { boards(-134, 134); pane(-82, -12); pane(82, -12); g.rect(-30, -26, 60, 116, { fill: look.cream, ...thin }).rect(-23, -19, 46, 109, { fill: look.plum, stroke: shade(look.cream, -0.5), width: 0.9 }).circle([14, 38], 4, { fill: look.amber, stroke: look.edge, width: 0.7 }).rect(-134, -90, 268, 20, { fill: look.shadow, alpha: 0.4 * roof }); }, { layer: 2.1 });
    w.decal(at(x0 + 135, 0, z + WALL / 2), [0, 1, 0], [0, 0, -1], () => { boards(-94, 94); pane(0, -12); g.rect(-94, -90, 188, 90 + 90, { fill: look.shadow, alpha: 0.22 }).rect(-94, -90, 188, 10, { fill: look.shadow, alpha: 0.35 * roof }); }, { layer: 2.1 });
    if (roof < 1) w.decal(at(x0, 0, z + WALL), [1, 0, 0], [0, -1, 0], () => g.rect(-119, -79, 238, 158, { fill: shade(c, -0.45), ...thin }).rect(-119, -58, 220, 137, { fill: look.cream, stroke: null }).line([[-119, -58], [101, -58], [101, 79]], { stroke: look.edge, width: 0.9 }).line(range(6, (k) => [[-119, -36 + k * 22], [101, -36 + k * 22]]), { stroke: shade(look.cream, -0.4), width: 0.8 }), { layer: 2.1 });
    // what hangs in the air drops its shadow on the bare hill
    if (s.gone > 0.6) for (let k = 0; k < 8; k++) w.face([[1, -1, -90], [1, 1, 0], [-1, 1, 90], [-1, -1, 180]].flatMap(([a, b, t]) => range(5, (i) => { const [u, v] = polar(44 - k * 4, rad(t + i * 22.5), [22 + a * (92 - k * 5), -14 + b * (52 - k * 5)]); return at(u, v, TOP + 0.6 + k * 0.05); })), { fill: look.shadow, alpha: 0.05 * phase(s.gone, 0.68, 0.98), edge: null, layer: 1.9 + k * 0.005 });
    if (s.gone > 0) { const b = [[-135, -95], [135, -95], [135, 95]], q = (p, h) => at(p[0], p[1], TOP + h); w.line([[q(b[0], 0), q(b[1], 0)], [q(b[1], 0), q(b[2], 0)], ...b.map((p) => [q(p, 0), q(p, WALL)]), [q(b[0], WALL), q(b[1], WALL)], [q(b[1], WALL), q(b[2], WALL)]], { stroke: look.ink, width: 1.6, dash: [6, 7], alpha: 0.75 * phase(s.gone, 0.7, 0.95), layer: 1.95 }); }
  }
  if (on(2)) {
    const z = EAVE + up[2], c = look.copper, down = unit3([0, -HALF, -RIDGE]), L = Math.hypot(HALF, RIDGE);
    w.extrude({ axis: "x", shape: [[0, -HALF], [0, HALF], [-RIDGE, 0]], h: 320, at: at(-160, 0, z), color: c, layer: 3, width: 1.3 });
    w.decal(at(0, 0, z + RIDGE), [1, 0, 0], down, () => { for (let r = 0; r < 7; r++) { const y = 20 + r * 25, k = r % 2 ? 0 : 0.5; g.line(range(15 * 6 + 1, (i) => { const u = i / 6; return [-160 + (u - k + 0.25) * 21.9, y + 9 * Math.sqrt(Math.max(0, 1 - (2 * (u % 1) - 1) ** 2))]; }).filter(([x]) => Math.abs(x) <= 160), { stroke: shade(c, -0.42), width: 1, alpha: 0.85 }); } g.rect(-160, 0, 320, 9, { fill: shade(c, 0.3), stroke: shade(c, -0.5), width: 0.9 }).rect(-160, L - 6, 320, 6, { fill: shade(c, -0.25) }); }, { layer: 3.1 });
    w.decal(at(160, 0, z + 46), [0, 1, 0], [0, 0, -1], () => g.circle([0, 0], 25, { fill: look.cream, ...thin }).circle([0, 0], 18, { fill: look.amber, stroke: shade(look.cream, -0.5), width: 0.9 }).line([[[0, -18], [0, 18]], [[-18, 0], [18, 0]]], { stroke: look.cream, thick: 4.5, cap: "butt" }).circle([0, 0], 25, { fill: look.shadow, alpha: 0.22 }), { layer: 3.1 });
  }
  if (on(3)) {
    const z = EAVE + up[3], c = look.cream, y0 = -68, y1 = -10, h = (y) => RIDGE * (1 - Math.abs(y) / HALF), brick = (a, b, top, foot) => { for (let r = 0; r < 9; r++) { const y = top + r * 15; g.line([[a, y], [b, y]], { stroke: shade(c, -0.45), width: 0.9 }); for (let x = a + (r % 2 ? 10 : 20); x < b; x += 20) if (y + 15 <= foot(x)) g.line([[x, y], [x, y + 15]], { stroke: shade(c, -0.45), width: 0.9 }); } };
    w.extrude({ axis: "x", shape: [[-h(y0), y0], [-h(y1), y1], [-STACK, y1], [-STACK, y0]], h: 58, at: at(60, 0, z), color: c, layer: 4, width: 1.2 });
    w.decal(at(89, y0, z + STACK), [1, 0, 0], [0, 0, -1], () => g.with({ clip: [[-29, 0], [29, 0], [29, STACK - h(y0)], [-29, STACK - h(y0)]] }, () => brick(-29, 29, 0, () => 999)), { layer: 4.1 });
    w.decal(at(118, (y0 + y1) / 2, z + STACK), [0, 1, 0], [0, 0, -1], () => g.with({ clip: [[-29, 0], [29, 0], [29, STACK - h(y1)], [-29, STACK - h(y0)]] }, () => brick(-29, 29, 0, () => 999)), { layer: 4.1 });
    w.box({ at: at(89, (y0 + y1) / 2, z + STACK), size: [76, 76, 15], color: c, layer: 4.2, width: 1.2 }).face([[-20, -20], [20, -20], [20, 20], [-20, 20]].map(([x, y]) => at(89 + x, (y0 + y1) / 2 + y, z + STACK + 15)), { fill: shade(c, -0.72), layer: 4.3, width: 0.9 });
  }
  if (on(4)) {
    const o = at(84, -62, EAVE + STACK + 15 + 13 + up[4]), c = look.signal;
    for (const x of [-10, 8]) w.line([[add3(o, [x, -11, 12]), add3(o, [x - 2, -11, -13])], [add3(o, [x - 10, -13, -13]), add3(o, [x + 5, -13, -13])]], { stroke: look.edge, thick: 3.4, layer: 5 });
    w.extrude({ shape: BIRD, h: 24, at: o, turn: [["x", 90]], color: c, smooth: true, layer: 5.1, width: 1.3 }).decal(add3(o, [0, -24, 0]), [1, 0, 0], [0, 0, -1], () => birdie(g, look), { layer: 5.2 });
  }
  w.done();
}
/** The front of the bird, in its own coordinates: feet near 0, beak to the left, y down the page. */
function birdie(g, look) {
  const c = look.signal, f = (list) => list.map(([x, z]) => [x, -z]), o = { stroke: look.edge, width: 1.3 };
  g.poly(f(BIRD), { fill: g.radial([-8, -46], 74, [[0, shade(c, 0.2)], [0.6, c], [1, shade(c, -0.2)]], [-24, -62]), ...o }).poly(f([[-64, 57], [-44, 66], [-43, 53]]), { fill: look.amber, ...o }).poly(f(WING), { fill: shade(c, -0.3), ...o });
  g.line(f([[6, 48], [28, 43], [46, 35]]), { stroke: shade(c, -0.6), width: 1 }).circle([-28, -70], 3.6, { fill: look.edge }).circle([-29, -71.2], 1.1, { fill: look.cream });
}
const hull = (pts) => { const q = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), half = (list) => { const h = []; for (const p of list) { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (p[1] - h.at(-2)[1]) <= (h.at(-1)[1] - h.at(-2)[1]) * (p[0] - h.at(-2)[0])) h.pop(); h.push(p); } return h.slice(0, -1); }; return [...half(q), ...half(q.reverse())]; };
/** The hill: a turned dome with a flat top for the house, grooves all round, closer ones on the shaded side, and four small trees. */
function hill(w, look, at) {
  const { g } = w, c = shade(look.pine, 0.16), ringAt = (r, z, n = 72) => range(n, (i) => w.p(at(...polar(r, (i / n) * TAU), z)));
  w.paint(at(0, 0, 0), () => {
    const q = hull(HILL.slice(0, 8).flatMap(([r, z]) => ringAt(r, z))), lit = w.p(at(...polar(225, rad(-128)), 150)), size = Math.max(...q.map((p) => p[0])) - Math.min(...q.map((p) => p[0]));
    g.poly(q, { fill: g.radial(lit, size * 0.78, [[0, shade(c, 0.17)], [0.3, shade(c, 0.08)], [0.62, shade(c, -0.1)], [1, shade(c, -0.42)]]), stroke: look.edge, width: 1.5 });
    const groove = (r, a0, a1, o) => { const { z, k } = slope(r); let run = []; const out = () => { if (run.length > 1) g.line(run, o); run = []; }; for (let i = 0; i <= 90; i++) { const a = lerp(a0, a1, i / 90); if (w.faces(unit3([k * Math.cos(a), k * Math.sin(a), 1]))) run.push(w.p(at(r * Math.cos(a), r * Math.sin(a), z))); else out(); } out(); };
    for (const r of [215, 252, 290, 327, 362, 394, 418]) groove(r, 0, TAU, { stroke: shade(look.pine, 0.5), width: 1, alpha: 0.5 });
    [224, 234, 243, 262, 271, 281, 300, 309, 318, 336, 345, 354, 370, 378, 386, 401, 407, 412].forEach((r, i) => groove(r, rad(-62 + (i % 3) * 9), rad(44 - ((i * 2) % 3) * 8), { stroke: shade(look.pine, -0.45), width: 0.9, alpha: 0.5 }));
    g.poly(ringAt(188, 174), { fill: shade(c, 0.13), stroke: shade(look.pine, 0.5), width: 1 });
  }, { layer: 1 });
  for (const [x, y, q] of [[-262, 118, 1], [-322, 24, 0.8], [-216, -196, 0.7], [252, 196, 0.85]]) {
    const { z } = slope(Math.hypot(x, y)), o = { n: 30, color: shade(look.pine, -0.05), gloss: 0.1, layer: y > 90 ? 1.2 : 1.3, width: 1.1 };
    w.cylinder({ at: at(x, y, z - 6), r: 7 * q, h: 30 * q, n: 20, color: look.copper, layer: o.layer, depth: w.depth(at(x, y, z)) + 2 });
    [[0, 44, 70], [38, 34, 62], [72, 24, 58]].forEach(([up, r, h], k) => w.cone({ at: at(x, y, z + (18 + up) * q), r: r * q, h: h * q, ...o, depth: w.depth(at(x, y, z)) - k }));
  }
}
/** The small pictures on the cards, seen straight on. */
function icon(g, look, i) {
  const o = { stroke: look.edge, width: 1.2 };
  if (i === 0) { const top = (x) => 14 + 0.0042 * x * x; g.poly([...range(31, (k) => { const x = -140 + (k / 30) * 280; return [x, top(x)]; }), [140, 90], [-140, 90]], { fill: shade(look.pine, 0.1), ...o }); for (const [x, q] of [[-62, 1], [-30, 0.75], [54, 0.85]]) for (const k of [0, 1, 2]) g.poly([[-19 + k * 4, 0], [19 - k * 4, 0], [0, -30]].map(([a, b]) => [x + a * q, top(x) + (b - k * 15) * q]), { fill: look.pine, ...o }); }
  else if (i === 1) { g.rect(-66, -42, 132, 88, { fill: look.blue, ...o }).rect(-13, -4, 26, 50, { fill: look.plum, ...o }); for (const x of [-52, 24]) g.rect(x, -24, 28, 32, { fill: look.amber, ...o }).line([[[x + 14, -24], [x + 14, 8]], [[x, -8], [x + 28, -8]]], { stroke: look.cream, thick: 3, cap: "butt" }).rect(x, -24, 28, 32, o); }
  else if (i === 2) { g.poly([[-92, 36], [0, -40], [92, 36]], { fill: look.copper, ...o }).line(range(4, (k) => { const y = -24 + k * 15, h = ((y + 40) / 76) * 92; return [[4 - h, y], [h - 4, y]]; }), { stroke: shade(look.copper, -0.45), width: 1 }); }
  else if (i === 3) { g.rect(-28, -34, 56, 90, { fill: look.cream, ...o }).rect(-37, -46, 74, 13, { fill: look.cream, ...o }).line([...range(6, (k) => [[-28, -19 + k * 15], [28, -19 + k * 15]]), ...range(6, (k) => [[k % 2 ? 9 : -9, -34 + k * 15], [k % 2 ? 9 : -9, -19 + k * 15]])], { stroke: shade(look.cream, -0.45), width: 0.9 }); }
  else g.with({ at: [-6, 46] }, () => { g.line([[[-10, -12], [-12, 4]], [[8, -10], [8, 4]], [[-20, 4], [-4, 4]], [[0, 4], [16, 4]]], { stroke: look.edge, thick: 3.4 }); birdie(g, look); });
}
