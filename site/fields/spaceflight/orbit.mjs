import { clamp, cubic, lerp, mod, phase, range, rad, TAU } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { astronaut, clock, craft, earth, lap, onPage, ship, speed, stars, trail } from "./parts.mjs";

const KM = 6371, DAY = 1436.07; // the Earth's radius in kilometers, and one turn of it in minutes
const RATE = 5; // degrees a second for the low ship when the drawing runs by itself
const GPS = 20200, STAY = 35786;
const pull = (km) => 9.82 * (KM / (KM + km)) ** 2;

export default {
  ask: "What holds a ship up in space with its engine off?",
  live: true, still: 5,
  // R: radius of the Earth on the page (its logarithm). ride 1: the camera flies with the ship, otherwise the top of the Earth stands at y = top. up: which way is away from the Earth. clk: where the ship is, clockwise from the top. go: how much it runs by itself
  opening: { lR: Math.log(1450), ride: 1, top: 90, up: -38, clk: 0, go: 1, h: 400, big: 2.5, yaw: 62, tail: 0, weigh: 0, line: 0, drop: 0, rose: 0, crew: 0, high: 0, pin: 0, tag: 0 },
  frame: [-330, -260, 660, 520], tall: [-230, -290, 460, 560],
  title: { set: {}, frame: [-330, -250, 660, 520], tall: [-225, -300, 450, 560], at: "bl" },
  beats: [
    { say: "This ship goes around the Earth once every 92 minutes. Its engine is off. The circle is drawn to scale, and the ship is far too big.", at: "r", set: { lR: Math.log(230), ride: 0, up: 0, top: -230, big: 0.34, tail: 1 }, frame: [-285, -285, 570, 570], tall: [-262, -300, 524, 610] },
    { say: "Up here gravity is nine tenths as strong as on the ground.", at: "l", set: { lR: Math.log(3300), up: 0, go: 0, big: 1.05, weigh: 1 }, frame: [-200, -150, 560, 560], tall: [-150, -200, 410, 570] },
    { say: "But the ship is also going sideways, at almost 8 kilometers (5 miles) every second. Without gravity it would leave in a straight line.", at: "tl", set: { lR: Math.log(620), ride: 0, up: 0, top: 39, go: 0, clk: 0, big: 0.62, line: 1 }, frame: [-150, -100, 760, 350], tall: [-75, -90, 570, 700] },
    { say: "Gravity pulls it off that line, further every minute. The ground curves away by the same amount, so the ship falls and gets no closer.", at: "tl", set: { lR: Math.log(620), ride: 0, up: 0, top: 39, go: 0, clk: 39, big: 0.62, line: 1, drop: 1, tail: 1 } },
    { say: "An astronaut falls along the same path, as fast as the ship does. Nothing presses the two together. That is why people float up here.", at: "r", set: { lR: Math.log(3000), up: 28, go: 0, big: 3, yaw: 24, crew: 1 }, frame: [-90, -190, 280, 300], tall: [-28, -205, 222, 300] },
    { say: "Higher up, gravity is weaker, so a slower ship still misses the ground. Each trail is one hour long.", at: "r", set: { lR: Math.log(80), ride: 0, up: 0, top: -80, big: 0.3, tail: 1, high: 1 }, frame: [-125, -575, 640, 700], tall: [-125, -590, 560, 720] },
    { say: "Nothing holds it up.\nIt falls, and goes\nsideways fast enough\nto miss the ground.", size: "l", at: "l", set: { lR: Math.log(200), ride: 0, up: 0, top: -200, big: 0.34, rose: 1, tail: 1 }, frame: [-262, -262, 524, 524], tall: [-250, -285, 500, 580] },
  ],
  play: { say: "Drag the ship higher or lower, then let six hours pass. Find the height where it stays above the same spot on the Earth.", at: "r", set: { lR: Math.log(50), ride: 0, top: -50, go: 0, clk: 48, h: 13000, big: 0.56, rose: 0, tail: 1, pin: 1, tag: 1 }, frame: [-350, -365, 700, 730], tall: [-350, -390, 700, 800] },
  handles: [{ key: "h", min: 300, max: 42000, label: "Height above the ground, in kilometers", from: 8, at: (s, env) => { const q = where(s, env); return q.p; }, drag: (p, s) => (Math.hypot(p[0], p[1] - s.top - Math.exp(s.lR)) / Math.exp(s.lR) - 1) * KM, value: (s) => `${Math.round(s.h / 100) * 100} kilometers up, ${round(s.h)}` }],
  buttons: [{ name: "hours", label: "Let six hours pass", from: 8, lasts: 9, says: (s) => { const d = 360 / lap(s.h) - 360 / DAY, laps = `${Math.abs(d).toFixed(1)} ${Math.abs(d) < 0.95 ? "of a lap" : "laps"}`; return Math.abs(d) < 0.05 ? "The ship is still above the same spot on the Earth" : d > 0 ? `The ship has run ${laps} ahead of the spot it was above` : `The ship has fallen ${laps} behind the spot it was above`; } }],
  thumb: 0, strip: [1, 4, 5, 7],
  draw(g, s, env) {
    const { look, px } = env, q = where(s, env), { R, C, rr, ang, turn } = q, deep = { ...look, flame: look.hull };
    stars(g, look, { t: env.t, n: 150 });
    const minutes = passed(env) * 360;
    earth(g, look, { c: C, r: R, over: [-90, -80], roll: turn + (minutes / DAY) * 360, clouds: 1 });

    if (s.high > 0.01) for (const [km, c0, i] of [[GPS, 46, 0], [STAY, 22, 1]]) { // two ships further out, at their own true speeds
      const k = phase(s.high, i * 0.35, 0.65 + i * 0.35), r = R * (1 + km / KM), a = c0 + k * 40 - 40 + s.go * mod(env.t * RATE * (lap(400) / lap(km)), 360), long = (60 / lap(km)) * 360 * k;
      g.circle(C, r, { stroke: look.steel, width: 0.9, alpha: 0.45 * k });
      if (k > 0.01) trail(g, look, range(41, (j) => clock(a - long * (1 - j / 40), r, C)), { width: 5, color: look.hull, tail: 0.05, alpha: k, glow: 0 });
      g.with({ alpha: k }, () => put(g, deep, clock(a, r, C), a + 90, 0.34, 24));
      g.label(`${km.toLocaleString("en-US")} km up\n${speed(km).toFixed(1)} km a second`, clock(a - long * 0.5 - (env.tall ? 9 : 3 + 4 * Math.max(0, px - 1)), r - (env.tall ? 78 : Math.max(50, 44 * px)), C), { size: env.tall ? 14 : 17, color: look.ink, alpha: phase(k, 0.7, 1), anchor: "middle" });
    }
    if (s.pin > 0.01) { // one spot on the ground, and the line straight up from it
      const a = s.clk + (minutes / DAY) * 360, foot = clock(a, R, C), top = clock(a, R * (1 + STAY / KM) * 1.06, C);
      g.circle(C, R * (1 + STAY / KM), { stroke: look.steel, width: 1.2, alpha: 0.7 * s.pin }).line(range(24, (i) => { const c = s.clk + i * 15, q = R * (1 + STAY / KM); return [clock(c, q + 3, C), clock(c, q + (i % 6 ? 9 : 16), C)]; }), { stroke: look.steel, width: 1.4, alpha: s.pin });
      const u = clock(a + 90, 1), w = 13; g.poly([foot, [top[0] + u[0] * w, top[1] + u[1] * w], [top[0] - u[0] * w, top[1] - u[1] * w]], { fill: g.linear(foot, top, [[0, alpha(look.air, 0.75)], [0.5, alpha(look.air, 0.3)], [1, alpha(look.air, 0)]]), alpha: s.pin }).line([foot, top], { stroke: look.air, width: 1.4, alpha: 0.8 * s.pin }).glow(foot, 13, look.fire, 0.9 * s.pin).dot(foot, 3.4, look.fire, { alpha: s.pin });
    }
    // the circle, and the part of it the ship has flown
    const ringA = clamp(1 - s.ride * 1.6);
    if (ringA > 0) g.circle(C, rr, { stroke: look.flame, width: 1, alpha: 0.4 * ringA * (1 - s.line * 0.5), dash: [2, 5] });
    if (s.line > 0.01) { // where it would go, and how far it has fallen from there. Equal times: 150 seconds each
      const step = (150 / 60 / lap(400)) * 360, L = rr * rad(step), base = clock(turn, rr, C), dx = Math.cos(rad(turn)), dy = Math.sin(rad(turn)), end = lerp(0, 5.6, phase(s.line, 0, 1));
      g.line([base, [base[0] + L * end * dx, base[1] + L * end * dy]], { stroke: look.hull, width: 1.6, dash: [9, 6], alpha: 0.9 });
      for (let i = 1; i <= 4; i++) {
        const a = [base[0] + L * i * dx, base[1] + L * i * dy], b = clock(turn + step * i, rr, C), here = phase(s.drop, i * 0.19 - 0.06, i * 0.19 + 0.22);
        g.circle(a, 3.4 * px, { fill: look.hull, alpha: phase(end, i - 0.35, i) });
        if (here > 0.02) { const t = [lerp(a[0], b[0], here), lerp(a[1], b[1], here)]; if (Math.hypot(t[0] - a[0], t[1] - a[1]) > 9 * px) g.arrow(a, t, { stroke: look.fire, width: 2.2, head: Math.min(11, 4 + i * 2.4) }); else g.line([a, t], { stroke: look.fire, width: 2.2 }); if (i < 4) g.circle(b, 4 * px, { fill: look.flame, alpha: phase(here, 0.7, 1) }); }
      }
    }
    if (s.rose > 0.01) { // every straight line it tries to take, and the fall that brings it back
      const N = 24, span = 34, d = rr * rad(span);
      for (let i = 0; i < N; i++) { const k = phase(s.rose * 1.6, (i / N) * 1.1, (i / N) * 1.1 + 0.45); if (k < 0.01) continue; const a = i * (360 / N), p = clock(a, rr, C), u = [Math.cos(rad(a)), Math.sin(rad(a))], e = [p[0] + u[0] * d * k, p[1] + u[1] * d * k], f = clock(a + span, rr, C), m = phase(k, 0.6, 1), t = [lerp(e[0], f[0], m), lerp(e[1], f[1], m)];
        g.line([p, e], { stroke: look.hull, width: 1.4, alpha: 0.75 }); if (m > 0.05) g.line([e, t], { stroke: look.fire, width: 2, alpha: m }); }
    }
    if (s.tail > 0.01 && ringA > 0) { const long = s.line > 0.5 ? s.clk : s.tail * lerp(150, (60 / lap(s.h)) * 360, Math.max(s.high, s.pin)), run = s.pin > 0.5 && passed(env) ? Math.min(355, long + (minutes / lap(s.h)) * 360) : Math.min(355, long); const pts = range(121, (j) => clock(ang - run * (1 - j / 120), rr, C)); for (let i = 0; i < 24; i++) for (const [w, a] of [[18, 0.07], [9, 0.13]]) g.line(pts.slice(i * 5, i * 5 + 6), { stroke: look.flame, width: w, alpha: a * ringA * Math.min(1, i / 16), blend: "screen", cap: "butt" }); trail(g, look, pts, { glow: 0, width: lerp(3, 4.4, s.pin), tail: s.line > 0.5 ? 0.9 : 0.05, alpha: ringA }); }

    // the ship
    const bob = s.crew * Math.sin(env.t * 0.7) * 1.6, at = [q.p[0], q.p[1] + bob * 0.5], rot = ang + 90;
    if (s.crew > 0.01) { // she drifts in from above, a true-size person beside the ship
      const k = phase(s.crew, 0.25, 1), f = s.big / 5.2, w = rad(ang - 28), dx = (152 + (1 - k) * 680) * f, dy = (-205 - (1 - k) * 240) * f, pos = [q.p[0] + dx * Math.cos(w) - dy * Math.sin(w), q.p[1] + dx * Math.sin(w) + dy * Math.cos(w) + bob * 1.2], S = { at: pos, rot: 22 + bob * 1.4, scale: s.big, yaw: -18, pitch: 8 };
      const hook = onPage({ at: back(at, rot, s.big), rot, scale: s.big, yaw: s.yaw, pitch: 14 }, [-24, -12, 52]), belt = onPage(S, [-2.4, -2.2, 1.5]);
      if (k > 0.3) g.cord(cubic(belt, [belt[0] - 95 * f, belt[1] + 4 * f + bob], [hook[0] + 78 * f, hook[1] - 96 * f], hook, 36), 3.6 * f, look.flame, { outline: look.edge });
      put(g, look, at, rot, s.big, s.yaw);
      g.with({ alpha: phase(s.crew, 0.2, 0.45) }, () => craft(g, S, (w) => astronaut(w, look, { s: 0.18, pose: "float" })));
      const dn = clock(s.up + 180, 1), m = 100 * f * phase(s.crew, 0.7, 1);
      if (m > 12) for (const p of [[pos[0] + 66 * f, pos[1] + 4 * f], [at[0] + 282 * f, at[1] + 40 * f]]) g.arrow(p, [p[0] + dn[0] * m, p[1] + dn[1] * m], { stroke: look.fire, width: 3, head: 13 });
    } else put(g, look, at, rot, s.big, s.yaw);

    if (s.weigh > 0.01) { // arrows are 14 units for each meter per second per second
      const k = phase(s.weigh, 0.3, 1), f = 15, foot = clock(2.75, R, C), a = [at[0], at[1] + 34];
      if (k * pull(400) * f > 12) { g.arrow(a, [a[0], a[1] + pull(400) * f * k], { stroke: look.fire, width: 3.4, head: 14 }); g.arrow(foot, [foot[0], foot[1] + pull(0) * f * k], { stroke: look.fire, width: 3.4, head: 14 }); g.dot(foot, 4, look.hull); }
      g.label(`${Math.round((pull(400) / pull(0)) * 100)}%`, [a[0] + 14, a[1] + 74], { size: 17, alpha: phase(k, 0.7, 1), anchor: "start" }).label("100%", [foot[0] + 14, foot[1] + 74], { size: 17, alpha: phase(k, 0.7, 1), anchor: "start" });
    }
    if (s.tag > 0.01) { const t = round(s.h); g.label(`${(Math.round(s.h / 100) * 100).toLocaleString("en-US")} km up\n${speed(s.h).toFixed(1)} km a second\n${t}`, [-345, env.tall ? 388 : 302], { size: 16, anchor: "start", alpha: s.tag }); }
  },
  notes: {
    answer: "Nothing holds it up. Gravity at 400 kilometers is nearly as strong as on the ground, and the ship is falling the whole time. It is also moving sideways at almost 8 kilometers a second, so the ground curves away as fast as the ship drops. It keeps falling around the Earth and keeps missing it, and that is an orbit.",
    meet: [
      ["A bright dot at dusk", "The International Space Station crosses the whole sky in about six minutes. You see it because it is still in sunlight after the ground below has gone dark."],
      ["Satellite dishes", "A TV satellite sits 35,786 kilometers above the equator, where one lap takes as long as one turn of the Earth. That is why the dish on a wall never has to move."],
      ["The map on your phone", "GPS satellites circle 20,200 kilometers up, twice a day."],
      ["The Moon", "It is falling around the Earth too, at 1 kilometer a second. It is so far away that one lap takes 27 days."],
    ],
    number: ["92 min", "Once around the Earth at 400 kilometers. The crew sees about 16 sunrises a day."],
    wrong: ["The space station is far away.", "It is 400 kilometers up, about four hours by car if a road went there. Around an Earth the size of a basketball it would fly less than a centimeter above the skin."],
    about: { name: "Orbit", wiki: "https://en.wikipedia.org/wiki/Orbit" }, see: ["astronomy/newtons-cannonball", "motion/free-fall", "astronomy/eccentricity", "astronomy/tidal-locking"],
  },
};
/** How long one lap takes, in words. */
const round = (km) => { const m = lap(km); return Math.abs(m - DAY) < 14 ? "once around in a day" : m < 119.5 ? `once around in ${Math.round(m)} minutes` : `once around in ${(m / 60).toFixed(1)} hours`; };
/** How much of the six hours has gone by, 0 to 1, after the button. */
const passed = (env) => { const t = env.since?.hours ?? Infinity; return Number.isFinite(t) ? clamp(t / 9) : 0; };
/** Where the Earth and the ship are on the page. */
function where(s, env) {
  const R = Math.exp(s.lR), rr = R * (1 + s.h / KM), run = s.go * (mod((env.t ?? 0) * RATE + 20, 360)), phi = s.clk + run + ((passed(env) * 360) / lap(s.h)) * 360, turn = s.ride * (s.up - phi), ang = phi + turn, o = clock(ang, rr), C = [-o[0] * s.ride, lerp(s.top + R, -o[1], s.ride)];
  return { R, rr, C, ang, turn, p: [C[0] + o[0], C[1] + o[1]] };
}
/** The ship with its middle on the path. Its nose points along rot. */
const back = (p, rot, k) => [p[0] - Math.sin(rad(rot)) * 46 * k, p[1] + Math.cos(rad(rot)) * 46 * k];
const put = (g, look, p, rot, k, yaw) => craft(g, { at: back(p, rot, k), rot, scale: k, yaw, pitch: 14 }, (w) => { w.cylinder({ at: [0, 0, 40.5], r: 25.5, h: 7, color: look.char, n: 60 }); ship(w, look, {}); });
