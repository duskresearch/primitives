// A cherry shelf and the walnut side that carries it, with wooden pegs across the joint. One round peg is an axle. Two are a lock.
// The inner face of the walnut is x = 0 and the shelf runs from there toward the reader, at height z = 0. y = +45 is the left peg, y = -45 the right one. 1 unit is 1 mm.
import { space, turned } from "../../engine/solid.mjs";
import { P, TAU, clamp, hash, lerp, part, phase, range, smooth, upto } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { box, timbers, tree } from "./parts.mjs";


const L = 130, D = 70, T = 11, WALL = 26, WY = 100, Z0 = -145, Z1 = 74, LEFT = 45, RIGHT = -45, R = 5, HALF = 18, HOLE = 20, GROOVES = 16, POOL = 4, SHARE = 0.097; // SHARE: how much of a hole's room the grooves leave open
const SHELF = [box(-L, 0, -D, D, -T, T)], SHELF_LOW = [box(-L, 0, -D, D, -T, 0)], SHELF_TOP = [box(-L, 0, -D, D, 0, T)], RED = tree({ at: [14, -74], gap: 5, seed: 6, sway: 10 });
// the walnut stands up: its own x is the page's height
const wall = (a, b) => [box(a, b, -WY, WY, -WALL, 0)], SIDE = wall(Z0, Z1), SIDE_LOW = wall(Z0, 0), Z0T = -300, TALL = wall(Z0T, Z1), TALL_LOW = wall(Z0T, 0), // on a phone the walnut reaches further down, to the words
  SIDE_TOP = wall(0, Z1), DARK = tree({ at: [-30, -92], gap: 7, seed: 12, sway: 14 }), UP = [["y", -90]];

const keys = (u, k) => { let i = 0; while (i < k.length - 2 && u > k[i + 1][0]) i++; return lerp(k[i][1], k[i + 1][1], smooth(part(u, k[i][0], k[i + 1][0]))); };
const YAW = [[0, 50], [1, 80], [2, 17], [3, 60], [4, 60], [5, 16], [6, 38], [7, 56]], PITCH = [[0, 27], [1, 19], [2, 50], [3, 11], [4, 11], [5, 57], [6, 50], [7, 15]];
/** How far the shelf stands from the walnut, how far it has swung, how far the cut-off upper halves are lifted, and how far each peg at the near end still has to go. */
const APART = [[0, 84], [1, 84], [1.8, 26], [2, 26], [2.5, 0], [4.2, 0], [4.75, 32], [5, 1.5], [5.5, 0]], SWING = [[2.5, 0], [3, 60], [3.45, 0]], LIFT = [[4.02, 0], [4.7, 520], [6.02, 520], [6.46, 0]], NEAR_L = [[2, 190], [2.55, 0]], NEAR_R = [[3.4, 170], [3.9, 0]], AWAY = [[0.05, 0], [0.85, 900], [1.12, 900], [1.85, 0]]; // while we look at the end of the shelf, the walnut and the pegs wait off the page
function now(s) {
  const u = s.u, mine = phase(u, 6.5, 7), out = 42 * s.out * mine, free = phase(s.out, 0.45, 0.62);
  return { u, away: keys(u, AWAY), apart: keys(u, APART), swing: lerp(u < 6 ? keys(u, SWING) : 0, s.ang * free, mine), lift: keys(u, LIFT), left: keys(u, NEAR_L), right: Math.max(keys(u, NEAR_R), out) };
}
const see = (u, g = { look: {} }) => space(g, { yaw: keys(u, YAW), pitch: keys(u, PITCH) });
const on = (u, p, w, h, dx = 0, dy = 0) => { const q = see(u).p(p); return [q[0] - w / 2 + dx, q[1] - h / 2 + dy, w, h]; };
/** From the shelf's own space to the scene: it swings around the left peg. */
const placed = (n) => { const turn = [["x", n.swing]], c = turned([0, LEFT, 0], turn), at = [-n.apart, LEFT - c[1], -c[2]]; return { turn, at, pt: (p) => { const q = turned(p, turn); return [q[0] + at[0], q[1] + at[1], q[2] + at[2]]; } }; };
const hull = (pts) => { const p = [...pts].sort((a, b) => a[0] - b[0] || a[1] - b[1]), go = (l) => { const h = []; for (const q of l) { while (h.length > 1 && (h.at(-1)[0] - h.at(-2)[0]) * (q[1] - h.at(-2)[1]) - (h.at(-1)[1] - h.at(-2)[1]) * (q[0] - h.at(-2)[0]) <= 0) h.pop(); h.push(q); } return h.slice(0, -1); }; return [...go(p), ...go([...p].reverse())]; };

/** A peg with grooves, along x from a to b. Only the part from x0 to x1 is drawn. wet: how far the glue has run along the grooves from each end. top: only the half above the cut. */
function peg(w, look, y, a, b, x0, x1, { pt = (p) => p, turn = [], wet = [0, 0], top = false } = {}) {
  if (x1 - x0 < 0.05) return;
  const N = GROOVES * 10, bev = 1.5, body = mix(look.sapwood, look.walnut, 0.16), groove = mix(look.sapwood, look.walnut, 0.72), rad = (i) => R - [0, 0, 0, 0, 0, 0, 0, 0, 0.6, 0.6][i % 10], at = (i, x) => { const t = (i / N) * TAU, q = rad(i) * (1 - 0.2 * clamp(1 - Math.min(x - a, b - x) / bev)); return pt([x, y + q * Math.cos(t), q * Math.sin(t)]); };
  const cuts = [x0, a + bev, a + wet[0], b - wet[1], b - bev, x1].map((x) => clamp(x, x0, x1)).sort((p, q) => p - q), g = w.g;
  for (let k = 1; k < cuts.length; k++) { const [c, d] = [cuts[k - 1], cuts[k]]; if (d - c < 0.02) continue; const m = (c + d) / 2, white = (wet[0] > 0 && m < a + wet[0]) || (wet[1] > 0 && m > b - wet[1]);
    for (let i = 0; i < N; i++) { const t = ((i + 0.5) / N) * TAU; if (top && Math.sin(t) < 0) continue; const n = turned([0, Math.cos(t), Math.sin(t)], turn); if (!w.faces(n)) continue; const j = i % 10, deep = j >= 7, col = deep ? (white ? shade(look.glue, 0.3) : shade(groove, j < 8 ? 0.12 : -0.12)) : shade(body, 0.06 * (hash(i, 4) - 0.5)), f = white && deep ? col : w.tone(n, col, 0.12); g.poly([at(i, c), at(i + 1, c), at(i + 1, d), at(i, d)].map(w.p), { fill: f, stroke: f, width: 0.6 }); } }
  if (a >= x0 - 0.01 && w.faces([-1, 0, 0])) { // the cut end, with its rings
    const ring = range(N, (i) => w.p(at(i, a))), c = w.tone([-1, 0, 0], shade(body, 0.1)); g.poly(ring, { fill: c, stroke: look.edge, width: 1 });
    g.with({ clip: ring }, () => { for (const q of [5, 6.6, 8.2, 9.8, 11.4]) g.line(range(25, (i) => { const t = (i / 24) * Math.PI; return w.p(pt([a, y + q * Math.cos(t), -8 + q * Math.sin(t)])); }), { stroke: groove, width: 0.8, alpha: 0.7 }); });
  }
  const e = [range(N, (i) => i).map((i) => w.p(pt([x0, y + R * Math.cos((i / N) * TAU), R * Math.sin((i / N) * TAU)])))], ax = [w.p(pt([1, y, 0]))[0] - w.p(pt([0, y, 0]))[0], w.p(pt([1, y, 0]))[1] - w.p(pt([0, y, 0]))[1]], l = Math.hypot(...ax) || 1, nx = [-ax[1] / l, ax[0] / l];
  for (const k of [1, -1]) { if (top && k * nx[1] > 0) continue; const s = Math.max(...e[0].map((p) => (p[0] - w.p(pt([x0, y, 0]))[0]) * nx[0] * k + (p[1] - w.p(pt([x0, y, 0]))[1]) * nx[1] * k)), q = (x) => { const c = w.p(pt([x, y, 0])), f = Math.min(x - a, b - x) < 0.1 ? 0.8 : 1; return [c[0] + nx[0] * s * k * f, c[1] + nx[1] * s * k * f]; }; g.line([x0, clamp(a + bev, x0, x1), clamp(b - bev, x0, x1), x1].map(q), { stroke: look.edge, width: 1.2 }); }
}
/** The mouth of a round hole in a face that looks along -x. */
function mouth(w, look, color, x, y, pt = (p) => p) {
  const ring = (d) => range(30, (i) => w.p(pt([x + d, y + (R + 0.15) * Math.cos((i / 30) * TAU), (R + 0.15) * Math.sin((i / 30) * TAU)]))), g = w.g;
  g.poly(ring(0), { fill: mix(color, look.edge, 0.45) }).with({ clip: ring(0) }, () => g.poly(ring(HOLE * 0.55), { fill: mix(color, look.edge, 0.82) })); g.poly(ring(0), { stroke: look.edge, width: 1.2 });
}
/** Half of a hole lying open in the cut, from x0 to x1. */
function trough(w, look, color, x0, x1, y) {
  const q = R + 0.2, g = w.g, at = (x, t) => w.p([x, y + q * Math.cos(t), -q * Math.sin(t)]);
  for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI, b = ((i + 1) / 12) * Math.PI, m = (a + b) / 2, n = [0, -Math.cos(m), Math.sin(m)]; if (!w.faces(n)) continue; const c = w.tone(n, mix(color, look.edge, 0.35)); g.poly([at(x0, a), at(x0, b), at(x1, b), at(x1, a)], { fill: c, stroke: c, width: 0.7 }); }
  g.line([[at(x0, 0), at(x1, 0)], [at(x0, Math.PI), at(x1, Math.PI)]], { stroke: look.edge, width: 1.1 });
}
// the squiggle of glue on the end of the shelf, and the open ends of the straws there: where each lies, and how near the glue it is
const SQUIGGLE = range(241, (i) => { const v = i / 240; return [lerp(58, -58, v) + 3 * Math.sin(v * 41), 6.2 * Math.sin(v * 41 + 0.6)]; });
const STRAWS = range(1500, (i) => { const y = lerp(-D + 0.5, D - 0.5, hash(i, 51)), z = lerp(-T + 0.4, T - 0.4, hash(i, 52)), near = SQUIGGLE.reduce((b, p, k) => { const d = Math.hypot(p[0] - y, p[1] - z); return d < b[0] ? [d, k / 240] : b; }, [99, 0]); return { y, z, r: 0.1 + 0.15 * hash(i, 53) ** 2, d: near[0] + 1.2 * (hash(i, 54) - 0.5), v: near[1] }; });
/** The glue lies thick where it was laid last. Everywhere else the straws have drunk it. */
function drunk(w, look, x, run, dry) {
  const g = w.g, pts = SQUIGGLE.map(([y, z]) => w.p([x, y, z])), fresh = (v) => 1 - dry * (1 - part(v, 0.46, 0.9)), wet = mix(look.cherry, look.edge, 0.55), line = upto(pts, run), dark = mix(look.cherry, look.edge, 0.8);
  if (line.length > 1) for (const [t, a] of [[8.4, 0.2], [6.2, 0.3]]) g.line(line, { stroke: wet, thick: t * (0.5 + 0.5 * dry), alpha: a });
  const holes = [[], [], []]; for (const s of STRAWS) { const full = run > s.v ? (1 - fresh(s.v)) * clamp((3.4 - s.d) / 1.4) : 0; holes[full > 0.66 ? 2 : full > 0.3 ? 1 : 0].push(range(7, (k) => { const q = (k / 7) * TAU, r = s.r * (1 + 0.5 * full); return w.p([x, s.y + r * Math.cos(q), s.z + r * Math.sin(q)]); })); }
  g.poly(holes[0], { fill: dark }); if (holes[1].length) g.poly(holes[1], { fill: mix(dark, look.glue, 0.45) }); if (holes[2].length) g.poly(holes[2], { fill: shade(look.glue, -0.08) });
  const n = Math.floor(run * 240), thick = (i) => 3.3 * fresh(i / 240) ** 0.7, bits = range(n, (i) => [i, i + 1]).filter(([a]) => thick(a) > 0.25);
  for (const [grow, color, dx, dy, k] of [[0.5, look.edge, 0, 0, 1], [0, shade(look.glue, -0.14), 0, 0, 1], [0, shade(look.glue, 0.5), -0.35, -0.42, 0.5]]) for (const [a, b] of bits) { const t = thick(a), o = clamp(t / 1.5); g.line([pts[a], pts[b]].map((p) => [p[0] + dx * o, p[1] + dy * o]), { stroke: color, thick: t * k + (grow ? 1.5 * g.px * 2 * clamp(t) : 0) }); }
}

export default {
  ask: "Why do the wooden pegs in furniture come in pairs?",
  opening: { u: 0, out: 0, ang: 0 },
  frame: on(0, [-60, 0, -20], 330, 250), tall: on(0, [-60, 0, -20], 250, 290),
  title: { set: {}, tallRoom: [0, 0.24, 1, 0.98], frame: on(0, [-46, 0, 2], 190, 150), tall: on(0, [-52, 0, -6], 166, 200, 0, -34), at: "tl", room: [0.27, 0.08, 1.08, 1.04] },
  beats: [
    { say: "The end of a shelf is a bundle of cut straws, and they drink up some of the glue. The glued strip is narrow too, so a knock can pry it open.", at: "r", set: { u: 1 }, frame: on(1, [-84 - L, -47, 9], 86, 60, 0, -12.5), tall: on(1, [-84 - L, -44, 12], 66, 90, 0, -8) },
    { say: "A wooden peg goes across the joint instead, half in the shelf and half in the side. (The side nearest you is left off, so that you can see.)", at: "r", set: { u: 2 }, frame: on(2, [-18, 36, 4], 100, 72, 14, 2), tall: on(2, [-14, 36, 6], 88, 104) },
    { say: "On one round peg,\nthe shelf turns\nlike a wheel.", size: "l", at: "r", set: { u: 3 }, frame: on(3, [-60, 0, -28], 250, 226), tall: on(3, [-60, 0, -28], 220, 260) },
    { say: "A second peg stops that. To swing around the first one, it would have to plow along the blue path, through solid wood.", at: "l", set: { u: 4 }, frame: on(4, [-40, -10, -30], 236, 222), tall: on(4, [-50, -4, -28], 216, 256) },
    { say: "Cut open, a peg fits its hole like a piston, with wet glue at the bottom. As the peg goes in, it squeezes the glue up the grooves. With enough glue, it reaches all the way to the mouth of the hole.", at: "r", set: { u: 5 }, frame: on(5, [-1, RIGHT, 0], 58, 40), tall: on(5, [0, RIGHT, 0], 46, 52) },
    { say: "The glue sets hard, and solid wood now crosses the joint in two places. To turn on one peg, the shelf would have to snap the other.", at: "l", set: { u: 6 }, frame: on(6, [-56, 0, -8], 226, 206), tall: on(6, [-44, 0, 0], 210, 220) },
  ],
  play: { say: "Swing the shelf by its corner. Then slide the right peg back in, and try to make it swing.", at: "l", set: { u: 7, out: 1, ang: 34 }, frame: on(7, [-66, -6, -30], 262, 240), tall: on(7, [-64, -4, -30], 226, 268) },
  handles: [
    { key: "ang", min: 0, max: 88, label: "How far the shelf has swung, in degrees", from: 7, value: (s) => { const f = phase(s.out, 0.45, 0.62); return f < 0.02 ? "Both pegs are in, and the shelf will not swing" : `The shelf hangs at ${Math.round(s.ang * f)} degrees from level`; }, at: (s) => { const n = now(s); return see(n.u).p(placed(n).pt([-L, -D, 0])); } },
    { key: "out", min: 0, max: 1, label: "How far the right peg is pulled out", from: 7, value: (s) => (s.out < 0.03 ? "The right peg is all the way in" : `The right peg is ${Math.round(42 * s.out)} millimeters out${s.out < 0.45 ? " and still holds" : ", and the shelf hangs on the other one"}`), at: (s) => { const n = now(s); return see(n.u).p(placed(n).pt([-L - HALF - n.right, RIGHT, 0])); } },
  ],
  draw(g, s, env) {
    const { look } = env, n = now(s), { u, apart, lift } = n, w = see(u, g), spot = placed(n), open = lift > 0.05, red = { wood: "cherry", rings: RED }, dark = { wood: "walnut", rings: DARK, turn: UP };
    const far0 = n.away; if (far0 < 899) timbers(w, look, [{ ...dark, blocks: env.tall ? (open ? TALL_LOW : TALL) : open ? SIDE_LOW : SIDE, at: [far0, 0, 0] }], { layer: 0 });
    // what lies on the face of the walnut: the shelf's shadow, the holes, and the path a second peg would have to plow
    const low = env.tall ? Z0T : Z0, flat = [[-WY, low], [WY, low], [WY, open ? 0 : Z1], [-WY, open ? 0 : Z1]].map(([y, z]) => w.p([far0, y, z])), K = w.light, seen = u < 0.98 || u > 3.3;
    if (far0 < 899) w.paint([0, 0, 0], () => g.with({ clip: flat }, () => {
      if (K[0] < -0.02) { const drop = hull([[-L, -D], [-L, D], [0, -D], [0, D]].flatMap(([x, y]) => [-T, T].map((z) => { const p = spot.pt([x, y, z]), k = (p[0] - far0) / K[0]; return [p[1] - K[1] * k, p[2] - K[2] * k]; }))); for (const a of [0.14, 0.2]) g.poly(drop.map(([y, z]) => w.p([far0, y + (a > 0.15 ? 1.5 : 0), z + (a > 0.15 ? 1.5 : 0)])), { fill: look.edge, alpha: a }); }
      const slot = phase(u, 3.5, 4) * (1 - phase(u, 4.05, 4.4)); if (slot > 0.01) { const arc = (q, k) => range(33, (i) => { const t = (i / 32) * 1.32 * k; return w.p([0, LEFT - q * Math.cos(t), -q * Math.sin(t)]); }), end = 1.32 * slot, c = [LEFT - 90 * Math.cos(end), -90 * Math.sin(end)]; g.poly([...arc(90 + R, slot), ...range(9, (i) => { const t = (i / 8) * Math.PI; return w.p([0, c[0] - R * (Math.cos(t) * Math.cos(end) - Math.sin(t) * Math.sin(end)), c[1] - R * (Math.cos(t) * Math.sin(end) + Math.sin(t) * Math.cos(end))]); }), ...arc(90 - R, slot).reverse()], { fill: look.chalk, stroke: look.edge, width: 1 }); }
      mouth(w, look, look.walnut, far0, LEFT); if (seen) mouth(w, look, look.walnut, far0, RIGHT);
    }), { layer: 1 });
    // the shelf, and the pegs outside the wood
    const mid = -apart / 2, bodies = [], far = (y) => { const c = mid + far0, a = Math.max(-apart, c - HALF), b = Math.min(far0, c + HALF); return { blocks: [box(a + 0.05, b - 0.05, y - R, y + R, -R, R)], draw: (v) => v.paint([0, 0, 0], () => peg(v, look, y, c - HALF, c + HALF, a, b)) }; };
    if (apart > 0.4 && !open && far0 < 899) { bodies.push(far(LEFT)); if (seen) bodies.push(far(RIGHT)); }
    for (const [y, off] of [[LEFT, n.left], [RIGHT, n.right]]) if (off < 165) { const a = -L - HALF - off, x1 = Math.min(-L, a + 2 * HALF); bodies.push({ blocks: [box(a, x1 - 0.05, y - R, y + R, -R, R)], at: spot.at, turn: spot.turn, draw: (v) => v.paint([0, 0, 0], () => peg(v, look, y, a, a + 2 * HALF, a, x1, spot)) }); }
    const holes = [[LEFT, n.left, 1.9], [RIGHT, n.right, 3.3]].filter(([, off, from]) => off < 169 && u > from).map(([y]) => ({ blocks: [box(-L - 0.04, -L - 0.01, y - R, y + R, -R, R)], at: spot.at, turn: spot.turn, draw: (v) => v.paint([0, 0, 0], () => mouth(v, look, look.cherry, -L, y, spot.pt)) }));
    timbers(w, look, [{ ...red, blocks: open ? SHELF_LOW : SHELF, at: spot.at, turn: spot.turn }, ...holes, ...bodies], { layer: 2 });
    // in the title, the way each peg will go
    const way = 1 - phase(u, 0.02, 0.2); if (way > 0.01) w.paint([0, 0, 0], () => { for (const y of [LEFT, RIGHT]) g.line([[w.p([-apart, y, 0]), w.p([mid - HALF, y, 0])], [w.p([mid + HALF, y, 0]), w.p([0, y, 0])]], { stroke: mix(look.chalk, look.glue, 0.3), width: 2.4, dash: [6, 5], alpha: way }); }, { layer: 1.5 });
    // glue on the end grain, and the straws that drink it
    const run = phase(u, 0.3, 0.85), dry = phase(u, 0.55, 1), gone = 1 - phase(u, 1.35, 1.7); if (u > 0.2 && gone > 0.01) w.paint([0, 0, 0], () => g.with({ alpha: gone * phase(u, 0.2, 0.4), clip: [[-D, -T], [D, -T], [D, T], [-D, T]].map(([y, z]) => w.p([-apart - L, y, z])) }, () => drunk(w, look, -apart - L, run, dry)), { layer: 2.5 });
    // cut open: the holes lie bare, with the pegs in them and glue ahead of each end
    if (open) {
      w.paint([0, 0, 0], () => { for (const y of [LEFT, RIGHT]) {
        const a = mid - HALF, b = mid + HALF, room = HOLE - b, left = Math.min(POOL, room), wet = Math.max(0, (POOL - room) / SHARE) + 0.01, q = R + 0.2, set = mix(look.glue, look.sapwood, 0.35 * phase(u, 5.3, 6));
        trough(w, look, look.walnut, 0, HOLE, y); trough(w, look, look.cherry, -apart - HOLE, -apart, y); trough(w, look, look.cherry, -apart - L, -apart - L + HOLE, y);
        for (const [x, d] of [[HOLE, -1], [-apart - HOLE, 1]]) g.poly([[x, y - q], [x, y + q], ...range(9, (i) => [x + d * (left + (room > POOL ? 0.7 : 0) * Math.sin((i / 8) * Math.PI)), y + q * (1 - i / 4)])].map((p) => w.p([...p, 0])), { fill: g.linear(w.p([x, y + q, 0]), w.p([x, y - q, 0]), [[0, shade(set, -0.2)], [0.18, shade(set, 0.3)], [0.55, set], [1, shade(set, -0.26)]]), stroke: look.edge, width: 1 }).line([w.p([x + d * left * 0.32, y + q * 0.6, 0]), w.p([x + d * left * 0.32, y - q * 0.25, 0])], { stroke: shade(set, 0.9), thick: Math.min(0.5, left * 0.2), alpha: 0.9 });
        const lie = (o) => peg(w, look, y, a, b, o[0], o[1], { wet: [wet, wet], top: o[2] }); lie([a, Math.max(a, -apart), true]); if (b > 0) lie([0, b, true]); lie([Math.max(a, -apart), Math.min(b, 0), apart < 6]);
        const near = -apart - L; peg(w, look, y, near - HALF, near + HALF, near, near + HALF, { wet: [0, 20], top: true });
        const over = clamp((wet - HALF + 0.5) / 2) * phase(u, 5, 5.4); if (over > 0) for (let i = 0; i < 9; i++) { const c = w.p([-apart / 2, y + q * (1 - i / 4) * 1.02, 0.3]), k = over * (0.35 + 0.5 * hash(i, 8)); g.circle(c, k, { fill: set, stroke: look.edge, width: 0.8 }); }
      } }, { layer: 3 });
      timbers(w, look, [{ ...dark, blocks: SIDE_TOP, at: [0, 0, lift] }, { ...red, blocks: SHELF_TOP, at: [spot.at[0], spot.at[1], spot.at[2] + lift] }], { layer: 4 });
    }
    w.done();
  },
  notes: {
    answer: "One round peg works like an axle, so a shelf held by a single peg at each end can turn on it. A second peg beside the first stops that, because it would have to plow sideways through solid wood. Glued in place, the two carry unbroken wood across the joint.",
    meet: [
      ["Flat-pack furniture", "The small grooved pegs in the bag go in beside the metal fittings. They set each panel in the right place and stop it from turning."],
      ["Table legs", "A rail between two legs is often held by two pegs at each end, one above the other."],
      ["The grooves", "A smooth peg traps air and glue below it. Hit hard, it can split the wood, so factory pegs have grooves or a spiral pressed into them."],
      ["Metal pins", "Molds and machine covers are lined up with two steel dowel pins for the same reason. One sets the place, and the second stops the turning."],
    ],
    number: ["2", "pegs, the fewest that will keep a joint from turning"],
    about: { name: "Dowel", wiki: "https://en.wikipedia.org/wiki/Dowel" }, see: ["joinery/glue-line", "joinery/mortise-and-tenon", "architecture/triangulation", "mechanics/static-friction"],
  },
};
