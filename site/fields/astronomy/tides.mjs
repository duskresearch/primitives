import { P, TAU, add, clamp, lerp, phase, rad, range, ring, sub } from "../../engine/math.mjs";
import { space } from "../../engine/solid.mjs";
import { Q, currents, dry, wet } from "./_tides.mjs";
import { alpha, earth, facing, mix, moon, moonSeen, shade } from "./parts.mjs";
import { move } from "./_camera.mjs";
import { sky } from "./_sky.mjs";

// The Earth's middle is 0,0 and its radius is 100. We look down on the North Pole. Angles run clockwise from the top of the page.
// h: where the harbor is. m: where the Moon is. D: how far away the Moon is drawn. F: how far away it is in the sums (the true distance is 6030).
const SCALE = 0.1, MEAN = 14, HIGH = 12, CLOSE = 400, REAL = 6030, EYE = 126, way = (a) => [Math.sin(a), -Math.cos(a)];
/** How high the water stands above the rock, an angle `a` away from the Moon. The shape is real, and the height is exaggerated about 2 million times. */
const level = (a, amp) => MEAN + HIGH * amp * (1.5 * Math.cos(a) ** 2 - 0.5);
/** The Moon's pull at p, in the same units everywhere. With `ride` 1, Earth's own share is taken off. */
/** The same law for a far Moon, where the pull changes evenly across Earth. EXTRA is how much stronger it is at the near side than in the middle, drawn about 15 times too big. */
const EXTRA = 0.5, tug = (p, u, ride) => { const own = SCALE * CLOSE, x = (p[0] * u[0] + p[1] * u[1]) / (100 + MEAN), n = [-u[1], u[0]], y = (p[0] * n[0] + p[1] * n[1]) / (100 + MEAN), a = own * (1 - ride + EXTRA * x), b = (-own * EXTRA * y) / 2; return [u[0] * a + n[0] * b, u[1] * a + n[1] * b]; };
function pull(p, u, F, ride) { const d = [u[0] * F - p[0], u[1] * F - p[1]], k = (SCALE * F ** 3) / Math.hypot(...d) ** 3, own = SCALE * F * ride; return [d[0] * k - u[0] * own, d[1] * k - u[1] * own]; }
const set = (s, tall) => { const o = tall ? 90 * s.side : 0, M = rad(s.m - o), H = rad(s.h - o); return { M, H, u: way(M) }; };
/** The Moon on the page: close beside the harbor in the harbor scenes, out in space in the others. */
const moonAt = (s, tall) => { const { M, H, u } = set(s, tall), c = P(way(H).map((v) => v * EYE), [0, 0], s.out); return { p: add(c, u, s.near * (s.D / s.near) ** s.out), r: lerp(s.size, 27, s.out), M }; };
const H = (x0, v0, x1, v1) => [x0, -100 - v1, x1 - x0, v1 - v0], globe = { side: 1, out: 1, h: 0, m: 90 };

export default {
  even: true, // this page keeps its subject in view by itself while the camera zooms
  ask: "Why are there two high tides a day?",
  live: true, still: 0,
  opening: { m: -26, h: 0, side: 0, out: 0, D: CLOSE, F: CLOSE, near: 25, size: 6.5, veil: 0, amp: 1, fall: 0, ride: 0, pulls: 0, field: 0, flow: 0, under: 0, marks: 0 },
  frame: H(-60, -20, 60, 55), tall: H(-30, -20, 30, 60),
  title: { at: "tl", frame: H(-36, -8, 46, 58), tall: H(-24, -4, 32, 62), tallRoom: [0, 0.2, 1, 1] },
  beats: [
    { say: "Six hours later, the boat lies on the mud.", at: "bl", set: { m: 90 }, frame: H(-40, -4, 46, 48), tall: H(-22, -6, 30, 56) },
    { say: "Look down on the North Pole. The sea is stretched into two humps, one facing the Moon and one facing away. The real ones are only about half a meter high in open ocean.", at: "bl", set: { ...globe, D: 300 }, frame: [-150, -168, 490, 310], tall: [-150, -335, 300, 475] },
    { say: "Start with a round sea. The Moon pulls the near water a little harder than Earth, and the far water a little less.", at: "bl", set: { ...globe, amp: 0, pulls: 1 }, frame: [-160, -165, 610, 330], tall: [-160, -450, 320, 600] },
    { say: "The near water falls fastest.\nThe far water is left behind.", size: "l", at: "bl", set: { ...globe, amp: 0, pulls: 1, fall: 1 }, frame: [-140, -166, 400, 318], tall: [-150, -290, 300, 440] },
    { say: "Now ride along with Earth, so that its own fall drops out. What is left pulls outward at both ends and squeezes in at the sides.", at: "l", set: { ...globe, D: REAL, F: REAL, amp: 0, ride: 1, field: 1, flow: 1, veil: -1 }, frame: [-190, -170, 380, 340], tall: [-150, -215, 300, 430] },
    { say: "The solid ground gives only a little, but water can flow. It drains away from the sides and gathers at both ends.", at: "r", set: { ...globe, D: REAL, F: REAL, ride: 1, field: 0.35, flow: 1, veil: 1 }, frame: [-150, -166, 300, 318], tall: [-140, -190, 280, 380] },
    { say: "If the sea were deep enough and had no land in it, the humps would stay in line with the Moon. Earth turns inside them and carries the harbor through both, every day.", at: "l", set: { ...globe, h: -270, D: 212, F: REAL, marks: 1 }, frame: [-150, -150, 395, 300], tall: [-150, -245, 300, 400] },
    { say: "In this simple sea, the second high tide comes when the Moon is under your feet, on the far side of the world. Over there it pulls the sea away from Earth. Over here it pulls Earth away from the sea.", at: "l", set: { h: -360, m: 180, near: 31, size: 6, under: 1, F: REAL }, frame: H(-40, -14, 44, 62), tall: H(-27, -20, 31, 66) },
  ],
  play: { say: "Swing the Moon until the boat sits on the mud. Two places will do it.", at: "l", set: { h: -360, m: 318, near: 31, size: 6, under: 1 }, frame: H(-40, -14, 44, 66), tall: H(-37, -20, 37, 72) },
  handles: [{ key: "m", min: 0, max: 360, from: 9, label: "Where the Moon is, in degrees around from overhead", value: (s) => { const c = Math.cos(rad(s.m)), up = c ** 2; return `The Moon is ${c > 0.94 ? "overhead" : c < -0.94 ? "under your feet" : c > 0 ? "above the horizon" : "below the horizon"}. ${up > 0.88 ? "It is high tide, and the boat floats at the top of the quay" : up < 0.12 ? "It is low tide, and the boat sits on the mud" : "The tide is part way up"}`; }, at: (s, env) => moonAt(s, env.tall).p, drag: (p) => ((Math.atan2(p[0], -(p[1] + EYE)) * 180) / Math.PI + 360) % 360 }],
  thumb: 0, strip: [1, 3, 4, 7],
  draw(g, s, env) {
    const { look, t, tall } = env, go = move(this, env), harbor = (h, side) => way(rad(h - (tall ? 90 * side : 0))).map((v) => v * 100);
    const ends = { 1: [harbor(0, 0), harbor(0, 1)], 7: [harbor(-270, 1), harbor(-360, 0)] }[go.i], at = ends ? sub(go.from(ends[0], 1, ends[1], 1).at, harbor(s.h, s.side)) : go.shift; // on the way up and down the camera follows the harbor, because Earth turns
    sky(g, look, { t, n: 170, alpha: 1 - 0.35 * (1 - s.out) });
    g.with({ at }, () => scene(g, s, { ...env, view: env.view.map((v, k) => v - at[k % 2]) }, go));
  },
  notes: {
    answer: "The Moon's pull fades with distance. It pulls the near sea harder than it pulls Earth, so that water gets ahead. It pulls Earth harder than the far sea, so that water gets left behind. Left alone, that makes two humps. Coasts and shallow seas break them up, but as Earth turns under the Moon, most shores still get two high tides a day.",
    meet: [["Bay of Fundy, Canada", "The sea can climb 16 meters here. The bay is the right length for its water to slosh in time with the tide, like a bathtub pushed at the right moment."], ["Full Moon", "The Sun raises tides too, a little less than half as strong. At new and full Moon the two line up, so high water is higher and low water is lower."], ["Your own harbor", "The sea is too shallow for the humps to keep up with the Moon, and land breaks them up and sends the tide around the ocean basins, so high water can come hours before or after the Moon is overhead."], ["The Gulf of Mexico", "Coastlines get in the way of the humps and bend their timing. Much of this shore gets only one high tide a day."]],
    number: ["24h 50m", "The time from one Moon overhead to the next. On most shores two high tides fit inside it, about 12 hours and 25 minutes apart."],
    wrong: ["The Moon lifts the sea straight up.", "Its lift is about a ten millionth as strong as Earth's own pull, far too weak for that. The sea rises because water all over the ocean slides sideways toward the two ends."],
    about: { name: "Tide", wiki: "https://en.wikipedia.org/wiki/Tide" }, see: ["motion/free-fall", "astronomy/tidal-locking", "astronomy/newtons-cannonball"],
  },
};
/** The harbor, the sea, Earth and the Moon. n: the screen we left. q: how far along the move is. */
function scene(g, s, env, { i: n, u: q }) {
  const { look, t, tall, view } = env, { M, H, u } = set(s, tall), near = 1 - s.out, moonP = moonAt(s, tall), px = g.px;
  const E = u.map((v) => v * SCALE * CLOSE * s.fall * (1 - s.ride)), shell = (a, up = 0) => { const p = way(a).map((v) => v * (100 + level(a - M, s.amp) + up)), k = s.fall > 0 ? tug(p, u, s.ride) : [0, 0]; return add(p, k, s.fall); };
  if (near > 0) g.with({ alpha: near }, () => g.circle([0, 0], 176, { fill: g.radial([0, 0], 176, [[0.62, alpha(mix(look.sea, look.ground, 0.25), 0.75)], [0.74, alpha(mix(look.sea, look.ground, 0.4), 0.42)], [1, alpha(look.ground, 0)]]) }));
  if (s.flow > 0) currents(g, look, u, s.flow, t);

  if (s.veil && !tall) { const [x0, y0, x1, y1] = view, W = x1 - x0, a = s.veil < 0 ? [x0, 0] : [x1, 0], b = [a[0] - Math.sign(s.veil) * W * 0.42, 0]; g.rect(x0, y0, W, y1 - y0, { fill: g.linear(a, b, [[0, look.ground], [0.66, alpha(look.ground, 0.92)], [1, alpha(look.ground, 0)]]), alpha: Math.abs(s.veil) }); } // quiet behind the words
  // the Moon, one ball all the way: full when we stand on Earth, half lit when we look down from above the pole. The Sun is behind Earth
  const sun = [-u[0] * 1e6, u[1] * 1e6, 0]; if (near > 0) g.glow(moonP.p, moonP.r * 5, mix(look.cream, look.sea, 0.35), 0.3 * near);
  g.with({ at: moonP.p, rot: M * s.out }, () => moon(space(g, { yaw: 0, pitch: 90 * s.out }), look, { r: moonP.r, earth: [0, -1, 0], sun: [0, -1e6, 0], night: lerp(0.2, 0.94, s.out) }).done());

  // the sea: its far surface, then the cut through it
  const ripple = (a) => near * (0.17 * Math.sin(a * 97 + t * 1.5) + 0.1 * Math.sin(a * 173 - t * 1.1)), all = [...range(300, (i) => H - 0.5 + i / 300), ...range(200, (i) => H + 0.5 + (i / 200) * (TAU - 1))], face = all.map((a) => shell(a, ripple(a))), back = all.map((a) => shell(a, lerp(1.2, 2.6, near)));
  g.poly(back, { fill: mix(look.sea, look.ground, 0.3) }).line([...back, back[0]], { stroke: mix(look.sea, look.cream, 0.55), width: 1, alpha: 0.6 });
  if (near > 0) for (let i = 0; i < 70; i++) { const f = hash2(i), v = 2.4 * f * f, a = Math.atan2(moonP.p[0], -moonP.p[1]) + (hash2(i + 90) - 0.5) * (0.02 + 0.1 * (1 - f)), l = 0.002 + 0.006 * hash2(i + 200); g.line([shell(a - l, v), shell(a + l, v)], { stroke: look.cream, width: 1.3, alpha: near * (0.25 + 0.6 * hash2(i + 300)) * (0.55 + 0.45 * Math.sin(t * 2 + i * 1.7)) * phase(moonP.p[1], -104, -124) }); }
  // the harbor turns with Earth
  const lv = (x) => { const a = H + x / 112, p = shell(a, ripple(a)); return Math.hypot(p[0] - E[0], p[1] - E[1]) - 100; }, harbor = (fn) => g.with({ at: E, rot: H }, fn), turnBack = (p) => { const c = Math.cos(-H), n = Math.sin(-H), q = [p[0] - E[0], p[1] - E[1]]; return [q[0] * c - q[1] * n, q[0] * n + q[1] * c]; };
  harbor(() => wet(g, look, lv, t, near));
  const mid = P(E, [0, 0], 0);
  g.poly(face, { fill: g.radial(mid, 128, [[0.76, mix(look.sea, look.edge, 0.62)], [0.86, mix(look.sea, look.ground, 0.25)], [1, shade(look.sea, 0.12)]]), alpha: lerp(1, 0.8, near) });
  if (near > 0) g.with({ clip: face, alpha: near }, () => { const a = Math.atan2(moonP.p[0], -moonP.p[1]); g.glow(shell(a), 34, mix(look.cream, look.sea, 0.3), 0.5 * phase(moonP.p[1], -104, -124)); }); // moonlight in the water
  for (let k = 1; k < 8; k++) g.line([...all, all[0] + TAU].map((a) => shell(a, -k * 3 + ripple(a) * 0.6)), { stroke: mix(look.sea, look.cream, 0.4), width: 0.9, alpha: 0.42 * (1 - k / 8) });
  g.line([...face, face[0]], { stroke: mix(look.sea, look.cream, 0.75), width: 1.6 });
  // where they all started
  if (s.fall > 0) { g.circle([0, 0], 100, { stroke: look.cream, width: 1.2, dash: [3, 6], alpha: 0.8 * s.fall }).circle([0, 0], 100 + MEAN, { stroke: look.cream, width: 1.2, dash: [3, 6], alpha: 0.5 * s.fall }); }
  // Earth: rock when we are close, the whole map when we are not
  g.circle(E, 100, { fill: g.radial(E, 100, [[0, mix(look.brass, look.edge, 0.86)], [0.8, mix(look.brass, look.edge, 0.84)], [1, mix(look.brass, look.edge, 0.76)]]) });
  if (near > 0) for (const [i, r] of [98.4, 95.5, 91, 85.5, 79].entries()) g.circle(E, r, { stroke: look.brass, width: 0.9, dash: [60 + i * 17, 5 + i * 2, 24, 7], alpha: near * (0.4 - i * 0.06) });
  if (s.out > 0) { // the globe slides in under the harbor and covers the rock
    const p = way(H), away = 190 * (1 - phase(s.out, 0.05, 0.6)), c = add(E, p, -away), B = { at: [c[0], -c[1], 0], r: 100, tilt: 0, sun, night: 0.55, clouds: 0.75, air: 0 }, map = () => { const v = space(g, { yaw: 0, pitch: 90 }); earth(v, look, B); v.done(); }; B.spin = facing(B, -4, [c[0] + p[0] * 1e4, -c[1] - p[1] * 1e4, 0]);
    if (away < 0.1) map(); else if (away < 189) g.with({ clip: ring(E, 100, 120) }, map);
  }
  harbor(() => dry(g, look, turnBack(moonP.p), near));

  if (s.under > 0) { // the Moon seen through the ground, and the circle it travels
    const eye = way(H).map((v) => v * EYE), deep = phase(-moonP.p[1], EYE + 3, 112);
    g.circle(eye, s.near, { stroke: look.cream, width: 1.2, dash: [2, 7], alpha: 0.6 * s.under * phase(near, 0.6, 1) });
    if (deep > 0) g.with({ alpha: deep * s.under * phase(near, 0.6, 1) }, () => { moonSeen(g, look, moonP.p, moonP.r, 180, { alpha: 0.72, night: 0.2 }); g.circle(moonP.p, moonP.r, { stroke: look.cream, width: 1.5, dash: [4, 4] }); });
  }
  // the pulls, drawn to one scale
  const rod = (p, k, a, wide) => { const L = Math.hypot(...k); if (L < 0.5) return; const h = Math.min(4 * wide, L * 0.5), d = k.map((v) => v / L), m = [-d[1], d[0]], e = add(p, k), b = add(e, d, -h); g.poly([add(p, m, wide / 2), add(b, m, wide / 2), add(b, m, wide * 1.7), e, add(b, m, -wide * 1.7), add(b, m, -wide / 2), add(p, m, -wide / 2)], { fill: look.light, stroke: look.edge, width: 1, alpha: a }); };
  // Riding along takes Earth's own arrow off all three: the near one shrinks, the middle one goes, the far one turns around. Then the rest of the ring grows out from those two
  const ride = n === 4 ? phase(q, 0.05, 0.5) : 0, join = n === 4 ? phase(q, 0.5, 0.9) : 0;
  if (s.pulls > 0) for (const [j, k] of [1, 0, -1].entries()) {
    const p = u.map((v) => v * k * (100 + MEAN + 2 * join)), long = n === 4 ? 1 : phase(s.pulls, 0.06 + 0.24 * j, 0.44 + 0.24 * j), f = tug(p, u, ride).map((v) => v * long);
    rod(p, P(f, pull(p, u, REAL, 1).map((v) => v * 1.45), join), 1, lerp(6, 2.4, join));
  }
  if (s.field > 0) for (let i = 0; i < 28; i++) { const a = M + (i / 28) * TAU, side = 1 - Math.abs(Math.cos(a - M)); if (Math.cos(a - H - 0.12) > 0.93 || (s.pulls > 0 && i % 14 === 0)) continue; const p = shell(a, 2), f = pull(p, u, s.F, 1).map((v) => v * 1.45 * (n === 4 ? phase(q, 0.4 + 0.4 * side, 0.6 + 0.4 * side) : clamp(s.field / 0.35))), out = f[0] * p[0] + f[1] * p[1] > 0; rod(out ? p : add(p, f, -1), f, n === 4 ? 1 : s.field, 2.4); }
  if (s.marks > 0 && s.out > 0) for (const [k, name] of [[0, "high"], [1, "low"], [2, "high"], [3, "low"]]) g.label(name, way(M + (k * Math.PI) / 2).map((v) => v * (k % 2 ? 126 : 140)), { alpha: s.marks * phase(s.out, 0.8, 1) * (1 - phase(Math.cos(H - M - (k * Math.PI) / 2), 0.86, 0.96)), size: 17, serif: true, italic: true });
}
function hash2(i) { const v = Math.sin(i * 127.1 + 311.7) * 43758.5453; return v - Math.floor(v); }
