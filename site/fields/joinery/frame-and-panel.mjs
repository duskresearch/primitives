import { clamp, lerp, phase, range } from "../../engine/math.mjs";
import { shade } from "../../engine/color.mjs";
import { space, turned } from "../../engine/solid.mjs";
import { block, box, carve, cast, chalk, MOVES, section, timbers, tree, warm } from "./parts.mjs";

// Millimeters, all at true scale: nothing on this page is enlarged. A door 600 by 880, 24 thick. Its frame is walnut, 72 wide, with a groove 12 deep and 8 wide.
// The panel is made in winter, 5 short of the bottom of each groove. wet: points of moisture since then (indoors, summer is about +4).
const DW = 600, DH = 880, TH = 24, SW = 72, BR = 96, GD = 12, ROOM = 5, CUT = 190, INNER = DW / 2 - SW, PW = INNER + GD - ROOM, CASE = 1900, GAP = 3;
const grown = (half, wet, wood = "cherry") => half * MOVES[wood].t * wet, STAND = [["y", -90], ["z", 90]], LIE = [["x", 90]];
const R = Math.PI / 180, flat = (p, s) => { const a = s.yaw * R, b = s.pitch * R; return [p[0] * Math.cos(a) - p[1] * Math.sin(a), -(p[0] * Math.sin(a) + p[1] * Math.cos(a)) * Math.sin(b) - p[2] * Math.cos(b)]; };
/** Where the camera looks. side: 0 at the door, 1 at the cupboard. It draws back first, then goes across, then moves in, so that one of them is always in view. */
const aim = (s) => [s.x + CASE * phase(s.side, 0.3, 0.7), s.y, s.z], between = (s) => 1 - s.dip * Math.sin(Math.PI * clamp(s.side)) ** 2;
const page = (p, s) => { const o = flat(aim(s), s), q = flat(p, s); return [q[0] - o[0], q[1] - o[1]]; };
const F = (w, h, dx = 0, dy = 0) => [-w / 2 + dx, -h / 2 + dy, w, h];

// ---- pieces. Upright ones: own x is height, own y points to the left of the door, own z to the front
const WAL = (i) => tree({ at: [[-30, 44, 12, -16][i], -88 - 6 * i], gap: 7, seed: 5 + i, sway: 6 }), PANEL = tree({ at: [26, -120], gap: 8, seed: 4, sway: 26, taper: 0.09 });
const post = (side) => carve([box(0, DH, -SW / 2, SW / 2, 0, TH)], side < 0 ? box(-1, DH + 1, -SW / 2 - 1, -SW / 2 + GD, 8, 16) : box(-1, DH + 1, SW / 2 - GD, SW / 2 + 1, 8, 16), side < 0 ? [box(12, BR - 12, -SW / 2, 8, 8, 16), box(DH - SW + 12, DH - 12, -SW / 2, 8, 8, 16)] : [box(12, BR - 12, -8, SW / 2, 8, 16), box(DH - SW + 12, DH - 12, -8, SW / 2, 8, 16)]);
const rail = (h, top) => [...carve([box(-INNER, INNER, 0, h, 0, TH)], top ? box(-INNER - 1, INNER + 1, -1, GD, 8, 16) : box(-INNER - 1, INNER + 1, h - GD, h + 1, 8, 16)), box(-INNER - 42, -INNER, top ? GD : 12, top ? h - 12 : h - GD, 8, 16), box(INNER, INNER + 42, top ? GD : 12, top ? h - 12 : h - GD, 8, 16)];
const LEFT = post(-1), RIGHT = post(1), TOP = rail(SW, true), LOW = rail(BR, false);
const X0 = BR - 8, X1 = DH - SW + 8, ring = (inset, z) => [[X0 + inset, -PW + inset, z], [X1 - inset, -PW + inset, z], [X1 - inset, PW - inset, z], [X0 + inset, PW - inset, z]];
const slope = (a, za, b, zb) => { const p = ring(a, za), q = ring(b, zb); return block([p, q, ...range(4, (i) => [p[i], p[(i + 1) % 4], q[(i + 1) % 4], q[i]])]); };
const FIELD = [box(X0, X1, -PW, PW, 8, 16), slope(11, 16, 54, 21), slope(57, 21, 57.5, 24)];
const both = (b) => ({ all: b, low: section(b, "x", CUT), high: section(b, "x", CUT, { keep: 1 }) }), L = both(LEFT), Rt = both(RIGHT), P = both(FIELD);
const SLAB = [[-300, -96], [-96, 118], [118, 300]].map(([a, b], i) => ({ blocks: [box(0, DH, -b, -a, 0, TH)], rings: tree({ at: [-(a + b) / 2 + [30, -12, 24][i], [-84, -70, -96][i]], gap: 10, seed: 31 + i, sway: 15, taper: 0.06 }) }));

// ---- the cupboard: two openings, each 3 wider than its door
const O = DW + GAP, LEGS = [-O - 60, -20, O + 20].map((a, i) => [a, a + 40, i]), wide = (a, b, c, d, e, f, k) => ({ blocks: [box(a, b, c, d, e, f)], wood: "maple", rings: tree({ at: [20 * k, -90], gap: 9, seed: 40 + k }), at: [CASE, 0, 0] });
const CUPBOARD = [...LEGS.map(([a, b, i]) => ({ blocks: [box(-3, DH + 4, -(b - a) / 2, (b - a) / 2, -280, 0)], wood: "maple", rings: tree({ at: [6 * i - 40, -60], gap: 9, seed: 44 + i }), at: [CASE + (a + b) / 2, 0, 0], turn: STAND })), wide(-O - 60, O + 60, -6, 280, DH + 4, DH + 44, 1), wide(-O - 60, O + 60, 0, 280, -43, -3, 2)];
const INSIDE = [{ blocks: [box(-O - 60, O + 60, 280, 284, -43, DH + 44)], wood: "walnut", at: [CASE, 0, 0], color: undefined }, ...[260, 560].map((z) => ({ blocks: [box(-O - 20, -20, 30, 280, z, z + 16)], wood: "maple", rings: tree({ at: [z / 9, -80], gap: 9, seed: z }), at: [CASE, 0, 0] }))];
const LATER = [...["all", "low", "high"].flatMap((k) => [{ blocks: L[k], wood: "walnut", rings: WAL(0) }, { blocks: Rt[k], wood: "walnut", rings: WAL(1) }, { blocks: P[k], rings: PANEL }]), { blocks: TOP, wood: "walnut", rings: WAL(2) }, { blocks: LOW, wood: "walnut", rings: WAL(3) }, ...SLAB, ...CUPBOARD, ...INSIDE];
const RINGS = range(4, WAL);

export default {
  ask: "Why do so many doors have panels?",
  // go: 0 an empty frame, 1 its right side off, 2 the panel halfway in, 3 in, 4 closed, 5 the top half of the door lifted away
  opening: { yaw: -30, pitch: 13, side: 0, x: 0, y: 0, z: 440, go: 3, wet: 0, ajar: 0, dip: 0.4 },
  frame: F(760, 940), tall: F(760, 1040),
  title: { set: { x: 70, z: 440, go: 3.3 }, room: [0.635, 0.08, 0.985, 0.93], frame: F(680, 960), tall: F(880, 1000) },
  beats: [
    { say: "This cupboard has two doors, both made in winter. The left one is a frame around a panel. The right one is a solid slab.", at: "bl", set: { side: 1, z: 430, yaw: 19, pitch: 11 }, room: [0.03, 0.06, 0.97, 0.79], frame: F(1420, 1080, 0, -22), tall: F(1300, 1330) },
    { say: "In summer the wood soaks up water from the air. The slab wants to grow 6 millimeters wider, shown in blue. The gap beside it was only 3, so the door jams.", at: "r", set: { side: 1, x: O - 8, y: 0, z: 842, yaw: 19, pitch: 17, wet: 4, go: 0, dip: 0.72 }, frame: F(130, 122), tall: F(104, 138) },
    { say: "So build a frame instead. Wood swells across its grain and hardly at all along it, and these pieces are narrow. Together they grow about a millimeter and a half.", at: "r", set: { yaw: 24, pitch: 13, go: 0, dip: 0.72 }, frame: F(660, 960), tall: F(720, 1020) },
    { say: "The panel slides into its groove without any glue.", size: "l", at: "l", set: { x: 190, z: 440, yaw: 24, pitch: 16, go: 1.95 }, frame: F(1040, 1000), tall: F(980, 1080) },
    { say: "Cut the door across and look in the groove. The panel stops short of the bottom. The blue is its room to grow.", at: "tl", set: { x: -246, y: 6, z: CUT - 6, yaw: 27, pitch: 58, go: 5 }, room: [0, 0.13, 1, 1.12], frame: F(150, 78), tallRoom: [0, 0.12, 1, 0.94], tall: F(110, 150) },
    { say: "In summer the panel swells past the thin blue line, its winter edge. It stops short of the bottom, so it doesn't push on the frame.", at: "tl", set: { x: -238, y: 10, z: CUT, yaw: 27, pitch: 64, go: 5, wet: 4, dip: 0.82 }, room: [0, 0.2, 1, 1.2], frame: F(76, 40), tallRoom: [0, 0.08, 1, 0.9], tall: F(54, 72) },
    { say: "All summer the panel swells inside the groove, where it pushes on nothing. The frame hardly grows, so this door still opens. The slab beside it is stuck.", at: "bl", set: { side: 1, x: -20, z: 415, yaw: 24, pitch: 13, wet: 4, go: 5, ajar: 1, dip: 0.8 }, room: [0.03, 0.06, 0.97, 0.79], frame: F(1480, 1120, 0, -22), tall: F(1300, 1360) },
  ],
  play: { say: "Drag the edge of the panel to soak it. Go on past summer, until it forces the frame apart.", at: "tl", set: { side: 0, x: -232, y: 0, z: CUT - 24, yaw: 27, pitch: 54, go: 5, wet: 1, ajar: 0, dip: 0.75 }, room: [0, 0.055, 1, 0.965], frame: F(170, 92), tallRoom: [0, 0.16, 1, 0.9], tall: F(116, 150) },
  choices: true, buttons: [{ name: "winter", label: "Winter", from: 8, lasts: 1.2, set: { wet: 0 } }, { name: "summer", label: "Summer", from: 8, lasts: 1.2, set: { wet: 4 } }],
  handles: [{ key: "wet", min: -5, max: 15, from: 8, label: "Water in the panel, in points above winter", value: (s) => { const r = left(s.wet), k = push(s.wet); return r > 0.1 ? `The panel has ${r.toFixed(1)} millimeters of room left` : k > 0.1 ? `No room left. The panel has forced the frame ${(2 * k).toFixed(1)} millimeters wider` : "The panel touches the bottom of the groove"; }, at: (s) => page([-PW - grown(PW, s.wet) + 4.5, 12, CUT], s) }],
  thumb: 0,
  draw(g, s, env) {
    const { look } = env, o = flat(aim(s), s), far = between(s), w = space(g, { yaw: s.yaw, pitch: s.pitch, scale: far, at: [-o[0] * far, -o[1] * far] });
    warm(LATER, 24);
    if (s.side < 0.97) { const list = door(s, look, 0, s.go, 0); if (s.go < 4.02) cast(w, look, list, 0, { soft: 60, strength: 0.26 }); timbers(w, look, list); w.done(); if (s.go > 4) room(w, look, s); }
    if (s.side > 0.03) {
      const wantsTo = grown(DW, s.wet), grew = Math.min(GAP, wantsTo), list = [...CUPBOARD, ...door(s, look, CASE - O - 20 + DW / 2, 4, s.ajar)];
      SLAB.forEach((b) => list.push({ ...b, blocks: b.blocks, at: [CASE + 20 + DW / 2 + 0.05, TH, 0], turn: STAND, warp: (p) => [p[0], 300 - (300 - p[1]) * (1 + grew / DW), p[2]] }));
      list.push(knob(look, [CASE + 20 + DW - 38 + grew, 0, 440], 0));
      w.shadow([CASE, 60, -46], 860, 260, 0.3); w.done(); timbers(w, look, INSIDE); w.done(); timbers(w, look, list); w.done();
      if (grew > 0.05) { const a = CASE + 20 + DW, strip = (x0, x1, y) => [[x0, y, 0], [x1, y, 0], [x1, y, DH], [x0, y, DH]]; chalk(w, look, [strip(a, a + wantsTo, -0.3)]); w.done(); }
    }
  },
  notes: {
    answer: "Because wood swells across its grain in damp air and shrinks in dry air. A wide solid door grows enough to jam. In a paneled door, the wide part floats without glue in a groove around a narrow frame. The panel can swell and shrink inside the groove while the door stays almost the same size.",
    meet: [["Painted doors", "When a dry winter shrinks the panels, a thin line of bare wood can show along their edges. It was hidden in the groove when the door was painted."], ["Molded doors", "Many modern indoor doors are pressed from wood fiber and don't swell like a plank. They are still molded to look like panels."], ["Rubber balls", "Some makers drop small rubber balls into the groove. They squash when the panel swells and push it back to the middle when it shrinks."]],
    number: ["6 mm", "How much wider a solid cherry door 60 centimeters wide gets from a dry winter to a damp summer. Along its height it hardly changes."],
    wrong: ["Panels are there for decoration.", "The pattern came from a problem. A panel lets the widest piece of wood in the door move without anyone noticing."],
    about: { name: "Frame and panel", wiki: "https://en.wikipedia.org/wiki/Frame_and_panel" }, see: ["joinery/wood-movement", "joinery/breadboard-end", "joinery/mortise-and-tenon"],
  },
};

/** A brass knob on the front of whatever stands behind it. */
const knob = (look, at, up, spin = []) => ({ blocks: [box(-17, 17, -34, 0, -17, 17)], at: [at[0], at[1], at[2] + up], turn: spin, draw: (v) => { const o = [at[0], at[1], at[2] + up], turn = [["x", 90], ...spin], c = turned([0, -21, 0], spin); v.cylinder({ at: o, turn, r: 13, h: 3, color: look.brass }); v.cylinder({ at: o, turn, r: 5.5, h: 14, color: shade(look.brass, -0.25), layer: 1 }); v.sphere({ at: [o[0] + c[0], o[1] + c[1], o[2] + c[2]], r: 15, color: look.brass, gloss: 0.8, layer: 2 }); } });
/** How far a swollen panel has pushed each side of the frame, once it has run out of room. */
const push = (wet) => Math.max(0, grown(PW, wet) - ROOM - GD * MOVES.walnut.t * wet);
/** The room left in each groove, in millimeters. */
const left = (wet) => GD * (1 + MOVES.walnut.t * wet) + push(wet) - (GD - ROOM) - grown(PW, wet);
/** The paneled door around x = X, at a step of its making, opened by `ajar`. */
function door(s, look, X, go, ajar) {
  const off = phase(go, 0, 1) - phase(go, 3, 4), slide = go < 3 ? 1 - phase(go, 0.7, 3) : 0, lifted = phase(go, 4.05, 5), up = lifted > 0 ? 0.02 + 760 * lifted ** 1.6 : 0, k = push(s.wet), cut = go > 4.05;
  const wide = (p) => [p[0], p[1] * (1 + MOVES.cherry.t * s.wet), p[2]], fat = (e) => (p) => [p[0], e + (p[1] - e) * (1 + MOVES.walnut.t * s.wet), p[2]], half = INNER + SW / 2, y = TH, list = [], a = -34 * ajar, spin = ajar ? [["z", a]] : [], piv = [X - DW / 2, 0, 0];
  const put = (blocks, wood, rings, at, turn, warp) => { const q = ajar ? turned([at[0] - piv[0], at[1], at[2]], spin) : null; const t = { blocks, wood, rings, at: q ? [q[0] + piv[0], q[1], q[2]] : at, turn: [...turn, ...spin], warp: s.wet ? warp : undefined }; list.push(t); return t; };
  for (const [part, z] of cut ? [["low", 0], ["high", up]] : [["all", 0]]) {
    if (up > 750 && part === "high") continue;
    put(L[part], "walnut", RINGS[0], [X - half - k, y, z], STAND, fat(-SW / 2));
    put(Rt[part], "walnut", RINGS[1], [X + half + k + 210 * off, y - 90 * off, z], STAND, fat(SW / 2));
    if (go > 0.7) put(P[part], "cherry", PANEL, [X + 1900 * slide, y, z], STAND, wide);
  }
  if (up < 750) put(TOP, "walnut", RINGS[2], [X, y, DH - SW + up], LIE);
  put(LOW, "walnut", RINGS[3], [X, y, 0], LIE);
  const at = [X + half + k + 210 * off, -90 * off, 440], q = ajar ? turned([at[0] - piv[0], at[1], at[2]], spin) : null;
  if (up < 750) list.push(knob(look, q ? [q[0] + piv[0], q[1], q[2]] : at, up, spin));
  return list;
}
/** The room left in the groove, painted on the cut, with a line where the panel's edge was in winter. Once the frame gives way, the gap that opens at its corners. */
function room(w, look, s) {
  const e = GD * (1 + MOVES.walnut.t * s.wet), k = push(s.wet), p = PW + grown(PW, s.wet), a = clamp((s.go - 4.2) / 0.3), strips = [];
  if (a <= 0) return;
  for (const m of [-1, 1]) { const x0 = m * (INNER + e + k), x1 = m * p; if (Math.abs(x0) - p > 0.15) strips.push([[x0, 8, CUT], [x1, 8, CUT], [x1, 16, CUT], [x0, 16, CUT]]); }
  if (k > 0.03) for (const m of [-1, 1]) { const x0 = m * (INNER + k), x1 = m * INNER; strips.push([[x0, -0.1, 0], [x1, -0.1, 0], [x1, -0.1, BR], [x0, -0.1, BR]], [[x0, 0, BR], [x1, 0, BR], [x1, 8, BR], [x0, 8, BR]]); }
  const was = a * clamp(Math.abs(s.wet) / 1.5 - 0.1); if (was > 0) w.paint([0, 0, 0], () => { for (const m of [-1, 1]) w.g.line([w.p([m * PW, 8, CUT]), w.p([m * PW, 16, CUT])], { stroke: look.chalk, thick: 0.42, alpha: was, cap: "butt" }); }, { layer: 3 });
  if (strips.length) { chalk(w, look, strips, { alpha: a }); }
  w.done();
}
