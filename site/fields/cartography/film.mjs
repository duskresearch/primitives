// The Cartography page: one red walk, from a hilltop, across a sheet of paper, over the round Earth, to a place with a number.
// `u` is the place in the story. It is a whole number at each stop, and every movement is computed from it.
import { space } from "../../engine/solid.mjs";
import { P, add, clamp, deg, lerp, part, phase, polar, rad, range, smooth, upto } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { A, B, FOOT, SHEET, SLAB, SLABS, TOP, WALK, apart, compass, cord, dividers, drawEarth, earth, flag, flatHill, bearing, greatCircle, hill, onMap, pin, printed, ringAround, satellite, sheet, theodolite, up } from "./parts.mjs";

// ---- The Earth, so large that the map sheet is a speck on it. The walk starts at S and ends at E.
const S = [-0.01, 52], E = [-123.1, 49.3], R = 5000, FACE = [-48, 48], ROUTE = greatCircle(S, E, 220);
const MID = (() => { const q = earth({ r: R, lon: FACE[0], lat: FACE[1] }).p(S); return [-q[0], -q[1]]; })();
// Satellites hang 4.17 Earth radii from the middle of the Earth, and never pass over ground farther north than 55 degrees.
const HIGH = 4.17, SATS = [[-121, 20], [-72, 48], [-175, 48]], LAST = { lon: -118, lat: 42 }, HALF = E[0] / 2;
const key = (u, list) => { let k = 0; while (k < list.length - 2 && u > list[k + 1][0]) k++; return lerp(list[k][1], list[k + 1][1], smooth(part(u, list[k][0], list[k + 1][0]))); };
/** The Earth at a point in the story. */
const world = (u) => earth({ at: add(MID, [0, 6500 * (1 - phase(u, 4.2, 4.62))]), r: R, lon: key(u, [[5, FACE[0]], [5.28, -30], [7.58, -30], [7.8, HALF], [8.42, HALF], [8.85, LAST.lon]]), lat: key(u, [[5, FACE[1]], [5.28, 0], [7.58, 0], [7.8, 24], [8.42, 24], [8.85, LAST.lat]]), peel: phase(u, 5.28, 6) * (1 - phase(u, 7.2, 7.58)), stretch: phase(u, 6.3, 7) * (1 - phase(u, 7.02, 7.25)) });
/** The cuts that free the strips: twelve lines that run down from the North Pole, and close again when the peel is back in place. */
const slits = (u, look) => { const t = u < 6.5 ? phase(u, 5.04, 5.28) : 1 - phase(u, 7.58, 7.76); return t > 0.002 && (u < 5.29 || u > 7.57) ? range(12, (k) => ({ pts: range(61, (i) => [k * 30 - 180, 89.9 - (179.8 * t * i) / 60]), draw: (g, pts) => g.line(pts, { stroke: look.edge, width: 1.2 }) })) : []; };
const [GX, GY] = MID;
const STEP = 200; // 500 m on the map

export default {
  flow: true,
  ask: "A map is a decision about what to leave out. This one starts with a walk up a hill.",
  opening: { u: 0 },
  frame: [-430, -330, 860, 600], tall: [-340, -330, 680, 760],
  thumb: 0, strip: [1, 4, 6, 8],
  title: { set: { u: 0 }, frame: [-300, -300, 620, 480], tall: [-300, -440, 600, 640] },
  stops: [
    { stop: "Showing height", say: "Look straight down and the steps turn into rings. Every point on one ring is at the same height.", go: 0, set: { u: 1 }, frame: [-480, -380, 960, 720], tall: [-420, -340, 840, 960], at: "l" },
    { say: "Shade the slopes as if the sun stood in the northwest, and the flat page rises into a hill.", set: { u: 2 }, frame: [-480, -230, 520, 400], tall: [-300, -260, 520, 660], at: "l" },
    { stop: "Measuring", say: "Step a pair of dividers along the line, 500 meters at a time, to find out how far. A compass says which way.", go: 1, set: { u: 3 }, frame: [-160, -70, 600, 510], tall: [-106, -60, 550, 630], at: "r" },
    { say: "From each end of the line, measure the angle to the hilltop. One side and two angles fix the whole triangle, and nobody has to climb.", set: { u: 4 }, frame: [-592, -290, 876, 720], tall: [-560, -520, 860, 1060], at: "l" },
    { stop: "Flattening the Earth", say: "The page is flat and the Earth is round. Over a long walk, that starts to matter.", go: 2, set: { u: 5 }, frame: [GX - 5500, GY - 5500, 11000, 11000], tall: [GX - 5300, GY - 5900, 10600, 11800], at: "r" },
    { say: "Peel the globe and press it flat. It splits into strips, and the line breaks.", set: { u: 6 }, frame: [GX - 15800, GY - 7900, 31600, 15800], room: [0.03, 0.09, 0.97, 0.79], tall: [GX - 9700, GY - 8300, 13400, 16600], at: "bl" },
    { say: "Stretch the strips until they touch. The line is whole again but bent, and Greenland looks as big as Africa. Africa is 14 times bigger.", set: { u: 7 }, frame: [GX - 15720, GY - 14780, 27900, 24400], room: [0.36, 0.1, 1, 1], tall: [GX - 8900, GY - 17000, 16300, 29000], at: "l" },
    { stop: "Finding your place", say: "Two angles name any place. This one is 123 degrees west of Greenwich and 49 degrees north of the equator.", go: 3, set: { u: 8 }, frame: [GX - 5300, GY - 5300, 10600, 10600], tall: [GX - 5200, GY - 5800, 10400, 11600], at: "l" },
    { say: "A satellite calls out the time, and how late the call arrives tells you how far away it is. Everywhere on Earth at that distance makes a ring.", set: { u: 9 }, frame: [GX - 2.45 * R, GY - 1.75 * R, 4.6 * R, 3.6 * R], tall: [GX - 1.2 * R, GY - 1.12 * R, 2.4 * R, 2.95 * R], at: "l" },
    { say: "Three rings cross at one point, and that is where you are. (Here we know the height and the exact time. Your phone listens to at least four satellites to work out both.)", set: { u: 10 }, frame: [GX - 0.9 * R, GY - 0.97 * R, 1.86 * R, 1.8 * R], tall: [GX - 0.95 * R, GY - 1.15 * R, 1.9 * R, 2.2 * R], at: "r" },
  ],
  draw(g, s, env) {
    const { look } = env, u = s.u, fine = Math.max(5.5, 6 * g.px);
    // ---- the round Earth
    if (u > 4.2) {
      // the Earth rises under the map as the camera draws back. Later a slice of it opens to both sides of the place that faces us
      const W = world(u), wide = phase(u, 7.78, 8) * (1 - phase(u, 8.12, 8.42)), cut = wide > 0.004 ? { from: lerp(HALF, 0, wide), to: lerp(HALF, E[0], wide) } : undefined, grown = phase(u, 4.6, 4.97), line = upto(ROUTE, grown), draw = (_, pts) => cord(g, look, pts, { thick: fine });
      const rings = SATS.map((q, i) => ({ pts: ringAround(q, apart(q, E), { from: bearing(q, E), share: i ? phase(u, 9.1 + i * 0.15, 9.5 + i * 0.15) : phase(u, 8.75, 8.95) }), draw: (_, pts) => g.line(pts, { stroke: look.edge, thick: 5.6 * g.px }).line(pts, { stroke: look.straw, thick: 3.4 * g.px }) })).filter((r) => r.pts.length > 2);
      drawEarth(g, look, W, { cut, cuts: true, lines: [...slits(u, look), ...rings, ...(line.length > 1 ? [{ pts: line, draw }] : [])], light: 1 - phase(u, 5.06, 5.28) + phase(u, 7.58, 7.74), shadow: phase(u, 4.7, 5) });
      if (cut) angles(g, look, W, cut, phase(u, 7.92, 8) * (1 - phase(u, 8.04, 8.13)), fine);
      if (u > 8.58) {
        const end = W.p(E), k = phase(u, 8.58, 8.9); SATS.forEach((q, i) => { const f = W.p(q), at = add(W.at, [f[0] - W.at[0], f[1] - W.at[1]], lerp(HIGH * 1.8, HIGH, k)); g.line([at, P(at, end, phase(u, 8.7 + i * 0.04, 8.9 + i * 0.04))], { stroke: look.edge, width: 1.3, dash: [2, 6] }); g.with({ alpha: part(at[1] - g.env.view[1], 0.4 * R, 0.4 * R + 90 * g.px) }, () => satellite(g, look, at, { size: 0.24 * R, toward: end })); });
      }
      const names = phase(u, 6.85, 7) * (1 - phase(u, 7.05, 7.2)); g.label("Greenland", W.p([-41, 73.5]), { size: clamp((0.1 * R) / g.px, 12.5, 16), bold: true, alpha: names }).label("Africa", W.p([18, 9]), { size: clamp((0.1 * R) / g.px, 12.5, 16), bold: true, alpha: names });
      if (grown > 0.99) pin(g, look, W.p(E), { h: Math.min(52 * g.px, 0.3 * R), alpha: 1 - phase(u, 5.2, 5.3) + phase(u, 6.9, 7) * (1 - phase(u, 7.05, 7.15)) + phase(u, 7.8, 7.95) });
    }
    // ---- the map sheet and what stands on it
    if (u < 5) g.with({ scale: Math.exp(lerp(0, Math.log(0.1), phase(u, 4.3, 4.85))), alpha: 1 - phase(u, 4.8, 4.95) }, () => table(g, look, u));
  },
};

function table(g, look, u) {
  const yaw = key(u, [[0, -24], [0.8, 0], [2.1, 0], [2.9, -12], [3.1, -12], [3.9, -17], [4.05, -17], [4.45, 0]]), pitch = key(u, [[0, 32], [0.8, 90], [2.1, 90], [2.9, 44], [3.1, 44], [3.9, 36], [4.05, 36], [4.45, 90]]);
  const w = space(g, { yaw, pitch }), rise = 1 - phase(u, 0.7, 1) + phase(u, 3.27, 3.86) - phase(u, 4.05, 4.45), flat = rise < 0.02, thick = 5.5, relit = 1 - phase(u, 3.02, 3.27), pale = phase(u, 1, 1.5) * relit, dark = phase(u, 1.2, 1.9) * relit;
  sheet(w, look, () => {
    printed(g, look);
    if (flat) flatHill(g, look, { tint: 1 - 0.55 * pale, shade: dark, numbers: phase(u, 0.95, 1) * relit });
    cord(g, look, flat ? WALK : WALK.slice(FOOT), { thick });
    marks(g, look, u); corners(g, look, u);
  }, { open: lerp(345, SHEET.y1, phase(u, 0.05, 0.75)) });
  if (!flat) { hill(w, look, { rise, walk: 1, thick, cordOnMap: false }); flag(w, look, up(TOP, rise * SLAB * SLABS), { h: 74 * clamp(rise * 2) + 0.1 }); }
  // compass at the corner of the walk
  const c = phase(u, 2.35, 2.75) * (1 - phase(u, 3.15, 3.4));
  if (c > 0.01) { compass(w, look, { at: A, r: 72 * c, needle: 0 }); if (c > 0.99) onMap(w, () => cord(g, look, [A, [A[0] - 40, A[1]]], { thick: 4 }), 15, { layer: 3.4 }); }
  // the dividers, stepping west
  const n = key(u, [[2.45, 0], [2.75, 1], [3.1, 1], [3.36, 2], [3.4, 2], [3.6, 3]]), here = phase(u, 2.2, 2.45) * (1 - phase(u, 3.6, 3.8));
  if (here > 0.01) { const i = Math.floor(n), f = n - i, a = [A[0] - STEP * (i + 1), A[1]], t = Math.PI * f, b = add(a, [Math.cos(t) * STEP, Math.sin(t) * STEP]), off = 500 * (1 - here); dividers(w, look, off ? { a: add(a, [0, off]), b: add(b, [0, off]) } : { a, b, raise: 26 * Math.sin(t) }); }
  // sights from both ends of the measured line
  const k = phase(u, 3.45, 3.8) * (1 - phase(u, 4.05, 4.3));
  if (k > 0.01) { const aim = up(TOP, rise * SLAB * SLABS + 40), eyes = [A, B].map((at) => theodolite(w, look, { at, aim, h: 100 * k })); const go = phase(u, 3.75, 3.98) * (1 - phase(u, 4.05, 4.2)); if (go > 0) w.paint([0, 0, 0], () => { for (const e of eyes) { const p = w.p(e), q = w.p(aim); g.line([P(p, q, 0.07), P(p, q, go)], { stroke: look.edge, width: 1.8, dash: [7, 6], cap: "butt" }); } }, { layer: 7 }); }
  w.done();
}
/** Pricks left by the dividers, with the distance so far. */
function marks(g, look, u) {
  const n = key(u, [[2.45, 0], [2.75, 1], [3.1, 1], [3.36, 2], [3.4, 2], [3.6, 3]]), a = phase(u, 2.3, 2.5); if (a <= 0) return;
  g.with({ alpha: a }, () => range(5, (i) => { const x = A[0] - STEP * i, on = clamp((n - i + 1) * 8 + 1); if (on <= 0 || (i === 0 && u < 3.4)) return; g.with({ alpha: on }, () => g.line([[x, A[1] - 12], [x, A[1] + 12]], { stroke: look.edge, thick: 2 }).type(["0", "500 m", "1 km", "1.5 km", "2 km"][i], [x, A[1] + 30], 19, { fill: look.ink, weight: 600 })); }));
}
/** The two angles at the ends of the measured line. */
function corners(g, look, u) {
  const k = phase(u, 3.7, 3.95) * (1 - phase(u, 4.05, 4.3)); if (k <= 0) return;
  for (const [q, from, sd] of [[A, Math.PI, 1], [B, 0, -1]]) { const to = Math.atan2(TOP[1] - q[1], TOP[0] - q[0]), t = sd > 0 ? to + 2 * Math.PI : to, end = lerp(from, t, k), r = 150; g.wedge(q, r, Math.min(from, end), Math.max(from, end), { fill: mix(look.paper, look.brass, 0.5), stroke: look.edge, thick: 1.6 }); g.line(range(Math.floor(Math.abs(deg(end - from)) / 5) + 1, (i) => { const d = from + Math.sign(t - from) * rad(i * 5); return [polar(r, d, q), polar(r - (i % 2 ? 7 : 13), d, q)]; }), { stroke: look.edge, thick: 1.3 }); g.type(Math.round(Math.abs(deg(t - from))) + "°", polar(r * 0.68, (from + t) / 2, q), 30, { fill: look.ink, weight: 600, alpha: k }); }
}
/** The two angles inside the Earth that name the end of the walk. */
function angles(g, look, W, { from, to }, done, thick) {
  const at = (q, t = 1) => P(W.at, W.p(q), t), fan = (pts, fill) => g.poly([W.at, ...pts], { fill: alpha(fill, 0.75), stroke: look.edge, width: 1.2 });
  fan(range(41, (i) => at([lerp(from, to, i / 40), 0], 0.62)), look.straw);
  if (done > 0) fan(range(21, (i) => at([to, (E[1] * done * i) / 20], 0.62)), look.brass);
  g.line([W.at, at([from, 0], 0.95)], { stroke: look.edge, width: 1.6 }).line([W.at, at([to, 0], 0.95)], { stroke: look.edge, width: 1.6 });
  if (done > 0.01) cord(g, look, [W.at, at(E, done)], { thick: thick * 0.7 });
  g.label("123°", at([-62, 0], 0.4), { size: 22, bold: true, alpha: done }).label("49°", at([to, 25], 0.42), { size: 22, bold: true, alpha: done });
  cord(g, look, ROUTE.filter((q) => W.front(q)).map((q) => W.p(q)), { thick });
}
