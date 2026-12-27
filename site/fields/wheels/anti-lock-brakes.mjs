// The road keeps the record: red prints where the wheel rolls, one long smear where it is locked, dashes where the brakes grab and let go.
// slipAt(x) says how much the tire slides at every millimeter of one long road. Turn, prints and dark marks all come from it.
import { space } from "../../engine/solid.mjs";
import { TAU, clamp, hash, lerp, mod, part, range, rad, smooth, smoother } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { BRAKE, CAR, KIND, brake, carBody, cog, bar, near, print, spot, wheel, wheelShadow } from "./parts.mjs";

const ROLL = KIND.car.roll, PERIOD = 900, LOOP = 5 * PERIOD, GRAB = 0.7, PEAK = (1 - (2 * TAU * ROLL) / LOOP) / (GRAB / 2); // 900 mm of road for one grab: at 50 km/h, 15 a second. Five of them take the wheel around exactly twice
const pulse = (u) => (u < GRAB ? PEAK * Math.sin((Math.PI * u) / GRAB) ** 2 : 0), squeezeAt = (u) => smooth(clamp(u / 0.08)) * (1 - smooth(clamp((u - 0.36) / 0.08)));
const X0 = 44000, FREE = 10 * PERIOD, STEP = 10, SIZE = 6800, LAP = TAU * ROLL; // FREE: up to here the first stretch pulses, then the wheel rolls freely until it locks at XL
const G = 9810, SPEED = 50000 / 3.6, HOLD = 0.75, SLIDE = 0.5, SKID = SPEED ** 2 / (2 * SLIDE * G); // a wet road
const [TURN, XL, PRINTS] = (() => {
  const a = [2.2]; let xl = 0; const prints = [];
  for (let i = 0; i < SIZE; i++) { const x = (i + 0.5) * STEP, s = x < FREE ? pulse(mod(x / PERIOD, 1)) : xl && x < xl + SKID + 200 ? 1 : x > X0 ? pulse(mod((x - X0) / PERIOD, 1)) : 0, n = a[i] + ((1 - s) * STEP) / ROLL, lap = Math.floor((n - Math.PI) / TAU);
    if (lap > Math.floor((a[i] - Math.PI) / TAU)) { if (!xl && x > FREE + 9200) { xl = x; a.push(Math.PI + lap * TAU); prints.push(x); continue; } prints.push(x); } a.push(n); }
  return [a, xl, prints];
})();
const slipAt = (x) => (x < FREE ? pulse(mod(x / PERIOD, 1)) : x > XL && x < XL + SKID + 200 ? 1 : x > X0 ? pulse(mod((x - X0) / PERIOD, 1)) : 0);
const turnAt = (x) => { const q = clamp(x / STEP, 0, SIZE - 1), i = Math.floor(q); return lerp(TURN[i], TURN[i + 1], q - i); };

// ---- the car with anti-lock brakes: grip goes first to turning, up to a share, and the rest to stopping
const LANE = -3700, CRATE = 9300, SHARE = 0.5, NOSE = 668, BOX = 900, cache = new Map();
function ride(deg) {
  const key = Math.round(deg * 40); if (cache.has(key)) return cache.get(key);
  let [x, y, h, v2, d] = [X0 - CAR.base, -CAR.half, 0, SPEED ** 2, 0]; const pts = [[x, y, h, 0]], ds = 50, K = Math.tan(rad(key / 40)) / CAR.base;
  while (v2 > 0 && pts.length < 700) { const k = Math.min(K, (SHARE * HOLD * G) / v2), side = v2 * k, slow = Math.sqrt((HOLD * G) ** 2 - side * side); h += k * ds; x += Math.cos(h) * ds; y += Math.sin(h) * ds; v2 -= 2 * slow * ds; d += ds; pts.push([x, y, h, k]); }
  const out = { pts, D: d - ds }; if (cache.size > 80) cache.clear(); cache.set(key, out); return out;
}
const poseAt = (R, d) => { if (d <= 0) return [R.pts[0][0] + d, R.pts[0][1], 0, 0]; const q = Math.min(d / 50, R.pts.length - 1.001), i = Math.floor(q); return R.pts[i].map((v, k) => lerp(v, R.pts[i + 1][k], q - i)); };
const onCar = ([x, y, h], f, l) => [x + Math.cos(h) * f - Math.sin(h) * l, y + Math.sin(h) * f + Math.cos(h) * l]; // f ahead of the back axle, l to the left
const STILL = [X0 - CAR.base, -CAR.half, 0, 0];

/** Everything the camera needs: how far the followed car has come, and where its left front wheel stands. */
function where(s, env) {
  const since = env?.since?.brake ?? Infinity, R = ride(s.steer), go = (a, D) => (since < SPEED / a ? Math.min(D, SPEED * since - 0.5 * a * since * since) : D);
  const live = s.x + s.go * mod((env?.t ?? 0) * 560, LOOP) + s.free * mod((env?.t ?? 0) * 560, 2 * LAP), x = lerp(live, X0 + go(HOLD * G, R.D), s.end), P = s.fix > 0.001 ? poseAt(R, x - X0) : [x - CAR.base, -CAR.half, 0, 0];
  const F = s.fix > 0.001 && s.fix < 0.999 ? P.map((v, i) => lerp([x - CAR.base, -CAR.half, 0, 0][i], v, smooth(s.fix))) : P, wheelXY = onCar(F, CAR.base, CAR.half);
  return { x, R, P: F, wheelXY, other: go(SLIDE * G, SKID) };
}
const facing = (s, env) => s.yaw + (env?.tall ? s.tip : 0); // tip: how much farther the camera swings around on a phone, so that the road runs up the page
const camera = (g, s, env) => { const q = where(s, env), v = { yaw: facing(s, env), pitch: s.pitch }, on = s.fix > 0 ? smoother(s.fix) / s.fix : 1, S = space(g ?? { look: { ink: "#000", edge: "#000" } }, v), f = smoother(s.fix), o = S.p([lerp(q.wheelXY[0], X0, f) + s.fx * on, lerp(q.wheelXY[1], 0, f) + s.fy * on, s.fz]); return [space(g ?? { look: { ink: "#000", edge: "#000" } }, { ...v, at: [-o[0], -o[1]] }), q]; };
const FROM_ABOVE = { yaw: -15, tip: -73, pitch: 50, fix: 1, end: 1, car: 1, other: 1, x: X0 + 9000, fx: 13200, fy: -2100, fz: 0 };

export default {
  ask: "Why would brakes that keep letting go stop a car better?",
  live: true, still: 3.75,
  opening: { yaw: -50, pitch: 34, fx: 0, fy: 0, fz: 250, x: 3640, go: 1, free: 0, tip: 0, end: 0, fix: 0, brake: 1, micro: 0, car: 0, point: 0, crate: 0, other: 0, steer: 0, ring: 0, say: 0, line: 1 },
  title: { set: {}, frame: [-800, -395, 1130, 770], tall: [-500, -500, 790, 900], room: [0, 0, 1, 1], at: "bl" },
  beats: [
    { say: "A rolling tire sets its rubber down, lets it stand, and lifts it off again. The painted patch prints once each turn.", set: { x: XL - 5760, go: 0, free: 1, yaw: 56, tip: 23, pitch: 13, brake: 0, line: 0 }, frame: [-1500, -405, 1920, 1200], room: [0, 0, 1, 1], tall: [-570, -420, 900, 1240], at: "tl" },
    { say: "Brake too hard and the wheel stops turning while the car keeps going. Now one patch of rubber is dragged along the road.", set: { x: XL + 1750, go: 0, yaw: -60, pitch: 28, line: 0 }, frame: [-650, -410, 1110, 780], tall: [-560, -520, 900, 1040], at: "r" },
    { say: "Rubber that stands still sinks in between the stones and holds. Rubber that is dragged skips over them and holds less, above all on a wet road.", set: { x: XL + 1750, go: 0, yaw: 0, pitch: 0, fz: 0, micro: 1, line: 0 }, frame: [-64, -36, 128, 62], tall: [-60, -56, 120, 196], at: "tl", flood: "rubber" },
    { say: "It can't steer either. The front wheels point left, but a tire that slides goes straight on.", set: { x: XL + SKID, go: 0, yaw: -27, pitch: 52, fz: 0, car: 1, point: 30, crate: 1 }, frame: [-6900, -2900, 9000, 5300], tall: [-4600, -3500, 5900, 6600], at: "bl" },
    { say: "Anti-lock brakes watch for this. A toothed ring turns with the wheel, and a sensor counts its teeth. When they slow down too fast, the wheel is about to lock.", set: { x: X0 + LOOP, go: 1, yaw: -40, pitch: 14, fy: -92, fz: 312, ring: 1, line: 0 }, frame: [-250, -160, 440, 300], tall: [-150, -190, 270, 330], at: "l" },
    { say: "The pads\nlet go and grab,\nup to 15 times\na second.", size: "l", set: { x: X0 + LOOP, go: 1, yaw: -60, pitch: 28, ring: 1, say: 1, line: 0 }, frame: [-900, -580, 1250, 970], tall: [-700, -640, 990, 1150], at: "r" },
    { say: "A wheel that keeps turning keeps setting down rubber that stands still. It holds harder, and it can still steer. The near car slides into its crate. The far one goes around.", set: { ...FROM_ABOVE, steer: 3.6 }, frame: [-8300, -4500, 16800, 7900], tall: [-3700, -7200, 10400, 14900], at: "bl" },
  ],
  play: { say: "Find the smallest turn that still misses the crate. Drag the far car by its nose, then brake again.", set: { ...FROM_ABOVE, steer: 3 }, frame: [-8300, -4500, 16800, 7900], tall: [-3700, -7200, 10400, 14900], at: "bl" },
  handles: [{ key: "steer", min: 0, max: 5, label: "How far the far car is steered, in degrees", value: (s) => `Front wheels ${s.steer.toFixed(1)} degrees to the left. ${fate(s)}`, from: 8, at: (s, env) => { const [w, q] = camera(null, s, env); return w.p([...onCar(q.P, CAR.base + 560, 0), 700]); } }],
  buttons: [{ name: "brake", label: "Brake", from: 8, lasts: 3, set: {}, says: (s) => `The near car slides 20 meters into its crate. ${fate(s)}` }],
  thumb: 0, strip: [0, 2, 3, 7],
  draw(g, from, env) {
    const s = { ...from, yaw: facing(from, env), tip: 0 }, { look } = env, [w, q] = camera(g, s, env), px = env.px, { x, wheelXY: O } = q, turn = turnAt(x), wide = s.car > 0.01, u = mod((x - (x < FREE ? 0 : X0)) / PERIOD, 1);
    const pulsing = x < FREE || x > X0, squeeze = s.brake * (pulsing ? squeezeAt(u) : x > XL ? 1 : 0), view = env.view, seen = (p, m) => { const c = w.p([p[0], p[1], 0]); return c[0] > view[0] - m && c[0] < view[2] + m && c[1] > view[1] - m && c[1] < view[3] + m; };
    // ---- the road: lane lines, the marks of every tire, the prints
    if (s.line > 0.01) lines(w, look, 1010, x, seen, s.line); if (s.other > 0.01) scale(w, look, -CAR.half + LANE / 2, s.other, env.tall);
    const back = px > 5 ? 45 : px > 2.2 ? 30 : 15, far = wide ? 21000 : 5200, R = s.fix > 0.001 ? q.R : null, along = (d, f, l) => { const p = R ? poseAt(R, d) : [X0 + d - CAR.base, -CAR.half, 0, 0]; const e = smooth(s.fix), z = R && e < 0.999 ? p.map((v, i) => lerp([X0 + d - CAR.base, -CAR.half, 0, 0][i], v, e)) : p; return onCar(z, f, l); };
    const start = Math.max(0, x - far), both = lerp(start, x - CAR.base, smooth(part(s.car, 0.6, 1))), marks = (f, l, k) => track(w, look, (v) => along(v - X0, f, l), f ? both : start, x, back, (v) => slipAt(v - CAR.base + f), k, px, seen); // the back wheels grab where the front ones did
    if (wide) for (const [f, l] of [[0, CAR.half], [0, -CAR.half], [CAR.base, -CAR.half]]) marks(f, l, smooth(part(s.car, 0.4, 1)));
    marks(CAR.base, CAR.half, 1);
    for (const p of PRINTS) if (p < x + 75 && p > start) { const [a, b] = along(p - X0, CAR.base, CAR.half), c = along(p - X0 + 10, CAR.base, CAR.half); if (seen([a, b], 200)) print(w, look, { at: [a, b], dir: Math.atan2(c[1] - b, c[0] - a), to: clamp((x + 75 - p) / 150), strength: 0.95 }); }
    if (x > XL && x < XL + SKID + 300) smear(w, look, XL, x, s.car);
    if (s.other > 0.01) for (const f of [0, CAR.base]) for (const l of [CAR.half, -CAR.half]) track(w, look, (d) => [X0 - CAR.base + f + d, -CAR.half + LANE + l], 0, q.other, 300, () => 1, s.other, px, seen);
    w.done();
    // ---- the followed car, or only its left front wheel, and what is in its way
    const front = onCar(q.P, CAR.base, 0), bend = s.fix > 0.5 ? Math.atan(q.P[3] * CAR.base) : rad(s.point);
    car(g, look, s, w, { front, h: q.P[2], bend, turn, body: s.car, wheels: s.car, px, squeeze, ring: s.ring });
    if (s.ring > 0.01 && px < 4) label(g, look, s, w, O, squeeze, turn);
    if (s.crate > 0.05) crate(g, look, w, [front[0] + NOSE, -CAR.half], s.crate);
    if (s.other > 0.01) { const nose = onCar(q.P, CAR.base + NOSE, 0), miss = lateral(q.R, X0 + NOSE + CRATE), hit = smooth(clamp((CLEAR - miss) / 260)), sit = X0 + NOSE + CRATE, box = s.other;
      crate(g, look, w, [Math.max(sit, lerp(sit, nose[0], hit)), -CAR.half], box);
      car(g, look, s, w, { front: [X0 + q.other, -CAR.half + LANE], h: 0, bend: rad(18), turn: 3.5, body: s.other, wheels: s.other, px, guest: true });
      crate(g, look, w, [Math.max(sit, X0 + q.other + NOSE), -CAR.half + LANE], box); }
    const span = view[2] - view[0], near = env.tall ? 270 : 460; if (s.micro > 0.02 && span < near) grain(g, look, w.p([O[0], O[1], 0]), env.t, smooth((near - span) / ((env.tall ? 0.2 : 0.3) * near)), view, env.tall);
  },
  notes: {
    answer: "A locked wheel slides, and sliding rubber grips less than rubber that stands still for a moment as the tire rolls over it. It can't steer either. Anti-lock brakes, or ABS, sense when a wheel is about to lock, let the pads go, and grab again, many times a second. The tire keeps rolling, so it keeps its grip.",
    meet: [
      ["The buzzing pedal", "In a car with anti-lock brakes, brake hard on ice and the pedal shivers under your foot. That is the brakes letting go and grabbing. Keep pressing."],
      ["Jet airplanes", "Anti-lock brakes were flying before most cars had them. In the early 1950s the Dunlop Maxaret kept airliners from bursting their tires on wet runways."],
      ["Snow and gravel", "Here a locked wheel can stop a car sooner, because it digs in and piles up a small wedge in front of the tire. Anti-lock brakes take longer, but they still let you steer."],
      ["Crash scenes", "Investigators used to work out a car's speed from the length of its skid marks. Cars with anti-lock brakes leave only faint, broken ones."],
    ],
    number: ["15", "times a second some anti-lock brakes can grab and let go"],
    wrong: ["The harder the wheels are braked, the sooner the car stops.", "Only until they lock. A wheel that has stopped turning slides, and on most roads that takes longer."],
    about: { name: "Anti-lock braking system", wiki: "https://en.wikipedia.org/wiki/Anti-lock_braking_system" }, see: ["wheels/contact-patch", "wheels/disc-brake", "mechanics/static-friction"],
  },
};

const CLEAR = 1230; // the car's nose has to be this far to the side of the crate's middle
const fate = (s) => (lateral(ride(s.steer), X0 + NOSE + CRATE) >= CLEAR ? "The far car goes around its crate" : "The far car hits its crate");
/** How far to the side the car's nose is when it reaches the crate. */
const lateral = (R, x) => { for (let d = 0; d <= R.D; d += 50) { const n = onCar(poseAt(R, d), CAR.base + NOSE, 0); if (n[0] >= x) return Math.abs(n[1] + CAR.half); } return 0; };
function lines(w, look, y, x, seen, a) { const n0 = Math.floor((x - 21000) / 2250), n1 = Math.ceil((x + 12000) / 2250), all = range(n1 - n0, (i) => (n0 + i) * 2250).filter((v) => seen([v + 550, y], 700)).map((v) => [[v, y - 55], [v + 1100, y - 55], [v + 1100, y + 55], [v, y + 55]].map((p) => w.p([...p, 0]))); if (all.length) w.paint([x, y, 0], () => w.g.poly(all, { fill: look.cream, alpha: 0.85 * a }), { layer: -9.8e4 }); }
/** A tape measure painted on the road, from the line where both front axles were when the brakes went on. */
function scale(w, look, y, k, tall) { const far = 21 * smooth(part(k, 0.15, 0.95)); w.decal([X0, y, 0], [1, 0, 0], [0, -1, 0], (g) => { const c = { fill: look.cream }; g.rect(0, -45, far * 1000, 90, c); for (let m = 1; m <= far; m++) { const h = (m % 5 ? 220 : 620) * smooth(clamp(far - m)); g.rect(m * 1000 - 45, -h, 90, h, c); } for (const m of [5, 10, 15, 20]) if (far > m) g.type(tall && m < 20 ? String(m) : m + " m", tall ? [m * 1000 - 30, -760] : [m * 1000 + 160, -400], 580, { fill: look.cream, weight: 600, anchor: "start", rot: tall ? -Math.PI / 2 : 0, alpha: clamp(far - m) }); }, { layer: -9.7e4 }); }
/** What sliding rubber leaves behind: the more it slides, the darker. */
function track(w, look, at, from, to, step, slip, a, px, seen) {
  if (a < 0.01) return;
  if (px > 5) { // from far away every mark is one piece, darker toward its middle
    const n = Math.ceil((to - from) / step), pts = range(n + 1, (i) => { const d = Math.min(to, from + i * step); return { p: at(d), v: clamp(slip(d) / PEAK) }; }).map((q, i, l) => { const b = l[Math.max(0, i - 1)].p, c = l[Math.min(n, i + 1)].p, m = Math.hypot(c[0] - b[0], c[1] - b[1]) || 1; return { ...q, n: [-(c[1] - b[1]) / m, (c[0] - b[0]) / m] }; }), all = [];
    for (const lim of [0.05, 0.18, 0.32, 0.48, 0.64, 0.8]) { const runs = []; let run = []; for (const q of pts) if (q.v >= lim && seen(q.p, 900)) run.push(q); else { if (run.length > 1) runs.push(run); run = []; } if (run.length > 1) runs.push(run); all.push(runs.map((r) => [1, -1].flatMap((k) => (k > 0 ? r : [...r].reverse()).map((q) => w.p([q.p[0] + q.n[0] * 62 * k, q.p[1] + q.n[1] * 62 * k, 0]))))); }
    w.paint([0, 0, 0], () => { for (const runs of all) if (runs.length) w.g.poly(runs, { fill: look.rubber, alpha: 0.26 * a }); }, { layer: -9.5e4 }); return;
  }
  const ribs = px < 5 ? [[-60, -27], [-21, 21], [27, 60]] : [[-60, 60]], LEVELS = 16, pots = range(LEVELS, () => []);
  for (let d = Math.ceil(from / step) * step; d < to; d += step) { const e = Math.min(d + step, to), v = slip((d + e) / 2); if (v < 0.03) continue; const p = at(d), r = at(e); if (!seen(p, 400)) continue; const l = Math.hypot(r[0] - p[0], r[1] - p[1]) || 1, n = [-(r[1] - p[1]) / l, (r[0] - p[0]) / l], k = clamp(Math.floor(clamp(v / PEAK) ** 0.8 * LEVELS), 0, LEVELS - 1);
    for (const [i, j] of ribs) pots[k].push([[p, i], [r, i], [r, j], [p, j]].map(([c, m]) => w.p([c[0] + n[0] * m, c[1] + n[1] * m, 0]))); }
  w.paint([0, 0, 0], () => pots.forEach((q, i) => q.length && w.g.poly(q, { fill: look.rubber, alpha: (a * 0.82 * (i + 0.5)) / LEVELS })), { layer: -9.5e4 });
}
/** The paint a locked wheel wipes along the road, thinner the farther it goes. */
function smear(w, look, a, b, car) {
  const len = Math.min(b - a, 3400), n = Math.max(1, Math.ceil(len / 60)), g = w.g;
  w.paint([a, 0, 0], () => { for (let i = 0; i < n; i++) { const x0 = a + (i / n) * len, x1 = a + ((i + 1) / n) * len + 2; for (const [y0, y1] of [[-60, -27], [-21, 21], [27, 60]]) g.poly([[x0, y0], [x1, y0], [x1, y1], [x0, y1]].map((p) => w.p([...p, 0])), { fill: look.mark, alpha: 0.92 * (1 - (i / n) * (len / 3400)) ** 1.2 }); } }, { layer: -9.2e4 });
}
/** A car, or as much of it as shows. front: the middle of its front axle on the road. h: its heading. bend: how far the front wheels are turned. */
function car(g, look, s, road, { front, h, bend, turn, body, wheels, px, squeeze = 0, ring = 0, guest = false }) {
  const deg = (h * 180) / Math.PI, up = 3600 * (1 - smoother(clamp(body))), floor = (z) => space(g, { yaw: s.yaw + deg, pitch: s.pitch, at: road.p([front[0], front[1], z]) }), w = floor(0), rest = floor(up), more = smooth(part(wheels, 0.25, 0.8)), S = Math.sin(bend), C = Math.cos(bend);
  if (body > 0.05) w.decal([0, 0, 0], [1, 0, 0], [0, -1, 0], () => g.rect(-CAR.base - 330, -720, CAR.base + 1080, 1560, { r: 300, fill: look.shadow, alpha: 0.3 * more }), { layer: -1e5 }); // up: all but the first wheel is let down from above, as in a factory
  for (const [x, y] of [[0, CAR.half], [-CAR.base, CAR.half], [0, -CAR.half], [-CAR.base, -CAR.half]]) {
    const first = x === 0 && y > 0, own = first && !guest, a = own ? 1 : more; if (!own && body < 0.01) continue; const at = [x, y, 301], axis = x === 0 ? [-S, C, 0] : [0, 1, 0], L = near(w, at);
    wheelShadow(w, look, { at, axis, turn, strength: 0.34 * a }); wheel(own ? w : rest, look, { at, axis, turn, ground: 0, layer: L });
    if (own && px < 5) { brake(w, look, { at, axis, turn, squeeze, layer: L + 0.42 }); if (ring > 0.01) sensor(w, look, at, turn, L + 0.45, px); }
  }
  if (body > 0.01) carBody(rest, look, { body: 1, floor: 1, seats: 1, glass: 0.34 });
  w.done(); rest.done();
}
const TEETH = 44, LEAN = -0.98;
/** The toothed ring on the hub, the sensor that stares at its teeth, and one blink down the wire for each tooth. */
function sensor(w, look, at, turn, L, px) {
  const y = BRAKE.y - 25, g = w.g, r = (TEETH * 2.5) / 2 + 3; cog(w, look, { at: [at[0], at[1] + y, at[2]], teeth: TEETH, module: 2.5, face: 11, turn, bore: 41, color: look.steel, mark: true, layer: L });
  const P = (q, k = 0) => spot(at, q, LEAN, y + k); bar(w, { from: P(r + 1.4), to: P(r + 9), r: 4.2, color: look.steel, layer: L + 0.002 }); bar(w, { from: P(r + 8), to: P(r + 46), r: 9.5, color: look.enamel, layer: L + 0.003 }); bar(w, { from: P(r + 44), to: P(r + 52), r: 6, color: look.brass, layer: L + 0.004 });
  const a = P(r + 51), pts = range(22, (i) => { const u = i / 21; return [a[0] - 70 * u - 45 * u * u, a[1] + 20 * u, a[2] + 30 * u + 95 * u * u]; }); w.tube({ points: pts, r: 3.4, color: look.rubber, layer: L + 0.003 });
  if (px < 1.5) w.paint(a, () => { const f = mod((turn / TAU) * TEETH, 1); for (let i = 0; i < 9; i++) { const u = (i + f) / 9, k = u * 21, j = Math.min(20, Math.floor(k)), p = w.p(pts[j].map((v, m) => lerp(v, pts[j + 1][m], k - j))); g.circle(p, 2.3, { fill: look.cream, alpha: Math.sin(Math.PI * u) ** 0.5 }); } }, { layer: L + 0.006 });
}
/** What the pads are doing right now. */
function label(g, look, s, w, O, squeeze) { if (s.say < 0.01) return; const p = w.p([O[0], O[1], 712]); g.label("grab", p, { size: 17, bold: true, anchor: "middle", alpha: s.say * clamp(squeeze * 1.5 - 0.5) }); g.label("let go", p, { size: 17, italic: true, serif: true, anchor: "middle", alpha: s.say * clamp(1 - squeeze * 1.5) }); }
/** A wooden crate, 90 centimeters on a side. at: the middle of the face the car meets. */
function crate(g, look, road, [x, y], a) {
  const w = road, z = 4200 * (1 - smoother(clamp(a))), H = 820 + z, tall = 820, c = look.tan, x1 = x + BOX, y0 = y - BOX / 2, y1 = y + BOX / 2, k = {};
  w.decal([x, y0, 0], [1, 0, 0], [0, -1, 0], () => g.poly([[0, 0], [BOX, 0], [BOX + 260, 90], [BOX + 260, 90 - BOX * 0.8], [BOX, -BOX]], { fill: look.shadow, alpha: 0.32 * a ** 4 }), { layer: 1 });
  const side = (o, u, v, l, h, tone) => w.decal(o, u, v, () => g.with(k, () => { g.rect(0, 0, l, h, { fill: shade(c, tone), stroke: look.edge, width: 1.3 }); g.line(range(4, (i) => [[0, ((i + 1) * h) / 5], [l, ((i + 1) * h) / 5]]), { stroke: shade(c, tone - 0.35), width: 1 }); const b = 110, light = shade(c, tone + 0.16), line = { stroke: look.edge, width: 1 }; g.poly([[b, h - b], [b, h - b - 130], [l - b, b], [l - b, b + 130]], { fill: light, ...line }); for (const r of [[0, 0, l, b], [0, h - b, l, b], [0, 0, b, h], [l - b, 0, b, h]]) g.rect(...r, { fill: light, ...line }); }), { layer: 2 });
  side([x, y0, H], [1, 0, 0], [0, 0, -1], BOX, tall, -0.08); side([x1, y0, H], [0, 1, 0], [0, 0, -1], BOX, tall, -0.34); side([x, y1, H], [1, 0, 0], [0, -1, 0], BOX, BOX, 0.24); w.done();
}

const ROW = 40, STONES = range(26 * ROW, (i) => { const row = Math.floor(i / ROW), k = i % ROW, r = 5.4 + 3 * hash(i, 1), n = 7 + (i % 3), x = -238 + k * 12 + 4 * hash(i, 2) + (row % 3) * 5, y = row ? row * 12 + 6 + 3 * hash(i, 4) : r - 5.2 * hash(i, 3) ** 0.7;
  return { i, c: Math.floor(hash(i, 6) * 4), x, y, shape: range(n, (j) => { const a = ((j + 0.7 * hash(i * 10 + j, 5)) / n) * TAU, q = r * (0.88 + 0.24 * hash(i * 10 + j, 7)); return [x + q * Math.cos(a), y + 0.92 * q * Math.sin(a)]; }) }; }); // broken stone, as it is in a real road
const WET = 2.5, top = (x) => { let h = -4; for (const q of STONES.slice(0, ROW)) q.shape.forEach((a, i) => { const b = q.shape[(i + 1) % q.shape.length]; if ((a[0] - x) * (b[0] - x) <= 0 && a[0] !== b[0]) h = Math.max(h, -lerp(a[1], b[1], (x - a[0]) / (b[0] - a[0]))); }); return h; };
/** Rubber on a rough wet road, a few centimeters across. On the left it stands still, on the right it is dragged. */
function grain(g, look, at, t, a, view, tall) {
  const say = smooth(((tall ? 165 : 330) - view[2] + view[0]) / 40), tar = mix(look.rubber, look.edge, 0.55), skip = Math.sin(t * 6);
  g.with({ at, alpha: a }, () => {
    g.rect(-2500, -900, 5000, 901, { fill: look.ground }).rect(-2500, -WET, 5000, 40, { fill: mix(look.enamel, look.ground, 0.4) }).rect(-2500, 3, 5000, 900, { fill: tar }); g.line([[-2500, -WET], [2500, -WET]], { stroke: look.cream, width: 1.2, alpha: 0.8 });
    for (const q of [...STONES].reverse()) { if (q.y - 12 > view[3] - at[1] || q.x + 12 < view[0] - at[0] || q.x - 12 > view[2] - at[0]) continue; const c = [look.steel, look.tan, mix(look.steel, look.soft, 0.45), mix(look.cream, look.tan, 0.4)][q.c], P = (k, dx, dy) => q.shape.map(([x, y]) => [q.x + (x - q.x) * k + dx, q.y + (y - q.y) * k + dy]); g.poly(q.shape, { fill: shade(c, -0.24), stroke: look.edge, width: 1.3, join: "round" }).poly(P(0.72, -0.9, -1), { fill: c }).poly(P(0.36, -1.6, -1.9), { fill: shade(c, 0.22) }); }
    for (let k = -3; k < 3; k++) {
      const still = k < 0, dx = still ? 0 : 0.8 * skip, dy = still ? 0 : -0.5 * Math.abs(Math.cos(t * 6)), x0 = k * 62 + 3, x1 = x0 + 56, lean = still ? 6.5 : 3, n = 90;
      const foot = range(n + 1, (i) => { const x = lerp(x0, x1, i / n) + dx, h = top(x); return [x, still ? -Math.max(h, -1.6) : Math.min(dy - 3.3, -h)]; });
      const body = [...foot, [x1 + lean, -31], [x0 + lean, -31]]; g.poly(body, { fill: g.linear([x0, 0], [x1, 0], [[0, shade(look.rubber, 0.2)], [0.25, look.rubber], [1, shade(look.rubber, -0.3)]]), stroke: look.edge, width: 1.6 });
      g.line(range(3, (i) => { const x = lerp(x0, x1, (i + 1) / 4); return [[x + dx + lean * 0.35, -11], [x + lean, -31]]; }), { stroke: look.edge, width: 1.5 });
    }
    g.rect(-2500, -900, 5000, 869.4, { fill: look.rubber }); g.line([[-2500, -30.6], [2500, -30.6]], { stroke: look.edge, width: 1.2, alpha: 0.6 });
    if (tall) for (const [y, off] of [[-39, 0], [-46, 2.5]]) for (let i = -48; i < 48; i++) g.circle([i * 5 + off, y], 1.35, { fill: look.brass, stroke: look.edge, width: 0.9 }); // the steel cords of the tire, cut through. They are plated with brass, so that the rubber sticks
    // the arrows are the road holding on, to scale
    for (const [x, grip, word] of [[-6, HOLD, "standing still"], [59, SLIDE, "dragged"]]) { const l = grip * 62, y = -16, c = x - 28 + l / 2; g.poly([[c, y - 2.7], [c - l + 8, y - 2.7], [c - l + 8, y - 6.4], [c - l, y], [c - l + 8, y + 6.4], [c - l + 8, y + 2.7], [c, y + 2.7]], { fill: look.cream, stroke: look.edge, width: 1.4 }); g.label("grip", [c - (l - 8) / 2, y], { size: tall ? 13 : 20, color: look.ink, bold: true, anchor: "middle", alpha: say }); g.label(word, [x - 28, -26], { size: tall ? 17 : 22, color: look.cream, anchor: "middle", serif: true, italic: true, alpha: say }); }
  });
}
