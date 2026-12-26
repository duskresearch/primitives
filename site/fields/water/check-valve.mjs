import { add, along, clamp, cubic, length, lerp, part, phase, range, through } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { bend, collar, depth, drop, flap, hoops, offset, pipe, turned, vat, wall } from "./parts.mjs";

// The valve is cut open through its middle. The hole is centered on y = 0. Far left hangs a bucket on a hose, far right stands a pipe.
const HINGE = [14, -62], LONG = 108, SHUT = Math.PI / 2 + 0.1, SWING = -1.5, BORE = 80, OVER = 1500;
/** A place measured along the shut flap (x) and off its left face (y), so the ring always fits the flap. */
const L = (x, y) => [HINGE[0] + x * Math.cos(SHUT) - y * Math.sin(SHUT), HINGE[1] + x * Math.sin(SHUT) + y * Math.cos(SHUT)];
const CAVITY = [[-115, -40], [-15, -40], L(27, 24), L(29, 8.5), L(2, 8.5), ...cubic([3, -84], [4, -122], [28, -126], [72, -126], 12), ...cubic([72, -126], [128, -126], [140, -84], [172, -40], 14), [215, -40], [215, 40], ...cubic([176, 40], [140, 62], [70, 62], [6, 60], 14), L(112, 8.5), L(95, 8.5), L(97, 24), [-22, 40], [-115, 40]];
const BODY = [[-152, -66], [-112, -66], [-104, -56], ...cubic([-62, -56], [-26, -58], [-22, -140], [8, -140], 14), [136, -140], ...cubic([150, -110], [166, -64], [176, -57], [204, -56], 12), [212, -66], [252, -66], [252, 66], [212, 66], [204, 56], ...cubic([186, 57], [150, 78], [70, 79], [0, 78], 14), ...cubic([-20, 76], [-46, 57], [-70, 56], [-104, 56], 10), [-112, 66], [-152, 66]];

// ---- The bucket and the standing pipe share one body of water. What one gains, the other loses.
const level0 = (lift) => lift + 200; // both sides start level
const BX = -480, BR = 130, RX = 420, TOP = -690, K = BORE / (2 * (BR - 11)), LOW = 160, HIGH = 420, D0 = 200, H0 = level0(LOW), FED = 520;
const deepIn = (riser) => D0 - (riser - H0) * K, level = (lift) => (lift + D0 + H0 * K) / (1 + K), FULL = level(HIGH);
const RISER = bend([[214, 0], [RX, 0], [RX, TOP]], 95, 16), IN = -350, hoseFor = (lift) => { const b = 70 + (HIGH - lift) / 2, m = (BX + IN) / 2, r = (IN - BX) / 2; return [...range(5, (i) => [BX, lerp(-lift + 6, b, i / 5)]), ...range(25, (i) => [m - r * Math.cos((i / 24) * Math.PI), b + r * Math.sin((i / 24) * Math.PI)]), ...range(5, (i) => [IN, lerp(b, 50, (i + 1) / 5)]), ...range(10, (i) => { const a = Math.PI + ((i + 1) / 10) * (Math.PI / 2); return [IN + 50 + 50 * Math.cos(a), 50 + 50 * Math.sin(a)]; }), [-262, 0]]; }; // the hose keeps its length, so what hangs down is what the bucket has given up
const APEX = (lift) => [BX, -lift - 232 - 112];
/** The drop's way through. Past the ring it stays outside the circle the flap's tip swings in, so the flap never cuts through it. */
const WAY = through([[-250, 4], [-120, 4], [-50, 8], [-6, 16], [32, 39], [66, 46], [108, 34], [170, 10], [250, 2]], 10);

export default {
  ask: "How does a valve know which way the water is going?",
  live: true, still: 2,
  opening: { open: 0, flow: 0, push: 0, d: 0, lift: LOW, riser: H0, mark: 0, follow: 0, moved: -100 },
  frame: [-190, -194, 480, 290], tall: [-116, -196, 330, 300],
  title: { set: { open: 0.86, flow: 1, d: 0.39, lift: 420, riser: 470 }, frame: [-92, -196, 470, 276], tall: [-78, -266, 216, 350], at: "bl" },
  beats: [
    { say: "A brass flap hangs inside the pipe and covers the hole in front of it. The water on both sides is still.", at: "bl", set: { d: 0.1 }, frame: [-150, -196, 370, 290], tall: [-74, -256, 214, 352] },
    { say: "Water comes from the left. It leans on the flap and swings it open.", at: "tl", set: { open: 0.86, flow: 1, d: 0.74, lift: 420, riser: 470 }, frame: [-250, -160, 520, 260], tall: [-74, -226, 214, 356] },
    { say: "Water coming back from the right swings the flap shut, and the flap is too wide to go through the hole. The arrows show how hard each side pushes.", at: "bl", set: { push: 1, d: 0.62, riser: FED }, frame: [-150, -196, 370, 290], tall: [-74, -256, 214, 352] },
    { say: "The harder the water pushes back, the tighter the flap shuts.", size: "l", at: "br", set: { push: 1, d: 0.62, riser: FED }, frame: [-62, -22, 150, 106], tall: [-36, -122, 122, 196] },
    { say: "Hang a bucket on a hose and lift it. Water runs through the flap and climbs the pipe on the right, until both sides stand level.", at: "r", set: { lift: HIGH, riser: FULL, d: 2, mark: 1, follow: 1 }, frame: [-640, -790, 1180, 1110], tall: [-624, -1560, 1150, 1720] },
    { say: "Lower the bucket. The water on the right can't follow it down, because its own weight is holding the flap shut.", at: "r", set: { lift: LOW, riser: FULL, d: 2, mark: 1, follow: 1 } },
  ],
  play: { say: "Get the red drop as high as it will go. Then find a way to bring it back down.", at: "r", set: { lift: 215, riser: 438, d: 2, mark: 1, follow: 1 }, frame: [-640, -790, 1180, 1110], tall: [-624, -1560, 1150, 1720] },
  buttons: [{ name: "prop", label: "Hold the flap open", from: 7, lasts: 3, set: { lift: LOW, riser: H0 } }],
  handles: [{ key: "lift", keys: ["lift", "riser", "moved"], ranges: [[LOW, HIGH], [H0, FULL], [-100, 1e7]], min: LOW, max: HIGH, label: ["Height of the bucket", null, null], value: (s) => { const up = Math.max(s.riser, level(s.lift)), pipe = Math.round(up / 10), pail = Math.round((s.lift + deepIn(up)) / 10); return pail >= pipe ? `The water stands ${pipe} centimeters high on both sides.` : `The water stands ${pail} centimeters high in the bucket and ${pipe} in the pipe. The flap is shut.`; }, from: 7, at: (s) => APEX(s.lift),
    drag: (p, s, env) => { const lift = clamp(-p[1] - 344, LOW, HIGH), now = Math.max(s.riser, level(s.lift)), up = level(lift); return { lift, riser: Math.max(now, up), moved: up > now + 0.2 ? env.t : s.moved }; } }],
  draw(g, s, env) {
    const { look, view, t } = env, wide = view[2] > 330 || view[0] < -236, prop = env.since?.prop ?? Infinity, held = env.hands && prop < 3 ? phase(prop, 0, 0.3) * (1 - phase(prop, 2.5, 3)) : 0;
    const climbs = s.follow < 1 && s.riser >= FED - 1, riser = env.hands ? Math.max(s.riser, level(s.lift)) : climbs ? Math.max(FED, level(s.lift)) : s.riser, up = climbs && !s.flow ? phase(level(s.lift) - FED, 0, 12) * (1 - phase(s.lift, 402, HIGH)) * part(s.follow, 0, 0.2) : 0, gone = t - s.moved, run = env.hands ? 1 - phase(gone, 0.1, 0.65) : 0; // the flap falls shut soon after the water stops rising
    const flow = Math.max(s.flow, run, held, up), open = clamp(Math.max(s.open, 0.62 * run, 0.8 * held, 0.62 * up) + 0.014 * Math.sin(t * 5.2) * flow), back = held > 0 ? -1 : 1;
    const inBucket = deepIn(riser), yl = -s.lift - inBucket, yr = -riser;
    if (wide) { wall(g, look, [505, Math.min(view[1], -900) - 20, 540, Math.max(view[3], 300) + 20]); bucket(g, look, s.lift, inBucket, t); const h = hoseFor(s.lift); pipe(g, look, h, { bore: 40, wall: 7, color: shade(look.timber, -0.42), from: yl, over: OVER }); streaks(g, look, h, 40, t * back, flow); collar(g, look, add(h[0], [0, 12]), [0, 1], { r: 34, long: 16 }); }
    // the casting, cut through
    g.poly(BODY, { fill: g.linear([0, -140], [0, 80], [[0, shade(look.brass, 0.16)], [0.5, look.brass], [1, shade(look.brass, -0.2)]]), stroke: look.edge, width: 1.6 }).hatch(BODY, { gap: 7.5, stroke: shade(look.brass, -0.5), width: 0.9, alpha: 0.55 });
    g.line([[[-150, -64.4], [-113, -64.4]], [[10, -138.4], [134, -138.4]], [[214, -64.4], [250, -64.4]]], { stroke: shade(look.brass, 0.7), width: 1.6 });
    turned(g, look, [[21, -48], [24, -45], [24, -25], [38, -22], [44, -15], [60, -15], [64, -13], [64, -1.5], [60, 0]], look.brass, { at: [72, -140] });
    // pipes, screwed into both ends
    pipe(g, look, [[-268, 0], [-114, 0]], { bore: BORE, wall: 8, from: yl, over: OVER });
    pipe(g, look, RISER, { bore: BORE, wall: 8, level: yr, over: OVER, t });
    for (const [a, b] of [[-150, -114], [214, 250]]) for (const y of [-1, 1]) g.line(range(19, (i) => [lerp(a, b, i / 18), y * (48 + (i % 2 ? 3.4 : -0.6))]), { stroke: look.edge, width: 1.1 });
    // water left of the ring takes its color from the bucket, water right of it from the standing pipe
    g.poly(CAVITY, { fill: mix(look.ground, look.edge, 0.55) }).poly(CAVITY, { fill: depth(g, look, yr, OVER) });
    g.with({ clip: [[-160, -60], L(-30, 12), L(140, 12), [-160, 80]] }, () => g.poly(CAVITY, { fill: depth(g, look, yl, OVER) }));
    g.with({ clip: CAVITY }, () => { g.line(CAVITY, { stroke: look.edge, thick: 7, alpha: 0.22 }); swirl(g, look, open, t, flow * clamp(open * 1.6)); });
    { const k = CAVITY.findIndex((p) => p[0] === 215); g.line([CAVITY.slice(0, k + 1), CAVITY.slice(k + 1)], { stroke: look.edge, width: 1.5 }); }
    // the ring the flap closes on, set into the casting
    for (const [a, b] of [[12, 30], [94, 114]]) { const q = [L(a, 8.5), L(b, 8.5), L(b, 22), L(a, 22)]; g.poly(q, { fill: shade(look.iron, 0.34), stroke: look.edge, width: 1.2 }).hatch(q, { gap: 4.5, slope: -1, stroke: shade(look.iron, -0.4), width: 0.8, alpha: 0.6 }).line([L(a + 1, 9.6), L(b - 1, 9.6)], { stroke: look.foam, width: 1.3, alpha: 0.9 }); }
    streaks(g, look, [[-268, 0], [-114, 0]], BORE, t * back, flow); g.with({ clip: [[214, yr + 4], [RX + 60, yr + 4], [RX + 60, 60], [214, 60]] }, () => streaks(g, look, RISER, BORE, t * back, flow));
    if (wide) { turned(g, look, [[52, 0], [60, 3], [60, 24], [52, 27], [33, 44], [30, 47], [30, 62]], look.brass, { at: [-242, 0], rot: Math.PI / 2 }); for (const y of [-150, -390, -610]) { g.rect(RX, y - 6, 88, 12, { fill: look.iron, stroke: look.edge, width: 1.1 }); collar(g, look, [RX, y], [0, 1], { r: 56, long: 16, color: look.iron }); } }
    // the flap on its pin
    g.poly([[2, -84], [HINGE[0] + 9, -84], [HINGE[0] + 8, HINGE[1]], [HINGE[0] - 8, HINGE[1]], [2, -66]], { fill: shade(look.brass, -0.1), stroke: look.edge, width: 1.2 });
    flap(g, look, HINGE, LONG, SHUT, open, { swing: SWING, thick: 9, color: shade(look.brass, 0.08) });
    // how hard each side pushes: every arrow is as long as the water above it is deep
    if (s.push > 0) for (let i = 0; i < 4; i++) { const y = -26 + i * 15, u = part(s.push, 0.35 + i * 0.05, 0.75 + i * 0.05), xl = L(y + 62, 8.5)[0] - 1, xr = L(y + 62, -5)[0] + 2, c = 0.17 * u; if (u < 0.02) continue; g.arrow([xl - (y - yl) * c, y], [xl, y], { stroke: look.foam, thick: 4.6, alpha: Math.min(1, u * 3) }).arrow([xr + (y - yr) * c, y], [xr, y], { stroke: look.foam, thick: 4.6, alpha: Math.min(1, u * 3) }); }
    if (s.mark > 0) g.line([[BX + 128, yl], [RX - 50, yl]], { stroke: look.foam, width: 1.5, dash: [5, 7], alpha: 0.75 * s.mark });
    // the drop goes through the valve, then rides on top of the standing water
    const r = Math.max(9.5, 9 * g.px), at = s.d <= 1 ? along(WAY, s.d).p : null; if (s.d <= 1) drop(g, look, at, r); else { const up = [...RISER.filter((p) => p[1] > yr + 2), [RX, yr + 2]]; drop(g, look, along(up, s.d - 1).p, r); }
  },
  notes: {
    answer: "It doesn't know, and it doesn't need to. A flap hangs on one side of a ring, and it is wider than the hole in the ring. Water from one side pushes the flap away and flows through. Water from the other side presses the flap against the ring, so the push that would send water back is what stops it.",
    meet: [["Your heart", "Four one-way valves keep your blood going around in the right direction. The thump a doctor listens for is the sound of them shutting."], ["A bicycle tire", "The air inside holds the valve shut. Your pump has to push harder than that air before any more goes in."], ["Knocking pipes", "When a flap slams on moving water, the water stops all at once and the pipes bang. Plumbers call it water hammer."], ["The arrow on the side", "Valves like this have an arrow cast into the metal. Put one in backwards and nothing gets through."]],
    number: ["100,000", "About how many times a day the valves in your heart open and shut. They have no motor and no spring, only blood pushing on them."],
    wrong: ["Something has to close a one-way valve when the water turns around.", "The water closes it. The same push that would send it back holds the flap against its ring."],
    about: { name: "Check valve", wiki: "https://en.wikipedia.org/wiki/Check_valve" }, see: ["body/heart-valves", "electricity/diode", "watches/ratchet", "water/lift-pump"],
  },
};
/** Streaks that run along a straight or bent pipe. */
function streaks(g, look, pts, bore, t, a) { if (a > 0.01) for (const [k, dash, w] of [[-0.3, [22, 60, 12, 41], 0.45], [-0.08, [38, 52, 16, 37], 0.6], [0.14, [27, 71, 34, 30], 0.6], [0.32, [18, 44, 26, 58], 0.4]]) g.line(offset(pts, k * bore), { stroke: look.foam, thick: bore * 0.034, alpha: a * w, dash, dashAt: -t * 210 - k * 200, cap: "round" }); }
/** The stream through the ring and under the flap. It keeps clear of the flap wherever the flap is. */
function swirl(g, look, open, t, a) {
  if (a < 0.01) return; const ang = SHUT + open * SWING, under = (x) => clamp(HINGE[1] + (x - HINGE[0]) * Math.tan(Math.min(ang, 1.5)) + 13, -30, 34);
  for (let i = 0; i < 7; i++) { const k = i / 6, y = (hi, lo) => lerp(hi, lo, k), p = through([[-156, y(-33, 33)], [-70, y(-32, 32)], [-12, y(-23, 23)], [34, y(Math.max(-22, under(34)), 38)], [80, y(under(80), 48)], [122, y(under(110), 42)], [180, y(-31, 32)], [256, y(-33, 33)]], 8); g.line(p, { stroke: look.foam, thick: i % 2 ? 2.4 : 3, alpha: a * (i % 2 ? 0.5 : 0.75), dash: [26 + i * 3, 36 + ((i * 17) % 23), 14, 28 + ((i * 11) % 19)], dashAt: -t * 210 - i * 47, cap: "round" }); }
}
/** The bucket on its rope. at the end of the rope an iron ring to hold it by. */
function bucket(g, look, lift, deep, t) {
  const at = [BX, -lift], o = { r: BR, h: 232, level: deep, cut: [-0.35, 1], wall: 11, staves: 20, t, bands: hoops(215, 5).map((d) => 215 - d), band: 8, over: OVER * 0.5 }, top = APEX(lift);
  vat(g, look, at, { ...o, part: "back" }); vat(g, look, at, { ...o, part: "front" });
  g.cord([top, [BX, Math.min(g.env.view[1], top[1]) - 40]], 11, mix(look.timber, look.porcelain, 0.5), { twist: 12 });
  for (const s of [-1, 1]) { const e = [BX + s * (BR - 5), -lift - 226]; g.line([e, top], { stroke: look.edge, thick: 9.5, cap: "round" }).line([e, top], { stroke: look.iron, thick: 6.5, cap: "round" }).circle(e, 7, { fill: shade(look.iron, 0.2), stroke: look.edge, width: 1.1 }); }
  g.circle(top, 15, { stroke: look.edge, thick: 10 }).circle(top, 15, { stroke: shade(look.iron, 0.25), thick: 7 });
}
