import { clamp, hash, lerp, phase, range } from "../../engine/math.mjs";
import { alpha, lab, mix, ramp, shade } from "../../engine/color.mjs";
import { frame, lookAt, photo, PLACE, shot } from "./parts.mjs";

// The photograph is worked out again for every place the camera stands, so when the jetty swings it is the real view swinging.
// Millimeters on the film of a 50 mm lens. The horizon is y = 0 and the lighthouse stays at x = 0. The camera is 2.5 m along, at the near end of the jetty.
const Z = 2.5, F = 50, JET = PLACE.jetty, DECK = PLACE.deck, NEAR = [4, 8, 16, 32], LIT = DECK + 1.12, posts = range(24, (i) => 6 + i * 5.4).filter((z) => z < 131);
/** turn: how far the jetty swings from upright in the picture, in degrees. It fixes how many meters to the side the camera has to stand. */
const aside = (turn, eye) => (eye - DECK) * Math.tan((turn * Math.PI) / 180);
/** What a phone sees: a taller picture, cut a little on the left. */
const fit = (s, tall) => (tall ? { ...s, x0: s.x0 + s.trim, y0: s.y0 - s.grow, y1: s.y1 + s.grow, edge: s.edge - s.trim } : s);
/** Where the walker is. When the jetty swings far, nobody stays behind outside the picture. */
function walkerAt(s) { const x = JET(Z) + aside(s.turn, s.eye), vx = F * 0.1757 - (F * (PLACE.base[0] - x)) / (PLACE.base[2] - Z); return Math.max(s.person, Z + (F * (x - JET(Z))) / (vx + s.edge)); }
// parts.mjs remembers every photograph it works out, about half a megabyte each, so the camera moves in steps: one or two centimeters near the jetty, longer ones farther out, where a step shows less.
const steps = (x) => 2 * (Math.exp(Math.round(100 * Math.log(1 + x / 2)) / 100) - 1), BEAMS = (l) => l.lin && l.lin[2].length === 3 && l.lin[2][2][2] === 0;
function view(look, s) {
  const eye = Math.round(s.eye * 100) / 100, person = Z + 1 / (Math.round(600 / (walkerAt(s) - Z)) / 600), off = steps(aside(s.turn, eye)), x = JET(Z) + off, side = off > 1.15;
  const S = shot(look, { f: F, at: [x, eye, Z], rise: 0, pan: (F * (PLACE.base[0] - x)) / (PLACE.base[2] - Z), person, wide: 70 });
  const layers = S.layers.filter((l) => l.p.length !== 243 && (side || l.lin || l.p.length !== 92)); // without the stones of the near shore, and without the side of the jetty while we stand on top of it
  return { ...S, layers: s.night > 0 ? layers.map((l) => (BEAMS(l) ? { ...l, a: l.a * (1 - s.night) } : l)) : layers };
}
/** Night: every color keeps its place between dark and light, and turns to a deep blue. */
const dim = new Map(), nightfall = (look, n) => { const k = Math.round(n * 40); if (!dim.has(k)) { const deep = [look.shadow, mix(look.edge, look.sea, 0.2), mix(look.edge, look.sea, 0.36), mix(look.edge, look.sea, 0.62), mix(look.sea, look.film, 0.25)], done = new Map(); dim.set(k, (c) => { let v = done.get(c); if (!v) done.set(c, (v = mix(c, ramp(deep, clamp(lab(c)[0] * 1.04)), k / 40))); return v; }); } return dim.get(k); };
const meet = (S) => [-S.pan + F * 0.1757, 0]; // where everything that runs along the jetty would meet
const near = (s, S) => { const a = (s.turn * Math.PI) / 180, r = 1 / Math.hypot(Math.sin(a) / (s.edge + 1), Math.cos(a) / 11.4), m = meet(S); return [m[0] - r * Math.sin(a), m[1] + r * Math.cos(a)]; };
const full = [0, 0, 1, 1];

export default {
  ask: "Why does a path in a photograph pull your eye along it?",
  opening: { turn: 0, eye: 2.7, person: 110, band: 0, pull: 0, night: 0, join: 0, dusk: 0, grow: 0, trim: 0, edge: 23, x0: -66, x1: 66, y0: -66, y1: 66 },
  frame: [-33, -19.5, 52, 32.5], tall: [-14, -17, 28, 34],
  title: { set: { turn: 22, person: 12.5, dusk: 1 }, at: "bl", flood: "edge", room: full, frame: [-42, -20.5, 56, 35], tall: [-15, -16, 26, 32] },
  beats: [
    { say: "Someone in a red coat walks away down a jetty. Your eye goes along, all the way to the lighthouse.", at: "bl", room: full, set: { person: 36 }, frame: [-23, -15.5, 38, 23.75], tall: [-11, -14.5, 22, 27] },
    { say: "Every board is the same width. Eight meters away it looks half as wide as at four, and at sixteen it halves again. The two edges have to close in on each other.", at: "l", set: { band: 1, x0: -17, x1: 17, y0: -15.5, y1: 21, grow: 12 }, frame: [-17.5, -17, 36, 39.5], tall: [-17.6, -28.2, 35.2, 62] },
    { say: "The edges, the rows of posts and the ropes all run toward one point. The lighthouse stands there, so that is where your eye tends to end up.", at: "r", room: [0, 0, 0.635, 1], set: { pull: 1, x1: 7.6 }, frame: [-7.6, -5.9, 15.2, 13.6], tall: [-4.4, -7, 8.8, 10.4] },
    { say: "Night hides the boards, but\nyou still see the path.", size: "l", at: "tl", room: full, flood: "edge", set: { night: 1, eye: 3.5 }, frame: [-34, -17.4, 54.4, 34], tall: [-16.6, -40, 34, 58] },
    { say: "Your brain joins up lights that lie in a row, because in the world such things usually belong together.", at: "bc", room: full, flood: "edge", set: { night: 1, eye: 3.5, join: 1 }, frame: [-16.2, -7.4, 33.2, 20.75], tall: [-8, -12.5, 17, 25] },
    { say: "From a boat eight meters to the side, the same jetty lies nearly flat. It runs across the picture more than into it.", at: "br", room: full, set: { turn: 80, person: 30 }, frame: [-34, -17, 50, 31.25], tall: [-24, -20, 33, 42] },
    { say: "Leave the lighthouse out and the path still pulls. It takes the eye to the edge and out of the picture.", at: "r", set: { turn: 58, person: 11.5, x0: -27, x1: -6.8, y0: -14, y1: 13, grow: 5 }, frame: [-34, -16, 34, 31], tall: [-27.4, -19.4, 21, 37.8] },
    { say: "Kneel where the path begins, with the thing you want seen at its far end. The eye looks in jumps, and a line tends to steer each jump to the next piece, until something holds it.", at: "bl", room: full, set: { eye: 2.02, person: 54 }, frame: [-25, -16.5, 42, 26.25], tall: [-9.5, -14.5, 19, 23] },
  ],
  play: { say: "Swing the near end of the jetty until the path stops leading to the lighthouse. Then walk the red coat down the boards.", at: "l", set: { turn: 25, eye: 2.6, person: 15, grow: 15, trim: 7, x0: -27, x1: 14, y0: -15, y1: 12.4 }, frame: [-28, -16, 43, 29.5], tall: [-20.6, -30.6, 35.2, 58.6] },
  handles: [
    { key: "turn", min: 0, max: 85, label: "Swing of the jetty, in degrees", from: 9, value: (s) => `The jetty leans ${Math.round(s.turn)} degrees. ${s.turn < 45 ? "It leads the eye to the lighthouse" : s.turn < 72 ? "It slants in from the side" : "It lies across the picture and hardly leads anywhere"}`, at: (s, env) => { const q = fit(s, env?.tall); return near(q, view(env?.look ?? LOOK, q)); } },
    { key: "person", min: 7.5, max: 105, label: "How far the walker has gone, in meters", from: 9, value: (s, env) => { const d = Math.round(walkerAt(fit(s, env?.tall)) - Z); return `The red coat is ${d} meters away${d > 60 ? ", a red dot at the foot of the lighthouse" : ""}`; }, at: (s, env) => { const q = fit(s, env?.tall), z = walkerAt(q); return lookAt(view(env?.look ?? LOOK, q), [JET(z) - 0.1, DECK + 1, z]); } },
  ],
  thumb: 0, strip: [2, 4, 6, 8],
  draw(g, S0, { look, tall }) {
    const s = fit(S0, tall), S = view(look, s), B = [s.x0, s.y0, s.x1 - s.x0, s.y1 - s.y0], [vx0, vy0, vx1, vy1] = g.env.view, cx = Math.max(-68, Math.min(vx0, 60)), cy = Math.max(-68, vy0), crop = [Math.max(cx, B[0]), Math.max(cy, B[1])]; crop.push(Math.min(68, vx1, s.x1) - crop[0], Math.min(68, vy1, s.y1) - crop[1]);
    if (s.x0 > vx0 || s.x1 < vx1 || s.y1 < vy1) for (const [k, a] of [[0.35, 0.5], [0.8, 0.3], [1.4, 0.2]]) g.rect(B[0] + k * 0.4, B[1] + k, B[2], B[3], { fill: look.shadow, alpha: a });
    photo(g, look, S, crop, { crop, tone: s.night > 0.01 ? nightfall(look, s.night) : undefined });
    g.with({ clip: [[B[0], B[1]], [s.x1, B[1]], [s.x1, s.y1], [B[0], s.y1]] }, () => {
      if (s.band > 0.002) boards(g, look, S, s.band);
      if (s.pull > 0.002) ropes(g, look, S, s.pull);
      if (s.night > 0.002) dark(g, look, S, s.night);
      if (s.join > 0.002) thread(g, look, S, s.join);
      if (s.night > 0.002) lamps(g, look, S, s.night);
    });
    if (s.dusk > 0.002) { const h = (vy1 - vy0) * 0.52; g.rect(vx0, vy1 - h, vx1 - vx0, h + 1, { fill: g.linear([0, vy1 - h], [0, vy1], [[0, alpha(look.shadow, 0)], [0.5, alpha(look.shadow, 0.5 * s.dusk)], [1, alpha(look.shadow, 0.82 * s.dusk)]]) }); } // the title stands on the water
    frame(g, look, B, { width: 1.5 });
  },
  notes: {
    answer: "Far things look smaller, so the two edges of a path close in like the sides of an arrowhead. The brain joins pieces that lie in a row into one line, and the eye tends to jump along it until something holds it. Photographers call such a path a leading line and put the subject at its end.",
    meet: [
      ["Leonardo's Last Supper", "The painted ceiling beams and the tops of the wall hangings all run toward one point, at the head of Jesus."],
      ["Landing at night", "The ground is black, and all a pilot sees of the runway is rows of lights that close in toward its far end."],
      ["Avenues of trees", "Planted in two rows up to a grand house, they draw a visitor's eye to the front door."],
      ["Footprints in snow", "A leading line can be full of gaps. A trail of footprints leads the eye across a white field as well as a road does."],
    ],
    number: ["1/2", "How wide a path looks each time you double the distance to it."],
    wrong: ["Your eye glides along a line the way a finger would.", "It jumps, about three times a second, and rests in between. A line makes some jumps more likely than others, but no two people look at a picture in the same order."],
    about: { name: "Composition (visual arts)", wiki: "https://en.wikipedia.org/wiki/Composition_(visual_arts)" }, see: ["design/vanishing-point", "perception/ponzo-illusion", "design/foreshortening"],
  },
};
import LOOK from "./look.mjs";

/** Red paint across the boards, two meters wide each time, at 4, 8, 16 and 32 meters. */
function boards(g, look, S, k) {
  NEAR.forEach((d, i) => {
    const u = phase(k, 0.3 + i * 0.14, 0.58 + i * 0.14), z = Z + d, x = JET(z), p = (dx, dz) => lookAt(S, [x + dx, DECK, z + dz * d]); if (u < 0.004) return;
    const e = lerp(-1, 1, u), n = 5; for (let j = 0; j < n; j++) { const a = -0.045 + (j * 0.09) / n, b = a + 0.0148; g.poly([p(-1, a), p(e, a), p(e, b), p(-1, b)], { fill: mix(shade(look.leather, j % 2 ? 0.1 : 0.02), look.light, 0.06) }); }
    const q = p(1, 0); g.label(`${d} m`, [q[0] + 0.55, q[1]], { size: 15, anchor: "start", color: look.paper, alpha: d > 16 && g.env.tall && g.env.h < 760 ? 0 : phase(u, 0.6, 1) });
  });
}
/** Both edges of the boards and both hand ropes, drawn on to the point where they meet. */
function ropes(g, look, S, k) {
  const m = meet(S), lines = [[-1.15, DECK], [1.15, DECK], [-1.07, DECK + 1.08], [1.07, DECK + 1.08]];
  lines.forEach(([dx, y], i) => { const u = phase(k, 0.25 + i * 0.1, 0.7 + i * 0.1); if (u < 0.004) return; const a = lookAt(S, [JET(Z + 2) + dx, y, Z + 2]), b = [lerp(a[0], m[0], u), lerp(a[1], m[1], u)]; g.line([a, b], { stroke: look.edge, width: 5, alpha: 0.35 }).line([a, b], { stroke: shade(look.leather, 0.14), width: 2.6 }); });
}
/** The dark: stars come out, the beam swings round, and the sea and the boards sink into black. */
function dark(g, look, S, k) {
  for (let i = 0; i < 110; i++) { const x = -46 + 92 * hash(i, 41), y = -4.5 - 30 * hash(i, 42) ** 1.2, q = hash(i, 43); if (Math.hypot(x, y + 10) < 4 || (Math.abs(x) < 2 && y > -12)) continue; g.circle([x, y], 0.03 + 0.045 * q ** 3, { fill: mix(look.paper, look.film, q), alpha: (0.35 + 0.6 * q) * phase(k, 0.45 + 0.4 * hash(i, 44), 0.7 + 0.3 * hash(i, 44)) }); }
  const moon = [-S.pan + F * 0.262, -F * 0.262]; g.circle(moon, F * 0.0046, { fill: mix(look.paper, look.film, 0.25), alpha: k });
  const c = mix(look.edge, look.sea, 0.13); g.rect(-70, 0.15, 140, 70, { fill: g.linear([0, 0.15], [0, 4], [[0, alpha(c, 0)], [0.18, alpha(c, 0.55)], [0.5, alpha(c, 0.95)], [1, c]]), alpha: k });
  const [bx, , bz] = PLACE.base, pane = [[10, 5.7], [11.2, 5.7], [11.2, 7.2], [10, 7.2]].map(([x, y]) => lookAt(S, [bx + x, y, bz])), lit = phase(k, 0.55, 0.8); g.poly(pane, { fill: look.light, alpha: lit }); halo(g, look, lookAt(S, [bx + 10.6, 6.45, bz]), 1.5, 0.4 * lit); // the keeper is at home
  const L = lookAt(S, PLACE.light); for (const [from, to, a] of [[[-54.5, -7.6], [-52, 10.4], 0.058], [[43.6, -4.7], [46, -9.5], 0.07]]) { const e = [L[0] + lerp(from[0], to[0], k), L[1] + lerp(from[1], to[1], k)]; for (const w of range(18, (i) => 1.1 - i * 0.058)) g.poly([[L[0], L[1] - 0.25], [e[0], e[1] - 3.4 * w], [e[0], e[1] + 3.4 * w], [L[0], L[1] + 0.25]], { fill: g.linear(L, e, [[0, alpha(look.light, a)], [0.3, alpha(look.light, a * 0.4)], [1, alpha(look.light, 0)]]), blend: "screen", alpha: k }); }
}
/** What the brain adds: a line from lamp to lamp, all the way in. */
function thread(g, look, S, k) { for (const [i, dx] of [[0, -1.07], [1, 1.07]]) { const at = (z) => lookAt(S, [JET(z) + dx, LIT, z]), a = at(posts[0]), b = at(posts.at(-1)), u = phase(k, 0.2 + i * 0.12, 0.88 + i * 0.12), e = [lerp(a[0], b[0], u), lerp(a[1], b[1], u)]; if (u > 0.004) g.line([a, e], { stroke: look.leather, width: 9, alpha: 0.22, blend: "screen", cap: "butt" }).line([a, e], { stroke: shade(look.leather, 0.14), width: 2.8, cap: "butt" }); } }
const halo = (g, look, c, r, a) => g.circle(c, r, { fill: g.radial(c, r, [[0, alpha(look.paper, 0.95 * a)], [0.05, alpha(look.light, 0.78 * a)], [0.12, alpha(look.light, 0.44 * a)], [0.25, alpha(look.light, 0.2 * a)], [0.45, alpha(look.light, 0.075 * a)], [0.7, alpha(look.light, 0.02 * a)], [1, alpha(look.light, 0)]]), blend: "screen" });
/** A lamp on every post, lit from the near end to the far one. */
function lamps(g, look, S, k) {
  halo(g, look, lookAt(S, PLACE.light), 9, phase(k, 0.3, 1));
  [...posts].reverse().forEach((z, r) => { const i = posts.length - 1 - r, u = phase(k, 0.3 + 0.55 * (i / posts.length), 0.42 + 0.55 * (i / posts.length)), m = F / (z - Z); if (u < 0.004) return;
    for (const dx of [-1.07, 1.07]) { const c = lookAt(S, [JET(z) + dx, LIT, z]); halo(g, look, c, Math.max(0.46 * m, 0.3), u); g.circle(c, Math.max(0.034 * m, 0.05) * u, { fill: mix(look.light, look.paper, 0.6) }); } });
}
