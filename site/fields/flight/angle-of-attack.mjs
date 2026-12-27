import { add, clamp, hash, lerp, mod, phase, polar, rad, range } from "../../engine/math.mjs";
import { mix, shade } from "../../engine/color.mjs";
import { space } from "../../engine/solid.mjs";
import { airplane, cloud, flow, lay, liftAt, mixed, near, push, slice, stream, wake } from "./parts.mjs";
import { fine, seat } from "./_airfoil.mjs";

// A row of wings on rods. A rod is as tall as the lift of its wing, so the row itself draws the lift curve.
const ANG = range(8, (i) => i * 3), LOW = -4, HIGH = 21, BASE = 400, X0 = -2400, X1 = 2900, N = 330;
const lay1 = (tall) => (tall ? { dx: 37, lift: 740, C: 235 } : { dx: 58, lift: 430, C: 255 });
const kept = new Map(), solved = (i) => { if (!kept.has(i)) kept.set(i, fine(flow({ chord: BASE, alpha: i }).bands({ x0: X0, x1: X1, w: 21 }), N)); return kept.get(i); };
const airAt = (a) => { const i = Math.floor(a + 1e-4), u = a - i; return u < 0.004 ? solved(i) : mixed(solved(i), solved(i + 1), u); };
// a ribbon of air cut off straight at both ends
const cutOff = (L, T, x0, x1) => { let i = 0, j = L.length - 1; while (i < j && L[i][0] < x0) i++; while (j > i && L[j][0] > x1) j--; const P = L.slice(i, j + 1), Q = T?.slice(i, j + 1), end = (m, n, x) => { const u = clamp((x - L[m][0]) / (L[n][0] - L[m][0] || 1)); return [[x, lerp(L[m][1], L[n][1], u)], T && lerp(T[m], T[n], u)]; }; if (i > 0) { const [p, q] = end(i - 1, i, x0); P.unshift(p); Q?.unshift(q); } if (j < L.length - 1) { const [p, q] = end(j, j + 1, x1); P.push(p); Q?.push(q); } return [P, Q]; };
// The air around one wing of the row, in place. Folded down to three stripes and cut short when open is 0, all six and as long as the page when it is 1.
const ribbons = (a, M, open) => {
  const k = M.C / BASE, [px, py] = spot(a, M), put = ([x, y]) => [px + x * k, py + y * k], air = lay(airAt(a), put), blend = (A, B) => A.map((q, i) => [lerp(q[0], B[i][0], open), lerp(q[1], B[i][1], open)]), x0 = px + k * lerp(-250, X0, open), x1 = px + k * lerp(405, X1, open), out = [];
  for (const i of [1, 2, 3]) out[i] = air[i];
  if (open > 0.01) { out[0] = { ...air[0], a: blend(air[0].b, air[0].a), c: blend(air[0].b, air[0].c) }; out[4] = { ...air[4], b: blend(air[4].a, air[4].b), c: blend(air[4].a, air[4].c) }; out[5] = { ...air[5], a: out[4].b, b: blend(air[4].a, air[5].b), c: blend(air[4].a, air[5].c) }; }
  return out.map((q) => { const [c, T] = cutOff(q.c, q.T, x0, x1); return { a: cutOff(q.a, null, x0, x1)[0], b: cutOff(q.b, null, x0, x1)[0], c, T }; });
};
const ready = new Map(), wingAt = (a, M, open) => { const make = () => ({ air: ribbons(a, M, open), f: flow({ at: spot(a, M), chord: M.C, alpha: a }) }), still = Math.abs(a - Math.round(a)) < 1e-6 && (open === 0 || open === 1); if (!still) return make(); const key = [Math.round(a), M.C, open].join(); if (!ready.has(key)) ready.set(key, make()); return ready.get(key); };
const spot = (a, M) => [a * M.dx, -liftAt(a) * M.lift];
const wedge = (r, a, b) => [[0, 0], ...range(21, (i) => polar(r, lerp(a, b, i / 20)))];
// one airplane at two speeds. The tilt it needs comes from lift = weight: lift grows with the square of the speed
const need = (v) => { let lo = -4, hi = 14; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (liftAt(m) * v * v < liftAt(1)) lo = m; else hi = m; } return lo; };
const FLY = [{ v: 1, name: "200 km/h", at: [430, -1170], tallAt: [330, -1890] }, { v: 0.6, name: "120 km/h", at: [1130, -975], tallAt: [330, -1370] }].map((p) => ({ ...p, tilt: need(p.v) }));

const PEAK = Math.max(...range(200, (i) => liftAt(10 + i * 0.05)));

export default {
  ask: "Why does tilting a wing make it lift more, and then less?",
  live: true, still: 0.5,
  // row: 0 is the whole row, 1 leaves only the first wing (the rest slide off to the right), -1 only the last (they slide off to the left). fold tilts that last wing to where the reader holds it
  opening: { tilt: 1, pair: 0, sky: 0, row: 1, fold: 0, top: HIGH, angle: 0, curve: 0 },
  frame: [-260, -312, 780, 392], tall: [-150, -490, 410, 570],
  title: { set: { row: 0 }, frame: [-400, -1000, 1840, 1120], tall: [-125, -1770, 1010, 1200], at: "tl", room: [0, 0.05, 1, 0.97] },
  beats: [
    { say: "This wing meets the air almost level. It bends the stream only a little. The rod under it is as tall as its lift.", at: "tl", set: {} },
    { say: "Tilt the wing. It turns the stream farther down, the air pushes back harder, and the wing rides higher.", at: "tl", set: { tilt: 9, pair: 1, top: 12 }, frame: [-150, -720, 1220, 810], tall: [-90, -1010, 660, 1100], room: [0, 0.02, 1, 1] },
    { say: "The tilt is measured against the air ahead, before the wing bends it. It is called the angle of attack.", at: "tr", set: { tilt: 9, pair: 1, top: 12, angle: 1 }, frame: [222, -612, 490, 230], tall: [80, -1080, 380, 420], room: [0, 0.16, 1, 1] },
    { say: "Speed helps too. This airplane is flying fast, so it stays up with its wings tilted only 1 degree.", at: "bl", set: { tilt: 9, pair: 1, top: 12, sky: 1 }, frame: [50, -1450, 760, 500], tall: [34, -2170, 596, 620] },
    { say: "The same airplane slows down. Slow air pushes less, so it needs 10 degrees to carry the same weight. That is why airliners land with their noses high.", at: "bl", room: [0, 0, 1, 1], set: { tilt: 9, pair: 1, top: 12, sky: 2 }, frame: [0, -1580, 1570, 980], tall: [-4, -2160, 650, 930], tallRoom: [0, 0.07, 1, 0.78] },
    { say: "Up to 12 degrees, each step of tilt adds the same amount of lift.", at: "tl", set: { row: 0, tilt: 9, top: 12, sky: 3 }, frame: [-170, -830, 1260, 930], tall: [-130, -1190, 800, 1300], room: [0, 0.05, 1, 0.97] },
    { say: "Past about 15 degrees,\nlift falls.", size: "l", at: "tr", set: { row: 0, tilt: 12, sky: 3 }, frame: [330, -960, 1330, 830], tall: [235, -1420, 720, 1000], room: [0, 0, 1, 1], tallRoom: [0, 0.26, 1, 1] },
    { say: "Now the top slopes away too steeply for the stream to follow. It breaks off the wing. Less air is turned down, so less air pushes back.", at: "tl", set: { row: -1, tilt: 12, sky: 3 }, frame: [1060, -600, 500, 312], tall: [640, -960, 380, 520], room: [0, 0, 1, 1], tallRoom: [0, 0.2, 1, 1] },
  ],
  play: { say: "Take the wing by its nose and tilt it. Find the highest point, then go past it.", at: "tl", set: { row: -1, fold: 1, pair: 0, sky: 3, tilt: 12, curve: 1 }, frame: [-330, -860, 1760, 960], tall: [-225, -1270, 1050, 1390], room: [0, 0.05, 1, 0.97] },
  handles: [{ key: "tilt", min: -2, max: HIGH, label: "Angle of attack, in degrees", value: (s) => { const a = Math.round(s.tilt); return `${a} degrees. ${Math.round((liftAt(s.tilt) / PEAK) * 100)} percent of the most lift this wing can give${s.tilt > 15.5 ? ". The stream has broken off the top" : ""}`; }, from: 9, at: (s, env) => { const M = lay1(env.tall), p = spot(s.tilt, M), a = rad(s.tilt); return [p[0] - Math.cos(a) * M.C * 0.3, p[1] - Math.sin(a) * M.C * 0.3]; } }],
  thumb: 0, strip: [0, 2, 5, 8],
  draw(g, s, env) {
    const { look, t, tall } = env, M = lay1(tall), k = M.C / BASE;
    for (const [x, y, w, sd] of tall ? [[165, -1592, 320, 4], [560, -1690, 150, 8]] : [[1330, -1390, 270, 6]]) if (near(env, x - w, y - w, x + w, y + 20)) cloud(g, look, [x + 1700 * phase(s.sky, 2, 3), y], w, { seed: sd }); // it falls behind with the airplanes gone
    // the airplanes come in from the right, one after the other, and leave to the left, the way they fly
    if (s.sky > 0.001 && s.sky < 2.999) FLY.forEach((p, i) => flying(g, look, env, p, i, t, 2100 * (1 - phase(s.sky, i, i + 0.62)) - 2300 * phase(s.sky, 2, 3), 1 - phase(s.sky, 0.45, 1)));
    const shown = env.tall && s.sky > 0.98 ? phase(s.sky, 2.02, 2.4) : 1; // on a phone the wings would stand right under the airplanes
    if (shown <= 0 || !near(env, -2000, -1300, 2600, 200)) return;
    g.with({ alpha: shown }, () => {
    shelf(g, look, M);
    if (s.curve > 0) curve(g, look, M, s.curve);
    // the wings: each at its own angle, held back by `top`
    const right = Math.max(0, s.row), left = Math.max(0, -s.row), list = [];
    for (let i = ANG.length - 1; i >= 0; i--) {
      const a0 = ANG[i], held = Math.min(a0, s.top), u = held / HIGH, pair = i === 1 && s.pair > 0, last = i === ANG.length - 1;
      const a = i === 0 ? right : pair ? lerp(3, s.tilt, right) : last ? lerp(held, s.tilt, s.fold) : held;
      const dx = i === 0 || pair ? 0 : 1800 * phase(right, 0.3 * (1 - u), 0.7 + 0.3 * (1 - u)), away = last ? 0 : -2300 * phase(left, 0.3 * u, 0.7 + 0.3 * u), open = i === 0 || pair ? phase(right, 0.45, 1) : last ? phase(left, 0.3, 1) : 0, x = spot(a, M)[0] + dx + away;
      if (open < 0.01 && (x - M.C * 0.7 > env.view[2] || x + M.C * 1.1 < env.view[0])) continue;
      if (list.some((q) => Math.abs(q.a - a) < 0.03 && Math.abs(q.dx - dx - away) < 0.5 && q.open >= open)) continue;
      list.push({ a, dx: dx + away, open, main: pair, order: i === 5 ? 3.5 : i }); // the 15 degree wing hangs behind its neighbor, so its air doesn't hide the neighbor's nose
    }
    list.sort((p, q) => p.order - q.order);
    for (const { a, dx } of list) { const p = spot(a, M); rod(g, look, [p[0] + dx, p[1]]); }
    for (const { a, dx, open, main } of list) {
      const { air, f } = wingAt(a, M, open), p = spot(a, M), x0 = p[0] - M.C * 0.62, x1 = p[0] + k * lerp(405, X1, open);
      g.with({ at: [dx, 0] }, () => seat(g, look, f));
      stream(g, look, dx ? lay(air, (q) => [q[0] + dx, q[1]]) : air, { t, weight: 0.85 });
      g.with({ at: [dx, 0] }, () => {
        if (f.stall > 0.02) g.with({ clip: [[x0, -4000], [x1, -4000], [x1, 200], [x0, 200]] }, () => wake(g, look, f, t));
        if (main && s.angle > 0) angle(g, look, p, a, M.C, s.angle, true);
        slice(g, look, f, { pivot: true });
        if (main && s.angle > 0) angle(g, look, p, a, M.C, s.angle, false);
      });
    }
    if (s.curve > 0) { const p = spot(s.tilt, M); g.label(`${Math.round(s.tilt)}°`.replace("-", "−"), [p[0] + (tall ? -16 : 16), p[1] / 2 + 5], { size: 17, bold: true, anchor: tall ? "end" : "start", halo: look.ground, alpha: phase(s.curve, 0.7, 1) * phase(-p[1], 20, 60) }); }
    });
  },
  notes: {
    answer: "A tilted wing turns the oncoming air farther downward, and the air pushes back harder, so lift grows with every degree. Past about 15 degrees the slope on top is too steep for the air to follow. The stream breaks away, less air is turned down, and lift drops.",
    meet: [["A windy day", "Hold a stiff piece of cardboard flat in a strong wind and raise its front edge. The air lifts it. Keep tilting and the lift fades, and the wind mostly shoves it back."], ["Concorde", "It landed so nose-high that the pilots could not have seen the runway. The whole front of the nose hinged down to clear the view."], ["Kites", "The string holds a kite at a tilt to the wind. Tie it at the wrong spot and the angle is wrong, and the kite will not climb."], ["Flying upside down", "A stunt pilot points the nose a little higher than usual. The tilt turns the air down even with the curved side underneath."]],
    number: ["15°", "About the steepest angle to the oncoming air at which an ordinary airplane wing still gains lift. The exact number depends on the shape of the wing."],
    wrong: ["Only a curved wing can lift.", "A flat board lifts too, as long as it meets the air at a tilt. That is how a kite and a folded paper airplane fly. The curve makes it work with less drag."],
    about: { name: "Angle of attack", wiki: "https://en.wikipedia.org/wiki/Angle_of_attack" }, see: ["flight/stall", "flight/airfoil", "flight/pitch", "motion/action-and-reaction"],
  },
};

// A long wooden shelf with the angles cut into its face. Its top is zero lift.
function shelf(g, look, M) {
  const x0 = LOW * M.dx - M.C * 0.45, x1 = HIGH * M.dx + M.C * 0.95, h = 62, wood = look.wood;
  g.shadow([(x0 + x1) / 2, h + 12], (x1 - x0) / 2, 13, 0.5);
  g.rect(x0, 0, x1 - x0, h, { fill: g.linear([0, 0], [0, h], [[0, shade(wood, 0.12)], [1, shade(wood, -0.2)]]), stroke: look.edge, width: 1.5 });
  g.line(range(5, (i) => range(40, (j) => { const x = lerp(x0 + 6, x1 - 6, j / 39); return [x, 17 + i * 9 + 2.6 * Math.sin(x * 0.006 + i * 1.7) + 1.5 * Math.sin(x * 0.017 + i)]; })), { stroke: shade(wood, -0.35), width: 0.8, alpha: 0.4 });
  g.rect(x0, 0, x1 - x0, 8, { fill: shade(wood, 0.36), stroke: look.edge, width: 0.8 }); g.line([[x0 + 10, 4], [x1 - 10, 4]], { stroke: shade(wood, -0.45), thick: 2.2 });
  for (let a = LOW; a <= HIGH; a++) g.line([[a * M.dx, 8], [a * M.dx, a % 3 ? 14 : 20]], { stroke: shade(wood, -0.62), width: a % 3 ? 1 : 1.6 });
  for (const a of ANG) g.type(`${a}°`, [a * M.dx + 3, 50.8], 27, { weight: 600, anchor: "middle", fill: shade(wood, 0.4) }).type(`${a}°`, [a * M.dx + 3, 50], 27, { weight: 600, anchor: "middle", fill: shade(wood, -0.68) });
}
function rod(g, look, [x, y]) {
  const c = look.steel, h = Math.min(0, y);
  if (y < -0.5) g.line([[x, 0], [x, h]], { stroke: look.edge, thick: 9 + 2.4 * g.px, cap: "butt" }).line([[x, 0], [x, h]], { stroke: c, thick: 9, cap: "butt" }).line([[x - 1.8, 0], [x - 1.8, h]], { stroke: shade(c, 0.6), thick: 2, cap: "butt" });
  g.poly([[x - 17, 0], [x - 17, -6], [x - 9, -13], [x + 9, -13], [x + 17, -6], [x + 17, 0]], { fill: g.linear([x - 17, 0], [x + 17, 0], [[0, shade(c, 0.35)], [0.4, c], [1, shade(c, -0.35)]]), stroke: look.edge, width: 1.2 });
}
// What is left of the row: its rods come up through the shelf without their wings, and a bent wire joins their tops. The reader's wing rides along it.
function curve(g, look, M, k) {
  const pale = mix(look.steel, look.ground, 0.58), n = Math.round(100 * phase(k, 0.35, 1)), pts = range(101, (i) => spot(lerp(LOW, HIGH, i / 100), M)).slice(0, n + 1);
  ANG.forEach((a, i) => { const [x, y] = spot(a, M), h = y * phase(k, 0.05 * i, 0.55 + 0.05 * i); if (h > -1) return; g.line([[x, 0], [x, h]], { stroke: mix(look.edge, look.ground, 0.4), thick: 7 + 2 * g.px, cap: "butt" }).line([[x, 0], [x, h]], { stroke: pale, thick: 7, cap: "butt" }).line([[x - 1.6, 0], [x - 1.6, h]], { stroke: mix(look.cream, look.ground, 0.3), thick: 1.6, cap: "butt" }).circle([x, h], 8, { fill: look.steel, stroke: look.edge, width: 1.2 }).circle([x - 2.4, h - 2.6], 2.2, { fill: shade(look.steel, 0.65) }); });
  if (pts.length > 1) g.line(pts, { stroke: look.edge, thick: 4.6 + 2 * g.px }).line(pts, { stroke: look.steel, thick: 4.6 }).line(pts.map((p) => [p[0] - 0.8, p[1] - 0.9]), { stroke: shade(look.steel, 0.6), thick: 1.1 });
}
// The angle between the wing and the level air ahead: a paper gauge that lies behind the wing, then the two lines over it.
function angle(g, look, p, a, C, k, back) {
  const r = C * 0.86, up = Math.PI + rad(a), at = ([x, y]) => [p[0] + x, p[1] + y], u = phase(k, 0.15, 0.9), end = lerp(Math.PI, up, u);
  if (back) {
    g.with({ at: [1, 2.6] }, () => g.poly(wedge(r, Math.PI, end).map(at), { fill: look.shadow, alpha: 0.24 })).poly(wedge(r, Math.PI, end).map(at), { fill: look.cream, stroke: look.edge, width: 1.4 });
    for (let d = 0; d <= a + 0.01; d++) { const q = Math.PI + rad(d); if (q <= end + 1e-3) g.line([at(polar(r * (d % 3 ? 0.955 : 0.92), q)), at(polar(r, q))], { stroke: look.ink, width: 1.2 }); }
    return;
  }
  g.line([at([-r * 1.27 * u, 0]), p], { stroke: look.ink, width: 2, dash: [8, 6] }).line([p, at(polar(r * 1.27 * u, up))], { stroke: look.ink, width: 2 }).circle(p, C * 0.014, { fill: look.cream, stroke: look.edge, width: 1.2 });
  g.label(`${Math.round(a)}°`, add(at(polar(r * 1.13, Math.PI + rad(a / 2))), [0, 7 * g.px]), { size: 22, bold: true, alpha: phase(k, 0.6, 1), halo: look.ground });
}
// An airplane in level flight. Streaks are as long as the air is fast, and the arrow is the lift: the same for both.
function flying(g, look, env, p, i, t, dx, climb) {
  const at = env.tall ? p.tallAt : p.at, o = [at[0] + dx, at[1] + (i ? 0 : 250 * climb)], S = env.tall ? 1.5 : 1.85; if (!near(env, o[0] - 800, o[1] - 420, o[0] + 900, o[1] + 330)) return;
  const w = space(g, { yaw: -20, pitch: 9, at: o }), W = env.tall ? 380 : 520;
  const streaks = () => range(9, (j) => { const y = 260 + hash(j, 4) * 300, z = lerp(-190, 230, hash(j + i * 11, 2)), x = mod(hash(j, 7 + i) * 2 * W + t * p.v * 420, 2 * W) - W, L = 170 * p.v, e = clamp((W - Math.abs(x)) / 160); g.line([w.p([x - L / 2, y, z]), w.p([x + L / 2, y, z])], { stroke: look.cream, thick: 4.5, cap: "round", alpha: e }); });
  streaks();
  airplane(w, look, { scale: S, pitch: p.tilt, prop: t * 700, blur: 0.85 }); w.done();
  const R = 225 * S / 1.85, far = env.tall ? 1.36 : 1.5, up = Math.PI + rad(p.tilt), q = (r, a) => { const c = polar(r, a); return w.p([c[0], 0, -c[1]]); };
  g.poly([q(R * 0.86, Math.PI), ...range(9, (n) => q(R * 1.25, lerp(Math.PI, up, n / 8))), q(R * 0.86, up)], { fill: look.cream, stroke: look.ink, width: 1.2 }).line([q(R * 0.86, Math.PI), q(R * far, Math.PI)], { stroke: look.ink, width: 1.8, dash: [7, 5] }).line([q(R * 0.86, up), q(R * far, up)], { stroke: look.ink, width: 1.8 });
  const m = q(R * (far + 0.06), Math.PI + rad(p.tilt / 2)); g.label(`${Math.round(p.tilt)}°`, [m[0] - 8 * g.px, m[1] + 6 * g.px], { size: 18, bold: true, anchor: "end", halo: look.ground });
  const n = w.p([12, 0, 53 * S]), L = liftAt(p.tilt) * p.v ** 2 * 270; push(g, look, n, [0, -L], { thick: 20, color: mix(look.steel, look.ink, 0.1) }); g.label("Lift", [n[0] + 32, n[1] - L * 0.5], { size: 15, bold: true, anchor: "start" });
  const b = w.p([100, 0, -46 * S]); g.label(p.name, env.low ? [b[0] - 48 * g.px, b[1] + 29 * g.px] : [b[0] - 9 * g.px, b[1] + 15 * g.px], { size: env.low ? 15 : 17, bold: true, anchor: "start", halo: look.ground });
}
