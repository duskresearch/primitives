// One cylinder of a motorcycle engine, cut open and seen along its crank. Scrolling turns the crank. A red bead rides the crank around a track that goes around twice before it
// joins up, and paints it as it goes: one color for each stroke. Everything follows from one number, the angle of the crank.
import { TAU, along, clamp, hash, lerp, mod, phase, polar, rad, range, smooth } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { chain, chainPath, chainPins, pistonAt, seat, sprocket, valveLift } from "./parts.mjs";

// ---- Millimeters, crank at [0, 0], up is -y. The space above the piston shrinks to about a tenth, as in a real gasoline engine.
const THROW = 38, ROD = 150, B = 37, CROWN = 30, DECK = THROW + ROD + CROWN + 1.5, ROOF = 15, TILT = Math.atan(ROOF / B), LIFT = 8 / 6.5, STEM = 95, BASE = 15, CASE = 100;
const pinAt = (d) => pistonAt(rad(d), THROW, ROD), near720 = (d) => mod(d, 720), openAt = (d, which) => valveLift(near720(d) + 360, which) * LIFT; // d counts from the top, at the start of the suck stroke
const SIDE = { intake: -1, exhaust: 1 }, axisOf = (k) => [k * Math.sin(TILT), -Math.cos(TILT)], seatOf = (k) => [k * B * 0.55, -(DECK + ROOF * 0.45)], on = (p, u, r, q = 0) => [p[0] + u[0] * r - u[1] * q, p[1] + u[1] * r + u[0] * q];
const camOf = (k) => on(seatOf(k), axisOf(k), STEM + BASE);
/** The track: twice around, then it meets itself. It crosses once, at the bottom, where strokes change over. */
const TRACK = { R: 76, a: 13, wide: 11 }, track = (d) => polar(TRACK.R + TRACK.a * Math.cos(rad(d) / 2), rad(d) - Math.PI / 2);
const LINE = (a, b) => range(Math.max(2, Math.ceil(Math.abs(b - a) / 4)) + 1, (i, n = Math.max(2, Math.ceil(Math.abs(b - a) / 4))) => track(lerp(a, b, i / n)));
const colors = (look) => ({ suck: mix(look.enamel, look.cream, 0.62), squeeze: mix(look.enamel, look.cream, 0.16), bang: look.hot, blow: mix(look.rubber, look.tan, 0.28) });
const NAMES = ["suck", "squeeze", "bang", "blow"];
/** A cam's outline, worked out from the lift it has to give. */
const LOBE = Object.fromEntries(["intake", "exhaust"].map((which) => { const h = (p) => BASE + valveLift(mod((p * 360) / Math.PI, 720), which) * LIFT; return [which, range(96, (i) => { const p = (i / 96) * TAU, e = 0.01, d = (h(p + e) - h(p - e)) / (2 * e), H = h(p); return [H * Math.cos(p) - d * Math.sin(p), H * Math.sin(p) + d * Math.cos(p)]; })]; }));
const NOSE = { intake: rad(476 / 2), exhaust: rad(244 / 2) };
// passages through the head, from outside to the valve
const PORT = (k) => [[k * 236, -262], [k * 168, -276], [k * 112, -276], [k * 66, -276], [k * 38, -264], [k * 25, -243], seatOf(k)], half = (pts, r) => { const L = [], M = []; pts.forEach((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; L.push([p[0] + n[0] * r, p[1] + n[1] * r]); M.push([p[0] - n[0] * r, p[1] - n[1] * r]); }); return [...L, ...M.reverse()]; };
const bend = (k) => { const c = range(9, (i) => polar(26, -Math.PI / 2 - k * (-(i / 8)) * 1.35, [k * 66, -250])).map(([x, y]) => [x, y]); return c; };
const CHANNEL = (k) => half([[k * 113, -276], [k * 90, -276], ...bend(k).map(([x, y], i) => [k * lerp(76, 27, i / 8), lerp(-276, -238, (i / 8) ** 2)]), on(seatOf(k), axisOf(k), 1)], 11);
const DOTS = range(72, (i) => ({ i, n: (i + 0.5) / 72, u: 2 * hash(i, 2) - 1, v: hash(i, 3), fuel: hash(i, 4) < 0.2, off: 2 * hash(i, 5) - 1, out: hash(i, 6) }));

/** The gas: what color it is, and how hard it is burning. */
function gasAt(look, d) {
  const c = colors(look), fresh = mix(c.suck, look.cream, 0.45), burn = phase(d, 354, 392);
  const cold = d < 180 ? mix(c.blow, fresh, phase(d, 0, 40)) : mix(fresh, c.squeeze, phase(d, 180, 356));
  const color = d < 360 + 34 ? mix(cold, look.hot, burn) : mix(look.hot, c.blow, phase(d, 430, 590));
  return { color, burn: burn * (1 - phase(d, 400, 545)), spark: phase(d, 338, 351) * (1 - phase(d, 362, 384)) };
}
/** One whole engine with its crank d degrees into the cycle. */
function engine(g, look, total, t, o = {}) {
  const d = near720(total), a = rad(d), pin = [THROW * Math.sin(a), -THROW * Math.cos(a)], small = [0, -pinAt(d)], crown = -(pinAt(d) + CROWN), gas = gasAt(look, d), C = colors(look), edge = { stroke: look.edge, width: 1.2 };
  const cast = mix(look.enamel, look.cream, 0.3), dark = shade(look.enamel, -0.45), iron = (x0, x1, c = look.steel) => g.linear([x0, 0], [x1, 0], [[0, shade(c, -0.42)], [0.16, shade(c, 0.1)], [0.32, shade(c, 0.45)], [0.6, c], [1, shade(c, -0.5)]]);
  // ---- pipes outside: a trumpet that air comes in by, and the exhaust
  const down = (o0, o1 = o0) => [[112, -276 - o0], [136, -276 - o0], ...range(15, (i) => polar(40 + lerp(o0, o1, i / 14), -Math.PI / 2 + (i / 14) * (Math.PI / 2), [136, -236])), [176 + o1, 118]], mouth = range(13, (i) => [-112 - i * 5.5, 15 + 21 * (i / 12) ** 3]);
  g.poly([...mouth.map(([x, r]) => [x, -276 - r]), [-181, -312], [-181, -240], ...mouth.map(([x, r]) => [x, -276 + r]).reverse()], { fill: g.linear([0, -312], [0, -240], [[0, shade(look.brass, 0.2)], [0.3, shade(look.brass, 0.4)], [0.7, look.brass], [1, shade(look.brass, -0.4)]]), ...edge }).line([[-176, -311], [-176, -241]], { stroke: shade(look.brass, -0.4), width: 1 });
  g.line(down(0), { stroke: look.edge, thick: 33, join: "round", cap: "butt" }).line(down(0), { stroke: shade(look.steel, -0.18), thick: 30.6, join: "round", cap: "butt" }).line(down(7, -7), { stroke: shade(look.steel, 0.3), thick: 5, join: "round", cap: "butt" }).line(down(-10.5, 10.5), { stroke: shade(look.steel, -0.45), thick: 7, join: "round", cap: "butt" }).line([[159.5, 118], [192.5, 118]], { stroke: look.edge, width: 1.4 });
  g.rect(112, -298, 9, 44, { r: 2, fill: shade(look.steel, -0.05), ...edge }).rect(-121, -298, 9, 44, { r: 2, fill: shade(look.steel, -0.05), ...edge });
  // ---- the casting, cut. Everything is outlined first and filled after, so the parts read as one piece.
  const fins = range(12, (i) => -206 + i * 9.6), body = [[[-46, -DECK], [46, -DECK], [46, -78], [-46, -78]], [[-112, -302], [112, -302], [112, -250], [92, -DECK], [-92, -DECK], [-112, -250]], [[-112, -300], [112, -300], [112, -368], [96, -386], [-96, -386], [-112, -368]], range(160, (i) => polar(CASE + 14, (i / 160) * TAU)), [[-70, 84], [70, 84], [82, 122], [-82, 122]]];
  for (const y of fins) g.rect(-94, y, 188, 5, { r: 2.4, fill: g.linear([0, y], [0, y + 5], [[0, shade(cast, 0.3)], [1, shade(cast, -0.3)]]), ...edge });
  for (const p of body) g.poly(p, { stroke: look.edge, width: 3 }); for (const p of body) g.poly(p, { fill: cast }); for (const p of body) g.hatch(p, { gap: 6.5, stroke: shade(cast, -0.2), width: 0.7 });
  g.line([[[-92, -DECK], [92, -DECK]], [[-112, -301], [112, -301]]], { stroke: look.edge, width: 1.3 });
  // hollows: cam box, passages, crankcase, cylinder
  g.poly([[-102, -309], [102, -309], [102, -364], [90, -377], [-90, -377], [-102, -364]], { fill: g.linear([0, -377], [0, -309], [[0, shade(dark, -0.3)], [1, dark]]), ...edge });
  const inTint = mix(mix(dark, C.suck, 0.45), look.cream, 0.1), outTint = mix(dark, C.blow, 0.5);
  for (const k of [-1, 1]) g.poly(CHANNEL(k), { fill: k < 0 ? inTint : outTint, ...edge });
  g.circle([0, 0], CASE, { fill: g.radial([0, 0], CASE, [[0, dark], [0.8, dark], [1, shade(dark, -0.35)]]), ...edge }); const oil = Math.acos(88 / CASE); g.poly(range(17, (i) => polar(CASE - 0.6, Math.PI / 2 - oil + (i / 16) * 2 * oil)), { fill: shade(look.brass, -0.35) });
  const bore = [[-B, -93], [-B, -DECK], [0, -DECK - ROOF], [B, -DECK], [B, -93]]; g.poly(bore, { fill: iron(-B, B, shade(look.steel, -0.2)) }).line([bore[4], bore[3], bore[2], bore[1], bore[0]], edge);
  for (const k of [-1, 1]) g.rect(k < 0 ? -B - 5 : B, -DECK, 5, DECK - 93, { fill: shade(look.steel, -0.25), ...edge });
  // ---- the track around the crank
  if (o.track !== 0) {
    const w = TRACK.wide, far = o.full || total > 720 || total < -360 ? 720 : clamp(total, 0, 720); g.line(LINE(0, 720), { stroke: shade(dark, -0.45), thick: w + 2.4, cap: "round" }).line(LINE(0, 720), { stroke: shade(dark, 0.14), thick: w, cap: "round" });
    [[0, 180], [540, 720], [180, 360], [360, 540]].forEach(([x, y]) => { const k = x / 180, e = Math.min(far, y); if (e - x < 0.5) return; g.line(LINE(x, e), { stroke: look.edge, thick: w + 1.6, cap: "butt" }).line(LINE(x, e), { stroke: C[NAMES[k]], thick: w, cap: "butt" });
      const word = NAMES[k].toUpperCase(), size = 7.6, r = TRACK.R + TRACK.a * Math.cos(rad(x + 90) / 2), step = [...word].map((c) => g.measure(c, size, { weight: 700 }) + 1.5), sum = step.reduce((p, q) => p + q, 0); let run = -sum / 2; [...word].forEach((c, i) => { const h = x + 90 + ((run + step[i] / 2) / r) * (180 / Math.PI); run += step[i]; g.type(c, track(h), size, { weight: 700, rot: rad(h), base: "middle", fill: k === 1 || k === 3 ? look.cream : look.ink, alpha: phase(far, h, h + 9) }); }); });
  }
  // ---- gas
  const room = [[-B, crown], [-B, -DECK], [0, -DECK - ROOF], [B, -DECK], [B, crown]];
  g.with({ clip: room }, () => {
    g.poly(room, { fill: gas.color, alpha: 0.92 });
    if (gas.burn > 0.01) { const r = lerp(14, 130, phase(d, 354, 440)); g.circle([0, -DECK - ROOF + 4], r, { fill: g.radial([0, -DECK - ROOF + 4], r, [[0, look.cream], [0.14, mix(look.cream, look.hot, 0.4)], [0.36, look.hot], [0.75, shade(look.hot, -0.16)], [1, shade(look.hot, -0.3)]]), alpha: gas.burn }); }
  });
  const inside = (p) => [p.u * 33.5, lerp(crown - 2, -DECK - ROOF * (1 - Math.abs(p.u)) * 0.9 + 1, p.v)], hot = gas.burn, line = PORT(-1), exit = PORT(1).reverse(), drop = [[118, -276], [140, -276], [158, -270], [170, -254], [174, -232], [176, -60]];
  const gone = [...exit.slice(0, 5), ...drop];
  for (const p of DOTS) {
    const j = 1.1 + 3.2 * hot, at = inside(p), x = at[0] + j * 0.5 * Math.sin(t * (5 + p.i % 7) + p.i), y = at[1] + j * 0.4 * Math.cos(t * (6 + p.i % 5) + p.i * 2); let q = [x, y], al = 1;
    if (d < 230) { const e = clamp((d - 4 - 150 * p.n) / 52); if (e < 0.62) { const { p: c } = along(line, clamp(e / 0.62)); q = [c[0] + p.off * 5, c[1] + p.off * 9 * (1 - 0.5 * e)]; al = clamp(e * 14); } else { const v = smooth((e - 0.62) / 0.38), c = seatOf(-1); q = [lerp(c[0] + p.off * 13, x, v), lerp(c[1] + 6, y, v)]; } }
    if (d > 500) { const e = clamp((d - 505 - 160 * p.out) / 44); if (e > 0) { if (e < 0.35) { const v = smooth(e / 0.35), c = seatOf(1); q = [lerp(x, c[0] + p.off * 13, v), lerp(y, c[1] + 5, v)]; } else { const { p: c } = along(gone, (e - 0.35) / 0.65); q = [c[0] + p.off * 6, c[1] + p.off * 6]; al = clamp((1 - e) * 5) * (c[0] > 113 ? 0 : 1); } } }
    if (al <= 0) continue; const c = mix(p.fuel ? look.brass : look.cream, mix(look.cream, look.hot, 0.15), hot), old = phase(d, 440, 560) * (d > 400 ? 1 : 0);
    if (hot > 0.05) g.line([q, [q[0] * (1 - 0.1 * hot), Math.max(q[1] - 13 * hot * (0.5 + p.v * 0.5), Math.min(q[1], -DECK - ROOF * (1 - Math.abs(q[0]) / B) + 2))]], { stroke: look.cream, thick: 1.1, alpha: 0.6 * hot, cap: "round" });
    g.circle(q, (p.fuel ? 2 : 1.45) * (1 - 0.55 * hot), { fill: mix(c, shade(C.blow, -0.4), old), alpha: al * (1 - 0.25 * hot) }).circle(q, p.fuel ? 2 : 1.45, { stroke: look.edge, width: 0.6, alpha: 0.7 * al * (1 - clamp(hot * 3)) });
  }
  // ---- valves, springs, cams
  for (const which of ["intake", "exhaust"]) {
    const k = SIDE[which], u = axisOf(k), s0 = seatOf(k), lift = openAt(d, which), at = on(s0, u, -lift), P = (r, q) => on(at, u, r, q), fix = (r, q) => on(s0, u, r, q), cam = camOf(k), top = STEM;
    g.poly([fix(40, -7), fix(58, -7), fix(58, 7), fix(40, 7)], { fill: look.brass, ...edge });
    g.poly([P(0, -13), P(3, -13), P(8, -7), P(16, -2.7), P(top - 6, -2.7), P(top - 6, 2.7), P(16, 2.7), P(8, 7), P(3, 13), P(0, 13)], { fill: g.linear(P(20, -8), P(20, 8), [[0, shade(look.steel, 0.35)], [1, shade(look.steel, -0.35)]]), ...edge });
    g.spring(fix(58, 0), P(top - 8, 0), { turns: 5, r: 9.5, color: look.brass, thick: 2.6 });
    g.poly([P(top - 14, -13), P(top, -13), P(top, 13), P(top - 14, 13), P(top - 14, 10), P(top - 4, 10), P(top - 4, -10), P(top - 14, -10)], { fill: look.steel, ...edge });
    const f = Math.atan2(-u[1], -u[0]), b = f + rad(d + 360) / 2, put = ([X, Y]) => [cam[0] + X * Math.cos(b) + Y * Math.sin(b), cam[1] + X * Math.sin(b) - Y * Math.cos(b)], n = NOSE[which], N = (r, q) => put([r * Math.cos(n) - q * Math.sin(n), r * Math.sin(n) + q * Math.cos(n)]);
    g.poly(LOBE[which].map(put), { fill: g.linear([cam[0] - 16, cam[1] - 16], [cam[0] + 16, cam[1] + 16], [[0, shade(look.brass, 0.35)], [0.5, look.brass], [1, shade(look.brass, -0.35)]]), ...edge }).poly([N(9, -2), N(BASE + 5.5, -2), N(BASE + 5.5, 2), N(9, 2)], { fill: look.mark }).circle(cam, 7, { fill: look.steel, ...edge }).circle(cam, 1.6, { fill: look.edge });
  }
  // spark plug
  const tip = -DECK - ROOF; g.rect(-6, tip - 24, 12, 27, { fill: iron(-6, 6), ...edge }).line(range(5, (i) => [[-6, tip - 19 + i * 4], [6, tip - 21 + i * 4]]), { stroke: look.edge, width: 0.8 }).rect(-10, tip - 37, 20, 13, { fill: iron(-10, 10), ...edge }).rect(-6.5, tip - 116, 13, 79, { r: 3, fill: iron(-7, 7, look.cream), ...edge }).line(range(4, (i) => [[-6.5, tip - 108 + i * 8], [6.5, tip - 108 + i * 8]]), { stroke: look.edge, width: 0.7, alpha: 0.7 }).rect(-4, tip - 166, 8, 50, { fill: iron(-4, 4, look.brass), ...edge });
  g.line([[0, tip + 2], [0, tip + 5]], { stroke: look.edge, thick: 2.4 }).line([[5, tip + 2], [5, tip + 9], [-1, tip + 9]], { stroke: look.edge, thick: 1.8 });
  if (gas.spark > 0.01) { const c = [0, tip + 6], r = 21 * (0.35 + 0.65 * gas.spark); g.glow(c, 52, look.hot, 0.95 * gas.spark).glow(c, 24, look.cream, gas.spark).poly(range(18, (i) => polar(i % 2 ? r * 0.2 : r * (i % 4 ? 0.62 : 1), (i / 18) * TAU - 1.2, c)), { fill: look.cream, stroke: look.hot, width: 1, alpha: clamp(gas.spark * 1.5) }); }
  // ---- crank, rod, piston
  const U = [Math.sin(a), -Math.cos(a)], K = (r, q) => on([0, 0], U, r, q), web = [...range(13, (i) => { const h = lerp(-1.3, 1.3, i / 12); return K(THROW + 17 * Math.cos(h), 17 * Math.sin(h)); }), ...range(61, (i) => { const h = lerp(1.75, TAU - 1.75, i / 60), r = 55; return K(r * Math.cos(h), r * Math.sin(h)); })];
  if (o.track !== 0) g.poly([K(50, -3), K(Math.hypot(...track(d)), -2), K(Math.hypot(...track(d)), 2), K(50, 3)], { fill: look.steel, ...edge });
  g.poly(web, { fill: g.linear([-40, -45], [40, 45], [[0, shade(look.steel, 0.2)], [0.5, shade(look.steel, -0.08)], [1, shade(look.steel, -0.34)]]), stroke: look.edge, width: 1.4 }).circle([0, 0], 15, { fill: shade(look.steel, 0.1), ...edge }).circle([0, 0], 3, { fill: look.edge }); range(3, (i) => g.circle(K(-36 * Math.cos((i - 1) * 0.8), 36 * Math.sin((i - 1) * 0.8)), 4.5, { fill: shade(look.steel, -0.45), ...edge }));
  const v = [(small[0] - pin[0]) / ROD, (small[1] - pin[1]) / ROD], W = (r, q) => on(pin, v, r, q);
  const pist = [[-B + 0.7, crown], [B - 0.7, crown], [B - 0.7, small[1] + 20], [22, small[1] + 20], [15, small[1] + 8], [-15, small[1] + 8], [-22, small[1] + 20], [-B + 0.7, small[1] + 20]];
  g.poly(pist, { fill: iron(-B, B), stroke: look.edge, width: 1.3 }); for (const y of [6, 11, 17]) g.rect(-B + 0.7, crown + y, 2 * B - 1.4, 2.4, { fill: shade(look.steel, -0.62) }); g.line([[-B + 2, crown + 1.2], [B - 2, crown + 1.2]], { stroke: mix(shade(look.steel, 0.6), look.hot, hot), width: 1.6 });
  const rod = [...range(49, (i) => { const h = lerp(0.62, TAU - 0.62, i / 48); return W(24 * Math.cos(h), 24 * Math.sin(h)); }), W(38, -8.5), W(ROD - 22, -6), ...range(33, (i) => { const h = lerp(-2.6, 2.6, i / 32); return W(ROD + 13 * Math.cos(h), 13 * Math.sin(h)); }), W(ROD - 22, 6), W(38, 8.5)];
  g.poly(rod, { fill: g.linear(W(60, -12), W(60, 12), [[0, shade(look.steel, 0.4)], [0.5, look.steel], [1, shade(look.steel, -0.3)]]), stroke: look.edge, width: 1.3 }).poly([W(36, -4.6), W(ROD - 20, -3), W(ROD - 20, 3), W(36, 4.6)], { fill: shade(look.steel, -0.3) }).circle(small, 7.5, { fill: look.brass, ...edge }).circle(small, 5.5, { fill: shade(look.steel, 0.1), ...edge }).circle(pin, 17, { fill: look.brass, ...edge }).circle(pin, 14.5, { fill: shade(look.steel, 0.12), ...edge });
  for (const k of [-1, 1]) g.line([W(-3, k * 24), W(3, k * 24)], { stroke: look.edge, width: 1.6 });
  if (o.track !== 0) { const p = track(d); g.circle(p, 7.4, { fill: g.radial([p[0] - 2, p[1] - 2.4], 9, [[0, shade(look.mark, 0.45)], [0.45, look.mark], [1, shade(look.mark, -0.35)]]), stroke: look.edge, width: 1.3 }); }
}

/** The heavy wheel on the back end of the crank. */
function flywheel(g, look, a, k) {
  g.with({ at: [0, (1 - k) * 1100] }, () => { const R = 176, iron = shade(look.steel, -0.2); g.circle([0, 0], R + 2.5, { stroke: look.edge, thick: 7, dash: [5.4, 5.8], dashAt: -a * R, cap: "butt" }).circle([0, 0], R, { fill: g.linear([-120, -120], [120, 120], [[0, shade(iron, 0.3)], [0.5, iron], [1, shade(iron, -0.35)]]), stroke: look.edge, width: 1.5 }).circle([0, 0], R - 10, { stroke: look.edge, width: 1 }).circle([0, 0], R - 42, { stroke: shade(iron, -0.4), width: 1 }); range(8, (i) => g.circle(polar(R - 26, a + (i / 8) * TAU), 7, { fill: shade(iron, -0.5), stroke: look.edge, width: 1 })); g.wedge([0, 0], R - 1, a - Math.PI / 2 - 0.05 + 2.5, a - Math.PI / 2 + 0.05 + 2.5, { fill: look.mark }); g.circle([0, 0], R - 42, { fill: shade(iron, -0.12), stroke: shade(iron, -0.45), width: 1 }); });
}
/** The chain that turns the cams: twice as many teeth up there as on the crank. It comes down from above, in line with the shafts it goes on. */
function timing(g, look, a, k) {
  g.with({ at: [0, (k - 1) * 900], scale: 0.5 }, () => {
    const cams = [-1, 1].map((s) => camOf(s).map((v) => v * 2)), pts = chainPath([{ at: [0, 0], teeth: 18 }, { at: cams[0], teeth: 36 }, { at: cams[1], teeth: 36 }]), pins = chainPins(pts, { run: (a / TAU) * 18 * 12.7 });
    sprocket(g, look, { at: [0, 0], teeth: 18, turn: a - Math.PI / 2 + near(seat(pins, [0, 0], 18) - a + Math.PI / 2, 18), inner: 20 }); for (const c of cams) sprocket(g, look, { at: c, teeth: 36, turn: a / 2 - Math.PI / 2 + near(seat(pins, c, 36) - a / 2 + Math.PI / 2, 36), inner: 54 }); chain(g, look, pins);
  });
}
const near = (x, n) => { const p = TAU / n; return mod(x + p / 2, p) - p / 2; }; // the smallest turn that makes the teeth fit

const RUN = 9, spin = (env) => { const v = env.since?.run; return Number.isFinite(v) ? 5 * 720 * smooth(clamp(v / RUN)) : 0; };
const told = (d) => { const i = openAt(d, "intake") > 0.15, x = openAt(d, "exhaust") > 0.15, k = Math.floor(d / 180); return `${NAMES[k][0].toUpperCase()}${NAMES[k].slice(1)} stroke, piston going ${k % 2 ? "up" : "down"}, ${i && x ? "both valves open a crack" : d > 338 && d < 370 ? "the spark jumps" : i ? "the valve for fresh air open" : x ? "the exhaust valve open" : "both valves shut"}`; };
export default {
  ask: "In a car engine a piston gets one push in every four strokes. What are the other three for?",
  live: true, still: 0.6,
  opening: { full: 0, turn: -318, chain: 0, wheel: 0, row: 0 },
  frame: [-180, -392, 372, 350], tall: [-180, -392, 372, 420],
  title: { set: {}, frame: [-126, -352, 262, 280], tall: [-122, -392, 244, 360], at: "bl", room: [0.45, -0.02, 1.03, 1.04] },
  beats: [
    { say: "The piston goes down and a valve opens. Air rushes in to fill the space. In this engine it carries a fine mist of fuel. This is the suck stroke.", at: "r", set: { turn: 98 }, frame: [-262, -392, 462, 350], tall: [-206, -392, 336, 440] },
    { say: "The valve shuts and the piston comes back up. It squeezes the air and fuel into about a tenth of the space.", at: "l", set: { turn: 338 }, frame: [-110, -316, 222, 196], tall: [-62, -300, 124, 170] },
    { say: "A spark lights the fuel. The gas is suddenly very hot and pushes hard on everything around it. The piston is the only part that can move away.", at: "l", set: { turn: 418 }, frame: [-116, -300, 240, 300], tall: [-120, -330, 240, 380] },
    { say: "Now the cylinder is full of burned gas. The other valve opens, and the rising piston blows it out into the exhaust.", at: "r", set: { turn: 632 }, frame: [-120, -392, 330, 390], tall: [-125, -392, 330, 420] },
    { say: "The red bead goes around twice for every push.", size: "l", at: "l", set: { turn: 742 }, frame: [-122, -118, 244, 236], tall: [-122, -300, 244, 440], room: [0.36, 0, 1, 1] },
    { say: "Each valve opens only once in those two turns. The gears at the top have 36 teeth and the one on the crank has 18, so the cams go around at half speed.", at: "r", set: { turn: 1180, chain: 1 }, frame: [-130, -396, 330, 520], tall: [-130, -396, 330, 520] },
    { say: "Between pushes, something must keep the crank turning. A heavy wheel on its end stores part of each push and carries the piston through the other three strokes.", at: "l", set: { turn: 1510, wheel: 1 }, frame: [-200, -230, 400, 420], tall: [-190, -260, 380, 460] },
    { say: "Fuel needs fresh air to burn, and the two push far harder if they are squeezed first. So the other three strokes get ready for the push: blow out the old, suck in the new, squeeze it.", at: "bl", set: { turn: 1858, row: 1 }, frame: [-960, -396, 1560, 590], tall: [-195, -1040, 790, 1240] },
  ],
  play: { say: "Drag the red bead around the track and find the spark. It jumps a little early, because the fuel needs a moment to catch.", at: "r", set: { turn: 1858, row: 0, full: 1 }, frame: [-182, -396, 382, 522], tall: [-182, -400, 376, 600] },
  handles: [{ key: "turn", min: -7200, max: 7200, fine: 2400 /* six degrees to a key. At the usual hundredth of the way the keys jumped over what the page asks for */, label: "Angle of the crank, in degrees", from: 9, value: (s, env) => told(near720(s.turn + spin(env))), at: (s, env) => track(near720(s.turn + spin(env))), drag: ([x, y], s, env) => { const p = track(near720(s.turn + spin(env))); return s.turn + ((mod(Math.atan2(y, x) - Math.atan2(p[1], p[0]) + Math.PI, TAU) - Math.PI) * 180) / Math.PI; } }],
  buttons: [{ name: "run", label: "Let it run", from: 9, lasts: RUN, says: "The crank has made ten turns, and the fuel has burned five times" }],
  draw(g, s, env) {
    const { look } = env, t = env.t ?? 0, total = s.turn + spin(env), a = rad(total), [x0, y0, x1, y1] = env.view;
    if (s.wheel > 0) flywheel(g, look, a, smooth(s.wheel));
    const name = (d) => g.type(NAMES[Math.floor(d / 180)], [0, 172], 44, { fill: look.ink, weight: 500, alpha: phase(s.row, 0.75, 1) });
    // the same cylinder at four moments, side by side
    if (s.row > 0) [[0, -360, -2], [1, -180, -1], [3, 180, 1]].forEach(([i, off, k]) => { const e = phase(s.row, 0.1 + 0.12 * (Math.abs(k) - 1), 0.8 + 0.2 * (Math.abs(k) - 1)), tall = env.tall, home = tall ? [[0, -650], [400, -650], 0, [400, 0]][i] : [k * 388, 0], at = [home[0] + (1 - e) * (tall ? (i === 0 ? -900 : 900) : Math.sign(k) * 1500), home[1]]; if (at[0] + 200 > x0 && at[0] - 190 < x1) g.with({ at }, () => { engine(g, look, 1440 + near720(total + off), t); name(near720(total + off)); }); });
    engine(g, look, total, t, { full: s.full > 0.5 }); if (s.row > 0) name(near720(total));
    if (s.chain > 0) timing(g, look, a, smooth(s.chain));
  },
  notes: {
    answer: "They get ready for it. One stroke blows out the burned gas, one sucks in fresh air and fuel, and one squeezes them so they burn hot and push hard. The four strokes take two turns of the crank. A heavy wheel on the crank keeps it turning between pushes.",
    meet: [
      ["A car on the highway", "At 3,000 turns a minute, each cylinder goes through all four strokes 25 times a second."],
      ["Mechanics", "Suck, squeeze, bang, blow is what mechanics call them. The textbook names are intake, compression, power and exhaust."],
      ["Older chain saws", "Many small engines do it all in two strokes, with a push on every turn. They are light for their power, but some fresh fuel escapes with the exhaust."],
      ["Nikolaus Otto", "He built the first successful engine of this kind in Germany in 1876. The cycle is still called the Otto cycle."],
    ],
    number: ["1 in 4", "One stroke in four pushes. The piston spends the other three getting ready."],
    wrong: ["Whenever a piston goes down, burning fuel is pushing it.", "Half of its trips down are for breathing in. On those, the crank pulls the piston."],
    about: { name: "Four-stroke engine", wiki: "https://en.wikipedia.org/wiki/Four-stroke_engine" }, see: ["wheels/firing-order", "mechanics/crank", "mechanics/cam", "chemistry/combustion"],
  },
};
