// A bicycle wheel hangs from a rope by one end of its axle. The rope is the z axis and the axle points along x when phi is 0.
// Real time and real size: steady circling with a level axle is g D / (k^2 w), whatever the wheel weighs.
import { space, turned } from "../../engine/solid.mjs";
import { add, clamp, lerp, part, perp, phase, rad, range, smooth, sub, unit } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { G, force } from "./parts.mjs";

const R = 33, D = 15, END = 28, TURNS = 2.5, K2 = 0.85 * R * R, SPIN = TURNS * 2 * Math.PI, RATE = (G * D) / (K2 * SPIN); // 1.01 rad/s: once around in 6.2 s
const BEND = 24, START = -14, WHEEL = 2, BRASS = 1.5; // the bend of the path, drawn large, then kilograms
/** How fast it circles with the brass weight x cm behind the rope. It stops at 20, where 1.5 kg balances the 2 kg wheel. */
const rate = (x) => (G * (WHEEL * D - BRASS * x)) / (WHEEL * K2 * SPIN);
const deg = (a) => (a * 180) / Math.PI, about = (p, a) => { const c = Math.cos(rad(a)), n = Math.sin(rad(a)); return [p[0] * c - p[1] * n, p[0] * n + p[1] * c, p[2]]; }, plus = (a, b) => a.map((v, i) => v + b[i]);
/** From one direction to another the short way, so a turning clock can hand over to a still picture. */
const between = (a, b, f) => (f <= 0 ? a : f >= 1 ? b : deg(Math.atan2(lerp(Math.sin(rad(a)), Math.sin(rad(b)), f), lerp(Math.cos(rad(a)), Math.cos(rad(b)), f))));
/** A still wheel swinging down on its rope: a real pendulum, with the wheel's own reluctance to tip counted in. */
const SWING = (() => { const k = (G * D) / (D * D + K2 / 2), out = [0]; let a = 0, v = 0; for (let i = 0; i < 1200; i++) { v += (k * Math.cos(a) - 3.4 * v) * 0.002; a += v * 0.002; if (i % 10 === 9) out.push(deg(a)); } return out.map((d, i) => lerp(d, 90, smooth(part(i, 90, 120)))); })();
const swung = (u) => { const i = clamp(u) * (SWING.length - 1), j = Math.min(SWING.length - 2, Math.floor(i)); return lerp(SWING[j], SWING[j + 1], i - j); };

function pose(s, env) {
  const t = env.t ?? 0, go = env.since?.go ?? Infinity, off = go < 1e6, run = smooth(part(s.live, 0.6, 1)), free = smooth(part(s.free, 0.6, 1));
  const story = s.fall < 0.5 ? lerp(230, 0, phase(s.fall, 0.08, 0.44)) : 40 * phase(s.fall, 0.52, 0.76), held = off ? Math.min(230, 490 * go * go) : lerp(230, 0, smooth(s.held));
  return { run, spin: between(s.go, 360 * TURNS * t, run), phi: off ? deg(rate(s.x) * Math.max(0, go - 0.1)) : between(BEND * tilt(s), START + deg(RATE * t), free), droop: swung(part(s.fall, 0.56, 1)), stick: Math.min(story, held) };
}
/** The whole wheel follows the two pieces that were pushed. */
const tilt = (s) => smooth(part(s.turn, 0, 0.55));
const eye = (s, g) => space(g ?? { look: { ink: "#000", edge: "#000" } }, { yaw: s.yaw, pitch: s.pitch });

export default {
  ask: "Why doesn't a spinning wheel fall when you let go of one end?",
  live: true, still: 0,
  opening: { yaw: -30, pitch: 14, live: 1, free: 1, fall: 0, held: 0, go: 0, slim: 0, turn: 0, push: 0, both: 0, corner: 0, trail: 0, rose: 0, tail: 0, x: 8 },
  frame: [-40, -46, 80, 86], tall: [-38, -62, 76, 104],
  title: { set: {}, frame: [-29, -40, 66, 78], tall: [-32, -56, 72, 96], room: [0.38, 0.02, 1, 1], at: "bl" },
  beats: [
    { say: "A rope holds one end of the axle and a stick holds the other. Take the stick away from a still wheel, and it drops.", at: "l", set: { live: 0, free: 0, fall: 1, yaw: -32, pitch: 17 }, frame: [-36, -37, 80, 88], tall: [-37, -44, 80, 108] },
    { say: "Spin the wheel first, and it stays up. The free end moves off sideways instead, and the whole wheel circles the rope. This is called precession.", at: "r", set: { pitch: 30, yaw: -20, trail: 1 }, frame: [-48, -52, 96, 92], tall: [-39, -66, 78, 108] },
    { say: "Stop the clock. The weight of the wheel is still tipping it. That pushes the top of the rim outward and the bottom inward.", at: "l", set: { live: 0, free: 0, yaw: -13, pitch: 12, push: 1 }, frame: [-14, -40, 62, 94], tall: [-22, -46, 72, 100] },
    { say: "The top piece is already racing around, so the push can't throw it straight out. It only bends the path. The bend is drawn large here.", at: "l", set: { live: 0, free: 0, yaw: -48, pitch: 24, push: 1, slim: 1, go: 46 }, room: [0.32, 0, 1, 1], frame: [-16, -35, 40, 33], tall: [-15, -38, 38, 44] },
    { say: "The new path pulls farther and farther away from the old one. The gap is widest a quarter of a turn later, at the side of the wheel.", at: "r", room: null, set: { live: 0, free: 0, yaw: -48, pitch: 24, slim: 1, go: 90, corner: 1 }, frame: [-22, -36, 62, 74], tall: [-24, -46, 66, 88] },
    { say: "The bottom piece was pushed the other way. A quarter of a turn later it is farthest in, on the far side.", at: "l", set: { live: 0, free: 0, yaw: -48, pitch: 30, slim: 1, go: 90, both: 1 }, frame: [-26, -38, 68, 76], tall: [-26, -48, 66, 88] },
    { say: "The whole wheel\nhas turned sideways.", size: "l", at: "l", set: { live: 0, free: 0, yaw: -48, pitch: 34, slim: 1, go: 90, both: 1, turn: 1 }, frame: [-26, -42, 72, 82], tall: [-26, -52, 70, 96] },
    { say: "The weight never stops tipping, and the spin carries every push a quarter of a turn around. So the wheel keeps turning sideways, where a still one would fall.", at: "r", set: { yaw: 0, pitch: 63, rose: 1 }, frame: [-40, -44, 80, 88], tall: [-39, -52, 78, 100] },
  ],
  play: { say: "Slide the brass weight along the axle, then let go of the wheel. Find the spot where the circling stops, and see what happens beyond it.", at: "bl", set: { free: 0, held: 1, tail: 1, rose: 0, yaw: -26, pitch: 24, x: 8, trail: 1 }, frame: [-58, -42, 106, 82], tall: [-46, -58, 92, 108], room: [0.26, 0.05, 0.97, 0.8] },
  handles: [{ key: "x", min: 5, max: 38, step: 1, glide: true, label: "Brass weight, centimeters behind the rope", from: 9, value: (s) => `${Math.round(s.x)} centimeters behind the rope. ${Math.abs(rate(s.x)) < 0.02 ? "The two sides balance, and the wheel stays where it is" : `The wheel goes ${rate(s.x) < 0 ? "backward " : ""}around the rope once in ${Math.round((2 * Math.PI) / Math.abs(rate(s.x)))} seconds`}`, at: (s, env) => eye(s).p(about([-s.x - 60 * (1 - s.tail), 0, 0], pose(s, env).phi)) }],
  buttons: [{ name: "go", label: "Let go", from: 9, lasts: 8 }],
  thumb: 0, strip: [1, 2, 5, 8],
  draw(g, s, env) {
    const { look } = env, w = eye(s, g), q = pose(s, env), T = [["y", 90 + q.droop], ["z", q.phi]], P = (u, v, h) => turned([u, v, h], T);
    const at = (a, r = R, h = D) => P(-r * Math.cos(rad(a)), -r * Math.sin(rad(a)), h); // a is counted from the top, the way the wheel spins
    const leaving = s.rose > 0.002, turned1 = tilt(s), low = leaving ? 0 : 90 * smooth(s.both), bent = (a, k) => BEND * smooth(clamp((k ? low : s.go) / 25)), hub = about([D, 0, 0], BEND * turned1), old = (a) => [D, -R * Math.sin(rad(a)), R * Math.cos(rad(a))], fresh = (k) => (a) => plus(hub, about([0, -R * Math.sin(rad(a)), R * Math.cos(rad(a))], bent(a, k)));
    const arc = (f, a, b, r, color, n = Math.max(2, Math.ceil((b - a) / 6)), nudge = 0) => round(w, look, range(n + 1, (i) => f(a + ((b - a) * i) / n)), r, color, b - a === 360, nudge);
    const rubber = mix(look.night, look.edge, 0.4), blue = shade(look.sea, -0.12), slim = smooth(s.slim), kicked = s.go > 0.01 && !leaving, fat = leaving ? 1 : Math.max(1 - slim, smooth(part(s.turn, 0.45, 1)));
    // the rope, in short lengths so the wheel can pass before and behind it, and the brass ring at its end
    const hemp = mix(look.cream, look.wood, 0.42), lay = Math.cos(rad(s.pitch)); for (const i of range(48)) { const z = 2.2 + i * 3, end = i < 47 ? z + 3.05 : 520; const a = w.p([0, 0, z]), b = w.p([0, 0, end]), o = 0.6 * g.px; w.paint([0, 0, z + 1.5], () => g.line([a, b], { stroke: look.edge, thick: 1.9 + 2 * g.px, cap: "butt" }).cord([[a[0], a[1] + o], [b[0], b[1] - o]], 1.9, hemp, { twist: 1.15, twistAt: i * 3 * lay, outline: 0 })); }
    w.tube({ points: [[0, 0, 2], [0, 0, 5]], r: 1.2, color: shade(look.wood, -0.35), nudge: -3 });
    w.tube({ points: range(18, (i) => about([0, 1.9 * Math.sin((i / 18) * 2 * Math.PI), 0.75 - 1.9 * Math.cos((i / 18) * 2 * Math.PI)], q.phi)), r: 0.4, closed: true, color: look.brass });
    // where a still wheel was on its way down: two pale prints of it
    for (const d of [0, 45]) { const a = clamp((q.droop - d - 6) / 16); if (a > 0) { const pale = mix(look.ground, look.cream, a * (0.5 + d / 220)), dark = mix(look.ground, look.edge, a * 0.5), ring = range(97, (i) => turned([-R * Math.cos((i / 48) * Math.PI), R * Math.sin((i / 48) * Math.PI), D], [["y", 90 + d]])), rod = [[0, 0, 0], turned([0, 0, END], [["y", 90 + d]])]; w.line(rod, { stroke: dark, thick: 1.9, layer: -2 }).line(rod, { stroke: pale, thick: 1.5, layer: -2 }).line(ring, { stroke: dark, thick: 4.2, layer: -2 }).line(ring, { stroke: pale, thick: 3.8, layer: -2 }); } }
    // the same wheel a twelfth of a lap apart, seen from above
    if (s.rose > 0.01) for (const k of range(12)) { const a = clamp(s.rose * 2.2 - k * 0.1); if (a > 0) w.line(range(61, (i) => about(old(i * 6), k * 30)), { stroke: look.cream, thick: 0.8, alpha: 0.75 * a, layer: -1 }).line([about([0, 0, 0], 0), about([END, 0, 0], k * 30)], { stroke: look.cream, thick: 0.6, alpha: 0.5 * a, layer: -1 }); }
    // a pale print of the free end for every quarter of a second behind it
    if (s.trail > 0.01) { const step = deg(env.since?.go < 1e6 ? rate(s.x) : RATE) / 4, most = env.since?.go < 1e6 ? Math.min(24, Math.floor((env.since.go - 0.1) * 4)) : s.held > 0 ? 0 : 20; for (let k = 1; k <= most; k++) w.paint(about([END, 0, 0], q.phi - k * step), (c = w.p(about([END, 0, 0], q.phi - k * step))) => g.circle(c, 1.3, { fill: look.cream, stroke: look.edge, width: 0.7, alpha: s.trail * (1 - k / 26) * 0.9 })); }

    // axle, hub, handle
    const steel = (h0, h1, r, o = {}) => w.cylinder({ at: P(0, 0, h0), turn: T, r, h: h1 - h0, n: 26, color: look.steel, ...o });
    steel(-1.6, 6, 0.6); steel(6, 11.4, 0.6); steel(18.6, 20, 0.6); steel(11.4, 12, 3.1); steel(12, 18, 1.5, { n: 30 }); steel(18, 18.6, 3.1);
    w.lathe({ at: P(0, 0, 19.4), turn: T, profile: [[0.9, 0], [1.35, 0.3], [1.75, 2.6], [1.35, 5], [1.75, 7.4], [1.5, 8.4], [0.7, 8.7], [0.02, 8.7]], n: 26, color: look.wood, gloss: 0.3, creases: [6] });
    // 32 spokes, each leaning past three others on its way to the rim, as on a real wheel
    const lace = lerp(1, 0.42, q.run) * lerp(1, 0.3, slim * (1 - fat)), wire = mix(look.night, look.steel, 0.3);
    if (q.run > 0.01) w.paint(P(0, 0, D), () => g.poly(range(60, (i) => w.p(at(i * 6, 29))), { fill: look.cream, alpha: 0.2 * q.run }));
    for (let i = 0; i < 32; i++) { const a = q.spin + i * 11.25 + 5.6, side = i % 2 ? 1 : -1, lead = i % 4 < 2 ? 67.5 : -67.5; w.line([at(a + lead, 2.7, D + side * 3), at(a, 29.3)], { stroke: wire, width: 1.25, alpha: lace }); }
    // rim and tire, with two strips of tape. While it spins the tape smears, as it does for the eye
    const wide = lerp(7, 22, q.run);
    // the tire peels away along the rim to show the bare circle, and later wraps on again from the two pieces that were pushed
    const tire = 2.1, wraps = fat >= 0.999 ? [[q.spin, q.spin + 360]] : fat < 0.004 ? [] : [0, 180].map((k) => (turned1 > 0 ? [q.spin + k, q.spin + k + 180 * fat] : [q.spin + k + 180 * (1 - fat), q.spin + k + 180]));
    const rim = (a) => at(a, 29.9);
    const whole = fat >= 0.999 && (!kicked || turned1 === 1), circle = (list, size, color, closed) => round(w, look, list.map((a) => at(a)), size, color, closed, 0, [list.map(rim), 0.95, look.steel]);
    if (whole) { // the tape is part of the tire, so the rim passes in front of it on the far side
      const parts = [[-wide, wide, look.marble], [wide, 180 - wide, rubber], [180 - wide, 180 + wide, blue], [180 + wide, 360 - wide, rubber]].flatMap(([a, b, c]) => { const n = Math.ceil((b - a) / 2.4); return range(n, (i) => [q.spin + a + ((b - a) * i) / n, c]); });
      circle([...parts.map((c) => c[0]), q.spin + 360 - wide], parts.map((c) => (c[1] === rubber ? tire : 2.17)), parts.map((c) => c[1]), true);
    } else for (const [a, b] of wraps) { const n = Math.max(2, Math.ceil((b - a) / 2.8)); circle(range(n + 1, (i) => a + ((b - a) * i) / n), tire, rubber, false); }
    if (fat < 0.999 && turned1 === 0) for (const k of [0, 180]) arc(at, q.spin + k, q.spin + k + 180 * (1 - fat), 0.5, look.cream, Math.max(2, Math.ceil(45 * (1 - fat))), 3);
    if (fat > 0.51) w.tube({ points: [at(q.spin + 90, 29.5), at(q.spin + 90, 25.5)], r: 0.4 * smooth(part(fat, 0.5, 0.9)), color: look.brass }); // the valve
    if (turned1 > 0.001 && s.rose < 0.35) arc(old, 0, 360, 0.5 * (1 - smooth(part(s.rose, 0, 0.35))) + 0.01, look.cream, 90, 40);
    for (const [k, color] of [[0, look.marble], [180, blue]]) {
      const gone = k ? low : s.go, path = fresh(k), thin = 0.62 * (1 - smooth(part(s.turn, 0.6, 0.95)));
      if (kicked && gone > 2 && thin > 0.01) { for (let a = 10; a <= gone + 0.01; a += 10) { const o = clamp((gone - a + 2) / 8) * (1 - part(turned1, 0, 0.3)); if (o > 0.01) w.line([old(a + k), path(a + k)], { stroke: k ? shade(blue, -0.3) : color, width: 1.8, alpha: o }); } arc(path, k, k + gone, thin, color, undefined, 6 * turned1); }
      if (!whole) arc(kicked ? path : at, (kicked ? gone : q.spin) + k - wide, (kicked ? gone : q.spin) + k + wide, 2.24, color, Math.ceil(wide / 1.25), -2.4);
    }
    // the stick, with a brass latch that opens to let go
    if (q.stick < 225) {
      const z = -q.stick, open = clamp(q.stick / 5), pin = (a) => [24, 2.1 * Math.cos(a), z + 2.1 * Math.sin(a)], swing = ([x, y, h]) => { const a = -2.1 * open, dy = y - 2.1, dz = h - z; return [x, 2.1 + dy * Math.cos(a) - dz * Math.sin(a), z + dy * Math.sin(a) + dz * Math.cos(a)]; };
      w.cylinder({ at: [24, 0, z - 204], r: 1.25, h: 201, n: 26, color: look.wood, layer: 1 }).cylinder({ at: [24, 0, z - 5.5], r: 1.6, h: 3, n: 26, color: look.brass, layer: 1 });
      w.tube({ points: range(13, (i) => pin(Math.PI + (i / 12) * Math.PI)), r: 0.42, color: look.brass, layer: 1 }).tube({ points: range(11, (i) => swing(pin((i / 10) * Math.PI))), r: 0.42, color: look.brass, layer: 1 });
    }
    // the long rod and its sliding weight come in along the line of the axle
    if (s.tail > 0.005) { const o = 90 * (1 - smooth(s.tail)); for (const h of range(5)) steel(-o - 42 + h * 8.2, -o - 42 + (h + 1) * 8.2, 0.75, h ? { edge: null } : {}); w.cylinder({ at: P(0, 0, -o - s.x - 2.45), turn: T, r: 3.4, h: 4.9, n: 48, lines: 2, rim: 0.1, color: look.brass, gloss: 0.5 }).cylinder({ at: P(0, 0, -o - 43), turn: T, r: 1.2, h: 1.2, n: 24, color: look.brass }); }
    w.done();

    // the pushes. One scale for all three: the tipping of the weight at D is shared by the top and the bottom of the rim
    if (s.push > 0.01) {
      const p = smooth(s.push), out = (z, d) => { const a = w.p([D, 0, z]), b = w.p([D + d, 0, z]); return { at: w.p([D + d * 2.3, 0, z]), dir: [b[0] - a[0], b[1] - a[1]] }; }, per = 52, share = D / (2 * R);
      force(g, look, { ...out(R, 1), size: share * p, per, thick: 1.5 });
      if (slim < 0.98) { force(g, look, { ...out(-R, -1), size: share * p * (1 - slim), per, thick: 1.5, color: shade(blue, -0.3) }); force(g, look, { at: w.p([D, 0, 0]), dir: [0, 1], size: p * (1 - slim), per, thick: 1.7, color: look.edge }); const o = clamp(p * 5 - 4) * (1 - clamp(slim * 8)); if (o > 0.01) g.label("weight", add(w.p([D, 0, 0]), [2.6, per - 7]), { size: 16, anchor: "start", alpha: o, color: look.ink }); }
    }
    // a quarter of a turn, from the top to the side
    if (s.corner > 0.01) { const o = smooth(part(s.corner, 0.4, 1)), c = [D, 0, 0], k = 5, ink = { stroke: look.edge, width: 1.8, alpha: o }; g.line([w.p([D, 0, R - 0.6]), w.p(c), w.p([D, -R + 0.6, 0])], ink).line([w.p([D, 0, k]), w.p([D, -k, k]), w.p([D, -k, 0])], { ...ink, width: 1.3 }); }
  },
  notes: {
    answer: "The weight of the wheel tries to tip it, which pushes the top of the rim outward and the bottom inward. The rim is moving fast, so each push only bends its path, and the bend shows most a quarter of a turn later, at the sides. One side goes out, the other in, and the wheel, now a gyroscope, turns sideways where a still one would fall.",
    meet: [
      ["Space stations", "Four steel wheels of about 98 kilograms, spinning 6,600 times a minute, keep the International Space Station pointing the right way. Motors tilt them, and the push back turns the station."],
      ["The Earth", "The Sun and the Moon tug on the bulge around the Earth's middle. The spinning Earth answers sideways, so its axis goes around once in about 26,000 years and the North Star changes."],
      ["Phones", "A phone knows it is turning from specks of silicon that shake thousands of times a second. When the phone turns, they drift sideways, for the same reason the rim does."],
      ["Riding no hands", "Lean a rolling bicycle to the left and its front wheel turns a little to the left too. The spin helps with that, and so do the slant of the fork and the weight in front of it."],
    ],
    number: ["6.2 s", "One trip around the rope for this wheel, at 2.5 turns a second. Spin it half as fast and the trip takes half as long."],
    wrong: ["A spinning wheel weighs less, so it floats.", "The rope carries the whole weight of the circling wheel, as much as if the wheel hung there still. The spin changes only which way the wheel turns."],
    about: { name: "Gyroscope", wiki: "https://en.wikipedia.org/wiki/Gyroscope" }, see: ["motion/angular-momentum", "motion/moment-of-inertia", "motion/centripetal-force"],
  },
};
/** A round bar along points in space, lit from the upper left. The bright line slides around the bar as it turns, so a ring has no seam. Neighbors share their corners, so the outline runs on unbroken. */
function round(w, look, pts, r, color, closed, nudge, mate) {
  const bars = [[pts, r, color], ...(mate ? [mate] : [])].map(([p, size, paint]) => bar(w, look, p, size, paint, closed)), mid = (p, i) => p[i].map((v, k) => (v + p[i - 1][k]) / 2);
  // a mate runs beside the bar, as a rim does inside its tire: whichever is nearer the eye here goes on top
  for (let i = 1; i < pts.length; i++) { const here = mid(pts, i), over = mate && w.depth(mid(mate[0], i)) < w.depth(here); w.paint(here, () => { if (mate && !over) bars[1](i); bars[0](i); if (over) bars[1](i); }, { nudge }); }
}
/** One bar, piece by piece. Its thickness and color may change from piece to piece. */
function bar(w, look, pts, size, paint, closed) {
  const g = w.g, q = pts.map((p) => w.p(p)), last = q.length - 1, side = q.map((c, i) => { const a = q[i ? i - 1 : closed ? last - 1 : 0], b = q[i < last ? i + 1 : closed ? 1 : last]; return perp(unit(sub(b, a))); });
  return (i) => {
    const r = Array.isArray(size) ? size[i - 1] : size, color = Array.isArray(paint) ? paint[i - 1] : paint, out = r + 1.2 * g.px, a = q[i - 1], b = q[i], u = unit(sub(b, a)), m = side[i - 1], n = side[i], lit = (v) => -0.55 * v[0] - 0.84 * v[1], la = lit(m), lb = lit(n), e = 0.7 * g.px, A = i > 1 || closed ? add(a, u, -e) : a, B = i < last || closed ? add(b, u, e) : b;
    const band = (P, Q, a0, a1, b0, b1, fill) => g.poly([add(P, m, a0), add(Q, n, b0), add(Q, n, b1), add(P, m, a1)], { fill });
    band(a, b, -out, out, -out, out, look.edge); band(A, B, -r, r, -r, r, shade(color, -0.06)); band(A, B, r * (-la * 0.62 - 0.25), r * (-la * 0.62 + 0.25), r * (-lb * 0.62 - 0.25), r * (-lb * 0.62 + 0.25), shade(color, -0.24)); band(A, B, r * (la * 0.4 - 0.15), r * (la * 0.4 + 0.15), r * (lb * 0.4 - 0.15), r * (lb * 0.4 + 0.15), shade(color, 0.3));
  };
}
