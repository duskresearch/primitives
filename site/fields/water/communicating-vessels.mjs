import { add, clamp, lerp, part, phase, range, rad, smooth, solve, turn } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { bend, collar, depth, drop, immersed, offset, round, turned, water, wave } from "./parts.mjs";

// Five glasses on one tube, on a plank that rocks on a pin at [0, 0]. Everything glass is given on the level plank, then turned.
// The water is worked out on the page: its surfaces stay flat, and its amount never changes.
const BASE = -88, TALL = 310, TUBE = -49, BORE = 11, TABLE = 82, HALF = 326, LEVEL = 185, WIDE = 96, THIN = 10, PUSH = 0.13;
const lathe = (x, prof) => ({ x, prof, L: prof.map(([r, h]) => [x - r, BASE - h]), R: prof.map(([r, h]) => [x + r, BASE - h]), mid: [[x, BASE + 30], [x, BASE - TALL]] });
const coil = (x, pts, r) => { const mid = bend(pts.map(([a, h]) => [x + a, BASE - h]), 15, 8); return { x, mid, L: offset(mid, -r), R: offset(mid, r), r }; };
const G = [
  lathe(-205, [[BORE, -30], [BORE, 0], [80, 0], [87, 1.5], [92, 5.5], [95, 11], [WIDE, 18], [WIDE, 292], [WIDE + 2, 304], [WIDE + 6, TALL]]),
  lathe(-62, [[THIN, -30], [THIN, TALL - 8], [THIN + 2.5, TALL]]),
  coil(6, [[0, -30], [0, 16], [-27, 52], [27, 112], [-27, 172], [27, 232], [0, 270], [0, TALL]], 11),
  lathe(94, [[BORE, -30], ...range(51, (i) => [BORE + 27 * Math.sin((i / 50) * Math.PI * 3) ** 2, i * 6]), [BORE + 4, TALL]]),
  lathe(212, [[BORE, -30], ...range(32, (i) => [BORE + 66 * (i / 31) ** 1.7, i * 10])]),
].map((v) => { const pts = [...v.L, ...[...v.R].reverse()]; let vol = 0, area = 0; if (v.prof) for (let i = 1; i < v.prof.length; i++) { const [a, h] = v.prof[i - 1], [b, k] = v.prof[i], m = (a + b) / 2, d = Math.max(0, Math.min(k, LEVEL) - Math.min(h, LEVEL)); vol += Math.PI * m * m * d; area += 2 * m * d; } return { ...v, pts, w: v.prof ? vol / area : (Math.PI * v.r) / 2 }; }); // w turns a flat area into the amount a round glass really holds
const held = (v, h) => v.w * immersed(v.pts, BASE - h).area, START = 3;
/** The wide glass gives up exactly what the other four take in. */
const levels = (run) => { const h = lerp(START, LEVEL, run), taken = G.slice(1).reduce((a, v) => a + held(v, LEVEL) - held(v, h), 0); return [LEVEL + taken / (Math.PI * WIDE * WIDE), h]; };
/** How far the surfaces move on the page when the plank tips, with no water lost. */
const shift = (a) => { if (Math.abs(a) < 1e-4) return 0; const T = G.map((v) => ({ w: v.w, pts: v.pts.map((p) => turn(p, a)) })), all = G.reduce((m, v) => m + held(v, LEVEL), 0); return solve((y) => T.reduce((m, v) => m + v.w * immersed(v.pts, BASE - LEVEL + y).area, 0) - all, -130, 130); };
const VALVE = [-178, TUBE], DROP = [[-205, -112], [-205, -78], [-201, -54], [-190, TUBE], [-112, TUBE], [-104, TUBE]];
const dropAt = (run) => { const u = run < 0.42 ? smooth(run / 0.42) * 4 : 4 + part(run, 0.42, 1), i = Math.min(4, Math.floor(u)); return [0, 1].map((k) => lerp(DROP[i][k], DROP[i + 1][k], u - i)); };

export default {
  ask: "Why does water in joined glasses always stop at one height?",
  live: true, still: 3,
  opening: { tilt: 0, run: 1, open: 1, watch: 0, push: 0, line: 0, beads: 1, column: 0 },
  frame: [-330, -412, 660, 520], tall: [-318, -420, 636, 540],
  title: { set: { tilt: -9, line: 1 }, room: [0.54, 0, 1, 1], frame: [-322, -440, 480, 545], tallRoom: [0, 0.06, 1, 0.76], tall: [-372, -720, 557, 843], at: "l" },
  beats: [
    { say: "One glass is full and four are nearly empty. A tube joins them all at the bottom, and a closed valve holds the water back.", at: "r", set: { run: 0, open: 0, beads: 0 }, frame: [-335, -412, 665, 520], tallRoom: [0, 0.06, 1, 0.86], tall: [-318, -786, 557, 964] },
    { say: "Open the valve. The full glass is deeper, so its water pushes harder on the tube. The red drop moves away from the deep side.", at: "l", set: { run: 0.42, watch: 1, push: 1, beads: 0 }, frame: [-312, -345, 300, 375], tall: [-312, -350, 290, 390] },
    { say: "The deep glass sinks while the others fill. Once all are equally deep, both sides push equally hard and the drop stops.", at: "bl", set: { watch: 1, push: 1, beads: 0 }, frame: [-200, -124, 170, 138], tall: [-168, -169, 112, 155] },
    { say: "Every glass stops at the same height, whatever its shape.", size: "l", at: "tl", room: [0, 0.29, 1, 1], set: { line: 1 }, frame: [-335, -412, 670, 512], tallRoom: [0, 0.16, 1, 0.98], tall: [-318, -754, 557, 989] },
    { say: "The wide glass holds about 90 times as much water as the thin one. Almost all of it rests on the glass floor. Only the column over the opening pushes on the tube.", at: "l", set: { column: 1, beads: 0 }, frame: [-312, -300, 285, 315], tall: [-312, -330, 290, 350] },
    { say: "Tip the plank and the water at one end is suddenly higher. It runs through the tube until every surface is level again.", at: "r", set: { tilt: 10, line: 1 }, frame: [-335, -440, 670, 550], tallRoom: [0, 0.06, 1, 0.86], tall: [-332, -883, 609, 1055] },
  ],
  play: { say: "Rock the plank, and try to get one red float out of line.", at: "l", set: { tilt: -6, line: 1 }, frame: [-335, -440, 675, 550], tallRoom: [0, 0.06, 1, 0.86], tall: [-365, -811, 565, 978] },
  handles: [{ key: "tilt", min: -11, max: 11, label: "Tilt of the plank, in degrees", value: (s) => { const a = Math.round(Math.abs(s.tilt)); return a ? `The ${s.tilt < 0 ? "left" : "right"} end of the plank is ${a} degrees down. The water in all five glasses is still in one line.` : "The plank is level, and so is the water in all five glasses."; }, from: 7, at: (s) => turn([16 - HALF, 0], rad(s.tilt)) }],
  thumb: 0,
  draw(g, s, { look, view, t, px }) {
    const a = rad(s.tilt), move = shift(a), [hA, hB] = levels(s.run), yA = BASE - hA + move, yB = BASE - hB + move, Y = (i) => (i ? yB : yA), on = (p) => turn(p, a), pale = mix(look.water, look.foam, 0.55), amp = 0.9;
    // ---- the table and the trestle the plank rocks on
    g.rect(view[0] - 10, TABLE, view[2] - view[0] + 20, 18, { fill: g.linear([0, TABLE], [0, TABLE + 18], [[0, shade(look.timber, 0.25)], [0.18, shade(look.timber, -0.12)], [1, shade(look.timber, -0.5)]]), stroke: look.edge, width: 1.3 });
    g.shadow([10, TABLE + 2], 120, 5, 0.6);
    for (const k of [-1, 1]) g.poly([[k * 5, -4], [k * 58, TABLE - 7], [k * 42, TABLE - 7], [-k * 6, 6]], { fill: round(g, [k * 16, 40], [k * 38, 34], shade(look.brass, k > 0 ? -0.22 : 0)), stroke: look.edge, width: 1.2 }).rect(k * 50 - 19, TABLE - 8, 38, 8, { r: 2, fill: round(g, [0, TABLE - 8], [0, TABLE], look.brass), stroke: look.edge, width: 1.2 });
    g.rect(-29, 46, 58, 6, { fill: round(g, [0, 46], [0, 52], shade(look.brass, -0.1)), stroke: look.edge, width: 1.1 });
    // ---- the plank
    g.with({ rot: a }, () => {
      const W = look.timber; g.rect(-HALF, -13, 2 * HALF, 26, { r: 3, fill: g.linear([0, -13], [0, 13], [[0, shade(W, 0.34)], [0.14, shade(W, 0.06)], [0.75, shade(W, -0.14)], [1, shade(W, -0.42)]]), stroke: look.edge, width: 1.5 });
      g.line([-7, -2.5, 1, 6, 9.5].map((y, i) => range(45, (k) => { const x = lerp(-HALF + 5, HALF - 5, k / 44); return [x, y + Math.sin(x * 0.017 + i * 2) * 1.3 + 2.4 * Math.exp(-(((x - 150 + i * 6) / 26) ** 2)) * (i - 2)]; })), { stroke: shade(W, -0.42), width: 0.9, alpha: 0.5 });
      for (const k of [-1, 1]) { g.rect(k * (HALF - 9) - 11, -14.5, 22, 29, { r: 2, fill: round(g, [0, -14], [0, 14], look.brass), stroke: look.edge, width: 1.2 }); for (const y of [-8, 8]) g.circle([k * (HALF - 9), y], 1.9, { fill: shade(look.brass, -0.35), stroke: look.edge, width: 0.8 }); }
      for (const x of [-122, 50, 153]) g.poly([[x - 11, -12], [x - 7, -26], [x - 9, -36], [x + 9, -36], [x + 7, -26], [x + 11, -12]], { fill: round(g, [x - 10, 0], [x + 10, 0], look.brass), stroke: look.edge, width: 1.1 });
      // the empty glass behind the water
      for (const v of G) g.poly(v.pts, { fill: alpha(look.water, 0.09) }); g.rect(-222, TUBE - BORE, 452, 2 * BORE, { fill: mix(look.ground, look.edge, 0.4) });
    });
    // ---- the water, drawn on the level page
    const wet = (pts, y) => water(g, look, pts.map(on), { level: y, t, amp, over: 400, glints: 0.6 });
    G.forEach((v, i) => wet(v.pts, Y(i)));
    const pipeOf = (x0, x1, y) => g.poly([[x0, TUBE - BORE], [x1, TUBE - BORE], [x1, TUBE + BORE], [x0, TUBE + BORE]].map(on), { fill: depth(g, look, y, 400) }); pipeOf(-222, VALVE[0], yA); pipeOf(VALVE[0], 230, yB);
    // only the water straight above the opening stands on the tube
    if (s.column > 0) {
      const c = s.column, A = G[0], dim = mix(look.ground, look.edge, 0.3);
      g.with({ clip: A.pts }, () => { for (const k of [-1, 1]) { const x = A.x + k * BORE; g.rect(k < 0 ? A.x - WIDE - 6 : x, yA - 4, WIDE + 6 - BORE, hA + 6, { fill: dim, alpha: 0.5 * c }); g.line([[x, yA + 2], [x, BASE]], { stroke: look.foam, width: 1.3, dash: [4, 4], alpha: c }); } });
    }
    // ---- the push from each side, as long as the water there is deep
    if (s.watch > 0) {
      const p = dropAt(s.run), deep = (h) => (h + BASE * -1 + TUBE) * PUSH, u = s.push * part(s.run, 0.2, 0.42), l = deep(hA) * u, r = deep(hB) * u, o = { stroke: look.foam, width: clamp(2.6 / px, 3.4, 7), head: clamp(6 / px, 11, 26) };
      if (l > 5) g.arrow([p[0] - 10.5 - l, p[1]], [p[0] - 10.5, p[1]], { ...o, alpha: part(l, 5, 12) }); if (r > 5) g.arrow([p[0] + 10.5 + r, p[1]], [p[0] + 10.5, p[1]], { ...o, alpha: part(r, 5, 9) });
      drop(g, look, p, 8 * s.watch);
    }
    // ---- the floats, one on each surface, and the line through them
    if (s.line > 0) { const x0 = Math.max(view[0], -330) , x1 = lerp(x0, 332, s.line); g.line([[x0, yB], [x1, yB]], { stroke: look.dye, width: 1.8, dash: [7, 5], cap: "butt", alpha: 0.95 }); }
    if (s.beads > 0) G.forEach((v, i) => { const q = floatOn(v.mid.map(on), Y(i)), k = phase(s.beads, i * 0.12, i * 0.12 + 0.5), y = lerp(BASE - TALL - 150, q[1] + wave(q[0], t, amp) - 1.5, k); if (k > 0) g.with({ alpha: part(k, 0, 0.3) }, () => bead(g, look, [q[0], y], 7.6)); });
    // ---- the glass in front, and its brass
    g.with({ rot: a }, () => {
      for (const v of G) glass(g, look, v, pale);
      g.line([[[-222, TUBE - BORE - 1.5], [230, TUBE - BORE - 1.5]], [[-222, TUBE + BORE + 1.5], [230, TUBE + BORE + 1.5]]], { stroke: pale, thick: 3, alpha: 0.5, cap: "butt" }).line([[[-222, TUBE - BORE - 3], [230, TUBE - BORE - 3]], [[-222, TUBE + BORE + 3], [230, TUBE + BORE + 3]]], { stroke: pale, width: 1.2, cap: "butt" }).line([[-160, TUBE - 6.5], [222, TUBE - 6.5]], { stroke: look.foam, thick: 2, alpha: 0.42 });
      for (const v of G) collar(g, look, [v.x, BASE + 17], [0, 1], { r: 17, long: 11 });
      for (const k of [-1, 1]) turned(g, look, [[15, 0], [15, 7], [11, 9], [7, 15], [3, 17]], look.brass, { at: [k < 0 ? -218 : 226, TUBE], rot: (-k * Math.PI) / 2 });
      // the valve: its handle lies along the tube when it is open
      turned(g, look, [[14, -13], [17, -12], [17, -7], [15, -6], [15, 6], [17, 7], [17, 12], [14, 13]], look.brass, { at: VALVE, rot: -Math.PI / 2 });
      g.circle(VALVE, 9, { fill: g.radial(VALVE, 9, [[0, shade(look.brass, 0.5)], [0.6, look.brass], [1, shade(look.brass, -0.35)]], add(VALVE, [-3, -3])), stroke: look.edge, width: 1.1 });
      g.with({ at: VALVE, rot: lerp(-Math.PI / 2, 0, s.open) }, () => g.poly([[-6, -4.4], [30, -3], [33, 0], [30, 3], [-6, 4.4], [-8.5, 0]], { fill: round(g, [0, -4.4], [0, 4.4], shade(look.iron, 0.1)), stroke: look.edge, width: 1.1 }).circle([0, 0], 2.8, { fill: look.brass, stroke: look.edge, width: 0.9 }));
    });
    // the push of the water: on the glass floor, and through the opening
    if (s.column > 0) {
      const c = s.column, A = G[0], long = (hA * PUSH) * 1.5;
      for (let i = -3; i <= 3; i++) { const u = phase(c, 0.3 + Math.abs(i) * 0.08, 0.7 + Math.abs(i) * 0.08), x = A.x + i * 27, y1 = i ? BASE - 1 : TUBE + 2; if (u > 0) g.arrow([x, y1 - long * u], [x, y1], { stroke: look.foam, width: i ? 2.2 : 4, head: i ? 9 : 14, alpha: u * (i ? 0.75 : 1) }); }
      const u = phase(c, 0.3, 0.7); if (u > 0) g.arrow([G[1].x, TUBE + 2 - long * u], [G[1].x, TUBE + 2], { stroke: look.foam, width: 4, head: 14, alpha: u });
    }
    const pin = g.radial([0, 0], 11, [[0, shade(look.brass, 0.6)], [0.55, look.brass], [1, shade(look.brass, -0.4)]], [-3.5, -4]); g.circle([0, 0], 11, { fill: pin, stroke: look.edge, width: 1.3 }).line([[-5, 5], [5, -5]], { stroke: look.edge, width: 1.6 });
  },
  notes: {
    answer: "Deep water pushes harder than shallow water. If the water stands higher in one glass than in its neighbor, more of it presses on the tube that joins them, so water flows to the lower side. The flow stops only when both surfaces are at the same height. Shape makes no difference, and neither does width, unless a tube is very thin. Joined glasses like these are called communicating vessels.",
    meet: [["A teapot", "The spout and the pot are joined glasses. The spout reaches as high as the lid, or tea would run out before the pot was full."], ["A mason's water level", "A long clear hose full of water marks the same height at both ends of a building site, even around a corner."], ["Coffee urns", "The thin glass tube on the front stands as high as the coffee inside, so you can read the level without lifting the lid."], ["Canal locks", "Open a gate valve and water runs between the lock and the canal until both are level. Then the big gates swing easily."]],
    number: ["90×", "How much more water the wide glass here holds than the thin one. Both stand at the same height."],
    wrong: ["The wide glass pushes harder because it holds more water.", "The push depends on depth alone. The extra water in a wide glass rests on the glass around the opening."],
    about: { name: "Communicating vessels", wiki: "https://en.wikipedia.org/wiki/Communicating_vessels" }, see: ["water/water-tower", "water/hydraulic-press", "objects/toilet"],
  },
};

/** Where the middle line of a glass crosses the surface of its water. */
function floatOn(mid, y) { for (let i = 1; i < mid.length; i++) { const p = mid[i - 1], q = mid[i]; if ((p[1] - y) * (q[1] - y) <= 0 && p[1] !== q[1]) { const u = (y - p[1]) / (q[1] - p[1]); return [lerp(p[0], q[0], u), y]; } } return [mid[0][0], y]; }

function bead(g, look, at, r) { g.circle(at, r, { fill: g.radial(at, r, [[0, shade(look.dye, 0.5)], [0.45, look.dye], [1, shade(look.dye, -0.42)]], add(at, [-r * 0.35, -r * 0.4])), stroke: look.edge, width: 1.1 }).ellipse(add(at, [-r * 0.36, -r * 0.42]), r * 0.24, r * 0.16, { fill: look.foam, alpha: 0.9 }, -0.6); }

/** Glass is seen by its edges: a pale wall, a bright line along it, and one long window of light on the left. */
function glass(g, look, v, pale) {
  const out = [offset(v.L, -3.4), offset(v.R, 3.4)], mid = [offset(v.L, -1.6), offset(v.R, 1.6)], r = v.r ?? Math.max(...v.prof.map((q) => q[0])), top = BASE - TALL, R = Math.abs(v.R.at(-1)[0] - v.L.at(-1)[0]) / 2 + 2, c = [(v.R.at(-1)[0] + v.L.at(-1)[0]) / 2, top];
  g.line(mid, { stroke: pale, thick: 3.6, alpha: 0.42, cap: "butt" }).line(out, { stroke: pale, width: 1.5 }).line([v.L, v.R], { stroke: pale, width: 0.8, alpha: 0.55 });
  if (r > 60 && v.prof[2][1] === 0) g.poly([[v.x - r * 0.84, top + 14], [v.x - r * 0.68, top + 14], [v.x - r * 0.68, BASE - 16], [v.x - r * 0.84, BASE - 26]], { fill: look.foam, alpha: 0.17 }).line([[v.x + r * 0.86, top + 20], [v.x + r * 0.86, BASE - 24]], { stroke: look.foam, thick: 2, alpha: 0.3 });
  else g.line(offset(v.L, Math.min(5.5, r * 0.32)).slice(1, -1), { stroke: look.foam, thick: Math.min(3.4, r * 0.2), alpha: 0.36, cap: "round" });
  g.ellipse(c, R + 1, (R + 1) * 0.1 + 0.8, { fill: alpha(pale, 0.1), stroke: pale, width: 1.5 });
}
