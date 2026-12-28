import { clamp, hash, lerp, phase, polar, rad, range, unit } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { airplane, cloud, even, flow, liftAt, mixed, near, push, section, slice, stalled, stream, wake } from "./parts.mjs";
import look0 from "./look.mjs";
import { plank } from "./_airfoil.mjs";

// Yarn taped to a wing shows what the air is doing, as it does in real flight tests. The near end is the body end, where a straight wing stalls first.
const CH = 400, SPAN = 900, LAG = 6.5, SEC = section(0.13, 0.045, 161), wing = (a) => flow({ chord: CH, alpha: a });
const kept = new Map(), solved = (i, tall) => { const k = `${i}${tall}`; if (!kept.has(k)) kept.set(k, even(wing(i).bands({ x0: -1000, x1: 1300, w: tall ? 32 : 24 }), 220)); return kept.get(k); };
const airAt = (a, tall) => { const i = Math.floor(a + 1e-4), u = a - i; return u < 0.004 ? solved(i, tall) : mixed(solved(i, tall), solved(i + 1, tall), u); };
const breakAt = (a) => { const q = stalled(a); return q < 0.001 ? 1.04 : lerp(1.04, SEC[Math.round(66 * q ** 0.7)][0], phase(q, 0, 0.12)); }; // how far back the air lets go, 0 front to 1 back
const topZ = (u) => { for (let i = 1; i < 81; i++) if (SEC[i][0] <= u) return lerp(SEC[i][1], SEC[i - 1][1], (u - SEC[i][0]) / (SEC[i - 1][0] - SEC[i][0] || 1)); return 0; };
const US = [0.09, 0.23, 0.37, 0.51, 0.65, 0.79], rowAt = (r) => 32 + r * 76, loose = (tilt) => range(72, (i) => US[i % 6] + 0.02 > breakAt(tilt - (LAG * rowAt(Math.floor(i / 6))) / SPAN)).filter(Boolean).length; // six pieces in each of twelve rows
const PEAK = Math.max(...range(200, (i) => liftAt(i / 10))), LIFT = 105;

// The flight: an airplane whose nose is held up too long, stepped through its real equations of motion (30 m/s, engine running). Tilt is the only thing the pilot changes.
const FLIGHT = (() => {
  const v1 = 30, G = 9.81, c1 = liftAt(4), out = []; let v = v1, ga = 0, x = 0, z = 0;
  for (let i = 0; i <= 1360; i++) {
    const t = i / 100, a = 4 + 17 * phase(t, 1, 7) - 18 * phase(t, 8, 9.4) + 5 * phase(t, 9.6, 11), q = (v / v1) ** 2 / c1, cl = liftAt(a), cd = 0.03 + 0.05 * cl * cl + 0.25 * stalled(a);
    out.push({ x, z, a, ga: (ga * 180) / Math.PI });
    v += (-G * q * cd - G * Math.sin(ga) + G * 0.09) * 0.01; ga += ((G * q * cl - G * Math.cos(ga)) / v) * 0.01; x += v * Math.cos(ga) * 0.01; z += v * Math.sin(ga) * 0.01;
  }
  return out;
})();
/** The page point and the tilt at step i. The nose points left, so the airplane flies to the left. The flight hangs under the wing, lower on a phone, whose view is tall enough to show both. */
const where = (i, tall) => { const p = FLIGHT[clamp(Math.round(i), 0, FLIGHT.length - 1)]; return { p: [1000 - p.x * 7, (tall ? 1170 : 890) - p.z * 7], a: p.a, pitch: p.ga + p.a }; };

export default {
  ask: "Why does a wing lose lift when it tilts too far?",
  live: true, still: 0.8,
  opening: { yaw: 0, pitch: 0, tilt: 4, air: 0, comb: 0, drop: 0, fly: 0 },
  frame: [-260, -190, 640, 330], tall: [-190, -280, 440, 560],
  title: { set: { yaw: -40, pitch: 46, tilt: 19 }, frame: [-95, -590, 980, 680], tall: [-130, -600, 520, 800], at: "br", room: [-0.09, -0.03, 0.91, 0.97] },
  beats: [
    { say: "Pieces of yarn are taped along the top of this wing. The air combs them straight back, so they show where it goes.", at: "tl", set: { yaw: -52, pitch: 50 }, frame: [40, -390, 560, 350], tall: [40, -470, 330, 440] },
    { say: "From the side, at a small tilt, the red stream follows the top all the way to the back edge.", at: "bl", set: { tilt: 8, air: 1 }, frame: [-250, -120, 660, 280], tall: [-150, -230, 430, 500] },
    { say: "Right against the skin the air rubs and slows down. The shorter the arrow, the slower the air. (This slow layer is drawn thicker than it is.)", at: "tr", set: { tilt: 11, air: 1, comb: 1 }, frame: [105, -72, 200, 125], tall: [110, -90, 150, 190] },
    { say: "Toward the back edge the pressure rises, so the air is pushing uphill. Tilt more and the hill gets steeper. The slow air stops, then runs backward.", at: "tr", set: { tilt: 17, air: 1, comb: 1 }, frame: [105, -72, 200, 135], tall: [110, -85, 150, 200] },
    { say: "The backward air pries the stream off the wing.", size: "l", at: "tl", set: { tilt: 20, air: 1 }, frame: [-150, -190, 640, 330], tall: [-130, -260, 440, 520] },
    { say: "This is a stall. The wing still turns some air down, but much less, so it loses about a third of its lift. The dashed arrow is what it had at 15 degrees.", at: "l", set: { tilt: 20, air: 1, drop: 1 }, frame: [-330, -260, 640, 440], tall: [-200, -330, 480, 620] },
    { say: "Hold the nose up too long and the airplane slows, stalls and drops, with its engine running the whole time. The numbers show how far the wing tilts against the air.", at: "bl", set: { tilt: 20, air: 1, fly: 0.6 }, frame: [-470, 500, 1040, 500], tall: [-460, 740, 730, 620] },
    { say: "Lower the nose, and the lift comes back. At a small tilt even the slow air by the skin gets to the back edge, so the stream holds on and the wing turns it down again.", at: "tl", set: { yaw: -42, pitch: 42, tilt: 17, air: 0, fly: 1 }, frame: [-1550, 500, 1460, 640], tall: [-1410, 880, 1010, 760] },
  ],
  play: { say: "Push the back edge down until all the yarn has let go. It starts at this end, the one by the body.", at: "tl", set: { yaw: -42, pitch: 42, tilt: 17, air: 0, comb: 0, drop: 0, fly: 1 }, frame: [-170, -560, 1000, 800], tall: [-140, -540, 540, 820], room: [0, 0, 1, 1] },
  handles: [{ key: "tilt", min: 0, max: 28, label: "Tilt of the wing, in degrees", from: 9, value: (s) => `${Math.round(s.tilt)} degrees. ${loose(s.tilt)} of 72 pieces of yarn have let go`, at: (s, env) => { const w = space({ px: 1, look: env.look ?? look0 }, { yaw: s.yaw, pitch: s.pitch }), a = rad(s.tilt); return w.p([0.7 * CH * Math.cos(a), 0, -0.7 * CH * Math.sin(a)]); } }],
  thumb: 0, strip: [0, 4, 5, 8],
  draw(g, s, env) {
    const { look, t, tall } = env;
    for (const [x, y, w, sd] of (tall ? [[-390, 560, 320, 2], [520, 1700, 360, 9], [-330, 1530, 340, 4]] : [[170, 398, 320, 2], [-320, 1240, 340, 4]])) if (near(env, x - w, y - w, x + w, y + 20)) cloud(g, look, [x, y], w, { seed: sd });
    if (near(env, -1700, 400, 1400, 1620) && s.fly > 0.001) flight(g, look, env, s.fly, t);
    if (!near(env, -1100, -900, 1400, 640)) return;
    const f = wing(s.tilt), w = space(g, { yaw: s.yaw, pitch: s.pitch }), solid = Math.max(Math.abs(s.yaw), s.pitch) > 0.05;
    if (solid) { plank(g, w, look, f, { span: SPAN, ribs: 6, tape: 10 }); yarn(g, w, look, s.tilt, t); }
    const flat = () => {
      if (s.air > 0.001) g.with({ clip: [[-1100, -700], [lerp(-1000, 1400, s.air), -700], [lerp(-1000, 1400, s.air), 700], [-1100, 700]] }, () => { stream(g, look, airAt(s.tilt, tall), { t, weight: 1.1, marks: 1 - s.comb }); wake(g, look, f, t, s.air); });
      slice(g, look, f);
      if (s.comb > 0) comb(g, look, f, s.tilt, s.comb);
      if (s.drop > 0) {
        const a = f.put([0.3, topZ(0.3)]), P = PEAK * LIFT, L = f.cl * LIFT, u = phase(s.drop, 0, 0.6), h = lerp(P, L, phase(s.drop, 0.45, 1));
        const q = 26, o = [[-q / 2, 0], [-q / 2, -P + 44], [-q * 1.15, -P + 44], [0, -P], [q * 1.15, -P + 44], [q / 2, -P + 44], [q / 2, 0]].map(([x, y]) => [a[0] + x, a[1] + y]);
        g.line(o, { stroke: look.ink, width: 1.8, dash: [6, 5], alpha: phase(s.drop, 0.4, 0.6) }); push(g, look, a, [0, -h * u], { thick: q });
        g.label("Lift", [a[0] + 36, a[1] - L * 0.78], { size: 17, anchor: "start", alpha: phase(s.drop, 0.7, 1) });
      }
    };
    if (solid) { w.decal([0, 0, 0], [1, 0, 0], [0, 0, -1], flat); w.done(); } else flat();
  },
  notes: {
    answer: "A wing lifts because the air follows its curved top and leaves heading down. On this wing, past a tilt of about 15 degrees, the slow air next to the skin can't push on toward the back edge. It stops, runs backward, and pries the stream off. Less air is turned down, and the lift drops. That is a stall.",
    meet: [["Birds landing", "As it comes in to land, a bird tilts its wings very steeply and stalls them on purpose. Watch the small feathers on top lift up."], ["Stall horns", "Many small airplanes have a horn that sounds a little before the wing stalls. In some, the air at the front edge sucks the note out of a reed."], ["Golf balls", "The dimples stir the slow air at the skin, so the stream hangs on longer around the back. A smooth ball flies only about half as far."], ["Paper airplanes", "Throw one nose up and it climbs, slows, stops and drops its nose. That is a stall, and the dive that follows is the recovery."]],
    number: ["41%", "How much faster an airplane must fly to avoid a stall in a level turn banked at 60 degrees, where its wings have to hold up twice the weight."],
    wrong: ["A stall means the engine has quit.", "Only the wing has stalled. It can happen with the engine at full power, at any speed, whenever the wing meets the air at too steep a tilt."],
    about: { name: "Stall", wiki: "https://en.wikipedia.org/wiki/Stall_(fluid_dynamics)" }, see: ["flight/angle-of-attack", "flight/airfoil", "flight/pitch", "motion/free-fall"],
  },
};

// Rows of yarn. In front of the line where the air lets go, a piece lies along the skin. Behind it, the air runs backward and in circles and the yarn goes with it.
function yarn(g, w, look, tilt, t) {
  const a = rad(tilt), ca = Math.cos(a), sa = Math.sin(a), page = (x, y, z) => { const X = (x - 0.3) * CH, Z = z * CH; return w.p([X * ca + Z * sa, y, Z * ca - X * sa]); };
  const us = US, dark = [], body = [], light = [], tape = [];
  for (let r = 11; r >= 0; r--) {
    const y = rowAt(r), edge = breakAt(tilt - (LAG * y) / SPAN);
    us.forEach((u, j) => {
      const n = r * 7 + j, z = topZ(u), sl = (topZ(u + 0.02) - topZ(u - 0.02)) / 0.04, T = unit([1, sl]), wild = phase(u + 0.06, edge - 0.02, edge + 0.1), ph = hash(n, 3) * 6.28, sp = 5 + 4 * hash(n, 8);
      const lift = wild * (0.5 + 0.4 * Math.sin(t * sp + ph)), swing = wild * (1.1 * Math.sin(t * sp * 0.63 + ph * 2) + (hash(n, 5) < 0.5 ? -1 : 1) * (0.8 + 1.1 * hash(n, 12))) + 0.05 * Math.sin(t * 14 + ph) * (1 - wild);
      let q = [u, y / CH, z + 0.006]; const pts = [q], h = 0.0215;
      for (let i = 1; i <= 6; i++) { const c = i / 6, th = lift * c ** 0.6 * 1.25, ps = swing * c ** 0.8 * 1.25, k = Math.cos(th), d = [T[0] * k * Math.cos(ps) - T[1] * Math.sin(th), k * Math.sin(ps), T[1] * k * Math.cos(ps) + T[0] * Math.sin(th)]; q = [q[0] + d[0] * h, q[1] + d[1] * h, Math.max(q[2] + d[2] * h, wild < 0.02 ? topZ(q[0] + d[0] * h) + 0.006 : -9)]; pts.push(q); }
      const l = pts.map((p) => page(p[0], p[1] * CH, p[2])); dark.push(l); body.push(l); light.push(l.map((p) => [p[0] - 0.8, p[1] - 1.1]));
      const c = (dx, dy) => page(u + dx, y + dy, topZ(u + dx) + 0.004); tape.push([c(-0.011, -8), c(0.011, -8), c(0.011, 8), c(-0.011, 8)]);
    });
  }
  g.line(body.map((l) => l.map((p) => [p[0] + 3, p[1] + 5])), { stroke: look.wood, thick: 6, alpha: 0.45, cap: "round" });
  g.line(dark, { stroke: look.edge, thick: 6.4 + 2 * g.px, cap: "round" }).line(body, { stroke: look.stream, thick: 6.4, cap: "round" }).line(light, { stroke: shade(look.stream, 0.4), thick: 1.7, cap: "round", dash: [3.2, 3.4] });
  for (const p of tape) g.poly(p, { fill: look.cream, stroke: look.edge, width: 0.9 });
}
// How fast the air moves at each height over the skin (Pohlhausen's profiles for a boundary layer). Rising pressure makes the shape number fall, and at -12 the lowest air stands still.
function comb(g, look, f, tilt, k) {
  const edge = breakAt(tilt), gap = f.wake ? f.wake.depth : () => 0;
  [0.5, 0.68, 0.86].forEach((u, j) => {
    const p = f.put([u, topZ(u)]), a = f.put([u - 0.02, topZ(u - 0.02)]), b = f.put([u + 0.02, topZ(u + 0.02)]), d = unit([b[0] - a[0], b[1] - a[1]]), n = [d[1], -d[0]], shape = clamp(lerp(5, -12, (u - 0.2) / (edge - 0.2)), -34, 6), H = 22 + gap(p[0]) * 1.05, e = phase(k, 0.09 * j, 0.55 + 0.09 * j);
    const speed = (h) => 2 * h - 2 * h ** 3 + h ** 4 + (shape / 6) * h * (1 - h) ** 3, at = (h) => { const L = speed(h) * 48 * e; return [p[0] + n[0] * h * H + d[0] * L, p[1] + n[1] * h * H + d[1] * L]; };
    if (e <= 0.01) return;
    g.poly([p, ...range(21, (i) => at(i / 20)), [p[0] + n[0] * H, p[1] + n[1] * H]], { fill: look.cream, alpha: 0.96, stroke: look.edge, width: 1.2 });
    range(5, (i) => { const h = [0.09, 0.24, 0.45, 0.72, 1][i], from = [p[0] + n[0] * h * H, p[1] + n[1] * h * H], to = at(h), L = Math.hypot(to[0] - from[0], to[1] - from[1]); if (L > 0.8) g.arrow(from, to, { stroke: speed(h) < 0 ? shade(look.stream, -0.2) : look.ink, width: 2.6, head: Math.min(12, (L / g.px) * 0.6) }); });
  });
}
// The airplane on its path. It leaves a copy of itself behind at four moments, and a trail of the air it has passed through.
function flight(g, look, env, fly, t) {
  const at = (i) => where(i, env.tall), end = fly * (FLIGHT.length - 1), S = 0.95, P = range(Math.floor(end / 10) + 1, (i) => at(i * 10)), last = at(end); P.push(last);
  const off = (i, d) => { const a = P[Math.max(0, i - 1)].p, b = P[Math.min(P.length - 1, i + 1)].p, u = unit([b[0] - a[0], b[1] - a[1] || 1e-6]); return [P[i].p[0] + u[1] * d, P[i].p[1] - u[0] * d]; };
  let run = []; const runs = [run]; P.forEach((p, i) => { if (stalled(p.a) < 0.45) run.push(i); else if (run.length) runs.push((run = [])); });
  for (const r of runs) if (r.length > 1) [[-21, -7, look.cream], [-7, 7, look.stream], [7, 21, look.haze]].forEach(([a, b, c]) => g.poly([...r.map((i) => off(i, a)), ...[...r].reverse().map((i) => off(i, b))], { fill: c, stroke: shade(c, -0.4), width: 0.8 }));
  // where the wing has let go, the trail is curls
  for (let i = 0; i < FLIGHT.length; i += 21) { if (i > end || stalled(FLIGHT[i].a) < 0.45) continue; const q = at(i).p, n = i / 21, up = n % 2 ? 1 : -1, r = 25 * phase(end - i, 0, 90) * (0.8 + 0.4 * hash(i, 2)), c = [q[0], q[1] + up * 17]; if (r < 0.6) continue; for (const arm of [0, Math.PI]) g.line(range(24, (m) => polar(r * (1 - m / 28) ** 0.8, up * m * 0.2 + arm + t * 1.6 * up, c)), { stroke: arm ? look.cream : look.stream, thick: 4.6, cap: "round" }); }
  const stops = [60, 400, 800, 1030].filter((i) => i < end - 25), plane = (q, turn) => { if (!near(env, q.p[0] - 125, q.p[1] - 125, q.p[0] + 125, q.p[1] + 125)) return; const w = space(g, { yaw: -12, pitch: 7, at: q.p }); airplane(w, look, { scale: S, pitch: q.pitch, prop: turn, blur: 0.7 }); w.done(); };
  for (const i of stops) plane(at(i), i);
  plane(last, t * 700);
  for (const i of [...stops, end]) { const q = at(i), under = i < 700 || (i === end && end < 790), al = i === end ? phase(end, 40, 90) : phase(end - i, 25, 80); g.label(`${Math.round(q.a)}°`, [q.p[0] + (under ? 34 : 0), q.p[1] + (under ? 108 : -92)], { size: 18, bold: true, alpha: al }); }
}
