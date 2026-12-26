import { clamp, lerp, phase, range, rad, through, TAU } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { dot } from "./parts.mjs";

// One second of drawn animation. There are 24 moments in the second, j = 0 to 23, and one beat of the wings fills it.
// A sheet is 760 x 570 around 0,0. The dot hangs on a thread from the beak and swings once a second.
export const BEAK = [112, -58], L = 212, R = 26, W = 760, H = 570, PEG = [0, 258];
export const swing = (j, amp) => rad(amp) * Math.cos((TAU * j) / 24), dotAt = (j, amp, dy = 0) => { const a = swing(j, amp); return [BEAK[0] + L * Math.sin(a), BEAK[1] + dy + L * Math.cos(a)]; };
/** How many moments each drawing stays up: 6 at four a second, 2 on twos, 1 on ones. */
export const hold = (v) => (v < 0.5 ? 6 : v < 1.5 ? 2 : 1);

// ---- the bird, worked out in space and seen a little from above. Points are measured from the tip of the beak.
const soft = (a, b, s) => { const u = clamp((s - a) / (b - a)); return u * u * (3 - 2 * u); }, bend = (stops, s) => { for (let i = 1; i < stops.length; i++) if (s <= stops[i][0]) return lerp(stops[i - 1][1], stops[i][1], soft(stops[i - 1][0], stops[i][0], s)); return stops.at(-1)[1]; };
const LEAD = [[0, -92], [0.36, -62], [0.76, -109], [1.3, -178]], SPAN = 236;
/** One wing at moment j: a solid arm along the front, eight long feathers fanned from the hand and seven short ones behind the arm.
 *  Everything is laid out flat, u along the wing and x along the bird, then bent and turned into the page. */
function wing(j, near) {
  const f = (TAU * j) / 24, n = 65, arm = 2 + 33 * Math.cos(f), hand = 27 * Math.cos(f - 1.15), fold = 1 - 0.13 * Math.max(0, -Math.sin(f)), pts = [];
  let y = 14, z = 0; const ex = near ? -0.16 : 0.2, ey = near ? 0.24 : -0.13;
  for (let i = 0; i <= n; i++) { const a = rad(arm + hand * soft(0.32, 0.66, i / 50)); pts.push([y, z]); y += (Math.cos(a) * SPAN * fold) / 50; z += (Math.sin(a) * SPAN * fold) / 50; }
  const at = (u, x) => { const q = clamp(u * 50, 0, n - 0.001), i = Math.floor(q), Y = lerp(pts[i][0], pts[i + 1][0], q - i), Z = lerp(pts[i][1], pts[i + 1][1], q - i); return [x + ex * Y, 4 - Z + ey * Y]; };
  const feather = ([u0, x0], [u1, x1], w) => {
    const dx = x1 - x0, du = (u1 - u0) * SPAN, l = Math.hypot(dx, du), nx = -du / l, nu = dx / l / SPAN, side = (k) => range(19, (i) => { const v = i < 8 ? (i / 8) * 0.72 : 0.72 + 0.28 * Math.sin(((i - 8) / 10) * (Math.PI / 2)), half = k * w * (v < 0.72 ? lerp(0.7, 1, v / 0.72) : Math.sqrt(Math.max(0, 1 - ((v - 0.72) / 0.28) ** 2))); return at(lerp(u0, u1, v) + nu * half, lerp(x0, x1, v) + nx * half); });
    const a = side(1), b = side(-1), c = [b[8][0] - a[8][0], b[8][1] - a[8][1]], e = [a[8][0] - a[0][0], a[8][1] - a[0][1]];
    return Object.assign([...a, ...b.reverse()], { open: clamp((Math.abs(c[0] * e[1] - c[1] * e[0]) / Math.hypot(...e) / (2 * w) - 0.22) / 0.5) }); // how much of its width we see
  };
  const long = range(8, (i) => { const q = i / 7; return feather([lerp(0.73, 0.5, q), lerp(-120, -114, q)], [lerp(1.24, 0.62, q ** 0.86), -172 - 58 * Math.sin(q * Math.PI * 0.72)], lerp(11, 12, q)); });
  const short = range(7, (i) => { const u = 0.5 - i * 0.071; return feather([u - 0.02, -112], [u + 0.045 - i * 0.004, -212 + 3 * i], 12); });
  const lead = range(30, (i) => at((i / 29) * 0.76, bend(LEAD, (i / 29) * 0.76))), arms = [...lead, at(0.76, -117), at(0.72, -130), at(0.66, -140), at(0.58, -147), at(0.4, -152), at(0.2, -150), at(0, -150)];
  const covert = range(4, (i) => { const u = 0.27 + i * 0.105, x = -146 + 3 * Math.abs(i - 1); return range(9, (m) => { const v = m / 8; return at(u + v * 0.1, x - 9 * Math.sin(Math.PI * v)); }); });
  return { feathers: [...short.reverse(), ...long.reverse()], arms, lead: lead.slice(5), covert, open: clamp(Math.abs(at(0.8, 0)[1] - at(0.1, 0)[1]) / 70) };
}
/** Ink a wing. line: how thick the pale lines between its feathers are. */
function plume(g, k, color, pale, line) {
  g.poly(k.feathers, { fill: color });
  const w = line * k.open; for (const f of k.feathers) if (line * f.open > 0.15) g.line(f, { stroke: pale, thick: line * f.open });
  g.poly(k.arms, { fill: color });
  if (w > 0.25) g.line(k.covert, { stroke: pale, thick: w, cap: "round" }).line(k.lead, { stroke: pale, thick: w * 1.4, cap: "round" });
}
const WINGS = range(24, (j) => ({ near: wing(j, true), far: wing(j, false) }));
const BODY = through([[-32, -9], [-45, -22], [-66, -30], [-91, -26], [-122, -16], [-170, -13], [-225, -4], [-268, 6], [-330, 4], [-388, -10], [-352, 14], [-392, 38], [-326, 30], [-262, 32], [-205, 42], [-150, 46], [-100, 38], [-62, 18], [-40, 7]], 9, true);
const bob = (j, amp) => 7 * Math.cos((TAU * j) / 24) * clamp(1 - (amp - 14) / 6);

/** The wings of a neighboring drawing, seen through the paper in blue pencil. j may lie between two drawings. */
function ghost(g, look, j, amp, a) {
  g.with({ at: [BEAK[0], BEAK[1] + bob(j, amp)], alpha: a }, () => { for (const w of [wing(j, false), wing(j, true)]) g.poly([[...w.arms].reverse(), ...w.feathers], { fill: look.cyan, alpha: 0.16 }).line([w.arms.slice(0, 30), ...w.feathers], { stroke: look.cyan, width: 1.1 }); });
}
/** One drawing: the bird at moment j with the dot on its thread. */
function drawing(g, look, j, amp, o = {}) {
  const { wet = 0, dots = true } = o, dy = bob(j, amp), k = WINGS[j], c = look.black, small = 1 / g.px < 0.45;
  g.with({ at: [BEAK[0], BEAK[1] + dy] }, () => {
    plume(g, k.far, mix(c, look.paper, 0.3), mix(c, look.paper, 0.72), small ? 0 : 1.3);
    g.poly(BODY, { fill: c }).poly([[-37, -14], [0, 0], [-37, 9], [-41, -3]], { fill: look.brass, stroke: small ? null : look.edge, width: 0.9 });
    if (!small) g.line([[-39, -1], [-4, 0.5]], { stroke: look.edge, width: 0.9 }).circle([-62, -9], 5, { fill: look.paper }).circle([-61, -9], 2.4, { fill: c });
    plume(g, k.near, c, look.paper, small ? 0 : 1.7);
  });
  if (!dots) return;
  const p = dotAt(j, amp, dy); g.line([[BEAK[0] - 3, BEAK[1] + dy], p], { stroke: c, thick: small ? 3.4 : 2 });
  dot(g, look, p, R, { wet });
}

const slot = (x, w, h) => [[x - w / 2, PEG[1] - h / 2], [x + w / 2, PEG[1] - h / 2], [x + w / 2, PEG[1] + h / 2], [x - w / 2, PEG[1] + h / 2]];
/** A sheet of animation paper: a round hole and two slots, and the number of the drawing in the corner. film 0-1 turns it into a frame of film. */
function paper(g, look, j, film = 0, cast = 1, long = 0) {
  const a = 1 - film, key = j % 6 === 0;
  if (a > 0.02) g.rect(-W / 2 + 7 * cast, -H / 2 + 12 * cast, W, H + long, { fill: look.shadow, alpha: 0.2 * a, r: 4 });
  g.rect(-W / 2, -H / 2, W, H + long, { fill: g.linear([-W / 2, -H / 2], [W / 2, H / 2], [[0, shade(look.paper, 0.12)], [0.6, look.paper], [1, shade(look.paper, -0.05)]]), stroke: look.edge, width: 1, r: film * 26 });
  if (a < 0.02) return;
  if (!long) g.circle(PEG, 8, { fill: shade(look.ground, -0.16), stroke: look.edge, width: 0.8, alpha: a });
  if (!long) for (const x of [-243, 243]) g.poly(slot(x, 31, 8), { fill: shade(look.ground, -0.16), stroke: look.edge, width: 0.8, alpha: a });
  g.type(String(j + 1), [334, -236], 34, { fill: look.black, alpha: a, anchor: "middle", base: "middle" });
  if (key) g.circle([334, -237], 27, { stroke: look.black, thick: 2, alpha: a });
}
function pegs(g, look) {
  const b = look.brass, up = g.linear([0, PEG[1] - 8], [0, PEG[1] + 8], [[0, shade(b, 0.5)], [0.5, b], [1, shade(b, -0.3)]]);
  g.circle([PEG[0] + 1.5, PEG[1] + 3], 8, { fill: look.shadow, alpha: 0.5 }).circle(PEG, 7, { fill: up, stroke: look.edge, width: 0.9 });
  for (const x of [-243, 243]) g.rect(x - 13, PEG[1] - 1, 29, 7, { fill: look.shadow, alpha: 0.5 }).rect(x - 14, PEG[1] - 3.4, 28, 6.8, { fill: up, stroke: look.edge, width: 0.9, r: 1.5 });
}

// ---- 35 mm film: 19 mm from one picture to the next, four holes beside each. Every column is a quarter of a second.
export const PITCH = 190, COL = (r) => 1700 + r * 400, FK = 213 / W;
function strip(g, look, r, slide, amp) {
  const x = COL(r), y0 = -PITCH * 6.5 - slide, n = 13, w = 175, holes = [];
  const y1 = y0 + n * PITCH; if (y1 < g.env.view[1]) return;
  for (let i = 0; i < n * 4; i++) { const y = y0 + (i + 0.5) * (PITCH / 4); if (y < g.env.view[1] - 30 || y > g.env.view[3] + 30) continue; for (const q of [-1, 1]) { const c = x + q * 144, a = 14, b = 10; holes.push([[c - a, y - b + 4], [c - a + 4, y - b], [c + a - 4, y - b], [c + a, y - b + 4], [c + a, y + b - 4], [c + a - 4, y + b], [c - a + 4, y + b], [c - a, y + b - 4]].reverse()); } }
  const base = [[x - w, y0], [x + w, y0], [x + w, y1], [x - w, y1]], down = (d) => [base, ...holes].map((l) => l.map(([a, b]) => [a + d, b + d * 1.6]));
  g.poly(down(8), { fill: look.shadow, alpha: 0.3, rule: "evenodd" });
  g.poly([base, ...holes], { fill: g.linear([x - w, 0], [x + w, 0], [[0, shade(look.black, 0.16)], [0.12, look.black], [0.85, look.black], [1, shade(look.black, -0.3)]]), stroke: look.edge, width: 1, rule: "evenodd" });
  for (let q = -4; q < 9; q++) { // the pictures above and below this quarter of a second
    const y = (q - 2.5) * PITCH - slide; if ((q >= 0 && q < 6) || y < g.env.view[1] - 90 || y > g.env.view[3] + 90) continue;
    const m = (((r * 6 + q) % 24) + 24) % 24; g.with({ at: [x, y], scale: FK }, () => { paper(g, look, m, 1); drawing(g, look, m - (m % 2), amp); });
  }
}

/** The whole table. s: v (0 four a second, 1 twelve, 2 twenty-four), fan, row, film, onion, trail, amp */
export function table(g, s, env) {
  const { look } = env, tall = !!env.tall, step = hold(s.v), clock = env.t * 24, m = Math.floor(clock + 1e-6), held = s.onion > 0.5 ? 4 : (m - (m % step)) % 24, fresh = Math.exp(-3.2 * (clock - m + (m % step)) / step);
  if (s.film > 0.001) range(4, (r) => { const u = phase(s.film, 0.06 * r, 0.62 + 0.1 * r); if (u > 0) strip(g, look, r, (1 - u) * 2600, s.amp); });
  // the twelve drawings of one second
  const view = env.view;
  for (let i = 0; i < 12; i++) {
    const late = i % 3, add = phase(s.v, 0.12 * late + 0.04 * Math.floor(i / 3), 0.6 + 0.12 * late + 0.04 * Math.floor(i / 3)), there = late ? add : 1, on = phase(tall ? s.row - s.onion : s.row, 0.03 * i, 0.6 + 0.03 * i);
    let [x, y, k] = tall ? [-285 + Math.floor(i / 3) * 190, 396 + late * 144, 0.23] : [560 + late * 186, -214 + Math.floor(i / 3) * 143, 0.216];
    x += (1 - there) * (tall ? 900 : 1000) + (1 - on) * (tall ? 1100 : 1300);
    let rot = 0, cast = 1.4;
    const fan = phase(s.fan, 0.025 * i, 0.72 + 0.025 * i);
    if (fan > 0) { const a = rad((12 - i) * (tall ? 4.6 : 6)) * Math.min(1, fan * 1.0), fx = PEG[0] + 258 * Math.sin(a), fy = PEG[1] - 258 * Math.cos(a); x = lerp(x, fx, fan); y = lerp(y, fy, fan); k = lerp(k, 1, fan); rot = a; cast = lerp(1.4, 1, fan); }
    const pop = i === Math.floor(held / 2) && s.fan < 0.01 ? fresh * (1 - s.film) : 0, film = phase(s.film, 0.02 * i, 0.7 + 0.02 * i), r = Math.floor(i / 3);
    for (const twin of film > 0.001 ? [1, 0] : [0]) {
      const u = twin ? phase(s.film, 0.12 + 0.02 * i, 0.76 + 0.02 * i) : film, X = lerp(x, COL(r), u), Y = lerp(y, (late * 2 + twin - 2.5) * PITCH, u) - 90 * Math.sin(Math.PI * u) * (1 - twin * 0.4), K = lerp(k, FK, u) * (1 + 0.13 * pop), reach = K * 470;
      if (X - reach > view[2] || X + reach < view[0] || Y - reach > view[3] || Y + reach < view[1]) continue;
      g.with({ at: [X, Y], rot, scale: K }, () => { paper(g, look, i * 2, phase(s.film, 0.45, 0.95), cast + 2.4 * pop); drawing(g, look, i * 2, s.amp, { wet: fan > 0.5 ? 1 : 0 }); });
    }
  }
  if (view[0] > W / 2 + 60) return;
  // the sheet you are looking at, on its peg bar. Close up on a phone the sheet runs on below the words, and the bar with it
  const long = tall ? 280 * s.near : 0;
  g.with({ at: [0, long] }, () => g.rect(-296, 246, 600, 62, { fill: look.shadow, alpha: 0.26, r: 8 }).rect(-300, 236, 600, 60, { fill: g.linear([0, 280], [0, 296], [[0, shade(look.brass, 0.25)], [0.5, look.brass], [1, shade(look.brass, -0.3)]]), stroke: look.edge, width: 1.2, r: 6 }));
  for (const d of [2, 1]) g.rect(-W / 2 + d * 2.6, -H / 2 + d * 2.6, W, H + long, { fill: shade(look.paper, -0.08 * d), stroke: look.edge, width: 0.8 });
  paper(g, look, held, 0, 1, long); g.with({ at: [0, long] }, () => pegs(g, look));
  if (s.onion > 0.01) for (const d of [-2, 2]) ghost(g, look, 4 + d * s.onion, s.amp, clamp(s.onion * 3 - 1));
  drawing(g, look, held, s.amp, { dots: false });
  // where the dot was in every drawing of the swing
  if (s.trail > 0.004) for (let j = 0; j <= 12; j++) {
    const first = j % 6 === 0, u = first ? 1 : j % 2 === 0 ? phase(s.v, 0.02 * j, 0.8 + 0.015 * j) : phase(s.v, 1 + 0.02 * j, 1.75 + 0.02 * j), from = first ? j : j % 2 === 0 ? Math.floor(j / 6) * 6 : j - 1; if (u < 0.002) continue;
    const at = lerp(from, j, u) * phase(s.trail, 0, 0.95), p = dotAt(at, s.amp), a = clamp(u * 3) * clamp(s.trail * 2.5);
    g.line([BEAK, p], { stroke: look.black, thick: 0.9, alpha: 0.32 * a }).circle(p, R, { fill: look.red, alpha: 0.42 * a, blend: "multiply" }).circle(p, R, { stroke: shade(look.red, -0.45), width: 1, alpha: 0.85 * a });
  }
  const dy = bob(held, s.amp), p = dotAt(held, s.amp, dy); g.line([[BEAK[0] - 3, BEAK[1] + dy], p], { stroke: look.black, thick: 2 }); dot(g, look, p, R, { wet: 1 });
}
