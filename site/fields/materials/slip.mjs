import { TAU, add, clamp, cubic, hash, lerp, phase, polar, range, smooth, spread } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { ball, force, hand, rows, wire, wrinkle } from "./parts.mjs";

// ---- The clip: the same shape as clip() in parts.mjs, in steps fine enough for a close view
const SIZE = 3.4;
function path(open) {
  let p = [24, 34], h = Math.PI / 2, mid = p; const out = [p], go = (L) => { p = polar(L, h, p); out.push(p); }, bend = (r, deg, mark) => { const n = Math.max(2, Math.round(Math.abs(deg) / 2)), a = (deg * Math.PI) / 180 / n; for (let i = 0; i < n; i++) { h += a / 2; p = polar(2 * r * Math.sin(Math.abs(a) / 2), h, p); h += a / 2; out.push(p); if (mark && i === n >> 1) mid = p; } };
  go(106); bend(24, 180); go(121); bend(19, 180 - open, true); go(100); bend(14, 180); go(74); const C = Math.cos(-0.5), S = Math.sin(-0.5), put = (q) => [SIZE * ((q[0] + 5) * C - q[1] * S), SIZE * ((q[0] + 5) * S + q[1] * C)]; return Object.assign(out.map(put), { mid: put(mid) });
}
// ---- The clip on the page, and the atoms inside its bend. The atoms have their own scale: K to one
const K = 0.011, A = 15, B = 2 * A, N = 25, M = 14, X0 = -N * A, HI = A * Math.sqrt(3), CUTY = 0; // A: radius of an atom, B: one step. The slip runs along y = 0
const ATOMS = rows({ at: [X0 + A, -(M / 2 - 0.5) * HI], n: N, m: M, r: A }), CORNER = path(118).mid, inWire = (x, y, w, h) => [CORNER[0] + x * K, CORNER[1] + y * K, w * K, h * K]; // the atoms sit inside the wire, where it has been bent
const PASS = 2 * -X0 + 16 * B; // a wrinkle starts well outside one edge and ends well outside the other
/** Where an atom is after `go` wrinkles have passed. */
const slid = (p, go, lean) => { let q = p; const whole = Math.floor(go); if (p[1] < CUTY) q = add(q, [whole * B, 0]); if (go > whole) { const w = wrinkle(p, { at: [X0 - 8 * B + (go - whole) * PASS, CUTY], b: B }); q = add(q, [w[0] - p[0], w[1] - p[1]]); } return [q[0] - lean * q[1], q[1]]; };

// ---- The rug: 860 long, 330 deep, lying on boards. The wrinkle uses up some of its length, so what is behind it has already moved on
const RX = -430, RL = 860, RD = 330, RY = 740, HUMP = 58, SOFT = 44, OB = [0.6, -0.38];
const lay = (w) => { const h = (x) => HUMP * clamp((w - RX + 60) / 90) * clamp((RX + RL + 90 - w) / 90) * Math.exp(-(((x - w) / SOFT) ** 2)), out = []; let x = RX + RL + (w > RX + RL + 88 ? 39 : 0), u = RL; const pts = [[x, h(x), u]]; while (u > 0) { const d = 4, y0 = h(x), y1 = h(x - d); u -= Math.hypot(d, y1 - y0); x -= d; pts.push([x, y1, Math.max(0, u)]); } return pts.reverse(); };

export default {
  ask: "Why does a paper clip stay bent?",
  opening: { open: 62, pull: 0, lean: 0, go: 0, big: 0, rug: -520, carpet: 0, marks: 0, hold: 0, bonds: 0 },
  frame: [-560, -420, 1120, 700], tall: [-330, -420, 660, 760],
  title: { set: { open: 92 }, at: "tl", room: [0, 0, 1, 1], tallRoom: [0, 0.14, 1, 0.94], frame: [-640, -300, 1210, 756], tall: [-250, -190, 620, 760] },
  beats: [
    { say: "Pull a paper clip open a little, and it springs back. Pull it farther, and it stays.", set: { open: 118, pull: 1 }, frame: [-500, -300, 960, 600], tall: [-330, -330, 700, 760], at: "l", room: [0, 0, 1, 1] },
    { say: "Inside the wire, atoms sit in rows, drawn here millions of times too big. A small bend leans the rows, and they stand up again when you let go.", set: { open: 118, lean: 0.12 }, frame: inWire(-430, -176, 600, 375), tall: inWire(-424, -205, 290, 420), at: "bl", room: [0, 0, 1, 1] },
    { say: "To slide the whole top half at once, every atom would have to let go together. That takes hundreds of times the push that metal needs.", set: { open: 118, lean: 0.03, big: 1 }, frame: inWire(-820, -300, 1260, 640), tall: inWire(-560, -330, 640, 700), at: "bl" },
    { say: "A heavy rug doesn't slide in one go either. Push a wrinkle across it, and the whole rug moves, one strip at a time.", set: { open: 118, rug: 20, carpet: 1 }, frame: inWire(-500, RY - 440, 1160, 640), tall: inWire(-250, RY - 350, 560, 640), at: "tr", room: [0, 0, 1, 1] },
    { say: "Metal has\nwrinkles too.", size: "l", set: { open: 118, rug: 560, go: 0.47 }, frame: inWire(-350, -318, 660, 412), tall: inWire(-178, -200, 280, 400), at: "tl", room: [0, 0, 1, 1] },
    { say: "At the wrinkle, one line of atoms lets go of the row below and takes hold one place farther on. A light push is enough.", set: { open: 118, rug: 560, go: 0.53, bonds: 1 }, frame: inWire(-90, -92, 270, 165), tall: inWire(-46, -90, 160, 196), at: "bl" },
    { say: "At the edge, the wrinkle is gone and the top half has moved over by one atom. Every atom sits as firmly as before, so nothing pulls it back.", set: { open: 118, rug: 560, go: 1 }, frame: inWire(206, -128, 400, 250), tall: inWire(222, -130, 200, 270), at: "r", room: [0, 0, 1, 1] },
    { say: "Millions of these small moves add up to a bend you can see. Each row rests as firmly in its new place as it did in the old one, so nothing pulls the wire straight again.", set: { open: 118, rug: 560, go: 1, marks: 1 }, frame: [CORNER[0] - 26, CORNER[1] - 48, 150, 94], tall: [CORNER[0] - 30, CORNER[1] - 60, 90, 120], at: "r", room: [0, 0, 1, 1] },
  ],
  play: { say: "Push the top half over by three atoms, one wrinkle at a time. Then try to move it all at once.", set: { open: 118, rug: 560, go: 1.42, marks: 0, hold: 1 }, frame: inWire(-640, -270, 1230, 560), tall: inWire(-520, -390, 580, 680), at: "bc" },
  handles: [{ key: "go", min: 0, max: 3, label: "Push on the top half", from: 9, value: (s) => `${Math.floor(s.go + 0.02)} ${Math.floor(s.go + 0.02) === 1 ? "wrinkle has" : "wrinkles have"} gone through${s.go % 1 > 0.05 && s.go % 1 < 0.95 ? ", and one is on its way" : ""}`, at: (s) => inWire(tipX(s.go) - 34, -76, 0, 0).slice(0, 2), drag: (p) => ((p[0] - CORNER[0]) / K + 34 - X0 + 26) / B }],
  buttons: [{ name: "all", label: "Push it all at once", from: 9, lasts: 3, says: "The push grows until the arrow runs off the page. The rows lean a little, and nothing slides" }],
  draw(g, s, env) {
    const { look, view, px } = env, w = view[2] - view[0], seen = clamp(Math.log(76 / w) / Math.log(76 / 22));
    g.flood(look.ground);
    if (seen < 1) g.with({ alpha: 1 - seen }, () => paper(g, s, env));
    if (seen <= 0) return;
    const t = env.since?.all ?? Infinity, all = t < 1e6 ? phase(t, 0.6, 1.8) * (1 - phase(t, 2.2, 2.9)) : 0;
    g.with({ at: CORNER, scale: K, alpha: seen }, () => {
      const v = [0, 1, 2, 3].map((i) => (view[i] - CORNER[i % 2]) / K);
      if (v[1] < 260) g.with({ at: [0, env.tall ? -420 * phase(s.carpet, 0.5, 1) : 0] }, () => block(g, s, env, v, all)); // on a phone the rows make way for the rug
      if (s.carpet > 0.001) g.with({ at: [700, 1900].map((v) => v * (1 - smooth(clamp(s.carpet * (env.tall ? 1.9 : 1))))) }, () => rug(g, look, s));
    });
  },
  notes: {
    answer: "The atoms in metal sit in rows. A small bend leans the rows, and they spring back. A bigger bend sends faults running through them, one line of atoms at a time, like a wrinkle across a rug. Each leaves the rows one place over, as firmly held as before. This is called slip.",
    meet: [["Foil", "Aluminum foil keeps every crease you give it. Its rows slide almost without a push."], ["A bent spoon", "It is harder to bend back than it was to bend. The wrinkles tangle and get in each other's way."], ["Car fenders", "The front of a car is built to fold. Each fold uses up some of the push of a crash."], ["Glass", "Its atoms have no rows, so no wrinkle can run through them. Cold glass can't bend for good, so it breaks."]],
    number: ["1934", "The year three people, Egon Orowan, Michael Polanyi and Geoffrey Taylor, each worked out that metal must slide by wrinkles."],
    about: { name: "Slip (materials science)", wiki: "https://en.wikipedia.org/wiki/Slip_(materials_science)" }, see: ["geology/fault", "mechanics/spring", "materials/alloy"],
  },
};
const tipX = (go) => X0 - 26 + B * go;

/** The clip on the page, and a hand that pulls it open. */
function paper(g, s, env) {
  const { look } = env, p = path(s.open), T = 5 * SIZE;
  g.line(p.map((q) => add(q, [16, 20])), { stroke: look.shadow, thick: T * 0.96, join: "round", cap: "round", alpha: 0.5 });
  wire(g, look, p, { thick: T });
  // where the metal has slipped, its skin shows fine steps
  if (s.marks > 0.01) { const bend = p.map((q, i) => ({ q, d: Math.hypot(q[0] - CORNER[0], q[1] - CORNER[1]), i })).filter((m) => m.d < 62), near = bend.length ? [Math.max(1, bend[0].i - 1), Math.min(p.length - 2, bend.at(-1).i + 1)] : [1, 2]; let L = 0; const pts = []; for (let i = near[0]; i < near[1]; i++) { const a = p[i], b = p[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]); for (let k = 0; k < l; k += 1.15) pts.push({ at: [lerp(a[0], b[0], k / l), lerp(a[1], b[1], k / l)], dir: [(b[0] - a[0]) / l, (b[1] - a[1]) / l], n: Math.round((L + k) / 1.15) }); L += l; }
    for (const { at, dir, n } of pts) { const far = Math.hypot(at[0] - CORNER[0], at[1] - CORNER[1]), k = s.marks * clamp(1.15 - far / 52) * (0.35 + 0.65 * hash(n, 4)), h = T * (0.24 + 0.22 * hash(n, 5)); if (k > 0.05) g.line([add(add(at, [-dir[1], dir[0]], h), dir, h * 0.72), add(add(at, [-dir[1], dir[0]], -h), dir, -h * 0.72)], { stroke: n % 2 ? look.edge : mix(look.steel, look.cream, 0.75), thick: 0.34, alpha: 0.75 * k }); } }
  if (s.pull > 0.001) { const e = p.at(-1), far = 620 * (1 - smooth(s.pull)); hand(g, look, { at: [e[0] + far, e[1] + far * 0.4], pose: "pinch", scale: 1.5, sleeve: 520 }); }
}
/** Rows of atoms, cut along y = 0. */
function block(g, s, env, v, all) {
  const { look } = env, u = env.since?.all ?? Infinity, go = u < 1e6 ? lerp(s.go, Math.ceil(s.go - 0.02), phase(u, 0, 0.7)) : s.go, lean = s.lean + 0.05 * all, // a wrinkle that is on its way runs out first
    dark = shade(look.steel, -0.62), now = ATOMS.map((a) => ({ ...a, q: slid(a.p, go, lean) })), core = go % 1 > 0.001 ? X0 - 8 * B + (go % 1) * PASS : null;
  const show = now.filter((a) => a.q[0] > v[0] - 40 && a.q[0] < v[2] + 40 && a.q[1] > v[1] - 40 && a.q[1] < v[3] + 40);
  for (const a of show) g.circle(a.q, A * 1.22, { fill: dark });
  for (const a of show) { const near = core === null ? 0 : Math.exp(-(((a.q[0] - core) / (2.2 * B)) ** 2)) * Math.exp(-((Math.abs(a.p[1]) / (1.7 * HI)) ** 2)); ball(g, look, a.q, A, near > 0.02 ? mix(look.steel, look.chain, 0.85 * near) : look.steel, { lit: near * 0.4 }); }
  // the hold between the two rows that slide on each other: full where they fit, gone where they don't
  if (s.bonds > 0.01) { const up = show.filter((a) => a.j === M / 2 - 1), low = show.filter((a) => a.j === M / 2); for (const a of up) for (const b of low) { const d = Math.hypot(a.q[0] - b.q[0], a.q[1] - b.q[1]), hold = clamp((1.27 * B - d) / (0.2 * B)); if (hold > 0) { const m = [(a.q[0] + b.q[0]) / 2, (a.q[1] + b.q[1]) / 2], u = [(b.q[0] - a.q[0]) / d, (b.q[1] - a.q[1]) / d], l = 6.4; g.line([add(m, u, -l), add(m, u, l)], { stroke: look.edge, thick: 6.4 * hold + 1.8, cap: "round", alpha: s.bonds * Math.min(1, hold * 2) }).line([add(m, u, -l), add(m, u, l)], { stroke: look.cream, thick: 5 * hold, cap: "round", alpha: s.bonds * Math.min(1, hold * 2) }); } } }
  // the push, one arrow to a scale: 300 times as much runs off the page
  const mid = -M * 0.25 * HI, big = Math.max(phase(s.big, 0.2, 1), 0), W = 118;
  if (big > 0.01) { force(g, look, { at: [X0 - 34 - 300 * 34 - 1100 * (1 - big), mid], dir: [1, 0], size: 300 * 0.34, kind: "squeeze", wide: W }); force(g, look, { at: [X0 - 34 - 34, HI * 3.6 + 34], dir: [1, 0], size: 0.34, kind: "squeeze", wide: 12, alpha: phase(s.big, 0.6, 1) }); }
  if (s.hold > 0.001) { const far = 700 * (1 - smooth(s.hold)), k = all; if (k > 0) force(g, look, { at: [X0 + B * Math.floor(go) - 34 - 300 * 34 - 700 * (1 - k), mid], dir: [1, 0], size: 300 * 0.34, kind: "squeeze", wide: W }); const x = tipX(go) - far - 260 * phase(all, 0, 0.4); hand(g, look, { at: [x, -72], pose: "pinch", flip: true, sleeve: 700, scale: 1.05 }); if (all < 0.02) force(g, look, { at: [x + 2, -136], dir: [1, 0], size: 0.34, kind: "squeeze", wide: 12, alpha: phase(s.hold, 0.7, 1) }); }
}

/** A wool rug on a wooden floor, with one wrinkle in it. */
function rug(g, look, s) {
  const P = lay(s.rug), at = (u, z) => { let i = P.findIndex((p) => p[2] >= u); if (i < 0) i = P.length - 1; const a = P[Math.max(0, i - 1)], b = P[i], k = b[2] > a[2] ? (u - a[2]) / (b[2] - a[2]) : 0; return [lerp(a[0], b[0], k) + z * OB[0], RY - lerp(a[1], b[1], k) + z * OB[1]]; };
  const strip = (u0, u1, z0, z1, n = 0) => { const m = n || Math.max(2, Math.ceil((u1 - u0) / 7)); return [...range(m + 1, (i) => at(lerp(u0, u1, i / m), z0)), ...range(m + 1, (i) => at(lerp(u1, u0, i / m), z1))]; };
  // the boards
  for (const i of range(30)) { const z0 = -1828 + i * 78, z1 = z0 + 78, y = (z) => RY + 12 + z * OB[1], x = (z) => z * OB[0]; g.poly([[-4600 + x(z0), y(z0)], [1700 + x(z0), y(z0)], [1700 + x(z1), y(z1)], [-4600 + x(z1), y(z1)]], { fill: shade(look.wood, 0.08 * spread(i, 3) + 0.02), stroke: shade(look.wood, -0.5), width: 1.2 }); g.line(range(8, (k) => { const u = -3600 + 640 * k + 400 * hash(i, 4 + k), q = z0 + 78 * hash(i, 9 + k); return [[u + x(q), y(q)], [u + 260 + x(q), y(q)]]; }), { stroke: shade(look.wood, -0.3), width: 1, alpha: 0.6 }); g.line(range(5, (k) => { const u = -3400 + 1000 * k + 500 * hash(i, 21); return [[u + x(z0), y(z0)], [u + x(z1), y(z1)]]; }), { stroke: shade(look.wood, -0.5), width: 1.2 }); }
  const x0 = P[0][0], x1 = P.at(-1)[0]; g.poly([[x0 + 4, RY + 16], [x1 + 14, RY + 16], [x1 + 14 + RD * OB[0], RY + 18 + RD * OB[1]], [x0 + RD * OB[0], RY + 18 + RD * OB[1]]], { fill: look.edge, alpha: 0.4 });
  // fringe
  for (const [u, d] of [[0, -1], [RL, 1]]) g.line(range(44, (i) => { const p = at(u, 4 + (i * (RD - 8)) / 43); return [p, add(p, [d * (17 + 5 * hash(i, 2)), 5 + 3 * hash(i, 5)])]; }), { stroke: mix(look.tin, look.cream, 0.4), thick: 2.6, cap: "round" });
  const red = look.rubber, blue = look.bottle, gold = mix(look.chain, look.resin, 0.35), pale = mix(look.tin, look.chain, 0.2), pen = { stroke: look.edge, width: 1.1, join: "round" };
  // the far side of the wrinkle is painted before its near side: walk from the far edge to the near one
  g.poly(strip(0, RL, 0, RD), { fill: red, stroke: look.edge, width: 1.7, join: "round" });
  for (const [a, c] of [[12, gold], [20, blue], [46, gold], [52, red]]) g.poly(strip(a, RL - a, a * 0.9, RD - a * 0.9), { fill: c, ...pen, width: 0.9 });
  range(27, (i) => { for (const z of [29.5, RD - 29.5]) { const u = 46 + i * 29.5; g.poly([at(u, z), at(u + 9, z - 7), at(u + 18, z), at(u + 9, z + 7)], { fill: i % 2 ? pale : gold }); } }); range(9, (i) => { for (const u of [33, RL - 33]) { const z = 55 + i * 27.5; g.poly([at(u - 8, z), at(u, z - 7), at(u + 8, z), at(u, z + 7)], { fill: i % 2 ? gold : pale }); } });
  const gem = (u, w, h, c) => g.poly([...range(13, (i) => at(u - w + (2 * w * i) / 12, RD / 2 - h * (1 - Math.abs(i / 6 - 1)))), ...range(13, (i) => at(u + w - (2 * w * i) / 12, RD / 2 + h * (1 - Math.abs(i / 6 - 1))))], { fill: c, ...pen });
  for (const u of [175, 430, 685]) { gem(u, 122, 104, blue); gem(u, 98, 84, gold); gem(u, 86, 74, red); gem(u, 52, 45, pale); gem(u, 36, 31, blue); gem(u, 16, 14, gold); }
  for (const u of [302, 558]) for (const z of [92, RD - 92]) { const h = 26, w = 34; g.poly(range(16, (i) => { const a = (i / 16) * TAU, q = i % 2 ? 0.5 : 1; return at(u + w * q * Math.cos(a), z + h * q * Math.sin(a)); }), { fill: i2(u, z) ? gold : pale, ...pen }); }
  // light on the near slope of the wrinkle and shade behind it, then the thick near edge
  for (const [k, c, a] of [[-1, look.cream, 0.26], [1, look.edge, 0.4]]) for (const q of [0.35, 0.7, 1]) { const inside = P.filter((p) => (p[0] - s.rug) * k > 2 && Math.abs(p[0] - s.rug) < SOFT * 1.5 * q && p[1] > 1); if (inside.length > 2) g.poly(strip(inside[0][2], inside.at(-1)[2], 0, RD), { fill: c, alpha: a * 0.42 }); }
  const edge = range(140, (i) => at((i * RL) / 139, 0)); g.poly([...edge, ...edge.map((p) => add(p, [0, 9])).reverse()], { fill: shade(red, -0.4), stroke: look.edge, width: 1.4, join: "round" }).line(range(70, (i) => { const p = at((i + 0.5) * (RL / 70), 0); return [add(p, [0, 1.5]), add(p, [0, 7.5])]; }), { stroke: gold, width: 1.1, alpha: 0.7 });
  if (s.rug > RX - 80 && s.rug < RX + RL + 80) { const k = clamp((s.rug - RX + 90) / 120) * clamp((RX + RL + 60 - s.rug) / 120), p = [s.rug - 52 + 90, RY - 46 - 0.38 * 150]; hand(g, look, { at: [p[0] - 700 * (1 - k), p[1] - 400 * (1 - k)], pose: "press", scale: 1.25, sleeve: 1500 }); }
}
const i2 = (u, z) => (u > 400) !== (z > RD / 2);
