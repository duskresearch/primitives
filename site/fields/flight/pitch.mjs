import { G as Pen } from "../../engine/draw.mjs";
import { space } from "../../engine/solid.mjs";
import { clamp, lerp, part, phase, range, rad, TAU } from "../../engine/math.mjs";
import { airplane, cloud, cutAt, even, flow, lay, mixed, near, pose, push, sheet, SIZE, slice, stream } from "./parts.mjs";

// One flight, seen from the side. `pull` is how hard the wing pushes at the start, in airplane weights. The elevator sets it, and the path follows from it.
const G = 392, V = 1400, DRAG = 0.25 * G;           // units are 1/40 meter. 1400 a second is 126 km/h
const STEP = 0.55, DT = 0.01, N = 180;               // seconds between two pictures of the airplane
const aoa = (n) => 3 * n - 4, flapFor = (n) => -5.5 * (n - 1), cl = (n) => 0.27 * n; // angle of the wing to the air, elevator and lift coefficient for a pull of n weights
const EACH = 86; // units of arrow for a push of one airplane weight, on the small airplanes
const AREA = { wing: 2 * 180 * 55, tail: 2 * 70 * 35.5 }, PUSH = 130 / (AREA.wing * cl(5)); // both arrows are drawn to this one scale
const kept = new Map(), keep = (k, make) => { if (!kept.has(k)) { if (kept.size > 160) kept.clear(); kept.set(k, make()); } return kept.get(k); };

/** The flight, step by step: a wing held at one angle to the air pushes with the square of the speed. The engine makes up for the drag. After a whole loop the pilot levels off. */
const flight = (n) => keep("fly" + n.toFixed(3), () => {
  const out = []; let x = 0, z = 0, a = 0, v = V, m = n, done = false;
  for (let i = 0; i <= 640; i++) {
    out.push({ x, z, a, v, m });
    if (!done) { a += ((n * G * v) / (V * V) - (G * Math.cos(a)) / v) * DT; if (a >= TAU) { a = TAU; done = true; } v = Math.max(150, v + (-G * Math.sin(a) + DRAG * (1 - (v / V) ** 2)) * DT); } else { m = lerp(m, 1, 0.09); v = lerp(v, V, 0.01); }
    x -= v * Math.cos(a) * DT; z += v * Math.sin(a) * DT;
  }
  return out;
});
const when = (n, t) => { if (t <= 0) return { x: -V * t, z: 0, a: 0, v: V, m: n }; const F = flight(n), k = Math.min(t / DT, F.length - 1.001), i = Math.floor(k), u = k - i, A = F[i], B = F[i + 1]; return { x: lerp(A.x, B.x, u), z: lerp(A.z, B.z, u), a: lerp(A.a, B.a, u), v: lerp(A.v, B.v, u), m: lerp(A.m, B.m, u) }; };

const top = (n) => Math.max(...flight(n).map((p) => p.z));
/** On a phone the eye sits higher for the whole airplane, so the wings open up and fill the tall page. */
const eye = (s, g, env) => space(g ?? { look: { ink: "#000", edge: "#000" } }, { yaw: s.yaw, pitch: s.tip + (env?.tall ? s.high : 0) });
/** The airplane on its path at a time. */
const craft = (n, t, clock = 0) => { const p = when(n, t), m = t < 0 ? 1 : p.m; return { at: [p.x, 0, p.z], pitch: (p.a * 360) / TAU + aoa(m), elevator: flapFor(m), blur: 1, prop: clock * 230 + t * 700 }; };

/** Air comes in and leaves like brush strokes: one stripe after another. k runs from 0 (not here yet) over 1 (all of it) to 2 (gone). */
const strokes = (piece, k) => piece.map((s, i) => { const late = [0.2, 0.06, 0, 0.12, 0.05, 0.16][i], a = Math.min(N - 1, Math.floor(clamp(phase(k - 1, 0, 0.3) * 1.2 - late) * N)), b = Math.max(a + 1, Math.ceil(clamp(phase(k, 0.3, 1) * 1.2 - late) * N)), c = (L) => L.slice(a, b + 1); return { a: c(s.a), b: c(s.b), c: c(s.c), T: c(s.T) }; });

/** The airplane as a photograph: painted once for each angle and kept, so that a dozen of them fly in one frame. Close up, or where there is no canvas to keep it on, it is painted fresh. */
function photo(g, w, look, st, env, s) {
  const [x, y] = w.p(st.at); if (!near(env, x - 220, y - 220, x + 220, y + 220)) return;
  const m = g.ctx.getTransform?.(), k = m ? Math.hypot(m.a, m.b) : 9; if (typeof OffscreenCanvas === "undefined" || k > 1.3 || env.thumb) { airplane(w, look, st); w.done(); return; }
  const fine = 2 ** (Math.ceil(Math.log2(k) * 2) / 2), ang = Math.round(st.pitch / 5) * 5, el = Math.round(st.elevator / 5.5) * 5.5, R = 215;
  const pic = keep(["pic", fine.toFixed(3), ang, el, Math.round(s.yaw), Math.round(s.tip + (env.tall ? s.high : 0))].join(), () => {
    const c = new OffscreenCanvas(Math.ceil(2 * R * fine), Math.ceil(2 * R * fine)), ctx = c.getContext("2d"); ctx.setTransform(fine, 0, 0, fine, R * fine, R * fine);
    const pen = new Pen(ctx, { ...env, ctx, px: g.px, view: [-R, -R, R, R] }), v = eye(s, pen, env); airplane(v, look, { ...st, at: [0, 0, 0], pitch: ang, elevator: el, prop: 40 }); v.done(); return c;
  });
  g.with({ at: [x, y], rot: rad(st.pitch - ang) }, () => { g.ctx.imageSmoothingQuality = "high"; g.ctx.drawImage(pic, -R, -R, 2 * R, 2 * R); });
}

const ANGLES = [-2, 3, 8, 13], FLAPS = [0, -11, -22], cw = 55, ct = 35.5;
const blend = (name, list, v, make) => { const k = clamp((v - list[0]) / (list[1] - list[0]), 0, list.length - 1.001), i = Math.floor(k), at = (j) => keep(name + j, () => even(make(list[j]), N)); return mixed(at(i), at(i + 1), k - i); };
const wingFlow = (a) => flow({ chord: cw, alpha: a }), tailFlow = (e) => flow({ chord: ct, alpha: -1, thick: 0.1, camber: 0, flap: e, hingeAt: 0.58, wash: 0.5 });

export default {
  ask: "How does a flap on the tail lift an airplane's nose?",
  live: true, still: 0.7,
  opening: { yaw: -20, tip: 12, pull: 5, fly: 0, level: 1, nose: 0, flap: 0, rock: 0, cut: 1, cutTail: 1, air: 0, tailAir: 0, wag: 0, mark: 0, arcs: 0, down: 0, lift: 0, trail: 0, pulls: 0, high: 0, sky: 0 },
  frame: [-190, -120, 420, 240], tall: [-150, -190, 360, 360],
  title: { set: { fly: 6.05, trail: 14000, level: 0, tip: 7 }, frame: [-1490, -2250, 2130, 2540], tall: [-1310, -2700, 1660, 3200], at: "c", room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1], low: { at: "tl", frame: [-2700, -2250, 2130, 2540] } },
  beats: [
    { say: "In the air, an airplane balances around one point, close to its wings. It can tip around that point like a seesaw.", set: { mark: 1, rock: 1, sky: 1, high: 20 }, frame: [-178, -98, 380, 194], tall: [-160, -190, 346, 350] },
    { say: "The tail is a small wing, far out behind that point. Along its back edge runs a flap on a hinge, called the elevator.", set: { yaw: -38, tip: 44, wag: 1 }, frame: [45, 0, 185, 120], tall: [62, -20, 140, 200], at: "br" },
    { say: "Raise the elevator and the air leaves the tail heading up. Throwing air up pushes the tail down.", set: { cutTail: 0.5, tailAir: 1, flap: -22, down: 1 }, frame: [88, -36, 130, 80], tall: [108, -60, 88, 120], at: "bl" },
    { say: "Down goes the tail, up comes the nose.", size: "l", set: { flap: -22, nose: 12, down: 1, mark: 1, arcs: 1, tailAir: 2, sky: 1, high: 8 }, frame: [-205, -178, 440, 290], tall: [-164, -200, 345, 360], tallRoom: [0, 0.14, 1, 0.94], room: [0, 0.03, 1, 1], at: "tr" },
    { say: "Now the wing meets the air at a steeper angle. It throws more air down, and the air pushes the wing up much harder.", set: { level: 0, cut: 0.5, air: 1, lift: 1, tailAir: 2 }, frame: [-165, -118, 270, 190], tall: [-120, -135, 170, 230], at: "bl" },
    { say: "That bigger push bends the whole path upward, and the airplane climbs.", set: { level: 0, fly: 1.42, trail: 14000, air: 2, tailAir: 2, lift: 1, pulls: 1 }, frame: [-1420, -1150, 2000, 1380], tall: [-1340, -1420, 1500, 1800], at: "tr" },
    { say: "In a fast stunt plane, keep the elevator up and the climb goes over the top and all the way around. The small push on the tail tips the wing, and the big push on the wing bends the path.", set: { level: 0, fly: 6.05, trail: 14000, air: 2, tailAir: 2, lift: 1, pulls: 1 }, frame: [-1420, -2190, 1800, 2440], tall: [-1390, -2150, 1740, 2330], at: "l" },
  ],
  play: { say: "Pull up on the second airplane, or push it down, and the rest of the flight follows. Close the loop, then make it as small as you can.", at: "br", set: { level: 0, pull: 3.9, fly: 6.05, trail: 14000, lift: 1, pulls: 1, air: 2, tailAir: 2 }, frame: [-1900, -2290, 2500, 2780], tall: [-1500, -2500, 1800, 2900] },
  handles: [{ key: "pull", min: -0.4, max: 5.6, label: "How hard the wing pushes, in airplane weights", from: 8, value: (s) => `The wing pushes with ${s.pull.toFixed(1)} times the weight of the airplane, and ${s.pull < 0.9 ? "it dives" : s.pull < 1.15 ? "it flies level" : when(s.pull, s.fly).a < TAU - 0.01 ? "it climbs, but does not get all the way around" : `it flies a loop ${Math.round(top(s.pull) / 40)} meters high`}`, at: (s, env) => eye(s, null, env).p(craft(s.pull, 2 * STEP).at) }],
  draw(g, s, env) {
    const { look, t = 0 } = env, w = eye(s, g, env), n = s.pull, P = ([x, z]) => w.p([x, 0, z]);
    for (const [x, y, k, seed] of [[640, -1560, 560, 4], [-1950, -420, 520, 1], [-3300, -1500, 640, 7]]) if (near(env, x - k, y - k, x + k, y + k)) cloud(g, look, [x + 0.05 * k * Math.sin(t * 0.1 + seed), y], k, { seed });
    if (s.sky > 0.01) for (const [x, y, k, seed] of env.tall ? [[120, -150, 150, 4], [-120, 92, 120, 1]] : [[78, -72, 88, 4], [-150, -62, 74, 1], [244, 114, 150, 7]]) cloud(g, look, [x + 7 * Math.sin(t * 0.22 + seed) + 1500 * (1 - s.sky), y], k, { seed });
    // the push of the wing on each airplane, square to its path and to one scale: EACH units for every weight of the airplane
    const pull = (at, p, k) => { const l = EACH * p.m * (p.v / V) ** 2 * k, u = [Math.sin(p.a), Math.cos(p.a)], c = l < 0 ? -28 : 28, a = w.p([at[0] + u[0] * c, 0, at[2] + u[1] * c]), b = w.p([at[0] + u[0] * (c + l), 0, at[2] + u[1] * (c + l)]); push(g, look, a, [b[0] - a[0], b[1] - a[1]], { thick: 30 }); };
    // where it has been
    if (s.trail > 1) {
      const long = 14000 * (s.trail / 14000) ** 2, back = long / V, t0 = Math.max(-3.2, s.fly - back), M = Math.max(12, Math.ceil((s.fly - t0) * 34)), pts = range(M + 1, (i) => when(n, lerp(t0, s.fly, i / M))), H = 34;
      const off = (k) => pts.map((p) => [p.x + k * H * Math.sin(p.a), p.z + k * H * Math.cos(p.a)]);
      stream(g, look, lay(sheet(off(1), off(-1), { w: 2 * H, pace: (u) => pts[Math.min(M, Math.round(u * M))].v / V }), P), { t, weight: 1.9, gap: 150, long: 62, speed: 300 });
      const aside = 1.3 * Math.max(0, 5000 - long); // the ones still to come wait off the page
      const ghosts = range(20, (i) => i - 4).filter((i) => i * STEP < s.fly - 0.02).map((i) => { const st = craft(n, i * STEP); if (i < 0) st.at[0] += aside; return [st, i * STEP]; });
      for (const [st, tt] of ghosts) g.with({ alpha: part(s.fly - tt, 0.02, 0.2) }, () => photo(g, w, look, st, env, s)); // the one the airplane is about to cover goes first
      if (s.pulls > 0.01) for (const [st, tt] of ghosts) pull(st.at, tt < 0 ? { a: 0, v: V, m: 1 } : when(n, tt), phase(s.pulls, 0.45, 1));
    }
    const p = when(n, s.fly), m = lerp(s.fly <= 0 ? n : p.m, 1, s.level), pitch = (p.a * 360) / TAU + aoa(m) + s.nose + 7 * s.rock * Math.sin(t * 1.3), flap = flapFor(m) + s.flap + 20 * s.wag * Math.sin(t * 1.7);
    const st = { at: [p.x, 0, p.z], pitch, elevator: flap, cut: s.cut, cutTail: s.cutTail, blur: 1, prop: t * 230 + s.fly * 700 }, Q = pose(w, st), O = w.p(st.at), at = (r, a) => w.p([st.at[0] + r * Math.cos(a), 0, st.at[2] + r * Math.sin(a)]);
    if (s.arcs > 0.01) g.line([at(-190 * s.arcs, 0), at(250 * s.arcs, 0)], { stroke: look.ink, width: 1.2, dash: [7, 6], alpha: 0.7 });
    airplane(w, look, st); w.done();
    const air = (k, here, f, o) => { if (k > 0.3 && k < 1.3) stream(g, look, lay(strokes(f(), k), ([x, y]) => w.p([here.at[0] + x, here.at[1], here.at[2] - y])), { t, ...o }); };
    const saw = (cut, name, chord, f, k) => { if (cut > 0.985) return; const c = cutAt(Q, cut, name); w.decal(c.at, [1, 0, 0], [0, 0, -1], () => g.with({ alpha: part(cut, 0.985, 0.9), scale: c.chord / chord }, () => slice(g, look, f(), k))); w.done(); };
    const wingAt = cutAt(Q, 0.5), tailAt = cutAt(Q, 0.5, "tail");
    air(s.tailAir, tailAt, () => blend("tail", FLAPS, flap, (e) => tailFlow(e).bands({ x0: -260, x1: 300, w: 4.4 })), { weight: 0.36, gap: 42, long: 17, speed: 70 });
    air(s.air, wingAt, () => blend("wing", ANGLES, pitch, (a) => wingFlow(a).bands({ x0: -420, x1: 420, w: 7 })), { weight: 0.55, gap: 60, long: 24, speed: 110 });
    saw(s.cutTail, "tail", ct, () => tailFlow(flap), { hinge: true }); saw(s.cut, "wing", cw, () => wingFlow(pitch));
    const arrow = (from, up, o) => { const a = w.p(from), b = w.p([from[0], from[1], from[2] + up]); push(g, look, a, [b[0] - a[0], b[1] - a[1]], o); };
    if (s.lift > 0.01) { const far = phase(s.pulls, 0, 0.5); if (far < 0.99) arrow(wingAt.at, s.lift * (1 - far) * PUSH * AREA.wing * cl(m), { thick: 10 }); pull(st.at, { ...p, m }, phase(s.pulls, 0.45, 1)); }
    if (s.down > 0.01) arrow([tailAt.at[0], tailAt.at[1], tailAt.at[2] - 1], s.down * PUSH * AREA.tail * (0.055 * flap - 0.09), { thick: 9 });
    // the balance point, with the mark engineers use for it, and the way each end has swung
    if (s.arcs > 0.01 && Math.abs(pitch) > 1) for (const [r, a0] of [[136, Math.PI], [222, 0]]) { const a1 = a0 - rad(pitch), L = range(24, (i) => at(r, lerp(a0, a1, i / 23))); g.line(L, { stroke: look.ink, width: 1.6, alpha: s.arcs }).arrow(L[20], L[23], { stroke: look.ink, width: 1.6, head: 9, alpha: s.arcs }); }
    if (s.mark > 0.01) { const c = w.p(Q.pt([0, -25, 5])), r = 10.5 * s.mark; g.circle(c, r, { fill: look.cream, stroke: look.edge, width: 1.6 }); for (const q of [0, 1]) g.wedge(c, r, -rad(pitch) * -1 + q * Math.PI, q * Math.PI + rad(pitch) + Math.PI / 2, { fill: look.ink }); g.circle(c, r, { stroke: look.edge, width: 1.6 }); }
  },
  notes: {
    answer: "The elevator does not lift the nose directly. Raising it throws air upward off the tail, which pushes the tail down. The airplane tips around its balance point like a seesaw, so the nose comes up. The wing then meets the air at a steeper angle, pushes harder, and bends the flight path upward. Tipping the nose up or down is called pitch.",
    meet: [
      ["A door", "It is easy to push at the handle and hard to push beside the hinge. The tail sits far from the balance point for the same reason: out there a small push is enough."],
      ["Takeoff", "The nose wheel leaves the runway first. The tail has been pushed down to tip the wing up, and a moment later the wing lifts the whole airplane."],
      ["A paper airplane", "Bend the back edge of the wings up a little and it stops diving. You have given it an elevator."],
      ["The first airplane", "The Wright brothers put their elevator out in front of the wings, where it had to push up to raise the nose."],
    ],
    number: ["15°", "About the steepest angle at which an ordinary wing still gains lift. It is measured from the oncoming air, so a nose that points straight up can still be fine. Past it the air lets go of the wing, and the push drops."],
    wrong: ["The elevator pushes the airplane up.", "To climb, it pushes the tail down. That tips the wing, and the wing does the lifting."],
    about: { name: "Elevator (aeronautics)", wiki: "https://en.wikipedia.org/wiki/Elevator_(aeronautics)" }, see: ["flight/angle-of-attack", "flight/roll", "motion/center-of-mass"],
  },
};
