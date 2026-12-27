// Six balls dropped one meter onto a gym floor, and one of them followed all the way down to rest.
// Speed is the thing a bounce taxes. Height follows from it: three quarters of the speed, for three quarters of the time, is nine sixteenths of the height.
import { TAU, clamp, hash, lerp, phase, range, smooth } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { BALLS, G, ball, push, spun } from "./parts.mjs";

const KEEP = 0.75, GOLF = 0.85, TOP = 100, r = BALLS.tennis.r, drift = (env) => (env?.tall ? 40 : 70); // the followed ball: share of speed kept, drop in cm, radius, and how fast it moves along (slower on a phone, so that the bounces fill the page). A golf ball keeps more in a gentle drop than off a club.
const fall = (H) => Math.sqrt((2 * H) / G), KMH = 0.036, LONG = 0.9; // cm/s to km/h, and cm of arrow for each km/h
/** Height of the ball's underside t seconds after it is let go from H, keeping e of its speed at each bounce, and the time it comes to rest. */
function bounces(H, e) {
  const t1 = fall(H), v1 = G * t1, list = []; let t = t1, v = v1 * e; while (v > 5 && list.length < 70 && t < 9) { list.push({ t, v, T: (2 * v) / G, h: (v * v) / (2 * G) }); t += (2 * v) / G; v *= e; }
  return { t1, v1, list, end: t, z: (x) => { if (x < t1) return H - (G * x * x) / 2; const b = list.find((k) => x >= k.t && x < k.t + k.T); return b ? b.v * (x - b.t) - (G * (x - b.t) ** 2) / 2 : 0; } };
}
const T1 = fall(TOP), when = (t) => 1 + (t - T1) / 0.03; // q is time, stretched around the touch: -1 to 1 is the few thousandths of a second on the floor
const clock = (q) => (q < -1 ? T1 + (q + 1) * 0.03 : q > 1 ? T1 + (q - 1) * 0.03 : T1);

// ---- The six, left to right. The followed tennis ball is the last one, so the rest of the page is free for its bounces.
const LANES = (() => { let x = 0; return [["soccer", 0], ["cricket", 6.5], ["basketball", 6.5], ["baseball", 7], ["golf", 7.5], ["tennis", 8.5]].map(([kind, gap], i, all) => { const R = BALLS[kind].r; if (i) x += BALLS[all[i - 1][0]].r + gap + R; return { kind, R, x, e: { tennis: KEEP, golf: GOLF }[kind] ?? BALLS[kind].e, turn: spun([0.3, 1, 0.2], i * 1.3 + 0.4) }; }); })();
const X = LANES[5].x, FACE = LANES[5].turn;

// ---- The floor: polished boards, seen from a little above. Depth y leans up the page.
const LEAN = 0.24, BACK = 74, P = (x, y, z) => [x, -z - LEAN * y];
function floor(g, look, view) {
  const [x0, , x1, y1] = view, top = -LEAN * BACK, wood = shade(mix(mix(look.ash, look.clay, 0.3), look.ground, 0.24), -0.47), w = 7 * LEAN; if (y1 < top) return wood;
  g.rect(x0 - 5, top, x1 - x0 + 10, y1 - top + 5, { fill: g.linear([0, top], [0, 40], [[0, shade(wood, 0.13)], [0.4, wood], [1, shade(wood, -0.16)]]) });
  const px = g.px, rows = Math.min(90, Math.ceil((y1 - top) / w)), seams = [], ends = [], grain = [[], []];
  for (let j = 0; j < rows; j++) {
    const y = top + j * w; seams.push([[x0 - 5, y], [x1 + 5, y]]); const long = 95, off = hash(j, 3) * long;
    for (let i = Math.floor((x0 - off) / long); i * long + off < x1; i++) { const x = i * long + off, k = hash(i * 31 + j, 5); ends.push([[x, y], [x, y + w]]); if (k > 0.45) g.rect(x, y, long, w, { fill: k > 0.72 ? shade(wood, 0.2) : shade(wood, -0.25), alpha: 0.32 }); if (w / px > 9) range(5, (n) => { const a = hash(i * 7 + n, j), yy = y + w * (0.14 + 0.18 * n); grain[n % 2].push([[x + a * 30, yy], [x + a * 30 + 25, yy + w * 0.05 * (a - 0.5)], [x + a * 30 + 58, yy]]); }); }
  }
  for (const l of grain) if (l.length) g.line(l, { stroke: shade(wood, -0.32), width: 0.9, alpha: 0.5 });
  g.line(seams, { stroke: shade(wood, -0.45), width: 1, alpha: 0.7 }).line(ends, { stroke: shade(wood, -0.45), width: 1, alpha: 0.7 });
  const L = (y, wide, c) => g.rect(x0 - 5, -LEAN * y, x1 - x0 + 10, wide * LEAN, { fill: c, alpha: 0.85 }); L(-52, 5, mix(look.chalk, wood, 0.25)); // a painted line of the court
  g.rect(x0 - 5, top - 9, x1 - x0 + 10, 9, { fill: look.coal }).rect(x0 - 5, top - 9.5, x1 - x0 + 10, 0.8, { fill: shade(look.coal, 0.22) }).line([[x0 - 5, top], [x1 + 5, top]], { stroke: look.edge, width: 1.6 });
  return wood;
}

// ---- A ball standing over the floor at height z, with its shadow and its reflection in the varnish
function over(g, look, x, z, R, o) {
  const a = o.alpha ?? 1, near = 1 - clamp(z / 75); if (a < 0.01) return;
  if (o.mirror) g.with({ clip: [[x - 40, 0.02 * R], [x + 40, 0.02 * R], [x + 40, 400], [x - 40, 400]] }, () => ball(g, look, { at: [x, z + R], r: R, ...o, mirror: 0, squash: 0, alpha: a * 0.13 * o.mirror, edge: null }));
  if (near > 0.02) g.shadow([x + R * 0.12, R * 0.05], R * (1.02 + 0.25 * (1 - near)), R * 0.24, 0.85 * near * a * (o.ghost ? 0.4 : 1));
  ball(g, look, { at: [x, -z - R], r: R, ...o });
}
/** The tennis ball cut in half: felt, rubber, and the air inside. sq is how much of its height is squashed away. */
function section(g, look, c, sq, heat) {
  const rx = 1 + 0.34 * sq, fat = 1 - 0.72 * sq, cy = 1 - (2 * (1 - sq) - fat), ring = (d) => range(480, (i) => { const a = (i / 480) * TAU; return [c[0] + r * (rx - d) * Math.cos(a), c[1] + r * Math.min(1 - d, cy + (fat - d) * Math.sin(a))]; });
  const FELT = 0.085, WALL = 0.185, rubber = mix(look.coal, look.steel, 0.42), out = ring(0), mid = ring(FELT), inn = ring(WALL), px = g.px;
  g.poly(out, { fill: shade(look.felt, -0.12) }); const fuzz = range(420, (i) => { const k = Math.floor(hash(i, 1) * 480), f = hash(i, 2), p = [lerp(out[k][0], mid[k][0], f), lerp(out[k][1], mid[k][1], f)], a = hash(i, 3) * TAU; return [p, [p[0] + r * 0.05 * Math.cos(a), p[1] + r * 0.05 * Math.sin(a)]]; }); g.line(fuzz.slice(0, 210), { stroke: shade(look.felt, 0.35), width: 1.1, alpha: 0.7 }).line(fuzz.slice(210), { stroke: shade(look.felt, -0.45), width: 1.1, alpha: 0.6 });
  g.poly(mid, { fill: rubber, stroke: look.edge, width: 1.3 }); g.hatch(mid, { gap: r * 0.05, slope: 1, stroke: shade(rubber, 0.25), width: 0.9, alpha: 0.55 });
  if (heat > 0.01) g.with({ clip: mid }, () => { // the rubber warms where it bends most: at the two corners of the flat patch, and a little in the flat itself
    const line = ring((FELT + WALL) / 2), corner = Math.sqrt(Math.max(0.01, 1 - ((1 - FELT - cy) / (fat - FELT)) ** 2)) * (rx - FELT);
    for (const cap of ["round", "butt"]) for (let i = 0; i < 480; i++) { const p = line[i], q = line[(i + 1) % 480], x = Math.abs((p[0] - c[0]) / r), low = (p[1] - c[1]) / r > 0.3, hot = low ? Math.exp(-(((x - corner) / 0.2) ** 2)) + 0.3 * (x < corner ? 1 : 0) : 0; if (hot > 0.03 && (cap === "butt" || Math.abs(x - corner) < 0.06)) g.line([p, q], { stroke: mix(rubber, mix(look.clay, look.felt, 0.35 * clamp(hot - 0.5)), heat * Math.min(1, hot)), thick: r * (WALL - FELT) * 1.7, cap }); }
    for (const s of [1, -1]) g.glow([c[0] + s * corner * r, c[1] + (1 - (FELT + WALL) / 2) * r], r * 0.42, look.clay, 0.6 * heat);
  });
  g.poly(inn, { fill: g.radial([c[0] - r * 0.2, c[1] - r * 0.25], r * 1.05, [[0, shade(look.coal, 0.12)], [1, shade(look.coal, -0.3)]]), stroke: look.edge, width: 1.3 });
  g.with({ clip: inn }, () => { const dots = range(150, (i) => { const a = i * 2.39996, q = Math.sqrt((i + 0.5) / 150); return [c[0] + r * (rx - WALL - 0.05) * q * Math.cos(a) + (hash(i, 8) - 0.5) * 0.3, c[1] + r * (cy + (fat - WALL - 0.05) * q * Math.sin(a)) + (hash(i, 9) - 0.5) * 0.3 - (Math.sin(a) > 0 ? sq * r * 0.9 * q * Math.sin(a) : 0)]; }); for (const p of dots) g.circle(p, r * 0.017, { fill: look.air, alpha: 0.85 }); });
  g.poly(out, { stroke: look.edge, width: 1.8 });
}

export default {
  ask: "Drop six balls from the same height. Why does none of them bounce all the way back?",
  opening: { q: -1.2, e: KEEP, H: TOP, six: 0, up: 1, start: 0, share: 0, away: 0, cut: 0, heat: 0, down: 0, rise: 0, flash: 0, count: 0, marks: 0, tail: 1 },
  frame: [-14, -118, 124, 140], tall: [-14, -118, 116, 150],
  title: { set: { six: 1, up: 1, start: 1 }, frame: [-17, -136, 122, 152], tall: [-14, -131, 114, 146], at: "l", room: [0.36, 0, 1, 1] },
  beats: [
    { say: "A tennis ball falls one meter. By the time it meets the floor it is going 16 kilometers an hour.", set: { down: 1, away: 1 }, frame: [X - 15, -22, 30, 26], tall: [X - 11, -21, 20, 25], at: "l" },
    { say: "The floor stops it in a few thousandths of a second. The ball goes flat underneath, and its energy is stored in bent rubber and squeezed air, as in a spring.", set: { q: 0, cut: 1, away: 1 }, frame: [X - 5.6, -8, 11.2, 9.6], tall: [X - 4.4, -8.2, 8.8, 10.2], at: "r" },
    { say: "Then it springs back into shape. But rubber rubs inside as it bends and unbends, and the rubbing turns part of that energy into heat.", set: { q: 0, cut: 1, heat: 1, away: 1 }, frame: [X - 1.5, -2.7, 5.4, 3.1], tall: [X - 0.4, -2.7, 3.2, 3.3], at: "bl" },
    { say: "It landed at 16\nand leaves at 12.", size: "l", set: { q: 1.2, down: 1, rise: 1, away: 1 }, frame: [X - 15, -22, 32, 26], tall: [X - 11, -21, 22, 25], at: "r" },
    { say: "It kept three quarters of its speed. That share is called its restitution, and on this floor every ball has its own. A golf ball keeps about 0.85. A cricket ball, string wound around cork, rubs harder inside and keeps about half.", set: { six: 1, up: 0.05, share: 1 }, frame: [-16, -68, 122, 80], tall: [-12.5, -80, 110, 98], at: "tl" },
    { say: "Count the flashes, all the same time apart. Falling takes four, rising only three. It goes up more slowly, and for less time, so it gets a little over half as high.", set: { q: when(T1 * (1 + KEEP)), away: 1, flash: 1, count: 1, tail: 0 }, frame: [X - 48, -116, 96, 130], tall: [X - 31, -118, 72, 128], at: "r" },
    { say: "Every squash turns another share into heat, so every bounce is lower: 56 centimeters, then 32, then 18. When all the energy has become heat, the ball lies still.", set: { q: when(3.25), away: 1, flash: 1, marks: 1, tail: 0 }, frame: [X - 42, -114, 250, 132], tall: [X - 24, -118, 140, 136], at: "tr", room: [0, 0, 1, 1] },
  ],
  play: { say: "Pull the first bounce up until the ball never comes to rest. No real ball can do that. Then let it go.", set: { q: when(3.4), away: 1, flash: 1, tail: 0 }, frame: [X - 52, -116, 262, 128], tall: [X - 26, -122, 142, 140], at: "bl" },
  handles: [
    { key: "e", min: 0.25, max: 1, label: "Share of its speed the ball keeps", from: 8, value: (s) => `Keeps ${Math.round(s.e * 100)} percent of its speed, and comes back ${Math.round(s.e * s.e * s.H)} centimeters high from a drop of ${Math.round(s.H)}`, at: (s, env) => [X + drift(env) * s.e * fall(s.H), -s.e * s.e * s.H - r], drag: ([, y], s) => clamp(Math.sqrt(Math.max(0, -y - r) / s.H), 0.25, 1) },
    { key: "H", min: 30, max: 105, label: "Height of the drop, in centimeters", from: 8, value: (s) => `Dropped from ${Math.round(s.H)} centimeters, it comes back ${Math.round(s.e * s.e * s.H)} centimeters high`, at: (s, env) => [X - drift(env) * fall(s.H), -s.H - r], drag: ([, y]) => clamp(-y - r, 30, 105) },
  ],
  buttons: [{ name: "drop", label: "Let it go", from: 8, lasts: 4.4, says: (s) => { const h = [1, 2, 3].map((n) => Math.round(s.e ** (2 * n) * s.H)); return s.e > 0.985 ? "The ball comes back to the same height every time and never stops" : `The ball comes back ${h[0]} centimeters high, then ${h[1]}, then ${h[2]}, and in the end it lies still`; } }],
  thumb: 0, strip: [2, 5, 6, 7],
  draw(g, s, env) {
    const { look, view, px } = env, six = clamp(s.six), wood = floor(g, look, view), F = bounces(s.H, s.e), since = env.since?.drop ?? Infinity;
    // ---- the height they were dropped from
    if (s.start > 0.01) { const y = -TOP, a = s.start; g.line([[LANES[0].x - 16, y], [X + 9, y]], { stroke: look.chalk, width: 1.3, dash: [1.6, 1.4], alpha: 0.8 * a }); for (const b of LANES) ball(g, look, { at: [b.x, y - b.R], r: b.R, kind: b.kind, turn: b.turn, ghost: 0.66, alpha: a * phase(a, 0, 0.5) }); }
    // ---- all six, each on its way up from the floor
    if (s.away < 0.999) for (const b of LANES) {
      if (b.kind === "tennis") continue; const far = s.away * s.away, x = b.x - far * 330, peak = b.e * b.e * TOP, z = lerp(peak * (1 - (1 - s.up) ** 2), 0, phase(s.away, 0, 0.3)); lane(g, look, b, x, z, s, px, 1);
      over(g, look, x, z, b.R, { kind: b.kind, turn: far > 0 ? spun([0, 0, 1], (far * 330) / b.R, b.turn) : b.turn, mirror: 1 });
      arrows(g, look, b, x, z, s.share * (1 - phase(s.away, 0, 0.2)), env);
    }
    // ---- the tennis ball
    const run = since < 4.4, t = run ? since : Math.min(clock(s.q) + (fall(s.H) - T1), F.end + 0.4), sq = !run && Math.abs(s.q) < 1 ? 0.105 * Math.cos((s.q * Math.PI) / 2) : 0, along = (x) => X + drift(env) * (Math.min(x, F.end) - F.t1), spinAt = (x) => spun([0, 0, 1], -2.2 * (Math.min(x, F.end) - F.t1), FACE);
    const L = LANES[5], laneZ = L.e * L.e * TOP * (1 - (1 - s.up) ** 2), z = lerp(F.z(t), laneZ, six), x = lerp(along(t), X, six), turn = spinAt(lerp(t, F.t1, six));
    if (six > 0.01) lane(g, look, L, x, z, s, px, six);
    if (s.tail > 0.01 && six < 0.99) { const a = s.tail * (1 - six); for (let i = 0; i < 26; i++) { const t0 = i * 0.018, t1 = t0 + 0.01; if (t1 < t - 0.004) g.line([[along(t0), -F.z(t0) - r], [along(t1), -F.z(t1) - r]], { stroke: look.chalk, thick: 0.34, alpha: 0.5 * a }); } }
    if (s.flash > 0.01) { // the camera's flash fires four times while the ball falls, and keeps that beat
      const step = F.t1 / 4, line = []; for (let k = 0; k <= 400; k++) { const u = (k / 400) * t; line.push([along(u), -F.z(u) - r]); } g.line(line, { stroke: look.chalk, width: 1, alpha: 0.35 * s.flash });
      for (let i = 0; i * step < Math.min(t, F.end) - 1e-3 && i < 60; i++) { const u = i * step, a = along(u); if (a - r > view[2]) break; const h = F.z(u); if (h < 40) g.shadow([a + 0.4, 0.2], r, r * 0.22, 0.4 * (1 - h / 40) * s.flash); ball(g, look, { at: [a, -h - r], r, kind: "tennis", turn: spinAt(u), ghost: 0.2, alpha: s.flash }); }
    }
    if (s.count > 0.01) { // the count of flashes, and the two heights
      const size = env.tall ? 6.4 : 5, a0 = s.count, step = F.t1 / 4, y1 = -s.e * s.e * s.H; range(8, (i) => { if (i === 0) return; const u = i * step, a = along(u), down = i <= 4, h = F.z(u); g.type(String(down ? i : i - 4), down ? [a - r - 3.4, -h - r] : [a + r + 3.4, -h - r + (i === 6 ? 4 : 0)], size, { fill: down ? look.chalk : look.clay, weight: 700, alpha: a0 * phase(s.count, 0.4 + i * 0.05, 0.6 + i * 0.05) }); });
      for (const [y, x0, x1, text, c] of [[-s.H, along(0) - 9, along(0) + 21, "100 cm", look.chalk], [y1, along(7 * step) - 5, along(7 * step) + 9, "56 cm", look.clay]]) { g.line([[x0, y], [x1, y]], { stroke: c, width: 1.4, alpha: a0 }); g.label(text, [c === look.clay ? x1 + 1.5 : x1 + 1.5, y], { size: 14, anchor: "start", color: look.ink, alpha: a0 }); }
    }
    if (s.marks > 0.01) F.list.slice(0, 4).forEach((b, i) => { const m = b.t + b.T / 2, a = along(m), k = phase(s.marks, 0.35 + i * 0.12, 0.6 + i * 0.12) * phase(t, m - 0.05, m + 0.08) * phase(b.h, 6, 9); const last = F.list[i - 1]; if (k < 0.01 || a + 26 * px > view[2] || (last && a - along(last.t + last.T / 2) < 40 * px && last.h - b.h < 14 * px)) return; g.label(`${Math.round(b.h)} cm`, [a, -b.h - 2 * r - (env.hands ? (env.tall ? 11 : 7) : 5)], { size: 14, color: look.ink, alpha: k }); });
    const c = [x, -z - r], cut = clamp(s.cut), body = { kind: "tennis", turn, squash: sq, mirror: 1 };
    if (cut > 0.001) { // the front half slides open from the right
      const e = c[0] + r * lerp(1.25, -1.25, smooth(cut)), H = 3 * r; g.shadow([x + r * 0.08, r * 0.06], r * 1.1, r * 0.22, 0.9); g.ellipse([x, 0.05], r * 0.72, r * 0.1, { fill: look.shadow, alpha: 0.55 });
      const w = r * 1.0, k = phase(cut, 0.6, 1) * (sq / 0.105); if (k > 0.01) g.circle(c, w, { stroke: look.chalk, width: 1.6, dash: [0.22, 0.2], cap: "butt", alpha: 0.75 * k }); // the shape it had before
      if (cut < 0.999) g.with({ clip: [[c[0] - H, c[1] - H], [e, c[1] - H], [e, c[1] + H], [c[0] - H, c[1] + H]] }, () => ball(g, look, { at: c, r, kind: "tennis", turn, squash: sq }));
      g.with({ clip: [[e, c[1] - H], [c[0] + H, c[1] - H], [c[0] + H, c[1] + H], [e, c[1] + H]] }, () => section(g, look, c, sq, s.heat));
    } else over(g, look, x, z, r, body);
    if (six > 0.01) arrows(g, look, L, x, z, s.share * six, env);
    const speed = (t < F.t1 ? G * t : F.v1 * s.e - G * (t - F.t1)) * KMH, say = env.tall ? 14 : 17;
    if (s.down > 0.01) { const a = s.down * (1 - six), old = clamp(s.rise), l = (old > 0 ? F.v1 * KMH : speed) * LONG, x0 = c[0] - r - 3.2, y0 = c[1] + r - 0.6; push(g, look, [x0, y0 - l], [0, l], { thick: 1.5, color: mix(look.clay, look.chalk, old), alpha: a }); g.label("16 km/h", [x0, y0 - l - 1.4], { size: say, color: look.ink, alpha: a }); }
    if (s.rise > 0.01) { const l = Math.max(0, speed) * LONG * phase(s.rise, 0.45, 1), x0 = c[0] + r + 3.2, y0 = c[1] + r - 0.6; push(g, look, [x0, y0], [0, -l], { thick: 1.5, alpha: 1 - six }); g.label("12 km/h", [x0, y0 - l - 1.4], { size: say, color: look.ink, alpha: phase(s.rise, 0.75, 1) * (1 - six) }); }
  },
  notes: {
    answer: "Because each one loses some energy in the squash. When a ball hits the floor it flattens, storing energy the way a spring does. As it springs back, its material rubs inside, and that turns part of the energy into heat. The share of its speed a ball keeps is called its coefficient of restitution.",
    meet: [
      ["Tennis", "To be approved for most matches, a ball dropped from 254 centimeters has to come back up to between 135 and 147."],
      ["Basketball", "International rules test a ball by dropping it from 180 centimeters. It has to come back to a little under 110."],
      ["Squash", "A cold squash ball barely bounces. Players hit it back and forth before a match until it is warm."],
      ["Golf", "At the speed of a drive, a golf ball keeps a smaller share. A springy club face wins some of it back, so the rules cap club and ball together at 0.83."],
    ],
    number: ["0.75", "About the share of its speed a tennis ball keeps when it is dropped on a hard floor."],
    about: { name: "Coefficient of restitution", wiki: "https://en.wikipedia.org/wiki/Coefficient_of_restitution" }, see: ["motion/free-fall", "sports/sweet-spot", "sports/topspin"],
  },
};

/** The way up from the floor, in dashes that each last the same time. */
function lane(g, look, b, x, z, s, px, a) {
  const V = b.e * Math.sqrt(2 * G * TOP), n = 16, step = 0.036; for (let i = 0; i < n; i++) { const f = (t) => V * t - (G * t * t) / 2, t0 = i * step, t1 = Math.min(V / G, t0 + step * 0.55), z0 = f(t0), z1 = f(t1); if (t0 > V / G || z1 > z - 0.5) break; g.line([[x, -z0 - 0.4], [x, -z1 - 0.4]], { stroke: look.chalk, thick: 0.75, alpha: 0.85 * a * (1 - s.share) * (1 - s.away) }); }
}
/** How fast it arrived, pale, and how fast it leaves, in clay. All drawn to one scale, a longer one on a phone. */
function arrows(g, look, b, x, z, a, env) {
  if (a < 0.01) return; const full = Math.sqrt(2 * G * TOP) * KMH * LONG * (env.tall ? 2.35 : 1.25), y = -z - 2 * b.R - 1.4, grow = phase(a, 0.3, 1);
  push(g, look, [x, y], [0, -full], { thick: 2.4, color: mix(look.chalk, look.ground, 0.62), alpha: phase(a, 0, 0.4) }); push(g, look, [x, y], [0, -full * b.e * grow], { thick: 2.4 });
  g.label((b.kind === "tennis" ? 0.75 : b.e).toFixed(2).replace(/0$/, ""), [x, y - full - 3], { size: env.tall ? 14 : g.px > 0.3 ? 13 : 18, color: look.ink, bold: true, alpha: phase(a, 0.6, 1) });
}
