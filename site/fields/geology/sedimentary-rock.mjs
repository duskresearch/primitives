// A bed of sand cut open: grains sink, are pressed, fall apart when cut, are glued by minerals out of the water, and stand.
// The slump keeps its area: a loose bank settles at 34 degrees, the slope dry sand holds, and every grain gets the place that matches how deep it lay.
import { clamp, dist, hash, lerp, phase, range, smooth, spread, TAU } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { drawSand, fossil, person, pine, push, rockColor, sand, strata } from "./parts.mjs";

const FLOOR = 120, TOP = -120, CUT = 420, BACK = 120, TAN = Math.tan((34 * Math.PI) / 180), SHELL = [66, 40, 42];
let made; const bed = () => made ?? (made = (() => {
  const S = sand({ w: 720, h: 120, size: 31, seed: 6 }).map((q) => ({ ...q, c: [q.c[0] + 300, q.c[1]], cell: q.cell.map((p) => [p[0] + 300, p[1]]) })), near = S.reduce((a, b) => (dist(b.c, [318, -34]) < dist(a.c, [318, -34]) ? b : a));
  const all = [near, ...S.filter((q) => q !== near && dist(q.c, SHELL) > SHELL[2] * 0.86)].map((q, i) => ({ ...q, late: i ? ((FLOOR - q.c[1]) / 240) * 0.82 + 0.18 * hash(i, 31) - 0.36 * smooth(clamp((480 - q.c[0]) / 430)) : 0.68 }));
  // the gaps between grains, as streams from left to right
  const key = (p) => `${Math.round(p[0])},${Math.round(p[1])}`, V = new Map(), join = (a, b) => { const k = key(a); if (!V.has(k)) V.set(k, { p: a, to: [] }); V.get(k).to.push(key(b)); }; S.forEach((q) => q.cell.forEach((p, i) => { const n = q.cell[(i + 1) % q.cell.length]; if (dist(p, n) > 1) { join(p, n); join(n, p); } }));
  const streams = range(9, (n) => { const y0 = -100 + n * 16; let k = null, best = 1e9; for (const [id, v] of V) { const d = Math.hypot(v.p[0] - 120, v.p[1] - y0); if (d < best) { best = d; k = id; } } const out = [V.get(k).p], been = new Set([k]); for (let i = 0; i < 90 && out.at(-1)[0] < 540; i++) { const v = V.get(k); let top = -1e9, go = null; for (const id of v.to) { if (been.has(id) || !V.has(id)) continue; const q = V.get(id).p, w = (q[0] - v.p[0]) - 0.5 * Math.abs(q[1] - y0); if (w > top) { top = w; go = id; } } if (!go) break; been.add(go); k = go; out.push(V.get(k).p); } return out; });
  return { all, streams };
})());

/** Where the loose sand right of x = xf ends up once nothing holds it. h: height above the floor. */
const slump = (xf) => { const W = CUT - xf, H = FLOOR - TOP; let c = W + H / (2 * TAN); if (c * TAN < H) c = Math.sqrt((2 * W * H) / TAN); return (x, h) => { const v = TAN * (c - Math.sqrt(Math.max(0, c * c - (2 * W * h) / TAN))); return [xf + ((x - xf) / (W || 1)) * Math.max(0, c - v / TAN), v]; }; };
const round = (P) => P.flatMap((p, i) => { const q = P[(i + 1) % P.length]; return [[lerp(p[0], q[0], 0.25), lerp(p[1], q[1], 0.25)], [lerp(p[0], q[0], 0.75), lerp(p[1], q[1], 0.75)]]; });
const heaps = new Map();
/** The fallen grains, packed: they start where the slump puts them, then push apart until none overlap, on the floor, against the standing part and under the slope. */
const heap = (xf) => { const id = Math.round(xf); if (heaps.has(id)) return heaps.get(id); if (heaps.size > 40) heaps.clear();
  const at = slump(xf), W = CUT - xf, H = FLOOR - TOP; let c = W + H / (2 * TAN); if (c * TAN < H) c = Math.sqrt((2 * W * H) / TAN);
  const L = bed().all.map((q, i) => ({ i, q })).filter(({ q }) => q.c[0] > xf && q.c[0] < CUT).map(({ i, q }) => { const [x, h] = at(q.c[0], FLOOR - q.c[1]); return { i, x: x + spread(i, 51) * 5, h: h + spread(i, 52) * 5, r: q.far * 0.74 }; }), nx = Math.sin(Math.atan(TAN)), nh = Math.cos(Math.atan(TAN));
  for (let k = 0; k < 220; k++) { for (const a of L) a.h -= 0.8; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j], dx = b.x - a.x, dh = b.h - a.h, w = a.r + b.r; if (Math.abs(dx) >= w || Math.abs(dh) >= w) continue; const d = Math.hypot(dx, dh) || 0.1; if (d < w) { const m = ((w - d) / d) * 0.42; a.x -= dx * m; a.h -= dh * m; b.x += dx * m; b.h += dh * m; } }
    for (const a of L) { const over = (a.x - xf) * nx + a.h * nh - c * nx + a.r * 0.6; if (over > 0) { a.x -= over * nx * 0.5; a.h -= over * nh * 0.5; } a.x = Math.max(a.x, xf + a.r * 0.8); a.h = clamp(a.h, a.r * 0.9, H); } }
  const over = (a, k) => L.some((b) => b !== a && b.h > a.h + a.r * 0.35 && (b.x - a.x) * k > -a.r * 0.2 && Math.hypot(b.x - a.x, b.h - a.h) < (a.r + b.r) * 1.45); // buried: something lies on it from the left and from the right
  const out = new Map(L.map((a) => [a.i, [a.x, a.h, over(a, 1) && (over(a, -1) || (a.x - xf < a.r * 1.6 && a.h < H - 2.4 * a.r)) ? 1 : 0]])); heaps.set(id, out); return out; };
const edgeOf = (f) => lerp(BACK, CUT, f); const safe = (s) => edgeOf(s.front) >= bed().all[0].c[0]; // whether the glue has reached the blue-green grain

const RIDGE = [["sandstone", 820, 0], ["shale", 300, 330], ["limestone", 460, 0], ["shale", 270, 300], ["redbed", 900, 0], ["shale", 170, 190], ["sandstone", 300, 0]]; // from the bottom up: kind, thickness, how far its slope runs in
const PILE = [["shale", 26], ["sandstone", 84], ["shale", 34], ["redbed", 96], ["shale", 24], ["limestone", 70], ["shale", 30], ["sandstone", 130], ["shale", 40], ["redbed", 160]];

export default {
  ask: "How does loose sand turn into solid stone?",
  live: true, still: 3,
  opening: { fill: 1.25, mud: 0, load: 0, press: 0, cut: 0, glue: 0, flow: 0, front: 0, wall: 0, wet: 1, cliff: 0 },
  frame: [80, -360, 560, 500], tall: [150, -330, 340, 480],
  title: { set: { fill: 0.5 }, frame: [40, -340, 640, 480], tall: [196, -300, 270, 440], at: "tl", tallRoom: [0, 0.2, 1, 1], flood: "sea" },
  beats: [
    { say: "A river carries sand to the sea. Out there the water slows down, and the grains sink to the bottom.", set: { fill: 0.76 }, frame: [185, -270, 440, 400], tall: [215, -320, 235, 475], at: "tl", flood: "sea" },
    { say: "The sand lands within minutes. Fine mud can hang in the water for days, then settles on top as a dark skin. Every flood adds another pair of layers.", set: { mud: 0.6 }, frame: [170, -350, 380, 300], tall: [190, -350, 260, 380], at: "tr", flood: "sea" },
    { say: "Flood by flood the pile grows, until hundreds of meters lie on top. The weight presses the grains together and drives the water out.", set: { mud: 1, load: 1, press: 0.5 }, frame: [140, -430, 420, 550], tall: [170, -400, 300, 520], at: "bl", on: "basalt", flood: "sea" },
    { say: "Cut it open, and it still pours like sugar.", size: "l", set: { press: 0.5, cut: 1, wet: 0 }, frame: [100, -150, 520, 300], tall: [226, -240, 268, 385], at: "tr", room: [0, 0.16, 1, 1] },
    { say: "Nothing holds one grain to the next. But water keeps seeping through the gaps, and the minerals dissolved in it settle on every grain as a thin crust.", set: { press: 0.5, glue: 0.5, flow: 1 }, frame: [262, -74, 116, 78], tall: [282, -96, 74, 118], at: "bl", flood: "sea" },
    { say: "The crusts thicken until they meet, and every grain is glued to its neighbors. Cut it now and it stands. This is sandstone.", set: { press: 0.5, cut: 1, glue: 1, wet: 0 }, frame: [100, -150, 520, 300], tall: [226, -262, 268, 405], at: "tr", room: [0, 0.16, 1, 1] },
    { say: "Millions of years later, rivers and wind cut down through the whole pile. Every stripe was once loose sand, mud or broken shells. Water left glue between the grains, and now they stand as cliffs.", set: { press: 0.5, cut: 1, glue: 1, wet: 0, cliff: 1 }, frame: [-2300, -3420, 4100, 3680], tall: [-1150, -3560, 2700, 3900], at: "r" },
  ],
  play: { say: "Spread the glue until the blue-green grain is safe. Then take the wall away.", at: "tr", set: { press: 0.5, wet: 0, wall: 1, front: 0.42, cut: 0, glue: 0, cliff: 0, flow: 0 }, frame: [70, -160, 550, 310], tall: [112, -225, 345, 400], room: [0, 0.16, 1, 1] },
  handles: [{ key: "front", min: 0, max: 1, label: "How far the glue has spread", from: 8, value: (s) => `Glue has spread through ${Math.round(s.front * 100)} percent of the bank, and ${safe(s) ? "past" : "not yet to"} the blue-green grain`, at: (s) => [edgeOf(s.front), TOP + 2] }],
  buttons: [{ name: "pull", label: "Take the wall away", from: 8, lasts: 3.4, says: (s) => (s.front > 0.98 ? "Nothing falls. The whole bank is stone." : safe(s) ? "The loose sand pours out. The glued part stands, with the blue-green grain in it." : "The loose sand pours out, and the blue-green grain goes with it. Only the glued part stands.") }],
  thumb: 1, strip: [1, 4, 5, 7],
  draw(g, s, env) {
    const { look, t, view } = env, since = env.since?.pull ?? Infinity, pulled = Number.isFinite(since) && s.wall > 0.5, B = bed();
    const go = pulled ? clamp((since - 0.35) / 2.8) : phase(s.cut, 0.5, 1), lift = 1 - phase(s.wall, 0.55, 1) + (pulled ? clamp(since / 0.75) ** 1.7 : 0), hold = phase(s.glue, 0.25, 0.7), tall = lerp(1.13, 1, s.press / 0.5), dry = 1 - s.wet, xf = edgeOf(s.front), put = go > 0 ? heap(xf) : null;
    g.flood(look.ground); if (s.wet > 0) { const y1 = FLOOR, sky = lerp(FLOOR, view[1] - 8, phase(s.wet, 0.08, 0.92)); g.with({ clip: [[view[0], sky], [view[2], sky], [view[2], y1], [view[0], y1]] }, () => { g.rect(view[0], view[1], view[2] - view[0], y1 - view[1], { fill: g.linear([0, -430], [0, y1], [[0, shade(look.sea, -0.12)], [0.55, look.sea], [1, shade(look.sea, -0.34)]]) }); for (let i = 0; i < 5; i++) { const x = -60 + i * 190 + 14 * Math.sin(t * 0.25 + i); g.poly([[x, view[1]], [x + 60 + 18 * hash(i, 2), view[1]], [x + 210, y1], [x + 70, y1]], { fill: look.ice, alpha: 0.045 }); } }); if (sky > view[1]) g.line([[view[0], sky], [view[2], sky]], { stroke: look.ice, width: 2, alpha: 0.85 }); }
    const floor = mix(look.basalt, mix(look.ground, look.rust, 0.3), smooth(dry)); g.rect(view[0], FLOOR, view[2] - view[0], Math.max(1, view[3] - FLOOR), { fill: floor }).line([[view[0], FLOOR], [view[2], FLOOR]], { stroke: look.edge, width: 1.6 });
    if (s.cliff > 0) mesa(g, look, s.cliff);
    const near = 1 - phase(s.cliff, 0.2, 0.42); if (near > 0) g.with({ alpha: near }, () => {
      const G = B.all.map((q, i) => { // where each grain is now
        let [x, y] = q.c, turn = 0, moved = 0, deep = 0; const h = (FLOOR - y) * tall; y = FLOOR - h; const drop = Math.max(0, q.late - s.fill) * 1150; let cell = q.cell;
        if (drop) { x += Math.min(1, drop / 50) * 9 * Math.sin(t * (0.7 + 0.5 * hash(i, 3)) + i * 2); y -= drop; turn = drop * 0.014 * spread(i, 4) + Math.min(1, drop / 50) * 0.3 * Math.sin(t * 0.8 + i); }
        if (dry > 0) { const side = q.c[0] < CUT; cell = cell.map((p) => [side ? lerp(p[0], Math.min(p[0], CUT), dry) : lerp(p[0], Math.max(p[0], CUT), dry), p[1]]); }
        if (q.c[0] >= CUT) x += 1500 * Math.max(phase(s.cut, 0.28, 0.72), phase(s.wall, 0, 0.6)) ** 1.3;
        else if (go > 0 && q.c[0] > xf) { const e = clamp((go - 0.5 * ((CUT - q.c[0]) / (CUT - BACK)) - 0.06 * hash(i, 5)) / 0.42), [nx, nh, inner] = put.get(i) ?? [x, h, 0], k = (1 - hold) * smooth(e), kd = (1 - hold) * e * e * (2.2 - 1.2 * e); moved = k; deep = inner * clamp((e - 0.5) * 2); turn += k * ((nx - x) / 15) * 0.8; x += (nx - x) * k; y = FLOOR - lerp(h, nh, kd); }
        const gl = Math.max(s.glue, s.front > 0 ? smooth(clamp((xf - q.c[0]) / 10 + 0.5)) : 0), ca = Math.cos(turn), sa = Math.sin(turn); if (moved > 0) { let low = -1e9; for (const p of cell) low = Math.max(low, y + ((p[0] - q.c[0]) * sa + (p[1] - q.c[1]) * ca) * 0.9); if (low > FLOOR) y -= (low - FLOOR) * clamp(moved * 3); } return { ...q, c: [x, y], gl, moved, deep, drop, k: q.k, i, cell: cell.map((p) => { const u = p[0] - q.c[0], v = p[1] - q.c[1]; return [x + u * ca - v * sa, y + u * sa + v * ca]; }) };
      }).filter((q) => q.c[0] > view[0] - 40 && q.c[0] < view[2] + 40);
      const pore = mix(shade(look.sea, -0.38), mix(look.shadow, look.ground, 0.24), smooth(dry)), rust = mix(look.rust, look.lava, 0.12), grow = (q, k) => q.cell.map((p) => [q.c[0] + (p[0] - q.c[0]) * k, q.c[1] + (p[1] - q.c[1]) * k]);
      g.poly(G.filter((q) => q.drop < 2).map((q) => { const p = grow(q, q.moved > 0 ? lerp(1.04, 0.9, clamp(q.moved * 4)) + 0.55 * q.deep : lerp(0.8, 1.04 + (tall - 1) * 1.5, clamp((s.fill - q.late) * 6))); return (q.moved > 0 ? round(p) : p).map(([x, y]) => [x, Math.min(y, FLOOR)]); }), { fill: pore });
      if (go > 0 && hold < 1) g.poly(between(G.filter((q) => q.moved > 0 || (q.c[0] < xf && q.c[0] > xf - 80))), { fill: pore });
      if (s.flow > 0.6) seep(g, look, B.streams, t, phase(s.flow, 0.6, 1), (p) => [p[0], FLOOR - (FLOOR - p[1]) * tall]);
      g.circle([SHELL[0], FLOOR - (FLOOR - SHELL[1]) * tall - Math.max(0, 0.5 - s.fill) * 1150], SHELL[2] * 1.36, { fill: mix(pore, rust, Math.max(s.glue, s.front > 0 ? 1 : 0)) });
      const glued = G.filter((q) => q.gl > 0.01), crust = glued.map((q) => grow(q, lerp(0.8, 1.012, q.gl))); if (crust.length) { g.poly(crust, { fill: rust }); g.poly(crust, { stroke: mix(look.cream, look.rust, 0.45), width: 1, alpha: 0.6 }); }
      drawSand(g, look, G.map((q) => (q.i ? q : { ...q, far: 0, c: [1e6, 1e6] })), { press: s.press, gap: false });
      if (SHELL[0] > view[0] - 80) fossil(g, look, "shell", [SHELL[0], FLOOR - (FLOOR - SHELL[1]) * tall - Math.max(0, 0.5 - s.fill) * 1150], SHELL[2] * 0.9, { rot: -0.5 });
      const Q = G.find((q) => q.i === 0); if (Q) drawSand(g, look, [Q], { press: s.press, gap: false });
      if (s.mud > 0) silt(g, look, s, t, FLOOR - 240 * tall - 1000 * phase(dry, 0, 0.45), view);
      if (s.load > 0) { const y = FLOOR - 240 * tall - 30 * s.mud, b1 = 0; let b0 = y; PILE.forEach(([kind, h], n) => { b0 -= h; const up = (1 - phase(s.load, 0.3 + n * 0.04, 0.62 + n * 0.04)) * (700 + n * 60); if (b0 + h - up < view[1]) return; g.with({ at: [0, -up] }, () => { strata(g, look, { layers: [{ kind, h }], x0: -420, x1: 1020, y: b0, mark: 13, seed: 4 + n, rough: 0 }); g.line([[[-420, b0], [1020, b0]], [[-420, b0 + h], [1020, b0 + h]]], { stroke: look.edge, width: 1.2 }); }); }); for (const x of [220, 330, 440]) push(g, look, [x, y - 110 * s.load], [x, y + 4], { thick: 17, alpha: phase(s.load, 0.8, 1) }); }
      if (lift < 1) board(g, look, lift * 420);
    });
  },
  notes: {
    answer: "Most sedimentary rock is made of loose grains that settled in layers, were buried, and were glued together. Weight presses the grains close, and for sand that alone does not make stone. Water seeping between them leaves minerals behind, and these grow until they fill the gaps and lock every grain in place.",
    meet: [
      ["Concrete", "People make sedimentary rock in a hurry: sand and gravel, held together by a cement that grows crystals in the gaps."],
      ["The Grand Canyon", "Its walls are a pile of old sea floors, sand dunes and river mud, one on top of another."],
      ["Chalk cliffs", "The white cliffs of Dover are made mostly of tiny plates that once covered algae, living things that drifted in the sea and were too small to see."],
      ["Fossils", "Nearly all of them are found in sedimentary rock, because settling sand and mud bury things gently."],
    ],
    number: ["2/3", "About this share of the Earth's land has sedimentary rock or loose sediment at the surface. It is a thin skin, and most of the crust below it is not."],
    wrong: ["Sand turns to stone if you press it hard enough.", "Pressing packs the grains together. It takes mineral glue in the gaps to make them stay."],
    about: { name: "Sedimentary rock", wiki: "https://en.wikipedia.org/wiki/Sedimentary_rock" }, see: ["geology/strata", "geology/delta", "motion/terminal-velocity", "chemistry/crystallization"],
  },
};

/** The gaps inside a loose heap: every three grains that lie side by side close one in. Nothing is drawn outside the grains, so the heap has no skin. */
function between(L) {
  const T = [], touch = (a, b) => Math.hypot(a.c[0] - b.c[0], a.c[1] - b.c[1]) < (a.far + b.far) * lerp(0.98, 1.34, Math.max(a.moved > 0 ? a.deep : 1, b.moved > 0 ? b.deep : 1)), N = L.map((a, i) => { const n = []; for (let j = i + 1; j < L.length; j++) if (touch(a, L[j])) n.push(j); return n; });
  L.forEach((a, i) => N[i].forEach((j, m) => { for (let k = m + 1; k < N[i].length; k++) if (N[j].includes(N[i][k])) T.push([a.c, L[j].c, L[N[i][k]].c]); }));
  for (const a of L) if (a.c[1] > FLOOR - a.far * 1.3) for (const b of L) if (b.c[0] > a.c[0] && b.c[1] > FLOOR - b.far * 1.3 && touch(a, b)) T.push([a.c, b.c, [b.c[0], FLOOR], [a.c[0], FLOOR]]);
  return T;
}
/** Water on its way through the gaps, carrying specks of mineral. */
function seep(g, look, streams, t, a, map) {
  const lines = streams.map((l) => l.map(map)); g.line(lines, { stroke: mix(look.sea, look.ice, 0.35), thick: 1.6, alpha: 0.5 * a, cap: "round", join: "round" });
  const at = (l, u) => { const f = u * (l.length - 1), i = Math.min(l.length - 2, Math.floor(f)); return [lerp(l[i][0], l[i + 1][0], f - i), lerp(l[i][1], l[i + 1][1], f - i)]; };
  lines.forEach((l, n) => { if (l.length < 3) return; for (let k = 0; k < 26; k++) { const p = at(l, ((k + 0.7 * hash(k, n)) / 26 + t * 0.012) % 1); g.circle(p, 0.75 + 0.4 * hash(k, n + 9), { fill: k % 3 ? look.cream : mix(look.lava, look.cream, 0.35), alpha: a }); } });
}
/** Mud: specks that sink long after the sand, and the dark skin they build. */
function silt(g, look, s, t, y, view) {
  const h = 32 * s.mud, c = rockColor(look, "shale"), L = [[], []]; strata(g, look, { layers: [{ kind: "shale", h: Math.max(0.01, h) }], x0: -420, x1: 1020, y: y - h, mark: 9, rough: 0 }); g.line([[-420, y - h], [1020, y - h]], { stroke: look.edge, width: 1.2, alpha: clamp(s.mud * 5) });
  for (let i = 0; i < 900; i++) { const late = 0.1 + 0.95 * hash(i, 41), up = (late - s.mud) * 760; if (up <= 0) continue; const p = [lerp(-420, 1020, hash(i, 42)) + 12 * Math.sin(t * 0.3 + i), y - h - up + 5 * Math.sin(t * 0.4 + i * 2)], r = 1.9 + 2.6 * hash(i, 43) ** 2, a = hash(i, 44) * TAU + t * 0.2; const top = view[1] + (view[3] - view[1]) * 0.33, z = clamp((p[1] - top) / 40); if (z > 0) L[i % 2].push([[1.5, 0], [0.3, 0.6], [-1.4, 0.2], [-0.4, -0.6]].map(([u, v]) => [p[0] + z * r * (u * Math.cos(a) - v * Math.sin(a)), p[1] + z * r * (u * Math.sin(a) + v * Math.cos(a))])); }
  const a = clamp(s.mud * 6) * (1 - s.load); g.poly(L[0], { fill: mix(c, look.cream, 0.25), alpha: a }).poly(L[1], { fill: mix(c, look.basalt, 0.3), alpha: a });
}
/** The plank that holds the bank up. up: how far it has slid off to the side. */
function board(g, look, up) {
  const x = CUT + 1, w = 17, y0 = TOP - 2, c = mix(look.rust, look.ochre, 0.42); g.with({ at: [up, 0] }, () => {
    g.poly([[x + w, y0], [x + w + 16, y0 - 14], [x + w + 16, FLOOR - 14], [x + w, FLOOR]], { fill: shade(c, -0.42), stroke: look.edge, width: 1.4 }).poly([[x, y0], [x + w, y0], [x + w + 16, y0 - 14], [x + 16, y0 - 14]], { fill: shade(c, 0.3), stroke: look.edge, width: 1.4 }).rect(x, y0, w, FLOOR - y0, { fill: c, stroke: look.edge, width: 1.7 });
    g.line(range(3, (i) => range(16, (k) => [x + 4 + i * 4.6 + 1.1 * Math.sin(k * 0.9 + i * 2), lerp(y0 + 3, FLOOR - 3, k / 15)])), { stroke: shade(c, -0.4), width: 0.9, alpha: 0.7 }); });
}
/** The pile, lifted and cut through: hard layers stand as walls, soft ones wear back into slopes. The wall runs on off the page to the left. */
function mesa(g, look, k) {
  const far = phase(k, 0, 0.6), LEFT = -7000; g.with({ at: [0, (1 - far) * 2600] }, () => { for (const [x, w, h] of [[1500, 520, 560], [2350, 900, 760]]) g.poly([[x - w * 0.3, FLOOR], [x, FLOOR - h * 0.42], [x + w * 0.03, FLOOR - h], [x + w * 0.9, FLOOR - h], [x + w * 0.97, FLOOR - h * 0.42], [x + w * 1.35, FLOOR]], { fill: mix(look.ground, look.rust, 0.22) }); });
  let y = FLOOR, r = CUT;
  RIDGE.forEach(([kind, h, run], n) => {
    const y1 = y - h, hard = !run, r1 = r - (hard ? 40 : run), drop = (1 - phase(k, n ? 0.05 + n * 0.06 : 0, n ? 0.5 + n * 0.07 : 0.24)) * (n ? 5600 : 1700), N = 24, notch = (i) => (i % N ? (hard ? -46 * hash(Math.floor(i / 3) + n * 9, 3) - 14 * hash(i + n * 40, 4) : 16 * spread(i + n * 9, 3)) : 0), R = range(N + 1, (i) => [lerp(r, r1, hard ? i / N : (i / N) ** 0.8) + notch(i), lerp(y, y1, i / N)]), shape = [[LEFT, y], ...R, [LEFT, y1]], c = rockColor(look, kind);
    g.with({ at: [0, -drop] }, () => {
      g.poly(shape, { fill: c }); g.with({ clip: shape }, () => {
        const beds = hard ? Math.round(h / 95) : 3, own = range(beds, (i) => ({ kind, h: (h / beds) * (i === beds - 1 ? 1.2 : 0.94 + 0.1 * hash(i, n + 60)), color: shade(mix(c, look.cream, hash(i, n + 61) * 0.16), -0.13 * hash(i, n + 62)) })); strata(g, look, { layers: own, x0: LEFT, x1: r + 60, y: y1, mark: kind === "limestone" ? 46 : 60, rough: 15, seed: n + 2, line: 0.55, step: 90, marks: 0.7 });
        if (hard) for (let i = 0; i < 46; i++) { const x = r - 40 - 150 * i - 110 * hash(i + n * 50, 6), top = y1 + h * 0.5 * hash(i + n * 50, 7) * (i % 3 ? 1 : 0), end = i % 4 ? lerp(top, y, 0.45 + 0.5 * hash(i, n + 8)) : y, w = 26 + 60 * hash(i + n * 50, 9), zig = range(6, (q) => [x + 26 * spread(q + i * 7, n + 10), lerp(top, end, q / 5)]); g.poly([...zig, ...[...zig].reverse().map(([p, q], j) => [p + w * (1 - 0.5 * hash(j + i, 11)), q])], { fill: look.shadow, alpha: 0.2 }).line(zig, { stroke: look.edge, width: 1, alpha: 0.65 }); }
        else for (let i = 0; i < 40; i++) { const x = r - 180 * i - 120 * hash(i + n * 50, 6) - 60, w = 34 + 60 * hash(i, n + 7); g.poly([[x - run * 0.55, y1], [x - run * 0.55 + w * 0.3, y1], [x + w, y], [x - w * 0.4, y]], { fill: look.shadow, alpha: 0.2 }); }
        g.poly([...R.map(([p, q], i) => [p - (hard ? 150 : 210) - 60 * hash(i + n * 30, 12), q]), [r + 90, y1], [r + 90, y]], { fill: look.shadow, alpha: 0.34 });
        g.poly([[LEFT, y1], [r, y1], [r, y1 + 24], [LEFT, y1 + 24]], { fill: hard ? shade(c, 0.5) : look.shadow, alpha: hard ? 0.6 : 0.45 });
      });
      g.poly(shape, { stroke: look.edge, width: 1.7 }); if (n === RIDGE.length - 1) for (let i = 0; i < 15; i++) pine(g, look, [r1 - 130 - 330 * i - 190 * hash(i, 71), y1 + 6], 170 + 110 * hash(i, 72));
    }); y = y1; r = r1;
  });
  g.with({ at: [0, (1 - phase(k, 0.3, 0.75)) * 900] }, () => { for (let i = 0; i < 15; i++) { const q = 96 - i * 5 + 18 * hash(i, 81), x = CUT + 10 + i * 27 + 30 * hash(i, 82); g.poly(range(7, (j) => { const a = ((j + 0.4 * spread(j + i * 9, 83)) / 7) * TAU; return [x + q * Math.cos(a), FLOOR - q * 0.55 + q * 0.66 * Math.sin(a)]; }), { fill: shade(mix(look.ochre, look.rust, 0.5 * hash(i, 84)), -0.12), stroke: look.edge, width: 1.1 }); } });
  g.shadow([1130, FLOOR + 62], 110, 16, 0.5 * k); person(g, look, [1130, FLOOR + 60], 230, { flip: true, step: 0.2 });
}
