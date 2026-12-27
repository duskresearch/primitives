// One stream of air crosses the whole page: past a wing, off a tail, through a propeller, over a hill, around a sail.
// The airplane is one airplane and the reader walks around it. The stream has a path for each thing it meets, and the state blends between them.
import { HOT, airplane, bit, boat, chain, cloud, cutAt, even, flow, glider, join, land, lay, mixed, near, pose, push, ridge, sailAt, slice, stream, tree, water } from "./parts.mjs";
import { add, clamp, dist, hash, lerp, part, rad, range, smooth, sub, unit } from "../../engine/math.mjs";
import { shade } from "../../engine/color.mjs";
import { seat } from "./_airfoil.mjs";
import { space } from "../../engine/solid.mjs";

const N = 320, SEA = 1.25, DISC = -108;
// Where things stand on the page. A phone gets a steeper journey, so the last view fits a tall screen.
const MAP = (tall) => (tall ? { hill: [1200, 1480], h: 400, a: 430, sea: [2220, 2480], from: -190, end: 200, pull: 0.27, w: 13, start: 1.15, mid: [[455, 430], [500, 640], 19] } : { hill: [1800, 780], h: 350, a: 420, sea: [3120, 1160], from: -330, end: 330, pull: 0.42, w: 9, start: 1.95, mid: [[590, 235], [750, 350], 16] });
// The air is solved once for each state and kept until the state changes.
const kept = {}, keep = (name, key, make) => { const k = key.join(); if (kept[name]?.k !== k) kept[name] = { k, v: make() }; return kept[name].v; };

/** Takes the sharp corners out of a path of even steps, and leaves its ends where they are. */
const soft = (L, n = 3, times = 2) => { for (let k = 0; k < times; k++) L = L.map((p, i) => { const m = Math.min(n, i, L.length - 1 - i); let x = 0, y = 0; for (let j = i - m; j <= i + m; j++) { x += L[j][0]; y += L[j][1]; } return [x / (2 * m + 1), y / (2 * m + 1)]; }); return L; };
const softer = (piece, n, times) => piece.map((s) => ({ ...s, a: soft(s.a, n, times), b: soft(s.b, n, times), c: soft(s.c, n, times) }));

/** Six stripes along a straight line on the page, w wide each. */
const ribbon = ([A, B, w]) => { const u = unit(sub(B, A)), q = [-u[1], u[0]], L = dist(A, B), e = (j) => range(13, (i) => add(add(A, u, (L * i) / 12), q, (j - 3) * w)); return range(6, (j) => ({ a: e(j), b: e(j + 1), c: e(j + 0.5), T: range(13, (i) => (L * i) / 12) })); };

/** The stream where it passes the airplane, in the airplane's space (x with the wind, z up). */
function past(s, Q, { end, w }) {
  const from = [-640, end], along = (o, p) => [o[0] + p[0], o[1], o[2] - p[1]], stripes = (e, T) => range(6, (i) => ({ a: e(i), b: e(i + 1), c: e(i + 0.5), T })), out = {};
  if (s.stand + s.tail + s.tube < 0.999) { // lying across the wing like a scarf
    const d = (k) => lerp(76, 172, k / 6), mid = cutAt(Q, (d(3) - 18) / 180), air = even(flow({ chord: mid.chord, alpha: s.aoa + 2 }).bands({ x0: from[0], x1: from[1], w: 9 }), N)[HOT];
    const lie = soft(air.b.map((p, i) => [p[0], lerp(p[1], air.a[i][1], 0.4)]), 5, 3); // cloth, so it rounds the front edge
    out.P = stripes((k) => { const o = cutAt(Q, (d(k) - 18) / 180).at; return lie.map((p) => along(o, p)); }, air.T);
  }
  const blend = (P, k) => { out.P = out.P ? mixed(out.P, P, k) : P; };
  if (s.cut < 0.999) { // standing up against a slice of the wing
    const at = cutAt(Q, clamp(s.cut, 0.02, 0.98)), f = flow({ chord: at.chord, alpha: s.aoa + 0.5 }); out.wing = { at, f };
    if (s.stand > 0) blend(lay(even(f.bands({ x0: from[0], x1: from[1], w }), N), (p) => along(at.at, p)), clamp(s.stand / Math.max(1e-6, 1 - s.tail - s.tube)));
  }
  if (s.cutTail < 0.999) { // the same against a slice of the tail
    const at = cutAt(Q, clamp(s.cutTail, 0.02, 0.98), "tail"), f = flow({ chord: at.chord, alpha: s.aoa * 0.35, thick: 0.1, camber: 0, flap: s.elev, hingeAt: 0.58, wash: 0.4 }); out.tail = { at, f };
    if (s.tail > 0) blend(lay(even(f.bands({ x0: from[0] - 160, x1: from[1] - 40, w: w * 0.7 }), N), (p) => along(at.at, p)), clamp(s.tail / Math.max(1e-6, 1 - s.tube)));
  }
  if (s.tube > 0) { // air drawn through the near half of a propeller. It speeds up on the way through, so it has to get narrower
    const R = 45, k = 0.75, v = (x) => 1 + k * (1 + (x - DISC) / Math.hypot(x - DISC, R)), xs = range(N + 1, (i) => lerp(-520, end, i / N)), T = [0]; for (let i = 1; i <= N; i++) T.push(T[i - 1] + (xs[i] - xs[i - 1]) / v(xs[i]));
    blend(stripes((j) => xs.map((x) => { const q = Math.sqrt((1 + k) / v(x)), a = rad(7 * smooth(part(x, DISC, 60))), r = (12 + j * 6.2) * q + 9 * smooth(part(x, DISC, -50)); return [x, -r * Math.cos(a), r * Math.sin(a) + 3 + 9 * smooth(part(x, -70, 40))]; }), T), s.tube);
  }
  const shut = smooth(part(1 - Math.max(s.stand, s.tail, s.tube), 0.02, 0.2)); // halfway between two paths the slit for the wing closes
  if (shut > 0) out.P = out.P.map((p, i) => (i === 3 ? { ...p, a: p.a.map((q, j) => q.map((x, m) => lerp(x, out.P[2].b[j][m], shut))) } : p));
  return out;
}

export default {
  flow: true, live: true, still: 0.6,
  ask: "A wing works by pushing air down. The air pushes back, and that holds up the airplane.",
  opening: { yaw: -26, tip: 24, roll: -14, aoa: 5, cut: 1, stand: 0, cutTail: 1, tail: 0, elev: 0, tube: 0, blur: 1, lift: 0, down: 0, drive: 0, climb: 0, sail: 0, hold: 0, dive: 0, seaTip: 24, cover: 0 },
  title: { set: { cover: 1 }, frame: [-192, -126, 390, 242], tall: [-136, -190, 322, 400], at: "bl" },
  stops: [
    { stop: "Lift", go: 0, say: "Here the wing is sliced open. It is curved on top and tilted a little. Air follows the surface, so the stream arrives level and leaves heading down.",
      set: { yaw: -10, tip: 9, roll: 0, cut: 0.42, stand: 1, aoa: 5 }, frame: [-120, -56, 240, 126], tall: [-46, -70, 96, 130], at: "bl", room: [0.03, 0.08, 0.97, 0.7], tallRoom: [0, 0.08, 1, 0.73] },
    { say: "Pushing the air down pushes the wing up. That upward push is lift. Tilt the wing a little more, and it turns more air.",
      set: { yaw: 0, tip: 3, roll: 0, cut: 0.42, stand: 1, aoa: 10, lift: 1 }, frame: [-64, -34, 164, 80], tall: [-34, -60, 98, 134], at: "bl", room: [0.03, 0.08, 0.97, 0.84], tallRoom: [0, 0.08, 1, 0.82] },
    { stop: "Control", go: 1, say: "The tail is a small wing with a flap on the back. Raise the flap and the stream leaves upward. That pushes the tail down, and the nose tips up.",
      set: { yaw: -26, tip: 24, roll: 0, cutTail: 0.5, tail: 1, elev: -24, aoa: 9, down: 1 }, frame: [66, -8, 168, 106], tall: [102, -31, 92, 132], at: "br", room: [0.03, 0.06, 0.97, 0.65], tallRoom: [0, 0.08, 1, 0.73] },
    { stop: "Thrust", go: 2, say: "A propeller is a wing that spins. It throws the stream backward, and the air pushes the airplane forward.",
      set: { yaw: 36, tip: 26, roll: 0, tube: 1, aoa: 1, blur: 0.15, drive: 1 }, frame: [-196, -60, 220, 134], tall: [-158, -71, 127, 156], at: "br", room: [0.03, 0.08, 0.97, 0.74], tallRoom: [0, 0.08, 1, 0.75] },
    { stop: "Gliding", go: 3, say: "When the stream meets a long hill, it has to climb up and over. It speeds up on the way, so it runs thin across the top.",
      set: { climb: 0 }, frame: [1060, 250, 1350, 600], tall: [655, 945, 840, 900], at: "tr", room: [0, 0.3, 1, 1] },
    { say: "A glider has no engine, so it is always sinking through the air around it. Here the air rises faster than the glider sinks, and it climbs.",
      set: { climb: 1 }, frame: [1190, 260, 640, 300], tall: [800, 935, 420, 500], at: "tl" },
    { stop: "Sailing", go: 4, say: "A sail is a wing standing on its end. It turns the stream sideways, so the air pushes the boat sideways, and a little bit forward.",
      set: { climb: 1, sail: 1, seaTip: 20 }, frame: [2720, 620, 1000, 670], tall: [1919, 1950, 584, 780], at: "tr", room: [0.03, 0.1, 0.97, 0.97] },
    { say: "Under the water, the keel is a second wing. It holds the boat against the sideways push. The part that is left over drives the boat ahead.",
      set: { climb: 1, dive: 1, seaTip: 13, hold: 1 }, frame: [2780, 870, 700, 470], tall: [1932, 2060, 530, 640], at: "br", on: "sea" },
    { say: "Whatever turns the air gets pushed the other way.", size: "l",
      set: { climb: 1, seaTip: 20 }, frame: [-330, -560, 3960, 2340], tall: [-200, -230, 2700, 3900], at: "tr", room: [0, 0, 1, 1], tallRoom: [0, 0.2, 1, 1] },
  ],
  draw(g, s, env) {
    const look = g.look, t = env.t, tall = env.tall, K = MAP(tall), hill = ridge({ at: K.hill, h: K.h, wide: K.a }), [hx, hy] = K.hill, phone = tall ? s.cover : 0;
    for (const [x, y, w, k] of tall ? [[-260, -300, 260, 2], [330, -60, 210, 4], [1100, 160, 420, 1], [1900, 420, 460, 7], [200, 640, 300, 3]] : [[-262, -62, 130, 2], [430, -230, 230, 4], [1000, 210, 250, 1], [2520, 330, 420, 7], [3230, 250, 260, 3], [3560, 480, 330, 5]]) if (near(env, x - w, y - w, x + w, y + w)) cloud(g, look, [x + 12 * Math.sin(t * 0.1 + k), y], w, { seed: k, alpha: k === 2 && !tall ? s.cover : 1 });

    // the airplane, and the air going past it
    const w = space(g, { yaw: s.yaw - 6 * phone, pitch: s.tip + 16 * phone }), body = { roll: s.roll, pitch: s.aoa, elevator: s.elev, cut: s.cut, cutTail: s.cutTail, blur: s.blur, prop: t * 230, gear: false }, Q = pose(w, body);
    const { P, wing, tail } = keep("past", [s.roll, s.aoa, s.elev, s.cut, s.cutTail, s.stand, s.tail, s.tube, tall], () => past(s, Q, K)), onPage = lay(P, w.p);

    // the paths over the hill and around the sail
    const mid = ribbon(K.mid), over = keep("hill", [tall], () => hill.bands({ x0: hx - K.start * K.a, x1: hx + 1.5 * K.a, low: 16, w: 26 }));
    const ws = space(g, { yaw: -28, pitch: s.seaTip, at: K.sea, scale: SEA }), ship = { heading: -29, sheet: -19, heel: -13 + 0.8 * Math.sin(t * 0.9), trim: 0.6 * Math.sin(t * 1.3), rudder: -3 };
    const sail = keep("sail", [tall], () => { const B = pose(ws, { roll: -13, yaw: ship.heading }), e = sailAt(ship, 165), a = B.pt(e.luff), b = B.pt(e.leech), f = flow({ at: [lerp(a[0], b[0], 0.3) - 12, lerp(a[1], b[1], 0.3)], chord: Math.hypot(b[0] - a[0], b[1] - a[1]), alpha: (Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI, thick: 0.02, camber: 0.11, sep: 0 }); return { f, z: (a[2] + b[2]) / 2, air: softer(even(f.bands({ x0: K.from, x1: 760, w: 27 }), N), 10, 3) }; });
    const round = lay(sail.air, (p) => ws.p([p[0], p[1], sail.z])), [A1, A0, Am, A2, A3, A4, A5] = chain([onPage, join(onPage, mid, { n: 40, pull: K.pull }), mid, join(mid, over, { n: 40, pull: 0.5 }), over, join(over, round, { n: 40, pull: K.pull }), round]), air = { t, speed: 150 };

    // sea and land, from the back
    const coast = hx + (tall ? 1.72 : 1.92) * K.a, bottom = K.sea[1] + 1600;
    if (near(env, hx, K.sea[1] - 900, 9e3, 9e3)) water(ws, look, { pitch: s.seaTip, behind: 900, front: lerp(1700, 95, smooth(s.dive)), x0: hx - K.sea[0], x1: 2600, deep: 1500, t, under: () => { boat(ws, look, { ...ship, show: "below" }); ws.done(); } });
    stream(g, look, A0, { ...air, weight: 0.7, gap: 56, long: 24, speed: 120 }); for (const A of [Am, A2]) stream(g, look, A, air);
    if (near(env, -3e3, hy - K.h - 260, coast + 60, 9e3)) {
      const line = keep("land", [tall], () => range(201, (i) => { const x = lerp(hx - 3000, coast, i > 120 ? lerp(0.75, 1, (i - 120) / 80) : (i / 120) * 0.75), out = part(x, hx + 1.05 * K.a, coast); return [x, hill.top(x) + 34 * Math.sin((x - hx) * 0.0031) * smooth(part(Math.abs(x - hx), 1.2 * K.a, 2.4 * K.a)) + (bottom - hy) * out ** 3.2]; }));
      stream(g, look, A3, air); land(g, look, line, bottom, { bands: 9, step: 30, seed: 3 });
      for (let i = 0; i < 60; i++) { const x = hx - 1900 + i * 36 + 22 * hash(i), k = line.findIndex((p) => p[0] > x), up = (x - hx) / K.a; if (k < 0 || (up > -0.8 && up < 0.7) || up > 1.35 || hash(i * 7) < 0.25 || !near(env, x - 60, line[k][1] - 90, x + 60, line[k][1] + 60)) continue; tree(g, look, [x, line[k][1] + 14 + 26 * hash(i * 5)], 34 + 30 * hash(i * 3), { kind: hash(i * 11) > 0.7 ? 1 : 0, lean: 0.3 + 0.06 * Math.sin(t * 1.4 + i), tint: hash(i * 13) }); }
      for (let i = 0; i < 26; i++) { const x = hx - 1750 + i * 44 + 30 * hash(i * 17), y = hy + 330 + 110 * Math.sin(i * 0.7) + 60 * hash(i * 19), h = 86 + 50 * hash(i * 23); if (hash(i * 29) > 0.3 && near(env, x - 90, y - h, x + 90, y)) tree(g, look, [x, y], h, { kind: hash(i * 31) > 0.62 ? 1 : 0, tint: hash(i * 37) * 0.6 }); }
    }
    stream(g, look, A4, air);

    // the glider, riding just over the slope where the air rises
    const gx = hx + lerp(tall ? -1 : -1.15, -0.56, s.climb) * K.a, gy = hill.at[1] - hill.z(gx, 235);
    if (near(env, gx - 260, gy - 260, gx + 260, gy + 260)) { const wg = space(g, { yaw: -28, pitch: 20, at: [gx, gy + 5 * Math.sin(t * 0.8)], scale: 0.58 }); glider(wg, look, { roll: -16 + 2 * Math.sin(t * 0.7), yaw: 4, pitch: 3 }); wg.done(); }

    if (near(env, -420, -420, 460, 420)) {
      const o = { ...air, weight: lerp(0.42, 0.27, s.tube), gap: 40, long: 17, speed: 95 }, spinning = (n) => n === "hub" || n === "blade" || n === "disc", every = () => true, k = P[HOT].c.length - 1, i = clamp(P[HOT].c.findIndex((p) => p[0] > DISC), 1, k - 1);
      // Seen from in front, the wing on the far side has to go behind the body and the near one before it. The shared order can't sort that, so they are painted one by one.
      const paint = (some = every) => {
        if (Q.eye[0] >= 0) { airplane(w, look, { ...body, only: some }); w.done(); return; }
        const isWing = (n) => n === "wing", a = w.p(Q.pt([-500, 0, -13])), b = w.p(Q.pt([500, 0, -13])), c = w.p(Q.pt([500, -900, -13])), d = w.p(Q.pt([-500, -900, -13]));
        if (some("wing")) { airplane(w, look, { ...body, cut: 0, only: isWing }); w.done(); }
        airplane(w, look, { ...body, only: (n) => !isWing(n) && some(n) }); w.done();
        if (some("wing")) g.with({ clip: [a, b, c, d] }, () => { airplane(w, look, { ...body, only: isWing }); w.done(); });
      };
      const seats = () => { for (const c of [wing, tail]) if (c) { w.decal(c.at.at, [1, 0, 0], [0, 0, -1], () => seat(g, look, c.f)); w.done(); } };
      if (s.tube > 0.5 && w.eye[0] > 0) { stream(g, look, bit(A1, 0, i), o); paint(); stream(g, look, bit(A1, i, k), o); }
      else if (s.tube > 0.02 && w.eye[0] < 0) { paint((n) => !spinning(n)); seats(); stream(g, look, bit(A1, i, k), o); paint(spinning); stream(g, look, bit(A1, 0, i), o); }
      else { paint(); seats(); stream(g, look, A1, o); }
      for (const c of [wing, tail]) if (c) { w.decal(c.at.at, [1, 0, 0], [0, 0, -1], () => slice(g, look, c.f)); w.done(); }
      if (s.lift > 0 && wing) { const L = wing.f.cl * 20 * s.lift, m = w.p([wing.at.at[0] + 1, wing.at.at[1], wing.at.at[2]]); push(g, look, add(m, [0, -3]), [0, -L], { thick: 5 }); push(g, look, w.p([wing.at.at[0] + 56, wing.at.at[1], wing.at.at[2] - 14]), [0, L], { thick: 5, color: shade(look.stream, -0.3) }); }
      if (s.down > 0 && tail) { const m = w.p([tail.at.at[0] + 6, tail.at.at[1], tail.at.at[2]]); push(g, look, add(m, [0, 3]), [0, -tail.f.cl * 26 * s.down], { thick: 6 }); }
      if (s.drive > 0) { const m = w.p([-122, 0, 0]), e = w.p([-122 - 60 * s.drive, 0, 0]); push(g, look, m, [e[0] - m[0], e[1] - m[1]], { thick: 6 }); }
    }

    // the boat stands in the stream: half of the air goes behind the sail, half in front
    if (near(env, K.sea[0] - 700, K.sea[1] - 700, 9e3, K.sea[1] + 500)) {
      const half = (side) => A5.map((p, i) => (i < 3 === side ? p : { a: [], b: [], c: [], T: [] }));
      stream(g, look, half(false), air); boat(ws, look, { ...ship, show: "above" }); ws.done(); stream(g, look, half(true), air);
      // the push on the sail, square to the wind, split into the part the keel holds and the part that is left
      const hd = [-Math.cos(rad(29)), -Math.sin(rad(29))], F = [0.12 * sail.f.cl * 90, -sail.f.cl * 90], f = F[0] * hd[0] + F[1] * hd[1], side = [F[0] - f * hd[0], F[1] - f * hd[1]], arrow = (at, v, o) => { const a = ws.p(at), b = ws.p([at[0] + v[0], at[1] + v[1], at[2]]); push(g, look, a, [b[0] - a[0], b[1] - a[1]], { thick: 13, ...o }); };
      if (s.sail + s.hold > 0) arrow([sail.f.at[0] + 40, sail.f.at[1] - 20, sail.z - 20], F, { alpha: clamp(s.sail + s.hold) });
      if (s.hold > 0) { arrow([10, 12, -70], side.map((v) => -v * s.hold)); arrow([-150, -85, 30], hd.map((v) => v * f * s.hold), { color: look.cream }); }
    }
  },
};
