import { TAU, clamp, lerp, part, phase, rad, range, smooth, solve } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { R, dusk, on, yarns } from "./parts.mjs";
import { prow } from "./_clove-hitch.mjs";

// A mooring pole, P across its half, stands on the y axis. The rope is worked out in space: x right, y up the pole, z toward you; then turned by yaw and tipped by tilt.
// It comes in from the right along the front of the pole, goes twice around, and leaves on the left. GRIP is a usual value for rope on wood.
const P = 46, TOP = 62, D = 13, GRIP = 0.3, RING = P + R * 1.1, SIDE = 0.95, N = 40, RISE = 138;
const memo = (f, m = new Map()) => (...a) => { const k = a.join(); if (!m.has(k)) { if (m.size > 300) m.clear(); m.set(k, f(...a)); } return m.get(k); }, step = (v, n) => Math.round(v * n) / n;
const ease = (u) => { const t = clamp((u + 1) / 2); return lerp(-1, 1, smooth(t)); };

// How far the crossing strand has to stand off the pole to clear the two strands under it, found from their real distance.
const BUMP = (() => {
  const under = [1, -1].flatMap((sd) => range(60, (i) => { const u = (i - 25) / 25; return u < 0 ? [-u * SIDE * RING * sd, sd * lerp(-R * 1.08, 0, smooth(-u)), RING] : [-Math.sin(u * SIDE) * RING * sd, sd * lerp(-R * 1.08, -D, smooth(u)), Math.cos(u * SIDE) * RING]; }));
  let l = range(41, (i) => { const u = (i - 20) / 20, a = u * SIDE, y = -D * ease(u); let r = RING; while (r < RING + 14 && under.some((q) => Math.hypot(q[0] - Math.sin(a) * r, q[1] - y, q[2] - Math.cos(a) * r) < R * 1.94)) r += 0.25; return Math.abs(u) > 0.72 ? 0 : r - RING; });
  for (let n = 0; n < 5; n++) l = l.map((v, i) => Math.max(v * 0.6, ((l[i - 1] ?? 0) + v * 2 + (l[i + 1] ?? 0)) / 4)); return l;
})();
const bump = (a) => { const i = clamp((a / SIDE + 1) * 20, 0, 40), k = Math.min(39, Math.floor(i)); return Math.abs(a) >= SIDE ? 0 : lerp(BUMP[k], BUMP[k + 1], i - k); };

/** The rope in space. slack: how loosely it sits. apart: how far the two loops have slid from each other. free: how much of the loops has been pulled out of the rope (0 full loops, 1 straight).
 *  The far end stays put, so whatever the loops lose goes off to the right. At the last, each small loop turns on its side and opens out, keeping its length. */
const SMALL = 10;
const loops = memo((slack, apart, free) => {
  const open = phase(free, 0.78, 1), full = RING + slack * 7, r0 = lerp(full, SMALL, phase(free, 0, 0.78)), long = TAU * r0, lean = (smooth(open) * Math.PI) / 2, go = long * smooth(open) * 0.999;
  const size = (q) => { let s = 0; for (let i = 0; i < 48; i++) { const t = ((i + 0.5) / 48) * TAU; s += Math.hypot(go / TAU + q * Math.cos(t) * Math.cos(lean), q * Math.sin(t), q * Math.cos(t) * Math.sin(lean)); } return (s * TAU) / 48; };
  const r = open === 0 ? r0 : open > 0.998 ? 0 : solve((q) => size(q) - long, 0, r0 + 2), keep = (1 - open) * (1 - 0.4 * free), wide = D * (1 + slack * 0.45) * keep, low = R * 1.08 * (1 + slack * 0.3) * keep, gap = apart * (r0 * 2 + 22), stack = 1 - phase(apart, 0.02, 0.35), pts = [], way = [];
  const put = (x, y, z, w) => { pts.push([x, y, z]); way.push(w); }, front = full, left = -apart * (full + 11), mid = left + go, right = mid + gap + go; // where the rope leaves the second loop, where it enters it, where it enters the first
  for (const x of [760, 560, 400, 280, 200, 140, 100, 74, 54, 36, 20, 8]) { const u = clamp(x / (SIDE * RING)); put(right + x, lerp(-low, 0, smooth(u)) - 0.05 * x - slack * (1 - open) * 26 * (1 - Math.exp(-((x / 260) ** 2))), front, 0); }
  for (const k of [0, 1]) for (let i = 0; i <= N; i++) { // around the left, behind, back up the right
    const t = (i / N) * TAU, a = k ? TAU - t : t, sd = k ? 1 : -1; // a: how far from the free side of this loop
    const y = a < SIDE ? sd * lerp(low, wide, smooth(a / SIDE)) : a > TAU - SIDE ? -sd * wide * ease((a - TAU) / SIDE) : sd * wide;
    const q = r + (a > TAU - SIDE ? bump(a - TAU) * lerp(0.35, 1, stack) * keep : 0); if (k && !i && gap < 1) continue;
    put((k ? mid : right) - (go * i) / N - q * Math.sin(t) * Math.cos(lean), y + r * Math.sin(t) * Math.sin(lean), front - r + q * Math.cos(t), k + i / N);
  }
  for (const [x, y] of [[-10, low], [-24, low * 0.6], [-38, 1], [-52, -4], [-63, -13], [-69, -26], [-71, -42], [-72, -60], [-72, -80], [-72, -100]]) put(left + x, y, front, 2); // out to the left, then hanging
  return { pts, way, open };
});

const view = memo((slack, apart, free, lift, yaw, tilt, held) => {
  const { pts, way, open } = loops(slack, apart, free), cy = Math.round(Math.cos(rad(yaw)) * 1e6) / 1e6, sy = Math.round(Math.sin(rad(yaw)) * 1e6) / 1e6, ct = Math.cos(rad(tilt)), st = Math.sin(rad(tilt));
  const rows = pts.map(([X, Y, Z], i) => { const over = clamp(1.5 - Math.abs(way[i] - 1) * 6) * 6; const x = X * cy + Z * sy, z = Z * cy - X * sy; return [x, -(Y + lift) * ct + z * st, held ? 5 * Math.tanh((z - 4) / 5) + (over && z > 0 ? over : 0) + way[i] * 0.2 : 9 * Math.tanh((Y * st + z * ct) / 26), way[i]]; });
  for (let k = Math.round(26 * Math.sin(open * Math.PI)); k > 0; k--) for (let i = 1; i < rows.length - 1; i++) if (way[i] > 0 && way[i] < 2) for (const j of [0, 1]) rows[i][j] = (rows[i - 1][j] + rows[i][j] * 2 + rows[i + 1][j]) / 4;
  const tight = (i) => { const a = rows[i - 1], b = rows[i], c = rows[i + 1], u = [b[0] - a[0], b[1] - a[1]], v = [c[0] - b[0], c[1] - b[1]], l = Math.hypot(...u) + Math.hypot(...v); return l > 1e-6 && Math.abs(Math.atan2(u[0] * v[1] - u[1] * v[0], u[0] * v[0] + u[1] * v[1])) / (l / 2) > 1 / (R * 1.25); };
  for (let k = 0; k < 40; k++) { const bad = new Set(); for (let i = 2; i < rows.length - 2; i++) if (way[i] > 0 && way[i] < 2 && tight(i)) for (const q of [-1, 0, 1]) bad.add(i + q); if (!bad.size) break; const was = rows.map((q) => [q[0], q[1]]); for (const i of bad) if (i > 0 && i < rows.length - 1) for (const j of [0, 1]) rows[i][j] = (was[i - 1][j] + was[i][j] * 2 + was[i + 1][j]) / 4; } // a rope this thick can't fold to a point
  const n = 3, P2 = curve(rows, n), run = [0]; for (let k = 1; k < P2.length; k++) run.push(run[k - 1] + Math.hypot(P2[k][0] - P2[k - 1][0], P2[k][1] - P2[k - 1][1]));
  // on the pole it is cut in short stretches, so each can carry its own color
  const cuts = [0], a = way.findIndex((w) => w > 0) * n - 6, b = way.findIndex((w) => w === 2) * n; if (held) for (let i = a; i < b; i += 5) cuts.push(i);
  const lap = (e) => { if (e >= P2.length - 4) return []; const [a, b, c] = [P2[e - 1], P2[e], P2[e + 1]], t = (b[0] - a[0]) * (c[1] - b[1]) - (b[1] - a[1]) * (c[0] - b[0]) > 0 ? 1 : -1, l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, n = [(-t * (c[1] - a[1])) / l * 0.3, (t * (c[0] - a[0])) / l * 0.3]; return [1, 2].map((q) => { const p = P2[e + q]; return [p[0] + n[0], p[1] + n[1], p[2] - 0.01, p[3]]; }); };
  const list = cuts.map((i, k) => ({ pts: [...P2.slice(i, (cuts[k + 1] ?? P2.length - 1) + 1), ...lap(cuts[k + 1] ?? P2.length)], start: run[i], way: P2[Math.min(P2.length - 1, i + (k ? 2 : 0))][3] })), at = (w) => { const i = way.findIndex((v) => v >= w); return run[Math.min(P2.length - 1, i * n)]; };
  return { P: P2, run, list, from: cuts.map((i) => run[i]), at, long: run.at(-1) };
});
/** A smooth curve through rows of any width. */
function curve(p, n) { const o = []; for (let i = 0; i < p.length - 1; i++) for (let k = 0; k < n; k++) { const t = k / n, a = p[Math.max(0, i - 1)], b = p[i], c = p[i + 1], d = p[Math.min(p.length - 1, i + 2)], l1 = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1, m = (u, v, w, L) => ((w - u) / Math.max(L, 1e-6)) * l1, La = Math.hypot(c[0] - a[0], c[1] - a[1]), Lb = Math.hypot(d[0] - b[0], d[1] - b[1]), h = [2 * t ** 3 - 3 * t * t + 1, t ** 3 - 2 * t * t + t, 3 * t * t - 2 * t ** 3, t ** 3 - t * t]; o.push(b.map((v, j) => (j < 2 ? h[0] * v + h[1] * m(a[j], v, c[j], La) + h[2] * c[j] + h[3] * m(v, c[j], d[j], Lb) : lerp(v, c[j], t)))); } o.push(p.at(-1)); return o; }

export default {
  thumb: 0, strip: [1, 3, 4, 6],
  ask: "How can a rope hold a boat when there is no knot in it?",
  opening: { yaw: 0, tilt: 26, tie: 3, pull: 1, show: 0, off: 0, boat: 0 },
  frame: [-170, -150, 340, 300], tall: [-105, -150, 210, 380],
  title: { set: { boat: 1 }, frame: [-98, -118, 340, 340], tall: [-84, -112, 234, 372], room: [0.42, 0.06, 1, 0.98], tallRoom: [0, 0.24, 1, 1], at: "tl" },
  beats: [
    { say: "Pass the rope once around the pole. On its own, this turn slips.", at: "l", set: { tie: 1, pull: 0 }, frame: [-120, -110, 270, 220], tall: [-92, -130, 184, 340] },
    { say: "Cross over the first turn and go around again, a little higher.", at: "l", set: { tie: 1.8, pull: 0 } },
    { say: "Then tuck the end under the strand that crosses. That is a clove hitch.", at: "l", set: { pull: 0 }, frame: [-100, -75, 210, 170], tall: [-84, -100, 168, 280] },
    { say: "Now the boat pulls, and red shows how hard. Follow it around the back. The pull fades, because the wood grips the rope all the way.", at: "r", set: { show: 1, tilt: 30, yaw: 180 }, frame: [-110, -80, 260, 230], tall: [-92, -110, 184, 330] },
    { say: "At the end there is hardly any pull left. The strand that crosses pins it to the wood, and that is enough.", at: "l", set: { show: 1 }, frame: [-74, -46, 150, 96], tall: [-46, -56, 104, 130] },
    { say: "Slide the rope up off the pole and there is no knot.", size: "l", at: "l", set: { off: 1, pull: 0, tilt: 52 }, frame: [-150, -170, 300, 260], tall: [-140, -190, 280, 420] },
    { say: "Pull it now and both loops run out straight. What held the boat was the grip of the wood on two turns of rope.", at: "l", set: { off: 1, pull: 1, tilt: 52 }, frame: [-150, -110, 260, 200], tall: [-140, -130, 250, 380] },
  ],
  play: { say: "Drop the loops back over the pole, then try to pull them loose.", at: "l", set: { off: 1, pull: 0, show: 1, tilt: 52 }, frame: [-160, -170, 330, 280], tall: [-140, -190, 280, 440] },
  handles: [
    { key: "off", min: 0, max: 1, label: "Lift the loops off the pole", from: 8, value: (s) => (s.off > 0.55 ? "The loops are off the pole" : s.off > 0.1 ? "The loops are sliding up the pole" : "Both loops sit on the pole"), at: (s) => { const V = pose(s), p = on(V.P, V.at(1.25)).p; return [p[0], p[1]]; } },
    { key: "pull", min: 0, max: 1, label: "Pull the rope", from: 8, value: (s) => (s.pull < 0.05 ? "Nothing pulls on the rope" : s.off > 0.55 ? "Nothing holds, and the loops run out of the rope" : `The hitch holds, and only ${Math.round(100 * Math.exp(-GRIP * TAU * 2))}% of the pull reaches the loose end`), at: (s, env) => { const V = pose(s), x = (env?.tall ? 92 : 112) + (env?.tall ? 30 : 48) * s.pull, i = V.P.findIndex((p) => p[0] < x); return [x, V.P[Math.max(0, i)][1]]; } },
  ],
  draw(g, s, env) {
    const { look } = env, V = pose(s), t = clamp(s.tie, 0, 3), to = t >= 2.999 ? V.long : t <= 2 ? V.at(Math.max(0.001, t)) : lerp(V.at(2), V.long, t - 2), h = on(V.P, to), list = V.list;
    list.forEach((y, i) => { const T = Math.exp(-GRIP * TAU * clamp(y.way, 0, 2)); y.color = mix(look.yarn, look.madder, step(s.show * s.pull * V.grip * T, 200)); });
    water(g, look, s);
    const seen = V.P.slice(0, Math.max(2, V.run.findIndex((r) => r > to) + 1 || V.P.length));
    if (V.fall > 0) for (const [w, al] of [[2.7, 0.09], [1.9, 0.14]]) g.line(seen.map((p) => [p[0] + 4, p[1] + 6]), { stroke: look.shadow, thick: R * w, alpha: al * V.fall });
    const paint = () => { const rim = pole(g, look, s.yaw, s.tilt); if (V.held) g.with({ clip: rim }, () => { const l = [[]]; for (const p of seen) p[2] > -4 ? l.at(-1).push([p[0] + 1.5, p[1] + 4]) : l.at(-1).length && l.push([]); for (const [w, al] of [[2.7, 0.12], [2.1, 0.2]]) g.line(l.filter((q) => q.length > 1), { stroke: look.shadow, thick: R * w, alpha: al * V.cling }); }); };
    yarns(g, look, list, { to: V.from.map((v) => to - v), between: [{ z: V.held ? 0 : -99, draw: paint }, { z: 99, draw: () => whip(g, look, h, look.yarn) }] });
    if (s.boat > 0.002) prow(g, look, [(env.tall ? 97 : 140) + 640 * (1 - smooth(s.boat)), 6]); // the boat lies ready on the first screen, then drifts off to the end of its rope
  },
  notes: {
    answer: "The pole does most of the work. Each turn of rope presses on the wood, and the grip eats the pull, so after two turns hardly any is left. The strand that crosses over then pins the end against the pole. Take the pole away and nothing holds, because the rope was never knotted to itself.",
    meet: [["Rigging on old ships", "Sailors climbed the masts on rope rungs called ratlines. Clove hitches held the rungs in place, from the early 1500s at the latest."], ["Climbing", "Climbers clip one to a metal ring. They can make their rope longer or shorter without untying it."], ["Camps", "Scouts start and finish with one when they tie poles together to build a table or a tower."]],
    number: ["15%", "About how much of the pull is left after one full turn, if the rope grips with three tenths of the force that presses it to the wood. After two turns it is about 2%."],
    wrong: ["Once it is tied, you can walk away.", "A hard pull can make it slip, most of all in slippery rope. It can also work loose when the pull comes and goes, when the pole turns, or on a square post. To tie up a boat, add another hitch or two."],
    about: { name: "Clove hitch", wiki: "https://en.wikipedia.org/wiki/Clove_hitch" }, see: ["mechanics/capstan", "textiles/bowline", "textiles/reef-knot"],
  },
};
/** Everything the drawing and the grips share. off lifts the loops clear of the pole first, then slides them apart. A pull only undoes them once they are off.
 *  held: the backs of the loops still pass behind the pole or its ball. It ends at the height where, seen from this tilt, they show above the ball. */
function pose(s) {
  const up = smooth(phase(s.off, 0, 0.55)), apart = step(smooth(phase(s.off, 0.5, 1)), 200), lift = step(RISE * up, 4), t = rad(s.tilt), clear = Math.min(RISE - 4, 115 + 23 / Math.cos(t) - RING * Math.tan(t)), held = lift > clear ? 0 : 1, slack = step(Math.max(1 - s.pull, up), 60), free = step(s.pull * phase(s.off, 0.55, 0.9), 200);
  return Object.assign(view(slack, apart, free, lift, step(s.yaw, 2), step(s.tilt, 4), held), { held, lift, apart, grip: 1 - phase(lift, 3, 45), cling: 1 - phase(lift, 10, 70), fall: held ? 0 : smooth(clamp((lift - clear) / (RISE - clear))) });
}
/** The end of the rope, bound with thread. */
function whip(g, look, { p, dir }, color) {
  const n = [-dir[1], dir[0]], at = (u, v) => [p[0] + dir[0] * u + n[0] * v, p[1] + dir[1] * u + n[1] * v], w = R * 1.04;
  g.poly([at(1, -w * 0.9), at(3.4, -w * 0.72), at(4, 0), at(3.4, w * 0.72), at(1, w * 0.9)], { fill: shade(color, 0.12), stroke: look.edge, width: 1.1 });
  g.poly([at(-9, -w), at(1.5, -w), at(1.5, w), at(-9, w)], { fill: g.linear(at(0, -w), at(0, w), n[0] * -0.5 + n[1] * -0.87 > 0 ? [[0, dusk(look, look.wool, 0.5)], [0.7, look.wool], [1, look.wool]] : [[0, look.wool], [0.3, look.wool], [1, dusk(look, look.wool, 0.5)]]), stroke: look.edge, width: 1.1 });
  g.line(range(5, (i) => [at(-7.4 + i * 1.8, -w), at(-7 + i * 1.8, w)]), { stroke: dusk(look, look.wool, 0.9), width: 0.8, alpha: 0.8 });
}
/** The pole: a cylinder with a rounded shoulder and a ball on top, painted in a spiral like the poles of Venice. */
const FOOT = -190, shape = [...range(16, (i) => [lerp(FOOT, TOP - 14, i / 15), P]), ...range(32, (i) => { const a = ((i + 1) / 32) * Math.PI * 0.43; return [TOP - 14 + 34 * Math.sin(a), 12 + (P - 12) * Math.cos(a) ** 0.8]; })], BANDS = 3;
function pole(g, look, yaw, tilt) {
  const ct = Math.cos(rad(tilt)), st = Math.sin(rad(tilt)), at = (y, r, a) => [r * Math.sin(a), -y * ct + r * Math.cos(a) * st], pale = look.wool, dark = look.ochre;
  const slope = (i) => { const a = shape[Math.max(0, i - 1)], b = shape[Math.min(shape.length - 1, i + 1)]; return Math.atan2(a[1] - b[1], b[0] - a[0]); }; // how far the surface leans in
  const seen = shape.map(([y, r], i) => { const e = slope(i), k = (Math.sin(e) * st) / Math.max(1e-6, Math.cos(e) * ct); return [y, r, k >= 1 ? Math.PI : Math.acos(clamp(-k, -1, 1))]; }), foot = range(17, (i) => at(FOOT, P, Math.PI / 2 - (i / 16) * Math.PI)), rim = [...foot, ...seen.map(([y, r, m]) => at(y, r, -m)), ...seen.map(([y, r, m]) => at(y, r, m)).reverse()];
  const crown = seen.findIndex((q) => q[2] >= Math.PI), ring = (y, r) => range(48, (i) => at(y, r, (i / 48) * TAU)), side = crown < 0 ? rim : [...foot, ...seen.slice(0, crown).map(([y, r, m]) => at(y, r, -m)), ...seen.slice(0, crown).map(([y, r, m]) => at(y, r, m)).reverse()], tops = seen.slice(crown < 0 ? seen.length - 1 : crown).map(([y, r]) => ring(y, r));
  const light = g.linear([-P, 0], [P, 0], [[0, look.shadow + "55"], [0.16, look.shadow + "00"], [0.5, look.shadow + "12"], [0.8, look.shadow + "66"], [1, look.shadow + "9c"]]);
  g.poly(side, { stroke: look.edge, width: 3 }); for (const t of tops) g.poly(t, { stroke: look.edge, width: 3 });
  g.poly(side, { fill: pale }); for (const t of tops) g.poly(t, { fill: pale });
  const quads = []; for (let b = 0; b < BANDS; b++) for (let i = 0; i < seen.length - 1; i++) {
    const [y0, r0, m0] = seen[i], [y1, r1, m1] = seen[i + 1], n = i < 15 ? 8 : 2; for (let j = 0; j < n; j++) {
      const f = [j / n, (j + 1) / n].map((u) => [lerp(y0, y1, u), lerp(r0, r1, u), lerp(m0, m1, u)]), left = f.map(([y]) => (b / BANDS) * TAU + rad(yaw) + y * 0.024), w = Math.PI / BANDS;
      for (const o of [-2, -1, 0, 1, 2]) { const e = f.map(([, , m], q) => [clamp(left[q] - Math.PI + (o * TAU) % (TAU * 3), -m, m), clamp(left[q] - Math.PI + w + (o * TAU) % (TAU * 3), -m, m)]); if (e[0][1] - e[0][0] < 1e-4 && e[1][1] - e[1][0] < 1e-4) continue; quads.push([...range(5, (q) => at(f[0][0], f[0][1], lerp(e[0][0], e[0][1], q / 4))), ...range(5, (q) => at(f[1][0], f[1][1], lerp(e[1][1], e[1][0], q / 4)))]); }
    }
  }
  g.poly(quads, { fill: dark }); const area = (q) => q.reduce((sum, a, i) => { const b = q[(i + 1) % q.length]; return sum + a[0] * b[1] - b[0] * a[1]; }, 0), same = (q) => (area(q) < 0 ? [...q].reverse() : q);
  g.poly([side, ...tops.slice(0, 1)].map(same), { fill: light }); // in one piece, so the shade lies on the shoulder only once
  const [y, r] = seen.at(-1), c = [0, -(y + 15) * ct]; g.ellipse([0, -y * ct], r + 1, (r + 1) * st, { fill: dusk(look, look.ochre, 0.7), stroke: look.edge, width: 1.3 });
  g.circle(c, 17, { fill: g.radial([c[0] - 6, c[1] - 7], 25, [[0, shade(look.ochre, 0.6)], [0.3, look.ochre], [1, dusk(look, look.wood, 0.7)]]), stroke: look.edge, width: 1.5 });
  return rim;
}
/** Still water around the foot of the pole, with the pole's own reflection broken up in it. */
function water(g, look, s) {
  const st = Math.sin(rad(s.tilt)), y = -FOOT * Math.cos(rad(s.tilt)), v = g.env.view; if (y > v[3] + 10) return;
  range(3, (i) => g.ellipse([0, y], 60 + i * i * 6 + i * 14, (60 + i * i * 6 + i * 14) * st, { stroke: dusk(look, look.ground, 0.3), width: 1.8 - i * 0.2, alpha: 0.75 - i * 0.16 }));
  range(9, (i) => { const c = y + P * st + 7 + i * (4 + 26 * st) * 0.7, w = P * (0.96 - i * 0.075), d = (i % 3 - 1) * 5; g.poly([...range(13, (k) => [d - w + (w * k) / 6, c - 2.6 * Math.sin((k / 12) * Math.PI)]), ...range(13, (k) => [d + w - (w * k) / 6, c + 2.6 * Math.sin((k / 12) * Math.PI)])], { fill: i % 2 ? look.ochre : look.wool, alpha: 0.5 - i * 0.05 }); });
}
