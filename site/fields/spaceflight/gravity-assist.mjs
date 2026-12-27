import { TAU, add, clamp, hash, lerp, part, phase, polar, rad, range, smooth, wobble } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { craft, probe, stars, trail } from "./parts.mjs";

// Speeds are in kilometers a second. Jupiter runs to the right at 13. The probe arrives from far below, from the Sun's side.
// The path is the exact curve gravity makes: 300 units is the length that sets its size. Jupiter is drawn four times too big for it.
const V = 13.06, FAR = [5, -7], IN = [FAR[0] - V, FAR[1]], U = Math.hypot(...IN), DIN = Math.atan2(IN[1], IN[0]), L = 300, R = 75, T = 30, AIM = 246, HOURS4 = 3.884; // one unit of time is 62 minutes
/** A flyby. b is how far to the side the probe aims: above 0 passes behind Jupiter, below 0 in front. Positions are measured from Jupiter. */
function flyby(b) {
  const side = b < 0 ? -1 : 1, m = Math.max(Math.abs(b), 4), e = Math.hypot(1, m / L), near = DIN + side * Math.asin(1 / e), d = polar(1, near), q = [side * d[1], -side * d[0]], n = U / L;
  return (t) => { const M = t * n; let h = Math.asinh(M / e); for (let i = 0; i < 12; i++) h -= (e * Math.sinh(h) - h - M) / (e * Math.cosh(h) - 1); const x = L * (e - Math.cosh(h)), y = m * Math.sinh(h), k = n / (e * Math.cosh(h) - 1), vx = -L * Math.sinh(h) * k, vy = m * Math.cosh(h) * k; return { p: [q[0] * x + d[0] * y, q[1] * x + d[1] * y], v: [q[0] * vx + d[0] * vy, q[1] * vx + d[1] * vy] }; };
}
/** On a phone everything is turned so that Jupiter climbs the page. */
const flip = (p, env) => (env.tall ? [p[1], -p[0]] : p), up = ([x, y, w, h]) => [y, -x - w, h, w];
const start = (b) => add(flyby(b)(-T).p, [-V * T, 0]);

/** How a flyby ends, in words. */
const fate = (aim) => { const way = flyby(aim), kms = (t) => { const v = way(t).v; return Math.round(Math.hypot(v[0] + V, v[1])); }; return Math.hypot(...way(0).p) < R ? "The probe hits Jupiter" : `The probe passes ${aim > 0 ? "behind" : "in front of"} Jupiter. It arrives at ${kms(-T)} kilometers a second and leaves at ${kms(T)}`; };

export default {
  ask: "How can flying past a planet speed up a spacecraft?",
  opening: { t: -1, sun: 1, pitch: 90, line: 1, speed: 0, ends: 0, pull: 0, flash: 0, aim: AIM, without: 0, size: 0.75, dots: 0, tail: 0, tow: 0 },
  frame: [-490, -115, 600, 640], tall: up([-490, -120, 700, 640]),
  title: { set: { t: -0.06, sun: 0, pitch: 24, line: 0, size: 0.26 }, frame: [-150, -84, 236, 158], tall: [-82, -92, 178, 188], at: "bl" },
  beats: [
    { say: "A probe is climbing away from the Sun, slower every day. Jupiter is about to pass in front of it. (Jupiter is drawn four times too big.)", at: "r", set: { speed: 1, tail: 1, size: 1 } },
    { say: "Ride along with Jupiter first. The probe falls toward it, faster and faster, and its path bends.", at: "r", set: { t: -0.02, sun: 0, size: 0.22 }, frame: [-150, -92, 236, 184], tall: [-90, -120, 190, 235] },
    { say: "Then it climbs away and loses all that speed again. It leaves as fast as it came. Only the direction is new. The dots are four hours apart.", at: "l", set: { t: 1, sun: 0, ends: 1, dots: 1 }, frame: [-150, -560, 860, 1080], tall: up([-190, -610, 860, 1100]) },
    { say: "But Jupiter is moving, 13 kilometers (8 miles) every second. The probe swings in close behind it, where the pull is strongest, and is pulled the way Jupiter is going.", at: "br", set: { t: 0.16, pull: 1, size: 0.36, tow: 1 }, room: [0.02, 0.1, 0.98, 0.86], frame: [-290, -160, 600, 340], tall: up([-240, -200, 510, 400]) },
    { say: "It leaves more than twice as fast, towed by Jupiter.", size: "l", at: "br", set: { t: 1, ends: 1, flash: 1, size: 1 }, room: [0.02, 0.1, 0.98, 0.82], frame: [-520, -510, 2010, 1000], tall: up([-520, -590, 1720, 1110]) },
    { say: "Jupiter paid for it. The probe pulled back on the planet and slowed it down, by so little that it adds up to 20 centimeters (8 inches) in a trillion years.", at: "l", set: { t: 1, pitch: 24, line: 0, size: 0.2 }, frame: [316, -46, 128, 92], tall: [-52, -236, 128, 150] },
    { say: "Without Jupiter the probe would be at the end of the dashed line, still slowing down. It flew close behind a moving planet, and the planet's pull carried it along.", at: "tl", set: { t: 1, ends: 0, without: 1, size: 0.7 }, room: [0.02, 0.14, 0.98, 0.99], frame: [-480, -500, 1400, 850], tall: up([-470, -500, 1240, 940]) },
  ],
  play: { say: "Drag the probe. Behind Jupiter it gains speed. Aim in front instead, and find the path that leaves it almost standing still.", at: "br", set: { t: 1, ends: 1, flash: 1, without: 0, aim: 300, size: 1 }, room: [0.02, 0.13, 0.98, 0.8], frame: [-560, -540, 1660, 990], tall: up([-560, -630, 1720, 1190]), low: { frame: [-560, -540, 1660, 1120] } },
  handles: [{ key: "aim", min: -700, max: 440, label: "Where the probe aims: behind Jupiter, or in front", value: (s) => fate(s.aim), from: 8, at: (s, env) => flip(start(s.aim), env), drag: (p, s, env) => { const q = env.tall ? [-p[1], p[0]] : p, n = [Math.sin(DIN), -Math.cos(DIN)], want = q[0] * n[0] + q[1] * n[1]; let lo = -900, hi = 600; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2, c = start(m); if (c[0] * n[0] + c[1] * n[1] < want) lo = m; else hi = m; } return (lo + hi) / 2; } }],
  thumb: 0, strip: [2, 3, 4, 5],
  draw(g, s, env) {
    const { look } = env, K = smooth(s.sun), way = flyby(s.aim), sq = Math.sin(rad(s.pitch)), flat = (p) => { const q = flip(p, env); return [q[0], q[1] * sq]; }, plan = clamp((s.pitch - 55) / 30);
    const jup = (t) => flat([V * t * K, 0]), raw = (t) => add(way(t).p, [V * t * K, 0]), at = (t) => flat(raw(t));
    const vel = (t) => { const v = way(t).v; return [v[0] + V * K, v[1]]; }, now = s.t * T * (1 - 2 * s.tail * (1 - s.tail)); // on the way in and out of the first screen the probe hurries a little, to stay in the picture
    // aimed too close to the middle, the probe meets Jupiter and stops there
    let last = now, hit = false; if (Math.hypot(...way(0).p) < R) for (let t = -T; t <= now; t += 0.1) if (Math.hypot(...way(t).p) < R) { last = t; hit = true; break; }
    stars(g, look, { n: 190, seed: 11 });
    // Jupiter's own road around the Sun
    if (plan > 0) g.line([flat([-2600, 0]), flat([3400, 0])], { stroke: mix(look.steel, look.char, 0.3), width: 1.1, dash: [3, 6], alpha: plan * K });
    const beats = [-1, -0.5, 0, 0.5].map((u) => u * T);
    // the same planet and the same probe at five moments, 15 hours apart. They slide out from under the present one, and back
    const sp = phase(s.flash, 0.45, 1);
    if (sp > 0) for (const t of beats) if (t < now - 0.5) { const c = jup(now + (t - now) * sp); jupiter(g, look, c, R, s.pitch, t * 1.6, 1); g.circle(c, R + 1, { fill: look.ground, alpha: lerp(0.74, 0.5, (t / T + 1) / 1.5) * clamp(((now - t) * sp) / 4) }); }
    if (s.without > 0) { const from = raw(-T), to = add(from, FAR, 2 * T * s.without); g.line([flat(from), flat(to)], { stroke: look.hull, width: 1.4, dash: [4, 6], alpha: 0.9 * s.without }); probeAt(g, look, flat(to), s.size, env, 0.8 * s.without); const e = flat(to); g.label("Without Jupiter", env.tall ? [e[0] + 16 * g.px, e[1] - 10 * g.px] : [e[0] + 60 * g.px, e[1] + 38 * g.px], { anchor: "start", size: 16, alpha: s.without }); }
    const pts = range(241, (i) => { return at(lerp(-T - 20 * s.tail, last, i / 240)); });
    const line = s.line * plan, front = flat(way(last).p)[1] > 0;
    if (line > 0 && last > -T - 20 * s.tail + 0.1) trail(g, look, pts, { width: 2.8, tail: 0.55, alpha: line });
    if (s.dots > 0) for (let i = -7; i <= 7; i++) { const t = i * HOURS4; if (t < last - 0.8) g.circle(at(t), 3.6 * g.px, { fill: look.fire, stroke: look.edge, width: 1, alpha: s.dots }); }
    if (sp > 0) for (const t of beats) if (t < last - 0.5) probeAt(g, look, at(last + (t - last) * sp), s.size * 0.82, env, 1);
    if (!front || plan > 0.5) body();
    jupiter(g, look, jup(now), R, s.pitch, now * 1.6, 1);
    // the pull on the probe, twice a unit of time, as strong as it really is there
    if (s.pull > 0) for (let i = -12; i <= 12; i++) { const t = i * 2.4; if (t > now + 0.1) break; const p = way(t).p, r = Math.hypot(...p), f = (62 * 94.6 ** 2) / r ** 2 * s.pull * clamp((now + 0.1 - t) / 3); if (f < 6) continue; const a = raw(t); g.arrow(flat(a), flat(add(a, p, -f / r)), { stroke: look.fire, width: 3.4, head: 13 }); }
    if (front && plan <= 0.5) body();
    if (hit) g.glow(at(last), 80, look.fire, 1).circle(at(last), 9, { fill: look.fire }).label("Hits Jupiter", add(at(last), [0, 58 * g.px]), { anchor: "middle", size: 16, halo: look.ground });
    function body() { probeAt(g, look, at(last), s.size, env, 1); }
    // speeds: 7 units long for each kilometer a second
    const seen = (p) => { const [x0, y0, x1, y1] = env.view; return clamp(Math.min(p[0] - x0, x1 - p[0], p[1] - y0, y1 - p[1]) / (12 * g.px)); };
    const show = (t, much) => { if (much <= 0.01) return; const v = vel(t), n = Math.hypot(...v), p = raw(t), q = add(p, v, 7), first = t < 0, foot = flat(add(p, v, (first ? 0 : 44) / n)), end = flat(add(q, v, (first ? 0 : 44) / n)), d0 = flip([v[0] / n, v[1] / n], env), side = 30 + (env.tall ? 26 : 62) * s.speed, off = first ? [-d0[1] * side * g.px, d0[0] * side * g.px] : [0, 0], tip = add(end, off), a = much * seen(tip) * seen(add(foot, off)); if (a <= 0.01) return; g.arrow(add(foot, off), tip, { stroke: look.hull, width: 4.5, head: 15, alpha: a }); const [x0, y0, x1, y1] = env.view, m = g.px, mid = add(add(foot, off), [tip[0] - foot[0] - off[0], tip[1] - foot[1] - off[1]], 0.5), spot = env.tall ? (first ? [mid[0] - 38 * m, mid[1] - 24 * m] : [mid[0] + 16 * m, mid[1]]) : first ? [mid[0] - d0[1] * 20 * m, mid[1] + d0[0] * 20 * m + 5 * m] : d0[0] < -0.5 ? [mid[0] - 84 * m, mid[1] - 20 * m] : d0[0] > 0.6 ? [mid[0] + 6 * m, mid[1] + 34 * m] : [mid[0] + 18 * m, mid[1]]; g.label(`${Math.round(n)} km/s`, [clamp(spot[0], x0 + 12 * m, x1 - 90 * m), clamp(spot[1], y0 + 100 * m, y1 - 20 * m)], { anchor: "start", size: 17, bold: true, alpha: a, halo: look.ground }); };
    const going = phase(s.speed, 0.6, 1), road = Math.max(going, phase(s.tow, 0.5, 1)); show(now, going);
    if (road > 0.01) { const j = [V * now * K, 0]; g.arrow(flat(add(j, [R + 10, 0])), flat(add(j, [R + 10 + V * 7, 0])), { stroke: look.hull, width: 4.5, head: 15, alpha: road * K }).label("13 km/s", env.tall ? add(flat(add(j, [R + 60, 0])), [16 * g.px, 0]) : add(flat(add(j, [R + 70, 0])), [0, -16 * g.px]), { anchor: env.tall ? "start" : "middle", size: 17, bold: true, alpha: road * K }); }
    if (s.ends > 0) { show(-T, s.ends); if (!hit) show(last, s.ends * smooth(part(s.t, 0.75, 1))); }
  },
  notes: {
    answer: "The planet is moving, and it tows the spacecraft along. As the craft swings close behind the planet, gravity pulls it forward in the direction the planet is going. Seen from the planet it leaves as fast as it came. Seen from the Sun it has gained speed, taken from the planet.",
    meet: [
      ["Voyager 2, 1977 to 1989", "Jupiter, Saturn, Uranus and Neptune were lined up in a way that happens about every 175 years. The probe swung from each one to the next."],
      ["Mercury, 1974", "Mariner 10 used the pull of Venus to slow down and drop toward Mercury. It was the first probe to use one planet to reach another."],
      ["Parker Solar Probe", "It passed Venus seven times, losing speed each time, so that it could fall closer to the Sun than anything before it."],
      ["A ball and a train", "In your head, never for real, throw a tennis ball at the front of an oncoming train. It bounces off with your speed and about twice the train's speed added."],
    ],
    number: ["0", "The fuel it takes to gain the speed. A little is burned beforehand, to aim."],
    wrong: ["Falling toward the planet gives the probe its extra speed.", "It loses all of that climbing away again. What it keeps comes from the planet's own motion."],
    about: { name: "Gravity assist", wiki: "https://en.wikipedia.org/wiki/Gravity_assist" }, see: ["motion/reference-frames", "spaceflight/rendezvous", "spaceflight/rocket-equation"],
  },
};

/** The probe, its white dish turned toward home, far below the page. */
function probeAt(g, look, at, k, env, a) { g.with({ alpha: a }, () => craft(g, { at, rot: env.tall ? 150 : 238, scale: k, yaw: 24, pitch: 36, light: [-0.35, -0.9, 0.35] }, (w) => probe(w, look, {}))); }

/** Jupiter seen from the south, from a height of `pitch` degrees above its equator: 0 from the side, 90 over the pole. */
function jupiter(g, look, c, r, pitch, spin, a) {
  if (a <= 0.01) return;
  const P = rad(clamp(pitch, 1, 89.5)), sp = Math.sin(P), cp = Math.cos(P), big = r / g.px;
  const put = (la, lo) => { const k = Math.cos(la), f = k * Math.cos(lo); return { p: [r * k * Math.sin(lo), r * (f * sp - Math.sin(la) * cp)], d: f * cp + Math.sin(la) * sp }; };
  const wave = (la, lo, i) => la + rad(0.9 * Math.sin(5 * lo + i * 1.7 + rad(spin) * 0.4) + 0.6 * Math.sin(11 * lo + i * 2.9) + 0.35 * Math.sin(23 * lo + i));
  /** Everything on the disc that lies nearer the pole than latitude la. */
  const cap = (deg, i) => { const la = rad(deg), k = -Math.tan(la) * (sp / cp); if (k >= 1) return null; const n = 72; if (k <= -1) return range(n * 2, (j) => put(wave(la, (j / (n * 2)) * TAU, i), (j / (n * 2)) * TAU).p); const lc = Math.acos(k), front = range(n + 1, (j) => { const lo = lerp(-lc, lc, j / n); return put(lerp(la, wave(la, lo, i), Math.sin((j / n) * Math.PI) ** 0.5), lo).p; }), e = front[n], s = front[0], t1 = Math.atan2(e[1], e[0]); let t0 = Math.atan2(s[1], s[0]); while (t0 > t1) t0 -= TAU; return [...front, ...range(41, (j) => polar(r, lerp(t1, t0, j / 40)))]; };
  const zone = look.hull, belt = mix(look.foil, look.flame, 0.42), tan = mix(look.hull, look.foil, 0.55), cold = mix(look.steel, look.hull, 0.25);
  const bands = [[-52, mix(tan, zone, 0.3)], [-38, zone], [-29, tan], [-24, zone], [-18, shade(belt, -0.22)], [-8, mix(zone, look.fire, 0.3)], [-1, mix(zone, look.foil, 0.28)], [1.5, mix(zone, look.fire, 0.25)], [8, shade(belt, -0.12)], [13, mix(belt, zone, 0.25)], [16, shade(belt, -0.25)], [20, zone], [28, tan], [32, zone], [37, mix(tan, belt, 0.35)], [42, mix(zone, cold, 0.3)], [49, mix(tan, cold, 0.45)], [56, mix(zone, cold, 0.6)], [62, mix(cold, look.foil, 0.25)], [70, cold], [77, mix(cold, look.sea, 0.35)]];
  g.with({ at: c, alpha: a }, () => {
    if (a > 0.9) g.glow([0, 0], r * 1.5, look.foil, 0.16);
    g.with({ clip: range(121, (i) => polar(r, (i / 120) * TAU)) }, () => {
      g.circle([0, 0], r * 1.02, { fill: mix(tan, cold, 0.5) });
      bands.forEach(([la, col], i) => { const q = cap(la, i); if (q) g.poly(q, { fill: col }); });
      // streaks combed out by the winds
      if (big > 60) g.line(range(big > 200 ? 210 : 70, (i) => { const la = -48 + hash(i, 61) * 118, lo = hash(i, 62) * TAU + rad(spin), len = 0.12 + hash(i, 63) * 0.5; return range(9, (j) => put(rad(la + 0.5 * wobble(j * 0.6, i)), lo + (j / 8) * len)); }).filter((q) => q.every((v) => v.d > 0.02)).map((q) => q.map((v) => v.p)), { stroke: shade(belt, -0.3), width: 0.9, alpha: 0.32 });
      const oval = (la, lo, w, h, o) => { const q = range(40, (j) => { const b = (j / 40) * TAU; return put(rad(la + h * Math.sin(b)), lo + rad((w * Math.cos(b)) / Math.cos(rad(la)))); }); if (q.every((v) => v.d > 0)) g.poly(q.map((v) => v.p), o); };
      // the Great Red Spot, 22 degrees south, in the hollow it makes, and the string of white ovals beside it
      const L0 = rad(spin - 26); oval(22.5, L0, 13, 7.6, { fill: zone }); oval(22.5, L0, 10, 5.6, { fill: mix(look.flame, look.foil, 0.12), stroke: shade(look.flame, -0.35), width: 1 }); oval(22.5, L0, 6.4, 3.3, { stroke: shade(look.flame, -0.28), width: 0.9 }); oval(22.5, L0, 3, 1.4, { fill: shade(look.flame, -0.15) });
      for (let i = 0; i < 7; i++) oval(34, L0 + 0.75 + i * 0.27, 2.6, 1.8, { fill: shade(look.hull, 0.35), stroke: shade(tan, -0.25), width: 0.7 });
      // five storms around a sixth, over the south pole
      if (big > 60) for (let i = 0; i < 6; i++) { const q = i === 5 ? put(Math.PI / 2, 0) : put(rad(82.5), (i / 5) * TAU + 0.3 + rad(spin)), m = r * 0.055; if (q.d < 0.1) continue; g.ellipse(q.p, m, m * Math.max(q.d, 0.2), { fill: mix(look.sea, look.hull, 0.42), stroke: shade(look.sea, -0.4), width: 0.9 }); for (let k = 0; k < 3; k++) g.line(range(12, (j) => { const h = j / 11, b = -h * 3.6 + (k / 3) * TAU + rad(spin); return [q.p[0] + m * h * Math.cos(b), q.p[1] + m * h * Math.sin(b) * Math.max(q.d, 0.2)]; }), { stroke: look.hull, width: 0.9, alpha: 0.85 }); }
      const dark = look.shadow; g.circle([0, 0], r * 1.02, { fill: g.radial([-r * 0.42, -r * 0.46], r * 1.62, [[0, alpha(dark, 0)], [0.5, alpha(dark, 0.02)], [0.72, alpha(dark, 0.4)], [0.9, alpha(dark, 0.82)], [1, alpha(dark, 0.92)]]) });
    });
    g.circle([0, 0], r, { stroke: look.edge, width: 1.5 });
  });
}
