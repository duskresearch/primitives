// A rubber sheet with a flying point on it. Roll it and the top edge meets the bottom edge. Bend the tube and the left edge meets the right.
// fold runs from 0 (flat) to 1 (a tube) to 2 (a ring). The sheet, the stars, the edges and the path all go through the same function.
import { space } from "../../engine/solid.mjs";
import { P as between, TAU, clamp, hash, lerp, mod, part, phase, rad, range, smooth } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { ON, facing, surface, trail3 } from "./parts.mjs";
import { castShadow, skinLine } from "./_cast.mjs";

const BIG = 150, SMALL = 68, TALL = TAU * SMALL, LIFT = 5, SEAM = rad(148); // SEAM turns the tube so that its seam ends up on top
const LAPS = 3, WINDS = 2, V0 = 1 / 6, ROUND = 26; // the path goes 3 times along the ring while it winds twice around the tube. ROUND: seconds for all of it
// on a phone the screen stands upright, the ring is seen from higher up (lift), and a tube is turned (turn) to run up the page
const view = (s, env, g) => space(g ?? { look: { ink: "#000", edge: "#000" } }, { yaw: s.yaw + (env.tall ? s.turn * smooth(clamp(s.fold)) : 0), pitch: s.pitch + (env.tall ? s.lift : 0) });

/** The sheet as a surface: (u, v) from 0 to 1 is a place on the screen, left to right and bottom to top. */
function sheet(fold, tall) {
  const c1 = clamp(fold), c2 = clamp(fold - 1), r1 = SMALL / Math.max(c1, 1e-4), turn = SEAM * c1 * c1, long = lerp(tall ? 300 : 640, TAU * BIG, smooth(fold / 2)), r2 = long / (TAU * Math.max(c2, 1e-4)), end = Math.PI * c1;
  const low = turn + end >= Math.PI ? -1 : Math.min(Math.cos(turn - end), Math.cos(turn + end)); // the lowest place across the roll rests on the table
  return (u, v) => {
    const f = turn + (v - 0.5) * 2 * end, a = c1 < 1e-3 ? (v - 0.5) * TALL : r1 * Math.sin(f), z = LIFT + (c1 < 1e-3 ? 0 : r1 * (Math.cos(f) - low));
    if (c2 < 1e-3) return [(u - 0.5) * long, a, z];
    const q = (u - 0.5) * TAU * c2; return [(r2 + a) * Math.sin(q), (r2 + a) * Math.cos(q) - r2 + BIG * smooth(c2), z];
  };
}
const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], minus = (a, b) => a.map((k, i) => k - b[i]);
/** A place k above the sheet. */
const above = (f, u, v, k) => { const e = 1e-3, n = cross(minus(f(u + e, v), f(u - e, v)), minus(f(u, v + e), f(u, v - e))), l = Math.hypot(...n) || 1, p = f(u, v); return p.map((x, i) => x + (n[i] / l) * k); };
const flight = (q) => [LAPS * q, V0 + WINDS * q];
/** The flight from a to b, cut wherever it crosses an edge that is still open. */
function pieces(a, b, fold) {
  const cuts = [a, b]; for (let k = Math.ceil(a * LAPS); k <= b * LAPS; k++) cuts.push(k / LAPS); for (let k = Math.ceil(V0 + a * WINDS); k <= V0 + b * WINDS; k++) cuts.push((k - V0) / WINDS);
  cuts.sort((x, y) => x - y); const out = [];
  for (let i = 1; i < cuts.length; i++) {
    const [x, y] = [cuts[i - 1], cuts[i]]; if (y - x < 1e-6) continue;
    const m = flight((x + y) / 2), du = Math.floor(m[0]), dv = Math.floor(m[1]), n = Math.max(2, Math.ceil((y - x) * 420)), run = range(n + 1, (j) => { const [u, v] = flight(lerp(x, y, j / n)); return [u - du, v - dv]; });
    const before = out.at(-1), last = before?.at(-1), shut = last && (Math.abs(last[0] - run[0][0]) < 0.5 || fold > 1.999) && (Math.abs(last[1] - run[0][1]) < 0.5 || fold > 0.999);
    shut ? before.push(...run.slice(1)) : out.push(run);
  }
  return out;
}

// ---- The ship and the rocks of the arcade game. They are cut out in real lengths, x along the sheet and y across it, then laid on the sheet, so they bend with it but never stretch.
// Each rock is [u, v, size, turn]: one shape with two dents, turned a different way each time. One lies across the left and right edges and one across the top and bottom: broken on the screen, whole on the ring. All keep clear of the flight.
const ROCK = [[-0.45, 0.95], [0.05, 0.7], [0.52, 0.93], [0.95, 0.42], [0.64, 0.02], [0.93, -0.42], [0.34, -0.95], [-0.36, -0.86], [-0.94, -0.45], [-0.93, 0.4]];
const ROCKS = [[0, 1 / 3, 30, 0.35], [0.5, 0, 25, 2.2], [0.3, 0.533, 14, 4.1], [0.78, 0.187, 17, 1.2], [0.2, 0.133, 16, 5.3], [0.62, 0.413, 23, 3], [0.86, 0.573, 20, 0.1]].map(([u, v, r, a]) => { const c = ROCK.map(([x, y]) => [r * (x * Math.cos(a) - y * Math.sin(a)), r * (x * Math.sin(a) + y * Math.cos(a))]); return { u, v, line: range(81, (i) => between(c[(i >> 3) % 10], c[((i >> 3) + 1) % 10], (i % 8) / 8)) }; });
const SHIP = { nose: [23, 0, 1.5], tail: [-8, 0, 8], left: [-15, 14, 1.5], right: [-15, -14, 1.5] }; // folded like a paper dart: the third number is how high it stands
/** How long one whole step in u and one in v are, at this place on the sheet. */
const lengths = (f, u, v) => { const e = 1e-3, l = (a, b) => Math.hypot(...minus(a, b)) / (2 * e); return [l(f(u + e, v), f(u - e, v)), l(f(u, v + e), f(u, v - e))]; };
/** What is left of a shape after the open edges have cut it. An edge is [which number, where, which side stays]. */
const trimmed = (pts, edges) => edges.reduce((q, [i, lim, side]) => q.flatMap((p, j) => { const n = q[(j + 1) % q.length], a = side * (p[i] - lim), b = side * (n[i] - lim), out = a >= 0 ? [p] : []; if (a >= 0 !== b >= 0) out.push(p.map((x, m) => x + ((n[m] - x) * a) / (a - b))); return out; }), pts);
function ship(g, w, look, f, [a, b], edges, copies) {
  const [mu, mv] = lengths(f, a, b), l = Math.hypot(LAPS * mu, WINDS * mv), c = (LAPS * mu) / l, s = (WINDS * mv) / l, up = minus(above(f, a, b, 1), f(a, b));
  for (const [d, e] of copies) {
    const at = ([x, y, h]) => [a + d + (x * c - y * s) / mu, b + e + (x * s + y * c) / mv, h], cut = (list) => trimmed(list.map(at), edges).map(([u, v, h]) => above(f, u, v, h)), { nose, tail, left, right } = SHIP, all = cut([nose, left, tail, right]).map(w.p);
    if (all.length < 3) continue;
    g.poly(all.map(([x, y]) => [x + 3, y + 3.6]), { fill: look.edge, alpha: 0.34 });
    for (const half of [[nose, left, tail], [nose, tail, right]]) { const q = cut(half); if (q.length < 3) continue; let n = cross(minus(q[1], q[0]), minus(q[2], q[0])); if (n[0] * up[0] + n[1] * up[1] + n[2] * up[2] < 0) n = n.map((k) => -k); const m = Math.hypot(...n) || 1, col = w.tone(n.map((k) => k / m), look.point, 0.2); g.poly(q.map(w.p), { fill: half[1] === left ? shade(col, 0.16) : shade(col, -0.2), stroke: look.edge, width: 0.9, join: "round" }); }
    g.poly(all, { stroke: look.edge, width: 1.5, join: "round" });
  }
}
/** What somebody who can't see the drawing hears about it. */
const told = ({ fold }) => (fold < 0.02 ? "A flat sheet. The line on it is in five pieces." : fold < 0.999 ? `Rolled ${Math.round(fold * 100)} percent of the way into a tube. The line is in five pieces.` : fold < 1.02 ? "A tube. The line is in three pieces." : fold < 1.999 ? `A tube, bent ${Math.round((fold - 1) * 100)} percent of the way into a ring. The line is in three pieces.` : "A ring. The line is in one piece.");

export default {
  ask: "What shape is a game where you fly off one side of the screen and come back on the other?",
  live: true, still: 0,
  opening: { yaw: 0, pitch: 70, fold: 0, tail: 0.3, hoops: 0, at: 0.84, ghost: 0, turn: 0, lift: 0 },
  frame: [-350, -230, 700, 440], tall: [-150, -275, 300, 435],
  title: { set: { fold: 2, pitch: 47, yaw: -8, lift: 11, tail: 1, at: 1 }, frame: [-222, -262, 470, 420], tall: [-213, -329, 318, 408], room: [0.3, 0.07, 0.98, 0.86] },
  beats: [
    { say: "In many old video games, a ship that flies off the right side of the screen comes back on the left.", at: "bl", set: { tail: 0.27 }, room: [0.06, 0.1, 0.94, 0.77] },
    { say: "Fly off the top and it comes back at the bottom.", at: "bl", set: { tail: 1 }, room: [0.06, 0.1, 0.94, 0.77] },
    { say: "So the top edge and the bottom edge are the same place. Roll the sheet until they touch, and the line runs straight on from one to the other.", at: "bl", set: { fold: 0.93, pitch: 40, yaw: -14, tail: 1 }, frame: [-318, -214, 290, 230], room: [0, 0.05, 1, 0.78], tall: [-252, -230, 200, 250] },
    { say: "The left edge and the right edge are the same place too. Bend the tube until its ends touch. The sheet is rubber, so it can stretch.", at: "tl", set: { fold: 1.72, pitch: 44, yaw: 0, turn: 84, lift: 12, tail: 1 }, frame: [-288, -262, 600, 420], room: [0.05, 0.2, 1, 1], tall: [-175, -429, 432, 626] },
    { say: "No edges are left. This is a torus.", size: "l", at: "r", room: [0.015, 0.1, 0.475, 0.93], set: { fold: 2, pitch: 74, yaw: 0, tail: 1 }, frame: [-225, -262, 450, 450], tall: [-204, -408, 408, 591] },
    { say: "Every cut straight across the tube is the same circle. Carry that circle once around the hole and it draws the whole ring.", at: "r", set: { fold: 2, pitch: 36, yaw: 0, lift: 30, tail: 0, hoops: 1 }, frame: [-226, -240, 480, 360], room: [0.012, 0.1, 0.575, 0.95], tall: [-206, -392, 372, 540] },
    { say: "The broken pieces were one line all along. A ship in that game is flying around a ring, and a ring has no edge to stop at.", at: "l", set: { fold: 2, pitch: 56, yaw: 24, lift: 10, tail: 1, ghost: 1 }, frame: [-222, -250, 444, 420], room: [0.4, 0.075, 1.02, 1.01], tall: [-176, -372, 352, 510] },
  ],
  play: { say: "Pull the corner to unroll the ring. Count the pieces of the line on the ring, on the tube and on the flat sheet.", at: "bl", set: { fold: 1.4, pitch: 50, yaw: -12, tail: 1, ghost: 1, turn: 98, lift: 0 }, frame: [-385, -300, 770, 490], tall: [-224, -374, 480, 656], tallRoom: [0.01, 0.07, 0.99, 0.87] },
  handles: [{ key: "fold", min: 0, max: 2, label: "From a flat sheet to a ring", value: told, from: 8, at: (s, env) => view(s, env).p(sheet(s.fold, env.tall)(0, 0)) }],
  draw(g, s, env) {
    const { look, t } = env, w = view(s, env, g), f = sheet(s.fold, env.tall), rolled = s.fold > 0.999, joined = s.fold > 1.999, now = s.at + t / ROUND, k = joined ? 0.44 * s.hoops : 0, skin = mix(look.indigo, look.plaster, 0.06), close = env.view[2] < 400 && !env.tall;
    const seen = (u, v) => facing(w, f, u, v), on = (u) => u >= k;
    castShadow(w, look, f, { nu: joined ? 60 : 44, nv: 16 });
    surface(w, look, f, { u: [k, 1], nu: Math.round((rolled && s.fold > 1.02 ? (close ? 108 : 84) : 54) * (1 - k)), nv: close ? 44 : 34, color: skin, back: look.rose, gloss: 0.35, shut: [joined && k === 0, rolled], rim: 1.3, solid: joined && k === 0 ? true : joined ? (u) => u > k + 0.12 && u < 0.88 : false });
    // a faint grid and some stars, so that places can be followed as the sheet bends
    const draw = (pts, o) => { let run = []; const flush = () => { if (run.length > 1) { const q = run; for (let i = 0; i < q.length - 1; i += 2) { const c = q.slice(i, i + 3); w.paint(c[1] ?? c[0], () => g.line(c.map(w.p), o), { nudge: -ON * 0.8 }); } } run = []; }; for (const [u, v] of pts) facing(w, f, u, v) && on(u) ? run.push(above(f, u, v, 0.4)) : flush(); flush(); };
    const fine = { stroke: mix(look.indigo, look.plaster, 0.5), width: 1, alpha: 0.8, cap: "butt" };
    const across = env.tall ? 8 : 12; for (let i = 1; i < across; i++) draw(range(33, (j) => [i / across, j / 32]), fine);
    for (let j = 1; j < 8; j++) draw(range(73, (i) => [i / 72, j / 8]), fine);
    // the four edges: brass at the top and bottom, plaster at the left and right
    const edge = (pts, color, open, thick = 4.5, up = ON) => { const P = pts.map(([u, v]) => above(f, u, v, 1)), at = (i) => pts[Math.min(i, pts.length - 1)]; trail3(w, look, P, { color, thick, nudge: open ? 46 : up, step: open ? 2 : 3, show: (_, i) => seen(...at(i)) && on(at(i)[0]) }); if (open) trail3(w, look, P, { color, thick, nudge: 44, step: 2, show: (_, i) => !seen(...at(i)) || !seen(...at(i + 1)) || !seen(...at(Math.max(0, i - 1))) }); };
    for (const v of rolled ? [0] : [0, 1]) edge(range(97, (i) => [i / 96, v]), look.brass, !rolled, rolled ? 3.6 : 4.5);
    for (const u of joined ? [k > 0 ? 1 : 0] : [0, 1]) edge(range(49, (i) => [u, i / 48 + (joined ? 0.5 : 0)]), look.plaster, !joined, joined && !k ? 3 : 4.5, joined && !k ? ON - 5 : ON);
    if (s.hoops > 0.01 && joined) for (let i = 0; i < 12; i++) { const pts = range(48, (j) => f((k * (i + (i ? 0 : 0.02))) / 12, j / 48)); trail3(w, look, [...pts, pts[0]], { color: look.plaster, thick: 3.6, nudge: 6, closed: true, alpha: clamp(s.hoops * 12 - 11 + i) }); }
    if (s.hoops > 0.01 && joined) { const pts = range(48, (j) => above(f, k, j / 48, 1)); trail3(w, look, [...pts, pts[0]], { color: look.brass, thick: 7, nudge: ON, closed: true }); }
    // rocks: whatever hangs over an open edge shows up at the other one
    for (const o of ROCKS) { const [mu, mv] = lengths(f, o.u, o.v), runs = [[]]; let last = null; for (const [x, y] of o.line) { const q = [mod(o.u + x / mu, 1), mod(o.v + y / mv, 1)]; if (last && ((!joined && Math.abs(q[0] - last[0]) > 0.5) || (!rolled && Math.abs(q[1] - last[1]) > 0.5))) runs.push([]); runs.at(-1).push(q); last = q; } for (const q of runs) draw(q, { stroke: mix(look.indigo, look.plaster, 0.94), thick: 2, cap: "round" }); }
    // stars
    for (let i = 0; i < 46; i++) { const u = 0.02 + 0.96 * hash(i, 5), v = 0.03 + 0.94 * hash(i, 9); if (on(u) && facing(w, f, u, v)) { const e = 1e-3, o = above(f, u, v, 0.6), a = minus(f(u + e, v), f(u - e, v)), b = minus(f(u, v + e), f(u, v - e)), m = (x) => { const l = Math.hypot(...x) || 1; return x.map((q) => q / l); }; w.decal(o, m(a), m(b), () => g.circle([0, 0], 0.9 + 1.5 * hash(i, 13) ** 2, { fill: look.plaster }), { nudge: -ON * 0.9 }); } }
    // the path, and the point that flies it
    if (s.tail > 0.004) {
      const sink = [];
      for (const run of pieces(now - Math.min(s.tail, 0.9999), now, s.fold)) {
        const P = run.map(([u, v]) => above(f, u, v, 1.6)), front = run.map(([u, v]) => seen(u, v)), here = (i) => on(run[i][0]);
        skinLine(w, look, P, (i) => front[i], { nudge: ON + 2, show: (_, i) => here(i) });
        sink.push([]); run.forEach((_, i) => (front[i] || !here(i) ? sink.push([]) : sink.at(-1).push(P[i])));
      }
      const ghost = s.ghost * phase(s.fold, 0.95, 1.1); if (ghost > 0.004) for (const q of sink) if (q.length > 1) w.paint(q[0], () => g.line(q.map(w.p), { stroke: mix(look.point, look.plaster, 0.25), thick: 3, alpha: 0.42 * ghost, dash: [9, 7], cap: "butt" }), { layer: 2 });
      const [a, b] = flight(now).map((x) => mod(x, 1)), side = joined ? [0] : [-1, 0, 1], over = rolled ? [0] : [-1, 0, 1], edges = [...(joined ? [] : [[0, 0, 1], [0, 1, -1]]), ...(rolled ? [] : [[1, 0, 1], [1, 1, -1]])];
      if (on(a)) for (const d of side) for (const e of over) if (a + d > -0.12 && a + d < 1.12 && b + e > -0.12 && b + e < 1.12) w.paint(above(f, a + d, b + e, 4), () => ship(g, w, look, f, [a, b], edges, [[d, e]]), { nudge: seen(a, b) ? -ON - 40 : 0 });
    }
    w.done();
  },
  notes: {
    answer: "It is a ring, which mathematicians call a torus. The left and right edges of the screen are the same place, and so are the top and bottom. Roll the screen into a tube, then bend the tube until its ends meet, and every edge disappears. The ship is flying around a ring.",
    meet: [
      ["Asteroids", "In the 1979 arcade game, the ship and the rocks leave one side of the screen and return on the other. Its whole world is the surface of a ring."],
      ["Tires", "A tire is the outside of this shape. Its inner wall is missing, because that is where the wheel goes."],
      ["Fusion machines", "A tokamak holds hot gas in a magnetic ring. In a straight tube the gas would leak out of the ends, and a torus has no ends."],
      ["Ring buoys", "A life ring floats a swimmer from every side at once, because the hole puts the person in the middle."],
    ],
    number: ["7", "Colors you may need for a map drawn on a torus, if no two neighbors can match. On a flat page or a ball, four are always enough, as long as every country is in one piece."],
    wrong: ["Flying off the right and coming back on the left means the world is a ball.", "On a ball that works for left and right. But fly over the top of a ball and you come down the far side, still at the top. On a ring, the top leads to the bottom as well."],
    about: { name: "Torus", wiki: "https://en.wikipedia.org/wiki/Torus" }, see: ["mathematics/mobius-strip", "mathematics/sphere", "cartography/mercator-projection"],
  },
};
