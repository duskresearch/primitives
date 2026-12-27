// The front corner of a car, cut off and driven along a slab of road at 22 km/h, shown four times slower. A quarter of a car (290 kg), its spring, its damper,
// a wheel (36 kg) and a springy tire are worked out in time, for six settings of the damper and for a locked spring. A pen on the car draws what the car does.
import { space } from "../../engine/solid.mjs";
import { clamp, lerp, mod, range, rad, smooth, smoother, through } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { bar, CAR, hill, KIND, loft, near, rise, slab, spot, strut, turned, wheel, wheelShadow } from "./parts.mjs";

const HALF = CAR.half, SPEED = 6, GAP = 10.2, LAP = GAP / SPEED, SLOW = 4, TALL = 0.8, STEPS = 1700, KEEP = 5; // meters and seconds. A bump comes by every 10.2 m
const LIFT = range(301, (i) => (TALL * rise(-600 + i * 4)) / 1000), road = (d) => { const k = (d * 1000 + 600) / 4; if (k <= 0 || k >= 300) return 0; const i = Math.floor(k); return lerp(LIFT[i], LIFT[i + 1], k - i); };
/** One lap from bump to bump, once the motion repeats itself: how high the wheel and the car are, in millimeters. The car starts 1.5 m before the bump. */
function drive({ damper = 0, locked = false }) {
  const m = 290, u = 36, spring = 19000, tire = 190000, soft = locked ? 5200 : 420, dt = LAP / STEPS, load = (m + u) * 9.81; let zb = 0, vb = 0, zw = 0, vw = 0, out = [];
  for (let lap = 0; lap < 34; lap++) { out = []; for (let i = 0; i < STEPS; i++) {
    if (i % KEEP === 0) out.push([zw * 1000, zb * 1000, vw - vb]);
    const d = 1.5 - SPEED * i * dt, r = road(d), push = Math.max(0, load + tire * (r - zw) + soft * ((road(d - SPEED * dt) - r) / dt - vw));
    if (locked) { vw += (push / (m + u) - 9.81) * dt; zw += vw * dt; zb = zw; vb = vw; } else { const f = spring * (zw - zb) + damper * (vw - vb); vb += (f / m) * dt; zb += vb * dt; vw += ((push - load - f) / u) * dt; zw += vw * dt; }
  } } return out;
}
const OIL = [230, 600, 1100, 1700, 3400, 8000], LAPS = OIL.map((damper) => drive({ damper })), FIXED = drive({ locked: true }), COUNT = FIXED.length, JUMP = (FIXED.reduce((b, q, i) => (q[0] > FIXED[b][0] ? i : b), 0) / FIXED.length) * LAP; // JUMP: when the locked car is highest
/** Height of the wheel and of the car t seconds into the drive. knob: 0 to 5, lock: 0 to 1. */
function stateAt(t, knob, lock) {
  const q = (mod(t, LAP) / LAP) * COUNT, i = Math.floor(q) % COUNT, j = (i + 1) % COUNT, f = q - Math.floor(q), k = clamp(Math.floor(knob), 0, OIL.length - 2), at = (l, n) => lerp(l[i][n], l[j][n], f);
  return [0, 1, 2].map((n) => lerp(lerp(at(LAPS[k], n), at(LAPS[k + 1], n), knob - k), at(FIXED, n), lock));
}
const now = (s, env) => env.t / SLOW + s.go, view = (g, s) => { const o = { yaw: s.yaw, pitch: s.pitch }, e = space(g, o).p([s.fx, s.fy, s.fz]); return space(g, { ...o, at: [-e[0], -e[1]] }); };

// ---- the pieces of the car. Everything on it rides at height zb
const DECK = 850, CUT = -560, FRONT = [-36, 520, 815], TIP = -760, PAPER = 500, KNOB = [-36, 520]; // PAPER: millimeters of paper for each second of the drive
const FENDER = (() => { const top = through([[640, 300], [668, 470], [640, 640], [470, 742], [-60, 806], [CUT, 848]], 8), a = range(21, (i) => { const q = Math.PI - (i / 20) * Math.PI; return [380 * Math.cos(q), 310 + 380 * Math.sin(q)]; }); return [[CUT, 240], [-374, 240], ...a, [640, 300], ...top.slice(1)]; })();
function body(w, look, zb) {
  const g = w.g, up = (q) => [q[0], q[1], q[2] + zb], cream = look.cream, L = near(w, [0, 800, 0]);
  slab(w, { at: [0, 806, zb], u: [1, 0, 0], v: [0, 0, 1], shape: FENDER, h: 22, color: cream, layer: L });
  w.paint([0, 806, 0], () => g.line([FENDER.slice(2, 23).map(([x, z]) => w.p([x * 1.05, 783, 310 + (z - 310) * 1.05 + zb])), [[-430, 842], [-430, 250]].map(([x, z]) => w.p([x, 783, z + zb]))], { stroke: look.edge, width: 0.9, alpha: 0.55 }), { layer: L + 0.1 });
  turned(w, { at: [628, 812, 560 + zb], axis: [1, 0, 0], profile: [[0, -30], [62, -30], [80, 0], [80, 24], [68, 34], [0, 40]], colors: [look.steel, look.steel, look.steel, look.steel, shade(look.cream, 0.4)], color: look.steel, gloss: 0.6, layer: L - 1 });
  // the top of the car, from the fender to where the leg is bolted on
  const deck = [[CUT, 430], [180, 430], [210, 460], [210, 806], [CUT, 806]]; slab(w, { at: [0, 0, DECK + zb], u: [1, 0, 0], v: [0, 1, 0], shape: deck, h: 34, color: cream, layer: near(w, [0, 440, 0]) });
  const face = [[CUT, 430, DECK], [180, 430, DECK], [180, 430, DECK + 34], [CUT, 430, DECK + 34]].map((q) => w.p(up(q))); w.paint([0, 430, 0], () => g.hatch(face, { gap: 9, slope: 1, stroke: look.edge, width: 0.8, alpha: 0.45 }), { layer: near(w, [0, 440, 0]) + 0.1 });
}
/** The knob on top of the leg, with the marks around it. Its red line shows where it is set. */
const knobAngle = (k) => rad(-125 + 50 * k);
function dial(w, look, zb, knob, big) {
  const z = DECK + 34 + zb, L = near(w, [0, 430, 0]) + 2, a = knobAngle(knob), r = 60; if (!big) return;
  w.decal([KNOB[0], KNOB[1], z], [1, 0, 0], [0, -1, 0], (g) => { g.line(range(6, (k) => { const q = knobAngle(k) - Math.PI / 2; return [[Math.cos(q) * 70, Math.sin(q) * 70], [Math.cos(q) * 84, Math.sin(q) * 84]]; }), { stroke: look.edge, width: 1.6 }); }, { layer: L });
  turned(w, { at: [KNOB[0], KNOB[1], z], axis: [0, 0, 1], profile: [[0, 0], [r, 0], [r, 34], [r - 6, 40], [0, 40]], color: look.enamel, gloss: 0.4, layer: L + 0.1, ticks: [{ n: 36, turn: a, bands: [1], alpha: 0.6 }] });
  w.decal([KNOB[0], KNOB[1], z + 40], [1, 0, 0], [0, -1, 0], (g) => g.with({ rot: a }, () => g.line([[0, -8], [0, -52]], { stroke: look.mark, thick: 10, cap: "butt" })), { layer: L + 0.2 });
}
/** Coffee, standing on the car. */
function cup(w, look, zb) { const at = [-330, 600, DECK + 34 + zb], L = near(w, [0, 430, 0]) + 1, Z = [0, 0, 1];
  turned(w, { at, axis: Z, profile: [[0, 0], [34, 0], [70, 10], [74, 14], [0, 14]], color: look.enamel, gloss: 0.4, layer: L }); turned(w, { at: [at[0], at[1], at[2] + 14], axis: Z, profile: [[0, 0], [28, 0], [40, 26], [46, 78], [42, 78], [38, 66]], color: look.enamel, gloss: 0.4, layer: L + 0.1 });
  turned(w, { at: [at[0], at[1], at[2] + 82], axis: Z, profile: [[41, -1], [0, 0]], color: shade(look.tan, -0.45), layer: L + 0.2 }); const h = range(13, (i) => { const q = -1.45 + (i / 12) * 2.9; return w.p([at[0] + 40 + 26 * Math.cos(q), at[1], at[2] + 52 + 22 * Math.sin(q)]); }); w.paint(at, () => w.g.line(h, { stroke: look.edge, thick: 11 }).line(h, { stroke: look.enamel, thick: 8.5 }), { layer: L + 0.05 }); }
/** The road, a slab cut out along the wheel's way. The bumps are paint and tar on top of it. */
function slabOfRoad(w, look, t, x1) {
  const x0 = -430, gap = GAP * 1000, c = 1500 - mod(t, LAP) * SPEED * 1000, tops = range(5, (k) => c + (k - 2) * gap), h = (x) => TALL * tops.reduce((v, q) => v + hill(x - q), 0), n = Math.ceil((x1 - x0) / 25), xs = range(n + 1, (i) => lerp(x1, x0, i / n)), line = (y) => [...xs.map((x) => [x, y, h(x)]), [x0, y, -84], [x1, y, -84]], y0 = HALF - 190, y1 = HALF + 760, gray = shade(look.rule, 0.06);
  loft(w, { a: line(y1), b: line(y0), color: gray, layer: -2e5, lines: false, edge: null, paintOf: (i) => (i < n ? (h((xs[i] + xs[i + 1]) / 2) > 0.4 ? look.tan : gray) : i === n ? shade(gray, -0.12) : gray), capPaint: undefined });
  const f = line(y0).map(w.p), b = xs.map((x) => w.p([x, y1, h(x)])), g = w.g; w.paint([0, y0, 0], () => { g.hatch(f, { gap: 11, slope: 1, stroke: look.edge, width: 0.8, alpha: 0.3 }); g.line([f.slice(0, n + 1), [f[n], f[n + 1], f[n + 2]]], { stroke: look.edge, width: 1.5 }).line([b, [w.p([x0, y1, h(x0)]), f[n]]], { stroke: look.edge, width: 1 }); }, { layer: -1.9e5 });
}
/** Two pens would be too many: one, on the car, and a strip of paper that runs past it. The lower line is the way of the wheel. */
function paper(w, look, s, t, x0, tall) {
  const { g } = w, y = 430, off = -3600 * (1 - smoother(s.paper)), lo = tall ? 560 : 640, hi = tall ? 1230 : 1130, B = hi - lo + 22, right = -640 + off, P = (x, z) => w.p([x, y, z]), left = Math.min(x0 - 60, right - 40), L = near(w, [0, y, 0]) + 3, run = mod(t * PAPER, 100);
  if (right < x0 - 80) return; const zb = stateAt(t, s.knob, s.lock)[1], back = (n, knob = s.knob) => range(Math.min(420, Math.ceil((TIP + off - left) / 6)), (i) => { const x = TIP + off - i * 6, v = stateAt(t - (i * 6) / PAPER, knob, s.lock)[n]; return P(x, (n ? 884 : 700) + v); });
  w.paint([0, y, 0], () => { g.poly([P(left, lo), P(right, lo), P(right, hi), P(left, hi)].map(([a, b]) => [a + 8, b + 12]), { fill: look.shadow, alpha: 0.22 }).poly([P(left, lo), P(right, lo), P(right, hi), P(left, hi)], { fill: look.cream, stroke: look.edge, width: 1.2 });
    g.line(range(Math.ceil((right - left) / 100), (i) => { const x = right - run - i * 100; return [P(x, lo + 1), P(x, hi - 1)]; }), { stroke: look.rule, width: 0.8, alpha: 0.7 }).line([700, 884].map((z) => [P(left, z), P(right, z)]), { stroke: look.rule, width: 1.1 });
    if (s.alone > 0.02) { g.line(back(1, 0), { stroke: mix(look.enamel, look.cream, 0.62), thick: 7, join: "round" }); g.label("spring alone", P(TIP + off - 16, 992), { size: 17, italic: true, anchor: "end", color: mix(look.enamel, look.ink, 0.25) }); }
    g.line(back(0), { stroke: look.edge, thick: 9, join: "round" }).line(back(0), { stroke: look.tan, thick: 6, join: "round" }).line(back(1), { stroke: look.edge, thick: 12, join: "round" }).line(back(1), { stroke: look.enamel, thick: 9, join: "round" }); }, { layer: L });
  turned(w, { at: [right + 6, y, lo - 26], axis: [0, 0, 1], profile: [[0, 0], [12, 0], [12, 22], [26, 22], [26, 30], [20, 30], [20, B], [26, B], [26, B + 8], [12, B + 8], [12, B + 30], [0, B + 30]], color: look.brass, gloss: 0.5, layer: L + 0.1 });
  const tip = P(TIP + off, 884 + zb), root = w.p([CUT + 20 + off * 0.2, y, 872 + zb]); w.paint([0, y, 0], () => g.line([root, tip], { stroke: look.edge, thick: 17, cap: "round" }).line([root, tip], { stroke: look.steel, thick: 13, cap: "round" }).circle(tip, 12, { fill: look.enamel, stroke: look.edge, width: 1.1 }), { layer: L + 0.3 });
}
/** The leg, cut open. Drawn along the line from its foot to its top: x across, y up the leg from the foot. open: 0 to 1. */
function section(g, w, look, base, top, open, vel) {
  const a = w.p(base), b = w.p(top), l = Math.hypot(b[0] - a[0], b[1] - a[1]), W = 80 * open; if (open < 0.01) return;
  const oil = look.brass, seat = 150, piston = l - 352, r = 40, wall = 7, blue = look.enamel; // drawn a little wider than the closed leg, so the holes can be seen
  g.with({ at: a, rot: Math.atan2(b[1] - a[1], b[0] - a[0]) + Math.PI / 2 }, () => g.with({ clip: [[-W, 0], [W, 0], [W, -l - 60], [-W, -l - 60]] }, () => {
    const Y = (k) => -k, box = (x, k0, k1, wide, o) => g.rect(x, Y(k1), wide, k1 - k0, o);
    g.rect(-90, Y(l + 70), 180, l + 80, { fill: look.ground }); // the closed leg goes, the cut one takes its place
    // the back of the spring, behind the tube
    const n = 6.5, zAt = (q) => seat + 8 + clamp((q - 0.4) / (n - 0.8)) * (l - 24 - seat), wire = (q) => [58 * Math.cos(q * Math.PI * 2), Y(zAt(q))];
    for (let i = 0; i < 6; i++) { const p = range(13, (j) => wire(i + 0.5 * (j / 12))); g.line(p, { stroke: look.edge, thick: 14.4, cap: "round" }).line(p, { stroke: shade(oil, -0.32), thick: 12.5, cap: "round" }); }
    box(-r, 0, 250, 2 * r, { fill: blue, stroke: look.edge, width: 1.4 }); g.hatch([[-r, 0], [r, 0], [r, -250], [-r, -250]], { gap: 5, slope: 1, stroke: shade(blue, 0.55), width: 1, alpha: 0.8 });
    const deep = mix(look.cream, look.hot, 0.62); box(-r + wall, 14, 232, 2 * (r - wall), { fill: g.linear([-r, 0], [r, 0], [[0, shade(deep, -0.12)], [0.35, shade(deep, 0.35)], [1, shade(deep, -0.2)]]), stroke: look.edge, width: 1.1 });
    // the oil on the side that is being squeezed is the darker one
    { const press = clamp(Math.abs(vel) * 1.2), k0 = vel > 0 ? 14.6 : piston + 24, k1 = vel > 0 ? piston : 231.4; box(-r + wall + 0.6, k0, k1 - k0, 0, {}); g.rect(-r + wall + 0.6, Y(k1), 2 * (r - wall) - 1.2, k1 - k0, { fill: mix(look.hot, look.tan, 0.45), alpha: 0.42 * press }); }
    // oil: bubbles that the piston pushes about, and the jets through its two holes
    for (let i = 0; i < 34; i++) { const x = (((i * 37) % 60) - 30), k = 20 + ((i * 53) % 205); if (Math.abs(k - piston - 10) > 18) g.circle([x, Y(k)], 1 + (i % 3) * 0.5, { stroke: shade(deep, -0.42), width: 0.9, alpha: 0.7 }); }
    box(-9, piston, l + 6, 18, { fill: g.linear([-9, 0], [9, 0], [[0, shade(look.steel, -0.1)], [0.3, shade(look.steel, 0.6)], [1, shade(look.steel, -0.35)]]), stroke: look.edge, width: 1.2 });
    box(-r + wall + 0.8, piston, piston + 24, 2 * (r - wall) - 1.6, { fill: look.steel, stroke: look.edge, width: 1.4 }); g.hatch([[-r + wall + 1, Y(piston)], [r - wall - 1, Y(piston)], [r - wall - 1, Y(piston + 24)], [-r + wall + 1, Y(piston + 24)]], { gap: 4, slope: -1, stroke: look.edge, width: 0.8, alpha: 0.5 });
    const force = clamp(Math.abs(vel) * 1.25), up = vel > 0 ? 1 : -1; for (const x of [-19, 19]) { box(x - 3.4, piston - 0.6, piston + 24.6, 6.8, { fill: shade(deep, 0.25), stroke: look.edge, width: 1.1 }); if (force < 0.03) continue;
      // a jet: narrow in the hole, wider as it slows down, and with streaks that show which way the oil runs
      const from = up > 0 ? piston + 1 : piston + 23, len = 24 + 26 + 44 * force, half = (u) => 2.5 + 6.4 * clamp((u - 0.3) / 0.7) ** 1.5, side = (e) => range(15, (i) => { const u = i / 14; return [x + e * half(u), Y(from + up * u * len)]; }), pale = mix(look.cream, deep, 0.12), tip = from + up * len;
      g.poly([...side(-1), ...side(1).reverse()], { fill: g.linear([x, Y(from)], [x, Y(tip)], [[0, alpha(pale, 1)], [0.55, alpha(pale, 0.85)], [1, alpha(pale, 0.12)]]), alpha: force });
      for (const [e, lag] of [[-0.62, 0], [0, 9], [0.62, 4]]) for (let i = -1; i < 7; i++) { const q0 = i * 18 + lag + mod(-up * l * 2.6, 18), u0 = clamp(q0 / len), u1 = clamp((q0 + 9) / len); if (u1 - u0 > 0.02) g.line([u0, (u0 + u1) / 2, u1].map((u) => [x + e * half(u), Y(from + up * u * len)]), { stroke: shade(deep, -0.34), thick: 0.9, alpha: 0.8 * force * (1 - u1), cap: "round" }); } }
    box(-r, 232, 250, r - 9, { fill: blue, stroke: look.edge, width: 1.2 }); box(9, 232, 250, r - 9, { fill: blue, stroke: look.edge, width: 1.2 }); box(-13, 236, 246, 4.2, { fill: look.rubber, stroke: look.edge, width: 0.8 }); box(8.8, 236, 246, 4.2, { fill: look.rubber, stroke: look.edge, width: 0.8 });
    // the seat, and the spring where the cut goes through its wire
    for (const e of [-1, 1]) g.rect(e < 0 ? -70 : r, Y(seat), 70 - r, 12, { fill: blue, stroke: look.edge, width: 1.2 });
    for (let i = 0; i < 13; i++) { const [x, y] = wire(i / 2); g.circle([x, y], 6.4, { fill: g.radial([x, y], 7, [[0, shade(oil, 0.5)], [1, oil]], [x - 2, y - 2]), stroke: look.edge, width: 1.2 }); g.hatch(range(16, (j) => [x + 6 * Math.cos((j / 16) * 6.283), y + 6 * Math.sin((j / 16) * 6.283)]), { gap: 2.6, slope: 1, stroke: look.edge, width: 0.7, alpha: 0.55 }); }
    g.rect(-70, Y(l + 30), 140, 36, { fill: blue, stroke: look.edge, width: 1.4 });
  }));
}

const at = (shape) => (W, px = 0.5, py = 0.5) => [-px * W, (-py * W) / shape, W, W / shape], see = at(1.6), hold = at(0.74), FREE = { room: [0, 0, 1, 1], tallRoom: [0, 0.05, 1, 0.8] };
const WIDE = { yaw: -16, pitch: 9, fx: -300, fz: 560 };
export default {
  live: true, still: 1,
  ask: "What keeps a car steady when its wheels hit a bump?",
  opening: { yaw: -30, pitch: 13, fx: 0, fy: 690, fz: 470, go: 0.012, knob: 3, lock: 0, paper: 0, out: 0, open: 0, dial: 0, alone: 0 },
  frame: see(1600, 0.63, 0.5), tall: hold(1250, 0.5, 0.5),
  title: { ...FREE, at: "bl", frame: see(1800, 0.71, 0.55), tall: hold(1130, 0.47, 0.53) },
  beats: [
    { ...FREE, at: "l", say: "First lock the spring with two steel bars. Now the wheel is fixed to the car, and every bump throws the whole car into the air.", set: { lock: 1, yaw: -24, pitch: 11, go: JUMP - 0.25 }, frame: see(1900, 0.64, 0.56), tall: hold(1200, 0.47, 0.58) },
    { ...FREE, at: "l", say: "Take the bars away. The wheel shoots up and the spring squeezes. By the time it has begun to lift the heavy car, the bump is gone.", set: { knob: 0, yaw: -34, pitch: 12, go: 0.012 + LAP, fx: -20, fy: 540, fz: 610 }, frame: see(1130, 0.77, 0.5), tall: hold(520, 0.5, 0.5) },
    { ...FREE, at: "bl", say: "But a spring gives back what it takes. The brown line shows the wheel: a short bump and a few quick hops. The blue line is drawn by a pen on the car, which bobs up and down long after.", set: { ...WIDE, knob: 0, paper: 1, go: 1.15 + LAP }, frame: see(2560, 0.62, 0.43), tall: hold(1290, 0.69, 0.55) },
    { ...FREE, at: "r", say: "Inside the spring is the damper, a tube of oil. To move, its piston has to force the oil through two small holes. That is hard work, and it turns the bouncing into heat.", set: { yaw: 0, pitch: 0, knob: 2, out: 1, open: 1, go: 1.3 + LAP, fx: -1330, fy: 552, fz: 550 }, frame: see(560, 0.36, 0.5), tall: hold(300, 0.5, 0.5) },
    { ...FREE, at: "bl", size: "l", say: "With the damper, the car rises once and is still.", set: { ...WIDE, knob: 3, paper: 1, alone: 1, go: 1.15 + LAP * 2 }, frame: see(2560, 0.62, 0.43), tall: hold(1290, 0.69, 0.55) },
    { ...FREE, at: "l", say: "The spring also pushes the light wheel back down behind the bump, so the tire stays on the road. The part of the car above it is eight times as heavy. Before it can follow, the bump is over.", set: { yaw: -22, pitch: 7, go: 0.105 + LAP * 3, fz: 130 }, frame: see(980, 0.7, 0.52), tall: hold(560, 0.5, 0.5) },
  ],
  play: { ...FREE, at: "bl", say: "The knob opens and closes the holes in the damper. Too open and the car bobs. Too tight and it feels every bump. Find the setting that keeps the blue line flattest.", set: { ...WIDE, pitch: 17, fz: 600, knob: 1, paper: 1, dial: 1, go: 1.1 + LAP * 3 }, frame: see(2400, 0.6, 0.45), tall: hold(1290, 0.69, 0.55) },
  handles: [{ key: "knob", min: 0, max: 5, step: 1, glide: true, label: "How tight the damper is", value: (s) => { const l = LAPS[Math.round(clamp(s.knob, 0, 5))].map((q) => q[1]), top = Math.max(...l), low = Math.min(...l); return `Setting ${Math.round(s.knob) + 1} of 6, from open to tight. The car moves ${Math.round(top - low)} millimeters up and down at every bump`; }, from: 7, at: (s, env) => { const [, zb] = stateAt(now(s, env), s.knob, s.lock), a = knobAngle(s.knob); return view({ look: { ink: "#000", edge: "#000" } }, s).p([KNOB[0] + 52 * Math.sin(a), KNOB[1] + 52 * Math.cos(a), DECK + 74 + zb]); } }],
  draw(g, s, env) {
    const { look } = env, w = view(g, s), t = now(s, env), [X0, , X1, Y1] = env.view, [zw, zb] = stateAt(t, s.knob, s.lock), hub = [0, HALF, KIND.car.R - KIND.car.sink + zw], turn = ((t % (LAP * 40)) * SPEED * 1000) / KIND.car.roll, out = smoother(s.out), pump = 34 * Math.sin((env.t + 0.5) * 1.6), far = X1 / Math.cos(rad(s.yaw)) + s.fx + 700;
    const close = s.out > 0.96, c = 1500 - mod(t, LAP) * SPEED * 1000, under = TALL * Math.max(hill(c), hill(c + GAP * 1000));
    if (!close) {
      if (w.p([0, HALF - 190, 0])[1] < Y1 + 120) { slabOfRoad(w, look, t, Math.min(far, 4000)); wheelShadow(w, look, { at: hub, strength: 0.34, ground: 0, layer: -1.8e5 }); }
      wheel(w, look, { at: hub, turn, ground: under > 1 ? undefined : zw > KIND.car.sink ? undefined : 0 }); body(w, look, zb); cup(w, look, zb);
    }
    // ---- what holds the wheel: a lower arm, the part the wheel turns on, and the leg with the spring and the damper
    const from = (x, y, z) => [hub[0] + x, hub[1] - y, hub[2] + z], ball = from(0, 92, -96), foot = from(-8, 106, 50), up = [FRONT[0], FRONT[1], FRONT[2] + zb], S = near(w, foot) + 40;
    if (!close) { for (const x of [-150, 90]) { const q = [x, 290, 232 + zb]; bar(w, { from: ball, to: q, r: 14, color: look.enamel, layer: S - 6 }); bar(w, { from: [x - 24, 290, q[2]], to: [x + 24, 290, q[2]], r: 20, color: look.steel, layer: S - 5 }); } w.sphere({ at: ball, r: 19, color: look.steel, layer: S - 4 }); bar(w, { from: ball, to: from(0, 66, 0), r: 17, color: look.steel, layer: S - 3 }); bar(w, { from: from(0, 66, 0), to: [foot[0], foot[1], foot[2] + 34], r: 21, color: look.steel, layer: S - 2 }); }
    const go = (p, d) => [p[0] - 1300 * out, p[1] - 260 * Math.sin(Math.PI * out), p[2] + d * out], base = go(foot, -zw + pump), top = go(up, -zb); strut(w, look, { base, top, layer: S });
    if (s.lock > 0.01) for (const e of [-1, 1]) { const x = e * (86 + 1100 * (1 - smoother(s.lock))), P = (k) => [lerp(base[0], top[0], k) + x, lerp(base[1], top[1], k) - 6, lerp(base[2], top[2], k)]; bar(w, { from: P(0.24), to: P(1.05), r: 11, color: look.steel, layer: S + 3 }); for (const k of [0.28, 1.0]) { const p = P(k); bar(w, { from: [p[0] - e * 40, p[1], p[2]], to: [p[0] + e * 18, p[1], p[2]], r: 13, color: look.steel, layer: S + 3.1 }); bar(w, { from: [p[0] + e * 11, p[1], p[2]], to: [p[0] + e * 22, p[1], p[2]], r: 18, color: look.brass, layer: S + 3.2 }); } }
    if (s.dial > 0.01) dial(w, look, zb + 260 * (1 - smoother(s.dial)), s.knob, true);
    if (s.paper > 0.01) paper(w, look, s, t, X0 / Math.cos(rad(s.yaw)) + s.fx - 100, env.tall);
    w.done();
    if (s.open > 0.6) section(g, w, look, base, top, smooth((s.open - 0.6) / 0.4), Math.cos((env.t + 0.5) * 1.6));
  },
  notes: {
    answer: "A spring and a damper sit between each wheel and the car. Together they are the suspension. The wheel is light, so a bump throws it up fast, and the spring squeezes. The heavy car hardly has time to move before the bump is over. The damper forces oil through small holes, which stops the spring from bouncing on and keeps the tire on the road.",
    meet: [
      ["In a parking lot", "Push down hard on the corner of a car and let go. If it keeps bobbing, the damper is worn out. If it comes up once and stops, that is a good sign, though a tired damper can still pass."],
      ["Mountain bikes", "The front fork holds the same pair, a spring and oil. A small knob on top or underneath sets how hard the oil has to work."],
      ["Tall buildings", "Taipei 101 has a 660-tonne steel ball hanging near its top. Oil dampers around it soak up the swaying in strong wind."],
      ["The wrong name", "Many people call the damper a shock absorber. The spring takes the shock. The damper takes the bounce."],
    ],
    number: ["8×", "How much heavier this corner of the car is than the wheel under it: 290 kilos against 36. The light wheel can jump out of the way of a bump. The car cannot."],
    wrong: ["Suspension is there for comfort.", "It also keeps the tires pressed to the road. Without it a car would lose its grip after many bumps."],
    about: { name: "Car suspension", wiki: "https://en.wikipedia.org/wiki/Car_suspension" }, see: ["mechanics/spring", "motion/inertia", "music/resonance", "wheels/contact-patch"],
  },
};
