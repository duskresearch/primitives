import { clamp, lerp, mod, part, phase, polar, rad, range, smooth, smoother } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import LOOK from "./look.mjs";
import { STRIP, gate, path, ribbon, shot, shutter } from "./parts.mjs";

// Inside a movie camera, seen from the lens. The film runs up at x = 0, the window is at z = 0, and the disc turns in front of both.
// The disc is two blades of 160 degrees on one shaft. Sliding one behind the other sets the opening anywhere from 45 to 200 degrees.
const F = STRIP.frame, SLOT = 12, TOP = F * (SLOT + 0.5), WAY = path([[0, TOP], [0, -620]]), AXLE = -106, R = 166, BLADE = 200, X = 34;
const SPEED = 20; // how far the train goes in one turn of the disc, in units of the picture (84 wide): about 30 m a second
const stage = (g) => space(g, { yaw: -72, pitch: 7 });
const rim = (deg, r = R - 12) => [X + 6, STRIP.mid + r * Math.sin(rad(deg)), AXLE + r * Math.cos(rad(deg))];
/** The turn of the disc. mid = 1 parks the opening over the window, with the picture finished. */
function turn(s, env) {
  const go = env.since?.once ?? Infinity, extra = env.hands && go < 60 ? smooth(clamp(go / 4)) : 0, clock = env.t * 0.16, half = s.open / 720;
  const T = s.T + s.mid * half + s.run * mod(clock, 1) + extra, n = Math.floor(T + 1e-9), u = T - n;
  return { n, u, past: Math.round(s.run * mod(Math.floor(clock), 60)), done: clamp((360 * u) / (s.open * lerp(1, 0.5, s.mid)) + 1e-6), moved: n + smoother(part(u * 360, 232, 328)) };
}

export default {
  ask: "What decides how much a moving thing smears in a movie?",
  live: true, still: 0,
  opening: { open: 180, T: 0.25, mid: 0, run: 0, arc: 0, link: 0 },
  frame: [-186, -150, 372, 436], tall: [-180, -230, 360, 520],
  title: { set: { run: 1 }, frame: [-240, -120, 416, 312], tall: [-150, -190, 300, 400], at: "l" },
  beats: [
    { say: "In a movie camera, a metal disc spins between the lens and the film. It goes around once for every picture, or frame, on the film.", at: "r", set: { T: 0.62 }, frame: [-186, -180, 372, 470], tall: [-180, -230, 360, 520] },
    { say: "Light gets in while the opening passes. The train keeps moving all that time, so its lights are drawn out into streaks. She stands still, so she stays sharp.", at: "r", set: { T: 1.4 }, frame: [-84, -56, 168, 112], tall: [-62, -66, 134, 140] },
    { say: "Then the metal covers the film. In the dark, the film moves on by one frame.", at: "l", set: { T: 1.78 }, frame: [-150, -190, 310, 330], tall: [-130, -210, 270, 400] },
    { say: "Follow the red lamp at the back of the train, down from frame to frame. A streak, then a gap as long as the streak. The gap is the half turn when the metal was in the way.", at: "r", set: { T: 4, mid: 1, link: 1 }, frame: [-78, -200, 160, 244], tall: [-76, -210, 156, 264] },
    { say: "A quarter of the opening leaves a quarter of the streak.", size: "l", at: "bl", room: [0.42, 0, 1.02, 1], set: { T: 4, mid: 1, link: 1, open: 45, arc: 1 }, frame: [-134, -206, 268, 306], tall: [-120, -222, 240, 380] },
    { say: "The light is in and out so fast that every frame is nearly sharp. But the lamp leaps across long gaps, and the movie looks jerky. Some war films use this to put you on edge.", at: "r", set: { T: 4, mid: 1, link: 1, open: 45 }, frame: [-66, -206, 134, 160], tall: [-64, -204, 128, 190] },
    { say: "Most movies use 180 degrees. Each streak reaches halfway to the next, and the movie looks smooth. A wider opening lets light in for longer, the train gets farther, and the smear grows.", at: "l", set: { T: 4, mid: 1, link: 1, arc: 1 }, frame: [-180, -206, 402, 340], tall: [-186, -230, 440, 500] },
  ],
  play: { say: "Drag the edge of the metal and try to close the gaps between the red streaks. It stops at 200 degrees, because the film needs some dark to move in.", at: "l", set: { T: 4, mid: 1, link: 1, arc: 1, open: 110 }, frame: [-186, -210, 372, 420], tall: [-186, -230, 440, 500] },
  buttons: [{ name: "once", label: "Turn the disc once", from: 8, lasts: 4 }],
  handles: [{ key: "open", min: 45, max: 200, label: "Opening of the shutter, in degrees", from: 8, value: (s) => `${Math.round(s.open)} degrees, each streak reaches ${Math.round(s.open / 3.6)} percent of the way to the next`, at: (s, env) => { const { u } = turn(s, env); return stage(blank).p(rim(360 * u)); },
    drag: (p) => { const w = stage(blank); let best = 45, m = 1e9; for (let o = 45; o <= 200; o++) { const q = w.p(rim(o / 2)), d = Math.hypot(q[0] - p[0], q[1] - p[1]); if (d < m) { m = d; best = o; } } return best; } }],
  draw(g, s, env) {
    const { look, view } = env, { n, u, past, done, moved } = turn(s, env), w = stage(g), go = env.since?.once ?? Infinity, arc = s.arc * (go < 4 ? 1 - phase(go, 0, 0.4) * (1 - phase(go, 3.5, 4)) : 1), lead = 360 * u, tail = lead - s.open, now = SLOT + n;
    const c = w.p([0, STRIP.mid, 0]); g.glow([c[0], c[1] + 40], 340, look.film, 0.15);
    const picture = (q, j) => {
      const e = j < now ? 1 : j === now ? done : 0, raw = shade(look.film, -0.3);
      if (e < 0.999) q.rect(-44, -32, 88, 64, { fill: raw }); if (e <= 0) return;
      q.with({ alpha: clamp(e * 2.4) }, () => scene(q, look, j, past, (e * s.open) / 360, s.link));
    };
    ribbon(w, look, WAY, { moved, picture, sound: false, layer: 0, see: view });
    gate(w, look, { layer: 2 });
    // the back blade slides out from behind the front one. Both turn together
    shutter(w, look, { at: [X - 7, STRIP.mid, AXLE], r: R, open: BLADE, angle: lead - BLADE / 2, color: shade(look.iron, -0.24), layer: 4 });
    shutter(w, look, { at: [X, STRIP.mid, AXLE], r: R, open: BLADE, angle: tail + BLADE / 2, layer: 5 });
    w.decal([X - 2.6, STRIP.mid, AXLE], [0, 1, 0], [0, 0, -1], (q) => blade(q, look, lead - 90, 1), { layer: 4.1 });
    w.decal([X + 4.4, STRIP.mid, AXLE], [0, 1, 0], [0, 0, -1], (q) => blade(q, look, tail + BLADE - 90), { layer: 5.1 });
    w.cylinder({ at: [X + 4, STRIP.mid, AXLE], axis: "x", r: 15, h: 9, color: look.brass, layer: 5.2, n: 48 });
    if (arc > 0) w.paint([X, 0, 0], () => { const pts = range(61, (i) => w.p(rim(lerp(tail, lead, i / 60), R + 11))), tick = [tail, lead].map((a) => [w.p(rim(a, R + 5)), w.p(rim(a, R + 17))]), at = w.p(rim(lead, R + 22)), px = g.px; g.line([pts, ...tick], { stroke: look.light, width: 1.8, alpha: arc }).label(`${Math.round(s.open)}°`, [Math.min(at[0] + 3 * px, view[2] - 48 * px), at[1] - (s.open > 150 ? 0 : 8 * px)], { size: 20, serif: true, color: look.light, anchor: "start", alpha: arc, halo: look.ground }); }, { layer: 8 });
    w.done();
  },
  notes: {
    answer: "The shutter angle does. A disc with an opening turns once for every frame, and light reaches the film only while the opening passes. A wide opening lets a moving thing travel farther in each frame, so it smears more. Most movies use 180 degrees, half a turn, which is 1/48 of a second.",
    meet: [["Saving Private Ryan", "The beach landing was filmed with narrow openings of 45 and 90 degrees. Flying sand looks like separate grains, and every step looks harsh."], ["Your phone", "It has no disc, but movie apps still offer 180 degrees. They mean the sensor collects light for half the time between two frames."], ["Digital cameras", "With no film to move, the sensor can collect light for almost the whole turn. The picture goes soft and dreamy."], ["Stop motion", "A puppet stands still for every picture, so nothing smears. That is part of why it looks a little jerky."]],
    number: ["1/48 s", "How long each frame sees the light with a 180 degree opening, at 24 frames a second."],
    wrong: ["Blur in a movie frame is a mistake.", "Movies need it. Without the smear, fast things seem to hop from place to place."],
    about: { name: "Rotary disc shutter", wiki: "https://en.wikipedia.org/wiki/Rotary_disc_shutter" }, see: ["photography/motion-blur", "photography/focal-plane-shutter", "cinema/frame-rate"],
  },
};
const blank = { px: 1, look: LOOK, env: { view: [0, 0, 1, 1] } };
/** Turned rings and a soft shine on the front blade. from is the angle where its metal starts, in page degrees. */
function blade(g, look, from, plain) {
  const a = rad(from), b = rad(from + 360 - BLADE), c = look.iron, pie = [polar(16, b), ...range(17, (i) => polar(16, lerp(b, a, i / 16))), ...range(61, (i) => polar(R, lerp(a, b, i / 60)))];
  g.with({ clip: pie }, () => { g.circle([0, 0], R, { fill: g.linear([-R * 0.7, -R * 0.7], [R * 0.7, R * 0.7], [[0, alpha(shade(c, 0.8), 0.4)], [0.35, alpha(c, 0)], [0.5, alpha(shade(c, 0.8), 0.16)], [0.62, alpha(c, 0)], [1, alpha(look.edge, 0.4)]]) }); for (const r of [150, 146, 58, 30]) g.circle([0, 0], r, { stroke: shade(c, -0.45), width: 0.9, alpha: 0.7 }); g.circle([0, 0], R - 2, { stroke: shade(c, 0.6), width: 1, alpha: 0.6 }); });
  if (!plain) for (const k of [0.2, 0.5, 0.8]) g.circle(polar(44, lerp(a, b, k)), 4.6, { fill: look.brass, stroke: look.edge, width: 1 }).line([polar(44 - 3, lerp(a, b, k)), polar(44 + 3, lerp(a, b, k))], { stroke: look.edge, width: 1.1 });
}
/** Things that slide left by m while the light is on: each point is lit for the part of that time it was covered. */
function streak(g, y, h, color, spans, m) {
  const cov = (x) => clamp(spans.reduce((n, [a, b]) => n + Math.max(0, Math.min(x + m, b) - Math.max(x, a)), 0) / m), xs = [-44, 44]; for (const [a, b] of spans) for (const x of [a - m, a, b - m, b]) if (x > -44 && x < 44) xs.push(x);
  xs.sort((a, b) => a - b); g.rect(-44, y, 88, h, { fill: g.linear([-44, 0], [44, 0], xs.map((x) => [(x + 44) / 88, alpha(color, cov(x))])) });
}
const CAR = 138, back = (j) => 36 - SPEED * (j - 14); // where the back of the train is when frame j begins
/** One frame: she stands on the platform, the train runs past behind her. open is the part of a turn that light came in. */
function scene(g, look, j, past, open, link) {
  const m = Math.max(0.05, SPEED * open), end = back(j), shift = mod(-SPEED * (j + past) + 60, CAR), base = 14.5, body = [], wins = [], doors = [], one = end < 60;
  shot(g, look, { frame: 0, show: ["sky", "moon", "town"], cam: { side: -170 } });
  for (let i = -3; i < 3; i++) { const x1 = one ? end + i * CAR : shift + i * CAR; if (one && i > 0) break; const x0 = x1 - CAR + 4; if (x0 - m > 46 || x1 < -46) continue; body.push([x0, x1]); for (let k = 0; k < 5; k++) wins.push([x0 + 8 + k * 25, x0 + 25 + k * 25]); doors.push([x0 + 2, x0 + 4.5], [x1 - 4.5, x1 - 2]); }
  if (body.length) {
    streak(g, base - 27, 3.4, shade(look.velvet, -0.4), body, m); streak(g, base - 24, 19.5, look.velvet, body, m); streak(g, base - 7.6, 1.5, look.brass, body, m); streak(g, base - 4.8, 4.6, shade(look.velvet, -0.55), body, m);
    streak(g, base - 27.3, 0.5, look.edge, body, m); streak(g, base - 20.6, 11.2, shade(look.velvet, -0.5), wins.map(([a, b]) => [a - 0.7, b + 0.7]), m); streak(g, base - 20, 10, shade(look.light, 0.12), wins, m); streak(g, base + 1.2, 3.4, alpha(look.light, 1), wins.map(([a, b]) => [a + 2, b - 2]), m);
    g.rect(-44, base + 1.2, 88, 3.5, { fill: mix(shade(look.night, -0.4), look.velvet, 0.25), alpha: 0.72 });
  }
  if (one && end > -70) { const y = base - 12, a = end - 1, b = a - m; g.glow([(a + b) / 2, y], 9 + m / 2, look.coat, 0.7); const r = Math.min(m / 2, 1.7); g.rect(b, y - 2.3, m, 4.6, { r, fill: shade(look.coat, 0.18) }).rect(b + m * 0.16, y - 0.7, m * 0.68, 1.4, { r: Math.min(m * 0.3, 0.7), fill: shade(look.coat, 0.7) }); // exactly as long as the way it went
    if (link > 0) { const to = b + 0; g.line([[to, y + 3], [to, 34]], { stroke: look.light, width: 1.2, alpha: 0.85 * link, dash: [3, 3] }); const last = back(j - 1) - 1 - m; if (last < 44) g.line([[last, -34], [last, y]], { stroke: look.light, width: 1.2, alpha: 0.85 * link, dash: [3, 3] }).line([[last - 0.6, y], [a, y]], { stroke: look.light, width: 1.2, alpha: 0.85 * link }); } }
  shot(g, look, { frame: 0, show: ["she"], stand: 1, steps: 1, x: -78 });
}
