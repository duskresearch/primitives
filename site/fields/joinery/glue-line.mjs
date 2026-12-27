// A cherry board glued to a maple one, clamped, looked at through a microscope, and broken. The crack runs through the cherry, a little way from the glue.
// The joint is y = 0: cherry lies toward the reader (y < 0), maple behind it. The near end of the joint is the origin, and the microscope looks at it there. 1 unit is 1 mm.
import { space, turned } from "../../engine/solid.mjs";
import { TAU, clamp, hash, lerp, part, phase, range, smooth } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { barClamp, box, cast, glueLine, prism, timbers, tree } from "./parts.mjs";

const L = 320, W = 75, T = 11, RED = tree({ at: [-30, -84], gap: 6, seed: 5, sway: 9 }), PALE = tree({ at: [34, 78], gap: 5, seed: 8, sway: 7 });
// ---- The crack: wood tears along its grain, in long shallow slopes with a step back at the end of each. The upper and lower half of the board tear a little differently.
const NX = 26, XS = range(NX + 1, (i) => (i / NX) * L + (i && i < NX ? 5 * (hash(i, 31) - 0.5) : 0)), tear = (seed) => { let y = 1.4, run = 0; return XS.map((_, i) => { if (i === 0) return -1.2; run--; y += 0.9 + 1.3 * hash(i, seed); if (run <= 0 && y > 7) { y -= 4.5 + 3.5 * hash(i, seed + 1); run = 2; } return -clamp(y, 2.2, 12.5); }); };
const TEARS = [tear(3), tear(17)], LEVEL = [[-T, 1.5], [1.5, T]], sliver = (a, b, y0, y1, k) => prism([[XS[a], y0(a)], [XS[b], y0(b)], [XS[b], y1(b)], [XS[a], y1(a)]], "z", ...LEVEL[k]);
const CHERRY = [box(0, L, -W, 0, -T, T)], MAPLE = [box(0, L, 0, W, -T, T)];
const LOOSE = [box(0, L, -W, -14, -T, T), ...[0, 1].flatMap((k) => range(NX, (i) => sliver(i, i + 1, () => -14, (j) => TEARS[k][j], k)))], STUCK = [0, 1].flatMap((k) => range(NX, (i) => sliver(i, i + 1, (j) => TEARS[k][j], () => 0, k)));
const RAGGED = range(41, (i) => [(i / 40) * L, 0.5 + 0.34 * (hash(i, 6) - 0.5) + 0.12 * Math.sin(i * 1.1)]); // the crack through a thick layer of glue, as a share of its thickness

// ---- The story, by place u
const keys = (u, k) => { let i = 0; while (i < k.length - 2 && u > k[i + 1][0]) i++; return lerp(k[i][1], k[i + 1][1], smooth(part(u, k[i][0], k[i + 1][0]))); };
const YAW = [[0, 38], [1, 52], [1.9, 90], [4.15, 90], [5, 56], [6, 30]], PITCH = [[0, 44], [1, 33], [1.9, 0], [4.15, 0], [5, 28], [6, 42]], ANGLE = [[0, 9], [0.5, 0], [4.3, 0], [5, 7.5], [6, 7.5]];
const see = (u, g = { look: {} }) => space(g, { yaw: keys(u, YAW), pitch: keys(u, PITCH) });
const on = (u, p, w, h, dx = 0, dy = 0) => { const q = see(u).p(p); return [q[0] - w / 2 + dx, q[1] - h / 2 + dy, w, h]; };
// the microscope's round view, over the end of the joint: its radius, how much wood it shows on each side of its middle, and the way it comes and goes
const VIEW = [[2, 30], [3, 40], [4, 30]], FIELD = 0.46, COMES = [[1.4, 1], [1.95, 0]], GOES = [[4.04, 0], [4.6, 1]];
const HINGE = [L, -6, 0];
/** What the hands have done: the thickness of the glue, and how far the front board has swung away. It closes up while the crack changes from the wood to the glue. */
function now(s) {
  const mine = phase(s.u, 5.4, 6), film = lerp(0.1, s.film, mine), thick = film > 1.3, angle = lerp(keys(s.u, ANGLE), s.pull, mine) * lerp(1, smooth(clamp((Math.abs(film - 1.3) - 0.1) / 0.6)), mine);
  const turn = [["z", angle]], c = turned(HINGE, turn); return { u: s.u, film, thick, angle, turn, at: [HINGE[0] - c[0], HINGE[1] - c[1], 0] };
}

// ---- Through the microscope: the ends of the straws, 0.034 mm wide. h runs to the right and v down, in mm
const S = 0.034, CR = S / Math.sqrt(3), ROWS = range(33, (j) => j - 16), hex = (r, soft) => range(12, (k) => { const a = (k / 12) * TAU, d = ((a + TAU / 12) % (TAU / 6)) - TAU / 12, q = lerp((r * Math.cos(TAU / 12)) / Math.cos(d), r * 0.93, soft); return [q * Math.cos(a), q * Math.sin(a)]; });
const WALL = range(6, (k) => [CR * 1.02 * Math.cos(((k + 0.5) / 6) * TAU), CR * 1.02 * Math.sin(((k + 0.5) / 6) * TAU)]), PIPES = [[[1, -7], [2, 3], [9, -4], [8, 9], [12, 3], [5, -11], [1, 11], [13, -9], [14, 5]], [[1, -2], [2, 8], [8, -8], [9, 2], [6, 12], [2, -12], [13, -3], [14, 6], [11, 11]]]; // the wide pipes that carry sap, as [column, row] on each side
const EDGE = (() => { let m = 9; const out = {}; for (const j of ROWS) { if ((m + j) % 2 === 0) m += hash(j, 41) > 0.5 ? 1 : -1; out[j] = m; m += m >= 11 ? -1 : m <= 7 ? 1 : hash(j, 42) > 0.5 ? 1 : -1; } return out; })(); // where the crack passes each row, in half straws from the glue. It keeps to the seams between straws
const cells = (side) => { // side 0 is maple, on the left, and 1 is cherry
  const gone = new Set(), pipe = new Set(PIPES[side].map(([i, j]) => { const o = ((j % 2) + 2) % 2; for (const [a, b] of [[i - 1, j], [i + 1, j], [i - 1 + o, j - 1], [i + o, j - 1], [i - 1 + o, j + 1], [i + o, j + 1]]) gone.add(a + b * 1000); return i + j * 1000; }));
  return ROWS.flatMap((j) => range(17, (i) => { const key = i + j * 1000, o = ((j % 2) + 2) % 2, x = (i + o / 2) * S, y = j * CR * 1.5, big = pipe.has(key), k = hash(i * 7 + j * 131 + 999, side + 2); if ((gone.has(key) && !big) || Math.hypot(x, y) > 0.56) return null;
    const drinks = big ? i < 4 : i === 0 ? o === 0 || k < 0.8 : i === 1 ? k < 0.5 : i === 2 ? k < 0.24 : i === 3 && k < 0.1; return { i, j, x, y, big, k, drinks, off: side === 1 && 2 * i + o > EDGE[j], hole: big ? range(26, (n) => [S * 1.27 * Math.cos((n / 26) * TAU), S * 1.27 * Math.sin((n / 26) * TAU)]) : hex(CR * (0.6 + 0.13 * hash(i + j * 77, side + 5)), 0.45) }; }).filter(Boolean));
}, SIDES = [cells(0), cells(1)];
const cutAt = (pts, x, keep) => pts.flatMap((p, i) => { const q = pts[(i + 1) % pts.length], a = (p[0] - x) * keep >= 0, b = (q[0] - x) * keep >= 0, m = [x, lerp(p[1], q[1], (x - p[0]) / (q[0] - p[0] || 1))]; return a ? (b ? [p] : [p, m]) : b ? [m] : []; });
function microscope(g, look, k, { half, run, open, set, lean, seen }) {
  const white = mix(look.glue, look.sapwood, 0.5 * set), put = (side, c) => { const e = side ? 1 : -1; if (!c.off || !open) return (x, y) => [e * (half + x) * k, y * k]; const a = Math.cos(lean), b = Math.sin(lean); return (x, y) => { const X = half + x, Y = y - 0.45; return [(X * a - Y * b + open) * k, (0.45 + X * b + Y * a) * k]; }; };
  for (const side of [0, 1]) {
    const body = side ? mix(look.cherry, look.sapwood, 0.2) : mix(look.maple, look.sapwood, 0.35), dark = side ? mix(look.cherry, look.edge, 0.72) : mix(look.walnut, look.sapwood, 0.24), walls = [[], [], []], holes = [], deep = [], fill = [], rims = [];
    for (const c of SIDES[side]) {
      const f = put(side, c), [px, py] = f(c.x, c.y), pad = 3 * S * k; if (px < seen[0] - pad || px > seen[2] + pad || py < seen[1] - pad || py > seen[3] + pad) continue;
      const at = (pts, r = 1, dx = 0, dy = 0) => { const q = pts.map(([x, y]) => [c.x + x * r + dx, c.y + y * r + dy]); return c.i < 3 ? cutAt(q, 0, 1) : q; }, out = (pts) => pts.map(([x, y]) => f(x, y));
      const wall = at(c.big ? c.hole.map(([x, y]) => [x * 1.3, y * 1.3]) : WALL); if (wall.length < 3) continue; (c.big ? rims : walls[Math.floor(c.k * 2.99)]).push(out(wall));
      const hole = at(c.hole); if (hole.length < 3) continue; holes.push(out(hole)); const e = side ? 1 : -1, d = at(c.hole, 0.8, e * 0.0016, 0.0022); if (d.length > 2) deep.push(out(d));
      const front = run * 6 * S - (c.big ? 0 : 0.3 * S), wet = c.drinks ? cutAt(hole, front, -1) : []; if (wet.length > 2) { fill.push(out(wet)); }
    }
    g.poly(rims, { fill: shade(body, -0.14), stroke: look.edge, width: 0.8 });
    walls.forEach((list, i) => list.length && g.poly(list, { fill: shade(body, (i - 1) * 0.09), stroke: look.edge, width: 1 }));
    g.poly(holes, { fill: dark, stroke: shade(body, -0.5), width: 0.9 }).poly(deep, { fill: mix(dark, look.edge, 0.55) });
    if (fill.length) g.poly(fill, { fill: white, stroke: shade(white, -0.3), width: 0.8 });
  }
  // the glue between the boards, with a few bubbles of air that the clamps press out
  g.poly([[-half * k, -0.6 * k], [half * k, -0.6 * k], [half * k, 0.6 * k], [-half * k, 0.6 * k]], { fill: g.linear([-half * k, 0], [half * k, 0], [[0, shade(white, -0.05)], [0.16, shade(white, 0.3)], [0.5, white], [0.86, shade(white, -0.05)], [1, shade(white, -0.15)]]) });
  for (const [x, y, r] of [[-0.42, -0.23, 0.0085], [0.34, 0.07, 0.006], [0.02, -0.34, 0.005], [-0.2, 0.3, 0.007], [0.46, -0.12, 0.004], [-0.52, 0.12, 0.004]]) { const c = [x * half * k, y * k], q = r * k * clamp((half - 0.055 - 0.02 * Math.abs(x)) / 0.05); if (q > 0) g.circle(c, q, { fill: shade(white, -0.1), stroke: shade(white, -0.38), width: 0.9 }).circle([c[0] - q * 0.3, c[1] - q * 0.35], q * 0.32, { fill: shade(white, 0.7) }); }
  // how far the torn part has moved, measured across the crack
  const edge = half + (EDGE[0] / 2 + 0.56) * S, far = edge + open + 0.45 * Math.sin(lean) - 0.012; if (far - edge > 0.05) g.arrow([(edge + 0.008) * k, 0], [far * k, 0], { stroke: look.chalk, thick: 0.02 * k, alpha: clamp((far - edge - 0.05) / 0.04) });
}
/** What the microscope shows: a round window in a brass ring, laid over the end of the joint. */
function lens(g, look, at, R, o) {
  const round = range(120, (i) => [R * Math.cos((i / 120) * TAU), R * Math.sin((i / 120) * TAU)]), rim = 2.5, v = g.env.view;
  g.shadow([at[0] + 3, at[1] + 5], R * 1.24, R * 1.24, 0.5);
  g.with({ at }, () => {
    g.with({ clip: round }, () => {
      g.circle([0, 0], R + 1, { fill: mix(look.ground, look.glue, 0.7) }); microscope(g, look, R / FIELD, { ...o, seen: [Math.max(-R, v[0] - at[0]), Math.max(-R, v[1] - at[1]), Math.min(R, v[2] - at[0]), Math.min(R, v[3] - at[1])] });
      g.circle([0, 0], R + 1, { fill: g.radial([0, 0], R, [[0, alpha(look.edge, 0)], [0.72, alpha(look.edge, 0)], [0.92, alpha(look.edge, 0.16)], [1, alpha(look.edge, 0.5)]], [R * 0.05, R * 0.06]) });
      g.arc([0, 0], R * 0.94, -2.75, -2.05, { stroke: look.glue, thick: R * 0.022, alpha: 0.3 }).arc([0, 0], R * 0.94, -1.96, -1.88, { stroke: look.glue, thick: R * 0.022, alpha: 0.3 });
    });
    g.circle([0, 0], R + rim / 2, { stroke: g.linear([-R * 0.72, -R * 0.72], [R * 0.72, R * 0.72], [[0, shade(look.brass, 0.4)], [0.4, look.brass], [1, mix(look.brass, look.walnut, 0.72)]]), thick: rim });
    g.arc([0, 0], R + rim * 0.62, -2.95, -1.75, { stroke: shade(look.brass, 0.85), thick: rim * 0.16 }).arc([0, 0], R + rim * 0.62, 0.2, 1.4, { stroke: mix(look.walnut, look.edge, 0.35), thick: rim * 0.12, alpha: 0.7 });
    g.circle([0, 0], R, { stroke: look.edge, width: 1.3 }).circle([0, 0], R + rim, { stroke: look.edge, width: 1.7 });
  });
}

export default {
  ask: "Why does a glued board break beside the glue?",
  opening: { u: 0, pull: 9, film: 0.1 },
  frame: on(0, [150, -6, 0], 330, 230), tall: on(0, [130, -6, 0], 240, 280),
  title: { set: {}, frame: on(0, [128, -8, 0], 270, 200), tall: on(0, [96, -10, 0], 196, 232), at: "bl", room: [0.3, 0, 1.06, 1] },
  beats: [
    { say: "Wet glue goes between a cherry board and a maple one, and clamps squeeze them together.", at: "bl", set: { u: 1 }, frame: on(1, [150, 0, 10], 336, 212, -24, 16), tall: on(1, [118, 0, 10], 200, 290) },
    { say: "Under a microscope, the end of each board is a bundle of hollow straws, thinner than a hair. The white band between them is the glue.", at: "tl", set: { u: 2 }, room: [0.45, 0.07, 0.985, 0.97], frame: [-33.5, -33.5, 67, 67], tall: [-31, -40, 62, 80] },
    { say: "Pressed as thin as a sheet of paper, the glue runs into the straws that lie open. It sets hard there, with thousands of roots on both sides.", at: "bl", set: { u: 3 }, room: [0, 0, 1, 1], frame: [-51, -5.6, 97, 60.6], tall: [-14, -20, 28, 40] },
    { say: "Pull, and the wood\nlets go before\nthe glue does.", size: "l", at: "tr", set: { u: 4 }, room: [0, 0.1, 0.56, 1], frame: [-33.5, -33.5, 67, 67], tall: [-31, -40, 62, 80] },
    { say: "The glue grips the straws from inside. The straws are only stuck to each other side by side, and that hold is weaker. So the cherry splits, and a strip of it stays on the maple.", at: "bl", set: { u: 5 }, frame: on(5, [58, -20, 0], 140, 90, -9, 13), tall: on(5, [60, -14, 4], 96, 146) },
  ],
  play: { say: "Pull the cherry board away. Then pick thick glue, pull again, and find where it breaks now.", at: "bl", set: { u: 6, pull: 9, film: 0.1 }, frame: on(6, [142, -18, 0], 350, 250, 0, 7), tall: on(6, [98, -18, 0], 190, 280) },
  handles: [{ key: "pull", min: 0, max: 14, label: "How far the cherry board is pulled away, in degrees", from: 6, keeps: true, value: (s) => (s.pull < 0.3 ? "The two boards are together" : `${Math.round(s.pull)} degrees apart. The crack runs through the ${s.film > 1.3 ? "thick glue" : "cherry, beside the glue"}`), at: (s) => { const n = now(s), q = turned([8, -W * 0.55, T], n.turn); return see(n.u).p([q[0] + n.at[0], q[1] + n.at[1], T]); } }],
  choices: true, buttons: [{ name: "thin", label: "Thin glue", from: 6, lasts: 1.6, set: { film: 0.1 } }, { name: "thicker", label: "Thick glue", from: 6, lasts: 1.6, set: { film: 5 } }],
  draw(g, s, env) {
    const { look } = env, n = now(s), { u } = n, w = see(u, g);
    {
      const broken = n.angle > 0.02 && !n.thick, red = { wood: "cherry", rings: RED }, pale = { wood: "maple", rings: PALE, at: [0, n.film, 0] }, film = n.film, swing = { at: n.at, turn: n.turn };
      const slab = (shape, o = {}) => ({ blocks: [box(0, L, 0.01, film - 0.01, -T, T)], ...o, draw: (v) => v.extrude({ shape, h: 2 * T, at: [o.at?.[0] ?? 0, o.at?.[1] ?? 0, -T], turn: o.turn ?? [], color: mix(look.glue, look.sapwood, 0.3) }) });
      const thin = (line, room) => ({ blocks: [room], draw: (v) => v.paint([0, 0, 0], () => g.line(line.map(v.p), { stroke: look.glue, thick: Math.max(0.75, film), cap: "butt" })) }); // the film itself is thinner than a pen line
      const wood = broken ? [{ ...red, blocks: LOOSE, ...swing }, { ...red, blocks: STUCK }] : [{ ...red, blocks: CHERRY, ...swing }];
      const glue = n.thick && n.angle > 0.02 ? [slab([[0, 0], [L, 0], ...[...RAGGED].reverse().map(([x, y]) => [x, y * film])], swing), slab([...RAGGED.map(([x, y]) => [x, y * film]), [L, film], [0, film]])] : film > 0.3 ? [slab([[0, 0], [L, 0], [L, film], [0, film]])] : [thin([[0, 0, T], [L, 0, T]], box(0, L, -0.05, 0.05, T + 0.01, T + 0.05)), thin([[0, 0, T], [0, 0, -T]], box(-0.05, -0.01, -0.05, 0.05, -T, T))];
      const hold = u > 0.3 && u < 3 ? 1 - phase(u, 0.45, 0.95) + phase(u, 1.15, 1.75) : 1, grip = hold < 1 ? [[84, [["y", 90], ["z", 90]], -1], [226, [["y", -90], ["z", -90]], 1]].flatMap(([x, turn, e]) => barClamp({ at: [x, -W - 14 * hold, e * 460 * hold], turn, open: 2 * W + 28 * hold, reach: 40 })) : [];
      const list = [...wood, ...glue, { ...pale, blocks: MAPLE }]; cast(w, look, [...list, ...grip], -T, { soft: 12, strength: 0.34 });
      timbers(w, look, [...list, ...grip]);
      const bead = phase(u, 0.7, 1) * (1 - phase(u, 4.05, 4.12)); if (bead > 0.02 && u < 4.2) glueLine(w, look, [[[3, 0, T], [L - 2, 0, T]]], { r: 1.7, amount: bead, layer: 2 });
      w.done();
    }
    if (u > 1.4 && u < 4.6) { const a = keys(u, COMES), b = keys(u, GOES); lens(g, look, [150 * a - 190 * b, -150 * a - 30 * b], keys(u, VIEW), { half: keys(u, [[2, 0.14], [2.75, 0.05]]), run: phase(u, 2.35, 3), open: 0.1 * phase(u, 3.4, 4), lean: 0.1 * phase(u, 3.4, 4), set: phase(u, 2.9, 3.4) }); }
  },
  notes: {
    answer: "Because the glue holds the wood more firmly than the wood holds itself. Pressed thin, wet glue runs into the open ends and sides of the wood's hollow fibers and hardens there. Side by side, the fibers are held together by a weaker bond. When the board is forced apart, they separate first.",
    meet: [
      ["Tabletops", "Most are several narrow boards glued edge to edge. If one splits years later, it is often in the middle of a board."],
      ["Plywood", "Thin sheets of wood are glued with the grain of each one crossing the next, so there is no easy direction left to split."],
      ["Violins", "Most are glued with hide glue, made from animal skins. It is strong when dry and lets go with heat and damp, so a repairer can open the joint."],
    ],
    number: ["0.1 mm", "how thick a good layer of wood glue is, about the same as a sheet of paper"],
    wrong: ["More glue makes a stronger joint.", "A thick layer is weaker. It shrinks as its water leaves, and it breaks before the wood does."],
    about: { name: "Wood glue", wiki: "https://en.wikipedia.org/wiki/Wood_glue" }, see: ["joinery/grain", "joinery/finger-joint", "bookbinding/perfect-binding", "chemistry/hydrogen-bond"],
  },
};
