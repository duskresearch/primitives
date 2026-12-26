// The helicopter hangs still and its wings do the moving. One ring around the shaft tilts every blade, and the circle of blades always leans the way the ring leans.
import { P as between, TAU, clamp, lerp, phase, rad, range } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { cloud, flow, hull, lay, liftAt, near, pose, push, round, section, skin, slice, stream } from "./parts.mjs";

// ---- A light helicopter: 1,500 kg, three blades, 10.2 m across, so R is 204 units. It turns clockwise seen from above, as French ones do.
// x runs to the tail, y to the right side, z up, and the middle of the rotor head is at zero.
const R = 204, C = 20, ROOT = 36, HR = 22, RING = -31, CUT = 132, WARP = 6, CONE = rad(2.2);
/** Blade angle for a push of k times the weight: blade element and momentum theory for this rotor (solidity 0.094, thrust coefficient 0.004 at k = 1). */
const bite = (k) => 3 * (0.015 * k + 0.0224 * Math.sqrt(Math.max(0, k)));
const SEC = section(0.13, 0.045, 41), F = flow({ at: [0, 0], chord: C, alpha: (bite(1) * 360) / TAU + WARP * (0.75 - CUT / R) }), AIR = F.bands({ x0: -150, x1: 150, w: 4.8 });
// The air a hovering rotor pulls in and throws down. Its speed on the way is known exactly, so the width follows: the same air passes every level.
const N = 165, pull = (z) => { const d = -z / R; return 1 + d / Math.sqrt(1 + d * d); }, half = (z) => R / Math.sqrt(pull(z));
const ZS = range(N + 1, (i) => lerp(3.3 * R, -3.3 * R, i / N)), edge = (f) => ZS.map((z) => [f * half(z), z]);
const COLUMN = range(6, (i) => { const c = edge(-1 + (i + 0.5) / 3), T = [0]; for (let k = 1; k <= N; k++) T.push(T[k - 1] + (ZS[k - 1] - ZS[k]) / pull(ZS[k])); return { a: edge(-1 + i / 3), b: edge(-1 + (i + 1) / 3), c, T }; });
/** The first part of a piece of air, u from 0 to 1. It is cut between steps, so it grows without jumps. */
const grown = (piece, u) => { const to = (L, mid) => { const q = clamp(u) * (L.length - 1), i = Math.min(L.length - 2, Math.floor(q)); return [...L.slice(0, i + 1), mid(L[i], L[i + 1], q - i)]; }; return piece.map((c) => ({ a: to(c.a, between), b: to(c.b, between), c: to(c.c, between), T: to(c.T, lerp) })); };
const CABIN = [[-108, 0.6, -84, -88], [-100, 17, -64, -103], [-82, 31, -50, -116], [-52, 38, -43, -122], [-20, 38, -42, -122], [6, 35, -46, -119], [22, 27, -56, -110], [28, 1, -78, -88]];

/** Everything that follows from the numbers, for the drawing and for the grips. */
function rig(s, g) {
  const w = space(g, { yaw: s.yaw, pitch: s.pitch }), L = rad(s.lean), at = [-s.lean * 3 * s.free, 0, (s.push - 1) * 62 * s.free], Q = pose(w, { at, pitch: -0.35 * s.lean });
  const tau = 0.65 * L, th = bite(s.push) * s.big, up = [-Math.sin(L), 0, Math.cos(L)], P = (q) => w.p(Q.pt(q));
  return { w, at, Q, P, L, tau, th, up, rim: (a, r = R) => { const b = CONE * Math.min(1, s.push) + tau * Math.cos(a); return [r * Math.cos(a) * Math.cos(b), -r * Math.sin(a) * Math.cos(b), r * Math.sin(b)]; }, tip: [at[0] + up[0] * (10 + 118 * s.push), 0, at[2] + up[2] * (10 + 118 * s.push)] };
}
/** One blade at angle a around the circle (0 is over the tail). Its front edge is tilted up by th. */
function bladeAt(look, r, a, to) {
  const th = r.th + r.tau * Math.cos(a + TAU / 4), b = Math.asin(clamp(r.rim(a, 1)[2], -1, 1)), ca = Math.cos(a), sa = Math.sin(a), er = [ca * Math.cos(b), -sa * Math.cos(b), Math.sin(b)], et = [-sa, -ca, 0], en = [-ca * Math.sin(b), sa * Math.sin(b), Math.cos(b)];
  const put = (q, f, h) => [0, 1, 2].map((i) => q * er[i] + f * et[i] + h * en[i]);
  const S = (u, v) => { const q = lerp(ROOT, to, u), k = q > R - 5 ? 0.72 + 0.28 * Math.sqrt(Math.max(0, 1 - ((q - R + 5) / 5) ** 2)) : q < 46 ? lerp(0.5, 1, phase(q, ROOT, 46)) : 1, c = C * k, t = th + rad(WARP) * (0.75 - q / R), [x, z] = SEC[Math.round(v * 40)], f = (0.3 - x) * c, h = z * c; return put(q, f * Math.cos(t) - h * Math.sin(t), f * Math.sin(t) + h * Math.cos(t)); };
  const horn = range(9, (i) => { const p = lerp(0.15, TAU / 4, i / 8), f = HR * Math.sin(p); return put(HR * Math.cos(p), f * Math.cos(th), f * Math.sin(th)); });
  return { put, horn, skin: { S, us: [0, 0.02, 0.05, ...range(9, (i) => 0.1 + i * 0.1), 0.925, 0.9301, 0.96, 0.98, 0.99, 1], vs: 40, color: (u) => (lerp(ROOT, to, u) > 192 ? look.dope : look.wood), gloss: 0.4, marks: [0.1, 0.17, 0.25].map((v) => ({ uv: range(12, (i) => [0.06 + i * 0.078, v]), width: 0.6, alpha: 0.35 })) } };
}
/** The body: glass cabin, engine, open tail and skids. */
function body(g, look, Q, P, t) {
  const bar = (pts, k = 3, color = look.steel) => { const p = pts.map(P); g.line(p, { stroke: look.edge, thick: k + 2.2 * g.px, join: "round" }).line(p, { stroke: color, thick: k, join: "round" }).line(p.map(([x, y]) => [x - k * 0.12, y - k * 0.2]), { stroke: shade(color, 0.42), thick: k * 0.26, alpha: 0.8 }); };
  const skid = (y) => { for (const x of [-62, 0]) bar([[x, y * 0.62, -112], [x - 2, y, -150]], 3.4); bar([[-112, y, -138], [-104, y, -147], [-92, y, -151], ...range(6, (i) => [-80 + i * 26, y, -152])], 4.6); };
  skid(44);
  const top = (k) => [lerp(20, 236, k), lerp(16, 3, k), lerp(-56, -50, k)], low = (k) => [lerp(20, 236, k), 0, lerp(-104, -62, k)], left = (k) => { const p = top(k); return [p[0], -p[1], p[2]]; };
  range(9, (i) => { bar([top(i / 9), low((i + 0.5) / 9)], 1.5); bar([low((i + 0.5) / 9), top((i + 1) / 9)], 1.5); bar([top(i / 9), left((i + 0.5) / 9), top((i + 1) / 9)], 1.4); });
  bar([top(0), top(1)], 3); bar([low(0), low(1)], 3);
  range(9, (i) => { bar([left(i / 9), low((i + 0.5) / 9)], 1.8); bar([low((i + 0.5) / 9), left((i + 1) / 9)], 1.8); }); bar([left(0), left(1)], 3.2);
  bar([[206, -2, -62], [222, -2, -92], [242, -2, -98], [262, -2, -84]], 2.6); // the hoop that keeps the tail rotor off the ground
  g.poly([[188, -34, -58], [206, -34, -58], [210, 34, -58], [190, 34, -58]].map(P), { fill: look.dope, stroke: look.edge, width: 1.2 });
  skin(g, look, Q, round([[2, 6], [10, 13], [46, 13], [52, 11], [66, 9], [74, 10], [75, 7]], (u) => (u > 0.82 ? look.wood : look.steel), { z: -44, marks: [0.34, 0.5].map((u) => ({ uv: range(41, (i) => [u, i / 40]), width: 0.8 })) }));
  const glass = mix(look.haze, look.cream, 0.34), door = (u) => ({ uv: range(30, (i) => [u, (i / 29) * 1]), width: 1.7, color: look.steel, alpha: 1 });
  skin(g, look, Q, hull(look, CABIN, { nu: 42, nv: 40, color: (u, v) => (u > 0.72 || (v > 0.575 && v < 0.925) ? look.dope : glass), gloss: 0.7, marks: [door(0.3), door(0.5), door(0.715), ...[0.575, 0.925].map((v) => ({ uv: range(40, (i) => [i / 54, v]), width: 1.6, color: look.steel, alpha: 1 })), { uv: range(40, (i) => [i / 54, 0.25]), width: 1.7, color: look.steel, alpha: 1 }] }));
  // someone is flying it
  const h = P([-46, -8, -66]), q = (x, y) => [h[0] + x, h[1] + y]; g.with({ alpha: 0.5 }, () => g.poly("M" + q(-9, 22).join() + "C" + [q(-9, 10), q(-4, 8), q(1, 8)].join(" ") + "C" + [q(9, 8), q(11, 16), q(11, 31)].join(" ") + "L" + q(-22, 31).join() + "L" + q(-24, 26).join() + "Z", { fill: look.steel }).ellipse(h, 6.8, 7.6, { fill: look.steel }));
  skid(-44);
  const c = P([244, -9, -56]), ring = (r, n = 48) => range(n, (i) => P([244 + r * Math.cos((i / n) * TAU), -9, -56 + r * Math.sin((i / n) * TAU)])), a0 = t * 5.4;
  g.poly(ring(35), { fill: look.cream, alpha: 0.4, stroke: look.edge, width: 0.8 });
  for (const m of [0, Math.PI]) { const a = a0 + m, e = (r, k) => P([244 + r * Math.cos(a) - k * Math.sin(a), -9, -56 + r * Math.sin(a) + k * Math.cos(a)]); g.poly([e(3, 1.4), e(34, 2.6), e(34, -2.6), e(3, -1.4)], { fill: look.wood, stroke: look.edge, width: 1 }).poly([e(28, 2.4), e(34, 2.6), e(34, -2.6), e(28, -2.4)], { fill: look.dope }); }
  g.circle(c, 4, { fill: look.steel, stroke: look.edge, width: 1 });
}

const WHOLE = [-262, -170, 560, 372], HEAD = [-42, -20, 84, 60], HEADT = [-36, -26, 72, 72];
export default {
  ask: "How can a helicopter hang still in the air when an airplane has to keep moving?",
  live: true, still: 0.9,
  opening: { yaw: 24, pitch: 17, push: 1, lean: 0, hold: 0, psi: 62, cut: 0, air: 0, up: 0, disc: 0, climb: 0, was: 0, go: 0, free: 0, mist: 0, big: 1 },
  frame: WHOLE, tall: [-215, -260, 430, 480],
  title: { set: { air: 1 }, frame: [-225, -175, 500, 385], tall: [-222, -270, 440, 470], room: [0.37, 0, 1.04, 1] },
  beats: [
    { say: "The body stays still and the wings do the moving. They go around about six times a second, and the tips pass at close to 700 kilometers an hour, or 430 miles. Here they are slowed down.", at: "l", set: { yaw: 38, pitch: 62, disc: 0.6 }, frame: [-185, -178, 340, 300], tall: [-150, -200, 300, 340] },
    { say: "Cut a blade open and it is a wing. Its front edge is tilted up, so it turns the air downward as it goes by. The air pushes the blade up.", at: "bl", set: { yaw: 0, pitch: 21, hold: 1, psi: 90, cut: 1, mist: 1 }, frame: [-24, 19, 52, 38], tall: [-20, 8, 45, 58] },
    { say: "Together the blades drive a column of air down, about 860 kilograms of it every second. That push holds up the whole helicopter.", at: "r", set: { yaw: 12, pitch: 9, air: 1, up: 1 }, frame: [-240, -200, 520, 440], tall: [-215, -230, 430, 500] },
    { say: "This ring sets the tilt. It sits around the shaft and turns with the blades, and a rod runs up from it to each one. With the ring down, the blades lie flat and push no air.", at: "l", set: { yaw: 24, pitch: 15, push: 0, hold: 1, psi: 124 }, frame: HEAD, tall: HEADT },
    { say: "Slide the ring up and every rod goes up. All three blades tilt, and the helicopter climbs off the ground. The tilt is drawn double, so it shows.", at: "l", set: { yaw: 24, pitch: 15, push: 1.6, big: 2, hold: 1, psi: 124, was: 1 }, frame: HEAD, tall: HEADT },
    { say: "Now lean the ring. Each rod goes up on one side and down on the other, once every turn, and its blade takes the biggest bite of air on the far side.", at: "tl", set: { yaw: 4, pitch: 20, push: 1, lean: 13, psi: 150 }, frame: [-50, -30, 100, 68], tall: [-37, -28, 74, 74] },
    { say: "A blade that takes a bigger bite climbs. A quarter turn later, over the tail, it is at its highest.", at: "br", set: { yaw: 24, pitch: 33, lean: 13, disc: 0.8, climb: 1, psi: 62 }, frame: [-180, -146, 430, 306], tall: [-205, -190, 420, 420] },
    { say: "The whole circle of blades leans the same way as the ring.", size: "l", at: "tl", set: { yaw: 0, pitch: 4, lean: 13, disc: 1, climb: 1, psi: 0 }, frame: [-222, -70, 444, 185], tall: [-128, -100, 350, 300] },
    { say: "The air goes down and a little back, and the helicopter flies ahead. With the circle level it hangs in one place, and its wings still fly, around and around.", at: "r", set: { yaw: 10, pitch: 9, lean: 13, air: 1, up: 1, go: 1 }, frame: [-262, -200, 545, 440], tall: [-225, -230, 440, 500] },
  ],
  play: { say: "Make it fly backward, then make it climb. Lean the circle of blades by its edge, and pull the arrow to push harder.", at: "l", set: { yaw: 14, pitch: 13, lean: 7, air: 1, up: 1, disc: 1, free: 1 }, frame: [-300, -235, 620, 460], tall: [-262, -270, 524, 520] },
  handles: [
    { key: "lean", min: -13, max: 13, label: "Lean of the blades, in degrees", value: (s) => `The circle of blades leans ${Math.abs(Math.round(s.lean))} degrees ${s.lean > 0.5 ? "forward, so it flies ahead" : s.lean < -0.5 ? "back, so it flies backward" : "and hangs still"}`, from: 10, at: (s, env) => { const r = rig(s, env); return r.P(r.rim(0, R + 4)); } },
    { key: "push", min: 0.45, max: 1.6, label: "Push on the air, compared with the weight", value: (s) => `The push is ${s.push.toFixed(1)} times the weight, so it ${s.push > 1.04 ? "climbs" : s.push < 0.96 ? "sinks" : "stays level"}`, from: 10, at: (s, env) => { const r = rig(s, env); return r.w.p(r.tip); } },
  ],
  strip: [0, 2, 5, 9],
  draw(g, s, env) {
    const { look } = env, t = env.t ?? 0, r = rig(s, g), { w, Q, P, at, up } = r, G = g;
    // the blades: 60 degrees a second, or held still at psi while one is cut open
    const turn = ((t * 60 + 60) % 120) - 60, psi = rad(s.psi + (1 - phase(s.hold, 0, 0.4)) * turn), away = phase(s.go, 0, 1);
    for (const [x, y, k, sd] of [[-330, -130, 170, 3], [300, 120, 210, 5]]) if (!env.thumb) cloud(g, look, [x + away * 90 - (sd === 3 ? 180 * s.climb : 0), y], k, { seed: sd });
    // ---- the column of air behind everything
    if (s.air > 0.3) { const X = [Math.cos(r.L), Math.sin(r.L)], on = ([a, z]) => w.p([at[0] + a * X[0] + z * up[0], 0, at[2] + a * X[1] + z * up[2]]); stream(g, look, lay(grown(COLUMN, phase(s.air, 0.3, 1)), on), { t, speed: 105, gap: 118, long: 44, weight: 1.7 }); }
    if (near(env, ...(([x, y]) => [x - 170, y - 10, x + 320, y + 210])(w.p(at)))) body(g, look, Q, P, t);
    // ---- the circle the tips make
    if (s.disc > 0) { const c = range(90, (i) => P(r.rim((i / 90) * TAU))); g.poly(c, { fill: look.cream, alpha: 0.26 * s.disc }).poly(c, { stroke: look.edge, width: 1.1, alpha: 0.7 * s.disc }); }
    // ---- the quarter turn on which a blade climbs, above the circle it would keep if it were level
    if (s.climb > 0.01) { const flat = { ...r, tau: 0 }, L = range(41, (i) => P(r.rim(rad(270 + (82 * s.climb * i) / 40), R + 1))), e = L.at(-1), b = L.at(-4), d = Math.hypot(e[0] - b[0], e[1] - b[1]) || 1, u = [(e[0] - b[0]) / d, (e[1] - b[1]) / d], m = 15 * Math.min(1, s.climb * 3), head = [[e[0] + u[0] * m, e[1] + u[1] * m], [e[0] - u[1] * m * 0.7, e[1] + u[0] * m * 0.7], [e[0] + u[1] * m * 0.7, e[1] - u[0] * m * 0.7]]; g.poly(range(90, (i) => { const a = (i / 90) * TAU; return P([R * Math.cos(a) * Math.cos(CONE), -R * Math.sin(a) * Math.cos(CONE), R * Math.sin(CONE)]); }), { stroke: look.edge, width: 1.2, dash: [6, 5], alpha: 0.7 * s.climb }).line(L, { stroke: look.edge, thick: 8 + 2.4 * g.px, cap: "butt" }).poly(head, { fill: look.dope, stroke: look.edge, width: 1.2 }).line(L, { stroke: look.dope, thick: 8, cap: "butt" }); }
    range(3, (i) => { const a = psi + (i * TAU) / 3; range(6, (k) => { const fan = (q) => P(r.rim(a - q * 0.075, R)), f0 = P(r.rim(a - k * 0.075, 60)), f1 = P(r.rim(a - (k + 1) * 0.075, 60)); g.poly([f0, fan(k), fan(k + 1), f1], { fill: look.cream, alpha: 0.42 * (1 - k / 6) * (1 - s.hold) * clamp((g.px - 0.12) / 0.12) }); }); });
    // ---- shaft, ring, rods and blades
    const rz = RING + HR * Math.sin(r.th), ringAt = (a, q = HR, dz = 0) => Q.pt([q * Math.cos(a), -q * Math.sin(a), rz + dz + q * Math.sin(r.tau) * Math.cos(a)]), loop = (q, dz) => range(40, (i) => ringAt((i / 40) * TAU, q, dz)), T = (points, q, color, o = {}) => w.tube({ points, r: q, color, ...o });
    if (near(env, ...(([x, y]) => [x - 60, y - 60, x + 60, y + 110])(w.p(at)))) {
      T([[0, 0, -66], [0, 0, -50], [0, 0, rz - 2]].map(Q.pt), 4.2, look.steel, { layer: 1 }); T([[0, 0, rz], [0, 0, rz / 2], [0, 0, -2]].map(Q.pt), 4.2, look.steel, { layer: 4 });
      for (const a of [0.9, 3, 5.1]) T([Q.pt([17 * Math.cos(a), -17 * Math.sin(a), -66]), ringAt(a, 17, -5)], 1.3, look.steel, { layer: 1 }); // from the pilot's levers
      w.paint(ringAt(0, 0), () => { const web = loop(HR, -1).map(w.p), eye = loop(7, -0.6).map(w.p); G.poly(web, { fill: shade(look.cream, -0.06), stroke: look.edge, width: 1 }); range(9, (i) => { const c = w.p(ringAt((i / 9) * TAU + psi, 14.5, -0.8)); G.ellipse(c, 2.1, 2.1 * Math.sin(rad(Math.max(6, s.pitch))), { fill: shade(look.cream, -0.42), stroke: look.edge, width: 0.8 }); }); G.poly(eye, { fill: look.steel, stroke: look.edge, width: 1 }); }, { layer: 2 });
      T(loop(HR, -5), 2, look.steel, { closed: true, layer: 1 }); T(loop(HR, 0), 2.5, look.dope, { closed: true, layer: 3 });
      w.cylinder({ at: Q.pt([0, 0, -5]), r: 8.6, h: 10, color: look.steel, rim: 0.12, layer: 4 }); w.cylinder({ at: Q.pt([0, 0, 5]), r: 4, h: 4, color: look.dope, layer: 4 });
      range(3, (i) => { const a = psi + (i * TAU) / 3, b = bladeAt(look, r, a, R), k = a + TAU / 4, foot = ringAt(k), head = Q.pt(b.horn.at(-1)); T([b.put(6, 0, 0), b.put(22, 0, 0), b.put(40, 0, 0)].map(Q.pt), 3.2, look.steel, { layer: 4 }); T(b.horn.map(Q.pt), 1.7, look.cream, { layer: 4 }); T([foot, head], 1.35, look.cream, { layer: 4 }); T([b.put(18.6, 0, 0), b.put(25.4, 0, 0)].map(Q.pt), 4, look.steel, { layer: 4, nudge: -13 }); w.sphere({ at: foot, r: 2.5, color: look.steel, gloss: 0.5, layer: 4, depth: w.depth(foot) - 3 }).sphere({ at: head, r: 2.3, color: look.steel, gloss: 0.5, layer: 4, depth: w.depth(head) - 3 }); });
    }
    const saw = lerp(R, CUT, phase(s.cut, 0.4, 0.8)); // the first blade is the one that is cut
    range(3, (i) => { const a = psi + (i * TAU) / 3, b = bladeAt(look, r, a, i ? R : saw); w.paint(Q.pt(b.put(70, 0, 0)), () => { skin(G, look, Q, b.skin); const out = Q.dir(b.put(1, 0, 0)); if ((i || s.cut <= 0) && out[0] * w.eye[0] + out[1] * w.eye[1] + out[2] * w.eye[2] > 0) G.poly(range(41, (v) => P(b.skin.S(1, v / 40))), { fill: shade(look.dope, -0.22), stroke: look.edge, width: 1 }); }, { layer: s.mist > 0 && !i ? 6 : 4 }); });
    if (s.was > 0.5) w.paint(Q.pt([0, 0, RING - 1]), () => g.line(range(31, (i) => { const a = lerp(0.1, Math.PI - 0.1, i / 30) + rad(s.yaw); return w.p(Q.pt([HR * 1.11 * Math.cos(a), -HR * 1.11 * Math.sin(a), RING - 1])); }), { stroke: look.edge, width: 2, dash: [8, 6], alpha: phase(s.was, 0.5, 1) }), { layer: 3 }); // where the ring was
    if (s.mist > 0) w.paint([0, 0, 0], () => g.flood(look.ground, { alpha: 0.93 * s.mist }), { layer: 5 }); // the rest steps back while one blade is cut
    w.done();
    // ---- the cut blade and the air it turns
    if (s.cut > 0.4) {
      const e = space(g, { yaw: s.yaw, pitch: s.pitch }), o = r.rim(psi, saw), j = phase(s.cut, 0.6, 1), k = phase(s.cut, 0.4, 0.46), len = liftAt((bite(1) * 360) / TAU) * 17;
      e.decal(o, [Math.sin(psi), Math.cos(psi), 0], [0, 0, -1], (q) => { if (j > 0.005) stream(q, look, grown(AIR, j), { t, speed: 11, gap: 13, long: 5.2, weight: 0.17 }); if (k > 0) q.with({ alpha: k }, () => slice(q, look, F)); }); e.done();
      const c = w.p(o), v = len * phase(s.cut, 0.75, 1); push(g, look, [c[0] + 1, c[1] - 2.4], [0, -v], { thick: 2.6 }); push(g, look, [c[0] + 20.5, c[1] + 3], [0, v], { thick: 2.6, color: shade(look.stream, -0.3) });
    }
    if (s.up > 0) {
      const a = w.p([at[0] + up[0] * 10, 0, at[2] + up[2] * 10]), b = w.p(r.tip), v = [(b[0] - a[0]) * s.up, (b[1] - a[1]) * s.up], c = w.p([at[0] - up[0] * 168, 0, at[2] - up[2] * 168]);
      push(g, look, a, v, { thick: 15 }); push(g, look, c, [-v[0], -v[1]], { thick: 15, color: shade(look.stream, -0.3) });
    }
  },
  notes: {
    answer: "Its wings move even when the body does not. Each rotor blade is a long, thin wing, and the engine swings it around in a circle. The blades turn air downward, and the air pushes them up. An airplane has to fly forward to get air over its wings. A helicopter spins them instead.",
    meet: [
      ["The small rotor on the tail", "Turning the big rotor one way pushes the body the other way. The tail rotor pushes sideways to stop the body from spinning, and the pilot turns by pushing more or less."],
      ["Drones", "A drone with four rotors needs no ring and no rods. Its blades never change their tilt, and it steers by spinning some rotors faster than others."],
      ["Mountain rescue", "In July 1956 an Alouette II, a small French helicopter with three blades like this one, brought a climber in trouble down from Mont Blanc. It was one of the first mountain rescues by helicopter."],
    ],
    number: ["860 kg", "The air this helicopter drives down each second to stay up. The helicopter itself weighs 1,500."],
    wrong: ["To climb, the pilot makes the rotor spin faster.", "The rotor keeps nearly the same speed for the whole flight. The pilot tilts the blades more, and each one pushes more air down."],
    about: { name: "Helicopter rotor", wiki: "https://en.wikipedia.org/wiki/Helicopter_rotor" }, see: ["flight/propeller", "motion/action-and-reaction", "motion/gyroscope", "mechanics/bearing"],
  },
};
