// The lamp, worked out ahead of the drawing. One number runs it: the warmth of the wax. Its weight, its size and its color follow from that,
// its push is the difference from the weight of the water beside it, and the push moves it. h is the height of the blob's middle above the glass floor.
import { clamp, lerp, part, range, smooth } from "../../engine/math.mjs";

export const H = 500, R0 = 50, ROOM = 21, EVEN = 47, PLAY = 0.6; // the water's height; the blob's radius when a cup of each weighs the same; a cool room and that warmth, in °C; the bulb's setting in the story
// Grams in a liter of water at 20, 25, 30 ... 90 °C (engineeringtoolbox.com, d_595)
const TABLE = [998.21, 997.05, 995.65, 994.03, 992.22, 990.21, 988.04, 985.69, 983.2, 980.55, 977.76, 974.84, 971.79, 968.61, 965.31];
export const water = (t) => { const k = clamp((t - 20) / 5, 0, TABLE.length - 1.001), i = Math.floor(k); return lerp(TABLE[i], TABLE[i + 1], k - i); };
// A liter of one melted paraffin (RT50) loses 0.14 percent for each degree, and hard wax is 2.2 percent heavier than melted wax or more (Kraiem and others, 2023). The blend is an example: it matches water at 47 °C
export const wax = (t) => water(EVEN) * (1 - 0.0014 * (t - EVEN)) * (1 + 0.022 * (1 - smooth(part(t, 36, 44))));
export const push = (z) => water(z.at) - wax(z.t);                                  // grams a liter. Above 0 the water is the heavier one
export const lean = (z) => 0.27 * Math.tanh(push(z) / 2.6);                        // how far the balance tips, drawn larger than it is
export const swell = (t) => 1 + 0.28 * Math.tanh((60 * (water(EVEN) / wax(t) - 1)) / 0.28); // the room the wax takes up, drawn sixty times over around 47 °C
export const size = (t) => R0 * Math.cbrt(swell(t));
export const low = (u) => ROOM + 56 * u, high = (u) => ROOM + 31 * u;               // where the water settles beside the bulb and under the cap, for each setting of the bulb
export const waterAt = (z, h) => lerp(z.lo, z.hi, clamp(h / H));

// ---- the glass, and the shape of the wax in it
/** The spring on the floor: how far its middle runs from the axis, half the width and half the height of its turns, and how high its middle lies. */
export const WIRE = { ring: 26, x: 8, y: 14.5, h: 16.5 };
/** How high the middle of a blob is that lies on the wire: no turn of the spring may stick into it. */
export const seat = (a, b) => Math.max(...range(13, (i) => { const f = Math.PI * (0.5 + i / 24), x = WIRE.ring + WIRE.x * Math.cos(f); return WIRE.h + WIRE.y * Math.sin(f) + (b + 0.9) * Math.sqrt(Math.max(0, 1 - (x / (a + 0.9)) ** 2)); }));
const WALL = [[0, 86], [16, 87.6], [36, 89.6], [70, 91], [120, 90.5], [200, 86.5], [300, 80], [400, 73], [500, 66.5], [530, 64.5]];
/** The inside of the glass at height h: half its width. Its floor is flat, with a round corner. */
export const glass = (h) => { if (h < 16) return 71 + 16.6 * Math.sqrt(1 - (1 - Math.max(0, h) / 16) ** 2); let i = 1; while (i < WALL.length - 1 && WALL[i][0] < h) i++; const [a, p] = WALL[i - 1], [b, q] = WALL[i], n = WALL[Math.min(i + 1, WALL.length - 1)], m = WALL[Math.max(i - 2, 0)], t = clamp((h - a) / (b - a)), s0 = ((q - m[1]) / (b - m[0])) * (b - a), s1 = ((n[1] - p) / (n[0] - a)) * (b - a); return p * (1 + 2 * t) * (1 - t) ** 2 + s0 * t * (1 - t) ** 2 + q * t * t * (3 - 2 * t) + s1 * t * t * (t - 1); };
const join = (a, b, k) => { const d = Math.max(k - Math.abs(a - b), 0) / (k || 1); return Math.max(a, b) + (d * d * k) / 4; };
const DOME = (z) => 5 + 7 * smooth(part(z.pool, 38, 48)), GAP = 620, FIRM = 900;
/** Half the width and half the height of the blob: a ball, flattened a little where it rests and drawn out a little while it travels. */
export const girth = (z) => { const r = size(z.t), k = z.flat ?? 0; return [r * (1 + 0.5 * k), r / (1 + 0.5 * k) ** 2]; };
/** The square of the wax's radius at height h, for a pool that stands at `level`. Below 0 there is no wax. */
function square(z, h, level, [a, b]) {
  const e = DOME(z), g = glass(Math.min(h, level)) - 0.5, d = level - h, pool = d > e ? g * g : g * g * (1 - (1 - d / e) ** 2), ball = a * a * (1 - ((h - z.h) / b) ** 2), foot = z.h - b, soft = 1300 * clamp(1 + z.neck / GAP);
  // where the two are one, the surface of the pool climbs a little toward the blob, the way any liquid's skin does
  const skirt = 26 * clamp(z.neck / 900) ** 0.6 * smooth(part(z.h + b - level, 0, 45)), s = (h - level + e) / (e + skirt); let f = join(pool, ball, soft);
  if (skirt > 0 && s > 0 && s < 1) f = join(f, g * g * (1 - s) ** 3.2, soft * clamp(skirt / 9));
  // the neck: narrowest two fifths of the way up, and at its upper end it runs into the ball without a corner. The longer it is, the higher on the ball that is
  const far = smooth(part(foot - level, 0, 170)), lean = lerp(0.72, 0.54, far), tie = z.h - b * lean, wide = tie - level;
  if (h < tie && h > level - e && wide > 2) { const q = clamp((h - level) / wide), B = lerp(420, 1500, far), C = a * a * (1 - lean * lean) - z.neck - 0.36 * B, n = Math.max(2, ((2 * a * a * lean * wide) / b - 1.2 * B) / C); f = join(Math.max(ball, lerp(z.neck + B * (q - 0.4) ** 2 + C * q ** n, ball, smooth(part(-z.neck, 200, 1100)))), pool, soft); } // once it has let go, the tail draws in and the blob is round again
  return Math.min(f, (glass(h) - (h > level + 2 ? 2.5 : 0.5)) ** 2);
}
/** The outline of all the wax, as one or two rings [half width, height], and the height of the pool. The pool gives exactly as much as the blob takes. */
export function shape(z, quick) {
  const ab = girth(z), top = Math.max(z.h + ab[1], 0) + 2, full = 748000 * swell(z.pool), own = (4 / 3) * Math.PI * ab[0] ** 2 * ab[1], hold = full + own * (1 - swell(z.pool) / swell(z.t));
  const N = quick ? 44 : 96, much = (l) => { const t = Math.max(top, l + 1); let v = 0; for (let i = 0; i < N; i++) v += Math.max(0, square(z, ((i + 0.5) / N) * t, l, ab)); return (v * Math.PI * t) / N; };
  let lo = 2, hi = 62; for (let i = 0; i < (quick ? 11 : 20); i++) { const m = (lo + hi) / 2; much(m) > hold ? (hi = m) : (lo = m); }
  const level = (lo + hi) / 2; if (quick) return { level }; const t = Math.max(top, level + 1), F = (h) => square(z, h, level, ab), cut = (a, b) => { for (let i = 0; i < 26; i++) { const m = (a + b) / 2; F(m) > 0 === F(a) > 0 ? (a = m) : (b = m); } return (a + b) / 2; };
  const from = Math.max(0, level - 3), M = Math.ceil((t - from) / 0.35), H1 = (i) => lerp(from, t, i / M), ends = [0]; let was = true; for (let i = 1; i <= M; i++) { const now = i < M && F(H1(i)) > 0; if (now !== was) { ends.push(cut(H1(i - 1), H1(i))); was = now; } } // fine steps, or a narrow gap would come and go
  const rings = []; for (let i = 0; i + 1 < ends.length; i += 2) { const [a, b] = [ends[i], ends[i + 1]], m = 36, at = (h) => [Math.sqrt(Math.max(0, F(h))), h], pts = range(m + 1, (k) => at(lerp(a, b, (1 - Math.cos((k / m) * Math.PI)) / 2))), ring = [pts[0]], fine = (p, q, d) => { if (d && Math.hypot(q[0] - p[0], q[1] - p[1]) > 2.4) { const c = at((p[1] + q[1]) / 2); fine(p, c, d - 1); fine(c, q, d - 1); } else ring.push(q); }; for (let k = 0; k < m; k++) fine(pts[k], pts[k + 1], 7); rings.push(ring); }
  return { rings, level, ab, wide: (h) => Math.sqrt(Math.max(0, F(h))) };
}

// ---- one step of time
const DEEP = 69.5; // how far below its own top the blob lies in the pool, so that nothing of it shows there
export const cold = () => ({ t: ROOM, pool: ROOM, lo: ROOM, hi: ROOM, at: ROOM, h: size(ROOM) - DEEP, neck: FIRM, on: 1, wait: 0, flat: 0, level: 34, v: 0 });
const SPEED = 34, TAKE = 6, DT = 1 / 120;
function step(z, u) {
  const r = size(z.t), [a, b] = girth(z);
  z.lo += ((low(u) - z.lo) / 2.6) * DT; z.hi += ((high(u) - z.hi) / 2.6) * DT; z.at = waterAt(z, z.on ? Math.max(0, z.h - r) : z.h);
  z.t += ((z.at - z.t) / TAKE) * DT; z.pool += (((z.lo - z.pool) / TAKE) + (z.on ? (z.t - z.pool) * 1.5 : 0)) * DT;
  const p = push(z), foot = z.h - b, lid = H - 1.5 - b, bed = z.on ? r - DEEP : Math.max(seat(a, b), z.level + b + 4), want = p * SPEED - (z.on ? 9 * (1 - smooth(part(z.neck, 500, 0))) : 0);
  // it slows down as it squeezes the water out from between, and rests under the surface, on the wire, or inside the pool
  const slow = z.on ? 0.03 + 0.97 * smooth(part(z.neck, -100, 350)) : 1; z.v += (clamp(want * (want < 0 ? slow : 1), -10 - 2.6 * Math.max(0, z.h - bed), 10 + 3 * Math.max(0, lid - z.h)) - z.v) * 6 * DT; z.h += z.v * DT;
  const flat = !z.on && z.h > lid - 1 ? 0.13 * Math.tanh(Math.max(p, 0) / 1.5) + 0.02 : !z.on && z.h < bed + 2 ? 0.07 : z.on ? 0 : -0.05 * Math.min(1, Math.abs(z.v) / 90);
  z.flat += (flat - z.flat) * 3 * DT; if (z.h > lid) { z.h = lid; z.v = Math.min(z.v, 0); } if (z.h < bed) { z.h = bed; z.v = Math.max(z.v, 0); }
  // the neck thins as it gets longer and lets go. Once the blob has lain on the wire for a moment, a new one opens
  const long = Math.max(0, foot - z.level), goal = z.on ? FIRM * (1.32 / (1 + long / 48) - 0.32) : -1500; z.neck += clamp((goal - z.neck) * 5, -620, 1500) * DT;
  if (z.on && z.neck < 0 && long > 40) z.on = 0; z.wait = !z.on && z.h <= bed + 0.5 ? z.wait + DT : 0; if (z.wait > 0.7) { z.on = 1; z.wait = 0; z.neck = Math.max(z.neck, -650); }
  return z;
}
/** Moves the lamp on by `dt` seconds with the bulb at u (0 to 1). */
export function run(z, u, dt) { const n = Math.min(4000, Math.round(dt / DT)); for (let i = 0; i < n; i++) { if (i % 12 === 0 && (!z.on || z.h > size(z.t) - DEEP + 2)) z.level = shape(z, true).level; step(z, u); } return z; }

// ---- the story: the bulb comes on over a cold lamp at 0 seconds. From about 19 seconds on, one round is like the next, ROUND seconds long
let tape = null, period = 0; const EACH = 0.05, KEEP = ["t", "pool", "lo", "hi", "at", "h", "neck", "flat", "level", "v"];
const mingle = (a, b, k) => { const z = { ...b }; for (const n of KEEP) z[n] = lerp(a[n], b[n], k); return z; };
function record() { const z = cold(), off = []; tape = [{ ...z }]; while (off.length < 3) { const was = z.h; run(z, PLAY, EACH); tape.push({ ...z }); if (was < 200 && z.h >= 200) off.push(tape.length - (z.h - 200) / (z.h - was)); } period = (off[2] - off[1]) * EACH; }
export const round = () => { if (!tape) record(); return period; };
/** The lamp at a moment of the story. After the end of the tape the last round starts over. */
export function told(time) { round(); const end = (tape.length - 2) * EACH; let k = time > end ? time - Math.ceil((time - end) / period) * period : Math.max(0, time); k /= EACH; const i = Math.min(Math.floor(k), tape.length - 2); return mingle(tape[i], tape[i + 1], k - i); }
/** The moment of the last round that is most like z, and how far off it is (below 1 nobody sees the difference). A neck under -650 is gone and doesn't count. */
export function moment(z) { round(); let best = 9e9, at = 0; for (let i = tape.length - 1 - Math.round(period / EACH); i < tape.length; i++) { const q = tape[i], d = q.on !== z.on ? 9e8 : Math.abs(q.h - z.h) / 9 + Math.abs(q.t - z.t) / 0.7 + Math.abs(Math.max(q.neck, -650) - Math.max(z.neck, -650)) / 260 + Math.abs(q.lo - z.lo) / 1.2; if (d < best) [best, at] = [d, i * EACH]; } return [at, best]; }

// ---- what a setting of the bulb leads to. The limits come from running the lamp for two minutes at every hundredth of the dial. At 0.77 the wax still bobs a little under the cap: that counts as staying up
export const LEAVES = 0.475, RETURNS = 0.705, SINKS = 0.765;
export const fate = (u) => (u < LEAVES ? "stays down" : u < RETURNS ? "goes round" : u < SINKS ? "turns back" : "stays up");
/** Where the lamp ends up at a setting, for a page that stands still. If the wax goes round it is shown on its way up. If it turns back halfway, at the lowest point it reaches. */
export function outcome(u) { const z = run(told(18), u, 45), up = fate(u); let sank = false; for (let i = 0; i < 700; i++) { if (up === "goes round" ? z.on && z.h > 150 && z.v > 0 : up === "turns back" ? sank && z.v >= 0 : true) break; sank = z.v < -4 || (sank && z.v < 0); run(z, u, 0.05); } return z; }
