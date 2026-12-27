// A toilet cut down the middle, in millimeters: floor at y = 0, wall behind it on the right, 305 mm from the wall to the drain.
// Every level in it comes from one simulated flush: tank, bowl, water over the hump, then a full pipe pulling, then air.
import { P, add, clamp, dist, lerp, part, perp, phase, rad, range, smooth, sub, through, unit } from "../../engine/math.mjs";
import { alpha, mix, shade } from "../../engine/color.mjs";
import { bubbles, cast, cut, round, roundStops } from "./parts.mjs";

const R = 26, WALL = 12, LITER = 1e6, SEAT = -432, TANK = LITER / 28.3, G = 9810, END = 13;
// ---- the shape. C runs down the middle of the pipe, from the bottom of the bowl over the hump to the drain
const C = through([[-190, -113], [-140, -122], [-84, -168], [-30, -228], [32, -258], [88, -226], [104, -168], [82, -108], [42, -58], [17, -6], [15, 60], [15, 200], [15, 900]], 12);
const NORM = C.map((_, i) => perp(unit(sub(C[Math.min(i + 1, C.length - 1)], C[Math.max(i - 1, 0)])))); // toward the inside of the hump
const side = (k, from = 0, to = C.length) => range(to - from, (i) => add(C[from + i], NORM[from + i], k));
const TOP = C.reduce((b, p, i) => (p[1] < C[b][1] ? i : b), 0), WEIR = C[TOP][1] + R, LIP = -141;
const D = C.map(() => 0); for (let i = 1; i < C.length; i++) D[i] = D[i - 1] + dist(C[i], C[i - 1]);
const at = (d) => { let i = 1; while (i < C.length - 1 && D[i] < d) i++; const u = clamp((d - D[i - 1]) / (D[i] - D[i - 1] || 1)); return { p: P(C[i - 1], C[i], u), dir: unit(sub(C[i], C[i - 1])) }; };
const FLOORED = C.findIndex((p, i) => i > TOP && p[1] > -6);
const FRONT = through([[-392, -372], [-384, -300], [-346, -210], [-286, -132], [-234, -95], [-190, -87]], 10);
const BACK = through([[-70, -372], [-76, -300], [-104, -228], [-146, -183], [-187, -161]], 10);
const BOWL = [...FRONT, ...[...BACK].reverse()], PIPE = [...side(R), ...side(-R).reverse()], INSIDE = [...FRONT, ...side(R, 1), ...side(-R, 1).reverse(), ...[...BACK].reverse()];
const SKIN = through([[-458, -398], [-463, -360], [-450, -296], [-402, -190], [-334, -95], [-296, -40], [-299, -15], [-299, 0]], 8), REAR = through([[318, -398], [317, -378], [292, -352], [216, -330], [178, -276], [164, -190], [156, -80], [161, -18], [161, 0]], 8);
const xAt = (path, y) => { for (let i = 1; i < path.length; i++) if (path[i][1] >= y) { const [a, b] = [path[i - 1], path[i]]; return lerp(a[0], b[0], clamp((y - a[1]) / (b[1] - a[1] || 1))); } return path.at(-1)[0]; };
/** Liters in the bowl for every millimeter of height. The bowl is an oval, a little narrower than it is long. */
const HOLD = (() => { const out = [0]; for (let k = 1; k < 290; k++) { const y = -87 - k, w = (y < -146 ? xAt(BACK, y) : -192) - xAt(FRONT, y); out.push(out[k - 1] + (Math.PI / 4) * 0.8 * w * w); } return out; })();
const levelOf = (V) => { let k = 1; while (k < HOLD.length - 1 && HOLD[k] < V) k++; return -87 - (k - 1 + clamp((V - HOLD[k - 1]) / (HOLD[k] - HOLD[k - 1]))); };
const FULL = HOLD[Math.round(-87 - WEIR)], tankY = (V) => SEAT - V / TANK;

// ---- one flush, starting with `start` liters in the tank. Water levels from the usual formulas for a hole, a weir and a full pipe
const kept = new Map();
export function flush(start, t) {
  const key = Math.round(start * 20) / 20;
  if (!kept.has(key)) kept.set(key, run(key * LITER));
  const f = kept.get(key), x = clamp(t, 0, END) * 60, i = Math.min(f.length - 2, Math.floor(x)), u = x - i, a = f[i], b = f[i + 1], o = {};
  for (const k in a) o[k] = lerp(a[k], b[k], u); return o;
}
function run(start) {
  const out = [], dt = 1 / 240; let V = start, B = FULL, flap = 0, rim = 0, p = 0, on = 0, over = 0, head = 0, tail = 0, boat = 0, back = 0, dry = 0;
  for (let n = 0; n <= END * 240 + 4; n++) {
    const t = n * dt, y = levelOf(B), h = Math.max(0, WEIR - y), want = t > 0.2 && V > 0.12 * start + 0.15 * LITER && !dry ? 1 : 0; if (t > 0.6 && !want) dry = 1;
    if (n % 4 === 0) out.push({ V, y, h, flap: smooth(flap), rim, p, head, tail, boat, up: lerp(y, C[TOP][1] - R - 2, over ? 1 - smooth(part(back, 0, 0.27)) : smooth(p)), over, press: smooth(part(t, 0, 0.25)) * (1 - smooth(part(t, 0.7, 1))), new: over ? part(t, END - 2.4, END - 1.1) : 0, since: over ? back : 0 });
    flap = clamp(flap + (want ? dt / 0.25 : -dt / 0.3)); const qin = flap * 0.6 * 2000 * Math.sqrt(2 * G * (V / TANK + 40)); V -= Math.min(V, qin * dt) * (flap > 0 ? 1 : 0); rim += (qin - rim) * dt / 0.12;
    if (!over) p = on ? 1 : clamp(p + (h > 38 ? dt / 0.4 : -dt / 0.5)); if (p >= 1) on = 1;
    const weir = 53.8 * 2 * R * h ** 1.5, full = 0.62 * Math.PI * R * R * Math.sqrt(2 * G * -y), q = over ? 0 : lerp(weir, full, p * p);
    B = Math.max(HOLD[2], B + (rim - q) * dt); if (h > 1 && !over) { head = Math.min(D.at(-1), head + 1100 * dt); } else if (over || (!on && t > 2 && head > 0)) tail += 1300 * dt;
    if (on && !over && y > LIP) over = 1; if (over) { back += dt; if (back < 0.6) B += 0.45 * LITER * dt / 0.6; }
    if (on && y > -222 || boat > 0) boat += 760 * dt;
    if (dry && t > 4.2) { V = Math.min(start, V + 1.25 * LITER * dt); if (B < FULL) B = Math.min(FULL, B + 0.45 * LITER * dt); }
  }
  return out;
}

const L6 = 6, wide = [-478, -782, 836, 846], wideT = [-470, -790, 800, 1180], low = [0, 0.2, 1, 0.92], big = [0.29, 0.085, 1, 1], calm = [0.29, 0.085, 1, 0.9];
export default {
  ask: "Nothing opens at the bottom of the bowl. So where does the water go when you flush?",
  live: true, still: 0.4,
  opening: { f: 0, pour: 0, fill: L6, boat: 1 },
  frame: wide, tall: wideT,
  title: { set: {}, frame: wide, tall: wideT, at: "tl", room: big, tallRoom: [0, 0.27, 1, 0.96] },
  beats: [
    { say: "Cut a toilet in half. Behind the bowl a pipe climbs up, goes over a hump and drops through the floor. The water stands level with the hump.", at: "l", frame: [-472, -425, 660, 470], tall: [-470, -470, 660, 560] },
    { say: "Pour in a jug of water, slowly. The bowl hardly rises. Whatever you add slips over the hump and runs away.", at: "l", set: { pour: 1 }, frame: [-478, -690, 690, 700], tall: [-478, -700, 660, 740] },
    { say: "The lever does it fast. It lifts a rubber flap, and about five liters fall out of the tank in about three seconds. That is too much to slip away.", at: "r", set: { f: 0.95 }, frame: [44, -792, 300, 420], tall: [40, -800, 300, 460] },
    { say: "The bowl rises, and the pipe fills from wall to wall.", size: "l", at: "r", room: [0, 0, 0.6, 1], set: { f: 1.9 }, frame: [-470, -438, 700, 370], tall: [-470, -470, 660, 560] },
    { say: "With no air in the pipe, the falling water can't leave a gap behind it. Air pressing on the bowl pushes more water over the hump to follow. This is a siphon.", at: "r", set: { f: 3.92 }, frame: [-132, -310, 330, 260], tall: [-160, -330, 330, 330], room: [0, 0, 0.65, 1] },
    { say: "The bowl drains down to the mouth of the pipe. Then air slips in with a gurgle, the falling water breaks away, and the pull is gone.", at: "l", set: { f: 4.27 }, frame: [-440, -315, 610, 330], tall: [-400, -340, 540, 440] },
    { say: "The flush has gone up and over the hump, drawn by its own fall. In a minute the tank is full again, and a thin tube tops up the bend to keep the smell of the drain out.", at: "tl", set: { f: END }, frame: wide, tall: wideT, room: big, tallRoom: low },
  ],
  play: { say: "Drag the float to set how much water the tank holds, then flush. Find the least water that still empties the bowl.", at: "tl", set: { fill: 5 }, frame: wide, tall: wideT, room: calm, tallRoom: low },
  handles: [{ key: "fill", min: 1.4, max: 7.4, label: "Water in the tank, in liters", value: (s) => `${s.fill.toFixed(1)} liters in the tank, ${flush(s.fill, END).over ? "enough to empty the bowl" : "too little to fill the pipe"}`, from: 8, at: (s, env) => { const u = env?.since?.flush ?? Infinity; return [275, tankY(u < END ? flush(s.fill, u).V : s.fill * LITER) + 4]; } }],
  buttons: [{ name: "flush", label: "Flush", from: 8, lasts: END, says: (s) => (flush(s.fill, END).over ? "The pipe filled, the bowl emptied over the hump, and the tank is full again" : "The water ran over the hump in a thin stream. The pipe never filled and the bowl never emptied") }],
  thumb: 0, strip: [0, 2, 5, 6],
  draw(g, s, env) {
    const { look } = env, t = env.t ?? 0, ran = env.since?.flush ?? Infinity, live = ran < END, S = flush(s.fill, live ? ran : s.f), idle = !live && s.f < 0.01;
    const drip = phase(s.pour, 0.5, 1), y = S.y - 21 * drip, h = Math.max(S.h, 21 * drip), Vy = tankY(live || s.f > 0.01 ? S.V : s.fill * LITER), up = Math.min(S.up, y);
    const glaze = look.cream, hollow = mix(look.cream, look.shadow, 0.5);
    // the shadow on the page, then the hollow body behind the cut
    const body = [...SKIN, ...[...REAR].reverse()], tank = [[115, -746], [315, -746], [315, -402], [115, -402]];
    cast(g, look, [body, tank, [[104, -774], [326, -774], [326, -744], [104, -744]]], { by: [15, 18] }); cast(g, look, [[[40, 4], [54, 4], [54, 920], [40, 920]]], { by: [10, 0] }); floor(g, look);
    g.poly(body, { fill: g.linear([-440, -300], [180, 0], [[0, shade(hollow, 0.1)], [1, shade(hollow, -0.16)]]) });
    // the far half of the bowl, and the inside of the pipe
    g.poly(PIPE, { fill: shade(glaze, -0.42) }).line(side(-7, 0, FLOORED), { stroke: shade(glaze, -0.3), thick: 28 }).line(side(-11, 0, FLOORED), { stroke: shade(glaze, -0.2), thick: 9 });
    g.poly([...BOWL], { fill: g.radial([-300, -330], 330, [[0, shade(glaze, 0.3)], [0.45, shade(glaze, -0.03)], [1, shade(glaze, -0.3)]]) });
    farRim(g, look, S.rim / 2.4e6, y, t);
    // the water: bowl, up the pipe, then down the far side
    const pull = clamp(Math.max(S.p, S.over)), hold = S.over ? 1 - smooth(part(S.since, 0.1, 0.8)) : pull, deep = mix(shade(look.water, -0.12), look.blue, pull), light = shade(look.water, 0.02);
    const sea = g.linear([0, -285], [0, -87], [[0, light], [1, shade(look.water, -0.24)]]), climb = [[-206, -89], ...side(R, 0, TOP + 1), ...side(-R, 0, TOP + 1).reverse(), [-206, -139]];
    g.with({ clip: BOWL }, () => { g.rect(-500, y, 480, 400, { fill: sea }); g.line(range(41, (i) => [-400 + i * 9, y + Math.sin(i * 1.1 + t * 4) * (0.5 + 2.2 * clamp(S.rim / 2e6 + drip * 0.4))]), { stroke: shade(look.water, 0.75), width: 1.8 }); });
    g.with({ clip: climb }, () => { g.rect(-206, up, 400, 400, { fill: sea }); if (hold > 0.01) g.rect(-206, up, 400, 400, { fill: g.linear([-178, -130], [-20, -240], [[0, alpha(look.blue, 0)], [1, look.blue]]), alpha: hold }); if (up > C[TOP][1] - R) g.line([[-130, up], [60, up]], { stroke: shade(look.water, 0.7), width: 1.6 }); });
    const head = S.head > 0 ? S.head : drip * D.at(-1), tail = S.tail, thin = (i) => Math.max(pull, clamp(h / (2 * R)) * lerp(1, 0.5, part(D[i] - D[TOP], 0, 90))) * 2 * R;
    const ids = range(C.length - TOP + 1, (i) => i + TOP - 1).filter((i) => D[i] - D[TOP] >= (tail > 0 ? tail : -20) && D[i] - D[TOP] <= head && thin(i) > 0.4);
    if (ids.length > 1) {
      const off = (i) => lerp(1, -1, smooth(part(D[i] - D[TOP], 90, 175))) * (R - thin(i) / 2), ends = (i, k) => add(C[i], NORM[i], off(i) + (k * thin(i)) / 2 * (i === ids.at(-1) && head < D.at(-1) - D[TOP] ? 0.4 : 1)), L = ids.map((i) => ends(i, 1)), Q = ids.map((i) => ends(i, -1));
      g.poly([...L, ...[...Q].reverse()], { fill: deep }); if (pull < 0.95) g.line(Q, { stroke: shade(look.water, 0.7), width: 1.4, alpha: 1 - pull }); if (tail > 0) g.line([L[0], P(L[0], Q[0], 0.5), Q[0]], { stroke: shade(look.blue, 0.6), width: 1.6 });
    }
    if (pull > 0.02) streaks(g, look, t, S, pull);
    if (S.over && S.since < 0.9) { const k = Math.sin(Math.PI * part(S.since, 0, 0.9)); for (let i = 0; i < 12; i++) { const d = 14 + ((i * 41 + S.since * 520) % 250), q = at(d); if (q.p[1] < up + 8) continue; const r = (4 + 9 * ((i * 7) % 5) / 5) * k; g.circle(add(q.p, perp(q.dir), -(R - r - 2) + ((i * 13) % 9)), r, { fill: alpha(glaze, 0.75), stroke: look.blue, width: 1.1 }); } }
    // the boat: it floats, then it goes the way of the water
    const gone = S.boat > 0 && S.new <= 0, land = S.new; if (!(gone && S.boat > D.at(-1) + 160)) boat(g, look, S, y, land, t, idle);
    // porcelain, cut through
    const W = [range(20, (i) => [-188 + 11.2 * Math.cos(i * Math.PI / 10), -150 + 11.2 * Math.sin(i * Math.PI / 10)]), strip(SKIN, -WALL), strip(REAR, WALL), strip([...FRONT, ...side(R, 1, FLOORED)], WALL), strip(BACK, -WALL), [...side(-R, 0, FLOORED), ...side(-R - WALL, 0, FLOORED).reverse()], [[-302, -14], [-240, -14], [-240, 0], [-302, 0]], [[86, -14], [164, -14], [164, 0], [86, 0]],
      [[-458, -402], [-394, -402], [-388, -392], [-388, -352], [-400, -346], [-400, -388], [-444, -388], [-444, -362], [-406, -360], [-408, -346], [-462, -346]], [[-74, -402], [189, -402], [189, -388], [-62, -388], [-62, -352], [-74, -352]], [[-50, -352], [232, -352], [241, -360], [241, -402], [318, -402], [318, -386], [255, -386], [255, -340], [-50, -340]]];
    for (const p of W) g.poly(p, { stroke: look.edge, width: 3 }); for (const p of W) g.poly(p, { fill: shade(glaze, 0.35) });
    for (const p of W) g.with({ clip: p }, () => g.hatch([[-480, -410], [330, -410], [330, 4], [-480, 4]], { gap: 8, stroke: shade(glaze, -0.5), width: 0.8, alpha: 0.55 }));
    if (S.rim > 1e4) { const k = clamp(S.rim / 2.2e6); g.rect(-60, -353 - 28 * k, 300, 28 * k, { fill: look.water }).line([[-60, -353 - 28 * k], [240, -353 - 28 * k]], { stroke: shade(look.water, 0.7), width: 1.4 }); g.line(BACK.filter((p) => p[1] > -358 && p[1] < y + 6).map((p) => add(p, [-3 * k - 1, 0])), { stroke: look.water, thick: 7 * k }); g.line(FRONT.filter((p) => p[1] > -346 && p[1] < y + 6).map((p) => add(p, [3 * k + 1, 0])), { stroke: look.water, thick: 7 * k }); }
    drawTank(g, look, S, Vy, s, live);
    seat(g, look);
    if (s.pour > 0.001) jug(g, look, s.pour, drip, y, t);
  },
  notes: {
    answer: "In many toilets the water leaves through a pipe behind the bowl that climbs, goes over a hump and drops to the drain. A flush pours in water so fast that the pipe fills with no air in it. The falling water on the far side then draws the rest over the hump. That is a siphon, and it empties the bowl.",
    meet: [
      ["A bucket when the water is off", "Tip a full bucket into the bowl in one go and the toilet flushes as usual, with nothing in the tank. Pour it in slowly and nothing happens."],
      ["The gurgle", "The noise at the end of a flush is air getting into the pipe. It means the siphon has let go."],
      ["Across the ocean", "The siphon pipe is common in North America. Most European toilets have a shorter, wider bend, and the rush of water pushes everything out."],
      ["A bend from 1775", "Alexander Cumming, a Scottish watchmaker, patented a toilet with a bend that stays full of water. The bend still keeps out the smell of the drain."],
    ],
    number: ["3 seconds", "About as long as the tank takes to pour out its water. Speed is what fills the pipe."],
    wrong: ["The flush pushes everything down a hole in the bowl.", "In this kind, the only way out is up and over the hump. Once the pipe is full, the water falling down the far side draws the rest after it."],
    about: { name: "Flush toilet", wiki: "https://en.wikipedia.org/wiki/Flush_toilet" }, see: ["water/siphon", "water/u-bend", "water/float-valve", "weather/pressure"],
  },
};
/** A wall of even thickness along a path. */
function strip(path, k) { const n = path.map((_, i) => perp(unit(sub(path[Math.min(i + 1, path.length - 1)], path[Math.max(i - 1, 0)])))); return [...path, ...path.map((p, i) => add(p, n[i], k)).reverse()]; }
function floor(g, look) {
  cast(g, look, [[[-3000, 0], [3000, 0], [3000, 62], [-3000, 62]]], { by: [0, 14] });
  cut(g, look, [[-3000, 18], [3000, 18], [3000, 60], [-3000, 60]], look.cork, { gap: 10 });
  for (let i = -26; i < 26; i++) g.rect(i * 104 - 40, 0, 104, 18, { fill: i & 1 ? look.mint : shade(look.cream, -0.04), stroke: look.edge, width: 1.1 });
  // the drain, and the ring of wax that seals the toilet to it
  g.rect(-24, -8, 78, 930, { fill: shade(look.plum, -0.35) });
  for (const x of [-24, 41]) { g.rect(x, 6, 13, 916, { fill: shade(look.steel, 0.25), stroke: look.edge, width: 1.2 }); g.hatch([[x, 6], [x + 13, 6], [x + 13, 922], [x, 922]], { gap: 7, stroke: shade(look.steel, -0.5), width: 0.8, alpha: 0.6 }); }
  for (const k of [-1, 1]) g.poly([[15 + k * 40, -2], [15 + k * 27, -2], [15 + k * 27, 6], [15 + k * 62, 6], [15 + k * 62, 1]], { fill: look.brass, stroke: look.edge, width: 1.1 });
}
/** The rim on the far side, its row of holes, and the water that runs down from them. */
function farRim(g, look, q, y, t) {
  g.rect(-393, -400, 324, 48, { fill: g.linear([0, -400], [0, -350], [[0, shade(look.cream, 0.4)], [0.7, look.cream], [1, shade(look.cream, -0.2)]]) }).line([[-392, -352], [-71, -352]], { stroke: shade(look.cream, -0.5), width: 1.2 });
  for (let i = 0; i < 11; i++) {
    const u = (i + 0.5) / 11, x = -231 + 150 * Math.sin((u - 0.5) * 2.9), k = clamp(q * 1.5 - 0.25 * Math.abs(u - 0.5)); g.ellipse([x, -355], 5.5 * Math.cos((u - 0.5) * 2.7) + 1, 3.4, { fill: look.shadow });
    if (k > 0.01) { const end = Math.min(y, -354 + 500 * k), path = range(15, (j) => { const v = j / 14, yy = lerp(-354, end, v); return [x + (-215 - x) * 0.42 * v ** 1.6 + 22 * v + Math.sin(v * 7 - t * 9 + i) * 2, yy]; }); g.line(path, { stroke: look.water, thick: 8 * k, cap: "round", alpha: 0.9 }).line(path.map((p) => [p[0] - 2, p[1]]), { stroke: shade(look.water, 0.7), thick: 1.8 * k, cap: "round" }); }
  }
}
/** Pale marks carried along by the water, as fast as it moves. */
function streaks(g, look, t, S, pull) {
  const last = D.at(-1), from = S.over ? D[TOP] + S.tail : 0;
  for (let i = 0; i < 26; i++) { const d = (i * 83 + t * 420) % last, k = (((i * 37) % 11) / 10 - 0.5) * 34, a = pull * clamp(Math.min(d, last - d) / 30) * clamp((d - from) / 20); if (a > 0.02 && !(S.over && d < D[TOP])) g.line(range(6, (j) => { const q = at(d + j * 7); return add(q.p, perp(q.dir), k); }), { stroke: mix(look.water, look.cream, 0.3), width: 1.9, alpha: a * 0.85, cap: "round" }); }
}
function boat(g, look, S, y, land, t, idle) {
  const bob = S.boat > 0 && !land ? 0 : 1; let p = [-236 + Math.sin(t * 0.9) * 5 * bob, y + 5], rot = Math.sin(t * 1.7) * 0.05 * bob;
  if (land > 0) p = [p[0] - 60 * (1 - land), lerp(-1100, y + 5, land ** 1.6)], rot += (1 - land) * -0.5;
  else if (S.boat > 0) { const lead = 120; if (S.boat < lead) { const u = S.boat / lead; p = P([-236, y + 5], [C[0][0], C[0][1] + 8], u ** 1.3); rot = lerp(0, 0.25, u); } else { const q = at(S.boat - lead); p = add(q.p, perp(q.dir), 11); rot = Math.atan2(q.dir[1], q.dir[0]) + 0.25 * (1 - part(S.boat, lead, lead + 60)); } }
  const c = look.brass, wetIn = p[1] - y < 8 && !(S.boat > 30 && !land);
  g.with({ at: p, rot }, () => {
    g.poly([[-14, -11], [0, -32], [14, -11]], { fill: shade(c, 0.3), stroke: look.edge, width: 1.2 }).poly([[0, -32], [14, -11], [2, -11]], { fill: shade(c, -0.14) });
    g.poly([[-33, -16], [0, -10], [33, -16], [20, 6], [-20, 6]], { fill: c, stroke: look.edge, width: 1.3 }).poly([[0, -10], [33, -16], [20, 6], [4, 6]], { fill: shade(c, -0.16) }).line([[-33, -16], [0, -10], [33, -16]], { stroke: look.edge, width: 1.1 });
    if (wetIn) g.with({ clip: [[-33, -16], [0, -10], [33, -16], [20, 7], [-20, 7]] }, () => g.rect(-44, y - p[1], 88, 14, { fill: alpha(look.water, 0.66) }).line([[-44, y - p[1]], [44, y - p[1]]], { stroke: shade(look.water, 0.75), width: 1.8 }));
  });
}
function drawTank(g, look, S, y, s) {
  const c = look.cream, floorY = SEAT, open = S.flap;
  g.rect(122, -748, 186, 340, { fill: g.linear([122, 0], [308, 0], [[0, shade(c, -0.36)], [0.5, shade(c, -0.18)], [1, shade(c, -0.3)]]) });
  const line = tankY(L6 * LITER); g.line([[174, line], [250, line]], { stroke: shade(c, -0.6), width: 1.2 }).type("WATER", [233, line - 13], 7.8, { fill: shade(c, -0.6), anchor: "middle", weight: 600, track: 0.5 }).type("LINE", [233, line - 5], 7.8, { fill: shade(c, -0.6), anchor: "middle", weight: 600, track: 0.5 });
  // flush valve: seat, overflow tube, flap
  g.rect(189, floorY, 52, 80, { fill: shade(look.plum, -0.3) });
  if (S.rim > 1e4) { const k = clamp(S.rim / 2.2e6); g.rect(215 - 25 * k, floorY, 50 * k, 74, { fill: look.water }); }
  round(g, look, { x: 149, y: -650, w: 19, h: 232, color: look.mint });
  g.rect(129, y, 172, floorY - y, { fill: g.linear([0, y], [0, floorY], [[0, alpha(look.water, 0.66)], [1, alpha(shade(look.water, -0.18), 0.86)]]) }).line([[129, y], [301, y]], { stroke: shade(look.water, 0.75), width: 1.8 });
  const hinge = [174, floorY - 9], turnBy = -1.25 * open, far = add(hinge, [Math.cos(turnBy) * 58, Math.sin(turnBy) * 58]), arm = rad(-2 - 17 * S.press), pivot = [122, -690], tip = add(pivot, [Math.cos(arm) * 92, Math.sin(arm) * 92]), ring = add(hinge, [Math.cos(turnBy - 0.22) * 46, Math.sin(turnBy - 0.22) * 46]);
  for (const [x, w] of [[177, 12], [241, 12]]) g.rect(x, floorY - 6, w, 34, { fill: look.plum, stroke: look.edge, width: 1.1 });
  const slack = Math.max(0, 238 - dist(tip, ring)) * 0.55, chain = range(23, (i) => { const u = i / 22; return [lerp(tip[0], ring[0], u) + Math.sin(Math.PI * u) * slack * 0.5, lerp(tip[1], ring[1], u) + Math.sin(Math.PI * u) * slack * 0.5]; });
  chain.forEach((p, i) => g.ellipse(p, i & 1 ? 2 : 3.6, 6.4, { stroke: shade(look.brass, -0.25), width: 1.5 }));
  g.with({ at: hinge, rot: turnBy }, () => g.poly(through([[-6, -4], [14, -6], [22, -14], [40, -20], [62, -13], [76, -3], [76, 3], [40, 6], [-6, 4]], 5, true), { fill: g.linear([0, -18], [0, 6], [[0, shade(look.blue, 0.35)], [0.5, look.blue], [1, shade(look.blue, -0.35)]]), stroke: look.edge, width: 1.3 })); g.circle(hinge, 5, { fill: look.brass, stroke: look.edge, width: 1.1 });
  g.line([pivot, tip], { stroke: look.edge, thick: 6 + 2.4 * g.px, cap: "round" }).line([pivot, tip], { stroke: shade(look.brass, 0.05), thick: 6, cap: "round" });
  // the valve that fills the tank, its float, and the thin tube to the bowl
  const tube = through([[266, -712], [246, -738], [196, -734], [160, -700], [158, -640]], 8); g.line(tube, { stroke: look.edge, thick: 5.6 + 2.4 * g.px }).line(tube, { stroke: shade(look.plum, 0.18), thick: 5.6 });
  round(g, look, { x: 267, y: -706, w: 16, h: 288, color: shade(look.steel, 0.1) }); g.rect(258, -722, 34, 18, { r: 4, fill: look.plum, stroke: look.edge, width: 1.1 }); round(g, look, { x: 252, y: y - 20, w: 46, h: 46, color: look.brass, r: 6 }); g.rect(253, y, 44, 25, { fill: alpha(look.water, 0.35) });
  // walls, lid and lever
  const W = [[[115, -746], [129, -746], [129, floorY], [177, floorY], [177, floorY + 14], [115, floorY + 14]], [[301, -746], [315, -746], [315, floorY + 14], [253, floorY + 14], [253, floorY], [301, floorY]], through([[102, -752], [104, -772], [120, -778], [310, -778], [326, -772], [328, -752], [326, -746], [308, -746], [304, -756], [126, -756], [122, -746], [104, -746]], 3, true)];
  for (const p of W) cut(g, look, p, c, { gap: 8 });
  for (const x of [128, 290]) g.rect(x, floorY + 14, 16, 16, { fill: look.plum, stroke: look.edge, width: 1 });
  const out = add(pivot, [-Math.cos(arm + 0.12) * 62, -Math.sin(arm + 0.12) * 62]); g.rect(106, -704, 11, 28, { r: 3, fill: look.brass, stroke: look.edge, width: 1.1 }); g.line([[110, -690], out], { stroke: look.edge, thick: 11 + 2.6 * g.px, cap: "round" }).line([[110, -690], out], { stroke: look.brass, thick: 11, cap: "round" }).line([add([110, -690], [0, -3]), add(out, [0, -3])], { stroke: shade(look.brass, 0.6), thick: 2.4, cap: "round" });
}
function seat(g, look) {
  g.rect(-376, -421, 290, 19, { fill: g.linear([0, -421], [0, -402], [[0, shade(look.cork, 0.12)], [1, shade(look.cork, -0.3)]]), stroke: look.edge, width: 1.1 });
  for (const p of [[[-462, -406], [-456, -422], [-436, -428], [-392, -424], [-374, -412], [-376, -404], [-392, -402], [-460, -402]], [[-88, -404], [-90, -414], [-74, -425], [-30, -428], [-4, -424], [-4, -402], [-76, -402]]]) cut(g, look, through(p, 4, true), look.cork, { gap: 7 });
  for (let i = 0; i < 4; i++) g.line(range(12, (j) => [-370 + j * 25, -417 + i * 4 + Math.sin(j * 0.8 + i) * 0.9]), { stroke: shade(look.cork, -0.4), width: 0.7, alpha: 0.6 });
  g.rect(-4, -430, 26, 28, { r: 6, fill: g.linear([-4, 0], [22, 0], roundStops(look.brass)), stroke: look.edge, width: 1.1 });
}
/** An enamel jug that comes in from the upper left, tips and pours. */
function jug(g, look, come, q, y, t) {
  const k = smooth(part(come, 0, 0.6)), at0 = [lerp(-900, -372, k), lerp(-900, -596, k)], rot = rad(lerp(-6, 62, smooth(part(come, 0.25, 0.75)))), lip = add(at0, [Math.cos(rot) * 62 + Math.sin(rot) * 78, Math.sin(rot) * 62 - Math.cos(rot) * 78]);
  if (q > 0.01) { const end = lerp(lip[1], y, clamp(q * 2)), path = range(18, (i) => { const u = i / 17; return [lip[0] + 34 * Math.sqrt(u), lerp(lip[1], end, u)]; }); g.line(path, { stroke: look.water, thick: 12, cap: "round" }).line(path.map((p) => [p[0] - 3, p[1]]), { stroke: shade(look.water, 0.7), thick: 2.4, cap: "round" }); for (let i = 0; i < 5; i++) { const u = (t * 1.6 + i / 5) % 1; if (q > 0.5) g.ellipse([lip[0] + 34, y + 1], 10 + 40 * u, 2 + 3 * u, { stroke: shade(look.water, 0.7), width: 1.2, alpha: 1 - u }); } }
  const shape = [...through([[-46, -78], [-44, -40], [-60, 20], [-58, 70], [-40, 82]], 7), ...through([[40, 82], [58, 70], [60, 20], [44, -40], [46, -66], [64, -80]], 7)];
  g.with({ at: at0, rot }, () => {
    const h = through([[-46, -52], [-92, -50], [-104, -4], [-86, 38], [-58, 40]], 8); g.line(h, { stroke: look.edge, thick: 16 }).line(h, { stroke: look.mint, thick: 13 }).line(h.map((p) => [p[0] - 2, p[1] - 2]), { stroke: shade(look.mint, 0.55), thick: 3 });
    g.poly(shape, { fill: g.linear([-60, 0], [60, 0], roundStops(look.mint)), stroke: look.edge, width: 1.4 }); g.line([[-46, -78], [64, -80]], { stroke: look.edge, thick: 8, cap: "round" }).line([[-46, -78], [64, -80]], { stroke: look.plum, thick: 5.6, cap: "round" });
    g.rect(-59, 40, 118, 8, { fill: alpha(look.plum, 0.85) });
  });
}
