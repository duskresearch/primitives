import { TAU, clamp, dist, lerp, mod, phase, rad, range, smooth } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { airplane, blade, even, flow, liftAt, pose, push, round, sheet, skin, stream } from "./parts.mjs";

// A propeller 2 m across, 160 units to a meter. It turns 40 times a second and moves 1.375 m ahead in each turn (198 km/h).
const R0 = 19, R = 160, C = 34, PITCH = 300, STEP = 220, RPS = 40, LAYER = 4.3;
const WOOD = blade({ wood: "", dope: "" }, { r0: R0, r: R, c: C, pitch: PITCH }), uOf = (r) => (r - R0) / (R - R0);
const lean = (r) => Math.atan2(PITCH, TAU * r), path = (r) => Math.atan2(STEP, TAU * r); // how the wood leans at radius r, and how the air comes at it
const speed = (r) => (Math.hypot(TAU * r, STEP) / 160) * RPS * 3.6; // km/h through the air
const turnBy = (p, a) => { const c = Math.cos(rad(a)), s = Math.sin(rad(a)); return [p[0], p[2] * s + p[1] * c, p[2] * c - p[1] * s]; };

function now(s, env) {
  const k = env.hands ? env.since.turn ?? Infinity : Infinity, q = k < 1e6 ? smooth(clamp(k / 3)) : null, go = phase(1 - s.off, 0.42, 1);
  return { spin: 360 * (s.spin * go + (q ?? 0)) + s.run * mod(env.t * 420, 360), T: s.T * go };
}

export default {
  ask: "How does a spinning propeller move an airplane forward?",
  live: true, still: 0.62,
  opening: { yaw: 34, pitch: 38, spin: 0, cut: 112, gap: 0, off: 0, air: 0, force: 0, T: 0, away: 0, inner: 0, step: 0, loaf: 0, plane: 0, run: 0, probe: 0 },
  frame: [-190, -225, 440, 370], tall: [-150, -230, 330, 360],
  title: { set: { yaw: 64, pitch: 12, spin: 0.135 }, frame: [-158, -98, 236, 176], tall: [-96, -128, 192, 236], at: "bl", room: [0, 0, 1, 1] },
  beats: [
    { say: "Saw through a wooden propeller blade, and the cut end has the shape of a wing: rounded in front, thin at the back, and curved along one side.", at: "l", set: { yaw: 26, pitch: 55, gap: 34 }, frame: [-40, -118, 86, 72], tall: [-44, -128, 88, 108] },
    { say: "Look straight down on that cut end as it slices through the air. It bends the air backward, the way a wing bends it down. The air pushes back, and most of that push points forward.", at: "r", set: { yaw: 0, pitch: 90, gap: 34, off: 1, air: 1, force: 1 }, frame: [-47, -28, 78, 62], tall: [-41, -44, 74, 88] },
    { say: "The tip cuts a long corkscrew through the air.", size: "l", at: "bl", set: { yaw: 30, pitch: 20, air: 2, spin: 3.25, T: 3.25 }, frame: [-150, -262, 640, 400], tall: [-104, -232, 330, 410] },
    { say: "Each turn carries the whole blade 1.4 meters ahead. The tip goes around a big circle in that time, the wood near the hub around a small one. So the tip moves more to the side, and the wood near the hub more to the front.", at: "l", set: { yaw: 15, pitch: 9, spin: 3.25, T: 3.25, inner: 1, step: 1, air: 2 }, frame: [-60, -190, 330, 398], tall: [-60, -196, 330, 400] },
    { say: "Every slice leans along its own path, to meet the air edge first. That is why the blade is twisted. Near the hub its front edge points mostly ahead, and at the tip almost sideways.", at: "l", set: { yaw: 32, pitch: 57, spin: 4, away: 4, loaf: 1, air: 2 }, frame: [-88, -176, 158, 164], tall: [-88, -176, 156, 180] },
    { say: "At takeoff the two blades throw about 160 kilograms of air backward every second. The air pushes back as hard, and that push carries the airplane along.", at: "bl", set: { yaw: 30, pitch: 15, spin: 4, plane: 1, run: 1, air: 2 }, frame: [-430, -290, 1040, 560], tall: [-250, -330, 520, 600] },
  ],
  play: { say: "Slide the cut out into the yellow tip. That slice moves three times as fast as one beside the hub, and its front edge points almost sideways.", at: "l", set: { yaw: 34, pitch: 40, spin: 7, T: 3, cut: 124, gap: 12, probe: 1, air: 2, plane: 0, run: 0, force: 0, inner: 0, step: 0, loaf: 0, off: 0, away: 0 }, frame: [-84, -170, 250, 300], tall: [-92, -186, 214, 316] },
  handles: [{ key: "cut", min: 38, max: 150, label: "Where the blade is cut, from hub to tip", from: 7, keeps: true, value: (s) => `The cut slices through the air at ${Math.round(speed(s.cut) / 10) * 10} kilometers an hour, leaning ${Math.round((lean(s.cut) * 360) / TAU)} degrees`, at: (s, env) => space({ look: env.look }, { yaw: s.yaw, pitch: s.pitch }).p(turnBy([0, 0, s.cut + s.gap / 2], now(s, env).spin)) }],
  buttons: [{ name: "turn", label: "Turn it once", from: 7, lasts: 3, says: "The propeller turns once, and its tip cuts one loop of the corkscrew" }],
  draw(g, s, env) {
    const { look, t } = env, w = space(g, { yaw: s.yaw, pitch: s.pitch }), Q = pose(w), { spin, T } = now(s, env), loaf = phase(s.loaf, 0.62, 1);
    const slip = s.plane > 0 ? wash(w, s.plane, 1) : null, low = s.plane > 0 ? wash(w, s.plane, -1) : null, blow = { t, speed: 330, gap: 150, long: 58, weight: 1.25 };
    if (s.plane > 0) { stream(g, look, low[1], { ...blow, hot: -1 }); const q = space(g, { yaw: s.yaw, pitch: s.pitch }); airplane(q, look, { at: [346 + 2300 * (1 - s.plane), 0, 0], scale: 3.2, gear: false, only: (n) => !["hub", "blade", "disc"].includes(n) }); q.done(); stream(g, look, slip[1], blow); }
    // the paths through the air
    const paths = []; if (T > 0.004) { paths.push({ r0: lerp(R - 13, s.cut - 7, s.probe), r1: lerp(R, s.cut + 6, s.probe), T, color: look.stream, a: 1 }); if (s.inner > 0.004) paths.push({ r0: 40, r1: 53, T: T * s.inner, color: look.cream, a: 1 }); }
    trails(g, look, w, paths, spin, s.away);
    if (s.step > 0) { const a = w.p([0, 0, -174]), b = w.p([STEP, 0, -174]); g.with({ alpha: s.step }, () => { for (const x of [0, STEP]) g.line([w.p([x, 0, -146]), w.p([x, 0, -182])], { stroke: look.ink, width: 1, dash: [3, 3] }); g.dim(a, b, "One turn, 1.4 m", { size: 15, off: 0, above: true }); }); }
    // blade A can be cut. Blade B is whole
    // (on its way back it is in place again before the propeller starts to turn)
    const parts = [], cutU = uOf(s.cut), gone = s.air > 1 ? phase(s.off, 0.58, 1) : s.off, k = gone ** 3;
    if (loaf > 0) { const n = 8; for (let i = 0; i < n; i++) parts.push({ i, u0: lerp(0.02, 1, i / n), u1: lerp(0.02, 1, (i + 1) / n), out: loaf * i * 13 }); }
    else if (s.gap > 0.01) { parts.push({ u0: 0, u1: cutU, out: 0 }); if (s.off < 0.995) parts.push({ u0: cutU, u1: 1, out: s.gap, shift: [-420 * k, 330 * k, 150 * phase(gone, 0, 0.5)] }); } else parts.push({ u0: 0, u1: 1, out: 0 });
    const toward = (a) => Math.cos(rad(a)) * w.eye[2] + Math.sin(rad(a)) * w.eye[1], A = () => { (toward(spin) >= 0 ? parts : [...parts].reverse()).forEach((p, i) => { piece(g, look, w, Q, spin, p, 1 - 0.4 * s.run); if (loaf > 0 && toward(spin) >= 0) meets(g, look, w, spin, p, phase(loaf, 0.45 + 0.035 * p.i, 0.75 + 0.035 * p.i)); }); }, B = () => piece(g, look, w, Q, spin + 180, { u0: 0, u1: 1, out: 0 }, 1 - 0.4 * s.run);
    if (s.run > 0) { const ring = (r) => range(91, (i) => w.p([0, r * Math.sin((i / 90) * TAU), r * Math.cos((i / 90) * TAU)])); g.poly(ring(R), { fill: look.cream, alpha: 0.2 * s.run, stroke: look.edge, width: 0.8 }).line([ring(R - 4), ring(R - 15)], { stroke: look.dope, width: 2.4, alpha: 0.8 * s.run }); }
    const hub = () => skin(g, look, Q, { ...round([...range(37, (i) => { const a = (i / 36) * (Math.PI / 2); return [12 - 58 * Math.cos(a), 0.1 + 22.9 * Math.sin(a) ** 0.86]; }), [14.5, 22.6], [16, 20.5], [16.5, 0.1]], look.steel, { marks: [{ uv: range(81, (i) => [0.66, i / 80]), width: 1.1 }] }), vs: 112, steps: 60 });
    if (toward(spin) >= 0) { B(); hub(); A(); } else { A(); hub(); B(); }
    if (s.air > 0.001 && s.air < 1.499) section(g, look, w, s, t);
    if (s.plane > 0) { stream(g, look, low[0], { ...blow, hot: -1 }); stream(g, look, slip[0], blow); const a = w.p([-60, 0, 0]), b = w.p([-60 - 200 * phase(s.plane, 0.6, 1), 0, 0]); push(g, look, a, [b[0] - a[0], b[1] - a[1]], { thick: 30 }); }
    if (s.probe > 0.5) { const q = w.p(turnBy([0, 0, s.cut + s.gap / 2], spin)); g.label(`${Math.round(speed(s.cut) / 10) * 10} km/h`, [q[0] - 24, q[1] - 13], { anchor: "end", size: 19, serif: true, alpha: s.probe }); }
  },
  notes: {
    answer: "Each blade of a propeller is a wing that travels in a circle. As it slices through the air it bends the air backward, and the air pushes the blade forward, the same way air pushes up on a wing that bends it down. The blades hold on to the hub, so the whole airplane is pulled along.",
    meet: [["The Wright brothers", "In 1903 they found no useful theory of propellers to borrow. They worked out that a propeller is a wing going around, and carved their own from spruce."], ["Wind turbines", "The same twist, used the other way: the wind pushes the blades around. The tip of a large one moves at about 300 km/h."], ["Propellers that change gear", "On many airplanes the blades can turn at their roots in flight. They point more to the side for takeoff and more to the front for fast cruising, much like the gears on a bicycle."]],
    number: ["900 km/h", "How fast the tip of a 2-meter propeller moves at 2,400 turns a minute. The airplane behind it may be doing 200."],
    wrong: ["A propeller is a big fan with flat, tilted paddles.", "Each blade is a wing with a curved side and a thin back edge, and it twists from hub to tip because every part of it meets the air from a different direction."],
    about: { name: "Propeller", wiki: "https://en.wikipedia.org/wiki/Propeller_(aeronautics)" }, see: ["flight/airfoil", "flight/helicopter-rotor", "mechanics/screw", "motion/action-and-reaction"],
  },
};
/** Glue lines: the blade is carved from boards glued in layers, so each layer shows as a contour on the wood. Worked out once, for a blade pointing up. */
let GRAIN;
const grain = () => GRAIN ??= (() => {
  const nu = 72, nv = 60, out = [], P = range(nu + 1, (i) => range(nv + 1, (j) => WOOD.S((i / nu) * 0.87, j / nv)));
  for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
    const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], X = q.map(([a, b]) => P[a][b]), lo = Math.min(...X.map((p) => p[0])), hi = Math.max(...X.map((p) => p[0]));
    const a = X[2].map((v, m) => v - X[0][m]), b = X[3].map((v, m) => v - X[1][m]), n = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], mid = range(3, (m) => P[i].reduce((v, p) => v + p[m], 0) / (nv + 1)), sg = n[0] * (X[0][0] - mid[0]) + n[1] * (X[0][1] - mid[1]) >= 0 ? 1 : -1;
    for (let k = Math.ceil(lo / LAYER); k * LAYER < hi; k++) { const cuts = []; for (let e = 0; e < 4; e++) { const p = X[e], r = X[(e + 1) % 4], u = (k * LAYER - p[0]) / (r[0] - p[0]); if (u >= 0 && u < 1) cuts.push(p.map((v, m) => lerp(v, r[m], u))); } if (cuts.length === 2) out.push({ a: cuts[0], b: cuts[1], n: n.map((v) => v * sg), u: (i + 0.5) / nu * 0.87 }); }
  }
  return out;
})();
/** Part of a blade, from u0 to u1, moved out along the blade and by shift, with its cut end showing. */
function piece(g, look, w, Q, spin, { u0, u1, out, shift = [0, 0, 0] }, alpha) {
  const move = (p) => { const q = turnBy([p[0], p[1], p[2] + out], spin); return [q[0] + shift[0], q[1] + shift[1], q[2] + shift[2]]; }, S = (u, v) => move(WOOD.S(u, v)), cut = u1 < 0.999, up = turnBy([0, 0, 1], spin), shows = up[0] * w.eye[0] + up[1] * w.eye[1] + up[2] * w.eye[2];
  const near = move([0, 0, lerp(R0, R, (u0 + u1) / 2)]), at = w.p(near), v = g.env.view, far = (R * (u1 - u0)) / 2 + 60; if (at[0] < v[0] - far || at[0] > v[2] + far || at[1] < v[1] - far || at[1] > v[3] + far) return;
  const us = [...range(45, (i) => i / 44), ...range(9, (i) => 0.86 + i * 0.017), 0.8699, 0.8701].filter((u) => u > u0 && u < u1);
  skin(g, look, Q, { S, us: [u0, ...us, u1].sort((a, b) => a - b), vs: 36, gloss: 0.45, alpha, width: 1.3, color: (u) => (u > 0.87 ? look.dope : look.wood) });
  const e = turnBy(w.eye, -spin), lines = grain().filter((q) => q.u > u0 && q.u < u1 && q.n[0] * e[0] + q.n[1] * e[1] + q.n[2] * e[2] > 0).map((q) => [w.p(move(q.a)), w.p(move(q.b))]);
  if (lines.length) g.line(lines, { stroke: shade(look.wood, -0.45), width: 0.9, alpha: 0.75 * alpha, cap: "round" });
  if (cut && shows > 0) {
    const rim = range(61, (i) => w.p(S(u1, i / 60))), z = lerp(R0, R, u1), tip = u1 > 0.88; g.poly(rim, { fill: shade(look.wood, 0.4) });
    g.with({ clip: rim }, () => { for (let k = -8; k < 8; k++) { const q = [[k, -40], [k + 1, -40], [k + 1, 40], [k, 40]].map(([a, b]) => w.p(move([a * LAYER, b, z]))); if (k % 2) g.poly(q, { fill: shade(look.wood, 0.2) }); g.line([q[0], q[3]], { stroke: shade(look.wood, -0.35), width: 1 }); } });
    g.poly(rim, { stroke: look.edge, width: 1.5 });
    if (tip) g.poly(rim, { stroke: look.edge, width: 1.5 });
  }
}
/** The air as it comes at one slice, along that slice's own path. The arrow is as long as that air is fast. */
function meets(g, look, w, spin, { u0, u1, out }, k) {
  if (u1 > 0.999) u1 = 0.97; const r = lerp(R0, R, u1), a = path(lerp(R0, R, (u0 + u1) / 2)), at = (d) => w.p(turnBy([-Math.sin(a) * d, Math.cos(a) * d, r + out], spin)), tail = 17 + 0.055 * speed(lerp(R0, R, (u0 + u1) / 2)), head = lerp(tail, 17, k);
  if (tail - head > 1) g.arrow(at(tail), at(head), { stroke: look.stream, thick: Math.min(3, (tail - head) * 0.25) });
}
/** Corkscrew ribbons left in the air by parts of the blade, painted from the back to the front. */
function trails(g, look, w, list, spin, away) {
  // 60 pieces to a turn. Their joints and the marks on them stay where they are in the air while the blade moves on
  const quads = [], laid = spin / 6, part = laid - Math.floor(laid + 1e-6); for (const p of list) {
    const end = p.T * 60, cuts = [0], at = (q, r) => turnBy([(q / 60 + away) * STEP, 0, r], spin - 6 * q); for (let q = part > 0.02 ? part : part + 1; q < end - 0.02; q++) cuts.push(q); cuts.push(end);
    for (let i = 0; i < cuts.length - 1; i++) {
      const a = at(cuts[i], p.r0), b = at(cuts[i], p.r1), c = at(cuts[i + 1], p.r1), d = at(cuts[i + 1], p.r0), u = c.map((v, m) => v - a[m]), v = d.map((x, m) => x - b[m]); let N = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]; const l = Math.hypot(...N) || 1; if (N[0] * w.eye[0] + N[1] * w.eye[1] + N[2] * w.eye[2] < 0) N = N.map((x) => -x);
      const mid = [w.p(a.map((x, m) => (x + b[m]) / 2)), w.p(c.map((x, m) => (x + d[m]) / 2))], thin = Math.abs((w.p(b)[0] - w.p(a)[0]) * (mid[1][1] - mid[0][1]) - (w.p(b)[1] - w.p(a)[1]) * (mid[1][0] - mid[0][0])) / (dist(mid[0], mid[1]) || 1);
      quads.push({ mid, z: w.depth(a) + w.depth(c), q: [a, b, c, d].map(w.p), slim: thin < 5 * g.px, c: w.tone(N.map((x) => x / l), p.color, 0.1), a: p.a, m: mod(Math.floor(laid - cuts[i] - 1e-4), 4) === 1 && thin > 5.5 && mid, ink: p.color });
    }
  }
  quads.sort((a, b) => b.z - a.z).forEach(({ q, c, a, m, ink, mid, slim }) => { if (slim) g.line(mid, { stroke: look.edge, width: 4.4, alpha: a, cap: "round" }).line(mid, { stroke: c, width: 2.4, alpha: a, cap: "round" }); g.poly(q, { fill: c, stroke: c, width: 0.8, alpha: a }).line([[q[0], q[3]], [q[1], q[2]]], { stroke: look.edge, width: 1.2, alpha: a, cap: "round" }); if (m) g.line(m, { stroke: ink === look.stream ? look.cream : look.haze, thick: 2, alpha: a }); });
}
/** The air past the cut end, seen from beyond the tip. The blade moves up the page and the airplane to the left, so the air comes down it and to the right. */
let CUT;
function section(g, look, w, s, t) {
  const r = 112, a = path(r), d = [Math.sin(a), Math.cos(a)], n = [-Math.cos(a), Math.sin(a)], u = uOf(r), rim = range(61, (i) => WOOD.S(u, i / 60)), chord = dist(WOOD.S(u, 0), WOOD.S(u, 0.5)), tilt = ((lean(r) - a) * 360) / TAU;
  const P = ([x, y]) => w.p([x * d[0] - y * n[0], -(x * d[1] - y * n[1]), r]);
  CUT ??= even(flow({ at: [0.002 * chord, 0], chord, alpha: tilt, thick: 0.148, camber: 0.045 }).bands({ x0: -5 * chord, x1: 6 * chord, w: 3.9 }), 260);
  // it comes in and leaves like six strokes of a brush, one a little after the other
  const [, y0, , y1] = g.env.view, h = y1 - y0, low = s.air < 1 ? lerp(y0 - 40, y1 + h * 0.35, phase(s.air, 0.45, 1)) : 1e6, top = s.air > 1 ? lerp(y0 - 4, y1 + h * 0.35, phase(s.air, 1, 1.5)) : -1e6;
  const piece = CUT.map((q, j) => { const c = q.c.map(P), n = c.length - 1, late = [0.16, 0.05, 0, 0.11, 0.03, 0.2][j] * h, i0 = Math.min(n - 1, c.filter((p) => p[1] < top - late).length), i1 = Math.max(i0 + 1, c.filter((p) => p[1] < low - late).length - 1), of = (L) => L.slice(i0, i1 + 1); return { a: of(q.a).map(P), b: of(q.b).map(P), c: of(c), T: of(q.T) }; });
  if (low > y0) stream(g, look, piece, { t, speed: 34, gap: 27, long: 11, weight: 0.42 });
  // the cut end again, over the air
  if (s.air > 0.4 && s.off > 0.9) { const q = rim.map((p) => w.p(p)); g.poly(q, { fill: shade(look.wood, 0.4) }); g.with({ clip: q }, () => { for (let k = -8; k < 8; k++) { const c = [[k, -40], [k + 1, -40], [k + 1, 40], [k, 40]].map(([m, b]) => w.p([m * LAYER, b, r])); if (k % 2) g.poly(c, { fill: shade(look.wood, 0.2) }); g.line([c[0], c[3]], { stroke: shade(look.wood, -0.35), width: 1 }); } }); g.poly(q, { stroke: look.edge, width: 1.6 }); }
  const cl = liftAt(tilt, 0.045), k = 30 * cl * s.force * phase(s.air, 0.7, 1) * (1 - phase(s.air, 1, 1.3)), o = P([-1, -4.4]); push(g, look, o, [n[0] * k, n[1] * k], { thick: 5 });
}
/** The stream through the propeller at takeoff: from 30 m/s far ahead to 57 far behind, narrower as it speeds up. */
function wash(w, k, side) {
  const V = (x) => 30 + 26.8 * 0.5 * (1 + x / Math.hypot(x, R)), wide = (x) => Math.sqrt(V(0) / V(x)), xs = range(161, (i) => lerp(-1500, 2300, i / 160)), go = (z) => xs.map((x) => [x, z * wide(x)]), pc = sheet(go(158 * side), go(100 * side));
  const all = pc.map((q) => { const T = [0]; for (let i = 1; i < q.c.length; i++) T.push(T[i - 1] + (dist(q.c[i], q.c[i - 1]) * 30) / V(q.c[i][0])); return { ...q, T }; }), mid = Math.round((1500 / 3800) * 160), head = Math.round(lerp(0, 160, phase(k, 0.25, 1))), P = ([x, z]) => w.p([x, 0, z]);
  const some = (i, j) => (j - i < 2 ? [] : all.map((q) => ({ a: q.a.slice(i, j + 1).map(P), b: q.b.slice(i, j + 1).map(P), c: q.c.slice(i, j + 1).map(P), T: q.T.slice(i, j + 1) }))); return [some(0, Math.min(mid, head)), some(mid, head)];
}
