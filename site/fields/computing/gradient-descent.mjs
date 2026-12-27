import { clamp, dist, easeOut, lerp, part, phase, range, rad, smooth, unit } from "../../engine/math.mjs";
import { space, turned } from "../../engine/solid.mjs";
import { alpha as see, mix, ramp, shade } from "../../engine/color.mjs";
import { rail } from "./parts.mjs";
import { CARD, D, DOTS, SHEETS, TOP, W, miss, stand, walk, wave } from "./_gradient-descent.mjs";

// A pawn walks down a model of cut card, in fog. The ground is real: its height is how badly a wave misses eight dots (_gradient-descent.mjs).
// Every step goes against the slope and is as long as the slope is steep, times a rate. The arrow on the ground is that step, so its tip is where the pawn will land.
const RATE = 100, GIANT = 420, A = [-110, 215], B = [-80, 240], STEPS = 12, LONG = 18, MOVE = 0.76; // MOVE is the share of a step spent moving. In the rest the pawn stands and the next arrow grows
const PATH = { a: walk(A, STEPS, RATE), giant: walk(A, STEPS, GIANT), b: walk(B, STEPS, RATE) };
const on = (path, t, rate) => { const i = clamp(Math.floor(t), 0, path.length - 2), u = clamp(t - i), v = smooth(u / MOVE), a = path[i], b = path[i + 1]; return { path, t, rate, i, u, at: [lerp(a[0], b[0], v), lerp(a[1], b[1], v)], hop: Math.sin(Math.PI * v) * Math.min(110, dist(a, b) * 0.3) }; };
const size = (s, tall) => (tall ? 1.1 : 0.92) * lerp(1, 1.5, s.side); // of the pawn. It is larger on the last screen, where a hand has to take it by the head
// `leg` is the whole story as one road: 0 to 10 walks down, 10 to 14 climbs back, 14 to 24 takes giant steps, 24 to 26 goes to the second start, 26 to 36 walks down from there, 36 to 38 goes back to the first start, and 38 to 48 walks down again.
function place(s, env) {
  if (env?.hands) { const g = env.since.giant, w = env.since.walk, big = Number.isFinite(g); return on(walk([s.px, s.py], LONG, big ? GIANT : RATE), Math.min(LONG, big ? g * 2.8 : Number.isFinite(w) ? w * 3.4 : 0), big ? GIANT : RATE); }
  const l = s.leg, carry = (p, q, u, old) => ({ old, left: 10 * (1 - phase(u, 0, 0.94)), path: [q, q], t: 0, i: 0, u: 0, rate: RATE, at: [lerp(p[0], q[0], smooth(u)), lerp(p[1], q[1], smooth(u))], hop: 150 * Math.sin(Math.PI * u) });
  if (l <= 14) return on(PATH.a, l <= 10 ? l : (14 - l) * 2.5, RATE);
  if (l <= 24) return on(PATH.giant, l - 14, GIANT);
  if (l < 26) return carry(PATH.giant[10], B, (l - 24) / 2, PATH.giant);
  if (l <= 36) return on(PATH.b, l - 26, RATE);
  return l < 38 ? carry(PATH.b[10], A, (l - 36) / 2, PATH.b) : on(PATH.a, l - 38, RATE);
}
const view = (s, tall, g) => space(g ?? { look: { ink: "#000", edge: "#000" } }, { yaw: s.yaw + (tall ? s.spin : 0), pitch: s.pitch });
// The board stands behind the hills. On the last screen it moves beside them on a wide page and grows, or behind their narrow side on a phone.
const BOARD = { w: 720, h: 420, back: [-250, D / 2 + 95, 470], wide: [-1019, -699, 520], tall: [-W / 2 - 95, 0, 445] };

/** A block's outline on the floor, `r` larger all round with round corners, and moved away from the light. */
const grown = (pts, r) => { const m = [0, 1].map((i) => pts.reduce((a, p) => a + p[i], 0) / pts.length), out = (p, q) => { const d = unit([q[0] - p[0], q[1] - p[1]]), n = [d[1], -d[0]]; return n[0] * (p[0] - m[0]) + n[1] * (p[1] - m[1]) > 0 ? n : [-d[1], d[0]]; }; return pts.flatMap((p, i) => { const a = out(pts[(i + pts.length - 1) % pts.length], p), b = out(p, pts[(i + 1) % pts.length]); return range(7, (j) => { const n = unit([lerp(a[0], b[0], j / 6), lerp(a[1], b[1], j / 6)]); return [p[0] + n[0] * r + 30, p[1] + n[1] * r + 40]; }); }); };

// Framing: how many pixels a unit gets, and where the pawn stands on a 1440 by 900 page or a 390 by 844 phone.
const opening = { yaw: -22, pitch: 46, spin: 0, leg: 0, fog: 1, see: 120, hx: 0, hy: 0, arrow: 0, board: 0, side: 0, both: 0, px: Math.round(PATH.a[2][0]), py: Math.round(PATH.a[2][1]) }; // see is how far you can see, hx and hy move the hole in the fog, spin turns the model on a phone
const shot = (set, [k, x, y], [K, X, Y]) => { const s = { ...opening, ...set }, q = place(s).at, foot = (tall) => view(s, tall).p([...q, stand(...q)]), a = foot(false), b = foot(true); return { set, room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1], frame: [a[0] - x / k, a[1] - y / k, 1440 / k, 900 / k], tall: [b[0] - X / K, b[1] - Y / K, 390 / K, 844 / K] }; };
const { frame, tall, ...title } = shot({ leg: 2, yaw: -34, pitch: 34, arrow: 1, see: 114, hx: -11, hy: 20 }, [2.6, 1078, 424], [1.5, 215, 325]);

export default {
  ask: "How can you find the bottom of a valley you cannot see?",
  opening, frame, tall,
  title: { ...title, frame, tall },
  beats: [
    { at: "l", say: "You are high on a hill, in fog so thick that you can see only the ground at your feet. You want to reach the lowest place.", ...shot({ see: 76 }, [3.4, 1005, 540], [2, 195, 440]) },
    { at: "r", say: "You can still feel the slope. The arrow points straight downhill, where the ground drops fastest. Take a step that way, then feel again.", ...shot({ leg: 2, arrow: 1, see: 107, hx: -10, hy: 30 }, [2.8, 468, 415], [1.55, 210, 368]) },
    { at: "l", say: "Steep ground gets a long step and gentle ground gets a short one. The pins mark each step, and they crowd together near the bottom.", ...shot({ leg: 8, arrow: 1, see: 242, hx: 72, hy: -122 }, [1.6, 1000, 712], [1, 125, 545]) },
    { at: "r", say: "Here the ground is level, so there is no arrow to follow. You stop. You found the bottom without ever seeing the valley.", ...shot({ leg: 10, arrow: 1, see: 95 }, [3, 440, 500], [1.7, 195, 430]) },
    { at: "tr", size: "l", say: "Lift the fog, and there is the valley.", ...shot({ leg: 10, fog: 0 }, [1.02, 372, 742], [0.78, 175, 625]) },
    { at: "r", say: "This ground is a map of mistakes. Every spot on it is one setting of the red wave. The height of the spot is how badly that wave misses the dots.", ...shot({ leg: 14, fog: 0, board: 1, pitch: 40, yaw: -20 }, [1.08, 505, 815], [0.5, 211, 425]) },
    { at: "l", say: "Each step downhill bends the wave closer to the dots. Many machines learn this way, and it is called gradient descent.", ...shot({ leg: 10, fog: 0, board: 1, pitch: 40, yaw: -20 }, [0.68, 846, 814], [0.5, 126, 600]) },
    { at: "l", say: "Giant steps don't help. They jump over the bottom, land on the far side, and jump back again.", ...shot({ leg: 24, fog: 0 }, [1.2, 992, 601], [0.95, 160, 520]) },
    { at: "r", say: "And the walk can end in the wrong place. Start a little to the side, and the same rule leads to a shallower valley. The pawn cannot tell.", ...shot({ leg: 36, fog: 0, yaw: 0, spin: -90, pitch: 82, both: 1 }, [0.92, 640, 368], [0.455, 260, 496]) },
    { at: "l", say: "Large networks have billions of settings, and nobody can see that ground. Nobody has to. The slope under your feet says which way is down, and small step by small step the mistakes shrink.", ...shot({ leg: 41, fog: 1, see: 200, hx: -20, hy: 10, arrow: 1, yaw: -34, pitch: 40 }, [2, 1160, 470], [1.2, 235, 330]) },
  ],
  play: { at: "bl", say: "Drag the pawn and let it walk. Find a start that misses the deepest valley.", ...shot({ leg: 40, yaw: -22, pitch: 48, spin: -68, fog: 0, board: 1, side: 1, arrow: 1 }, [0.58, 1008, 300], [0.41, 242, 404]) },
  handles: [{
    keys: ["px", "py"], ranges: [[-W / 2 + 40, W / 2 - 40], [-D / 2 + 40, D / 2 - 40]], label: ["Pawn, left and right", "Pawn, front and back"], from: 11, at: (s, env) => { const m = place(s, env), q = m.at; return view(s, env.tall).p([...q, stand(...q) + m.hop + 80 * size(s, env.tall)]); },
    value: (s) => `The wave misses the dots by ${miss(s.px, s.py).toFixed(2)} here. The deepest valley is 0.01`,
    drag(p, s, env) { // find the spot on the hills that sits under the finger
      const se = Math.sin(rad(s.pitch)), ce = Math.cos(rad(s.pitch)), yaw = rad(s.yaw + (env.tall ? s.spin : 0)), c = Math.cos(yaw), n = Math.sin(yaw); let z = stand(s.px, s.py), x, y;
      for (let i = 0; i < 12; i++) { const u = (-p[1] - (z + 80 * size(s, env.tall)) * ce) / se; x = clamp(p[0] * c + u * n, -W / 2 + 40, W / 2 - 40); y = clamp(-p[0] * n + u * c, -D / 2 + 40, D / 2 - 40); z = lerp(z, stand(x, y), 0.6); }
      return { px: x, py: y };
    },
  }],
  buttons: [{ name: "walk", label: "Walk downhill", from: 11, lasts: 5.4, says: (s) => { const m = miss(...walk([s.px, s.py], LONG, RATE).at(-1)); return m < 0.03 ? "The pawn walked down to the deepest valley." : `The pawn stopped above the deepest valley, where the wave still misses the dots by ${m.toFixed(2)}.`; } }, { name: "giant", label: "Take giant steps", from: 11, lasts: 6.5, says: (s) => `After ${LONG} giant steps the wave still misses the dots by ${miss(...walk([s.px, s.py], LONG, GIANT).at(-1)).toFixed(2)}.` }],
  thumb: 5, strip: [1, 3, 5, 7],
  draw(g, s, env) {
    const { look, px } = env, w = view(s, env.tall, g), M = place(s, env), [x, y] = M.at, z = stand(x, y), k = env.tall ? 1.1 : 0.92, K = size(s, env.tall), tint = (n) => ramp([look.pine, mix(look.pine, look.rule, 0.62), look.rule, look.cream, look.cream], n / TOP);
    const flat = (d, fn) => w.paint([0, 0, 0], fn, { nudge: d - w.depth([0, 0, 0]) }); // paint on the page itself, at a chosen depth
    // ---- the model: a slab, and one sheet of card for every step in height
    const base = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([a, b]) => w.p([a * (W / 2 + 13), b * (D / 2 + 13), -52]));
    flat(3500, () => { for (let i = 0; i < 20; i++) g.poly(grown(base, 2 + i * 2.9), { fill: look.shadow, alpha: 0.021 }); });
    w.box({ at: [0, 0, -52], size: [W + 26, D + 26, 34], color: look.plum, depth: 3000, width: 1.3 });
    w.box({ at: [0, 0, -18], size: [W, D, 18], color: tint(0), top: tint(0), depth: 2900 });
    SHEETS.forEach((sheet, n) => sheet.forEach((c) => {
      const drop = [c.shape, ...c.holes].map((r) => r.map(([a, b]) => { const q = w.p([a, b, n * CARD]); return [q[0] + 7, q[1] + 9]; }));
      flat(2001 - n * 2, () => g.poly(drop, { fill: look.shadow, alpha: 0.2, rule: "evenodd" }));
      w.extrude({ shape: c.shape, holes: c.holes, h: CARD, at: [0, 0, n * CARD], color: tint(n + 1), top: tint(n + 1), smooth: true, depth: 2000 - n * 2, width: 0.9 });
    }));
    // ---- the board behind the hills: the same spot, seen as a wave through eight dots. It rises into view and leans back to the light
    if (s.board > 0.01) {
      const { w: bw, h: bh } = BOARD, G = env.tall ? 1 : lerp(1, 1.3, s.side), T = [["x", 72], ["z", -8 - s.yaw - (env.tall ? s.spin : 0)]], at = BOARD.back.map((v, i) => lerp(v, BOARD[env.tall ? "tall" : "wide"][i], s.side) - (i > 1 ? (1 - smooth(s.board)) * 900 : 0)), O = (a, b, c) => { const q = turned([a * G, b * G, c * G], T); return [at[0] + q[0], at[1] + q[1], at[2] + q[2]]; };
      const f = wave(x, y), X = (t) => (t / 2.75) * (bw / 2 - 26), Y = (v) => -v * 132 - 40, slab = (a, b, h, c, color, depth) => w.extrude({ shape: [[-a, -b], [a, -b], [a, b], [-a, b]].map(([u, v]) => [(u * G) / 2, (v * G) / 2]), h: h * G, at: O(0, 0, c), turn: T, color, depth, width: 1.3 });
      const legs = [-1, 1].map((d) => O(d * bw * 0.36, bh * 0.2, -16)), [l, r] = legs.map((q) => w.p([q[0], q[1], -56]));
      if (s.side > 0 && !env.tall) flat(3400, () => g.with({ at: [(l[0] + r[0]) / 2, (l[1] + r[1]) / 2 + 12], rot: Math.atan2(r[1] - l[1], r[0] - l[0]) }, () => g.shadow([0, 0], bw * G * 0.58, 62, 0.42 * s.side)));
      for (const q of legs) rail(w, look, [q, [q[0], q[1], -56]], { r: 9, depth: 3300 });
      slab(bw + 34, bh + 34, 16, -10, look.copper, 3200); slab(bw, bh, 5, 6, look.cream, 3190);
      w.decal(O(0, 0, 11.5), turned([G, 0, 0], T), turned([0, -G, 0], T), () => {
        g.line([[-bw / 2 + 26, Y(0)], [bw / 2 - 26, Y(0)]], { stroke: shade(look.cream, -0.25), width: 1 });
        for (const [t, v] of DOTS) g.line([[X(t), Y(v)], [X(t), Y(f(t))]], { stroke: look.blue, thick: 8, cap: "butt" });
        g.line(range(121, (i) => { const t = -2.75 + (5.5 * i) / 120; return [X(t), Y(f(t))]; }), { stroke: look.signal, thick: 11, cap: "round" });
        for (const [t, v] of DOTS) g.circle([X(t), Y(v)], 14, { fill: look.plum, stroke: look.edge, width: 1 });
        g.type("Miss", [-bw / 2 + 28, bh / 2 - 44], 46, { fill: look.soft, anchor: "start", italic: true }).type(miss(x, y).toFixed(2), [-bw / 2 + 130, bh / 2 - 44], 62, { fill: look.ink, anchor: "start", weight: 600 });
      }, { nudge: 3189 - w.depth(O(0, 0, 11.5)) });
    }
    // ---- pins and thread, one pin for every step taken
    const foot = ([a, b]) => [a, b, stand(a, b)];
    const trail = (path, n, depth, end = on(path, n).at) => { // the thread runs out as far as step n, and a pin rises where the pawn has been
      const past = [...path.slice(0, Math.floor(n + 1e-6) + 1), end];
      for (let i = 1; i < past.length; i++) { const far = dist(past[i - 1], past[i]), jump = Math.max(0, far - 110) * 0.4; if (far > 3) rail(w, look, range(17, (j) => { const q = [lerp(past[i - 1][0], past[i][0], j / 16), lerp(past[i - 1][1], past[i][1], j / 16)], e = foot(past[i - 1]), h = foot(past[i]); return [q[0], q[1], Math.max(lerp(e[2], h[2], j / 16) + 30 + jump * Math.sin((Math.PI * j) / 16), stand(...q) + 6)]; }), { r: 2.6 * k, depth: depth + 20 }); }
      past.slice(0, -1).forEach((q, i) => { const up = clamp((n - i) * 4); if (up < 0.05 || (i && dist(q, past[i - 1]) < 5)) return; const f = foot(q); w.cylinder({ at: f, r: 2.6 * k, h: 30 * up, n: 10, color: look.copper, depth: depth + 10 }).sphere({ at: [f[0], f[1], f[2] + 32 * up], r: 8 * k * up, color: look.amber, depth }); });
    };
    if (s.both > 0.005) trail(PATH.a, STEPS * s.both, 930);
    if (M.old) trail(M.old, M.left, 880); else if (M.t > 0.02) trail(M.path, M.t, 880, [x, y]);
    // ---- fog: thick sheets of cut paper, each with a hole over the pawn. The outermost is the page itself. The holes grow as the fog lifts
    if (s.fog > 0.01) {
      const o = w.p([x, y, z + 34]), c = [o[0] + s.hx, o[1] + s.hy], [ax, ay] = env.tall ? [0.98, 1.2] : [1.14, 0.88], gap = env.tall ? 0.8 : 1, [x0, y0, x1, y1] = env.view, m = 40 * px, page = [[x0 - m, y0 - m], [x1 + m, y0 - m], [x1 + m, y1 + m], [x0 - m, y1 + m]], R = s.see * Math.exp((1 - s.fog) * 4.2), veil = part(s.fog, 0, 0.14);
      const hole = (i) => range(108, (j) => { const a = (j / 108) * Math.PI * 2, r = (R + [0, 22, 50, 82, 118][i] * gap * px) * (1 + 0.075 * Math.sin(3 * a + i * 1.7 + x * 0.006) + 0.045 * Math.sin(5 * a - i * 1.1 + y * 0.008) + 0.018 * Math.sin(9 * a + i * 2)); return [c[0] + r * ax * Math.cos(a), c[1] + r * ay * Math.sin(a)]; });
      const drop = (r, dx, dy) => r.map((q) => [q[0] + dx * px, q[1] + dy * px]);
      const mist = mix(look.ground, look.cream, 0.5); flat(760, () => g.with({ at: c, scale: [ax, ay], alpha: veil }, () => g.circle([0, 0], R * 1.25, { fill: g.radial([0, 0], R * 1.25, [[0, see(mist, 0)], [0.45, see(mist, 0)], [0.8, see(mist, 0.62)], [1, see(mist, 0.85)]]) })));
      range(5, (i) => { const r = hole(i), tone = mix(look.ground, look.cream, [0.66, 0.46, 0.28, 0.13, 0][i]); flat(700 - i, () => {
        for (let j = 1; j < 11; j++) g.poly([r, drop(r, j * 1.4, j * 2.6)], { fill: look.shadow, alpha: 0.036 * veil, rule: "evenodd" });
        g.poly([page, drop(r, 0, 7)], { fill: shade(tone, -0.16), alpha: veil, rule: "evenodd" }).poly([page, r], { fill: tone, alpha: veil, rule: "evenodd" }).line([...r, r[0]], { stroke: look.edge, width: 0.9, alpha: 0.55 * veil });
      }); });
    }
    // ---- the arrow lies on the ground from the pawn to the end of the next step. The pawn uses it up as it walks
    const next = M.u > MOVE ? 1 : 0, from = M.path[Math.min(M.i + next, M.path.length - 1)], full = walk(from, 1, M.rate)[1], grow = smooth(s.arrow) * (next ? easeOut((M.u - MOVE) / (1 - MOVE)) : 1), tip = [lerp(from[0], full[0], grow), lerp(from[1], full[1], grow)], L = dist([x, y], tip), show = M.old ? 0 : phase(L, 16 * K, 25 * K) * (env.hands && M.rate === GIANT ? 0 : 1);
    if (show > 0.01) {
      const d = unit([tip[0] - x, tip[1] - y]), n = [-d[1], d[0]], head = Math.min(32 * k, L * 0.45), b = 8.5 * k, z1 = stand(...tip), at = (u, v) => { const q = [x + d[0] * u, y + d[1] * u]; return w.p([q[0] + n[0] * v, q[1] + n[1] * v, lerp(z, z1, u / L) + 6]); };
      const pts = [at(0, b), at(L - head, b), at(L - head, b * 2.6), at(L, 0), at(L - head, -b * 2.6), at(L - head, -b), at(0, -b)];
      flat(500, () => g.poly(pts.map((q) => [q[0] + 4, q[1] + 7]), { fill: look.shadow, alpha: 0.35 * show }).poly(pts, { fill: look.amber, stroke: look.edge, width: 1.3, alpha: show }));
    }
    // ---- the pawn, which hops from step to step
    const up = z + M.hop; flat(450, () => g.ellipse(w.p([x + 9 + M.hop * 0.25, y - 4, z]), 36 * K, 36 * K * Math.sin(rad(s.pitch)), { fill: look.shadow, alpha: 0.32 }));
    const turnery = (profile, creases, depth) => w.lathe({ at: [x, y, up], profile: profile.map(([r, h]) => [r * K, h * K]), creases, color: look.signal, depth, n: clamp(Math.round(26 / px / 1.1), 36, 84), width: 1.2 });
    turnery([[27, 0], [27, 9], [23, 14], [21, 17], [13, 26], [9.5, 40], [9, 58]], [1, 2], 400); turnery([[10, 55], [16, 58], [16, 63], [9, 66]], [2], 399.5);
    w.sphere({ at: [x, y, up + 80 * K], r: 18 * K, color: look.signal, gloss: 0.35, depth: 399, width: 1.2 });
    w.done();
  },
  notes: {
    answer: "You do not need to see the valley. Feel which way the ground drops, take a step that way, and feel again. If the steps are small enough, each one brings you lower. Where the ground is level you stop. On ground like this that is a bottom, though it may not be the lowest one. Many computers learn this way, by walking down a map of their mistakes.",
    meet: [
      ["Chatbots and image makers", "Their weights are set by this walk. Each step uses a small sample of the examples, so the slope is a good guess instead of an exact answer."],
      ["Straight lines through dots", "A computer can fit a line to measurements in the same way. That ground has only one valley, so any start will do."],
      ["Water", "Rain also runs along the steepest way down, and it also gets stuck. A lake is water that has stopped in a valley that is not the lowest."],
    ],
    number: ["1847", "The year Augustin-Louis Cauchy described the method. He wanted it for working out orbits in the sky, about a hundred years before there were computers to run it."],
    wrong: ["It always finds the best answer.", "On ground like this it finds a bottom near its start, and that is all. Some starts end in a valley that is higher than the deepest one, and nothing at your feet can tell you so."],
    about: { name: "Gradient descent", wiki: "https://en.wikipedia.org/wiki/Gradient_descent" }, see: ["cartography/contours", "ai/loss", "ai/backpropagation", "computing/neural-network"],
  },
};
