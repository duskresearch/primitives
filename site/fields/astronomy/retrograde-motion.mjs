import { add, clamp, hash, lerp, mod, range, smooth, sub, unit } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { star, starSize, watcher } from "./parts.mjs";
import { LEO, LION, STOP } from "./_mars.mjs";
import { above, camera, passing, places, spot } from "./_passing.mjs";
import { calm } from "./_calm.mjs";

// The sky is Mars's real track in 2027, against the real stars of Leo. _passing.mjs holds the camera and the orbits.
const LEAN = -0.361, LOG = Math.log, SKY = { sink: 0, lean: LEAN, day: 110 };
/** The day on show. The button runs it from one end to the other and leaves Earth there. */
const dayNow = (s, env) => (env?.hands && env.since?.pass < 9 ? lerp(-92, 92, env.since.pass / 9) : s.day);

const study = {
  ask: "Why does Mars sometimes go backward across the sky?",
  live: true, still: 13,
  opening: { sink: 1, lean: 0, run: 0, upto: -110, dates: 0, over: 24, back: LOG(400), off: 0, high: 0, aim: 0, nod: 0, day: -95, spin: 0, hold: 0, near: 0, rays: 1, line: 0, fan: 0, names: 0 },
  frame: [-205, -111, 372, 232.5], tall: [-100, -186, 200, 433],
  title: { set: { ...SKY, run: 1, upto: 110 }, at: "bl", room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1], frame: [-205, -111, 372, 232.5], tall: [-100, -186, 200, 433] },
  beats: [
    { say: "Night after night, Mars creeps past the stars. Here it is every ten days as 2027 begins, crossing Leo, the lion.", at: "bl", room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1], set: { ...SKY, upto: STOP[0] }, frame: [-133, -70, 250, 156.25], tall: [-94, -160, 188, 407] },
    { say: "On January 10 it stops. For almost twelve weeks it slides back the way it came. Then it stops again, turns, and carries on.", at: "bl", room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1], set: { ...SKY, upto: 110, dates: 1 }, frame: [-165, -86, 296, 185], tall: [-94, -160, 188, 407] },
    { say: "Now step far back, past the Sun, and look again. Earth and Mars circle it the same way, and neither one turns around. Earth is on the inside track, and it moves faster.", at: "tl", room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1], set: { spin: 1, names: 1, over: 20, back: LOG(420), high: 14, off: 0.05 }, frame: [-215, 41, 430, 268.75], tall: [-124, 10, 248, 536] },
    { say: "To see Mars, we look along a line from Earth, past Mars, to the stars far behind it. While Earth is still well back, the line sweeps forward.", at: "l", room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1], set: { line: 1, fan: 1, day: -46, over: 27, back: LOG(185), off: 0.56 }, frame: [-226, -49, 440, 275], tall: [-120, -112, 240, 520] },
    { say: "Then Earth overtakes.", size: "l", at: "tr", room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1], set: { line: 1, day: 0, over: 24.5, back: LOG(70), aim: 98.8, near: 1, rays: 0 }, frame: [-179, -48, 416, 260], tall: [-88, -76, 176, 380] },
    { say: "As Earth goes by on the inside, the line swings backward. Mars has kept moving forward the whole time.", at: "l", room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1], set: { line: 1, fan: 1, day: 48, over: 27, back: LOG(185), off: 0.56 }, frame: [-226, -49, 440, 275], tall: [-120, -112, 240, 520] },
    { say: "Hold Earth still, as people once thought it was, and Mars has to travel like this, with a red loop each time it goes backward. Johannes Kepler drew its path from 1580 to 1596 and compared it to a pretzel.", at: "r", set: { hold: 1, day: 48, over: 90, nod: 90, back: LOG(900) }, frame: [-134, -115, 268, 291], tall: [-131, -120, 262, 295] },
    { say: "Mars never turns around. Every 26 months Earth catches it and passes it on the inside, and while we pass, our line to Mars swings backward against the stars.", at: "l", room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1], set: { line: 1, fan: 1, day: 92, over: 17.5, back: LOG(362), off: 0.36, high: 10.5 }, frame: [-258, -50, 440, 275], tall: [-120, -96, 240, 520] },
  ],
  play: { say: "Drag Earth along its orbit. Find the two places where Mars seems to stop and turn back.", at: "l", room: [0, 0, 1, 1], tallRoom: [0, 0, 1, 1], set: { day: -20 } },
  handles: [{ key: "day", min: -92, max: 92, label: "Days before or after Earth passes Mars", value: (s, env) => { const d = Math.round(dayNow(s, env)), n = Math.abs(d); return `${n ? `${n} day${n > 1 ? "s" : ""} ${d < 0 ? "before" : "after"} Earth passes Mars` : "Earth is passing Mars"}, and Mars seems to ${STOP.some((q) => Math.abs(d - q) < 2) ? "stand still" : d > STOP[0] && d < STOP[1] ? "go backward" : "go forward"}`; }, from: 9, at: (s, env) => camera(s, env).p(places(s, dayNow(s, env)).E) }],
  buttons: [{ name: "pass", label: "Overtake", from: 9, lasts: 9, set: { day: 92 } }],
  thumb: 7, strip: [2, 4, 6, 7],
  draw(g, s, env) {
    const { look, t } = env, now = dayNow(s, env), run = passing(s, t), day = now + run.days, cam = camera(s, env);
    if (s.sink < 1) night(g, look, s, env);
    calm(g, look, study, { t, n: 210, alpha: 1 - 0.25 * s.hold });
    if (s.nod < 60) heavens(g, look, cam, s, env, s.line > 0 ? lerp(s.upto, now, s.line) : s.upto);
    if (s.sink > 0) above(g, look, cam, s, env, day, run.seen);
    if (s.names > 0) names(g, look, cam, s, env, day);
    if (s.sink < 1) ground(g, look, cam, s, env);
  },
  notes: {
    answer: "Mars never turns around. Earth is closer to the Sun and moves faster, so every 26 months it catches Mars and passes it on the inside. While it passes, the line from Earth through Mars swings back across the far stars. From here, that looks like Mars going backward for two or three months.",
    meet: [["Passing a car", "Pull ahead of a slower car and it seems to slide backward against the far hills, though both of you are driving forward."], ["Why it is a loop", "Mars's path is tilted by about two degrees from ours. So it comes back along a slightly different line, and the track opens into a loop in some years and a zigzag in others."], ["Jupiter does it too", "Earth laps every planet farther out. Jupiter drifts backward for about four months out of every thirteen."], ["Mercury in retrograde", "Mercury is on the inside track, so it is the one overtaking us. It seems to go backward for about three weeks at a time."], ["The word planet", "It comes from the Greek for wanderer, because planets are the lights that move among the stars."]],
    number: ["26 months", "The time from one overtaking of Mars to the next. Earth goes around the Sun a little more than twice while Mars goes around a little more than once."],
    wrong: ["Mars stops and turns around in space.", "It keeps going the same way around the Sun at about 24 kilometers a second. The turning is in our view of it, because we are moving too."],
    about: { name: "Apparent retrograde motion", wiki: "https://en.wikipedia.org/wiki/Apparent_retrograde_motion" }, see: ["astronomy/parallax", "motion/reference-frames", "spaceflight/orbit"],
  },
};
export default study;

/** How low the hills stand, on a wide page and a tall one. */
const base = (env) => (env.tall ? 104 : 60);
/** The glow low in the night sky. */
function night(g, look, s, env) { const y = base(env) + 6; g.flood(g.linear([0, y - 150], [0, y], [[0, look.ground], [0.4, mix(look.ground, look.sea, 0.08)], [1, mix(look.ground, look.sea, 0.5)]]), { alpha: 1 - s.sink }); }

/** Leo, and Mars's track across it with a spot every ten days. */
function heavens(g, look, cam, s, env, upto) {
  const a = clamp(1 - s.nod / 30), space = s.sink, head = s.run > 0.5 ? lerp(-110, 110, mod(env.t / 26, 1)) : upto, ends = s.run > 0.5 ? clamp(Math.min(head + 110, 110 - head) / 6) : clamp((upto + 110) / 4), at = LEO.map(([, l, u]) => cam.star(l, u)), track = (lo, hi) => (hi > lo ? range(Math.ceil(hi - lo) + 1, (i) => spot(cam, Math.min(hi, lo + i))) : []);
  g.line(LION.map(([i, j]) => { const d = unit(sub(at[j], at[i])); return [add(at[i], d, 2.2), add(at[j], d, -2.2)]; }), { stroke: look.cream, width: 1, alpha: 0.26 * a });
  LEO.forEach(([name, , , mag], i) => { star(g, look, at[i], { size: starSize(mag) * 1.25, color: name === "Regulus" ? mix(look.cream, look.sea, 0.25) : look.cream, glow: 0.55, rays: name === "Regulus" ? 9 : 0, alpha: a }); if (name === "Regulus") g.label("Regulus", add(at[i], [0, 24 * g.px]), { size: 14, color: look.cream, alpha: 0.75 * a * clamp(1 - space * 3) * (1 - s.run) }); });
  if (space > 0) g.line(track(-110, 110), { stroke: look.cream, width: 1.3, dash: [2, 5], alpha: 0.5 * space * a });
  for (const [lo, hi, back] of [[-110, Math.min(upto, STOP[0]), 0], [STOP[1], upto, 0], [STOP[0], Math.min(upto, STOP[1]), 1]]) { const l = track(lo, hi); if (l.length > 1) g.line(l, { stroke: back ? look.rust : look.cream, width: back ? 3.2 : 1.7, alpha: (back ? 1 : 0.65) * a }); }
  for (let d = -110; d <= upto; d += 10) dot(g, look, spot(cam, d), size(d), a * (d > STOP[0] && d < STOP[1] ? 1 : 0.88));
  const h = spot(cam, head), r = size(head) * 1.3; g.glow(h, r * 6, look.rust, 0.65 * a * ends); dot(g, look, h, r, a * ends);
  if (s.dates > 0) for (const [d, text, off] of [[STOP[0], "January 10", env.tall ? [2, -32] : [-30, -26]], [0, "February 19", [-34, -28]], [STOP[1], "April 1", env.tall ? [2, -26] : [34, -20]]]) g.label(text, add(spot(cam, d), [off[0] * g.px, off[1] * g.px]), { size: 14, bold: true, color: look.light, alpha: s.dates * clamp(1 - space * 3), halo: true });
}
/** Mars looks bigger and brighter the nearer it is. */
const size = (d) => 1.9 * Math.exp(-((d / 92) ** 2) * 0.72);
const dot = (g, look, p, r, a) => g.glow(p, r * 3, look.rust, 0.35 * a).circle(p, r, { fill: g.radial(p, r, [[0, mix(look.rust, look.light, 0.6)], [0.55, shade(look.rust, 0.14)], [1, look.rust]], add(p, [-r * 0.3, -r * 0.3])), alpha: a });

/** Hills, trees and two people out looking. They sink away when we leave the ground. */
function ground(g, look, cam, s, env) {
  const [x0, , x1, y1] = env.view, tall = env.tall, low = base(env), down = 1.15 * (y1 - low + 40) * s.sink, far = mix(look.ground, look.sea, 0.2), rise = tall ? 6 : 24;
  const ridge = (x, k) => (k ? low + 19 + 5 * Math.sin(x / 41 + 0.7) + 2 * Math.sin(x / 17 + 2) - rise * smooth((x + (tall ? 40 : 0)) / 84) : low + 4 * Math.sin(x / 23) + 5 * Math.sin(x / 57 + 1.9));
  g.with({ at: [0, down] }, () => {
    const hill = (k, c) => { const top = range(81, (i) => { const x = lerp(x0 - 4, x1 + 4, i / 80); return [x, ridge(x, k)]; }); g.poly([...top, [x1 + 4, y1 + 4], [x0 - 4, y1 + 4]], { fill: c }); };
    for (let i = 0; i < 46; i++) { const x = -230 + 10 * (i + hash(i, 5)), h = 5 + 7 * hash(i, 8), y = ridge(x, 0) + 1; if (hash(i, 9) > 0.35) g.poly([[x - h * 0.2, y], [x, y - h], [x + h * 0.2, y]], { fill: far }); }
    hill(0, far); hill(1, look.ground);
    const at = tall ? 30 : 88, tallness = tall ? 31 : 30, rim = mix(look.ground, look.sea, 0.8), mars = add(spot(cam, 0), [0, -down]), kid = at + tallness * 0.5;
    watcher(g, look, [kid, ridge(kid, 1) + 1], tallness * 0.64, mars, { color: look.ground, rim }); watcher(g, look, [at, ridge(at, 1) + 1], tallness, mars, { color: look.ground, point: 1, rim });
  });
}

/** What is what, the first time we see it from outside. */
function names(g, look, cam, s, env, day) {
  const { E, M } = places(s, day), a = clamp(s.names * 2 - 1);
  for (const [q, r, name, c] of [[E, 12, "Earth", mix(look.sea, look.cream, 0.55)], [M, 7.4, "Mars", shade(look.rust, 0.4)]]) { const p = cam.p(q); g.label(name, add(p, [0, -(r * cam.scale(q) * (env.tall ? 1.35 : 1) + 15 * g.px)]), { size: 16, bold: true, color: c, alpha: a, halo: true }); }
}
