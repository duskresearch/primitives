import { TAU, clamp, dist, hash, lerp, phase, rad, range, smooth } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { SIZE, airplane, flow, pose, push, skin, slice, stream, wing } from "./parts.mjs";

// Seen from above, with the nose to the left. nose: degrees the nose has swung left. rudder: degrees its back edge has swung left.
const FIN = SIZE.plane.fin, U = 0.45, CHORD = lerp(FIN.root, FIN.tip, U), PIVOT = FIN.x + FIN.sweep * U + 0.3 * CHORD, Z = FIN.z + U * FIN.span;
/** Lift of the fin, as in flow(): from its slant to the air, and from the rudder. Positive pushes the tail to the right (up the page). */
const lift = (nose, rudder) => 0.055 * rudder - 0.09 * nose, REST = 0.055 / 0.09; // the nose stops where the push is gone
/** The swing over time: the push turns the airplane, and the air damps it. */
function swing(t, from, pedal) { let a = from, v = 0, r = 0; const W = 2.9, h = 1 / 120; for (let q = 0; q < t; q += h) { r = pedal * smooth(q / 0.3) * (1 - smooth((q - 1.7) / 0.3)); v += (W * W * (REST * r - a) - 2 * 0.24 * W * v) * h; a += v * h; } return { nose: a, rudder: r }; }
function state(s, env) {
  const { free = Infinity, pedal = Infinity } = env.hands ? env.since : {}, t = Math.min(free, pedal);
  return t < 1e6 ? swing(Math.min(t, 7), s.nose, pedal < free ? -20 : 0) : { nose: s.nose, rudder: s.rudder };
}
const seat = (nose, x) => [x * Math.cos(rad(nose)), -x * Math.sin(rad(nose))]; // a point on the centerline, on the page

export default {
  ask: "How does an airplane swing its nose from side to side?",
  live: true, still: 0.4,
  opening: { yaw: 0, pitch: 90, nose: 0, rudder: 0, off: 0, air: 1, force: 0, turn: 0, aim: 0, land: 0 },
  frame: [-150, -165, 420, 330], tall: [-150, -212, 372, 424],
  title: { set: { nose: 9, rudder: 20 }, frame: [-165, -150, 420, 300], tall: [-100, -205, 300, 420], at: "bl", room: [0.24, 0, 1, 1] },
  beats: [
    { say: "The fin on an airplane's tail stands up into the rushing air. Its back part swings on a hinge. That part is the rudder.", at: "br", set: { yaw: 24, pitch: 27 }, frame: [58, -114, 196, 116], tall: [106, -146, 112, 140] },
    { say: "Slice the fin across and look straight down on it. It is a small wing standing on its end. With the rudder straight, the air slides past both sides alike.", at: "bl", set: { off: 1 }, frame: [76, -34, 128, 66], tall: [146, -42, 62, 80] },
    { say: "The pilot's left foot pushes a pedal, and the rudder swings left. The air follows it around, and leaves to the left.", at: "tr", room: [0, 0, 1, 1], set: { off: 1, rudder: 20 }, frame: [138, -42, 128, 78], tall: [146, -36, 62, 80] },
    { say: "The fin pushes air left, so air pushes the fin right.", size: "l", at: "tr", set: { off: 1, rudder: 20, force: 1 }, room: [0, 0, 1, 1], frame: [145, -58, 142, 88], tall: [144, -52, 70, 84] },
    { say: "The tail sits far behind the middle of the airplane, so the push swings it around, like a hand on the end of a long lever. The tail goes right and the nose goes left. This swing is called yaw.", at: "tr", room: [0, 0, 1, 1], set: { off: 1, nose: 7, rudder: 20, force: 1.8, turn: 1 }, frame: [-262, -242, 704, 440], tall: [-178, -206, 414, 412] },
    { say: "The nose has turned, but the airplane still slides along above the road, a little sideways. To go around a bend, it has to lean its wings as well.", at: "bl", set: { nose: 12.2, rudder: 20, air: 2, aim: 1, land: 1 }, frame: [-540, -213, 940, 504], tall: [-300, -330, 540, 640] },
    { say: "Straighten the rudder, and the air pushes the slanted fin back in line, like wind on a weathervane. Feet turn the rudder, the rudder turns the air, and the air swings the airplane.", at: "bl", room: [0, 0, 1, 0.92], set: { off: 1, nose: 12.2, air: 3, land: 2, force: 1 }, frame: [70, -89, 262, 152], tall: [106, -92, 126, 140] },
  ],
  play: { say: "Pull the tail aside, let go, and count the swings before it settles. The blue arrow is the push of the air.", at: "tr", room: [0, 0, 1, 1], set: { off: 1, nose: 15, air: 3, land: 2, force: 1 }, frame: [-262, -254, 704, 456], tall: [-134, -212, 346, 490] },
  handles: [{ key: "nose", min: -20, max: 20, label: "Swing of the tail, in degrees", from: 8, value: (s, env) => { const q = state(s, env), a = Math.round(Math.abs(q.nose)), c = lift(q.nose, q.rudder); return `${a ? `Nose ${a} degrees to the ${q.nose > 0 ? "left" : "right"}` : "Nose straight ahead"}, ${Math.abs(c) < 0.05 ? "no push on the fin" : `the air pushes the tail to the ${c > 0 ? "right" : "left"}`}`; }, at: (s, env) => seat(state(s, env).nose, 206), drag: (p) => (Math.atan2(-p[1], p[0]) * 360) / TAU }],
  buttons: [{ name: "free", label: "Let go", from: 8, lasts: 7, says: "The tail swings past the middle a few times and settles in line" }, { name: "pedal", label: "Press the right pedal", from: 8, lasts: 7, says: "The rudder pushes the tail to the left, and the nose swings to the right" }],
  draw(g, s, env) {
    const { look, t } = env, { nose, rudder } = state(s, env), w = () => space(g, { yaw: s.yaw, pitch: s.pitch }), W = w(), Q = pose(W, { yaw: -nose }), fly = (o) => { const q = w(); airplane(q, look, { blur: 1, prop: t * 700, ...o }); q.done(); };
    country(g, look, env, s.land, t);
    const low = phase(s.land, 0.35, 1) * (1 - phase(s.land, 1, 1.6)); if (low > 0.001) shape(g, look, nose, [44 * low, 62 * low], 0.36);
    if (s.turn > 0) { shape(g, look, 0, [0, 0], 0.16 * s.turn); g.line([[-196, 0], [240, 0]], { stroke: look.ink, width: 1.3, dash: [7, 6], alpha: s.turn * 0.8 }); } // where it was pointing
    if (s.aim > 0.01) { // where it goes, and where it points
      const u = phase(s.aim, 0.45, 1), far = lerp(168, env.tall ? 280 : 420, u), tip = seat(nose, -far), a = 1.5 * u + 0.001; if (u > 0) for (const [k, c] of [[4.4, look.edge], [0, look.cream]]) {
        g.line([seat(nose, -166), seat(nose, -far + 16)], { stroke: c, thick: 5 + k, dash: k ? undefined : [17, 11], cap: "butt", alpha: k ? 0.55 : 1 });
        const d = [-Math.cos(rad(nose)), Math.sin(rad(nose))], h = (f, v, q) => [q[0] - d[0] * f - d[1] * v, q[1] - d[1] * f + d[0] * v]; g.poly([tip, h(22, 11, tip), h(22, -11, tip)], { fill: look.cream, stroke: look.edge, width: 1.2, alpha: Math.min(1, a) });
      }
    }
    fly({ yaw: -nose, only: (n) => n !== "fin" });
    // seen from above, the body covers the roots of the wings
    const slim = phase(s.pitch, 28, 80), body = [[-150, 44], [-61, 44], [-60, 24.4], [-28, 24.6], [20, 22.6], [47, 19.8], [54, 12], [60, 0], [54, -12], [47, -19.8], [20, -22.6], [-28, -24.6], [-60, -24.4], [-61, -44], [-150, -44]].map(([x, y]) => W.p(Q.pt([x, y * slim, 14])));
    const front = () => { if (slim > 0) g.with({ clip: body }, () => fly({ yaw: -nose, gear: false, only: (n) => !/^(fin|tail|wing)/.test(n) })); }; // the stream slips out from behind the cockpit when it runs close to the body
    const over = Math.abs(nose) < 14; if (!over && env.view[0] < 64) front();
    // the fin in two pieces, so it can be sliced
    const fin = (keep, q) => { const f = wing(look, { ...FIN, up: true, turn: -rudder, color: look.dope }); skin(g, look, q, { ...f, key: null, us: [...f.us.filter(keep), U].sort((a, b) => a - b), marks: f.marks.map((m) => ({ ...m, uv: m.uv.filter((p) => keep(p[0])) })).filter((m) => m.uv.length > 1) }); };
    fin((u) => u < U, Q);
    const air = past1(nose, rudder), [vx0, vy0, vx1, vy1] = env.view, from = s.air <= 1 ? -1e4 : s.air < 2 ? lerp(-700, 1500, s.air - 1) : -1e4, to = s.air > 2 ? lerp(-420, 1500, s.air - 2) : s.air === 2 ? -1e4 : 1e4;
    const lay3 = (p) => W.p([p[0], -p[1], Z]);
    if (to > from) g.with(Math.abs(from) < 9e3 || Math.abs(to) < 9e3 ? { clip: [[Math.max(from, vx0 - 9), vy0 - 9], [Math.min(to, vx1 + 9), vy0 - 9], [Math.min(to, vx1 + 9), vy1 + 9], [Math.max(from, vx0 - 9), vy1 + 9]] } : {}, () => stream(g, look, air.piece.map((q) => ({ a: q.a.map(lay3), b: q.b.map(lay3), c: q.c.map(lay3), T: q.T })), { t, speed: 34, gap: 27, long: 11, weight: 0.36 }));
    const cut = w(); cut.decal([0, 0, Z], [1, 0, 0], [0, -1, 0], (d) => slice(d ?? g, look, air.f)).done();
    if (s.off < 0.995) { const k = s.off ** 3; fin((u) => u > U, pose(W, { yaw: -nose, at: [760 * k, 420 * k, 110 * phase(s.off, 0, 0.4)] })); }
    if (over && env.view[0] < 64) front();
    if (s.turn > 0.001) {
      const c = [0, 0];
      const a = rad(nose) * smooth(clamp(s.turn * 1.5 - 0.5)); // the swing itself: the nose one way, the tail the other
      if (a > 0.004) for (const [r, m] of [[178, Math.PI], [222, 0]]) bent(g, look, r, m, m - a);
      // the mark engineers use for the balance point
      g.with({ alpha: s.turn }, () => { g.circle(c, 9, { fill: look.cream, stroke: look.edge, width: 1.4 }).wedge(c, 9, 0, Math.PI / 2, { fill: look.edge }).wedge(c, 9, Math.PI, Math.PI * 1.5, { fill: look.edge }); });
    }
    if (s.force > 0) { const cl = lift(nose, rudder), up = Math.sign(cl), at = air.f.at; push(g, look, [at[0] + 3, at[1] - up * 2.6], [0, -cl * 38 * s.force], { thick: 5.4 }); }
  },
  notes: {
    answer: "With the rudder, a hinged flap on the tail fin. When it swings left, the air leaves the tail heading left and pushes the tail to the right. The push acts far behind the airplane's balance point, so the whole airplane turns around that point and the nose swings left. Pilots call this yaw.",
    meet: [["Landing in a crosswind", "Airplanes often come in with the nose pointing off to one side of the runway. In the last seconds the pilot presses a pedal to line the wheels up with the ground."], ["Big tails on twin jets", "If one engine stops, the other pushes the nose around. The fin and rudder have to be large enough to hold it straight."], ["Arrows and darts", "Feathers at the back do the job of the fin. Any slant to the air pushes the tail back in line."]],
    number: ["16°", "How far the rudder of a Cessna 172, the most-built airplane in the world, swings to each side."],
    wrong: ["The rudder steers an airplane the way the front wheels steer a car.", "It only points the nose. To change course an airplane leans, and its tilted wings pull it around the bend. The rudder keeps the nose lined up on the way."],
    about: { name: "Rudder", wiki: "https://en.wikipedia.org/wiki/Rudder" }, see: ["flight/roll", "flight/keel", "mechanics/leverage"],
  },
};
const KEEP = new Map();
/** The air around the sliced fin, solved for this slant and rudder, and carried on past both edges of the page. */
function past1(nose, rudder) {
  const key = nose.toFixed(2) + "," + rudder.toFixed(2); if (KEEP.has(key)) return KEEP.get(key);
  const at = seat(nose, PIVOT), f = flow({ at, chord: CHORD, alpha: -nose, thick: 0.1, camber: 0, flap: rudder, hingeAt: FIN.hinge[2], sep: 0 }), far = [18, 40, 80, 160, 320, 640, 1000], D = 150;
  const reach = (p) => { const a = p[0], b = p[Math.min(4, p.length - 1)], y = p.at(-5), z = p.at(-1), m = (b[1] - a[1]) / (b[0] - a[0]), n = (z[1] - y[1]) / (z[0] - y[0]); return [...[...far].reverse().map((d) => [a[0] - d, a[1] - m * 50 * (1 - Math.exp(-d / 50))]), ...p, ...far.map((d) => [z[0] + d, z[1] + n * D * (1 - Math.exp(-d / D))])]; };
  const piece = f.bands({ x0: at[0] - 2.4 * CHORD, x1: at[0] + 2.6 * CHORD, w: 3.5 }).map((q) => ({ a: reach(q.a), b: reach(q.b), c: reach(q.c), T: [...[...far].reverse().map((d) => q.T[0] - d), ...q.T, ...far.map((d) => q.T.at(-1) + d)] }));
  if (KEEP.size > 40) KEEP.clear(); KEEP.set(key, { f, piece }); return KEEP.get(key);
}
/** A bent arrow around the balance point, from angle a to angle b. */
function bent(g, look, r, a, b) {
  const L = Math.abs(b - a) * r, h = Math.min(12, L * 0.5), e = b - (Math.sign(b - a) * h) / r, at = (q, k = r) => [k * Math.cos(q), k * Math.sin(q)], n = 12, w = 2.8;
  g.poly([...range(n + 1, (i) => at(lerp(a, e, i / n), r + w)), at(e, r + 8), at(b), at(e, r - 8), ...range(n + 1, (i) => at(lerp(e, a, i / n), r - w))], { fill: look.cream, stroke: look.edge, width: 1.3 });
}
/** The outline of the airplane from above, for shadows and for where it was. */
function shape(g, look, nose, [dx, dy], a) {
  const half = [[-122, 0], [-112, 8], [-98, 27], [-60, 25], [-23, 23], [-12, 188], [-4, 198], [22, 198], [31, 188], [43, 22], [70, 16], [120, 10], [155, 7], [167, 68], [172, 72], [186, 72], [192, 66], [198, 4], [207, 0]], c = Math.cos(rad(nose)), n = Math.sin(rad(nose));
  g.poly([...half, ...half.slice(1, -1).reverse().map(([x, y]) => [x, -y])].map(([x, y]) => [dx + x * c - y * n, dy - x * n - y * c]), { fill: look.shadow, alpha: a });
}
/** Fields along a coast, from high above. k: 0 it lies ahead, 1 it is below, 2 it has gone by. The ground rolls past under the airplane; its pattern repeats after P. */
function country(g, look, env, k, t) {
  const X0 = -1150, X1 = 2100, P = 3000, N = 12, dx = k < 1 ? lerp(-2700, 0, k) : lerp(0, 2300, k - 1), [vx0, vy0, vx1, vy1] = env.view; if (k <= 0 || X1 + dx < vx0 || X0 + dx > vx1) return;
  const roll = (t * 46) % P, wave = (x, n, p) => Math.sin(((x - roll) / P) * TAU * n + p), sea = (x) => 262 + 12 * wave(x, 5, 1) + 8 * wave(x, 9, 2.3) + 5 * wave(x, 16, 0.7) + 2.2 * wave(x, 43, 4), rim = range(401, (i) => { const x = lerp(X0, X1, i / 400), e = Math.min(1, Math.min(x - X0, X1 - x) / 260); return [x, sea(x) - 900 * (1 - Math.sqrt(1 - (1 - clamp(e)) ** 2))]; }), all = [[X0, -1500], ...rim, [X1, -1500]];
  const a0 = Math.max(X0, vx0 - dx) - 60, a1 = Math.min(X1, vx1 - dx) + 60, each = (x, fn) => { for (let q = x + roll - P * Math.ceil((x + roll - a0) / P); q < a1; q += P) if (q > a0) fn(q); };
  g.with({ at: [dx, 0] }, () => {
    g.line(rim, { stroke: look.cream, thick: 34, alpha: 0.28 }).line(rim.map((p) => [p[0], p[1] + 15 + 3 * wave(p[0], 60, 5)]), { stroke: look.cream, thick: 2.4, alpha: 0.85 });
    g.with({ clip: all }, () => {
      g.poly(all, { fill: look.grass });
      const inks = [look.grass, shade(look.grass, 0.14), mix(look.grass, look.dope, 0.45), shade(look.grass, -0.12), mix(look.grass, look.dope, 0.72), mix(look.grass, look.steel, 0.22), mix(look.grass, look.wood, 0.3)], rows = [[-1500, -760], [-760, -470], [-470, -205], [-205, -13], [13, 420]];
      rows.forEach(([a, b], r) => {
        if (b < vy0 || a > vy1) return;
        const wide = P / N, seam = (i, y) => { const j = ((i % N) + N) % N; return roll + (i + 0.36 * (hash(j, 40 + r) - 0.5)) * wide + (r % 2) * 90 + (y - b) * 0.24 * (hash(j, 60 + r) - 0.5); };
        for (let i = Math.floor((a0 - roll) / wide) - 2; i * wide + roll < a1 + 100; i++) {
          const j = ((i % N) + N) % N, q = [[seam(i, a), a], [seam(i + 1, a), a], [seam(i + 1, b), b], [seam(i, b), b]]; if (Math.max(q[1][0], q[2][0]) < a0 || Math.min(q[0][0], q[3][0]) > a1) continue;
          const c = inks[Math.floor(hash(j, 80 + r) * 6.99)], along = hash(j, 90 + r) > 0.5, m = along ? 9 : 14;
          g.poly(q, { fill: c, stroke: shade(look.grass, -0.45), width: 1.2 });
          const at = (u, v) => [lerp(lerp(q[0][0], q[1][0], u), lerp(q[3][0], q[2][0], u), v), lerp(a, b, v)];
          g.line(range(m, (n) => { const u = (n + 0.7) / (m + 0.4); return along ? [at(0.03, u), at(0.97, u)] : [at(u, 0.05), at(u, 0.95)]; }), { stroke: shade(c, -0.2), width: 0.8, alpha: 0.6 });
        }
        // trees along the hedges, lit from the upper left
        for (let i = 0; i < 40; i++) each(hash(i, 100 + r) * P, (x) => { const y = r === 4 ? 26 : b - 6 + hash(i, 101 + r) * 4, R = 5 + 6 * hash(i, 102 + r); g.circle([x + 4, y + 5], R, { fill: look.shadow, alpha: 0.35 }).circle([x, y], R, { fill: shade(look.grass, -0.36), stroke: look.edge, width: 0.8 }).circle([x - R * 0.28, y - R * 0.3], R * 0.5, { fill: shade(look.grass, -0.16) }); });
      });
      const road = [[X0, 0], [X1, 0]]; g.line(road, { stroke: look.edge, thick: 23 }).line(road, { stroke: shade(look.cream, -0.12), thick: 21 }).line(road, { stroke: look.steel, thick: 1.6, dash: [9, 9], dashAt: -(roll % 18) });
      for (const [x, y, a] of [[2690, 74, 0.1], [2724, 96, 1.67], [802, -66, 0], [1585, 98, 0.2], [2060, -90, 0.05]]) each(x, (q) => g.with({ at: [q, y], rot: a }, () => { g.rect(-13, -5, 38, 22, { fill: look.shadow, alpha: 0.35 }).rect(-18, -11, 36, 11, { fill: shade(look.wood, 0.12), stroke: look.edge, width: 1 }).rect(-18, 0, 36, 11, { fill: shade(look.wood, -0.24), stroke: look.edge, width: 1 }); }));
      g.line(rim, { stroke: look.edge, thick: 25 }).line(rim, { stroke: mix(look.cream, look.dope, 0.18), thick: 22.5 });
    });
  });
}
