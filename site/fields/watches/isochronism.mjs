// Isochronism. Balance wheels let go from different places come home at the same moment, because the pull of the spring grows in step with the turn.
// Every angle here is worked out: the wheel swings as a true spring makes it swing, and the pendulum is solved step by step for its own, weaker pull.
import { space } from "../../engine/solid.mjs";
import { TAU, arc, clamp, deg, lerp, mod, part, polar, rad, range, smooth, solve } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { balance, bar, circle, hairspring, slab } from "./parts.mjs";

const WIDE = 280, NEAR = 80, FLASHES = 5, LIGHT = [-0.55, 0.45, 0.85]; // degrees: the widest swing, and the short one in the race
// A pendulum. Gravity pulls it back with the sine of the angle, which falls short of the angle itself. For small pushes it keeps the wheel's time.
const FINE = 80, fall = (start, turns = 3.4) => { const f = (a) => -TAU * TAU * Math.sin(a), h = 1 / FINE, out = [start]; let a = rad(start), v = 0; for (let i = 0; i < turns * FINE; i++) { const k1 = f(a), a2 = a + (h / 2) * v, k2 = f(a2), v2 = v + (h / 2) * k1, k3 = f(a + (h / 2) * v2), v3 = v + (h / 2) * k2, k4 = f(a + h * v3), v4 = v + h * k3; a += (h / 6) * (v + 2 * v2 + 2 * v3 + v4); v += (h / 6) * (k1 + 2 * k2 + 2 * k3 + k4); out.push(deg(a)); } return out; };
const read = (list, u) => { const i = clamp(u * FINE, 0, list.length - 1.001), k = Math.floor(i); return lerp(list[k], list[k + 1], i - k); };
const slow = (a) => { let x = 1, y = Math.cos(rad(a) / 2); for (let i = 0; i < 30; i++) [x, y] = [(x + y) / 2, Math.sqrt(x * y)]; return 1 / x; }; // how many times longer a wide swing of the pendulum takes
const HIGH = solve((a) => slow(a) - 1.5, 60, 170), WAVES = 8, FALLS = range(WAVES, (i) => fall((HIGH * (i + 1)) / WAVES)), swing = (a, u) => a * Math.cos(TAU * u);

/** Where everything stands. A is the wheel that stays, B the one in the race. Each wave runs along a ribbon that starts at x, y, and P is the length of one swing there and back. */
const lay = (s, tall) => {
  const p = s.two, off = 1500 * s.rib;
  return tall ? { A: [150, 0], B: [150 + s.away, -285], P: 190, x: -52 + off, y1: lerp(326, 200, p), h1: lerp(240, 84, p), k1: lerp(0.57, 0.23, p), C: [150, lerp(800, 398, p)], L: lerp(132, 78, p), y2: lerp(1160, 566, p), h2: lerp(240, 66, p), k2: lerp(1.2, 0.33, p) }
    : { A: [150, 0], B: [-150 + s.away, 0], P: 300, x: 304 + off, y1: 0, h1: lerp(334, 96, p), k1: lerp(0.66, 0.27, p), C: [150, lerp(680, 236, p)], L: lerp(170, 86, p), y2: lerp(680, 236, p), h2: lerp(334, 96, p), k2: lerp(1.4, 0.46, p) };
};

/** A blue hand with a ridge down its middle. q: which way it points on the page. */
function hand(g, K, at, q, dark) {
  const half = (k) => [[-26, 0], [-19, 3.6 * k], [0, 5.6 * k], [104, 0]], lit = (k) => 0.55 * (-0.6 * -Math.sin(q) * k - 0.8 * Math.cos(q) * k);
  g.with({ at: [at[0] + 4, at[1] + 7], rot: q }, () => g.poly([...half(1), ...half(-1).reverse()], { fill: K.shadow, alpha: dark }));
  g.with({ at, rot: q }, () => { for (const k of [1, -1]) g.poly(half(k), { fill: shade(K.blue, lit(k) - 0.06) }); g.poly([...half(1), ...half(-1).reverse()], { stroke: K.edge, width: 1.1 }); });
  g.circle(at, 7.4, { fill: g.linear([at[0] - 5, at[1] - 5], [at[0] + 5, at[1] + 5], [[0, shade(K.steel, 0.6)], [1, shade(K.steel, -0.5)]]), stroke: K.edge, width: 1 });
}
/** One balance seen from straight above. th: how far it is turned, clockwise. home: which way its hand points when the spring is slack. */
function wheel(g, K, at, th, home) {
  const w = space(g, { yaw: 0, pitch: 90, at, light: LIGHT });
  balance(w, K, { at: [0, 0, 0], angle: -th, dir: -home, roller: false, cast: 12 }); hairspring(w, K, { at: [0, 0, 12], angle: -th, stud: Math.PI - home });
  w.done(); hand(g, K, at, home + th, 0.35);
}
/** The way home, with a mark left at every flash of the lamp. */
function race(g, K, at, home, from, go, a) {
  if (a < 0.004) return; const r = 114, spot = (d, q = r) => polar(q, home + rad(d), at);
  g.line(arc(at, r, home, home + rad(from), 90), { stroke: K.soft, width: 1.3, alpha: 0.75 * a }); for (let d = 0; d <= from + 1; d += NEAR) g.line([spot(d, r - 4), spot(d, r + 4)], { stroke: K.soft, width: 1.3, alpha: 0.75 * a });
  g.poly([spot(0, r + 7), polar(r + 17, home - 0.045, at), polar(r + 17, home + 0.045, at)], { fill: K.ink, alpha: a }); g.label("home", [at[0], at[1] - r - Math.max(25, 18 + 11 * g.px)], { size: 14, anchor: "middle", color: K.ink, alpha: a });
  for (let i = 0; i <= FLASHES; i++) {
    const u = i / FLASHES, on = a * (i ? part(go, u - 0.05, u) : 1), d = from * Math.cos((u * Math.PI) / 2), flash = Math.max(0, 1 - Math.abs(go - u) / 0.1); if (on < 0.004) continue;
    g.line([spot(d, 30), spot(d, 104)], { stroke: K.ink, width: 1.5, alpha: 0.4 * on }).glow(spot(d), 13 + 16 * flash, K.ink, (0.3 + 0.5 * flash) * on).circle(spot(d), 3.8, { fill: K.ink, alpha: on });
    if (i) g.label(String(i), i < FLASHES ? spot(d, r + 15) : [at[0] + 19, at[1] - r - 11], { size: 13, anchor: "middle", color: K.ink, alpha: on });
  }
}
/** A line of light with soft, round ends. */
const light = (g, pts, color, thick, a) => { for (let i = 6; i > 0; i--) g.line(pts, { stroke: color, thick: thick * (1 + i * 0.42), alpha: 0.055 * a, cap: "round" }); g.line(pts, { stroke: color, thick, alpha: a, cap: "round" }); };
/** The pull of the spring, drawn at the place where the wheel feels it: one length for a quarter turn, two for a half, three for three quarters. */
const BASE = 108, UNIT = 40, reach = (d) => (UNIT * Math.abs(d)) / 90;
function pull(g, K, at, home, th, a) {
  if (a < 0.004) return; const far = deg(th), spot = (d, r) => polar(r, home + rad(d), at);
  g.line(range(91, (i) => { const d = (far * i) / 90; return spot(d, BASE + reach(d)); }), { stroke: K.wind, width: 1.2, alpha: 0.5 * a });
  for (let i = 1; i <= 27; i++) {
    const d = i * 10, on = a * clamp((far - d) / 6 + 1); if (on < 0.004) continue;
    if (i % 9) { g.line([spot(d, BASE), spot(d, BASE + reach(d))], { stroke: K.wind, thick: 1.5, alpha: 0.42 * on, cap: "round" }); continue; }
    for (let k = 0; k < i / 9; k++) light(g, [spot(d, BASE + 5 + k * UNIT), spot(d, BASE - 5 + (k + 1) * UNIT)], shade(K.wind, 0.3), 5, on);
    g.label(String(i / 9), spot(d, BASE + reach(d) + 13), { size: 17, anchor: "middle", color: K.ink, alpha: on, bold: true });
  }
}
/** The same pull on a wheel that is running: every line stays for a moment, so close lines mean slow and wide gaps mean fast. */
function trail(g, K, at, home, t, a) {
  if (a < 0.004) return;
  for (let i = 40; i >= 0; i--) { const d = swing(WIDE, (t - i * 0.0155) / 2), q = home + rad(d), k = a * (1 - i / 41) ** 0.55, l = [polar(BASE, q, at), polar(BASE + reach(d), q, at)]; light(g, l, shade(K.wind, 0.35 * (1 - i / 41)), 1.7, k); }
}

/** An enamel ribbon with a mark for every beat, and waves in blue ink. waves: [[angle at time u, strength]], the strongest last. now: where the beads are. */
function ribbon(g, K, { x, y, P, half, k, waves, run, now, beads, knots, tallest, loose }) {
  if (x > g.env.view[2] + 40 || y - half > g.env.view[3] || y + half < g.env.view[1]) return;
  const top = y - Math.min(half - 12, k * tallest + 24), foot = y + Math.min(half - 10, k * tallest + 26), long = 3.34 * P, a0 = x - 14, box = [[a0, y - half], [a0 + long + 30, y - half], [a0 + long + 30, y + half], [a0, y + half]], ink = shade(K.blue, -0.34);
  g.poly(box.map(([p, q]) => [p + 5, q + 9]), { fill: K.shadow, alpha: 0.4 * loose }).poly(box, { fill: K.enamel });
  g.with({ clip: box }, () => {
    g.line([[x, y], [x + long, y]], { stroke: K.edge, width: 1, alpha: 0.55 });
    for (let j = 0; j < 7; j++) { const q = x + P * (0.25 + j / 2); g.line([[q, top + 12], [q, foot]], { stroke: K.edge, width: 1, alpha: 0.38 }); if (q < g.env.view[2] - 16 * g.px) g.label(String(j + 1), [q, top], { size: 13, anchor: "middle", color: K.edge, alpha: 0.8 }); }
    const n = Math.ceil(long / Math.max(3, 5 * g.px)), end = 3.34 * run, lines = waves.map(([f, a]) => [range(n + 1, (i) => { const u = (end * i) / n; return [x + P * u, y + k * f(u)]; }), a, f]);
    if (run > 0.002) { for (const [pts, a] of lines) if (a > 0.004) g.poly([...pts, [x + P * end, y], [x, y]], { fill: K.blue, alpha: 0.085 * a }); lines.forEach(([pts, a], i) => a > 0.004 && g.line(pts, { stroke: ink, width: lerp(1.2, 2.4, (i + 1) / waves.length), alpha: a, join: "round" })); }
    if (knots) for (let j = 0; j < 7; j++) if (end > 0.25 + j / 2) g.circle([x + P * (0.25 + j / 2), y], 5.4, { fill: K.enamel, stroke: ink, width: 2 });
    const show = beads * clamp(now * 10) * clamp((3 - now) * 10); if (show > 0.004) { g.line([[x + P * now, top + 12], [x + P * now, foot]], { stroke: ink, width: 1, alpha: 0.5 * show }); for (const [, a, f] of lines) { const p = [x + P * now, y + k * f(now)]; if (a > 0.004) g.circle(p, 7, { fill: g.radial(p, 7, [[0, shade(K.gold, 0.7)], [0.5, K.gold], [1, shade(K.gold, -0.5)]], [p[0] - 2.4, p[1] - 2.8]), stroke: K.edge, width: 1.1, alpha: show * a }); } }
  });
}
function pendulum(g, K, [x, y], L, th) {
  const w = space(g, { yaw: 0, pitch: 90, at: [x, y], light: LIGHT }), [bx, by] = polar(L, Math.PI / 2 + th), r = 25;
  bar(w, K, [bx * -0.09, by * 0.09, 6], [bx, -by, 6], 2.8, { color: K.steel, layer: 6 });
  slab(w, K, [circle(r, 72)], { at: [bx, -by, 8], h: 9, color: K.brass, angle: -th, grooves: [20, 11, 3.4], shine: 0.7, cast: 10 });
  slab(w, K, [circle(11, 40)], { at: [0, 0, 12], h: 6, color: K.nickel, grooves: [7], cast: 6 }); slab(w, K, [circle(3.6, 24)], { at: [0, 0, 18], h: 2, color: K.steel });
  w.done();
}
/** A day and a night, wound twice around the wheel. 120 swings stand for the whole day, one for each mark. n: which of them it is now. */
const span = (n) => lerp(300, 190, n / 120), track = (n) => { const u = n / 60; return [168 - 23 * u + 0.041 * span(n) * Math.cos(Math.PI * n), TAU * (u + 7 / 12) - Math.PI / 2]; };
function day(g, K, [x, y], k, n) {
  if (k < 0.002) return; const ink = shade(K.blue, -0.34);
  g.with({ at: [x + 1300 * (1 - smooth(k)), y] }, () => {
    const hoop = (r0, r1) => [circle(r1, 160), circle(r0, 120).reverse()];
    g.circle([7, 12], 214, { fill: K.shadow, alpha: 0.5 }).poly(hoop(109, 216), { fill: g.linear([-150, -150], [150, 150], [[0, shade(K.gold, 0.4)], [0.5, K.gold], [1, shade(K.gold, -0.5)]]), rule: "evenodd", stroke: K.edge, width: 1.2 }).poly(hoop(112.5, 211), { fill: K.enamel, rule: "evenodd", stroke: K.edge, width: 0.8 });
    g.line(range(60, (i) => [polar(114, (i / 60) * TAU), polar(181, (i / 60) * TAU)]), { stroke: K.edge, width: 1, alpha: 0.24 });
    for (let i = 1; i <= 12; i++) g.type(String(i), polar(195, (i / 12) * TAU - Math.PI / 2), 21, { weight: 500, fill: K.edge, anchor: "middle", base: "middle" });
    const pts = range(1801, (i) => { const [r, q] = track(i / 15); return polar(r, q); }), mid = range(241, (i) => polar(168 - (23 * i) / 120, TAU * (i / 120 + 7 / 12) - Math.PI / 2));
    g.poly([...pts, ...[...mid].reverse()], { fill: K.blue, alpha: 0.2 }).line(pts, { stroke: ink, width: 1.9, join: "round" });
    const [r, q] = track(n), p = polar(r, q); g.circle(p, 5, { fill: g.radial(p, 5, [[0, shade(K.gold, 0.7)], [0.5, K.gold], [1, shade(K.gold, -0.5)]], [p[0] - 1.6, p[1] - 2]), stroke: K.edge, width: 1.2 });
  });
}

const LAST = 7, LONG = 6.9; // the last screen, and how long a run lasts there, in seconds
export default {
  ask: "How can a wide swing and a narrow one take the same time?",
  live: true, still: 0.52, thumb: 0, strip: [2, 3, 4, 6],
  opening: { a: 240, go: 0, free: 0, home: 270, away: -760, race: 0, pull: 0, trail: 0, rib: 1, run: 0, two: 0, ring: 0, wide: 250, lift: 150 },
  frame: [0, -150, 300, 300], tall: [0, -200, 300, 400],
  title: { frame: [73, -77, 154, 154], tall: [55, -95, 190, 190], set: { home: 180, free: 1, trail: 1 } },
  beats: [
    { say: "Turn one wheel a little and the other three times as far. Let go of both at the same instant. A lamp flashes as they run, and each flash leaves a mark.", at: "bl", frame: [-300, -156, 600, 296], tall: [5, -452, 290, 586], set: { away: 0, race: 1 } },
    { size: "l", say: "One has three times as far to go, yet both arrive together.", at: "bl", set: { away: 0, race: 1, go: 1 } },
    { say: "The spring does this. After half a turn it pulls twice as hard as after a quarter turn. After three quarters it pulls three times as hard. Three times the distance, at three times the speed, takes the same time.", at: "r", frame: [-92, -122, 420, 330], tall: [22, -176, 334, 432], set: { a: 270, pull: 1 } },
    { say: "Let time run to the right, and every swing draws a wave. Some are tall and some are flat, and they all cross the middle together.", at: "bl", flood: "enamel", frame: [36, -222, 930, 444], tall: [-66, -122, 424, 636], set: { free: 1, home: 360, rib: 0, run: 1 } },
    { say: "A pendulum does this only for small swings. Gravity doesn’t pull hard enough on a wide one, so it comes home late and the waves drift apart.", at: "bl", flood: "enamel", frame: [-46, 470, 960, 430], tall: [-66, 672, 424, 650], set: { free: 1, home: 360, rib: 0, run: 1 } },
    { say: "Twice around this ring is a day and a night. The big spring weakens and the swing shrinks, but a shorter trip gets a gentler pull. The marks stay evenly apart, and the watch keeps time while you sleep.", hint: "One wave stands for 3,600 swings.", at: "l", frame: [-72, -222, 444, 444], tall: [-72, -240, 444, 470], set: { free: 1, ring: 1 } },
  ],
  play: { say: "Pull the wheel out as far as you like, let go, and try to make it miss a mark. Then lift the pendulum almost to the top and let go again.", at: "bl", frame: [36, -112, 1190, 452], tall: [-66, -162, 424, 802], set: { free: 0, home: 360, rib: 0, run: 1, two: 1, ring: 0 } },
  handles: [
    { key: "wide", from: LAST, min: 20, max: 320, label: "How far the wheel is turned", value: (s) => `Turned ${Math.round(s.wide)} degrees, home in 0.50 seconds`, at: (s, env) => polar(114, rad(s.home + s.wide), lay(s, env.tall).A) },
    { key: "lift", from: LAST, min: 10, max: 176, label: "How far the pendulum is lifted", value: (s) => `Lifted ${Math.round(s.lift)} degrees, home in ${(slow(s.lift) / 2).toFixed(2)} seconds, and the wheel takes 0.50`, at: (s, env) => { const l = lay(s, env.tall); return polar(l.L, rad(90 + s.lift), l.C); } },
  ],
  buttons: [{ name: "go", label: "Let go", from: LAST, lasts: LONG }],
  draw(g, s, env) {
    const K = env.look, l = lay(s, env.tall), t = env.t, home = rad(s.home - (env.tall ? 90 * s.pull : 0)), u = env.since?.go ?? Infinity, on = u < LONG, loop = mod(t, 6) / 2; // one beat a second, so a swing there and back takes 2 seconds
    const now = on ? Math.min(u, 6) / 2 : 0, n = mod(t + 8, 120), free = rad(lerp(WIDE, span(n), s.ring) * Math.cos(Math.PI * (s.ring > 0.5 ? n : t)));
    const lifted = lerp(HIGH, s.lift, s.two), own = s.two > 0.002 ? fall(lifted) : FALLS[WAVES - 1], down = on ? lerp(read(own, now), s.lift, smooth(part(u, 6, LONG))) : s.lift;
    const a = lerp(lerp(rad(s.a) * Math.cos((Math.PI / 2) * s.go), free, s.free), rad(swing(s.wide, now)), s.two), b = rad(NEAR) * Math.cos((Math.PI / 2) * s.go), tallest = lerp(WIDE, s.wide, s.two), rest = 1 - s.two;
    const set = (list, last) => [...range(WAVES - 1, (i) => [list(i), rest]), [last, 1]], tip = lerp(loop, now, s.two), beads = Math.max(s.free, on ? s.two : 0);
    ribbon(g, K, { x: l.x, y: l.y1, P: l.P, half: l.h1, k: l.k1, run: s.run, now: tip, beads, knots: true, loose: s.two, tallest: lerp(WIDE, 320, s.two), waves: set((i) => (v) => swing((WIDE * (i + 1)) / WAVES, v), (v) => swing(tallest, v)) });
    ribbon(g, K, { x: l.x, y: l.y2, P: l.P, half: l.h2, k: l.k2, run: s.run, now: tip, beads, loose: s.two, tallest: lerp(HIGH, 176, s.two), waves: set((i) => (v) => read(FALLS[i], v), (v) => read(own, v)) });
    day(g, K, l.A, s.ring, n);
    trail(g, K, l.A, home, t, s.trail); pull(g, K, l.A, home, a, s.pull);
    if (s.away > -700) wheel(g, K, l.B, b, home);
    wheel(g, K, l.A, a, home); race(g, K, l.B, home, NEAR, s.go, s.race); race(g, K, l.A, home, s.a, s.go, s.race);
    if (s.rib < 0.9) pendulum(g, K, l.C, l.L, rad(lerp(read(own, loop), down, s.two)));
  },
  notes: {
    answer: "The hairspring pulls in step with the turn. Twice as far means twice the pull, so the wheel moves twice as fast and gets home in the same time. A wide swing and a narrow one take almost exactly as long. Watchmakers call this isochronism, from the Greek words for equal and time.",
    meet: [
      ["On a guitar string", "A plucked note grows quieter but keeps its pitch. The string swings less and less, and every swing takes the same time."],
      ["In a tall clock", "The pendulum moves only a few degrees to each side. Wide swings of a pendulum take longer, so clockmakers keep them small."],
      ["In a scrambled word", "In 1676 Robert Hooke hid his rule for springs in the letters ceiiinosssttuv. Two years later he gave the answer, Latin for “as the stretch, so the pull”."],
      ["Inside a fine watch", "The last turn of the hairspring is often lifted and curved in over the others. Abraham-Louis Breguet did this around 1795, so that the coil opens evenly and all swings match better."],
    ],
    number: ["18%", "How much longer a pendulum takes when it swings out a quarter turn to each side. A wheel on a good hairspring takes almost exactly the same time from there as from anywhere else."],
    wrong: ["A wider swing takes longer.", "It has farther to go, but it also goes faster, by the same share. That holds only because the pull of the spring grows in step with the turn."],
    about: { name: "Isochronous timing", wiki: "https://en.wikipedia.org/wiki/Isochronous_timing" },
    see: ["watches/balance-wheel", "mechanics/pendulum", "mechanics/spring"],
  },
};
