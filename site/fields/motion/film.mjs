// The Motion page: one glass marble, followed from the spring that starts it to the dish where it stops.
// 1 unit is 1 cm and the clock is real. The path is worked out below from gravity, bounces, a swinging ball and rolling friction.
// A light flashes 20 times a second, and every flash leaves a pale print, so the gap between two prints is the speed.
import { space } from "../../engine/solid.mjs";
import { TAU, add, clamp, lerp, part, range, smooth, unlerp } from "../../engine/math.mjs";
import { alpha, shade } from "../../engine/color.mjs";
import { FRONT, G, R, REST, beam, beamShape, cast, cradle, cradleBall, marble, print, rod, spring } from "./parts.mjs";

// ---- What it meets. x to the right, z up from the top track, y away from you.
const V = 100, START = -60, SQUEEZE = 5, DROP = 80, BOUNCE = 0.6, ROW = 176, CORD = 18, TURN = 22; // V: speed off the spring, cm/s
const TOP = { from: [-86, 0], to: [0, 0], thick: 6.4, seed: 4, scale: true, zero: 26, pins: [5, 81] }, LOW = { from: [TURN - 1, DROP], to: [214, DROP], thick: 5, seed: 12, pins: [30, 118, 188] };
const T0 = (Math.PI / 2) * (SQUEEZE / V), T1 = T0 + (-START - SQUEEZE) / V, T2 = T1 + Math.sqrt((2 * DROP) / G), TC = T1 + ROW / V;
const hops = (() => { const out = []; let t = T2, v = BOUNCE * Math.sqrt(2 * G * DROP); while (v > 5) { out.push([t, v]); t += (2 * v) / G; v *= BOUNCE; } return out; })();
// The hit passes on the marble's speed but not its spin. The spin rubs away on the wood (SPUN seconds) while it leans on the row,
// and the last marble, a pendulum, leaves with all the speed and comes back with it. q: its angle. u: how far the others are pushed over, in cm.
const RUB = 0.2 * G, SPUN = V / (2.5 * RUB);
const swing = (() => { const dt = 0.001, out = [[0, 0]]; let q = 0, w = V / CORD, u = 0, v = 0; do { w -= (G / CORD) * Math.sin(q) * dt; q += w * dt; v += (((out.length * dt < SPUN ? RUB : 0) - (3 * G * u) / CORD) / 4) * dt; u = Math.max(0, u + v * dt); out.push([q, u]); } while (CORD * Math.sin(q) > u); return out; })(), TH = TC + swing.length * 0.001, LEAN = swing.at(-1)[1];
/** [angle of the last marble, lean of the others]. After the second hit all four sway together and settle. */
const swung = (t) => { if (t <= TC) return [0, 0]; if (t < TH) return swing[Math.min(swing.length - 1, Math.round((t - TC) * 1000))]; const e = t - TH, u = LEAN * Math.cos(Math.sqrt(G / CORD) * e) * Math.exp(-0.8 * e); return [u / CORD, u]; };
// Struck back without any spin, it skids until it rolls. A solid ball then has 5/7 of its speed left
const HOME = (V * 5) / 7, SKID = (V - HOME) / RUB, SLID = V * SKID - (RUB * SKID * SKID) / 2, TF = TH + SKID + (ROW + LEAN - TURN - SLID) / HOME;
/** Along the lower track after the hit: [where, how far it has turned since it began] */
const after = (t) => {
  const k = clamp(t - TC, 0, SPUN), hit = (ROW - START) / R + (V / R) * (k - (k * k) / (2 * SPUN)); if (t < TH) return [ROW + swung(t)[1], hit];
  const e = t - TH, d = Math.min(e, SKID), roll = HOME * Math.max(0, e - SKID); return [ROW + LEAN - (V * d - (RUB * d * d) / 2) - roll, hit - (HOME * d * d) / (2 * SKID * R) - roll / R];
};

// ---- The bowl: its walls get steeper toward the middle, so that a marble at this speed can circle at any height. Measured from the back of its rim.
const RIM = 24, STEEP = (HOME * HOME) / G, SPOUT = 1.3, slope = (r) => STEEP / r, ball = (r) => R + STEEP * Math.log(r / RIM), DISH = { curve: 34, wide: 17, z: -46 };
const skin = (r, k = R) => { const a = Math.atan(slope(r)); return [r + k * Math.sin(a), ball(r) - k * Math.cos(a)]; }; // the wood under a marble circling at r, k from its center
const N3 = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); }, X3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
/** The whole path after the bowl begins, one entry every 4 thousandths of a second: where it is, how it is turned, and the point of wood it touches. */
const ROLL = (() => {
  const dt = 0.001, out = []; let r = RIM, vr = 0, a = Math.PI / 2, w = HOME / RIM, M = turnTo(after(TF)[1]), stage = 0, p = [0, 0, 0], v = [0, 0, 0], n = [0, 0, 1], last = 0;
  for (let i = 0; i < 60000; i++) {
    if (stage === 0) {
      const f = slope(r), ff = -STEEP / (r * r), sp = Math.hypot(vr * Math.sqrt(1 + f * f), r * w) || 1, drag = (0.009 * G * Math.sqrt(1 + f * f)) / sp;
      const ar = (r * w * w - G * f - f * ff * vr * vr) / (1 + f * f) - drag * vr, aw = (-2 * vr * w) / r - drag * w; vr += ar * dt; w += aw * dt; r += vr * dt; a += w * dt;
      p = [r * Math.cos(a), r * Math.sin(a) - RIM, ball(r)]; v = [vr * Math.cos(a) - r * w * Math.sin(a), vr * Math.sin(a) + r * w * Math.cos(a), f * vr]; n = N3([-f * Math.cos(a), -f * Math.sin(a), 1]);
      if (r < SPOUT) { stage = 1; last = i; }
    } else if (stage === 1) {
      v[2] -= G * dt; p = p.map((c, k) => c + v[k] * dt); const y = p[1] + RIM, q = Math.hypot(p[0], y);
      // still inside the spout, its wall keeps it in and slows its circling
      if (p[2] > ball(SPOUT) - 5 && q > SPOUT) { const e = [p[0] / q, y / q], o = v[0] * e[0] + v[1] * e[1]; p[0] = e[0] * SPOUT; p[1] = e[1] * SPOUT - RIM; v[0] -= e[0] * o; v[1] -= e[1] * o; const k = Math.max(0, 1 - (0.12 * Math.hypot(v[0], v[1]) * dt) / SPOUT); v[0] *= k; v[1] *= k; }
      n = [0, 0, 0]; const bowl = DISH.z + R + (q * q) / (2 * DISH.curve); if (p[2] < bowl) stage = 2;
    }
    if (stage === 2) {
      const y = p[1] + RIM, c = DISH.curve; n = N3([-p[0] / c, -y / c, 1]); const into = v[0] * n[0] + v[1] * n[1] + v[2] * n[2]; v = v.map((q, k) => q - n[k] * into); const sp = Math.hypot(...v), pull = [G * n[2] * n[0], G * n[2] * n[1], G * n[2] * n[2] - G], brake = 0.035 * G * dt;
      if (sp < brake * 1.5 && Math.hypot(...pull) * dt < brake) { out.push({ p: [...p], M, n: [...n], q: 2 }); break; }
      v = v.map((q, k) => q + (5 / 7) * pull[k] * dt - (q / (sp || 1)) * Math.min(sp, brake)); p = p.map((q, k) => q + v[k] * dt); p[2] = DISH.z + R + (p[0] ** 2 + (p[1] + RIM) ** 2) / (2 * c);
    }
    // it rolls without slipping: it turns about the line that lies across its path
    if (stage !== 1) { const ax = X3(n, v), s = Math.hypot(...ax); if (s > 1e-6) M = spun(M, ax.map((c) => c / s), (s / R) * dt); }
    if (i % 4 === 0) out.push({ p: [...p], M, n: [...n], q: stage });
  }
  return Object.assign(out, { out: last * dt });
})();
function spun(M, [x, y, z], a) { const c = Math.cos(a), s = Math.sin(a), k = 1 - c, Q = [[c + x * x * k, x * y * k - z * s, x * z * k + y * s], [y * x * k + z * s, c + y * y * k, y * z * k - x * s], [z * x * k - y * s, z * y * k + x * s, c + z * z * k]]; return Q.map((r) => [0, 1, 2].map((j) => r[0] * M[0][j] + r[1] * M[1][j] + r[2] * M[2][j])); }
/** Turning in the room (x right, y away, z up) after rolling, starting from how it lies in the picture. */
function turnTo(angle) { const F = view3(FRONT.pitch), back = [0, 1, 2].map((i) => [0, 1, 2].map((j) => F[0][i] * REST[0][j] + F[1][i] * REST[1][j] + F[2][i] * REST[2][j])); return spun(back, [0, 1, 0], angle); }
function view3(pitch) { const c = Math.cos((pitch * Math.PI) / 180), s = Math.sin((pitch * Math.PI) / 180); return [[1, 0, 0], [0, s, c], [0, -c, s]]; }
const seen = (M, pitch) => { const F = view3(pitch); return F.map((r) => [0, 1, 2].map((j) => r[0] * M[0][j] + r[1] * M[1][j] + r[2] * M[2][j])); };
const TEND = TF + (ROLL.length - 1) * 0.004, TOUT = TF + ROLL.out;

/** Where the marble is at time t: { at: page point, turn, deep (it is down in the bowl), q } */
function where(t, w, pitch) {
  if (t < TF) {
    const [x, a] = t < TC ? ((q) => [q, (q - START) / R])(t < T0 ? START + SQUEEZE * (1 - Math.cos((t * V) / SQUEEZE)) : (t - T1) * V) : after(t); let y = 0;
    if (t > T1) { y = t < T2 ? 0.5 * G * (t - T1) ** 2 : DROP; for (const [h, v] of hops) if (t >= h && t < h + (2 * v) / G) y = DROP - v * (t - h) + 0.5 * G * (t - h) ** 2; }
    return { at: [x, y - R], turn: seen(turnTo(a), FRONT.pitch), wall: true };
  }
  const e = ROLL[clamp(Math.round((t - TF) * 250), 0, ROLL.length - 1)];
  return { at: w.p(e.p), turn: seen(e.M, pitch), e };
}
// each stop falls on a flash, so the marble stands exactly where the next print would be
const STOPS = [0, ...[9, 18, 45, 51, 57, 153, 277].map((n) => T0 + n / 20), TEND + 0.7], PHONE = STOPS.map((t, i) => (i === 3 ? T0 + 35 / 20 : t)); // a phone is too narrow for all the bounces, so there it stops after the second
/** Scroll to seconds. Between two stops the clock runs so that the marble stays with the camera. */
function clock(d, STOPS) {
  const i = Math.min(STOPS.length - 2, Math.floor(d)), u = d - i, run = (...k) => { let j = 1; while (j < k.length - 1 && u > k[j][0]) j++; return lerp(k[j - 1][1], k[j][1], unlerp(k[j - 1][0], k[j][0], u)); };
  if (i === 5) { const c = smooth(u) * 0.5 + u * 0.5, e = 0.87, ce = smooth(e) * 0.5 + e * 0.5; return u < e ? lerp(STOPS[5], TF, c / ce) : lerp(TF, STOPS[6], (u - e) / (1 - e)); }
  if (i === 7) return run([0, STOPS[7]], [0.42, TOUT], [0.54, TOUT + 0.3], [0.94, TEND], [1, TEND + 0.7]);
  return lerp(STOPS[i], STOPS[i + 1], u);
}

export default {
  flow: true, live: true, still: 0.4, cover: 0, thumb: 0,
  ask: "Roll a marble across a table. Three laws decide everything it does next.",
  opening: { d: 0, keep: 1, harp: 0, pitch: 28 },
  frame: [-66, -20, 60, 34], tall: [-40, -22, 36, 50],
  title: { set: {}, frame: [-65.4, -4.6, 9.6, 5.6], tall: [-63.4, -5.6, 6.4, 7.4], room: [0.1, 0.1, 0.96, 0.66], at: "bl", on: "wood" },
  stops: [
    { stop: "Moving", say: "The spring gives one push, then lets go. A pale print marks every twentieth of a second. The gaps stay even, because a moving marble keeps its speed until something changes it.", go: 0, set: { d: 1 }, frame: [-70.5, -10, 72, 18], tall: [-37, -12, 38, 34], at: "tr", room: [0.034, 0.48, 0.966, 0.98] },
    { stop: "Falling", say: "Past the edge it keeps the same speed sideways. At the same time gravity pulls it down, faster with every flash.", go: 1, set: { d: 2, harp: 1 }, frame: [-26, -12, 82, 104], tall: [-14, -12, 66, 104], at: "l" },
    { say: "Every landing takes some of its speed, so every bounce is lower than the last. Sideways, hardly anything has slowed it.", set: { d: 3, keep: 1.75 }, frame: [1, -6, 192, 98], tall: [18, 6, 108, 132], at: "tr", room: [0.03, 0.06, 1, 1] },
    { stop: "Colliding", say: "The marble stops. Its motion runs along the row, and the one at the far end swings away with nearly all of it.", go: 2, set: { d: 4, keep: 0.6 }, frame: [150, 52, 60, 40], tall: [163, 46, 46, 82], at: "tl" },
    { say: "The last one swings back and returns the motion. The marble skids at first, then rolls home slower than it came.", set: { d: 5, keep: 0.6 }, frame: [152, 67.5, 33, 17], tall: [163, 62.5, 26, 40], at: "tl" },
    { stop: "Turning", say: "Left alone, it would go straight on. The wall of the bowl keeps pushing it toward the middle, so it goes around.", go: 3, set: { d: 6, keep: 3 }, frame: [-8, 71, 66, 56], tall: [-8, 68, 62, 64], at: "r" },
    { say: "Deeper in the bowl the circles are smaller. The marble is no faster, but it gets around sooner.", set: { d: 7, keep: 1, pitch: 74 }, frame: [-8, 77, 60, 56], tall: [-5, 77, 54, 58], at: "r", on: "wood" },
    { say: "The wood, the air and the dish have taken its motion, a little at a time. Now it is still, and it will stay still until something pushes it.", set: { d: 8, keep: 0.5, pitch: 34 }, frame: [14, 124.5, 16, 11], tall: [17.6, 122.8, 8, 11.6], at: "bl", flood: "sea" },
  ],
  draw(g, s, env) {
    const { look, view: [x0, y0, x1, y1], t: now } = env, t = clock(s.d, env.tall ? PHONE : STOPS), pitch = s.pitch + (env.tall ? 17 * smooth(part(s.d, 7.4, 8)) : 0), w = space(g, { yaw: 0, pitch, at: [TURN, DROP] }), hero = where(t, w, pitch), sees = (a, b, c, d) => x1 > a && x0 < c && y1 > b && y0 < d;
    // the prints: every flash in the last `keep` seconds. When you stop scrolling, a glint runs along them at the speed the marble had
    const k1 = Math.floor((t - T0) * 20 - 0.02), k0 = Math.max(-1, Math.ceil((Math.max(0, t - s.keep) - T0) * 20)), span = Math.max(0.3, (k1 - k0) / 20), head = (now % (span + 1.1)) - 0.1;
    const prints = range(Math.max(0, k1 - k0 + 1), (i) => { const u = T0 + (k0 + i) / 20; return { ...where(u, w, pitch), u, a: smooth(part(u, t - s.keep, t - s.keep * 0.45)) * 0.85 + 0.15, lit: Math.exp(-(((u - (t - span) - head) / 0.045) ** 2)) }; });
    const stamp = (list, o = {}) => { for (const q of list) print(g, look, q.at, { turn: q.turn, alpha: q.a, lit: q.lit * 0.9, ...o }); };
    // ---- the wall: shadows first, then the two tracks
    g.flood(look.ground);
    const disc = (c) => range(40, (i) => add(c, [R * Math.cos((i / 40) * TAU), R * Math.sin((i / 40) * TAU)]));
    cast(g, look, [beamShape(TOP), beamShape(LOW), ...(hero.wall ? [disc(hero.at)] : [])]);
    if (sees(-90, -14, 8, 14)) { beam(g, look, TOP); launcher(g, look, Math.min(t, T0)); }
    ground(g, look, w, env);
    if (sees(TURN - 4, 60, 222, 92)) beam(g, look, LOW);
    if (s.harp > 0) harp(g, look, t, s.harp);
    // ---- the bowl and the dish
    if (sees(-10, 74, 54, 220)) { const round = prints.filter((q) => q.e); dish(w, look); w.done(); landed(g, look, w, t, round, hero); bowl(g, look, pitch); if (t > TF) circling(g, look, w, pitch, t, round, hero); }
    // ---- the row of marbles, with ours arriving between its posts
    const flat = () => { stamp(prints.filter((q) => q.wall)); if (hero.wall) { g.shadow([hero.at[0], hero.at[1] + R], 2, 0.5, hero.at[1] > DROP - R - 0.5 || t < T1 ? 0.5 : 0); marble(g, look, hero); } };
    if (!sees(160, 50, 222, 92)) return flat();
    const [q, u] = swung(t), lean = Math.asin(u / CORD), row = { at: [ROW + 2 * R, DROP - R], L: CORD, swing: [lean, lean, lean, q], drop: R, deep: 5, stand: "posts" };
    for (const q of prints) if (q.u > TC && q.u < TH) print(g, look, cradleBall(row, 3, swung(q.u)[0]), { color: look.sea, alpha: q.a * 0.9, lit: q.lit });
    cradle(g, look, { ...row, draw: (i, at, a) => { g.shadow([at[0], DROP], 1.6, 0.4, 0.3 * (1 - clamp(a * 2))); marble(g, look, { at, color: look.sea, turn: TWIST[i](a) }); }, between: flat });
  },
};
const TWIST = [0.4, 2.1, 3.6, 5.2].map((k) => (a) => seen(spun(spun(turnTo(0), [0, 0, 1], k), [0, 1, 0], -a), FRONT.pitch));

/** The spring, its plunger and the block that holds it. It reaches SQUEEZE cm and stops. */
function launcher(g, look, t) {
  const push = SQUEEZE * (1 - Math.cos((t * V) / SQUEEZE)), face = START - R + push, w = space(g, { ...FRONT, at: [0, 0] }), z = R, block = START - 13.4;
  w.box({ at: [block - 2.2, 0, 0], size: [4.4, 5, 4.6], color: shade(look.wood, -0.24) }).cylinder({ at: [block, 0, z], axis: "x", r: 0.85, h: 0.35, color: look.brass, n: 40 });
  w.cylinder({ at: [block + 0.35, 0, z], axis: "x", r: 0.42, h: face - block - 1, color: look.steel, n: 30, gloss: 0.6 }).cylinder({ at: [block - 11 + push, 0, z], axis: "x", r: 0.42, h: 6.7, color: look.steel, n: 24, layer: -1 }).sphere({ at: [block - 11.4 + push, 0, z], r: 1.1, color: look.brass, layer: -1 });
  spring(w, look, { from: [block + 0.35, 0, z], to: [face - 0.75, 0, z], r: 1.18, turns: 10, wire: 0.17 });
  w.lathe({ at: [face - 0.78, 0, z], axis: "x", profile: [[1.3, 0], [1.46, 0.08], [1.46, 0.4], [1.3, 0.5], [0.9, 0.52], [0.85, 0.74], [0.02, 0.78]], color: look.brass, gloss: 0.6, n: 60, creases: [2, 4], layer: 1 });
  w.done();
}
/** Without gravity it would sail straight on. Threads tie each empty place to where gravity has taken it instead. */
function harp(g, look, t, a) {
  const end = 9, up = range(end, (i) => i).filter((i) => T1 + i / 20 <= t + 0.001 || i === 0);
  g.with({ alpha: a }, () => {
    g.line([[0, -R], [lerp(0, 40, clamp((t - T1) / 0.4)), -R]], { stroke: look.ink, width: 1, dash: [2, 5], alpha: 0.7 });
    for (const i of up.slice(1)) { const x = i * 5, y = 0.5 * G * (i / 20) ** 2; g.line([[x, -R], [x, y - R]], { stroke: look.cream, width: 1.6 }).circle([x, -R], R, { stroke: look.ink, width: 1, dash: [3, 4], alpha: 0.65 }); }
  });
}
const touch = (e) => e.p.map((v, j) => v - e.n[j] * R), TOUCH = ROLL.filter((e) => e.q === 0).map(touch), RS = range(26, (i) => RIM * (SPOUT / RIM) ** (i / 25)), FOOT = skin(SPOUT)[1] - 5;
/** Where the near side of the bowl curves down out of sight, for this tilt of the camera. */
const brink = (w, pitch) => range(31, (i) => { const a = Math.PI * (1.25 + i / 60), k = (-STEEP * Math.sin(a)) / Math.tan((pitch * Math.PI) / 180), q = skin(clamp(k, SPOUT, RIM)); return w.p([q[0] * Math.cos(a), q[0] * Math.sin(a) - RIM, q[1]]); });
/** A turned wooden bowl with a white inside and a brass spout. */
function bowl(g, look, pitch) {
  const wood = shade(look.wood, -0.06), at = [0, -RIM, 0], part = (o) => space(g, { yaw: 0, pitch, at: [TURN, DROP] }).lathe({ at, n: 120, ...o }).done(), w = space(g, { yaw: 0, pitch, at: [TURN, DROP] });
  const out = RS.filter((_, i) => i % 2 === 0).map((r) => skin(r, R + 1.5)).filter((q) => q[0] < 25.6 && q[0] > 4.4).reverse(), mouth = range(144, (i) => { const a = (i / 144) * TAU; return w.p([24.75 * Math.cos(a), 24.75 * Math.sin(a) - RIM, 0.14]); });
  if (pitch < 48) part({ n: 72, profile: [[3.1, FOOT + 0.2], [4.6, FOOT], [5, FOOT + 0.4], [5, FOOT + 4.8], [4.8, FOOT + 5], [4.4, FOOT + 5]], color: look.brass, gloss: 0.6, creases: [1] });
  if (pitch < 48) part({ n: 72, profile: [[4.4, FOOT + 5], ...out], color: wood, gloss: 0.3 }); part({ profile: [out.at(-1), [27.2, -2.4], [27.6, -1.2], [27.4, -0.1], [26.6, 0.2], [24.75, 0.14]], color: wood, gloss: 0.3, creases: [2, 4] });
  g.with({ clip: mouth }, () => part({ n: 72, profile: [[24.85, 0.2], ...RS.filter((_, i) => i % 2 < 1).map((r) => skin(r)), skin(SPOUT), [3.02, FOOT]], color: look.cream, gloss: 0.12, edge: null })).poly(mouth, { stroke: look.edge, width: 1.2 }).line(brink(w, pitch), { stroke: shade(look.cream, -0.62), width: 1.3 });
}
/** The marble going around in the bowl: its track, its prints and itself, hidden where the near wall is in the way. */
function circling(g, look, w, pitch, t, prints, hero) {
  const edge = brink(w, pitch), [a, b] = [edge[0], edge.at(-1)], past = [...edge, [b[0], b[1] + 200], [b[0] + 300, b[1] + 200], [b[0] + 300, a[1] - 300], [a[0] - 300, a[1] - 300], [a[0] - 300, a[1] + 200], [a[0], a[1] + 200]], behind = (fn) => g.with({ clip: past }, fn);
  // 0: turned away from you. 1: on the far side, or deep enough for the near wall to hide it. 2: on the near wall itself
  const c = Math.cos((pitch * Math.PI) / 180), sn = Math.sin((pitch * Math.PI) / 180), kind = (e) => { const y = e.p[1] + RIM; return e.n[2] * sn - e.n[1] * c <= 0 ? 0 : y < 0 && (-y > Math.abs(e.p[0]) || Math.abs(e.p[0]) > b[0] - TURN) ? 2 : 1; };
  const runs = [], upto = Math.min(TOUCH.length - 1, Math.round((t - TF) * 250)); let was = -1;
  for (let i = 0; i <= upto; i += 2) { const k = kind(ROLL[i]); if (k) { const q = w.p(TOUCH[i]); if (k !== was) { if (was > 0) runs.at(-1).l.push(q); runs.push({ k, l: [q] }); } else runs.at(-1).l.push(q); } was = k; }
  const trace = (k) => { for (const r of runs) if (r.k === k && r.l.length > 1) g.line(r.l, { stroke: look.marble, width: 1.4, alpha: 0.8 }); }; behind(() => trace(1)); trace(2);
  const show = (e, fn) => (e.q === 0 && kind(e) === 2 ? fn() : e.p[2] > FOOT && e.q < 2 ? behind(fn) : 0);
  for (const q of prints) show(q.e, () => print(g, look, q.at, { turn: q.turn, alpha: q.a, lit: q.lit * 0.9 }));
  if (hero.e) show(hero.e, () => { const f = w.p(touch(hero.e)); if (hero.e.q === 0) g.shadow([f[0] + 0.5, f[1] + 0.1], 2.2, 1.3, 0.5); marble(g, look, hero); });
}
/** Below the spout and in the dish. Once the marble rolls too slowly for the flashes to part it, a line shows its path instead of prints. */
function landed(g, look, w, t, prints, hero) {
  const low = (e) => e && (e.q === 2 || (e.q === 1 && e.p[2] < FOOT + R)), upto = Math.min(ROLL.length - 1, Math.round((t - TF) * 250)), path = [];
  for (let i = TOUCH.length; i <= upto; i += 3) if (ROLL[i].q === 2) path.push(w.p(touch(ROLL[i]))); if (path.length > 1) g.line(path, { stroke: look.cream, width: 1.5, alpha: 0.8 });
  for (const q of prints) if (low(q.e)) { const e = ROLL[Math.max(0, Math.round((q.u - 0.05 - TF) * 250))] ?? ROLL.at(-1), apart = Math.hypot(...q.e.p.map((v, j) => v - e.p[j])), a = q.a * part(apart, R * 0.8, R * 1.8); if (a > 0.01) print(g, look, q.at, { turn: q.turn, alpha: a, lit: q.lit * 0.9 }); }
  if (low(hero.e)) { const e = hero.e, up = Math.max(0, e.p[2] - DISH.z - R), c = w.p([e.p[0], e.p[1], e.p[2] - up - R]); g.shadow([c[0] + 0.5 + up * 0.1, c[1] + 0.1], 2.2 + up * 0.05, 1.4 + up * 0.03, 0.55 / (1 + up * 0.12)); marble(g, look, hero); }
}
/** A glazed dish on the oak floor. */
function dish(w, look) {
  const g = w.g, up = (r) => (r * r) / (2 * DISH.curve), top = up(DISH.wide), ring = (r) => range(120, (i) => w.p([r * Math.cos((i / 120) * TAU), r * Math.sin((i / 120) * TAU) - RIM, DISH.z + up(r)]));
  w.lathe({ at: [0, -RIM, DISH.z], profile: [[7, -1.8], [7.4, -1.2], [8, -0.4], [12, 1], [DISH.wide + 0.5, top - 0.5], [DISH.wide + 0.9, top + 0.1], [DISH.wide + 0.5, top + 0.5], [DISH.wide, top]], color: look.cream, n: 96, layer: -3, creases: [6] });
  w.paint([0, 0, 0], () => {
    const o = ring(DISH.wide), x0 = TURN - DISH.wide, x1 = TURN + DISH.wide, c = w.p([0, -RIM, DISH.z]);
    g.poly(o, { fill: g.linear([x0, o[90][1] - 6], [x1, o[30][1] + 6], [[0, shade(look.sea, -0.2)], [0.45, look.sea], [1, shade(look.sea, 0.2)]]), stroke: look.edge, width: 1.1 });
    g.with({ clip: o }, () => { g.circle(c, 13, { fill: g.radial(c, 13, [[0, alpha(shade(look.sea, 0.45), 0.5)], [1, alpha(shade(look.sea, 0.45), 0)]]) }); g.poly(ring(DISH.wide).map((q) => add(q, [0.5, 0.7])), { stroke: shade(look.sea, -0.5), width: 0.9 / g.px, alpha: 0.22 }); });
    for (const r of [15.2, 14.7, 6]) g.poly(ring(r), { stroke: look.cream, width: r === 15.2 ? 2.4 : 1.2, alpha: 0.85 });
  }, { layer: -2 });
}
/** The floor it all stands over, running back to the wall. */
function ground(g, look, w, env) {
  const [x0, , x1, y1] = env.view, z = DISH.z - 1.8, back = w.p([0, 0, z])[1]; if (y1 < back - 1) return;
  const line = range(22, (i) => w.p([0, -6.9 - i * 10, z])[1]);
  g.rect(x0 - 1, back, x1 - x0 + 2, Math.max(1, y1 - back + 2), { fill: g.linear([0, back], [0, line[8]], [[0, shade(look.wood, -0.07)], [1, shade(look.wood, 0.12)]]) });
  g.line(line.map((y) => [[x0, y], [x1, y]]), { stroke: shade(look.wood, -0.26), width: 1.2 }).line([[x0, back], [x1, back]], { stroke: look.edge, width: 1.3 });
  const c = w.p([0, -RIM, z]); g.shadow([c[0] + 3, c[1] + 1.5], 21, 21 * w.eye[2], 0.6);
}
