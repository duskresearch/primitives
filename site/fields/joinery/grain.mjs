import { TAU, clamp, hash, lerp, part, phase, rad, range, smooth } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { TREE, block, box, cast, prism, ringLine, timbers, tree } from "./parts.mjs";
import { cam, fibers, shot, trim } from "./_grain.mjs";

// ---- A round of cherry, 300 tall, sawed flat at the front so that you can see into it. Its own x runs up the tree.
const H = 300, FRONT = 28, FACE = trim(ringLine(TREE, TREE.bark, 0, 40), 0, 1, FRONT), N = 10;
const half = (k) => range(N, (i) => prism(trim(FACE, k, 0, 0), "x", (i * H) / N, ((i + 1) * H) / N)), LEFT = half(-1), RIGHT = half(1);
const LIE = 700, CAP = -103, NOTCH = 130, top = trim(FACE, 1, 0, CAP), LYING = [prism(trim(FACE, -1, 0, -CAP), "x", 0, H), prism(top, "x", 0, NOTCH - 0.03), prism(top, "x", NOTCH + 0.03, H)];
/** Half the thickness of the axe, d mm above its edge. */
const LEVELS = [[0, 0.5, -14, 90], [45, 10, -7, 83], [95, 20, 0, 76], [150, 25, 3, 73], [174, 25, 3, 73]], thickAt = (d) => { for (let i = 1; i < 5; i++) if (d <= LEVELS[i][0]) return lerp(LEVELS[i - 1][1], LEVELS[i][1], (d - LEVELS[i - 1][0]) / (LEVELS[i][0] - LEVELS[i - 1][0])); return 25; };
const HEAD = LEVELS.slice(1).map((b, i) => { const a = LEVELS[i], r = ([z, t, y0, y1]) => [[-t, y0, z], [t, y0, z], [t, y1, z], [-t, y1, z]], p = r(a), q = r(b); return [block([p, q, ...range(4, (k) => [p[k], p[(k + 1) % 4], q[(k + 1) % 4], q[k]])])]; });
const STAFF = [[73, 125, 1], [120, 127, 0.94], [190, 131, 0.86], [270, 132, 0.84], [350, 127, 0.86], [425, 118, 0.98], [462, 114, 1.08]].map(([y, z, k]) => range(14, (i) => [y, 11 * k * Math.cos((i / 14) * TAU), z + 18 * k * Math.sin((i / 14) * TAU)])), HANDLE = STAFF.slice(1).map((b, i) => block([STAFF[i], b, ...range(14, (k) => [STAFF[i][k], STAFF[i][(k + 1) % 14], b[(k + 1) % 14], b[k]])]));
const HAFT = tree({ at: [-60, 125], gap: 4, sway: 2 });
/** A splitting axe, edge down. at: under the middle of the blade's near corner. */
const axe = (x, z) => [
  ...HEAD.map((blocks, i) => ({ blocks, at: [x, 0, z], draw: (v, look) => {
    const g = v.g, body = mix(look.steel, look.edge, 0.42), c = i ? body : mix(look.steel, look.sapwood, 0.12), at = (p) => v.p([p[0] + x, p[1], p[2] + z]);
    blocks[0].faces.forEach((f, k) => { if (!v.faces(f.n) || (k < 2 && !(k === 1 && i === 3))) return; const q = f.pts.map(at), fill = v.tone(f.n, c, 0.4); g.poly(q, { fill, stroke: fill, width: 0.7 }); });
    const [a, b] = [LEVELS[i], LEVELS[i + 1]]; for (const [s, y] of [[-1, 2], [1, 2], [-1, 3]]) g.line([[s * a[1], a[y], a[0]], [s * b[1], b[y], b[0]]].map(at), { stroke: look.edge, width: 1 });
    if (!i) g.line([[-10, -7, 45], [-10, 83, 45]].map(at), { stroke: look.edge, width: 0.8, alpha: 0.55 }).line([[-1.5, -13, 3], [-9.5, -7.2, 44]].map(at), { stroke: shade(look.steel, 0.7), width: 1.2, alpha: 0.8 });
    if (i === 3) g.line([[-25, 3, 174], [25, 3, 174], [25, 73, 174], [-25, 73, 174], [-25, 3, 174]].map(at), { stroke: look.edge, width: 1.1 });
    if (i === 2) { const eye = (k) => range(24, (n) => at([11 * k * Math.cos((n / 24) * TAU), 1.5, 125 + 18 * k * Math.sin((n / 24) * TAU)])); g.poly(eye(1), { fill: shade(look.walnut, -0.05), stroke: look.edge, width: 1.1 }).line([at([0, 1.4, 110]), at([0, 1.4, 140])], { stroke: look.maple, thick: 2.6 }); } // the wedge that holds the handle in
  } })),
  { blocks: HANDLE, wood: "walnut", rings: HAFT, at: [x, 0, z], turn: [["z", 90]] },
];

// ---- The test: two strips of cherry, 290 by 82 by 3.5, over gaps of 240. Strengths and stiffness are the Wood Handbook's for dry black cherry
const RIG = 1130, LONG = 145, WIDE = 41, THIN = 3.5, SPAN = 240, TOP = 400, BASE = 22, DISC = 11.24, Q = 3.9 / 85, QE = 0.087, STRAIGHT = tree({ at: [-220, 0], gap: 4.6, sway: 3 });
const strongest = (4 * 85 * (2 * WIDE * THIN ** 2) / 6 / SPAN) / 9.81, slant = (q, th) => q / (Math.sin(rad(th)) ** 2 + q * Math.cos(rad(th)) ** 2); // Hankinson's formula
const holds = (th) => strongest * slant(Q, th), sag = (th) => 22.6 * (slant(Q, th) / slant(QE, th));
const own = (th) => { const c = Math.cos(rad(th)), s = Math.sin(rad(th)); return { to: ([a, b]) => [a * c + b * s, b * c - a * s], from: ([x, y]) => [x * c - y * s, x * s + y * c] }; };
const memo = (f) => { const m = new Map(); return (k) => (m.has(k) ? m.get(k) : (m.set(k, f(k)), m.get(k))); };
const strip = memo((th) => range(10, (i) => { const a = -LONG + i * 29, b = a + 29; return prism([[a, -WIDE], [b, -WIDE], [b, WIDE], [a, WIDE]].map(own(th).to), "z", 0, THIN); }));
/** The same strip after it breaks: along the grain where it can, in splinters where it can't. */
const broken = memo((th) => {
  const f = Math.max(th, 52), amp = 17 * Math.cos(rad(th)) ** 2 + 0.01, K = 7, at = (u, e) => [(2 * u - 1) * WIDE / Math.tan(rad(f)) + e, (2 * u - 1) * WIDE], put = (q) => prism(q.map(own(th).to), "z", 0, THIN);
  return [-1, 1].map((k) => [put([[k * LONG, -WIDE], at(0, k * amp), at(1, k * amp), [k * LONG, WIDE]]), ...(amp > 0.5 ? range(k < 0 ? K : K + 1, (i) => { const m = k < 0 ? 0 : 0.5, a = clamp((i - m) / K), b = clamp((i + 1 - m) / K), c = clamp((i + 0.5 - m) / K); return put([at(a, k * amp), at(b, k * amp), at(c, -k * amp)]); }) : [])]);
});
const POSTS = [[-180, 60], [150, 50], [480, 60]].map(([x, w]) => ({ blocks: [box(BASE, TOP, -48, 48, -w / 2, w / 2)], wood: "maple", at: [RIG + x, 0, 0], turn: [["y", -90]] })), BOARD = { blocks: [box(-250, 550, -80, 80, 0, BASE)], wood: "walnut", at: [RIG, 0, 0] };
const curve = (d, a) => { const u = (SPAN / 2 - Math.abs(a)) / SPAN; return u > 0 ? -d * (3 * u - 4 * u ** 3) : -3 * d * u; };
const exit = (th) => { const t = Math.tan(rad(th)); return t * LONG <= WIDE ? [LONG, LONG * t] : [WIDE / t, WIDE]; };
/** One strip with its weights. n: how many hang there, off(k): how far disc k is still away, snap: 0 whole to 1 fallen. */
function bay(w, look, { x, th, n, off, snap }) {
  const g = w.g, t = Math.round(th), d = snap > 0 ? 0 : sag(th) * clamp(0.25 + 0.75 * (n / Math.max(1, holds(th)))), k = own(t), iron = mix(look.steel, look.edge, 0.5), hang = TOP - d - 44, h0 = hang - n * DISC, drop = Math.min(h0 - 5 - BASE, snap * snap * 900), f = (a) => curve(d, a);
  w.shadow([x, 0, BASE + 0.2], 74, 60, 0.35 * clamp(1.25 - (h0 - drop - BASE) / 420)).done();
  w.cylinder({ at: [x, 0, h0 - 5 - drop], r: 20, h: 5, color: look.brass });
  for (let i = 0; i < n; i++) w.cylinder({ at: [x + off(n - i), 0, h0 + i * DISC - drop], r: 60, h: DISC - 0.5, color: shade(iron, 0.05 * (hash(i, 3) - 0.5)), gloss: 0.25 });
  w.done();
  for (let i = 0; i < n; i++) { const a = -1.95 + 0.5 * hash(i, 8), z = h0 + i * DISC - drop, X = x + off(n - i), s = [a - 0.05, a + 0.05].map((b) => [X + 60 * Math.cos(b), 60 * Math.sin(b)]); g.poly([[...s[0], z], [...s[1], z], [...s[1], z + DISC - 0.5], [...s[0], z + DISC - 0.5]].map(w.p), { fill: look.edge }); } // the slot that lets each disc slide onto the rod
  const tip = [x, 0, hang + 14 - drop], under = [x, 0, hang - 4 - drop];
  g.line([w.p(under), w.p(tip)], { stroke: look.edge, thick: 7.5 }).line([w.p(under), w.p(tip)], { stroke: look.brass, thick: 5.4 });
  if (snap > 0) {
    const q = clamp(snap / 0.8), psi = rad(66 * phase(q, 0, 0.95)), X = lerp(LONG, 121, phase(q, 0, 0.4)), Z = lerp(TOP, BASE + 133, part(q, 0.35, 1) ** 2), [A, B] = broken(t), turnBack = (s) => ([a, b, z]) => { const [u, v] = k.from([a, b]), e = LONG - s * u; return [s * X - s * (e * Math.cos(psi) + z * Math.sin(psi)), v, Z - e * Math.sin(psi) + z * Math.cos(psi)]; };
    timbers(w, look, [{ blocks: A, rings: STRAIGHT, at: [x, 0, 0], warp: turnBack(-1) }, { blocks: B, rings: STRAIGHT, at: [x, 0, 0], warp: turnBack(1) }]).done();
    return d;
  }
  g.line([w.p([x, WIDE, TOP - d]), w.p(tip)], { stroke: look.edge, thick: 4 });
  timbers(w, look, [{ blocks: strip(t), rings: STRAIGHT, at: [x, 0, TOP], warp: ([a, b, z]) => { const [u, v] = k.from([a, b]); return [u, v, z + f(u)]; } }]).done();
  const strap = [[x, WIDE, TOP + THIN - d], [x, -WIDE - 0.6, TOP + THIN - d], [x, -WIDE - 0.6, TOP - d], tip].map(w.p); g.line(strap, { stroke: look.edge, thick: 5.6, join: "round" }).line(strap, { stroke: look.brass, thick: 3.6, join: "round" });
  return d;
}

/** On a phone the camera walks further round, so that long things run up the page. */
const held = (s, env) => (env?.tall ? { ...s, yaw: s.yaw + s.side } : s);
const O = { side: 0, yaw: 22, pitch: 22, px: 0, py: 0, pz: 150, tip: 105, open: 0, axe: 246, chop: 0, fib: 0, pry: 0, cut: 0, th: 0, snap: 0, rig: 0, gone: 0 };
const log = [[-125, 0, 0], [125, 0, 0], [-125, 0, 300], [125, 0, 300], [0, 150, 300]], see = (set, pts, pad, tallPts, tallPad, more) => ({ ...more, set, frame: shot({ ...O, ...set }, pts, pad), tall: shot(held({ ...O, ...set }, { tall: true }), tallPts ?? pts, tallPad ?? pad) });
const CELL = 2.4, COLS = 13, ROWS = 11, ENDX = LIE - H / 2, B0 = [ENDX, 46, 166], ZC = B0[2] - 5 * CELL * 0.866, near = { yaw: 40, pitch: 27, px: ENDX - 25, py: 58, pz: 153 }, bits = [[ENDX - 48, 80, 170], [ENDX - 48, 44, 142], [ENDX, 44, 142], [ENDX, 80, 170]];
const rig = { yaw: 17, pitch: 27, px: RIG, py: 0, pz: 200 }, bayAt = (x) => [[RIG + x - 165, -60, 30], [RIG + x + 165, -60, 30], [RIG + x, 45, TOP + 20]];

export default {
  ask: "Why does wood split one way and not the other?",
  opening: O,
  title: see({}, [[-125, 0, 0], [125, 0, 0], [0, 0, 450]], [10, 0, 20, 0], [...log, [0, 0, 420]], [20, 60, 20, 20], { at: "bl", room: [0.4, 0.08, 1, 1] }),
  beats: [
    see({ yaw: 14, pitch: 16, tip: 78, pz: 200 }, [[-112, 0, 90], [112, 0, 90], [0, 0, 420]], [10, 0, 10, 0], [[-85, 0, 60], [85, 0, 60], [0, 0, 420]], undefined, { say: "An axe sinks a few centimeters into the end of a cherry log. The crack has already run on, far ahead of the blade.", at: "r" }),
    see({ yaw: 10, pitch: 24, tip: 0, open: 1, axe: 1100 }, [[-205, 0, 0], [205, 0, 0], [-180, 60, 300]], [0, 64, 0, 6], [[-165, 0, 0], [165, 0, 0], [-160, 60, 300]], [0, 60, 0, 40], { say: "The log falls open like a book. The wood came apart along its own lines, far below the place where the blade stopped.", at: "bl" }),
    see({ yaw: 20, pitch: 22, px: LIE, pz: 125, tip: 0, open: 1, axe: 1100, chop: 1 }, [[LIE - 150, 0, 0], [LIE + 150, 0, 0], [LIE + 20, 40, 415]], [6, 6, 14, 6], [[LIE - 150, 0, 0], [LIE + 150, 0, 0], [LIE + 20, 0, 420]], [15, 20, 15, 20], { say: "Across those lines, the axe makes a notch and stops.", size: "l", at: "r" }),
    see({ ...near, tip: 0, open: 1, axe: 1100, chop: 1, fib: 1 }, bits, [26, 9, 3, 5], bits, [2, 14, 2, 4], { say: "Up close, wood is a bundle of hollow straws, drawn here a hundred times too thick. They ran up the trunk and held the tree up.", at: "l" }),
    see({ ...near, tip: 0, open: 1, axe: 1100, chop: 1, fib: 1, pry: 1 }, bits, [26, 31, 0, -3], [[ENDX - 48, 74, 162], [ENDX - 40, 44, 142], [ENDX - 2, 44, 142], [ENDX - 2, 76, 172]], [0, 14, 0, 4], { say: "A blade between the straws pushes them apart. They are only weakly stuck to each other, so the gap runs on ahead of it.", at: "l" }),
    see({ ...near, yaw: 46, tip: 0, open: 1, axe: 1100, chop: 1, fib: 1, cut: 1 }, bits, [30, 20, 2, 3], bits, [2, 26, 2, 4], { say: "A blade across them has to cut every straw in its way, one after another. Each straw is strong along its length.", at: "l" }),
    see({ ...rig, side: 30, rig: 1, gone: 0.65, px: RIG + 150, tip: 0, open: 1, axe: 1100, chop: 1, fib: 1 }, [[RIG - 215, -48, 0], [RIG + 520, -48, 0], [RIG + 150, 48, TOP]], [0, 84, 0, 34], [[RIG - 225, -48, 0], [RIG + 470, -48, 0], [RIG + 480, 48, TOP]], [0, 10, 0, 26], { say: "Here are two thin strips of cherry, the same size. With the straws lying along the strip, it holds 24 kilograms. With the straws lying across it, it holds 1.", at: "bl" }),
    see({ ...rig, rig: 1, gone: 1, yaw: 24, pitch: 34, px: RIG + 330, tip: 0, open: 1, axe: 1100, chop: 1, fib: 1, snap: 1 }, [[RIG + 190, -48, 22], [RIG + 480, -48, 22], [RIG + 330, 0, 235]], [0, 0, 150, 0], [[RIG + 190, -48, 22], [RIG + 465, -48, 22], [RIG + 330, 0, 235]], [0, 0, 0, 0], { say: "One more, and it snaps. All that held it was the weak bond between one straw and the next. That bond is all an axe has to break when it splits a log.", at: "r" }),
  ],
  play: see({ ...rig, rig: 1, gone: 1.35, pitch: 34, tip: 0, open: 1, axe: 1100, chop: 1, fib: 1, th: 0 }, bayAt(0), [30, 44, 10, 44], bayAt(0), [0, 20, 0, 40], { say: "Slant the grain until the strip holds only half as much, 12 kilograms. It takes less than you think. Then add one more.", at: "l", buttons: "left", room: [0.47, 0.03, 1.03, 0.97] }),
  handles: [{ key: "th", min: 0, max: 90, label: "Slant of the grain, in degrees", from: 9, value: (s) => `The grain slants ${Math.round(s.th)} degrees, and the strip holds ${Math.floor(holds(s.th) + 1e-6)} ${holds(s.th) < 2 ? "kilogram" : "kilograms"}`, at: (s, env) => { const [a, b] = exit(s.th), w = cam({ look: env.look }, held(s, env)); return w.p([RIG + a, b, TOP + THIN + curve(sag(s.th), a)]); } }],
  buttons: [{ name: "more", label: "One more kilogram", from: 9, lasts: 1.9, says: "The last kilogram is too much, and the strip breaks" }],
  thumb: 0, strip: [0, 2, 5, 7],
  draw(g, s, env) {
    s = held(s, env);
    const { look, view, since } = env, zoom = view[2] - view[0], on = (w, pts) => { const q = pts.map(w.p), m = 40; return q.some((p) => p[0] > view[0] - m && p[0] < view[2] + m) || (Math.min(...q.map((p) => p[0])) < view[0] && Math.max(...q.map((p) => p[0])) > view[2]); };
    let w = cam(g, s); // the log that splits
    if (on(w, [[-260, 0, 0], [620, 0, 0]])) {
      const gap = thickAt(54) + 0.4, run = phase(s.open, 0, 0.3), tip = lerp(s.tip, 0, run), swing = rad(48) * phase(s.open, 0.3, 1), away = 66 * phase(s.open, 0.12, 1), c = Math.cos(swing), sn = Math.sin(swing);
      const warp = (k) => ([x, y, z]) => { const X = -y + k * gap * clamp((x - tip) / (H - tip || 1)) ** 1.5 - k * 52, Y = FRONT - z - 60; return [k * (52 + away) + X * c - k * Y * sn, 60 + k * X * sn + Y * c, x]; };
      const pieces = [{ blocks: LEFT, rings: TREE, warp: warp(-1) }, { blocks: RIGHT, rings: TREE, warp: warp(1) }];
      cast(w, look, pieces, 0); timbers(w, look, [...pieces, ...(s.axe < 1000 ? axe(0, s.axe) : [])]).done();
    }
    w = cam(g, { ...s, px: s.px + 520 * s.gone }); // the log that lies across the blow makes room for the test
    if (on(w, [[LIE - 160, 0, 0], [LIE + 560, 0, 0]])) {
      const edge = lerp(640, 228, s.chop * s.chop), bite = clamp((250 - edge) / 22), lie = { blocks: LYING, rings: TREE, warp: ([x, y, z]) => { const v = Math.abs(x - NOTCH) < 1 && -y > -CAP ? Math.sign(x - NOTCH) * thickAt(22) * bite * clamp((-y + CAP) / 22) : 0; return [LIE - (x + v - H / 2), FRONT - z, -y + 126]; } };
      cast(w, look, [lie], 0); timbers(w, look, [lie, ...(edge < 630 ? axe(LIE + 20, edge) : [])]).done();
      if (s.fib > 0.02 && zoom < 900) strawsOut(w, look, s);
    }
    w = cam(g, { ...s, px: s.px - 660 * (1 - phase(s.rig, 0, 0.7)) });
    if (on(w, [[RIG - 260, 0, 0], [RIG + 560, 0, 0]])) {
      const more = since?.more ?? Infinity, live = more < 1e6, th = s.th, C = holds(th), n = Math.floor(C + 1e-6), slide = (t) => 330 * (1 - smooth(clamp(t / 0.7))) ** 1.5, partial = clamp((C - n) / 0.12);
      cast(w, look, [...POSTS, BOARD], 0, { soft: 22 }); timbers(w, look, [BOARD, ...POSTS]).done();
      const f = s.snap > 0 ? s.snap : 0;
      bay(w, look, { x: RIG + 315, th: 90, n: f > 0 ? 2 : 1, off: (k) => (f > 0 && k === 1 ? -330 * (1 - smooth(clamp(f / 0.42))) : 0), snap: clamp((f - 0.45) / 0.55) });
      const d = bay(w, look, { x: RIG, th, n: live ? n + 1 : n, off: (k) => (live ? (k === 1 ? slide(more) : 0) : k === 1 ? 330 * (1 - smooth(partial)) ** 1.5 : 0), snap: live ? clamp((more - 0.8) / 1.1) : 0 }), [a, b] = exit(th);
      if (!live && env.hands) g.line(range(17, (i) => { const u = lerp(-1, 1, i / 16); return w.p([RIG + a * u, b * u, TOP + THIN + 0.3 + curve(d, a * u)]); }), { stroke: look.edge, width: 2.4, cap: "round" });
      const kg = (x, z, n, a) => w.label(`${n} kg`, env.tall ? [x, -80, -34] : [x - 86, -30, z], { size: 19, bold: true, anchor: env.tall ? "middle" : "end", alpha: a });
      if (zoom < 1500) { if (!live) kg(RIG, 180, n, 1); kg(RIG + 315, 300, 1, clamp(1 - s.snap * 5)); w.done(); }
    }
  },
  notes: {
    answer: "Wood is a bundle of hollow straws that run up the tree. Each straw is strong along its length, but it is only weakly stuck to its neighbors. A blade that enters between the straws pushes them apart, and the crack runs on ahead of it. A blade across them has to cut every straw, so it stops.",
    meet: [["Baseball bats", "Maple bats in the major leagues carry a small ink dot. The ink creeps along the grain, so anyone can see whether the straws run straight down the handle."], ["Axe handles", "A good one has grain that runs straight from end to end. Splitting the wood from a log is the old way to be sure of that, because a split follows the straws."], ["Plywood", "Each thin layer is glued with its grain across the one below. A sheet has no easy way to split."], ["Newspaper", "Paper is made of wood straws too, and more of them lie one way than the other. A page tears straight one way and ragged the other."]],
    number: ["22×", "About how much stronger dry cherry is along the grain than across it. Bent the strong way, it snaps at 85 newtons on each square millimeter. Pulled apart the weak way, it gives at 3.9."],
    wrong: ["An axe cuts a log in two.", "It cuts only at the start. After that its sides push the halves apart, and the edge hangs in an open crack."],
    about: { name: "Wood grain", wiki: "https://en.wikipedia.org/wiki/Wood_grain" }, see: ["bookbinding/paper-grain", "textiles/grain", "joinery/wood-movement"],
  },
};

/** A sliver of the log's end slides out and turns out to be straws. A blade then goes between them (pry) or across them (cut). */
function strawsOut(w, look, s) {
  const g = w.g, pry = phase(s.pry, 0.5, 1), cut = phase(s.cut, 0.5, 1), long = 46, out = (i, j) => { const far = Math.hypot(i - 6, j - 5) / 9, k = phase(s.fib, 0.25 + 0.4 * far, 0.6 + 0.4 * far); return k * (long - 2.2 * hash(i * 7 + j * 41, 2)); };
  const K = 0.3, e = lerp(-110, 21, pry), T = Math.max(0.01, e * 2), mouth = (a) => (e > 0 ? K * e * clamp(1 - a / T) ** 1.5 : 0), dent = clamp((cut - 0.9) / 0.1), edge = lerp(B0[2] + 95, B0[2] - 3.1 * CELL * 0.866, cut), CX = -24, rowZ = (j) => B0[2] - (j + 0.5) * CELL * 0.866, isCut = (j) => rowZ(j) + CELL * 0.4 > edge && cut > 0;
  const shift = pry > 0 ? (a, i, j) => [0, 0, mouth(a + long) * (j < 5 ? 1 : -0.55 * Math.exp(-(j - 5) / 3))] : cut > 0 ? (a, i, j) => [0, 0, -2.6 * dent * Math.exp(-(((a - CX) / 8) ** 2)) * Math.exp(-Math.max(0, j - 3) / 2.2)] : undefined;
  const o = { at: B0, A: [1, 0, 0], U: [0, 1, 0], V: [0, 0, -1], cols: COLS, rows: ROWS, cell: CELL, shift }, whole = (i, j) => [-out(i, j), 0], gap = (j) => 0.2 * Math.max(0, rowZ(j) - edge) + 0.25, y0 = B0[1] - 13, y1 = B0[1] + COLS * CELL + 14, steel = mix(look.steel, look.sapwood, 0.1);
  if (s.fib < 0.24) return;
  { // the bundle's shadow on the end of the log, longer as the straws come out. The light is from the upper left
    const k = phase(s.fib, 0.3, 1), c = g.ctx, m = c.getTransform(), z = Math.hypot(m.a, m.b) || 1, y2 = B0[1] + (COLS + 0.5) * CELL, zb = B0[2] - ROWS * CELL * 0.866, dy = -17 * k, dz = -21 * k, far = 20000;
    const q = [[y2, B0[2]], [y2, zb], [y2 + dy, zb + dz], [B0[1] + dy, zb + dz], [B0[1] + dy, B0[2] + dz], [B0[1], B0[2]]].map(([y, h]) => w.p([ENDX, y, h]));
    if (k > 0) { c.save(); c.shadowColor = look.edge + Math.round(122 * k).toString(16).padStart(2, "0"); c.shadowBlur = 3.6 * z; c.shadowOffsetX = far; g.with({ at: [-far / z, 0] }, () => g.poly(q, { fill: look.edge })); c.restore(); }
  }
  const face = (pts, n, o = {}) => { const q = pts.map(w.p), [a, b] = [w.p(pts[0]), w.p(pts[2])]; g.poly(q, { fill: g.linear(a, b, [[0, shade(w.tone(n, steel), 0.25)], [0.5, w.tone(n, steel)], [1, shade(w.tone(n, steel), -0.12)]]), stroke: look.edge, width: 1.2, ...o }); };
  if (pry > 0) {
    fibers(w, look, { ...o, seg: whole, skip: (i, j) => j < 5 });
    if (e > 0) for (let i = 0; i < 9; i++) { const a = lerp(e + 3, T - 1, i / 8), y = B0[1] - 0.2, x = B0[0] - long + a, m = mouth(a); g.line([w.p([x - 0.8 * hash(i, 5), y, ZC + 0.3 - 0.55 * m]), w.p([x + 0.8, y, ZC + m + 0.6])], { stroke: look.sapwood, width: 1.5, alpha: 0.85 }); } // the last threads of the bond, still holding
    const x = B0[0] - long + e, L = 270;
    face([[x, y0, ZC], [x, y1, ZC], [x - L, y1, ZC + K * L], [x - L, y0, ZC + K * L]], [-K, 0, 1]); face([[x, y0, ZC], [x - L, y0, ZC + K * L], [x - L, y0, ZC - K * L]], [0, -1, 0]);
    g.line([[x - 0.6, y0 + 0.3, ZC + 0.2], [x - L, y0 + 0.3, ZC + K * L - 0.6]].map(w.p), { stroke: shade(steel, 0.75), width: 1.6, alpha: 0.8 });
    fibers(w, look, { ...o, seg: whole, skip: (i, j) => j >= 5 });
  } else if (cut > 0) {
    fibers(w, look, { ...o, seg: (i, j) => (isCut(j) ? [CX + gap(j), 0] : whole(i, j)) });
    const x = B0[0] + CX, L = 130, t = 0.2;
    face([[x, y0, edge], [x, y1, edge], [x - t * L, y1, edge + L], [x - t * L, y0, edge + L]], [-1, 0, t]); face([[x, y0, edge], [x - t * L, y0, edge + L], [x + t * L, y0, edge + L]], [0, -1, 0]);
    g.line([[x - 0.3, y0 + 0.3, edge + 1], [x - t * L + 0.4, y0 + 0.3, edge + L]].map(w.p), { stroke: shade(steel, 0.75), width: 1.6, alpha: 0.8 });
    fibers(w, look, { ...o, seg: (i, j) => (isCut(j) ? [-out(i, j), CX - gap(j)] : null) });
  } else fibers(w, look, { ...o, seg: whole });
}
