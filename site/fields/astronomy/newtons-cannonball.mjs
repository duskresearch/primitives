import { TAU, add, clamp, lerp, part, polar, rad, range, sub, unit } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { earth, moon } from "./parts.mjs";
import { R, TOP, cannon, mountain, spot } from "./_mountain.mjs";
import { calm } from "./_calm.mjs";
import { steady } from "./_steady.mjs";

// Seen from above the north pole, so everything goes around counterclockwise. 300 units are Earth's radius, 6,371 km.
// The mountain is 7 percent of that, about 450 km: above the air, where a ball needs 7.65 km/s to go in a circle.
const VC = 7.647, KM = 6371 / R, MOON_AT = 690, STEP = rad(26);
/** One shot, solved exactly: distance from Earth's middle at each angle, the minutes it takes, and where it lands. */
function shot(v) {
  const q = (v / VC) ** 2, r = (a) => (TOP * q) / (1 + (q - 1) * Math.cos(a)), c = ((q * TOP) / R - 1) / (q - 1), lands = q < 1 && c > -1, end = lands ? Math.acos(Math.min(1, c)) : TAU, n = 220, pts = [spot(TOP, 0)], min = [0];
  for (let i = 1; i <= n; i++) { const a = (end * i) / n, m = (end * (i - 0.5)) / n; pts.push(spot(r(a), a)); min.push(min[i - 1] + ((r(m) * KM) ** 2 * (end / n)) / (TOP * KM * v) / 60); }
  return { r, lands, end, pts, min, all: min[n], angle: (t) => { if (lands && t >= min[n]) return end; t %= min[n]; let i = 1; while (i < n && min[i] < t) i++; return (end * (i - 1 + part(t, min[i - 1], min[i]))) / n; }, upto: (a) => (a <= 0 ? [] : [...pts.slice(0, Math.floor((Math.min(a, end) / end) * n) + 1), spot(r(Math.min(a, end)), Math.min(a, end))]) };
}
const speedTo = (d) => { const c = Math.cos(rad(d)); return VC * Math.sqrt((1 - c) / (TOP / R - c)); };
const FAN = [6, 9, 13, 18, 24, 31, 40, 52, 70, 100, 145].map(speedTo).map(shot), REACH = 21; // the arrow: 21 units for each km/s
const DISC = range(900, (i) => polar(1, (i / 900) * TAU));
const FULL = [0, 0, 1, 1];

const study = {
  even: true, // this page keeps its subject in view by itself while the camera zooms
  ask: "How can a cannonball keep falling and never land?",
  live: true, still: 0,
  opening: { v: speedTo(12), go: 0, fan: 0, trace: 1, level: 0, fall: 0, gap: 0, wheel: 0, moon: 0, aim: 0, late: 0 },
  frame: [-33, -342, 60, 44], tall: [-26, -350, 44, 54],
  title: { set: { v: VC, go: 47, fan: 11, late: 1 }, at: "tl", room: FULL, tallRoom: FULL, frame: [-316, -410, 420, 262], tall: [-216, -500, 300, 649] },
  beats: [
    { say: "A cannon stands on a mountain so tall that there is no air up there to slow the ball. It fires level with the ground.", at: "r", set: { go: 1.7 } },
    { say: "Gravity pulls the ball down from the moment it leaves. It falls as it flies, and it lands.", at: "tr", room: FULL, set: { go: 12 }, frame: [-104, -366, 160, 100], tall: [-84, -334, 112, 138] },
    { say: "More powder, more speed. Gravity pulls the ball down as hard as before, but now it covers more ground before it lands.", at: "tl", room: FULL, set: { v: speedTo(31), go: 31, fan: 5 }, frame: [-225, -388, 320, 200], tall: [-190, -338, 226, 270] },
    { say: "On a shot this long, it starts to matter that Earth is round. The ground curves down and away underneath the ball.", at: "bl", set: { v: speedTo(45), go: 45, level: 1 }, frame: [-268, -338, 300, 146], tall: [-246, -372, 272, 280] },
    { say: "At about 7.6 kilometers a second, this high up, the two match. The ball falls below its straight path, the ground curves away as fast, and the gap between them stays the same.", at: "bl", set: { v: VC, go: 44, fall: 1, gap: 1 }, frame: [-262, -346, 300, 150], tall: [-262, -372, 290, 280] },
    { say: "So it falls all the way around.", size: "l", at: "r", set: { v: VC, go: 208, wheel: 1 }, room: [0.02, 0.12, 0.58, 1], tallRoom: [0, 0.07, 1, 0.84], frame: [-358, -358, 716, 716], tall: [-362, -362, 724, 724] },
    { say: "An hour and a half later it comes up behind the cannon, as fast as it left. (Earth's own turning is left out here.) Nothing has slowed it down, so it goes around again. That is an orbit.", at: "tr", room: FULL, set: { v: VC, go: 355.4 }, frame: [-62, -345, 100, 62.5], tall: [-22, -333, 56, 74] },
    { say: "The Moon does the same, much farther out than it is drawn here. Earth pulls it down all the time, and it moves sideways fast enough to keep missing.", at: "tr", room: FULL, set: { v: VC, go: 420, moon: 1 }, frame: [-700, -688, 1000, 625], tall: [-600, -978, 640, 1385], tallRoom: FULL },
  ],
  play: { say: "Pull the arrow to load more speed, then fire. Find the slowest shot that never lands.", at: "r", set: { v: 6.2, go: 0, fan: 0, aim: 1, moon: 0 }, room: [0.02, 0.13, 0.655, 1], tallRoom: [0, 0.09, 1, 0.82], frame: [-360, -350, 720, 744], tall: [-362, -352, 724, 744] },
  buttons: [{ name: "fire", label: "Fire", from: 9, lasts: 16 }],
  handles: [{ key: "v", min: 1.5, max: 8, label: "Speed of the ball, in kilometers a second", value: (s) => { const p = shot(s.v); return `${s.v.toFixed(2)} kilometers a second, and the ball ${p.lands ? `lands after ${(Math.round((p.end * 6371) / 100) * 100).toLocaleString("en-US")} kilometers` : `never lands. It is back in ${Math.round(p.all)} minutes`}`; }, from: 9, at: (s) => [-REACH * s.v, -TOP] }],
  thumb: 0, strip: [2, 3, 5, 6],
  draw(g, s, env) {
    const { look, t } = env, px = g.px, path = shot(s.v), fired = env.hands && env.since.fire < 1e6, mins = fired ? env.since.fire * 10 : 0, lap = path.lands ? 0 : Math.floor(mins / path.all), go = s.aim > 0.5 ? (fired ? path.angle(mins) + lap * TAU : 0) : rad(s.go), here = path.lands ? Math.min(go, path.end) : go;
    calm(g, look, study, { t, n: 170, seed: 4 });
    const move = steady(env, study);
    g.with({ at: move }, () => {
      const sun = [-1e6, lerp(3.2e5, 7.5e5, s.late), lerp(5.2e5, -2.5e5, s.late)], w = space(g, { yaw: 0, pitch: 90 }), air = mix(look.sea, look.cream, 0.45);
      if (s.moon > 0) theMoon(g, look, s.moon, sun, rad(env.tall ? 30 : 45));
      g.circle([-10, -4], R + 17, { fill: g.radial([-10, -4], R + 17, [[0, alpha(air, 0.8)], [0.3, alpha(air, 0.42)], [0.65, alpha(air, 0.12)], [1, alpha(air, 0)]], [0, 0], R - 1), blend: "screen" });
      earth(w, look, { r: R, sun, tilt: 0, spin: 172, cities: 0.8, night: 0.9, air: 0 }); g.with({ clip: DISC.map((p) => [p[0] * (R + 0.8 * px), p[1] * (R + 0.8 * px)]) }, () => w.done());
      // shots that fell short
      for (const [i, f] of FAN.entries()) { const a = clamp(s.fan - i); if (a > 0 && f.end < TAU) { g.line(f.pts, { stroke: mix(look.light, look.cream, 0.5), width: 1.3, alpha: a * lerp(0.5, 0.95, i / 7) }); splash(g, look, f.end, a); } }
      if (s.level > 0) flat(g, look, s.level, path, go);
      // where it is going and where it has been
      if (s.trace > 0) g.line(path.pts, { stroke: look.cream, width: 1.2, dash: [2, 5], alpha: 0.6 * s.trace });
      if (s.wheel > 0) wheel(g, look, s.wheel, go);
      if (s.fall > 0) falling(g, look, s.fall, s.gap, go);
      const been = go > TAU ? path.pts : path.upto(here); if (been.length > 1) g.line(been, { stroke: look.light, width: 7, alpha: 0.16, cap: "butt" }).line(been, { stroke: look.light, width: 2.4, alpha: 0.95, cap: "butt" });
      if (path.lands && here >= path.end - 1e-3) splash(g, look, path.end, 1, true);
      mountain(g, look);
      cannon(g, look, go > 0 && go < 0.06 ? 1 - go / 0.06 : fired ? 1 - clamp(env.since.fire / 0.5) : 0, clamp((24 * px) / 7.4, 1, 2.6));
      if (s.aim > 0.02) { const tip = [-REACH * s.v, -TOP]; g.arrow([-2, -TOP], tip, { stroke: look.rust, width: 4.5, head: 18, alpha: s.aim }).label(`${s.v.toFixed(2)} km/s`, add(tip, [-8 * px, -26 * px]), { size: 18, bold: true, alpha: s.aim, halo: true }); }
      ball(g, look, spot(path.r(here), here), go > 0 ? 1 : 0, been);
      if (fired && s.aim > 0.5) result(g, look, path, here, lap);
    });
  },
  notes: {
    answer: "It has to go sideways fast enough. A ball fired level always falls, but Earth is round, so the ground curves away beneath it. At nearly 8 kilometers a second the ground curves away as fast as the ball falls. It never gets closer, and it circles Earth until something slows it down.",
    meet: [["Newton's book", "Isaac Newton described a ball shot from a mountaintop to show that the force that drops a stone also holds the Moon. The drawing was printed in 1728, the year after he died."], ["The space station", "It falls around Earth about 16 times a day, some 400 kilometers up."], ["The Moon", "It moves sideways at about 1 kilometer a second. Farther out, Earth's pull is weaker, so a slower speed is enough."], ["Halfway around", "A shot that gets halfway around without landing never lands. The second half of its path is a mirror image of the first, back up to the cannon."]],
    number: ["5 m", "How far a dropped stone falls in its first second. It is also how far the ground curves down over 8 kilometers. That match is why 8 kilometers a second is the speed to reach."],
    wrong: ["Things in orbit are too high up for gravity to reach.", "At the height of the space station, gravity is still about 90 percent as strong as on the ground. It is what bends the path into a circle."],
    about: { name: "Newton's cannonball", wiki: "https://en.wikipedia.org/wiki/Newton%27s_cannonball" }, see: ["spaceflight/orbit", "motion/free-fall", "spaceflight/weightlessness"],
  },
};
export default study;

/** The iron ball, never too small to follow. */
function ball(g, look, c, on, been) {
  if (on <= 0) return; const r = Math.max(0.78, 7 * g.px);
  if (been.length > 1) g.glow(c, r * 3.4, look.rust, 0.5);
  iron(g, look, c, r);
}
const iron = (g, look, c, r, a = 1) => g.circle(c, r, { fill: g.radial(c, r * 1.05, [[0, shade(look.rust, 0.5)], [0.35, look.rust], [1, shade(look.rust, -0.42)]], add(c, [-r * 0.35, -r * 0.4])), stroke: look.edge, width: 1, alpha: a });
/** Dust thrown up where a ball lands. */
function splash(g, look, a, k, fresh) {
  const c = spot(R, a), L = (fresh ? 17 : 8) * g.px; g.line(range(5, (i) => { const f = -Math.PI / 2 - a + (i - 2) * 0.5; return [add(c, polar(L * 0.35, f)), add(c, polar(L * (i % 2 ? 0.8 : 1), f))]; }), { stroke: look.cream, width: fresh ? 1.9 : 1.1, alpha: k * 0.9 });
}
/** Ground as it would lie if Earth were flat, where the shot would have ended on it, and how far the real ground has curved below. */
function flat(g, look, k, path, go) {
  const px = g.px, far = R * Math.sin(Math.min(go, rad(52))) * k, brass = mix(look.brass, look.cream, 0.3), x0 = -far - 16;
  if (far < 40) return;
  g.poly([[-20, -R], [x0, -R], [x0 + 3, -R + 3.2], [-20, -R + 3.2]], { fill: g.linear([0, -R], [0, -R + 3.2], [[0, look.land], [1, shade(look.land, -0.45)]]), stroke: look.edge, width: 1, alpha: 0.94 * k });
  for (const x of [80, 120, 160, 200]) if (x < far + 1) g.arrow([-x, -R + 3.2], [-x, -Math.sqrt(R * R - x * x)], { stroke: brass, width: 3.2, head: 13, alpha: k });
  const hit = path.pts.findIndex((p, i) => i > 4 && p[1] > -R), c = path.pts[hit]; if (c && c[0] > -far) g.line(range(5, (i) => { const f = -Math.PI / 2 + (i - 2) * 0.5; return [add(c, polar(13 * px, f)), add(c, polar((i % 2 ? 19 : 23) * px, f))]; }), { stroke: look.cream, width: 1.6, alpha: 0.8 * k }).circle(c, 9 * px, { fill: alpha(look.ground, 0.7), stroke: look.cream, width: 1.8, dash: [4, 3], alpha: k });
  g.label("flat ground", [x0, -R - 13 * px], { size: 17, bold: true, anchor: "start", color: mix(look.land, look.cream, 0.45), alpha: clamp(k * 3 - 2) });
}
/** Its straight path if nothing pulled, how far it has fallen below that, and its height above the ground. */
function falling(g, look, k, gap, go) {
  const px = g.px, far = Math.min(go, rad(60)), on = [11, 22, 33, 44].map(rad).filter((a) => a <= far + 0.01), end = [-TOP * far - 12, -TOP], z = clamp(1 / px / 4.4, 0.62, 1);
  g.line([[-3, -TOP], end], { stroke: look.rust, width: 2, dash: [8, 7], alpha: k });
  for (const a of on) {
    const p = [-TOP * a, -TOP], c = spot(TOP, a), foot = spot(R, a), n = unit(sub(foot, c)), side = [n[1], -n[0]];
    if (gap > 0) for (const [col, wide] of [[look.edge, 7 * z], [look.brass, 4 * z]]) g.line([[foot, c], ...[foot, add(c, n, 11 * z * px)].map((q) => [add(q, side, -7 * z * px), add(q, side, 7 * z * px)])], { stroke: col, width: wide, alpha: gap, cap: "butt" });
    g.arrow(p, add(c, unit(sub(c, p)), -7 * z * px), { stroke: look.rust, width: 4 * z, head: 16 * z, alpha: k }); iron(g, look, p, 4.5 * z * px, k); iron(g, look, c, 7.5 * z * px, k);
  }
  g.label("its straight path", add(end, [0, -14 * px]), { size: 17, bold: true, anchor: "start", color: shade(look.rust, 0.36), alpha: clamp(k * 3 - 2) });
}
/** The same thing again and again: it sets off straight, and falls back to the circle. */
function wheel(g, look, k, go) {
  const z = clamp(1 / g.px / 1.1, 0.55, 1);
  for (const i of range(13)) { const a = i * STEP, b = a + STEP, on = k * clamp((Math.min(go, TAU) - b) / 0.1 + 1); if (on <= 0) break; const c = spot(TOP, a), p = add(c, [-Math.cos(a), Math.sin(a)], TOP * STEP); g.line([c, p], { stroke: look.rust, width: 1.8, dash: [8 * z, 6 * z], alpha: on }).arrow(p, spot(TOP + 2 * g.px, b), { stroke: look.rust, width: 4 * z, head: 16 * z, alpha: on }); }
}
/** What came of the shot, printed on the Arctic Ocean as on a map: how far away it landed, or how long it took to come back. */
function result(g, look, path, here, lap) {
  const px = g.px, down = path.lands && here >= path.end - 1e-3; if (!down && lap < 1) return;
  const at = [-14, 26], big = clamp(27 / px, 21, 30), text = down ? `${(Math.round((path.end * 6371) / 100) * 100).toLocaleString("en-US")} km` : `${Math.round(path.all)} minutes`;
  g.label(down ? "it lands after" : "it is back in", add(at, [0, -0.62 * big * px]), { size: big * 0.6, bold: true, color: look.edge }).label(text, add(at, [0, 0.42 * big * px]), { size: big, bold: true, color: look.edge });
}
/** The Moon, drawn at its true size but much too near, and the straight line it keeps falling away from. */
function theMoon(g, look, k, sun, a) {
  const D = MOON_AT, c = spot(D, a), d = [-Math.cos(a), Math.sin(a)], b = a + 0.38, end = add(c, d, D * 0.38), w = space(g, { yaw: 0, pitch: 90 });
  const run = (u0, u1) => range(41, (i) => spot(D, lerp(u0, u1, i / 40))), tail = run(a, a - 1.15); g.line(tail, { stroke: g.linear(tail[0], tail[40], [[0, look.light], [0.6, alpha(look.light, 0.4)], [1, alpha(look.light, 0)]]), width: 2.4, alpha: k, cap: "butt" })
    .line(run(a, a + (a < 0.7 ? 0.7 : 1.4)), { stroke: look.cream, width: 1.4, dash: [2, 5], alpha: 0.75 * k });
  g.line([c, end], { stroke: look.rust, width: 2, dash: [8, 7], alpha: k }).arrow(end, spot(D, b), { stroke: look.rust, width: 4.5, head: 18, alpha: k });
  moon(w, look, { at: [c[0], -c[1], 0], r: 0.273 * R, earth: [0, 0, 0], sun, alpha: k }); w.done();
}
