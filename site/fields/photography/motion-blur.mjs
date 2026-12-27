// One photograph of the place, with somebody riding past in front of it. One unit is a centimeter on the road; y = 0 is the road.
// Nothing is blurred with a filter. The picture is a true average: 24 moments of her, spread over the time the shutter is open, and 64 of the place when the camera turns.
import { TAU, clamp, lerp, phase, polar, range, through } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { photo, shot } from "./parts.mjs";

const V = 500; // 18 km/h, in centimeters a second
const R = 34, REAR = [-52, -R], FRONT = [52, -R], BB = [-9, -29], GEAR = 2.6, LAMP = [57, -73]; // the bicycle
const VIEW = { f: 35, rise: -2, pan: -4.6, person: null }, MM = 15, CX = 0, TOP = -300; // the place behind it: 15 cm of picture to a millimeter on the sensor
const TOWER = [(16.8 / 140) * 35 * MM + 4.6 * MM, TOP + (12 - 2 - (28.7 / 140) * 35) * MM]; // its lamp
// The white edges of the print: left, top, right, bottom. A phone gets an upright print. OUT is where they go when the picture runs off the page.
const PRINT = [-270, TOP, 270, 60], UPRIGHT = [-140, -432, 192, 104], OUT = [-640, -640, 660, 340];
const edges = (s, tall) => [s.L, s.T, s.R, s.B].map((v, i) => (tall ? lerp(UPRIGHT[i], OUT[i], clamp((v - PRINT[i]) / (OUT[i] - PRINT[i]))) : v));

const secs = (d) => { const T = d / V; if (T > 0.29) return `${T.toFixed(1)} s`; const n = 1 / T, k = n > 95 ? 10 ** Math.floor(Math.log10(n) - 1) * 5 : n > 20 ? 5 : 1; return `1/${Math.round(n / k) * k} s`; }, cms = (d) => (d < 0.95 ? `${Math.round(d * 10)} mm` : d < 99.5 ? `${Math.round(d)} cm` : `${(d / 100).toFixed(1)} m`), said = (d) => cms(d).replace("mm", "millimeters").replace("cm", "centimeters").replace(/ m$/, " meters"), held = (d) => secs(d).replace(" s", d / V > 0.29 ? " seconds" : " of a second");

const FULL = [-276, TOP - 6, 552, 372], AT = { frame: FULL, tall: [-149, -441, 350, 554] }, BLEED = { L: OUT[0], T: OUT[1], R: OUT[2], B: OUT[3] };
export default {
  ask: "Why does a moving thing smear in a photograph?",
  opening: { d: 0.5, pan: 0, cut: 0, L: PRINT[0], T: PRINT[1], R: PRINT[2], B: PRINT[3], dims: 0, wheel: 0, tag: 0 },
  frame: FULL, tall: AT.tall,
  title: { set: { d: 36, ...BLEED }, frame: [-190, -302, 440, 302], tall: [-112, -286, 232, 320], at: "bl", room: [0, 0, 1, 0.75] },
  beats: [
    { say: "She rides past at 18 kilometers an hour. The camera's shutter is open for 1/1000 of a second, and in that time she covers 5 millimeters. She looks frozen.", set: {}, ...AT, at: "l" },
    { say: "Now it stays open for 1/15 of a second. Her lamp travels 33 centimeters while the light comes in, and it draws a line that long.", set: { d: V / 15, ...BLEED, dims: 1 }, frame: [-84, -196, 262, 206], tall: [-42, -196, 156, 206], at: "bl" },
    { say: "Leave it open for a quarter of a second and cut that time into three moments. Each one lays down its own thin copy of her, with a third of the light.", set: { d: V / 4, cut: 1, ...BLEED, R: 158 }, frame: [-178, -272, 343, 345], tall: [-158, -350, 306, 400], room: [0, 0, 0.62, 1], at: "r" },
    { say: "Time has no steps, so the copies melt into a smear. You see the chain through her, because the chain sent its light there too, before and after she passed.", set: { d: V / 4 }, ...AT, at: "r" },
    { say: "One wheel at 1/60 of a second. Where the tire touches the road it stands still for an instant, so the spokes there are sharp. The top moves twice as fast as she does, and it is gone.", set: { d: V / 60, ...BLEED, wheel: 1 }, frame: [2, -84, 100, 99], tall: [8, -84, 88, 96], at: "bl" },
    { say: "Turn the camera\nwith her, and the\nworld smears instead.", size: "l", set: { d: 70, pan: 1, ...BLEED, L: -118 }, frame: [-125, -288, 345, 340], tall: [-112, -372, 262, 380], room: [0.41, 0, 1, 1], at: "l" },
    { say: "Her light keeps landing on the same spot, so it adds up and she stays sharp. The lighthouse slides across the picture and leaves only a little light on every spot it passes.", set: { d: 100, pan: 1 }, ...AT, at: "r" },
  ],
  play: { say: "Drag her lamp to keep the shutter open longer, until only a line of light is left of her. Then follow her with the camera.", at: "bl", set: { d: 60, pan: 0, tag: 1 }, frame: [-270, -318, 540, 402], tall: AT.tall },
  handles: [{ key: "d", min: 0.5, max: 260, label: "How far she rides while the shutter is open, in centimeters", from: 8, keeps: true, value: (s) => `The shutter is open for ${held(s.d)}, and ${s.pan > 0.5 ? "the harbor" : "she"} ${s.d < 3 ? "looks frozen" : `smears over ${said(s.d)}`}`, at: (s) => grip(s), drag: (p, s) => (s.pan < 0.5 ? 2 * (p[0] - LAMP[0]) : 2 * (TOWER[0] - p[0])) }],
  choices: true, buttons: [{ name: "follow", label: "Follow her", from: 8, set: { pan: 1 }, says: "She is sharp from cap to wheels. The lighthouse, the sea and the chain are drawn out into streaks" }, { name: "stay", label: "Stand still", from: 8, set: { pan: 0 }, says: "The harbor is sharp again, and she is the one who smears" }],
  thumb: 0, strip: [1, 3, 5, 6],
  draw(g, s, env) {
    const { look } = env, d = s.d, box = edges(s, env.tall), rect = [[box[0], box[1]], [box[2], box[1]], [box[2], box[3]], [box[0], box[3]]];
    g.rect(box[0] - 7, box[1] - 5, box[2] - box[0] + 18, box[3] - box[1] + 17, { fill: look.shadow, alpha: 0.5 }).rect(box[0] - 7, box[1] - 7, box[2] - box[0] + 14, box[3] - box[1] + 14, { fill: look.paper, stroke: look.edge, width: 1.2 });
    g.with({ clip: rect }, () => {
      slide(g, d * s.pan, box, () => still(g, look, env.view, d * s.pan));
      riding(g, look, s);
      // lights are far brighter than paper can show, so a moving lamp leaves a solid line
      const lampLine = (c, l, r, k, cut) => { if (l < 0.3) return; const p = range(3, (i) => { const x = c[0] + ((i - 1) * l * 2) / 3, h = lerp(l / 3, 0.3, cut); return [[x - h, c[1]], [x + h, c[1]]]; }), e = clamp((r * 40) / (l * 2 + r)) * k; for (let n = 1.2; n < 5.6; n += 0.34) g.line(p, { stroke: look.light, thick: r * n, alpha: 0.052 * e, blend: "screen", cap: "round" }); g.line(p, { stroke: mix(look.light, look.paper, 0.6), thick: r, alpha: e, cap: "round" }); };
      lampLine(LAMP, (d * (1 - s.pan)) / 2, 3.6, 1, s.cut); lampLine(TOWER, (d * s.pan) / 2, 7, phase(d * s.pan, 0, 24), 0);
    });
    if (s.dims > 0) { const k = phase(s.dims, 0.5, 1), a = d / 2, y = LAMP[1] - 14; g.line([[[LAMP[0] - a, y + 2], [LAMP[0] - a, LAMP[1]]], [[LAMP[0] + a, y + 2], [LAMP[0] + a, LAMP[1]]]], { stroke: look.paper, width: 1.2, alpha: k }).arrow([LAMP[0] - a * k, y], [LAMP[0] + a * k, y], { stroke: look.paper, width: 1.6, head: 8, both: true, alpha: k }).label(cms(d), [LAMP[0], y - 5], { size: 17, color: look.paper, bold: true, alpha: k, halo: false }); }
    if (s.wheel > 0) for (const [y, k, i] of [[-2 * R + 5, 2, 0], [-R, 1, 1]]) { const u = phase(s.wheel, 0.45 + i * 0.12, 0.85 + i * 0.12), l = d * k; if (u > 0) g.arrow([FRONT[0] - l / 2, y], [FRONT[0] - l / 2 + l * u, y], { stroke: look.paper, width: 2.4, head: 10, alpha: phase(u, 0, 0.3) }).label(`${Math.round(l)} cm`, [FRONT[0] + l / 2 + 2, y - 3.2], { size: 15, anchor: "start", color: look.paper, bold: true, alpha: phase(u, 0.6, 1) }); }
    if (s.wheel > 0) { const u = phase(s.wheel, 0.8, 1); g.dot([FRONT[0], 0], 4, look.paper, { alpha: u }).label("0 cm", [FRONT[0] + d / 2 + 2, 2.2], { size: 15, anchor: "start", color: look.paper, bold: true, alpha: u }); }
    if (s.tag > 0) g.label(`${secs(d)}, ${cms(d)}`, [box[0] + 12, box[1] + 24], { size: 18, anchor: "start", color: look.paper, bold: true, alpha: s.tag });
  },
  notes: {
    answer: "A photograph adds up all the light that lands while the shutter is open. A still thing keeps sending its light to one spot, so it comes out sharp. A moving thing sends a little to every spot it passes, so it comes out as a smear as long as the distance it moved across the view. Photographers call the smear motion blur.",
    meet: [
      ["An empty street", "In 1838 Louis Daguerre photographed a busy street in Paris. The picture took minutes, so the traffic vanished, and the only people you can make out are a man who stood still to have his boots shined and the one shining them."],
      ["Silky waterfalls", "Keep the shutter open for a second and the water turns to mist while the rocks stay sharp. A dark glass over the lens holds back the extra light."],
      ["Star trails", "Leave the shutter open for an hour and the turning Earth draws every star into an arc of 15 degrees."],
      ["Shaky hands", "If the camera moves, everything smears the same way. In a dim room the shutter stays open longer, so a shaky hand has more time to spoil the picture."],
    ],
    number: ["33 cm", "How far a cyclist at 18 kilometers an hour rides in 1/15 of a second. The smear is that long too."],
    wrong: ["A smeared picture is out of focus.", "Poor focus turns every point into a small disk. Movement stretches it along one line, the way the thing was going."],
    about: { name: "Motion blur", wiki: "https://en.wikipedia.org/wiki/Motion_blur" }, see: ["photography/shutter", "cinema/shutter-angle", "perception/wagon-wheel-effect", "photography/rolling-shutter"],
  },
};
const grip = (s) => [lerp(LAMP[0] + s.d / 2, TOWER[0] - s.d / 2, s.pan), lerp(LAMP[1], TOWER[1], s.pan)]; // the front end of her streak, or the far end of the lighthouse's

// ---- Adding up moments. Each one is painted on its own canvas and laid down with an equal share of the light.
const sheets = {}, sheet = (name, w, h) => { const c = (sheets[name] ??= new OffscreenCanvas(1, 1)); if (c.width < w || c.height < h) { c.width = Math.max(c.width, w); c.height = Math.max(c.height, h); } const x = c.getContext("2d"); x.setTransform(1, 0, 0, 1, 0, 0); x.globalCompositeOperation = "source-over"; x.globalAlpha = 1; x.clearRect(0, 0, w, h); return x; };
const onto = (g, x, fn) => { const was = g.ctx; g.ctx = x; try { fn(); } finally { g.ctx = was; } };
const can = (g) => typeof OffscreenCanvas !== "undefined" && g.ctx.getTransform && g.ctx.canvas;
const lay = (g, x, sx, sy, w, h, X, Y) => { const c = g.ctx; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(x.canvas, sx, sy, w, h, X, Y, w, h); c.restore(); };

/** Averages a sheet with itself, moved by half the distance each time: after n turns it holds 2 to the n moments, spread over q pixels. */
function smear(a, b, q, w, h, solid) {
  for (q /= 2; q > 0.5; q /= 2) { b.globalAlpha = solid ? 1 : 0.5; b.globalCompositeOperation = "copy"; b.drawImage(a.canvas, 0, 0, w, h, -q / 2, 0, w, h); b.globalAlpha = 0.5; b.globalCompositeOperation = solid ? "source-over" : "lighter"; b.drawImage(a.canvas, 0, 0, w, h, q / 2, 0, w, h); [a, b] = [b, a]; }
  return a;
}
/** Lays a sheet back on the page, k times as wide as it was painted. What is smeared sideways needs few pixels sideways. */
const wider = (g, x, sx, w, h, X, Y, k) => { const c = g.ctx; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.drawImage(x.canvas, sx, 0, w, h, X, Y, w * k, h); c.restore(); };
/** The place, sharp, or dragged sideways by d centimeters. Only the part inside the print is worked out. */
function slide(g, d, box, paint) {
  if (d < 0.05 || !can(g)) return paint();
  const m = g.ctx.getTransform(), c = g.ctx.canvas, k = d * m.a > 120 ? 4 : d * m.a > 40 ? 2 : 1, X = Math.max(0, Math.floor(m.a * box[0] + m.e)), Y = Math.max(0, Math.floor(m.d * box[1] + m.f)), W = Math.ceil((Math.min(c.width, Math.ceil(m.a * box[2] + m.e)) - X) / k), H = Math.min(c.height, Math.ceil(m.d * box[3] + m.f)) - Y, D = (d * m.a) / k, pad = Math.ceil(D / 2) + 2, w = W + pad * 2; if (W < 1 || H < 1) return;
  const a = sheet("a", w, H), b = sheet("b", w, H); a.setTransform(m.a / k, 0, 0, m.d, (m.e - X) / k + pad, m.f - Y); onto(g, a, paint); a.setTransform(1, 0, 0, 1, 0, 0);
  wider(g, smear(a, b, D, w, H, true), pad, W, H, X, Y, k);
}
const MOMENTS = [4, 6]; // 24 of them, added up in two rounds so that no light is lost to rounding
/** Her and the bicycle over the time the shutter is open: 24 moments, each with a 24th of the light. The wheels roll, the pedals turn and she moves on, or stays put if the camera follows.
 *  What keeps its shape is painted once and laid down again for every moment. The gaps between the moments are filled by smearing the sum over one gap. */
function riding(g, look, s) {
  const { d, pan, cut, wheel } = s, m = g.ctx.getTransform?.(), D = m ? d * m.a : 0; if (!m || D < 1 || !can(g)) return bicycle(g, look, 0);
  const W0 = g.ctx.canvas.width, H = g.ctx.canvas.height, go0 = D * (1 - pan), run = d * (1 - pan) * (cut > 0 ? (2 - 2 * cut) / 3 : 1), k = run > 16 && go0 > 90 ? 3 : run > 12 && go0 > 40 ? 2 : 1, W = Math.ceil(W0 / k), go = go0 / k, A = m.a / k, E = m.e / k, still = go < 0.5, BOX = still ? [-88, -100, 90, 8] : [-104, -196, 96, 8];
  const x0 = Math.floor(A * BOX[0] + E), c0 = Math.max(0, Math.floor(-x0 - go / 2) - 1), w = Math.min(Math.ceil(A * (BOX[2] - BOX[0])) + 2, Math.ceil(W - x0 + go / 2) + 1) - c0, y0 = Math.max(0, Math.floor(m.d * BOX[1] + m.f)), h = Math.min(H, Math.ceil(m.d * BOX[3] + m.f)) - y0, ox = E - x0 - c0, oy = m.f - y0;
  const place = (x) => { x.setTransform(A, 0, 0, m.d, ox, oy); return x; }, when = (i, j) => { const u = (i * MOMENTS[1] + j + 0.5) / 24; return lerp(u, (Math.floor(u * 3) + 0.5) / 3, cut) - 0.5; };
  const total = (paint) => { const sum = sheet("sum", W, h); sum.globalCompositeOperation = "lighter"; sum.globalAlpha = 1 / MOMENTS[0]; for (let i = 0; i < MOMENTS[0]; i++) { const part = sheet("part", W, h); part.globalCompositeOperation = "lighter"; part.globalAlpha = 1 / MOMENTS[1]; for (let j = 0; j < MOMENTS[1]; j++) { const u = when(i, j), one = place(sheet("one", w, h)); onto(g, one, () => paint((d * u) / R)); part.drawImage(one.canvas, 0, 0, w, h, x0 + c0 + Math.round(u * go), 0, w, h); } sum.drawImage(part.canvas, 0, 0, W, h, 0, 0, W, h); } return sum; };
  // the camera follows her: only wheels, legs and pedals move, so only they are added up
  if (still) return bicycle(g, look, 0, undefined, (fn) => { if (h > 0 && w > 0) lay(g, total(fn), 0, 0, W, h, 0, y0); });
  if (h < 1 || w < 1) return;
  const made = {}, once = (name, fn, b) => { const x = made[name] ?? (onto(g, (made[name] = place(sheet(name, w, h))), fn), made[name]), X = Math.max(0, Math.floor(A * b[0] + ox)), Y = Math.max(0, Math.floor(m.d * b[1] + oy)), bw = Math.min(w, Math.ceil(A * b[2] + ox)) - X, bh = Math.min(h, Math.ceil(m.d * b[3] + oy)) - Y; if (bw > 0 && bh > 0) lay(g, x, X, Y, bw, bh, X, Y); };
  wider(g, smear(total((turn) => bicycle(g, look, turn, once)), sheet("part", W, h), (go / 24) * (1 - cut) * (1 - wheel), W, h), 0, W, h, 0, y0, k);
}

// ---- What stands still
function still(g, look, view, d) {
  const S = shot(look, VIEW), dark = mix(look.edge, look.dusk, 0.18), stone = mix(look.edge, look.dusk, 0.42), k = MM;
  const x = Math.max(-73, (view[0] - d) / k - 1), y = Math.max(-72, (view[1] - TOP) / k - 13), w = Math.min(73, (view[2] + d) / k + 1) - x, h = 12 - y; if (w > 0 && h > 0) photo(g, look, S, [x * k, TOP + (y + 12) * k, w * k, h * k], { crop: [x, y, w, h], bleed: true });
  // the sea wall and the road on it
  g.rect(-1600, -26, 3200, 900, { fill: g.linear([0, -26], [0, 70], [[0, mix(stone, look.light, 0.3)], [0.1, stone], [0.3, mix(stone, dark, 0.45)], [0.62, mix(dark, look.ground, 0.5)], [1, look.ground]]) });
  g.line([[[-1600, -26], [1600, -26]]], { stroke: mix(look.light, look.dusk, 0.25), width: 1.4 }); g.line([[[-1600, -17], [1600, -17]]], { stroke: dark, width: 1.2 });
  const seams = range(41, (i) => { const x = -1230 + i * 60 + 18 * (i % 2); return [[x, -26], [x * 1.012, -17]]; }); g.line(seams, { stroke: dark, width: 1 });
  // iron posts and a slack chain
  const xs = range(21, (i) => -1330 + i * 130), iron = mix(look.edge, look.sea, 0.24);
  for (const x of xs) { if (x > view[2] + 200 || x < view[0] - 200) continue; const c = range(15, (i) => [x + (i / 14) * 130, -72 + 72 * (i / 14) * (1 - i / 14)]); g.line([c], { stroke: iron, thick: 2.4 }).line([c.map(([a, b]) => [a, b - 0.7])], { stroke: mix(iron, look.light, 0.45), thick: 0.7, dash: [3, 2.4] }); }
  for (const x of xs) g.rect(x - 4, -78, 8, 58, { fill: g.linear([x - 4, 0], [x + 4, 0], [[0, mix(iron, look.light, 0.5)], [0.3, iron], [1, look.edge]]), stroke: look.edge, width: 1 }).circle([x, -80], 5.4, { fill: g.radial([x, -80], 6, [[0, mix(iron, look.light, 0.6)], [1, iron]], [x - 2, -82]), stroke: look.edge, width: 1 }).rect(x - 6.5, -23, 13, 4, { fill: iron, stroke: look.edge, width: 1 });
}

// ---- What moves. The road is y = 0 and she faces right; `turn` is how far the wheels have rolled, in radians.
/** once: paints what keeps its shape. spin: paints what turns. */
function bicycle(g, look, turn, once = (name, fn) => fn(), spin = (fn) => fn(turn)) {
  const ink = look.edge, frame = mix(look.film, look.sea, 0.35), steel = look.silver, coat = look.leather, dark = mix(look.edge, look.sea, 0.32), skin = mix(look.brass, look.dusk, 0.3), pale = look.paper;
  g.ellipse([0, 2], 86, 3.4, { fill: look.shadow, alpha: 0.6 });
  const tube = (p, t, c = frame) => g.line([p], { stroke: ink, thick: t + 1.2, cap: "round" }).line([p], { stroke: c, thick: t, cap: "round" }).line([p.map(([x, y]) => [x - t * 0.15, y - t * 0.2])], { stroke: mix(c, look.paper, 0.5), thick: t * 0.22 });
  const crank = (turn, q) => polar(17, turn / GEAR + 0.5 + q, BB), hip = [-27, -96], leg = (foot, c, k) => { const an = [foot[0] - 5, foot[1] - 9], dx = an[0] - hip[0], dy = an[1] - hip[1], L = Math.min(Math.hypot(dx, dy), 83.5), A = Math.acos(clamp((44 * 44 + L * L - 40 * 40) / (88 * L), -1, 1)), knee = polar(44, Math.atan2(dy, dx) - A, hip); g.line([[hip, knee, an]], { stroke: ink, thick: k + 1.6, join: "round" }).line([[hip, knee]], { stroke: c, thick: k }).line([[knee, an]], { stroke: c, thick: k * 0.76 }); g.poly(through([[an[0] - 4, an[1] - 3], [an[0] + 3.5, an[1] - 3], [foot[0] + 3, foot[1] - 5], [foot[0] + 9, foot[1] - 2.6], [foot[0] + 9, foot[1]], [an[0] - 5, foot[1]]], 4, true), { fill: shade(look.brass, -0.42), stroke: ink, width: 1 }); };
  // the far leg and pedal
  spin((turn) => {
  const far = crank(turn, Math.PI); g.line([[BB, far]], { stroke: shade(steel, -0.45), thick: 2.6 }); leg(far, shade(dark, -0.35), 10);
  for (const c of [REAR, FRONT]) { // 36 spokes, each leaving the hub on a slant
    g.line(range(36, (i) => { const q = turn + (i / 36) * TAU, side = i % 2 ? 1 : -1; return [polar(2.6, q + side * 1.25, c), polar(R - 3.4, q, c)]; }), { stroke: steel, thick: 0.36, cap: "butt" });
    g.circle(polar(R - 6.2, turn + 0.17, c), 0.9, { fill: look.brass }); g.line([[polar(R - 4, turn + 0.17, c), polar(R - 6.2, turn + 0.17, c)]], { stroke: look.brass, thick: 0.8 });
    g.poly(range(7, (i) => polar(3.4, turn + (i / 6) * TAU + (i % 2 ? 0 : 0.05), polar(R - 12, turn + Math.PI, c))).slice(0, 4), { fill: mix(look.light, look.leather, 0.35), stroke: ink, width: 0.7 }); // an orange reflector between the spokes
  }
  });
  once("frame", () => { // tires and rims, mudguards, chain guard, frame
  for (const c of [REAR, FRONT]) g.circle(c, R - 1.7, { stroke: ink, thick: 3.4 }).circle(c, R - 1.9, { stroke: mix(ink, look.sea, 0.28), thick: 2.2 }).circle(c, R - 4, { stroke: steel, thick: 1.5 });
  g.arc(REAR, R + 2.4, Math.PI * 0.94, Math.PI * 1.78, { stroke: ink, thick: 3 }).arc(REAR, R + 2.4, Math.PI * 0.94, Math.PI * 1.78, { stroke: frame, thick: 1.8 }).arc(FRONT, R + 2.4, Math.PI * 1.02, Math.PI * 1.7, { stroke: ink, thick: 3 }).arc(FRONT, R + 2.4, Math.PI * 1.02, Math.PI * 1.7, { stroke: frame, thick: 1.8 });
  tube([[-84, -78], [-38, -78], REAR], 1.4, steel); tube([REAR, BB], 2.4); tube([REAR, [-24, -76]], 1.9); tube([BB, [-28, -90]], 3.4); tube([BB, [22, -46], [36, -80]], 3.4); tube([[-20, -62], [12, -58], [37, -84]], 3); tube([[34, -74], [40, -96]], 4); tube([[39, -68], [44, -52], FRONT], 2.6);
  tube([[-28, -90], [-29, -95]], 2, steel); g.poly(through([[-46, -99], [-36, -102], [-14, -98], [-17, -95], [-34, -93], [-45, -94]], 4, true), { fill: shade(look.brass, -0.35), stroke: ink, width: 1 });
  g.poly(through([[REAR[0] - 5, REAR[1] - 5], [BB[0], BB[1] - 9], [BB[0] + 9, BB[1]], [BB[0], BB[1] + 9], [REAR[0] - 5, REAR[1] + 5]], 5, true), { fill: shade(frame, -0.18), stroke: ink, width: 1.1 });
  for (const c of [REAR, FRONT]) g.circle(c, 3, { fill: steel, stroke: ink, width: 1 }).circle(c, 1.2, { fill: ink });
  tube([[40, -96], [43, -106], [34, -112], [18, -108]], 2.1, steel);
  // the basket, with the dog in it, and the lamp
  const fur = mix(look.brass, look.light, 0.25); g.poly(through([[52, -98], [54, -118], [60, -124], [70, -122], [76, -98]], 5, true), { fill: shade(fur, -0.1), stroke: ink, width: 1.1 }).poly(through([[52, -128], [58, -137], [69, -136], [80, -129], [81, -125], [72, -121], [58, -119]], 5, true), { fill: fur, stroke: ink, width: 1.1 }).poly(through([[57, -134], [49, -130], [47, -121], [54, -122], [60, -130]], 4, true), { fill: shade(fur, -0.4), stroke: ink, width: 1 }).circle([80.5, -128], 1.7, { fill: ink }).circle([68, -130.5], 1.1, { fill: ink }).line([[[57, -118], [71, -120]]], { stroke: coat, thick: 2.4 });
  const bk = [[46, -104], [84, -104], [79, -82], [50, -82]], w = mix(look.brass, look.paper, 0.15); g.poly(bk, { fill: g.linear([46, 0], [84, 0], [[0, shade(w, 0.12)], [1, shade(w, -0.35)]]), stroke: ink, width: 1.2 }); g.line([...range(4, (i) => [[46.8 + i, -99.5 + i * 4.8], [83.2 - i, -99.5 + i * 4.8]]), ...range(8, (i) => [[50 + i * 4.4, -103], [52.6 + i * 3.4, -82.6]])], { stroke: shade(w, -0.5), width: 0.9 }); g.line([[[45, -104], [85, -104]]], { stroke: shade(w, -0.2), thick: 2.4, cap: "round" });
  g.poly([[45, -76.5], [53, -77.5], [55, -73], [53, -68.5], [45, -69.5]], { fill: steel, stroke: ink, width: 1 }).ellipse([55, -73], 2, 5, { fill: pale, stroke: ink, width: 1 });
  }, [-90, -140, 90, 4]);
  // the near leg, the crank, then her red coat, blown back a little
  spin((turn) => { const foot = crank(turn, 0); g.circle(BB, 5.4, { fill: steel, stroke: ink, width: 1 }).line([[BB, foot]], { stroke: ink, thick: 3.6 }).line([[BB, foot]], { stroke: steel, thick: 2.4 }); leg(foot, dark, 11.5); g.line([[[foot[0] - 5, foot[1] + 0.8], [foot[0] + 5, foot[1] + 0.8]]], { stroke: ink, thick: 2.6 }); });
  once("coat", () => {
  const body = through([[-14, -153], [-4, -151], [1, -141], [-1, -122], [-4, -104], [8, -93], [6, -84], [-12, -85], [-34, -80], [-60, -70], [-66, -76], [-54, -90], [-42, -104], [-35, -124], [-28, -145]], 6, true);
  g.poly(body, { fill: g.linear([-46, -130], [8, -108], [[0, shade(coat, 0.14)], [0.45, coat], [1, shade(coat, -0.4)]]), stroke: ink, width: 1.3 }); g.line([through([[-8, -150], [-9, -124], [-16, -104], [-24, -84]], 6), through([[-34, -112], [-24, -107], [-8, -108]], 5)], { stroke: shade(coat, -0.5), width: 1.1 }); for (const y of [-140, -129, -118]) g.circle([-5.4 - (y + 140) * -0.07, y], 1.1, { fill: look.brass, stroke: ink, width: 0.6 });
  // scarf, head, cap
  g.poly(through([[-14, -154], [-30, -157], [-48, -151], [-66, -156], [-84, -149], [-83, -143], [-65, -148], [-47, -143], [-28, -148], [-14, -147]], 5, true), { fill: g.linear([-84, 0], [-14, 0], [[0, shade(pale, -0.12)], [1, pale]]), stroke: ink, width: 1.2 }); g.line([[[-81, -150], [-80, -143]], [[-77, -152], [-76, -145]]], { stroke: look.sea, thick: 1.2 });
  g.poly(through([[-13, -160], [-3, -160], [-3, -150], [-14, -151]], 3, true), { fill: shade(skin, -0.15) }); g.poly(through([[-17, -171], [-8, -181], [3, -178], [6, -171], [9.4, -166], [6, -163], [5, -157], [-2, -154.6], [-13, -158]], 5, true), { fill: g.linear([-14, -160], [8, -170], [[0, skin], [1, mix(skin, look.light, 0.45)]]), stroke: ink, width: 1.1 });
  g.poly(through([[-5, -176], [-9, -166], [-10, -158], [-20, -155], [-24, -162], [-20, -174]], 5, true), { fill: mix(look.edge, look.brass, 0.32), stroke: ink, width: 1 }).circle([3.6, -168.6], 0.9, { fill: ink });
  g.poly(through([[-20, -174], [-16, -184], [-4, -187.5], [5, -182], [14, -175.4], [13, -173.6], [2, -174.4]], 5, true), { fill: g.linear([-18, -186], [6, -172], [[0, pale], [1, mix(pale, look.dusk, 0.4)]]), stroke: ink, width: 1.1 });
  g.poly(through([[-20, -155], [-5, -156.5], [0, -150.5], [-8, -146], [-20, -147.5]], 5, true), { fill: pale, stroke: ink, width: 1.1 });
  // the near arm
  const arm = through([[-15, -143], [-4, -125], [6, -117], [19, -110]], 6); g.line([arm], { stroke: ink, thick: 11.4, cap: "round" }).line([arm], { stroke: shade(coat, 0.04), thick: 9.6, cap: "round" }).line([arm.map(([x, y]) => [x + 1.4, y - 2.6])], { stroke: shade(coat, 0.3), thick: 1.4, cap: "round", alpha: 0.8 }); g.circle([24, -109.4], 4, { fill: skin, stroke: ink, width: 1 });
  }, [-88, -192, 32, -64]);
}
